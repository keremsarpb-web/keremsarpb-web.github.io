import { Arazi, PM, HB, kutu } from './arazi.js';
import { Robot, V, Q, KALCA } from './fizik.js';
import { Cizer } from './cizer.js';
import { PARCA, GRUP, VARLIK, ISIK } from './golge.js';
import { Ses } from './ses.js';

const $ = i => document.getElementById(i), R = Math.random, kis = (v, a, b) => v < a ? a : v > b ? b : v, kar = (a, b, t) => a + (b - a) * t, kar3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), yum = (a, b, x) => { x = kis((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const oku = (k, v) => { try { return JSON.parse(localStorage.getItem('kup-' + k)) ?? v; } catch (e) { return v; } }, yaz = (k, v) => { try { localStorage.setItem('kup-' + k, JSON.stringify(v)); } catch (e) {} };
const KULE_SAYISI = 7, DT = 1 / 120, telefon = matchMedia('(pointer: coarse)').matches;
const A = new Arazi(), ses = new Ses(), tus = {}, dok = { x: 0, y: 0, t: 0 };
let C, bot, mod = 'yukle', t = 0, birikim = 0, gun = .17, far = null, bakis = 0, egim = .22, uzak = 6.4, kokpit = false, fareT = 9, atesB = false, atesT = 0, sars = 0, vur = 0, kafa = 0, kafaE = 0, sonDarbe = 0, mesajT = 0;
let O = null, cekirdek = [], avci = [], mermi = [], toz = [], rakip = [], enkaz = [], rakipT = 0, yumB = false, yumN = 0, yumSon = 9, donma = 0, hedefK = null, kamP = null, kamS = null;

// ---------- görev
const zemin = (x, z) => kutu(x, z);
function kuleYeri(ox, oz) {
  let iyi = null;
  for (let i = 0; i < 70; i++) {
    const a = R() * 6.283, d = 115 + R() * 70, x = ox + Math.sin(a) * d, z = oz + Math.cos(a) * d; let mn = 99, mx = -99, kule = false;
    for (let k = 0; k < 13; k++) { const r = k ? (k < 7 ? 2 : 5) : 0, b = k * 1.05, q = zemin(x + Math.sin(b) * r, z + Math.cos(b) * r); mn = Math.min(mn, q.h); mx = Math.max(mx, q.h); kule = kule || q.kule; }
    const puan = (mx - mn) + (kule ? 20 : 0) + (mn < 1.2 ? 30 : 0); if (!iyi || puan < iyi.puan) iyi = { puan, p: [x, mx, z] }; if (puan < .8) break;
  }
  return iyi.p;
}
function gorevKur() {
  const p = bot.p; O.top = 0; O.gerek = Math.min(6, 3 + O.kule); O.kp = kuleYeri(p[0], p[2]); O.yandi = 0; cekirdek = []; avci = []; mermi = []; rakip = []; enkaz = [];
  const dx = O.kp[0] - p[0], dz = O.kp[2] - p[2];   // çekirdekler yol boyunca, iki yana saçılmış
  for (let i = 0; i < O.gerek + 2; i++) for (let d = 0; d < 60; d++) {
    const f = (i + .6) / (O.gerek + 2) + (R() - .5) * .12, y = (R() - .5) * 90, u = Math.hypot(dx, dz), x = p[0] + dx * f - dz / u * y, z = p[2] + dz * f + dx / u * y, q = zemin(x, z);
    if (d < 59 && (q.kule || q.h < .8 || Math.hypot(x - p[0], z - p[2]) < 14 || cekirdek.some(c => Math.hypot(c.p[0] - x, c.p[2] - z) < 16))) continue;
    cekirdek.push({ p: [x, Math.max(q.h, 0) + 1.35, z], f: R() * 6 }); break;
  }
  rakipT = 0; for (let i = 0; i < rakipSayi(); i++) rakipEkle(24 + i * 14);
  for (let i = 0; i < Math.min(5, O.kule ? 1 + O.kule : 0); i++) avciEkle(i * 12 + 45);
}
function avciEkle(d) { const a = R() * 6.283, x = bot.p[0] + Math.sin(a) * d, z = bot.p[2] + Math.cos(a) * d; avci.push({ p: [x, zemin(x, z).h + 4, z], v: [0, 0, 0], can: 3, ates: 2 + R() * 2, f: R() * 6 }); }
const rakipSayi = () => Math.min(3, 1 + O.kule);
function rakipEkle(d) {   // insansı düşman robot, düz bir yere konur
  for (let i = 0; i < 30; i++) { const a = R() * 6.283, x = bot.p[0] + Math.sin(a) * d, z = bot.p[2] + Math.cos(a) * d, k = zemin(x, z); if (i < 29 && (k.kule || k.h < .6)) continue; const r = new Robot(A); r.koy(x, z, a + Math.PI); r.can = 6; r.bekle = 1; r.sik = 0; r.zip = 0; r.yan = R() < .5 ? 1 : -1; rakip.push(r); return; }
}
function kaydet() { yaz('kayit', { kule: O.kule, skor: O.skor, p: [bot.p[0], bot.p[2]], gun }); }
function basla(devam) {
  const k = devam && oku('kayit', null); O = { kule: 0, skor: 0, pil: 100, ...(k ? { kule: k.kule, skor: k.skor } : {}) }; if (k) gun = k.gun; else gun = .17;
  const p = k ? k.p : [0, 0]; A.guncelle(p[0], p[1], 1e9); bot.koy(p[0], p[1], 0); bakis = 0; gorevKur(); bakis = Math.atan2(O.kp[0] - bot.p[0], O.kp[2] - bot.p[2]); bot.koy(p[0], p[1], bakis); kamP = null; toz = [];
  mesaj(k ? `Kule ${O.kule + 1} seni bekliyor` : 'Camgöbeği çekirdekleri topla, sonra ışığı göğe uzanan kuleye git'); oyna();
}
function mesaj(s, sn = 4.5) { $('mesaj').textContent = s; $('mesaj').style.opacity = 1; mesajT = sn; }
function goster(ad) { for (const k of ['menu', 'dur', 'son']) $(k).hidden = k !== ad; $('hud').hidden = !!ad && ad !== 'dur'; $('dokun').hidden = !!ad || !telefon; }
function oyna() { mod = 'oyun'; goster(null); ses.ac(); ses.sustur(false); if (!telefon) { const s = $('t').requestPointerLock?.(); s && s.catch && s.catch(() => {}); } }
function dur() { if (mod !== 'oyun') return; mod = 'dur'; goster('dur'); ses.sustur(true); for (const k in tus) tus[k] = false; atesB = false; if (document.pointerLockElement) document.exitPointerLock(); }
function bitir(kazandi) {
  mod = 'son'; atesB = false; if (document.exitPointerLock) document.exitPointerLock(); const r = Math.max(oku('rekor', 0), O.skor); yaz('rekor', r);
  $('sonB').textContent = kazandi ? 'Yedi kule de yanıyor' : 'Pil bitti'; $('sonY').textContent = `${O.kule} kule yaktın, ${O.skor} puan topladın. Rekorun ${r}.`;
  $('tekrar').textContent = kazandi ? 'Sonsuz devam et' : O.kule ? 'Son kuleden devam et' : 'Yeniden dene'; O.kazandi = kazandi; goster('son'); if (!kazandi) ses.bitti();
}

// ---------- parçacık: [yer, hız, ömür, boy, renk, ışıma]
function puf(p, n, renk, o = {}) { for (let i = 0; i < n && toz.length < 680; i++) { const s = o.hiz ?? 1; toz.push({ p: [p[0] + (R() - .5) * .3, p[1] + (R() - .5) * .2, p[2] + (R() - .5) * .3], v: [(R() - .5) * 2 * s + (o.v?.[0] || 0), R() * s * (o.yuk ?? 1) + (o.v?.[1] || 0), (R() - .5) * 2 * s + (o.v?.[2] || 0)], t: 0, om: (o.om ?? 1) * (.5 + R() * .8), b: (o.b ?? .3) * (.6 + R() * .8), r: renk, isi: o.isi, g: o.g ?? 0 }); } }
function patlat(p) { puf(p, 46, [9, 3, .7], { hiz: 9, om: .7, b: .14, isi: true, g: 9 }); puf(p, 16, [5, 1.4, .3], { hiz: 2.5, om: .4, b: 1.1, isi: true }); puf(p, 14, [.10, .09, .09], { hiz: 3, om: 1.6, b: 1.3 }); ses.patla(); sars = Math.max(sars, .5 * kis(1 - V.uz(V.ek(p, bot.p, -1)) / 40, 0, 1)); }
const tozRengi = () => { const i = Math.max(.02, isik.gunes); return kar3([.03, .035, .05], [.95, .66, .42], i).map(v => v * (.25 + i)); };

// ---------- girdi
const DON = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', ShiftLeft: 'turbo', ShiftRight: 'turbo', Space: 'comel' };
addEventListener('keydown', e => {
  if (e.code in DON) { tus[DON[e.code]] = true; if (mod === 'oyun') e.preventDefault(); } if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mod === 'dur' && e.code === 'KeyP') oyna(); else dur(); }
  if (mod !== 'oyun') return;
  if (e.code === 'KeyQ') yumB = true; if (e.code === 'KeyR') duzelt(); if (e.code === 'KeyF') far = !farAcik(); if (e.code === 'KeyC') kokpit = !kokpit; if (e.code === 'KeyT') { gun = (gun + .125) % 1; mesaj('Günün saati değişti', 1.5); } if (e.code === 'KeyE') atesB = true;
});
addEventListener('keyup', e => { if (e.code in DON) tus[DON[e.code]] = false; if (e.code === 'KeyE') atesB = false; });
addEventListener('blur', () => { for (const k in tus) tus[k] = false; atesB = false; });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mod === 'oyun' && !telefon) dur(); });
addEventListener('mousemove', e => { if (mod === 'oyun' && document.pointerLockElement) cevir(e.movementX * .0024, e.movementY * .0021); });
function cevir(x, y) { bakis -= kis(x, -.4, .4); egim = kis(egim + kis(y, -.3, .3), -.5, 1.25); fareT = 0; }
$('t').addEventListener('mousedown', e => { if (mod !== 'oyun' || telefon) return; if (!document.pointerLockElement) { const s = $('t').requestPointerLock?.(); s && s.catch && s.catch(() => {}); } if (e.button === 0) atesB = true; if (e.button === 2) yumB = true; });
addEventListener('mouseup', e => { if (e.button === 0 && !telefon) atesB = false; });
addEventListener('wheel', e => { uzak = kis(uzak * (1 + Math.sign(e.deltaY) * .1), 4.5, 15); }, { passive: true });
addEventListener('contextmenu', e => e.preventDefault());
{ // telefon: sol yarı sürüş, sağ yarı bakış
  let sol = null, sag = null; const D = $('dokun'), top = $('kol');
  D.addEventListener('touchstart', e => { for (const p of e.changedTouches) { if (p.target.dataset.t) continue; if (p.clientX < innerWidth / 2) { sol = { id: p.identifier, x: p.clientX, y: p.clientY }; top.style.cssText = `left:${p.clientX}px;top:${p.clientY}px;opacity:1`; } else sag = { id: p.identifier, x: p.clientX, y: p.clientY }; } e.preventDefault(); }, { passive: false });
  D.addEventListener('touchmove', e => { for (const p of e.changedTouches) { if (sol && p.identifier === sol.id) { dok.x = kis((p.clientX - sol.x) / 55, -1, 1); dok.y = kis((sol.y - p.clientY) / 55, -1, 1); top.firstElementChild.style.transform = `translate(${dok.x * 38}px,${-dok.y * 38}px)`; } if (sag && p.identifier === sag.id) { cevir((p.clientX - sag.x) * .006, (p.clientY - sag.y) * .005); sag.x = p.clientX; sag.y = p.clientY; } } e.preventDefault(); }, { passive: false });
  const birak = e => { for (const p of e.changedTouches) { if (sol && p.identifier === sol.id) { sol = null; dok.x = dok.y = 0; top.style.opacity = 0; } if (sag && p.identifier === sag.id) sag = null; } }; D.addEventListener('touchend', birak); D.addEventListener('touchcancel', birak);
  D.querySelectorAll('[data-t]').forEach(b => { const k = b.dataset.t, s = v => e => { e.preventDefault(); b.classList.toggle('bas', v); if (k === 'ates') atesB = v; else if (k === 'yum') { if (v) yumB = true; } else if (k === 'dur') v && dur(); else if (k === 'duz') v && duzelt(); else tus[k] = v; }; b.addEventListener('touchstart', s(true), { passive: false }); b.addEventListener('touchend', s(false)); b.addEventListener('touchcancel', s(false)); });
}
let gpOnce = {};
function kumanda(g, dt) {
  const p = [...(navigator.getGamepads?.() || [])].find(p => p && p.mapping === 'standard'); if (!p) return; const o = v => Math.abs(v) < .14 ? 0 : v, b = i => p.buttons[i].pressed;
  g.don -= o(p.axes[0]); g.gaz += p.buttons[7].value - p.buttons[6].value - o(p.axes[1]) * .8; if (o(p.axes[2]) || o(p.axes[3])) cevir(o(p.axes[2]) * dt * 2.8, o(p.axes[3]) * dt * 2);
  g.comel = g.comel || b(0); g.turbo = g.turbo || b(1) || b(10); if (b(5)) g.ates = true; if (b(2) && !gpOnce[2]) yumB = true; if (b(3) && !gpOnce[3]) duzelt(); if (b(9) && !gpOnce[9]) dur(); gpOnce = { 2: b(2), 3: b(3), 9: b(9) };
}
function duzelt() { if (V.uz(bot.v) > 6) return; bot.koy(bot.p[0], bot.p[2], bot.yon); mesaj('Robot yerine kondu', 1.5); }

// ---------- gün ışığı (HDR renkler)
const isik = { gunes: 1 };
function gunIsigi() {
  const a = gun * 6.2832, s = Math.sin(a) * .82 + .06, y = Math.cos(a), gd = V.bir([y * .8 + .15, s, .55]), yuksek = yum(.02, .55, s), alaca = yum(-.22, .02, s) * (1 - yum(.12, .5, s)), gd0 = yum(-.16, .12, s), gun1 = yum(-.045, .09, s);
  isik.gunes = gun1; isik.gece = 1 - gd0;
  const ay = s < -.045, k = ay ? yum(-.045, -.2, s) : gun1; isik.yon = ay ? V.bir([-y * .5 + .3, .75, -.5]) : gd; if (isik.yon[1] < .02) isik.yon = V.bir([isik.yon[0], .02, isik.yon[2]]);
  isik.renk = V.car(ay ? [.13, .18, .32] : kar3([10, 3.3, .85], [11, 9.4, 7.4], yuksek), k); isik.disk = V.car(ay ? [14, 16, 20] : kar3([420, 130, 30], [700, 600, 480], yuksek), k);
  isik.ust = kar3([.007, .012, .032], kar3([.12, .17, .42], [.10, .30, .86], yuksek), gd0); isik.alt = kar3([.014, .022, .048], kar3([1.05, .5, .3], [.46, .68, .98], yuksek), gd0); if (alaca > 0) isik.ust = kar3(isik.ust, [.16, .13, .30], alaca * .4 * gd0);
}
const farAcik = () => far ?? isik.gunes < .5;

// ---------- robot parçaları (ışın izleyiciye giden kutular ve silindirler)
const GB = new Float32Array(GRUP * 4), GN = new Int32Array(GRUP * 2), DUS = { 0: 7, 1: 8, 3: 5, 6: 5 }; let np = 0, ng = 0;
const satir = (c, q, h, m, tip) => { if (np < PARCA * GRUP) C.parcalar.set([...c, tip, ...q, ...h, m], np++ * 12); };
// [yer, yarı boy, malzeme]: 0 krem zırh, 1 turuncu, 2 koyu metal, 3 camgöbeği ışık, 5 kırmızı ışık, 6 far
const GOVDE = [[0, .02, 0, .23, .13, .15, 2], [0, .25, 0, .15, .15, .12, 2], [0, .62, .01, .35, .24, .21, 0], [0, .72, .225, .2, .07, .02, 1], [0, .55, .23, .055, .055, .02, 3], [0, .62, -.31, .23, .23, .11, 2], [0, .92, 0, .07, .08, .07, 2], [.25, .55, .225, .045, .035, .02, 6], [-.25, .55, .225, .045, .035, .02, 6]];
const KAFA = [[0, .17, .01, .155, .16, .18, 0], [0, .18, .19, .125, .042, .02, 3], [0, .18, 0, .185, .05, .06, 1]];
const MENZIL = [0, .98, 0], OMUZ = [.5, .76, 0]; let topYon = [0, 0, 1], nisanT = 0;
const kolDirsek = () => V.ek(bot.p, Q.don(bot.q, [-OMUZ[0] - .06, OMUZ[1] - .36, -.12]));
// yumruk hareketi: 0–1 arası; geril, patlat, geri çek
const uzan = t => t < .22 ? -t / .22 * .35 : t < .42 ? -.35 + (t - .22) / .2 * 1.35 : t < .6 ? 1 : 1 - (t - .6) / .4;
function robotKur(bot, kx, kz, dus) {
  const p = bot.p, q = bot.q, ekle = (c, q, h, m, tip = 0) => satir([c[0] - kx, c[1], c[2] - kz], q, h, dus ? DUS[m] ?? m : m, tip), d = v => V.ek(p, Q.don(q, v)), on = Q.don(q, [0, 0, 1]);
  const kemik = (a, b, h, m, z = on) => { const g = V.ek(b, a, -1); ekle(V.car(V.ek(a, b), .5), Q.yz(g, Math.abs(V.ic(V.bir(g), z)) > .97 ? Q.don(q, [0, 1, 0]) : z), [h, V.uz(g) / 2, h * 1.12], m); };
  for (const g of GOVDE) ekle(d(g), q, g.slice(3, 6), g[6] === 6 && !farAcik() ? 2 : g[6]);
  if (!dus) { const pil = kis((O ? O.pil : 100) / 100, .02, 1); ekle(d([0, .62, -.425]), q, [.045, .18 * pil, .012], pil < .25 ? 5 : 3); }   // sırttaki pil göstergesi
  const kq = Q.carp(Q.carp(q, Q.eksen([0, 1, 0], dus ? 0 : kafa)), Q.eksen([1, 0, 0], dus ? 0 : kafaE)); for (const g of KAFA) ekle(V.ek(d(MENZIL), Q.don(kq, g)), kq, g.slice(3, 6), g[6]);
  for (const s of [1, -1]) {   // kollar: yürürken karşı bacakla sallanır, ateşte sağ kol hedefe uzanır
    const o = d([s * OMUZ[0], OMUZ[1], 0]), h = Math.min(1, bot.hiz() / 9), sal = Math.sin(bot.faz * 6.2832 + (s > 0 ? Math.PI : 0) + 1.2) * h * .85 - bot.comel * .5, ym = bot.yum && bot.yum.s === s ? uzan(bot.yum.t) : 0, nis = s < 0 && !dus && !bot.yum ? kis(nisanT * 3, 0, 1) : 0;
    let e = d([s * (OMUZ[0] + .07), OMUZ[1] - .40 * Math.cos(sal), -.40 * Math.sin(sal)]), b = -sal + .35 + h * .9, t = Q.don(q, [0, -Math.cos(b), Math.sin(b)]); if (bot.hava > .2) { e = d([s * (OMUZ[0] + .3), OMUZ[1] - .28, -.05]); t = Q.don(q, [s * .3, -.7, .6]); }
    if (nis) { e = kar3(e, kolDirsek(), nis); t = V.bir(kar3(t, topYon, nis)); }
    if (bot.yum && !ym) { e = d([s * .56, .44, .12]); t = Q.don(q, [-s * .25, .75, .6]); }   // öteki kol gardda
    if (ym) { const yy = [Math.sin(bot.yon), 0, Math.cos(bot.yon)], ap = bot.yum.ap, a = Math.max(0, ym), h = V.bir(V.ek(yy, [0, 1, 0], ap ? -.5 + a * 1.5 : .05)); e = kar3(d([s * .62, .5, -.3 * Math.min(1, 1 + ym)]), V.ek(o, h, .42), a); t = V.bir(kar3(V.ek(yy, [0, 1, 0], .5), h, a)); }
    ekle(o, q, [.13, .13, .15], 1); kemik(o, e, .075, 2); const u = V.ek(e, t, .42); kemik(e, u, .09, 0);
    if (s < 0 && !dus && !bot.yum) kemik(u, V.ek(u, t, .24), .06, 2); else ekle(V.ek(u, t, .08), Q.yz(t, Math.abs(V.ic(t, on)) > .97 ? Q.don(q, [0, 1, 0]) : on), [.1, .1, .1], 1);
  }
  for (const b of bot.bacak) {   // iki kemikli bacak: yay sıkıştıkça diz öne bükülür
    const k = d([b.s * KALCA, -.05, 0]), yon = [Math.sin(bot.yon), 0, Math.cos(bot.yon)], a = V.ek(b.c, [0, .13, 0]), f = V.ek(a, k, -1), L1 = .765, u = Math.min(V.uz(f), L1 * 2 - .01), y = V.bir(f), dik = V.bir(V.ek(yon, y, -V.ic(yon, y))), diz = V.ek(V.ek(k, y, u / 2), dik, Math.sqrt(L1 * L1 - u * u / 4)), bl = V.ek(k, y, u);
    kemik(k, diz, .105, 0, dik); kemik(diz, bl, .08, 2, dik); ekle(V.ek(diz, dik, .05), Q.yz(y, dik), [.085, .11, .09], 1);
    const kal = b.yer ? 0 : kis((b.c[1] - bot.p[1] + 1.62) * 1.1, 0, .7), aq = Q.carp(Q.eksen([0, 1, 0], bot.yon), Q.eksen([1, 0, 0], kal)); ekle(V.ek(bl, Q.don(aq, [0, -.065, .07])), aq, [.11, .065, .23], 0);
  }
}

function grup(kx, kz, c, r, kur) { if (ng >= GRUP) return; const a = np; kur(); GB.set([c[0] - kx, c[1], c[2] - kz, r], ng * 4); GN.set([a, np], ng++ * 2); }

// ---------- yakın dövüş
function yumrukla(r, yon) { r.kombo = r === bot ? (yumSon < .9 ? yumN % 3 : 0) : (r.kombo || 0) + 1 & 1; yumN = r === bot ? r.kombo + 1 : yumN; r.yum = { t: 0, s: r.kombo % 2 ? 1 : -1, ap: r === bot && r.kombo === 2, yon, vurdu: false }; ses.savur(); }
function yumrukAdim(r, dt, bizim) {
  const y = r.yum; if (!y) { r.burk *= Math.max(0, 1 - dt * 12); return; } y.t += dt / (bizim ? .36 : .62); r.burk = y.s * -uzan(kis(y.t, 0, 1)) * -.55;
  if (y.t >= 1) { r.yum = null; return; } if (y.vurdu || y.t < .36) return; y.vurdu = true;
  const on = [Math.sin(y.yon), 0, Math.cos(y.yon)], el = V.ek(V.ek(r.p, [0, .75, 0]), on, 1.05), vur1 = (h, m) => { const f = V.ek(h, r.p, -1), u = Math.hypot(f[0], f[2]); return u < m && Math.abs(f[1]) < 2.4 && (f[0] * on[0] + f[2] * on[2]) / (u || 1) > .35; };
  if (bizim) {
    let n = 0; const g = y.ap ? 1.5 : 1;
    for (const h of rakip) if (vur1(h.p, 2.7)) { n++; h.can -= y.ap ? 3 : 2; h.sersem = y.ap ? 1.1 : .55; h.yum = null; h.bekle = .9; const f = V.bir([h.p[0] - r.p[0], 0, h.p[2] - r.p[2]]); h.v = [f[0] * 8 * g, y.ap ? 7.5 : 2.8, f[2] * 8 * g]; h.egimV[0] -= 6 * g; h.parla = .12; }
    for (const a of avci) if (vur1(a.p, 3)) { n++; a.can -= 3; a.v = V.ek(V.car(on, 16), [0, 5, 0]); a.vur = 1; }
    if (n) { O.skor += 10 * n; donma = y.ap ? .11 : .06; sars = Math.max(sars, .3 * g); ses.yumruk(g); puf(el, 22, [10, 6, 2], { hiz: 7, om: .35, b: .1, isi: true, g: 9 }); puf(el, 3, [6, 4, 2.4], { hiz: .5, om: .13, b: .9, isi: true }); }
  } else if (mod === 'oyun' && vur1(bot.p, 2.3)) { O.pil -= 7; vur = 1; sars = .5; ses.yumruk(.8); ses.vurul(); bot.v = V.ek(V.car(on, 7), [0, 2.6, 0]); bot.sersem = .25; puf(el, 14, [9, 2, .6], { hiz: 5, om: .3, b: .1, isi: true, g: 9 }); }
}
function parcala(r) {   // yenilen robot gerçek parçalarına ayrılır, parçalar kutulara çarpıp seker
  const a = np; np = 0; robotKur(r, 0, 0, true); const k = []; for (let i = 0; i < np; i++) { const s = Array.from(C.parcalar.subarray(i * 12, i * 12 + 12)), c = s.slice(0, 3), f = V.ek(c, r.p, -1); k.push({ c, tip: s[3], q: s.slice(4, 8), h: s.slice(8, 11), m: s[11], v: [r.v[0] * .8 + f[0] * 5 + (R() - .5) * 4, 3 + R() * 5 + f[1] * 2, r.v[2] * .8 + f[2] * 5 + (R() - .5) * 4], w: V.bir([R() - .5, R() - .5, R() - .5]), wh: 4 + R() * 9 }); }
  np = a; enkaz.push({ t: 0, k }); if (enkaz.length > 2) enkaz.shift(); patlat(V.ek(r.p, [0, .4, 0]));
}
function dovus(dt) {
  yumSon += dt; if (bot.yum) yumSon = 0; const on = [Math.sin(bakis), 0, Math.cos(bakis)];
  if (yumB) { yumB = false; if (!bot.yum || bot.yum.t > .62) { let en = null, hd = null, eu = 6; for (const h of [...rakip, ...avci]) { const f = V.ek(h.p, bot.p, -1), u = Math.hypot(f[0], f[2]); if (u < eu && (f[0] * on[0] + f[2] * on[2]) / (u || 1) > .2) { eu = u; en = f; hd = h; } } const y = en ? Math.atan2(en[0], en[2]) : bakis; yumrukla(bot, y); bot.yum.hedef = hd; } }   // hedefe atıl
  { const m = bot.yum; if (m && !m.vurdu) { const h = m.hedef; if (h) { const x = h.p[0] - bot.p[0], z = h.p[2] - bot.p[2], u = Math.hypot(x, z); m.yon = Math.atan2(x, z); if (u > 1.5) { const k = Math.min(17, (u - 1.3) * 14); bot.v[0] = x / u * k; bot.v[2] = z / u * k; } if (u > 2.1 && (m.bek = (m.bek || 0) + dt) < .4) m.t = Math.min(m.t, .2); } const d = m.yon - bot.yon; bot.yon += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 22); } }   // hedefe dön ve atıl
  yumrukAdim(bot, dt, true);
  for (const r of rakip) {
    const f = V.ek(bot.p, r.p, -1), u = Math.hypot(f[0], f[2]) || 1, yn = [f[0] / u, f[2] / u], g = { hx: 0, hz: 0, bak: Math.atan2(f[0], f[2]) }; r.bekle -= dt; r.parla = Math.max(0, (r.parla || 0) - dt);
    if (r.sersem <= 0 && u < 110) {
      if (u > 1.75) { const k = u > 6 ? 1 : .6; g.hx = yn[0] * k; g.hz = yn[1] * k; if (r.sik > .9) { g.hx = yn[1] * r.yan; g.hz = -yn[0] * r.yan; g.bak = undefined; } }
      else if (r.bekle <= 0 && !r.yum && Math.abs(f[1]) < 1.6) { yumrukla(r, g.bak); r.bekle = 1.3 + R() * .9; }
      if (u > 3 && r.hiz() < 1) r.sik += dt; else if (r.sik > 0) r.sik -= dt * .5; if (r.sik > 2.2) { r.sik = 0; r.yan *= -1; r.zip = .3; } if (r.zip > 0) { r.zip -= dt; g.comel = true; }   // takılırsa yana kaç, sonra sıçra
    }
    for (const b of rakip) if (b !== r) { const k = V.ek(r.p, b.p, -1), m = Math.hypot(k[0], k[2]); if (m < 2 && m > .01) { g.hx += k[0] / m * .7; g.hz += k[2] / m * .7; } }
    r.basti.length = 0; r.darbe = 0; r.sicradi = false; for (let t = 0; t < dt - 1e-6; t += DT) r.adim(Math.min(DT, dt - t), g); yumrukAdim(r, dt, false); for (const [c, s] of r.basti) if (u < 25) { puf(c, 1, tozRengi(), { hiz: .6, b: .4 }); if (u < 14) ses.adim(s * .5, false); }
    if (u < 1.05 && Math.abs(f[1]) < 2.2) { const e = (1.05 - u) / 2; r.p[0] -= yn[0] * e; r.p[2] -= yn[1] * e; bot.p[0] += yn[0] * e; bot.p[2] += yn[1] * e; }
    if (r.can <= 0) { r.ol = true; O.skor += 150; O.pil = Math.min(100, O.pil + 12); parcala(r); mesaj('Robot parçalandı: +150 puan ve pil', 1.8); } else if (u > 190) r.ol = true;
  }
  rakip = rakip.filter(r => !r.ol); if (!O.yandi && rakip.length < rakipSayi()) { if ((rakipT += dt) > 14) { rakipT = 0; rakipEkle(38); } }
}
function enkazAdim(dt) { for (const e of enkaz) { e.t += dt; for (const k of e.k) { k.v[1] -= 16 * dt; k.c = V.ek(k.c, k.v, dt); const y = A.y(k.c[0], k.c[2]) + Math.min(...k.h); if (k.c[1] < y) { k.c[1] = y; k.v = [k.v[0] * .7, Math.abs(k.v[1]) > 1 ? Math.abs(k.v[1]) * .35 : 0, k.v[2] * .7]; k.wh *= .6; } k.q = Q.bir(Q.carp(Q.eksen(k.w, k.wh * dt), k.q)); if (e.t > 5) k.h = k.h.map(v => v * Math.max(0, 1 - dt * 4)); } } enkaz = enkaz.filter(e => e.t < 6); }

// ---------- oyun adımı
const EP = new Float32Array(VARLIK * 4), EQ = new Float32Array(VARLIK * 4), LP = new Float32Array(ISIK * 4), LR = new Float32Array(ISIK * 3);
let kamYon = [0, 0, 1], turboV = 0, gunesli = 0, gunesT = 0;
function adim(dt) {
  t += dt; fareT += dt; const g = { gaz: (tus.w ? 1 : 0) - (tus.s ? 1 : 0) + dok.y, don: (tus.a ? 1 : 0) - (tus.d ? 1 : 0) - dok.x, turbo: !!tus.turbo, comel: !!tus.comel, ates: atesB };
  if (mod === 'oyun') kumanda(g, dt); else { g.gaz = g.don = 0; g.turbo = g.comel = g.ates = false; }
  g.gaz = kis(g.gaz, -1, 1); g.don = kis(g.don, -1, 1); { const s = Math.sin(bakis), c = Math.cos(bakis), u = Math.max(1, Math.hypot(g.gaz, g.don)); g.hx = (s * g.gaz + c * g.don) / u; g.hz = (c * g.gaz - s * g.don) / u; } g.kos = g.turbo = g.turbo && Math.hypot(g.hx, g.hz) > .3;   // yürüyüş kameraya göre
  nisanT = g.ates ? 1.4 : Math.max(0, nisanT - dt); if (nisanT > .4) g.bak = bakis; if (bot.yum) g.bak = bot.yum.yon; if (mod !== 'oyun') yumB = false; enkazAdim(dt); if (O && mod === 'oyun') dovus(dt);
  A.guncelle(bot.p[0], bot.p[2], 5);
  birikim = Math.min(birikim + dt, .06); bot.darbe = 0; bot.sicradi = false; bot.basti.length = 0;
  while (birikim >= DT) { birikim -= DT; bot.adim(DT, g); }
  if (bot.sicradi) { ses.zipla(); for (const b of bot.bacak) puf(b.c, 7, tozRengi(), { hiz: 2, om: .8, b: .5 }); }
  for (const [c, s] of bot.basti) { if (c[1] > 0) puf(c, Math.round(1 + s * 2), tozRengi(), { hiz: .5 + s * .5, om: .9, b: .4 }); else puf([c[0], .1, c[2]], 8, [.5, .6, .65].map(v => v * (.08 + isik.gunes)), { hiz: 2.2, yuk: 1.6, om: .5, b: .14, g: 9 }); ses.adim(s, c[1] < 0); }
  sonDarbe -= dt; if (bot.darbe > 2.6 && sonDarbe < 0) { ses.carp(bot.darbe); sars = Math.max(sars, Math.min(.5, (bot.darbe - 2) * .07)); sonDarbe = .14; }
  const hz = bot.hiz(); turboV += ((g.turbo ? 1 : 0) - turboV) * Math.min(1, dt * 4); if (bot.yum) sars = Math.max(sars, .04); ses.motor(hz * .7, Math.hypot(g.hx, g.hz) * .5, g.turbo ? .4 : 0, bot.degen > 0);
  if (O) {   // kule katı bir cisim
    const x = bot.p[0] - O.kp[0], z = bot.p[2] - O.kp[2], d = Math.hypot(x, z); if (d < 2.5 && d > .01 && bot.p[1] < O.kp[1] + 14) { const n = [x / d, 0, z / d], vn = V.ic(bot.v, n); bot.p = V.ek(bot.p, n, 2.5 - d); if (vn < 0) bot.v = V.ek(bot.v, n, -vn); }
  }
  // nişan
  const nu = nisanBul(); const yerel = Q.don(Q.ters(bot.q), V.ek(nu, V.ek(bot.p, Q.don(bot.q, MENZIL)), -1)); let ka = kis(Math.atan2(yerel[0], yerel[2]), -1.25, 1.25) - kafa; ka = Math.atan2(Math.sin(ka), Math.cos(ka));
  if (mod === 'menu') { ka = Math.sin(t * .5) * .7 - kafa; } kafa += ka * Math.min(1, dt * 14); kafaE += (kis(mod === 'menu' ? 0 : -Math.atan2(yerel[1], Math.hypot(yerel[0], yerel[2])), -.9, .5) - kafaE) * Math.min(1, dt * 14);
  atesT -= dt; if (g.ates && atesT <= 0 && O && mod === 'oyun') {
    atesT = .17; O.pil -= .1; topYon = V.bir(V.ek(nu, kolDirsek(), -1)); const u = V.ek(kolDirsek(), topYon, .75), y = V.bir(V.ek(nu, u, -1));
    mermi.push({ p: u, v: V.ek(V.car(y, 85), bot.v, .3), t: 0, biz: true }); bot.v = V.ek(bot.v, y, -.12); puf(u, 3, [2, 7, 9], { hiz: 1.5, om: .12, b: .2, isi: true }); ses.ates();
  }
  if (nisanT > 0) topYon = V.bir(V.ek(nu, kolDirsek(), -1));
  if (O && mod === 'oyun') gorev(dt, g, hz);
  for (const m of mermi) {
    m.t += dt; const y = V.bir(m.v), u = V.uz(m.v) * dt; let n = null; for (let s = 0; s < u; s += .3) { const q = V.ek(m.p, y, s); if (A.y(q[0], q[2]) > q[1] || q[1] < 0) { n = q; break; } if (m.biz) for (const a of avci) if (V.uz(V.ek(a.p, q, -1)) < 1.05) { n = q; a.can--; a.v = V.ek(a.v, y, 5); a.vur = .1; break; } if (m.biz && !n) for (const r of rakip) if (V.uz(V.ek(V.ek(r.p, [0, kis(q[1] - r.p[1], -1.3, 1.1), 0]), q, -1)) < .7) { n = q; r.can--; r.v = V.ek(r.v, y, 1.5); r.egimV[0] -= 1.5; r.parla = .1; break; } if (!m.biz && V.uz(V.ek(V.ek(bot.p, [0, kis(q[1] - bot.p[1], -1.3, 1.1), 0]), q, -1)) < .8) { n = q; if (O && mod === 'oyun') { O.pil -= 8; vur = 1; sars = .4; ses.vurul(); } bot.v = V.ek(bot.v, y, 1.2); break; } if (n) break; }
    if (n) { m.bit = true; puf(n, 10, m.biz ? [1.5, 6, 8] : [9, 1.6, .5], { hiz: 4, om: .35, b: .1, isi: true, g: 6 }); if (n[1] > .1) puf(n, 3, tozRengi(), { hiz: 1, b: .5 }); } else m.p = V.ek(m.p, m.v, dt); if (m.t > 2.4) m.bit = true;
  }
  mermi = mermi.filter(m => !m.bit);
  for (const p of toz) { p.t += dt; p.v[1] -= p.g * dt; const f = 1 - (p.isi ? .8 : 1.6) * dt; p.v = [p.v[0] * f, p.v[1] * (p.g ? 1 : f), p.v[2] * f]; p.p = V.ek(p.p, p.v, dt); } toz = toz.filter(p => p.t < p.om);
  sars = Math.max(0, sars - dt * 1.4); vur = Math.max(0, vur - dt * 2.2); if (mesajT > 0 && (mesajT -= dt) <= 0) $('mesaj').style.opacity = 0;
}
function nisanBul() {
  if (!kamP) return V.ek(bot.p, Q.don(bot.q, [0, .3, 30])); let en = null, eb = .9965; for (const a of avci) { const f = V.ek(a.p, kamP, -1), u = V.uz(f), b = V.ic(f, kamYon) / u; if (u < 95 && b > eb) { eb = b; en = a; } }
  if (!en) for (const r of rakip) { const h = V.ek(r.p, [0, .4, 0]), f = V.ek(h, kamP, -1), u = V.uz(f), b = V.ic(f, kamYon) / u; if (u < 70 && b > eb) { eb = b; en = { p: h, v: r.v }; } }
  hedefK = en; if (en) return V.ek(en.p, en.v, V.uz(V.ek(en.p, bot.p, -1)) / 85); const u = Math.max(A.isin(kamP, kamYon, 130, .35), uzak + 3); return V.ek(kamP, kamYon, u);
}
function gorev(dt, g, hz) {
  gun = (gun + dt / 420) % 1; gunesT -= dt; if (gunesT < 0) { gunesT = .3; gunesli = isik.gunes > .3 && A.isin(V.ek(bot.p, [0, .7, 0]), isik.yon, 90, .5) >= 90 ? 1 : 0; }
  O.pil = Math.min(100, O.pil - dt * (.12 + Math.hypot(g.hx, g.hz) * .26 + (g.turbo ? .7 : 0) + (bot.p[1] < 1.2 ? 2.2 : 0)) + dt * gunesli * .28);
  for (const c of cekirdek) { if (V.uz(V.ek(c.p, bot.p, -1)) < 2.1) { c.al = true; O.top++; O.skor += 50; O.pil = Math.min(100, O.pil + 16); ses.al(); puf(c.p, 26, [1, 6, 7], { hiz: 4, om: .6, b: .13, isi: true }); mesaj(O.top >= O.gerek ? (O.top === O.gerek ? 'Çekirdekler tamam! Kuleye git' : 'Yedek çekirdek: +50 puan ve pil') : `Çekirdek ${O.top} / ${O.gerek}`, 2.6); } }
  cekirdek = cekirdek.filter(c => !c.al);
  const kd = Math.hypot(bot.p[0] - O.kp[0], bot.p[2] - O.kp[2]);
  if (O.yandi > 0) { O.yandi += dt; if (O.yandi > 5) { gorevKur(); kaydet(); mesaj(`Kule ${O.kule + 1}: ${O.gerek} çekirdek topla` + (O.kule === 1 ? '. Kırmızı avcı küplere dikkat!' : ''), 5); } }
  else if (kd < 7) { if (O.top >= O.gerek) { O.yandi = .001; O.kule++; O.skor += 300 + Math.round(O.pil) * 2; O.pil = 100; ses.kule(); sars = .5; for (const a of avci) { patlat(a.p); } avci = []; puf([O.kp[0], O.kp[1] + 13, O.kp[2]], 80, [1.5, 7, 5.5], { hiz: 9, om: 1.6, b: .2, isi: true, g: 3 }); mesaj(`Kule ${O.kule} yandı! Pil doldu`, 4); if (O.kule === KULE_SAYISI) setTimeout(() => { if (mod === 'oyun') bitir(true); }, 3500); } else if (mesajT <= 0) mesaj(`Kule için ${O.gerek - O.top} çekirdek daha gerek`, 2); }
  for (const a of avci) {
    const f = V.ek(bot.p, a.p, -1), u = V.uz(f), d = V.car(f, 1 / (u || 1)), yat = [d[2], 0, -d[0]], yer = Math.max(A.y(a.p[0], a.p[2]), 0) + 2.6 + Math.sin(t * 1.7 + a.f) * .5, ist = u > 70 ? 3 : u > 11 ? 9 : -4;
    let h = [d[0] * ist + yat[0] * Math.sin(t * .7 + a.f) * 5, kis((yer - a.p[1]) * 3, -8, 12), d[2] * ist + yat[2] * Math.sin(t * .7 + a.f) * 5]; for (const b of avci) if (b !== a) { const k = V.ek(a.p, b.p, -1), m = V.uz(k); if (m < 4 && m > .01) h = V.ek(h, k, 3 / m); }
    a.v = V.ek(a.v, V.ek(h, a.v, -1), Math.min(1, dt * 2.4)); a.p = V.ek(a.p, a.v, dt); a.ates -= dt;
    if (u < 34 && a.ates < 0) { a.ates = 2.1 + R() * 1.3; const y = V.bir(V.ek(V.ek(bot.p, bot.v, u / 26 * .6), a.p, -1)); mermi.push({ p: V.ek(a.p, y, 1.1), v: V.car(y, 26), t: 0 }); ses.dusmanAtes(); }
    if (a.can <= 0) { a.ol = true; O.skor += 100; O.pil = Math.min(100, O.pil + 6); patlat(a.p); }
  }
  avci = avci.filter(a => !a.ol);
  if (O.pil <= 0) { O.pil = 0; bitir(false); }
}

// ---------- kamera ve kare
function kamera(dt) {
  const hz = bot.hiz();
  if (mod === 'menu') { bakis = t * .1 + 2.6; egim = .16; }
  else if (fareT > 1.6 && hz > 2 && mod === 'oyun' && Math.abs(Math.cos(bot.yon - bakis)) < .98 && Math.cos(bot.yon - bakis) > -.3) { let d = bot.yon - bakis; d = Math.atan2(Math.sin(d), Math.cos(d)); bakis += d * Math.min(1, dt * .8); egim += (.2 - egim) * dt; }
  let y = [Math.sin(bakis) * Math.cos(egim), -Math.sin(egim), Math.cos(bakis) * Math.cos(egim)]; const s = sars * sars * .5, sr = [Math.sin(t * 61) * s, Math.sin(t * 73 + 1) * s, 0];
  if (kokpit && mod !== 'menu') { kamP = V.ek(V.ek(bot.p, Q.don(bot.q, [0, 1.2, .3])), sr); kamS = null; }
  else {
    const om = mod === 'menu' ? 0 : .95, h = V.ek(bot.p, [-Math.cos(bakis) * om, mod === 'menu' ? -.15 : 1.05, Math.sin(bakis) * om]); if (A.y(h[0], h[2]) > h[1] - .3) { h[0] = bot.p[0]; h[2] = bot.p[2]; } /* omuz üstü */ kamS = kamS && mod !== 'menu' ? [kar(kamS[0], h[0], Math.min(1, dt * 16)), kar(kamS[1], h[1], Math.min(1, dt * 7)), kar(kamS[2], h[2], Math.min(1, dt * 16))] : h;
    const u0 = mod === 'menu' ? 5.2 : uzak + turboV * 1.2, g = V.car(y, -1); let u = Math.max(1.6, A.isin(kamS, g, u0, .15) - .3); O2.u = u < O2.u ? u : kar(O2.u, u, Math.min(1, dt * 4));
    kamP = V.ek(V.ek(kamS, g, O2.u), sr); const yr = Math.max(A.y(kamP[0], kamP[2]), 0) + .35; if (kamP[1] < yr) kamP[1] = yr;
  }
  kamYon = y; const z = y, x = V.bir(V.ca(z, [0, 1, 0])), yy = V.ca(x, z), oran = innerWidth / innerHeight, f = Math.tan(((mod === 'menu' ? 46 : 60) + turboV * 9) * Math.PI / 360) * (oran < 1 ? 1.35 : 1); let ox = 0; if (mod === 'menu' && oran > 1.2) ox = .30;   // menüde robot sağda dursun
  return { p: kamP, x, y: yy, z: V.bir(V.ek(z, x, -ox * f * oran)), tan: [f * oran, f], ham: z };
}
const O2 = { u: 6 };
function sahne(kam) {
  const kx = Math.floor(kamP[0] / PM) * PM, kz = Math.floor(kamP[2] / PM) * PM, yer = p => [p[0] - kx, p[1], p[2] - kz]; if (mod === 'menu') { kam.x = V.bir(V.ca(kam.z, [0, 1, 0])); kam.y = V.ca(kam.x, kam.z); }
  np = ng = 0; grup(kx, kz, V.ek(bot.p, [0, -.05, 0]), 2.35, () => robotKur(bot, kx, kz, false)); const ben = np;
  for (const r of rakip) if (Math.hypot(r.p[0] - kamP[0], r.p[2] - kamP[2]) < 200) grup(kx, kz, V.ek(r.p, [0, -.05, 0]), 2.35, () => robotKur(r, kx, kz, true));
  for (const e of enkaz) { const m = e.k[0].c; let u = 0; for (const k of e.k) u = Math.max(u, V.uz(V.ek(k.c, m, -1))); grup(kx, kz, m, u + .6, () => { for (const k of e.k) satir([k.c[0] - kx, k.c[1], k.c[2] - kz], k.q, k.h, k.m, k.tip); }); }
  let ne = 0; const L = [], don = (h, f) => Q.carp(Q.eksen([0, 1, 0], t * h + f), Q.eksen([.707, 0, .707], .62));
  const koy = (p, tip, q, r, g) => { if (Math.hypot(p[0] - kamP[0], p[2] - kamP[2]) > 215) return; if (ne < VARLIK) { EP.set([...yer(p), tip], ne * 4); EQ.set(q, ne++ * 4); } L.push({ p, r, g, d: V.uz(r) / (30 + V.uz(V.ek(p, bot.p, -1)) ** 2) }); };
  for (const m of mermi) koy(m.p, m.biz ? 2 : 3, [0, 0, 0, 1], m.biz ? [3, 14, 16] : [16, 2.4, 1], 11);
  for (const a of avci) koy(a.p, 1, don(.9, a.f), a.vur ? [30, 8, 4] : [7, .7, .3], 9); for (const a of avci) a.vur = 0;
  for (const c of [...cekirdek].sort((a, b) => V.uz(V.ek(a.p, kamP, -1)) - V.uz(V.ek(b.p, kamP, -1)))) koy([c.p[0], c.p[1] + Math.sin(t * 1.6 + c.f) * .2, c.p[2]], 0, don(1.1, c.f), [.8, 7, 8], 10);
  for (const r of rakip) { const u = V.uz(V.ek(r.p, bot.p, -1)); L.push({ p: V.ek(V.ek(r.p, [0, 1.15, 0]), Q.don(r.q, [0, 0, .75])), r: r.parla ? [40, 22, 10] : [5, .5, .25], g: 7, d: (r.parla ? 40 : 5) / (30 + u * u) }); }
  if (O) L.push({ p: [O.kp[0], O.kp[1] + 15, O.kp[2]], r: O.yandi ? [60, 300, 240] : [40, 14, 3], g: O.yandi ? 60 : 26, d: O.yandi ? 1 : .02 });
  L.sort((a, b) => b.d - a.d); const nl = Math.min(ISIK, L.length); for (let i = 0; i < nl; i++) { LP.set([...yer(L[i].p), L[i].g], i * 4); LR.set(L[i].r, i * 3); }
  const v = C.tv; let n = 0; for (const p of toz) { const k = p.t / p.om, b = p.b * (p.isi ? 1 - k * .7 : .5 + k * 1.6), a = p.isi ? 1 : (1 - k) * .22; v.set([...yer(p.p), b, ...p.r, p.isi ? -(1 - k) : a], n++ * 8); }
  const fy = Q.don(bot.q, [0, -.16, 1]), kp = O ? O.kp : [kx + 9e3, -99, kz];
  return { kok: [kx, kz], kam: { ...kam, p: yer(kam.p) }, robot: { p: yer(bot.p), q: bot.q }, toz: n, np, vur, pil: O && mod !== 'menu' ? yum(18, 0, O.pil) : 0,
    isin: { uOC: [kx / HB, kz / HB], uMaxH: 46, uT: t % 1e4, uSis: kar(.0072, .0088, isik.gece), uGece: isik.gece, uGun: isik.yon, uGunR: isik.renk, uDiskR: isik.disk, uGokU: isik.ust, uGokA: isik.alt, uNG: ng, uBen: ben, uRB: GB, uRN: GN, uNE: ne, uEP: EP, uEQ: EQ, uKule: [...yer(kp), O && O.yandi ? 1 : 0], uNL: nl, uLP: LP, uLR: LR, uFP: yer(V.ek(bot.p, Q.don(bot.q, [0, .55, .42]))), uFY: V.bir(fy), uFR: farAcik() ? V.car([5, 4.4, 3.4], kar(.35, 1, isik.gece)) : [0, 0, 0] } };
}

// ---------- gösterge
let hudT = 0; const pus = $('pusula').getContext('2d');
function hud(dt) {
  if ((hudT -= dt) > 0 || !O) return; hudT = .05;
  $('pil').style.width = O.pil + '%'; $('pil').className = O.pil < 20 ? 'az' : ''; $('pilY').textContent = Math.ceil(O.pil) + '%' + (gunesli ? ' · güneşte şarj' : ''); $('hiz').textContent = Math.round(Math.abs(bot.hiz()) * 3.6); $('skor').textContent = O.skor;
  $('gorev').textContent = O.yandi ? `Kule ${O.kule} yandı` : `Kule ${O.kule + 1}`; $('cek').innerHTML = Array.from({ length: O.gerek }, (_, i) => `<i class="${i < O.top ? 'v' : ''}"></i>`).join('');
  bot.bacak.forEach((k, i) => { const e = $('s' + i); e.style.height = kis((1.75 - k.L) / .9, .04, 1) * 100 + '%'; e.className = !k.yer ? 'hava' : k.L < 1.2 ? 'sert' : ''; }); $('nisan').className = hedefK ? 'k' : '';
  const c = pus, W = c.canvas.width, H = c.canvas.height; c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.font = '600 28px "Saira Condensed",sans-serif';
  const x = a => { let d = bakis - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return W / 2 + d / 1.5 * W / 2; }; c.fillStyle = 'rgba(244,236,219,.75)'; for (let i = 0; i < 24; i++) { const q = x(i * Math.PI / 12); if (q > 4 && q < W - 4) c.fillRect(q - 1, 0, 2, i % 6 ? 8 : 14); }
  const isaret = (p, r, y) => { const a = Math.atan2(p[0] - bot.p[0], p[2] - bot.p[2]), q = kis(x(a), 12, W - 12); c.shadowColor = '#000a'; c.shadowBlur = 5; c.fillStyle = r; c.save(); c.translate(q, 30); c.rotate(.785); c.fillRect(-7, -7, 14, 14); c.restore(); if (y) c.fillText(Math.round(Math.hypot(p[0] - bot.p[0], p[2] - bot.p[2])) + ' m', kis(q, 34, W - 34), 62); };
  for (const a of [...avci, ...rakip]) isaret(a.p, '#ff3b26'); let en = null, ed = 1e9; for (const k of cekirdek) { const d = Math.hypot(k.p[0] - bot.p[0], k.p[2] - bot.p[2]); if (d < ed) { ed = d; en = k; } } const tamam = O.top >= O.gerek; if (!tamam) { for (const k of cekirdek) isaret(k.p, '#3fe6f5', k === en); isaret(O.kp, 'rgba(255,154,61,.8)'); } else isaret(O.kp, '#ff9a3d', true);
}

// ---------- çözünürlük: ekran kartına göre kendini ayarlar
let kal = oku('kalite', null), olcek = oku('olcek2', telefon ? .6 : 1), kareO = 16, kareN = 0, ustSinir = 1, sinirT = 0, olcT = 0;
function boy() {
  const hizli = kal === 'hizli', guzel = kal === 'guzel', w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio, 1.5), tav = Math.min(1, Math.sqrt((hizli ? 5.2e5 : guzel ? 3.7e6 : 2.1e6) / (w * h))), s = tav * (guzel ? 1 : olcek);
  C.kalite = hizli ? 0 : 1; C.boyut(Math.max(160, w * s | 0), Math.max(120, h * s | 0), w * p | 0, h * p | 0); for (const b of document.querySelectorAll('.kal')) b.textContent = 'Görüntü: ' + { oto: 'Otomatik', guzel: 'En güzel', hizli: 'Hızlı' }[kal];
}
function olc(ms) {
  if (kal === 'guzel' || mod === 'yukle' || ms > 90) return; olcT += ms; if (olcT < 3000) return; if (olcT > sinirT) ustSinir = 1; kareO += (ms - kareO) * .06; if (++kareN < 70) return; const e = olcek; if (kareO > 21) { ustSinir = olcek - .02; sinirT = olcT + 25000; olcek = Math.max(kal === 'hizli' ? .6 : .55, olcek * (kareO > 32 ? .8 : .9)); } else if (kareO < 17.6 && kareN > 130) olcek = Math.min(1, ustSinir, olcek * 1.12); else return;
  kareN = 0; if (Math.abs(e - olcek) > .015) { yaz('olcek2', olcek); boy(); }
}
document.querySelectorAll('.kal').forEach(b => b.onclick = () => { kal = { oto: 'guzel', guzel: 'hizli', hizli: 'oto' }[kal]; olcek = 1; ustSinir = 1; olcT = 0; kareN = 0; yaz('kalite', kal); boy(); });
$('yeni').onclick = () => basla(false); $('devam').onclick = () => basla(true); $('don').onclick = oyna; $('ana').onclick = $('ana2').onclick = menu; $('tekrar').onclick = () => { if (O.kazandi) { O.kazandi = false; oyna(); } else basla(O.kule > 0); };
function menu() { mod = 'menu'; O = null; cekirdek = []; avci = []; mermi = []; rakip = []; enkaz = []; gun = .055; far = null; goster('menu'); ses.sustur(true); $('devam').hidden = !oku('kayit', null); const r = oku('rekor', 0); $('rekor').textContent = r ? `Rekor: ${r} puan` : ''; kamS = null; }

let onceki = 0;
function kare(ms) { requestAnimationFrame(kare); const g = ms - onceki; onceki = ms; if (document.hidden || mod === "yukle") return; dongu(Math.min(.05, g / 1000)); olc(g); }
function dongu(dt) { if (donma > 0) { donma -= dt; dt *= .12; } if (mod !== 'dur') adim(dt); gunIsigi(); const k = kamera(dt); C.ciz(sahne(k), dt); hud(dt); }
$("t").addEventListener("webglcontextlost", e => { e.preventDefault(); yaz("kalite", "hizli"); mod = "yukle"; goster("menu"); $("yeni").disabled = true; $("devam").hidden = true; $("yuk").hidden = false; $("yuk").textContent = "Ekran kartı bağlantısı koptu. Sayfayı yenile; görüntü Hızlı seçeneğiyle açılacak."; });
async function ac() {
  try {
    C = new Cizer($('t')); kal ??= telefon || C.dahili ? 'hizli' : 'oto'; $('kart').hidden = !C.dahili || telefon || !/Windows/.test(navigator.userAgent); A.yukle = (s, x, z, n, v) => C.parca(s, x, z, n, v); bot = new Robot(A); const say = v => $('yuk').textContent = v;
    while (A.guncelle(0, 0, 30)) { say(`Arazi kutulara bölünüyor: %${Math.round(100 - A.sira.length / 2.56)}`); await new Promise(r => setTimeout(r)); }
    say('Işın izleyici derleniyor. İlk açılışta 10-20 saniye sürebilir…'); await new Promise(r => setTimeout(r, 30)); while (!C.hazirMi()) await new Promise(r => setTimeout(r, 60));
    bot.koy(0, 0, .5); boy(); addEventListener('resize', boy); $('yuk').hidden = true; $('yeni').disabled = false; menu(); document.addEventListener('visibilitychange', () => document.hidden && dur());
    if (location.hash === '#test') window.KG = { dongu, basla, adim, tus, get bot() { return bot; }, get O() { return O; }, get C() { return C; }, A, get avci() { return avci; }, get rakip() { return rakip; }, get enkaz() { return enkaz; }, yumruk: () => { yumB = true; }, get cekirdek() { return cekirdek; }, ayar: o => { if ('gun' in o) gun = o.gun; if ('bakis' in o) { bakis = o.bakis; fareT = -1e9; } if ('egim' in o) egim = o.egim; if ('uzak' in o) uzak = o.uzak; if ('mod' in o) { mod = o.mod; goster(mod === 'oyun' ? null : mod); } if ('ates' in o) atesB = o.ates; }, durum: () => ({ mod, olcek, kareO, w: C.w, h: C.h }) };
    requestAnimationFrame(kare);
  } catch (e) { console.error(e); $('yuk').hidden = false; $('yuk').textContent = e.message === 'webgl2' ? 'Tarayıcın WebGL 2 desteklemiyor. Güncel Chrome, Edge veya Firefox ile dene.' : 'Oyun açılamadı. Sayfayı yenile; olmazsa ekran kartı sürücünü güncelle.'; }
}
ac();
