import { NextResponse, type NextRequest } from 'next/server';
import { clienteServidor } from '@/lib/supabase/servidor';

/**
 * Cierra el ciclo del enlace de acceso: canjea el código por una sesión y
 * deja a la persona dentro de su clínica.
 */
export async function GET(peticion: NextRequest) {
  const codigo = peticion.nextUrl.searchParams.get('code');
  const volver = peticion.nextUrl.searchParams.get('volver') ?? '/';

  if (!codigo) {
    return NextResponse.redirect(new URL('/entrar?error=sin_codigo', peticion.url));
  }

  const supabase = await clienteServidor();
  const { error } = await supabase.auth.exchangeCodeForSession(codigo);

  if (error) {
    return NextResponse.redirect(new URL('/entrar?error=enlace_caducado', peticion.url));
  }

  return NextResponse.redirect(new URL(volver, peticion.url));
}
