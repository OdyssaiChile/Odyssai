-- =============================================================================
-- OdyssAI · Suscripciones
--
-- Los límites de cada plan son datos, no código: subir el tope de un plan es
-- actualizar una fila, no desplegar una versión.
--
-- Regla de producto: el impago nunca borra ni oculta datos. Una clínica morosa
-- pasa a solo lectura y puede exportar todo lo suyo. Es lo correcto y además
-- evita el enojo que produce las devoluciones.
-- =============================================================================

create table public.planes (
  codigo         text primary key,
  nombre         text not null,
  precio_mensual int not null check (precio_mensual >= 0),   -- CLP
  precio_anual   int check (precio_anual >= 0),
  dias_prueba    int not null default 14,
  publico        boolean not null default true,
  orden          int not null default 0
);

create table public.planes_limites (
  plan_codigo text not null references public.planes(codigo) on delete cascade,
  clave       text not null,      -- usuarios | sedes | canales | conversaciones_ia | campanas | api | sii
  limite      int,                -- nulo = sin tope
  habilitado  boolean not null default true,
  primary key (plan_codigo, clave)
);

alter table public.planes         enable row level security;
alter table public.planes_limites enable row level security;
create policy ver on public.planes for select to anon, authenticated using (publico);
create policy ver on public.planes_limites for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- Suscripción
-- -----------------------------------------------------------------------------
create type public.estado_suscripcion as enum
  ('prueba', 'activa', 'morosa', 'pausada', 'cancelada');

create table public.suscripciones (
  org_id            uuid primary key references public.organizaciones(id) on delete cascade,
  plan_codigo       text not null references public.planes(codigo),
  estado            public.estado_suscripcion not null default 'prueba',
  periodicidad      text not null default 'mensual' check (periodicidad in ('mensual','anual')),

  prueba_termina_at timestamptz,
  periodo_inicio    timestamptz not null default now(),
  periodo_fin       timestamptz not null default now() + interval '14 days',

  -- Cobro recurrente por transferencia bancaria: el dueño de una clínica en
  -- Chile tiene cuenta bancaria, no necesariamente billetera digital.
  proveedor         text not null default 'fintoc',
  proveedor_cliente_id      text,
  proveedor_suscripcion_id  text,
  ultimos_digitos   text,

  intentos_cobro    int not null default 0,
  cancelar_al_fin   boolean not null default false,
  cancelada_at      timestamptz,

  creado_at         timestamptz not null default now(),
  actualizado_at    timestamptz not null default now()
);

create index suscripciones_renovacion on public.suscripciones (periodo_fin)
  where estado in ('prueba', 'activa', 'morosa');

create trigger touch before update on public.suscripciones
  for each row execute function app.marcar_actualizado();
create trigger auditar after insert or update or delete on public.suscripciones
  for each row execute function app.auditar();

alter table public.suscripciones enable row level security;
create policy ver on public.suscripciones for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
create policy gestionar on public.suscripciones for update to authenticated
  using (app.puede_facturar(org_id)) with check (app.puede_facturar(org_id));

-- -----------------------------------------------------------------------------
-- Facturas y eventos de cobro
-- -----------------------------------------------------------------------------
create type public.estado_factura as enum ('abierta', 'pagada', 'anulada', 'incobrable');

create table public.facturas (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizaciones(id) on delete cascade,
  numero        text not null,
  monto_clp     int not null check (monto_clp >= 0),
  iva_clp       int not null default 0,
  estado        public.estado_factura not null default 'abierta',
  periodo_inicio timestamptz not null,
  periodo_fin   timestamptz not null,
  emitida_at    timestamptz not null default now(),
  pagada_at     timestamptz,
  proveedor_factura_id text,
  folio_sii     text,
  pdf_url       text,
  unique (org_id, numero)
);
create index facturas_org on public.facturas (org_id, emitida_at desc);

alter table public.facturas enable row level security;
create policy ver on public.facturas for select to authenticated
  using (org_id in (select app.mis_organizaciones()) and app.puede_facturar(org_id));

-- Idempotencia del proveedor de pago: un evento repetido no cobra dos veces
-- ni emite dos facturas.
create table public.eventos_pago (
  proveedor    text not null,
  evento_id    text not null,
  org_id       uuid references public.organizaciones(id) on delete set null,
  tipo         text not null,
  payload      jsonb not null,
  procesado_at timestamptz not null default now(),
  primary key (proveedor, evento_id)
);
alter table public.eventos_pago enable row level security;
-- Sin políticas: solo el webhook, con service_role.

-- -----------------------------------------------------------------------------
-- Consumo
-- -----------------------------------------------------------------------------
create table public.consumo (
  org_id        uuid not null references public.organizaciones(id) on delete cascade,
  periodo       date not null,          -- primer día del mes
  clave         text not null,
  usado         int not null default 0,
  primary key (org_id, periodo, clave)
);

alter table public.consumo enable row level security;
create policy ver on public.consumo for select to authenticated
  using (org_id in (select app.mis_organizaciones()));
-- Sin escritura desde el cliente: nadie ajusta su propio contador.

create function app.registrar_consumo(p_org uuid, p_clave text, p_delta int default 1)
returns int
language plpgsql
security definer
set search_path = public, app, pg_temp
as $$
declare v_usado int;
begin
  insert into public.consumo (org_id, periodo, clave, usado)
  values (p_org, date_trunc('month', now())::date, p_clave, p_delta)
  on conflict (org_id, periodo, clave)
    do update set usado = public.consumo.usado + excluded.usado
  returning usado into v_usado;
  return v_usado;
end $$;

revoke all on function app.registrar_consumo(uuid, text, int) from public, anon, authenticated;
grant execute on function app.registrar_consumo(uuid, text, int) to service_role;

-- -----------------------------------------------------------------------------
-- ¿Puede esta clínica hacer esto ahora mismo?
--
-- Una sola función responde por toda la aplicación. Devuelve además el uso y el
-- tope, para que la interfaz pueda avisar antes de que se llegue al límite en
-- vez de mostrar un error cuando ya es tarde.
-- -----------------------------------------------------------------------------
create function app.puede(p_org uuid, p_clave text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, app, pg_temp
as $$
declare
  v_plan   text;
  v_estado public.estado_suscripcion;
  v_limite int;
  v_on     boolean;
  v_usado  int;
begin
  select s.plan_codigo, s.estado into v_plan, v_estado
  from public.suscripciones s where s.org_id = p_org;

  if v_plan is null then
    return jsonb_build_object('permitido', false, 'motivo', 'sin_suscripcion');
  end if;
  if v_estado in ('cancelada', 'pausada') then
    return jsonb_build_object('permitido', false, 'motivo', 'suscripcion_' || v_estado);
  end if;
  if v_estado = 'morosa' then
    return jsonb_build_object('permitido', false, 'motivo', 'morosa', 'solo_lectura', true);
  end if;

  select l.limite, l.habilitado into v_limite, v_on
  from public.planes_limites l
  where l.plan_codigo = v_plan and l.clave = p_clave;

  if v_on is null then
    return jsonb_build_object('permitido', false, 'motivo', 'no_incluido_en_plan', 'plan', v_plan);
  end if;
  if not v_on then
    return jsonb_build_object('permitido', false, 'motivo', 'no_disponible', 'plan', v_plan);
  end if;
  if v_limite is null then
    return jsonb_build_object('permitido', true, 'limite', null, 'plan', v_plan);
  end if;

  select coalesce(c.usado, 0) into v_usado
  from public.consumo c
  where c.org_id = p_org and c.clave = p_clave
    and c.periodo = date_trunc('month', now())::date;

  return jsonb_build_object(
    'permitido', coalesce(v_usado, 0) < v_limite,
    'usado',     coalesce(v_usado, 0),
    'limite',    v_limite,
    'plan',      v_plan,
    'motivo',    case when coalesce(v_usado, 0) >= v_limite then 'limite_alcanzado' end
  );
end $$;
grant execute on function app.puede(uuid, text) to authenticated, service_role;

-- El tope de usuarios se aplica en la base: no se puede activar una membresía
-- por encima de lo contratado, venga de donde venga la operación.
create function app.verificar_tope_usuarios()
returns trigger
language plpgsql
set search_path = public, app, pg_temp
as $$
declare v_limite int; v_activos int;
begin
  if new.estado <> 'activo' then return new; end if;

  select l.limite into v_limite
  from public.suscripciones s
  join public.planes_limites l
    on l.plan_codigo = s.plan_codigo and l.clave = 'usuarios'
  where s.org_id = new.org_id;

  if v_limite is null then return new; end if;

  select count(*) into v_activos from public.membresias
  where org_id = new.org_id and estado = 'activo' and id <> new.id;

  if v_activos >= v_limite then
    raise exception 'TOPE_USUARIOS: el plan contratado permite % usuarios activos', v_limite
      using errcode = 'check_violation',
            hint = 'Cambia de plan o suspende a otro miembro del equipo.';
  end if;
  return new;
end $$;

create trigger verificar_tope_usuarios before insert or update on public.membresias
  for each row execute function app.verificar_tope_usuarios();

-- -----------------------------------------------------------------------------
-- Catálogo inicial
--
-- Precios de partida, anclados al costo de la inasistencia y no al costo de la
-- infraestructura. A validar con las primeras ventas reales.
-- -----------------------------------------------------------------------------
insert into public.planes (codigo, nombre, precio_mensual, precio_anual, dias_prueba, orden) values
  ('consultorio', 'Consultorio',  79000,  790000, 14, 1),
  ('clinica',     'Clínica',     149000, 1490000, 14, 2),
  ('cadena',      'Cadena',      349000, 3490000, 14, 3);

insert into public.planes_limites (plan_codigo, clave, limite, habilitado) values
  ('consultorio', 'usuarios',            2, true),
  ('consultorio', 'sedes',               1, true),
  ('consultorio', 'canales',             1, true),
  ('consultorio', 'conversaciones_ia', 500, true),
  ('consultorio', 'campanas',         null, false),
  ('consultorio', 'api',              null, false),
  ('consultorio', 'sii',              null, false),

  ('clinica', 'usuarios',                8, true),
  ('clinica', 'sedes',                   3, true),
  ('clinica', 'canales',                 2, true),
  ('clinica', 'conversaciones_ia',    2500, true),
  ('clinica', 'campanas',             null, true),
  ('clinica', 'api',                  null, true),
  ('clinica', 'sii',                  null, true),

  ('cadena', 'usuarios',              null, true),
  ('cadena', 'sedes',                 null, true),
  ('cadena', 'canales',               null, true),
  ('cadena', 'conversaciones_ia',    15000, true),
  ('cadena', 'campanas',              null, true),
  ('cadena', 'api',                   null, true),
  ('cadena', 'sii',                   null, true);
