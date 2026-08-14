import Link from 'next/link';
import { Tarjeta } from './primitivas';

/**
 * Sección anunciada pero todavía no disponible.
 *
 * Se prefiere decirlo con claridad antes que dejar un enlace que lleva a un
 * error: quien lo encuentra entiende que está en camino y no que el producto
 * está roto. Es un estado temporal, no un patrón para dejar instalado.
 */
export function EnCamino({
  titulo,
  descripcion,
  detalle,
  volverA,
  volverTexto,
}: {
  titulo: string;
  descripcion: string;
  detalle: string;
  volverA: string;
  volverTexto: string;
}) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="t-titular">{titulo}</h1>

      <Tarjeta className="flex max-w-xl flex-col items-start gap-3 border-dashed">
        <p className="t-etiqueta text-[var(--color-marca)]">{descripcion}</p>
        <p className="text-sm text-[var(--texto-2)]">{detalle}</p>
        <Link
          href={volverA}
          className="text-sm font-semibold text-[var(--color-marca)] hover:underline"
        >
          {volverTexto}
        </Link>
      </Tarjeta>
    </div>
  );
}
