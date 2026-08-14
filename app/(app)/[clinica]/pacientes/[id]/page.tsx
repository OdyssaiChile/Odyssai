import Link from 'next/link';
import { notFound } from 'next/navigation';
import { contextoDeClinica, puedeEditar } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { fechaLarga, hora, pesos, telefonoLegible } from '@/lib/dominio/formato';
import { Etiqueta, Tarjeta } from '@/components/ui/primitivas';
import { NuevaNota } from './nueva-nota';

/**
 * Ficha del paciente.
 *
 * Reúne en una pantalla lo que una recepción necesita antes de contestar el
 * teléfono: quién es, cuándo vino por última vez, qué tiene agendado y qué se
 * anotó de él.
 *
 * Las notas clínicas van al final y solo las ve quien puede editar: el rol de
 * solo lectura existe para el contador o un socio externo, y no tiene por qué
 * leer una alergia.
 */
export default async function FichaPaciente({
  params,
}: {
  params: Promise<{ clinica: string; id: string }>;
}) {
  const { clinica, id } = await params;
  const { rol } = await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  const supabase = await clienteServidor();

  const { data: paciente } = await supabase
    .from('pacientes')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!paciente) notFound();

  const [{ data: citas }, { data: notas }, { data: conversacion }, { data: consentimiento }] =
    await Promise.all([
      supabase
        .from('citas')
        .select('id, inicio_at, estado, precio_clp, prestaciones ( nombre )')
        .eq('paciente_id', id)
        .order('inicio_at', { ascending: false })
        .limit(20),

      supabase
        .from('notas')
        .select('id, tipo, cuerpo, creado_at')
        .eq('paciente_id', id)
        .is('eliminado_at', null)
        .order('creado_at', { ascending: false })
        .limit(20),

      supabase
        .from('conversaciones')
        .select('id')
        .eq('paciente_id', id)
        .maybeSingle(),

      supabase
        .from('consentimientos')
        .select('otorgado, revocado_at')
        .eq('paciente_id', id)
        .eq('proposito', 'marketing')
        .order('otorgado_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const historial = citas ?? [];
  const ahora = new Date();

  // El historial llega ordenado de la más reciente a la más antigua.
  const proxima = historial
    .filter((c) => new Date(c.inicio_at) > ahora && c.estado !== 'cancelada')
    .at(-1);

  // Última visita: cualquier hora pasada a la que la persona efectivamente
  // vino. Antes se exigía el estado 'atendida', pero ese estado lo marca el
  // equipo a mano y casi nunca ocurre el mismo día: el resultado era una ficha
  // que decía "sin visitas registradas" con la visita de esa misma mañana
  // listada justo debajo. Se excluyen las canceladas y las inasistencias, que
  // no son visitas.
  const ultima = historial.find(
    (c) =>
      new Date(c.inicio_at) <= ahora &&
      c.estado !== 'cancelada' &&
      c.estado !== 'no_asistio',
  );

  // Una hora de hoy que ya pasó pero sigue sin cerrar: la recepción tiene que
  // saber que quedó pendiente de marcar.
  const pendienteDeCerrar =
    ultima != null &&
    (ultima.estado === 'pendiente' || ultima.estado === 'confirmada') &&
    new Date(ultima.inicio_at).toDateString() === ahora.toDateString();

  const tieneConsentimiento =
    consentimiento?.otorgado === true && consentimiento.revocado_at === null;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="t-titular">
            {paciente.nombre} {paciente.apellido ?? ''}
          </h1>
          <p className="mt-1 text-sm text-[var(--texto-2)]">
            {telefonoLegible(paciente.telefono)}
            {paciente.rut ? ` · ${paciente.rut}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Etiqueta tono={paciente.etapa === 'paciente' ? 'exito' : 'neutro'}>
            {t.etapas[paciente.etapa]}
          </Etiqueta>
          {conversacion && (
            <Link
              href={`/${clinica}/conversaciones/${conversacion.id}`}
              className="text-sm font-semibold text-[var(--color-marca)] hover:underline"
            >
              {t.pacientes.abrirConversacion}
            </Link>
          )}
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <Tarjeta elevada>
          <p className="t-etiqueta text-[var(--texto-tenue)]">{t.pacientes.proximaHora}</p>
          <p className="mt-2 font-semibold">
            {proxima
              ? `${fechaLarga(new Date(proxima.inicio_at), idioma)} · ${hora(proxima.inicio_at, idioma)}`
              : t.conversaciones.sinHoras}
          </p>
          {proxima?.prestaciones?.nombre && (
            <p className="text-xs text-[var(--texto-2)]">{proxima.prestaciones.nombre}</p>
          )}
        </Tarjeta>

        <Tarjeta elevada>
          <p className="t-etiqueta text-[var(--texto-tenue)]">{t.pacientes.ultimaVisita}</p>
          <p className="mt-2 font-semibold">
            {ultima
              ? fechaLarga(new Date(ultima.inicio_at), idioma)
              : t.pacientes.sinVisitas}
          </p>
          {pendienteDeCerrar && (
            <p className="mt-1">
              <Etiqueta tono="aviso">{t.pacientes.sinCerrar}</Etiqueta>
            </p>
          )}
        </Tarjeta>

        <Tarjeta elevada>
          <p className="t-etiqueta text-[var(--texto-tenue)]">{t.pacientes.consentimiento}</p>
          <p className="mt-2">
            <Etiqueta tono={tieneConsentimiento ? 'exito' : 'neutro'}>
              {tieneConsentimiento ? t.pacientes.otorgado : t.pacientes.sinConsentimiento}
            </Etiqueta>
          </p>
        </Tarjeta>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="t-seccion">{t.pacientes.historial}</h2>

          {historial.length === 0 ? (
            <p className="text-sm text-[var(--texto-tenue)]">{t.pacientes.sinVisitas}</p>
          ) : (
            <Tarjeta className="flex flex-col gap-1 p-2">
              {historial.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2"
                >
                  <span className="w-28 shrink-0 text-xs tabular-nums text-[var(--texto-2)]">
                    {new Date(c.inicio_at).toLocaleDateString(
                      idioma === 'es' ? 'es-CL' : 'en-US',
                      { timeZone: 'America/Santiago' },
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {c.prestaciones?.nombre}
                  </span>
                  {c.precio_clp != null && (
                    <span className="shrink-0 text-xs tabular-nums text-[var(--texto-tenue)]">
                      {pesos(c.precio_clp, idioma)}
                    </span>
                  )}
                  <Etiqueta
                    tono={
                      c.estado === 'atendida'
                        ? 'exito'
                        : c.estado === 'no_asistio'
                          ? 'peligro'
                          : 'neutro'
                    }
                  >
                    {t.agenda[c.estado === 'no_asistio' ? 'noAsistio' : c.estado]}
                  </Etiqueta>
                </div>
              ))}
            </Tarjeta>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="t-seccion">{t.pacientes.notas}</h2>

          {puedeEditar(rol) && (
            <NuevaNota pacienteId={id} orgId={paciente.org_id} t={t.pacientes} />
          )}

          {(notas ?? []).length === 0 ? (
            <p className="text-sm text-[var(--texto-tenue)]">{t.pacientes.sinNotas}</p>
          ) : (
            <div className="flex flex-col gap-2">
              {(notas ?? []).map((n) => (
                <Tarjeta key={n.id} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <Etiqueta tono={n.tipo === 'clinica' ? 'aviso' : 'neutro'}>
                      {n.tipo === 'clinica' ? t.pacientes.notaClinica : t.pacientes.notaGeneral}
                    </Etiqueta>
                    <span className="text-xs text-[var(--texto-tenue)]">
                      {new Date(n.creado_at).toLocaleDateString(
                        idioma === 'es' ? 'es-CL' : 'en-US',
                        { timeZone: 'America/Santiago' },
                      )}
                    </span>
                  </div>
                  <p className="text-sm">{n.cuerpo}</p>
                </Tarjeta>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
