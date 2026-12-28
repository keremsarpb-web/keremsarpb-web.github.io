// Çarpışma: jetin parçaları gerçek katı cisim gibi savrulur (kütle ataleti, sekme, sürtünme, suya batma).
import * as THREE from 'three';
import { yukseklik, clamp, binaNormal } from './dunya.js';
const V3 = THREE.Vector3, a = new V3(), b = new V3(), n = new V3(), r = new V3(), vp = new V3(), tg = new V3(), en = new V3(), q = new THREE.Quaternion(), SIF = new V3();
export const temasD = { d: -1 }; // son temasta bina yüzüne derinlik (arazide -1)
export function zeminNormal(p, o = new V3()) { if ((temasD.d = binaNormal(p, o)) >= 0) return o; if (yukseklik(p.x, p.z) <= 0) return o.set(0, 1, 0); return o.set(yukseklik(p.x - 3, p.z) - yukseklik(p.x + 3, p.z), 6, yukseklik(p.x, p.z - 3) - yukseklik(p.x, p.z + 3)).normalize(); }
export function dondurW(m, w, dt) { const l = w.length(); if (l > 1e-5) m.quaternion.premultiply(q.setFromAxisAngle(a.copy(w).multiplyScalar(1 / l), l * dt)).normalize(); }
export class Enkaz {
  constructor(sahne, duman, patlat, azalt) { this.s = sahne; this.d = duman; this.patlat = patlat; this.azalt = azalt; this.l = []; }
  // jet: üç boyutlu model, hiz: m/s, nor: çarpılan yüzeyin yönü (havada patladıysa boş)
  ekle(jet, hiz, w, nor, sec) {
    const { liste, birak } = jet.userData.parcala(sec), grup = { n: 0, birak }; let ana = null; const su = nor && yukseklik(jet.position.x, jet.position.z) <= 0;
    for (const e of liste) {
      if (this.azalt && e.ad === 'yuzey') continue; const m = e.m, v = hiz.clone(), k = e.ad === 'yuzey' ? 1.5 : e.ad.startsWith('kanat') || e.ad === 'dik' ? 1.2 : 1; r.subVectors(m.position, jet.position);
      if (nor) { const vn = v.dot(nor); v.addScaledVector(nor, -vn * (1.1 + Math.random() * .28)); v.multiplyScalar((su ? .24 : .27) + Math.random() * .27); v.addScaledVector(nor, 3 + Math.random() * 13 * k); } else v.multiplyScalar(.8 + Math.random() * .22);
      v.addScaledVector(r, (nor ? 1.7 : 2.6) * k * (.5 + Math.random())).add(b.crossVectors(w, r)).add(b.randomDirection().multiplyScalar(5 * k));
      const p = { m, v, w: w.clone().multiplyScalar(.5).add(b.randomDirection().multiplyScalar(2 + Math.random() * 5 * k)), h: e.h, R: e.h.length(), k2: Math.max(.25, e.h.lengthSq() / 3), t: 0, omur: 11 + Math.random() * 4, yan: e.ad === 'orta' || e.ad === 'kuyruk' ? 1 : Math.random() < .45 ? .55 : 0, ad: e.ad, suda: 0, is: 0, vur: 0, grup };
      if (nor) { let en_ = 0; for (let i = 0; i < 8; i++) { this.kose(p, i, a).add(m.position); en_ = Math.min(en_, a.y - Math.max(0, yukseklik(a.x, a.z))); } m.position.y -= en_; }
      grup.n++; this.s.add(m); this.l.push(p); if (p.ad === 'orta') ana = p;
    }
    if (!grup.n) birak(); while (this.l.length > 90) this.cikar(0); return ana;
  }
  kose(p, i, o) { return o.set(i & 1 ? p.h.x : -p.h.x, i & 2 ? p.h.y : -p.h.y, i & 4 ? p.h.z : -p.h.z).applyQuaternion(p.m.quaternion); }
  // suya: beyaz sütun ve damla; karaya: toprak ve kıvılcım
  sicrat(p, su, k) { const d = this.d; if (su) { for (let i = 0; i < 9 * k; i++) d.at(p, b.set((Math.random() - .5) * 16 * k, 7 + Math.random() * 20 * k, (Math.random() - .5) * 16 * k), 1 + Math.random() * 1.3, 1.2, 5 + 4 * k, .92, .95, 1, .62, 0, .9, 15); }
    else { for (let i = 0; i < 6 * k; i++) d.at(p, b.set((Math.random() - .5) * 18 * k, 3 + Math.random() * 11 * k, (Math.random() - .5) * 18 * k), 1.3 + Math.random() * 1.6, 1.5, 7 + 4 * k, .36, .29, .22, .6, 0, 1.5, 3); for (let i = 0; i < 7 * k; i++) d.at(p, b.randomDirection().multiplyScalar(14 + Math.random() * 32).setY(Math.abs(b.y) + 5), .4 + Math.random() * .6, .32, .06, 18, 9, 3, 1, 1, .5, 26); } }
  adim(dt) {
    for (let i = this.l.length - 1; i >= 0; i--) { const p = this.l[i], m = p.m, P = m.position; p.t += dt; p.vur -= dt; if (p.t > p.omur || P.y < -9) { this.cikar(i); continue; } if (p.t > p.omur - 1.2) m.scale.setScalar(Math.max(.01, (p.omur - p.t) / 1.2));
      const levha = p.h.y < .3 || p.ad === 'dik';
      if (p.suda) { p.suda += dt; const s = Math.exp(-dt * 2.6); p.v.multiplyScalar(s); p.w.multiplyScalar(s); p.v.y += (clamp(-P.y * 9, 0, 16) - (p.suda < 2.4 ? 5 : 11)) * dt; }
      else { p.v.y -= 11.5 * dt; p.v.multiplyScalar(Math.exp(-dt * (levha ? .42 : .17))); p.w.multiplyScalar(Math.exp(-dt * .22)); if (levha) p.w.addScaledVector(b.randomDirection(), dt * Math.min(9, p.v.length() * .09)); }
      P.addScaledVector(p.v, dt); dondurW(m, p.w, dt);
      const z0 = Math.max(0, yukseklik(P.x, P.z)); if (!p.suda && P.y - p.R < z0 + 7) { let en_ = 0; for (let j = 0; j < 8; j++) { this.kose(p, j, a); const h = P.y + a.y - Math.max(0, yukseklik(P.x + a.x, P.z + a.z)); if (h < en_) { en_ = h; en.copy(a); } }
        if (en_ < 0) { b.copy(P).add(en); const su = yukseklik(b.x, b.z) <= 0; zeminNormal(b, n); vp.copy(p.v).add(a.crossVectors(p.w, en)); const vn = vp.dot(n), hz = p.v.length(); P.addScaledVector(n, Math.min(temasD.d >= 0 ? temasD.d : -en_ * n.y, 2.5));
          if (vn < 0) { if (p.vur <= 0 && vn < -7) { p.vur = .16; this.sicrat(b.clone(), su, clamp(-vn / 26, .35, 1.6) * Math.min(1.3, .5 + p.R * .16)); if (vn < -34 && p.yan === 1 && !p.pat && !su) { p.pat = true; this.patlat(b.clone(), .5); } }
            if (su && !(hz > 42 && -p.v.y < hz * .4)) { p.suda = .01; p.v.multiplyScalar(.45); }
            else { const e = su ? .42 : vn < -5 ? .32 : 0, mu = su ? .22 : .42; r.crossVectors(en, n); const J = -(1 + e) * vn / (1 + r.lengthSq() / p.k2); p.v.addScaledVector(n, J); p.w.addScaledVector(r, J / p.k2); tg.copy(vp).addScaledVector(n, -vn); const vt = tg.length(); if (vt > .05) { tg.multiplyScalar(1 / vt); r.crossVectors(en, tg); const F = -Math.min(mu * J, vt / (1 + r.lengthSq() / p.k2)); p.v.addScaledVector(tg, F); p.w.addScaledVector(r, F / p.k2); } if (!su && hz < 6) { p.v.multiplyScalar(Math.exp(-dt * 5)); p.w.multiplyScalar(Math.exp(-dt * 7)); } p.w.clampLength(0, 16); } } } }
      // yanan parçalar alev ve kara duman bırakır
      if (p.yan && !(p.suda > .3)) { const s = p.yan * clamp(1.15 - p.t / p.omur, 0, 1), hz = p.v.length(); p.is += dt * (12 + Math.min(26, hz * .3)) * p.yan * (this.azalt ? .5 : 1); while (p.is > 1) { p.is--; a.copy(P).addScaledVector(p.v, -Math.random() * dt * 2); b.copy(p.v).multiplyScalar(.12); b.y += 3.5; this.d.at(a, b, 1.5 + Math.random() * 1.4, 1.1, 5.5 * p.yan + 1.5, .09, .085, .085, .62 * s, 0, 1.1, -2.5); for (let k = 0; k < 2; k++) this.d.at(r.copy(a).addScaledVector(en.randomDirection(), p.R * .4), vp.copy(p.v).multiplyScalar(.7 + Math.random() * .22).setY(p.v.y * .8 + 5), .2 + Math.random() * .4, (1.3 + Math.random() * 1.3) * p.yan, 3.4 * p.yan, 5 * s, 1.7 * s, .32 * s, .85, 2); } }
      else if (p.suda && p.suda < 2.5 && p.yan === 1 && Math.random() < dt * 14) this.d.at(P, b.set(0, 5, 0), 2.2, 1.5, 7, .9, .92, .95, .3, 0, 1, -1); }
  }
  cikar(i) { const p = this.l.splice(i, 1)[0]; this.s.remove(p.m); p.bitti = true; if (--p.grup.n <= 0) p.grup.birak(); }
  sil() { while (this.l.length) this.cikar(0); }
  kaydir(dz) { for (const p of this.l) p.m.position.z += dz; }
}
