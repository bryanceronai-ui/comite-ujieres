import React, { useMemo, useRef, useState } from 'react';
import {
  Pencil,
  X,
  Plus,
  Minus,
  Trash2,
  Check,
  Download,
  FileUp,
  Share2,
} from 'lucide-react';
import { AjustesPantalla, PerfilIglesia, RegistroAsistencia } from '../types';
import { formatFechaLarga, getTodayMadridISO } from '../utils/dates';
import { DEFAULT_PERFIL_IGLESIA, generateId } from '../utils/storage';
import {
  AttendanceExportLabels,
  generateAndDownloadAttendanceReport,
} from '../utils/attendanceExport';
import { exportRegistrosPdf } from '../utils/registrosPdfExport';
import { ConfirmModal } from './ConfirmModal';
import { PantallaModal } from './PantallaModal';
import { RegistroImportModal } from './RegistroImportModal';
import { useI18n } from '../utils/i18n';
import { useHoverTip } from '../utils/useHoverTip';

interface RegistroViewProps {
  registros: RegistroAsistencia[];
  tiposCulto: string[];
  rotulosGrupos: string[];
  ajustesPantalla: AjustesPantalla;
  pantallaActual: RegistroAsistencia | null;
  perfilIglesia?: PerfilIglesia;
  onSaveRegistros: (next: RegistroAsistencia[]) => void;
  onSaveTiposCulto: (next: string[]) => void;
  onSaveRotulosGrupos: (next: string[]) => void;
  onSaveAjustesPantalla: (next: AjustesPantalla) => void;
  onSendToPantalla: (registro: RegistroAsistencia | null) => void;
  onOpenPantallaWindow: () => void;
}

export const RegistroView: React.FC<RegistroViewProps> = ({
  registros,
  tiposCulto,
  rotulosGrupos,
  ajustesPantalla,
  pantallaActual,
  perfilIglesia = DEFAULT_PERFIL_IGLESIA,
  onSaveRegistros,
  onSaveTiposCulto,
  onSaveRotulosGrupos,
  onSaveAjustesPantalla,
  onSendToPantalla,
  onOpenPantallaWindow,
}) => {
  const { t } = useI18n();
  const tip = useHoverTip();
  const [fecha, setFecha] = useState<string>(() => getTodayMadridISO());
  const [cantidadesGrupos, setCantidadesGrupos] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    rotulosGrupos.forEach((r) => {
      init[r] = '0';
    });
    return init;
  });
  const [tipoCulto, setTipoCulto] = useState<string>(tiposCulto[0] || 'Sin especificar');
  const [nota, setNota] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Edit Attendance Modal state (opened from table pencil icon)
  const [editModalRecord, setEditModalRecord] = useState<RegistroAsistencia | null>(null);
  const [editFecha, setEditFecha] = useState<string>('');
  const [editGruposKeys, setEditGruposKeys] = useState<string[]>([]);
  const [editCantidades, setEditCantidades] = useState<Record<string, string>>({});
  const [editTipoCulto, setEditTipoCulto] = useState<string>('Sin especificar');
  const [editNota, setEditNota] = useState<string>('');
  const [editErrorMsg, setEditErrorMsg] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [tableNotice, setTableNotice] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [lastExportedFile, setLastExportedFile] = useState<File | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tableNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Modals
  const [showPantallaModal, setShowPantallaModal] = useState(false);
  const [pantallaTarget, setPantallaTarget] = useState<RegistroAsistencia | null>(null);
  const [pantallaModalMode, setPantallaModalMode] = useState<'config' | 'send'>('config');
  const [showRotulosModal, setShowRotulosModal] = useState(false);
  const [showCultosModal, setShowCultosModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RegistroAsistencia | null>(null);

  // Editors for Rotulos & Tipos de culto
  const [draftRotulos, setDraftRotulos] = useState<string[]>(rotulosGrupos);
  const [nuevoRotulo, setNuevoRotulo] = useState('');
  const [rotuloError, setRotuloError] = useState<string | null>(null);
  const rotulosListRef = useRef<HTMLDivElement>(null);
  const rotuloInputRef = useRef<HTMLInputElement>(null);

  const [draftCultos, setDraftCultos] = useState<string[]>(tiposCulto);
  const [nuevoCulto, setNuevoCulto] = useState('');
  const [cultoError, setCultoError] = useState<string | null>(null);
  const cultosListRef = useRef<HTMLDivElement>(null);
  const cultoInputRef = useRef<HTMLInputElement>(null);

  // Sorted newest to oldest
  const sortedRegistros = useMemo(() => {
    return [...registros].sort((a, b) => {
      if (a.fecha !== b.fecha) return b.fecha.localeCompare(a.fecha);
      return b.creadoEn.localeCompare(a.creadoEn);
    });
  }, [registros]);

  const promedio = useMemo(() => {
    if (registros.length === 0) return 0;
    const sum = registros.reduce((acc, r) => acc + r.total, 0);
    return Math.round(sum / registros.length);
  }, [registros]);

  const totalPorGrupos = useMemo(() => {
    return rotulosGrupos.reduce((acc, label) => {
      const val = parseInt(cantidadesGrupos[label] || '0', 10);
      return acc + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [rotulosGrupos, cantidadesGrupos]);

  const adjustGrupoCount = (label: string, delta: number) => {
    setErrorMsg(null);
    setCantidadesGrupos((prev) => {
      const current = parseInt(prev[label] || '0', 10);
      const safeCurrent = Number.isFinite(current) && current > 0 ? current : 0;
      const nextVal = Math.max(0, safeCurrent + delta);
      return {
        ...prev,
        [label]: String(nextVal),
      };
    });
  };

  const editTotalCalculated = useMemo(() => {
    return editGruposKeys.reduce((acc, label) => {
      const val = parseInt(editCantidades[label] || '0', 10);
      return acc + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [editGruposKeys, editCantidades]);

  const editCultOptions = useMemo(() => {
    if (!editTipoCulto || tiposCulto.includes(editTipoCulto)) return tiposCulto;
    return [editTipoCulto, ...tiposCulto];
  }, [tiposCulto, editTipoCulto]);

  const adjustEditGrupoCount = (label: string, delta: number) => {
    setEditErrorMsg(null);
    setEditCantidades((prev) => {
      const current = parseInt(prev[label] || '0', 10);
      const safeCurrent = Number.isFinite(current) && current > 0 ? current : 0;
      const nextVal = Math.max(0, safeCurrent + delta);
      return {
        ...prev,
        [label]: String(nextVal),
      };
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setFecha(getTodayMadridISO());
    const init: Record<string, string> = {};
    rotulosGrupos.forEach((r) => {
      init[r] = '0';
    });
    setCantidadesGrupos(init);
    setTipoCulto(tiposCulto[0] || 'Sin especificar');
    setNota('');
    setErrorMsg(null);
  };

  const showSavedNotice = (message: string) => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    setSavedNotice(message);
    noticeTimerRef.current = setTimeout(() => {
      setSavedNotice(null);
    }, 4500);
  };

  const showTableNotice = (message: string) => {
    if (tableNoticeTimerRef.current) {
      clearTimeout(tableNoticeTimerRef.current);
    }
    setTableNotice(message);
    tableNoticeTimerRef.current = setTimeout(() => {
      setTableNotice(null);
      setLastExportedFile(null);
    }, 6500);
  };

  const getExportLabels = (): AttendanceExportLabels => ({
    appTitle: t('appTitle'),
    reportTitle: t('reportTitle'),
    dateLabel: t('date'),
    cultLabel: t('cultType'),
    totalLabel: t('total'),
    noteLabel: t('noteCol'),
    pastorLabel: t('pastorLabel'),
    unspecifiedLabel: t('unspecified'),
    attendeesFallbackLabel: t('attendanceHeading'),
  });

  const runAttendanceDownload = async (record: RegistroAsistencia) => {
    setIsExporting(true);
    try {
      const { file } = await generateAndDownloadAttendanceReport(
        record,
        perfilIglesia,
        getExportLabels()
      );
      setLastExportedFile(file);
      showTableNotice(t('exportDownloadedPng'));
    } catch {
      setErrorMsg(t('exportDownloadError'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareLastFile = async () => {
    if (!lastExportedFile) return;
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [lastExportedFile] })
    ) {
      try {
        await navigator.share({
          files: [lastExportedFile],
          title: t('reportTitle'),
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
  };

  const canShareFiles =
    Boolean(lastExportedFile) &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: lastExportedFile ? [lastExportedFile] : [] });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fecha) {
      setErrorMsg('Selecciona una fecha válida.');
      return;
    }

    let totalFinal = 0;
    const gruposFinal: Record<string, number> = {};

    for (const label of rotulosGrupos) {
      const raw = (cantidadesGrupos[label] ?? '').trim();
      if (raw === '') {
        setErrorMsg(`Introduce un valor para «${label}» (puede ser 0).`);
        return;
      }
      const parsed = Number(raw);
      if (!Number.isInteger(parsed) || parsed < 0) {
        setErrorMsg(`El valor de «${label}» no puede ser negativo.`);
        return;
      }
      gruposFinal[label] = parsed;
      totalFinal += parsed;
    }

    if (editingId) {
      const existing = registros.find((r) => r.id === editingId);
      const savedRecord: RegistroAsistencia = {
        id: editingId,
        fecha,
        modo: 'grupos',
        total: totalFinal,
        grupos: gruposFinal,
        tipoCulto: tipoCulto || 'Sin especificar',
        nota: nota.trim() || undefined,
        creadoEn: existing?.creadoEn || new Date().toISOString(),
      };
      const updated = registros.map((r) => (r.id === editingId ? savedRecord : r));
      onSaveRegistros(updated);
      if (pantallaActual?.id === savedRecord.id) {
        onSendToPantalla(savedRecord);
      }
      showSavedNotice(t('recordUpdated'));
      resetForm();
    } else {
      const savedRecord: RegistroAsistencia = {
        id: generateId('reg'),
        fecha,
        modo: 'grupos',
        total: totalFinal,
        grupos: gruposFinal,
        tipoCulto: tipoCulto || 'Sin especificar',
        nota: nota.trim() || undefined,
        creadoEn: new Date().toISOString(),
      };
      onSaveRegistros([savedRecord, ...registros]);
      showSavedNotice(t('attendanceSaved'));
      // Keep date and reset quantities
      const resetGroups: Record<string, string> = {};
      rotulosGrupos.forEach((r) => {
        resetGroups[r] = '0';
      });
      setCantidadesGrupos(resetGroups);
      setNota('');
    }
  };

  const handleSaveEditModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalRecord) return;
    setEditErrorMsg(null);

    if (!editFecha) {
      setEditErrorMsg('Selecciona una fecha válida.');
      return;
    }

    let totalFinal = 0;
    const gruposFinal: Record<string, number> = {};

    for (const label of editGruposKeys) {
      const raw = (editCantidades[label] ?? '').trim();
      if (raw === '') {
        setEditErrorMsg(`Introduce un valor para «${label}» (puede ser 0).`);
        return;
      }
      const parsed = Number(raw);
      if (!Number.isInteger(parsed) || parsed < 0) {
        setEditErrorMsg(`El valor de «${label}» no puede ser negativo.`);
        return;
      }
      gruposFinal[label] = parsed;
      totalFinal += parsed;
    }

    const updatedRecord: RegistroAsistencia = {
      id: editModalRecord.id,
      fecha: editFecha,
      modo: 'grupos',
      total: totalFinal,
      grupos: gruposFinal,
      tipoCulto: editTipoCulto || 'Sin especificar',
      nota: editNota.trim() || undefined,
      creadoEn: editModalRecord.creadoEn || new Date().toISOString(),
    };

    const nextRegistros = registros.map((r) =>
      r.id === editModalRecord.id ? updatedRecord : r
    );
    onSaveRegistros(nextRegistros);

    if (pantallaActual?.id === updatedRecord.id) {
      onSendToPantalla(updatedRecord);
    }
    if (editingId === updatedRecord.id) {
      resetForm();
    }

    setEditModalRecord(null);
    showSavedNotice(t('recordUpdated'));
  };

  const handleEditRow = (reg: RegistroAsistencia) => {
    const keys: string[] = [...rotulosGrupos];
    const nextG: Record<string, string> = {};

    if (reg.modo === 'simple') {
      rotulosGrupos.forEach((label, index) => {
        nextG[label] = index === 0 ? String(reg.total) : '0';
      });
    } else {
      rotulosGrupos.forEach((label) => {
        nextG[label] = String(reg.grupos?.[label] ?? 0);
      });
      if (reg.grupos) {
        Object.entries(reg.grupos).forEach(([k, v]) => {
          if (!keys.includes(k)) {
            keys.push(k);
          }
          if (!(k in nextG)) {
            nextG[k] = String(v);
          }
        });
      }
    }

    setEditModalRecord(reg);
    setEditFecha(reg.fecha);
    setEditTipoCulto(reg.tipoCulto || 'Sin especificar');
    setEditNota(reg.nota || '');
    setEditGruposKeys(keys);
    setEditCantidades(nextG);
    setEditErrorMsg(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const next = registros.filter((r) => r.id !== deleteTarget.id);
    onSaveRegistros(next);
    if (editingId === deleteTarget.id) {
      resetForm();
    }
    if (editModalRecord?.id === deleteTarget.id) {
      setEditModalRecord(null);
    }
    if (pantallaActual?.id === deleteTarget.id) {
      onSendToPantalla(null);
    }
    setDeleteTarget(null);
  };

  const handleOpenRotulos = () => {
    setDraftRotulos([...rotulosGrupos]);
    setNuevoRotulo('');
    setRotuloError(null);
    setShowRotulosModal(true);
  };

  const handleAddDraftRotulo = () => {
    const clean = nuevoRotulo.trim();
    if (!clean) {
      setRotuloError('Escribe un nombre para el nuevo grupo.');
      rotuloInputRef.current?.focus();
      return;
    }
    if (draftRotulos.some((r) => r.trim().toLowerCase() === clean.toLowerCase())) {
      setRotuloError('Ese grupo ya existe en la lista.');
      return;
    }
    setDraftRotulos((prev) => [...prev, clean]);
    setNuevoRotulo('');
    setRotuloError(null);
    requestAnimationFrame(() => {
      if (rotulosListRef.current) {
        rotulosListRef.current.scrollTop = rotulosListRef.current.scrollHeight;
      }
      rotuloInputRef.current?.focus();
    });
  };

  const handleSaveRotulos = () => {
    const pending = nuevoRotulo.trim();
    const combined = pending ? [...draftRotulos, pending] : draftRotulos;
    const cleaned = combined.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length === 0) return;
    const unique = Array.from(new Set(cleaned));
    onSaveRotulosGrupos(unique);
    setCantidadesGrupos((prev) => {
      const next: Record<string, string> = {};
      unique.forEach((label) => {
        next[label] = prev[label] ?? '0';
      });
      return next;
    });
    setNuevoRotulo('');
    setRotuloError(null);
    setShowRotulosModal(false);
  };

  const handleOpenCultos = () => {
    setDraftCultos([...tiposCulto]);
    setNuevoCulto('');
    setCultoError(null);
    setShowCultosModal(true);
  };

  const handleAddDraftCulto = () => {
    const clean = nuevoCulto.trim();
    if (!clean) {
      setCultoError('Escribe un nombre para añadir.');
      cultoInputRef.current?.focus();
      return;
    }
    if (draftCultos.some((c) => c.trim().toLowerCase() === clean.toLowerCase())) {
      setCultoError('Ese tipo de culto ya está en la lista.');
      return;
    }
    setDraftCultos((prev) => [...prev, clean]);
    setNuevoCulto('');
    setCultoError(null);
    requestAnimationFrame(() => {
      if (cultosListRef.current) {
        cultosListRef.current.scrollTop = cultosListRef.current.scrollHeight;
      }
      cultoInputRef.current?.focus();
    });
  };

  const handleSaveCultos = () => {
    const pending = nuevoCulto.trim();
    const combined = pending ? [...draftCultos, pending] : draftCultos;
    const cleaned = combined.map((s) => s.trim()).filter(Boolean);
    const hasSinEsp = cleaned.includes('Sin especificar');
    const finalList = hasSinEsp ? cleaned : ['Sin especificar', ...cleaned];
    const unique = Array.from(new Set(finalList));
    onSaveTiposCulto(unique);
    if (!unique.includes(tipoCulto)) {
      setTipoCulto(unique[0] || 'Sin especificar');
    }
    setNuevoCulto('');
    setCultoError(null);
    setShowCultosModal(false);
  };

  return (
    <div className="w-full px-4 py-6 sm:px-[24px]">
      <div className="flex flex-col items-start gap-[24px] lg:flex-row">
        {/* Left Panel: Registrar asistencia */}
        <section className="w-full rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-[28px] lg:w-[410px] xl:w-[440px] lg:shrink-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[24px] font-bold text-white">
              {editingId ? t('editRecord') : t('registerAttendance')}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[15px] text-[#9ca3b0] underline underline-offset-2 hover:text-white"
              >
                {t('cancel')}
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {/* Fecha */}
            <div>
              <label htmlFor="reg-fecha" className="block text-[16px] font-medium text-[#c4cad6]">
                {t('date')}
              </label>
              <input
                id="reg-fecha"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] font-mono-tabular text-[18px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                required
              />
            </div>

            {/* Por grupos con contador táctil (+) */}
            <div>
              <div className="space-y-3">
                {rotulosGrupos.map((label) => {
                  const currentVal = parseInt(cantidadesGrupos[label] || '0', 10);
                  const isZero = !Number.isFinite(currentVal) || currentVal <= 0;
                  return (
                    <div
                      key={label}
                      className="flex flex-col gap-2.5 rounded-[12px] border border-[#282d39] bg-[#14171d] p-4"
                    >
                      <label
                        htmlFor={`grupo-${label}`}
                        className="truncate text-[17px] font-semibold text-[#e6e8ec]"
                        title={label}
                      >
                        {label}
                      </label>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => adjustGrupoCount(label, -1)}
                          disabled={isZero}
                          aria-label={`Restar 1 a ${label}`}
                          className="inline-flex h-[64px] w-[68px] shrink-0 touch-manipulation select-none items-center justify-center rounded-[12px] border border-[#2d3340] bg-[#222630] text-[#9ca3b0] transition-transform hover:bg-[#2a2f3c] hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Minus className="h-6 w-6 stroke-[2.5]" />
                        </button>

                        <input
                          id={`grupo-${label}`}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          value={cantidadesGrupos[label] ?? '0'}
                          onChange={(e) =>
                            setCantidadesGrupos((prev) => ({
                              ...prev,
                              [label]: e.target.value,
                            }))
                          }
                          className="h-[64px] w-[80px] shrink-0 rounded-[12px] border border-[#2d3340] bg-[#12151b] px-2 text-center font-mono-tabular text-[28px] font-bold text-white [appearance:textfield] focus:border-[#F2A65A] focus:outline-hidden sm:w-[92px] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />

                        <button
                          type="button"
                          onClick={() => adjustGrupoCount(label, 1)}
                          aria-label={`Sumar 1 a ${label}`}
                          className="inline-flex h-[64px] min-w-[90px] flex-1 touch-manipulation select-none items-center justify-center rounded-[12px] bg-[#F2A65A] px-4 text-[#111318] transition-transform hover:bg-[#f5b473] active:scale-95"
                        >
                          <Plus className="h-8 w-8 stroke-[2.75]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleOpenRotulos}
                  title={tip(
                    'Editar rótulos: añade, renombra o quita los grupos del conteo',
                    'Edit labels: add, rename or remove attendance groups'
                  )}
                  className="text-[16px] font-medium text-[#F2A65A] underline decoration-[#F2A65A]/50 underline-offset-4 transition-colors hover:text-[#f6b879]"
                >
                  {t('editLabels')}
                </button>
                <span className="text-[16px] text-[#b4bac6]">
                  {t('total')}:{' '}
                  <strong className="font-mono-tabular text-[22px] font-bold text-white">
                    {totalPorGrupos}
                  </strong>
                </span>
              </div>
            </div>

            {/* Tipo de culto */}
            <div>
              <label htmlFor="reg-tipo-culto" className="block text-[16px] font-medium text-[#c4cad6]">
                {t('cultType')}
              </label>
              <select
                id="reg-tipo-culto"
                value={tipoCulto}
                onChange={(e) => setTipoCulto(e.target.value)}
                className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white focus:border-[#F2A65A] focus:outline-hidden"
              >
                {tiposCulto.map((tOpt) => (
                  <option key={tOpt} value={tOpt}>
                    {tOpt === 'Sin especificar' ? t('unspecified') : tOpt}
                  </option>
                ))}
              </select>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleOpenCultos}
                  title={tip(
                    'Editar tipos de culto: personaliza los nombres de cultos compartidos en toda la app',
                    'Edit service types: customize service labels shared across the app'
                  )}
                  className="text-[16px] font-medium text-[#F2A65A] underline decoration-[#F2A65A]/50 underline-offset-4 transition-colors hover:text-[#f6b879]"
                >
                  {t('editCultTypes')}
                </button>
              </div>
            </div>

            {/* Nota */}
            <div>
              <label htmlFor="reg-nota" className="block text-[16px] font-medium text-[#c4cad6]">
                {t('noteOptional')}
              </label>
              <input
                id="reg-nota"
                type="text"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder={t('notePlaceholder')}
                className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>

            {errorMsg && (
              <p className="text-[15px] font-medium text-red-400" role="alert">
                {errorMsg}
              </p>
            )}

            {savedNotice && (
              <p className="flex items-center gap-2 text-[15px] font-medium text-emerald-400">
                <Check className="h-5 w-5 shrink-0" />
                <span>{savedNotice}</span>
              </p>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="min-h-[52px] w-full rounded-[12px] bg-[#F2A65A] px-[28px] text-[17px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] whitespace-nowrap shrink-0 md:w-auto"
              >
                {editingId ? t('saveChanges') : t('save')}
              </button>
            </div>
          </form>
        </section>

        {/* Right Panel: Registros */}
        <section className="w-full min-w-0 flex-1 rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-[28px]">
          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-[25px] font-bold text-white">{t('recordsTitle')}</h2>
              <span className="font-mono-tabular text-[16px] text-[#b4bac6]">
                {registros.length}{' '}
                {registros.length === 1 ? t('recordSingular') : t('recordPlural')} ·{' '}
                {t('average')}:{' '}
                <strong className="font-semibold text-white">{promedio}</strong>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {tableNotice && (
                <div className="flex flex-wrap items-center gap-2.5 text-[15px] font-medium text-emerald-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{tableNotice}</span>
                  </span>
                  {canShareFiles && (
                    <button
                      type="button"
                      onClick={handleShareLastFile}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] border border-emerald-500/40 bg-emerald-500/10 px-3 text-[14px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>{t('shareReport')}</span>
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                title={tip(
                  'Importar lista: carga registros de asistencia desde Excel, CSV, PDF, Word o texto pegado',
                  'Import list: imports attendance records from Excel, CSV, PDF, Word, or pasted text'
                )}
                className="inline-flex h-[44px] items-center gap-2 rounded-full border border-[#F2A65A]/75 bg-[#211c14] px-4 text-[15px] font-medium text-[#F2A65A] transition-colors hover:bg-[#F2A65A]/20 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                <span>Importar lista</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const file = exportRegistrosPdf({
                    registros: sortedRegistros,
                    perfil: perfilIglesia,
                  });
                  showTableNotice(`PDF descargado: ${file}`);
                }}
                title={tip(
                  'Exportar PDF: descarga el historial completo de reuniones y asistencia en PDF',
                  'Export PDF: downloads the full meeting attendance history as PDF'
                )}
                className="inline-flex h-[44px] items-center gap-2 rounded-full border border-[#38BDF8]/70 bg-[#14171d] px-4 text-[15px] font-medium text-[#38BDF8] transition-colors hover:bg-[#38BDF8]/15 whitespace-nowrap shrink-0"
              >
                <FileUp className="h-4 w-4" />
                <span>Exportar PDF</span>
              </button>
            </div>
          </div>

          {sortedRegistros.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-[#2a2f3a] bg-[#14171d] px-6 py-12 text-center">
              <p className="text-[19px] font-medium text-[#e6e8ec]">{t('noAttendanceYet')}</p>
              <p className="mt-1.5 text-[16px] text-[#b0b7c4]">{t('noAttendanceHint')}</p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse text-left text-[16px]">
                <thead>
                  <tr className="border-b border-[#242832] text-[14px] font-semibold uppercase tracking-wider text-[#b0b7c4]">
                    <th className="py-3.5 pr-2.5">{t('date')}</th>
                    <th className="px-2.5 py-3.5">{t('total')}</th>
                    <th className="px-2.5 py-3.5">{t('detailCol')}</th>
                    <th className="px-2.5 py-3.5">{t('cultAndNoteCol')}</th>
                    <th className="py-3.5 pl-2.5 text-right">{t('actionsCol')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222630]">
                  {sortedRegistros.map((reg) => {
                    const isOnScreen = pantallaActual?.id === reg.id;
                    const isEditingThis = editModalRecord?.id === reg.id || editingId === reg.id;
                    const detalleText =
                      reg.modo === 'grupos' && reg.grupos
                        ? Object.entries(reg.grupos)
                            .map(([k, v]) => `${k} ${v}`)
                            .join(' · ')
                        : '—';

                    return (
                      <tr
                        key={reg.id}
                        className={`transition-colors hover:bg-[#20242d] ${
                          isEditingThis ? 'bg-[#F2A65A]/[0.06]' : ''
                        }`}
                      >
                        <td className="whitespace-nowrap py-[18px] pr-2.5 font-mono-tabular text-[16.5px] text-[#f1f3f7]">
                          {formatFechaLarga(reg.fecha)}
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-[18px] font-mono-tabular text-[20px] font-bold text-white">
                          {reg.total}
                        </td>
                        <td className="max-w-[240px] px-2.5 py-[18px] text-[15.5px] leading-snug text-[#b4bac6]">
                          {detalleText}
                        </td>
                        <td className="px-2.5 py-[18px] text-[15.5px]">
                          <div className="font-medium text-[#e6e8ec]">
                            {reg.tipoCulto || t('unspecified')}
                          </div>
                          {reg.nota && (
                            <div className="mt-0.5 text-[14.5px] text-[#b0b7c4]">{reg.nota}</div>
                          )}
                        </td>
                        <td className="whitespace-nowrap py-[18px] pl-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPantallaTarget(reg);
                                setPantallaModalMode('send');
                                setShowPantallaModal(true);
                              }}
                              title={tip(
                                'Pantalla: ajusta cómo se verá este registro y envíalo al proyector',
                                'Display: preview styling and send this record to the projector screen'
                              )}
                              className={`min-h-[42px] rounded-[10px] border px-3.5 text-[15px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                                isOnScreen
                                  ? 'border-[#F2A65A] bg-[#F2A65A]/20 text-[#F2A65A]'
                                  : 'border-[#F2A65A]/70 bg-transparent text-[#F2A65A] hover:bg-[#F2A65A]/15'
                              }`}
                            >
                              {t('viewDetails')}
                            </button>
                            <button
                              type="button"
                              disabled={isExporting}
                              onClick={(e) => {
                                e.stopPropagation();
                                void runAttendanceDownload(reg);
                              }}
                              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#222630] text-[#9ca3b0] transition-colors hover:border-[#F2A65A]/60 hover:bg-[#2a2f3c] hover:text-white disabled:opacity-50"
                              aria-label={t('downloadReportAria')}
                              title={tip(
                                'Descargar imagen: genera y descarga una tarjeta resumen en PNG de esta reunión',
                                'Download image: generate and download a PNG summary card for this service'
                              )}
                            >
                              <Download className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditRow(reg);
                              }}
                              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#222630] text-[#9ca3b0] transition-colors hover:border-[#F2A65A]/60 hover:bg-[#2a2f3c] hover:text-white"
                              aria-label={t('editRecord')}
                              title={tip(
                                'Editar registro: modifica la fecha, culto, nota o conteo por grupos',
                                'Edit record: modify date, service type, note or group counts'
                              )}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(reg);
                              }}
                              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#222630] text-[#9ca3b0] transition-colors hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-400"
                              aria-label={t('deleteRecordTitle')}
                              title={tip(
                                'Borrar registro: elimina este conteo del historial',
                                'Delete record: remove this count from history'
                              )}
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
        </section>
      </div>

      {/* Modal: Cómo se ve en pantalla */}
      <PantallaModal
        open={showPantallaModal}
        ajustes={ajustesPantalla}
        registro={pantallaTarget}
        mode={pantallaModalMode}
        onSave={(next) => {
          onSaveAjustesPantalla(next);
          setShowPantallaModal(false);
        }}
        onSend={(reg, next) => {
          onSaveAjustesPantalla(next);
          onSendToPantalla(reg);
          onOpenPantallaWindow();
          setShowPantallaModal(false);
        }}
        onClose={() => setShowPantallaModal(false)}
      />

      {/* Modal: Editar rótulos */}
      {showRotulosModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-[28px] shadow-2xl">
            <h3 className="text-[24px] font-bold text-white">Editar rótulos de grupos</h3>
            <p className="mt-1.5 text-[16px] text-[#b4bac6]">
              Añade, renombra o quita los grupos que se suman en modo «Por grupos».
            </p>

            <div ref={rotulosListRef} className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {draftRotulos.map((rotulo, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <input
                    type="text"
                    value={rotulo}
                    onChange={(e) => {
                      const next = [...draftRotulos];
                      next[i] = e.target.value;
                      setDraftRotulos(next);
                    }}
                    className="min-h-[56px] flex-1 rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                  />
                  <button
                    type="button"
                    disabled={draftRotulos.length <= 1}
                    onClick={() => setDraftRotulos(draftRotulos.filter((_, idx) => idx !== i))}
                    className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[10px] border border-[#2d3340] text-[#9ca3b0] transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-35"
                    aria-label="Quitar rótulo"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-col gap-2.5 md:flex-row md:items-center">
              <input
                ref={rotuloInputRef}
                type="text"
                value={nuevoRotulo}
                onChange={(e) => {
                  setNuevoRotulo(e.target.value);
                  if (rotuloError) setRotuloError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDraftRotulo();
                  }
                }}
                placeholder="Nuevo grupo (ej. Jóvenes)..."
                className="min-h-[56px] flex-1 rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleAddDraftRotulo}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-1.5 rounded-[12px] border border-[#2d3340] bg-[#222630] px-[28px] text-[17px] font-medium text-white hover:bg-[#2b303c] whitespace-nowrap shrink-0 md:w-auto"
              >
                <Plus className="h-5 w-5" />
                Añadir
              </button>
            </div>
            {rotuloError && <p className="mt-2 text-[15px] text-red-400">{rotuloError}</p>}

            <div className="mt-6 flex flex-col-reverse gap-2.5 md:flex-row md:justify-end">
              <button
                type="button"
                onClick={() => setShowRotulosModal(false)}
                className="min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#222630] px-[28px] text-[17px] font-medium text-[#d4d8e0] hover:text-white md:w-auto"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveRotulos}
                className="min-h-[52px] w-full rounded-[12px] bg-[#F2A65A] px-[28px] text-[17px] font-semibold text-[#111318] hover:bg-[#f5b473] md:w-auto"
              >
                Guardar rótulos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Editar tipos de culto */}
      {showCultosModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-[28px] shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[24px] font-bold text-white">Editar tipos de culto</h3>
              <span className="font-mono-tabular text-[15.5px] text-[#b0b7c4]">
                {draftCultos.length} en lista
              </span>
            </div>
            <p className="mt-1.5 text-[16px] text-[#b4bac6]">
              Se comparten entre Registro por reunión, Gráficos y Turnos del comité.
            </p>

            <div ref={cultosListRef} className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {draftCultos.map((culto, i) => {
                const isDefault = culto === 'Sin especificar';
                return (
                  <div key={i} className="flex items-center gap-2.5">
                    <input
                      type="text"
                      value={culto}
                      disabled={isDefault}
                      onChange={(e) => {
                        const next = [...draftCultos];
                        next[i] = e.target.value;
                        setDraftCultos(next);
                      }}
                      className="min-h-[56px] flex-1 rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white focus:border-[#F2A65A] focus:outline-hidden disabled:opacity-50"
                    />
                    <button
                      type="button"
                      disabled={isDefault}
                      onClick={() => setDraftCultos(draftCultos.filter((_, idx) => idx !== i))}
                      className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[10px] border border-[#2d3340] text-[#9ca3b0] transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-30"
                      aria-label="Borrar tipo de culto"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-col gap-2.5 md:flex-row md:items-center">
              <input
                ref={cultoInputRef}
                type="text"
                value={nuevoCulto}
                onChange={(e) => {
                  setNuevoCulto(e.target.value);
                  if (cultoError) setCultoError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDraftCulto();
                  }
                }}
                placeholder="Nuevo tipo de culto o comité..."
                className="min-h-[56px] flex-1 rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleAddDraftCulto}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-1.5 rounded-[12px] border border-[#2d3340] bg-[#222630] px-[28px] text-[17px] font-medium text-white hover:bg-[#2b303c] whitespace-nowrap shrink-0 md:w-auto"
              >
                <Plus className="h-5 w-5" />
                Añadir
              </button>
            </div>
            {cultoError && <p className="mt-2 text-[15px] text-red-400">{cultoError}</p>}

            <div className="mt-6 flex flex-col-reverse gap-2.5 md:flex-row md:justify-end">
              <button
                type="button"
                onClick={() => setShowCultosModal(false)}
                className="min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#222630] px-[28px] text-[17px] font-medium text-[#d4d8e0] hover:text-white md:w-auto"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCultos}
                className="min-h-[52px] w-full rounded-[12px] bg-[#F2A65A] px-[28px] text-[17px] font-semibold text-[#111318] hover:bg-[#f5b473] md:w-auto"
              >
                Guardar tipos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Editar registro de asistencia */}
      {editModalRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-registro-modal-title"
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-[28px] shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="edit-registro-modal-title" className="text-[24px] font-bold text-white">
                  {t('editRecord')}
                </h3>
                <p className="mt-1 text-[16px] text-[#b4bac6]">{t('editRecordSubtitle')}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditModalRecord(null)}
                className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[12px] text-[#b0b7c4] transition-colors hover:bg-[#252a34] hover:text-white"
                aria-label={t('close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditModal} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-reg-fecha" className="block text-[16px] font-medium text-[#c4cad6]">
                    {t('date')}
                  </label>
                  <input
                    id="edit-reg-fecha"
                    type="date"
                    value={editFecha}
                    onChange={(e) => setEditFecha(e.target.value)}
                    className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] font-mono-tabular text-[18px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="edit-reg-culto" className="block text-[16px] font-medium text-[#c4cad6]">
                    {t('cultType')}
                  </label>
                  <select
                    id="edit-reg-culto"
                    value={editTipoCulto}
                    onChange={(e) => setEditTipoCulto(e.target.value)}
                    className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                  >
                    {editCultOptions.map((c) => (
                      <option key={c} value={c}>
                        {c === 'Sin especificar' ? t('unspecified') : c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                {editGruposKeys.map((label) => {
                  const currentVal = parseInt(editCantidades[label] || '0', 10);
                  const isZero = !Number.isFinite(currentVal) || currentVal <= 0;
                  return (
                    <div
                      key={label}
                      className="flex flex-col gap-2.5 rounded-[12px] border border-[#282d39] bg-[#14171d] p-4"
                    >
                      <label
                        htmlFor={`edit-grupo-${label}`}
                        className="truncate text-[17px] font-semibold text-[#e6e8ec]"
                        title={label}
                      >
                        {label}
                      </label>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => adjustEditGrupoCount(label, -1)}
                          disabled={isZero}
                          aria-label={`${t('subtractOneAria')} ${label}`}
                          className="inline-flex h-[64px] w-[68px] shrink-0 touch-manipulation select-none items-center justify-center rounded-[12px] border border-[#2d3340] bg-[#222630] text-[#9ca3b0] transition-transform hover:bg-[#2a2f3c] hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Minus className="h-6 w-6 stroke-[2.5]" />
                        </button>

                        <input
                          id={`edit-grupo-${label}`}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          value={editCantidades[label] ?? '0'}
                          onChange={(e) =>
                            setEditCantidades((prev) => ({
                              ...prev,
                              [label]: e.target.value,
                            }))
                          }
                          className="h-[64px] w-[80px] shrink-0 rounded-[12px] border border-[#2d3340] bg-[#12151b] px-2 text-center font-mono-tabular text-[28px] font-bold text-white [appearance:textfield] focus:border-[#F2A65A] focus:outline-hidden sm:w-[92px] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />

                        <button
                          type="button"
                          onClick={() => adjustEditGrupoCount(label, 1)}
                          aria-label={`${t('addOneAria')} ${label}`}
                          className="inline-flex h-[64px] min-w-[90px] flex-1 touch-manipulation select-none items-center justify-center rounded-[12px] bg-[#F2A65A] px-4 text-[#111318] transition-transform hover:bg-[#f5b473] active:scale-95"
                        >
                          <Plus className="h-8 w-8 stroke-[2.75]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between rounded-[12px] border border-[#282d39] bg-[#12151b] px-4 py-3">
                <span className="text-[17px] font-medium text-[#b4bac6]">{t('total')}</span>
                <strong className="font-mono-tabular text-[26px] font-bold text-[#F2A65A]">
                  {editTotalCalculated}
                </strong>
              </div>

              <div>
                <label htmlFor="edit-reg-nota" className="block text-[16px] font-medium text-[#c4cad6]">
                  {t('noteOptional')}
                </label>
                <input
                  id="edit-reg-nota"
                  type="text"
                  value={editNota}
                  onChange={(e) => setEditNota(e.target.value)}
                  placeholder={t('notePlaceholder')}
                  className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                />
              </div>

              {editErrorMsg && (
                <p className="text-[15px] font-medium text-red-400" role="alert">
                  {editErrorMsg}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 md:flex-row md:items-center md:justify-end">
                <button
                  type="button"
                  onClick={() => setEditModalRecord(null)}
                  className="min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#222630] px-[28px] text-[17px] font-medium text-[#d4d8e0] transition-colors hover:bg-[#2a2f3c] hover:text-white md:w-auto"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[52px] w-full rounded-[12px] bg-[#F2A65A] px-[28px] text-[17px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] md:w-auto"
                >
                  {t('saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t('deleteRecordTitle')}
        message={
          deleteTarget
            ? `¿Seguro que quieres borrar el registro del ${formatFechaLarga(deleteTarget.fecha)} (${deleteTarget.total} ${t('peopleUnit')})? Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Import List Modal */}
      <RegistroImportModal
        open={showImportModal}
        registros={registros}
        rotulosGrupos={rotulosGrupos}
        tiposCulto={tiposCulto}
        onClose={() => setShowImportModal(false)}
        onImportConfirm={(newRegistros) => {
          onSaveRegistros([...newRegistros, ...registros]);
          showTableNotice(
            `${newRegistros.length} ${newRegistros.length === 1 ? 'reunión importada' : 'reuniones importadas'}`
          );
        }}
      />
    </div>
  );
};
