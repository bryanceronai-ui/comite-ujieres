import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Church, ExternalLink, Maximize2, Settings } from 'lucide-react';
import {
  AjustesPantalla,
  AparienciaConfig,
  ConfigConexiones,
  ConfigRuleta,
  DispositivoConectado,
  MiembroComite,
  MiembroEvangelismo,
  PantallaRuletaState,
  PerfilIglesia,
  RefamPersona,
  RefamPunto,
  RegistroAsistencia,
  ReglaComiteEdad,
  Simpatizante,
  TarjetaPendiente,
  TurnoComite,
  VistaActiva,
  ZonaVizcaya,
} from './types';
import {
  applyAparienciaToDocument,
  loadAparienciaConfig,
  saveAparienciaConfig,
} from './utils/apariencia';
import {
  broadcastAjustesPantalla,
  broadcastPantallaSync,
  DEFAULT_AJUSTES_PANTALLA,
  DEFAULT_CONFIG_RULETA,
  DEFAULT_PUESTOS_COMITE,
  DEFAULT_ROTULOS_GRUPOS,
  DEFAULT_TIPOS_CULTO,
  loadAllData,
  loadConfigConexiones,
  loadDispositivosConectados,
  loadPantallaActual,
  loadPantallaRuleta,
  loadPerfilIglesia,
  loadRefamEquipo,
  loadRefamPersonas,
  loadRefamPuntos,
  loadReglasComiteEdad,
  loadRuletaConfig,
  loadZonasVizcaya,
  PANTALLA_CHANNEL_NAME,
  PantallaSyncMessage,
  safeWrite,
  saveConfigConexiones,
  saveDispositivosConectados,
  savePerfilIglesia,
  saveRefamEquipo,
  saveRefamPersonas,
  saveRefamPuntos,
  saveReglasComiteEdad,
  saveRuletaConfig,
  saveZonasVizcaya,
  sendRuletaToPantalla,
  sendToPantalla,
  STORAGE_KEYS,
  validateAndImportCopia,
} from './utils/storage';
import { HomeView } from './components/HomeView';
import { RegistroView } from './components/RegistroView';
import { GraficosView } from './components/GraficosView';
import { SimpatizantesView } from './components/SimpatizantesView';
import { TurnosView } from './components/TurnosView';
import { RuletaView } from './components/RuletaView';
import { ConexionesView } from './components/ConexionesView';
import { UbicacionView } from './components/UbicacionView';
import { RefamView } from './components/RefamView';
import { RemoteControlView } from './components/RemoteControlView';
import { MobileAsistenteView } from './components/MobileAsistenteView';
import { PantallaView } from './components/PantallaView';
import { UsuarioView } from './components/UsuarioView';
import { AjustesView } from './components/AjustesView';
import { ConfirmModal } from './components/ConfirmModal';
import { UpdateModal } from './components/UpdateModal';
import { LanguageSelector } from './components/LanguageSelector';
import { LocalDataFooter } from './components/LocalDataFooter';
import { GlobalHoverTooltip } from './components/GlobalHoverTooltip';
import { UPCOMING_BIRTHDAYS_FILTER_ID } from './utils/comitesEdad';
import { APP_VERSION, AppUpdateInfo, checkLatestRelease } from './utils/updateChecker';
import { I18nProvider, useI18n } from './utils/i18n';
import { useHoverTip } from './utils/useHoverTip';
import {
  buildServerUrls,
  extractHostFromUrl,
  sanitizeLocalHostname,
  subscribeNetworkServerUpdates,
} from './utils/localServerBridge';

function AppContent() {
  const { t } = useI18n();
  const tip = useHoverTip();
  const vistaLabels: Record<Exclude<VistaActiva, 'inicio'>, string> = {
    registro: t('viewRegistro'),
    graficos: t('viewGraficos'),
    simpatizantes: t('viewSimpatizantes'),
    turnos: t('viewTurnos'),
    ruleta: t('viewRuleta'),
    conexiones: t('viewConexiones'),
    ubicacion: t('viewUbicacion'),
    refam: t('viewRefam'),
    movil: t('viewMovil'),
    usuario: t('viewUsuario'),
    ajustes: t('viewAjustes'),
  };

  const [isPantallaRoute, setIsPantallaRoute] = useState<boolean>(
    () => window.location.hash === '#pantalla'
  );
  const [isRemoteRoute, setIsRemoteRoute] = useState<boolean>(
    () => window.location.hash.startsWith('#remoto')
  );
  const [inlinePantallaPreview, setInlinePantallaPreview] = useState(false);

  const [vista, setVista] = useState<VistaActiva>('inicio');
  const [simpatizantesInitialFilter, setSimpatizantesInitialFilter] = useState<string>('all');
  const initialData = useRef(loadAllData()).current;

  const [registros, setRegistros] = useState<RegistroAsistencia[]>(initialData.registros);
  const [tiposCulto, setTiposCulto] = useState<string[]>(initialData.tiposCulto);
  const [rotulosGrupos, setRotulosGrupos] = useState<string[]>(initialData.rotulosGrupos);
  const [ajustesPantalla, setAjustesPantalla] = useState<AjustesPantalla>(
    initialData.ajustesPantalla
  );
  const [simpatizantes, setSimpatizantes] = useState<Simpatizante[]>(initialData.simpatizantes);
  const [tarjetasPendientes, setTarjetasPendientes] = useState<TarjetaPendiente[]>(
    initialData.tarjetasPendientes
  );
  const [miembrosComite, setMiembrosComite] = useState<MiembroComite[]>(
    initialData.miembrosComite
  );
  const [turnosComite, setTurnosComite] = useState<TurnoComite[]>(initialData.turnosComite);
  const [puestosComite, setPuestosComite] = useState<string[]>(initialData.puestosComite);
  const [configRuleta, setConfigRuleta] = useState<ConfigRuleta>(initialData.ruleta);
  const [perfilIglesia, setPerfilIglesia] = useState<PerfilIglesia>(initialData.perfilIglesia);
  const [zonasVizcaya, setZonasVizcaya] = useState<ZonaVizcaya[]>(initialData.zonasVizcaya);
  const [reglasComiteEdad, setReglasComiteEdad] = useState<ReglaComiteEdad[]>(
    initialData.reglasComiteEdad
  );
  const [refamPuntos, setRefamPuntos] = useState<RefamPunto[]>(initialData.refamPuntos);
  const [refamPersonas, setRefamPersonas] = useState<RefamPersona[]>(initialData.refamPersonas);
  const [refamEquipo, setRefamEquipo] = useState<MiembroEvangelismo[]>(initialData.refamEquipo);
  const [ejemploCargado, setEjemploCargado] = useState<boolean>(initialData.ejemploCargado);
  const [pantallaActual, setPantallaActual] = useState<RegistroAsistencia | null>(() =>
    loadPantallaActual()
  );
  const [pantallaRuleta, setPantallaRuleta] = useState<PantallaRuletaState | null>(() =>
    loadPantallaRuleta()
  );
  const [configConexiones, setConfigConexiones] = useState<ConfigConexiones>(() =>
    loadConfigConexiones()
  );
  const [dispositivosConectados, setDispositivosConectados] = useState<DispositivoConectado[]>(
    () => loadDispositivosConectados()
  );
  const [apariencia, setApariencia] = useState<AparienciaConfig>(() => loadAparienciaConfig());

  const [showDeleteSampleConfirm, setShowDeleteSampleConfirm] = useState(false);
  const [pantallaBanner, setPantallaBanner] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const pantallaLinkRef = useRef<HTMLAnchorElement>(null);

  // Apply custom typography & font scale to document (only when not on #pantalla)
  useEffect(() => {
    if (isPantallaRoute || inlinePantallaPreview) {
      document.documentElement.classList.remove('app-font-custom');
      return;
    }
    applyAparienciaToDocument(apariencia);
  }, [apariencia, isPantallaRoute, inlinePantallaPreview]);

  // Silent update check against GitHub Releases
  useEffect(() => {
    if (isPantallaRoute || isRemoteRoute) return;
    const controller = new AbortController();
    checkLatestRelease(controller.signal).then((info) => {
      if (info) {
        setUpdateInfo(info);
      }
    });
    return () => controller.abort();
  }, [isPantallaRoute, isRemoteRoute]);

  // Hash route listener for #pantalla and #remoto
  useEffect(() => {
    const onHashChange = () => {
      setIsPantallaRoute(window.location.hash === '#pantalla');
      setIsRemoteRoute(window.location.hash.startsWith('#remoto'));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Automatically reflect local Wi-Fi IP changes from Electron IPC / network events
  useEffect(() => {
    if (isPantallaRoute || isRemoteRoute) return;
    return subscribeNetworkServerUpdates((detectedIp) => {
      setConfigConexiones((prev) => {
        const currentIp = extractHostFromUrl(prev.direccionIp, '');
        if (!detectedIp || detectedIp === currentIp) return prev;
        const host = sanitizeLocalHostname(
          prev.nombreLocal || extractHostFromUrl(prev.direccionFija, 'iglesia.local')
        );
        const rebuilt = buildServerUrls(host, detectedIp, prev.puerto);
        const next: ConfigConexiones = {
          ...prev,
          nombreLocal: rebuilt.nombreLocal,
          direccionFija: rebuilt.direccionFija,
          direccionIp: rebuilt.direccionIp,
          ultimaIpActualizacion: new Date().toISOString(),
        };
        saveConfigConexiones(next);
        return next;
      });
    });
  }, [isPantallaRoute, isRemoteRoute]);

  // Cross-tab sync for pending cards & projector state + F8 shortcut
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.TARJETAS_PENDIENTES) {
        setTarjetasPendientes(loadAllData().tarjetasPendientes);
      }
      if (e.key === STORAGE_KEYS.PANTALLA_ACTUAL) {
        setPantallaActual(loadPantallaActual());
      }
      if (e.key === STORAGE_KEYS.AJUSTES_PANTALLA) {
        setAjustesPantalla(loadAllData().ajustesPantalla);
      }
      if (e.key === STORAGE_KEYS.PANTALLA_RULETA) {
        setPantallaRuleta(loadPantallaRuleta());
      }
      if (e.key === STORAGE_KEYS.RULETA) {
        setConfigRuleta(loadRuletaConfig());
      }
      if (e.key === STORAGE_KEYS.PERFIL_IGLESIA) {
        setPerfilIglesia(loadPerfilIglesia());
      }
      if (e.key === STORAGE_KEYS.REGISTROS) {
        setRegistros(loadAllData().registros);
      }
      if (e.key === STORAGE_KEYS.CONEXIONES_CONFIG) {
        setConfigConexiones(loadConfigConexiones());
      }
      if (e.key === STORAGE_KEYS.CONEXIONES_DISPOSITIVOS) {
        setDispositivosConectados(loadDispositivosConectados());
      }
      if (e.key === STORAGE_KEYS.SIMPATIZANTES) {
        setSimpatizantes(loadAllData().simpatizantes);
      }
      if (e.key === STORAGE_KEYS.ZONAS_VIZCAYA) {
        setZonasVizcaya(loadZonasVizcaya());
      }
      if (e.key === STORAGE_KEYS.REGLAS_COMITE_EDAD) {
        setReglasComiteEdad(loadReglasComiteEdad());
      }
      if (e.key === STORAGE_KEYS.REFAM_PUNTOS) {
        setRefamPuntos(loadRefamPuntos());
      }
      if (e.key === STORAGE_KEYS.REFAM_PERSONAS) {
        setRefamPersonas(loadRefamPersonas());
      }
      if (e.key === STORAGE_KEYS.REFAM_EQUIPO) {
        setRefamEquipo(loadRefamEquipo());
      }
      if (e.key === STORAGE_KEYS.APARIENCIA) {
        setApariencia(loadAparienciaConfig());
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F8') {
        e.preventDefault();
        setPantallaRuleta(null);
        sendRuletaToPantalla(null);
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('keydown', handleKeyDown);

    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(PANTALLA_CHANNEL_NAME);
      ch.onmessage = (event: MessageEvent<PantallaSyncMessage>) => {
        if (event.data?.type === 'TARJETAS_ACTUALIZADAS') {
          setTarjetasPendientes(event.data.payload);
        } else if (event.data?.type === 'SIMPATIZANTES_ACTUALIZADOS') {
          setSimpatizantes(event.data.payload);
        } else if (event.data?.type === 'ZONAS_ACTUALIZADAS') {
          setZonasVizcaya(event.data.payload);
        } else if (event.data?.type === 'REGLAS_COMITE_ACTUALIZADAS') {
          setReglasComiteEdad(event.data.payload);
        } else if (event.data?.type === 'REFAM_PUNTOS_ACTUALIZADOS') {
          setRefamPuntos(event.data.payload);
        } else if (event.data?.type === 'REFAM_PERSONAS_ACTUALIZADAS') {
          setRefamPersonas(event.data.payload);
        } else if (event.data?.type === 'REFAM_EQUIPO_ACTUALIZADO') {
          setRefamEquipo(event.data.payload);
        } else if (event.data?.type === 'REGISTROS_ACTUALIZADOS') {
          setRegistros(event.data.payload);
        } else if (event.data?.type === 'PANTALLA_REGISTRO') {
          setPantallaActual(event.data.payload);
        } else if (event.data?.type === 'PANTALLA_RULETA') {
          setPantallaRuleta(event.data.payload);
        } else if (event.data?.type === 'CONEXIONES_CONFIG') {
          setConfigConexiones(event.data.payload);
        } else if (event.data?.type === 'CONEXIONES_DISPOSITIVOS') {
          setDispositivosConectados(event.data.payload);
        }
      };
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('keydown', handleKeyDown);
      ch?.close();
    };
  }, []);

  // Persistent save wrappers
  const saveRegistros = (next: RegistroAsistencia[]) => {
    setRegistros(next);
    safeWrite(STORAGE_KEYS.REGISTROS, next);
    broadcastPantallaSync({ type: 'REGISTROS_ACTUALIZADOS', payload: next });
  };

  const saveTiposCulto = (next: string[]) => {
    setTiposCulto(next);
    safeWrite(STORAGE_KEYS.TIPOS_CULTO, next);
  };

  const saveRotulosGrupos = (next: string[]) => {
    setRotulosGrupos(next);
    safeWrite(STORAGE_KEYS.ROTULOS_GRUPOS, next);
  };

  const saveAjustesPantalla = (next: AjustesPantalla) => {
    setAjustesPantalla(next);
    broadcastAjustesPantalla(next);
  };

  const saveSimpatizantes = (next: Simpatizante[]) => {
    setSimpatizantes(next);
    safeWrite(STORAGE_KEYS.SIMPATIZANTES, next);
    broadcastPantallaSync({ type: 'SIMPATIZANTES_ACTUALIZADOS', payload: next });
  };

  const handleSaveZonasVizcaya = (next: ZonaVizcaya[]) => {
    setZonasVizcaya(next);
    saveZonasVizcaya(next);
  };

  const handleSaveReglasComiteEdad = (next: ReglaComiteEdad[]) => {
    setReglasComiteEdad(next);
    saveReglasComiteEdad(next);
  };

  const handleSaveRefamPuntos = (next: RefamPunto[]) => {
    setRefamPuntos(next);
    saveRefamPuntos(next);
  };

  const handleSaveRefamPersonas = (next: RefamPersona[]) => {
    setRefamPersonas(next);
    saveRefamPersonas(next);
  };

  const handleSaveRefamEquipo = (next: MiembroEvangelismo[]) => {
    setRefamEquipo(next);
    saveRefamEquipo(next);
  };

  const saveTarjetasPendientes = (next: TarjetaPendiente[]) => {
    setTarjetasPendientes(next);
    safeWrite(STORAGE_KEYS.TARJETAS_PENDIENTES, next);
    broadcastPantallaSync({ type: 'TARJETAS_ACTUALIZADAS', payload: next });
  };

  const saveMiembrosComite = (next: MiembroComite[]) => {
    setMiembrosComite(next);
    safeWrite(STORAGE_KEYS.MIEMBROS_COMITE, next);
  };

  const saveTurnosComite = (next: TurnoComite[]) => {
    setTurnosComite(next);
    safeWrite(STORAGE_KEYS.TURNOS_COMITE, next);
  };

  const savePuestosComite = (next: string[]) => {
    setPuestosComite(next);
    safeWrite(STORAGE_KEYS.PUESTOS_COMITE, next);
  };

  const handleSaveConfigRuleta = (next: ConfigRuleta) => {
    setConfigRuleta(next);
    saveRuletaConfig(next);
  };

  const handleSavePerfilIglesia = (next: PerfilIglesia) => {
    setPerfilIglesia(next);
    savePerfilIglesia(next);
  };

  const handleSaveConfigConexiones = (next: ConfigConexiones) => {
    setConfigConexiones(next);
    saveConfigConexiones(next);
  };

  const handleSaveDispositivos = (next: DispositivoConectado[]) => {
    setDispositivosConectados(next);
    saveDispositivosConectados(next);
  };

  const handleSendToPantalla = (reg: RegistroAsistencia | null) => {
    setPantallaActual(reg);
    if (reg !== null) {
      setPantallaRuleta(null);
    }
    sendToPantalla(reg);
    if (reg) {
      setPantallaBanner(true);
      setTimeout(() => setPantallaBanner(false), 6000);
    }
  };

  const handleSendRuletaToPantalla = (state: PantallaRuletaState | null) => {
    const wasActive = Boolean(pantallaRuleta?.activa);
    setPantallaRuleta(state);
    sendRuletaToPantalla(state);
    if (state?.activa && !wasActive) {
      setPantallaBanner(true);
      setTimeout(() => setPantallaBanner(false), 6000);
    }
  };

  const handleOpenPantallaWindow = () => {
    pantallaLinkRef.current?.click();
    setPantallaBanner(true);
    setTimeout(() => setPantallaBanner(false), 6000);
  };

  const handleImportBackup = (rawJson: string) => {
    const next = validateAndImportCopia(rawJson);
    setRegistros(next.registros);
    setTiposCulto(next.tiposCulto);
    setRotulosGrupos(next.rotulosGrupos);
    setSimpatizantes(next.simpatizantes);
    setTarjetasPendientes(next.tarjetasPendientes);
    setMiembrosComite(next.miembrosComite);
    setTurnosComite(next.turnosComite);
    setPuestosComite(next.puestosComite || DEFAULT_PUESTOS_COMITE);
    if (next.ruleta) {
      setConfigRuleta(next.ruleta);
    }
    if (next.perfilIglesia) {
      setPerfilIglesia(next.perfilIglesia);
    }
    if (next.zonasVizcaya) {
      setZonasVizcaya(next.zonasVizcaya);
    }
    if (next.reglasComiteEdad) {
      setReglasComiteEdad(next.reglasComiteEdad);
    }
    if (next.refamPuntos) {
      setRefamPuntos(next.refamPuntos);
    }
    if (next.refamPersonas) {
      setRefamPersonas(next.refamPersonas);
    }
    if (next.refamEquipo) {
      setRefamEquipo(next.refamEquipo);
    }
    setEjemploCargado(false);
  };

  const handleChangeApariencia = (next: AparienciaConfig) => {
    const saved = saveAparienciaConfig(next);
    setApariencia(saved);
  };

  const handleConfirmDeleteSampleData = () => {
    saveRegistros([]);
    saveSimpatizantes([]);
    saveTarjetasPendientes([]);
    saveMiembrosComite([]);
    saveTurnosComite([]);
    handleSaveRefamPuntos([]);
    handleSaveRefamPersonas([]);
    handleSaveRefamEquipo([]);
    saveTiposCulto(DEFAULT_TIPOS_CULTO);
    saveRotulosGrupos(DEFAULT_ROTULOS_GRUPOS);
    savePuestosComite(DEFAULT_PUESTOS_COMITE);
    saveAjustesPantalla(DEFAULT_AJUSTES_PANTALLA);
    handleSaveConfigRuleta({
      ...DEFAULT_CONFIG_RULETA,
      listas: [{ id: 'lista_hermanos', nombre: 'Hermanos', nombresTexto: '', excluidos: [] }],
    });
    handleSendToPantalla(null);
    handleSendRuletaToPantalla(null);
    setEjemploCargado(false);
    safeWrite(STORAGE_KEYS.EJEMPLO_CARGADO, false);
    setShowDeleteSampleConfirm(false);
  };

  // Dedicated #pantalla route
  if (isPantallaRoute) {
    return (
      <>
        <GlobalHoverTooltip />
        <PantallaView />
      </>
    );
  }

  // Dedicated #remoto mobile/tablet control route
  if (isRemoteRoute) {
    return (
      <>
        <GlobalHoverTooltip />
        <RemoteControlView />
      </>
    );
  }

  // In-app fullscreen projector preview fallback
  if (inlinePantallaPreview) {
    return (
      <>
        <GlobalHoverTooltip />
        <PantallaView onExit={() => setInlinePantallaPreview(false)} />
      </>
    );
  }

  return (
    <div className="app-shell-root flex min-h-screen flex-col bg-[#0d0f14] text-[#e6e8ec]">
      <GlobalHoverTooltip />
      {/* Hidden anchor for opening/focusing #pantalla window cleanly */}
      <a
        ref={pantallaLinkRef}
        href="#pantalla"
        target="ipue_pantalla"
        rel="noopener noreferrer"
        className="hidden"
        aria-hidden="true"
      >
        Pantalla
      </a>

      {/* Breadcrumb Top Bar when inside a module */}
      {vista !== 'inicio' && (
        <header className="border-b border-[#1c2029] bg-[#0d0f14]/95">
          <div
            className={`flex min-h-[84px] w-full flex-col justify-center ${
              pantallaBanner ? 'gap-3' : 'gap-0'
            } px-4 py-2.5 sm:px-[24px] md:flex-row md:items-center md:justify-between md:gap-4`}
          >
            <nav aria-label="Migas de pan" className="flex flex-wrap items-center gap-2.5 text-[18px] sm:gap-3">
              <button
                type="button"
                onClick={() => setVista('inicio')}
                aria-label={t('goToHomeAria')}
                title={tip(
                  'Inicio: volver al panel principal con todos los módulos',
                  'Home: return to the main dashboard with all modules'
                )}
                className="inline-flex shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#F2A65A]"
              >
                {perfilIglesia.logoDataUrl ? (
                  <img
                    src={perfilIglesia.logoDataUrl}
                    alt="Logo de la iglesia"
                    className="h-[52px] w-[52px] shrink-0 object-contain md:h-[64px] md:w-[64px]"
                  />
                ) : (
                  <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border border-[#2d3340] bg-[#1a1d24] text-[#c084fc] md:h-[64px] md:w-[64px]">
                    <Church className="h-7 w-7" />
                  </div>
                )}
              </button>
              <button
                type="button"
                onClick={() => setVista('inicio')}
                aria-label={t('backToHomeAria')}
                className="inline-flex min-h-[52px] touch-manipulation items-center gap-2.5 rounded-[12px] border border-[#2d3340] bg-[#1a1d24] px-4 py-2 text-[17.5px] font-semibold text-[#e6e8ec] transition-all hover:border-[#F2A65A]/60 hover:bg-[#222630] hover:text-white active:scale-95"
              >
                <ArrowLeft className="h-7 w-7 shrink-0 stroke-[2.5] text-[#F2A65A]" />
                <span>{t('backLabel')}</span>
              </button>
              <span className="text-[#8e96a6]" aria-hidden="true">
                ›
              </span>
              <span className="font-semibold text-white">{vistaLabels[vista]}</span>
            </nav>

            <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
              {pantallaBanner && (
                <div className="flex flex-col gap-2 text-[16px] md:flex-row md:items-center">
                  <span className="hidden text-[#b4bac6] md:inline">{t('projectorUpdated')}</span>
                  <a
                    href="#pantalla"
                    target="ipue_pantalla"
                    rel="noopener noreferrer"
                    title={tip(
                      'Abrir pantalla: abre la ventana dedicada del proyector',
                      'Open screen: opens the dedicated projector display window'
                    )}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[12px] border border-[#F2A65A]/50 bg-[#F2A65A]/10 px-5 font-medium text-[#F2A65A] hover:bg-[#F2A65A]/20 md:w-auto"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {t('projectorWindow')}
                  </a>
                  <button
                    type="button"
                    onClick={() => setInlinePantallaPreview(true)}
                    title={tip(
                      'Ver aquí: previsualiza el proyector a pantalla completa en esta ventana',
                      'View here: preview the projector fullscreen inside this window'
                    )}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#1a1d24] px-5 font-medium text-[#e6e8ec] hover:text-white md:w-auto"
                  >
                    <Maximize2 className="h-4 w-4" />
                    {t('viewHere')}
                  </button>
                </div>
              )}
              {updateInfo ? (
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(true)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 self-start rounded-full border border-emerald-500/70 bg-[#111916] px-4 py-1.5 text-[14.5px] font-semibold text-emerald-300 transition-colors hover:border-emerald-400 hover:bg-[#16231e] hover:text-emerald-200 whitespace-nowrap shrink-0 md:self-auto"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  v{APP_VERSION} · {t('newVersion')} {updateInfo.version}
                </button>
              ) : (
                <span className="inline-flex min-h-[42px] items-center self-start rounded-[12px] border border-[#242832] bg-[#161920] px-3.5 py-1.5 font-mono-tabular text-[14px] font-medium text-[#9ca3b0] md:self-auto">
                  v{APP_VERSION}
                </span>
              )}
              <button
                type="button"
                onClick={() => setVista('ajustes')}
                aria-label={t('viewAjustes')}
                title={tip(
                  'Ajustes: copia de seguridad de la iglesia, versión y tipografía',
                  'Settings: church backup, version updates, and typography'
                )}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 self-start rounded-[12px] border px-4 py-1.5 text-[15px] font-semibold transition-colors md:self-auto ${
                  vista === 'ajustes'
                    ? 'border-[#F2A65A] bg-[#2a2218] text-[#F2A65A]'
                    : 'border-[#2d3340] bg-[#1a1d24] text-[#e6e8ec] hover:border-[#F2A65A]/70 hover:bg-[#222630] hover:text-white'
                }`}
              >
                <Settings className="h-4.5 w-4.5 text-[#F2A65A]" />
                <span>{t('viewAjustes')}</span>
              </button>
              <div className="self-start md:self-auto">
                <LanguageSelector />
              </div>
              <span className="hidden whitespace-nowrap text-[15px] font-normal text-[#9ca3b0] no-underline transition-colors hover:text-[#c7ccd6] lg:inline">
                {t('creditPrefix')}
              </span>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="flex flex-1 flex-col">
        {vista === 'inicio' && (
          <HomeView
            onNavigate={(nextVista) => {
              setSimpatizantesInitialFilter('all');
              setVista(nextVista);
            }}
            onOpenSimpatizantesUpcoming={() => {
              setSimpatizantesInitialFilter(UPCOMING_BIRTHDAYS_FILTER_ID);
              setVista('simpatizantes');
            }}
            turnos={turnosComite}
            miembros={miembrosComite}
            simpatizantes={simpatizantes}
            refamPuntos={refamPuntos}
            refamPersonas={refamPersonas}
            pendientesCount={tarjetasPendientes.length}
            perfilIglesia={perfilIglesia}
            ejemploCargado={ejemploCargado}
            onImportBackup={handleImportBackup}
            onDeleteSampleData={() => setShowDeleteSampleConfirm(true)}
            updateInfo={updateInfo}
            onOpenUpdateModal={() => setShowUpdateModal(true)}
          />
        )}

        {vista === 'registro' && (
          <RegistroView
            registros={registros}
            tiposCulto={tiposCulto}
            rotulosGrupos={rotulosGrupos}
            ajustesPantalla={ajustesPantalla}
            pantallaActual={pantallaActual}
            perfilIglesia={perfilIglesia}
            onSaveRegistros={saveRegistros}
            onSaveTiposCulto={saveTiposCulto}
            onSaveRotulosGrupos={saveRotulosGrupos}
            onSaveAjustesPantalla={saveAjustesPantalla}
            onSendToPantalla={handleSendToPantalla}
            onOpenPantallaWindow={handleOpenPantallaWindow}
          />
        )}

        {vista === 'graficos' && (
          <GraficosView
            registros={registros}
            tiposCulto={tiposCulto}
            onGoRegistro={() => setVista('registro')}
          />
        )}

        {vista === 'simpatizantes' && (
          <SimpatizantesView
            simpatizantes={simpatizantes}
            tarjetasPendientes={tarjetasPendientes}
            zonasVizcaya={zonasVizcaya}
            reglasComiteEdad={reglasComiteEdad}
            perfilIglesia={perfilIglesia}
            initialComiteFilter={simpatizantesInitialFilter}
            onSaveSimpatizantes={saveSimpatizantes}
            onSaveTarjetasPendientes={saveTarjetasPendientes}
            onSaveReglasComiteEdad={handleSaveReglasComiteEdad}
          />
        )}

        {vista === 'turnos' && (
          <TurnosView
            miembros={miembrosComite}
            turnos={turnosComite}
            tiposCulto={tiposCulto}
            puestosComite={puestosComite}
            perfilIglesia={perfilIglesia}
            onSaveMiembros={saveMiembrosComite}
            onSaveTurnos={saveTurnosComite}
            onSaveTiposCulto={saveTiposCulto}
            onSavePuestosComite={savePuestosComite}
          />
        )}

        {vista === 'ruleta' && (
          <RuletaView
            config={configRuleta}
            simpatizantes={simpatizantes}
            pantallaRuleta={pantallaRuleta}
            onSaveConfig={handleSaveConfigRuleta}
            onSendRuletaToPantalla={handleSendRuletaToPantalla}
          />
        )}

        {vista === 'conexiones' && (
          <ConexionesView
            config={configConexiones}
            dispositivos={dispositivosConectados}
            onSaveConfig={handleSaveConfigConexiones}
            onSaveDispositivos={handleSaveDispositivos}
          />
        )}

        {vista === 'ubicacion' && (
          <UbicacionView
            simpatizantes={simpatizantes}
            zonasVizcaya={zonasVizcaya}
            perfilIglesia={perfilIglesia}
            onSaveSimpatizantes={saveSimpatizantes}
            onSaveZonasVizcaya={handleSaveZonasVizcaya}
          />
        )}

        {vista === 'refam' && (
          <RefamView
            puntos={refamPuntos}
            personas={refamPersonas}
            evangelismoMiembros={refamEquipo}
            zonasVizcaya={zonasVizcaya}
            perfilIglesia={perfilIglesia}
            onSavePuntos={handleSaveRefamPuntos}
            onSavePersonas={handleSaveRefamPersonas}
            onSaveEvangelismoMiembros={handleSaveRefamEquipo}
          />
        )}

        {vista === 'movil' && (
          <MobileAsistenteView
            pendientesCount={tarjetasPendientes.length}
            zonasVizcaya={zonasVizcaya}
            onAddTarjeta={(tarjeta) =>
              saveTarjetasPendientes([tarjeta, ...tarjetasPendientes])
            }
            onGoSimpatizantes={() => setVista('simpatizantes')}
          />
        )}

        {vista === 'usuario' && (
          <UsuarioView perfil={perfilIglesia} onSave={handleSavePerfilIglesia} />
        )}

        {vista === 'ajustes' && (
          <AjustesView
            registros={registros}
            simpatizantes={simpatizantes}
            tarjetasPendientes={tarjetasPendientes}
            miembrosComite={miembrosComite}
            turnosComite={turnosComite}
            zonasVizcaya={zonasVizcaya}
            refamPuntos={refamPuntos}
            refamPersonas={refamPersonas}
            perfilIglesia={perfilIglesia}
            apariencia={apariencia}
            updateInfo={updateInfo}
            onUpdateInfoFound={setUpdateInfo}
            onOpenUpdateModal={() => setShowUpdateModal(true)}
            onImportBackup={handleImportBackup}
            onChangeApariencia={handleChangeApariencia}
            onGoHome={() => setVista('inicio')}
          />
        )}
      </main>

      <LocalDataFooter />

      <ConfirmModal
        open={showDeleteSampleConfirm}
        title="Borrar datos de ejemplo"
        message="¿Seguro que quieres borrar todos los datos de ejemplo (registros, simpatizantes, tarjetas pendientes, miembros y turnos) para empezar desde cero? Los tipos de culto y rótulos de grupos se mantendrán."
        confirmLabel="Borrar datos de ejemplo"
        cancelLabel={t('cancel')}
        onConfirm={handleConfirmDeleteSampleData}
        onCancel={() => setShowDeleteSampleConfirm(false)}
      />

      <UpdateModal
        updateInfo={showUpdateModal ? updateInfo : null}
        onClose={() => setShowUpdateModal(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}
