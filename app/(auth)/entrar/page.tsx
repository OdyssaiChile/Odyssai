import { contextoIdioma } from '@/lib/i18n/servidor';
import { SelectorIdioma } from '@/components/ui/selector-idioma';
import { Tarjeta } from '@/components/ui/primitivas';
import { FormularioEntrada } from './formulario';

/**
 * Pantalla de entrada.
 *
 * El botón de idioma está aquí también, y no solo dentro del producto: alguien
 * que llega desde una invitación en inglés tiene que poder cambiarlo antes de
 * entrar.
 */
export default async function Entrar() {
  const { idioma, t } = await contextoIdioma();

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <Tarjeta elevada className="w-full max-w-sm">
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg font-extrabold tracking-tight">
            Odyss<span className="text-[var(--color-marca)]">AI</span>
          </p>
          <SelectorIdioma actual={idioma} etiqueta={t.navegacion.cambiarIdioma} />
        </div>

        <FormularioEntrada t={t.entrar} />
      </Tarjeta>
    </main>
  );
}
