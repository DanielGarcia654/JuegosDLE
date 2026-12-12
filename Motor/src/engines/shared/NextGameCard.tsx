import React from 'react';
import { LISTA_JUEGOS } from '../../../configuracion/juegos';

const ACCENT: Record<string, string> = { simidle: '#0095DA', metrodle: '#FF6A00' };

/** Botón grande hacia el otro juego de la suite, para las tarjetas de fin de partida. */
export const NextGameCard: React.FC<{ currentGameId: string }> = ({ currentGameId }) => {
  const others = LISTA_JUEGOS.filter((g) => g.id !== currentGameId && g.status === 'active');
  if (others.length === 0) return null;
  return (
    <div className="space-y-1.5">
      {others.map((g) => (
        <a
          key={g.id}
          href={`/${g.slug}`}
          className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-left text-white shadow-sm transition-transform active:scale-[0.98]"
          style={{ backgroundColor: ACCENT[g.id] ?? '#44403C' }}
        >
          <span className="text-2xl shrink-0" aria-hidden="true">
            {g.emoji}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-bold uppercase tracking-widest opacity-80">
              Siguiente juego
            </span>
            <span className="block font-display text-lg font-bold uppercase leading-tight">
              Jugar {g.name}
            </span>
          </span>
          <span className="text-xl font-bold" aria-hidden="true">
            →
          </span>
        </a>
      ))}
    </div>
  );
};
