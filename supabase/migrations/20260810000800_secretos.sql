-- =============================================================================
-- OdyssAI · Secretos de los canales
--
-- El token que permite enviar mensajes por WhatsApp es, en la práctica, la
-- llave del número de una clínica. Quien la tenga puede escribir en nombre de
-- ella.
--
-- Por eso no vive en una columna: vive en la caja fuerte de Supabase (Vault),
-- cifrada. En `canales.secreto_id` queda solo la referencia al casillero.
--
-- Esta función es el único camino para recuperarla, y solo la puede invocar el
-- rol de servicio, que es el que usan los webhooks. Ni el navegador ni una
-- persona con sesión iniciada pueden llamarla.
-- =============================================================================

create function app.token_canal(p_canal uuid)
returns text
language sql
stable
security definer
set search_path = public, vault, pg_temp
as $$
  select s.decrypted_secret
  from public.canales c
  join vault.decrypted_secrets s on s.id = c.secreto_id
  where c.id = p_canal
    and c.estado = 'conectado'
$$;

revoke all on function app.token_canal(uuid) from public, anon, authenticated;
grant execute on function app.token_canal(uuid) to service_role;

comment on function app.token_canal(uuid) is
  'Devuelve el token de WhatsApp de un canal. Solo para el rol de servicio: '
  'ninguna sesión de usuario debe poder leer esta credencial.';

-- Guarda o reemplaza el token de un canal dejándolo cifrado en la caja fuerte.
-- También es exclusiva del rol de servicio: el alta de un número la hace el
-- equipo de OdyssAI al aprovisionar, no la clínica desde el navegador.
create function app.guardar_token_canal(p_canal uuid, p_token text)
returns uuid
language plpgsql
security definer
set search_path = public, vault, pg_temp
as $$
declare
  v_existente uuid;
  v_id uuid;
begin
  select secreto_id into v_existente from public.canales where id = p_canal;

  if v_existente is not null then
    update vault.secrets set secret = p_token where id = v_existente;
    v_id := v_existente;
  else
    insert into vault.secrets (name, secret)
    values ('canal_' || p_canal::text, p_token)
    returning id into v_id;

    update public.canales set secreto_id = v_id where id = p_canal;
  end if;

  return v_id;
end $$;

revoke all on function app.guardar_token_canal(uuid, text) from public, anon, authenticated;
grant execute on function app.guardar_token_canal(uuid, text) to service_role;

-- -----------------------------------------------------------------------------
-- Puerta para el servidor
--
-- El esquema `app` no está expuesto por la API, así que el código de la
-- aplicación no puede llamar a `app.token_canal` aunque tenga la clave de
-- servicio. Esta función es esa puerta: vive en `public`, pero solo el rol de
-- servicio tiene permiso para abrirla.
--
-- Ni `anon` ni `authenticated` pueden invocarla: para el navegador es como si
-- no existiera.
-- -----------------------------------------------------------------------------
create function public.token_de_canal(p_canal uuid)
returns text
language sql
stable
security definer
set search_path = public, app, pg_temp
as $$
  select app.token_canal(p_canal)
$$;

revoke all on function public.token_de_canal(uuid) from public, anon, authenticated;
grant execute on function public.token_de_canal(uuid) to service_role;

-- Puerta del servidor para guardar la credencial. Igual que la de lectura:
-- vive en `public` porque el rol de servicio solo alcanza ese esquema, pero
-- ni el navegador ni una sesión de usuario pueden invocarla.
create function public.guardar_token(p_canal uuid, p_token text)
returns uuid
language sql
security definer
set search_path = public, app, pg_temp
as $$
  select app.guardar_token_canal(p_canal, p_token)
$$;

revoke all on function public.guardar_token(uuid, text) from public, anon, authenticated;
grant execute on function public.guardar_token(uuid, text) to service_role;
