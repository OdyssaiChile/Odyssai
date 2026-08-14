import Link from 'next/link';
import { contextoIdioma } from '@/lib/i18n/servidor';

/**
 * Página no encontrada.
 *
 * Se usa también cuando alguien intenta entrar a una clínica que no es suya:
 * devolver 404 en vez de "no autorizado" evita confirmar que esa clínica
 * existe.
 */
export default async function NoEncontrado() {
  const { t } = await contextoIdioma();

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="flex max-w-sm flex-col items-start gap-4 rounded-[var(--radius-lg)] border border-[var(--borde)] bg-[var(--superficie)] p-6">
        <p className="text-lg font-extrabold tracking-tight">
          Odyss<span className="text-[var(--color-marca)]">AI</span>
        </p>
        <div>
          <h1 className="t-tarjeta">{t.errores.noEncontrado}</h1>
          <p className="mt-2 text-sm text-[var(--texto-2)]">{t.errores.noEncontradoDetalle}</p>
        </div>
        <Link
          href="/"
          className="rounded-[var(--radius-md)] bg-[var(--color-marca)] px-4 py-2 text-sm font-semibold text-[var(--texto-sobre-marca)]"
        >
          {t.errores.volver}
        </Link>
      </div>
    </main>
  );
}
