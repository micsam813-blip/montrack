/**
 * ============================================================
 *  MONTRACK — Backend Google Apps Script (GAS)
 * ============================================================
 *  Database  : Google Sheets (dibuat otomatis pada run pertama)
 *  Runtime   : V8
 *  Protokol  : { action, apiKey, payload }  ->  { success, data, message }
 *  Dipakai   : public/index.html (Vue 3 CDN + native fetch)
 *
 *  CATATAN PENTING (rujuk AGENTS.md):
 *    - Endpoint GAS sering menjawab 302, maka FE wajib memakai
 *      fetch(..., { redirect: 'follow' }).
 *    - Karena itu doPost() DAN doGet() sama-sama melayani semua
 *      action; doGet() membaca query string sebagai cadangan.
 *    - Request FE memakai Content-Type: text/plain agar tidak
 *      memicu CORS preflight.
 * ============================================================
 */

/* ---------------------------- KONFIGURASI ---------------------------- */
const MT = {
  APP_NAME: 'Montrack',
  VERSION: '1.0.0',
  API_KEY: 'montrack-secret-key',
  SPREADSHEET_ID: '', // isi manual bila ingin memakai spreadsheet yang sudah ada
  SHEET_NAME: 'Transaksi',
  HEADERS: ['ID', 'Date', 'Title', 'Amount', 'Category', 'Note', 'Type'],
  LOCK_TIMEOUT_MS: 10000,

  // Konfigurasi sheet tambahan (auto-create)
  CATEGORIES_SHEET: 'Categories',
  CATEGORIES_HEADERS: ['ID', 'Name'],
  DEFAULT_CATEGORIES: [
    'Makan & Minum', 'Transportasi', 'Belanja', 'Langganan',
    'Gaji', 'Kesehatan', 'Hiburan', 'Lainnya',
  ],

  USERS_SHEET: 'Users',
  USERS_HEADERS: ['ID', 'Name', 'Email', 'Password', 'CreatedAt'],

  SETTINGS_SHEET: 'Settings',
  SETTINGS_HEADERS: ['Key', 'Value'],
  DEFAULT_SETTINGS: [
    ['currency', 'IDR'],
    ['theme', 'dark'],
    ['app_version', '1.0.0'],
  ],

  BUDGET_SHEET: 'Budget',
  BUDGET_HEADERS: ['Category', 'MonthlyBudget'],
  DEFAULT_BUDGETS: [
    ['Makan & Minum', 500000],
    ['Transportasi', 300000],
    ['Belanja', 1000000],
    ['Langganan', 300000],
    ['Gaji', 0],
    ['Kesehatan', 200000],
    ['Hiburan', 400000],
    ['Lainnya', 500000],
  ],
};

/* ---------------------------- ENTRY POINT ---------------------------- */

/**
 * Menerima POST dari FE (body JSON mentah).
 * Body: { action, apiKey, payload }
 */
function doPost(e) {
  try {
    let req = {};
    if (e && e.postData && e.postData.contents) {
      req = JSON.parse(e.postData.contents);
    }
    return mtJson_(mtDispatch_(req.action, req.apiKey, req.payload));
  } catch (err) {
    return mtJson_({ success: false, message: mtError_(err) });
  }
}

/**
 * Cadangan bila POST di-redirect 302 menjadi GET.
 * Query: ?action=...&apiKey=...&payload=<json>
 * Tanpa action -> health check.
 */
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    let payload = {};
    if (p.payload) payload = JSON.parse(p.payload);
    return mtJson_(mtDispatch_(p.action, p.apiKey, payload));
  } catch (err) {
    return mtJson_({ success: false, message: mtError_(err) });
  }
}

/* ---------------------------- DISPATCHER ---------------------------- */

function mtDispatch_(action, apiKey, payload) {
  payload = payload || {};

  // Health check — sengaja tidak butuh API key.
  if (!action) {
    return {
      success: true,
      data: { app: MT.APP_NAME, version: MT.VERSION, status: 'ok' },
    };
  }

  if (apiKey !== MT.API_KEY) {
    return { success: false, message: 'API Key tidak valid' };
  }

  switch (action) {
    case 'getTransactions':
      return mtGetTransactions();
    case 'getSummary':
      return mtGetSummary();
    case 'createTransaction':
      return mtCreateTransaction(payload);
    case 'updateTransaction':
      return mtUpdateTransaction(payload);
    case 'deleteTransaction':
      return mtDeleteTransaction(payload);
    case 'resetTransactions':
      return mtResetTransactions();
    case 'login':
      return mtLogin(payload);
    case 'getAnalytics':
      return mtGetAnalytics(payload);
    case 'getCategories':
      return mtGetCategories();
    case 'addCategory':
      return mtAddCategory(payload);
    case 'deleteCategory':
      return mtDeleteCategory(payload);
    case 'getSettings':
      return mtGetSettings();
    case 'updateSetting':
      return mtUpdateSetting(payload);
    case 'getBudgets':
      return mtGetBudgets();
    case 'updateBudget':
      return mtUpdateBudget(payload);
    case 'getUsers':
      return mtGetUsers();
    case 'createUser':
      return mtCreateUser(payload);
    case 'register':
      return mtRegister(payload);
    case 'deleteUser':
      return mtDeleteUser(payload);
    default:
      return { success: false, message: 'Aksi tidak dikenal: ' + action };
  }
}

/* ---------------------------- UTIL DASAR ---------------------------- */

/**
 * SEMUA respons dibungkus envelope ini agar selalu berisi
 * { success, data, message } sesuai kontrak yang dipakai FE.
 */
function mtJson_(obj) {
  const out = {
    success: !!(obj && obj.success),
    data: obj && obj.data !== undefined ? obj.data : null,
    message: (obj && obj.message) || '',
  };
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function mtError_(err) {
  if (!err) return 'Terjadi kesalahan tidak diketahui';
  if (err.message) return err.message;
  return String(err);
}

function mtNewId_() {
  return (
    'tx-' +
    Date.now().toString(36) +
    '-' +
    Math.random().toString(36).slice(2, 7)
  );
}

/** 'YYYY-MM-DD' baik dari Date object, string ISO, maupun dd/MM/yyyy. */
function mtDateStr_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    const y = v.getFullYear();
    const m = ('0' + (v.getMonth() + 1)).slice(-2);
    const d = ('0' + v.getDate()).slice(-2);
    return y + '-' + m + '-' + d;
  }
  if (v === null || v === undefined) return '';
  const s = String(v).trim();
  const m2 = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m2) {
    return m2[3] + '-' + ('0' + m2[2]).slice(-2) + '-' + ('0' + m2[1]).slice(-2);
  }
  return s;
}

function mtPublic_(tx) {
  return {
    id: tx.id,
    date: tx.date,
    title: tx.title,
    amount: tx.amount,
    category: tx.category,
    note: tx.note,
    type: tx.type,
  };
}

/** Terbaru dulu; tanggal sama -> baris terakhir (paling baru ditambah) di atas. */
function mtSort_(list) {
  return list.sort((a, b) => {
    if (a.date === b.date) return b._row - a._row;
    return String(b.date || '').localeCompare(String(a.date || ''));
  });
}

/* ---------------------------- AKSES SHEET ---------------------------- */

function mtSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();

  // 1) Konfigurasi manual pada konstanta MT.
  if (MT.SPREADSHEET_ID) {
    return SpreadsheetApp.openById(MT.SPREADSHEET_ID);
  }

  // 2) Cache dari run sebelumnya.
  const cached = props.getProperty('MT_SPREADSHEET_ID');
  if (cached) {
    try {
      return SpreadsheetApp.openById(cached);
    } catch (e) {
      props.deleteProperty('MT_SPREADSHEET_ID');
    }
  }

  // 3) Belum ada -> buat baru (otomatis) lalu simpan ID-nya.
  const ss = SpreadsheetApp.create(MT.APP_NAME + ' Database');
  props.setProperty('MT_SPREADSHEET_ID', ss.getId());
  return ss;
}

function mtSheet_() {
  const ss = mtSpreadsheet_();
  let sheet = ss.getSheetByName(MT.SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(MT.SHEET_NAME);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(MT.HEADERS);
    sheet.getRange(1, 1, 1, MT.HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

/* ---------------------------- AKSES SHEET TAMBAHAN ---------------------------- */

/** Utilitas: ambil atau buat sheet dengan header tertentu. */
function mtGetOrCreateSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

/** Sheet Categories — kelola daftar kategori transaksi. */
function mtCategoriesSheet_() {
  const ss = mtSpreadsheet_();
  const sheet = mtGetOrCreateSheet_(ss, MT.CATEGORIES_SHEET, MT.CATEGORIES_HEADERS);

  // Seed kategori default bila kosong
  if (sheet.getLastRow() <= 1) {
    MT.DEFAULT_CATEGORIES.forEach((cat, idx) => {
      sheet.appendRow(['cat-' + (idx + 1), cat]);
    });
    SpreadsheetApp.flush();
  }
  return sheet;
}

/** Sheet Users — data pengguna (Phase 2, tapi struktur sudah disiapkan). */
function mtUsersSheet_() {
  const ss = mtSpreadsheet_();
  return mtGetOrCreateSheet_(ss, MT.USERS_SHEET, MT.USERS_HEADERS);
}

/** Sheet Settings — konfigurasi aplikasi (key-value). */
function mtSettingsSheet_() {
  const ss = mtSpreadsheet_();
  const sheet = mtGetOrCreateSheet_(ss, MT.SETTINGS_SHEET, MT.SETTINGS_HEADERS);

  // Seed default settings bila kosong
  if (sheet.getLastRow() <= 1) {
    MT.DEFAULT_SETTINGS.forEach((row) => {
      sheet.appendRow(row);
    });
    SpreadsheetApp.flush();
  }
  return sheet;
}

/** Sheet Budget — anggaran bulanan per kategori. */
function mtBudgetsSheet_() {
  const ss = mtSpreadsheet_();
  const sheet = mtGetOrCreateSheet_(ss, MT.BUDGET_SHEET, MT.BUDGET_HEADERS);

  // Seed default budget bila kosong
  if (sheet.getLastRow() <= 1) {
    MT.DEFAULT_BUDGETS.forEach((row) => {
      sheet.appendRow(row);
    });
    SpreadsheetApp.flush();
  }
  return sheet;
}

/**
 * Inisialisasi SEMUA sheet sekaligus — jalankan manual dari editor GAS
 * untuk memastikan seluruh sheet terbentuk.
 */
function mtInitAllSheets() {
  const ss = mtSpreadsheet_();
  const results = [];

  // Pastikan sheet Transaksi ada
  mtSheet_();
  results.push({ sheet: MT.SHEET_NAME, status: 'ok' });

  // Pastikan sheet Categories ada + seed
  mtCategoriesSheet_();
  results.push({ sheet: MT.CATEGORIES_SHEET, status: 'ok', seeded: MT.DEFAULT_CATEGORIES.length });

  // Pastikan sheet Users ada
  mtUsersSheet_();
  results.push({ sheet: MT.USERS_SHEET, status: 'ok' });

  // Pastikan sheet Settings ada + seed
  mtSettingsSheet_();
  results.push({ sheet: MT.SETTINGS_SHEET, status: 'ok', seeded: MT.DEFAULT_SETTINGS.length });

  // Pastikan sheet Budget ada + seed
  mtBudgetsSheet_();
  results.push({ sheet: MT.BUDGET_SHEET, status: 'ok', seeded: MT.DEFAULT_BUDGETS.length });

  SpreadsheetApp.flush();
  return { success: true, data: results, message: 'Semua sheet berhasil diinisialisasi' };
}

/** Baca semua transaksi. Field _row dipakai internal (tidak ikut dikirim ke FE). */
function mtReadAll_() {
  const sheet = mtSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet
    .getRange(2, 1, lastRow - 1, MT.HEADERS.length)
    .getValues();

  const out = [];
  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue; // baris kosong
    out.push({
      id: String(r[0]),
      date: mtDateStr_(r[1]),
      title: String(r[2] || ''),
      amount: Number(r[3]) || 0,
      category: String(r[4] || ''),
      note: String(r[5] || ''),
      type: r[6] === 'in' ? 'in' : 'out',
      _row: i + 2,
    });
  }
  return out;
}

function mtWithLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(MT.LOCK_TIMEOUT_MS);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function mtValidate_(p) {
  if (!p) return 'Payload kosong';
  if (!(Number(p.amount) > 0)) return 'Jumlah harus lebih dari nol.';
  if (!p.title) return 'Judul wajib diisi.';
  if (!p.category) return 'Kategori wajib diisi.';
  if (!p.date) return 'Tanggal wajib diisi.';
  if (p.type !== 'in' && p.type !== 'out') return 'Jenis transaksi tidak valid.';
  return '';
}

/* ---------------------------- ACTIONS: READ ---------------------------- */

function mtGetTransactions() {
  const list = mtSort_(mtReadAll_()).map(mtPublic_);
  return { success: true, data: list };
}

function mtGetSummary() {
  const list = mtReadAll_();
  let totalIn = 0;
  let totalOut = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i].type === 'in') totalIn += list[i].amount;
    else totalOut += list[i].amount;
  }
  return {
    success: true,
    data: { totalIn: totalIn, totalOut: totalOut, balance: totalIn - totalOut },
  };
}

/* ---------------------------- ACTION: ANALYTICS ---------------------------- */

/**
 * Hitung analitik untuk semua kombinasi type × period sekaligus.
 * Struktur identik dengan MOCK_ANALYTICS di FE agar bisa langsung dipakai.
 *
 * Data: { out: {week, month, year}, in: {week, month, year} }
 * Tiap periode: { total, bars: [{label, value}], categories: [{name, amount}] }
 */
function mtGetAnalytics() {
  const list = mtReadAll_();
  const now = new Date();

  const result = { out: {}, in: {} };
  const types = ['out', 'in'];
  const periods = ['week', 'month', 'year'];

  for (let t = 0; t < types.length; t++) {
    const type = types[t];
    for (let p = 0; p < periods.length; p++) {
      const period = periods[p];
      result[type][period] = mtComputePeriod_(list, type, period, now);
    }
  }

  return { success: true, data: result };
}

/** Hitung total, bars, dan kategori untuk 1 kombinasi type+period. */
function mtComputePeriod_(list, type, period, now) {
  const range = mtDateRange_(period, now); // { start: 'YYYY-MM-DD', end: 'YYYY-MM-DD' }
  const slotLabels = mtSlotLabels_(period, now);
  const slotValues = slotLabels.map(function () { return 0; });
  const catMap = {};
  let total = 0;

  for (let i = 0; i < list.length; i++) {
    const tx = list[i];
    if (tx.type !== type) continue;
    if (tx.date < range.start || tx.date > range.end) continue;

    total += tx.amount;

    // Masukkan ke slot (bar chart)
    const slotIdx = mtSlotIndex_(period, tx.date, now);
    if (slotIdx >= 0 && slotIdx < slotValues.length) slotValues[slotIdx] += tx.amount;

    // Akumulasi per kategori
    const cat = tx.category || 'Lainnya';
    catMap[cat] = (catMap[cat] || 0) + tx.amount;
  }

  const bars = slotLabels.map(function (label, idx) {
    return { label: label, value: slotValues[idx] };
  });

  const categories = Object.keys(catMap)
    .map(function (name) { return { name: name, amount: catMap[name] }; })
    .sort(function (a, b) { return b.amount - a.amount; })
    .slice(0, 6);

  return { total: total, bars: bars, categories: categories };
}

/** Rentang tanggal: week = minggu berjalan (Sen–Min), month = bulan berjalan, year = tahun berjalan. */
function mtDateRange_(period, now) {
  if (period === 'week') {
    const day = now.getDay(); // 0=Min, 1=Sen, ...
    const offsetToMonday = (day === 0 ? 6 : day - 1);
    const mon = new Date(now);
    mon.setDate(now.getDate() - offsetToMonday);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    return { start: mtDateStr_(mon), end: mtDateStr_(sun) };
  }
  if (period === 'month') {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start: mtDateStr_(first), end: mtDateStr_(last) };
  }
  // year
  const yStart = new Date(now.getFullYear(), 0, 1);
  const yEnd = new Date(now.getFullYear(), 11, 31);
  return { start: mtDateStr_(yStart), end: mtDateStr_(yEnd) };
}

/** Label bar: week=Sen..Min, month=W1..W4, year=Jan..Des. */
function mtSlotLabels_(period, now) {
  if (period === 'week') return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  if (period === 'month') return ['W1', 'W2', 'W3', 'W4'];
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
}

/** Posisi bar untuk 1 transaksi; -1 jika di luar slot. */
function mtSlotIndex_(period, dateStr, now) {
  const parts = dateStr.split('-');
  const y = Number(parts[0]);
  const m = Number(parts[1]); // 1-12
  const d = Number(parts[2]);

  if (period === 'week') {
    const dt = new Date(y, m - 1, d);
    const day = dt.getDay();
    return day === 0 ? 6 : day - 1; // Sen=0 .. Min=6
  }
  if (period === 'month') {
    if (y !== now.getFullYear() || m !== now.getMonth() + 1) return -1;
    if (d <= 7) return 0;
    if (d <= 14) return 1;
    if (d <= 21) return 2;
    return 3;
  }
  // year
  if (y !== now.getFullYear()) return -1;
  return m - 1;
}

/* ---------------------------- ACTIONS: WRITE ---------------------------- */

function mtCreateTransaction(p) {
  const invalid = mtValidate_(p);
  if (invalid) return { success: false, message: invalid };

  return mtWithLock_(() => {
    const sheet = mtSheet_();
    const id = mtNewId_();
    const tx = {
      id: id,
      date: mtDateStr_(p.date),
      title: String(p.title),
      amount: Number(p.amount),
      category: String(p.category),
      note: String(p.note || ''),
      type: p.type,
    };

    sheet.appendRow([
      tx.id,
      tx.date,
      tx.title,
      tx.amount,
      tx.category,
      tx.note,
      tx.type,
    ]);
    SpreadsheetApp.flush();

    return { success: true, data: mtPublic_(tx) };
  });
}

function mtUpdateTransaction(p) {
  if (!p || !p.id) return { success: false, message: 'ID transaksi wajib diisi.' };
  const invalid = mtValidate_(p.data);
  if (invalid) return { success: false, message: invalid };

  return mtWithLock_(() => {
    const sheet = mtSheet_();
    const all = mtReadAll_();
    const target = all.find((t) => t.id === String(p.id));
    if (!target) return { success: false, message: 'Transaksi tidak ditemukan' };

    const d = p.data;
    const tx = {
      id: target.id,
      date: mtDateStr_(d.date),
      title: String(d.title),
      amount: Number(d.amount),
      category: String(d.category),
      note: String(d.note || ''),
      type: d.type,
    };

    sheet
      .getRange(target._row, 1, 1, MT.HEADERS.length)
      .setValues([
        [tx.id, tx.date, tx.title, tx.amount, tx.category, tx.note, tx.type],
      ]);
    SpreadsheetApp.flush();

    return { success: true, data: mtPublic_(tx) };
  });
}

function mtDeleteTransaction(p) {
  if (!p || !p.id) return { success: false, message: 'ID transaksi wajib diisi.' };

  return mtWithLock_(() => {
    const sheet = mtSheet_();
    const all = mtReadAll_();
    const target = all.find((t) => t.id === String(p.id));
    if (!target) return { success: false, message: 'Transaksi tidak ditemukan' };

    sheet.deleteRow(target._row);
    SpreadsheetApp.flush();

    return { success: true, data: { id: String(p.id) } };
  });
}

/** Dipakai tombol "Reset Semua Transaksi" di halaman Pengaturan. */
function mtResetTransactions() {
  return mtWithLock_(() => {
    const sheet = mtSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const cleared = lastRow - 1;
      sheet.deleteRows(2, cleared);
      SpreadsheetApp.flush();
      return { success: true, data: { cleared: cleared } };
    }
    return { success: true, data: { cleared: 0 } };
  });
}

/* ---------------------------- ACTION: LOGIN ---------------------------- */

/**
 * Gerbang autentikasi sederhana (PRD: API Key sederhana, FR-05).
 * Belum ada tabel user — `name` sengaja diisi dengan email yang dipakai
 * untuk login, sehingga header selalu menampilkan email pengguna.
 * User store sejati masuk Phase 2.
 */
function mtLogin(p) {
  if (!p) return { success: false, message: 'Payload kosong' };

  const email = String(p.email || '').trim();
  const password = String(p.password || '');

  if (!email) return { success: false, message: 'Email wajib diisi.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, message: 'Format email tidak valid.' };
  }
  if (password.length < 4) {
    return { success: false, message: 'Email atau kata sandi salah.' };
  }

  return { success: true, data: { name: email, email: email } };
}

/* ---------------------------- ACTIONS: CATEGORIES ---------------------------- */

function mtGetCategories() {
  const sheet = mtCategoriesSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { success: true, data: [] };

  const values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const list = values
    .filter((r) => r[0])
    .map((r) => ({ id: String(r[0]), name: String(r[1] || '') }));

  return { success: true, data: list };
}

function mtAddCategory(p) {
  if (!p || !p.name) return { success: false, message: 'Nama kategori wajib diisi.' };

  return mtWithLock_(() => {
    const sheet = mtCategoriesSheet_();
    const id = 'cat-' + Date.now().toString(36);
    sheet.appendRow([id, String(p.name)]);
    SpreadsheetApp.flush();
    return { success: true, data: { id: id, name: String(p.name) } };
  });
}

function mtDeleteCategory(p) {
  if (!p || !p.id) return { success: false, message: 'ID kategori wajib diisi.' };

  return mtWithLock_(() => {
    const sheet = mtCategoriesSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return { success: false, message: 'Kategori tidak ditemukan' };

    const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < values.length; i++) {
      if (String(values[i][0]) === String(p.id)) {
        sheet.deleteRow(i + 2);
        SpreadsheetApp.flush();
        return { success: true, data: { id: String(p.id) } };
      }
    }
    return { success: false, message: 'Kategori tidak ditemukan' };
  });
}

/* ---------------------------- ACTIONS: SETTINGS ---------------------------- */

function mtGetSettings() {
  const sheet = mtSettingsSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { success: true, data: {} };

  const values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const settings = {};
  values.forEach((r) => {
    if (r[0]) settings[String(r[0])] = String(r[1] || '');
  });

  return { success: true, data: settings };
}

function mtUpdateSetting(p) {
  if (!p || !p.key) return { success: false, message: 'Key setting wajib diisi.' };

  return mtWithLock_(() => {
    const sheet = mtSettingsSheet_();
    const lastRow = sheet.getLastRow();
    const key = String(p.key);
    const value = String(p.value || '');

    // Cari key yang sudah ada
    if (lastRow >= 2) {
      const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < values.length; i++) {
        if (String(values[i][0]) === key) {
          sheet.getRange(i + 2, 2).setValue(value);
          SpreadsheetApp.flush();
          return { success: true, data: { key: key, value: value } };
        }
      }
    }

    // Key belum ada -> tambah baru
    sheet.appendRow([key, value]);
    SpreadsheetApp.flush();
    return { success: true, data: { key: key, value: value } };
  });
}

/* ---------------------------- ACTIONS: BUDGET ---------------------------- */

/**
 * Ambil budget per kategori + hitung pemakaian bulan berjalan.
 * Resp: [{ category, budget, spent, remaining, percent }]
 */
function mtGetBudgets() {
  const sheet = mtBudgetsSheet_();
  const lastRow = sheet.getLastRow();

  // Baca budget dari sheet
  const budgets = {};
  if (lastRow >= 2) {
    const values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    values.forEach((r) => {
      if (r[0]) budgets[String(r[0])] = Number(r[1]) || 0;
    });
  }

  // Hitung pengeluaran bulan berjalan dari sheet Transaksi
  const now = new Date();
  const monthPrefix =
    now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2);
  const all = mtReadAll_();
  const spentMap = {};
  all.forEach((tx) => {
    if (tx.type !== 'out') return;
    if (!tx.date || tx.date.indexOf(monthPrefix) !== 0) return;
    const cat = tx.category || 'Lainnya';
    spentMap[cat] = (spentMap[cat] || 0) + tx.amount;
  });

  // Gabung: semua kategori (budget + spent)
  const cats = Object.keys(budgets);
  Object.keys(spentMap).forEach((c) => {
    if (cats.indexOf(c) === -1) cats.push(c);
  });

  const list = cats.map((cat) => {
    const budget = budgets[cat] || 0;
    const spent = spentMap[cat] || 0;
    const remaining = budget - spent;
    const percent = budget > 0 ? Math.round((spent / budget) * 100) : 0;
    return {
      category: cat,
      budget: budget,
      spent: spent,
      remaining: remaining,
      percent: percent,
    };
  });

  return { success: true, data: list };
}

/** Update nominal budget kategori tertentu. */
function mtUpdateBudget(p) {
  if (!p || !p.category) return { success: false, message: 'Kategori wajib diisi.' };
  const budget = Number(p.budget);
  if (isNaN(budget) || budget < 0) {
    return { success: false, message: 'Nominal budget tidak valid.' };
  }

  return mtWithLock_(() => {
    const sheet = mtBudgetsSheet_();
    const lastRow = sheet.getLastRow();
    const cat = String(p.category);

    if (lastRow >= 2) {
      const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < values.length; i++) {
        if (String(values[i][0]) === cat) {
          sheet.getRange(i + 2, 2).setValue(budget);
          SpreadsheetApp.flush();
          return {
            success: true,
            data: { category: cat, budget: budget },
          };
        }
      }
    }

    // Kategori belum ada -> tambah baru
    sheet.appendRow([cat, budget]);
    SpreadsheetApp.flush();
    return { success: true, data: { category: cat, budget: budget } };
  });
}

/* ---------------------------- ACTIONS: USERS ---------------------------- */

function mtGetUsers() {
  const sheet = mtUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { success: true, data: [] };

  const values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  const list = values
    .filter((r) => r[0])
    .map((r) => ({
      id: String(r[0]),
      name: String(r[1] || ''),
      email: String(r[2] || ''),
      createdAt: String(r[4] || ''),
    }));

  return { success: true, data: list };
}

function mtCreateUser(p) {
  if (!p || !p.email) return { success: false, message: 'Email wajib diisi.' };
  if (!p.password || String(p.password).length < 4) {
    return { success: false, message: 'Password minimal 4 karakter.' };
  }

  return mtWithLock_(() => {
    const sheet = mtUsersSheet_();
    const id = 'usr-' + Date.now().toString(36);
    const name = String(p.name || p.email);
    const email = String(p.email);
    const password = String(p.password);
    const createdAt = new Date().toISOString();

    sheet.appendRow([id, name, email, password, createdAt]);
    SpreadsheetApp.flush();

    return {
      success: true,
      data: { id: id, name: name, email: email, createdAt: createdAt },
    };
  });
}

/**
 * ACTION: register — daftar akun baru (validasi email unik + format).
 * Append-only: memanggil mtCreateUser bila valid.
 */
function mtRegister(p) {
  if (!p) return { success: false, message: 'Payload kosong' };

  const name = String(p.name || '').trim();
  const email = String(p.email || '').trim();
  const password = String(p.password || '');

  if (!name) return { success: false, message: 'Nama wajib diisi.' };
  if (!email) return { success: false, message: 'Email wajib diisi.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, message: 'Format email tidak valid.' };
  }
  if (password.length < 4) {
    return { success: false, message: 'Kata sandi minimal 4 karakter.' };
  }

  // Cek email sudah terdaftar?
  const sheet = mtUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const values = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
    for (let i = 0; i < values.length; i++) {
      if (String(values[i][2]).trim().toLowerCase() === email.toLowerCase()) {
        return { success: false, message: 'Email sudah terdaftar. Silakan masuk.' };
      }
    }
  }

  return mtCreateUser({ name: name, email: email, password: password });
}

function mtDeleteUser(p) {
  if (!p || !p.id) return { success: false, message: 'ID user wajib diisi.' };

  return mtWithLock_(() => {
    const sheet = mtUsersSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return { success: false, message: 'User tidak ditemukan' };

    const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < values.length; i++) {
      if (String(values[i][0]) === String(p.id)) {
        sheet.deleteRow(i + 2);
        SpreadsheetApp.flush();
        return { success: true, data: { id: String(p.id) } };
      }
    }
    return { success: false, message: 'User tidak ditemukan' };
  });
}

/* ---------------------------- UTIL (jalankan manual dari editor GAS) ---------------------------- */

/**
 * Isi database dengan data contoh — jalankan sekali dari editor GAS
 * untuk menguji FE dengan USE_MOCK = false.
 */
function mtSeedSampleData() {
  const samples = [
    ['Netflix', 'Langganan', 86000, 'out', '2026-11-25', 'Netflix monthly subscription payment'],
    ['Starbucks', 'Makan & Minum', 45000, 'out', '2026-11-24', 'Caramel Latte'],
    ['Uber', 'Transportasi', 35000, 'out', '2026-11-24', 'Perjalanan ke kantor'],
    ['Amazon', 'Belanja', 125000, 'out', '2026-11-23', 'Elektronik'],
    ['Gaji Freelance', 'Gaji', 2500000, 'in', '2026-11-22', 'Proyek desain'],
    ['Grab', 'Transportasi', 28000, 'out', '2026-11-22', 'Ojek online'],
    ['Tokopedia', 'Belanja', 210000, 'out', '2026-11-21', 'Belanja bulanan'],
    ['Spotify', 'Langganan', 55000, 'out', '2026-11-20', 'Premium plan'],
  ];

  return mtWithLock_(() => {
    const sheet = mtSheet_();
    samples.forEach((s) => {
      sheet.appendRow([mtNewId_(), s[4], s[0], s[2], s[1], s[5], s[3]]);
    });
    SpreadsheetApp.flush();
    return { success: true, data: { seeded: samples.length } };
  });
}

/**
 * Lupakan spreadsheet yang tersimpan sehingga run berikutnya
 * membuat database baru. Tidak menghapus file lama di Drive.
 */
function mtResetDatabaseBinding() {
  PropertiesService.getScriptProperties().deleteProperty('MT_SPREADSHEET_ID');
  return { success: true, data: { unbound: true } };
}
