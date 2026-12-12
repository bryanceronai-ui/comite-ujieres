import React, { useRef, useState } from 'react';
import { Check, Church, Image as ImageIcon, RotateCcw, Sparkles, Trash2, Upload } from 'lucide-react';
import { PerfilIglesia } from '../types';
import {
  DEFAULT_CHURCH_LOGO_URL,
  getDistritoIglesia,
  getNombreIglesiaCompleto,
} from '../utils/storage';
import { useI18n } from '../utils/i18n';
import { useHoverTip } from '../utils/useHoverTip';

interface UsuarioViewProps {
  perfil: PerfilIglesia;
  onSave: (next: PerfilIglesia) => void;
}

const DISTRITO_OPCIONES: string[] = [
  'Ninguno',
  'Distrito 1',
  'Distrito 2',
  'Distrito 3',
  'Distrito 4',
  'Distrito 5',
  'Distrito 6',
  'Distrito 7',
  'Distrito 8',
  'Distrito 9',
  'Distrito 10',
  'Distrito 11',
  'Distrito 12',
  'Distrito Norte',
  'Distrito Centro',
  'Distrito Sur',
  'Otro',
];

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundColor: '#14171d',
  backgroundImage:
    'linear-gradient(45deg, #212633 25%, transparent 25%), linear-gradient(-45deg, #212633 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #212633 75%), linear-gradient(-45deg, transparent 75%, #212633 75%)',
  backgroundSize: '18px 18px',
  backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
};

function resizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecciona una imagen válida (PNG, JPG, WebP o SVG).'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('La imagen supera los 5 MB. Elige un archivo más ligero.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Archivo vacío o inválido.'));
        return;
      }

      const img = new window.Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen compatible.'));
      img.onload = () => {
        const maxSide = 512;
        const ratio = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round((img.width || maxSide) * ratio));
        const height = Math.max(1, Math.round((img.height || maxSide) * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const UsuarioView: React.FC<UsuarioViewProps> = ({ perfil, onSave }) => {
  const { t } = useI18n();
  const tip = useHoverTip();
  const [draft, setDraft] = useState<PerfilIglesia>(perfil);
  const [savedNotice, setSavedNotice] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const nombreCompleto = getNombreIglesiaCompleto(draft);
  const distritoTexto = getDistritoIglesia(draft);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: PerfilIglesia = {
      ...draft,
      congregacion: draft.congregacion.trim(),
      ciudad: draft.ciudad.trim(),
      pastor: draft.pastor.trim(),
      distritoPersonalizado: (draft.distritoPersonalizado || '').trim(),
    };
    setDraft(cleaned);
    onSave(cleaned);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3500);
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);
    try {
      const resized = await resizeImageFileToDataUrl(file);
      setDraft((prev) => ({ ...prev, logoDataUrl: resized }));
    } catch (err: unknown) {
      setLogoError(err instanceof Error ? err.message : 'No se pudo cargar el logotipo.');
    }
  };

  return (
    <div className="w-full px-4 py-6 sm:px-[24px]">
      <form onSubmit={handleSave} className="space-y-6">
        {/* Top module header bar */}
        <div className="flex flex-col gap-4 border-b border-[#242832] pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-[#c084fc]">
              {t('cardUsuarioTitle')}
            </h1>
            <p className="mt-1 text-[17px] text-[#b4bac6]">{t('usuarioSubtitle')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Segmented switch: Soy IPUE / No soy IPUE */}
            <div
              role="group"
              aria-label="Denominación de la iglesia"
              className="inline-flex rounded-full border border-[#2d3340] bg-[#14171d] p-1"
            >
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, esIpue: true }))}
                title={tip(
                  'Soy IPUE: antepone automáticamente el prefijo IPUE al nombre de la congregación',
                  'IPUE congregation: automatically prepends IPUE before the church name'
                )}
                className={`min-h-[42px] rounded-full px-5 text-[15px] font-semibold transition-colors ${
                  draft.esIpue
                    ? 'bg-[#A855F7] text-white'
                    : 'text-[#9ca3b0] hover:text-white'
                }`}
              >
                {t('isIpue')}
              </button>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, esIpue: false }))}
                title={tip(
                  'No soy IPUE: muestra únicamente el nombre personalizado de tu iglesia',
                  'Other church: displays only your custom church name without IPUE prefix'
                )}
                className={`min-h-[42px] rounded-full px-5 text-[15px] font-semibold transition-colors ${
                  !draft.esIpue
                    ? 'bg-[#A855F7] text-white'
                    : 'text-[#9ca3b0] hover:text-white'
                }`}
              >
                {t('notIpue')}
              </button>
            </div>

            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3.5 py-2 text-[15px] font-semibold text-emerald-300">
                <Check className="h-4 w-4" />
                {t('saved')}
              </span>
            )}

            <button
              type="submit"
              className="min-h-[52px] w-full rounded-[12px] bg-[#F2A65A] px-[28px] text-[17px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] whitespace-nowrap shrink-0 sm:w-auto"
            >
              {t('save')}
            </button>
          </div>
        </div>

        {/* 3-column layout matching reference */}
        <div className="grid grid-cols-1 gap-[24px] lg:grid-cols-3">
          {/* Card 1: Tu congregación */}
          <section
            className="relative overflow-hidden rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-[28px]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(168,85,247,0.07) 0%, rgba(26,29,36,0) 32%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#A855F7]" />

            <div className="flex items-center gap-3.5">
              <div className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-xl bg-[#2d233d] text-[#c084fc]">
                <Church className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-[21px] font-bold text-white">{t('yourCongregation')}</h2>
                <p className="text-[15.5px] text-[#b4bac6]">{t('yourCongregationSub')}</p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {/* Distrito */}
              <div>
                <label htmlFor="usuario-distrito" className="block text-[16px] font-medium text-[#c4cad6]">
                  {t('districtLabel')}
                </label>
                <select
                  id="usuario-distrito"
                  value={draft.distrito}
                  onChange={(e) => setDraft((prev) => ({ ...prev, distrito: e.target.value }))}
                  className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                >
                  {DISTRITO_OPCIONES.map((d) => (
                    <option key={d} value={d}>
                      {d === 'Ninguno'
                        ? t('districtNone')
                        : d === 'Otro'
                          ? t('districtOtherOption')
                          : d}
                    </option>
                  ))}
                </select>
              </div>

              {draft.distrito === 'Otro' && (
                <div>
                  <label
                    htmlFor="usuario-distrito-custom"
                    className="block text-[16px] font-medium text-[#c4cad6]"
                  >
                    {t('districtCustomLabel')}
                  </label>
                  <input
                    id="usuario-distrito-custom"
                    type="text"
                    value={draft.distritoPersonalizado || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, distritoPersonalizado: e.target.value }))
                    }
                    placeholder={t('districtCustomPlaceholder')}
                    className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>
              )}

              {/* Nombre de la congregación */}
              <div>
                <label htmlFor="usuario-congregacion" className="block text-[16px] font-medium text-[#c4cad6]">
                  {t('congregationNameLabel')}
                </label>
                <div className="mt-2 flex items-stretch overflow-hidden rounded-[12px] border border-[#2d3340] bg-[#12151b] focus-within:border-[#F2A65A]">
                  {draft.esIpue && (
                    <span className="flex items-center border-r border-[#2d3340] bg-[#2a2238] px-4 text-[16px] font-bold tracking-wide text-[#d8b4fe]">
                      IPUE
                    </span>
                  )}
                  <input
                    id="usuario-congregacion"
                    type="text"
                    value={draft.congregacion}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, congregacion: e.target.value }))
                    }
                    placeholder={draft.esIpue ? 'Barakaldo' : t('congregationNameLabel')}
                    className="min-h-[56px] w-full flex-1 bg-transparent p-[16px] text-[18px] text-white placeholder:text-[#848d9e] focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Ciudad */}
              <div>
                <label htmlFor="usuario-ciudad" className="block text-[16px] font-medium text-[#c4cad6]">
                  {t('cityLabel')}
                </label>
                <input
                  id="usuario-ciudad"
                  type="text"
                  value={draft.ciudad}
                  onChange={(e) => setDraft((prev) => ({ ...prev, ciudad: e.target.value }))}
                  placeholder={t('cityPlaceholder')}
                  className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                />
              </div>

              {/* Nombre del pastor */}
              <div>
                <label htmlFor="usuario-pastor" className="block text-[16px] font-medium text-[#c4cad6]">
                  {t('pastorNameLabel')}
                </label>
                <input
                  id="usuario-pastor"
                  type="text"
                  value={draft.pastor}
                  onChange={(e) => setDraft((prev) => ({ ...prev, pastor: e.target.value }))}
                  placeholder={t('pastorPlaceholder')}
                  className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[18px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Logo de la iglesia */}
          <section
            className="relative overflow-hidden rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-[28px]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(45,212,191,0.07) 0%, rgba(26,29,36,0) 32%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#2DD4BF]" />

            <div className="flex items-center gap-3.5">
              <div className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-xl bg-[#193332] text-[#2dd4bf]">
                <ImageIcon className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-[21px] font-bold text-white">{t('churchLogoTitle')}</h2>
                <p className="text-[15.5px] text-[#b4bac6]">{t('churchLogoSub')}</p>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div
                  style={CHECKERBOARD_STYLE}
                  className="flex h-[132px] w-full items-center justify-center overflow-hidden rounded-[12px] border border-[#2d3340] p-3 sm:w-[210px] sm:shrink-0"
                >
                  {draft.logoDataUrl ? (
                    <img
                      src={draft.logoDataUrl}
                      alt={t('churchLogoTitle')}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-[16px] font-medium text-[#b0b7c4]">{t('noLogo')}</span>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleUploadLogo}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#222630] px-5 text-[16px] font-medium text-white transition-colors hover:bg-[#2a2f3c]"
                  >
                    <Upload className="h-5 w-5 text-[#2dd4bf]" />
                    {t('uploadLogo')}
                  </button>

                  {draft.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, logoDataUrl: '' }))}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#2d3340] bg-[#14171d] px-4 text-[15px] font-medium text-[#b4bac6] transition-colors hover:border-red-500/40 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                      {t('removeLogo')}
                    </button>
                  )}
                </div>
              </div>

              {logoError && (
                <p className="text-[15px] font-medium text-red-400" role="alert">
                  {logoError}
                </p>
              )}

              {/* Biblioteca */}
              <div>
                <p className="text-[15.5px] font-medium text-[#c4cad6]">
                  {t('chooseFromLibrary')}
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, logoDataUrl: DEFAULT_CHURCH_LOGO_URL }))
                    }
                    style={CHECKERBOARD_STYLE}
                    className={`flex h-[84px] w-[108px] flex-col items-center justify-center rounded-[10px] border p-2 transition-all ${
                      draft.logoDataUrl === DEFAULT_CHURCH_LOGO_URL
                        ? 'border-[#2DD4BF] ring-2 ring-[#2DD4BF]/40'
                        : 'border-[#2d3340] hover:border-[#4b5563]'
                    }`}
                  >
                    <img
                      src={DEFAULT_CHURCH_LOGO_URL}
                      alt="Logo oficial IPUE"
                      className="h-full w-full object-contain"
                    />
                  </button>

                  {draft.logoDataUrl !== DEFAULT_CHURCH_LOGO_URL && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, logoDataUrl: DEFAULT_CHURCH_LOGO_URL }))
                      }
                      className="inline-flex h-[84px] items-center gap-2 rounded-[10px] border border-[#2d3340] bg-[#14171d] px-4 text-[15px] font-medium text-[#e6e8ec] hover:border-[#2DD4BF]/60 hover:text-white"
                    >
                      <RotateCcw className="h-4 w-4 text-[#2dd4bf]" />
                      {t('restoreOriginal')}
                    </button>
                  )}
                </div>
                <p className="mt-4 text-[15.5px] leading-relaxed text-[#b0b7c4]">
                  {t('logoUsageHint')}
                </p>
              </div>
            </div>
          </section>

          {/* Card 3: Vista previa y qué cambia al guardar */}
          <section
            className="relative overflow-hidden rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-[28px]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(242,166,90,0.07) 0%, rgba(26,29,36,0) 32%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#F2A65A]" />

            <div className="flex items-center gap-3.5">
              <div className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-xl bg-[#382d24] text-[#F2A65A]">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-[21px] font-bold text-white">{t('userCardPreviewTitle')}</h2>
                <p className="text-[15.5px] text-[#b4bac6]">{t('userCardPreviewSub')}</p>
              </div>
            </div>

            {/* Live Cuadro de Usuario preview */}
            <div className="mt-5 flex items-center gap-4 rounded-[12px] border border-[#282d39] bg-[#14171d] p-4">
              <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#2d3340] bg-[#12151b] p-1.5">
                {draft.logoDataUrl ? (
                  <img
                    src={draft.logoDataUrl}
                    alt={nombreCompleto}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Church className="h-8 w-8 text-[#c084fc]" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-[19px] font-bold text-white">{nombreCompleto}</p>
                <p className="truncate text-[15.5px] text-[#c084fc]">
                  {t('districtLabel')}: {distritoTexto || t('noDistrict')}
                  {draft.ciudad.trim() ? ` · ${draft.ciudad.trim()}` : ''}
                </p>
                <p className="truncate text-[15.5px] text-[#e6e8ec]">
                  {t('pastorLabel')}:{' '}
                  <span className="font-semibold text-[#F2A65A]">
                    {draft.pastor.trim() || t('sinEspecificar')}
                  </span>
                </p>
              </div>
            </div>

            <ul className="mt-5 space-y-3 text-[16px] leading-relaxed text-[#b4bac6]">
              <li className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F2A65A]" />
                <span>{t('bullet1')}</span>
              </li>
              <li className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F2A65A]" />
                <span>{t('bullet2')}</span>
              </li>
              <li className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F2A65A]" />
                <span>{t('bullet3')}</span>
              </li>
            </ul>
          </section>
        </div>
      </form>
    </div>
  );
};
