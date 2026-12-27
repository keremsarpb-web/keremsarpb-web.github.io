// Tüm sesler tarayıcıda üretilir, dosya yok.
export class Ses {
  constructor() { this.kapali = localStorage.getItem('fj-ses') === '0'; }
  ac() {
    if (this.c) { this.c.resume(); return; } const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); const m = this.m = c.createGain(); m.gain.value = this.kapali ? 0 : .5; const k = c.createDynamicsCompressor(); m.connect(k).connect(c.destination);
    const b = this.b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const g = (tip, f, q, v) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const F = c.createBiquadFilter(); F.type = tip; F.frequency.value = f; F.Q.value = q; const G = c.createGain(); G.gain.value = v; s.connect(F).connect(G).connect(m); s.start(); return { F, G }; };
    this.ug = g('lowpass', 240, .6, 0); this.ru = g('bandpass', 900, .5, 0); this.ti = g('bandpass', 2700, 9, 0); this.uy = c.createOscillator(); this.uy.type = 'square'; this.uy.frequency.value = 1100; this.uyG = c.createGain(); this.uyG.gain.value = 0; this.uy.connect(this.uyG).connect(m); this.uy.start();
  }
  sus(k) { this.kapali = k; localStorage.setItem('fj-ses', k ? '0' : '1'); if (this.m) this.m.gain.value = k ? 0 : .5; }
  motor(guc, hiz, acik) { if (!this.c) return; const t = this.c.currentTime, a = (p, v) => p.setTargetAtTime(v, t, .12); a(this.ug.G.gain, acik ? .32 + guc * .38 : 0); a(this.ug.F.frequency, 150 + guc * 330); a(this.ru.G.gain, acik ? hiz * .10 : 0); a(this.ti.G.gain, acik ? .05 : 0); a(this.ti.F.frequency, 2100 + guc * 1300); }
  uyari(tur, t) { if (!this.c) return; this.uyG.gain.value = tur === 2 ? (t * 9 % 1 < .5 ? .05 : 0) : tur === 1 ? (t * 3 % 1 < .3 ? .022 : 0) : 0; this.uy.frequency.value = tur === 2 ? 1500 : 1000; }
  pat(sure, f0, f1, v, tip = 'lowpass') { if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(); s.buffer = this.b; s.loop = true; const F = c.createBiquadFilter(); F.type = tip; F.frequency.setValueAtTime(f0, t); F.frequency.exponentialRampToValueAtTime(f1, t + sure); const G = c.createGain(); G.gain.setValueAtTime(v, t); G.gain.exponentialRampToValueAtTime(.001, t + sure); s.connect(F).connect(G).connect(this.m); s.start(t, Math.random()); s.stop(t + sure); }
  top() { this.pat(.07, 1800, 300, .26); } patla(u) { const v = Math.max(.12, 1.1 - u / 1600); this.pat(1.7, 900, 45, v); this.pat(.25, 4000, 400, v * .5); } fuze() { this.pat(1.3, 2600, 260, .5, 'bandpass'); } fisek() { this.pat(.3, 3200, 700, .3, 'bandpass'); }
  nota(f, s = .16, v = .12, g = 0) { if (!this.c) return; const c = this.c, t = c.currentTime + g, o = c.createOscillator(), G = c.createGain(); o.type = 'triangle'; o.frequency.value = f; G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(v, t + .01); G.gain.exponentialRampToValueAtTime(.001, t + s); o.connect(G).connect(this.m); o.start(t); o.stop(t + s); }
  odul() { [660, 880, 1175].forEach((f, i) => this.nota(f, .2, .1, i * .07)); }
}
