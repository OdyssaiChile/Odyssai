'use server';

import { revalidatePath } from 'next/cache';
import { clienteServidor } from '@/lib/supabase/servidor';

/**
 * Reservar horas.
 *
 * La comprobación de que el hueco sigue libre la hace la base de datos, no
 * esta capa: entre que alguien ve una hora en pantalla y aprieta reservar
 * pueden pasar minutos, y otra persona puede haberla tomado.
 */

export type ResultadoReserva =
  | { ok: true }
  | { ok: false; motivo: 'ocupada'; alternativas: string[] }
  | { ok: false; motivo: 'error'; error: string };

export async function reservarHora(datos: {
  orgId: string;
  pacienteId: string;
  prestacionId: string;
  profesionalId: string;
  sedeId: string;
  inicio: string;
  notas?: string;
}): Promise<ResultadoReserva> {
  const supabase = await clienteServidor();

  const { data, error } = await supabase.rpc('reservar_hora', {
    p_org: datos.orgId,
    p_paciente_id: datos.pacienteId,
    p_prestacion_id: datos.prestacionId,
    p_profesional_id: datos.profesionalId,
    p_sede_id: datos.sedeId,
    p_inicio: datos.inicio,
    p_notas: datos.notas,
  });

  if (error) return { ok: false, motivo: 'error', error: error.message };

  const respuesta = data as {
    ok: boolean;
    motivo?: string;
    alternativas?: string[];
  } | null;

  if (respuesta?.ok) {
    revalidatePath('/[clinica]/agenda', 'page');
    return { ok: true };
  }

  if (respuesta?.motivo === 'hora_ocupada') {
    return { ok: false, motivo: 'ocupada', alternativas: respuesta.alternativas ?? [] };
  }

  return { ok: false, motivo: 'error', error: respuesta?.motivo ?? 'desconocido' };
}

/** Horas libres para una prestación, en los próximos días. */
export async function horasLibres(
  orgId: string,
  prestacionId: string,
  profesionalId: string | null,
  dias = 14,
) {
  const supabase = await clienteServidor();

  const hoy = new Date();
  const hasta = new Date(hoy.getTime() + dias * 86400_000);

  const { data } = await supabase.rpc('horarios_disponibles', {
    p_org: orgId,
    p_prestacion_id: prestacionId,
    p_desde: hoy.toISOString().slice(0, 10),
    p_hasta: hasta.toISOString().slice(0, 10),
    p_profesional_id: profesionalId ?? undefined,
  });

  return data ?? [];
}

/** Crea una ficha mínima para alguien que llega por teléfono o presencialmente. */
export async function crearPaciente(datos: {
  orgId: string;
  nombre: string;
  apellido?: string;
  telefono: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const nombre = datos.nombre.trim();
  const telefono = datos.telefono.trim();

  if (nombre.length < 2) return { ok: false, error: 'Falta el nombre.' };
  if (telefono.replace(/\D/g, '').length < 8) {
    return { ok: false, error: 'El teléfono no parece válido.' };
  }

  const supabase = await clienteServidor();

  const { data, error } = await supabase
    .from('pacientes')
    .insert({
      org_id: datos.orgId,
      nombre,
      apellido: datos.apellido?.trim() || null,
      telefono_crudo: telefono,
      origen: 'telefono',
      etapa: 'contacto',
    })
    .select('id')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error:
        error?.code === '23505'
          ? 'Ya existe un paciente con ese teléfono.'
          : 'No pudimos crear la ficha.',
    };
  }

  return { ok: true, id: data.id };
}

/** Buscador de pacientes, usado por la reserva y por el listado. */
export async function buscarPacientes(texto: string) {
  const supabase = await clienteServidor();
  const { data } = await supabase.rpc('buscar_pacientes', {
    p_texto: texto,
    p_limite: 8,
  });
  return data ?? [];
}

/** Agrega una nota a la ficha de un paciente. */
export async function agregarNota(datos: {
  orgId: string;
  pacienteId: string;
  cuerpo: string;
  tipo: 'general' | 'clinica';
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const cuerpo = datos.cuerpo.trim();
  if (cuerpo.length < 2) return { ok: false, error: 'La nota está vacía.' };

  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase.from('notas').insert({
    org_id: datos.orgId,
    paciente_id: datos.pacienteId,
    autor_id: user?.id ?? null,
    tipo: datos.tipo,
    cuerpo,
  });

  if (error) return { ok: false, error: 'No pudimos guardar la nota.' };

  revalidatePath('/[clinica]/pacientes/[id]', 'page');
  return { ok: true };
}
