'use client';

import { useTransition } from 'react';
import { cambiarIdioma } from '@/lib/i18n/acciones';
import { IDIOMAS, NOMBRE_IDIOMA, type Idioma } from '@/lib/i18n/textos';

/**
 * Botón para cambiar el idioma de la pantalla.
 *
 * Son dos opciones, así que un desplegable sería exagerado: se muestran las
 * dos y se marca la activa. Los nombres van en su propio idioma («Español»,
 * «English»), que es lo que reconoce alguien que todavía no entiende el
 * idioma en el que está la interfaz.
 */
export function SelectorIdioma({
  actual,
  etiqueta,
}: {
  actual: Idioma;
  etiqueta: string;
}) {
  const [cambiando, empezar] = useTransition();

  return (
    <div
      role="group"
      aria-label={etiqueta}
      className="flex shrink-0 items-center rounded-[var(--radius-md)] border border-[var(--borde)] p-0.5"
    >
      {IDIOMAS.map((idioma) => {
        const activo = idioma === actual;
        return (
          <button
            key={idioma}
            type="button"
            lang={idioma}
            aria-pressed={activo}
            disabled={cambiando || activo}
            onClick={() => empezar(() => cambiarIdioma(idioma))}
            title={NOMBRE_IDIOMA[idioma]}
            className={`rounded-[var(--radius-sm)] px-2 py-1 text-xs font-semibold uppercase transition-colors ${
              activo
                ? 'bg-[var(--color-marca)] text-[var(--texto-sobre-marca)]'
                : 'text-[var(--texto-tenue)] hover:bg-[var(--sobrevuelo)] hover:text-[var(--texto)]'
            }`}
          >
            {idioma}
            <span className="sr-only"> — {NOMBRE_IDIOMA[idioma]}</span>
          </button>
        );
      })}
    </div>
  );
}
