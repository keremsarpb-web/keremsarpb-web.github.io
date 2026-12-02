// Gökyüzü NYC – uçak tipleri, 3D modeller ve uçuş fiziği
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

import { buildFleet } from './fleet.js';
import { buildWarplane } from './warplanes.js';
const D2R = Math.PI / 180;

export const TYPES = buildFleet();

// ---------------- Modeller ----------------
const loader = new GLTFLoader();
const draco = new DRACOLoader(); draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');
loader.setDRACOLoader(draco);
const cache = {};

export function loadModel(key) {
  const T = TYPES[key];
  if (!cache[key]) cache[key] = !T.url ? Promise.resolve(buildWarplane(T.shape, T)) : new Promise((res) => {
    loader.load(T.url, (g) => res(normalize(g.scene, T)), undefined, (e) => { console.warn('Model yüklenemedi, yedek model kullanılıyor', key, e); res(buildGeneric(T)); });
  });
  return cache[key].then((tpl) => { const o = tpl.clone(true); o.userData = { procedural: tpl.userData.procedural, loaded: true }; return o; });
}

function normalize(scene, T) {
  const wrap = new THREE.Group(), inner = new THREE.Group();
  inner.add(scene); inner.rotation.y = T.rotY || 0; wrap.add(inner);
  wrap.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3());
  const s = T.len / Math.max(size.z, 0.001);
  inner.scale.setScalar(s); wrap.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(inner); size = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  inner.position.sub(c);
  if (!T.gearH) T.gearH = size.y / 2;
  T.mspan = size.x; T.mheight = size.y;
  scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) { if (m.map) m.map.anisotropy = 8; if (m.metalness !== undefined && m.metalness > 0.9) m.metalness = 0.6; m.envMapIntensity = 1.0; }
    }
  });
  if (T.kind === 'heli') addRotor(wrap, T, size);
  if (T.kind === 'prop') addProp(wrap, T, size);
  wrap.userData.loaded = true;
  return wrap;
}

function discMat(op) { return new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }); }
function addRotor(wrap, T, size) {
  const r = T.span / 2, g = new THREE.Group(); g.name = 'rotor';
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40), discMat(0.12)); disc.rotation.x = -Math.PI / 2; g.add(disc);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 2, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: 0x222222 })); b.rotation.y = i * Math.PI / 4; b.material.transparent = true; b.material.opacity = 0.35; g.add(b); }
  g.position.y = size.y / 2 - 0.15; wrap.add(g);
}
function addProp(wrap, T, size) {
  const g = new THREE.Group(); g.name = 'prop';
  const d = new THREE.Mesh(new THREE.CircleGeometry(T.len * 0.12, 32), discMat(0.18)); g.add(d);
  g.position.set(0, size.y * 0.06, -size.z / 2 - 0.05); wrap.add(g);
}

// Ayrıntılı prosedürel F-16 benzeri jet (ücretsiz savaş jeti modeli bulunamadığı için)
function buildGeneric(T) { // indirme başarısız olursa
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.4, metalness: 0.2 });
  const r = T.len * 0.055;
  const f = new THREE.Mesh(new THREE.CapsuleGeometry(r, T.len - 2 * r, 8, 16), mat); f.rotation.x = Math.PI / 2; g.add(f);
  if (T.kind !== 'heli') {
    const w = new THREE.Mesh(new THREE.BoxGeometry(T.span, r * 0.25, T.len * 0.16), mat); w.position.z = -T.len * 0.02; g.add(w);
    const h = new THREE.Mesh(new THREE.BoxGeometry(T.span * 0.35, r * 0.2, T.len * 0.08), mat); h.position.z = T.len * 0.44; g.add(h);
    const v = new THREE.Mesh(new THREE.BoxGeometry(r * 0.2, T.len * 0.16, T.len * 0.1), mat); v.position.set(0, T.len * 0.08, T.len * 0.44); g.add(v);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
  if (!T.gearH) T.gearH = size.y / 2 + r * 0.6;
  T.mspan = T.span; T.mheight = size.y;
  if (T.kind === 'heli') addRotor(g, T, size);
  g.userData.loaded = true;
  return g;
}

// ---------------- Uçuş fiziği ----------------
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
export const G0 = 9.81;
export const density = (h) => 1.225 * Math.exp(-Math.max(h, 0) / 8500);
export const soundSpeed = (h) => Math.max(295, 340.3 - 0.0039 * Math.max(h, 0));

export class Flight {
  constructor(key) {
    this.key = key; this.T = TYPES[key];
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.w = new THREE.Vector3();
    this.fwd = new THREE.Vector3(); this.up = new THREE.Vector3(); this.right = new THREE.Vector3();
    this.throttle = 0; this.flaps = 0; this.gear = true; this.brake = false; this.spoiler = false;
    this.onGround = false; this.G = 1; this.alpha = 0; this.beta = 0; this.stalled = false; this.dropDir = 1; this.overG = 0;
    this.crashed = null; this.hp = this.T.hp; this.engineOn = true; this.fuel = 1; this.ias = 0;
  }
  reset(x, y, z, headingDeg, speed, ground) {
    const h = headingDeg * D2R;
    this.pos.set(x, y, z); this.q.setFromEuler(_e.set(0, -h, 0));
    this.vel.set(Math.sin(h), 0, -Math.cos(h)).multiplyScalar(speed);
    this.w.set(0, 0, 0); this.onGround = ground; this.crashed = null; this.age = 0; this.touchdown = null; this.hp = this.T.hp; this.overG = 0;
    this.throttle = ground ? 0 : (this.T.kind === 'heli' ? 0.5 : 0.75); this.gear = ground || this.T.fixedGear || false; this.flaps = ground && (this.T.flapCL || 0) >= 0.6 && this.T.mass > 5000 ? 0.5 : 0; this.stalled = false;
    this.axes();
  }
  axes() { this.fwd.set(0, 0, -1).applyQuaternion(this.q); this.up.set(0, 1, 0).applyQuaternion(this.q); this.right.set(1, 0, 0).applyQuaternion(this.q); }
  get speed() { return this.vel.length(); }
  get pitch() { return Math.asin(THREE.MathUtils.clamp(this.fwd.y, -1, 1)); }
  get roll() { return Math.atan2(-this.right.y, this.up.y); }
  get heading() { let h = Math.atan2(this.fwd.x, -this.fwd.z) / D2R; return (h + 360) % 360; }
  get mach() { return this.speed / soundSpeed(this.pos.y); }

  // Gövde ekseninde açısal hızı uygula
  rotate(dt) {
    const ang = this.w.length() * dt;
    if (ang > 1e-7) { _a.copy(this.w).normalize(); _q.setFromAxisAngle(_a, ang); this.q.multiply(_q).normalize(); }
  }

  step(dt, inp, world) {
    if (this.crashed) return;
    this.age = (this.age || 0) + dt;
    if (this.T.kind === 'heli') this.stepHeli(dt, inp, world); else this.stepWing(dt, inp, world);
    this.collide(world);
  }

  stepWing(dt, inp, world) {
    const T = this.T, m = T.mass, v = this.vel, V = v.length();
    const rho = density(this.pos.y), sigma = rho / 1.225;
    this.axes();
    _v.copy(v).applyQuaternion(_q.copy(this.q).invert()); // gövde ekseninde hız
    const u = Math.max(-_v.z, 0.5);
    const alpha = V > 2 ? Math.atan2(-_v.y, u) : 0, beta = V > 2 ? Math.atan2(_v.x, u) : 0;
    this.alpha = alpha; this.beta = beta;
    const qd = 0.5 * rho * V * V; this.ias = Math.sqrt(2 * qd / 1.225);
    const as = T.stall * D2R, CLmax = T.CL0 + T.CLa * as, CLneg = T.CLa * as * 0.8 - T.CL0;
    let CL, stalled = false;
    if (alpha > as) { stalled = true; CL = Math.max(CLmax - (alpha - as) * 3.0, 0.95 * Math.sin(2 * alpha)); }
    else if (alpha < -as * 0.8) { stalled = true; CL = -Math.max(CLneg - (-alpha - as * 0.8) * 3.0, 0.95 * Math.sin(-2 * alpha)); }
    else CL = T.CL0 + T.CLa * alpha;
    const flapCL = this.flaps * (T.flapCL || 0);
    CL += flapCL * (stalled ? 0.5 : 1);
    if (stalled && !this.stalled) this.dropDir = Math.random() < 0.5 ? -1 : 1;
    this.stalled = stalled && V > 8 && !this.onGround;
    const M = this.mach;
    let CD = T.CD0 + T.K * CL * CL + this.flaps * 0.045 * (T.flapCL ? 1 : 0) + (this.gear && !T.fixedGear ? T.gearCD : 0);
    if (stalled) CD += 1.1 * Math.sin(alpha) ** 2;
    if (M > T.mcrit) CD += T.wave * Math.min(1, (M - T.mcrit) / 0.2) + 0.6 * Math.max(0, M - T.mcrit) ** 2;
    if (this.spoiler) CD += this.onGround ? 0.08 : 0.05;
    const lift = qd * T.S * CL, drag = qd * T.S * CD;

    // kuvvetler
    const F = _b.set(0, -m * G0, 0);
    if (V > 0.5) {
      const vd = _a.copy(v).divideScalar(V);
      const ld = new THREE.Vector3().copy(this.up).addScaledVector(vd, -this.up.dot(vd));
      if (ld.lengthSq() > 1e-6) F.addScaledVector(ld.normalize(), lift * (this.spoiler && !this.onGround ? 0.85 : 1));
      F.addScaledVector(vd, -drag);
      const sd = new THREE.Vector3().copy(this.right).addScaledVector(vd, -this.right.dot(vd));
      if (sd.lengthSq() > 1e-6) F.addScaledVector(sd.normalize(), -qd * T.S * T.CY * beta * 0.5);
    }
    let thrust = 0;
    if (this.engineOn && this.fuel > 0) {
      if (T.kind === 'jet') { thrust = T.thrust * this.throttle * sigma ** 0.7; if (T.ab && this.throttle > 0.96) thrust = T.ab * sigma ** 0.7; thrust *= (1 - 0.15 * Math.min(M, 1)); }
      else thrust = this.throttle * sigma * Math.min(T.static, T.power * 0.8 / Math.max(V, 1));
    }
    this.thrustN = thrust;
    F.addScaledVector(this.fwd, thrust);
    this.G = (lift / (m * G0)) || 0;
    this.Gv = F.dot(this.up) / (m * G0) + this.up.y;

    // açısal hareket (basit fly-by-wire ve aerodinamik dengeler)
    const eff = Math.min(1, qd / T.qRef), effS = this.stalled ? 0.35 : 1;
    let pitchIn = inp.pitch;
    if (T.maxG && this.G > T.maxG * 0.92 && pitchIn > 0) pitchIn *= Math.max(0, 1 - (this.G - T.maxG * 0.92) / (T.maxG * 0.1));
    const aTrim = THREE.MathUtils.clamp((m * G0 * Math.max(this.up.y, 0.2) / Math.max(qd * T.S, 1) - T.CL0 - flapCL) / T.CLa, -0.1, as * 0.85);
    const tx = this.onGround ? pitchIn * T.rates[0] * Math.max(eff, 0.15) - (pitchIn <= 0.05 ? 0.15 : 0)
      : pitchIn * T.rates[0] * eff * effS - (alpha - aTrim) * T.kA * Math.min(1, eff * 1.6) - (1 - eff) * 0.35 * Math.cos(this.pitch);
    const ty = -inp.yaw * T.rates[1] * eff - beta * T.kB * Math.min(1, eff * 1.6);
    let tz = -inp.roll * T.rates[2] * eff * effS;
    if (this.stalled) tz += this.dropDir * 1.1 * Math.min(1, V / 30);
    const k = 1 - Math.exp(-T.resp * dt);
    this.w.x += (tx - this.w.x) * k; this.w.y += (ty - this.w.y) * k; this.w.z += (tz - this.w.z) * k;

    // entegrasyon
    v.addScaledVector(F, dt / m);
    this.rotate(dt);
    this.pos.addScaledVector(v, dt);
    this.ground(dt, inp, world, eff);
    this.structure(dt);
  }

  stepHeli(dt, inp, world) {
    const T = this.T, m = T.mass, v = this.vel, rho = density(this.pos.y), sigma = rho / 1.225;
    this.axes();
    const Vh = Math.hypot(v.x, v.z);
    const lift = m * G0 * 2.0 * this.throttle * sigma * (1 + 0.12 * Math.min(1, Vh / 25)) * (this.engineOn ? 1 : 0.15);
    const F = _b.set(0, -m * G0, 0).addScaledVector(this.up, lift);
    _v.copy(v).applyQuaternion(_q.copy(this.q).invert());
    const dragB = new THREE.Vector3(-_v.x * Math.abs(_v.x) * 16, -_v.y * Math.abs(_v.y) * 30, -_v.z * Math.abs(_v.z) * 5).multiplyScalar(0.5 * rho).applyQuaternion(this.q);
    F.add(dragB);
    this.G = lift / (m * G0); this.Gv = this.G; this.alpha = 0; this.beta = 0; this.stalled = false; this.ias = this.speed; this.thrustN = lift;
    _e.setFromQuaternion(this.q, 'YXZ');
    const tPitch = inp.pitch * 0.45, tRoll = -inp.roll * 0.55;
    const tx = (tPitch - _e.x) * 2.6, tz = (tRoll - _e.z) * 2.6, ty = -inp.yaw * 1.3;
    const k = 1 - Math.exp(-5 * dt);
    this.w.x += (tx - this.w.x) * k; this.w.y += (ty - this.w.y) * k; this.w.z += (tz - this.w.z) * k;
    v.addScaledVector(F, dt / m);
    this.rotate(dt);
    this.pos.addScaledVector(v, dt);
    this.ground(dt, inp, world, 1);
    this.structure(dt);
  }

  // yer teması, iniş takımı, fren, burun tekeri ile manevra
  ground(dt, inp, world, eff) {
    const T = this.T; this.axes();
    const g = world.groundAt(this.pos.x, this.pos.z, this.pos.y);
    this.groundY = g.y; this.overWater = g.water;
    const contactH = (this.gear || T.kind === 'heli') ? T.gearH : T.gearH * 0.55;
    const bottom = this.pos.y - contactH * Math.max(this.up.y, 0.3);
    this.agl = bottom - g.y;
    if (bottom > g.y + 0.02) { this.onGround = false; return; }
    const pitchD = this.pitch / D2R, rollD = this.roll / D2R, vs = this.vel.y;
    const sinkLim = this.onGround ? 99 : T.maxSink * 1.7;
    if (g.water) return this.crash(this.speed > 25 ? 'Suya çakıldın' : 'Suya indin ve battın');
    if (!this.gear && T.kind !== 'heli') { if (this.speed > 15 || vs < -2) return this.crash('Gövde üstüne indin (iniş takımı kapalıydı)'); }
    if (vs < -sinkLim) return this.crash(`Çok sert indin (${Math.round(-vs * 196.85)} ft/dk)`);
    if (Math.abs(rollD) > (T.kind === 'heli' ? 25 : 14)) return this.crash('Kanat yere sürttü');
    if (pitchD < -6) return this.crash('Burun yere çarptı');
    if (T.kind !== 'heli' && pitchD > T.tail + 2 && this.speed > 10) return this.crash('Kuyruk yere çarptı');
    if (T.kind === 'heli' && pitchD > 28) return this.crash('Kuyruk rotoru yere çarptı');
    if (!this.onGround && this.age > 1.5) this.touchdown = { vs, t: performance.now() };
    this.onGround = true;
    this.pos.y = g.y + contactH * Math.max(this.up.y, 0.3);
    if (this.vel.y < 0) this.vel.y = 0;
    // tekerlek sürtünmesi
    const fh = _a.set(this.fwd.x, 0, this.fwd.z); if (fh.lengthSq() < 1e-6) fh.set(0, 0, -1); fh.normalize();
    const side = _b.set(-fh.z, 0, fh.x);
    let vf = this.vel.dot(fh), vsd = this.vel.dot(side);
    if (T.kind === 'heli') { vf *= Math.exp(-2.5 * dt); vsd *= Math.exp(-2.5 * dt); }
    else {
      const dec = (0.02 + (this.brake ? (T.kind === 'jet' && T.mass > 30000 ? 0.32 : 0.45) : 0)) * G0 * dt;
      vf = Math.abs(vf) <= dec ? 0 : vf - Math.sign(vf) * dec;
      vsd *= Math.exp(-9 * dt);
    }
    const vy = this.vel.y; this.vel.copy(fh).multiplyScalar(vf).addScaledVector(side, vsd); this.vel.y = vy;
    // tutum: yatışı sıfırla, burnu aşağı tut (burun tekeri), tekerle dönüş
    _e.setFromQuaternion(this.q, 'YXZ');
    _e.z *= Math.exp(-8 * dt);
    if (T.kind === 'heli') _e.x *= Math.exp(-5 * dt);
    else { if (_e.x < 0) _e.x = 0; if (_e.x > 0 && eff < 0.9 && inp.pitch <= 0.05) _e.x = Math.max(0, _e.x - 0.25 * dt); _e.x = Math.min(_e.x, T.tail * D2R); }
    const steer = T.kind === 'heli' ? 0 : -inp.yaw * 0.55 * Math.min(1, Math.abs(vf) / 6) * Math.sign(vf || 1) * (1 - Math.min(1, Math.abs(vf) / 70) * 0.7);
    _e.y += steer * dt;
    this.q.setFromEuler(_e);
    this.w.z = 0; if (this.w.x < 0) this.w.x = 0;
    if (T.kind === 'heli') this.w.x = 0;
  }

  structure(dt) {
    const T = this.T, g = Math.abs(this.Gv ?? this.G);
    if (g > T.structG) { this.overG += dt; if (this.overG > 0.25) this.crash(`Yapısal hasar: ${g.toFixed(1)} G kanatları kopardı`); }
    else this.overG = Math.max(0, this.overG - dt);
    if (this.T.kind !== 'heli' && this.ias > T.vne * 1.25) this.crash('Aşırı hız: gövde parçalandı');
  }

  // binalar, köprüler, kuleler: burun, kuyruk, iki kanat ucu ve gövde merkezi
  collide(world) {
    if (this.crashed) return;
    this.axes();
    const T = this.T, half = T.len / 2, span = (T.mspan || T.span) / 2;
    const pts = [[0, 0], [half * 0.95, 0], [-half * 0.9, 0], [0, span * 0.95], [0, -span * 0.95]];
    for (const [f, r] of pts) {
      const x = this.pos.x + this.fwd.x * f + this.right.x * r, y = this.pos.y + this.fwd.y * f + this.right.y * r, z = this.pos.z + this.fwd.z * f + this.right.z * r;
      const c = world.hit(x, y, z);
      if (c) { this.crash(r !== 0 ? 'Kanat binaya çarptı' : f > 0 ? 'Binaya çarptın' : 'Kuyruk binaya çarptı'); return; }
      if (r !== 0 && !this.onGround) { const g = world.groundAt(x, z, y); if (y < g.y - 0.2) { this.crash(g.water ? 'Kanat suya değdi' : 'Kanat yere çarptı'); return; } }
    }
  }

  crash(reason) { if (!this.crashed) { this.crashed = reason; this.vel.multiplyScalar(0.2); } }
}

export const vStall = (T, flaps = 0) => Math.sqrt(2 * T.mass * G0 / (1.225 * (T.S || 1) * (T.CL0 + T.CLa * T.stall * D2R + flaps * (T.flapCL || 0))));
