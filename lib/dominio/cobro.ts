'use server';

import { revalidatePath } from 'next/cache';
import { clienteServidor } from '@/lib/supabase/servidor';

/**
 * Gestión de cobros desde el panel interno.
 *
 * Hoy el cobro se valida a mano: la clínica transfiere, alguien revisa la
 * cartola y confirma. Estas mismas funciones son las que llamará el webhook de
 * Fintoc o MercadoPago cuando se conecten, así que no habrá dos caminos
 * distintos para activar una suscripción.
 */

export type Resultado = { ok: true } | { ok: false; error: string };

/** Registra una transferencia recibida. Queda pendiente hasta confirmarla. */
export async function registrarPago(datos: FormData): Promise<Resultado> {
  const orgId = String(datos.get('org_id') ?? '');
  const monto = Number(datos.get('monto') ?? 0);
  const referencia = String(datos.get('referencia') ?? '').trim();
  const plan = String(datos.get('plan') ?? '');
  const meses = Math.max(1, Math.min(24, Number(datos.get('meses') ?? 1)));

  if (!orgId) return { ok: false, error: 'Falta indicar la clínica.' };
  if (!Number.isFinite(monto) || monto <= 0) {
    return { ok: false, error: 'El monto debe ser mayor que cero.' };
  }
  if (referencia.length < 3) {
    return { ok: false, error: 'Anota el número de la transferencia: es lo que evita cargarla dos veces.' };
  }

  const supabase = await clienteServidor();

  const desde = new Date();
  const hasta = new Date(desde);
  hasta.setMonth(hasta.getMonth() + meses);

  const { error } = await supabase.from('pagos').insert({
    org_id: orgId,
    monto_clp: Math.round(monto),
    proveedor: 'manual',
    referencia,
    plan_codigo: plan || null,
    cubre_desde: desde.toISOString(),
    cubre_hasta: hasta.toISOString(),
    estado: 'pendiente',
  });

  if (error) {
    return {
      ok: false,
      error:
        error.code === '23505'
          ? 'Esa transferencia ya está registrada.'
          : 'No pudimos registrarla. Inténtalo de nuevo.',
    };
  }

  revalidatePath('/admin', 'page');
  return { ok: true };
}

/** Confirma un pago y deja la suscripción activa. */
export async function confirmarPago(pagoId: string, notas?: string): Promise<Resultado> {
  const supabase = await clienteServidor();

  const { error } = await supabase.rpc('confirmar_pago', {
    p_pago_id: pagoId,
    p_notas: notas ?? undefined,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath('/admin', 'page');
  return { ok: true };
}

/** Cambia plan, estado o vencimiento sin que medie un pago. */
export async function ajustarSuscripcion(datos: FormData): Promise<Resultado> {
  const orgId = String(datos.get('org_id') ?? '');
  const plan = String(datos.get('plan') ?? '') || undefined;
  const estado = String(datos.get('estado') ?? '') || undefined;
  const notas = String(datos.get('notas') ?? '') || undefined;

  if (!orgId) return { ok: false, error: 'Falta indicar la clínica.' };

  const supabase = await clienteServidor();

  const { error } = await supabase.rpc('ajustar_suscripcion', {
    p_org: orgId,
    p_plan: plan,
    p_estado: estado as never,
    p_notas: notas,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath('/admin', 'page');
  return { ok: true };
}
