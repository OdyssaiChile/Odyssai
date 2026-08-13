import type { Metadata } from 'next';
import { manrope, aleo } from './fuentes';
import { contextoIdioma } from '@/lib/i18n/servidor';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await contextoIdioma();
  return { title: 'OdyssAI', description: t.marca.lema };
}

export default async function RaizLayout({ children }: { children: React.ReactNode }) {
  const { idioma } = await contextoIdioma();

  // El atributo `lang` no es decorativo: los lectores de pantalla eligen la voz
  // según él, y el navegador ofrece traducir la página si no coincide.
  return (
    <html
      lang={idioma === 'es' ? 'es-CL' : 'en'}
      data-tema="claro"
      className={`${manrope.variable} ${aleo.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
