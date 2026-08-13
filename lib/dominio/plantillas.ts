'use server';

import { revalidatePath } from 'next/cache';
import { clienteServidor } from '@/lib/supabase/servidor';

/**
 * Crear una plantilla de WhatsApp.
 *
 * Meta impone el formato del nombre y revisa cada texto antes de habilitarlo.
 * Se valida aquí para que el rechazo llegue de inmediato y no días después.
 */

export type Resultado = { ok: true } | { ok: false; error: string };

const NOMBRE_VALIDO = /^[a-z0-9_]{3,60}$/;

export async function crearPlantilla(datos: FormData): Promise<Resultado> {
  const nombre = String(datos.get('nombre') ?? '').trim().toLowerCase();
  const cuerpo = String(datos.get('cuerpo') ?? '').trim();
  const categoria = String(datos.get('categoria') ?? 'UTILITY');
  const orgId = String(datos.get('org_id') ?? '');

  if (!NOMBRE_VALIDO.test(nombre)) {
    return {
      ok: false,
      error: 'El nombre solo admite minúsculas, números y guion bajo, entre 3 y 60 caracteres.',
    };
  }
  if (cuerpo.length < 10 || cuerpo.length > 1024) {
    return { ok: false, error: 'El mensaje debe tener entre 10 y 1024 caracteres.' };
  }
  if (categoria !== 'UTILITY' && categoria !== 'MARKETING') {
    return { ok: false, error: 'Categoría no válida.' };
  }

  // Las variables tienen que ir numeradas y sin saltos: {{1}}, {{2}}, {{3}}.
  // Meta rechaza {{1}} seguido de {{3}}, y el rechazo tarda días en llegar.
  const encontradas = [...cuerpo.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]));
  const esperadas = Array.from({ length: new Set(encontradas).size }, (_, i) => i + 1);
  const ordenadas = [...new Set(encontradas)].sort((a, b) => a - b);

  if (ordenadas.join(',') !== esperadas.join(',')) {
    return {
      ok: false,
      error: 'Las variables deben ir numeradas desde {{1}} y sin saltarse ninguna.',
    };
  }

  const supabase = await clienteServidor();

  const { error } = await supabase.from('plantillas').insert({
    org_id: orgId,
    nombre,
    cuerpo,
    categoria,
    idioma: 'es',
    variables: ordenadas,
    estado_meta: 'pendiente',
  });

  if (error) {
    return {
      ok: false,
      error:
        error.code === '23505'
          ? 'Ya existe una plantilla con ese nombre.'
          : 'No pudimos guardarla. Inténtalo de nuevo.',
    };
  }

  revalidatePath('/[clinica]/ajustes/plantillas', 'page');
  return { ok: true };
}
