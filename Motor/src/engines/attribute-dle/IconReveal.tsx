import React, { useEffect, useMemo, useRef } from 'react';
import { ICONS, type IconOp } from './stationIcons';

/** Lado del dibujo completo en pixeles: 64 de silueta más 10 de margen por lado. */
const FULL = 84;
/** Resolución visible según los fallos: de muy pixelada a nítida. */
const STEPS = [10, 14, 19, 28, FULL];
/** Dibujos de una o dos figuras (ej. una cruz) se reconocen aun muy pixelados: empiezan más difusos. */
const SIMPLE_STEPS = [3, 5, 9, 16, FULL];
/** Intento (empezando en 0) en el que aparece el color de la línea: el 4.º. */
const COLOR_FROM_MISSES = 3;
const LIGHT_LINES = ['#FFD100', '#6BBBAE', '#B1B3B3'];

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
function rasterize(ops: IconOp[]): boolean[] {
  return Array.from({ length: 64 * 64 }, (_, i) => {
    const x = ((i % 64) + 0.5) / 2;
    const y = (Math.floor(i / 64) + 0.5) / 2;
    for (let o = ops.length - 1; o >= 0; o--) {
      if (hits(ops[o], x, y)) return isFilled(ops[o]);
    }
    return false;
  });
}

interface IconRevealProps {
  stationId: string;
  misses: number;
  revealed: boolean;
  /** Pista del último intento. */
  borough: string;
}

export const IconReveal: React.FC<IconRevealProps> = ({ stationId, misses, revealed, borough }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const icon = ICONS[stationId];
  const grid = useMemo(() => rasterize(icon.ops), [icon]);

  const resolution = revealed ? FULL : (icon.ops.length <= 2 ? SIMPLE_STEPS : STEPS)[Math.min(misses, STEPS.length - 1)];
  const colored = revealed || misses >= COLOR_FROM_MISSES;
  const background = colored ? icon.color : '#78716c';
  const foreground = colored && LIGHT_LINES.includes(icon.color) ? '#1c1917' : '#ffffff';

  useEffect(() => {
    const target = canvasRef.current?.getContext('2d');
    const full = document.createElement('canvas');
    full.width = full.height = FULL;
    const source = full.getContext('2d');
    if (!target || !source) return;
    source.fillStyle = background;
    source.fillRect(0, 0, FULL, FULL);
    source.fillStyle = foreground;
    grid.forEach((on, i) => on && source.fillRect((i % 64) + 10, Math.floor(i / 64) + 10, 1, 1));
    target.clearRect(0, 0, resolution, resolution);
    target.drawImage(full, 0, 0, resolution, resolution);
  }, [grid, resolution, background, foreground]);

  return (
    <figure className="max-w-[260px] mx-auto text-center">
      <canvas
        ref={canvasRef}
        width={resolution}
        height={resolution}
        role="img"
        aria-label={revealed ? 'Símbolo de la estación' : 'Símbolo pixelado de la estación secreta'}
        className="w-full aspect-square rounded-full shadow-sm"
        style={{ imageRendering: 'pixelated', backgroundColor: background }}
      />
      <figcaption className="mt-2 space-y-0.5 text-[10px] leading-snug text-stone-500">
        {!revealed && colored && (
          <span className="block text-[11px] font-bold">El fondo es el color de su línea</span>
        )}
        {!revealed && misses >= 4 && (
          <span className="animate-reveal block text-[11px] font-bold text-stone-800">
            Última pista: está en {borough}
          </span>
        )}
        <span className="block">Ilustración propia, no es el ícono oficial del Metro.</span>
      </figcaption>
    </figure>
  );
};
