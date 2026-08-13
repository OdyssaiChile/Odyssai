'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Boton, Tarjeta } from '@/components/ui/primitivas';
import { descartarBorrador } from '@/lib/dominio/conversaciones';
import type { Textos } from '@/lib/i18n/textos';

type Borrador = {
  id: string;
  cuerpo: string;
  modelo: string;
  version_prompt: string;
};

type Plantilla = {
  id: string;
  nombre: string;
  cuerpo: string;
};

/**
 * Redactor de respuestas.
 *
 * El borrador del asistente llega escrito dentro del cuadro de texto, no en
 * una ventana aparte que haya que copiar: se lee, se corrige lo que haga falta
 * y se envía. Esa corrección es justamente el dato que interesa guardar.
 *
 * Cuando pasaron 24 horas desde el último mensaje del paciente, WhatsApp no
 * permite texto libre. En vez de dejar que el envío falle con un error
 * incomprensible, la pantalla cambia sola y ofrece las plantillas aprobadas.
 */
export function Redactor({
  conversacionId,
  ventanaCerrada,
  borrador,
  plantillas,
  nombrePaciente,
  t,
}: {
  conversacionId: string;
  ventanaCerrada: boolean;
  borrador: Borrador | null;
  plantillas: Plantilla[];
  nombrePaciente: string;
  // Los textos llegan ya resueltos desde el servidor: el navegador no necesita
  // descargar los dos diccionarios para mostrar uno.
  t: Textos['redactor'];
}) {
  const router = useRouter();
  const [texto, setTexto] = useState(borrador?.cuerpo ?? '');
  const [elegida, setElegida] = useState<string>();
  const [error, setError] = useState<string>();
  const [enviando, empezar] = useTransition();

  // Si llega un borrador nuevo mientras la pantalla está abierta se ofrece,
  // pero nunca pisa algo que la persona ya empezó a escribir.
  useEffect(() => {
    setTexto((actual) => (actual.trim() === '' ? borrador?.cuerpo ?? '' : actual));
  }, [borrador?.id, borrador?.cuerpo]);

  const editado = borrador != null && texto.trim() !== borrador.cuerpo.trim();

  async function enviar(datos: { cuerpo?: string; plantillaId?: string }) {
    setError(undefined);

    const respuesta = await fetch('/api/mensajes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversacionId,
        borradorId: borrador?.id,
        ...datos,
      }),
    });

    const resultado = (await respuesta.json().catch(() => ({}))) as { error?: string };

    if (!respuesta.ok) {
      setError(resultado.error ?? t.errorGenerico);
      return;
    }

    setTexto('');
    setElegida(undefined);
    router.refresh();
  }

  // ── Fuera de la ventana de 24 horas: solo plantillas ───────────────────────
  if (ventanaCerrada) {
    return (
      <Tarjeta className="flex flex-col gap-3 border-[var(--color-aviso)] bg-[var(--tenue-aviso)]">
        <div>
          <p className="t-etiqueta text-[var(--color-aviso)]">{t.ventanaCerrada}</p>
          <p className="mt-1 text-sm text-[var(--texto-2)]">{avisoVentana(t, nombrePaciente)}</p>
        </div>

        {plantillas.length === 0 ? (
          <p className="text-sm text-[var(--texto-2)]">{t.sinPlantillas}</p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              {plantillas.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer gap-3 rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie)] p-3"
                >
                  <input
                    type="radio"
                    name="plantilla"
                    value={p.id}
                    checked={elegida === p.id}
                    onChange={() => setElegida(p.id)}
                    className="mt-1 shrink-0"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{p.nombre}</span>
                    <span className="block text-sm text-[var(--texto-2)]">{p.cuerpo}</span>
                  </span>
                </label>
              ))}
            </div>

            {error && (
              <p role="alert" className="text-sm text-[var(--color-peligro)]">
                {error}
              </p>
            )}

            <Boton
              onClick={() => empezar(() => enviar({ plantillaId: elegida }))}
              disabled={enviando || !elegida}
            >
              {enviando ? t.enviando : t.enviarPlantilla}
            </Boton>
          </>
        )}
      </Tarjeta>
    );
  }

  // ── Dentro de la ventana: respuesta libre ──────────────────────────────────
  return (
    <Tarjeta className="flex flex-col gap-3">
      {borrador && (
        <div className="flex items-center justify-between gap-3">
          <p className="t-etiqueta text-[var(--color-marca)]">
            {editado ? t.borradorEditado : t.borrador}
          </p>
          <button
            onClick={() =>
              empezar(async () => {
                await descartarBorrador(borrador.id);
                setTexto('');
              })
            }
            disabled={enviando}
            className="text-xs font-medium text-[var(--texto-tenue)] underline-offset-2 hover:underline"
          >
            {t.descartar}
          </button>
        </div>
      )}

      <label htmlFor="respuesta" className="sr-only">
        {t.etiquetaCampo}
      </label>
      <textarea
        id="respuesta"
        rows={4}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          // Ctrl/Cmd + Enter envía, como en casi todo lo demás.
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && texto.trim()) {
            e.preventDefault();
            empezar(() => enviar({ cuerpo: texto }));
          }
        }}
        placeholder={t.marcador}
        disabled={enviando}
        className="resize-y rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2.5 text-sm text-[var(--texto)] placeholder:text-[var(--texto-tenue)] disabled:opacity-60"
      />

      {error && (
        <p role="alert" className="text-sm text-[var(--color-peligro)]">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-[var(--texto-tenue)]">
          {borrador
            ? `${borrador.modelo} · ${borrador.version_prompt}`
            : t.atajo}
        </span>
        <Boton
          onClick={() => empezar(() => enviar({ cuerpo: texto }))}
          disabled={enviando || texto.trim() === ''}
        >
          {enviando ? t.enviando : borrador && !editado ? t.enviarTalCual : t.enviar}
        </Boton>
      </div>
    </Tarjeta>
  );
}

/**
 * El aviso de la ventana vencida menciona a la persona por su nombre cuando se
 * conoce. Cada idioma arma la frase completa: el nombre no va en el mismo
 * lugar en español que en inglés.
 */
function avisoVentana(t: Textos['redactor'], nombre: string) {
  const esIngles = t.ventanaCerrada === 'Window closed';

  if (esIngles) {
    return nombre
      ? `More than 24 hours have passed since ${nombre} last wrote. WhatsApp only allows resuming the conversation with an approved template.`
      : 'More than 24 hours have passed since the patient last wrote. WhatsApp only allows resuming the conversation with an approved template.';
  }
  return nombre
    ? `Pasaron más de 24 horas desde el último mensaje de ${nombre}. WhatsApp solo permite retomar la conversación con una plantilla aprobada.`
    : 'Pasaron más de 24 horas desde el último mensaje del paciente. WhatsApp solo permite retomar la conversación con una plantilla aprobada.';
}
