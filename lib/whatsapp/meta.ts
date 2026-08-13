import 'server-only';

/**
 * Envío de mensajes hacia WhatsApp.
 *
 * Todo lo que sale de OdyssAI hacia un paciente pasa por aquí. Es el único
 * lugar del código que conoce el formato de la API de Meta; el resto de la
 * aplicación solo pide "manda este texto a esta persona".
 */

const VERSION_API = 'v21.0';

export type ResultadoEnvio =
  | { ok: true; waId: string }
  | { ok: false; codigo: string; mensaje: string; reintentable: boolean };

/** Un mensaje de texto normal. Solo válido dentro de la ventana de 24 horas. */
export async function enviarTexto(
  phoneNumberId: string,
  token: string,
  destino: string,
  texto: string,
): Promise<ResultadoEnvio> {
  return llamar(phoneNumberId, token, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: destino,
    type: 'text',
    text: { preview_url: false, body: texto },
  });
}

/**
 * Una plantilla aprobada por Meta.
 *
 * Es la única forma de retomar una conversación cuando pasaron más de 24 horas
 * desde el último mensaje del paciente.
 */
export async function enviarPlantilla(
  phoneNumberId: string,
  token: string,
  destino: string,
  nombre: string,
  idioma: string,
  variables: string[] = [],
): Promise<ResultadoEnvio> {
  return llamar(phoneNumberId, token, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: destino,
    type: 'template',
    template: {
      name: nombre,
      language: { code: idioma },
      ...(variables.length > 0 && {
        components: [
          {
            type: 'body',
            parameters: variables.map((v) => ({ type: 'text', text: v })),
          },
        ],
      }),
    },
  });
}

async function llamar(
  phoneNumberId: string,
  token: string,
  cuerpo: unknown,
): Promise<ResultadoEnvio> {
  let respuesta: Response;

  try {
    respuesta = await fetch(
      `https://graph.facebook.com/${VERSION_API}/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cuerpo),
        // Si Meta no responde en 15 segundos, mejor fallar y reintentar que
        // dejar a alguien mirando una rueda girando.
        signal: AbortSignal.timeout(15_000),
      },
    );
  } catch {
    return {
      ok: false,
      codigo: 'sin_conexion',
      mensaje: 'No pudimos comunicarnos con WhatsApp. Lo intentaremos de nuevo.',
      reintentable: true,
    };
  }

  const datos = (await respuesta.json().catch(() => ({}))) as MetaRespuesta;

  if (respuesta.ok && datos.messages?.[0]?.id) {
    return { ok: true, waId: datos.messages[0].id };
  }

  const error = datos.error;
  return {
    ok: false,
    codigo: String(error?.code ?? respuesta.status),
    mensaje: explicar(error?.code, error?.message),
    // 5xx y límites de frecuencia se reintentan; un rechazo de contenido no.
    reintentable: respuesta.status >= 500 || error?.code === 130429,
  };
}

/**
 * Traduce los códigos de Meta a algo que una recepcionista pueda entender y
 * accionar. Un "error 131047" no le sirve a nadie.
 */
function explicar(codigo?: number, original?: string): string {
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

type MetaRespuesta = {
  messages?: { id?: string }[];
  error?: { code?: number; message?: string };
};
