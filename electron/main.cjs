const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { createLocalSyncServer } = require('./local-sync.cjs');

// Ensure single instance on Windows so desktop shortcut / installer launches focus existing window
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

app.setAppUserModelId('com.omk.cmms');

let mainWindow = null;
let localSyncService = null;

function resolveAppIcon() {
  const candidates = [
    path.join(process.resourcesPath || '', 'icon.ico'),
    path.join(__dirname, '..', 'build', 'icon.ico'),
    path.join(__dirname, '..', 'dist', 'pwa-512x512.png'),
    path.join(__dirname, '..', 'public', 'pwa-512x512.png'),
  ];
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 360,
    minHeight: 500,
    title: 'OMK.CMMS',
    icon: resolveAppIcon(),
    backgroundColor: '#0b0f17',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  // Route external links (https://, mailto:, tel:) to Windows OS default handler safely
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:|mailto:|tel:)/i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  // Fallback diagnostic page if the bundled dist/index.html fails to load
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    if (errorCode === -3) return; // Ignore benign aborted navigations
    const safeDesc = String(errorDescription || 'Unknown load error').replace(/</g, '&lt;');
    const safeUrl = String(validatedURL || '').replace(/</g, '&lt;');
    const fallbackHtml = `<!doctype html>
<html lang="fa" dir="rtl">
<head><meta charset="utf-8"><title>OMK.CMMS - خطای راه‌اندازی</title></head>
<body style="margin:0;background:#0b0f17;color:#f1f5f9;font-family:Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;">
  <div style="max-width:460px;padding:28px;border-radius:16px;background:#121824;border:1px solid rgba(255,255,255,0.1);text-align:center;">
    <h2 style="margin-top:0;color:#f59e0b;">خطا در بارگذاری بسته اجرایی OMK.CMMS</h2>
    <p style="font-size:13px;color:#cbd5e1;line-height:1.7;">فایل‌های واسط کاربری بارگذاری نشدند (${safeDesc}).</p>
    <p style="font-size:11px;color:#64748b;direction:ltr;word-break:break-all;">${safeUrl}</p>
    <button onclick="location.reload()" style="margin-top:12px;padding:10px 20px;border:0;border-radius:10px;background:#f59e0b;color:#0b0f17;font-weight:bold;cursor:pointer;">تلاش مجدد</button>
  </div>
</body>
</html>`;
    mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(fallbackHtml)}`).catch(() => {});
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (!app.isPackaged && devServerUrl) {
    mainWindow.loadURL(devServerUrl);
  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    mainWindow.loadFile(indexPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

ipcMain.handle('omk:get-app-info', () => ({
  name: app.getName(),
  version: app.getVersion(),
  isPackaged: app.isPackaged,
  platform: process.platform,
  arch: process.arch,
}));

ipcMain.handle('omk:local-sync-start', async () => {
  if (!localSyncService) throw new Error('Local sync service is not ready');
  return localSyncService.start();
});

ipcMain.handle('omk:local-sync-publish', async (_event, snapshot) => {
  if (!localSyncService) throw new Error('Local sync service is not ready');
  if (typeof snapshot !== 'string') throw new Error('Invalid local sync snapshot');
  await localSyncService.publish(snapshot);
});

app.whenReady().then(() => {
  localSyncService = createLocalSyncServer({ app, getWindow: () => mainWindow });
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
