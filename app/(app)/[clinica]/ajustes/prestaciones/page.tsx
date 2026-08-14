import { notFound } from 'next/navigation';
import { contextoDeClinica, puedeConfigurar } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { pesos } from '@/lib/dominio/formato';
import { Etiqueta, Tarjeta, Vacio } from '@/components/ui/primitivas';
import { FormularioPrestacion } from './formulario';

export default async function Prestaciones({
  params,
}: {
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  const { organizacion, rol } = await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  if (!puedeConfigurar(rol)) notFound();

  const supabase = await clienteServidor();
  const { data } = await supabase
    .from('prestaciones')
    .select('*')
    .eq('activa', true)
    .is('eliminado_at', null)
    .order('orden');

  const lista = data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="t-titular">{t.prestaciones.titulo}</h1>
        <p className="mt-2 max-w-2xl text-[var(--texto-2)]">{t.prestaciones.subtitulo}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="flex flex-col gap-3">
          {lista.length === 0 ? (
            <Vacio titulo={t.prestaciones.sinPrestaciones} descripcion={t.prestaciones.sinPrestacionesDetalle} />
          ) : (
            lista.map((p) => (
              <Tarjeta key={p.id} className="flex items-center gap-4">
                <span aria-hidden className="inline-block size-3 shrink-0 rounded-full" style={{ background: p.color }} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{p.nombre}</span>
                  <span className="block text-xs text-[var(--texto-2)]">
                    {p.duracion_min} min · {p.buffer_min} min buffer
                  </span>
                </span>
                {p.precio_visible && (
                  <span className="shrink-0 text-sm tabular-nums text-[var(--texto-2)]">
                    {pesos(p.precio_clp, idioma)}
                  </span>
                )}
              </Tarjeta>
            ))
          )}
        </section>

        <aside>
          <FormularioPrestacion orgId={organizacion.id} t={t.prestaciones} />
        </aside>
      </div>
    </div>
  );
}
