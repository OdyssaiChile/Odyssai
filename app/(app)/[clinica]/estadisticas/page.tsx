import Link from 'next/link';
import { contextoDeClinica } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { pesos } from '@/lib/dominio/formato';
import { Tarjeta, Vacio } from '@/components/ui/primitivas';

/**
 * Estadísticas.
 *
 * La métrica que encabeza no es "conversaciones totales" sino **inasistencias**.
 * Es la que decide si la clínica renueva: una dental con 15 % de inasistencias
 * y 40 pacientes semanales pierde unas 6 horas de sillón por semana. A $45.000
 * la hora son $270.000 semanales, contra $149.000 al mes del plan.
 *
 * Todo se calcula contra la actividad real. Cuando no hay datos suficientes se
 * dice, en vez de mostrar un cero que parece un resultado.
 */

const PERIODOS = [7, 30, 90] as const;

export default async function Estadisticas({
  params,
  searchParams,
}: {
  params: Promise<{ clinica: string }>;
  searchParams: Promise<{ dias?: string }>;
}) {
  const { clinica } = await params;
  const { dias } = await searchParams;
  await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  const supabase = await clienteServidor();

  const periodo = PERIODOS.includes(Number(dias) as never) ? Number(dias) : 30;
  const desde = new Date(Date.now() - periodo * 86400_000).toISOString();
  const desdeAnterior = new Date(Date.now() - periodo * 2 * 86400_000).toISOString();

  const [citas, anteriores, conversaciones, pacientes, borradores] = await Promise.all([
    supabase
      .from('citas')
      .select('estado, precio_clp, inicio_at')
      .gte('inicio_at', desde),
    supabase
      .from('citas')
      .select('estado')
      .gte('inicio_at', desdeAnterior)
      .lt('inicio_at', desde),
    supabase
      .from('conversaciones')
      .select('id, ultimo_mensaje_at')
      .gte('ultimo_mensaje_at', desde),
    supabase.from('pacientes').select('id').gte('creado_at', desde),
    supabase.from('borradores').select('estado').gte('creado_at', desde),
  ]);

  const delPeriodo = citas.data ?? [];
  const total = delPeriodo.length;
  const noAsistio = delPeriodo.filter((c) => c.estado === 'no_asistio').length;
  const atendidas = delPeriodo.filter((c) => c.estado === 'atendida');

  const tasaInasistencia = total > 0 ? Math.round((noAsistio / total) * 100) : null;

  const previas = anteriores.data ?? [];
  const inasistenciaAnterior =
    previas.length > 0
      ? Math.round((previas.filter((c) => c.estado === 'no_asistio').length / previas.length) * 100)
      : null;

  const ingreso = atendidas.reduce((s, c) => s + (c.precio_clp ?? 0), 0);

  const propuestos = borradores.data ?? [];
  const aceptados = propuestos.filter(
    (b) => b.estado === 'aceptado' || b.estado === 'editado',
  ).length;

  const hayDatos = total > 0 || (conversaciones.data?.length ?? 0) > 0;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="t-titular">{t.estadisticas.titulo}</h1>
          <p className="mt-2 max-w-2xl text-[var(--texto-2)]">{t.estadisticas.subtitulo}</p>
        </div>

        <nav className="flex gap-1" aria-label={t.estadisticas.titulo}>
          {PERIODOS.map((d) => (
            <Link
              key={d}
              href={`/${clinica}/estadisticas?dias=${d}`}
              aria-current={periodo === d ? 'page' : undefined}
              className={`rounded-[var(--radius-md)] px-3 py-1.5 text-sm font-medium ${
                periodo === d
                  ? 'bg-[var(--color-marca)] text-[var(--texto-sobre-marca)]'
                  : 'text-[var(--texto-2)] hover:bg-[var(--sobrevuelo)]'
              }`}
            >
              {d === 7 ? t.estadisticas.periodo7 : d === 30 ? t.estadisticas.periodo30 : t.estadisticas.periodo90}
            </Link>
          ))}
        </nav>
      </header>

      {!hayDatos ? (
        <Vacio titulo={t.estadisticas.sinDatos} descripcion={t.estadisticas.sinDatosDetalle} />
      ) : (
        <>
          {/* La inasistencia va primero y sola: es la que justifica el gasto. */}
          <Tarjeta elevada className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="t-etiqueta text-[var(--texto-tenue)]">{t.estadisticas.inasistencias}</p>
              <p className="t-cifra mt-2">
                {tasaInasistencia != null ? `${tasaInasistencia}%` : '—'}
              </p>
              {inasistenciaAnterior != null && tasaInasistencia != null && (
                <p
                  className={`mt-1 text-sm ${
                    tasaInasistencia <= inasistenciaAnterior
                      ? 'text-[var(--color-exito)]'
                      : 'text-[var(--color-peligro)]'
                  }`}
                >
                  {tasaInasistencia > inasistenciaAnterior ? '▲' : '▼'}{' '}
                  {Math.abs(tasaInasistencia - inasistenciaAnterior)} pts {t.estadisticas.vsAnterior}
                </p>
              )}
            </div>
            <p className="text-sm text-[var(--texto-2)]">
              {noAsistio} / {total}
            </p>
          </Tarjeta>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [t.estadisticas.horasAgendadas, String(total)],
              [t.estadisticas.ingresos, pesos(ingreso, idioma)],
              [t.estadisticas.pacientesNuevos, String(pacientes.data?.length ?? 0)],
              [
                t.estadisticas.borradoresAceptados,
                propuestos.length > 0
                  ? `${Math.round((aceptados / propuestos.length) * 100)}%`
                  : '—',
              ],
            ].map(([etiqueta, valor]) => (
              <Tarjeta key={etiqueta}>
                <p className="t-etiqueta text-[var(--texto-tenue)]">{etiqueta}</p>
                <p className="t-cifra mt-2">{valor}</p>
              </Tarjeta>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
