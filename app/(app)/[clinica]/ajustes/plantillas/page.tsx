import { contextoDeClinica, puedeConfigurar } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { Etiqueta, Tarjeta, Vacio } from '@/components/ui/primitivas';
import { notFound } from 'next/navigation';
import { FormularioPlantilla } from './formulario';
import type { Enum } from '@/lib/supabase/tipos';

/**
 * Plantillas de WhatsApp.
 *
 * Existen por una restricción de Meta, no por gusto: pasadas 24 horas sin
 * respuesta del paciente, solo se puede retomar la conversación con un texto
 * aprobado de antemano. Sin plantillas, la clínica pierde la posibilidad de
 * recordar un control o confirmar una hora reservada la semana pasada.
 */

const TONO: Record<Enum<'estado_plantilla'>, 'neutro' | 'exito' | 'aviso' | 'peligro'> = {
  pendiente: 'aviso',
  aprobada: 'exito',
  rechazada: 'peligro',
  pausada: 'neutro',
};

export default async function Plantillas({
  params,
}: {
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  const { organizacion, rol } = await contextoDeClinica(clinica);
  const { t } = await contextoIdioma();

  if (!puedeConfigurar(rol)) notFound();

  const supabase = await clienteServidor();
  const { data } = await supabase
    .from('plantillas')
    .select('id, nombre, cuerpo, categoria, estado_meta, creado_at')
    .order('creado_at', { ascending: false });

  const plantillas = data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="t-titular">{t.plantillas.titulo}</h1>
        <p className="mt-2 max-w-2xl text-[var(--texto-2)]">{t.plantillas.subtitulo}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="flex flex-col gap-3">
          {plantillas.length === 0 ? (
            <Vacio
              titulo={t.plantillas.sinPlantillas}
              descripcion={t.plantillas.sinPlantillasDetalle}
            />
          ) : (
            plantillas.map((p) => (
              <Tarjeta key={p.id} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <code className="text-sm font-semibold">{p.nombre}</code>
                  <Etiqueta tono={TONO[p.estado_meta]}>
                    {t.plantillas[
                      p.estado_meta === 'pendiente'
                        ? 'pendiente'
                        : p.estado_meta === 'aprobada'
                          ? 'aprobada'
                          : p.estado_meta === 'rechazada'
                            ? 'rechazada'
                            : 'pausada'
                    ]}
                  </Etiqueta>
                </div>
                <p className="t-cita text-[var(--texto-2)]">{p.cuerpo}</p>
                <p className="t-etiqueta text-[var(--texto-tenue)]">
                  {p.categoria === 'MARKETING' ? t.plantillas.marketing : t.plantillas.utilidad}
                </p>
              </Tarjeta>
            ))
          )}
        </section>

        <aside>
          <FormularioPlantilla orgId={organizacion.id} t={t.plantillas} />
        </aside>
      </div>
    </div>
  );
}
