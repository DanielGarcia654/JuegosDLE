/**
 * Medición anónima de partidas terminadas (ver Aviso de Privacidad, sección 3).
 * Solo envía: juego, modo, si es práctica, si ganó, intentos y puntos. Sin identificadores,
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

export function trackGameEnd(ev: GameEndEvent): void {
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
