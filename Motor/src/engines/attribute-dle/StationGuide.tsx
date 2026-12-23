import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { MetroCatalog, MetroLevel, MetroStation } from '../../../configuracion/types';
import { HeatMap } from './HeatMap';
import { LINE_IDS, LINE_ROUTES } from './lineRoutes';
import { formatMillions, normalizeText, searchNames } from './metroLogic';
import { LinePill } from './MetroLogo';

const LEVEL_HELP: Record<MetroLevel, string> = {
  Elevada: 'en un puente, arriba de la calle',
  Superficial: 'al nivel de la calle',
  Subterránea: 'bajo la calle, a poca profundidad',
  'Túnel profundo': 'excavada muy abajo',
};

export const StationFacts: React.FC<{ station: MetroStation; catalog: MetroCatalog }> = ({
  station,
  catalog,
}) => {
  const facts: Array<[string, React.ReactNode]> = [
    [
      'Línea(s)',
      <span className="flex flex-wrap gap-1">
        {station.lines.map((l) => (
          <LinePill key={l} lineId={l} meta={catalog.lineMeta[l]} />
        ))}
      </span>,
    ],
    ['Profundidad', station.levels.join(' / ')],
    ['Alcaldía / municipio', station.boroughs.join(' / ')],
    ['Inaugurada', station.year],
    [
      'Afluencia',
      `${station.popularityTier} · #${station.ridershipRank} de ${catalog.totalStations} (${formatMillions(station.annualRidership)})`,
    ],
    ['Conexiones', station.connections.join(', ') || 'Sin dato'],
  ];

  return (
    <dl className="grid grid-cols-2 gap-1.5 text-left text-[11px]">
      {facts.map(([label, value]) => (
        <div key={label} className="rounded-lg bg-stone-50 border border-stone-200/80 px-2.5 py-1.5">
          <dt className="text-[9.5px] font-bold uppercase tracking-wider text-stone-400">{label}</dt>
          <dd className="mt-0.5 font-semibold text-stone-800 leading-snug">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

const HINTS_KEY = 'metrodle:guide-hints:v1';

export const StationGuide: React.FC<{ catalog: MetroCatalog; /** Enlace de texto en vez de botón ancho */ compact?: boolean }> = ({ catalog, compact = false }) => {
  const [open, setOpen] = useState(false);
  // Pistas visuales de primera vez: anillo sobre la guía y sobre el botón de mapa
  const [seen, setSeen] = useState<{ guide: boolean; map: boolean }>({ guide: true, map: true });
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HINTS_KEY) || '{}');
      setSeen({ guide: Boolean(saved.guide), map: Boolean(saved.map) });
    } catch {
      setSeen({ guide: false, map: false });
    }
  }, []);
  const markSeen = (key: 'guide' | 'map') => {
    setSeen((prev) => {
      const next = { ...prev, [key]: true };
      try {
        localStorage.setItem(HINTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const [line, setLine] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const selected = catalog.stations.find((s) => s.id === selectedId);

  // Con la guía abierta la página de fondo no se desplaza; Escape la cierra
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const q = normalizeText(query);
  const byName = new Map(catalog.stations.map((s) => [s.name, s]));
  // Estaciones agrupadas por línea, en el orden del recorrido
  const groups = (line ? [line] : LINE_IDS)
    .map((id) => ({
      id,
      stations: LINE_ROUTES[id]
        .split(',')
        .map((name) => byName.get(name))
        .filter((s): s is MetroStation => Boolean(s) && searchNames(s!.name).some((n) => n.includes(q))),
    }))
    .filter((group) => group.stations.length > 0);

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          markSeen('guide');
        }}
        aria-haspopup="dialog"
        className={
          compact
            ? 'py-1.5 text-xs font-bold text-[#C2410C] underline underline-offset-2 cursor-pointer'
            : `relative w-full flex items-center justify-between rounded-lg border border-orange-200 bg-orange-50/70 hover:bg-orange-100/70 px-3 py-2 text-xs font-bold text-orange-950 cursor-pointer transition-colors ${
                seen.guide ? '' : 'animate-ring-pulse'
              }`
        }
      >
        {compact ? 'Ver estaciones' : <span>📖 Guía de estaciones (no gasta intentos)</span>}
        {!compact && <span aria-hidden="true">›</span>}
        {!compact && !seen.guide && (
          <span
            aria-hidden="true"
            className="animate-hint-bob pointer-events-none absolute -top-3 right-3 text-lg leading-none"
          >
            👇
          </span>
        )}
      </button>

      {open &&
        createPortal(
          <div
            className="animate-backdrop fixed inset-0 z-50 bg-stone-900/45 flex items-start justify-center p-3"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Guía de estaciones"
              onClick={(e) => e.stopPropagation()}
              className="animate-reveal flex w-full max-w-md h-[calc(100dvh-1.25rem)] sm:h-[85dvh] flex-col rounded-xl border border-stone-200 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
                <h2 className="font-display text-2xl leading-none font-bold uppercase text-stone-900">
                  Guía de estaciones
                </h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar guía"
                  className="w-9 h-9 rounded-full text-stone-500 hover:bg-stone-100 font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
              {/* Un solo scroll, contenido: así no arrastra la página en iOS */}
              <div
                // El primer toque en cualquier elemento apaga la pista del mapa
                onClickCapture={(e) => {
                  if (!seen.map && (e.target as Element).closest('button, input')) markSeen('map');
                }}
                onInputCapture={() => !seen.map && markSeen('map')}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-4 pt-4 space-y-4">
          <ul className="space-y-1 text-[13px] sm:text-sm text-stone-600 leading-snug">
            {Object.entries(LEVEL_HELP).map(([level, help]) => (
              <li key={level}>
                <strong>{level}:</strong> {help}.
              </li>
            ))}
          </ul>

          <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowMap(false);
                setLine(null);
              }}
              placeholder="Buscar estación..."
              aria-label="Buscar en la guía"
              autoComplete="off"
              className={`w-full h-11 rounded-lg border border-stone-300 pl-3 ${query ? 'pr-10' : 'pr-1'} text-base sm:text-sm focus:outline-none focus:border-[#FF6A00]`}
            />
            {query !== '' && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  searchRef.current?.focus();
                }}
                aria-label="Borrar búsqueda"
                className="absolute right-0 top-0 h-11 w-10 flex items-center justify-center text-stone-500 hover:text-stone-900 text-lg leading-none cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
            <span className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowMap(!showMap)}
                aria-pressed={showMap}
                className={`h-11 rounded-lg border px-3 text-[13px] font-bold cursor-pointer ${
                  showMap
                    ? 'bg-stone-900 border-stone-900 text-white'
                    : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
                } ${seen.map ? '' : 'animate-ring-pulse'}`}
              >
                🗺️ Mapa
              </button>
              {!seen.map && (
                <button
                  type="button"
                  aria-label="Entendido"
                  className="animate-reveal absolute right-0 top-full z-20 mt-2.5 w-max cursor-pointer rounded-lg border border-stone-300 bg-stone-200 px-2.5 py-1.5 text-stone-700 shadow-md"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 right-6 h-3 w-3 rotate-45 border-l border-t border-stone-300 bg-stone-200"
                  />
                  <span className="relative flex items-center gap-1.5 text-[11px] font-bold">
                    <span className="rounded bg-white px-1.5 py-0.5">🗺️ Líneas</span>
                    <span aria-hidden="true" className="animate-hint-bob text-stone-500">⇄</span>
                    <span className="rounded bg-white px-1.5 py-0.5">📋 Nombres</span>
                  </span>
                </button>
              )}
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 sm:gap-1.5" role="group" aria-label="Filtrar por línea">
            {LINE_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLine(line === id ? null : id)}
                  aria-pressed={line === id}
                  aria-label={`Línea ${id}`}
                  className={`h-9 sm:h-8 rounded-md font-mono text-sm font-extrabold leading-none cursor-pointer transition-opacity ${
                    line === id ? 'ring-2 ring-stone-900 ring-offset-2' : line ? 'opacity-50 hover:opacity-100' : ''
                  }`}
                  style={{ backgroundColor: catalog.lineMeta[id]?.color, color: catalog.lineMeta[id]?.textColor }}
                >
                  {id}
                </button>
              ))}
          </div>

          {showMap && (
            <div className="animate-reveal space-y-4">
              <HeatMap
                catalog={catalog}
                guesses={[]}
                onInspect={(s) => setSelectedId(s.id)}
                selectedId={selectedId}
                highlightLine={line}
              />
              {selected ? (
                <div className="space-y-1.5">
                  <p className="text-center text-sm font-bold text-stone-900">{selected.name}</p>
                  <StationFacts station={selected} catalog={catalog} />
                </div>
              ) : (
                <p className="text-center text-[13px] text-stone-500">
                  Toca una estación para ver sus datos.
                </p>
              )}
            </div>
          )}

          <div hidden={showMap} className="border-t border-stone-100">
            {groups.length === 0 && (
              <p className="py-3 text-center text-xs text-stone-400">Sin coincidencias</p>
            )}
            {groups.map((group) => (
              <section key={group.id}>
                <h3 className="sticky -top-4 z-10 flex items-center gap-2 bg-stone-100 px-2 py-1.5 text-xs font-bold text-stone-600">
                  <LinePill lineId={group.id} meta={catalog.lineMeta[group.id]} />
                  <span className="min-w-0">
                    {LINE_ROUTES[group.id].split(',')[0]} → {LINE_ROUTES[group.id].split(',').pop()}
                  </span>
                </h3>
                <ol className="divide-y divide-stone-100">
                  {group.stations.map((s) => {
                    const key = `${group.id}:${s.id}`;
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenKey(openKey === key ? null : key);
                            setSelectedId(s.id);
                          }}
                          aria-expanded={openKey === key}
                          className="w-full flex items-center justify-between gap-2 py-2.5 px-2 text-left cursor-pointer hover:bg-stone-50"
                        >
                          <span className="text-[13px] font-bold text-stone-800 leading-snug">{s.name}</span>
                          <span className="flex gap-1 shrink-0">
                            {s.lines.map((l) => (
                              <LinePill key={l} lineId={l} meta={catalog.lineMeta[l]} />
                            ))}
                          </span>
                        </button>
                        {openKey === key && (
                          <div className="animate-reveal pb-2">
                            <StationFacts station={s} catalog={catalog} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
