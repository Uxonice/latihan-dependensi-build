# Latihan Pengelolaan Dependensi dan Reproducible Build (Minggu 13)

[![CI - Dependency & Reproducible Build](https://github.com/Uxonice/latihan-dependensi-build/actions/workflows/ci.yml/badge.svg)](https://github.com/Uxonice/latihan-dependensi-build/actions/workflows/ci.yml)

Proyek ini merupakan implementasi standar pengelolaan dependensi, audit keamanan, containerization multi-stage, dan *reproducible build* untuk tugas **Minggu ke-13** mata kuliah **Standarisasi Coding** (Ahmad Naufal Yusriyan — NIM `E41251601`, Golongan E).

## Standar yang Diterapkan

- **Exact Version Pinning**: Seluruh dependensi di `package.json` menggunakan versi exact (`express: "4.22.3"`, `prettier: "3.10.3"`) dengan pemisahan ketat antara `dependencies` dan `devDependencies`.
- **Committed Lockfile**: `package-lock.json` (lockfileVersion 3) wajib di-commit dan digunakan melalui `npm ci`.
- **Toolchain Pinning**: Versi Node.js dikunci melalui `.nvmrc` (`20.11.1`) dan dibaca otomatis oleh GitHub Actions (`node-version-file: '.nvmrc'`).
- **Environment Variable**: Dideklarasikan pada `.env.example`; file `.env` dikecualikan melalui `.gitignore`.
- **Multi-Stage Docker Build**: `Dockerfile` memakai base image spesifik `node:20.11.1-alpine`, `npm ci`, `npm prune --omit=dev`, dan menjalankan container sebagai non-root `USER node`.
- **Pipeline CI/CD 4 Jobs**: `build`, `security-audit`, `docker-build`, dan `reproducible-check` (verifikasi `sha256sum` 2x `npm ci` + 2x `npm run build` identik).

## Cara Build dan Verifikasi Lokal

```bash
# 1. Instalasi reproducible sesuai package-lock.json
npm ci

# 2. Pemeriksaan format & aturan manifest (exact pinning, lockfile, .nvmrc)
npm run lint

# 3. Pengujian unit & integrasi HTTP
npm test

# 4. Build deterministik menghasilkan dist/ dan dist/SHA256SUMS.txt
npm run build

# 5. Audit keamanan dependensi
npm audit --audit-level=moderate
```

## Dokumentasi Dependensi & Studi Kasus

Rasionalisasi pemilihan dependensi, kebijakan update SemVer (Patch/Minor/Major), serta pembahasan lengkap tiga studi kasus (*Dependency Hell*, *Build Tidak Reproducible*, dan *Dependensi Usang & Rentan*) tersedia pada [`docs/dependencies.md`](docs/dependencies.md).
