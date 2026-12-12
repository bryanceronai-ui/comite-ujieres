import { io, Socket } from 'socket.io-client';

export type DeviceAuthStatus =
  | 'connecting'
  | 'pin-required'
  | 'pending'
  | 'allowed'
  | 'blocked'
  | 'removed';

export interface RemoteDeviceRecord {
  id: string;
  name: string;
  ip: string;
  status: 'pending' | 'allowed' | 'blocked';
  lastSeen: number;
  connected?: boolean;
}

export interface AccessControlSnapshot {
  requireApproval: boolean;
  requirePin: boolean;
  pin: string;
  devices: RemoteDeviceRecord[];
}

const DEVICE_ID_KEY = 'comite_ujieres_device_id_v1';
const DEVICE_NAME_KEY = 'comite_ujieres_device_name_v1';

export function getOrCreateDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return `dev_${Math.random().toString(36).slice(2, 11)}`;
  }
}

export function getSavedDeviceName(): string {
  try {
    return localStorage.getItem(DEVICE_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveDeviceName(name: string): void {
  try {
    localStorage.setItem(DEVICE_NAME_KEY, name);
  } catch {
    // ignore storage errors
  }
}

export function createAccessSocket(): Socket {
  return io(window.location.origin, {
    transports: ['websocket', 'polling'],
    reconnection: true,
  });
}




























