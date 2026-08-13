import { exigirEquipo } from '@/lib/dominio/plataforma';
import { clienteServidor } from '@/lib/supabase/servidor';
import { pesos } from '@/lib/dominio/formato';
import { Etiqueta, Tarjeta, Vacio } from '@/components/ui/primitivas';
import { PagosPendientes } from './pagos-pendientes';
import { RegistrarPago } from './registrar-pago';

/**
 * Panel interno de OdyssAI.
 *
 * Muestra el estado comercial de cada clínica y permite validar las
 * transferencias que llegan. Deliberadamente sobrio: es una herramienta de
 * trabajo del equipo, no una pantalla de producto.
 *
 * Está siempre en español: lo usa el equipo en Chile, no los clientes.
 */

export const dynamic = 'force-dynamic';

export default async function Admin() {
  await exigirEquipo();
  const supabase = await clienteServidor();

  const [{ data: clinicas }, { data: pendientes }, { data: planes }] = await Promise.all([
    supabase
      .from('panel_suscripciones')
      .select('*')
      .order('vencida', { ascending: false })
      .order('periodo_fin'),

    supabase
      .from('pagos')
      .select('id, org_id, monto_clp, referencia, cubre_desde, cubre_hasta, plan_codigo, creado_at, organizaciones ( nombre )')
      .eq('estado', 'pendiente')
      .order('creado_at'),

    supabase.from('planes').select('codigo, nombre, precio_mensual').order('orden'),
  ]);

  const lista = clinicas ?? [];
  const porRevisar = pendientes ?? [];

  const activas = lista.filter((c) => c.estado === 'activa').length;
  const vencidas = lista.filter((c) => c.vencida).length;
  const mrr = lista
    .filter((c) => c.estado === 'activa')
    .reduce((total, c) => total + (c.precio_mensual ?? 0), 0);

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-8 px-6 py-8">
      <header>
        <p className="t-etiqueta text-[var(--texto-tenue)]">OdyssAI · interno</p>
        <h1 className="t-titular mt-1">Suscripciones</h1>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <Tarjeta elevada>
          <p className="t-etiqueta text-[var(--texto-tenue)]">Clínicas activas</p>
          <p className="t-cifra mt-2">{activas}</p>
        </Tarjeta>
        <Tarjeta elevada>
          <p className="t-etiqueta text-[var(--texto-tenue)]">Ingreso mensual</p>
          <p className="t-cifra mt-2">{pesos(mrr)}</p>
        </Tarjeta>
        <Tarjeta elevada>
          <p className="t-etiqueta text-[var(--texto-tenue)]">Vencidas</p>
          <p className="t-cifra mt-2">{vencidas}</p>
        </Tarjeta>
      </section>

      {porRevisar.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="t-seccion">
            Transferencias por revisar
            <span className="ml-2 text-sm font-normal text-[var(--texto-tenue)]">
              {porRevisar.length}
            </span>
          </h2>
          <PagosPendientes pagos={porRevisar} />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="t-seccion">Todas las clínicas</h2>

        {lista.length === 0 ? (
          <Vacio
            titulo="Todavía no hay clínicas"
            descripcion="Cuando alguien cree una cuenta, aparecerá aquí con su plan y su vencimiento."
          />
        ) : (
          <Tarjeta className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--borde)] text-left">
                  <th scope="col" className="t-etiqueta px-4 py-3 text-[var(--texto-tenue)]">Clínica</th>
                  <th scope="col" className="t-etiqueta px-4 py-3 text-[var(--texto-tenue)]">Plan</th>
                  <th scope="col" className="t-etiqueta px-4 py-3 text-[var(--texto-tenue)]">Estado</th>
                  <th scope="col" className="t-etiqueta px-4 py-3 text-[var(--texto-tenue)]">Vence</th>
                  <th scope="col" className="t-etiqueta px-4 py-3 text-[var(--texto-tenue)]">Usuarios</th>
                  <th scope="col" className="t-etiqueta px-4 py-3 text-[var(--texto-tenue)]">Cobro</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((c) => (
                  <tr key={c.org_id} className="border-b border-[var(--borde)] last:border-0">
                    <td className="px-4 py-3">
                      <span className="font-medium">{c.nombre}</span>
                      <span className="block text-xs text-[var(--texto-tenue)]">{c.slug}</span>
                    </td>
                    <td className="px-4 py-3">{c.plan_codigo ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Etiqueta
                        tono={
                          c.estado === 'activa'
                            ? 'exito'
                            : c.estado === 'prueba'
                              ? 'marca'
                              : c.estado === 'morosa'
                                ? 'peligro'
                                : 'neutro'
                        }
                      >
                        {c.estado ?? 'sin plan'}
                      </Etiqueta>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {c.periodo_fin
                        ? new Date(c.periodo_fin).toLocaleDateString('es-CL', {
                            timeZone: 'America/Santiago',
                          })
                        : '—'}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{c.usuarios ?? 0}</td>
                    <td className="px-4 py-3 text-xs text-[var(--texto-tenue)]">
                      {c.proveedor ?? 'manual'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tarjeta>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="t-seccion">Registrar una transferencia</h2>
        <RegistrarPago
          clinicas={lista.map((c) => ({ id: c.org_id!, nombre: c.nombre! }))}
          planes={planes ?? []}
        />
      </section>
    </main>
  );
}
