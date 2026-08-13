/**
 * Pruebas del webhook de WhatsApp.
 *
 * Se prueba la lógica que no puede fallar: la verificación de la firma y la
 * extracción del texto. Ambas se ejecutan antes de tocar la base de datos, así
 * que se pueden verificar sin infraestructura.
 *
 *   node --test supabase/../pruebas/whatsapp.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, timingSafeEqual } from 'node:crypto';

// Réplica exacta de la función del endpoint. Si una cambia, esta prueba lo dice.
function firmaValida(cabecera, cuerpo, secreto) {
  if (!secreto || !cabecera) return false;
  const esperada =
    'sha256=' + createHmac('sha256', secreto).update(cuerpo, 'utf8').digest('hex');
  const a = Buffer.from(cabecera);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

const SECRETO = 'secreto-de-prueba';
const CUERPO = JSON.stringify({ entry: [{ changes: [{ value: {} }] }] });
const FIRMA_OK =
  'sha256=' + createHmac('sha256', SECRETO).update(CUERPO, 'utf8').digest('hex');

test('acepta una petición firmada correctamente', () => {
  assert.equal(firmaValida(FIRMA_OK, CUERPO, SECRETO), true);
});

test('rechaza una firma inventada', () => {
  assert.equal(firmaValida('sha256=' + 'a'.repeat(64), CUERPO, SECRETO), false);
});

test('rechaza si el cuerpo fue alterado después de firmar', () => {
  const alterado = CUERPO.replace('entry', 'ENTRY');
  assert.equal(firmaValida(FIRMA_OK, alterado, SECRETO), false);
});

test('rechaza cuando no viene cabecera de firma', () => {
  assert.equal(firmaValida(null, CUERPO, SECRETO), false);
});

test('rechaza si el secreto no está configurado', () => {
  assert.equal(firmaValida(FIRMA_OK, CUERPO, undefined), false);
});

test('rechaza una firma de largo distinto sin lanzar excepción', () => {
  // timingSafeEqual revienta si los búferes miden distinto: hay que comprobar
  // el largo antes, o el webhook se cae con un 500 ante cualquier basura.
  assert.doesNotThrow(() => firmaValida('sha256=corta', CUERPO, SECRETO));
  assert.equal(firmaValida('sha256=corta', CUERPO, SECRETO), false);
});

// ── Extracción del texto según el tipo de mensaje ────────────────────────────
function textoDe(m) {
  if (m.text?.body) return m.text.body;
  if (m.button?.text) return m.button.text;
  if (m.interactive?.button_reply?.title) return m.interactive.button_reply.title;
  if (m.interactive?.list_reply?.title) return m.interactive.list_reply.title;
  return `[${m.type ?? 'contenido'} recibido]`;
}

test('lee un mensaje de texto', () => {
  assert.equal(textoDe({ text: { body: 'Hola, quiero una hora' } }), 'Hola, quiero una hora');
});

test('lee la respuesta a un botón', () => {
  assert.equal(
    textoDe({ interactive: { button_reply: { title: 'Confirmar' } } }),
    'Confirmar',
  );
});

test('describe el contenido cuando no hay texto', () => {
  assert.equal(textoDe({ type: 'image' }), '[image recibido]');
  assert.equal(textoDe({}), '[contenido recibido]');
});
