import { NextResponse, type NextRequest } from 'next/server';
import { clienteServidor } from '@/lib/supabase/servidor';
import { clienteServicio } from '@/lib/supabase/servicio';
import { enviarPlantilla, enviarTexto } from '@/lib/whatsapp/meta';
import { verificarPermiso } from '@/lib/dominio/limites';

/**
 * Enviar un mensaje.
 *
 * Este es el recorrido completo, y el orden importa:
 *
 *   1. ¿Quién es? Se comprueba la sesión.
 *   2. ¿Puede? La conversación se busca con la sesión de esa persona, así que
 *      si es de otra clínica sencillamente no aparece.
 *   3. ¿Se permite? Fuera de la ventana de 24 horas solo entran plantillas.
 *   4. Se guarda el mensaje como "en cola".
 *   5. Recién ahí se saca la llave de la caja fuerte y se llama a WhatsApp.
 *   6. Se anota el desenlace: enviado, o fallido con un motivo entendible.
 *
 * La llave solo se toca en el paso 5, cuando ya está todo comprobado.
 */

export const runtime = 'nodejs';

type Peticion = {
  conversacionId: string;
  cuerpo?: string;
  borradorId?: string;
  plantillaId?: string;
};

export async function POST(peticion: NextRequest) {
  const cuerpoPeticion = (await peticion.json().catch(() => null)) as Peticion | null;

  if (!cuerpoPeticion?.conversacionId) {
    return error('Falta indicar la conversación.', 400);
  }

  const { conversacionId, borradorId, plantillaId } = cuerpoPeticion;
  const texto = (cuerpoPeticion.cuerpo ?? '').trim();

  if (!plantillaId && !texto) return error('El mensaje está vacío.', 400);
  if (texto.length > 4096) return error('El mensaje es demasiado largo.', 400);

  // ── 1 y 2: quién es y qué puede ver ────────────────────────────────────────
  const supabase = await clienteServidor();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return error('Tu sesión expiró. Vuelve a entrar.', 401);

  const { data: conversacion } = await supabase
    .from('conversaciones')
    .select(`
      id, org_id, canal_id, ventana_expira_at,
      pacientes ( telefono ),
      canales ( phone_number_id, estado )
    `)
    .eq('id', conversacionId)
    .maybeSingle();

  // Si la conversación fuera de otra clínica, la seguridad por fila la habría
  // ocultado y llegaríamos aquí igual: no hace falta comprobar nada más.
  if (!conversacion) return error('No encontramos esa conversación.', 404);

  const destino = conversacion.pacientes?.telefono;
  const phoneNumberId = conversacion.canales?.phone_number_id;

  if (!destino) return error('El paciente no tiene un teléfono registrado.', 422);
  if (!phoneNumberId || conversacion.canales?.estado !== 'conectado') {
    return error('El WhatsApp de la clínica no está conectado. Revísalo en Ajustes.', 422);
  }

  // ── 3: la ventana de 24 horas de WhatsApp ──────────────────────────────────
  const ventanaCerrada =
    conversacion.ventana_expira_at != null &&
    new Date(conversacion.ventana_expira_at) < new Date();

  if (ventanaCerrada && !plantillaId) {
    return error(
      'Pasaron más de 24 horas desde el último mensaje del paciente. ' +
        'Solo puedes responder con una plantilla aprobada.',
      409,
    );
  }

  let plantilla: { nombre: string; idioma: string; cuerpo: string } | null = null;

  if (plantillaId) {
    const { data } = await supabase
      .from('plantillas')
      .select('nombre, idioma, cuerpo, estado_meta')
      .eq('id', plantillaId)
      .maybeSingle();

    if (!data) return error('No encontramos esa plantilla.', 404);
    if (data.estado_meta !== 'aprobada') {
      return error('Esa plantilla todavía no está aprobada por Meta.', 409);
    }
    plantilla = { nombre: data.nombre, idioma: data.idioma, cuerpo: data.cuerpo };
  }

  // ── 3b: ¿el plan lo permite? ──────────────────────────────────────────
  const permiso = await verificarPermiso(conversacion.org_id, 'conversaciones_ia');

  if (!permiso.permitido) {
    if (permiso.soloLectura) {
      return error(
        'La suscripción de la clínica venció. Puedes ver todo pero no enviar mensajes hasta regularizar el pago.',
        402,
      );
    }
    if (permiso.motivo === 'limite_alcanzado') {
      return error(
        `Se alcanzó el límite de ${permiso.limite} conversaciones con IA de este mes. Cambia de plan en Ajustes para ampliarlo.`,
        402,
      );
    }
    return error('Esta funcionalidad no está incluida en el plan contratado.', 402);
  }

  // ── 4: se guarda antes de enviar ───────────────────────────────────────────
  // Si el envío falla, el mensaje queda igual en el historial marcado como
  // fallido. Es preferible a perderlo y que nadie sepa que se intentó.
  const { data: mensaje, error: errorInsercion } = await supabase
    .from('mensajes')
    .insert({
      org_id: conversacion.org_id,
      conversacion_id: conversacionId,
      direccion: 'saliente',
      emisor: borradorId ? 'ia' : 'equipo',
      usuario_id: user.id,
      cuerpo: plantilla ? plantilla.cuerpo : texto,
      plantilla: plantilla?.nombre ?? null,
      estado: 'en_cola',
    })
    .select('id')
    .single();

  if (errorInsercion || !mensaje) {
    return error('No pudimos guardar el mensaje. Inténtalo de nuevo.', 500);
  }

  // ── 5: la llave sale de la caja fuerte solo aquí ───────────────────────────
  const servicio = clienteServicio();

  const { data: token } = await servicio.rpc('token_de_canal', {
    p_canal: conversacion.canal_id,
  });

  if (!token) {
    await marcarFallido(servicio, mensaje.id, 'sin_token', 'El número no tiene credenciales activas.');
    return error('El WhatsApp de la clínica perdió la conexión. Revísalo en Ajustes.', 422);
  }

  const resultado = plantilla
    ? await enviarPlantilla(phoneNumberId, token, destino, plantilla.nombre, plantilla.idioma)
    : await enviarTexto(phoneNumberId, token, destino, texto);

  // ── 6: se anota qué pasó ───────────────────────────────────────────────────
  if (!resultado.ok) {
    await marcarFallido(servicio, mensaje.id, resultado.codigo, resultado.mensaje);
    return error(resultado.mensaje, 502);
  }

  await servicio
    .from('mensajes')
    .update({
      estado: 'enviado',
      wa_id: resultado.waId,
      enviado_at: new Date().toISOString(),
    })
    .eq('id', mensaje.id);

  // El borrador guarda su desenlace: aceptado tal cual, o editado. Es lo que
  // permite saber después si el asistente está ayudando o estorbando.
  if (borradorId && !plantilla) {
    const { data: borrador } = await supabase
      .from('borradores')
      .select('cuerpo')
      .eq('id', borradorId)
      .maybeSingle();

    const sinCambios = borrador?.cuerpo.trim() === texto;

    await supabase
      .from('borradores')
      .update({
        estado: sinCambios ? 'aceptado' : 'editado',
        cuerpo_final: sinCambios ? null : texto,
        resuelto_por: user.id,
        resuelto_at: new Date().toISOString(),
      })
      .eq('id', borradorId);
  }

  // Se cuenta el consumo DESPUÉS de que el envío tuvo éxito: si falló, no se
  // cobra. La función es idempotente al mes: el contador se acumula.
  await servicio.rpc('registrar_consumo', {
    p_org: conversacion.org_id,
    p_clave: 'conversaciones_ia',
  });  // fallo de conteo no bloquea el envío

  return NextResponse.json({ ok: true, mensajeId: mensaje.id });
}

async function marcarFallido(
  servicio: ReturnType<typeof clienteServicio>,
  mensajeId: string,
  codigo: string,
  detalle: string,
) {
  await servicio
    .from('mensajes')
    .update({ estado: 'fallido', error_codigo: codigo, error_detalle: detalle })
    .eq('id', mensajeId);
}

function error(mensaje: string, estado: number) {
  return NextResponse.json({ ok: false, error: mensaje }, { status: estado });
}
