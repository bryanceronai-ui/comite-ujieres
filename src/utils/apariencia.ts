import { AparienciaConfig, AppFontId } from '../types';

export const APARIENCIA_STORAGE_KEY = 'ipue_apariencia';

export interface FontOptionMeta {
  id: AppFontId;
  label: string;
  badge: string;
  fontFamily: string;
}

export const APP_FONT_OPTIONS: FontOptionMeta[] = [
  {
    id: 'inter',
    label: 'Inter (Predeterminada)',
    badge: 'Limpia y moderna',
    fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  },
  {
    id: 'roboto',
    label: 'Roboto',
    badge: 'Muy nítida en tablas',
    fontFamily: "'Roboto', 'Segoe UI', system-ui, sans-serif",
  },
  {
    id: 'poppins',
    label: 'Poppins',
    badge: 'Geométrica y amigable',
    fontFamily: "'Poppins', 'Segoe UI', system-ui, sans-serif",
  },
  {
    id: 'open-sans',
    label: 'Open Sans',
    badge: 'Máxima legibilidad',
    fontFamily: "'Open Sans', 'Segoe UI', system-ui, sans-serif",
  },
  {
    id: 'montserrat',
    label: 'Montserrat',
    badge: 'Títulos con presencia',
    fontFamily: "'Montserrat', 'Segoe UI', system-ui, sans-serif",
  },
  {
    id: 'lato',
    label: 'Lato',
    badge: 'Suave y equilibrada',
    fontFamily: "'Lato', 'Segoe UI', system-ui, sans-serif",
  },
];

export const FONT_SCALE_PRESETS: Array<{ value: number; label: string }> = [
  { value: 90, label: 'Pequeño' },
  { value: 100, label: 'Normal' },
  { value: 110, label: 'Grande' },
  { value: 120, label: 'Muy grande' },
];

export const DEFAULT_APARIENCIA_CONFIG: AparienciaConfig = {
  fontId: 'inter',
  fontScale: 100,
};

export function normalizeAparienciaConfig(raw: unknown): AparienciaConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_APARIENCIA_CONFIG };
  }
  const obj = raw as Partial<AparienciaConfig>;
  const validFont = APP_FONT_OPTIONS.some((f) => f.id === obj.fontId)
    ? (obj.fontId as AppFontId)
    : DEFAULT_APARIENCIA_CONFIG.fontId;
  const rawScale = typeof obj.fontScale === 'number' && Number.isFinite(obj.fontScale)
    ? Math.round(obj.fontScale)
    : DEFAULT_APARIENCIA_CONFIG.fontScale;
  const clampedScale = Math.min(125, Math.max(85, rawScale));
  return {
    fontId: validFont,
    fontScale: clampedScale,
  };
}

export function loadAparienciaConfig(): AparienciaConfig {
  try {
    const raw = localStorage.getItem(APARIENCIA_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APARIENCIA_CONFIG };
    return normalizeAparienciaConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APARIENCIA_CONFIG };
  }
}

export function saveAparienciaConfig(config: AparienciaConfig): AparienciaConfig {
  const normalized = normalizeAparienciaConfig(config);
  try {
    localStorage.setItem(APARIENCIA_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }
  applyAparienciaToDocument(normalized);
  return normalized;
}

export function getFontFamilyStack(fontId: AppFontId): string {
  return (
    APP_FONT_OPTIONS.find((f) => f.id === fontId)?.fontFamily ||
    APP_FONT_OPTIONS[0].fontFamily
  );
}

export function applyAparienciaToDocument(config: AparienciaConfig): void {
  if (typeof document === 'undefined') return;
  const normalized = normalizeAparienciaConfig(config);
  const root = document.documentElement;
  const fontStack = getFontFamilyStack(normalized.fontId);
  const scaleFactor = normalized.fontScale / 100;

  root.style.setProperty('--app-font-family', fontStack);
  root.style.setProperty('--app-font-scale', String(scaleFactor));
  root.classList.add('app-font-custom');
}
