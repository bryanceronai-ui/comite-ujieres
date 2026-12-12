import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PerfilIglesia, RefamPersona, RefamPunto } from '../types';
import { getTodayMadridISO, parseISOParts } from './dates';
import { AppLanguage } from './i18n';
import { getRefamDict } from './refamI18n';
import { DEFAULT_PERFIL_IGLESIA, getDistritoIglesia, getNombreIglesiaCompleto } from './storage';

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

export function getUltimaVisitaFecha(persona: RefamPersona): string {
  if (!persona.historialVisitas || persona.historialVisitas.length === 0) return '';
  let maxDate = '';
  persona.historialVisitas.forEach((v) => {
    if (v.fecha && v.fecha > maxDate) maxDate = v.fecha;
  });
  return maxDate;
}

export interface ExportRefamPdfOptions {
  puntos: RefamPunto[];
  personas: RefamPersona[];
  perfil?: PerfilIglesia;
  lang?: AppLanguage;
}

/**
 * Generates and downloads a multi-page operational PDF report for the REFAM module,
 * including host homes/points, evangelism teams, linked participants, and visit counts.
 */
export function exportRefamOperationalPdf({
  puntos,
  personas,
  perfil = DEFAULT_PERFIL_IGLESIA,
  lang = 'es',
}: ExportRefamPdfOptions): string {
  const r = getRefamDict(lang);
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
  const tituloPdf = pdfSafeText(`${r.pdfTitlePrefix} ${nombreIglesia}`);

  const activosCount = puntos.filter((p) => p.estado === 'activa').length;
  const visitadosCount = personas.filter((p) => p.historialVisitas.length > 0).length;
  const pendientesCount = personas.length - visitadosCount;

  // Header band
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  const maxTitleWidth = pageWidth - marginX * 2 - 58;
  const titleLines = doc.splitTextToSize(tituloPdf, maxTitleWidth) as string[];
  const extraLines = (distrito ? 1 : 0) + 1;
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
  doc.setFontSize(9.2);
  doc.setTextColor(242, 166, 90);
  doc.text(pdfSafeText(r.pdfSubtitle), marginX, subY);
  subY += 5;

  if (distrito) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(148, 163, 184);
    doc.text(pdfSafeText(distrito), marginX, subY);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(242, 166, 90);
  doc.text(
    pdfSafeText(`${activosCount}/${puntos.length} REFAM · ${personas.length} pers.`),
    pageWidth - marginX,
    11,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(203, 213, 225);
  doc.text(pdfSafeText(`${r.pdfDateLabel}: ${fechaTexto}`), pageWidth - marginX, 17.5, {
    align: 'right',
  });
  doc.text(
    pdfSafeText(`${visitadosCount} ${r.kpiVisitedLabel} · ${pendientesCount} ${r.kpiPendingLabel}`),
    pageWidth - marginX,
    22.5,
    { align: 'right' }
  );

  let currentY = headerHeight + 8;

  // Section 1: REFAM Homes / Points
  const sortedPuntos = [...puntos].sort((a, b) => a.nombre.localeCompare(b.nombre, lang));
  const puntoById = new Map<string, RefamPunto>();
  const personasCountByPunto = new Map<string, number>();
  puntos.forEach((pt) => {
    puntoById.set(pt.id, pt);
    personasCountByPunto.set(pt.id, 0);
  });
  personas.forEach((per) => {
    if (personasCountByPunto.has(per.puntoRefamId)) {
      personasCountByPunto.set(
        per.puntoRefamId,
        (personasCountByPunto.get(per.puntoRefamId) || 0) + 1
      );
    }
  });

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(pdfSafeText(`${r.pdfPointsSection} (${sortedPuntos.length})`), marginX, currentY);

  const pointsBody = sortedPuntos.map((pt, idx) => {
    const addrZone = [pt.direccion, pt.zonaBarrio].filter(Boolean).join(' · ') || '—';
    const teamText =
      pt.equipoEvangelismo.length > 0 ? pt.equipoEvangelismo.join(', ') : r.noTeamAssigned;
    const pCount = personasCountByPunto.get(pt.id) || 0;
    const mCount = pt.reuniones.length;
    const statusLabel = pt.estado === 'activa' ? r.statusActive : r.statusPaused;
    return [
      String(idx + 1),
      pdfSafeText(pt.nombre),
      pdfSafeText(addrZone),
      pdfSafeText(pt.diaHora || '—'),
      pdfSafeText(teamText),
      String(pCount),
      String(mCount),
      pdfSafeText(statusLabel),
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
        pdfSafeText(r.pdfColPoint),
        pdfSafeText(r.pdfColAddressZone),
        pdfSafeText(r.pdfColDayTime),
        pdfSafeText(r.pdfColTeam),
        pdfSafeText(r.pdfColParticipants),
        pdfSafeText(r.pdfColMeetings),
        pdfSafeText(r.pdfColStatus),
      ],
    ],
    body:
      pointsBody.length > 0
        ? pointsBody
        : [['—', pdfSafeText(r.emptyPointsTitle), '—', '—', '—', '0', '0', '—']],
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 8.2,
      cellPadding: 2.4,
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
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 32, fontStyle: 'bold' },
      2: { cellWidth: 40 },
      3: { cellWidth: 25 },
      4: { cellWidth: 'auto' },
      5: { cellWidth: 11, halign: 'center' },
      6: { cellWidth: 11, halign: 'center' },
      7: { cellWidth: 16, halign: 'center' },
    },
  });

  const docWithTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  currentY = (docWithTable.lastAutoTable?.finalY || 72) + 9;
  if (currentY > pageHeight - 40) {
    doc.addPage();
    currentY = 18;
  }

  // Section 2: Linked Participants & Visit Control
  const sortedPersonas = [...personas].sort((a, b) => a.nombre.localeCompare(b.nombre, lang));

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(pdfSafeText(`${r.pdfPeopleSection} (${sortedPersonas.length})`), marginX, currentY);

  const peopleBody = sortedPersonas.map((per, idx) => {
    const pt = puntoById.get(per.puntoRefamId);
    const ptName = pt ? pt.nombre : '—';
    const teamStr =
      pt && pt.equipoEvangelismo.length > 0 ? pt.equipoEvangelismo.join(', ') : '—';
    const addrParts = [per.direccion || pt?.direccion, per.zonaBarrio || pt?.zonaBarrio].filter(
      Boolean
    );
    const totalVisits = per.historialVisitas.length;
    const visitsStr =
      totalVisits === 0 ? r.badgeUnvisited : `${r.badgeVisitedPrefix} (${totalVisits})`;
    const lastDate = getUltimaVisitaFecha(per);
    const lastVisitStr = lastDate ? formatLocalizedDate(lastDate, lang, false) : '—';

    return [
      String(idx + 1),
      pdfSafeText(per.nombre),
      pdfSafeText(per.telefono || '—'),
      pdfSafeText(addrParts.join(' · ') || '—'),
      pdfSafeText(ptName),
      pdfSafeText(teamStr),
      pdfSafeText(visitsStr),
      pdfSafeText(lastVisitStr),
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
        pdfSafeText(r.pdfColPerson),
        pdfSafeText(r.pdfColPhone),
        pdfSafeText(r.pdfColAddressZone),
        pdfSafeText(r.pdfColPoint),
        pdfSafeText(r.pdfColTeam),
        pdfSafeText(r.pdfColVisits),
        pdfSafeText(r.pdfColLastVisit),
      ],
    ],
    body:
      peopleBody.length > 0
        ? peopleBody
        : [['—', pdfSafeText(r.emptyPeopleTitle), '—', '—', '—', '—', '—', '—']],
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 8.0,
      cellPadding: 2.3,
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
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 28, fontStyle: 'bold' },
      2: { cellWidth: 21 },
      3: { cellWidth: 32 },
      4: { cellWidth: 27 },
      5: { cellWidth: 'auto' },
      6: { cellWidth: 21, halign: 'center' },
      7: { cellWidth: 22, halign: 'center' },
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
    doc.text(pdfSafeText(`${nombreIglesia} · REFAM`), marginX, pageHeight - 6.5);
    doc.text(
      pdfSafeText(`${r.pdfPageWord} ${i} ${r.pdfOfWord} ${totalPages}`),
      pageWidth - marginX,
      pageHeight - 6.5,
      { align: 'right' }
    );
  }

  const fileName = `refam-operativo-${hoy}.pdf`;
  doc.save(fileName);
  return fileName;
}
