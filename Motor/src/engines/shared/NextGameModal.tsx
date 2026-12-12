import React, { useEffect } from 'react';
import { LISTA_JUEGOS } from '../../../configuracion/juegos';

const ACCENT: Record<string, { bg: string; hover: string; soft: string; border: string }> = {
  simidle: { bg: '#0095DA', hover: '#007DB8', soft: '#EAF6FC', border: '#BFE3F6' },
  metrodle: { bg: '#FF6A00', hover: '#EA580C', soft: '#FFF4EA', border: '#FDD3AE' },
};
const FALLBACK = { bg: '#44403C', hover: '#292524', soft: '#F5F5F4', border: '#D6D3D1' };

interface NextGameModalProps {
  currentGameId: string;
  onClose: () => void;
}

/** Sugerencia al terminar una partida: invita a probar el otro juego de la suite. */
export const NextGameModal: React.FC<NextGameModalProps> = ({ currentGameId, onClose }) => {
  const others = LISTA_JUEGOS.filter((g) => g.id !== currentGameId && g.status === 'active');
  const upcoming = LISTA_JUEGOS.filter((g) => g.id !== currentGameId && g.status !== 'active');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (others.length === 0) return null;

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="next-game-title"
        className="animate-card-swap bg-white rounded-2xl border border-stone-200 shadow-xl max-w-sm w-full p-5 text-center relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-3 right-3 w-7 h-7 rounded-full text-stone-400 hover:text-stone-800 hover:bg-stone-100 font-bold text-sm cursor-pointer flex items-center justify-center transition-colors"
        >
          ✕
        </button>

        <div className="text-3xl" aria-hidden="true">
          🎉
        </div>
        <h2 id="next-game-title" className="font-display text-xl font-bold uppercase text-stone-900 mt-1">
          ¿Listo para otro reto?
        </h2>
        <p className="text-xs text-stone-500 mt-1">
          Terminaste esta partida. Prueba otro juego de JuegosDLE, también gratis y en español.
        </p>

        <div className="mt-4 space-y-2.5">
          {others.map((g) => {
            const c = ACCENT[g.id] ?? FALLBACK;
            return (
              <a
                key={g.id}
                href={`/${g.slug}`}
                className="block rounded-xl border p-3.5 text-left transition-transform active:scale-[0.98]"
                style={{ backgroundColor: c.soft, borderColor: c.border }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-3xl shrink-0" aria-hidden="true">
                    {g.emoji}
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-lg font-bold uppercase text-stone-900 leading-none">
                      {g.name}
                    </div>
                    <p className="text-[11px] text-stone-600 leading-snug mt-1">{g.tagline}</p>
                  </div>
                </div>
                <span
                  className="mt-3 block w-full rounded-lg py-2.5 text-center text-xs font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: c.bg }}
                >
                  Jugar {g.name} →
                </span>
              </a>
            );
          })}
        </div>

        {upcoming.length > 0 && (
          <p className="mt-3 text-[11px] text-stone-400">
            Próximamente: {upcoming.map((g) => `${g.emoji} ${g.name}`).join(' · ')}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-3 text-xs font-semibold text-stone-500 hover:text-stone-800 cursor-pointer py-1.5 px-3"
        >
          Quedarme aquí
        </button>
      </div>
    </div>
  );
};

/** Una sola sugerencia por juego y por día. */
export function shouldSuggestNextGame(gameId: string, dateStr: string): boolean {
  try {
    const key = `${gameId}:next-game:${dateStr}`;
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, '1');
    return true;
  } catch {
    return false;
  }
}
