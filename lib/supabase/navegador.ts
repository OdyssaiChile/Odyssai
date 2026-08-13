'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './tipos';

/**
 * Cliente para componentes del navegador.
 *
 * Usa la clave anon, que es pública por diseño: sin una sesión válida no
 * devuelve nada, porque quien decide qué se ve es la seguridad por fila de
 * Postgres y no esta capa.
 */
export function clienteNavegador() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
