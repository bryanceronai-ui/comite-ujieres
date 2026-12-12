import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Simpatizante, ZonaVizcaya } from '../types';
import {
  formatZoneDisplayName,
  getPersonCategoria,
  normalizeZoneKey,
  resolvePersonZonaId,
} from './zonasVizcaya';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ImportedHermanoDraft {
  tempId: string;
  selected: boolean;
  nombre: string;
  direccion: string;
  piso: string;
  puerta: string;
  telefono: string;
  zona: string;
  nota: string;
  zoneAutoDetected: boolean;
  isDuplicate: boolean;
  duplicateReason?: string;
}

export interface DocumentImportParseResult {
  rows: ImportedHermanoDraft[];
  sourceFormat: 'excel' | 'csv' | 'pdf' | 'docx' | 'text';
  fileName?: string;
  isScannedPdf?: boolean;
  warnings: string[];
}

const STREET_HINT_RE =
  /\b(c\/|cl\.?|calle|av\.?|avda\.?|avenida|plaza|pza\.?|paseo|ps\.?|ronda|traves[ií]a|camino|barrio|bo\.?|pol[ií]gono|urb\.?|urbanizaci[oó]n|carrera|cra\.?|cr\.?|transversal|tv\.?|diagonal|dg\.?|manzana|mz\.?|sector|bloque|edif\.?|edificio|portal|n[uú]mero|n[º°]?\.?\s*\d+|street|st\.?|road|rd\.?|ave\.?|blvd\.?|rua|r\.)\b/i;

const PHONE_EXTRACT_RE = /(?:\+?\d[\d\s().-]{6,16}\d)/;
const FLOOR_DOOR_EXTRACT_RE =
  /\b(\d+[ºª°]?|bajo|entresuelo|[aá]tico)\s*(?:[-·,]?\s*(izq\.?|dcha\.?|centro|[a-f]))?\b/i;

const IGNORED_LINE_RE =
  /^(p[áa]gina\s+\d+|page\s+\d+|censo\s+geogr[áa]fico|directorio\s+geogr[áa]fico|resumen\s+por\s+zonas|listado\s+completo|fecha(\s+de\s+exportaci[oó]n)?:|total:|sin\s+zonas\s+registradas|no\s+hay\s+hermanos|=+$|-+$)/i;

function normalizeTextKey(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function normalizePhoneDigits(tel: string): string {
  return tel.replace(/\D+/g, '');
}

function cleanPhone(raw: string): string {
  return raw.replace(/^(tel[eé]fono|tel\.?|m[oó]vil|cel\.?|whatsapp)\s*:?\s*/i, '').trim();
}

function cleanAddressPrefix(raw: string): string {
  return raw.replace(/^(direcci[oó]n|dir\.?|domicilio|calle)\s*:\s*/i, '').trim();
}

function cleanZonePrefix(raw: string): string {
  return raw
    .replace(/^(zona|sector|barrio|localidad|municipio|ciudad|distrito)\s*:\s*/i, '')
    .trim();
}

function isLikelyPhone(val: string): boolean {
  const digits = normalizePhoneDigits(val);
  return digits.length >= 7 && digits.length <= 15 && !/[a-zA-Z]{3,}/.test(val);
}

function isLikelyHeaderCell(val: string): boolean {
  const k = normalizeTextKey(val);
  return (
    k === '#' ||
    k === 'no' ||
    k === 'n' ||
    k === 'nombre' ||
    k === 'nombre completo' ||
    k === 'apellidos' ||
    k === 'apellido' ||
    k === 'direccion' ||
    k === 'direccion completa' ||
    k.startsWith('direccion (') ||
    k === 'calle' ||
    k === 'piso' ||
    k === 'puerta' ||
    k === 'telefono' ||
    k === 'tel' ||
    k === 'movil' ||
    k === 'celular' ||
    k === 'zona' ||
    k === 'zona / localidad' ||
    k === 'sector' ||
    k === 'barrio' ||
    k === 'municipio' ||
    k === 'ciudad' ||
    k === 'nota' ||
    k === 'notas' ||
    k === 'hermanos' ||
    k === 'porcentaje' ||
    k === 'color' ||
    k === 'name' ||
    k === 'full name' ||
    k === 'address' ||
    k === 'phone' ||
    k === 'zone'
  );
}

function detectZoneInCatalog(text: string, zonas: ZonaVizcaya[]): string {
  const normText = normalizeZoneKey(text);
  if (!normText) return '';

  // Prefer longest match first to avoid partial substring collisions
  const candidates: { key: string; display: string }[] = [];
  zonas.forEach((z) => {
    const zKey = normalizeZoneKey(z.nombre);
    if (zKey.length >= 3) {
      candidates.push({ key: zKey, display: z.nombre });
    }
    z.municipios.forEach((m) => {
      const mKey = normalizeZoneKey(m);
      if (mKey.length >= 3) {
        candidates.push({ key: mKey, display: z.nombre });
      }
    });
  });

  candidates.sort((a, b) => b.key.length - a.key.length);

  for (const cand of candidates) {
    const escaped = cand.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wordRe = new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i');
    if (wordRe.test(normText)) {
      return cand.display;
    }
  }
  return '';
}

function inferZoneFromAddressComma(direccion: string): string {
  const parts = direccion
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return '';
  const tail = parts[parts.length - 1];
  // Ignore floor/door/postal-only fragments
  if (
    tail.length >= 3 &&
    tail.length <= 36 &&
    !/^\d+$/.test(tail) &&
    !/^\d+[ºª°]/.test(tail) &&
    !/^(izq|dcha|centro|bajo|piso|puerta)\b/i.test(tail) &&
    !/\d{3,}/.test(tail)
  ) {
    const withoutCp = tail.replace(/^\d{4,6}\s+/, '').trim();
    if (withoutCp.length >= 3 && !/\d/.test(withoutCp)) {
      return formatZoneDisplayName(withoutCp);
    }
  }
  return '';
}

function finalizeDraftRows(
  rawRows: Array<{
    nombre: string;
    direccion?: string;
    piso?: string;
    puerta?: string;
    telefono?: string;
    zona?: string;
    nota?: string;
  }>,
  existingSimpatizantes: Simpatizante[],
  zonasCatalog: ZonaVizcaya[]
): ImportedHermanoDraft[] {
  const existingHermanos = existingSimpatizantes.filter(
    (s) => getPersonCategoria(s) === 'hermanos'
  );
  const existingByName = new Set(existingHermanos.map((h) => normalizeTextKey(h.nombre)));
  const existingByPhone = new Set(
    existingHermanos
      .map((h) => normalizePhoneDigits(h.telefono || ''))
      .filter((p) => p.length >= 7)
  );

  const seenBatchNames = new Set<string>();
  const drafts: ImportedHermanoDraft[] = [];

  rawRows.forEach((raw, idx) => {
    const nombre = raw.nombre.trim().replace(/\s+/g, ' ');
    if (!nombre || nombre.length < 2 || /^\d+$/.test(nombre) || isLikelyHeaderCell(nombre)) {
      return;
    }

    let direccion = (raw.direccion || '').trim().replace(/\s+/g, ' ');
    const piso = (raw.piso || '').trim();
    const puerta = (raw.puerta || '').trim();
    const telefono = cleanPhone(raw.telefono || '');
    const nota = (raw.nota || '').trim();

    let rawZona = cleanZonePrefix(raw.zona || '');
    let zoneAutoDetected = false;

    if (
      normalizeZoneKey(rawZona) === 'sin zona asignada' ||
      normalizeZoneKey(rawZona) === 'sin especificar' ||
      rawZona === '—' ||
      rawZona === '-'
    ) {
      rawZona = '';
    }

    if (rawZona) {
      const matchedCatalog = detectZoneInCatalog(rawZona, zonasCatalog);
      rawZona = matchedCatalog || formatZoneDisplayName(rawZona);
    } else if (direccion) {
      const matchedInAddress = detectZoneInCatalog(direccion, zonasCatalog);
      if (matchedInAddress) {
        rawZona = matchedInAddress;
        zoneAutoDetected = true;
      } else {
        const fromComma = inferZoneFromAddressComma(direccion);
        if (fromComma) {
          rawZona = fromComma;
          zoneAutoDetected = true;
        }
      }
    }

    // Split embedded " · piso puerta" if exported from this app's PDF/TXT
    let parsedPiso = piso;
    let parsedPuerta = puerta;
    if (!parsedPiso && !parsedPuerta && direccion.includes('·')) {
      const [streetPart, extraPart] = direccion.split('·').map((s) => s.trim());
      if (streetPart) {
        direccion = streetPart;
        const m = extraPart?.match(FLOOR_DOOR_EXTRACT_RE);
        if (m) {
          parsedPiso = m[1] || '';
          parsedPuerta = m[2] || '';
        } else if (extraPart) {
          parsedPiso = extraPart;
        }
      }
    }

    const nameKey = normalizeTextKey(nombre);
    const phoneKey = normalizePhoneDigits(telefono);
    let isDuplicate = false;
    let duplicateReason: string | undefined;

    if (existingByName.has(nameKey)) {
      isDuplicate = true;
      duplicateReason = 'Ya registrado';
    } else if (phoneKey.length >= 7 && existingByPhone.has(phoneKey)) {
      isDuplicate = true;
      duplicateReason = 'Teléfono ya registrado';
    } else if (seenBatchNames.has(nameKey)) {
      isDuplicate = true;
      duplicateReason = 'Repetido en archivo';
    }
    seenBatchNames.add(nameKey);

    drafts.push({
      tempId: `imp_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      selected: !isDuplicate,
      nombre,
      direccion: direccion === '—' ? '' : direccion,
      piso: parsedPiso,
      puerta: parsedPuerta,
      telefono: telefono === '—' ? '' : telefono,
      zona: rawZona,
      nota,
      zoneAutoDetected,
      isDuplicate,
      duplicateReason,
    });
  });

  return drafts;
}

interface ColumnMap {
  nombre?: number;
  apellidos?: number;
  direccion?: number;
  piso?: number;
  puerta?: number;
  telefono?: number;
  zona?: number;
  nota?: number;
}

function detectHeaderColumnMap(rowCells: string[]): ColumnMap | null {
  const map: ColumnMap = {};
  let matches = 0;

  rowCells.forEach((raw, idx) => {
    const k = normalizeTextKey(raw);
    if (!k) return;
    if (
      map.nombre === undefined &&
      (k === 'nombre' ||
        k === 'nombre completo' ||
        k === 'nombres' ||
        k === 'hermano' ||
        k === 'hermana' ||
        k === 'hermano/a' ||
        k === 'miembro' ||
        k === 'persona' ||
        k === 'name' ||
        k === 'full name')
    ) {
      map.nombre = idx;
      matches += 1;
    } else if (
      map.apellidos === undefined &&
      (k === 'apellido' || k === 'apellidos' || k === 'last name' || k === 'surname')
    ) {
      map.apellidos = idx;
      matches += 1;
    } else if (
      map.direccion === undefined &&
      (k === 'direccion' ||
        k === 'direccion completa' ||
        k.startsWith('direccion (') ||
        k === 'calle' ||
        k === 'domicilio' ||
        k === 'address' ||
        k === 'street' ||
        k === 'ubicacion')
    ) {
      map.direccion = idx;
      matches += 1;
    } else if (map.piso === undefined && (k === 'piso' || k === 'planta' || k === 'floor')) {
      map.piso = idx;
      matches += 1;
    } else if (
      map.puerta === undefined &&
      (k === 'puerta' || k === 'depto' || k === 'apto' || k === 'apartamento' || k === 'door')
    ) {
      map.puerta = idx;
      matches += 1;
    } else if (
      map.telefono === undefined &&
      (k === 'telefono' ||
        k === 'tel' ||
        k === 'movil' ||
        k === 'celular' ||
        k === 'whatsapp' ||
        k === 'phone')
    ) {
      map.telefono = idx;
      matches += 1;
    } else if (
      map.zona === undefined &&
      (k === 'zona' ||
        k.startsWith('zona /') ||
        k === 'sector' ||
        k === 'barrio' ||
        k === 'localidad' ||
        k === 'municipio' ||
        k === 'ciudad' ||
        k === 'distrito' ||
        k === 'zone' ||
        k === 'city' ||
        k === 'district')
    ) {
      map.zona = idx;
      matches += 1;
    } else if (
      map.nota === undefined &&
      (k === 'nota' || k === 'notas' || k === 'observacion' || k === 'observaciones' || k === 'notes')
    ) {
      map.nota = idx;
      matches += 1;
    }
  });

  if (matches >= 2 || (map.nombre !== undefined && matches >= 1)) {
    return map;
  }
  return null;
}

function parseTableMatrix(
  matrix: string[][],
  zonasCatalog: ZonaVizcaya[]
): Array<{
  nombre: string;
  direccion?: string;
  piso?: string;
  puerta?: string;
  telefono?: string;
  zona?: string;
  nota?: string;
}> {
  const cleanMatrix = matrix
    .map((row) => row.map((cell) => String(cell ?? '').trim()))
    .filter((row) => row.some((c) => c.length > 0));

  if (cleanMatrix.length === 0) return [];

  // Look for header row within first 12 rows
  let headerRowIdx = -1;
  let colMap: ColumnMap | null = null;
  for (let i = 0; i < Math.min(cleanMatrix.length, 12); i += 1) {
    const candidate = detectHeaderColumnMap(cleanMatrix[i]);
    if (candidate) {
      headerRowIdx = i;
      colMap = candidate;
      break;
    }
  }

  const out: Array<{
    nombre: string;
    direccion?: string;
    piso?: string;
    puerta?: string;
    telefono?: string;
    zona?: string;
    nota?: string;
  }> = [];

  if (colMap && headerRowIdx >= 0) {
    for (let i = headerRowIdx + 1; i < cleanMatrix.length; i += 1) {
      const row = cleanMatrix[i];
      if (row.every((c) => !c || isLikelyHeaderCell(c))) continue;
      // If it's a PDF summary table row (e.g. ['', 'Barakaldo', '12', '45%']), skip
      const joined = row.join(' ');
      if (IGNORED_LINE_RE.test(joined)) continue;

      const firstName = colMap.nombre !== undefined ? row[colMap.nombre] || '' : '';
      const lastName = colMap.apellidos !== undefined ? row[colMap.apellidos] || '' : '';
      const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
      if (!fullName) continue;

      out.push({
        nombre: fullName,
        direccion: colMap.direccion !== undefined ? row[colMap.direccion] || '' : '',
        piso: colMap.piso !== undefined ? row[colMap.piso] || '' : '',
        puerta: colMap.puerta !== undefined ? row[colMap.puerta] || '' : '',
        telefono: colMap.telefono !== undefined ? row[colMap.telefono] || '' : '',
        zona: colMap.zona !== undefined ? row[colMap.zona] || '' : '',
        nota: colMap.nota !== undefined ? row[colMap.nota] || '' : '',
      });
    }
    return out;
  }

  // Headerless matrix fallback: classify columns heuristically row by row
  for (const row of cleanMatrix) {
    const nonEmpty = row.filter((c) => c.length > 0 && !/^\d{1,3}\.?$/.test(c));
    if (nonEmpty.length === 0) continue;
    // Skip summary rows like ["Barakaldo", "10", "50%"]
    if (nonEmpty.some((c) => /^\d{1,3}%$/.test(c))) continue;

    const assigned = classifyUnlabeledCells(nonEmpty, zonasCatalog);
    if (assigned) {
      out.push(assigned);
    }
  }

  return out;
}

function classifyUnlabeledCells(
  cells: string[],
  zonasCatalog: ZonaVizcaya[]
): {
  nombre: string;
  direccion?: string;
  telefono?: string;
  zona?: string;
} | null {
  let nombre = '';
  let direccion = '';
  let telefono = '';
  let zona = '';

  const remaining: string[] = [];

  for (const raw of cells) {
    const cell = raw.trim();
    if (!cell || cell === '—' || cell === '-') continue;

    if (/^(dir|direcci[oó]n|calle)\s*:/i.test(cell)) {
      direccion = cleanAddressPrefix(cell);
      continue;
    }
    if (/^(tel|tel[eé]fono|m[oó]vil|cel)\s*:/i.test(cell)) {
      telefono = cleanPhone(cell);
      continue;
    }
    if (/^(zona|sector|barrio|localidad|municipio)\s*:/i.test(cell)) {
      zona = cleanZonePrefix(cell);
      continue;
    }
    if (!telefono && isLikelyPhone(cell)) {
      telefono = cleanPhone(cell);
      continue;
    }
    remaining.push(cell);
  }

  // Check if any remaining cell matches a known zone or looks like an address
  const leftovers: string[] = [];
  for (const item of remaining) {
    const catMatch = detectZoneInCatalog(item, zonasCatalog);
    if (
      !zona &&
      catMatch &&
      normalizeZoneKey(item) === normalizeZoneKey(catMatch) &&
      !STREET_HINT_RE.test(item)
    ) {
      zona = catMatch;
      continue;
    }
    if (!direccion && (STREET_HINT_RE.test(item) || /\d+/.test(item))) {
      direccion = item;
      continue;
    }
    leftovers.push(item);
  }

  if (leftovers.length > 0) {
    nombre = leftovers[0].replace(/^\d+\.\s*/, '').trim();
    if (!direccion && leftovers.length > 1) {
      direccion = leftovers[1];
    }
    if (!zona && leftovers.length > 2) {
      zona = leftovers[2];
    }
  }

  if (!nombre) return null;
  return { nombre, direccion, telefono, zona };
}

function parseFreeformLines(
  linesWithCols: string[][],
  zonasCatalog: ZonaVizcaya[]
): Array<{
  nombre: string;
  direccion?: string;
  piso?: string;
  puerta?: string;
  telefono?: string;
  zona?: string;
  nota?: string;
}> {
  // Check first if there's an embedded table (e.g. PDF generated by app or Excel-to-PDF)
  const multiColLines = linesWithCols.filter((cols) => cols.length >= 3);
  if (multiColLines.length >= 2) {
    // Try parsing multi-column rows cleanly (looking for header row inside the lines)
    for (let i = 0; i < linesWithCols.length; i += 1) {
      if (detectHeaderColumnMap(linesWithCols[i])) {
        const tableRows = parseTableMatrix(linesWithCols.slice(i), zonasCatalog);
        if (tableRows.length > 0) return tableRows;
      }
    }
  }

  const results: Array<{
    nombre: string;
    direccion?: string;
    telefono?: string;
    zona?: string;
  }> = [];

  let activeSectionZone = '';

  for (const cols of linesWithCols) {
    const joined = cols.join(' ').trim();
    if (!joined || IGNORED_LINE_RE.test(joined)) continue;
    if (cols.some((c) => /^\d{1,3}%$/.test(c.trim()))) continue;

    // Detect section headers like "ZONA: Barakaldo", "== Cruces ==", "Barakaldo:"
    const sectionMatch = joined.match(
      /^(?:={2,}\s*)?(?:zona|sector|barrio|localidad|municipio)?\s*:?\s*([A-Za-zÀ-ÿ0-9\s]{3,36}?)\s*(?:\(\d+\))?(?:\s*={2,}|:)?$/i
    );
    if (
      cols.length === 1 &&
      sectionMatch &&
      (/^(zona|sector|barrio|localidad|municipio)\s*:/i.test(joined) ||
        /^={2,}/.test(joined) ||
        /:$/.test(joined)) &&
      !STREET_HINT_RE.test(joined) &&
      !PHONE_EXTRACT_RE.test(joined)
    ) {
      const zoneCandidate = cleanZonePrefix(sectionMatch[1]).trim();
      if (zoneCandidate.length >= 3 && !isLikelyHeaderCell(zoneCandidate)) {
        activeSectionZone = formatZoneDisplayName(zoneCandidate);
        continue;
      }
    }

    // If multi-column line (PDF columns or tab/pipe/semicolon split)
    if (cols.length >= 2) {
      const cells = cols.filter((c) => c.trim().length > 0 && !/^\d{1,3}\.?$/.test(c.trim()));
      const parsed = classifyUnlabeledCells(cells, zonasCatalog);
      if (parsed) {
        if (!parsed.zona && activeSectionZone) parsed.zona = activeSectionZone;
        results.push(parsed);
        continue;
      }
    }

    // Single line: check delimiters | ; \t or " - " / " — "
    const delimited = joined
      .split(/\s*(?:\||;|\t|\s+—\s+|\s+-\s+)\s*/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (delimited.length >= 2) {
      const parsed = classifyUnlabeledCells(delimited, zonasCatalog);
      if (parsed) {
        if (!parsed.zona && activeSectionZone) parsed.zona = activeSectionZone;
        results.push(parsed);
        continue;
      }
    }

    // Comma-separated single line: "Nombre, Calle 12, 600123123, Barakaldo"
    const commaParts = joined
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (commaParts.length >= 2) {
      const firstIsName =
        !STREET_HINT_RE.test(commaParts[0]) &&
        !isLikelyPhone(commaParts[0]) &&
        !/\d/.test(commaParts[0]);
      if (firstIsName) {
        const nombre = commaParts[0].replace(/^\d+\.\s*/, '').trim();
        let telefono = '';
        let zona = '';
        const addrParts: string[] = [];

        for (let idx = 1; idx < commaParts.length; idx += 1) {
          const part = commaParts[idx];
          if (!telefono && isLikelyPhone(part)) {
            telefono = cleanPhone(part);
          } else if (
            idx === commaParts.length - 1 &&
            !STREET_HINT_RE.test(part) &&
            !/\d/.test(part) &&
            part.length >= 3 &&
            part.length <= 32
          ) {
            zona = cleanZonePrefix(part);
          } else {
            addrParts.push(cleanAddressPrefix(part));
          }
        }
        results.push({
          nombre,
          direccion: addrParts.join(', '),
          telefono,
          zona: zona || activeSectionZone,
        });
        continue;
      }
    }

    // Plain single line with embedded phone or address
    const phoneMatch = joined.match(PHONE_EXTRACT_RE);
    let working = joined.replace(/^\d+\.\s*/, '').trim();
    let telefono = '';
    if (phoneMatch) {
      telefono = phoneMatch[0].trim();
      working = working.replace(phoneMatch[0], ' ').replace(/\s+/g, ' ').trim();
    }

    const streetIdx = working.search(STREET_HINT_RE);
    if (streetIdx > 2) {
      const nombre = working.slice(0, streetIdx).replace(/[-,:;·]+$/, '').trim();
      const direccion = working.slice(streetIdx).trim();
      if (nombre.length >= 2) {
        results.push({
          nombre,
          direccion,
          telefono,
          zona: activeSectionZone,
        });
      }
    } else if (working.length >= 3 && !isLikelyHeaderCell(working) && !/^\d+$/.test(working)) {
      // Name only or name + street with number
      const numMatch = working.match(/^([A-Za-zÀ-ÿ\s.]{3,35}?)\s+(\d+.*)$/);
      if (numMatch && numMatch[1].split(' ').length >= 2) {
        results.push({
          nombre: numMatch[1].trim(),
          direccion: numMatch[2].trim(),
          telefono,
          zona: activeSectionZone,
        });
      }
    }
  }

  return results;
}

async function parsePdfFile(
  file: File,
  zonasCatalog: ZonaVizcaya[]
): Promise<{
  rawRows: Array<{
    nombre: string;
    direccion?: string;
    piso?: string;
    puerta?: string;
    telefono?: string;
    zona?: string;
    nota?: string;
  }>;
  isScannedPdf: boolean;
}> {
  const buffer = await file.arrayBuffer();
  const pdf = await getDocument({ data: new Uint8Array(buffer) }).promise;

  const allLines: string[][] = [];
  let totalTextItems = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    interface TextChunk {
      str: string;
      x: number;
      y: number;
      w: number;
    }

    const chunks: TextChunk[] = [];
    for (const item of content.items) {
      if (!('str' in item)) continue;
      const txt = item.str.replace(/\s+/g, ' ').trim();
      if (!txt) continue;
      totalTextItems += 1;
      const transform = item.transform as number[];
      chunks.push({
        str: txt,
        x: transform[4] ?? 0,
        y: transform[5] ?? 0,
        w: item.width ?? 0,
      });
    }

    // Sort top-to-bottom (higher Y first in PDF space), then left-to-right
    chunks.sort((a, b) => {
      if (Math.abs(b.y - a.y) > 3.5) return b.y - a.y;
      return a.x - b.x;
    });

    const groupedRows: TextChunk[][] = [];
    for (const chunk of chunks) {
      const lastRow = groupedRows[groupedRows.length - 1];
      if (lastRow && Math.abs(lastRow[0].y - chunk.y) <= 3.5) {
        lastRow.push(chunk);
      } else {
        groupedRows.push([chunk]);
      }
    }

    for (const row of groupedRows) {
      row.sort((a, b) => a.x - b.x);
      const cols: string[] = [];
      let currentCol = row[0].str;
      let prevEnd = row[0].x + row[0].w;

      for (let i = 1; i < row.length; i += 1) {
        const ch = row[i];
        const gap = ch.x - prevEnd;
        if (gap > 11) {
          cols.push(currentCol.trim());
          currentCol = ch.str;
        } else {
          currentCol += ` ${ch.str}`;
        }
        prevEnd = Math.max(prevEnd, ch.x + ch.w);
      }
      if (currentCol.trim()) cols.push(currentCol.trim());
      if (cols.length > 0) allLines.push(cols);
    }
  }

  const isScannedPdf = totalTextItems < 4;
  if (isScannedPdf) {
    return { rawRows: [], isScannedPdf: true };
  }

  // First try structured table detection across all extracted PDF lines
  for (let i = 0; i < allLines.length; i += 1) {
    if (allLines[i].length >= 2 && detectHeaderColumnMap(allLines[i])) {
      const tableRows = parseTableMatrix(allLines.slice(i), zonasCatalog);
      if (tableRows.length > 0) {
        return { rawRows: tableRows, isScannedPdf: false };
      }
    }
  }

  return {
    rawRows: parseFreeformLines(allLines, zonasCatalog),
    isScannedPdf: false,
  };
}

async function parseDocxFile(
  file: File,
  zonasCatalog: ZonaVizcaya[]
): Promise<
  Array<{
    nombre: string;
    direccion?: string;
    piso?: string;
    puerta?: string;
    telefono?: string;
    zona?: string;
    nota?: string;
  }>
> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const docFile = zip.file('word/document.xml');
  if (!docFile) return [];
  const xmlText = await docFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');

  const extracted: Array<{
    nombre: string;
    direccion?: string;
    piso?: string;
    puerta?: string;
    telefono?: string;
    zona?: string;
    nota?: string;
  }> = [];

  // 1. Parse tables first if present
  const tables = Array.from(xmlDoc.getElementsByTagName('w:tbl'));
  for (const tbl of tables) {
    const matrix: string[][] = [];
    const rows = Array.from(tbl.getElementsByTagName('w:tr'));
    for (const tr of rows) {
      const cells = Array.from(tr.getElementsByTagName('w:tc')).map((tc) => {
        const texts = Array.from(tc.getElementsByTagName('w:t')).map((t) => t.textContent || '');
        return texts.join('').trim();
      });
      if (cells.some(Boolean)) matrix.push(cells);
    }
    extracted.push(...parseTableMatrix(matrix, zonasCatalog));
  }

  if (extracted.length > 0) return extracted;

  // 2. Otherwise parse paragraphs
  const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'))
    .map((p) =>
      Array.from(p.getElementsByTagName('w:t'))
        .map((t) => t.textContent || '')
        .join('')
        .trim()
    )
    .filter(Boolean)
    .map((line) => line.split(/\t+/).map((s) => s.trim()).filter(Boolean));

  return parseFreeformLines(paragraphs, zonasCatalog);
}

export async function parseDocumentForUbicacion(
  file: File,
  existingSimpatizantes: Simpatizante[],
  zonasCatalog: ZonaVizcaya[]
): Promise<DocumentImportParseResult> {
  const lower = file.name.toLowerCase();
  const warnings: string[] = [];

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.ods') || lower.endsWith('.csv')) {
    const buffer = await file.arrayBuffer();
    let workbook: XLSX.WorkBook;
    if (lower.endsWith('.csv')) {
      const bytes = new Uint8Array(buffer);
      let csvText: string;
      try {
        csvText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch {
        csvText = new TextDecoder('windows-1252').decode(bytes);
      }
      // Strip UTF-8 BOM if present
      csvText = csvText.replace(/^\uFEFF/, '');
      workbook = XLSX.read(csvText, { type: 'string' });
    } else {
      workbook = XLSX.read(buffer, { type: 'array' });
    }
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return {
        rows: [],
        sourceFormat: lower.endsWith('.csv') ? 'csv' : 'excel',
        fileName: file.name,
        warnings: ['El archivo está vacío o no contiene hojas legibles.'],
      };
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
    });
    const strMatrix = rawMatrix.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '')) : []));
    const rawRows = parseTableMatrix(strMatrix, zonasCatalog);
    const drafts = finalizeDraftRows(rawRows, existingSimpatizantes, zonasCatalog);

    if (drafts.length === 0) {
      warnings.push('No se detectaron filas con nombres válidos en la hoja.');
    }

    return {
      rows: drafts,
      sourceFormat: lower.endsWith('.csv') ? 'csv' : 'excel',
      fileName: file.name,
      warnings,
    };
  }

  if (lower.endsWith('.pdf')) {
    const { rawRows, isScannedPdf } = await parsePdfFile(file, zonasCatalog);
    if (isScannedPdf) {
      return {
        rows: [],
        sourceFormat: 'pdf',
        fileName: file.name,
        isScannedPdf: true,
        warnings: [
          'Este PDF parece ser una imagen escaneada sin texto seleccionable. Convierte o exporta la lista a PDF con texto o Excel/CSV para importarla automáticamente.',
        ],
      };
    }
    const drafts = finalizeDraftRows(rawRows, existingSimpatizantes, zonasCatalog);
    if (drafts.length === 0) {
      warnings.push('No se reconocieron registros en el PDF. Prueba copiar el texto y pegarlo en la pestaña "Pegar texto".');
    }
    return {
      rows: drafts,
      sourceFormat: 'pdf',
      fileName: file.name,
      warnings,
    };
  }

  if (lower.endsWith('.docx')) {
    const rawRows = await parseDocxFile(file, zonasCatalog);
    const drafts = finalizeDraftRows(rawRows, existingSimpatizantes, zonasCatalog);
    if (drafts.length === 0) {
      warnings.push('No se reconocieron registros en el documento Word.');
    }
    return {
      rows: drafts,
      sourceFormat: 'docx',
      fileName: file.name,
      warnings,
    };
  }

  // Fallback: plain text / TSV / CSV
  const textContent = await file.text();
  const textRes = parsePastedTextForUbicacion(textContent, existingSimpatizantes, zonasCatalog);
  return {
    ...textRes,
    fileName: file.name,
  };
}

export function parsePastedTextForUbicacion(
  rawText: string,
  existingSimpatizantes: Simpatizante[],
  zonasCatalog: ZonaVizcaya[]
): DocumentImportParseResult {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    return {
      rows: [],
      sourceFormat: 'text',
      warnings: ['Pega al menos una línea con nombre y dirección.'],
    };
  }

  // Detect tab-separated or semicolon-separated pasted spreadsheet
  const tabMatrix = rawLines.map((line) => line.split('\t').map((c) => c.trim()));
  const hasTabs = tabMatrix.some((r) => r.length >= 2);
  if (hasTabs) {
    const tableRows = parseTableMatrix(tabMatrix, zonasCatalog);
    const drafts = finalizeDraftRows(tableRows, existingSimpatizantes, zonasCatalog);
    if (drafts.length > 0) {
      return { rows: drafts, sourceFormat: 'text', warnings: [] };
    }
  }

  const linesCols = rawLines.map((line) =>
    line.includes('\t')
      ? line.split('\t').map((s) => s.trim())
      : line.includes('|')
        ? line.split('|').map((s) => s.trim())
        : line.includes(';')
          ? line.split(';').map((s) => s.trim())
          : [line]
  );

  // Try structured header if present
  if (linesCols.length >= 2 && linesCols[0].length >= 2 && detectHeaderColumnMap(linesCols[0])) {
    const tableRows = parseTableMatrix(linesCols, zonasCatalog);
    const drafts = finalizeDraftRows(tableRows, existingSimpatizantes, zonasCatalog);
    if (drafts.length > 0) {
      return { rows: drafts, sourceFormat: 'text', warnings: [] };
    }
  }

  const parsed = parseFreeformLines(linesCols, zonasCatalog);
  const drafts = finalizeDraftRows(parsed, existingSimpatizantes, zonasCatalog);
  const warnings =
    drafts.length === 0
      ? [
          'No pudimos detectar filas válidas. Usa un formato como: "Nombre, Dirección, Teléfono, Zona" o pega columnas desde Excel.',
        ]
      : [];

  return {
    rows: drafts,
    sourceFormat: 'text',
    warnings,
  };
}

export function downloadUbicacionImportTemplate(): string {
  const wb = XLSX.utils.book_new();
  const rows = [
    [
      'Nombre completo',
      'Dirección',
      'Piso',
      'Puerta',
      'Teléfono',
      'Zona / Localidad',
      'Nota',
    ],
    [
      'Carmen Ruiz Mendoza',
      'Calle El Peregrín 3',
      '2º',
      'Izq.',
      '622 904 115',
      'Barakaldo',
      '',
    ],
    [
      'Samuel Paredes Villa',
      'Alameda Urquijo 42',
      '4º',
      'B',
      '611 203 401',
      'Bilbao',
      'Familia completa',
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 24 },
    { wch: 28 },
    { wch: 10 },
    { wch: 10 },
    { wch: 16 },
    { wch: 20 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Hermanos');
  const fileName = 'plantilla-ubicacion-hermanos.xlsx';
  XLSX.writeFile(wb, fileName);
  return fileName;
}

export function previewZoneResolution(
  zonaText: string,
  direccion: string,
  zonasCatalog: ZonaVizcaya[]
): string {
  const clean = zonaText.trim();
  if (clean) return formatZoneDisplayName(clean);
  const resolvedId = resolvePersonZonaId({ municipio: '', direccion }, zonasCatalog);
  if (resolvedId) {
    return zonasCatalog.find((z) => z.id === resolvedId)?.nombre || '';
  }
  return '';
}
