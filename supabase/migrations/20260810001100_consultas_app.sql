-- =============================================================================
-- OdyssAI · Consultas desde la aplicación
--
-- Las funciones del esquema `app` no son alcanzables desde el navegador, que es
-- justo lo que se busca para las de seguridad. Pero la agenda y el buscador de
-- pacientes sí tienen que poder llamarse desde una pantalla.
--
-- Estas son esas puertas: viven en `public`, comprueban permisos y delegan en
-- la lógica que ya existe. Ninguna duplica un cálculo.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Horas disponibles, para la pantalla de reserva
-- -----------------------------------------------------------------------------
create function public.horarios_disponibles(
  p_org            uuid,
  p_prestacion_id  uuid,
  p_desde          date,
  p_hasta          date,
  p_profesional_id uuid default null,
  p_sede_id        uuid default null
)
returns table (inicio timestamptz, fin timestamptz, profesional_id uuid)
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select * from app.horarios_disponibles(
    p_org, p_prestacion_id, p_desde, p_hasta, p_profesional_id, p_sede_id
  )
$$;

-- `app.horarios_disponibles` ya comprueba que quien llama pertenezca a la
-- clínica, así que basta con exponerla.
revoke all on function public.horarios_disponibles(uuid, uuid, date, date, uuid, uuid)
  from public, anon;
grant execute on function public.horarios_disponibles(uuid, uuid, date, date, uuid, uuid)
  to authenticated;

-- -----------------------------------------------------------------------------
-- Buscador de pacientes
--
-- Usa el índice de búsqueda sin tildes: «munoz» encuentra «Muñoz», y «cami»
-- encuentra «Camila». Es SECURITY INVOKER, así que la seguridad por fila sigue
-- aplicándose y nadie encuentra pacientes de otra clínica.
-- -----------------------------------------------------------------------------
create function public.buscar_pacientes(
  p_texto  text,
  p_limite int default 20
)
returns setof public.pacientes
language sql
stable
security invoker
set search_path = public, app, pg_temp
as $$
  with consulta as (
    select
      btrim(coalesce(p_texto, ''))                              as texto,
      -- Los dígitos se extraen aparte para buscar por teléfono o RUT. Si el
      -- texto no trae ninguno, esas condiciones NO deben aplicarse: `like
      -- '%%'` coincide con todo, y el buscador devolvería la clínica entera.
      nullif(regexp_replace(coalesce(p_texto, ''), '[^0-9]', '', 'g'), '')      as digitos,
      nullif(upper(regexp_replace(coalesce(p_texto, ''), '[^0-9kK]', '', 'g')), '') as rut
  )
  select p.*
  from public.pacientes p, consulta c
  where p.eliminado_at is null
    and (
      c.texto = ''
      or app.texto_busqueda(p.nombre || ' ' || coalesce(p.apellido, ''))
         like '%' || app.texto_busqueda(c.texto) || '%'
      or (c.digitos is not null and p.telefono like '%' || c.digitos || '%')
      or (c.rut is not null and length(c.rut) >= 4 and p.rut like '%' || c.rut || '%')
    )
  order by p.visto_at desc nulls last, p.nombre
  limit least(greatest(p_limite, 1), 100)
$$;

revoke all on function public.buscar_pacientes(text, int) from public, anon;
grant execute on function public.buscar_pacientes(text, int) to authenticated;

-- -----------------------------------------------------------------------------
-- Reservar una hora
--
-- La reserva podría hacerse con un INSERT normal —la restricción de la tabla ya
-- impide el doble booking—, pero se hace aquí para poder devolver alternativas
-- concretas cuando el hueco se acaba de ocupar. Decirle a una recepcionista
-- «ese horario ya no está, pero hay a las 10:30 y a las 11:15» es mucho mejor
-- que un error.
-- -----------------------------------------------------------------------------
create function public.reservar_hora(
  p_org            uuid,
  p_paciente_id    uuid,
  p_prestacion_id  uuid,
  p_profesional_id uuid,
  p_sede_id        uuid,
  p_inicio         timestamptz,
  p_canal          public.canal_reserva default 'app',
  p_notas          text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public, app, pg_temp
as $$
declare
  v_cita public.citas;
  v_alternativas jsonb;
begin
  begin
    insert into public.citas (
      org_id, sede_id, paciente_id, prestacion_id, profesional_id,
      inicio_at, reservada_por, canal, notas,
      precio_clp
    )
    values (
      p_org, p_sede_id, p_paciente_id, p_prestacion_id, p_profesional_id,
      p_inicio, auth.uid(), p_canal, p_notas,
      (select precio_clp from public.prestaciones where id = p_prestacion_id)
    )
    returning * into v_cita;

    return jsonb_build_object('ok', true, 'cita', to_jsonb(v_cita));

  exception
    when exclusion_violation then
      -- Alguien reservó ese mismo hueco mientras esta persona lo elegía.
      select coalesce(jsonb_agg(h.inicio order by h.inicio), '[]'::jsonb)
        into v_alternativas
      from (
        select inicio from public.horarios_disponibles(
          p_org, p_prestacion_id,
          (p_inicio at time zone 'America/Santiago')::date,
          (p_inicio at time zone 'America/Santiago')::date + 2,
          p_profesional_id
        )
        limit 4
      ) h;

      return jsonb_build_object(
        'ok', false,
        'motivo', 'hora_ocupada',
        'alternativas', v_alternativas
      );

    when check_violation then
      return jsonb_build_object('ok', false, 'motivo', 'profesional_no_disponible');
  end;
end $$;

revoke all on function public.reservar_hora(
  uuid, uuid, uuid, uuid, uuid, timestamptz, public.canal_reserva, text
) from public, anon;
grant execute on function public.reservar_hora(
  uuid, uuid, uuid, uuid, uuid, timestamptz, public.canal_reserva, text
) to authenticated;

-- Puerta de la función de permisos. Cualquier sesión válida puede preguntar si
-- tiene derecho a algo; la respuesta incluye el uso actual y el tope.
create function public.puede(p_org uuid, p_clave text)
returns jsonb
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select app.puede(p_org, p_clave)
$$;

grant execute on function public.puede(uuid, text) to authenticated, service_role;
