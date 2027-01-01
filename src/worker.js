// Worker de JuegosDLE.
// 1) Unifica la URL canónica (https://juegosdle.app/ruta): https, sin www y sin barra final, en un solo 301.
// 2) POST /api/e: estadísticas anónimas de partidas (empezadas y terminadas) en D1 (sin IP, sin cookies, sin identificadores).
// 3) Todo lo demás pasa a los assets estáticos.
const CANONICAL_HOST = 'juegosdle.app';

export function canonicalRedirect(requestUrl) {
  const url = new URL(requestUrl);
  const host = url.hostname.toLowerCase();
  const isProdHost = host === CANONICAL_HOST || host === `www.${CANONICAL_HOST}`;
  if (!isProdHost) return null; // localhost, *.workers.dev, previews: no tocar
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (url.protocol === 'https:' && host === CANONICAL_HOST && path === url.pathname) return null;
  url.pathname = path;
  url.protocol = 'https:';
  url.hostname = CANONICAL_HOST;
  url.port = '';
  return url.toString();
}

const GAMES = { metrodle: ['classic', 'radar', 'heat', 'blur'], simidle: ['classic', 'checkout'] };
const MAX_BODY = 512;

/** Valida y normaliza un evento. Devuelve null si algo no cuadra (se descarta en silencio). */
export function parseEvent(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const { game, mode } = raw;
  if (typeof game !== 'string' || !GAMES[game]?.includes(mode)) return null;
  const attempts = raw.attempts;
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > 20) return null;
  const practice = raw.practice === true || raw.practice === 1 ? 1 : 0;
  let won = null;
  if (mode !== 'checkout') {
    if (raw.won !== true && raw.won !== false) return null;
    won = raw.won ? 1 : 0;
  }
  let score = null;
  if (mode === 'checkout') {
    if (!Number.isInteger(raw.score) || raw.score < 0 || raw.score > 100000) return null;
    score = raw.score;
  }
  return { game, mode, practice, won, attempts, score };
}

/** Evento de partida empezada ({ event: 'start' }): solo juego, modo y si es práctica. */
export function parseStart(raw) {
  if (!raw || typeof raw !== 'object' || raw.event !== 'start') return null;
  const { game, mode } = raw;
  if (typeof game !== 'string' || !Object.hasOwn(GAMES, game) || !GAMES[game].includes(mode)) return null;
  return { game, mode, practice: raw.practice === true ? 1 : 0 };
}

function mexicoDay(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(now);
}

function isAllowedOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return host === CANONICAL_HOST || host === `www.${CANONICAL_HOST}`;
  } catch {
    return false;
  }
}

async function handleEvent(request, env) {
  const noContent = new Response(null, { status: 204 });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (!isAllowedOrigin(request)) return noContent;
  const len = Number(request.headers.get('Content-Length') ?? 0);
  if (len > MAX_BODY) return noContent;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return noContent;
    const raw = JSON.parse(text);
    if (!env.DB) return noContent;
    if (raw?.event === 'start') {
      const start = parseStart(raw);
      if (!start) return noContent;
      await env.DB.prepare('INSERT INTO inicios (ts, dia, juego, modo, practica) VALUES (?, ?, ?, ?, ?)')
        .bind(Math.floor(Date.now() / 1000), mexicoDay(), start.game, start.mode, start.practice)
        .run();
      return noContent;
    }
    const ev = parseEvent(raw);
    if (!ev) return noContent;
    await env.DB.prepare(
      'INSERT INTO partidas (ts, dia, juego, modo, practica, gano, intentos, puntos) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(Math.floor(Date.now() / 1000), mexicoDay(), ev.game, ev.mode, ev.practice, ev.won, ev.attempts, ev.score)
      .run();
  } catch {
    // La medición nunca debe afectar al juego.
  }
  return noContent;
}

export default {
  async fetch(request, env) {
    const target = canonicalRedirect(request.url);
    if (target) return Response.redirect(target, 301);
    if (new URL(request.url).pathname === '/api/e') return handleEvent(request, env);
    const res = await env.ASSETS.fetch(request);
    if (res.status === 404 && (request.method === 'GET' || request.method === 'HEAD')) {
      // BUG-008: rutas inexistentes devuelven la página de error diseñada, con HTTP 404 en la URL original.
      const page = await env.ASSETS.fetch(new Request(new URL('/404', request.url)));
      if (page.ok) {
        const headers = new Headers(page.headers);
        headers.set('Cache-Control', 'no-store');
        return new Response(request.method === 'HEAD' ? null : page.body, { status: 404, headers });
      }
    }
    return res;
  },
};
