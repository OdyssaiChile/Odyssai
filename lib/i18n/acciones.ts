'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { COOKIE_IDIOMA } from './servidor';
import { esIdioma } from './textos';

/**
 * Guarda el idioma elegido y vuelve a dibujar la pantalla.
 *
 * La preferencia dura un año y no depende de tener sesión iniciada: alguien
 * que llega a la pantalla de entrada también puede cambiar el idioma.
 */
export async function cambiarIdioma(nuevo: string) {
  if (!esIdioma(nuevo)) return;

  (await cookies()).set(COOKIE_IDIOMA, nuevo, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });

  revalidatePath('/', 'layout');
}
