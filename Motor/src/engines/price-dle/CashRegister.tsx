import React from 'react';
import type { PriceGameTheme } from '../../../configuracion/types';
import { formatMxnFixed, formatShortDateMx } from './gameLogic';

export interface ReceiptLine {
  label: string;
  amount: string;
  status: 'win' | 'very-close' | 'close' | 'far' | 'neutral';
}

interface CashRegisterProps {
  theme: PriceGameTheme;
  dayNumber: number;
  dateStr: string;
  isPractice: boolean;
  lcdTopLeft: string;
  lcdBottomLeft: string;
  lcdAmount: number | null;
  lines: ReceiptLine[];
  footerTotal?: number | null;
}

export const CashRegister: React.FC<CashRegisterProps> = ({
  theme,
  dayNumber,
  dateStr,
  isPractice,
  lcdTopLeft,
  lcdBottomLeft,
  lcdAmount,
  lines,
  footerTotal,
}) => {
  const statusColor = (status: ReceiptLine['status']) => {
    switch (status) {
      case 'win':
        return 'text-emerald-600';
      case 'very-close':
        return 'text-orange-600';
      case 'close':
        return 'text-amber-600';
      case 'far':
        return 'text-rose-600';
      default:
        return 'text-slate-600';
    }
  };

  return (
    <div className="flex flex-col items-center select-none w-[200px] shrink-0 pt-2">
      {/* Mini ticket limpio */}
      <div className="w-[172px] bg-white border-x border-slate-300 px-2.5 pt-2 pb-2.5 font-mono text-[10px] leading-tight text-slate-700 relative z-10 receipt-zig-top shadow-2xs">
        <div className="text-center font-display font-bold tracking-wider text-xs">
          {theme.logoParts.map((part, i) => (
            <span key={i} style={{ color: part.color }}>
              {part.text}
            </span>
          ))}
        </div>

        <div className="flex justify-between text-[9px] text-slate-400 border-b border-dashed border-slate-200 pb-1 mt-0.5 mb-1.5">
          <span>{isPractice ? 'LIBRE' : `#${dayNumber}`}</span>
          <span>{formatShortDateMx(dateStr)}</span>
        </div>

        {lines.length > 0 && (
          <div className="space-y-1 mb-1">
            {lines.map((line, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-1.5 text-[9.5px] animate-receipt-line"
              >
                <span className="truncate max-w-[96px] text-slate-600">{line.label}</span>
                <span className={`font-bold shrink-0 ${statusColor(line.status)}`}>
                  {line.amount}
                </span>
              </div>
            ))}
          </div>
        )}

        {typeof footerTotal === 'number' && (
          <div className="mt-1.5 pt-1 border-t border-dashed border-slate-300 flex justify-between font-bold text-[10px] text-slate-900">
            <span>TOTAL</span>
            <span>{formatMxnFixed(footerTotal)}</span>
          </div>
        )}
      </div>

      {/* Mini registradora compacta con colores Simi */}
      <div
        className="w-[196px] rounded-t-lg border-2 p-2 shadow-sm relative z-20"
        style={{
          backgroundColor: theme.bannerBg,
          borderColor: theme.primary,
        }}
      >
        <div className="w-[176px] h-1 bg-[#0F2952] mx-auto -mt-2.5 mb-2 rounded-full" />

        <div className="flex items-center gap-2">
          {/* LCD */}
          <div className="flex-1 bg-[#DFF4F8] border border-[#0F2952] rounded px-2 py-1 font-mono text-[#0F2952]">
            <div className="text-[9px] font-bold opacity-75 leading-none">{lcdTopLeft}</div>
            <div className="flex items-baseline justify-between mt-1 leading-none">
              <span className="text-[8.5px] font-bold opacity-75">{lcdBottomLeft}</span>
              <span className="text-xs font-extrabold">
                {lcdAmount === null ? '$--.--' : formatMxnFixed(lcdAmount)}
              </span>
            </div>
          </div>

          {/* Cruz de farmacia minimalista */}
          <div className="w-8 h-8 rounded-md bg-white border border-[#0F2952] flex items-center justify-center shrink-0">
            <span className="font-extrabold text-sm leading-none" style={{ color: theme.secondary }}>
              ✚
            </span>
          </div>
        </div>
      </div>

      <div
        className="w-[204px] h-2.5 rounded-b border-2 border-t-0"
        style={{ backgroundColor: theme.primary, borderColor: '#0F2952' }}
      />
    </div>
  );
};
