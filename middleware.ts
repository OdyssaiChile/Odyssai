import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

/**
 * Refresca la sesión en cada navegación y decide quién entra.
 *
 * Se ejecuta antes que cualquier página, así que ninguna pantalla del producto
 * llega a renderizarse sin sesión.
 */
export async function middleware(peticion: NextRequest) {
  let respuesta = NextResponse.next({ request: peticion });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => peticion.cookies.getAll(),
        setAll: (nuevas) => {
          nuevas.forEach(({ name, value }) => peticion.cookies.set(name, value));
          respuesta = NextResponse.next({ request: peticion });
          nuevas.forEach(({ name, value, options }) =>
            respuesta.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();

  const ruta = peticion.nextUrl.pathname;
  const esPublica =
    ruta === '/' || ruta.startsWith('/entrar') || ruta.startsWith('/auth');

  if (!user && !esPublica) {
    const destino = peticion.nextUrl.clone();
    destino.pathname = '/entrar';
    destino.searchParams.set('volver', ruta);
    return NextResponse.redirect(destino);
  }

  if (user && ruta.startsWith('/entrar')) {
    const destino = peticion.nextUrl.clone();
    destino.pathname = '/';
    destino.search = '';
    return NextResponse.redirect(destino);
  }

  return respuesta;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|webp)$).*)'],
};
