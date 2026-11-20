import { useEffect, useState, useCallback } from 'react';
import {
  getOfflineCacheDiagnostics,
  warmOfflineCache,
  OfflineCacheDiagnostics
} from '../utils/offlineStorage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const [isWarming, setIsWarming] = useState(false);
  const [diagnostics, setDiagnostics] = useState<OfflineCacheDiagnostics | null>(null);

  const refreshDiagnostics = useCallback(async () => {
    const info = await getOfflineCacheDiagnostics();
    setDiagnostics(info);
    if (info.swActive || info.cachedFilesCount > 0) {
      setOfflineReady(true);
    }
    return info;
  }, []);

  const warmCache = useCallback(async () => {
    setIsWarming(true);
    try {
      const info = await warmOfflineCache();
      setDiagnostics(info);
      setOfflineReady(info.swActive || info.cachedFilesCount > 0);
      return info;
    } finally {
      setIsWarming(false);
    }
  }, []);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      'electronAPI' in window;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const handleOfflineReady = () => {
      setOfflineReady(true);
      refreshDiagnostics();
    };

    const handleNeedRefresh = () => {
      setNeedRefresh(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('omk:sw-offline-ready', handleOfflineReady);
    window.addEventListener('omk:sw-registered', handleOfflineReady);
    window.addEventListener('omk:sw-need-refresh', handleNeedRefresh);

    refreshDiagnostics();

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('omk:sw-offline-ready', handleOfflineReady);
      window.removeEventListener('omk:sw-registered', handleOfflineReady);
      window.removeEventListener('omk:sw-need-refresh', handleNeedRefresh);
    };
  }, [refreshDiagnostics]);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    offlineReady,
    needRefresh,
    isWarming,
    diagnostics,
    refreshDiagnostics,
    warmCache,
    install,
  };
}
