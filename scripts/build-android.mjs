import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const androidDir = path.resolve(import.meta.dirname, '..', 'android');
const gradleCommand = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';

const result = spawnSync(gradleCommand, ['assembleDebug'], {
  cwd: androidDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (result.status !== 0) {
  process.exit(result.status || 1);
}

const apkPath = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
if (!fs.existsSync(apkPath)) {
  console.error(`[build-android] Expected APK was not created: ${apkPath}`);
  process.exit(1);
}

console.log(`[build-android] APK ready: ${apkPath}`);
