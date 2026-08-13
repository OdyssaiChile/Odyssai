import 'server-only';

import type { clienteServicio } from '@/lib/supabase/servicio';

/**
 * Generación de borradores de respuesta.
 *
 * Cuando llega un mensaje de un paciente, el asistente redacta una propuesta y
 * la deja lista. **Nunca la envía solo**: alguien de la clínica la lee, la
 * corrige si hace falta y decide.
 *
 * Tres reglas que no se negocian:
 *
 *   1. El asistente solo ofrece horas que existen de verdad. La disponibilidad
 *      sale de la misma consulta que usa el calendario del equipo, así que no
 *      puede inventar un horario ocupado.
 *   2. Nunca opina sobre salud. Ni un diagnóstico, ni un «eso suena a», ni un
 *      consejo clínico. Deriva al profesional.
 *   3. Cada borrador guarda con qué versión de instrucciones se escribió, para
 *      poder comparar después si un cambio mejoró o empeoró las respuestas.
 */

export const VERSION_PROMPT = 'v1';
export const MODELO = 'claude-sonnet-4-6';

type Supabase = ReturnType<typeof clienteServicio>;

export async function generarBorrador(
  supabase: Supabase,
  conversacionId: string,
  mensajeId: string,
): Promise<void> {
  const inicio = Date.now();

  const contexto = await reunirContexto(supabase, conversacionId);
  if (!contexto) return;

  const respuesta = await pedirRespuesta(contexto);
  if (!respuesta) return;

  await supabase.from('borradores').insert({
    org_id: contexto.orgId,
    conversacion_id: conversacionId,
    mensaje_origen_id: mensajeId,
    cuerpo: respuesta.texto,
    modelo: MODELO,
    version_prompt: VERSION_PROMPT,
    latencia_ms: Date.now() - inicio,
    tokens_entrada: respuesta.tokensEntrada,
    tokens_salida: respuesta.tokensSalida,
    estado: 'pendiente',
  });
}

// ── Contexto real de la clínica ──────────────────────────────────────────────

type Contexto = {
  orgId: string;
  clinica: string;
  vertical: string;
  comuna: string;
  paciente: string;
  etapa: string;
  ultimaVisita: string | null;
  proximaHora: string | null;
  prestaciones: { nombre: string; duracion: number; precio: number | null }[];
  horarios: string[];
  historial: { quien: string; texto: string }[];
};

async function reunirContexto(
  supabase: Supabase,
  conversacionId: string,
): Promise<Contexto | null> {
  const { data: conv } = await supabase
    .from('conversaciones')
    .select(`
      org_id, paciente_id,
      pacientes ( nombre, etapa, visto_at ),
      organizaciones ( nombre, vertical )
    `)
    .eq('id', conversacionId)
    .maybeSingle();

  if (!conv?.organizaciones || !conv.pacientes) return null;

  const [{ data: prestaciones }, { data: mensajes }, { data: sede }, { data: proxima }] =
    await Promise.all([
      supabase
        .from('prestaciones')
        .select('id, nombre, duracion_min, precio_clp, precio_visible')
        .eq('org_id', conv.org_id)
        .eq('activa', true)
        .order('orden')
        .limit(20),

      supabase
        .from('mensajes')
        .select('direccion, cuerpo, creado_at')
        .eq('conversacion_id', conversacionId)
        .order('creado_at', { ascending: false })
        .limit(10),

      supabase
        .from('sedes')
        .select('comuna')
        .eq('org_id', conv.org_id)
        .eq('es_principal', true)
        .maybeSingle(),

      supabase
        .from('citas')
        .select('inicio_at')
        .eq('paciente_id', conv.paciente_id)
        .in('estado', ['pendiente', 'confirmada'])
        .gte('inicio_at', new Date().toISOString())
        .order('inicio_at')
        .limit(1)
        .maybeSingle(),
    ]);

  // Horarios reales de la prestación más frecuente, para los próximos 7 días.
  // Es la misma función que alimenta el calendario del equipo: una sola fuente.
  const horarios = await horariosDisponibles(
    supabase,
    conv.org_id,
    prestaciones?.[0]?.id,
  );

  return {
    orgId: conv.org_id,
    clinica: conv.organizaciones.nombre,
    vertical: conv.organizaciones.vertical,
    comuna: sede?.comuna ?? 'Santiago',
    paciente: conv.pacientes.nombre,
    etapa: conv.pacientes.etapa,
    ultimaVisita: conv.pacientes.visto_at,
    proximaHora: proxima?.inicio_at ?? null,
    prestaciones: (prestaciones ?? []).map((p) => ({
      nombre: p.nombre,
      duracion: p.duracion_min,
      precio: p.precio_visible ? p.precio_clp : null,
    })),
    horarios,
    historial: (mensajes ?? [])
      .slice()
      .reverse()
      .map((m) => ({
        quien: m.direccion === 'entrante' ? 'Paciente' : 'Clínica',
        texto: m.cuerpo ?? '[archivo adjunto]',
      })),
  };
}

async function horariosDisponibles(
  supabase: Supabase,
  orgId: string,
  prestacionId?: string,
): Promise<string[]> {
  if (!prestacionId) return [];

  const hoy = new Date();
  const enUnaSemana = new Date(hoy.getTime() + 7 * 86400_000);

  const { data } = await supabase.rpc('horarios_disponibles_org', {
    p_org: orgId,
    p_prestacion_id: prestacionId,
    p_desde: hoy.toISOString().slice(0, 10),
    p_hasta: enUnaSemana.toISOString().slice(0, 10),
  });

  const formato = new Intl.DateTimeFormat('es-CL', {
    weekday: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Santiago',
  });

  // Se ofrecen pocas y bien elegidas: una lista de cincuenta horas no ayuda a
  // decidir, abruma.
  return (data ?? []).slice(0, 6).map((h) => formato.format(new Date(h.inicio)));
}

// ── La petición al modelo ────────────────────────────────────────────────────

function construirInstrucciones(c: Contexto): string {
  const prestaciones = c.prestaciones
    .map((p) =>
      p.precio != null
        ? `- ${p.nombre} · ${p.duracion} min · $${p.precio.toLocaleString('es-CL')}`
        : `- ${p.nombre} · ${p.duracion} min · precio a consultar`,
    )
    .join('\n');

  const horarios = c.horarios.length
    ? c.horarios.map((h) => `- ${h}`).join('\n')
    : '(sin horas libres en los próximos 7 días)';

  return `Eres quien responde los mensajes de ${c.clinica}, una clínica ${
    c.vertical === 'dental' ? 'dental' : 'estética'
  } en ${c.comuna}, Chile.

PRESTACIONES
${prestaciones || '(aún no hay prestaciones cargadas)'}

HORAS REALMENTE DISPONIBLES
${horarios}

PACIENTE
Nombre: ${c.paciente}
Situación: ${c.etapa}
Próxima hora agendada: ${
    c.proximaHora
      ? new Date(c.proximaHora).toLocaleString('es-CL', { timeZone: 'America/Santiago' })
      : 'ninguna'
  }

CÓMO RESPONDER
- Español de Chile, cercano y profesional. Trata de "tú".
- Sin emojis, salvo que el paciente los use primero.
- Máximo 300 caracteres. Es un WhatsApp, no un correo.
- Ofrece solo horas de la lista de arriba. Jamás inventes una.
- Si no sabes algo, dilo y ofrece consultarlo. No supongas.

LÍMITE ABSOLUTO
No des diagnósticos, no interpretes síntomas, no sugieras tratamientos ni
opines sobre dolores, lesiones o medicamentos. Si el mensaje va por ahí,
responde con calidez y ofrece una hora para que lo vea el profesional.

Responde únicamente con el texto del mensaje, sin comillas ni explicaciones.`;
}

async function pedirRespuesta(
  c: Contexto,
): Promise<{ texto: string; tokensEntrada?: number; tokensSalida?: number } | null> {
  const clave = process.env.ANTHROPIC_API_KEY;
  if (!clave) return null;

  const conversacion = c.historial
    .map((m) => `${m.quien}: ${m.texto}`)
    .join('\n');

  try {
    const respuesta = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': clave,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODELO,
        max_tokens: 300,
        system: construirInstrucciones(c),
        messages: [{ role: 'user', content: conversacion }],
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!respuesta.ok) return null;

    const datos = (await respuesta.json()) as {
      content?: { type?: string; text?: string }[];
      usage?: { input_tokens?: number; output_tokens?: number };
    };

    const texto = (datos.content ?? [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text ?? '')
      .join('')
      .trim();

    if (!texto) return null;

    return {
      texto,
      tokensEntrada: datos.usage?.input_tokens,
      tokensSalida: datos.usage?.output_tokens,
    };
  } catch {
    // Si el asistente no responde, la conversación sigue igual: el mensaje del
    // paciente ya está en la bandeja y alguien lo va a contestar a mano.
    return null;
  }
}
