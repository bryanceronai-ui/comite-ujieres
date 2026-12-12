import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PerfilIglesia, Simpatizante, ZonaVizcaya } from '../types';
import { getTodayMadridISO, parseISOParts } from './dates';
import { HERMANOS_DIR_I18N } from './hermanosDirectoryI18n';
import { AppLanguage } from './i18n';
import { DEFAULT_PERFIL_IGLESIA, getDistritoIglesia, getNombreIglesiaCompleto } from './storage';
import {
  computeExactPercentages,
  formatDireccionCompleta,
  hexToRgbTuple,
  resolvePersonZonaId,
  resolveZoneDisplayAndColor,
  UNASSIGNED_ZONE_COLOR,
} from './zonasVizcaya';

export interface ZonePdfSummaryRow {
  nombre: string;
  color: string;
  count: number;
  pct: number;
}

const WINANSI_EXTRA = new Set([0x20ac, 0x0160, 0x0161, 0x017d, 0x017e, 0x0152, 0x0153, 0x0178]);

/**
 * Built-in Helvetica in jsPDF uses WinAnsiEncoding (Latin-1 + a few symbols).
 * Preserve Latin-1 & WinAnsi chars (á é í ó ú ñ ü ö ä å ø æ ç ã õ) verbatim,
 * and gracefully fold out-of-range Latin-Extended characters (ł, ș, ț, č, ř, etc.)
 * so no broken glyphs appear in exported PDFs across European languages.
 */
function pdfSafeText(text: string): string {
  let out = '';
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 32;
    if (cp <= 0x00ff || WINANSI_EXTRA.has(cp)) {
      out += ch;
    } else if (ch === 'ł') {
      out += 'l';
    } else if (ch === 'Ł') {
      out += 'L';
    } else if (ch === 'đ') {
      out += 'd';
    } else if (ch === 'Đ') {
      out += 'D';
    } else {
      const folded = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      out += folded || ' ';
    }
  }
  return out;
}

function formatLocalizedDate(iso: string, lang: AppLanguage): string {
  const { year, month, day } = parseISOParts(iso);
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  try {
    return new Intl.DateTimeFormat(lang, {
      timeZone: 'UTC',
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(dt);
  } catch {
    return iso;
  }
}

/**
 * Generates and downloads a true multi-page PDF report using jsPDF + jspdf-autotable
 * localized to the active app language, containing the dynamic directory title,
 * date, total, zone summary table, and complete paginated directory of Hermanos
 * with repeated table headers and localized page numbering.
 */
export function exportHermanosCensoPdf(
  hermanos: Simpatizante[],
  zonas: ZonaVizcaya[],
  perfil: PerfilIglesia = DEFAULT_PERFIL_IGLESIA,
  lang: AppLanguage = 'es'
): string {
  const d = HERMANOS_DIR_I18N[lang] ?? HERMANOS_DIR_I18N.es;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  const nombreIglesia = getNombreIglesiaCompleto(perfil);
  const distrito = getDistritoIglesia(perfil);
  const hoy = getTodayMadridISO();
  const fechaTexto = pdfSafeText(formatLocalizedDate(hoy, lang));
  const tituloPdf = pdfSafeText(`${d.titlePrefix} ${nombreIglesia}`);

  // Header band
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  const maxTitleWidth = pageWidth - marginX * 2 - 54;
  const titleLines = doc.splitTextToSize(tituloPdf, maxTitleWidth) as string[];
  const headerHeight = Math.max(28, 13 + titleLines.length * 6 + (distrito ? 7 : 2));

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, headerHeight, 'F');

  doc.setFillColor(242, 166, 90);
  doc.rect(0, 0, pageWidth, 2.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(titleLines, marginX, 11.5);

  if (distrito) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(203, 213, 225);
    doc.text(pdfSafeText(distrito), marginX, 11.5 + titleLines.length * 6 + 1.5);
  }

  const unitWord = hermanos.length === 1 ? d.brotherSingular : d.brotherPlural;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(242, 166, 90);
  doc.text(
    pdfSafeText(`${d.totalLabel}: ${hermanos.length} ${unitWord}`),
    pageWidth - marginX,
    11.5,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(pdfSafeText(`${d.pdfDateLabel}: ${fechaTexto}`), pageWidth - marginX, 18.5, {
    align: 'right',
  });

  // Build Zone Summary
  const grouped = new Map<string, Simpatizante[]>();
  zonas.forEach((z) => grouped.set(z.id, []));
  const unassigned: Simpatizante[] = [];

  hermanos.forEach((h) => {
    const zId = resolvePersonZonaId(h, zonas);
    if (zId && grouped.has(zId)) {
      grouped.get(zId)!.push(h);
    } else {
      unassigned.push(h);
    }
  });

  const sortedZones = [...zonas].sort((a, b) => {
    const diff = (grouped.get(b.id)?.length || 0) - (grouped.get(a.id)?.length || 0);
    if (diff !== 0) return diff;
    return a.nombre.localeCompare(b.nombre, lang);
  });

  const summaryItems: { nombre: string; color: string; count: number }[] = sortedZones
    .map((z) => ({
      nombre: z.nombre,
      color: z.color || '#2563EB',
      count: (grouped.get(z.id) || []).length,
    }))
    .filter((item) => item.count > 0 || sortedZones.length <= 10);

  if (unassigned.length > 0) {
    summaryItems.push({
      nombre: d.unassignedZoneName,
      color: UNASSIGNED_ZONE_COLOR,
      count: unassigned.length,
    });
  }

  const pcts = computeExactPercentages(summaryItems.map((s) => s.count));
  const summaryRows: ZonePdfSummaryRow[] = summaryItems.map((item, idx) => ({
    ...item,
    pct: pcts[idx] || 0,
  }));

  // Section 1 Title
  const summaryTitleY = headerHeight + 8;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(pdfSafeText(d.pdfSummaryHeading), marginX, summaryTitleY);

  autoTable(doc, {
    startY: summaryTitleY + 3,
    margin: { left: marginX, right: marginX },
    showHead: 'everyPage',
    head: [
      [
        pdfSafeText(d.pdfColColor),
        pdfSafeText(d.pdfColZone),
        pdfSafeText(d.pdfColCount),
        pdfSafeText(d.pdfColPct),
      ],
    ],
    body:
      summaryRows.length > 0
        ? summaryRows.map((row) => ['', pdfSafeText(row.nombre), String(row.count), `${row.pct}%`])
        : [['', pdfSafeText(d.pdfEmptyZones), '0', '0%']],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      cellPadding: 2.8,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [30, 41, 59],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 16, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
      3: { cellWidth: 30, halign: 'right' },
    },
    didDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 0 && summaryRows[data.row.index]) {
        const rgb = hexToRgbTuple(summaryRows[data.row.index].color);
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        const boxSize = 4.2;
        const cx = data.cell.x + (data.cell.width - boxSize) / 2;
        const cy = data.cell.y + (data.cell.height - boxSize) / 2;
        doc.roundedRect(cx, cy, boxSize, boxSize, 0.8, 0.8, 'F');
      }
    },
  });

  // Get Y after summary table
  const docWithTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  let afterSummaryY = (docWithTable.lastAutoTable?.finalY || 70) + 9;
  if (afterSummaryY > pageHeight - 36) {
    doc.addPage();
    afterSummaryY = 18;
  }

  // Section 2: Full paginated list of Hermanos
  const sortedHermanos = [...hermanos].sort((a, b) => a.nombre.localeCompare(b.nombre, lang));

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(
    pdfSafeText(`${d.pdfListHeading} (${sortedHermanos.length})`),
    marginX,
    afterSummaryY
  );

  const rowZoneColors: string[] = [];
  const directoryBody = sortedHermanos.map((h, idx) => {
    const zInfo = resolveZoneDisplayAndColor(h, zonas, d.unassignedZoneName);
    rowZoneColors.push(zInfo.color);
    const fullDir = formatDireccionCompleta(h) || '—';
    const tel = h.telefono?.trim() || '—';
    return [
      String(idx + 1),
      pdfSafeText(h.nombre),
      pdfSafeText(fullDir),
      pdfSafeText(tel),
      pdfSafeText(zInfo.nombre),
    ];
  });

  autoTable(doc, {
    startY: afterSummaryY + 3,
    margin: { left: marginX, right: marginX, top: 16, bottom: 16 },
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    head: [
      [
        '#',
        pdfSafeText(d.colName),
        pdfSafeText(d.colFullAddress),
        pdfSafeText(d.colPhone),
        pdfSafeText(d.colZone),
      ],
    ],
    body:
      directoryBody.length > 0
        ? directoryBody
        : [['—', pdfSafeText(d.pdfEmptyList), '—', '—', '—']],
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center', textColor: [100, 116, 139] },
      1: { cellWidth: 42, fontStyle: 'bold' },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 28 },
      4: { cellWidth: 34 },
    },
    didDrawCell: (data) => {
      if (
        data.section === 'body' &&
        data.column.index === 4 &&
        directoryBody.length > 0 &&
        rowZoneColors[data.row.index]
      ) {
        const rgb = hexToRgbTuple(rowZoneColors[data.row.index]);
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        doc.circle(data.cell.x + 2.5, data.cell.y + data.cell.height / 2, 1.3, 'F');
      }
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 4 && directoryBody.length > 0) {
        data.cell.styles.cellPadding = { top: 3, right: 2.5, bottom: 3, left: 6 };
      }
    },
  });

  // Footer with localized page numbering on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 11, pageWidth - marginX, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(tituloPdf, marginX, pageHeight - 6.5);
    doc.text(
      pdfSafeText(`${d.pdfPageWord} ${i} ${d.pdfOfWord} ${totalPages}`),
      pageWidth - marginX,
      pageHeight - 6.5,
      { align: 'right' }
    );
  }

  const fileName = `directorio-hermanos-${hoy}.pdf`;
  doc.save(fileName);
  return fileName;
}
