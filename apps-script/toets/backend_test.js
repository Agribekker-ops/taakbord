// Toets albei Code.gs-lêers saam met 'n nagemaakte Google Sheet: node apps-script/toets/backend_test.js
// Die PINs hier is toets-PINs, nie die regte nie.
const { SS, load } = require('./gasmock');
const assert = require('assert');
const TBID = '1ZZEZan324-bYMvf-8-5a2IB4lvH_Cg3G4XpzCVgztBQ';
const tbSS = new SS(TBID), wkSS = new SS('winkelid');
const book = { [TBID]: tbSS, winkelid: wkSS };
const tb = load(__dirname + '/../taakbord/Code.gs', tbSS, book);
tb.__x.opstel ? tb.__x.opstel() : vmrun();
const wk = load(__dirname + '/../winkel/Code.gs', wkSS, book);
wk.__x.opstel();
{ const P = { jaco: '9001', lizelle: '9002', kate: '9003', heidi: '9004', christian: '9005', martha: '9006' }; const sh = wkSS.getSheetByName('Kassiere'); for (let r = 2; r <= sh.getLastRow(); r++) sh.set(r, 4, "'" + P[sh.d[r - 1][0]]); }
const rows = (ss, n) => { const d = ss.getSheetByName(n).getDataRange().getValues(); const h = d.shift(); return d.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
console.log('Taakbord werkers:', rows(tbSS, 'Werkers').map(w => w.id).join(', '));
console.log('Rekeninge:', rows(wkSS, 'Rekeninge').map(r => r.id + (r.taakbord_id ? '→' + r.taakbord_id : '')).join(', '));
assert(rows(tbSS, 'Werkers').filter(w => w.naam === 'Happy').length === 1, 'Happy net een keer');
assert(tbSS.getSheetByName('WinkelAfsluit'));

// Kassier aanmeld
const ks = wk.call('kassiere'); assert(ks.ok && ks.kassiere.length === 6);
assert(!wk.call('teken_in', { id: 'christian', pin: '0000' }).ok);
const chris = wk.call('teken_in', { id: 'christian', pin: '9005' }); assert(chris.ok, 'christian in');
const kate = wk.call('teken_in', { id: 'kate', pin: '9003' }); assert(kate.ok && kate.ek.bo);
const C = (a, b) => wk.call(a, Object.assign({ sleutel: chris.sleutel }, b));
const K = (a, b) => wk.call(a, Object.assign({ sleutel: kate.sleutel }, b));
let s = C('sinkroniseer'); assert(s.ok && s.produkte.length === 65, 'produkte ' + s.produkte.length);
assert(!s.kassiere[0].pin, 'gewone kassier sien nie PINs nie');
// Kontant verkoop
const today = s.vandag;
let r = C('verkoop', { id: 'v1', om: today + ' 09:00', betaal: 'kontant', lyne: [{ produk_id: 'suiker-1kg', aantal: 2, prys: 22 }, { produk_id: 'chappies', aantal: 5, prys: 0.6 }], gegee: 50 });
assert(r.ok && r.totaal === 47, JSON.stringify(r));
assert(C('verkoop', { id: 'v1', om: today + ' 09:00', betaal: 'kontant', lyne: [{ produk_id: 'suiker-1kg', aantal: 2 }] }).dubbel, 'dubbel gestuur word geïgnoreer');
// Rekening verkoop met voorskot en krag
r = C('verkoop', { id: 'v2', om: today + ' 10:00', betaal: 'rekening', rekening_id: 'happy', lyne: [{ produk_id: 'meel-25-kg', aantal: 1, prys: 90 }, { produk_id: 'cash-advance', aantal: 1, prys: 200 }, { produk_id: 'krag', aantal: 1, prys: 100 }] });
assert(r.ok && r.totaal === 390);
const tw = rows(tbSS, 'Winkel'); assert(tw.length === 1 && tw[0].werker_id === 'happy' && tw[0].bedrag === 390, JSON.stringify(tw));
console.log('Taakbord Winkel-reël:', tw[0].items);
// voorraad
const suiker = rows(wkSS, 'Produkte').find(p => p.id === 'suiker-1kg'); assert(suiker.voorraad === 4, 'voorraad 6-2=' + suiker.voorraad);
// Regstelling: Christian mag nie goedkeur nie; Heidi wel
const line = rows(wkSS, 'Verkope').find(l => l.verkoop_id === 'v2' && l.produk_id === 'meel-25-kg');
assert.strictEqual(C('regstel', { deur_id: 'christian', pin: '9005', lyn_id: line.lyn_id, aantal: 1, rede: 'x' }).fout, 'pin');
assert.strictEqual(C('regstel', { deur_id: 'heidi', pin: '9004', lyn_id: line.lyn_id, aantal: 1, rede: '' }).fout, 'rede');
assert(C('regstel', { deur_id: 'heidi', pin: '9004', lyn_id: line.lyn_id, aantal: 1, rede: 'Verkeerde persoon' }).ok);
assert.strictEqual(C('regstel', { deur_id: 'heidi', pin: '9004', lyn_id: line.lyn_id, aantal: 1, rede: 'weer' }).fout, 'reeds_reggestel');
assert(rows(tbSS, 'Winkel').slice(-1)[0].bedrag === -90);
// Back office slegs vir bo
assert.strictEqual(C('bo_data', {}).fout, 'nie_toegelaat');
let bo = K('bo_data', { van: '2000-01-01', tot: '9999-12-31' }); assert(bo.ok && bo.lyne.length === 6, 'lyne ' + bo.lyne.length);
// Grootmaat aankoop
r = K('aankoop', { produk_id: 'suiker-1kg', grootmaat_prys: 200, hoeveelheid: 10, nuwe_prys: 25 }); assert(r.ok && r.kos === 20);
const s2 = rows(wkSS, 'Produkte').find(p => p.id === 'suiker-1kg'); assert(s2.prys === 25 && s2.voorraad === 14);
// Telling
assert(K('telling', { tellings: [{ produk_id: 'suiker-1kg', geteld: 12, rede: 'Twee gesteel' }] }).getal === 1);
assert(rows(wkSS, 'Tellings')[0].verskil === -2);
// Kitty
assert(K('kitty_in', { bedrag: 2000, nota: 'Pick n Pay' }).ok);
// Voorskot via taakbord: Happy vra, Jaco sê ja
const happyKey = rows(tbSS, 'Werkers').find(w => w.id === 'happy').sleutel;
const jacoKey = rows(tbSS, 'Werkers').find(w => w.id === 'jaco').sleutel;
const m = tb.call('boodskap', { sleutel: happyKey, soort: 'vra', tipe: 'Geld / voorskot', bedrag: 'R500', teks: 'asb' }); assert(m.ok);
assert(tb.call('antwoord', { sleutel: jacoKey, boodskap_id: m.id, uitspraak: 'ja', bedrag: '300' }).ok);
assert.strictEqual(tb.call('sinkroniseer', { sleutel: jacoKey }).boodskappe.find(b => b.id === m.id).goedgekeur, 300, 'goedgekeur bedrag');
assert.strictEqual(wk.__x.voorskotteInvoer(), 1); assert.strictEqual(wk.__x.voorskotteInvoer(), 0, 'nie twee keer nie');
s = C('sinkroniseer'); const vq = s.lyne.find(l => l.bron === 'taakbord'); assert(vq && vq.bedrag === 300 && !vq.uitbetaal);
assert(C('uitbetaal', { lyn_id: vq.lyn_id }).ok);
bo = K('bo_data', { van: '2000-01-01', tot: '9999-12-31' });
const inn = bo.kitty.reduce((a, k) => a + k.bedrag, 0), out = bo.alle_voorskotte.reduce((a, l) => a + ((l.aantal < 0 || l.uitbetaal) ? l.bedrag : 0), 0);
console.log('Kitty saldo', inn - out); assert.strictEqual(inn - out, 2000 - 200 - 300);
// Taakbord sien happy se totaal hierdie maand (geen afsluiting nog nie)
let ts = tb.call('sinkroniseer', { sleutel: happyKey });
assert.strictEqual(ts.winkel_vanaf, ''); console.log('Happy taakbord totaal voor afsluit', ts.winkel.reduce((a, x) => a + x.bedrag, 0));
// Afsluit almal tot gister -> taakbord wys vanaf vandag
const p = today.split('-').map(Number); const y = new Date(p[0], p[1] - 1, p[2] - 1); const gister = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
assert(K('afsluit', { rekening_id: 'almal', tot_datum: gister }).ok);
ts = tb.call('sinkroniseer', { sleutel: happyKey }); assert.strictEqual(ts.winkel_vanaf, today); assert.strictEqual(ts.winkel.reduce((a, x) => a + x.bedrag, 0), 600);
// Afsluit happy tot vandag -> niks meer
assert(K('afsluit', { rekening_id: 'happy', tot_datum: today }).ok);
ts = tb.call('sinkroniseer', { sleutel: happyKey }); assert.strictEqual(ts.winkel.length, 0, 'na afsluit leeg');
// Jaco (admin) sien steeds die maand
const ja = tb.call('sinkroniseer', { sleutel: jacoKey }); assert(ja.ok && ja.winkel.length >= 3);
// Bestaande taakbord-aksies werk nog
assert(tb.call('take_by', { sleutel: jacoKey, take: [{ datum: today, werker_id: 'happy', ikoon: 'water', wat: 'Toets' }] }).ok);
assert(tb.call('sinkroniseer', { sleutel: happyKey }).take.length === 1);
// Kassier, rekening, instellings, produk, foto
assert(K('kassier', { kassier: { id: 'christian', pin: '9007' } }).ok); assert(wk.call('teken_in', { id: 'christian', pin: '9007' }).ok);
assert(K('kassier', { kassier: { id: 'kate', bo: false } }).ok && K('bo_data', {}).ok, 'kan nie eie back office afhaal nie');
const na = K('rekening', { rekening: { naam: 'Sipho', soort: 'werker', taakbord: true } }); assert(na.ok && na.taakbord_id);
assert(rows(tbSS, 'Werkers').some(w => w.naam === 'Sipho'));
assert(K('instellings', { winkel_pct: 25, verdeling: [['Kate', 70], ['Jaco', 20], ['Martha', 10]] }).ok);
assert.strictEqual(K('sinkroniseer').instellings.winkel_pct, 25);
assert(K('produk', { produk: { naam: 'Brood', kategorie: 'Kos', prys: 18, kos: 15 } }).ok);
assert(K('foto', { id: 'suiker-1kg', data: 'data:image/jpeg;base64,AAAA' }).ok);
assert.strictEqual(K('fotos', { ids: ['suiker-1kg'] }).fotos['suiker-1kg'], 'data:image/jpeg;base64,AAAA');
// Kitty: uitgawe, later slip en kleingeld
const u = K('kitty_uit', { bedrag: 500, nota: 'Diesel' }); assert(u.ok && u.id);
assert.strictEqual(K('kitty_uit', { bedrag: 100, nota: '' }).fout, 'waarvoor');
let kb = K('bo_data', {}); assert.strictEqual(kb.kitty.find(k => k.id === u.id).status, 'oop');
assert(K('kitty_slip', { id: u.id, slip_bedrag: 430, kleingeld: 70, slip: 'data:image/jpeg;base64,AAAA' }).ok);
assert(K('kitty_uit', { bedrag: 50, nota: 'Brood', slip_bedrag: 48, kleingeld: 2 }).ok);
kb = K('bo_data', {}); const ku = kb.kitty.find(k => k.id === u.id); console.log('KU', JSON.stringify(ku), JSON.stringify(kb.kitty.map(k=>k.id))); assert(ku.status === 'klaar' && ku.slip === 'slip123' && ku.kleingeld === 70);
let sal = 0; kb.kitty.forEach(k => { if (k.soort === 'uitgawe') sal += -k.bedrag + (Number(k.kleingeld) || 0); else sal += k.bedrag; });
sal -= kb.alle_voorskotte.reduce((a, l) => a + ((l.aantal < 0 || l.uitbetaal) ? l.bedrag : 0), 0);
console.log('Kitty saldo na uitgawes', sal); assert.strictEqual(sal, 2000 - 200 - 300 - 430 - 48);
// opstel weer op bestaande Sheet: kolomme bygevoeg, niks gedupliseer nie
wk.__x.opstel(); assert.strictEqual(rows(wkSS, 'Produkte').length, 66); assert.strictEqual(rows(tbSS, 'Werkers').filter(w => w.naam === 'Happy').length, 1);
// Dagbord: skuif 'n taak, en die winkel-bord sien net vandag se take
{
  const t1 = tb.call('sinkroniseer', { sleutel: happyKey }).take[0];
  assert.strictEqual(tb.call('skuif', { sleutel: happyKey, id: t1.id, werker_id: 'thabang' }).fout, 'nie_toegelaat', 'werker mag nie skuif nie');
  assert(tb.call('skuif', { sleutel: jacoKey, id: t1.id, werker_id: 'thabang' }).ok);
  assert.strictEqual(tb.call('sinkroniseer', { sleutel: jacoKey }).take.find(x => x.id === t1.id).werker_id, 'thabang');
  assert.strictEqual(tb.call('skuif', { sleutel: jacoKey, id: t1.id, werker_id: 'bestaan-nie' }).fout, 'onbekende_werker');
  tb.__x.maakBord(); tb.__x.maakBord();
  const bords = rows(tbSS, 'Werkers').filter(w => w.rol === 'bord'); assert.strictEqual(bords.length, 1, 'een bord');
  const bk = tb.call('teken_in', { qr: bords[0].sleutel }); assert(bk.ok && bk.ek.rol === 'bord');
  const bs = tb.call('sinkroniseer', { sleutel: bk.sleutel });
  assert(bs.ok && bs.take.some(x => x.id === t1.id) && bs.boodskappe.length === 0 && bs.winkel.length === 0);
  assert(!bs.mense.some(w => w.rol === 'admin' || w.rol === 'bord'), 'bord wys net werkers');
  assert(Array.isArray(bs.week) && bs.week.some(w => w.werker_id === 'thabang') && bs.week_van <= today && bs.week_tot >= today, 'weekdata');
  assert.strictEqual(tb.call('klaar', { sleutel: bk.sleutel, id: t1.id, klaar: true }).fout, 'nie_toegelaat', 'bord mag niks verander nie');
  assert(!tb.call('mense').mense.some(w => w.id === 'bord'), 'bord nie op aanmeldskerm nie');
  assert(tb.call('skuif', { sleutel: jacoKey, id: t1.id, datum: '2099-01-01' }).ok);
  assert(!tb.call('sinkroniseer', { sleutel: bk.sleutel }).take.some(x => x.id === t1.id), 'ander dag nie op bord nie');
  const hw = tb.call('sinkroniseer', { sleutel: happyKey });
  assert(hw.week_van && Array.isArray(hw.week) && hw.week.every(w => w.werker_id === 'happy'), 'werker se eie week');
  assert(bs.week.every(w => 'ikoon' in w && 'wat' in w), 'bord se week het ikone');
  console.log('Dagbord en winkel-bord: reg');
}
// Speletjie: net Jaco gee sterre; die winkel bly onaangeraak
{
  const heidiKey = rows(tbSS, 'Werkers').find(w => w.id === 'heidi').sleutel;
  const winkelVoor = JSON.stringify(rows(tbSS, 'Winkel'));
  const totVoor = tb.call('sinkroniseer', { sleutel: happyKey }).winkel.reduce((a, x) => a + x.bedrag, 0);
  const g = tb.call('boodskap', { sleutel: happyKey, soort: 'goed', teks: 'Hek reggemaak' }); assert(g.ok);
  assert.strictEqual(tb.call('ster', { sleutel: heidiKey, boodskap_id: g.id, sterre: 1 }).fout, 'nie_toegelaat', 'net Jaco gee sterre');
  assert.strictEqual(tb.call('ster', { sleutel: happyKey, boodskap_id: g.id, sterre: 1 }).fout, 'nie_toegelaat');
  assert(tb.call('ster', { sleutel: jacoKey, boodskap_id: g.id, sterre: 2 }).ok);
  const hs = tb.call('sinkroniseer', { sleutel: happyKey });
  assert.strictEqual(hs.gam.happy.sterre_maand, 2, 'Happy het 2 sterre');
  assert(typeof hs.gam.happy.vuur === 'number' && hs.gam.happy.kentekens.length === 6 && hs.span && 'beloning' in hs.span);
  assert.strictEqual(Object.keys(hs.gam).length, 1, 'werker sien net sy eie');
  assert.strictEqual(hs.winkel.reduce((a, x) => a + x.bedrag, 0), totVoor, 'winkeltotaal dieselfde');
  assert.strictEqual(JSON.stringify(rows(tbSS, 'Winkel')), winkelVoor, 'Winkel-tab onaangeraak');
  const bk2 = rows(tbSS, 'Werkers').find(w => w.rol === 'bord').sleutel;
  const bg = tb.call('sinkroniseer', { sleutel: bk2 }).gam;
  assert(bg.happy && bg.happy.sterre_maand === 2 && !('krediet_rand' in bg.happy) && !('rand_maand' in bg.happy), 'bord wys sterre, geen geld');
  const hd = tb.call('sinkroniseer', { sleutel: heidiKey }).gam;
  assert(hd.happy && !('rand_maand' in hd.happy), 'Heidi sien nie rand nie');
  const mv = tb.call('maandverslag', { sleutel: jacoKey, werker_id: 'happy', maand: today.slice(0, 7) });
  const maandSom = rows(tbSS, 'Winkel').filter(r => r.werker_id === 'happy' && String(r.datum instanceof Date ? r.datum.toISOString() : r.datum).slice(0, 7) === today.slice(0, 7)).reduce((a, r) => a + Number(r.bedrag), 0);
  assert(mv.ok && mv.sterre_maand === 2 && mv.winkel_totaal === maandSom && mv.goed.length >= 1, 'maandverslag');
  assert.strictEqual(tb.call('maandverslag', { sleutel: heidiKey, werker_id: 'happy', maand: today.slice(0, 7) }).fout, 'nie_toegelaat');
  assert.strictEqual(tb.call('instellings', { sleutel: heidiKey, krediet_rand: 5 }).fout, 'nie_toegelaat');
  assert(tb.call('instellings', { sleutel: jacoKey, krediet_rand: '12,50', span_beloning: 'Braai Vrydag' }).ok);
  const js = tb.call('sinkroniseer', { sleutel: jacoKey });
  assert(js.instellings.krediet_rand === 12.5 && js.instellings.span_beloning === 'Braai Vrydag' && js.span.beloning === 'Braai Vrydag');
  assert.strictEqual(tb.call('sinkroniseer', { sleutel: happyKey }).gam.happy.rand_maand, 25, '2 sterre x R12,50');
  assert.strictEqual(tb.call('instellings', { sleutel: jacoKey, krediet_rand: -3 }).fout, 'verkeerde_bedrag');
  assert(!('instellings' in tb.call('sinkroniseer', { sleutel: heidiKey })) || tb.call('sinkroniseer', { sleutel: heidiKey }).instellings === undefined);
  assert.strictEqual(JSON.stringify(rows(tbSS, 'Winkel')), winkelVoor, 'Winkel-tab steeds onaangeraak');
  console.log('Speletjie en maandverslag: reg (winkel onaangeraak)');
}
console.log('doGet', wk.__x.doGet ? '' : '');
console.log('\nALLE AGTERKANT-TOETSE GESLAAG');
