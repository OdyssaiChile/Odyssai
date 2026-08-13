import type { ComponentProps, ReactNode } from 'react';

/* =============================================================================
   Primitivas del sistema de diseño.

   Todo lo visual del producto se compone con estas piezas. Ninguna pantalla
   define colores propios: si algo no se puede expresar aquí, se amplía esta
   capa y no la pantalla.
   ============================================================================= */

function unir(...clases: (string | false | undefined)[]) {
  return clases.filter(Boolean).join(' ');
}

/* --- Botón --------------------------------------------------------------- */

type TonoBoton = 'primario' | 'secundario' | 'fantasma' | 'peligro';

const TONOS_BOTON: Record<TonoBoton, string> = {
  primario:
    'bg-[var(--color-marca)] text-[var(--texto-sobre-marca)] hover:bg-[var(--color-marca-hover)]',
  secundario:
    'border border-[var(--borde-fuerte)] text-[var(--texto)] hover:bg-[var(--sobrevuelo)]',
  fantasma:
    'text-[var(--texto-2)] hover:bg-[var(--sobrevuelo)] hover:text-[var(--texto)]',
  peligro:
    'bg-[var(--color-peligro)] text-white hover:brightness-95',
};

export function Boton({
  tono = 'primario',
  className,
  ...props
}: ComponentProps<'button'> & { tono?: TonoBoton }) {
  return (
    <button
      className={unir(
        'inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)]',
        'px-4 py-2 text-sm font-semibold transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        TONOS_BOTON[tono],
        className,
      )}
      {...props}
    />
  );
}

/* --- Tarjeta ------------------------------------------------------------- */

export function Tarjeta({
  className,
  elevada,
  ...props
}: ComponentProps<'div'> & { elevada?: boolean }) {
  return (
    <div
      className={unir(
        'rounded-[var(--radius-lg)] border border-[var(--borde)] p-5',
        elevada
          ? 'bg-[var(--superficie-alta)] shadow-[var(--sombra-md)]'
          : 'bg-[var(--superficie)] shadow-[var(--sombra-sm)]',
        className,
      )}
      {...props}
    />
  );
}

/* --- Etiqueta de estado --------------------------------------------------- */

type TonoEtiqueta = 'neutro' | 'marca' | 'exito' | 'aviso' | 'peligro';

const TONOS_ETIQUETA: Record<TonoEtiqueta, string> = {
  neutro:  'bg-[var(--superficie-baja)] text-[var(--texto-2)]',
  marca:   'bg-[var(--tenue-marca)] text-[var(--color-marca)]',
  exito:   'bg-[var(--tenue-exito)] text-[var(--color-exito)]',
  aviso:   'bg-[var(--tenue-aviso)] text-[var(--color-aviso)]',
  peligro: 'bg-[var(--tenue-peligro)] text-[var(--color-peligro)]',
};

export function Etiqueta({
  tono = 'neutro',
  children,
}: {
  tono?: TonoEtiqueta;
  children: ReactNode;
}) {
  return (
    <span
      className={unir(
        'inline-flex items-center rounded-[var(--radius-full,999px)] px-2.5 py-0.5',
        't-etiqueta',
        TONOS_ETIQUETA[tono],
      )}
    >
      {children}
    </span>
  );
}

/* --- Campo de texto ------------------------------------------------------- */

export function Campo({
  etiqueta,
  ayuda,
  error,
  id,
  ...props
}: ComponentProps<'input'> & { etiqueta: string; ayuda?: string; error?: string }) {
  const idAyuda = ayuda || error ? `${id}-ayuda` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="t-etiqueta text-[var(--texto-2)]">
        {etiqueta}
      </label>
      <input
        id={id}
        aria-describedby={idAyuda}
        aria-invalid={error ? true : undefined}
        className={unir(
          'rounded-[var(--radius-md)] border bg-[var(--superficie-baja)]',
          'px-3 py-2 text-sm text-[var(--texto)]',
          'placeholder:text-[var(--texto-tenue)]',
          error ? 'border-[var(--color-peligro)]' : 'border-[var(--borde-fuerte)]',
        )}
        {...props}
      />
      {(ayuda || error) && (
        <p
          id={idAyuda}
          className={unir(
            'text-xs',
            error ? 'text-[var(--color-peligro)]' : 'text-[var(--texto-tenue)]',
          )}
        >
          {error ?? ayuda}
        </p>
      )}
    </div>
  );
}

/* --- Pantalla vacía -------------------------------------------------------
   Una pantalla sin datos es una invitación a actuar, no un error. Siempre
   dice qué pasa y qué hacer a continuación.
   ------------------------------------------------------------------------- */

export function Vacio({
  titulo,
  descripcion,
  accion,
}: {
  titulo: string;
  descripcion: string;
  accion?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--borde-fuerte)] px-6 py-12 text-center">
      <p className="t-tarjeta">{titulo}</p>
      <p className="max-w-sm text-sm text-[var(--texto-2)]">{descripcion}</p>
      {accion}
    </div>
  );
}
