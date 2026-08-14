'use client';

import { useState, useTransition } from 'react';
import { Boton, Campo, Tarjeta } from '@/components/ui/primitivas';
import { guardarPrestacion } from '@/lib/dominio/ajustes';
import type { Textos } from '@/lib/i18n/textos';

export function FormularioPrestacion({ orgId, t }: { orgId: string; t: Textos['prestaciones'] }) {
  const [error, setError] = useState<string>();
  const [listo, setListo] = useState(false);
  const [guardando, empezar] = useTransition();

  function guardar(datos: FormData) {
    setError(undefined);
    setListo(false);
    datos.set('org_id', orgId);
    empezar(async () => {
      const r = await guardarPrestacion(datos);
      if (r.ok) setListo(true);
      else setError(r.error);
    });
  }

  return (
    <Tarjeta elevada className="flex flex-col gap-4">
      <h2 className="t-tarjeta">{t.nueva}</h2>
      <form action={guardar} className="flex flex-col gap-4">
        <Campo id="nombre" name="nombre" etiqueta={t.nombre} placeholder="Limpieza dental" required error={error} />
        <div className="grid grid-cols-2 gap-3">
          <Campo id="duracion" name="duracion" etiqueta={t.duracion} type="number" min="5" max="480" defaultValue="45" required />
          <Campo id="buffer" name="buffer" etiqueta={t.buffer} type="number" min="0" max="120" defaultValue="15" />
        </div>
        <Campo id="precio" name="precio" etiqueta={t.precio} type="number" min="0" defaultValue="45000" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="precio_visible" defaultChecked className="rounded" />
          {t.precioVisible}
        </label>
        <Boton type="submit" disabled={guardando}>{guardando ? t.guardando : t.guardar}</Boton>
      </form>
      {listo && <p className="text-sm text-[var(--color-exito)]">✓</p>}
    </Tarjeta>
  );
}
