import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PerfilIglesia, RegistroAsistencia } from '../types';
import { formatFechaLarga, getTodayMadridISO } from './dates';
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

export interface ExportRegistrosPdfOptions {
  registros: RegistroAsistencia[];
  perfil?: PerfilIglesia;
}

/**
 * Generates and downloads a multi-page PDF report of attendance records by service/meeting.
 */
export function exportRegistrosPdf({
  registros,
  perfil = DEFAULT_PERFIL_IGLESIA,
}: ExportRegistrosPdfOptions): string {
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
  const fechaTexto = pdfSafeText(formatFechaLarga(hoy));

  const sorted = [...registros].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const totalReuniones = sorted.length;
  const sumaAsistencia = sorted.reduce((acc, r) => acc + (r.total || 0), 0);
  const promedio = totalReuniones > 0 ? Math.round(sumaAsistencia / totalReuniones) : 0;
  const maxima = sorted.reduce((max, r) => Math.max(max, r.total || 0), 0);

  const tituloPdf = pdfSafeText(`Registro de Asistencia · ${nombreIglesia}`);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  const maxTitleWidth = pageWidth - marginX * 2 - 58;
  const titleLines = doc.splitTextToSize(tituloPdf, maxTitleWidth) as string[];
  const extraLines = (distrito ? 1 : 0) + 1;
  const headerHeight = Math.max(30, 12 + titleLines.length * 5.8 + extraLines * 5.2);

  // Dark header banner matching church reports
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
  doc.text(pdfSafeText('Historial de asistencia por reunión · Comité de Ujieres'), marginX, subY);

  if (distrito) {
    subY += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(203, 213, 225);
    doc.text(pdfSafeText(distrito), marginX, subY);
  }

  // Top-right KPI pill in header
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(fechaTexto, pageWidth - marginX, 11, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(242, 166, 90);
  doc.text(
    pdfSafeText(`${totalReuniones} reuniones · Promedio ${promedio}`),
    pageWidth - marginX,
    18,
    { align: 'right' }
  );

  // Summary strip
  let cursorY = headerHeight + 7;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, cursorY, pageWidth - marginX * 2, 15, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(30, 41, 59);
  doc.text(
    pdfSafeText(
      `Reuniones registradas: ${totalReuniones}    |    Promedio: ${promedio} personas    |    Asistencia máxima: ${maxima} personas`
    ),
    marginX + 4,
    cursorY + 9.2
  );

  cursorY += 20;

  const bodyRows = sorted.map((reg) => {
    const detalle =
      reg.modo === 'grupos' && reg.grupos
        ? Object.entries(reg.grupos)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' · ')
        : 'Conteo general';
    return [
      pdfSafeText(formatFechaLarga(reg.fecha)),
      String(reg.total),
      pdfSafeText(detalle),
      pdfSafeText(reg.tipoCulto || 'Sin especificar'),
      pdfSafeText(reg.nota || '—'),
    ];
  });

  autoTable(doc, {
    startY: cursorY,
    head: [['Fecha', 'Total', 'Desglose por grupos', 'Tipo de culto', 'Nota']],
    body: bodyRows.length > 0 ? bodyRows : [['—', '0', '—', 'Sin registros', '—']],
    margin: { left: marginX, right: marginX, bottom: 16 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.6,
      cellPadding: 2.6,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.8,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 34 },
      1: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
      2: { cellWidth: 46 },
      3: { cellWidth: 42 },
      4: { cellWidth: 'auto' },
    },
  });

  // Page footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      pdfSafeText(`${nombreIglesia} · Registro por reunión`),
      marginX,
      pageHeight - 8
    );
    doc.text(
      `Página ${i} de ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  const slug = nombreIglesia
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const fileName = `asistencia-${slug || 'iglesia'}-${hoy}.pdf`;
  doc.save(fileName);
  return fileName;
}
