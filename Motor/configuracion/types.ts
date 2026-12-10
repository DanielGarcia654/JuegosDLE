export type EngineType = 'price-dle' | 'attribute-dle';
export type GameStatus = 'active' | 'coming-soon';

export interface PriceItem {
  id: string;
  sku?: string | null;
  name: string;
  unit?: string | null;
  category: string;
  price: number;
  mondayPrice?: number;
  currency: string;
  image: string;
  description?: string;
  requiresPrescription?: boolean;
}

export interface PriceCatalog {
  schemaVersion: string;
  gameId: string;
  storeName: string;
  currency: string;
  generatedAt: string;
  totalItems: number;
  items: PriceItem[];
}

export interface LogoPart {
  text: string;
  color: string;
}

export interface PriceGameTheme {
  logoParts: LogoPart[];
  slogan: string;
  promoStampTop: string;
  promoStampBottom: string;
  primary: string;      // Azul marino institucional (#173F7A)
  bannerBg: string;     // Azul cielo barra principal (#0095DA)
  secondary: string;    // Rojo sello promocional (#E30613)
  accent: string;       // Amarillo/naranja etiqueta oferta (#F59E0B)
  greenAccent: string;  // Verde salud/ahorro (#16A34A)
  bgPage: string;
  bgCard: string;
  registerPrimary: string;
  registerAccent: string;
  receiptTitle: string;
  receiptSubtitle: string;
  showDoctorMascot?: boolean;
}

export interface PriceGameRules {
  classicMaxGuesses: number;
  checkoutRounds: number;
  winTolerancePercent: number;
  winMinToleranceMxn: number;
  veryCloseTolerancePercent: number;
  veryCloseMinToleranceMxn: number;
  veryCloseMaxToleranceMxn: number;
  closeTolerancePercent: number;
  closeMinToleranceMxn: number;
  closeMaxToleranceMxn: number;
  showMondayDiscount: boolean;
  mondayDiscountLabel?: string;
  launchDate: string; // YYYY-MM-DD en America/Mexico_City
  timezone: string;
}

export interface GameConfig {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  engine: EngineType;
  status: GameStatus;
  emoji: string;
  theme?: PriceGameTheme;
  rules?: PriceGameRules;
  disclaimer: string;
  shareDomain: string;
}

export interface MetroLineMeta {
  id: string;
  name: string;
  color: string;
  textColor: string;
}

export type MetroLevel = 'Elevada' | 'Superficial' | 'Subterránea' | 'Túnel profundo';
export type MetroPopularityTier = 'Muy alta' | 'Alta' | 'Media' | 'Baja';

export interface MetroStation {
  id: string;
  name: string;
  lines: string[];
  isTransfer: boolean;
  lineCount: number;
  year: number;
  levels: MetroLevel[];
  primaryLevel: MetroLevel;
  depthRank: number; // 1=Elevada, 2=Superficial, 3=Subterránea, 4=Túnel profundo
  boroughs: string[];
  annualRidership: number;
  ridershipYear: number | null;
  ridershipRank: number;
  popularityTier: MetroPopularityTier;
  connections: string[];
  coords: {
    lat: number;
    lon: number;
  };
}

export interface MetroPhoto {
  file: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
}

export interface MetroCatalog {
  schemaVersion: string;
  gameId: string;
  systemName: string;
  generatedAt: string;
  totalStations: number;
  lineMeta: Record<string, MetroLineMeta>;
  stations: MetroStation[];
}
