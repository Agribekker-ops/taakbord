/**
 * Agri Bekker Winkel – die brug tussen die winkel-app en hierdie Google Sheet.
 * 1. Maak 'n nuwe Google Sheet "Agri Bekker Winkel". Extensions › Apps Script. Plak hierdie hele lêer (vervang alles).
 * 2. Kies bo-aan die funksie "opstel" en druk Run (een keer). Gee toestemming as Google vra.
 *    Dit maak die tabs, laai die produkte, rekeninge en kassiere, sit die werkers op die taakbord,
 *    en stel die voorskot-invoer (elke 5 min) en die weeklikse backup op.
 * 3. Deploy › New deployment › Web app › Execute as: Me › Who has access: Anyone. Kopieer die URL.
 * Later veranderinge: plak, dan Deploy › Manage deployments › (potlood) › Version: New version › Deploy.
 */

const TAAKBORD_ID = '1ZZEZan324-bYMvf-8-5a2IB4lvH_Cg3G4XpzCVgztBQ';
const TZ = 'Africa/Johannesburg';
const BACKUP_GIDS = 'Winkel backups';
const SLIP_GIDS = 'Peter Pan Kontant Kitty slips';

const TABS = {
  Kassiere:    ['id','naam','kleur','pin','backoffice','regstel','sleutel','aktief'],
  Rekeninge:   ['id','naam','soort','taakbord_id','kleur','aktief'],
  Produkte:    ['id','naam','kategorie','prys','kos','voorraad','veranderlik','soort','foto','foto_v','volgorde','aktief'],
  Verkope:     ['lyn_id','verkoop_id','om','datum','kassier','betaal','rekening_id','produk_id','naam','aantal','prys','kos','bedrag','soort','gegee','kleingeld','bron','bron_id','verwys','rede','uitbetaal','uitbetaal_om','uitbetaal_deur'],
  Aankope:     ['id','om','deur','produk_id','grootmaat_prys','hoeveelheid','kos_per_eenheid','ou_prys','nuwe_prys'],
  Tellings:    ['id','om','deur','produk_id','verwag','geteld','verskil','rede'],
  Kitty:       ['id','om','datum','deur','soort','bedrag','nota','slip_bedrag','kleingeld','slip','status'],
  Afsluitings: ['id','om','deur','rekening_id','tot_datum'],
  Instellings: ['sleutel','waarde']
};
const KLEURE = ['#2f6b3a','#b5651d','#2d7d7a','#7a4fa0','#c8372d','#d99a1e','#3a5fa0','#8a6d3b','#a03a6b','#4f7a2d','#5d6656','#1f7a99'];

const SAAD_PRODUKTE = [["2kg-maq", "2Kg Maq", "Huishoudelik", 75.0, 69.0, 0.0, false, "winkel"], ["aartappels", "Aartappels", "Kos", 100.0, 99.0, 0.0, false, "winkel"], ["achaar-1kg", "achaar 1kg", "Kos", 38.0, 35.0, 0.0, false, "winkel"], ["bake-beans", "Baked Beans", "Kos", 28.0, 22.0, -3.0, false, "winkel"], ["bb", "BB", "Ekstra", 150.0, 132.0, -4.0, false, "winkel"], ["bbq-spice", "BBQ Spice", "Kos", 22.0, 22.0, 0.0, false, "winkel"], ["beans", "Beans", "Kos", 25.0, 22.0, -6.0, false, "winkel"], ["cadbury-chocolate", "Cadbury Chocolate", "Snacks", 20.0, 18.75, -9.0, false, "winkel"], ["cash-advance", "CASH Advance", "Voorskot", 0, 0, 0, true, "voorskot"], ["chakalaka", "Chakalaka", "Kos", 30.0, 25.0, 0.0, false, "winkel"], ["champion-samp", "Champion Samp", "Kos", 19.5, 19.5, 1.0, false, "winkel"], ["chappies", "Chappies", "Snacks", 0.6, 0.4, 0, false, "winkel"], ["chicken", "Chicken", "Kos", 26.0, 21.0, -45.0, false, "winkel"], ["chillie-russians-3kg", "Chillie Russians 3Kg", "Vrieskas", 200.0, 190.0, 0.0, false, "winkel"], ["doom", "Doom", "Huishoudelik", 30.0, 25.8, 9.0, false, "winkel"], ["dragon-energy-drink", "Dragon Energy drink", "Snacks", 10.0, 7.9, 19.0, false, "winkel"], ["fruit-rolls", "Fruit rolls", "Snacks", 12.0, 10.0, -11.0, false, "winkel"], ["ginger-cakes", "Ginger Cakes(Bag)", "Snacks", 34.0, 32.0, 0.0, false, "winkel"], ["glucose-cookies", "Glucose Cookies", "Snacks", 2.0, 1.5, 44.0, false, "winkel"], ["go-slo's-100g", "Go-Slo's 100g", "Snacks", 9.0, 4.42, 77.0, false, "winkel"], ["grandpa-headache-powder", "Grandpa Headache Powder", "Ekstra", 3.0, 2.3, 11.0, false, "winkel"], ["halls", "Halls", "Snacks", 0.4, 0.27, 18.0, false, "winkel"], ["howe-noodles", "Howe Noodles", "Kos", 3.0, 3.0, 0.0, false, "winkel"], ["ice-guava", "Ice Guava", "Snacks", 6.0, 5.0, -51.0, false, "winkel"], ["imana-groen", "Imana Groen", "Kos", 12.0, 9.4, 5.0, false, "winkel"], ["imana-rooi", "Imana Rooi", "Kos", 12.0, 9.4, 10.0, false, "winkel"], ["itau-meel-25-kg", "Itau Meel 25 Kg", "Kos", 190.0, 165.0, 0.0, false, "winkel"], ["kerse", "Kerse", "Huishoudelik", 45.0, 40.0, -4.0, false, "winkel"], ["meel-25-kg", "Keyona Meel 12.5 Kg", "Kos", 90.0, 68.0, -2.0, false, "winkel"], ["keyona-meel-25-kg", "Keyona Meel 25 kg", "Kos", 180.0, 168.0, -1.0, false, "winkel"], ["koekmeel-10-kg", "KoekMeel 10 Kg", "Kos", 150.0, 145.0, -1.0, false, "winkel"], ["lemon-creams", "Lemon Creams", "Snacks", 9.0, 5.5, 25.0, false, "winkel"], ["luckey-star", "Lucky Star", "Kos", 35.0, 30.0, -1.0, false, "winkel"], ["mayonnaise", "Mayonnaise", "Kos", 34.0, 29.33, 0.0, false, "winkel"], ["melk-1-l", "Melk 1 L", "Kos", 20.0, 16.67, -10.0, false, "winkel"], ["mince", "Mince", "Vrieskas", 16.0, 13.0, -7.0, false, "winkel"], ["niknaks", "NikNaks", "Snacks", 2.0, 0.96, 50.0, false, "winkel"], ["oil-2-l", "Oil 2 L", "Kos", 70.0, 65.0, -3.0, false, "winkel"], ["onion", "Onion", "Kos", 3.0, 2.25, 79.0, false, "winkel"], ["peanuts", "Peanuts", "Snacks", 5.0, 3.27, -106.0, false, "winkel"], ["pengo-sweets", "Pengo Sweets", "Snacks", 0.3, 0.14, 4.0, false, "winkel"], ["polony", "Polony", "Kos", 12.0, 10.0, 0, false, "winkel"], ["rice", "Rice", "Kos", 22.0, 20.0, -1.0, false, "winkel"], ["rosyntjies", "Rosyntjies", "Snacks", 7.0, 5.0, 1.0, false, "winkel"], ["russians-1kg-1", "Russians 1KG", "Kos", 56.0, 54.0, 2.0, false, "winkel"], ["russians-1kg", "Russians 500g", "Vrieskas", 35.0, 27.0, -23.0, false, "winkel"], ["sauce", "Sauce", "Kos", 18.0, 15.0, 5.0, false, "winkel"], ["six-gun-spice", "Six Gun Spice", "Kos", 22.0, 20.0, 0.0, false, "winkel"], ["slide-cookies", "Slide cookies", "Snacks", 2.0, 1.5, -1.0, false, "winkel"], ["smoothies-strawberry", "Smoothies", "Snacks", 0.6, 0.38, 10.0, false, "winkel"], ["soup-sachet", "Soup sachet", "Kos", 7.0, 5.5, 7.0, false, "winkel"], ["spinach", "Spinach", "Kos", 7.0, 7.0, -5.0, false, "winkel"], ["split-peas", "Split Peas", "Kos", 25.0, 18.0, 6.0, false, "winkel"], ["stylo", "Stylo", "Snacks", 12.0, 10.0, -14.0, false, "winkel"], ["suiker-1kg", "Suiker 1Kg", "Kos", 22.0, 20.0, 6.0, false, "winkel"], ["sunlight-soap", "Sunlight Soap", "Huishoudelik", 14.0, 11.0, 0.0, false, "winkel"], ["tee", "Tee", "Kos", 35.0, 28.0, 5.0, false, "winkel"], ["toiletpapier-1", "Toiletpapier", "Huishoudelik", 16.0, 11.0, -9.0, false, "winkel"], ["twizza-2l", "Twizza 2L", "Kos", 12.0, 11.0, 30.0, false, "winkel"], ["vita", "Vita", "Snacks", 2.0, 2.0, 0.0, false, "winkel"], ["vural-caramel-milk-toffee", "Vural Caramel Milk toffee", "Snacks", 1.0, 0.73, 0.0, false, "winkel"], ["vuurhoutjies", "Vuurhoutjies", "Huishoudelik", 8.0, 6.0, -11.0, false, "winkel"], ["wors", "Wors", "Vrieskas", 16.0, 14.5, -13.0, false, "winkel"], ["yeast", "Yeast", "Kos", 2.0, 1.2, 0.0, false, "winkel"], ["krag", "Krag (elektrisiteit)", "Krag", 0, 0, 0, true, "krag"]];
const SAAD_REKENINGE = [["Leglonono", "werker"], ["Happy", "werker"], ["Thabang", "werker"], ["Kgahliso", "werker"], ["Kliprand Huis", "huis"], ["Malerato", "werker"], ["Martha", "werker"], ["Motlatsi", "werker"], ["Nini", "werker"], ["Zumba", "werker"], ["Clement", "werker"], ["April", "werker"], ["Isak", "werker"], ["Thomas", "werker"], ["Uitsig Huis", "huis"], ["Jaco Bekker", "familie"], ["Daan Bekker", "familie"], ["Clement Vrou", "werker"], ["Kate", "werker"], ["Christian", "werker"]];
const SAAD_KASSIERE = [["jaco", "Jaco", "", true, true], ["lizelle", "Lizelle", "", true, true], ["kate", "Kate", "", true, true], ["heidi", "Heidi", "", false, true], ["christian", "Christian", "", false, false], ["martha", "Martha", "", false, false]];

/* ---------- Een keer: opstel ---------- */
function opstel() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(TABS[name]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, TABS[name].length).setFontWeight('bold');
    } else TABS[name].forEach(c => ensureCol_(sh, c));
  });
  const blank = ss.getSheetByName('Sheet1') || ss.getSheetByName('Blad1');
  if (blank && ss.getSheets().length > 1) ss.deleteSheet(blank);

  const k = sheet_('Kassiere');
  if (k.getLastRow() === 1) SAAD_KASSIERE.forEach((r, i) => k.appendRow([r[0], r[1], KLEURE[i % KLEURE.length], "'" + (r[2] || randPin_()), r[3], r[4], token_(), true]));

  const p = sheet_('Produkte');
  if (p.getLastRow() === 1) {
    const rows = SAAD_PRODUKTE.map((r, i) => [r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], '', '', i + 1, true]);
    p.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }

  const rk = sheet_('Rekeninge');
  if (rk.getLastRow() === 1) {
    const tb = taakbord_();
    const tw = tb ? rowsOf_(tb.getSheetByName('Werkers')) : [];
    const wsh = tb ? tb.getSheetByName('Werkers') : null;
    SAAD_REKENINGE.forEach((r, i) => {
      const naam = r[0], soort = r[1], kleur = KLEURE[i % KLEURE.length];
      const id = slug_(naam);
      let tid = '';
      if (soort === 'werker' && wsh) {
        const found = tw.find(w => String(w.naam).trim().toLowerCase() === naam.toLowerCase());
        if (found) tid = found.id;
        else { tid = id; wsh.appendRow([tid, naam, kleur, 'werker', "'" + randPin_(), false, token_(), true]); }
      }
      rk.appendRow([id, naam, soort, tid, kleur, true]);
    });
  }

  const ins = sheet_('Instellings');
  if (ins.getLastRow() === 1) {
    ins.appendRow(['winkel_pct', 20]);
    ins.appendRow(['verdeling', JSON.stringify([['Kate', 70], ['Jaco', 20], ['Martha', 10]])]);
  }
  if (tbTab_('WinkelAfsluit') === null) {
    const tb = taakbord_();
    if (tb) { const s = tb.insertSheet('WinkelAfsluit'); s.appendRow(['werker_id', 'tot_datum']); s.setFrozenRows(1); }
  }

  ScriptApp.getProjectTriggers().forEach(t => { if (['voorskotteInvoer', 'weekBackup'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('voorskotteInvoer').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('weekBackup').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(20).create();
  Logger.log('Klaar. Kassier-PINs staan in die Kassiere-tab. Nuwe werkers se taakbord-PINs staan in die taakbord se Werkers-tab.');
}

/* ---------- Web-app ingang ---------- */
function doGet() {
  // Maak die URL in 'n blaaier oop om te sien of die winkel die taakbord kan bereik.
  const tb = taakbord_();
  return json_({ ok: true, app: 'Agri Bekker Winkel', taakbord_gekoppel: !!tb, winkel_afsluit_tab: !!tbTab_('WinkelAfsluit'), produkte: rows_('Produkte').length, rekeninge: rows_('Rekeninge').length });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    const a = req.action;
    if (a === 'kassiere') return json_({ ok: true, kassiere: rows_('Kassiere').filter(k => truthy_(k.aktief)).map(k => ({ id: k.id, naam: k.naam, kleur: k.kleur, bo: truthy_(k.backoffice) })) });
    if (a === 'teken_in') return json_(signIn_(req));
    const me = auth_(req.sleutel);
    if (!me) return json_({ ok: false, fout: 'nie_ingeteken' });
    if (a === 'fotos') return json_(fotos_(req));
    lock.waitLock(25000);
    let out;
    switch (a) {
      case 'sinkroniseer': out = sync_(me, req); break;
      case 'verkoop':      out = sell_(me, req); break;
      case 'regstel':      out = correct_(me, req); break;
      case 'uitbetaal':    out = payOut_(me, req); break;
      default:
        if (!truthy_(me.backoffice)) { out = { ok: false, fout: 'nie_toegelaat' }; break; }
        switch (a) {
          case 'bo_data':     out = boData_(me, req); break;
          case 'produk':      out = saveProduct_(me, req); break;
          case 'foto':        out = savePhoto_(me, req); break;
          case 'aankoop':     out = purchase_(me, req); break;
          case 'telling':     out = stockCount_(me, req); break;
          case 'kitty_in':    out = kittyIn_(me, req); break;
          case 'kitty_uit':   out = kittyOut_(me, req); break;
          case 'kitty_slip':  out = kittySlip_(me, req); break;
          case 'afsluit':     out = close_(me, req); break;
          case 'rekening':    out = saveAccount_(me, req); break;
          case 'kassier':     out = saveCashier_(me, req); break;
          case 'instellings': out = saveSettings_(me, req); break;
          case 'backup':      out = { ok: true, naam: weekBackup() }; break;
          default: out = { ok: false, fout: 'onbekend' };
        }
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
  const k = rows_('Kassiere').find(x => truthy_(x.aktief) && x.id === req.id && String(x.pin) === String(req.pin));
  if (!k) return { ok: false, fout: 'verkeerd' };
  return { ok: true, sleutel: k.sleutel, ek: pubK_(k) };
}
function auth_(t) {
  if (!t) return null;
  return rows_('Kassiere').find(k => String(k.sleutel) === String(t) && truthy_(k.aktief)) || null;
}
function pubK_(k) { return { id: k.id, naam: k.naam, kleur: k.kleur, bo: truthy_(k.backoffice), reg: truthy_(k.regstel) }; }

/* ---------- Sinkroniseer (toonbank) ---------- */
function sync_(me, req) {
  try { voorskotteInvoer(); } catch (x) {}
  const today = today_();
  const from = addDays_(today, -35);
  const produkte = rows_('Produkte').map(fixP_);
  const rekeninge = rows_('Rekeninge').map(r => ({ id: r.id, naam: r.naam, soort: r.soort, kleur: r.kleur, taakbord_id: r.taakbord_id, aktief: truthy_(r.aktief) }));
  const kassiere = rows_('Kassiere').map(k => { const p = pubK_(k); p.aktief = truthy_(k.aktief); if (truthy_(me.backoffice)) p.pin = String(k.pin); return p; });
  const lyne = rows_('Verkope').map(fixL_).filter(l => l.datum >= from);
  return { ok: true, ek: pubK_(me), vandag: today, produkte, rekeninge, kassiere, lyne, afsluitings: rows_('Afsluitings').map(fixA_), instellings: settings_() };
}

/* ---------- Verkoop ---------- */
function sell_(me, req) {
  const id = String(req.id || (uid_('v')));
  const sh = sheet_('Verkope');
  if (colHas_(sh, 2, id)) return { ok: true, dubbel: true };
  const betaal = req.betaal === 'rekening' ? 'rekening' : 'kontant';
  const rek = betaal === 'rekening' ? rows_('Rekeninge').find(r => r.id === req.rekening_id) : null;
  if (betaal === 'rekening' && !rek) return { ok: false, fout: 'geen_rekening' };
  const P = {}; rows_('Produkte').forEach(p => P[p.id] = p);
  const om = req.om ? String(req.om) : now_();
  const datum = om.slice(0, 10);
  const rows = [], stock = {};
  (req.lyne || []).forEach((l, i) => {
    const p = P[l.produk_id]; if (!p) return;
    const aantal = Number(l.aantal) || 0; if (!aantal) return;
    const var_ = truthy_(p.veranderlik);
    const prys = round2_(var_ ? Number(l.prys) : (l.prys != null ? Number(l.prys) : Number(p.prys)));
    const kos = round2_(p.soort === 'winkel' ? Number(p.kos) || 0 : prys);
    rows.push([id + '-' + (i + 1), id, om, datum, me.id, betaal, rek ? rek.id : '', p.id, p.naam, aantal, prys, kos, round2_(prys * aantal), p.soort || 'winkel',
      '', '', 'toonbank', '', '', '', p.soort === 'voorskot' ? true : '', p.soort === 'voorskot' ? om : '', p.soort === 'voorskot' ? me.id : '']);
    if ((p.soort || 'winkel') === 'winkel') stock[p.id] = (stock[p.id] || 0) + aantal;
  });
  if (!rows.length) return { ok: false, fout: 'leeg' };
  const tot = rows.reduce((a, r) => a + r[12], 0);
  if (betaal === 'kontant') { rows[0][14] = Number(req.gegee) || ''; rows[0][15] = req.gegee ? round2_(Number(req.gegee) - tot) : ''; }
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  adjustStock_(stock, -1);
  if (rek && rek.taakbord_id) toTaakbord_(datum, rek.taakbord_id, tot, rows.map(r => itemTxt_(r[9], r[8])).join(', '));
  return { ok: true, id, totaal: round2_(tot) };
}

/* ---------- Regstelling: haal (deel van) 'n lyn af ---------- */
function correct_(me, req) {
  const who = rows_('Kassiere').find(k => truthy_(k.aktief) && k.id === req.deur_id && String(k.pin) === String(req.pin));
  if (!who || !truthy_(who.regstel)) return { ok: false, fout: 'pin' };
  if (!String(req.rede || '').trim()) return { ok: false, fout: 'rede' };
  const all = rows_('Verkope').map(fixL_);
  const org = all.find(l => l.lyn_id === req.lyn_id);
  if (!org || org.aantal <= 0) return { ok: false, fout: 'nie_gevind' };
  const already = all.filter(l => l.verwys === org.lyn_id).reduce((a, l) => a - l.aantal, 0);
  const max = org.aantal - already;
  const n = Math.min(Number(req.aantal) || 0, max);
  if (n <= 0) return { ok: false, fout: 'reeds_reggestel' };
  const om = now_(), datum = om.slice(0, 10), id = uid_('r');
  const bedrag = round2_(-org.prys * n);
  sheet_('Verkope').appendRow([id + '-1', id, om, datum, who.id, org.betaal, org.rekening_id, org.produk_id, org.naam, -n, org.prys, org.kos, bedrag, org.soort,
    '', '', 'regstelling', '', org.lyn_id, String(req.rede).trim(), '', '', '']);
  if (org.soort === 'winkel') { const s = {}; s[org.produk_id] = n; adjustStock_(s, 1); }
  if (org.betaal === 'rekening') {
    const rek = rows_('Rekeninge').find(r => r.id === org.rekening_id);
    if (rek && rek.taakbord_id) toTaakbord_(datum, rek.taakbord_id, bedrag, 'Regstelling: ' + itemTxt_(-n, org.naam));
  }
  return { ok: true };
}

/* ---------- Voorskot uitbetaal (uit die kitty) ---------- */
function payOut_(me, req) {
  const sh = sheet_('Verkope'), r = findRow_(sh, req.lyn_id);
  if (!r) return { ok: false, fout: 'nie_gevind' };
  setCells_(sh, r, { uitbetaal: true, uitbetaal_om: now_(), uitbetaal_deur: me.id });
  return { ok: true };
}

/* ---------- Voorskotte uit die taakbord (Jaco sê Ja) ---------- */
function voorskotteInvoer() {
  const tb = taakbord_(); if (!tb) return 0;
  const bs = rowsOf_(tb.getSheetByName('Boodskappe'));
  const ant = rowsOf_(tb.getSheetByName('Antwoorde'));
  const sh = sheet_('Verkope');
  const have = {}; rows_('Verkope').forEach(l => { if (l.bron_id) have[l.bron_id] = 1; });
  const reks = rows_('Rekeninge');
  const cash = rows_('Produkte').find(p => p.soort === 'voorskot') || { id: 'cash-advance', naam: 'CASH Advance' };
  let n = 0;
  bs.filter(b => b.soort === 'vra' && /voorskot/i.test(String(b.tipe)) && String(b.status).toLowerCase() === 'ja' && !have[b.id]).forEach(b => {
    const rek = reks.find(r => r.taakbord_id === b.deur);
    const src = (b.goedgekeur !== '' && b.goedgekeur != null) ? b.goedgekeur : b.bedrag;
    const bedrag = round2_(Number(String(src).replace(/[^\d.,]/g, '').replace(',', '.')) || 0);
    if (!rek || !bedrag) return;
    const a = ant.filter(x => x.boodskap_id === b.id && String(x.uitspraak).toLowerCase() === 'ja').pop();
    const om = a ? str_(a.om) : now_(), datum = om.slice(0, 10), id = 'q' + Date.now() + n;
    sh.appendRow([id + '-1', id, om, datum, 'jaco', 'rekening', rek.id, cash.id, cash.naam, 1, bedrag, bedrag, bedrag, 'voorskot',
      '', '', 'taakbord', b.id, '', '', false, '', '']);
    toTaakbord_(datum, rek.taakbord_id, bedrag, 'Voorskot (goedgekeur)');
    have[b.id] = 1; n++;
  });
  return n;
}

/* ---------- Back office ---------- */
function boData_(me, req) {
  const van = req.van || '0000', tot = req.tot || '9999';
  const inR = d => d >= van && d <= tot;
  return { ok: true,
    lyne: rows_('Verkope').map(fixL_).filter(l => inR(l.datum) || (l.soort === 'voorskot' && !l.uitbetaal && l.aantal > 0)),
    kitty: rows_('Kitty').map(k => ({ id: k.id, om: str_(k.om), datum: dstr_(k.datum), deur: k.deur, soort: k.soort || 'in', bedrag: Number(k.bedrag) || 0, nota: k.nota,
      slip_bedrag: k.slip_bedrag === '' ? '' : Number(k.slip_bedrag), kleingeld: k.kleingeld === '' ? '' : Number(k.kleingeld), slip: k.slip || '', status: k.status || '' })),
    alle_voorskotte: rows_('Verkope').map(fixL_).filter(l => l.soort === 'voorskot').map(l => ({ bedrag: l.bedrag, aantal: l.aantal, uitbetaal: l.uitbetaal })),
    aankope: rows_('Aankope').map(x => ({ id: x.id, om: str_(x.om), deur: x.deur, produk_id: x.produk_id, grootmaat_prys: Number(x.grootmaat_prys), hoeveelheid: Number(x.hoeveelheid), kos_per_eenheid: Number(x.kos_per_eenheid), ou_prys: Number(x.ou_prys), nuwe_prys: Number(x.nuwe_prys) })).slice(-200),
    tellings: rows_('Tellings').map(x => ({ id: x.id, om: str_(x.om), deur: x.deur, produk_id: x.produk_id, verwag: Number(x.verwag), geteld: Number(x.geteld), verskil: Number(x.verskil), rede: x.rede })).slice(-300),
    afsluitings: rows_('Afsluitings').map(fixA_) };
}
function saveProduct_(me, req) {
  const p = req.produk || {}, sh = sheet_('Produkte');
  if (!p.id) {
    const id = slug_(p.naam || 'produk') + '-' + String(Date.now()).slice(-4);
    sh.appendRow([id, p.naam || 'Nuwe produk', p.kategorie || 'Kos', Number(p.prys) || 0, Number(p.kos) || 0, Number(p.voorraad) || 0, !!p.veranderlik, p.soort || 'winkel', '', '', sh.getLastRow(), true]);
    return { ok: true, id };
  }
  const r = findRow_(sh, p.id); if (!r) return { ok: false, fout: 'nie_gevind' };
  const ch = {};
  ['naam', 'kategorie', 'prys', 'kos', 'veranderlik', 'soort', 'aktief', 'volgorde'].forEach(k => { if (k in p) ch[k] = p[k]; });
  setCells_(sh, r, ch);
  return { ok: true };
}
function savePhoto_(me, req) {
  const sh = sheet_('Produkte'), r = findRow_(sh, req.id);
  if (!r) return { ok: false, fout: 'nie_gevind' };
  const d = String(req.data || '');
  if (d && (d.indexOf('data:image/') !== 0 || d.length > 49000)) return { ok: false, fout: 'te_groot' };
  setCells_(sh, r, { foto: d, foto_v: d ? String(Date.now()) : '' });
  return { ok: true };
}
function fotos_(req) {
  const want = {}; (req.ids || []).forEach(i => want[i] = 1);
  const out = {};
  rows_('Produkte').forEach(p => { if (want[p.id] && p.foto) out[p.id] = String(p.foto); });
  return { ok: true, fotos: out };
}
function purchase_(me, req) {
  const sh = sheet_('Produkte'), r = findRow_(sh, req.produk_id);
  if (!r) return { ok: false, fout: 'nie_gevind' };
  const p = rowObj_(sh, r);
  const gp = Number(req.grootmaat_prys) || 0, hv = Number(req.hoeveelheid) || 0;
  if (!gp || !hv) return { ok: false, fout: 'getalle' };
  const kpe = round2_(gp / hv);
  const nuwe = req.nuwe_prys !== '' && req.nuwe_prys != null ? round2_(Number(req.nuwe_prys)) : Number(p.prys);
  sheet_('Aankope').appendRow([uid_('a'), now_(), me.id, p.id, gp, hv, kpe, Number(p.prys), nuwe]);
  setCells_(sh, r, { kos: kpe, prys: nuwe, voorraad: (Number(p.voorraad) || 0) + hv });
  return { ok: true, kos: kpe };
}
function stockCount_(me, req) {
  const sh = sheet_('Produkte'), ts = sheet_('Tellings');
  const P = {}; rows_('Produkte').forEach(p => P[p.id] = p);
  let n = 0;
  (req.tellings || []).forEach(t => {
    const p = P[t.produk_id]; if (!p || t.geteld === '' || t.geteld == null) return;
    const verwag = Number(p.voorraad) || 0, geteld = Number(t.geteld), verskil = geteld - verwag;
    ts.appendRow(['t' + Date.now() + n, now_(), me.id, p.id, verwag, geteld, verskil, t.rede || '']);
    setCells_(sh, findRow_(sh, p.id), { voorraad: geteld });
    n++;
  });
  return { ok: true, getal: n };
}
function kittyIn_(me, req) {
  const b = round2_(Number(req.bedrag) || 0);
  if (!b) return { ok: false, fout: 'bedrag' };
  addRow_('Kitty', { id: uid_('k'), om: now_(), datum: req.datum || today_(), deur: me.id, soort: 'in', bedrag: b, nota: req.nota || '', status: 'klaar' });
  return { ok: true };
}
// Geld uit die kitty geneem om iets te betaal. Later: slip en kleingeld terug.
function kittyOut_(me, req) {
  const b = round2_(Number(req.bedrag) || 0);
  if (!b) return { ok: false, fout: 'bedrag' };
  if (!String(req.nota || '').trim()) return { ok: false, fout: 'waarvoor' };
  const id = uid_('u');
  addRow_('Kitty', { id, om: now_(), datum: req.datum || today_(), deur: me.id, soort: 'uitgawe', bedrag: b, nota: String(req.nota).trim(), status: 'oop' });
  if (req.slip_bedrag !== '' && req.slip_bedrag != null) return kittySlip_(me, { id, slip_bedrag: req.slip_bedrag, kleingeld: req.kleingeld, slip: req.slip });
  return { ok: true, id };
}
function kittySlip_(me, req) {
  const sh = sheet_('Kitty'), r = findRow_(sh, req.id);
  if (!r) return { ok: false, fout: 'nie_gevind' };
  const ch = { slip_bedrag: round2_(Number(req.slip_bedrag) || 0), kleingeld: round2_(Number(req.kleingeld) || 0), status: 'klaar' };
  if (req.slip) ch.slip = saveSlip_(req.slip, 'slip-' + req.id);
  setCells_(sh, r, ch);
  return { ok: true, id: req.id };
}
function saveSlip_(dataUrl, name) {
  const m = String(dataUrl).match(/^data:([^;]+);base64,(.*)$/);
  if (!m) return '';
  const it = DriveApp.getFoldersByName(SLIP_GIDS);
  const f = it.hasNext() ? it.next() : DriveApp.createFolder(SLIP_GIDS);
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name + '-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmm') + '.' + (m[1].split('/')[1] || 'jpg'));
  return f.createFile(blob).getId();
}
function close_(me, req) {
  const d = dstr_(req.tot_datum || today_());
  const who = req.rekening_id || 'almal';
  sheet_('Afsluitings').appendRow([uid_('s'), now_(), me.id, who, d]);
  const s = tbTab_('WinkelAfsluit');
  if (s) {
    if (who === 'almal') s.appendRow(['almal', d]);
    else { const rek = rows_('Rekeninge').find(r => r.id === who); if (rek && rek.taakbord_id) s.appendRow([rek.taakbord_id, d]); }
  }
  return { ok: true };
}
function saveAccount_(me, req) {
  const a = req.rekening || {}, sh = sheet_('Rekeninge');
  if (!a.id) {
    const id = slug_(a.naam || 'rekening') + '-' + String(Date.now()).slice(-3);
    const kleur = a.kleur || KLEURE[sh.getLastRow() % KLEURE.length];
    let tid = '';
    if ((a.soort || 'werker') === 'werker' && a.taakbord !== false) {
      const tb = taakbord_();
      if (tb) {
        const wsh = tb.getSheetByName('Werkers');
        const found = rowsOf_(wsh).find(w => String(w.naam).trim().toLowerCase() === String(a.naam).trim().toLowerCase());
        if (found) tid = found.id; else { tid = id; wsh.appendRow([tid, a.naam, kleur, 'werker', "'" + randPin_(), false, token_(), true]); }
      }
    }
    sh.appendRow([id, a.naam || 'Nuwe rekening', a.soort || 'werker', tid, kleur, true]);
    return { ok: true, id, taakbord_id: tid };
  }
  const r = findRow_(sh, a.id); if (!r) return { ok: false, fout: 'nie_gevind' };
  const ch = {}; ['naam', 'soort', 'kleur', 'aktief'].forEach(k => { if (k in a) ch[k] = a[k]; });
  setCells_(sh, r, ch);
  return { ok: true };
}
function saveCashier_(me, req) {
  const k = req.kassier || {}, sh = sheet_('Kassiere');
  if (k.pin != null && !/^\d{4,6}$/.test(String(k.pin))) return { ok: false, fout: 'pin' };
  if (!k.id) {
    const id = slug_(k.naam || 'kassier') + '-' + String(Date.now()).slice(-3);
    sh.appendRow([id, k.naam || 'Nuwe kassier', KLEURE[sh.getLastRow() % KLEURE.length], "'" + (k.pin || randPin_()), !!k.bo, !!k.reg, token_(), true]);
    return { ok: true, id };
  }
  const r = findRow_(sh, k.id); if (!r) return { ok: false, fout: 'nie_gevind' };
  const ch = {};
  if ('naam' in k) ch.naam = k.naam;
  if ('pin' in k) ch.pin = "'" + k.pin;
  if ('bo' in k) ch.backoffice = !!k.bo;
  if ('reg' in k) ch.regstel = !!k.reg;
  if ('aktief' in k) ch.aktief = !!k.aktief;
  if (k.id === me.id) { delete ch.backoffice; delete ch.aktief; }
  setCells_(sh, r, ch);
  return { ok: true };
}
function settings_() {
  const o = {}; rows_('Instellings').forEach(r => o[r.sleutel] = r.waarde);
  let ver = []; try { ver = JSON.parse(o.verdeling || '[]'); } catch (x) {}
  return { winkel_pct: Number(o.winkel_pct) || 0, verdeling: ver };
}
function saveSettings_(me, req) {
  const sh = sheet_('Instellings');
  const set = (k, v) => { const r = findRow_(sh, k); if (r) sh.getRange(r, 2).setValue(v); else sh.appendRow([k, v]); };
  if (req.winkel_pct != null) set('winkel_pct', Number(req.winkel_pct) || 0);
  if (req.verdeling) set('verdeling', JSON.stringify(req.verdeling.map(v => [String(v[0]), Number(v[1]) || 0])));
  return { ok: true };
}

/* ---------- Backup ---------- */
function weekBackup() {
  const ss = SpreadsheetApp.getActive();
  const it = DriveApp.getFoldersByName(BACKUP_GIDS);
  const f = it.hasNext() ? it.next() : DriveApp.createFolder(BACKUP_GIDS);
  const naam = 'Winkel backup ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmm');
  DriveApp.getFileById(ss.getId()).makeCopy(naam, f);
  const files = []; const fi = f.getFiles(); while (fi.hasNext()) files.push(fi.next());
  files.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(26).forEach(x => x.setTrashed(true));
  return naam;
}

/* ---------- Taakbord-skakel ---------- */
let TB_ = undefined;
function taakbord_() { if (TB_ === undefined) { try { TB_ = SpreadsheetApp.openById(TAAKBORD_ID); } catch (x) { TB_ = null; } } return TB_; }
function tbTab_(n) { const tb = taakbord_(); return tb ? tb.getSheetByName(n) : null; }
function toTaakbord_(datum, werkerId, bedrag, items) {
  const s = tbTab_('Winkel'); if (!s || !werkerId) return;
  s.appendRow([datum, werkerId, round2_(bedrag), items]);
}

/* ---------- Hulpies ---------- */
function adjustStock_(m, sign) {
  const ids = Object.keys(m); if (!ids.length) return;
  const sh = sheet_('Produkte'); const v = sh.getDataRange().getValues(); const h = v[0];
  const ci = h.indexOf('id'), cv = h.indexOf('voorraad');
  for (let i = 1; i < v.length; i++) if (m[v[i][ci]]) sh.getRange(i + 1, cv + 1).setValue((Number(v[i][cv]) || 0) + sign * m[v[i][ci]]);
}
function fixP_(p) { return { id: p.id, naam: p.naam, kategorie: p.kategorie, prys: Number(p.prys) || 0, kos: Number(p.kos) || 0, voorraad: Number(p.voorraad) || 0, veranderlik: truthy_(p.veranderlik), soort: p.soort || 'winkel', foto_v: String(p.foto_v || ''), volgorde: Number(p.volgorde) || 0, aktief: truthy_(p.aktief) }; }
function fixL_(l) { return { lyn_id: String(l.lyn_id), verkoop_id: String(l.verkoop_id), om: str_(l.om), datum: dstr_(l.datum), kassier: l.kassier, betaal: l.betaal, rekening_id: l.rekening_id, produk_id: l.produk_id, naam: l.naam, aantal: Number(l.aantal) || 0, prys: Number(l.prys) || 0, kos: Number(l.kos) || 0, bedrag: Number(l.bedrag) || 0, soort: l.soort || 'winkel', gegee: l.gegee === '' ? '' : Number(l.gegee), kleingeld: l.kleingeld === '' ? '' : Number(l.kleingeld), bron: l.bron, bron_id: l.bron_id, verwys: String(l.verwys || ''), rede: l.rede, uitbetaal: truthy_(l.uitbetaal), uitbetaal_om: str_(l.uitbetaal_om || ''), uitbetaal_deur: l.uitbetaal_deur }; }
function fixA_(a) { return { id: a.id, om: str_(a.om), deur: a.deur, rekening_id: a.rekening_id, tot_datum: dstr_(a.tot_datum) }; }
function itemTxt_(n, naam) { return (n === 1 ? '' : n + '× ') + naam; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet_(n) { return SpreadsheetApp.getActive().getSheetByName(n); }
function rows_(n) { return rowsOf_(sheet_(n)); }
function rowsOf_(sh) {
  if (!sh) return [];
  const v = sh.getDataRange().getValues(); const h = v.shift();
  return v.filter(r => r[0] !== '').map(r => { const o = {}; h.forEach((k, i) => o[k] = r[i]); return o; });
}
function colHas_(sh, col, val) {
  const n = sh.getLastRow(); if (n < 2) return false;
  return sh.getRange(2, col, n - 1, 1).getValues().some(r => String(r[0]) === String(val));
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
  const h = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
  if (h.indexOf(name) < 0) sh.getRange(1, h.filter(x => x !== '').length + 1).setValue(name).setFontWeight('bold');
}
function addRow_(tab, o) {
  const sh = sheet_(tab), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.appendRow(h.map(k => (k in o ? o[k] : '')));
}
function setCells_(sh, r, ch) {
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  Object.keys(ch).forEach(k => { const c = h.indexOf(k); if (c >= 0) sh.getRange(r, c + 1).setValue(ch[k]); });
}
function dstr_(d) { return d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : String(d).slice(0, 10); }
function str_(d) { return d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm') : String(d); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function addDays_(s, n) { const p = s.split('-').map(Number); const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)); return d.toISOString().slice(0, 10); }
function uid_(p) { return p + Date.now() + String(Math.floor(Math.random() * 1000)).padStart(3, '0'); }
function round2_(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function truthy_(v) { return v === true || String(v).toUpperCase() === 'TRUE' || v === 1 || v === '1' || String(v).toLowerCase() === 'ja'; }
function token_() { return Utilities.getUuid().replace(/-/g, ''); }
function randPin_() { return String(Math.floor(1000 + Math.random() * 9000)); }
function slug_(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x'; }
