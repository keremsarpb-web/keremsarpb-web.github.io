import * as THREE from 'three';
import { U, L, araziKur, haritaSec, harita, gokUret, dokular, Arazi, Deniz, gokKur, cevreKur, kopruCarp, isikGuncelle, yukseklik, zemin, binaMi, merkez, KOPRU, clamp, smooth, mod, rng, uyarla } from './dunya.js';
import { jetYap, fuzeGeo } from './jet.js';
import { Parcacik, Cizgi, Alev, FX } from './efekt.js';
import { Goruntu } from './goruntu.js';
import { Ses } from './ses.js';
import { UCAK, UCAKLAR, BOYA, pervaneli } from './ucaklar.js';
import { trafikKur, gemiCarp, yakinVapur } from './deniz-trafik.js';
import { HARITA, HARITALAR } from './haritalar.js';
import { Ag } from './ag.js';
import { Enkaz, zeminNormal, dondurW, temasD } from './carpisma.js';
const $ = id => document.getElementById(id), V3 = THREE.Vector3, Q4 = THREE.Quaternion, TAU = Math.PI * 2;
const dokunmatik = matchMedia('(pointer:coarse)').matches, kayit = (k, v) => { try { if (v === undefined) return localStorage.getItem('fj-' + k); localStorage.setItem('fj-' + k, v); } catch (e) { return null; } };
let kalite = kayit('kalite') || 'oto'; const dusuk = kalite === 'dusuk' || (kalite === 'oto' && dokunmatik);
// dahili ekran kartlarında daha hafif ayarla başla
const zayif = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return /Intel(?!.*Arc)|Iris|UHD|Radeon\(TM\) Graphics|Vega|SwiftShader|Basic Render/i.test(n); } catch (e) { return false; } })();
const AYAR = dusuk ? { msaa: 0, hacim: .34, yansima: .3, N: 128, px: .8, adim: [16, 10, 16], golge: 1024 } : kalite === 'yuksek' && zayif ? { msaa: 4, hacim: .4, yansima: .35, N: 256, px: 1, adim: [22, 14, 24], golge: 2048 } : kalite === 'yuksek' ? { msaa: 4, hacim: .5, yansima: .5, N: 256, px: 1.5, adim: [36, 28, 44], golge: 2048 } : zayif ? { msaa: 2, hacim: .34, yansima: .25, N: 128, px: 1, adim: [16, 10, 16], golge: 1024 } : { msaa: 4, hacim: .5, yansima: .4, N: 256, px: 1, adim: [26, 18, 30], golge: 2048 };

const SEC = { harita: HARITA[kayit('harita')] ? kayit('harita') : 'fiyort', ucak: UCAK[kayit('ucak')] ? kayit('ucak') : 'f18', boya: BOYA[kayit('boya')] ? kayit('boya') : 'turuncu', ad: kayit('ad') || '' };
const BOYALAR = Object.keys(BOYA).filter(b => b !== 'dusman'), DTIP = ['su27', 'mig29', 'su57', 'f14', 'j20', 'rafale', 'mig21', 'f4'], DTIPP = ['bf109', 'fw190', 'zero', 'yak3', 'stuka'];

const KADEME = [
  ['Oyuncak hâli', 'Koni dağlar, düz mavi zemin, kutu uçak. Oyunun ilk sürümü.'],
  ['Erozyon gürültüsü', 'Koni dağları gerçek dağlara çevirir: 3 milyon yağmur damlası yamaçları aşındırdı.'],
  ['PBR malzemeler', 'Kayalıklara çıplak kaya, jete aşınmış metal gelir.'],
  ['Dalga shader’ı', 'Düz mavi zemin gerçek bir denize dönüşür: 128 dalga, her biri kendi hızında.'],
  ['Atmosfer saçılması', 'Işık havada dağılır, vadi pusla dolar, güneş dağların arasından süzülür.'],
  ['Hacimli bulutlar', 'İçinden uçabileceğin bulutlar. Jet geçtiği yerde delik açar.'],
  ['Hareket bulanıklığı + renk', 'Film dokunuşu: hız hissi, parlama, sıcak ışık, mavi gölge.']];

let trafik = null, dudukT = 0;
let R, G, sahne, saydam, kam, gunes, arazi, deniz, cevre, duman, cizgi, ses = new Ses(), oyuncu, kol = [], dusman = [], fuzeler = [], fisek = [], mermi = [], fuzeG, fuzeM;
const uzak = new Map(), ag = new Ag(d => agOlay(d)); let mod_ = 'menu', t = 0, dur = false, hedefK = 6, simK = 6, hasar = 0, sars = 0, gosteri = null, kamT = 0;
const O = { puan: 0, can: 100, dalga: 0, fuze: 4, fuzeT: 0, fisekN: 6, fisekT: 0, seri: 1, seriT: 0, vur: 0, kilit: null, kilitT: 0, bitti: false, enIyi: +kayit('eniyi') || 0, kopruY: null, bekle: 0 };
let enkaz, dusen = [], ucusKip = kayit('ucus') === 'kolay' ? 'kolay' : kayit('ucus') === 'cubuk' ? 'gercek' : 'nisan', nisQ = null, nisT = 0;
const ON = new V3(0, 0, -1), YU = new V3(0, 1, 0), ASAGI = new V3(0, -1, 0);
const giris = { d: 0, x: 0, y: 0, gaz: 0, yan: false, ates: false, tus: {}, fx: 0, fy: 0, fare: false, dok: null };
const gec = new V3(), gec2 = new V3(), gq = new Q4(), E = new THREE.Euler(0, 0, 0, 'YXZ');

// ---------------------------------------------------------------- uçak
class Ucak {
  constructor(takim, tip = 'f18', boya = 'turuncu', S = 1024) { this.takim = takim; this.tip = UCAK[tip] ? tip : 'f18'; this.boya = BOYA[boya] ? boya : 'turuncu'; this.oz = UCAK[this.tip]; this.m = jetYap(this.tip, this.boya, dusuk ? Math.min(S, 1024) : S); this.m.rotation.order = 'YXZ'; sahne.add(this.m); this.alev = new Alev(this.m); this.alev.m.forEach(q => saydam.add(q)); this.p = this.m.position; this.yaw = 0; this.pit = 0; this.rol = 0; this.v = 223; this.guc = .7; this.can = 100; this.canli = true; this.iz = [[], []]; this.g = 0; this.t0 = Math.random() * 99; }
  yon(o = new V3()) { return o.set(-Math.sin(this.yaw) * Math.cos(this.pit), Math.sin(this.pit), -Math.cos(this.yaw) * Math.cos(this.pit)); }
  uygula(dt) { this.p.addScaledVector(this.hv || this.yon(gec), this.v * dt); this.m.rotation.set(this.pit, this.yaw, this.rol); }
  // yüzeyler: oyuncuda kumandadan, diğerlerinde uçağın dönüşünden
  yuzeyler() { const s = Math.min(.1, t - (this.yT ?? t)), k = this.ky ||= [0, 0, 0, 0]; if (s <= 0) { this.yT = t; return; } this.yT = t; let h; if (this.kum) h = this.kum; else { const f = x => mod(x + Math.PI, TAU) - Math.PI, e = this.eA || [this.yaw, this.pit, this.rol], dy = f(this.yaw - e[0]) / s; h = [clamp(-f(this.rol - e[2]) / s * .8, -1, 1), clamp((this.pit - e[1]) / s * 1.1 + Math.abs(dy) * .7, -1, 1), clamp(-dy * .8, -1, 1), 0]; this.eA = [this.yaw, this.pit, this.rol]; } const q = 1 - Math.exp(-s * 13); for (let i = 0; i < 4; i++) k[i] += ((h[i] || 0) - k[i]) * q; this.m.userData.kumanda(...k); }
  goster(a) { if (a) this.yuzeyler(); this.m.visible = a; this.m.userData.guc = this.guc; this.m.userData.kademe(U.uEro.value, U.uPbr.value, U.uAtmo.value); this.alev.guncelle(this.guc, a && U.uEro.value > .5); }
  sil() { sahne.remove(this.m); this.alev.m.forEach(q => { saydam.remove(q); q.material.dispose(); }); this.m.userData.birak(); }
}
// fiyordu izleyen otomatik pilot: hedef noktaya yumuşak döner, dağdan ve köprüden kaçar
function pilot(u, dt, yan, alt, ivme = 1) {
  if (u.ysT > 0) u.ysT -= dt; const s = u.ysT > 0 ? u.ys : Math.cos(u.yaw) >= 0 ? -1 : 1, il = 260 + u.v * .6, z = u.p.z + s * il; let x = merkez(z) + yan; const kz = KOPRU.map(b => mod(z - b + L / 2, L) - L / 2).find(d => Math.abs(d) < 420); if (kz !== undefined) { x = merkez(z) + clamp(yan, -95, 95); alt = alt > 58 ? Math.max(alt, 235) : Math.min(alt, 44); }
  alt = Math.max(alt, yukseklik(x, z) + 38, yukseklik(u.p.x, u.p.z) + 26); if (trafik) alt = Math.max(alt, 42); if (harita.tur === 'sehir') for (const k of [70, 150, 250]) alt = Math.max(alt, yukseklik(u.p.x - Math.sin(u.yaw) * k, u.p.z - Math.cos(u.yaw) * k) + 30); const dx = x - u.p.x, dy = alt - u.p.y, dz = z - u.p.z; let hy = Math.atan2(-dx, -dz), f = mod(hy - u.yaw + Math.PI, TAU) - Math.PI, hp = Math.atan2(dy, Math.hypot(dx, dz) * .62); const w = clamp(f * 2.2, -.8, .8) * ivme;
  u.yaw += w * dt; u.pit += clamp((hp - u.pit) * 2.4, -.8, .8) * dt; u.rol += (clamp(w * 2.1, -1.35, 1.35) - u.rol) * Math.min(1, dt * 3.4); u.g = Math.abs(w);
}
const hedefler = () => dusman.filter(d => d.canli).concat([...uzak.values()].filter(k => k.canli && k.gorunur));
const guvenli = z => { const u = new V3(merkez(z), 60, z); return u; };

// ---------------------------------------------------------------- oyun akışı
function sifirla(kip) {
  enkaz?.sil(); dusen.forEach(d => d.sil()); dusen = []; O.enk = null; O.sonT = 0; O.kobT = 0; O.mvK = false; O.canD = false; sinemaBit(); O.sinOldu = false; O.uSin = null; Object.assign(oyuncu, { kob: null, hv: null, kum: null, duser: false, temT: 0 }); oyuncu.m.userData.onar(); kamO = null; nisQ = null; giris.x = giris.y = giris.d = 0;
  dusman.forEach(d => d.sil()); fuzeler.forEach(f => sahne.remove(f.m)); dusman = []; fuzeler = []; fisek = []; mermi = []; const kp = oyuncu.oz; Object.assign(O, { puan: 0, can: kp.can, enCan: kp.can, enFuze: kp.fuze, dalga: 0, fuze: kp.fuze, fuzeT: 0, fisekN: 6, fisekT: 0, seri: 1, seriT: 0, vur: 0, kilit: null, kilitT: 0, bitti: false, bekle: 3 });
  const bz = kip === 'online' ? Math.random() * L : harita.basla ? harita.basla : harita.kopru[0] ? harita.kopru[0] - 450 : 2250; oyuncu.p.copy(guvenli(bz)); oyuncu.p.y = 55; if (kip !== 'online' && ag.acik) agCik(); oyuncu.yaw = yolYonu(oyuncu.p.z); oyuncu.pit = 0; oyuncu.rol = 0; oyuncu.v = pervaneli(oyuncu.tip) ? 223 * oyuncu.oz.hiz : 223; oyuncu.canli = true; oyuncu.can = 100; oyuncu.guc = .7; mod_ = kip; dur = false; durM = false; hasar = 0; giris.fx = giris.fy = 0; kamT = -1;
  O.oluT = 0; kol.forEach((k, i) => { k.canli = true; k.p.copy(oyuncu.p).add(gec.set(i ? 26 : -24, i ? 7 : -3, i ? -34 : 22)); k.yaw = oyuncu.yaw; k.pit = k.rol = 0; k.v = oyuncu.v; }); izSifir(); if (G) G.gec = false;
  document.body.dataset.mod = kip; ['menu', 'son', 'durdur'].forEach(i => $(i).hidden = true);
}
const yolYonu = z => Math.atan2(-(merkez(z - 200) - merkez(z)), 200);
function basla(kip) { ses.ac(); fareKilit(); telefonHazir(); if (kip === 'online') { mod_ = 'online'; dogus(); return; } sifirla(kip); $('menu').hidden = true; gosteri = null; duyur(kip === 'gorev' ? 'GÖREV BAŞLADI' : 'SERBEST UÇUŞ', kip === 'gorev' ? 'Düşman jetlerini düşür, dağlara çarpma' : 'Alçak uç, köprülerin altından geç', 3); }
function izle() { ses.ac(); sifirla('izle'); gosteri = { k: 0, t: 0, eski: gosteri?.eski ?? hedefK }; kademeSec(0, true); kademeBaslik(0); }
function menuAc() { fareBirak(); if (ag.acik) agCik(); sifirla('menu'); $('odaYaz').hidden = true; $('menu').hidden = false; ses.uyari(0, 0); kademeSec((gosteri ? gosteri.eski : hedefK) || 6); gosteri = null; $('rekor').textContent = O.enIyi ? `En iyi puanın: ${O.enIyi.toLocaleString('tr')}` : ''; }
// çarpma biçimi: { nor } yüzeye çarpıp dağılır · { dus } yanarak düşer · { kanat } kanadı kopar, sonra düşer
function bitir(neden, kim, nasil = { dus: true }) {
  if (O.bitti) return; const u = oyuncu; O.bitti = true; $('uyari').classList.remove('on'); ses.uyari(0, 0); u.canli = false; hasar = .5; O.neden = neden; O.sonT = 0; O.kilit = null;
  if (nasil.nor) dagit(u, nasil.nor); else dusur0(u, nasil.kanat);
  if (mod_ === 'online') { O.oluT = nasil.nor ? 4 : 6; ag.yolla({ y: 'oldu', k: kim ?? null }); skorIsle(ag.id, kim); duyur(neden, 'Birazdan yeniden doğuyorsun', 3.2); return; }
  if (!nasil.nor) duyur(neden, '', 2.4); O.sonT = nasil.nor ? 3.4 : 7;
}
function sonEkran() { if (!O.bitti || mod_ === 'online' || mod_ === 'menu') return; fareBirak(); const rekor = mod_ === 'gorev' && O.puan > O.enIyi; if (rekor) { O.enIyi = O.puan; kayit('enIyi', O.puan); } $('son').hidden = false; $('sonBas').textContent = O.neden; $('sonPuan').textContent = O.puan.toLocaleString('tr'); $('sonAlt').textContent = mod_ === 'gorev' ? `${O.vur} düşman · ${O.dalga}. dalga${rekor ? ' · YENİ REKOR' : ` · rekor ${O.enIyi.toLocaleString('tr')}`}` : 'Serbest uçuş'; $('tekrar').focus(); }
// jeti parçalara ayırır; parçalar jetin hızını taşır
function dagit(u, nor) { const hiz = (u.vel || (u.hv || u.yon(new V3())).clone().multiplyScalar(u.v)).clone(), w = u.w || new V3(); u.duser = false; const e = enkaz.ekle(u.m, hiz, w, nor || null); patlat(u.p, nor ? 1.6 : 1.3); if (nor) enkaz.sicrat(u.p.clone(), yukseklik(u.p.x, u.p.z) <= 0, 2.4); u.goster(false); if (u === oyuncu) { O.enk = e; if (O.sonT) O.sonT = 3.4; } }
// kumandasız düşüş: burun hız yönüne döner, gövde kendi ekseninde savrulur
function dusur0(u, kanat = 0) { u.canli = false; u.duser = true; u.vel = (u.hv || u.yon(new V3())).clone().multiplyScalar(u.v); const y = u.yon(new V3()); u.don = kanat ? -kanat * (5 + Math.random() * 2) : (Math.random() < .5 ? -1 : 1) * (1.2 + Math.random() * 3.6); u.w = y.clone().multiplyScalar(u.don * .5).add(gec.randomDirection().multiplyScalar(.6)); u.dT = 0; u.kum = [kanat ? kanat : Math.sign(u.don), -.5, .6, 0]; if (kanat) { enkaz.ekle(u.m, u.vel, u.w, null, kanat); u.m.userData.kanatKopar(kanat); } gec.set((kanat || 0) * 4, 0, 1).applyQuaternion(u.m.quaternion).add(u.p); patlat(gec.clone(), .55); }
function dususAdim(u, dt) {
  u.dT += dt; const y = gec2.copy(ON).applyQuaternion(u.m.quaternion); u.vel.y -= 13 * dt; u.vel.multiplyScalar(Math.exp(-dt * .1)); u.w.addScaledVector(gec.copy(y).cross(u.vel).multiplyScalar(1 / Math.max(40, u.vel.length())), dt * 2.4); u.w.addScaledVector(y, (u.don - u.w.dot(y)) * dt * 1.6); u.w.multiplyScalar(Math.exp(-dt * .55)); u.p.addScaledVector(u.vel, dt); dondurW(u.m, u.w, dt); u.yaw = u.m.rotation.y; u.pit = u.m.rotation.x; u.rol = u.m.rotation.z; u.v = u.vel.length(); u.guc += (.12 - u.guc) * dt;
  u.dI = (u.dI || 0) + dt * 46; while (u.dI > 1) { u.dI--; const q = new V3((Math.random() - .5) * 2, .3, 2 + Math.random() * 3).applyQuaternion(u.m.quaternion).add(u.p).addScaledVector(u.vel, -Math.random() * dt), v = gec.copy(u.vel).multiplyScalar(.16); duman.at(q, v, 2 + Math.random() * 1.6, 1.8, 10, .07, .065, .065, .7, 0, 1, -2); for (let k = 0; k < 2; k++) duman.at(q.addScaledVector(gec2.randomDirection(), .7), v.copy(u.vel).multiplyScalar(.72 + Math.random() * .22), .25 + Math.random() * .4, 1.3 + Math.random(), 4, 5, 1.7, .32, .85, 2); }
  if (u.p.y < Math.max(0, yukseklik(u.p.x, u.p.z)) + 1.2) { dagit(u, zeminNormal(u.p)); return true; } if (kopruCarp(u.p) || trafik && gemiCarp(u.p)) { dagit(u, gec.copy(u.vel).normalize().negate().clone()); return true; } if (u.dT > (u.dPat || 8)) { dagit(u); return true; } return false;
}
// gövdenin beş noktası yere değiyor mu: hafif sürtme, kanat ucu kopması ya da tam çarpma
function temas(u, dt) {
  const uc = u.m.userData.uc, nk = [[0, -.95, .5], [0, -.25, u.oz.B[0][0] + .6], [0, 0, u.oz.B.at(-1)[0]], [uc[0], uc[1], (uc[2] + uc[3]) / 2], [-uc[0], uc[1], (uc[2] + uc[3]) / 2]]; let en = 0, k = -1; const P = new V3(); if (u.temT > 0) u.temT -= dt;
  for (let i = 0; i < 5; i++) { gec.set(...nk[i]).applyQuaternion(u.m.quaternion).add(u.p); const h = gec.y - Math.max(0, yukseklik(gec.x, gec.z)); if (h < en) { en = h; k = i; P.copy(gec); } } if (k < 0) return;
  const su = yukseklik(P.x, P.z) <= 0, n = zeminNormal(P), hv = (u.hv || u.yon(new V3())).clone(), vn = -hv.dot(n) * u.v, ad = su ? 'DENİZE ÇAKILDIN' : temasD.d >= 0 ? 'BİNAYA ÇARPTIN' : harita.tur === 'sehir' ? 'YERE ÇAKILDIN' : 'DAĞA ÇARPTIN', dal = temasD.d >= 0 ? temasD.d : -en * n.y;
  if (k > 2 && vn < 60) { const egik = Math.abs(gec.set(1, 0, 0).applyQuaternion(u.m.quaternion).dot(n)); if (egik > .3) { enkaz.sicrat(P, su, 1.6); sars = 1; bitir('KANADIN KOPTU', undefined, { kanat: k === 3 ? 1 : -1 }); return; } }
  const dik = gec.set(0, 1, 0).applyQuaternion(u.m.quaternion).dot(n); if (vn > (su ? 26 : 19) || (dik < .55 && n.y > .3)) { bitir(ad, undefined, { nor: n }); return; }
  u.p.addScaledVector(n, dal + .05); hv.addScaledVector(n, Math.max(0, vn) / u.v * 1.35 + .012).normalize(); u.hv = hv; gq.setFromUnitVectors(u.yon(gec2), hv); gq.slerp(new Q4(), .35); u.m.quaternion.premultiply(gq); u.yaw = u.m.rotation.y; u.pit = u.m.rotation.x; u.rol = u.m.rotation.z; u.v *= Math.exp(-dt * (su ? .7 : 1)); enkaz.sicrat(P, su, .35); sars = Math.max(sars, .5);
  if (!(u.temT > 0)) { u.temT = .3; O.can -= 6 + Math.max(0, vn) * .9; hasar = Math.min(1, hasar + .35); O.seri = 1; if (O.can <= 0) bitir(ad, undefined, { nor: n }); }
}
let durM = false; let duyT = 0; function duyur(a, b, s = 2) { $('duyBas').textContent = a; $('duyAlt').textContent = b || ''; $('duyuru').classList.add('on'); duyT = s; }
function puan(n, ne) { if (mod_ === 'izle' || mod_ === 'menu' || O.bitti) return; O.puan += Math.round(n * O.seri); O.seri = Math.min(8, O.seri + 1); O.seriT = 7; const e = document.createElement('div'); e.textContent = `+${Math.round(n * (O.seri - 1 || 1))}  ${ne}`; $('akis').prepend(e); setTimeout(() => e.remove(), 2300); while ($('akis').children.length > 4) $('akis').lastChild.remove(); }

function dalgaBas() { O.dalga++; const DT = pervaneli(oyuncu.tip) ? DTIPP : DTIP; const n = Math.min(5, 1 + Math.ceil(O.dalga * .7)); duyur(`${O.dalga}. DALGA`, `${n} düşman uçağı yaklaşıyor`, 2.6); ses.nota(520, .3); ses.nota(390, .4, .12, .2);
  for (let i = 0; i < n; i++) { const d = new Ucak('dusman', DT[(O.dalga * 2 + (i % 2)) % DT.length], 'dusman'), arka = O.dalga > 1 && i % 3 === 1, yon = Math.cos(oyuncu.yaw) >= 0 ? -1 : 1; d.p.copy(guvenli(oyuncu.p.z + yon * (arka ? -520 : 900 + i * 170))); d.p.x += (i - n / 2) * 40; d.p.y = Math.max(70 + i * 22, yukseklik(d.p.x, d.p.z) + 50); d.yaw = yon < 0 ? yolYonu(d.p.z) : yolYonu(d.p.z) + Math.PI; d.v = 240; d.can = 60 + O.dalga * 6; d.arka = arka ? 16 : 0; d.at = 5 + Math.random() * 4; d.sira = i; dusman.push(d); } }

function patlat(p, k = 1) { const y = new V3(); for (let i = 0; i < 34 * k; i++) { y.randomDirection().multiplyScalar(14 + Math.random() * 60 * k); duman.at(p, y, .5 + Math.random() * .9, 3, 13 * k, 9, 3.6, 1, 1, 1, 2.6); } for (let i = 0; i < 26 * k; i++) { y.randomDirection().multiplyScalar(6 + Math.random() * 28 * k); duman.at(p, y, 2 + Math.random() * 2.2, 5, 26 * k, .12, .11, .11, .85, 0, 1.4, -3); } for (let i = 0; i < 26 * k; i++) { y.randomDirection().multiplyScalar(50 + Math.random() * 110); duman.at(p, y, 1 + Math.random(), .8, .2, 14, 7, 2, 1, 1, .7, 40); }
  const d = p.distanceTo(oyuncu.p); ses.patla(d); sars = Math.max(sars, clamp(1.2 - d / 500, 0, 1) * k); }
function fuzeAt(kim, hedef) { const m = new THREE.Mesh(fuzeG, fuzeM); m.rotation.order = 'YXZ'; const y = kim.yon(new V3()), s = (kim.taraf = -(kim.taraf || 1)); m.position.copy(kim.p).add(gec.set(s * 4, -1, 0).applyQuaternion(kim.m.quaternion)); sahne.add(m); fuzeler.push({ m, p: m.position, y, v: kim.v + 60, h: hedef, bizden: kim === oyuncu || (kim.takim === 'uzak' && hedef !== oyuncu), sus: kim.takim === 'uzak', kim: kim.agId, t: 0, iz: m.position.clone() }); ses.fuze(); }
function fisekAt() { if (O.fisekN <= 0 || O.bitti || mod_ === 'menu') return; O.fisekN--; if (mod_ === 'online') ag.yolla({ y: 'fisek' }); ses.fisek(); for (let i = 0; i < 8; i++) { const v = oyuncu.yon(new V3()).multiplyScalar(oyuncu.v * .72).add(gec.set((i % 2 ? 1 : -1) * (14 + i * 5), -8 - Math.random() * 14, (Math.random() - .5) * 20).applyQuaternion(oyuncu.m.quaternion)); fisek.push({ p: oyuncu.p.clone().addScaledVector(v, .02 * i), v, t: -i * .05 }); }
  for (const f of fuzeler) if (!f.bizden && f.h === oyuncu && f.p.distanceTo(oyuncu.p) < 900 && Math.random() < .88) { f.h = fisek[fisek.length - 1 - (Math.random() * 6 | 0)]; if (!f.kacti) { f.kacti = true; puan(150, 'FÜZE ATLATILDI'); } } }
function fuzeBas() { if (O.bitti || mod_ === 'menu' || mod_ === 'izle') return; if (O.fuze > 0 && O.kilit && O.kilitT >= 1) { O.fuze--; fuzeAt(oyuncu, O.kilit); if (O.kilit.agId) ag.yolla({ y: 'fuze', h: O.kilit.agId }); } else if (O.fuze > 0) { ses.nota(220, .1, .08); } }
function vurul(n, kim) { if (O.bitti || O.sin) return; O.can -= n; hasar = Math.min(1, hasar + n / 45); sars = Math.max(sars, .7); O.seri = 1; if (O.can <= 0) bitir(kim !== undefined && uzak.get(kim) ? `${uzak.get(kim).ad.toLocaleUpperCase('tr')} SENİ DÜŞÜRDÜ` : 'VURULDUN', kim); }
function dusur(d, fuze) { if (!d.canli) return; d.canli = false; d.hv = null; if (fuze && Math.random() < .7) dagit(d); else { d.dPat = Math.random() < .3 ? .8 + Math.random() * 1.6 : 9; dusur0(d, Math.random() < .4 ? (Math.random() < .5 ? -1 : 1) : 0); dusen.push(d); } puan(400, 'DÜŞMAN DÜŞTÜ'); O.vur++; ses.odul(); if (O.kilit === d) { O.kilit = null; O.kilitT = 0; } }

// ---------------------------------------------------------------- tek adım
function adim(dt) {
  t += dt; const u = oyuncu; const oto = mod_ === 'menu' || mod_ === 'izle';
  if (oto) { u.guc += (.75 - u.guc) * dt; pilot(u, dt, Math.sin(t * .23) * 95, 52 + 42 * Math.sin(t * .31) + 24 * Math.sin(t * .13), 1.05); u.v += (228 - u.v) * dt; u.uygula(dt); if (Math.random() < dt * .06) { O.fisekN = 6; fisekAtSus(); } }
  else if (u.canli) ucur(u, dt);
  if (u.canli && !oto) { if (kopruCarp(u.p)) bitir('KÖPRÜYE ÇARPTIN', undefined, { nor: (u.hv || u.yon(new V3())).clone().negate() }); else if (trafik && gemiCarp(u.p)) bitir('GEMİYE ÇARPTIN', undefined, { nor: (u.hv || u.yon(new V3())).clone().negate() }); else { temas(u, dt); if (trafik && (dudukT -= dt) < 0) { dudukT = .5; if (yakinVapur(u.p)) { dudukT = 14; ses.duduk(); } } } }
  else if (u.duser) dususAdim(u, dt); else if (!u.canli) { u.v *= Math.exp(-dt); if (O.enk && !O.enk.bitti) u.p.copy(O.enk.m.position); }
  if (O.bitti && O.sonT > 0 && (O.sonT -= dt) <= 0) sonEkran();
  if (oto && kopruCarp(u.p)) u.p.y = 40;
  // dünya z yönünde tekrar eder: sınırı geçince her şeyi birlikte kaydır
  if (u.p.z < 0 || u.p.z > L) { const dz = u.p.z < 0 ? L : -L; kaydir(dz); }
  // kol uçakları
  if (mod_ !== 'online') kol.forEach((k, i) => { if (!u.canli) { pilot(k, dt, i ? 70 : -70, 130 + i * 25); k.uygula(dt); return; } if (Math.cos(u.pit) > .6 && Math.cos(u.rol) > .2) O.kolY = (O.kolY ?? u.yaw) + (mod(u.yaw - (O.kolY ?? u.yaw) + Math.PI, TAU) - Math.PI) * Math.min(1, dt * 1.6); const h = gec.set(i ? 30 : -27, i ? 6 : -2, i ? -46 : 14).applyAxisAngle(YU, oto ? u.yaw : O.kolY ?? u.yaw).add(u.p); const f = mod_ === 'gorev' && dusman.length ? 1 : 0; h.x += (i ? 1 : -1) * f * 18 + Math.sin(t * .5 + i * 3) * 6; h.y += Math.sin(t * .7 + i) * 4; h.y = Math.max(h.y, yukseklik(h.x, h.z) + 16, 9); const e = 1 - Math.exp(-dt * 2.3), ex = gec2.copy(k.p); k.p.lerp(h, e); ex.sub(k.p).negate().multiplyScalar(1 / Math.max(dt, .001)); const hz = ex.length(), yy = hz > 40 ? Math.atan2(-ex.x, -ex.z) : k.yaw, yp = hz > 40 ? Math.asin(clamp(ex.y / hz, -1, 1)) : 0, yd = mod(yy - k.yaw + Math.PI, TAU) - Math.PI;
    k.yaw += yd * Math.min(1, dt * 3); k.pit += (yp - k.pit) * Math.min(1, dt * 3); k.rol += (clamp(yd * 2 + (Math.abs(u.rol) < 1.5 && Math.abs(u.pit) < 1 ? u.rol * .8 : 0), -1.3, 1.3) + Math.sin(t * .8 + i * 2) * .08 - k.rol) * Math.min(1, dt * 2.6); k.guc = u.guc * .9; k.m.rotation.set(k.pit, k.yaw, k.rol); });
  uzakGuncelle(dt);
  if (mod_ === 'online' && O.bitti && (O.oluT -= dt) <= 0) dogus();
  // düşmanlar
  for (const d of dusman) if (d.canli) { const il = gec.subVectors(d.p, u.p), ileri = il.dot(u.yon(gec2)), uz = il.length(); d.arka = Math.max(0, d.arka - dt); const hedefUz = d.arka > 0 ? -260 : 420 + d.sira * 120; d.v += (clamp(u.v + (hedefUz - ileri) * .28, 130, 420) - d.v) * Math.min(1, dt * 1.6); const kac = d.vurT > t ? 1.7 : 1; if (uz > 1100 && !(d.ysT > 0)) { const s = Math.sign(u.p.z - d.p.z), g = Math.cos(d.yaw) >= 0 ? -1 : 1; if (s !== g) { d.ys = s; d.ysT = 5; } } d.guc = clamp((d.v - 150) / 170, .3, 1.1);
      pilot(d, dt, Math.sin(t * (.42 + d.sira * .07) + d.t0) * 120 * kac, 85 + 55 * Math.sin(t * .37 + d.t0 * 2) + d.sira * 12, 1.1); d.uygula(dt); d.at -= dt; if (d.at < 0 && !O.bitti && uz < 1500) { d.at = Math.max(4.5, 11 - O.dalga * .6) + Math.random() * 5; if (fuzeler.filter(f => !f.bizden).length < 1 + O.dalga / 3) { fuzeAt(d, u); } }
      if (d.can < 35 && Math.random() < dt * 40) duman.at(d.p, gec.set(0, 2, 0), 2.2, 2, 11, .1, .1, .1, .7); if (uz < 11) { dusur(d); vurul(45); } }
  dusman = dusman.filter(d => d.canli || (d.duser || d.sil(), false)); dusen = dusen.filter(d => !dususAdim(d, dt) || (d.sil(), false)); enkaz.adim(dt);
  // füzeler
  for (const f of fuzeler) { f.t += dt; f.v += (Math.max(470, oyuncu.v + 190) - f.v) * dt * 1.8; const sn = f.sn; if (sn) fuzeGecis(f, dt); const h = f.h; if (h && (h.canli !== false) && !(h.t > 3.4)) { gec.subVectors(h.p, f.p); const uz = gec.length(); if (h.v && h.v.x === undefined) gec.addScaledVector(h.yon(gec2), h.v * uz / f.v * .8); else if (h.v) gec.addScaledVector(h.v, uz / f.v * .5); gec.normalize(); const a = f.y.angleTo(gec), mx = (f.bizden ? 2.7 : 1.15) * dt; f.y.lerp(gec, a > .001 ? Math.min(1, mx / a) : 1).normalize(); const adimM = f.v * dt; if (uz < Math.max(9, adimM)) { f.bit = true; if (h === u) { patlat(f.p, .7); vurul(34, f.kim); } else if (h.agId || f.sus) patlat(f.p, .8); else if (h.takim) dusur(h, true); else patlat(f.p, .6); } }
    if (!sn) f.p.addScaledVector(f.y, f.v * dt); f.m.rotation.set(Math.asin(f.y.y), Math.atan2(-f.y.x, -f.y.z), 0); const n = Math.min(sn ? 24 : 6, Math.ceil(f.p.distanceTo(f.iz) / 3.2)); for (let i = 0; i < n; i++) duman.at(gec.lerpVectors(f.iz, f.p, i / n), gec2.set(0, .6, 0), 2.6, .7, 3.4, .75, .74, .74, .55); f.iz.copy(f.p); duman.at(gec.copy(f.p).addScaledVector(f.y, -2), gec2.set(0, 0, 0), .06, 2.2, 1.5, 16, 8, 3, 1, 1); if (!sn && f.t > 9 || f.p.y < Math.max(0, yukseklik(f.p.x, f.p.z))) { if (!f.bit) patlat(f.p, .5); f.bit = true; } }
  fuzeler = fuzeler.filter(f => !f.bit || (sahne.remove(f.m), false));
  // ısı fişekleri
  for (const f of fisek) { f.t += dt; if (f.t < 0) { f.p.copy(oyuncu.p); continue; } f.v.multiplyScalar(Math.exp(-dt * .75)); f.v.y -= 16 * dt; f.p.addScaledVector(f.v, dt); duman.at(f.p, gec.set(0, 0, 0), .07, 3.6, 2.6, 26, 15, 6, 1, 1); if (Math.random() < dt * 55) duman.at(f.p, gec.set(0, 1, 0), 2.2, .8, 4.2, .85, .8, .76, .42); } fisek = fisek.filter(f => f.t < 3.6 && f.p.y > 0);
  // mermiler (görsel)
  for (const m of mermi) { m.t += dt; m.p.addScaledVector(m.y, 1150 * dt); } mermi = mermi.filter(m => m.t < .85 && m.p.y > Math.max(0, yukseklik(m.p.x, m.p.z)));
  if (!oto && u.canli) savas(dt);
  sars *= Math.exp(-dt * 2.6); hasar = Math.max(O.can < 30 && !O.bitti && !oto ? .22 + .12 * Math.sin(t * 6) : 0, hasar - dt * (O.bitti ? .45 : .9));
  izGuncelle(dt); duman.guncelle(dt); if (duyT > 0 && (duyT -= dt) <= 0) $('duyuru').classList.remove('on');
}
function fisekAtSus() { const s = ses.c; ses.c = null; const m = mod_; mod_ = 'izle'; fisekAt(); mod_ = m; ses.c = s; }
// Fareyle nişan: fare serbest bir bakış yönünü çevirir, jet kendi yatıp çekerek oraya döner
const tuvalK = $('oyun'), kilitli = () => document.pointerLockElement === tuvalK, oynuyor = () => mod_ === 'gorev' || mod_ === 'serbest' || mod_ === 'online';
function fareKilit() { if (ucusKip !== 'nisan' || dokunmatik || kilitli() || !tuvalK.requestPointerLock || navigator.userActivation?.isActive === false) return; try { tuvalK.requestPointerLock()?.catch?.(() => {}); } catch (e) { } }
function fareBirak() { if (kilitli()) document.exitPointerLock(); }
function nisanCevir(dx, dy) { if (!nisQ || O.sin) return; if (gec.copy(YU).applyQuaternion(nisQ).y > .25) nisQ.premultiply(gq.setFromAxisAngle(YU, -dx)); else nisQ.multiply(gq.setFromAxisAngle(YU, -dx)); nisQ.multiply(gq.setFromAxisAngle(gec.set(1, 0, 0), -dy)).normalize(); if (Math.abs(dy) > .0005) nisT = t; }
const nN = new V3(), nT = new V3(), nU = new V3(), nR = new V3(), nK = new V3(), nq = new Q4();
function nisanAdim(dt) {
  if (!kilitli() && giris.fare && !durM) { const kn = v => Math.sign(v) * Math.max(0, Math.abs(v) - .86) / .14; const a = kn(giris.kx || 0), b = kn(giris.ky || 0); if (a || b) nisanCevir(a * 1.7 * dt, b * 1.5 * dt); }
  // bakış ufka göre yavaşça düzelir; taklada fare durana kadar bekler
  nR.set(1, 0, 0).applyQuaternion(nisQ); nU.copy(YU).applyQuaternion(nisQ); nT.copy(ON).applyQuaternion(nisQ); if (nU.y > 0 || t - nisT > .5) { const h = nT.x * nT.x + nT.z * nT.z; nisQ.multiply(gq.setFromAxisAngle(gec.set(0, 0, 1), clamp(-Math.atan2(nR.y, nU.y) * 3 * h, -2.2, 2.2) * dt)).normalize(); }
}
function nisanUcus(u, dt) {
  const q = u.m.quaternion, c = u.oz.cev, et = clamp((u.v - 45) / 120, .12, 1) * clamp(1.25 - u.v / 1300, .7, 1); nN.copy(ON).applyQuaternion(q); nT.copy(ON).applyQuaternion(nisQ); const a = nN.angleTo(nT); nK.crossVectors(nN, nT);
  if (a > 2.5) { nU.copy(YU).applyQuaternion(nisQ); const s = O.nisS ||= nK.dot(nU) >= 0 ? 1 : -1; nK.normalize().lerp(nU.multiplyScalar(s), smooth(2.5, 2.9, a)); } else O.nisS = 0;
  if (nK.lengthSq() < 1e-10) nK.set(1, 0, 0).applyQuaternion(q); nK.normalize();
  nU.copy(YU).applyQuaternion(nisQ).applyQuaternion(nq.setFromAxisAngle(nK, -a)); nU.addScaledVector(nN, -nU.dot(nN)).normalize(); nR.crossVectors(nN, nU); nT.crossVectors(nK, nN); nT.addScaledVector(nN, -nT.dot(nN)).normalize();
  const hx = nT.dot(nR), hy = nT.dot(nU), ux = hx * a * 5, uy = 1 + (hy > 0 ? hy * a * 5 : Math.max(-.88, hy * a)); nU.multiplyScalar(uy).addScaledVector(nR, ux);
  nq.copy(q).invert(); nU.applyQuaternion(nq); nT.applyQuaternion(nq); const re = Math.atan2(nU.x, nU.y), ters = (w, m) => Math.sign(w) * Math.min(1, Math.abs(w) / m) ** (1 / 1.3), py = nT.y * Math.min(a * 3.2, 2) * (Math.abs(re) > 1 && a > .3 ? Math.max(.1, Math.cos(re)) : 1);
  return [ters(clamp(re * 4, -3.2, 3.2), 3.3 * c * et), ters(py, (py > 0 ? 1.18 : .8) * c * et), clamp(nT.x * a * 2.6 / (.42 * et), -1, 1)];
}
// Otomatik kobra: gövde hız yönünden kopar, burun 115 dereceye dikilir, hız yarıya iner, sonra jet kendi yoluna düzelir
const kobEgri = s => 2.0 * smooth(0, .75, s) * (1 - smooth(1.15, 2.05, s)), KOB_SON = 2.45;
function kobraBas() {
  const u = oyuncu; if (O.bitti || durM || !u.canli || u.kob || t < (O.kobT || 0) || !(mod_ === 'gorev' || mod_ === 'serbest' || mod_ === 'online')) return;
  if (u.v < 125) { duyur('HIZ YETMİYOR', 'Kobra için biraz hızlan', 1.4); return; }
  u.kob = { t: 0, q: new Q4().setFromEuler(E.set(u.pit, u.yaw, u.rol)), h: new Q4().setFromEuler(E.set(clamp(u.pit * .35, -.2, .3), u.yaw, 0)), v0: u.v, v1: Math.max(108, u.v * .46), a: 0 };
}
// Maverick manevrası (Kvoçur çanı): kobra tuşu basılıyken dümen verilince jet burnunu göğe diker, havada asılı kalır, burnu o yandan aşağı devrilir; ters dönüp dalar, yuvarlanarak düzelir
const CAN_SON = 4.4, kamYk = new V3();
function maverick(u, yon) {
  if (!yon) { O.mvK = false; return; } if (O.mvK) return; if (!u.kob) kobraBas(); const k = u.kob; if (!k || k.mv || k.t > 1.5) return;
  O.mvK = true; k.mv = { t: 0, s: yon, a0: k.a, sag: new V3(1, 0, 0).applyQuaternion(k.h).multiplyScalar(yon) }; k.v1 = Math.max(88, k.v0 * .34); if (!O.canD) { O.canD = true; duyur('MAVERICK!', '', 1.2); }
}
// Kobra ya da Maverick sırasında gelen füze: yolu jetin hemen yanından geçecek biçimde bükülür. Maçta ilk seferinde ağır çekim ve yan kamera; online modda herkesin ekranında, yine maçta bir kez.
function fuzeSiyir(u) {
  const m = u.kob, mt = m ? m.mv?.t ?? m.t : 0; if (m?.f) for (const q of fuzeler) if (!q.bizden && q.h === u) q.h = null; if (!m || mt > 1.3 || m.f) return; let f = null, en = mt > .6 ? 420 : 1300; for (const q of fuzeler) { if (q.bizden || q.h !== u || q.sn || q.bit) continue; const d = q.p.distanceTo(u.p); if (d < en) { en = d; f = q; } } if (!f) return;
  const r = f.p.clone().sub(u.p), n = r.clone().normalize(), o = (m.mv?.sag || gec2.set(u.kacY = -(u.kacY || 1), 0, 0).applyQuaternion(m.h)).clone().multiplyScalar(-1); o.addScaledVector(n, -o.dot(n)); if (o.lengthSq() < .09) o.copy(YU).addScaledVector(n, -n.y); o.normalize(); m.f = f;
  for (const q of fuzeler) if (q !== f && !q.bizden && q.h === u) q.h = null; f.sn = { t: 0, T: Math.max(.4, 1.05 - mt), r, n, o, uz: r.length() }; f.h = null;
  if (!O.sin && !O.sinOldu) { O.sinOldu = true; O.sin = f; O.uSin = null; O.sinA = 0; f.m.scale.setScalar(1.8); document.body.classList.add('sinema'); if (G) G.gec = false; if (mod_ === 'online') ag.yolla({ y: 'sin' }); }
}
function fuzeGecis(f, dt) {
  const s = f.sn, u = oyuncu; s.t += dt; const k = s.t / s.T; gec2.copy(f.p); f.p.copy(u.p).addScaledVector(s.r, 1 - k).addScaledVector(s.o, 9 * smooth(0, .7, k)); f.p.y = Math.max(f.p.y, zemin(f.p.x, f.p.z) + 3); gec2.subVectors(f.p, gec2); if (gec2.lengthSq() > 1e-6) f.y.copy(gec2).normalize();
  if (k >= 1 && !s.gecti) { s.gecti = true; ses.pat(O.sin === f ? 1.5 : .7, 2400, 160, .9, 'bandpass'); sars = Math.max(sars, .5); if (!f.kacti) { f.kacti = true; puan(250, 'FÜZE ATLATILDI'); } }
  if (k > 1 && (k - 1) * s.uz > 300 || !u.canli) { f.sn = null; f.v = 480; f.t = Math.max(f.t, 8.1); f.iz.copy(f.p); if (O.sin === f) sinemaBit(); }
}
function sinemaBit() { if (O.sin) O.sin.m.scale.setScalar(1); O.sin = null; document.body.classList.remove('sinema'); if (G) G.gec = false; }
// ağır çekim: füze ekranda hep aynı ağırlıkta geçsin diye oyun hızı uzaklığa göre ayarlanır
function yavaslik() { if (O.sin && !fuzeler.includes(O.sin)) sinemaBit(); const f = O.sin; if (!f?.sn) { if (O.uSin) { const t = O.uSin.t; return 1 - .86 * smooth(0, .3, t) * (1 - smooth(1.9, 2.6, t)); } return 1; } const s = f.sn, d = Math.abs(1 - s.t / s.T) * s.uz; return Math.min(1, Math.max(mod_ === 'online' ? .12 : 0, (30 + 620 * smooth(14, 230, d)) / (s.uz / s.T))); }
// Gövdenin ağırlığı var: açılar hedefe yay gibi gider, geç kalır, aşar ve geri sallanır.
function kobraUcus(u, dt) {
  const k = u.kob; k.t += dt; k.q.slerp(k.h, 1 - Math.exp(-dt * 3)); const m = k.mv; if (m) { m.t += dt; m.f0 ??= 0; m.vf ??= 0; } k.va ??= 0; const v0 = k.va;
  for (let n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, i = 0; i < n; i++) {
    if (!m) k.va += (95 * (kobEgri(k.t) - k.a) - 13.5 * k.va) * h;
    else if (!m.cik) { // burun dikilir; hava tutmayınca jet o yana devrilir, çan gibi aşağıda sallanır
      k.va += (30 * (1.66 - k.a) - 7.2 * k.va) * h; const hiz = smooth(1.05, 1.5, k.a); m.vf += hiz * (15 * Math.sin(m.f0) + 3.4 * Math.exp(-m.f0 * 2.5) - 2.3 * m.vf) * h; m.f0 += m.vf * h;
      if (m.t > 2.15 && m.f0 > 2.6) m.cik = m.t;
    } else { const g = smooth(0, .5, m.t - m.cik); k.va += g * (17 * (0 - k.a) - 7.6 * k.va) * h; m.vf += g * (19 * (TAU - m.f0) - 7.4 * m.vf) * h; m.f0 += m.vf * h; }
    k.a += k.va * h;
  }
  const a = k.a, sa = Math.sin(clamp(a, 0, 1.57)), f0 = m ? m.f0 : 0, da = k.va, tit = sa * smooth(70, 190, u.v) * .022, q = u.m.quaternion.copy(k.q);
  if (m) q.multiply(gq.setFromAxisAngle(gec.set(0, 0, 1), -m.s * f0)); q.multiply(gq.setFromAxisAngle(gec.set(1, 0, 0), a + tit * Math.sin(k.t * 47)));
  q.multiply(gq.setFromAxisAngle(gec.set(0, 0, 1), (m ? m.s * .42 * Math.sin(f0) : .05 * sa * Math.sin(k.t * 5.3)) + tit * 1.5 * Math.sin(k.t * 61 + 1))); u.yaw = u.m.rotation.y; u.pit = u.m.rotation.x; u.rol = u.m.rotation.z;
  // yol: gövde dönse de jet bir süre eski yönünde kayar, yükselir, asılı kalır, sonra düşer
  const yuk = u.p.y - Math.max(0, yukseklik(u.p.x, u.p.z)), dal = m ? smooth(1.7, 2.9, f0) * (1 - smooth(3.5, 5.4, f0)) * smooth(7, 26, yuk) : 0;
  const f = u.hv ||= new V3(); gec.set(m ? m.s * .26 * sa : 0, m ? .66 * sa * (1 - smooth(.35, 1.9, f0)) - .5 * dal : .07 * sa, -1).applyQuaternion(k.q).normalize(); if (k.t <= dt * 1.5 && f.lengthSq() < .5) f.copy(gec); f.lerp(gec, 1 - Math.exp(-dt * (m && !m.cik ? 4.2 : 5.5))).normalize();
  const gz = m ? m.cik ? 1.18 : m.t > .55 ? .12 : .9 : k.t > 1.2 ? 1.1 : .8; u.v += (k.v1 - u.v) * Math.min(1, dt * 2.6 * sa) - f.y * 26 * dt + (m?.cik ? 42 * Math.cos(clamp(a, 0, 1.57)) * dt : 0); u.v = Math.max(u.v, 78); u.guc += (gz - u.guc) * Math.min(1, dt * 4);
  u.g = 1.3 * Math.min(1, a * 1.5) * smooth(60, 200, u.v); u.w = new V3(da, 0, 0).applyQuaternion(q); sars = Math.max(sars, .34 * sa * smooth(80, 210, u.v) + (m?.cik ? .12 * (1 - smooth(.3, 1.2, m.t - m.cik)) : 0));
  giris.x = giris.y = giris.d = 0; const iv = clamp((k.va - v0) / Math.max(dt, 1e-3) * .05, -1, 1); u.kum = [m ? clamp(m.s * (m.cik ? 1 : .5) * Math.cos(f0), -1, 1) : .25 * Math.sin(k.t * 5.3), clamp(iv + da * .22, -1, 1), m ? clamp(m.s * (m.cik ? (TAU - f0) * .5 : f0 > 2.9 ? -.6 : 1), -1, 1) : 0, 1];
  // kanat üstünde yoğuşan buhar: hız ve hücum açısı büyükken kalın, jet havada asılıyken incelir
  const bu = sa * (.28 + .72 * smooth(95, 200, u.v)); if (a > .3 && U.uEro.value > .5) for (let i = 0; i < 4; i++) if (Math.random() < dt * 62 * (.35 + bu)) { const yan = (Math.random() - .5) * 2, r = Math.random(); gec.set(yan * 4.6, .45 + r * .9, -1.5 + Math.abs(yan) * 2.6 + Math.random() * 3.4).applyQuaternion(q).add(u.p); gec2.copy(f).multiplyScalar(u.v * (.80 + r * .12)).addScaledVector(kamYk.set(0, 1, 0).applyQuaternion(q), 5 + r * 9); duman.at(gec, gec2, .16 + Math.random() * .26, .8 + r * .7, 6.5, .95, .97, 1, .26 * bu); }
  fuzeSiyir(u); if (m ? m.cik && (Math.abs(a) < .035 && Math.abs(TAU - f0) < .05 && m.t - m.cik > .8 || m.t > CAN_SON) : k.t >= KOB_SON) { u.kob = null; O.kobT = t + .6; if (ucusKip === 'kolay') u.hv = null; }
}
function ucur(u, dt) {
  let x = tut('sag') - tut('sol'), y = tut('yukari') - tut('asagi'), d = tut('dumSag') - tut('dumSol');
  if (giris.dok && dokunmatik && ucusKip === 'nisan') { const dz = v => Math.abs(v) < .2 ? 0 : (v - Math.sign(v) * .2) / .8; x += dz(giris.dok.x); } else if (giris.dok) { x += giris.dok.x; y -= giris.dok.y; } else if (giris.fare && !x && !y) { const e = (v) => { const a = Math.max(0, Math.abs(v) - .05) / .95; return Math.sign(v) * Math.min(1, a * 1.35) ** 1.35; }; if (ucusKip !== 'nisan') { x = e(giris.fx); y = -e(giris.fy); } }
  let dum = 0, gaz = tut('gaz') - tut('yavas') - (giris.yavas ? 1 : 0) - (giris.dok && dokunmatik && ucusKip === 'nisan' && Math.abs(giris.dok.y) > .25 ? giris.dok.y : 0), yan = tut('yakici') || giris.yan; const gp = navigator.getGamepads?.()[0]; if (gp) { const d = v => Math.abs(v) < .14 ? 0 : v; x += d(gp.axes[0]); y -= d(gp.axes[1]); dum = d(gp.axes[2] || 0) + (gp.buttons[5]?.pressed ? 1 : 0) - (gp.buttons[4]?.pressed ? 1 : 0); yan ||= gp.buttons[7]?.pressed; giris.gpA = gp.buttons[0]?.pressed; if (gp.buttons[2]?.pressed && !giris.gp2) fuzeBas(); if (gp.buttons[1]?.pressed && !giris.gp1) fisekAt(); if (gp.buttons[3]?.pressed && !giris.gp3) kobraBas(); giris.gp3 = gp.buttons[3]?.pressed; giris.gp2 = gp.buttons[2]?.pressed; giris.gp1 = gp.buttons[1]?.pressed; }
  maverick(u, tut('kobra') || giris.kobra || gp?.buttons[3]?.pressed ? Math.sign(Math.abs(d + dum) > .5 ? d + dum : giris.kobY || 0) : 0);
  let hz = 7; if (ucusKip === 'nisan') { nisQ ||= new Q4().setFromEuler(E.set(u.pit, u.yaw, 0)); if ((giris.dok && !dokunmatik) || y || (gp && x && !tut('sol') && !tut('sag'))) nisQ.slerp(gq.setFromEuler(E.set(u.pit, u.yaw, u.rol)), 1 - Math.exp(-dt * 7)); else { hz = 13; u.m.rotation.set(u.pit, u.yaw, u.rol); nisanAdim(dt); const n = nisanUcus(u, dt); x = x || n[0]; y = n[1]; d = d || dum ? d : n[2]; } }
  if (u.kob) kobraUcus(u, dt); else {
  giris.x += (clamp(x, -1, 1) - giris.x) * Math.min(1, dt * hz); giris.y += (clamp(y, -1, 1) - giris.y) * Math.min(1, dt * hz); giris.d += (clamp(d + dum, -1, 1) - giris.d) * Math.min(1, dt * hz); const ger = ucusKip !== 'kolay', hg = yan ? 1.15 : clamp(.62 + gaz * (gaz < 0 && ger ? .57 : .4), .05, 1); u.guc += (hg - u.guc) * Math.min(1, dt * 3); const hv = (105 + u.guc * 190 + (yan ? 70 : 0)) * u.oz.hiz; if (ger) ucurGercek(u, dt, hv); else { u.hv = null; u.v += (hv - u.pit * 45 - u.v) * Math.min(1, dt * .9);
  // yatış dönüşü sürükler: önce yat, sonra dön
  u.rol += (-giris.x * 1.32 - u.rol) * Math.min(1, dt * 4.6 * u.oz.cev); u.yaw += Math.sin(u.rol) * .92 * u.oz.cev * dt * (240 / Math.max(190, u.v)); const hp = giris.y * .95; u.pit += (hp - u.pit) * Math.min(1, dt * 2.1); u.g = Math.abs(Math.sin(u.rol)) * .8 + Math.abs(giris.y) * .4;
  if (u.p.y > 1150) u.pit -= (u.p.y - 1150) * .004 * dt * 10; const kn = Math.abs(u.p.x) - 2350; if (kn > 0) { const h = u.p.x > 0 ? 1 : -1, d = Math.sin(u.yaw) * h; if (d < .3) u.yaw += h * dt * .9 * (Math.cos(u.yaw) >= 0 ? 1 : -1); }
  u.yaw -= giris.d * .35 * dt; }
  u.kum = [giris.x, giris.y, clamp(giris.d + giris.x * .25, -1, 1), clamp((150 - u.v) / 60, 0, 1)]; }
  u.uygula(dt);
  // alçak uçuş ve köprü altı ödülleri
  O.seriT -= dt; if (O.seriT <= 0) O.seri = 1; const deniz_ = yukseklik(u.p.x, u.p.z) < 0; if (deniz_ && u.p.y < 14) { O.alc = (O.alc || 0) + dt; if (O.alc > 2) { O.alc = 0; puan(60, 'ALÇAK UÇUŞ'); } } else O.alc = 0;
  for (const b of KOPRU) { const d = mod(u.p.z - b + L / 2, L) - L / 2; if (O.kopruY !== null && O.kb === b && Math.sign(d) !== Math.sign(O.kopruY) && Math.abs(d) < 60) { if (u.p.y < 57 && Math.abs(u.p.x - merkez(b)) < 172) { puan(300, 'KÖPRÜ ALTI'); ses.odul(); } else if (u.p.y < 200 && Math.abs(u.p.x - merkez(b)) < 172) { puan(500, 'KABLOLARIN ARASI'); ses.odul(); } } if (Math.abs(d) < 900) { O.kopruY = d; O.kb = b; } }
  let yk = 1e9; for (const [a, b] of [[14, 0], [-14, 0]]) { gec.set(a, 0, b).applyQuaternion(u.m.quaternion).add(u.p); yk = Math.min(yk, gec.y - yukseklik(gec.x, gec.z)); } if (yk < 1 && u.p.y > 16 && t > (O.siyT || 0)) { O.siyT = t + 1.5; puan(120, binaMi(u.p.x + 16, u.p.z) || binaMi(u.p.x - 16, u.p.z) || binaMi(u.p.x, u.p.z) ? 'BİNAYI SIYIRDIN' : 'SIYIRDIN'); sars = Math.max(sars, .35); }
}
// Gerçek uçuş: çubuk dönüş hızını verir, jet takla atar, ters uçar, fıçı döner. Hız yönü burnun arkasından gelir.
function dondur(q, hedef, aci) { gec2.copy(ON).applyQuaternion(q); const e = new V3().crossVectors(gec2, hedef), l = e.length(); if (l < 1e-4) { if (gec2.dot(hedef) > 0) return; e.set(1, 0, 0).applyQuaternion(q); } else e.multiplyScalar(1 / l); q.premultiply(gq.setFromAxisAngle(e, Math.min(gec2.angleTo(hedef), aci))); }
function ucurGercek(u, dt, hv) {
  const q = u.m.quaternion.setFromEuler(E.set(u.pit, u.yaw, u.rol)), c = u.oz.cev, et = clamp((u.v - 45) / 120, .12, 1) * clamp(1.25 - u.v / 1300, .7, 1), eg = v => Math.sign(v) * Math.abs(v) ** 1.3;
  const px = eg(giris.y) * (giris.y > 0 ? 1.18 : .8) * c * et, rz = -eg(giris.x) * 3.3 * c * et, ry = -(giris.d * .42 * et);
  gec.set(px, ry, rz); const l = gec.length(); if (l > 1e-5) q.multiply(gq.setFromAxisAngle(gec.multiplyScalar(1 / l), l * dt));
  // yatık kanat jeti kendiliğinden döndürür; çubuk ortadayken az yatıksa kanatlar düzelir
  const sag = new V3(1, 0, 0).applyQuaternion(q), ust = new V3(0, 1, 0).applyQuaternion(q); q.premultiply(gq.setFromAxisAngle(YU, sag.y * .42 * et * dt * (ust.y > 0 ? 1 : .3)));
  if (Math.abs(giris.x) < .06 && ust.y > .9) q.multiply(gq.setFromAxisAngle(ON, sag.y * dt * 1.1));
  const y = u.yon2 ||= new V3(); y.copy(ON).applyQuaternion(q); u.v += ((hv - u.v) * .55 - y.y * 23 - Math.abs(px) * 13) * dt; u.v = Math.max(35, u.v);
  // perdövites: çok yavaşlayınca burun düşer
  const pd = clamp((92 - u.v) / 45, 0, 1); if (pd > 0) { dondur(q, ASAGI, pd * 1.1 * dt); sars = Math.max(sars, pd * .12); if (pd > .12 && t > (O.pdT || 0)) { O.pdT = t + 5; duyur('PERDÖVİTES', 'Burnu indir, gaz ver', 1.8); } }
  if (u.p.y > 1900) { const h = new V3(y.x, -.25, y.z).normalize(), k = clamp((u.p.y - 1900) / 200, 0, 1) * 1.6 * dt; dondur(q, h, k); if (nisQ) dondur(nisQ, h, k * 1.3); }
  const kn = Math.abs(u.p.x) - 2350; if (kn > 0 && y.x * Math.sign(u.p.x) > -.3) { const h = new V3(-Math.sign(u.p.x), y.y * .5, y.z * .6).normalize(), k = clamp(kn / 150, 0, 1) * 1.5 * dt; dondur(q, h, k); if (nisQ) dondur(nisQ, h, k * 1.3); }
  q.normalize(); u.yaw = u.m.rotation.y; u.pit = u.m.rotation.x; u.rol = u.m.rotation.z; y.copy(ON).applyQuaternion(q);
  u.hv ||= y.clone(); u.hv.lerp(y, 1 - Math.exp(-dt * (3.2 + 2 * et) * (1 - pd * .75))).normalize(); if (pd > 0) { u.hv.y -= pd * dt * .8; u.hv.normalize(); } u.g = Math.abs(px) * .95 + Math.abs(rz) * .1; u.w = new V3(px, ry, rz).applyQuaternion(q);
}
function savas(dt) {
  const u = oyuncu, y = u.yon(new V3()); if (O.fuze < O.enFuze && (O.fuzeT += dt) > 5) { O.fuze++; O.fuzeT = 0; } if (O.fisekN < 6 && (O.fisekT += dt) > 4) { O.fisekN++; O.fisekT = 0; } O.can = Math.min(O.enCan, O.can + dt * 1.2);
  if (mod_ === 'gorev' && !dusman.length && !O.bitti) { if ((O.bekle -= dt) < 0) { if (O.dalga) { puan(500, 'DALGA TEMİZ'); O.can = Math.min(O.enCan, O.can + 35); O.fuze = O.enFuze; } O.bekle = 3.5; dalgaBas(); } }
  let en = null, ea = .30; for (const d of hedefler()) { if (!d.canli) continue; gec.subVectors(d.p, u.p); const uz = gec.length(); if (uz > 2200) continue; const a = gec.normalize().angleTo(y) * (d === O.kilit ? .7 : 1); if (a < ea) { ea = a; en = d; } } if (en !== O.kilit) { O.kilit = en; O.kilitT = 0; } if (en) { const o = O.kilitT; O.kilitT = Math.min(1, O.kilitT + dt * 1.5); if (o < 1 && O.kilitT >= 1) ses.nota(1400, .25, .1); }
  if ((giris.ates || tut('top') || giris.gpA) && (O.atT = (O.atT || 0) - dt) <= 0) { O.atT = .055; ses.top(); const yy = y.clone(); if (O.kilit && ea < .16) { gec.subVectors(O.kilit.p, u.p); const uz = gec.length(); gec.addScaledVector(O.kilit.yon(gec2), O.kilit.v * uz / 1150).addScaledVector(y, -u.v * uz / 1150).normalize(); if (uz < 1100) { yy.lerp(gec, .92).normalize(); if (Math.random() < clamp(1.15 - uz / 1000, .12, .8) * (1 - ea * 3)) { if (O.kilit.agId) ag.yolla({ y: 'vur', h: O.kilit.agId, n: 7 }); else O.kilit.can -= 7; O.kilit.vurT = t + 1; duman.at(O.kilit.p, gec2.set(0, 0, 0), .16, 2.5, 1, 14, 8, 3, 1, 1); if (!O.kilit.agId && O.kilit.can <= 0) dusur(O.kilit); } } }
    yy.x += (Math.random() - .5) * .006; yy.y += (Math.random() - .5) * .006; mermi.push({ p: gec.set(.4, .7, -7.5).applyQuaternion(u.m.quaternion).add(u.p).clone(), y: yy.clone().multiplyScalar(1).addScaledVector(y, u.v / 1150), t: 0 }); duman.at(gec, gec2.copy(y).multiplyScalar(u.v), .05, 1.4, .8, 14, 8, 3, .8, 1); }
  const teh = fuzeler.some(f => !f.bizden && f.h === u); $('uyari').classList.toggle('on', teh); ses.uyari(teh ? 2 : O.kilit && O.kilitT < 1 ? 1 : 0, t);
}

// ---------------------------------------------------------------- izler, sprey, buhar
const iz = [], uc = [[], []]; let izT = 0; function izSifir() { iz.length = 0; uc[0].length = uc[1].length = 0; for (const v of U.uTrail.value) v.set(0, -999, 0, 0); }
function izGuncelle(dt) {
  const u = oyuncu; izT += dt; if (izT > .11 || !iz.length) { izT = 0; iz.unshift(new THREE.Vector4(u.p.x, u.p.y, u.p.z, 0)); if (iz.length > 11) iz.pop(); } const alc = u.canli ? smooth(26, 5, u.p.y) * (yukseklik(u.p.x, u.p.z) < 0 ? 1 : 0) : 0; iz[0].w = alc; const A = U.uTrail.value; A[0].set(u.p.x, u.p.y, u.p.z, alc); for (let i = 0; i < 11; i++) iz[i] ? A[i + 1].copy(iz[i]) : A[i + 1].set(0, -999, 0, 0);
  if (alc > .05 && U.uSea.value > .5) { const n = alc * dt * 150; for (let i = 0; i < n || Math.random() < n - i; i++) { if (i > 12) break; const s = Math.random() < .5 ? -1 : 1, y = u.yon(gec2); gec.set(u.p.x - y.x * (10 + Math.random() * 8) + s * (1.5 + Math.random() * 3), .4, u.p.z - y.z * (10 + Math.random() * 8)); duman.at(gec, new V3(y.x * u.v * .32 + s * y.z * -9, 6 + Math.random() * 12, y.z * u.v * .32 + s * y.x * 9), .8 + Math.random() * .8, 1, 5.5, .92, .95, 1, .34 * alc, 0, 1.6, 12); } }
  for (const s of [0, 1]) { gec.set((s ? 1 : -1) * u.m.userData.uc[0], u.m.userData.uc[1], u.m.userData.uc[3]).applyQuaternion(u.m.quaternion).add(u.p); uc[s].unshift({ x: gec.x, y: gec.y, z: gec.z, a: clamp((u.g - .38) * 1.5, 0, 1) * (u.canli ? 1 : 0), t }); while (uc[s].length > 60 || (uc[s].length && t - uc[s].at(-1).t > .85)) uc[s].pop(); }
}
function cizgiler() { cizgi.basla(); const k = .35 + .65 * U.uAtmo.value, a = new V3(), b = new V3(); for (const m of mermi) { a.copy(m.p); b.copy(m.p).addScaledVector(m.y, -16); cizgi.ekle(b, a, .04, .16, 22, 9, 2.4, .1, k); } for (const s of uc) for (let i = 0; i + 1 < s.length; i++) { const p = s[i], q = s[i + 1]; if (p.a + q.a < .02) continue; a.set(p.x, p.y, p.z); b.set(q.x, q.y, q.z); const f = e => e.a * (1 - (t - e.t) / .85) ** 2 * .42; cizgi.ekle(a, b, .08 + (t - p.t) * .3, .08 + (t - q.t) * .3, 1.5, 1.35, 1.3, f(p), f(q), .6); } cizgi.bitir(); }
function kaydir(dz) { const f = o => { if (o) o.z += dz; }; f(oyuncu.p); kol.forEach(k => f(k.p)); uzak.forEach(k => { f(k.p); f(k.hp); }); dusman.forEach(d => f(d.p)); fuzeler.forEach(m => { f(m.p); f(m.iz); }); dusen.forEach(d => f(d.p)); enkaz.kaydir(dz); f(kamO); fisek.forEach(m => f(m.p)); mermi.forEach(m => f(m.p)); iz.forEach(f); uc.forEach(s => s.forEach(f)); duman.kaydir(dz); f(kam.position); f(kamP); f(sabit); G.kaydir(dz); U.uTrail.value.forEach(v => { if (v.y > -900) v.z += dz; }); }

// ---------------------------------------------------------------- kamera
const kamP = new V3(), kamQ = new Q4(), sabit = new V3(); let kamTip = 0, sinT = 0, sinK = 0; const bak = new THREE.Matrix4();
let kamO = null; const kamY = new V3(), kamH = new V3(), kamM = new THREE.Matrix4();
// jetin arkasındaki kameranın hedefi: burnu izler, ufku jetin yatışına göre yumuşatır; ters uçuşta jetle birlikte döner
function kamHedef(u, o) { if (u.kob && u.canli) return o.copy(u.kob.q); gec.copy(ON).applyQuaternion(u.m.quaternion); if (u.hv && u.canli) gec.lerp(u.hv, .35).normalize(); kamY.copy(YU).applyQuaternion(u.m.quaternion); const w = .56 * smooth(.05, .8, kamY.y) * smooth(1, .55, Math.abs(gec.y)); kamY.lerp(YU, w).normalize(); return o.setFromRotationMatrix(kamM.lookAt(gec2.set(0, 0, 0), gec, kamY)); }
// kameranın kendi ağırlığı: jet frenleyince yaklaşır, fırlayınca geride kalır, ani yükselince altta kalır
const kamHz = new V3(), kamEs = new V3(), kamG = new V3(); function kamAgirlik(u, dt) { if (dt < 1e-5) return kamG; const v = gec2.subVectors(u.p, kamEs).divideScalar(dt); kamEs.copy(u.p); if (v.lengthSq() > 9e5) { kamHz.copy(u.hv || u.yon(new V3())).multiplyScalar(u.v); return kamG.set(0, 0, 0); } kamHz.lerp(v, 1 - Math.exp(-dt * 2.6)); v.subVectors(kamHz, v).multiplyScalar(.085).clampLength(0, 8); return kamG.lerp(v, 1 - Math.exp(-dt * 9)); }
function kamera(dt) {
  const u = oyuncu, oto = mod_ === 'menu' || mod_ === 'izle'; let fov = 58 + (u.v - 223) * .085; const y = u.yon(new V3()), dik = kam.aspect < 1; if (kamT < 0) { kamP.copy(u.p).addScaledVector(y, -20); kamT = 0; sinT = 0; kamQ.setFromRotationMatrix(bak.lookAt(kamP, u.p, gec.set(0, 1, 0))); }
  let yakin = 34;
  if (O.uSin && ((O.uSin.t += dt) > 2.6 || !O.uSin.u.canli || !O.uSin.u.gorunur || O.sin || !u.canli)) { for (const q of fuzeler) if (q.h === O.uSin.u) q.m.scale.setScalar(1); O.uSin = null; if (!O.sin) document.body.classList.remove('sinema'); }
  if (oto && ((sinT -= dt) < 0)) { sinK = 5; sinT = 1e9; if (mod_ === 'izle') sinK = 0; kamT = 0; G.gec = false; }
  if (oto && sinK) { kamT += dt; const s = Math.sin(kamT * .25), y2 = new V3(y.x, 0, y.z).normalize(), sag = new V3(-y2.z, 0, y2.x); const [a, b, c, f] = [[0], [17 + s * 4, 3.5, 9, 50], [-13, -1.2 + s * 2, 21 - kamT, 55], [9 - Math.min(kamT, 14) * 1.2, 5.5, -17, 48], [-24, 7, 26, 46], [Math.sin(kamT * .16 + 2.3) * 21, 4.5 + Math.sin(kamT * .21) * 3, Math.cos(kamT * .16 + 2.3) * 21, 46]][sinK]; kamP.copy(u.p).addScaledVector(sag, a).addScaledVector(y2, -c); kamP.y += b; kamP.y = Math.max(kamP.y, 2.2, zemin(kamP.x, kamP.z) + 4); kam.position.copy(kamP); bak.lookAt(kamP, gec.copy(u.p).addScaledVector(y, sinK === 5 ? 0 : 9).add(gec2.set(0, sinK === 5 ? .3 : 1.4, 0)), gec2.set(Math.sin(u.rol) * -.18, 1, 0)); kam.quaternion.setFromRotationMatrix(bak); fov = f; yakin = 45; }
  else if (O.uSin) { // online: başka bir oyuncu füzeden savruluyor, herkes onun yanından ağır çekimde izler
    const r = O.uSin.u, t = O.uSin.t, sg = gec2.set(1, 0, 0).applyQuaternion(r.m.quaternion), ys = r.yon(new V3()); kamP.copy(r.p).addScaledVector(sg, 22).addScaledVector(ys, -16 + t * 7); kamP.y += 3; kamP.y = Math.max(kamP.y, 2.5, zemin(kamP.x, kamP.z) + 3); kam.position.copy(kamP); bak.lookAt(kamP, gec.copy(r.p).addScaledVector(ys, 4), YU); kam.quaternion.setFromRotationMatrix(bak); fov = 52; kam.fov = 52; yakin = 40; }
  else if (O.sin?.sn && u.canli) { // füze sahnesi: kamera yanda durur, füze kamerayla jetin arasından geçer
    const s = O.sin.sn; O.sinA += dt; const kk = dik ? 1.5 : 1; kamP.copy(u.p).addScaledVector(s.o, 21 * kk).addScaledVector(s.n, -(15 - Math.min(O.sinA, 5) * 1.6) * kk); kamP.y += 2.5; kamP.y = Math.max(kamP.y, 2.5, zemin(kamP.x, kamP.z) + 3); kam.position.copy(kamP); bak.lookAt(kamP, gec.copy(u.p).addScaledVector(s.o, 4).addScaledVector(s.n, 2), YU); kam.quaternion.setFromRotationMatrix(bak); kamQ.copy(nisQ && ucusKip === 'nisan' ? nisQ : u.kob ? u.kob.q : kamQ); fov = 52; kam.fov = 52; yakin = 40; }
  else if (!u.canli && !oto) { // kaza kamerası: enkazı izler, etrafında yavaşça döner
    if (!kamO) { kamO = u.p.clone(); O.kamT = 0; O.kamA = Math.atan2(kamP.x - kamO.x, kamP.z - kamO.z); O.kamY = 1.2 * (merkez(u.p.z) > u.p.x ? 1 : -1) * (Math.cos(u.yaw) >= 0 ? 1 : -1); } O.kamT += dt; kamH.copy(kamO); kamO.lerp(u.p, 1 - Math.exp(-dt * 9)); kamP.add(kamO).sub(kamH);
    const uz = (u.duser ? 34 : 50) * (dik ? 1.3 : 1), ka = O.kamA + O.kamY * (1 - Math.exp(-O.kamT * 1.8)) + O.kamT * .1; kamH.set(Math.sin(ka) * uz, u.duser ? 9 : 14, Math.cos(ka) * uz).add(kamO); kamP.lerp(kamH, 1 - Math.exp(-dt * 4)); kamP.y = Math.max(kamP.y, 3, yukseklik(kamP.x, kamP.z) + 5); kam.position.copy(kamP); bak.lookAt(kamP, kamO, YU); kamQ.slerp(gq.setFromRotationMatrix(bak), 1 - Math.exp(-dt * 9)); kam.quaternion.copy(kamQ); fov = 56; yakin = 60; }
  else if (kamTip === 2 && !oto) { kam.position.copy(gec.set(0, 1.55, -4.9).applyQuaternion(u.m.quaternion).add(u.p)); kam.quaternion.copy(u.m.quaternion); fov += 14; yakin = 3; }
  else { O.canK = (O.canK || 0) + ((u.kob?.mv && u.canli ? 1 : 0) - (O.canK || 0)) * (1 - Math.exp(-dt * 3.2)); const uz = ((kamTip === 1 ? 27 : 17.5) + 13 * O.canK) * (dik ? 1.45 : 1), yk = (kamTip === 1 ? 6 : 3.9), ns = !oto && ucusKip === 'nisan' && nisQ; kamO = null; if (ns) kamQ.slerp(nisQ, 1 - Math.exp(-dt * 16)); else kamQ.slerp(kamHedef(u, gq), 1 - Math.exp(-dt * 5.2)); kamP.set(giris.x * -1.5 * (oto || ns ? 0 : 1), yk, uz + (u.v - 223) * .022).applyQuaternion(kamQ).add(u.p); if (!oto) kamP.add(kamAgirlik(u, dt)); kamP.y = Math.max(kamP.y, 1.8, zemin(kamP.x, kamP.z) + 2.5); kam.position.copy(kamP); kam.quaternion.copy(kamQ); kam.rotateX(-.075); if (u.kob && u.canli) { const r = gec.copy(u.p).sub(kamP).applyQuaternion(gq.copy(kamQ).invert()); kam.rotateY(-Math.atan2(r.x, -r.z) * .5); kam.rotateX(clamp(Math.atan2(r.y + yk, -r.z), -.3, .3) * .5); } yakin = uz + 15; }
  if (sars > .01 || u.guc > 1) { const k = sars * .9 + (u.guc > 1 ? .03 : 0); kam.position.x += (Math.random() - .5) * k; kam.position.y += (Math.random() - .5) * k; kam.rotateZ((Math.random() - .5) * k * .03); }
  fov += dik ? 14 : 0; const kay = mod_ === 'menu' && innerWidth > 900 ? .24 : 0; if (kay) kam.setViewOffset(innerWidth, innerHeight, -innerWidth * kay, 0, innerWidth, innerHeight); else if (kam.view) kam.clearViewOffset(); kam.fov += (fov - kam.fov) * (oto ? 1 : Math.min(1, dt * 4)); kam.updateProjectionMatrix(); G.u.uYakin.value = yakin;
}

// ---------------------------------------------------------------- grafik kademesi
const ANAH = ['uEro', 'uPbr', 'uSea', 'uAtmo', 'uCloud', 'uFilm'];
function kademeSec(k, hemen) { hedefK = clamp(k, 0, 6); if (hemen) simK = hedefK; document.querySelectorAll('#cubuk i').forEach((e, i) => e.classList.toggle('on', i < hedefK)); $('cubuk').setAttribute('aria-valuenow', hedefK); }
let basT = 0; function kademeBaslik(k) { $('kNo').textContent = `${k}/6`; $('kAd').textContent = KADEME[k][0]; $('kAc').textContent = KADEME[k][1]; $('kart').classList.add('on'); basT = mod_ === 'izle' ? 99 : 3.6; }
function kademeUygula(dt) { const h = dt * 1.15; simK += clamp(hedefK - simK, -h * Math.max(1, Math.abs(hedefK - simK)), h * Math.max(1, Math.abs(hedefK - simK))); ANAH.forEach((a, i) => { U[a].value = smooth(0, 1, simK - i); }); isikGuncelle(gunes); if (basT > 0 && (basT -= dt) <= 0) $('kart').classList.remove('on'); sahne.environment = U.uAtmo.value > .5 ? env[1] : env[0]; sahne.environmentIntensity = U.uAtmo.value > .5 ? 1 : .9; }
let vitrin; let env = [], envRT = [];
function envKur() {
  const eski = [simK, ...ANAH.map(k => U[k].value)]; envRT.forEach(e => e.dispose()); envRT = []; env = []; const p = new THREE.PMREMGenerator(R), sc = new THREE.Scene(), g = gokKur(), m = g.material; m.uniforms = { ...U, uAtmo: { value: 0 }, uRefl: { value: 1 }, uSun: { value: new V3() } }; sc.add(g);
  const yer = new THREE.Mesh(new THREE.CircleGeometry(60, 32).rotateX(-Math.PI / 2).translate(0, -6, 0), new THREE.MeshBasicMaterial({ color: '#3f8fb8' })); sc.add(yer);
  for (const a of [0, 1]) { m.uniforms.uAtmo.value = a; U.uAtmo.value = a; isikGuncelle(gunes); m.uniforms.uSun.value.copy(U.uSun.value); if (a) yer.material.color.setRGB(...harita.alt_.map((v, i) => v * .45 + harita.derin[i])); const rt = p.fromScene(sc, 0, .1, 100); envRT.push(rt); env.push(rt.texture); }
  ANAH.forEach((k, i) => U[k].value = eski[i + 1]); isikGuncelle(gunes); p.dispose(); m.dispose(); g.geometry.dispose();
}
// ---------------------------------------------------------------- harita değiştirme
let kurulu = null, kuruluyor = null;
const yaz = async (a, k) => { $('yukS').textContent = a; $('yukC').style.transform = `scaleX(${k})`; await new Promise(q => setTimeout(q, 20)); };
async function haritaKur(id) {
  if (!HARITA[id]) id = 'fiyort'; if (kuruluyor) await kuruluyor; if (kurulu === id) return; $('yukle').hidden = false; $('yukAd').textContent = HARITA[id].ad;
  kuruluyor = (async () => { await yaz(HARITA[id].tur === 'sehir' ? 'Caddeler ve gökdelenler kuruluyor' : 'Aşınmış dağlar açılıyor', .15); haritaSec(id); await araziKur(R, window.FJ_ARAZI ? window.FJ_ARAZI[id] : new URL(`./arazi-${id}.bin`, import.meta.url)); await yaz('Işık ve gökyüzü', .55); gokUret(R); envKur(); await yaz(HARITA[id].tur === 'sehir' ? 'Binalar, parklar, köprüler' : 'Köyler, ağaçlar, köprüler', .7); cevre?.sil(); trafik?.sil(); cevre = cevreKur(sahne, dusuk); trafik = HARITA[id].trafik ? trafikKur(sahne, saydam, dusuk) : null; kurulu = id; if (G) { G.u.uOrt.value = G.mHava.uniforms.uOrt.value = (harita.bulut - 1) * .32; G.gec = false; } })();
  try { await kuruluyor; } finally { kuruluyor = null; } $('yukle').hidden = true;
}

// ---------------------------------------------------------------- online
let agT = 0; const skor = new Map(); const kendi = () => ({ ad: SEC.ad || 'Pilot', tip: SEC.ucak, boya: SEC.boya });
function dogus() { sifirla('online'); if (!skor.has(ag.id)) skor.set(ag.id, 0); kol.forEach(k => k.goster(false)); O.korT = t + 3; odaYaz(); skorYaz(); }
function agCik() { ag.kapat(); uzak.forEach(k => k.sil()); uzak.clear(); skor.clear(); $('skor').hidden = true; $('odaYaz').hidden = true; }
function uzakEkle(i, k) { i = String(i); uzakSil(i); const u = new Ucak('uzak', String(k.tip), String(k.boya)); Object.assign(u, { agId: i, ad: String(k.ad).slice(0, 14), hp: new V3(0, -500, 0), hy: 0, hpit: 0, hr: 0, gorunur: false, sonT: t }); u.goster(false); uzak.set(i, u); if (!skor.has(i)) skor.set(i, 0); skorYaz(); }
function uzakSil(i) { const u = uzak.get(i); if (!u) return; if (O.kilit === u) O.kilit = null; u.canli = false; u.sil(); uzak.delete(i); }
function skorIsle(olen, kim) { if (kim !== null && kim !== undefined && kim !== olen) { skor.set(String(kim), (skor.get(String(kim)) || 0) + 1); if (String(kim) === ag.id) { ses.odul(); duyur('DÜŞÜRDÜN', uzak.get(String(olen))?.ad || '', 1.8); } } skorYaz(); }
function skorYaz() { const e = $('skor'); e.hidden = mod_ !== 'online'; e.textContent = ''; for (const [i, n] of [...skor].sort((a, b) => b[1] - a[1])) { const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = i === ag.id ? `${SEC.ad || 'Pilot'} (sen)` : uzak.get(i)?.ad || '?'; b.textContent = n; d.append(a, b); e.append(d); } }
function odaYaz() { $('odaYaz').hidden = mod_ !== 'online'; $('odaKod').textContent = ag.kod; }
const sayi = d => Array.isArray(d) && d.length >= 9 && d.every(Number.isFinite);
function agOlay(d) {
  const i = String(d.i); if (d.y === 'yeni') { uzakEkle(i, d.k); duyur(uzak.get(i).ad, 'odaya katıldı', 1.8); return; } if (d.y === 'cik') { uzakSil(i); skor.delete(i); skorYaz(); return; } if (d.y === 'koptu') { menuAc(); agMesaj('Oda kapandı.'); return; }
  const u = uzak.get(i); if (!u) return;
  if (d.y === 's' && sayi(d.d)) { const [x, y, z, yaw, pit, rol, v, guc, canli] = d.d, zz = z + Math.round((oyuncu.p.z - z) / L) * L; u.hp.set(x, y, zz); u.hy = yaw; u.hpit = pit; u.hr = rol; u.v = clamp(v, 0, 700); u.guc = clamp(guc, 0, 1.3); if (!u.gorunur || u.p.distanceTo(u.hp) > 350 || (canli && !u.canli)) { u.p.copy(u.hp); u.yaw = yaw; u.pit = pit; u.rol = rol; u.m.rotation.set(pit, yaw, rol); } u.canli = !!canli; u.gorunur = true; u.sonT = t; u.ates = d.d[9] > .5; }
  else if (d.y === 'vur' && String(d.h) === ag.id && t > O.korT) vurul(clamp(+d.n || 0, 0, 10), i);
  else if (d.y === 'fuze') { const h = String(d.h) === ag.id ? oyuncu : uzak.get(String(d.h)); if (h && u.gorunur) fuzeAt(u, h); }
  else if (d.y === 'sin') { if (u.gorunur && u.canli && oyuncu.canli && !O.sin && !O.sinOldu && !O.bitti) { O.sinOldu = true; O.uSin = { u, t: 0 }; document.body.classList.add('sinema'); if (G) G.gec = false; for (const q of fuzeler) if (q.h === u) q.m.scale.setScalar(1.8); } }
  else if (d.y === 'fisek') { for (let n = 0; n < 8; n++) fisek.push({ p: u.p.clone(), v: u.yon(new V3()).multiplyScalar(u.v * .7).add(gec.set((n % 2 ? 1 : -1) * (14 + n * 5), -10, 0)), t: 0 }); for (const f of fuzeler) if (f.h === u && Math.random() < .85) f.h = fisek.at(-1); }
  else if (d.y === 'oldu') { if (u.canli && u.gorunur) dagit(u, u.p.y < Math.max(0, yukseklik(u.p.x, u.p.z)) + 12 ? zeminNormal(u.p) : null); u.canli = false; if (O.kilit === u) O.kilit = null; skorIsle(i, d.k); }
  else if (d.y === 'k') uzakEkle(i, d.k);
}
function uzakGuncelle(dt) { for (const u of uzak.values()) { if (!u.gorunur) continue; const f = 1 - Math.exp(-dt * 9); u.hp.addScaledVector(u.yon(gec), u.v * dt); u.p.addScaledVector(gec, u.v * dt).lerp(u.hp, f); u.m.quaternion.slerp(gq.setFromEuler(E.set(u.hpit, u.hy, u.hr)), f); u.yaw = u.m.rotation.y; u.pit = u.m.rotation.x; u.rol = u.m.rotation.z; if (u.ates && u.canli && Math.random() < dt * 18) mermi.push({ p: u.p.clone().addScaledVector(u.yon(gec2), 8), y: u.yon(new V3()).multiplyScalar(1.2), t: 0 }); if (t - u.sonT > 6) u.gorunur = false; }
  if (mod_ === 'online' && ag.acik && (agT -= dt) <= 0) { agT = .06; const o = oyuncu, n = x => Math.round(x * 1000) / 1000; ag.yolla({ y: 's', d: [n(o.p.x), n(o.p.y), n(o.p.z), n(mod(o.yaw, TAU)), n(o.pit), n(o.rol), n(o.kob && o.hv ? o.v * Math.max(0, o.yon(gec).dot(o.hv)) : o.v), n(o.guc), o.canli ? 1 : 0, giris.ates || tut('top') ? 1 : 0] }); } }
const agMesaj = m => { $('agMesaj').textContent = m || ''; };
async function odaKur() { ses.ac(); agMesaj('Oda kuruluyor…'); try { await ag.kur(kendi(), SEC.harita); agMesaj(''); basla('online'); $('menu').hidden = true; duyur(`ODA: ${ag.kod}`, 'Bu kodu arkadaşlarına gönder', 6); } catch (e) { agMesaj(e.message); } }
async function odayaGir() { ses.ac(); const k = $('kodGir').value; if (k.trim().length < 4) { agMesaj('4 harfli oda kodunu yaz.'); return; } agMesaj('Bağlanılıyor…'); try { const d = await ag.katil(k, kendi()); agMesaj(''); if (d.harita !== kurulu) { SEC.harita = HARITA[d.harita] ? d.harita : 'fiyort'; await haritaKur(SEC.harita); menuCiz(); } if (!ag.acik) return; $('menu').hidden = true; basla('online'); for (const [i, k2] of d.kisiler) uzakEkle(i, k2); duyur(harita.ad.toLocaleUpperCase('tr'), 'Odadaki herkes düşmanın', 3); } catch (e) { agMesaj(e.message); } }

// ---------------------------------------------------------------- menü seçimleri
function ucakSec(tip, boya) { if (tip === 'kaan' && SEC.ucak !== 'kaan') boya = 'milli'; SEC.ucak = tip; SEC.boya = boya; kayit('ucak', tip); kayit('boya', boya); const e = oyuncu, y = new Ucak('biz', tip, boya, 2048); y.p.copy(e.p); y.yaw = e.yaw; y.pit = e.pit; y.rol = e.rol; y.v = e.v; e.sil(); oyuncu = y; kolSec(); menuCiz(); }
// kol uçakları da aynı çağdan olsun
function kolSec() { const tip = pervaneli(oyuncu.tip) ? 'p51' : 'f18'; if (kol[0]?.tip === tip) return; kol = kol.map(k => { const n = new Ucak('biz', tip, 'turuncu'); n.p.copy(k.p); n.yaw = k.yaw; k.sil(); return n; }); }
// uçak listesi: jetler ve pervaneliler ayrı başlıkta
function hangar(ac) { $('hanP').hidden = !ac; if (!ac) return; $('hanL').textContent = ''; for (const [ad, p] of [['Jetler', false], ['Pervaneliler', true]]) { const h = document.createElement('h3'), s = document.createElement('div'), l = UCAKLAR.filter(u => pervaneli(u) === p); h.textContent = `${ad} (${l.length})`; s.className = 'sec'; for (const u of l) { const b = document.createElement('button'); b.textContent = UCAK[u].ad; b.title = UCAK[u].tur; b.setAttribute('aria-pressed', u === SEC.ucak); b.onclick = () => { ucakSec(u, SEC.boya); hangar(false); $('bHan').focus(); }; s.append(b); } $('hanL').append(h, s); } $('hanL').querySelector('[aria-pressed=true]').focus(); }
function menuCiz() { const u = UCAK[SEC.ucak]; $('uAd').textContent = u.ad; $('uTur').textContent = `${u.tur} · ${UCAKLAR.indexOf(SEC.ucak) + 1}/${UCAKLAR.length}`; for (const [i, v] of [['sHiz', (u.hiz - .5) / .95], ['sCev', (u.cev - .5) / .95], ['sCan', u.can / 175], ['sFuz', u.fuze / 8]]) $(i).style.transform = `scaleX(${clamp(v, .06, 1)})`;
  $('harSec').textContent = ''; for (const h of HARITALAR) { const b = document.createElement('button'); b.textContent = HARITA[h].ad; b.title = HARITA[h].alt; b.setAttribute('aria-pressed', h === SEC.harita); b.onclick = async () => { if (h === kurulu) return; SEC.harita = h; kayit('harita', h); await haritaKur(h); sifirla('menu'); menuCiz(); }; $('harSec').append(b); } $('harAlt').textContent = HARITA[SEC.harita].alt;
  $('boyaSec').textContent = ''; for (const k of BOYALAR) { const b = document.createElement('button'), y = BOYA[k]; b.title = y.ad; b.setAttribute('aria-label', `${y.ad} boyası`); b.setAttribute('aria-pressed', k === SEC.boya); b.style.background = `linear-gradient(135deg,${y.ana} 0 52%,${y.vurgu} 52%)`; b.onclick = () => ucakSec(SEC.ucak, k); $('boyaSec').append(b); } }
const ucakKay = y => ucakSec(UCAKLAR[mod(UCAKLAR.indexOf(SEC.ucak) + y, UCAKLAR.length)], SEC.boya);

// ---------------------------------------------------------------- ekran
const im = [], msl = []; function hud() {
  const u = oyuncu; $('kts').textContent = Math.round(u.v * 1.944); $('ft').textContent = Math.max(0, Math.round((u.p.y - 1.5) * 3.281)); if (mod_ === 'menu' || mod_ === 'izle') { im.concat(msl).forEach(e => e.hidden = true); $('nisan').hidden = $('hedefN').hidden = true; return; }
  $('puan').textContent = O.puan.toLocaleString('tr'); $('seri').textContent = O.seri > 1 ? `×${O.seri}` : ''; $('dalga').textContent = mod_ === 'gorev' ? `${O.dalga || 1}. DALGA · ${dusman.length} DÜŞMAN` : mod_ === 'online' ? `ONLINE · ${uzak.size + 1} PİLOT` : 'SERBEST UÇUŞ'; $('can').style.transform = `scaleX(${clamp(O.can / O.enCan, 0, 1)})`; $('can').classList.toggle('az', O.can < O.enCan * .35); $('fuzeS').textContent = $('dFuzeN').textContent = O.fuze; $('fisekS').textContent = $('dFisekN').textContent = O.fisekN;
  const w = innerWidth, h = innerHeight; gec.copy(u.p).addScaledVector(u.yon(gec2), 500).project(kam); const n = $('nisan'); n.hidden = !u.canli || gec.z > 1; n.style.transform = `translate(${(gec.x * .5 + .5) * w}px,${(-gec.y * .5 + .5) * h}px)`;
  const fn = $('hedefN'), fa = ucusKip === 'nisan' && nisQ && u.canli; fn.hidden = !fa; n.classList.toggle('art', !!fa); if (fa) { gec.copy(ON).applyQuaternion(nisQ).multiplyScalar(500).add(u.p).project(kam); let x = gec.x, y = gec.y; if (gec.z > 1) { x = -x; y = -y; } const k = Math.max(1, Math.abs(x) / .94, Math.abs(y) / .9); fn.style.transform = `translate(${(x / k * .5 + .5) * w}px,${(-y / k * .5 + .5) * h}px)`; }
  const hed = hedefler(); hed.forEach((d, i) => { let e = im[i]; if (!e) { e = im[i] = document.createElement('div'); e.className = 'im'; e.innerHTML = '<b></b><s></s>'; $('hud').append(e); } gec.copy(d.p).project(kam); const ark = gec.z > 1, dis = ark || Math.abs(gec.x) > .95 || Math.abs(gec.y) > .92; let x = gec.x, y = gec.y; if (ark) { x = -x; y = -y; } if (dis) { const k = Math.max(Math.abs(x) / .92, Math.abs(y) / .86, .001); x /= k; y /= k; } e.hidden = !u.canli; e.className = 'im' + (dis ? ' dis' : '') + (d === O.kilit ? (O.kilitT >= 1 ? ' kilit' : ' kilitle') : ''); e.style.transform = `translate(${(x * .5 + .5) * w}px,${(-y * .5 + .5) * h}px)`; e.firstChild.textContent = `${d.ad ? d.ad + ' · ' : ''}${Math.round(d.p.distanceTo(u.p))} m`; e.lastChild.style.width = d.agId ? 0 : clamp(d.can / (60 + O.dalga * 6), 0, 1) * 34 + 'px'; });
  for (let i = hed.length; i < im.length; i++) im[i].hidden = true;
  // füzeler: üstünde MSL ve mesafe. Kırmızı sana geliyor, sarı fişeğe kandı ya da başkasının, beyaz senin
  fuzeler.forEach((f, i) => { let e = msl[i]; if (!e) { e = msl[i] = document.createElement('div'); e.innerHTML = '<i></i><b>MSL</b><s></s>'; $('hud').append(e); } gec.copy(f.p).project(kam); const uz = f.p.distanceTo(u.p), ark = gec.z > 1, bana = !f.bizden && f.h === u, benim = f.bizden && !f.sus; let x = gec.x, y = gec.y; if (ark) { x = -x; y = -y; } const dis = ark || Math.abs(x) > .93 || Math.abs(y) > .88; if (dis) { const k = Math.max(Math.abs(x) / .86, Math.abs(y) / .74, .001); x /= k; y /= k; }
    e.hidden = f.bit || !u.canli || (dis && !bana); e.className = 'msl' + (bana ? ' bana' : benim ? ' benim' : '') + (dis ? ' dis' : '') + (bana && uz < 450 ? ' yakin' : ''); e.style.transform = `translate(${(x * .5 + .5) * w}px,${(-y * .5 + .5) * h}px)`; e.firstChild.style.transform = dis ? `rotate(${Math.atan2(x * w, y * h)}rad)` : ''; e.lastChild.textContent = uz < 1000 ? `${Math.round(uz / 10) * 10} m` : `${(uz / 1000).toFixed(1).replace('.', ',')} km`; });
  for (let i = fuzeler.length; i < msl.length; i++) msl[i].hidden = true;
}

// ---------------------------------------------------------------- döngü, otomatik hız ayarı
// Kare başına piksel sınırı: büyük ekranda zayıf kart kilitlenip 3D'yi düşürmesin.
const PIKSEL = (dusuk ? .7 : zayif ? 1 : kalite === 'yuksek' ? 3.7 : 2.4) * 1e6;
let olcek = 1, son = 0, ort = 16, ortN = 0; function boyut() { const p = Math.min(devicePixelRatio || 1, AYAR.px * (devicePixelRatio > 1.5 ? 1.25 : 1), Math.sqrt(PIKSEL / Math.max(1, innerWidth * innerHeight))) * olcek; R.setPixelRatio(p); R.setSize(innerWidth, innerHeight, false); G.boyut(innerWidth * p, innerHeight * p); kam.aspect = innerWidth / innerHeight; kam.updateProjectionMatrix(); }
const yerelT = [[1200, 40, 95, 115], [3900, -70, 120, 95], [5900, 60, 80, 105], [7700, -40, 130, 120], [9900, 80, 100, 100], [11600, -60, 90, 110], [200, -90, 140, 90]];
function cizim(dt) {
  kademeUygula(dt); kamera(dt); U.uTime.value = t % 3600; U.uCam.value.copy(kam.position); arazi.guncelle(kam.position); cevre.guncelle(kam.position); trafik?.guncelle(kam.position); const y = yerelT.map(([z, x, h, r]) => [z + Math.round((kam.position.z - z) / L) * L, x, h, r]).sort((a, b) => Math.abs(a[0] - kam.position.z) - Math.abs(b[0] - kam.position.z)); G.yerel.forEach((v, i) => v.set(merkez(y[i][0]) + y[i][1], y[i][2], y[i][0], y[i][3]));
  const gorun = oyuncu.duser || oyuncu.canli && !(kamTip === 2 && !O.sin && mod_ !== 'menu' && mod_ !== 'izle'); oyuncu.goster(gorun); kol.forEach(k => k.goster(mod_ !== 'online' && !(mod_ === 'menu' && sinK === 5))); dusman.forEach(d => d.goster(true)); dusen.forEach(d => d.goster(true)); uzak.forEach(k => k.goster(k.gorunur && k.canli)); cizgiler(); gunes.position.copy(oyuncu.p).addScaledVector(U.uSun.value, 60); gunes.target.position.copy(oyuncu.p); gunes.target.updateMatrixWorld();
  vitrin.intensity += ((mod_ === 'menu' ? 520 : 60) - vitrin.intensity) * .1; vitrin.position.copy(oyuncu.p).lerp(kam.position, .55); vitrin.position.y += 9;
  G.u.uPerde.value = clamp(.0167 / Math.max(dt, .004), .2, 1.6);
  G.ciz(sahne, saydam, kam, deniz, t, hasar); hud();
}
function dongu(s) {
  requestAnimationFrame(dongu); const ms = s - son; son = s; const dt = Math.min(.05, ms / 1000 || .016); if (document.hidden) return;
  if (!dur) { const n = dt > .025 ? 2 : 1; for (let i = 0; i < n; i++) adim(dt / n * yavaslik()); if (gosteri) { gosteri.t += Math.min(.6, ms / 1000 || 0); if (gosteri.t > (gosteri.k === 0 ? 3.6 : gosteri.k === 6 ? 14 : 5)) { gosteri.t = 0; gosteri.k++; if (gosteri.k > 6) { menuAc(); $('kart').classList.remove('on'); } else { kademeSec(gosteri.k); kademeBaslik(gosteri.k); ses.nota(440 + gosteri.k * 70, .3, .1); } } } }
  cizim(dur ? 0.0001 : dt); ses.motor(dur ? 0 : oyuncu.guc * (O.sin ? .35 : 1), clamp(oyuncu.v / 300, 0, 1.3), !dur && oyuncu.canli && mod_ !== 'menu', pervaneli(oyuncu.tip));
  if (ms < 1000) { ort += (Math.min(ms, 250) - ort) * .05; if (++ortN > (ort > 60 ? 25 : 90)) { ortN = 0; const e = olcek; if (ort > (kalite === 'yuksek' ? 45 : 24)) olcek = Math.max(.62, olcek * .86); else if (ort < 12 && olcek < 1) olcek = Math.min(1, olcek * 1.06); if (e !== olcek) boyut(); } }
  if (G.olc) { const o = G.olcumOku(); $('olcum').textContent = `${(1000 / ort).toFixed(0)} fps · ${G.w}×${G.h}\n` + Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${v.toFixed(2).padStart(6)} ms  ${k}`).join('\n') + `\n${Object.values(o).reduce((a, b) => a + b, 0).toFixed(2).padStart(6)} ms  TOPLAM`; }
}
function duraklat(a) { if (mod_ === 'menu' || mod_ === 'izle' || (O.bitti && mod_ !== 'online')) return; dur = a && mod_ !== 'online'; durM = a; $('durdur').hidden = !a; if (a) { fareBirak(); $('devam').focus(); } else fareKilit(); ses.uyari(0, 0); }

// Tuş atama: her eylemin iki yuvası var, fare düğmeleri Mouse0–4 adıyla tutulur
const EYLEM = [['gaz', 'Gaz ver', 'KeyW'], ['yavas', 'Yavaşla', 'KeyS'], ['yakici', 'Art yakıcı', 'ShiftLeft', 'ShiftRight'], ['sol', 'Sola yat', 'KeyA', 'ArrowLeft'], ['sag', 'Sağa yat', 'KeyD', 'ArrowRight'], ['yukari', 'Burun yukarı', 'ArrowUp'], ['asagi', 'Burun aşağı', 'ArrowDown'], ['dumSol', 'Dümen sol', 'KeyQ'], ['dumSag', 'Dümen sağ', 'KeyE'], ['top', 'Top', 'Mouse0', 'Space'], ['fuze', 'Füze', 'Mouse2', 'KeyF'], ['fisek', 'Isı fişeği', 'KeyX', 'Mouse1'], ['kobra', 'Kobra (dümenle: ters dön)', 'KeyV'], ['kamera', 'Kamera', 'KeyC'], ['bastan', 'Baştan başla', 'KeyR'], ['ses', 'Ses aç/kapat', 'KeyM'], ['gizle', 'Göstergeleri gizle', 'KeyH']];
const TUS = {}, eylemBul = c => EYLEM.find(([k]) => TUS[k].includes(c))?.[0], tut = k => TUS[k].some(c => c && giris.tus[c]) ? 1 : 0; let tusSec = null, duzen = null;
const tusVarsayilan = () => EYLEM.forEach(([k, , a, b]) => { TUS[k] = [a, b || '']; }); tusVarsayilan();
try { const v = JSON.parse(kayit('tuslar') || 'null'); if (v) for (const [k] of EYLEM) if (Array.isArray(v[k])) TUS[k] = [0, 1].map(i => typeof v[k][i] === 'string' ? v[k][i] : ''); else TUS[k] = TUS[k].map(c => Object.values(v).flat().includes(c) ? '' : c); } catch (e) { }
const TUSAD = { Space: 'Boşluk', ShiftLeft: 'Sol Shift', ShiftRight: 'Sağ Shift', AltLeft: 'Alt', AltRight: 'AltGr', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', NumpadEnter: 'Num Enter', Tab: 'Tab', CapsLock: 'Caps Lock', Mouse0: 'Sol tık', Mouse1: 'Orta tık', Mouse2: 'Sağ tık', Mouse3: 'Fare 4', Mouse4: 'Fare 5' };
const tusAdi = c => TUSAD[c] || duzen?.get(c)?.toLocaleUpperCase('tr') || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
function tusBas(c) { giris.tus[c] = true; const k = eylemBul(c); if (k === 'fuze') fuzeBas(); else if (k === 'fisek') fisekAt(); else if (k === 'kobra') kobraBas(); else if (k === 'kamera') kamTip = (kamTip + 1) % 3; else if (k === 'ses') { ses.sus(!ses.kapali); sesYaz(); } else if (k === 'bastan') { if (mod_ === 'gorev' || mod_ === 'serbest') basla(mod_); } else if (k === 'gizle') document.body.classList.toggle('sade'); }
function tusYaz() { for (const e of $('tusL').querySelectorAll('button')) { const { eylem: k, i } = e.dataset, c = TUS[k][i], s = tusSec && tusSec[0] === k && tusSec[1] === +i; e.textContent = s ? 'Tuşa bas…' : c ? tusAdi(c) : 'boş'; e.className = s ? 'bekle' : c ? '' : 'bos'; e.setAttribute('aria-label', `${EYLEM.find(q => q[0] === k)[1]}, ${+i + 1}. tuş: ${c ? tusAdi(c) : 'boş'}`); } }
function tusAta(c) {
  if (!tusSec) return; const [k, i] = tusSec, ad = q => EYLEM.find(e => e[0] === q)[1]; let m = '';
  if (c === 'Escape') m = 'Değişmedi.'; else if (c === 'Backspace' || c === 'Delete') { TUS[k][i] = ''; m = `${ad(k)} için bu tuş kaldırıldı.`; } else if (!c || /^(Control|Meta|F\d+$|ContextMenu|PrintScreen)/.test(c)) { $('tusM').textContent = 'Bu tuşu tarayıcı kullanıyor, başka bir tuşa bas.'; return; }
  else { const o = eylemBul(c); if (o) TUS[o] = TUS[o].map(q => q === c ? '' : q); TUS[k][i] = c; m = `${ad(k)}: ${tusAdi(c)}.` + (o && o !== k ? ` ${ad(o)} için bu tuş kaldırıldı${TUS[o].some(Boolean) ? '' : ', yeni bir tuş ver'}.` : ''); }
  tusSec = null; giris.tus = {}; kayit('tuslar', JSON.stringify(TUS)); tusYaz(); $('tusM').textContent = m;
}
let tusDon = null; function tusAc(e) { tusDon = e?.currentTarget; tusSec = null; $('tusM').textContent = 'Değiştirmek istediğin tuşa tıkla, sonra yenisine bas.'; $('tusP').hidden = false; tusYaz(); $('tusTamam').focus(); }
function tusKapat() { tusSec = null; giris.tus = {}; $('tusP').hidden = true; tusDon?.focus(); }
function tuslarKur() {
  for (const [k, ad] of EYLEM) { const d = document.createElement('div'), s = document.createElement('span'); s.textContent = ad; d.append(s); for (const i of [0, 1]) { const b = document.createElement('button'); b.dataset.eylem = k; b.dataset.i = i; b.addEventListener('click', () => { if (tusSec) return; tusSec = [k, i]; $('tusM').textContent = `${ad} için bir tuşa ya da fare düğmesine bas. Esc vazgeçer, Delete boşaltır.`; tusYaz(); }); d.append(b); } $('tusL').append(d); }
  // seçim beklerken fare düğmesi de atanabilir; ardından gelen tıklama yutulur
  let yut = false; addEventListener('mousedown', e => { yut = false; if (tusSec && fareTip === 'mouse') { e.preventDefault(); e.stopPropagation(); yut = true; tusAta('Mouse' + e.button); } }, true); addEventListener('click', e => { if (yut) { yut = false; e.preventDefault(); e.stopPropagation(); } }, true);
  for (const i of ['bTus', 'dTus']) { $(i).addEventListener('click', dokunmatik ? yerAc : tusAc); if (dokunmatik) $(i).textContent = 'Düğmeler'; } $('tusTamam').addEventListener('click', tusKapat); $('tusSifir').addEventListener('click', () => { tusSec = null; tusVarsayilan(); kayit('tuslar', JSON.stringify(TUS)); tusYaz(); $('tusM').textContent = 'Bütün tuşlar ilk haline döndü.'; });
  navigator.keyboard?.getLayoutMap?.().then(m => { duzen = m; tusYaz(); }).catch(() => { });
}
let fareTip = 'mouse'; addEventListener('pointerdown', e => { fareTip = e.pointerType; }, true);
// Telefon: tam ekran, ekranı açık tutma ve ekrandaki düğmelerin yeri
let uyanik = null; const uyanikTut = () => { if (dokunmatik && !document.hidden && oynuyor()) navigator.wakeLock?.request('screen').then(w => { uyanik?.release().catch(() => { }); uyanik = w; }).catch(() => { }); };
function telefonHazir() { if (!dokunmatik) return; const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen && navigator.userActivation?.isActive !== false) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); setTimeout(uyanikTut, 300); }
const yer = { acik: false, sec: null, v: { dik: {}, yat: {}, sol: false } }, DB = { dAtes: 96, dFuze: 72, dFisek: 72, dHiz: 72, dYavas: 72, dKobra: 72 }; try { const v = JSON.parse(kayit('dugme') || 'null'); if (v) Object.assign(yer.v, { dik: v.dik || {}, yat: v.yat || {}, sol: !!v.sol }); } catch (e) { }
const yerYon = () => yer.v[innerHeight > innerWidth ? 'dik' : 'yat'];
function yerUygula() { // konum ekranın oranı olarak tutulur, dik ve yatay ayrı
  document.body.classList.toggle('solak', yer.v.sol); const h = yerYon(); for (const i in DB) { const e = $(i), s = e.style, k = h[i]; if (!k) { s.cssText = ''; } else { const b = clamp(DB[i] * k[2], 44, 180), x = clamp(k[0] * innerWidth, b / 2 + 4, innerWidth - b / 2 - 4), y = clamp(k[1] * innerHeight, b / 2 + 4, innerHeight - b / 2 - 4); s.cssText = `left:${x - b / 2}px;top:${y - b / 2}px;right:auto;bottom:auto;width:${b}px;height:${b}px`; } e.classList.toggle('secili', yer.acik && yer.sec === i); }
  $('yerSol').textContent = yer.v.sol ? 'Kol: Sağda' : 'Kol: Solda'; $('yerK').disabled = $('yerB').disabled = !yer.sec;
}
const yerAl = i => { const h = yerYon(); if (!h[i]) { const r = $(i).getBoundingClientRect(); h[i] = [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, 1]; } return h[i]; }, yerYaz = () => { kayit('dugme', JSON.stringify(yer.v)); yerUygula(); };
function yerAc() { yer.acik = true; yer.sec = null; $('yerP').hidden = false; document.body.classList.add('yerlestir'); yerUygula(); }
function yerKapat() { yer.acik = false; $('yerP').hidden = true; document.body.classList.remove('yerlestir'); yerUygula(); }
function yerKur(kolBirak) {
  for (const i in DB) { const e = $(i); let s = null; e.addEventListener('pointerdown', q => { if (!yer.acik) return; const k = yerAl(i); yer.sec = i; s = { id: q.pointerId, x: k[0] * innerWidth - q.clientX, y: k[1] * innerHeight - q.clientY }; try { e.setPointerCapture(q.pointerId); } catch (x) { } yerUygula(); }); e.addEventListener('pointermove', q => { if (!s || q.pointerId !== s.id) return; const k = yerAl(i), b = DB[i] * k[2] / 2 + 4; k[0] = clamp(q.clientX + s.x, b, innerWidth - b) / innerWidth; k[1] = clamp(q.clientY + s.y, b, innerHeight - b) / innerHeight; yerUygula(); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { if (s) { s = null; yerYaz(); } }); }
  const boy = d => { if (yer.sec) { const k = yerAl(yer.sec); k[2] = clamp(k[2] + d, .65, 1.8); yerYaz(); } }; const tk = (i, f) => $(i).addEventListener('click', f); tk('yerK', () => boy(-.12)); tk('yerB', () => boy(.12)); tk('yerSol', () => { yer.v.sol = !yer.v.sol; const h = yerYon(); for (const i in h) h[i][0] = 1 - h[i][0]; const o = yer.v[innerHeight > innerWidth ? 'yat' : 'dik']; for (const i in o) o[i][0] = 1 - o[i][0]; yerYaz(); }); tk('yerSifir', () => { yer.v = { dik: {}, yat: {}, sol: false }; yer.sec = null; yerYaz(); }); tk('yerTamam', yerKapat);
  const birak = () => { giris.ates = giris.yan = giris.yavas = giris.kobra = false; giris.kobY = 0; if (kolBirak) kolBirak({ hepsi: true }); }; addEventListener('resize', () => { birak(); yerUygula(); }); yerUygula();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { birak(); giris.tus = {}; if (mod_ === 'gorev' || mod_ === 'serbest') duraklat(true); } else uyanikTut(); });
}
function girisKur() {
  const tuval = $('oyun'); tuslarKur(); addEventListener('keydown', e => {
    if (tusSec) { e.preventDefault(); if (!e.repeat) tusAta(e.code); return; } if (e.target.tagName === 'INPUT') { if (e.code === 'Enter') odayaGir(); return; }
    if (e.code === 'Escape') { if (!$('tusP').hidden) tusKapat(); else if (mod_ === 'izle') { menuAc(); $('kart').classList.remove('on'); } else duraklat(!durM); return; } if (!$('tusP').hidden || e.ctrlKey || e.metaKey) return;
    const bagli = eylemBul(e.code); if ((bagli || /^(Arrow|Space)/.test(e.code)) && mod_ !== 'menu' && !durM) e.preventDefault(); if (e.repeat) return; if (bagli) { tusBas(e.code); return; }
    const n = /^(Digit|Numpad)([0-6])$/.exec(e.code); if (n && mod_ !== 'izle') { kademeSec(+n[2]); kademeBaslik(+n[2]); } else if (e.code === 'KeyP') $('olcum').hidden = !G.olcumAc(!G.olc); });
  addEventListener('keyup', e => { giris.tus[e.code] = false; }); addEventListener('blur', () => { giris.tus = {}; giris.ates = false; if (mod_ === 'gorev' || mod_ === 'serbest') duraklat(true); });
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; giris.fare = true; if (ucusKip === 'nisan' && oynuyor() && !durM && oyuncu.canli) { const s = .0021 * (kilitli() ? 1 : 1.5), m = v => clamp(v || 0, -220, 220) * s; nisanCevir(m(e.movementX), m(e.movementY)); } giris.kx = e.clientX / innerWidth * 2 - 1; giris.ky = e.clientY / innerHeight * 2 - 1; const k = Math.min(innerWidth, innerHeight) * .5; giris.fx = clamp((e.clientX - innerWidth / 2) / k / 1.1, -1, 1); giris.fy = clamp((e.clientY - innerHeight * .5) / k, -1, 1); });
  document.addEventListener('pointerlockchange', () => { if (!kilitli() && oynuyor() && !durM && oyuncu.canli && !O.bitti) duraklat(true); }); tuval.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { if (oynuyor() && !durM && oyuncu.canli) fareKilit(); } }); tuval.addEventListener('mousedown', e => { if (fareTip !== 'mouse') return; if (e.button) e.preventDefault(); tusBas('Mouse' + e.button); }); addEventListener('mouseup', e => { giris.tus['Mouse' + e.button] = false; if (e.button > 2 && oynuyor()) e.preventDefault(); }); addEventListener('contextmenu', e => e.preventDefault());
  // dokunmatik: sol yarıda sanal çubuk
  const cb = $('cubukD'), tp = $('topuz'); let id = null, x0 = 0, y0 = 0; const al = $('solAlan'); al.addEventListener('pointerdown', e => { if (id !== null || yer.acik) return; id = e.pointerId; al.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; cb.style.left = x0 + 'px'; cb.style.top = y0 + 'px'; cb.classList.add('on'); giris.dok = { x: 0, y: 0 }; });
  al.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let x = (e.clientX - x0) / 62, y = (e.clientY - y0) / 62; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } giris.dok = { x, y }; tp.style.transform = `translate(${x * 42}px,${y * 42}px)`; }); const birak = e => { if (!e.hepsi && e.pointerId !== id) return; id = null; giris.dok = null; cb.classList.remove('on'); tp.style.transform = ''; }; al.addEventListener('pointerup', birak); al.addEventListener('pointercancel', birak);
  const bas = (i, a, b) => { const e = $(i); e.addEventListener('pointerdown', q => { q.preventDefault(); if (yer.acik) return; e.classList.add('bas'); a(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, () => { e.classList.remove('bas'); b && b(); }); }; bas('dAtes', () => giris.ates = true, () => giris.ates = false); { const sa = $('sagAlan'), nis = (el, yakala) => { let id = null, px = 0, py = 0; el.addEventListener('pointerdown', e => { if (id !== null || yer.acik) return; id = e.pointerId; px = e.clientX; py = e.clientY; if (yakala) try { el.setPointerCapture(id); } catch (x) { } }); el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (ucusKip === 'nisan' && oynuyor() && !durM && oyuncu.canli) { const s = .0046 * Math.max(.7, 700 / Math.max(innerWidth, innerHeight)); nisanCevir(clamp(e.clientX - px, -120, 120) * s, clamp(e.clientY - py, -120, 120) * s); } px = e.clientX; py = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { if (e.pointerId === id) id = null; }); }; nis(sa, true); nis($('dAtes'), true); } bas('dFuze', fuzeBas); bas('dFisek', fisekAt); bas('dKobra', kobraBas); { const e = $('dKobra'); let x0 = 0; e.addEventListener('pointerdown', q => { if (yer.acik) return; giris.kobra = true; giris.kobY = 0; x0 = q.clientX; try { e.setPointerCapture(q.pointerId); } catch (x) { } }); e.addEventListener('pointermove', q => { if (giris.kobra) giris.kobY = q.clientX - x0 > 24 ? 1 : x0 - q.clientX > 24 ? -1 : 0; }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { giris.kobra = false; giris.kobY = 0; }); } bas('dHiz', () => giris.yan = true, () => giris.yan = false); bas('dYavas', () => giris.yavas = true, () => giris.yavas = false); yerKur(birak);
  const tik = (i, f) => $(i).addEventListener('click', f); tik('bGorev', () => basla('gorev')); tik('bSerbest', () => basla('serbest')); tik('tekrar', () => basla(mod_)); tik('anaMenu', menuAc); tik('devam', () => duraklat(false)); tik('dMenu', menuAc); tik('dBasa', () => { if (mod_ === 'online') { $('durdur').hidden = true; durM = false; } else basla(mod_); }); tik('uOnce', () => ucakKay(-1)); tik('uSonra', () => ucakKay(1)); tik('bHan', () => hangar(true)); tik('hanK', () => { hangar(false); $('bHan').focus(); }); $('hanP').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); $('hanK').click(); } }); tik('bOnline', () => { $('ana').hidden = true; $('onl').hidden = false; $('adGir').value = SEC.ad; agMesaj(''); }); tik('bGeri', () => { ag.kapat(); $('ana').hidden = false; $('onl').hidden = true; }); tik('bKur', odaKur); tik('bKatil', odayaGir); $('adGir').addEventListener('input', e => { SEC.ad = e.target.value.trim().slice(0, 14); kayit('ad', SEC.ad); }); tik('odaKopya', () => navigator.clipboard?.writeText(ag.kod).then(() => duyur('KOPYALANDI', ag.kod, 1.4)).catch(() => {})); tik('bDur', () => mod_ === 'izle' ? (menuAc(), $('kart').classList.remove('on')) : duraklat(true)); tik('bKam', () => kamTip = (kamTip + 1) % 3); const sesYaz2 = () => { ses.sus(!ses.kapali); sesYaz(); }; tik('bSes', sesYaz2); const ucYaz = () => { $('bUcus').textContent = 'Uçuş: ' + { nisan: dokunmatik ? 'Nişan' : 'Fareyle nişan', gercek: 'Çubuk', kolay: 'Kolay' }[ucusKip]; }; ucYaz(); tik('bUcus', () => { ucusKip = { nisan: 'gercek', gercek: 'kolay', kolay: 'nisan' }[ucusKip]; nisQ = null; kayit('ucus', ucusKip === 'gercek' ? 'cubuk' : ucusKip); ucYaz(); });
  document.querySelectorAll('#cubuk i').forEach((e, i) => e.addEventListener('click', () => { if (mod_ === 'izle') return; const k = i + 1 === hedefK ? i : i + 1; kademeSec(k); kademeBaslik(k); }));
  document.querySelectorAll('[data-k]').forEach(b => { b.classList.toggle('sec', b.dataset.k === kalite); b.addEventListener('click', () => { kayit('kalite', b.dataset.k); location.reload(); }); }); addEventListener('resize', boyut);
}
function sesYaz() { $('bSes').textContent = ses.kapali ? 'Ses kapalı' : 'Ses açık'; }

function hataEkrani(m) { dur = true; $('menu').hidden = true; $('yukle').hidden = false; $('yukS').textContent = m; $('yukC').parentNode.hidden = true; if ($('yenile')) return; const b = document.createElement('button'); b.id = 'yenile'; b.className = 'ana'; b.textContent = 'Yeniden dene'; b.onclick = () => location.reload(); const d = document.createElement('div'); d.className = 'dug'; d.append(b); $('yukle').append(d); b.focus(); }
async function yukle() {
  const c = $('oyun'); c.addEventListener('webglcontextlost', e => { e.preventDefault(); kayit('kalite', 'dusuk'); if (ag.acik) ag.kapat(); hataEkrani('Ekran kartı yetişemedi ve görüntü kapandı. Görüntüyü Hızlı yaptım.'); }); R = new THREE.WebGLRenderer({ canvas: c, antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.info.autoReset = true; sahne = new THREE.Scene(); saydam = new THREE.Scene(); kam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .8, 24000); kam.rotation.order = 'YXZ';
  const d = dokular(R, dusuk); gunes = new THREE.DirectionalLight('#fff', 3); gunes.castShadow = true; gunes.shadow.mapSize.set(AYAR.golge, AYAR.golge); Object.assign(gunes.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 10, far: 120 }); gunes.shadow.bias = -.0006; gunes.shadow.normalBias = .03; sahne.add(gunes, gunes.target); vitrin = new THREE.PointLight('#ffe9d2', 0, 60, 1.6); sahne.add(vitrin);
  arazi = new Arazi(AYAR.N); deniz = new Deniz(R, dusuk); sahne.add(gokKur(), arazi.group, deniz.mesh); await haritaKur(SEC.harita); $('yukle').hidden = false; await yaz('Uçak boyanıyor', .85); try { await Promise.race([document.fonts.load('700 40px "Barlow Condensed"'), new Promise(q => setTimeout(q, 1500))]); } catch (e) {}
  oyuncu = new Ucak('biz', SEC.ucak, SEC.boya, 2048); kol = [0, 1].map(() => new Ucak('biz', pervaneli(SEC.ucak) ? 'p51' : 'f18', 'turuncu')); const on = new Ucak('dusman', 'su27', 'dusman'); fuzeG = fuzeGeo(); fuzeM = uyarla(new THREE.MeshStandardMaterial({ color: '#dcd8d0', roughness: .4 })); duman = new Parcacik(dusuk ? 1100 : 2600); cizgi = new Cizgi(400); enkaz = new Enkaz(sahne, duman, patlat, dusuk || zayif); saydam.add(duman.mesh, cizgi.mesh); G = new Goruntu(R, d, AYAR); G.u.uAdim.value.set(...AYAR.adim); G.mHava.uniforms.uAdim.value.set(...AYAR.adim); G.mHava.uniforms.uOrt.value = (harita.bulut - 1) * .32; menuCiz();
  boyut(); girisKur(); sesYaz(); await yaz('Işık hesaplanıyor', .92); O.enIyi = +kayit('enIyi') || 0; menuAc(); sinK = 5; sinT = 9; on.p.set(merkez(2150), 60, 2150); on.goster(true); kademeSec(6, true); cizim(.016); on.sil(); $('yukle').hidden = true; if (new URLSearchParams(location.search).has('gosteri')) izle();
  window.FJ = { U, G, O, get oyuncu() { return oyuncu; }, get kam() { return kam; }, get dusman() { return dusman; }, get fuzeler() { return fuzeler; }, get mod() { return mod_; }, get ort() { return ort; }, adim, cizim, haritaKur, ucakSec, ag, uzak, skor, SEC, get enkaz() { return enkaz; }, fuzeAt, yavaslik, get dusen() { return dusen; }, dusur, bitir, kobraBas, odaKur, odayaGir, kademeSec, basla, izle, menuAc, fuzeBas, fisekAt, giris, nisanCevir, get nisQ() { return nisQ; }, get ucusKip() { return ucusKip; }, TUS, R, kamSec(k, s) { sinK = k; sinT = 1e9; kamT = 0; if (s !== undefined) kamTip = s; }, ileri(s, dt = 1 / 60) { for (let i = 0; i < s / dt; i++) { adim(dt); kamera(dt); } } }; requestAnimationFrame(dongu);
}
yukle().catch(e => { console.error(e); hataEkrani(/WebGL/i.test(e.message) ? '3D görüntü açılamadı. Diğer sekmeleri kapatıp yeniden dene; olmazsa tarayıcını yeniden başlat.' : 'Oyun açılamadı: ' + e.message); });
