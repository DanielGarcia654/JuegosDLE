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
/** Mueve figuras sin cambiarlas. */
const shift = (ops: IconOp[], dx: number, dy: number): IconOp[] =>
  ops.map((o): IconOp =>
    o[0] === 'E' ? ['E', o[1] + dx, o[2] + dy, o[3], o[4], o[5]] : o[0] === 'P' ? ['P', o[1].map(([a, b]): [number, number] => [a + dx, b + dy]), o[2]] : ['L', [o[1][0] + dx, o[1][1] + dy], [o[2][0] + dx, o[2][1] + dy], o[3], o[4]]
  );
/** Árbol con la base en (x, y). */
const tree = (x: number, y: number, k: number): IconOp[] => [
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
const car = (x: number, y: number): IconOp[] => [['P', [[x, y + 1], [x + 1, y], [x + 18, y], [x + 19, y + 1], [x + 19, y + 6.5], [x, y + 6.5]], F]];
const windows = (x: number, y: number): IconOp[] => [2, 6, 10, 14].map((d): IconOp => ['P', [[x + d, y + 1.7], [x + d + 3, y + 1.7], [x + d + 3, y + 4], [x + d, y + 4]], F]);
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
const C = { sky: '#FDE3C0', night: '#1E1B4B', sun: '#FF9F43', water: '#1F78A8', deep: '#155A80', foam: '#BFE6F5', wood: '#51280E', pink: '#F04E98', skin: '#A8623A', orange: '#F26A1B', white: '#FFFFFF', grey: '#57534E', leaf: '#5E9C3F', forest: '#2F6B3A', stone: '#C9B79C', earth: '#8A5A34', clay: '#B5562B' };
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
};

export const stationSlug = (id: string) => id.replace(/^metro-/, '');
/** Ruta de la ficha, o null si la estación todavía no tiene. */
export const stationPath = (id: string) => (STATION_EDITORIAL[id] ? `/metro/estacion/${stationSlug(id)}` : null);
