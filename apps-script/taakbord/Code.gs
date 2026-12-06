/**
 * Agri Bekker Taakbord – die brug tussen die app en hierdie Google Sheet.
 * Plak hierdie hele lêer in Extensions › Apps Script (vervang alles wat daar staan).
 * Kies dan bo-aan die funksie "opstel" en druk Run (een keer).
 * Daarna: Deploy › New deployment › Web app › Execute as: Me › Who has access: Anyone.
 */

const TABS = {
  Werkers:    ['id','naam','kleur','rol','pin','sien_probleme','sleutel','aktief'],
  Take:       ['id','datum','werker_id','ikoon','wat','plek','dringend','klaar','klaar_om','foto','video','stem','leer','geskep_deur','geskep_om'],
  Boodskappe: ['id','soort','deur','om','tipe','bedrag','stem','foto','video','leer','teks','plek','status','goedgekeur'],
  Antwoorde:  ['id','boodskap_id','om','uitspraak','stem','foto','video','leer','teks'],
  Winkel:     ['datum','werker_id','bedrag','items'],
  Kennisgewings: ['id','om','deur','teks','stem','foto','leer','vir','tot','aktief'],
  Notas:      ['id','om','deur','titel','teks','stem','foto','video','leer','vir','geldig','dag','aktief'],
  Gesien:     ['item_id','werker_id','om','dag']
};
const MEDIA_FOLDER = 'Taakbord media';
const TZ = 'Africa/Johannesburg';

/* ---------- Een keer: maak die tabs, die media-gids en die eerste mense ---------- */
function opstel() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(TABS[name]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, TABS[name].length).setFontWeight('bold');
    }
  });
  const blank = ss.getSheetByName('Sheet1') || ss.getSheetByName('Blad1');
  if (blank && ss.getSheets().length > 1) ss.deleteSheet(blank);
  folder_();
  const w = ss.getSheetByName('Werkers');
  if (w.getLastRow() === 1) {
    w.appendRow(['jaco', 'Jaco', '#5d6656', 'admin', "'1234", true, token_(), true]);
    w.appendRow(['heidi', 'Heidi', '#2f6b3a', 'bestuur', "'1111", true, token_(), true]);
    w.appendRow(['happy', 'Happy', '#b5651d', 'werker', "'2222", false, token_(), true]);
  }
  SpreadsheetApp.getUi && Logger.log('Klaar. Verander nou die PINs in die Werkers-tab of in die app se Admin.');
}

/* ---------- Web-app ingang ---------- */
function doGet() {
  return json_({ ok: true, app: 'Agri Bekker Taakbord' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    const a = req.action;
    if (a === 'mense') return json_({ ok: true, mense: rows_('Werkers').filter(w => truthy_(w.aktief)).map(w => ({ id: w.id, naam: w.naam, kleur: w.kleur })) });
    if (a === 'teken_in') return json_(signIn_(req));
    const me = auth_(req.sleutel);
    if (!me) return json_({ ok: false, fout: 'nie_ingeteken' });
    if (a === 'media') return json_(media_(req.id, me));
    lock.waitLock(20000);
    let out;
    switch (a) {
      case 'sinkroniseer': out = sync_(me, req); break;
      case 'klaar':        out = setDone_(me, req); break;
      case 'boodskap':     out = addMsg_(me, req); break;
      case 'antwoord':     out = reply_(me, req); break;
      case 'status':       out = msgStatus_(me, req); break;
      case 'take_by':      out = addTasks_(me, req); break;
      case 'taak_weg':     out = delTask_(me, req); break;
      case 'werker':       out = saveWorker_(me, req); break;
      case 'kennis_by':    out = addNotice_(me, req); break;
      case 'nota_by':      out = addNote_(me, req); break;
      case 'gesien':       out = seen_(me, req); break;
      case 'item_weg':     out = archive_(me, req); break;
      default: out = { ok: false, fout: 'onbekend' };
    }
    return json_(out);
  } catch (err) {
    return json_({ ok: false, fout: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* ---------- Aanmelding ---------- */
function signIn_(req) {
  const ws = rows_('Werkers').filter(w => truthy_(w.aktief));
  let w = null;
  if (req.qr) w = ws.find(x => String(x.sleutel) === String(req.qr));
  else w = ws.find(x => x.id === req.id && String(x.pin) === String(req.pin));
  if (!w) return { ok: false, fout: 'verkeerd' };
  return { ok: true, sleutel: w.sleutel, ek: pub_(w) };
}
function auth_(t) {
  if (!t) return null;
  return rows_('Werkers').find(w => String(w.sleutel) === String(t) && truthy_(w.aktief)) || null;
}
const isAdmin_ = me => me.rol === 'admin';
const isBoss_ = me => me.rol === 'admin' || me.rol === 'bestuur';
const seesProbs_ = me => isAdmin_(me) || truthy_(me.sien_probleme);
function pub_(w) { return { id: w.id, naam: w.naam, kleur: w.kleur, rol: w.rol, sien_probleme: truthy_(w.sien_probleme) }; }

/* ---------- Alles wat die app nodig het ---------- */
function sync_(me, req) {
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const month = (req.maand || today.slice(0, 7));
  const boss = isBoss_(me);
  let take = rows_('Take').map(fixTask_);
  if (boss) take = take.filter(t => t.datum.slice(0, 7) === month || !t.klaar);
  else take = take.filter(t => t.werker_id === me.id && (t.datum === (req.dag || today) || (!t.klaar && t.datum < today)));
  let bs = rows_('Boodskappe').map(fixMsg_);
  bs = bs.filter(b => b.deur === me.id || (b.soort === 'vra' && isAdmin_(me)) || (b.soort !== 'vra' && seesProbs_(me)));
  const ids = {}; bs.forEach(b => ids[b.id] = 1);
  const ant = rows_('Antwoorde').filter(r => ids[r.boodskap_id]).map(r => ({ id: r.id, boodskap_id: r.boodskap_id, om: str_(r.om), uitspraak: r.uitspraak, stem: r.stem, foto: r.foto, video: r.video, leer: r.leer, teks: r.teks }));
  // Winkeltotaal: sedert die laaste afsluiting in die winkel-app (tab WinkelAfsluit), anders hierdie maand.
  const afsl = {}; let winkelVanaf = '';
  if (sheet_('WinkelAfsluit')) rows_('WinkelAfsluit').forEach(r => { const d = dstr_(r.tot_datum); if (!afsl[r.werker_id] || d > afsl[r.werker_id]) afsl[r.werker_id] = d; });
  const laaste = (afsl.almal || '') > (afsl[me.id] || '') ? afsl.almal : (afsl[me.id] || '');
  if (laaste) { const p = laaste.split('-').map(Number); winkelVanaf = Utilities.formatDate(new Date(p[0], p[1] - 1, p[2] + 1, 12), TZ, 'yyyy-MM-dd'); }
  const winkel = rows_('Winkel').map(r => ({ datum: dstr_(r.datum), werker_id: r.werker_id, bedrag: Number(r.bedrag) || 0, items: r.items }))
    .filter(r => isAdmin_(me) ? r.datum.slice(0, 7) === month : (r.werker_id === me.id && (winkelVanaf ? r.datum >= winkelVanaf : r.datum.slice(0, 7) === month)));
  const mense = rows_('Werkers').filter(w => truthy_(w.aktief) || isAdmin_(me)).map(w => {
    const p = pub_(w); if (isAdmin_(me)) { p.pin = String(w.pin); p.sleutel = w.sleutel; p.aktief = truthy_(w.aktief); } return p; });
  const forMe = v => { const l = String(v || 'almal').split(','); return l.indexOf('almal') >= 0 || l.indexOf(me.id) >= 0; };
  const gesien = rows_('Gesien').map(g => ({ item_id: g.item_id, werker_id: g.werker_id, om: str_(g.om), dag: dstr_(g.dag) }));
  const kennis = rows_('Kennisgewings').filter(k => truthy_(k.aktief) && (!k.tot || dstr_(k.tot) >= today) && (boss || forMe(k.vir)))
    .map(k => ({ id: k.id, om: str_(k.om), deur: k.deur, teks: k.teks, stem: k.stem, foto: k.foto, leer: k.leer, vir: String(k.vir || 'almal'), tot: k.tot ? dstr_(k.tot) : '' })).slice(-40);
  const notas = rows_('Notas').filter(n => truthy_(n.aktief)).map(n => ({ id: n.id, om: str_(n.om), deur: n.deur, titel: n.titel, teks: n.teks, stem: n.stem, foto: n.foto, video: n.video, leer: n.leer, vir: String(n.vir || 'almal'), geldig: n.geldig || 'altyd', dag: dstr_(n.dag) }))
    .filter(n => (n.geldig !== 'vandag' || n.dag === today) && (isAdmin_(me) || n.deur === me.id || (n.vir !== 'jaco' && (boss || forMe(n.vir))))).slice(-100);
  const ids2 = {}; kennis.concat(notas).forEach(x => ids2[x.id] = 1);
  return { ok: true, ek: pub_(me), vandag: today, winkel_vanaf: winkelVanaf, take, boodskappe: bs.slice(-300), antwoorde: ant, winkel, mense, kennis, notas,
    gesien: gesien.filter(g => ids2[g.item_id] && (boss || g.werker_id === me.id)) };
}

function setDone_(me, req) {
  const sh = sheet_('Take'), r = findRow_(sh, req.id);
  if (!r) return { ok: false, fout: 'nie_gevind' };
  const t = rowObj_(sh, r);
  if (t.werker_id !== me.id && !isBoss_(me)) return { ok: false, fout: 'nie_toegelaat' };
  setCells_(sh, r, { klaar: !!req.klaar, klaar_om: req.klaar ? now_() : '' });
  if (req.foto) setCells_(sh, r, { foto: save_(req.foto, 'taak-' + req.id) });
  return { ok: true };
}

function addMsg_(me, req) {
  const soort = ['probleem', 'goed', 'vra'].indexOf(req.soort) >= 0 ? req.soort : 'probleem';
  const id = 'b' + Date.now() + Math.floor(Math.random() * 1000);
  sheet_('Boodskappe').appendRow([id, soort, me.id, now_(), req.tipe || '', req.bedrag || '',
    up_(req.stem, id + '-stem'), up_(req.foto, id + '-foto'), up_(req.video, id + '-video'), up_(req.leer, id + '-leer'),
    req.teks || '', req.plek || '', 'nuut']);
  return { ok: true, id };
}

function reply_(me, req) {
  const sh = sheet_('Boodskappe'), r = findRow_(sh, req.boodskap_id);
  if (!r) return { ok: false, fout: 'nie_gevind' };
  const b = rowObj_(sh, r);
  if (b.soort === 'vra' ? !isAdmin_(me) : !seesProbs_(me)) return { ok: false, fout: 'nie_toegelaat' };
  const id = 'a' + Date.now();
  sheet_('Antwoorde').appendRow([id, b.id, now_(), req.uitspraak || '', up_(req.stem, id + '-stem'), up_(req.foto, id + '-foto'), up_(req.video, id + '-video'), up_(req.leer, id + '-leer'), req.teks || '']);
  setCells_(sh, r, { status: req.uitspraak || 'beantwoord' });
  // Voorskot goedgekeur met 'n (moontlik kleiner) bedrag: die winkel-app lees dit uit 'goedgekeur'.
  if (b.soort === 'vra' && req.uitspraak === 'ja' && /voorskot/i.test(String(b.tipe))) {
    const v = Number(String(req.bedrag || b.bedrag || '').replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
    if (v > 0) { ensureCol_(sh, 'goedgekeur'); setCells_(sh, r, { goedgekeur: v }); }
  }
  return { ok: true };
}

function msgStatus_(me, req) {
  const sh = sheet_('Boodskappe'), r = findRow_(sh, req.id);
  if (!r) return { ok: false };
  const b = rowObj_(sh, r);
  if (b.soort === 'vra' ? !isAdmin_(me) : !seesProbs_(me)) return { ok: false, fout: 'nie_toegelaat' };
  setCells_(sh, r, { status: req.status });
  return { ok: true };
}

function addTasks_(me, req) {
  if (!isBoss_(me)) return { ok: false, fout: 'nie_toegelaat' };
  const sh = sheet_('Take');
  const m = req.media || {};
  const foto = up_(m.foto, 'taak-foto'), video = up_(m.video, 'taak-video'), stem = up_(m.stem, 'taak-stem'), leer = up_(m.leer, 'taak-leer');
  const rows = (req.take || []).slice(0, 200).map((t, i) => ['t' + Date.now() + i, t.datum, t.werker_id, t.ikoon, t.wat, t.plek || '', !!t.dringend, false, '', foto, video, stem, leer, me.id, now_()]);
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  return { ok: true, getal: rows.length };
}

function delTask_(me, req) {
  if (!isBoss_(me)) return { ok: false, fout: 'nie_toegelaat' };
  const sh = sheet_('Take'), r = findRow_(sh, req.id);
  if (r) sh.deleteRow(r);
  return { ok: true };
}

function saveWorker_(me, req) {
  if (!isAdmin_(me)) return { ok: false, fout: 'nie_toegelaat' };
  const sh = sheet_('Werkers'), w = req.werker || {};
  if (!w.id) {
    const id = 'w' + Date.now();
    sh.appendRow([id, w.naam || 'Nuwe werker', w.kleur || '#2d7d7a', 'werker', "'" + (w.pin || randPin_()), false, token_(), true]);
    return { ok: true, id };
  }
  const r = findRow_(sh, w.id);
  if (!r) return { ok: false, fout: 'nie_gevind' };
  const ch = {};
  ['naam', 'kleur', 'rol', 'sien_probleme', 'aktief'].forEach(k => { if (k in w) ch[k] = w[k]; });
  if ('pin' in w) ch.pin = "'" + w.pin;
  if (w.nuwe_sleutel) ch.sleutel = token_();
  if (w.id === me.id) { delete ch.rol; delete ch.aktief; }
  setCells_(sh, r, ch);
  return { ok: true };
}

/* ---------- Kennisgewings en notas ---------- */
function addNotice_(me, req) {
  if (!isBoss_(me)) return { ok: false, fout: 'nie_toegelaat' };
  const id = 'k' + Date.now();
  const dae = Math.max(1, Math.min(60, Number(req.dae) || 1));
  const end = new Date(); end.setDate(end.getDate() + dae - 1);
  sheet_('Kennisgewings').appendRow([id, now_(), me.id, req.teks || '', up_(req.stem, id + '-stem'), up_(req.foto, id + '-foto'), up_(req.leer, id + '-leer'), (req.vir || ['almal']).join(','), Utilities.formatDate(end, TZ, 'yyyy-MM-dd'), true]);
  return { ok: true, id };
}
function addNote_(me, req) {
  const boss = isBoss_(me), id = 'n' + Date.now();
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const vir = boss ? (req.vir || ['almal']).join(',') : 'jaco';
  const geldig = boss ? (['vandag', 'daagliks', 'altyd'].indexOf(req.geldig) >= 0 ? req.geldig : 'altyd') : 'altyd';
  sheet_('Notas').appendRow([id, now_(), me.id, req.titel || '', req.teks || '', up_(req.stem, id + '-stem'), up_(req.foto, id + '-foto'), up_(req.video, id + '-video'), up_(req.leer, id + '-leer'), vir, geldig, today, true]);
  return { ok: true, id };
}
function seen_(me, req) {
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const dag = req.daagliks ? today : '';
  const already = rows_('Gesien').some(g => g.item_id === req.id && g.werker_id === me.id && dstr_(g.dag || '') === dag);
  if (!already) sheet_('Gesien').appendRow([req.id, me.id, now_(), dag]);
  return { ok: true };
}
function archive_(me, req) {
  const tab = String(req.id).charAt(0) === 'k' ? 'Kennisgewings' : 'Notas';
  const sh = sheet_(tab), r = findRow_(sh, req.id);
  if (!r) return { ok: false };
  const o = rowObj_(sh, r);
  if (!isBoss_(me) && o.deur !== me.id) return { ok: false, fout: 'nie_toegelaat' };
  setCells_(sh, r, { aktief: false });
  return { ok: true };
}

/* ---------- Media in jou Drive ---------- */
// Nuwe lêer (data:...) word gestoor; 'n bestaande Drive-id (bv. van 'n probleem na 'n taak) word net hergebruik.
function up_(v, name) { if (!v) return ''; return String(v).indexOf('data:') === 0 ? save_(v, name) : String(v); }
function folder_() {
  const it = DriveApp.getFoldersByName(MEDIA_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(MEDIA_FOLDER);
}
function save_(dataUrl, name) {
  const m = String(dataUrl).match(/^data:([^;]+);base64,(.*)$/);
  if (!m) return '';
  const ext = (m[1].split('/')[1] || 'bin').split(';')[0];
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name + '-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmm') + '.' + ext);
  return folder_().createFile(blob).getId();
}
function media_(id, me) {
  if (!id) return { ok: false };
  const f = DriveApp.getFileById(id);
  const b = f.getBlob();
  return { ok: true, data: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) };
}

/* ---------- Hulpies ---------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet_(n) { return SpreadsheetApp.getActive().getSheetByName(n); }
function rows_(n) {
  const sh = sheet_(n); const v = sh.getDataRange().getValues(); const h = v.shift();
  return v.filter(r => r[0] !== '').map(r => { const o = {}; h.forEach((k, i) => o[k] = r[i]); return o; });
}
function findRow_(sh, id) {
  const col = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  for (let i = 1; i < col.length; i++) if (String(col[i][0]) === String(id)) return i + 1;
  return 0;
}
function rowObj_(sh, r) {
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], v = sh.getRange(r, 1, 1, h.length).getValues()[0];
  const o = {}; h.forEach((k, i) => o[k] = v[i]); return o;
}
function ensureCol_(sh, name) {
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  if (h.indexOf(name) < 0) sh.getRange(1, h.length + 1).setValue(name).setFontWeight('bold');
}
function setCells_(sh, r, ch) {
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  Object.keys(ch).forEach(k => { const c = h.indexOf(k); if (c >= 0) sh.getRange(r, c + 1).setValue(ch[k]); });
}
function fixTask_(t) {
  return { id: t.id, datum: dstr_(t.datum), werker_id: t.werker_id, ikoon: t.ikoon, wat: t.wat, plek: t.plek, dringend: truthy_(t.dringend), klaar: truthy_(t.klaar), foto: t.foto, video: t.video, stem: t.stem, leer: t.leer };
}
function fixMsg_(b) {
  return { id: b.id, soort: b.soort, deur: b.deur, om: str_(b.om), tipe: b.tipe, bedrag: b.bedrag, goedgekeur: b.goedgekeur == null ? '' : b.goedgekeur, stem: b.stem, foto: b.foto, video: b.video, leer: b.leer, teks: b.teks, plek: b.plek, status: b.status };
}
function dstr_(d) { return d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : String(d).slice(0, 10); }
function str_(d) { return d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm') : String(d); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function truthy_(v) { return v === true || String(v).toUpperCase() === 'TRUE' || v === 1 || v === '1' || String(v).toLowerCase() === 'ja'; }
function token_() { return Utilities.getUuid().replace(/-/g, ''); }
function randPin_() { return String(Math.floor(1000 + Math.random() * 9000)); }
