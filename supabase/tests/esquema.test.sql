-- =============================================================================
-- OdyssAI · Pruebas del esquema
--
-- Cada bloque afirma una garantía concreta del producto y termina en PASA o
-- FALLA. Si algo aquí falla, no se despliega.
--
--   ./supabase/tests/verificar.sh "postgresql://postgres@localhost:5432"
-- =============================================================================
\set ON_ERROR_STOP off
\pset pager off
\set QUIET on

-- ── Datos de trabajo ─────────────────────────────────────────────────────────
insert into auth.users (id, email, aud, role) values
  ('11111111-1111-1111-1111-111111111111','ana@aurora.cl','authenticated','authenticated'),
  ('22222222-2222-2222-2222-222222222222','beto@nova.cl','authenticated','authenticated'),
  ('33333333-3333-3333-3333-333333333333','cata@aurora.cl','authenticated','authenticated'),
  ('44444444-4444-4444-4444-444444444444','dani@aurora.cl','authenticated','authenticated');

insert into public.organizaciones (id, slug, razon_social, nombre, vertical) values
  ('a0000000-0000-0000-0000-000000000001','aurora','Clínica Aurora SpA','Clínica Aurora','dental'),
  ('b0000000-0000-0000-0000-000000000002','nova','Centro Nova SpA','Centro Nova','estetica');

insert into public.suscripciones (org_id, plan_codigo, estado) values
  ('a0000000-0000-0000-0000-000000000001','consultorio','activa'),
  ('b0000000-0000-0000-0000-000000000002','clinica','activa');

insert into public.membresias (org_id, usuario_id, rol, estado, ingreso_at) values
  ('a0000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','propietario','activo',now()),
  ('b0000000-0000-0000-0000-000000000002','22222222-2222-2222-2222-222222222222','propietario','activo',now()),
  ('a0000000-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333','lectura','activo',now());

insert into public.sedes (id, org_id, nombre, es_principal) values
  ('a1000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','Providencia',true),
  ('b1000000-0000-0000-0000-000000000002','b0000000-0000-0000-0000-000000000002','Vitacura',true);

insert into public.pacientes (id, org_id, nombre, apellido, telefono_crudo) values
  ('a2000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','Camila','Muñoz','+56 9 8765 4321'),
  ('b2000000-0000-0000-0000-000000000002','b0000000-0000-0000-0000-000000000002','Rodrigo','Pérez','912345678');

insert into public.notas (org_id, paciente_id, tipo, cuerpo) values
  ('a0000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001','clinica','Alergia a la lidocaína');

insert into public.prestaciones (id, org_id, nombre, duracion_min, buffer_min, precio_clp) values
  ('a3000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','Limpieza dental',45,15,45000);
insert into public.profesionales (id, org_id, nombre, tratamiento) values
  ('a4000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','Rojas','Dra.');
insert into public.profesionales_prestaciones (org_id, profesional_id, prestacion_id) values
  ('a0000000-0000-0000-0000-000000000001','a4000000-0000-0000-0000-000000000001','a3000000-0000-0000-0000-000000000001');

\set QUIET off
\echo ''
\echo '━━━━━━━━━━━━━━━━━━━ DATOS ━━━━━━━━━━━━━━━━━━━'

\echo '1 · Teléfonos chilenos normalizados a E.164'
select telefono_crudo, telefono,
       case when telefono='56987654321' then 'PASA' else 'FALLA' end as r
from public.pacientes where id='a2000000-0000-0000-0000-000000000001';

\echo '2 · Un formato distinto llega al mismo número'
select telefono_crudo, telefono,
       case when telefono='56912345678' then 'PASA' else 'FALLA' end as r
from public.pacientes where id='b2000000-0000-0000-0000-000000000002';

\echo '3 · RUT: dígito verificador'
select case when app.rut_valido('11.111.111-1')
             and app.rut_valido('12.345.678-5')
             and not app.rut_valido('76.543.210-K')
             and app.rut_valido(null) is null
            then 'PASA' else 'FALLA' end as r;

\echo '4 · Búsqueda sin tildes'
select app.texto_busqueda('Muñoz Peña') as texto,
       case when app.texto_busqueda('Muñoz Peña')='munoz pena' then 'PASA' else 'FALLA' end as r;

\echo ''
\echo '━━━━━━━━━━━━━ AISLAMIENTO ENTRE CLÍNICAS ━━━━━━━━━━━━━'
set role authenticated;

\echo '5 · Ana ve solo la Clínica Aurora'
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select (select count(*) from public.organizaciones) as orgs,
       (select count(*) from public.pacientes) as pacientes,
       case when (select count(*) from public.organizaciones)=1
             and (select count(*) from public.pacientes)=1 then 'PASA' else 'FALLA' end as r;

\echo '6 · Ana no alcanza a un paciente de Nova ni pidiéndolo por id'
select count(*) as filas,
       case when count(*)=0 then 'PASA' else 'FALLA — FUGA' end as r
from public.pacientes where id='b2000000-0000-0000-0000-000000000002';

\echo '7 · Beto no puede insertar en Aurora'
set request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222"}';
insert into public.pacientes (org_id, nombre, telefono_crudo)
values ('a0000000-0000-0000-0000-000000000001','Intruso','+56999999999');
\echo '   ↑ debe aparecer un error de política'

\echo '8 · Una modificación cruzada no toca ninguna fila'
update public.pacientes set notas='modificado' where id='a2000000-0000-0000-0000-000000000001';
reset role; reset request.jwt.claims;
select coalesce(notas,'(intacto)') as estado,
       case when notas is null then 'PASA' else 'FALLA — DATO ALTERADO' end as r
from public.pacientes where id='a2000000-0000-0000-0000-000000000001';

\echo '9 · Sin sesión no se ve nada'
set role anon;
select (select count(*) from public.pacientes) + (select count(*) from public.organizaciones) as visible,
       case when (select count(*) from public.pacientes)=0
             and (select count(*) from public.organizaciones)=0 then 'PASA' else 'FALLA' end as r;
reset role;

\echo ''
\echo '━━━━━━━━━━━━━━━━━━━ ROLES ━━━━━━━━━━━━━━━━━━━'
set role authenticated;

\echo '10 · El rol de solo lectura no ve notas clínicas'
set request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333"}';
select (select count(*) from public.pacientes) as pacientes,
       (select count(*) from public.notas) as notas_clinicas,
       case when (select count(*) from public.pacientes)=1
             and (select count(*) from public.notas)=0 then 'PASA' else 'FALLA' end as r;

\echo '11 · Ni puede crear pacientes'
insert into public.pacientes (org_id, nombre, telefono_crudo)
values ('a0000000-0000-0000-0000-000000000001','Nuevo','+56933333333');
\echo '   ↑ debe aparecer un error de política'

\echo '12 · La propietaria factura en su clínica y solo en la suya'
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select app.puede_facturar('a0000000-0000-0000-0000-000000000001') as propia,
       app.puede_facturar('b0000000-0000-0000-0000-000000000002') as ajena,
       case when app.puede_facturar('a0000000-0000-0000-0000-000000000001')
             and not app.puede_facturar('b0000000-0000-0000-0000-000000000002')
            then 'PASA' else 'FALLA' end as r;
reset role; reset request.jwt.claims;

\echo ''
\echo '━━━━━━━━━━━━━━━━━━━ AGENDA ━━━━━━━━━━━━━━━━━━━'

\echo '13 · La duración sale de la prestación (45 + 15 buffer = 60 min)'
insert into public.citas (org_id, sede_id, paciente_id, prestacion_id, profesional_id, inicio_at)
values ('a0000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001',
        'a2000000-0000-0000-0000-000000000001','a3000000-0000-0000-0000-000000000001',
        'a4000000-0000-0000-0000-000000000001','2026-09-07 14:00+00');
select to_char(inicio_at,'HH24:MI') as inicio, to_char(fin_at,'HH24:MI') as fin,
       case when fin_at - inicio_at = interval '60 min' then 'PASA' else 'FALLA' end as r
from public.citas where inicio_at='2026-09-07 14:00+00';

\echo '14 · La misma hora no se puede reservar dos veces'
insert into public.citas (org_id, sede_id, paciente_id, prestacion_id, profesional_id, inicio_at, fin_at)
values ('a0000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001',
        'a2000000-0000-0000-0000-000000000001','a3000000-0000-0000-0000-000000000001',
        'a4000000-0000-0000-0000-000000000001','2026-09-07 14:30+00','2026-09-07 15:30+00');
\echo '   ↑ debe aparecer citas_sin_solape'

\echo '15 · Los recordatorios se programan solos (24 h y 2 h antes)'
select count(*) as recordatorios, string_agg(horas_antes::text, ' y ' order by horas_antes desc) as cuando,
       case when count(*)=2 then 'PASA' else 'FALLA' end as r
from public.recordatorios r
join public.citas c on c.id=r.cita_id
where c.inicio_at='2026-09-07 14:00+00';

\echo '16 · Al cancelar la cita se anulan sus recordatorios'
update public.citas set estado='cancelada', cancelada_at=now() where inicio_at='2026-09-07 14:00+00';
select count(*) filter (where r.estado='cancelado') as anulados,
       case when count(*) filter (where r.estado='programado')=0 then 'PASA' else 'FALLA' end as r
from public.recordatorios r join public.citas c on c.id=r.cita_id
where c.inicio_at='2026-09-07 14:00+00';

\echo '17 · No se puede reservar dentro de una ausencia'
insert into public.ausencias (org_id, profesional_id, motivo, inicio_at, fin_at)
values ('a0000000-0000-0000-0000-000000000001','a4000000-0000-0000-0000-000000000001',
        'Vacaciones','2026-10-01 00:00+00','2026-10-15 00:00+00');
insert into public.citas (org_id, sede_id, paciente_id, prestacion_id, profesional_id, inicio_at)
values ('a0000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001',
        'a2000000-0000-0000-0000-000000000001','a3000000-0000-0000-0000-000000000001',
        'a4000000-0000-0000-0000-000000000001','2026-10-05 10:00+00');
\echo '   ↑ debe aparecer PROFESIONAL_NO_DISPONIBLE'

\echo ''
\echo '━━━━━━━ MOTOR DE DISPONIBILIDAD ━━━━━━━'
\set QUIET on
-- Lunes a viernes, 9:00 a 13:00, hora de Santiago
insert into public.reglas_disponibilidad (org_id, profesional_id, dia_semana, hora_inicio, hora_fin)
select 'a0000000-0000-0000-0000-000000000001','a4000000-0000-0000-0000-000000000001', d, '09:00', '13:00'
from generate_series(1,5) d;
\set QUIET off

set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';

\echo '18 · Un lunes de 9 a 13 con bloques de 60 min cada 15 → 13 horarios'
select count(*) as horarios,
       to_char(min(inicio) at time zone 'America/Santiago','HH24:MI') as primero,
       to_char(max(inicio) at time zone 'America/Santiago','HH24:MI') as ultimo,
       case when count(*)=13 then 'PASA' else 'FALLA' end as r
from app.horarios_disponibles('a0000000-0000-0000-0000-000000000001',
     'a3000000-0000-0000-0000-000000000001','2026-09-07','2026-09-07');

\echo '19 · Una cita ocupa su franja y todas las que se solapan con ella'
\echo '     (cita 10:00-11:00 Santiago; se caen los inicios 09:15..10:45 = 7 de 13)'
\set QUIET on
reset role; reset request.jwt.claims;
insert into public.citas (org_id, sede_id, paciente_id, prestacion_id, profesional_id, inicio_at)
values ('a0000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001',
        'a2000000-0000-0000-0000-000000000001','a3000000-0000-0000-0000-000000000001',
        'a4000000-0000-0000-0000-000000000001','2026-09-07 13:00+00');  -- 09:00 Santiago
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
\set QUIET off
select count(*) as horarios_libres,
       to_char(min(inicio) at time zone 'America/Santiago','HH24:MI') as primero_libre,
       count(*) filter (where (inicio at time zone 'America/Santiago')::time
                              between '09:15' and '10:45') as solapados_ofrecidos,
       case when count(*)=6
             and count(*) filter (where (inicio at time zone 'America/Santiago')::time
                                        between '09:15' and '10:45') = 0
            then 'PASA' else 'FALLA' end as r
from app.horarios_disponibles('a0000000-0000-0000-0000-000000000001',
     'a3000000-0000-0000-0000-000000000001','2026-09-07','2026-09-07');

\echo '20 · Durante las vacaciones no hay ningún horario'
select count(*) as horarios,
       case when count(*)=0 then 'PASA' else 'FALLA' end as r
from app.horarios_disponibles('a0000000-0000-0000-0000-000000000001',
     'a3000000-0000-0000-0000-000000000001','2026-10-05','2026-10-09');

\echo '21 · Otra clínica no puede consultar mi disponibilidad'
set request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222"}';
select * from app.horarios_disponibles('a0000000-0000-0000-0000-000000000001',
     'a3000000-0000-0000-0000-000000000001','2026-09-07','2026-09-07');
\echo '   ↑ debe aparecer SIN_ACCESO'
reset role; reset request.jwt.claims;

\echo ''
\echo '━━━━━━━━━━━━━━━━━━━ NEGOCIO ━━━━━━━━━━━━━━━━━━━'

\echo '22 · El plan Consultorio permite 2 usuarios; el tercero no entra'
insert into public.membresias (org_id, usuario_id, rol, estado, ingreso_at)
values ('a0000000-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444','agente','activo',now());
\echo '   ↑ debe aparecer TOPE_USUARIOS'

\echo '23 · La clínica no puede quedarse sin propietario'
update public.membresias set rol='lectura'
where org_id='a0000000-0000-0000-0000-000000000001' and rol='propietario';
\echo '   ↑ debe aparecer ULTIMO_PROPIETARIO'

\echo '24 · Los límites del plan responden por función'
select app.puede('a0000000-0000-0000-0000-000000000001','campanas')          as consultorio_campanas,
       app.puede('b0000000-0000-0000-0000-000000000002','campanas')          as clinica_campanas,
       app.puede('a0000000-0000-0000-0000-000000000001','conversaciones_ia') as consultorio_ia;

\echo '25 · Una clínica morosa queda en solo lectura, sin perder datos'
\set QUIET on
update public.suscripciones set estado='morosa' where org_id='a0000000-0000-0000-0000-000000000001';
\set QUIET off
select app.puede('a0000000-0000-0000-0000-000000000001','conversaciones_ia') ->> 'solo_lectura' as solo_lectura,
       case when (app.puede('a0000000-0000-0000-0000-000000000001','conversaciones_ia') ->> 'solo_lectura')='true'
            then 'PASA' else 'FALLA' end as r;
\set QUIET on
update public.suscripciones set estado='activa' where org_id='a0000000-0000-0000-0000-000000000001';
\set QUIET off

\echo ''
\echo '━━━━━━━━━━━ CONVERSACIONES ━━━━━━━━━━━'
\set QUIET on
insert into public.canales (id, org_id, phone_number_id, numero, estado) values
  ('a5000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','PN_AURORA','+56221110000','conectado');
\set QUIET off

\echo '26 · Un número pertenece a una sola clínica'
insert into public.canales (org_id, phone_number_id, numero)
values ('b0000000-0000-0000-0000-000000000002','PN_AURORA','+56222220000');
\echo '   ↑ debe aparecer canales_phone_number_id'

\echo '27 · La ventana de 24 horas se calcula sola'
\set QUIET on
insert into public.conversaciones (id, org_id, canal_id, paciente_id, ultimo_entrante_at)
values ('a6000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001',
        'a5000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001','2026-09-07 10:00+00');
\set QUIET off
select ultimo_entrante_at, ventana_expira_at,
       case when ventana_expira_at='2026-09-08 10:00+00'::timestamptz then 'PASA' else 'FALLA' end as r
from public.conversaciones where id='a6000000-0000-0000-0000-000000000001';

\echo '28 · Meta reintenta y el mensaje entra una sola vez'
insert into public.mensajes (org_id, conversacion_id, direccion, emisor, cuerpo, wa_id)
values ('a0000000-0000-0000-0000-000000000001','a6000000-0000-0000-0000-000000000001',
        'entrante','paciente','Hola, quiero una hora','wamid.XYZ')
on conflict (wa_id) do nothing;
insert into public.mensajes (org_id, conversacion_id, direccion, emisor, cuerpo, wa_id)
values ('a0000000-0000-0000-0000-000000000001','a6000000-0000-0000-0000-000000000001',
        'entrante','paciente','Hola, quiero una hora','wamid.XYZ')
on conflict (wa_id) do nothing;
select count(*) as mensajes,
       case when count(*)=1 then 'PASA' else 'FALLA — DUPLICADO' end as r
from public.mensajes where wa_id='wamid.XYZ';

\echo '29 · La conversación se actualiza sola al llegar un mensaje'
select sin_leer, ultimo_mensaje_at is not null as tiene_fecha,
       case when sin_leer=1 and ultimo_mensaje_at is not null then 'PASA' else 'FALLA' end as r
from public.conversaciones where id='a6000000-0000-0000-0000-000000000001';

\echo ''
\echo '━━━━━━━━━━━━ PRIVACIDAD ━━━━━━━━━━━━'
\set QUIET on
insert into public.campanas (id, org_id, canal_id, nombre) values
  ('a7000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001',
   'a5000000-0000-0000-0000-000000000001','Control semestral');
\set QUIET off

\echo '30 · Sin consentimiento, el paciente no recibe la campaña'
insert into public.campanas_destinatarios (org_id, campana_id, paciente_id)
values ('a0000000-0000-0000-0000-000000000001','a7000000-0000-0000-0000-000000000001',
        'a2000000-0000-0000-0000-000000000001');
select estado, error,
       case when estado='sin_consentimiento' then 'PASA' else 'FALLA — ENVÍO ILEGAL' end as r
from public.campanas_destinatarios;

\echo '31 · Con consentimiento entra a la audiencia'
\set QUIET on
insert into public.consentimientos (org_id, paciente_id, proposito, otorgado, via)
values ('a0000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001',
        'marketing', true, 'optin_whatsapp');
\set QUIET off
select count(*) as en_audiencia,
       case when count(*)=1 then 'PASA' else 'FALLA' end as r
from public.audiencia_marketing;

\echo '32 · Si lo revoca, sale de inmediato'
\set QUIET on
insert into public.consentimientos (org_id, paciente_id, proposito, otorgado, via)
values ('a0000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001',
        'marketing', false, 'optin_whatsapp');
\set QUIET off
select count(*) as en_audiencia,
       case when count(*)=0 then 'PASA' else 'FALLA' end as r
from public.audiencia_marketing;

\echo '33 · Exportación completa para el derecho de acceso'
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select jsonb_object_keys(public.exportar_paciente('a2000000-0000-0000-0000-000000000001')) as secciones;

\echo '34 · El rol de solo lectura no puede exportar'
set request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333"}';
select public.exportar_paciente('a2000000-0000-0000-0000-000000000001');
\echo '   ↑ debe aparecer SIN_PERMISO'
reset role; reset request.jwt.claims;

\echo '35 · Anonimizar borra lo personal y conserva la trazabilidad'
\set QUIET on
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select public.anonimizar_paciente('a2000000-0000-0000-0000-000000000001','Solicitud de la titular');
reset role; reset request.jwt.claims;
\set QUIET off
select p.nombre, p.telefono is null as sin_telefono, p.rut is null as sin_rut,
       (select count(*) from public.citas c where c.paciente_id=p.id) as citas_conservadas,
       (select cuerpo from public.mensajes m
         join public.conversaciones cv on cv.id=m.conversacion_id
        where cv.paciente_id=p.id limit 1) as mensaje,
       case when p.telefono is null and p.rut is null
             and (select count(*) from public.citas c where c.paciente_id=p.id) > 0
            then 'PASA' else 'FALLA' end as r
from public.pacientes p where p.id='a2000000-0000-0000-0000-000000000001';

\echo ''
\echo '━━━━━━━━━━━━ INFRAESTRUCTURA ━━━━━━━━━━━━'

\echo '36 · Todo cambio queda auditado'
select entidad, accion, count(*) as veces
from public.auditoria group by entidad, accion order by entidad, accion;

\echo '37 · Ninguna función de seguridad es alcanzable desde la API'
select count(*) as expuestas,
       case when count(*)=0 then 'PASA' else 'FALLA' end as r
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.prosecdef
  and p.proname in ('mis_organizaciones','tiene_rol','puede_editar','puede_configurar','puede_facturar');

\echo '38 · Toda tabla tiene seguridad por fila activa'
select coalesce(string_agg(c.relname, ', '), '(ninguna)') as tablas_sin_rls,
       case when count(*)=0 then 'PASA' else 'FALLA' end as r
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' and not c.relrowsecurity;

\echo '39 · Toda tabla con datos de personas tiene org_id'
select coalesce(string_agg(t.tablename, ', '), '(ninguna)') as sin_org_id,
       case when count(*)=0 then 'PASA' else 'FALLA' end as r
from pg_tables t
where t.schemaname='public'
  and t.tablename not in ('organizaciones','planes','planes_limites','retencion',
                          'tratamientos','equipo_odyssai','eventos_pago','auditoria',
                          'incidentes')
  and not exists (
    select 1 from information_schema.columns c
    where c.table_schema='public' and c.table_name=t.tablename and c.column_name='org_id');

\echo ''
\echo '━━━━━━━━━ SECRETOS DE LOS CANALES ━━━━━━━━━'

\echo '40 · La llave del WhatsApp se guarda cifrada, no en la tabla'
-- Guardar y comprobar van en instrucciones separadas: dentro de una misma
-- consulta, las subconsultas ven el estado previo y el resultado engaña.
\set QUIET on
select app.guardar_token_canal('a5000000-0000-0000-0000-000000000001','TOKEN-SECRETO-123');
\set QUIET off
select (secreto_id is not null) as tiene_casillero,
       (select count(*) from vault.secrets where id = c.secreto_id) as en_caja_fuerte,
       case when secreto_id is not null then 'PASA' else 'FALLA' end as r
from public.canales c where id='a5000000-0000-0000-0000-000000000001';

\echo '41 · El servidor puede recuperarla cuando necesita enviar'
select app.token_canal('a5000000-0000-0000-0000-000000000001') as token,
       case when app.token_canal('a5000000-0000-0000-0000-000000000001')='TOKEN-SECRETO-123'
            then 'PASA' else 'FALLA' end as r;

\echo '42 · Una persona con sesión iniciada NO puede leerla'
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select app.token_canal('a5000000-0000-0000-0000-000000000001');
\echo '   ↑ debe aparecer permission denied'
reset role; reset request.jwt.claims;

\echo '43 · Al reemplazarla no se crea un casillero nuevo'
\set QUIET on
select app.guardar_token_canal('a5000000-0000-0000-0000-000000000001','TOKEN-NUEVO-456');
\set QUIET off
select (select count(*) from vault.secrets) as casilleros_totales,
       app.token_canal('a5000000-0000-0000-0000-000000000001') as token_vigente,
       case when (select count(*) from vault.secrets)=1
             and app.token_canal('a5000000-0000-0000-0000-000000000001')='TOKEN-NUEVO-456'
            then 'PASA' else 'FALLA' end as r;

\echo '44 · La puerta del servidor está cerrada para el navegador'
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select public.token_de_canal('a5000000-0000-0000-0000-000000000001');
\echo '   ↑ debe aparecer permission denied'
reset role; reset request.jwt.claims;

\echo '45 · Y abierta para el servidor'
select public.token_de_canal('a5000000-0000-0000-0000-000000000001') as token,
       case when public.token_de_canal('a5000000-0000-0000-0000-000000000001')='TOKEN-NUEVO-456'
            then 'PASA' else 'FALLA' end as r;

\echo ''
\echo '━━━━ DISPONIBILIDAD PARA EL ASISTENTE ━━━━'

\echo '46 · El servidor obtiene las mismas horas que ve el equipo'
select (select count(*) from public.horarios_disponibles_org(
          'a0000000-0000-0000-0000-000000000001','a3000000-0000-0000-0000-000000000001',
          '2026-09-07','2026-09-07')) as via_servidor,
       case when (select count(*) from public.horarios_disponibles_org(
          'a0000000-0000-0000-0000-000000000001','a3000000-0000-0000-0000-000000000001',
          '2026-09-07','2026-09-07')) = 6
            then 'PASA' else 'FALLA' end as r;

\echo '47 · Esa puerta está cerrada para el navegador'
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select * from public.horarios_disponibles_org(
  'a0000000-0000-0000-0000-000000000001','a3000000-0000-0000-0000-000000000001',
  '2026-09-07','2026-09-07');
\echo '   ↑ debe aparecer permission denied'

\echo '48 · La función de siempre sigue funcionando igual para el equipo'
select count(*) as horarios,
       case when count(*)=6 then 'PASA' else 'FALLA' end as r
from app.horarios_disponibles('a0000000-0000-0000-0000-000000000001',
     'a3000000-0000-0000-0000-000000000001','2026-09-07','2026-09-07');
reset role; reset request.jwt.claims;

\echo ''
\echo '━━━━━━━━━━━━━━ COBRO ━━━━━━━━━━━━━━'
\set QUIET on
insert into auth.users (id, email, aud, role) values
  ('99999999-9999-9999-9999-999999999999','soporte@odyss.ai','authenticated','authenticated');
insert into public.equipo_odyssai (usuario_id, nivel) values
  ('99999999-9999-9999-9999-999999999999','admin');
\set QUIET off

\echo '49 · Una clínica no ve las suscripciones de otra'
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select count(*) as visibles,
       case when count(*)=1 then 'PASA' else 'FALLA' end as r
from public.suscripciones;

\echo '50 · El equipo de OdyssAI ve todas'
set request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999"}';
select count(*) as visibles,
       case when count(*)=2 then 'PASA' else 'FALLA' end as r
from public.suscripciones;

\echo '51 · …pero NO ve pacientes de ninguna clínica'
select count(*) as pacientes_visibles,
       case when count(*)=0 then 'PASA' else 'FALLA — ACCESO INDEBIDO' end as r
from public.pacientes;

\echo '52 · Registrar una transferencia y confirmarla activa la suscripción'
\set QUIET on
insert into public.pagos (id, org_id, monto_clp, referencia, cubre_desde, cubre_hasta, plan_codigo)
values ('c0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001',
        79000,'TRF-88231', now(), now() + interval '30 days','consultorio');
select public.confirmar_pago('c0000000-0000-0000-0000-000000000001','Transferencia verificada en cartola');
\set QUIET off
select estado, plan_codigo, proveedor,
       case when estado='activa' and proveedor='manual' then 'PASA' else 'FALLA' end as r
from public.suscripciones where org_id='a0000000-0000-0000-0000-000000000001';

\echo '53 · Confirmar dos veces no regala un mes extra'
\set QUIET on
select periodo_fin as antes from public.suscripciones
where org_id='a0000000-0000-0000-0000-000000000001' \gset
select public.confirmar_pago('c0000000-0000-0000-0000-000000000001');
\set QUIET off
select case when periodo_fin = :'antes'::timestamptz then 'PASA' else 'FALLA — PERIODO DUPLICADO' end as r
from public.suscripciones where org_id='a0000000-0000-0000-0000-000000000001';

\echo '54 · El mismo comprobante no se puede cargar dos veces'
insert into public.pagos (org_id, monto_clp, referencia, cubre_desde, cubre_hasta)
values ('a0000000-0000-0000-0000-000000000001', 79000, 'TRF-88231', now(), now() + interval '30 days');
\echo '   ↑ debe aparecer pagos_referencia'

\echo '55 · Una clínica no puede confirmarse su propio pago'
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select public.confirmar_pago('c0000000-0000-0000-0000-000000000001');
\echo '   ↑ debe aparecer SIN_PERMISO'

\echo '56 · Una suscripción vencida pasa sola a solo lectura'
reset role; reset request.jwt.claims;
\set QUIET on
update public.suscripciones set periodo_fin = now() - interval '1 day'
where org_id='b0000000-0000-0000-0000-000000000002';
select public.marcar_vencidas();
\set QUIET off
select estado,
       (app.puede('b0000000-0000-0000-0000-000000000002','conversaciones_ia') ->> 'solo_lectura') as solo_lectura,
       case when estado='morosa' then 'PASA' else 'FALLA' end as r
from public.suscripciones where org_id='b0000000-0000-0000-0000-000000000002';

\echo '57 · El panel interno resume el estado comercial'
set role authenticated;
set request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999"}';
select nombre, plan_codigo, estado, vencida, usuarios,
       case when count(*) over () = 2 then 'PASA' else 'FALLA' end as r
from public.panel_suscripciones order by nombre;
reset role; reset request.jwt.claims;

\echo ''
\echo '━━━━━━━━ RESERVAR UNA HORA ━━━━━━━━'
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';

\echo '58 · Reservar un hueco libre funciona'
select (public.reservar_hora(
          'a0000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001',
          'a3000000-0000-0000-0000-000000000001','a4000000-0000-0000-0000-000000000001',
          'a1000000-0000-0000-0000-000000000001','2026-09-07 15:00+00') ->> 'ok') as ok,
       case when (public.reservar_hora(
          'a0000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001',
          'a3000000-0000-0000-0000-000000000001','a4000000-0000-0000-0000-000000000001',
          'a1000000-0000-0000-0000-000000000001','2026-09-07 16:00+00') ->> 'ok')='true'
            then 'PASA' else 'FALLA' end as r;

\echo '59 · Si el hueco se ocupó, se ofrecen alternativas en vez de un error'
select public.reservar_hora(
         'a0000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001',
         'a3000000-0000-0000-0000-000000000001','a4000000-0000-0000-0000-000000000001',
         'a1000000-0000-0000-0000-000000000001','2026-09-07 15:30+00') ->> 'motivo' as motivo,
       jsonb_array_length(public.reservar_hora(
         'a0000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001',
         'a3000000-0000-0000-0000-000000000001','a4000000-0000-0000-0000-000000000001',
         'a1000000-0000-0000-0000-000000000001','2026-09-07 15:30+00') -> 'alternativas') as cuantas,
       case when (public.reservar_hora(
         'a0000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001',
         'a3000000-0000-0000-0000-000000000001','a4000000-0000-0000-0000-000000000001',
         'a1000000-0000-0000-0000-000000000001','2026-09-07 15:30+00') ->> 'motivo')='hora_ocupada'
            then 'PASA' else 'FALLA' end as r;

\echo '60 · El buscador encuentra sin tildes y por teléfono'
\set QUIET on
reset role; reset request.jwt.claims;
insert into public.pacientes (org_id, nombre, apellido, telefono_crudo)
values ('a0000000-0000-0000-0000-000000000001','Josefa','Peña','+56 9 8765 4321');
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
\set QUIET off
select (select count(*) from public.buscar_pacientes('pena')) as por_nombre_sin_tilde,
       (select count(*) from public.buscar_pacientes('8765')) as por_telefono,
       case when (select count(*) from public.buscar_pacientes('pena'))=1
             and (select count(*) from public.buscar_pacientes('8765'))=1
            then 'PASA' else 'FALLA' end as r;

\echo '61 · Un nombre que no existe no devuelve la clínica entera'
select count(*) as encontrados,
       case when count(*)=0 then 'PASA' else 'FALLA — DEVUELVE DE MÁS' end as r
from public.buscar_pacientes('zzzznoexiste');

\echo '62 · El buscador no cruza clínicas'
set request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222"}';
select count(*) as encuentra_a_josefa,
       case when count(*)=0 then 'PASA' else 'FALLA — FUGA' end as r
from public.buscar_pacientes('pena');
reset role; reset request.jwt.claims;

\echo '63 · Guardar una credencial está cerrado para el navegador'
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select public.guardar_token('a5000000-0000-0000-0000-000000000001','ROBADO');
\echo '   ↑ debe aparecer permission denied'
reset role; reset request.jwt.claims;

\echo '64 · Y funciona para el servidor'
select public.guardar_token('a5000000-0000-0000-0000-000000000001','TOKEN-BSP-789') is not null as guardado;
select case when public.token_de_canal('a5000000-0000-0000-0000-000000000001')='TOKEN-BSP-789'
            then 'PASA' else 'FALLA' end as r;

\echo ''
\echo '━━━━━ PERFIL Y ASISTENTE ━━━━━'

\echo '65 · Cada clínica nueva nace con su perfil creado'
select count(*) as perfiles,
       case when count(*) = 2 then 'PASA' else 'FALLA' end as r
from public.perfil_clinica;

\echo '66 · El contexto del asistente trae todo en una sola llamada'
\set QUIET on
update public.perfil_clinica
set descripcion = 'Clínica dental en Providencia con 12 años de trayectoria.',
    tono = 'Cercano y profesional.'
where org_id = 'a0000000-0000-0000-0000-000000000001';

insert into public.preguntas_frecuentes (org_id, pregunta, respuesta, orden) values
 ('a0000000-0000-0000-0000-000000000001','¿Atienden Fonasa?','Sí, atendemos Fonasa e Isapres.',1),
 ('a0000000-0000-0000-0000-000000000001','¿Cómo agendo?','Escríbenos por aquí y te damos hora.',2);

update public.prestaciones
set contraindicaciones = 'No recomendado en embarazo', requiere_evaluacion = true
where id = 'a3000000-0000-0000-0000-000000000001';
\set QUIET off

select (public.contexto_asistente('a0000000-0000-0000-0000-000000000001') -> 'clinica' ->> 'nombre') as clinica,
       jsonb_array_length(public.contexto_asistente('a0000000-0000-0000-0000-000000000001') -> 'prestaciones') as prestaciones,
       jsonb_array_length(public.contexto_asistente('a0000000-0000-0000-0000-000000000001') -> 'preguntas') as preguntas,
       case when (public.contexto_asistente('a0000000-0000-0000-0000-000000000001') -> 'perfil' ->> 'descripcion') is not null
             and jsonb_array_length(public.contexto_asistente('a0000000-0000-0000-0000-000000000001') -> 'preguntas') = 2
            then 'PASA' else 'FALLA' end as r;

\echo '67 · Las contraindicaciones llegan al asistente'
select case when public.contexto_asistente('a0000000-0000-0000-0000-000000000001')::text
                 like '%No recomendado en embarazo%'
            then 'PASA' else 'FALLA — el asistente no las vería' end as r;

\echo '68 · El modo ausencia respeta su ventana de fechas'
\set QUIET on
insert into public.modo_ausencia (org_id, activo, desde_at, hasta_at, mensaje_bienvenida)
values ('a0000000-0000-0000-0000-000000000001', true,
        now() - interval '1 hour', now() + interval '2 days', 'Estamos en receso.');
\set QUIET off
select app.en_ausencia('a0000000-0000-0000-0000-000000000001') as dentro_de_ventana,
       case when app.en_ausencia('a0000000-0000-0000-0000-000000000001') then 'PASA' else 'FALLA' end as r;

\echo '69 · Un modo ausencia ya vencido NO deja al asistente suelto'
\set QUIET on
update public.modo_ausencia set hasta_at = now() - interval '1 minute'
where org_id = 'a0000000-0000-0000-0000-000000000001';
\set QUIET off
select app.en_ausencia('a0000000-0000-0000-0000-000000000001') as sigue_activo,
       case when not app.en_ausencia('a0000000-0000-0000-0000-000000000001')
            then 'PASA' else 'FALLA — atendería sin autorización' end as r;

\echo '70 · El segmento se calcula, no se etiqueta'
select app.segmento_de('a2000000-0000-0000-0000-000000000001')::text as segmento,
       case when app.segmento_de('a2000000-0000-0000-0000-000000000001') = 'nuevo'
            then 'PASA' else 'FALLA' end as r;

\echo '71 · La actividad unifica citas, recordatorios y borradores'
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
select tipo, count(*) as cuantos from public.actividad group by tipo order by tipo;
select case when (select count(distinct tipo) from public.actividad) >= 2
            then 'PASA' else 'FALLA' end as r;

\echo '72 · La puesta en marcha se verifica sola, no se marca a mano'
select public.progreso_puesta_en_marcha('a0000000-0000-0000-0000-000000000001') as progreso,
       case when (public.progreso_puesta_en_marcha('a0000000-0000-0000-0000-000000000001') ->> 'prestaciones')::boolean
             and not (public.progreso_puesta_en_marcha('a0000000-0000-0000-0000-000000000001') ->> 'perfil')::boolean
            then 'PASA' else 'FALLA' end as r;

\echo '73 · El perfil de otra clínica sigue siendo invisible'
select count(*) as perfiles_visibles,
       case when count(*)=1 then 'PASA' else 'FALLA — FUGA' end as r
from public.perfil_clinica;
reset role; reset request.jwt.claims;
