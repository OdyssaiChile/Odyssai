import { Vacio } from '@/components/ui/primitivas';
import { contextoIdioma } from '@/lib/i18n/servidor';

/** Estado inicial de la bandeja: aún no se eligió ninguna conversación. */
export default async function SinConversacionElegida() {
  const { t } = await contextoIdioma();

  return (
    <div className="flex h-full items-center justify-center py-16">
      <Vacio titulo={t.conversaciones.elegirUna} descripcion={t.conversaciones.elegirUnaDetalle} />
    </div>
  );
}
