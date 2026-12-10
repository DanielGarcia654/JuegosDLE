import type { MetroCatalog, MetroPhoto, MetroStation, PriceCatalog, PriceItem } from './types';
import simidleRaw from '../../Simidle/data/simidle-catalog.json';
import metrodleRaw from '../../Metrodle/data/metrodle-catalog.json';
import metroPhotosRaw from '../../Metrodle/data/metrodle-photos.json';

interface RawCatalogFile {
  schemaVersion: string;
  gameId: string;
  storeName: string;
  currency: string;
  generatedAt: string;
  totalItems: number;
  items: Array<Record<string, unknown>>;
}

function slimCatalog(raw: RawCatalogFile): PriceCatalog {
  const items: PriceItem[] = raw.items.map((item) => ({
    id: String(item.id),
    sku: item.sku ? String(item.sku) : null,
    name: String(item.name),
    unit: item.unit ? String(item.unit) : null,
    category: String(item.category),
    price: Number(item.price),
    mondayPrice: typeof item.mondayPrice === 'number' ? item.mondayPrice : undefined,
    currency: String(item.currency || 'MXN'),
    image: String(item.image),
    description: item.description ? String(item.description) : undefined,
  }));

  return {
    schemaVersion: raw.schemaVersion,
    gameId: raw.gameId,
    storeName: raw.storeName,
    currency: raw.currency,
    generatedAt: raw.generatedAt,
    totalItems: items.length,
    items,
  };
}

const CATALOGS: Record<string, () => PriceCatalog> = {
  simidle: () => slimCatalog(simidleRaw as unknown as RawCatalogFile),
};

export function loadPriceCatalog(gameId: string): PriceCatalog {
  const loader = CATALOGS[gameId];
  if (!loader) {
    throw new Error(`No hay cargador de catálogo configurado para: ${gameId}`);
  }
  return loader();
}

export function loadMetroPhotos(): Record<string, MetroPhoto> {
  return Object.fromEntries(
    Object.entries(metroPhotosRaw.photos).map(([id, { original: _ignore, ...photo }]) => [id, photo])
  );
}

export function loadMetroCatalog(): MetroCatalog {
  const raw = metrodleRaw as unknown as Omit<MetroCatalog, 'stations'> & {
    stations: Array<MetroStation & { wikiTitle?: string }>;
  };

  return {
    schemaVersion: raw.schemaVersion,
    gameId: raw.gameId,
    systemName: raw.systemName,
    generatedAt: raw.generatedAt,
    totalStations: raw.stations.length,
    lineMeta: raw.lineMeta,
    stations: raw.stations.map(({ wikiTitle: _ignore, ...rest }) => rest),
  };
}
