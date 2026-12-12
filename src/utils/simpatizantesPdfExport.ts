import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PerfilIglesia, ReglaComiteEdad, Simpatizante } from '../types';
import {
  formatRuleRangeSummary,
  resolveComiteAsignado,
  UNASSIGNED_COMITE_COLOR,
} from './comitesEdad';
import { getTodayMadridISO, parseISOParts } from './dates';
import { AppLanguage } from './i18n';
import { SIMPATIZANTES_EXT_I18N } from './simpatizantesI18n';
import { DEFAULT_PERFIL_IGLESIA, getDistritoIglesia, getNombreIglesiaCompleto } from './storage';
import { formatDireccionCompleta, hexToRgbTuple } from './zonasVizcaya';

const WINANSI_EXTRA = new Set([0x20ac, 0x0160, 0x0161, 0x017d, 0x017e, 0x0152, 0x0153, 0x0178]);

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

function formatLocalizedDate(iso: string, lang: AppLanguage, includeWeekday = true): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '—';
  const { year, month, day } = parseISOParts(iso);
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  try {
    return new Intl.DateTimeFormat(lang, {
      timeZone: 'UTC',
      weekday: includeWeekday ? 'short' : undefined,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(dt);
  } catch {
    return iso;
  }
}

export interface ExportSimpatizantesPdfOptions {
  personas: Simpatizante[];
  reglas: ReglaComiteEdad[];
  perfil?: PerfilIglesia;
  lang?: AppLanguage;
  scopeName?: string;
  scopeRule?: ReglaComiteEdad | null;
  includeSummary?: boolean;
}

/**
 * Generates and downloads a true multi-page PDF report using jsPDF + jspdf-autotable
 * for either the general Amigos/Simpatizantes list or a specific age-range committee.
 */
export function exportSimpatizantesComitePdf({
  personas,
  reglas,
  perfil = DEFAULT_PERFIL_IGLESIA,
  lang = 'es',
  scopeName,
  scopeRule = null,
  includeSummary = false,
}: ExportSimpatizantesPdfOptions): string {
  const s = SIMPATIZANTES_EXT_I18N[lang] ?? SIMPATIZANTES_EXT_I18N.es;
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
  const fechaTexto = pdfSafeText(formatLocalizedDate(hoy, lang, true));
  const resolvedScope = scopeName?.trim() || s.pdfGeneralScopeName;
  const tituloPdf = pdfSafeText(`${s.pdfTitlePrefix} ${nombreIglesia}`);

  const scopeRangeLine = scopeRule
    ? `${s.pdfRangeLabel} ${formatRuleRangeSummary(
        scopeRule,
        s.yearsOldWord,
        s.sexFemaleLabel,
        s.sexMaleLabel
      )}`
    : '';

  // Header band
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  const maxTitleWidth = pageWidth - marginX * 2 - 54;
  const titleLines = doc.splitTextToSize(tituloPdf, maxTitleWidth) as string[];
  const extraLines = (distrito ? 1 : 0) + 1 + (scopeRangeLine ? 1 : 0);
  const headerHeight = Math.max(30, 12 + titleLines.length * 5.8 + extraLines * 5.2);

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, headerHeight, 'F');

  doc.setFillColor(242, 166, 90);
  doc.rect(0, 0, pageWidth, 2.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(titleLines, marginX, 11);

  let subY = 11 + titleLines.length * 5.8 + 0.8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(242, 166, 90);
  doc.text(pdfSafeText(`${s.pdfScopePrefix} ${resolvedScope}`), marginX, subY);
  subY += 5;

  if (scopeRangeLine) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(203, 213, 225);
    doc.text(pdfSafeText(scopeRangeLine), marginX, subY);
    subY += 4.8;
  }

  if (distrito) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(148, 163, 184);
    doc.text(pdfSafeText(distrito), marginX, subY);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(242, 166, 90);
  doc.text(
    pdfSafeText(`${s.pdfTotalLabel}: ${personas.length} ${s.pdfPeopleUnit}`),
    pageWidth - marginX,
    11,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(pdfSafeText(`${s.pdfDateLabel}: ${fechaTexto}`), pageWidth - marginX, 17.5, {
    align: 'right',
  });

  let currentY = headerHeight + 8;

  // Optional committee breakdown summary (shown when exporting General view)
  if (includeSummary) {
    const countsById = new Map<string, number>();
    reglas.forEach((r) => countsById.set(r.id, 0));
    let unassignedCount = 0;

    personas.forEach((p) => {
      const resolved = resolveComiteAsignado(p, reglas, hoy);
      if (resolved.comiteId && countsById.has(resolved.comiteId)) {
        countsById.set(resolved.comiteId, (countsById.get(resolved.comiteId) || 0) + 1);
      } else {
        unassignedCount += 1;
      }
    });

    const summaryRows: {
      nombre: string;
      rango: string;
      color: string;
      count: number;
    }[] = reglas.map((r) => ({
      nombre: r.nombre,
      rango: formatRuleRangeSummary(r, s.yearsOldWord, s.sexFemaleLabel, s.sexMaleLabel),
      color: r.color || '#059669',
      count: countsById.get(r.id) || 0,
    }));

    summaryRows.push({
      nombre: s.unassignedCommitteeLabel,
      rango: '—',
      color: UNASSIGNED_COMITE_COLOR,
      count: unassignedCount,
    });

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(pdfSafeText(s.pdfSummaryHeading), marginX, currentY);

    autoTable(doc, {
      startY: currentY + 3,
      margin: { left: marginX, right: marginX },
      showHead: 'everyPage',
      head: [
        [
          pdfSafeText(s.pdfColCommittee),
          pdfSafeText(s.pdfColRuleRange),
          pdfSafeText(s.pdfColCount),
        ],
      ],
      body: summaryRows.map((row) => [
        pdfSafeText(row.nombre),
        pdfSafeText(row.rango),
        String(row.count),
      ]),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        cellPadding: 2.6,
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
        0: { cellWidth: 'auto', fontStyle: 'bold' },
        1: { cellWidth: 52 },
        2: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 0) {
          data.cell.styles.cellPadding = { top: 2.6, right: 2.6, bottom: 2.6, left: 6.5 };
        }
      },
      didDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 0 && summaryRows[data.row.index]) {
          const rgb = hexToRgbTuple(summaryRows[data.row.index].color);
          doc.setFillColor(rgb[0], rgb[1], rgb[2]);
          doc.circle(data.cell.x + 3.2, data.cell.y + data.cell.height / 2, 1.4, 'F');
        }
      },
    });

    const docWithTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
    currentY = (docWithTable.lastAutoTable?.finalY || 72) + 8;
    if (currentY > pageHeight - 36) {
      doc.addPage();
      currentY = 18;
    }
  }

  // Main paginated table
  const sortedPeople = [...personas].sort((a, b) => a.nombre.localeCompare(b.nombre, lang));

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(
    pdfSafeText(`${s.pdfListHeading} (${sortedPeople.length})`),
    marginX,
    currentY
  );

  const rowColors: string[] = [];
  const tableBody = sortedPeople.map((p, idx) => {
    const assignment = resolveComiteAsignado(p, reglas, hoy);
    const committeeColor = assignment.regla?.color || UNASSIGNED_COMITE_COLOR;
    rowColors.push(committeeColor);

    const edadTexto =
      assignment.edad !== null ? `${assignment.edad} ${s.yearsOldWord}` : '—';
    const bdayTexto = p.fechaCumpleanos
      ? formatLocalizedDate(p.fechaCumpleanos, lang, false)
      : s.noBirthdayDash;

    const fullAddress = formatDireccionCompleta(p);
    const contactParts = [p.telefono?.trim(), fullAddress].filter(Boolean);
    const contactTexto = contactParts.length > 0 ? contactParts.join(' · ') : '—';

    const committeeTexto = assignment.regla
      ? assignment.regla.nombre
      : s.unassignedCommitteeLabel;

    return [
      String(idx + 1),
      pdfSafeText(p.nombre),
      pdfSafeText(edadTexto),
      pdfSafeText(bdayTexto),
      pdfSafeText(contactTexto),
      pdfSafeText(committeeTexto),
      String(p.visitas),
    ];
  });

  autoTable(doc, {
    startY: currentY + 3,
    margin: { left: marginX, right: marginX, top: 16, bottom: 16 },
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    head: [
      [
        '#',
        pdfSafeText(s.pdfColName),
        pdfSafeText(s.pdfColAge),
        pdfSafeText(s.pdfColBirthday),
        pdfSafeText(s.pdfColContact),
        pdfSafeText(s.pdfColCommitteeShort),
        pdfSafeText(s.pdfColVisits),
      ],
    ],
    body:
      tableBody.length > 0
        ? tableBody
        : [['—', pdfSafeText(s.pdfEmptyList), '—', '—', '—', '—', '—']],
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.6,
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
      0: { cellWidth: 9, halign: 'center', textColor: [100, 116, 139] },
      1: { cellWidth: 32, fontStyle: 'bold' },
      2: { cellWidth: 18, halign: 'right' },
      3: { cellWidth: 25 },
      4: { cellWidth: 'auto' },
      5: { cellWidth: 35 },
      6: { cellWidth: 18, halign: 'center' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 5 && tableBody.length > 0) {
        data.cell.styles.cellPadding = { top: 2.6, right: 2.2, bottom: 2.6, left: 5.8 };
      }
    },
    didDrawCell: (data) => {
      if (
        data.section === 'body' &&
        data.column.index === 5 &&
        tableBody.length > 0 &&
        rowColors[data.row.index]
      ) {
        const rgb = hexToRgbTuple(rowColors[data.row.index]);
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        doc.circle(data.cell.x + 2.5, data.cell.y + data.cell.height / 2, 1.25, 'F');
      }
    },
  });

  // Footer with page numbers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 11, pageWidth - marginX, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(100, 116, 139);
    doc.text(pdfSafeText(`${nombreIglesia} · ${resolvedScope}`), marginX, pageHeight - 6.5);
    doc.text(
      pdfSafeText(`${s.pdfPageWord} ${i} ${s.pdfOfWord} ${totalPages}`),
      pageWidth - marginX,
      pageHeight - 6.5,
      { align: 'right' }
    );
  }

  const slug = resolvedScope
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const fileName = `amigos-${slug || 'general'}-${hoy}.pdf`;
  doc.save(fileName);
  return fileName;
}
