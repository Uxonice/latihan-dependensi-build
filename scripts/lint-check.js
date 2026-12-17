const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const errors = [];

// 1. Pastikan package-lock.json tersedia
if (!fs.existsSync(path.join(ROOT, 'package-lock.json'))) {
  errors.push('package-lock.json tidak ditemukan (wajib di-commit untuk aplikasi).');
}

// 2. Pastikan .nvmrc tersedia
if (!fs.existsSync(path.join(ROOT, '.nvmrc'))) {
  errors.push('.nvmrc tidak ditemukan (wajib pin versi runtime).');
}

// 3. Pastikan seluruh versi dependensi di-pin secara exact (tanpa ^, ~, *, latest)
const exactSemver = /^\d+\.\d+\.\d+$/;
for (const section of ['dependencies', 'devDependencies']) {
  const deps = pkg[section] || {};
  for (const [name, version] of Object.entries(deps)) {
    if (!exactSemver.test(version)) {
      errors.push(
        `Dependensi ${section}.${name}="${version}" tidak memakai exact pin (format X.Y.Z).`,
      );
    }
  }
}

if (errors.length > 0) {
  console.error('Lint check gagal:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log('Lint & standar manifest check lulus (exact pinning, lockfile, dan .nvmrc valid).');
