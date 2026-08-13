import 'server-only';

import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { Database } from './tipos';

/**
 * Cliente para Server Components, Server Actions y Route Handlers.
 *
 * Actúa con la sesión de quien está usando la aplicación, así que la seguridad
 * por fila sigue activa. Este es el camino normal para leer y escribir.
 */
export async function clienteServidor() {
  const almacen = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => almacen.getAll(),
        setAll: (nuevas) => {
          try {
            nuevas.forEach(({ name, value, options }) =>
              almacen.set(name, value, options),
            );
          } catch {
            // Los Server Components no pueden escribir cookies. El middleware
            // ya refrescó la sesión, así que aquí no queda nada que hacer.
          }
        },
      },
    },
  );
}
