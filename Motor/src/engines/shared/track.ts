/**
 * Medición anónima de partidas empezadas y terminadas (ver Aviso de Privacidad, sección 3).
 * Solo envía: juego, modo, si es práctica y, al terminar, si ganó, intentos y puntos. Sin identificadores,
 * sin cookies y sin datos personales. Si falla, el juego no se entera.
 */
export interface GameEndEvent {
  game: 'metrodle' | 'simidle';
  mode: 'classic' | 'radar' | 'heat' | 'blur' | 'checkout';
  practice: boolean;
  won?: boolean;
  attempts: number;
  score?: number;
}

/** Se manda con el primer intento. Restado a las terminadas, dice cuántas se abandonan. */
export type GameStartEvent = Pick<GameEndEvent, 'game' | 'mode' | 'practice'>;

export function trackGameStart(ev: GameStartEvent): void {
  send({ event: 'start', ...ev });
}

export function trackGameEnd(ev: GameEndEvent): void {
  send(ev);
}

function send(ev: object): void {
  try {
    if (typeof window === 'undefined') return;
    if (!/^(www\.)?juegosdle\.app$/.test(window.location.hostname)) return; // no medir local ni previews
    const body = JSON.stringify(ev);
    void fetch('/api/e', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* ignorar */
  }
}
