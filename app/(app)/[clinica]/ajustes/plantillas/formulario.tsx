'use client';

import { useState, useTransition } from 'react';
import { Boton, Campo, Tarjeta } from '@/components/ui/primitivas';
import { crearPlantilla } from '@/lib/dominio/plantillas';
import type { Textos } from '@/lib/i18n/textos';

/**
 * Alta de una plantilla.
 *
 * La vista previa de la derecha muestra cómo se verá el mensaje con las
 * variables rellenas de ejemplo. Es útil porque Meta tarda días en revisar: si
 * el texto quedó raro, mejor darse cuenta ahora.
 */
export function FormularioPlantilla({
  orgId,
  t,
}: {
  orgId: string;
  t: Textos['plantillas'];
}) {
  const [cuerpo, setCuerpo] = useState('');
  const [error, setError] = useState<string>();
  const [guardando, empezar] = useTransition();

  const vistaPrevia = cuerpo.replace(/\{\{(\d+)\}\}/g, (_, n) => `[dato ${n}]`);

  function guardar(datos: FormData) {
    setError(undefined);
    datos.set('org_id', orgId);

    empezar(async () => {
      const r = await crearPlantilla(datos);
      if (r.ok) setCuerpo('');
      else setError(r.error);
    });
  }

  return (
    <Tarjeta elevada className="flex flex-col gap-4">
      <h2 className="t-tarjeta">{t.nueva}</h2>

      <form action={guardar} className="flex flex-col gap-4">
        <Campo
          id="nombre"
          name="nombre"
          etiqueta={t.nombre}
          placeholder="recordatorio_control"
          required
          ayuda={t.nombreAyuda}
          error={error}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="categoria" className="t-etiqueta text-[var(--texto-2)]">
            {t.categoria}
          </label>
          <select
            id="categoria"
            name="categoria"
            className="rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2 text-sm"
          >
            <option value="UTILITY">{t.utilidad}</option>
            <option value="MARKETING">{t.marketing}</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="cuerpo" className="t-etiqueta text-[var(--texto-2)]">
            {t.cuerpo}
          </label>
          <textarea
            id="cuerpo"
            name="cuerpo"
            rows={4}
            required
            value={cuerpo}
            onChange={(e) => setCuerpo(e.target.value)}
            placeholder="Hola {{1}}, te recordamos tu control en {{2}}."
            className="resize-y rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2.5 text-sm placeholder:text-[var(--texto-tenue)]"
          />
          <p className="text-xs text-[var(--texto-tenue)]">{t.cuerpoAyuda}</p>
        </div>

        {cuerpo.trim() && (
          <div className="rounded-[var(--radius-md)] bg-[var(--tenue-marca)] p-3">
            <p className="t-etiqueta text-[var(--color-marca)]">WhatsApp</p>
            <p className="mt-1 text-sm text-[var(--texto)]">{vistaPrevia}</p>
          </div>
        )}

        <Boton type="submit" disabled={guardando}>
          {guardando ? t.guardando : t.guardar}
        </Boton>
      </form>
    </Tarjeta>
  );
}
