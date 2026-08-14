import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { clienteServicio } from '@/lib/supabase/servicio';
import { responderMensaje } from '@/lib/ia/asistente';
import type { Database, Enum } from '@/lib/supabase/tipos';

/**
 * Webhook de WhatsApp (Cloud API de Meta).
 *
 * Es la única puerta por la que entran mensajes de pacientes, y no hay sesión
 * de usuario detrás: quien llama es Meta. De ahí que use la clave de servicio,
 * y de ahí también que cada paso tenga que ser explícito sobre a qué clínica
 * pertenece lo que llega.
 *
 * Cuatro cosas que este endpoint hace y que son fáciles de omitir:
 *
 *   1. Verifica la firma. Sin esto, cualquiera que conozca la URL puede
 *      inyectar mensajes falsos en la bandeja de una clínica.
 *   2. Resuelve la clínica por `phone_number_id`, que es único por diseño.
 *      Nunca por el número escrito, y nunca con un valor por defecto: un
 *      mensaje que no se puede atribuir se descarta, no se adivina.
 *   3. Escribe con `on conflict do nothing` sobre `wa_id`. Meta reintenta;
 *      sin esto el mismo mensaje aparecería varias veces.
 *   4. Responde rápido. El trabajo lento (generar el borrador con IA) queda
 *      encolado, porque si Meta no recibe un 200 a tiempo, reintenta.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ── Verificación del webhook (Meta la llama una vez al configurarlo) ─────────
export async function GET(peticion: NextRequest) {
  const params = peticion.nextUrl.searchParams;

  if (
    params.get('hub.mode') === 'subscribe' &&
    params.get('hub.verify_token') === process.env.WHATSAPP_VERIFY_TOKEN
  ) {
    return new NextResponse(params.get('hub.challenge') ?? '', { status: 200 });
  }
  return new NextResponse('forbidden', { status: 403 });
}

// ── Mensajes entrantes ───────────────────────────────────────────────────────
export async function POST(peticion: NextRequest) {
  const crudo = await peticion.text();

  if (!firmaValida(peticion.headers.get('x-hub-signature-256'), crudo)) {
    return new NextResponse('forbidden', { status: 403 });
  }

  let carga: MetaWebhook;
  try {
    carga = JSON.parse(crudo);
  } catch {
    return new NextResponse('ok', { status: 200 }); // no reintentar algo ilegible
  }

  // Se responde a Meta cuanto antes; el procesamiento sigue en segundo plano.
  procesar(carga).catch((e) => console.error('[wa-webhook]', e));

  return new NextResponse('ok', { status: 200 });
}

// ─────────────────────────────────────────────────────────────────────────────

function firmaValida(cabecera: string | null, cuerpo: string): boolean {
  const secreto = process.env.WHATSAPP_APP_SECRET;
  if (!secreto || !cabecera) return false;

  const esperada =
    'sha256=' + createHmac('sha256', secreto).update(cuerpo, 'utf8').digest('hex');

  const a = Buffer.from(cabecera);
  const b = Buffer.from(esperada);
  // La comparación es de tiempo constante para no filtrar la firma byte a byte.
  return a.length === b.length && timingSafeEqual(a, b);
}

async function procesar(carga: MetaWebhook) {
  const supabase = clienteServicio();

  for (const entrada of carga.entry ?? []) {
    for (const cambio of entrada.changes ?? []) {
      const valor = cambio.value;
      const phoneNumberId = valor?.metadata?.phone_number_id;
      if (!phoneNumberId) continue;

      // Un phone_number_id pertenece a una sola clínica. Si no está registrado,
      // el mensaje no se atribuye a nadie: se descarta y se deja constancia.
      const { data: canal } = await supabase
        .from('canales')
        .select('id, org_id')
        .eq('phone_number_id', phoneNumberId)
        .maybeSingle();

      if (!canal) {
        console.warn('[wa-webhook] número no registrado:', phoneNumberId);
        continue;
      }

      await registrarEstados(supabase, valor.statuses);

      for (const mensaje of valor.messages ?? []) {
        await registrarEntrante(supabase, canal, valor, mensaje);
      }
    }
  }
}

type Supabase = ReturnType<typeof clienteServicio>;

/** Acuses de entrega y lectura que envía Meta sobre mensajes ya enviados. */
async function registrarEstados(supabase: Supabase, estados?: MetaEstado[]) {
  for (const e of estados ?? []) {
    const cuando = new Date(Number(e.timestamp) * 1000).toISOString();

    // Tipado contra la tabla real: si mañana cambia una columna, esto deja de
    // compilar en vez de fallar en silencio contra la base.
    const campos: Database['public']['Tables']['mensajes']['Update'] = {
      estado: traducirEstado(e.status),
    };

    if (e.status === 'delivered') campos.entregado_at = cuando;
    if (e.status === 'read') campos.leido_at = cuando;
    if (e.status === 'failed') campos.error_detalle = e.errors?.[0]?.title ?? 'desconocido';

    await supabase.from('mensajes').update(campos).eq('wa_id', e.id);
  }
}

function traducirEstado(estado: string): Enum<'estado_mensaje'> {
  switch (estado) {
    case 'sent': return 'enviado';
    case 'delivered': return 'entregado';
    case 'read': return 'leido';
    case 'failed': return 'fallido';
    default: return 'enviado';
  }
}

async function registrarEntrante(
  supabase: Supabase,
  canal: { id: string; org_id: string },
  valor: MetaValor,
  mensaje: MetaMensaje,
) {
  const telefono = mensaje.from;
  const nombrePerfil = valor.contacts?.[0]?.profile?.name;

  // El paciente se identifica por su teléfono dentro de esta clínica. El
  // nombre del perfil de WhatsApp es un dato que controla quien escribe: sirve
  // como valor inicial, pero nunca pisa lo que la clínica haya escrito.
  const { data: existente } = await supabase
    .from('pacientes')
    .select('id')
    .eq('org_id', canal.org_id)
    .eq('telefono', telefono)
    .maybeSingle();

  let pacienteId = existente?.id;

  if (!pacienteId) {
    const { data: nuevo } = await supabase
      .from('pacientes')
      .insert({
        org_id: canal.org_id,
        nombre: (nombrePerfil ?? 'Sin nombre').slice(0, 80),
        telefono_crudo: telefono,
        origen: 'whatsapp',
        etapa: 'contacto',
      })
      .select('id')
      .single();

    pacienteId = nuevo?.id;
  }

  if (!pacienteId) return;

  const { data: conversacion } = await supabase
    .from('conversaciones')
    .upsert(
      { org_id: canal.org_id, canal_id: canal.id, paciente_id: pacienteId },
      { onConflict: 'canal_id,paciente_id', ignoreDuplicates: false },
    )
    .select('id')
    .single();

  if (!conversacion) return;

  // Idempotencia: si Meta reintenta, esta inserción no hace nada y `data`
  // vuelve vacío. Eso es justamente lo que evita que el asistente redacte dos
  // borradores para el mismo mensaje.
  const { data: guardados } = await supabase
    .from('mensajes')
    .upsert(
      {
        org_id: canal.org_id,
        conversacion_id: conversacion.id,
        direccion: 'entrante',
        emisor: 'paciente',
        cuerpo: textoDe(mensaje),
        media_url: mensaje.image?.id ? `wa-media:${mensaje.image.id}` : null,
        media_tipo: mensaje.type !== 'text' ? mensaje.type : null,
        wa_id: mensaje.id,
        estado: 'entregado',
      },
      { onConflict: 'wa_id', ignoreDuplicates: true },
    )
    .select('id');

  await supabase
    .from('pacientes')
    .update({ visto_at: new Date().toISOString() })
    .eq('id', pacienteId);

  const nuevo = guardados?.[0];
  if (!nuevo) return; // era un reintento de Meta: ya estaba todo hecho

  // El asistente redacta una propuesta y la deja lista. No la envía: alguien
  // de la clínica la lee y decide. Si falla, el mensaje igual está en la
  // bandeja esperando respuesta a mano.
  await responderMensaje(supabase, conversacion.id, nuevo.id).catch((e) =>
    console.error('[asistente]', e),
  );
}

function textoDe(m: MetaMensaje): string {
  if (m.text?.body) return m.text.body;
  if (m.button?.text) return m.button.text;
  if (m.interactive?.button_reply?.title) return m.interactive.button_reply.title;
  if (m.interactive?.list_reply?.title) return m.interactive.list_reply.title;
  return `[${m.type ?? 'contenido'} recibido]`;
}

// ── Forma del webhook de Meta, acotada a lo que se usa ───────────────────────
type MetaWebhook = { entry?: { changes?: { value: MetaValor }[] }[] };

type MetaValor = {
  metadata?: { phone_number_id?: string; display_phone_number?: string };
  contacts?: { profile?: { name?: string }; wa_id?: string }[];
  messages?: MetaMensaje[];
  statuses?: MetaEstado[];
};

type MetaMensaje = {
  id: string;
  from: string;
  type?: string;
  text?: { body?: string };
  image?: { id?: string };
  button?: { text?: string };
  interactive?: {
    button_reply?: { title?: string };
    list_reply?: { title?: string };
  };
};

type MetaEstado = {
  id: string;
  status: string;
  timestamp: string;
  errors?: { title?: string }[];
};
