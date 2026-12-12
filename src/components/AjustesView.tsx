import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  HardDrive,
  Home,
  Info,
  Palette,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  AparienciaConfig,
  CopiaSeguridad,
  MiembroComite,
  PerfilIglesia,
  RefamPersona,
  RefamPunto,
  RegistroAsistencia,
  Simpatizante,
  TarjetaPendiente,
  TurnoComite,
  ZonaVizcaya,
} from '../types';
import {
  APP_FONT_OPTIONS,
  DEFAULT_APARIENCIA_CONFIG,
  FONT_SCALE_PRESETS,
  getFontFamilyStack,
} from '../utils/apariencia';
import { getTodayMadridISO } from '../utils/dates';
import {
  buildCopiaJSON,
  openJsonWithPicker,
  saveJsonWithPicker,
} from '../utils/storage';
import {
  APP_VERSION,
  AppUpdateInfo,
  checkLatestReleaseStatus,
  UpdateCheckResult,
} from '../utils/updateChecker';
import { useHoverTip } from '../utils/useHoverTip';
import { ConfirmModal } from './ConfirmModal';

export type AjustesBlockId =
  | 'overview'
  | 'backup'
  | 'version'
  | 'apariencia';

interface AjustesViewProps {
  registros: RegistroAsistencia[];
  simpatizantes: Simpatizante[];
  tarjetasPendientes: TarjetaPendiente[];
  miembrosComite: MiembroComite[];
  turnosComite: TurnoComite[];
  zonasVizcaya: ZonaVizcaya[];
  refamPuntos: RefamPunto[];
  refamPersonas: RefamPersona[];
  perfilIglesia: PerfilIglesia;
  apariencia: AparienciaConfig;
  updateInfo: AppUpdateInfo | null;
  onUpdateInfoFound: (info: AppUpdateInfo | null) => void;
  onOpenUpdateModal: () => void;
  onImportBackup: (rawJson: string) => void;
  onChangeApariencia: (next: AparienciaConfig) => void;
  onGoHome: () => void;
}

interface AjustesBlockMeta {
  id: Exclude<AjustesBlockId, 'overview'>;
  numberLabel: string;
  title: string;
  description: string;
  accentHex: string;
  iconBgClass: string;
  iconTextClass: string;
  keywords: string;
  icon: React.ReactNode;
}

export const AjustesView: React.FC<AjustesViewProps> = ({
  registros,
  simpatizantes,
  tarjetasPendientes,
  miembrosComite,
  turnosComite,
  zonasVizcaya,
  refamPuntos,
  refamPersonas,
  perfilIglesia,
  apariencia,
  updateInfo,
  onUpdateInfoFound,
  onOpenUpdateModal,
  onImportBackup,
  onChangeApariencia,
  onGoHome,
}) => {
  const tip = useHoverTip();
  const [activeBlock, setActiveBlock] = useState<AjustesBlockId>('overview');
  const [searchQuery, setSearchQuery] = useState('');

  // Block 1: Church Backup & Restore state
  const [backupMessage, setBackupMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [pendingBackupRestore, setPendingBackupRestore] = useState<{
    fileName: string;
    rawJson: string;
    summary: string;
  } | null>(null);

  // Block 2: Version & Updates state
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateCheckResult, setUpdateCheckResult] = useState<UpdateCheckResult | null>(null);

  const blocks: AjustesBlockMeta[] = useMemo(
    () => [
      {
        id: 'backup',
        numberLabel: 'Bloque 1',
        title: 'Carpeta de datos y copia de seguridad',
        description:
          'Consulta dónde se guardan los datos de la iglesia, genera copias en carpeta o USB y restaura respaldos de la congregación.',
        accentHex: '#F2A65A',
        iconBgClass: 'bg-[#382d24]',
        iconTextClass: 'text-[#F2A65A]',
        keywords:
          'carpeta datos iglesia congregacion copia seguridad backup usb nube guardar como importar restaurar json',
        icon: <HardDrive className="h-7 w-7" />,
      },
      {
        id: 'version',
        numberLabel: 'Bloque 2',
        title: 'Actualizar y versión',
        description:
          'Revisa la versión instalada, busca actualizaciones disponibles y consulta las recomendaciones antes de actualizar.',
        accentHex: '#4ADE80',
        iconBgClass: 'bg-[#1e3429]',
        iconTextClass: 'text-[#4ADE80]',
        keywords: 'actualizar version actual buscar actualizaciones nueva version culto recargar',
        icon: <RefreshCw className="h-7 w-7" />,
      },
      {
        id: 'apariencia',
        numberLabel: 'Bloque 3',
        title: 'Apariencia y tipografía',
        description:
          'Elige el tipo de letra y el tamaño global de texto con vista previa en vivo para toda la aplicación.',
        accentHex: '#A855F7',
        iconBgClass: 'bg-[#2d233d]',
        iconTextClass: 'text-[#c084fc]',
        keywords:
          'apariencia tipografia fuente tamaño letra inter roboto poppins open sans montserrat lato zoom escala vista previa',
        icon: <Palette className="h-7 w-7" />,
      },
    ],
    []
  );

  const filteredBlocks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return blocks;
    return blocks.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.keywords.toLowerCase().includes(q)
    );
  }, [blocks, searchQuery]);

  // Block 1 handlers (Church data only)
  const handleGenerateBackup = async () => {
    try {
      const json = buildCopiaJSON();
      const today = getTodayMadridISO();
      const suggestedName = `backup-comite-ujieres-${today}.json`;
      const result = await saveJsonWithPicker(json, suggestedName);
      if (result === 'cancelled') {
        setBackupMessage({
          type: 'info',
          text: 'Guardado cancelado. No se creó ningún archivo.',
        });
        return;
      }
      setBackupMessage({
        type: 'success',
        text: `Copia de seguridad de la iglesia generada (${suggestedName}) con los datos de la congregación.`,
      });
    } catch (err) {
      setBackupMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo generar la copia de seguridad.',
      });
    }
  };

  const handleSelectBackupToRestore = async () => {
    try {
      const file = await openJsonWithPicker();
      if (!file) return;
      const parsed = JSON.parse(file.content) as Partial<CopiaSeguridad>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        (!Array.isArray(parsed.registros) &&
          !Array.isArray(parsed.simpatizantes) &&
          !Array.isArray(parsed.turnosComite))
      ) {
        setBackupMessage({
          type: 'error',
          text: 'El archivo elegido no corresponde a una copia válida de la iglesia.',
        });
        return;
      }

      const regCount = Array.isArray(parsed.registros) ? parsed.registros.length : 0;
      const simpCount = Array.isArray(parsed.simpatizantes) ? parsed.simpatizantes.length : 0;
      const turnosCount = Array.isArray(parsed.turnosComite) ? parsed.turnosComite.length : 0;
      const refamCount = Array.isArray(parsed.refamPuntos) ? parsed.refamPuntos.length : 0;

      setPendingBackupRestore({
        fileName: file.name,
        rawJson: file.content,
        summary: `${regCount} reuniones, ${simpCount} simpatizantes, ${turnosCount} turnos y ${refamCount} puntos REFAM`,
      });
    } catch {
      setBackupMessage({
        type: 'error',
        text: 'No se pudo leer el archivo seleccionado.',
      });
    }
  };

  const handleConfirmRestoreBackup = () => {
    if (!pendingBackupRestore) return;
    try {
      onImportBackup(pendingBackupRestore.rawJson);
      setBackupMessage({
        type: 'success',
        text: `Copia "${pendingBackupRestore.fileName}" restaurada correctamente (${pendingBackupRestore.summary}).`,
      });
    } catch (err) {
      setBackupMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error al restaurar la copia de seguridad.',
      });
    } finally {
      setPendingBackupRestore(null);
    }
  };

  // Block 2 handler
  const handleCheckUpdates = async () => {
    setCheckingUpdate(true);
    try {
      const result = await checkLatestReleaseStatus();
      setUpdateCheckResult(result);
      if (result.status === 'update-available' && result.updateInfo) {
        onUpdateInfoFound(result.updateInfo);
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const activeBlockMeta = useMemo(
    () => blocks.find((b) => b.id === activeBlock) || null,
    [blocks, activeBlock]
  );

  const activeFontMeta = useMemo(
    () => APP_FONT_OPTIONS.find((f) => f.id === apariencia.fontId) || APP_FONT_OPTIONS[0],
    [apariencia.fontId]
  );

  const previewScale = apariencia.fontScale / 100;
  const previewFontFamily = getFontFamilyStack(apariencia.fontId);

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-4 py-6 sm:px-[24px]">
      {/* Top Header of Ajustes */}
      <div className="flex flex-col gap-4 border-b border-[#1c2029] pb-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-xl border border-[#F2A65A]/40 bg-[#2a2218] text-[#F2A65A]">
            <Settings className="h-7 w-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[28px] font-bold tracking-tight text-white">
                {activeBlockMeta ? activeBlockMeta.title : 'Ajustes del sistema'}
              </h1>
              <span className="rounded-lg border border-[#2a2f3a] bg-[#161920] px-2.5 py-0.5 font-mono-tabular text-[13.5px] font-semibold text-[#b4bac6]">
                v{APP_VERSION}
              </span>
            </div>
            <p className="mt-1 text-[16px] text-[#b4bac6]">
              {activeBlockMeta
                ? activeBlockMeta.description
                : 'Copias de seguridad de la iglesia, actualizaciones, versión y tipografía de Comité de Ujieres.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeBlock !== 'overview' && (
            <button
              type="button"
              onClick={() => setActiveBlock('overview')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#1a1d24] px-4 text-[16px] font-semibold text-[#e6e8ec] transition-colors hover:border-[#F2A65A]/60 hover:bg-[#222630] hover:text-white"
            >
              <ArrowLeft className="h-5 w-5 text-[#F2A65A]" />
              Volver a Ajustes
            </button>
          )}
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#161920] px-4 text-[16px] font-semibold text-[#d4d8e0] transition-colors hover:border-[#3c4353] hover:bg-[#20242e] hover:text-white"
          >
            <Home className="h-5 w-5 text-[#9ca3b0]" />
            Cerrar Ajustes y volver al inicio
          </button>
        </div>
      </div>

      {/* OVERVIEW: Search + 3 Functional Blocks */}
      {activeBlock === 'overview' && (
        <div className="mt-6 flex flex-col gap-6">
          {/* Search Bar */}
          <div className="rounded-xl border border-[#242832] bg-[#161920] p-4 sm:p-5">
            <label
              htmlFor="ajustes-search-input"
              className="block text-[14px] font-semibold uppercase tracking-wider text-[#9ca3b0]"
            >
              Buscador de configuración
            </label>
            <div className="relative mt-2.5 flex items-center">
              <Search className="pointer-events-none absolute left-4 h-5 w-5 text-[#8e96a6]" />
              <input
                id="ajustes-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar en Ajustes (ej. copia de seguridad, USB, versión, fuente, tamaño)..."
                className="min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#0d0f14] pr-12 pl-12 text-[17px] text-white placeholder-[#7d8596] focus:border-[#F2A65A] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-3 flex h-9 w-9 items-center justify-center rounded-lg text-[#9ca3b0] hover:bg-[#1e222b] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Update Alert Banner if available */}
          {updateInfo && (
            <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/45 bg-[#101b16] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Download className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-[17px] font-bold text-emerald-200">
                    Nueva versión disponible: v{updateInfo.version}
                  </p>
                  <p className="text-[15px] text-emerald-300/85">
                    Tus registros, turnos y ajustes se conservan al actualizar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveBlock('version')}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[12px] bg-emerald-500 px-5 text-[16px] font-semibold text-[#0d1411] hover:bg-emerald-400"
              >
                Revisar en Actualizar
              </button>
            </div>
          )}

          {/* 3 Cards Grid */}
          {filteredBlocks.length === 0 ? (
            <div className="rounded-xl border border-[#242832] bg-[#161920] p-10 text-center">
              <p className="text-[18px] font-semibold text-white">
                No se encontraron opciones para “{searchQuery}”.
              </p>
              <p className="mt-1.5 text-[15.5px] text-[#9ca3b0]">
                Prueba con palabras como copia, seguridad, versión, fuente o tamaño.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-[12px] border border-[#2d3340] bg-[#1a1d24] px-5 text-[16px] font-medium text-white hover:border-[#F2A65A]/60"
              >
                Mostrar todos los bloques
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-[22px] md:grid-cols-2 lg:grid-cols-3">
              {filteredBlocks.map((block) => (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => setActiveBlock(block.id)}
                  className="group relative flex min-h-[220px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[26px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#3b4254] focus-visible:outline-2 focus-visible:outline-[#F2A65A]"
                >
                  <div
                    className="absolute inset-x-0 top-0 h-[3px]"
                    style={{ backgroundColor: block.accentHex }}
                  />
                  <div className="flex w-full items-center justify-between gap-3">
                    <div
                      className={`flex h-[56px] w-[56px] items-center justify-center rounded-xl ${block.iconBgClass} ${block.iconTextClass}`}
                    >
                      {block.icon}
                    </div>
                    <span className="rounded-lg border border-[#2a2f3a] bg-[#0d0f14] px-2.5 py-1 text-[13px] font-semibold text-[#9ca3b0]">
                      {block.numberLabel}
                    </span>
                  </div>
                  <h2 className="mt-5 text-[22px] font-bold text-white transition-colors group-hover:text-[#F2A65A]">
                    {block.title}
                  </h2>
                  <p className="mt-2.5 text-[16px] leading-relaxed text-[#b4bac6]">
                    {block.description}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BLOCK 1: CARPETA DE DATOS Y COPIA DE SEGURIDAD (SOLO DATOS DE LA IGLESIA) */}
      {activeBlock === 'backup' && (
        <div className="mt-6 flex flex-col gap-6">
          {backupMessage && (
            <div
              className={`flex items-start gap-3 rounded-xl border p-4 text-[16px] ${
                backupMessage.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : backupMessage.type === 'error'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                    : 'border-[#F2A65A]/40 bg-[#F2A65A]/10 text-[#f8d7ad]'
              }`}
            >
              {backupMessage.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              ) : backupMessage.type === 'error' ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              ) : (
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#F2A65A]" />
              )}
              <span>{backupMessage.text}</span>
            </div>
          )}

          {/* Where church data is stored */}
          <div className="rounded-xl border border-[#242832] bg-[#161920] p-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#382d24] text-[#F2A65A]">
                <Database className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[21px] font-bold text-white">
                  Dónde se guardan los datos de la congregación
                </h2>
                <p className="mt-1.5 text-[16px] leading-relaxed text-[#b4bac6]">
                  Toda la información de la iglesia se almacena de forma{' '}
                  <span className="font-semibold text-white">100 % local en este equipo</span>. No
                  depende de internet para abrir ni registrar asistencia.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <div className="rounded-xl border border-[#282d39] bg-[#101319] p-3.5">
                    <p className="text-[13px] text-[#9ca3b0]">Congregación</p>
                    <p className="mt-1 truncate text-[16px] font-semibold text-white">
                      {perfilIglesia.congregacion || 'Local'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#282d39] bg-[#101319] p-3.5">
                    <p className="text-[13px] text-[#9ca3b0]">Asistencia</p>
                    <p className="mt-1 font-mono-tabular text-[18px] font-bold text-[#F2A65A]">
                      {registros.length} reuniones
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#282d39] bg-[#101319] p-3.5">
                    <p className="text-[13px] text-[#9ca3b0]">Simpatizantes</p>
                    <p className="mt-1 font-mono-tabular text-[18px] font-bold text-[#E8C547]">
                      {simpatizantes.length} ({tarjetasPendientes.length} pend.)
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#282d39] bg-[#101319] p-3.5">
                    <p className="text-[13px] text-[#9ca3b0]">REFAM</p>
                    <p className="mt-1 font-mono-tabular text-[18px] font-bold text-[#D4A017]">
                      {refamPuntos.length} pts · {refamPersonas.length} pers.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#282d39] bg-[#101319] p-3.5">
                    <p className="text-[13px] text-[#9ca3b0]">Zonas</p>
                    <p className="mt-1 font-mono-tabular text-[18px] font-bold text-[#38BDF8]">
                      {zonasVizcaya.length} zonas
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#282d39] bg-[#101319] p-3.5">
                    <p className="text-[13px] text-[#9ca3b0]">Turnos y comité</p>
                    <p className="mt-1 font-mono-tabular text-[18px] font-bold text-[#4ADE80]">
                      {turnosComite.length} · {miembrosComite.length} ujieres
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Church Backup & Restore card */}
          <div className="rounded-xl border border-[#242832] bg-[#161920] p-6">
            <h3 className="text-[20px] font-bold text-white">
              Copia de seguridad de la información de la iglesia
            </h3>
            <p className="mt-2 max-w-4xl text-[15.5px] leading-relaxed text-[#b4bac6]">
              Guarda en un archivo únicamente la información de la iglesia: perfil de la
              congregación (nombre, distrito, pastor y logotipo), registros de asistencia,
              simpatizantes, REFAM, zonas, miembros y turnos del comité, y listas de hermanos. No
              incluye ajustes internos de apariencia ni conexiones de la aplicación. Se abrirá la
              ventana nativa <span className="font-semibold text-white">“Guardar como”</span>{' '}
              proponiendo{' '}
              <span className="font-mono-tabular text-[#F2A65A]">
                backup-comite-ujieres-{getTodayMadridISO()}.json
              </span>
              .
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleGenerateBackup}
                title={tip(
                  'Abre la ventana Guardar como para elegir una carpeta o memoria USB',
                  'Opens the Save As dialog to pick a folder or USB drive'
                )}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-[12px] bg-[#F2A65A] px-6 text-[16.5px] font-bold text-[#14110c] transition-colors hover:bg-[#f5b472] sm:min-w-[280px]"
              >
                <Upload className="h-5 w-5" />
                Generar copia de seguridad
              </button>
              <button
                type="button"
                onClick={handleSelectBackupToRestore}
                title={tip(
                  'Selecciona una copia guardada y confirma antes de reemplazar los datos actuales de la iglesia',
                  'Select a saved backup file and confirm before replacing current church data'
                )}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-[12px] border border-[#2d3340] bg-[#1a1d24] px-6 text-[16.5px] font-semibold text-white transition-colors hover:border-[#F2A65A]/60 hover:bg-[#222630] sm:min-w-[280px]"
              >
                <Download className="h-5 w-5 text-[#F2A65A]" />
                Importar / Restaurar copia
              </button>
            </div>
          </div>

          {/* External backup & recovery guide */}
          <div className="rounded-xl border border-[#38BDF8]/30 bg-[#101822] p-5">
            <h4 className="flex items-center gap-2 text-[18px] font-bold text-[#7dd3fc]">
              <Info className="h-5 w-5 shrink-0" />
              Cómo guardar una copia fuera del PC (USB o nube) y cómo recuperarla
            </h4>
            <div className="mt-3 grid grid-cols-1 gap-4 text-[15.5px] leading-relaxed text-[#cbd5e1] md:grid-cols-2">
              <div className="rounded-lg border border-[#1e293b] bg-[#0d131c] p-4">
                <p className="font-semibold text-white">1. Para poner los datos de la iglesia a salvo:</p>
                <p className="mt-1">
                  Pulsa <span className="font-semibold text-[#F2A65A]">Generar copia de seguridad</span>{' '}
                  y en la ventana “Guardar como” selecciona directamente una{' '}
                  <span className="font-semibold text-white">memoria USB</span> o una carpeta
                  sincronizada con la nube (Google Drive, OneDrive o iCloud). Es recomendable
                  hacerlo una vez al mes o antes de cambiar de ordenador.
                </p>
              </div>
              <div className="rounded-lg border border-[#1e293b] bg-[#0d131c] p-4">
                <p className="font-semibold text-white">2. Para recuperar en otro PC o tras formatear:</p>
                <p className="mt-1">
                  Abre <span className="font-semibold text-white">Ajustes → Carpeta de datos y copia de seguridad</span>,
                  pulsa <span className="font-semibold text-[#F2A65A]">Importar / Restaurar copia</span>,
                  elige el archivo guardado en tu USB o nube y confirma la restauración. Toda la
                  información de la iglesia volverá exactamente como estaba.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BLOCK 2: ACTUALIZAR Y VERSIÓN */}
      {activeBlock === 'version' && (
        <div className="mt-6 flex flex-col gap-6">
          <div className="rounded-xl border border-[#242832] bg-[#161920] p-6 sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[14px] font-semibold uppercase tracking-wider text-[#9ca3b0]">
                  Versión actual instalada
                </p>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="font-mono-tabular text-[44px] font-bold leading-none text-white sm:text-[52px]">
                    {APP_VERSION}
                  </span>
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-[14px] font-semibold text-emerald-300">
                    Comité de Ujieres
                  </span>
                </div>
                <p className="mt-3 flex items-center gap-2 text-[17px] font-medium text-emerald-300">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
                  Tus registros, turnos y ajustes se conservan al actualizar.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleCheckUpdates}
                  disabled={checkingUpdate}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-[12px] bg-[#4ADE80] px-6 text-[17px] font-bold text-[#0c1810] transition-colors hover:bg-[#65e896] disabled:opacity-60"
                >
                  <RefreshCw className={`h-5 w-5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                  {checkingUpdate ? 'Comprobando...' : 'Buscar actualizaciones'}
                </button>
              </div>
            </div>

            {/* Amber warning required by spec */}
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-amber-500/45 bg-amber-500/12 px-5 py-4 text-[16.5px] font-semibold text-amber-300">
              <AlertTriangle className="h-6 w-6 shrink-0 text-amber-400" />
              <span>No lo hagas en medio del culto.</span>
            </div>

            {/* Update Status Box */}
            {(updateCheckResult || updateInfo) && (
              <div className="mt-6">
                {updateInfo || updateCheckResult?.status === 'update-available' ? (
                  <div className="rounded-xl border border-emerald-500/45 bg-[#101c16] p-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-[20px] font-bold text-emerald-200">
                          Nueva versión disponible: v
                          {updateCheckResult?.updateInfo?.version || updateInfo?.version}
                        </p>
                        <p className="mt-1 text-[15.5px] text-emerald-300/90">
                          {updateCheckResult?.detail ||
                            'Hay una versión más reciente lista para descargar y aplicar.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={onOpenUpdateModal}
                          className="inline-flex min-h-[46px] items-center gap-2 rounded-[12px] border border-emerald-400/50 bg-[#172820] px-4 text-[15.5px] font-semibold text-emerald-200 hover:bg-[#1e352a]"
                        >
                          <ExternalLink className="h-4 w-4" />
                          Ver notas y descarga
                        </button>
                        <button
                          type="button"
                          onClick={() => window.location.reload()}
                          className="inline-flex min-h-[46px] items-center gap-2 rounded-[12px] bg-emerald-500 px-5 text-[15.5px] font-bold text-[#0c1711] hover:bg-emerald-400"
                        >
                          <RefreshCw className="h-4 w-4" />
                          Aplicar / Recargar app
                        </button>
                      </div>
                    </div>
                  </div>
                ) : updateCheckResult?.status === 'up-to-date' ? (
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-5">
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-[19px] font-bold text-emerald-200">
                        Tienes la última versión
                      </p>
                      <p className="mt-1 text-[15.5px] text-emerald-300/85">
                        {updateCheckResult.detail}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-5">
                    <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />
                    <div>
                      <p className="text-[19px] font-bold text-amber-200">
                        {updateCheckResult?.status === 'offline'
                          ? 'Sin conexión a internet'
                          : 'No se pudo comprobar en este momento'}
                      </p>
                      <p className="mt-1 text-[15.5px] text-amber-200/85">
                        {updateCheckResult?.detail}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BLOCK 3: APARIENCIA Y TIPOGRAFÍA */}
      {activeBlock === 'apariencia' && (
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Controls Column */}
          <div className="flex flex-col gap-6 xl:col-span-7">
            {/* Font Family Selection */}
            <div className="rounded-xl border border-[#242832] bg-[#161920] p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2.5 text-[20px] font-bold text-white">
                  <Type className="h-5 w-5 text-[#c084fc]" />
                  Tipo de letra de la aplicación
                </h2>
                <span className="text-[14px] text-[#9ca3b0]">Guardado automático</span>
              </div>
              <p className="mt-1.5 text-[15.5px] text-[#b4bac6]">
                Elige la fuente principal que se usará en los menús, tarjetas, botones y tablas.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {APP_FONT_OPTIONS.map((opt) => {
                  const selected = apariencia.fontId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeApariencia({
                          ...apariencia,
                          fontId: opt.id,
                        })
                      }
                      style={{ fontFamily: opt.fontFamily }}
                      className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                        selected
                          ? 'border-[#c084fc] bg-[#241b33] ring-1 ring-[#c084fc]/50'
                          : 'border-[#282d39] bg-[#101319] hover:border-[#3e4659] hover:bg-[#151922]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-[17.5px] font-bold text-white">{opt.label}</span>
                        {selected && (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#A855F7] text-white">
                            <Check className="h-4 w-4" />
                          </span>
                        )}
                      </div>
                      <span className="mt-1 text-[14px] text-[#b4bac6]">{opt.badge}</span>
                      <span className="mt-2.5 text-[15px] text-[#e6e8ec]">
                        Aa Bb Cc · 123456 · Ujieres
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Global Font Size */}
            <div className="rounded-xl border border-[#242832] bg-[#161920] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[20px] font-bold text-white">
                  Tamaño general de las letras
                </h2>
                <span className="rounded-lg border border-[#A855F7]/40 bg-[#A855F7]/15 px-3 py-1 font-mono-tabular text-[16px] font-bold text-[#e9d5ff]">
                  {apariencia.fontScale}%
                </span>
              </div>
              <p className="mt-1.5 text-[15.5px] text-[#b4bac6]">
                Ajusta el tamaño de todo el texto de la app sin alterar el modo proyector de pantalla.
              </p>

              {/* Preset buttons */}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {FONT_SCALE_PRESETS.map((preset) => {
                  const active = apariencia.fontScale === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        onChangeApariencia({
                          ...apariencia,
                          fontScale: preset.value,
                        })
                      }
                      className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-3 py-2 transition-colors ${
                        active
                          ? 'border-[#c084fc] bg-[#241b33] text-white'
                          : 'border-[#282d39] bg-[#101319] text-[#cbd5e1] hover:border-[#3e4659]'
                      }`}
                    >
                      <span className="text-[15.5px] font-semibold">{preset.label}</span>
                      <span className="font-mono-tabular text-[13.5px] text-[#9ca3b0]">
                        {preset.value}%
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Fine-grained slider */}
              <div className="mt-5">
                <div className="flex items-center justify-between text-[13.5px] text-[#9ca3b0]">
                  <span>Más compacta (85%)</span>
                  <span>Estándar (100%)</span>
                  <span>Más amplia (125%)</span>
                </div>
                <input
                  type="range"
                  min={85}
                  max={125}
                  step={5}
                  value={apariencia.fontScale}
                  onChange={(e) =>
                    onChangeApariencia({
                      ...apariencia,
                      fontScale: Number(e.target.value),
                    })
                  }
                  aria-label="Tamaño general de letra"
                  className="mt-2 h-2.5 w-full cursor-pointer accent-[#A855F7]"
                />
              </div>

              <div className="mt-6 flex justify-end border-t border-[#242832] pt-4">
                <button
                  type="button"
                  onClick={() => onChangeApariencia({ ...DEFAULT_APARIENCIA_CONFIG })}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#1a1d24] px-4 text-[15.5px] font-semibold text-[#e6e8ec] transition-colors hover:border-[#c084fc]/60 hover:bg-[#222630] hover:text-white"
                >
                  <RotateCcw className="h-4 w-4 text-[#c084fc]" />
                  Restablecer letra por defecto
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview Column */}
          <div className="xl:col-span-5">
            <div className="sticky top-6 rounded-xl border border-[#242832] bg-[#161920] p-6">
              <div className="flex items-center justify-between gap-2 border-b border-[#242832] pb-3.5">
                <div>
                  <h3 className="text-[19px] font-bold text-white">Vista previa en tiempo real</h3>
                  <p className="text-[14px] text-[#9ca3b0]">
                    {activeFontMeta.label} · Escala {apariencia.fontScale}%
                  </p>
                </div>
              </div>

              <div
                className="mt-4 flex flex-col gap-4 rounded-xl border border-[#282d39] bg-[#0d0f14] p-5"
                style={{ fontFamily: previewFontFamily }}
              >
                {/* Sample Heading */}
                <div>
                  <span
                    className="inline-block rounded-md bg-[#F2A65A]/15 px-2.5 py-0.5 font-semibold text-[#F2A65A]"
                    style={{ fontSize: `${12.5 * previewScale}px` }}
                  >
                    Ejemplo de encabezado
                  </span>
                  <h4
                    className="mt-2 font-bold leading-tight text-white"
                    style={{ fontSize: `${24 * previewScale}px` }}
                  >
                    Registro por reunión · Culto Dominical
                  </h4>
                  <p
                    className="mt-1 text-[#b4bac6]"
                    style={{ fontSize: `${15.5 * previewScale}px` }}
                  >
                    Así se verán los títulos, tarjetas y listas en todo el programa.
                  </p>
                </div>

                {/* Sample Card */}
                <div className="rounded-xl border border-[#242832] bg-[#161920] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="font-bold text-white"
                      style={{ fontSize: `${17 * previewScale}px` }}
                    >
                      Asistencia total
                    </span>
                    <span
                      className="font-mono-tabular font-bold text-[#F2A65A]"
                      style={{ fontSize: `${22 * previewScale}px` }}
                    >
                      184 personas
                    </span>
                  </div>
                  <p
                    className="mt-1 text-[#9ca3b0]"
                    style={{ fontSize: `${14 * previewScale}px` }}
                  >
                    Hermanos: 132 · Niños: 34 · Amigos: 18
                  </p>
                </div>

                {/* Sample Table */}
                <div className="overflow-hidden rounded-xl border border-[#242832] bg-[#12151c]">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#242832] bg-[#191d26] text-[#9ca3b0]">
                        <th
                          className="px-3.5 py-2.5 font-semibold"
                          style={{ fontSize: `${13.5 * previewScale}px` }}
                        >
                          Hermano / Amigo
                        </th>
                        <th
                          className="px-3.5 py-2.5 font-semibold"
                          style={{ fontSize: `${13.5 * previewScale}px` }}
                        >
                          Zona
                        </th>
                        <th
                          className="px-3.5 py-2.5 text-right font-semibold"
                          style={{ fontSize: `${13.5 * previewScale}px` }}
                        >
                          Visitas
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-[#1f2430]">
                        <td
                          className="px-3.5 py-2.5 font-medium text-white"
                          style={{ fontSize: `${15 * previewScale}px` }}
                        >
                          Carlos Mendoza
                        </td>
                        <td
                          className="px-3.5 py-2.5 text-[#38BDF8]"
                          style={{ fontSize: `${14.5 * previewScale}px` }}
                        >
                          Centro
                        </td>
                        <td
                          className="px-3.5 py-2.5 text-right font-mono-tabular text-white"
                          style={{ fontSize: `${15 * previewScale}px` }}
                        >
                          6
                        </td>
                      </tr>
                      <tr>
                        <td
                          className="px-3.5 py-2.5 font-medium text-white"
                          style={{ fontSize: `${15 * previewScale}px` }}
                        >
                          Rebeca Navarro
                        </td>
                        <td
                          className="px-3.5 py-2.5 text-[#4ADE80]"
                          style={{ fontSize: `${14.5 * previewScale}px` }}
                        >
                          Cruces
                        </td>
                        <td
                          className="px-3.5 py-2.5 text-right font-mono-tabular text-white"
                          style={{ fontSize: `${15 * previewScale}px` }}
                        >
                          4
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation modal for restoring backup */}
      <ConfirmModal
        open={Boolean(pendingBackupRestore)}
        title="Restaurar copia de seguridad"
        message={
          pendingBackupRestore
            ? `¿Seguro que quieres restaurar la copia "${pendingBackupRestore.fileName}" (${pendingBackupRestore.summary})? Los datos actuales de la iglesia en este equipo serán reemplazados por los de esa copia.`
            : ''
        }
        confirmLabel="Sí, restaurar copia"
        cancelLabel="Cancelar"
        onConfirm={handleConfirmRestoreBackup}
        onCancel={() => setPendingBackupRestore(null)}
      />
    </div>
  );
};
