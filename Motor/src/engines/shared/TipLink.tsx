import React from 'react';
import { SITIO_INFO } from '../../../configuracion/sitio';

/** Propina voluntaria por Mercado Pago, en pesos. Lejos del buscador y de los anuncios; sin decir «apóyanos» (regla de AdSense). */
export const TipLink: React.FC<{ className?: string }> = ({ className = '' }) => (
  <a
    href={SITIO_INFO.propinaUrl}
    target="_blank"
    rel="noopener noreferrer"
    className={`inline-flex min-h-11 flex-wrap content-center items-center justify-center gap-x-1.5 text-[13px] [&>span]:whitespace-nowrap font-semibold text-stone-600 hover:text-stone-900 ${className}`}
  >
    <span>¿Te gustó?</span>
    <span className="underline underline-offset-2">Invítame el pasaje</span>
    <span aria-hidden="true">🎫</span>
    <span className="sr-only">(se abre en otra pestaña)</span>
  </a>
);
