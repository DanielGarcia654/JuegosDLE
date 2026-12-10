// Descarga una foto de licencia libre por estación y guarda sus créditos.
// Uso: node Metrodle/scripts/ingest-photos.mjs
import { createHash } from 'node:crypto';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG_FILE = resolve(ROOT, 'data', 'metrodle-catalog.json');
const PHOTOS_FILE = resolve(ROOT, 'data', 'metrodle-photos.json');
const OUT_DIR = resolve(ROOT, '..', 'Motor', 'public', 'metro-fotos');

const API = 'https://es.wikipedia.org/w/api.php';
const HEADERS = { 'User-Agent': 'JuegosDLEBot/1.0 (+https://juegosdle.app)' };
const FREE_LICENSE = /^(cc0|cc[ -]by([ -]sa)?\b|public domain|pd\b|attribution)/i;
const NOT_A_PHOTO = /logo|icon|isotipo|s[ií]mbolo|pictogram|mapa|map\b|plano|diagram|MetroDF/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, asBuffer = false) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.ok) return asBuffer ? Buffer.from(await res.arrayBuffer()) : res.json();
    if (res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status} ${url}`);
    await sleep(3000 * attempt);
  }
  throw new Error(`Sin respuesta: ${url}`);
}

const query = (params) =>
  get(`${API}?${new URLSearchParams({ action: 'query', format: 'json', ...params })}`);

const plain = (html = '') =>
  html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Candidatas en orden: foto de la ficha, imagen principal y luego el resto del artículo. */
async function candidates(title) {
  const data = await query({
    titles: title,
    redirects: '1',
    prop: 'revisions|images|pageimages',
    rvprop: 'content',
    rvslots: 'main',
    rvsection: '0',
    imlimit: '100',
    piprop: 'name',
  });
  const page = Object.values(data.query.pages)[0];
  const text = page.revisions?.[0]?.slots.main['*'] ?? '';
  const infobox = [...text.matchAll(/\|\s*(?:imagen|foto)\d?\s*=\s*([^|\n\]}]+\.(?:jpe?g|png))/gi)].map(
    (m) => m[1].replace(/^\s*\[*(Archivo|File|Imagen):/i, '').trim()
  );
  const rest = (page.images ?? []).map((i) => i.title.replace(/^[^:]+:/, ''));
  return [...new Set([...infobox, page.pageimage, ...rest].filter(Boolean))]
    .map((f) => f.replace(/_/g, ' '))
    .filter((f) => /\.jpe?g$/i.test(f) && !NOT_A_PHOTO.test(f));
}

async function photoInfo(file) {
  const data = await query({
    titles: `Archivo:${file}`,
    prop: 'imageinfo',
    iiprop: 'url|size|extmetadata',
    iiurlwidth: '500',
  });
  const info = Object.values(data.query.pages)[0].imageinfo?.[0];
  if (!info || info.width < 600) return null;
  const meta = info.extmetadata ?? {};
  const license = plain(meta.LicenseShortName?.value);
  if (!FREE_LICENSE.test(license) || meta.NonFree) return null;
  return {
    url: info.thumburl,
    credit: {
      author: plain(meta.Artist?.value).slice(0, 80) || 'Wikimedia Commons',
      license,
      licenseUrl: meta.LicenseUrl?.value ?? '',
      source: info.descriptionurl,
    },
  };
}

const { stations } = JSON.parse(await readFile(CATALOG_FILE, 'utf-8'));
const previous = await readFile(PHOTOS_FILE, 'utf-8').then(JSON.parse, () => ({ photos: {} }));
const excluded = new Set(previous.excluded ?? []);
await mkdir(OUT_DIR, { recursive: true });

const photos = {};
const missing = [];

for (const station of stations) {
  const known = previous.photos[station.id];
  if (known && !excluded.has(known.original)) {
    const exists = await access(resolve(OUT_DIR, known.file)).then(() => true, () => false);
    if (exists) {
      photos[station.id] = known;
      continue;
    }
  }
  let found = false;
  for (const original of (await candidates(station.wikiTitle)).filter((f) => !excluded.has(f))) {
    const info = await photoInfo(original);
    await sleep(300);
    if (!info) continue;
    // Nombre opaco para que la ruta de la imagen no delate la estación
    const file = `${createHash('sha1').update(station.id).digest('hex').slice(0, 12)}.jpg`;
    await writeFile(resolve(OUT_DIR, file), await get(info.url, true));
    photos[station.id] = { file, original, ...info.credit };
    found = true;
    break;
  }
  if (!found) missing.push(station.name);
  await sleep(300);
}

await writeFile(
  PHOTOS_FILE,
  JSON.stringify({ generatedAt: new Date().toISOString(), excluded: [...excluded], photos }, null, 2)
);
console.log(`Con foto: ${Object.keys(photos).length}/${stations.length}`);
console.log('Sin foto libre:', missing.join(', ') || 'ninguna');
