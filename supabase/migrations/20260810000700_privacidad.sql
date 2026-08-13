-- =============================================================================
-- OdyssAI · Privacidad
--
-- Una clínica trata datos de salud. Eso obliga a poder responder tres preguntas
-- en cualquier momento, con fecha y evidencia:
--   ¿qué datos tenemos de esta persona?
--   ¿quién los tocó y cuándo?
--   ¿cómo los entregamos o los borramos si nos lo pide?
--
-- La ley chilena 21.719 exige esto desde el 1 de diciembre de 2026, con multas
-- de hasta 20.000 UTM. Está construido desde el principio y no como un añadido
-- final, porque añadirlo después obliga a rehacer el modelo de datos.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Solicitudes de las personas sobre sus datos
-- -----------------------------------------------------------------------------
create type public.tipo_solicitud as enum
  ('acceso', 'rectificacion', 'cancelacion', 'oposicion', 'portabilidad');

create type public.estado_solicitud as enum
  ('recibida', 'verificando', 'en_proceso', 'atendida', 'rechazada');

create table public.solicitudes_datos (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizaciones(id) on delete cascade,
  paciente_id     uuid references public.pacientes(id) on delete set null,

  tipo            public.tipo_solicitud not null,
  solicitante     text not null,
  email           text,
  telefono        text,
  identidad_verificada_at timestamptz,
  metodo_verificacion text,

  estado          public.estado_solicitud not null default 'recibida',
  detalle         text,
  resolucion      text,
  export_url      text,                 -- enlace firmado y con caducidad

  recibida_at     timestamptz not null default now(),
  -- El plazo se calcula, no se recuerda.
  vence_at        timestamptz not null default now() + interval '30 days',
  atendida_at     timestamptz,
  gestionada_por  uuid references auth.users(id) on delete set null
);

create index solicitudes_abiertas on public.solicitudes_datos (org_id, vence_at)
  where estado not in ('atendida', 'rechazada');

create trigger auditar after insert or update or delete on public.solicitudes_datos
  for each row execute function app.auditar();

alter table public.solicitudes_datos enable row level security;
create policy ver on public.solicitudes_datos for select to authenticated
  using (org_id in (select app.mis_organizaciones()) and app.puede_configurar(org_id));
create policy gestionar on public.solicitudes_datos for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

-- -----------------------------------------------------------------------------
-- Derecho de acceso y portabilidad
--
-- Todo lo que la clínica guarda de una persona, en un solo objeto, listo para
-- entregar. Queda registrado que se hizo.
-- -----------------------------------------------------------------------------
create function public.exportar_paciente(p_paciente uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, app, pg_temp
as $$
declare
  v_org uuid;
  v_out jsonb;
begin
  select org_id into v_org from public.pacientes where id = p_paciente;
  if v_org is null then raise exception 'NO_ENCONTRADO'; end if;
  if not app.puede_configurar(v_org) then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'exportado_el', now(),
    'ficha', (select to_jsonb(p) from public.pacientes p where p.id = p_paciente),
    'consentimientos', (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb)
                        from public.consentimientos c where c.paciente_id = p_paciente),
    'citas', (select coalesce(jsonb_agg(to_jsonb(ci)), '[]'::jsonb)
              from public.citas ci where ci.paciente_id = p_paciente),
    'notas', (select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb)
              from public.notas n where n.paciente_id = p_paciente and n.eliminado_at is null),
    'conversaciones', (select coalesce(jsonb_agg(jsonb_build_object(
                          'fecha', m.creado_at, 'direccion', m.direccion,
                          'emisor', m.emisor,   'texto', m.cuerpo)), '[]'::jsonb)
                       from public.mensajes m
                       join public.conversaciones cv on cv.id = m.conversacion_id
                       where cv.paciente_id = p_paciente)
  ) into v_out;

  insert into public.auditoria (org_id, usuario_id, accion, entidad, entidad_id)
  values (v_org, auth.uid(), 'exportar', 'pacientes', p_paciente::text);

  return v_out;
end $$;

revoke all on function public.exportar_paciente(uuid) from public, anon;
grant execute on function public.exportar_paciente(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Derecho de cancelación
--
-- Anonimiza en lugar de borrar en cascada: la clínica está obligada a conservar
-- el registro contable y la trazabilidad de las atenciones. Lo personal
-- desaparece; la integridad de los libros se mantiene.
-- -----------------------------------------------------------------------------
create function public.anonimizar_paciente(p_paciente uuid, p_motivo text)
returns void
language plpgsql
security definer
set search_path = public, app, pg_temp
as $$
declare v_org uuid;
begin
  select org_id into v_org from public.pacientes where id = p_paciente;
  if v_org is null then raise exception 'NO_ENCONTRADO'; end if;
  if not app.puede_configurar(v_org) then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  update public.mensajes m
     set cuerpo = '[contenido eliminado a solicitud de la persona]', media_url = null
    from public.conversaciones cv
   where cv.id = m.conversacion_id and cv.paciente_id = p_paciente;

  update public.notas
     set cuerpo = '[eliminado]', eliminado_at = now()
   where paciente_id = p_paciente;

  update public.pacientes set
    nombre = 'Persona', apellido = 'eliminada',
    rut = null, email = null, telefono = null, telefono_crudo = null,
    fecha_nacimiento = null, notas = null, resumen_ia = null,
    etapa = 'bloqueado', eliminado_at = now()
  where id = p_paciente;

  insert into public.auditoria (org_id, usuario_id, accion, entidad, entidad_id, despues)
  values (v_org, auth.uid(), 'anonimizar', 'pacientes', p_paciente::text,
          jsonb_build_object('motivo', p_motivo));
end $$;

revoke all on function public.anonimizar_paciente(uuid, text) from public, anon;
grant execute on function public.anonimizar_paciente(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Registro de actividades de tratamiento
--
-- Qué datos se tratan, para qué, con qué base legal y quién más los ve.
-- Es lo primero que pide una fiscalización.
-- -----------------------------------------------------------------------------
create table public.tratamientos (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid references public.organizaciones(id) on delete cascade,  -- nulo = de OdyssAI
  nombre            text not null,
  finalidad         text not null,
  base_legal        text not null
                      check (base_legal in ('consentimiento','contrato','interes_legitimo','obligacion_legal')),
  categorias        text[] not null,
  datos_sensibles   boolean not null default false,
  encargados        text[] not null default '{}',
  meses_retencion   int,
  transferencia_internacional boolean not null default false,
  requiere_evaluacion boolean not null default false,
  evaluacion_url    text,
  creado_at         timestamptz not null default now(),
  actualizado_at    timestamptz not null default now()
);

alter table public.tratamientos enable row level security;
create policy ver on public.tratamientos for select to authenticated
  using (org_id is null or org_id in (select app.mis_organizaciones()));

insert into public.tratamientos
  (org_id, nombre, finalidad, base_legal, categorias, datos_sensibles, encargados,
   meses_retencion, transferencia_internacional, requiere_evaluacion)
values
  (null, 'Conversaciones por WhatsApp',
   'Atender consultas de pacientes y coordinar horas',
   'contrato', array['identificacion','contacto','contenido_comunicaciones'],
   false, array['Meta Platforms','Supabase','Vercel'], 36, true, false),

  (null, 'Asistencia con IA en la redacción de respuestas',
   'Sugerir borradores de respuesta al equipo de la clínica',
   'interes_legitimo', array['contenido_comunicaciones','datos_de_salud_indirectos'],
   true, array['Anthropic'], 0, true, true),

  (null, 'Agenda clínica y recordatorios',
   'Coordinar atenciones y reducir inasistencias',
   'contrato', array['identificacion','contacto','datos_de_salud'],
   true, array['Meta Platforms','Supabase'], 60, false, true),

  (null, 'Comunicaciones comerciales',
   'Enviar promociones y recordatorios de control a quienes lo autorizaron',
   'consentimiento', array['identificacion','contacto'],
   false, array['Meta Platforms'], 24, false, false);

-- -----------------------------------------------------------------------------
-- Incidentes de seguridad
--
-- La notificación a la autoridad tiene 72 horas. El reloj se calcula solo para
-- que nadie tenga que acordarse de contarlo durante una crisis.
-- -----------------------------------------------------------------------------
create type public.gravedad_incidente as enum ('baja', 'media', 'alta', 'critica');

create table public.incidentes (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid references public.organizaciones(id) on delete set null,
  detectado_at       timestamptz not null,
  gravedad           public.gravedad_incidente not null,
  descripcion        text not null,
  personas_afectadas int,
  categorias         text[],
  contenido_at       timestamptz,
  notificar_antes_de timestamptz,
  agencia_notificada_at  timestamptz,
  personas_notificadas_at timestamptz,
  informe_url        text,
  creado_at          timestamptz not null default now()
);

create function app.calcular_plazo_incidente()
returns trigger
language plpgsql
as $$
begin
  new.notificar_antes_de := new.detectado_at + interval '72 hours';
  return new;
end $$;

create trigger calcular_plazo before insert or update of detectado_at
  on public.incidentes
  for each row execute function app.calcular_plazo_incidente();

alter table public.incidentes enable row level security;
-- Sin políticas: solo el equipo de OdyssAI, con service_role.

-- -----------------------------------------------------------------------------
-- Retención
--
-- Qué se guarda, cuánto tiempo y qué se hace al vencer. Lo aplica un trabajo
-- nocturno; aquí solo se declara.
-- -----------------------------------------------------------------------------
create table public.retencion (
  entidad     text primary key,
  meses       int not null,
  estrategia  text not null check (estrategia in ('borrar','anonimizar')),
  activa      boolean not null default true
);

insert into public.retencion (entidad, meses, estrategia) values
  ('mensajes',               36, 'anonimizar'),
  ('borradores',              6, 'borrar'),
  ('auditoria',              60, 'borrar'),
  ('citas',                  60, 'anonimizar'),
  ('campanas_destinatarios', 24, 'borrar');

alter table public.retencion enable row level security;
create policy ver on public.retencion for select to authenticated using (true);
-- La política de retención es de plataforma: no la cambia una clínica.
