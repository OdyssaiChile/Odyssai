import Link from 'next/link';
import { contextoDeClinica } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { Etiqueta, Tarjeta, Vacio } from '@/components/ui/primitivas';

/**
 * Actividad.
 *
 * Todo lo que OdyssAI gestiona, en una línea de tiempo: horas, recordatorios,
 * borradores y avisos. La clínica necesita poder ver qué hizo el sistema sin
 * revisar conversación por conversación.
 *
 * Los datos vienen de la vista `actividad`, que une las tablas existentes en
 * vez de duplicarlas en una tabla de eventos. Una copia siempre termina
 * desfasada de la verdad.
 */

const TIPOS = ['todo', 'cita', 'recordatorio', 'borrador', 'escalada'] as const;

export default async function Actividad({
  params,
  searchParams,
}: {
  params: Promise<{ clinica: string }>;
  searchParams: Promise<{ tipo?: string }>;
}) {
  const { clinica } = await params;
  const { tipo } = await searchParams;
  await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  const supabase = await clienteServidor();

  const filtro = TIPOS.includes(tipo as never) ? tipo : 'todo';

  let consulta = supabase
    .from('actividad')
    .select('*')
    .order('cuando', { ascending: false })
    .limit(60);

  if (filtro && filtro !== 'todo') consulta = consulta.eq('tipo', filtro);

  const { data } = await consulta;
  const eventos = data ?? [];
  const ahora = new Date();

  const etiquetaTipo: Record<string, string> = {
    todo: t.actividad.todo,
    cita: t.actividad.citas,
    recordatorio: t.actividad.recordatorios,
    borrador: t.actividad.borradores,
    escalada: t.actividad.escaladas,
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="t-titular">{t.actividad.titulo}</h1>
        <p className="mt-2 max-w-2xl text-[var(--texto-2)]">{t.actividad.subtitulo}</p>
      </header>

      <nav className="flex flex-wrap gap-2" aria-label={t.actividad.titulo}>
        {TIPOS.map((valor) => {
          const activo = filtro === valor;
          return (
            <Link
              key={valor}
              href={valor === 'todo' ? `/${clinica}/actividad` : `/${clinica}/actividad?tipo=${valor}`}
              aria-current={activo ? 'page' : undefined}
              className={`rounded-[var(--radius-md)] px-3 py-1.5 text-sm font-medium transition-colors ${
                activo
                  ? 'bg-[var(--color-marca)] text-[var(--texto-sobre-marca)]'
                  : 'text-[var(--texto-2)] hover:bg-[var(--sobrevuelo)]'
              }`}
            >
              {etiquetaTipo[valor]}
            </Link>
          );
        })}
      </nav>

      {eventos.length === 0 ? (
        <Vacio titulo={t.actividad.sinActividad} descripcion={t.actividad.sinActividadDetalle} />
      ) : (
        <Tarjeta className="flex flex-col gap-1 p-2">
          {eventos.map((e) => {
            const cuando = new Date(e.cuando!);
            const futuro = cuando > ahora;

            return (
              <div
                key={`${e.tipo}-${e.id}`}
                className={`flex items-center gap-4 rounded-[var(--radius-md)] px-3 py-2.5 ${
                  futuro ? '' : 'opacity-70'
                }`}
              >
                <span className="w-32 shrink-0 text-xs tabular-nums text-[var(--texto-2)]">
                  {new Intl.DateTimeFormat(idioma === 'es' ? 'es-CL' : 'en-US', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'America/Santiago',
                  }).format(cuando)}
                </span>

                <span className="w-24 shrink-0">
                  <Etiqueta tono={e.tipo === 'escalada' ? 'peligro' : 'neutro'}>
                    {etiquetaTipo[e.tipo!] ?? e.tipo}
                  </Etiqueta>
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{e.quien}</span>
                  <span className="block truncate text-xs text-[var(--texto-tenue)]">
                    {e.detalle}
                  </span>
                </span>

                <span className="shrink-0 text-xs text-[var(--texto-tenue)]">{e.estado}</span>
              </div>
            );
          })}
        </Tarjeta>
      )}
    </div>
  );
}
