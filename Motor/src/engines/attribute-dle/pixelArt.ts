import type { IconOp } from './stationIcons';

function insidePolygon(x: number, y: number, points: [number, number][]): boolean {
  return points.reduce((inside, [ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !inside : inside;
  }, false);
}

function distanceToSegment(x: number, y: number, [ax, ay]: [number, number], [bx, by]: [number, number]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

function hits(op: IconOp, x: number, y: number): boolean {
  if (op[0] === 'E') return ((x - op[1]) / op[3]) ** 2 + ((y - op[2]) / op[4]) ** 2 <= 1;
  if (op[0] === 'P') return insidePolygon(x, y, op[1]);
  return distanceToSegment(x, y, op[1], op[2]) <= op[4] / 2;
}

const isFilled = (op: IconOp) => (op[0] === 'E' ? op[5] : op[0] === 'P' ? op[2] : op[3]) === 1;

/** Convierte las figuras (espacio 32x32) en una malla de 64x64; la última figura gana. */
export function rasterize(ops: IconOp[]): boolean[] {
  return Array.from({ length: 64 * 64 }, (_, i) => {
    const x = ((i % 64) + 0.5) / 2;
    const y = (Math.floor(i / 64) + 0.5) / 2;
    for (let o = ops.length - 1; o >= 0; o--) {
      if (hits(ops[o], x, y)) return isFilled(ops[o]);
    }
    return false;
  });
}

/** La misma malla como trazado SVG (un rectángulo por tramo de pixeles seguidos). */
export function pixelPath(ops: IconOp[]): string {
  const grid = rasterize(ops);
  let d = '';
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      if (!grid[y * 64 + x]) continue;
      const start = x;
      while (x < 64 && grid[y * 64 + x]) x++;
      d += `M${start} ${y}h${x - start}v1h${start - x}z`;
    }
  }
  return d;
}

export interface PixelLayer {
  color: string;
  /** Cuadro 0: lo que se ve con el dibujo quieto. */
  ops: IconOp[];
  /** Cuadros 1, 2, 3… de la animación. */
  frames?: IconOp[][];
  /** Orden de los cuadros; se queda en el último. Sin esto, se repiten en ciclo. */
  seq?: number[];
  /** Desplazamientos [x, y] en pixeles de la malla, en ciclo. El primero debe ser [0, 0]. */
  moves?: [number, number][];
}
