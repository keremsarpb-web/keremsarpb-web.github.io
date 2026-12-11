// Gökyüzü NYC – parametrik savaş uçağı modeli üreticisi
// Burun -Z, kuyruk +Z, yukarı +Y, sağ +X. Tüm parçalar uçağın yerel uzayında üretilir (kaplama deseni tutarlı olsun diye).
import * as THREE from 'three';
const D2R = Math.PI / 180;

export const skinMat = () => new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.5 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x2f3337, metalness: 0.6, roughness: 0.4 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9a8550, metalness: 0.85, roughness: 0.06, transparent: true, opacity: 0.78 });
const bomberGlass = new THREE.MeshPhysicalMaterial({ color: 0x1c2833, metalness: 0.7, roughness: 0.08 });
const weaponMat = new THREE.MeshStandardMaterial({ color: 0xe4e4de, roughness: 0.5, metalness: 0.2 });
const bombMat = new THREE.MeshStandardMaterial({ color: 0x5a6148, roughness: 0.6, metalness: 0.2 });
const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 });

// Kanat/kuyruk planformu: [sweep°, kök veteri, uç veteri] → yatay levha
function planform(x0, x1, rootLE, sweep, rc, tc, thick, y) {
  const tipLE = rootLE + Math.tan(sweep * D2R) * (x1 - x0);
  const pts = [[x0, rootLE], [x1, tipLE], [x1, tipLE + tc], [x0, rootLE + rc], [-x0, rootLE + rc], [-x1, tipLE + tc], [-x1, tipLE], [-x0, rootLE]];
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: thick, bevelEnabled: false });
  g.rotateX(Math.PI / 2); g.translate(0, y + thick / 2, 0);
  return g;
}
// Dikey kuyruk: z boyunca kök, h yüksekliğinde uç
function fin(zRootLE, rc, tc, h, sweep, thick) {
  const tipLE = zRootLE + Math.tan(sweep * D2R) * h;
  const s = new THREE.Shape([[zRootLE, 0], [tipLE, h], [tipLE + tc, h], [zRootLE + rc, 0]].map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  g.rotateY(Math.PI / 2); g.translate(-thick / 2, 0, 0);
  return g;
}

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

export function buildWarplane(sp, T) {
  const L = T.len, span = T.span, R = sp.R, wx = sp.wx || 1.2, flat = !!sp.flat;
  const skin = [], dark = [], glass = [], parts = new THREE.Group();
  // ---- gövde
  const noseLen = L * (sp.nose ?? 0.28), tailLen = L * 0.22, open = sp.intake === 'nose' || sp.prop;
  const prof = [];
  if (!open) prof.push(new THREE.Vector2(0.001, L / 2));
  for (let i = open ? 0 : 1; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(R * (open ? 0.62 + 0.38 * Math.sqrt(t) : Math.sqrt(1 - (1 - t) ** 2)), L / 2 - t * noseLen)); }
  prof.push(new THREE.Vector2(R, -L / 2 + tailLen));
  prof.push(new THREE.Vector2(R * (sp.tailR ?? 0.62), -L / 2));
  const fus = new THREE.LatheGeometry(prof, flat ? 6 : 22);
  if (flat) fus.rotateY(Math.PI / 6);
  fus.rotateX(-Math.PI / 2); fus.scale(wx, sp.hy || 0.92, 1);
  skin.push(fus);
  if (open) { const d = new THREE.CircleGeometry(R * 0.6 * wx * 0.9, 16); d.translate(0, 0, -L / 2 - 0.02); d.rotateY(Math.PI); dark.push(d); }
  if (sp.intake === 'nose' && !sp.prop && sp.cone) { const c = new THREE.ConeGeometry(R * 0.32, R * 1.3, 14); c.rotateX(-Math.PI / 2); c.translate(0, 0, -L / 2 - R * 0.4); skin.push(c); }
  // ---- kokpit
  if (sp.cockpit !== false) {
    const cl = sp.bomber ? L * 0.035 : L * 0.14, cz = sp.prop ? -L * 0.02 : -L / 2 + noseLen * (sp.bomber ? 0.55 : 0.95) + cl * 0.3;
    const cg = new THREE.SphereGeometry(1, 20, 12); cg.scale(R * (sp.bomber ? 0.6 : 0.5) * Math.min(wx, 1.3), R * (sp.bomber ? 0.4 : 0.55), cl);
    cg.translate(0, R * (sp.bomber ? 0.45 : 0.72) * (sp.hy || 0.92), cz); glass.push(cg);
    if (!sp.bomber) { const top = R * 0.72 * (sp.hy || 0.92) + R * 0.55;
      const bar = new THREE.BoxGeometry(0.07, 0.07, cl * 1.7); bar.translate(0, top - 0.02, cz); dark.push(bar);
      const bow = new THREE.TorusGeometry(R * 0.5 * Math.min(wx, 1.3), 0.05, 6, 16, Math.PI); bow.scale(1, 1.1, 1); bow.translate(0, R * 0.72 * (sp.hy || 0.92), cz + cl * 0.35); dark.push(bow);
      const bow2 = new THREE.TorusGeometry(R * 0.5 * Math.min(wx, 1.3) * 0.9, 0.05, 6, 16, Math.PI); bow2.translate(0, R * 0.72 * (sp.hy || 0.92), cz - cl * 0.45); dark.push(bow2); }
    T.cockpit = [0, R * (sp.bomber ? 0.45 : 0.72) * (sp.hy || 0.92) + R * 0.2, cz - (sp.bomber ? 0 : cl * 0.15)];
  }
  // ---- kanat
  const [sw, rc, tc, wz, wy] = sp.wing;
  const wingThick = Math.max(0.14, rc * (sp.bomber ? 0.08 : 0.05));
  const rootLE = wz * L - rc / 2, x0 = R * 0.5;
  skin.push(planform(x0, span / 2, rootLE, sw, rc, tc, wingThick, wy));
  const wingLE = (x) => rootLE + Math.tan(sw * D2R) * (Math.abs(x) - x0);
  const chordAt = (x) => rc + (tc - rc) * (Math.abs(x) - x0) / (span / 2 - x0);
  if (sp.lex) { skin.push(planform(R * 0.4, R * 1.45, rootLE - L * 0.16, 72, L * 0.18, 0.4, 0.1, wy + 0.05)); }
  // ---- yatay kuyruk
  if (sp.ht) { const [hs, hrc, htc, hsw, hz, hy = 0] = sp.ht; skin.push(planform(R * 0.45, hs / 2, hz * L - hrc / 2, hsw, hrc, htc, Math.max(0.1, hrc * 0.05), hy - 0.1)); }
  // ---- kanard
  if (sp.can) { const [cs, cc, cz] = sp.can; skin.push(planform(R * 0.6, cs / 2, cz * L - cc / 2, 45, cc, cc * 0.4, 0.09, R * 0.15)); }
  // ---- dikey kuyruk(lar)
  if (sp.vt && sp.vt[0] > 0) {
    const [n, h, frc, ftc, fsw, cant, fx, fz = 0.32] = sp.vt;
    const zLE = Math.min(L / 2 - frc - 0.1, fz * L);
    for (let i = 0; i < n; i++) {
      const s = n === 1 ? 0 : (i ? 1 : -1);
      const g = fin(zLE, frc, ftc, h, fsw, Math.max(0.1, frc * 0.04));
      g.rotateZ(-s * cant * D2R); g.translate(s * fx, R * 0.55 * (sp.hy || 0.92) + (sp.finY || 0), 0); skin.push(g);
    }
  }
  // ---- motorlar (kuyruk lülesi) ve art yakıcı alevi
  const abList = [], glowList = [];
  const nozzle = (x, y, z, r, len = 1.3) => {
    const n = new THREE.CylinderGeometry(r, r * 0.92, len, 18, 1, true); n.rotateX(Math.PI / 2); n.translate(x, y, z); dark.push(n);
    const inner = new THREE.CircleGeometry(r * 0.85, 16); inner.translate(x, y, z + len * 0.3); dark.push(inner);
    glowList.push([x, y, z + len * 0.28, r * 0.8]);
    if (T.ab) abList.push([x, y, z + len / 2, r]);
  };
  if (sp.eng) { const [n, r, sx = 0] = sp.eng; for (let i = 0; i < n; i++) nozzle(n === 1 ? 0 : (i ? sx : -sx), 0, L / 2 + 0.3, r); }
  // ---- motor kapsülleri (bombardıman, A-10, SR-71)
  for (const pod of sp.pods || []) {
    const [px, py, pr, plen, noz = 0, pz] = pod;
    for (const s of [-1, 1]) {
      const x = s * px, z = pz !== undefined ? pz * L : wingLE(px) - plen * 0.15;
      const c = new THREE.CylinderGeometry(pr, pr * 0.9, plen, 16); c.rotateX(Math.PI / 2); c.translate(x, wy + py, z + plen / 2); skin.push(c);
      const front = new THREE.CircleGeometry(pr * 0.8, 14); front.rotateY(Math.PI); front.translate(x, wy + py, z - 0.01); dark.push(front);
      if (sp.spike) { const sk = new THREE.ConeGeometry(pr * 0.6, pr * 2.6, 14); sk.rotateX(-Math.PI / 2); sk.translate(x, wy + py, z - pr * 1.1); skin.push(sk); }
      if (noz) nozzle(x, wy + py, z + plen + 0.3, pr * 0.8, 0.9);
    }
  }
  // ---- hava girişleri
  if (sp.intake === 'side') for (const s of [-1, 1]) { const b = new THREE.BoxGeometry(R * 0.55, R * 0.85, L * 0.24); b.translate(s * R * wx * 0.88, -R * 0.15, -L * 0.07); skin.push(b); const f = new THREE.PlaneGeometry(R * 0.5, R * 0.78); f.rotateY(Math.PI); f.translate(s * R * wx * 0.88, -R * 0.15, -L * 0.19 - 0.01); dark.push(f); }
  if (sp.intake === 'chin') { const b = new THREE.BoxGeometry(R * 1.3, R * 0.75, L * 0.26); b.translate(0, -R * 0.9, -L * 0.06); skin.push(b); const f = new THREE.PlaneGeometry(R * 1.15, R * 0.62); f.rotateY(Math.PI); f.translate(0, -R * 0.9, -L * 0.19 - 0.01); dark.push(f); }
  // ---- pervane (İkinci Dünya Savaşı)
  const extra = new THREE.Group();
  if (sp.prop) {
    const spn = new THREE.ConeGeometry(R * 0.32, R * 0.9, 16); spn.rotateX(-Math.PI / 2); spn.translate(0, 0, -L / 2 - R * 0.35); dark.push(spn);
    const pg = new THREE.Group(); pg.name = 'prop'; pg.position.set(0, 0, -L / 2 - 0.25);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(span * 0.16, 32), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })); pg.add(disc);
    for (let i = 0; i < (sp.blades || 3); i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, span * 0.16, 0.05), new THREE.MeshStandardMaterial({ color: 0x1d1d1d, transparent: true, opacity: 0.45 })); bl.geometry.translate(0, span * 0.08, 0); bl.rotation.z = i * Math.PI * 2 / (sp.blades || 3); pg.add(bl); }
    extra.add(pg);
  }
  // ---- iniş takımı
  const gear = new THREE.Group(); gear.name = 'gear';
  const wr = Math.max(0.28, L * 0.022), legTop = -R * 0.55, lg = sp.prop ? R * 1.6 : R * 0.75 + 0.55 + (sp.bomber ? 0.8 : 0);
  const gearPts = sp.prop ? [[span * 0.17, -L * 0.2, lg], [-span * 0.17, -L * 0.2, lg], [0, L * 0.45, lg * 0.35]]
    : [[0, -L * 0.3, lg], [Math.max(R * 1.15, span * 0.09), L * 0.06, lg], [-Math.max(R * 1.15, span * 0.09), L * 0.06, lg]];
  for (const [x, z, l] of gearPts) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08 + L * 0.002, 0.08 + L * 0.002, l, 6), darkMat); leg.position.set(x, legTop - l / 2, z); gear.add(leg);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, wr * 0.7, 16), tireMat); w.rotation.z = Math.PI / 2; w.position.set(x, legTop - l, z); gear.add(w);
  }
  T.gearH = -(legTop - lg - wr);
  if (sp.prop) T.tail = 16;
  extra.add(gear);
  // ---- silah askı noktaları (füze ve bomba; kaplamaya göre görünür)
  const pylons = T.pyl || 0, perSide = Math.ceil(pylons / 2);
  for (let i = 0; i < pylons; i++) {
    const k = Math.floor(i / 2), s = i % 2 ? -1 : 1;
    const x = s * (R * wx + 0.6 + (span / 2 - R * wx - 0.9) * (k + 0.5) / perSide);
    const z = wingLE(x) + chordAt(x) * 0.35, y = wy - 0.35;
    const m = new THREE.Group(); m.name = 'pyl_m_' + i;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.0, 8), weaponMat); body.rotation.x = Math.PI / 2; m.add(body);
    const tipC = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 8), weaponMat); tipC.rotation.x = -Math.PI / 2; tipC.position.z = -1.65; m.add(tipC);
    for (let f = 0; f < 4; f++) { const fn = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.32, 0.3), weaponMat); fn.position.set(Math.sin(f * Math.PI / 2) * 0.13, Math.cos(f * Math.PI / 2) * 0.13, 1.35); fn.rotation.z = f * Math.PI / 2; m.add(fn); }
    m.position.set(x, y, z); extra.add(m);
    const py = new THREE.BoxGeometry(0.16, 0.36, Math.min(2.2, chordAt(x) * 0.55)); py.translate(x, wy - 0.13, z); skin.push(py);
    const b = new THREE.Group(); b.name = 'pyl_b_' + i;
    const bb = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 2.4, 6, 12), bombMat); bb.rotation.x = Math.PI / 2; b.add(bb);
    for (let f = 0; f < 4; f++) { const fn = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.42, 0.38), bombMat); fn.position.set(Math.sin(f * Math.PI / 2) * 0.2, Math.cos(f * Math.PI / 2) * 0.2, 1.35); fn.rotation.z = f * Math.PI / 2; b.add(fn); }
    b.position.set(x, y - 0.1, z); extra.add(b);
  }
  // ---- ulusal armalar (kanat üstü ve gövde yanları)
  const nat = NATION[T.id];
  if (nat) {
    const im = insignia(nat), top = wy + wingThick / 2 + 0.015;
    const ws = Math.min(span * 0.11, sp.bomber ? 3.2 : 2.0), wxp = span * 0.33;
    for (const sd of [-1, 1]) {
      const g = new THREE.PlaneGeometry(ws, ws); g.rotateX(-Math.PI / 2); const zc = wingLE(wxp) + chordAt(wxp) * 0.5;
      const m = new THREE.Mesh(g, im); m.position.set(sd * wxp, top, zc); m.renderOrder = 2; extra.add(m);
      const fs = Math.min(R * 1.0, 1.6), fg = new THREE.PlaneGeometry(fs, fs); fg.rotateY(sd * Math.PI / 2);
      const f = new THREE.Mesh(fg, im); f.position.set(sd * (R * wx * (flat ? 0.88 : 0.97) + 0.03), R * 0.05, L * 0.24); f.renderOrder = 2; extra.add(f);
    }
  }
  // ---- seyir ışıkları
  for (const s of [-1, 1]) { const nl = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.09, L * 0.006), 8, 6), new THREE.MeshBasicMaterial({ color: s > 0 ? 0x22ff44 : 0xff2222 })); nl.position.set(s * span / 2, wy + 0.05, wingLE(span / 2) + tc * 0.5); extra.add(nl); }
  // ---- birleştir
  const merge = (list, mat, tag) => { for (const g of list) { if (g.index) { /* ok */ } const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; if (tag) m.userData.skin = true; parts.add(m); } };
  merge(skin, skinMat(), true); merge(dark, darkMat); merge(glass, sp.bomber ? bomberGlass : glassMat);
  for (const [x, y, z, r] of glowList) { const gm = new THREE.Mesh(new THREE.CircleGeometry(r, 18), glowMat()); gm.position.set(x, y, z); gm.name = 'glow'; extra.add(gm); }
  for (const [x, y, z, r] of abList) { const ab = new THREE.Mesh(new THREE.ConeGeometry(r * 0.9, r * 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); ab.rotation.x = -Math.PI / 2; ab.position.set(x, y, z + r * 4.5); ab.name = 'ab'; extra.add(ab); }
  extra.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  const root = new THREE.Group(); root.add(parts, extra);
  const box = new THREE.Box3().setFromObject(parts); const size = box.getSize(new THREE.Vector3());
  T.mspan = size.x; T.mheight = size.y + T.gearH * 0.5;
  root.userData.loaded = true; root.userData.procedural = true;
  return root;
}
