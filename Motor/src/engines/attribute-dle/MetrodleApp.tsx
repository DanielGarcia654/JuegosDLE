import { trackGameEnd, trackGameStart } from '../shared/track';
import React, { useEffect, useMemo, useState } from 'react';
import type { GameConfig, MetroCatalog, MetroStation } from '../../../configuracion/types';
import { getDayNumber, getTodayDateStr } from '../price-dle/gameLogic';
import { SharePanel } from '../price-dle/SharePanel';
import { playCashRegisterWin, playCloseBeep, playMissBeep, playRegisterBeep } from '../price-dle/sound';
import {
  buildMetroShareText,
  evaluateMetroGuess,
  expireStreaks,
  heatLevel,
  METRO_BLUR_MAX_GUESSES,
  METRO_HEAT_MAX_GUESSES,
  getDefaultMetroStats,
  METRO_CLASSIC_MAX_GUESSES,
  METRO_LAUNCH_DATE,
  METRO_RADAR_MAX_GUESSES,
  METRO_TIMEZONE,
  pickDailyMetroStation,
  type MatchStatus,
  type MetroGameMode,
  type MetroGuessEval,
  type MetroPlayerStats,
  type MetroSavedDayState,
} from './metroLogic';
import { IconReveal } from './IconReveal';
import { ICONS, ICONS_FROM } from './stationIcons';
import { HeatMap } from './HeatMap';
import { LinePill, MetroLogo } from './MetroLogo';
import { StationFacts, StationGuide } from './StationGuide';
import { StationSearchInput } from './StationSearchInput';
import { TipLink } from '../shared/TipLink';
import { NextGameCard } from '../shared/NextGameCard';
import { NextGameModal, shouldSuggestNextGame } from '../shared/NextGameModal';
import { freshSeed, loadRecent, pushRecent } from '../shared/randomSeed';
import { useModalFocus } from '../shared/useModalFocus';

const BEARING_NAMES: Record<string, string> = {
  N: 'norte',
  NE: 'noreste',
  E: 'este',
  SE: 'sureste',
  S: 'sur',
  SO: 'suroeste',
  O: 'oeste',
  NO: 'noroeste',
};

type HelpScope = 'both' | MetroGameMode;

const MODE_ORDER: MetroGameMode[] = ['classic', 'radar', 'heat', 'blur'];
const MODE_LABEL: Record<MetroGameMode, string> = {
  classic: 'Clásico 🚇',
  radar: 'Radar 🧭',
  heat: 'Papa caliente 🥔',
  blur: 'Difuso 📸',
};
const MAX_GUESSES: Record<MetroGameMode, number> = {
  classic: METRO_CLASSIC_MAX_GUESSES,
  radar: METRO_RADAR_MAX_GUESSES,
  heat: METRO_HEAT_MAX_GUESSES,
  blur: METRO_BLUR_MAX_GUESSES,
};
const NO_PRACTICE: Record<MetroGameMode, string[]> = { classic: [], radar: [], heat: [], blur: [] };

const HELP_SESSION_TTL_MS = 30 * 60 * 1000;

interface MetrodleAppProps {
  config: GameConfig;
  catalog: MetroCatalog;
  /** Ruta de la ficha por id de estación (solo las que ya tienen). */
  stationPages?: Record<string, string>;
}

/** Icono de la barra del juego: línea gris en celular (menos color), emoji desde `sm`. */
const BarIcon: React.FC<{ emoji: string; d: string }> = ({ emoji, d }) => (
  <>
    <svg viewBox="0 0 24 24" className="h-5 w-5 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
    <span className="max-sm:hidden">{emoji}</span>
  </>
);
const ICON = {
  dice: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4',
  sound: 'M11 5 6.5 9H3v6h3.5L11 19zM15.5 9a4 4 0 0 1 0 6M18.5 6a8.5 8.5 0 0 1 0 12',
  mute: 'M11 5 6.5 9H3v6h3.5L11 19zM16 9.5l5 5M21 9.5l-5 5',
  stats: 'M5 20v-7M12 20V5M19 20v-10',
};

function cellBg(status: MatchStatus): string {
  if (status === 'exact') return 'bg-emerald-500 text-white border-emerald-600';
  if (status === 'partial') return 'bg-amber-400 text-stone-900 border-amber-500';
  return 'bg-rose-500 text-white border-rose-600';
}

export const MetrodleApp: React.FC<MetrodleAppProps> = ({ config, catalog, stationPages = {} }) => {
  const todayStr = useMemo(() => getTodayDateStr(METRO_TIMEZONE), []);
  const dayNumber = useMemo(() => getDayNumber(todayStr, METRO_LAUNCH_DATE), [todayStr]);

  const stationById = useMemo(() => {
    const m = new Map<string, MetroStation>();
    for (const s of catalog.stations) m.set(s.id, s);
    return m;
  }, [catalog.stations]);

  const [mode, setMode] = useState<MetroGameMode>('classic');
  const [hasSelectedMode, setHasSelectedMode] = useState(false);
  const [helpScope, setHelpScope] = useState<HelpScope>('both');
  const [practiceSeed, setPracticeSeed] = useState<string | null>(null);
  const [practiceExclude, setPracticeExclude] = useState<string[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [lastGuessSeq, setLastGuessSeq] = useState(0);

  const [dayState, setDayState] = useState<MetroSavedDayState>({
    classic: { guessIds: [], status: 'playing' },
    radar: { guessIds: [], status: 'playing' },
    heat: { guessIds: [], status: 'playing' },
    blur: { guessIds: [], status: 'playing' },
  });
  const [practiceIds, setPracticeIds] = useState(NO_PRACTICE);
  const [stats, setStats] = useState<MetroPlayerStats>(getDefaultMetroStats);
  const [hydrated, setHydrated] = useState(false);
  const [showNextGame, setShowNextGame] = useState(false);
  // Semilla del reto del día: la fecha (zona de México), igual para todos los jugadores
  const [session, setSession] = useState<{ seed: string; exclude: string[] }>({
    seed: todayStr,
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
      let parsedDay: MetroSavedDayState | null = null;
      const savedDay = localStorage.getItem(dayStorageKey);
      if (savedDay) {
        parsedDay = JSON.parse(savedDay);
        if (parsedDay) setDayState(parsedDay);
      }
      const hadProgress = (['classic', 'radar', 'heat', 'blur'] as const).some(
        (m) => (parsedDay?.[m]?.guessIds?.length ?? 0) > 0
      );
      // El reto del día es igual para todos (semilla = fecha). Solo se respeta una semilla guardada
      // si ya hay una partida en curso con ella (progreso de antes de volver al reto diario).
      if (parsedDay?.seed && hadProgress) {
        setSession({ seed: parsedDay.seed, exclude: parsedDay.exclude ?? [] });
      }
      const savedStats = localStorage.getItem(statsStorageKey);
      if (savedStats) {
        setStats(
          expireStreaks({ ...getDefaultMetroStats(), ...JSON.parse(savedStats) }, todayStr)
        );
      }
      const savedSound = localStorage.getItem(soundStorageKey);
      if (savedSound !== null) setSoundEnabled(savedSound === '1');

      const lastActive = Number(localStorage.getItem(helpSessionKey) || 0);
      const sessionActive =
        Number.isFinite(lastActive) && Date.now() - lastActive < HELP_SESSION_TTL_MS;
      const hasActivityToday =
        (parsedDay?.classic?.guessIds?.length ?? 0) > 0 ||
        (parsedDay?.radar?.guessIds?.length ?? 0) > 0 ||
        (parsedDay?.heat?.guessIds?.length ?? 0) > 0 ||
        (parsedDay?.blur?.guessIds?.length ?? 0) > 0;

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
  }, [dayStorageKey, statsStorageKey, soundStorageKey, helpSessionKey, recentKey, todayStr]);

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

  const saveDayState = (next: MetroSavedDayState) => {
    const withSeed: MetroSavedDayState = {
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

  const saveStats = (next: MetroPlayerStats) => {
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

  const selectMode = (nextMode: MetroGameMode, closeModal = false) => {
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

  const isPractice = practiceSeed !== null;
  const activeSeed = practiceSeed ?? session.seed;

  // En práctica (modo al azar) se evitan las estaciones vistas hace poco; el reto del día no excluye nada
  const recent = isPractice ? practiceExclude : session.exclude;

  const classicTarget = useMemo(
    () => pickDailyMetroStation(catalog.stations, 'classic', activeSeed, [], recent),
    [catalog.stations, activeSeed, recent]
  );

  const radarTarget = useMemo(
    () => pickDailyMetroStation(catalog.stations, 'radar', activeSeed, [classicTarget.id], recent),
    [catalog.stations, activeSeed, classicTarget.id, recent]
  );

  const heatTarget = useMemo(
    () =>
      pickDailyMetroStation(
        catalog.stations,
        'heat',
        activeSeed,
        [classicTarget.id, radarTarget.id],
        recent
      ),
    [catalog.stations, activeSeed, classicTarget.id, radarTarget.id, recent]
  );

  const blurTarget = useMemo(
    () =>
      pickDailyMetroStation(
        catalog.stations.filter((s) => ICONS[s.id] && (ICONS_FROM[s.id] ?? '') <= todayStr),
        'blur',
        activeSeed,
        [classicTarget.id, radarTarget.id, heatTarget.id],
        recent
      ),
    [catalog.stations, activeSeed, classicTarget.id, radarTarget.id, heatTarget.id, recent]
  );

  const target = {
    classic: classicTarget,
    radar: radarTarget,
    heat: heatTarget,
    blur: blurTarget,
  }[mode];
  const maxGuesses = MAX_GUESSES[mode];
  const nextMode = MODE_ORDER[(MODE_ORDER.indexOf(mode) + 1) % MODE_ORDER.length];

  const activeGuessIds = isPractice ? practiceIds[mode] : (dayState[mode]?.guessIds ?? []);

  const evaluated: MetroGuessEval[] = useMemo(
    () =>
      activeGuessIds
        .map((id) => stationById.get(id))
        .filter((s): s is MetroStation => Boolean(s))
        .map((s) => evaluateMetroGuess(s, target)),
    [activeGuessIds, stationById, target]
  );

  const guessedSet = useMemo(() => new Set(activeGuessIds), [activeGuessIds]);
  const won = evaluated.some((e) => e.isWin);
  // El estado guardado manda: una derrota de hoy no se reabre si cambia el máximo de intentos.
  const lost =
    !won &&
    (evaluated.length >= maxGuesses ||
      (!isPractice && (dayState[mode]?.status ?? 'playing') !== 'playing'));
  const isFinished = won || lost;

  // Quien aún no gana en Clásico ve explicada la pista de rumbo (la que más descarta) en sus dos primeros intentos.
  const lastEval = evaluated[evaluated.length - 1];
  const showBearingTip =
    hydrated && mode === 'classic' && stats.classicWon === 0 && !isFinished && evaluated.length > 0 && evaluated.length <= 2;

  const startPractice = () => {
    playRegisterBeep(soundEnabled);
    touchHelpSession();
    setPracticeExclude(loadRecent(recentKey));
    setPracticeSeed(`practice-${freshSeed()}`);
    setPracticeIds(NO_PRACTICE);
  };

  const backToDaily = () => {
    playRegisterBeep(soundEnabled);
    setPracticeSeed(null);
  };

  const handleGuess = (station: MetroStation) => {
    if (isFinished || guessedSet.has(station.id)) return;
    setHasSelectedMode(true);
    touchHelpSession();
    setLastGuessSeq((s) => s + 1);

    const res = evaluateMetroGuess(station, target);
    const nextIds = [...activeGuessIds, station.id];
    const nextStatus: 'playing' | 'won' | 'lost' = res.isWin
      ? 'won'
      : nextIds.length >= maxGuesses
        ? 'lost'
        : 'playing';

    if (res.isWin) {
      playCashRegisterWin(soundEnabled);
    } else if (res.lines !== 'miss' || res.distanceKm <= 3) {
      playCloseBeep(soundEnabled);
    } else {
      playMissBeep(soundEnabled);
    }

    if (nextIds.length === 1) trackGameStart({ game: 'metrodle', mode, practice: isPractice });
    if (nextStatus !== 'playing') {
      trackGameEnd({
        game: 'metrodle',
        mode,
        practice: isPractice,
        won: nextStatus === 'won',
        attempts: nextIds.length,
      });
    }

    if (isPractice) {
      setPracticeIds({ ...practiceIds, [mode]: nextIds });
      return;
    }

    const nextDay: MetroSavedDayState = {
      ...dayState,
      [mode]: { guessIds: nextIds, status: nextStatus },
    };
    if (nextIds.length === 1) pushRecent(recentKey, [target.id]);
    saveDayState(nextDay);

    if (nextStatus !== 'playing') {
      if (shouldSuggestNextGame(config.id, todayStr)) {
        window.setTimeout(() => setShowNextGame(true), 1600);
      }
      if (mode === 'classic') {
        const nextStreak = nextStatus === 'won' ? stats.classicStreak + 1 : 0;
        saveStats({
          ...stats,
          classicPlayed: stats.classicPlayed + 1,
          classicWon: stats.classicWon + (nextStatus === 'won' ? 1 : 0),
          classicStreak: nextStreak,
          lastClassicWinDate: nextStatus === 'won' ? todayStr : stats.lastClassicWinDate,
          classicMaxStreak: Math.max(stats.classicMaxStreak, nextStreak),
          guessDistribution: {
            ...stats.guessDistribution,
            ...(nextStatus === 'won'
              ? { [nextIds.length]: (stats.guessDistribution[nextIds.length] || 0) + 1 }
              : {}),
          },
        });
      } else if (mode === 'blur') {
        saveStats({
          ...stats,
          blurPlayed: stats.blurPlayed + 1,
          blurWon: stats.blurWon + (nextStatus === 'won' ? 1 : 0),
          blurStreak: nextStatus === 'won' ? stats.blurStreak + 1 : 0,
          lastBlurWinDate: nextStatus === 'won' ? todayStr : stats.lastBlurWinDate,
        });
      } else if (mode === 'heat') {
        saveStats({
          ...stats,
          heatPlayed: stats.heatPlayed + 1,
          heatWon: stats.heatWon + (nextStatus === 'won' ? 1 : 0),
          heatStreak: nextStatus === 'won' ? stats.heatStreak + 1 : 0,
          lastHeatWinDate: nextStatus === 'won' ? todayStr : stats.lastHeatWinDate,
        });
      } else {
        saveStats({
          ...stats,
          radarPlayed: stats.radarPlayed + 1,
          radarWon: stats.radarWon + (nextStatus === 'won' ? 1 : 0),
          radarStreak: nextStatus === 'won' ? stats.radarStreak + 1 : 0,
          lastRadarWinDate: nextStatus === 'won' ? todayStr : stats.lastRadarWinDate,
        });
      }
    }
  };

  const dailyClassicDone = dayState.classic?.status && dayState.classic.status !== 'playing';
  const dailyRadarDone = dayState.radar?.status && dayState.radar.status !== 'playing';
  const dailyHeatDone = dayState.heat?.status && dayState.heat.status !== 'playing';
  const dailyBlurDone = dayState.blur?.status && dayState.blur.status !== 'playing';

  const baseShareText = buildMetroShareText({
    mode,
    dayNumber,
    won,
    evals: evaluated,
    maxGuesses,
    streak: {
      classic: stats.classicStreak,
      radar: stats.radarStreak,
      heat: stats.heatStreak,
      blur: stats.blurStreak,
    }[mode],
    domain: config.shareDomain,
  });

  // Mostrar el último intento arriba para que en móvil no haya que scrollear hacia abajo
  const reversedEvals = useMemo(() => [...evaluated].reverse(), [evaluated]);

  return (
    <div className="w-full max-w-2xl mx-auto px-4 pt-3 pb-20 sm:pb-10">
      {/* Header minimalista con personalidad Metro CDMX */}
      <header>
        <div className="flex items-center justify-between border-b border-stone-300 pb-2">
          <div className="flex items-center gap-1 w-20">
            <button
              type="button"
              onClick={openHelpButton}
              aria-label="Cómo jugar"
              title="Cómo jugar"
              className="w-8 h-8 rounded-md text-stone-700 hover:bg-orange-100/80 font-bold text-base cursor-pointer flex items-center justify-center transition-colors"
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
                  ? 'bg-orange-200 text-orange-950'
                  : 'text-stone-700 hover:bg-orange-100/80'
              }`}
            >
              {isPractice ? <BarIcon emoji="📅" d={ICON.calendar} /> : <BarIcon emoji="🎲" d={ICON.dice} />}
            </button>
          </div>

          <div className="flex items-center gap-2 select-none">
            <a href="/metrodle" tabIndex={-1} aria-hidden="true" className="shrink-0 max-sm:hidden transition-transform active:scale-95">
              <MetroLogo className="w-7 h-7" />
            </a>
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-wide leading-none uppercase text-center">
              <a href="/metrodle" title="Recargar Metrodle" className="block transition-transform active:scale-95">
                <span className="text-stone-900">METRO</span>
                <span className="text-[#FF6A00]">DLE</span>
              </a>{' '}
              <span className="mt-1 block font-sans text-[10px] sm:text-xs font-semibold normal-case leading-tight tracking-normal text-stone-600">
                Juego diario del Metro CDMX
              </span>
            </h1>
          </div>

          <div className="flex items-center justify-end gap-1 w-20">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Silenciar' : 'Activar sonido'}
              title={soundEnabled ? 'Sonido activado' : 'Sonido desactivado'}
              className="w-8 h-8 rounded-md text-stone-700 hover:bg-orange-100/80 text-sm cursor-pointer flex items-center justify-center transition-colors"
            >
              {soundEnabled ? <BarIcon emoji="🔊" d={ICON.sound} /> : <BarIcon emoji="🔇" d={ICON.mute} />}
            </button>
            <button
              type="button"
              onClick={() => setShowStats(true)}
              aria-label="Estadísticas"
              title="Estadísticas"
              className="w-8 h-8 rounded-md text-stone-700 hover:bg-orange-100/80 text-sm cursor-pointer flex items-center justify-center transition-colors"
            >
              <BarIcon emoji="📊" d={ICON.stats} />
            </button>
          </div>
        </div>

        {/* Pestañas: CLÁSICO primero, RADAR segundo */}
        <nav aria-label="Modos de juego" className="mx-auto mt-2.5 grid grid-cols-4 text-[11.5px] min-[360px]:text-[13px] font-bold whitespace-nowrap">
          <button
            type="button"
            onClick={() => selectMode('classic')}
            aria-current={mode === 'classic' ? 'true' : undefined}
            className={`relative pt-2 pb-2.5 transition-colors cursor-pointer after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:rounded-full not-first:before:absolute not-first:before:left-0 not-first:before:top-2.5 not-first:before:h-4 not-first:before:w-px not-first:before:bg-stone-300 ${
              mode === 'classic'
                ? 'text-stone-900 after:bg-[#FF6A00]'
                : 'text-stone-500 hover:text-stone-900 hover:after:bg-stone-300'
            }`}
          >
            Clásico {!isPractice && dailyClassicDone ? '✓' : ''}
          </button>

          <button
            type="button"
            onClick={() => selectMode('radar')}
            aria-current={mode === 'radar' ? 'true' : undefined}
            className={`relative pt-2 pb-2.5 transition-colors cursor-pointer after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:rounded-full not-first:before:absolute not-first:before:left-0 not-first:before:top-2.5 not-first:before:h-4 not-first:before:w-px not-first:before:bg-stone-300 ${
              mode === 'radar'
                ? 'text-stone-900 after:bg-[#FF6A00]'
                : 'text-stone-500 hover:text-stone-900 hover:after:bg-stone-300'
            }`}
          >
            Radar <span className="max-sm:hidden">🧭 </span>{!isPractice && dailyRadarDone ? '✓' : ''}
          </button>

          <button
            type="button"
            onClick={() => selectMode('heat')}
            aria-current={mode === 'heat' ? 'true' : undefined}
            className={`relative pt-2 pb-2.5 transition-colors cursor-pointer after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:rounded-full not-first:before:absolute not-first:before:left-0 not-first:before:top-2.5 not-first:before:h-4 not-first:before:w-px not-first:before:bg-stone-300 ${
              mode === 'heat'
                ? 'text-stone-900 after:bg-[#FF6A00]'
                : 'text-stone-500 hover:text-stone-900 hover:after:bg-stone-300'
            }`}
          >
            Caliente <span className="max-sm:hidden">🥔 </span>{!isPractice && dailyHeatDone ? '✓' : ''}
          </button>

          <button
            type="button"
            onClick={() => selectMode('blur')}
            aria-current={mode === 'blur' ? 'true' : undefined}
            className={`relative pt-2 pb-2.5 transition-colors cursor-pointer after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:rounded-full not-first:before:absolute not-first:before:left-0 not-first:before:top-2.5 not-first:before:h-4 not-first:before:w-px not-first:before:bg-stone-300 ${
              mode === 'blur'
                ? 'text-stone-900 after:bg-[#FF6A00]'
                : 'text-stone-500 hover:text-stone-900 hover:after:bg-stone-300'
            }`}
          >
            Difuso <span className="max-sm:hidden">📸 </span>{!isPractice && dailyBlurDone ? '✓' : ''}
          </button>
        </nav>
      </header>

      {isPractice && (
        <div className="mt-3 text-center">
          <span className="inline-flex items-center gap-2 bg-orange-100/90 border border-orange-300 text-orange-950 rounded-full px-3 py-0.5 text-[11px] font-semibold">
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

      {/* Área principal de juego */}
      <main className={`mt-4 sm:mt-5 space-y-4 ${hydrated ? 'opacity-100 transition-opacity' : 'opacity-95'}`}>
        {/* En celular, durante la partida, la guía es un enlace junto al contador de intentos */}
        <div className={isFinished ? '' : 'max-sm:hidden'}>
          <StationGuide catalog={catalog} />
        </div>

        <div key={mode} className="animate-reveal space-y-4">

        {!isFinished ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5 font-mono text-xs font-bold text-stone-700">
              <span>
                INTENTO {Math.min(evaluated.length + 1, maxGuesses)}/{maxGuesses}
              </span>
              <span className="font-sans sm:hidden">
                <StationGuide catalog={catalog} compact />
              </span>
              <span className="max-sm:hidden font-sans font-normal text-[11px] text-stone-500">
                {mode === 'classic'
                  ? `${catalog.totalStations} estaciones del STC`
                  : mode === 'radar'
                    ? 'Guíate por distancia y brújula'
                    : mode === 'heat'
                      ? 'Busca o toca el mapa'
                      : '¿Qué estación es?'}
              </span>
            </div>

            <StationSearchInput
              catalog={catalog}
              guessedIds={guessedSet}
              disabled={isFinished}
              onSelectStation={handleGuess}
            />
          </div>
        ) : (
          /* Tarjeta de fin de partida */
          <div
            className={`max-w-md mx-auto bg-white rounded-xl border border-orange-200 shadow-sm p-4 text-center space-y-2.5 ${
              won ? 'animate-guess-win' : 'animate-guess-far'
            }`}
          >
            <div className="text-xs font-bold text-stone-500 uppercase">
              {won ? `🎉 ¡Estación encontrada en ${evaluated.length}/${maxGuesses}!` : '🚇 La estación secreta era'}
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <div className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
                {target.name}
              </div>
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                {target.lines.map((l) => (
                  <LinePill key={l} lineId={l} meta={catalog.lineMeta[l]} size="sm" />
                ))}
              </div>
            </div>

            <StationFacts station={target} catalog={catalog} />

            {stationPages[target.id] && (
              <a href={stationPages[target.id]} className="block py-1 text-sm font-bold text-[#C2410C] underline">
                Conoce la historia de {target.name}
              </a>
            )}

            <div className="flex flex-col gap-2.5 pt-1">
              {!isPractice && (
                <SharePanel
                  baseShareText={baseShareText}
                  shareDomain={config.shareDomain}
                  timezone={METRO_TIMEZONE}
                  buttonColor="#C2410C"
                  nextMessage="Vuelve mañana para conocer la siguiente estación"
                  countdownColor="#EA580C"
                  boxClassName="bg-orange-50/80 border border-orange-200/80"
                  titleColor="#9A3412"
                />
              )}

              <button
                type="button"
                onClick={() => selectMode(nextMode)}
                className="w-full py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider text-white bg-stone-900 hover:bg-stone-800 cursor-pointer transition-colors shadow-2xs"
              >
                Ir a {MODE_LABEL[nextMode]} →
              </button>

              <NextGameCard currentGameId={config.id} />

              <div className="pt-2.5 border-t border-stone-100 space-y-1.5">
                {!isPractice && (
                  <p className="text-[11px] font-medium text-stone-500">
                    Mientras esperas, prueba otra estación de la red:
                  </p>
                )}
                <button
                  type="button"
                  onClick={startPractice}
                  className="w-full py-2.5 px-3 rounded-lg text-xs font-bold text-orange-950 bg-orange-50 border border-orange-300 hover:bg-orange-100/80 transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  <span>🎲</span>
                  <span>Probar otra estación al azar</span>
                </button>
                <TipLink className="w-full" />
              </div>
            </div>
          </div>
        )}

        {mode === 'heat' && (
          <>
            <HeatMap
              key={`${activeSeed}-heat`}
              catalog={catalog}
              guesses={evaluated}
              reveal={isFinished ? target : undefined}
              onPick={isFinished ? undefined : handleGuess}
            />
            <ul className="space-y-1.5">
              {reversedEvals.map((ev, idx) => {
                const heat = heatLevel(ev.distanceKm);
                const previous = reversedEvals[idx + 1];
                const trend =
                  !previous || ev.isWin
                    ? ''
                    : ev.distanceKm < previous.distanceKm
                      ? '🔥 Más caliente'
                      : ev.distanceKm > previous.distanceKm
                        ? '🧊 Más frío'
                        : 'Igual';
                return (
                  <li
                    key={ev.station.id}
                    className={`${ev.isWin ? 'animate-cell-hop' : 'animate-card-swap'} rounded-xl bg-white border border-stone-200 px-3 py-2 flex items-center justify-between gap-2 shadow-2xs`}
                  >
                    <span className="min-w-0 break-words text-sm leading-snug font-bold text-stone-800">
                      {evaluated.length - idx}. {ev.station.name}
                    </span>
                    <span className="flex items-center gap-2 shrink-0 text-[11px] font-bold">
                      <span className="text-stone-500">{trend}</span>
                      <span
                        className="rounded-lg px-2.5 py-1"
                        style={
                          ev.isWin
                            ? { backgroundColor: '#10b981', color: '#fff' }
                            : { backgroundColor: heat.color, color: heat.textColor }
                        }
                      >
                        {ev.isWin ? '🎯 ¡AQUÍ!' : heat.label}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {mode === 'blur' && (
          <>
            {hydrated ? (
            <IconReveal
              key={target.id}
              stationId={target.id}
              misses={evaluated.length}
              revealed={isFinished}
              borough={target.boroughs.join(' / ')}
            />
            ) : (
              <div className="max-w-[260px] mx-auto aspect-square rounded-full bg-stone-200 animate-pulse" aria-hidden="true" />
            )}
            <ul className="space-y-1.5">
              {reversedEvals.map((ev) => (
                <li
                  key={ev.station.id}
                  className={`${ev.isWin ? 'animate-cell-hop' : 'animate-card-swap'} rounded-xl bg-white border border-stone-200 px-3 py-2 flex items-center justify-between gap-2 shadow-2xs`}
                >
                  <span className="min-w-0 flex flex-col-reverse items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
                    <span className="flex items-center gap-1 shrink-0">
                      {ev.station.lines.map((l) => (
                        <LinePill key={l} lineId={l} meta={catalog.lineMeta[l]} />
                      ))}
                    </span>
                    <span className="min-w-0 break-words text-sm leading-snug font-bold text-stone-800">
                      {ev.station.name}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      ev.isWin
                        ? 'bg-emerald-500 text-white'
                        : ev.lines === 'miss'
                          ? 'bg-rose-500 text-white'
                          : 'bg-amber-400 text-stone-900'
                    }`}
                  >
                    {ev.isWin ? '🎯 ¡Esa es!' : ev.lines === 'miss' ? 'Otra línea' : 'Misma línea'}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* Tabla de pistas (Clásico) o Lista de Radar */}
        {mode === 'classic' && (
          <ul
            aria-label="Significado de los colores"
            className={`max-w-md mx-auto mb-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold text-stone-600 ${evaluated.length > 1 ? 'max-sm:hidden' : ''}`}
          >
            <li className="flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-emerald-500" aria-hidden="true" /> Verde: correcto
            </li>
            <li className="flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-amber-400" aria-hidden="true" /> Amarillo: cerca
            </li>
            <li className="flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-rose-500" aria-hidden="true" /> Rojo: equivocado
            </li>
          </ul>
        )}
        {showBearingTip && lastEval && (
          <p className="max-w-xl mx-auto mb-3 text-center text-balance text-[13px] leading-snug text-stone-700">
            Sigue el rumbo: desde {lastEval.station.name}, la secreta está a{' '}
            <strong className="text-stone-900">
              {lastEval.distanceKm} km hacia el {BEARING_NAMES[lastEval.compassLabel] ?? lastEval.compassLabel}
            </strong>{' '}
            {lastEval.compassArrow}
          </p>
        )}
        {mode === 'heat' || mode === 'blur' ? null : evaluated.length === 0 ? (
          <div className="max-w-md mx-auto text-center py-6 text-xs text-stone-400">
            {mode === 'classic'
              ? 'Escribe cualquier estación del Metro CDMX para revelar tus primeras pistas.'
              : 'Escribe una estación para ver a cuántos kilómetros y en qué dirección está el destino.'}
          </div>
        ) : mode === 'classic' ? (
          <div className="space-y-2.5">
            {/* Encabezados: en celular cada casilla lleva su etiqueta arriba, discreta y fuera del color, para que mande la pista */}
            <div className="hidden sm:grid grid-cols-6 gap-1.5 text-sm font-bold text-stone-900 text-center">
              {['Línea(s)', 'Profundidad', 'Alcaldía', 'Año', 'Afluencia', 'Rumbo'].map((name) => (
                // Rayita tenue solo entre columnas (ley de cierre): las delimita sin dibujar cajas
                <div
                  key={name}
                  className="relative not-first:before:absolute not-first:before:-left-1 not-first:before:inset-y-0.5 not-first:before:w-px not-first:before:bg-stone-300"
                >
                  {name}
                </div>
              ))}
            </div>

            {reversedEvals.map((ev, idx) => {
              const isNewest = idx === 0 && lastGuessSeq > 0;
              const levelArrow =
                ev.level.hint === 'exact' ? '' : ev.level.hint === 'higher' ? ' ⬇️' : ' ⬆️';
              const yearArrow =
                ev.year.hint === 'exact' ? '' : ev.year.hint === 'higher' ? ' ⬆️' : ' ⬇️';
              const popArrow =
                ev.popularity.hint === 'exact'
                  ? ''
                  : ev.popularity.hint === 'higher'
                    ? ' ⬆️'
                    : ' ⬇️';
              const cell =
                'relative mt-[1.125rem] sm:mt-0 rounded-lg border px-1.5 py-1 h-[4.25rem] flex flex-col items-center justify-center text-center font-bold leading-tight shadow-2xs sm:overflow-hidden';
              const label =
                'sm:hidden absolute inset-x-0 bottom-full mb-1 text-[11px] font-semibold leading-none text-stone-600';

              return (
                <div
                  key={`${ev.station.id}-${isNewest ? lastGuessSeq : 'old'}`}
                  className={`space-y-1 ${isNewest && !ev.isWin ? 'animate-card-swap' : ''}`}
                >
                  <div
                    className={`rounded-lg bg-white border border-stone-200 px-3 py-1.5 flex items-center justify-between gap-2 shadow-2xs ${
                      ev.isWin ? 'animate-cell-hop' : ''
                    }`}
                  >
                    <span className="min-w-0 break-words text-sm leading-snug font-bold text-stone-800">
                      {ev.station.name}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] font-bold text-stone-400">
                      #{evaluated.length - idx}
                    </span>
                  </div>

                  <div
                    className={`grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[11px] min-[360px]:text-[13px] sm:text-[11px] ${ev.isWin ? 'win-row' : ''}`}
                  >
                    {/* Líneas */}
                    <div className={`${cell} ${cellBg(ev.lines)}`}>
                      <span className={label}>Línea(s)</span>
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {ev.station.lines.map((l) => {
                          // En una coincidencia parcial se distingue la línea correcta de la que no está
                          const inTarget = target.lines.includes(l);
                          const dim = ev.lines === 'partial' && !inTarget;
                          return (
                            <span
                              key={l}
                              className={
                                ev.lines !== 'partial'
                                  ? ''
                                  : dim
                                    ? // Línea que NO está en la estación secreta: color pleno (legible sobre el amarillo), tachada y con borde punteado
                                      'rounded-[5px] [&>span]:line-through [&>span]:decoration-1 [&>span]:decoration-slate-900 outline outline-1 outline-dashed outline-slate-900/70 outline-offset-1'
                                    : // Línea correcta: anillo blanco sólido
                                      'rounded-[5px] ring-2 ring-white'
                              }
                              title={ev.lines === 'partial' ? (inTarget ? 'Esta línea es correcta' : 'Esta línea no es') : undefined}
                            >
                              <LinePill lineId={l} meta={catalog.lineMeta[l]} />
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Profundidad */}
                    <div className={`${cell} ${cellBg(ev.level.status)}`}>
                      <span className={label}>Profundidad</span>
                      <span>{ev.station.primaryLevel}</span>
                      {levelArrow && (
                        <span className="text-[9.5px] opacity-90 font-normal mt-0.5">
                          {ev.level.hint === 'higher' ? '⬇️ Más profunda' : '⬆️ Más superficial'}
                        </span>
                      )}
                    </div>

                    {/* Alcaldía */}
                    <div className={`${cell} ${cellBg(ev.boroughs)}`}>
                      <span className={label}>Alcaldía</span>
                      <span className="line-clamp-3 w-full hyphens-manual break-words">
                        {/* Guion opcional: en celulares angostos se corta por sílaba */}
                        {ev.station.boroughs.join(' / ').replace('Nezahualcóyotl', 'Nezahual\u00ADcóyotl')}
                      </span>
                    </div>

                    {/* Año */}
                    <div className={`${cell} font-mono ${cellBg(ev.year.status)}`}>
                      <span className={`${label} font-sans`}>Año</span>
                      <span>{ev.station.year}</span>
                      {yearArrow && <span className="text-xs leading-none mt-1">{yearArrow}</span>}
                    </div>

                    {/* Afluencia */}
                    <div className={`${cell} ${cellBg(ev.popularity.status)}`}>
                      <span className={label}>Afluencia</span>
                      <span>{ev.station.popularityTier}</span>
                      <span className="font-mono text-[9.5px] opacity-90 mt-0.5">
                        #{ev.station.ridershipRank}
                        {popArrow}
                      </span>
                    </div>

                    {/* Rumbo y distancia */}
                    <div className={`${cell} font-mono ${cellBg(ev.distanceStatus)}`}>
                      <span className={`${label} font-sans`}>Rumbo</span>
                      <span className="text-base leading-none">{ev.compassArrow}</span>
                      <span className="text-[9.5px] mt-0.5">
                        {ev.isWin ? 'AQUÍ' : `${ev.distanceKm}km ${ev.compassLabel}`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Modo Radar: compacto y súper limpio */
          <div className="space-y-2">
            {reversedEvals.map((ev, idx) => {
              const isNewest = idx === 0 && lastGuessSeq > 0;
              const distCls = ev.isWin
                ? 'bg-emerald-500 text-white'
                : ev.distanceKm <= 2
                  ? 'bg-orange-500 text-white'
                  : ev.distanceKm <= 5
                    ? 'bg-amber-400 text-stone-900'
                    : 'bg-rose-500 text-white';

              return (
                <div
                  key={`${ev.station.id}-${isNewest ? lastGuessSeq : 'old'}`}
                  className={`rounded-xl bg-white border border-stone-200 px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-2xs ${
                    ev.isWin ? 'animate-cell-hop' : isNewest ? 'animate-card-swap' : ''
                  }`}
                >
                  <div className="min-w-0 flex flex-col-reverse items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
                    <div className="flex items-center gap-1 shrink-0">
                      {ev.station.lines.map((l) => (
                        <LinePill key={l} lineId={l} meta={catalog.lineMeta[l]} />
                      ))}
                    </div>
                    <span className="min-w-0 break-words text-sm leading-snug font-bold text-stone-800">
                      {ev.station.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {ev.lines !== 'miss' && !ev.isWin && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                        Misma línea
                      </span>
                    )}
                    <span className={`font-mono text-xs font-bold px-2.5 py-1 rounded-lg ${distCls}`}>
                      {ev.isWin ? '🎯 ¡AQUÍ!' : `${ev.compassArrow} ${ev.distanceKm} km ${ev.compassLabel}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </main>

      {showNextGame && (
        <NextGameModal currentGameId={config.id} onClose={() => setShowNextGame(false)} />
      )}

      {/* Modal de instrucciones (ambos modos al entrar -> personalizado al elegir modo) */}
      {showHelp && (
        <div
          className="animate-backdrop fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4"
          onClick={dismissHelp}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="metro-help-title"
            className="bg-white rounded-xl border border-stone-200 shadow-xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-5 text-xs text-stone-700 relative animate-card-swap"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={dismissHelp}
              aria-label="Cerrar instrucciones"
              className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full text-stone-400 hover:text-stone-800 hover:bg-stone-100 font-bold text-sm cursor-pointer flex items-center justify-center transition-colors"
            >
              ✕
            </button>

            <div className="flex items-center gap-2 mb-3">
              <MetroLogo className="w-7 h-7 shrink-0" />
              <h2
                id="metro-help-title"
                className="font-display text-lg font-bold uppercase text-stone-900"
              >
                {helpScope === 'both' ? '¿Cómo jugar Metrodle?' : MODE_LABEL[helpScope]}
              </h2>
            </div>

            {helpScope === 'both' && (
              <>
                <p className="text-stone-600 leading-relaxed mb-3">
                  Adivina la <strong>estación secreta del Metro CDMX</strong> ({catalog.totalStations} estaciones).
                  Elige tu modo o tacha esta ventana para empezar:
                </p>

                <div className="space-y-2 mb-3.5">
                  <button
                    type="button"
                    onClick={() => selectMode('classic', true)}
                    className="w-full text-left p-2.5 rounded-lg border border-orange-200 bg-orange-50/50 hover:bg-orange-100/60 transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-stone-900 flex items-center justify-between">
                      <span>🚇 1. Clásico</span>
                      <span className="text-[10px] text-[#EA580C] uppercase">{METRO_CLASSIC_MAX_GUESSES} intentos →</span>
                    </div>
                    <p className="text-stone-600 mt-0.5 leading-snug">
                      Compara <strong>línea, profundidad, alcaldía, año, afluencia y rumbo</strong>{' '}
                      en cada intento.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectMode('radar', true)}
                    className="w-full text-left p-2.5 rounded-lg border border-stone-200 hover:border-orange-200 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-stone-900 flex items-center justify-between">
                      <span>🧭 2. Radar</span>
                      <span className="text-[10px] text-[#EA580C] uppercase">{METRO_RADAR_MAX_GUESSES} intentos →</span>
                    </div>
                    <p className="text-stone-600 mt-0.5 leading-snug">
                      Sin tabla: guíate solo por la <strong>distancia en km</strong> y la{' '}
                      <strong>brújula</strong> hacia la estación.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectMode('heat', true)}
                    className="w-full text-left p-2.5 rounded-lg border border-stone-200 hover:border-orange-200 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-stone-900 flex items-center justify-between">
                      <span>🥔 3. Papa caliente</span>
                      <span className="text-[10px] text-[#EA580C] uppercase">
                        {METRO_HEAT_MAX_GUESSES} intentos →
                      </span>
                    </div>
                    <p className="text-stone-600 mt-0.5 leading-snug">
                      Un mapa del Metro: <strong>rojo</strong> si estás cerca, <strong>azul</strong>{' '}
                      si estás lejos.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectMode('blur', true)}
                    className="w-full text-left p-2.5 rounded-lg border border-stone-200 hover:border-orange-200 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    <div className="font-bold text-stone-900 flex items-center justify-between">
                      <span>📸 4. Difuso</span>
                      <span className="text-[10px] text-[#EA580C] uppercase">
                        {METRO_BLUR_MAX_GUESSES} intentos →
                      </span>
                    </div>
                    <p className="text-stone-600 mt-0.5 leading-snug">
                      Reconoce la estación por su <strong>símbolo pixelado</strong>, que se va aclarando.
                    </p>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-stone-50 border border-stone-100 rounded-lg px-2.5 py-2 mb-3.5 text-[11px] font-bold">
                  <span className="flex items-center gap-1 text-stone-700"><span className="h-3 w-3 rounded-sm bg-emerald-500" aria-hidden="true" /> Verde: correcto</span>
                  <span className="flex items-center gap-1 text-stone-700"><span className="h-3 w-3 rounded-sm bg-amber-400" aria-hidden="true" /> Amarillo: cerca</span>
                  <span className="flex items-center gap-1 text-stone-700"><span className="h-3 w-3 rounded-sm bg-rose-500" aria-hidden="true" /> Rojo: equivocado</span>
                </div>

                <button
                  type="button"
                  onClick={dismissHelp}
                  className="w-full py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-[#C2410C] hover:bg-[#9A3412] cursor-pointer transition-colors"
                >
                  Empezar en Clásico
                </button>

                <p className="mt-3 text-[10px] leading-snug text-stone-400 text-center">
                  Datos públicos de referencia del STC Metro CDMX. Proyecto independiente no
                  afiliado ·{' '}
                  <a href="/aviso-legal" className="underline hover:text-[#FF6A00]">
                    Aviso legal
                  </a>
                </p>
              </>
            )}

            {helpScope === 'classic' && (
              <>
                <p className="text-stone-600 leading-relaxed mb-3">
                  Tienes <strong>{METRO_CLASSIC_MAX_GUESSES} intentos</strong> para descubrir la
                  estación secreta usando 6 pistas por fila:
                </p>
                <ul className="space-y-1.5 mb-3.5 bg-stone-50 border border-stone-100 rounded-lg p-3 text-[11px] text-stone-700">
                  <li>
                    <strong>Colores:</strong> 🟩 verde = correcto · 🟨 amarillo = cerca ·{' '}
                    <span className="font-bold text-rose-600">🟥 rojo = equivocado</span>.
                  </li>
                  <li>
                    <strong>Línea(s):</strong> 🟩 las líneas que probaste son de la estación secreta (aunque ella tenga más por transbordo) · 🟨 solo coincide una de las tuyas.
                  </li>
                  <li>
                    <strong>Profundidad:</strong> Elevada → Superficial → Subterránea → Túnel
                    profundo (⬇️ más profunda / ⬆️ más superficial).
                  </li>
                  <li>
                    <strong>Año de apertura de la estación:</strong> 🟨 a ±5 años (⬆️ más nueva / ⬇️ más antigua).
                  </li>
                  <li>
                    <strong>Afluencia:</strong> ranking #1–#{catalog.totalStations} (⬆️ más concurrida
                    / ⬇️ menos). 🟩 mismo nivel o ±10 puestos · 🟨 ±35.
                  </li>
                  <li>
                    <strong>Rumbo:</strong> brújula y distancia en km (🟨 a ≤3 km).
                  </li>
                </ul>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHelpScope('both')}
                    className="py-2 px-3 rounded-lg font-semibold text-xs text-stone-500 hover:bg-stone-100 cursor-pointer"
                  >
                    Ver ambos
                  </button>
                  <button
                    type="button"
                    onClick={dismissHelp}
                    className="flex-1 py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-[#C2410C] hover:bg-[#9A3412] cursor-pointer"
                  >
                    Jugar Clásico
                  </button>
                </div>
              </>
            )}

            {helpScope === 'heat' && (
              <>
                <p className="text-stone-600 leading-relaxed mb-3">
                  Tienes <strong>{METRO_HEAT_MAX_GUESSES} intentos</strong>. Busca una estación o
                  tócala en el mapa: cada intento pinta su zona según qué tan cerca estás.
                </p>
                <p className="mb-3.5 bg-stone-50 border border-stone-100 rounded-lg p-3 text-[11px]">
                  🟥 Ardiendo · 🟧 Caliente · 🟨 Tibio · 🟩 Fresco · 🟦 Frío
                </p>
                <button
                  type="button"
                  onClick={dismissHelp}
                  className="w-full py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-[#C2410C] hover:bg-[#9A3412] cursor-pointer"
                >
                  Jugar Papa caliente
                </button>
              </>
            )}

            {helpScope === 'blur' && (
              <>
                <p className="text-stone-600 leading-relaxed mb-3.5">
                  Tienes <strong>{METRO_BLUR_MAX_GUESSES} intentos</strong> para reconocer la estación por
                  su símbolo. Cada fallo lo define más y te dice si compartes línea; en el 4.º se ve
                  el color de la línea y en el 5.º la alcaldía.
                </p>
                <button
                  type="button"
                  onClick={dismissHelp}
                  className="w-full py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-[#C2410C] hover:bg-[#9A3412] cursor-pointer"
                >
                  Jugar Difuso
                </button>
              </>
            )}

            {helpScope === 'radar' && (
              <>
                <p className="text-stone-600 leading-relaxed mb-3">
                  Tienes <strong>{METRO_RADAR_MAX_GUESSES} intentos</strong> para triangular la
                  estación usando solo tu mapa mental de la CDMX:
                </p>
                <div className="space-y-1.5 mb-3.5 bg-stone-50 border border-stone-100 rounded-lg p-3 text-[11px]">
                  <div>🟧 <strong>≤ 2 km:</strong> ¡Estás a un par de estaciones!</div>
                  <div>🟨 <strong>2 – 5 km:</strong> Zona cercana.</div>
                  <div>🟥 <strong>&gt; 5 km:</strong> Sigue la flecha de la brújula 🧭.</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHelpScope('both')}
                    className="py-2 px-3 rounded-lg font-semibold text-xs text-stone-500 hover:bg-stone-100 cursor-pointer"
                  >
                    Ver ambos
                  </button>
                  <button
                    type="button"
                    onClick={dismissHelp}
                    className="flex-1 py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-[#C2410C] hover:bg-[#9A3412] cursor-pointer"
                  >
                    Jugar Radar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal de estadísticas */}
      {showStats && (
        <div
          className="animate-backdrop fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4"
          onClick={() => setShowStats(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-xl border border-stone-200 shadow-xl max-w-sm w-full p-5 text-xs text-stone-700 relative space-y-4 animate-card-swap"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowStats(false)}
              aria-label="Cerrar estadísticas"
              className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full text-stone-400 hover:text-stone-800 hover:bg-stone-100 font-bold text-sm cursor-pointer flex items-center justify-center transition-colors"
            >
              ✕
            </button>

            <h3 className="font-display text-lg font-bold uppercase text-stone-900">
              Estadísticas Metrodle
            </h3>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-stone-50 rounded-lg p-2">
                <div className="font-display text-xl font-bold text-stone-900">
                  {stats.classicPlayed}
                </div>
                <div className="text-[10px] text-stone-500">Clásico</div>
              </div>
              <div className="bg-stone-50 rounded-lg p-2">
                <div className="font-display text-xl font-bold text-stone-900">
                  {stats.classicPlayed > 0
                    ? Math.round((stats.classicWon / stats.classicPlayed) * 100)
                    : 0}
                  %
                </div>
                <div className="text-[10px] text-stone-500">Victoria</div>
              </div>
              <div className="bg-stone-50 rounded-lg p-2">
                <div className="font-display text-xl font-bold text-[#C2410C]">
                  {stats.classicStreak}
                </div>
                <div className="text-[10px] text-stone-500">Racha</div>
              </div>
              <div className="bg-stone-50 rounded-lg p-2">
                <div className="font-display text-xl font-bold text-emerald-600">
                  {stats.radarWon}
                </div>
                <div className="text-[10px] text-stone-500">Radar ✓</div>
              </div>
            </div>

            <p className="text-center text-[11px] text-stone-500">
              🥔 Papa caliente: <strong>{stats.heatWon}</strong> de {stats.heatPlayed} ganadas ·
              racha <strong>{stats.heatStreak}</strong>
              <br />
              📸 Difuso: <strong>{stats.blurWon}</strong> de {stats.blurPlayed} ganadas · racha{' '}
              <strong>{stats.blurStreak}</strong>
            </p>

            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                Intentos (Clásico)
              </div>
              {Array.from({ length: METRO_CLASSIC_MAX_GUESSES }, (_, i) => i + 1).map((n) => {
                const count = stats.guessDistribution[n] || 0;
                const maxVal = Math.max(1, ...Object.values(stats.guessDistribution));
                const widthPct = Math.max(8, Math.round((count / maxVal) * 100));
                return (
                  <div key={n} className="flex items-center gap-2">
                    <span className="w-3 font-mono font-bold text-stone-500">{n}</span>
                    <div className="flex-1 bg-stone-100 rounded h-4 overflow-hidden">
                      <div
                        className="h-full px-1.5 flex items-center justify-end text-white font-bold text-[10px]"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: count > 0 ? '#FF6A00' : '#d6d3d1',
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
