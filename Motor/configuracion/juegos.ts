import type { GameConfig } from './types';
import { SITIO_INFO } from './sitio';

export const JUEGOS: Record<string, GameConfig> = {
  simidle: {
    id: 'simidle',
    slug: 'simidle',
    name: 'Simidle',
    shortName: 'SIMIDLE',
    tagline: 'Adivina el precio real en MXN de productos de farmacia, botiquín y souvenirs del Doc.',
    engine: 'price-dle',
    status: 'active',
    emoji: '💊',
    theme: {
      logoParts: [
        { text: 'SIMI', color: '#173F7A' },
        { text: 'DLE', color: '#0095DA' },
      ],
      slogan: '"LO MISMO... ¡PERO EN JUEGO DIARIO!"',
      promoStampTop: 'LUNES',
      promoStampBottom: '-25%',
      primary: '#173F7A',
      bannerBg: '#0077B6',
      secondary: '#E30613',
      accent: '#F59E0B',
      greenAccent: '#16A34A',
      bgPage: '#F2F6FA',
      bgCard: '#FFFFFF',
      registerPrimary: '#0077B6',
      registerAccent: '#E30613',
      receiptTitle: 'FARMACIA SIMIDLE',
      receiptSubtitle: 'LO MISMO PERO MAS BARATO',
      showDoctorMascot: true,
    },
    rules: {
      classicMaxGuesses: 6,
      checkoutRounds: 5,
      winTolerancePercent: 0.05,
      winMinToleranceMxn: 2,
      veryCloseTolerancePercent: 0.1,
      veryCloseMinToleranceMxn: 5,
      veryCloseMaxToleranceMxn: 35,
      closeTolerancePercent: 0.25,
      closeMinToleranceMxn: 12,
      closeMaxToleranceMxn: 90,
      showMondayDiscount: true,
      mondayDiscountLabel: 'Lunes de Descuento (−25%)',
      launchDate: '2026-12-09',
      timezone: 'America/Mexico_City',
    },
    disclaimer:
      'Juego fan-made de entretenimiento, sin afiliación ni patrocinio oficial de Farmacias Similares. Precios públicos de referencia en MXN.',
    shareDomain: 'juegosdle.app/simidle',
  },
  metrodle: {
    id: 'metrodle',
    slug: 'metrodle',
    name: 'Metrodle',
    shortName: 'METRODLE',
    tagline:
      'Adivina la estación diaria del Metro CDMX por línea, profundidad, alcaldía, año y afluencia.',
    engine: 'attribute-dle',
    status: 'active',
    emoji: '🚇',
    disclaimer:
      'Juego fan-made de entretenimiento, sin afiliación oficial con el Sistema de Transporte Colectivo (STC) Metro CDMX. Datos públicos de referencia.',
    shareDomain: 'juegosdle.app/metrodle',
  },
  medicdle: {
    id: 'medicdle',
    slug: 'medicdle',
    name: 'Medicdle',
    shortName: 'MEDICDLE',
    tagline: 'Reto clínico de precios y fármacos para médicos, estudiantes y personal de salud.',
    engine: 'price-dle',
    status: 'coming-soon',
    emoji: '🩺',
    disclaimer: 'Próximamente.',
    shareDomain: 'juegosdle.app/medicdle',
  },
  '3bdle': {
    id: '3bdle',
    slug: '3bdle',
    name: '3Bdle',
    shortName: '3BDLE',
    tagline: '¿Cuánto cuesta esa joyita de despensa? Próximamente.',
    engine: 'price-dle',
    status: 'coming-soon',
    emoji: '🛒',
    disclaimer: 'Próximamente.',
    shareDomain: 'juegosdle.app/3bdle',
  },
};

export const LISTA_JUEGOS: GameConfig[] = Object.values(JUEGOS);

/** Juegos activos que se enlazan desde el sitio (navegación, portal, sugerencias). */
export const JUEGOS_ENLAZADOS: GameConfig[] = LISTA_JUEGOS.filter(
  (g) => g.status === 'active' && (g.id !== 'simidle' || SITIO_INFO.simidleEnlazado)
);

export function getGameConfig(gameId: string): GameConfig {
  const cfg = JUEGOS[gameId];
  if (!cfg) {
    throw new Error(`Juego no registrado en configuracion/juegos.ts: ${gameId}`);
  }
  return cfg;
}
