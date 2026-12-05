const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  getAppInfo: () => ipcRenderer.invoke('omk:get-app-info'),
  startLocalSyncServer: () => ipcRenderer.invoke('omk:local-sync-start'),
  updateLocalSyncSnapshot: (snapshot) =>
    ipcRenderer.invoke('omk:local-sync-publish', snapshot),
  onLocalSyncSnapshot: (callback) => {
    const listener = (_event, snapshot) => callback(snapshot);
    ipcRenderer.on('omk:local-sync-snapshot', listener);
    return () => ipcRenderer.removeListener('omk:local-sync-snapshot', listener);
  },
});
