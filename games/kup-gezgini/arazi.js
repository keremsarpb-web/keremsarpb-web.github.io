// Prosedürel arazi: her 8 m'lik kare, eğime ve rastgeleliğe göre 4 → 2 → 1 → 0,5 m kutulara bölünür (dörtlü ağaç).
// Aynı veri hem ekran kartındaki ışın izleyiciye hem de fiziğe gider.
export const HB = .5, N = 1024, PC = 64, PM = PC * HB, SEVIYE = 7;   // hücre (m), doku kenarı, parça (hücre), parça (m), mip sayısı
let tohum = 7;
export const tohumla = s => { tohum = s | 0; };
export function karma(x, z, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul((s + tohum * 31) | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 15), 1597334677);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function gur(x, z, s) {
  const i = Math.floor(x), k = Math.floor(z); let u = x - i, v = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = karma(i, k, s), b = karma(i + 1, k, s), c = karma(i, k + 1, s), d = karma(i + 1, k + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const yum = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function ana(x, z) {     // kutulara bölünmeden önceki yumuşak yükseklik
  const n = gur(x / 190, z / 190, 1) * .6 + gur(x / 85, z / 85, 2) * .28 + gur(x / 37, z / 37, 3) * .12;
  let h = (n - .37) * 36 + 7 * yum(.6, .76, gur(x / 95, z / 95, 4)) + (gur(x / 14, z / 14, 5) - .5) * 1.1;
  const r = Math.hypot(x, z); if (r < 60) h += (4 - h) * (1 - yum(14, 60, r));   // başlangıç düzlüğü
  return h;
}
const puruz = (x, z) => yum(.35, .8, gur(x / 41, z / 41, 6)), sehir = (x, z) => gur(x / 78, z / 78, 7);
const BOL = [0, .55, .5, .45, .85];
function bolunsunMu(ix, iz, sv, fark, pr) {   // sv: 4 = 8 m … 0 = 0,5 m
  if (!sv) return false;
  if (fark > .2) return true;
  return karma(ix, iz, 20 + sv) < BOL[sv] * (sv > 3 ? 1 : .25 + pr);
}
const son = { h: 0, bilgi: 0, kule: false };
function yaprak(ix, iz, sv, h, pr) {
  const boy = HB * (1 << sv), x = ix * HB + boy / 2, z = iz * HB + boy / 2, a = karma(ix, iz, 40), b = karma(ix, iz, 41), c = karma(ix, iz, 42);
  let y = h + (a - .5) * (.05 + pr * (sv < 2 ? .34 : .22)), m = h < .7 ? 5 : gur(x / 120, z / 120, 8) + (c - .5) * .16 > .52 ? 1 : 0;
  son.kule = false;
  if (h > .6 && sv > 0 && sv < 4 && x * x + z * z > 900) {
    const s = sehir(x, z);
    if (s > .6 && b < .035 + (s - .6) * .6) { y += (2 + c * c * 17) * (.45 + sv * .2); m = a < .22 ? 3 : a < .55 ? 2 : 4; son.kule = true; }
  }
  if (m < 2 && c > .965) m = 2;
  son.h = y; son.bilgi = sv + m * 8 + Math.floor(a * 255) * 64;
}
// Yüklü olmayan yerler için: tek noktadaki kutu
export function kutu(x, z) {
  let sv = 4, ix, iz, h, pr;
  for (; ; sv--) {
    const g = 1 << sv; ix = Math.floor(x / HB / g) * g; iz = Math.floor(z / HB / g) * g;
    const x0 = ix * HB, z0 = iz * HB, b = g * HB, k = [ana(x0, z0), ana(x0 + b, z0), ana(x0, z0 + b), ana(x0 + b, z0 + b)];
    h = sv ? ana(x0 + b / 2, z0 + b / 2) : (k[0] + k[1] + k[2] + k[3]) / 4; pr = puruz(x0, z0);
    if (!bolunsunMu(ix, iz, sv, Math.max(...k.map(v => Math.abs(v - h))), pr)) break;
  }
  yaprak(ix, iz, sv, h, pr); return { h: son.h, kule: son.kule };
}

export class Arazi {
  constructor() {
    this.sv = []; for (let i = 0; i < SEVIYE; i++) this.sv.push(new Float32Array((N >> i) * (N >> i) * 2));
    this.sahip = new Array((N / PC) ** 2).fill(''); this.kafes = new Float32Array((PC + 1) ** 2);
    this.tampon = []; for (let i = 0; i < SEVIYE; i++) this.tampon.push(new Float32Array((PC >> i) ** 2 * 2));
    this.mx = 40; this.yukle = null;
  }
  y(x, z) { const i = Math.floor(x / HB) & (N - 1), k = Math.floor(z / HB) & (N - 1); return this.sv[0][(k * N + i) * 2]; }
  boy(x, z) { const i = Math.floor(x / HB) & (N - 1), k = Math.floor(z / HB) & (N - 1); return HB * (1 << (this.sv[0][(k * N + i) * 2 + 1] & 7)); }
  uret(px, pz) {
    const K = this.kafes, W = PC + 1, x0 = px * PC, z0 = pz * PC, T = this.tampon;
    for (let k = 0; k < W; k++) for (let i = 0; i < W; i++) K[k * W + i] = ana((x0 + i) * HB, (z0 + k) * HB);
    const bol = (i, k, sv) => {
      const g = 1 << sv, a = K[k * W + i], b = K[k * W + i + g], c = K[(k + g) * W + i], d = K[(k + g) * W + i + g];
      const h = sv ? K[(k + g / 2) * W + i + g / 2] : (a + b + c + d) / 4, pr = puruz((x0 + i) * HB, (z0 + k) * HB);
      if (bolunsunMu(x0 + i, z0 + k, sv, Math.max(Math.abs(a - h), Math.abs(b - h), Math.abs(c - h), Math.abs(d - h)), pr)) {
        const y = g / 2; bol(i, k, sv - 1); bol(i + y, k, sv - 1); bol(i, k + y, sv - 1); bol(i + y, k + y, sv - 1); return;
      }
      yaprak(x0 + i, z0 + k, sv, h, pr);
      for (let s = 0; s <= sv; s++) { const n = PC >> s, m = g >> s; for (let z = 0; z < m; z++) for (let x = 0; x < m; x++) { const o = (((k >> s) + z) * n + (i >> s) + x) * 2; T[s][o] = son.h; T[s][o + 1] = son.bilgi; } }
    };
    for (let s = 1; s < SEVIYE; s++) T[s].fill(-1);
    for (let k = 0; k < PC; k += 16) for (let i = 0; i < PC; i += 16) bol(i, k, 4);
    for (let s = 1; s < SEVIYE; s++) {   // bölünmüş karelerin en yüksek noktası: ışın boş yerleri tek adımda geçer
      const n = PC >> s, A = T[s - 1], B = T[s];
      for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) { const o = (k * n + i) * 2; if (B[o + 1] >= 0) continue; const q = (k * 2 * n * 2 + i * 2) * 2, w = n * 4; B[o] = Math.max(A[q], A[q + 2], A[q + w], A[q + w + 2]); }
    }
    for (let s = 0; s < SEVIYE; s++) {
      const n = PC >> s, M = N >> s, ox = (px * n) & (M - 1), oz = (pz * n) & (M - 1);
      for (let k = 0; k < n; k++) this.sv[s].set(T[s].subarray(k * n * 2, (k + 1) * n * 2), ((oz + k) * M + ox) * 2);
      this.yukle && this.yukle(s, ox, oz, n, T[s]);
    }
  }
  // Oyuncunun çevresini hazırla; butce ms dolunca kalanı sonraki kareye bırakır. Dönen: kalan parça sayısı
  guncelle(x, z, butce) {
    const cx = Math.floor(x / PM), cz = Math.floor(z / PM), G = N / PC;
    if (this.cx !== cx || this.cz !== cz) {
      this.cx = cx; this.cz = cz; this.sira = [];
      for (let k = -8; k < 8; k++) for (let i = -8; i < 8; i++) { const a = cx + i, b = cz + k; if (this.sahip[(b & (G - 1)) * G + (a & (G - 1))] !== a + ',' + b) this.sira.push([a, b, (i + .5) ** 2 + (k + .5) ** 2]); }
      this.sira.sort((a, b) => b[2] - a[2]);
    }
    const t0 = performance.now();
    while (this.sira.length && performance.now() - t0 < butce) { const [a, b] = this.sira.pop(); this.uret(a, b); this.sahip[(b & (G - 1)) * G + (a & (G - 1))] = a + ',' + b; }
    return this.sira.length;
  }
  // Işın–arazi (kamera, mermi için): kaba adımla
  isin(o, d, mt, ad = .2) { for (let t = 0; t < mt; t += ad) if (this.y(o[0] + d[0] * t, o[2] + d[2] * t) > o[1] + d[1] * t) return t; return mt; }
}
