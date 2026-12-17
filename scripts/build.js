const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const DIST_DIR = path.join(ROOT, 'dist');

function build() {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  const files = fs
    .readdirSync(SRC_DIR)
    .filter((f) => f.endsWith('.js'))
    .sort();

  const checksumLines = [];

  for (const file of files) {
    const srcPath = path.join(SRC_DIR, file);
    const dstPath = path.join(DIST_DIR, file);
    // Normalisasi akhir baris ke LF agar checksum deterministik di Windows maupun Linux
    const normalized = fs.readFileSync(srcPath, 'utf8').replace(/\r\n/g, '\n');
    fs.writeFileSync(dstPath, normalized, 'utf8');

    const hash = crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
    checksumLines.push(`${hash}  dist/${file}`);
  }

  fs.writeFileSync(path.join(DIST_DIR, 'SHA256SUMS.txt'), `${checksumLines.join('\n')}\n`, 'utf8');
  console.log(`Build deterministik selesai (${files.length} berkas):`);
  for (const line of checksumLines) {
    console.log(`  ${line}`);
  }
}

build();
