'use server';

import { revalidatePath } from 'next/cache';
import { clienteServidor } from '@/lib/supabase/servidor';

/**
 * Gestión de prestaciones y profesionales.
 *
 * Estas dos entidades son las que desbloquean toda la agenda: sin al menos una
 * prestación y un profesional, no hay huecos que ofrecer ni horas que reservar.
 */

type Resultado = { ok: true } | { ok: false; error: string };

// ── Prestaciones ─────────────────────────────────────────────────────────────

export async function guardarPrestacion(datos: FormData): Promise<Resultado> {
  const orgId = String(datos.get('org_id') ?? '');
  const id = String(datos.get('id') ?? '');
  const nombre = String(datos.get('nombre') ?? '').trim();
  const duracion = Number(datos.get('duracion') ?? 30);
  const buffer = Number(datos.get('buffer') ?? 15);
  const precio = Number(datos.get('precio') ?? 0);
  const precioVisible = datos.get('precio_visible') === 'on';
  const color = String(datos.get('color') ?? '#0077FF');

  if (!orgId) return { ok: false, error: 'Falta la clínica.' };
  if (nombre.length < 2) return { ok: false, error: 'El nombre es demasiado corto.' };
  if (duracion < 5 || duracion > 480) return { ok: false, error: 'La duración debe estar entre 5 y 480 minutos.' };

  const supabase = await clienteServidor();

  const fila = {
    org_id: orgId,
    nombre,
    duracion_min: Math.round(duracion),
    buffer_min: Math.round(Math.max(0, buffer)),
    precio_clp: Math.round(Math.max(0, precio)),
    precio_visible: precioVisible,
    color,
    activa: true,
  };

  const { error } = id
    ? await supabase.from('prestaciones').update(fila).eq('id', id)
    : await supabase.from('prestaciones').insert(fila);

  if (error) return { ok: false, error: error.message };

  revalidatePath('/[clinica]/ajustes/prestaciones', 'page');
  revalidatePath('/[clinica]/agenda', 'page');
  return { ok: true };
}

export async function desactivarPrestacion(id: string): Promise<Resultado> {
  const supabase = await clienteServidor();
  const { error } = await supabase
    .from('prestaciones')
    .update({ activa: false, eliminado_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return { ok: false, error: error.message };
  revalidatePath('/[clinica]/ajustes/prestaciones', 'page');
  return { ok: true };
}

// ── Profesionales ────────────────────────────────────────────────────────────

export async function guardarProfesional(datos: FormData): Promise<Resultado> {
  const orgId = String(datos.get('org_id') ?? '');
  const nombre = String(datos.get('nombre') ?? '').trim();
  const tratamiento = String(datos.get('tratamiento') ?? '').trim() || null;
  const color = String(datos.get('color') ?? '#0077FF');
  const prestacionIds = datos.getAll('prestaciones').map(String).filter(Boolean);

  if (!orgId) return { ok: false, error: 'Falta la clínica.' };
  if (nombre.length < 2) return { ok: false, error: 'El nombre es demasiado corto.' };

  const supabase = await clienteServidor();

  const { data: profesional, error } = await supabase
    .from('profesionales')
    .insert({ org_id: orgId, nombre, tratamiento, color, activo: true })
    .select('id')
    .single();

  if (error || !profesional) return { ok: false, error: error?.message ?? 'No pudimos guardar.' };

  // Asignar las prestaciones que atiende
  if (prestacionIds.length > 0) {
    await supabase.from('profesionales_prestaciones').insert(
      prestacionIds.map((pid) => ({
        org_id: orgId,
        profesional_id: profesional.id,
        prestacion_id: pid,
      })),
    );
  }

  revalidatePath('/[clinica]/ajustes/equipo-clinico', 'page');
  revalidatePath('/[clinica]/agenda', 'page');
  return { ok: true };
}

// ── Horarios ─────────────────────────────────────────────────────────────────

export async function guardarHorario(datos: {
  orgId: string;
  profesionalId: string;
  reglas: { dia: number; inicio: string; fin: string }[];
}): Promise<Resultado> {
  const supabase = await clienteServidor();

  // Se reemplazan todas las reglas de una vez: es más simple que comparar y
  // parchear, y el número es pequeño (máx 7 filas por profesional).
  const { error: borrar } = await supabase
    .from('reglas_disponibilidad')
    .delete()
    .eq('org_id', datos.orgId)
    .eq('profesional_id', datos.profesionalId);

  if (borrar) return { ok: false, error: borrar.message };

  if (datos.reglas.length > 0) {
    const { error: insertar } = await supabase
      .from('reglas_disponibilidad')
      .insert(
        datos.reglas.map((r) => ({
          org_id: datos.orgId,
          profesional_id: datos.profesionalId,
          dia_semana: r.dia,
          hora_inicio: r.inicio,
          hora_fin: r.fin,
        })),
      );

    if (insertar) return { ok: false, error: insertar.message };
  }

  revalidatePath('/[clinica]/ajustes/equipo-clinico', 'page');
  revalidatePath('/[clinica]/agenda', 'page');
  return { ok: true };
}
