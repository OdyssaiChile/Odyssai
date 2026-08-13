import 'server-only';

import { notFound, redirect } from 'next/navigation';
import { clienteServidor } from '@/lib/supabase/servidor';
import type { Enum, Tabla } from '@/lib/supabase/tipos';

export type Organizacion = Tabla<'organizaciones'>;
export type Rol = Enum<'rol_miembro'>;

export type Contexto = {
  organizacion: Organizacion;
  rol: Rol;
  usuarioId: string;
};

/**
 * Resuelve la clínica de la URL y comprueba que la persona pertenece a ella.
 *
 * No hace falta filtrar por organización en la consulta: la seguridad por fila
 * ya lo hace. Si el slug existe pero es de otra clínica, la consulta devuelve
 * vacío y aquí se convierte en un 404 — que además no revela que esa clínica
 * existe.
 */
export async function contextoDeClinica(slug: string): Promise<Contexto> {
  const supabase = await clienteServidor();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/entrar');

  const { data: organizacion } = await supabase
    .from('organizaciones')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (!organizacion) notFound();

  const { data: membresia } = await supabase
    .from('membresias')
    .select('rol')
    .eq('org_id', organizacion.id)
    .eq('usuario_id', user.id)
    .eq('estado', 'activo')
    .maybeSingle();

  if (!membresia) notFound();

  return { organizacion, rol: membresia.rol, usuarioId: user.id };
}

/** Clínicas a las que pertenece quien está conectado. */
export async function misClinicas(): Promise<Organizacion[]> {
  const supabase = await clienteServidor();
  const { data } = await supabase
    .from('organizaciones')
    .select('*')
    .order('nombre');
  return data ?? [];
}

export function puedeEditar(rol: Rol) {
  return rol === 'propietario' || rol === 'admin' || rol === 'agente';
}

export function puedeConfigurar(rol: Rol) {
  return rol === 'propietario' || rol === 'admin';
}
