'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { clienteNavegador } from '@/lib/supabase/navegador';

type Clinica = { slug: string; nombre: string };

/**
 * Menú de perfil.
 *
 * Cerrar sesión importa más de lo que parece en este producto: el computador
 * de la recepción de una clínica lo usan varias personas por turno, y sin
 * salida la sesión de la primera queda abierta para todas las siguientes.
 */
export function MenuPerfil({
  correo,
  rol,
  clinicaActual,
  clinicas,
  textos,
}: {
  correo: string;
  rol: string;
  clinicaActual: string;
  clinicas: Clinica[];
  textos: { cerrarSesion: string; cambiarClinica: string };
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [saliendo, empezar] = useTransition();

  function salir() {
    empezar(async () => {
      await clienteNavegador().auth.signOut();
      router.push('/entrar');
      router.refresh();
    });
  }

  const otras = clinicas.filter((c) => c.slug !== clinicaActual);

  return (
    <div className="relative">
      <button
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-[var(--radius-md)] px-2 py-1 text-right transition-colors hover:bg-[var(--sobrevuelo)]"
      >
        <span>
          <span className="block max-w-[160px] truncate text-sm font-semibold leading-tight">
            {correo}
          </span>
          <span className="block text-xs text-[var(--texto-tenue)]">{rol}</span>
        </span>
        <span aria-hidden className="text-[var(--texto-tenue)]">
          {abierto ? '▴' : '▾'}
        </span>
      </button>

      {abierto && (
        <>
          {/* Capa que cierra el menú al tocar fuera, también en teléfono. */}
          <button
            aria-hidden
            tabIndex={-1}
            onClick={() => setAbierto(false)}
            className="fixed inset-0 z-10 cursor-default"
          />

          <div
            role="menu"
            className="absolute right-0 z-20 mt-2 w-60 rounded-[var(--radius-lg)] border border-[var(--borde)] bg-[var(--superficie-alta)] p-2 shadow-[var(--sombra-lg)]"
          >
            {otras.length > 0 && (
              <>
                <p className="t-etiqueta px-3 py-1.5 text-[var(--texto-tenue)]">
                  {textos.cambiarClinica}
                </p>
                {otras.map((c) => (
                  <a
                    key={c.slug}
                    href={`/${c.slug}`}
                    role="menuitem"
                    className="block truncate rounded-[var(--radius-md)] px-3 py-2 text-sm hover:bg-[var(--sobrevuelo)]"
                  >
                    {c.nombre}
                  </a>
                ))}
                <hr className="my-2 border-[var(--borde)]" />
              </>
            )}

            <button
              role="menuitem"
              onClick={salir}
              disabled={saliendo}
              className="w-full rounded-[var(--radius-md)] px-3 py-2 text-left text-sm font-medium text-[var(--color-peligro)] hover:bg-[var(--sobrevuelo)] disabled:opacity-50"
            >
              {textos.cerrarSesion}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
