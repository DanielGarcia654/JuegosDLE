import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const OUT_FILE = resolve(ROOT, 'data', 'simi-raw.json');

const BASE_URL = 'https://www.farmaciasdesimilares.com/api/catalog_system/pub/products/search';
const PAGE_SIZE = 50;
const DELAY_MS = 350;
const MAX_RETRIES = 3;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchPage(from, to) {
  const url = `${BASE_URL}?_from=${from}&_to=${to}`;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'SimidleCatalogBot/1.0 (+personal-research-project)',
        },
      });

      if (res.status === 429 || res.status >= 500) {
        const wait = DELAY_MS * attempt * 3;
        console.warn(`[retry ${attempt}/${MAX_RETRIES}] HTTP ${res.status} on ${from}-${to}, waiting ${wait}ms...`);
        await sleep(wait);
        continue;
      }

      if (!res.ok && res.status !== 206) {
        throw new Error(`HTTP ${res.status} ${res.statusText} on ${from}-${to}`);
      }

      const resourcesHeader = res.headers.get('resources') || '';
      const totalMatch = resourcesHeader.match(/\/(\d+)$/);
      const total = totalMatch ? Number(totalMatch[1]) : null;
      const items = await res.json();
      return { items, total, resourcesHeader };
    } catch (err) {
      if (attempt === MAX_RETRIES) throw err;
      const wait = DELAY_MS * attempt * 3;
      console.warn(`[retry ${attempt}/${MAX_RETRIES}] Error on ${from}-${to}: ${err.message}`);
      await sleep(wait);
    }
  }
  throw new Error(`Failed after ${MAX_RETRIES} retries on ${from}-${to}`);
}

function extractRawProduct(p) {
  const sku = p.items?.[0] || {};
  const seller = sku.sellers?.find((s) => s.sellerDefault) || sku.sellers?.[0] || {};
  const offer = seller.commertialOffer || {};
  const images = (sku.images || [])
    .map((img) => img.imageUrl)
    .filter(Boolean);

  return {
    productId: p.productId ?? null,
    itemId: sku.itemId ?? null,
    skuRef: p.productReferenceCode || p.productReference || null,
    ean: sku.ean || null,
    slug: p.linkText || null,
    name: p.productName || p.productTitle || '',
    skuName: sku.nameComplete || sku.name || '',
    brand: p.brand || null,
    categories: p.categories || [],
    description: (p.description || p.metaTagDescription || '').trim(),
    requiresPrescription: Array.isArray(p['Requiere Receta'])
      ? p['Requiere Receta'][0]
      : null,
    clusters: p.productClusters ? Object.values(p.productClusters) : [],
    price: typeof offer.Price === 'number' ? offer.Price : null,
    listPrice: typeof offer.ListPrice === 'number' ? offer.ListPrice : null,
    priceWithoutDiscount:
      typeof offer.PriceWithoutDiscount === 'number' ? offer.PriceWithoutDiscount : null,
    isAvailable: Boolean(offer.IsAvailable),
    availableQuantity: offer.AvailableQuantity ?? 0,
    isKit: Boolean(sku.isKit),
    images,
    url: p.link || null,
    releaseDate: p.releaseDate || null,
  };
}

async function main() {
  console.log('Iniciando ingesta de catálogo de Farmacias Similares (VTEX)...');
  const byId = new Map();
  let from = 0;
  let totalExpected = null;
  let pageNum = 0;

  while (true) {
    const to = from + PAGE_SIZE - 1;
    pageNum++;
    const { items, total, resourcesHeader } = await fetchPage(from, to);

    if (total !== null && totalExpected === null) {
      totalExpected = total;
      console.log(`Total reportado por VTEX: ${totalExpected} productos.`);
    }

    if (!Array.isArray(items) || items.length === 0) {
      console.log(`Página ${pageNum} (${from}-${to}) vacía. Fin de paginación.`);
      break;
    }

    for (const raw of items) {
      const clean = extractRawProduct(raw);
      if (clean.productId && !byId.has(clean.productId)) {
        byId.set(clean.productId, clean);
      }
    }

    console.log(
      `[Página ${pageNum}] ${resourcesHeader || `${from}-${to}`} | recibidos: ${items.length} | únicos acumulados: ${byId.size}`
    );

    from += PAGE_SIZE;
    if (totalExpected !== null && from >= totalExpected) {
      break;
    }
    if (from >= 2500) {
      console.warn('Alcanzado límite estándar de paginación VTEX (2500).');
      break;
    }

    await sleep(DELAY_MS);
  }

  const products = Array.from(byId.values());
  const payload = {
    source: 'farmaciasdesimilares.com',
    platform: 'vtex-io',
    fetchedAt: new Date().toISOString(),
    totalReported: totalExpected,
    totalFetched: products.length,
    products,
  };

  await mkdir(dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(`\nListo: ${products.length} productos guardados en ${OUT_FILE}`);
}

main().catch((err) => {
  console.error('Error fatal en ingesta:', err);
  process.exit(1);
});
