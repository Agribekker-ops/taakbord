// Klein nagemaakte Google Apps Script-omgewing om Code.gs in Node te toets.
process.env.TZ = 'Africa/Johannesburg';
const vm = require('vm'), fs = require('fs'), crypto = require('crypto');

function conv(v) {
  if (typeof v !== 'string') return v;
  if (v.charAt(0) === "'") return v.slice(1);
  if (/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(v)) { const [d, t] = v.split(' '); const [y, m, dd] = d.split('-').map(Number); const [h, mi] = (t || '0:0').split(':').map(Number); return new Date(y, m - 1, dd, h, mi); }
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}
class Range {
  constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr: nr || 1, nc: nc || 1 }); }
  getValues() { const out = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) { const rr = this.sh.d[this.r - 1 + i] || []; const v = rr[this.c - 1 + j]; row.push(v === undefined ? '' : v); } out.push(row); } return out; }
  setValues(v) { v.forEach((row, i) => row.forEach((x, j) => this.sh.set(this.r + i, this.c + j, x))); return this; }
  setValue(x) { this.sh.set(this.r, this.c, x); return this; }
  setFontWeight() { return this; }
}
class Sheet {
  constructor(name) { this.name = name; this.d = []; }
  set(r, c, x) { while (this.d.length < r) this.d.push([]); const row = this.d[r - 1]; while (row.length < c) row.push(''); row[c - 1] = conv(x); }
  appendRow(a) { const r = this.getLastRow() + 1; a.forEach((x, j) => this.set(r, j + 1, x)); }
  getLastRow() { let n = this.d.length; while (n > 0 && this.d[n - 1].every(x => x === '')) n--; return n; }
  getLastColumn() { return Math.max(0, ...this.d.map(r => r.length)); }
  getRange(r, c, nr, nc) { return new Range(this, r, c, nr, nc); }
  getDataRange() { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  setFrozenRows() {}
  getName() { return this.name; }
}
class SS {
  constructor(id) { this.id = id; this.sheets = []; }
  getSheetByName(n) { return this.sheets.find(s => s.name === n) || null; }
  insertSheet(n) { const s = new Sheet(n); this.sheets.push(s); return s; }
  deleteSheet(s) { this.sheets = this.sheets.filter(x => x !== s); }
  getSheets() { return this.sheets; }
  getId() { return this.id; }
}
const pad = n => String(n).padStart(2, '0');
function makeGlobals(active, book) {
  const triggers = [];
  return {
    SpreadsheetApp: { getActive: () => active, openById: id => { if (!book[id]) throw new Error('geen toegang ' + id); return book[id]; }, getUi: null },
    Utilities: {
      formatDate: (d, tz, f) => f.replace('yyyy', d.getFullYear()).replace('MM', pad(d.getMonth() + 1)).replace('dd', pad(d.getDate())).replace('HH', pad(d.getHours())).replace('mm', pad(d.getMinutes())),
      getUuid: () => crypto.randomUUID(),
      base64Decode: s => Buffer.from(s, 'base64'), base64Encode: b => Buffer.from(b).toString('base64'),
      newBlob: () => ({})
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    ScriptApp: { getProjectTriggers: () => triggers, deleteTrigger() {}, WeekDay: { SUNDAY: 1 },
      newTrigger: n => { const t = { n, timeBased() { return t; }, everyMinutes() { return t; }, onWeekDay() { return t; }, atHour() { return t; }, create() { triggers.push({ getHandlerFunction: () => n }); return t; } }; return t; } },
    DriveApp: { getFoldersByName: () => ({ hasNext: () => false }), createFolder: () => ({ getFiles: () => ({ hasNext: () => false }), createFile: () => ({ getId: () => 'slip123' }) }), getFileById: () => ({ makeCopy() {} }) },
    Logger: { log: () => {} },
    console, Date
  };
}
function load(file, active, book) {
  const ctx = makeGlobals(active, book); vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8') + '\n;this.__x={doPost,opstel:typeof opstel!=="undefined"?opstel:null,voorskotteInvoer:typeof voorskotteInvoer!=="undefined"?voorskotteInvoer:null,maakBord:typeof maakBord!=="undefined"?maakBord:null};', ctx);
  ctx.call = (action, body) => JSON.parse(ctx.__x.doPost({ postData: { contents: JSON.stringify(Object.assign({ action }, body || {})) } }).s);
  return ctx;
}
module.exports = { SS, Sheet, load };
