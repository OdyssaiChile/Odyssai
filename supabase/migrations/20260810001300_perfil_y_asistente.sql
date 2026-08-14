-- =============================================================================
-- OdyssAI · Perfil de la clínica, canales múltiples y modo ausencia
--
-- Todo lo que el asistente necesita saber para responder como esa clínica y no
-- como un robot genérico, más las piezas que permiten que atienda solo cuando
-- no hay nadie.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Perfil de la clínica
--
-- Una fila por organización. Es el contexto que se le entrega al asistente en
-- cada borrador: quiénes son, cómo hablan, qué atienden, qué responden siempre.
--
-- Deliberadamente NO incluye un catálogo de servicios: eso ya vive en
-- `prestaciones`, que además alimenta la agenda. Tener las dos cosas fue uno de
-- los errores del sistema anterior; los precios terminaban distintos según
-- dónde se miraran.
-- -----------------------------------------------------------------------------
create table public.perfil_clinica (
  org_id            uuid primary key references public.organizaciones(id) on delete cascade,

  -- Quiénes son. Texto libre, largo: el asistente lo lee entero.
  descripcion       text,
  historia          text,
  equipo            text,
  sitio_web         text,

  -- Cómo habla el asistente en nombre de la clínica.
  tono              text not null default
    'Cercano y profesional. Trato de tú. Claro, sin tecnicismos. Nunca robótico.',

  -- Horario de atención al público, distinto del horario de cada profesional.
  -- Se guarda como JSON porque es información para leer, no para calcular:
  -- los huecos de la agenda salen de `reglas_disponibilidad`.
  horario_atencion  jsonb not null default '{}'::jsonb,

  telefono_urgencias text,
  completado_at     timestamptz,
  creado_at         timestamptz not null default now(),
  actualizado_at    timestamptz not null default now()
);

create trigger touch before update on public.perfil_clinica
  for each row execute function app.marcar_actualizado();

alter table public.perfil_clinica enable row level security;

create policy ver on public.perfil_clinica for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.perfil_clinica for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

-- Cada clínica nueva arranca con su perfil creado, aunque vacío.
create function app.crear_perfil_inicial()
returns trigger language plpgsql
set search_path = public, app, pg_temp as $$
begin
  insert into public.perfil_clinica (org_id) values (new.id)
  on conflict (org_id) do nothing;
  return new;
end $$;

create trigger crear_perfil after insert on public.organizaciones
  for each row execute function app.crear_perfil_inicial();

-- -----------------------------------------------------------------------------
-- Preguntas frecuentes
--
-- El asistente las responde tal cual, sin inventar. Es la forma más barata que
-- tiene una clínica de controlar qué se dice sobre precios, formas de pago o
-- requisitos previos.
-- -----------------------------------------------------------------------------
create table public.preguntas_frecuentes (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizaciones(id) on delete cascade,
  pregunta    text not null,
  respuesta   text not null,
  orden       int not null default 0,
  activa      boolean not null default true,
  creado_at   timestamptz not null default now(),
  actualizado_at timestamptz not null default now()
);

create index preguntas_frecuentes_org on public.preguntas_frecuentes (org_id, orden)
  where activa;

create trigger touch before update on public.preguntas_frecuentes
  for each row execute function app.marcar_actualizado();

alter table public.preguntas_frecuentes enable row level security;
create policy ver on public.preguntas_frecuentes for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.preguntas_frecuentes for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

-- -----------------------------------------------------------------------------
-- Información clínica de las prestaciones
--
-- Lo que el asistente debe saber para no meter la pata: si un tratamiento está
-- contraindicado en embarazo, si requiere evaluación previa, cuánto dura el
-- efecto. El sistema anterior guardaba esto como texto suelto en un catálogo
-- paralelo; aquí va donde corresponde.
-- -----------------------------------------------------------------------------
alter table public.prestaciones
  add column descripcion_publica text,
  add column contraindicaciones  text,
  add column requiere_evaluacion boolean not null default false,
  add column duracion_efecto     text;

comment on column public.prestaciones.contraindicaciones is
  'El asistente debe mencionarlas cuando alguien consulta por esta prestación.';

-- =============================================================================
-- Canales: WhatsApp, Instagram y correo
--
-- La promesa es "un paciente, todos sus canales". La estructura ya lo permitía
-- —`conversaciones` es única por (canal, paciente)— así que solo hace falta
-- admitir los otros orígenes.
-- =============================================================================

alter type public.origen_paciente add value if not exists 'email' after 'web';

create type public.proveedor_canal as enum
  ('meta_cloud', 'instagram', 'email');

alter table public.canales
  alter column proveedor drop default;

alter table public.canales
  alter column proveedor type public.proveedor_canal
  using (case
    when proveedor in ('meta_cloud', 'instagram', 'email') then proveedor
    else 'meta_cloud'
  end)::public.proveedor_canal;

alter table public.canales
  alter column proveedor set default 'meta_cloud';

-- Instagram y correo no tienen `phone_number_id`. Se relaja la exigencia y se
-- agrega el identificador genérico que cada proveedor usa.
alter table public.canales
  alter column phone_number_id drop not null,
  add column identificador text,
  add column etiqueta text;

comment on column public.canales.identificador is
  'Identificador del canal según el proveedor: phone_number_id en WhatsApp, '
  'id de la cuenta en Instagram, dirección en correo.';

update public.canales set identificador = phone_number_id where identificador is null;

-- =============================================================================
-- Segmentos de paciente
--
-- Nexus los tenía como etiquetas que alguien debía mantener a mano; en una
-- semana quedaban obsoletas. Aquí se calculan a partir de la actividad real.
-- =============================================================================

create type public.segmento_paciente as enum
  ('nuevo', 'recurrente', 'frecuente', 'ocasional', 'inactivo');

create function app.segmento_de(p_paciente uuid)
returns public.segmento_paciente
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  with h as (
    select
      count(*) filter (where estado = 'atendida')                      as atendidas,
      max(inicio_at) filter (where estado = 'atendida')                as ultima,
      min(inicio_at) filter (where estado = 'atendida')                as primera
    from public.citas
    where paciente_id = p_paciente and estado <> 'cancelada'
  )
  select case
    when h.atendidas = 0 then 'nuevo'
    when h.ultima < now() - interval '12 months' then 'inactivo'
    when h.atendidas >= 6 then 'frecuente'
    when h.atendidas >= 2 then 'recurrente'
    else 'ocasional'
  end::public.segmento_paciente
  from h
$$;

grant execute on function app.segmento_de(uuid) to authenticated, service_role;

create view public.pacientes_con_segmento
with (security_invoker = true) as
select p.*, app.segmento_de(p.id) as segmento
from public.pacientes p
where p.eliminado_at is null;

-- =============================================================================
-- Modo ausencia
--
-- Cuando no hay nadie en la clínica, el asistente contesta. Qué puede decir y
-- qué no lo decide la clínica, con dos excepciones que no son configurables:
--
--   · Nunca opina sobre salud. Ni con el permiso activado.
--   · Siempre avisa al equipo ante una señal de urgencia. En el sistema
--     anterior esto era un interruptor; en salud no se ofrece apagarlo.
-- =============================================================================

create table public.modo_ausencia (
  org_id            uuid primary key references public.organizaciones(id) on delete cascade,

  activo            boolean not null default false,
  desde_at          timestamptz,
  hasta_at          timestamptz,

  -- El primer mensaje que recibe quien escribe. Los siguientes los redacta el
  -- asistente con el perfil de la clínica.
  mensaje_bienvenida text,

  -- Qué puede hacer el asistente sin preguntar.
  puede_dar_precios  boolean not null default true,
  puede_agendar      boolean not null default false,
  puede_reagendar    boolean not null default false,

  -- A quién avisar cuando detecta una urgencia. Si está vacío, se avisa a
  -- quienes tengan rol de propietario.
  avisar_a          text,

  creado_at         timestamptz not null default now(),
  actualizado_at    timestamptz not null default now(),

  check (hasta_at is null or desde_at is null or hasta_at > desde_at)
);

create trigger touch before update on public.modo_ausencia
  for each row execute function app.marcar_actualizado();

create trigger auditar after insert or update or delete on public.modo_ausencia
  for each row execute function app.auditar();

alter table public.modo_ausencia enable row level security;
create policy ver on public.modo_ausencia for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.modo_ausencia for all to authenticated
  using (app.puede_configurar(org_id)) with check (app.puede_configurar(org_id));

/**
 * ¿Está la clínica en modo ausencia ahora mismo?
 *
 * Se comprueba el interruptor y la ventana de fechas: dejar el modo activado y
 * que caduque solo es más seguro que depender de que alguien lo apague al
 * volver.
 */
create function app.en_ausencia(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select coalesce((
    select a.activo
       and (a.desde_at is null or a.desde_at <= now())
       and (a.hasta_at is null or a.hasta_at > now())
    from public.modo_ausencia a where a.org_id = p_org
  ), false)
$$;

grant execute on function app.en_ausencia(uuid) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Escaladas
--
-- Cuando el asistente detecta dolor, sangrado, una reacción a un tratamiento o
-- lenguaje de urgencia, deja constancia y avisa. No responde el mensaje: en esa
-- situación la respuesta correcta es una persona.
-- -----------------------------------------------------------------------------
create type public.motivo_escalada as enum
  ('urgencia_clinica', 'reclamo', 'peticion_humano', 'fuera_de_alcance');

create table public.escaladas (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizaciones(id) on delete cascade,
  conversacion_id uuid not null references public.conversaciones(id) on delete cascade,
  mensaje_id      uuid references public.mensajes(id) on delete set null,
  motivo          public.motivo_escalada not null,
  detalle         text,
  atendida_at     timestamptz,
  atendida_por    uuid references auth.users(id) on delete set null,
  creado_at       timestamptz not null default now()
);

create index escaladas_pendientes on public.escaladas (org_id, creado_at desc)
  where atendida_at is null;

alter table public.escaladas enable row level security;
create policy ver on public.escaladas for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy editar on public.escaladas for all to authenticated
  using (app.puede_editar(org_id)) with check (app.puede_editar(org_id));

-- =============================================================================
-- Actividad del asistente
--
-- Una sola línea de tiempo con lo que el sistema hizo o hará: citas,
-- recordatorios, borradores y escaladas.
--
-- Es una vista, no una tabla. Duplicar estos eventos en una tabla de
-- "acciones" obligaría a mantener dos verdades sincronizadas, y la copia
-- siempre termina desfasada.
-- =============================================================================
create view public.actividad
with (security_invoker = true) as
  select
    'cita'::text                                   as tipo,
    c.id                                           as id,
    c.org_id,
    c.inicio_at                                    as cuando,
    c.estado::text                                 as estado,
    coalesce(p.nombre || ' ' || coalesce(p.apellido, ''), 'Paciente') as quien,
    pr.nombre                                      as detalle,
    c.canal::text                                  as origen
  from public.citas c
  join public.pacientes p    on p.id = c.paciente_id
  join public.prestaciones pr on pr.id = c.prestacion_id

  union all

  select
    'recordatorio',
    r.id,
    r.org_id,
    r.programado_at,
    r.estado::text,
    coalesce(p.nombre || ' ' || coalesce(p.apellido, ''), 'Paciente'),
    r.horas_antes || ' h antes de la hora',
    'automatico'
  from public.recordatorios r
  join public.citas c     on c.id = r.cita_id
  join public.pacientes p on p.id = c.paciente_id

  union all

  select
    'borrador',
    b.id,
    b.org_id,
    b.creado_at,
    b.estado::text,
    coalesce(p.nombre || ' ' || coalesce(p.apellido, ''), 'Paciente'),
    left(b.cuerpo, 90),
    'asistente'
  from public.borradores b
  join public.conversaciones cv on cv.id = b.conversacion_id
  join public.pacientes p       on p.id = cv.paciente_id

  union all

  select
    'escalada',
    e.id,
    e.org_id,
    e.creado_at,
    case when e.atendida_at is null then 'pendiente' else 'atendida' end,
    coalesce(p.nombre || ' ' || coalesce(p.apellido, ''), 'Paciente'),
    e.motivo::text,
    'asistente'
  from public.escaladas e
  join public.conversaciones cv on cv.id = e.conversacion_id
  join public.pacientes p       on p.id = cv.paciente_id;

comment on view public.actividad is
  'Todo lo que OdyssAI gestiona, en una línea de tiempo. Vista sobre las tablas '
  'existentes: no duplica estado.';

-- =============================================================================
-- Puesta en marcha
--
-- Los pasos NO se marcan a mano. El sistema anterior tenía un botón de "marcar
-- como hecho" que permitía completar el recorrido sin configurar nada: el
-- tutorial decía 5/5 y la clínica seguía sin poder agendar.
--
-- Aquí cada paso se verifica contra la base.
-- =============================================================================
create function public.progreso_puesta_en_marcha(p_org uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select jsonb_build_object(
    'perfil', exists (
      select 1 from public.perfil_clinica
      where org_id = p_org and length(coalesce(descripcion, '')) > 80
    ),
    'prestaciones', (
      select count(*) >= 1 from public.prestaciones
      where org_id = p_org and activa and eliminado_at is null
    ),
    'equipo_clinico', (
      select count(*) >= 1 from public.profesionales
      where org_id = p_org and activo and eliminado_at is null
    ),
    'horarios', exists (
      select 1 from public.reglas_disponibilidad where org_id = p_org
    ),
    'whatsapp', exists (
      select 1 from public.canales
      where org_id = p_org and estado = 'conectado'
    ),
    'preguntas', (
      select count(*) >= 3 from public.preguntas_frecuentes
      where org_id = p_org and activa
    )
  )
$$;

grant execute on function public.progreso_puesta_en_marcha(uuid)
  to authenticated, service_role;

-- =============================================================================
-- Contexto completo para el asistente
--
-- Una sola llamada devuelve todo lo que necesita para redactar: quién es la
-- clínica, cómo habla, qué atiende, qué responde siempre, y si está en modo
-- ausencia. Antes esto eran seis consultas desde la aplicación.
-- =============================================================================
create function public.contexto_asistente(p_org uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select jsonb_build_object(
    'clinica', (
      select jsonb_build_object(
        'nombre', o.nombre,
        'vertical', o.vertical,
        'comuna', (select s.comuna from public.sedes s
                   where s.org_id = o.id and s.es_principal limit 1)
      )
      from public.organizaciones o where o.id = p_org
    ),
    'perfil', (
      select to_jsonb(pf) - 'org_id' - 'creado_at' - 'actualizado_at'
      from public.perfil_clinica pf where pf.org_id = p_org
    ),
    'prestaciones', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'nombre', pr.nombre,
        'duracion_min', pr.duracion_min,
        'precio_clp', case when pr.precio_visible then pr.precio_clp end,
        'descripcion', pr.descripcion_publica,
        'contraindicaciones', pr.contraindicaciones,
        'requiere_evaluacion', pr.requiere_evaluacion
      ) order by pr.orden), '[]'::jsonb)
      from public.prestaciones pr
      where pr.org_id = p_org and pr.activa and pr.eliminado_at is null
    ),
    'preguntas', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'pregunta', f.pregunta, 'respuesta', f.respuesta
      ) order by f.orden), '[]'::jsonb)
      from public.preguntas_frecuentes f
      where f.org_id = p_org and f.activa
    ),
    'ausencia', (
      select case when app.en_ausencia(p_org) then
        jsonb_build_object(
          'activo', true,
          'hasta', a.hasta_at,
          'bienvenida', a.mensaje_bienvenida,
          'puede_dar_precios', a.puede_dar_precios,
          'puede_agendar', a.puede_agendar
        )
      else jsonb_build_object('activo', false) end
      from public.modo_ausencia a where a.org_id = p_org
    )
  )
$$;

revoke all on function public.contexto_asistente(uuid) from public, anon;
grant execute on function public.contexto_asistente(uuid)
  to authenticated, service_role;
