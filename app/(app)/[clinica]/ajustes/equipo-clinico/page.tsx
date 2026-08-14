import { notFound } from 'next/navigation';
import { contextoDeClinica, puedeConfigurar } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { Tarjeta, Vacio } from '@/components/ui/primitivas';
import { FormularioProfesional } from './formulario';

export default async function EquipoClinico({
  params,
}: {
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  const { organizacion, rol } = await contextoDeClinica(clinica);
  const { t } = await contextoIdioma();
  if (!puedeConfigurar(rol)) notFound();

  const supabase = await clienteServidor();

  const [{ data: profesionales }, { data: prestaciones }] = await Promise.all([
    supabase
      .from('profesionales')
      .select('id, nombre, tratamiento, color, activo, profesionales_prestaciones ( prestaciones ( nombre ) )')
      .eq('activo', true)
      .is('eliminado_at', null)
      .order('nombre'),
    supabase
      .from('prestaciones')
      .select('id, nombre')
      .eq('activa', true)
      .is('eliminado_at', null)
      .order('orden'),
  ]);

  const lista = profesionales ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="t-titular">{t.equipoClinico.titulo}</h1>
        <p className="mt-2 max-w-2xl text-[var(--texto-2)]">{t.equipoClinico.subtitulo}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="flex flex-col gap-3">
          {lista.length === 0 ? (
            <Vacio titulo={t.equipoClinico.sinProfesionales} descripcion={t.equipoClinico.sinProfesionalesDetalle} />
          ) : (
            lista.map((p) => (
              <Tarjeta key={p.id} className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <span aria-hidden className="inline-block size-3 shrink-0 rounded-full" style={{ background: p.color }} />
                  <span className="font-medium">{p.tratamiento} {p.nombre}</span>
                </div>
                <p className="text-xs text-[var(--texto-2)]">
                  {t.equipoClinico.prestacionesAsignadas}:{' '}
                  {p.profesionales_prestaciones
                    ?.map((pp: any) => pp.prestaciones?.nombre)
                    .filter(Boolean)
                    .join(', ') || '—'}
                </p>
              </Tarjeta>
            ))
          )}
        </section>

        <aside>
          <FormularioProfesional
            orgId={organizacion.id}
            prestaciones={prestaciones ?? []}
            t={t.equipoClinico}
          />
        </aside>
      </div>
    </div>
  );
}
