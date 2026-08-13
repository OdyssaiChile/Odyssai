'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Campo } from '@/components/ui/primitivas';

/**
 * Buscador del listado.
 *
 * Escribe en la dirección web con una pausa: sin ella, cada tecla generaría una
 * consulta y una entrada en el historial del navegador, y el botón «atrás»
 * quedaría inservible.
 */
export function Buscador({ inicial, etiqueta }: { inicial: string; etiqueta: string }) {
  const router = useRouter();
  const ruta = usePathname();
  const [texto, setTexto] = useState(inicial);

  useEffect(() => {
    if (texto === inicial) return;

    const temporizador = setTimeout(() => {
      router.replace(texto.trim() ? `${ruta}?q=${encodeURIComponent(texto.trim())}` : ruta);
    }, 300);

    return () => clearTimeout(temporizador);
  }, [texto, inicial, ruta, router]);

  return (
    <div className="w-full sm:w-80">
      <Campo
        id="buscar"
        etiqueta={etiqueta}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Camila, 9 8765 4321, 12.345.678-5"
      />
    </div>
  );
}
