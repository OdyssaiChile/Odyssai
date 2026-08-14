import { contextoDeClinica } from '@/lib/dominio/organizacion';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { EnCamino } from '@/components/ui/en-camino';

export default async function Seccion({
  params,
}: {
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  await contextoDeClinica(clinica);
  const { t } = await contextoIdioma();

  return (
    <EnCamino
      titulo={t.navegacion.campanas}
      descripcion={t.errores.enCamino}
      detalle={t.errores.enCaminoDetalle}
      volverA={`/${clinica}`}
      volverTexto={t.navegacion.inicio}
    />
  );
}
