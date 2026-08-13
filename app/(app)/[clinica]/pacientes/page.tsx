import Link from 'next/link';
import { contextoDeClinica } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { haceCuanto, telefonoLegible } from '@/lib/dominio/formato';
import { Etiqueta, Tarjeta, Vacio } from '@/components/ui/primitivas';
import { Buscador } from './buscador';

/**
 * Listado de pacientes.
 *
 * La búsqueda viaja en la dirección web en vez de vivir solo en el navegador:
 * así se puede volver atrás sin perderla, y se puede compartir un enlace a una
 * búsqueda concreta.
 */
export default async function Pacientes({
  params,
  searchParams,
}: {
  params: Promise<{ clinica: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { clinica } = await params;
  const { q } = await searchParams;
  await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  const supabase = await clienteServidor();

  const busqueda = (q ?? '').trim();

  const { data } = busqueda
    ? await supabase.rpc('buscar_pacientes', { p_texto: busqueda, p_limite: 50 })
    : await supabase
        .from('pacientes')
        .select('*')
        .is('eliminado_at', null)
        .order('visto_at', { ascending: false, nullsFirst: false })
        .limit(50);

  const pacientes = data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="t-titular">{t.pacientes.titulo}</h1>
        <Buscador inicial={busqueda} etiqueta={t.pacientes.buscar} />
      </header>

      {pacientes.length === 0 ? (
        <Vacio
          titulo={busqueda ? t.pacientes.sinResultados : t.pacientes.sinPacientes}
          descripcion={
            busqueda ? t.pacientes.sinResultadosDetalle : t.pacientes.sinPacientesDetalle
          }
        />
      ) : (
        <Tarjeta className="flex flex-col gap-1 p-2">
          {pacientes.map((p) => (
            <Link
              key={p.id}
              href={`/${clinica}/pacientes/${p.id}`}
              className="flex items-center gap-4 rounded-[var(--radius-md)] px-3 py-2.5 transition-colors hover:bg-[var(--sobrevuelo)]"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">
                  {p.nombre} {p.apellido ?? ''}
                </span>
                <span className="block text-xs text-[var(--texto-tenue)]">
                  {telefonoLegible(p.telefono)}
                </span>
              </span>

              {p.visto_at && (
                <span className="hidden text-xs text-[var(--texto-tenue)] sm:block">
                  {haceCuanto(p.visto_at, idioma)}
                </span>
              )}

              <Etiqueta tono={p.etapa === 'paciente' ? 'exito' : 'neutro'}>
                {t.etapas[p.etapa]}
              </Etiqueta>
            </Link>
          ))}
        </Tarjeta>
      )}
    </div>
  );
}
