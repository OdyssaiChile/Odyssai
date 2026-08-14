import { notFound } from 'next/navigation';
import { contextoDeClinica, puedeConfigurar } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { FormularioAusencia } from './formulario';

export default async function Ausencia({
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
    .from('modo_ausencia')
    .select('*')
    .eq('org_id', organizacion.id)
    .maybeSingle();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="t-titular">{t.ausencia.titulo}</h1>
        <p className="mt-2 max-w-2xl text-[var(--texto-2)]">{t.ausencia.subtitulo}</p>
      </header>

      <FormularioAusencia orgId={organizacion.id} ausencia={data ?? null} t={t.ausencia} />
    </div>
  );
}
