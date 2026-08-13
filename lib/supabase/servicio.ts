import 'server-only';

import { createClient } from '@supabase/supabase-js';
import type { Database } from './tipos';

/**
 * Cliente con clave de servicio.
 *
 * IGNORA la seguridad por fila. Todo lo que lea o escriba pasa por encima de
 * las políticas de la base de datos.
 *
 * Se permite únicamente donde no existe una sesión de usuario:
 *   · webhook de WhatsApp   — el mensaje lo envía Meta
 *   · webhook de cobro      — lo envía el proveedor de pago
 *   · trabajos programados  — los dispara el reloj
 *
 * Queda prohibido para leer o escribir en nombre de alguien que sí tiene
 * sesión. En ese caso el aislamiento entre clínicas dejaría de estar
 * garantizado por Postgres y pasaría a depender de que cada consulta recuerde
 * filtrar por organización. El linter vigila la regla.
 */
export function clienteServicio() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
