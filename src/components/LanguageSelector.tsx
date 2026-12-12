import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { AppLanguage, LANGUAGE_ORDER, useI18n } from '../utils/i18n';

const FlagIcon: React.FC<{ lang: AppLanguage }> = ({ lang }) => {
  switch (lang) {
    case 'es': // España
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="24" height="16" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
          <rect x="4.5" y="5.5" width="3" height="5" rx="0.7" fill="#AA151B" />
        </svg>
      );
    case 'en': // EE. UU.
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="24" height="16" fill="#B22234" />
          <rect y="2" width="24" height="2" fill="#FFFFFF" />
          <rect y="6" width="24" height="2" fill="#FFFFFF" />
          <rect y="10" width="24" height="2" fill="#FFFFFF" />
          <rect y="14" width="24" height="2" fill="#FFFFFF" />
          <rect width="10.5" height="8.5" fill="#3C3B6E" />
          <circle cx="2.5" cy="2.2" r="0.7" fill="#FFFFFF" />
          <circle cx="5.2" cy="2.2" r="0.7" fill="#FFFFFF" />
          <circle cx="8" cy="2.2" r="0.7" fill="#FFFFFF" />
          <circle cx="3.8" cy="4.3" r="0.7" fill="#FFFFFF" />
          <circle cx="6.6" cy="4.3" r="0.7" fill="#FFFFFF" />
          <circle cx="2.5" cy="6.4" r="0.7" fill="#FFFFFF" />
          <circle cx="5.2" cy="6.4" r="0.7" fill="#FFFFFF" />
          <circle cx="8" cy="6.4" r="0.7" fill="#FFFFFF" />
        </svg>
      );
    case 'fr': // Francia
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="8" height="16" fill="#002395" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#ED2939" />
        </svg>
      );
    case 'pt': // Portugal
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="9.5" height="16" fill="#006600" />
          <rect x="9.5" width="14.5" height="16" fill="#FF0000" />
          <circle cx="9.5" cy="8" r="3.4" fill="#FFCC00" />
          <circle cx="9.5" cy="8" r="2.1" fill="#FFFFFF" />
        </svg>
      );
    case 'de': // Alemania
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="24" height="5.4" fill="#111111" />
          <rect y="5.3" width="24" height="5.4" fill="#DD0000" />
          <rect y="10.6" width="24" height="5.4" fill="#FFCE00" />
        </svg>
      );
    case 'nl': // Países Bajos
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="24" height="5.4" fill="#AE1C28" />
          <rect y="5.3" width="24" height="5.4" fill="#FFFFFF" />
          <rect y="10.6" width="24" height="5.4" fill="#21468B" />
        </svg>
      );
    case 'it': // Italia
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="8" height="16" fill="#009246" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#CE2B37" />
        </svg>
      );
    case 'de-AT': // Austria
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="24" height="5.4" fill="#ED2939" />
          <rect y="5.3" width="24" height="5.4" fill="#FFFFFF" />
          <rect y="10.6" width="24" height="5.4" fill="#ED2939" />
        </svg>
      );
    case 'da': // Dinamarca
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="24" height="16" fill="#C60C30" />
          <rect x="7" width="3" height="16" fill="#FFFFFF" />
          <rect y="6.5" width="24" height="3" fill="#FFFFFF" />
        </svg>
      );
    case 'fi': // Finlandia
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px] ring-1 ring-white/15" aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect x="6.5" width="3.5" height="16" fill="#003580" />
          <rect y="6.25" width="24" height="3.5" fill="#003580" />
        </svg>
      );
    case 'nb': // Noruega
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="24" height="16" fill="#BA0C2F" />
          <rect x="6" width="4.5" height="16" fill="#FFFFFF" />
          <rect y="5.75" width="24" height="4.5" fill="#FFFFFF" />
          <rect x="7" width="2.5" height="16" fill="#00205B" />
          <rect y="6.75" width="24" height="2.5" fill="#00205B" />
        </svg>
      );
    case 'pl': // Polonia
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px] ring-1 ring-white/15" aria-hidden="true">
          <rect width="24" height="8" fill="#FFFFFF" />
          <rect y="8" width="24" height="8" fill="#DC143C" />
        </svg>
      );
    case 'cs': // República Checa
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px] ring-1 ring-white/15" aria-hidden="true">
          <rect width="24" height="8" fill="#FFFFFF" />
          <rect y="8" width="24" height="8" fill="#D7141A" />
          <polygon points="0,0 12,8 0,16" fill="#11457E" />
        </svg>
      );
    case 'ro': // Rumanía
      return (
        <svg viewBox="0 0 24 16" className="h-[15px] w-[22px] shrink-0 rounded-[2px]" aria-hidden="true">
          <rect width="8" height="16" fill="#002B7F" />
          <rect x="8" width="8" height="16" fill="#FCD116" />
          <rect x="16" width="8" height="16" fill="#CE1126" />
        </svg>
      );
  }
};

export const LanguageSelector: React.FC = () => {
  const { lang, setLang, getLanguageName, t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('languageAria')}
        className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[12px] border border-[#2d3340] bg-[#14171d] px-4 py-1.5 text-[15.5px] font-medium text-[#e6e8ec] transition-colors hover:border-[#434c60] hover:bg-[#1a1d24] focus-visible:outline-2 focus-visible:outline-[#F2A65A] whitespace-nowrap shrink-0"
      >
        <FlagIcon lang={lang} />
        <span>{getLanguageName(lang)}</span>
        <ChevronDown
          className={`h-4 w-4 text-[#b4bac6] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('languageAria')}
          className="absolute right-0 z-50 mt-2 max-h-[380px] w-64 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-1.5 shadow-2xl"
        >
          {LANGUAGE_ORDER.map((item) => {
            const active = item === lang;
            return (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setLang(item);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-[9px] px-3 py-2.5 text-left text-[16px] transition-colors ${
                  active
                    ? 'bg-[#F2A65A]/15 font-semibold text-white'
                    : 'text-[#d4d8e0] hover:bg-[#222630] hover:text-white'
                }`}
              >
                <FlagIcon lang={item} />
                <span className="flex-1">{getLanguageName(item)}</span>
                {active && <Check className="h-4 w-4 shrink-0 text-[#F2A65A]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
