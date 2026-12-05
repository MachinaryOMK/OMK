import { CapacitorHttp } from '@capacitor/core';

interface ServerNonceResponse {
  nonce: string;
}

interface EncryptedSyncResponse {
  iv: string;
  ciphertext: string;
}

const decodeBase64Url = (value: string): Uint8Array => {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
};

const encodeBase64Url = (bytes: Uint8Array): string => {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer => {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
};

const localUrl = (baseUrl: string, route: string): string => {
  const url = new URL(baseUrl.trim());
  if (
    url.protocol !== 'http:' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname !== '/' && url.pathname !== '')
  ) {
    throw new Error('نشانی باید به شکل http://IP:47821 و بدون مسیر اضافی باشد.');
  }
  return `${url.origin}${route}`;
};

const requestJson = async <T>(
  url: string,
  method: 'GET' | 'POST',
  data?: Record<string, string>
): Promise<T> => {
  const response = await CapacitorHttp.request({
    url,
    method,
    headers: data ? { 'Content-Type': 'application/json' } : undefined,
    data,
    connectTimeout: 10_000,
    readTimeout: 120_000,
  });
  if (response.status < 200 || response.status >= 300) {
    const message =
      typeof response.data?.error === 'string'
        ? response.data.error
        : `پاسخ میزبان محلی ناموفق بود (${response.status}).`;
    throw new Error(message);
  }
  return response.data as T;
};

export async function testLocalSyncHost(baseUrl: string): Promise<void> {
  const response = await requestJson<{ ok: boolean }>(
    localUrl(baseUrl, '/api/local-sync/health'),
    'GET'
  );
  if (!response.ok) throw new Error('میزبان محلی OMK.CMMS پاسخ معتبر نداد.');
}

export async function synchronizeWithLocalHost(
  baseUrl: string,
  pairingKey: string,
  snapshot: string
): Promise<string> {
  const keyBytes = decodeBase64Url(pairingKey.trim());
  if (keyBytes.length !== 32) throw new Error('کد جفت‌سازی معتبر نیست.');

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(keyBytes),
    'HKDF',
    false,
    ['deriveBits']
  );
  const derivedKeys = new Uint8Array(await crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new ArrayBuffer(0),
      info: new TextEncoder().encode('OMK-CMMS-local-sync-v1'),
    },
    keyMaterial,
    512
  ));
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(derivedKeys.slice(0, 32)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const aesKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(derivedKeys.slice(32, 64)),
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
  const hostUrl = localUrl(baseUrl, '/api/local-sync');
  const challenge = await requestJson<ServerNonceResponse>(
    `${hostUrl}/nonce`,
    'GET'
  );
  const proof = await crypto.subtle.sign(
    'HMAC',
    hmacKey,
    new TextEncoder().encode(challenge.nonce)
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    new TextEncoder().encode(snapshot)
  );
  const response = await requestJson<EncryptedSyncResponse>(
    `${hostUrl}/sync`,
    'POST',
    {
      nonce: challenge.nonce,
      proof: encodeBase64Url(new Uint8Array(proof)),
      iv: encodeBase64Url(iv),
      ciphertext: encodeBase64Url(new Uint8Array(encrypted)),
    }
  );
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(decodeBase64Url(response.iv)) },
    aesKey,
    toArrayBuffer(decodeBase64Url(response.ciphertext))
  );
  return new TextDecoder().decode(plaintext);
}
