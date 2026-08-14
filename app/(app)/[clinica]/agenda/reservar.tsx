'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Boton, Campo, Etiqueta, Tarjeta } from '@/components/ui/primitivas';
import {
  buscarPacientes,
  crearPaciente,
  horasLibres,
  reservarHora,
} from '@/lib/dominio/citas';
import type { Textos } from '@/lib/i18n/textos';
import type { Idioma } from '@/lib/i18n/textos';

type Prestacion = { id: string; nombre: string; duracion_min: number };
type Profesional = { id: string; nombre: string; tratamiento: string | null };
type Paciente = { id: string; nombre: string; apellido: string | null; telefono: string | null };
type Hueco = { inicio: string; profesional_id: string };

/**
 * Reservar una hora.
 *
 * El orden de los pasos no es casual: primero quién, después qué, y al final
 * cuándo. Es el orden en que ocurre la conversación real por teléfono — «hola,
 * soy Camila» / «quiero una limpieza» / «¿qué tienen el jueves?» — y evita
 * mostrar horas antes de saber de qué prestación se trata, que es cuando la
 * disponibilidad todavía no significa nada.
 */
export function ReservarHora({
  orgId,
  sedeId,
  prestaciones,
  profesionales,
  idioma,
  t,
}: {
  orgId: string;
  sedeId: string;
  prestaciones: Prestacion[];
  profesionales: Profesional[];
  idioma: Idioma;
  t: Textos['reserva'];
}) {
  const router = useRouter();

  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState<Paciente[]>([]);
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [creando, setCreando] = useState(false);

  const [prestacionId, setPrestacionId] = useState(prestaciones[0]?.id ?? '');
  const [profesionalId, setProfesionalId] = useState('');
  const [huecos, setHuecos] = useState<Hueco[]>([]);
  const [cargando, setCargando] = useState(false);

  const [error, setError] = useState<string>();
  const [alternativas, setAlternativas] = useState<string[]>([]);
  const [listo, setListo] = useState(false);
  const [enviando, empezar] = useTransition();

  // Buscar mientras se escribe, con una pausa para no consultar en cada tecla.
  useEffect(() => {
    if (paciente || busqueda.trim().length < 2) {
      setResultados([]);
      return;
    }
    const temporizador = setTimeout(async () => {
      setResultados((await buscarPacientes(busqueda)) as Paciente[]);
    }, 250);
    return () => clearTimeout(temporizador);
  }, [busqueda, paciente]);

  // Las horas libres se piden cuando ya se sabe de qué prestación se trata.
  useEffect(() => {
    if (!prestacionId) return;
    let vigente = true;
    setCargando(true);

    horasLibres(orgId, prestacionId, profesionalId || null).then((libres) => {
      if (!vigente) return;
      setHuecos(libres as Hueco[]);
      setCargando(false);
    });

    return () => {
      vigente = false;
    };
  }, [orgId, prestacionId, profesionalId]);

  function reservar(inicio: string, profesional: string) {
    if (!paciente) return;
    setError(undefined);
    setAlternativas([]);

    empezar(async () => {
      const r = await reservarHora({
        orgId,
        pacienteId: paciente.id,
        prestacionId,
        profesionalId: profesional,
        sedeId,
        inicio,
      });

      if (r.ok) {
        setListo(true);
        router.refresh();
        return;
      }
      if (r.motivo === 'ocupada') {
        setAlternativas(r.alternativas);
        setError(t.ocupada);
        // Las horas mostradas quedaron obsoletas: se vuelven a pedir.
        setHuecos((await horasLibres(orgId, prestacionId, profesionalId || null)) as Hueco[]);
        return;
      }
      setError(r.error === 'profesional_no_disponible' ? t.noDisponible : r.error);
    });
  }

  if (listo) {
    return (
      <Tarjeta elevada className="flex flex-col items-start gap-3">
        <Etiqueta tono="exito">{t.reservada}</Etiqueta>
        <p className="text-sm text-[var(--texto-2)]">
          {paciente?.nombre} {paciente?.apellido ?? ''}
        </p>
        <Boton
          tono="secundario"
          onClick={() => {
            setListo(false);
            setPaciente(null);
            setBusqueda('');
          }}
        >
          {t.titulo}
        </Boton>
      </Tarjeta>
    );
  }

  return (
    <Tarjeta elevada className="flex flex-col gap-5">
      <h2 className="t-tarjeta">{t.titulo}</h2>

      {/* ── Paso 1: quién ─────────────────────────────────────────────── */}
      <section className="flex flex-col gap-2">
        <p className="t-etiqueta text-[var(--texto-2)]">{t.paciente}</p>

        {paciente ? (
          <div className="flex items-center gap-3 rounded-[var(--radius-md)] bg-[var(--tenue-marca)] px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {paciente.nombre} {paciente.apellido ?? ''}
            </span>
            <button
              onClick={() => {
                setPaciente(null);
                setBusqueda('');
              }}
              className="text-xs font-medium text-[var(--color-marca)] underline-offset-2 hover:underline"
            >
              ✕
            </button>
          </div>
        ) : creando ? (
          <NuevoPaciente
            orgId={orgId}
            t={t}
            onCreado={(p) => {
              setPaciente(p);
              setCreando(false);
            }}
            onCancelar={() => setCreando(false)}
          />
        ) : (
          <>
            <Campo
              id="buscar-paciente"
              etiqueta={t.buscarPaciente}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Camila, 9 8765 4321…"
            />
            {resultados.length > 0 && (
              <ul className="flex flex-col gap-1">
                {resultados.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => setPaciente(p)}
                      className="w-full rounded-[var(--radius-md)] px-3 py-2 text-left text-sm hover:bg-[var(--sobrevuelo)]"
                    >
                      <span className="font-medium">
                        {p.nombre} {p.apellido ?? ''}
                      </span>
                      <span className="block text-xs text-[var(--texto-tenue)]">{p.telefono}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              onClick={() => setCreando(true)}
              className="self-start text-sm font-semibold text-[var(--color-marca)] hover:underline"
            >
              {t.nuevoPaciente}
            </button>
          </>
        )}
      </section>

      {/* ── Paso 2: qué ───────────────────────────────────────────────── */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="prestacion" className="t-etiqueta text-[var(--texto-2)]">
            {t.prestacion}
          </label>
          <select
            id="prestacion"
            value={prestacionId}
            onChange={(e) => setPrestacionId(e.target.value)}
            className="rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2 text-sm"
          >
            {prestaciones.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} · {p.duracion_min} min
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="profesional" className="t-etiqueta text-[var(--texto-2)]">
            {t.profesional}
          </label>
          <select
            id="profesional"
            value={profesionalId}
            onChange={(e) => setProfesionalId(e.target.value)}
            className="rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2 text-sm"
          >
            <option value="">{t.cualquiera}</option>
            {profesionales.map((p) => (
              <option key={p.id} value={p.id}>
                {p.tratamiento} {p.nombre}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* ── Paso 3: cuándo ────────────────────────────────────────────── */}
      <section className="flex flex-col gap-2">
        <p className="t-etiqueta text-[var(--texto-2)]">{t.horasLibres}</p>

        {cargando ? (
          <p className="text-sm text-[var(--texto-tenue)]">…</p>
        ) : huecos.length === 0 ? (
          <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--borde-fuerte)] px-4 py-6 text-center">
            <p className="text-sm font-medium">{t.sinHoras}</p>
            <p className="mt-1 text-xs text-[var(--texto-2)]">{t.sinHorasDetalle}</p>
          </div>
        ) : (
          // Agrupados por día. Una lista plana de "13 Thu, 01:15 PM" repetido
          // veinte veces obliga a leer cada botón entero para ubicarse; con el
          // día como encabezado, la hora sola basta.
          <div className="flex flex-col gap-3">
            {agruparPorDia(huecos, idioma).map(([dia, delDia]) => (
              <div key={dia} className="flex flex-col gap-1.5">
                <p className="t-etiqueta capitalize text-[var(--texto-tenue)]">{dia}</p>
                <div className="flex flex-wrap gap-2">
                  {delDia.map((h) => (
                    <button
                      key={`${h.inicio}-${h.profesional_id}`}
                      disabled={!paciente || enviando}
                      onClick={() => reservar(h.inicio, h.profesional_id)}
                      title={!paciente ? t.elegirPaciente : undefined}
                      className="rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] px-3 py-1.5 text-sm tabular-nums transition-colors hover:border-[var(--color-marca)] hover:bg-[var(--tenue-marca)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {soloHora(h.inicio, idioma)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {!paciente && huecos.length > 0 && (
          <p className="text-xs text-[var(--texto-tenue)]">{t.elegirPaciente}</p>
        )}
      </section>

      {error && (
        <div role="alert" className="flex flex-col gap-2">
          <p className="text-sm text-[var(--color-peligro)]">{error}</p>
          {alternativas.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {alternativas.map((a) => (
                <Etiqueta key={a} tono="marca">
                  {etiquetaHueco(a, idioma)}
                </Etiqueta>
              ))}
            </div>
          )}
        </div>
      )}
    </Tarjeta>
  );
}

/** Ficha mínima para alguien que llama por teléfono y no está registrado. */
function NuevoPaciente({
  orgId,
  t,
  onCreado,
  onCancelar,
}: {
  orgId: string;
  t: Textos['reserva'];
  onCreado: (p: Paciente) => void;
  onCancelar: () => void;
}) {
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [telefono, setTelefono] = useState('');
  const [error, setError] = useState<string>();
  const [guardando, empezar] = useTransition();

  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo id="np-nombre" etiqueta={t.nombre} value={nombre}
               onChange={(e) => setNombre(e.target.value)} />
        <Campo id="np-apellido" etiqueta={t.apellido} value={apellido}
               onChange={(e) => setApellido(e.target.value)} />
      </div>
      <Campo id="np-telefono" etiqueta={t.telefono} value={telefono}
             onChange={(e) => setTelefono(e.target.value)}
             placeholder="+56 9 8765 4321" error={error} />

      <div className="flex gap-2">
        <Boton
          disabled={guardando}
          onClick={() =>
            empezar(async () => {
              const r = await crearPaciente({ orgId, nombre, apellido, telefono });
              if (r.ok) onCreado({ id: r.id, nombre, apellido: apellido || null, telefono });
              else setError(r.error);
            })
          }
        >
          {guardando ? t.reservando : t.nuevoPaciente}
        </Boton>
        <Boton tono="fantasma" onClick={onCancelar}>✕</Boton>
      </div>
    </div>
  );
}

/** Solo la hora: el día ya lo dice el encabezado del grupo. */
function soloHora(iso: string, idioma: Idioma) {
  return new Intl.DateTimeFormat(idioma === 'es' ? 'es-CL' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Santiago',
  }).format(new Date(iso));
}

function etiquetaHueco(iso: string, idioma: Idioma) {
  return new Intl.DateTimeFormat(idioma === 'es' ? 'es-CL' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Santiago',
  }).format(new Date(iso));
}

/**
 * Agrupa los huecos por jornada, en orden.
 *
 * Se limita a cuatro días y doce horas por día: una pared de opciones no ayuda
 * a decidir, y si no hay nada en cuatro días el problema es el horario del
 * profesional, no la lista.
 */
function agruparPorDia(huecos: Hueco[], idioma: Idioma): [string, Hueco[]][] {
  const formato = new Intl.DateTimeFormat(idioma === 'es' ? 'es-CL' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Santiago',
  });

  const grupos = new Map<string, Hueco[]>();

  for (const h of huecos) {
    const dia = formato.format(new Date(h.inicio));
    const actual = grupos.get(dia);

    if (actual) {
      if (actual.length < 12) actual.push(h);
    } else {
      if (grupos.size >= 4) continue;
      grupos.set(dia, [h]);
    }
  }

  return [...grupos.entries()];
}
