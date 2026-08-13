import { notFound } from 'next/navigation';
import { contextoDeClinica, puedeConfigurar } from '@/lib/dominio/organizacion';
import { clienteServidor } from '@/lib/supabase/servidor';
import { contextoIdioma } from '@/lib/i18n/servidor';
import { telefonoLegible } from '@/lib/dominio/formato';
import { Etiqueta, Tarjeta, Vacio } from '@/components/ui/primitivas';
import { SolicitarNumero } from './solicitar';

/**
 * Conexión de WhatsApp.
 *
 * OdyssAI trabaja como proveedor autorizado ante Meta, así que la clínica no
 * crea ninguna cuenta, no escanea códigos ni administra credenciales: nosotros
 * damos de alta el número bajo nuestra cuenta y se lo entregamos funcionando.
 *
 * Por eso esta pantalla es informativa. Lo único que hace la clínica es pedir
 * el número; el alta técnica ocurre en el panel interno.
 */
export default async function ConexionWhatsApp({
  params,
}: {
  params: Promise<{ clinica: string }>;
}) {
  const { clinica } = await params;
  const { organizacion, rol } = await contextoDeClinica(clinica);
  const { t } = await contextoIdioma();

  if (!puedeConfigurar(rol)) notFound();

  const supabase = await clienteServidor();
  const { data: canales } = await supabase
    .from('canales')
    .select('id, numero, nombre_verificado, estado, ultimo_error')
    .order('creado_at');

  const lista = canales ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="t-titular">{t.whatsapp.titulo}</h1>
        <p className="mt-2 max-w-2xl text-[var(--texto-2)]">{t.whatsapp.subtitulo}</p>
      </header>

      {lista.length === 0 ? (
        <div className="flex flex-col gap-4">
          <Vacio titulo={t.whatsapp.sinCanal} descripcion={t.whatsapp.sinCanalDetalle} />
          <SolicitarNumero nombreClinica={organizacion.nombre} t={t.whatsapp} />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {lista.map((canal) => (
            <Tarjeta key={canal.id} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="t-etiqueta text-[var(--texto-tenue)]">{t.whatsapp.numero}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {telefonoLegible(canal.numero)}
                  </p>
                </div>

                <Etiqueta
                  tono={
                    canal.estado === 'conectado'
                      ? 'exito'
                      : canal.estado === 'pendiente'
                        ? 'aviso'
                        : 'peligro'
                  }
                >
                  {canal.estado === 'conectado'
                    ? t.whatsapp.conectado
                    : canal.estado === 'pendiente'
                      ? t.whatsapp.pendiente
                      : canal.estado === 'error'
                        ? t.whatsapp.errorEstado
                        : t.whatsapp.desconectado}
                </Etiqueta>
              </div>

              {canal.nombre_verificado && (
                <div>
                  <p className="t-etiqueta text-[var(--texto-tenue)]">
                    {t.whatsapp.nombreVerificado}
                  </p>
                  <p className="mt-1 text-sm">{canal.nombre_verificado}</p>
                </div>
              )}

              {canal.estado === 'pendiente' && (
                <p className="rounded-[var(--radius-md)] bg-[var(--tenue-aviso)] p-3 text-sm text-[var(--texto-2)]">
                  {t.whatsapp.pendienteDetalle}
                </p>
              )}
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  );
}
