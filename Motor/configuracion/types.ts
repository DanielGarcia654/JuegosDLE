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
