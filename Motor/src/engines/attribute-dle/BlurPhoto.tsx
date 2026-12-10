import React from 'react';
import type { MetroPhoto } from '../../../configuracion/types';

/** La foto se aclara con cada intento fallido: primero en gris, luego con color cambiado. */
const STEPS = [
  { filter: 'blur(22px) grayscale(1)', label: 'Muy borrosa y sin color' },
  { filter: 'blur(16px) grayscale(1)', label: 'Borrosa y sin color' },
  { filter: 'blur(12px) hue-rotate(140deg)', label: 'Con los colores cambiados' },
  { filter: 'blur(8px)', label: 'Ya con su color real' },
  { filter: 'blur(4px)', label: 'Última pista' },
];

interface BlurPhotoProps {
  photo: MetroPhoto;
  misses: number;
  revealed: boolean;
}

export const BlurPhoto: React.FC<BlurPhotoProps> = ({ photo, misses, revealed }) => {
  const step = STEPS[Math.min(misses, STEPS.length - 1)];

  return (
    <figure className="max-w-md mx-auto">
      <div className="aspect-[4/3] rounded-xl overflow-hidden border border-stone-200 bg-stone-900 shadow-2xs select-none">
        <img
          key={photo.file}
          src={`/metro-fotos/${photo.file}`}
          alt={revealed ? 'Foto de la estación' : 'Foto difuminada de la estación secreta'}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className={`w-full h-full pointer-events-none transition-[filter] duration-500 ${
            revealed ? 'object-contain' : 'object-cover scale-110'
          }`}
          style={{ filter: revealed ? 'none' : step.filter }}
        />
      </div>
      <figcaption className="mt-1.5 text-center text-[10px] leading-snug text-stone-500">
        {!revealed && <span className="block text-[11px] font-bold">{step.label}</span>}
        Foto: {photo.author} ·{' '}
        {photo.licenseUrl ? (
          <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">
            {photo.license}
          </a>
        ) : (
          photo.license
        )}
        {revealed ? (
          <>
            {' '}
            ·{' '}
            <a href={photo.source} target="_blank" rel="noopener noreferrer" className="underline">
              ver original
            </a>
          </>
        ) : (
          ' · con filtros'
        )}
      </figcaption>
    </figure>
  );
};
