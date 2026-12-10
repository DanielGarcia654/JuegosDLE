import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CATALOG_FILE = resolve(ROOT, 'data', 'metrodle-catalog.json');
const REPORT_FILE = resolve(ROOT, 'data', 'metrodle-report.json');
const DEBUG_MISSING_FILE = resolve(ROOT, 'data', 'metrodle-debug-missing.json');

const WIKI_API = 'https://es.wikipedia.org/w/api.php';
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const USER_AGENT = 'JuegosDLEBot/1.0 (+https://juegosdle.app)';
const DELAY_MS = 250;

const LINE_ORDER = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', '12'];

const LINE_META = {
  '1': { id: '1', name: 'Línea 1', color: '#F04E98', textColor: '#FFFFFF' },
  '2': { id: '2', name: 'Línea 2', color: '#005EB8', textColor: '#FFFFFF' },
  '3': { id: '3', name: 'Línea 3', color: '#AF9800', textColor: '#FFFFFF' },
  '4': { id: '4', name: 'Línea 4', color: '#6BBBAE', textColor: '#0F172A' },
  '5': { id: '5', name: 'Línea 5', color: '#FFD100', textColor: '#0F172A' },
  '6': { id: '6', name: 'Línea 6', color: '#DA291C', textColor: '#FFFFFF' },
  '7': { id: '7', name: 'Línea 7', color: '#E87722', textColor: '#FFFFFF' },
  '8': { id: '8', name: 'Línea 8', color: '#009A44', textColor: '#FFFFFF' },
  '9': { id: '9', name: 'Línea 9', color: '#51280E', textColor: '#FFFFFF' },
  'A': { id: 'A', name: 'Línea A', color: '#981D97', textColor: '#FFFFFF' },
  'B': { id: 'B', name: 'Línea B', color: '#B1B3B3', textColor: '#0F172A' },
  '12': { id: '12', name: 'Línea 12', color: '#B09A5B', textColor: '#FFFFFF' },
};

const LEVEL_ORDER = ['Elevada', 'Superficial', 'Subterránea', 'Túnel profundo'];
const LEVEL_DEPTH_RANK = {
  'Elevada': 1,
  'Superficial': 2,
  'Subterránea': 3,
  'Túnel profundo': 4,
};

const BOROUGH_NORMALIZE = {
  'ecatepec': 'Ecatepec de Morelos',
  'ecatepec de morelos': 'Ecatepec de Morelos',
  'naucalpan': 'Naucalpan de Juárez',
  'naucalpan de juarez': 'Naucalpan de Juárez',
  'los reyes la paz': 'La Paz',
  'la paz': 'La Paz',
  'la magdalena contreras': 'La Magdalena Contreras',
  'magdalena contreras': 'La Magdalena Contreras',
  'gustavo a madero': 'Gustavo A. Madero',
  'gustavo a. madero': 'Gustavo A. Madero',
  'alvaro obregon': 'Álvaro Obregón',
  'álvaro obregón': 'Álvaro Obregón',
  'cuauhtemoc': 'Cuauhtémoc',
  'cuauhtémoc': 'Cuauhtémoc',
  'benito juarez': 'Benito Juárez',
  'benito juárez': 'Benito Juárez',
  'coyoacan': 'Coyoacán',
  'coyoacán': 'Coyoacán',
  'tlahuac': 'Tláhuac',
  'tláhuac': 'Tláhuac',
  'nezahualcoyotl': 'Nezahualcóyotl',
  'nezahualcóyotl': 'Nezahualcóyotl',
  'cuajimalpa': 'Cuajimalpa de Morelos',
  'cuajimalpa de morelos': 'Cuajimalpa de Morelos',
};

const GENERIC_PLACES = new Set([
  'ciudad de mexico',
  'mexico',
  'estado de mexico',
  'distrito federal',
  'cdmx',
  'edomex',
  'zona metropolitana del valle de mexico',
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wikiQuery(params) {
  const qs = new URLSearchParams({ ...params, format: 'json', origin: '*' });
  const url = `${WIKI_API}?${qs.toString()}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'application/json',
      },
    });
    if (res.status === 429 || res.status >= 500) {
      await sleep(500 * attempt);
      continue;
    }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} on ${url}`);
    }
    return res.json();
  }
  throw new Error(`Failed after retries: ${url}`);
}

async function fetchCategoryMembers(categoryTitle) {
  const members = [];
  let cmcontinue = null;
  do {
    const data = await wikiQuery({
      action: 'query',
      list: 'categorymembers',
      cmtitle: categoryTitle,
      cmnamespace: '0',
      cmlimit: '100',
      ...(cmcontinue ? { cmcontinue } : {}),
    });
    const batch = data?.query?.categorymembers || [];
    for (const item of batch) {
      members.push(item.title);
    }
    cmcontinue = data?.continue?.cmcontinue || null;
    if (cmcontinue) await sleep(DELAY_MS);
  } while (cmcontinue);
  return members;
}

function extractFichaBlock(wikitext) {
  const startMatch = wikitext.match(/\{\{\s*Ficha de estaci[oó]n\b/i);
  if (!startMatch) return null;
  const startIdx = startMatch.index;
  let depth = 0;
  let i = startIdx;
  while (i < wikitext.length) {
    if (wikitext[i] === '{' && wikitext[i + 1] === '{') {
      depth++;
      i += 2;
      continue;
    }
    if (wikitext[i] === '}' && wikitext[i + 1] === '}') {
      depth--;
      i += 2;
      if (depth <= 0) {
        return wikitext.slice(startIdx, i);
      }
      continue;
    }
    i++;
  }
  return wikitext.slice(startIdx);
}

function parseInfoboxFields(block) {
  const fields = {};
  if (!block) return fields;

  let braceDepth = 0;
  let bracketDepth = 0;
  let currentKey = null;
  let currentVal = '';

  const flush = () => {
    if (currentKey) {
      fields[currentKey.toLowerCase().trim()] = currentVal.trim();
    }
  };

  let i = 0;
  // Skip opening {{Ficha de estación
  const firstBreak = block.indexOf('\n');
  i = firstBreak >= 0 ? firstBreak + 1 : 0;

  while (i < block.length) {
    const two = block.slice(i, i + 2);
    if (two === '{{') {
      braceDepth++;
      currentVal += two;
      i += 2;
      continue;
    }
    if (two === '}}') {
      if (braceDepth > 0) {
        braceDepth--;
        currentVal += two;
        i += 2;
        continue;
      } else {
        break;
      }
    }
    if (two === '[[') {
      bracketDepth++;
      currentVal += two;
      i += 2;
      continue;
    }
    if (two === ']]') {
      if (bracketDepth > 0) bracketDepth--;
      currentVal += two;
      i += 2;
      continue;
    }

    if (braceDepth === 0 && bracketDepth === 0 && block[i] === '|') {
      const rest = block.slice(i + 1);
      const eqMatch = rest.match(/^([a-zA-ZáéíóúñÁÉÍÓÚÑ0-9_ \-]+?)\s*=/);
      if (eqMatch) {
        flush();
        currentKey = eqMatch[1];
        currentVal = '';
        i += 1 + eqMatch[0].length;
        continue;
      }
    }

    currentVal += block[i];
    i++;
  }
  flush();
  return fields;
}

function stripRefsAndComments(str) {
  return str
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref\b[^>]*\/>/gi, '')
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/&nbs[a-z]*;|&#160;/gi, ' ');
}

function stripWikiMarkup(str, preserveBreaks = false) {
  let s = stripRefsAndComments(str);
  s = s.replace(/&nbsp;|&#160;/gi, ' ');
  // Remove file/image embeds
  s = s.replace(/\[\[(?:Archivo|File|Imagen|Image):[^\]]*\]\]/gi, '');
  // Replace [[Target|Label]] -> Label and [[Target]] -> Target
  s = s.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2');
  s = s.replace(/\[\[([^\]]+)\]\]/g, '$1');
  // Replace simple templates like {{fecha|4|09|1969|e}} -> 4 09 1969
  s = s.replace(/\{\{fecha\|([^}]+)\}\}/gi, (_, inner) => inner.replace(/\|/g, '/'));
  s = s.replace(/\{\{[^{}]*\}\}/g, ' ');
  if (preserveBreaks) {
    s = s.replace(/<br\s*\/?>/gi, '\n');
  } else {
    s = s.replace(/<br\s*\/?>/gi, ', ');
  }
  s = s.replace(/<[^>]+>/g, ' ');
  s = s.replace(/'''?/g, '');
  return s.replace(/[ \t]+/g, ' ').trim();
}

const NAME_FIXES = { 'San Joaquin': 'San Joaquín' };

function cleanName(rawNombre, pageTitle) {
  if (rawNombre) {
    const cleaned = stripWikiMarkup(rawNombre, true)
      .split('\n')[0]
      .replace(/\(estaci[oó]n[^)]*\)/gi, '')
      .trim();
    if (cleaned) return cleaned;
  }
  return pageTitle.replace(/\s*\(estaci[oó]n[^)]*\)\s*/gi, '').trim();
}

function extractYear(fields, categories) {
  const candidates = [];
  const inaug = stripRefsAndComments(fields.inaugurada || fields.inauguracion || '');
  const yearMatches = inaug.match(/\b(196\d|197\d|198\d|199\d|200\d|201\d|202\d)\b/g);
  if (yearMatches) {
    for (const y of yearMatches) candidates.push(Number(y));
  }
  // Las categorías solo sirven de respaldo: algunas están mal puestas (ej. Mixcoac 1983 vs 1985).
  for (const cat of candidates.length ? [] : categories || []) {
    const m = cat.title.match(/inauguradas en (\d{4})/i);
    if (m) candidates.push(Number(m[1]));
  }
  const valid = candidates.filter((y) => y >= 1969 && y <= 2026);
  return valid.length > 0 ? Math.min(...valid) : null;
}

function detectLevelsFromText(text) {
  const norm = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const found = new Set();
  if (/\b(tunel profundo|profund[oa])\b/.test(norm)) found.add('Túnel profundo');
  if (/\b(subterrane[oa]|trinchera|cajon)\b/.test(norm)) found.add('Subterránea');
  if (/\b(superficial|superficie|a nivel|nivel de calle)\b/.test(norm)) found.add('Superficial');
  if (/\b(elevad[oa]|viaducto)\b/.test(norm)) found.add('Elevada');

  return LEVEL_ORDER.filter((lvl) => found.has(lvl));
}

function extractLevels(fields, introWikitext) {
  const levelSources = [];
  for (const idx of ['', '1', '2', '3', '4']) {
    const label = (fields[`tipo_uso${idx}`] || '').toLowerCase();
    const val = fields[`uso${idx}`] || '';
    if (!val) continue;
    if (!label || /posici[oó]n|tipo|nivel|estructura|ubicaci[oó]n/.test(label)) {
      levelSources.push(stripWikiMarkup(val));
    }
  }
  if (fields.tipo) levelSources.push(stripWikiMarkup(fields.tipo));

  let levels = detectLevelsFromText(levelSources.join(' '));
  if (levels.length === 0 && introWikitext) {
    levels = detectLevelsFromText(stripWikiMarkup(introWikitext.slice(0, 2000)));
  }
  return levels;
}

function extractBoroughs(fields) {
  const raw = fields.localidad || fields.municipio || fields.ubicacion || '';
  if (!raw) return [];
  const clean = stripWikiMarkup(raw, true);
  // Split on commas, newlines, slashes, or " y " / " e "
  const parts = clean
    .split(/[,;\n/]+|\s+(?:y|e)\s+/i)
    .map((p) => p.replace(/[()]/g, '').trim())
    .filter(Boolean);

  const result = [];
  const seen = new Set();
  for (const part of parts) {
    const cleanedPart = part
      .replace(/\s+(?:Ciudad de M[eé]xico|Estado de M[eé]xico|Distrito Federal)\s*$/i, '')
      .replace(/\s+M[eé]xico\s*$/i, '')
      .trim();
    const norm = cleanedPart
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    if (!norm || GENERIC_PLACES.has(norm) || norm === 'ciudad de' || norm === 'estado de') continue;
    if (/^\d+$/.test(norm)) continue;
    const mapped =
      BOROUGH_NORMALIZE[norm] || BOROUGH_NORMALIZE[cleanedPart.toLowerCase()] || cleanedPart;
    if (!seen.has(mapped)) {
      seen.add(mapped);
      result.push(mapped);
    }
  }
  return result;
}

function extractRidershipFromText(raw) {
  if (!raw) return { annualRidership: null, ridershipYear: null };
  const withoutRefs = stripRefsAndComments(raw).replace(/\{\{[^{}]*\}\}/g, '');

  const yearMatch = withoutRefs.match(/\((20\d{2})\)/);
  const ridershipYear = yearMatch ? Number(yearMatch[1]) : null;

  // Remove parenthetical years and extract digit groups (e.g., 19 273 158 or 7,755,607)
  const cleaned = withoutRefs.replace(/\((?:19|20)\d{2}\)/g, ' ');
  const nums = [];
  for (const m of cleaned.matchAll(/\b\d[\d\s,.]{3,14}\d\b/g)) {
    const digits = m[0].replace(/[\s,.]/g, '');
    const val = Number(digits);
    if (Number.isFinite(val) && val >= 50000 && val <= 200_000_000) {
      nums.push(val);
    }
  }
  const annualRidership = nums.length > 0 ? Math.max(...nums) : null;
  return { annualRidership, ridershipYear };
}

function extractRidership(fields) {
  return extractRidershipFromText(fields.pasajeros || fields.afluencia || '');
}

async function fetchFallbackRidershipFromWikiTable(title) {
  const data = await wikiQuery({
    action: 'parse',
    page: title,
    prop: 'wikitext',
  });
  const wt = data?.parse?.wikitext?.['*'] || '';
  const idx = wt.search(/==\s*Afluencia\s*==/i);
  if (idx < 0) return { annualRidership: null, ridershipYear: null };
  const section = wt.slice(idx, idx + 1500);
  const yearMatch = section.match(/'''(20\d{2})'''/);
  const ridershipYear = yearMatch ? Number(yearMatch[1]) : null;
  const numMatch = section.match(/\|\s*align="center"\s*\|\s*([\d,.\s]{5,15})/);
  if (!numMatch) return { annualRidership: null, ridershipYear };
  const val = Number(numMatch[1].replace(/[\s,.]/g, ''));
  return {
    annualRidership: Number.isFinite(val) && val >= 50000 ? val : null,
    ridershipYear,
  };
}

async function fetchWikidataCoords(qids) {
  const result = new Map();
  for (let i = 0; i < qids.length; i += 45) {
    const chunk = qids.slice(i, i + 45);
    const qs = new URLSearchParams({
      action: 'wbgetentities',
      ids: chunk.join('|'),
      props: 'claims',
      format: 'json',
      origin: '*',
    });
    const res = await fetch(`${WIKIDATA_API}?${qs.toString()}`, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    if (!res.ok) continue;
    const data = await res.json();
    for (const [qid, entity] of Object.entries(data?.entities || {})) {
      const coordVal = entity?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
      if (coordVal && typeof coordVal.latitude === 'number' && typeof coordVal.longitude === 'number') {
        result.set(qid, {
          lat: Math.round(coordVal.latitude * 100000) / 100000,
          lon: Math.round(coordVal.longitude * 100000) / 100000,
        });
      }
    }
    await sleep(DELAY_MS);
  }
  return result;
}

function extractConnections(fields) {
  const raw = fields.conexiones || '';
  if (!raw) return [];
  const norm = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const modes = [];
  if (norm.includes('metrobus')) modes.push('Metrobús');
  if (norm.includes('cablebus')) modes.push('Cablebús');
  if (norm.includes('trolebus')) modes.push('Trolebús');
  if (norm.includes('tren ligero')) modes.push('Tren Ligero');
  if (norm.includes('suburbano') || norm.includes('insurgente') || norm.includes('interurbano')) {
    modes.push('Suburbano');
  }
  if (norm.includes('mexibus')) modes.push('Mexibús');
  if (norm.includes('mexicable')) modes.push('Mexicable');
  if (norm.includes('red de transporte de pasajeros') || /\brtp\b/.test(norm)) modes.push('RTP');
  if (norm.includes('cetram') || norm.includes('transferencia modal')) modes.push('CETRAM');
  return modes;
}

function slugify(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function main() {
  console.log('=== INGESTA METRODLE (Wikipedia es.wikipedia.org) ===');
  const titleLinesMap = new Map();

  for (const line of LINE_ORDER) {
    const cat = `Categoría:Estaciones de la línea ${line} del Metro de la Ciudad de México`;
    const members = await fetchCategoryMembers(cat);
    console.log(`Línea ${line.padEnd(2)} -> ${members.length} artículos`);
    for (const title of members) {
      if (!titleLinesMap.has(title)) titleLinesMap.set(title, new Set());
      titleLinesMap.get(title).add(line);
    }
    await sleep(DELAY_MS);
  }

  const uniqueTitles = Array.from(titleLinesMap.keys());
  console.log(`Total de títulos únicos en categorías: ${uniqueTitles.length}`);

  // Fetch pages in batches of 20 (with redirects=1)
  const pagesByTitle = new Map();
  const redirectLines = new Map();

  for (let i = 0; i < uniqueTitles.length; i += 20) {
    const chunk = uniqueTitles.slice(i, i + 20);
    const data = await wikiQuery({
      action: 'query',
      redirects: '1',
      titles: chunk.join('|'),
      prop: 'revisions|coordinates|categories|pageprops',
      rvprop: 'content',
      rvslots: 'main',
      rvsection: '0',
      cllimit: '50',
    });

    const redirMap = new Map();
    for (const r of data?.query?.redirects || []) {
      redirMap.set(r.from, r.to);
    }
    for (const fromTitle of chunk) {
      const finalTitle = redirMap.get(fromTitle) || fromTitle;
      if (!redirectLines.has(finalTitle)) redirectLines.set(finalTitle, new Set());
      for (const l of titleLinesMap.get(fromTitle) || []) {
        redirectLines.get(finalTitle).add(l);
      }
    }

    for (const page of Object.values(data?.query?.pages || {})) {
      if (page.missing !== undefined) continue;
      pagesByTitle.set(page.title, page);
    }

    await sleep(DELAY_MS);
  }

  console.log(`Páginas resueltas: ${pagesByTitle.size}`);

  const stations = [];
  const debugMissing = [];
  const skippedNonStations = [];

  for (const [title, page] of pagesByTitle.entries()) {
    const wikitext = page?.revisions?.[0]?.slots?.main?.['*'] || '';
    const ficha = extractFichaBlock(wikitext);
    if (!ficha) {
      skippedNonStations.push(title);
      continue;
    }

    const fields = parseInfoboxFields(ficha);
    const lines = Array.from(redirectLines.get(title) || []).sort(
      (a, b) => LINE_ORDER.indexOf(a) - LINE_ORDER.indexOf(b)
    );
    const rawName = cleanName(fields.nombre, title);
    const name = NAME_FIXES[rawName] || rawName;
    const year = extractYear(fields, page.categories || []);

    // Skip unbuilt / under-construction future stations (e.g. L12 extension Álvaro Obregón, Valentín Campa)
    if (!year || /en construcci[oó]n/i.test(fields.inaugurada || '')) {
      skippedNonStations.push(`${title} (en construcción)`);
      continue;
    }

    const introAfterFicha = wikitext.slice(wikitext.indexOf(ficha) + ficha.length);
    const levels = extractLevels(fields, introAfterFicha);
    const boroughs = extractBoroughs(fields);
    let { annualRidership, ridershipYear } = extractRidership(fields);
    if (!annualRidership) {
      const fb = await fetchFallbackRidershipFromWikiTable(title);
      annualRidership = fb.annualRidership;
      ridershipYear = fb.ridershipYear;
      await sleep(DELAY_MS);
    }
    const connections = extractConnections(fields);
    const coord = page?.coordinates?.[0]
      ? {
          lat: Math.round(page.coordinates[0].lat * 100000) / 100000,
          lon: Math.round(page.coordinates[0].lon * 100000) / 100000,
        }
      : null;
    const wikidataId = page?.pageprops?.wikibase_item || null;

    const primaryLevel = levels[levels.length - 1] || null;
    const depthRank = primaryLevel ? LEVEL_DEPTH_RANK[primaryLevel] : null;

    const station = {
      id: `metro-${slugify(name)}`,
      name,
      wikiTitle: title,
      wikidataId,
      lines,
      isTransfer: lines.length > 1,
      lineCount: lines.length,
      year,
      levels,
      primaryLevel,
      depthRank,
      boroughs,
      annualRidership,
      ridershipYear,
      ridershipRank: null,
      popularityTier: null,
      connections,
      coords: coord,
    };

    stations.push(station);
  }

  // Deduplicate if two pages resolve to same station id
  const dedupedMap = new Map();
  for (const s of stations) {
    const existing = dedupedMap.get(s.id);
    if (!existing) {
      dedupedMap.set(s.id, s);
    } else {
      const mergedLines = Array.from(new Set([...existing.lines, ...s.lines])).sort(
        (a, b) => LINE_ORDER.indexOf(a) - LINE_ORDER.indexOf(b)
      );
      existing.lines = mergedLines;
      existing.lineCount = mergedLines.length;
      existing.isTransfer = mergedLines.length > 1;
    }
  }

  const finalStations = Array.from(dedupedMap.values());

  // Enrich missing coordinates from Wikidata P625
  const missingQids = finalStations
    .filter((s) => !s.coords && s.wikidataId)
    .map((s) => s.wikidataId);
  if (missingQids.length > 0) {
    console.log(`Consultando coordenadas faltantes en Wikidata (${missingQids.length})...`);
    const wdCoords = await fetchWikidataCoords(missingQids);
    for (const s of finalStations) {
      if (!s.coords && s.wikidataId && wdCoords.has(s.wikidataId)) {
        s.coords = wdCoords.get(s.wikidataId);
      }
    }
  }

  for (const s of finalStations) {
    const missingFields = [];
    if (!s.year) missingFields.push('year');
    if (s.levels.length === 0) missingFields.push('levels');
    if (s.boroughs.length === 0) missingFields.push('boroughs');
    if (!s.annualRidership) missingFields.push('annualRidership');
    if (!s.coords) missingFields.push('coords');
    if (missingFields.length > 0) {
      debugMissing.push({ title: s.wikiTitle, name: s.name, missingFields });
    }
    delete s.wikidataId;
  }

  // Compute ridershipRank & popularityTier
  const ranked = [...finalStations]
    .filter((s) => typeof s.annualRidership === 'number')
    .sort((a, b) => b.annualRidership - a.annualRidership);

  ranked.forEach((s, idx) => {
    s.ridershipRank = idx + 1;
    const pct = (idx + 1) / ranked.length;
    if (pct <= 0.2) s.popularityTier = 'Muy alta';
    else if (pct <= 0.45) s.popularityTier = 'Alta';
    else if (pct <= 0.75) s.popularityTier = 'Media';
    else s.popularityTier = 'Baja';
  });

  // Sort alphabetically in Spanish
  finalStations.sort((a, b) => a.name.localeCompare(b.name, 'es-MX'));

  // Build summary report
  const missingSummary = {
    year: finalStations.filter((s) => !s.year).map((s) => s.name),
    levels: finalStations.filter((s) => s.levels.length === 0).map((s) => s.name),
    boroughs: finalStations.filter((s) => s.boroughs.length === 0).map((s) => s.name),
    annualRidership: finalStations.filter((s) => !s.annualRidership).map((s) => s.name),
    coords: finalStations.filter((s) => !s.coords).map((s) => s.name),
  };

  const levelCounts = {};
  const boroughCounts = {};
  const lineCounts = {};
  for (const s of finalStations) {
    for (const lvl of s.levels) levelCounts[lvl] = (levelCounts[lvl] || 0) + 1;
    for (const b of s.boroughs) boroughCounts[b] = (boroughCounts[b] || 0) + 1;
    for (const l of s.lines) lineCounts[l] = (lineCounts[l] || 0) + 1;
  }

  const catalog = {
    schemaVersion: '1.0.0',
    gameId: 'metrodle',
    systemName: 'Metro de la Ciudad de México',
    source: 'es.wikipedia.org (datos de afluencia STC Metro CDMX)',
    generatedAt: new Date().toISOString(),
    totalStations: finalStations.length,
    lineMeta: LINE_META,
    stations: finalStations,
  };

  const report = {
    generatedAt: catalog.generatedAt,
    totalStations: finalStations.length,
    transfersCount: finalStations.filter((s) => s.isTransfer).length,
    skippedNonStations,
    missingCounts: {
      year: missingSummary.year.length,
      levels: missingSummary.levels.length,
      boroughs: missingSummary.boroughs.length,
      annualRidership: missingSummary.annualRidership.length,
      coords: missingSummary.coords.length,
    },
    missingSummary,
    lineCounts,
    levelCounts,
    boroughCounts: Object.fromEntries(Object.entries(boroughCounts).sort((a, b) => b[1] - a[1])),
    top10Busiest: ranked.slice(0, 10).map((s) => ({
      rank: s.ridershipRank,
      name: s.name,
      lines: s.lines,
      annualRidership: s.annualRidership,
      tier: s.popularityTier,
    })),
    bottom10Quietest: ranked.slice(-10).map((s) => ({
      rank: s.ridershipRank,
      name: s.name,
      lines: s.lines,
      annualRidership: s.annualRidership,
      tier: s.popularityTier,
    })),
  };

  await mkdir(dirname(CATALOG_FILE), { recursive: true });
  await writeFile(CATALOG_FILE, JSON.stringify(catalog, null, 2), 'utf-8');
  await writeFile(REPORT_FILE, JSON.stringify(report, null, 2), 'utf-8');
  await writeFile(DEBUG_MISSING_FILE, JSON.stringify(debugMissing, null, 2), 'utf-8');

  console.log(`\nListo: ${finalStations.length} estaciones guardadas en ${CATALOG_FILE}`);
  console.log('Faltantes:', report.missingCounts);
  console.log('Conteo por línea:', lineCounts);
  console.log('Conteo por nivel:', levelCounts);
}

main().catch((err) => {
  console.error('Error en ingesta Metrodle:', err);
  process.exit(1);
});
