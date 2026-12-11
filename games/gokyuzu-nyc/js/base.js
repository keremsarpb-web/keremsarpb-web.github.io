// Gökyüzü NYC – kendi hava üssün: pist, hangarlar, park etmiş filon, radar, SAM füzeleri, uçaksavar, ikmal
import * as THREE from 'three';
import { HALF, LAND_Y } from './nyc.js';
import { prog, rankIndex } from './missions.js';

const D2R = Math.PI / 180;
export const PARTS = {
  radar: { name: 'Radar', cost: 20, max: 1, hp: 120, info: 'Düşmanları 35 km\'den mini haritada gösterir, üssüne yaklaşınca uyarır.' },
  sam: { name: 'SAM füze bataryası', cost: 25, max: 4, hp: 100, info: '9 km menzilli güdümlü füzeler; 4 atış, sonra yeniden dolum.' },
  aa: { name: 'Uçaksavar topu', cost: 12, max: 6, hp: 60, info: '2,8 km menzilli çift namlulu top.' },
  repair: { name: 'İkmal ve tamir', cost: 15, max: 1, hp: 120, info: 'Üste durunca uçağını tamir eder, mermi, füze ve bombaları doldurur.' },
  hangar: { name: 'Hangar', cost: 6, max: 4, hp: 150, info: 'Kemerli uçak hangarı.' },
  tower: { name: 'Kontrol kulesi', cost: 5, max: 1, hp: 120, info: 'Üssün simgesi.' },
};
export const COLORS = ['#e30a17', '#1e6fff', '#2bd96b', '#ffd23f', '#c04dff', '#ff7b1c', '#f2f2f2'];
export const budget = () => 100 + rankIndex() * 25;
export const costOf = (s) => Object.keys(PARTS).reduce((a, k) => a + (s[k] || 0) * PARTS[k].cost, 0);
const RW_LEN = 1800, RW_W = 45;

// gelen veriyi doğrula (online)
export function sanitize(b, TYPES) {
  if (!b || typeof b !== 'object') return null;
  const n = (v, lo, hi) => Math.max(lo, Math.min(hi, +v || 0));
  const s = {}; for (const k in PARTS) s[k] = Math.round(n(b.s && b.s[k], 0, PARTS[k].max));
  return { name: String(b.name || 'Üs').slice(0, 18), col: COLORS.includes(b.col) ? b.col : COLORS[0], x: n(b.x, -HALF, HALF), z: n(b.z, -HALF, HALF), h: n(b.h, 0, 359.9), s,
    fleet: (Array.isArray(b.fleet) ? b.fleet : []).filter((k) => TYPES[k]).slice(0, 6) };
}

// ---------------- Ortak malzemeler ----------------
const M = {
  conc: new THREE.MeshStandardMaterial({ color: 0x8f8f89, roughness: 0.95 }),
  apron: new THREE.MeshStandardMaterial({ color: 0x7c7d7a, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.6, metalness: 0.4 }),
  mil: new THREE.MeshStandardMaterial({ color: 0x55603f, roughness: 0.8 }),
  hangar: new THREE.MeshStandardMaterial({ color: 0xa3a8ab, roughness: 0.45, metalness: 0.55 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x1d3446, roughness: 0.08, metalness: 0.9 }),
  white: new THREE.MeshStandardMaterial({ color: 0xe8e8e2, roughness: 0.5 }),
  tank: new THREE.MeshStandardMaterial({ color: 0xd9d9d2, roughness: 0.4, metalness: 0.4 }),
  rubble: new THREE.MeshStandardMaterial({ color: 0x2a2725, roughness: 1 }),
};
let rwTex = null;
function runwayTex() {
  if (rwTex) return rwTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 2048; const x = c.getContext('2d');
  x.fillStyle = '#2b2c2f'; x.fillRect(0, 0, 128, 2048); x.fillStyle = '#e8e8e0';
  x.fillRect(5, 0, 3, 2048); x.fillRect(120, 0, 3, 2048);
  for (let y = 160; y < 1880; y += 48) x.fillRect(62, y, 4, 26);
  for (const y0 of [10, 2048 - 10 - 40]) for (let i = 0; i < 10; i++) x.fillRect(12 + i * 11 + (i >= 5 ? 6 : 0), y0, 6, 40);
  rwTex = new THREE.CanvasTexture(c); rwTex.colorSpace = THREE.SRGBColorSpace; rwTex.anisotropy = 8; return rwTex;
}
const mk = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };

function buildPart(kind, col) {
  const g = new THREE.Group();
  if (kind === 'hangar') { const arch = new THREE.CylinderGeometry(19, 19, 42, 20); arch.rotateX(Math.PI / 2); g.add(mk(arch, M.hangar)); const door = new THREE.PlaneGeometry(30, 15); g.add(mk(door, M.dark, 0, 7, -21.05)); g.children[1].rotation.y = Math.PI; return [g, 40, 44, 19]; }
  if (kind === 'tower') { g.add(mk(new THREE.BoxGeometry(8, 32, 8), M.white, 0, 16, 0), mk(new THREE.BoxGeometry(13, 5, 13), M.glass, 0, 34.5, 0), mk(new THREE.BoxGeometry(14, 1, 14), M.dark, 0, 37.5, 0), mk(new THREE.CylinderGeometry(0.15, 0.15, 6, 6), M.dark, 0, 41, 0)); return [g, 14, 14, 41]; }
  if (kind === 'radar') { g.add(mk(new THREE.BoxGeometry(7, 18, 7), M.mil, 0, 9, 0)); const dish = new THREE.Group(); dish.name = 'dish'; const d = mk(new THREE.BoxGeometry(16, 6, 0.8), M.white, 0, 0, 0); dish.add(d, mk(new THREE.BoxGeometry(1.2, 3, 3), M.dark, 0, -2, 1.5)); dish.position.y = 22; g.add(dish); return [g, 10, 10, 25]; }
  if (kind === 'sam') {
    g.add(mk(new THREE.BoxGeometry(4, 3, 11), M.mil, 0, 1.5, 0), mk(new THREE.BoxGeometry(3.6, 2, 3), M.mil, 0, 3.6, -4));
    const l = new THREE.Group(); l.name = 'launch'; for (let i = 0; i < 4; i++) { const t = mk(new THREE.CylinderGeometry(0.42, 0.42, 7, 10), M.tank, (i % 2 - 0.5) * 1.0, (Math.floor(i / 2) - 0.5) * 1.0, 0); t.rotation.x = Math.PI / 2; t.name = 'tube'; l.add(t); }
    const pivot = new THREE.Group(); pivot.name = 'yaw'; pivot.position.set(0, 3.6, 1.5); l.rotation.x = 0.75; pivot.add(l); g.add(pivot);
    g.add(mk(new THREE.CylinderGeometry(1.6, 1.6, 0.3, 16), M.white, 6, 5, 0)); return [g, 12, 12, 8];
  }
  if (kind === 'aa') { g.add(mk(new THREE.CylinderGeometry(2.6, 3, 2, 14), M.mil, 0, 1, 0)); const t = new THREE.Group(); t.name = 'yaw'; t.position.y = 2.6; t.add(mk(new THREE.BoxGeometry(2.6, 1.6, 2.6), M.mil));
    const bar = new THREE.Group(); bar.name = 'pitch'; for (const s of [-0.5, 0.5]) { const b = mk(new THREE.CylinderGeometry(0.12, 0.14, 4, 8), M.dark, s, 0, -2); b.rotation.x = Math.PI / 2; bar.add(b); } t.add(bar); g.add(t); return [g, 6, 6, 5]; }
  if (kind === 'repair') { g.add(mk(new THREE.CylinderGeometry(6, 6, 9, 20), M.tank, -8, 4.5, 0), mk(new THREE.CylinderGeometry(6, 6, 9, 20), M.tank, 8, 4.5, 0), mk(new THREE.BoxGeometry(14, 6, 10), M.white, 0, 3, 14));
    const cross = mk(new THREE.BoxGeometry(6, 1.6, 0.2), new THREE.MeshBasicMaterial({ color: 0xd81b1b }), 0, 4, 8.9); g.add(cross, mk(new THREE.BoxGeometry(1.6, 6, 0.2), cross.material, 0, 4, 8.9)); return [g, 30, 30, 9]; }
  if (kind === 'flag') { g.add(mk(new THREE.CylinderGeometry(0.15, 0.2, 18, 8), M.white, 0, 9, 0)); const f = mk(new THREE.PlaneGeometry(6, 4), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.8 }), 3, 16, 0); f.name = 'flag'; g.add(f); return [g, 1, 1, 18]; }
  return [g, 1, 1, 1];
}

// yerel (u: pist boyunca, v: sağa) → dünya
function layout(b) {
  const L = [], s = b.s;
  for (let i = 0; i < s.hangar; i++) L.push(['hangar', -230 + i * 150, 215, 0]);
  if (s.tower) L.push(['tower', 400, 160, 0]);
  if (s.repair) L.push(['repair', -440, 175, 0]);
  if (s.radar) L.push(['radar', 320, -170, 0]);
  [[45, 1], [135, 1], [225, 1], [315, 1]].slice(0, s.sam).forEach(([a]) => L.push(['sam', Math.cos(a * D2R) * 1150, Math.sin(a * D2R) * 700, a]));
  [30, 90, 150, 210, 270, 330].slice(0, s.aa).forEach((a) => L.push(['aa', Math.cos(a * D2R) * 760, Math.sin(a * D2R) * 430, a]));
  L.push(['flag', 470, 240, 0]);
  return L;
}

export function createBases(ctx) {
  const { scene, TYPES } = ctx;
  const bases = new Map(); // id → kurulu üs
  let own = null; try { own = sanitize(JSON.parse(localStorage.getItem('gnyc-base') || 'null'), TYPES); } catch (e) {}
  const W = () => ctx.world();
  const frame = (b) => { const h = b.h * D2R, d = new THREE.Vector3(Math.sin(h), 0, -Math.cos(h)), r = new THREE.Vector3(Math.cos(h), 0, Math.sin(h)); return { d, r, at: (u, v, y = LAND_Y) => new THREE.Vector3(b.x + d.x * u + r.x * v, y, b.z + d.z * u + r.z * v) }; };

  function validate(b) {
    const w = W(), f = frame(b);
    if (Math.abs(b.x) > HALF - 1500 || Math.abs(b.z) > HALF - 1500) return 'Üs New York haritasının içinde olmalı.';
    for (let u = -RW_LEN / 2 - 50; u <= RW_LEN / 2 + 50; u += 150) for (const v of [-30, 0, 30, 170, 260]) { const p = f.at(u, v); if (!w.isLand(p.x, p.z)) return 'Pist ve apron tamamen karada olmalı (su var). Başka yer seç ya da pistin yönünü çevir.'; }
    for (let u = -RW_LEN / 2; u <= RW_LEN / 2; u += 300) { const p = f.at(u, 120); for (const c of w.query(p.x, p.z, 330)) if (c.grp) return `Bu alanda simge yapı var (${c.grp.name}). Biraz uzağa kur.`; }
    return null;
  }

  function build(id, b, mine) {
    remove(id);
    const w = W(), f = frame(b), root = new THREE.Group(), parts = [];
    // alanı temizle (binalar yıkılır, sessizce)
    for (let u = -RW_LEN / 2 - 100; u <= RW_LEN / 2 + 100; u += 250) w.destroy(f.at(u, 120).x, LAND_Y + 5, f.at(u, 120).z, 360);
    for (const [, u, v] of layout(b)) { const p = f.at(u, v); w.destroy(p.x, LAND_Y + 5, p.z, 40); }
    // pist ve apron
    const rg = new THREE.PlaneGeometry(RW_W, RW_LEN); rg.rotateX(-Math.PI / 2);
    const rw = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: runwayTex(), roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    rw.position.copy(f.at(0, 0, LAND_Y + 0.08)); rw.rotation.y = -b.h * D2R; rw.receiveShadow = true; root.add(rw);
    const ag = new THREE.PlaneGeometry(110, 720); ag.rotateX(-Math.PI / 2); const ap = new THREE.Mesh(ag, M.apron); ap.position.copy(f.at(0, 150, LAND_Y + 0.06)); ap.rotation.y = -b.h * D2R; ap.receiveShadow = true; root.add(ap);
    const tg = new THREE.PlaneGeometry(22, 130); tg.rotateX(-Math.PI / 2); const tx = new THREE.Mesh(tg, M.apron); tx.position.copy(f.at(0, 60, LAND_Y + 0.06)); tx.rotation.y = -b.h * D2R + Math.PI / 2; tx.rotation.y = -b.h * D2R; root.add(tx);
    const tx2 = new THREE.Mesh(new THREE.PlaneGeometry(22, 95).rotateX(-Math.PI / 2), M.apron); tx2.position.copy(f.at(-350, 47, LAND_Y + 0.07)); tx2.rotation.y = -b.h * D2R + Math.PI / 2; root.add(tx2);
    const tx3 = tx2.clone(); tx3.position.copy(f.at(350, 47, LAND_Y + 0.07)); root.add(tx3);
    // yapılar
    for (const [kind, u, v, a] of layout(b)) {
      const [g, w2, d2, hgt] = buildPart(kind, b.col), p = f.at(u, v);
      g.position.copy(p); g.rotation.y = -b.h * D2R + (kind === 'hangar' ? Math.PI / 2 : 0); root.add(g);
      const col = kind === 'flag' ? null : w.addBox(p.x, p.z, -b.h * D2R + (kind === 'hangar' ? Math.PI / 2 : 0), w2, d2, -5, LAND_Y + hgt);
      parts.push({ kind, g, p, col, hp: PARTS[kind] ? PARTS[kind].hp : 1e9, alive: true, cd: 2 + Math.random() * 2, ammo: 4, reload: 0, burst: 0, fireAcc: 0 });
    }
    // park etmiş filo
    b.fleet.forEach((k, i) => {
      const T = TYPES[k], p = f.at(-280 + i * 112, 150);
      ctx.loadModel(k).then((o) => {
        const B = bases.get(id); if (!B || B.root !== root) return;
        o.position.set(p.x, LAND_Y + (T.gearH || 2), p.z); o.rotation.y = -(b.h - 90) * D2R; root.add(o);
        ctx.applyLivery(o, mine ? ctx.liveryOf(k) : T.lv, T); o.updateMatrixWorld(true); ctx.updateLivery(o);
        o.traverse((c) => { if (c.name === 'gear') c.visible = true; });
        const sc = Math.min(1, 95 / Math.max(T.span, T.len)); if (sc < 1) { o.scale.setScalar(sc); o.position.y = LAND_Y + (T.gearH || 2) * sc; }
      });
    });
    const label = ctx.nameSprite(`🏰 ${b.name}`, b.col); label.position.copy(f.at(470, 240, LAND_Y + 30)); label.scale.set(0.16, 0.04, 1); root.add(label);
    scene.add(root);
    const B = { id, b, root, parts, f, mine, alertT: 0 };
    bases.set(id, B); return B;
  }
  function remove(id) { const B = bases.get(id); if (!B) return; scene.remove(B.root); for (const p of B.parts) if (p.col) p.col.y1 = -1e9; bases.delete(id); }

  // ---------------- Savunma yapay zekâsı (yalnızca kendi üssün) ----------------
  const radarRange = 35000;
  function enemies() {
    const out = [];
    for (const r of ctx.remotes().values()) { if (!r.alive || (r.sa || 0) < 25) continue; const gy = W().groundAt(r.disp.x, r.disp.z, r.disp.y).y; if (r.disp.y - gy < 25) continue; out.push({ id: r.id, p: r.disp, v: r.vel, name: r.name }); }
    for (const t of ctx.missionTargets()) out.push({ id: t.id, p: t.disp, v: t.vel, name: t.name });
    return out;
  }
  function aimYaw(g, name, dir) { g.traverse((c) => { if (c.name === name) { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(dir.x, 0, dir.z).normalize()); c.quaternion.copy(q.premultiply(g.quaternion.clone().invert())); } }); }
  function update(dt) {
    for (const B of bases.values()) for (const p of B.parts) if (p.alive && p.kind === 'radar') p.g.getObjectByName('dish').rotation.y += dt * 1.6;
    const B = bases.get('me'); if (!B) return;
    const me = ctx.me(), en = enemies();
    for (const p of B.parts) {
      if (!p.alive) continue;
      if (p.kind === 'sam') {
        p.cd -= dt; if (p.ammo <= 0) { p.reload -= dt; if (p.reload <= 0) p.ammo = 4; continue; }
        let best = null, bd = 9000; for (const e of en) { const d = e.p.distanceTo(p.p); if (d < bd && e.p.y > 60) { bd = d; best = e; } }
        if (best) { aimYaw(p.g, 'yaw', best.p.clone().sub(p.p)); if (p.cd <= 0) {
          const o = p.p.clone(); o.y += 7; const v = best.p.clone().sub(o).normalize().multiplyScalar(90); v.y += 110;
          ctx.fireMissile(o, v, best.id); p.ammo--; p.cd = 5; if (p.ammo <= 0) p.reload = 25;
          ctx.particles.puff(o.x, o.y, o.z, { s0: 6, s1: 30, life: 4, col: [0.85, 0.85, 0.85], a: 0.7, rise: 2 }); if (p.p.distanceTo(ctx.camPos()) < 6000) ctx.flash(`🚀 SAM: ${best.name} hedefine füze atıldı`); } }
      } else if (p.kind === 'aa') {
        p.cd -= dt;
        let best = null, bd = 2800; for (const e of en) { const d = e.p.distanceTo(p.p); if (d < bd) { bd = d; best = e; } }
        if (!best) { p.burst = 0; continue; }
        const o = p.p.clone(); o.y += 3; const tFl = bd / 950, aimP = best.p.clone().addScaledVector(best.v, tFl), dir = aimP.sub(o).normalize();
        aimYaw(p.g, 'yaw', dir);
        if (p.burst <= 0 && p.cd <= 0) { p.burst = 1.4; p.cd = 2.2; }
        if (p.burst > 0) { p.burst -= dt; p.fireAcc += dt * 14; while (p.fireAcc >= 1) { p.fireAcc--; const s = 0.012; const d = dir.clone().add(new THREE.Vector3((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s)).normalize(); ctx.fireBullet(o.clone(), d.multiplyScalar(950), 6); } }
      }
    }
    // radar uyarısı
    const radar = B.parts.find((p) => p.kind === 'radar' && p.alive);
    B.alertT -= dt;
    if (radar && B.alertT <= 0) { const c = B.f.at(0, 0); const near = en.find((e) => Math.hypot(e.p.x - c.x, e.p.z - c.z) < 9000); if (near) { ctx.flash(`📡 RADAR: ${near.name} üssüne yaklaşıyor!`); ctx.beep(); B.alertT = 12; } }
    // ikmal
    const rep = B.parts.find((p) => p.kind === 'repair' && p.alive);
    if (rep && me.alive && me.fm && me.fm.onGround && me.fm.speed < 2 && me.fm.pos.distanceTo(B.f.at(0, 100)) < 1300) { B.repT = (B.repT || 0) + dt; if (B.repT > 3) { B.repT = -1e9; ctx.refill(); ctx.flash('🔧 İkmal tamam: tamir edildi, mühimmat dolduruldu'); } }
    else if (B.repT !== undefined && B.repT < 0 && (!me.fm || !me.fm.onGround)) B.repT = 0; else if (B.repT > 0) B.repT = 0;
  }

  // patlamalar üs yapılarına hasar verir (her istemcide aynı hesaplanır)
  function onBlast(pos, R) {
    for (const B of bases.values()) for (const p of B.parts) {
      if (!p.alive || !PARTS[p.kind]) continue; const d = p.p.distanceTo(pos); if (d > R * 1.6) continue;
      p.hp -= 320 * (1 - d / (R * 1.6));
      if (p.hp <= 0) { p.alive = false; p.g.visible = false; if (p.col) p.col.y1 = -1e9;
        const r = new THREE.Mesh(new THREE.BoxGeometry(14, 2.5, 14), M.rubble); r.position.copy(p.p).y += 1; r.rotation.y = Math.random(); B.root.add(r);
        ctx.particles.explosion(p.p.x, p.p.y + 4, p.p.z, 1.2); ctx.fireAt(p.p);
        ctx.feed(`💥 ${B.b.name} üssünde ${PARTS[p.kind].name} yok edildi`); }
    }
  }
  const radarSees = (pos) => { const B = bases.get('me'); if (!B) return false; const r = B.parts.find((p) => p.kind === 'radar' && p.alive); return !!r && r.p.distanceTo(pos) < radarRange; };
  function spawnPoint() { const B = bases.get('me'); if (!B) return null; const p = B.f.at(-RW_LEN / 2 + 90, 0); return { id: 'mybase', label: `🏰 Üssüm · ${B.b.name}`, x: p.x, z: p.z, heading: B.b.h, ground: true }; }
  function miniMarks() { const out = []; for (const B of bases.values()) { const c = B.f.at(0, 0); out.push([c.x, c.z, B.b.col, B.mine, B.b.h]); } return out; }
  function hudMark() { const B = bases.get('me'); return B ? B.f.at(0, 0) : null; }
  function setOwn(b) { own = b; try { localStorage.setItem('gnyc-base', JSON.stringify(b)); } catch (e) {} if (b) build('me', b, true); else remove('me'); }
  function init() { if (own) { if (validate(own)) own = null; else build('me', own, true); } }

  return { init, validate, setOwn, get own() { return own; }, build, remove, update, onBlast, radarSees, spawnPoint, miniMarks, hudMark, bases };
}

// ---------------- Üs editörü ----------------
export function openEditor(sys, ctx) {
  const TYPES = ctx.TYPES, w = ctx.world();
  let b = sys.own ? JSON.parse(JSON.stringify(sys.own)) : { name: (ctx.playerName() || 'Pilot') + ' Üssü', col: COLORS[0], x: 0, z: 0, h: 40, s: { radar: 1, sam: 1, aa: 2, repair: 1, hangar: 2, tower: 1 }, fleet: [ctx.selType()] };
  let placed = !!sys.own;
  const el = document.createElement('section'); el.className = 'screen'; el.id = 'baseEd'; el.style.cssText = 'z-index:16;background:rgba(3,8,14,.88)';
  el.innerHTML = `<div class="card" style="max-width:1100px">
    <div class="row" style="justify-content:space-between;margin:0"><h1 style="font-size:36px">ÜS<span>SÜM</span></h1><button class="sec" id="beClose">KAPAT</button></div>
    <div class="sub" style="margin:4px 0 12px">Haritada karaya tıklayarak üssünü yerleştir. Binalar temizlenir, pist ve yapılar kurulur. Online odada herkes üssünü görür; düşmanlar bombalayabilir.</div>
    <div class="cols" style="grid-template-columns:minmax(260px,430px) 1fr">
      <div><canvas id="beMap" width="860" height="860" style="width:100%;aspect-ratio:1;border-radius:12px;border:1px solid var(--line);cursor:crosshair;background:#244150"></canvas>
        <label class="f" style="margin-top:8px">Pist yönü: <b id="beHv"></b></label><input type="range" id="beH" min="0" max="179" step="1" style="width:100%">
        <div id="beMsg" style="min-height:20px;color:var(--warn);font-size:13px"></div></div>
      <div>
        <div class="row" style="margin-top:0"><div style="flex:1"><label class="f">Üs adı</label><input id="beName" maxlength="18" style="width:100%"></div>
          <div><label class="f">Renk</label><div id="beCol" style="display:flex;gap:6px"></div></div></div>
        <label class="f">Yapılar · bütçe <b id="beBud"></b> puan (rütbe yükseldikçe artar)</label>
        <div class="mbar"><i id="beBar"></i></div>
        <div id="beParts" style="display:grid;gap:6px"></div>
        <label class="f" style="margin-top:12px">Üste park eden filon (en fazla 6) · <span id="beFn"></span></label>
        <select id="beAdd" style="width:100%"></select>
        <div id="beFleet" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"></div>
        <div class="row" style="margin-top:14px"><button id="beFly">KAYDET VE ÜSSÜMDEN UÇ</button><button id="beSave" class="sec">KAYDET</button><button id="beDel" class="sec">ÜSSÜ SİL</button></div>
      </div></div></div>`;
  document.body.appendChild(el);
  const $ = (id) => el.querySelector('#' + id), map = $('beMap'), g = map.getContext('2d');
  const toPx = (x, z) => [(x + HALF) / (2 * HALF) * 860, (z + HALF) / (2 * HALF) * 860];
  const draw = () => {
    g.drawImage(w.mini, 0, 0, 860, 860);
    for (const [x, z, col, mine] of sys.miniMarks()) if (!mine) { const [a, c] = toPx(x, z); g.fillStyle = col; g.fillRect(a - 4, c - 4, 8, 8); }
    if (placed) { const h = b.h * D2R, [a, c] = toPx(b.x, b.z), k = 860 / (2 * HALF);
      g.save(); g.translate(a, c); g.rotate(h); g.fillStyle = '#111'; g.fillRect(-2.5, -RW_LEN * k / 2, 5, RW_LEN * k); g.fillStyle = b.col; g.fillRect(4, -18, 10, 36); g.restore();
      g.strokeStyle = b.col; g.lineWidth = 2; g.beginPath(); g.arc(a, c, 1150 * 860 / (2 * HALF), 0, 7); g.stroke(); }
  };
  const msg = (t, ok) => { $('beMsg').textContent = t || ''; $('beMsg').style.color = ok ? 'var(--ok)' : 'var(--warn)'; };
  const refresh = () => {
    const B = budget(), used = costOf(b.s);
    $('beBud').textContent = `${used} / ${B}`; $('beBar').style.width = Math.min(100, used / B * 100) + '%'; $('beBar').style.background = used > B ? '#ff5a5a' : '';
    $('beParts').innerHTML = Object.entries(PARTS).map(([k, P]) => `<div class="row" style="margin:0;gap:8px;align-items:center"><button class="sec tiny" data-k="${k}" data-d="-1" style="padding:4px 12px">−</button><b style="width:22px;text-align:center">${b.s[k]}</b><button class="sec tiny" data-k="${k}" data-d="1" style="padding:4px 12px">+</button>
      <div style="flex:1;font-size:13px"><b>${P.name}</b> <span style="color:var(--dim)">· ${P.cost} puan · en fazla ${P.max}</span><br><span style="color:var(--dim);font-size:12px">${P.info}</span></div></div>`).join('');
    $('beParts').querySelectorAll('button').forEach((bt) => { bt.onclick = () => { const k = bt.dataset.k, n = Math.max(0, Math.min(PARTS[k].max, b.s[k] + +bt.dataset.d)); const s2 = { ...b.s, [k]: n }; if (costOf(s2) > budget()) { msg('Bütçe yetmiyor. Görevlerde yıldız topla, rütben yükselsin.'); return; } b.s = s2; refresh(); }; });
    $('beFleet').innerHTML = b.fleet.map((k, i) => `<span class="badge" style="font-size:12px;padding:4px 8px;cursor:pointer" data-i="${i}">${TYPES[k].name} ✕</span>`).join('');
    $('beFleet').querySelectorAll('span').forEach((s) => { s.onclick = () => { b.fleet.splice(+s.dataset.i, 1); refresh(); }; });
    $('beFn').textContent = `${b.fleet.length} / 6`;
    $('beHv').textContent = `${Math.round(b.h)}° / ${Math.round((b.h + 180) % 360)}°`; $('beH').value = b.h % 180;
    draw();
  };
  $('beName').value = b.name; $('beName').oninput = () => { b.name = $('beName').value || 'Üs'; };
  $('beCol').innerHTML = COLORS.map((c) => `<span data-c="${c}" style="width:26px;height:26px;border-radius:50%;background:${c};cursor:pointer;border:3px solid ${c === b.col ? '#fff' : 'transparent'}"></span>`).join('');
  $('beCol').querySelectorAll('span').forEach((s) => { s.onclick = () => { b.col = s.dataset.c; $('beCol').querySelectorAll('span').forEach((t) => { t.style.borderColor = t.dataset.c === b.col ? '#fff' : 'transparent'; }); refresh(); }; });
  $('beAdd').innerHTML = '<option value="">+ Uçak ekle…</option>' + Object.values(TYPES).map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
  $('beAdd').onchange = () => { const k = $('beAdd').value; if (k && b.fleet.length < 6) b.fleet.push(k); $('beAdd').value = ''; refresh(); };
  $('beH').oninput = () => { b.h = +$('beH').value; const e = placed && sys.validate(b); msg(e || (placed ? 'Uygun yer ✓' : ''), !e); refresh(); };
  map.onclick = (e) => {
    const r = map.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 * HALF - HALF, z = (e.clientY - r.top) / r.height * 2 * HALF - HALF;
    const old = { x: b.x, z: b.z }; b.x = x; b.z = z; placed = true;
    const err = sys.validate(b);
    if (err) { // pist yönünü otomatik dene
      let ok = false; for (let h = 0; h < 180 && !ok; h += 15) { b.h = h; if (!sys.validate(b)) ok = true; }
      if (!ok) { msg(err); if (sys.own) { b.x = old.x; b.z = old.z; } else placed = false; refresh(); return; }
      msg(`Pist yönü ${b.h}° olarak ayarlandı ✓`, true);
    } else msg('Uygun yer ✓', true);
    refresh();
  };
  const save = () => { if (!placed) { msg('Önce haritada üssün yerini seç.'); return false; } const err = sys.validate(b); if (err) { msg(err); return false; } if (costOf(b.s) > budget()) { msg('Bütçe aşıldı.'); return false; } sys.setOwn(sanitize(b, TYPES)); ctx.onSaved(); return true; };
  const close = () => el.remove();
  $('beClose').onclick = close;
  $('beSave').onclick = () => { if (save()) { msg('Üs kaydedildi ✓', true); } };
  $('beFly').onclick = () => { if (save()) { close(); ctx.flyFromBase(); } };
  $('beDel').onclick = () => { sys.setOwn(null); ctx.onSaved(); close(); };
  refresh(); if (placed) msg(sys.validate(b) || 'Uygun yer ✓', !sys.validate(b));
}
