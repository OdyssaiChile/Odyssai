import localFont from 'next/font/local';

/**
 * Tipografías del sistema de diseño, servidas desde el propio dominio.
 *
 * Los archivos están versionados en el repositorio (`app/fuentes/`, 96 KB en
 * total) en lugar de descargarse de Google en cada compilación. Dos motivos:
 *
 *   · Privacidad. Cargar una fuente desde un tercero transmite la IP de quien
 *     visita la página. Tratándose de pacientes de una clínica, eso sería un
 *     tratamiento de datos que habría que declarar y justificar.
 *
 *   · Compilaciones reproducibles. El build no depende de que un servicio
 *     externo esté disponible, ni en la máquina del desarrollador ni en CI.
 */

export const manrope = localFont({
  src: [
    {
      path: './fuentes/manrope-latin-wght-normal.woff2',
      weight: '200 800',   // fuente variable: cubre toda la escala en un archivo
      style: 'normal',
    },
  ],
  variable: '--font-ui',
  display: 'swap',
  fallback: ['ui-sans-serif', 'system-ui', 'sans-serif'],
});

export const aleo = localFont({
  src: [
    { path: './fuentes/aleo-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fuentes/aleo-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { path: './fuentes/aleo-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fuentes/aleo-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-serif',
  display: 'swap',
  fallback: ['ui-serif', 'Georgia', 'serif'],
});
