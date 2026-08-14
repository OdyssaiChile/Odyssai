import 'server-only';

import { clienteServidor } from '@/lib/supabase/servidor';

/**
 * ¿Puede esta clínica hacer esto?
 *
 * Envuelve `app.puede()` y lo deja listo para usarlo desde cualquier pantalla
 * o endpoint. Devuelve además el uso y el tope, para que la interfaz pueda
 * avisar *antes* de llegar al límite en vez de mostrar un error cuando ya es
 * tarde.
 *
 * Sin esto, una clínica morosa opera con normalidad y nadie tiene motivo para
 * pagar la segunda mensualidad. Con esto, el producto se puede cobrar de verdad.
 */

export type EntitlementResult = {
  permitido: boolean;
  motivo?: string;
  usado?: number;
  limite?: number | null;
  plan?: string;
  soloLectura?: boolean;
};

export async function verificarPermiso(
  orgId: string,
  clave: string,
): Promise<EntitlementResult> {
  const supabase = await clienteServidor();

  const { data, error } = await supabase.rpc('puede', {
    p_org: orgId,
    p_clave: clave,
  });

  if (error) {
    return { permitido: false, motivo: 'error', soloLectura: false };
  }

  const resultado = data as unknown as EntitlementResult | null;

  return {
    permitido: resultado?.permitido ?? false,
    motivo: resultado?.motivo ?? undefined,
    usado: resultado?.usado ?? undefined,
    limite: resultado?.limite ?? undefined,
    plan: resultado?.plan ?? undefined,
    soloLectura: resultado?.motivo === 'morosa',
  };
}

/**
 * Comprueba múltiples permisos de una vez.
 *
 * Útil para el Inicio, donde se necesita saber el estado general de la
 * clínica sin hacer una consulta por cada funcionalidad.
 */
export async function verificarEstadoCuenta(orgId: string) {
  const [ia, campanas, usuarios] = await Promise.all([
    verificarPermiso(orgId, 'conversaciones_ia'),
    verificarPermiso(orgId, 'campanas'),
    verificarPermiso(orgId, 'usuarios'),
  ]);

  return {
    ia,
    campanas,
    usuarios,
    morosa: ia.soloLectura || false,
    plan: ia.plan ?? 'sin plan',
  };
}
