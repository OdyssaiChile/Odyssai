import 'server-only';

import { notFound } from 'next/navigation';
import { clienteServidor } from '@/lib/supabase/servidor';

/**
 * Panel interno de OdyssAI.
 *
 * El equipo de la plataforma es una figura distinta de los miembros de una
 * clínica: no pertenece a ninguna, y su acceso está acotado a lo comercial
 * —clínicas, planes, pagos—. Para mirar datos de pacientes hace falta un
 * permiso aparte, con caducidad y registrado.
 *
 * Quien no sea del equipo recibe un 404, no un "no autorizado": la existencia
 * del panel no se confirma a desconocidos.
 */
export async function exigirEquipo(): Promise<{ usuarioId: string; nivel: string }> {
  const supabase = await clienteServidor();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data } = await supabase
    .from('equipo_odyssai')
    .select('usuario_id, nivel')
    .eq('usuario_id', user.id)
    .maybeSingle();

  if (!data) notFound();
  return { usuarioId: data.usuario_id, nivel: data.nivel };
}
