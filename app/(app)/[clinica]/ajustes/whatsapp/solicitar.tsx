'use client';

import { useState } from 'react';
import { Boton, Tarjeta } from '@/components/ui/primitivas';
import type { Textos } from '@/lib/i18n/textos';

/**
 * Solicitud del número.
 *
 * No hay nada técnico que la clínica pueda hacer sola: el alta la ejecuta
 * OdyssAI ante Meta. Este botón abre una conversación con nosotros, que es el
 * paso real.
 */
export function SolicitarNumero({
  nombreClinica,
  t,
}: {
  nombreClinica: string;
  t: Textos['whatsapp'];
}) {
  const [enviado, setEnviado] = useState(false);

  const mensaje = encodeURIComponent(
    `Hola, soy de ${nombreClinica} y quiero habilitar mi WhatsApp en OdyssAI.`,
  );

  return (
    <Tarjeta elevada className="flex flex-col items-start gap-3">
      {enviado ? (
        <p role="status" className="text-sm text-[var(--color-exito)]">
          {t.solicitado}
        </p>
      ) : (
        <a
          href={`https://wa.me/56900000000?text=${mensaje}`}
          target="_blank"
          rel="noreferrer"
          onClick={() => setEnviado(true)}
        >
          <Boton>{t.solicitar}</Boton>
        </a>
      )}
    </Tarjeta>
  );
}
