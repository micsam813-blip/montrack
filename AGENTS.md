# AGENTS.md — montrack

Instruksi wajib untuk AI agent. Panduan ini ringkas: hanya fakta yang kemungkinan besar tidak diketahui agen tanpa bantuan. Dokumen lengkap lain: `prd.md` (PRD + skema Google Sheets) dan `design.md` (token desain dark-mode fintech).

**Status repo (Nov 2026):** Belum di-init git. Yang **sudah ada:** `public/index.html` (SPA utuh), `backend/Code.gs` + `backend/appsscript.json`, `test/backend.test.js`, `README.md`, serta dokumen `prd.md`, `design.md`, `AGENTS.md`, `Image Hp.jpg`. Yang **belum ada:** `.clasp.json` (dibuat oleh `clasp create`), `firebase.json`, `.firebaserc`, `.github/workflows/deploy.yml`, dan CI/CD — buat saat diminta. Tooling QC (`package.json`, `node_modules`) sengaja tinggal di folder **induk** agar tidak ikut tersinkron ke Google Drive.

## Tech stack (terkunci)
- Frontend: **1 file HTML5 + Vue 3 CDN + Tailwind CSS CDN**.
- Backend: **Google Apps Script (CLASP)**, database: Google Sheets. Hosting: Firebase Hosting. CI/CD (target): GitHub Actions.
- **Dilarang keras:** React, Angular, backend Node.js, Python, Vite, Webpack, PostCSS, dan memecah komponen ke file `.vue` atau `.js` terpisah. Jangan menambah dependensi npm.

## Setup lokal (belum tentu sudah dijalankan)
1. `clasp login` — wajib sebelum push ke GAS.
2. `clasp create --type webapp --title "montrack" --rootDir ./backend` — inisialisasi project GAS.
3. `firebase login` lalu `firebase init hosting` (pilih direktori `public`).
4. **Preview lokal:** `firebase serve` atau `firebase emulators:start`. **Tidak ada `npm run dev`, Vite, atau dev server Node** — jalankan web secara statis.

## Frontend (single-file SPA)
- Seluruh markup, CSS, Vue component, routing, dan API call **wajib** utuh di dalam satu file `public/index.html`. Routing wajib hash router (`#/path`), tanpa reload halama. Component Vue: object literal dengan `template: \`...\``.
- **Aturan fetch ke GAS (wajib ikuti):**
  - Native `fetch()` saja; setiap panggilan pakai `redirect: 'follow'` (endpoint GAS selalu 302).
  - POST: header `Content-Type: 'text/plain;charset=utf-8'` (mencegah CORS preflight), payload `JSON.stringify(data)`.
  - Semua request dibungkus `try/catch` dan di-parse `.json()`.
  - Global `USE_MOCK = true`: bypass fetch, ambil data dari object mock lokal. Format mock **wajib identik 100%** dengan respons backend.
- Desain UI wajib mematuhi token di `design.md`; konfigurasi warna Tailwind via skrip tag di `index.html`.

## Backend (Google Apps Script via CLASP)
- File utama: `backend/Code.gs` (+ utilitas). **Sinkronisasi hanya lewat `clasp push`** — dilarang edit via Web Editor GAS.
- Setiap respons `doGet/doPost` wajib JSON valid:
  `return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);`
- **Deploy (Dev + Prod, 1 project, 2 deployment ID tetap):**
  1. `clasp push` (kirim kode).
  2. `clasp deploy --deploymentId {DEV_ID} --description "Dev Update"` → test via endpoint Dev.
  3. Jika valid: `clasp deploy --deploymentId {PROD_ID} --description "Release Prod"`.
  - **Dilarang** `clasp deploy` tanpa flag ID (spam deployment).

## CI/CD & Hosting (target — file belum ada)
- Frontend otomatis deploy ke Firebase Hosting saat push ke `main`.
- Auth CI/CD: Google Cloud Service Account via secret `FIREBASE_SERVICE_ACCOUNT`.
- Workflow `.github/workflows/deploy.yml` wajib pakai step `FirebaseExtended/action-hosting-deploy@v0` dengan trigger `push` ke `main`.
- `firebase.json` menunjuk folder `public`; `.firebaserc` menyimpan ID Firebase project.

## Struktur folder target (akan dibuat saat implementasi)
```text
montrack/
├── public/index.html        ← 1 file SPA utuh
├── backend/Code.gs, appsscript.json, .clasp.json
├── .github/workflows/deploy.yml
├── firebase.json, .firebaserc, .gitignore
├── prd.md, design.md, AGENTS.md
```

## Protokol perubahan kode (strict)
1. **Strict scope:** eksekusi hanya yang diminta eksplisit; jangan merombak/memformat file terkait.
2. **Append-only preferred:** tambah fungsi baru tanpa menimpa yang stabil, kecuali diminta.
3. **Single file integrity:** jangan pecah `index.html` tanpa instruksi langsung user.
4. **Konfirmasi perubahan struktur:** jika solusi mengubah struktur dasar, minta izin dulu sebelum menulis kode.

## Konvensi commit
Format `{type}: {description}` — tipe: `feat` | `fix` | `chore` | `docs`.

## QC frontend via Playwright (wajib setelah ubah `public/index.html`)
1. Dependensi: `npm init -y` (jika belum ada `package.json`), `npm install -D @playwright/test`, `npx playwright install`.
2. Buat `qc-test.spec.js` sementara: cek render UI utama, interaksi elemen, dan pastikan tidak ada error di console browser.
3. Jalankan: `npx playwright test qc-test.spec.js --headed`. **Dilarang flag `--ui`** (menggantung terminal).
4. **PASS:** hapus `qc-test.spec.js` (jaga struktur bersih) dan laporkan tes berhasil. **FAIL:** analisis log, perbaiki **hanya** baris bermasalah di `public/index.html` tanpa mengubah struktur, **konfirmasi izin perbaikan** ke user, ulangi tes.
