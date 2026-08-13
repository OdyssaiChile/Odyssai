'use client';

import { useState } from 'react';
import { Boton, Campo } from '@/components/ui/primitivas';
import { clienteNavegador } from '@/lib/supabase/navegador';
import type { Textos } from '@/lib/i18n/textos';

/**
 * Entrada con enlace al correo.
 *
 * Sin contraseñas que recordar ni que se puedan filtrar. La dueña de una
 * clínica no quiere administrar credenciales: quiere entrar.
 */
export function FormularioEntrada({ t }: { t: Textos['entrar'] }) {
  const [correo, setCorreo] = useState('');
  const [estado, setEstado] = useState<'inicio' | 'enviando' | 'enviado'>('inicio');
  const [error, setError] = useState<string>();

  async function enviarEnlace() {
    setEstado('enviando');
    setError(undefined);

    const supabase = clienteNavegador();
    const { error } = await supabase.auth.signInWithOtp({
      email: correo.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/confirmar` },
    });

    if (error) {
      setError(t.errorEnvio);
      setEstado('inicio');
      return;
    }
    setEstado('enviado');
  }

  if (estado === 'enviado') {
    return (
      <>
        <h1 className="t-tarjeta mt-4">{t.revisaCorreo}</h1>
        <p className="mt-2 text-sm text-[var(--texto-2)]">
          <strong>{correo}</strong>
        </p>
        <p className="mt-1 text-sm text-[var(--texto-2)]">{t.revisaCorreoDetalle}</p>
      </>
    );
  }

  return (
    <>
      <h1 className="t-tarjeta mt-4">{t.titulo}</h1>
      <p className="mt-1 mb-5 text-sm text-[var(--texto-2)]">{t.subtitulo}</p>

      <div className="flex flex-col gap-4">
        <Campo
          id="correo"
          etiqueta={t.correo}
          type="email"
          autoComplete="email"
          placeholder={t.marcador}
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          error={error}
        />
        <Boton onClick={enviarEnlace} disabled={estado === 'enviando' || correo.trim().length < 5}>
          {estado === 'enviando' ? t.enviando : t.enviar}
        </Boton>
      </div>
    </>
  );
}
