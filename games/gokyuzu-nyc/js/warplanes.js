// Gökyüzü NYC – savaş uçağı modelleri (v2): kesitlerden örülmüş gövde, profilli kanatlar, naseller ve uçağa özel ayrıntılar
// Burun -Z, kuyruk +Z, yukarı +Y, sağ +X. Tüm parçalar uçağın yerel uzayında üretilir (kaplama deseni tutarlı olsun diye).
import * as THREE from 'three';
const D2R = Math.PI / 180;

export const skinMat = () => new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.48 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x2f3337, metalness: 0.6, roughness: 0.4 });
const darkMatD = new THREE.MeshStandardMaterial({ color: 0x2f3337, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x2a3644, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
const goldGlass = new THREE.MeshPhysicalMaterial({ color: 0x8c7a46, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
const GOLD = { f16: 1, f22: 1, f35a: 1, kaan: 1, f117: 1 };
const bomberGlass = new THREE.MeshPhysicalMaterial({ color: 0x1c2833, metalness: 0.7, roughness: 0.08, side: THREE.DoubleSide });
const weaponMat = new THREE.MeshStandardMaterial({ color: 0xe4e4de, roughness: 0.5, metalness: 0.2 });
const bombMat = new THREE.MeshStandardMaterial({ color: 0x5a6148, roughness: 0.6, metalness: 0.2 });
const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 });

// ---- ulusal armalar
const NATION = { f16: 'us', f15c: 'us', f15e: 'us', fa18e: 'us', f14: 'us', f22: 'us', f35a: 'us', f117: 'us', f4: 'us', f5: 'us', f86: 'us', a10: 'us', sr71: 'us', b52: 'us', b1b: 'us', b2: 'us', p51: 'us',
  kaan: 'tr', hurjet: 'tr', mig15: 'ru', mig21: 'ru', mig29: 'ru', mig31: 'ru', su25: 'ru', su27: 'ru', su30: 'ru', su35: 'ru', su47: 'ru', su57: 'ru', tu160: 'ru',
  j10: 'cn', j20: 'cn', jf17: 'pk', typhoon: 'uk', spitfire: 'uk', rafale: 'fr', m2000: 'fr', gripen: 'se', bf109: 'de' };
const insigCache = {};
function star(x, cx, cy, r, ri) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); }
function rings(x, cols) { cols.forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(64, 64, 60 * (1 - i / cols.length * 0.95), 0, 7); x.fill(); }); }
function insignia(n) {
  if (insigCache[n]) return insigCache[n];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  if (n === 'us') { x.fillStyle = '#f2f2f2'; x.fillRect(4, 50, 120, 28); x.fillStyle = '#b5182b'; x.fillRect(4, 60, 120, 8); x.fillStyle = '#1f3a7a'; x.beginPath(); x.arc(64, 64, 40, 0, 7); x.fill(); x.fillStyle = '#f2f2f2'; star(x, 64, 66, 36, 14); x.fill(); }
  else if (n === 'ru') { star(x, 64, 68, 62, 25); x.fillStyle = '#1d3f8f'; x.fill(); star(x, 64, 68, 52, 21); x.fillStyle = '#ffffff'; x.fill(); star(x, 64, 68, 42, 17); x.fillStyle = '#d11a1a'; x.fill(); }
  else if (n === 'cn') { star(x, 64, 68, 58, 23); x.fillStyle = '#f5d000'; x.fill(); star(x, 64, 68, 48, 19); x.fillStyle = '#d11a1a'; x.fill(); }
  else if (n === 'tr') rings(x, ['#e30a17', '#ffffff', '#e30a17']);
  else if (n === 'uk') rings(x, ['#1f3a7a', '#ffffff', '#c8102e']);
  else if (n === 'fr') rings(x, ['#c8102e', '#ffffff', '#1f3a7a']);
  else if (n === 'pk') rings(x, ['#01411c', '#ffffff', '#01411c']);
  else if (n === 'se') { rings(x, ['#1f5aa6']); x.fillStyle = '#f5c400'; for (const [a, b] of [[64, 38], [42, 78], [86, 78]]) { x.beginPath(); x.arc(a, b, 12, 0, 7); x.fill(); } }
  else if (n === 'de') { x.fillStyle = '#ffffff'; x.fillRect(46, 8, 36, 112); x.fillRect(8, 46, 112, 36); x.fillStyle = '#111'; x.fillRect(54, 8, 20, 112); x.fillRect(8, 54, 112, 20); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (insigCache[n] = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false }));
}
const glowMat = () => new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

// ================= Geometri yardımcıları =================
// Halkalardan yüzey: rings[k] = [x,y,z, x,y,z, ...] (M nokta)
function loft(rings, M, capStart = false, capEnd = false, flat = false) {
  const pos = [], idx = [], K = rings.length;
  for (const r of rings) for (let i = 0; i < r.length; i++) pos.push(r[i]);
  for (let k = 0; k < K - 1; k++) for (let i = 0; i < M; i++) { const a = k * M + i, b = k * M + (i + 1) % M, c = (k + 1) * M + i, d = (k + 1) * M + (i + 1) % M; idx.push(a, b, c, b, d, c); }
  const cen = (r) => { let x = 0, y = 0, z = 0; for (let i = 0; i < M; i++) { x += r[i * 3]; y += r[i * 3 + 1]; z += r[i * 3 + 2]; } return [x / M, y / M, z / M]; };
  if (capStart) { const ci = pos.length / 3; pos.push(...cen(rings[0])); for (let i = 0; i < M; i++) idx.push(ci, (i + 1) % M, i); }
  if (capEnd) { const ci = pos.length / 3, o = (K - 1) * M; pos.push(...cen(rings[K - 1])); for (let i = 0; i < M; i++) idx.push(ci, o + i, o + (i + 1) % M); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  if (flat) g = g.toNonIndexed();
  g.computeVertexNormals(); return g;
}
// Süper elips kesit: nx yanları, ny üst/alt keskinliği belirler (2 = elips, büyük = kutu, küçük = elmas/keskin kenar)
function sring(w, ht, hb, yc, z, nx, ny, M, x0 = 0) {
  const r = [];
  for (let i = 0; i < M; i++) {
    const a = i / M * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / nx) * w / 2, y = Math.sign(s) * Math.pow(Math.abs(s), 2 / ny) * (s >= 0 ? ht : hb);
    r.push(x + x0, y + yc, z);
  }
  return r;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// NACA 00xx kalınlık dağılımı
const naca = (x) => 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
const AF = [1, 0.85, 0.68, 0.5, 0.34, 0.2, 0.1, 0.04, 0.01, 0];
const AF_FACET = [1, 0.45, 0];
// Kanat benzeri yüzey: istasyonlar {s (açıklık), le, c, y (dikey kayma), t (kalınlık oranı)}; map(s, kalınlık, z) → [x,y,z]
function airfoilSurface(st, map, facet = false) {
  const af = facet ? AF_FACET : AF, rings = [];
  for (const q of st) {
    const r = [];
    for (let i = 0; i < af.length; i++) { const xc = af[i], z = q.le + xc * q.c, th = (facet ? (xc > 0 && xc < 1 ? 0.5 : 0) : naca(xc)) * q.t * q.c; r.push(...map(q.s, q.y + th, z)); }
    for (let i = af.length - 2; i >= 1; i--) { const xc = af[i], z = q.le + xc * q.c, th = (facet ? 0.35 : naca(xc)) * q.t * q.c; r.push(...map(q.s, q.y - th, z)); }
    rings.push(r);
  }
  return loft(rings, af.length * 2 - 2, false, true, facet);
}
const mirrorX = (g) => { const m = g.clone(); m.scale(-1, 1, 1); if (m.index) { const a = m.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } m.index.needsUpdate = true; } else { const p = m.attributes.position, n = m.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const at of [p, n]) { if (!at) continue; for (let c = 0; c < at.itemSize; c++) { const t = at.array[(i + 1) * at.itemSize + c]; at.array[(i + 1) * at.itemSize + c] = at.array[(i + 2) * at.itemSize + c]; at.array[(i + 2) * at.itemSize + c] = t; } } } m.computeVertexNormals(); return m; };

// ================= Savaş uçağı üreticisi (v2) =================
export function buildWarplane(sp, T) {
  const L = T.len, span = T.span, R = sp.R, wx = sp.wx || 1.2, hy = sp.hy || 0.92;
  const type = sp.fus || (sp.flat ? 'stealth' : sp.prop ? 'ww2' : sp.bomber ? 'bomber' : 'round');
  const facet = !!sp.facet, skin = [], dark = [], glass = [], parts = new THREE.Group(), extra = new THREE.Group();
  const M = facet ? 4 : 28;
  // ---------- gövde kesitleri
  const tn = sp.nose ?? 0.28, tt = 1 - (sp.tailLen ?? (type === 'ww2' ? 0.42 : 0.24)), tailR = sp.tailR ?? (type === 'ww2' ? 0.12 : type === 'bomber' ? 0.28 : 0.62);
  const openNose = sp.intake === 'nose' || sp.prop, tcp = sp.cockpitT ?? (sp.prop ? 0.44 : Math.min(0.42, tn * 0.85 + 0.06));
  const K = 34, stations = [];
  for (let k = 0; k < K; k++) {
    const t = k === K - 1 ? 1 : Math.pow(k / (K - 1), 1.35);
    let s = t < tn ? (openNose ? 0.66 + 0.34 * Math.sqrt(t / tn) : Math.sqrt(Math.max(0, 1 - (1 - t / tn) ** 2))) : 1;
    if (t > tt) s *= 1 - (1 - tailR) * Math.pow((t - tt) / (1 - tt), type === 'ww2' ? 1.1 : 1.5);
    if (k === 0 && !openNose) s = 0.02;
    let w = 2 * R * wx * s, ht = R * hy * s, hb = R * hy * s, yc = 0, nx = 2.1, ny = 2.1;
    if (t < tn && !sp.prop) yc = -R * 0.18 * (1 - t / tn) ** 1.5; // burun hafif aşağıda
    if (type === 'twin') { const b = smooth(0.38, 0.62, t); w *= 1 + 0.32 * b; ht *= 1 - 0.2 * b; hb *= 1 - 0.12 * b; nx = 2.1 + 1.2 * b; ny = 2.1 + 0.6 * b; }
    if (type === 'stealth') { nx = 2.5; ny = 1.25; w *= 1 + 0.12 * smooth(0.2, 0.5, t); ht *= 0.95; hb *= 0.85; }
    if (type === 'sr71') { const b = smooth(0.05, 0.35, t) * (1 - smooth(0.55, 0.85, t)); w *= 1 + 2.2 * b; ht *= 1 - 0.35 * b; hb *= 1 - 0.45 * b; nx = 2.2; ny = 1.1 + 0.9 * (1 - b); }
    if (type === 'ww2') { if (t < 0.18) { w = 2 * R * wx * (0.72 + 0.28 * Math.sqrt(t / 0.18)); ht = hb = R * hy * (0.72 + 0.28 * Math.sqrt(t / 0.18)); } if (t > 0.5) { hb *= 1 - 0.25 * smooth(0.5, 1, t); ht *= 1 + 0.35 * smooth(0.6, 1, t) * (1 - t); } }
    if (type === 'bomber') { nx = 2; ny = 2.2; }
    if (sp.blend) { const b = smooth(0.25, 0.45, t) * (1 - smooth(0.7, 0.9, t)); w *= 1 + sp.blend * b; ht *= 1 - 0.15 * b; }
    // kokpit tümseği ve sırt
    ht += R * (sp.bomber ? 0.08 : 0.22) * Math.exp(-(((t - tcp) / 0.09) ** 2)) * s;
    if (sp.spine) ht += R * 0.22 * smooth(tcp, tcp + 0.12, t) * (1 - smooth(0.72, 0.92, t));
    stations.push({ t, z: -L / 2 + t * L, w: Math.max(0.02, w), ht: Math.max(0.01, ht), hb: Math.max(0.01, hb), yc, nx, ny });
  }
  const fusRings = stations.map((q) => sring(q.w, q.ht, q.hb, q.yc, q.z, facet ? 1 : q.nx, facet ? 1 : q.ny, M));
  skin.push(loft(fusRings, M, !openNose, false, facet));
  const stAt = (z) => { let a = stations[0], b = stations[stations.length - 1]; for (let i = 1; i < stations.length; i++) if (stations[i].z >= z) { a = stations[i - 1]; b = stations[i]; break; } const f = (z - a.z) / Math.max(1e-6, b.z - a.z); const L2 = (p) => a[p] + (b[p] - a[p]) * f; return { w: L2('w'), ht: L2('ht'), hb: L2('hb'), yc: L2('yc') }; };
  const topAt = (z) => { const q = stAt(z); return q.yc + q.ht; };
  if (openNose && !sp.prop) { const d = new THREE.CircleGeometry(R * wx * 0.6, 20); d.scale(1, hy / wx, 1); d.rotateY(Math.PI); d.translate(0, stations[0].yc, -L / 2 + 0.05); dark.push(d);
    if (sp.cone) { const c = new THREE.ConeGeometry(R * 0.34, R * 1.4, 16); c.rotateX(-Math.PI / 2); c.translate(0, stations[0].yc, -L / 2 - R * 0.3); skin.push(c); } }
  // ---------- kanopi (damla)
  if (sp.cockpit !== false) {
    const cl = sp.bomber ? L * 0.05 : L * (sp.canopyL ?? (sp.prop ? 0.2 : 0.17)), cz = -L / 2 + tcp * L;
    const Wc = Math.min(R * wx * 0.5, R * 0.62) * (sp.bomber ? 1.1 : 1), Hc = R * (sp.bomber ? 0.3 : 0.5);
    const rings = [], NC = 12, MC = 16;
    for (let i = 0; i <= NC; i++) { const u = i / NC, uu = u < 0.4 ? (u / 0.4) * 0.5 : 0.5 + (u - 0.4) / 0.6 * 0.5, f = Math.pow(Math.sin(Math.PI * uu), 0.55);
      const z = cz - cl / 2 + u * cl, base = topAt(z) - Hc * 0.25; rings.push(sring(Math.max(0.02, Wc * 2 * f), Math.max(0.01, Hc * f), Math.max(0.01, Hc * 0.3 * f), base, z, 2.2, 2, MC)); }
    glass.push(loft(rings, MC, true, true));
    if (!sp.bomber) { // çerçeve
      const fr = new THREE.TorusGeometry(Wc * 0.98, 0.05, 6, 20, Math.PI); fr.scale(1, Hc / Wc * 1.05, 1); fr.translate(0, topAt(cz - cl * 0.12) - Hc * 0.25, cz - cl * 0.12); dark.push(fr);
      if (sp.canopyL > 0.2) { const f2 = fr.clone(); f2.translate(0, 0, cl * 0.3); dark.push(f2); } }
    T.cockpit = [0, topAt(cz) + Hc * 0.35, cz - cl * 0.05];
  }
  // ---------- kanat
  const [sw, rc, tc, wz, wy] = sp.wing, x0 = R * wx * 0.2, x1 = span / 2, rootLE = wz * L - rc / 2;
  const crank = sp.crank, dih = (sp.dih || 0) * D2R, dih2 = (sp.dih2 ?? sp.dih ?? 0) * D2R, tw = sp.tw ?? (sp.bomber ? 0.11 : sp.prop || sp.straight ? 0.13 : 0.05);
  const xc = crank ? x0 + crank[0] * (x1 - x0) : x1;
  const leAt = (x) => { x = Math.abs(x); if (sp.ell) { const q = rootLE + rc * 0.25 + Math.tan(sw * D2R) * (x - x0); return q - chordAt(x) * 0.25; } return rootLE + Math.tan(sw * D2R) * (Math.min(x, xc) - x0) + (crank ? Math.tan(crank[1] * D2R) * Math.max(0, x - xc) : 0); };
  const tipLE = (() => { const x = x1; return sp.ell ? null : rootLE + Math.tan(sw * D2R) * (Math.min(x, xc) - x0) + (crank ? Math.tan(crank[1] * D2R) * Math.max(0, x - xc) : 0); })();
  function chordAt(x) { x = Math.abs(x); if (sp.ell) { const f = (x - x0) / (x1 - x0); return Math.max(rc * 0.18, rc * Math.sqrt(Math.max(0, 1 - f * f))); } const te = rootLE + rc + (tipLE + tc - rootLE - rc) * (x - x0) / (x1 - x0); return te - leAt(x); }
  const yAt = (x) => { x = Math.abs(x); return wy + Math.tan(dih) * (Math.min(x, xc) - x0) + Math.tan(dih2) * Math.max(0, x - xc); };
  if (sp.flyingWing) {
    // B-2: testere dişli arka kenar, kalın merkez gövde
    const teZ = [[0, 0.5], [0.2, 0.3], [0.38, 0.47], [0.56, 0.28], [0.78, 0.36], [1, 0.25]].map(([f, zz]) => [f, zz * L]);
    const teAt = (f) => { for (let i = 1; i < teZ.length; i++) if (f <= teZ[i][0]) { const [fa, za] = teZ[i - 1], [fb, zb] = teZ[i]; return za + (zb - za) * (f - fa) / (fb - fa); } return teZ[teZ.length - 1][1]; };
    const st = []; for (let i = 0; i <= 24; i++) { const f = i / 24, x = f * x1, le = -L / 2 + Math.tan(sw * D2R) * x; st.push({ s: x, le, c: Math.max(0.5, teAt(f) - le), y: 0, t: 0.14 - 0.09 * smooth(0, 0.35, f) }); }
    const g = airfoilSurface(st, (s, y, z) => [s, y, z]); skin.push(g, mirrorX(g));
    for (const sd of [-1, 1]) { const ig = new THREE.BoxGeometry(2.6, 0.5, 2.2); ig.translate(sd * 3.2, 1.35, -L * 0.18); dark.push(ig); }
  } else {
    const st = [], NS = sp.ell ? 14 : crank ? 10 : 8;
    for (let i = 0; i <= NS; i++) { const x = x0 + (x1 - x0) * (sp.ell ? Math.sin(i / NS * Math.PI / 2) : i / NS); st.push({ s: x, le: leAt(x), c: Math.max(0.15, chordAt(x)), y: yAt(x), t: tw * (1 - 0.35 * (x - x0) / (x1 - x0)) }); }
    const g = airfoilSurface(st, (s, y, z) => [s, y, z], facet); skin.push(g, mirrorX(g));
  }
  if (sp.lex) { const st = []; const lz0 = rootLE - L * (sp.lexL ?? 0.17), ex = stAt(rootLE).w / 2 * 0.92; for (let i = 0; i <= 4; i++) { const f = i / 4, x = ex * 0.85 + f * (ex * 0.15 + R * wx * (sp.lexW ?? 0.75)); st.push({ s: x, le: lz0 + (rootLE + rc * 0.15 - lz0) * Math.pow(f, 0.8), c: Math.max(0.1, (rootLE + rc * 0.6 - lz0) * (1 - f) + 0.3), y: wy + 0.04, t: 0.03 }); } const g = airfoilSurface(st, (s, y, z) => [s, y, z]); skin.push(g, mirrorX(g)); }
  // ---------- yatay kuyruk ve kanard
  const hsurf = (hs, hrc, htc, hsw, z0, y0, hd, thick) => { const st = [], a = R * wx * 0.35, b = hs / 2; for (let i = 0; i <= 5; i++) { const x = a + (b - a) * i / 5, le = z0 - hrc / 2 + Math.tan(hsw * D2R) * (x - a); st.push({ s: x, le, c: hrc + (htc - hrc) * i / 5, y: y0 + Math.tan(hd * D2R) * (x - a), t: thick }); } const g = airfoilSurface(st, (s, y, z) => [s, y, z], facet); skin.push(g, mirrorX(g)); };
  if (sp.ht) { const [hs, hrc, htc, hsw, hz, hY = 0] = sp.ht; hsurf(hs, hrc, htc, hsw, hz * L, hY - 0.05, sp.hdih || 0, 0.06); }
  if (sp.can) { const [cs, cc, cz] = sp.can; hsurf(cs, cc, cc * 0.4, 45, cz * L, R * 0.2, sp.cdih ?? 0, 0.05); }
  // ---------- dikey kuyruk(lar)
  if (sp.vt && sp.vt[0] > 0) {
    const [n, h, frc, ftc, fsw, cant, fx, fz = 0.32] = sp.vt, zLE = Math.min(L / 2 - frc - 0.1, fz * L);
    for (let i = 0; i < n; i++) {
      const sd = n === 1 ? 0 : (i ? 1 : -1), q = stAt(zLE + frc * 0.5), rel = Math.min(0.98, fx / Math.max(0.1, q.w / 2)), base = q.yc + q.ht * Math.pow(Math.max(0, 1 - Math.pow(rel, 2.2)), 0.45) - 0.12 + (sp.finY || 0), st = [];
      for (let j = 0; j <= 5; j++) { const hh = h * j / 5; st.push({ s: hh, le: zLE + Math.tan(fsw * D2R) * hh, c: frc + (ftc - frc) * j / 5, y: 0, t: 0.07 }); }
      const ca = -sd * cant * D2R, cs = Math.cos(ca), sn = Math.sin(ca);
      skin.push(airfoilSurface(st, (s, th, z) => { const lx = th, ly = s; return [sd * fx + lx * cs - ly * sn, base + lx * sn + ly * cs, z]; }, facet));
    }
  }
  if (sp.ventral) for (const sd of [-1, 1]) { const st = []; const z0 = L * 0.22, h = R * 0.75; for (let j = 0; j <= 3; j++) { const hh = h * j / 3; st.push({ s: hh, le: z0 + hh * 0.6, c: L * 0.09 * (1 - j / 4), y: 0, t: 0.06 }); }
    const ca = sd * 20 * D2R, cs = Math.cos(ca), sn = Math.sin(ca), bx = sd * R * wx * 0.55, by = -R * hy * 0.75;
    skin.push(airfoilSurface(st, (s, th, z) => { const lx = th, ly = -s; return [bx + lx * cs - ly * sn, by + lx * sn + ly * cs, z]; })); }
  // ---------- motor nasselleri (geniş aralıklı ikiz motor) ve hava girişleri
  const abList = [], glowList = [];
  const nozzle = (x, y, z, r, len = 1.3) => {
    if (sp.sqNoz) { const b = new THREE.BoxGeometry(r * 2.1, r * 1.3, len); b.translate(x, y, z); dark.push(b); const f = new THREE.PlaneGeometry(r * 1.8, r * 1.05); f.translate(x, y, z + len / 2 + 0.01); glowList.push([x, y, z + len * 0.45, r * 0.6]); if (T.ab) abList.push([x, y, z + len / 2, r * 0.8]); return; }
    const nz = new THREE.CylinderGeometry(r * 0.92, r, len, 20, 1, true); nz.rotateX(Math.PI / 2); nz.translate(x, y, z); dark.push(nz);
    const ring2 = new THREE.TorusGeometry(r * 0.96, r * 0.06, 6, 20); ring2.translate(x, y, z + len / 2); dark.push(ring2);
    const inner = new THREE.CircleGeometry(r * 0.85, 16); inner.translate(x, y, z + len * 0.25); dark.push(inner);
    glowList.push([x, y, z + len * 0.28, r * 0.8]); if (T.ab) abList.push([x, y, z + len / 2, r]);
  };
  const duct = (x, y, w, h, z0, z1, rake = 0.3, n = 3.4, taper = 0.85) => { // önden arkaya kutu kanal
    const rings = [], NN = 8; for (let i = 0; i <= NN; i++) { const u = i / NN, f = 1 - (1 - taper) * u, z = z0 + (z1 - z0) * u; rings.push(sring(w * f, h / 2 * f, h / 2 * f, y, z, n, n, 20, x)); }
    // ağız eğimi: ilk halkanın alt noktalarını öne çek
    const r0 = rings[0]; for (let i = 0; i < 20; i++) { const yy = r0[i * 3 + 1] - y; r0[i * 3 + 2] -= (yy < 0 ? -yy : 0) * rake; }
    skin.push(loft(rings, 20)); const f = new THREE.PlaneGeometry(w * 0.86, h * 0.86); f.rotateY(Math.PI); f.translate(x, y, z0 + 0.06); dark.push(f);
  };
  if (sp.nac) { const [dx, dy, nw, nh, z0f, z1f] = sp.nac; for (const sd of [-1, 1]) duct(sd * dx, dy, nw, nh, z0f * L, L / 2 - 0.2, 0.35, 3.2, 0.9); }
  if (sp.intake === 'side' && !sp.nac) for (const sd of [-1, 1]) { const q = stAt(-L * 0.12); duct(sd * (q.w / 2 + R * 0.12), -R * 0.12, R * 0.62, R * 0.95, -L * 0.2, L * 0.12, 0.25, 3.6, 0.7); }
  if (sp.intake === 'chin') duct(0, -R * hy * 0.85, R * 1.25, R * 0.7, -L * 0.17, L * 0.12, 0.45, 3.2, 0.6);
  if (sp.eng) { const [n, r, sxx = 0] = sp.eng; for (let i = 0; i < n; i++) nozzle(n === 1 ? 0 : (i ? sxx : -sxx), sp.nac ? sp.nac[1] : 0, L / 2 + 0.25, r); }
  if (sp.boom) { const c = new THREE.ConeGeometry(R * 0.42, L * 0.12, 14); c.rotateX(Math.PI / 2); c.translate(0, 0, L / 2 + L * 0.03); skin.push(c); }
  // ---------- motor kapsülleri (bombardıman, A-10, SR-71, Su-25)
  for (const pod of sp.pods || []) {
    const [px, py, pr, plen, noz = 0, pz] = pod;
    for (const sd of [-1, 1]) {
      const x = sd * px, z = pz !== undefined ? pz * L : leAt(px) - plen * 0.15, yy = (sp.flyingWing ? 0 : yAt(px)) + py, rings = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8, f = u < 0.15 ? 0.85 + u : u > 0.75 ? 1 - (u - 0.75) * 1.2 : 1; rings.push(sring(pr * 2 * f, pr * f, pr * f, yy, z + plen * u, 2, 2, 18, x)); }
      skin.push(loft(rings, 18));
      const front = new THREE.CircleGeometry(pr * 0.82, 16); front.rotateY(Math.PI); front.translate(x, yy, z + 0.02); dark.push(front);
      if (sp.spike) { const sk = new THREE.ConeGeometry(pr * 0.62, pr * 2.6, 16); sk.rotateX(-Math.PI / 2); sk.translate(x, yy, z - pr * 1.0); skin.push(sk); }
      if (noz) nozzle(x, yy, z + plen + 0.2, pr * 0.72, 0.9);
    }
  }
  // ---------- ayrıntılar
  if (sp.probe) { const p = new THREE.CylinderGeometry(0.05, 0.07, L * 0.12, 6); p.rotateX(Math.PI / 2); p.translate(R * wx * 0.45, topAt(-L * 0.35) + 0.1, -L * 0.42); dark.push(p); }
  if (!sp.prop && !openNose && !sp.flyingWing) { const p = new THREE.CylinderGeometry(0.025, 0.04, L * 0.06, 6); p.rotateX(Math.PI / 2); p.translate(0, stations[0].yc, -L / 2 - L * 0.025); dark.push(p); }
  if (sp.gun) { const g = new THREE.CylinderGeometry(0.12, 0.14, L * 0.1, 10); g.rotateX(Math.PI / 2); g.translate(0, -R * 0.35, -L / 2 - L * 0.04); dark.push(g); }
  if (sp.scoop) { duct(0, -R * hy * 1.05, R * 0.9, R * 0.55, -L * 0.02, L * 0.2, 0.2, 3, 0.75); }
  if (sp.prop) for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const e = new THREE.BoxGeometry(0.08, 0.1, 0.16); e.translate(sd * R * wx * 0.86, R * 0.1, -L / 2 + L * (0.06 + i * 0.022)); dark.push(e); }
  if (sp.tipMsl) for (const sd of [-1, 1]) { const m = new THREE.CylinderGeometry(0.07, 0.07, 2.9, 8); m.rotateX(Math.PI / 2); m.translate(sd * (x1 + 0.08), yAt(x1), leAt(x1) + 0.4); skin.push(m); }
  // ---------- pervane
  if (sp.prop) {
    const spn = new THREE.ConeGeometry(R * 0.34, R * 1.0, 18); spn.rotateX(-Math.PI / 2); spn.translate(0, 0, -L / 2 - R * 0.4); dark.push(spn);
    const pg = new THREE.Group(); pg.name = 'prop'; pg.position.set(0, 0, -L / 2 - 0.3);
    pg.add(new THREE.Mesh(new THREE.CircleGeometry(span * 0.16, 32), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide })));
    for (let i = 0; i < (sp.blades || 3); i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.2, span * 0.16, 0.05), new THREE.MeshStandardMaterial({ color: 0x1d1d1d, transparent: true, opacity: 0.5 })); bl.geometry.translate(0, span * 0.08, 0); bl.rotation.z = i * Math.PI * 2 / (sp.blades || 3); pg.add(bl); }
    extra.add(pg);
  }
  // ---------- iniş takımı
  const gear = new THREE.Group(); gear.name = 'gear';
  const bottom = Math.min(...stations.map((q) => q.yc - q.hb)), wr = Math.max(0.3, L * 0.022), legTop = sp.flyingWing ? -0.6 : Math.max(bottom * 0.6, -R * 0.6);
  const lg = sp.prop ? R * 1.6 : R * 0.75 + 0.55 + (sp.bomber ? 0.9 : 0);
  const gearPts = sp.prop ? [[span * 0.17, -L * 0.2, lg], [-span * 0.17, -L * 0.2, lg], [0, L * 0.45, lg * 0.35]]
    : [[0, -L * 0.3, lg], [Math.max(R * 1.15, span * 0.09), L * 0.06, lg], [-Math.max(R * 1.15, span * 0.09), L * 0.06, lg]];
  for (const [x, z, l] of gearPts) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08 + L * 0.002, 0.1 + L * 0.002, l, 8), darkMat); leg.position.set(x, legTop - l / 2, z); gear.add(leg);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, wr * 0.7, 18), tireMat); wh.rotation.z = Math.PI / 2; wh.position.set(x, legTop - l, z); gear.add(wh);
  }
  T.gearH = -(legTop - lg - wr); if (sp.prop) T.tail = 16;
  extra.add(gear);
  // ---------- silah askı noktaları
  const pylons = T.pyl || 0, perSide = Math.ceil(pylons / 2);
  for (let i = 0; i < pylons; i++) {
    const k = Math.floor(i / 2), sd = i % 2 ? -1 : 1, ax = R * wx + 0.6 + (x1 - R * wx - 0.9) * (k + 0.5) / perSide, x = sd * ax;
    const z = leAt(ax) + chordAt(ax) * 0.35, y = yAt(ax) - chordAt(ax) * tw * 0.4 - 0.38;
    const m = new THREE.Group(); m.name = 'pyl_m_' + i;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.0, 8), weaponMat); body.rotation.x = Math.PI / 2; m.add(body);
    const tipC = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 8), weaponMat); tipC.rotation.x = -Math.PI / 2; tipC.position.z = -1.65; m.add(tipC);
    for (let f = 0; f < 4; f++) { const fn = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.32, 0.3), weaponMat); fn.position.set(Math.sin(f * Math.PI / 2) * 0.13, Math.cos(f * Math.PI / 2) * 0.13, 1.35); fn.rotation.z = f * Math.PI / 2; m.add(fn); }
    m.position.set(x, y, z); extra.add(m);
    const py = new THREE.BoxGeometry(0.16, 0.36, Math.min(2.2, chordAt(ax) * 0.55)); py.translate(x, y + 0.24, z); skin.push(py);
    const b = new THREE.Group(); b.name = 'pyl_b_' + i;
    const bb = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 2.4, 6, 12), bombMat); bb.rotation.x = Math.PI / 2; b.add(bb);
    for (let f = 0; f < 4; f++) { const fn = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.42, 0.38), bombMat); fn.position.set(Math.sin(f * Math.PI / 2) * 0.2, Math.cos(f * Math.PI / 2) * 0.2, 1.35); fn.rotation.z = f * Math.PI / 2; b.add(fn); }
    b.position.set(x, y - 0.1, z); extra.add(b);
  }
  // ---------- ulusal armalar
  const nat = NATION[T.id];
  if (nat) {
    const im = insignia(nat), ws = Math.min(span * 0.11, sp.bomber ? 3.2 : 2.0), wxp = span * (sp.flyingWing ? 0.36 : 0.33);
    for (const sd of [-1, 1]) {
      const g = new THREE.PlaneGeometry(ws, ws); g.rotateX(-Math.PI / 2);
      const zc = sp.flyingWing ? -L / 2 + Math.tan(sw * D2R) * wxp + 4 : leAt(wxp) + chordAt(wxp) * 0.45;
      const yy = sp.flyingWing ? 0.55 : yAt(wxp) + chordAt(wxp) * tw * 0.5 + 0.03;
      const m = new THREE.Mesh(g, im); m.position.set(sd * wxp, yy, zc); m.renderOrder = 2; extra.add(m);
      if (!sp.flyingWing) { const q = stAt(L * 0.24), fs = Math.min(R * 1.0, 1.6), fg = new THREE.PlaneGeometry(fs, fs); fg.rotateY(sd * Math.PI / 2);
        const f = new THREE.Mesh(fg, im); f.position.set(sd * (q.w / 2 * (type === 'stealth' ? 0.92 : 0.99) + 0.04), q.yc + 0.05, L * 0.24); f.renderOrder = 2; extra.add(f); }
    }
  }
  // ---------- seyir ışıkları
  for (const sd of [-1, 1]) { const nl = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.09, L * 0.006), 8, 6), new THREE.MeshBasicMaterial({ color: sd > 0 ? 0x22ff44 : 0xff2222 })); nl.position.set(sd * x1, sp.flyingWing ? 0.1 : yAt(x1) + 0.05, sp.flyingWing ? -L / 2 + Math.tan(sw * D2R) * x1 + 1 : leAt(x1) + chordAt(x1) * 0.5); extra.add(nl); }
  // ---------- birleştir
  const sm = skinMat(); sm.side = THREE.DoubleSide; if (facet) sm.flatShading = true;
  const merge = (list, mat, tag) => { for (const g of list) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; if (tag) m.userData.skin = true; parts.add(m); } };
  merge(skin, sm, true); merge(dark, darkMatD); merge(glass, sp.bomber ? bomberGlass : GOLD[T.id] ? goldGlass : glassMat);
  for (const [x, y, z, r] of glowList) { const gm = new THREE.Mesh(new THREE.CircleGeometry(r, 18), glowMat()); gm.position.set(x, y, z); gm.name = 'glow'; extra.add(gm); }
  for (const [x, y, z, r] of abList) { const ab = new THREE.Mesh(new THREE.ConeGeometry(r * 0.9, r * 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); ab.rotation.x = -Math.PI / 2; ab.position.set(x, y, z + r * 4.5); ab.name = 'ab'; extra.add(ab); }
  extra.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const root = new THREE.Group(); root.add(parts, extra);
  const box = new THREE.Box3().setFromObject(parts), size = box.getSize(new THREE.Vector3());
  T.mspan = size.x; T.mheight = size.y + T.gearH * 0.5;
  root.userData.loaded = true; root.userData.procedural = true;
  return root;
}
