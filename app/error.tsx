'use client';

import { useEffect } from 'react';

/**
 * Pantalla de error.
 *
 * Sin este archivo, cualquier fallo en producción muestra la pantalla en
 * blanco de Next: sin explicación y sin forma de volver. Aquí al menos se dice
 * qué pasó y se ofrece salida.
 *
 * No usa el diccionario de idiomas a propósito: si lo que falló es la conexión
 * con la base, cargar los textos también fallaría y quedaríamos con un error
 * dentro del error.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Cuando se conecte Sentry, este es el punto donde se reporta.
    console.error('[error]', error.digest ?? error.message);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="flex max-w-sm flex-col items-start gap-4 rounded-[var(--radius-lg)] border border-[var(--borde)] bg-[var(--superficie)] p-6">
        <p className="text-lg font-extrabold tracking-tight">
          Odyss<span className="text-[var(--color-marca)]">AI</span>
        </p>

        <div>
          <h1 className="t-tarjeta">Algo salió mal</h1>
          <p className="mt-2 text-sm text-[var(--texto-2)]">
            No pudimos cargar esta pantalla. Ya quedó registrado; vuelve a intentarlo.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={reset}
            className="rounded-[var(--radius-md)] bg-[var(--color-marca)] px-4 py-2 text-sm font-semibold text-[var(--texto-sobre-marca)]"
          >
            Reintentar
          </button>
          <a
            href="/"
            className="rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] px-4 py-2 text-sm font-semibold"
          >
            Volver al inicio
          </a>
        </div>

        {error.digest && (
          <p className="text-xs text-[var(--texto-tenue)]">Referencia: {error.digest}</p>
        )}
      </div>
    </main>
  );
}
