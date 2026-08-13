-- =============================================================================
-- OdyssAI · Pacientes
--
-- La ficha del paciente separa lo administrativo (nombre, RUT, teléfono) de lo
-- clínico (notas), porque no todo el equipo debe ver lo mismo.
--
-- El consentimiento es una entidad propia, no una casilla. Hay que poder
-- responder, con fecha y evidencia: ¿para qué autorizó esta persona, cuándo, y
-- por qué medio? De ahí depende que una campaña sea legal o no.
-- =============================================================================

create type public.etapa_paciente as enum
  ('contacto', 'interesado', 'paciente', 'inactivo', 'bloqueado');

create type public.origen_paciente as enum
  ('whatsapp', 'instagram', 'web', 'presencial', 'derivacion', 'importacion', 'otro');

create table public.pacientes (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,

  nombre         text not null,
  apellido       text,
  rut            text check (app.rut_valido(rut)),
  fecha_nacimiento date,
  email          text,
  telefono       text,          -- normalizado a E.164 por trigger
  telefono_crudo text,          -- tal como se ingresó, para poder mostrarlo igual

  etapa          public.etapa_paciente  not null default 'contacto',
  origen         public.origen_paciente not null default 'whatsapp',
  sede_id        uuid references public.sedes(id) on delete set null,
  responsable_id uuid references auth.users(id) on delete set null,

  notas          text,
  resumen_ia     text,          -- generado, siempre regenerable, nunca fuente de verdad
  visto_at       timestamptz,

  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  eliminado_at   timestamptz,

  constraint necesita_alguna_via_de_contacto
    check (eliminado_at is not null or telefono is not null or email is not null)
);

comment on constraint necesita_alguna_via_de_contacto on public.pacientes is
  'Una ficha activa necesita al menos un modo de contactar a la persona. Una '
  'ficha anonimizada por solicitud de la titular no: ahí el objetivo es '
  'justamente que no quede ningún dato de contacto.';

create function app.normalizar_paciente()
returns trigger
language plpgsql
as $$
begin
  new.telefono := app.telefono_e164(coalesce(new.telefono_crudo, new.telefono));
  new.nombre   := btrim(new.nombre);
  new.apellido := nullif(btrim(coalesce(new.apellido, '')), '');
  new.email    := nullif(lower(btrim(coalesce(new.email, ''))), '');
  return new;
end $$;

create trigger normalizar before insert or update on public.pacientes
  for each row execute function app.normalizar_paciente();
create trigger touch before update on public.pacientes
  for each row execute function app.marcar_actualizado();
create trigger auditar after insert or update or delete on public.pacientes
  for each row execute function app.auditar();

-- Un teléfono identifica a una persona dentro de una clínica, no entre clínicas.
create unique index pacientes_telefono on public.pacientes (org_id, telefono)
  where telefono is not null and eliminado_at is null;
create unique index pacientes_rut on public.pacientes (org_id, rut)
  where rut is not null and eliminado_at is null;
create index pacientes_etapa on public.pacientes (org_id, etapa) where eliminado_at is null;
create index pacientes_busqueda on public.pacientes
  using gin (app.texto_busqueda(nombre || ' ' || coalesce(apellido, '')) extensions.gin_trgm_ops);

alter table public.pacientes enable row level security;
create policy ver on public.pacientes for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.pacientes for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- -----------------------------------------------------------------------------
-- Etiquetas
-- -----------------------------------------------------------------------------
create table public.etiquetas (
  id     uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizaciones(id) on delete cascade,
  nombre text not null,
  color  text not null default '#0077FF',
  unique (org_id, nombre)
);

create table public.pacientes_etiquetas (
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  etiqueta_id uuid not null references public.etiquetas(id) on delete cascade,
  org_id      uuid not null references public.organizaciones(id) on delete cascade,
  primary key (paciente_id, etiqueta_id)
);
create index pacientes_etiquetas_por_etiqueta on public.pacientes_etiquetas (org_id, etiqueta_id);

alter table public.etiquetas           enable row level security;
alter table public.pacientes_etiquetas enable row level security;

create policy ver on public.etiquetas for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.etiquetas for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));
create policy ver on public.pacientes_etiquetas for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.pacientes_etiquetas for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- -----------------------------------------------------------------------------
-- Consentimientos
-- -----------------------------------------------------------------------------
create type public.proposito_consentimiento as enum
  ('mensajes_servicio', 'marketing', 'datos_salud', 'procesamiento_ia');

create type public.via_consentimiento as enum
  ('optin_whatsapp', 'formulario_web', 'firma_presencial', 'importacion', 'otro');

create table public.consentimientos (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizaciones(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  proposito   public.proposito_consentimiento not null,
  otorgado    boolean not null,
  via         public.via_consentimiento not null,
  evidencia   jsonb not null default '{}'::jsonb,   -- id del mensaje, URL, hash del PDF firmado
  otorgado_at timestamptz not null default now(),
  revocado_at timestamptz,
  creado_at   timestamptz not null default now()
);

create index consentimientos_consulta
  on public.consentimientos (org_id, paciente_id, proposito, otorgado_at desc);

create trigger auditar after insert or update or delete on public.consentimientos
  for each row execute function app.auditar();

alter table public.consentimientos enable row level security;
create policy ver on public.consentimientos for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.consentimientos for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- ¿Hay consentimiento vigente? Gana siempre el registro más reciente.
create function app.hay_consentimiento(p_paciente uuid, p_proposito public.proposito_consentimiento)
returns boolean
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select coalesce((
    select c.otorgado and c.revocado_at is null
    from public.consentimientos c
    where c.paciente_id = p_paciente and c.proposito = p_proposito
    order by c.otorgado_at desc
    limit 1
  ), false)
$$;
grant execute on function app.hay_consentimiento(uuid, public.proposito_consentimiento)
  to authenticated, service_role;

-- Única fuente permitida para destinatarios de campañas.
create view public.audiencia_marketing
with (security_invoker = true) as
select p.*
from public.pacientes p
where p.eliminado_at is null
  and p.etapa <> 'bloqueado'
  and p.telefono is not null
  and app.hay_consentimiento(p.id, 'marketing');

comment on view public.audiencia_marketing is
  'Pacientes legalmente contactables con fines comerciales. Las campañas se '
  'construyen desde aquí; nunca consultando `pacientes` directamente.';

-- -----------------------------------------------------------------------------
-- Notas
--
-- Las notas clínicas son dato sensible: quedan fuera del alcance del rol de
-- solo lectura, que existe para el contador o un socio externo.
-- -----------------------------------------------------------------------------
create type public.tipo_nota as enum ('general', 'clinica', 'administrativa');

create table public.notas (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  paciente_id    uuid not null references public.pacientes(id) on delete cascade,
  autor_id       uuid references auth.users(id) on delete set null,
  tipo           public.tipo_nota not null default 'general',
  cuerpo         text not null,
  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  eliminado_at   timestamptz
);

create index notas_paciente on public.notas (org_id, paciente_id, creado_at desc);

create trigger touch before update on public.notas
  for each row execute function app.marcar_actualizado();
create trigger auditar after insert or update or delete on public.notas
  for each row execute function app.auditar();

alter table public.notas enable row level security;
create policy ver on public.notas for select to authenticated
  using (
    org_id in (select app.mis_organizaciones())
    and (tipo <> 'clinica' or app.puede_editar(org_id))
  );
create policy editar on public.notas for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));
