import React, { useMemo } from 'react';
import { Church, Settings, User } from 'lucide-react';
import {
  MiembroComite,
  PerfilIglesia,
  RefamPersona,
  RefamPunto,
  Simpatizante,
  TurnoComite,
  VistaActiva,
} from '../types';
import { diasHastaCumpleanos, getTodayMadridISO } from '../utils/dates';
import { SIMPATIZANTES_EXT_I18N } from '../utils/simpatizantesI18n';
import {
  DEFAULT_PERFIL_IGLESIA,
  getDistritoIglesia,
  getNombreIglesiaCompleto,
} from '../utils/storage';
import { APP_VERSION, AppUpdateInfo } from '../utils/updateChecker';
import { useI18n } from '../utils/i18n';
import { useHoverTip } from '../utils/useHoverTip';
import { getPersonCategoria } from '../utils/zonasVizcaya';
import { LanguageSelector } from './LanguageSelector';
import { BirthdayCakeThreeCandlesIcon } from './BirthdayCakeThreeCandlesIcon';
import { RefamEmblemIcon } from './RefamEmblemIcon';

interface HomeViewProps {
  onNavigate: (vista: VistaActiva) => void;
  onOpenSimpatizantesUpcoming?: () => void;
  turnos: TurnoComite[];
  miembros: MiembroComite[];
  simpatizantes?: Simpatizante[];
  refamPuntos?: RefamPunto[];
  refamPersonas?: RefamPersona[];
  pendientesCount?: number;
  perfilIglesia?: PerfilIglesia;
  ejemploCargado?: boolean;
  onImportBackup?: (json: string) => void;
  onDeleteSampleData?: () => void;
  updateInfo?: AppUpdateInfo | null;
  onOpenUpdateModal?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onOpenSimpatizantesUpcoming,
  turnos,
  miembros,
  simpatizantes = [],
  refamPuntos = [],
  refamPersonas = [],
  perfilIglesia = DEFAULT_PERFIL_IGLESIA,
  updateInfo,
  onOpenUpdateModal,
}) => {
  const { t, lang } = useI18n();
  const tip = useHoverTip();
  const ext = SIMPATIZANTES_EXT_I18N[lang] ?? SIMPATIZANTES_EXT_I18N.es;
  const hasCongregacion = Boolean((perfilIglesia.congregacion || '').trim());
  const nombreIglesia = getNombreIglesiaCompleto(perfilIglesia);
  const distritoIglesia = getDistritoIglesia(perfilIglesia);
  const pastorNombre = perfilIglesia.pastor.trim();
  const headerPrimaryLine = [hasCongregacion ? nombreIglesia : '', distritoIglesia]
    .filter(Boolean)
    .join(' · ');
  const footerPrefix = hasCongregacion ? `${t('appTitle')} · ${nombreIglesia}` : t('appTitle');

  const hoy = getTodayMadridISO();
  const hasUpcomingBirthdays7d = useMemo(() => {
    return simpatizantes.some((person) => {
      if (getPersonCategoria(person) === 'hermanos') return false;
      const dias = diasHastaCumpleanos(person.fechaCumpleanos, hoy);
      return dias !== null && dias >= 0 && dias <= 7;
    });
  }, [simpatizantes, hoy]);

  const turnosHoy = turnos.filter((tItem) => tItem.fecha === hoy);
  const nombresHoy = Array.from(
    new Set(
      turnosHoy.flatMap((tItem) =>
        tItem.ujierIds
          .map((id) => miembros.find((m) => m.id === id)?.nombre)
          .filter((n): n is string => Boolean(n))
      )
    )
  );

  const openUpcomingBirthdays = () => {
    if (onOpenSimpatizantesUpcoming) {
      onOpenSimpatizantesUpcoming();
    } else {
      onNavigate('simpatizantes');
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1900px] flex-1 flex-col px-4 pt-3 sm:px-[24px]">
      {/* Top utility bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[15px] font-normal text-[#9ca3b0] no-underline transition-colors hover:text-[#c7ccd6]">
          {t('creditPrefix')}
        </span>
        <div className="flex flex-wrap items-center gap-2.5">
          {updateInfo && onOpenUpdateModal ? (
            <button
              type="button"
              onClick={onOpenUpdateModal}
              title={tip(
                `Actualización disponible (v${updateInfo.version})`,
                `Update available (v${updateInfo.version})`
              )}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-emerald-500/70 bg-[#111916] px-4 py-1.5 text-[14.5px] font-semibold text-emerald-300 transition-colors hover:border-emerald-400 hover:bg-[#16231e] hover:text-emerald-200 whitespace-nowrap shrink-0"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              v{APP_VERSION} · {t('newVersion')} {updateInfo.version}
            </button>
          ) : (
            <span className="inline-flex min-h-[42px] items-center rounded-[12px] border border-[#242832] bg-[#161920] px-3.5 py-1.5 font-mono-tabular text-[14px] font-medium text-[#9ca3b0]">
              v{APP_VERSION}
            </span>
          )}
          <button
            type="button"
            onClick={() => onNavigate('ajustes')}
            aria-label={t('viewAjustes')}
            title={tip(
              'Ajustes: copia de seguridad de la iglesia, versión y tipografía',
              'Settings: church backup, version updates, and typography'
            )}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#1a1d24] px-4 py-1.5 text-[15px] font-semibold text-[#e6e8ec] transition-colors hover:border-[#F2A65A]/70 hover:bg-[#222630] hover:text-white active:scale-95"
          >
            <Settings className="h-4.5 w-4.5 text-[#F2A65A]" />
            <span>{t('viewAjustes')}</span>
          </button>
          <LanguageSelector />
        </div>
      </div>

      {/* Main Header row */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
        <div className="flex min-w-0 items-center gap-4 sm:gap-[24px]">
          {perfilIglesia.logoDataUrl ? (
            <img
              src={perfilIglesia.logoDataUrl}
              alt={`Logo ${nombreIglesia}`}
              className="h-[92px] w-[92px] shrink-0 object-contain sm:h-[116px] sm:w-[116px] lg:h-[148px] lg:w-[148px]"
            />
          ) : (
            <div className="flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-2xl border border-[#242832] bg-[#161920] text-[#c084fc] sm:h-[116px] sm:w-[116px] lg:h-[148px] lg:w-[148px]">
              <Church className="h-12 w-12 lg:h-14 lg:w-14" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-[32px] font-bold leading-tight tracking-tight text-[#F2A65A] sm:text-[38px] lg:text-[44px]">
              {t('appTitle')}
            </h1>
            <p className="mt-1.5 text-[17px] text-[#b4bac6] sm:text-[19px]">{t('appSubtitle')}</p>
          </div>
        </div>

        {/* Top-right compact clickable Congregation / District / Pastor box */}
        <button
          type="button"
          onClick={() => onNavigate('usuario')}
          title={tip(
            'Perfil de la iglesia: edita tu distrito, congregación, pastor y logotipo',
            'Church profile: edit district, congregation, pastor and church logo'
          )}
          className="group flex w-full max-w-full cursor-pointer flex-col items-start justify-center rounded-xl border border-[#282d39] bg-[#161920] px-4 py-3 text-left transition-all duration-150 hover:border-[#A855F7]/60 hover:bg-[#1c202a] focus-visible:outline-2 focus-visible:outline-[#A855F7] md:w-auto md:min-w-[230px] md:max-w-[340px] lg:max-w-[400px] md:shrink-0"
        >
          {headerPrimaryLine ? (
            <span className="w-full truncate text-[16px] font-semibold leading-snug text-[#e6e8ec] transition-colors group-hover:text-white">
              {headerPrimaryLine}
            </span>
          ) : (
            <span className="w-full truncate text-[16px] font-semibold leading-snug text-[#e6e8ec] transition-colors group-hover:text-white">
              {t('cardUsuarioTitle')}
            </span>
          )}
          {pastorNombre ? (
            <span className="mt-0.5 w-full truncate text-[14.5px] text-[#b0b7c4]">
              {t('pastorLabel')}:{' '}
              <span className="font-medium text-[#F2A65A]">{pastorNombre}</span>
            </span>
          ) : (
            <span className="mt-0.5 w-full truncate text-[14.5px] text-[#b0b7c4] transition-colors group-hover:text-[#c084fc]">
              {t('configureChurchHint')}
            </span>
          )}
        </button>
      </div>

      {/* Unified 3x3 Modules Grid */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-wider text-[#b4bac6]">
            {t('sectionAsistencia')} · {t('sectionComite')}
          </h2>
        </div>

        {/* Desktop & Tablet: Birthday cake aligned directly above Simpatizantes (Column 2) */}
        {hasUpcomingBirthdays7d && (
          <div className="mt-3 -mb-1 hidden md:grid md:grid-cols-2 md:gap-[24px] lg:grid-cols-3">
            <div className="flex justify-center md:col-start-2 lg:col-start-2">
              <button
                type="button"
                onClick={openUpcomingBirthdays}
                aria-label={ext.upcomingBirthdaysTab}
                title={tip(
                  'Cumpleaños próximos: ver simpatizantes que cumplen años en los próximos 7 días',
                  'Upcoming birthdays: view visitors celebrating a birthday in the next 7 days'
                )}
                className="birthday-cake-pulse inline-flex h-[48px] w-[48px] cursor-pointer items-center justify-center rounded-2xl border border-[#F59E0B]/45 bg-[#261c0c] transition-colors hover:border-[#F59E0B] hover:bg-[#33250f] focus-visible:outline-2 focus-visible:outline-[#F59E0B]"
              >
                <BirthdayCakeThreeCandlesIcon className="h-7 w-7" />
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-[24px] md:grid-cols-2 lg:grid-cols-3 lg:auto-rows-fr">
          {/* Row 1, Col 1: Registro por reunión */}
          <button
            type="button"
            onClick={() => onNavigate('registro')}
            className="group relative flex h-full min-h-[240px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[28px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#F2A65A]/70 focus-visible:outline-2 focus-visible:outline-[#F2A65A]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(242,166,90,0.06) 0%, rgba(22,25,32,0) 42%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#F2A65A]" />
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-xl bg-[#382d24] text-[32px]">
              <span role="img" aria-label={t('cardRegistroTitle')}>
                📝
              </span>
            </div>
            <h3 className="mt-6 text-[25px] font-bold text-white transition-colors group-hover:text-[#F2A65A]">
              {t('cardRegistroTitle')}
            </h3>
            <p className="mt-3 text-[17.5px] leading-relaxed text-[#b4bac6]">
              {t('cardRegistroDesc')}
            </p>
          </button>

          {/* Mobile-only birthday cake directly above Simpatizantes */}
          {hasUpcomingBirthdays7d && (
            <div className="-mb-3 flex justify-center md:hidden">
              <button
                type="button"
                onClick={openUpcomingBirthdays}
                aria-label={ext.upcomingBirthdaysTab}
                title={tip(
                  'Cumpleaños próximos: ver simpatizantes que cumplen años en los próximos 7 días',
                  'Upcoming birthdays: view visitors celebrating a birthday in the next 7 days'
                )}
                className="birthday-cake-pulse inline-flex h-[48px] w-[48px] cursor-pointer items-center justify-center rounded-2xl border border-[#F59E0B]/45 bg-[#261c0c] transition-colors hover:border-[#F59E0B] hover:bg-[#33250f] focus-visible:outline-2 focus-visible:outline-[#F59E0B]"
              >
                <BirthdayCakeThreeCandlesIcon className="h-7 w-7" />
              </button>
            </div>
          )}

          {/* Row 1, Col 2: Simpatizantes */}
          <button
            type="button"
            onClick={() => onNavigate('simpatizantes')}
            className="group relative flex h-full min-h-[240px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[28px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#E8C547]/80 focus-visible:outline-2 focus-visible:outline-[#E8C547]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(232,197,71,0.06) 0%, rgba(22,25,32,0) 42%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#E8C547]" />
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-xl bg-[#36311d] text-[32px]">
              <span role="img" aria-label={t('cardSimpatizantesTitle')}>
                🤝
              </span>
            </div>
            <h3 className="mt-6 text-[25px] font-bold text-white transition-colors group-hover:text-[#E8C547]">
              {t('cardSimpatizantesTitle')}
            </h3>
            <p className="mt-3 text-[17.5px] leading-relaxed text-[#b4bac6]">
              {t('cardSimpatizantesDesc')}
            </p>
          </button>

          {/* Row 1, Col 3: REFAM */}
          <button
            type="button"
            onClick={() => onNavigate('refam')}
            className="group relative flex h-full min-h-[240px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[28px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D4A017]/80 focus-visible:outline-2 focus-visible:outline-[#D4A017]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(212,160,23,0.07) 0%, rgba(22,25,32,0) 42%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#D4A017]" />
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-xl border border-[#D4A017]/30 bg-[#121722]">
              <RefamEmblemIcon className="h-12 w-12" />
            </div>
            <h3 className="mt-6 text-[25px] font-bold text-white transition-colors group-hover:text-[#D4A017]">
              {t('cardRefamTitle')}
            </h3>
            <p className="mt-3 text-[17.5px] leading-relaxed text-[#b4bac6]">
              {t('cardRefamDesc')}
            </p>
            {refamPuntos.length > 0 && (
              <p className="mt-3.5 font-mono-tabular text-[15.5px] font-semibold text-[#0EA5E9]">
                {refamPuntos.filter((p) => p.estado === 'activa').length} activas ·{' '}
                {refamPersonas.length} personas
              </p>
            )}
          </button>

          {/* Row 2, Col 1: Gráficos */}
          <button
            type="button"
            onClick={() => onNavigate('graficos')}
            className="group relative flex h-full min-h-[240px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[28px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#E06C65]/80 focus-visible:outline-2 focus-visible:outline-[#E06C65]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(224,108,101,0.06) 0%, rgba(22,25,32,0) 42%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#E06C65]" />
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-xl bg-[#382426] text-[32px]">
              <span role="img" aria-label={t('cardGraficosTitle')}>
                📊
              </span>
            </div>
            <h3 className="mt-6 text-[25px] font-bold text-white transition-colors group-hover:text-[#E06C65]">
              {t('cardGraficosTitle')}
            </h3>
            <p className="mt-3 text-[17.5px] leading-relaxed text-[#b4bac6]">
              {t('cardGraficosDesc')}
            </p>
          </button>

          {/* Row 2, Col 2: Ubicación y zonas */}
          <button
            type="button"
            onClick={() => onNavigate('ubicacion')}
            className="group relative flex h-full min-h-[240px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[28px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#38BDF8]/80 focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(56,189,248,0.07) 0%, rgba(22,25,32,0) 42%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#38BDF8]" />
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-xl bg-[#192c3b] text-[32px]">
              <span role="img" aria-label={t('cardUbicacionTitle')}>
                📍
              </span>
            </div>
            <h3 className="mt-6 text-[25px] font-bold text-white transition-colors group-hover:text-[#38BDF8]">
              {t('cardUbicacionTitle')}
            </h3>
            <p className="mt-3 text-[17.5px] leading-relaxed text-[#b4bac6]">
              {t('cardUbicacionDesc')}
            </p>
          </button>

          {/* Row 2, Col 3: Turnos del comité */}
          <button
            type="button"
            onClick={() => onNavigate('turnos')}
            className="group relative flex h-full min-h-[240px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[28px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#4ADE80]/75 focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(74,222,128,0.06) 0%, rgba(22,25,32,0) 42%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#4ADE80]" />
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-xl bg-[#1e3429] text-[32px]">
              <span role="img" aria-label={t('cardTurnosTitle')}>
                🗓️
              </span>
            </div>
            <h3 className="mt-6 text-[25px] font-bold text-white transition-colors group-hover:text-[#4ADE80]">
              {t('cardTurnosTitle')}
            </h3>
            <p className="mt-3 text-[17.5px] leading-relaxed text-[#b4bac6]">
              {t('cardTurnosDesc')}
            </p>
            {nombresHoy.length > 0 && (
              <p className="mt-3.5 text-[16px] font-semibold text-[#4ADE80]">
                {t('servingToday')} {nombresHoy.join(', ')}
              </p>
            )}
          </button>

          {/* Row 3, Col 1: Ruleta */}
          <button
            type="button"
            onClick={() => onNavigate('ruleta')}
            className="group relative flex h-full min-h-[240px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[28px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#E8C547]/80 focus-visible:outline-2 focus-visible:outline-[#E8C547]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(232,197,71,0.06) 0%, rgba(22,25,32,0) 42%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#E8C547]" />
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-xl bg-[#36311d] text-[32px]">
              <span role="img" aria-label={t('cardRuletaTitle')}>
                🎡
              </span>
            </div>
            <h3 className="mt-6 text-[25px] font-bold text-white transition-colors group-hover:text-[#E8C547]">
              {t('cardRuletaTitle')}
            </h3>
            <p className="mt-3 text-[17.5px] leading-relaxed text-[#b4bac6]">
              {t('cardRuletaDesc')}
            </p>
          </button>

          {/* Row 3, Col 2: Conexiones */}
          <button
            type="button"
            onClick={() => onNavigate('conexiones')}
            className="group relative flex h-full min-h-[240px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[28px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#4ADE80]/80 focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(74,222,128,0.07) 0%, rgba(22,25,32,0) 42%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#4ADE80]" />
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-xl bg-[#1f3327] text-[32px]">
              <span role="img" aria-label={t('cardConexionesTitle')}>
                📡
              </span>
            </div>
            <h3 className="mt-6 text-[25px] font-bold text-white transition-colors group-hover:text-[#4ADE80]">
              {t('cardConexionesTitle')}
            </h3>
            <p className="mt-3 text-[17.5px] leading-relaxed text-[#b4bac6]">
              {t('cardConexionesDesc')}
            </p>
          </button>

          {/* Row 3, Col 3: Usuario (spans 2 cols on tablet so there is no orphan card) */}
          <button
            type="button"
            onClick={() => onNavigate('usuario')}
            className="group relative flex h-full min-h-[240px] flex-col items-start overflow-hidden rounded-xl border border-[#242832] bg-[#161920] p-[28px] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#A855F7]/80 focus-visible:outline-2 focus-visible:outline-[#A855F7] md:col-span-2 lg:col-span-1"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(168,85,247,0.07) 0%, rgba(22,25,32,0) 42%)',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#A855F7]" />
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-xl bg-[#2d233d] text-[#c084fc]">
              <User className="h-8 w-8" />
            </div>
            <h3 className="mt-6 text-[25px] font-bold text-white transition-colors group-hover:text-[#c084fc]">
              {t('cardUsuarioTitle')}
            </h3>
            <p className="mt-3 text-[17.5px] leading-relaxed text-[#b4bac6]">
              {t('cardUsuarioDesc')}
            </p>
          </button>
        </div>
      </section>

      <div className="mt-12 border-t border-[#1e222b] pt-6 text-[16px] text-[#9ca3b0]">
        {footerPrefix} · {t('homeFooterSuffix')}
      </div>

      <footer className="mt-auto pt-[32px] pb-[18px] text-center">
        <span className="text-[16px] font-normal text-[#b0b7c4] no-underline">
          {t('creditPrefix')}
        </span>
      </footer>
    </div>
  );
};

