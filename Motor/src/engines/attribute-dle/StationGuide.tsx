import React, { useEffect, useState } from 'react';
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
    ['Nivel', station.levels.join(' / ')],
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

export const StationGuide: React.FC<{ catalog: MetroCatalog }> = ({ catalog }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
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
    <div className="max-w-md mx-auto">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="w-full flex items-center justify-between rounded-lg border border-orange-200 bg-orange-50/70 hover:bg-orange-100/70 px-3 py-2 text-xs font-bold text-orange-950 cursor-pointer transition-colors"
      >
        <span>📖 Guía de estaciones (no gasta intentos)</span>
        <span aria-hidden="true">›</span>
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
              className="animate-reveal flex w-full max-w-md h-[85dvh] flex-col rounded-xl border border-stone-200 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-stone-100 px-3 py-2">
                <h2 className="font-display text-base font-bold uppercase text-stone-900">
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
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2.5 pb-2.5 pt-2 space-y-2">
          <ul className="text-[10.5px] text-stone-600 leading-snug">
            {Object.entries(LEVEL_HELP).map(([level, help]) => (
              <li key={level}>
                <strong>{level}:</strong> {help}.
              </li>
            ))}
          </ul>

          <input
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
            className="w-full h-9 rounded-lg border border-stone-300 px-3 text-base sm:text-xs focus:outline-none focus:border-[#FF6A00]"
          />

          <div className="flex flex-wrap items-center gap-1" aria-label="Filtrar por línea">
            {LINE_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLine(line === id ? null : id)}
                  aria-pressed={line === id}
                  className={`rounded-md p-0.5 cursor-pointer border-2 ${
                    line === id ? 'border-stone-900' : 'border-transparent'
                  }`}
                >
                  <LinePill lineId={id} meta={catalog.lineMeta[id]} size="sm" />
                </button>
              ))}
            <button
              type="button"
              onClick={() => setShowMap(!showMap)}
              aria-pressed={showMap}
              className={`h-[26px] rounded-md border px-2 text-[11px] font-bold cursor-pointer ${
                showMap
                  ? 'bg-stone-900 border-stone-900 text-white'
                  : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
              }`}
            >
              🗺️ Mapa
            </button>
          </div>

          {showMap && (
            <div className="animate-reveal space-y-2">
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
                <p className="text-center text-[11px] text-stone-500">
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
                <h3 className="sticky -top-2 z-10 flex items-center gap-1.5 bg-stone-100 px-1.5 py-1 text-[10.5px] font-bold text-stone-600">
                  <LinePill lineId={group.id} meta={catalog.lineMeta[group.id]} />
                  <span className="truncate">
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
                          className="w-full flex items-center justify-between gap-2 py-1.5 px-1 text-left cursor-pointer hover:bg-stone-50"
                        >
                          <span className="text-xs font-bold text-stone-800 truncate">{s.name}</span>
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
