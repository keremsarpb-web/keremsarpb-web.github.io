// İskelet çözücü + kodla üretilen hareketler. Model +z yönüne bakar; sol taraf +x.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const AD = ['kalca', 'bel', 'gogus', 'boyun', 'kafa', 'omuz_L', 'kol_L', 'onkol_L', 'el_L', 'omuz_R', 'kol_R', 'onkol_R', 'el_R',
  'uyluk_L', 'baldir_L', 'ayak_L', 'uyluk_R', 'baldir_R', 'ayak_R'];
const UST = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 0, 16, 17];
const I = Object.fromEntries(AD.map((a, i) => [a, i]));
const D = Math.PI / 180, v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
const _e = new THREE.Euler(), _q = q(), _a = v(), _b = v(), _c = v(), BIR = q();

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
    this.ik = {};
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
  yer(ad, dy = 0, hedef = v()) { return hedef.copy(this.pos[I[ad]]).add(_a.set(0, dy, 0).applyQuaternion(this.R[I[ad]])); }
}

// ---- zombi hareketleri: f = adım fazı, s = 0..1 saldırı, tip = koşma/sürünme
export function zombiPoz(r, t, f, o) {
  const s = Math.sin(f), c = Math.cos(f), n = Math.sin(t * 1.3 + o.tohum) * .5 + Math.sin(t * 3.1 + o.tohum * 2) * .25;
  const sal = o.saldiri, vur = o.sarsil;
  if (o.tip === 'surunen') {
    r.kay.set(0, -.74, -.1);
    r.don('kalca', 82, 0, s * 9); r.don('bel', -10, 0, s * -8); r.don('gogus', -16, 0, s * -8); r.don('boyun', -26); r.don('kafa', -30 - sal * 14, n * 14);
    r.don('kol_L', -128 + s * 38 - sal * 20, 0, -6); r.don('onkol_L', -32 - s * 26); r.don('kol_R', -128 - s * 38 - sal * 20, 0, 6); r.don('onkol_R', -32 + s * 26);
    r.don('uyluk_L', 6 + s * 7, 0, 5); r.don('uyluk_R', 6 - s * 7, 0, -5); r.coz(); return;
  }
  const kos = o.tip === 'kosucu', g = o.hareket * (kos ? 1.45 : o.tip === 'sisman' ? .75 : .85), top = kos ? 0 : 1;
  r.kay.set(s * .025, -Math.abs(c) * .035 * g - (kos ? .05 : .02), 0);
  r.don('kalca', kos ? 14 : 4, s * 7 * g, s * 4 * top); r.don('bel', kos ? 12 : 9 + n * 3, -s * 6, -s * 5 + 4 * top); r.don('gogus', (kos ? 10 : 13) + n * 4 - vur * 34 + sal * 16, -s * 9 * g, 0);
  r.don('boyun', -8 + n * 5, n * 9, 6 * top); r.don('kafa', -14 - sal * 16 - vur * 20, n * 16, (9 + n * 8) * top);
  r.don('uyluk_L', -s * 26 * g - 5, 0, 1); r.don('baldir_L', 9 + Math.max(0, c) * 46 * g); r.don('ayak_L', s * 10 * g - 4);
  r.don('uyluk_R', s * 26 * g * (top ? .7 : 1) - 5, 0, -1); r.don('baldir_R', 9 + Math.max(0, -c) * 46 * g * (top ? .6 : 1)); r.don('ayak_R', -s * 10 * g - 4);
  if (kos) {
    r.don('kol_L', 8 + s * 48 - sal * 105, 0, -12); r.don('onkol_L', -62 + sal * 40); r.don('kol_R', 8 - s * 48 - sal * 120, 0, 12); r.don('onkol_R', -62 + sal * 40);
  } else {
    r.don('kol_L', -52 - n * 12 - sal * 48 - vur * 20, 8, -9); r.don('onkol_L', -24 + n * 14 + sal * 12); r.don('kol_R', -34 + n * 14 - sal * 72 - vur * 26, -8, 9); r.don('onkol_R', -40 - n * 12 + sal * 26);
  }
  r.don('el_L', 24 + n * 18); r.don('el_R', 30 - n * 18); r.coz();
}

// ---- Jonnybir: yürüyüş altta, silah tutuşu üstte
const TUT = { // tetik eli ve ön el (silahın kendi uzayında, +z namlu)
  tabanca: { d: [-.02, -.05, -.045], o: [.012, -.062, -.03], yer: [-.05, 1.43, .47] }, pompali: { d: [0, -.03, -.24], o: [0, -.03, .24], yer: [-.1, 1.38, .42] },
  tufek: { d: [0, -.07, -.115], o: [0, -.02, .17], yer: [-.1, 1.37, .36] }, keskin: { d: [0, -.055, -.23], o: [0, -.045, .2], yer: [-.1, 1.385, .44] },
};
const _w = q(), _p = v();
// el, parmaklar namluya bakacak ve avuç silaha dönük olacak şekilde
function elYon(r, ad, w, x, y) { const i = I[ad], d = v().copy(r.P[i]).sub(r.P[i - 1]).normalize(); return q().copy(w).multiply(q().setFromUnitVectors(d, v().set(x * (ad === 'el_L' ? 1 : -1), y, 1).normalize())); }
export function jonnyPoz(r, t, f, o) {
  const s = Math.sin(f), c = Math.cos(f), g = o.hiz, n = Math.sin(t * 1.6), y = o.yon;  // yon: 1 ileri, -1 geri
  const silah = TUT[o.silah], a = silah ? o.nisan : 0, k = Math.min(1, g);
  r.kay.set(0, -Math.abs(c) * .04 * g - .015 + n * .004, 0);
  r.don('kalca', 3 * g, s * 6 * g + a * -16); r.don('bel', 4 * g + 2, a * -8 - s * 5 * g, 0); r.don('gogus', 3 + n + g * 3 + o.egim * a * 22, a * -14 - s * 6 * g + o.vurus * 40);
  r.don('boyun', 0, a * 18); r.don('kafa', -4 * g + o.egim * 30 * a, a * 20);
  r.don('uyluk_L', -s * 34 * g * y - 3, a * 14, 1); r.don('baldir_L', 6 + Math.max(0, c * y) * 54 * g); r.don('ayak_L', s * 9 * g);
  r.don('uyluk_R', s * 34 * g * y - 3, a * 14, -1); r.don('baldir_R', 6 + Math.max(0, -c * y) * 54 * g); r.don('ayak_R', -s * 9 * g);
  r.ik = {};
  if (silah) {
    const ag = 1 - a, ps = o.silah === 'tabanca';
    _p.set(silah.yer[0] - ag * .03, silah.yer[1] - ag * (ps ? .3 : .17) + s * .012 * g, silah.yer[2] - ag * (ps ? .13 : .1) - o.tepme * .07);
    _p.y += -o.egim * a * .3; _p.z -= Math.abs(o.egim) * a * .05;
    _w.setFromEuler(_e.set((o.egim * a) + ag * .62 - o.tepme * .13 + o.doldur * .5, ag * .5, o.doldur * .5));
    o.model.position.copy(_p); o.model.quaternion.copy(_w);
    const al = (u, geri) => new THREE.Vector3(...u).applyQuaternion(_w).add(_p).add(geri);
    r.ik._R = { hedef: al(silah.d, new THREE.Vector3(-.03, .0, -.095).applyQuaternion(_w)), kutup: new THREE.Vector3(-.65, -1, -.2), el: elYon(r, 'el_R', _w, -.12, -.25) };
    r.ik._L = { hedef: al(silah.o, new THREE.Vector3(.036, -.022 - o.doldur * .16, -.1 - o.doldur * .12).applyQuaternion(_w)), kutup: new THREE.Vector3(.6, -1, .1), el: elYon(r, 'el_L', _w, -.3, .12) };
  } else {
    r.don('kol_L', s * 30 * g - 4, 0, -14); r.don('onkol_L', -14 - 26 * k); r.don('kol_R', -s * 30 * g - 4 - o.vurus * 96 - o.kaldir * 60, 0, 14); r.don('onkol_R', -16 - 26 * k - o.kaldir * 62);
  }
  r.coz();
  if (o.silah === 'balta' && o.model) {
    r.yer('el_R', 0, o.model.position); const el = r.R[I.el_R];
    o.model.quaternion.copy(el).multiply(_q.setFromEuler(_e.set(-1.5 + .35, 0, 0))); o.model.position.add(_a.set(0, -.07, 0).applyQuaternion(el)).add(_a.set(0, -.44, 0).applyQuaternion(o.model.quaternion));
  }
}
