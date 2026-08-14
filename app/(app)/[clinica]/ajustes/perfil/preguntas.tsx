'use client';

import { useState, useTransition } from 'react';
import { Boton, Campo, Tarjeta, Vacio } from '@/components/ui/primitivas';
import { agregarPregunta, quitarPregunta } from '@/lib/dominio/perfil';
import type { Textos } from '@/lib/i18n/textos';

type Pregunta = { id: string; pregunta: string; respuesta: string };

/**
 * Preguntas frecuentes.
 *
 * El asistente las responde tal cual, sin reformular. Es la forma más barata
 * que tiene una clínica de controlar exactamente qué se dice sobre precios,
 * formas de pago o requisitos previos, sin depender de cómo el modelo decida
 * expresarlo ese día.
 */
export function Preguntas({
  orgId,
  preguntas,
  t,
}: {
  orgId: string;
  preguntas: Pregunta[];
  t: Textos['perfil'];
}) {
  const [error, setError] = useState<string>();
  const [trabajando, empezar] = useTransition();

  function agregar(datos: FormData) {
    setError(undefined);
    datos.set('org_id', orgId);
    empezar(async () => {
      const r = await agregarPregunta(datos);
      if (!r.ok) setError(r.error);
    });
  }

  return (
    <section className="flex flex-col gap-4">
      <header>
        <h2 className="t-seccion">{t.preguntas}</h2>
        <p className="mt-1 max-w-2xl text-sm text-[var(--texto-2)]">
          {t.preguntasSubtitulo}
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-3">
          {preguntas.length === 0 ? (
            <Vacio titulo={t.sinPreguntas} descripcion={t.sinPreguntasDetalle} />
          ) : (
            preguntas.map((p) => (
              <Tarjeta key={p.id} className="flex items-start gap-4">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{p.pregunta}</span>
                  <span className="mt-1 block text-sm text-[var(--texto-2)]">
                    {p.respuesta}
                  </span>
                </span>
                <button
                  onClick={() => empezar(() => quitarPregunta(p.id).then(() => {}))}
                  disabled={trabajando}
                  aria-label="Quitar"
                  className="shrink-0 rounded-[var(--radius-md)] px-2 py-1 text-sm text-[var(--texto-tenue)] hover:bg-[var(--sobrevuelo)] hover:text-[var(--color-peligro)]"
                >
                  ✕
                </button>
              </Tarjeta>
            ))
          )}
        </div>

        <Tarjeta elevada className="flex h-fit flex-col gap-4">
          <form action={agregar} className="flex flex-col gap-4">
            <Campo
              id="pregunta"
              name="pregunta"
              etiqueta={t.pregunta}
              placeholder="¿Atienden Fonasa?"
              required
              error={error}
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="respuesta" className="t-etiqueta text-[var(--texto-2)]">
                {t.respuesta}
              </label>
              <textarea
                id="respuesta"
                name="respuesta"
                rows={3}
                required
                placeholder="Sí, atendemos Fonasa e Isapres."
                className="resize-y rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2.5 text-sm"
              />
            </div>
            <Boton type="submit" disabled={trabajando}>
              {trabajando ? t.guardando : t.agregarPregunta}
            </Boton>
          </form>
        </Tarjeta>
      </div>
    </section>
  );
}
