// Gökyüzü NYC – New York haritası (yaklaşık gerçek coğrafya, 1 birim = 1 metre)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const LON0 = -73.98, LAT0 = 40.73, MX = 84300, MZ = 111000;
export const ll = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MZ];
export const HALF = 29000;          // harita yarı genişliği (m)
export const LAND_Y = 1.5;          // kara yüksekliği
export const GRID_ANGLE = -29 * Math.PI / 180; // Manhattan ızgarası
const GA = [0.4848, -0.8746], GB = [0.8746, 0.4848]; // cadde (kuzey) ve bulvar (doğu) yönü
const GO = ll(40.7484, -73.9857); // ızgara orijini: 5. Bulvar / 34. Sokak
export const g2w = (a, b) => [GO[0] + GA[0] * a + GB[0] * b, GO[1] + GA[1] * a + GB[1] * b];

export const cityUniforms = { uNight: { value: 0 } };
export const TER = 100000, SEG = 400, STEP = 2 * TER / SEG; // dış arazi: 200 x 200 km

function hash2(i, j) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) { let s = 0, a = 0.5, f = 1; for (let o = 0; o < 5; o++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= 0.5; } return s; }
// >0: karada kıyıdan uzaklık (yaklaşık), <0: denizde
export function oceanMargin(x, z) {
  const sh = 15000 - Math.max(0, x - 25000) * 0.15, nj = -8000 - Math.max(0, z - 26000) * 0.15;
  let m = -Math.min(z - sh, x - nj); // Atlantik
  if (x > 18000) { const n = -27000 - (x - 18000) * 0.05, s = -14000 - (x - 18000) * 0.1; m = Math.min(m, -Math.min(z - n, s - z, x - 18000)); } // Long Island Sound
  return m;
}
export function outerHeight(x, z, m = oceanMargin(x, z)) {
  const out = Math.hypot(Math.max(0, Math.abs(x) - HALF), Math.max(0, Math.abs(z) - HALF));
  if (m < 0) return Math.max(-60, m * 0.02) - 3;
  const n = fbm(x / 14000 + 3.1, z / 14000 - 7.7), ridge = 1 - Math.abs(vnoise(x / 26000, z / 26000) * 2 - 1);
  const mtn = Math.min(1, Math.max(0, (-z - 30000 - x * 0.4) / 60000));
  let h = 15 + n * 170 + mtn * (ridge * ridge * 1500 + n * 450);
  h *= THREE.MathUtils.smoothstep(m, 0, 3500) * THREE.MathUtils.smoothstep(out, 0, 9000);
  return LAND_Y + h;
}

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const P = (a) => a.map(([la, lo]) => ll(la, lo));
const ell = (lat, lon, rLat, rLon, n = 20) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; o.push(ll(lat + Math.sin(t) * rLat, lon + Math.cos(t) * rLon)); } return o; };

// ---------- Kıyı çizgileri (yaklaşık) ----------
export const LAND = {
  manhattan: P([[40.7003, -74.0153], [40.7040, -74.0190], [40.7110, -74.0170], [40.7200, -74.0130], [40.7330, -74.0110], [40.7450, -74.0090], [40.7550, -74.0060], [40.7650, -73.9990], [40.7750, -73.9930], [40.7880, -73.9840], [40.8000, -73.9740], [40.8150, -73.9620], [40.8300, -73.9520], [40.8450, -73.9470], [40.8600, -73.9390], [40.8700, -73.9310], [40.8780, -73.9260], [40.8790, -73.9200], [40.8740, -73.9100], [40.8600, -73.9200], [40.8480, -73.9280], [40.8350, -73.9340], [40.8200, -73.9330], [40.8080, -73.9300], [40.8000, -73.9290], [40.7950, -73.9330], [40.7850, -73.9410], [40.7750, -73.9450], [40.7650, -73.9540], [40.7550, -73.9620], [40.7450, -73.9700], [40.7350, -73.9730], [40.7250, -73.9720], [40.7150, -73.9760], [40.7100, -73.9800], [40.7080, -73.9950], [40.7040, -74.0050]]),
  bronx: P([[40.8060, -73.9250], [40.8150, -73.9280], [40.8300, -73.9290], [40.8450, -73.9250], [40.8580, -73.9160], [40.8720, -73.9080], [40.8800, -73.9150], [40.9000, -73.9150], [40.9600, -73.9100], [40.9600, -73.7300], [40.9000, -73.7700], [40.8600, -73.7900], [40.8300, -73.8100], [40.8150, -73.8300], [40.8100, -73.8600], [40.8050, -73.8900], [40.8000, -73.9100]]),
  longIsland: P([[40.6950, -74.0000], [40.7020, -73.9920], [40.7050, -73.9780], [40.7120, -73.9690], [40.7250, -73.9620], [40.7380, -73.9590], [40.7500, -73.9530], [40.7600, -73.9420], [40.7700, -73.9350], [40.7790, -73.9200], [40.7800, -73.9000], [40.7800, -73.8920], [40.7900, -73.8850], [40.7910, -73.8600], [40.7720, -73.8500], [40.7700, -73.8350], [40.7900, -73.8150], [40.7970, -73.7900], [40.7900, -73.7600], [40.8000, -73.7300], [40.8100, -73.6500], [40.5800, -73.6500], [40.6150, -73.7400], [40.6100, -73.7900], [40.6300, -73.8250], [40.6550, -73.8350], [40.6650, -73.8500], [40.6600, -73.8700], [40.6450, -73.8950], [40.6300, -73.9100], [40.6050, -73.9150], [40.5850, -73.9300], [40.5770, -73.9700], [40.5760, -74.0050], [40.5850, -74.0150], [40.6080, -74.0350], [40.6300, -74.0400], [40.6500, -74.0200], [40.6650, -74.0150], [40.6750, -74.0180], [40.6850, -74.0050]]),
  rockaway: P([[40.5550, -73.9400], [40.5650, -73.9000], [40.5800, -73.8300], [40.5900, -73.7700], [40.5950, -73.7400], [40.5850, -73.7400], [40.5700, -73.8200], [40.5500, -73.9000]]),
  nj: P([[40.9600, -73.9300], [40.9000, -73.9300], [40.8600, -73.9550], [40.8300, -73.9700], [40.8000, -73.9900], [40.7700, -74.0070], [40.7500, -74.0200], [40.7350, -74.0270], [40.7150, -74.0320], [40.7000, -74.0340], [40.6850, -74.0450], [40.6700, -74.0550], [40.6550, -74.0700], [40.6480, -74.0850], [40.6430, -74.1200], [40.6400, -74.1700], [40.6200, -74.2000], [40.5500, -74.2500], [40.5000, -74.2700], [40.4900, -74.3400], [40.9600, -74.3400]]),
  staten: P([[40.6440, -74.0760], [40.6420, -74.1200], [40.6350, -74.1700], [40.6100, -74.2000], [40.5500, -74.2400], [40.5050, -74.2500], [40.5000, -74.2400], [40.5200, -74.1900], [40.5500, -74.1200], [40.5750, -74.0800], [40.5950, -74.0600], [40.6050, -74.0550], [40.6250, -74.0700]]),
  roosevelt: P([[40.7520, -73.9590], [40.7700, -73.9440], [40.7715, -73.9420], [40.7510, -73.9570]]),
  governors: ell(40.6895, -74.0168, 0.0040, 0.0050),
  liberty: ell(40.6892, -74.0445, 0.0010, 0.0013, 10),
  ellis: ell(40.6990, -74.0395, 0.0009, 0.0012, 10),
  randalls: ell(40.7930, -73.9220, 0.0055, 0.0060),
};

const CP = [g2w(2018, -750), g2w(2018, 0), g2w(6080, 0), g2w(6080, -750)]; // Central Park
const PARKS = [CP, ell(40.6602, -73.9690, 0.0075, 0.0090), ell(40.7400, -73.8420, 0.0120, 0.0080), ell(40.8970, -73.8850, 0.0090, 0.0080),
  ell(40.8670, -73.8100, 0.0120, 0.0100), ell(40.7020, -73.8560, 0.0040, 0.0120), ell(40.5900, -74.1400, 0.0180, 0.0150), ell(40.7040, -74.0540, 0.0060, 0.0050),
  ell(40.8600, -73.9330, 0.0050, 0.0030)];
const AIRPORTS = [ell(40.6413, -73.7850, 0.0185, 0.0300), ell(40.7769, -73.8740, 0.0095, 0.0150), ell(40.6895, -74.1745, 0.0170, 0.0130)];

// ---------- Pistler ----------
// [ad, merkez enlem, boylam, gerçek yön (°), uzunluk, genişlik, iniş başı adları]
const RUNWAYS = [
  ['JFK', 40.6360, -73.7900, 134, 4400, 60, ['13R', '31L']],
  ['JFK', 40.6470, -73.7700, 44, 3460, 60, ['4L', '22R']],
  ['LGA', 40.7745, -73.8780, 44, 2130, 46, ['4', '22']],
  ['LGA', 40.7790, -73.8700, 134, 2130, 46, ['13', '31']],
  ['EWR', 40.6895, -74.1745, 39, 3150, 46, ['4R', '22L']],
  ['EWR', 40.6960, -74.1800, 39, 2830, 46, ['4L', '22R']],
];

// ---------- Simge yapılar ----------
const LANDMARKS = [
  { name: 'One World Trade Center', at: [40.7130, -74.0132], parts: [['box', 62, 62, 0, 60], ['taper', 43, 29, 60, 417], ['cyl', 1.5, 0.4, 417, 541]], color: 0x9fb3c4, glass: 1 },
  { name: 'Empire State', at: [40.7484, -73.9857], parts: [['box', 130, 57, 0, 25], ['box', 88, 50, 25, 260], ['box', 62, 40, 260, 320], ['box', 38, 30, 320, 381], ['cyl', 5, 1, 381, 443]], color: 0xb8ad98 },
  { name: 'Chrysler', at: [40.7516, -73.9755], parts: [['box', 60, 60, 0, 200], ['box', 40, 40, 200, 240], ['cone', 19, 240, 300], ['cyl', 1.2, 0.2, 300, 319]], color: 0xc9cdd2, metal: 1 },
  { name: '432 Park Avenue', at: [40.7616, -73.9719], parts: [['box', 28, 28, 0, 426]], color: 0xd9d6ce },
  { name: 'Central Park Tower', at: [40.7663, -73.9810], parts: [['box', 42, 30, 0, 472]], color: 0x7f97a8, glass: 1 },
  { name: 'Steinway Tower', at: [40.7652, -73.9786], parts: [['box', 18, 60, 0, 435]], color: 0xa89884 },
  { name: 'One Vanderbilt', at: [40.7530, -73.9787], parts: [['taper', 45, 25, 0, 390], ['cyl', 1.2, 0.3, 390, 427]], color: 0x9fb0bd, glass: 1 },
  { name: '30 Hudson Yards', at: [40.7540, -74.0010], parts: [['box', 55, 55, 0, 395]], color: 0x8ea3b3, glass: 1 },
  { name: 'Bank of America Tower', at: [40.7556, -73.9846], parts: [['taper', 50, 30, 0, 300], ['cyl', 1.5, 0.3, 300, 366]], color: 0xa9bdca, glass: 1 },
  { name: '53W53', at: [40.7612, -73.9776], parts: [['taper', 34, 10, 0, 320]], color: 0x8f9ba4, glass: 1 },
];

const BRIDGES = [ // [uç1, uç2, güverte yüksekliği, kule yüksekliği, kule konumları, tür, renk]
  [[40.7108, -74.0003], [40.7030, -73.9907], 41, 84, [0.3, 0.68], 'susp', 0x8c7a66],
  [[40.7158, -73.9938], [40.7010, -73.9872], 41, 102, [0.33, 0.66], 'susp', 0x5d7c8c],
  [[40.7168, -73.9810], [40.7102, -73.9595], 41, 102, [0.33, 0.66], 'susp', 0x8a6f66],
  [[40.7598, -73.9612], [40.7520, -73.9440], 40, 105, [0.25, 0.42, 0.58, 0.75], 'cant', 0x6c7770],
  [[40.8510, -73.9468], [40.8535, -73.9645], 65, 184, [0.18, 0.82], 'susp', 0x9a9c9e],
  [[40.6140, -74.0320], [40.5990, -74.0580], 69, 211, [0.26, 0.74], 'susp', 0xb7b9ba],
];

// ---------- Malzemeler ----------
export function makeBuildingMaterial(color, opt = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: opt.rough ?? 0.82, metalness: opt.metal ?? 0.05 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = cityUniforms.uNight;
    sh.uniforms.uGlass = { value: opt.glass ? 1 : 0 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBW; varying vec3 vBN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 bw = vec4(transformed, 1.0); vec3 bn = objectNormal;
        #ifdef USE_INSTANCING
          bw = instanceMatrix * bw; bn = mat3(instanceMatrix) * bn;
        #endif
        bw = modelMatrix * bw; vBW = bw.xyz; vBN = normalize(mat3(modelMatrix) * bn);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uNight; uniform float uGlass; varying vec3 vBW; varying vec3 vBN;
        float bHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wall = 1.0 - step(0.6, abs(vBN.y));
        vec2 tn = normalize(vec2(-vBN.z, vBN.x) + 1e-5);
        float uu = dot(vBW.xz, tn);
        float fy = vBW.y / 3.7, fx = uu / 3.1;
        float fl = fract(fy), cl = fract(fx);
        float cov = mix(0.5, 0.82, uGlass);
        float win = step(0.3 - uGlass * 0.25, fl) * step(fl, 0.9) * step(0.12 - uGlass * 0.1, cl) * step(cl, 0.88 + uGlass * 0.1);
        float aa = clamp(1.0 - 1.1 * max(fwidth(fy), fwidth(fx)), 0.0, 1.0);
        win = mix(cov, win, aa) * wall * step(5.5, vBW.y);
        float lit = step(0.6, bHash(floor(vec2(fx, fy)) + vBN.xz * 31.0));
        lit = mix(0.4, lit, aa);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.07, 0.10), win * 0.88);
        if (vBN.y > 0.5) diffuseColor.rgb *= 0.62;
        float bWin = win;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.06, bWin);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.9, bWin * 0.85);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uNight * bWin * lit * vec3(1.0, 0.76, 0.46) * 2.2;');
  };
  m.customProgramCacheKey = () => 'bld' + (opt.glass ? 'g' : '');
  return m;
}

// ---------- Dünya inşası ----------
export function buildWorld(scene, renderer, onProgress = () => {}) {
  const R = rng(1977);
  const MS = 2048;     // arazi maskesi
  const toPx = (x, z) => [(x + HALF) / (2 * HALF) * MS, (z + HALF) / (2 * HALF) * MS];

  // ---- Arazi kullanım maskesi: 255 Manhattan, 128 şehir, 60 park, 30 havalimanı, 0 su
  const mask = document.createElement('canvas'); mask.width = mask.height = MS;
  const mc = mask.getContext('2d');
  mc.fillStyle = '#000'; mc.fillRect(0, 0, MS, MS);
  const fillPoly = (ctx, pts, style, sc = toPx) => { ctx.fillStyle = style; ctx.beginPath(); pts.forEach((p, i) => { const [a, b] = sc(p[0], p[1]); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.closePath(); ctx.fill(); };
  for (const k in LAND) fillPoly(mc, LAND[k], k === 'manhattan' ? 'rgb(255,0,0)' : 'rgb(128,0,0)');
  fillPoly(mc, LAND.manhattan, 'rgb(255,0,0)');
  for (const p of PARKS) fillPoly(mc, p, 'rgb(60,0,0)');
  for (const p of AIRPORTS) fillPoly(mc, p, 'rgb(30,0,0)');
  // parkları ve havalimanlarını suya taşırmamak için su alanını yeniden boyama yok (çok küçük farklar)
  const md = mc.getImageData(0, 0, MS, MS).data;
  const code = (x, z) => { const [px, pz] = toPx(x, z); const i = (Math.min(MS - 1, Math.max(0, pz | 0)) * MS + Math.min(MS - 1, Math.max(0, px | 0))) * 4; return md[i]; };
  const isLand = (x, z) => Math.abs(x) < HALF && Math.abs(z) < HALF && code(x, z) > 15;

  // ---- Renk dokusu
  const CS = 4096, toC = (x, z) => [(x + HALF) / (2 * HALF) * CS, (z + HALF) / (2 * HALF) * CS];
  const col = document.createElement('canvas'); col.width = col.height = CS;
  const cc = col.getContext('2d');
  cc.fillStyle = '#244150'; cc.fillRect(0, 0, CS, CS);
  for (const k in LAND) fillPoly(cc, LAND[k], k === 'nj' || k === 'bronx' || k === 'longIsland' || k === 'staten' ? '#7d7a72' : '#8c8a83', toC);
  fillPoly(cc, LAND.manhattan, '#93918a', toC);
  for (let i = 0; i < 90000; i++) { // parsel ve çatı çeşitliliği
    const x = (R() * 2 - 1) * HALF, z = (R() * 2 - 1) * HALF, c = code(x, z);
    if (c < 100) continue;
    const t = R(); cc.fillStyle = t < 0.33 ? 'rgba(120,116,106,0.35)' : t < 0.66 ? 'rgba(160,155,146,0.3)' : 'rgba(92,104,84,0.3)';
    const [a, b] = toC(x, z); cc.fillRect(a, b, 2 + R() * 6, 2 + R() * 6);
  }
  for (const p of PARKS) fillPoly(cc, p, '#46632f', toC);
  for (let i = 0; i < 70000; i++) { // ağaç kümeleri
    const x = (R() * 2 - 1) * HALF, z = (R() * 2 - 1) * HALF; if (code(x, z) !== 60) continue;
    const [a, b] = toC(x, z); cc.fillStyle = R() < 0.5 ? 'rgba(38,66,30,0.8)' : 'rgba(70,98,50,0.7)'; cc.beginPath(); cc.arc(a, b, 1 + R() * 2.5, 0, 7); cc.fill();
  }
  // Central Park gölleri
  const lake = (lat, lon, r1, r2) => fillPoly(cc, ell(lat, lon, r1, r2, 14), '#2d4a55', toC);
  lake(40.7850, -73.9620, 0.0040, 0.0045); lake(40.7760, -73.9715, 0.0010, 0.0025);
  for (const p of AIRPORTS) fillPoly(cc, p, '#6f7c57', toC);
  // kıyı şeridi (kum / beton kenar)
  cc.strokeStyle = 'rgba(170,160,140,0.6)'; cc.lineWidth = 2;
  for (const k in LAND) { cc.beginPath(); LAND[k].forEach((p, i) => { const [a, b] = toC(p[0], p[1]); i ? cc.lineTo(a, b) : cc.moveTo(a, b); }); cc.closePath(); cc.stroke(); }
  // havalimanı apronları
  for (const r of RUNWAYS) {
    const [cx, cz] = ll(r[1], r[2]), h = r[3] * Math.PI / 180, dx = Math.sin(h), dz = -Math.cos(h);
    const [a, b] = toC(cx + dz * 260, cz - dx * 260);
    cc.save(); cc.translate(a, b); cc.rotate(h); cc.fillStyle = '#7b7d7d'; cc.fillRect(-12, -r[4] / 14 / 2.4, 24, r[4] / 14 / 1.2); cc.restore();
  }
  const colTex = new THREE.CanvasTexture(col); colTex.colorSpace = THREE.SRGBColorSpace;
  colTex.anisotropy = renderer.capabilities.getMaxAnisotropy(); colTex.generateMipmaps = true;
  const maskTex = new THREE.CanvasTexture(mask); maskTex.colorSpace = THREE.NoColorSpace;

  // ---- Kara geometrisi
  const landMat = new THREE.MeshStandardMaterial({ map: colTex, roughness: 0.96, metalness: 0 });
  landMat.onBeforeCompile = (sh) => {
    sh.uniforms.uMask = { value: maskTex }; sh.uniforms.uMO = { value: new THREE.Vector2(GO[0], GO[1]) }; sh.uniforms.uNight = cityUniforms.uNight;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMask; uniform vec2 uMO; uniform float uNight; varying vec3 vLW;\nfloat dNz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453), b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5453), c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5453), d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5453); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float gt = texture2D(uMask, vMapUv).r;
        vec2 gp = vLW.xz - uMO;
        float ga = dot(gp, vec2(0.4848, -0.8746)), gb = dot(gp, vec2(0.8746, 0.4848));
        float man = max(1.0 - step(18.0, mod(ga, 80.0)), 1.0 - step(30.0, mod(gb, 260.0)));
        float maa = clamp(1.0 - 0.1 * max(fwidth(ga), fwidth(gb)), 0.0, 1.0); man = mix(0.32, man, maa);
        float outr = max(1.0 - step(12.0, mod(vLW.x, 220.0)), 1.0 - step(12.0, mod(vLW.z, 100.0)));
        float oaa = clamp(1.0 - 0.12 * max(fwidth(vLW.x), fwidth(vLW.z)), 0.0, 1.0); outr = mix(0.17, outr, oaa);
        float road = gt > 0.8 ? man : (gt > 0.42 ? outr : 0.0);
        diffuseColor.rgb *= 0.9 + 0.16 * dNz(vLW.xz * 0.07) + 0.08 * dNz(vLW.xz * 0.6);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.12, 0.13), road);
        float roadGlow = road;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uNight * roadGlow * vec3(1.0, 0.62, 0.3) * 0.22;');
  };
  const setUV = (g) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + HALF) / (2 * HALF); uv[i * 2 + 1] = 1 - (p.getZ(i) + HALF) / (2 * HALF); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); };
  for (const k in LAND) {
    const s = new THREE.Shape(LAND[k].map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, LAND_Y - 8, 0); setUV(g);
    const m = new THREE.Mesh(g, landMat); m.receiveShadow = true; scene.add(m);
  }
  onProgress(0.25);

  // ---- Çarpışma ızgarası
  const CELL = 200, grid = new Map();
  const colliders = [];
  let group = null; // simge yapı / köprü parçalarını birlikte yıkmak için
  const addCollider = (cx, cz, rot, w, d, y0, y1) => {
    const c = { x: cx, z: cz, c: Math.cos(rot), s: Math.sin(rot), hw: w / 2, hd: d / 2, y0, y1, h0: y1 };
    colliders.push(c); if (group) { group.list.push(c); c.grp = group; }
    const r = Math.hypot(c.hw, c.hd);
    for (let ix = Math.floor((cx - r) / CELL); ix <= Math.floor((cx + r) / CELL); ix++)
      for (let iz = Math.floor((cz - r) / CELL); iz <= Math.floor((cz + r) / CELL); iz++) {
        const k = ix * 100003 + iz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c);
      }
    return c;
  };
  const inside = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return Math.abs(c.c * dx - c.s * dz) <= c.hw && Math.abs(c.s * dx + c.c * dz) <= c.hd; };
  const cellOf = (x, z) => grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL));
  const hit = (x, y, z) => { const a = cellOf(x, z); if (!a) return null; for (const c of a) if (y > c.y0 && y < c.y1 - 0.4 && inside(c, x, z)) return c; return null; };
  const roofAt = (x, z, y) => { const a = cellOf(x, z); let best = -Infinity; if (a) for (const c of a) if (c.y1 <= y + 1.5 && c.y1 > best && inside(c, x, z)) best = c.y1; return best; };

  // ---- Binalar
  const lmPos = LANDMARKS.map(l => ll(l.at[0], l.at[1]));
  const nearLandmark = (x, z, r) => lmPos.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
  const CH = 4000, chunks = new Map();
  const obstacleLights = [], waterTowers = [];
  const pushB = (x, z, rot, w, d, h, color, base = LAND_Y) => {
    const k = Math.floor((x + 2 * TER) / CH) + ',' + Math.floor((z + 2 * TER) / CH);
    let a = chunks.get(k); if (!a) chunks.set(k, a = []);
    const c = addCollider(x, z, rot, w, d, base - 6, base + h);
    a.push([x, z, rot, w, d, h, color, c, base]);
  };
  const tmpC = new THREE.Color();
  const pick = (h) => {
    const t = R();
    if (h > 140) return tmpC.setHSL(0.56 + t * 0.06, 0.14 + t * 0.12, 0.3 + R() * 0.16).getHex();
    if (h > 50) return tmpC.setHSL(0.07 + t * 0.05, 0.08 + t * 0.1, 0.38 + R() * 0.16).getHex();
    if (t < 0.45) return tmpC.setHSL(0.03 + R() * 0.04, 0.38 + R() * 0.2, 0.26 + R() * 0.1).getHex(); // tuğla
    return tmpC.setHSL(0.09 + R() * 0.05, 0.14 + R() * 0.15, 0.42 + R() * 0.15).getHex();
  };
  const MID = ll(40.7540, -73.9840), FIDI = ll(40.7080, -74.0110);
  const d2 = (p, x, z) => Math.hypot(p[0] - x, p[1] - z);
  // Manhattan
  for (let k = -75; k <= 195; k++) for (let m = -12; m <= 12; m++) {
    const a0 = k * 80 + 18, a1 = (k + 1) * 80, b0 = m * 260 + 30, b1 = (m + 1) * 260;
    const cen = g2w((a0 + a1) / 2, (b0 + b1) / 2);
    if (code(cen[0], cen[1]) < 200) continue;
    const dm = d2(MID, cen[0], cen[1]), df = d2(FIDI, cen[0], cen[1]);
    const tall = 250 * Math.exp(-((dm / 1300) ** 2)) + 220 * Math.exp(-((df / 700) ** 2)) + 70 * Math.exp(-((dm / 3200) ** 2)) + (k > 76 ? 0 : 15);
    const whole = tall > 140 && R() < 0.35;
    const nB = whole ? 1 : 2 + Math.floor(R() * 4), nA = whole ? 1 : (R() < 0.55 ? 1 : 2);
    for (let i = 0; i < nB; i++) for (let j = 0; j < nA; j++) {
      let lb0 = b0 + (b1 - b0) * i / nB, lb1 = b0 + (b1 - b0) * (i + 1) / nB; const la0 = a0 + (a1 - a0) * j / nA, la1 = a0 + (a1 - a0) * (j + 1) / nA;
      if (m === -1 && i === 0) lb0 += 7; if (m === -2 && i === nB - 1) lb1 -= 7; // 6. Bulvar geniş (Avenue of the Americas)
      const ins = whole ? 6 : 1.5;
      const c0 = g2w(la0 + ins, lb0 + ins), c1 = g2w(la1 - ins, lb1 - ins), c2 = g2w(la0 + ins, lb1 - ins), c3 = g2w(la1 - ins, lb0 + ins);
      if (code(c0[0], c0[1]) < 200 || code(c1[0], c1[1]) < 200 || code(c2[0], c2[1]) < 200 || code(c3[0], c3[1]) < 200) continue;
      const c = g2w((la0 + la1) / 2, (lb0 + lb1) / 2);
      if (nearLandmark(c[0], c[1], 75)) continue;
      let h = 16 + 24 * R() + tall * (0.3 + 0.7 * R() ** 1.4);
      if (tall > 120 && R() < 0.04) h *= 1.55;
      const bw = (lb1 - lb0) - ins * 2, bd = (la1 - la0) - ins * 2, colr = pick(h);
      pushB(c[0], c[1], GRID_ANGLE, bw, bd, h, colr);
      if (h > 130) { // kademeli tepe
        const h2 = h * (0.1 + R() * 0.12); pushB(c[0], c[1], GRID_ANGLE, bw * 0.68, bd * 0.68, h2, colr, LAND_Y + h);
        if (h > 170 && R() < 0.55) { const h3 = h * 0.07; pushB(c[0], c[1], GRID_ANGLE, bw * 0.4, bd * 0.4, h3, colr, LAND_Y + h + h2); obstacleLights.push(c[0], LAND_Y + h + h2 + h3 + 1, c[1]); }
        if (h > 240 && R() < 0.6) { const ah = 25 + R() * 45, top = LAND_Y + h + h2; pushB(c[0], c[1], 0, 1.6, 1.6, ah, 0x8a8f94, top); obstacleLights.push(c[0], top + ah + 1, c[1]); }
        else obstacleLights.push(c[0], LAND_Y + h + h2 + 1, c[1]);
      } else if (h > 14 && h < 70 && R() < 0.2) waterTowers.push(c[0] + (R() - 0.5) * bw * 0.4, LAND_Y + h, c[1] + (R() - 0.5) * bd * 0.4);
    }
  }
  onProgress(0.45);
  // Diğer ilçeler
  const CENTERS = [[ll(40.6930, -73.9870), 160, 900], [ll(40.7180, -74.0370), 175, 800], [ll(40.7470, -73.9450), 140, 700], [ll(40.7450, -74.0290), 45, 900],
    [ll(40.7180, -73.9600), 55, 900], [ll(40.8510, -73.9700), 90, 700], [ll(40.7570, -73.8300), 60, 900], [ll(40.7050, -73.8000), 45, 900], [ll(40.6430, -74.0760), 40, 700]];
  const MC = ll(40.758, -73.985);
  for (let x = -HALF; x < HALF; x += 220) for (let z = -HALF; z < HALF; z += 100) {
    const cx = x + 116, cz = z + 56, dist = d2(MC, cx, cz);
    const p = Math.min(1, Math.max(0.07, 1.25 - dist / 15000));
    if (R() > p) continue;
    if (code(cx, cz) !== 128) continue;
    let boost = 0; for (const [pp, hh, rr] of CENTERS) boost += hh * Math.exp(-((d2(pp, cx, cz) / rr) ** 2));
    const nx = 2 + Math.floor(R() * 3), nz = R() < 0.5 ? 1 : 2;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (R() < 0.15) continue;
      const x0 = x + 12 + 208 * i / nx + 2, x1 = x + 12 + 208 * (i + 1) / nx - 2, z0 = z + 12 + 88 * j / nz + 2, z1 = z + 12 + 88 * (j + 1) / nz - 2;
      if (code(x0, z0) !== 128 || code(x1, z1) !== 128 || code(x0, z1) !== 128 || code(x1, z0) !== 128) continue;
      const h = 7 + 14 * R() + boost * (0.25 + 0.75 * R() ** 1.3);
      pushB((x0 + x1) / 2, (z0 + z1) / 2, 0, x1 - x0, z1 - z0, h, pick(h));
      if (h > 120) { pushB((x0 + x1) / 2, (z0 + z1) / 2, 0, (x1 - x0) * 0.65, (z1 - z0) * 0.65, h * 0.12, pick(h), LAND_Y + h); obstacleLights.push((x0 + x1) / 2, LAND_Y + h * 1.12 + 1, (z0 + z1) / 2); }
      else if (h > 12 && h < 45 && dist < 9000 && R() < 0.09) waterTowers.push((x0 + x1) / 2, LAND_Y + h, (z0 + z1) / 2);
    }
  }
  onProgress(0.6);
  // ---- Dış dünya: NYC çevresinde 200 x 200 km arazi (tepeler, ormanlar, dağlar, kıyılar, kasabalar)
  const NV = SEG + 1, TH = new Float32Array(NV * NV), TM = new Float32Array(NV * NV);
  const tg = new THREE.PlaneGeometry(2 * TER, 2 * TER, SEG, SEG); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, tcol = new Float32Array(tp.count * 3);
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), ix = Math.round((x + TER) / STEP), iz = Math.round((z + TER) / STEP), k = iz * NV + ix;
    const inBox = Math.abs(x) < HALF - 1 && Math.abs(z) < HALF - 1;
    let h, m = oceanMargin(x, z);
    if (inBox) h = -40;
    else if (Math.abs(x) <= HALF + 1 && Math.abs(z) <= HALF + 1) h = isLand(Math.sign(x) * Math.min(Math.abs(x), HALF - 30), Math.sign(z) * Math.min(Math.abs(z), HALF - 30)) ? LAND_Y : -8;
    else h = outerHeight(x, z, m);
    TH[k] = h; TM[k] = m; tp.setY(i, h);
    const n = vnoise(x / 2500, z / 2500), n2 = vnoise(x / 700 + 9, z / 700);
    let r, g, b;
    if (h < LAND_Y + 5 && m < 700) { r = 0.74; g = 0.68; b = 0.5; }
    else { const f = n * 0.7 + n2 * 0.3; r = 0.3 - f * 0.12; g = 0.4 - f * 0.12; b = 0.2 - f * 0.07; }
    const rock = THREE.MathUtils.smoothstep(h, 450, 900), snow = THREE.MathUtils.smoothstep(h, 1150, 1350);
    r += (0.44 - r) * rock; g += (0.41 - g) * rock; b += (0.37 - b) * rock;
    r += (0.93 - r) * snow; g += (0.94 - g) * snow; b += (0.97 - b) * snow;
    tcol[i * 3] = r; tcol[i * 3 + 1] = g; tcol[i * 3 + 2] = b;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3)); tg.computeVertexNormals();
  const terMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  terMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW;\nfloat dNz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453), b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5453), c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5453), d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5453); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.82 + 0.22 * dNz(vTW.xz * 0.004) + 0.1 * dNz(vTW.xz * 0.05) + 0.06 * dNz(vTW.xz * 0.5);');
  };
  const terrain = new THREE.Mesh(tg, terMat);
  terrain.receiveShadow = true; scene.add(terrain);
  const terrainAt = (x, z) => {
    const fx0 = (x + TER) / STEP, fz0 = (z + TER) / STEP;
    if (fx0 < 0 || fz0 < 0 || fx0 >= SEG || fz0 >= SEG) return -30;
    const ix = Math.floor(fx0), iz = Math.floor(fz0), fx = fx0 - ix, fz = fz0 - iz;
    const a = TH[iz * NV + ix], b = TH[(iz + 1) * NV + ix], c = TH[(iz + 1) * NV + ix + 1], d = TH[iz * NV + ix + 1];
    return fx + fz <= 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
  };
  // kasabalar ve küçük şehirler
  for (let t = 0; t < 70; t++) {
    const a = R() * Math.PI * 2, dist = HALF + 6000 + R() * 60000, tx = Math.cos(a) * dist, tz = Math.sin(a) * dist;
    const th = terrainAt(tx, tz); if (th < LAND_Y + 3 || th > 350 || oceanMargin(tx, tz) < 1500) continue;
    const big = R() < 0.18, rad = big ? 2200 : 500 + R() * 900, dens = big ? 0.75 : 0.45;
    for (let gx = -rad; gx < rad; gx += 70) for (let gz = -rad; gz < rad; gz += 55) {
      const r2 = Math.hypot(gx, gz) / rad; if (r2 > 1 || R() > dens * (1 - r2 * 0.6)) continue;
      const x = tx + gx + 8, z = tz + gz + 6, by = terrainAt(x, z); if (by < LAND_Y + 1 || Math.abs(terrainAt(x + 20, z + 20) - by) > 8) continue;
      const tall = big && r2 < 0.25 && R() < 0.5;
      const h = tall ? 40 + R() * 160 : 6 + R() * 9;
      pushB(x, z, 0, tall ? 30 + R() * 20 : 12 + R() * 22, tall ? 30 + R() * 20 : 10 + R() * 14, h + 3, pick(h), by - 3);
    }
  }
  // ---- ağaçlar: parklarda ve dış arazideki ormanlarda
  {
    const col = (g, r, gg, b) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
    const trunk = () => col(new THREE.CylinderGeometry(0.06, 0.09, 0.35, 5).translate(0, 0.175, 0), 0.35, 0.25, 0.17);
    const conifer = mergeGeometries([trunk(), col(new THREE.ConeGeometry(0.32, 0.55, 7).translate(0, 0.5, 0), 0.75, 0.9, 0.75), col(new THREE.ConeGeometry(0.25, 0.45, 7).translate(0, 0.78, 0), 0.8, 0.95, 0.8)]);
    const broad = mergeGeometries([trunk(), col(new THREE.IcosahedronGeometry(0.36, 1).scale(1, 0.85, 1).translate(0, 0.62, 0), 0.9, 1, 0.85)]);
    const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
    const TCH = 8000, sets = [new Map(), new Map()];
    const addTree = (x, z, y, h, kind) => { const k = Math.floor((x + 2 * TER) / TCH) + ',' + Math.floor((z + 2 * TER) / TCH); let a = sets[kind].get(k); if (!a) sets[kind].set(k, a = []); a.push(x, y, z, h); };
    for (let i = 0; i < 450000; i++) { const x = (R() * 2 - 1) * HALF, z = (R() * 2 - 1) * HALF; if (code(x, z) !== 60) continue; addTree(x, z, LAND_Y, 9 + R() * 10, R() < 0.25 ? 0 : 1); }
    let cnt = 0;
    for (let i = 0; i < 400000 && cnt < 90000; i++) {
      const x = (R() * 2 - 1) * 65000, z = (R() * 2 - 1) * 65000;
      if (Math.abs(x) < HALF && Math.abs(z) < HALF) continue;
      if (vnoise(x / 5000, z / 5000) * 0.7 + vnoise(x / 900, z / 900) * 0.3 < 0.52) continue;
      const h = terrainAt(x, z); if (h < LAND_Y + 3 || h > 1150 || oceanMargin(x, z) < 400) continue;
      addTree(x, z, h - 0.3, 10 + R() * 14, h > 420 || R() < 0.3 ? 0 : 1); cnt++;
    }
    const d = new THREE.Object3D(), c = new THREE.Color();
    sets.forEach((map, kind) => { for (const a of map.values()) {
      const n = a.length / 4, im = new THREE.InstancedMesh(kind ? broad : conifer, treeMat, n);
      for (let i = 0; i < n; i++) { const h = a[i * 4 + 3]; d.position.set(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]); d.rotation.set(0, R() * 6.28, 0); d.scale.set(h * (0.8 + R() * 0.4), h, h * (0.8 + R() * 0.4)); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
        im.setColorAt(i, c.setHSL(kind ? 0.22 + R() * 0.08 : 0.3 + R() * 0.05, kind ? 0.45 + R() * 0.2 : 0.35, kind ? 0.2 + R() * 0.1 : 0.15 + R() * 0.06)); }
      im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true; scene.add(im);
    } });
  }
  onProgress(0.68);
  const boxG = new THREE.BoxGeometry(1, 1, 1); boxG.translate(0, 0.5, 0);
  const bMat = makeBuildingMaterial(0xffffff), dummy = new THREE.Object3D();
  let total = 0;
  for (const arr of chunks.values()) {
    const im = new THREE.InstancedMesh(boxG, bMat, arr.length);
    arr.forEach(([x, z, rot, w, d, h, color, c, base], i) => {
      dummy.position.set(x, base - 0.5, z); dummy.rotation.set(0, rot, 0); dummy.scale.set(w, h + 0.5, d); dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, tmpC.setHex(color)); c.im = im; c.idx = i;
    });
    im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true; scene.add(im); total += arr.length;
  }
  onProgress(0.75);

  // ---- Simge yapılar
  for (const L of LANDMARKS) {
    const [x, z] = ll(L.at[0], L.at[1]);
    const g = new THREE.Group(); g.position.set(x, LAND_Y, z); g.rotation.y = GRID_ANGLE; group = { obj: g, list: [], name: L.name };
    const mat = makeBuildingMaterial(L.color, { glass: L.glass, metal: L.metal ? 0.6 : 0.05, rough: L.metal ? 0.35 : 0.8 });
    let maxR = 10;
    for (const p of L.parts) {
      let geo;
      if (p[0] === 'box') { geo = new THREE.BoxGeometry(p[1], p[4] - p[3], p[2]); geo.translate(0, (p[3] + p[4]) / 2, 0); addCollider(x, z, GRID_ANGLE, p[1], p[2], -5, LAND_Y + p[4]); maxR = Math.max(maxR, p[1] / 2); }
      else if (p[0] === 'taper') { geo = new THREE.CylinderGeometry(p[2], p[1], p[4] - p[3], 4, 1); geo.rotateY(Math.PI / 4); geo.translate(0, (p[3] + p[4]) / 2, 0); addCollider(x, z, GRID_ANGLE, p[1] * 1.2, p[1] * 1.2, -5, LAND_Y + p[4]); }
      else if (p[0] === 'cone') { geo = new THREE.ConeGeometry(p[1], p[3] - p[2], 8); geo.translate(0, (p[2] + p[3]) / 2, 0); addCollider(x, z, 0, p[1], p[1], -5, LAND_Y + p[3]); }
      else { geo = new THREE.CylinderGeometry(p[2], p[1], p[4] - p[3], 8); geo.translate(0, (p[3] + p[4]) / 2, 0); addCollider(x, z, 0, p[1] * 2 + 2, p[1] * 2 + 2, -5, LAND_Y + p[4]); }
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    }
    // uçak ikaz ışığı
    const top = Math.max(...L.parts.map(p => p[0] === 'cone' ? p[3] : p[4]));
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
    beacon.position.y = top + 1; beacon.userData.beacon = true; g.add(beacon);
    scene.add(g); group = null;
  }
  // Özgürlük Heykeli
  {
    const [x, z] = ll(40.6892, -74.0445), g = new THREE.Group(); g.position.set(x, LAND_Y, z);
    const stone = new THREE.MeshStandardMaterial({ color: 0xa59c88, roughness: 0.9 }), cu = new THREE.MeshStandardMaterial({ color: 0x5fa38e, roughness: 0.6, metalness: 0.3 });
    const star = new THREE.Mesh(new THREE.CylinderGeometry(52, 55, 10, 11), stone); star.position.y = 5; g.add(star);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(20, 47, 20), stone); ped.position.y = 10 + 23.5; g.add(ped);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 6, 34, 10), cu); body.position.y = 57 + 17; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), cu); head.position.y = 57 + 37; g.add(head);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 13, 6), cu); arm.position.set(3.2, 57 + 40, 0); arm.rotation.z = -0.15; g.add(arm);
    const torch = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.5, 8), new THREE.MeshStandardMaterial({ color: 0xffc040, emissive: 0xffa020, emissiveIntensity: 1.5, metalness: 0.8, roughness: 0.3 })); torch.position.set(4.2, 57 + 48, 0); g.add(torch);
    g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    scene.add(g); group = { obj: g, list: [], name: 'Özgürlük Heykeli' }; addCollider(x, z, 0, 22, 22, -5, LAND_Y + 105); group = null;
  }
  onProgress(0.82);

  // ---- Köprüler
  for (const [p1, p2, deck, towerH, towers, type, color] of BRIDGES) {
    const [x1, z1] = ll(p1[0], p1[1]), [x2, z2] = ll(p2[0], p2[1]);
    const L = Math.hypot(x2 - x1, z2 - z1), rot = Math.atan2(-(z2 - z1), x2 - x1); // yerel X köprü boyunca
    const g = new THREE.Group(); g.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2); g.rotation.y = rot; group = { obj: g, list: [], name: 'köprü', bridge: true };
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.5 });
    const W = type === 'cant' ? 28 : 32;
    const deckM = new THREE.Mesh(new THREE.BoxGeometry(L, 5, W), mat); deckM.position.y = deck; g.add(deckM);
    const road = new THREE.Mesh(new THREE.BoxGeometry(L, 0.3, W - 4), new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.9 })); road.position.y = deck + 2.6; g.add(road);
    addCollider(g.position.x, g.position.z, rot, L, W, deck - 3, deck + 3);
    const towersX = towers.map(f => (f - 0.5) * L);
    for (const tx of towersX) {
      const th = type === 'cant' ? towerH : towerH;
      for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(type === 'cant' ? 10 : 9, th, 7), mat); leg.position.set(tx, th / 2, s * (W / 2 - 1)); g.add(leg); }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(8, 6, W), mat); beam.position.set(tx, th - 4, 0); g.add(beam);
      const beam2 = beam.clone(); beam2.position.y = th * 0.62; g.add(beam2);
      const cxw = Math.cos(rot) * tx, czw = -Math.sin(rot) * tx;
      addCollider(g.position.x + cxw, g.position.z + czw, rot, 12, W + 6, -5, th);
    }
    if (type === 'susp') { // ana kablolar
      const cableM = new THREE.MeshStandardMaterial({ color: 0x333638, roughness: 0.5, metalness: 0.7 });
      const ends = [-L / 2, ...towersX, L / 2];
      for (const s of [-1, 1]) for (let i = 0; i < ends.length - 1; i++) {
        const a = ends[i], b = ends[i + 1], ya = (i === 0 ? deck + 4 : towerH - 2), yb = (i === ends.length - 2 ? deck + 4 : towerH - 2);
        const pts = []; for (let t = 0; t <= 16; t++) { const u = t / 16; const sag = (i === 0 || i === ends.length - 2) ? 0.15 : 1; pts.push(new THREE.Vector3(a + (b - a) * u, ya + (yb - ya) * u - Math.sin(u * Math.PI) * (towerH - deck - 8) * sag * 0.95, s * (W / 2 - 1))); }
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.9, 5), cableM));
      }
      // askı halatları
      const hp = [];
      for (let i = 1; i < ends.length - 2; i++) { const a = ends[i], b = ends[i + 1]; for (let t = 1; t < 20; t++) { const u = t / 20, x = a + (b - a) * u, y = towerH - 2 - Math.sin(u * Math.PI) * (towerH - deck - 8) * 0.95; for (const s of [-1, 1]) hp.push(x, deck + 2, s * (W / 2 - 1), x, y, s * (W / 2 - 1)); } }
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
      g.add(new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: 0x44484a })));
    } else { // konsol kafes
      const tm = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.5, wireframe: true });
      const truss = new THREE.Mesh(new THREE.BoxGeometry(L * 0.9, 28, W, 40, 2, 1), tm); truss.position.y = deck + 16; g.add(truss);
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(g); group = null;
  }
  onProgress(0.9);

  // ---- Pistler
  const rwCanvas = document.createElement('canvas'); rwCanvas.width = 256; rwCanvas.height = 4096;
  const rc = rwCanvas.getContext('2d');
  rc.fillStyle = '#2c2d30'; rc.fillRect(0, 0, 256, 4096);
  for (let i = 0; i < 9000; i++) { rc.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '90,90,90'},0.12)`; rc.fillRect(R() * 256, R() * 4096, 2, 3 + R() * 10); }
  rc.fillStyle = 'rgba(20,20,20,0.5)'; for (const y of [140, 3956]) for (let i = -10; i < 10; i++) rc.fillRect(128 + i * 3 + (R() - 0.5) * 20, y - 120 + R() * 240, 9, 40 + R() * 60); // lastik izleri
  rc.fillStyle = '#e8e8e0';
  rc.fillRect(10, 0, 4, 4096); rc.fillRect(242, 0, 4, 4096);
  for (let y = 360; y < 3740; y += 56) rc.fillRect(126, y, 4, 34);
  for (const y0 of [8, 4096 - 8 - 34]) for (let i = 0; i < 16; i++) { const x = 20 + i * 14 + (i >= 8 ? 6 : 0); rc.fillRect(x, y0, 7, 34); }
  for (const y0 of [290, 4096 - 290 - 50]) { rc.fillRect(62, y0, 20, 50); rc.fillRect(174, y0, 20, 50); }
  for (const y0 of [150, 4096 - 150 - 24, 440, 4096 - 440 - 24]) for (const x of [40, 64, 172, 196]) rc.fillRect(x, y0, 12, 24);
  const rwTex = new THREE.CanvasTexture(rwCanvas); rwTex.colorSpace = THREE.SRGBColorSpace; rwTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const rwMat = new THREE.MeshStandardMaterial({ map: rwTex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const spawns = []; const lightPts = [], lightCols = [];
  const runways = [];
  for (const [apt, lat, lon, hdg, len, wid, names] of RUNWAYS) {
    const [x, z] = ll(lat, lon), h = hdg * Math.PI / 180;
    const geo = new THREE.PlaneGeometry(wid, len); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, rwMat); m.position.set(x, LAND_Y + 0.05, z); m.rotation.y = -h; m.receiveShadow = true; scene.add(m);
    const dx = Math.sin(h), dz = -Math.cos(h);
    runways.push({ apt, x, z, h, len, wid });
    // iki yön için kalkış noktaları
    spawns.push({ id: apt + names[0], label: `${apt} · Pist ${names[0]}`, x: x - dx * (len / 2 - 90), z: z - dz * (len / 2 - 90), heading: hdg, ground: true });
    spawns.push({ id: apt + names[1], label: `${apt} · Pist ${names[1]}`, x: x + dx * (len / 2 - 90), z: z + dz * (len / 2 - 90), heading: (hdg + 180) % 360, ground: true });
    // pist ışıkları
    for (let s = -len / 2; s <= len / 2; s += 60) for (const side of [-1, 1]) {
      const px = x + dx * s + dz * -side * (wid / 2 + 2) * -1, pz = z + dz * s + dx * side * (wid / 2 + 2) * -1;
      lightPts.push(px, LAND_Y + 0.6, pz); const edge = Math.abs(s) > len / 2 - 70; lightCols.push(edge ? (s > 0 ? 1 : 0.2) : 1, edge ? (s > 0 ? 0.2 : 1) : 0.92, edge ? 0.2 : 0.7);
    }
    for (let s = 60; s <= 900; s += 60) for (const end of [-1, 1]) { // yaklaşma ışıkları
      const px = x + dx * end * (len / 2 + s), pz = z + dz * end * (len / 2 + s);
      if (!isLand(px, pz)) continue; lightPts.push(px, LAND_Y + 1, pz); lightCols.push(1, 1, 0.85);
    }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lightPts, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lightCols, 3));
  // ---- New York'un ahşap su kuleleri
  {
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.9 });
    const tank = new THREE.CylinderGeometry(2.6, 2.6, 4.6, 12).translate(0, 4.6, 0), roof = new THREE.ConeGeometry(2.9, 2.2, 12).translate(0, 8.0, 0);
    const legs = new THREE.BoxGeometry(4.2, 2.3, 4.2).translate(0, 1.15, 0);
    const g = mergeGeometries([tank.toNonIndexed(), roof.toNonIndexed(), legs.toNonIndexed()]);
    const n = waterTowers.length / 3, im = new THREE.InstancedMesh(g, wood, n), d = new THREE.Object3D();
    for (let i = 0; i < n; i++) { d.position.set(waterTowers[i * 3], waterTowers[i * 3 + 1], waterTowers[i * 3 + 2]); d.rotation.y = R() * 6.28; d.scale.setScalar(0.85 + R() * 0.4); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
    im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }
  const obsGeo = new THREE.BufferGeometry(); obsGeo.setAttribute('position', new THREE.Float32BufferAttribute(obstacleLights, 3));
  const obsMat = new THREE.PointsMaterial({ color: 0xff2a1a, size: 4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  scene.add(new THREE.Points(obsGeo, obsMat));
  // ---- gece trafiği: caddelerde hareket eden far ve stop lambaları
  const trafficU = { uTime: { value: 0 }, uNight: cityUniforms.uNight };
  {
    const st = [], dr = [], ln = [], sp = [], ph = [], cl = [];
    const addSeg = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0); if (L < 120) return;
      const dx = (x1 - x0) / L, dz = (z1 - z0) / L, nx = -dz, nz = dx;
      for (const side of [-1, 1]) {
        const cars = Math.floor(L / 55 * (0.6 + R() * 0.6));
        for (let i = 0; i < cars; i++) {
          const ox = nx * side * 4, oz = nz * side * 4;
          if (side > 0) { st.push(x0 + ox, LAND_Y + 1.2, z0 + oz); dr.push(dx, 0, dz); } else { st.push(x1 + ox, LAND_Y + 1.2, z1 + oz); dr.push(-dx, 0, -dz); }
          ln.push(L); sp.push(7 + R() * 9); ph.push(R() * L);
          const head = R() < 0.5; cl.push(head ? 1 : 1, head ? 0.92 : 0.12, head ? 0.75 : 0.08);
        }
      }
    };
    const runs = (pt, n, stepLen, test) => { let s0 = null; for (let i = 0; i <= n; i++) { const ok = i < n && test(pt(i)); if (ok && s0 === null) s0 = i; if (!ok && s0 !== null) { const a = pt(s0), b = pt(i - 1); addSeg(a[0], a[1], b[0], b[1]); s0 = null; } } };
    const onMan = (p) => code(p[0], p[1]) > 200;
    for (let m = -12; m <= 12; m++) runs((i) => g2w(-6000 + i * 40, m * 260 + 15), 540, 40, onMan); // bulvarlar
    for (let k = -75; k <= 195; k += 2) runs((i) => g2w(k * 80 + 9, -3200 + i * 40), 160, 40, onMan); // sokaklar
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); tg.setAttribute('dir', new THREE.Float32BufferAttribute(dr, 3));
    tg.setAttribute('len', new THREE.Float32BufferAttribute(ln, 1)); tg.setAttribute('spd', new THREE.Float32BufferAttribute(sp, 1));
    tg.setAttribute('phase', new THREE.Float32BufferAttribute(ph, 1)); tg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    const tm = new THREE.ShaderMaterial({ uniforms: trafficU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: `attribute vec3 dir; attribute float len, spd, phase; attribute vec3 color; uniform float uTime, uNight; varying vec3 vC; varying float vA;
        #include <common>
        #include <logdepthbuf_pars_vertex>
        void main() { vec3 p = position + dir * mod(phase + uTime * spd, len); vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv; gl_PointSize = clamp(1400.0 / -mv.z, 1.2, 5.0) * step(0.05, uNight); vC = color; vA = uNight * clamp(1.0 - (-mv.z - 6000.0) / 9000.0, 0.0, 1.0);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        #include <common>
        #include <logdepthbuf_pars_fragment>
        void main() {
          #include <logdepthbuf_fragment>
          vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.1, length(c)) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC * 1.6, a); }`,
    });
    const tp = new THREE.Points(tg, tm); tp.frustumCulled = false; scene.add(tp);
  }
  const lightsMat = new THREE.PointsMaterial({ size: 3.5, vertexColors: true, sizeAttenuation: false, transparent: true, opacity: 0.0, depthWrite: false });
  scene.add(new THREE.Points(lg, lightsMat));
  // havadan başlangıç noktaları
  const air = (id, label, lat, lon, alt, hdg) => { const [x, z] = ll(lat, lon); spawns.push({ id, label, x, z, alt, heading: hdg, ground: false }); };
  air('hudson', 'Havada · Hudson Nehri üzerinde, Manhattan\'a doğru', 40.6650, -74.0350, 450, 20);
  air('liberty', 'Havada · Özgürlük Heykeli yakını', 40.6600, -74.0700, 300, 45);
  air('high', 'Havada · 3000 m, şehrin üstünde', 40.6200, -73.9500, 3000, 330);
  const heliSpawn = (() => { const [x, z] = ll(40.7012, -74.0091); return { x, z }; })();
  spawns.push({ id: 'heliport', label: 'Downtown Manhattan Helipad\'i (helikopter için)', x: heliSpawn.x, z: heliSpawn.z, heading: 200, ground: true });
  // helipad
  {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x2 = c.getContext('2d');
    x2.fillStyle = '#3a3d40'; x2.fillRect(0, 0, 256, 256); x2.strokeStyle = '#f2d14b'; x2.lineWidth = 10; x2.beginPath(); x2.arc(128, 128, 110, 0, 7); x2.stroke();
    x2.fillStyle = '#fff'; x2.font = 'bold 150px sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText('H', 128, 135);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 2.5, 32), [new THREE.MeshStandardMaterial({ color: 0x55585b }), new THREE.MeshStandardMaterial({ map: t }), new THREE.MeshStandardMaterial({ color: 0x55585b })]);
    pad.position.set(heliSpawn.x, LAND_Y + 0.2, heliSpawn.z); pad.receiveShadow = true; scene.add(pad);
    addCollider(heliSpawn.x, heliSpawn.z, 0, 30, 30, -5, LAND_Y + 1.45).pad = true;
  }

  // ---- Mini harita
  const mini = document.createElement('canvas'); mini.width = mini.height = 1024;
  const mm = mini.getContext('2d'); mm.drawImage(col, 0, 0, 1024, 1024);
  mm.fillStyle = 'rgba(200,200,190,0.5)';
  for (const r of runways) { const s = 1024 / (2 * HALF); mm.save(); mm.translate((r.x + HALF) * s, (r.z + HALF) * s); mm.rotate(r.h); mm.fillRect(-1.5, -r.len * s / 2, 3, r.len * s); mm.restore(); }

  onProgress(1);
  const groundAt = (x, z, y = 1e9) => {
    let base, water;
    if (Math.abs(x) < HALF && Math.abs(z) < HALF) { const land = isLand(x, z); base = land ? LAND_Y : 0; water = !land; }
    else { const t = terrainAt(x, z); water = t < 0.3; base = water ? 0 : t; }
    const roof = roofAt(x, z, y);
    if (roof > base) return { y: roof, water: false, roof: true };
    return { y: base, water, roof: false };
  };
  // Patlama yarıçapındaki binaları, kuleleri, köprüleri yık
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const kill = (c, out) => {
    if (c.dead) return; c.dead = true; c.y1 = -1e9;
    if (c.im) { c.im.setMatrixAt(c.idx, zero); c.im.instanceMatrix.needsUpdate = true; }
    out.push({ x: c.x, z: c.z, y0: Math.max(c.y0 + 6, 0), h: c.h0 - Math.max(c.y0 + 6, 0), w: Math.max(c.hw, c.hd) * 2 });
    if (c.grp && !c.grp.dead) { c.grp.dead = true; c.grp.obj.visible = false; out.name = c.grp.name; for (const o of c.grp.list) kill(o, out); }
  };
  const destroy = (x, y, z, r) => {
    const out = [];
    for (let ix = Math.floor((x - r) / CELL); ix <= Math.floor((x + r) / CELL); ix++)
      for (let iz = Math.floor((z - r) / CELL); iz <= Math.floor((z + r) / CELL); iz++) {
        const a = grid.get(ix * 100003 + iz); if (!a) continue;
        for (const c of a) {
          if (c.dead || c.pad) continue;
          const d = Math.max(0, Math.hypot(c.x - x, c.z - z) - Math.min(c.hw, c.hd));
          if (d < r && y > c.y0 - r && y < c.h0 + r) kill(c, out);
        }
      }
    return out;
  };
  const findBuilding = (x, z, r, minH = 15, maxH = 1e9) => {
    let best = null, bd = 1e9;
    for (let ix = Math.floor((x - r) / CELL); ix <= Math.floor((x + r) / CELL); ix++)
      for (let iz = Math.floor((z - r) / CELL); iz <= Math.floor((z + r) / CELL); iz++) {
        const a = grid.get(ix * 100003 + iz); if (!a) continue;
        for (const c of a) { if (c.dead || c.grp || c.pad || c.hw < 6) continue; const h = c.h0 - Math.max(c.y0 + 6, 0); if (h < minH || h > maxH) continue; const d = Math.hypot(c.x - x, c.z - z); if (d < r && d < bd) { bd = d; best = c; } }
      }
    return best;
  };
  const query = (x, z, r) => { const out = new Set();
    for (let ix = Math.floor((x - r) / CELL); ix <= Math.floor((x + r) / CELL); ix++) for (let iz = Math.floor((z - r) / CELL); iz <= Math.floor((z + r) / CELL); iz++) {
      const a = grid.get(ix * 100003 + iz); if (a) for (const c of a) if (!c.dead && Math.hypot(c.x - x, c.z - z) < r) out.add(c); }
    return [...out]; };
  const addBox = (x, z, rot, w, d, y0, y1) => addCollider(x, z, rot, w, d, y0, y1);
  return { groundAt, hit, isLand, destroy, findBuilding, query, addBox, spawns, runways, mini, buildingCount: total, lightsMat, obsMat, trafficU, beacons: scene };
}

export const LANDMARK_LABELS = [...LANDMARKS.map(l => ({ name: l.name, p: ll(l.at[0], l.at[1]) })), { name: 'Özgürlük Heykeli', p: ll(40.6892, -74.0445) }, { name: 'Central Park', p: ll(40.7825, -73.9655) }];
