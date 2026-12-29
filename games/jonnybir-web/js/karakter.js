// İskelet çözücü + kodla üretilen hareketler. Model +z yönüne bakar; sol taraf +x.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const AD = ['kalca', 'bel', 'gogus', 'boyun', 'kafa', 'omuz_L', 'kol_L', 'onkol_L', 'el_L', 'omuz_R', 'kol_R', 'onkol_R', 'el_R',
  'uyluk_L', 'baldir_L', 'ayak_L', 'uyluk_R', 'baldir_R', 'ayak_R'];
const UST = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 0, 16, 17];
const I = Object.fromEntries(AD.map((a, i) => [a, i]));
const D = Math.PI / 180, v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
const _e = new THREE.Euler(), _q = q(), _a = v(), _b = v(), _c = v(), BIR = q(), _r1 = q();
const PEKSEN = new THREE.Vector3(0, Math.sin(.4), Math.cos(.4)), TABAN = [[0, -.085, -.05], [.01, -.085, .13], [0, -.06, .17]].map(a => new THREE.Vector3(...a));

export class Iskelet {
  constructor(gltf) {
    this.obj = clone(gltf.scene);
    this.obj.updateMatrixWorld(true);
    this.kemik = AD.map(a => this.obj.getObjectByName(a));
    this.W = this.kemik.map(k => k.getWorldQuaternion(q()));
    this.P = this.kemik.map(k => k.getWorldPosition(v()));
    const ust = this.kemik[0].parent;
    this.Wu = UST.map((u, i) => (u < 0 ? ust.getWorldQuaternion(q()) : this.W[u].clone()).invert());
    this.olcek = 1 / ust.getWorldScale(v()).x;
    this.kok0 = this.kemik[0].position.clone();
    this.Q = AD.map(() => q());
    this.R = AD.map(() => q());
    this.pos = AD.map(() => v());
    this.kay = v();
    this.ik = {}; this.h = {};   // h: hareketin hafızası (nefes, dönüş, bakış)
    // parmaklar: sabit açılı durur, yalnız açı değişince hesaplanır
    this.prm = {};
    for (const y of ['L', 'R']) for (let i = 1; i < 6; i++) for (const b of 'ab') {
      const ad = 'p' + i + b + '_' + y, k = this.obj.getObjectByName(ad); if (!k) continue;
      this.prm[ad] = { k, W: k.getWorldQuaternion(q()), Wu: k.parent.getWorldQuaternion(q()).invert() };
    }
    this.obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  }
  don(ad, x = 0, y = 0, z = 0, k = 1) {
    _q.setFromEuler(_e.set(x * D, y * D, z * D));
    const h = this.Q[I[ad]];
    k >= 1 ? h.copy(_q) : h.slerp(_q, k);
  }
  coz() {
    const { P, Q, R, pos, W, Wu } = this;
    for (let i = 0; i < AD.length; i++) {
      const u = UST[i], ur = u < 0 ? BIR : R[u];
      if (u < 0) pos[i].copy(P[i]).add(this.kay);
      else pos[i].copy(P[i]).sub(P[u]).applyQuaternion(ur).add(pos[u]);
      const s = AD[i].slice(-2), h = this.ik[s];
      if (h && AD[i].startsWith('kol')) this.dirsek(i, h);
      else if (h && AD[i].startsWith('onkol')) R[i].setFromUnitVectors(_a.copy(P[i + 1]).sub(P[i]).normalize(), _b.copy(h.hedef).sub(pos[i]).normalize());
      else if (h && h.el && AD[i].startsWith('el')) R[i].copy(h.el);
      else R[i].multiplyQuaternions(ur, Q[i]);
      this.kemik[i].quaternion.copy(Wu[i]).multiply(_q.copy(ur).invert()).multiply(R[i]).multiply(W[i]);
    }
    this.kemik[0].position.copy(this.kay).applyQuaternion(Wu[0]).multiplyScalar(this.olcek).add(this.kok0);
  }
  dirsek(i, h) {
    const S = this.pos[i], l1 = this.P[i + 1].distanceTo(this.P[i]), l2 = this.P[i + 2].distanceTo(this.P[i + 1]);
    const y = _a.copy(h.hedef).sub(S), d = Math.min(y.length(), (l1 + l2) * .995);
    y.normalize();
    h.hedef.copy(S).addScaledVector(y, d);
    const c = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const k = _b.copy(h.kutup).addScaledVector(y, -h.kutup.dot(y)).normalize();
    const e = _c.copy(y).multiplyScalar(c).addScaledVector(k, Math.sqrt(1 - c * c));
    this.R[i].setFromUnitVectors(_a.copy(this.P[i + 1]).sub(this.P[i]).normalize(), e);
  }
  // a: kök boğum, b: orta boğum, bas: başparmak, isaret: işaret parmağı ayrı (tetik)
  parmak(yon, a, b, bas = 15, isaret = null, fark = 5) {
    const im = [a, b, bas, isaret, fark].map(x => Math.round(x)).join(); if (this.h['p' + yon] === im) return; this.h['p' + yon] = im;
    const s = yon === 'L' ? -1 : 1;
    for (let i = 1; i < 6; i++) for (const c of 'ab') {
      const p = this.prm['p' + i + c + '_' + yon]; if (!p) continue;
      if (i === 5) _q.setFromEuler(_e.set((c === 'a' ? .25 : .1) * bas * D, s * bas * (c === 'a' ? .9 : .7) * D, s * bas * .35 * D));
      else { const d = i === 1 && isaret !== null ? isaret : (c === 'a' ? a : b) + (i - 1) * fark; _q.setFromAxisAngle(PEKSEN, s * d * D); }
      p.k.quaternion.copy(p.Wu).multiply(_q).multiply(p.W);
    }
  }
  // iki ayağın en alçak noktasını yere oturtur: ayak kaymaz, havada kalmaz
  zemin() {
    let en = 9; const { P, Q } = this;
    for (const y of ['L', 'R']) {
      const u = I['uyluk_' + y], b = u + 1, a = u + 2; _r1.copy(Q[0]); _a.copy(P[u]).sub(P[0]).applyQuaternion(_r1).add(P[0]);
      _r1.multiply(Q[u]); _a.add(_b.copy(P[b]).sub(P[u]).applyQuaternion(_r1)); _r1.multiply(Q[b]); _a.add(_b.copy(P[a]).sub(P[b]).applyQuaternion(_r1)); _r1.multiply(Q[a]);
      for (const n of TABAN) en = Math.min(en, _a.y + _b.copy(n).applyQuaternion(_r1).y);
    }
    return -en;
  }
  yer(ad, dy = 0, hedef = v()) { return hedef.copy(this.pos[I[ad]]).add(_a.set(0, dy, 0).applyQuaternion(this.R[I[ad]])); }
}

// ---- insan yürüyüşü: adımın %0..100'ü boyunca eklem açıları (topuk basışından topuk basışına)
const YURU = { k: [30, 25, 15, 4, -6, -11, -4, 13, 27, 33, 30], d: [5, 16, 17, 10, 5, 11, 36, 60, 50, 18, 5], a: [0, -5, 3, 7, 10, 3, -17, -8, 0, 2, 0] };
const KOS = { k: [34, 32, 21, 6, -8, -10, 6, 32, 48, 46, 34], d: [16, 36, 38, 26, 16, 44, 84, 104, 80, 34, 16], a: [4, 18, 22, 6, -20, -14, -2, 3, 5, 5, 4] };
const oku = (T, p) => { p = (p - Math.floor(p)) * 10; const i = Math.floor(p), k = p - i, g = n => T[(n + 10) % 10], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b + .5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); };
const kar = (a, b, k) => a + (b - a) * k, sik = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), yum = (a, b, x) => { x = sik((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const adimBoyu = v => .72 + .45 * v;   // iki adımın boyu (m); hız arttıkça uzar
// bir bacak: g yürüyüş genliği, ks koşma payı, bk {diz, dis, cek}: aksama
function bacak(r, y, p, g, ks, yan, dis, bk = null) {
  const T = a => kar(oku(YURU[a], p), oku(KOS[a], p), ks), s = y === 'L' ? 1 : -1, kd = bk ? bk.diz : 1;
  r.don('uyluk_' + y, -(T('k') * g * (bk ? bk.cek : 1) + 3), s * dis, yan); r.don('baldir_' + y, 5 + T('d') * g * kd); r.don('ayak_' + y, -T('a') * g * (bk ? .4 : 1) - 2, 0, -yan * .6);
}
// yumuşak, tekrarı belli olmayan salınım (-1..1)
const dal = (t, s) => Math.sin(t + s) * .5 + Math.sin(t * 1.73 + s * 2.1) * .3 + Math.sin(t * .61 + s * 3.7) * .2;

// ---- zombi hareketleri: f = adım fazı, saldiri = 0..1, tip = koşma/sürünme; tohum her birini farklı yapar
export function zombiPoz(r, t, f, o) {
  const th = o.tohum, n = dal(t * 1.3, th), n2 = dal(t * .9, th * 1.7), sal = o.saldiri, vur = o.sarsil, s = Math.sin(f), c = Math.cos(f);
  const seg = Math.max(0, Math.sin(t * .7 + th * 5) - .93) * 14 * Math.sin(t * 34);   // ara sıra gelen seğirme
  r.parmak('L', 30 + n * 14 - sal * 14, 44 + n * 14, 18, null, 4); r.parmak('R', 34 - n * 14 - sal * 14, 48 - n * 14, 18, null, 4);
  if (o.tip === 'surunen') {
    r.kay.set(s * .03, -.74, -.1 + Math.abs(s) * .03);
    r.don('kalca', 82, s * 4, s * 12); r.don('bel', -10, s * 5, s * -10); r.don('gogus', -16 - Math.abs(c) * 4, s * 7, s * -10); r.don('boyun', -26, n * 6); r.don('kafa', -30 - sal * 14 + seg, n * 14, n2 * 12);
    r.don('kol_L', -128 + s * 38 - sal * 20, 0, -6 - Math.max(0, c) * 14); r.don('onkol_L', -32 - s * 30); r.don('kol_R', -128 - s * 38 - sal * 20, 0, 6 + Math.max(0, -c) * 14); r.don('onkol_R', -32 + s * 30);
    r.don('el_L', 20 - s * 24); r.don('el_R', 20 + s * 24);
    r.don('uyluk_L', 6 + s * 9, 0, 5); r.don('uyluk_R', 6 - s * 9, 0, -5); r.coz(); return;
  }
  const kos = o.tip === 'kosucu', sis = o.tip === 'sisman', v = o.hareket * (o.T ? o.T.hiz : 1), g = Math.min(1, v / .55) * sik(adimBoyu(v) / 1.45, .6, 1.15), ks = kos ? yum(1.6, 3.2, v) : 0;
  const pL = (f - Math.PI / 2) / (Math.PI * 2), top = kos ? .25 : 1, aks = Math.sin(th * 7) > 0 ? 'L' : 'R', a1 = aks === 'L' ? 1 : -1, egri = Math.sin(th * 3.3);
  const ol = o.ol || 0, dk = ol ? Math.sin(Math.PI * sik(ol / .8)) : 0, dy = ol ? yum(.35, .9, ol) : 0;   // ölüm: önce dizler çözülür, sonra gövde serilir
  const bk = { diz: 1 - .55 * top, dis: 1, cek: 1 - .4 * top }, sag = { diz: 1, cek: 1 };
  r.kay.set(s * .03 * g + n2 * .02 * (1 - g), 0, 0);
  const px = kos ? 6 + ks * 8 : sis ? -5 : 5, pz = -c * 4 * g + a1 * top * 3;
  r.don('kalca', px, s * 7 * g, pz);
  bacak(r, 'L', pL, g, ks, (sis ? 1 : -3) - pz, aks === 'L' ? 6 + 16 * top : 5, aks === 'L' ? bk : sag); bacak(r, 'R', pL + .5, g, ks, (sis ? -1 : 3) - pz, aks === 'R' ? 6 + 16 * top : 5, aks === 'R' ? bk : sag);
  if (ol) for (const y of ['L', 'R']) { const b = y === aks ? 1 : .6; r.don('uyluk_' + y, -52 * dk * b - 9 * dy * b, 0, (y === 'L' ? 5 : -5) * dy, .35 + .65 * dk); r.don('baldir_' + y, 88 * dk * b + 16 * dy * b, 0, 0, .35 + .65 * dk); }
  const gx = (kos ? 6 + ks * 6 : sis ? 2 : 11) + n * 3 - vur * 26 + sal * 15 + dk * 20 * (1 - dy), gy = -s * 11 * g + n2 * 5 * (1 - g) + vur * 22 * egri + sal * 16 * a1;
  r.don('bel', gx * .45, gy * .4, -pz * .7 + egri * 5 * top); r.don('gogus', gx * .75, gy * .6, -pz * .3 + egri * 5 * top + n2 * 2);
  r.don('boyun', kos ? -4 : 4 + n * 5, n * 9, egri * 9 * top); r.don('kafa', -px * .5 - gx * .5 - 6 - sal * 16 + vur * 18 + seg + dk * 22, -gy * .5 + n * 15 + seg * .6, (egri * 13 + n2 * 9) * top);
  const oz = Math.abs(Math.sin(th * 11)), sar = dk + vur * .7;   // kol tarzı: uzanan, tek kolu sarkan, iki kolu sarkan
  if (kos) {
    r.don('kol_L', 12 + s * 44 * g - sal * 110 - (1 - g) * 12, 0, -10); r.don('onkol_L', -30 - 48 * g + sal * 40 - s * 14); r.don('kol_R', 12 - s * 44 * g - sal * 125 - (1 - g) * 12, 0, 10); r.don('onkol_R', -30 - 48 * g + sal * 40 + s * 14);
  } else {
    const uz = y => (oz > .66 ? 1 : oz > .33 ? (y === aks ? .15 : 1) : .25) * (o.uyar === false ? .35 : 1);
    const L = uz('L'), Rk = uz('R');
    r.don('kol_L', -8 - L * 46 + s * 12 * g * (1 - L) - n * 9 * L - sal * (a1 > 0 ? 58 : 34) + sar * 30, 8, -11 + (1 - L) * 2 + sar * 22); r.don('onkol_L', -12 - L * 24 + n * 12 * L + sal * 14 - sar * 16);
    r.don('kol_R', -8 - Rk * 42 - s * 12 * g * (1 - Rk) + n * 10 * Rk - sal * (a1 < 0 ? 62 : 36) + sar * 24, -8, 11 - (1 - Rk) * 2 - sar * 26); r.don('onkol_R', -14 - Rk * 28 - n * 12 * Rk + sal * 20 - sar * 12);
  }
  r.don('omuz_L', 0, 0, n * 3 + egri * 5 * top); r.don('omuz_R', 0, 0, n * 3 + egri * 5 * top);
  r.don('el_L', 16 + n * 16, 0, 0); r.don('el_R', 20 - n * 16, 0, 0);
  r.kay.y = r.zemin() + ks * .05 * Math.max(0, Math.cos(4 * Math.PI * (pL - .45))) ** 2; r.coz();
}

// ---- Jonnybir: yürüyüş altta, silah tutuşu üstte
const TUT = { // tetik eli ve ön el (silahın kendi uzayında, +z namlu)
  tabanca: { d: [-.02, -.05, -.045], o: [.012, -.062, -.03], yer: [-.05, 1.43, .47] }, pompali: { d: [0, -.03, -.24], o: [0, -.03, .24], yer: [-.1, 1.38, .42] },
  tufek: { d: [0, -.07, -.115], o: [0, -.02, .17], yer: [-.1, 1.37, .36] }, keskin: { d: [0, -.055, -.23], o: [0, -.045, .2], yer: [-.1, 1.385, .44] },
};
const _w = q(), _p = v();
// el, parmaklar namluya bakacak ve avuç silaha dönük olacak şekilde
function elYon(r, ad, w, x, y, tur = 0) { const i = I[ad], d = v().copy(r.P[i]).sub(r.P[i - 1]).normalize(), k = v().set(x * (ad === 'el_L' ? 1 : -1), y, 1).normalize(); return q().copy(w).multiply(q().setFromAxisAngle(k, tur * D)).multiply(q().setFromUnitVectors(d, k)); }
export function jonnyPoz(r, t, f, o) {
  const h = r.h, dt = sik(t - (h.t ?? t), 0, .05); h.t = t; const yk = (a, x, hz) => (h[a] = (h[a] ?? x) + (x - (h[a] ?? x)) * (1 - Math.exp(-hz * dt)));
  const v = o.hiz * 3.4, ks = yum(3, 4.4, v), g = Math.min(1, v / .7) * sik(adimBoyu(v) / 1.6, .62, 1.05), dur = 1 - Math.min(1, v / .5), y = o.yon;
  const p = (f * y - Math.PI / 2) / (Math.PI * 2), s = Math.sin(f * y), c = Math.cos(f * y);
  // gecikmeli beden: hızlanırken öne, dönerken içe yatar
  let dn = o.don - (h.don ?? o.don); dn = Math.atan2(Math.sin(dn), Math.cos(dn)); h.don = o.don; const yat = yk('yat', dt ? sik(dn / dt, -5, 5) * Math.min(1, v / 2) : 0, 6), ivme = yk('iv', dt ? sik((v - (h.v ?? v)) / dt, -14, 14) * y : 0, 7); h.v = v;
  // nefes: yoruldukça hızlanır ve derinleşir
  const yor = yk('yor', 1 - (o.nefes ?? 100) / 100, .8); h.nf = (h.nf || 0) + dt * (1.5 + yor * 4.2); const nf = Math.sin(h.nf), nd = 1 + yor * 2.6;
  // ayakta ağırlık bir bacaktan öbürüne geçer
  const silah = TUT[o.silah], a = silah ? o.nisan : 0, ag0 = yk('agr', Math.sin(t * .55) + Math.sin(t * .23 + 1) * .6 > 0 ? 1 : -1, 1.6), w = ag0 * dur * (1 - a * .75);
  const bx = yk('bx', dal(t * .5, 2) * 12 + dal(t * .21, 5) * 16, 3) * (1 - a) * (.35 + .65 * dur), by = yk('by', dal(t * .4, 9) * 6, 3) * (1 - a);   // etrafa bakınma
  r.kay.set(w * .034 + s * .018 * g, 0, 0); const kx = w * .034 / .88 / D, pz = w * 3.2 - c * 4 * g * (1 - ks * .4), kp = 2 * g + ks * 6 + ivme * .35, ky = s * 6 * g - a * 16;
  r.don('kalca', kp, ky, pz);
  const ic = 4.5 - a * 2.5;
  bacak(r, 'L', p, g, ks, -ic * (1 + g * .35) - pz - kx * dur, 7 + a * 10 - ky * dur); bacak(r, 'R', p + .5, g, ks, ic * (1 + g * .35) - pz - kx * dur, 7 - a * 4 + ky * dur);
  if (dur > .01) { // boştaki bacağın dizi hafif kırık; nişanda sol ayak önde, dizler yumuşak
    const L = Math.max(0, -w), S = Math.max(0, w), k = dur;
    r.don('uyluk_L', -3 - L * 13 - a * 17 * k, 7 + L * 5 + a * 14, -ic - pz - kx, k); r.don('baldir_L', 5 + L * 24 + a * 20 * k, 0, 0, k); r.don('ayak_L', -2 - L * 9 - a * 5 - kp, 0, (ic + kx) * .8, k);
    r.don('uyluk_R', -3 - S * 13 + a * 9 * k, -7 - S * 5 + a * 12, ic - pz - kx, k); r.don('baldir_R', 5 + S * 24 + a * 12 * k, 0, 0, k); r.don('ayak_R', -2 - S * 9 - a * 18 - kp, 0, (-ic + kx) * .8, k);
  }
  const gx = 3 + ks * 7 + ivme * .5 + a * 5 + nf * .7 * nd + yor * 4 + o.egim * a * 20 + (o.doldur || 0) * 4, gy = -s * 11 * g * (1 - a) - a * 22 + o.vurus * 46;
  r.don('bel', gx * .4, gy * .4, -pz * .75 - yat * 2.4 * .5); r.don('gogus', gx * .6, gy * .6, -pz * .35 - yat * 2.4 * .5);
  const bak = -(ky + gy); // baş hedefe sabit kalır
  r.don('boyun', 5 - kp * .3 - gx * .3 + a * 7, bak * .4 + bx * .35, a * -4); r.don('kafa', -5 - kp * .55 - gx * .55 + by + o.egim * 14 * a + a * 4 + (o.doldur || 0) * 20, bak * .55 + bx * .65, yat * 1.2 - a * 6 + bx * .08);
  r.don('omuz_L', 0, 0, nf * 1.3 * nd - 2); r.don('omuz_R', 0, 0, -nf * 1.3 * nd + 2);
  // göz kırpma
  if (t > (h.kt ?? 0)) { h.kb = t; h.kt = t + 1.6 + Math.random() * 3.6; if (Math.random() < .18) h.kt = t + .32; }
  const kb = t - (h.kb ?? -9); r.goz?.(o.olu ? 1 : kb < .07 ? kb / .07 : kb < .1 ? 1 : Math.max(0, 1 - (kb - .1) / .12));
  r.ik = {};
  if (silah) {
    const ag = 1 - a, ps = o.silah === 'tabanca', sl = 1 - a * .7;
    _p.set(silah.yer[0] - ag * .03 + (s * .014 * g + w * .02) * sl, silah.yer[1] - ag * (ps ? .3 : .17) + (Math.abs(c) * -.02 * g + nf * .0025 * nd) * sl, silah.yer[2] - ag * (ps ? .13 : .1) - o.tepme * .07 + kp * .006);
    _p.y += -o.egim * a * .3; _p.z -= Math.abs(o.egim) * a * .05;
    _w.setFromEuler(_e.set((o.egim * a) + ag * (.62 + s * c * .05 * g) - o.tepme * .13 + o.doldur * .5, ag * (.5 + s * .06 * g), o.doldur * .5 - yat * .015));
    const al = (u, geri) => new THREE.Vector3(...u).applyQuaternion(_w).add(_p).add(geri), dl = o.doldur;
    r.kay.y = r.zemin() + ks * .06 * Math.max(0, Math.cos(4 * Math.PI * (p - .45))) ** 2; _p.y += r.kay.y; 
    o.model.position.copy(_p); o.model.quaternion.copy(_w);
    r.ik._R = { hedef: al(silah.d, new THREE.Vector3(...EL.d).applyQuaternion(_w)), kutup: new THREE.Vector3(-.55, -1, -.25), el: elYon(r, 'el_R', _w, ...EL.dy) };
    const sol = ps ? EL.p : EL.o;
    r.ik._L = { hedef: al(silah.o, new THREE.Vector3(sol[0], sol[1] - dl * .2, sol[2] - dl * .16).applyQuaternion(_w)), kutup: new THREE.Vector3(.5, -1, .1), el: elYon(r, 'el_L', _w, ...(ps ? EL.py : EL.oy)) };
    r.parmak('R', 58, 72, 30, 30 + o.tepme * 20, 3); r.parmak('L', ps ? 55 : 46 - dl * 20, ps ? 62 : 58, ps ? 24 : 30, null, 2);
  } else {
    const ko = ks, sv = s * (18 + ko * 27) * g, balta = o.silah === 'balta', kd = o.kaldir;
    r.don('kol_L', sv - 3 + ko * 12 + o.vurus * 30, 6, -13 + w * 1.5 - ko * 3); r.don('onkol_L', -6 - 9 * g - ko * 70 - Math.max(0, -s) * 9 * g - o.vurus * 30, 0, -4 - ko * 8); r.don('el_L', 26 - ko * 8, -30, -7);
    r.don('kol_R', -sv - 3 + ko * 12 - o.vurus * 100 - kd * 66, -6, 13 + w * 1.5 + ko * 3); r.don('onkol_R', -6 - 9 * g - ko * 70 - Math.max(0, s) * 9 * g - kd * 48 - (balta ? 10 : 0), 0, 4 + ko * 8); r.don('el_R', balta ? 14 : 26 - ko * 8 - kd * 24, balta ? -14 * (1 - o.vurus) : 30, balta ? -4 : 7);
    r.parmak('L', 20 + ko * 28, 28 + ko * 34, 14); balta ? r.parmak('R', 66, 80, 40, null, 2) : r.parmak('R', (20 + ko * 28) * (1 - kd * .8), (28 + ko * 34) * (1 - kd * .8), 14);
    r.kay.y = r.zemin() + ks * .06 * Math.max(0, Math.cos(4 * Math.PI * (p - .45))) ** 2;
  }
  r.coz();
  if (o.silah === 'balta' && o.model) {
    r.yer('el_R', 0, o.model.position); const el = r.R[I.el_R];
    o.model.quaternion.copy(el).multiply(_q.setFromEuler(_e.set(-1.5 + .35, 0, 0))); o.model.position.add(_a.set(.012, -.085, .012).applyQuaternion(el)).add(_a.set(0, -.44, 0).applyQuaternion(o.model.quaternion));
  }
}
// eller silahın uzayında: bilek yeri + (parmak yönü x, y, bilek dönüşü derece)
export const EL = { d: [-.028, .0, -.095], dy: [-.12, -.25, 0], o: [.012, -.05, -.085], oy: [-.25, .12, -72], p: [.036, -.022, -.1], py: [-.3, .12, -20] };
