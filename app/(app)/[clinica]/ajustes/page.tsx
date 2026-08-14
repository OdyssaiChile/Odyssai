import Link from 'next/link';
import { notFound } from 'next/navigation';
import { contextoDeClinica, puedeConfigurar } from '@/lib/dominio/organizacion';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { Tarjeta } from '@/components/ui/primitivas';

/**
 * Índice de ajustes.
 *
 * Distingue lo que ya funciona de lo que está en camino, en vez de mostrar
 * todo igual y que la persona descubra a golpes qué existe y qué no.
 */
export default async function Ajustes({
  params,
}: {
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  const { rol } = await contextoDeClinica(clinica);
  const { t } = await contextoIdioma();

  if (!puedeConfigurar(rol)) notFound();

  const disponibles = [
    { ruta: 'perfil', nombre: t.perfil.titulo, detalle: t.perfil.subtitulo },
    { ruta: 'prestaciones', nombre: t.prestaciones.titulo, detalle: t.prestaciones.subtitulo },
    { ruta: 'equipo-clinico', nombre: t.equipoClinico.titulo, detalle: t.equipoClinico.subtitulo },
    { ruta: 'whatsapp', nombre: t.whatsapp.titulo, detalle: t.whatsapp.subtitulo },
    { ruta: 'plantillas', nombre: t.plantillas.titulo, detalle: t.plantillas.subtitulo },
    { ruta: 'ausencia', nombre: t.ausencia.titulo, detalle: t.ausencia.subtitulo },
  ];

  const enCamino = [
    t.navegacion.equipo,
  ];

  return (
    <div className="flex flex-col gap-8">
      <h1 className="t-titular">{t.navegacion.ajustes}</h1>

      <section className="grid gap-3 sm:grid-cols-2">
        {disponibles.map((s) => (
          <Link key={s.ruta} href={`/${clinica}/ajustes/${s.ruta}`}>
            <Tarjeta className="h-full transition-colors hover:border-[var(--color-marca)]">
              <p className="t-tarjeta">{s.nombre}</p>
              <p className="mt-1 text-sm text-[var(--texto-2)]">{s.detalle}</p>
            </Tarjeta>
          </Link>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <p className="t-etiqueta text-[var(--texto-tenue)]">{t.errores.enCamino}</p>
        <Tarjeta className="border-dashed">
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--texto-2)]">
            {enCamino.map((nombre) => (
              <li key={nombre}>{nombre}</li>
            ))}
          </ul>
        </Tarjeta>
      </section>
    </div>
  );
}
