// Gökyüzü NYC – parçacıklar, bulutlar, ses
import * as THREE from 'three';

function puffTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  if (kind === 'fire') {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(0.25, 'rgba(255,200,90,0.9)'); g.addColorStop(0.6, 'rgba(255,90,20,0.35)'); g.addColorStop(1, 'rgba(255,40,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  } else {
    for (let i = 0; i < 26; i++) {
      const r = 14 + Math.random() * 26, px = 64 + (Math.random() - 0.5) * 60, py = 64 + (Math.random() - 0.5) * 50;
      const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,0.33)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
    const m = x.createRadialGradient(64, 64, 20, 64, 64, 64); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = m; x.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const VERT = `
attribute vec3 iPos; attribute float iSize; attribute vec4 iCol; attribute float iRot;
varying vec2 vUv; varying vec4 vCol; varying float vDist;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() {
  vUv = uv; vCol = iCol;
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  float c = cos(iRot), s = sin(iRot);
  mv.xy += vec2(c * position.x - s * position.y, s * position.x + c * position.y) * iSize;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`;
const FRAG = `
uniform sampler2D map; uniform vec3 fogCol; uniform float fogD; uniform float additive;
varying vec2 vUv; varying vec4 vCol; varying float vDist;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  vec4 t = texture2D(map, vUv);
  float f = 1.0 - exp(-fogD * fogD * vDist * vDist);
  vec3 col = vCol.rgb * t.rgb;
  float a = vCol.a * t.a;
  if (additive > 0.5) { a *= (1.0 - f); } else { col = mix(col, fogCol, f); }
  if (a < 0.003) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const fogUniforms = { fogCol: { value: new THREE.Color() }, fogD: { value: 0.00004 } };

// Tek çizim çağrısıyla binlerce billboard
export class Billboards {
  constructor(max, kind, additive = false) {
    this.max = max; this.n = 0;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.size = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.rot = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.pos); g.setAttribute('iSize', this.size); g.setAttribute('iCol', this.col); g.setAttribute('iRot', this.rot);
    g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { map: { value: puffTexture(additive ? 'fire' : 'smoke') }, additive: { value: additive ? 1 : 0 }, ...fogUniforms },
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  set(i, x, y, z, s, r, gg, b, a, rot = 0) {
    this.pos.setXYZ(i, x, y, z); this.size.setX(i, s); this.col.setXYZW(i, r, gg, b, a); this.rot.setX(i, rot);
  }
  commit(n) { this.n = n; this.geo.instanceCount = n; this.pos.needsUpdate = this.size.needsUpdate = this.col.needsUpdate = this.rot.needsUpdate = true; }
}

// Dinamik parçacıklar: duman, ateş, iz
export class Particles {
  constructor(scene) {
    this.smoke = new Billboards(7000, 'smoke'); this.fire = new Billboards(3500, 'fire', true);
    scene.add(this.smoke.mesh); scene.add(this.fire.mesh);
    this.list = [];
  }
  add(p) { if (this.list.length < 10500) this.list.push(p); }
  // p: {x,y,z, vx,vy,vz, s0, s1, life, t, col:[r,g,b], a, fire, drag, rise}
  puff(x, y, z, o = {}) { this.add({ x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, s0: o.s0 ?? 2, s1: o.s1 ?? 10, life: o.life ?? 3, t: 0, col: o.col || [0.8, 0.8, 0.8], a: o.a ?? 0.6, fire: !!o.fire, drag: o.drag ?? 0.6, rise: o.rise ?? 1, rot: Math.random() * 6.28 }); }
  explosion(x, y, z, big = 1) {
    for (let i = 0; i < 40 * big; i++) { const d = new THREE.Vector3().randomDirection().multiplyScalar((8 + Math.random() * 30) * big); this.puff(x, y, z, { vx: d.x, vy: d.y + 5, vz: d.z, s0: 4 * big, s1: 18 * big, life: 0.6 + Math.random() * 1.0, col: [1, 0.7 + Math.random() * 0.3, 0.4], a: 1, fire: true, drag: 2.5, rise: 0 }); }
    for (let i = 0; i < 45 * big; i++) { const d = new THREE.Vector3().randomDirection().multiplyScalar((4 + Math.random() * 14) * big); const k = 0.12 + Math.random() * 0.15; this.puff(x, y, z, { vx: d.x, vy: d.y + 3, vz: d.z, s0: 6 * big, s1: 40 * big, life: 4 + Math.random() * 6, col: [k, k, k], a: 0.7, drag: 1.2, rise: 4 }); }
  }
  update(dt, camPos) {
    let ns = 0, nf = 0; const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]; p.t += dt;
      if (p.t >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue; }
      const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vy = p.vy * dr + p.rise * dt; p.vz *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const k = p.t / p.life, s = p.s0 + (p.s1 - p.s0) * Math.sqrt(k);
      const a = p.a * (p.fire ? (1 - k) : Math.min(1, k * 8) * (1 - k));
      if (p.fire) { if (nf < this.fire.max) this.fire.set(nf++, p.x, p.y, p.z, s, p.col[0], p.col[1] * (1 - k * 0.5), p.col[2] * (1 - k), a, p.rot); }
      else if (ns < this.smoke.max) this.smoke.set(ns++, p.x, p.y, p.z, s, p.col[0], p.col[1], p.col[2], a, p.rot + p.t * 0.2);
    }
    this.smoke.commit(ns); this.fire.commit(nf);
  }
}

// Kümülüs bulutları
export function makeClouds(scene, half, cover = 1) {
  const n = Math.floor(260 * cover), per = 14;
  const b = new Billboards(n * per, 'smoke'); let k = 0;
  for (let i = 0; i < n; i++) {
    const cx = (Math.random() * 2 - 1) * half * 1.4, cz = (Math.random() * 2 - 1) * half * 1.4, cy = 1500 + Math.random() * 900, sz = 250 + Math.random() * 500;
    for (let j = 0; j < per; j++) {
      const dx = (Math.random() - 0.5) * sz * 1.6, dz = (Math.random() - 0.5) * sz * 1.6, dy = Math.random() * sz * 0.45;
      const shade = 0.72 + 0.28 * (dy / (sz * 0.45));
      b.set(k++, cx + dx, cy + dy, cz + dz, sz * (0.55 + Math.random() * 0.6), shade, shade, shade * 1.02, 0.85, Math.random() * 6.28);
    }
  }
  b.commit(k); b.mesh.renderOrder = 2; scene.add(b.mesh);
  return b;
}

// --------------- Ses (WebAudio sentez) ---------------
export class Audio {
  constructor() { this.ok = false; }
  start() {
    if (this.ok) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.c = new AC(); this.ok = true;
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.5 + last * 3; }
    const noise = () => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
    this.master = c.createGain(); this.master.gain.value = 0.7; this.master.connect(c.destination);
    // motor gürültüsü
    this.engF = c.createBiquadFilter(); this.engF.type = 'bandpass'; this.engF.Q.value = 0.7;
    this.engG = c.createGain(); this.engG.gain.value = 0; noise().connect(this.engF).connect(this.engG).connect(this.master);
    // türbin ıslığı / pervane vınlaması
    this.osc = c.createOscillator(); this.osc.type = 'sawtooth'; this.oscF = c.createBiquadFilter(); this.oscF.type = 'lowpass'; this.oscF.frequency.value = 900;
    this.oscG = c.createGain(); this.oscG.gain.value = 0; this.osc.connect(this.oscF).connect(this.oscG).connect(this.master); this.osc.start();
    // helikopter pal sesi için genlik modülasyonu
    this.lfo = c.createOscillator(); this.lfo.frequency.value = 0; this.lfoG = c.createGain(); this.lfoG.gain.value = 0; this.lfo.connect(this.lfoG).connect(this.engG.gain); this.lfo.start();
    // rüzgâr
    this.windF = c.createBiquadFilter(); this.windF.type = 'lowpass'; this.windG = c.createGain(); this.windG.gain.value = 0; noise().connect(this.windF).connect(this.windG).connect(this.master);
    // stall uyarısı
    this.horn = c.createOscillator(); this.horn.type = 'square'; this.horn.frequency.value = 820; this.hornG = c.createGain(); this.hornG.gain.value = 0; this.horn.connect(this.hornG).connect(this.master); this.horn.start();
    // top atışı
    this.gunF = c.createBiquadFilter(); this.gunF.type = 'bandpass'; this.gunF.frequency.value = 700; this.gunF.Q.value = 0.5; this.gunG = c.createGain(); this.gunG.gain.value = 0; noise().connect(this.gunF).connect(this.gunG).connect(this.master);
    this.gunLfo = c.createOscillator(); this.gunLfo.type = 'square'; this.gunLfo.frequency.value = 50; this.gunLfoG = c.createGain(); this.gunLfoG.gain.value = 0; this.gunLfo.connect(this.gunLfoG).connect(this.gunG.gain); this.gunLfo.start();
    this.noiseBuf = buf;
  }
  update(s) {
    if (!this.ok) return; const t = this.c.currentTime, r = 0.08;
    const thr = s.dead ? 0 : s.throttle, inside = s.cockpit ? 0.55 : 1;
    if (s.kind === 'jet') {
      this.engF.frequency.setTargetAtTime(250 + thr * 900 + (s.ab ? 400 : 0), t, r); this.engG.gain.setTargetAtTime((0.12 + thr * 0.5 + (s.ab ? 0.35 : 0)) * inside, t, r);
      this.osc.type = 'sine'; this.osc.frequency.setTargetAtTime(1800 + thr * 2600, t, 0.4); this.oscG.gain.setTargetAtTime(0.025 + thr * 0.03, t, r); this.lfoG.gain.setTargetAtTime(0, t, r);
    } else if (s.kind === 'prop') {
      this.engF.frequency.setTargetAtTime(160 + thr * 400, t, r); this.engG.gain.setTargetAtTime((0.1 + thr * 0.35) * inside, t, r);
      this.osc.type = 'sawtooth'; this.osc.frequency.setTargetAtTime(38 + thr * 72, t, 0.2); this.oscF.frequency.value = 600; this.oscG.gain.setTargetAtTime((0.08 + thr * 0.16) * inside, t, r); this.lfoG.gain.setTargetAtTime(0, t, r);
    } else {
      this.engF.frequency.setTargetAtTime(140 + thr * 200, t, r); this.engG.gain.setTargetAtTime(0.18 * inside, t, r);
      this.lfo.frequency.setTargetAtTime(14 + thr * 6, t, 0.3); this.lfoG.gain.setTargetAtTime(0.16 * inside, t, r);
      this.osc.type = 'sine'; this.osc.frequency.setTargetAtTime(3200, t, 0.4); this.oscG.gain.setTargetAtTime(0.012, t, r);
    }
    if (s.dead) { this.engG.gain.setTargetAtTime(0, t, r); this.oscG.gain.setTargetAtTime(0, t, r); this.lfoG.gain.setTargetAtTime(0, t, r); }
    this.windF.frequency.setTargetAtTime(200 + s.speed * 6, t, r); this.windG.gain.setTargetAtTime(Math.min(0.5, s.speed / 400) * (s.dead ? 0 : 1) * (s.cockpit ? 0.6 : 1), t, r);
    this.hornG.gain.setTargetAtTime(s.stall && (t * 4 % 1) < 0.5 ? 0.06 : 0, t, 0.01);
    this.gunLfoG.gain.setTargetAtTime(s.firing ? 0.5 : 0, t, 0.01); this.gunG.gain.setTargetAtTime(s.firing ? 0.5 : 0, t, 0.01);
  }
  boom(vol = 1) {
    if (!this.ok) return; const c = this.c, s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = c.createGain(); g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 2.5);
    s.connect(f).connect(g).connect(this.master); s.start(); s.stop(c.currentTime + 2.6);
  }
  beep(freq = 1000, dur = 0.08, vol = 0.08) {
    if (!this.ok) return; const c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.value = freq; g.gain.value = vol;
    o.connect(g).connect(this.master); o.start(); o.stop(c.currentTime + dur);
  }
}
