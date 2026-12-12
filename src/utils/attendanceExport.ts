import html2canvas from 'html2canvas-pro';
import { PerfilIglesia, RegistroAsistencia } from '../types';
import { formatFechaLarga } from './dates';
import {
  DEFAULT_PERFIL_IGLESIA,
  getDistritoIglesia,
  getNombreIglesiaCompleto,
} from './storage';

export interface AttendanceExportLabels {
  appTitle: string;
  reportTitle: string;
  dateLabel: string;
  cultLabel: string;
  totalLabel: string;
  noteLabel: string;
  pastorLabel: string;
  unspecifiedLabel: string;
  attendeesFallbackLabel: string;
}

export function downloadBlobFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function waitForImagesLoaded(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 2000);
        img.addEventListener(
          'load',
          () => {
            clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
        img.addEventListener(
          'error',
          () => {
            clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
      });
    })
  );
}

function buildReportCardElement(
  registro: RegistroAsistencia,
  perfil: PerfilIglesia,
  labels: AttendanceExportLabels
): HTMLDivElement {
  const nombreIglesia = getNombreIglesiaCompleto(perfil);
  const distritoIglesia = getDistritoIglesia(perfil);
  const pastorNombre = (perfil.pastor || '').trim();
  const churchLine = [nombreIglesia, distritoIglesia].filter(Boolean).join(' · ');

  const fechaTexto = formatFechaLarga(registro.fecha);
  const cultoTexto =
    registro.tipoCulto && registro.tipoCulto !== 'Sin especificar'
      ? registro.tipoCulto
      : labels.unspecifiedLabel;

  const gruposEntries =
    registro.modo === 'grupos' && registro.grupos && Object.keys(registro.grupos).length > 0
      ? Object.entries(registro.grupos)
      : [[labels.attendeesFallbackLabel, registro.total] as [string, number]];

  // Colors
  const bgPage = '#0b1428';
  const bgCard = '#111c36';
  const borderMain = '#243356';
  const borderSoft = '#31426b';
  const accentColor = '#F2A65A';
  const totalColor = '#FFD84D';
  const textPrimary = '#ffffff';
  const textSecondary = '#a8b5cf';
  const textMuted = '#7f8ea8';
  const badgeBg = 'rgba(242, 166, 90, 0.16)';
  const badgeBorder = 'rgba(242, 166, 90, 0.45)';
  const badgeText = '#F2A65A';

  const root = document.createElement('div');
  Object.assign(root.style, {
    width: '920px',
    backgroundColor: bgPage,
    color: textPrimary,
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    borderRadius: '24px',
    border: `2px solid ${borderMain}`,
    overflow: 'hidden',
    boxSizing: 'border-box',
  });

  // Top accent bar
  const topBar = document.createElement('div');
  Object.assign(topBar.style, {
    height: '10px',
    width: '100%',
    background: 'linear-gradient(90deg, #F2A65A 0%, #FFD84D 100%)',
  });
  root.appendChild(topBar);

  const inner = document.createElement('div');
  Object.assign(inner.style, {
    padding: '44px 48px 40px 48px',
    boxSizing: 'border-box',
  });
  root.appendChild(inner);

  // Header row
  const header = document.createElement('div');
  Object.assign(header.style, {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '24px',
    paddingBottom: '26px',
    borderBottom: `2px solid ${borderMain}`,
  });

  const headerLeft = document.createElement('div');
  Object.assign(headerLeft.style, {
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    minWidth: '0',
    flex: '1',
  });

  if (perfil.logoDataUrl) {
    const logoWrap = document.createElement('div');
    Object.assign(logoWrap.style, {
      width: '86px',
      height: '86px',
      borderRadius: '9999px',
      backgroundColor: '#162344',
      border: `2px solid ${borderMain}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '6px',
      flexShrink: '0',
      boxSizing: 'border-box',
    });
    const img = document.createElement('img');
    img.src = perfil.logoDataUrl;
    img.alt = nombreIglesia;
    Object.assign(img.style, {
      width: '100%',
      height: '100%',
      objectFit: 'contain',
      display: 'block',
    });
    logoWrap.appendChild(img);
    headerLeft.appendChild(logoWrap);
  }

  const headerTitles = document.createElement('div');
  Object.assign(headerTitles.style, { minWidth: '0', flex: '1' });

  const titleEl = document.createElement('div');
  titleEl.textContent = labels.reportTitle;
  Object.assign(titleEl.style, {
    fontSize: '34px',
    fontWeight: '800',
    lineHeight: '1.15',
    color: textPrimary,
    letterSpacing: '-0.02em',
  });
  headerTitles.appendChild(titleEl);

  if (churchLine) {
    const churchEl = document.createElement('div');
    churchEl.textContent = churchLine;
    Object.assign(churchEl.style, {
      marginTop: '6px',
      fontSize: '20px',
      fontWeight: '600',
      color: accentColor,
      lineHeight: '1.25',
    });
    headerTitles.appendChild(churchEl);
  }

  if (pastorNombre) {
    const pastorEl = document.createElement('div');
    pastorEl.textContent = `${labels.pastorLabel}: ${pastorNombre}`;
    Object.assign(pastorEl.style, {
      marginTop: '4px',
      fontSize: '17px',
      fontWeight: '500',
      color: textSecondary,
    });
    headerTitles.appendChild(pastorEl);
  }

  headerLeft.appendChild(headerTitles);
  header.appendChild(headerLeft);

  // Badge on right
  const badge = document.createElement('div');
  badge.textContent = labels.appTitle;
  Object.assign(badge.style, {
    backgroundColor: badgeBg,
    border: `1.5px solid ${badgeBorder}`,
    color: badgeText,
    padding: '10px 18px',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '700',
    whiteSpace: 'nowrap',
    flexShrink: '0',
  });
  header.appendChild(badge);
  inner.appendChild(header);

  // Meta grid (Date + Service Type)
  const metaGrid = document.createElement('div');
  Object.assign(metaGrid.style, {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '18px',
    marginTop: '26px',
  });

  const makeMetaBox = (label: string, value: string) => {
    const box = document.createElement('div');
    Object.assign(box.style, {
      backgroundColor: bgCard,
      border: `1.5px solid ${borderMain}`,
      borderRadius: '14px',
      padding: '16px 20px',
    });
    const lbl = document.createElement('div');
    lbl.textContent = label.toUpperCase();
    Object.assign(lbl.style, {
      fontSize: '13px',
      fontWeight: '700',
      letterSpacing: '0.06em',
      color: textMuted,
    });
    const val = document.createElement('div');
    val.textContent = value;
    Object.assign(val.style, {
      marginTop: '6px',
      fontSize: '21px',
      fontWeight: '700',
      color: textPrimary,
      lineHeight: '1.25',
    });
    box.appendChild(lbl);
    box.appendChild(val);
    return box;
  };

  metaGrid.appendChild(makeMetaBox(labels.dateLabel, fechaTexto));
  metaGrid.appendChild(makeMetaBox(labels.cultLabel, cultoTexto));
  inner.appendChild(metaGrid);

  // Breakdown Card
  const card = document.createElement('div');
  Object.assign(card.style, {
    marginTop: '22px',
    backgroundColor: bgCard,
    border: `1.5px solid ${borderMain}`,
    borderRadius: '18px',
    padding: '28px 30px',
  });

  const rowsWrap = document.createElement('div');
  Object.assign(rowsWrap.style, {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  });

  gruposEntries.forEach(([groupLabel, count]) => {
    const row = document.createElement('div');
    Object.assign(row.style, {
      display: 'flex',
      alignItems: 'baseline',
      gap: '14px',
      fontSize: '24px',
      fontWeight: '600',
      color: textPrimary,
    });

    const nameSpan = document.createElement('span');
    nameSpan.textContent = groupLabel;
    nameSpan.style.flexShrink = '0';

    const dots = document.createElement('span');
    Object.assign(dots.style, {
      flex: '1',
      borderBottom: `2px dotted ${borderSoft}`,
    });

    const valSpan = document.createElement('span');
    valSpan.textContent = String(count);
    Object.assign(valSpan.style, {
      flexShrink: '0',
      fontFamily: "'JetBrains Mono', ui-monospace, monospace",
      fontSize: '28px',
      fontWeight: '700',
      color: textPrimary,
    });

    row.appendChild(nameSpan);
    row.appendChild(dots);
    row.appendChild(valSpan);
    rowsWrap.appendChild(row);
  });

  card.appendChild(rowsWrap);

  const divider = document.createElement('div');
  Object.assign(divider.style, {
    margin: '22px 0 18px 0',
    borderTop: `2px solid ${borderMain}`,
  });
  card.appendChild(divider);

  // Total row
  const totalRow = document.createElement('div');
  Object.assign(totalRow.style, {
    display: 'flex',
    alignItems: 'baseline',
    gap: '14px',
  });

  const totalLbl = document.createElement('span');
  totalLbl.textContent = labels.totalLabel;
  Object.assign(totalLbl.style, {
    fontSize: '30px',
    fontWeight: '800',
    color: totalColor,
    flexShrink: '0',
  });

  const totalDots = document.createElement('span');
  Object.assign(totalDots.style, {
    flex: '1',
    borderBottom: '2px dotted rgba(255, 216, 77, 0.45)',
  });

  const totalNum = document.createElement('span');
  totalNum.textContent = String(registro.total);
  Object.assign(totalNum.style, {
    fontFamily: "'JetBrains Mono', ui-monospace, monospace",
    fontSize: '42px',
    fontWeight: '800',
    color: totalColor,
    flexShrink: '0',
  });

  totalRow.appendChild(totalLbl);
  totalRow.appendChild(totalDots);
  totalRow.appendChild(totalNum);
  card.appendChild(totalRow);
  inner.appendChild(card);

  // Note block if present
  if (registro.nota && registro.nota.trim()) {
    const noteBox = document.createElement('div');
    Object.assign(noteBox.style, {
      marginTop: '18px',
      backgroundColor: bgCard,
      border: `1.5px solid ${borderMain}`,
      borderRadius: '14px',
      padding: '16px 20px',
    });
    const noteTitle = document.createElement('div');
    noteTitle.textContent = labels.noteLabel.toUpperCase();
    Object.assign(noteTitle.style, {
      fontSize: '12px',
      fontWeight: '700',
      letterSpacing: '0.06em',
      color: textMuted,
    });
    const noteVal = document.createElement('div');
    noteVal.textContent = registro.nota.trim();
    Object.assign(noteVal.style, {
      marginTop: '6px',
      fontSize: '19px',
      lineHeight: '1.4',
      color: textSecondary,
    });
    noteBox.appendChild(noteTitle);
    noteBox.appendChild(noteVal);
    inner.appendChild(noteBox);
  }

  // Footer
  const footer = document.createElement('div');
  Object.assign(footer.style, {
    marginTop: '26px',
    paddingTop: '18px',
    borderTop: `1px solid ${borderMain}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '15px',
    color: textMuted,
  });
  const footerLeft = document.createElement('span');
  footerLeft.textContent = [labels.appTitle, nombreIglesia].filter(Boolean).join(' · ');
  const footerRight = document.createElement('span');
  footerRight.textContent = registro.fecha;
  footerRight.style.fontFamily = "'JetBrains Mono', ui-monospace, monospace";
  footer.appendChild(footerLeft);
  footer.appendChild(footerRight);
  inner.appendChild(footer);

  return root;
}

export interface ExportAttendanceResult {
  file: File;
  fileName: string;
}

export async function generateAndDownloadAttendanceReport(
  registro: RegistroAsistencia,
  perfilIglesia: PerfilIglesia = DEFAULT_PERFIL_IGLESIA,
  labels: AttendanceExportLabels
): Promise<ExportAttendanceResult> {
  const wrapper = document.createElement('div');
  Object.assign(wrapper.style, {
    position: 'fixed',
    left: '-99999px',
    top: '0',
    pointerEvents: 'none',
    opacity: '1',
    zIndex: '-1',
  });

  const cardEl = buildReportCardElement(registro, perfilIglesia, labels);
  wrapper.appendChild(cardEl);
  document.body.appendChild(wrapper);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await waitForImagesLoaded(wrapper);

    const canvas = await html2canvas(cardEl, {
      width: cardEl.offsetWidth,
      height: cardEl.offsetHeight,
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#0b1428',
    });

    const safeDate = (registro.fecha || 'asistencia').replace(/[^0-9a-zA-Z_-]/g, '-');
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    );
    if (!blob) {
      throw new Error('No se pudo generar la imagen PNG.');
    }
    const fileName = `asistencia-${safeDate}.png`;
    const file = new File([blob], fileName, { type: 'image/png' });
    downloadBlobFile(file, fileName);
    return { file, fileName };
  } finally {
    if (wrapper.parentNode) {
      wrapper.parentNode.removeChild(wrapper);
    }
  }
}
