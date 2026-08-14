import Link from 'next/link';
import { Boton, Etiqueta, Tarjeta, Vacio } from '@/components/ui/primitivas';
import { contextoDeClinica } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { fechaLarga, hora, haceCuanto, pesos } from '@/lib/dominio/formato';
import { contextoIdioma } from '@/lib/i18n/servidor';

/**
 * Inicio — el resumen del día.
 *
 * Responde en diez segundos a las tres preguntas con las que la dueña de una
 * clínica abre el computador por la mañana: qué tengo hoy, quién está
 * esperando respuesta, y cómo va la semana.
 *
 * Nada de esto se calcula en el navegador: son consultas al servidor con la
 * sesión de la persona, así que la seguridad por fila decide qué se ve.
 */
export default async function PaginaInicio({
  params,
}: {
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  const { organizacion } = await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  const supabase = await clienteServidor();

  const ahora = new Date();

  // El día completo en horario de Santiago, no del servidor.
  //
  // Dos errores se corrigen aquí. El primero: `setHours` usaba la zona del
  // servidor, que en Vercel es UTC, así que el "día" se cortaba a las 21:00 de
  // Chile. El segundo, más grave: el listado empezaba en `ahora`, de modo que a
  // media tarde el titular decía "1 hora hoy" cuando la clínica llevaba tres.
  // Una recepción necesita ver la jornada entera, no solo lo que falta.
  const hoyEnChile = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
  }).format(ahora);

  const inicioDelDia = new Date(`${hoyEnChile}T00:00:00-04:00`);
  const finDelDia = new Date(inicioDelDia.getTime() + 86400_000);
  const haceSieteDias = new Date(ahora.getTime() - 7 * 86400_000);

  const [citasHoy, esperando, borradores, ingresoSemana] = await Promise.all([
    supabase
      .from('citas')
      .select('id, inicio_at, estado, pacientes(nombre, apellido), prestaciones(nombre)')
      .gte('inicio_at', inicioDelDia.toISOString())
      .lt('inicio_at', finDelDia.toISOString())
      .neq('estado', 'cancelada')
      .order('inicio_at')
      .limit(12),

    supabase
      .from('conversaciones')
      .select('id, sin_leer, ultimo_mensaje_at, ventana_expira_at, pacientes(nombre, apellido)')
      .gt('sin_leer', 0)
      .eq('estado', 'abierta')
      .order('ultimo_mensaje_at', { ascending: false })
      .limit(6),

    supabase
      .from('borradores')
      .select('id', { count: 'exact', head: true })
      .eq('estado', 'pendiente'),

    supabase
      .from('citas')
      .select('precio_clp')
      .gte('inicio_at', haceSieteDias.toISOString())
      .eq('estado', 'atendida'),
  ]);

  const agenda = citasHoy.data ?? [];
  const pendientes = esperando.data ?? [];
  const borradoresPendientes = borradores.count ?? 0;
  const ingreso = (ingresoSemana.data ?? []).reduce(
    (total, c) => total + (c.precio_clp ?? 0),
    0,
  );

  return (
    <div className="flex flex-col gap-8">
      <section>
        <p className="text-sm capitalize text-[var(--texto-tenue)]">
          {fechaLarga(new Date(), idioma)}
        </p>
        <h1 className="t-titular mt-1">{titular(idioma, agenda.length)}</h1>
        <p className="mt-2 max-w-2xl text-[var(--texto-2)]">
          {resumen(idioma, pendientes.length, borradoresPendientes)}
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Tarjeta elevada>
          <p className="t-etiqueta text-[var(--texto-tenue)]">{t.inicio.horasHoy}</p>
          <p className="t-cifra mt-2">{agenda.length}</p>
        </Tarjeta>
        <Tarjeta elevada>
          <p className="t-etiqueta text-[var(--texto-tenue)]">{t.inicio.esperando}</p>
          <p className="t-cifra mt-2">{pendientes.length}</p>
        </Tarjeta>
        <Tarjeta elevada>
          <p className="t-etiqueta text-[var(--texto-tenue)]">{t.inicio.atendidoSemana}</p>
          <p className="t-cifra mt-2">{pesos(ingreso, idioma)}</p>
        </Tarjeta>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="t-seccion">{t.inicio.agendaDeHoy}</h2>
            <Link
              href={`/${clinica}/agenda`}
              className="text-sm font-semibold text-[var(--color-marca)] hover:underline"
            >
              {t.inicio.verAgenda}
            </Link>
          </div>

          {agenda.length === 0 ? (
            <Vacio
              titulo={t.inicio.diaLibre}
              descripcion={t.inicio.diaLibreDetalle}
              accion={
                <Link href={`/${clinica}/agenda`}>
                  <Boton tono="secundario">{t.inicio.agendarHora}</Boton>
                </Link>
              }
            />
          ) : (
            <Tarjeta className="flex flex-col gap-1 p-2">
              {agenda.map((cita) => {
                // Las horas ya pasadas se atenúan en vez de ocultarse: la
                // recepción necesita ver la jornada completa para saber si algo
                // quedó sin atender, pero de un vistazo debe distinguir lo que
                // viene de lo que ya ocurrió.
                const yaPaso = new Date(cita.inicio_at) < ahora;

                return (
                <Link
                  key={cita.id}
                  href={`/${clinica}/agenda`}
                  className={`flex items-center gap-4 rounded-[var(--radius-md)] px-3 py-2.5 transition-colors hover:bg-[var(--sobrevuelo)] ${
                    yaPaso ? 'opacity-55' : ''
                  }`}
                >
                  <span className="w-14 shrink-0 font-semibold tabular-nums">
                    {hora(cita.inicio_at, idioma)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {cita.pacientes?.nombre} {cita.pacientes?.apellido ?? ''}
                    </span>
                    <span className="block truncate text-xs text-[var(--texto-tenue)]">
                      {cita.prestaciones?.nombre}
                    </span>
                  </span>
                  <Etiqueta tono={cita.estado === 'confirmada' ? 'exito' : 'neutro'}>
                    {cita.estado === 'confirmada' ? t.inicio.confirmada : t.inicio.porConfirmar}
                  </Etiqueta>
                </Link>
                );
              })}
            </Tarjeta>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="t-seccion">{t.inicio.esperando}</h2>
            <Link
              href={`/${clinica}/conversaciones`}
              className="text-sm font-semibold text-[var(--color-marca)] hover:underline"
            >
              {t.inicio.abrirConversaciones}
            </Link>
          </div>

          {pendientes.length === 0 ? (
            <Vacio
              titulo={t.inicio.todoRespondido}
              descripcion={sinPendientes(idioma, organizacion.nombre)}
            />
          ) : (
            <Tarjeta className="flex flex-col gap-1 p-2">
              {pendientes.map((conv) => {
                const ventanaCerrada =
                  conv.ventana_expira_at != null &&
                  new Date(conv.ventana_expira_at) < ahora;

                return (
                  <Link
                    key={conv.id}
                    href={`/${clinica}/conversaciones/${conv.id}`}
                    className="flex items-center gap-4 rounded-[var(--radius-md)] px-3 py-2.5 transition-colors hover:bg-[var(--sobrevuelo)]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {conv.pacientes?.nombre} {conv.pacientes?.apellido ?? ''}
                      </span>
                      <span className="block text-xs text-[var(--texto-tenue)]">
                        {conv.ultimo_mensaje_at ? haceCuanto(conv.ultimo_mensaje_at, idioma) : ''}
                      </span>
                    </span>
                    {ventanaCerrada ? (
                      <Etiqueta tono="aviso">{t.inicio.soloPlantilla}</Etiqueta>
                    ) : (
                      <Etiqueta tono="marca">
                        {conv.sin_leer} {t.inicio.sinLeer}
                      </Etiqueta>
                    )}
                  </Link>
                );
              })}
            </Tarjeta>
          )}
        </section>
      </div>
    </div>
  );
}

/**
 * Frases que dependen de una cantidad.
 *
 * No se arman pegando pedazos («Hoy tienes » + n + « horas»), porque el orden
 * de las palabras y el plural cambian entre idiomas. Cada versión se escribe
 * entera.
 */
function titular(idioma: 'es' | 'en', horas: number) {
  if (idioma === 'en') {
    if (horas === 0) return 'No appointments today.';
    return horas === 1 ? 'You have 1 appointment today.' : `You have ${horas} appointments today.`;
  }
  if (horas === 0) return 'Hoy no tienes horas agendadas.';
  return horas === 1 ? 'Hoy tienes 1 hora agendada.' : `Hoy tienes ${horas} horas agendadas.`;
}

function resumen(idioma: 'es' | 'en', esperando: number, borradores: number) {
  if (idioma === 'en') {
    const a =
      esperando === 0
        ? 'No conversations are waiting for a reply.'
        : esperando === 1
          ? '1 person is waiting for a reply.'
          : `${esperando} people are waiting for a reply.`;
    const b =
      borradores === 0
        ? ''
        : borradores === 1
          ? ' The assistant left 1 draft ready to review.'
          : ` The assistant left ${borradores} drafts ready to review.`;
    return a + b;
  }

  const a =
    esperando === 0
      ? 'No hay conversaciones esperando respuesta.'
      : esperando === 1
        ? '1 persona espera respuesta.'
        : `${esperando} personas esperan respuesta.`;
  const b =
    borradores === 0
      ? ''
      : borradores === 1
        ? ' El asistente dejó 1 borrador listo para revisar.'
        : ` El asistente dejó ${borradores} borradores listos para revisar.`;
  return a + b;
}

function sinPendientes(idioma: 'es' | 'en', clinica: string) {
  return idioma === 'en'
    ? `When someone messages ${clinica} on WhatsApp, the conversation shows up here.`
    : `Cuando alguien escriba al WhatsApp de ${clinica}, la conversación aparecerá aquí.`;
}
