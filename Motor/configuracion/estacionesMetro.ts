import { ICONS, type IconOp } from '../src/engines/attribute-dle/stationIcons';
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
  /** El nombre es de una persona: «¿Quién fue…?» en vez de «¿Qué significa…?». */
  person?: boolean;
  /** El nombre no es una traducción: el título pregunta «¿Por qué…?» y `meaning` lo contesta. */
  why?: boolean;
  /** Cuadros extra para animar el símbolo (el cuadro 0 es el dibujo de Difuso). */
  symbolFrames?: IconOp[][];
  /** Viñeta que la representa en la guía (0 a 3). */
  cover: number;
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
/** Mueve figuras sin cambiarlas. */
const shift = (ops: IconOp[], dx: number, dy: number): IconOp[] =>
  ops.map((o): IconOp =>
    o[0] === 'E' ? ['E', o[1] + dx, o[2] + dy, o[3], o[4], o[5]] : o[0] === 'P' ? ['P', o[1].map(([a, b]): [number, number] => [a + dx, b + dy]), o[2]] : ['L', [o[1][0] + dx, o[1][1] + dy], [o[2][0] + dx, o[2][1] + dy], o[3], o[4]]
  );
/** Árbol con la base en (x, y). */
export const tree = (x: number, y: number, k: number): IconOp[] => [
  ['L', [x, y], [x, y - 7 * k], F, 2 * k],
  ['E', x, y - 10 * k, 5 * k, 4.5 * k, F],
  ['E', x, y - 14 * k, 3.6 * k, 3.4 * k, F],
];
const stars = (k: number): IconOp[] => (k ? [[4, 4], [13, 6], [19, 3]] : [[7, 7], [15, 3], [20, 8]]).map(([x, y]): IconOp => ['E', x, y, 0.6, 0.6, F]);
/** Ojos abiertos (1) o cerrados (0). */
const eyes = (open: number, y = 12.3): IconOp[] => [13.5, 18.5].map((x): IconOp => ['E', x, y, 0.9, open ? 1 : 0.35, F]);
/** Persona chiquita con los pies en (x, y). */
const walker = (x: number, y = 30): IconOp[] => [['E', x, y - 7.5, 1.4, 1.4, F], ['L', [x, y - 5], [x, y - 3], F, 2.6], ['L', [x, y - 3], [x - 1.1, y], F, 1.1], ['L', [x, y - 3], [x + 1.1, y], F, 1.1]];
/** Destello de cuatro rayos. */
const burst = (x: number, y: number, k: number): IconOp[] => [0, 45, 90, 135].map((a): IconOp => {
  const [dx, dy] = [Math.cos((a * Math.PI) / 180) * 3.2 * k, Math.sin((a * Math.PI) / 180) * 3.2 * k];
  return ['L', [x - dx, y - dy], [x + dx, y + dy], F, 1.2];
});
/** Vagón de perfil y sus ventanas. */
export const car = (x: number, y: number): IconOp[] => [['P', [[x, y + 1], [x + 1, y], [x + 18, y], [x + 19, y + 1], [x + 19, y + 6.5], [x, y + 6.5]], F]];
export const windows = (x: number, y: number): IconOp[] => [2, 6, 10, 14].map((d): IconOp => ['P', [[x + d, y + 1.7], [x + d + 3, y + 1.7], [x + d + 3, y + 4], [x + d, y + 4]], F]);
/** Locomotora de vapor de perfil (mira a la izquierda). */
const steamer: IconOp[] = [['P', [[5, 15], [20, 15], [20, 22], [5, 22]], F], ['P', [[19, 10], [28, 10], [28, 22], [19, 22]], F], ['P', [[7, 9], [10.5, 9], [10, 15], [7.5, 15]], F], ['E', 14, 14.5, 1.8, 1.8, F], ['P', [[5, 19], [5, 25], [1.5, 25]], F]];
const puffs = (k: number): IconOp[] => [0, 1, 2].map((i): IconOp => ['E', 9 + (i * 4 + k * 1.3), 7 - i * 1.6 - k * 0.4, 1.6 + i * 0.6, 1.3 + i * 0.5, F]);
const rain = (k: number): IconOp[] => [3, 9, 15, 21, 27].flatMap((x, i): IconOp[] => [0, 11].map((d): IconOp => ['L', [x, ((i * 5 + d + k * 3) % 22) + 1], [x - 0.8, ((i * 5 + d + k * 3) % 22) + 3.2], F, 0.8]));
const figures = ICONS['metro-indios-verdes'].ops;
const birds = (k: number): IconOp[] => ICONS['metro-universidad'].ops.map((o, i) => (i === 5 || i === 6 ? shift([o], (i === 5 ? -1 : 1) * k * 0.7, -k)[0] : o));
/** Milpa: cada mata crece con `k` de 0 a 1. */
const corn = (k: number): IconOp[] => [5, 11, 17, 23, 28].flatMap((x, i): IconOp[] => { const y = 23 + (i % 2) * 4; const h = 3 + 7 * k; return [['L', [x, y], [x, y - h], F, 1], ['L', [x, y - h * 0.4], [x - 2 * k - 0.6, y - h * 0.75], F, 1], ['L', [x, y - h * 0.4], [x + 2 * k + 0.6, y - h * 0.75], F, 1]]; });
const twinkle = (k: number): IconOp[] => (k ? [[4, 5], [27, 7], [6, 26], [26, 26]] : [[8, 3], [29, 13], [3, 17], [23, 29]]).flatMap(([x, y]): IconOp[] => [['L', [x - 1.2, y], [x + 1.2, y], F, 0.7], ['L', [x, y - 1.2], [x, y + 1.2], F, 0.7]]);
const APPROACH = [0.25, 0.4, 0.55, 0.75];
const arriving = (color: string, ops: IconOp[]): PixelLayer => ({ color, ops, frames: APPROACH.map((k) => shrink(ops, k)), seq: [1, 1, 1, 2, 2, 3, 3, 4, 4, 0] });
const BOB: [number, number][] = [[0, 0], [0, 0], [0, 1], [0, 1], [0, 2], [0, 2], [0, 1], [0, 1], [0, 0], [0, 0]];
export const DRIFT: [number, number][] = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 0], [3, 0], [2, 0], [1, 0], [0, 0], [0, 0]];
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
export const C = { sky: '#FDE3C0', night: '#1E1B4B', sun: '#FF9F43', water: '#1F78A8', deep: '#155A80', foam: '#BFE6F5', wood: '#51280E', pink: '#F04E98', skin: '#A8623A', orange: '#F26A1B', white: '#FFFFFF', grey: '#57534E', leaf: '#5E9C3F', forest: '#2F6B3A', stone: '#C9B79C', earth: '#8A5A34', clay: '#B5562B', verdigris: '#4FA08B' };
const DIG: [number, number][] = [[0, 0], [-1, 2], [-2, 4], [-2, 4], [-1, 2], [0, 0], [0, 0]];

/** Viñeta de cierre: el tren llega de frente. */
const train = (caption: string): StationPanel => ({
  background: C.night,
  caption,
  layers: [
    { color: C.grey, ops: [['P', [[0, 27], [32, 27], [32, 32], [0, 32]], F]] },
    arriving(C.orange, [['P', [[6, 6], [8, 4], [24, 4], [26, 6], [26, 26], [6, 26]], F]]),
    arriving(C.foam, [['P', [[8, 9], [15, 9], [15, 17], [8, 17]], F], ['P', [[17, 9], [24, 9], [24, 17], [17, 17]], F]]),
    arriving(C.white, [['E', 9.5, 21.5, 1.5, 1.5, F], ['E', 22.5, 21.5, 1.5, 1.5, F], ['P', [[11, 5.3], [21, 5.3], [21, 7.3], [11, 7.3]], F]]),
    { color: C.sun, ops: [['P', [[0, 28], [32, 28], [32, 29], [0, 29]], F]] },
  ],
});

/** Clave: id de la estación en el catálogo. */
export const STATION_EDITORIAL: Record<string, StationEditorial> = {
  'metro-pantitlan': {
    cover: 2,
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
      train('**Hoy es estación.** Y conservó el nombre.'),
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
  'metro-chapultepec': {
    cover: 0,
    description:
      'Qué significa Chapultepec, por qué su símbolo es un chapulín y cómo fue la primera terminal poniente de la Línea 1 del Metro CDMX en 1969.',
    hook: 'Su símbolo es un **chapulín** porque su nombre lo dice.',
    meaning: 'Cerro del chapulín',
    symbolFrames: [-1, -3, -4, -4, -3, -1, 0, 0].map((dy) => shift(ICONS['metro-chapultepec'].ops, 0, dy)),
    panels: [
      {
        background: C.sky,
        caption: '**Cerro del chapulín.** Eso dice su nombre en náhuatl.',
        layers: [
          { color: C.sun, ops: [['E', 26, 6, 3.2, 3.2, F]] },
          { color: C.leaf, ops: [['E', 16, 34, 20, 14, F]] },
          { color: C.night, moves: [[0, 0], [0, -3], [0, -6], [0, -8], [0, -8], [0, -6], [0, -3], [0, 0], [0, 0], [0, 0]], ops: shrink(ICONS['metro-chapultepec'].ops, 0.58, 15, 32).map((o) => shift([o], 0, -8)[0]) },
        ],
      },
      {
        background: C.night,
        caption: '**Era un bosque sagrado** para los mexicas.',
        layers: [
          { color: C.foam, ops: [['E', 25, 7, 3.6, 3.6, F], ['E', 26.6, 6, 3, 3, null]] },
          { color: C.white, ops: stars(0), frames: [stars(1), stars(1), stars(0), stars(0)] },
          { color: C.forest, ops: [...tree(5, 29, 0.95), ...tree(27, 29, 0.9), ...tree(16, 29, 1.1)] },
          { color: C.leaf, ops: [...tree(10.5, 30, 0.6), ...tree(21.5, 30, 0.6), ['P', [[0, 29], [32, 29], [32, 32], [0, 32]], F]] },
        ],
      },
      {
        background: C.sky,
        caption: '**En 1847 los cadetes** defendieron el Castillo.',
        layers: [
          { color: C.leaf, ops: [['P', [[0, 32], [0, 28], [7, 22.5], [25, 22.5], [32, 28], [32, 32]], F]] },
          { color: C.stone, ops: [['P', [[5, 15], [27, 15], [27, 23], [5, 23]], F], ['P', [[12.5, 9.5], [19.5, 9.5], [19.5, 16], [12.5, 16]], F], ...[5, 9, 21, 25].map((x): IconOp => ['P', [[x, 13.5], [x + 2, 13.5], [x + 2, 15], [x, 15]], F])] },
          { color: C.grey, ops: [...[7.5, 11.5, 20.5, 24.5].map((x): IconOp => ['L', [x, 18], [x, 20], F, 1.6]), ['P', [[14.5, 18.5], [17.5, 18.5], [17.5, 23], [14.5, 23]], F], ['E', 16, 12.7, 1.3, 1.3, F], ['L', [16, 2], [16, 9.5], F, 0.9]] },
          { color: C.pink, ops: [flag(16.3, 1, 2, 7.5, 4, 0.6)], frames: [0, -0.6, 0].map((k) => [flag(16.3, 1, 2, 7.5, 4, k)]) },
        ],
      },
      train('**En 1969 llegó el Metro.** Aquí terminaba la línea.'),
    ],
    story: [
      'Chapultepec viene del náhuatl y significa **«cerro del chapulín»**. Según el Metro, la palabra casi no ha cambiado: solo se movió el acento.',
      'Los mexicas consideraban **sagrado** este bosque. En el cerro está el Castillo: ahí se instaló el **Colegio Militar** en 1842, y sus cadetes lo defendieron en 1847.',
      'La estación abrió con la **primera línea del Metro** y fue su terminal poniente. En abril de 1970 la línea siguió a Juanacatlán.',
    ],
    arrivals: [{ line: '1', date: '4 de septiembre de 1969', text: 'Abrió el **primer día del Metro**, como terminal poniente de la Línea 1.' }],
    tips: [
      'Es de **1969**: abrió el primer día del Metro.',
      'Está en **dos alcaldías**: Miguel Hidalgo y Cuauhtémoc.',
      'Tiene **una sola línea**, aunque mucha gente la use para otros transportes.',
    ],
    sources: [
      { label: 'STC Metro (nombre, símbolo e historia)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-1/chapultepec' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (nivel y afluencia)', href: 'https://es.wikipedia.org/wiki/Chapultepec_(estaci%C3%B3n)' },
    ],
  },
  'metro-pino-suarez': {
    cover: 2,
    description:
      'Quién fue Pino Suárez, por qué su símbolo es una pirámide y cómo apareció el adoratorio de Ehécatl al construir el Metro CDMX.',
    hook: 'Aquí transbordas junto a un **adoratorio mexica de verdad**.',
    meaning: 'Vicepresidente de México',
    person: true,
    symbolFrames: [1, 2, 3, 2, 1].map((k): IconOp[] => [...shift(ICONS['metro-pino-suarez'].ops, 0, 0), ['L', [16 - 3 * k, 6], [16 + 3 * k, 6], F, 1.3], ['L', [18 - 2 * k, 3.5], [18 + 2 * k, 3.5], F, 1.2]]),
    panels: [
      {
        background: C.sky,
        caption: '**José María Pino Suárez** fue vicepresidente de Madero.',
        layers: [
          { color: C.night, ops: [['P', [[4, 32], [6, 25], [12, 22], [20, 22], [26, 25], [28, 32]], F]] },
          { color: C.white, ops: [['P', [[12.5, 22], [19.5, 22], [16, 30]], F]] },
          { color: C.skin, ops: [['E', 16, 13, 6.2, 7.6, F], ['P', [[13.5, 18], [18.5, 18], [18.5, 23], [16, 25], [13.5, 23]], F]] },
          { color: C.night, ops: [['P', [[15, 24], [17, 24], [17.6, 30], [14.4, 30]], F], ['E', 16, 7, 6.6, 3.6, F], ['L', [10, 7], [9.8, 12], F, 1.6], ['L', [22, 7], [22.2, 12], F, 1.6], ['L', [12.8, 16.8], [16, 16], F, 1.5], ['L', [16, 16], [19.2, 16.8], F, 1.5]] },
          { color: C.night, ops: eyes(1), frames: [eyes(1), eyes(1), eyes(0), eyes(1), eyes(1)] },
        ],
      },
      {
        background: C.earth,
        caption: '**Al excavar para el Metro** apareció un adoratorio.',
        layers: [
          { color: C.sky, ops: [['P', [[0, 0], [32, 0], [32, 8], [24, 8], [20, 16], [8, 16], [5, 8], [0, 8]], F]] },
          { color: C.stone, ops: shrink(ICONS['metro-pino-suarez'].ops, 0.72, 14, 31) },
          { color: C.wood, moves: DIG, ops: [['L', [27, 1], [21.5, 10], F, 1.3]] },
          { color: C.grey, moves: DIG, ops: [['P', [[19.5, 9], [23, 11], [21.5, 15], [18, 14.5]], F]] },
        ],
      },
      {
        background: C.water,
        caption: '**Era de Ehécatl,** el dios del viento.',
        layers: [
          { color: C.leaf, ops: [['P', [[0, 28], [32, 28], [32, 32], [0, 32]], F]] },
          { color: C.stone, ops: shrink(ICONS['metro-pino-suarez'].ops, 0.85, 16, 29) },
          { color: C.foam, moves: DRIFT, ops: [['L', [2, 5], [17, 5], F, 1.2], ['L', [17, 5], [19, 3], F, 1.2], ['L', [19, 3], [17, 1.8], F, 1.2], ['L', [8, 8.5], [25, 8.5], F, 1.2], ['L', [25, 8.5], [27, 6.5], F, 1.2], ['L', [27, 6.5], [25, 5.2], F, 1.2]] },
        ],
      },
      {
        background: C.night,
        caption: '**Sigue ahí.** Lo ves al transbordar entre la 1 y la 2.',
        layers: [
          { color: C.grey, ops: [['P', [[0, 26], [32, 26], [32, 32], [0, 32]], F]] },
          { color: C.stone, ops: shrink(ICONS['metro-pino-suarez'].ops, 0.75, 16, 27) },
          { color: C.sun, ops: [['P', [[4, 2], [28, 2], [28, 3.5], [4, 3.5]], F]] },
          { color: C.pink, moves: DRIFT, ops: walker(4) },
          { color: C.foam, moves: DRIFT.map(([x, y]): [number, number] => [-x, y]), ops: walker(27) },
        ],
      },
    ],
    story: [
      '**José María Pino Suárez** fue periodista, poeta y vicepresidente de Francisco I. Madero. Los dos fueron asesinados en 1913, en la **Decena Trágica**. La estación se llama así por la avenida que lleva su nombre.',
      'El símbolo cuenta otra historia: es el **adoratorio de Ehécatl**, dios mexica del viento. Apareció en las excavaciones del Metro y el área se exploró entre 1967 y 1970.',
      'Es de **base circular** y está en el pasillo que une las líneas 1 y 2. Según Wikipedia, el INAH la llama **la zona arqueológica más pequeña de México**.',
    ],
    arrivals: [
      { line: '1', date: '4 de septiembre de 1969', text: '**La primera fue la rosa.** Abrió el día que nació el Metro.' },
      { line: '2', date: '1 de agosto de 1970', text: 'La azul arrancó **desde aquí** hacia Tasqueña.' },
    ],
    tips: [
      'Su año es **1969**, no 1970: la Línea 1 llegó antes que la 2.',
      'Está en **Cuauhtémoc**, y en ninguna otra alcaldía.',
      'Es de las **más usadas**: su afluencia cuenta como «Muy alta».',
    ],
    sources: [
      { label: 'STC Metro (símbolo)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-1/pino-suarez' },
      { label: 'STC Metro (pirámide de Ehécatl)', href: 'https://www.metro.cdmx.gob.mx/piramide-de-ehecatl' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (nombre, nivel y afluencia)', href: 'https://es.wikipedia.org/wiki/Pino_Su%C3%A1rez_(estaci%C3%B3n_del_Metro_de_Ciudad_de_M%C3%A9xico)' },
    ],
  },
  'metro-balderas': {
    cover: 1,
    description:
      'Quién fue Balderas, por qué su símbolo es un cañón y qué pasó en la Ciudadela durante la Decena Trágica. Líneas 1 y 3 del Metro CDMX.',
    hook: 'Ese **cañón** existe: está en el jardín de la Ciudadela.',
    meaning: 'Militar caído en 1847',
    person: true,
    symbolFrames: [1, 2, 2, 1].map((k): IconOp[] => shift(ICONS['metro-balderas'].ops, -k, k * 0.6)),
    panels: [
      {
        background: C.sky,
        caption: '**Lucas Balderas** murió en la batalla de Molino del Rey.',
        layers: [
          { color: C.deep, ops: [['P', [[4, 32], [6, 25], [12, 22], [20, 22], [26, 25], [28, 32]], F]] },
          { color: C.sun, ops: [['L', [6, 25], [11, 24], F, 2.2], ['L', [21, 24], [26, 25], F, 2.2], ...[25.5, 28, 30.5].map((y): IconOp => ['E', 16, y, 0.9, 0.9, F])] },
          { color: C.skin, ops: [['E', 16, 15, 5.8, 6.8, F], ['P', [[13.5, 20], [18.5, 20], [18.5, 23.5], [13.5, 23.5]], F]] },
          { color: C.night, ops: [['P', [[10, 11], [10.8, 3], [21.2, 3], [22, 11]], F], ['P', [[8.5, 10.5], [23.5, 10.5], [23.5, 12.2], [8.5, 12.2]], F], ['L', [13.5, 18.2], [18.5, 18.2], F, 1.4]] },
          { color: C.pink, ops: [['E', 16, 6.5, 1.8, 1.8, F]] },
          { color: C.night, ops: eyes(1, 14.8), frames: [eyes(1, 14.8), eyes(1, 14.8), eyes(0, 14.8), eyes(1, 14.8), eyes(1, 14.8)] },
        ],
      },
      {
        background: C.sky,
        caption: '**Su símbolo es un cañón.** Recuerda la Decena Trágica.',
        layers: [
          { color: C.leaf, ops: [['P', [[0, 26], [32, 26], [32, 32], [0, 32]], F]] },
          { color: C.night, moves: [[0, 0], [-2, 1], [-3, 1], [-2, 1], [-1, 0], [0, 0], [0, 0], [0, 0]], ops: shrink(ICONS['metro-balderas'].ops, 0.8, 9, 30) },
          { color: C.grey, ops: [], frames: [[['E', 27, 11, 2, 2, F]], [['E', 28, 9.5, 3, 3, F], ['E', 25, 8, 2, 2, F]], [['E', 28, 7, 3.4, 3, F], ['E', 24, 5.5, 2.6, 2.4, F]], [['E', 28, 4.5, 2.4, 2, F]], [], []] },
        ],
      },
      {
        background: C.night,
        caption: '**En 1913 hubo combates** en la Ciudadela.',
        layers: [
          { color: C.stone, ops: [['P', [[3, 15], [29, 15], [29, 28], [3, 28]], F], ...[3, 7.6, 12.2, 16.8, 21.4, 26].map((x): IconOp => ['P', [[x, 13], [x + 3, 13], [x + 3, 15], [x, 15]], F])] },
          { color: C.grey, ops: [['P', [[0, 28], [32, 28], [32, 32], [0, 32]], F], ['P', [[13, 20], [19, 20], [19, 28], [13, 28]], F], ...[7, 25].map((x): IconOp => ['L', [x, 19.5], [x, 23], F, 2.4])] },
          { color: C.sun, ops: burst(8, 8, 1), frames: [burst(23, 6, 1.3), [], burst(16, 9, 1), burst(27, 10, 0.8), []] },
        ],
      },
      {
        background: C.sky,
        caption: '**Hoy es una biblioteca:** la Biblioteca de México.',
        layers: [
          { color: C.wood, ops: [['P', [[2, 27], [30, 27], [30, 30], [2, 30]], F]] },
          { color: C.water, ops: [['P', [[4, 8], [9, 8], [9, 27], [4, 27]], F], ['P', [[23, 11], [28, 11], [28, 27], [23, 27]], F]] },
          { color: C.pink, moves: [[0, 0], [0, -2], [0, -4], [0, -6], [0, -6], [0, -4], [0, -2], [0, 0], [0, 0]], ops: [['P', [[10, 11], [15, 11], [15, 27], [10, 27]], F]] },
          { color: C.orange, ops: [['P', [[16, 6], [22, 6], [22, 27], [16, 27]], F]] },
          { color: C.white, ops: [['P', [[5, 11], [8, 11], [8, 13], [5, 13]], F], ['P', [[17, 9], [21, 9], [21, 12], [17, 12]], F], ['P', [[24, 14], [27, 14], [27, 16], [24, 16]], F]] },
        ],
      },
    ],
    story: [
      'La estación toma su nombre de la avenida Balderas, en honor a **Lucas Balderas**. Murió el 8 de septiembre de 1847 en la **batalla de Molino del Rey**, durante la intervención estadounidense.',
      'El símbolo es el **cañón** que se conserva en el jardín de la Ciudadela. Recuerda la **Decena Trágica** de 1913, el levantamiento contra el presidente Francisco I. Madero.',
      'La Ciudadela nació como **fábrica de puros y cigarros** y después fue cuartel. Hoy es sede de la Biblioteca de México y del Centro de la Imagen.',
    ],
    arrivals: [
      { line: '1', date: '4 de septiembre de 1969', text: '**La primera fue la rosa.** Abrió el día que nació el Metro.' },
      { line: '3', date: '20 de noviembre de 1970', text: 'La verde olivo abrió su **primer tramo**, de Tlatelolco a Hospital General.' },
    ],
    tips: [
      'Su año es **1969**, no 1970: la Línea 1 llegó antes que la 3.',
      'Su alcaldía es **Cuauhtémoc**, y ninguna más.',
      'Aunque es transbordo, su afluencia es **«Alta»**, no «Muy alta».',
    ],
    sources: [
      { label: 'STC Metro (símbolo)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-1/balderas' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (estación)', href: 'https://es.wikipedia.org/wiki/Balderas_(estaci%C3%B3n)' },
      { label: 'Lucas Balderas', href: 'https://es.wikipedia.org/wiki/Lucas_Balderas' },
      { label: 'La Ciudadela', href: 'https://es.wikipedia.org/wiki/La_Ciudadela_(ciudad_de_M%C3%A9xico)' },
    ],
  },
  'metro-tacubaya': {
    cover: 1,
    description:
      'Qué significa Tacubaya, por qué su símbolo es un cántaro y cuándo llegaron las líneas 1, 7 y 9 a una de las estaciones más usadas del Metro CDMX.',
    hook: 'Antes se juntaba **el agua**. Hoy se juntan **tres líneas**.',
    meaning: 'Donde se junta el agua',
    symbolFrames: [1, 2, 1].map((k): IconOp[] => ICONS['metro-tacubaya'].ops.map((o, i) => shift([o], i < 6 ? 0 : k, i < 6 ? k * 0.5 : 0)[0])),
    panels: [
      {
        background: C.leaf,
        caption: '**Donde se junta el agua.** Eso dice su nombre en náhuatl.',
        layers: [
          { color: C.sky, ops: [['P', [[0, 0], [32, 0], [32, 7], [25, 4], [16, 8], [7, 4], [0, 7]], F]] },
          { color: C.water, ops: [['L', [6, 5], [9, 13], F, 2.4], ['L', [9, 13], [15, 21], F, 3], ['L', [26, 5], [23, 13], F, 2.4], ['L', [23, 13], [17, 21], F, 3], ['E', 16, 25, 13, 5.5, F]] },
          { color: C.foam, moves: DRIFT, ops: [...wave(6, 23, 3), ...wave(16, 25, 3), ...wave(8, 27, 3)] },
        ],
      },
      {
        background: C.sky,
        caption: '**Por eso es un cántaro:** sirve para guardar agua.',
        layers: [
          { color: C.water, ops: [['E', 16, 1.5, 1.1, 1.5, F]], frames: [2, 4, 5].map((k): IconOp[] => [['E', 16, k, 1.2, 1.8, F]]) },
          { color: C.clay, ops: [['P', [[11, 8], [21, 8], [19.5, 12], [12.5, 12]], F], ['E', 16, 19, 9.5, 8.5, F], ['P', [[11, 25], [21, 25], [20, 29.5], [12, 29.5]], F]] },
          { color: C.wood, ops: [['L', [8, 17.5], [24, 17.5], F, 1.1], ['L', [8.5, 21.5], [23.5, 21.5], F, 1.1], ...[9, 13, 17, 21].map((x): IconOp => ['L', [x, 20.5], [x + 2, 18.5], F, 1])] },
        ],
      },
      {
        background: C.earth,
        caption: '**En 1970 fue la primera** en túnel profundo.',
        layers: [
          { color: C.sky, ops: [['P', [[0, 0], [32, 0], [32, 6], [0, 6]], F]] },
          { color: C.leaf, ops: [['P', [[0, 5], [32, 5], [32, 7], [0, 7]], F]] },
          { color: C.night, ops: [['P', [[2, 6], [8, 6], [23, 21], [32, 21], [32, 30], [17, 30], [17, 24]], F]] },
          { color: C.stone, ops: [['L', [3.5, 9.5], [18.5, 26.5], F, 1.2], ['P', [[17, 28], [32, 28], [32, 30], [17, 30]], F]] },
          { color: C.orange, ops: walker(6, 9.5), frames: [1, 2, 3, 4, 5, 6].map((k) => walker(6 + k * 2.2, 9.5 + k * 2.5)), seq: [0, 1, 2, 3, 4, 5, 6, 6, 6] },
        ],
      },
      {
        background: C.night,
        caption: '**Hoy cruzan tres líneas:** la 1, la 7 y la 9.',
        layers: [
          { color: C.grey, ops: [11, 20, 29].map((y): IconOp => ['L', [0, y], [32, y], F, 1]) },
          { color: C.pink, moves: DRIFT, ops: car(3, 4) },
          { color: C.orange, moves: DRIFT.map(([x, y]): [number, number] => [-x, y]), ops: car(10, 13) },
          { color: C.clay, moves: DRIFT, ops: car(5, 22) },
          { color: C.white, moves: DRIFT, ops: [...windows(3, 4), ...windows(5, 22)] },
          { color: C.white, moves: DRIFT.map(([x, y]): [number, number] => [-x, y]), ops: windows(10, 13) },
        ],
      },
    ],
    story: [
      'Según el Metro, Tacubaya quiere decir en náhuatl **«lugar donde se junta el agua»**. Por eso su símbolo es la silueta de un **cántaro**.',
      'Fue la **primera estación del Metro en túnel profundo**, según Wikipedia. Durante un tiempo fue la terminal de la Línea 1, hasta que en 1972 la línea llegó a Observatorio.',
      'Hoy cruzan aquí tres líneas y es la **terminal poniente de la Línea 9**.',
    ],
    arrivals: [
      { line: '1', date: '20 de noviembre de 1970', text: '**La primera fue la rosa.** Venía de Juanacatlán.' },
      { line: '7', date: '23 de agosto de 1985', text: 'La naranja llegó **desde Auditorio**.' },
      { line: '9', date: '29 de agosto de 1988', text: 'La café llegó desde Centro Médico y **aquí termina**.' },
    ],
    tips: [
      'Su año es **1970**, no 1969: no abrió con el primer tramo de la Línea 1.',
      'En profundidad cuenta como **túnel profundo**.',
      'Está en **Miguel Hidalgo**, y en ninguna otra alcaldía.',
    ],
    sources: [
      { label: 'STC Metro (nombre y símbolo)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-1/tacubaya' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (nivel, historia y afluencia)', href: 'https://es.wikipedia.org/wiki/Tacubaya_(estaci%C3%B3n)' },
    ],
  },
  'metro-cuatro-caminos': {
    cover: 2,
    description:
      'Qué significa Cuatro Caminos, por qué su símbolo es el domo del Toreo y cómo llegó el Metro por primera vez al Estado de México en 1984.',
    hook: 'Su símbolo es un **domo que ya no existe**.',
    meaning: 'Hacia los cuatro rumbos',
    symbolFrames: [1, 0, 1, 0].map((k): IconOp[] => (k ? [...ICONS['metro-cuatro-caminos'].ops, ['L', [16, 1], [16, 6], F, 1], ['L', [4, 5], [7, 8], F, 1.2], ['L', [28, 5], [25, 8], F, 1.2]] : ICONS['metro-cuatro-caminos'].ops)),
    panels: [
      {
        background: C.leaf,
        caption: '**De aquí salían cuatro caminos,** uno a cada rumbo.',
        layers: [
          { color: C.forest, ops: [...tree(6, 11, 0.55), ...tree(26, 11, 0.55), ...tree(6, 30, 0.55), ...tree(26, 30, 0.55)] },
          { color: C.stone, ops: [['P', [[13, 0], [19, 0], [19, 32], [13, 32]], F], ['P', [[0, 13], [32, 13], [32, 19], [0, 19]], F]] },
          { color: C.pink, ops: [['E', 16, 16, 1.7, 1.7, F]], frames: [1, 2, 3, 4, 5, 6].map((k): IconOp[] => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([x, y]): IconOp => ['E', 16 + x * k * 2.4, 16 + y * k * 2.4, 1.7, 1.7, F])) },
        ],
      },
      {
        background: C.night,
        caption: '**Aquí estuvo el Toreo:** lucha libre, toros y conciertos.',
        layers: [
          { color: C.sun, ops: [['P', [[2, 0], [7, 0], [15, 32], [0, 32]], F]], frames: [[['P', [[2, 0], [7, 0], [20, 32], [6, 32]], F]], [['P', [[2, 0], [7, 0], [26, 32], [12, 32]], F]], [['P', [[2, 0], [7, 0], [20, 32], [6, 32]], F]]] },
          { color: C.pink, ops: [['E', 16, 15, 8.5, 10.5, F], ['P', [[8, 25], [24, 25], [27, 32], [5, 32]], F]] },
          { color: C.white, ops: [['E', 12.4, 13.5, 2.7, 2.3, F], ['E', 19.6, 13.5, 2.7, 2.3, F], ['E', 16, 20.5, 3, 1.7, F], ['P', [[16, 5], [18, 9], [16, 11.5], [14, 9]], F]] },
          { color: C.night, ops: eyes(1, 13.6), frames: [eyes(1, 13.6), eyes(0, 13.6), eyes(1, 13.6)] },
          { color: C.skin, ops: [['E', 16, 20.5, 1.9, 0.8, F]] },
        ],
      },
      {
        background: C.night,
        caption: '**En 1968 le pusieron un domo.** Ese es el símbolo.',
        layers: [
          { color: C.foam, ops: stars(0), frames: [stars(1), stars(1), stars(0)] },
          { color: C.grey, ops: [['P', [[0, 28], [32, 28], [32, 32], [0, 32]], F]] },
          { color: C.stone, ops: shrink(ICONS['metro-cuatro-caminos'].ops, 0.92, 16, 29) },
          { color: C.sun, ops: [7, 16, 25].map((x): IconOp => ['E', x, 26.4, 1, 1, F]), frames: [[11.5, 20.5], [7, 16, 25], [11.5, 20.5]].map((v) => v.map((x): IconOp => ['E', x, 26.4, 1, 1, F])) },
        ],
      },
      {
        background: C.sky,
        caption: '**Lo demolieron.** Hoy hay un centro comercial.',
        layers: [
          { color: C.water, ops: [['P', [[3, 9], [12, 9], [12, 28], [3, 28]], F], ['P', [[13, 4], [21, 4], [21, 28], [13, 28]], F], ['P', [[22, 12], [29, 12], [29, 28], [22, 28]], F]], frames: [0.25, 0.5, 0.75, 1].map((k): IconOp[] => [[3, 12, 9], [13, 21, 4], [22, 29, 12]].map(([a, b, t]): IconOp => ['P', [[a, 28 - (28 - t) * k], [b, 28 - (28 - t) * k], [b, 28], [a, 28]], F])), seq: [1, 1, 2, 2, 3, 3, 4, 0] },
          { color: C.foam, ops: [[4.5, 12], [8.5, 12], [4.5, 17], [8.5, 17], [15, 7], [18, 7], [15, 12], [18, 12], [15, 17], [18, 17], [24, 15], [24, 20]].map(([x, y]): IconOp => ['P', [[x, y], [x + 2, y], [x + 2, y + 2.6], [x, y + 2.6]], F]), frames: [[]], seq: [1, 1, 1, 1, 1, 1, 1, 0] },
          { color: C.grey, ops: [['P', [[0, 28], [32, 28], [32, 32], [0, 32]], F]] },
        ],
      },
    ],
    story: [
      'Según el Metro, el nombre viene de «nauh campa», «hacia los cuatro rumbos» en náhuatl: de esta zona partían caminos a **Azcapotzalco, Chapultepec, Naucalpan y Tenochtitlan**.',
      'El símbolo es el **domo del Toreo de Cuatro Caminos**, que abrió en 1947. Hubo toros, conciertos y lucha libre: ahí fue la última lucha de El Santo, en 1982. Se demolió entre 2008 y 2009.',
      'Fue la **primera estación del Metro fuera del Distrito Federal**: está en Naucalpan, Estado de México.',
    ],
    arrivals: [{ line: '2', date: '22 de agosto de 1984', text: 'La azul creció desde **Tacuba** y llegó al Estado de México.' }],
    tips: [
      'Es de **1984**, aunque casi toda la Línea 2 es de 1970.',
      'No está en una alcaldía: es **Naucalpan**, Estado de México.',
      'Es **terminal**: solo tiene una estación al lado, Panteones.',
    ],
    sources: [
      { label: 'STC Metro (nombre y símbolo)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-2/cuatro-caminos' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (estación)', href: 'https://es.wikipedia.org/wiki/Cuatro_Caminos_(estaci%C3%B3n_del_Metro_de_Ciudad_de_M%C3%A9xico)' },
      { label: 'Toreo de Cuatro Caminos', href: 'https://es.wikipedia.org/wiki/Toreo_de_Cuatro_Caminos' },
    ],
  },
  'metro-constitucion-de-1917': {
    cover: 0,
    description:
      'Por qué la estación se llama Constitución de 1917, qué significa su pergamino y cómo conecta la Línea 8 del Metro CDMX con el Cablebús.',
    hook: 'Su símbolo es un pergamino con **la fecha escrita**.',
    meaning: 'Por la Constitución de México',
    why: true,
    symbolFrames: [-1, -1, 0, 1, 1, 0].map((dy) => shift(ICONS['metro-constitucion-de-1917'].ops, 0, dy)),
    panels: [
      {
        background: C.forest,
        caption: '**5 de febrero de 1917:** se promulgó la Constitución.',
        layers: [
          { color: C.sky, ops: shrink(ICONS['metro-constitucion-de-1917'].ops, 0.95, 15, 18) },
          { color: C.night, moves: [[0, 0], [-16, 0], [-14, -1], [-12, 0], [-10, -1], [-8, 0], [-6, -1], [-4, 0], [-2, -1], [0, 0]], ops: [['P', [[25, 21], [25.5, 17], [29, 9], [31.5, 7], [31.5, 12], [28.5, 19]], F], ['L', [23.5, 24], [26.5, 19], F, 0.9]] },
        ],
      },
      {
        background: C.sky,
        caption: '**Artículo 3:** derecho a la educación.',
        layers: [
          { color: C.wood, ops: [['P', [[2, 26], [30, 26], [30, 29], [2, 29]], F]] },
          { color: C.water, ops: [['P', [[4, 12], [15.5, 14], [15.5, 26], [4, 24]], F], ['P', [[28, 12], [16.5, 14], [16.5, 26], [28, 24]], F]] },
          { color: C.white, ops: [['P', [[5.5, 11], [15.5, 13], [15.5, 24], [5.5, 22]], F], ['P', [[26.5, 11], [16.5, 13], [16.5, 24], [26.5, 22]], F]], frames: [[['P', [[5.5, 11], [15.5, 13], [15.5, 24], [5.5, 22]], F], ['P', [[22, 7], [16.5, 13], [16.5, 24], [22, 19]], F]], [['P', [[10, 6.5], [15.5, 13], [15.5, 24], [10, 18]], F], ['P', [[26.5, 11], [16.5, 13], [16.5, 24], [26.5, 22]], F]]], seq: [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2, 0] },
          { color: C.sun, ops: [['E', 16, 5, 2.4, 2.4, F]] },
        ],
      },
      {
        background: C.sky,
        caption: '**Artículo 27:** dio pie al reparto de tierras.',
        layers: [
          { color: C.sun, ops: [['E', 25, 7, 3.4, 3.4, F]] },
          { color: C.earth, ops: [['P', [[0, 20], [32, 20], [32, 32], [0, 32]], F]] },
          { color: C.wood, ops: [23.6, 27.6].map((y): IconOp => ['L', [0, y], [32, y], F, 0.9]) },
          { color: C.forest, ops: corn(1), frames: [0, 0.25, 0.5, 0.75].map(corn), seq: [1, 1, 2, 2, 3, 3, 4, 4, 0] },
          { color: C.sun, ops: [5, 11, 17, 23, 28].map((x, i): IconOp => ['E', x, 14.5 + (i % 2) * 4, 1.3, 2.4, F]), frames: [[]], seq: [1, 1, 1, 1, 1, 1, 1, 1, 0] },
        ],
      },
      {
        background: C.water,
        caption: '**De aquí sale el Cablebús** hacia Santa Marta.',
        layers: [
          { color: C.stone, ops: [[1, 24], [7, 21], [13, 25], [19, 22], [25, 25]].map(([x, y]): IconOp => ['P', [[x, y], [x + 5.4, y], [x + 5.4, 32], [x, 32]], F]) },
          { color: C.night, ops: [['L', [0, 6], [32, 3], F, 0.7], ...[3, 9, 15, 21, 27].map((x): IconOp => ['P', [[x, 27], [x + 1.6, 27], [x + 1.6, 29], [x, 29]], F])] },
          { color: C.sun, moves: [[0, 0], [2, 0], [4, 0], [6, -1], [8, -1], [10, -1], [8, -1], [6, -1], [4, 0], [2, 0]], ops: [['L', [8, 5], [8, 9], F, 0.9], ['P', [[4, 9], [12, 9], [13, 11], [13, 16], [3, 16], [3, 11]], F]] },
          { color: C.night, moves: [[0, 0], [2, 0], [4, 0], [6, -1], [8, -1], [10, -1], [8, -1], [6, -1], [4, 0], [2, 0]], ops: [['P', [[4.5, 10.7], [7.4, 10.7], [7.4, 13.5], [4.5, 13.5]], F], ['P', [[8.6, 10.7], [11.5, 10.7], [11.5, 13.5], [8.6, 13.5]], F]] },
        ],
      },
    ],
    story: [
      'La estación se llama como la **colonia** donde está, y la colonia recuerda la **Constitución de 1917**.',
      'La Constitución se promulgó en **Querétaro** el 5 de febrero de 1917. Reconoció derechos como la **educación** y abrió la puerta al reparto agrario.',
      'Hoy es la terminal sur de la Línea 8 y una de las puntas de la **Línea 2 del Cablebús**, que va a Santa Marta.',
    ],
    arrivals: [{ line: '8', date: '20 de julio de 1994', text: 'Abrió con **toda la Línea 8**, desde Garibaldi.' }],
    tips: [
      'Es de **1994**. El 1917 de su nombre no es su año.',
      'Es **superficial** y está en Iztapalapa.',
      'Solo tiene la Línea 8, pero es la **n.º 3** en pasajeros.',
    ],
    sources: [
      { label: 'STC Metro (símbolo)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-8/constitucion-de-1917' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (estación)', href: 'https://es.wikipedia.org/wiki/Constituci%C3%B3n_de_1917_(estaci%C3%B3n)' },
      { label: 'Constitución de 1917', href: 'https://es.wikipedia.org/wiki/Constituci%C3%B3n_Pol%C3%ADtica_de_los_Estados_Unidos_Mexicanos' },
    ],
  },
  'metro-indios-verdes': {
    cover: 1,
    description:
      'Quiénes son los Indios Verdes, por qué las estatuas se pusieron verdes y cuándo llegó la Línea 3 del Metro CDMX a su terminal norte.',
    hook: 'Son **dos tlatoanis de bronce**. Lo verde se los puso el clima.',
    meaning: 'Por dos estatuas de bronce',
    why: true,
    symbolFrames: [1, 0, -1, 0].map((k): IconOp[] => figures.map((o, i) => shift([o], 0, i < 7 ? -k * 0.8 : k * 0.8)[0])),
    panels: [
      {
        background: C.sky,
        caption: '**Itzcóatl y Ahuízotl,** dos tlatoanis mexicas.',
        layers: [
          { color: C.sun, ops: [['E', 16, 15, 11, 11, F]], frames: [[['E', 16, 15, 12, 12, F]], [['E', 16, 15, 13, 13, F]], [['E', 16, 15, 12, 12, F]]] },
          { color: C.clay, ops: figures },
        ],
      },
      {
        background: C.water,
        caption: '**El bronce se puso verde** con la humedad y el clima.',
        layers: [
          { color: C.clay, ops: figures },
          { color: C.verdigris, ops: figures, frames: [[], figures.slice(0, 3), figures.slice(0, 7), figures.slice(0, 10)], seq: [1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 0] },
          { color: C.foam, ops: rain(0), frames: [rain(1), rain(2), rain(3), rain(4)] },
        ],
      },
      {
        background: C.sky,
        caption: '**Se han mudado varias veces** desde 1890.',
        layers: [
          { color: C.grey, ops: [['P', [[0, 27], [32, 27], [32, 32], [0, 32]], F]] },
          { color: C.verdigris, moves: DRIFT, ops: shrink(figures, 0.66, 10, 28).map((o) => shift([o], -1, -5)[0]) },
          { color: C.orange, moves: DRIFT, ops: [['P', [[1, 21.5], [21, 21.5], [21, 25], [1, 25]], F], ['P', [[21.5, 15], [26, 15], [28.5, 19.5], [28.5, 25], [21.5, 25]], F]] },
          { color: C.night, moves: DRIFT, ops: [['E', 6, 26, 2.2, 2.2, F], ['E', 15, 26, 2.2, 2.2, F], ['E', 25, 26, 2.2, 2.2, F]] },
          { color: C.foam, moves: DRIFT, ops: [['P', [[23, 16.5], [25.4, 16.5], [27, 19.8], [23, 19.8]], F]] },
        ],
      },
      train('**En 1979 llegó el Metro** y tomó su nombre.'),
    ],
    story: [
      'Las estatuas representan a los tlatoanis **Itzcóatl y Ahuízotl**. Las creó Alejandro Casarín para la Exposición Universal de 1889. El color es **pátina**: así envejece el metal a la intemperie.',
      'Según Wikipedia, estuvieron en **Paseo de la Reforma**, en Calzada de la Viga y en Insurgentes Norte. Desde 2005 están en el **Parque del Mestizaje**, a unos 500 metros de la estación.',
      'La estación es la **terminal norte de la Línea 3** y junto a ella están los talleres de Ticomán, donde se da mantenimiento a los trenes.',
    ],
    arrivals: [{ line: '3', date: '1 de diciembre de 1979', text: 'La verde olivo creció desde **La Raza** hasta aquí.' }],
    tips: [
      'Es de **1979**, no de 1970 como el primer tramo de la Línea 3.',
      'Es **superficial** y está en Gustavo A. Madero.',
      'Es la **terminal norte**: la brújula suele señalar hacia arriba.',
    ],
    sources: [
      { label: 'STC Metro (nombre y símbolo)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-3/indios-verdes' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (estación)', href: 'https://es.wikipedia.org/wiki/Indios_Verdes_(estaci%C3%B3n_de_metro)' },
      { label: 'Monumento a los Indios Verdes', href: 'https://es.wikipedia.org/wiki/Monumento_a_los_Indios_Verdes' },
    ],
  },
  'metro-tasquena': {
    cover: 2,
    description:
      'Qué significa Tasqueña, por qué su símbolo es una luna y qué tiene que ver una panadería. Terminal sur de la Línea 2 del Metro CDMX.',
    hook: 'El nombre viene de **Taxco**. La luna, quizá de **una panadería**.',
    meaning: 'Mujer de Taxco',
    symbolFrames: [1, 0, 1, 0].map((k): IconOp[] => [...ICONS['metro-tasquena'].ops, ...shift(twinkle(k).slice(0, 2), k ? 7 : 3, 9)]),
    panels: [
      {
        background: C.pink,
        caption: '**Taxqueña** quiere decir «mujer de Taxco».',
        layers: [
          { color: C.night, ops: [['E', 16, 14, 9.5, 10.5, F], ['P', [[6.5, 14], [25.5, 14], [25, 27], [7, 27]], F]] },
          { color: C.white, ops: [['P', [[5, 32], [7, 25], [13, 22.5], [19, 22.5], [25, 25], [27, 32]], F]] },
          { color: C.skin, ops: [['E', 16, 14.5, 6, 7.2, F], ['P', [[13.8, 20], [18.2, 20], [19.5, 24], [16, 27], [12.5, 24]], F]] },
          { color: C.night, ops: [['P', [[9.5, 12], [16, 6], [22.5, 12], [22, 7], [16, 4], [10, 7]], F]] },
          { color: C.night, ops: eyes(1, 14.5), frames: [eyes(1, 14.5), eyes(1, 14.5), eyes(0, 14.5), eyes(1, 14.5)] },
          { color: C.clay, ops: [['L', [14.6, 18.6], [17.4, 18.6], F, 1]] },
          { color: C.sun, ops: [['E', 9.4, 18, 1, 1.4, F], ['E', 22.6, 18, 1, 1.4, F]] },
        ],
      },
      {
        background: C.sky,
        caption: '**Se dice que una mujer de Taxco** era dueña de estas tierras.',
        layers: [
          { color: C.forest, ops: [['E', 7, 24, 13, 10, F], ['E', 27, 25, 13, 9, F]] },
          { color: C.leaf, ops: [['P', [[0, 23], [32, 23], [32, 32], [0, 32]], F]] },
          { color: C.white, ops: [['P', [[11, 15], [23, 15], [23, 26], [11, 26]], F]] },
          { color: C.clay, ops: [['P', [[9, 15.5], [17, 9], [25, 15.5]], F], ['P', [[15.4, 20], [18.6, 20], [18.6, 26], [15.4, 26]], F]] },
          { color: C.pink, moves: DRIFT, ops: walker(4, 31) },
        ],
      },
      {
        background: C.night,
        caption: '**Su símbolo es la luna.** Hay dos versiones del porqué.',
        layers: [
          { color: C.foam, ops: twinkle(0), frames: [twinkle(0), twinkle(1), twinkle(1)] },
          { color: C.sky, moves: [[0, 2], [0, 1], [0, 0], [0, -1], [0, -2], [0, -2], [0, -1], [0, 0], [0, 1], [0, 2]].map(([x, y]): [number, number] => [x, y - 2]), ops: [['E', 17, 16, 9, 9, F], ['E', 12.5, 14.5, 8, 8, null]] },
        ],
      },
      {
        background: C.clay,
        caption: '**Una dice que fue por una panadería** llamada La Luna.',
        layers: [
          { color: C.wood, ops: [['P', [[2, 25], [30, 25], [30, 29], [2, 29]], F]] },
          { color: C.sun, ops: [['E', 10, 21, 7, 5, F], ['P', [[2, 21.5], [18, 21.5], [18, 25], [2, 25]], F]] },
          { color: C.sky, ops: [...[5.5, 8.5, 11.5, 14.5].map((x): IconOp => ['L', [x, 24], [10 + (x - 10) * 0.6, 17.6], F, 0.9]), ['E', 24, 19.5, 6, 6, F], ['E', 24, 16, 5, 5.2, null]] },
          { color: C.white, ops: [['L', [8, 13], [9, 10], F, 1.1], ['L', [13, 13], [12, 10], F, 1.1]], frames: [[['L', [8, 11], [7, 8], F, 1.1], ['L', [13, 11], [14, 8], F, 1.1]], [['L', [8, 8], [9, 5], F, 1.1], ['L', [13, 8], [12, 5], F, 1.1]], [['L', [8, 5], [7, 3], F, 1.1], ['L', [13, 5], [14, 3], F, 1.1]]] },
        ],
      },
    ],
    story: [
      'La estación toma su nombre de la Calzada **Taxqueña**, que así se llama a las mujeres de **Taxco**. Según el Metro, se dice que una de ellas fue dueña de estas tierras.',
      'Del símbolo hay dos versiones. El Metro lo atribuye a la **panadería La Luna**, que servía de referencia en la zona. Wikipedia, a la **luna que se adoraba en Culhuacán**.',
      'Dentro hay murales de azulejo de **Alberto Castro Leñero**, llamados «Elementos».',
    ],
    arrivals: [{ line: '2', date: '1 de agosto de 1970', text: 'Abrió con el **primer tramo** de la Línea 2, desde Pino Suárez.' }],
    tips: [
      'Es de **1970**: abrió con el primer tramo de la Línea 2.',
      'Es **superficial**, como varias del sur de la línea.',
      'Está en **Coyoacán** y es la terminal sur.',
    ],
    sources: [
      { label: 'STC Metro (nombre, símbolo y mural)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-2/tasquena' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (estación)', href: 'https://es.wikipedia.org/wiki/Tasque%C3%B1a_(estaci%C3%B3n)' },
    ],
  },
  'metro-tlahuac': {
    cover: 0,
    description:
      'Qué significa Tláhuac, cómo nació en un islote entre dos lagos y cuándo abrió la terminal oriente de la Línea 12 del Metro CDMX.',
    hook: 'El pueblo nació en un **islote entre dos lagos**.',
    meaning: 'Tierra que emerge',
    symbolFrames: [1, 2, 1, 0].map((k): IconOp[] => ICONS['metro-tlahuac'].ops.map((o, i) => (i >= 4 ? shift([o], 0, -k * 0.7)[0] : o))),
    panels: [
      {
        background: C.sky,
        caption: '**Era un islote** entre los lagos de Xochimilco y Chalco.',
        layers: [
          { color: C.water, ops: [['P', [[0, 14], [32, 14], [32, 32], [0, 32]], F]] },
          { color: C.leaf, ops: [['E', 16, 20, 10, 5, F]] },
          { color: C.stone, ops: [['P', [[11, 14], [15.5, 14], [15.5, 19.5], [11, 19.5]], F], ['P', [[17, 15.5], [21, 15.5], [21, 20], [17, 20]], F]] },
          { color: C.clay, ops: [['P', [[10, 14.4], [13.2, 10.5], [16.5, 14.4]], F], ['P', [[16, 15.9], [19, 12.4], [22, 15.9]], F]] },
          { color: C.foam, moves: DRIFT, ops: [...wave(1, 17, 2), ...wave(22, 27, 3), ...wave(3, 28, 4), ...wave(26, 18, 1)] },
        ],
      },
      {
        background: C.water,
        caption: '**Todavía hay chinampas** y canales en la zona.',
        layers: [
          { color: C.earth, ops: [['P', [[0, 3], [12, 3], [12, 13], [0, 13]], F], ['P', [[20, 3], [32, 3], [32, 13], [20, 13]], F], ['P', [[0, 20], [12, 20], [12, 30], [0, 30]], F], ['P', [[20, 20], [32, 20], [32, 30], [20, 30]], F]] },
          { color: C.leaf, ops: [2, 6, 10, 22, 26, 30].flatMap((x): IconOp[] => [5.5, 10, 22.5, 27].map((y): IconOp => ['E', x, y, 1.2, 1.2, F])), frames: [[2, 6, 10, 22, 26, 30].flatMap((x): IconOp[] => [5.5, 10, 22.5, 27].map((y): IconOp => ['E', x, y, 1.6, 1.6, F]))] },
          { color: C.foam, moves: DRIFT, ops: [...wave(1, 16, 3), ...wave(17, 17, 4), ['L', [16, 4], [16, 7], F, 0.9], ['L', [16, 24], [16, 27], F, 0.9]] },
        ],
      },
      {
        background: C.night,
        caption: '**«Tierra que emerge»** es una versión de su nombre.',
        layers: [
          { color: C.sun, ops: [['E', 24, 8, 3.4, 3.4, F]] },
          { color: C.leaf, ops: [['E', 16, 24, 10, 10, F]], frames: [9, 6, 3].map((d): IconOp[] => [['E', 16, 24 + d, 10, 10, F]]), seq: [1, 1, 1, 2, 2, 2, 3, 3, 3, 0] },
          { color: C.water, ops: [['P', [[0, 23], [32, 23], [32, 32], [0, 32]], F]] },
          { color: C.foam, moves: DRIFT, ops: [...wave(1, 24, 3), ...wave(17, 24, 4), ...wave(6, 28, 6)] },
        ],
      },
      train('**En 2012 llegó la Línea 12.** Es su terminal oriente.'),
    ],
    story: [
      'En 1222 se fundó aquí **Cuitláhuac**, hoy San Pedro Tláhuac, en un **islote** entre los lagos de Xochimilco y Chalco. De esos lagos quedan los **canales** de la zona chinampera.',
      'El origen del nombre se discute. El Metro da dos lecturas: **«tierra que emerge»** y «lugar donde se recoge suciedad», por un alga que crecía en el lago. A la segunda se refiere el símbolo.',
      'La estación cerró después del **colapso de 2021** entre Tezonco y Olivos, y reabrió el 30 de enero de 2024.',
    ],
    arrivals: [{ line: '12', date: '30 de octubre de 2012', text: 'Abrió con **toda la línea dorada**, hasta Mixcoac.' }],
    tips: [
      'Es de **2012**: si la pista dice 2012, piensa en la Línea 12.',
      'Es **superficial** y su alcaldía también se llama Tláhuac.',
      'Es la **terminal oriente** de la Línea 12.',
    ],
    sources: [
      { label: 'STC Metro (nombre y símbolo)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-12-2/tlahuac' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (estación)', href: 'https://es.wikipedia.org/wiki/Tl%C3%A1huac_(estaci%C3%B3n)' },
      { label: 'Tláhuac', href: 'https://es.wikipedia.org/wiki/Tl%C3%A1huac' },
    ],
  },
  'metro-universidad': {
    cover: 1,
    description:
      'Por qué la estación se llama Universidad, qué representa su símbolo y qué mural tiene dentro. Terminal sur de la Línea 3 del Metro CDMX.',
    hook: 'Es la estación de **Ciudad Universitaria**, y su símbolo lo dice.',
    meaning: 'Por la UNAM',
    why: true,
    symbolFrames: [1, 2, 1, 0].map(birds),
    panels: [
      {
        background: C.sky,
        caption: '**Está junto a Ciudad Universitaria,** de la UNAM.',
        layers: [
          { color: C.leaf, ops: [['P', [[0, 26], [32, 26], [32, 32], [0, 32]], F]] },
          { color: C.stone, ops: [['P', [[9, 5], [23, 5], [23, 21], [9, 21]], F], ['P', [[5, 21], [27, 21], [27, 26], [5, 26]], F]] },
          { color: C.water, ops: [[10, 6], [16, 6], [13, 11], [19, 11], [10, 16], [16, 16]].map(([x, y]): IconOp => ['P', [[x, y], [x + 3, y], [x + 3, y + 4], [x, y + 4]], F]), frames: [[[13, 6], [19, 6], [10, 11], [16, 11], [13, 16], [19, 16]].map(([x, y]): IconOp => ['P', [[x, y], [x + 3, y], [x + 3, y + 4], [x, y + 4]], F])], seq: [0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0] },
          { color: C.clay, ops: [['E', 14.5, 13, 1.1, 1.1, F], ['E', 20.5, 8, 1.1, 1.1, F], ['E', 11.5, 13, 1.1, 1.1, F], ['E', 17.5, 18, 1.1, 1.1, F]] },
          { color: C.forest, ops: [...tree(3.5, 29, 0.6), ...tree(29, 29, 0.6)] },
        ],
      },
      {
        background: C.water,
        caption: '**Su símbolo es el escudo** de la universidad.',
        layers: [{ color: C.sun, ops: birds(0), frames: [1, 2, 3, 2, 1].map(birds) }],
      },
      {
        background: C.night,
        caption: '**«Por mi raza hablará el espíritu»** es su lema.',
        layers: [
          { color: C.sun, ops: [[6, 13], [11, 8], [16, 6], [21, 8], [26, 13]].map(([x, y]): IconOp => ['L', [16 + (x - 16) * 0.6, 18 + (y - 18) * 0.6], [x, y], F, 1.3]), frames: [[[4, 11], [10, 5], [16, 2], [22, 5], [28, 11]].map(([x, y]): IconOp => ['L', [16 + (x - 16) * 0.5, 18 + (y - 18) * 0.5], [x, y], F, 1.3])], seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0] },
          { color: C.water, ops: [['P', [[3, 18], [15.5, 21], [15.5, 30], [3, 27]], F], ['P', [[29, 18], [16.5, 21], [16.5, 30], [29, 27]], F]] },
          { color: C.white, ops: [['P', [[4.5, 16.5], [15.5, 19.5], [15.5, 28], [4.5, 25]], F], ['P', [[27.5, 16.5], [16.5, 19.5], [16.5, 28], [27.5, 25]], F]] },
        ],
      },
      {
        background: C.stone,
        caption: '**Tiene un mural** de Arturo García Bustos.',
        layers: [
          { color: C.wood, ops: [['P', [[2, 4], [30, 4], [30, 24], [2, 24]], F]] },
          { color: C.water, ops: [['P', [[3.5, 5.5], [12, 5.5], [12, 22.5], [3.5, 22.5]], F]] },
          { color: C.pink, ops: [['P', [[12, 5.5], [21, 5.5], [21, 22.5], [12, 22.5]], F]] },
          { color: C.sun, ops: [['P', [[21, 5.5], [28.5, 5.5], [28.5, 22.5], [21, 22.5]], F]], frames: [[0], [2.5], [5], [7.5]].map(([w]): IconOp[] => [['P', [[21, 5.5], [21 + w, 5.5], [21 + w, 22.5], [21, 22.5]], F]]), seq: [1, 1, 1, 2, 2, 3, 3, 4, 4, 0] },
          { color: C.white, ops: [['E', 7.5, 11, 2, 2.4, F], ['P', [[5, 14.5], [10, 14.5], [10.5, 22.5], [4.5, 22.5]], F], ['E', 16.5, 13, 3, 3, F]] },
          { color: C.night, ops: [['L', [24, 20], [29, 29], F, 1.3], ['E', 23.6, 19, 1.4, 2, F]] },
        ],
      },
    ],
    story: [
      'La estación está al lado de **Ciudad Universitaria**, el campus de la UNAM. De ahí su nombre.',
      'El símbolo representa el **escudo de la UNAM**, que diseñó José Vasconcelos junto con el lema «Por mi raza hablará el espíritu», según el Metro. El dibujo de esta página es una versión propia y simplificada.',
      'Dentro está el mural **«La universidad en el umbral del siglo XXI»**, de Arturo García Bustos.',
    ],
    arrivals: [{ line: '3', date: '30 de agosto de 1983', text: 'La verde olivo creció desde **Zapata** hasta el sur.' }],
    tips: [
      'Es de **1983**, trece años después del primer tramo de la Línea 3.',
      'Es **superficial**, aunque varias vecinas sean profundas.',
      'Está en **Coyoacán** y es la terminal sur.',
    ],
    sources: [
      { label: 'STC Metro (símbolo y mural)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-3/universidad' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (estación)', href: 'https://es.wikipedia.org/wiki/Universidad_(estaci%C3%B3n_del_Metro_de_Ciudad_de_M%C3%A9xico)' },
    ],
  },
  'metro-buenavista': {
    cover: 1,
    description:
      'Por qué se llama Buenavista, qué locomotora aparece en su símbolo y qué pasó con la vieja estación de trenes. Línea B del Metro CDMX.',
    hook: 'Aquí llegaba **el tren de Veracruz**.',
    meaning: 'Por su vista magnífica',
    why: true,
    symbolFrames: [1, 0, 1, 0].map((k): IconOp[] => (k ? [...ICONS['metro-buenavista'].ops, ['E', 16, 15.5, 1.7, 1.7, F]] : ICONS['metro-buenavista'].ops)),
    panels: [
      {
        background: C.sky,
        caption: '**Hace siglos la vista era magnífica.** De ahí el nombre.',
        layers: [
          { color: C.sun, ops: [['E', 25, 7, 3.4, 3.4, F]] },
          { color: C.water, ops: [['P', [[0, 24], [11, 9], [14, 9], [24, 24]], F], ['P', [[15, 24], [24, 14], [32, 22], [32, 24]], F]] },
          { color: C.white, ops: [['P', [[11, 9], [14, 9], [17, 13.5], [14.5, 12.5], [12.5, 14.5], [10.5, 12.5], [8, 13.2]], F]] },
          { color: C.leaf, ops: [['P', [[0, 23], [32, 23], [32, 32], [0, 32]], F]] },
          { color: C.white, moves: DRIFT, ops: [['E', 5, 5, 3, 1.4, F], ['E', 8, 4.4, 2.6, 1.6, F]] },
        ],
      },
      {
        background: C.sky,
        caption: '**En 1873 abrió la estación** del tren a Veracruz.',
        layers: [
          { color: C.leaf, ops: [['P', [[0, 25], [32, 25], [32, 32], [0, 32]], F]] },
          { color: C.wood, ops: [['L', [0, 28], [32, 28], F, 1.2]] },
          { color: C.white, ops: puffs(0), frames: [1, 2, 3].map(puffs) },
          { color: C.night, moves: [[0, 0], [0, 0], [-1, 0], [-1, 0], [-2, 0], [-2, 0], [-1, 0], [-1, 0]], ops: steamer },
          { color: C.clay, moves: [[0, 0], [0, 0], [-1, 0], [-1, 0], [-2, 0], [-2, 0], [-1, 0], [-1, 0]], ops: [['E', 8, 24.5, 2.6, 2.6, F], ['E', 15, 24.5, 2.6, 2.6, F], ['E', 24, 24, 3.2, 3.2, F]] },
          { color: C.sun, moves: [[0, 0], [0, 0], [-1, 0], [-1, 0], [-2, 0], [-2, 0], [-1, 0], [-1, 0]], ops: [['P', [[21.5, 12], [26, 12], [26, 16], [21.5, 16]], F]] },
        ],
      },
      {
        background: C.night,
        caption: '**Su símbolo es una locomotora** vista de frente.',
        layers: [
          { color: C.sun, ops: [], frames: [[['P', [[15, 16], [17, 16], [28, 32], [4, 32]], F]], [['P', [[15, 16], [17, 16], [28, 32], [4, 32]], F]], []] },
          { color: C.stone, ops: ICONS['metro-buenavista'].ops },
          { color: C.sun, ops: [['E', 16, 15.5, 1.7, 1.7, F]] },
        ],
      },
      {
        background: C.night,
        caption: '**Hoy salen el Metro y el Suburbano.**',
        layers: [
          { color: C.grey, ops: [13, 26].map((y): IconOp => ['L', [0, y], [32, y], F, 1]) },
          { color: C.orange, moves: DRIFT, ops: car(3, 6) },
          { color: C.pink, moves: DRIFT.map(([x, y]): [number, number] => [-x, y]), ops: car(10, 19) },
          { color: C.white, moves: DRIFT, ops: windows(3, 6) },
          { color: C.white, moves: DRIFT.map(([x, y]): [number, number] => [-x, y]), ops: windows(10, 19) },
        ],
      },
    ],
    story: [
      'Según el Metro, la colonia se llama así porque **hace siglos la vista del paisaje era magnífica**. Aquí estuvo la Hacienda de Buenavista.',
      'La estación de trenes abrió el **20 de enero de 1873** y fue la primera conexión entre la capital y el puerto de Veracruz. Ese edificio se demolió en 1960.',
      'Hoy, en esos terrenos, están la **Biblioteca Vasconcelos**, un centro comercial y la terminal del **Tren Suburbano**, que empezó a dar servicio en 2008.',
    ],
    arrivals: [{ line: 'B', date: '15 de diciembre de 1999', text: 'Abrió con el **primer tramo** de la Línea B, hasta Villa de Aragón.' }],
    tips: [
      'Es de **1999**, como el primer tramo de la Línea B.',
      'Es **subterránea** y está en Cuauhtémoc.',
      'Es **terminal**: solo tiene una estación al lado, Guerrero.',
    ],
    sources: [
      { label: 'STC Metro (nombre y símbolo)', href: 'https://www.metro.cdmx.gob.mx/la-red/linea-b/buenavista' },
      { label: 'Cronología del STC (fechas)', href: 'https://www.metro.cdmx.gob.mx/cronologia-del-metro' },
      { label: 'Wikipedia, CC BY-SA 4.0 (estación de trenes)', href: 'https://es.wikipedia.org/wiki/Estaci%C3%B3n_Buenavista' },
    ],
  },
};

export const stationSlug = (id: string) => id.replace(/^metro-/, '');
/** Ruta de la ficha, o null si la estación todavía no tiene. */
export const stationPath = (id: string) => (STATION_EDITORIAL[id] ? `/metro/estacion/${stationSlug(id)}` : null);
