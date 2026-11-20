const IDB_NAME = 'omk_cmms_offline_db';
const IDB_VERSION = 1;
const STORE_NAME = 'snapshots';

export interface OfflineCacheDiagnostics {
  swSupported: boolean;
  swRegistered: boolean;
  swActive: boolean;
  cacheNames: string[];
  cachedFilesCount: number;
  storageUsedMB: number | null;
  storageQuotaMB: number | null;
  isPersisted: boolean;
}

function openOfflineDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveSnapshotToIndexedDB(key: string, payload: unknown): Promise<void> {
  try {
    const db = await openOfflineDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(
        {
          updatedAt: new Date().toISOString(),
          payload
        },
        key
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Non-blocking fallback when IndexedDB is restricted
  }
}

export async function loadSnapshotFromIndexedDB<T>(key: string): Promise<T | null> {
  try {
    const db = await openOfflineDB();
    const record = await new Promise<{ updatedAt: string; payload: T } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as { updatedAt: string; payload: T } | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record?.payload ?? null;
  } catch {
    return null;
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported environments
  }
  return false;
}

export async function getOfflineCacheDiagnostics(): Promise<OfflineCacheDiagnostics> {
  const swSupported =
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof window !== 'undefined' &&
    window.location.protocol !== 'file:';

  let swRegistered = false;
  let swActive = false;

  if (swSupported) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      swRegistered = Boolean(reg);
      swActive = Boolean(reg?.active || navigator.serviceWorker.controller);
    } catch {
      // Ignore
    }
  }

  let cacheNames: string[] = [];
  let cachedFilesCount = 0;

  if (typeof caches !== 'undefined') {
    try {
      cacheNames = await caches.keys();
      for (const name of cacheNames) {
        const cache = await caches.open(name);
        const keys = await cache.keys();
        cachedFilesCount += keys.length;
      }
    } catch {
      // Ignore
    }
  }

  let storageUsedMB: number | null = null;
  let storageQuotaMB: number | null = null;
  let isPersisted = false;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      if (navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        if (typeof est.usage === 'number') {
          storageUsedMB = Number((est.usage / (1024 * 1024)).toFixed(2));
        }
        if (typeof est.quota === 'number') {
          storageQuotaMB = Number((est.quota / (1024 * 1024)).toFixed(0));
        }
      }
      if (navigator.storage.persisted) {
        isPersisted = await navigator.storage.persisted();
      }
    } catch {
      // Ignore
    }
  }

  return {
    swSupported,
    swRegistered,
    swActive,
    cacheNames,
    cachedFilesCount,
    storageUsedMB,
    storageQuotaMB,
    isPersisted
  };
}

export async function warmOfflineCache(): Promise<OfflineCacheDiagnostics> {
  await requestPersistentStorage();

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update().catch(() => {});
      }
    } catch {
      // Ignore
    }
  }

  if (typeof caches !== 'undefined' && typeof window !== 'undefined' && window.location.protocol !== 'file:') {
    try {
      const cache = await caches.open('omk-cmms-shell-v1');
      const criticalUrls = [
        '/',
        '/index.html',
        '/pwa-192x192.png',
        '/pwa-512x512.png',
        '/apple-touch-icon.png',
        '/favicon.ico'
      ];
      await Promise.all(
        criticalUrls.map(async (url) => {
          try {
            const res = await fetch(url, { cache: 'reload' });
            if (res.ok) {
              await cache.put(url, res);
            }
          } catch {
            // Keep existing cache entry if offline
          }
        })
      );
    } catch {
      // Ignore
    }
  }

  return getOfflineCacheDiagnostics();
}
