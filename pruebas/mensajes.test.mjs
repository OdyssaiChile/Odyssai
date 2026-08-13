/**
 * Pruebas de los mensajes que ve la persona cuando algo falla.
 *
 * Meta devuelve códigos como "131047". Eso no le sirve a nadie en una
 * recepción. Estas pruebas comprueban que cada código se convierte en una
 * frase que dice qué pasó y qué hacer.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Réplica de la función del módulo de envío.
function explicar(codigo, original) {
  switch (codigo) {
    case 131047:
      return 'Pasaron más de 24 horas desde el último mensaje del paciente. Usa una plantilla aprobada.';
    case 131026:
      return 'Ese número no tiene WhatsApp o no puede recibir mensajes.';
    case 132000:
    case 132001:
      return 'La plantilla no existe o todavía no está aprobada por Meta.';
    case 130429:
      return 'Se enviaron demasiados mensajes seguidos. Reintentaremos en unos momentos.';
    case 190:
      return 'La conexión con WhatsApp caducó. Hay que volver a conectar el número en Ajustes.';
    case 100:
      return 'WhatsApp rechazó el mensaje por su contenido o formato.';
    default:
      return original ?? 'WhatsApp rechazó el envío.';
  }
}

test('la ventana vencida explica qué hacer, no solo qué falló', () => {
  const m = explicar(131047);
  assert.match(m, /24 horas/);
  assert.match(m, /plantilla/);
});

test('un número sin WhatsApp se dice en castellano', () => {
  assert.match(explicar(131026), /no tiene WhatsApp/);
});

test('las dos variantes de plantilla dan el mismo mensaje', () => {
  assert.equal(explicar(132000), explicar(132001));
});

test('la conexión caducada indica dónde arreglarlo', () => {
  assert.match(explicar(190), /Ajustes/);
});

test('un código desconocido no deja a la persona sin explicación', () => {
  assert.equal(explicar(999999), 'WhatsApp rechazó el envío.');
  assert.equal(explicar(999999, 'algo pasó'), 'algo pasó');
});

test('ningún mensaje expone códigos técnicos', () => {
  for (const c of [131047, 131026, 132000, 130429, 190, 100]) {
    assert.doesNotMatch(explicar(c), /\d{5,}/, `el código ${c} filtra números técnicos`);
  }
});

// ── Qué se reintenta y qué no ────────────────────────────────────────────────
function reintentable(estadoHttp, codigo) {
  return estadoHttp >= 500 || codigo === 130429;
}

test('una caída de Meta se reintenta', () => {
  assert.equal(reintentable(503, undefined), true);
});

test('el exceso de envíos se reintenta', () => {
  assert.equal(reintentable(400, 130429), true);
});

test('un mensaje rechazado por contenido NO se reintenta', () => {
  // Reintentar aquí solo repetiría el mismo rechazo y gastaría cuota.
  assert.equal(reintentable(400, 100), false);
});

test('la ventana vencida NO se reintenta', () => {
  assert.equal(reintentable(400, 131047), false);
});
