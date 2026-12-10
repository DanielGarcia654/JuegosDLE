import React from 'react';

export interface CategoryBadgeMeta {
  bg: string;
  icon: string;
  shortLabel: string;
}

const CATEGORY_META: Record<string, CategoryBadgeMeta> = {
  'Suplementos y multivitamínicos': {
    bg: '#F97316',
    icon: '🛡️',
    shortLabel: 'Vitaminas',
  },
  'Funcionamiento gastrointestinal': {
    bg: '#EC4899',
    icon: '🫧',
    shortLabel: 'Estómago',
  },
  'Aparato respiratorio': {
    bg: '#EF4444',
    icon: '🌬️',
    shortLabel: 'Respiratorio',
  },
  Analgesia: {
    bg: '#DC2626',
    icon: '⚡',
    shortLabel: 'Dolor',
  },
  'Higiene, curación y diagnóstico': {
    bg: '#E11D48',
    icon: '✚',
    shortLabel: 'Curación',
  },
  'Cuidado de la piel y belleza': {
    bg: '#0EA5E9',
    icon: '✨',
    shortLabel: 'Piel',
  },
  Deportistas: {
    bg: '#334155',
    icon: '🏋️',
    shortLabel: 'Deporte',
  },
  'Salud sexual': {
    bg: '#1E293B',
    icon: '❤️',
    shortLabel: 'Bienestar',
  },
  'Peso y metabolismo': {
    bg: '#F59E0B',
    icon: '⚖️',
    shortLabel: 'Metabolismo',
  },
  'Bebés': {
    bg: '#14B8A6',
    icon: '🍼',
    shortLabel: 'Bebés',
  },
  Medicamentos: {
    bg: '#0284C7',
    icon: '💊',
    shortLabel: 'Botiquín',
  },
  Rehidratantes: {
    bg: '#2563EB',
    icon: '💧',
    shortLabel: 'Sueros',
  },
  Souvenirs: {
    bg: '#16A34A',
    icon: '🎁',
    shortLabel: 'Souvenirs',
  },
};

export function getCategoryMeta(category: string): CategoryBadgeMeta {
  return (
    CATEGORY_META[category] ?? {
      bg: '#0095DA',
      icon: '💊',
      shortLabel: category,
    }
  );
}

export const ALL_PHARMACY_PILLS: Array<{ key: string } & CategoryBadgeMeta> = Object.entries(
  CATEGORY_META
).map(([key, val]) => ({ key, ...val }));

/**
 * Ilustración vectorial original homenaje: doctor simpático de bata blanca y bigote
 * (sin usar logotipos ni marcas registradas oficiales).
 */
export const DoctorMascot: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Sombra suave circular */}
    <circle cx="32" cy="33" r="28" fill="#E0F2FE" stroke="#0095DA" strokeWidth="2" />
    {/* Bata blanca */}
    <path
      d="M14 56C15.5 45.5 22.5 41 32 41C41.5 41 48.5 45.5 50 56"
      fill="#FFFFFF"
      stroke="#173F7A"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Corbata azul */}
    <path d="M32 42L29.5 49L32 53L34.5 49L32 42Z" fill="#0095DA" />
    {/* Estetoscopio */}
    <path
      d="M23 43C23 48 26 51 28 51M41 43C41 48 38 51 36 51"
      stroke="#475569"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="37" cy="51" r="2.2" fill="#E30613" />
    {/* Cabeza redonda y amigable */}
    <circle cx="32" cy="26" r="13.5" fill="#FDE2C8" stroke="#173F7A" strokeWidth="2.2" />
    {/* Cabello blanco lateral */}
    <path
      d="M18.5 24C17 21 18.5 17 21.5 17.5M45.5 24C47 21 45.5 17 42.5 17.5"
      stroke="#FFFFFF"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M18.5 24C17 21 18.5 17 21.5 17.5M45.5 24C47 21 45.5 17 42.5 17.5"
      stroke="#173F7A"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Ojos alegres */}
    <circle cx="27.5" cy="23.5" r="1.7" fill="#173F7A" />
    <circle cx="36.5" cy="23.5" r="1.7" fill="#173F7A" />
    {/* Nariz */}
    <ellipse cx="32" cy="26.8" rx="2.6" ry="2" fill="#F7B787" stroke="#173F7A" strokeWidth="1.4" />
    {/* Bigote blanco frondoso */}
    <path
      d="M22.5 31C24.5 28.2 29 28.4 32 30.2C35 28.4 39.5 28.2 41.5 31C39.2 33.4 34.8 33.2 32 31.6C29.2 33.2 24.8 33.4 22.5 31Z"
      fill="#FFFFFF"
      stroke="#173F7A"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    {/* Sonrisa */}
    <path
      d="M28.5 34.2C30 35.8 34 35.8 35.5 34.2"
      stroke="#173F7A"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);
