import { ConfigConexiones } from '../types';

export interface ElectronLocalServerAPI {
  getStatus?: () => Promise<{
    running?: boolean;
    port?: number;
    localHostname?: string;
    ip?: string;
  }>;
  updateConfig?: (payload: {
    running: boolean;
    port: number;
    localHostname: string;
  }) => Promise<{ ip?: string; running?: boolean } | void>;
  detectNetworkIp?: () => Promise<string | null>;
  onNetworkIpChange?: (callback: (ip: string) => void) => (() => void) | void;
}

declare global {
  interface Window {
    electronLocalServer?: ElectronLocalServerAPI;
  }
}

export function isValidIpv4(value: string): boolean {
  const parts = value.trim().split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    const n = Number(part);
    return n >= 0 && n <= 255;
  });
}

export function isPrivateLanIpv4(value: string): boolean {
  if (!isValidIpv4(value)) return false;
  if (value.startsWith('127.') || value.startsWith('0.') || value.startsWith('169.254.')) {
    return false;
  }
  const parts = value.split('.').map(Number);
  if (parts[0] === 10) return true;
  if (parts[0] === 192 && parts[1] === 168) return true;
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  return true;
}

export function sanitizeLocalHostname(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .split(':')[0]
    .replace(/proyectorp\.local/gi, 'iglesia.local')
    .replace(/\s+/g, '');
  return cleaned || 'iglesia.local';
}

export function extractHostFromUrl(url: string, fallback: string): string {
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed.includes('://') ? trimmed : `http://${trimmed}`);
    return parsed.hostname || fallback;
  } catch {
    return trimmed
      .replace(/^https?:\/\//i, '')
      .split('/')[0]
      .split(':')[0] || fallback;
  }
}

export function buildServerUrls(
  nombreLocal: string,
  ipAddress: string,
  puerto: number
): { nombreLocal: string; direccionFija: string; direccionIp: string } {
  const cleanHost = sanitizeLocalHostname(nombreLocal);
  const cleanIp = extractHostFromUrl(ipAddress, '192.168.1.21');
  const safePort = Number.isInteger(puerto) && puerto >= 1 && puerto <= 65535 ? puerto : 8890;
  return {
    nombreLocal: cleanHost,
    direccionFija: `http://${cleanHost}:${safePort}/`,
    direccionIp: `http://${cleanIp}:${safePort}/`,
  };
}

export interface DetectedIpResult {
  ip: string | null;
  source: 'electron' | 'location' | 'webrtc' | 'none';
}

export async function detectLocalWifiIp(timeoutMs = 1400): Promise<DetectedIpResult> {
  // 1. Electron desktop .exe local server IPC bridge (authoritative OS network interface IP)
  if (typeof window !== 'undefined' && window.electronLocalServer) {
    try {
      if (window.electronLocalServer.detectNetworkIp) {
        const ipcIp = await window.electronLocalServer.detectNetworkIp();
        if (ipcIp && isPrivateLanIpv4(ipcIp)) {
          return { ip: ipcIp.trim(), source: 'electron' };
        }
      }
      if (window.electronLocalServer.getStatus) {
        const st = await window.electronLocalServer.getStatus();
        if (st?.ip && isPrivateLanIpv4(st.ip)) {
          return { ip: st.ip.trim(), source: 'electron' };
        }
      }
    } catch {
      // Fall through cleanly to browser detection
    }
  }

  // 2. If currently accessed directly via LAN IPv4 in browser/network
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host && isPrivateLanIpv4(host) && host !== '127.0.0.1') {
      return { ip: host, source: 'location' };
    }
  }

  // 3. Local LAN ICE discovery fallback (works in Electron Chromium or permissive browsers)
  if (typeof window !== 'undefined' && typeof RTCPeerConnection !== 'undefined') {
    try {
      const candidateIp = await new Promise<string | null>((resolve) => {
        let settled = false;
        const pc = new RTCPeerConnection({ iceServers: [] });
        const finish = (ip: string | null) => {
          if (settled) return;
          settled = true;
          try {
            pc.close();
          } catch {
            // ignore
          }
          resolve(ip);
        };

        const timer = window.setTimeout(() => finish(null), timeoutMs);

        pc.onicecandidate = (evt) => {
          const cand = evt.candidate?.candidate;
          if (!cand) return;
          const match = cand.match(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/);
          if (match && isPrivateLanIpv4(match[1])) {
            window.clearTimeout(timer);
            finish(match[1]);
          }
        };

        try {
          pc.createDataChannel('ipue-ip-probe');
          void pc
            .createOffer()
            .then((offer) => pc.setLocalDescription(offer))
            .catch(() => {
              window.clearTimeout(timer);
              finish(null);
            });
        } catch {
          window.clearTimeout(timer);
          finish(null);
        }
      });

      if (candidateIp) {
        return { ip: candidateIp, source: 'webrtc' };
      }
    } catch {
      // Browser privacy blocked WebRTC candidate IP
    }
  }

  return { ip: null, source: 'none' };
}

export async function syncConfigWithElectronServer(
  config: ConfigConexiones
): Promise<string | null> {
  if (typeof window === 'undefined' || !window.electronLocalServer?.updateConfig) {
    return null;
  }
  try {
    const res = await window.electronLocalServer.updateConfig({
      running: config.servidorActivo !== false,
      port: config.puerto,
      localHostname: sanitizeLocalHostname(config.nombreLocal || extractHostFromUrl(config.direccionFija, 'iglesia.local')),
    });
    if (res && typeof res.ip === 'string' && isPrivateLanIpv4(res.ip)) {
      return res.ip.trim();
    }
  } catch {
    // ignore when IPC is unavailable
  }
  return null;
}

export function subscribeNetworkServerUpdates(
  onIpDetected: (ip: string, source: DetectedIpResult['source']) => void
): () => void {
  const cleanups: (() => void)[] = [];

  const runProbe = () => {
    void detectLocalWifiIp().then((res) => {
      if (res.ip) {
        onIpDetected(res.ip, res.source);
      }
    });
  };

  runProbe();

  if (typeof window !== 'undefined') {
    if (window.electronLocalServer?.onNetworkIpChange) {
      try {
        const unsub = window.electronLocalServer.onNetworkIpChange((ip) => {
          if (ip && isPrivateLanIpv4(ip)) {
            onIpDetected(ip.trim(), 'electron');
          }
        });
        if (typeof unsub === 'function') cleanups.push(unsub);
      } catch {
        // ignore
      }
    }

    const onOnline = () => runProbe();
    window.addEventListener('online', onOnline);
    cleanups.push(() => window.removeEventListener('online', onOnline));

    const nav = navigator as Navigator & {
      connection?: EventTarget & { addEventListener?: (t: string, cb: () => void) => void; removeEventListener?: (t: string, cb: () => void) => void };
    };
    if (nav.connection?.addEventListener) {
      const onConnChange = () => runProbe();
      nav.connection.addEventListener('change', onConnChange);
      cleanups.push(() => nav.connection?.removeEventListener?.('change', onConnChange));
    }
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
