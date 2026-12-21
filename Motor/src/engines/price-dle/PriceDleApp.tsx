import { trackGameEnd } from '../shared/track';
import React, { useEffect, useMemo, useState } from 'react';
import { useModalFocus } from '../shared/useModalFocus';
import type { GameConfig, PriceCatalog } from '../../../configuracion/types';
import {
  getDayNumber,
  getDefaultStats,
  getTodayDateStr,
  pickDailyCheckoutItems,
  pickDailyClassicItem,
  type GameMode,
  type GuessResult,
  type PlayerStats,
  type SavedDayState,
} from './gameLogic';
import { CheckoutMode } from './CheckoutMode';
import { ClassicMode } from './ClassicMode';
import { DoctorMascot } from './pharmacyUi';
import { playRegisterBeep } from './sound';
import { NextGameModal, shouldSuggestNextGame } from '../shared/NextGameModal';
import { freshSeed, loadRecent, pushRecent } from '../shared/randomSeed';

type HelpScope = 'both' | GameMode;

const HELP_SESSION_TTL_MS = 30 * 60 * 1000;

interface PriceDleAppProps {
  config: GameConfig;
  catalog: PriceCatalog;
}

export const PriceDleApp: React.FC<PriceDleAppProps> = ({ config, catalog }) => {
  const theme = config.theme!;
  const rules = config.rules!;

  const todayStr = useMemo(() => getTodayDateStr(rules.timezone), [rules.timezone]);
  const dayNumber = useMemo(
    () => getDayNumber(todayStr, rules.launchDate),
    [todayStr, rules.launchDate]
  );

  // Modo Clásico primero por defecto
  const [mode, setMode] = useState<GameMode>('classic');
  const [hasSelectedMode, setHasSelectedMode] = useState(false);
  const [helpScope, setHelpScope] = useState<HelpScope>('both');
  const [practiceSeed, setPracticeSeed] = useState<string | null>(null);
  const [practiceExclude, setPracticeExclude] = useState<string[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  // Solo se abre al entrar si no hay sesión activa de los últimos 30 minutos ni actividad hoy
  const [showHelp, setShowHelp] = useState(false);
  const [showStats, setShowStats] = useState(false);

  const [dayState, setDayState] = useState<SavedDayState>({
    classic: { guesses: [], status: 'playing' },
    checkout: { guesses: [], status: 'playing' },
  });

  const [practiceClassic, setPracticeClassic] = useState<{
    guesses: number[];
    status: 'playing' | 'won' | 'lost';
  }>({ guesses: [], status: 'playing' });
  const [practiceCheckoutGuesses, setPracticeCheckoutGuesses] = useState<number[]>([]);

  const [stats, setStats] = useState<PlayerStats>(getDefaultStats);
  const [hydrated, setHydrated] = useState(false);
  const [showNextGame, setShowNextGame] = useState(false);
  // Semilla del reto del día: la fecha (zona de México), igual para todos los jugadores
  const [session, setSession] = useState<{ seed: string; exclude: string[] }>({
    seed: getTodayDateStr(config.rules!.timezone),
    exclude: [],
  });

  const dayStorageKey = `${config.id}:day:${todayStr}`;
  const statsStorageKey = `${config.id}:stats:v1`;
  const soundStorageKey = `${config.id}:sound:v1`;
  const helpSessionKey = `${config.id}:help-session:v1`;
  const recentKey = `${config.id}:recent:v1`;

  const touchHelpSession = () => {
    try {
      localStorage.setItem(helpSessionKey, String(Date.now()));
    } catch {
      // ignore
    }
  };

  const dismissHelp = () => {
    setShowHelp(false);
    touchHelpSession();
  };

  useModalFocus(
    showNextGame ? 'next' : showHelp ? 'help' : showStats ? 'stats' : null,
    () => (showNextGame ? setShowNextGame(false) : showHelp ? dismissHelp() : setShowStats(false))
  );

  useEffect(() => {
    try {
      let parsedDay: SavedDayState | null = null;
      const savedDay = localStorage.getItem(dayStorageKey);
      if (savedDay) {
        parsedDay = JSON.parse(savedDay);
        if (parsedDay) setDayState(parsedDay);
      }
      const hadProgress =
        (parsedDay?.classic?.guesses?.length ?? 0) > 0 ||
        (parsedDay?.checkout?.guesses?.length ?? 0) > 0;
      // El reto del día es igual para todos (semilla = fecha). Solo se respeta una semilla guardada
      // si ya hay una partida en curso con ella (progreso de antes de volver al reto diario).
      if (parsedDay?.seed && hadProgress) {
        setSession({ seed: parsedDay.seed, exclude: parsedDay.exclude ?? [] });
      }
      const savedStats = localStorage.getItem(statsStorageKey);
      if (savedStats) setStats({ ...getDefaultStats(), ...JSON.parse(savedStats) });
      const savedSound = localStorage.getItem(soundStorageKey);
      if (savedSound !== null) setSoundEnabled(savedSound === '1');

      const lastActive = Number(localStorage.getItem(helpSessionKey) || 0);
      const sessionActive =
        Number.isFinite(lastActive) && Date.now() - lastActive < HELP_SESSION_TTL_MS;
      const hasActivityToday =
        (parsedDay?.classic?.guesses?.length ?? 0) > 0 ||
        (parsedDay?.checkout?.guesses?.length ?? 0) > 0;

      if (!sessionActive && !hasActivityToday) {
        setShowHelp(true);
      } else {
        touchHelpSession();
      }
    } catch {
      setShowHelp(true);
    } finally {
      setHydrated(true);
    }
  }, [dayStorageKey, statsStorageKey, soundStorageKey, helpSessionKey, recentKey]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowHelp((wasOpen) => {
          if (wasOpen) touchHelpSession();
          return false;
        });
        setShowStats(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helpSessionKey]);

  const selectMode = (nextMode: GameMode, closeModal = false) => {
    playRegisterBeep(soundEnabled);
    setMode(nextMode);
    setHasSelectedMode(true);
    setHelpScope(nextMode);
    if (closeModal) dismissHelp();
  };

  const openHelpButton = () => {
    setHelpScope(hasSelectedMode ? mode : 'both');
    setShowHelp(true);
  };

  const saveDayState = (next: SavedDayState) => {
    const withSeed: SavedDayState = {
      ...next,
      seed: next.seed ?? session.seed,
      exclude: next.exclude ?? session.exclude,
    };
    setDayState(withSeed);
    try {
      localStorage.setItem(dayStorageKey, JSON.stringify(withSeed));
    } catch {
      // ignore
    }
  };

  const saveStats = (next: PlayerStats) => {
    setStats(next);
    try {
      localStorage.setItem(statsStorageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) playRegisterBeep(true);
    try {
      localStorage.setItem(soundStorageKey, next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const activeSeed = practiceSeed ?? session.seed;
  const isPractice = practiceSeed !== null;
  // En práctica (modo al azar) se evitan los productos vistos hace poco; el reto del día no excluye nada
  const exclude = isPractice ? practiceExclude : session.exclude;

  const classicItem = useMemo(
    () => pickDailyClassicItem(catalog.items, config.id, activeSeed, exclude),
    [catalog.items, config.id, activeSeed, exclude]
  );

  const checkoutItems = useMemo(
    () =>
      pickDailyCheckoutItems(
        catalog.items,
        config.id,
        activeSeed,
        rules.checkoutRounds,
        classicItem.id,
        exclude
      ),
    [catalog.items, config.id, activeSeed, rules.checkoutRounds, classicItem.id, exclude]
  );

  const activeCheckoutGuesses = isPractice
    ? practiceCheckoutGuesses
    : (dayState.checkout?.guesses ?? []);

  const startPractice = () => {
    playRegisterBeep(soundEnabled);
    touchHelpSession();
    setPracticeExclude(loadRecent(recentKey));
    setPracticeSeed(`practice-${freshSeed()}`);
    setPracticeClassic({ guesses: [], status: 'playing' });
    setPracticeCheckoutGuesses([]);
  };

  const backToDaily = () => {
    playRegisterBeep(soundEnabled);
    setPracticeSeed(null);
  };

  const suggestNextGame = () => {
    if (isPractice || !shouldSuggestNextGame(config.id, todayStr)) return;
    window.setTimeout(() => setShowNextGame(true), 1600);
  };

  const handleClassicGuess = (guess: number, result: GuessResult) => {
    setHasSelectedMode(true);
    touchHelpSession();
    if (isPractice) {
      const nextGuesses = [...practiceClassic.guesses, guess];
      const nextStatus = result.isWin
        ? 'won'
        : nextGuesses.length >= rules.classicMaxGuesses
          ? 'lost'
          : 'playing';
      setPracticeClassic({ guesses: nextGuesses, status: nextStatus });
      if (nextStatus !== 'playing') {
        trackGameEnd({
          game: 'simidle',
          mode: 'classic',
          practice: true,
          won: nextStatus === 'won',
          attempts: nextGuesses.length,
        });
      }
      return;
    }

    const current = dayState.classic ?? { guesses: [], status: 'playing' };
    if (current.status !== 'playing') return;

    const nextGuesses = [...current.guesses, guess];
    const nextStatus = result.isWin
      ? 'won'
      : nextGuesses.length >= rules.classicMaxGuesses
        ? 'lost'
        : 'playing';

    if (current.guesses.length === 0) pushRecent(recentKey, [classicItem.id]);
    saveDayState({
      ...dayState,
      classic: { guesses: nextGuesses, status: nextStatus },
    });

    if (nextStatus !== 'playing') {
      trackGameEnd({
        game: 'simidle',
        mode: 'classic',
        practice: false,
        won: nextStatus === 'won',
        attempts: nextGuesses.length,
      });
      suggestNextGame();
      const nextStats: PlayerStats = {
        ...stats,
        classicPlayed: stats.classicPlayed + 1,
        classicWon: stats.classicWon + (nextStatus === 'won' ? 1 : 0),
        classicStreak: nextStatus === 'won' ? stats.classicStreak + 1 : 0,
        classicMaxStreak:
          nextStatus === 'won'
            ? Math.max(stats.classicMaxStreak, stats.classicStreak + 1)
            : stats.classicMaxStreak,
        lastClassicWinDate: nextStatus === 'won' ? todayStr : stats.lastClassicWinDate,
        guessDistribution: {
          ...stats.guessDistribution,
          ...(nextStatus === 'won'
            ? {
                [nextGuesses.length]: (stats.guessDistribution[nextGuesses.length] || 0) + 1,
              }
            : {}),
        },
      };
      saveStats(nextStats);
    }
  };

  const handleCheckoutRound = (
    guess: number,
    _score: number,
    isLastRound: boolean,
    totalScore: number
  ) => {
    setHasSelectedMode(true);
    touchHelpSession();
    if (isPractice) {
      setPracticeCheckoutGuesses((prev) => [...prev, guess]);
      if (isLastRound) {
        trackGameEnd({ game: 'simidle', mode: 'checkout', practice: true, attempts: practiceCheckoutGuesses.length + 1, score: totalScore });
      }
      return;
    }

    const current = dayState.checkout ?? { guesses: [], status: 'playing' };
    if (current.status === 'finished') return;

    const nextGuesses = [...current.guesses, guess];
    const nextStatus = isLastRound ? 'finished' : 'playing';

    if (current.guesses.length === 0) pushRecent(recentKey, checkoutItems.map((i) => i.id));
    saveDayState({
      ...dayState,
      checkout: { guesses: nextGuesses, status: nextStatus },
    });

    if (isLastRound) {
      trackGameEnd({ game: 'simidle', mode: 'checkout', practice: false, attempts: nextGuesses.length, score: totalScore });
      suggestNextGame();
      const nextStats: PlayerStats = {
        ...stats,
        checkoutPlayed: stats.checkoutPlayed + 1,
        checkoutBestScore: Math.max(stats.checkoutBestScore, totalScore),
        checkoutTotalScore: stats.checkoutTotalScore + totalScore,
      };
      saveStats(nextStats);
    }
  };

  const dailyClassicDone = dayState.classic?.status && dayState.classic.status !== 'playing';
  const dailyCheckoutDone = dayState.checkout?.status === 'finished';

  return (
    <div className="w-full max-w-2xl mx-auto px-4 pt-3 pb-10">
      {/* Header minimalista estilo -dle con identidad Simi */}
      <header>
        <div className="flex items-center justify-between border-b border-slate-300 pb-2">
          <div className="flex items-center gap-1 w-20">
            <button
              type="button"
              onClick={openHelpButton}
              aria-label="Cómo jugar"
              title="Cómo jugar"
              className="w-8 h-8 rounded-md text-slate-700 hover:bg-sky-100/80 font-bold text-base cursor-pointer flex items-center justify-center transition-colors"
            >
              ?
            </button>
            <button
              type="button"
              onClick={isPractice ? backToDaily : startPractice}
              aria-label={isPractice ? 'Volver al reto diario' : 'Modo práctica'}
              title={isPractice ? 'Volver al reto de hoy' : 'Práctica aleatoria'}
              className={`w-8 h-8 rounded-md text-sm cursor-pointer flex items-center justify-center transition-colors ${
                isPractice
                  ? 'bg-amber-200 text-amber-950'
                  : 'text-slate-700 hover:bg-sky-100/80'
              }`}
            >
              {isPractice ? '📅' : '🎲'}
            </button>
          </div>

          <div className="flex items-center gap-2 select-none">
            {theme.showDoctorMascot && <DoctorMascot className="w-7 h-7 shrink-0" />}
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-wide leading-none uppercase">
              {theme.logoParts.map((part, i) => (
                <span key={i} style={{ color: part.color }}>
                  {part.text}
                </span>
              ))}
            </h1>
          </div>

          <div className="flex items-center justify-end gap-1 w-20">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Silenciar' : 'Activar sonido'}
              title={soundEnabled ? 'Sonido activado' : 'Sonido desactivado'}
              className="w-8 h-8 rounded-md text-slate-700 hover:bg-sky-100/80 text-sm cursor-pointer flex items-center justify-center transition-colors"
            >
              {soundEnabled ? '🔊' : '🔇'}
            </button>
            <button
              type="button"
              onClick={() => setShowStats(true)}
              aria-label="Estadísticas"
              title="Estadísticas"
              className="w-8 h-8 rounded-md text-slate-700 hover:bg-sky-100/80 text-sm cursor-pointer flex items-center justify-center transition-colors"
            >
              📊
            </button>
          </div>
        </div>

        {/* Pestañas limpias: CLÁSICO primero, MOSTRADOR segundo */}
        <nav className="flex justify-center gap-8 pt-2 text-xs font-bold tracking-widest uppercase">
          <button
            type="button"
            onClick={() => selectMode('classic')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer ${
              mode === 'classic'
                ? 'border-[#0095DA] text-[#173F7A]'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            Clásico {!isPractice && dailyClassicDone ? '✓' : ''}
          </button>

          <button
            type="button"
            onClick={() => selectMode('checkout')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer ${
              mode === 'checkout'
                ? 'border-[#0095DA] text-[#173F7A]'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            Mostrador {!isPractice && dailyCheckoutDone ? '✓' : ''}
          </button>
        </nav>
      </header>

      {isPractice && (
        <div className="mt-3 text-center">
          <span className="inline-flex items-center gap-2 bg-amber-100/90 border border-amber-300 text-amber-900 rounded-full px-3 py-0.5 text-[11px] font-semibold">
            <span>🎲 Modo práctica</span>
            <button
              type="button"
              onClick={backToDaily}
              className="underline font-bold cursor-pointer"
            >
              Volver a hoy
            </button>
          </span>
        </div>
      )}

      {/* Tablero principal */}
      <main key={mode} className={`animate-reveal mt-6 ${hydrated ? 'opacity-100 transition-opacity' : 'opacity-95'}`}>
        {!hydrated ? (
          // BUG-007: el HTML estático se compila otro día; no pintar producto hasta calcular el reto de hoy en el cliente.
          <div role="status" aria-live="polite" className="min-h-[24rem] rounded-2xl bg-white/60 p-8 text-center text-sm text-slate-600">
            Preparando el reto de hoy…
          </div>
        ) : mode === 'classic' ? (
          <ClassicMode
            config={config}
            item={classicItem}
            dayNumber={dayNumber}
            dateStr={todayStr}
            isPractice={isPractice}
            guesses={isPractice ? practiceClassic.guesses : (dayState.classic?.guesses ?? [])}
            status={isPractice ? practiceClassic.status : (dayState.classic?.status ?? 'playing')}
            streak={stats.classicStreak}
            soundEnabled={soundEnabled}
            onSubmitGuess={handleClassicGuess}
            onSwitchToCheckout={() => selectMode('checkout')}
            onNewPractice={startPractice}
          />
        ) : (
          <CheckoutMode
            config={config}
            items={checkoutItems}
            dayNumber={dayNumber}
            dateStr={todayStr}
            isPractice={isPractice}
            guesses={activeCheckoutGuesses}
            soundEnabled={soundEnabled}
            onSubmitRound={handleCheckoutRound}
            onSwitchToClassic={() => selectMode('classic')}
            onNewPractice={startPractice}
          />
        )}
      </main>

      {showNextGame && (
        <NextGameModal currentGameId={config.id} onClose={() => setShowNextGame(false)} />
      )}

      {/* Modal de instrucciones: Ambos modos al entrar -> Personalizado al elegir modo */}
      {showHelp && (
        <div
          className="animate-backdrop fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={dismissHelp}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-modal-title"
            className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full p-5 text-xs text-slate-700 relative animate-card-swap"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={dismissHelp}
              aria-label="Cerrar instrucciones"
              className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 font-bold text-sm cursor-pointer flex items-center justify-center transition-colors"
            >
              ✕
            </button>

            <div className="flex items-center gap-2 mb-3">
              {theme.showDoctorMascot && <DoctorMascot className="w-7 h-7 shrink-0" />}
              <h2
                id="help-modal-title"
                className="font-display text-lg font-bold uppercase text-[#173F7A]"
              >
                {helpScope === 'both'
                  ? '¿Cómo jugar?'
                  : helpScope === 'classic'
                    ? 'Modo Clásico'
                    : 'Modo Mostrador'}
              </h2>
            </div>

            {helpScope === 'both' && (
              <>
                <p className="text-slate-600 leading-relaxed mb-3">
                  Adivina el <strong>precio regular en pesos (MXN)</strong> de productos reales.
                  Elige tu modo o tacha esta ventana para empezar:
                </p>

                <div className="space-y-2 mb-3.5">
                  <button
                    type="button"
                    onClick={() => selectMode('classic', true)}
                    className="w-full text-left p-2.5 rounded-lg border border-sky-200 bg-sky-50/50 hover:bg-sky-100/60 transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-[#173F7A] flex items-center justify-between">
                      <span>💊 1. Clásico</span>
                      <span className="text-[10px] text-[#0077B6] uppercase">6 intentos →</span>
                    </div>
                    <p className="text-slate-600 mt-0.5 leading-snug">
                      Un solo producto con pistas de <strong>⬆️ Más caro</strong> o{' '}
                      <strong>⬇️ Más barato</strong> hasta darle al precio (±5%).
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectMode('checkout', true)}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-sky-200 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-[#173F7A] flex items-center justify-between">
                      <span>🧾 2. Mostrador</span>
                      <span className="text-[10px] text-[#0077B6] uppercase">5 rondas →</span>
                    </div>
                    <p className="text-slate-600 mt-0.5 leading-snug">
                      5 productos seguidos (1 intento por producto) sumando hasta{' '}
                      <strong>5,000 pts</strong> en el ticket.
                    </p>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-2 mb-3.5 text-[11px] font-bold text-center">
                  <span className="text-emerald-600">🟩 Acierto</span>
                  <span className="text-orange-600">🟧 ¡Muy cerca!</span>
                  <span className="text-amber-600">🟨 Tibio</span>
                  <span className="text-rose-600">🟥 Lejos</span>
                </div>

                <button
                  type="button"
                  onClick={dismissHelp}
                  className="w-full py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white cursor-pointer hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: theme.bannerBg }}
                >
                  ¡A jugar!
                </button>

                <p className="mt-3 text-[10px] leading-snug text-slate-400 text-center">
                  Precios referenciales en MXN (pueden variar por sucursal o promoción). Proyecto
                  independiente no afiliado ·{' '}
                  <a href="/aviso-legal" className="underline hover:text-[#0095DA]">
                    Aviso legal
                  </a>
                </p>
              </>
            )}

            {helpScope === 'classic' && (
              <>
                <p className="text-slate-600 leading-relaxed mb-3">
                  Tienes <strong>{rules.classicMaxGuesses} intentos</strong> para adivinar el precio
                  regular en MXN del producto del día.
                </p>

                {/* Ejemplo visual rápido de filas Clásico */}
                <div className="space-y-1.5 mb-3.5 bg-slate-50 border border-slate-100 rounded-lg p-2.5">
                  <div className="h-8 rounded border border-rose-200 bg-white flex items-center justify-between px-2.5 text-[11px]">
                    <span className="font-mono font-bold text-[#173F7A]">$20</span>
                    <span className="px-2 py-0.5 rounded font-bold bg-rose-500 text-white">
                      ⬆️⬆️ Más caro
                    </span>
                  </div>
                  <div className="h-8 rounded border border-orange-300 bg-orange-50/40 flex items-center justify-between px-2.5 text-[11px]">
                    <span className="font-mono font-bold text-[#173F7A]">$48</span>
                    <span className="px-2 py-0.5 rounded font-bold bg-orange-500 text-white">
                      🔥⬇️ Más barato · ¡Muy cerca!
                    </span>
                  </div>
                  <div className="h-8 rounded border border-emerald-400 bg-emerald-50/50 flex items-center justify-between px-2.5 text-[11px]">
                    <span className="font-mono font-bold text-[#173F7A]">$44</span>
                    <span className="px-2 py-0.5 rounded font-bold bg-emerald-500 text-white">
                      ✅ ¡Acertaste!
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 mb-3.5">
                  Ganas al quedar dentro de <strong>±5%</strong> (mínimo ±$
                  {rules.winMinToleranceMxn} MXN).
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHelpScope('both')}
                    className="py-2 px-3 rounded-lg font-semibold text-xs text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    Ver ambos
                  </button>
                  <button
                    type="button"
                    onClick={dismissHelp}
                    className="flex-1 py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white cursor-pointer hover:opacity-90"
                    style={{ backgroundColor: theme.bannerBg }}
                  >
                    Jugar Clásico
                  </button>
                </div>
              </>
            )}

            {helpScope === 'checkout' && (
              <>
                <p className="text-slate-600 leading-relaxed mb-3">
                  Pasan <strong>{rules.checkoutRounds} productos</strong> por la caja. Tienes{' '}
                  <strong>1 solo intento</strong> por producto para sumar hasta{' '}
                  <strong>5,000 puntos</strong>.
                </p>

                <div className="space-y-2 mb-3.5 bg-slate-50 border border-slate-100 rounded-lg p-3 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-700">🟩 Acierto (±5%)</span>
                    <strong className="font-mono text-emerald-700">920 – 1,000 pts</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-700">🟧 ¡Muy cerca! (±10%)</span>
                    <strong className="font-mono text-orange-600">810 – 900 pts</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-700">🟨 Tibio (±25%)</span>
                    <strong className="font-mono text-amber-700">675 – 809 pts</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-700">🟥 Lejos (&gt;25%)</span>
                    <strong className="font-mono text-rose-600">0 – 674 pts</strong>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 mb-3.5">
                  Cada artículo se imprime en el ticket junto a tu acumulado real.
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHelpScope('both')}
                    className="py-2 px-3 rounded-lg font-semibold text-xs text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    Ver ambos
                  </button>
                  <button
                    type="button"
                    onClick={dismissHelp}
                    className="flex-1 py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white cursor-pointer hover:opacity-90"
                    style={{ backgroundColor: theme.bannerBg }}
                  >
                    Jugar Mostrador
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal limpio de estadísticas */}
      {showStats && (
        <div
          className="animate-backdrop fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setShowStats(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full p-5 text-xs text-slate-700 relative space-y-4 animate-card-swap"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowStats(false)}
              aria-label="Cerrar estadísticas"
              className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 font-bold text-sm cursor-pointer flex items-center justify-center transition-colors"
            >
              ✕
            </button>

            <h3 className="font-display text-lg font-bold uppercase text-[#173F7A]">
              Estadísticas
            </h3>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="font-display text-xl font-bold text-[#173F7A]">
                  {stats.classicPlayed}
                </div>
                <div className="text-[10px] text-slate-500">Jugados</div>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="font-display text-xl font-bold text-[#173F7A]">
                  {stats.classicPlayed > 0
                    ? Math.round((stats.classicWon / stats.classicPlayed) * 100)
                    : 0}
                  %
                </div>
                <div className="text-[10px] text-slate-500">Victoria</div>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="font-display text-xl font-bold text-[#E30613]">
                  {stats.classicStreak}
                </div>
                <div className="text-[10px] text-slate-500">Racha</div>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="font-display text-xl font-bold text-[#0077B6]">
                  {stats.checkoutBestScore.toLocaleString('es-MX')}
                </div>
                <div className="text-[10px] text-slate-500">Mejor Caja</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Intentos (Clásico)
              </div>
              {[1, 2, 3, 4, 5, 6].map((n) => {
                const count = stats.guessDistribution[n] || 0;
                const maxVal = Math.max(1, ...Object.values(stats.guessDistribution));
                const widthPct = Math.max(8, Math.round((count / maxVal) * 100));
                return (
                  <div key={n} className="flex items-center gap-2">
                    <span className="w-3 font-mono font-bold text-slate-500">{n}</span>
                    <div className="flex-1 bg-slate-100 rounded h-4 overflow-hidden">
                      <div
                        className="h-full px-1.5 flex items-center justify-end text-white font-bold text-[10px]"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: count > 0 ? theme.bannerBg : '#cbd5e1',
                        }}
                      >
                        {count}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
