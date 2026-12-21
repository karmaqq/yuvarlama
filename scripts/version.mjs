/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          SÜRÜM YÖNETİCİSİ                                */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const cargoPath = join(root, 'Cargo.toml');
const packagePath = join(root, 'apps/desktop/package.json');
const tauriPath = join(root, 'apps/desktop/tauri.conf.json');
const versionPath = join(root, 'VERSION');
const changelogPath = join(root, 'CHANGELOG.md');

/* ─────────────────── readText ─────────────────── */
function readText(path) {
  return readFileSync(path, 'utf8');
}

/* ─────────────────── writeText ─────────────────── */
function writeText(path, value) {
  writeFileSync(path, value, 'utf8');
}

/* ─────────────────── currentVersion ─────────────────── */
function currentVersion() {
  return readText(versionPath).trim();
}

/* ─────────────────── manifestVersions ─────────────────── */
function manifestVersions() {
  const cargo = readText(cargoPath).match(/^version = "([^"]+)"$/m)?.[1] ?? '';
  const pkg = JSON.parse(readText(packagePath)).version ?? '';
  const tauri = JSON.parse(readText(tauriPath)).version ?? '';
  return { cargo, pkg, tauri };
}

/* ─────────────────── check ─────────────────── */
function check() {
  const version = currentVersion();
  const found = manifestVersions();
  const mismatches = Object.entries(found).filter(([, value]) => value !== version);
  if (mismatches.length > 0) {
    const details = mismatches.map(([key, value]) => `${key}=${value}`).join(', ');
    throw new Error(`Sürüm uyuşmuyor (VERSION=${version}, ${details})`);
  }
  console.log(`sürüm tutarlı: ${version}`);
}

/* ─────────────────── bump ─────────────────── */
function bump(kind) {
  const parts = currentVersion().split('.').map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) {
    throw new Error('VERSION semver biçiminde olmalı: X.Y.Z');
  }
  const index = { major: 0, minor: 1, patch: 2 }[kind];
  if (index === undefined) {
    throw new Error('bump için major|minor|patch belirt');
  }
  parts[index] += 1;
  for (let cursor = index + 1; cursor < 3; cursor += 1) {
    parts[cursor] = 0;
  }
  const next = parts.join('.');

  writeText(versionPath, `${next}\n`);
  writeText(cargoPath, readText(cargoPath).replace(/^version = "[^"]+"$/m, `version = "${next}"`));
  const pkg = JSON.parse(readText(packagePath));
  pkg.version = next;
  writeText(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);
  const tauri = JSON.parse(readText(tauriPath));
  tauri.version = next;
  writeText(tauriPath, `${JSON.stringify(tauri, null, 2)}\n`);

  const date = new Date().toISOString().slice(0, 10);
  const changelog = readText(changelogPath);
  const marker = '<!-- SÜRÜMLER -->';
  const entry = `## [${next}] - ${date}\n\n- Sürüm güncellemesi\n\n`;
  if (!changelog.includes(marker)) {
    throw new Error('CHANGELOG.md içinde SÜRÜMLER işareti yok');
  }
  writeText(changelogPath, changelog.replace(marker, `${entry}${marker}`));
  console.log(`yeni sürüm: ${next}`);
  check();
}

/* ─────────────────── main ─────────────────── */
function main() {
  const [flag, value] = process.argv.slice(2);
  if (flag === '--check') {
    check();
    return;
  }
  if (flag === '--bump') {
    bump(value);
    return;
  }
  console.log('kullanım: node scripts/version.mjs --check | --bump major|minor|patch');
  process.exitCode = 2;
}

main();
