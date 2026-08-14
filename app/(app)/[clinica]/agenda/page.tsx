import Link from 'next/link';
import { contextoDeClinica } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { fechaLarga, hora, telefonoLegible } from '@/lib/dominio/formato';
import { Boton, Etiqueta, Tarjeta, Vacio } from '@/components/ui/primitivas';
import type { Enum } from '@/lib/supabase/tipos';
import { ReservarHora } from './reservar';

/**
 * Agenda del día, una columna por profesional.
 *
 * Se eligió el día y no la semana como vista principal porque es lo que mira
 * una recepción: quién viene hoy, a qué hora y si confirmó. La semana sirve
 * para planificar; el día, para trabajar.
 *
 * El día se pasa por la dirección web (`?dia=2026-09-07`), así que un enlace a
 * un día concreto se puede compartir por WhatsApp entre el equipo.
 */

const TONO_ESTADO: Record<Enum<'estado_cita'>, 'neutro' | 'marca' | 'exito' | 'aviso' | 'peligro'> = {
  pendiente: 'aviso',
  confirmada: 'exito',
  llego: 'marca',
  atendida: 'neutro',
  no_asistio: 'peligro',
  cancelada: 'neutro',
};

export default async function Agenda({
  params,
  searchParams,
}: {
  params: Promise<{ clinica: string }>;
  searchParams: Promise<{ dia?: string }>;
}) {
  const { clinica } = await params;
  const { dia } = await searchParams;
  const { organizacion } = await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  const supabase = await clienteServidor();

  const fecha = fechaValida(dia) ?? hoyEnSantiago();
  const { desde, hasta } = limitesDelDia(fecha);

  const [{ data: profesionales }, { data: citas }, { data: prestaciones }, { data: sede }] =
    await Promise.all([
    supabase
      .from('profesionales')
      .select('id, nombre, tratamiento, color')
      .eq('activo', true)
      .is('eliminado_at', null)
      .order('nombre'),

    supabase
      .from('citas')
      .select(`
        id, inicio_at, fin_at, estado, profesional_id, notas,
        pacientes ( nombre, apellido, telefono ),
        prestaciones ( nombre, color )
      `)
      .gte('inicio_at', desde)
      .lt('inicio_at', hasta)
      .neq('estado', 'cancelada')
      .order('inicio_at'),

    supabase
      .from('prestaciones')
      .select('id, nombre, duracion_min')
      .eq('activa', true)
      .is('eliminado_at', null)
      .order('orden'),

    supabase
      .from('sedes')
      .select('id')
      .eq('es_principal', true)
      .is('eliminado_at', null)
      .maybeSingle(),
  ]);

  const equipo = profesionales ?? [];
  const delDia = citas ?? [];

  if (equipo.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="t-titular">{t.agenda.titulo}</h1>
        <Vacio
          titulo={t.agenda.sinProfesionales}
          descripcion={t.agenda.sinProfesionalesDetalle}
          accion={
            <Link href={`/${clinica}/ajustes`}>
              <Boton tono="secundario">{t.navegacion.ajustes}</Boton>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="t-titular">{t.agenda.titulo}</h1>
          <p className="mt-1 text-sm capitalize text-[var(--texto-2)]">
            {fechaLarga(new Date(`${fecha}T12:00:00Z`), idioma)}
          </p>
        </div>

        <nav className="flex items-center gap-2" aria-label={t.agenda.titulo}>
          <Link href={`/${clinica}/agenda?dia=${desplazar(fecha, -1)}`} aria-label={t.agenda.anterior}>
            <Boton tono="secundario">←</Boton>
          </Link>
          <Link href={`/${clinica}/agenda`}>
            <Boton tono="secundario">{t.agenda.hoy}</Boton>
          </Link>
          <Link href={`/${clinica}/agenda?dia=${desplazar(fecha, 1)}`} aria-label={t.agenda.siguiente}>
            <Boton tono="secundario">→</Boton>
          </Link>
        </nav>
      </header>

      {delDia.length === 0 ? (
        <Vacio titulo={t.agenda.sinCitas} descripcion={t.agenda.sinCitasDetalle} />
      ) : (
        <>
        {/* ── Teléfono: una sola lista cronológica ─────────────────────────
            Con columnas por profesional harían falta 880 px y un teléfono
            tiene 375. La recepción mira la agenda desde el mostrador, muchas
            veces en el celular: es la pantalla más usada y no puede desbordarse. */}
        <ol className="flex flex-col gap-2 md:hidden">
          {delDia.map((cita) => {
            const profesional = equipo.find((p) => p.id === cita.profesional_id);
            return (
              <li key={cita.id}>
                <Tarjeta className="flex items-center gap-3 p-3">
                  <span className="w-12 shrink-0 text-sm font-semibold tabular-nums">
                    {hora(cita.inicio_at, idioma)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {cita.pacientes?.nombre} {cita.pacientes?.apellido ?? ''}
                    </span>
                    <span className="block truncate text-xs text-[var(--texto-2)]">
                      {cita.prestaciones?.nombre}
                      {profesional ? ` · ${profesional.tratamiento ?? ''} ${profesional.nombre}` : ''}
                    </span>
                  </span>
                  <Etiqueta tono={TONO_ESTADO[cita.estado]}>
                    {t.agenda[cita.estado === 'no_asistio' ? 'noAsistio' : cita.estado]}
                  </Etiqueta>
                </Tarjeta>
              </li>
            );
          })}
        </ol>

        {/* ── Escritorio: una columna por profesional ───────────────────── */}
        <div
          className="hidden gap-4 overflow-x-auto md:grid"
          style={{
            gridTemplateColumns: `repeat(${Math.min(equipo.length, 4)}, minmax(220px, 1fr))`,
          }}
        >
          {equipo.map((profesional) => {
            const suyas = delDia.filter((c) => c.profesional_id === profesional.id);

            return (
              <section key={profesional.id} className="flex min-w-0 flex-col gap-2">
                <h2 className="t-etiqueta flex items-baseline gap-2 text-[var(--texto-2)]">
                  <span
                    aria-hidden
                    className="inline-block size-2 shrink-0 rounded-full"
                    style={{ background: profesional.color }}
                  />
                  <span className="truncate">
                    {profesional.tratamiento} {profesional.nombre}
                  </span>
                  <span className="ml-auto shrink-0 font-normal">{suyas.length}</span>
                </h2>

                {suyas.length === 0 ? (
                  <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--borde-fuerte)] px-3 py-6 text-center text-xs text-[var(--texto-tenue)]">
                    {t.agenda.libres}
                  </p>
                ) : (
                  <ol className="flex flex-col gap-2">
                    {suyas.map((cita) => (
                      <li key={cita.id}>
                        <Tarjeta className="flex flex-col gap-1.5 p-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold tabular-nums">
                              {hora(cita.inicio_at, idioma)}–{hora(cita.fin_at, idioma)}
                            </span>
                            <Etiqueta tono={TONO_ESTADO[cita.estado]}>
                              {t.agenda[cita.estado === 'no_asistio' ? 'noAsistio' : cita.estado]}
                            </Etiqueta>
                          </div>

                          <p className="truncate text-sm font-medium">
                            {cita.pacientes?.nombre} {cita.pacientes?.apellido ?? ''}
                          </p>
                          <p className="truncate text-xs text-[var(--texto-2)]">
                            {cita.prestaciones?.nombre}
                          </p>
                          <p className="text-xs text-[var(--texto-tenue)]">
                            {telefonoLegible(cita.pacientes?.telefono)}
                          </p>
                        </Tarjeta>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            );
          })}
        </div>
        </>
      )}

      {/* La reserva va al final y plegada.
          Antes encabezaba la pantalla y empujaba la agenda fuera de la vista:
          la recepción abría la agenda y no veía la agenda. Consultar el día es
          constante; reservar es puntual, así que se despliega a pedido. */}
      {prestaciones && prestaciones.length > 0 && sede && (
        <details className="group rounded-[var(--radius-lg)] border border-[var(--borde)] bg-[var(--superficie)]">
          <summary className="cursor-pointer list-none px-5 py-4 font-semibold marker:content-none">
            <span className="text-[var(--color-marca)]">+ {t.reserva.titulo}</span>
          </summary>
          <div className="border-t border-[var(--borde)] p-5 pt-4">
            <ReservarHora
              orgId={organizacion.id}
              sedeId={sede.id}
              prestaciones={prestaciones}
              profesionales={equipo}
              idioma={idioma}
              t={t.reserva}
            />
          </div>
        </details>
      )}
    </div>
  );
}

// ── Fechas ───────────────────────────────────────────────────────────────────
// La clínica trabaja en horario de Santiago. El servidor puede estar en
// cualquier parte, así que el "hoy" se calcula siempre en la zona de la
// clínica; si no, a las 21:00 de Chile la agenda saltaría al día siguiente.

function hoyEnSantiago(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());
}

function fechaValida(valor: string | undefined): string | null {
  return valor && /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : null;
}

function desplazar(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** El día completo en hora de Santiago, expresado en instantes universales. */
function limitesDelDia(fecha: string): { desde: string; hasta: string } {
  const inicio = new Date(`${fecha}T00:00:00-03:00`);
  const fin = new Date(inicio.getTime() + 86400_000);
  return { desde: inicio.toISOString(), hasta: fin.toISOString() };
}
