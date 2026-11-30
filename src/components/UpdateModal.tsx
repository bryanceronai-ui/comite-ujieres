import React from 'react';
import { Download, ShieldCheck, X } from 'lucide-react';
import { APP_VERSION, AppUpdateInfo } from '../utils/updateChecker';

interface UpdateModalProps {
  updateInfo: AppUpdateInfo | null;
  onClose: () => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({ updateInfo, onClose }) => {
  if (!updateInfo) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-[28px] shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-emerald-500/15 text-emerald-400">
              <Download className="h-6 w-6" />
            </div>
            <div>
              <h3 id="update-modal-title" className="text-[20px] font-bold text-white">
                Nueva versión disponible ({updateInfo.version})
              </h3>
              <p className="mt-1 text-[15px] text-[#9ca3b0]">
                Versión actual: <span className="font-mono-tabular text-[#d4d8e0]">{APP_VERSION}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[12px] text-[#8a91a0] transition-colors hover:bg-[#252a34] hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {updateInfo.body && (
          <div className="mt-5">
            <p className="text-[14px] font-semibold uppercase tracking-wider text-[#9ca3b0]">
              Novedades de la versión
            </p>
            <div className="mt-2 max-h-60 overflow-y-auto rounded-[12px] border border-[#282d39] bg-[#12151b] p-4 text-[15px] leading-relaxed whitespace-pre-wrap text-[#d4d8e0]">
              {updateInfo.body}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-start gap-2.5 rounded-[12px] border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-[14px] text-emerald-200">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <span>
            Tus datos guardados en este dispositivo (registros, simpatizantes y turnos) no se
            borrarán ni se modificarán al descargar la actualización.
          </span>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 md:flex-row md:items-center md:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#222630] px-[24px] text-[17px] font-medium text-[#d4d8e0] transition-colors hover:bg-[#2a2f3c] hover:text-white md:w-auto"
          >
            Cerrar
          </button>
          <a
            href={updateInfo.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-emerald-500 px-[24px] text-[17px] font-semibold text-[#0d1411] transition-colors hover:bg-emerald-400 md:w-auto"
          >
            <Download className="h-5 w-5" />
            Descargar actualización
          </a>
        </div>
      </div>
    </div>
  );
};
