import { app, BrowserWindow, Menu, ipcMain } from 'electron';
import pkg from 'electron-updater';
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import QRCode from 'qrcode';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';

const { autoUpdater } = pkg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_TITLE = 'Asistencia, Visita y Turnos del Comité de Ujieres';
const SERVER_PORT = 8890;

app.setName(APP_TITLE);
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;

let mainWindow = null;
let updateDownloaded = false;
let isDownloadingUpdate = false;
let httpServer = null;
let io = null;
let serverInfo = {
  port: SERVER_PORT,
  ips: [],
  urls: [],
  qrDataUrl: null
};

// --- CONTROL DE ACCESO Y DISPOSITIVOS ---
function getAccessFilePath() {
  return path.join(app.getPath('userData'), 'mobile-access-control.json');
}

function generatePin() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function loadAccessState() {
  const defaultState = {
    requireApproval: true,
    requirePin: true,
    pin: generatePin(),
    devices: {} // { [deviceId]: { id, name, ip, status: 'pending'|'allowed'|'blocked', lastSeen } }
  };

  try {
    const filePath = getAccessFilePath();
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return {
        requireApproval: parsed.requireApproval ?? true,
        requirePin: parsed.requirePin ?? true,
        pin: parsed.pin || defaultState.pin,
        devices: parsed.devices || {}
      };
    }
  } catch (err) {
    console.error('Error leyendo mobile-access-control.json:', err);
  }
  return defaultState;
}

let accessState = loadAccessState();
const activeSocketsByDevice = new Map(); // deviceId -> Set<socketId>

function saveAccessState() {
  try {
    fs.writeFileSync(getAccessFilePath(), JSON.stringify(accessState, null, 2), 'utf8');
  } catch (err) {
    console.error('Error guardando mobile-access-control.json:', err);
  }
}

function getPublicAccessSnapshot() {
  const devicesList = Object.values(accessState.devices)
    .map((dev) => ({
      ...dev,
      connected: (activeSocketsByDevice.get(dev.id)?.size || 0) > 0
    }))
    .sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0));

  return {
    requireApproval: accessState.requireApproval,
    requirePin: accessState.requirePin,
    pin: accessState.pin,
    devices: devicesList
  };
}

function broadcastAccessState() {
  const snapshot = getPublicAccessSnapshot();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('access-control-updated', snapshot);
  }
  if (io) {
    io.to('host-room').emit('access-control-updated', snapshot);
  }
}

function notifyDeviceSockets(deviceId) {
  if (!io) return;
  const dev = accessState.devices[deviceId];
  const socketIds = activeSocketsByDevice.get(deviceId);
  if (!socketIds) return;

  for (const sid of socketIds) {
    const s = io.sockets.sockets.get(sid);
    if (!s) continue;

    if (!dev) {
      s.leave('approved-room');
      s.emit('auth-status', { status: 'removed' });
      continue;
    }

    if (dev.status === 'allowed') {
      s.join('approved-room');
      s.emit('auth-status', { status: 'allowed', device: dev });
    } else if (dev.status === 'blocked') {
      s.leave('approved-room');
      s.emit('auth-status', { status: 'blocked', device: dev });
    } else {
      s.leave('approved-room');
      s.emit('auth-status', { status: 'pending', device: dev });
    }
  }
}
// ----------------------------------------

function getLocalIPv4s() {
  const nets = os.networkInterfaces();
  const results = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        results.push({ iface: name, address: net.address });
      }
    }
  }
  return results;
}

async function startLocalServer() {
  if (httpServer) return serverInfo;

  const expressApp = express();
  expressApp.use(express.json({ limit: '10mb' }));

  const distDir = path.join(__dirname, 'dist');
  expressApp.use(express.static(distDir));

  const ips = getLocalIPv4s();
  const wifiIp = ips.find((item) => !item.address.startsWith('169.254.'))?.address;
  const primaryIp = wifiIp || ips[0]?.address || '127.0.0.1';
  const urls = [
    `http://localhost:${SERVER_PORT}`,
    ...ips.map((item) => `http://${item.address}:${SERVER_PORT}`)
  ];
  const mobileUrl = `http://${primaryIp}:${SERVER_PORT}/?qr=1`;
  const qrDataUrl = await QRCode.toDataURL(mobileUrl, { margin: 2, width: 260 });

  serverInfo = {
    port: SERVER_PORT,
    ips,
    urls,
    mobileUrl,
    qrDataUrl
  };

  expressApp.get('/api/info', (_req, res) => {
    res.json({
      ok: true,
      app: APP_TITLE,
      port: SERVER_PORT,
      mobileUrl,
      urls,
      ips
    });
  });

  expressApp.get('*', (_req, res) => {
    const indexPath = path.join(distDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).send('No se encontró dist/index.html. Ejecuta npm run build primero.');
    }
  });

  httpServer = http.createServer(expressApp);
  io = new Server(httpServer, {
    cors: { origin: '*' }
  });

  io.on('connection', (socket) => {
    const rawIp = socket.handshake.address || '';
    const clientIp = rawIp.replace('::ffff:', '');
    const isLocalHostClient = clientIp === '127.0.0.1' || clientIp === '::1';

    if (isLocalHostClient) {
      socket.join('host-room');
      socket.join('approved-room');
      socket.emit('auth-status', { status: 'allowed', isHost: true });
      socket.emit('access-control-updated', getPublicAccessSnapshot());
    }

    socket.on('register-device', ({ deviceId, name, pin, viaQr } = {}) => {
      if (isLocalHostClient) return;
      if (!deviceId) return;

      socket.data.deviceId = deviceId;
      if (!activeSocketsByDevice.has(deviceId)) {
        activeSocketsByDevice.set(deviceId, new Set());
      }
      activeSocketsByDevice.get(deviceId).add(socket.id);

      let dev = accessState.devices[deviceId];

      // Si ya existe y está bloqueado, rechazar de inmediato
      if (dev && dev.status === 'blocked') {
        dev.ip = clientIp;
        dev.lastSeen = Date.now();
        if (name && name.trim()) dev.name = name.trim();
        saveAccessState();
        broadcastAccessState();
        socket.emit('auth-status', { status: 'blocked', device: dev });
        return;
      }

      // Validar PIN si está activo, no entró por QR y aún no está aprobado
      const alreadyAllowed = dev && dev.status === 'allowed';
      if (accessState.requirePin && !viaQr && !alreadyAllowed) {
        if (String(pin || '').trim() !== String(accessState.pin)) {
          socket.emit('auth-status', { status: 'pin-required' });
          return;
        }
      }

      if (!dev) {
        dev = {
          id: deviceId,
          name: (name && name.trim()) || 'Teléfono sin nombre',
          ip: clientIp,
          status: accessState.requireApproval ? 'pending' : 'allowed',
          lastSeen: Date.now()
        };
        accessState.devices[deviceId] = dev;
      } else {
        dev.ip = clientIp;
        dev.lastSeen = Date.now();
        if (name && name.trim()) dev.name = name.trim();
        if (!accessState.requireApproval && dev.status === 'pending') {
          dev.status = 'allowed';
        }
      }

      saveAccessState();
      broadcastAccessState();

      if (dev.status === 'allowed') {
        socket.join('approved-room');
        socket.emit('auth-status', { status: 'allowed', device: dev });
      } else {
        socket.leave('approved-room');
        socket.emit('auth-status', { status: 'pending', device: dev });
      }
    });

    socket.on('update-device-name', ({ deviceId, name } = {}) => {
      const targetId = deviceId || socket.data.deviceId;
      if (!targetId || !accessState.devices[targetId]) return;
      accessState.devices[targetId].name = (name && name.trim()) || 'Teléfono sin nombre';
      accessState.devices[targetId].lastSeen = Date.now();
      saveAccessState();
      broadcastAccessState();
      notifyDeviceSockets(targetId);
    });

    // Solo los dispositivos aprobados (o el PC) pueden sincronizar datos
    socket.on('sync-update', (payload) => {
      if (!socket.rooms.has('approved-room')) return;
      socket.to('approved-room').emit('sync-update', payload);
    });

    socket.on('disconnect', () => {
      const deviceId = socket.data.deviceId;
      if (deviceId && activeSocketsByDevice.has(deviceId)) {
        const set = activeSocketsByDevice.get(deviceId);
        set.delete(socket.id);
        if (set.size === 0) activeSocketsByDevice.delete(deviceId);
        if (accessState.devices[deviceId]) {
          accessState.devices[deviceId].lastSeen = Date.now();
          saveAccessState();
        }
        broadcastAccessState();
      }
    });
  });

  await new Promise((resolve, reject) => {
    httpServer.listen(SERVER_PORT, '0.0.0.0', () => {
      console.log(`Servidor local activo en http://0.0.0.0:${SERVER_PORT}`);
      console.log(`Enlace móvil: ${mobileUrl}`);
      resolve();
    });
    httpServer.on('error', reject);
  });

  return serverInfo;
}

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update-status', payload);
  }
}

function createPreloadScript() {
  const preloadPath = path.join(os.tmpdir(), 'comite-ujieres-preload.cjs');
  const code = `
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronUpdater', {
  triggerInstall: () => ipcRenderer.invoke('trigger-update-install'),
  onStatus: (callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('update-status', listener);
    return () => ipcRenderer.removeListener('update-status', listener);
  }
});

contextBridge.exposeInMainWorld('localServer', {
  getInfo: () => ipcRenderer.invoke('get-local-server-info'),
  getAccessState: () => ipcRenderer.invoke('access:get-state'),
  setOptions: (opts) => ipcRenderer.invoke('access:set-options', opts),
  regeneratePin: () => ipcRenderer.invoke('access:regenerate-pin'),
  deviceAction: (payload) => ipcRenderer.invoke('access:device-action', payload),
  onAccessUpdated: (callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('access-control-updated', listener);
    return () => ipcRenderer.removeListener('access-control-updated', listener);
  }
});
`;
  fs.writeFileSync(preloadPath, code, 'utf8');
  return preloadPath;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: APP_TITLE,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      preload: createPreloadScript()
    }
  });

  mainWindow = win;
  win.setMenuBarVisibility(false);
  win.setTitle(APP_TITLE);

  win.once('ready-to-show', () => {
    win.show();
  });

  win.webContents.on('did-fail-load', (_event, code, desc) => {
    console.error('Error al cargar la vista:', code, desc);
    win.show();
  });

  win.loadURL(`http://localhost:${SERVER_PORT}`);
}

ipcMain.handle('get-local-server-info', async () => {
  return serverInfo;
});

ipcMain.handle('access:get-state', async () => {
  return getPublicAccessSnapshot();
});

ipcMain.handle('access:set-options', async (_event, { requireApproval, requirePin } = {}) => {
  if (typeof requireApproval === 'boolean') accessState.requireApproval = requireApproval;
  if (typeof requirePin === 'boolean') accessState.requirePin = requirePin;
  saveAccessState();
  broadcastAccessState();
  return getPublicAccessSnapshot();
});

ipcMain.handle('access:regenerate-pin', async () => {
  accessState.pin = generatePin();
  saveAccessState();
  broadcastAccessState();
  return getPublicAccessSnapshot();
});

ipcMain.handle('access:device-action', async (_event, { deviceId, action, name } = {}) => {
  const dev = accessState.devices[deviceId];
  if (!dev) return getPublicAccessSnapshot();

  if (action === 'allow') {
    dev.status = 'allowed';
  } else if (action === 'block') {
    dev.status = 'blocked';
  } else if (action === 'rename' && typeof name === 'string') {
    dev.name = name.trim() || 'Teléfono sin nombre';
  } else if (action === 'remove') {
    delete accessState.devices[deviceId];
  }

  saveAccessState();
  broadcastAccessState();
  notifyDeviceSockets(deviceId);
  return getPublicAccessSnapshot();
});

ipcMain.handle('trigger-update-install', async () => {
  if (!app.isPackaged) {
    return { ok: false, error: 'La actualización automática solo funciona en la app compilada.' };
  }

  if (updateDownloaded) {
    sendUpdateStatus({ state: 'downloaded' });
    setImmediate(() => {
      autoUpdater.quitAndInstall(false, true);
    });
    return { ok: true, installing: true };
  }

  if (isDownloadingUpdate) {
    sendUpdateStatus({ state: 'downloading' });
    return { ok: true, downloading: true };
  }

  try {
    sendUpdateStatus({ state: 'checking' });
    const result = await autoUpdater.checkForUpdates();
    if (!result?.updateInfo || result.updateInfo.version === app.getVersion()) {
      sendUpdateStatus({ state: 'up-to-date' });
      return { ok: true, upToDate: true };
    }

    isDownloadingUpdate = true;
    sendUpdateStatus({ state: 'downloading', percent: 0, version: result.updateInfo.version });
    await autoUpdater.downloadUpdate();
    return { ok: true, downloading: true };
  } catch (err) {
    isDownloadingUpdate = false;
    const message = err instanceof Error ? err.message : String(err);
    sendUpdateStatus({ state: 'error', message });
    return { ok: false, error: message };
  }
});

autoUpdater.on('checking-for-update', () => {
  sendUpdateStatus({ state: 'checking' });
});

autoUpdater.on('update-available', (info) => {
  updateDownloaded = false;
  sendUpdateStatus({
    state: isDownloadingUpdate ? 'downloading' : 'available',
    version: info?.version
  });
});

autoUpdater.on('update-not-available', () => {
  updateDownloaded = false;
  isDownloadingUpdate = false;
  sendUpdateStatus({ state: 'up-to-date' });
});

autoUpdater.on('download-progress', (progress) => {
  isDownloadingUpdate = true;
  sendUpdateStatus({
    state: 'downloading',
    percent: Math.round(progress?.percent ?? 0)
  });
});

autoUpdater.on('update-downloaded', (info) => {
  updateDownloaded = true;
  isDownloadingUpdate = false;
  sendUpdateStatus({ state: 'downloaded', percent: 100, version: info?.version });
  setImmediate(() => {
    autoUpdater.quitAndInstall(false, true);
  });
});

autoUpdater.on('error', (err) => {
  isDownloadingUpdate = false;
  const message = err instanceof Error ? err.message : String(err);
  console.error('Error en autoUpdater:', message);
  sendUpdateStatus({ state: 'error', message });
});

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  await startLocalServer();
  createWindow();

  if (app.isPackaged) {
    autoUpdater.checkForUpdates().catch((err) => {
      console.error('Error buscando actualización:', err);
    });
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});