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
import { RefamPersona, RefamPunto, ZonaVizcaya } from '../types';
import {
  downloadRefamImportTemplate,
  ImportedRefamDraft,
  parseDocumentForRefam,
  parsePastedTextForRefam,
} from '../utils/refamDocumentImport';
import { generateId } from '../utils/storage';
import { useHoverTip } from '../utils/useHoverTip';

interface RefamImportModalProps {
  open: boolean;
  existingPuntos: RefamPunto[];
  existingPersonas: RefamPersona[];
  zonasVizcaya: ZonaVizcaya[];
  onClose: () => void;
  onImportConfirm: (nextPuntos: RefamPunto[], nextPersonas: RefamPersona[], summaryText: string) => void;
}

function normalizeNameKey(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export const RefamImportModal: React.FC<RefamImportModalProps> = ({
  open,
  existingPuntos,
  existingPersonas,
  zonasVizcaya,
  onClose,
  onImportConfirm,
}) => {
  const tip = useHoverTip();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [sourceTab, setSourceTab] = useState<'file' | 'paste'>('file');
  const [pastedText, setPastedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState('');
  const [drafts, setDrafts] = useState<ImportedRefamDraft[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);

  const selectedCount = useMemo(
    () => (drafts ? drafts.filter((d) => d.selected && (d.puntoNombre.trim() || d.personaNombre.trim())).length : 0),
    [drafts]
  );

  const duplicateCount = useMemo(
    () => (drafts ? drafts.filter((d) => d.isDuplicate).length : 0),
    [drafts]
  );

  if (!open) return null;

  const resetModalState = () => {
    setDrafts(null);
    setWarnings([]);
    setFileName('');
    setLoading(false);
    setDragOver(false);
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
      const result = await parseDocumentForRefam(
        file,
        zonasVizcaya,
        existingPuntos,
        existingPersonas
      );
      setWarnings(result.warnings);
      if (result.rows.length > 0) {
        setDrafts(result.rows);
      } else {
        setDrafts(null);
      }
    } catch (err) {
      setWarnings([
        err instanceof Error
          ? err.message
          : 'No se pudo leer el archivo seleccionado. Verifica que no esté dañado.',
      ]);
      setDrafts(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzePastedText = () => {
    setWarnings([]);
    const result = parsePastedTextForRefam(
      pastedText,
      zonasVizcaya,
      existingPuntos,
      existingPersonas
    );
    setWarnings(result.warnings);
    if (result.rows.length > 0) {
      setDrafts(result.rows);
    } else {
      setDrafts(null);
    }
  };

  const handleUpdateDraft = (tempId: string, patch: Partial<ImportedRefamDraft>) => {
    setDrafts((prev) =>
      prev ? prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d)) : prev
    );
  };

  const handleRemoveDraft = (tempId: string) => {
    setDrafts((prev) => {
      if (!prev) return null;
      const next = prev.filter((d) => d.tempId !== tempId);
      return next.length > 0 ? next : null;
    });
  };

  const handleSelectAllToggle = (checked: boolean) => {
    setDrafts((prev) => (prev ? prev.map((d) => ({ ...d, selected: checked })) : prev));
  };

  const handleConfirm = () => {
    if (!drafts) return;
    const validRows = drafts.filter(
      (d) => d.selected && (d.puntoNombre.trim().length > 0 || d.personaNombre.trim().length > 0)
    );
    if (validRows.length === 0) return;

    const nowIso = new Date().toISOString();
    const workingPuntos = existingPuntos.map((pt) => ({ ...pt }));
    const puntoByKey = new Map<string, RefamPunto>();
    workingPuntos.forEach((pt) => {
      const k = normalizeNameKey(pt.nombre);
      if (k) puntoByKey.set(k, pt);
    });

    const newPuntosCountStart = workingPuntos.length;
    const newPersonas: RefamPersona[] = [];
    const seenPersonKeys = new Set<string>(
      existingPersonas.map((p) => `${p.puntoRefamId}|${normalizeNameKey(p.nombre)}`)
    );

    validRows.forEach((row) => {
      const rawPointName =
        row.puntoNombre.trim() ||
        (row.personaNombre.trim() ? `Casa ${row.personaNombre.trim()}` : '');
      if (!rawPointName) return;

      const ptKey = normalizeNameKey(rawPointName);
      let targetPoint = puntoByKey.get(ptKey);

      if (!targetPoint) {
        targetPoint = {
          id: generateId('refam_p'),
          nombre: rawPointName,
          direccion: row.direccion.trim(),
          zonaBarrio: row.zonaBarrio.trim(),
          equipoEvangelismo: row.equipoEvangelismo,
          diaHora: row.diaHora.trim(),
          estado: 'activa',
          notas: row.personaNombre.trim() ? '' : row.nota.trim(),
          reuniones: [],
          creadoEn: nowIso,
        };
        workingPuntos.push(targetPoint);
        puntoByKey.set(ptKey, targetPoint);
      }

      const personName = row.personaNombre.trim();
      if (personName) {
        const compKey = `${targetPoint.id}|${normalizeNameKey(personName)}`;
        if (!seenPersonKeys.has(compKey)) {
          seenPersonKeys.add(compKey);
          newPersonas.push({
            id: generateId('refam_per'),
            puntoRefamId: targetPoint.id,
            nombre: personName,
            telefono: row.telefono.trim(),
            direccion: row.direccion.trim() || targetPoint.direccion,
            zonaBarrio: row.zonaBarrio.trim() || targetPoint.zonaBarrio,
            nota: row.nota.trim(),
            historialVisitas: [],
            creadoEn: nowIso,
          });
        }
      }
    });

    const addedPuntosCount = workingPuntos.length - newPuntosCountStart;
    const mergedPersonas = [...newPersonas, ...existingPersonas];

    const summaryParts: string[] = [];
    if (addedPuntosCount > 0) {
      summaryParts.push(`${addedPuntosCount} ${addedPuntosCount === 1 ? 'casa' : 'casas'}`);
    }
    if (newPersonas.length > 0) {
      summaryParts.push(
        `${newPersonas.length} ${newPersonas.length === 1 ? 'participante' : 'participantes'}`
      );
    }
    const summaryText =
      summaryParts.length > 0
        ? `Importado: ${summaryParts.join(' y ')}`
        : 'Lista REFAM revisada sin elementos nuevos';

    onImportConfirm(workingPuntos, mergedPersonas, summaryText);
    resetModalState();
    setPastedText('');
    onClose();
  };

  const handleDownloadTemplate = () => {
    const saved = downloadRefamImportTemplate();
    setTemplateNotice(`Plantilla descargada: ${saved}`);
    window.setTimeout(() => setTemplateNotice(null), 4000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refam-import-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col rounded-2xl border border-[#2d3340] bg-[#1a1d24] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#242832] px-5 py-4 sm:px-6">
          <div>
            <h2 id="refam-import-modal-title" className="text-[21px] font-bold text-white">
              Importar lista REFAM (casas y participantes)
            </h2>
            <p className="mt-0.5 text-[14.5px] text-[#b4bac6]">
              Lectura 100 % local desde Excel, CSV, PDF con texto o Word. Revisa casas, barrios y
              participantes antes de guardar.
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
                    'Genera un archivo Excel modelo con columnas para casas REFAM y participantes',
                    'Generates a sample Excel file with columns for REFAM houses and participants'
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
                    htmlFor="refam-paste-textarea"
                    className="block text-[14.5px] font-medium text-[#c4cad6]"
                  >
                    Pega filas desde Excel, Google Sheets, Word o un listado por líneas (ej. «Casa
                    REFAM, Dirección, Zona, Día y hora, Participante, Teléfono»):
                  </label>
                  <textarea
                    id="refam-paste-textarea"
                    rows={8}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder={`Casa Familia Pérez, Calle San Vicente 24, Barakaldo Centro, Martes 7:30 PM, Carlos Pérez, 645 310 218\nCasa Hna. Lucía Gómez, Av. Zumalacárregui 18, Cruces, Jueves 7:00 PM, Andrea Molina, 688 941 330`}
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
                <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-[14.5px] text-amber-200">
                  {warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Preview Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#282d39] bg-[#12151b] px-4 py-3">
                <div className="flex flex-wrap items-center gap-3 text-[14.5px]">
                  <span className="font-semibold text-white">
                    {drafts.length} {drafts.length === 1 ? 'fila detectada' : 'filas detectadas'}
                  </span>
                  {fileName && (
                    <span className="rounded-md bg-[#1e222d] px-2.5 py-0.5 text-[13px] text-[#9aa3b2]">
                      {fileName}
                    </span>
                  )}
                  <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-[13px] font-semibold text-emerald-300">
                    {selectedCount} para importar
                  </span>
                  {duplicateCount > 0 && (
                    <span className="rounded-md bg-amber-500/15 px-2.5 py-0.5 text-[13px] font-medium text-amber-300">
                      {duplicateCount} duplicados omitidos por defecto
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectAllToggle(selectedCount < drafts.length)}
                    className="rounded-lg border border-[#2d3340] bg-[#1a1d24] px-3 py-1.5 text-[13.5px] font-medium text-[#d4d8e0] hover:text-white"
                  >
                    {selectedCount < drafts.length ? 'Marcar todos' : 'Desmarcar todos'}
                  </button>
                  <button
                    type="button"
                    onClick={resetModalState}
                    className="rounded-lg border border-[#2d3340] bg-[#1a1d24] px-3 py-1.5 text-[13.5px] font-medium text-[#F2A65A] hover:bg-[#222630]"
                  >
                    Cargar otro archivo
                  </button>
                </div>
              </div>

              {warnings.length > 0 && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-[13.5px] text-amber-200">
                  {warnings.join(' ')}
                </div>
              )}

              {/* Editable Preview Table */}
              <div className="overflow-x-auto rounded-xl border border-[#242832] bg-[#12151b]">
                <table className="w-full min-w-[960px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[#242832] bg-[#161920] text-[12px] font-semibold uppercase tracking-wider text-[#9aa3b2]">
                      <th className="w-10 px-3 py-3 text-center">Inc.</th>
                      <th className="px-3 py-3">Casa / Punto REFAM *</th>
                      <th className="px-3 py-3">Participante</th>
                      <th className="px-3 py-3">Teléfono</th>
                      <th className="px-3 py-3">Dirección</th>
                      <th className="px-3 py-3">Zona / Barrio</th>
                      <th className="px-3 py-3">Día y hora</th>
                      <th className="w-12 px-3 py-3 text-right">Quitar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f232d]">
                    {drafts.map((row) => (
                      <tr
                        key={row.tempId}
                        className={`${
                          row.selected ? 'bg-transparent' : 'opacity-50'
                        } hover:bg-[#191d25]`}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={(e) =>
                              handleUpdateDraft(row.tempId, { selected: e.target.checked })
                            }
                            aria-label={`Incluir ${row.puntoNombre || row.personaNombre}`}
                            className="h-4 w-4 accent-[#F2A65A]"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={row.puntoNombre}
                            onChange={(e) =>
                              handleUpdateDraft(row.tempId, { puntoNombre: e.target.value })
                            }
                            className="w-full min-w-[165px] rounded-lg border border-[#282d39] bg-[#0d0f14] px-2.5 py-1.5 text-[14px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                          />
                          {row.isDuplicate && (
                            <span className="mt-1 inline-block text-[11.5px] text-amber-300">
                              {row.duplicateReason || 'Ya existe'}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={row.personaNombre}
                            placeholder="(Solo casa)"
                            onChange={(e) =>
                              handleUpdateDraft(row.tempId, { personaNombre: e.target.value })
                            }
                            className="w-full min-w-[155px] rounded-lg border border-[#282d39] bg-[#0d0f14] px-2.5 py-1.5 text-[14px] text-white placeholder:text-[#6b7280] focus:border-[#F2A65A] focus:outline-hidden"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={row.telefono}
                            placeholder="Teléfono"
                            onChange={(e) =>
                              handleUpdateDraft(row.tempId, { telefono: e.target.value })
                            }
                            className="w-full min-w-[115px] rounded-lg border border-[#282d39] bg-[#0d0f14] px-2.5 py-1.5 text-[13.5px] text-white placeholder:text-[#6b7280] focus:border-[#F2A65A] focus:outline-hidden"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={row.direccion}
                            placeholder="Dirección"
                            onChange={(e) =>
                              handleUpdateDraft(row.tempId, { direccion: e.target.value })
                            }
                            className="w-full min-w-[160px] rounded-lg border border-[#282d39] bg-[#0d0f14] px-2.5 py-1.5 text-[13.5px] text-white placeholder:text-[#6b7280] focus:border-[#F2A65A] focus:outline-hidden"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={row.zonaBarrio}
                            placeholder="Barrio / Zona"
                            onChange={(e) =>
                              handleUpdateDraft(row.tempId, { zonaBarrio: e.target.value })
                            }
                            className="w-full min-w-[125px] rounded-lg border border-[#282d39] bg-[#0d0f14] px-2.5 py-1.5 text-[13.5px] text-white placeholder:text-[#6b7280] focus:border-[#F2A65A] focus:outline-hidden"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={row.diaHora}
                            placeholder="Martes 7:30 PM"
                            onChange={(e) =>
                              handleUpdateDraft(row.tempId, { diaHora: e.target.value })
                            }
                            className="w-full min-w-[125px] rounded-lg border border-[#282d39] bg-[#0d0f14] px-2.5 py-1.5 text-[13.5px] text-white placeholder:text-[#6b7280] focus:border-[#F2A65A] focus:outline-hidden"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveDraft(row.tempId)}
                            aria-label={`Quitar fila ${row.puntoNombre}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#262b36] bg-[#1a1d24] text-[#9aa3b2] hover:border-red-500/40 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#242832] px-5 py-4 sm:px-6">
          <p className="text-[13px] text-[#9aa3b2]">
            Las casas nuevas se crearán automáticamente y los participantes quedarán vinculados a su
            punto REFAM.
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
                disabled={selectedCount === 0}
                onClick={handleConfirm}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[#F2A65A] px-6 text-[15.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>
                  Importar {selectedCount} {selectedCount === 1 ? 'registro' : 'registros'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
