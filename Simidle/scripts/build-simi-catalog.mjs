import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const RAW_FILE = resolve(ROOT, 'data', 'simi-raw.json');
const SIMIDLE_CATALOG_FILE = resolve(ROOT, 'data', 'simidle-catalog.json');
const MEDICDLE_CATALOG_FILE = resolve(ROOT, '..', 'Medicdle', 'data', 'medicdle-catalog.json');
const CSV_FILE = resolve(ROOT, 'data', 'simidle-catalog.csv');
const REPORT_FILE = resolve(ROOT, 'data', 'simi-report.json');

// Categorías cotidianas / virales para Simidle
const SIMIDLE_EVERYDAY_CATEGORIES = new Set([
  'Souvenirs',
  'Suplementos y multivitamínicos',
  'Higiene, curación y diagnóstico',
  'Aparato respiratorio',
  'Cuidado de la piel y belleza',
  'Analgesia',
  'Funcionamiento gastrointestinal',
  'Deportistas',
  'Bebés',
  'Salud sexual',
  'Rehidratantes',
  'Peso y metabolismo',
]);

// Clásicos de botiquín dentro de "Medicamentos" que cualquier mexicano ubica
const CLASSIC_OTC_KEYWORDS = [
  'paracetamol',
  'ibuprofeno',
  'dualgos',
  'vaporub',
  'naproxeno',
  'loratadina',
  'omeprazol',
  'complejo b',
  'aspirina',
  'acetilsalicilico',
  'diclofenaco',
  'ambroxol',
  'loperamida',
  'ketorolaco',
  'melatonina',
  'vitamina',
  'salbutamol',
  'bismuto',
  'pepto',
];

function isInjectable(name) {
  return /\b(inyectable|ampolleta|ampolletas|jeringa|solucion inyectable)\b/i.test(
    name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  );
}

function isClassicOtc(name) {
  const norm = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (isInjectable(norm)) return false;
  return CLASSIC_OTC_KEYWORDS.some((kw) => norm.includes(kw));
}

const LOWER_WORDS = new Set([
  'de', 'del', 'la', 'las', 'el', 'los', 'y', 'o', 'con', 'sin', 'en', 'para', 'por', 'a', 'al', 'c/',
]);

const KEEP_UPPER = new Set([
  'SPF', 'FPS', 'UV', 'UVB', 'UVA', 'PH', 'XL', 'XXL', 'CH', 'MD', 'GD', 'EXG',
  'II', 'III', 'IV', 'B1', 'B6', 'B12', 'D3', 'K2', 'C', 'E', 'A', 'K', 'ZN',
  'SIMI', 'VICK', 'NIVEA', 'DOVE', 'ORAL-B', 'COLGATE', 'KLEENEX', 'SABA', 'KOTEX',
]);

const UNIT_MAP = {
  mg: 'mg',
  g: 'g',
  gr: 'g',
  grs: 'g',
  kg: 'kg',
  ml: 'ml',
  l: 'L',
  lt: 'L',
  lts: 'L',
  mcg: 'mcg',
  ui: 'UI',
  cm: 'cm',
  mm: 'mm',
  pz: 'pz',
  pza: 'pza',
  pzas: 'pzas',
  tab: 'tabs',
  tabs: 'tabs',
  cap: 'cáps',
  caps: 'cáps',
};

function formatSpanishTitle(raw) {
  if (!raw) return '';
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  const words = cleaned.split(' ');
  return words
    .map((word, idx) => {
      const upper = word.toUpperCase();
      const lower = word.toLowerCase();

      if (KEEP_UPPER.has(upper)) return upper;
      if (UNIT_MAP[lower]) return UNIT_MAP[lower];

      // Handle attached units like "500MG", "12GR", "250ML"
      const numUnit = word.match(/^(\d+(?:[.,]\d+)?)([a-zA-Z]+)$/);
      if (numUnit) {
        const [, num, u] = numUnit;
        const mapped = UNIT_MAP[u.toLowerCase()];
        return `${num} ${mapped || u.toLowerCase()}`;
      }

      if (idx > 0 && LOWER_WORDS.has(lower)) return lower;

      // Capitalize first letter (supporting Spanish accented chars)
      return lower.charAt(0).toLocaleUpperCase('es-MX') + lower.slice(1);
    })
    .join(' ');
}

function extractMainCategory(categories) {
  if (!Array.isArray(categories) || categories.length === 0) return 'General';
  // VTEX categories look like ['/Analgesia/Analgésicos/Oral/', '/Analgesia/']
  const deepest = [...categories].sort((a, b) => b.length - a.length)[0];
  const parts = deepest.split('/').filter(Boolean);
  return parts[0] || 'General';
}

function extractSubCategory(categories) {
  if (!Array.isArray(categories) || categories.length === 0) return null;
  const deepest = [...categories].sort((a, b) => b.length - a.length)[0];
  const parts = deepest.split('/').filter(Boolean);
  return parts[1] || parts[0] || null;
}

function extractUnitHint(name) {
  const matches = name.match(
    /\b\d+(?:[.,]\d+)?\s*(?:mg|g|gr|grs|kg|ml|l|lt|lts|mcg|ui|tabletas?|c[aá]psulas?|sobres?|piezas?|pzas?|ampolletas?|supositorios?|parches?|toallas?|pa[ñn]ales?|bolsas?|frascos?|tubos?|gomitas?|unidades?)\b/gi
  );
  if (!matches || matches.length === 0) return null;
  return matches.slice(0, 2).join(' · ');
}

function csvEscape(val) {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function isPrescription(val) {
  if (!val) return false;
  const norm = val.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return norm.startsWith('si');
}

function computeBuckets(prices) {
  const buckets = {
    '<= $20': 0,
    '$21 - $50': 0,
    '$51 - $100': 0,
    '$101 - $200': 0,
    '$201 - $500': 0,
    '> $500': 0,
  };
  for (const p of prices) {
    if (p <= 20) buckets['<= $20']++;
    else if (p <= 50) buckets['$21 - $50']++;
    else if (p <= 100) buckets['$51 - $100']++;
    else if (p <= 200) buckets['$101 - $200']++;
    else if (p <= 500) buckets['$201 - $500']++;
    else buckets['> $500']++;
  }
  return buckets;
}

async function main() {
  const rawData = JSON.parse(await readFile(RAW_FILE, 'utf-8'));
  const products = rawData.products || [];

  const stats = {
    totalRaw: products.length,
    withValidPrice: 0,
    withImage: 0,
    available: 0,
    requiresPrescription: 0,
    simidleCount: 0,
    medicdleCount: 0,
    excludedReasons: {
      noPrice: 0,
      noImage: 0,
      notAvailable: 0,
      duplicateName: 0,
    },
  };

  const simiCategoryCounts = {};
  const seenNames = new Set();
  const simidleItems = [];
  const medicdleItems = [];

  for (const p of products) {
    const hasPrice = typeof p.price === 'number' && p.price > 0;
    const hasImage = Array.isArray(p.images) && p.images.length > 0;
    const rx = isPrescription(p.requiresPrescription);

    if (hasPrice) stats.withValidPrice++;
    if (hasImage) stats.withImage++;
    if (p.isAvailable) stats.available++;
    if (rx) stats.requiresPrescription++;

    if (!hasPrice) {
      stats.excludedReasons.noPrice++;
      continue;
    }
    if (!hasImage) {
      stats.excludedReasons.noImage++;
      continue;
    }
    if (!p.isAvailable) {
      stats.excludedReasons.notAvailable++;
      continue;
    }

    const displayName = formatSpanishTitle(p.name);
    const dedupeKey = displayName.toLowerCase();
    if (seenNames.has(dedupeKey)) {
      stats.excludedReasons.duplicateName++;
      continue;
    }
    seenNames.add(dedupeKey);

    const category = extractMainCategory(p.categories);
    const subCategory = extractSubCategory(p.categories);
    const regularPrice = Math.round(p.price * 100) / 100;
    const mondayPrice = Math.round(regularPrice * 0.75 * 100) / 100;

    const item = {
      id: `simi-${p.productId}`,
      sourceId: p.productId,
      sku: p.skuRef || p.itemId,
      name: displayName,
      rawName: p.name,
      unit: extractUnitHint(p.name),
      category,
      subCategory,
      price: regularPrice,
      mondayPrice,
      currency: 'MXN',
      image: p.images[0],
      description: p.description ? p.description.slice(0, 220) : '',
      requiresPrescription: rx,
      sourceUrl: p.url,
      verified: true,
      updatedAt: rawData.fetchedAt.slice(0, 10),
    };

    // Split inteligente entre Simidle (público general) y Medicdle (médicos / estudiantes)
    const goesToSimidle =
      !rx &&
      !isInjectable(p.name) &&
      (SIMIDLE_EVERYDAY_CATEGORIES.has(category) ||
        (category === 'Medicamentos' && isClassicOtc(p.name)));

    const goesToMedicdle =
      rx ||
      category === 'Medicamentos' ||
      category === 'Diabetes' ||
      isInjectable(p.name);

    if (goesToSimidle) {
      simidleItems.push(item);
      simiCategoryCounts[category] = (simiCategoryCounts[category] || 0) + 1;
    }
    if (goesToMedicdle) {
      medicdleItems.push(item);
    }
  }

  stats.simidleCount = simidleItems.length;
  stats.medicdleCount = medicdleItems.length;

  const summarizePrices = (list) => {
    const prices = list.map((i) => i.price).sort((a, b) => a - b);
    if (!prices.length) return null;
    return {
      min: prices[0],
      max: prices[prices.length - 1],
      median: prices[Math.floor(prices.length / 2)],
      average: Math.round((prices.reduce((a, b) => a + b, 0) / prices.length) * 100) / 100,
      buckets: computeBuckets(prices),
    };
  };

  const simiPriceStats = summarizePrices(simidleItems);
  const medicPriceStats = summarizePrices(medicdleItems);

  const sortedCategories = Object.entries(simiCategoryCounts)
    .sort((a, b) => b[1] - a[1])
    .reduce((acc, [k, v]) => {
      acc[k] = v;
      return acc;
    }, {});

  const nowIso = new Date().toISOString();

  // Generic Price-Dle catalog schema (reusable for Simidle, Medicdle, 3Bdle, Oxxodle, etc.)
  const simidleCatalog = {
    schemaVersion: '1.0.0',
    gameId: 'simidle',
    storeName: 'Farmacias Similares',
    currency: 'MXN',
    generatedAt: nowIso,
    sourceFetchedAt: rawData.fetchedAt,
    totalItems: simidleItems.length,
    items: simidleItems,
  };

  const medicdleCatalog = {
    schemaVersion: '1.0.0',
    gameId: 'medicdle',
    storeName: 'Vademécum MX (Precios Similares)',
    currency: 'MXN',
    generatedAt: nowIso,
    sourceFetchedAt: rawData.fetchedAt,
    totalItems: medicdleItems.length,
    items: medicdleItems,
  };

  const report = {
    generatedAt: nowIso,
    stats,
    simidlePriceStats: simiPriceStats,
    medicdlePriceStats: medicPriceStats,
    simidleCategories: sortedCategories,
  };

  const csvHeader = ['id', 'sku', 'name', 'category', 'subCategory', 'unit', 'price_mxn', 'monday_price_mxn', 'image_url'];
  const csvLines = [
    csvHeader.join(','),
    ...simidleItems.map((i) =>
      [i.id, i.sku, i.name, i.category, i.subCategory, i.unit, i.price, i.mondayPrice, i.image]
        .map(csvEscape)
        .join(',')
    ),
  ];

  await writeFile(SIMIDLE_CATALOG_FILE, JSON.stringify(simidleCatalog, null, 2), 'utf-8');
  await writeFile(MEDICDLE_CATALOG_FILE, JSON.stringify(medicdleCatalog, null, 2), 'utf-8');
  await writeFile(CSV_FILE, '\uFEFF' + csvLines.join('\n'), 'utf-8');
  await writeFile(REPORT_FILE, JSON.stringify(report, null, 2), 'utf-8');

  console.log('=== RESUMEN SPLIT DE CATÁLOGOS ===');
  console.log(`Raw descargados:        ${stats.totalRaw}`);
  console.log(`Simidle (cotidiano):    ${stats.simidleCount} productos | $${simiPriceStats?.min}-$${simiPriceStats?.max} (mediana $${simiPriceStats?.median})`);
  console.log(`Medicdle (clínico/Rx):  ${stats.medicdleCount} productos | $${medicPriceStats?.min}-$${medicPriceStats?.max} (mediana $${medicPriceStats?.median})`);
  console.log('Categorías Simidle:', sortedCategories);
}

main().catch((err) => {
  console.error('Error generando catálogo:', err);
  process.exit(1);
});
