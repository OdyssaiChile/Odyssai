import { NextResponse, type NextRequest } from 'next/server';
import { clienteServidor } from '@/lib/supabase/servidor';
import { clienteServicio } from '@/lib/supabase/servicio';

/**
 * Alta de un número de WhatsApp para una clínica.
 *
 * Trabajamos como proveedor autorizado ante Meta: el número se da de alta bajo
 * la cuenta de OdyssAI y la clínica no crea nada. Este endpoint es el paso
 * final de ese trámite, cuando Meta ya devolvió el identificador del número.
 *
 * El token de acceso llega en la petición, se guarda cifrado en la caja fuerte
 * y no se escribe en ninguna tabla ni en ningún registro. Es la credencial que
 * permite escribir en nombre de la clínica: si se filtra, cualquiera puede
 * suplantarla.
 */

export const runtime = 'nodejs';

type Alta = {
  orgId: string;
  phoneNumberId: string;
  wabaId?: string;
  numero: string;
  nombreVerificado?: string;
  token: string;
};

export async function POST(peticion: NextRequest) {
  // La sesión decide quién es. El rol de servicio viene después, solo para
  // tocar la caja fuerte.
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return error('Sin sesión.', 401);

  const { data: equipo } = await supabase
    .from('equipo_odyssai')
    .select('nivel')
    .eq('usuario_id', user.id)
    .maybeSingle();

  // 404 y no 403: la existencia de este endpoint no se confirma a desconocidos.
  if (!equipo) return NextResponse.json({ ok: false }, { status: 404 });

  const datos = (await peticion.json().catch(() => null)) as Alta | null;

  if (!datos?.orgId || !datos.phoneNumberId || !datos.numero || !datos.token) {
    return error('Faltan datos del número.', 400);
  }
  if (!/^\d{6,}$/.test(datos.phoneNumberId)) {
    return error('El identificador de Meta no tiene el formato esperado.', 400);
  }

  const servicio = clienteServicio();

  const { data: canal, error: errorCanal } = await servicio
    .from('canales')
    .upsert(
      {
        org_id: datos.orgId,
        phone_number_id: datos.phoneNumberId,
        waba_id: datos.wabaId ?? null,
        numero: datos.numero,
        nombre_verificado: datos.nombreVerificado ?? null,
        proveedor: 'meta_cloud',
        estado: 'conectado',
        ultimo_error: null,
      },
      { onConflict: 'phone_number_id' },
    )
    .select('id')
    .single();

  if (errorCanal || !canal) {
    return error(
      errorCanal?.code === '23505'
        ? 'Ese número ya está asignado a otra clínica.'
        : 'No pudimos registrar el canal.',
      409,
    );
  }

  const { error: errorToken } = await servicio.rpc('guardar_token', {
    p_canal: canal.id,
    p_token: datos.token,
  });

  if (errorToken) {
    // Sin credencial el canal no sirve: se deja marcado en vez de aparentar
    // que quedó conectado.
    await servicio
      .from('canales')
      .update({ estado: 'error', ultimo_error: 'No se pudo guardar la credencial' })
      .eq('id', canal.id);

    return error('El número quedó registrado pero la credencial no se guardó.', 500);
  }

  await servicio.from('auditoria').insert({
    org_id: datos.orgId,
    usuario_id: user.id,
    origen: 'soporte',
    accion: 'alta_canal',
    entidad: 'canales',
    entidad_id: canal.id,
    despues: { numero: datos.numero, phone_number_id: datos.phoneNumberId },
  });

  return NextResponse.json({ ok: true, canalId: canal.id });
}

function error(mensaje: string, estado: number) {
  return NextResponse.json({ ok: false, error: mensaje }, { status: estado });
}
