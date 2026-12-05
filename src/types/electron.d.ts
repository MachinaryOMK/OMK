interface LocalSyncServerInfo {
  running: boolean;
  port: number;
  addresses: string[];
  pairingKey: string;
}

interface Window {
  electronAPI?: {
    isElectron: boolean;
    platform: string;
    getAppInfo: () => Promise<{
      name: string;
      version: string;
      isPackaged: boolean;
      platform: string;
      arch: string;
    }>;
    startLocalSyncServer: () => Promise<LocalSyncServerInfo>;
    updateLocalSyncSnapshot: (snapshot: string) => Promise<void>;
    onLocalSyncSnapshot: (callback: (snapshot: string) => void) => () => void;
  };
}
