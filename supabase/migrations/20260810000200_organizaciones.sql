-- =============================================================================
-- OdyssAI · Organizaciones y control de acceso
--
-- Todo lo relativo a "quién puede ver qué" vive en este archivo: la clínica,
-- las personas que trabajan en ella, sus roles, los helpers que usan las
-- políticas de seguridad y el registro de auditoría.
--
-- Principio: una clínica es una organización, no una cuenta de correo. Las
-- personas se relacionan con ella a través de una membresía con rol. Toda
-- tabla de negocio del sistema lleva `org_id` y filtra por él.
-- =============================================================================

create type public.rol_miembro    as enum ('propietario', 'admin', 'agente', 'lectura');
create type public.estado_miembro as enum ('activo', 'invitado', 'suspendido');
create type public.vertical       as enum ('dental', 'estetica', 'otro');

-- -----------------------------------------------------------------------------
-- La clínica
-- -----------------------------------------------------------------------------
create table public.organizaciones (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique
                     check (slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$'),
  razon_social     text not null,
  nombre           text not null,
  rut              text check (app.rut_valido(rut)),
  vertical         public.vertical not null default 'dental',
  pais             char(2) not null default 'CL',
  zona_horaria     text not null default 'America/Santiago',
  moneda           char(3) not null default 'CLP',
  logo_url         text,
  onboarding_completado_at timestamptz,
  creado_at        timestamptz not null default now(),
  actualizado_at   timestamptz not null default now(),
  eliminado_at     timestamptz
);

create trigger touch before update on public.organizaciones
  for each row execute function app.marcar_actualizado();

-- -----------------------------------------------------------------------------
-- Personas de la clínica
-- -----------------------------------------------------------------------------
create table public.membresias (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  usuario_id     uuid not null references auth.users(id) on delete cascade,
  rol            public.rol_miembro    not null default 'agente',
  estado         public.estado_miembro not null default 'activo',
  invitado_por   uuid references auth.users(id),
  ingreso_at     timestamptz,
  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  unique (org_id, usuario_id)
);

create index membresias_usuario on public.membresias (usuario_id) where estado = 'activo';
create index membresias_org     on public.membresias (org_id)     where estado = 'activo';

create trigger touch before update on public.membresias
  for each row execute function app.marcar_actualizado();

-- Una clínica sin propietario queda sin nadie que pueda gestionarla ni pagarla.
create function app.proteger_ultimo_propietario()
returns trigger
language plpgsql
as $$
declare v_otros int;
begin
  if old.rol <> 'propietario' or old.estado <> 'activo' then
    return coalesce(new, old);
  end if;

  select count(*) into v_otros
  from public.membresias
  where org_id = old.org_id
    and rol = 'propietario' and estado = 'activo'
    and id <> old.id;

  if v_otros = 0 and (tg_op = 'DELETE' or new.rol <> 'propietario' or new.estado <> 'activo') then
    raise exception 'ULTIMO_PROPIETARIO: la clínica debe conservar al menos un propietario activo'
      using errcode = 'check_violation',
            hint = 'Nombra otro propietario antes de cambiar este rol.';
  end if;

  return coalesce(new, old);
end $$;

create trigger ultimo_propietario before update or delete on public.membresias
  for each row execute function app.proteger_ultimo_propietario();

-- -----------------------------------------------------------------------------
-- Sedes
-- -----------------------------------------------------------------------------
create table public.sedes (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  nombre         text not null,
  direccion      text,
  comuna         text,
  region         text,
  telefono       text,
  es_principal   boolean not null default false,
  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  eliminado_at   timestamptz
);

create index sedes_org on public.sedes (org_id) where eliminado_at is null;
create unique index sedes_una_principal on public.sedes (org_id)
  where es_principal and eliminado_at is null;

create trigger touch before update on public.sedes
  for each row execute function app.marcar_actualizado();

-- -----------------------------------------------------------------------------
-- Equipo de OdyssAI
--
-- Tabla aparte, sin `org_id`. El personal de soporte no es miembro de ninguna
-- clínica: accede a una solo cuando existe un permiso explícito y con
-- caducidad, y ese acceso queda registrado como cualquier otro.
-- -----------------------------------------------------------------------------
create table public.equipo_odyssai (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  nivel      text not null default 'soporte' check (nivel in ('soporte','ingenieria','admin')),
  creado_at  timestamptz not null default now()
);

create table public.permisos_soporte (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizaciones(id) on delete cascade,
  usuario_id   uuid not null references auth.users(id) on delete cascade,
  otorgado_por uuid not null references auth.users(id),
  motivo       text not null,
  expira_at    timestamptz not null,
  revocado_at  timestamptz,
  creado_at    timestamptz not null default now()
);

create index permisos_soporte_vigentes on public.permisos_soporte (usuario_id, org_id)
  where revocado_at is null;

-- =============================================================================
-- HELPERS DE SEGURIDAD
--
-- SECURITY DEFINER para poder leer `membresias` sin que las políticas de esa
-- misma tabla se llamen a sí mismas. Viven en `app`, que no está expuesto por
-- la API, de modo que no son invocables desde fuera.
-- =============================================================================

create function app.mis_organizaciones()
returns setof uuid
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select m.org_id
  from public.membresias m
  where m.usuario_id = (select auth.uid())
    and m.estado = 'activo'
  union
  select p.org_id
  from public.permisos_soporte p
  join public.equipo_odyssai e on e.usuario_id = p.usuario_id
  where p.usuario_id = (select auth.uid())
    and p.revocado_at is null
    and p.expira_at > now()
$$;

create function app.tiene_rol(p_org uuid, p_roles public.rol_miembro[])
returns boolean
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select exists (
    select 1 from public.membresias m
    where m.org_id = p_org
      and m.usuario_id = (select auth.uid())
      and m.estado = 'activo'
      and m.rol = any(p_roles)
  )
$$;

-- Tres verbos, usados por todas las políticas del sistema.
create function app.puede_editar(p_org uuid) returns boolean language sql stable as $$
  select app.tiene_rol(p_org, array['propietario','admin','agente']::public.rol_miembro[])
$$;

create function app.puede_configurar(p_org uuid) returns boolean language sql stable as $$
  select app.tiene_rol(p_org, array['propietario','admin']::public.rol_miembro[])
$$;

create function app.puede_facturar(p_org uuid) returns boolean language sql stable as $$
  select app.tiene_rol(p_org, array['propietario']::public.rol_miembro[])
$$;

revoke all on function
  app.mis_organizaciones(), app.tiene_rol(uuid, public.rol_miembro[]),
  app.puede_editar(uuid), app.puede_configurar(uuid), app.puede_facturar(uuid)
  from public, anon;

grant execute on function
  app.mis_organizaciones(), app.tiene_rol(uuid, public.rol_miembro[]),
  app.puede_editar(uuid), app.puede_configurar(uuid), app.puede_facturar(uuid)
  to authenticated, service_role;

-- =============================================================================
-- REGISTRO DE AUDITORÍA
--
-- Se adjunta a cada tabla que contenga datos de personas. Guarda el antes y el
-- después de cada cambio, quién lo hizo y cuándo. Es infraestructura, no una
-- funcionalidad: sin esto no se puede responder a una consulta de un paciente
-- ni a una fiscalización.
-- =============================================================================
create table public.auditoria (
  id           bigint generated always as identity primary key,
  org_id       uuid,
  usuario_id   uuid,
  origen       text not null default 'usuario'
                 check (origen in ('usuario','sistema','soporte','webhook')),
  accion       text not null,
  entidad      text not null,
  entidad_id   text,
  antes        jsonb,
  despues      jsonb,
  ip           inet,
  agente       text,
  ocurrido_at  timestamptz not null default now()
);

create index auditoria_org     on public.auditoria (org_id, ocurrido_at desc);
create index auditoria_entidad on public.auditoria (entidad, entidad_id);
create index auditoria_usuario on public.auditoria (usuario_id, ocurrido_at desc);

create function app.auditar()
returns trigger
language plpgsql
security definer
set search_path = public, app, pg_temp
as $$
declare
  v_org uuid; v_antes jsonb; v_despues jsonb; v_id text;
begin
  if tg_op = 'DELETE' then
    v_antes := to_jsonb(old); v_despues := null;
  elsif tg_op = 'INSERT' then
    v_antes := null; v_despues := to_jsonb(new);
  else
    v_antes := to_jsonb(old); v_despues := to_jsonb(new);
    if v_antes - 'actualizado_at' = v_despues - 'actualizado_at' then
      return new;   -- nada cambió de fondo
    end if;
  end if;

  v_org := coalesce((v_despues ->> 'org_id')::uuid, (v_antes ->> 'org_id')::uuid);
  v_id  := coalesce(v_despues ->> 'id', v_antes ->> 'id');

  insert into public.auditoria (org_id, usuario_id, origen, accion, entidad, entidad_id, antes, despues)
  values (
    v_org,
    auth.uid(),
    case when auth.uid() is null then 'sistema' else 'usuario' end,
    lower(tg_op),
    tg_table_name,
    v_id,
    -- ningún secreto entra al registro
    v_antes   - 'access_token' - 'refresh_token' - 'token' - 'secreto',
    v_despues - 'access_token' - 'refresh_token' - 'token' - 'secreto'
  );

  return coalesce(new, old);
end $$;

-- =============================================================================
-- POLÍTICAS
--
-- Patrón único, repetido sin variación en todo el esquema:
--   ver      → org_id in (select app.mis_organizaciones())
--   editar   → + app.puede_editar(org_id)
--   ajustes  → + app.puede_configurar(org_id)
-- =============================================================================

alter table public.organizaciones    enable row level security;
alter table public.membresias        enable row level security;
alter table public.sedes             enable row level security;
alter table public.equipo_odyssai    enable row level security;
alter table public.permisos_soporte  enable row level security;
alter table public.auditoria         enable row level security;

-- `equipo_odyssai` y `permisos_soporte` quedan sin políticas a propósito:
-- solo alcanzables con service_role desde el panel interno.

create policy ver on public.organizaciones for select to authenticated
  using (id in (select app.mis_organizaciones()) and eliminado_at is null);
create policy editar on public.organizaciones for update to authenticated
  using (app.puede_configurar(id)) with check (app.puede_configurar(id));
-- El alta pasa por app.crear_organizacion(), nunca por INSERT directo.

create policy ver on public.membresias for select to authenticated
  using (usuario_id = (select auth.uid()) or org_id in (select app.mis_organizaciones()));
create policy gestionar on public.membresias for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

create policy ver on public.sedes for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.sedes for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

create policy ver on public.auditoria for select to authenticated
  using (org_id in (select app.mis_organizaciones()) and app.puede_configurar(org_id));
-- Sin política de escritura: solo entran filas por el trigger.

create trigger auditar after insert or update or delete on public.membresias
  for each row execute function app.auditar();

-- -----------------------------------------------------------------------------
-- Invitaciones
--
-- En la tabla se guarda solo el hash del token. El token en claro viaja una
-- única vez, en el correo. Si alguien lee la base, no puede entrar con él.
-- -----------------------------------------------------------------------------
create table public.invitaciones (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizaciones(id) on delete cascade,
  email        text not null check (position('@' in email) > 1),
  rol          public.rol_miembro not null default 'agente',
  token_hash   text not null unique,
  invitado_por uuid not null references auth.users(id),
  expira_at    timestamptz not null default now() + interval '7 days',
  aceptada_at  timestamptz,
  revocada_at  timestamptz,
  creado_at    timestamptz not null default now()
);

create unique index invitaciones_pendiente on public.invitaciones (org_id, lower(email))
  where aceptada_at is null and revocada_at is null;

alter table public.invitaciones enable row level security;
create policy gestionar on public.invitaciones for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

-- =============================================================================
-- Alta de una clínica
--
-- Transaccional: o queda todo (clínica + propietario + sede principal), o no
-- queda nada. No hay estado intermedio en el que alguien tenga una clínica sin
-- poder entrar a ella.
-- =============================================================================
create function public.crear_organizacion(
  p_razon_social text,
  p_nombre       text,
  p_slug         text,
  p_vertical     public.vertical default 'dental',
  p_rut          text default null
)
returns public.organizaciones
language plpgsql
security definer
set search_path = public, app, pg_temp
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_org     public.organizaciones;
begin
  if v_usuario is null then
    raise exception 'SIN_SESION' using errcode = '42501';
  end if;

  insert into public.organizaciones (slug, razon_social, nombre, vertical, rut)
  values (lower(p_slug), p_razon_social, p_nombre, p_vertical, p_rut)
  returning * into v_org;

  insert into public.membresias (org_id, usuario_id, rol, estado, ingreso_at)
  values (v_org.id, v_usuario, 'propietario', 'activo', now());

  insert into public.sedes (org_id, nombre, es_principal)
  values (v_org.id, p_nombre, true);

  insert into public.auditoria (org_id, usuario_id, accion, entidad, entidad_id, despues)
  values (v_org.id, v_usuario, 'insert', 'organizaciones', v_org.id::text, to_jsonb(v_org));

  return v_org;
end $$;

revoke all on function public.crear_organizacion(text, text, text, public.vertical, text)
  from public, anon;
grant execute on function public.crear_organizacion(text, text, text, public.vertical, text)
  to authenticated;
