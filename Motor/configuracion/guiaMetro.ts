import type { MetroLevel } from './types';
import type { IconOp } from '../src/engines/attribute-dle/stationIcons';
import type { PixelLayer } from '../src/engines/attribute-dle/pixelArt';
import { C, DRIFT, car, tree, windows } from './estacionesMetro';

const F = 1 as const;
const box = (x1: number, y1: number, x2: number, y2: number): IconOp => ['P', [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], F];
/** Tren de perfil que avanza y regresa. */
const convoy = (y: number): PixelLayer[] => [
  { color: C.orange, moves: DRIFT, ops: car(4, y) },
  { color: C.white, moves: DRIFT, ops: windows(4, y) },
];

export interface GuideLevel {
  level: MetroLevel;
  title: string;
  /** Una frase: qué es. */
  text: string;
  /** Colores de la franja en el corte del suelo. */
  bg: string;
  fg: string;
  background: string;
  layers: PixelLayer[];
}

/** El corte del suelo de la guía, de arriba hacia abajo. */
export const GUIDE_LEVELS: GuideLevel[] = [
  {
    level: 'Elevada',
    title: 'Elevada',
    text: 'Va sobre un **puente**, arriba de la calle.',
    bg: '#BFE6F5',
    fg: '#0F172A',
    background: C.sky,
    layers: [
      { color: C.sun, ops: [['E', 25, 6, 3, 3, F]] },
      ...convoy(9),
      { color: C.stone, ops: [box(0, 16, 32, 19), box(5, 19, 9, 32), box(22, 19, 26, 32)] },
      { color: C.grey, ops: [box(0, 29, 32, 32)] },
    ],
  },
  {
    level: 'Superficial',
    title: 'Superficial',
    text: 'Va **a cielo abierto**, a nivel de calle.',
    bg: '#8CC56B',
    fg: '#0F172A',
    background: C.foam,
    layers: [
      { color: C.forest, ops: [...tree(5, 23, 0.8), ...tree(27, 23, 0.8)] },
      ...convoy(16),
      { color: C.leaf, ops: [box(0, 23, 32, 32)] },
      { color: C.grey, ops: [box(0, 23, 32, 24.4)] },
    ],
  },
  {
    level: 'Subterránea',
    title: 'Subterránea',
    text: 'Va **bajo la calle**, a poca profundidad.',
    bg: '#8A5A34',
    fg: '#FFFFFF',
    background: C.sky,
    layers: [
      { color: C.leaf, ops: [box(0, 8, 32, 11)] },
      { color: C.pink, moves: DRIFT, ops: [box(12, 4.5, 20, 7.5), box(14, 2.8, 18, 5)] },
      { color: C.earth, ops: [box(0, 11, 32, 32)] },
      { color: C.night, ops: [box(0, 15, 32, 26)] },
      ...convoy(18),
    ],
  },
  {
    level: 'Túnel profundo',
    title: 'Túnel profundo',
    text: 'Va **muy abajo**, en un túnel excavado.',
    bg: '#3B2415',
    fg: '#FFFFFF',
    background: C.wood,
    layers: [
      { color: C.earth, ops: [box(0, 0, 32, 7), ['E', 5, 13, 2, 1.4, F], ['E', 26, 12, 2.6, 1.6, F], ['E', 15, 10.5, 1.6, 1, F], ['E', 29, 30, 2, 1.2, F]] },
      { color: C.night, ops: [box(0, 17, 32, 28)] },
      ...convoy(20),
    ],
  },
];

/** Tren del encabezado: llega, abre los faros y se va meciendo. */
export const GUIDE_TRAIN: PixelLayer[] = [
  { color: C.grey, ops: [['P', [[9, 27], [23, 27], [30, 32], [2, 32]], F]] },
  { color: C.sun, ops: [], frames: [[['P', [[8, 21], [11, 21], [9, 32], [0, 32]], F], ['P', [[21, 21], [24, 21], [32, 32], [23, 32]], F]]], seq: [0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 0] },
  { color: C.orange, ops: [['P', [[6, 6], [8, 4], [24, 4], [26, 6], [26, 27], [6, 27]], F]] },
  { color: C.foam, ops: [box(8, 9, 15, 17), box(17, 9, 24, 17)] },
  { color: C.white, ops: [box(11, 5.3, 21, 7.3), ['E', 9.5, 21.5, 1.6, 1.6, F], ['E', 22.5, 21.5, 1.6, 1.6, F]] },
];
export const GUIDE_TRAIN_BG = C.night;
