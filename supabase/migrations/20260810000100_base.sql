-- =============================================================================
-- OdyssAI · Base
--
-- Extensiones, esquema privado `app` y utilidades compartidas por todo el
-- esquema. Este archivo no define ninguna tabla de negocio: solo el suelo
-- sobre el que se apoyan las demás migraciones.
-- =============================================================================

create schema if not exists extensions;
create schema if not exists app;

comment on schema app is
  'Lógica interna: helpers de seguridad, triggers y funciones de dominio. '
  'No figura entre los esquemas expuestos por la API, así que nada de aquí '
  'es invocable desde el navegador.';

create extension if not exists pgcrypto   with schema extensions;  -- gen_random_uuid, hmac
create extension if not exists btree_gist with schema extensions;  -- agenda sin solapamientos
create extension if not exists pg_trgm    with schema extensions;  -- búsqueda de personas
create extension if not exists unaccent   with schema extensions;  -- "Muñoz" encuentra "Munoz"

grant usage on schema app to authenticated, service_role;
revoke all on schema app from anon, public;

-- -----------------------------------------------------------------------------
-- Marca de tiempo de modificación
--
-- El nombre de la columna tiene que coincidir exactamente con el de las tablas
-- (`actualizado_at`): si no coincide, el trigger revienta en cada UPDATE.
-- -----------------------------------------------------------------------------
create function app.marcar_actualizado()
returns trigger
language plpgsql
as $$
begin
  new.actualizado_at := now();
  return new;
end $$;

-- -----------------------------------------------------------------------------
-- Teléfonos chilenos en formato E.164 sin '+'
--
--   +56 9 1234 5678  ·  9 1234 5678  ·  1234 5678   →   56912345678
--
-- Un mismo paciente escribe su número de cinco formas distintas. Normalizarlo
-- al guardar es lo que permite reconocerlo cuando llega un WhatsApp.
-- -----------------------------------------------------------------------------
create function app.telefono_e164(p_texto text)
returns text
language plpgsql
immutable
as $$
declare d text;
begin
  if p_texto is null then return null; end if;
  d := regexp_replace(p_texto, '[^0-9]', '', 'g');
  if d = '' then return null; end if;
  if left(d, 2) = '56' then return d; end if;
  if length(d) = 9 and left(d, 1) = '9' then return '56' || d; end if;
  if length(d) = 8 then return '569' || d; end if;
  return d;
end $$;

-- -----------------------------------------------------------------------------
-- RUT: validación del dígito verificador (módulo 11)
--
-- STRICT a propósito: con entrada nula devuelve nulo, no `false`. Un CHECK que
-- evalúa a false rechaza la fila, así que sin STRICT ninguna ficha podría
-- guardarse sin RUT — y el RUT casi nunca se conoce en el primer contacto.
-- -----------------------------------------------------------------------------
create function app.rut_valido(p_rut text)
returns boolean
language plpgsql
immutable
strict
as $$
declare
  limpio text; cuerpo text; dv char; suma int := 0; mult int := 2; calc int; esperado char;
begin
  limpio := upper(regexp_replace(p_rut, '[^0-9kK]', '', 'g'));
  if length(limpio) < 2 then return false; end if;
  cuerpo := left(limpio, length(limpio) - 1);
  dv     := right(limpio, 1);
  if cuerpo !~ '^[0-9]+$' then return false; end if;

  for i in reverse length(cuerpo)..1 loop
    suma := suma + substr(cuerpo, i, 1)::int * mult;
    mult := case when mult = 7 then 2 else mult + 1 end;
  end loop;

  calc := 11 - (suma % 11);
  esperado := case calc when 11 then '0' when 10 then 'K' else calc::text end;
  return dv = esperado;
end $$;

-- -----------------------------------------------------------------------------
-- Texto normalizado para búsqueda
--
-- `unaccent()` es STABLE porque depende del diccionario cargado, y Postgres no
-- acepta funciones STABLE dentro de una expresión de índice. Fijar el
-- diccionario explícitamente la vuelve IMMUTABLE y permite indexarla.
-- -----------------------------------------------------------------------------
create function app.sin_tildes(p_texto text)
returns text
language sql
immutable
parallel safe
strict
-- SECURITY DEFINER a propósito: es una función de texto pura, sin acceso a
-- datos, y así funciona sin depender de qué permisos tenga quien la llama sobre
-- el esquema de extensiones. Sin esto, el buscador de pacientes se rompe si esa
-- concesión cambia.
security definer
set search_path = extensions, pg_temp
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, p_texto)
$$;

create function app.texto_busqueda(p_texto text)
returns text
language sql
immutable
parallel safe
as $$
  select lower(app.sin_tildes(coalesce(p_texto, '')))
$$;

grant execute on function app.sin_tildes(text), app.texto_busqueda(text)
  to anon, authenticated, service_role;
