'use client';

import { useState, useTransition } from 'react';
import { Boton, Campo, Tarjeta } from '@/components/ui/primitivas';
import { registrarPago } from '@/lib/dominio/cobro';

/**
 * Alta de una transferencia recibida.
 *
 * El número de operación es obligatorio a propósito: es lo que impide cargar
 * dos veces el mismo depósito, y la base lo rechaza si se repite.
 */
export function RegistrarPago({
  clinicas,
  planes,
}: {
  clinicas: { id: string; nombre: string }[];
  planes: { codigo: string; nombre: string; precio_mensual: number }[];
}) {
  const [error, setError] = useState<string>();
  const [listo, setListo] = useState(false);
  const [guardando, empezar] = useTransition();

  function guardar(datos: FormData) {
    setError(undefined);
    setListo(false);
    empezar(async () => {
      const r = await registrarPago(datos);
      if (r.ok) setListo(true);
      else setError(r.error);
    });
  }

  return (
    <Tarjeta elevada>
      <form action={guardar} className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="org_id" className="t-etiqueta text-[var(--texto-2)]">Clínica</label>
          <select
            id="org_id"
            name="org_id"
            required
            className="rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2 text-sm"
          >
            {clinicas.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="plan" className="t-etiqueta text-[var(--texto-2)]">Plan</label>
          <select
            id="plan"
            name="plan"
            className="rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2 text-sm"
          >
            {planes.map((p) => (
              <option key={p.codigo} value={p.codigo}>
                {p.nombre} — {p.precio_mensual.toLocaleString('es-CL')}
              </option>
            ))}
          </select>
        </div>

        <Campo id="monto" name="monto" etiqueta="Monto recibido" type="number" min="1" required
               placeholder="79000" ayuda="En pesos, sin puntos." error={error} />

        <Campo id="referencia" name="referencia" etiqueta="N° de transferencia" required
               placeholder="TRF-88231" ayuda="Evita registrar dos veces el mismo depósito." />

        <Campo id="meses" name="meses" etiqueta="Meses que cubre" type="number"
               min="1" max="24" defaultValue="1" />

        <div className="flex items-end">
          <Boton type="submit" disabled={guardando} className="w-full">
            {guardando ? 'Registrando…' : 'Registrar'}
          </Boton>
        </div>
      </form>

      {listo && (
        <p role="status" className="mt-3 text-sm text-[var(--color-exito)]">
          Registrada. Queda arriba, esperando que la confirmes.
        </p>
      )}
    </Tarjeta>
  );
}
