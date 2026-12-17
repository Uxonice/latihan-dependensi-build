# Dokumentasi Dependensi dan Analisis Studi Kasus (Minggu 13)

## 1. Rasionalisasi Pemilihan Dependensi

Setiap dependensi pada proyek ini dievaluasi berdasarkan kebutuhan fungsional, status pemeliharaan aktif, jumlah dependensi transitif, dan status keamanan (`npm audit`):

| Paket | Kategori | Versi Exact | Alasan Pemilihan |
| :--- | :--- | :--- | :--- |
| `express` | Production (`dependencies`) | `4.22.3` | Web framework HTTP Node.js matang dan stabil. Dipin secara exact dari hasil remediasi terkontrol atas `4.18.2` (bebas 7 kerentanan transitif tanpa breaking change ke Express 5). |
| `prettier` | Development (`devDependencies`) | `3.10.3` | Formatter kode terstandar dengan nol dependensi transitif sehingga tidak menambah risiko kerentanan keamanan di lingkungan pengembangan maupun produksi. |

Catatan minimalisasi dependensi:
- Pengujian unit menggunakan modul bawaan `node:test` dan `node:assert/strict` (Node.js 20+), serta hashing build menggunakan `node:crypto`, sehingga proyek tidak perlu memasang dependensi pihak ketiga tambahan yang memperluas permukaan serangan (*attack surface*).
- Paket `lodash@4.17.15` yang diuji pada Latihan 4 dihapus sepenuhnya (`npm uninstall lodash`) karena tidak digunakan pada logika produksi dan memiliki 5 advisory keamanan berderajat *High*.

## 2. Kebijakan Semantic Versioning & Update Terjadwal

1. **Aplikasi Produksi**: Seluruh `dependencies` dan `devDependencies` wajib memakai exact pin (`X.Y.Z` tanpa `^`, `~`, `*`, atau `latest`) disertai commit `package-lock.json`.
2. **Patch (`X.Y.Z+1`)**: Boleh diotomatisasi melalui PR Dependabot mingguan dan di-merge setelah seluruh job CI hijau.
3. **Minor (`X.Y+1.0`)**: Pembaruan melalui PR tersendiri dengan tinjauan ringan atas *release notes* serta verifikasi `npm audit` dan `npm test`.
4. **Major (`X+1.0.0`)**: Wajib menggunakan branch terpisah, membaca *migration guide*/*changelog*, memperbarui kode yang terdampak *breaking change*, dan menjalankan uji regresi menyeluruh sebelum digabungkan.
5. **Larangan `--force` Serampangan**: Perintah `npm audit fix --force` tidak boleh dijalankan tanpa evaluasi karena dapat memicu lonjakan versi *major* secara diam-diam.

---

## 3. Studi Kasus 1 — Penanganan Dependency Hell (`libX@1.0` vs `libX@2.0`)

### Skenario
Proyek A membutuhkan `libX@1.0`, sedangkan Proyek B membutuhkan `libX@2.0` (*breaking change*). Keduanya dikelola dalam ekosistem yang sama.

### Strategi Solusi Standar
1. **Isolasi dengan `npm workspaces` (Monorepo Terstruktur)**
   Setiap paket (`packages/proyek-a` dan `packages/proyek-b`) mendeklarasikan constraint versinya secara eksplisit di `package.json` masing-masing. Saat terjadi konflik versi *major*, npm secara otomatis mempertahankan versi berbeda secara terisolasi di `packages/proyek-a/node_modules/libX` (`1.0.x`) dan `packages/proyek-b/node_modules/libX` (`2.0.x`), sementara satu `package-lock.json` root tetap mengunci resolusi deterministik seluruh workspace.
2. **Isolasi Lingkungan dengan Container (`Dockerfile` Multi-Stage)**
   Bila Proyek A dan Proyek B dideploy terpisah sebagai layanan mandiri, masing-masing layanan dibungkus dalam image Docker terisolasi berbasis `node:20.11.1-alpine` dengan `npm ci`, sehingga runtime dan pohon dependensi keduanya mustahil saling mencemari.
3. **Dokumentasi Constraint & Rencana Konvergensi**
   Setiap pengecualian versi dicatat pada manifest dan dokumen ini beserta rencana migrasi Proyek A ke `libX@2.0` guna mencegah utang teknis jangka panjang.

### Analisis Trade-off
| Strategi | Kelebihan | Kekurangan / Trade-off |
| :--- | :--- | :--- |
| `npm workspaces` | Satu repositori, satu lockfile deterministik, kolaborasi lintas paket mudah | Ukuran `node_modules` bertambah karena duplikasi versi berbeda; konflik *peer dependency* tetap perlu diawasi |
| Containerization (Docker) | Isolasi penuh OS, runtime, dan dependensi antar layanan | Overhead pembuatan image dan kompleksitas orkestrasi kontainer |
| Penyelarasan versi (*Align* ke `2.0`) | Menghilangkan duplikasi dan memudahkan audit keamanan | Membutuhkan upaya refactoring awal dan pengujian regresi pada Proyek A |

---

## 4. Studi Kasus 2 — Diagnosis 5 Langkah Build Tidak Reproducible

1. **Verifikasi Lockfile di Repository**: Pastikan `package-lock.json` tidak masuk `.gitignore` dan tersinkronisasi dengan `package.json`.
2. **Ganti `npm install` dengan `npm ci`**: Di CI maupun Docker, wajib memakai `npm ci` agar instalasi menolak ketidaksesuaian manifest-lockfile dan selalu membangun `node_modules` dari nol sesuai hash integritas `sha512`.
3. **Pin Versi Toolchain / Runtime**: Tambahkan `.nvmrc` (`20.11.1`) sebagai satu sumber kebenaran dan gunakan `node-version-file: '.nvmrc'` pada GitHub Actions serta tag spesifik `node:20.11.1-alpine` (bukan `node:latest`) pada `Dockerfile`.
4. **Kunci Cache Secara Ketat & Clean Checkout**: Gunakan kunci cache berbasis hash lockfile (`cache: 'npm'` pada `actions/setup-node@v4`) dan jalankan build dari clean checkout (`actions/checkout@v4`).
5. **Hilangkan Non-Determinisme Output & Verifikasi SHA-256**: Normalisasi akhir baris (`LF`), hindari menyisipkan *timestamp* maupun *absolute path* ke dalam artefak build (`scripts/build.js`), lalu buktikan lewat job `reproducible-check` yang membandingkan checksum SHA-256 dua kali build bersih hingga 100% **IDENTIK**.

---

## 5. Studi Kasus 3 — Remediasi Dependensi Usang & Rentan

Hasil audit nyata pada Latihan 4 terhadap kombinasi `express@4.18.2` dan `lodash@4.17.15` menemukan **8 kerentanan** (`4 high`, `1 moderate`, `3 low`):

| Paket | Severity | Contoh Advisory (GHSA) | Tindakan Remediasi Terkontrol |
| :--- | :--- | :--- | :--- |
| `lodash@4.17.15` | High | `GHSA-35jh-r3h4-6jhm`, `GHSA-p6mc-m468-83gw`, `GHSA-29mw-wpgm-hmr9`, `GHSA-r5fr-rjxr-66jc`, `GHSA-xxjr-mmjv-4gpg` | Hapus paket (`npm uninstall lodash`) karena tidak dipakai produksi |
| `body-parser` (via `express@4.18.2`) | High | `GHSA-qwcr-r2fm-qrc7`, `GHSA-v422-hmwv-36x6`, `GHSA-27r3-jxmh-p828` | Upgrade minor terkontrol `express@4.22.3 --save-exact` |
| `path-to-regexp` (via `express@4.18.2`) | High | `GHSA-9wv6-86v2-598j`, `GHSA-rhx6-c78j-4q9w`, `GHSA-37ch-88jc-xwx2` | Teratasi otomatis pada `express@4.22.3` |
| `qs` (via `express@4.18.2`) | Moderate | `GHSA-w7fw-mjwx-w883`, `GHSA-6rw7-vpxm-498p`, `GHSA-4mjr-xmp4-gh2g` | Teratasi otomatis pada `express@4.22.3` |
| `cookie`, `send`, `serve-static` | Low | `GHSA-pxg6-pf52-xh8x`, `GHSA-m6fv-jmcg-4jfg` | Teratasi otomatis pada `express@4.22.3` |

Setelah remediasi bertahap tersebut tanpa `--force`, `npm audit` melaporkan **`found 0 vulnerabilities`** dan seluruh pengujian unit lulus.
