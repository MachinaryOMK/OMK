const IDB_NAME = 'omk_cmms_offline_db';
const IDB_VERSION = 2;
const STORE_NAME = 'snapshots';
const ATTACHMENT_STORE_NAME = 'attachments';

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

export interface AttachmentArchiveItem {
  id: string;
  type: string;
  data: string;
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
      if (!db.objectStoreNames.contains(ATTACHMENT_STORE_NAME)) {
        db.createObjectStore(ATTACHMENT_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveAttachmentToIndexedDB(id: string, file: Blob): Promise<void> {
  const db = await openOfflineDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ATTACHMENT_STORE_NAME, 'readwrite');
      tx.objectStore(ATTACHMENT_STORE_NAME).put(file, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to save attachment'));
      tx.onabort = () => reject(tx.error || new Error('Attachment save was aborted'));
    });
  } finally {
    db.close();
  }
}

export async function loadAttachmentFromIndexedDB(id: string): Promise<Blob | null> {
  const db = await openOfflineDB();
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(ATTACHMENT_STORE_NAME, 'readonly');
      const request = tx.objectStore(ATTACHMENT_STORE_NAME).get(id);
      request.onsuccess = () => resolve((request.result as Blob | undefined) ?? null);
      request.onerror = () => reject(request.error || new Error('Failed to load attachment'));
    });
  } finally {
    db.close();
  }
}

export async function deleteAttachmentFromIndexedDB(id: string): Promise<void> {
  const db = await openOfflineDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ATTACHMENT_STORE_NAME, 'readwrite');
      tx.objectStore(ATTACHMENT_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to delete attachment'));
      tx.onabort = () => reject(tx.error || new Error('Attachment deletion was aborted'));
    });
  } finally {
    db.close();
  }
}

export async function exportAttachmentsFromIndexedDB(): Promise<AttachmentArchiveItem[]> {
  const db = await openOfflineDB();
  try {
    const records = await new Promise<Array<{ id: IDBValidKey; file: Blob }>>((resolve, reject) => {
      const tx = db.transaction(ATTACHMENT_STORE_NAME, 'readonly');
      const store = tx.objectStore(ATTACHMENT_STORE_NAME);
      const keysRequest = store.getAllKeys();
      const valuesRequest = store.getAll();
      tx.onerror = () => reject(tx.error || new Error('Failed to read saved attachments'));
      tx.onabort = () => reject(tx.error || new Error('Attachment export was aborted'));
      tx.oncomplete = () => {
        const keys = keysRequest.result;
        const values = valuesRequest.result as Blob[];
        resolve(keys.flatMap((id, index) =>
          typeof id === 'string' && values[index] instanceof Blob
            ? [{ id, file: values[index] }]
            : []
        ));
      };
    });

    return await Promise.all(records.map(async ({ id, file }) => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      return { id: String(id), type: file.type || 'application/octet-stream', data: btoa(binary) };
    }));
  } finally {
    db.close();
  }
}

export async function importAttachmentsToIndexedDB(
  attachments: AttachmentArchiveItem[]
): Promise<void> {
  for (const attachment of attachments) {
    if (
      typeof attachment?.id !== 'string' ||
      typeof attachment.type !== 'string' ||
      typeof attachment.data !== 'string'
    ) {
      throw new Error('Invalid attachment archive entry');
    }
    const binary = atob(attachment.data);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    await saveAttachmentToIndexedDB(
      attachment.id,
      new Blob([bytes], { type: attachment.type })
    );
  }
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
