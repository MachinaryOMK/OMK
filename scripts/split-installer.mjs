import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const releaseDir = path.resolve(import.meta.dirname, '..', 'release');
const installerName = 'OMK-CMMS-Setup-1.0.0-x64.exe';
const installerPath = path.join(releaseDir, installerName);
const partPrefix = `${installerName}.part`;
const maxPartBytes = 50_000_000;
const buffer = Buffer.alloc(1024 * 1024);

if (!fs.existsSync(installerPath)) {
  throw new Error(`Windows installer not found: ${installerPath}`);
}

for (const name of fs.readdirSync(releaseDir)) {
  if (/^OMK-CMMS-Setup-1\.0\.0-x64\.exe\.part\d{2}$/.test(name)) {
    fs.unlinkSync(path.join(releaseDir, name));
  }
}

const input = fs.openSync(installerPath, 'r');
const partNames = [];
const hash = createHash('sha256');
let output;
let partBytes = 0;
let partNumber = 0;
let totalBytes = 0;

try {
  while (true) {
    const bytesRead = fs.readSync(input, buffer, 0, buffer.length, null);
    if (bytesRead === 0) break;
    hash.update(buffer.subarray(0, bytesRead));
    totalBytes += bytesRead;

    let offset = 0;
    while (offset < bytesRead) {
      if (!output || partBytes === maxPartBytes) {
        if (output) fs.closeSync(output);
        partNumber += 1;
        partBytes = 0;
        const partName = `${partPrefix}${String(partNumber).padStart(2, '0')}`;
        partNames.push(partName);
        output = fs.openSync(path.join(releaseDir, partName), 'w');
      }

      const length = Math.min(bytesRead - offset, maxPartBytes - partBytes);
      fs.writeSync(output, buffer, offset, length);
      offset += length;
      partBytes += length;
    }
  }
} finally {
  fs.closeSync(input);
  if (output) fs.closeSync(output);
}

const installerHash = hash.digest('hex').toUpperCase();
const reassemblyScript = `$ErrorActionPreference = 'Stop'

$partPattern = '${installerName}.part*'
$parts = Get-ChildItem -LiteralPath $PSScriptRoot -Filter $partPattern |
  Where-Object { $_.Name -match '\\.part\\d{2}$' } |
  Sort-Object Name
if ($parts.Count -ne ${partNames.length}) {
  throw 'Expected all ${partNames.length} installer parts in this folder.'
}

$outputPath = Join-Path $PSScriptRoot '${installerName.replace('.exe', '-reassembled.exe')}'
if (Test-Path -LiteralPath $outputPath) {
  throw "Output already exists: $outputPath"
}

$temporaryPath = "$outputPath.tmp"
$buffer = New-Object byte[] (1024 * 1024)
$output = [System.IO.File]::Create($temporaryPath)
try {
  foreach ($part in $parts) {
    $input = [System.IO.File]::OpenRead($part.FullName)
    try {
      while (($read = $input.Read($buffer, 0, $buffer.Length)) -gt 0) {
        $output.Write($buffer, 0, $read)
      }
    } finally {
      $input.Dispose()
    }
  }
} finally {
  $output.Dispose()
}

$hash = (Get-FileHash -LiteralPath $temporaryPath -Algorithm SHA256).Hash
if ($hash -ne '${installerHash}') {
  Remove-Item -LiteralPath $temporaryPath
  throw 'Installer integrity check failed; the parts may be damaged.'
}

Move-Item -LiteralPath $temporaryPath -Destination $outputPath
Write-Output "Installer reconstructed and verified: $outputPath"
`;

fs.writeFileSync(path.join(releaseDir, 'assemble-installer.ps1'), reassemblyScript, 'utf8');

const reassembledPath = path.join(
  releaseDir,
  installerName.replace('.exe', '-reassembled.exe')
);
const temporaryPath = `${reassembledPath}.tmp`;
const reassembledHash = createHash('sha256');
const assembledOutput = fs.openSync(temporaryPath, 'w');
try {
  for (const partName of partNames) {
    const partPath = path.join(releaseDir, partName);
    const part = fs.openSync(partPath, 'r');
    try {
      while (true) {
        const bytesRead = fs.readSync(part, buffer, 0, buffer.length, null);
        if (bytesRead === 0) break;
        reassembledHash.update(buffer.subarray(0, bytesRead));
        let written = 0;
        while (written < bytesRead) {
          written += fs.writeSync(assembledOutput, buffer, written, bytesRead - written);
        }
      }
    } finally {
      fs.closeSync(part);
    }
  }
} catch (error) {
  fs.closeSync(assembledOutput);
  fs.rmSync(temporaryPath, { force: true });
  throw error;
}
fs.closeSync(assembledOutput);

if (reassembledHash.digest('hex').toUpperCase() !== installerHash) {
  fs.rmSync(temporaryPath, { force: true });
  throw new Error('Reassembled installer integrity check failed.');
}

fs.rmSync(reassembledPath, { force: true });
fs.renameSync(temporaryPath, reassembledPath);
console.log(
  `[split-installer] Split and reassembled ${totalBytes} bytes into ${partNames.length} parts; SHA-256 ${installerHash}`
);
