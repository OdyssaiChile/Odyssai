import Link from 'next/link';
import { notFound } from 'next/navigation';
import { contextoDeClinica, puedeEditar } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { marcarLeida } from '@/lib/dominio/conversaciones';
import { hora, telefonoLegible } from '@/lib/dominio/formato';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { Etiqueta, Tarjeta } from '@/components/ui/primitivas';
import { Redactor } from './redactor';

// Cuántos mensajes se muestran de una vez. El resto se carga con el botón
// «ver mensajes anteriores»: un hilo activo puede tener miles y traerlos todos
// dejaría la pantalla pegada varios segundos.
const POR_PAGINA = 50;

export default async function Hilo({
  params,
  searchParams,
}: {
  params: Promise<{ clinica: string; id: string }>;
  searchParams: Promise<{ mostrar?: string }>;
}) {
  const { clinica, id } = await params;
  const { mostrar } = await searchParams;
  const { rol } = await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  const supabase = await clienteServidor();

  // El botón no pagina hacia atrás: amplía la ventana. Así el hilo no se parte
  // en trozos y quien lee mantiene el contexto delante.
  const limite = Math.min(Number(mostrar) || POR_PAGINA, 500);

  const { data: conversacion } = await supabase
    .from('conversaciones')
    .select(`
      id, estado, ventana_expira_at,
      pacientes ( id, nombre, apellido, telefono, etapa, visto_at )
    `)
    .eq('id', id)
    .maybeSingle();

  if (!conversacion) notFound();

  const [
    { data: mensajes, count: totalMensajes },
    { data: borrador },
    { data: proxima },
    { data: plantillas },
  ] = await Promise.all([
    supabase
      .from('mensajes')
      .select('id, direccion, emisor, cuerpo, creado_at, estado', { count: 'exact' })
      .eq('conversacion_id', id)
      .order('creado_at', { ascending: false })
      .limit(limite),

    supabase
      .from('borradores')
      .select('id, cuerpo, modelo, version_prompt')
      .eq('conversacion_id', id)
      .eq('estado', 'pendiente')
      .order('creado_at', { ascending: false })
      .limit(1)
      .maybeSingle(),

    conversacion.pacientes
      ? supabase
          .from('citas')
          .select('inicio_at, prestaciones ( nombre )')
          .eq('paciente_id', conversacion.pacientes.id)
          .in('estado', ['pendiente', 'confirmada'])
          .gte('inicio_at', new Date().toISOString())
          .order('inicio_at')
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),

    // Solo las aprobadas por Meta: ofrecer una pendiente sería prometer algo
    // que el envío va a rechazar.
    supabase
      .from('plantillas')
      .select('id, nombre, cuerpo')
      .eq('estado_meta', 'aprobada')
      .order('nombre'),
  ]);

  await marcarLeida(id);

  const hilo = (mensajes ?? []).slice().reverse();
  const hayMas = (totalMensajes ?? 0) > hilo.length;
  const paciente = conversacion.pacientes;
  const ventanaCerrada =
    conversacion.ventana_expira_at != null &&
    new Date(conversacion.ventana_expira_at) < new Date();

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_260px]">
      <div className="flex min-w-0 flex-col gap-4">
        <header className="flex items-baseline justify-between gap-4">
          <div>
            <h1 className="t-tarjeta">
              {paciente?.nombre} {paciente?.apellido ?? ''}
            </h1>
            <p className="text-xs text-[var(--texto-tenue)]">
              {telefonoLegible(paciente?.telefono)}
            </p>
          </div>
          {paciente?.etapa && (
            <Etiqueta tono={paciente.etapa === 'paciente' ? 'exito' : 'neutro'}>
              {t.etapas[paciente.etapa]}
            </Etiqueta>
          )}
        </header>

        <Tarjeta className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto">
          {hayMas && (
            <Link
              href={`/${clinica}/conversaciones/${id}?mostrar=${limite + POR_PAGINA}`}
              scroll={false}
              className="self-center rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold text-[var(--color-marca)] hover:bg-[var(--sobrevuelo)]"
            >
              {t.conversaciones.verAnteriores}
            </Link>
          )}

          {hilo.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--texto-tenue)]">
              {t.conversaciones.aunSinMensajes}
            </p>
          ) : (
            hilo.map((m) => {
              const propio = m.direccion === 'saliente';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col gap-1 ${propio ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-[var(--radius-lg)] px-3.5 py-2.5 text-sm ${
                      propio
                        ? 'bg-[var(--color-marca)] text-[var(--texto-sobre-marca)]'
                        : 'bg-[var(--superficie-baja)] text-[var(--texto)]'
                    }`}
                  >
                    {m.cuerpo}
                  </div>
                  <span className="px-1 text-[11px] text-[var(--texto-tenue)]">
                    {hora(m.creado_at, idioma)}
                    {m.emisor === 'ia' && ` · ${t.conversaciones.asistente}`}
                    {m.estado === 'fallido' && ` · ${t.conversaciones.noSeEnvio}`}
                  </span>
                </div>
              );
            })
          )}
        </Tarjeta>

        {puedeEditar(rol) ? (
          <Redactor
            conversacionId={id}
            ventanaCerrada={ventanaCerrada}
            borrador={borrador ?? null}
            plantillas={plantillas ?? []}
            nombrePaciente={paciente?.nombre ?? ''}
            t={t.redactor}
          />
        ) : (
          <p className="text-sm text-[var(--texto-tenue)]">
            {t.conversaciones.soloLectura}
          </p>
        )}
      </div>

      <aside className="flex flex-col gap-3">
        <Tarjeta>
          <p className="t-etiqueta text-[var(--texto-tenue)]">{t.conversaciones.proximaHora}</p>
          {proxima ? (
            <>
              <p className="mt-1 font-semibold">{hora(proxima.inicio_at, idioma)}</p>
              <p className="text-xs text-[var(--texto-2)]">
                {proxima.prestaciones?.nombre}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-[var(--texto-tenue)]">{t.conversaciones.sinHoras}</p>
          )}
        </Tarjeta>
      </aside>
    </div>
  );
}
