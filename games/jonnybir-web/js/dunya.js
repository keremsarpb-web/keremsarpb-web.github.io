// Harita: yol, terk edilmiş evler, orman, sis, gece-gündüz, çarpışma ve yol bulma
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SINIR = 92, PIST = new THREE.Vector3(74, 0, 34);
let tohum = 77; export const rs = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// ---------- dokular (hepsi kodla)
function gurultu(n, tekrar, okt, ts) {
  const T = new Float32Array(n * n); let g = 1, top = 0;
  for (let o = 0; o < okt; o++) {
    const m = tekrar << o, k = new Float32Array(m * m); let s = ts * 971 + o * 131 + 1;
    for (let i = 0; i < k.length; i++) { s = (s * 16807) % 2147483647; k[i] = s / 2147483647; }
    for (let y = 0; y < n; y++) { const fy = y / n * m, y0 = fy | 0, v = sm(0, 1, fy - y0), a = y0 * m, b = ((y0 + 1) % m) * m;
      for (let x = 0; x < n; x++) { const fx = x / n * m, x0 = fx | 0, u = sm(0, 1, fx - x0), x1 = (x0 + 1) % m;
        T[y * n + x] += g * ((k[a + x0] * (1 - u) + k[a + x1] * u) * (1 - v) + (k[b + x0] * (1 - u) + k[b + x1] * u) * v); } }
    top += g; g *= .55;
  }
  for (let i = 0; i < T.length; i++) T[i] /= top; return T;
}
function doku(n, fn, guc) { // fn(x,y,i) -> [r,g,b,yükseklik,pürüz]
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const R = new ImageData(n, n), N = new ImageData(n, n), P = new ImageData(n, n), H = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, p = fn(x, y, i); H[i] = p[3]; for (let k = 0; k < 3; k++) { R.data[i * 4 + k] = p[k]; P.data[i * 4 + k] = p[4] * 255; } R.data[i * 4 + 3] = P.data[i * 4 + 3] = 255; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = (H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * guc, dy = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * guc, l = Math.hypot(dx, dy, 1);
    N.data[i * 4] = 128 - dx / l * 127; N.data[i * 4 + 1] = 128 + dy / l * 127; N.data[i * 4 + 2] = 128 + 127 / l; N.data[i * 4 + 3] = 255; }
  return [R, N, P].map((d, k) => { const c = mk(); c.getContext('2d').putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!k) t.colorSpace = THREE.SRGBColorSpace; return t; });
}
const kar = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function malzemeler() {
  const n = 512, g1 = gurultu(n, 4, 7, 1), g2 = gurultu(n, 8, 6, 2), g3 = gurultu(n, 32, 4, 3), g4 = gurultu(n, 3, 6, 4);
  const m = (fn, guc, o = {}) => { const [map, normalMap, roughnessMap] = doku(n, fn, guc); return new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, side: THREE.DoubleSide, ...o }); };
  const ahsap = (a, b, en) => (x, y, i) => { const t = (y / n * en) % 1, tel = g1[((y * 8) % n) * n + ((x >> 3) % n)], ara = sm(0, .025, t) * sm(1, .975, t); const k = tel * .7 + g3[i] * .3; return [...kar([18, 14, 11], kar(a, b, k), ara), k * .6 + ara, .75 + g2[i] * .25]; };
  const siva = (x, y, i) => { const kop = sm(.69, .73, g1[i]), kir = sm(.47, .7, g4[i]), sy = (y / n * 16), tx = x / n * 8 + (sy & 1) * .5, derz = Math.min(sm(0, .1, sy % 1), sm(0, .05, tx % 1)); const c = kar(kar([152, 143, 120], [74, 66, 50], kir), [120 + g3[i] * 30, 120, 100], .15), tg = kar([84, 79, 71], [96 + g2[i] * 30, 66 + g2[i] * 14, 52], derz); return [...kar(c, tg, kop), kop ? .55 * derz * kop + (1 - kop) * 2 : 2 + g3[i] * .25, .9]; };
  const M = {
    siva: m(siva, 1.6), ahsap: m(ahsap([92, 76, 58], [136, 118, 94], 1), 1.4), zemin: m(ahsap([72, 50, 34], [112, 84, 58], 1), 1.2),
    tugla: m((x, y, i) => { const sy = y / n * 24, tx = x / n * 8 + ((sy | 0) & 1) * .5, d = Math.min(sm(0, .12, sy % 1), sm(0, .05, tx % 1)); return [...kar([70, 65, 58], [92 + g2[i] * 34, 62 + g2[i] * 16, 48], d), d + g3[i] * .4, .92]; }, 1.6),
    kiremit: m((x, y, i) => [...kar([96, 48, 36], [46, 42, 34], sm(.4, .65, g1[i])), g2[i] * 1.2, .88], 1.6),
    beton: m((x, y, i) => [...kar([116, 113, 106], [58, 58, 54], sm(.35, .7, g1[i])), g3[i] + g1[i], .93], 1.4),
    metal: m((x, y, i) => { const p = sm(.48, .58, g1[i]); return [...kar([74, 78, 76], [98, 54, 28], p), g3[i] * p, .4 + p * .5]; }, 1.2, { metalness: .55 }),
    kumas: m((x, y, i) => [...kar([104, 98, 84], [56, 46, 38], sm(.4, .65, g1[i])), g3[i] + ((x ^ y) & 1) * .3, .97], 1),
    toprak: m((x, y, i) => { const ot = sm(.42, .6, g4[i]), k = g3[i] * .5 + g2[i] * .5; return [...kar(kar([46, 38, 28], [92, 78, 58], k), kar([38, 42, 24], [84, 82, 48], k), ot), g2[i] * 1.6 + g3[i], .95]; }, 1.8),
    yol: m((x, y, i) => { const c = Math.abs(g1[i] - .5) < .0022 ? 1 : 0, is = sm(.5, .7, g4[i]); return [...kar(kar([66, 66, 66], [38, 38, 38], g3[i] * .7 + is * .4), [14, 13, 12], c), g3[i] * 1.1 - c * .8, .86 - is * .32]; }, 1.4),
  };
  const d = (c, r, me) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me, normalMap: M.beton.normalMap, normalScale: new THREE.Vector2(.35, .35), side: THREE.DoubleSide });
  Object.assign(M, { cam: new THREE.MeshPhysicalMaterial({ color: 0x9fb4b4, roughness: .08, transparent: true, opacity: .28, side: THREE.DoubleSide }), govde: d(0x3d4532, .5, .35), koyu: d(0x16171a, .5, .4), sari: d(0xc98a1c, .6, 0), celik: d(0x2c2e31, .36, .9), asinmis: d(0x5a4c40, .5, .75), polimer: d(0x18181a, .65, 0), bant: d(0xb8821e, .85, 0), pirinc: d(0xc08a3a, .3, 1), kirmizi: d(0x7c1712, .5, .1), yesil: d(0x454d31, .6, .3), gazli: d(0xb5aa92, .95, 0), mercek: d(0x101b2c, .05, .2) });
  M.ahsapEsya = d(0x5f3a20, .55, 0); M.g = { g1, g2, g3 }; return M;
}
const giydir = (o, M, esya) => o.traverse(x => { if (x.isMesh) { const a = x.material.name.split('.')[0]; x.material = esya && a === 'ahsap' ? M.ahsapEsya : M[a] || M.beton; x.castShadow = x.receiveShadow = true; if (!esya) x.geometry.attributes.uv && kat(x.geometry, a === 'siva' || a === 'tugla' ? 1 : a === 'zemin' || a === 'ahsap' ? 1.6 : 1.3); } });
function kat(g, k) { if (g.userData.kat) return; g.userData.kat = 1; const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * k); }

// ---------- ev planı (Blender'daki duvarlarla aynı): [x0,y0,x1,y1, [[başlangıç, genişlik, tür]...]]
const PLAN = {
  ev_a: { w: 9, d: 7, kapi: 4.075, duvar: [[0, 0, 9, 0, [[1, 1.4, 'p'], [3.6, .95, 'k'], [6.4, 1.5, 'p']]], [9, 0, 9, 7, [[1.6, 1.3, 'p'], [4.8, 1.1, 'p']]], [9, 7, 0, 7, [[1.2, 1.2, 'p'], [4.4, .95, 'k']]], [0, 7, 0, 0, [[1.3, 1.2, 'p'], [4.6, 1.2, 'p']]], [5.2, .1, 5.2, 6.9, [[1.2, .95, 'k'], [4.7, .95, 'k']]], [5.2, 3.6, 8.9, 3.6, []]], esya: [[.5, 3.4, .5, 1.2, .9], [8.55, 1, .5, .9, 1.8], [6.3, 6.55, 1.1, .5, .9], [2.3, 4.6, 1.4, 1, .75], [7.8, 5.3, 1.4, 2, .5], [7, 1.8, .7, 1.3, .8]] },
  ev_b: { w: 6.4, d: 5.4, kapi: 4.375, duvar: [[0, 0, 6.4, 0, [[.8, 1.2, 'p'], [3.9, .95, 'k']]], [6.4, 0, 6.4, 5.4, [[1.9, 1.3, 'p']]], [6.4, 5.4, 0, 5.4, [[2.4, 1.2, 'p']]], [0, 5.4, 0, 0, [[2, 1.1, 'p']]], [.1, 3.1, 4.2, 3.1, [[2.6, .95, 'k']]]], esya: [[5.95, 3.9, .5, 1, .9], [.95, 2.75, .9, .5, 1.7], [1, 4.2, 1.4, 2, .5], [2.6, 1.3, 1.4, .8, .8]] },
};
export const YER = [['ev_a', -52, -15, 0], ['ev_b', -22, -14, 0], ['ev_a', 10, -17, 0], ['ev_b', 40, -15, 0], ['ev_b', -58, 15, 2], ['ev_a', -20, 16, 2], ['ev_b', 14, 15, 2], ['ev_a', 40, 19, 2]];

export class Dunya {
  constructor(sahne, G) {
    this.sahne = sahne; this.kutu = []; this.dolap = []; this.ev = []; this.M = malzemeler(); const M = this.M; this.G = G;
    const zg = new THREE.PlaneGeometry(420, 420, 1, 1).rotateX(-Math.PI / 2); kat(zg, 90); const z = new THREE.Mesh(zg, M.toprak); z.receiveShadow = true; sahne.add(z);
    const yg = new THREE.PlaneGeometry(300, 7.5).rotateX(-Math.PI / 2), u = yg.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 56, u.getY(i) * 1.4); const yol = new THREE.Mesh(yg, M.yol); yol.position.y = .015; yol.receiveShadow = true; sahne.add(yol);
    const cz = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, .13).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8c8878, roughness: .95, transparent: true, opacity: .55 }), 46), m4 = new THREE.Matrix4(); for (let i = 0; i < 46; i++) cz.setMatrixAt(i, m4.makeTranslation(-138 + i * 6, .022, 0)); sahne.add(cz);
    for (const [ad, x, zz, d] of YER) this.evKur(ad, x, zz, d);
    this.orman(); this.ot(); this.cit(); this.pist(); this.gok();
    this.izgara();
  }
  evKur(ad, x, z, don) {
    const p = PLAN[ad], g = this.G[ad].scene.clone(true), kok = new THREE.Group(); giydir(g, this.M); g.position.set(-p.w / 2, 0, p.d / 2); kok.add(g); kok.position.set(x, .04, z); kok.rotation.y = don * Math.PI / 2; this.sahne.add(kok); kok.updateMatrixWorld(true);
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    const kutu = (x0, y0, x1, y1, h, pen) => { a.set(x0 - p.w / 2, 0, p.d / 2 - y0).applyMatrix4(kok.matrixWorld); b.set(x1 - p.w / 2, 0, p.d / 2 - y1).applyMatrix4(kok.matrixWorld); this.kutu.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), h, pen }); };
    for (const [x0, y0, x1, y1, del] of p.duvar) {
      const L = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / L, dy = (y1 - y0) / L, k = .1; let s = 0;
      const par = (u0, u1, pen) => u1 - u0 > .02 && kutu(x0 + dx * u0 - Math.abs(dy) * k, y0 + dy * u0 - Math.abs(dx) * k, x0 + dx * u1 + Math.abs(dy) * k, y0 + dy * u1 + Math.abs(dx) * k, 2.7, pen);
      for (const [h, w, t] of [...del].sort((q, r) => q[0] - r[0])) { par(s, h); if (t === 'p') par(h, h + w, true); s = h + w; } par(s, L);
    }
    for (const [cx, cy, w, d, h] of p.esya) kutu(cx - w / 2, cy - d / 2, cx + w / 2, cy + d / 2, h);
    if (ad === 'ev_a') for (const px of [2.95, 5.25]) kutu(px - .07, -1.32, px + .07, -1.18, 2.5);
    const kapi = new THREE.Object3D(); kapi.position.set(p.kapi - p.w / 2, 0, p.d / 2); kok.add(kapi); kapi.updateMatrixWorld(true);
    const no = this.ev.length; this.ev.push({ kapi, x, z, w: don % 2 ? p.d : p.w, d: don % 2 ? p.w : p.d });
    g.traverse(o => { if (o.name.startsWith('YAGMA')) this.dolap.push({ yer: o.getWorldPosition(new THREE.Vector3()), ev: no, gun: 0 }); });
  }
  silindir(x, z, r, h = 9) { this.kutu.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, h }); }
  bosMu(x, z, p) { return Math.abs(z) > 5.5 + p && !this.ev.some(e => Math.abs(x - e.x) < e.w / 2 + 1.6 + p && Math.abs(z - e.z) < e.d / 2 + 2 + p) && Math.hypot(x - PIST.x, z - PIST.z) > 13 + p; }
  orman() {
    const kabuk = new THREE.MeshStandardMaterial({ map: this.M.ahsap.map, normalMap: this.M.ahsap.normalMap, color: 0x6d655c, roughness: .95 }), Y = new THREE.Vector3(0, 1, 0);
    const agac = () => { const l = []; const dal = (p, y, r, b, n) => { const s = p.clone().addScaledVector(y, b), g = new THREE.CylinderGeometry(r * .62, r, b, n > 3 ? 7 : 4, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, y)); g.translate((p.x + s.x) / 2, (p.y + s.y) / 2, (p.z + s.z) / 2); l.push(g); if (n <= 0) return; const k = n > 3 ? 2 : 2 + (rs() > .55); for (let i = 0; i < k; i++) dal(s, y.clone().add(new THREE.Vector3(rs() - .5, rs() * .35 - .08, rs() - .5).multiplyScalar(n > 3 ? .8 : 1.5)).normalize(), r * .62, b * (.62 + rs() * .24), n - 1); }; dal(new THREE.Vector3(0, -.1, 0), new THREE.Vector3(rs() * .1, 1, rs() * .1).normalize(), .2, 2.6, 5); return mergeGeometries(l); };
    const N = 95, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let t = 0; t < 4; t++) { const im = new THREE.InstancedMesh(agac(), kabuk, N); let i = 0, d = 0; while (i < N && d++ < 9000) { const sinir = i < 55, x = sinir ? (rs() * 2 - 1) * 130 : (rs() * 2 - 1) * 88, z = sinir ? (rs() * 2 - 1) * 130 : (rs() * 2 - 1) * 88; if (sinir && Math.max(Math.abs(x), Math.abs(z)) < SINIR + 1) continue; if (!this.bosMu(x, z, 1)) continue; const s = .8 + rs() * .75; im.setMatrixAt(i++, m.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, rs() * 7, 0)), new THREE.Vector3(s, s * (1 + rs() * .4), s))); if (!sinir) this.silindir(x, z, .2 * s); } im.count = i; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; this.sahne.add(im); }
  }
  ot() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 190; i++) { const b = 20 + rs() * 236, r = 44 + rs() * 46; x.strokeStyle = `rgb(${r + 18},${r + 4},${r * .55})`; x.lineWidth = 1 + rs() * 1.7; x.beginPath(); x.moveTo(b, 256); x.quadraticCurveTo(b + (rs() - .5) * 40, 150, b + (rs() - .5) * 130, 20 + rs() * 130); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: .35, side: THREE.DoubleSide, roughness: 1 });
    this.ruzgar = { value: 0 }; mat.onBeforeCompile = s => { s.uniforms.uT = this.ruzgar; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += sin(uT*1.6+instanceMatrix[3].x*.4+instanceMatrix[3].z*.3)*.09*position.y;'); };
    const a = new THREE.PlaneGeometry(1, .8).translate(0, .38, 0), g = mergeGeometries([a, a.clone().rotateY(Math.PI / 2)]); for (let i = 0; i < g.attributes.normal.count; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
    const N = 9000, im = new THREE.InstancedMesh(g, mat, N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let i = 0; while (i < N) { const px = (rs() * 2 - 1) * 105, pz = (rs() * 2 - 1) * 105; if (!this.bosMu(px, pz, -1.5) || (Math.sin(px * .13) + Math.cos(pz * .17) < -.7 && rs() > .2)) continue; const s = .5 + rs() * .9; im.setMatrixAt(i++, m.compose(new THREE.Vector3(px, 0, pz), q.setFromEuler(e.set(0, rs() * 7, 0)), new THREE.Vector3(s, s * (.6 + rs() * .7), s))); }
    im.receiveShadow = true; im.frustumCulled = false; this.sahne.add(im); this.otlar = im;
  }
  cit() {
    const d = [], tel = []; const kutu = (x, y, z, a, b, c, r = 0) => { const g = new THREE.BoxGeometry(a, b, c); g.rotateZ(r); g.translate(x, y, z); return g; };
    for (let x = -86; x < 90; x += 22) { d.push(kutu(x, 3.7, 6.2, .22, 7.6, .22, (rs() - .5) * .09), kutu(x, 6.9, 6.2, .1, .1, 1.8)); this.silindir(x, 6.2, .13); for (const k of [-.7, .7]) for (let i = 0; i < 10; i++) { const s = j => 6.95 - Math.sin(j / 10 * Math.PI) * .9; const g = new THREE.CylinderGeometry(.012, .012, Math.hypot(2.2, s(i + 1) - s(i)), 3).rotateZ(Math.PI / 2 + Math.atan2(s(i + 1) - s(i), 2.2)); g.translate(x + 1.1 + i * 2.2, (s(i) + s(i + 1)) / 2, 6.2 + k); tel.push(g); } }
    for (const e of this.ev) { const s = Math.sign(e.z); for (let i = -7; i <= 7; i++) { if (Math.abs(i) < 2 || rs() < .25) continue; const x = e.x + i * 1.1, z = e.z - s * (e.d / 2 + 3.6); d.push(kutu(x, .5, z, .1, 1.1, .09, (rs() - .5) * .3)); if (rs() > .3) { d.push(kutu(x + .5, .8, z + .06, 1.2, .13, .03, (rs() - .5) * .2)); d.push(kutu(x + .5, .4, z + .06, 1.2, .13, .03, (rs() - .5) * .25)); } } }
    for (const [g, m] of [[d, this.M.ahsap], [tel, this.M.koyu]]) { const o = new THREE.Mesh(mergeGeometries(g), m); o.castShadow = o.receiveShadow = true; this.sahne.add(o); }
  }
  pist() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = 'rgba(205,190,150,.75)'; x.lineWidth = 16; x.beginPath(); x.arc(256, 256, 226, 0, 7); x.stroke(); x.fillRect(166, 150, 34, 212); x.fillRect(312, 150, 34, 212); x.fillRect(196, 240, 120, 32); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { x.globalAlpha = rs(); x.beginPath(); x.arc(rs() * 512, rs() * 512, rs() * 9, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.2, .12, 48), this.M.beton); b.position.copy(PIST).setY(0); b.receiveShadow = true; const h = new THREE.Mesh(new THREE.CircleGeometry(8.6, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .9 })); h.position.copy(PIST).setY(.07); h.receiveShadow = true; this.sahne.add(b, h);
    const g = this.G.helikopter.scene; giydir(g, this.M); g.position.copy(PIST); g.visible = false; this.sahne.add(g); this.heli = g; this.pervane = []; g.traverse(o => { if (o.name.startsWith('pervane')) this.pervane.push(o); });
  }
  gok() {
    const s = this.sahne; this.gu = { ust: { value: new THREE.Color() }, alt: { value: new THREE.Color() }, gun: { value: new THREE.Vector3(0, 1, 0) }, parla: { value: 1 }, gece: { value: 0 }, t: { value: 0 } };
    const g = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.gu, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 ust,alt,gun;uniform float parla,gece,t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float b(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.1+3.;a*=.5;}return s;}
      void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(alt,ust,pow(y,.45));vec2 p=d.xz/(y+.18)*1.5+t*.012;float k=b(p),k2=b(p*1.9+k*2.);float bl=smoothstep(.3,.72,k);c=mix(c,mix(ust*.5,alt*1.05,k2),bl*smoothstep(0.02,.3,y)*.85);float m=max(dot(d,gun),0.);c+=vec3(1.,.72,.45)*parla*(pow(m,9.)*.3+pow(m,300.)*1.6)*(1.-bl*.7);
      float ay=smoothstep(.9994,.99965,m);c+=gece*(vec3(.75,.8,.95)*ay*(.6+.4*n(d.xy*90.))+vec3(.12,.15,.22)*pow(m,60.))*(1.-bl*.55);vec2 yq=d.xz/(y+.3)*140.;c+=gece*step(.9965,h(floor(yq)))*(1.-bl)*smoothstep(.08,.4,y)*.6;gl_FragColor=vec4(c,1.);}` }));
    g.frustumCulled = false; s.add(g); this.kubbe = g;
    this.gunes = new THREE.DirectionalLight(0xffffff, 2); this.gunes.castShadow = true; const c = this.gunes.shadow; c.mapSize.set(2048, 2048); Object.assign(c.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 150 }); c.bias = -.0004; c.normalBias = .035; s.add(this.gunes, this.gunes.target);
    this.gokIsik = new THREE.HemisphereLight(0xffffff, 0x3a3228, 1); s.add(this.gokIsik); s.fog = new THREE.FogExp2(0x888888, .02);
  }
  /// t: 0..1 (0 = şafak, .6 = günbatımı)
  zaman(t, mer, sn) {
    const gece = this.gece = t < .5 ? 1 - sm(-.06, .05, t) : Math.min(sm(.56, .66, t), 1 - sm(.96, 1.06, t)), al = Math.max(1 - Math.abs(t - .57) / .09, 1 - Math.min(t, 1 - t) / .09, 0), C = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), gece);
    const kiz = new THREE.Color(0xb56a42), alt = C(0x9a9f9c, 0x0b1018).lerp(kiz, al * .55 * (1 - gece * .6)), ust = C(0x59666f, 0x030509).lerp(new THREE.Color(0x4a3f4c), al * .5 * (1 - gece));
    this.gu.alt.value.copy(alt); this.gu.ust.value.copy(ust); this.gu.gece.value = gece; this.gu.parla.value = (1 - gece) * (.5 + al); this.gu.t.value = sn; this.ruzgar.value = sn;
    const a = Math.PI * Math.min(1, Math.max(.05, t / .6 * .9 + .05)), yon = gece > .5 ? new THREE.Vector3(-.45, .62, .6) : new THREE.Vector3(Math.cos(a), Math.sin(a) * .75 + .06, .5); yon.normalize(); this.gu.gun.value.copy(yon);
    this.gunes.position.copy(mer).addScaledVector(yon, 70); this.gunes.target.position.copy(mer); this.gunes.color.copy(C(0xfff0dc, 0x8fa9d8)).lerp(new THREE.Color(0xff9a55), al * (1 - gece)); this.gunes.intensity = gece > .5 ? .75 * sm(.5, 1, gece) : 2.5 * sm(.5, .0, gece);
    this.gokIsik.intensity = 1.15 * (1 - gece) + .3; this.gokIsik.color.copy(C(0xb9c4cc, 0x55698f)); this.sahne.fog.color.copy(alt); this.sahne.fog.density = .017 + gece * .014 + al * .006; this.kubbe.position.set(mer.x, 0, mer.z);
  }
  // ---- çarpışma
  it(p, r) { for (const k of this.kutu) { const x = Math.max(k.x0, Math.min(p.x, k.x1)), z = Math.max(k.z0, Math.min(p.z, k.z1)); let dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d >= r * r) continue; if (d > 1e-8) { d = Math.sqrt(d); p.x = x + dx / d * r; p.z = z + dz / d * r; } else { const a = [p.x - k.x0, k.x1 - p.x, p.z - k.z0, k.z1 - p.z], i = a.indexOf(Math.min(...a)); if (i === 0) p.x = k.x0 - r; else if (i === 1) p.x = k.x1 + r; else if (i === 2) p.z = k.z0 - r; else p.z = k.z1 + r; } } p.x = Math.max(-SINIR, Math.min(SINIR, p.x)); p.z = Math.max(-SINIR, Math.min(SINIR, p.z)); }
  isin(o, y, max, pencere) { let en = max; for (const k of this.kutu) { if (k.pen && !pencere) continue; let a = 0, b = en; const ek = (s, d, l, h) => { if (Math.abs(d) < 1e-7) { if (s < l || s > h) b = -1; return; } let p = (l - s) / d, q = (h - s) / d; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); }; ek(o.x, y.x, k.x0, k.x1); ek(o.z, y.z, k.z0, k.z1); ek(o.y, y.y, -1, k.h); if (b >= a && a < en) en = a; } return en; }
  icerde(p) { return this.ev.findIndex(e => Math.abs(p.x - e.x) < e.w / 2 && Math.abs(p.z - e.z) < e.d / 2); }
  // ---- akış alanı: zombiler kapılardan dolanarak gelir
  izgara() { this.h = .4; this.n = Math.ceil(SINIR * 2 / this.h); this.dolu = new Uint8Array(this.n * this.n); const r = .2; for (const k of this.kutu) { const a = v => Math.ceil((v + SINIR) / this.h - .5), b = v => Math.floor((v + SINIR) / this.h - .5); for (let z = a(k.z0 - r); z <= b(k.z1 + r); z++) for (let x = a(k.x0 - r); x <= b(k.x1 + r); x++) if (x >= 0 && z >= 0 && x < this.n && z < this.n) this.dolu[z * this.n + x] = 1; } this.uz = new Uint16Array(this.n * this.n); this.sira = new Int32Array(this.n * this.n); }
  hucre(p) { const f = v => Math.max(1, Math.min(this.n - 2, Math.floor((v + SINIR) / this.h))); return f(p.z) * this.n + f(p.x); }
  akis(p) { const { uz, sira, dolu, n } = this; uz.fill(65535); let b = 0, s = 0; const c = this.hucre(p); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = c + i + j * n; if (!dolu[k] || !(i || j)) { uz[k] = 0; sira[s++] = k; } } while (b < s) { const k = sira[b++], d = uz[k] + 1; if (d > 190) break; const x = k % n; if (x < 1 || x > n - 2 || k < n || k > n * (n - 1)) continue; for (const o of [1, -1, n, -n]) if (!dolu[k + o] && uz[k + o] > d) { uz[k + o] = d; sira[s++] = k + o; } } }
  yon(p, y) { const n = this.n, c = this.hucre(p), u = this.uz[c]; let en = u, ex = 0, ez = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (!i && !j) continue; const k = c + i + j * n, d = this.uz[k]; if (i && j && (this.dolu[c + i] || this.dolu[c + j * n])) continue; if (d < en || (d === en && d < 65535 && i && j)) { en = d; ex = i; ez = j; } } if (en === 65535 || (!ex && !ez)) return false; const hx = (Math.floor(c % n) + ex + .5) * this.h - SINIR, hz = (Math.floor(c / n) + ez + .5) * this.h - SINIR; y.set(hx - p.x, 0, hz - p.z).normalize(); return true; }
}
export { giydir };
