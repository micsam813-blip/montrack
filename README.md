# Montrack — Backend (Google Apps Script)

Backend REST API untuk aplikasi pencatat keuangan **Montrack**.
Database: **Google Sheets** · Bridge: **Google Apps Script** · Deploy: **CLASP**

```
montrack/
├── public/index.html      ← FE (Vue 3 CDN + Tailwind CDN, single file)
├── backend/
│   ├── Code.gs            ← seluruh logika API
│   └── appsscript.json    ← manifest project GAS
├── prd.md / design.md / AGENTS.md
```

---

## 1. Protokol API

FE memanggil `GAS_URL` dengan pola berikut (wajib, lihat `AGENTS.md`):

```js
fetch(GAS_URL, {
  method: 'POST',
  redirect: 'follow',                                  // endpoint GAS sering 302
  headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // hindari CORS preflight
  body: JSON.stringify({ action, apiKey, payload }),
})
```

**Respons selalu JSON:**

```json
{ "success": true,  "data": { ... }, "message": "" }
{ "success": false, "data": null,    "message": "penjelasan error" }
```

### Daftar Action

| Action | Method | Payload | `data` respons |
| --- | --- | --- | --- |
| `getTransactions` | GET/POST | – | `[{ id, date, title, amount, category, note, type }]` |
| `getSummary` | GET/POST | – | `{ totalIn, totalOut, balance }` |
| `createTransaction` | GET/POST | `{ title, amount, category, date, note, type }` | transaksi baru |
| `updateTransaction` | GET/POST | `{ id, data: {...} }` | transaksi terbaru |
| `deleteTransaction` | GET/POST | `{ id }` | `{ id }` |
| `resetTransactions` | GET/POST | – | `{ cleared }` |
| `login` | GET/POST | `{ email, password }` | `{ name, email }` |
| *(tanpa action)* | GET | – | `{ app, version, status: "ok" }` — health check |

> `doPost()` membaca body JSON. `doGet()` membaca query string
> (`?action=..&apiKey=..&payload=<json>`) sebagai **cadangan** bila POST
> di-redirect 302 menjadi GET, sekaligus berguna untuk pengetesan cepat.

### Catatan `login`

Belum ada tabel user (PRD menargetkan API Key sederhana, FR-05).
`login` hanya memvalidasi format email + panjang sandi ≥ 4, lalu **`name`
diisi dengan email yang dipakai login** sehingga header selalu menampilkan
email pengguna (`julie@email.com` → tampil `julie@email.com`). Mock FE
memakai format yang sama persis. User store sejati masuk Phase 2.

---

## 2. Struktur Google Sheets

Sheet **`Transaksi`** — dibuat otomatis saat pertama kali dijalankan:

| ID | Date | Title | Amount | Category | Note | Type |
| --- | --- | --- | --- | --- | --- | --- |
| `tx-…` | `2026-11-25` | Netflix | 86000 | Langganan | … | `out` |

- **ID** unik (dibuat `mtNewId_`)
- **Amount** selalu positif; arah ditentukan oleh **Type** (`in` / `out`)
- **Date** disimpan sebagai `YYYY-MM-DD`

> Selisih dari PRD: PRD tidak menyebut kolom **Title**, tetapi FE
> menampilkannya sebagai nama transaksi — kolom ini wajib ada.

**Penyimpanan spreadsheet:** ID-nya disimpan otomatis di
*Script Properties* (`MT_SPREADSHEET_ID`). Untuk memakai spreadsheet yang
sudah ada, isi `MT.SPREADSHEET_ID` di `Code.gs`.

---

## 3. Deploy (CLASP)

Prasyarat: `npm i -g @google/clasp` lalu `clasp login`.

```bash
cd g-drive/montrack

# 1) Inisialisasi project GAS (membuat backend/.clasp.json + script remote)
clasp create --type webapp --title "montrack" --rootDir ./backend

# 2) Push kode
clasp push

# 3) Deploy DEV (deployment ID tetap, jangan pakai tanpa --deploymentId)
clasp deploy --deploymentId {DEV_ID} --description "Dev Update"

# 4) Setelah tervalidasi → deploy PROD
clasp deploy --deploymentId {PROD_ID} --description "Release Prod"
```

Ambil URL endpoint dari `clasp deployments`.

> **Dilarang** `clasp deploy` tanpa flag `--deploymentId` (akan menumpuk
> deployment baru).

---

## 4. Hubungkan ke FE

Di `public/index.html`:

```js
const USE_MOCK = false;                    // 1. matikan mock
const GAS_URL  = 'https://script.google.com/macros/s/{SCRIPT_ID}/exec'; // 2. isi URL
const API_KEY  = 'montrack-secret-key';     // 3. samakan dengan MT.API_KEY
```

Setelah itu, uji data contoh (opsional) dengan menjalankan
`mtSeedSampleData()` dari editor GAS.

---

## 5. Verifikasi

### 5a. Tes logika backend (tanpa deploy)

```bash
node test/backend.test.js
```

Menstub service GAS (`SpreadsheetApp`, `PropertiesService`, `LockService`,
`ContentService`) lalu mengeksekusi `Code.gs` sungguhan — 44 asersi
mencakup seluruh action, validasi, urutan sortir, envelope respons,
`doGet` cadangan, dan penanganan body rusak.

> File tes **tidak** boleh ditaruh di `backend/` — `clasp push --rootDir ./backend`
> akan mengangkutnya ke GAS dan merusak kompilasi.

### 5b. Health check lewat browser

```
{GAS_URL}?action=getTransactions&apiKey=montrack-secret-key
```

Respons yang benar:

```json
{ "success": true, "data": [], "message": "" }
```

### 5c. Skenario 302 (penting)

AGENTS.md mencatat endpoint GAS sering menjawab **302**. Karena itu:

- `doPost()` melayani request dari body JSON (jalur utama FE).
- `doGet()` melayani request dari query string — **jalur cadangan** bila
  POST di-redirect menjadi GET, sekaligus dipakai untuk tes di atas.

Jika setelah `USE_MOCK = false` respons `getTransactions` berisi objek
bukan array (tanda POST-nya berubah jadi GET), aktifkan query string di FE:

```js
// di apiCall(), ganti URL saja — aturan fetch lain tetap sama
const qs = new URLSearchParams({ action, apiKey: API_KEY, payload: JSON.stringify(payload) });
const res = await fetch(GAS_URL + '?' + qs, { method: 'POST', redirect: 'follow',
  headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, apiKey: API_KEY, payload }) });
```

---

## 6. Batasan (PRD §7)

- Kuota eksekusi GAS: 5.000–20.000/hari
- Batas eksekusi tunggal: 6 menit (transaksi pribadi jauh di bawah itu)
- Penulisan dilindungi `LockService` agar tidak bentrok saat bersamaan
- `SpreadsheetApp.flush()` dipanggil setiap kali menulis agar data terlihat segera
