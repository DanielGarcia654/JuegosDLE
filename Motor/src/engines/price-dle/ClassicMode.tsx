import React, { useRef, useState } from 'react';
import { NextGameCard } from '../shared/NextGameCard';
import type { GameConfig, PriceItem } from '../../../configuracion/types';
import {
  buildClassicShareText,
  evaluateGuess,
  formatMxn,
  formatMxnFixed,
  parsePriceInput,
  type GuessResult,
} from './gameLogic';
import { playCashRegisterWin, playCloseBeep, playMissBeep } from './sound';
import { SharePanel } from './SharePanel';

type FeedbackAnim = 'far' | 'close' | 'win' | 'invalid' | null;

interface ClassicModeProps {
  config: GameConfig;
  item: PriceItem;
  dayNumber: number;
  dateStr: string;
  isPractice: boolean;
  guesses: number[];
  status: 'playing' | 'won' | 'lost';
  streak: number;
  soundEnabled: boolean;
  onSubmitGuess: (guess: number, result: GuessResult) => void;
  onSwitchToCheckout: () => void;
  onNewPractice: () => void;
}

export const ClassicMode: React.FC<ClassicModeProps> = ({
  config,
  item,
  dayNumber,
  isPractice,
  guesses,
  status,
  streak,
  soundEnabled,
  onSubmitGuess,
  onSwitchToCheckout,
  onNewPractice,
}) => {
  const theme = config.theme!;
  const rules = config.rules!;
  const [inputValue, setInputValue] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [inputAnim, setInputAnim] = useState<FeedbackAnim>(null);
  const [lastSubmittedIdx, setLastSubmittedIdx] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const evaluated: GuessResult[] = guesses.map((g) => evaluateGuess(g, item.price, rules));
  const isFinished = status !== 'playing';

  const triggerInputAnim = (next: FeedbackAnim) => {
    setInputAnim(null);
    requestAnimationFrame(() => {
      setInputAnim(next);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFinished) return;

    const parsed = parsePriceInput(inputValue);
    if (parsed === null) {
      setErrorMsg('Escribe un número válido (ej. 45 o 31.90)');
      triggerInputAnim('invalid');
      return;
    }

    setErrorMsg('');
    const result = evaluateGuess(parsed, item.price, rules);
    const newRowIdx = evaluated.length;
    setLastSubmittedIdx(newRowIdx);

    if (result.isWin) {
      playCashRegisterWin(soundEnabled);
      triggerInputAnim('win');
    } else if (result.tier === 'very-close' || result.tier === 'close') {
      playCloseBeep(soundEnabled);
      triggerInputAnim('close');
    } else {
      playMissBeep(soundEnabled);
      triggerInputAnim('far');
    }

    onSubmitGuess(parsed, result);
    setInputValue('');
    inputRef.current?.focus();
  };

  const baseShareText = buildClassicShareText({
    emoji: config.emoji,
    shortName: config.shortName,
    dayNumber,
    won: status === 'won',
    guesses: evaluated,
    maxGuesses: rules.classicMaxGuesses,
    streak,
    domain: config.shareDomain,
  });

  const rowMeta = (g: GuessResult) => {
    if (g.tier === 'exact') {
      return {
        text: '🎯 ¡Exacto!',
        badgeCls: 'bg-emerald-600 text-white',
        rowBorderCls: 'border-emerald-400 bg-emerald-50/40',
        animCls: 'animate-guess-win',
      };
    }
    if (g.tier === 'win') {
      return {
        text: '✅ ¡Acertaste!',
        badgeCls: 'bg-emerald-500 text-white',
        rowBorderCls: 'border-emerald-300 bg-emerald-50/30',
        animCls: 'animate-guess-win',
      };
    }
    const singleDir = g.direction === 'higher' ? '⬆️ Más caro' : '⬇️ Más barato';
    if (g.tier === 'very-close') {
      return {
        text: `${g.direction === 'higher' ? '🔥⬆️ Más caro' : '🔥⬇️ Más barato'} · ¡Muy cerca!`,
        badgeCls: 'bg-orange-500 text-white',
        rowBorderCls: 'border-orange-300 bg-orange-50/40',
        animCls: 'animate-guess-close',
      };
    }
    if (g.tier === 'close') {
      return {
        text: `${singleDir} · Tibio`,
        badgeCls: 'bg-amber-400 text-slate-900',
        rowBorderCls: 'border-amber-300 bg-amber-50/35',
        animCls: 'animate-guess-close',
      };
    }
    return {
      text: g.direction === 'higher' ? '⬆️⬆️ Más caro' : '⬇️⬇️ Más barato',
      badgeCls: 'bg-rose-500 text-white',
      rowBorderCls: 'border-rose-200 bg-white',
      animCls: 'animate-guess-far',
    };
  };

  const inputAnimClass =
    inputAnim === 'far'
      ? 'animate-guess-far border-rose-400'
      : inputAnim === 'close'
        ? 'animate-guess-close border-amber-400'
        : inputAnim === 'win'
          ? 'animate-guess-win border-emerald-500'
          : inputAnim === 'invalid'
            ? 'animate-input-invalid border-rose-400'
            : 'border-slate-300';

  return (
    <div className="w-full max-w-[350px] mx-auto flex flex-col gap-3">
      {/* Tarjeta limpia del producto */}
      <div
        key={item.id}
        className={`bg-white rounded-xl border border-sky-200/90 shadow-sm p-3.5 animate-card-swap ${
          status === 'won' && lastSubmittedIdx !== null ? 'animate-guess-win' : ''
        }`}
      >
        <div className="w-full h-56 bg-white rounded-lg flex items-center justify-center p-3">
          <img
            src={item.image}
            alt={item.name}
            className="max-h-full max-w-full object-contain"
            loading="eager"
          />
        </div>
        <div className="pt-2.5 pb-0.5 text-center border-t border-slate-100">
          <h2 className="text-sm font-bold text-slate-800 leading-snug">{item.name}</h2>
        </div>
      </div>

      {/* Input o resultado final */}
      {!isFinished ? (
        <form onSubmit={handleSubmit} className="space-y-1">
          <div className="flex justify-between px-0.5 font-mono text-xs font-bold text-[#173F7A]">
            <span>
              INTENTO {Math.min(evaluated.length + 1, rules.classicMaxGuesses)}/
              {rules.classicMaxGuesses}
            </span>
            <span className="font-sans font-normal text-[11px] text-slate-500">±5% gana</span>
          </div>

          <div
            onAnimationEnd={() => setInputAnim(null)}
            className={`flex h-11 rounded-lg border bg-white shadow-2xs overflow-hidden transition-colors focus-within:border-[#0095DA] focus-within:ring-2 focus-within:ring-[#0095DA]/20 ${inputAnimClass}`}
          >
            <span className="shrink-0 px-3 bg-slate-100 border-r border-slate-200 font-mono font-bold text-slate-600 flex items-center text-sm select-none">
              $
            </span>
            <input
              ref={inputRef}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Escribe un precio..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="flex-1 min-w-0 px-3 font-mono text-base font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none bg-white"
            />
            <button
              type="submit"
              className="shrink-0 px-4 font-bold text-xs uppercase tracking-wider text-white cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: theme.bannerBg }}
            >
              Enviar
            </button>
          </div>
          {errorMsg && <p className="text-[11px] text-rose-600 pl-1">{errorMsg}</p>}
        </form>
      ) : (
        <div
          className={`bg-white rounded-xl border border-sky-200 shadow-sm p-4 text-center space-y-2.5 ${
            status === 'won' ? 'animate-guess-win' : 'animate-guess-far'
          }`}
        >
          <div className="text-xs font-bold text-slate-500 uppercase">
            {status === 'won' ? '🎉 ¡Le atinaste!' : 'Precio real'}
          </div>
          <div className="font-display text-3xl font-bold text-[#173F7A]">
            {formatMxnFixed(item.price)} <span className="text-xs font-sans text-slate-400">MXN</span>
          </div>
          {rules.showMondayDiscount && typeof item.mondayPrice === 'number' && (
            <div className="text-xs font-semibold text-emerald-700">
              En Lunes (−25%): <strong>{formatMxnFixed(item.mondayPrice)}</strong>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            {!isPractice && (
              <SharePanel
                baseShareText={baseShareText}
                shareDomain={config.shareDomain}
                timezone={rules.timezone}
                buttonColor={theme.bannerBg}
              />
            )}

            <button
              type="button"
              onClick={onSwitchToCheckout}
              className="w-full py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider text-white cursor-pointer hover:opacity-90 transition-opacity shadow-2xs"
              style={{ backgroundColor: theme.primary }}
            >
              Ir a Modo Mostrador (5) →
            </button>

            <NextGameCard currentGameId={config.id} />

            <div className="pt-2.5 border-t border-slate-100 space-y-1.5">
              {!isPractice && (
                <p className="text-[11px] font-medium text-slate-500">
                  Mientras esperas, prueba otro producto de la tienda:
                </p>
              )}
              <button
                type="button"
                onClick={onNewPractice}
                className="w-full py-2.5 px-3 rounded-lg text-xs font-bold text-amber-950 bg-amber-50 border border-amber-300 hover:bg-amber-100/80 transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <span>🎲</span>
                <span>Probar otro producto al azar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filas compactas de intentos con animación según cercanía */}
      <div className="space-y-1.5">
        {Array.from({ length: rules.classicMaxGuesses }).map((_, idx) => {
          const g = evaluated[idx];
          if (!g) {
            return (
              <div
                key={`empty-${idx}`}
                className="h-9 rounded-lg border border-slate-200/90 bg-white/50 flex items-center px-3 font-mono text-xs text-slate-300"
              >
                {idx + 1}
              </div>
            );
          }
          const meta = rowMeta(g);
          const shouldAnimate = idx === lastSubmittedIdx;
          return (
            <div
              key={`guess-${idx}-${g.guess}`}
              className={`h-9 rounded-lg border flex items-center justify-between px-3 text-xs shadow-2xs ${meta.rowBorderCls} ${
                shouldAnimate ? meta.animCls : ''
              }`}
            >
              <span className="font-mono font-bold text-[#173F7A]">{formatMxn(g.guess)}</span>
              <span
                className={`px-2.5 py-0.5 rounded font-bold text-[11px] ${meta.badgeCls} ${
                  shouldAnimate ? 'animate-badge-pop' : ''
                }`}
              >
                {meta.text}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
