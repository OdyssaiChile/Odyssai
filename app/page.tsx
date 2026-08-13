import { redirect } from 'next/navigation';
import { misClinicas } from '@/lib/dominio/organizacion';

/**
 * Punto de entrada. Lleva a la clínica de la persona; si tiene varias, a la
 * primera; si no tiene ninguna, al alta.
 */
export default async function Inicio() {
  const clinicas = await misClinicas();

  if (clinicas.length === 0) redirect('/crear-clinica');
  redirect(`/${clinicas[0]!.slug}`);
}
