'use client';

import { useState, useTransition } from 'react';
import { Boton, Tarjeta } from '@/components/ui/primitivas';
import { agregarNota } from '@/lib/dominio/citas';
import type { Textos } from '@/lib/i18n/textos';

/**
 * Agregar una nota.
 *
 * El tipo se elige antes de escribir, no después: una nota clínica queda
 * restringida a quien puede editar, y decidirlo al final invita a equivocarse
 * con información sensible.
 */
export function NuevaNota({
  pacienteId,
  orgId,
  t,
}: {
  pacienteId: string;
  orgId: string;
  t: Textos['pacientes'];
}) {
  const [cuerpo, setCuerpo] = useState('');
  const [tipo, setTipo] = useState<'general' | 'clinica'>('general');
  const [error, setError] = useState<string>();
  const [guardando, empezar] = useTransition();

  return (
    <Tarjeta className="flex flex-col gap-3">
      <div className="flex gap-2">
        {(['general', 'clinica'] as const).map((opcion) => (
          <button
            key={opcion}
            type="button"
            aria-pressed={tipo === opcion}
            onClick={() => setTipo(opcion)}
            className={`rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold transition-colors ${
              tipo === opcion
                ? 'bg-[var(--color-marca)] text-[var(--texto-sobre-marca)]'
                : 'text-[var(--texto-2)] hover:bg-[var(--sobrevuelo)]'
            }`}
          >
            {opcion === 'clinica' ? t.notaClinica : t.notaGeneral}
          </button>
        ))}
      </div>

      <label htmlFor="nota" className="sr-only">
        {t.escribirNota}
      </label>
      <textarea
        id="nota"
        rows={3}
        value={cuerpo}
        onChange={(e) => setCuerpo(e.target.value)}
        placeholder={t.escribirNota}
        className="resize-y rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2 text-sm placeholder:text-[var(--texto-tenue)]"
      />

      {error && (
        <p role="alert" className="text-sm text-[var(--color-peligro)]">
          {error}
        </p>
      )}

      <Boton
        disabled={guardando || cuerpo.trim() === ''}
        onClick={() =>
          empezar(async () => {
            const r = await agregarNota({ orgId, pacienteId, cuerpo, tipo });
            if (r.ok) setCuerpo('');
            else setError(r.error);
          })
        }
      >
        {guardando ? t.guardando : t.agregarNota}
      </Boton>
    </Tarjeta>
  );
}
