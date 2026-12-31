// Fiyort Jeti arazileri: bir kez çalışır, arazi-<harita>.bin üretir.   node arazi-uret.mjs fiyort
// Sırt gürültüsü + alan bükme > yamaç olukları > hidrolik erozyon (3 milyon damla) > dik yamaç sınırı.
// Harita z yönünde kusursuz tekrar eder; oyunda fiyort hiç bitmez.
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { HARITA } from './haritalar.js';
const AD = process.argv[2] || 'fiyort', K = HARITA[AD], TOH = K.tohum;
const NX = 1024, NZ = 2048, C = 6, L = NZ * C, TAU = Math.PI * 2;
let seed = 90210;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y, s) => { s += TOH; let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// z'de tekrar eden gradyan gürültüsü; hücre boyu L'yi tam bölmeli
function noise(x, z, cell, s) {
  const per = Math.round(L / cell), fx = x / cell, fz = z / cell, ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
  const g = (a, b, dx, dz) => { const t = hash(a, ((b % per) + per) % per, s) * TAU; return Math.cos(t) * dx + Math.sin(t) * dz; };
  const w = t => t * t * t * (t * (t * 6 - 15) + 10), U = w(u), V = w(v);
  const p = g(ix, iz, u, v), q = g(ix + 1, iz, u - 1, v), r = g(ix, iz + 1, u, v - 1), k = g(ix + 1, iz + 1, u - 1, v - 1);
  return (p + (q - p) * U + (r - p) * V + (p - q - r + k) * U * V) * 1.5;
}
const fbm = (x, z, cell, o, s) => { let a = 1, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * noise(x, z, cell, s + i); n += a; a *= .5; cell /= 2; } return t / n; };
const ridge = (x, z, cell, o, s) => { let a = 1, t = 0, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(noise(x, z, cell, s + i)) * 1.35; r = Math.max(0, r); r *= r; t += a * r * w; n += a; w = Math.min(1, r * 1.6); a *= .5; cell /= 2; } return t / n; };
const cx = K.merkez, KOPRU = K.kopru;
const half = z => { let w = K.yari0 + K.yari(z); const dar = Math.min(235, K.yari0); for (const b of KOPRU) { const t = Math.exp(-(((z - b) / 420) ** 2)); w += (dar - w) * t; } return w; };
const H = new Float32Array(NX * NZ);
const ada = []; if (K.tur === 'dag') for (const [z, side, r, hh] of [[600, 1, 62, 90], [1700, -1, 48, 120], [4300, 1, 85, 75], [5200, -1, 55, 150], [6500, 1, 70, 110], [7500, -1, 50, 95], [10100, 1, 60, 135], [11300, -1, 75, 85]]) ada.push({ x: cx(z) + side * half(z) * .62, z, r, h: hh });
// tropik takımada: yan yana dizilmiş dik kireç taşı kuleler, kumsal etekler
const kule = []; const Y = K.sik; if (K.tur === 'ada') for (let z = 0; z < L; z += Y ? Y.dz : 384) for (let x = -2900; x <= 2900; x += Y ? Y.dx : 330) { const a = rnd(), b = rnd(), c = rnd(), e = rnd(), px = x + (a - .5) * 260, pz = z + (b - .5) * 300, m = Math.abs(px - cx(pz)); const R = Y ? Y.r0 + c * c * Y.r1 : 45 + c * c * 190 + (m > 900 ? 60 : 0); if (rnd() < (Y ? Y.bos : .36) || m < (Y ? Y.yol : 175) + R * 1.15) continue; kule.push({ x: px, z: pz, r: R, h: Y ? Y.h0 + e * Y.h1 + R * .5 : 70 + e * 230 + R * .7, k: sm(110, 220, R) }); }
function adaH(x, z, wx, wz) { let h = -42; const kx = x + (wx - x) * .55, kz = z + (wz - z) * .55, pur = fbm(x, z, 96, 4, 90); for (const a of kule) { let dz = kz - a.z; if (dz > L / 2) dz -= L; if (dz < -L / 2) dz += L; const dx = kx - a.x; if (Math.abs(dx) > a.r * 3 || Math.abs(dz) > a.r * 3) continue; const q = Math.hypot(dx, dz) / a.r + pur * .22; const g = Y ? a.h * (1 - .22 * q * q) * (1 - sm(.6, 1.04, q)) * (.86 + .22 * ridge(x, z, 192, 4, 61)) : a.h * (1 - sm(.42, 1.04, q) ** 1.35) * (.72 + .5 * ridge(x, z, 192, 4, 61)); a.h = Math.min(a.h, 60 + a.r * (Y ? Y.dik : 1.55)); const kum = 9 * (1 - sm(.95, 1.35 + a.k * .35, q)) - 42 * sm(1.15 + a.k * .3, 2.6, q); h = Math.max(h, g + kum); } return h; }
console.time('taban');
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = (i - 512) * C, z = j * C;
  const wx = x + 190 * fbm(x, z, 768, 4, 11) + 40 * fbm(x, z, 192, 3, 77), wz = z + 190 * fbm(x, z, 768, 4, 31);
  const side = x > cx(z) ? 1 : 0, kopru = Math.max(0, ...KOPRU.map(b => Math.exp(-(((z - b) / 300) ** 2))));
  const d = Math.abs(x + ((wx - x) * .8 + 150 * noise(x + side * 7000, z, 512, 300 + side)) * (1 - kopru * .85) - cx(z)) - half(z);
  let h;
  if (K.tur === 'sehir') { // düz kıyı ovası, rıhtım, gerideki alçak tepeler
    let e = Math.abs(x - cx(z)) - half(z) + 14 * noise(x, z, 384, 21) * (1 - kopru), tp = 0; const zf = a => { let q = z - a; return q > L / 2 ? q - L : q < -L / 2 ? q + L : q; };
    if (K.halic && x < cx(z)) { const w = -(x - cx(K.halic.z)) - half(K.halic.z); if (w > -200) { const zc = K.halic.z - 520 * sm(250, K.halic.boy, w); e = Math.min(e, Math.abs(zf(zc)) - K.halic.en * (1 - .5 * sm(0, K.halic.boy, w)) + 400 * sm(K.halic.boy - 120, K.halic.boy + 200, w)); } }
    for (const [a, s, d, r, hh] of K.tepeler || []) { const q = Math.hypot(x - cx(a) - s * (half(a) + d), zf(a)) / r; if (q < 1.8) tp += hh * Math.exp(-q * q * 2.2) * sm(0, 130, e) * (1 - .85 * kopru); }
    const t = tp + K.tepe * sm(700, 2300, e) * (55 + 85 * (.5 + .5 * noise(x, z, 1536, 22)));
    h = e < 0 ? -2.5 - 44 * (1 - Math.exp(e / 55)) : 7.5 + 1.1 * noise(x, z, 768, 23) + t; h += sm(2680, 3060, Math.abs(x)) * (150 + 130 * fbm(x, z, 768, 5, 24)); H[j * NX + i] = h; continue; }
  if (K.tur === 'col') { // nehir kıyısı, rüzgârla dizilmiş kumullar, uzakta masa tepeler
    const e = Math.abs(x - cx(z)) - half(z) + 22 * noise(x, z, 512, 21), q = wx * .8 + wz * .35; const sirt = 1 - Math.abs(noise(q, wz * .35, 384, 31)) * 1.5, kucuk = 1 - Math.abs(noise(q, wz * .5, 96, 32)) * 1.4;
    h = e < 0 ? -2 - 40 * (1 - Math.exp(e / 60)) : 5 + 5 * sm(0, 160, e) + sm(120, 700, e) * (62 * Math.max(0, sirt) ** 1.4 * (.6 + .5 * noise(x, z, 1536, 33)) + 7 * Math.max(0, kucuk)); if (e > 0) { const m = sm(.18, .34, noise(wx, wz, 1536, 35)) * sm(900, 1500, e); h += m * (150 + 40 * noise(x, z, 192, 36)); }
    for (const [pz, s, dx, ph] of K.piramit) { let dz = z - pz; if (dz > L / 2) dz -= L; if (dz < -L / 2) dz += L; const r = ph * 1.05, k = Math.max(Math.abs(x - cx(pz) - s * (half(pz) + dx - 250)), Math.abs(dz)) / r; if (k < 1.7) h = h * sm(1.05, 1.7, k) + 9 * (1 - sm(1.05, 1.7, k)); if (k < 1) h = 9 + (1 - k) * ph; }
    H[j * NX + i] = h; continue; }
  if (K.tur === 'ada') { h = adaH(x, z, wx, wz); H[j * NX + i] = h; continue; }
  if (K.tur === 'kanyon' && d >= 0) { // düz tabakalı kaya: basamak basamak yükselen duvarlar, üstte masa dağları
    const v = 250 * (1 - Math.exp(-d / 55)) + 210 * sm(150, 900, d + 260 * noise(wx, wz, 768, 33)) * sm(-.25, .25, noise(wx, wz, 768, 44)) + 170 * ridge(wx, wz, 768, 5, 52) * sm(40, 500, d) + 12 * fbm(x, z, 96, 4, 91);
    const b = 62, q = v / b, f = q - Math.floor(q); h = (Math.floor(q) + sm(.52, .98, f) * .86 + f * .14) * b; h = Math.max(h, 2 + d * .12); H[j * NX + i] = h; continue; }
  if (d < 0) h = -70 * (1 - Math.exp(d / 70)) - 1 + 1.2 * noise(x, z, 48, 5);
  else {
    const yumusak = sm(-.22 - (K.yumus || 0), .12 - (K.yumus || 0), noise(side * 5000 + 300, z, 1536, 200 + side)) * (1 - kopru);   // köylerin kurulduğu yumuşak kıyılar
    const m = Math.max(0, d - 230 * yumusak);
    const R = ridge(wx, wz, 1536, 7, 40), R2 = ridge(wx + 900, wz, 768, 6, 60);
    const e = 1 - Math.exp(-m / 430);
    h = (6 + 26 * sm(0, 230, d)) * yumusak + (1 - yumusak) * 95 * (1 - Math.exp(-d / 32)) + 150 * (1 - Math.exp(-m / 95));
    h += e * (90 + .13 * m + 980 * Math.pow(R, 1.25) + 300 * R2 * R);
    h += 14 * fbm(x, z, 96, 4, 90) * sm(0, 120, d);
    h *= 1 - .3 * sm(1700, 2900, Math.abs(x));
  }
  for (const [pz, s, dx, r, ph] of K.koni || []) { let dz = z - pz; if (dz > L / 2) dz -= L; if (dz < -L / 2) dz += L; const q = Math.hypot(x - cx(pz) - s * dx, dz) / r * (1 + .1 * fbm(x, z, 384, 3, 160)); if (q < 1 && d > 0) { const v = ph * (1 - q) ** 1.35, kr = .17; h = Math.max(h * sm(.35, 1, q), q < kr ? ph * (1 - kr) ** 1.35 - 130 * (1 - sm(.5, 1, q / kr)) : v) + 10 * fbm(x, z, 96, 3, 161) * sm(0, 60, d); } }
  for (const a of ada) { const q = Math.hypot(x - a.x, z - a.z) / a.r * (1 + .45 * fbm(x, z, 96, 3, 140)); if (q < 2) h = Math.max(h, a.h * (1 - sm(.15, 1.15, q)) * (1 + .4 * fbm(x, z, 48, 3, 150)) - 12 * sm(.9, 2, q)); }
  H[j * NX + i] = h;
}
console.timeEnd('taban');
const at = (i, j) => H[(((j % NZ) + NZ) % NZ) * NX + Math.min(NX - 1, Math.max(0, i))];
// yamaç yönünü izleyen oluklar
if (K.tur !== 'col') { const G = new Float32Array(H.length);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const gx = (at(i + 4, j) - at(i - 4, j)) / 48, gz = (at(i, j + 4) - at(i, j - 4)) / 48, s = Math.hypot(gx, gz), h = H[j * NX + i];
    if (s < .15 || h < 5) continue; const x = (i - 512) * C, z = j * C;
    // eğime dik eksende dalga: iki yönlü gürültüyü eğime göre karıştır
    const a = noise(x, z * 1, 96, 170), kx = Math.abs(gx) / s;
    const g = (1 - Math.abs(noise(x * .25, z, 48, 180) + a * .4) * 1.7) * kx + (1 - Math.abs(noise(x, z, 48, 190) * .8 + a * .4) * 1.7) * (1 - kx);
    G[j * NX + i] = -22 * Math.max(0, g) ** 2 * sm(.3, 1.1, s) * sm(8, 60, h);
  } for (let k = 0; k < H.length; k++) H[k] += G[k]; }
// hidrolik erozyon
const flow = new Float32Array(H.length), DAMLA = K.damla, RAD = 3, br = [];
{ let t = 0; for (let b = -RAD; b <= RAD; b++) for (let a = -RAD; a <= RAD; a++) { const w = Math.max(0, RAD - Math.hypot(a, b)); if (w) { br.push([a, b, w]); t += w; } } br.forEach(b => b[2] /= t); }
const bn = br.length, bi = Int32Array.from(br, b => b[0]), bj = Int32Array.from(br, b => b[1]), bw = Float32Array.from(br, b => b[2]);
console.time('erozyon');
for (let n = 0; n < DAMLA; n++) {
  let x = RAD + rnd() * (NX - 2 * RAD - 2), z = rnd() * NZ, dx = 0, dz = 0, v = 1, water = 1, sed = 0;
  for (let s = 0; s < 64; s++) {
    const i = x | 0, j = z | 0, u = x - i, w = z - j, j1 = (j + 1) % NZ, a = H[j * NX + i], b = H[j * NX + i + 1], c = H[j1 * NX + i], d = H[j1 * NX + i + 1];
    const h0 = a * (1 - u) * (1 - w) + b * u * (1 - w) + c * (1 - u) * w + d * u * w; if (h0 < -6) break;
    const gx = ((b - a) * (1 - w) + (d - c) * w) / C, gz = ((c - a) * (1 - u) + (d - b) * u) / C;
    dx = dx * .08 - gx * .92; dz = dz * .08 - gz * .92; const l = Math.hypot(dx, dz); if (l < 1e-5) break; dx /= l; dz /= l;
    const nx = x + dx; let nz = z + dz; if (nz < 0) nz += NZ; if (nz >= NZ) nz -= NZ; if (nx < RAD + 1 || nx > NX - RAD - 3) break;
    const I = nx | 0, J = nz | 0, U = nx - I, W = nz - J, J1 = (J + 1) % NZ;
    const h1 = H[J * NX + I] * (1 - U) * (1 - W) + H[J * NX + I + 1] * U * (1 - W) + H[J1 * NX + I] * (1 - U) * W + H[J1 * NX + I + 1] * U * W;
    const dh = (h1 - h0) / C, cap = Math.max(-dh, .012) * v * water * 5.5; flow[j * NX + i] += water;
    if (sed > cap || dh > 0) {
      const dep = dh > 0 ? Math.min(dh * C * .5, sed) : (sed - cap) * .12; sed -= dep;
      H[j * NX + i] += dep * (1 - u) * (1 - w); H[j * NX + i + 1] += dep * u * (1 - w); H[j1 * NX + i] += dep * (1 - u) * w; H[j1 * NX + i + 1] += dep * u * w;
    } else {
      const er = Math.min((cap - sed) * .28, -dh * C); for (let k = 0; k < bn; k++) { let q = j + bj[k]; if (q < 0) q += NZ; else if (q >= NZ) q -= NZ; H[q * NX + i + bi[k]] -= er * bw[k]; } sed += er;
    }
    v = Math.min(5, Math.sqrt(Math.max(.01, v * v - dh * 3.2))); water *= .975; x = nx; z = nz;
  }
}
console.timeEnd('erozyon');
// fazla dik yamaçları kaydır (72 dereceden dik olmasın)
for (let it = 0; it < 24; it++) for (let j = 0; j < NZ; j++) for (let i = 1; i < NX - 1; i++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
  const k = j * NX + i, q = ((j + b) % NZ) * NX + i + a, m = (K.sik ? 6 : 3) * C * Math.hypot(a, b), d = H[k] - H[q]; if (Math.abs(d) > m) { const t = (Math.abs(d) - m) * .3 * Math.sign(d); H[k] -= t; H[q] += t; }
}
// uçuş yolunda kaya kalmasın
for (let j = 0; j < NZ; j++) { const z = j * C, c = cx(z), w = Math.min(135, half(z) - 60); for (let i = 0; i < NX; i++) { const d = Math.abs((i - 512) * C - c), t = 1 - sm(w - 30, w + 40, d); if (t > 0) H[j * NX + i] = Math.min(H[j * NX + i], H[j * NX + i] * (1 - t) - 40 * t); } }
let mx = 0, mn = 0, avg = 0; for (const h of H) { mx = Math.max(mx, h); mn = Math.min(mn, h); avg += h; }
console.log('yükseklik', mn.toFixed(1), mx.toFixed(1), 'ort', (avg / H.length).toFixed(1));
// paket: int16 (1/6 m), z farkı, bayt düzlemleri + yarım çözünürlükte su izi
const Q = new Int16Array(H.length); for (let k = 0; k < H.length; k++) Q[k] = Math.round(Math.max(-90, H[k]) * 6);
const out = new Uint8Array(NX * NZ * 2 + (NX / 2) * (NZ / 2));
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, l = i ? Q[k - 1] : 0, u = j ? Q[k - NX] : 0, ul = i && j ? Q[k - NX - 1] : 0; const d = Q[k] - (l + u - ul), zz = ((d << 1) ^ (d >> 31)) & 0xffff; out[k] = zz & 255; out[NX * NZ + k] = zz >> 8; }
for (let j = 0; j < NZ / 2; j++) for (let i = 0; i < NX / 2; i++) { const k = 2 * j * NX + 2 * i, f = (flow[k] + flow[k + 1] + flow[k + NX] + flow[k + NX + 1]) / 4; out[NX * NZ * 2 + j * NX / 2 + i] = Math.min(255, Math.log2(1 + f) * 30) & 0xf8; }
const gz = gzipSync(out, { level: 9 }); writeFileSync(new URL(`./arazi-${AD}.bin`, import.meta.url), gz); console.log(AD, (gz.length / 1e6).toFixed(2), 'MB');
// önizleme (gölgeli kabartma, PPM)
if (process.argv[3]) { const P = Buffer.alloc(NX * NZ * 3); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const h = at(i, j), gx = (at(i + 1, j) - at(i - 1, j)) / 12, gz = (at(i, j + 1) - at(i, j - 1)) / 12, s = Math.max(0, (.5 - gx * .6 - gz * .5) / Math.sqrt(1 + gx * gx + gz * gz)), k = (j * NX + i) * 3; if (h < 0) { P[k] = 30; P[k + 1] = 90 + h; P[k + 2] = 170 + h; } else { const b = 40 + 190 * s; P[k] = b; P[k + 1] = b; P[k + 2] = b * (h > 600 ? 1.1 : .85); } } writeFileSync(process.argv[3], Buffer.concat([Buffer.from(`P6 ${NX} ${NZ} 255\n`), P])); }
