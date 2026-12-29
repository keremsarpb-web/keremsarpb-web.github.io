// İnsansı robotun fiziği: gövdeyi iki yaylı-amortisörlü bacak taşır, ayaklar kutulara tek tek basar.
export const V = {
  ek: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], car: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  ic: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ca: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  uz: a => Math.hypot(a[0], a[1], a[2]), bir: a => { const u = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / u, a[1] / u, a[2] / u]; },
};
export const Q = {
  don: (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; },
  ters: q => [-q[0], -q[1], -q[2], q[3]],
  carp: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  eksen: (e, a) => { const s = Math.sin(a / 2); return [e[0] * s, e[1] * s, e[2] * s, Math.cos(a / 2)]; },
  bir: q => { const u = Math.hypot(...q) || 1; return q.map(v => v / u); },
  yz: (y, z) => {   // yerel y ve z eksenleri verilen yönlere bakan dönüş
    y = V.bir(y); const x = V.bir(V.ca(y, z)); z = V.ca(x, y); const t = x[0] + y[1] + z[2];
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
    if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
  },
};
const M = 800, YER = 14, YAY = 82000, SIK = 9000, BOY = 1.62, BASAMAK = .85;   // BOY: kalçadan yere yay boyu, BASAMAK: çıkılabilen en yüksek kutu
const kis = (v, a, b) => v < a ? a : v > b ? b : v, aci = a => Math.atan2(Math.sin(a), Math.cos(a));
export const KALCA = .2;

export class Robot {
  constructor(arazi) { this.A = arazi; this.koy(0, 0, 0); }
  koy(x, z, yon) {
    this.p = [x, this.A.y(x, z) + BOY - .1, z]; this.v = [0, 0, 0]; this.yon = yon; this.donus = 0; this.egim = [0, 0]; this.egimV = [0, 0]; this.faz = 0; this.comel = 0; this.darbe = 0; this.sicradi = false; this.basti = []; this.degen = 2; this.hava = 0; this.sersem = 0; this.burk = 0;
    this.bacak = [1, -1].map(s => { const c = this.notr(s); return { s, c, bas: c, L: BOY - .1, yer: true, sal: 0, kalk: c }; }); this.dur();
  }
  notr(s, on = 0) { const x = this.p[0] + Math.cos(this.yon) * s * KALCA + this.v[0] * on, z = this.p[2] - Math.sin(this.yon) * s * KALCA + this.v[2] * on; return [x, this.ayakY(x, z), z]; }
  // ayağın basacağı yer: duvar kadar yüksek kutuya basılmaz
  ayakY(x, z) { const h = this.A.y(x, z), t = this.p[1] - BOY + BASAMAK + .1; return h <= t ? h : Math.min(this.A.y(this.p[0], this.p[2]), t); }
  hiz() { return Math.hypot(this.v[0], this.v[2]); }
  dur() { this.q = Q.carp(Q.carp(Q.eksen([0, 1, 0], this.yon + this.burk), Q.eksen([1, 0, 0], this.egim[0])), Q.eksen([0, 0, 1], this.egim[1])); }
  // g: { hx, hz: istenen yön (dünya, 0–1), kos, comel, bak: ateş ederken dönülecek açı }
  adim(dt, g) {
    const A = this.A, p = this.p, v = this.v, su = kis((1.1 - p[1]) / 1.5, 0, 1), ist = Math.hypot(g.hx, g.hz), tepe = (g.kos ? 12.5 : 6) * (1 - this.comel * .6) * (1 - su * .55), yerde = this.degen > 0;
    this.sersem = Math.max(0, this.sersem - dt); if (yerde) this.hava = 0; else this.hava += dt;
    if (g.comel) this.comel = Math.min(1, this.comel + dt * 2.6); else if (this.comel > 0) { if (this.hava < .15) { v[1] = Math.max(v[1], 0) + 5.6 + this.comel * 5; this.sicradi = true; this.hava = 1; for (const b of this.bacak) b.yer = false; } this.comel = 0; }
    // yatay: istenen hıza tutunma sınırıyla yaklaş
    const ax = g.hx * tepe - v[0], az = g.hz * tepe - v[2], au = Math.hypot(ax, az), lim = (yerde ? (ist > .1 ? 24 : 30) : 5) * (this.sersem > 0 ? .3 : 1) * dt, k = au > lim ? lim / au : 1, ix = ax * k, iz = az * k; v[0] += ix; v[2] += iz;
    // bacak yayları: yük, basan bacaklara paylaşılır
    const boy = BOY - this.comel * .55, basan = this.bacak.filter(b => b.yer); let F = -M * YER, n = 0;
    for (const b of basan) { const L = p[1] - b.c[1]; if (L < boy + .04) { F += Math.max(0, YAY * (boy + .14 - L) - SIK * v[1]) / basan.length; n++; } }
    F = Math.min(F, M * 75); if (su > 0) F += M * (YER * .45 - v[1] * 2) * su;
    const vy0 = v[1]; v[1] += F / M * dt; for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
    // gövde duvarlardan geçmez: basamaktan yüksek kutular yana iter
    const tav = p[1] - BOY + BASAMAK;
    for (let i = 0; i < 8; i++) {
      const a = i * .7854, x = p[0] + Math.sin(a) * .46, z = p[2] + Math.cos(a) * .46; if (A.y(x, z) <= tav) continue; const S = A.boy(x, z), qx = x - Math.floor(x / S) * S, qz = z - Math.floor(z / S) * S; let pen = 1.2, nx = 0, nz = 0;
      for (const [d, ex, ez] of [[qx, -1, 0], [S - qx, 1, 0], [qz, 0, -1], [S - qz, 0, 1]]) if (d < pen && A.y(x + ex * (d + .05), z + ez * (d + .05)) <= tav) { pen = d; nx = ex; nz = ez; }
      if (nx || nz) { p[0] += nx * pen; p[2] += nz * pen; const vn = v[0] * nx + v[2] * nz; if (vn < 0) { if (vn < -5) this.darbe = Math.max(this.darbe, -vn * .7); v[0] -= vn * nx; v[2] -= vn * nz; } }
    }
    const yer = A.y(p[0], p[2]); if (p[1] < yer + .75 && yer <= tav + .6) { p[1] = yer + .75; if (v[1] < 0) v[1] = 0; }
    // yürüyüş: bacaklar sırayla basar ve salınır; hızlandıkça iki ayak da kısa süre havada kalır
    const h = this.hiz(), yuru = h > .5, tempo = .95 + h * .15, basma = kis(.62 - h * .02, .4, .6); if (yuru && this.hava < .2) this.faz = (this.faz + dt * tempo) % 1;
    const zeminde = p[1] - yer < boy + .28 && v[1] < 2.5; this.degen = 0;
    for (const b of this.bacak) {
      const i = b.s > 0 ? 0 : .5, f = (this.faz + i) % 1;
      if (!zeminde && (this.hava > .06 || v[1] > 2.5)) {      // havada: ayaklar toplanır, inişe uzanır
        b.yer = false; b.sal = 0; const n = this.notr(b.s, b.s > 0 ? .05 : -.05), uz = v[1] > 0 ? 1.15 : 1.45, e = Math.min(1, dt * 12); b.c = [b.c[0] + v[0] * dt + (n[0] - b.c[0]) * e, Math.max(b.c[1] + v[1] * dt + (p[1] - uz - b.c[1]) * e, A.y(b.c[0], b.c[2]) <= tav ? A.y(b.c[0], b.c[2]) : -99), n[2] * e + (b.c[2] + v[2] * dt) * (1 - e)]; b.havada = true;
      } else if (b.havada) { b.havada = false; b.c = this.notr(b.s, .04); b.yer = true; this.basti.push([b.c, Math.max(1, -vy0)]); if (vy0 < -3) this.darbe = Math.max(this.darbe, -vy0 * .7); this.egimV[0] += kis(-vy0, 0, 12) * .12; }
      else if (yuru) {
        if (f < basma) { if (!b.yer) { b.yer = true; b.c = this.notr(b.s, basma / tempo * .42); this.basti.push([b.c, .4 + h * .12]); } else if (Math.hypot(b.c[0] - p[0], b.c[2] - p[2]) > 1.25) b.c = this.notr(b.s); }
        else { if (b.yer) { b.yer = false; b.kalk = b.c; } const u = (f - basma) / (1 - basma), e = u * u * (3 - 2 * u), h2 = this.notr(b.s, basma / tempo * .42 + (1 - u) * (1 - basma) / tempo), x = b.kalk[0] + (h2[0] - b.kalk[0]) * e, z = b.kalk[2] + (h2[2] - b.kalk[2]) * e; b.c = [x, Math.max(b.kalk[1] + (h2[1] - b.kalk[1]) * e, this.ayakY(x, z)) + Math.sin(u * Math.PI) * (.16 + h * .035), z]; }
      } else {      // dururken ayağı kalçanın altına getir
        const n = this.notr(b.s), d = Math.hypot(n[0] - b.c[0], n[2] - b.c[2]), oteki = this.bacak.find(o => o !== b);
        if (b.sal > 0) { b.sal -= dt / .24; const u = 1 - Math.max(0, b.sal), e = u * u * (3 - 2 * u); b.c = b.kalk.map((k, i) => k + (n[i] - k) * e); b.c[1] += Math.sin(u * Math.PI) * .14; if (b.sal <= 0) { b.sal = 0; b.yer = true; b.c = n; this.basti.push([n, .3]); } }
        else if ((d > .2 || !b.yer) && oteki.sal <= 0 && (oteki.yer || !b.yer)) { b.sal = 1; b.kalk = b.c; b.yer = false; }
      }
      if (b.yer) this.degen++; b.L = p[1] - b.c[1];
    }
    // yön ve gövde eğimi (yaylı): hızlanınca öne, dönünce yana yatar
    const hedef = g.bak ?? (ist > .1 ? Math.atan2(g.hx, g.hz) : this.yon), dd = kis(aci(hedef - this.yon) * 9, -8, 8); this.donus += (dd - this.donus) * Math.min(1, dt * 14); this.yon += this.donus * dt;
    const s = Math.sin(this.yon), c = Math.cos(this.yon), il = (ix * s + iz * c) / dt, ya = (ix * c - iz * s) / dt, vi = v[0] * s + v[2] * c, he = [kis(il * .008 + vi * .02 + this.comel * .3, -.3, .5), kis(-ya * .006 - this.donus * h * .006, -.25, .25)];
    for (let i = 0; i < 2; i++) { this.egimV[i] += ((he[i] - this.egim[i]) * 90 - this.egimV[i] * 13) * dt; this.egim[i] = kis(this.egim[i] + this.egimV[i] * dt, -.6, .7); }
    this.dur();
  }
}
