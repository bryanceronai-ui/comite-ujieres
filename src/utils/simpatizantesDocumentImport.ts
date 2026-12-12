import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { SexoPersona, Simpatizante, ZonaVizcaya } from '../types';
import { getTodayMadridISO } from './dates';
import {
  formatZoneDisplayName,
  getPersonCategoria,
  normalizeZoneKey,
} from './zonasVizcaya';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ImportedSimpatizanteDraft {
  tempId: string;
  selected: boolean;
  nombre: string;
  fechaCumpleanos: string; // YYYY-MM-DD or ''
  sexo: SexoPersona | '';
  telefono: string;
  direccion: string;
  piso: string;
  puerta: string;
  zona: string;
  referencia: string;
  nota: string;
  isDuplicate: boolean;
  duplicateReason?: string;
}

export interface SimpatizantesImportParseResult {
  rows: ImportedSimpatizanteDraft[];
  sourceFormat: 'excel' | 'csv' | 'pdf' | 'docx' | 'text';
  fileName?: string;
  isScannedPdf?: boolean;
  warnings: string[];
}

const STREET_HINT_RE =
  /\b(c\/|cl\.?|calle|av\.?|avda\.?|avenida|plaza|pza\.?|paseo|ps\.?|ronda|traves[ií]a|camino|barrio|bo\.?|pol[ií]gono|urb\.?|urbanizaci[oó]n|carrera|cra\.?|cr\.?|transversal|tv\.?|diagonal|dg\.?|manzana|mz\.?|sector|bloque|edif\.?|edificio|portal|n[uú]mero|n[º°]?\.?\s*\d+|street|st\.?|road|rd\.?|ave\.?|blvd\.?|rua|r\.)\b/i;

const PHONE_EXTRACT_RE = /(?:\+?\d[\d\s().-]{6,16}\d)/;
const ISO_DATE_EXTRACT_RE = /\b((?:19|20)\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/;
const DMY_DATE_EXTRACT_RE = /\b(\d{1,2})[-/.](\d{1,2})[-/.]((?:19|20)?\d{2})\b/;

const IGNORED_LINE_RE =
  /^(p[áa]gina\s+\d+|page\s+\d+|directorio|listado|fecha(\s+de\s+exportaci[oó]n)?:|total:|no\s+hay|=+$|-+$)/i;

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
  if (ISO_DATE_EXTRACT_RE.test(val) || DMY_DATE_EXTRACT_RE.test(val)) return false;
  const digits = normalizePhoneDigits(val);
  return digits.length >= 7 && digits.length <= 15 && !/[a-zA-Z]{3,}/.test(val);
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function parseBirthdayValue(raw: string): string {
  const clean = raw
    .replace(/^(cumplea[ñn]os|fecha\s*de\s*nacimiento|nacimiento|f\.?\s*nac\.?)\s*:?\s*/i, '')
    .trim();
  if (!clean || clean === '—' || clean === '-') return '';

  const hoy = getTodayMadridISO();

  // Excel serial date number (e.g. 34567)
  if (/^\d{4,5}(?:\.\d+)?$/.test(clean)) {
    const num = Math.floor(Number(clean));
    if (num >= 1000 && num <= 80000) {
      const utcMs = Date.UTC(1899, 11, 30) + num * 86400000;
      const dt = new Date(utcMs);
      const y = dt.getUTCFullYear();
      const m = dt.getUTCMonth() + 1;
      const d = dt.getUTCDate();
      if (isValidCalendarDate(y, m, d)) {
        const iso = `${y}-${pad2(m)}-${pad2(d)}`;
        return iso <= hoy ? iso : '';
      }
    }
  }

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = clean.match(ISO_DATE_EXTRACT_RE);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidCalendarDate(y, m, d)) {
      const iso = `${y}-${pad2(m)}-${pad2(d)}`;
      return iso <= hoy ? iso : '';
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = clean.match(DMY_DATE_EXTRACT_RE);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    let year = Number(dmyMatch[3]);
    if (year < 100) {
      const currentTwoDigits = Number(hoy.slice(2, 4));
      year += year <= currentTwoDigits ? 2000 : 1900;
    }
    if (isValidCalendarDate(year, month, day)) {
      const iso = `${year}-${pad2(month)}-${pad2(day)}`;
      return iso <= hoy ? iso : '';
    }
  }

  // Month name in Spanish: "15 de marzo de 1998" / "15 mar 1998"
  const monthNames: Record<string, number> = {
    ene: 1, enero: 1,
    feb: 2, febrero: 2,
    mar: 3, marzo: 3,
    abr: 4, abril: 4,
    may: 5, mayo: 5,
    jun: 6, junio: 6,
    jul: 7, julio: 7,
    ago: 8, agosto: 8,
    sep: 9, sept: 9, septiembre: 9, setiembre: 9,
    oct: 10, octubre: 10,
    nov: 11, noviembre: 11,
    dic: 12, diciembre: 12,
  };
  const textDate = normalizeTextKey(clean).match(
    /\b(\d{1,2})\s+(?:de\s+)?([a-z]{3,11})\s+(?:de\s+|del\s+)?((?:19|20)\d{2})\b/
  );
  if (textDate) {
    const day = Number(textDate[1]);
    const m = monthNames[textDate[2]];
    const year = Number(textDate[3]);
    if (m && isValidCalendarDate(year, m, day)) {
      const iso = `${year}-${pad2(m)}-${pad2(day)}`;
      return iso <= hoy ? iso : '';
    }
  }

  return '';
}

export function parseSexValue(raw: string): SexoPersona | '' {
  const k = normalizeTextKey(raw).replace(/^(sexo|genero)\s*:?\s*/i, '');
  if (!k) return '';
  if (
    k === 'f' ||
    k === 'fem' ||
    k === 'femenino' ||
    k === 'femenina' ||
    k === 'mujer' ||
    k === 'dama' ||
    k === 'female' ||
    k === 'woman' ||
    k === 'nina' ||
    k === 'chica'
  ) {
    return 'femenino';
  }
  if (
    k === 'm' ||
    k === 'masc' ||
    k === 'masculino' ||
    k === 'masculina' ||
    k === 'hombre' ||
    k === 'varon' ||
    k === 'caballero' ||
    k === 'male' ||
    k === 'man' ||
    k === 'h' ||
    k === 'v' ||
    k === 'nino' ||
    k === 'chico'
  ) {
    return 'masculino';
  }
  return '';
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
    k === 'cumpleanos' ||
    k === 'fecha de cumpleanos' ||
    k === 'fecha de nacimiento' ||
    k === 'nacimiento' ||
    k === 'edad' ||
    k === 'sexo' ||
    k === 'genero' ||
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
    k === 'localidad' ||
    k === 'municipio' ||
    k === 'referencia' ||
    k === 'nota' ||
    k === 'notas' ||
    k === 'comite' ||
    k === 'visitas' ||
    k === 'name' ||
    k === 'full name' ||
    k === 'birthday' ||
    k === 'sex' ||
    k === 'gender' ||
    k === 'address' ||
    k === 'phone' ||
    k === 'zone'
  );
}

function detectZoneInCatalog(text: string, zonas: ZonaVizcaya[]): string {
  const normText = normalizeZoneKey(text);
  if (!normText) return '';
  const candidates: { key: string; display: string }[] = [];
  zonas.forEach((z) => {
    const zKey = normalizeZoneKey(z.nombre);
    if (zKey.length >= 3) candidates.push({ key: zKey, display: z.nombre });
    z.municipios.forEach((m) => {
      const mKey = normalizeZoneKey(m);
      if (mKey.length >= 3) candidates.push({ key: mKey, display: z.nombre });
    });
  });
  candidates.sort((a, b) => b.key.length - a.key.length);
  for (const cand of candidates) {
    const escaped = cand.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wordRe = new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i');
    if (wordRe.test(normText)) return cand.display;
  }
  return '';
}

interface RawSimpatizanteRow {
  nombre: string;
  fechaCumpleanos?: string;
  sexo?: string;
  telefono?: string;
  direccion?: string;
  piso?: string;
  puerta?: string;
  zona?: string;
  referencia?: string;
  nota?: string;
}

interface ColumnMap {
  nombre?: number;
  apellidos?: number;
  fechaCumpleanos?: number;
  sexo?: number;
  telefono?: number;
  direccion?: number;
  piso?: number;
  puerta?: number;
  zona?: number;
  referencia?: number;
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
        k === 'amigo' ||
        k === 'amiga' ||
        k === 'simpatizante' ||
        k === 'visitante' ||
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
      map.fechaCumpleanos === undefined &&
      (k === 'cumpleanos' ||
        k === 'fecha de cumpleanos' ||
        k === 'fecha cumpleanos' ||
        k === 'fecha de nacimiento' ||
        k === 'fecha nacimiento' ||
        k === 'nacimiento' ||
        k === 'f. nacimiento' ||
        k === 'birthday' ||
        k === 'birthdate' ||
        k === 'dob')
    ) {
      map.fechaCumpleanos = idx;
      matches += 1;
    } else if (
      map.sexo === undefined &&
      (k === 'sexo' || k === 'genero' || k === 'sex' || k === 'gender')
    ) {
      map.sexo = idx;
      matches += 1;
    } else if (
      map.telefono === undefined &&
      (k === 'telefono' ||
        k === 'tel' ||
        k === 'movil' ||
        k === 'celular' ||
        k === 'whatsapp' ||
        k === 'contacto' ||
        k === 'phone')
    ) {
      map.telefono = idx;
      matches += 1;
    } else if (
      map.direccion === undefined &&
      (k === 'direccion' ||
        k === 'direccion completa' ||
        k.startsWith('direccion (') ||
        k === 'calle' ||
        k === 'domicilio' ||
        k === 'address' ||
        k === 'street')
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
      map.zona === undefined &&
      (k === 'zona' ||
        k.startsWith('zona /') ||
        k === 'sector' ||
        k === 'barrio' ||
        k === 'localidad' ||
        k === 'municipio' ||
        k === 'ciudad' ||
        k === 'zone' ||
        k === 'city')
    ) {
      map.zona = idx;
      matches += 1;
    } else if (
      map.referencia === undefined &&
      (k === 'referencia' || k === 'ref' || k === 'reference')
    ) {
      map.referencia = idx;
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

function classifyUnlabeledCells(
  cells: string[],
  zonasCatalog: ZonaVizcaya[]
): RawSimpatizanteRow | null {
  let nombre = '';
  let fechaCumpleanos = '';
  let sexo = '';
  let telefono = '';
  let direccion = '';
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
    if (!sexo) {
      const parsedSex = parseSexValue(cell);
      if (parsedSex) {
        sexo = parsedSex;
        continue;
      }
    }
    if (!fechaCumpleanos) {
      const parsedDate = parseBirthdayValue(cell);
      if (parsedDate) {
        fechaCumpleanos = parsedDate;
        continue;
      }
    }
    if (!telefono && isLikelyPhone(cell)) {
      telefono = cleanPhone(cell);
      continue;
    }
    remaining.push(cell);
  }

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
  return { nombre, fechaCumpleanos, sexo, telefono, direccion, zona };
}

function parseTableMatrix(
  matrix: string[][],
  zonasCatalog: ZonaVizcaya[]
): RawSimpatizanteRow[] {
  const cleanMatrix = matrix
    .map((row) => row.map((cell) => String(cell ?? '').trim()))
    .filter((row) => row.some((c) => c.length > 0));

  if (cleanMatrix.length === 0) return [];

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

  const out: RawSimpatizanteRow[] = [];

  if (colMap && headerRowIdx >= 0) {
    for (let i = headerRowIdx + 1; i < cleanMatrix.length; i += 1) {
      const row = cleanMatrix[i];
      if (row.every((c) => !c || isLikelyHeaderCell(c))) continue;
      if (IGNORED_LINE_RE.test(row.join(' '))) continue;

      const firstName = colMap.nombre !== undefined ? row[colMap.nombre] || '' : '';
      const lastName = colMap.apellidos !== undefined ? row[colMap.apellidos] || '' : '';
      const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
      if (!fullName) continue;

      out.push({
        nombre: fullName,
        fechaCumpleanos: colMap.fechaCumpleanos !== undefined ? row[colMap.fechaCumpleanos] || '' : '',
        sexo: colMap.sexo !== undefined ? row[colMap.sexo] || '' : '',
        telefono: colMap.telefono !== undefined ? row[colMap.telefono] || '' : '',
        direccion: colMap.direccion !== undefined ? row[colMap.direccion] || '' : '',
        piso: colMap.piso !== undefined ? row[colMap.piso] || '' : '',
        puerta: colMap.puerta !== undefined ? row[colMap.puerta] || '' : '',
        zona: colMap.zona !== undefined ? row[colMap.zona] || '' : '',
        referencia: colMap.referencia !== undefined ? row[colMap.referencia] || '' : '',
        nota: colMap.nota !== undefined ? row[colMap.nota] || '' : '',
      });
    }
    return out;
  }

  for (const row of cleanMatrix) {
    const nonEmpty = row.filter((c) => c.length > 0 && !/^\d{1,3}\.?$/.test(c));
    if (nonEmpty.length === 0) continue;
    const assigned = classifyUnlabeledCells(nonEmpty, zonasCatalog);
    if (assigned) out.push(assigned);
  }
  return out;
}

function parseFreeformLines(
  linesWithCols: string[][],
  zonasCatalog: ZonaVizcaya[]
): RawSimpatizanteRow[] {
  const multiColLines = linesWithCols.filter((cols) => cols.length >= 3);
  if (multiColLines.length >= 2) {
    for (let i = 0; i < linesWithCols.length; i += 1) {
      if (detectHeaderColumnMap(linesWithCols[i])) {
        const tableRows = parseTableMatrix(linesWithCols.slice(i), zonasCatalog);
        if (tableRows.length > 0) return tableRows;
      }
    }
  }

  const results: RawSimpatizanteRow[] = [];

  for (const cols of linesWithCols) {
    const joined = cols.join(' ').trim();
    if (!joined || IGNORED_LINE_RE.test(joined)) continue;

    if (cols.length >= 2) {
      const cells = cols.filter((c) => c.trim().length > 0 && !/^\d{1,3}\.?$/.test(c.trim()));
      const parsed = classifyUnlabeledCells(cells, zonasCatalog);
      if (parsed) {
        results.push(parsed);
        continue;
      }
    }

    const delimited = joined
      .split(/\s*(?:\||;|\t|\s+—\s+|\s+-\s+)\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (delimited.length >= 2) {
      const parsed = classifyUnlabeledCells(delimited, zonasCatalog);
      if (parsed) {
        results.push(parsed);
        continue;
      }
    }

    const commaParts = joined
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (commaParts.length >= 2) {
      const parsed = classifyUnlabeledCells(commaParts, zonasCatalog);
      if (parsed) {
        results.push(parsed);
        continue;
      }
    }

    // Single freeform line: extract birthday, phone, sex token, street, name
    let working = joined.replace(/^\d+\.\s*/, '').trim();
    let fechaCumpleanos = '';
    const isoDate = working.match(ISO_DATE_EXTRACT_RE);
    const dmyDate = working.match(DMY_DATE_EXTRACT_RE);
    if (isoDate) {
      fechaCumpleanos = parseBirthdayValue(isoDate[0]);
      if (fechaCumpleanos) {
        working = working.replace(isoDate[0], ' ').replace(/\s+/g, ' ').trim();
      }
    } else if (dmyDate) {
      fechaCumpleanos = parseBirthdayValue(dmyDate[0]);
      if (fechaCumpleanos) {
        working = working.replace(dmyDate[0], ' ').replace(/\s+/g, ' ').trim();
      }
    }

    let telefono = '';
    const phoneMatch = working.match(PHONE_EXTRACT_RE);
    if (phoneMatch) {
      telefono = phoneMatch[0].trim();
      working = working.replace(phoneMatch[0], ' ').replace(/\s+/g, ' ').trim();
    }

    let sexo = '';
    const sexTokenMatch = working.match(
      /\b(femenino|femenina|masculino|masculina|mujer|hombre|female|male|[fm])\b/i
    );
    if (sexTokenMatch) {
      const parsedSex = parseSexValue(sexTokenMatch[1]);
      if (parsedSex) {
        sexo = parsedSex;
        working = working.replace(sexTokenMatch[0], ' ').replace(/\s+/g, ' ').trim();
      }
    }

    const streetIdx = working.search(STREET_HINT_RE);
    if (streetIdx > 2) {
      const nombre = working.slice(0, streetIdx).replace(/[-,:;·]+$/, '').trim();
      const direccion = working.slice(streetIdx).trim();
      if (nombre.length >= 2) {
        results.push({ nombre, fechaCumpleanos, sexo, telefono, direccion });
      }
    } else if (
      working.length >= 3 &&
      !isLikelyHeaderCell(working) &&
      !/^\d+$/.test(working)
    ) {
      const cleanedName = working.replace(/[-,:;·]+$/, '').trim();
      if (cleanedName.length >= 2) {
        results.push({ nombre: cleanedName, fechaCumpleanos, sexo, telefono });
      }
    }
  }

  return results;
}

function finalizeDraftRows(
  rawRows: RawSimpatizanteRow[],
  existingSimpatizantes: Simpatizante[],
  zonasCatalog: ZonaVizcaya[]
): ImportedSimpatizanteDraft[] {
  const existingAmigos = existingSimpatizantes.filter(
    (s) => getPersonCategoria(s) !== 'hermanos'
  );
  const existingByName = new Set(existingAmigos.map((a) => normalizeTextKey(a.nombre)));
  const existingByPhone = new Set(
    existingAmigos
      .map((a) => normalizePhoneDigits(a.telefono || ''))
      .filter((p) => p.length >= 7)
  );

  const seenBatchNames = new Set<string>();
  const drafts: ImportedSimpatizanteDraft[] = [];

  rawRows.forEach((raw, idx) => {
    const nombre = raw.nombre.trim().replace(/\s+/g, ' ');
    if (!nombre || nombre.length < 2 || /^\d+$/.test(nombre) || isLikelyHeaderCell(nombre)) {
      return;
    }

    const fechaCumpleanos = parseBirthdayValue(raw.fechaCumpleanos || '');
    const sexo = parseSexValue(raw.sexo || '');
    const telefono = cleanPhone(raw.telefono || '');
    const direccion = (raw.direccion || '').trim().replace(/\s+/g, ' ');
    const piso = (raw.piso || '').trim();
    const puerta = (raw.puerta || '').trim();
    const referencia = (raw.referencia || '').trim();
    const nota = (raw.nota || '').trim();

    let zona = cleanZonePrefix(raw.zona || '');
    if (
      normalizeZoneKey(zona) === 'sin zona asignada' ||
      normalizeZoneKey(zona) === 'sin especificar' ||
      zona === '—' ||
      zona === '-'
    ) {
      zona = '';
    }
    if (zona) {
      const matched = detectZoneInCatalog(zona, zonasCatalog);
      zona = matched || formatZoneDisplayName(zona);
    } else if (direccion) {
      const matchedInAddr = detectZoneInCatalog(direccion, zonasCatalog);
      if (matchedInAddr) zona = matchedInAddr;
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
      tempId: `simp_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      selected: !isDuplicate,
      nombre,
      fechaCumpleanos,
      sexo,
      telefono: telefono === '—' ? '' : telefono,
      direccion: direccion === '—' ? '' : direccion,
      piso,
      puerta,
      zona,
      referencia,
      nota,
      isDuplicate,
      duplicateReason,
    });
  });

  return drafts;
}

async function parsePdfFile(
  file: File,
  zonasCatalog: ZonaVizcaya[]
): Promise<{ rawRows: RawSimpatizanteRow[]; isScannedPdf: boolean }> {
  const buffer = await file.arrayBuffer();
  const pdf = await getDocument({ data: new Uint8Array(buffer) }).promise;
  const allLines: string[][] = [];
  let totalTextItems = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const chunks: { str: string; x: number; y: number; w: number }[] = [];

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

    chunks.sort((a, b) => {
      if (Math.abs(b.y - a.y) > 3.5) return b.y - a.y;
      return a.x - b.x;
    });

    const groupedRows: typeof chunks[] = [];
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
        if (ch.x - prevEnd > 11) {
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

  if (totalTextItems < 4) {
    return { rawRows: [], isScannedPdf: true };
  }

  for (let i = 0; i < allLines.length; i += 1) {
    if (allLines[i].length >= 2 && detectHeaderColumnMap(allLines[i])) {
      const tableRows = parseTableMatrix(allLines.slice(i), zonasCatalog);
      if (tableRows.length > 0) {
        return { rawRows: tableRows, isScannedPdf: false };
      }
    }
  }

  return { rawRows: parseFreeformLines(allLines, zonasCatalog), isScannedPdf: false };
}

async function parseDocxFile(
  file: File,
  zonasCatalog: ZonaVizcaya[]
): Promise<RawSimpatizanteRow[]> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const docFile = zip.file('word/document.xml');
  if (!docFile) return [];
  const xmlText = await docFile.async('string');
  const xmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
  const extracted: RawSimpatizanteRow[] = [];

  const tables = Array.from(xmlDoc.getElementsByTagName('w:tbl'));
  for (const tbl of tables) {
    const matrix: string[][] = [];
    const rows = Array.from(tbl.getElementsByTagName('w:tr'));
    for (const tr of rows) {
      const cells = Array.from(tr.getElementsByTagName('w:tc')).map((tc) =>
        Array.from(tc.getElementsByTagName('w:t'))
          .map((t) => t.textContent || '')
          .join('')
          .trim()
      );
      if (cells.some(Boolean)) matrix.push(cells);
    }
    extracted.push(...parseTableMatrix(matrix, zonasCatalog));
  }

  if (extracted.length > 0) return extracted;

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

export async function parseDocumentForSimpatizantes(
  file: File,
  existingSimpatizantes: Simpatizante[],
  zonasCatalog: ZonaVizcaya[]
): Promise<SimpatizantesImportParseResult> {
  const lower = file.name.toLowerCase();
  const warnings: string[] = [];

  if (
    lower.endsWith('.xlsx') ||
    lower.endsWith('.xls') ||
    lower.endsWith('.ods') ||
    lower.endsWith('.csv')
  ) {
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
      warnings.push(
        'No se reconocieron registros en el PDF. Prueba copiar el texto y pegarlo en la pestaña "Pegar lista / texto".'
      );
    }
    return { rows: drafts, sourceFormat: 'pdf', fileName: file.name, warnings };
  }

  if (lower.endsWith('.docx')) {
    const rawRows = await parseDocxFile(file, zonasCatalog);
    const drafts = finalizeDraftRows(rawRows, existingSimpatizantes, zonasCatalog);
    if (drafts.length === 0) {
      warnings.push('No se reconocieron registros en el documento Word.');
    }
    return { rows: drafts, sourceFormat: 'docx', fileName: file.name, warnings };
  }

  const textContent = await file.text();
  const textRes = parsePastedTextForSimpatizantes(
    textContent,
    existingSimpatizantes,
    zonasCatalog
  );
  return { ...textRes, fileName: file.name };
}

export function parsePastedTextForSimpatizantes(
  rawText: string,
  existingSimpatizantes: Simpatizante[],
  zonasCatalog: ZonaVizcaya[]
): SimpatizantesImportParseResult {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    return {
      rows: [],
      sourceFormat: 'text',
      warnings: ['Pega al menos una línea con el nombre de cada simpatizante.'],
    };
  }

  const tabMatrix = rawLines.map((line) => line.split('\t').map((c) => c.trim()));
  if (tabMatrix.some((r) => r.length >= 2)) {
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
          'No pudimos detectar filas válidas. Usa un formato como: "Nombre, 14/05/1999, Femenino, 600123123, Barakaldo" o pega columnas desde Excel.',
        ]
      : [];

  return { rows: drafts, sourceFormat: 'text', warnings };
}

export function downloadSimpatizantesImportTemplate(): string {
  const wb = XLSX.utils.book_new();
  const rows = [
    [
      'Nombre completo',
      'Fecha de cumpleaños',
      'Sexo',
      'Teléfono',
      'Dirección',
      'Piso',
      'Puerta',
      'Zona / Localidad',
      'Referencia',
      'Nota',
    ],
    [
      'Lucía Navarro Pérez',
      '18/05/2003',
      'Femenino',
      '633 114 220',
      'Calle Autonomía 18',
      '3º',
      'Izq.',
      'Barakaldo',
      'Frente al metro',
      'Primera visita en domingo',
    ],
    [
      'Mateo Silva Ortega',
      '09/11/1989',
      'Masculino',
      '644 820 315',
      'Av. Libertad 12',
      '1º',
      'B',
      'Bilbao',
      '',
      'Invitado por familia',
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 24 },
    { wch: 20 },
    { wch: 13 },
    { wch: 16 },
    { wch: 24 },
    { wch: 10 },
    { wch: 10 },
    { wch: 18 },
    { wch: 20 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Simpatizantes');
  const fileName = 'plantilla-simpatizantes.xlsx';
  XLSX.writeFile(wb, fileName);
  return fileName;
}
