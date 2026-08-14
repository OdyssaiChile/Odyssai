import { notFound } from 'next/navigation';
import { contextoDeClinica, puedeConfigurar } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { FormularioPerfil } from './formulario';
import { Preguntas } from './preguntas';

/**
 * Perfil de la clínica.
 *
 * Es la pantalla que más impacto tiene sobre la calidad del asistente y la que
 * menos lo parece. Sin descripción, el asistente responde correcto pero
 * anónimo: podría ser cualquier clínica. Con ella, escribe como esta.
 */
export default async function Perfil({
  params,
}: {
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  const { organizacion, rol } = await contextoDeClinica(clinica);
  const { t } = await contextoIdioma();
  if (!puedeConfigurar(rol)) notFound();

  const supabase = await clienteServidor();

  const [{ data: perfil }, { data: preguntas }] = await Promise.all([
    supabase.from('perfil_clinica').select('*').eq('org_id', organizacion.id).maybeSingle(),
    supabase
      .from('preguntas_frecuentes')
      .select('id, pregunta, respuesta')
      .eq('activa', true)
      .order('orden'),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="t-titular">{t.perfil.titulo}</h1>
        <p className="mt-2 max-w-2xl text-[var(--texto-2)]">{t.perfil.subtitulo}</p>
      </header>

      <FormularioPerfil
        orgId={organizacion.id}
        perfil={perfil ?? null}
        t={t.perfil}
      />

      <Preguntas
        orgId={organizacion.id}
        preguntas={preguntas ?? []}
        t={t.perfil}
      />
    </div>
  );
}
