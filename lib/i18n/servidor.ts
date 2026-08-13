import 'server-only';

import { cookies } from 'next/headers';
import {
  DICCIONARIOS,
  IDIOMA_POR_DEFECTO,
  esIdioma,
  type Idioma,
  type Textos,
} from './textos';

export const COOKIE_IDIOMA = 'odyssai_idioma';

/**
 * Idioma elegido, guardado en una cookie.
 *
 * Se usa una cookie y no la dirección web (`/es/...`, `/en/...`) porque las
 * direcciones de OdyssAI ya llevan el nombre de la clínica. Meter el idioma
 * ahí duplicaría cada enlace del producto y haría que cambiar de idioma
 * cambiara la URL que la gente comparte entre sí.
 */
export async function idiomaActual(): Promise<Idioma> {
  const valor = (await cookies()).get(COOKIE_IDIOMA)?.value;
  return esIdioma(valor) ? valor : IDIOMA_POR_DEFECTO;
}

/** Los textos de la interfaz en el idioma elegido. */
export async function textos(): Promise<Textos> {
  return DICCIONARIOS[await idiomaActual()];
}

/** Ambas cosas de una vez, que es lo que casi siempre hace falta. */
export async function contextoIdioma(): Promise<{ idioma: Idioma; t: Textos }> {
  const idioma = await idiomaActual();
  return { idioma, t: DICCIONARIOS[idioma] };
}
