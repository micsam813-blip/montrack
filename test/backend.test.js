/* Harness QC backend: menstub service GAS lalu mengeksekusi Code.gs sungguhan. */
const fs = require('fs');
const path = require('path');

/* ---------- Stub Google Apps Script services ---------- */
const propStore = {};
const PropertiesService = {
  getScriptProperties: () => ({
    getProperty: (k) => (k in propStore ? propStore[k] : null),
    setProperty: (k, v) => { propStore[k] = String(v); },
    deleteProperty: (k) => { delete propStore[k]; },
  }),
};

class FakeSheet {
  constructor(name) { this.name = name; this.rows = []; }
  getLastRow() { return this.rows.length; }
  appendRow(r) { this.rows.push(r.slice()); return true; }
  deleteRow(idx) { this.rows.splice(idx - 1, 1); return true; }
  deleteRows(start, count) { this.rows.splice(start - 1, count); return true; }
  getRange(row, col, numRows, numCols) {
    const self = this;
    return {
      getValues() {
        const out = [];
        for (let i = 0; i < numRows; i++) {
          const r = self.rows[row - 1 + i] || [];
          out.push(r.slice(col - 1, col - 1 + numCols));
        }
        return out;
      },
      setValues(vals) { vals.forEach((v, i) => { self.rows[row - 1 + i] = v.slice(); }); return this; },
      setFontWeight() { return this; },
    };
  }
}
class FakeSpreadsheet {
  constructor(name) { this.name = name; this.sheets = {}; this._id = null; }
  getId() { return this._id; }
  getSheetByName(n) { return this.sheets[n] || null; }
  insertSheet(n) { this.sheets[n] = new FakeSheet(n); return this.sheets[n]; }
}
const ssRegistry = {};
const SpreadsheetApp = {
  create(name) {
    const ss = new FakeSpreadsheet(name);
    const id = 'ss-' + Object.keys(ssRegistry).length;
    ss._id = id;
    ssRegistry[id] = ss;
    return ss;
  },
  openById(id) {
    if (!(id in ssRegistry)) throw new Error('Spreadsheet not found: ' + id);
    return ssRegistry[id];
  },
  flush() {},
};
const LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
const ContentService = {
  MimeType: { JSON: 'application/json' },
  createTextOutput: (s) => ({ _c: s, setMimeType() { return this; }, getContent() { return this._c; } }),
};

/* ---------- Load Code.gs ---------- */
const src = fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8');
const factory = new Function(
  'ContentService', 'SpreadsheetApp', 'PropertiesService', 'LockService',
  src + '\nreturn { doPost, doGet, mtSeedSampleData, MT };'
);
const api = factory(ContentService, SpreadsheetApp, PropertiesService, LockService);

/* ---------- Helpers ---------- */
const call = (action, payload, key = 'montrack-secret-key') => {
  const res = api.doPost({ postData: { contents: JSON.stringify({ action, apiKey: key, payload: payload || {} }) } });
  return JSON.parse(res.getContent());
};
const callGet = (qs) => JSON.parse(api.doGet({ parameter: qs }).getContent());
const callRaw = (body) => JSON.parse(api.doPost({ postData: { contents: body } }).getContent());

let pass = 0, fail = 0;
const ok = (label, cond, extra) => {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { fail++; console.log('  FAIL ' + label + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); }
};

const KEY = 'montrack-secret-key';

console.log('\n=== 1. Health check & keamanan ===');
const health = callGet({});
ok('GET tanpa action -> status ok', health.success && health.data.status === 'ok', health);
ok('GET tanpa action tanpa API key tetap lolos', health.data.app === 'Montrack');
const noKey = call('getTransactions', {}, 'salah');
ok('API key salah -> ditolak', noKey.success === false && /API Key/.test(noKey.message), noKey);
const badAction = call('tidakAda', {}, KEY);
ok('aksi tak dikenal -> ditolak', badAction.success === false, badAction);

console.log('\n=== 2. Bentuk respons (kontrak FE) ===');
const empty = call('getTransactions', {}, KEY);
ok('punya field success/data/message', 'success' in empty && 'data' in empty && 'message' in empty, empty);
ok('getTransactions awal kosong', empty.success && Array.isArray(empty.data) && empty.data.length === 0, empty);

console.log('\n=== 3. createTransaction ===');
const tx1 = call('createTransaction', { title: 'Netflix', amount: 86000, category: 'Langganan', date: '2026-11-25', note: 'sub', type: 'out' }, KEY);
ok('sukses + punya id', tx1.success && !!tx1.data.id, tx1);
const tx2 = call('createTransaction', { title: 'Gaji', amount: 2500000, category: 'Gaji', date: '2026-11-22', note: '', type: 'in' }, KEY);
ok('transaksi kedua dibuat', tx2.success, tx2);

console.log('\n=== 4. Validasi input ===');
ok('amount 0 -> ditolak', call('createTransaction', { title: 'X', amount: 0, category: 'Lainnya', date: '2026-11-25', type: 'out' }, KEY).success === false);
ok('title kosong -> ditolak', call('createTransaction', { title: '', amount: 1000, category: 'Lainnya', date: '2026-11-25', type: 'out' }, KEY).success === false);
ok('type tak valid -> ditolak', call('createTransaction', { title: 'X', amount: 1000, category: 'Lainnya', date: '2026-11-25', type: 'oops' }, KEY).success === false);
ok('id kosong update -> ditolak', call('updateTransaction', { id: '', data: { amount: 1 } }, KEY).success === false);

console.log('\n=== 5. getTransactions (urut tanggal terbaru) ===');
const list = call('getTransactions', {}, KEY);
ok('2 transaksi', list.data.length === 2, list);
ok('urut tanggal desc (25 sebelum 22)', list.data[0].date > list.data[1].date, list.data);
ok('_row bocor ke respons?', !('_row' in list.data[0]), list.data[0]);
ok('field sesuai FE (id,date,title,amount,category,note,type)',
  JSON.stringify(Object.keys(list.data[0]).sort()) === JSON.stringify(['amount','category','date','id','note','title','type']), Object.keys(list.data[0]));

console.log('\n=== 6. getSummary ===');
const sum = call('getSummary', {}, KEY);
ok('totalOut 86000', sum.data.totalOut === 86000, sum);
ok('totalIn 2500000', sum.data.totalIn === 2500000, sum);
ok('balance = in - out', sum.data.balance === 2414000, sum);

console.log('\n=== 7. updateTransaction ===');
const upd = call('updateTransaction', { id: tx1.data.id, data: { title: 'Netflix Premium', amount: 90000, category: 'Langganan', date: '2026-11-25', note: 'baru', type: 'out' } }, KEY);
ok('update sukses', upd.success && upd.data.title === 'Netflix Premium' && upd.data.amount === 90000, upd);
const sum2 = call('getSummary', {}, KEY);
ok('summary ikut berubah (90000)', sum2.data.totalOut === 90000, sum2);
ok('update id tak ada -> ditolak', call('updateTransaction', { id: 'tidak-ada', data: { title: 'x', amount: 1, category: 'c', date: '2026-01-01', type: 'out' } }, KEY).success === false);

console.log('\n=== 8. deleteTransaction ===');
const del = call('deleteTransaction', { id: tx2.data.id }, KEY);
ok('hapus sukses + balikin id', del.success && del.data.id === tx2.data.id, del);
ok('sisa 1 transaksi', call('getTransactions', {}, KEY).data.length === 1);
ok('hapus id tak ada -> ditolak', call('deleteTransaction', { id: 'tidak-ada' }, KEY).success === false);

console.log('\n=== 9. resetTransactions (halaman Pengaturan) ===');
const beforeReset = call('getTransactions', {}, KEY).data.length;
call('createTransaction', { title: 'A', amount: 1000, category: 'Lainnya', date: '2026-11-20', type: 'out' }, KEY);
call('createTransaction', { title: 'B', amount: 2000, category: 'Lainnya', date: '2026-11-21', type: 'out' }, KEY);
const reset = call('resetTransactions', {}, KEY);
ok('cleared = jumlah baris sebelum reset', reset.success && reset.data.cleared === beforeReset + 2, { beforeReset, reset });
ok('daftar kosong setelah reset', call('getTransactions', {}, KEY).data.length === 0);
ok('balance 0 setelah reset', call('getSummary', {}, KEY).data.balance === 0);
const reset2 = call('resetTransactions', {}, KEY);
ok('reset saat sudah kosong -> cleared 0', reset2.data.cleared === 0, reset2);

console.log('\n=== 10. login ===');
const lg = call('login', { email: 'julie@email.com', password: 'password123' }, KEY);
ok('login valid -> name = email yang dipakai', lg.success && lg.data.name === 'julie@email.com' && lg.data.email === 'julie@email.com', lg);
ok('sandi < 4 -> ditolak', call('login', { email: 'a@b.com', password: '12' }, KEY).success === false);
ok('email tanpa @ -> ditolak', call('login', { email: 'bukanemail', password: 'password' }, KEY).success === false);
ok('email kosong -> ditolak', call('login', { email: '', password: 'password' }, KEY).success === false);
const lg2 = call('login', { email: 'john.doe_x@mail.co.id', password: 'rahasia' }, KEY);
ok('name selalu = email (bukan diturunkan)', lg2.data.name === 'john.doe_x@mail.co.id' && lg2.data.email === 'john.doe_x@mail.co.id', lg2);
ok('name & email selalu sama', (() => { const r = call('login', { email: 'user@domain.com', password: 'abcd' }, KEY); return r.data.name === r.data.email; })());

console.log('\n=== 11. doGet (cadangan bila 302 -> GET) ===');
const g1 = callGet({ action: 'getTransactions', apiKey: KEY });
ok('GET action tanpa payload', g1.success && Array.isArray(g1.data), g1);
const g2 = callGet({ action: 'createTransaction', apiKey: KEY, payload: JSON.stringify({ title: 'ViaGET', amount: 5000, category: 'Lainnya', date: '2026-11-19', type: 'out' }) });
ok('GET dengan payload JSON', g2.success && g2.data.title === 'ViaGET', g2);
ok('GET payload rusak -> error rapi', callGet({ action: 'createTransaction', apiKey: KEY, payload: '{oops' }).success === false);
ok('GET api key salah -> ditolak', callGet({ action: 'getTransactions', apiKey: 'x' }).success === false);

console.log('\n=== 12. doPost dengan body rusak ===');
const broken = callRaw('{"action": ');
ok('body JSON rusak -> {success:false} bukan throw', broken.success === false && !!broken.message, broken);
const noBody = callRaw('');
ok('body kosong -> health check', noBody.success === true && noBody.data.status === 'ok', noBody);

console.log('\n=== 13. Seed manual ===');
call('resetTransactions', {}, KEY);           // bersihkan dulu agar deterministik
const seed = api.mtSeedSampleData();
ok('seed sukses 8 baris', seed.success && seed.data.seeded === 8, seed);
ok('getTransactions baca 8 baris', call('getTransactions', {}, KEY).data.length === 8, call('getTransactions', {}, KEY).data.length);
ok('summary seed konsisten', (() => { const s = call('getSummary', {}, KEY).data; return s.balance === s.totalIn - s.totalOut; })());

console.log('\n=== 14. Persistensi spreadsheet (ID di Script Properties) ===');
ok('MT_SPREADSHEET_ID tersimpan', !!propStore.MT_SPREADSHEET_ID, propStore);

console.log('\n----------------------------------------');
console.log(`HASIL: ${pass} lulus, ${fail} gagal`);
console.log('----------------------------------------\n');
process.exit(fail ? 1 : 0);
