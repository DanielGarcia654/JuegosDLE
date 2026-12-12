import React, { useRef, useState } from 'react';
import { NextGameCard } from '../shared/NextGameCard';
import type { GameConfig, PriceItem } from '../../../configuracion/types';
import {
  buildCheckoutShareText,
  evaluateGuess,
  formatMxn,
  formatMxnFixed,
  parsePriceInput,
  scoreCheckoutRound,
  type CheckoutRoundResult,
} from './gameLogic';
import { CashRegister, type ReceiptLine } from './CashRegister';
import { SharePanel } from './SharePanel';
import { playCashRegisterWin, playCloseBeep, playMissBeep } from './sound';

type FeedbackAnim = 'far' | 'close' | 'win' | 'invalid' | null;

interface CheckoutModeProps {
  config: GameConfig;
  items: PriceItem[];
  dayNumber: number;
  dateStr: string;
  isPractice: boolean;
  guesses: number[];
  soundEnabled: boolean;
  onSubmitRound: (guess: number, score: number, isLastRound: boolean, totalScore: number) => void;
  onSwitchToClassic: () => void;
  onNewPractice: () => void;
}

export const CheckoutMode: React.FC<CheckoutModeProps> = ({
  config,
  items,
  dayNumber,
  dateStr,
  isPractice,
  guesses,
  soundEnabled,
  onSubmitRound,
  onSwitchToClassic,
  onNewPractice,
}) => {
  const theme = config.theme!;
  const rules = config.rules!;
  const [inputValue, setInputValue] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [lastRoundReveal, setLastRoundReveal] = useState<CheckoutRoundResult | null>(null);
  const [revealSeq, setRevealSeq] = useState(0);
  const [inputAnim, setInputAnim] = useState<FeedbackAnim>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const completedRounds: CheckoutRoundResult[] = guesses.map((guess, idx) => {
    const item = items[idx];
    const evalRes = evaluateGuess(guess, item.price, rules);
    const score = scoreCheckoutRound(guess, item.price, rules);
    return {
      item,
      guess,
      tier: evalRes.tier,
      direction: evalRes.direction,
      score,
    };
  });

  const isFinished = completedRounds.length >= items.length;
  const activeIndex = Math.min(completedRounds.length, items.length - 1);
  const currentItem = items[activeIndex];

  const runningRealTotal = completedRounds.reduce((acc, r) => acc + r.item.price, 0);
  const runningMondayTotal = completedRounds.reduce(
    (acc, r) => acc + (r.item.mondayPrice ?? r.item.price * 0.75),
    0
  );
  const totalScore = completedRounds.reduce((acc, r) => acc + r.score, 0);
  const maxScore = items.length * 1000;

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
      setErrorMsg('Escribe un número válido (ej. 35 o 149)');
      triggerInputAnim('invalid');
      return;
    }

    setErrorMsg('');
    const evalRes = evaluateGuess(parsed, currentItem.price, rules);
    const score = scoreCheckoutRound(parsed, currentItem.price, rules);

    if (evalRes.isWin) {
      playCashRegisterWin(soundEnabled);
      triggerInputAnim('win');
    } else if (evalRes.tier === 'very-close' || evalRes.tier === 'close') {
      playCloseBeep(soundEnabled);
      triggerInputAnim('close');
    } else {
      playMissBeep(soundEnabled);
      triggerInputAnim('far');
    }

    const roundResult: CheckoutRoundResult = {
      item: currentItem,
      guess: parsed,
      tier: evalRes.tier,
      direction: evalRes.direction,
      score,
    };

    const nextTotal = totalScore + score;
    const willFinish = completedRounds.length + 1 >= items.length;
    setLastRoundReveal(willFinish ? null : roundResult);
    setRevealSeq((s) => s + 1);
    onSubmitRound(parsed, score, willFinish, nextTotal);
    setInputValue('');
    setTimeout(() => inputRef.current?.focus(), 20);
  };

  const baseShareText = buildCheckoutShareText({
    emoji: config.emoji,
    shortName: config.shortName,
    dayNumber,
    rounds: completedRounds,
    domain: config.shareDomain,
  });

  const receiptLines: ReceiptLine[] = completedRounds.map((r, idx) => ({
    label: `${idx + 1}. ${r.item.name}`,
    amount: formatMxnFixed(r.item.price),
    status:
      r.tier === 'exact' || r.tier === 'win'
        ? 'win'
        : r.tier === 'very-close'
          ? 'very-close'
          : r.tier === 'close'
            ? 'close'
            : 'far',
  }));

  const squareStyle = (idx: number) => {
    const done = completedRounds[idx];
    if (!done) {
      if (!isFinished && idx === activeIndex) {
        return 'border-2 border-[#E30613] bg-white';
      }
      return 'border border-slate-400 bg-slate-200/70';
    }
    if (done.tier === 'exact' || done.tier === 'win') {
      return 'bg-emerald-500 border border-emerald-700 animate-badge-pop';
    }
    if (done.tier === 'very-close') {
      return 'bg-orange-500 border border-orange-700 animate-badge-pop';
    }
    if (done.tier === 'close') {
      return 'bg-amber-400 border border-amber-600 animate-badge-pop';
    }
    return 'bg-rose-500 border border-rose-700 animate-badge-pop';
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

  const revealAnimClass =
    !lastRoundReveal
      ? ''
      : lastRoundReveal.tier === 'exact' || lastRoundReveal.tier === 'win'
        ? 'animate-guess-win border-emerald-300 bg-emerald-50/50'
        : lastRoundReveal.tier === 'very-close'
          ? 'animate-guess-close border-orange-300 bg-orange-50/50'
          : lastRoundReveal.tier === 'close'
            ? 'animate-guess-close border-amber-300 bg-amber-50/50'
            : 'animate-guess-far border-rose-200 bg-white/90';

  return (
    <div className="flex flex-col md:flex-row items-center md:items-end justify-center gap-6">
      {/* Bloque central de juego */}
      <div className="w-full max-w-[350px] flex flex-col gap-3">
        {!isFinished ? (
          <>
            {/* Tarjeta limpia del producto con transición suave al cambiar de ronda */}
            <div
              key={currentItem.id}
              className="bg-white rounded-xl border border-sky-200/90 shadow-sm p-3.5 animate-card-swap"
            >
              <div className="w-full h-56 bg-white rounded-lg flex items-center justify-center p-3">
                <img
                  src={currentItem.image}
                  alt={currentItem.name}
                  className="max-h-full max-w-full object-contain"
                  loading="eager"
                />
              </div>
              <div className="pt-2.5 pb-0.5 text-center border-t border-slate-100">
                <h2 className="text-sm font-bold text-slate-800 leading-snug">
                  {currentItem.name}
                </h2>
              </div>
            </div>

            {/* Ronda + 5 cuadritos minimalistas */}
            <div className="flex items-center justify-between px-0.5 font-mono text-xs font-bold text-[#173F7A]">
              <span>
                RONDA {activeIndex + 1}/{items.length}
              </span>
              <div className="flex items-center gap-1.5">
                {items.map((_, idx) => (
                  <span key={idx} className={`w-3 h-3 inline-block rounded-[2px] ${squareStyle(idx)}`} />
                ))}
              </div>
            </div>

            {/* Input directo con vibración/pop sutil */}
            <form onSubmit={handleSubmit} className="space-y-1">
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

            {/* Feedback animado de 1 línea tras cada ronda */}
            {lastRoundReveal && (
              <div
                key={`reveal-${revealSeq}`}
                className={`flex items-center justify-between text-xs border rounded-lg px-3 py-2 ${revealAnimClass}`}
              >
                <span className="text-slate-700 truncate">
                  Real: <strong className="text-slate-900">{formatMxnFixed(lastRoundReveal.item.price)}</strong>{' '}
                  <span className="text-slate-400">(tú: {formatMxn(lastRoundReveal.guess)})</span>
                </span>
                <span
                  className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded shrink-0 ml-2 animate-badge-pop ${
                    lastRoundReveal.tier === 'exact' || lastRoundReveal.tier === 'win'
                      ? 'bg-emerald-500 text-white'
                      : lastRoundReveal.tier === 'very-close'
                        ? 'bg-orange-500 text-white'
                        : lastRoundReveal.tier === 'close'
                          ? 'bg-amber-400 text-slate-900'
                          : 'bg-rose-500 text-white'
                  }`}
                >
                  +{lastRoundReveal.score}
                </span>
              </div>
            )}
          </>
        ) : (
          /* Resumen limpio de fin de partida */
          <div className="bg-white rounded-xl border border-sky-200 shadow-sm p-4 space-y-3.5 animate-guess-win">
            <div className="text-center border-b border-slate-100 pb-3">
              <div className="font-display text-3xl font-bold text-[#173F7A]">
                {totalScore.toLocaleString('es-MX')}{' '}
                <span className="text-sm font-sans font-medium text-slate-400">
                  / {maxScore.toLocaleString('es-MX')} pts
                </span>
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                Total real: <strong className="text-slate-900">{formatMxnFixed(runningRealTotal)}</strong>
                {rules.showMondayDiscount && (
                  <span className="text-emerald-700 font-semibold">
                    {' '}· Lunes: {formatMxnFixed(runningMondayTotal)}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              {completedRounds.map((r, idx) => (
                <div
                  key={r.item.id}
                  className="flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg bg-slate-50 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-800 truncate">
                      {idx + 1}. {r.item.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tú: {formatMxn(r.guess)} · Real:{' '}
                      <strong className="text-slate-800">{formatMxnFixed(r.item.price)}</strong>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded shrink-0 ${
                      r.tier === 'exact' || r.tier === 'win'
                        ? 'bg-emerald-500 text-white'
                        : r.tier === 'very-close'
                          ? 'bg-orange-500 text-white'
                          : r.tier === 'close'
                            ? 'bg-amber-400 text-slate-900'
                            : 'bg-rose-500 text-white'
                    }`}
                  >
                    +{r.score}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 pt-1 text-center">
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
                onClick={onSwitchToClassic}
                className="w-full py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider text-white cursor-pointer hover:opacity-90 transition-opacity shadow-2xs"
                style={{ backgroundColor: theme.primary }}
              >
                Ir a Modo Clásico →
              </button>

              <NextGameCard currentGameId={config.id} />

              <div className="pt-2.5 border-t border-slate-100 space-y-1.5">
                {!isPractice && (
                  <p className="text-[11px] font-medium text-slate-500">
                    Mientras esperas, prueba otra caja de la tienda:
                  </p>
                )}
                <button
                  type="button"
                  onClick={onNewPractice}
                  className="w-full py-2.5 px-3 rounded-lg text-xs font-bold text-amber-950 bg-amber-50 border border-amber-300 hover:bg-amber-100/80 transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  <span>🎲</span>
                  <span>Probar otra caja al azar (5)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mini registradora acompañante abajo a la derecha */}
      <CashRegister
        theme={theme}
        dayNumber={dayNumber}
        dateStr={dateStr}
        isPractice={isPractice}
        lcdTopLeft={`RND ${Math.min(completedRounds.length + (isFinished ? 0 : 1), items.length)}/${items.length}`}
        lcdBottomLeft="TOTAL"
        lcdAmount={runningRealTotal}
        lines={receiptLines}
        footerTotal={isFinished ? runningRealTotal : null}
      />
    </div>
  );
};
