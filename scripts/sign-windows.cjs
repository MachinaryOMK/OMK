/**
 * Custom Windows Authenticode code-signing hook invoked by electron-builder.
 *
 * Supports:
 *  1) PFX / P12 certificate via WIN_CSC_LINK or CSC_LINK (file path or base64)
 *     + WIN_CSC_KEY_PASSWORD or CSC_KEY_PASSWORD
 *  2) Windows Certificate Store SHA-1 thumbprint via WIN_SIGN_THUMBPRINT
 *
 * Cross-platform tooling:
 *  - On Windows: uses Windows SDK signtool.exe
 *  - On Linux/macOS: uses osslsigncode if installed
 *
 * Set STRICT_SIGNING=true in CI/release pipelines to fail when credentials are absent.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

function findWindowsSigntool() {
  try {
    const found = execFileSync('where', ['signtool.exe'], { encoding: 'utf8' })
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(Boolean);
    if (found && fs.existsSync(found)) return found;
  } catch {
    // Fall through to Windows Kits scan
  }

  const kitsBase = path.join(
    process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)',
    'Windows Kits',
    '10',
    'bin'
  );
  if (fs.existsSync(kitsBase)) {
    const versions = fs
      .readdirSync(kitsBase)
      .filter((v) => /^\d+\.\d+/.test(v))
      .sort()
      .reverse();
    for (const ver of versions) {
      for (const arch of ['x64', 'x86', 'arm64']) {
        const candidate = path.join(kitsBase, ver, arch, 'signtool.exe');
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return null;
}

function hasCommand(cmd) {
  try {
    execFileSync(process.platform === 'win32' ? 'where' : 'which', [cmd], {
      stdio: 'ignore',
    });
    return true;
  } catch {
    return false;
  }
}

function resolvePfxFile(rawLink) {
  if (!rawLink) return { path: null, cleanup: () => {} };
  const trimmed = rawLink.trim().replace(/^file:\/\//i, '');
  if (fs.existsSync(trimmed)) {
    return { path: path.resolve(trimmed), cleanup: () => {} };
  }

  // Decode base64-encoded PFX payload (optionally data:application/x-pkcs12;base64,...)
  const base64Payload = trimmed.includes(',') ? trimmed.split(',').pop() : trimmed;
  const tmpPfx = path.join(
    os.tmpdir(),
    `omk-cmms-sign-${process.pid}-${Date.now()}.pfx`
  );
  fs.writeFileSync(tmpPfx, Buffer.from(base64Payload, 'base64'));
  return {
    path: tmpPfx,
    cleanup: () => {
      if (fs.existsSync(tmpPfx)) {
        try {
          fs.unlinkSync(tmpPfx);
        } catch {
          // ignore cleanup failure
        }
      }
    },
  };
}

exports.default = async function signWindowsBinary(configuration) {
  const targetPath = configuration.path;
  if (!targetPath || !fs.existsSync(targetPath)) {
    throw new Error(`[sign-windows] Target executable does not exist: ${targetPath}`);
  }

  const cscLink = process.env.WIN_CSC_LINK || process.env.CSC_LINK || '';
  const cscPassword =
    process.env.WIN_CSC_KEY_PASSWORD || process.env.CSC_KEY_PASSWORD || '';
  const thumbprint = process.env.WIN_SIGN_THUMBPRINT || '';
  const timestampUrl =
    process.env.WIN_SIGN_TIMESTAMP_URL ||
    configuration.rfc3161TimeStampServer ||
    'http://timestamp.digicert.com';
  const strictSigning = process.env.STRICT_SIGNING === 'true';

  if (!cscLink && !thumbprint) {
    const msg =
      '[sign-windows] No signing certificate configured (set WIN_CSC_LINK/CSC_LINK + WIN_CSC_KEY_PASSWORD, or WIN_SIGN_THUMBPRINT).';
    if (strictSigning) {
      throw new Error(`${msg} Aborting because STRICT_SIGNING=true.`);
    }
    console.warn(`${msg} Skipping Authenticode signature for: ${path.basename(targetPath)}`);
    return;
  }

  const resolvedPfx = cscLink ? resolvePfxFile(cscLink) : { path: null, cleanup: () => {} };

  try {
    if (process.platform === 'win32') {
      const signtool = findWindowsSigntool();
      if (!signtool) {
        throw new Error(
          '[sign-windows] signtool.exe not found. Install Windows 10/11 SDK Signing Tools.'
        );
      }

      const args = ['sign', '/fd', 'SHA256', '/tr', timestampUrl, '/td', 'SHA256'];
      if (resolvedPfx.path) {
        args.push('/f', resolvedPfx.path);
        if (cscPassword) {
          args.push('/p', cscPassword);
        }
      } else if (thumbprint) {
        args.push('/sha1', thumbprint);
      }
      args.push('/d', 'OMK.CMMS', targetPath);

      console.log(`[sign-windows] Signing with signtool: ${path.basename(targetPath)}`);
      execFileSync(signtool, args, { stdio: 'inherit' });
      execFileSync(signtool, ['verify', '/pa', '/v', targetPath], { stdio: 'inherit' });
      return;
    }

    // Non-Windows host cross-signing via osslsigncode
    if (!hasCommand('osslsigncode')) {
      const msg =
        '[sign-windows] osslsigncode not installed on Linux/macOS host; cannot Authenticode-sign .exe cross-platform.';
      if (strictSigning) {
        throw new Error(msg);
      }
      console.warn(`${msg} Skipping signing for: ${path.basename(targetPath)}`);
      return;
    }

    if (!resolvedPfx.path) {
      throw new Error(
        '[sign-windows] WIN_CSC_LINK / CSC_LINK PFX file is required when signing with osslsigncode.'
      );
    }

    const signedTmp = `${targetPath}.signed.tmp`;
    const args = [
      'sign',
      '-pkcs12',
      resolvedPfx.path,
      '-n',
      'OMK.CMMS',
      '-h',
      'sha256',
      '-ts',
      timestampUrl,
      '-in',
      targetPath,
      '-out',
      signedTmp,
    ];
    if (cscPassword) {
      args.splice(3, 0, '-pass', cscPassword);
    }

    console.log(`[sign-windows] Signing with osslsigncode: ${path.basename(targetPath)}`);
    execFileSync('osslsigncode', args, { stdio: 'inherit' });
    fs.renameSync(signedTmp, targetPath);
    execFileSync('osslsigncode', ['verify', '-in', targetPath], { stdio: 'inherit' });
  } finally {
    resolvedPfx.cleanup();
  }
};
