'use server';

import { revalidatePath } from 'next/cache';
import { clienteServidor } from '@/lib/supabase/servidor';

/**
 * Acciones de la bandeja de entrada.
 *
 * Todas corren en el servidor con la sesión de quien está usando la aplicación.
 * Ninguna recibe `org_id` desde el navegador: la organización se deduce de la
 * fila y la seguridad por fila decide si la operación procede. Así, aunque
 * alguien manipule la petición, no puede tocar otra clínica.
 */

type Resultado = { ok: true } | { ok: false; error: string };

/**
 * Marca la conversación como leída al abrirla.
 *
 * El `revalidatePath` del final no es opcional: sin él la base queda correcta
 * pero la lista de la izquierda sigue mostrando el contador viejo hasta que
 * alguien recarga. Quien atiende ve "2 sin leer" en una conversación que acaba
 * de leer, y deja de confiar en el número.
 *
 * Solo se revalida cuando algo cambió de verdad, para no invalidar la caché en
 * cada apertura de un hilo ya leído.
 */
export async function marcarLeida(conversacionId: string): Promise<Resultado> {
  const supabase = await clienteServidor();

  const { data, error } = await supabase
    .from('conversaciones')
    .update({ sin_leer: 0 })
    .eq('id', conversacionId)
    .gt('sin_leer', 0)
    .select('id');

  if (error) return { ok: false, error: error.message };

  if (data && data.length > 0) {
    revalidatePath('/[clinica]/conversaciones', 'layout');
    revalidatePath('/[clinica]', 'page');
  }

  return { ok: true };
}

/** Descarta un borrador sin enviarlo. También es una señal útil. */
export async function descartarBorrador(borradorId: string): Promise<Resultado> {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase
    .from('borradores')
    .update({
      estado: 'descartado',
      resuelto_por: user?.id ?? null,
      resuelto_at: new Date().toISOString(),
    })
    .eq('id', borradorId);

  if (error) return { ok: false, error: error.message };
  revalidatePath('/[clinica]/conversaciones/[id]', 'page');
  return { ok: true };
}

/** Cierra o reabre una conversación. */
export async function cambiarEstado(
  conversacionId: string,
  estado: 'abierta' | 'cerrada',
): Promise<Resultado> {
  const supabase = await clienteServidor();
  const { error } = await supabase
    .from('conversaciones')
    .update({ estado })
    .eq('id', conversacionId);

  if (error) return { ok: false, error: error.message };
  revalidatePath('/[clinica]/conversaciones', 'layout');
  return { ok: true };
}
