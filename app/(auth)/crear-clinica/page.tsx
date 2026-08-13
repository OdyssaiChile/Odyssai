import { redirect } from 'next/navigation';
import { Boton, Campo, Tarjeta } from '@/components/ui/primitivas';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { SelectorIdioma } from '@/components/ui/selector-idioma';

/**
 * Alta de una clínica.
 *
 * Una sola llamada a la base de datos crea la organización, deja a quien la
 * crea como propietaria y abre la sede principal, todo en la misma
 * transacción. No existe el estado intermedio de "tengo clínica pero no puedo
 * entrar".
 */
async function crear(datos: FormData) {
  'use server';

  const nombre = String(datos.get('nombre') ?? '').trim();
  const razonSocial = String(datos.get('razon_social') ?? '').trim() || nombre;
  const vertical = String(datos.get('vertical') ?? 'dental') as 'dental' | 'estetica' | 'otro';

  const slug = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc('crear_organizacion', {
    p_razon_social: razonSocial,
    p_nombre: nombre,
    p_slug: slug,
    p_vertical: vertical,
  });

  if (error || !data) {
    redirect(`/crear-clinica?error=${encodeURIComponent(error?.message ?? 'desconocido')}`);
  }

  redirect(`/${slug}`);
}

export default async function CrearClinica({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const { idioma, t } = await contextoIdioma();

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <Tarjeta elevada className="w-full max-w-md">
        <div className="mb-4 flex justify-end">
          <SelectorIdioma actual={idioma} etiqueta={t.navegacion.cambiarIdioma} />
        </div>

        <h1 className="t-titular">{t.crearClinica.titulo}</h1>
        <p className="mt-2 mb-6 text-sm text-[var(--texto-2)]">{t.crearClinica.subtitulo}</p>

        <form action={crear} className="flex flex-col gap-4">
          <Campo
            id="nombre"
            name="nombre"
            etiqueta={t.crearClinica.nombre}
            placeholder="Clínica Aurora"
            required
            ayuda={t.crearClinica.nombreAyuda}
            error={error ? t.crearClinica.error : undefined}
          />
          <Campo
            id="razon_social"
            name="razon_social"
            etiqueta={t.crearClinica.razonSocial}
            placeholder="Clínica Aurora SpA"
            ayuda={t.crearClinica.razonSocialAyuda}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="vertical" className="t-etiqueta text-[var(--texto-2)]">
              {t.crearClinica.tipo}
            </label>
            <select
              id="vertical"
              name="vertical"
              className="rounded-[var(--radius-md)] border border-[var(--borde-fuerte)] bg-[var(--superficie-baja)] px-3 py-2 text-sm"
            >
              <option value="dental">{t.crearClinica.dental}</option>
              <option value="estetica">{t.crearClinica.estetica}</option>
              <option value="otro">{t.crearClinica.otro}</option>
            </select>
          </div>

          <Boton type="submit">{t.crearClinica.crear}</Boton>
        </form>
      </Tarjeta>
    </main>
  );
}
