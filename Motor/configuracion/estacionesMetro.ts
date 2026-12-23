import type { IconOp } from '../src/engines/attribute-dle/stationIcons';
import type { PixelLayer } from '../src/engines/attribute-dle/pixelArt';
import type { MetroLevel } from './types';

/** Viñeta pixelada (espacio 32x32, una capa por color). */
export interface StationPanel {
  background: string;
  layers: PixelLayer[];
  caption: string;
}

/**
 * Texto propio por estación. Solo las estaciones con texto tienen ficha en /metro/estacion/<slug>.
 * En los textos, **así** se marca lo que va en negritas. El símbolo se toma de `stationIcons.js`.
 */
export interface StationEditorial {
  /** Descripción para buscadores (≤160 caracteres). */
  description: string;
  /** Gancho de una o dos frases cortas. */
  hook: string;
  meaning: string;
  /** Cuadros extra para animar el símbolo (el cuadro 0 es el dibujo de Difuso). */
  symbolFrames?: IconOp[][];
  /** La historia del nombre en cuatro viñetas. */
  panels: StationPanel[];
  /** La versión larga, plegada. */
  story: string[];
  /** Llegada de cada línea, en orden. */
  arrivals: { line: string; date: string; text: string }[];
  /** Nivel del andén de cada línea, cuando cambia entre líneas. */
  levelByLine?: Record<string, MetroLevel>;
  /** Sus pistas en el juego, con lo que suele confundir. */
  tips: string[];
  sources: { label: string; href: string }[];
}

const F = 1 as const;
const wave = (x: number, y: number, n: number, w = 1): IconOp[] =>
  Array.from({ length: n }, (_, i): IconOp => ['L', [x + i * 3, y + (i % 2 ? 0 : 1)], [x + (i + 1) * 3, y + (i % 2 ? 1 : 0)], F, w]);
/** Arco de espiral: remolino visto desde arriba. */
const spiral = (cx: number, cy: number, r: number, turns: number, phase: number, w: number): IconOp[] => {
  const n = Math.round(turns * 18);
  const pt = (i: number): [number, number] => {
    const a = phase + (i / n) * turns * 2 * Math.PI;
    const k = r * (1 - i / n) + 0.8;
    return [cx + k * Math.cos(a), cy + k * 0.8 * Math.sin(a)];
  };
  return Array.from({ length: n }, (_, i): IconOp => ['L', pt(i), pt(i + 1), F, w]);
};
/** Bandera ondeando: `pole` es la x del asta y `dir` el lado; `k` va de -1 a 1. */
const flag = (pole: number, dir: 1 | -1, top: number, len: number, height: number, k: number): IconOp => {
  const xs = [0, 1, 2, 3].map((i) => pole + (dir * len * i) / 3);
  const dy = [0, 1.5 * k, 0, 1.5 * k];
  return ['P', [...xs.map((x, i): [number, number] => [x, top + dy[i]]), ...xs.map((x, i): [number, number] => [x, top + height + (i ? dy[i] : 0)]).reverse()], F];
};
const flags = (k: number): IconOp[] => [flag(10.5, -1, 4.5, 9, 9, k), flag(21.5, 1, 4.5, 9, 9, k)];
/** Encoge figuras hacia un punto: algo que se acerca desde lejos. */
const shrink = (ops: IconOp[], k: number, cx = 16, cy = 26): IconOp[] => {
  const x = (v: number) => cx + (v - cx) * k;
  const y = (v: number) => cy + (v - cy) * k;
  return ops.map((o): IconOp =>
    o[0] === 'E' ? ['E', x(o[1]), y(o[2]), o[3] * k, o[4] * k, o[5]] : o[0] === 'P' ? ['P', o[1].map(([a, b]): [number, number] => [x(a), y(b)]), o[2]] : ['L', [x(o[1][0]), y(o[1][1])], [x(o[2][0]), y(o[2][1])], o[3], o[4] * k]
  );
};
const APPROACH = [0.25, 0.4, 0.55, 0.75];
const arriving = (color: string, ops: IconOp[]): PixelLayer => ({ color, ops, frames: APPROACH.map((k) => shrink(ops, k)), seq: [1, 1, 1, 2, 2, 3, 3, 4, 4, 0] });
const BOB: [number, number][] = [[0, 0], [0, 0], [0, 1], [0, 1], [0, 2], [0, 2], [0, 1], [0, 1], [0, 0], [0, 0]];
const DRIFT: [number, number][] = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 0], [3, 0], [2, 0], [1, 0], [0, 0], [0, 0]];
/** Remolino en 6 cuadros: dos brazos opuestos, media vuelta por ciclo. */
const whirl = (i: number): IconOp[] => [0, Math.PI].flatMap((p) => spiral(16, 17, 13, 2.6, p + (i / 6) * Math.PI, 1.1));
/** Canoa vista desde arriba dando vueltas hacia el centro del remolino. */
const swirlBoat = (i: number, n: number): IconOp[] => {
  const a = -0.95 + (i / n) * 2.6 * Math.PI;
  const r = 11 * (1 - i / n);
  const k = 1 - (0.65 * i) / n;
  const [x, y] = [16 + r * Math.cos(a), 17 + r * 0.8 * Math.sin(a)];
  const [ux, uy] = [-Math.sin(a) * 4.5 * k, Math.cos(a) * 4.5 * k];
  return [['L', [x - ux, y - uy], [x + ux, y + uy], F, 3.6 * k]];
};
const C = { sky: '#FDE3C0', night: '#1E1B4B', sun: '#FF9F43', water: '#1F78A8', deep: '#155A80', foam: '#BFE6F5', wood: '#51280E', pink: '#F04E98', skin: '#A8623A', orange: '#F26A1B', white: '#FFFFFF', grey: '#57534E' };

/** Clave: id de la estación en el catálogo. */
export const STATION_EDITORIAL: Record<string, StationEditorial> = {
  'metro-pantitlan': {
    description:
      'Qué significa Pantitlán, por qué su símbolo son dos banderas y cómo llegaron las líneas 1, 5, 9 y A a la estación más concurrida del Metro CDMX.',
    hook: 'Donde hoy transbordas, había **remolinos que se tragaban canoas**.',
    meaning: 'Entre banderas',
    symbolFrames: [0, -1, 0].map((k): IconOp[] => [
      ['L', [12, 3.5], [12, 23], F, 1.8],
      ['L', [20, 3.5], [20, 23], F, 1.8],
      flag(12, -1, 4, 10.5, 9, k),
      flag(20, 1, 4, 10.5, 9, k),
      ...[[3, 23.5, 6], [7, 28, 4]].flatMap(([x, y, n]) =>
        Array.from({ length: n }, (_, i): IconOp => ['L', [x + i * 4.5, y + (i % 2 ? 0 : 1.6)], [x + (i + 1) * 4.5, y + (i % 2 ? 1.6 : 0)], F, 1.6])
      ),
    ]),
    panels: [
      {
        background: C.sky,
        caption: '**Era un lago.** Por aquí se pasaba en canoa.',
        layers: [
          { color: C.sun, ops: [['E', 24, 8, 4, 4, F]] },
          { color: C.water, ops: [['P', [[0, 19], [32, 19], [32, 32], [0, 32]], F]] },
          { color: C.skin, moves: BOB, ops: [['E', 13, 10.5, 1.7, 1.7, F]] },
          { color: C.white, moves: BOB, ops: [['P', [[11.2, 12.5], [14.8, 12.5], [15.5, 18.5], [10.5, 18.5]], F]] },
          { color: C.wood, moves: BOB, ops: [['P', [[3, 17], [6, 18.3], [20, 18.3], [23, 17], [20.5, 21.5], [5.5, 21.5]], F], ['L', [18, 9], [15, 24], F, 0.9]] },
          { color: C.foam, moves: DRIFT, ops: [...wave(1, 24, 4), ...wave(18, 26, 4), ...wave(6, 29, 5)] },
        ],
      },
      {
        background: C.water,
        caption: '**Tenía remolinos.** Se llevaban las canoas.',
        layers: [
          { color: C.deep, ops: [['E', 16, 17, 13.5, 11, F]] },
          { color: C.foam, ops: whirl(0), frames: [1, 2, 3, 4, 5].map(whirl) },
          { color: C.night, ops: [['E', 16, 17, 2.4, 1.9, F]] },
          { color: C.wood, ops: swirlBoat(0, 16), frames: [...Array.from({ length: 15 }, (_, i) => swirlBoat(i + 1, 16)), []], seq: Array.from({ length: 17 }, (_, i) => i) },
        ],
      },
      {
        background: C.sky,
        caption: '**Pusieron dos banderas:** cuidado, no pases.',
        layers: [
          { color: C.water, ops: [['P', [[0, 23], [32, 23], [32, 32], [0, 32]], F]] },
          { color: C.wood, ops: [['L', [11, 4], [11, 26], F, 1.4], ['L', [21, 4], [21, 26], F, 1.4]] },
          { color: C.pink, ops: flags(1), frames: [1, 0, 0, -1, -1, 0, 0].map(flags) },
          { color: C.foam, moves: DRIFT, ops: [...wave(1, 25, 3), ...wave(12.5, 26, 2), ...wave(23, 25, 3), ...wave(7, 29, 6)] },
        ],
      },
      {
        background: C.night,
        caption: '**Hoy es estación.** Y conservó el nombre.',
        layers: [
          { color: C.grey, ops: [['P', [[0, 27], [32, 27], [32, 32], [0, 32]], F]] },
          arriving(C.orange, [['P', [[6, 6], [8, 4], [24, 4], [26, 6], [26, 26], [6, 26]], F]]),
          arriving(C.foam, [['P', [[8, 9], [15, 9], [15, 17], [8, 17]], F], ['P', [[17, 9], [24, 9], [24, 17], [17, 17]], F]]),
          arriving(C.white, [['E', 9.5, 21.5, 1.5, 1.5, F], ['E', 22.5, 21.5, 1.5, 1.5, F], ['P', [[11, 5.3], [21, 5.3], [21, 7.3], [11, 7.3]], F]]),
          { color: C.sun, ops: [['P', [[0, 28], [32, 28], [32, 29], [0, 29]], F]] },
        ],
      },
    ],
    story: [
      'Pantitlán viene del náhuatl y significa **«entre banderas»**. En tiempos de los mexicas, este lugar formaba parte del **lago de Texcoco**.',
      'Según cuenta el propio Metro, aquí había un desagüe donde se formaban **remolinos tan fuertes que se llevaban las canoas**. Para avisar del peligro se colocaron dos postes: las banderas del nombre.',
      'Por eso el símbolo de la estación son **dos banderas**. Si recuerdas el símbolo, recuerdas el nombre.',
    ],
    arrivals: [
      { line: '5', date: '19 de diciembre de 1981', text: '**La primera fue la amarilla.** Venía de Consulado.' },
      { line: '1', date: '22 de agosto de 1984', text: 'La rosa llegó **casi 15 años después** de inaugurarse.' },
      { line: '9', date: '26 de agosto de 1987', text: 'Abrió la ruta directa a **Centro Médico**.' },
      { line: 'A', date: '12 de agosto de 1991', text: 'El Metro salió por el oriente hasta **La Paz, Estado de México**.' },
    ],
    levelByLine: { '1': 'Subterránea', '5': 'Superficial', '9': 'Elevada', A: 'Subterránea' },
    tips: [
      'Su año es **1981**, no 1969: la Línea 5 llegó antes que la 1.',
      'En profundidad cuenta como **subterránea**, aunque tenga tres niveles.',
      'Está en **dos alcaldías**: Venustiano Carranza e Iztacalco.',
    ],
    sources: [
      { label: 'STC Metro (nombre y símbolo)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-1/pantitlan' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (niveles y afluencia)', href: 'https://es.wikipedia.org/wiki/Pantitl%C3%A1n_(estaci%C3%B3n)' },
    ],
  },
};

export const stationSlug = (id: string) => id.replace(/^metro-/, '');
/** Ruta de la ficha, o null si la estación todavía no tiene. */
export const stationPath = (id: string) => (STATION_EDITORIAL[id] ? `/metro/estacion/${stationSlug(id)}` : null);
