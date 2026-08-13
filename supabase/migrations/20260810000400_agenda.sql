-- =============================================================================
-- OdyssAI · Agenda clínica
--
-- El corazón del producto. Una clínica no compra "un CRM": compra que su
-- agenda esté llena y que la gente llegue.
--
-- Dos garantías se resuelven en la base de datos y no en la interfaz, porque
-- dos personas pueden reservar el mismo hueco en el mismo segundo:
--   · una hora ocupada no se puede reservar dos veces
--   · una hora dentro de una ausencia no se puede reservar
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Prestaciones
-- -----------------------------------------------------------------------------
create table public.prestaciones (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  nombre         text not null,
  descripcion    text,
  duracion_min   int  not null check (duracion_min between 5 and 600),
  buffer_min     int  not null default 0 check (buffer_min between 0 and 120),
  precio_clp     int  check (precio_clp >= 0),
  precio_visible boolean not null default true,
  categoria      text,
  color          text not null default '#0077FF',
  activa         boolean not null default true,
  orden          int not null default 0,
  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  eliminado_at   timestamptz,
  unique (org_id, nombre)
);

create index prestaciones_activas on public.prestaciones (org_id, orden)
  where activa and eliminado_at is null;

create trigger touch before update on public.prestaciones
  for each row execute function app.marcar_actualizado();
create trigger auditar after insert or update or delete on public.prestaciones
  for each row execute function app.auditar();

alter table public.prestaciones enable row level security;
create policy ver on public.prestaciones for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.prestaciones for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

-- -----------------------------------------------------------------------------
-- Profesionales
--
-- No todos tienen cuenta en el sistema: la dentista sí, la asistente que solo
-- aparece en el calendario puede que no. Por eso `usuario_id` es opcional.
-- -----------------------------------------------------------------------------
create table public.profesionales (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  usuario_id     uuid references auth.users(id) on delete set null,
  nombre         text not null,
  tratamiento    text,                    -- "Dra.", "Dr.", "Cosmetóloga"
  especialidad   text,
  color          text not null default '#0077FF',
  activo         boolean not null default true,
  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  eliminado_at   timestamptz
);

create index profesionales_activos on public.profesionales (org_id)
  where activo and eliminado_at is null;
create unique index profesionales_usuario on public.profesionales (org_id, usuario_id)
  where usuario_id is not null;

create trigger touch before update on public.profesionales
  for each row execute function app.marcar_actualizado();

alter table public.profesionales enable row level security;
create policy ver on public.profesionales for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.profesionales for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

create table public.profesionales_prestaciones (
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  profesional_id uuid not null references public.profesionales(id) on delete cascade,
  prestacion_id  uuid not null references public.prestaciones(id) on delete cascade,
  primary key (profesional_id, prestacion_id)
);
create index profesionales_prestaciones_inv
  on public.profesionales_prestaciones (org_id, prestacion_id);

alter table public.profesionales_prestaciones enable row level security;
create policy ver on public.profesionales_prestaciones for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.profesionales_prestaciones for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

-- -----------------------------------------------------------------------------
-- Disponibilidad: el horario habitual y las excepciones
-- -----------------------------------------------------------------------------
create table public.reglas_disponibilidad (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  profesional_id uuid not null references public.profesionales(id) on delete cascade,
  sede_id        uuid references public.sedes(id) on delete cascade,
  dia_semana     int  not null check (dia_semana between 0 and 6),   -- 0 = domingo
  hora_inicio    time not null,
  hora_fin       time not null,
  vigente_desde  date,
  vigente_hasta  date,
  creado_at      timestamptz not null default now(),
  check (hora_fin > hora_inicio)
);
create index reglas_consulta
  on public.reglas_disponibilidad (org_id, profesional_id, dia_semana);

create table public.ausencias (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  profesional_id uuid references public.profesionales(id) on delete cascade,  -- nulo = toda la clínica
  motivo         text,
  inicio_at      timestamptz not null,
  fin_at         timestamptz not null,
  creado_at      timestamptz not null default now(),
  check (fin_at > inicio_at)
);
create index ausencias_consulta on public.ausencias
  using gist (org_id, tstzrange(inicio_at, fin_at));

alter table public.reglas_disponibilidad enable row level security;
alter table public.ausencias             enable row level security;

create policy ver on public.reglas_disponibilidad for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.reglas_disponibilidad for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));
create policy ver on public.ausencias for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.ausencias for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- -----------------------------------------------------------------------------
-- Citas
-- -----------------------------------------------------------------------------
create type public.estado_cita as enum
  ('pendiente', 'confirmada', 'llego', 'atendida', 'no_asistio', 'cancelada');

create type public.canal_reserva as enum
  ('app', 'whatsapp', 'web', 'telefono', 'presencial');

create table public.citas (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,
  sede_id        uuid not null references public.sedes(id),
  paciente_id    uuid not null references public.pacientes(id) on delete restrict,
  prestacion_id  uuid not null references public.prestaciones(id) on delete restrict,
  profesional_id uuid not null references public.profesionales(id) on delete restrict,

  inicio_at      timestamptz not null,
  fin_at         timestamptz not null,
  estado         public.estado_cita not null default 'pendiente',

  reservada_por  uuid references auth.users(id) on delete set null,
  canal          public.canal_reserva not null default 'app',
  precio_clp     int check (precio_clp >= 0),
  notas          text,

  cancelada_at   timestamptz,
  cancelada_por  uuid references auth.users(id) on delete set null,
  motivo_cancelacion text,

  google_event_id text,

  creado_at      timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),

  check (fin_at > inicio_at),
  check (estado <> 'cancelada' or cancelada_at is not null),

  -- Dos recepcionistas reservando el mismo hueco a la vez: una gana, la otra
  -- recibe un error. Sin condiciones de carrera y sin depender del frontend.
  constraint citas_sin_solape
    exclude using gist (
      profesional_id with =,
      tstzrange(inicio_at, fin_at) with &&
    ) where (estado <> 'cancelada')
);

create index citas_agenda   on public.citas (org_id, sede_id, inicio_at)
  where estado <> 'cancelada';
create index citas_paciente on public.citas (org_id, paciente_id, inicio_at desc);
create index citas_proximas on public.citas (org_id, inicio_at)
  where estado in ('pendiente', 'confirmada');

create trigger touch before update on public.citas
  for each row execute function app.marcar_actualizado();
create trigger auditar after insert or update or delete on public.citas
  for each row execute function app.auditar();

alter table public.citas enable row level security;
create policy ver on public.citas for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.citas for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- La duración sale de la prestación; las ausencias bloquean la reserva.
create function app.validar_cita()
returns trigger
language plpgsql
set search_path = public, app, pg_temp
as $$
declare v_choques int;
begin
  if new.fin_at is null then
    select new.inicio_at + make_interval(mins => p.duracion_min + p.buffer_min)
      into new.fin_at
    from public.prestaciones p where p.id = new.prestacion_id;
  end if;

  if new.estado <> 'cancelada' then
    select count(*) into v_choques
    from public.ausencias a
    where a.org_id = new.org_id
      and (a.profesional_id is null or a.profesional_id = new.profesional_id)
      and tstzrange(a.inicio_at, a.fin_at) && tstzrange(new.inicio_at, new.fin_at);

    if v_choques > 0 then
      raise exception 'PROFESIONAL_NO_DISPONIBLE: hay una ausencia registrada en ese horario'
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end $$;

create trigger validar before insert or update on public.citas
  for each row execute function app.validar_cita();

-- -----------------------------------------------------------------------------
-- Recordatorios
--
-- Se crean junto con la cita y los envía un trabajo programado. La inasistencia
-- es el costo más caro y más invisible de una clínica.
-- -----------------------------------------------------------------------------
create type public.estado_recordatorio as enum
  ('programado', 'enviado', 'fallido', 'omitido', 'cancelado');

create table public.recordatorios (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizaciones(id) on delete cascade,
  cita_id       uuid not null references public.citas(id) on delete cascade,
  horas_antes   int not null,
  programado_at timestamptz not null,
  enviado_at    timestamptz,
  estado        public.estado_recordatorio not null default 'programado',
  error         text,
  creado_at     timestamptz not null default now(),
  unique (cita_id, horas_antes)
);
create index recordatorios_pendientes on public.recordatorios (programado_at)
  where estado = 'programado';

alter table public.recordatorios enable row level security;
create policy ver on public.recordatorios for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.recordatorios for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- Al crear una cita se programan sus recordatorios; al cancelarla se anulan.
create function app.programar_recordatorios()
returns trigger
language plpgsql
set search_path = public, app, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.recordatorios (org_id, cita_id, horas_antes, programado_at)
    select new.org_id, new.id, h, new.inicio_at - make_interval(hours => h)
    from unnest(array[24, 2]) as h
    where new.inicio_at - make_interval(hours => h) > now();

  elsif new.estado = 'cancelada' and old.estado <> 'cancelada' then
    update public.recordatorios
       set estado = 'cancelado'
     where cita_id = new.id and estado = 'programado';

  elsif new.inicio_at <> old.inicio_at then
    update public.recordatorios r
       set programado_at = new.inicio_at - make_interval(hours => r.horas_antes)
     where r.cita_id = new.id and r.estado = 'programado';
  end if;

  return new;
end $$;

create trigger programar_recordatorios after insert or update on public.citas
  for each row execute function app.programar_recordatorios();

-- =============================================================================
-- Motor de disponibilidad
--
-- Devuelve los huecos reales para una prestación en un rango de fechas:
--
--   horario habitual − ausencias − citas existentes − buffers − pasado
--
-- Vive en la base de datos y no en el frontend porque tres consumidores
-- distintos necesitan exactamente la misma respuesta: el calendario del
-- equipo, el asistente que responde por WhatsApp y la futura página pública
-- de reservas. Una sola fuente evita que ofrezcan horas distintas.
-- =============================================================================
create function app.horarios_disponibles(
  p_org           uuid,
  p_prestacion_id uuid,
  p_desde         date,
  p_hasta         date,
  p_profesional_id uuid default null,
  p_sede_id       uuid default null,
  p_paso_min      int  default 15
)
returns table (inicio timestamptz, fin timestamptz, profesional_id uuid)
language plpgsql
stable
security definer
set search_path = public, app, pg_temp
as $$
declare
  v_tz  text;
  v_dur interval;
begin
  if p_org not in (select app.mis_organizaciones()) then
    raise exception 'SIN_ACCESO' using errcode = '42501';
  end if;
  if p_hasta - p_desde > 90 then
    raise exception 'RANGO_MUY_AMPLIO: máximo 90 días por consulta';
  end if;

  select o.zona_horaria into v_tz
  from public.organizaciones o where o.id = p_org;

  select make_interval(mins => p.duracion_min + p.buffer_min) into v_dur
  from public.prestaciones p
  where p.id = p_prestacion_id and p.org_id = p_org and p.eliminado_at is null;

  if v_dur is null then
    raise exception 'PRESTACION_NO_ENCONTRADA';
  end if;

  return query
  with dias as (
    select d::date as dia
    from generate_series(p_desde, p_hasta, interval '1 day') d
  ),
  habilitados as (
    select pr.id
    from public.profesionales pr
    join public.profesionales_prestaciones pp on pp.profesional_id = pr.id
    where pr.org_id = p_org
      and pr.activo and pr.eliminado_at is null
      and pp.prestacion_id = p_prestacion_id
      and (p_profesional_id is null or pr.id = p_profesional_id)
  ),
  bloques as (
    select h.id as prof, d.dia, r.hora_inicio, r.hora_fin
    from dias d
    join public.reglas_disponibilidad r
      on r.org_id = p_org
     and r.dia_semana = extract(dow from d.dia)::int
     and (r.vigente_desde is null or d.dia >= r.vigente_desde)
     and (r.vigente_hasta is null or d.dia <= r.vigente_hasta)
     and (p_sede_id is null or r.sede_id is null or r.sede_id = p_sede_id)
    join habilitados h on h.id = r.profesional_id
  ),
  candidatos as (
    select b.prof, s as ini, s + v_dur as fin
    from bloques b
    cross join lateral generate_series(
      ((b.dia + b.hora_inicio) at time zone v_tz),
      ((b.dia + b.hora_fin)    at time zone v_tz) - v_dur,
      make_interval(mins => p_paso_min)
    ) s
  )
  select c.ini, c.fin, c.prof
  from candidatos c
  where c.ini > now()
    and not exists (
      select 1 from public.citas ci
      where ci.profesional_id = c.prof
        and ci.estado <> 'cancelada'
        and tstzrange(ci.inicio_at, ci.fin_at) && tstzrange(c.ini, c.fin)
    )
    and not exists (
      select 1 from public.ausencias a
      where a.org_id = p_org
        and (a.profesional_id is null or a.profesional_id = c.prof)
        and tstzrange(a.inicio_at, a.fin_at) && tstzrange(c.ini, c.fin)
    )
  order by c.ini, c.prof;
end $$;

grant execute on function
  app.horarios_disponibles(uuid, uuid, date, date, uuid, uuid, int)
  to authenticated, service_role;
