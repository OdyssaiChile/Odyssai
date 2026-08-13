/**
 * Pruebas del diccionario de idiomas.
 *
 * Lo que se comprueba es que ninguna frase quede sin traducir y que no se
 * cuele texto en el idioma equivocado. Es el tipo de error que no rompe nada
 * pero se ve pésimo delante de un cliente.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fuente = readFileSync(new URL('../lib/i18n/textos.ts', import.meta.url), 'utf8');

/** Saca las claves de cada sección de un bloque del diccionario. */
function clavesDe(bloque) {
  const sinComentarios = bloque.replace(/\/\*[\s\S]*?\*\//g, '');
  const claves = new Set();
  for (const m of sinComentarios.matchAll(/^\s{4}([a-zA-Z][a-zA-Z0-9]*):/gm)) {
    claves.add(m[1]);
  }
  return claves;
}

const bloqueEs = fuente.slice(fuente.indexOf('const es = {'), fuente.indexOf('export type Textos'));
const bloqueEn = fuente.slice(fuente.indexOf('const en: Textos = {'), fuente.indexOf('export const DICCIONARIOS'));

test('el diccionario inglés tiene exactamente las mismas frases', () => {
  const a = clavesDe(bloqueEs);
  const b = clavesDe(bloqueEn);

  const faltan = [...a].filter((k) => !b.has(k));
  const sobran = [...b].filter((k) => !a.has(k));

  assert.deepEqual(faltan, [], `frases sin traducir: ${faltan.join(', ')}`);
  assert.deepEqual(sobran, [], `frases que no existen en español: ${sobran.join(', ')}`);
});

test('el diccionario no está vacío', () => {
  assert.ok(clavesDe(bloqueEs).size > 40, 'se esperaban al menos 40 frases');
});

test('ninguna frase en inglés quedó en español', () => {
  // Palabras que solo existen en español y delatan una traducción olvidada.
  const delatoras = /\b(clínica|pacientes?|conversación|enviar|correo|agenda|respuesta)\b/i;
  const sospechosas = [];

  for (const m of bloqueEn.matchAll(/^\s{4}[a-zA-Z0-9]+:\s*(['"])([\s\S]*?)\1,?$/gm)) {
    if (delatoras.test(m[2])) sospechosas.push(m[2]);
  }
  assert.deepEqual(sospechosas, [], `sin traducir: ${sospechosas.join(' | ')}`);
});

test('ninguna frase en español quedó en inglés', () => {
  const delatoras = /\b(the|your|clinic|patients?|send|reply|settings)\b/i;
  const sospechosas = [];

  for (const m of bloqueEs.matchAll(/^\s{4}[a-zA-Z0-9]+:\s*(['"])([\s\S]*?)\1,?$/gm)) {
    if (delatoras.test(m[2])) sospechosas.push(m[2]);
  }
  assert.deepEqual(sospechosas, [], `en inglés por error: ${sospechosas.join(' | ')}`);
});
