-- =============================================================================
-- OdyssAI · Cobro y administración de la plataforma
--
-- Decisión de negocio: al principio el cobro se valida a mano. La clínica
-- transfiere, alguien de OdyssAI revisa y activa. Es más lento pero permite
-- vender desde el primer día sin esperar a integrar una pasarela.
--
-- Lo que sí se deja resuelto desde ahora es la forma de los datos, para que
-- conectar Fintoc o MercadoPago después sea escribir el webhook y nada más:
-- las mismas tablas, los mismos estados, la misma lógica de activación.
-- =============================================================================

create type public.proveedor_pago as enum ('manual', 'fintoc', 'mercadopago');

-- La suscripción ya guardaba el proveedor como texto libre. Se acota al enum
-- y el valor por defecto pasa a ser el cobro manual, que es el real hoy.
alter table public.suscripciones
  alter column proveedor drop default;

alter table public.suscripciones
  alter column proveedor type public.proveedor_pago
  using (case
    when proveedor in ('manual','fintoc','mercadopago') then proveedor
    else 'manual'
  end)::public.proveedor_pago;

alter table public.suscripciones
  alter column proveedor set default 'manual';

-- Notas internas del equipo sobre la cuenta: acuerdos, descuentos, contexto de
-- la negociación. No las ve la clínica.
alter table public.suscripciones
  add column notas_internas text;

-- -----------------------------------------------------------------------------
-- Pagos
--
-- Una fila por cada pago recibido, sea una transferencia revisada a mano o un
-- cobro automático. `referencia` guarda el número de operación bancaria o el
-- identificador del proveedor: es lo que permite no cargar dos veces lo mismo.
-- -----------------------------------------------------------------------------
create type public.estado_pago as enum
  ('pendiente', 'confirmado', 'rechazado', 'reembolsado');

create table public.pagos (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizaciones(id) on delete cascade,

  monto_clp      int not null check (monto_clp > 0),
  proveedor      public.proveedor_pago not null default 'manual',
  referencia     text,                    -- nº de transferencia o id del proveedor
  comprobante_url text,                   -- captura o PDF que envió la clínica

  estado         public.estado_pago not null default 'pendiente',
  cubre_desde    timestamptz not null,
  cubre_hasta    timestamptz not null,
  plan_codigo    text references public.planes(codigo),

  registrado_por uuid references auth.users(id) on delete set null,
  validado_por   uuid references auth.users(id) on delete set null,
  validado_at    timestamptz,
  notas          text,

  creado_at      timestamptz not null default now(),
  check (cubre_hasta > cubre_desde)
);

-- Un mismo comprobante no se puede cargar dos veces.
create unique index pagos_referencia
  on public.pagos (proveedor, referencia)
  where referencia is not null;
create index pagos_org on public.pagos (org_id, creado_at desc);
create index pagos_pendientes on public.pagos (creado_at) where estado = 'pendiente';

create trigger auditar after insert or update or delete on public.pagos
  for each row execute function app.auditar();

-- =============================================================================
-- Acceso del equipo de OdyssAI
--
-- El equipo necesita ver las clínicas y sus suscripciones para poder cobrar y
-- dar soporte comercial. Lo que NO obtiene por este camino es acceso a datos
-- de pacientes: para eso sigue haciendo falta un permiso explícito y con
-- caducidad (`permisos_soporte`), que queda registrado.
--
-- La frontera es deliberada: administrar el negocio y mirar fichas clínicas
-- son dos cosas distintas.
-- =============================================================================

create function app.es_equipo()
returns boolean
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select exists (
    select 1 from public.equipo_odyssai e
    where e.usuario_id = (select auth.uid())
  )
$$;

create function app.es_equipo_admin()
returns boolean
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select exists (
    select 1 from public.equipo_odyssai e
    where e.usuario_id = (select auth.uid())
      and e.nivel = 'admin'
  )
$$;

revoke all on function app.es_equipo(), app.es_equipo_admin() from public, anon;
grant execute on function app.es_equipo(), app.es_equipo_admin()
  to authenticated, service_role;

-- Lectura de negocio para el equipo
create policy equipo_ve on public.organizaciones for select to authenticated
  using (app.es_equipo());
create policy equipo_ve on public.suscripciones for select to authenticated
  using (app.es_equipo());
create policy equipo_ve on public.facturas for select to authenticated
  using (app.es_equipo());
create policy equipo_ve on public.consumo for select to authenticated
  using (app.es_equipo());

-- Pagos: los ve la clínica (los suyos) y el equipo (todos). Solo el equipo
-- escribe: una clínica no confirma su propio pago.
alter table public.pagos enable row level security;

create policy clinica_ve on public.pagos for select to authenticated
  using (org_id in (select app.mis_organizaciones()) and app.puede_facturar(org_id));
create policy equipo_ve on public.pagos for select to authenticated
  using (app.es_equipo());
create policy equipo_gestiona on public.pagos for all to authenticated
  using (app.es_equipo()) with check (app.es_equipo());

-- El equipo también puede modificar suscripciones: es su trabajo activarlas.
create policy equipo_gestiona on public.suscripciones for update to authenticated
  using (app.es_equipo()) with check (app.es_equipo());
create policy equipo_crea on public.suscripciones for insert to authenticated
  with check (app.es_equipo());

-- =============================================================================
-- Activar una suscripción
--
-- Una sola función hace el trabajo, venga el pago de una transferencia
-- revisada a mano o de un webhook automático. Cuando se conecte Fintoc o
-- MercadoPago, el webhook llamará exactamente a esto: no hay dos caminos que
-- puedan quedar desalineados.
-- =============================================================================
create function public.confirmar_pago(
  p_pago_id uuid,
  p_notas   text default null
)
returns public.suscripciones
language plpgsql
security definer
set search_path = public, app, pg_temp
as $$
declare
  v_pago public.pagos;
  v_sub  public.suscripciones;
begin
  if not app.es_equipo() then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  select * into v_pago from public.pagos where id = p_pago_id for update;
  if v_pago is null then raise exception 'PAGO_NO_ENCONTRADO'; end if;

  if v_pago.estado = 'confirmado' then
    -- Confirmar dos veces no debe extender el periodo dos veces.
    select * into v_sub from public.suscripciones where org_id = v_pago.org_id;
    return v_sub;
  end if;

  update public.pagos set
    estado = 'confirmado',
    validado_por = auth.uid(),
    validado_at = now(),
    notas = coalesce(p_notas, notas)
  where id = p_pago_id;

  insert into public.suscripciones (
    org_id, plan_codigo, estado, periodo_inicio, periodo_fin, proveedor
  )
  values (
    v_pago.org_id,
    coalesce(v_pago.plan_codigo, 'consultorio'),
    'activa',
    v_pago.cubre_desde,
    v_pago.cubre_hasta,
    v_pago.proveedor
  )
  on conflict (org_id) do update set
    plan_codigo    = coalesce(v_pago.plan_codigo, public.suscripciones.plan_codigo),
    estado         = 'activa',
    -- Si la clínica paga antes de que venza, el periodo se suma en vez de
    -- reiniciarse: no se le regalan días ni se le quitan.
    periodo_inicio = least(public.suscripciones.periodo_inicio, v_pago.cubre_desde),
    periodo_fin    = greatest(public.suscripciones.periodo_fin, v_pago.cubre_hasta),
    proveedor      = v_pago.proveedor,
    intentos_cobro = 0
  returning * into v_sub;

  return v_sub;
end $$;

revoke all on function public.confirmar_pago(uuid, text) from public, anon;
grant execute on function public.confirmar_pago(uuid, text) to authenticated, service_role;

-- Cambiar el plan o el estado de una clínica desde el panel interno.
create function public.ajustar_suscripcion(
  p_org      uuid,
  p_plan     text default null,
  p_estado   public.estado_suscripcion default null,
  p_hasta    timestamptz default null,
  p_notas    text default null
)
returns public.suscripciones
language plpgsql
security definer
set search_path = public, app, pg_temp
as $$
declare v_sub public.suscripciones;
begin
  if not app.es_equipo() then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  insert into public.suscripciones (org_id, plan_codigo, estado, periodo_fin)
  values (
    p_org,
    coalesce(p_plan, 'consultorio'),
    coalesce(p_estado, 'prueba'),
    coalesce(p_hasta, now() + interval '14 days')
  )
  on conflict (org_id) do update set
    plan_codigo     = coalesce(p_plan, public.suscripciones.plan_codigo),
    estado          = coalesce(p_estado, public.suscripciones.estado),
    periodo_fin     = coalesce(p_hasta, public.suscripciones.periodo_fin),
    notas_internas  = coalesce(p_notas, public.suscripciones.notas_internas)
  returning * into v_sub;

  return v_sub;
end $$;

revoke all on function public.ajustar_suscripcion(uuid, text, public.estado_suscripcion, timestamptz, text)
  from public, anon;
grant execute on function public.ajustar_suscripcion(uuid, text, public.estado_suscripcion, timestamptz, text)
  to authenticated, service_role;

-- =============================================================================
-- Vencimientos
--
-- Una suscripción vencida pasa sola a morosa, que en el producto significa
-- solo lectura: la clínica sigue viendo todo lo suyo y puede exportarlo, pero
-- no crea nada nuevo hasta ponerse al día. No se borra ni se oculta nada.
-- =============================================================================
create function public.marcar_vencidas()
returns int
language plpgsql
security definer
set search_path = public, app, pg_temp
as $$
declare v_afectadas int;
begin
  update public.suscripciones
     set estado = 'morosa'
   where estado in ('activa', 'prueba')
     and periodo_fin < now();

  get diagnostics v_afectadas = row_count;
  return v_afectadas;
end $$;

revoke all on function public.marcar_vencidas() from public, anon, authenticated;
grant execute on function public.marcar_vencidas() to service_role;

-- Cuántas personas trabajan en una clínica. El equipo necesita el número para
-- cobrar por asiento, pero no quiénes son: eso sigue siendo dato de la clínica.
-- Devolver solo la cuenta mantiene esa frontera.
create function app.contar_usuarios(p_org uuid)
returns int
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select count(*)::int from public.membresias m
  where m.org_id = p_org and m.estado = 'activo'
$$;

grant execute on function app.contar_usuarios(uuid) to authenticated, service_role;

-- Resumen para el panel interno: una fila por clínica con lo que importa
-- para cobrar. Respeta las políticas, así que solo el equipo la ve completa.
create view public.panel_suscripciones
with (security_invoker = true) as
select
  o.id            as org_id,
  o.nombre,
  o.slug,
  o.vertical,
  o.creado_at     as clinica_desde,
  s.plan_codigo,
  s.estado,
  s.proveedor,
  s.periodo_fin,
  s.notas_internas,
  (s.periodo_fin < now())                    as vencida,
  (s.periodo_fin - now())                    as restante,
  p.precio_mensual,
  app.contar_usuarios(o.id)                          as usuarios,
  (select count(*) from public.pagos g
    where g.org_id = o.id and g.estado = 'pendiente') as pagos_por_revisar,
  (select max(g.validado_at) from public.pagos g
    where g.org_id = o.id and g.estado = 'confirmado') as ultimo_pago
from public.organizaciones o
left join public.suscripciones s on s.org_id = o.id
left join public.planes p on p.codigo = s.plan_codigo
where o.eliminado_at is null;

comment on view public.panel_suscripciones is
  'Estado comercial de cada clínica. Alimenta el panel interno de OdyssAI.';

-- Puerta del servidor para contar el consumo. Las pantallas nunca llaman esto
-- directamente: pasa por /api/mensajes, que ya comprobó sesión y permisos.
create function public.registrar_consumo(p_org uuid, p_clave text, p_delta int default 1)
returns int
language sql
security definer
set search_path = public, app, pg_temp
as $$
  select app.registrar_consumo(p_org, p_clave, p_delta)
$$;

revoke all on function public.registrar_consumo(uuid, text, int) from public, anon, authenticated;
grant execute on function public.registrar_consumo(uuid, text, int) to service_role;
