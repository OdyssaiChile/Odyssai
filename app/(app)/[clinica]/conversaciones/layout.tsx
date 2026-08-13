import Link from 'next/link';
import { contextoDeClinica } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { haceCuanto } from '@/lib/dominio/formato';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { Etiqueta, Vacio } from '@/components/ui/primitivas';
import { EscuchaConversaciones } from './escucha';

/**
 * Bandeja de entrada: lista de conversaciones a la izquierda, hilo a la derecha.
 *
 * La lista se carga en el servidor y se refresca sola cuando llega un mensaje,
 * suscribiéndose a los cambios de la propia organización. No hay sondeo
 * periódico: el navegador no vuelve a pedir la tabla completa cada pocos
 * segundos, se le avisa cuando algo cambió.
 */
export default async function LayoutConversaciones({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  const { organizacion } = await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  const supabase = await clienteServidor();

  const { data } = await supabase
    .from('conversaciones')
    .select(`
      id, estado, sin_leer, ultimo_mensaje_at, ventana_expira_at,
      pacientes ( nombre, apellido )
    `)
    .neq('estado', 'cerrada')
    .order('ultimo_mensaje_at', { ascending: false, nullsFirst: false })
    .limit(50);

  const conversaciones = data ?? [];
  const ahora = new Date();

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <EscuchaConversaciones orgId={organizacion.id} />

      <aside className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h1 className="t-seccion">{t.conversaciones.titulo}</h1>
          <span className="text-xs text-[var(--texto-tenue)]">
            {conversaciones.length} {t.conversaciones.abiertas}
          </span>
        </div>

        {conversaciones.length === 0 ? (
          <Vacio
            titulo={t.conversaciones.sinConversaciones}
            descripcion={
              idioma === 'en'
                ? `When someone messages ${organizacion.nombre} on WhatsApp, it shows up here.`
                : `Cuando alguien escriba al WhatsApp de ${organizacion.nombre}, aparecerá aquí.`
            }
          />
        ) : (
          <nav
            className="flex max-h-[calc(100vh-12rem)] flex-col gap-1 overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--borde)] bg-[var(--superficie)] p-2"
            aria-label={t.conversaciones.titulo}
          >
            {conversaciones.map((c) => {
              const cerrada =
                c.ventana_expira_at != null && new Date(c.ventana_expira_at) < ahora;

              return (
                <Link
                  key={c.id}
                  href={`/${clinica}/conversaciones/${c.id}`}
                  className="flex flex-col gap-1 rounded-[var(--radius-md)] px-3 py-2.5 transition-colors hover:bg-[var(--sobrevuelo)]"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium">
                      {c.pacientes?.nombre} {c.pacientes?.apellido ?? ''}
                    </span>
                    {c.sin_leer > 0 && <Etiqueta tono="marca">{c.sin_leer}</Etiqueta>}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-[var(--texto-tenue)]">
                    {c.ultimo_mensaje_at
                      ? haceCuanto(c.ultimo_mensaje_at, idioma)
                      : t.conversaciones.sinMensajes}
                    {cerrada && (
                      <Etiqueta tono="aviso">{t.conversaciones.soloPlantilla}</Etiqueta>
                    )}
                  </span>
                </Link>
              );
            })}
          </nav>
        )}
      </aside>

      <section className="min-w-0">{children}</section>
    </div>
  );
}
