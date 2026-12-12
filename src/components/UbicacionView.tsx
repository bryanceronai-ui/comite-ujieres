import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileUp,
  Paintbrush,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { PerfilIglesia, Simpatizante, ZonaVizcaya } from '../types';
import { getTodayMadridISO } from '../utils/dates';
import { HERMANOS_DIR_I18N } from '../utils/hermanosDirectoryI18n';
import { exportHermanosCensoPdf } from '../utils/hermanosPdfExport';
import { useI18n } from '../utils/i18n';
import {
  DEFAULT_PERFIL_IGLESIA,
  generateId,
  getNombreIglesiaCompleto,
} from '../utils/storage';
import {
  computeExactPercentages,
  ensureNormalizedZoneInCatalog,
  formatDireccionCompleta,
  getContrastTextColor,
  getPersonCategoria,
  normalizeZoneKey,
  resolvePersonZonaId,
  resolveZoneDisplayAndColor,
  UNASSIGNED_ZONE_COLOR,
  ZONE_COLOR_PALETTE,
} from '../utils/zonasVizcaya';
import { ConfirmModal } from './ConfirmModal';
import { UbicacionImportModal } from './UbicacionImportModal';
import { useHoverTip } from '../utils/useHoverTip';

interface UbicacionViewProps {
  simpatizantes: Simpatizante[];
  zonasVizcaya: ZonaVizcaya[];
  perfilIglesia?: PerfilIglesia;
  onSaveSimpatizantes: (next: Simpatizante[]) => void;
  onSaveZonasVizcaya: (next: ZonaVizcaya[]) => void;
}

const CUSTOM_OPTION_VALUE = '__otro__';
const UNASSIGNED_FILTER_ID = '__sin_zona__';

const BLOCKED_ZONE_KEYS = new Set([
  'sin especificar',
  'sin zona asignada',
  'sin zona detectada',
  'sin zona',
  'no especificado',
  'not specified',
  'unassigned zone',
  'unassigned',
  'unspecified',
]);

interface ZoneChartEntry {
  id: string;
  nombre: string;
  color: string;
  count: number;
  pct: number;
  isUnassigned: boolean;
}

export const UbicacionView: React.FC<UbicacionViewProps> = ({
  simpatizantes,
  zonasVizcaya,
  perfilIglesia = DEFAULT_PERFIL_IGLESIA,
  onSaveSimpatizantes,
  onSaveZonasVizcaya,
}) => {
  const { lang } = useI18n();
  const tip = useHoverTip();
  const d = HERMANOS_DIR_I18N[lang] ?? HERMANOS_DIR_I18N.es;
  const hoy = getTodayMadridISO();

  const nombreCongregacion = getNombreIglesiaCompleto(perfilIglesia);
  const tituloDirectorio = `${d.titlePrefix} ${nombreCongregacion}`;

  // Exclusively Hermanos of the congregation (no Amigos, no Visitas)
  const hermanos = useMemo(
    () => simpatizantes.filter((p) => getPersonCategoria(p) === 'hermanos'),
    [simpatizantes]
  );

  const [selectedZoneFilter, setSelectedZoneFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pdfNoticeFile, setPdfNoticeFile] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);

  // Color editor modal state for a zone
  const [colorEditZone, setColorEditZone] = useState<{
    id: string;
    nombre: string;
    color: string;
  } | null>(null);

  // Left-panel 100% manual form state ("Añadir a la base" / "Editar ...")
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [fNombre, setFNombre] = useState('');
  const [fDireccion, setFDireccion] = useState('');
  const [fPisoSelect, setFPisoSelect] = useState('');
  const [fPisoOtro, setFPisoOtro] = useState('');
  const [fPuertaSelect, setFPuertaSelect] = useState('');
  const [fPuertaOtro, setFPuertaOtro] = useState('');
  const [fTelefono, setFTelefono] = useState('');
  const [fZonaText, setFZonaText] = useState('');
  const [fNota, setFNota] = useState('');
  const [formErrorMsg, setFormErrorMsg] = useState<string | null>(null);
  const [zoneFieldInvalid, setZoneFieldInvalid] = useState(false);
  const [formSavedMsg, setFormSavedMsg] = useState<string | null>(null);
  const zonaInputRef = useRef<HTMLInputElement>(null);

  const [deleteTarget, setDeleteTarget] = useState<Simpatizante | null>(null);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [deletedHermanosBackup, setDeletedHermanosBackup] = useState<Simpatizante[] | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const sortedCatalogZones = useMemo(
    () => [...zonasVizcaya].sort((a, b) => a.nombre.localeCompare(b.nombre, lang)),
    [zonasVizcaya, lang]
  );

  // Compute vertical bar chart data strictly from registered Hermanos
  const { zoneChartEntries, maxZoneCount } = useMemo(() => {
    const countsById = new Map<string, number>();
    zonasVizcaya.forEach((z) => countsById.set(z.id, 0));
    let unassignedCount = 0;

    hermanos.forEach((h) => {
      const zId = resolvePersonZonaId(h, zonasVizcaya);
      if (zId && countsById.has(zId)) {
        countsById.set(zId, (countsById.get(zId) || 0) + 1);
      } else {
        unassignedCount += 1;
      }
    });

    const activeZones = zonasVizcaya
      .map((z) => ({
        id: z.id,
        nombre: z.nombre,
        color: z.color || ZONE_COLOR_PALETTE[0],
        count: countsById.get(z.id) || 0,
        isUnassigned: false,
      }))
      .filter((z) => z.count > 0);

    if (unassignedCount > 0) {
      activeZones.push({
        id: UNASSIGNED_FILTER_ID,
        nombre: d.unassignedZoneName,
        color: UNASSIGNED_ZONE_COLOR,
        count: unassignedCount,
        isUnassigned: true,
      });
    }

    activeZones.sort(
      (a, b) => b.count - a.count || a.nombre.localeCompare(b.nombre, lang)
    );

    const pcts = computeExactPercentages(activeZones.map((item) => item.count));
    const entries: ZoneChartEntry[] = activeZones.map((item, idx) => ({
      ...item,
      pct: pcts[idx] || 0,
    }));

    const max = entries.reduce((m, e) => (e.count > m ? e.count : m), 0);
    return { zoneChartEntries: entries, maxZoneCount: max };
  }, [hermanos, zonasVizcaya, lang, d.unassignedZoneName]);

  // Filtered & sorted Hermanos for the table
  const filteredHermanos = useMemo(() => {
    const q = normalizeZoneKey(searchQuery);
    return [...hermanos]
      .filter((h) => {
        const zInfo = resolveZoneDisplayAndColor(h, zonasVizcaya, d.unassignedZoneName);
        if (selectedZoneFilter !== 'all') {
          if (selectedZoneFilter === UNASSIGNED_FILTER_ID) {
            if (!zInfo.isUnassigned) return false;
          } else if (zInfo.zonaId !== selectedZoneFilter) {
            return false;
          }
        }
        if (!q) return true;
        const fullDir = formatDireccionCompleta(h);
        return (
          normalizeZoneKey(h.nombre).includes(q) ||
          normalizeZoneKey(fullDir).includes(q) ||
          normalizeZoneKey(h.telefono || '').includes(q) ||
          normalizeZoneKey(zInfo.nombre).includes(q)
        );
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, lang));
  }, [hermanos, zonasVizcaya, selectedZoneFilter, searchQuery, lang, d.unassignedZoneName]);

  const resetLeftForm = () => {
    setEditingId(null);
    setEditingName('');
    setFNombre('');
    setFDireccion('');
    setFPisoSelect('');
    setFPisoOtro('');
    setFPuertaSelect('');
    setFPuertaOtro('');
    setFTelefono('');
    setFZonaText('');
    setFNota('');
    setFormErrorMsg(null);
    setZoneFieldInvalid(false);
  };

  const startEditHermano = (person: Simpatizante) => {
    setEditingId(person.id);
    setEditingName(person.nombre);
    setFNombre(person.nombre);
    setFDireccion(person.direccion || '');

    const rawPiso = (person.piso || '').trim();
    if (!rawPiso) {
      setFPisoSelect('');
      setFPisoOtro('');
    } else if (d.floorQuickOptions.includes(rawPiso)) {
      setFPisoSelect(rawPiso);
      setFPisoOtro('');
    } else {
      setFPisoSelect(CUSTOM_OPTION_VALUE);
      setFPisoOtro(rawPiso);
    }

    const rawPuerta = (person.puerta || '').trim();
    if (!rawPuerta) {
      setFPuertaSelect('');
      setFPuertaOtro('');
    } else if (d.doorQuickOptions.includes(rawPuerta)) {
      setFPuertaSelect(rawPuerta);
      setFPuertaOtro('');
    } else {
      setFPuertaSelect(CUSTOM_OPTION_VALUE);
      setFPuertaOtro(rawPuerta);
    }

    setFTelefono(person.telefono || '');
    const zInfo = resolveZoneDisplayAndColor(person, zonasVizcaya, d.unassignedZoneName);
    setFZonaText(!zInfo.isUnassigned ? zInfo.nombre : '');
    setFNota(person.nota || '');
    setFormErrorMsg(null);
    setZoneFieldInvalid(false);
    setFormSavedMsg(null);
  };

  const handleSaveHermano = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrorMsg(null);
    setZoneFieldInvalid(false);

    if (!fNombre.trim()) {
      setFormErrorMsg(d.nameRequiredErr);
      return;
    }

    const rawZona = fZonaText.trim();
    const zonaKey = normalizeZoneKey(rawZona);
    const isBlockedZone =
      !zonaKey ||
      BLOCKED_ZONE_KEYS.has(zonaKey) ||
      zonaKey === normalizeZoneKey(d.unspecifiedOption) ||
      zonaKey === normalizeZoneKey(d.unassignedZoneName);

    const ensuredZone = !isBlockedZone
      ? ensureNormalizedZoneInCatalog(rawZona, zonasVizcaya)
      : null;

    if (!ensuredZone) {
      setZoneFieldInvalid(true);
      setFormErrorMsg(d.zoneRequiredErr);
      zonaInputRef.current?.focus();
      return;
    }

    const finalPiso =
      fPisoSelect === CUSTOM_OPTION_VALUE ? fPisoOtro.trim() : fPisoSelect.trim();
    const finalPuerta =
      fPuertaSelect === CUSTOM_OPTION_VALUE ? fPuertaOtro.trim() : fPuertaSelect.trim();

    if (ensuredZone.created) {
      onSaveZonasVizcaya(ensuredZone.nextZones);
    }
    const resolvedZonaId = ensuredZone.zone.id;
    const resolvedMunicipio = ensuredZone.zone.nombre;

    if (editingId) {
      const next = simpatizantes.map((p) =>
        p.id === editingId
          ? {
              ...p,
              categoria: 'hermanos' as const,
              nombre: fNombre.trim(),
              telefono: fTelefono.trim(),
              direccion: fDireccion.trim(),
              piso: finalPiso || undefined,
              puerta: finalPuerta || undefined,
              zonaId: resolvedZonaId,
              municipio: resolvedMunicipio,
              nota: fNota.trim() || undefined,
            }
          : p
      );
      onSaveSimpatizantes(next);
      setFormSavedMsg(d.savedUpdatedMsg);
    } else {
      const nuevo: Simpatizante = {
        id: generateId('sim'),
        categoria: 'hermanos',
        nombre: fNombre.trim(),
        telefono: fTelefono.trim(),
        direccion: fDireccion.trim(),
        piso: finalPiso || undefined,
        puerta: finalPuerta || undefined,
        zonaId: resolvedZonaId,
        municipio: resolvedMunicipio,
        nota: fNota.trim() || undefined,
        visitas: 1,
        ultimaVisita: hoy,
      };
      onSaveSimpatizantes([nuevo, ...simpatizantes]);
      setFormSavedMsg(
        resolvedMunicipio ? `${d.savedAddedMsg} · ${resolvedMunicipio}` : d.savedAddedMsg
      );
    }

    resetLeftForm();
    setTimeout(() => setFormSavedMsg(null), 4000);
  };

  const handleUpdateZoneColor = (zoneId: string, newColor: string) => {
    if (zoneId === UNASSIGNED_FILTER_ID) return;
    const next = zonasVizcaya.map((z) =>
      z.id === zoneId ? { ...z, color: newColor } : z
    );
    onSaveZonasVizcaya(next);
    setColorEditZone((prev) =>
      prev && prev.id === zoneId ? { ...prev, color: newColor } : prev
    );
  };

  const handleExportPdf = () => {
    const fileName = exportHermanosCensoPdf(
      hermanos,
      zonasVizcaya,
      perfilIglesia,
      lang
    );
    setPdfNoticeFile(fileName);
    setTimeout(() => setPdfNoticeFile(null), 4500);
  };

  const handleConfirmDeleteAll = () => {
    if (hermanos.length === 0) {
      setShowDeleteAllModal(false);
      return;
    }
    const backup = [...hermanos];
    const nonHermanos = simpatizantes.filter((p) => getPersonCategoria(p) !== 'hermanos');
    onSaveSimpatizantes(nonHermanos);
    resetLeftForm();
    setSelectedZoneFilter('all');
    setSearchQuery('');
    setShowDeleteAllModal(false);
    setDeletedHermanosBackup(backup);

    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setDeletedHermanosBackup(null);
      undoTimerRef.current = null;
    }, 15000);
  };

  const handleUndoDeleteAll = () => {
    if (!deletedHermanosBackup) return;
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    const existingIds = new Set(simpatizantes.map((p) => p.id));
    const restored = deletedHermanosBackup.filter((p) => !existingIds.has(p.id));
    onSaveSimpatizantes([...restored, ...simpatizantes]);
    setDeletedHermanosBackup(null);
  };

  const activeFilterLabel = useMemo(() => {
    if (selectedZoneFilter === 'all') return null;
    if (selectedZoneFilter === UNASSIGNED_FILTER_ID) return d.unassignedZoneName;
    return zonasVizcaya.find((z) => z.id === selectedZoneFilter)?.nombre || null;
  }, [selectedZoneFilter, zonasVizcaya, d.unassignedZoneName]);

  const leftFormTitle = editingId
    ? `${d.editTitlePrefix} ${editingName}`
    : d.addToBaseTitle;
  const totalUnitWord = hermanos.length === 1 ? d.brotherSingular : d.brotherPlural;

  return (
    <div className="w-full space-y-6 px-4 py-6 sm:px-[24px]">
      {/* Top Dynamic Title & Actions Bar (Simpatizantes dark charcoal theme) */}
      <header className="flex flex-col gap-4 rounded-xl border border-[#242832] bg-[#1a1d24] px-5 py-5 sm:px-[28px] lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-bold tracking-tight text-white sm:text-[26px]">
            {tituloDirectorio}
          </h1>
          <p className="mt-1 text-[16px] text-[#b4bac6]">{d.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
          <div className="whitespace-nowrap rounded-full border border-[#2d3340] bg-[#14171d] px-5 py-2.5 text-[16px] font-medium text-[#e6e8ec] tabular-nums">
            {d.totalLabel}:{' '}
            <span className="font-mono-tabular font-bold text-[#F2A65A]">
              {hermanos.length}
            </span>{' '}
            {totalUnitWord}
          </div>

          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            title={tip('Importar lista: carga hermanos desde Excel, CSV, PDF, Word o texto pegado y asigna su zona', 'Import list: imports members and zones from Excel, CSV, PDF, Word, or pasted text')}
            className="inline-flex h-[46px] items-center gap-2 rounded-full border border-[#F2A65A]/75 bg-[#211c14] px-5 text-[16px] font-medium text-[#F2A65A] transition-colors hover:bg-[#F2A65A]/20 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>Importar lista</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            title={tip('Exportar PDF: descarga el directorio completo de hermanos organizado por zonas', 'Export PDF: downloads the full directory grouped by zone')}
            className="inline-flex h-[46px] items-center gap-2 rounded-full border border-[#38BDF8]/70 bg-[#14171d] px-5 text-[16px] font-medium text-[#38BDF8] transition-colors hover:bg-[#38BDF8]/15 whitespace-nowrap shrink-0"
          >
            <FileUp className="h-4 w-4" />
            <span>{d.exportPdfBtn}</span>
          </button>

          {pdfNoticeFile && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-[14.5px] font-medium text-emerald-300">
              <Check className="h-4 w-4 shrink-0" />
              {d.pdfDownloadedNotice}: {pdfNoticeFile}
            </span>
          )}

          {importSuccessMsg && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-[14.5px] font-medium text-emerald-300">
              <Check className="h-4 w-4 shrink-0" />
              {importSuccessMsg}
            </span>
          )}
        </div>
      </header>

      {/* Two-Column Layout mirroring SimpatizantesView */}
      <div className="flex flex-col items-start gap-[24px] lg:flex-row">
        {/* Left Panel: "Añadir a la base" (100% Manual, Exclusive for Hermanos) */}
        <section className="w-full rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-[28px] lg:w-[410px] xl:w-[440px] lg:shrink-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[24px] font-bold text-white">{leftFormTitle}</h2>
            <span className="rounded-md border border-sky-500/30 bg-sky-500/15 px-3 py-0.5 text-[13px] font-semibold text-sky-300">
              {d.membersBadge}
            </span>
          </div>

          <form noValidate onSubmit={handleSaveHermano} className="mt-5 space-y-4">
            <div>
              <label htmlFor="h-nombre" className="block text-[16px] font-medium text-[#c4cad6]">
                {d.fullNameLabel}
              </label>
              <input
                id="h-nombre"
                type="text"
                value={fNombre}
                onChange={(e) => setFNombre(e.target.value)}
                placeholder={d.fullNamePlaceholder}
                className="mt-2 min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-3 text-[17.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label htmlFor="h-direccion" className="block text-[16px] font-medium text-[#c4cad6]">
                {d.streetAddressLabel}
              </label>
              <input
                id="h-direccion"
                type="text"
                value={fDireccion}
                onChange={(e) => setFDireccion(e.target.value)}
                placeholder={d.streetAddressPlaceholder}
                className="mt-2 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-3 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>

            {/* Piso & Puerta */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="h-piso" className="block text-[15.5px] font-medium text-[#c4cad6]">
                  {d.floorLabel}
                </label>
                <select
                  id="h-piso"
                  value={fPisoSelect}
                  onChange={(e) => setFPisoSelect(e.target.value)}
                  className="mt-1.5 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2.5 text-[16px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                >
                  <option value="">{d.unspecifiedOption}</option>
                  {d.floorQuickOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  <option value={CUSTOM_OPTION_VALUE}>{d.otherOptionWrite}</option>
                </select>
                {fPisoSelect === CUSTOM_OPTION_VALUE && (
                  <input
                    id="h-piso-otro"
                    type="text"
                    value={fPisoOtro}
                    onChange={(e) => setFPisoOtro(e.target.value)}
                    placeholder={d.floorCustomPlaceholder}
                    className="mt-2 min-h-[46px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2 text-[16px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                )}
              </div>

              <div>
                <label htmlFor="h-puerta" className="block text-[15.5px] font-medium text-[#c4cad6]">
                  {d.doorLabel}
                </label>
                <select
                  id="h-puerta"
                  value={fPuertaSelect}
                  onChange={(e) => setFPuertaSelect(e.target.value)}
                  className="mt-1.5 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2.5 text-[16px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                >
                  <option value="">{d.unspecifiedOption}</option>
                  {d.doorQuickOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  <option value={CUSTOM_OPTION_VALUE}>{d.otherOptionWrite}</option>
                </select>
                {fPuertaSelect === CUSTOM_OPTION_VALUE && (
                  <input
                    id="h-puerta-otro"
                    type="text"
                    value={fPuertaOtro}
                    onChange={(e) => setFPuertaOtro(e.target.value)}
                    placeholder={d.doorCustomPlaceholder}
                    className="mt-2 min-h-[46px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2 text-[16px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                )}
              </div>
            </div>

            <div>
              <label htmlFor="h-telefono" className="block text-[16px] font-medium text-[#c4cad6]">
                {d.phoneLabel}
              </label>
              <input
                id="h-telefono"
                type="tel"
                value={fTelefono}
                onChange={(e) => setFTelefono(e.target.value)}
                placeholder={d.phonePlaceholder}
                className="mt-2 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-3 font-mono-tabular text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>

            {/* 100% Manual Multi-Country Free-Text Zone / Locality / Municipality */}
            <div className="rounded-[12px] border border-[#262b36] bg-[#14171d] p-3.5">
              <label htmlFor="h-zona-input" className="block text-[15.5px] font-medium text-[#c4cad6]">
                {d.zoneFieldLabel} <span className="text-[#F2A65A]">*</span>
              </label>
              <input
                ref={zonaInputRef}
                id="h-zona-input"
                type="text"
                list="h-zonas-datalist"
                value={fZonaText}
                onChange={(e) => {
                  setFZonaText(e.target.value);
                  if (zoneFieldInvalid) {
                    setZoneFieldInvalid(false);
                    setFormErrorMsg(null);
                  }
                }}
                placeholder={d.zoneNewInputPlaceholder}
                aria-required="true"
                aria-invalid={zoneFieldInvalid}
                className={`mt-2 min-h-[48px] w-full rounded-[12px] border bg-[#12151b] px-4 py-2.5 text-[16.5px] text-white placeholder:text-[#848d9e] focus:outline-hidden ${
                  zoneFieldInvalid
                    ? 'border-red-500/80 focus:border-red-400'
                    : 'border-[#2d3340] focus:border-[#F2A65A]'
                }`}
              />
              <datalist id="h-zonas-datalist">
                {sortedCatalogZones.map((z) => (
                  <option key={z.id} value={z.nombre} />
                ))}
              </datalist>

              {sortedCatalogZones.length > 0 && (
                <div className="mt-2.5">
                  <span className="block text-[13.5px] text-[#b0b7c4]">
                    {d.zoneSuggestionsLabel}
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {sortedCatalogZones.map((z) => {
                      const isActive =
                        normalizeZoneKey(fZonaText) === normalizeZoneKey(z.nombre);
                      return (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() => {
                            setFZonaText(z.nombre);
                            setZoneFieldInvalid(false);
                            setFormErrorMsg(null);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[13.5px] font-medium transition-colors ${
                            isActive
                              ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                              : 'border-[#2d3340] bg-[#12151b] text-[#c7ccd6] hover:border-[#3e4656] hover:text-white'
                          }`}
                        >
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: z.color || ZONE_COLOR_PALETTE[0] }}
                            aria-hidden="true"
                          />
                          <span>{z.nombre}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="mt-2.5 text-[13.5px] leading-snug text-[#b0b7c4]">
                {d.zoneManualHint}
              </p>
            </div>

            {formErrorMsg && (
              <p
                className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-[15px] font-medium text-red-300"
                role="alert"
              >
                {formErrorMsg}
              </p>
            )}

            {formSavedMsg && (
              <p className="flex items-center gap-2 text-[15.5px] font-medium text-emerald-400">
                <Check className="h-5 w-5 shrink-0" />
                {formSavedMsg}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2.5 pt-1 md:flex-row md:items-center md:justify-end">
              {editingId && (
                <button
                  type="button"
                  onClick={resetLeftForm}
                  className="min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#222630] px-[24px] text-[16.5px] font-medium text-[#e6e8ec] hover:text-white md:w-auto"
                >
                  {d.cancelBtn}
                </button>
              )}
              <button
                type="submit"
                className="min-h-[52px] w-full rounded-[12px] bg-[#F2A65A] px-[28px] text-[17.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] whitespace-nowrap shrink-0 md:w-auto"
              >
                {editingId ? d.submitSaveBtn : d.submitAddBtn}
              </button>
            </div>
          </form>

          <div className="mt-5 text-[14.5px] leading-relaxed text-[#9ca3b0]">
            <p>{d.localStorageNote}</p>
          </div>
        </section>

        {/* Right Panel: Clean Borderless Vertical Bar Chart (with Paintbrush) + Synchronized Table */}
        <section className="w-full min-w-0 flex-1 space-y-6 rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-[28px]">
          {/* Vertical Bar Chart Section (NO individual boxes/borders around columns) */}
          <div className="rounded-xl border border-[#262b36] bg-[#14171d] px-6 py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[20px] font-bold text-white">{d.chartTitle}</h2>
                <p className="mt-0.5 text-[15px] text-[#b4bac6]">{d.chartSubtitle}</p>
              </div>
              {activeFilterLabel && (
                <button
                  type="button"
                  onClick={() => setSelectedZoneFilter('all')}
                  className="inline-flex h-[40px] items-center gap-1.5 rounded-full border border-[#F2A65A] bg-[#F2A65A]/15 px-4 text-[14.5px] font-semibold text-[#F2A65A] transition-colors hover:bg-[#F2A65A]/25"
                >
                  <span>
                    {d.showingFilterLabel} {activeFilterLabel}
                  </span>
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {zoneChartEntries.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#2a2f3a] bg-[#12151b] px-5 py-8 text-center text-[15.5px] text-[#b0b7c4]">
                {d.chartEmpty}
              </div>
            ) : (
              <div className="mt-5 flex items-end gap-7 overflow-x-auto border-b border-[#242832] pb-4">
                {zoneChartEntries.map((entry) => {
                  const isSelected = selectedZoneFilter === entry.id;
                  const barHeightPct =
                    maxZoneCount > 0
                      ? Math.max(10, Math.round((entry.count / maxZoneCount) * 100))
                      : 0;

                  return (
                    <div
                      key={entry.id}
                      className="flex min-w-[78px] max-w-[110px] shrink-0 flex-col items-center"
                    >
                      {/* Clean borderless clickable vertical bar + label */}
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedZoneFilter(isSelected ? 'all' : entry.id)
                        }
                        title={tip(`Filtrar por ${entry.nombre}: muestra solo los hermanos de esta zona (${entry.count})`, `Filter by ${entry.nombre}: shows only members in this zone (${entry.count})`)}
                        className="group flex w-full flex-col items-center focus:outline-hidden"
                        aria-label={`${d.filterByAriaPrefix} ${entry.nombre}: ${entry.count} (${entry.pct}%)`}
                      >
                        <span className="font-mono-tabular text-[13.5px] font-semibold text-[#f1f3f7] group-hover:text-white">
                          {entry.count} ({entry.pct}%)
                        </span>

                        {/* Proportioned vertical column directly on dark chart background (NO enclosing card/box) */}
                        <div className="mt-2.5 flex h-[112px] w-[34px] items-end justify-center">
                          <svg
                            viewBox="0 0 34 112"
                            preserveAspectRatio="none"
                            className={`h-full w-full transition-opacity group-hover:opacity-90 ${
                              selectedZoneFilter !== 'all' && !isSelected ? 'opacity-45' : 'opacity-100'
                            }`}
                            aria-hidden="true"
                          >
                            {barHeightPct > 0 && (
                              <rect
                                x="0"
                                y={112 - (112 * barHeightPct) / 100}
                                width="34"
                                height={(112 * barHeightPct) / 100}
                                fill={entry.color}
                                rx="4"
                              />
                            )}
                          </svg>
                        </div>

                        <span
                          className={`mt-2.5 flex min-h-[30px] w-full items-center justify-center text-center text-[13.5px] font-semibold leading-tight transition-colors ${
                            isSelected ? 'text-[#F2A65A]' : 'text-[#e6e8ec] group-hover:text-white'
                          }`}
                        >
                          {entry.nombre}
                        </span>
                      </button>

                      {/* Paintbrush color-edit trigger directly beneath zone name */}
                      {!entry.isUnassigned ? (
                        <button
                          type="button"
                          onClick={() =>
                            setColorEditZone({
                              id: entry.id,
                              nombre: entry.nombre,
                              color: entry.color,
                            })
                          }
                          className="mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium text-[#b0b7c4] transition-colors hover:bg-[#222630] hover:text-white"
                          title={tip(`Cambiar color de ${entry.nombre}: personaliza el color de esta barra y etiqueta`, `Change color for ${entry.nombre}: customizes this zone bar and badge color`)}
                          aria-label={`${d.editColorAriaPrefix} ${entry.nombre}`}
                        >
                          <Paintbrush
                            className="h-3.5 w-3.5"
                            style={{ color: entry.color }}
                          />
                          <span>{d.editColorBtnLabel}</span>
                        </button>
                      ) : (
                        <span className="mt-1 inline-block h-[26px]" aria-hidden="true" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Hermanos Directory Table */}
          <div>
            <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-[22px] font-bold text-white">
                  {d.tableHeading} ({filteredHermanos.length})
                </h2>

                {selectedZoneFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedZoneFilter('all')}
                    className="flex h-[42px] items-center rounded-full border border-[#2d3340] bg-[#14171d] px-4 text-[15px] font-medium text-[#e6e8ec] hover:border-[#F2A65A] hover:text-[#F2A65A]"
                  >
                    {d.allFilterLabel} ({hermanos.length})
                  </button>
                )}
              </div>

              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center xl:w-auto xl:flex-1 xl:justify-end">
                <div className="w-full sm:flex-1 xl:max-w-sm">
                  <input
                    id="h-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={d.searchPlaceholder}
                    className="min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-3 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>

                <button
                  type="button"
                  disabled={hermanos.length === 0}
                  onClick={() => setShowDeleteAllModal(true)}
                  title={tip('Borrar toda la lista: vacía el directorio de hermanos previa confirmación (con opción a deshacer)', 'Delete entire list: clears all members after confirmation (with Undo option)')}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[12px] border border-red-500/40 bg-red-500/10 px-4 text-[15.5px] font-medium text-red-300 transition-colors hover:border-red-500/70 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>{d.deleteAllBtn}</span>
                </button>
              </div>
            </div>

            {deletedHermanosBackup && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-emerald-500/35 bg-emerald-500/10 px-5 py-3.5 text-[16px] text-emerald-200">
                <span>
                  {d.deletedAllNotice} ({deletedHermanosBackup.length})
                </span>
                <button
                  type="button"
                  onClick={handleUndoDeleteAll}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-emerald-400/50 bg-[#14171d] px-4 text-[15px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{d.undoBtn}</span>
                </button>
              </div>
            )}

            {filteredHermanos.length === 0 ? (
              <div className="mt-5 rounded-lg border border-dashed border-[#2a2f3a] bg-[#14171d] px-6 py-12 text-center">
                <p className="text-[19px] font-medium text-[#e6e8ec]">
                  {hermanos.length === 0 ? d.emptyTableTitle : d.emptyFilterTitle}
                </p>
                <p className="mt-1.5 text-[16px] text-[#b0b7c4]">
                  {hermanos.length === 0 ? d.emptyTableSub : d.emptyFilterSub}
                </p>
              </div>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left text-[16.5px]">
                  <thead>
                    <tr className="border-b border-[#242832] text-[14px] font-semibold uppercase tracking-wider text-[#b0b7c4]">
                      <th className="py-3.5 pr-2.5">{d.colName}</th>
                      <th className="px-2.5 py-3.5">{d.colFullAddress}</th>
                      <th className="px-2.5 py-3.5">{d.colPhone}</th>
                      <th className="px-2.5 py-3.5">{d.colZone}</th>
                      <th className="py-3.5 pl-2.5 text-right">{d.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#222630]">
                    {filteredHermanos.map((person) => {
                      const zInfo = resolveZoneDisplayAndColor(
                        person,
                        zonasVizcaya,
                        d.unassignedZoneName
                      );
                      const fullDir = formatDireccionCompleta(person);
                      const pillTextColor = getContrastTextColor(zInfo.color);
                      const isEditingRow = editingId === person.id;

                      return (
                        <tr
                          key={person.id}
                          className={`transition-colors hover:bg-[#222731] ${
                            isEditingRow ? 'bg-[#F2A65A]/[0.08]' : ''
                          }`}
                        >
                          <td className="py-[15px] pr-2.5 text-[16.5px] font-semibold text-white">
                            {person.nombre}
                          </td>
                          <td className="px-2.5 py-[15px] text-[15.5px] text-[#e6e8ec]">
                            {fullDir || <span className="text-[#848d9e]">—</span>}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-[15px] font-mono-tabular text-[15.5px] text-[#f1f3f7]">
                            {person.telefono?.trim() || (
                              <span className="text-[#848d9e]">—</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-[15px]">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const targetId = zInfo.isUnassigned
                                    ? UNASSIGNED_FILTER_ID
                                    : zInfo.zonaId!;
                                  setSelectedZoneFilter(
                                    selectedZoneFilter === targetId ? 'all' : targetId
                                  );
                                }}
                                className="inline-flex items-center rounded-full px-3 py-1 text-[13.5px] font-semibold transition-opacity hover:opacity-90"
                                style={{
                                  backgroundColor: zInfo.color,
                                  color: pillTextColor,
                                }}
                                title={tip(`Filtrar zona ${zInfo.nombre}: muestra o quita el filtro de esta zona`, `Filter zone ${zInfo.nombre}: toggles filtering by this zone`)}
                              >
                                {zInfo.nombre}
                              </button>
                              {!zInfo.isUnassigned && zInfo.zonaId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setColorEditZone({
                                      id: zInfo.zonaId!,
                                      nombre: zInfo.nombre,
                                      color: zInfo.color,
                                    })
                                  }
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#b0b7c4] transition-colors hover:bg-[#222630] hover:text-white"
                                  title={tip(`Cambiar color de ${zInfo.nombre}: personaliza el color de esta zona`, `Edit color for ${zInfo.nombre}: customizes this zone color`)}
                                  aria-label={`${d.editColorAriaPrefix} ${zInfo.nombre}`}
                                >
                                  <Paintbrush className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="whitespace-nowrap py-[15px] pl-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEditHermano(person)}
                                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#222630] text-[#9ca3b0] transition-colors hover:border-[#434c60] hover:text-white"
                                aria-label={`${d.editActionTitle} ${person.nombre}`}
                                title={tip('Editar hermano: carga los datos en el formulario izquierdo para modificarlos', 'Edit member: loads details into the left form to edit')}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(person)}
                                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#222630] text-[#9ca3b0] transition-colors hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-400"
                                aria-label={`${d.deleteActionTitle} ${person.nombre}`}
                                title={tip('Borrar hermano: elimina a esta persona del directorio tras confirmación', 'Delete member: removes this person from the directory after confirmation')}
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modal: Edit Zone Color (Synchronized across vertical bars & table pills) */}
      {colorEditZone && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-color-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2d3340] bg-[#1a1d24] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#242832] pb-3.5">
              <div>
                <h2 id="modal-color-title" className="text-[20px] font-bold text-white">
                  {d.colorModalTitlePrefix} {colorEditZone.nombre}
                </h2>
                <p className="mt-0.5 text-[15px] text-[#b4bac6]">{d.colorModalSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setColorEditZone(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#2d3340] bg-[#222630] text-[#b4bac6] hover:text-white"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              <span className="block text-[15px] font-medium text-[#c4cad6]">
                {d.colorSuggestedLabel}
              </span>
              <div className="mt-2.5 grid grid-cols-6 gap-2.5">
                {ZONE_COLOR_PALETTE.map((hex) => {
                  const isCurrent =
                    colorEditZone.color.toUpperCase() === hex.toUpperCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => handleUpdateZoneColor(colorEditZone.id, hex)}
                      className={`flex h-10 w-full items-center justify-center rounded-xl border-2 transition-transform hover:scale-105 ${
                        isCurrent
                          ? 'border-white ring-2 ring-white/25'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Color ${hex}`}
                    >
                      {isCurrent && (
                        <Check
                          className="h-4 w-4"
                          style={{ color: getContrastTextColor(hex) }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-xl border border-[#262b36] bg-[#14171d] px-4 py-3">
                <label
                  htmlFor="custom-zone-color-input"
                  className="text-[15.5px] font-medium text-[#e6e8ec]"
                >
                  {d.colorCustomLabel}
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    id="custom-zone-color-input"
                    type="color"
                    value={colorEditZone.color}
                    onChange={(e) =>
                      handleUpdateZoneColor(colorEditZone.id, e.target.value)
                    }
                    className="h-9 w-12 cursor-pointer rounded-md border border-[#2d3340] bg-[#12151b] p-0.5"
                  />
                  <span className="font-mono-tabular text-[14.5px] text-[#b4bac6] uppercase">
                    {colorEditZone.color}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between">
                <span
                  className="inline-flex items-center rounded-full px-3.5 py-1 text-[14px] font-semibold"
                  style={{
                    backgroundColor: colorEditZone.color,
                    color: getContrastTextColor(colorEditZone.color),
                  }}
                >
                  {d.colorPreviewLabel} {colorEditZone.nombre}
                </span>
                <button
                  type="button"
                  onClick={() => setColorEditZone(null)}
                  className="min-h-[44px] rounded-[12px] bg-[#F2A65A] px-5 text-[16px] font-semibold text-[#111318] hover:bg-[#f5b473]"
                >
                  {d.colorDoneBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete hermano */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={d.deleteModalTitle}
        message={
          deleteTarget
            ? `${d.deleteModalMsgPrefix}${deleteTarget.nombre}${d.deleteModalMsgSuffix}`
            : ''
        }
        confirmLabel={d.deleteModalConfirm}
        cancelLabel={d.cancelBtn}
        onConfirm={() => {
          if (!deleteTarget) return;
          onSaveSimpatizantes(simpatizantes.filter((p) => p.id !== deleteTarget.id));
          if (editingId === deleteTarget.id) {
            resetLeftForm();
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Confirm delete entire hermanos list */}
      <ConfirmModal
        open={showDeleteAllModal}
        title={d.deleteAllModalTitle}
        message={`${d.deleteAllModalMsgPrefix}${hermanos.length}${d.deleteAllModalMsgSuffix}`}
        confirmLabel={d.deleteAllModalConfirm}
        cancelLabel={d.cancelBtn}
        danger
        onConfirm={handleConfirmDeleteAll}
        onCancel={() => setShowDeleteAllModal(false)}
      />

      {/* Batch Document Import Modal (Excel, CSV, PDF, Word, Pasted text) */}
      <UbicacionImportModal
        open={showImportModal}
        simpatizantes={simpatizantes}
        zonasVizcaya={zonasVizcaya}
        onClose={() => setShowImportModal(false)}
        onImportConfirm={(newHermanos, nextZones) => {
          if (nextZones.length !== zonasVizcaya.length) {
            onSaveZonasVizcaya(nextZones);
          }
          onSaveSimpatizantes([...newHermanos, ...simpatizantes]);
          setImportSuccessMsg(
            `${newHermanos.length} ${
              newHermanos.length === 1 ? 'hermano importado' : 'hermanos importados'
            } al directorio`
          );
          window.setTimeout(() => setImportSuccessMsg(null), 5000);
        }}
      />
    </div>
  );
};
