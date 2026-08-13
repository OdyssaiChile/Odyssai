-- Réplica mínima del entorno Supabase para poder validar el esquema en un
-- PostgreSQL cualquiera (CI, máquina local sin Docker). No se despliega nunca.
create schema if not exists auth;

create table if not exists auth.users (
  id                 uuid primary key default gen_random_uuid(),
  instance_id        uuid,
  aud                varchar(255),
  role               varchar(255),
  email              varchar(255),
  encrypted_password varchar(255),
  created_at         timestamptz default now(),
  updated_at         timestamptz default now()
);

-- Implementación idéntica a la real: el nullif va ANTES del cast, si no una
-- sesión sin sesión iniciada revienta al evaluar auth.uid().
create or replace function auth.uid() returns uuid
language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;

do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon')          then create role anon nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname='service_role')  then create role service_role nologin noinherit bypassrls; end if;
end $$;

-- Publicación de tiempo real (en Supabase ya existe).
do $$ begin
  if not exists (select 1 from pg_publication where pubname='supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;

-- Permisos que Supabase concede de fábrica y que el arnés debe replicar, o las
-- pruebas fallarían por algo que en producción funciona.
grant usage on schema public to anon, authenticated, service_role;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

-- Caja fuerte de secretos. En Supabase viene incluida; aquí se replica lo
-- mínimo para que las migraciones y las pruebas puedan correr sin Supabase.
create schema if not exists vault;

create table if not exists vault.secrets (
  id         uuid primary key default gen_random_uuid(),
  name       text unique,
  secret     text not null,
  created_at timestamptz not null default now()
);

create or replace view vault.decrypted_secrets as
  select id, name, secret as decrypted_secret, created_at from vault.secrets;

grant usage on schema vault to service_role;

grant usage on schema extensions to anon, authenticated, service_role;
grant execute on all functions in schema extensions to anon, authenticated, service_role;
