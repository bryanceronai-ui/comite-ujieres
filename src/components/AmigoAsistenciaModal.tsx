import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, Calendar, X } from 'lucide-react';
import { ReglaComiteEdad, Simpatizante, VisitaAmigoRegistro } from '../types';
import { UNASSIGNED_COMITE_COLOR } from '../utils/comitesEdad';
import {
  addDaysISO,
  formatFechaCorta,
  formatFechaLarga,
  getTodayMadridISO,
  parseISOParts,
} from '../utils/dates';
import { useI18n } from '../utils/i18n';
import { SIMPATIZANTES_EXT_I18N } from '../utils/simpatizantesI18n';

interface AmigoAsistenciaModalProps {
  person: Simpatizante | null;
  reglaComite: ReglaComiteEdad | null;
  onClose: () => void;
}

type GranularidadAsistencia = 'dia' | 'mes' | 'anio';
type RangoFiltro = '7' | '30' | '365' | 'all';

interface AggregatedBar {
  key: string;
  label: string;
  fullPeriodLabel: string;
  count: number;
  cultos: string[];
}

const MESES_LABEL = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function computeNiceMaxVisits(val: number): number {
  if (val <= 3) return Math.max(2, val + 1);
  if (val <= 10) return Math.ceil(val / 2) * 2;
  if (val <= 50) return Math.ceil(val / 5) * 5;
  return Math.ceil(val / 10) * 10;
}

function formatMonthPeriodLabel(ym: string): string {
  const [y, m] = ym.split('-').map((n) => parseInt(n, 10));
  const mes = MESES_LABEL[(m || 1) - 1] ?? 'ene';
  return `${mes} ${y || ''}`.trim();
}

export function extractRealVisitRecords(person: Simpatizante): VisitaAmigoRegistro[] {
  const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
  const rawList: VisitaAmigoRegistro[] = Array.isArray(person.historialVisitas)
    ? person.historialVisitas.filter((v) => v && isoPattern.test(v.fecha))
    : [];

  if (rawList.length > 0) {
    return [...rawList].sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  if (person.ultimaVisita && isoPattern.test(person.ultimaVisita)) {
    return [{ fecha: person.ultimaVisita }];
  }

  return [];
}

export const AmigoAsistenciaModal: React.FC<AmigoAsistenciaModalProps> = ({
  person,
  reglaComite,
  onClose,
}) => {
  const { t, lang } = useI18n();
  const ext = SIMPATIZANTES_EXT_I18N[lang] ?? SIMPATIZANTES_EXT_I18N.es;
  const hoy = getTodayMadridISO();

  const [granularidad, setGranularidad] = useState<GranularidadAsistencia>('dia');
  const [rango, setRango] = useState<RangoFiltro>('all');
  const [cultoFiltro, setCultoFiltro] = useState<string>('all');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [pinnedBarIdx, setPinnedBarIdx] = useState<number | null>(null);

  const realRecords = useMemo(() => {
    if (!person) return [];
    return extractRealVisitRecords(person);
  }, [person]);

  const availableCultos = useMemo(() => {
    const set = new Set<string>();
    realRecords.forEach((r) => {
      const clean = (r.tipoCulto || '').trim();
      if (clean && clean !== 'Sin especificar') {
        set.add(clean);
      }
    });
    return Array.from(set);
  }, [realRecords]);

  // Reset modal defaults cleanly when opening a new friend
  useEffect(() => {
    if (!person) return;
    setGranularidad('dia');
    setCultoFiltro('all');
    setHoveredBarIdx(null);
    setPinnedBarIdx(null);

    const records = extractRealVisitRecords(person);
    const start30 = addDaysISO(hoy, -29);
    const hasRecent30 = records.some((r) => r.fecha >= start30 && r.fecha <= hoy);
    setRango(hasRecent30 ? '30' : 'all');
  }, [person, hoy]);

  // Close on Escape key
  useEffect(() => {
    if (!person) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [person, onClose]);

  const filteredRecords = useMemo(() => {
    const startISO =
      rango === 'all' ? null : addDaysISO(hoy, -(parseInt(rango, 10) - 1));

    return realRecords.filter((rec) => {
      if (startISO && (rec.fecha < startISO || rec.fecha > hoy)) return false;
      if (cultoFiltro !== 'all' && (rec.tipoCulto || '').trim() !== cultoFiltro) {
        return false;
      }
      return true;
    });
  }, [realRecords, rango, hoy, cultoFiltro]);

  const bars: AggregatedBar[] = useMemo(() => {
    const map = new Map<
      string,
      { label: string; fullPeriodLabel: string; count: number; cultos: Set<string> }
    >();

    filteredRecords.forEach((rec) => {
      const { year, month } = parseISOParts(rec.fecha);
      let key = rec.fecha;
      let label = formatFechaCorta(rec.fecha);
      let fullPeriodLabel = formatFechaLarga(rec.fecha);

      if (granularidad === 'mes') {
        key = `${year}-${String(month).padStart(2, '0')}`;
        label = formatMonthPeriodLabel(key);
        fullPeriodLabel = label;
      } else if (granularidad === 'anio') {
        key = String(year);
        label = key;
        fullPeriodLabel = key;
      }

      const existing = map.get(key);
      const cultoClean = (rec.tipoCulto || '').trim();
      if (existing) {
        existing.count += 1;
        if (cultoClean) existing.cultos.add(cultoClean);
      } else {
        const cultos = new Set<string>();
        if (cultoClean) cultos.add(cultoClean);
        map.set(key, { label, fullPeriodLabel, count: 1, cultos });
      }
    });

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, val]) => ({
        key,
        label: val.label,
        fullPeriodLabel: val.fullPeriodLabel,
        count: val.count,
        cultos: Array.from(val.cultos),
      }));
  }, [filteredRecords, granularidad]);

  if (!person) return null;

  const maxCount = bars.reduce((m, b) => (b.count > m ? b.count : m), 0);
  const yMax = computeNiceMaxVisits(maxCount);
  const yTicks = [0, Math.round(yMax / 2), yMax];

  const svgWidth = 760;
  const svgHeight = 300;
  const padLeft = 44;
  const padRight = 22;
  const padTop = 32;
  const padBottom = 42;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const barCount = bars.length;
  const slotWidth = barCount > 0 ? plotWidth / barCount : plotWidth;
  const barWidth = Math.min(44, Math.max(16, slotWidth * 0.42));

  const visitUnit = person.visitas === 1 ? ext.visitSingular : ext.visitPlural;
  const activeBarIdx = hoveredBarIdx !== null ? hoveredBarIdx : pinnedBarIdx;
  const activeBar =
    activeBarIdx !== null && bars[activeBarIdx] ? bars[activeBarIdx] : null;
  const hasUntrackedVisits = person.visitas > realRecords.length;

  const handleGranularidadChange = (next: GranularidadAsistencia) => {
    setGranularidad(next);
    setHoveredBarIdx(null);
    setPinnedBarIdx(null);
    if (next === 'mes' && (rango === '7' || rango === '30')) {
      setRango('365');
    } else if (next === 'anio' && rango !== 'all') {
      setRango('all');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="amigo-asistencia-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#2d3340] bg-[#1a1d24] p-5 shadow-2xl sm:p-7">
        {/* Header: Friend name, committee & total registered visits */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <BarChart3 className="h-5 w-5 shrink-0 text-[#F2A65A]" />
              <h3
                id="amigo-asistencia-title"
                className="text-[22px] font-bold text-white sm:text-[24px]"
              >
                {person.nombre}
              </h3>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {reglaComite ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#2d3340] bg-[#14171d] px-3 py-1 text-[14px] font-semibold text-[#e6e8ec]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: reglaComite.color || '#059669' }}
                    aria-hidden="true"
                  />
                  <span>{reglaComite.nombre}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#2d3340] bg-[#12151b] px-3 py-1 text-[14px] font-medium text-[#b4bac6]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: UNASSIGNED_COMITE_COLOR }}
                    aria-hidden="true"
                  />
                  <span>{ext.unassignedCommitteeLabel}</span>
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2A65A]/40 bg-[#F2A65A]/12 px-3 py-1 font-mono-tabular text-[14px] font-semibold text-[#F2A65A]">
                {ext.totalVisitsLabel}: {person.visitas} {visitUnit}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2d3340] bg-[#14171d] text-[#9ca3b0] transition-colors hover:border-[#434c60] hover:text-white"
            aria-label={t('close')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filters Row: Día / Mes / Año + Ranges + Optional Cult Type */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#262b36] bg-[#14171d] p-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Granularity tabs */}
            <div
              className="inline-flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label={ext.attendanceHistoryTitle}
            >
              {(
                [
                  { id: 'dia', label: ext.byDayLabel },
                  { id: 'mes', label: ext.byMonthLabel },
                  { id: 'anio', label: ext.byYearLabel },
                ] as const
              ).map((tab) => {
                const active = granularidad === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleGranularidadChange(tab.id)}
                    className={`inline-flex h-[40px] items-center justify-center rounded-full border px-4 text-[15px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                        : 'border-[#2d3340] bg-[#1a1d24] text-[#b4bac6] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Time Range Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: '7', label: `7 ${t('daysSuffix')}` },
                  { id: '30', label: `30 ${t('daysSuffix')}` },
                  { id: '365', label: `365 ${t('daysSuffix')}` },
                  { id: 'all', label: ext.rangeAllLabel },
                ] as const
              ).map((r) => {
                const active = rango === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setRango(r.id);
                      setHoveredBarIdx(null);
                      setPinnedBarIdx(null);
                    }}
                    className={`inline-flex h-[36px] items-center justify-center rounded-full border px-3.5 text-[14px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                        : 'border-[#2d3340] bg-[#12151b] text-[#b4bac6] hover:text-white'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cult filter shown only when visit records contain cult data */}
          {availableCultos.length > 0 && (
            <div className="flex flex-col gap-1.5 border-t border-[#242832] pt-3 sm:flex-row sm:items-center sm:justify-between">
              <label htmlFor="amigo-culto-filter" className="text-[15px] font-medium text-[#c4cad6]">
                {t('cultType')}
              </label>
              <select
                id="amigo-culto-filter"
                value={cultoFiltro}
                onChange={(e) => {
                  setCultoFiltro(e.target.value);
                  setHoveredBarIdx(null);
                  setPinnedBarIdx(null);
                }}
                className="min-h-[44px] w-full rounded-[10px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2 text-[15.5px] text-white focus:border-[#F2A65A] focus:outline-hidden sm:w-auto sm:min-w-[230px]"
              >
                <option value="all">{ext.cultAllOption}</option>
                {availableCultos.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Warm Amber Bar Chart (coherent with GraficosView) */}
        <div className="mt-4 rounded-xl border border-[#262b36] bg-[#14171d] p-4">
          {bars.length === 0 ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
              <BarChart3 className="h-10 w-10 text-[#687182]" />
              <p className="mt-3 text-[17.5px] font-medium text-[#e6e8ec]">
                {ext.noVisitDatesTitle}
              </p>
              <p className="mt-1 text-[15.5px] text-[#b0b7c4]">{ext.noVisitDatesDesc}</p>
            </div>
          ) : (
            <div className="relative w-full overflow-x-auto">
              <div className="min-w-[380px]">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="h-[260px] w-full overflow-visible sm:h-[290px]"
                  role="img"
                  aria-label={`${ext.attendanceHistoryTitle} - ${person.nombre}`}
                >
                  {/* Y axis guide lines */}
                  {yTicks.map((tick) => {
                    const y = padTop + plotHeight - (tick / yMax) * plotHeight;
                    return (
                      <g key={tick}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={svgWidth - padRight}
                          y2={y}
                          stroke="#262b36"
                          strokeWidth={1}
                        />
                        <text
                          x={padLeft - 10}
                          y={y + 4}
                          textAnchor="end"
                          fill="#9ca3b0"
                          fontSize="14"
                          className="font-mono-tabular"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars */}
                  {bars.map((bar, idx) => {
                    const xCenter = padLeft + slotWidth * idx + slotWidth / 2;
                    const barHeight = Math.max(8, (bar.count / yMax) * plotHeight);
                    const x = xCenter - barWidth / 2;
                    const y = padTop + plotHeight - barHeight;
                    const isMax = bar.count === maxCount;
                    const isActive = activeBarIdx === idx;
                    const radius = Math.min(5, barWidth / 2, barHeight / 2);

                    const pathD = `
                      M ${x} ${y + barHeight}
                      L ${x} ${y + radius}
                      Q ${x} ${y} ${x + radius} ${y}
                      L ${x + barWidth - radius} ${y}
                      Q ${x + barWidth} ${y} ${x + barWidth} ${y + radius}
                      L ${x + barWidth} ${y + barHeight}
                      Z
                    `;

                    const step = barCount > 14 ? Math.ceil(barCount / 10) : 1;
                    const showXLabel = idx % step === 0 || idx === barCount - 1;

                    return (
                      <g
                        key={bar.key}
                        onMouseEnter={() => setHoveredBarIdx(idx)}
                        onMouseLeave={() => setHoveredBarIdx(null)}
                        onClick={() =>
                          setPinnedBarIdx((prev) => (prev === idx ? null : idx))
                        }
                        className="cursor-pointer"
                      >
                        <rect
                          x={padLeft + slotWidth * idx}
                          y={padTop}
                          width={slotWidth}
                          height={plotHeight + padBottom}
                          fill="transparent"
                        />

                        <path
                          d={pathD}
                          fill={isActive ? '#f7b878' : '#F2A65A'}
                          className="transition-colors duration-150"
                        />

                        {(isMax || isActive || barCount <= 10) && (
                          <text
                            x={xCenter}
                            y={y - 8}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="14.5"
                            fontWeight="700"
                            className="font-mono-tabular"
                          >
                            {bar.count}
                          </text>
                        )}

                        {showXLabel && (
                          <text
                            x={xCenter}
                            y={padTop + plotHeight + 24}
                            textAnchor="middle"
                            fill={isActive ? '#ffffff' : '#b0b7c4'}
                            fontSize="14"
                          >
                            {bar.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Hover / Tap Tooltip */}
                {activeBar && activeBarIdx !== null && (
                  <div
                    data-testid="amigo-chart-tooltip"
                    className="pointer-events-none absolute top-2 z-10 rounded-[12px] border border-[#343a47] bg-[#12151b]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-xs"
                    style={{
                      left: `${Math.min(
                        78,
                        Math.max(
                          22,
                          ((padLeft + slotWidth * activeBarIdx + slotWidth / 2) / svgWidth) *
                            100
                        )
                      )}%`,
                      transform: 'translateX(-50%)',
                    }}
                  >
                    <p className="text-[15.5px] font-semibold text-white">
                      {activeBar.fullPeriodLabel}
                    </p>
                    <p className="mt-0.5 font-mono-tabular text-[15.5px] font-semibold text-[#F2A65A]">
                      {activeBar.count}{' '}
                      {activeBar.count === 1 ? ext.visitSingular : ext.visitPlural}
                    </p>
                    {activeBar.cultos.length > 0 && (
                      <p className="mt-0.5 text-[13.5px] text-[#b4bac6]">
                        {activeBar.cultos.join(', ')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Recorded Visit Dates List (strictly real recorded dates) */}
        <div className="mt-4 rounded-xl border border-[#262b36] bg-[#14171d] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-[16px] font-semibold text-white">
              <Calendar className="h-4 w-4 text-[#F2A65A]" />
              <span>
                {ext.visitDatesHeading} ({filteredRecords.length})
              </span>
            </h4>
            {hasUntrackedVisits && (
              <span className="text-[13.5px] text-[#b0b7c4]">
                {ext.untrackedVisitsHint}
              </span>
            )}
          </div>

          {filteredRecords.length === 0 ? (
            <p className="mt-2.5 text-[15px] text-[#b0b7c4]">{ext.noVisitDatesDesc}</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {[...filteredRecords]
                .sort((a, b) => b.fecha.localeCompare(a.fecha))
                .map((rec, i) => (
                  <div
                    key={`${rec.fecha}_${i}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2d3340] bg-[#12151b] px-3 py-1.5 text-[14.5px]"
                  >
                    <span className="font-mono-tabular font-medium text-[#e6e8ec]">
                      {formatFechaLarga(rec.fecha)}
                    </span>
                    {rec.tipoCulto && rec.tipoCulto !== 'Sin especificar' && (
                      <span className="rounded bg-[#F2A65A]/15 px-2 py-0.5 text-[13px] font-medium text-[#F2A65A]">
                        {rec.tipoCulto}
                      </span>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-[10px] border border-[#2d3340] bg-[#222630] px-5 text-[16px] font-semibold text-white transition-colors hover:border-[#434c60]"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};
