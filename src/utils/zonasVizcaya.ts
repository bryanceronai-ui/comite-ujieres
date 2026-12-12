import { CategoriaPersona, Simpatizante, ZonaVizcaya } from '../types';
import { getTodayMadridISO } from './dates';

export const UNASSIGNED_ZONE_NAME = 'Sin zona asignada';
export const UNASSIGNED_ZONE_COLOR = '#64748B';

export const ZONE_COLOR_PALETTE: string[] = [
  '#DC2626', // Red
  '#2563EB', // Blue
  '#059669', // Emerald
  '#D97706', // Amber
  '#7C3AED', // Violet
  '#0D9488', // Teal
  '#E11D48', // Rose
  '#4F46E5', // Indigo
  '#0284C7', // Sky
  '#EA580C', // Orange
  '#65A30D', // Lime
  '#9333EA', // Purple
];

/**
 * Default zone catalog with assigned colors. Users can edit any zone color or
 * auto-detect new municipalities/zones from street addresses.
 */
export const DEFAULT_ZONAS_EUROPA: ZonaVizcaya[] = [
  {
    id: 'zona-bilbao',
    nombre: 'Bilbao',
    municipios: ['Bilbao', 'Centro', 'Deusto', 'Santutxu', 'Rekalde'],
    color: '#DC2626',
  },
  {
    id: 'zona-barakaldo',
    nombre: 'Barakaldo',
    municipios: ['Barakaldo', 'Cruces', 'Lutxana', 'Retuerto'],
    color: '#2563EB',
  },
  {
    id: 'zona-sestao',
    nombre: 'Sestao',
    municipios: ['Sestao'],
    color: '#059669',
  },
  {
    id: 'zona-portugalete',
    nombre: 'Portugalete',
    municipios: ['Portugalete'],
    color: '#D97706',
  },
  {
    id: 'zona-santurtzi',
    nombre: 'Santurtzi',
    municipios: ['Santurtzi'],
    color: '#7C3AED',
  },
];

// Keep export alias so all existing imports stay valid
export const DEFAULT_ZONAS_VIZCAYA = DEFAULT_ZONAS_EUROPA;

export const CATEGORIA_PERSONA_LABELS: Record<CategoriaPersona, string> = {
  hermanos: 'Hermanos',
  amigos: 'Amigos',
  visitas: 'Visitas',
};

export const CATEGORIA_PERSONA_SINGULAR: Record<CategoriaPersona, string> = {
  hermanos: 'Hermano/a',
  amigos: 'Amigo/a',
  visitas: 'Visita',
};

export function getPersonCategoria(person: Pick<Simpatizante, 'categoria'>): CategoriaPersona {
  if (
    person.categoria === 'hermanos' ||
    person.categoria === 'amigos' ||
    person.categoria === 'visitas'
  ) {
    return person.categoria;
  }
  return 'visitas';
}

/**
 * Normalizes a zone or municipality string for deduplication:
 * trims, collapses spaces, removes diacritics, and lowercases.
 */
export function normalizeZoneKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Formats a user-entered or detected zone into a clean display label.
 */
export function formatZoneDisplayName(value: string): string {
  const cleaned = value.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  // If user wrote all-lowercase or ALL-CAPS, normalize cleanly to Title Case
  const isAllLower = cleaned === cleaned.toLowerCase();
  const isAllUpper = cleaned === cleaned.toUpperCase();
  if (isAllLower || isAllUpper) {
    const minorWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'en', 'o']);
    return cleaned
      .toLowerCase()
      .split(' ')
      .map((word, idx) => {
        if (idx > 0 && minorWords.has(word)) return word;
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ');
  }
  return cleaned;
}

export function pickNextZoneColor(existingZones: ZonaVizcaya[]): string {
  const used = new Set(
    existingZones
      .map((z) => (z.color || '').trim().toUpperCase())
      .filter(Boolean)
  );
  const unused = ZONE_COLOR_PALETTE.find((hex) => !used.has(hex.toUpperCase()));
  if (unused) return unused;
  return ZONE_COLOR_PALETTE[existingZones.length % ZONE_COLOR_PALETTE.length];
}

export function getContrastTextColor(hexColor: string): '#FFFFFF' | '#0F172A' {
  const clean = hexColor.replace('#', '').trim();
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#FFFFFF';
  // Relative luminance (sRGB approximation)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}

export function hexToRgbTuple(hexColor: string): [number, number, number] {
  const clean = hexColor.replace('#', '').trim();
  if (clean.length !== 6) return [100, 116, 139];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return [100, 116, 139];
  return [r, g, b];
}

export function formatDireccionCompleta(
  person: Pick<Simpatizante, 'direccion' | 'piso' | 'puerta'>
): string {
  const calle = (person.direccion || '').trim();
  const piso = (person.piso || '').trim();
  const puerta = (person.puerta || '').trim();
  const pisoPuerta = [piso, puerta].filter(Boolean).join(' ');
  if (calle && pisoPuerta) return `${calle} · ${pisoPuerta}`;
  return calle || pisoPuerta || '';
}

export function resolvePersonZonaId(
  person: Pick<Simpatizante, 'zonaId' | 'municipio' | 'direccion'>,
  zonas: ZonaVizcaya[]
): string | null {
  if (person.zonaId && zonas.some((z) => z.id === person.zonaId)) {
    return person.zonaId;
  }
  const munKey = person.municipio ? normalizeZoneKey(person.municipio) : '';
  if (munKey) {
    const exactByName = zonas.find((z) => normalizeZoneKey(z.nombre) === munKey);
    if (exactByName) return exactByName.id;
    const bySub = zonas.find((z) =>
      z.municipios.some((m) => normalizeZoneKey(m) === munKey)
    );
    if (bySub) return bySub.id;
  }
  const searchKey = normalizeZoneKey(`${person.municipio || ''} ${person.direccion || ''}`);
  if (!searchKey) return null;
  for (const zona of zonas) {
    const zKey = normalizeZoneKey(zona.nombre);
    if (zKey.length > 2 && searchKey.includes(zKey)) {
      return zona.id;
    }
    for (const mun of zona.municipios) {
      const mKey = normalizeZoneKey(mun);
      if (mKey.length > 2 && searchKey.includes(mKey)) {
        return zona.id;
      }
    }
  }
  return null;
}

export function resolvePersonMunicipio(
  person: Pick<Simpatizante, 'zonaId' | 'municipio' | 'direccion'>,
  zonas: ZonaVizcaya[]
): string {
  if (person.municipio && person.municipio.trim()) {
    return person.municipio.trim();
  }
  if (person.zonaId) {
    const z = zonas.find((item) => item.id === person.zonaId);
    if (z) return z.nombre;
  }
  return '';
}

export function resolveZoneDisplayAndColor(
  person: Pick<Simpatizante, 'zonaId' | 'municipio' | 'direccion'>,
  zonas: ZonaVizcaya[],
  unassignedLabel = UNASSIGNED_ZONE_NAME
): { zonaId: string | null; nombre: string; color: string; isUnassigned: boolean } {
  const zId = resolvePersonZonaId(person, zonas);
  if (zId) {
    const z = zonas.find((item) => item.id === zId);
    if (z) {
      return {
        zonaId: z.id,
        nombre: z.nombre,
        color: z.color || ZONE_COLOR_PALETTE[0],
        isUnassigned: false,
      };
    }
  }
  return {
    zonaId: null,
    nombre: unassignedLabel,
    color: UNASSIGNED_ZONE_COLOR,
    isUnassigned: true,
  };
}

/**
 * Ensures a zone name exists in the zone catalog (matching case & accent-insensitively)
 * and returns both the matched/created zone and the updated catalog.
 */
export function ensureNormalizedZoneInCatalog(
  rawZoneName: string,
  zonas: ZonaVizcaya[]
): { zone: ZonaVizcaya; nextZones: ZonaVizcaya[]; created: boolean } | null {
  const display = formatZoneDisplayName(rawZoneName);
  const key = normalizeZoneKey(display);
  if (
    !key ||
    key === normalizeZoneKey(UNASSIGNED_ZONE_NAME) ||
    key === 'sin zona detectada' ||
    key === 'sin especificar' ||
    key === 'sin zona'
  ) {
    return null;
  }
  const existing = zonas.find(
    (z) =>
      normalizeZoneKey(z.nombre) === key ||
      z.municipios.some((m) => normalizeZoneKey(m) === key)
  );
  if (existing) {
    return { zone: existing, nextZones: zonas, created: false };
  }
  const color = pickNextZoneColor(zonas);
  const createdZone: ZonaVizcaya = {
    id: `zona_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    nombre: display,
    municipios: [display],
    color,
  };
  return {
    zone: createdZone,
    nextZones: [...zonas, createdZone],
    created: true,
  };
}

export interface DetectedZoneAddressResult {
  ok: boolean;
  zoneName?: string;
  source: 'online' | 'offline' | 'not-found';
}

/**
 * Resolves municipality/zone name from a manually entered street address using
 * OpenStreetMap Nominatim over HTTPS. Falls back gracefully if offline or not found.
 */
export async function detectZoneFromAddressOnline(
  direccion: string,
  ciudadContext = '',
  lang = 'es'
): Promise<DetectedZoneAddressResult> {
  const cleanDir = direccion.trim();
  if (!cleanDir) {
    return { ok: false, source: 'not-found' };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, source: 'offline' };
  }

  const queryParts = [cleanDir];
  const cleanCity = ciudadContext.trim();
  if (cleanCity && !normalizeZoneKey(cleanDir).includes(normalizeZoneKey(cleanCity))) {
    queryParts.push(cleanCity);
  }
  const query = queryParts.join(', ');

  const trySearch = async (q: string): Promise<string | undefined> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(
        q
      )}&accept-language=${encodeURIComponent(lang)}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return undefined;
      const results = (await res.json()) as Array<{
        address?: {
          city?: string;
          town?: string;
          village?: string;
          municipality?: string;
          suburb?: string;
          city_district?: string;
          county?: string;
        };
      }>;
      const addr = results[0]?.address;
      if (!addr) return undefined;
      return (
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.city_district ||
        addr.suburb ||
        addr.county ||
        undefined
      );
    } catch {
      return undefined;
    } finally {
      window.clearTimeout(timer);
    }
  };

  // First try exact query; if city context was appended and failed, try raw address too
  let detected = await trySearch(query);
  if (!detected && cleanCity) {
    detected = await trySearch(cleanDir);
  }

  if (detected) {
    return {
      ok: true,
      zoneName: formatZoneDisplayName(detected),
      source: 'online',
    };
  }
  return { ok: false, source: 'not-found' };
}

/**
 * Largest-remainder (Hare-Niemeyer) integer percentages so sector percentages
 * always sum cleanly to 100% when total > 0, with zero rounding drift.
 */
export function computeExactPercentages(counts: number[]): number[] {
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (total <= 0) return counts.map(() => 0);

  const exact = counts.map((n) => (n / total) * 100);
  const floored = exact.map((val) => Math.floor(val));
  let remainder = 100 - floored.reduce((s, n) => s + n, 0);

  const order = exact
    .map((val, idx) => ({ idx, frac: val - floored[idx], count: counts[idx] }))
    .sort((a, b) => b.frac - a.frac || b.count - a.count);

  for (let i = 0; i < order.length && remainder > 0; i += 1) {
    if (order[i].count > 0) {
      floored[order[i].idx] += 1;
      remainder -= 1;
    }
  }
  return floored;
}

export function buildPersonasUbicacionTxt(
  personas: Simpatizante[],
  zonas: ZonaVizcaya[],
  nombreIglesia: string,
  locale = 'es'
): string {
  const hoy = getTodayMadridISO();
  const grouped = new Map<string, Simpatizante[]>();
  zonas.forEach((z) => grouped.set(z.id, []));
  const sinZona: Simpatizante[] = [];

  personas.forEach((p) => {
    const zId = resolvePersonZonaId(p, zonas);
    if (zId && grouped.has(zId)) {
      grouped.get(zId)!.push(p);
    } else {
      sinZona.push(p);
    }
  });

  const sortedZones = [...zonas].sort((a, b) => {
    const diff = (grouped.get(b.id)?.length || 0) - (grouped.get(a.id)?.length || 0);
    if (diff !== 0) return diff;
    return a.nombre.localeCompare(b.nombre, locale);
  });

  const allEntries: { nombre: string; list: Simpatizante[] }[] = [
    ...sortedZones.map((z) => ({ nombre: z.nombre, list: grouped.get(z.id) || [] })),
  ];
  if (sinZona.length > 0) {
    allEntries.push({ nombre: UNASSIGNED_ZONE_NAME, list: sinZona });
  }
  const pcts = computeExactPercentages(allEntries.map((e) => e.list.length));

  const lines: string[] = [
    `CENSO GEOGRÁFICO DE HERMANOS - ${nombreIglesia.toUpperCase()}`,
    `Fecha de exportación: ${hoy}`,
    `Total: ${personas.length} hermanos`,
    '',
    '============================================================',
    'RESUMEN POR ZONAS',
    '============================================================',
  ];

  allEntries.forEach((entry, idx) => {
    lines.push(`- ${entry.nombre}: ${entry.list.length} (${pcts[idx] || 0}%)`);
  });

  lines.push('');
  lines.push('============================================================');
  lines.push('LISTADO DE HERMANOS');
  lines.push('============================================================');

  const sortedPeople = [...personas].sort((a, b) => a.nombre.localeCompare(b.nombre, locale));
  sortedPeople.forEach((p, idx) => {
    const zInfo = resolveZoneDisplayAndColor(p, zonas);
    const dir = formatDireccionCompleta(p) || '—';
    const tel = p.telefono?.trim() || '—';
    lines.push(`${idx + 1}. ${p.nombre} | Dirección: ${dir} | Tel: ${tel} | Zona: ${zInfo.nombre}`);
  });

  return lines.join('\n');
}

export function downloadPersonasTxt(
  personas: Simpatizante[],
  zonas: ZonaVizcaya[],
  nombreIglesia: string,
  locale = 'es'
): void {
  const content = buildPersonasUbicacionTxt(personas, zonas, nombreIglesia, locale);
  const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `censo-hermanos-${getTodayMadridISO()}.txt`;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
