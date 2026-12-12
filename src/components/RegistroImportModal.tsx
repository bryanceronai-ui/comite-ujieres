import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  FileText,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { RegistroAsistencia } from '../types';
import {
  downloadRegistrosImportTemplate,
  ImportedRegistroDraft,
  parseDocumentForRegistros,
  parsePastedTextForRegistros,
} from '../utils/registrosDocumentImport';
import { generateId } from '../utils/storage';
import { useHoverTip } from '../utils/useHoverTip';

interface RegistroImportModalProps {
  open: boolean;
  registros: RegistroAsistencia[];
  rotulosGrupos: string[];
  tiposCulto: string[];
  onClose: () => void;
  onImportConfirm: (newRegistros: RegistroAsistencia[]) => void;
}

type ImportSourceTab = 'file' | 'paste';

export const RegistroImportModal: React.FC<RegistroImportModalProps> = ({
  open,
  registros,
  rotulosGrupos,
  tiposCulto,
  onClose,
  onImportConfirm,
}) => {
  const tip = useHoverTip();

  const [sourceTab, setSourceTab] = useState<ImportSourceTab>('file');
  const [pastedText, setPastedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<ImportedRegistroDraft[] | null>(null);
  const [bulkCulto, setBulkCulto] = useState<string>(
    tiposCulto.find((c) => c !== 'Sin especificar') || tiposCulto[0] || 'Culto Dominical'
  );
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const cultoOptions = useMemo(() => {
    const base = tiposCulto.length > 0 ? tiposCulto : ['Sin especificar'];
    return Array.from(new Set(base));
  }, [tiposCulto]);

  if (!open) return null;

  const resetModalState = () => {
    setDrafts(null);
    setWarnings([]);
    setFileName(null);
    setLoading(false);
  };

  const handleClose = () => {
    resetModalState();
    setPastedText('');
    onClose();
  };

  const handleFileSelected = async (file: File) => {
    setLoading(true);
    setWarnings([]);
    setFileName(file.name);
    try {
      const result = await parseDocumentForRegistros(
        file,
        registros,
        rotulosGrupos,
        tiposCulto
      );
      setWarnings(result.warnings);
      if (result.rows.length > 0) {
        setDrafts(result.rows);
      } else {
        setDrafts(null);
      }
    } catch {
      setWarnings([
        'No se pudo leer ese archivo. Verifica que sea un Excel (.xlsx/.csv), PDF con texto, Word (.docx) o archivo de texto válido.',
      ]);
      setDrafts(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzePastedText = () => {
    setWarnings([]);
    setFileName(null);
    const result = parsePastedTextForRegistros(
      pastedText,
      registros,
      rotulosGrupos,
      tiposCulto
    );
    setWarnings(result.warnings);
    if (result.rows.length > 0) {
      setDrafts(result.rows);
    } else {
      setDrafts(null);
    }
  };

  const selectedValidCount = drafts
    ? drafts.filter((r) => r.selected && Boolean(r.fecha) && r.total >= 0).length
    : 0;
  const missingDateSelectedCount = drafts
    ? drafts.filter((r) => r.selected && !r.fecha).length
    : 0;
  const duplicateCount = drafts ? drafts.filter((r) => r.isDuplicate).length : 0;
  const unspecifiedCultoSelectedCount = drafts
    ? drafts.filter((r) => r.selected && r.tipoCulto === 'Sin especificar').length
    : 0;

  const handleToggleAll = (checked: boolean) => {
    if (!drafts) return;
    setDrafts(drafts.map((r) => ({ ...r, selected: checked })));
  };

  const handleApplyBulkCulto = () => {
    if (!drafts || !bulkCulto.trim()) return;
    setDrafts(
      drafts.map((r) =>
        r.selected && r.tipoCulto === 'Sin especificar'
          ? { ...r, tipoCulto: bulkCulto.trim() }
          : r
      )
    );
  };

  const handleUpdateDraft = (
    tempId: string,
    patch: Partial<ImportedRegistroDraft>
  ) => {
    if (!drafts) return;
    setDrafts(drafts.map((r) => (r.tempId === tempId ? { ...r, ...patch } : r)));
  };

  const handleUpdateDraftGroupCount = (
    tempId: string,
    groupLabel: string,
    rawValue: string
  ) => {
    if (!drafts) return;
    const parsed = Math.max(0, parseInt(rawValue || '0', 10) || 0);
    setDrafts(
      drafts.map((r) => {
        if (r.tempId !== tempId) return r;
        const nextGrupos = { ...r.grupos, [groupLabel]: parsed };
        const nextTotal = Object.values(nextGrupos).reduce((acc, v) => acc + v, 0);
        return { ...r, grupos: nextGrupos, total: nextTotal };
      })
    );
  };

  const handleRemoveDraft = (tempId: string) => {
    if (!drafts) return;
    const next = drafts.filter((r) => r.tempId !== tempId);
    setDrafts(next.length > 0 ? next : null);
  };

  const handleConfirm = () => {
    if (!drafts) return;
    const nowIso = new Date().toISOString();
    const newRecords: RegistroAsistencia[] = [];

    for (const row of drafts) {
      if (!row.selected || !row.fecha) continue;
      const groupEntries = Object.entries(row.grupos).filter(
        ([, val]) => Number.isInteger(val) && val >= 0
      );
      const hasGrupos = groupEntries.length > 0;
      const cleanGrupos = hasGrupos ? Object.fromEntries(groupEntries) : undefined;
      const totalFinal = cleanGrupos
        ? Object.values(cleanGrupos).reduce((acc, v) => acc + v, 0)
        : Math.max(0, Math.round(row.total));

      newRecords.push({
        id: generateId('reg'),
        fecha: row.fecha,
        modo: cleanGrupos ? 'grupos' : 'simple',
        total: totalFinal,
        grupos: cleanGrupos,
        tipoCulto: row.tipoCulto.trim() || 'Sin especificar',
        nota: row.nota.trim() || undefined,
        creadoEn: nowIso,
      });
    }

    if (newRecords.length === 0) return;
    onImportConfirm(newRecords);
    resetModalState();
    setPastedText('');
    onClose();
  };

  const handleDownloadTemplate = () => {
    const saved = downloadRegistrosImportTemplate(rotulosGrupos, tiposCulto);
    setTemplateNotice(`Plantilla descargada: ${saved}`);
    window.setTimeout(() => setTemplateNotice(null), 4000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="registro-import-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col rounded-2xl border border-[#2d3340] bg-[#1a1d24] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#242832] px-5 py-4 sm:px-6">
          <div>
            <h2 id="registro-import-modal-title" className="text-[21px] font-bold text-white">
              Importar lista de asistencia por reunión
            </h2>
            <p className="mt-0.5 text-[14.5px] text-[#b4bac6]">
              Lectura 100 % local desde Excel, CSV, PDF con texto o Word. Revisa fechas, totales y
              desglose por grupos antes de guardar.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2d3340] bg-[#222630] text-[#b4bac6] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {!drafts ? (
            <div className="space-y-4">
              {/* Source switcher + Template Download */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-[#2d3340] bg-[#12151b] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSourceTab('file');
                      setWarnings([]);
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 text-[14.5px] font-semibold transition-colors ${
                      sourceTab === 'file'
                        ? 'bg-[#F2A65A] text-[#111318]'
                        : 'text-[#b4bac6] hover:text-white'
                    }`}
                  >
                    <Upload className="h-4 w-4" />
                    <span>Subir documento</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSourceTab('paste');
                      setWarnings([]);
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 text-[14.5px] font-semibold transition-colors ${
                      sourceTab === 'paste'
                        ? 'bg-[#F2A65A] text-[#111318]'
                        : 'text-[#b4bac6] hover:text-white'
                    }`}
                  >
                    <ClipboardPaste className="h-4 w-4" />
                    <span>Pegar lista / texto</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  title={tip(
                    'Genera un archivo Excel con tus grupos actuales listos para rellenar',
                    'Generates an Excel template with your current attendance groups ready to fill'
                  )}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#38BDF8]/50 bg-[#121e28] px-3.5 text-[14px] font-medium text-[#7dd3fc] transition-colors hover:bg-[#38BDF8]/15"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Descargar plantilla Excel</span>
                </button>
              </div>

              {templateNotice && (
                <p className="flex items-center gap-2 text-[14px] font-medium text-emerald-400">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{templateNotice}</span>
                </p>
              )}

              {sourceTab === 'file' ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleFileSelected(file);
                  }}
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                    dragOver
                      ? 'border-[#F2A65A] bg-[#F2A65A]/10'
                      : 'border-[#2d3340] bg-[#14171d] hover:border-[#3e4658]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv,.ods,.pdf,.docx,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFileSelected(file);
                      e.target.value = '';
                    }}
                  />

                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F2A65A]/30 bg-[#211c14] text-[#F2A65A]">
                    <FileText className="h-7 w-7" />
                  </div>

                  <p className="mt-4 text-[17.5px] font-semibold text-white">
                    {loading
                      ? `Leyendo «${fileName || 'documento'}»...`
                      : 'Arrastra aquí tu archivo o selecciónalo desde tu equipo'}
                  </p>
                  <p className="mt-1.5 max-w-xl text-[14.5px] text-[#9aa3b2]">
                    Compatible con Excel (`.xlsx`, `.xls`), CSV (`.csv`), PDF con texto (`.pdf`),
                    Word (`.docx`) y texto (`.txt`).
                  </p>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-[12px] bg-[#F2A65A] px-6 text-[15.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] disabled:opacity-60"
                  >
                    <Upload className="h-4 w-4" />
                    <span>{loading ? 'Procesando...' : 'Elegir archivo'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <label
                    htmlFor="reg-paste-textarea"
                    className="block text-[14.5px] font-medium text-[#c4cad6]"
                  >
                    Pega filas desde Excel, Google Sheets, Word o un listado por líneas (ej.
                    «Fecha, Culto, Total, Nota» o con desglose por grupos):
                  </label>
                  <textarea
                    id="reg-paste-textarea"
                    rows={8}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder={`15/03/2026, Culto Dominical, 84, Santa Cena\n18/03/2026 | Culto de Oración | Adultos 35 · Jóvenes 14 | Buena participación`}
                    className="w-full rounded-xl border border-[#2d3340] bg-[#12151b] p-4 text-[15px] text-white placeholder:text-[#6f7889] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAnalyzePastedText}
                      disabled={!pastedText.trim()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[#F2A65A] px-5 text-[15.5px] font-semibold text-[#111318] hover:bg-[#f5b473] disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Analizar lista</span>
                    </button>
                  </div>
                </div>
              )}

              {warnings.length > 0 && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-[14.5px] text-amber-200">
                  {warnings.map((w, idx) => (
                    <p key={idx} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F2A65A]" />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Preview Summary & Controls */}
              <div className="flex flex-col gap-3 rounded-xl border border-[#262b36] bg-[#14171d] p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-3 text-[14.5px]">
                  <span className="font-semibold text-white">
                    {fileName ? `Archivo: ${fileName}` : 'Lista analizada'}
                  </span>
                  <span className="text-[#525a69]">·</span>
                  <span className="font-mono-tabular text-emerald-300">
                    {selectedValidCount} listos de {drafts.length}
                  </span>
                  {duplicateCount > 0 && (
                    <>
                      <span className="text-[#525a69]">·</span>
                      <span className="font-mono-tabular text-[#F2A65A]">
                        {duplicateCount} posibles duplicados (desmarcados)
                      </span>
                    </>
                  )}
                  {missingDateSelectedCount > 0 && (
                    <>
                      <span className="text-[#525a69]">·</span>
                      <span className="font-mono-tabular text-amber-300">
                        {missingDateSelectedCount} sin fecha
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleAll(true)}
                    className="rounded-lg border border-[#2d3340] bg-[#1a1d24] px-3 py-1.5 text-[13.5px] font-medium text-[#e6e8ec] hover:border-[#F2A65A]"
                  >
                    Marcar todos
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAll(false)}
                    className="rounded-lg border border-[#2d3340] bg-[#1a1d24] px-3 py-1.5 text-[13.5px] font-medium text-[#b4bac6] hover:text-white"
                  >
                    Desmarcar todos
                  </button>
                  <button
                    type="button"
                    onClick={resetModalState}
                    className="rounded-lg border border-[#2d3340] bg-[#1a1d24] px-3 py-1.5 text-[13.5px] font-medium text-[#7dd3fc] hover:border-[#38BDF8]"
                  >
                    Cambiar origen
                  </button>
                </div>
              </div>

              {/* Bulk assign tipo de culto when rows are Sin especificar */}
              {unspecifiedCultoSelectedCount > 0 && (
                <div className="flex flex-col gap-2.5 rounded-xl border border-[#F2A65A]/35 bg-[#211c14]/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[14px] text-[#f6d3a5]">
                    Hay <strong className="font-mono-tabular">{unspecifiedCultoSelectedCount}</strong>{' '}
                    reuniones seleccionadas sin tipo de culto detectado:
                  </p>
                  <div className="flex items-center gap-2">
                    <select
                      value={bulkCulto}
                      onChange={(e) => setBulkCulto(e.target.value)}
                      aria-label="Tipo de culto a aplicar"
                      className="min-h-[38px] rounded-lg border border-[#2d3340] bg-[#12151b] px-3 text-[14px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                    >
                      {cultoOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleApplyBulkCulto}
                      title={tip(
                        'Asigna este tipo de culto a todas las filas seleccionadas sin culto definido',
                        'Assigns this service type to all selected rows without a specified service'
                      )}
                      className="min-h-[38px] shrink-0 rounded-lg bg-[#F2A65A] px-3.5 text-[13.5px] font-semibold text-[#111318] hover:bg-[#f5b473]"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              )}

              <datalist id="reg-import-cultos-datalist">
                {cultoOptions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>

              {/* Editable Preview Table */}
              <div className="overflow-x-auto rounded-xl border border-[#262b36] bg-[#14171d]">
                <table className="w-full min-w-[820px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[#242832] bg-[#101319] text-[12px] font-semibold uppercase tracking-wider text-[#9aa3b2]">
                      <th className="w-10 px-3 py-3 text-center">Inc.</th>
                      <th className="w-40 px-3 py-3">Fecha</th>
                      <th className="w-24 px-3 py-3">Total</th>
                      <th className="px-3 py-3">Desglose por grupos</th>
                      <th className="w-48 px-3 py-3">Tipo de culto</th>
                      <th className="w-48 px-3 py-3">Nota</th>
                      <th className="w-11 px-3 py-3 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#20242e]">
                    {drafts.map((row) => {
                      const groupKeys = Object.keys(row.grupos);
                      return (
                        <tr
                          key={row.tempId}
                          className={row.selected ? 'bg-transparent' : 'bg-[#101319]/60 opacity-65'}
                        >
                          <td className="px-3 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={row.selected}
                              onChange={(e) =>
                                handleUpdateDraft(row.tempId, { selected: e.target.checked })
                              }
                              aria-label={`Incluir registro ${row.fecha || 'sin fecha'}`}
                              className="h-4 w-4 rounded border-[#3a4252] bg-[#12151b] accent-[#F2A65A]"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="date"
                              value={row.fecha}
                              onChange={(e) =>
                                handleUpdateDraft(row.tempId, { fecha: e.target.value })
                              }
                              className={`w-full rounded-lg border bg-[#12151b] px-2.5 py-1.5 font-mono-tabular text-[13.5px] text-white focus:outline-hidden [color-scheme:dark] ${
                                row.fecha
                                  ? 'border-[#262b36] focus:border-[#F2A65A]'
                                  : 'border-amber-500/60 focus:border-[#F2A65A]'
                              }`}
                            />
                            {row.isDuplicate && (
                              <span className="mt-1 inline-block text-[11.5px] font-medium text-[#F2A65A]">
                                {row.duplicateReason || 'Posible duplicado'}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            {groupKeys.length > 0 ? (
                              <div className="rounded-lg border border-[#262b36] bg-[#101319] px-2.5 py-1.5 text-center font-mono-tabular text-[15px] font-bold text-white">
                                {row.total}
                              </div>
                            ) : (
                              <input
                                type="number"
                                min={0}
                                value={row.total}
                                onChange={(e) =>
                                  handleUpdateDraft(row.tempId, {
                                    total: Math.max(0, parseInt(e.target.value || '0', 10) || 0),
                                  })
                                }
                                className="w-full rounded-lg border border-[#262b36] bg-[#12151b] px-2.5 py-1.5 text-center font-mono-tabular text-[15px] font-bold text-white focus:border-[#F2A65A] focus:outline-hidden"
                              />
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            {groupKeys.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {groupKeys.map((gLabel) => (
                                  <label
                                    key={gLabel}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#262b36] bg-[#12151b] px-2 py-1 text-[12.5px] text-[#d4d8e0]"
                                  >
                                    <span className="max-w-[95px] truncate">{gLabel}</span>
                                    <input
                                      type="number"
                                      min={0}
                                      value={row.grupos[gLabel] ?? 0}
                                      onChange={(e) =>
                                        handleUpdateDraftGroupCount(
                                          row.tempId,
                                          gLabel,
                                          e.target.value
                                        )
                                      }
                                      className="w-12 rounded border border-[#2d3340] bg-[#1a1d24] px-1 py-0.5 text-center font-mono-tabular text-[12.5px] font-semibold text-white focus:border-[#F2A65A] focus:outline-hidden"
                                    />
                                  </label>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[13px] text-[#8e96a6]">
                                Conteo general (sin desglose)
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="text"
                              list="reg-import-cultos-datalist"
                              value={row.tipoCulto}
                              onChange={(e) =>
                                handleUpdateDraft(row.tempId, { tipoCulto: e.target.value })
                              }
                              className="w-full rounded-lg border border-[#262b36] bg-[#12151b] px-2.5 py-1.5 text-[13.5px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="text"
                              value={row.nota}
                              onChange={(e) =>
                                handleUpdateDraft(row.tempId, { nota: e.target.value })
                              }
                              placeholder="—"
                              className="w-full rounded-lg border border-[#262b36] bg-[#12151b] px-2.5 py-1.5 text-[13.5px] text-[#e6e8ec] placeholder:text-[#6f7889] focus:border-[#F2A65A] focus:outline-hidden"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveDraft(row.tempId)}
                              aria-label={`Quitar fila ${row.fecha}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#262b36] bg-[#1a1d24] text-[#9aa3b2] hover:border-red-500/40 hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#242832] px-5 py-4 sm:px-6">
          <p className="text-[13px] text-[#9aa3b2]">
            Cada reunión importada se incorporará al historial y a las gráficas de asistencia.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-[44px] rounded-[12px] border border-[#2d3340] bg-[#222630] px-5 text-[15px] font-medium text-[#e6e8ec] hover:text-white"
            >
              Cancelar
            </button>
            {drafts && (
              <button
                type="button"
                disabled={selectedValidCount === 0}
                onClick={handleConfirm}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[#F2A65A] px-6 text-[15.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>
                  Importar {selectedValidCount}{' '}
                  {selectedValidCount === 1 ? 'reunión' : 'reuniones'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
