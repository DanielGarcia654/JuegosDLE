import React, { useEffect, useMemo, useRef } from 'react';
import { rasterize } from './pixelArt';
import { ICONS } from './stationIcons';

/** Lado del dibujo completo en pixeles: 64 de silueta más 10 de margen por lado. */
const FULL = 84;
/** Resolución visible según los fallos: de muy pixelada a nítida. */
const STEPS = [10, 14, 19, 28, FULL];
/** Dibujos de una o dos figuras (ej. una cruz) se reconocen aun muy pixelados: empiezan más difusos. */
const SIMPLE_STEPS = [3, 5, 9, 16, FULL];
/** Figuras sencillas aunque se dibujen con muchos trazos (la luna lleva un aro). */
const SIMPLE_IDS = ['metro-tasquena'];
/** Intento (empezando en 0) en el que aparece el color de la línea: el 4.º. */
const COLOR_FROM_MISSES = 3;
const LIGHT_LINES = ['#FFD100', '#6BBBAE', '#B1B3B3'];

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

  const resolution = revealed ? FULL : (icon.ops.length <= 2 || SIMPLE_IDS.includes(stationId) ? SIMPLE_STEPS : STEPS)[Math.min(misses, STEPS.length - 1)];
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
