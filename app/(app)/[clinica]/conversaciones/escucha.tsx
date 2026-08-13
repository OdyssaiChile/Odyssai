'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { clienteNavegador } from '@/lib/supabase/navegador';

/**
 * Mantiene la bandeja al día sin sondeo.
 *
 * Se suscribe a los mensajes de esta organización y, cuando entra uno, pide a
 * Next que recargue los datos del servidor. El filtro por `org_id` viaja al
 * servidor de tiempo real: el navegador nunca recibe eventos de otra clínica.
 *
 * No pinta nada; solo escucha.
 */
export function EscuchaConversaciones({ orgId }: { orgId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = clienteNavegador();

    const canal = supabase
      .channel(`bandeja:${orgId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mensajes',
          filter: `org_id=eq.${orgId}`,
        },
        () => router.refresh(),
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'borradores',
          filter: `org_id=eq.${orgId}`,
        },
        () => router.refresh(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [orgId, router]);

  return null;
}
