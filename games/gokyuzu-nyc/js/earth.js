// Gökyüzü NYC – Türkiye ve Avrupa: gerçek uydu görüntüsü + gerçek yükseklik ile akışlı karo arazi
// Uydu: Sentinel-2 cloudless by EOX (CC BY-NC-SA 4.0) · Yükseklik: AWS Terrain Tiles (Mapzen, açık veri)
import * as THREE from 'three';

const IMG = (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${z}/${y}/${x}.jpg`;
const DEM = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
export const EARTH_CREDIT = 'Uydu: Sentinel-2 cloudless – s2maps.eu, EOX IT Services GmbH (Copernicus Sentinel 2020 verisi) · Yükseklik: AWS Terrain Tiles (Mapzen)';
const R = 6371000, D2R = Math.PI / 180;
const MAXZ = 13, DEMZ = 12, SEG = 32, ROOTZ = 5;

export const MAPS = {
  turkiye: { name: 'Türkiye', lat0: 39.2, lon0: 32.0, bbox: [-12, 33, 46, 63] },
  avrupa: { name: 'Avrupa', lat0: 48.0, lon0: 9.0, bbox: [-12, 33, 46, 63] },
};
// [kod, ad, enlem, boylam, yön°, uzunluk m]
const AIRPORTS = [
  ['IST', 'İstanbul Havalimanı', 41.2620, 28.7420, 175, 3750], ['SAW', 'İstanbul Sabiha Gökçen', 40.8986, 29.3092, 57, 3000],
  ['ESB', 'Ankara Esenboğa', 40.1281, 32.9951, 32, 3750], ['ADB', 'İzmir Adnan Menderes', 38.2924, 27.1570, 160, 3240],
  ['AYT', 'Antalya', 36.9030, 30.7990, 180, 3400], ['TZX', 'Trabzon', 40.9951, 39.7897, 110, 2640], ['NAV', 'Kapadokya', 38.7719, 34.5345, 30, 3000],
  ['CDG', 'Paris Charles de Gaulle', 49.0097, 2.5479, 85, 4200], ['LHR', 'Londra Heathrow', 51.4700, -0.4543, 90, 3900],
  ['FCO', 'Roma Fiumicino', 41.8003, 12.2389, 165, 3900], ['ZRH', 'Zürih', 47.4647, 8.5492, 137, 3700], ['AMS', 'Amsterdam Schiphol', 52.3105, 4.7683, 183, 3800],
  ['MUC', 'Münih', 48.3538, 11.7861, 82, 4000], ['ATH', 'Atina', 37.9364, 23.9445, 35, 4000], ['BER', 'Berlin', 52.3667, 13.5033, 70, 3600],
];
const AIRSPAWN = [
  ['bogaz', 'Havada · İstanbul Boğazı', 41.02, 29.00, 450, 20], ['kapadokya', 'Havada · Kapadokya peribacaları', 38.62, 34.78, 1700, 60],
  ['agri', 'Havada · Ağrı Dağı (5137 m)', 39.62, 44.12, 5900, 70], ['antalya', 'Havada · Antalya kıyısı', 36.82, 30.55, 500, 90],
  ['ankara', 'Havada · Ankara', 39.85, 32.75, 1500, 30], ['kackar', 'Havada · Kaçkar Dağları', 40.75, 41.0, 4200, 60],
  ['alpler', 'Havada · Alpler, Matterhorn', 45.90, 7.55, 5200, 20], ['paris', 'Havada · Paris', 48.80, 2.22, 700, 45],
  ['londra', 'Havada · Londra, Thames', 51.50, 0.05, 500, 270], ['roma', 'Havada · Roma', 41.84, 12.40, 700, 45],
  ['norvec', 'Havada · Norveç fiyortları', 61.05, 6.40, 1600, 90], ['santorini', 'Havada · Santorini', 36.36, 25.30, 600, 40],
];

// Web Mercator karo matematiği
const tileX = (lon, z) => (lon + 180) / 360 * 2 ** z;
const tileY = (lat, z) => { const l = lat * D2R; return (1 - Math.log(Math.tan(l) + 1 / Math.cos(l)) / Math.PI) / 2 * 2 ** z; };
const lonOf = (x, z) => x / 2 ** z * 360 - 180;
const latOf = (y, z) => { const n = Math.PI - 2 * Math.PI * y / 2 ** z; return Math.atan(Math.sinh(n)) / D2R; };

export function buildEarth(scene, renderer, mapId = 'turkiye', onProgress = () => {}) {
  const map = MAPS[mapId] || MAPS.turkiye, lat0 = map.lat0 * D2R, lon0 = map.lon0 * D2R, cl = Math.cos(lat0);
  const proj = (lat, lon) => [(lon * D2R - lon0) * R * cl, -(lat * D2R - lat0) * R];
  const unproj = (x, z) => [(lat0 - z / R) / D2R, (lon0 + x / (R * cl)) / D2R];

  // ---- yükseklik karoları (önbellekli)
  const demCache = new Map(), demPending = new Map();
  const decodeCanvas = document.createElement('canvas'); decodeCanvas.width = decodeCanvas.height = 256; const dctx = decodeCanvas.getContext('2d', { willReadFrequently: true });
  let inflight = 0; const queue = [];
  const pump = () => { while (inflight < 10 && queue.length) { const job = queue.shift(); inflight++; job().finally(() => { inflight--; pump(); }); } };
  const loadImg = (url) => new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = url; });
  function getDEM(z, x, y) {
    const k = `${z}/${x}/${y}`; if (demCache.has(k)) return Promise.resolve(demCache.get(k));
    if (demPending.has(k)) return demPending.get(k);
    const p = new Promise((res) => { queue.push(() => loadImg(DEM(z, x, y)).then((im) => {
      dctx.drawImage(im, 0, 0); const d = dctx.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536);
      for (let i = 0; i < 65536; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
      demCache.set(k, h); res(h); }).catch(() => { const h = new Float32Array(65536); demCache.set(k, h); res(h); })); pump(); });
    demPending.set(k, p); return p;
  }
  const sampleDEM = (h, fx, fy) => { // fx, fy 0..1
    const x = Math.min(254.999, Math.max(0, fx * 255)), y = Math.min(254.999, Math.max(0, fy * 255)), ix = x | 0, iy = y | 0, tx = x - ix, ty = y - iy;
    const a = h[iy * 256 + ix], b = h[iy * 256 + ix + 1], c = h[(iy + 1) * 256 + ix], d = h[(iy + 1) * 256 + ix + 1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };

  // ---- arazi karoları
  const tiles = new Map(); // key → tile
  const mat = (tex) => { const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 }); return m; };
  const group = new THREE.Group(); scene.add(group);
  const texLoader = new THREE.TextureLoader(); texLoader.setCrossOrigin('anonymous');
  function tileKey(z, x, y) { return `${z}/${x}/${y}`; }
  function getTile(z, x, y) {
    const k = tileKey(z, x, y); let t = tiles.get(k);
    if (t) { t.used = frame; return t; }
    t = { z, x, y, k, ready: false, loading: false, mesh: null, h: null, used: frame };
    tiles.set(k, t); return t;
  }
  function loadTile(t) {
    if (t.loading || t.ready) return; t.loading = true;
    const dz = Math.min(t.z, DEMZ), f = 2 ** (t.z - dz), dx = Math.floor(t.x / f), dy = Math.floor(t.y / f), ox = (t.x - dx * f) / f, oy = (t.y - dy * f) / f;
    const tex = new Promise((res) => { queue.push(() => new Promise((r2) => texLoader.load(IMG(t.z, t.x, t.y), (tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; res(tx); r2(); }, undefined, () => { res(null); r2(); }))); pump(); });
    Promise.all([getDEM(dz, dx, dy), tex]).then(([dem, tx]) => {
      // ızgara: kenarlarda çatlakları gizleyen etek
      const N = SEG + 1, lonA = lonOf(t.x, t.z), lonB = lonOf(t.x + 1, t.z), latA = latOf(t.y, t.z), latB = latOf(t.y + 1, t.z);
      const [cx, cz] = proj((latA + latB) / 2, (lonA + lonB) / 2);
      const V = (N + 2) * (N + 2), pos = new Float32Array(V * 3), uv = new Float32Array(V * 2), h = new Float32Array(N * N);
      const size = Math.abs(proj(latA, lonA)[0] - proj(latA, lonB)[0]), skirt = Math.max(30, size * 0.02);
      let k = 0;
      for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) {
        const ii = Math.min(N - 1, Math.max(0, i)), jj = Math.min(N - 1, Math.max(0, j)), u = ii / SEG, v = jj / SEG;
        const lat = latOf(t.y + v, t.z), lon = lonOf(t.x + u, t.z), [wx, wz] = proj(lat, lon);
        let e = sampleDEM(dem, ox + u / f, oy + v / f); e = e <= 0.5 ? Math.max(-60, e - 12) : e;
        if (i === ii && j === jj) h[jj * N + ii] = e;
        if (i !== ii || j !== jj) e -= skirt;
        pos[k * 3] = wx - cx; pos[k * 3 + 1] = e; pos[k * 3 + 2] = wz - cz; uv[k * 2] = u; uv[k * 2 + 1] = 1 - v; k++;
      }
      const W = N + 2, idx = [];
      for (let j = 0; j < W - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat(tx)); m.position.set(cx, 0, cz); m.receiveShadow = true; m.visible = false; m.frustumCulled = true; g.computeBoundingSphere();
      group.add(m);
      Object.assign(t, { mesh: m, h, ready: true, latA, latB, lonA, lonB, cx, cz, size });
    });
  }
  function dispose(t) { if (t.mesh) { group.remove(t.mesh); t.mesh.geometry.dispose(); if (t.mesh.material.map) t.mesh.material.map.dispose(); t.mesh.material.dispose(); } tiles.delete(t.k); }

  // kök karolar
  const [bx0, by0, bx1, by1] = map.bbox, roots = [];
  for (let x = Math.floor(tileX(bx0, ROOTZ)); x <= Math.floor(tileX(bx1, ROOTZ)); x++) for (let y = Math.floor(tileY(by1, ROOTZ)); y <= Math.floor(tileY(by0, ROOTZ)); y++) roots.push([x, y]);
  let frame = 0, shown = [];
  const camLL = new THREE.Vector3();
  function wantSplit(t, cam) {
    if (t.z >= MAXZ) return false;
    const lat = (latOf(t.y + 0.5, t.z)), lon = lonOf(t.x + 0.5, t.z), [x, z] = proj(lat, lon);
    const size = 40075000 * Math.cos(lat * D2R) / 2 ** t.z;
    const d = Math.hypot(cam.x - x, cam.z - z, Math.max(0, cam.y - 300) * 0.8);
    return d < size * 1.9;
  }
  function select(cam) {
    frame++; const out = [];
    const visit = (z, x, y) => {
      const t = getTile(z, x, y);
      if (!t.ready) { loadTile(t); return false; }
      if (wantSplit(t, cam)) {
        const kids = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => getTile(z + 1, x * 2 + a, y * 2 + b));
        if (kids.every((c) => c.ready)) { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) visit(z + 1, x * 2 + a, y * 2 + b); return true; }
        kids.forEach(loadTile);
      }
      out.push(t); return true;
    };
    for (const [x, y] of roots) visit(ROOTZ, x, y);
    for (const t of shown) if (t.mesh) t.mesh.visible = false;
    for (const t of out) t.mesh.visible = true;
    shown = out;
    // eski karoları boşalt
    if (tiles.size > 900) { const old = [...tiles.values()].filter((t) => t.ready && t.z > ROOTZ && frame - t.used > 120).sort((a, b) => a.used - b.used); for (const t of old.slice(0, tiles.size - 700)) dispose(t); }
  }
  let selAcc = 0;
  function update(dt, cam) { selAcc += dt; if (selAcc > 0.2) { selAcc = 0; select(cam); } }

  // ---- pistler (düz, sabit yükseklik)
  const rwCanvas = document.createElement('canvas'); rwCanvas.width = 128; rwCanvas.height = 2048; const rc = rwCanvas.getContext('2d');
  rc.fillStyle = '#2a2b2e'; rc.fillRect(0, 0, 128, 2048); rc.fillStyle = '#e8e8e0'; rc.fillRect(5, 0, 3, 2048); rc.fillRect(120, 0, 3, 2048);
  for (let yy = 150; yy < 1900; yy += 46) rc.fillRect(62, yy, 4, 24); for (const y0 of [8, 2000]) for (let i = 0; i < 12; i++) rc.fillRect(10 + i * 9 + (i >= 6 ? 6 : 0), y0, 5, 40);
  const rwTex = new THREE.CanvasTexture(rwCanvas); rwTex.colorSpace = THREE.SRGBColorSpace; rwTex.anisotropy = 8;
  const rwMat = [new THREE.MeshStandardMaterial({ color: 0x55575a, roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0x55575a }), new THREE.MeshStandardMaterial({ map: rwTex, roughness: 0.85 }), new THREE.MeshStandardMaterial({ color: 0x55575a }), new THREE.MeshStandardMaterial({ color: 0x55575a }), new THREE.MeshStandardMaterial({ color: 0x55575a })];
  const runways = [], spawns = [];
  for (const [code, name, lat, lon, hdg, len] of AIRPORTS) {
    const [x, z] = proj(lat, lon), h = hdg * D2R, wid = 60;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(wid, 40, len), rwMat); mesh.rotation.y = -h; mesh.position.set(x, -100, z); mesh.receiveShadow = true; scene.add(mesh);
    const rw = { code, x, z, h, len, wid, elev: null, mesh }; runways.push(rw);
    const dx = Math.sin(h), dz = -Math.cos(h);
    spawns.push({ id: code + 'a', label: `${code} · ${name}`, x: x - dx * (len / 2 - 120), z: z - dz * (len / 2 - 120), heading: hdg, ground: true, rw });
  }
  for (const [id, label, lat, lon, alt, hdg] of AIRSPAWN) { const [x, z] = proj(lat, lon); spawns.push({ id, label, x, z, alt, heading: hdg, ground: false, absAlt: true }); }

  // ---- yer yüksekliği (fizik)
  function terrainAt(x, z) {
    const [lat, lon] = unproj(x, z);
    let best = null;
    for (const t of shown) if (t.ready && lat <= t.latA && lat >= t.latB && lon >= t.lonA && lon <= t.lonB && (!best || t.z > best.z)) best = t;
    if (!best) return null;
    const u = (tileX(lon, best.z) - best.x) * SEG, v = (tileY(lat, best.z) - best.y) * SEG, N = SEG + 1;
    const i = Math.min(SEG - 1, Math.max(0, Math.floor(u))), j = Math.min(SEG - 1, Math.max(0, Math.floor(v))), fu = u - i, fv = v - j, H = best.h;
    // üçgenlere göre doğrusal (ızgaranın kendisiyle aynı)
    const a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
    return fu + fv <= 1 ? a + (b - a) * fu + (c - a) * fv : d + (c - d) * (1 - fu) + (b - d) * (1 - fv);
  }
  function groundAt(x, z, y = 1e9) {
    for (const r of runways) if (r.elev !== null) { const dx = x - r.x, dz = z - r.z, al = dx * Math.sin(r.h) - dz * Math.cos(r.h), ac = dx * Math.cos(r.h) + dz * Math.sin(r.h); if (Math.abs(al) < r.len / 2 && Math.abs(ac) < r.wid / 2 + 8) return { y: r.elev, water: false, roof: false }; }
    const t = terrainAt(x, z);
    if (t === null) return { y: 0, water: true, roof: false };
    return t <= 0 ? { y: 0, water: true, roof: false } : { y: t, water: false, roof: false };
  }
  // pist yüksekliğini arazi yüklenince hesapla
  function fixRunways() { for (const r of runways) if (r.elev === null) { const hs = []; for (let s = -0.5; s <= 0.5; s += 0.1) { const v = terrainAt(r.x + Math.sin(r.h) * r.len * s, r.z - Math.cos(r.h) * r.len * s); if (v !== null) hs.push(v); } if (hs.length >= 9) { r.elev = Math.max(...hs, 0) + 0.6; r.mesh.position.y = r.elev - 20; } } }
  // başlangıç noktası çevresini en yüksek ayrıntıya kadar yükle
  async function prepare(x, z, alt = 300, timeout = 20000) {
    const cam = new THREE.Vector3(x, alt, z), t0 = performance.now();
    while (performance.now() - t0 < timeout) {
      select(cam); fixRunways();
      const lat = unproj(x, z)[0], lon = unproj(x, z)[1]; let deep = 0;
      for (const t of shown) if (lat <= t.latA && lat >= t.latB && lon >= t.lonA && lon <= t.lonB) deep = Math.max(deep, t.z);
      onProgress(Math.min(1, deep / MAXZ));
      if (deep >= Math.min(MAXZ, alt > 3000 ? 11 : 12)) { select(cam); fixRunways(); return true; }
      await new Promise((r) => setTimeout(r, 120));
    }
    return false;
  }

  // ---- mini harita (Avrupa genel görünümü, z=5 uydu karoları)
  const mini = document.createElement('canvas'); mini.width = mini.height = 1024; const mm = mini.getContext('2d'); mm.fillStyle = '#1d3a4f'; mm.fillRect(0, 0, 1024, 1024);
  const [mxA, mzA] = proj(map.bbox[3], map.bbox[0]), [mxB, mzB] = proj(map.bbox[1], map.bbox[2]);
  const mspan = Math.max(mxB - mxA, mzB - mzA), mkx = 1024 / mspan;
  const miniView = { canvas: mini, toPx: (x, z) => [(x - mxA) * mkx, (z - mzA) * mkx], scale: mkx };
  for (const [x, y] of roots) loadImg(IMG(ROOTZ, x, y)).then((im) => {
    // karonun köşelerini projeksiyona yerleştir (yaklaşık dikdörtgen)
    const [ax, az] = proj(latOf(y, ROOTZ), lonOf(x, ROOTZ)), [bx, bz] = proj(latOf(y + 1, ROOTZ), lonOf(x + 1, ROOTZ));
    const [pa, pb] = miniView.toPx(ax, az), [pc, pd] = miniView.toPx(bx, bz); mm.drawImage(im, pa, pb, pc - pa, pd - pb);
  }).catch(() => {});

  const dummyMat = new THREE.PointsMaterial({ transparent: true, opacity: 0 });
  const colliders = []; const addBox = () => ({ y1: 0 });
  return {
    earth: true, mapId, mapName: map.name, groundAt, update, prepare, fixRunways, proj, unproj,
    hit: () => null, isLand: (x, z) => !groundAt(x, z).water, destroy: () => [], findBuilding: () => null, query: () => [], addBox,
    spawns, runways: [], mini, miniView, buildingCount: 0, lightsMat: dummyMat, obsMat: dummyMat, trafficU: { uTime: { value: 0 } },
    tileCount: () => tiles.size, shownCount: () => shown.length,
  };
}
