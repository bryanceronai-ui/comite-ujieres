import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { RegistroAsistencia } from '../types';
import { getTodayMadridISO } from './dates';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ImportedRegistroDraft {
  tempId: string;
  selected: boolean;
  fecha: string; // YYYY-MM-DD or ''
  tipoCulto: string;
  grupos: Record<string, number>;
  total: number;
  nota: string;
  isDuplicate: boolean;
  duplicateReason?: string;
}

export interface RegistrosImportParseResult {
  rows: ImportedRegistroDraft[];
  detectedGroupLabels: string[];
  sourceFormat: 'excel' | 'csv' | 'pdf' | 'docx' | 'text';
  fileName?: string;
  isScannedPdf?: boolean;
  warnings: string[];
}

const ISO_DATE_EXTRACT_RE = /\b((?:19|20)\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/;
const DMY_DATE_EXTRACT_RE = /\b(\d{1,2})[-/.](\d{1,2})[-/.]((?:19|20)?\d{2})\b/;
const IGNORED_LINE_RE =
  /^(p[áa]gina\s+\d+|page\s+\d+|resumen|reporte|promedio|total\s+general|no\s+hay|=+$|-+$)/i;

function normalizeTextKey(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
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

export function parseAttendanceDateValue(raw: string): string {
  const clean = raw
    .replace(/^(fecha|date|d[ií]a)\s*:?\s*/i, '')
    .replace(/^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo),?\s+/i, '')
    .trim();
  if (!clean || clean === '—' || clean === '-') return '';

  // Excel serial date
  if (/^\d{4,5}(?:\.\d+)?$/.test(clean)) {
    const num = Math.floor(Number(clean));
    if (num >= 20000 && num <= 80000) {
      const utcMs = Date.UTC(1899, 11, 30) + num * 86400000;
      const dt = new Date(utcMs);
      const y = dt.getUTCFullYear();
      const m = dt.getUTCMonth() + 1;
      const d = dt.getUTCDate();
      if (isValidCalendarDate(y, m, d)) {
        return `${y}-${pad2(m)}-${pad2(d)}`;
      }
    }
  }

  const isoMatch = clean.match(ISO_DATE_EXTRACT_RE);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidCalendarDate(y, m, d)) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  const dmyMatch = clean.match(DMY_DATE_EXTRACT_RE);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    let year = Number(dmyMatch[3]);
    if (year < 100) {
      year += year <= 50 ? 2000 : 1900;
    }
    if (isValidCalendarDate(year, month, day)) {
      return `${year}-${pad2(month)}-${pad2(day)}`;
    }
  }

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
      return `${year}-${pad2(m)}-${pad2(day)}`;
    }
  }

  return '';
}

function parseNonNegativeInt(raw: string): number | null {
  const clean = raw.trim().replace(/[^\d-]/g, '');
  if (!clean) return null;
  const val = Number(clean);
  if (!Number.isInteger(val) || val < 0) return null;
  return val;
}

function matchCatalogLabel(raw: string, catalog: string[]): string | null {
  const k = normalizeTextKey(raw);
  if (!k) return null;
  const exact = catalog.find((c) => normalizeTextKey(c) === k);
  if (exact) return exact;
  return null;
}

function parseDetailPairs(rawDetail: string, rotulosGrupos: string[]): Record<string, number> {
  const result: Record<string, number> = {};
  const chunks = rawDetail
    .split(/\s*(?:·|,|;|\|)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const chunk of chunks) {
    // Supports "Adultos 45", "Adultos: 45", "45 Adultos"
    const labelFirst = chunk.match(/^([A-Za-zÀ-ÿ0-9\s/.-]{2,32}?)\s*:?\s+(\d+)$/);
    const numFirst = chunk.match(/^(\d+)\s+([A-Za-zÀ-ÿ0-9\s/.-]{2,32})$/);
    let label = '';
    let count = 0;

    if (labelFirst) {
      label = labelFirst[1].trim();
      count = Number(labelFirst[2]);
    } else if (numFirst) {
      count = Number(numFirst[1]);
      label = numFirst[2].trim();
    } else {
      continue;
    }

    if (!Number.isInteger(count) || count < 0 || !label) continue;
    const matched = matchCatalogLabel(label, rotulosGrupos) || label;
    result[matched] = count;
  }

  return result;
}

interface RawRegistroRow {
  fecha: string;
  tipoCulto?: string;
  total?: number | null;
  grupos?: Record<string, number>;
  nota?: string;
}

interface ColumnMap {
  fecha?: number;
  tipoCulto?: number;
  total?: number;
  detalle?: number;
  nota?: number;
  groupCols: Array<{ idx: number; label: string }>;
}

const KNOWN_GROUP_HEADERS = new Set([
  'hermanos',
  'hermanas',
  'caballeros',
  'damas',
  'mujeres',
  'hombres',
  'adultos',
  'jovenes',
  'ninos',
  'niños',
  'escuela dominical',
  'visitas',
  'amigos',
  'simpatizantes',
  'adolescentes',
  'coro',
]);

function detectHeaderColumnMap(
  rowCells: string[],
  rotulosGrupos: string[]
): ColumnMap | null {
  const map: ColumnMap = { groupCols: [] };
  let matches = 0;

  rowCells.forEach((raw, idx) => {
    const k = normalizeTextKey(raw);
    if (!k) return;

    const matchedGrupo = matchCatalogLabel(raw, rotulosGrupos);
    if (matchedGrupo) {
      map.groupCols.push({ idx, label: matchedGrupo });
      matches += 1;
      return;
    }

    if (
      map.fecha === undefined &&
      (k === 'fecha' || k === 'date' || k === 'dia' || k === 'fecha de reunion')
    ) {
      map.fecha = idx;
      matches += 1;
    } else if (
      map.tipoCulto === undefined &&
      (k === 'tipo de culto' ||
        k === 'culto' ||
        k === 'reunion' ||
        k === 'servicio' ||
        k === 'culto y nota' ||
        k === 'service' ||
        k === 'cult type')
    ) {
      map.tipoCulto = idx;
      matches += 1;
    } else if (
      map.total === undefined &&
      (k === 'total' ||
        k === 'asistencia' ||
        k === 'asistentes' ||
        k === 'personas' ||
        k === 'cantidad' ||
        k === 'total asistencia' ||
        k === 'attendance')
    ) {
      map.total = idx;
      matches += 1;
    } else if (
      map.detalle === undefined &&
      (k === 'detalle' ||
        k === 'detalle por grupos' ||
        k === 'grupos' ||
        k === 'desglose' ||
        k === 'detail')
    ) {
      map.detalle = idx;
      matches += 1;
    } else if (
      map.nota === undefined &&
      (k === 'nota' || k === 'notas' || k === 'observacion' || k === 'observaciones' || k === 'notes')
    ) {
      map.nota = idx;
      matches += 1;
    } else if (KNOWN_GROUP_HEADERS.has(k)) {
      map.groupCols.push({ idx, label: raw.trim() });
      matches += 1;
    }
  });

  if (matches >= 2 && (map.fecha !== undefined || map.total !== undefined || map.groupCols.length > 0)) {
    return map;
  }
  return null;
}

function classifyUnlabeledRow(
  cells: string[],
  rotulosGrupos: string[],
  tiposCulto: string[]
): RawRegistroRow | null {
  let fecha = '';
  let total: number | null = null;
  let tipoCulto = '';
  let grupos: Record<string, number> = {};
  const textParts: string[] = [];

  for (const raw of cells) {
    const cell = raw.trim();
    if (!cell || cell === '—' || cell === '-') continue;

    if (!fecha) {
      const parsedDate = parseAttendanceDateValue(cell);
      if (parsedDate) {
        fecha = parsedDate;
        continue;
      }
    }

    const detailParsed = parseDetailPairs(cell, rotulosGrupos);
    if (Object.keys(detailParsed).length >= 2) {
      grupos = { ...grupos, ...detailParsed };
      continue;
    }

    const numVal = parseNonNegativeInt(cell);
    if (numVal !== null && /^\d{1,5}$/.test(cell)) {
      if (total === null) {
        total = numVal;
      }
      continue;
    }

    const matchedCulto = matchCatalogLabel(cell, tiposCulto);
    if (!tipoCulto && matchedCulto) {
      tipoCulto = matchedCulto;
      continue;
    }

    textParts.push(cell);
  }

  if (!tipoCulto && textParts.length > 0) {
    // Check if first remaining text part looks like a service name rather than a long note
    const first = textParts[0];
    if (first.length <= 40 && /\b(culto|reuni[oó]n|escuela|vigilia|ayuno|servicio|dominical|oraci[oó]n|j[oó]venes|damas|caballeros)\b/i.test(first)) {
      tipoCulto = textParts.shift() || '';
    } else if (!tipoCulto && textParts.length >= 2) {
      tipoCulto = textParts.shift() || '';
    }
  }

  const nota = textParts.join(' · ').trim();
  const groupSum = Object.values(grupos).reduce((acc, v) => acc + v, 0);
  const resolvedTotal = Object.keys(grupos).length > 0 ? groupSum : total;

  if (!fecha && resolvedTotal === null) return null;
  if (resolvedTotal === null && !tipoCulto && Object.keys(grupos).length === 0) return null;

  return {
    fecha,
    tipoCulto,
    total: resolvedTotal,
    grupos,
    nota,
  };
}

function parseTableMatrix(
  matrix: string[][],
  rotulosGrupos: string[],
  tiposCulto: string[]
): RawRegistroRow[] {
  const cleanMatrix = matrix
    .map((row) => row.map((cell) => String(cell ?? '').trim()))
    .filter((row) => row.some((c) => c.length > 0));

  if (cleanMatrix.length === 0) return [];

  let headerRowIdx = -1;
  let colMap: ColumnMap | null = null;
  for (let i = 0; i < Math.min(cleanMatrix.length, 12); i += 1) {
    const candidate = detectHeaderColumnMap(cleanMatrix[i], rotulosGrupos);
    if (candidate) {
      headerRowIdx = i;
      colMap = candidate;
      break;
    }
  }

  const out: RawRegistroRow[] = [];

  if (colMap && headerRowIdx >= 0) {
    for (let i = headerRowIdx + 1; i < cleanMatrix.length; i += 1) {
      const row = cleanMatrix[i];
      if (IGNORED_LINE_RE.test(row.join(' '))) continue;

      const fechaRaw = colMap.fecha !== undefined ? row[colMap.fecha] || '' : '';
      const fecha = parseAttendanceDateValue(fechaRaw);

      let tipoCulto = colMap.tipoCulto !== undefined ? (row[colMap.tipoCulto] || '').trim() : '';
      const matchedCatalogCulto = matchCatalogLabel(tipoCulto, tiposCulto);
      if (matchedCatalogCulto) tipoCulto = matchedCatalogCulto;

      const grupos: Record<string, number> = {};
      if (colMap.detalle !== undefined && row[colMap.detalle]) {
        Object.assign(grupos, parseDetailPairs(row[colMap.detalle], rotulosGrupos));
      }
      for (const gc of colMap.groupCols) {
        const val = parseNonNegativeInt(row[gc.idx] || '');
        if (val !== null) {
          grupos[gc.label] = val;
        }
      }

      const rawTotal = colMap.total !== undefined ? parseNonNegativeInt(row[colMap.total] || '') : null;
      const groupSum = Object.values(grupos).reduce((acc, v) => acc + v, 0);
      const total =
        rawTotal !== null
          ? rawTotal
          : Object.keys(grupos).length > 0
            ? groupSum
            : null;

      const nota = colMap.nota !== undefined ? (row[colMap.nota] || '').trim() : '';

      if (!fecha && total === null && Object.keys(grupos).length === 0) continue;
      if (total === null && Object.keys(grupos).length === 0) continue;

      out.push({
        fecha,
        tipoCulto,
        total: Object.keys(grupos).length > 0 && rawTotal === null ? groupSum : total,
        grupos,
        nota,
      });
    }
    return out;
  }

  for (const row of cleanMatrix) {
    const nonEmpty = row.filter((c) => c.length > 0);
    if (nonEmpty.length === 0) continue;
    const parsed = classifyUnlabeledRow(nonEmpty, rotulosGrupos, tiposCulto);
    if (parsed) out.push(parsed);
  }
  return out;
}

function parseFreeformLines(
  linesWithCols: string[][],
  rotulosGrupos: string[],
  tiposCulto: string[]
): RawRegistroRow[] {
  const multiColLines = linesWithCols.filter((cols) => cols.length >= 2);
  if (multiColLines.length >= 2) {
    for (let i = 0; i < linesWithCols.length; i += 1) {
      if (detectHeaderColumnMap(linesWithCols[i], rotulosGrupos)) {
        const tableRows = parseTableMatrix(linesWithCols.slice(i), rotulosGrupos, tiposCulto);
        if (tableRows.length > 0) return tableRows;
      }
    }
  }

  const results: RawRegistroRow[] = [];

  for (const cols of linesWithCols) {
    const joined = cols.join(' ').trim();
    if (!joined || IGNORED_LINE_RE.test(joined)) continue;

    if (cols.length >= 2) {
      const cells = cols.filter((c) => c.trim().length > 0);
      const parsed = classifyUnlabeledRow(cells, rotulosGrupos, tiposCulto);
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
      const parsed = classifyUnlabeledRow(delimited, rotulosGrupos, tiposCulto);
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
      const parsed = classifyUnlabeledRow(commaParts, rotulosGrupos, tiposCulto);
      if (parsed) {
        results.push(parsed);
        continue;
      }
    }

    // Space-delimited single line: e.g. "2026-03-15 Culto Dominical 85"
    let working = joined;
    let fecha = '';
    const isoMatch = working.match(ISO_DATE_EXTRACT_RE);
    const dmyMatch = working.match(DMY_DATE_EXTRACT_RE);
    if (isoMatch) {
      fecha = parseAttendanceDateValue(isoMatch[0]);
      if (fecha) working = working.replace(isoMatch[0], ' ').replace(/\s+/g, ' ').trim();
    } else if (dmyMatch) {
      fecha = parseAttendanceDateValue(dmyMatch[0]);
      if (fecha) working = working.replace(dmyMatch[0], ' ').replace(/\s+/g, ' ').trim();
    }

    const numMatch = working.match(/\b(\d{1,5})\b/);
    if (fecha && numMatch) {
      const total = Number(numMatch[1]);
      const remainder = working.replace(numMatch[0], ' ').replace(/\s+/g, ' ').trim();
      const matchedCulto = matchCatalogLabel(remainder, tiposCulto);
      results.push({
        fecha,
        tipoCulto: matchedCulto || remainder,
        total,
        grupos: {},
        nota: '',
      });
    }
  }

  return results;
}

function finalizeDraftRows(
  rawRows: RawRegistroRow[],
  existingRegistros: RegistroAsistencia[],
  tiposCulto: string[]
): { drafts: ImportedRegistroDraft[]; detectedGroupLabels: string[] } {
  const existingKeys = new Set(
    existingRegistros.map((r) => `${r.fecha}|${normalizeTextKey(r.tipoCulto || '')}`)
  );
  const existingDateTotals = new Set(existingRegistros.map((r) => `${r.fecha}|${r.total}`));
  const seenBatchKeys = new Set<string>();
  const detectedGroupSet = new Set<string>();
  const drafts: ImportedRegistroDraft[] = [];

  rawRows.forEach((raw, idx) => {
    const grupos: Record<string, number> = {};
    if (raw.grupos) {
      Object.entries(raw.grupos).forEach(([k, v]) => {
        if (Number.isInteger(v) && v >= 0) {
          grupos[k] = v;
          detectedGroupSet.add(k);
        }
      });
    }

    const hasGrupos = Object.keys(grupos).length > 0;
    const groupSum = Object.values(grupos).reduce((acc, v) => acc + v, 0);
    const total = hasGrupos
      ? groupSum > 0 || raw.total == null
        ? groupSum
        : raw.total
      : raw.total ?? 0;

    if (!Number.isFinite(total) || total < 0) return;

    const fecha = raw.fecha || '';
    const rawCulto = (raw.tipoCulto || '').trim();
    const matchedCulto = matchCatalogLabel(rawCulto, tiposCulto);
    const tipoCulto = matchedCulto || rawCulto || 'Sin especificar';

    const dupKey = `${fecha}|${normalizeTextKey(tipoCulto)}`;
    const dateTotalKey = `${fecha}|${total}`;
    let isDuplicate = false;
    let duplicateReason: string | undefined;

    if (fecha && (existingKeys.has(dupKey) || existingDateTotals.has(dateTotalKey))) {
      isDuplicate = true;
      duplicateReason = 'Ya registrado en esta fecha';
    } else if (fecha && seenBatchKeys.has(dupKey)) {
      isDuplicate = true;
      duplicateReason = 'Repetido en archivo';
    }
    if (fecha) seenBatchKeys.add(dupKey);

    drafts.push({
      tempId: `regimp_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      selected: !isDuplicate,
      fecha,
      tipoCulto,
      grupos,
      total,
      nota: (raw.nota || '').trim(),
      isDuplicate,
      duplicateReason,
    });
  });

  return { drafts, detectedGroupLabels: Array.from(detectedGroupSet) };
}

async function parsePdfFile(
  file: File,
  rotulosGrupos: string[],
  tiposCulto: string[]
): Promise<{ rawRows: RawRegistroRow[]; isScannedPdf: boolean }> {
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
    if (allLines[i].length >= 2 && detectHeaderColumnMap(allLines[i], rotulosGrupos)) {
      const tableRows = parseTableMatrix(allLines.slice(i), rotulosGrupos, tiposCulto);
      if (tableRows.length > 0) return { rawRows: tableRows, isScannedPdf: false };
    }
  }

  return {
    rawRows: parseFreeformLines(allLines, rotulosGrupos, tiposCulto),
    isScannedPdf: false,
  };
}

async function parseDocxFile(
  file: File,
  rotulosGrupos: string[],
  tiposCulto: string[]
): Promise<RawRegistroRow[]> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const docFile = zip.file('word/document.xml');
  if (!docFile) return [];
  const xmlText = await docFile.async('string');
  const xmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
  const extracted: RawRegistroRow[] = [];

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
    extracted.push(...parseTableMatrix(matrix, rotulosGrupos, tiposCulto));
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

  return parseFreeformLines(paragraphs, rotulosGrupos, tiposCulto);
}

export async function parseDocumentForRegistros(
  file: File,
  existingRegistros: RegistroAsistencia[],
  rotulosGrupos: string[],
  tiposCulto: string[]
): Promise<RegistrosImportParseResult> {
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
        detectedGroupLabels: [],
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
    const rawRows = parseTableMatrix(strMatrix, rotulosGrupos, tiposCulto);
    const { drafts, detectedGroupLabels } = finalizeDraftRows(
      rawRows,
      existingRegistros,
      tiposCulto
    );

    if (drafts.length === 0) {
      warnings.push('No se detectaron registros de asistencia válidos en la hoja.');
    }

    return {
      rows: drafts,
      detectedGroupLabels,
      sourceFormat: lower.endsWith('.csv') ? 'csv' : 'excel',
      fileName: file.name,
      warnings,
    };
  }

  if (lower.endsWith('.pdf')) {
    const { rawRows, isScannedPdf } = await parsePdfFile(file, rotulosGrupos, tiposCulto);
    if (isScannedPdf) {
      return {
        rows: [],
        detectedGroupLabels: [],
        sourceFormat: 'pdf',
        fileName: file.name,
        isScannedPdf: true,
        warnings: [
          'Este PDF parece ser una imagen escaneada sin texto seleccionable. Convierte o exporta la lista a PDF con texto o Excel/CSV para importarla automáticamente.',
        ],
      };
    }
    const { drafts, detectedGroupLabels } = finalizeDraftRows(
      rawRows,
      existingRegistros,
      tiposCulto
    );
    if (drafts.length === 0) {
      warnings.push(
        'No se reconocieron registros en el PDF. Prueba copiar el texto y pegarlo en la pestaña "Pegar lista / texto".'
      );
    }
    return {
      rows: drafts,
      detectedGroupLabels,
      sourceFormat: 'pdf',
      fileName: file.name,
      warnings,
    };
  }

  if (lower.endsWith('.docx')) {
    const rawRows = await parseDocxFile(file, rotulosGrupos, tiposCulto);
    const { drafts, detectedGroupLabels } = finalizeDraftRows(
      rawRows,
      existingRegistros,
      tiposCulto
    );
    if (drafts.length === 0) {
      warnings.push('No se reconocieron registros en el documento Word.');
    }
    return {
      rows: drafts,
      detectedGroupLabels,
      sourceFormat: 'docx',
      fileName: file.name,
      warnings,
    };
  }

  const textContent = await file.text();
  const textRes = parsePastedTextForRegistros(
    textContent,
    existingRegistros,
    rotulosGrupos,
    tiposCulto
  );
  return { ...textRes, fileName: file.name };
}

export function parsePastedTextForRegistros(
  rawText: string,
  existingRegistros: RegistroAsistencia[],
  rotulosGrupos: string[],
  tiposCulto: string[]
): RegistrosImportParseResult {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    return {
      rows: [],
      detectedGroupLabels: [],
      sourceFormat: 'text',
      warnings: ['Pega al menos una línea con fecha y total de asistencia.'],
    };
  }

  const tabMatrix = rawLines.map((line) => line.split('\t').map((c) => c.trim()));
  if (tabMatrix.some((r) => r.length >= 2)) {
    const tableRows = parseTableMatrix(tabMatrix, rotulosGrupos, tiposCulto);
    const { drafts, detectedGroupLabels } = finalizeDraftRows(
      tableRows,
      existingRegistros,
      tiposCulto
    );
    if (drafts.length > 0) {
      return { rows: drafts, detectedGroupLabels, sourceFormat: 'text', warnings: [] };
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

  if (
    linesCols.length >= 2 &&
    linesCols[0].length >= 2 &&
    detectHeaderColumnMap(linesCols[0], rotulosGrupos)
  ) {
    const tableRows = parseTableMatrix(linesCols, rotulosGrupos, tiposCulto);
    const { drafts, detectedGroupLabels } = finalizeDraftRows(
      tableRows,
      existingRegistros,
      tiposCulto
    );
    if (drafts.length > 0) {
      return { rows: drafts, detectedGroupLabels, sourceFormat: 'text', warnings: [] };
    }
  }

  const parsed = parseFreeformLines(linesCols, rotulosGrupos, tiposCulto);
  const { drafts, detectedGroupLabels } = finalizeDraftRows(
    parsed,
    existingRegistros,
    tiposCulto
  );
  const warnings =
    drafts.length === 0
      ? [
          'No pudimos detectar registros válidos. Usa un formato como: "15/03/2026, Culto Dominical, 85, Buena asistencia" o pega columnas desde Excel.',
        ]
      : [];

  return { rows: drafts, detectedGroupLabels, sourceFormat: 'text', warnings };
}

export function downloadRegistrosImportTemplate(
  rotulosGrupos: string[],
  tiposCulto: string[]
): string {
  const wb = XLSX.utils.book_new();
  const hoy = getTodayMadridISO();
  const sampleCulto =
    tiposCulto.find((c) => c !== 'Sin especificar') || 'Culto Dominical';
  const labels = rotulosGrupos.length > 0 ? rotulosGrupos : ['Adultos', 'Jóvenes', 'Niños'];

  const header = ['Fecha', 'Tipo de culto', ...labels, 'Total', 'Nota'];
  const row1Counts = labels.map((_, i) => (i === 0 ? 48 : i === 1 ? 22 : 14));
  const row1Total = row1Counts.reduce((a, b) => a + b, 0);
  const row2Counts = labels.map((_, i) => (i === 0 ? 32 : i === 1 ? 15 : 8));
  const row2Total = row2Counts.reduce((a, b) => a + b, 0);

  const rows = [
    header,
    [hoy, sampleCulto, ...row1Counts, row1Total, 'Ejemplo de reunión'],
    ['08/03/2026', tiposCulto[2] || sampleCulto, ...row2Counts, row2Total, ''],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 22 },
    ...labels.map(() => ({ wch: 14 })),
    { wch: 10 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Asistencia');
  const fileName = 'plantilla-registro-reuniones.xlsx';
  XLSX.writeFile(wb, fileName);
  return fileName;
}
