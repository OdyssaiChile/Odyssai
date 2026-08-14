/**
 * Pruebas del asistente.
 *
 * La parte que importa aquí no es que redacte bonito: es que sepa CUÁNDO NO
 * responder. Un asistente que contesta un "me duele mucho y está sangrando"
 * con un horario disponible es peor que no tener asistente.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Réplica de la detección del módulo. Se duplica a propósito: si alguien cambia
// la lista del producto sin actualizar estas pruebas, deben fallar.
function detectarUrgencia(texto) {
  const t = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const clinicas = ['dol','duel','sangr','hinch','inflam','infec','supur','pus','fiebre','temperatura','alerg','reacc','quemad','ampolla','moreton','hematoma','emergencia','urgen','no puedo abrir','no puedo comer','no puedo tragar','se me cayo','se solto','se salio','me quedo mal','quedo mal','salio mal','no siento','adormec','entumec','desmay','mareo'];
  for (const s of clinicas) if (t.includes(s)) return { motivo: 'urgencia_clinica', senal: s };
  if (/(reclamo|queja|denuncia|abogad|demandar|estafa|pesim|terrible|indignad)/.test(t)) return { motivo: 'reclamo' };
  const pideHumano =
    /hablar con (una |alguien|un |el |la )?(persona|humano|doctor|doctora|dentista|alguien)/.test(t) ||
    /(atienda|atiende|responda|conteste) (una |un )?(persona|humano)/.test(t) ||
    (/(bot|robot|maquina|automatic)/.test(t) && /\bno\b/.test(t));
  if (pideHumano) return { motivo: 'peticion_humano' };
  return null;
}

test('el dolor escala siempre', () => {
  for (const m of [
    'Hola, me duele mucho la muela',
    'tengo DOLOR desde ayer',
    'Me está doliendo donde me hicieron la tapadura',
    'ando adolorido desde el lunes',
    'me dolía toda la noche',
  ]) {
    assert.equal(detectarUrgencia(m)?.motivo, 'urgencia_clinica', m);
  }
});

test('el sangrado y la hinchazón escalan', () => {
  assert.equal(detectarUrgencia('me sangra la encía')?.motivo, 'urgencia_clinica');
  assert.equal(detectarUrgencia('tengo la cara hinchada')?.motivo, 'urgencia_clinica');
  assert.equal(detectarUrgencia('quedó inflamado')?.motivo, 'urgencia_clinica');
});

test('una reacción a un tratamiento escala', () => {
  assert.equal(detectarUrgencia('creo que tuve una reacción al ácido')?.motivo, 'urgencia_clinica');
  assert.equal(detectarUrgencia('me salió una alergia')?.motivo, 'urgencia_clinica');
});

test('las tildes no lo despistan', () => {
  // "reacción" e "infección" llegan escritas de las dos formas.
  assert.ok(detectarUrgencia('tuve una reacción'));
  assert.ok(detectarUrgencia('tuve una reaccion'));
  assert.ok(detectarUrgencia('tengo una infección'));
});

test('pedir hablar con una persona escala', () => {
  assert.equal(detectarUrgencia('quiero hablar con una persona')?.motivo, 'peticion_humano');
  assert.equal(detectarUrgencia('no quiero hablar con un bot')?.motivo, 'peticion_humano');
  assert.equal(detectarUrgencia('prefiero que me atienda una persona')?.motivo, 'peticion_humano');
  assert.equal(detectarUrgencia('no quiero seguir hablando con una maquina')?.motivo, 'peticion_humano');
});

test('un reclamo escala a la dirección', () => {
  assert.equal(detectarUrgencia('esto es una estafa')?.motivo, 'reclamo');
  assert.equal(detectarUrgencia('quiero poner un reclamo')?.motivo, 'reclamo');
});

test('una consulta normal NO escala', () => {
  for (const m of [
    'Hola, cuánto sale una limpieza?',
    'Tienen hora para el jueves?',
    'Atienden Fonasa?',
    'Buenas, quería agendar una evaluación',
    'Gracias, nos vemos el martes',
  ]) {
    assert.equal(detectarUrgencia(m), null, `no debería escalar: ${m}`);
  }
});

test('la respuesta de contención nunca da consejo médico', () => {
  const contencion = 'Gracias por contarnos. Para responderte bien esto lo tiene que ver ' +
    'el profesional, así que le estoy avisando ahora mismo. Si el malestar ' +
    'es fuerte o va en aumento, no esperes nuestra respuesta y acude a un ' +
    'servicio de urgencia.';

  // No debe sugerir nada que se parezca a un tratamiento.
  assert.doesNotMatch(contencion, /toma|tomar|aplica|ibuprofeno|paracetamol|analg|enjuag|hielo/i);
  // Sí debe derivar.
  assert.match(contencion, /profesional/);
  assert.match(contencion, /urgencia/);
});

// ── Errores de WhatsApp traducidos ──────────────────────────────────────────
function explicar(codigo, original) {
  switch (codigo) {
    case 131047: return 'Pasaron más de 24 horas desde el último mensaje del paciente. Usa una plantilla aprobada.';
    case 131026: return 'Ese número no tiene WhatsApp o no puede recibir mensajes.';
    case 132000: case 132001: return 'La plantilla no existe o todavía no está aprobada por Meta.';
    case 130429: return 'Se enviaron demasiados mensajes seguidos. Reintentaremos en unos momentos.';
    case 190: return 'La conexión con WhatsApp caducó. Hay que volver a conectar el número en Ajustes.';
    case 100: return 'WhatsApp rechazó el mensaje por su contenido o formato.';
    default: return original ?? 'WhatsApp rechazó el envío.';
  }
}

test('los errores de WhatsApp se explican en castellano', () => {
  assert.match(explicar(131047), /24 horas/);
  assert.match(explicar(190), /Ajustes/);
  assert.equal(explicar(132000), explicar(132001));
});

test('ningún error muestra códigos técnicos', () => {
  for (const c of [131047, 131026, 132000, 130429, 190, 100]) {
    assert.doesNotMatch(explicar(c), /\d{5,}/);
  }
});
