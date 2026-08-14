'use client';

import { useState, useTransition } from 'react';
import { Boton, Campo, Tarjeta } from '@/components/ui/primitivas';
import { guardarPerfil } from '@/lib/dominio/perfil';
import type { Textos } from '@/lib/i18n/textos';

type Perfil = {
  descripcion: string | null;
  historia: string | null;
  equipo: string | null;
  sitio_web: string | null;
  tono: string;
  telefono_urgencias: string | null;
  horario_atencion: unknown;
};

const DIAS = [
  ['lunes', 'Lunes'],
  ['martes', 'Martes'],
  ['miercoles', 'Miércoles'],
  ['jueves', 'Jueves'],
  ['viernes', 'Viernes'],
  ['sabado', 'Sábado'],
  ['domingo', 'Domingo'],
] as const;

export function FormularioPerfil({
  orgId,
  perfil,
  t,
}: {
  orgId: string;
  perfil: Perfil | null;
  t: Textos['perfil'];
}) {
  const [descripcion, setDescripcion] = useState(perfil?.descripcion ?? '');
  const [error, setError] = useState<string>();
  const [listo, setListo] = useState(false);
  const [guardando, empezar] = useTransition();

  const horario = (perfil?.horario_atencion ?? {}) as Record<string, string>;

  // La barra mide qué tan bien puede responder el asistente, no cuántos campos
  // se llenaron. La descripción pesa más porque es de donde saca el contexto.
  const completado = Math.round(
    ((descripcion.length > 80 ? 40 : (descripcion.length / 80) * 40) +
      (perfil?.equipo ? 20 : 0) +
      (perfil?.historia ? 15 : 0) +
      (Object.keys(horario).length > 0 ? 15 : 0) +
      (perfil?.sitio_web ? 10 : 0)),
  );

  function guardar(datos: FormData) {
    setError(undefined);
    setListo(false);
    datos.set('org_id', orgId);
    empezar(async () => {
      const r = await guardarPerfil(datos);
      if (r.ok) setListo(true);
      else setError(r.error);
    });
  }

  return (
    <form action={guardar} className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--borde)]"
          role="progressbar"
          aria-valuenow={completado}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-[var(--color-marca)] transition-all"
            style={{ width: `${Math.min(completado, 100)}%` }}
          />
        </div>
        <span className="shrink-0 text-sm tabular-nums text-[var(--texto-2)]">
          {Math.min(completado, 100)}% {t.completado}
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Tarjeta className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="descripcion" className="t-etiqueta text-[var(--texto-2)]">
              {t.descripcion}
            </label>
            <textarea
              id="descripcion"
              name="descripcion"
              rows={5}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="resize-y rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2.5 text-sm"
            />
            <p className="text-xs text-[var(--texto-tenue)]">{t.descripcionAyuda}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="historia" className="t-etiqueta text-[var(--texto-2)]">
              {t.historia}
            </label>
            <textarea
              id="historia"
              name="historia"
              rows={2}
              defaultValue={perfil?.historia ?? ''}
              className="resize-y rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2.5 text-sm"
            />
            <p className="text-xs text-[var(--texto-tenue)]">{t.historiaAyuda}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="equipo" className="t-etiqueta text-[var(--texto-2)]">
              {t.equipo}
            </label>
            <textarea
              id="equipo"
              name="equipo"
              rows={2}
              defaultValue={perfil?.equipo ?? ''}
              className="resize-y rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2.5 text-sm"
            />
            <p className="text-xs text-[var(--texto-tenue)]">{t.equipoAyuda}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="tono" className="t-etiqueta text-[var(--texto-2)]">
              {t.tono}
            </label>
            <textarea
              id="tono"
              name="tono"
              rows={2}
              defaultValue={perfil?.tono ?? ''}
              className="resize-y rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2.5 text-sm"
            />
            <p className="text-xs text-[var(--texto-tenue)]">{t.tonoAyuda}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Campo id="sitio_web" name="sitio_web" etiqueta={t.sitioWeb}
                   defaultValue={perfil?.sitio_web ?? ''} placeholder="https://" />
            <Campo id="telefono_urgencias" name="telefono_urgencias"
                   etiqueta={t.telefonoUrgencias}
                   defaultValue={perfil?.telefono_urgencias ?? ''}
                   placeholder="+56 9 ..." error={error} />
          </div>
        </Tarjeta>

        <Tarjeta className="flex h-fit flex-col gap-3">
          <div>
            <p className="t-etiqueta text-[var(--texto-2)]">{t.horarioAtencion}</p>
            <p className="mt-1 text-xs text-[var(--texto-tenue)]">{t.horarioAyuda}</p>
          </div>

          {DIAS.map(([clave, nombre]) => (
            <div key={clave} className="flex items-center gap-3">
              <label
                htmlFor={`horario_${clave}`}
                className="w-20 shrink-0 text-xs text-[var(--texto-2)]"
              >
                {nombre}
              </label>
              <input
                id={`horario_${clave}`}
                name={`horario_${clave}`}
                defaultValue={horario[clave] ?? ''}
                placeholder="9:00–18:00"
                className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-2.5 py-1.5 text-sm"
              />
            </div>
          ))}
        </Tarjeta>
      </div>

      <div className="flex items-center gap-3">
        <Boton type="submit" disabled={guardando}>
          {guardando ? t.guardando : t.guardar}
        </Boton>
        {listo && (
          <span role="status" className="text-sm text-[var(--color-exito)]">
            {t.guardado}
          </span>
        )}
      </div>
    </form>
  );
}
