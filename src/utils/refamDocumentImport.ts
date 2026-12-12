import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { RefamPersona, RefamPunto, ZonaVizcaya } from '../types';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ImportedRefamDraft {
  tempId: string;
  selected: boolean;
  puntoNombre: string;
  direccion: string;
  zonaBarrio: string;
  diaHora: string;
  equipoEvangelismo: string[];
  personaNombre: string;
  telefono: string;
  nota: string;
  isDuplicate: boolean;
  duplicateReason?: string;
}

export interface RefamImportParseResult {
  rows: ImportedRefamDraft[];
  sourceFormat: 'excel' | 'csv' | 'pdf' | 'docx' | 'text';
  fileName?: string;
  isScannedPdf?: boolean;
  warnings: string[];
}

const IGNORED_LINE_RE =
  /^(p[áa]gina\s+\d+|page\s+\d+|refam|listado|informe|directorio|fecha(\s+de\s+exportaci[oó]n)?:|total:|no\s+hay|=+$|-+$)/i;

function normalizeTextKey(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function createTempId(idx: number): string {
  return `imp_refam_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
}

type RefamColumnRole =
  | 'punto'
  | 'direccion'
  | 'zona'
  | 'diaHora'
  | 'equipo'
  | 'persona'
  | 'telefono'
  | 'nota'
  | 'ignore';

function detectRefamHeaderRole(rawHeader: string): RefamColumnRole | null {
  const h = normalizeTextKey(rawHeader);
  if (!h) return null;

  if (
    /^(casa(\s*(refam|anfitriona))?|punto(\s*refam)?|hogar(\s*refam)?|anfitri[oó]n(\s+casa)?|refam|grupo|c[eé]lula|nombre(\s+de\s+la)?\s+casa)$/.test(
      h
    )
  ) {
    return 'punto';
  }
  if (/^(direcci[oó]n|domicilio|calle|address|ubicaci[oó]n)$/.test(h)) return 'direccion';
  if (/^(zona|barrio|zona\s*\/?\s*barrio|sector|ciudad|municipio|localidad)$/.test(h)) return 'zona';
  if (/^(d[ií]a|hora|horario|d[ií]a\s*y\s*hora|d[ií]a\s*\/?\s*hora|cu[aá]ndo|frecuencia)$/.test(h)) {
    return 'diaHora';
  }
  if (/^(equipo(\s+de\s+evangelismo)?|evangelismo|encargad[oa]s?|l[ií]der(es)?|responsables?|ujieres?)$/.test(h)) {
    return 'equipo';
  }
  if (
    /^(participante|participantes|persona|nombre(\s+completo)?|miembro|invitado|amigo|hermano|name)$/.test(
      h
    )
  ) {
    return 'persona';
  }
  if (/^(tel[eé]fono|tfno|telf|m[oó]vil|celular|whatsapp|phone|contacto)$/.test(h)) {
    return 'telefono';
  }
  if (/^(nota|notas|observaci[oó]n|observaciones|comentario|comentarios|detalle|estado)$/.test(h)) {
    return 'nota';
  }
  if (/^(n[º°]?|#|id|visitas|reuniones|creado)$/.test(h)) return 'ignore';

  return null;
}

function splitTeamNames(raw: string): string[] {
  return raw
    .split(/[,;/|•·]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function matchZonaBarrio(raw: string, zonas: ZonaVizcaya[], fallbackText = ''): string {
  const clean = raw.trim();
  const haystack = normalizeTextKey(`${clean} ${fallbackText}`);
  if (clean) {
    for (const z of zonas) {
      if (normalizeTextKey(z.nombre) === normalizeTextKey(clean)) {
        return z.nombre;
      }
      if (z.municipios.some((m) => normalizeTextKey(m) === normalizeTextKey(clean))) {
        return z.nombre;
      }
    }
    return clean;
  }
  for (const z of zonas) {
    if (haystack.includes(normalizeTextKey(z.nombre))) return z.nombre;
    for (const m of z.municipios) {
      if (m.trim() && haystack.includes(normalizeTextKey(m))) return z.nombre;
    }
  }
  return '';
}

function buildDuplicateSets(
  existingPuntos: RefamPunto[],
  existingPersonas: RefamPersona[]
): {
  existingPuntoKeys: Set<string>;
  existingPersonaKeys: Set<string>;
} {
  const puntoNameById = new Map<string, string>();
  const existingPuntoKeys = new Set<string>();
  existingPuntos.forEach((pt) => {
    const key = normalizeTextKey(pt.nombre);
    if (key) {
      existingPuntoKeys.add(key);
      puntoNameById.set(pt.id, key);
    }
  });

  const existingPersonaKeys = new Set<string>();
  existingPersonas.forEach((per) => {
    const pName = normalizeTextKey(per.nombre);
    const ptKey = puntoNameById.get(per.puntoRefamId) || '';
    if (pName) {
      existingPersonaKeys.add(`${ptKey}|${pName}`);
    }
  });

  return { existingPuntoKeys, existingPersonaKeys };
}

function markDuplicates(
  drafts: ImportedRefamDraft[],
  existingPuntos: RefamPunto[],
  existingPersonas: RefamPersona[]
): ImportedRefamDraft[] {
  const { existingPuntoKeys, existingPersonaKeys } = buildDuplicateSets(
    existingPuntos,
    existingPersonas
  );
  const seenInBatch = new Set<string>();

  return drafts.map((d) => {
    const ptKey = normalizeTextKey(d.puntoNombre);
    const perKey = normalizeTextKey(d.personaNombre);

    let isDuplicate = false;
    let duplicateReason: string | undefined;

    if (perKey) {
      const composite = `${ptKey}|${perKey}`;
      if (existingPersonaKeys.has(composite)) {
        isDuplicate = true;
        duplicateReason = 'Participante ya registrado en esa casa';
      } else if (seenInBatch.has(composite)) {
        isDuplicate = true;
        duplicateReason = 'Repetido en este archivo';
      }
      seenInBatch.add(composite);
    } else if (ptKey) {
      if (existingPuntoKeys.has(ptKey)) {
        isDuplicate = true;
        duplicateReason = 'Casa REFAM ya existente';
      } else if (seenInBatch.has(`pt|${ptKey}`)) {
        isDuplicate = true;
        duplicateReason = 'Casa repetida en este archivo';
      }
      seenInBatch.add(`pt|${ptKey}`);
    }

    return {
      ...d,
      isDuplicate,
      duplicateReason,
      selected: isDuplicate ? false : d.selected,
    };
  });
}

function buildRowsFromMatrix(
  matrix: string[][],
  zonas: ZonaVizcaya[],
  existingPuntos: RefamPunto[],
  existingPersonas: RefamPersona[]
): { rows: ImportedRefamDraft[]; warnings: string[] } {
  const warnings: string[] = [];
  const cleanRows = matrix
    .map((row) => row.map((cell) => String(cell ?? '').trim()))
    .filter((row) => row.some((c) => c.length > 0));

  if (cleanRows.length === 0) {
    return { rows: [], warnings: ['No se encontraron filas con contenido en el documento.'] };
  }

  let headerIdx = -1;
  let colMap: Partial<Record<RefamColumnRole, number>> = {};

  for (let i = 0; i < Math.min(cleanRows.length, 8); i += 1) {
    const row = cleanRows[i];
    const mapped: Partial<Record<RefamColumnRole, number>> = {};
    let hits = 0;
    row.forEach((cell, colIdx) => {
      const role = detectRefamHeaderRole(cell);
      if (role && role !== 'ignore' && mapped[role] === undefined) {
        mapped[role] = colIdx;
        hits += 1;
      }
    });
    if (hits >= 2 || (row.length === 1 && hits === 1 && (mapped.punto !== undefined || mapped.persona !== undefined))) {
      headerIdx = i;
      colMap = mapped;
      break;
    }
  }

  const startIdx = headerIdx >= 0 ? headerIdx + 1 : 0;
  const drafts: ImportedRefamDraft[] = [];

  for (let r = startIdx; r < cleanRows.length; r += 1) {
    const row = cleanRows[r];
    if (row.length === 1 && IGNORED_LINE_RE.test(row[0])) continue;

    let puntoNombre = '';
    let direccion = '';
    let zonaBarrio = '';
    let diaHora = '';
    let equipoEvangelismo: string[] = [];
    let personaNombre = '';
    let telefono = '';
    let nota = '';

    if (headerIdx >= 0) {
      puntoNombre = colMap.punto !== undefined ? row[colMap.punto] || '' : '';
      direccion = colMap.direccion !== undefined ? row[colMap.direccion] || '' : '';
      zonaBarrio = colMap.zona !== undefined ? row[colMap.zona] || '' : '';
      diaHora = colMap.diaHora !== undefined ? row[colMap.diaHora] || '' : '';
      equipoEvangelismo =
        colMap.equipo !== undefined ? splitTeamNames(row[colMap.equipo] || '') : [];
      personaNombre = colMap.persona !== undefined ? row[colMap.persona] || '' : '';
      telefono = colMap.telefono !== undefined ? row[colMap.telefono] || '' : '';
      nota = colMap.nota !== undefined ? row[colMap.nota] || '' : '';
    } else {
      // Heuristic positional mapping without headers:
      // [Casa/Punto, Dirección, Zona, Día/Hora, Participante, Teléfono, Nota] or [Nombre, Dirección, Teléfono, Zona]
      const col0 = row[0] || '';
      const col1 = row[1] || '';
      const col2 = row[2] || '';
      const col3 = row[3] || '';
      const col4 = row[4] || '';
      const col5 = row[5] || '';
      const col6 = row[6] || '';

      if (row.length >= 5) {
        puntoNombre = col0;
        direccion = col1;
        zonaBarrio = col2;
        diaHora = col3;
        personaNombre = col4;
        telefono = col5;
        nota = col6;
      } else {
        // Compact 1-4 columns: infer phone/address/zone/name
        const remaining: string[] = [];
        row.forEach((cell) => {
          if (!cell) return;
          const digits = cell.replace(/\D/g, '');
          if (!telefono && digits.length >= 7 && digits.length <= 15 && !/[a-zA-Z]{4,}/.test(cell)) {
            telefono = cell;
          } else if (
            !diaHora &&
            /(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|\d{1,2}:\d{2})/i.test(cell)
          ) {
            diaHora = cell;
          } else {
            remaining.push(cell);
          }
        });
        puntoNombre = remaining[0] || '';
        direccion = remaining[1] || '';
        zonaBarrio = remaining[2] || '';
        nota = remaining.slice(3).join(' · ');
      }
    }

    // If only person name exists without Casa/Punto, default Casa name cleanly
    if (!puntoNombre && personaNombre) {
      puntoNombre = `Casa ${personaNombre}`;
    }

    if (!puntoNombre && !personaNombre) continue;
    if (IGNORED_LINE_RE.test(puntoNombre)) continue;

    const matchedZona = matchZonaBarrio(zonaBarrio, zonas, `${direccion} ${puntoNombre}`);

    drafts.push({
      tempId: createTempId(drafts.length),
      selected: true,
      puntoNombre: puntoNombre.trim(),
      direccion: direccion.trim(),
      zonaBarrio: matchedZona,
      diaHora: diaHora.trim(),
      equipoEvangelismo,
      personaNombre: personaNombre.trim(),
      telefono: telefono.trim(),
      nota: nota.trim(),
      isDuplicate: false,
    });
  }

  if (drafts.length === 0) {
    warnings.push(
      'No se pudieron detectar casas o participantes REFAM válidos. Puedes descargar la plantilla Excel de ejemplo para ver el formato recomendado.'
    );
  }

  return {
    rows: markDuplicates(drafts, existingPuntos, existingPersonas),
    warnings,
  };
}

function parseLinesToMatrix(text: string): string[][] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !IGNORED_LINE_RE.test(l));

  return lines.map((line) => {
    if (line.includes('\t')) {
      return line.split('\t').map((c) => c.trim());
    }
    if (line.includes(';')) {
      return line.split(';').map((c) => c.trim());
    }
    if (line.includes('|')) {
      return line.split('|').map((c) => c.trim());
    }
    if (line.includes(',')) {
      return line.split(',').map((c) => c.trim());
    }
    return line.split(/\s{2,}/).map((c) => c.trim());
  });
}

async function extractPdfLines(buffer: ArrayBuffer): Promise<{ lines: string[]; isScanned: boolean }> {
  const doc = await getDocument({ data: new Uint8Array(buffer) }).promise;
  const allLines: string[] = [];
  let totalChars = 0;

  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const rowBuckets = new Map<number, Array<{ x: number; text: string }>>();

    content.items.forEach((item) => {
      if (!('str' in item) || !item.str.trim()) return;
      totalChars += item.str.trim().length;
      const y = Math.round((item.transform?.[5] ?? 0) / 4) * 4;
      const x = item.transform?.[4] ?? 0;
      const list = rowBuckets.get(y) || [];
      list.push({ x, text: item.str.trim() });
      rowBuckets.set(y, list);
    });

    const sortedYs = Array.from(rowBuckets.keys()).sort((a, b) => b - a);
    sortedYs.forEach((y) => {
      const rowItems = (rowBuckets.get(y) || []).sort((a, b) => a.x - b.x);
      let lineText = '';
      let prevX = -999;
      rowItems.forEach((seg, idx) => {
        if (idx > 0) {
          lineText += seg.x - prevX > 48 ? ' | ' : ' ';
        }
        lineText += seg.text;
        prevX = seg.x + seg.text.length * 4;
      });
      if (lineText.trim()) {
        allLines.push(lineText.trim());
      }
    });
  }

  return {
    lines: allLines,
    isScanned: doc.numPages > 0 && totalChars < 20,
  };
}

async function extractDocxMatrix(buffer: ArrayBuffer): Promise<string[][]> {
  const zip = await JSZip.loadAsync(buffer);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('No se encontró contenido legible en este archivo Word (.docx).');
  }
  const xmlText = await docXmlFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');

  const matrix: string[][] = [];
  const tableEls = Array.from(xmlDoc.getElementsByTagName('w:tbl'));

  if (tableEls.length > 0) {
    tableEls.forEach((tbl) => {
      const rowEls = Array.from(tbl.getElementsByTagName('w:tr'));
      rowEls.forEach((tr) => {
        const cellEls = Array.from(tr.getElementsByTagName('w:tc'));
        const cells = cellEls.map((tc) =>
          Array.from(tc.getElementsByTagName('w:t'))
            .map((t) => t.textContent || '')
            .join('')
            .trim()
        );
        if (cells.some(Boolean)) matrix.push(cells);
      });
    });
  }

  if (matrix.length === 0) {
    const pEls = Array.from(xmlDoc.getElementsByTagName('w:p'));
    const textLines = pEls
      .map((p) =>
        Array.from(p.getElementsByTagName('w:t'))
          .map((t) => t.textContent || '')
          .join('')
          .trim()
      )
      .filter(Boolean);
    return parseLinesToMatrix(textLines.join('\n'));
  }

  return matrix;
}

export async function parseDocumentForRefam(
  file: File,
  zonas: ZonaVizcaya[],
  existingPuntos: RefamPunto[],
  existingPersonas: RefamPersona[]
): Promise<RefamImportParseResult> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.ods') || lower.endsWith('.csv')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', raw: false });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawMatrix = XLSX.utils.sheet_to_json<string[]>(firstSheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });
    const matrix = rawMatrix.map((row) => row.map((cell) => String(cell ?? '').trim()));
    const { rows, warnings } = buildRowsFromMatrix(matrix, zonas, existingPuntos, existingPersonas);
    return {
      rows,
      sourceFormat: lower.endsWith('.csv') ? 'csv' : 'excel',
      fileName: file.name,
      warnings,
    };
  }

  if (lower.endsWith('.pdf')) {
    const buffer = await file.arrayBuffer();
    const { lines, isScanned } = await extractPdfLines(buffer);
    if (isScanned) {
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
    const matrix = parseLinesToMatrix(lines.join('\n'));
    const { rows, warnings } = buildRowsFromMatrix(matrix, zonas, existingPuntos, existingPersonas);
    return {
      rows,
      sourceFormat: 'pdf',
      fileName: file.name,
      warnings,
    };
  }

  if (lower.endsWith('.docx')) {
    const buffer = await file.arrayBuffer();
    const matrix = await extractDocxMatrix(buffer);
    const { rows, warnings } = buildRowsFromMatrix(matrix, zonas, existingPuntos, existingPersonas);
    return {
      rows,
      sourceFormat: 'docx',
      fileName: file.name,
      warnings,
    };
  }

  const text = await file.text();
  const matrix = parseLinesToMatrix(text);
  const { rows, warnings } = buildRowsFromMatrix(matrix, zonas, existingPuntos, existingPersonas);
  return {
    rows,
    sourceFormat: 'text',
    fileName: file.name,
    warnings,
  };
}

export function parsePastedTextForRefam(
  text: string,
  zonas: ZonaVizcaya[],
  existingPuntos: RefamPunto[],
  existingPersonas: RefamPersona[]
): RefamImportParseResult {
  const matrix = parseLinesToMatrix(text);
  const { rows, warnings } = buildRowsFromMatrix(matrix, zonas, existingPuntos, existingPersonas);
  return {
    rows,
    sourceFormat: 'text',
    warnings,
  };
}

export function downloadRefamImportTemplate(): string {
  const rows = [
    [
      'Casa / Punto REFAM',
      'Dirección',
      'Zona / Barrio',
      'Día y hora',
      'Equipo evangelismo',
      'Participante',
      'Teléfono',
      'Nota',
    ],
    [
      'Casa Familia Pérez',
      'Calle San Vicente 24, 2º Izq.',
      'Barakaldo Centro',
      'Martes · 7:30 PM',
      'Mateo Roldán, Ruth Benítez',
      'Carlos Pérez Navarro',
      '645 310 218',
      'Anfitrión del punto REFAM',
    ],
    [
      'Casa Familia Pérez',
      'Calle San Vicente 24, 3º Dcha.',
      'Barakaldo Centro',
      'Martes · 7:30 PM',
      'Mateo Roldán, Ruth Benítez',
      'María Teresa León',
      '677 812 045',
      'Vecina invitada',
    ],
    [
      'Casa Hna. Lucía Gómez',
      'Av. Zumalacárregui 18, 4º B',
      'Cruces',
      'Jueves · 7:00 PM',
      'Abigail Montes, Lucas Herrera',
      'Andrea Molina Castro',
      '688 941 330',
      'Reunión familiar semanal',
    ],
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 24 },
    { wch: 30 },
    { wch: 18 },
    { wch: 18 },
    { wch: 28 },
    { wch: 24 },
    { wch: 16 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'REFAM');
  const fileName = 'plantilla_importacion_refam.xlsx';
  XLSX.writeFile(wb, fileName);
  return fileName;
}
