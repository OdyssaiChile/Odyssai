'use server';

import { revalidatePath } from 'next/cache';
import { clienteServidor } from '@/lib/supabase/servidor';

/**
 * Perfil de la clínica y sus preguntas frecuentes.
 *
 * Es lo que el asistente lee antes de redactar. Una clínica con el perfil
 * vacío recibe respuestas correctas pero anónimas; con el perfil completo, el
 * asistente escribe como esa clínica y nombra a su equipo.
 */

type Resultado = { ok: true } | { ok: false; error: string };

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;

export async function guardarPerfil(datos: FormData): Promise<Resultado> {
  const orgId = String(datos.get('org_id') ?? '');
  if (!orgId) return { ok: false, error: 'Falta la clínica.' };

  const texto = (campo: string) => {
    const v = String(datos.get(campo) ?? '').trim();
    return v === '' ? null : v;
  };

  // El horario se guarda como objeto para poder mostrarlo ordenado y para que
  // el asistente lo lea sin tener que interpretar texto libre.
  const horario: Record<string, string> = {};
  for (const dia of DIAS) {
    const v = String(datos.get(`horario_${dia}`) ?? '').trim();
    if (v) horario[dia] = v;
  }

  const supabase = await clienteServidor();

  const descripcion = texto('descripcion');

  const { error } = await supabase
    .from('perfil_clinica')
    .update({
      descripcion,
      historia: texto('historia'),
      equipo: texto('equipo'),
      sitio_web: texto('sitio_web'),
      tono: texto('tono') ?? 'Cercano y profesional. Trato de tú.',
      telefono_urgencias: texto('telefono_urgencias'),
      horario_atencion: horario,
      // Se marca como completado cuando hay descripción suficiente para que el
      // asistente tenga de dónde agarrarse.
      completado_at: (descripcion?.length ?? 0) > 80 ? new Date().toISOString() : null,
    })
    .eq('org_id', orgId);

  if (error) return { ok: false, error: error.message };

  revalidatePath('/[clinica]/ajustes/perfil', 'page');
  return { ok: true };
}

export async function agregarPregunta(datos: FormData): Promise<Resultado> {
  const orgId = String(datos.get('org_id') ?? '');
  const pregunta = String(datos.get('pregunta') ?? '').trim();
  const respuesta = String(datos.get('respuesta') ?? '').trim();

  if (pregunta.length < 5) return { ok: false, error: 'La pregunta es demasiado corta.' };
  if (respuesta.length < 5) return { ok: false, error: 'La respuesta es demasiado corta.' };

  const supabase = await clienteServidor();

  const { count } = await supabase
    .from('preguntas_frecuentes')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', orgId);

  const { error } = await supabase
    .from('preguntas_frecuentes')
    .insert({ org_id: orgId, pregunta, respuesta, orden: count ?? 0 });

  if (error) return { ok: false, error: error.message };

  revalidatePath('/[clinica]/ajustes/perfil', 'page');
  return { ok: true };
}

export async function quitarPregunta(id: string): Promise<Resultado> {
  const supabase = await clienteServidor();
  const { error } = await supabase.from('preguntas_frecuentes').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };

  revalidatePath('/[clinica]/ajustes/perfil', 'page');
  return { ok: true };
}

/** Modo ausencia. Se crea la fila la primera vez que se guarda. */
export async function guardarAusencia(datos: FormData): Promise<Resultado> {
  const orgId = String(datos.get('org_id') ?? '');
  if (!orgId) return { ok: false, error: 'Falta la clínica.' };

  const hasta = String(datos.get('hasta_at') ?? '').trim();
  const desde = String(datos.get('desde_at') ?? '').trim();

  const supabase = await clienteServidor();

  const { error } = await supabase.from('modo_ausencia').upsert(
    {
      org_id: orgId,
      activo: datos.get('activo') === 'on',
      desde_at: desde ? new Date(desde).toISOString() : null,
      hasta_at: hasta ? new Date(hasta).toISOString() : null,
      mensaje_bienvenida: String(datos.get('mensaje_bienvenida') ?? '').trim() || null,
      puede_dar_precios: datos.get('puede_dar_precios') === 'on',
      puede_agendar: datos.get('puede_agendar') === 'on',
      puede_reagendar: datos.get('puede_reagendar') === 'on',
      avisar_a: String(datos.get('avisar_a') ?? '').trim() || null,
    },
    { onConflict: 'org_id' },
  );

  if (error) return { ok: false, error: error.message };

  revalidatePath('/[clinica]/ajustes/ausencia', 'page');
  revalidatePath('/[clinica]', 'page');
  return { ok: true };
}

/**
 * Marca una escalada como atendida.
 *
 * No borra nada: la escalada queda en el historial con quién la tomó y cuándo.
 * Ante una urgencia clínica, saber que alguien la vio —y quién— importa tanto
 * como haberla resuelto.
 */
export async function atenderEscalada(id: string): Promise<Resultado> {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase
    .from('escaladas')
    .update({ atendida_at: new Date().toISOString(), atendida_por: user?.id ?? null })
    .eq('id', id)
    .is('atendida_at', null);

  if (error) return { ok: false, error: error.message };

  revalidatePath('/[clinica]/actividad', 'page');
  revalidatePath('/[clinica]', 'page');
  return { ok: true };
}
