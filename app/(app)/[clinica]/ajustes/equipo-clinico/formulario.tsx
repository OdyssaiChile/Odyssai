'use client';

import { useState, useTransition } from 'react';
import { Boton, Campo, Tarjeta } from '@/components/ui/primitivas';
import { guardarProfesional } from '@/lib/dominio/ajustes';
import type { Textos } from '@/lib/i18n/textos';

type Prestacion = { id: string; nombre: string };

export function FormularioProfesional({
  orgId,
  prestaciones,
  t,
}: {
  orgId: string;
  prestaciones: Prestacion[];
  t: Textos['equipoClinico'];
}) {
  const [error, setError] = useState<string>();
  const [listo, setListo] = useState(false);
  const [guardando, empezar] = useTransition();

  function guardar(datos: FormData) {
    setError(undefined);
    setListo(false);
    datos.set('org_id', orgId);
    empezar(async () => {
      const r = await guardarProfesional(datos);
      if (r.ok) setListo(true);
      else setError(r.error);
    });
  }

  return (
    <Tarjeta elevada className="flex flex-col gap-4">
      <h2 className="t-tarjeta">{t.nuevo}</h2>
      <form action={guardar} className="flex flex-col gap-4">
        <Campo id="nombre" name="nombre" etiqueta={t.nombre} placeholder="Rojas" required error={error} />
        <Campo id="tratamiento" name="tratamiento" etiqueta={t.tratamiento} placeholder="Dra." />

        {prestaciones.length > 0 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="t-etiqueta text-[var(--texto-2)]">{t.prestacionesAsignadas}</legend>
            {prestaciones.map((p) => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="prestaciones" value={p.id} defaultChecked className="rounded" />
                {p.nombre}
              </label>
            ))}
          </fieldset>
        )}

        <Boton type="submit" disabled={guardando}>{guardando ? t.guardando : t.guardar}</Boton>
      </form>
      {listo && <p className="text-sm text-[var(--color-exito)]">✓</p>}
    </Tarjeta>
  );
}
