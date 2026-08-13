'use client';

import { useState, useTransition } from 'react';
import { Boton, Tarjeta } from '@/components/ui/primitivas';
import { confirmarPago } from '@/lib/dominio/cobro';

type Pago = {
  id: string;
  monto_clp: number;
  referencia: string | null;
  cubre_desde: string;
  cubre_hasta: string;
  plan_codigo: string | null;
  organizaciones: { nombre: string } | null;
};

const CLP = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});

const FECHA = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago' });

/**
 * Transferencias esperando revisión.
 *
 * Confirmar activa la suscripción y extiende el periodo. Es una acción con
 * consecuencias sobre lo que la clínica puede hacer, así que pide confirmar en
 * dos pasos: es fácil apretar el botón equivocado en una lista.
 */
export function PagosPendientes({ pagos }: { pagos: Pago[] }) {
  const [confirmando, setConfirmando] = useState<string>();
  const [error, setError] = useState<string>();
  const [enviando, empezar] = useTransition();

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="text-sm text-[var(--color-peligro)]">
          {error}
        </p>
      )}

      {pagos.map((pago) => (
        <Tarjeta key={pago.id} className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="font-medium">{pago.organizaciones?.nombre}</p>
            <p className="text-xs text-[var(--texto-tenue)]">
              {pago.referencia} · {pago.plan_codigo ?? 'sin plan'} ·{' '}
              {FECHA.format(new Date(pago.cubre_desde))} a{' '}
              {FECHA.format(new Date(pago.cubre_hasta))}
            </p>
          </div>

          <p className="t-data-lg font-semibold tabular-nums">{CLP.format(pago.monto_clp)}</p>

          {confirmando === pago.id ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--texto-2)]">
                ¿Confirmas que llegó a la cuenta?
              </span>
              <Boton
                disabled={enviando}
                onClick={() =>
                  empezar(async () => {
                    const r = await confirmarPago(pago.id);
                    if (!r.ok) setError(r.error);
                    setConfirmando(undefined);
                  })
                }
              >
                {enviando ? 'Activando…' : 'Sí, activar'}
              </Boton>
              <Boton tono="fantasma" onClick={() => setConfirmando(undefined)}>
                Cancelar
              </Boton>
            </div>
          ) : (
            <Boton tono="secundario" onClick={() => setConfirmando(pago.id)}>
              Revisar
            </Boton>
          )}
        </Tarjeta>
      ))}
    </div>
  );
}
