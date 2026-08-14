import 'server-only';

import type { clienteServicio } from '@/lib/supabase/servicio';

/**
 * El asistente de OdyssAI.
 *
 * Redacta una propuesta de respuesta cuando llega un mensaje. Trabaja con el
 * contexto real de la clínica —quién es, cómo habla, qué atiende, qué responde
 * siempre, y las horas que de verdad están libres— y deja el borrador listo
 * para que alguien lo lea y decida.
 *
 * Hay dos cosas que no dependen de la configuración de la clínica:
 *
 *   1. **Nunca opina sobre salud.** Ni diagnostica, ni interpreta un síntoma,
 *      ni sugiere un tratamiento, ni dice si algo es normal. Esté o no el modo
 *      ausencia activo, esté o no marcado algún permiso.
 *
 *   2. **Ante una señal de urgencia, no responde: escala.** Dolor intenso,
 *      sangrado, hinchazón, una reacción a un tratamiento o una petición
 *      explícita de hablar con una persona. En esos casos deja constancia y
 *      avisa al equipo. El sistema anterior tenía esto como un interruptor que
 *      se podía apagar; en salud eso no se ofrece.
 */

export const VERSION_PROMPT = 'v2';
export const MODELO = 'claude-sonnet-4-6';

type Supabase = ReturnType<typeof clienteServicio>;

export async function responderMensaje(
  supabase: Supabase,
  conversacionId: string,
  mensajeId: string,
): Promise<void> {
  const inicio = Date.now();

  const conversacion = await cargarConversacion(supabase, conversacionId);
  if (!conversacion) return;

  const { orgId, historial, ultimoTexto } = conversacion;

  // ── Antes de redactar nada: ¿esto lo tiene que ver una persona? ───────────
  const urgencia = detectarUrgencia(ultimoTexto);

  if (urgencia) {
    await supabase.from('escaladas').insert({
      org_id: orgId,
      conversacion_id: conversacionId,
      mensaje_id: mensajeId,
      motivo: urgencia.motivo,
      detalle: urgencia.detalle,
    });

    // Se deja un borrador de contención, no una respuesta. Quien atiende decide
    // si lo envía tal cual o escribe algo mejor, pero nunca se envía solo.
    await supabase.from('borradores').insert({
      org_id: orgId,
      conversacion_id: conversacionId,
      mensaje_origen_id: mensajeId,
      cuerpo: respuestaDeContencion(urgencia.motivo),
      modelo: 'reglas',
      version_prompt: VERSION_PROMPT,
      estado: 'pendiente',
    });

    return;
  }

  const { data: contexto } = await supabase.rpc('contexto_asistente', {
    p_org: orgId,
  });

  if (!contexto) return;

  const horarios = await horasLibres(supabase, orgId, contexto);

  const respuesta = await pedirRespuesta({
    contexto: contexto as Contexto,
    horarios,
    historial,
  });

  if (!respuesta) return;

  await supabase.from('borradores').insert({
    org_id: orgId,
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

// ── Detección de urgencia ────────────────────────────────────────────────────

type Urgencia = { motivo: 'urgencia_clinica' | 'reclamo' | 'peticion_humano'; detalle: string };

/**
 * Reglas, no modelo.
 *
 * Se usa una lista explícita a propósito: cuando el criterio es "esto lo tiene
 * que ver una persona", conviene que sea auditable y que falle hacia el lado
 * seguro. Un modelo podría decidir que un dolor "no suena grave"; una lista no
 * improvisa.
 *
 * Prefiere escalar de más. Una escalada innecesaria cuesta treinta segundos de
 * alguien; una omitida puede costar mucho más.
 */
function detectarUrgencia(texto: string): Urgencia | null {
  const t = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Raíces, no palabras completas. Con la lista anterior "me duele" escalaba
  // pero "me está doliendo" no, que es exactamente igual de urgente. Buscar
  // "dol" cubre dolor, duele, doliendo, dolía y adolorido de una vez.
  const clinicas = [
    'dol',        // dolor, doliendo, dolía, adolorido
    'duel',       // duele, duelen — la conjugación cambia la raíz
    'sangr',      // sangra, sangrado, sangrando
    'hinch',      // hinchado, hinchazón
    'inflam',     // inflamado, inflamación
    'infec',      // infección, infectado
    'supur', 'pus',
    'fiebre', 'temperatura',
    'alerg',      // alergia, alérgico
    'reacc',      // reacción, reaccionó
    'quemad', 'ampolla', 'moreton', 'hematoma',
    'emergencia', 'urgen',
    'no puedo abrir', 'no puedo comer', 'no puedo tragar',
    'se me cayo', 'se solto', 'se salio',
    'me quedo mal', 'quedo mal', 'salio mal',
    'no siento', 'adormec', 'entumec',
    'desmay', 'mareo',
  ];

  for (const senal of clinicas) {
    if (t.includes(senal)) {
      return {
        motivo: 'urgencia_clinica',
        detalle: `El mensaje contiene "${senal}". Requiere criterio clínico.`,
      };
    }
  }

  if (/(reclamo|queja|denuncia|abogad|demandar|estafa|pesim|terrible|indignad)/.test(t)) {
    return { motivo: 'reclamo', detalle: 'El mensaje expresa un reclamo.' };
  }

  // Dos formas de pedir una persona: nombrarla, o rechazar la máquina. El
  // rechazo se escribe suelto ("no quiero seguir hablando con un bot"), así
  // que no sirve exigir que "no" y "bot" estén pegados.
  const pideHumano =
    /hablar con (una |alguien|un |el |la )?(persona|humano|doctor|doctora|dentista|alguien)/.test(t) ||
    /(atienda|atiende|responda|conteste) (una |un )?(persona|humano)/.test(t) ||
    (/(bot|robot|maquina|automatic)/.test(t) && /\bno\b/.test(t));

  if (pideHumano) {
    return { motivo: 'peticion_humano', detalle: 'Pide hablar con una persona.' };
  }

  return null;
}

function respuestaDeContencion(motivo: Urgencia['motivo']): string {
  switch (motivo) {
    case 'urgencia_clinica':
      return 'Gracias por contarnos. Para responderte bien esto lo tiene que ver ' +
        'el profesional, así que le estoy avisando ahora mismo. Si el malestar ' +
        'es fuerte o va en aumento, no esperes nuestra respuesta y acude a un ' +
        'servicio de urgencia.';
    case 'reclamo':
      return 'Lamento que hayas tenido esta experiencia. Le estoy pasando tu ' +
        'mensaje a la dirección de la clínica para que te responda directamente.';
    case 'peticion_humano':
      return 'Por supuesto. Le aviso al equipo para que te escriba una persona.';
  }
}

// ── Contexto ─────────────────────────────────────────────────────────────────

type Contexto = {
  clinica: { nombre: string; vertical: string; comuna: string | null };
  perfil: {
    descripcion: string | null;
    historia: string | null;
    equipo: string | null;
    tono: string;
    horario_atencion: Record<string, string>;
    telefono_urgencias: string | null;
  } | null;
  prestaciones: {
    nombre: string;
    duracion_min: number;
    precio_clp: number | null;
    descripcion: string | null;
    contraindicaciones: string | null;
    requiere_evaluacion: boolean;
  }[];
  preguntas: { pregunta: string; respuesta: string }[];
  ausencia: {
    activo: boolean;
    hasta?: string;
    bienvenida?: string;
    puede_dar_precios?: boolean;
    puede_agendar?: boolean;
  };
};

async function cargarConversacion(supabase: Supabase, conversacionId: string) {
  const { data: conv } = await supabase
    .from('conversaciones')
    .select('org_id, paciente_id, pacientes ( nombre, etapa )')
    .eq('id', conversacionId)
    .maybeSingle();

  if (!conv) return null;

  const { data: mensajes } = await supabase
    .from('mensajes')
    .select('direccion, cuerpo, creado_at')
    .eq('conversacion_id', conversacionId)
    .order('creado_at', { ascending: false })
    .limit(12);

  const orden = (mensajes ?? []).slice().reverse();
  const ultimoEntrante = orden.filter((m) => m.direccion === 'entrante').at(-1);

  return {
    orgId: conv.org_id,
    paciente: conv.pacientes?.nombre ?? '',
    ultimoTexto: ultimoEntrante?.cuerpo ?? '',
    historial: orden
      .map((m) => `${m.direccion === 'entrante' ? 'Paciente' : 'Clínica'}: ${m.cuerpo ?? '[archivo]'}`)
      .join('\n'),
  };
}

async function horasLibres(
  supabase: Supabase,
  orgId: string,
  contexto: unknown,
): Promise<string[]> {
  const ctx = contexto as Contexto;
  if (ctx.prestaciones.length === 0) return [];

  const { data: prestacion } = await supabase
    .from('prestaciones')
    .select('id')
    .eq('org_id', orgId)
    .eq('activa', true)
    .order('orden')
    .limit(1)
    .maybeSingle();

  if (!prestacion) return [];

  const hoy = new Date();
  const { data } = await supabase.rpc('horarios_disponibles_org', {
    p_org: orgId,
    p_prestacion_id: prestacion.id,
    p_desde: hoy.toISOString().slice(0, 10),
    p_hasta: new Date(hoy.getTime() + 7 * 86400_000).toISOString().slice(0, 10),
  });

  const formato = new Intl.DateTimeFormat('es-CL', {
    weekday: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Santiago',
  });

  return (data ?? []).slice(0, 6).map((h) => formato.format(new Date(h.inicio)));
}

// ── Instrucciones ────────────────────────────────────────────────────────────

function construirInstrucciones(c: Contexto, horarios: string[]): string {
  const p = c.perfil;

  const prestaciones = c.prestaciones
    .map((s) => {
      const precio =
        s.precio_clp != null && (!c.ausencia.activo || c.ausencia.puede_dar_precios)
          ? `$${s.precio_clp.toLocaleString('es-CL')}`
          : 'precio a consultar';

      return [
        `- ${s.nombre} · ${s.duracion_min} min · ${precio}`,
        s.descripcion && `  ${s.descripcion}`,
        s.requiere_evaluacion && '  Requiere evaluación previa.',
        s.contraindicaciones && `  Contraindicaciones: ${s.contraindicaciones}`,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const faq = c.preguntas
    .map((f) => `P: ${f.pregunta}\nR: ${f.respuesta}`)
    .join('\n\n');

  const puedeAgendar = !c.ausencia.activo || c.ausencia.puede_agendar;

  return `Respondes los mensajes de ${c.clinica.nombre}, una clínica ${
    c.clinica.vertical === 'dental' ? 'dental' : 'estética'
  }${c.clinica.comuna ? ` en ${c.clinica.comuna}` : ''}, Chile.

${p?.descripcion ? `SOBRE LA CLÍNICA\n${p.descripcion}\n` : ''}${
    p?.historia ? `${p.historia}\n` : ''
  }${p?.equipo ? `\nEQUIPO\n${p.equipo}\n` : ''}
PRESTACIONES
${prestaciones || '(sin prestaciones cargadas)'}

${faq ? `RESPUESTAS ESTABLECIDAS POR LA CLÍNICA\nUsa estas tal cual cuando apliquen.\n\n${faq}\n` : ''}
${
  puedeAgendar
    ? `HORAS REALMENTE DISPONIBLES\n${
        horarios.length ? horarios.map((h) => `- ${h}`).join('\n') : '(sin horas libres esta semana)'
      }`
    : 'NO OFREZCAS HORAS. Di que el equipo confirmará la disponibilidad.'
}

CÓMO ESCRIBIR
${p?.tono ?? 'Cercano y profesional. Trato de tú.'}
Español de Chile. Máximo 320 caracteres: es un WhatsApp, no un correo.
Sin emojis, salvo que la persona los use primero.
${puedeAgendar ? 'Ofrece solo horas de la lista. Jamás inventes una.' : ''}
Si no sabes algo, dilo y ofrece consultarlo. No supongas.
${
  c.ausencia.activo
    ? `\nLA CLÍNICA ESTÁ CERRADA${
        c.ausencia.hasta
          ? ` hasta el ${new Date(c.ausencia.hasta).toLocaleDateString('es-CL')}`
          : ''
      }. Menciónalo con naturalidad.`
    : ''
}

LÍMITE ABSOLUTO
No des diagnósticos. No interpretes síntomas. No sugieras tratamientos. No
opines sobre dolores, lesiones, medicamentos ni sobre si algo es normal.
Si la consulta va por ahí, responde con calidez y ofrece que lo vea el
profesional. Menciona las contraindicaciones cuando existan.

Responde únicamente con el texto del mensaje, sin comillas ni explicaciones.`;
}

async function pedirRespuesta(datos: {
  contexto: Contexto;
  horarios: string[];
  historial: string;
}): Promise<{ texto: string; tokensEntrada?: number; tokensSalida?: number } | null> {
  const clave = process.env.ANTHROPIC_API_KEY;
  if (!clave) return null;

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
        max_tokens: 350,
        system: construirInstrucciones(datos.contexto, datos.horarios),
        messages: [{ role: 'user', content: datos.historial }],
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!respuesta.ok) return null;

    const cuerpo = (await respuesta.json()) as {
      content?: { type?: string; text?: string }[];
      usage?: { input_tokens?: number; output_tokens?: number };
    };

    const texto = (cuerpo.content ?? [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text ?? '')
      .join('')
      .trim();

    if (!texto) return null;

    return {
      texto,
      tokensEntrada: cuerpo.usage?.input_tokens,
      tokensSalida: cuerpo.usage?.output_tokens,
    };
  } catch {
    // Si el asistente no responde, el mensaje sigue en la bandeja esperando a
    // una persona. Nunca queda sin atender por un fallo nuestro.
    return null;
  }
}
