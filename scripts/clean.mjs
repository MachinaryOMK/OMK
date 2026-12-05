import { rmSync } from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');

for (const target of ['dist', 'release', 'server.js']) {
  rmSync(path.join(rootDir, target), { recursive: true, force: true });
}
