import type { Idioma } from '@/lib/i18n/textos';

/**
 * Formato de montos, teléfonos y fechas.
 *
 * El dinero siempre va en pesos chilenos: la clínica cobra en pesos aunque
 * alguien esté mirando la pantalla en inglés. Lo que cambia con el idioma es
 * la forma de escribir la cifra y el nombre de los días y los meses.
 */

const LOCALES: Record<Idioma, string> = { es: 'es-CL', en: 'en-US' };

export function pesos(monto: number | null | undefined, idioma: Idioma = 'es') {
  if (monto == null) return '—';
  return new Intl.NumberFormat(LOCALES[idioma], {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(monto);
}

/** +56 9 8765 4321 — se escribe igual en cualquier idioma. */
export function telefonoLegible(e164: string | null | undefined) {
  if (!e164) return '—';
  const d = e164.replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('569')) {
    return `+56 9 ${d.slice(3, 7)} ${d.slice(7)}`;
  }
  return `+${d}`;
}

export function hora(iso: string, idioma: Idioma = 'es') {
  return new Intl.DateTimeFormat(LOCALES[idioma], {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Santiago',
  }).format(new Date(iso));
}

export function fechaLarga(fecha: Date = new Date(), idioma: Idioma = 'es') {
  return new Intl.DateTimeFormat(LOCALES[idioma], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Santiago',
  }).format(fecha);
}

/**
 * «hace 5 min», «hace 2 h», «ayer».
 *
 * Se apoya en el formateador de tiempo relativo del navegador, así que las
 * dos versiones salen bien escritas sin tener que mantener plurales a mano.
 */
export function haceCuanto(iso: string, idioma: Idioma = 'es') {
  const rtf = new Intl.RelativeTimeFormat(LOCALES[idioma], { numeric: 'auto' });
  const minutos = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);

  if (minutos < 1) return idioma === 'es' ? 'recién' : 'just now';
  if (minutos < 60) return rtf.format(-minutos, 'minute');

  const horas = Math.floor(minutos / 60);
  if (horas < 24) return rtf.format(-horas, 'hour');

  return rtf.format(-Math.floor(horas / 24), 'day');
}
