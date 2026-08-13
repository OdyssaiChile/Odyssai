-- =============================================================================
-- OdyssAI · Conversaciones
--
-- WhatsApp por la API oficial de Meta, a través de un proveedor autorizado.
-- La clínica no crea cuentas ni escanea códigos: recibe un número provisto.
--
-- Tres cosas que este esquema resuelve y que se olvidan siempre:
--   · Meta reintenta los webhooks → cada mensaje entra una sola vez
--   · fuera de la ventana de 24 h solo se puede enviar plantilla aprobada
--   · un número pertenece a una sola clínica, sin ambigüedad posible
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Canales
--
-- El token de acceso no vive aquí: `secreto_id` apunta a Supabase Vault. En la
-- tabla queda la referencia, nunca la credencial.
-- -----------------------------------------------------------------------------
create type public.estado_canal as enum
  ('pendiente', 'conectado', 'desconectado', 'error');

create table public.canales (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizaciones(id) on delete cascade,
  sede_id         uuid references public.sedes(id) on delete set null,
  proveedor       text not null default 'meta_cloud',
  waba_id         text,
  phone_number_id text not null,
  numero          text not null,
  nombre_verificado text,
  estado          public.estado_canal not null default 'pendiente',
  secreto_id      uuid,
  ultimo_error    text,
  creado_at       timestamptz not null default now(),
  actualizado_at  timestamptz not null default now()
);

-- Resolución del destinatario sin ambigüedad: al llegar un mensaje, el
-- phone_number_id determina la clínica. Un número no puede estar en dos.
create unique index canales_phone_number_id on public.canales (phone_number_id);
create index canales_org on public.canales (org_id);

create trigger touch before update on public.canales
  for each row execute function app.marcar_actualizado();

alter table public.canales enable row level security;
create policy ver on public.canales for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.canales for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

-- -----------------------------------------------------------------------------
-- Conversaciones
-- -----------------------------------------------------------------------------
create type public.estado_conversacion as enum ('abierta', 'pospuesta', 'cerrada');

create table public.conversaciones (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizaciones(id) on delete cascade,
  canal_id        uuid not null references public.canales(id) on delete cascade,
  paciente_id     uuid not null references public.pacientes(id) on delete cascade,

  estado          public.estado_conversacion not null default 'abierta',
  asignada_a      uuid references auth.users(id) on delete set null,
  sin_leer        int not null default 0 check (sin_leer >= 0),

  ultimo_mensaje_at timestamptz,
  ultimo_entrante_at timestamptz,
  -- Ventana de 24 horas de Meta. Columna normal mantenida por trigger: no puede
  -- ser generada porque sumar un intervalo a un timestamptz no es inmutable.
  ventana_expira_at timestamptz,

  pospuesta_hasta timestamptz,
  creado_at       timestamptz not null default now(),
  actualizado_at  timestamptz not null default now(),

  unique (canal_id, paciente_id)
);

create index conversaciones_bandeja on public.conversaciones (org_id, estado, ultimo_mensaje_at desc);
create index conversaciones_sin_leer on public.conversaciones (org_id) where sin_leer > 0;
create index conversaciones_asignadas on public.conversaciones (org_id, asignada_a)
  where estado = 'abierta';

create function app.sincronizar_ventana()
returns trigger
language plpgsql
as $$
begin
  new.ventana_expira_at := new.ultimo_entrante_at + interval '24 hours';
  return new;
end $$;

create trigger sincronizar_ventana before insert or update of ultimo_entrante_at
  on public.conversaciones
  for each row execute function app.sincronizar_ventana();

create trigger touch before update on public.conversaciones
  for each row execute function app.marcar_actualizado();

alter table public.conversaciones enable row level security;
create policy ver on public.conversaciones for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.conversaciones for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- -----------------------------------------------------------------------------
-- Mensajes
-- -----------------------------------------------------------------------------
create type public.direccion_mensaje as enum ('entrante', 'saliente');
create type public.emisor_mensaje    as enum ('paciente', 'equipo', 'ia', 'sistema');
create type public.estado_mensaje    as enum ('en_cola', 'enviado', 'entregado', 'leido', 'fallido');

create table public.mensajes (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizaciones(id) on delete cascade,
  conversacion_id uuid not null references public.conversaciones(id) on delete cascade,

  direccion       public.direccion_mensaje not null,
  emisor          public.emisor_mensaje    not null,
  usuario_id      uuid references auth.users(id) on delete set null,

  cuerpo          text,
  media_url       text,
  media_tipo      text,
  plantilla       text,

  wa_id           text,
  estado          public.estado_mensaje not null default 'en_cola',
  error_codigo    text,
  error_detalle   text,

  enviado_at      timestamptz,
  entregado_at    timestamptz,
  leido_at        timestamptz,
  creado_at       timestamptz not null default now(),

  check (cuerpo is not null or media_url is not null)
);

-- Idempotencia. El índice no puede ser parcial: `on conflict (wa_id)` no sabe
-- inferir un índice con predicado WHERE y falla justo cuando se le necesita.
-- Los nulos no colisionan entre sí, así que los salientes sin wa_id conviven.
create unique index mensajes_wa_id on public.mensajes (wa_id);
create index mensajes_hilo on public.mensajes (conversacion_id, creado_at desc);
create index mensajes_org  on public.mensajes (org_id, creado_at desc);

alter table public.mensajes enable row level security;
create policy ver on public.mensajes for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.mensajes for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- La conversación se mantiene al día sola. La aplicación no tiene que acordarse
-- de actualizar contadores ni fechas después de insertar un mensaje.
create function app.actualizar_conversacion()
returns trigger
language plpgsql
set search_path = public, app, pg_temp
as $$
begin
  update public.conversaciones c
     set ultimo_mensaje_at = greatest(coalesce(c.ultimo_mensaje_at, new.creado_at), new.creado_at),
         ultimo_entrante_at = case when new.direccion = 'entrante'
                                   then greatest(coalesce(c.ultimo_entrante_at, new.creado_at), new.creado_at)
                                   else c.ultimo_entrante_at end,
         sin_leer = case when new.direccion = 'entrante' then c.sin_leer + 1 else 0 end,
         estado   = case when new.direccion = 'entrante' and c.estado = 'cerrada'
                         then 'abierta' else c.estado end
   where c.id = new.conversacion_id;
  return new;
end $$;

create trigger actualizar_conversacion after insert on public.mensajes
  for each row execute function app.actualizar_conversacion();

-- -----------------------------------------------------------------------------
-- Borradores de la IA
--
-- Tabla propia, no una columna en la conversación. Cada borrador termina
-- aceptado, editado o descartado, y ese desenlace se guarda. Es el dato que
-- permite saber si un cambio de prompt mejoró o empeoró las respuestas, y el
-- que hace que el producto mejore con el uso.
-- -----------------------------------------------------------------------------
create type public.estado_borrador as enum
  ('pendiente', 'aceptado', 'editado', 'descartado', 'caducado');

create table public.borradores (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizaciones(id) on delete cascade,
  conversacion_id uuid not null references public.conversaciones(id) on delete cascade,
  mensaje_origen_id uuid references public.mensajes(id) on delete set null,

  cuerpo          text not null,
  modelo          text not null,
  version_prompt  text not null,
  latencia_ms     int,
  tokens_entrada  int,
  tokens_salida   int,

  estado          public.estado_borrador not null default 'pendiente',
  cuerpo_final    text,                    -- lo que realmente se envió, si difiere
  resuelto_por    uuid references auth.users(id) on delete set null,
  resuelto_at     timestamptz,

  creado_at       timestamptz not null default now()
);

create index borradores_pendientes on public.borradores (org_id, conversacion_id)
  where estado = 'pendiente';
create index borradores_calidad on public.borradores (org_id, version_prompt, estado);

alter table public.borradores enable row level security;
create policy ver on public.borradores for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.borradores for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- -----------------------------------------------------------------------------
-- Plantillas aprobadas por Meta
-- -----------------------------------------------------------------------------
create type public.categoria_plantilla as enum ('UTILITY', 'MARKETING', 'AUTHENTICATION');
create type public.estado_plantilla    as enum ('pendiente', 'aprobada', 'rechazada', 'pausada');

create table public.plantillas (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  canal_id       uuid references public.canales(id) on delete cascade,
  nombre         text not null,
  idioma         text not null default 'es',
  categoria      public.categoria_plantilla not null,
  cuerpo         text not null,
  variables      jsonb not null default '[]'::jsonb,
  estado_meta    public.estado_plantilla not null default 'pendiente',
  meta_id        text,
  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  unique (org_id, nombre, idioma)
);

create trigger touch before update on public.plantillas
  for each row execute function app.marcar_actualizado();

alter table public.plantillas enable row level security;
create policy ver on public.plantillas for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.plantillas for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

-- -----------------------------------------------------------------------------
-- Campañas
-- -----------------------------------------------------------------------------
create type public.estado_campana as enum
  ('borrador', 'programada', 'enviando', 'enviada', 'cancelada', 'fallida');

create type public.estado_destinatario as enum
  ('pendiente', 'enviado', 'entregado', 'leido', 'respondio', 'fallido', 'sin_consentimiento');

create table public.campanas (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  canal_id       uuid not null references public.canales(id) on delete restrict,
  plantilla_id   uuid references public.plantillas(id) on delete restrict,
  nombre         text not null,
  audiencia      jsonb not null default '{}'::jsonb,   -- filtros guardados, no lista congelada
  estado         public.estado_campana not null default 'borrador',
  programada_at  timestamptz,
  iniciada_at    timestamptz,
  finalizada_at  timestamptz,
  creada_por     uuid references auth.users(id) on delete set null,
  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now()
);
create index campanas_org on public.campanas (org_id, creado_at desc);

create trigger touch before update on public.campanas
  for each row execute function app.marcar_actualizado();
create trigger auditar after insert or update or delete on public.campanas
  for each row execute function app.auditar();

create table public.campanas_destinatarios (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizaciones(id) on delete cascade,
  campana_id  uuid not null references public.campanas(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  mensaje_id  uuid references public.mensajes(id) on delete set null,
  estado      public.estado_destinatario not null default 'pendiente',
  error       text,
  enviado_at  timestamptz,
  unique (campana_id, paciente_id)
);
create index campanas_destinatarios_pendientes on public.campanas_destinatarios (campana_id)
  where estado = 'pendiente';

alter table public.campanas               enable row level security;
alter table public.campanas_destinatarios enable row level security;

create policy ver on public.campanas for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.campanas for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));
create policy ver on public.campanas_destinatarios for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.campanas_destinatarios for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

-- Sin consentimiento vigente no se envía. La regla vive en la base para que no
-- se pueda saltar desde la interfaz, desde un script ni desde la API.
create function app.verificar_consentimiento_campana()
returns trigger
language plpgsql
set search_path = public, app, pg_temp
as $$
begin
  if not app.hay_consentimiento(new.paciente_id, 'marketing') then
    new.estado := 'sin_consentimiento';
    new.error  := 'El paciente no tiene consentimiento de marketing vigente';
  end if;
  return new;
end $$;

create trigger verificar_consentimiento before insert on public.campanas_destinatarios
  for each row execute function app.verificar_consentimiento_campana();

-- -----------------------------------------------------------------------------
-- Tiempo real
--
-- La bandeja de entrada se actualiza sola cuando llega un mensaje. Sin sondeo
-- periódico: el cliente se suscribe a los cambios de su propia organización.
-- -----------------------------------------------------------------------------
alter publication supabase_realtime add table public.mensajes;
alter publication supabase_realtime add table public.conversaciones;
alter publication supabase_realtime add table public.borradores;
