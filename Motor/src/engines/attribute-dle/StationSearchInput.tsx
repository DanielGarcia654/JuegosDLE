import React, { useEffect, useRef, useState } from 'react';
import type { MetroCatalog, MetroStation } from '../../../configuracion/types';
import { searchStations } from './metroLogic';
import { LinePill } from './MetroLogo';

interface StationSearchInputProps {
  catalog: MetroCatalog;
  guessedIds: Set<string>;
  disabled: boolean;
  onSelectStation: (station: MetroStation) => void;
}

export const StationSearchInput: React.FC<StationSearchInputProps> = ({
  catalog,
  guessedIds,
  disabled,
  onSelectStation,
}) => {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const suggestions = searchStations(catalog, query, guessedIds, 7);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const commitSelection = (station: MetroStation) => {
    onSelectStation(station);
    setQuery('');
    setIsOpen(false);
    setActiveIdx(0);
    inputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    if (suggestions.length > 0) {
      commitSelection(suggestions[Math.min(activeIdx, suggestions.length - 1)]);
    } else {
      setNudge(false);
      requestAnimationFrame(() => setNudge(true));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md mx-auto">
      <form onSubmit={handleSubmit}>
        <div
          onAnimationEnd={() => setNudge(false)}
          className={`flex h-11 rounded-lg border bg-white shadow-2xs overflow-hidden transition-colors focus-within:border-[#FF6A00] focus-within:ring-2 focus-within:ring-[#FF6A00]/20 ${
            nudge ? 'animate-input-invalid border-rose-400' : 'border-stone-300'
          }`}
        >
          <span className="max-sm:hidden shrink-0 px-3 bg-stone-100 border-r border-stone-200 text-stone-500 flex items-center text-sm select-none">
            🚇
          </span>
          <input
            ref={inputRef}
            type="text"
            disabled={disabled}
            autoComplete="off"
            placeholder="Escribe una estación..."
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            className="flex-1 min-w-0 px-3 text-base font-semibold text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:outline-none bg-white disabled:bg-stone-50"
          />
          {query !== '' && !disabled && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setIsOpen(false);
                inputRef.current?.focus();
              }}
              aria-label="Borrar búsqueda"
              className="shrink-0 w-9 flex items-center justify-center bg-white text-stone-500 hover:text-stone-900 text-lg leading-none cursor-pointer"
            >
              ✕
            </button>
          )}
          <button
            type="submit"
            disabled={disabled}
            className="shrink-0 px-4 font-bold text-xs uppercase tracking-wider text-white bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-50 cursor-pointer transition-colors"
          >
            Probar
          </button>
        </div>
      </form>
      {query === '' && guessedIds.size === 0 && !disabled && (
        <p className="mt-1.5 text-center text-[11px] text-stone-500">
          ¿No sabes por dónde empezar?{' '}
          <button
            type="button"
            onClick={() => {
              setQuery('Pantitlán');
              setIsOpen(true);
              inputRef.current?.focus();
            }}
            className="font-bold text-[#C2410C] underline underline-offset-2 cursor-pointer"
          >
            Prueba con Pantitlán
          </button>
        </p>
      )}

      {/* Lista de sugerencias */}
      {isOpen && query.trim().length > 0 && !disabled && (
        <ul
          role="listbox"
          className="animate-reveal absolute z-30 left-0 right-0 mt-1 bg-white rounded-xl border border-stone-200 shadow-lg max-h-64 overflow-y-auto divide-y divide-stone-100"
        >
          {suggestions.length === 0 ? (
            <li className="px-3.5 py-2.5 text-xs text-stone-400 text-center">
              Sin coincidencias (o ya probaste esa estación)
            </li>
          ) : (
            suggestions.map((st, idx) => (
              <li key={st.id}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commitSelection(st);
                  }}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    idx === activeIdx ? 'bg-orange-50' : 'hover:bg-stone-50'
                  }`}
                >
                  <span className="text-sm font-bold text-stone-800 truncate">{st.name}</span>
                  <span className="flex items-center gap-1 shrink-0">
                    {st.lines.map((l) => (
                      <LinePill key={l} lineId={l} meta={catalog.lineMeta[l]} />
                    ))}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};
