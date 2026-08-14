'use client';

import { useState, useTransition } from 'react';
import { Boton, Campo, Etiqueta, Tarjeta } from '@/components/ui/primitivas';
import { guardarAusencia } from '@/lib/dominio/perfil';
import type { Textos } from '@/lib/i18n/textos';

type Ausencia = {
  activo: boolean;
  desde_at: string | null;
  hasta_at: string | null;
  mensaje_bienvenida: string | null;
  puede_dar_precios: boolean;
  puede_agendar: boolean;
  puede_reagendar: boolean;
  avisar_a: string | null;
};

/** Convierte una fecha ISO al formato que espera un input datetime-local. */
function paraInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function FormularioAusencia({
  orgId,
  ausencia,
  t,
}: {
  orgId: string;
  ausencia: Ausencia | null;
  t: Textos['ausencia'];
}) {
  const [activo, setActivo] = useState(ausencia?.activo ?? false);
  const [error, setError] = useState<string>();
  const [guardando, empezar] = useTransition();

  function guardar(datos: FormData) {
    setError(undefined);
    datos.set('org_id', orgId);
    empezar(async () => {
      const r = await guardarAusencia(datos);
      if (!r.ok) setError(r.error);
    });
  }

  return (
    <form action={guardar} className="flex max-w-3xl flex-col gap-5">
      <Tarjeta elevada className="flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold">{activo ? t.activo : t.inactivo}</p>
          <p className="mt-0.5 text-sm text-[var(--texto-2)]">
            {activo ? t.subtitulo : t.desactivar}
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            name="activo"
            checked={activo}
            onChange={(e) => setActivo(e.target.checked)}
            className="size-5 rounded"
          />
          <span className="text-sm font-medium">{activo ? t.desactivar : t.activar}</span>
        </label>
      </Tarjeta>

      <Tarjeta className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="desde_at"
          name="desde_at"
          etiqueta={t.desde}
          type="datetime-local"
          defaultValue={paraInput(ausencia?.desde_at ?? null)}
        />
        <Campo
          id="hasta_at"
          name="hasta_at"
          etiqueta={t.hasta}
          type="datetime-local"
          defaultValue={paraInput(ausencia?.hasta_at ?? null)}
          ayuda={t.hastaAyuda}
          error={error}
        />
      </Tarjeta>

      <Tarjeta className="flex flex-col gap-1.5">
        <label htmlFor="mensaje_bienvenida" className="t-etiqueta text-[var(--texto-2)]">
          {t.bienvenida}
        </label>
        <textarea
          id="mensaje_bienvenida"
          name="mensaje_bienvenida"
          rows={3}
          defaultValue={ausencia?.mensaje_bienvenida ?? ''}
          placeholder="Estamos en receso hasta el lunes. Te respondo lo que necesites y el equipo te confirma a la vuelta."
          className="resize-y rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2.5 text-sm"
        />
        <p className="text-xs text-[var(--texto-tenue)]">{t.bienvenidaAyuda}</p>
      </Tarjeta>

      <Tarjeta className="flex flex-col gap-3">
        <p className="t-etiqueta text-[var(--texto-2)]">{t.permisos}</p>

        {(
          [
            ['puede_dar_precios', t.darPrecios, ausencia?.puede_dar_precios ?? true],
            ['puede_agendar', t.agendar, ausencia?.puede_agendar ?? false],
            ['puede_reagendar', t.reagendar, ausencia?.puede_reagendar ?? false],
          ] as const
        ).map(([nombre, etiqueta, valor]) => (
          <label key={nombre} className="flex items-center gap-3 text-sm">
            <input type="checkbox" name={nombre} defaultChecked={valor} className="size-4 rounded" />
            {etiqueta}
          </label>
        ))}

        <Campo
          id="avisar_a"
          name="avisar_a"
          etiqueta={t.avisarA}
          defaultValue={ausencia?.avisar_a ?? ''}
          placeholder="+56 9 ..."
          ayuda={t.avisarAyuda}
        />
      </Tarjeta>

      {/* Lo que no se puede configurar. Se muestra siempre, no en letra chica:
          quien activa el modo debe saber exactamente qué sigue pasando. */}
      <Tarjeta className="flex flex-col gap-2 border-[var(--color-aviso)] bg-[var(--tenue-aviso)]">
        <p className="t-etiqueta text-[var(--color-aviso)]">{t.siempre}</p>
        <p className="text-sm text-[var(--texto-2)]">{t.siempreEscala}</p>
        <p className="text-sm text-[var(--texto-2)]">{t.siempreSalud}</p>
      </Tarjeta>

      <Boton type="submit" disabled={guardando} className="self-start">
        {guardando ? t.guardando : t.guardar}
      </Boton>
    </form>
  );
}
