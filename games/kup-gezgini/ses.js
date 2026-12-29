// Bütün sesler anında üretilir, ses dosyası yok.
export class Ses {
  ac() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    this.ana = c.createGain(); this.ana.gain.value = .5; const k = c.createDynamicsCompressor(); this.ana.connect(k).connect(c.destination);
    const b = this.gurultu = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const o = (t, f) => { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = t; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 500; g.gain.value = 0; o.connect(l).connect(g).connect(this.ana); o.start(); return { o, g, l }; };
    this.m1 = o('sawtooth', 50); this.m2 = o('triangle', 180);
    const w = c.createBufferSource(); w.buffer = b; w.loop = true; this.rl = c.createBiquadFilter(); this.rl.type = 'bandpass'; this.rl.frequency.value = 300; this.rg = c.createGain(); this.rg.gain.value = .02; w.connect(this.rl).connect(this.rg).connect(this.ana); w.start();
  }
  sustur(s) { if (this.c) this.ana.gain.setTargetAtTime(s ? 0 : .5, this.c.currentTime, .05); }
  motor(hiz, gaz, turbo, yer) {
    if (!this.c) return; const t = this.c.currentTime, h = Math.abs(hiz), S = (p, v) => p.setTargetAtTime(v, t, .08);
    S(this.m1.o.frequency, 42 + h * 5 + turbo * 25); S(this.m1.g.gain, .03 + Math.abs(gaz) * .05); S(this.m1.l.frequency, 260 + h * 45 + turbo * 500);
    S(this.m2.o.frequency, 150 + h * 32 + turbo * 160); S(this.m2.g.gain, Math.min(.05, h * .004)); S(this.m2.l.frequency, 1800);
    S(this.rg.gain, .015 + h * .004 * (yer ? 1.4 : 1)); S(this.rl.frequency, 250 + h * 40);
  }
  hisir(sn, f0, f1, g, q = 1) { if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), l = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.gurultu; l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + sn); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + sn); s.connect(l).connect(v).connect(this.ana); s.start(t, Math.random()); s.stop(t + sn); }
  ton(f0, f1, sn, g, tip = 'sine', gec = 0) { if (!this.c) return; const c = this.c, t = c.currentTime + gec, o = c.createOscillator(), v = c.createGain(); o.type = tip; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sn); v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(g, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + sn); o.connect(v).connect(this.ana); o.start(t); o.stop(t + sn + .02); }
  ates() { this.ton(1500, 260, .13, .16, 'square'); } dusmanAtes() { this.ton(500, 120, .2, .1, 'sawtooth'); }
  carp(s) { this.hisir(.16, 500, 70, Math.min(.6, s * .06)); this.ton(110, 45, .14, Math.min(.4, s * .04)); }
  adim(s, su) { this.hisir(su ? .25 : .09, su ? 1800 : 420, su ? 300 : 90, Math.min(.35, .1 + s * .09)); this.ton(95, 48, .08, Math.min(.3, .06 + s * .07)); if (!su) this.ton(620, 380, .05, .015, 'square'); }
  savur() { this.hisir(.14, 900, 2600, .14, 2); }
  yumruk(g) { this.hisir(.12, 3200, 120, .6 * g); this.ton(170, 38, .2, .55 * g); this.ton(980, 240, .16, .12 * g, 'square'); this.ton(1470, 700, .3, .05 * g, 'triangle'); }
  zipla() { this.hisir(.35, 2600, 200, .3, 3); this.ton(120, 420, .22, .16, 'triangle'); }
  patla() { this.hisir(.8, 2200, 50, .8); this.ton(140, 30, .5, .5); }
  al() { [523, 784, 1046].forEach((f, i) => this.ton(f, f, .3, .14, 'triangle', i * .06)); }
  kule() { [262, 330, 392, 523, 659, 784].forEach((f, i) => this.ton(f, f * 1.002, 1.6, .13, 'triangle', i * .11)); }
  vurul() { this.ton(220, 60, .3, .3, 'sawtooth'); this.hisir(.2, 3000, 300, .3); } bitti() { [392, 330, 262, 196].forEach((f, i) => this.ton(f, f, .5, .15, 'triangle', i * .22)); }
}
