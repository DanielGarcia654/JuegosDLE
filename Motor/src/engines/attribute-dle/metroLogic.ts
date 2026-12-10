import type { MetroCatalog, MetroStation } from '../../../configuracion/types';

export type MetroGameMode = 'classic' | 'radar';
export type MatchStatus = 'exact' | 'partial' | 'miss';
export type DirectionHint = 'exact' | 'higher' | 'lower';

export interface MetroGuessEval {
  station: MetroStation;
  isWin: boolean;
  lines: MatchStatus;
  level: {
    status: MatchStatus;
    hint: DirectionHint; // higher = más profunda, lower = más superficial/elevada
  };
  boroughs: MatchStatus;
  year: {
    status: MatchStatus;
    hint: DirectionHint; // higher = más nueva, lower = más antigua
  };
  popularity: {
    status: MatchStatus;
    hint: DirectionHint; // higher = más concurrida (menor rank), lower = menos concurrida
  };
  distanceKm: number;
  compassLabel: string;
  compassArrow: string;
  distanceStatus: MatchStatus;
}

export interface MetroSavedDayState {
  classic?: {
    guessIds: string[];
    status: 'playing' | 'won' | 'lost';
  };
  radar?: {
    guessIds: string[];
    status: 'playing' | 'won' | 'lost';
  };
}

export interface MetroPlayerStats {
  classicPlayed: number;
  classicWon: number;
  classicStreak: number;
  classicMaxStreak: number;
  radarPlayed: number;
  radarWon: number;
  radarStreak: number;
  lastClassicWinDate?: string;
  lastRadarWinDate?: string;
  guessDistribution: Record<number, number>;
}

export const METRO_LAUNCH_DATE = '2026-12-09';
export const METRO_TIMEZONE = 'America/Mexico_City';
export const METRO_CLASSIC_MAX_GUESSES = 8;
export const METRO_RADAR_MAX_GUESSES = 6;

export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickDailyMetroStation(
  stations: MetroStation[],
  mode: MetroGameMode,
  seedKey: string,
  excludeId?: string
): MetroStation {
  const pool = excludeId ? stations.filter((s) => s.id !== excludeId) : stations;
  const rng = createRng(hashString(`metrodle:${mode}:${seedKey}`));
  return pool[Math.floor(rng() * pool.length)];
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number }
): number {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLon * sinLon;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearingCompass(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number }
): { label: string; arrow: string } {
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLon = toRad(to.lon - from.lon);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;

  const dirs = [
    { label: 'N', arrow: '⬆️' },
    { label: 'NE', arrow: '↗️' },
    { label: 'E', arrow: '➡️' },
    { label: 'SE', arrow: '↘️' },
    { label: 'S', arrow: '⬇️' },
    { label: 'SO', arrow: '↙️' },
    { label: 'O', arrow: '⬅️' },
    { label: 'NO', arrow: '↖️' },
  ];
  const idx = Math.round(deg / 45) % 8;
  return dirs[idx];
}

function compareSets(a: string[], b: string[]): MatchStatus {
  const setA = new Set(a);
  const setB = new Set(b);
  const exact = setA.size === setB.size && a.every((x) => setB.has(x));
  if (exact) return 'exact';
  const overlap = a.some((x) => setB.has(x));
  return overlap ? 'partial' : 'miss';
}

export function evaluateMetroGuess(
  guess: MetroStation,
  target: MetroStation
): MetroGuessEval {
  const isWin = guess.id === target.id;
  const lines = compareSets(guess.lines, target.lines);
  const boroughs = compareSets(guess.boroughs, target.boroughs);

  // Profundidad / Nivel
  const levelSetMatch = compareSets(guess.levels, target.levels);
  const levelHint: DirectionHint =
    guess.depthRank === target.depthRank
      ? 'exact'
      : target.depthRank > guess.depthRank
        ? 'higher' // target es más profunda
        : 'lower'; // target es más superficial / elevada

  // Año de inauguración
  const yearDiff = Math.abs(target.year - guess.year);
  const yearStatus: MatchStatus =
    yearDiff === 0 ? 'exact' : yearDiff <= 5 ? 'partial' : 'miss';
  const yearHint: DirectionHint =
    yearDiff === 0 ? 'exact' : target.year > guess.year ? 'higher' : 'lower';

  // Popularidad (menor ridershipRank = más concurrida)
  const rankDiff = Math.abs(target.ridershipRank - guess.ridershipRank);
  const popStatus: MatchStatus =
    guess.popularityTier === target.popularityTier || rankDiff <= 10
      ? 'exact'
      : rankDiff <= 35
        ? 'partial'
        : 'miss';
  const popHint: DirectionHint =
    guess.ridershipRank === target.ridershipRank
      ? 'exact'
      : target.ridershipRank < guess.ridershipRank
        ? 'higher' // target es más concurrida
        : 'lower'; // target es menos concurrida

  // Distancia y brújula
  const rawKm = isWin ? 0 : haversineKm(guess.coords, target.coords);
  const distanceKm = Math.round(rawKm * 10) / 10;
  const compass = isWin
    ? { label: 'AQUÍ', arrow: '🎯' }
    : bearingCompass(guess.coords, target.coords);
  const distanceStatus: MatchStatus =
    isWin ? 'exact' : distanceKm <= 3.0 ? 'partial' : 'miss';

  return {
    station: guess,
    isWin,
    lines,
    level: { status: levelSetMatch, hint: levelHint },
    boroughs,
    year: { status: yearStatus, hint: yearHint },
    popularity: { status: popStatus, hint: popHint },
    distanceKm,
    compassLabel: compass.label,
    compassArrow: compass.arrow,
    distanceStatus,
  };
}

export function searchStations(
  catalog: MetroCatalog,
  query: string,
  excludeIds: Set<string>,
  limit = 8
): MetroStation[] {
  const q = normalizeText(query);
  if (!q) return [];

  const startsWith: MetroStation[] = [];
  const contains: MetroStation[] = [];

  for (const s of catalog.stations) {
    if (excludeIds.has(s.id)) continue;
    const normName = normalizeText(s.name);
    if (normName.startsWith(q)) {
      startsWith.push(s);
    } else if (normName.includes(q)) {
      contains.push(s);
    }
  }

  return [...startsWith, ...contains].slice(0, limit);
}

export function formatMillions(n: number): string {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1)}M/año`;
  }
  return `${Math.round(n / 1000)}k/año`;
}

export function getDefaultMetroStats(): MetroPlayerStats {
  return {
    classicPlayed: 0,
    classicWon: 0,
    classicStreak: 0,
    classicMaxStreak: 0,
    radarPlayed: 0,
    radarWon: 0,
    radarStreak: 0,
    guessDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 },
  };
}

/** Reinicia la racha si la última victoria no fue hoy ni ayer. */
export function expireStreaks(stats: MetroPlayerStats, todayStr: string): MetroPlayerStats {
  const yesterday = new Date(Date.parse(`${todayStr}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);
  const alive = (date?: string) => date === todayStr || date === yesterday;
  return {
    ...stats,
    classicStreak: alive(stats.lastClassicWinDate) ? stats.classicStreak : 0,
    radarStreak: alive(stats.lastRadarWinDate) ? stats.radarStreak : 0,
  };
}

const statusEmoji = (s: MatchStatus) => (s === 'exact' ? '🟩' : s === 'partial' ? '🟨' : '🟥');

export function buildMetroShareText(params: {
  mode: MetroGameMode;
  dayNumber: number;
  won: boolean;
  evals: MetroGuessEval[];
  maxGuesses: number;
  streak: number;
  domain: string;
}): string {
  const { mode, dayNumber, won, evals, maxGuesses, streak, domain } = params;
  const modeLabel = mode === 'classic' ? 'Clásico' : 'Radar';
  const score = won ? `${evals.length}/${maxGuesses}` : `X/${maxGuesses}`;

  const rows = evals.map((e) => {
    if (mode === 'radar') {
      const distIcon = e.isWin ? '🎯' : e.distanceKm <= 2 ? '🟧' : e.distanceKm <= 5 ? '🟨' : '🟥';
      return `${statusEmoji(e.lines)}${distIcon}${e.compassArrow}`;
    }
    return [
      statusEmoji(e.lines),
      statusEmoji(e.level.status),
      statusEmoji(e.boroughs),
      statusEmoji(e.year.status),
      statusEmoji(e.popularity.status),
      e.isWin ? '🎯' : e.compassArrow,
    ].join('');
  });

  const streakLine = streak > 0 ? `\n🔥 Racha: ${streak} ${streak === 1 ? 'día' : 'días'}` : '';
  return `🚇 METRODLE #${dayNumber} — ${modeLabel} (${score})\n${rows.join('\n')}${streakLine}\n${domain}`;
}
