import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  Dices,
  Home,
  Lock,
  MapPin,
  Monitor,
  Smartphone,
  Tablet,
  User,
  Users,
} from 'lucide-react';
import {
  AjustesPantalla,
  ConfigConexiones,
  ConfigRuleta,
  DispositivoConectado,
  MiembroComite,
  MiembroEvangelismo,
  ModuloRemoto,
  PantallaRuletaState,
  PerfilIglesia,
  RefamPersona,
  RefamPunto,
  RegistroAsistencia,
  ReglaComiteEdad,
  RolDispositivoRemoto,
  Simpatizante,
  TarjetaPendiente,
  TurnoComite,
  ZonaVizcaya,
} from '../types';
import {
  broadcastAjustesPantalla,
  broadcastPantallaSync,
  DEFAULT_PERMISOS_MODULOS_REMOTOS,
  generateId,
  getNombreIglesiaCompleto,
  loadAllData,
  loadConfigConexiones,
  loadDispositivosConectados,
  loadPantallaActual,
  loadPantallaRuleta,
  normalizeModulosRemotos,
  PANTALLA_CHANNEL_NAME,
  PantallaSyncMessage,
  safeWrite,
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
} from '../utils/storage';
import { RegistroView } from './RegistroView';
import { SimpatizantesView } from './SimpatizantesView';
import { RefamView } from './RefamView';
import { GraficosView } from './GraficosView';
import { UbicacionView } from './UbicacionView';
import { TurnosView } from './TurnosView';
import { RuletaView } from './RuletaView';
import { UsuarioView } from './UsuarioView';
import { LocalDataFooter } from './LocalDataFooter';

interface RemoteControlViewProps {
  onExit?: () => void;
  initialRole?: RolDispositivoRemoto;
}

const DEVICE_TOKEN_KEY = 'ipue_remote_device_id';

const MODULE_ORDER: ModuloRemoto[] = [
  'registro',
  'simpatizantes',
  'refam',
  'graficos',
  'ubicacion',
  'turnos',
  'ruleta',
  'usuario',
];

export const RemoteControlView: React.FC<RemoteControlViewProps> = ({
  onExit,
  initialRole,
}) => {
  const [config, setConfig] = useState<ConfigConexiones>(() => loadConfigConexiones());
  const [dispositivos, setDispositivos] = useState<DispositivoConectado[]>(() =>
    loadDispositivosConectados()
  );
  const [dataSnapshot, setDataSnapshot] = useState(() => loadAllData());
  const [pantallaActual, setPantallaActual] = useState<RegistroAsistencia | null>(() =>
    loadPantallaActual()
  );
  const [pantallaRuleta, setPantallaRuleta] = useState<PantallaRuletaState | null>(() =>
    loadPantallaRuleta()
  );

  const urlParams = useMemo(() => {
    const hashQuery = window.location.hash.split('?')[1] || window.location.search.slice(1);
    return new URLSearchParams(hashQuery);
  }, []);

  const [deviceId] = useState<string>(() => {
    const existing = localStorage.getItem(DEVICE_TOKEN_KEY);
    if (existing) return existing;
    const fresh = generateId('dev');
    localStorage.setItem(DEVICE_TOKEN_KEY, fresh);
    return fresh;
  });

  const currentDevice = useMemo(
    () => dispositivos.find((d) => d.id === deviceId) || null,
    [dispositivos, deviceId]
  );

  // Pairing inputs
  const [nombreDispositivo, setNombreDispositivo] = useState(() => {
    if (currentDevice?.nombre) return currentDevice.nombre;
    if (initialRole === 'pastor') return 'Pastor';
    if (initialRole === 'evangelismo') return 'Equipo Evangelismo';
    return 'Ujier móvil';
  });
  const [tipoDispositivo, setTipoDispositivo] = useState<'movil' | 'tablet' | 'pc'>(
    () => currentDevice?.tipo || 'movil'
  );
  const [pinInput, setPinInput] = useState(() => urlParams.get('clave') || '');
  const [pairError, setPairError] = useState<string | null>(null);
  const [paired, setPaired] = useState<boolean>(() => Boolean(currentDevice));

  const [activeTab, setActiveTab] = useState<ModuloRemoto>('registro');

  // Sync with host via BroadcastChannel & storage events
  useEffect(() => {
    const onStorage = () => {
      setConfig(loadConfigConexiones());
      setDispositivos(loadDispositivosConectados());
      setDataSnapshot(loadAllData());
      setPantallaActual(loadPantallaActual());
      setPantallaRuleta(loadPantallaRuleta());
    };
    window.addEventListener('storage', onStorage);

    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(PANTALLA_CHANNEL_NAME);
      ch.onmessage = (event: MessageEvent<PantallaSyncMessage>) => {
        if (event.data?.type === 'CONEXIONES_CONFIG') {
          setConfig(event.data.payload);
        } else if (event.data?.type === 'CONEXIONES_DISPOSITIVOS') {
          setDispositivos(event.data.payload);
        } else if (event.data?.type === 'PANTALLA_REGISTRO') {
          setPantallaActual(event.data.payload);
        } else if (event.data?.type === 'PANTALLA_RULETA') {
          setPantallaRuleta(event.data.payload);
        } else {
          setDataSnapshot(loadAllData());
        }
      };
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      ch?.close();
    };
  }, []);

  // Auto-select first permitted module tab whenever permissions change
  useEffect(() => {
    if (!currentDevice) return;
    if (!currentDevice.modulos[activeTab]) {
      const next = MODULE_ORDER.find((m) => currentDevice.modulos[m]);
      if (next) setActiveTab(next);
    }
  }, [currentDevice, activeTab]);

  const servidorActivo = config.servidorActivo !== false;

  const handleConnectDevice = (e: React.FormEvent) => {
    e.preventDefault();
    setPairError(null);
    const cleanName = nombreDispositivo.trim();
    if (!cleanName) {
      setPairError('Escribe un nombre para identificar este dispositivo.');
      return;
    }

    if (!servidorActivo) {
      setPairError('El servidor local está en pausa desde el panel Conexiones.');
      return;
    }

    if (config.pedirClave && pinInput.trim() !== config.clave) {
      setPairError('Clave incorrecta. Revisa los 4 dígitos en Conexiones.');
      return;
    }

    const basePermissions = normalizeModulosRemotos(
      config.permisosPorDefecto as Record<string, unknown> | undefined,
      DEFAULT_PERMISOS_MODULOS_REMOTOS
    );

    const latestList = loadDispositivosConectados();
    const existing = latestList.find((d) => d.id === deviceId);
    const updatedDevice: DispositivoConectado = existing
      ? {
          ...existing,
          nombre: cleanName,
          tipo: tipoDispositivo,
          conectado: true,
          ultimaActividad: new Date().toISOString(),
        }
      : {
          id: deviceId,
          nombre: cleanName,
          tipo: tipoDispositivo,
          estado: config.esperarPermiso ? 'pendiente' : 'permitido',
          conectado: true,
          modulos: basePermissions,
          ultimaActividad: new Date().toISOString(),
        };

    const nextList = existing
      ? latestList.map((d) => (d.id === deviceId ? updatedDevice : d))
      : [updatedDevice, ...latestList];

    saveDispositivosConectados(nextList);
    setDispositivos(nextList);

    const firstAllowed = MODULE_ORDER.find((m) => updatedDevice.modulos[m]);
    if (firstAllowed) {
      setActiveTab(firstAllowed);
    }
    setPaired(true);
  };

  // Data persistence handlers synced back to localStorage & host
  const refreshSnapshot = () => {
    setDataSnapshot(loadAllData());
  };

  const handleSaveRegistros = (next: RegistroAsistencia[]) => {
    safeWrite(STORAGE_KEYS.REGISTROS, next);
    broadcastPantallaSync({ type: 'REGISTROS_ACTUALIZADOS', payload: next });
    refreshSnapshot();
  };

  const handleSaveTiposCulto = (next: string[]) => {
    safeWrite(STORAGE_KEYS.TIPOS_CULTO, next);
    refreshSnapshot();
  };

  const handleSaveRotulosGrupos = (next: string[]) => {
    safeWrite(STORAGE_KEYS.ROTULOS_GRUPOS, next);
    refreshSnapshot();
  };

  const handleSaveAjustesPantalla = (next: AjustesPantalla) => {
    broadcastAjustesPantalla(next);
    refreshSnapshot();
  };

  const handleSendToPantalla = (reg: RegistroAsistencia | null) => {
    setPantallaActual(reg);
    if (reg !== null) {
      setPantallaRuleta(null);
    }
    sendToPantalla(reg);
  };

  const handleSaveSimpatizantes = (next: Simpatizante[]) => {
    safeWrite(STORAGE_KEYS.SIMPATIZANTES, next);
    broadcastPantallaSync({ type: 'SIMPATIZANTES_ACTUALIZADOS', payload: next });
    refreshSnapshot();
  };

  const handleSaveTarjetasPendientes = (next: TarjetaPendiente[]) => {
    safeWrite(STORAGE_KEYS.TARJETAS_PENDIENTES, next);
    broadcastPantallaSync({ type: 'TARJETAS_ACTUALIZADAS', payload: next });
    refreshSnapshot();
  };

  const handleSaveReglasComiteEdad = (next: ReglaComiteEdad[]) => {
    saveReglasComiteEdad(next);
    refreshSnapshot();
  };

  const handleSaveZonasVizcaya = (next: ZonaVizcaya[]) => {
    saveZonasVizcaya(next);
    refreshSnapshot();
  };

  const handleSaveRefamPuntos = (next: RefamPunto[]) => {
    saveRefamPuntos(next);
    refreshSnapshot();
  };

  const handleSaveRefamPersonas = (next: RefamPersona[]) => {
    saveRefamPersonas(next);
    refreshSnapshot();
  };

  const handleSaveRefamEquipo = (next: MiembroEvangelismo[]) => {
    saveRefamEquipo(next);
    refreshSnapshot();
  };

  const handleSaveMiembrosComite = (next: MiembroComite[]) => {
    safeWrite(STORAGE_KEYS.MIEMBROS_COMITE, next);
    refreshSnapshot();
  };

  const handleSaveTurnosComite = (next: TurnoComite[]) => {
    safeWrite(STORAGE_KEYS.TURNOS_COMITE, next);
    refreshSnapshot();
  };

  const handleSavePuestosComite = (next: string[]) => {
    safeWrite(STORAGE_KEYS.PUESTOS_COMITE, next);
    refreshSnapshot();
  };

  const handleSaveConfigRuleta = (next: ConfigRuleta) => {
    saveRuletaConfig(next);
    refreshSnapshot();
  };

  const handleSendRuletaToPantalla = (state: PantallaRuletaState | null) => {
    setPantallaRuleta(state);
    sendRuletaToPantalla(state);
  };

  const handleSavePerfil = (next: PerfilIglesia) => {
    savePerfilIglesia(next);
    refreshSnapshot();
  };

  const perfil = dataSnapshot.perfilIglesia;
  const iglesiaNombre = getNombreIglesiaCompleto(perfil);
  const activeServerUrl =
    config.usarDireccionEnQr === 'ip' ? config.direccionIp : config.direccionFija;

  // Pairing screen
  if (!paired || !currentDevice) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0d0f14] text-[#e6e8ec]">
        <div className="flex-1 px-4 py-8">
          <div className="mx-auto max-w-md rounded-2xl border border-[#242832] bg-[#14171e] p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[13.5px] font-semibold uppercase tracking-wider text-[#F2A65A]">
                  Comité de Ujieres · {iglesiaNombre}
                </p>
                <h1 className="mt-1 text-[24px] font-bold text-white">Conectar en red local</h1>
              </div>
              {onExit && (
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-xl border border-[#2d3340] bg-[#1a1e28] text-[#b0b7c4] hover:text-white"
                  aria-label="Volver"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
            </div>

            <form onSubmit={handleConnectDevice} className="mt-5 space-y-4">
              <div>
                <label className="block text-[15px] font-medium text-[#c4cad6]">
                  Nombre del dispositivo o persona
                </label>
                <input
                  type="text"
                  value={nombreDispositivo}
                  onChange={(e) => setNombreDispositivo(e.target.value)}
                  placeholder="Ej. Tablet puerta, Pastor, Ujier Carlos..."
                  className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#101319] px-4 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <span className="block text-[15px] font-medium text-[#c4cad6]">Equipo</span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(
                    [
                      ['movil', 'Móvil', <Smartphone key="m" className="h-4 w-4" />],
                      ['tablet', 'Tablet', <Tablet key="t" className="h-4 w-4" />],
                      ['pc', 'PC', <Monitor key="p" className="h-4 w-4" />],
                    ] as const
                  ).map(([key, label, icon]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTipoDispositivo(key)}
                      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border text-[15px] font-medium ${
                        tipoDispositivo === key
                          ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                          : 'border-[#2d3340] bg-[#101319] text-[#b4bac6]'
                      }`}
                    >
                      {icon}
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {config.pedirClave && (
                <div>
                  <label className="flex items-center gap-1.5 text-[15px] font-medium text-[#c4cad6]">
                    <Lock className="h-4 w-4 text-[#F2A65A]" />
                    Clave de acceso general (4 dígitos)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="••••"
                    className="mt-1.5 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#101319] px-4 text-center font-mono-tabular text-[22px] font-bold tracking-[0.3em] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>
              )}

              {pairError && <p className="text-[14.5px] font-medium text-red-400">{pairError}</p>}

              <button
                type="submit"
                className="min-h-[50px] w-full rounded-[12px] bg-[#F2A65A] px-6 text-[16.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b677]"
              >
                Solicitar ingreso
              </button>
            </form>

            <p className="mt-4 text-center font-mono-tabular text-[13.5px] text-[#9aa3b2]">
              Servidor: {activeServerUrl}
            </p>
          </div>
        </div>
        <LocalDataFooter />
      </div>
    );
  }

  if (currentDevice.estado === 'bloqueado') {
    return (
      <div className="flex min-h-screen flex-col bg-[#0d0f14] text-[#e6e8ec]">
        <div className="flex flex-1 items-center justify-center px-4 py-6">
          <div className="max-w-md rounded-2xl border border-red-500/30 bg-[#14171e] p-7 text-center">
            <h1 className="text-[22px] font-bold text-red-400">Acceso bloqueado</h1>
            <p className="mt-2 text-[16px] text-[#b4bac6]">
              Este dispositivo («{currentDevice.nombre}») ha sido bloqueado desde Conexiones.
            </p>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="mt-5 min-h-[44px] rounded-[10px] border border-[#2d3340] bg-[#1d212b] px-5 text-[15px] font-medium text-white"
              >
                Volver
              </button>
            )}
          </div>
        </div>
        <LocalDataFooter />
      </div>
    );
  }

  if (currentDevice.estado === 'pendiente') {
    return (
      <div className="flex min-h-screen flex-col bg-[#0d0f14] text-[#e6e8ec]">
        <div className="flex flex-1 items-center justify-center px-4 py-6">
          <div className="max-w-md rounded-2xl border border-[#242832] bg-[#14171e] p-7 text-center">
            <p className="text-[14px] font-semibold uppercase tracking-wider text-[#F2A65A]">
              {currentDevice.nombre}
            </p>
            <h1 className="mt-2 text-[22px] font-bold text-white">Esperando permiso</h1>
            <p className="mt-2 text-[16px] leading-relaxed text-[#b4bac6]">
              Desde el módulo Conexiones están seleccionando a qué módulos puedes ingresar. Cuando
              pulsen «Permitir», entrarás automáticamente.
            </p>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="mt-5 min-h-[44px] rounded-[10px] border border-[#2d3340] bg-[#1d212b] px-5 text-[15px] font-medium text-white"
              >
                Volver al panel principal
              </button>
            )}
          </div>
        </div>
        <LocalDataFooter />
      </div>
    );
  }

  const allTabs: { key: ModuloRemoto; label: string; icon: React.ReactNode }[] = [
    { key: 'registro', label: 'Registro por reunión', icon: <ClipboardCheck className="h-4 w-4" /> },
    { key: 'simpatizantes', label: 'Simpatizantes', icon: <Users className="h-4 w-4" /> },
    { key: 'refam', label: 'REFAM', icon: <Home className="h-4 w-4" /> },
    { key: 'graficos', label: 'Gráficos', icon: <BarChart3 className="h-4 w-4" /> },
    { key: 'ubicacion', label: 'Ubicación y zonas', icon: <MapPin className="h-4 w-4" /> },
    { key: 'turnos', label: 'Turnos del comité', icon: <CalendarDays className="h-4 w-4" /> },
    { key: 'ruleta', label: 'Ruleta', icon: <Dices className="h-4 w-4" /> },
    { key: 'usuario', label: 'Usuario', icon: <User className="h-4 w-4" /> },
  ];

  const allowedTabs = allTabs.filter((tab) => currentDevice.modulos[tab.key]);

  return (
    <div className="flex min-h-screen flex-col bg-[#0d0f14] text-[#e6e8ec]">
      <div className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#1c2029] pb-4">
          <div>
            <p className="text-[13.5px] font-semibold uppercase tracking-wider text-[#F2A65A]">
              {currentDevice.nombre} · {iglesiaNombre}
            </p>
            <h1 className="text-[22px] font-bold text-white">Acceso remoto autorizado</h1>
          </div>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[10px] border border-[#2d3340] bg-[#14171e] px-3.5 text-[15px] font-medium text-[#e6e8ec] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver
            </button>
          )}
        </div>

        {/* Permitted Modules Tabs */}
        {allowedTabs.length > 0 ? (
          <div className="mb-5 flex flex-wrap gap-2">
            {allowedTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border px-4 text-[14.5px] font-semibold transition-colors ${
                  activeTab === tab.key
                    ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                    : 'border-[#242832] bg-[#14171e] text-[#b4bac6] hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[#242832] bg-[#14171e] p-6 text-center text-[16px] text-[#b4bac6]">
            No tienes módulos habilitados todavía. Solicita acceso desde el módulo Conexiones.
          </div>
        )}

        {/* Active App Module */}
        {allowedTabs.length > 0 && (
          <div>
            {activeTab === 'registro' && currentDevice.modulos.registro && (
              <RegistroView
                registros={dataSnapshot.registros}
                tiposCulto={dataSnapshot.tiposCulto}
                rotulosGrupos={dataSnapshot.rotulosGrupos}
                ajustesPantalla={dataSnapshot.ajustesPantalla}
                pantallaActual={pantallaActual}
                perfilIglesia={perfil}
                onSaveRegistros={handleSaveRegistros}
                onSaveTiposCulto={handleSaveTiposCulto}
                onSaveRotulosGrupos={handleSaveRotulosGrupos}
                onSaveAjustesPantalla={handleSaveAjustesPantalla}
                onSendToPantalla={handleSendToPantalla}
                onOpenPantallaWindow={() => {
                  window.location.hash = '#pantalla';
                }}
              />
            )}

            {activeTab === 'simpatizantes' && currentDevice.modulos.simpatizantes && (
              <SimpatizantesView
                simpatizantes={dataSnapshot.simpatizantes}
                tarjetasPendientes={dataSnapshot.tarjetasPendientes}
                zonasVizcaya={dataSnapshot.zonasVizcaya}
                reglasComiteEdad={dataSnapshot.reglasComiteEdad}
                perfilIglesia={perfil}
                onSaveSimpatizantes={handleSaveSimpatizantes}
                onSaveTarjetasPendientes={handleSaveTarjetasPendientes}
                onSaveReglasComiteEdad={handleSaveReglasComiteEdad}
              />
            )}

            {activeTab === 'refam' && currentDevice.modulos.refam && (
              <RefamView
                puntos={dataSnapshot.refamPuntos}
                personas={dataSnapshot.refamPersonas}
                evangelismoMiembros={dataSnapshot.refamEquipo}
                zonasVizcaya={dataSnapshot.zonasVizcaya}
                perfilIglesia={perfil}
                onSavePuntos={handleSaveRefamPuntos}
                onSavePersonas={handleSaveRefamPersonas}
                onSaveEvangelismoMiembros={handleSaveRefamEquipo}
              />
            )}

            {activeTab === 'graficos' && currentDevice.modulos.graficos && (
              <GraficosView
                registros={dataSnapshot.registros}
                tiposCulto={dataSnapshot.tiposCulto}
                onGoRegistro={() => {
                  if (currentDevice.modulos.registro) {
                    setActiveTab('registro');
                  }
                }}
              />
            )}

            {activeTab === 'ubicacion' && currentDevice.modulos.ubicacion && (
              <UbicacionView
                simpatizantes={dataSnapshot.simpatizantes}
                zonasVizcaya={dataSnapshot.zonasVizcaya}
                perfilIglesia={perfil}
                onSaveSimpatizantes={handleSaveSimpatizantes}
                onSaveZonasVizcaya={handleSaveZonasVizcaya}
              />
            )}

            {activeTab === 'turnos' && currentDevice.modulos.turnos && (
              <TurnosView
                miembros={dataSnapshot.miembrosComite}
                turnos={dataSnapshot.turnosComite}
                tiposCulto={dataSnapshot.tiposCulto}
                puestosComite={dataSnapshot.puestosComite}
                perfilIglesia={perfil}
                onSaveMiembros={handleSaveMiembrosComite}
                onSaveTurnos={handleSaveTurnosComite}
                onSaveTiposCulto={handleSaveTiposCulto}
                onSavePuestosComite={handleSavePuestosComite}
              />
            )}

            {activeTab === 'ruleta' && currentDevice.modulos.ruleta && (
              <RuletaView
                config={dataSnapshot.ruleta}
                simpatizantes={dataSnapshot.simpatizantes}
                pantallaRuleta={pantallaRuleta}
                onSaveConfig={handleSaveConfigRuleta}
                onSendRuletaToPantalla={handleSendRuletaToPantalla}
              />
            )}

            {activeTab === 'usuario' && currentDevice.modulos.usuario && (
              <UsuarioView perfil={perfil} onSave={handleSavePerfil} />
            )}
          </div>
        )}
      </div>
      <LocalDataFooter />
    </div>
  );
};
