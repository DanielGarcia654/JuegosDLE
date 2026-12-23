import React from 'react';
import type { MetroLineMeta } from '../../../configuracion/types';

/**
 * Emblema geométrico original inspirado en la señalética clásica del transporte capitalino
 * (sin usar logotipos registrados oficiales).
 */
export const MetroLogo: React.FC<{ className?: string; transparent?: boolean }> = ({ className = 'w-7 h-7', transparent = false }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {!transparent && <rect x="2" y="2" width="36" height="36" rx="9" fill="#FF6A00" />}
    {/* Líneas geométricas limpias formando una M estilizada */}
    <path
      d="M9.5 29V13.5C9.5 11.8 10.8 10.5 12.5 10.5C14.2 10.5 15.5 11.8 15.5 13.5V29"
      stroke="#FFFFFF"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M24.5 29V13.5C24.5 11.8 25.8 10.5 27.5 10.5C29.2 10.5 30.5 11.8 30.5 13.5V29"
      stroke="#FFFFFF"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path d="M20 29V15.5" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
    <line x1="8" y1="33" x2="32" y2="33" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const LinePill: React.FC<{
  lineId: string;
  meta?: MetroLineMeta;
  size?: 'xs' | 'sm';
}> = ({ lineId, meta, size = 'xs' }) => {
  const bg = meta?.color ?? '#334155';
  const fg = meta?.textColor ?? '#FFFFFF';
  const sizeCls =
    size === 'sm' ? 'min-w-[22px] h-[22px] text-[11px] px-1' : 'min-w-[18px] h-[18px] text-[10px] px-1';

  return (
    <span
      title={meta?.name ?? `Línea ${lineId}`}
      className={`inline-flex items-center justify-center rounded-[4px] font-mono font-extrabold leading-none shadow-2xs shrink-0 ${sizeCls}`}
      style={{ backgroundColor: bg, color: fg }}
    >
      {lineId}
    </span>
  );
};
