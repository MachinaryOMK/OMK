import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const dirOnly = args.includes('--dir');
const forceNsis = args.includes('--force-nsis');
const strictSigning = args.includes('--strict-sign') || process.env.STRICT_SIGNING === 'true';

function hasCommand(cmd) {
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], {
    stdio: 'ignore',
  });
  return probe.status === 0;
}

function runStep(label, command, cmdArgs, extraEnv = {}) {
  console.log(`\n[build-electron-win] ${label}...`);
  const result = spawnSync(command, cmdArgs, {
    cwd: rootDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      ...extraEnv,
    },
  });
  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}

// 1. Build Vite bundle in electron mode (base: './', no service worker injection)
runStep(
  'Building Vite assets for Electron (base=./)',
  'npx',
  ['vite', 'build', '--mode', 'electron'],
  { ELECTRON_BUILD: 'true' }
);

// 2. Verify dist/index.html uses relative ./ asset URLs so Electron file:// never blanks out
const distIndexPath = path.join(rootDir, 'dist', 'index.html');
if (!fs.existsSync(distIndexPath)) {
  console.error('[build-electron-win] ERROR: dist/index.html was not produced.');
  process.exit(1);
}

const distHtml = fs.readFileSync(distIndexPath, 'utf8');
if (/(src|href)="\/assets\//i.test(distHtml)) {
  console.error(
    '[build-electron-win] ERROR: dist/index.html contains root-relative /assets/ paths which break Electron file:// loading!'
  );
  process.exit(1);
}
if (/manifest\.webmanifest/i.test(distHtml)) {
  console.error(
    '[build-electron-win] ERROR: dist/index.html unexpectedly references PWA manifest in Electron mode.'
  );
  process.exit(1);
}
console.log('[build-electron-win] Verified dist/index.html uses relative ./assets/ paths.');

// 3. Report signing status
const hasSigningCreds = Boolean(
  process.env.WIN_CSC_LINK || process.env.CSC_LINK || process.env.WIN_SIGN_THUMBPRINT
);
if (strictSigning && !hasSigningCreds) {
  console.error(
    '[build-electron-win] ERROR: --strict-sign / STRICT_SIGNING=true set, but WIN_CSC_LINK / WIN_SIGN_THUMBPRINT is missing.'
  );
  process.exit(1);
}
console.log(
  hasSigningCreds
    ? '[build-electron-win] Signing credentials detected — Authenticode SHA-256 signing active.'
    : '[build-electron-win] No signing certificate env set — building unsigned package (set WIN_CSC_LINK & WIN_CSC_KEY_PASSWORD for release signing).'
);

// 4. Determine Windows packaging targets based on host capabilities
const canCompileNsis = process.platform === 'win32' || hasCommand('wine');
const builderArgs = [
  'electron-builder',
  '--win',
  '--x64',
  '--config',
  'electron-builder.yml',
  '--publish',
  'never',
];

if (dirOnly) {
  builderArgs.push('--dir');
} else if (!canCompileNsis && !forceNsis) {
  console.warn(
    '[build-electron-win] Wine is not installed on this Linux host; falling back from NSIS/Portable to native zip + win-unpacked (--dir). Run on Windows or install Wine for NSIS .exe installers.'
  );
  builderArgs.splice(2, 0, 'zip');
}

runStep(
  dirOnly
    ? 'Packaging unpacked Windows Electron directory'
    : canCompileNsis || forceNsis
      ? 'Packaging signed Windows NSIS & Portable executables'
      : 'Packaging signed Windows Electron zip + win-unpacked bundle',
  'npx',
  builderArgs,
  {
    STRICT_SIGNING: strictSigning ? 'true' : 'false',
  }
);

// 5. Inspect output artifacts
const releaseDir = path.join(rootDir, 'release');
if (fs.existsSync(releaseDir)) {
  const entries = fs.readdirSync(releaseDir);
  console.log('\n[build-electron-win] Release artifacts:', entries.join(', '));
}
