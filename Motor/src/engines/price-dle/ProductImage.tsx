import React, { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
}

/** Imagen de producto con respaldo: si la imagen externa no carga, se muestra una tarjeta neutra (el nombre ya aparece debajo). */
export const ProductImage: React.FC<ProductImageProps> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-1 text-slate-400"
        role="img"
        aria-label={`Imagen de ${alt} no disponible`}
      >
        <span className="text-5xl" aria-hidden="true">
          💊
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wider">Imagen no disponible</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className="max-h-full max-w-full object-contain"
      loading="eager"
      onError={() => setFailed(true)}
    />
  );
};
