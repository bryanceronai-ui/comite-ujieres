import { ReglaComiteEdad, SexoPersona, Simpatizante } from '../types';
import { calcularEdad, diasHastaCumpleanos, getTodayMadridISO } from './dates';

export const UNASSIGNED_COMITE_FILTER_ID = '__sin_comite_rango__';
export const UPCOMING_BIRTHDAYS_FILTER_ID = '__cumpleanos_proximos__';
export const UPCOMING_BIRTHDAYS_WINDOW_DAYS = 14;
export const UNASSIGNED_COMITE_COLOR = '#64748B';

export const COMMITTEE_COLOR_PALETTE: string[] = [
  '#059669', // Emerald
  '#10B981', // Green
  '#65A30D', // Lime
  '#0D9488', // Teal
  '#06B6D4', // Cyan
  '#0284C7', // Sky
  '#2563EB', // Blue
  '#3B82F6', // Royal Blue
  '#4F46E5', // Indigo
  '#7C3AED', // Violet
  '#9333EA', // Purple
  '#C026D3', // Fuchsia
  '#DB2777', // Pink
  '#E11D48', // Rose
  '#DC2626', // Red
  '#EA580C', // Orange
  '#D97706', // Amber
  '#F59E0B', // Gold
  '#CA8A04', // Yellow
  '#64748B', // Slate
];

export const DEFAULT_REGLAS_COMITE_EDAD: ReglaComiteEdad[] = [
  {
    id: 'comite_ninos',
    nombre: 'Escuela Dominical / Niños',
    edadMin: 0,
    edadMax: 11,
    sexo: 'todos',
    color: '#0284C7',
  },
  {
    id: 'comite_jovenes',
    nombre: 'Comité de Jóvenes',
    edadMin: 12,
    edadMax: 29,
    sexo: 'todos',
    color: '#059669',
  },
  {
    id: 'comite_mujeres_bien',
    nombre: 'Comité de Mujeres del Bien',
    edadMin: 30,
    edadMax: 59,
    sexo: 'femenino',
    color: '#9333EA',
  },
  {
    id: 'comite_caballeros',
    nombre: 'Comité de Caballeros',
    edadMin: 30,
    edadMax: 59,
    sexo: 'masculino',
    color: '#2563EB',
  },
];

export type UnassignedCommitteeReason =
  | 'matched'
  | 'manual'
  | 'no-birthday'
  | 'out-of-range'
  | 'missing-sex';

export interface ResolvedComiteAssignment {
  comiteId: string | null;
  regla: ReglaComiteEdad | null;
  edad: number | null;
  diasCumpleanos: number | null;
  isUnassigned: boolean;
  isManual: boolean;
  reason: UnassignedCommitteeReason;
}

/**
 * Evaluates a person's birthday + sex against configured age-range rules.
 * NEVER falls back to any default committee if out of range or missing data.
 */
export function resolveComiteAsignado(
  person: Pick<Simpatizante, 'fechaCumpleanos' | 'sexo' | 'comiteManualId'>,
  reglas: ReglaComiteEdad[],
  referenceISO: string = getTodayMadridISO()
): ResolvedComiteAssignment {
  const edad = calcularEdad(person.fechaCumpleanos, referenceISO);
  const diasCumpleanos = diasHastaCumpleanos(person.fechaCumpleanos, referenceISO);

  if (person.comiteManualId) {
    const manual = reglas.find((r) => r.id === person.comiteManualId);
    if (manual) {
      return {
        comiteId: manual.id,
        regla: manual,
        edad,
        diasCumpleanos,
        isUnassigned: false,
        isManual: true,
        reason: 'manual',
      };
    }
  }

  if (edad === null) {
    return {
      comiteId: null,
      regla: null,
      edad: null,
      diasCumpleanos,
      isUnassigned: true,
      isManual: false,
      reason: 'no-birthday',
    };
  }

  const inAgeRange = reglas.filter((r) => edad >= r.edadMin && edad <= r.edadMax);

  // Prioritize gender-specific match first, then gender-neutral ('todos' or undefined)
  const sexSpecificMatch = person.sexo
    ? inAgeRange.find((r) => r.sexo === person.sexo)
    : undefined;
  if (sexSpecificMatch) {
    return {
      comiteId: sexSpecificMatch.id,
      regla: sexSpecificMatch,
      edad,
      diasCumpleanos,
      isUnassigned: false,
      isManual: false,
      reason: 'matched',
    };
  }

  const generalMatch = inAgeRange.find((r) => !r.sexo || r.sexo === 'todos');
  if (generalMatch) {
    return {
      comiteId: generalMatch.id,
      regla: generalMatch,
      edad,
      diasCumpleanos,
      isUnassigned: false,
      isManual: false,
      reason: 'matched',
    };
  }

  const hasSexRestrictedRuleForAge = inAgeRange.some(
    (r) => r.sexo === 'femenino' || r.sexo === 'masculino'
  );

  return {
    comiteId: null,
    regla: null,
    edad,
    diasCumpleanos,
    isUnassigned: true,
    isManual: false,
    reason: !person.sexo && hasSexRestrictedRuleForAge ? 'missing-sex' : 'out-of-range',
  };
}

export function formatRuleRangeSummary(
  regla: ReglaComiteEdad,
  yearsWord: string,
  femaleWord: string,
  maleWord: string
): string {
  const base = `${regla.edadMin}–${regla.edadMax} ${yearsWord}`;
  if (regla.sexo === 'femenino') return `${base} · ${femaleWord}`;
  if (regla.sexo === 'masculino') return `${base} · ${maleWord}`;
  return base;
}

export function formatSexoLabel(
  sexo: SexoPersona | 'todos' | undefined,
  labels: { all: string; female: string; male: string }
): string {
  if (sexo === 'femenino') return labels.female;
  if (sexo === 'masculino') return labels.male;
  return labels.all;
}
