-- =============================================================================
-- OdyssAI · Disponibilidad para el servidor
--
-- El asistente que redacta las respuestas necesita saber qué horas hay libres,
-- pero corre sin sesión de nadie: lo dispara un mensaje entrante, no una
-- persona. La función que ya existía exigía ser miembro de la clínica, así que
-- para el servidor era inalcanzable.
--
-- La solución no es duplicar el cálculo —eso llevaría a que el calendario y el
-- asistente ofrecieran horas distintas— sino separarlo de la comprobación de
-- permisos:
--
--   app.calcular_horarios      → el cálculo, sin preguntar quién llama
--   app.horarios_disponibles   → para personas: comprueba pertenencia y calcula
--   public.horarios_disponibles_org → para el servidor: solo rol de servicio
--
-- Una sola fuente de verdad, dos puertas de entrada.
-- =============================================================================

create function app.calcular_horarios(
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

revoke all on function
  app.calcular_horarios(uuid, uuid, date, date, uuid, uuid, int)
  from public, anon, authenticated;

-- La función para personas queda como una fachada: comprueba pertenencia y
-- delega. Su comportamiento visible no cambia.
create or replace function app.horarios_disponibles(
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
begin
  if p_org not in (select app.mis_organizaciones()) then
    raise exception 'SIN_ACCESO' using errcode = '42501';
  end if;

  return query
  select * from app.calcular_horarios(
    p_org, p_prestacion_id, p_desde, p_hasta, p_profesional_id, p_sede_id, p_paso_min
  );
end $$;

-- Puerta del servidor. Solo el rol de servicio, igual que la del token.
create function public.horarios_disponibles_org(
  p_org           uuid,
  p_prestacion_id uuid,
  p_desde         date,
  p_hasta         date
)
returns table (inicio timestamptz, fin timestamptz, profesional_id uuid)
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select * from app.calcular_horarios(p_org, p_prestacion_id, p_desde, p_hasta)
$$;

revoke all on function public.horarios_disponibles_org(uuid, uuid, date, date)
  from public, anon, authenticated;
grant execute on function public.horarios_disponibles_org(uuid, uuid, date, date)
  to service_role;
