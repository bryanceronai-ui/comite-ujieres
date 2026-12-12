import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  ClipboardCopy,
  Lock,
  Monitor,
  Pencil,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Users,
} from 'lucide-react';
import { ConfigConexiones, DispositivoConectado, ModuloRemoto } from '../types';
import {
  DEFAULT_CONFIG_CONEXIONES,
  DEFAULT_PERMISOS_MODULOS_REMOTOS,
  normalizeModulosRemotos,
} from '../utils/storage';
import {
  buildServerUrls,
  detectLocalWifiIp,
  extractHostFromUrl,
  sanitizeLocalHostname,
  subscribeNetworkServerUpdates,
  syncConfigWithElectronServer,
} from '../utils/localServerBridge';
import { getConexionesDict } from '../utils/conexionesI18n';
import { useI18n } from '../utils/i18n';
import { useHoverTip } from '../utils/useHoverTip';

interface ConexionesViewProps {
  config: ConfigConexiones;
  dispositivos: DispositivoConectado[];
  onSaveConfig: (next: ConfigConexiones) => void;
  onSaveDispositivos: (next: DispositivoConectado[]) => void;
}

const APP_MODULE_KEYS: ModuloRemoto[] = [
  'registro',
  'simpatizantes',
  'refam',
  'graficos',
  'ubicacion',
  'turnos',
  'ruleta',
  'usuario',
];

function generateRandomPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function buildAllModulesState(value: boolean): Record<ModuloRemoto, boolean> {
  return {
    registro: value,
    simpatizantes: value,
    refam: value,
    graficos: value,
    ubicacion: value,
    turnos: value,
    ruleta: value,
    usuario: value,
  };
}

export const ConexionesView: React.FC<ConexionesViewProps> = ({
  config,
  dispositivos,
  onSaveConfig,
  onSaveDispositivos,
}) => {
  const { lang, t } = useI18n();
  const tip = useHoverTip();
  const cDict = useMemo(() => getConexionesDict(lang), [lang]);

  const appModulesList = useMemo<{ key: ModuloRemoto; label: string }[]>(
    () => [
      { key: 'registro', label: cDict.modRegistro },
      { key: 'simpatizantes', label: cDict.modSimpatizantes },
      { key: 'refam', label: cDict.modRefam },
      { key: 'graficos', label: cDict.modGraficos },
      { key: 'ubicacion', label: cDict.modUbicacion },
      { key: 'turnos', label: cDict.modTurnos },
      { key: 'ruleta', label: cDict.modRuleta },
      { key: 'usuario', label: cDict.modUsuario },
    ],
    [cDict]
  );

  const defaultPerms = useMemo(
    () =>
      normalizeModulosRemotos(
        config.permisosPorDefecto as Record<string, unknown> | undefined,
        DEFAULT_PERMISOS_MODULOS_REMOTOS
      ),
    [config.permisosPorDefecto]
  );

  const servidorActivo = config.servidorActivo !== false;
  const currentHost = sanitizeLocalHostname(
    config.nombreLocal || extractHostFromUrl(config.direccionFija, 'iglesia.local')
  );
  const currentIp = extractHostFromUrl(config.direccionIp, '192.168.1.21');

  const [copied, setCopied] = useState(false);
  const [refreshingIp, setRefreshingIp] = useState(false);
  const [ipStatusMsg, setIpStatusMsg] = useState<string | null>(null);

  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [draftDeviceName, setDraftDeviceName] = useState('');

  // Auto-listen for Electron/Wi-Fi IP updates while Connections view is open
  useEffect(() => {
    const unsub = subscribeNetworkServerUpdates((detectedIp) => {
      if (!detectedIp || detectedIp === currentIp) return;
      const rebuilt = buildServerUrls(currentHost, detectedIp, config.puerto);
      onSaveConfig({
        ...config,
        nombreLocal: rebuilt.nombreLocal,
        direccionFija: rebuilt.direccionFija,
        direccionIp: rebuilt.direccionIp,
        ultimaIpActualizacion: new Date().toISOString(),
      });
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentHost, currentIp, config.puerto]);

  const activeAddress =
    config.usarDireccionEnQr === 'ip' ? config.direccionIp : config.direccionFija;

  const qrValue = useMemo(() => {
    const base = activeAddress.trim() || DEFAULT_CONFIG_CONEXIONES.direccionIp;
    if (!config.pedirClave) return base;
    const separator = base.includes('?') ? '&' : '?';
    return `${base}${separator}clave=${encodeURIComponent(config.clave)}`;
  }, [activeAddress, config.pedirClave, config.clave]);

  const spacedPin = config.clave.split('').join(' ');
  const onlineCount = dispositivos.filter((d) => d.conectado && d.estado === 'permitido').length;
  const pendingCount = dispositivos.filter((d) => d.estado === 'pendiente').length;

  const sortedDispositivos = useMemo(() => {
    return [...dispositivos].sort((a, b) => {
      if (a.estado === 'pendiente' && b.estado !== 'pendiente') return -1;
      if (a.estado !== 'pendiente' && b.estado === 'pendiente') return 1;
      return 0;
    });
  }, [dispositivos]);

  const handleRefreshIp = async () => {
    setRefreshingIp(true);
    setIpStatusMsg(null);
    const res = await detectLocalWifiIp(1500);
    setRefreshingIp(false);
    if (res.ip) {
      const rebuilt = buildServerUrls(currentHost, res.ip, config.puerto);
      const nextConfig: ConfigConexiones = {
        ...config,
        nombreLocal: rebuilt.nombreLocal,
        direccionFija: rebuilt.direccionFija,
        direccionIp: rebuilt.direccionIp,
        ultimaIpActualizacion: new Date().toISOString(),
      };
      onSaveConfig(nextConfig);
      void syncConfigWithElectronServer(nextConfig);
      setIpStatusMsg(`${cDict.serverIpUpdatedNotice}: ${res.ip}`);
    } else {
      setIpStatusMsg(cDict.serverIpManualHint);
    }
    window.setTimeout(() => setIpStatusMsg(null), 5000);
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(activeAddress);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const el = document.createElement('textarea');
      el.value = activeAddress;
      el.setAttribute('readonly', 'true');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleToggleDefaultModule = (mod: ModuloRemoto) => {
    onSaveConfig({
      ...config,
      permisosPorDefecto: {
        ...defaultPerms,
        [mod]: !defaultPerms[mod],
      },
    });
  };

  const handleToggleAllDefaultModules = () => {
    const allEnabled = APP_MODULE_KEYS.every((k) => Boolean(defaultPerms[k]));
    onSaveConfig({
      ...config,
      permisosPorDefecto: buildAllModulesState(!allEnabled),
    });
  };

  const handleToggleDeviceStatus = (id: string, estado: DispositivoConectado['estado']) => {
    onSaveDispositivos(dispositivos.map((d) => (d.id === id ? { ...d, estado } : d)));
  };

  const handleToggleDeviceModule = (id: string, mod: ModuloRemoto) => {
    onSaveDispositivos(
      dispositivos.map((d) =>
        d.id === id
          ? {
              ...d,
              modulos: {
                ...d.modulos,
                [mod]: !d.modulos[mod],
              },
            }
          : d
      )
    );
  };

  const handleToggleAllDeviceModules = (id: string) => {
    onSaveDispositivos(
      dispositivos.map((d) => {
        if (d.id !== id) return d;
        const allEnabled = APP_MODULE_KEYS.every((k) => Boolean(d.modulos[k]));
        return {
          ...d,
          modulos: buildAllModulesState(!allEnabled),
        };
      })
    );
  };

  const handleSaveDeviceName = (id: string) => {
    const clean = draftDeviceName.trim();
    if (clean) {
      onSaveDispositivos(dispositivos.map((d) => (d.id === id ? { ...d, nombre: clean } : d)));
    }
    setEditingDeviceId(null);
  };

  const handleRemoveDevice = (id: string) => {
    onSaveDispositivos(dispositivos.filter((d) => d.id !== id));
  };

  const renderDeviceIcon = (tipo: DispositivoConectado['tipo']) => {
    if (tipo === 'tablet') return <Tablet className="h-4 w-4 shrink-0 text-[#9aa3b2]" />;
    if (tipo === 'pc') return <Monitor className="h-4 w-4 shrink-0 text-[#9aa3b2]" />;
    return <Smartphone className="h-4 w-4 shrink-0 text-[#9aa3b2]" />;
  };

  const getDeviceTypeLabel = (tipo: DispositivoConectado['tipo']) => {
    if (tipo === 'tablet') return cDict.typeTablet;
    if (tipo === 'pc') return cDict.typePc;
    return cDict.typeMovil;
  };

  const getDeviceStatusLabel = (estado: DispositivoConectado['estado']) => {
    if (estado === 'permitido') return cDict.statusAllowed;
    if (estado === 'bloqueado') return cDict.statusBlocked;
    return cDict.statusPending;
  };

  const getPermsSummaryLabel = (modulos: Record<ModuloRemoto, boolean>) => {
    const enabledCount = APP_MODULE_KEYS.filter((k) => Boolean(modulos[k])).length;
    if (enabledCount === APP_MODULE_KEYS.length) return cDict.permsAllLabel;
    if (enabledCount === 0) return cDict.permsNoneLabel;
    return `${cDict.permsCountPrefix}: ${enabledCount}/${APP_MODULE_KEYS.length}`;
  };

  const defaultAllEnabled = APP_MODULE_KEYS.every((k) => Boolean(defaultPerms[k]));

  return (
    <div className="w-full px-4 py-6 sm:px-[24px]">
      {/* Clean Page Header */}
      <div className="mb-5 border-b border-[#1c2029] pb-4">
        <h2 className="text-[26px] font-bold tracking-tight text-white">{t('viewConexiones')}</h2>
        <p className="mt-0.5 text-[15.5px] text-[#9aa3b2]">{t('conexionesSubtitle')}</p>
      </div>

      {/* Two-Column Layout: Larger & Wider Left QR/Server Block + App-Based Permissions Right Block */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[520px_1fr] xl:grid-cols-[600px_1fr] 2xl:grid-cols-[660px_1fr]">
        {/* Left Card: QR, Local Addresses & PIN (Enlarged width & height) */}
        <section className="flex h-full min-h-[600px] flex-col justify-between rounded-xl border border-[#242832] bg-[#14171e] p-6 sm:p-8">
          <div>
            <div className="flex items-start gap-3.5 border-b border-[#212530] pb-5">
              <div className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px] border border-[#F2A65A]/30 bg-[#211c14] text-[#F2A65A]">
                <Smartphone className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-[21px] font-bold text-white">{t('conexionesMobileCardTitle')}</h3>
                <p className="mt-0.5 text-[15px] text-[#9aa3b2]">{t('conexionesMobileCardSub')}</p>
              </div>
            </div>

            {/* QR + Addresses side-by-side */}
            <div className="mt-7 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
              <div className="shrink-0 rounded-[12px] bg-white p-3.5 shadow-sm">
                <QRCodeSVG
                  value={qrValue}
                  size={208}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>

              <div className="w-full min-w-0 flex-1 space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold uppercase tracking-wider text-[#9aa3b2]">
                      {cDict.serverLocalNameLabel}
                    </span>
                    {config.usarDireccionEnQr === 'fija' && (
                      <span className="text-[12.5px] font-semibold text-emerald-400">
                        {t('conexionesActiveBadge')}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSaveConfig({ ...config, usarDireccionEnQr: 'fija' })}
                    title={tip('Dirección fija: usar este nombre local para el código QR y enlace compartido', 'Fixed address: use this local hostname for the QR code and shared link')}
                    className={`mt-1.5 w-full rounded-[10px] border px-3.5 py-2.5 text-left font-mono-tabular text-[14.5px] transition-colors ${
                      config.usarDireccionEnQr === 'fija'
                        ? 'border-[#F2A65A]/70 bg-[#1a1814] text-[#F2A65A]'
                        : 'border-[#262b36] bg-[#101319] text-[#b4bac6] hover:border-[#3a4252] hover:text-white'
                    }`}
                  >
                    <span className="block break-all">{config.direccionFija}</span>
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold uppercase tracking-wider text-[#9aa3b2]">
                      {cDict.serverWifiIpLabel}
                    </span>
                    {config.usarDireccionEnQr === 'ip' && (
                      <span className="text-[12.5px] font-semibold text-emerald-400">
                        {t('conexionesActiveBadge')}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSaveConfig({ ...config, usarDireccionEnQr: 'ip' })}
                    title={tip('IP Wi-Fi: usar la dirección IP numérica en el código QR', 'Wi-Fi IP: use the numeric IP address in the QR code')}
                    className={`mt-1.5 w-full rounded-[10px] border px-3.5 py-2.5 text-left font-mono-tabular text-[14.5px] transition-colors ${
                      config.usarDireccionEnQr === 'ip'
                        ? 'border-[#F2A65A]/70 bg-[#1a1814] text-[#F2A65A]'
                        : 'border-[#262b36] bg-[#101319] text-[#b4bac6] hover:border-[#3a4252] hover:text-white'
                    }`}
                  >
                    <span className="block break-all">{config.direccionIp}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[14.5px]">
                  <span
                    className={`font-mono-tabular font-medium ${
                      servidorActivo ? 'text-emerald-400' : 'text-[#9aa3b2]'
                    }`}
                  >
                    {servidorActivo
                      ? `${t('conexionesServerActivePort')} ${config.puerto}`
                      : `${cDict.serverStatusPaused} · ${config.puerto}`}
                  </span>

                  <button
                    type="button"
                    onClick={() => void handleRefreshIp()}
                    disabled={refreshingIp}
                    title={tip('Actualizar IP: volver a detectar la dirección Wi-Fi actual de este equipo', 'Refresh IP: re-detect this computer’s current Wi-Fi address')}
                    className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#7dd3fc] hover:text-white disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshingIp ? 'animate-spin' : ''}`} />
                    <span>{cDict.serverRefreshIpBtn}</span>
                  </button>
                </div>

                {ipStatusMsg && (
                  <p className="text-[13.5px] font-medium text-[#7dd3fc]">{ipStatusMsg}</p>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyAddress()}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#F2A65A] px-4 text-[16px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b677]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 shrink-0" />
                      <span>{cDict.serverCopiedBtn}</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="h-4 w-4 shrink-0" />
                      <span>{cDict.serverCopyBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Access PIN */}
          <div className="mt-8 border-t border-[#212530] pt-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={config.pedirClave}
                aria-label={cDict.requirePinLabel}
                title={tip('Pedir clave: exigir el PIN de 4 dígitos cuando otro equipo intente entrar', 'Require PIN: ask for the 4-digit PIN when another device connects')}
                onClick={() => onSaveConfig({ ...config, pedirClave: !config.pedirClave })}
                className={`relative inline-flex h-[28px] w-[50px] shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                  config.pedirClave
                    ? 'border-[#F2A65A] bg-[#F2A65A]'
                    : 'border-[#333947] bg-[#242832]'
                }`}
              >
                <span
                  className={`inline-block h-[20px] w-[20px] rounded-full bg-[#111318] shadow-sm transition-transform ${
                    config.pedirClave ? 'translate-x-[25px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
              <span className="inline-flex items-center gap-2 text-[16.5px] font-medium text-white">
                <Lock className="h-4 w-4 text-[#F2A65A]" />
                <span>{cDict.requirePinLabel}</span>
              </span>
            </div>

            {config.pedirClave && (
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <span className="font-mono-tabular text-[32px] font-bold tracking-[0.2em] text-[#F2A65A]">
                  {spacedPin}
                </span>
                <button
                  type="button"
                  onClick={() => onSaveConfig({ ...config, clave: generateRandomPin() })}
                  className="min-h-[42px] rounded-[9px] border border-[#2d3340] bg-[#1d212b] px-4 text-[14.5px] font-medium text-white transition-colors hover:border-[#F2A65A]/60"
                >
                  {cDict.changePinBtn}
                </button>
              </div>
            )}

            <p className="mt-3 text-[14.5px] leading-relaxed text-[#9aa3b2]">{cDict.pinHint}</p>
          </div>
        </section>

        {/* Right Card: Connected Devices & App-Based Permissions */}
        <section className="flex h-full min-h-[600px] min-w-0 flex-col rounded-xl border border-[#242832] bg-[#14171e] p-6 sm:p-8">
          <div className="flex items-start gap-3.5 border-b border-[#212530] pb-5">
            <div className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px] border border-[#38BDF8]/30 bg-[#121e28] text-[#38BDF8]">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-[21px] font-bold text-white">{cDict.devicesCardTitle}</h3>
              <p className="mt-0.5 text-[15px] text-[#9aa3b2]">{cDict.devicesCardSubtitle}</p>
            </div>
          </div>

          <p className="mt-4 text-[15px] leading-relaxed text-[#c4cad6]">
            {t('conexionesDevicesIntro')}
          </p>

          {/* Access Switch */}
          <div className="mt-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={config.esperarPermiso}
                aria-label={cDict.waitApprovalToggle}
                title={tip('Esperar permiso: retener los dispositivos nuevos hasta que los apruebes aquí', 'Wait for approval: hold new devices until you approve them here')}
                onClick={() =>
                  onSaveConfig({ ...config, esperarPermiso: !config.esperarPermiso })
                }
                className={`relative inline-flex h-[26px] w-[46px] shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                  config.esperarPermiso
                    ? 'border-[#F2A65A] bg-[#F2A65A]'
                    : 'border-[#333947] bg-[#242832]'
                }`}
              >
                <span
                  className={`inline-block h-[18px] w-[18px] rounded-full bg-[#111318] shadow-sm transition-transform ${
                    config.esperarPermiso ? 'translate-x-[23px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
              <span className="text-[15.5px] font-semibold text-white">
                {cDict.waitApprovalToggle}
              </span>
            </div>
            <p className="mt-1.5 text-[14px] text-[#9aa3b2]">{cDict.waitApprovalHint}</p>
          </div>

          {/* Default Permissions Applied Whenever Someone Connects */}
          <div className="mt-5 rounded-[10px] border border-[#242832] bg-[#101319] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-white">{cDict.defaultPermsTitle}</p>
                <p className="mt-0.5 text-[13.5px] leading-snug text-[#9aa3b2]">{cDict.defaultPermsHint}</p>
              </div>
              <button
                type="button"
                onClick={handleToggleAllDefaultModules}
                className={`min-h-[34px] shrink-0 self-start rounded-[8px] border px-3 text-[13.5px] font-medium transition-colors ${
                  defaultAllEnabled
                    ? 'border-[#F2A65A]/60 bg-[#F2A65A]/15 text-[#F2A65A]'
                    : 'border-[#2d3340] bg-[#14171e] text-[#e6e8ec] hover:border-[#F2A65A]/50'
                }`}
              >
                {getPermsSummaryLabel(defaultPerms)}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#1e222d] pt-3 sm:grid-cols-3 xl:grid-cols-4">
              {appModulesList.map(({ key, label }) => {
                const enabled = Boolean(defaultPerms[key]);
                return (
                  <label
                    key={key}
                    className="inline-flex cursor-pointer items-center gap-2 text-[13.5px] text-[#e6e8ec] select-none"
                  >
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => handleToggleDefaultModule(key)}
                      className="h-4 w-4 shrink-0 rounded border-[#3a4252] bg-[#14171e] accent-[#F2A65A]"
                    />
                    <span className="leading-snug">{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Summary Line */}
          <div className="mt-5 flex flex-wrap items-center gap-2 font-mono-tabular text-[14px] text-[#9aa3b2]">
            <span>
              {onlineCount}{' '}
              {lang === 'es'
                ? onlineCount === 1
                  ? 'conectado ahora'
                  : 'conectados ahora'
                : cDict.devicesOnlineCount}
            </span>
            <span className="text-[#525a69]">·</span>
            <span>
              {dispositivos.length} {lang === 'es' ? 'en la lista' : 'in list'}
            </span>
            {pendingCount > 0 && (
              <>
                <span className="text-[#525a69]">·</span>
                <span className="font-semibold text-[#F2A65A]">
                  {pendingCount} {cDict.devicesPendingCount}
                </span>
              </>
            )}
          </div>

          {/* Device List */}
          <div className="mt-3 flex-1">
            {sortedDispositivos.length === 0 ? (
              <p className="rounded-[10px] border border-[#222632] bg-[#101319] px-4 py-4 text-[14.5px] text-[#9aa3b2]">
                {cDict.noDevicesDesc}
              </p>
            ) : (
              <div className="space-y-3">
                {sortedDispositivos.map((dev) => {
                  const isEditingThis = editingDeviceId === dev.id;
                  const allEnabled = APP_MODULE_KEYS.every((k) => Boolean(dev.modulos[k]));
                  return (
                    <div
                      key={dev.id}
                      className={`rounded-[10px] border bg-[#101319] p-4 ${
                        dev.estado === 'pendiente' ? 'border-[#F2A65A]/55' : 'border-[#242832]'
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                dev.estado === 'bloqueado'
                                  ? 'bg-red-500'
                                  : dev.estado === 'pendiente'
                                    ? 'bg-[#F2A65A]'
                                    : dev.conectado
                                      ? 'bg-emerald-400'
                                      : 'bg-[#6b7280]'
                              }`}
                            />
                            {renderDeviceIcon(dev.tipo)}

                            {isEditingThis ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={draftDeviceName}
                                  onChange={(e) => setDraftDeviceName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveDeviceName(dev.id);
                                    if (e.key === 'Escape') setEditingDeviceId(null);
                                  }}
                                  className="min-h-[34px] rounded-[8px] border border-[#2d3340] bg-[#14171e] px-2.5 text-[14.5px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveDeviceName(dev.id)}
                                  className="min-h-[34px] rounded-[8px] bg-[#F2A65A] px-3 text-[13.5px] font-semibold text-[#111318]"
                                >
                                  OK
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDeviceId(dev.id);
                                  setDraftDeviceName(dev.nombre);
                                }}
                                title={tip('Renombrar dispositivo: cambiar el nombre para identificarlo fácilmente', 'Rename device: change its name to identify it easily')}
                                className="inline-flex min-w-0 items-center gap-1.5 text-left text-[16.5px] font-semibold text-white hover:text-[#F2A65A]"
                              >
                                <span className="truncate">{dev.nombre}</span>
                                <Pencil className="h-3.5 w-3.5 shrink-0 text-[#848d9e]" />
                              </button>
                            )}
                          </div>

                          <p className="mt-0.5 pl-5 text-[13.5px] text-[#9aa3b2]">
                            <span>{getDeviceTypeLabel(dev.tipo)}</span>
                            <span className="mx-1.5 text-[#525a69]">·</span>
                            <span
                              className={
                                dev.estado === 'permitido'
                                  ? 'text-emerald-300'
                                  : dev.estado === 'bloqueado'
                                    ? 'text-red-400'
                                    : 'text-[#F2A65A]'
                              }
                            >
                              {getDeviceStatusLabel(dev.estado)}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleAllDeviceModules(dev.id)}
                            className={`min-h-[36px] rounded-[8px] border px-3 text-[13.5px] font-medium transition-colors ${
                              allEnabled
                                ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#7dd3fc]'
                                : 'border-[#2d3340] bg-[#14171e] text-[#e6e8ec] hover:border-[#F2A65A]/50'
                            }`}
                          >
                            {getPermsSummaryLabel(dev.modulos)}
                          </button>

                          {dev.estado !== 'permitido' && (
                            <button
                              type="button"
                              onClick={() => handleToggleDeviceStatus(dev.id, 'permitido')}
                              title={tip('Permitir: autorizar el acceso de este dispositivo a sus módulos marcados', 'Allow: authorize this device to access its checked modules')}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-emerald-500/50 bg-emerald-500/15 px-3 text-[13.5px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              <span>{cDict.allowBtn}</span>
                            </button>
                          )}
                          {dev.estado !== 'bloqueado' && (
                            <button
                              type="button"
                              onClick={() => handleToggleDeviceStatus(dev.id, 'bloqueado')}
                              title={tip('Bloquear: impedir el acceso de este dispositivo sin borrarlo de la lista', 'Block: deny access for this device without removing it')}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-red-500/40 bg-red-500/10 px-3 text-[13.5px] font-semibold text-red-300 hover:bg-red-500/20"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" />
                              <span>{cDict.blockBtn}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveDevice(dev.id)}
                            aria-label={cDict.removeBtn}
                            title={tip('Quitar dispositivo: eliminar este equipo de la lista de conectados', 'Remove device: delete this device from the list')}
                            className="inline-flex min-h-[36px] items-center justify-center rounded-[8px] border border-[#2d3340] bg-[#14171e] px-2.5 text-[13.5px] text-[#b0b7c4] hover:border-red-500/40 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* App-based Module Permissions Checkboxes */}
                      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#1e222d] pt-3 sm:grid-cols-3 xl:grid-cols-4">
                        {appModulesList.map(({ key, label }) => {
                          const enabled = Boolean(dev.modulos[key]);
                          return (
                            <label
                              key={key}
                              className="inline-flex cursor-pointer items-center gap-2 text-[13.5px] text-[#e6e8ec] select-none"
                            >
                              <input
                                type="checkbox"
                                checked={enabled}
                                onChange={() => handleToggleDeviceModule(dev.id, key)}
                                className="h-4 w-4 shrink-0 rounded border-[#3a4252] bg-[#14171e] accent-[#F2A65A]"
                              />
                              <span className="leading-snug">{label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <p className="mt-5 text-[14px] leading-relaxed text-[#9aa3b2]">
            {cDict.securityFootnote}
          </p>
        </section>
      </div>
    </div>
  );
};
