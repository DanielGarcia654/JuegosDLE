import type { PriceGameRules, PriceItem } from '../../../configuracion/types';
import { withoutRecent } from '../shared/randomSeed';

export type GameMode = 'checkout' | 'classic';
export type GuessTier = 'exact' | 'win' | 'very-close' | 'close' | 'far';
export type GuessDirection = 'exact' | 'higher' | 'lower';

export interface GuessResult {
  guess: number;
  actual: number;
  tier: GuessTier;
  direction: GuessDirection;
  diffAmount: number;
  diffPercent: number;
  isWin: boolean;
}

export interface CheckoutRoundResult {
  item: PriceItem;
  guess: number;
  tier: GuessTier;
  direction: GuessDirection;
  score: number; // 0 - 1000
}

export interface SavedDayState {
  /** Semilla de la partida de hoy en este dispositivo. */
  seed?: string;
  /** Productos que se evitaron al sortear (vistos hace poco). */
  exclude?: string[];
  classic?: {
    guesses: number[];
    status: 'playing' | 'won' | 'lost';
  };
  checkout?: {
    guesses: number[];
    status: 'playing' | 'finished';
  };
}

export interface PlayerStats {
  classicPlayed: number;
  classicWon: number;
  classicStreak: number;
  classicMaxStreak: number;
  lastClassicWinDate: string | null;
  guessDistribution: Record<number, number>;
  checkoutPlayed: number;
  checkoutBestScore: number;
  checkoutTotalScore: number;
}

export function getTodayDateStr(timezone = 'America/Mexico_City'): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '12';
  const d = parts.find((p) => p.type === 'day')?.value ?? '09';
  return `${y}-${m}-${d}`;
}

export function getDayNumber(dateStr: string, launchDate: string): number {
  const d1 = new Date(`${launchDate}T00:00:00Z`).getTime();
  const d2 = new Date(`${dateStr}T00:00:00Z`).getTime();
  const diffDays = Math.floor((d2 - d1) / 86_400_000);
  return Math.max(1, diffDays + 1);
}

export function formatShortDateMx(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y.slice(2)}`;
}

export function formatMxn(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatMxnFixed(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// FNV-1a 32-bit hash -> deterministic seed
function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Mulberry32 PRNG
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

export function pickDailyClassicItem(
  items: PriceItem[],
  gameId: string,
  seedKey: string,
  recentIds: string[] = []
): PriceItem {
  const rng = createRng(hashString(`${gameId}:classic:${seedKey}`));
  const pool = withoutRecent(items, recentIds);
  return pool[Math.floor(rng() * pool.length)];
}

export function pickDailyCheckoutItems(
  items: PriceItem[],
  gameId: string,
  seedKey: string,
  count: number,
  excludeId?: string,
  recentIds: string[] = []
): PriceItem[] {
  const rng = createRng(hashString(`${gameId}:checkout:${seedKey}`));
  const pool = withoutRecent(
    items.filter((item) => item.id !== excludeId),
    recentIds
  );

  // Intentamos armar un ticket variado (al menos 1 barato, 1 souvenir si hay, y variedad de categorías)
  const picked: PriceItem[] = [];
  const usedIds = new Set<string>();
  const usedCategories = new Set<string>();

  const pickFrom = (subset: PriceItem[]) => {
    const candidates = subset.filter((i) => !usedIds.has(i.id));
    if (candidates.length === 0) return null;
    const item = candidates[Math.floor(rng() * candidates.length)];
    picked.push(item);
    usedIds.add(item.id);
    usedCategories.add(item.category);
    return item;
  };

  // Ronda 1: algo económico / cotidiano <= $45
  pickFrom(pool.filter((i) => i.price <= 45));
  // Ronda 2: un souvenir o producto divertido si existe
  const souvenirs = pool.filter((i) => i.category === 'Souvenirs');
  if (souvenirs.length > 0 && picked.length < count) {
    pickFrom(souvenirs);
  }
  // Ronda 3: rango medio $46 - $150
  if (picked.length < count) {
    pickFrom(pool.filter((i) => i.price > 45 && i.price <= 150 && !usedCategories.has(i.category)));
  }
  // Ronda 4: rango medio-alto > $150
  if (picked.length < count) {
    pickFrom(pool.filter((i) => i.price > 150 && !usedCategories.has(i.category)));
  }

  // Completar hasta `count` evitando repetir categoría cuando sea posible
  let guard = 0;
  while (picked.length < count && guard < 100) {
    guard++;
    const freshCat = pool.filter((i) => !usedIds.has(i.id) && !usedCategories.has(i.category));
    const source = freshCat.length > 0 ? freshCat : pool;
    pickFrom(source);
  }

  // Barajar orden final del ticket para que el jugador no sepa cuál es el barato o el caro
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }

  return picked.slice(0, count);
}

export function evaluateGuess(
  guess: number,
  actual: number,
  rules: PriceGameRules
): GuessResult {
  const diff = actual - guess;
  const absDiff = Math.abs(diff);
  const diffPercent = actual > 0 ? absDiff / actual : 0;

  const winTol = Math.max(actual * rules.winTolerancePercent, rules.winMinToleranceMxn);
  const rawVeryClose = Math.min(
    Math.max(actual * rules.veryCloseTolerancePercent, rules.veryCloseMinToleranceMxn),
    rules.veryCloseMaxToleranceMxn
  );
  const veryCloseTol = Math.max(winTol * 1.6, rawVeryClose);
  const rawClose = Math.min(
    Math.max(actual * rules.closeTolerancePercent, rules.closeMinToleranceMxn),
    rules.closeMaxToleranceMxn
  );
  const closeTol = Math.max(veryCloseTol * 1.6, rawClose);

  let tier: GuessTier;
  if (absDiff <= 0.05) {
    tier = 'exact';
  } else if (absDiff <= winTol) {
    tier = 'win';
  } else if (absDiff <= veryCloseTol) {
    tier = 'very-close';
  } else if (absDiff <= closeTol) {
    tier = 'close';
  } else {
    tier = 'far';
  }

  const direction: GuessDirection =
    absDiff <= 0.05 ? 'exact' : diff > 0 ? 'higher' : 'lower';

  return {
    guess,
    actual,
    tier,
    direction,
    diffAmount: absDiff,
    diffPercent,
    isWin: tier === 'exact' || tier === 'win',
  };
}

export function scoreCheckoutRound(
  guess: number,
  actual: number,
  rules: PriceGameRules
): number {
  const evalRes = evaluateGuess(guess, actual, rules);
  if (evalRes.tier === 'exact' || evalRes.tier === 'win') {
    // 1000 si es exacto, 920-995 si está dentro de tolerancia de victoria
    if (evalRes.tier === 'exact') return 1000;
    const winTol = Math.max(actual * rules.winTolerancePercent, rules.winMinToleranceMxn);
    const ratio = Math.min(1, evalRes.diffAmount / winTol);
    return Math.round(1000 - ratio * 80);
  }
  // Caída suave hasta 0 cuando el error >= 100%
  const raw = Math.max(0, 1 - evalRes.diffPercent);
  return Math.round(raw * 900);
}

export function parsePriceInput(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.,]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const val = Number.parseFloat(cleaned);
  if (!Number.isFinite(val) || val <= 0 || val > 99999) return null;
  return Math.round(val * 100) / 100;
}

export function getDefaultStats(): PlayerStats {
  return {
    classicPlayed: 0,
    classicWon: 0,
    classicStreak: 0,
    classicMaxStreak: 0,
    lastClassicWinDate: null,
    guessDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
    checkoutPlayed: 0,
    checkoutBestScore: 0,
    checkoutTotalScore: 0,
  };
}

export function buildClassicShareText(params: {
  emoji: string;
  shortName: string;
  dayNumber: number;
  won: boolean;
  guesses: GuessResult[];
  maxGuesses: number;
  streak: number;
  domain: string;
}): string {
  const { emoji, shortName, dayNumber, won, guesses, maxGuesses, streak, domain } = params;
  const scoreLabel = won ? `${guesses.length}/${maxGuesses}` : `X/${maxGuesses}`;
  const rows = guesses.map((g) => {
    if (g.isWin) return '✅🟩';
    const arrow = g.direction === 'higher' ? '⬆️' : '⬇️';
    const color =
      g.tier === 'very-close' ? '🟧' : g.tier === 'close' ? '🟨' : '🟥';
    return `${arrow}${color}`;
  });
  const streakLine = streak > 0 ? `\n🔥 Racha: ${streak} ${streak === 1 ? 'día' : 'días'}` : '';
  return `${emoji} ${shortName} #${dayNumber} — Clásico (${scoreLabel})\n${rows.join(' ')}${streakLine}\nJuega el reto de hoy: ${domain}`;
}

export function buildCheckoutShareText(params: {
  emoji: string;
  shortName: string;
  dayNumber: number;
  rounds: CheckoutRoundResult[];
  domain: string;
}): string {
  const { emoji, shortName, dayNumber, rounds, domain } = params;
  const totalScore = rounds.reduce((acc, r) => acc + r.score, 0);
  const maxScore = rounds.length * 1000;
  const realTotal = rounds.reduce((acc, r) => acc + r.item.price, 0);
  const icons = rounds
    .map((r) => {
      if (r.tier === 'exact' || r.tier === 'win') return '🟩';
      if (r.tier === 'very-close') return '🟧';
      if (r.tier === 'close') return '🟨';
      return '🟥';
    })
    .join('');

  return `${emoji} ${shortName} #${dayNumber} — Caja (${totalScore.toLocaleString('es-MX')}/${maxScore.toLocaleString('es-MX')} pts)\n${icons}\n🧾 Ticket real: ${formatMxnFixed(realTotal)}\nJuega el reto de hoy: ${domain}`;
}
