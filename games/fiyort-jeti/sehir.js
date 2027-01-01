// Büyük şehirler: 96 m'lik ada düzeni, binaların yeri, çarpma sorguları ve bina malzemesinin GLSL'i.
// Her şey sabit tohumdan üretilir; online'da herkes aynı şehri görür.
export const ADA = 96, AX = 64, AZ = 128;
const mod = (a, n) => ((a % n) + n) % n, sik = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// biçim: 0 kutu, 1 silindir, 2 piramit, 3 kubbe, 4 koni
// stil: 0 taş, 1 cam cephe, 2 apartman, 3 düz, 4 ışıklı pano, 5 uyarı lambası, 6 şerit pencere
export const sehir = { var: false, kutu: [], hucre: null, tip: null, park: [] };
const RENK = { tas: ['#b9ab95', '#a39a8c', '#c8bda8', '#8f857a', '#9b8a76'], cam: ['#3c4a55', '#2f3e4b', '#46525a', '#39454a', '#504a44'], ev: ['#c9b79c', '#b98f72', '#d6cbb8', '#a8735a', '#cbb58d', '#b7b2a8', '#9f5f4a', '#d9d2c4'], serit: ['#8d9298', '#a7a59f', '#6f7780', '#b8b3a8'] };

// ---------------------------------------------------------------- simge yapılar
const TAS = '#cfc7b6', KURSUN = '#66747c', KIREMIT = '#8d4028', BEYAZ = '#e6e0d2';
const EN = { ayasofya: [48, 48], sultanahmet: [48, 62], topkapi: [60, 80], galata: [16, 16], galatakopru: [0, 0], kiz: [0, 0], dolmabahce: [30, 145], haydarpasa: [34, 60], ortakoy: [22, 22], camlicacami: [75, 80], camlicakule: [24, 24], rumeli: [0, 0], anadolu: [0, 0], beylerbeyi: [20, 42] };
const BOY = { ayasofya: 1.4, sultanahmet: 1.35, galata: 1.5, kiz: 1.4, ortakoy: 1.4, haydarpasa: 1.15 };
function simgeYeri(h, H, merkez) { return (h.simge || []).map(([tur, z, s, d]) => { const c = merkez(z); let r = 60; const zk = tur === 'galatakopru' ? z + 300 : z; while (r < 1100 && H(c + s * r, zk) < 2) r += 3; const x = c + s * (r + d), [a, b] = EN[tur].map(q => q * (BOY[tur] || 1)); let mn = 1e9, mx = -1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const y = H(x + i * a / 2, z + j * b / 2); mn = Math.min(mn, y); mx = Math.max(mx, y); } return { tur, x, z, s, a, b, mn, mx, kiyi: c + s * r }; }); }
function simgeKur(o, S, H) {
  const { x: X, z: Z, s, tur } = o, Y = tur === 'kiz' ? 0 : Math.max(o.mn, o.mx - 3), F = BOY[tur] || 1;
  const k = (bicim, dx, y, dz, w, yuk, dp, renk, stil = 3, kati = true) => {
    dx *= F; dz *= F; w *= F; dp *= F; yuk *= F; y = Y + (y - Y) * F; const px = X + dx, pz = Z + dz; S.kutu.push([bicim, px, y, pz, w, yuk, dp, renk, stil, .37]); if (!kati) return; const e = { x: px, z: pz, a: w / 2, b: dp / 2, ust: y + yuk, yuvar: bicim === 1 || bicim === 3 };
    for (let j = Math.floor((pz - e.b) / ADA); j <= Math.floor((pz + e.b) / ADA); j++) for (let i = Math.floor((px - e.a) / ADA); i <= Math.floor((px + e.a) / ADA); i++) { const n = mod(j, AZ) * AX + i + AX / 2; (S.hucre[n] ||= []).push(e); } };
  const zemin = renk => k(0, 0, Y - (Y - o.mn + 4) / F, 0, o.a * 2 / F, (Y - o.mn + 5) / F, o.b * 2 / F, renk || '#a89f8e');
  const minare = (dx, dz, y, h, w = 3.6, renk = TAS) => { k(1, dx, y, dz, w * 1.5, h * .16, w * 1.5, renk); k(1, dx, y, dz, w, h, w, renk); for (const q of [.55, .76]) k(1, dx, y + h * q, dz, w * 1.6, 1.5, w * 1.6, BEYAZ, 3, false); k(4, dx, y + h, dz, w * 1.15, h * .2, w * 1.15, KURSUN, 3, false); };
  const kubbe = (dx, y, dz, w, h) => { k(1, dx, y, dz, w * 1.03, 3, w * 1.03, TAS, 0); k(3, dx, y + 3, dz, w, h, w, KURSUN); k(4, dx, y + 3 + h, dz, 1, 5, 1, '#d8b45a', 3, false); };
  if (tur === 'ayasofya') {
    zemin(); const d = '#b8795c', d2 = '#c79274'; k(0, 0, Y, 0, 66, 24, 70, d, 0); k(0, 0, Y + 24, 0, 46, 13, 46, d2, 0); for (const a of [-1, 1]) { for (const b of [-1, 1]) { k(0, a * 28, Y, b * 15, 13, 34, 9, d); k(2, a * 28, Y + 34, b * 15, 13, 5, 9, KURSUN, 3, false); } k(3, 0, Y + 22, a * 24, 37, 15, 37, KURSUN); k(3, a * 14, Y + 20, 32, 15, 7, 15, KURSUN, 3, false); }
    kubbe(0, Y + 36, 0, 36, 15); for (const [a, b, r] of [[1, 1, '#a9593f'], [-1, 1, TAS], [1, -1, TAS], [-1, -1, TAS]]) minare(a * 39, b * 40, Y, 62, 4.6, r);
  } else if (tur === 'sultanahmet' || tur === 'camlicacami') {
    const b = tur === 'camlicacami' ? 1.35 : 1, t = tur === 'camlicacami' ? BEYAZ : TAS, m = (b > 1 ? 86 : 64); zemin(); k(0, 0, Y, -12 * b, 60 * b, 20 * b, 60 * b, t, 0); k(0, 0, Y + 20 * b, -12 * b, 38 * b, 8 * b, 38 * b, t); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k(3, a * 17 * b, Y + 19 * b, (c * 17 - 12) * b, 25 * b, 12 * b, 25 * b, KURSUN); for (const a of [-1, 1]) for (const c of [-1, 1]) { k(3, a * 23 * b, Y + 19.5 * b, (c * 23 - 12) * b, 11 * b, 6.5 * b, 11 * b, KURSUN, 3, false); minare(a * 33 * b, (c * 33 - 12) * b, Y, m, 4 * b, t); }
    kubbe(0, Y + 27 * b, -12 * b, 27 * b, 13 * b); for (const a of [-1, 1]) { k(0, a * 28 * b, Y, 37 * b, 5 * b, 9 * b, 36 * b, t, 0); for (let i = 0; i < 5; i++) k(3, a * 28 * b, Y + 9 * b, (23 + i * 7) * b, 6 * b, 3.5 * b, 6 * b, KURSUN, 3, false); minare(a * 31 * b, 56 * b, Y, m * .88, 3.8 * b, t); } k(0, 0, Y, 54 * b, 60 * b, 9 * b, 5 * b, t, 0);
  } else if (tur === 'topkapi') {
    zemin('#7f8a5c'); for (const [a, c, w, d2, h] of [[-32, -40, 34, 30, 11], [30, -44, 44, 22, 10], [34, 0, 24, 48, 12], [-34, 8, 26, 40, 11], [0, 52, 84, 16, 13], [4, -14, 22, 20, 10]]) { k(0, a, Y, c, w, h, d2, BEYAZ, 2); k(2, a, Y + h, c, w * 1.08, 5, d2 * 1.08, KURSUN, 3, false); } k(0, -14, Y, 26, 11, 34, 11, BEYAZ, 0); k(4, -14, Y + 34, 26, 11, 17, 11, KURSUN, 3, false); for (const a of [-20, 20]) { k(1, a, Y, 61, 9, 20, 9, TAS); k(4, a, Y + 20, 61, 10, 12, 10, KURSUN, 3, false); }
  } else if (tur === 'galata') {
    zemin(); const t = '#b3a48c'; k(1, 0, Y, 0, 23, 9, 23, t); k(1, 0, Y, 0, 20, 52, 20, t, 0); k(1, 0, Y + 41, 0, 22, 1.4, 22, TAS, 3, false); k(1, 0, Y + 52, 0, 24, 2, 24, TAS); k(1, 0, Y + 54, 0, 17, 6, 17, t, 0); k(4, 0, Y + 60, 0, 22, 22, 22, '#5b6b78'); k(4, 0, Y + 81, 0, 1.2, 7, 1.2, '#d8b45a', 3, false);
  } else if (tur === 'galatakopru') { // Haliç'in ağzında alçak köprü
    const x0 = -70, kz = q => { let a = 0; while (a < 260 && H(X + x0, Z + q * a) < 3) a += 3; return a + 14; }, a = kz(-1), b = kz(1); k(0, x0, 6, (b - a) / 2, 20, 2.6, a + b, '#8b8d8c'); for (const q of [-9.4, 9.4]) k(0, x0 + q, 8.6, (b - a) / 2, .7, 1.4, a + b, '#cfd2d0', 3, false); for (let q = -a + 20; q < b - 10; q += 24) k(0, x0, -8, q, 13, 14, 4, '#77756f', 3, false); for (const q of [-13, 13]) for (const c of [-10, 10]) { k(0, x0 + c, 6, q + (b - a) / 2, 4, 13, 4, '#5f7f8c'); k(4, x0 + c, 19, q + (b - a) / 2, 5, 5, 5, KURSUN, 3, false); }
  } else if (tur === 'kiz') {
    k(1, 0, -12, 0, 50, 15.5, 50, '#8c8474'); k(0, 0, 2, 0, 34, 4, 28, '#b9b09c'); k(0, 5, 6, 0, 19, 9, 17, BEYAZ, 2); k(2, 5, 15, 0, 21, 4.5, 19, KIREMIT, 3, false); k(0, -8, 6, 0, 10, 21, 10, BEYAZ, 0); k(0, -8, 23, 0, 12.6, 1.2, 12.6, TAS, 3, false); k(1, -8, 27, 0, 7.6, 6, 7.6, BEYAZ, 0); k(3, -8, 33, 0, 8.6, 5, 8.6, KURSUN); k(4, -8, 38, 0, 1.4, 11, 1.4, '#cfd2d0', 3, false);
  } else if (tur === 'dolmabahce' || tur === 'beylerbeyi') {
    const b = tur === 'beylerbeyi'; zemin(BEYAZ); const w = b ? 24 : 32, l = b ? 68 : 118; k(0, 0, Y, 0, w, 15, b ? l : l * 2, BEYAZ, 2); k(0, 0, Y + 15, 0, w * 1.04, 1.4, (b ? l : l * 2) * 1.01, TAS, 3, false); k(0, 0, Y, 0, w * 1.3, 25, b ? 24 : 46, BEYAZ, 0); k(2, 0, Y + 25, 0, w * 1.32, 7, b ? 25 : 48, KURSUN, 3, false); if (!b) for (const a of [-1, 1]) { k(0, 0, Y, a * 98, w * 1.2, 19, 26, BEYAZ, 0); k(2, 0, Y + 19, a * 98, w * 1.22, 5, 27, KURSUN, 3, false); k(0, 0, Y, a * 134, 9, 25, 9, BEYAZ, 0); k(4, 0, Y + 25, a * 134, 8, 8, 8, KURSUN, 3, false); }
  } else if (tur === 'haydarpasa') {
    zemin(); const t = '#c0a57e'; k(0, 0, Y, 0, 30, 26, 96, t, 2); k(2, 0, Y + 26, 0, 32, 13, 98, '#6b4438', 3, false); for (const a of [-1, 1]) { k(1, -s * 14, Y, a * 46, 15, 36, 15, t, 0); k(4, -s * 14, Y + 36, a * 46, 17, 19, 17, '#55616a', 3, false); }
  } else if (tur === 'ortakoy') {
    zemin(TAS); k(0, 0, Y, 0, 22, 19, 22, '#ddd3bf', 0); k(0, 0, Y, s * 15, 26, 11, 13, '#ddd3bf', 2); for (const a of [-1, 1]) for (const c of [-1, 1]) k(0, a * 11, Y, c * 11, 3.4, 22, 3.4, BEYAZ); kubbe(0, Y + 18, 0, 20, 9.5); for (const a of [-1, 1]) minare(a * 14.5, 9, Y, 40, 2.8, BEYAZ);
  } else if (tur === 'camlicakule') {
    zemin(); k(1, 0, Y, 0, 38, 12, 38, '#3b4247', 1); for (let i = 0; i < 9; i++) k(1, 0, Y + 12 + i * 12, 0, 15 - i * .55, 12.1, 15 - i * .55, '#c7ccce'); for (let i = 0; i < 9; i++) { const w = 17 + 19 * Math.sin((i + 1) / 10 * Math.PI); k(1, 0, Y + 78 + i * 7, 0, w, 7.1, w, i % 2 ? '#39454c' : '#56646c', 1); } k(4, 0, Y + 141, 0, 9, 74, 9, '#d6d9da'); k(3, 0, Y + 214, 0, 2.6, 2.6, 2.6, '#ff2010', 5, false);
  } else if (tur === 'rumeli' || tur === 'anadolu') { // surlar yamaca basamak basamak oturur
    const t = '#a4977f', ku = tur === 'rumeli' ? [[0, -62, 23, 34], [0, 66, 23, 32], [s * 118, -30, 25, 34], [s * 96, 62, 11, 20], [s * 60, -74, 11, 20], [-s * 8, 4, 13, 24]] : [[0, -22, 14, 20], [0, 24, 14, 20], [s * 40, 0, 17, 25]], sira = tur === 'rumeli' ? [0, 5, 1, 3, 2, 4, 0] : [0, 1, 2, 0], y0 = (a, b) => Math.max(1, H(X + a, Z + b));
    for (const [a, b, w, h] of ku) { const y = y0(a, b); k(1, a, y - 10, b, w, h + 10, w, t, 3); k(1, a, y + h, b, w * 1.1, 2.4, w * 1.1, '#8d816b', 3); }
    for (let i = 0; i + 1 < sira.length; i++) { const A = ku[sira[i]], B = ku[sira[i + 1]], n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 7); for (let j = 1; j < n; j++) { const a = A[0] + (B[0] - A[0]) * j / n, b = A[1] + (B[1] - A[1]) * j / n, y = y0(a, b); k(0, a, y - 8, b, 7.4, 20 + (j % 2) * 1.6, 7.4, t); } }
  }
}
// kıyı boyunca ahşap yalılar
function yaliKur(h, S, H, merkez, kopruler, yerler, L) {
  const R = rng(1923), RK = ['#f0e9da', '#e9dfc6', '#a33b2c', '#d8a9a0', '#e3c98f', '#f4f1ea', '#7f4a35', '#b9c7c4', '#8d2f27'];
  for (const s of [-1, 1]) for (let z = 900; z < 8200;) { const w = 15 + R() * 15; z += w / 2; const c = merkez(z); let r = 60; while (r < 700 && H(c + s * r, z) < 6.6) r += 2; const d = 12 + R() * 4, x = c + s * (r + d / 2 + 3), y = H(x, z), bos = R() < .22 || r > 690 || y > 12 || Math.abs(H(x, z - w / 2) - y) > 3 || Math.abs(H(x, z + w / 2) - y) > 3 || kopruler.some(b => Math.abs(b - z) < 46) || yerler.some(o => Math.abs(o.z - z) < Math.max(o.b, 20) + (/rumeli|anadolu/.test(o.tur) ? 90 : 24) && Math.sign(o.x - c) === s);
    if (!bos) { const yk = 8 + R() * 6, rk = RK[R() * RK.length | 0], ek = (b, dx, yy, dz, a, yh, dp, renk, stil, kati) => { S.kutu.push([b, x + dx, yy, z + dz, a, yh, dp, renk, stil, R()]); if (!kati) return; const e = { x: x + dx, z: z + dz, a: a / 2, b: dp / 2, ust: yy + yh, yuvar: false }; for (let j = Math.floor((e.z - e.b) / ADA); j <= Math.floor((e.z + e.b) / ADA); j++) for (let i = Math.floor((e.x - e.a) / ADA); i <= Math.floor((e.x + e.a) / ADA); i++) { const n = mod(j, AZ) * AX + i + AX / 2; (S.hucre[n] ||= []).push(e); } };
      ek(0, 0, y - 3, 0, d, yk + 3, w, rk, 2, true); ek(2, 0, y + yk, 0, d * 1.14, 3.6, w * 1.1, '#84402a', 3, false); ek(0, -s * (d / 2 + .6), y + yk * .36, 0, 2, yk * .58, w * .38, rk, 2, false); ek(0, -s * (d / 2 + 2.2), y - 2, 0, 4.4, 2.3, w, '#b8b1a2', 3, false); }
    z += w / 2 + 2 + R() * 9; }
}
// Türk bayrağı: resmî ölçülerle (en G, boy 1,5 G)
export function bayrakCiz(G = 512) { const c = document.createElement('canvas'); c.width = G * 1.5; c.height = G; const x = c.getContext('2d'), d = (a, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(a * G, G / 2, r * G, 0, 7); x.fill(); }; x.fillStyle = '#e30a17'; x.fillRect(0, 0, c.width, G); d(.5, .25, '#fff'); d(.5625, .2, '#e30a17'); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, r = (i % 2 ? .125 * .381966 : .125) * G; x.lineTo((.3625 + 1 / 3 + .125) * G + Math.cos(a) * r, G / 2 + Math.sin(a) * r); } x.fill(); return c; }

export function sehirUret(h, H, merkez, kopruler, L) {
  const s = sehir; s.kutu = []; s.park = []; s.var = h.tur === 'sehir'; s.hucre = null; s.tip = new Uint8Array(AX * AZ); if (!s.var) return s;
  s.hucre = Array.from({ length: AX * AZ }, () => null); const R = rng(4100 + h.tohum), yerler = simgeYeri(h, H, merkez), dolu = new Set(), sec = a => a[R() * a.length | 0];
  for (const o of yerler) { const a = Math.max(o.a, o.tur === 'rumeli' ? 140 : o.tur === 'anadolu' ? 50 : 0) + 8, b = Math.max(o.b, o.tur === 'rumeli' ? 85 : o.tur === 'anadolu' ? 34 : 0) + 8; if (!o.a && !/rumeli|anadolu/.test(o.tur)) continue; for (let j = Math.floor((o.z - b) / ADA); j <= Math.floor((o.z + b) / ADA); j++) for (let i = Math.floor((o.x - a) / ADA); i <= Math.floor((o.x + a) / ADA); i++) dolu.add(mod(j, AZ) * AX + i + AX / 2); }
  for (let j = 0; j < AZ; j++) for (let i = 1; i < AX - 1; i++) {
    const I = i - AX / 2, x0 = I * ADA, z0 = j * ADA, x = x0 + 48, z = z0 + 48, n = j * AX + i; let mn = 1e9, mx = -1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const y = H(x + a * 44, z + b * 44); mn = Math.min(mn, y); mx = Math.max(mx, y); }
    if (mn < 4 || mx - mn > 26 || Math.abs(x) > 2750) continue;
    const d = Math.abs(x - merkez(z)); let m = h.taban * sik(2300, 500, d); for (const c of h.merkezler) { const dz = mod(z - c.z + L / 2, L) - L / 2, dx = x - (merkez(z) + c.s * c.x); m = Math.max(m, Math.exp(-(dx * dx + dz * dz) / (c.r * c.r))); }
    if (dolu.has(n)) { s.tip[n] = 2; continue; }
    s.tip[n] = 1; if (kopruler.some(b => Math.abs(mod(z - b + L / 2, L) - L / 2) < 50) && d < 960) continue; // köprü yolu açık kalsın
    // geniş bulvarlar her dört sokakta bir
    const g = [x0 + (mod(I, 4) === 0 ? 25 : 12), x0 + ADA - (mod(I + 1, 4) === 0 ? 25 : 12), z0 + (mod(j, 4) === 0 ? 25 : 12), z0 + ADA - (mod(j + 1, 4) === 0 ? 25 : 12)];
    const cx = (g[0] + g[1]) / 2, cz = (g[2] + g[3]) / 2, W = g[1] - g[0], D = g[3] - g[2], Y = mn - 2, liste = [];
    const koy = (bicim, px, y, pz, w, yuk, dp, renk, stil, kati = true) => { const k = [bicim, px, y, pz, w, yuk, dp, renk, stil, R()]; s.kutu.push(k); if (kati) liste.push({ x: px, z: pz, a: w / 2, b: dp / 2, ust: y + yuk, yuvar: bicim === 1 || bicim === 3 }); };
    const cati = (px, y, pz, w, dp) => { for (let k = 0; k < 2; k++) koy(0, px + (R() - .5) * w * .5, y, pz + (R() - .5) * dp * .5, 4 + R() * 6, 2.5 + R() * 3, 4 + R() * 6, '#77756f', 3, false); };
    if (R() < (m > .8 ? .03 : .075)) { s.tip[n] = 2; s.park.push([cx, cz, W, D]); continue; }
    if (h.simge && m < .5 && R() < .16 + .42 * sik(3400, 1700, z) * sik(300, 700, d)) { s.tip[n] = 2; s.park.push([cx, cz, W, D]); continue; } // korular
    if (h.cami && m < .45 && R() < .035) { // cami: ana kubbe, yarım kubbeler, dört minare
      s.tip[n] = 2; const t = '#c9c0ae', k = '#6d7c84'; koy(0, cx, Y, cz, 40, 18, 40, t, 0); koy(0, cx, Y + 18, cz, 28, 6, 28, t, 3); koy(3, cx, Y + 24, cz, 27, 13, 27, k, 3); koy(4, cx, Y + 37, cz, 1, 6, 1, '#d8b45a', 3, false);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) koy(3, cx + a * 13, Y + 17.5, cz + b * 13, 17, 8, 17, k, 3, false);
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const px = cx + a * 22, pz = cz + b * 22; koy(1, px, Y, pz, 3.4, 50, 3.4, t, 3); koy(1, px, Y + 34, pz, 5, 1.6, 5, t, 3, false); koy(4, px, Y + 50, pz, 4, 11, 4, k, 3, false); } s.hucre[n] = liste; continue;
    }
    if (m > .5) { // gökdelen
      const kule = 90 + (h.enYuksek - 90) * Math.pow(m, 1.6) * (.42 + .58 * R()), tur = R(), pod = 12 + R() * 14, w = Math.min(W, 34 + R() * 26), dp = Math.min(D, 34 + R() * 26), cam = R() < .62, st = cam ? 1 : R() < .5 ? 6 : 0, rk = sec(cam ? RENK.cam : st === 6 ? RENK.serit : RENK.tas);
      koy(0, cx, Y, cz, W, pod, D, sec(RENK.tas), 0); let ust = Y + kule;
      if (tur < .3) { koy(0, cx, Y + pod, cz, w, kule * .55 - pod, dp, rk, st); koy(0, cx, Y + kule * .55, cz, w * .78, kule * .27, dp * .78, rk, st); koy(0, cx, Y + kule * .82, cz, w * .54, kule * .18, dp * .54, rk, st); if (R() < .6) { koy(2, cx, ust, cz, w * .5, w * .7, dp * .5, '#8a8f92', 3, false); ust += w * .6; } }
      else if (tur < .68) { koy(0, cx, Y + pod, cz, w, kule - pod, dp, rk, st); koy(0, cx, ust, cz, w * .6, 7, dp * .6, '#5e6266', 3); ust += 7; }
      else if (tur < .84) { const q = Math.min(w, dp) + 4; koy(1, cx, Y + pod, cz, q, kule - pod, q, rk, st); koy(1, cx, ust, cz, q * .6, 6, q * .6, '#5e6266', 3); ust += 6; }
      else { const q = w * .42, a = W / 2 - q / 2 - 1, k2 = kule * (.8 + R() * .15); koy(0, cx - a, Y + pod, cz, q, kule - pod, dp, rk, st); koy(0, cx + a, Y + pod, cz, q, k2 - pod, dp, rk, st); if (R() < .6) koy(0, cx, Y + kule * .5, cz, a * 2, 7, 9, '#6c7378', 1); cati(cx - a, ust, cz, q, dp); }
      if (kule > 200) { const px = tur < .84 ? cx : cx - (W / 2 - w * .21 - 1); koy(4, px, ust, cz, 2.6, 26 + kule * .09, 2.6, '#9aa0a3', 3, false); koy(3, px, ust + 26 + kule * .09, cz, 2.4, 2.4, 2.4, '#ff2010', 5, false); }
      if (R() < h.pano) { const yy = R() < .5; koy(0, cx + (yy ? (R() < .5 ? -1 : 1) * (W / 2 + .4) : 0), Y + 5, cz + (yy ? 0 : (R() < .5 ? -1 : 1) * (D / 2 + .4)), yy ? 1 : W * .6, pod - 6, yy ? D * .6 : 1, '#ffffff', 4, false); }
    } else if (m > .2) { // orta boy bloklar
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const w = W / 2 - 3 - R() * 5, dp = D / 2 - 3 - R() * 5, yk = 22 + 95 * m * (.45 + R()), st = R() < .3 ? 6 : R() < .25 ? 1 : R() < .5 ? 0 : 2, px = cx + a * W / 4, pz = cz + b * D / 4; koy(0, px, Y, pz, w, yk, dp, sec(st === 1 ? RENK.cam : st === 6 ? RENK.serit : st === 0 ? RENK.tas : RENK.ev), st); if (R() < .6) cati(px, Y + yk, pz, w, dp); }
    } else if (d < 1500) { for (const a of [-1, 0, 1]) for (const b of [-1, 1]) { if (R() < .08) continue; const w = W / 3 - .6, dp = D * (.30 + R() * .1), yk = 11 + R() * R() * 24, px = cx + a * W / 3, pz = cz + b * (D / 2 - dp / 2); koy(0, px, Y, pz, w, yk, dp, sec(RENK.ev), 2); if (h.cami && yk < 18 && W > 60) koy(2, px, Y + yk, pz, w * 1.04, 4.2, dp * 1.04, '#8d4028', 3, false); } }
    else for (const b of [-1, 1]) { const yk = 10 + R() * 14, dp = D * .34; koy(0, cx, Y, cz + b * (D / 2 - dp / 2), W, yk, dp, sec(RENK.ev), 2); }
    s.hucre[n] = liste.length ? liste : null;
  }
  for (const o of yerler) simgeKur(o, s, H);
  if (h.yali) yaliKur(h, s, H, merkez, kopruler, yerler, L);
  return s;
}
// ışık haritası için: binaları arazinin üstüne işler
export function sehirIsle(H, NX, NZ, C) {
  const o = H.slice(); for (const l of sehir.hucre) if (l) for (const k of l) for (let j = Math.ceil((k.z - k.b) / C); j <= (k.z + k.b) / C; j++) for (let i = Math.ceil((k.x - k.a) / C + 512); i <= (k.x + k.a) / C + 512; i++) { if (i < 0 || i >= NX) continue; const n = mod(j, NZ) * NX + i; if (k.ust > o[n]) o[n] = k.ust; }
  return o;
}
const icinde = (k, dx, dz) => k.yuvar ? dx * dx + dz * dz < k.a * k.a : Math.abs(dx) < k.a && Math.abs(dz) < k.b;
function bul(x, z, L) { if (!sehir.var) return null; const i = Math.floor(x / ADA) + AX / 2; if (i < 0 || i >= AX) return null; const l = sehir.hucre[mod(Math.floor(z / ADA), AZ) * AX + i]; if (!l) return null; const zz = mod(z, L); let en = null; for (const k of l) if ((!en || k.ust > en.ust) && icinde(k, x - k.x, zz - k.z)) en = k; return en; }
export const binaUst = (x, z, L) => { const k = bul(x, z, L); return k ? k.ust : -1e9; };
// noktanın içinde olduğu binanın en yakın yüzü: normal o'ya yazılır, derinlik döner (bina yoksa -1)
export function binaYuz(p, o, L) {
  const k = bul(p.x, p.z, L); if (!k || p.y > k.ust) return -1; const dx = p.x - k.x, dz = mod(p.z, L) - k.z, ust = k.ust - p.y;
  if (k.yuvar) { const r = Math.hypot(dx, dz) || 1, d = k.a - r; if (ust < Math.min(d, 6)) { o.set(0, 1, 0); return ust; } o.set(dx / r, 0, dz / r); return d; }
  const a = k.a - Math.abs(dx), b = k.b - Math.abs(dz); if (ust < Math.min(a, b, 6)) { o.set(0, 1, 0); return ust; } if (a < b) { o.set(Math.sign(dx) || 1, 0, 0); return a; } o.set(0, 0, Math.sign(dz) || 1); return b;
}

// ---------------------------------------------------------------- GLSL
// Cadde dokusu: asfalt, kaldırım, şerit, yaya geçidi, akan trafik ve sokak lambaları
export const ZEMIN = /* glsl */`
float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}
void yolSerit(float L,float s,float q,float yw,float hat,float uz,inout vec3 al,inout vec3 isi){
 float a=abs(L),as=yw-3.5,px=max(.12,uz*.0016);if(a>as)return;
 float serit=smoothstep(.16+px,.10,abs(a-.35))+smoothstep(.13+px,.07,abs(abs(mod(a+1.75,3.5)-1.75)-.0))*step(1.8,a)*step(a,as-1.5)*step(.5,fract(s/9.));al=mix(al,vec3(.55,.54,.48),clamp(serit,0.,1.)*smoothstep(900.,250.,uz)*.8);
 if(uz>2600.)return;float yon=L>0.?1.:-1.,ln=floor(a/3.5),cs=(s+yon*uTime*(13.+ln*3.))/17.,ci=floor(cs),r=h21(vec2(ci+hat*7.,ln*3.+yon));if(uRihtim>.5)r=(r-.64)/.36*.5+.5;if(r<.5||ln*3.5+3.5>as)return;
 vec2 k=vec2((fract(cs)-.5)*17.*yon,(fract(a/3.5)-.5)*3.5);float g=smoothstep(2.4+px*3.,2.2,abs(k.x))*smoothstep(1.05+px*3.,.9,abs(k.y));
 vec3 bo=r<.62?vec3(.5):r<.74?vec3(.03):r<.84?vec3(.35,.03,.02):r<.92?vec3(.6,.42,.03):vec3(.05,.10,.22);al=mix(al,bo,g);
 float gc=mix(.07,1.,uGece)*smoothstep(2600.,900.,uz),on=smoothstep(.9+px*4.,.2,abs(k.x+2.2)),ar=smoothstep(.7+px*4.,.1,abs(k.x-2.2)),yk=smoothstep(.75+px*3.,.35,abs(abs(k.y)-.6));
 isi+=(vec3(1.,.93,.78)*on*7.+vec3(1.,.05,.02)*ar*4.)*yk*gc+vec3(1.,.9,.7)*.55*gc*smoothstep(11.,0.,abs(k.x+8.))*smoothstep(2.2,.4,abs(k.y))*step(k.x,-2.);
}
bool sehirZemin(vec3 p,vec3 n,float uz,vec4 k2,inout vec3 al,inout float rough,inout vec3 isi){
 vec2 g=p.xz/96.,id=floor(g);int tip=int(texelFetch(tSeh,ivec2(clamp(int(id.x)+32,0,63),(int(id.y)%128+128)%128),0).r*255.+.5);
 if(n.y<.86&&p.y<9.){al=vec3(.27,.26,.24)*(.6+.6*k2.w)*mix(.45,1.,smoothstep(.5,3.,p.y));rough=.7;return true;}
 // İstanbul kıyısı: taş rıhtım, yürüyüş yolu ve çimen şeridi
 if(uRihtim>.5&&p.y<13.&&(tip==0||p.y<4.)){float kn=smoothstep(7.15,6.6,p.y),bn=abs(fract(p.y*.9+.02*sin(p.x*.2+p.z*.17))-.5);vec3 ts=vec3(.30,.285,.255)*(.7+.5*k2.w)*(uz<300.?.88+.12*step(.05,fract(p.x/2.))*step(.05,fract(p.z/2.)):1.);al=mix(mix(vec3(.060,.088,.030),vec3(.105,.125,.045),k2.w)*(.7+.5*k2.w),ts,max(kn,.0));al*=mix(.5,1.,smoothstep(.3,2.5,p.y));rough=.85;return true;}
 if(tip==0||p.y<4.)return false;
 vec2 li=floor(g+.5),lt=(g-li)*96.,q=abs(lt),yw=vec2(mod(li.x,4.)<.5?23.:11.,mod(li.y,4.)<.5?23.:11.);bool rx=q.x<yw.x,rz=q.y<yw.y;float gur=.75+.5*k2.w;
 if(!rx&&!rz){if(tip==2)return false;al=vec3(.17,.165,.155)*gur;rough=.8;return true;}
 vec2 as=yw-3.5;bool ax=q.x<as.x,az=q.y<as.y;rough=.62;
 if(ax||az){al=vec3(.050,.051,.056)*gur;if(ax&&!az){if(q.y<as.y+5.5&&q.y>as.y+1.5&&uz<900.)al=mix(al,vec3(.55),step(.5,fract(p.x/1.3))*.75);else yolSerit(lt.x,p.z,q.x,yw.x,li.x,uz,al,isi);}else if(az&&!ax){if(q.x<as.x+5.5&&q.x>as.x+1.5&&uz<900.)al=mix(al,vec3(.55),step(.5,fract(p.z/1.3))*.75);else yolSerit(-lt.y,p.x,q.y,yw.y,li.y+300.,uz,al,isi);}}
 else{al=vec3(.25,.24,.225)*gur*(uz<260.?.9+.1*step(.06,fract(p.x))*step(.06,fract(p.z)):1.);}
 // lamba ışığı kaldırım boyunca
 float lx=rx?exp(-(pow((fract(p.z/32.)-.5)*32.,2.)+pow(q.x-yw.x+4.,2.)*.8)/70.):0.,lz=rz?exp(-(pow((fract(p.x/32.)-.5)*32.,2.)+pow(q.y-yw.y+4.,2.)*.8)/70.):0.;isi+=vec3(1.,.56,.22)*max(lx,lz)*mix(.10,.62,uGece)*(al*2.+.12)*1.6;
 return true;
}`;
export const BINA_VH = 'attribute vec4 aS;varying vec4 vS;varying vec3 vB,vN,vG;';
export const BINA_V = 'vG=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vB=position*vG;vN=normal;vS=aS;';
export const BINA_FH = 'varying vec4 vS;varying vec3 vB,vN,vG;float bh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}';
export const BINA_F = /* glsl */`{
 vec3 bn=normalize(vN),an=abs(bn);int st=int(vS.x+.5);float y=vB.y,ay=ksP.y-vS.z;float isik=uAtmo*uPbr;
 float u=vS.w>.5?atan(bn.x,bn.z)*vG.x*.5:(an.x>an.z?vB.z:vB.x);
 if(st==4){vec2 b=vec2(u/6.,y/4.);vec3 r=.5+.5*cos(6.283*(vS.y*3.+floor(b.x+uTime*.35)*.17+vec3(0.,.33,.67)));r*=.45+.55*step(.35,fract(sin(dot(floor(b*3.+vec2(floor(uTime*1.5),0.)),vec2(12.9,78.2)))*437.5));outgoingLight=mix(outgoingLight,r*mix(1.1,3.2,uGece),uPbr*(1.-an.y));}
 else if(st==5)outgoingLight=vec3(1.,.04,.02)*(.2+14.*smoothstep(.35,.5,abs(fract(uTime*.45+vS.y)-.5)));
 else{
  outgoingLight*=mix(1.,mix(.55,1.,smoothstep(0.,45.,ay)),uPbr);
  if(an.y>.7)outgoingLight*=mix(1.,.62,uPbr);
  else if(st!=3){
   vec2 P=st==1?vec2(1.7,3.9):st==2?vec2(3.7,3.1):st==6?vec2(7.,3.7):vec2(2.9,3.6),op=st==1?vec2(.90,.84):st==2?vec2(.40,.48):st==6?vec2(.97,.50):vec2(.46,.56);
   vec2 g=vec2(u,y)/P+vec2(.5,.02),w=max(fwidth(g),1e-4),f=abs(fract(g)-.5);vec2 k=smoothstep(op*.5+w*.6,op*.5-w*.6,f);float uz=smoothstep(.35,.9,max(w.x,w.y)),m=mix(k.x*k.y,op.x*op.y,uz);
   vec2 id=floor(g);if(st==1)id.x=floor(id.x/3.);float s=vS.y*91.,r=bh(id+s),kat=bh(vec2(id.y,s));float dol=mix(.07,st==2?.42:.34,uGece);float lit=step(1.-dol*(kat>.86?2.2:1.),r);float u4=smoothstep(1.4,3.6,max(w.x,w.y));vec2 i4=floor(id/vec2(3.,4.));float l4=step(1.-dol*.75,bh(i4+s))*.62;lit=mix(lit,mix(l4,dol*.30,u4),uz);
   vec3 sc=mix(vec3(1.,.60,.26),vec3(.78,.90,1.),step(st==2?.86:.55,bh(mix(id.yx,i4.yx,step(.5,uz))+s*1.7)));
   vec3 V=normalize(ksP-uCam),R=reflect(V,bn);float c=max(dot(-V,bn),0.),F0=st==1?.30:.06,F=F0+(1.-F0)*pow(1.-c,5.);R.y=abs(R.y)+.02;R=normalize(R);
   vec3 re=gok(R)*mix(.30,1.,smoothstep(0.,.30,R.y+ay/420.));float gv=gunes(ksP);
   vec3 cam=mix(diffuseColor.rgb*.10*(uAmbUp+.1),re,F)+uSunCol*pow(max(dot(R,uSun),0.),500.)*gv*7.;
   cam+=lit*sc*mix(.9,2.1,uGece)*(.55+.45*bh(id*1.3+s))*uAtmo;
   if(ay<6.5&&ay>1.)cam+=vec3(1.,.72,.42)*mix(.25,1.5,uGece)*step(.35,bh(vec2(floor(u/9.),s)))*uAtmo;
   outgoingLight=mix(outgoingLight,cam,m*uPbr);
  }
  outgoingLight+=diffuseColor.rgb*vec3(1.,.55,.24)*(exp(-max(ay,0.)/9.)*.55+exp(-max(ay,0.)/90.)*.13)*uGece*isik+diffuseColor.rgb*vec3(.075,.085,.12)*uGece*isik;
  if(st==3&&vS.y>=0.)outgoingLight+=diffuseColor.rgb*vec3(1.,.62,.3)*.10*uGece*isik;
 }}`;
