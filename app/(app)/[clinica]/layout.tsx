import Link from 'next/link';
import { contextoDeClinica, misClinicas, puedeConfigurar } from '@/lib/dominio/organizacion';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { SelectorIdioma } from '@/components/ui/selector-idioma';
import { MenuPerfil } from '@/components/ui/menu-perfil';
import { clienteServidor } from '@/lib/supabase/servidor';

// Las rutas son fijas; solo el rótulo cambia de idioma. Así, cambiar de idioma
// nunca cambia la dirección que alguien tenga guardada o compartida.
const SECCIONES = ['inicio', 'conversaciones', 'agenda', 'pacientes', 'actividad'] as const;
const SECCIONES_ADMIN = ['estadisticas', 'ajustes'] as const;

const RUTAS: Record<string, string> = {
  inicio: '',
  conversaciones: 'conversaciones',
  agenda: 'agenda',
  pacientes: 'pacientes',
  campanas: 'campanas',
  actividad: 'actividad',
  estadisticas: 'estadisticas',
  equipo: 'equipo',
  ajustes: 'ajustes',
};

export default async function LayoutClinica({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  const { organizacion, rol } = await contextoDeClinica(clinica);
  const { idioma, t } = await contextoIdioma();
  const clinicas = await misClinicas();

  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();

  const secciones = puedeConfigurar(rol)
    ? [...SECCIONES, ...SECCIONES_ADMIN]
    : [...SECCIONES];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-[var(--borde)] bg-[var(--superficie)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center gap-6 px-6 py-3">
          <Link href={`/${clinica}`} className="shrink-0 text-lg font-extrabold tracking-tight">
            Odyss<span className="text-[var(--color-marca)]">AI</span>
          </Link>

          <nav
            className="flex items-center gap-1 overflow-x-auto"
            aria-label={t.navegacion.secciones}
          >
            {secciones.map((seccion) => (
              <Link
                key={seccion}
                href={`/${clinica}${RUTAS[seccion] ? `/${RUTAS[seccion]}` : ''}`}
                className="whitespace-nowrap rounded-[var(--radius-md)] px-3 py-1.5 text-sm font-medium text-[var(--texto-2)] transition-colors hover:bg-[var(--sobrevuelo)] hover:text-[var(--texto)]"
              >
                {t.navegacion[seccion]}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <SelectorIdioma actual={idioma} etiqueta={t.navegacion.cambiarIdioma} />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight">{organizacion.nombre}</p>
            </div>
            <MenuPerfil
              correo={user?.email ?? ''}
              rol={t.roles[rol]}
              clinicaActual={clinica}
              clinicas={clinicas.map((c) => ({ slug: c.slug, nombre: c.nombre }))}
              textos={{
                cerrarSesion: t.navegacion.cerrarSesion,
                cambiarClinica: t.navegacion.cambiarClinica,
              }}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-8">{children}</main>
    </div>
  );
}
