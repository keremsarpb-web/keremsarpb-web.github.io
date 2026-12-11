// Gökyüzü NYC – görevler (seviyeler), yapay zekâ düşmanlar, yıldızlar ve rütbe
import * as THREE from 'three';
import { ll, g2w, LAND_Y } from './nyc.js';

const D2R = Math.PI / 180;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const P = (lat, lon, alt) => { const [x, z] = ll(lat, lon); return V3(x, alt, z); };
const bearing = (a, b) => (Math.atan2(b.x - a.x, -(b.z - a.z)) / D2R + 360) % 360;

// ---------------- Rütbe ve ilerleme ----------------
const RANKS = [[0, 'Çaylak'], [300, 'Pilot'], [800, 'Teğmen'], [1500, 'Yüzbaşı'], [2500, 'Binbaşı'], [3500, 'Albay'], [4600, 'As Pilot']];
const load = () => { try { return JSON.parse(localStorage.getItem('gnyc-prog') || '{}'); } catch (e) { return {}; } };
export const prog = Object.assign({ xp: 0, stars: {} }, load());
const save = () => { try { localStorage.setItem('gnyc-prog', JSON.stringify(prog)); } catch (e) {} };
export function rankOf(xp = prog.xp) { let r = RANKS[0], next = null; for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i][0]) { r = RANKS[i]; next = RANKS[i + 1] || null; } return { name: r[1], xp, next: next ? next[0] : null, nextName: next ? next[1] : null, base: r[0] }; }
export function rankIndex(xp = prog.xp) { let i = 0; RANKS.forEach((r, k) => { if (xp >= r[0]) i = k; }); return i; }
export function addXP(n) { prog.xp += n; save(); }

// ---------------- Görev tanımları ----------------
const BR = { // köprü ortaları ve güverte yükseklikleri
  verrazzano: [P(40.6065, -74.045, 0), 69], brooklyn: [P(40.70643, -73.99492, 0), 41], manhattan: [P(40.70751, -73.9901, 0), 41],
  williamsburg: [P(40.7135, -73.97025, 0), 41], queensboro: [P(40.7559, -73.9526, 0), 40],
};
const MIDTOWN = P(40.754, -73.984, 0);
export const MISSIONS = [
  { id: 'kalkis', name: 'Uçuş Okulu: Kalkış', plane: 'c182', tod: 'morning', icon: '🛫',
    desc: 'JFK pistinden kalk, tırmanırken halkalardan geç. Gaz ver (Shift/W), hız 55 kt olunca burnu kaldır.', stars: [95, 125, 180],
    setup(W) { const s = W.spawns.find((x) => x.id === 'JFK31L'); const h = s.heading * D2R, d = V3(Math.sin(h), 0, -Math.cos(h)), r = V3(-d.z, 0, d.x);
      const at = (k, side, alt) => V3(s.x + d.x * k + r.x * side, alt, s.z + d.z * k + r.z * side);
      return { spawn: { ...s }, rings: [at(1900, 0, 45), at(3300, 0, 120), at(4700, 0, 210), at(5900, 700, 280), at(6400, 1900, 330)].map((p) => ({ p, r: 32 })) }; } },
  { id: 'ozgurluk', name: 'Özgürlük Turu', plane: 'sr22', tod: 'noon', icon: '🗽',
    desc: 'Özgürlük Heykeli\'nin çevresinde dön, Governors Adası ve Manhattan\'ın ucundan geçerek Hudson\'a çık.', stars: [105, 145, 210],
    setup() { const c = P(40.6892, -74.0445, 0), at = (b, alt) => V3(c.x + Math.sin(b * D2R) * 480, alt, c.z - Math.cos(b * D2R) * 480);
      return { spawn: { x: c.x - 2600, z: c.z + 2400, alt: 220 }, rings: [at(225, 150), at(300, 130), at(20, 130), at(100, 150), P(40.6895, -74.0168, 170), P(40.7005, -74.0215, 150), P(40.7180, -74.0235, 190)].map((p) => ({ p, r: 28 })) }; } },
  { id: 'kopru', name: 'Köprü Altı', plane: 'spitfire', tod: 'sunset', icon: '🌉',
    desc: 'Verrazzano\'dan başla; Brooklyn ve Williamsburg köprülerinin altından geç, East River üzerinde tırman. Güverteye çarpma!', stars: [150, 200, 280],
    setup() { const rs = [['verrazzano', 34, 18], ['brooklyn', 23, 12], ['williamsburg', 23, 12]].map(([k, y, r]) => ({ p: BR[k][0].clone().setY(y), r }));
      rs.splice(2, 0, { p: P(40.7066, -73.9835, 26), r: 20 });
      rs.splice(1, 0, { p: P(40.6990, -74.0060, 30), r: 22 });
      rs.push({ p: P(40.7250, -73.9670, 130), r: 32 });
      const s = BR.verrazzano[0]; return { spawn: { x: s.x + 1200, z: s.z + 3400, alt: 70, speed: 105 }, rings: rs }; } },
  { id: 'kanyon', name: 'Gökdelen Kanyonu', plane: 'f16', tod: 'noon', icon: '🏙️',
    desc: '6. Bulvar boyunca gökdelenlerin arasından alçaktan uç. Cadde 30 metre genişliğinde; kanatların binalara değmesin.', stars: [42, 52, 70],
    setup() { const at = (a, alt) => { const [x, z] = g2w(a, -245); return V3(x, alt, z); }; const s = at(-1300, 0);
      return { spawn: { x: s.x, z: s.z, alt: 70, heading: 29, speed: 112, throttle: 0.62 }, rings: [[-650, 70], [-150, 70], [350, 70], [850, 70], [1350, 75], [1850, 90], [2700, 260]].map(([a, h], i, arr) => ({ p: at(a, h), r: i === arr.length - 1 ? 40 : 14 })) }; } },
  { id: 'inis', name: 'Hassas İniş', plane: 'a320', tod: 'sunset', icon: '🛬',
    desc: 'JFK Pist 31L\'ye son yaklaşmadasın. Pistin üzerinde, yavaşça teker koy (600 ft/dk altı) ve fren yapıp dur. B = fren.', stars: null,
    setup(W) { const rw = W.runways[0], h = rw.h, d = V3(Math.sin(h), 0, -Math.cos(h)); const th = V3(rw.x + d.x * rw.len / 2, 0, rw.z + d.z * rw.len / 2);
      const sp = th.clone().addScaledVector(d, 8500);
      return { spawn: { x: sp.x, z: sp.z, alt: 455, heading: (h / D2R + 180) % 360, speed: 76, gear: true, flaps: 1, throttle: 0.42 }, land: rw }; } },
  { id: 'dalas', name: 'İlk İt Dalaşı', plane: 'f16', load: 'hava', tod: 'noon', icon: '🎯',
    desc: 'İki MiG-21 Manhattan üzerine geliyor. Onları düşür. Kilitlenmek için hedefi karenin içine al, V ya da sağ tık füze.', stars: [70, 130, 210],
    setup() { const c = P(40.69, -74.03, 1500); return { spawn: { x: c.x, z: c.z, alt: 1500, heading: 20 }, bots: [['mig21', P(40.80, -73.99, 1600), 0.35], ['mig21', P(40.81, -73.97, 1700), 0.35]].map(([k, p, sk]) => ({ key: k, p, skill: sk, heading: 200 })) }; } },
  { id: 'bomba', name: 'Bombardıman', plane: 'f15e', load: 'kara', tod: 'morning', icon: '💣',
    desc: 'Kırmızı ışıkla işaretli üç hedef binayı yık. Turuncu CCIP halkası bombanın düşeceği yeri gösterir; N ya da BOMBA ile bırak.', stars: [140, 200, 290],
    setup(W) { const pts = [[40.7440, -73.9480], [40.6760, -74.0110], [40.7280, -74.0430]];
      const tg = pts.map(([a, b]) => { const p = P(a, b, 0); return W.findBuilding(p.x, p.z, 450, 15, 120); }).filter(Boolean);
      return { spawn: { ...P(40.64, -74.06, 0), alt: 1200, heading: 30 }, targets: tg }; } },
  { id: 'onleme', name: 'Önleme', plane: 'f22', load: 'hava', tod: 'noon', icon: '🛡️',
    desc: 'Dört Tu-160 bombardıman uçağı doğudan New York\'a geliyor. Manhattan\'a 4 km yaklaşmadan hepsini düşür!', stars: [110, 160, 220],
    setup() { const bots = [[40.74, -73.47, 2600], [40.76, -73.45, 2900], [40.72, -73.44, 2400], [40.78, -73.49, 3200]].map(([a, b, h]) => ({ key: 'tu160', p: P(a, b, h), skill: 0.5, bomber: true, hp: 180, heading: 270, speed: 205 }));
      return { spawn: { ...P(40.755, -73.93, 0), alt: 3000, heading: 90, speed: 240 }, bots, goal: MIDTOWN }; } },
  { id: 'kurtarma', name: 'Çatı Kurtarma', plane: 'ec135', tod: 'sunset', icon: '🚁',
    desc: 'Helikopterle yeşil ışıklı üç gökdelen çatısına sırayla in ve 2 saniye bekle. Shift/Z kolektif, W/S/A/D eğim.', stars: [150, 220, 320],
    setup(W) { const pts = [[40.7243, -73.9973], [40.7420, -74.0048], [40.7505, -73.9934]];
      const roofs = pts.map(([a, b]) => { const p = P(a, b, 0); return W.findBuilding(p.x, p.z, 400, 35, 150); }).filter(Boolean);
      return { spawn: { ...W.spawns.find((x) => x.id === 'heliport') }, roofs }; } },
  { id: 'as', name: 'As Pilot', plane: 'su57', load: 'hava', tod: 'sunset', icon: '🏆',
    desc: 'Son sınav: dört usta pilot (F-22, F-35, Typhoon, Rafale) füzeleriyle sana saldırıyor. Fişek atmayı (L) unutma!', stars: [140, 230, 340],
    setup() { const c = P(40.70, -74.02, 2500), bots = [['f22', 40.84, -73.99], ['f35a', 40.83, -73.95], ['typhoon', 40.85, -73.93], ['rafale', 40.82, -74.02]].map(([k, a, b], i) => ({ key: k, p: P(a, b, 2300 + i * 250), skill: 0.85, heading: 200, missiles: 2 }));
      return { spawn: { x: c.x, z: c.z, alt: 2500, heading: 15 }, bots }; } },
];
export const unlocked = (i) => i === 0 || (prog.stars[MISSIONS[i - 1].id] || 0) > 0;

// ---------------- Yapay zekâ pilotu ----------------
function steer(fm, dir) {
  const lt = dir.clone().applyQuaternion(fm.q.clone().invert());
  const ang = Math.acos(THREE.MathUtils.clamp(-lt.z, -1, 1)), infl = THREE.MathUtils.clamp(ang / (10 * D2R), 0, 1);
  const fp = fm.speed > 25 ? fm.vel.clone().normalize().applyQuaternion(fm.q.clone().invert()) : V3(0, 0, -1);
  let p = THREE.MathUtils.clamp((lt.y - fp.y) * 5 + lt.y * 1.2 - fm.w.x * 0.3, -1, 1); if (-lt.z < 0 && lt.y >= -0.3) p = 1; if (ang > 25 * D2R) p = Math.max(p, 0);
  const ag = THREE.MathUtils.clamp(lt.x * 3.6, -1, 1), lv = THREE.MathUtils.clamp(fm.right.y * 2.5, -1, 1);
  return { pitch: p, roll: THREE.MathUtils.clamp(lv + (ag - lv) * infl + fm.w.z * 0.18, -1, 1), yaw: THREE.MathUtils.clamp(lt.x * 2.2, -1, 1) };
}

export function createMissions(ctx) {
  const { scene, TYPES } = ctx;
  let M = null; // etkin görev durumu
  const ringMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false });
  let botSeq = 0;

  function clear() {
    if (!M) return;
    for (const o of M.objs) scene.remove(o);
    for (const b of M.bots) { if (b.mesh) scene.remove(b.mesh); scene.remove(b.label); }
    M = null; hideResult();
  }

  function start(def) {
    clear();
    const W = ctx.world(), cfg = def.setup(W);
    M = { def, cfg, t: 0, objs: [], rings: [], ringIdx: 0, bots: [], targets: [], roofs: [], roofIdx: 0, roofT: 0, done: false, failed: false, lastVs: 0, wasGround: false, touched: null, prev: null };
    // halkalar
    (cfg.rings || []).forEach((r, i, arr) => {
      const next = arr[i + 1] ? arr[i + 1].p : null, prevP = i ? arr[i - 1].p : V3(cfg.spawn.x, cfg.spawn.alt || 30, cfg.spawn.z);
      const n = (next ? next.clone().sub(prevP) : r.p.clone().sub(prevP)).normalize();
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(r.r, Math.max(0.6, r.r * 0.07), 10, 48), ringMat(0x37d7ff));
      mesh.position.copy(r.p); mesh.lookAt(r.p.clone().add(n)); scene.add(mesh); M.objs.push(mesh);
      M.rings.push({ p: r.p, n, r: r.r, mesh });
    });
    // işaretli hedef binalar
    for (const c of cfg.targets || []) {
      const top = c.h0, pil = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(c.hw, c.hd) * 0.6, Math.max(c.hw, c.hd) * 0.6, 900, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      pil.position.set(c.x, top + 450, c.z); scene.add(pil); M.objs.push(pil); M.targets.push({ c, mesh: pil });
    }
    for (const c of cfg.roofs || []) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.min(c.hw, c.hd) * 0.8, 0.5, 8, 32), ringMat(0x2bff7a)); ring.rotation.x = Math.PI / 2; ring.position.set(c.x, c.h0 + 0.6, c.z);
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 500, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x2bff7a, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      pil.position.set(c.x, c.h0 + 250, c.z); scene.add(ring, pil); M.objs.push(ring, pil); M.roofs.push({ c, ring, pil });
    }
    // düşman pilotlar
    for (const b of cfg.bots || []) spawnBot(b);
    showObjective();
    return cfg;
  }

  function spawnBot(b) {
    const T = TYPES[b.key], fm = new ctx.Flight(b.key);
    fm.reset(b.p.x, b.p.y, b.p.z, b.heading ?? 0, b.speed ?? (T.mil ? 210 : 150), false); fm.gear = false; fm.throttle = b.bomber ? 0.85 : 0.9;
    const bot = { id: 'bot:' + (++botSeq), key: b.key, name: T.name.split(' ')[0], fm, skill: b.skill ?? 0.5, bomber: !!b.bomber, hp: b.hp ?? T.hp, maxHp: b.hp ?? T.hp, alive: true, mesh: null, label: ctx.nameSprite('DÜŞMAN ' + T.name.split(' ')[0], '#ff6b6b'), gunCd: 1 + Math.random() * 2, burst: 0, mslCd: 8 + Math.random() * 8, msl: b.missiles || 0, think: 0, wobble: V3(), disp: fm.pos, vel: fm.vel };
    scene.add(bot.label);
    ctx.loadModel(b.key).then((o) => { if (!M || !M.bots.includes(bot)) return; bot.mesh = o; scene.add(o); ctx.applyLivery(o, T.lv, T); });
    M.bots.push(bot);
  }

  function killBot(bot, why) {
    if (!bot.alive) return; bot.alive = false; bot.wreck = 8;
    const p = bot.fm.pos; ctx.particles.explosion(p.x, p.y, p.z, 1.6 + bot.fm.T.len / 25); ctx.boomSound(p);
    if (bot.mesh) bot.mesh.visible = false; bot.label.visible = false;
    ctx.flash(`${bot.name} düşürüldü!`); addXP(25); ctx.onKill(bot.name);
    // düşen enkaz yere çarpınca büyük patlama
    bot.fall = { p: p.clone(), v: bot.fm.vel.clone().multiplyScalar(0.6) };
  }

  function updateBots(dt) {
    const me = ctx.me(), P0 = me.alive && me.fm ? me.fm : null, W = ctx.world();
    for (const b of M.bots) {
      if (!b.alive) {
        if (b.fall) { b.fall.v.y -= 9.81 * dt; b.fall.p.addScaledVector(b.fall.v, dt); if (Math.random() < dt * 30) ctx.particles.puff(b.fall.p.x, b.fall.p.y, b.fall.p.z, { s0: 4, s1: 22, life: 5, col: [0.12, 0.12, 0.12], a: 0.7 });
          if (Math.random() < dt * 20) ctx.particles.puff(b.fall.p.x, b.fall.p.y, b.fall.p.z, { s0: 3, s1: 7, life: 0.6, fire: true, col: [1, 0.6, 0.2], a: 1 });
          if (b.fall.p.y <= W.groundAt(b.fall.p.x, b.fall.p.z, b.fall.p.y).y) { ctx.bigBoom(b.fall.p.clone(), Math.min(2, 0.5 + b.fm.T.mass / 150000), null); b.fall = null; } }
        continue;
      }
      const fm = b.fm, T = fm.T;
      let dir;
      if (b.bomber) {
        const g = M.cfg.goal; dir = V3(g.x - fm.pos.x, 0, g.z - fm.pos.z).normalize(); dir.y = THREE.MathUtils.clamp((b.alt0 ?? (b.alt0 = fm.pos.y)) - fm.pos.y, -300, 300) / 1500;
        dir.normalize();
        if (Math.hypot(g.x - fm.pos.x, g.z - fm.pos.z) < 4000 && !M.done) fail(`${b.name} bombardıman uçağı Manhattan'a ulaştı!`);
      } else if (P0) {
        const toP = P0.pos.clone().sub(fm.pos), dist = toP.length();
        const lead = P0.pos.clone().addScaledVector(P0.vel, dist / 1000 * (0.5 + b.skill * 0.5));
        dir = lead.sub(fm.pos).normalize();
        b.think -= dt; if (b.think <= 0) { b.think = 0.6 + Math.random(); b.wobble.set((Math.random() - 0.5), (Math.random() - 0.5) * 0.5, (Math.random() - 0.5)).multiplyScalar((1 - b.skill) * 0.5); }
        dir.add(b.wobble).normalize();
        // silahlar
        const fwdTo = fm.fwd.dot(dir), ang = Math.acos(THREE.MathUtils.clamp(fwdTo, -1, 1));
        b.gunCd -= dt; b.mslCd -= dt;
        if (b.burst > 0) { b.burst -= dt; b.fireAcc = (b.fireAcc || 0) + dt * 22; while (b.fireAcc >= 1) { b.fireAcc--; const spread = 0.004 + (1 - b.skill) * 0.02; const d = fm.fwd.clone().add(V3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread)).normalize();
          ctx.spawnBullet(fm.pos.clone().addScaledVector(fm.fwd, T.len * 0.55), d.multiplyScalar(1050).add(fm.vel), b.name); } }
        else if (b.gunCd <= 0 && ang < (2.5 + (1 - b.skill) * 3) * D2R && dist < 1100) { b.burst = 0.5 + b.skill * 0.6; b.gunCd = 1.2 + (1 - b.skill) * 2; }
        if (b.msl > 0 && b.mslCd <= 0 && ang < 22 * D2R && dist > 1200 && dist < 5500) { b.msl--; b.mslCd = 12 + Math.random() * 6; ctx.spawnMissile(fm.pos.clone().addScaledVector(fm.up, -1), fm.vel.clone().addScaledVector(fm.fwd, 20), ctx.playerId(), b.name); }
        fm.throttle = dist > 1800 ? 1 : 0.88;
      } else dir = V3(fm.fwd.x, 0, fm.fwd.z).normalize();
      // yer ve bina kaçınma
      const ahead = fm.pos.clone().addScaledVector(fm.vel, 4.5), gA = W.groundAt(ahead.x, ahead.z, 1e9).y, gH = W.groundAt(fm.pos.x, fm.pos.z, 1e9).y;
      if (ahead.y - gA < 420 || fm.pos.y - gH < 380) dir = V3(fm.fwd.x * 0.6, 1, fm.fwd.z * 0.6).normalize();
      const inp = steer(fm, dir); if (b.bomber) { inp.roll *= 0.6; inp.pitch *= 0.5; }
      if (!b.bomber) inp.pitch *= 0.65 + b.skill * 0.35;
      const steps = Math.max(1, Math.ceil(dt * 120));
      for (let i = 0; i < steps; i++) { fm.step(dt / steps, inp, W); if (fm.crashed) break; }
      if (fm.crashed) { killBot(b); b.fall = null; ctx.bigBoom(fm.pos.clone(), Math.min(2, 0.5 + T.mass / 150000), null); continue; }
      if (b.mesh) { b.mesh.position.copy(fm.pos); b.mesh.quaternion.copy(fm.q); ctx.animateModel(b.mesh, b.key, fm.throttle, false, dt); b.mesh.updateMatrixWorld(); ctx.updateLivery(b.mesh); }
      b.label.position.copy(fm.pos).y += (T.mheight || 4) + 6;
      if (b.hp < b.maxHp * 0.5 && Math.random() < dt * 20) ctx.particles.puff(fm.pos.x, fm.pos.y, fm.pos.z, { s0: 2, s1: 14, life: 4, col: [0.15, 0.15, 0.15], a: 0.6 });
      // oyuncuyla çarpışma
      if (P0 && !P0.onGround && fm.pos.distanceTo(P0.pos) < (Math.max(T.len, T.span) + Math.max(P0.T.len, P0.T.span)) * 0.3) { killBot(b); ctx.killMe(`${b.name} ile çarpıştın`); }
    }
  }

  function update(dt) {
    if (!M || M.done) { if (M) updateBots(dt); return; }
    M.t += dt;
    const me = ctx.me(); if (!me.fm) return;
    const fm = me.fm, pos = fm.pos;
    // halkalar
    if (M.rings.length && M.prev && me.alive) {
      const r = M.rings[M.ringIdx];
      if (r) {
        const d0 = M.prev.clone().sub(r.p).dot(r.n), d1 = pos.clone().sub(r.p).dot(r.n);
        if (d0 <= 0 && d1 > 0) { const t = d0 / (d0 - d1), hit = M.prev.clone().lerp(pos, t); if (hit.distanceTo(r.p) < r.r) { r.mesh.visible = false; M.ringIdx++; ctx.beep(1200 + M.ringIdx * 60); if (M.ringIdx >= M.rings.length) complete(); else showObjective(); } }
      }
      M.rings.forEach((rr, i) => { if (!rr.mesh.visible) return; const nxt = i === M.ringIdx; rr.mesh.material.color.set(nxt ? 0xffc23a : 0x37d7ff); rr.mesh.material.opacity = nxt ? 0.75 + 0.25 * Math.sin(M.t * 6) : (i === M.ringIdx + 1 ? 0.55 : 0.25); });
    }
    M.prev = pos.clone();
    // hedefler
    if (M.targets.length) { let left = 0; for (const t of M.targets) { if (t.c.dead) { if (t.mesh.visible) { t.mesh.visible = false; ctx.flash('Hedef yok edildi!'); addXP(25); } } else left++; } M.left = left; if (!left) complete(); }
    // çatı inişi
    if (M.roofs.length) {
      const r = M.roofs[M.roofIdx];
      M.roofs.forEach((rr, i) => { rr.ring.visible = rr.pil.visible = i >= M.roofIdx; rr.pil.material.opacity = i === M.roofIdx ? 0.3 + 0.15 * Math.sin(M.t * 5) : 0.1; });
      if (r) { const on = fm.onGround && Math.hypot(pos.x - r.c.x, pos.z - r.c.z) < Math.max(r.c.hw, r.c.hd) && (fm.groundY ?? 0) > r.c.h0 - 2 && fm.speed < 2.5;
        M.roofT = on ? M.roofT + dt : 0; if (M.roofT > 2) { M.roofIdx++; M.roofT = 0; ctx.beep(1500); ctx.flash('Yolcular alındı!'); if (M.roofIdx >= M.roofs.length) complete(); else showObjective(); } }
    }
    // iniş
    if (M.cfg.land) {
      const rw = M.cfg.land, dx = pos.x - rw.x, dz = pos.z - rw.z, along = dx * Math.sin(rw.h) - dz * Math.cos(rw.h), across = dx * Math.cos(rw.h) + dz * Math.sin(rw.h);
      const onRw = Math.abs(along) < rw.len / 2 && Math.abs(across) < rw.wid / 2 + 6;
      if (!fm.onGround) M.lastVs = fm.vel.y;
      if (fm.onGround && !M.wasGround && fm.age > 2) { if (!onRw) return fail('Pistin dışına indin.'); M.touched = Math.round(-M.lastVs * 196.85); ctx.flash(`Teker koydu: ${M.touched} ft/dk`); }
      M.wasGround = fm.onGround;
      if (M.touched !== null && fm.onGround && !onRw) return fail('Pistten çıktın.');
      if (M.touched !== null && fm.onGround && fm.speed < 4) complete();
    }
    // düşmanlar
    if (M.bots.length) { updateBots(dt); M.left = M.bots.filter((b) => b.alive).length; if (!M.left) complete(); }
  }

  function starsFor() {
    const d = M.def;
    if (d.id === 'inis') return M.touched < 240 ? 3 : M.touched < 480 ? 2 : 1;
    return M.t <= d.stars[0] ? 3 : M.t <= d.stars[1] ? 2 : 1;
  }
  function complete() {
    if (M.done) return; M.done = true;
    const st = starsFor(), id = M.def.id, prev = prog.stars[id] || 0;
    const gain = st * 100 + (prev ? 0 : 200); prog.stars[id] = Math.max(prev, st); prog.xp += gain; save();
    const idx = MISSIONS.indexOf(M.def);
    showResult(true, M.def.name, M.def.id === 'inis' ? `Teker koyma: ${M.touched} ft/dk` : `Süre: ${fmt(M.t)}`, st, `+${gain} XP · Rütbe: ${rankOf().name}`, idx + 1 < MISSIONS.length);
    ctx.onComplete();
  }
  function fail(reason) { if (!M || M.done) return; M.done = true; M.failed = true; showResult(false, M.def.name, reason, 0, '', false); }
  function onPlayerDeath(reason) { if (M && !M.done) fail(reason); }

  // ---------------- Silah etkileşimi ----------------
  const _a = V3(), _b = V3();
  function hitTest(p0, p1, dmg) {
    if (!M) return false;
    for (const b of M.bots) {
      if (!b.alive) continue; const r = b.fm.T.len * 0.45, ab = _a.copy(p1).sub(p0), t = THREE.MathUtils.clamp(_b.copy(b.fm.pos).sub(p0).dot(ab) / Math.max(ab.lengthSq(), 1e-6), 0, 1);
      if (p0.clone().addScaledVector(ab, t).distanceTo(b.fm.pos) < r) { damage(b.id, dmg); return true; }
    }
    return false;
  }
  function damage(id, dmg) { const b = M && M.bots.find((x) => x.id === id); if (!b || !b.alive) return; b.hp -= dmg; if (b.hp <= 0) killBot(b); }
  function blast(pos, R) { if (!M) return; for (const b of M.bots) if (b.alive) { const d = b.fm.pos.distanceTo(pos); if (d < R * 2) damage(b.id, 400 * (1 - d / (R * 2))); } }
  const targets = () => (M ? M.bots.filter((b) => b.alive).map((b) => ({ id: b.id, disp: b.fm.pos, vel: b.fm.vel, alive: true, key: b.key, name: b.name, bot: true })) : []);
  const getBot = (id) => M && M.bots.find((b) => b.id === id && b.alive);

  // ---------------- HUD ----------------
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  function objective() {
    if (!M) return '';
    const d = M.def;
    if (M.rings.length) return `Halka ${Math.min(M.ringIdx + 1, M.rings.length)} / ${M.rings.length}`;
    if (M.targets.length) return `Hedef bina: ${M.left ?? M.targets.length} kaldı`;
    if (M.roofs.length) return `Çatı ${Math.min(M.roofIdx + 1, M.roofs.length)} / ${M.roofs.length}${M.roofT > 0 ? ` · bekle ${(2 - M.roofT).toFixed(1)} sn` : ''}`;
    if (M.cfg.land) return M.touched !== null ? 'Fren yap ve pistte dur (B)' : 'Pist 31L\'ye in';
    if (M.bots.length) return `Düşman: ${M.left ?? M.bots.length} kaldı`;
    return d.desc;
  }
  function showObjective() { if (M) ctx.flash(objective()); }
  function drawHUD(g, W, H, cam, s) {
    if (!M) return;
    g.save(); g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 4;
    g.font = `700 ${18 * s}px Rajdhani, sans-serif`; g.fillStyle = '#ffd36b'; g.fillText(`${M.def.icon} ${M.def.name}`, W / 2, 92 * s);
    g.font = `600 ${16 * s}px Rajdhani, sans-serif`; g.fillStyle = '#fff'; g.fillText(`${objective()}  ·  ${fmt(M.t)}`, W / 2, 114 * s);
    // yön işaretleri
    const marks = [];
    const r = M.rings[M.ringIdx]; if (r) marks.push([r.p, '#ffc23a', 'HALKA']);
    for (const t of M.targets) if (!t.c.dead) marks.push([V3(t.c.x, t.c.h0, t.c.z), '#ff4d4d', 'HEDEF']);
    const rf = M.roofs[M.roofIdx]; if (rf) marks.push([V3(rf.c.x, rf.c.h0, rf.c.z), '#2bff7a', 'ÇATI']);
    if (M.cfg.land && M.touched === null) marks.push([V3(M.cfg.land.x, LAND_Y, M.cfg.land.z), '#7de2ff', 'PİST']);
    for (const b of M.bots) if (b.alive) marks.push([b.fm.pos, '#ff4d4d', null, b]);
    const camPos = cam.getWorldPosition(V3());
    for (const [p, col, lbl, bot] of marks) {
      const v = p.clone().project(cam), dist = camPos.distanceTo(p);
      const onScreen = v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.92;
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2;
      if (onScreen) {
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        if (bot) { const bx = 16; g.strokeRect(x - bx, y - bx, bx * 2, bx * 2); g.font = `600 ${12 * s}px Rajdhani, sans-serif`; g.fillText(`${bot.name} ${(dist / 1852).toFixed(1)} nm`, x, y + bx + 13);
          const hp = Math.max(0, bot.hp / bot.maxHp); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - 16, y - bx - 8, 32, 4); g.fillStyle = col; g.fillRect(x - 16, y - bx - 8, 32 * hp, 4); }
        else { g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 10, y); g.lineTo(x, y + 10); g.lineTo(x - 10, y); g.closePath(); g.stroke(); g.font = `600 ${12 * s}px Rajdhani, sans-serif`; g.fillText(`${lbl} ${dist > 1000 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist) + ' m'}`, x, y + 24); }
      } else if (!bot || marks.length < 6) {
        let x = v.x, y = v.y; if (v.z > 1) { x = -x; y = -y; } const a = Math.atan2(-y, x), rr = Math.min(W, H) * 0.42;
        const ax = W / 2 + Math.cos(a) * rr, ay = H / 2 + Math.sin(a) * rr;
        g.save(); g.translate(ax, ay); g.rotate(a); g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -9); g.lineTo(-8, 9); g.closePath(); g.fill(); g.restore();
      }
    }
    g.restore();
  }
  function miniMarks() {
    if (!M) return [];
    const out = []; const r = M.rings[M.ringIdx]; if (r) out.push([r.p.x, r.p.z, '#ffc23a']);
    for (const t of M.targets) if (!t.c.dead) out.push([t.c.x, t.c.z, '#ff4d4d']);
    const rf = M.roofs[M.roofIdx]; if (rf) out.push([rf.c.x, rf.c.z, '#2bff7a']);
    for (const b of M.bots) if (b.alive) out.push([b.fm.pos.x, b.fm.pos.z, '#ff4d4d']);
    return out;
  }

  // ---------------- Sonuç ekranı ----------------
  let resEl = null;
  function showResult(ok, title, line, stars, xp, hasNext) {
    hideResult(); resEl = document.createElement('section'); resEl.className = 'screen'; resEl.id = 'mres'; resEl.style.cssText = 'z-index:25;background:rgba(3,8,14,.62)';
    resEl.innerHTML = `<div class="card" style="max-width:460px;text-align:center"><h1 style="font-size:40px;color:${ok ? '#7dff9a' : '#ff5a5a'}">${ok ? 'GÖREV BAŞARILI' : 'GÖREV BAŞARISIZ'}</h1>
      <div style="font:700 22px Rajdhani,sans-serif;margin:8px 0">${title}</div>
      ${ok ? `<div style="font-size:46px;letter-spacing:6px;margin:6px 0">${'★'.repeat(stars)}<span style="opacity:.25">${'★'.repeat(3 - stars)}</span></div>` : ''}
      <p style="color:#cfe0ee">${line}</p><p style="color:#ffd36b;font-weight:600">${xp}</p>
      <div class="row" style="justify-content:center;margin-top:14px"><button id="mrRetry" class="sec">TEKRAR</button>${hasNext ? '<button id="mrNext">SONRAKİ GÖREV</button>' : ''}<button id="mrMenu" class="sec">GÖREVLER</button></div></div>`;
    document.body.appendChild(resEl);
    resEl.querySelector('#mrRetry').onclick = () => ctx.startMission(M.def);
    if (hasNext) resEl.querySelector('#mrNext').onclick = () => ctx.startMission(MISSIONS[MISSIONS.indexOf(M.def) + 1]);
    resEl.querySelector('#mrMenu').onclick = () => ctx.missionMenu();
    if (document.exitPointerLock) document.exitPointerLock();
  }
  function hideResult() { if (resEl) { resEl.remove(); resEl = null; } }

  return { start, clear, update, onPlayerDeath, hitTest, damage, blast, targets, getBot, drawHUD, miniMarks, get active() { return M; }, get running() { return !!M && !M.done; } };
}

// Görev seçim ekranı
export function renderMissionList(el, onPick) {
  const rk = rankOf();
  const total = MISSIONS.reduce((a, m) => a + (prog.stars[m.id] || 0), 0);
  el.innerHTML = `<div class="mhead"><div><b>${rk.name}</b> · ${prog.xp} XP${rk.next ? ` · sonraki rütbe <b>${rk.nextName}</b>: ${rk.next} XP` : ''}</div><div>★ ${total} / ${MISSIONS.length * 3}</div></div>
    <div class="mbar"><i style="width:${rk.next ? Math.round((prog.xp - rk.base) / (rk.next - rk.base) * 100) : 100}%"></i></div>
    <div class="mgrid">${MISSIONS.map((m, i) => { const st = prog.stars[m.id] || 0, open = unlocked(i);
      return `<div class="mcard${open ? '' : ' locked'}" data-i="${i}"><div class="mi">${open ? m.icon : '🔒'}</div><div><b>${i + 1}. ${m.name}</b><small>${m.desc}</small>
        <div class="ms">${'★'.repeat(st)}<span>${'★'.repeat(3 - st)}</span> · ${m.plane === 'ec135' ? 'Helikopter' : m.plane.toUpperCase()}</div></div></div>`; }).join('')}</div>`;
  el.querySelectorAll('.mcard').forEach((c) => { c.onclick = () => { const i = +c.dataset.i; if (unlocked(i)) onPick(MISSIONS[i]); }; });
}
