const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const PORT = 47821;
const MAX_BODY_BYTES = 128 * 1024 * 1024;
const ARRAY_FIELDS = [
  'users',
  'assets',
  'workOrders',
  'preventiveTasks',
  'sitePMPlans',
  'spareParts',
  'incidents',
  'fuelRecords',
  'dailyLogs',
  'attendanceRecords',
  'leaveRequests',
  'fleetDocuments',
  'handovers',
];
const ENTITY_FIELDS = {
  user: 'users',
  asset: 'assets',
  workOrder: 'workOrders',
  preventiveTask: 'preventiveTasks',
  sitePMPlan: 'sitePMPlans',
  sparePart: 'spareParts',
  incident: 'incidents',
  fuelRecord: 'fuelRecords',
  dailyLog: 'dailyLogs',
  attendance: 'attendanceRecords',
  leaveRequest: 'leaveRequests',
  fleetDocument: 'fleetDocuments',
  handover: 'handovers',
};

function getLocalAddresses() {
  const interfaces = os.networkInterfaces();
  return Object.values(interfaces)
    .flatMap((entries) => entries || [])
    .filter((entry) => entry.family === 'IPv4' && !entry.internal)
    .map((entry) => entry.address);
}

function mergeRecords(current, incoming, sourceId) {
  const records = Array.isArray(current) ? [...current] : [];
  const byId = new Map(
    records
      .filter((record) => record && typeof record.id === 'string')
      .map((record) => [record.id, record])
  );
  const suffix = String(sourceId || 'android').replace(/[^a-zA-Z0-9_-]/g, '').slice(-8) || 'android';
  let conflicts = 0;

  for (const record of Array.isArray(incoming) ? incoming : []) {
    if (!record || typeof record.id !== 'string') continue;
    const existing = byId.get(record.id);
    if (!existing) {
      records.push(record);
      byId.set(record.id, record);
      continue;
    }
    if (JSON.stringify(existing) === JSON.stringify(record)) continue;

    const conflictId = `${record.id}--conflict-${suffix}`;
    if (!byId.has(conflictId)) {
      const conflict = {
        ...record,
        id: conflictId,
        syncConflictOf: record.id,
        syncConflictSource: sourceId,
      };
      records.push(conflict);
      byId.set(conflictId, conflict);
      conflicts += 1;
    }
  }
  return { records, conflicts };
}

function mergeSnapshots(current, incoming) {
  if (!current) return { snapshot: incoming, conflicts: 0 };
  const sourceId = incoming.deviceId || 'android';
  const snapshot = { ...current };
  let conflicts = 0;

  for (const field of ARRAY_FIELDS) {
    const result = mergeRecords(current[field], incoming[field], sourceId);
    snapshot[field] = result.records;
    conflicts += result.conflicts;
  }

  const attachmentResult = mergeRecords(current.attachments, incoming.attachments, sourceId);
  snapshot.attachments = attachmentResult.records;
  conflicts += attachmentResult.conflicts;

  snapshot.syncQueue = Array.from(
    new Map(
      [...(current.syncQueue || []), ...(incoming.syncQueue || [])]
        .filter((action) => action && typeof action.id === 'string')
        .map((action) => [action.id, action])
    ).values()
  );
  snapshot.tombstones = Array.from(
    new Map(
      [...(current.tombstones || []), ...(incoming.tombstones || [])]
        .filter((item) => item && typeof item.id === 'string' && typeof item.entity === 'string')
        .map((item) => [`${item.entity}:${item.id}`, item])
    ).values()
  );

  const deleted = new Set(snapshot.tombstones.map((item) => `${item.entity}:${item.id}`));
  for (const [entity, field] of Object.entries(ENTITY_FIELDS)) {
    snapshot[field] = (snapshot[field] || []).filter(
      (record) => !deleted.has(`${entity}:${record.id}`)
    );
  }

  for (const field of ['customWorkshops', 'customProjects', 'customJobTitles', 'knownDeviceIds']) {
    snapshot[field] = Array.from(new Set([
      ...(Array.isArray(current[field]) ? current[field] : []),
      ...(Array.isArray(incoming[field]) ? incoming[field] : []),
    ]));
  }

  snapshot.deviceId = current.deviceId || sourceId;
  snapshot.exportedAt = new Date().toISOString();
  snapshot.syncConflictCount = (current.syncConflictCount || 0) + conflicts;
  return { snapshot, conflicts };
}

function comparableSnapshot(value) {
  if (!value) return '';
  const { exportedAt: _exportedAt, ...content } = value;
  return JSON.stringify(content);
}

function createLocalSyncServer({ app, getWindow }) {
  let server = null;
  let pairingKey = null;
  let hmacKey = null;
  let encryptionKey = null;
  let snapshot = null;
  const nonces = new Map();
  const snapshotPath = path.join(app.getPath('userData'), 'local-sync-data.json');

  async function persistSnapshot() {
    if (!snapshot) return;
    await fs.promises.writeFile(snapshotPath, JSON.stringify(snapshot), 'utf8');
  }

  function publishToRenderer() {
    const window = getWindow();
    if (!snapshot || !window || window.isDestroyed()) return;
    window.webContents.send('omk:local-sync-snapshot', JSON.stringify(snapshot));
  }

  function sendJson(response, status, value) {
    response.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(JSON.stringify(value));
  }

  function readJsonBody(request) {
    return new Promise((resolve, reject) => {
      let size = 0;
      const chunks = [];
      request.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          reject(new Error('Request body exceeds the allowed size'));
          request.destroy();
          return;
        }
        chunks.push(chunk);
      });
      request.on('end', () => {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        } catch {
          reject(new Error('Invalid JSON request'));
        }
      });
      request.on('error', reject);
    });
  }

  function decryptPayload(body) {
    const nonce = nonces.get(body.nonce);
    nonces.delete(body.nonce);
    if (!nonce || nonce.expiresAt < Date.now()) throw new Error('Expired or unknown sync challenge');

    const proof = Buffer.from(String(body.proof || ''), 'base64url');
    const expected = crypto.createHmac('sha256', hmacKey).update(body.nonce).digest();
    if (proof.length !== expected.length || !crypto.timingSafeEqual(proof, expected)) {
      throw new Error('Invalid pairing proof');
    }

    const iv = Buffer.from(String(body.iv || ''), 'base64url');
    const encrypted = Buffer.from(String(body.ciphertext || ''), 'base64url');
    if (iv.length !== 12 || encrypted.length < 17) throw new Error('Invalid encrypted payload');
    const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey, iv);
    decipher.setAuthTag(encrypted.subarray(encrypted.length - 16));
    const plaintext = Buffer.concat([
      decipher.update(encrypted.subarray(0, encrypted.length - 16)),
      decipher.final(),
    ]);
    return JSON.parse(plaintext.toString('utf8'));
  }

  function encryptPayload(value) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv);
    const ciphertext = Buffer.concat([
      cipher.update(JSON.stringify(value), 'utf8'),
      cipher.final(),
      cipher.getAuthTag(),
    ]);
    return {
      iv: iv.toString('base64url'),
      ciphertext: ciphertext.toString('base64url'),
    };
  }

  async function handleRequest(request, response) {
    const url = new URL(request.url, 'http://localhost');
    if (request.method === 'GET' && url.pathname === '/api/local-sync/health') {
      return sendJson(response, 200, { ok: true, version: 1 });
    }
    if (request.method === 'GET' && url.pathname === '/api/local-sync/nonce') {
      const nonce = crypto.randomBytes(32).toString('base64url');
      nonces.set(nonce, { expiresAt: Date.now() + 60_000 });
      for (const [value, entry] of nonces) {
        if (entry.expiresAt < Date.now()) nonces.delete(value);
      }
      return sendJson(response, 200, { nonce });
    }
    if (request.method !== 'POST' || url.pathname !== '/api/local-sync/sync') {
      return sendJson(response, 404, { error: 'Not found' });
    }

    try {
      const body = await readJsonBody(request);
      const incoming = decryptPayload(body);
      if (
        !incoming ||
        incoming.version !== '3.0' ||
        !Array.isArray(incoming.assets) ||
        !Array.isArray(incoming.users)
      ) {
        throw new Error('Unsupported or invalid local database snapshot');
      }
      const result = mergeSnapshots(snapshot, incoming);
      snapshot = result.snapshot;
      await persistSnapshot();
      publishToRenderer();
      sendJson(response, 200, encryptPayload(snapshot));
    } catch (error) {
      sendJson(response, 400, {
        error: error instanceof Error ? error.message : 'Local sync failed',
      });
    }
  }

  async function start() {
    if (server?.listening) {
      return {
        running: true,
        port: PORT,
        addresses: getLocalAddresses(),
        pairingKey: pairingKey.toString('base64url'),
      };
    }

    if (!snapshot) {
      try {
        snapshot = JSON.parse(await fs.promises.readFile(snapshotPath, 'utf8'));
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    pairingKey = crypto.randomBytes(32);
    const derivedKeys = Buffer.from(
      crypto.hkdfSync(
        'sha256',
        pairingKey,
        Buffer.alloc(0),
        Buffer.from('OMK-CMMS-local-sync-v1'),
        64
      )
    );
    hmacKey = derivedKeys.subarray(0, 32);
    encryptionKey = derivedKeys.subarray(32, 64);
    server = http.createServer((request, response) => {
      handleRequest(request, response).catch((error) => {
        sendJson(response, 500, {
          error: error instanceof Error ? error.message : 'Local sync server failed',
        });
      });
    });

    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(PORT, '0.0.0.0', () => {
        server.removeListener('error', reject);
        resolve();
      });
    });
    publishToRenderer();
    return {
      running: true,
      port: PORT,
      addresses: getLocalAddresses(),
      pairingKey: pairingKey.toString('base64url'),
    };
  }

  async function publish(snapshotJson) {
    const incoming = JSON.parse(snapshotJson);
    const previous = comparableSnapshot(snapshot);
    const merged = mergeSnapshots(snapshot, incoming);
    snapshot = merged.snapshot;
    await persistSnapshot();
    if (comparableSnapshot(snapshot) !== previous) publishToRenderer();
  }

  async function stop() {
    if (!server) return;
    const activeServer = server;
    server = null;
    pairingKey = null;
    hmacKey = null;
    encryptionKey = null;
    await new Promise((resolve, reject) => {
      activeServer.close((error) => error ? reject(error) : resolve());
    });
  }

  return { start, publish, stop };
}

module.exports = { createLocalSyncServer };
