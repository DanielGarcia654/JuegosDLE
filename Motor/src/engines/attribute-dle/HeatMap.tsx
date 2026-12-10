import React, { useMemo, useState } from 'react';
import type { MetroCatalog, MetroStation } from '../../../configuracion/types';
import { HEAT_LEVELS, heatLevel, type MetroGuessEval } from './metroLogic';

/** Recorrido de cada línea, en orden, para dibujar el mapa. Nombres iguales a los del catálogo. */
const LINE_ROUTES: Record<string, string> = {
  '1': 'Observatorio,Tacubaya,Juanacatlán,Chapultepec,Sevilla,Insurgentes,Cuauhtémoc,Balderas,Salto del Agua,Isabel La Católica,Pino Suárez,Merced,Candelaria,San Lázaro,Moctezuma,Balbuena,Boulevard Puerto Aéreo,Gómez Farías,Zaragoza,Pantitlán',
  '2': 'Cuatro Caminos,Panteones,Tacuba,Cuitláhuac,Popotla,Colegio Militar,Normal,San Cosme,Revolución,Hidalgo,Bellas Artes,Allende,Zócalo-Tenochtitlan,Pino Suárez,San Antonio Abad,Chabacano,Viaducto,Xola,Villa de Cortés,Nativitas,Portales,Ermita,General Anaya,Tasqueña',
  '3': 'Indios Verdes,Deportivo 18 de Marzo,Potrero,La Raza,Tlatelolco,Guerrero,Hidalgo,Juárez,Balderas,Niños Héroes-Poder Judicial CDMX,Hospital General,Centro Médico,Etiopía-Plaza de la Transparencia,Eugenia,División del Norte,Zapata,Coyoacán,Viveros-Derechos Humanos,Miguel Ángel de Quevedo,Copilco,Universidad',
  '4': 'Martín Carrera,Talismán,Bondojito,Consulado,Canal del Norte,Morelos,Candelaria,Fray Servando,Jamaica,Santa Anita',
  '5': 'Politécnico,Instituto del Petróleo,Autobuses del Norte,La Raza,Misterios,Valle Gómez,Consulado,Eduardo Molina,Aragón,Oceanía,Terminal Aérea,Hangares,Pantitlán',
  '6': 'El Rosario,Tezozómoc,UAM-Azcapotzalco,Ferrería/Arena Ciudad de México,Norte 45,Vallejo,Instituto del Petróleo,Lindavista,Deportivo 18 de Marzo,La Villa-Basílica,Martín Carrera',
  '7': 'El Rosario,Aquiles Serdán,Camarones,Refinería,Tacuba,San Joaquín,Polanco,Auditorio,Constituyentes,Tacubaya,San Pedro de los Pinos,San Antonio,Mixcoac,Barranca del Muerto',
  '8': 'Garibaldi/Lagunilla,Bellas Artes,San Juan de Letrán,Salto del Agua,Doctores,Obrera,Chabacano,La Viga,Santa Anita,Coyuya,Iztacalco,Apatlaco,Aculco,Escuadrón 201,Atlalilco,Iztapalapa,Cerro de la Estrella,UAM-I,Constitución de 1917',
  '9': 'Tacubaya,Patriotismo,Chilpancingo,Centro Médico,Lázaro Cárdenas,Chabacano,Jamaica,Mixiuhca,Velódromo,Ciudad Deportiva,Puebla,Pantitlán',
  A: 'Pantitlán,Agrícola Oriental,Canal de San Juan,Tepalcates,Guelatao,Peñón Viejo,Acatitla,Santa Marta,Los Reyes,La Paz',
  B: 'Buenavista,Guerrero,Garibaldi/Lagunilla,Lagunilla,Tepito,Morelos,San Lázaro,Ricardo Flores Magón,Romero Rubio,Oceanía,Deportivo Oceanía,Bosque de Aragón,Villa de Aragón,Nezahualcóyotl,Impulsora,Río de los Remedios,Múzquiz,Ecatepec,Olímpica,Plaza Aragón,Ciudad Azteca',
  '12': 'Mixcoac,Insurgentes Sur,Hospital 20 de Noviembre,Zapata,Parque de los Venados,Eje Central,Ermita,Mexicaltzingo,Atlalilco,Culhuacán,San Andrés Tomatlán,Lomas Estrella,Calle 11,Periférico Oriente,Tezonco,Olivos,Nopalera,Zapotitlán,Tlaltenco,Tláhuac',
};

/** Rumbos que usa el modo Radar, con su posición alrededor de la rosa. */
const COMPASS: Array<[string, number, number]> = [
  ["N", 0, -70],
  ["NE", 50, -50],
  ["E", 70, 0],
  ["SE", 50, 50],
  ["S", 0, 70],
  ["SO", -50, 50],
  ["O", -70, 0],
  ["NO", -50, -50],
];

const WIDTH = 1000;
const PAD = 45;
const LON_SCALE = Math.cos((19.4 * Math.PI) / 180);

interface HeatMapProps {
  catalog: MetroCatalog;
  guesses: MetroGuessEval[];
  /** Solo se pasa al terminar la partida, para revelar la respuesta. */
  reveal?: MetroStation;
  onPick?: (station: MetroStation) => void;
  /** Modo guía: tocar una estación solo la consulta, sin leyenda de temperaturas. */
  onInspect?: (station: MetroStation) => void;
  selectedId?: string | null;
  highlightLine?: string | null;
}

export const HeatMap: React.FC<HeatMapProps> = ({
  catalog,
  guesses,
  reveal,
  onPick,
  onInspect,
  selectedId,
  highlightLine,
}) => {
  const [picked, setPicked] = useState<MetroStation | null>(null);

  const { points, routes, height } = useMemo(() => {
    const lons = catalog.stations.map((s) => s.coords.lon * LON_SCALE);
    const lats = catalog.stations.map((s) => s.coords.lat);
    const minX = Math.min(...lons);
    const maxY = Math.max(...lats);
    const scale = (WIDTH - PAD * 2) / (Math.max(...lons) - minX);
    const pts = new Map(
      catalog.stations.map((s) => [
        s.id,
        {
          x: PAD + (s.coords.lon * LON_SCALE - minX) * scale,
          y: PAD + (maxY - s.coords.lat) * scale,
        },
      ])
    );
    const byName = new Map(catalog.stations.map((s) => [s.name, s.id]));
    return {
      points: pts,
      routes: Object.entries(LINE_ROUTES).map(([line, names]) => ({
        line,
        path: names
          .split(',')
          .map((n) => pts.get(byName.get(n) ?? ''))
          .filter((p): p is { x: number; y: number } => Boolean(p))
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' '),
      })),
      height: PAD * 2 + (maxY - Math.min(...lats)) * scale,
    };
  }, [catalog.stations]);

  const guessed = new Set(guesses.map((g) => g.station.id));

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onPick && !onInspect) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * WIDTH;
    const y = ((e.clientY - box.top) / box.height) * height;
    let best: MetroStation | null = null;
    let bestDist = 40;
    for (const s of catalog.stations) {
      const p = points.get(s.id)!;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist && !guessed.has(s.id)) {
        best = s;
        bestDist = d;
      }
    }
    if (onInspect) {
      if (best) onInspect(best);
      return;
    }
    setPicked(best);
  };

  const markedId = onInspect ? selectedId : picked && !guessed.has(picked.id) ? picked.id : null;
  const pickedPoint = markedId ? points.get(markedId) : undefined;
  const revealPoint = reveal ? points.get(reveal.id) : undefined;

  return (
    <div className="max-w-md mx-auto space-y-2">
      <div className="rounded-xl border border-stone-200 bg-white shadow-2xs overflow-hidden">
        <svg
          viewBox={`0 0 ${WIDTH} ${height}`}
          className={`block w-full h-auto ${onPick || onInspect ? 'cursor-pointer' : ''}`}
          role="img"
          aria-label={
            onInspect ? 'Mapa del Metro' : 'Mapa del Metro con las zonas de calor de tus intentos'
          }
          onClick={handleClick}
        >
          <defs>
            {HEAT_LEVELS.map((h) => (
              <radialGradient key={h.id} id={`heat-${h.id}`}>
                <stop offset="0%" stopColor={h.color} stopOpacity="0.85" />
                <stop offset="100%" stopColor={h.color} stopOpacity="0" />
              </radialGradient>
            ))}
          </defs>

          {guesses.map((g) => {
            const p = points.get(g.station.id)!;
            return (
              <circle
                key={g.station.id}
                cx={p.x}
                cy={p.y}
                r={95}
                fill={`url(#heat-${heatLevel(g.distanceKm).id})`}
              />
            );
          })}

          {routes.map((r) => (
            <polyline
              key={r.line}
              points={r.path}
              fill="none"
              stroke={catalog.lineMeta[r.line]?.color}
              strokeWidth={6}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={!highlightLine ? 0.75 : highlightLine === r.line ? 1 : 0.15}
            />
          ))}

          {catalog.stations.map((s) => {
            const p = points.get(s.id)!;
            return (
              <circle
                key={s.id}
                cx={p.x}
                cy={p.y}
                r={5}
                fill="#fff"
                stroke="#44403c"
                strokeWidth={2}
              />
            );
          })}

          {guesses.map((g, i) => {
            const p = points.get(g.station.id)!;
            const heat = heatLevel(g.distanceKm);
            return (
              <g key={g.station.id}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={19}
                  fill={g.isWin ? '#10b981' : heat.color}
                  stroke="#fff"
                  strokeWidth={4}
                />
                <text
                  x={p.x}
                  y={p.y + 8}
                  textAnchor="middle"
                  fontSize={23}
                  fontWeight={800}
                  fill={g.isWin ? '#fff' : heat.textColor}
                >
                  {i + 1}
                </text>
              </g>
            );
          })}

          {/* Rosa de los vientos fija (solo en la guía): el norte siempre queda arriba */}
          {onInspect && (
            <g transform={`translate(110 ${height - 105}) scale(1.2)`} pointerEvents="none" aria-hidden="true">
              <circle r={50} fill="#fff" fillOpacity={0.9} stroke="#d6d3d1" strokeWidth={2} />
              <path
                d="M0,-46 L7,-7 L46,0 L7,7 L0,46 L-7,7 L-46,0 L-7,-7 Z"
                fill="#57534e"
                transform="rotate(45) scale(0.6)"
                opacity={0.55}
              />
              <path d="M0,-46 L9,-9 L46,0 L9,9 L0,46 L-9,9 L-46,0 L-9,-9 Z" fill="#292524" />
              <path d="M0,-46 L9,-9 L0,0 L-9,-9 Z" fill="#FF6A00" />
              {COMPASS.map(([label, x, y]) => (
                <text
                  key={label}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={label.length === 1 ? 28 : 19}
                  fontWeight={800}
                  fill={label === "N" ? "#EA580C" : "#44403c"}
                  stroke="#fff"
                  strokeWidth={5}
                  paintOrder="stroke"
                >
                  {label}
                </text>
              ))}
            </g>
          )}

          {revealPoint && (
            <text x={revealPoint.x} y={revealPoint.y + 18} textAnchor="middle" fontSize={52}>
              🎯
            </text>
          )}

          {pickedPoint && (
            <circle
              cx={pickedPoint.x}
              cy={pickedPoint.y}
              r={17}
              fill="none"
              stroke="#1c1917"
              strokeWidth={5}
            />
          )}
        </svg>
      </div>

      {onPick && picked && !guessed.has(picked.id) && (
        <button
          type="button"
          onClick={() => {
            onPick(picked);
            setPicked(null);
          }}
          className="animate-reveal w-full py-2 rounded-lg text-xs font-bold text-white bg-[#FF6A00] hover:bg-[#EA580C] cursor-pointer"
        >
          Probar {picked.name}
        </button>
      )}

      {!onInspect && (
      <div className="flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[10px] font-semibold text-stone-600">
        {HEAT_LEVELS.map((h) => (
          <span key={h.id} className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: h.color }} />
            {h.label} {Number.isFinite(h.maxKm) ? `≤${h.maxKm} km` : '>8 km'}
          </span>
        ))}
      </div>
      )}
    </div>
  );
};
