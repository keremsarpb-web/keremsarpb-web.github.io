// Gökyüzü NYC – ana oyun
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildWorld, cityUniforms, HALF, LAND_Y, LANDMARK_LABELS } from './nyc.js';
import { TYPES, loadModel, Flight, vStall, density } from './aircraft.js';
import { Particles, makeClouds, fogUniforms, Audio } from './fx.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { applyLivery, updateLivery, PRESETS, PATTERNS, SMOKE } from './livery.js';
import { CATS } from './fleet.js';
import { buildEarth, EARTH_CREDIT, MAPS } from './earth.js';
import { createBases, openEditor, sanitize as sanitizeBase } from './base.js';
import { createMissions, MISSIONS, renderMissionList, prog, rankOf, addXP } from './missions.js';
import { isTouch, tc, setupTouch, showTouch, updateTouchButtons, goFullscreenLandscape } from './touch.js';

const $ = (id) => document.getElementById(id);
const MAP = (() => { const m = new URLSearchParams(location.search).get('map'); return m === 'turkiye' || m === 'avrupa' ? m : 'nyc'; })();
const D2R = Math.PI / 180;
const KT = 1.94384, FT = 3.28084;

// ---------------- Renderer & sahne ----------------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
const scene = new THREE.Scene();
let composer = null, bloomPass = null;
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.32 }, uSat: { value: 1.16 }, uCon: { value: 1.1 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig, uSat, uCon; varying vec2 vUv;
    void main() { vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, uSat); c.rgb = (c.rgb - 0.5) * uCon + 0.5;
      vec2 d = vUv - 0.5; c.rgb *= 1.0 - uVig * dot(d, d) * 1.6; gl_FragColor = c; }`,
};
function setupComposer(on) {
  if (!on) { composer = null; return; }
  if (composer) return;
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.2, 0.45, 0.95);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass(GradeShader));
  composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight);
}
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.3, 90000);
const dolly = new THREE.Group(); dolly.add(camera); scene.add(dolly);

const sky = new Sky(); sky.scale.setScalar(80000); scene.add(sky);
const skyEnv = new Sky(); skyEnv.scale.setScalar(50); const envScene = new THREE.Scene(); envScene.add(skyEnv);
const pmrem = new THREE.PMREMGenerator(renderer);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -700; sc.right = sc.top = 700; sc.near = 10; sc.far = 9000; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x4a4638, 0.6); scene.add(hemi);
scene.fog = new THREE.FogExp2(0xb9c8d8, 0.00004);

// su
const waterNormals = new THREE.TextureLoader().load('https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/waternormals.jpg', (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1500, 1500); });
const water = new THREE.Mesh(new THREE.PlaneGeometry(300000, 300000).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x0e2531, roughness: 0.25, metalness: 0.0, envMapIntensity: 0.35, normalMap: waterNormals, normalScale: new THREE.Vector2(0.5, 0.5) }));
water.receiveShadow = true; scene.add(water);

// yıldızlar
const stars = (() => { const p = []; for (let i = 0; i < 2500; i++) { const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) * 0.95 + 0.05; v.normalize().multiplyScalar(70000); p.push(v.x, v.y, v.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); })();
scene.add(stars);

const particles = new Particles(scene);
const audio = new Audio();
let clouds = null, world = null;

// ---------------- Dünya ----------------
const setLoad = (t, f) => { $('loadtxt').textContent = t; $('loadbar').style.width = Math.round(f * 100) + '%'; };
setTimeout(() => {
  world = MAP === 'nyc' ? buildWorld(scene, renderer, (f) => setLoad('NEW YORK OLUŞTURULUYOR…', f)) : buildEarth(scene, renderer, MAP, (f) => setLoad(`${MAPS[MAP].name.toLocaleUpperCase('tr')} ARAZİSİ YÜKLENİYOR…`, f));
  clouds = makeClouds(scene, HALF, 1);
  setTime('noon');
  fillMenu();
  $('loading').classList.add('hidden'); $('menu').classList.remove('hidden');
  renderer.setAnimationLoop(loop);
}, 30);

// ---------------- Saat / hava ----------------
const TIMES = {
  morning: { el: 14, az: 110, sun: 2.4, hemi: 0.55, fog: 0x9fb4c8, fogD: 0.000032, exp: 0.55, night: 0, turb: 6, ray: 1.5 },
  noon: { el: 52, az: 200, sun: 3.0, hemi: 0.7, fog: 0xb4c6d8, fogD: 0.000024, exp: 0.5, night: 0, turb: 3, ray: 1.2 },
  sunset: { el: 2.5, az: 255, sun: 1.6, hemi: 0.35, fog: 0xc69a82, fogD: 0.000045, exp: 0.55, night: 0.35, turb: 8, ray: 2.5 },
  night: { el: -6, az: 250, sun: 0.0, hemi: 0.12, fog: 0x0a1220, fogD: 0.00004, exp: 0.9, night: 1, turb: 2, ray: 0.5 },
};
let TOD = TIMES.noon; const sunDir = new THREE.Vector3();
function setTime(key) {
  const t = TOD = TIMES[key];
  sunDir.setFromSphericalCoords(1, (90 - t.el) * D2R, t.az * D2R);
  for (const s of [sky, skyEnv]) { const u = s.material.uniforms; u.turbidity.value = t.turb; u.rayleigh.value = t.ray; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8; u.sunPosition.value.copy(sunDir); }
  const env = pmrem.fromScene(envScene, 0.04).texture; scene.environment = env;
  scene.environmentIntensity = key === 'night' ? 0.15 : 1;
  sun.intensity = t.sun; sun.color.setHSL(0.09, t.el < 10 ? 0.7 : 0.15, t.el < 10 ? 0.62 : 0.97);
  if (key === 'night') { sun.intensity = 0.25; sun.color.set(0x8fa8ff); sunDir.set(0.3, 0.8, 0.2).normalize(); }
  hemi.intensity = t.hemi; scene.fog.color.set(t.fog); scene.fog.density = t.fogD * (MAP === 'nyc' ? 1 : 0.55);
  fogUniforms.fogCol.value.set(t.fog); fogUniforms.fogD.value = t.fogD * (MAP === 'nyc' ? 1 : 0.55);
  renderer.toneMappingExposure = t.exp; cityUniforms.uNight.value = t.night;
  stars.material.opacity = key === 'night' ? 0.9 : 0;
  water.material.color.set({ night: 0x050a10, sunset: 0x1c2c38, morning: 0x15303e }[key] || 0x0e2531);
  water.material.envMapIntensity = { noon: 0.35, morning: 0.7, sunset: 1.1, night: 0.4 }[key];
  if (world) world.lightsMat.opacity = key === 'night' ? 1 : key === 'sunset' ? 0.7 : 0.25;
  if (clouds) clouds.relight(sunDir, key === 'sunset' ? [1.0, 0.74, 0.58] : key === 'night' ? [0.1, 0.11, 0.15] : key === 'morning' ? [1, 0.92, 0.84] : [1, 1, 1]);
}

// ---------------- Menü ve hangar ----------------
let selType = TYPES[localStorage.getItem('gnyc-type')] ? localStorage.getItem('gnyc-type') : 'c182';
let selCat = TYPES[selType].cat;
const custom = (() => { try { return JSON.parse(localStorage.getItem('gnyc-custom') || '{}'); } catch (e) { return {}; } })();
const saveCustom = () => { try { localStorage.setItem('gnyc-custom', JSON.stringify(custom)); } catch (e) {} };
const cfg = (k) => custom[k] || (custom[k] = { lv: null, load: 'karma', smoke: '#ffffff' });
const liveryOf = (k) => cfg(k).lv || TYPES[k].lv;
function loadoutOf(T, mode) {
  const p = T.pyl || 0;
  if (!p) return { m: T.missiles || 0, b: T.bay || 0, nM: 0, nB: 0 };
  const m = mode === 'hava' ? p : mode === 'kara' ? Math.min(2, p) : Math.ceil(p / 2);
  return { m, b: p - m, nM: m, nB: p - m };
}
function setStores(o, nM, msl, nB, bombs) {
  if (!o) return;
  o.traverse((c) => { const r = /^pyl_([mb])_(\d+)$/.exec(c.name); if (!r) return; const i = +r[2];
    c.visible = r[1] === 'm' ? i < nM && i < msl : i >= nM && i < nM + nB && i - nM < bombs; });
}
function engTxt(T) {
  if (T.kind === 'heli') return 'turboşaft';
  if (T.kind === 'prop') return `${Math.round(T.power / 0.8 / 745.7).toLocaleString('tr-TR')} hp`;
  return `${Math.round((T.ab || T.thrust) / 1000)} kN${T.ab ? ' (art yakıcı)' : ''}`;
}
let searchTxt = '';
function fillMenu() {
  const all = Object.values(TYPES);
  $('tabs').innerHTML = CATS.map(([c, n]) => `<button class="tab${c === selCat ? ' on' : ''}" data-cat="${c}">${n} <span>${all.filter((t) => t.cat === c).length}</span></button>`).join('');
  $('tabs').querySelectorAll('.tab').forEach((b) => { b.onclick = () => { selCat = b.dataset.cat; searchTxt = ''; $('search').value = ''; fillMenu(); }; });
  const box = $('planes'); box.innerHTML = '';
  const q = searchTxt.toLocaleLowerCase('tr');
  for (const T of all) {
    if (q ? !(T.name + ' ' + T.tag).toLocaleLowerCase('tr').includes(q) : T.cat !== selCat) continue;
    const d = document.createElement('div'); d.className = 'plane' + (T.id === selType ? ' sel' : '');
    const vs = T.S ? Math.round(vStall(T) * KT) : 0;
    const badge = T.cat === 'savas' && !T.url ? '' : '<span class="badge">3D model</span>';
    d.innerHTML = `<b>${T.name}</b>${badge}<small>${T.tag}</small><div class="st">${(T.mass / 1000).toLocaleString('tr-TR')} t · ${engTxt(T)}${vs ? ` · stall ${vs} kt` : ''}</div>`;
    d.onclick = () => { selType = T.id; localStorage.setItem('gnyc-type', T.id); selCat = T.cat; fillMenu(); };
    box.appendChild(d);
  }
  const sp = $('spawn'), cur = sp.value || localStorage.getItem('gnyc-spawn') || 'JFK31L';
  sp.innerHTML = allSpawns().map((s) => `<option value="${s.id}">${s.label}</option>`).join(''); sp.value = cur; if (!sp.value) sp.selectedIndex = 0;
  $('pname').value = $('pname').value || localStorage.getItem('gnyc-name') || 'Pilot' + Math.floor(Math.random() * 900 + 100);
  $('tod').value = localStorage.getItem('gnyc-tod') || $('tod').value;
  fillCustom();
}
$('search').addEventListener('input', () => { searchTxt = $('search').value.trim(); fillMenu(); $('search').focus(); });
function fillCustom() {
  const T = TYPES[selType], c = cfg(selType), lv = liveryOf(selType);
  $('cname').textContent = T.name;
  const pi = PRESETS.findIndex((p) => p[1] && c.lv && p[1].join() === c.lv.join());
  $('preset').innerHTML = PRESETS.map(([n], i) => `<option value="${i}">${n}</option>`).join('') + (c.lv && pi < 0 ? '<option value="-1">Özel</option>' : '');
  $('preset').value = c.lv ? String(pi) : '0';
  $('pattern').innerHTML = PATTERNS.filter((p) => !(p[0] === 'orig' && !T.url)).map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
  $('pattern').value = lv[0] === 'orig' && !T.url ? 'iki' : lv[0];
  const cols = lv[0] === 'orig' ? ['#d0d4d8', '#8d969e', '#4a5056'] : [lv[1], lv[2] || lv[1], lv[3] || lv[2] || lv[1]];
  ['c1', 'c2', 'c3'].forEach((id, i) => { $(id).value = cols[i]; });
  $('loadbox').style.visibility = T.pyl ? 'visible' : 'hidden'; $('load').value = c.load;
  $('smoke').innerHTML = SMOKE.map(([v, n]) => `<option value="${v}">${n}</option>`).join(''); $('smoke').value = c.smoke;
  const L = loadoutOf(T, c.load), wpn = [];
  if (T.guns) wpn.push(`top (${T.ammo || 511} mermi)`); if (L.m) wpn.push(`${L.m} füze`); if (L.b) wpn.push(`${L.b} bomba`);
  $('cinfo').innerHTML = `<b>${T.len} m</b> boy · <b>${T.span} m</b> ${T.kind === 'heli' ? 'rotor' : 'kanat'} · <b>${(T.mass / 1000).toLocaleString('tr-TR')} t</b> · ${engTxt(T)}<br>`
    + (T.maxG ? `G sınırı <b>${T.maxG}</b> · ` : '') + `azami hız ~<b>${Math.round(T.vne * KT)} kt</b>${wpn.length ? '<br>Silahlar: <b>' + wpn.join(', ') + '</b>' : ''}<br><span style="opacity:.7">Model: ${T.credit}</span>`;
  updatePreview();
}
$('preset').onchange = () => { const p = PRESETS[+$('preset').value]; if (!p) return; cfg(selType).lv = p[1] ? [...p[1]] : null; saveCustom(); fillCustom(); };
$('pattern').onchange = () => { const lv = [...liveryOf(selType)]; lv[0] = $('pattern').value; lv[1] = $('c1').value; lv[2] = $('c2').value; lv[3] = $('c3').value; cfg(selType).lv = lv; saveCustom(); fillCustom(); };
['c1', 'c2', 'c3'].forEach((id) => { $(id).oninput = () => { const lv = [...liveryOf(selType)]; if (lv[0] === 'orig') lv[0] = 'duz'; lv[1] = $('c1').value; lv[2] = $('c2').value; lv[3] = $('c3').value; cfg(selType).lv = lv; saveCustom(); $('pattern').value = lv[0]; updatePreview(); }; });
$('load').onchange = () => { cfg(selType).load = $('load').value; saveCustom(); fillCustom(); };
$('smoke').onchange = () => { cfg(selType).smoke = $('smoke').value; saveCustom(); };

// 3D hangar önizlemesi
const prevR = new THREE.WebGLRenderer({ canvas: $('prev'), antialias: true, alpha: true });
prevR.toneMapping = THREE.ACESFilmicToneMapping; prevR.toneMappingExposure = 0.9; prevR.setPixelRatio(Math.min(devicePixelRatio, 2));
const prevScene = new THREE.Scene();
prevScene.environment = new THREE.PMREMGenerator(prevR).fromScene(new RoomEnvironment(), 0.04).texture;
const prevLight = new THREE.DirectionalLight(0xffffff, 2.2); prevLight.position.set(3, 5, 2); prevScene.add(prevLight);
const prevCam = new THREE.PerspectiveCamera(32, 2, 0.1, 3000);
let prevObj = null, prevKey = null, prevSeq = 0;
function updatePreview() {
  const k = selType, T = TYPES[k], L = loadoutOf(T, cfg(k).load);
  if (prevKey !== k) {
    prevKey = k; const seq = ++prevSeq; if (prevObj) prevScene.remove(prevObj); prevObj = null; $('prevmsg').textContent = 'Model yükleniyor…';
    loadModel(k).then((o) => {
      if (seq !== prevSeq) return; prevObj = o; prevScene.add(o); $('prevmsg').textContent = '';
      const d = Math.max(T.len, T.mspan || T.span) * 1.35; prevCam.position.set(d * 0.75, d * 0.32, -d * 0.6); prevCam.lookAt(0, 0, 0);
      applyLivery(o, liveryOf(k), T); setStores(o, L.nM, L.m, L.nB, L.b); animateModel(o, k, 0.5, true, 0);
    });
  } else if (prevObj) { applyLivery(prevObj, liveryOf(k), T); setStores(prevObj, L.nM, L.m, L.nB, L.b); }
}
function renderPreview(dt) {
  if (!prevObj || $('menu').classList.contains('hidden')) return;
  const c = $('prev'), w = c.clientWidth, h = c.clientHeight;
  if (w && (c.width !== Math.floor(w * prevR.getPixelRatio()) || c.height !== Math.floor(h * prevR.getPixelRatio()))) { prevR.setSize(w, h, false); prevCam.aspect = w / h; prevCam.updateProjectionMatrix(); }
  prevObj.rotation.y += dt * 0.35; animateModel(prevObj, prevKey, 0.6, true, dt); prevObj.updateMatrixWorld(); updateLivery(prevObj);
  prevR.render(prevScene, prevCam);
}
$('tod').onchange = () => { localStorage.setItem('gnyc-tod', $('tod').value); setTime($('tod').value); };
$('spawn').onchange = () => localStorage.setItem('gnyc-spawn', $('spawn').value);
$('clouds').onchange = () => { if (clouds) { scene.remove(clouds.mesh); } clouds = +$('clouds').value ? makeClouds(scene, HALF, +$('clouds').value) : null; if (clouds) setTime($('tod').value); };
$('gfx').onchange = applyGfx;
function applyGfx() {
  const g = $('gfx').value;
  localStorage.setItem('gnyc-gfx', g);
  renderer.setPixelRatio(g === 'ultra' ? Math.min(devicePixelRatio, 2) : g === 'high' ? Math.min(devicePixelRatio, 1.5) : g === 'mid' ? Math.min(devicePixelRatio, 1.15) : 0.8);
  sun.castShadow = g !== 'low'; const sm = g === 'ultra' ? 4096 : g === 'high' ? 3072 : 2048; sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  const sc = sun.shadow.camera, ext = g === 'ultra' ? 1100 : 700; sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer = null; setupComposer(g === 'ultra' || g === 'high');
}
if (localStorage.getItem('gnyc-gfx')) $('gfx').value = localStorage.getItem('gnyc-gfx'); else if (isTouch) $('gfx').value = 'low';
$('ctrl').value = localStorage.getItem('gnyc-ctrl') || 'mouse';
$('ctrl').onchange = () => localStorage.setItem('gnyc-ctrl', $('ctrl').value);
try { $('touchui').value = localStorage.getItem('gnyc-touchui') || 'auto'; } catch (e) {}
$('touchui').onchange = () => { try { localStorage.setItem('gnyc-touchui', $('touchui').value); } catch (e) {} location.reload(); };
applyGfx();

// ---------------- Oyuncu ----------------
const me = { fm: null, mesh: null, key: null, name: '', spawn: null, alive: false, ammo: 511, msl: 0, bombs: 0, nM: 0, nB: 0, smokeOn: false, flares: 30, lastFlare: -99, killer: null, wreckT: 0, kills: 0, deaths: 0 };
let playing = false, camMode = 0;

async function startGame(spawnOverride) {
  audio.start(); goFullscreenLandscape();
  const name = ($('pname').value || 'Pilot').trim().slice(0, 16); me.name = name; localStorage.setItem('gnyc-name', name);
  setTime($('tod').value);
  $('menu').classList.add('hidden'); $('loading').classList.remove('hidden'); setLoad('UÇAK MODELİ İNDİRİLİYOR…', 0.5);
  if (me.mesh) scene.remove(me.mesh);
  me.key = selType; me.mesh = await loadModel(selType); scene.add(me.mesh); applyLivery(me.mesh, liveryOf(selType), TYPES[selType]); me.smokeOn = false;
  $('loading').classList.add('hidden');
  me.spawn = spawnOverride || allSpawns().find((s) => s.id === $('spawn').value) || world.spawns[0];
  if (world.earth) { $('loading').classList.remove('hidden'); setLoad('UYDU GÖRÜNTÜSÜ VE ARAZİ YÜKLENİYOR…', 0.1); await world.prepare(me.spawn.x, me.spawn.z, me.spawn.alt || 300); $('loading').classList.add('hidden'); }
  respawn();
  playing = true; showHUD(true); sendBase();
}
function respawn() {
  const T = TYPES[me.key], s = me.spawn;
  me.fm = new Flight(me.key);
  const gy = world.groundAt(s.x, s.z).y;
  if (s.ground) me.fm.reset(s.x, gy + T.gearH + 0.05, s.z, s.heading, 0, true);
  else { const v = s.speed ?? (T.kind === 'heli' ? 20 : Math.min(T.vne * 0.7, Math.max(vStall(T) * 1.7, T.kind === 'jet' ? (T.mil ? 220 : 135) : 0))); me.fm.reset(s.x, s.alt, s.z, s.heading, v, false); me.fm.gear = !!T.fixedGear || !!s.gear; if (s.flaps !== undefined) me.fm.flaps = s.flaps; if (s.throttle !== undefined) me.fm.throttle = s.throttle; }
  const LO = loadoutOf(T, (missionDef && missionDef.load) || cfg(me.key).load);
  me.alive = true; me.ammo = T.ammo || 511; me.msl = LO.m; me.bombs = LO.b; me.nM = LO.nM; me.nB = LO.nB; me.flares = T.mil || T.missiles ? 30 : 0; me.killer = null; updateStores();
  me.mesh.visible = true; $('crash').classList.add('hidden');
  camSmooth.copy(me.fm.pos).add(new THREE.Vector3(0, 10, 40).applyQuaternion(me.fm.q));
  aim.dir.copy(me.fm.fwd); if (s.ground) aim.dir.y = 0.02; aim.dir.normalize();
  flyby.set(1e9, 0, 0);
}

// ---------------- Girdi ----------------
const keys = new Set(); const inp = { pitch: 0, roll: 0, yaw: 0 };
let chatOpen = false;
addEventListener('keydown', (e) => {
  if (chatOpen) { if (e.key === 'Enter') sendChat(); if (e.key === 'Escape') closeChat(); return; }
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Tab') { e.preventDefault(); $('scores').classList.remove('hidden'); drawScores(); }
  if (!playing) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (isTouch && $('ctrl').value === 'mouse' && ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    $('ctrl').value = 'keys'; localStorage.setItem('gnyc-ctrl', 'keys'); flash('⌨️ Klavye algılandı: W/S burun · A/D yatış · Q/E dümen · R gaz aç/kapa');
  }
  const fm = me.fm; if (!fm) return;
  if (e.repeat) return;
  switch (e.code) {
    case 'KeyG': if (!fm.T.fixedGear && fm.T.kind !== 'heli') { if (fm.onGround && fm.gear) { flash('Yerdeyken iniş takımı kaldırılamaz'); break; } fm.gear = !fm.gear; flash(fm.gear ? 'İniş takımı AÇIK' : 'İniş takımı KAPALI'); audio.beep(600, 0.15); } break;
    case 'KeyF': if (fm.T.flapCL) { fm.flaps = fm.flaps >= 1 ? 0 : fm.flaps + 0.5; flash('Flap ' + ['KAPALI', 'YARIM', 'TAM'][fm.flaps * 2]); audio.beep(500, 0.1); } break;
    case 'KeyC': camMode = (camMode + 1) % 4; flash(['Takip kamerası', 'Kokpit', 'Serbest kamera (fareyle sürükle)', 'Yerden izleme'][camMode]); flyby.set(1e9, 0, 0); break;
    case 'KeyV': fireMissile(); break;
    case 'KeyN': dropBomb(); break;
    case 'KeyL': dropFlares(); break;
    case 'KeyR': { const heli = fm.T.kind === 'heli', on = fm.throttle > 0.05; if (on) { me.lastThr = fm.throttle; fm.throttle = 0; } else fm.throttle = heli ? Math.max(0.5, me.lastThr || 0.55) : Math.max(0.9, me.lastThr || 1);
      flash(on ? 'Gaz: RÖLANTİ' : `Gaz: ${Math.round(fm.throttle * 100)}%${fm.T.ab && fm.throttle > 0.96 ? ' · ART YAKICI' : ''}`); audio.beep(on ? 400 : 900, 0.1); break; }
    case 'KeyK': me.smokeOn = !me.smokeOn; flash(me.smokeOn ? 'Gösteri dumanı AÇIK' : 'Gösteri dumanı KAPALI'); break;
    case 'KeyT': openChat(); e.preventDefault(); break;
    case 'KeyH': $('help').classList.toggle('hidden'); break;
    case 'Enter': if (!me.alive) doRespawn(); break;
    case 'Escape': toMenu(); break;
  }
  if (/^Digit\d$/.test(e.code)) { const n = +e.code.slice(5); fm.throttle = n === 0 ? 1 : n / 10; }
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'Tab') $('scores').classList.add('hidden'); });
addEventListener('blur', () => keys.clear());
let drag = null, orbit = { yaw: 0, pitch: 0.15, dist: 1 }, look = { yaw: 0, pitch: 0 };
// Fare ile nişan: fare bir hedef yön belirler, otomatik pilot uçağı o yöne çevirir
const aim = { dir: new THREE.Vector3(0, 0, -1), mouse: { l: false, r: false } };
const mouseMode = () => $('ctrl').value === 'mouse' && me.fm && me.fm.T.kind !== 'heli' && !renderer.xr.isPresenting;
const locked = () => document.pointerLockElement === canvas;
function aimRotate(dx, dy) {
  const s = 0.0022 * (camera.fov / 65);
  const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -dx * s);
  aim.dir.applyQuaternion(yaw);
  const right = new THREE.Vector3().crossVectors(aim.dir, new THREE.Vector3(0, 1, 0)).normalize();
  const nd = aim.dir.clone().applyAxisAngle(right, -dy * s);
  if (Math.abs(nd.y) < 0.985) aim.dir.copy(nd);
  aim.dir.normalize();
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
aim.free = !('requestPointerLock' in Element.prototype); // kilit yoksa (bazı tabletler) serbest imleç
document.addEventListener('pointerlockerror', () => { aim.free = true; flash('Fare kilidi yok: imleci hareket ettirerek nişan al'); });
function onMouseDown(e) {
  if (!playing || !mouseMode()) return;
  if (!locked() && !aim.free) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { aim.free = true; }); } catch (_) { aim.free = true; } if (aim.free) return onMouseDown(e); return; }
  if (e.button === 0) aim.mouse.l = true; else if (e.button === 2) { aim.mouse.r = true; if (me.msl > 0) fireMissile(); else dropBomb(); } else if (e.button === 1) dropBomb();
}
canvas.addEventListener('mousedown', onMouseDown);
addEventListener('mouseup', (e) => { if (e.button === 0) aim.mouse.l = false; if (e.button === 2) aim.mouse.r = false; });
document.addEventListener('mousemove', (e) => { if ((locked() || (aim.free && e.pointerType !== 'touch' && !e.sourceCapabilities?.firesTouchEvents)) && playing && mouseMode()) aimRotate(e.movementX, e.movementY); });
canvas.addEventListener('pointerdown', (e) => { if (mouseMode() && playing) return; drag = { x: e.clientX, y: e.clientY }; audio.start(); });
addEventListener('pointerup', () => { drag = null; if (camMode === 1 && !mouseMode()) { look.yaw = 0; look.pitch = 0; } });
addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
  if (camMode === 1) { look.yaw -= dx * 0.004; look.pitch = THREE.MathUtils.clamp(look.pitch - dy * 0.004, -1.2, 1.2); }
  else { orbit.yaw -= dx * 0.005; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.004, -1.2, 1.4); if (camMode === 0) camMode = 2; }
});
addEventListener('wheel', (e) => { orbit.dist = THREE.MathUtils.clamp(orbit.dist * (e.deltaY > 0 ? 1.1 : 0.9), 0.4, 6); });

function readInput(dt) {
  const k = (c) => keys.has(c) ? 1 : 0;
  const mm = mouseMode();
  let tp = (mm ? 0 : k('KeyS') - k('KeyW')) + k('ArrowDown') - k('ArrowUp');
  let tr = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft');
  let ty = k('KeyE') - k('KeyQ');
  let thr = k('ShiftLeft') + k('ShiftRight') - k('KeyZ') - k('KeyX') + (mm ? k('KeyW') - k('KeyS') : 0);
  let fire = k('Space') || (mm && aim.mouse.l), brake = k('KeyB');
  if (tc.active) { ty += tc.lx; thr -= tc.ly * 1.6; if (!mm) { tr += tc.rx; tp += tc.ry; } if (tc.fire) fire = true; if (tc.brake) brake = 1; }
  const manual = { p: tp !== 0, r: tr !== 0, y: ty !== 0 };
  // kumanda
  for (const gp of navigator.getGamepads ? navigator.getGamepads() : []) {
    if (!gp || !gp.connected) continue;
    const dz = (v) => Math.abs(v) < 0.12 ? 0 : v;
    tr += dz(gp.axes[0]); tp += dz(gp.axes[1]); ty += dz(gp.axes[2] || 0);
    thr += (gp.buttons[7]?.value || 0) - (gp.buttons[6]?.value || 0) - dz(gp.axes[3] || 0) * 0.6;
    if (gp.buttons[0]?.pressed) fire = 1; if (gp.buttons[1]?.pressed) brake = 1;
    padEdge(gp, 3, () => keyAction('KeyG')); padEdge(gp, 2, () => keyAction('KeyF')); padEdge(gp, 4, () => fireMissile()); padEdge(gp, 5, () => dropFlares()); padEdge(gp, 9, () => (me.alive ? keyAction('KeyC') : doRespawn())); padEdge(gp, 8, () => dropBomb());
  }
  // VR kontrolcüleri
  const ses = renderer.xr.getSession && renderer.xr.getSession();
  if (ses) for (const src of ses.inputSources) {
    const gp = src.gamepad; if (!gp) continue;
    const ax = gp.axes.length >= 4 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0], gp.axes[1]];
    const dz = (v) => Math.abs(v) < 0.12 ? 0 : v;
    if (src.handedness === 'right') { tr += dz(ax[0]); tp += dz(ax[1]); if (gp.buttons[0]?.pressed) fire = 1; if (gp.buttons[1]?.pressed) brake = 1; padEdge(gp, 4, () => (me.alive ? keyAction('KeyG') : doRespawn()), 'r'); padEdge(gp, 5, () => keyAction('KeyF'), 'r'); }
    else { ty += dz(ax[0]); thr -= dz(ax[1]) * 1.2; padEdge(gp, 0, () => fireMissile(), 'l'); padEdge(gp, 1, () => dropBomb(), 'l'); padEdge(gp, 4, () => dropFlares(), 'l'); padEdge(gp, 5, () => keyAction('KeyC'), 'l'); }
  }
  if (mm && me.alive && me.fm) { // eğitmen otomatik pilotu: uçağı fare hedefine çevir
    const fm = me.fm, lt = aim.dir.clone().applyQuaternion(fm.q.clone().invert());
    const ang = Math.acos(THREE.MathUtils.clamp(-lt.z, -1, 1));
    const infl = THREE.MathUtils.clamp(ang / (10 * Math.PI / 180), 0, 1);
    const lv = fm.speed > 25 ? fm.vel.clone().normalize().applyQuaternion(fm.q.clone().invert()) : new THREE.Vector3(0, 0, -1);
    let ap = THREE.MathUtils.clamp((lt.y - lv.y) * 5 + lt.y * 1.2 - fm.w.x * 0.3, -1, 1);
    if (-lt.z < 0) ap = lt.y >= -0.3 ? 1 : ap; // hedef arkada: sert çek
    if (ang > 25 * Math.PI / 180) ap = Math.max(ap, 0); // sert dönüşte burun itilmez, önce yatar sonra çeker
    const agl = fm.agl ?? 999; if (!fm.onGround && agl < 60) { ap = Math.max(ap, -0.35); if (agl < 22 && fm.vel.y < -2) ap = Math.max(ap, 0.7); }
    const ay = THREE.MathUtils.clamp(lt.x * 2.2, -1, 1);
    const aggressive = THREE.MathUtils.clamp(lt.x * 3.6, -1, 1), level = THREE.MathUtils.clamp(fm.right.y * 2.5, -1, 1);
    let ar = THREE.MathUtils.clamp(level + (aggressive - level) * infl + fm.w.z * 0.18, -1, 1);
    if (fm.onGround) { ar = 0; ap = fm.ias > (fm.T.vr || 50) * 0.95 && aim.dir.y > -0.05 ? THREE.MathUtils.clamp((0.14 - fm.pitch) * 6, 0, 0.75) : 0; }
    if (!manual.p) tp = ap; if (!manual.r) tr = ar; if (!manual.y) ty = ay;
  }
  const sm = (cur, tgt, rate) => cur + THREE.MathUtils.clamp(tgt - cur, -rate * dt, rate * dt);
  inp.pitch = sm(inp.pitch, THREE.MathUtils.clamp(tp, -1, 1), 3.5); inp.roll = sm(inp.roll, THREE.MathUtils.clamp(tr, -1, 1), 4.5); inp.yaw = sm(inp.yaw, THREE.MathUtils.clamp(ty, -1, 1), 3);
  const fm = me.fm;
  if (fm && me.alive) { fm.throttle = THREE.MathUtils.clamp(fm.throttle + thr * 0.45 * dt, 0, 1); fm.brake = !!brake && fm.onGround; fm.spoiler = !!brake; }
  return { fire: !!fire };
}
const padPrev = new Map();
function padEdge(gp, i, fn, tag = '') { const k = gp.index + tag + ':' + i, p = !!gp.buttons[i]?.pressed; if (p && !padPrev.get(k)) fn(); padPrev.set(k, p); }
function keyAction(code) { dispatchEvent(new KeyboardEvent('keydown', { code })); setTimeout(() => keys.delete(code), 0); }

// ---------------- Kamera ----------------
const camSmooth = new THREE.Vector3(), flyby = new THREE.Vector3(1e9, 0, 0), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion();
function cockpitOffset(T) {
  if (T.cockpit) return new THREE.Vector3(...T.cockpit);
  const h = T.mheight || 3; return new THREE.Vector3(0, h * (T.kind === 'heli' ? 0.12 : 0.2), -T.len * (T.kind === 'heli' ? 0.28 : 0.42));
}
function updateCamera(dt) {
  const fm = me.fm; if (!fm) return;
  const T = fm.T, size = Math.max(T.len, T.mspan || T.span), xr = renderer.xr.isPresenting;
  const target = fm.pos;
  if (xr || camMode === 1) {
    dolly.position.copy(cockpitOffset(T)).applyQuaternion(fm.q).add(target);
    dolly.quaternion.copy(fm.q);
    if (!xr && mouseMode()) { const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), aim.dir.clone().negate(), new THREE.Vector3(0, 1, 0)); const wq = new THREE.Quaternion().setFromRotationMatrix(m); camera.position.set(0, 0, 0); camera.quaternion.copy(fm.q.clone().invert().multiply(wq)); }
    else if (!xr) { camera.position.set(0, 0, 0); camera.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ')); }
    camera.near = 0.1; camera.updateProjectionMatrix();
    return;
  }
  dolly.position.set(0, 0, 0); dolly.quaternion.identity(); camera.near = 0.3;
  if (camMode === 0 && mouseMode()) {
    const d = (size * 1.1 + 9) * orbit.dist;
    _v.copy(target).addScaledVector(aim.dir, -d); _v.y += size * 0.22 + 2.5;
    camSmooth.lerp(_v, 1 - Math.exp(-14 * dt));
    camera.position.copy(camSmooth); camera.up.set(0, 1, 0);
    camera.lookAt(_v2.copy(target).addScaledVector(aim.dir, 600));
  } else if (camMode === 0) {
    const d = (size * 1.05 + 8) * orbit.dist;
    _v.set(0, size * 0.2 + 2, d).applyQuaternion(fm.q).add(target);
    camSmooth.lerp(_v, 1 - Math.exp(-7 * dt));
    camera.position.copy(camSmooth);
    _v2.copy(fm.fwd).multiplyScalar(size * 0.4).add(target);
    camera.up.lerp(fm.up, 1 - Math.exp(-3 * dt)).normalize();
    camera.lookAt(_v2);
  } else if (camMode === 2) {
    const d = (size * 1.4 + 10) * orbit.dist;
    _v.set(Math.sin(orbit.yaw) * Math.cos(orbit.pitch), Math.sin(orbit.pitch), Math.cos(orbit.yaw) * Math.cos(orbit.pitch)).multiplyScalar(d);
    const hdg = Math.atan2(fm.fwd.x, fm.fwd.z); _v.applyAxisAngle(new THREE.Vector3(0, 1, 0), hdg);
    camera.position.copy(target).add(_v); camera.up.set(0, 1, 0); camera.lookAt(target);
  } else {
    if (flyby.distanceTo(target) > size * 30 + 600) {
      flyby.copy(fm.vel).setY(0); if (flyby.lengthSq() < 1) flyby.copy(fm.fwd);
      flyby.normalize().multiplyScalar(size * 12 + 300).add(target); flyby.x += (Math.random() - 0.5) * size * 4 + 40; flyby.z += (Math.random() - 0.5) * size * 4;
      flyby.y = Math.max(world.groundAt(flyby.x, flyby.z, 1e9).y + 2, target.y - 20 - Math.random() * 40);
    }
    camera.position.copy(flyby); camera.up.set(0, 1, 0); camera.lookAt(target);
  }
  // kamera yere girmesin
  const gy = world.groundAt(camera.position.x, camera.position.z, camera.position.y).y;
  if (camera.position.y < gy + 1.5) camera.position.y = gy + 1.5;
  const tf = THREE.MathUtils.clamp(55 + (fm.speed - 100) * 0.03, 55, 75); camera.fov += (tf - camera.fov) * dt; camera.updateProjectionMatrix();
}

// ---------------- Silahlar ----------------
const bullets = [], missiles = [];
const tracerMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const tracers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.25, 9), tracerMat, 600); tracers.frustumCulled = false; tracers.count = 0; scene.add(tracers);
const mslGeo = new THREE.CylinderGeometry(0.07, 0.07, 2.9, 8).rotateX(Math.PI / 2), mslMat = new THREE.MeshStandardMaterial({ color: 0xe0e0da });
let fireAcc = 0, firing = false;
function gunFire(dt, want) {
  firing = false; if (!want || !me.alive || !me.fm.T.guns || me.ammo <= 0) return;
  firing = true; fireAcc += dt * (me.fm.T.rof || 100);
  while (fireAcc >= 1 && me.ammo > 0) {
    fireAcc--; me.ammo--;
    const fm = me.fm, spread = 0.0025;
    const dir = fm.fwd.clone().add(new THREE.Vector3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread)).normalize();
    const p = fm.pos.clone().addScaledVector(fm.fwd, 6).addScaledVector(fm.right, -0.9).addScaledVector(fm.up, 0.5);
    const v = dir.multiplyScalar(1050).add(fm.vel);
    bullets.push({ p, v, life: 2.5, mine: true });
    if (me.ammo % 5 === 0) send({ t: 'shot', k: 'g', p: arr(p), v: arr(v) });
  }
}
function lockTarget() {
  if (!me.fm || me.msl <= 0) return null;
  let best = null, bd = 1e9;
  for (const r of [...[...remotes.values()].filter((x) => x.mesh), ...mission.targets()]) {
    if (!r.alive) continue;
    const d = _v.copy(r.disp).sub(me.fm.pos), dist = d.length(); if (dist > 6000 || dist < 150) continue;
    const ang = Math.acos(THREE.MathUtils.clamp(d.dot(me.fm.fwd) / dist, -1, 1)); if (ang > 18 * D2R) continue;
    if (ang * dist < bd) { bd = ang * dist; best = r; }
  }
  return best;
}
let lockId = null, lockT = 0;
function fireMissile() {
  if (!me.alive || !me.fm || me.msl <= 0) return;
  const fm = me.fm; me.msl--;
  const tgt = lockT > 1.0 ? lockId : null;
  const p = fm.pos.clone().addScaledVector(fm.right, (me.msl % 2 ? 1 : -1) * Math.max(2, fm.T.span * 0.3)).addScaledVector(fm.up, -0.8);
  spawnMissile(p, fm.vel.clone().addScaledVector(fm.fwd, 20), tgt, true);
  send({ t: 'shot', k: 'm', p: arr(p), v: arr(fm.vel), tg: tgt });
  updateStores();
  flash(tgt ? 'FOX-2! Füze kilitli hedefe gidiyor' : 'Füze kilitsiz atıldı');
}
function updateStores() { setStores(me.mesh, me.nM, me.msl, me.nB, me.bombs); }

// ---------------- Bombalar ve büyük patlamalar ----------------
const bombs = [], waves = [], fires = [];
const bombGeo = new THREE.CapsuleGeometry(0.2, 2.6, 6, 12).rotateX(Math.PI / 2), bombMat = new THREE.MeshStandardMaterial({ color: 0x5a6148, roughness: 0.6 });
const boomLight = new THREE.PointLight(0xffc070, 0, 6000, 1.6); scene.add(boomLight);
let bombSeq = 0, shake = 0;
const BOMB_K = 1.1e-5; // Mk-84: 0.5·ρ·Cd·A / m
function dropBomb() {
  if (!me.alive || !me.fm || me.bombs <= 0) return;
  if (me.fm.onGround) { flash('Yerdeyken bomba bırakılamaz'); return; }
  me.bombs--; const fm = me.fm;
  const p = fm.pos.clone().addScaledVector(fm.up, -1.6), v = fm.vel.clone().addScaledVector(fm.up, -3);
  const bid = NET.myId + ':' + bombSeq++;
  spawnBomb(p, v, bid, true); send({ t: 'shot', k: 'b', p: arr(p), v: arr(v), bid });
  updateStores(); flash(`Mk-84 bırakıldı (${me.bombs} kaldı)`); audio.beep(300, 0.1, 0.06);
}
function spawnBomb(p, v, bid, mine) { const m = new THREE.Mesh(bombGeo, bombMat); m.castShadow = true; m.position.copy(p); scene.add(m); bombs.push({ p, v, bid, mine, mesh: m }); }
function updateBombs(dt) {
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i];
    b.v.y -= 9.81 * dt; b.v.addScaledVector(b.v, -BOMB_K * b.v.length() * dt); b.p.addScaledVector(b.v, dt);
    b.mesh.position.copy(b.p); b.mesh.lookAt(_v.copy(b.p).add(b.v));
    const g = world.groundAt(b.p.x, b.p.z, b.p.y);
    if (b.p.y <= g.y || world.hit(b.p.x, b.p.y, b.p.z)) {
      const pos = b.p.clone(); pos.y = Math.max(pos.y, g.y);
      if (b.mine) { bigBoom(pos, 2, NET.myId); send({ t: 'boom', p: arr(pos), pw: 2, bid: b.bid }); }
      scene.remove(b.mesh); bombs[i] = bombs[bombs.length - 1]; bombs.pop();
    }
  }
}
function predictImpact() { // CCIP: bombanın düşeceği nokta
  const fm = me.fm, p = fm.pos.clone(), v = fm.vel.clone(), dt = 0.05;
  for (let i = 0; i < 1600; i++) {
    v.y -= 9.81 * dt; v.addScaledVector(v, -BOMB_K * v.length() * dt); p.addScaledVector(v, dt);
    if (p.y <= world.groundAt(p.x, p.z, p.y).y || (i % 4 === 0 && world.hit(p.x, p.y, p.z))) return { p, t: i * dt };
  }
  return null;
}
// power: 1 = 900 kg'lık bomba; büyük uçak düşmeleri daha da büyük
function bigBoom(pos, power, shooterId) {
  const { x, y, z } = pos, g = world.groundAt(x, z, y + 1), wet = g.water && y < 3;
  const d = camera.position.distanceTo(pos);
  if (wet) { // dev su sütunu
    for (let i = 0; i < 120 * power; i++) particles.puff(x + (Math.random() - 0.5) * 20 * power, 1, z + (Math.random() - 0.5) * 20 * power, { vx: (Math.random() - 0.5) * 30 * power, vy: 40 + Math.random() * 90 * power, vz: (Math.random() - 0.5) * 30 * power, s0: 6 * power, s1: 40 * power, life: 3 + Math.random() * 3, col: [0.92, 0.95, 1], a: 0.8, drag: 0.6, rise: -9 });
    for (let i = 0; i < 40 * power; i++) particles.puff(x, 2, z, { vx: (Math.random() - 0.5) * 120 * power, vz: (Math.random() - 0.5) * 120 * power, s0: 10, s1: 60 * power, life: 5, col: [0.95, 0.97, 1], a: 0.5, drag: 1.2, rise: 0 });
  } else {
    particles.explosion(x, y, z, 4 * power);
    for (let i = 0; i < 70 * power; i++) { // mantar bulutu sütunu
      const k = 0.16 + Math.random() * 0.12, up = 15 + Math.random() * 55 * power;
      particles.puff(x + (Math.random() - 0.5) * 25 * power, y + Math.random() * 10, z + (Math.random() - 0.5) * 25 * power, { vx: (Math.random() - 0.5) * 8, vy: up, vz: (Math.random() - 0.5) * 8, s0: 18 * power, s1: (70 + Math.random() * 80) * power, life: 14 + Math.random() * 14, col: [k * 1.1, k, k * 0.9], a: 0.75, drag: 0.35, rise: 1.5 });
    }
    for (let i = 0; i < 40 * power; i++) { // kıvılcım ve enkaz
      const dd = new THREE.Vector3().randomDirection(); dd.y = Math.abs(dd.y) + 0.3; dd.multiplyScalar(40 + Math.random() * 90);
      particles.puff(x, y + 2, z, { vx: dd.x, vy: dd.y, vz: dd.z, s0: 3, s1: 1, life: 2.5 + Math.random() * 2.5, col: [1, 0.75, 0.4], a: 1, fire: true, drag: 0.15, rise: -9.8 });
    }
    for (let i = 0; i < 50 * power; i++) { // yere yayılan toz halkası
      const a = Math.random() * 6.28, sp = 60 + Math.random() * 60;
      particles.puff(x, y + 3, z, { vx: Math.cos(a) * sp * power, vz: Math.sin(a) * sp * power, s0: 10, s1: 45 * power, life: 5 + Math.random() * 4, col: [0.5, 0.46, 0.4], a: 0.55, drag: 0.9, rise: 0.5 });
    }
    fires.push({ x, y: Math.max(y, g.y), z, t: 25 * power, s: power });
  }
  // şok dalgası ve ateş topu
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  ring.position.set(x, Math.max(y, g.y) + 2, z); scene.add(ring);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  ball.position.set(x, y + 2, z); scene.add(ball);
  waves.push({ ring, ball, t: 0, R: 450 * power, B: wet ? 0 : 85 * power });
  if (!wet) for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.2; // mantar başlığı
    particles.puff(x, y + 20, z, { vx: Math.cos(a) * Math.cos(e) * 14 * power, vy: 45 * power + Math.random() * 20, vz: Math.sin(a) * Math.cos(e) * 14 * power, s0: 30 * power, s1: 130 * power, life: 22 + Math.random() * 10, col: [0.3, 0.27, 0.24], a: 0.8, drag: 0.45, rise: 0.8 }); }
  boomLight.position.set(x, y + 30, z); boomLight.intensity = 4e7 * power;
  shake = Math.max(shake, power * 4 * Math.max(0, 1 - d / 4000));
  setTimeout(() => audio.boom(Math.min(1.6, power * 1800 / (d + 400))), d / 343 * 1000); // ses mesafeye göre gecikir
  // yıkım
  const R = (wet ? 30 : 70) * power, out = world.destroy(x, y, z, R);
  for (const b of out) {
    for (let k = 0; k < Math.min(14, 3 + b.h / 15); k++) particles.puff(b.x + (Math.random() - 0.5) * b.w, b.y0 + Math.random() * b.h, b.z + (Math.random() - 0.5) * b.w, { vx: (Math.random() - 0.5) * 10, vy: -4 - Math.random() * 6, vz: (Math.random() - 0.5) * 10, s0: b.w * 0.6 + 8, s1: b.w * 1.4 + 30, life: 8 + Math.random() * 8, col: [0.58, 0.55, 0.5], a: 0.7, drag: 0.5, rise: -1 });
    if (Math.random() < 0.5) fires.push({ x: b.x, y: b.y0, z: b.z, t: 20 + Math.random() * 30, s: Math.min(2, b.w / 30) });
  }
  mission.blast(pos, 70 * power); bases.onBlast(pos, 70 * power);
  if (out.name) feed(`💥 <b>${esc(out.name)}</b> yıkıldı!`);
  else if (out.length > 3) feed(`💥 ${out.length} bina yıkıldı`);
  // patlama hasarı (her oyuncu kendi uçağını hesaplar)
  if (me.alive && me.fm) {
    const dist = me.fm.pos.distanceTo(pos), lethal = 65 * power;
    if (dist < lethal * 2) { me.fm.hp -= 400 * power * (1 - dist / (lethal * 2)); hurt = 0.6; if (shooterId && shooterId !== NET.myId) me.killer = shooterId; if (me.fm.hp <= 0) die(dist < lethal ? 'Patlamanın içinde kaldın' : 'Şok dalgası uçağını parçaladı'); }
  }
}
function updateBooms(dt) {
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i]; w.t += dt;
    const r = w.R * (1 - Math.exp(-w.t * 3)); w.ring.scale.setScalar(Math.max(1, r)); w.ring.material.opacity = 0.7 * Math.max(0, 1 - w.t / 1.4);
    const b = w.B * Math.min(1, w.t * 4); w.ball.scale.setScalar(Math.max(1, b)); w.ball.material.opacity = 0.6 * Math.max(0, 1 - w.t / 0.9);
    if (w.t > 1.5) { scene.remove(w.ring, w.ball); w.ring.geometry.dispose(); w.ball.geometry.dispose(); waves[i] = waves[waves.length - 1]; waves.pop(); }
  }
  boomLight.intensity *= Math.exp(-dt * 5);
  for (let i = fires.length - 1; i >= 0; i--) {
    const f = fires[i]; f.t -= dt;
    if (f.t <= 0) { fires[i] = fires[fires.length - 1]; fires.pop(); continue; }
    if (camera.position.distanceTo(_v.set(f.x, f.y, f.z)) < 15000) wreckFire(_v, dt * f.s);
  }
  shake *= Math.exp(-dt * 3);
}

function spawnMissile(p, v, tgt, mine, bot) { const m = new THREE.Mesh(mslGeo, mslMat); m.position.copy(p); scene.add(m); missiles.push({ p, v, tgt, mine, bot, life: 14, mesh: m, t: 0 }); }
function spawnBullet(p, v, bot) { bullets.push({ p, v, life: 2.5, mine: false, bot }); }
function damageMe(dmg, by) { if (!me.alive || !me.fm) return; me.fm.hp -= dmg; hurt = 0.35; me.killer = null; if (me.fm.hp <= 0) die(`${by} seni vurdu`); }
function dropFlares() {
  if (!me.alive || me.flares <= 0) return; me.flares -= 2; me.lastFlare = performance.now();
  for (let i = 0; i < 6; i++) particles.puff(me.fm.pos.x, me.fm.pos.y, me.fm.pos.z, { vx: me.fm.vel.x * 0.6 + (Math.random() - 0.5) * 40, vy: -10 - Math.random() * 20, vz: me.fm.vel.z * 0.6 + (Math.random() - 0.5) * 40, s0: 3, s1: 2, life: 3, col: [1, 0.9, 0.6], a: 1, fire: true, drag: 0.4, rise: -9.8 });
  audio.beep(1400, 0.05, 0.05);
}
const segSphere = (a, b, c, r) => { const ab = _v.copy(b).sub(a), t = THREE.MathUtils.clamp(_v2.copy(c).sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-6), 0, 1); return a.clone().addScaledVector(ab, t).distanceTo(c) < r; };
function updateWeapons(dt) {
  let n = 0; const dm = new THREE.Object3D();
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i]; const prev = b.p.clone();
    b.v.y -= 9.81 * dt; b.p.addScaledVector(b.v, dt); b.life -= dt;
    let dead = b.life <= 0;
    if (!dead) {
      const g = world.groundAt(b.p.x, b.p.z, b.p.y);
      if (b.p.y < g.y || world.hit(b.p.x, b.p.y, b.p.z)) { dead = true; particles.puff(b.p.x, Math.max(b.p.y, g.y), b.p.z, { s0: 1, s1: 6, life: 1.2, col: g.water ? [0.9, 0.95, 1] : [0.55, 0.5, 0.45], a: 0.7, vy: g.water ? 12 : 3 }); }
    }
    if (!dead && b.mine) for (const r of remotes.values()) {
      if (!r.alive || !r.mesh) continue;
      if (segSphere(prev, b.p, r.disp, TYPES[r.key].len * 0.45)) { dead = true; send({ t: 'hit', to: r.id, dmg: b.dmg ?? (me.fm.T.gunDmg || 7) }); hitMarker = 0.25; particles.puff(b.p.x, b.p.y, b.p.z, { s0: 1, s1: 3, life: 0.3, fire: true, col: [1, 0.8, 0.4], a: 1 }); break; }
    }
    if (!dead && b.mine && mission.hitTest(prev, b.p, b.dmg ?? (me.fm.T.gunDmg || 7))) { dead = true; hitMarker = 0.25; particles.puff(b.p.x, b.p.y, b.p.z, { s0: 1, s1: 3, life: 0.3, fire: true, col: [1, 0.8, 0.4], a: 1 }); }
    if (!dead && b.bot && me.alive && me.fm && segSphere(prev, b.p, me.fm.pos, me.fm.T.len * 0.45)) { dead = true; damageMe(4, b.bot); }
    if (dead) { bullets[i] = bullets[bullets.length - 1]; bullets.pop(); continue; }
    if (n < 600) { dm.position.copy(b.p); dm.lookAt(prev); dm.updateMatrix(); tracers.setMatrixAt(n++, dm.matrix); }
  }
  tracers.count = n; tracers.instanceMatrix.needsUpdate = true;
  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i]; m.t += dt; m.life -= dt;
    const sp = m.v.length(), want = Math.min(900, sp + (m.t < 3 ? 260 : -20) * dt);
    let tgtPos = null, tgtVel = null;
    if (m.tgt) {
      if (m.tgt === NET.myId && me.alive && me.fm) { tgtPos = me.fm.pos; tgtVel = me.fm.vel; if (performance.now() - me.lastFlare < 1500 && !m.decoyChecked) { m.decoyChecked = true; if (Math.random() < 0.6) m.tgt = null; } }
      else if (String(m.tgt).startsWith('bot:')) { const b = mission.getBot(m.tgt); if (b) { tgtPos = b.fm.pos; tgtVel = b.fm.vel; } }
      else { const r = remotes.get(m.tgt); if (r && r.alive) { tgtPos = r.disp; tgtVel = r.vel; if (r.flare && performance.now() - r.flare < 1500 && !m.decoyChecked) { m.decoyChecked = true; if (Math.random() < 0.6) m.tgt = null; } } }
    }
    const dir = m.v.clone().normalize();
    if (tgtPos && m.t > 0.3) {
      const tgo = tgtPos.distanceTo(m.p) / Math.max(want, 100);
      const lead = tgtPos.clone().addScaledVector(tgtVel || new THREE.Vector3(), tgo).sub(m.p).normalize();
      const ang = dir.angleTo(lead), maxT = 0.55 * dt;
      if (ang > 1e-4) { const axis = new THREE.Vector3().crossVectors(dir, lead).normalize(); dir.applyAxisAngle(axis, Math.min(ang, maxT)); }
    }
    m.v.copy(dir).multiplyScalar(want); m.v.y -= m.t > 3 ? 9.81 * dt * 0.3 : 0;
    m.p.addScaledVector(m.v, dt); m.mesh.position.copy(m.p); m.mesh.lookAt(_v.copy(m.p).add(m.v));
    if (m.t < 3.2) particles.puff(m.p.x, m.p.y, m.p.z, { s0: 1.2, s1: 7, life: 2.5, col: [0.9, 0.9, 0.9], a: 0.55, drag: 1.5, rise: 0.5 });
    let boom = m.life <= 0 || m.p.y < world.groundAt(m.p.x, m.p.z, m.p.y).y || !!world.hit(m.p.x, m.p.y, m.p.z);
    if (tgtPos && tgtPos.distanceTo(m.p) < 14) { boom = true; if (m.mine) { if (String(m.tgt).startsWith('bot:')) mission.damage(m.tgt, 140); else send({ t: 'hit', to: m.tgt, dmg: 140 }); hitMarker = 0.5; } if (m.bot && m.tgt === NET.myId) damageMe(120, m.bot); }
    if (boom) { particles.explosion(m.p.x, m.p.y, m.p.z, 0.6); audio.boom(0.5); scene.remove(m.mesh); missiles[i] = missiles[missiles.length - 1]; missiles.pop(); }
  }
  // kilit
  const t = lockTarget();
  if (t && t.id === lockId) lockT += dt; else { lockId = t ? t.id : null; lockT = 0; }
  if (lockId && audioLockBeep(lockT)) audio.beep(lockT > 1 ? 1700 : 1000, 0.04, 0.035);
}
let lastBeep = 0;
function audioLockBeep(t) { const now = performance.now(), per = t > 1 ? 70 : 220; if (now - lastBeep > per) { lastBeep = now; return true; } return false; }
let hitMarker = 0;

// ---------------- Ölüm ----------------
function die(reason) {
  if (!me.alive) return; me.alive = false; me.deaths++;
  const p = me.fm.pos.clone(), pw = Math.min(2.6, 0.35 + me.fm.T.mass / 170000 + me.fm.speed / 900);
  bigBoom(p, pw, null); send({ t: 'boom', p: arr(p), pw });
  me.wreckT = 10; me.mesh.visible = false;
  if (mission.running) mission.onPlayerDeath(reason); else { $('crashwhy').textContent = reason; $('crash').classList.remove('hidden'); }
  const kn = me.killer ? (remotes.get(me.killer)?.name || '?') : '';
  send({ t: 'kill', killer: me.killer, kn, vn: me.name, why: reason });
  addKill(me.killer, NET.myId, kn, me.name, reason);
  sendState(true);
}

// ---------------- Uzak oyuncular ----------------
const remotes = new Map();
function nameSprite(text, color = '#ffd36b') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = '600 30px Rajdhani, sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(128 - x.measureText(text).width / 2 - 12, 10, x.measureText(text).width + 24, 44);
  x.fillStyle = color; x.fillText(text, 128, 42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false, fog: false })); s.scale.set(0.12, 0.03, 1); s.renderOrder = 10; return s;
}
function onState(m) {
  if (m.id === NET.myId) return;
  let r = remotes.get(m.id);
  if (!r || r.key !== m.k) {
    if (r) removeRemote(m.id, true);
    r = { id: m.id, key: m.k, name: m.n, snaps: [], disp: new THREE.Vector3(...m.p), dq: new THREE.Quaternion(), vel: new THREE.Vector3(), alive: true, mesh: null, label: nameSprite(m.n), kills: 0, deaths: 0 };
    scene.add(r.label); remotes.set(m.id, r); setTimeout(sendBase, 300 + Math.random() * 700);
    loadModel(m.k).then((o) => { if (remotes.get(m.id) !== r) return; r.mesh = o; scene.add(o); applyLivery(o, r.lv, TYPES[r.key]); });
  }
  r.name = m.n; r.flare = m.fl ? performance.now() - m.fl : r.flare;
  const wasAlive = r.alive; r.alive = !m.d;
  if (wasAlive && !r.alive) r.wreckT = 10;
  r.vel.set(...m.v); r.th = m.th; r.gear = m.g; r.hp = m.hp; r.sa = +m.sa || 0;
  r.sm = typeof m.sm === 'string' && /^#[0-9a-f]{6}$/i.test(m.sm) ? m.sm : 0;
  r.st = Array.isArray(m.st) && m.st.length === 4 ? m.st.map((v) => Math.max(0, Math.min(40, v | 0))) : null;
  const lvOk = Array.isArray(m.lv) && typeof m.lv[0] === 'string' && m.lv.slice(1).every((c) => /^#[0-9a-f]{6}$/i.test(c));
  const lvs = lvOk ? m.lv.join() : 'orig';
  if (lvs !== r.lvs) { r.lvs = lvs; r.lv = lvOk ? m.lv : null; if (r.mesh) applyLivery(r.mesh, r.lv, TYPES[r.key]); }
  r.snaps.push({ t: performance.now(), p: new THREE.Vector3(...m.p), q: new THREE.Quaternion(...m.q), v: r.vel.clone() });
  if (r.snaps.length > 30) r.snaps.shift();
}
function removeRemote(id, silent) { const r = remotes.get(id); if (!r) return; if (r.mesh) scene.remove(r.mesh); scene.remove(r.label); remotes.delete(id); if (!silent) feed(`${r.name} oyundan çıktı`); }
function updateRemotes(dt) {
  const now = performance.now(), rt = now - 140;
  for (const r of remotes.values()) {
    const S = r.snaps; if (!S.length) continue;
    let a = S[0], b = S[S.length - 1];
    for (let i = S.length - 1; i > 0; i--) if (S[i - 1].t <= rt) { a = S[i - 1]; b = S[i]; break; }
    if (rt >= b.t) { const ex = Math.min(0.6, (rt - b.t) / 1000); r.disp.copy(b.p).addScaledVector(b.v, ex); r.dq.copy(b.q); }
    else { const f = THREE.MathUtils.clamp((rt - a.t) / Math.max(1, b.t - a.t), 0, 1); r.disp.lerpVectors(a.p, b.p, f); r.dq.slerpQuaternions(a.q, b.q, f); }
    if (now - b.t > 30000) { removeRemote(r.id); continue; }
    if (r.mesh) {
      r.mesh.visible = r.alive; r.mesh.position.copy(r.disp); r.mesh.quaternion.copy(r.dq); animateModel(r.mesh, r.key, r.th || 0, r.gear, dt);
      if (r.st) setStores(r.mesh, ...r.st); r.mesh.updateMatrixWorld(); updateLivery(r.mesh);
      if (r.sm && r.alive && Math.random() < dt * 33) { const T = TYPES[r.key], f = new THREE.Vector3(0, 0, 1).applyQuaternion(r.dq).multiplyScalar(T.len * 0.55); smokePuff(r.disp.x + f.x, r.disp.y + f.y, r.disp.z + f.z, r.sm, T); }
      const T = TYPES[r.key]; if (r.alive && r.hp !== undefined && r.hp < T.hp * 0.5 && Math.random() < dt * 20) particles.puff(r.disp.x, r.disp.y, r.disp.z, { s0: 2, s1: 14, life: 4, col: [0.15, 0.15, 0.15], a: 0.6 });
    }
    r.label.visible = r.alive; r.label.position.copy(r.disp).y += (TYPES[r.key].mheight || 4) + 4; r.label.material.opacity = (r.sa || 0) < 25 ? 0.55 : 1;
    if (r.wreckT > 0) { r.wreckT -= dt; wreckFire(r.disp, dt); }
    // havada çarpışma
    const rg = world.groundAt(r.disp.x, r.disp.z, r.disp.y).y;
    if (me.alive && r.alive && me.fm && !me.fm.onGround && (me.fm.age || 0) > 25 && (r.sa || 0) > 25 && (me.fm.agl || 0) > 60 && r.disp.y - rg > 60) {
      const rr = (Math.max(TYPES[r.key].len, TYPES[r.key].span) + Math.max(me.fm.T.len, me.fm.T.span)) * 0.3;
      if (r.disp.distanceTo(me.fm.pos) < rr) { me.killer = null; die(`${r.name} ile havada çarpıştın`); }
    }
  }
}
function smokePuff(x, y, z, hex, T) { const c = new THREE.Color(hex); particles.puff(x, y, z, { s0: Math.max(1.5, T.len * 0.12), s1: Math.max(9, T.len * 0.9), life: 9, col: [c.r, c.g, c.b], a: 0.85, drag: 0.25, rise: 0.4 }); }
function wreckFire(p, dt) { if (Math.random() < dt * 25) particles.puff(p.x + (Math.random() - 0.5) * 6, p.y, p.z + (Math.random() - 0.5) * 6, { s0: 3, s1: 8, life: 1, fire: true, col: [1, 0.6, 0.2], a: 0.9, rise: 6, drag: 1 }); if (Math.random() < dt * 12) particles.puff(p.x, p.y + 4, p.z, { s0: 5, s1: 40, life: 8, col: [0.12, 0.12, 0.12], a: 0.6, rise: 5, vx: 3 }); }
function animateModel(o, key, th, gear, dt) {
  o.traverse((c) => {
    if (c.name === 'prop') c.rotation.z += dt * (20 + th * 120);
    else if (c.name === 'rotor') c.rotation.y += dt * 40;
    else if (c.name === 'glow') c.material.opacity = 0.12 + th * 0.55 + (th > 0.96 ? 0.35 : 0);
    else if (c.name === 'ab') { c.material.opacity = th > 0.96 ? 0.7 + Math.random() * 0.3 : th > 0.75 ? 0.08 : 0; c.scale.set(1, 1, 0.7 + Math.random() * 0.5); }
    else if (c.name === 'gear') c.visible = !!gear;
  });
}

// ---------------- Ağ (PeerJS: oda sahibi merkez) ----------------
const PREFIX = 'gokyuzunyc-tr-v1-' + (MAP === 'nyc' ? '' : MAP + '-');
const NET = { on: false, host: false, peer: null, conns: new Map(), conn: null, myId: 'solo', code: '' };
const arr = (v) => [Math.round(v.x * 10) / 10, Math.round(v.y * 10) / 10, Math.round(v.z * 10) / 10];
const makeCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const netMsg = (t) => { $('netmsg').textContent = t; };
function send(m) {
  if (!NET.on) return; m.id = NET.myId;
  if (NET.host) route(m, NET.myId); else if (NET.conn && NET.conn.open) NET.conn.send(m);
}
function route(m, from) { // yalnızca oda sahibi
  for (const [id, c] of NET.conns) { if (id === from) continue; if (m.to && m.to !== id) continue; if (c.open) c.send(m); }
  if (from !== NET.myId && (!m.to || m.to === NET.myId)) handle(m);
}
function handle(m) {
  switch (m.t) {
    case 's': onState(m); break;
    case 'shot':
      if (m.k === 'g') bullets.push({ p: new THREE.Vector3(...m.p), v: new THREE.Vector3(...m.v), life: 2.5, mine: false });
      else if (m.k === 'b') spawnBomb(new THREE.Vector3(...m.p), new THREE.Vector3(...m.v), m.bid, false);
      else spawnMissile(new THREE.Vector3(...m.p), new THREE.Vector3(...m.v).addScaledVector(new THREE.Vector3(...m.v).normalize(), 20), m.tg, false);
      if (m.k === 'm' && m.tg === NET.myId) { flash('⚠ FÜZE GELİYOR! L ile isot fişeği at'); missileWarn = 4; }
      break;
    case 'hit':
      if (m.to !== NET.myId || !me.alive || (me.fm.onGround && (me.fm.age || 0) < 30)) break;
      me.fm.hp -= m.dmg; me.killer = m.id; hurt = 0.4;
      if (me.fm.hp <= 0) die(`${remotes.get(m.id)?.name || 'Biri'} seni vurdu`);
      break;
    case 'kill': addKill(m.killer, m.id, m.kn, m.vn, m.why); break;
    case 'boom': { const i = bombs.findIndex((b) => b.bid === m.bid); if (i >= 0) { scene.remove(bombs[i].mesh); bombs.splice(i, 1); } bigBoom(new THREE.Vector3(...m.p), Math.min(3, +m.pw || 1), m.id); break; }
    case 'chat': chatLine(`<b style="color:#ffd36b">${esc(m.n)}:</b> ${esc(m.m)}`); break;
    case 'leave': removeRemote(m.leaver); bases.remove(m.leaver); break;
    case 'base': { const b = sanitizeBase(m.b, TYPES); if (b && !bases.validate(b)) bases.build(m.id, b, false); else bases.remove(m.id); break; }
  }
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function needPeer() { if (!window.Peer) { netMsg('Online bileşeni yüklenemedi. İnternetini kontrol edip sayfayı yenile.'); return false; } return true; }
function hostRoom() {
  if (!needPeer()) return; netMsg('Oda kuruluyor…');
  const code = makeCode(), peer = new Peer(PREFIX + code, { debug: 0 });
  peer.on('open', () => {
    Object.assign(NET, { on: true, host: true, peer, myId: peer.id, code });
    roomTag(); startGame(); chatLine(`Oda kuruldu. Kod: <b>${code}</b> – arkadaşların menüde bu kodu yazıp KATIL'a bassın.`);
  });
  peer.on('connection', (conn) => {
    conn.on('data', (m) => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello') { if (NET.conns.size >= 15) { conn.send({ t: 'full' }); return; } NET.conns.set(conn.peer, conn); conn.send({ t: 'welcome' }); feed(`${esc(String(m.n || '').slice(0, 16))} odaya katıldı`); return; }
      if (!NET.conns.has(conn.peer)) return;
      m.id = conn.peer; if (m.n) m.n = String(m.n).slice(0, 16); if (m.m) m.m = String(m.m).slice(0, 140);
      route(m, conn.peer);
    });
    const drop = () => { if (NET.conns.delete(conn.peer)) { removeRemote(conn.peer); route({ t: 'leave', leaver: conn.peer, id: NET.myId }, NET.myId); } };
    conn.on('close', drop); conn.on('error', drop);
  });
  peer.on('error', (e) => { if (e.type === 'unavailable-id') hostRoom(); else netMsg('Bağlantı hatası: ' + e.type); });
}
function joinRoom() {
  if (!needPeer()) return; const code = $('code').value.trim().toUpperCase(); if (code.length !== 5) { netMsg('5 harfli oda kodunu yaz.'); return; }
  netMsg('Odaya bağlanılıyor…');
  const peer = new Peer(PREFIX + 'p' + Math.random().toString(36).slice(2, 12), { debug: 0 });
  let ok = false;
  peer.on('open', () => {
    const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
    const to = setTimeout(() => { if (!ok) { netMsg('Oda bulunamadı. Kodu kontrol et ya da oda sahibinin oyunda olduğundan emin ol.'); peer.destroy(); } }, 9000);
    conn.on('open', () => conn.send({ t: 'hello', n: $('pname').value }));
    conn.on('data', (m) => {
      if (m.t === 'welcome') { ok = true; clearTimeout(to); Object.assign(NET, { on: true, host: false, peer, conn, myId: peer.id, code }); roomTag(); startGame(); return; }
      if (m.t === 'full') { netMsg('Oda dolu (16 kişi).'); peer.destroy(); return; }
      handle(m);
    });
    conn.on('close', () => { if (NET.conn === conn) { chatLine('<b style="color:#ff6b6b">Oda kapandı: oda sahibi oyundan çıktı.</b>'); leaveNet(); } });
  });
  peer.on('error', (e) => { if (!ok) netMsg(e.type === 'peer-unavailable' ? 'Bu kodla açık oda yok.' : 'Bağlantı hatası: ' + e.type); });
}
function leaveNet() { try { NET.peer && NET.peer.destroy(); } catch (e) {} Object.assign(NET, { on: false, host: false, peer: null, conn: null, myId: 'solo', code: '' }); NET.conns.clear(); for (const id of [...remotes.keys()]) removeRemote(id, true); $('roomtag').classList.add('hidden'); }
function roomTag() { $('roomtag').innerHTML = `ODA <b style="color:var(--acc);letter-spacing:2px">${NET.code}</b>${NET.host ? ' · sahibi sensin' : ''}`; $('roomtag').classList.remove('hidden'); }
let stateAcc = 0;
function sendState(force) {
  if (!NET.on || !me.fm) return;
  const fm = me.fm;
  send({ t: 's', n: me.name, k: me.key, p: arr(fm.pos), q: [+fm.q.x.toFixed(4), +fm.q.y.toFixed(4), +fm.q.z.toFixed(4), +fm.q.w.toFixed(4)], v: arr(fm.vel), sa: Math.min(99, Math.round(fm.age || 0)), th: +fm.throttle.toFixed(2), g: fm.gear ? 1 : 0, d: me.alive ? 0 : 1, hp: Math.round(fm.hp), lv: liveryOf(me.key), st: [me.nM, me.msl, me.nB, me.bombs], sm: me.smokeOn ? cfg(me.key).smoke : 0, fl: performance.now() - me.lastFlare < 1500 ? Math.round(performance.now() - me.lastFlare) : 0 });
}
$('solo').onclick = () => { endMission(); leaveNet(); startGame(); };
$('host').onclick = () => { endMission(); leaveNet(); hostRoom(); };
$('join').onclick = () => { endMission(); leaveNet(); joinRoom(); };
$('code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('join').click(); });

// ---------------- Skor, sohbet, bildirimler ----------------
const scores = new Map();
function addKill(killer, victim, kn, vn, why) {
  const sv = scores.get(victim) || { k: 0, d: 0 }; sv.d++; scores.set(victim, sv);
  if (killer) { const s = scores.get(killer) || { k: 0, d: 0 }; s.k++; scores.set(killer, s); feed(`<b style="color:#ffd36b">${esc(kn)}</b> ✈ <b>${esc(vn)}</b>`); if (killer === NET.myId) { flash(`${vn} düşürüldü!`); addXP(50); } }
  else feed(`<b>${esc(vn)}</b> düştü: ${esc(why || '')}`);
}
function drawScores() {
  const rows = [[NET.myId, me.name], ...[...remotes.values()].map((r) => [r.id, r.name])].map(([id, n]) => { const s = scores.get(id) || { k: 0, d: 0 }; return [n, s.k, s.d, id === NET.myId]; }).sort((a, b) => b[1] - a[1]);
  $('scoretable').innerHTML = `<tr><th>Pilot</th><th>Düşürme</th><th>Düşme</th></tr>` + rows.map(([n, k, d, mine]) => `<tr style="${mine ? 'color:var(--acc)' : ''}"><td>${esc(n)}</td><td>${k}</td><td>${d}</td></tr>`).join('') + (NET.on ? `<tr><td colspan=3 style="color:var(--dim);font-size:13px">Oda kodu: ${NET.code}</td></tr>` : '');
}
function feed(html) { const d = document.createElement('div'); d.innerHTML = html; $('feed').prepend(d); setTimeout(() => d.remove(), 7000); while ($('feed').children.length > 6) $('feed').lastChild.remove(); }
function chatLine(html) { const d = document.createElement('div'); d.innerHTML = html; $('chatlog').appendChild(d); setTimeout(() => d.remove(), 15000); while ($('chatlog').children.length > 8) $('chatlog').firstChild.remove(); }
function openChat() { if (!NET.on) { flash('Sohbet yalnızca online odada'); return; } chatOpen = true; keys.clear(); $('chatin').classList.remove('hidden'); $('chatin').focus(); }
function closeChat() { chatOpen = false; $('chatin').value = ''; $('chatin').classList.add('hidden'); $('chatin').blur(); }
function sendChat() { const m = $('chatin').value.trim(); if (m) { send({ t: 'chat', n: me.name, m }); chatLine(`<b style="color:var(--acc)">${esc(me.name)}:</b> ${esc(m)}`); } closeChat(); }
let flashTxt = '', flashT = 0, missileWarn = 0, hurt = 0;
function flash(t) { flashTxt = t; flashT = 2.5; }
function toMenu() { endMission(); playing = false; showHUD(false); $('crash').classList.add('hidden'); $('menu').classList.remove('hidden'); fillMenu(); if (NET.on) netMsg(`Hâlâ ${NET.code} odasındasın. Uçağını değiştirip tekrar başlayabilirsin.`); }
// Esc menüde: oda devam eder; tekrar başlat tuşları aynı odaya döner
$('solo').addEventListener('click', () => {}, { once: true });

// ---------------- VR ----------------
const vrBtn = VRButton.createButton(renderer);
const topb = $('topbtns'); topb.appendChild(vrBtn);
const VRTXT = { 'ENTER VR': "VR'A GİR", 'EXIT VR': "VR'DAN ÇIK", 'VR NOT SUPPORTED': 'VR YOK (gözlük tarayıcısında aç)', 'VR NOT ALLOWED': 'VR İZNİ YOK' };
new MutationObserver(() => { const t = VRTXT[vrBtn.textContent]; if (t) vrBtn.textContent = t; }).observe(vrBtn, { childList: true, characterData: true, subtree: true });
setTimeout(() => { const t = VRTXT[vrBtn.textContent]; if (t) vrBtn.textContent = t; }, 1500);
const helpB = document.createElement('button'); helpB.className = 'sec'; helpB.textContent = 'YARDIM (H)'; helpB.onclick = () => $('help').classList.toggle('hidden'); topb.appendChild(helpB);
const hudCanvas = $('hud'), hctx = hudCanvas.getContext('2d');
const vrCanvas = document.createElement('canvas'); vrCanvas.width = 1400; vrCanvas.height = 1000;
const vrTex = new THREE.CanvasTexture(vrCanvas); vrTex.colorSpace = THREE.SRGBColorSpace;
const vrHud = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial({ map: vrTex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
vrHud.position.set(0, -0.05, -1.25); vrHud.renderOrder = 100; vrHud.visible = false; dolly.add(vrHud);
renderer.xr.addEventListener('sessionstart', () => { vrHud.visible = true; sun.castShadow = false; flash('VR: sağ çubuk = lövye, sol çubuk = gaz/dümen, tetik = ateş'); });
renderer.xr.addEventListener('sessionend', () => { vrHud.visible = false; applyGfx(); });

function showHUD(on) { showTouch(on && !renderer.xr.isPresenting); hudCanvas.style.display = on ? 'block' : 'none'; $('topbtns').classList.toggle('hidden', !on || isTouch); if (!on) $('help').classList.add('hidden'); }
showHUD(false);
$('helpcard').innerHTML = `<h1 style="font-size:34px">PİLOT <span>KILAVUZU</span></h1><div class="keys" style="font-size:14px;margin-top:10px">
<b>Kalkış:</b> Shift ile gazı %100'e getir. Hız göstergesi kalkış hızına (Vr) gelince <kbd>S</kbd> ile burnu yavaşça kaldır. Havalanınca <kbd>G</kbd> ile iniş takımını topla.<br>
<b>İniş:</b> Gazı azalt, <kbd>F</kbd> ile flap aç, <kbd>G</kbd> ile takımı indir. Dikey hız 600 ft/dk'nın altında, kanatlar düz yere değ. <kbd>B</kbd> ile fren yap.<br>
<b>Stall:</b> Hız çok düşer ya da burun fazla kalkarsa kanat taşımaz, uçak düşer. Burnu indir, gaz ver.<br>
<b>Çarpışma:</b> Binalar, köprüler, kuleler, su ve diğer uçaklar katıdır. Fazla G yükü kanatları koparır.<br>
<b>Helikopter:</b> Shift/Z kolektif (yükselme), W/S/A/D eğim, Q/E kuyruk rotoru. Çatılara ve helipadlere inebilirsin.<br>
<b>Savaş:</b> F-16 ile <kbd>Boşluk</kbd> makineli top, hedef HUD karesine girip kilit sesi tizleşince <kbd>V</kbd> füze. Füze gelirse <kbd>L</kbd> isot fişeği at.<br>
<b>Gösteri dumanı (K):</b> menüde seçtiğin renkte duman bırakır, arkadaşların da görür.<br>
<b>Kameralar (C):</b> takip · kokpit (fareyle bak) · serbest (sürükle, tekerlekle yakınlaş) · yerden izleme.<br>
<b>VR:</b> sağ çubuk lövye, sol çubuk gaz ve dümen, sağ tetik ateş, sol tetik füze, A takım, B flap.</div>`;

// ---------------- HUD ----------------
function drawHUD(ctx, W, H, vr) {
  ctx.clearRect(0, 0, W, H);
  const fm = me.fm; if (!fm || !playing) return;
  const green = vr ? '#7dff9a' : '#86ffa8', cx = W / 2, cy = H / 2, s = vr ? 1.25 : Math.min(1.2, Math.max(isTouch ? 0.55 : 0.75, H / 900));
  ctx.save(); ctx.lineWidth = 2 * s; ctx.strokeStyle = green; ctx.fillStyle = green; ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 4;
  ctx.font = `600 ${16 * s}px Rajdhani, sans-serif`; ctx.textBaseline = 'middle';
  const ias = fm.ias * KT, alt = fm.pos.y * FT, vs = fm.vel.y * 196.85, T = fm.T;
  const cockpit = vr || camMode === 1;
  // yapay ufuk ve pitch merdiveni
  if (cockpit) {
    const ppd = vr ? 13 : H / camera.fov;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-fm.roll);
    const p = fm.pitch / D2R;
    ctx.beginPath(); ctx.rect(-W * 0.22, -H * 0.32, W * 0.44, H * 0.64); ctx.clip();
    for (let d = -90; d <= 90; d += 5) {
      const y = (p - d) * ppd; if (Math.abs(y) > H * 0.35) continue;
      const w = d === 0 ? W * 0.2 : d % 10 === 0 ? 70 * s : 30 * s;
      ctx.setLineDash(d < 0 ? [8 * s, 6 * s] : []);
      ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(-18 * s, y); ctx.moveTo(18 * s, y); ctx.lineTo(w, y); ctx.stroke();
      if (d !== 0 && d % 10 === 0) { ctx.textAlign = 'right'; ctx.fillText(Math.abs(d), -w - 6, y); ctx.textAlign = 'left'; ctx.fillText(Math.abs(d), w + 6, y); }
    }
    ctx.setLineDash([]); ctx.restore();
    // uçuş yolu işareti
    const vb = fm.vel.clone().applyQuaternion(fm.q.clone().invert());
    if (fm.speed > 15) { const fx = cx + Math.atan2(vb.x, -vb.z) / D2R * ppd, fy = cy - Math.atan2(vb.y, -vb.z) / D2R * ppd; ctx.beginPath(); ctx.arc(fx, fy, 8 * s, 0, 7); ctx.moveTo(fx - 20 * s, fy); ctx.lineTo(fx - 8 * s, fy); ctx.moveTo(fx + 8 * s, fy); ctx.lineTo(fx + 20 * s, fy); ctx.moveTo(fx, fy - 8 * s); ctx.lineTo(fx, fy - 16 * s); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - 30 * s, cy); ctx.lineTo(cx - 12 * s, cy); ctx.lineTo(cx - 6 * s, cy + 8 * s); ctx.moveTo(cx + 30 * s, cy); ctx.lineTo(cx + 12 * s, cy); ctx.lineTo(cx + 6 * s, cy + 8 * s); ctx.stroke();
  } else {
    // küçük gösterge: yapay ufuk
    const r = 54 * s, ax = cx, ay = H - 80 * s;
    ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, r, 0, 7); ctx.clip();
    ctx.translate(ax, ay); ctx.rotate(-fm.roll); const py = fm.pitch / D2R * 2.2 * s;
    ctx.shadowBlur = 0; ctx.fillStyle = '#2f7fc9'; ctx.fillRect(-r * 2, -r * 3 + py, r * 4, r * 3); ctx.fillStyle = '#7a5530'; ctx.fillRect(-r * 2, py, r * 4, r * 3);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; for (const d of [-20, -10, 10, 20]) { ctx.beginPath(); ctx.moveTo(-14 * s, py - d * 2.2 * s); ctx.lineTo(14 * s, py - d * 2.2 * s); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#ffcc33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax - 30 * s, ay); ctx.lineTo(ax - 8 * s, ay); ctx.lineTo(ax, ay + 6 * s); ctx.lineTo(ax + 8 * s, ay); ctx.lineTo(ax + 30 * s, ay); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ax, ay, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = green; ctx.fillStyle = green;
  }
  // hız şeridi
  const tape = (x, val, step, label, unit, left) => {
    const h = 300 * s, top = cy - h / 2, pxu = 3.2 * s;
    ctx.save(); ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.rect(x - 45 * s, top, 90 * s, h); ctx.clip();
    ctx.textAlign = left ? 'right' : 'left';
    const minor = step / 2;
    for (let v = Math.floor((val - h / 2 / pxu * minor / 5) / minor) * minor; v < val + h / 2 / pxu * minor / 5 + minor; v += minor) {
      const y = cy - (v - val) * pxu * 5 / minor * 1;
      const big = v % step === 0;
      ctx.beginPath(); ctx.moveTo(left ? x + 40 * s : x - 40 * s, y); ctx.lineTo(left ? x + (big ? 26 : 33) * s : x - (big ? 26 : 33) * s, y); ctx.stroke();
      if (big && v >= 0) ctx.fillText(Math.round(v), left ? x + 20 * s : x - 20 * s, y);
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 42 * s, cy - 15 * s, 84 * s, 30 * s); ctx.strokeRect(x - 42 * s, cy - 15 * s, 84 * s, 30 * s);
    ctx.fillStyle = green; ctx.textAlign = 'center'; ctx.font = `700 ${20 * s}px Rajdhani, sans-serif`; ctx.fillText(Math.round(val), x, cy);
    ctx.font = `600 ${14 * s}px Rajdhani, sans-serif`; ctx.fillText(label + ' ' + unit, x, top - 12 * s);
  };
  const off = vr ? W * 0.28 : Math.min(W * 0.3, 360 * s);
  tape(cx - off, ias, 20, 'HIZ', 'kt', true);
  tape(cx + off, alt, T.kind === 'jet' ? 500 : 200, 'İRTİFA', 'ft', false);
  // pusula
  const hdg = fm.heading; ctx.save(); ctx.beginPath(); ctx.rect(cx - 160 * s, 10 * s, 320 * s, 44 * s); ctx.clip(); ctx.textAlign = 'center';
  for (let d = Math.floor(hdg / 5) * 5 - 40; d <= hdg + 40; d += 5) { const x = cx + (d - hdg) * 4 * s, dn = (d + 360) % 360; ctx.beginPath(); ctx.moveTo(x, 50 * s); ctx.lineTo(x, (dn % 10 === 0 ? 38 : 44) * s); ctx.stroke(); if (dn % 30 === 0) ctx.fillText({ 0: 'K', 90: 'D', 180: 'G', 270: 'B' }[dn] ?? String(dn / 10).padStart(2, '0'), x, 24 * s); }
  ctx.restore(); ctx.textAlign = 'center'; ctx.fillText(String(Math.round(hdg) % 360).padStart(3, '0') + '°', cx, 66 * s);
  // durum paneli
  ctx.textAlign = 'left'; ctx.font = `600 ${15 * s}px Rajdhani, sans-serif`;
  const lx = cx - off - 40 * s, ly = cy + 175 * s, lines = [];
  lines.push(`${T.kind === 'heli' ? 'KOLEKTİF' : 'GAZ'} ${Math.round(fm.throttle * 100)}%${T.ab && fm.throttle > 0.96 ? ' AB' : ''}`);
  lines.push(`DİKEY ${vs >= 0 ? '+' : ''}${Math.round(vs / 10) * 10} ft/dk`);
  if (T.kind !== 'heli') lines.push(`AoA ${(fm.alpha / D2R).toFixed(1)}°  G ${fm.G.toFixed(1)}`);
  if (T.kind === 'jet') lines.push(`MACH ${fm.mach.toFixed(2)}`);
  lines.push(`YER HIZI ${Math.round(fm.speed * KT)} kt  AGL ${Math.round(Math.max(0, fm.agl || 0) * FT)} ft`);
  if (T.kind !== 'heli') lines.push(`TAKIM ${T.fixedGear ? 'SABİT' : fm.gear ? 'AÇIK ▼' : 'KAPALI'}  FLAP ${['0', '½', 'TAM'][fm.flaps * 2]}${fm.brake ? '  FREN' : fm.spoiler ? '  HAVA FRENİ' : ''}`);
  lines.push(`HASAR ${Math.max(0, Math.round(100 - fm.hp / T.hp * 100))}%`);
  if (T.guns || me.msl || me.bombs) lines.push(`${T.guns ? 'TOP ' + me.ammo + '  ' : ''}FÜZE ${me.msl}  BOMBA ${me.bombs}  FİŞEK ${me.flares}`);
  if (me.smokeOn) lines.push('GÖSTERİ DUMANI AÇIK');
  lines.forEach((l, i) => ctx.fillText(l, lx, ly + i * 19 * s));
  // uyarılar
  ctx.textAlign = 'center'; ctx.font = `700 ${30 * s}px Rajdhani, sans-serif`;
  const blink = (performance.now() / 300 | 0) % 2;
  let wy = cy - 120 * s;
  const warn = (t, c) => { ctx.fillStyle = c; ctx.fillText(t, cx, wy); wy += 34 * s; ctx.fillStyle = green; };
  if (me.alive) {
    if (fm.stalled && blink) warn('STALL', '#ff5050');
    const tt = fm.vel.y < -5 ? (fm.agl || 1e9) / -fm.vel.y : 1e9;
    if (tt < 8 && !fm.onGround && (!fm.gear || fm.vel.y < -12) && blink) warn('PULL UP', '#ff5050');
    if (fm.ias > T.vne && T.kind !== 'heli') warn('AŞIRI HIZ', '#ffb347');
    if (fm.overG > 0) warn('AŞIRI G YÜKÜ!', '#ff5050');
    if (T.kind !== 'heli' && !T.fixedGear && !fm.gear && (fm.agl || 1e9) < 150 && fm.vel.y < -1 && fm.ias * KT < 200 && blink) warn('TAKIM İNDİR', '#ffb347');
    if (missileWarn > 0 && blink) warn('FÜZE!', '#ff5050');
    if (fm.onGround && T.vr && fm.ias > T.vr * 0.95 && fm.ias < T.vr * 1.2) warn('ROTATE (S)', '#7de2ff');
  }
  if (flashT > 0) { ctx.font = `600 ${20 * s}px Rajdhani, sans-serif`; ctx.fillStyle = `rgba(255,255,255,${Math.min(1, flashT)})`; ctx.fillText(flashTxt, cx, H - (vr ? 220 : 170) * s); }
  // hedef kutuları
  for (const r of remotes.values()) {
    if (!r.alive) continue;
    const p = r.disp.clone().project(camera); if (p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || vr) continue;
    const x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, d = r.disp.distanceTo(fm.pos);
    ctx.strokeStyle = r.id === lockId ? (lockT > 1 ? '#ff4040' : '#ffcc33') : 'rgba(255,211,107,.8)'; ctx.lineWidth = 2;
    const b = r.id === lockId ? 22 : 14; ctx.strokeRect(x - b, y - b, b * 2, b * 2);
    ctx.fillStyle = ctx.strokeStyle; ctx.font = `600 ${13 * s}px Rajdhani, sans-serif`; ctx.fillText(`${(d / 1852).toFixed(1)} nm`, x, y + b + 12);
  }
  if (me.bombs > 0 && !fm.onGround && me.alive) {
    const im = predictImpact();
    if (im) { const p = im.p.clone().project(camera); if (p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2) {
      const x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H; ctx.strokeStyle = '#ff9d3a'; ctx.fillStyle = '#ff9d3a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 14 * s, 0, 7); ctx.moveTo(x + 2, y); ctx.arc(x, y, 2, 0, 7); ctx.stroke();
      ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y - 14 * s); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = `600 ${13 * s}px Rajdhani, sans-serif`; ctx.fillText(`CCIP ${im.t.toFixed(1)} sn`, x, y + 26 * s);
    } }
  }
  ctx.strokeStyle = green; ctx.fillStyle = green;
  if (mouseMode() && !vr) {
    const pa = _v.copy(camera.getWorldPosition(new THREE.Vector3())).addScaledVector(aim.dir, 2000).project(camera);
    const pn = _v2.copy(fm.pos).addScaledVector(fm.fwd, 2000).project(camera);
    if (pa.z < 1) { const x = (pa.x + 1) / 2 * W, y = (1 - pa.y) / 2 * H; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke(); }
    if (pn.z < 1) { const x = (pn.x + 1) / 2 * W, y = (1 - pn.y) / 2 * H; ctx.strokeStyle = T.guns ? '#ffd36b' : '#86ffa8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9); ctx.stroke(); }
    if (!locked() && !isTouch && !aim.free) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(W / 2 - 170, H * 0.68 - 18, 340, 36); ctx.fillStyle = '#fff'; ctx.font = '600 16px Rajdhani, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Fareyle uçmak için ekrana tıkla', W / 2, H * 0.68); }
    ctx.strokeStyle = green; ctx.fillStyle = green; ctx.lineWidth = 2 * s;
  } else if (T.guns && !vr) { ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.stroke(); }
  if (hitMarker > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(cx + a * 8, cy + b * 8); ctx.lineTo(cx + a * 18, cy + b * 18); } ctx.stroke(); }
  // mini harita
  drawMini(ctx, vr ? W - 330 : isTouch ? 10 : W - 230 * s - 12, vr ? H - 330 : isTouch ? 44 : H - 230 * s - 12, vr ? 300 : isTouch ? Math.min(150, H * 0.32) : 230 * s);
  mission.drawHUD(ctx, W, H, camera, s);
  { const bp = bases.hudMark(); if (bp && !vr) { const d = bp.distanceTo(fm.pos); if (d > 1500) { const v = bp.clone().project(camera); if (v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.92) { const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; ctx.fillStyle = bases.own.col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 8, y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.font = `600 ${12 * s}px Rajdhani, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`ÜSSÜM ${(d / 1000).toFixed(1)} km`, x, y + 22); } } } }
  if (hurt > 0 && !vr) { ctx.fillStyle = `rgba(255,0,0,${hurt * 0.5})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
function drawMini(ctx, x, y, size) {
  const fm = me.fm, R = world.earth ? 120000 : 7000, mini = world.mini, k = world.earth ? world.miniView.scale : 1024 / (2 * HALF);
  ctx.save(); ctx.shadowBlur = 0; ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2, 0, 7); ctx.clip();
  ctx.fillStyle = '#244150'; ctx.fillRect(x, y, size, size);
  if (world.earth) { const [px, pz] = world.miniView.toPx(fm.pos.x - R, fm.pos.z - R); ctx.drawImage(mini, px, pz, 2 * R * k, 2 * R * k, x, y, size, size); }
  else ctx.drawImage(mini, (fm.pos.x - R + HALF) * k, (fm.pos.z - R + HALF) * k, 2 * R * k, 2 * R * k, x, y, size, size);
  const toM = (px, pz) => [x + (px - fm.pos.x + R) / (2 * R) * size, y + (pz - fm.pos.z + R) / (2 * R) * size];
  ctx.font = '600 11px Rajdhani, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  if (!world.earth) for (const l of LANDMARK_LABELS) { const [a, b] = toM(l.p[0], l.p[1]); if (a > x && a < x + size && b > y && b < y + size) { ctx.fillRect(a - 1.5, b - 1.5, 3, 3); } }
  for (const [mx, mz, mc] of mission.miniMarks()) { const [a, b] = toM(mx, mz); ctx.fillStyle = mc; ctx.beginPath(); ctx.arc(THREE.MathUtils.clamp(a, x + 4, x + size - 4), THREE.MathUtils.clamp(b, y + 4, y + size - 4), 4, 0, 7); ctx.fill(); }
  for (const [bx, bz, bc, mine, bh] of bases.miniMarks()) { const [a, b] = toM(bx, bz); if (a < x - 20 || a > x + size + 20 || b < y - 20 || b > y + size + 20) continue; ctx.save(); ctx.translate(a, b); ctx.rotate(bh * D2R); ctx.fillStyle = '#111'; ctx.fillRect(-2, -12, 4, 24); ctx.restore(); ctx.fillStyle = bc; ctx.fillRect(a + 4, b - 5, 9, 9); if (mine) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(a + 4, b - 5, 9, 9); } }
  for (const r of remotes.values()) { if (!r.alive || (r.disp.distanceTo(fm.pos) > 6000 && !bases.radarSees(r.disp))) continue; const [a, b] = toM(r.disp.x, r.disp.z); ctx.fillStyle = r.id === lockId ? '#ff4040' : '#ffd36b'; ctx.beginPath(); ctx.arc(THREE.MathUtils.clamp(a, x + 4, x + size - 4), THREE.MathUtils.clamp(b, y + 4, y + size - 4), 4, 0, 7); ctx.fill(); }
  ctx.translate(x + size / 2, y + size / 2); ctx.rotate(fm.heading * D2R); ctx.fillStyle = '#4fc3ff'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(140,200,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '700 13px Rajdhani, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('K', x + size / 2, y + 10);
}

// ---------------- Ana döngü ----------------
const clock = new THREE.Clock(); let acc = 0, effAcc = 0, beaconT = 0, touchAcc = 0;
function loop() {
  const dt = window.__forceDt || Math.min(clock.getDelta(), 0.05);
  if (!world) return;
  const fm = me.fm;
  let want = { fire: false };
  if (playing && fm) want = readInput(dt);
  if (playing && fm && me.alive) {
    acc += dt; const h = 1 / 120;
    while (acc >= h) { fm.step(h, inp, world); acc -= h; if (fm.crashed) break; }
    if (fm.crashed) die(fm.crashed);
    if (fm.touchdown && performance.now() - fm.touchdown.t < 30) { const v = Math.round(-fm.touchdown.vs * 196.85); flash(`Teker koydu: ${v} ft/dk ${v < 200 ? '– yağ gibi!' : v < 400 ? '– güzel iniş' : '– biraz sert'}`); fm.touchdown = null; }
    gunFire(dt, want.fire);
    // efektler
    effAcc += dt;
    if (effAcc > 0.03) {
      effAcc = 0; const T = fm.T, p = fm.pos;
      if (me.smokeOn) smokePuff(p.x - fm.fwd.x * T.len * 0.55, p.y - fm.fwd.y * T.len * 0.55, p.z - fm.fwd.z * T.len * 0.55, cfg(me.key).smoke, T);
      if (fm.hp < T.hp * 0.5) particles.puff(p.x - fm.fwd.x * T.len * 0.4, p.y, p.z - fm.fwd.z * T.len * 0.4, { s0: 2, s1: 16, life: 4, col: [0.15, 0.15, 0.15], a: 0.6 });
      if (T.kind === 'jet' && p.y > 7600 && fm.throttle > 0.3) for (const sd of [-1, 1]) particles.puff(p.x - fm.fwd.x * T.len * 0.6 + fm.right.x * sd * T.span * 0.25, p.y - fm.fwd.y * T.len * 0.6, p.z - fm.fwd.z * T.len * 0.6 + fm.right.z * sd * T.span * 0.25, { s0: 1.5, s1: 12, life: 12, col: [1, 1, 1], a: 0.55, drag: 0.1, rise: 0 });
      if (fm.G > 4.5 && p.y < 3000 && T.kind === 'jet') for (const sd of [-1, 1]) particles.puff(p.x + fm.right.x * sd * T.span * 0.48, p.y + fm.right.y * sd * T.span * 0.48, p.z + fm.right.z * sd * T.span * 0.48, { s0: 0.6, s1: 2.5, life: 0.5, col: [1, 1, 1], a: 0.5, drag: 0, rise: 0 });
      const M = fm.mach; if (M > 0.93 && M < 1.04 && p.y < 6000) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, r = Math.max(T.mspan || T.span, 4) * 0.28; particles.puff(p.x + (fm.right.x * Math.cos(a) + fm.up.x * Math.sin(a)) * r, p.y + (fm.right.y * Math.cos(a) + fm.up.y * Math.sin(a)) * r, p.z + (fm.right.z * Math.cos(a) + fm.up.z * Math.sin(a)) * r, { vx: fm.vel.x * 0.92, vy: fm.vel.y * 0.92, vz: fm.vel.z * 0.92, s0: r * 0.7, s1: r * 1.1, life: 0.12, col: [1, 1, 1], a: 0.5, drag: 0, rise: 0 }); }
      if (fm.onGround && fm.speed > 20 && T.kind !== 'heli' && Math.random() < 0.3) particles.puff(p.x, p.y - T.gearH, p.z, { s0: 1, s1: 6, life: 1.2, col: [0.7, 0.7, 0.7], a: 0.25 });
      if (T.kind === 'heli' && (fm.agl || 99) < 25 && fm.throttle > 0.3) { const a = Math.random() * 6.28, r = T.span * (0.6 + Math.random() * 0.5); const g = world.groundAt(p.x, p.z, p.y); particles.puff(p.x + Math.cos(a) * r, g.y + 0.5, p.z + Math.sin(a) * r, { vx: Math.cos(a) * 14, vz: Math.sin(a) * 14, s0: 2, s1: 9, life: 1.4, col: g.water ? [0.9, 0.95, 1] : [0.6, 0.57, 0.5], a: 0.35 }); }
    }
    me.mesh.position.copy(fm.pos); me.mesh.quaternion.copy(fm.q);
    animateModel(me.mesh, me.key, fm.throttle, fm.gear, dt); me.mesh.updateMatrixWorld(); updateLivery(me.mesh);
  } else if (fm && !me.alive && me.wreckT > 0) { me.wreckT -= dt; wreckFire(fm.pos, dt); }
  if (playing) { updateRemotes(dt); updateWeapons(dt); updateBombs(dt); updateCamera(dt); }
  else { // menü arka planı: Manhattan üzerinde yavaş tur
    const t = performance.now() / 1000 * 0.03; camera.position.set(Math.cos(t) * 9000 - 800, 2200, Math.sin(t) * 9000 - 2000); camera.up.set(0, 1, 0); camera.lookAt(-800, 150, -2000); dolly.position.set(0, 0, 0); dolly.quaternion.identity();
  }
  if (playing) { mission.update(dt); bases.update(dt); }
  updateBooms(dt);
  renderPreview(dt);
  if (shake > 0.01 && !renderer.xr.isPresenting) camera.position.add(_v.set((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake));
  touchAcc += dt; if (touchAcc > 0.25 && playing && fm) { touchAcc = 0; updateTouchButtons({ guns: fm.T.guns && me.ammo > 0, msl: me.msl, bombs: me.bombs, flares: me.flares, gear: !fm.T.fixedGear && fm.T.kind !== 'heli', flaps: !!fm.T.flapCL, thr: fm.throttle }); }
  stateAcc += dt; if (stateAcc > 1 / 15) { stateAcc = 0; if (playing) sendState(); }
  particles.update(dt, camera.position);
  // gökyüzü, güneş, gölge kamerası oyuncuyu takip eder
  const cp = renderer.xr.isPresenting ? dolly.position : camera.position;
  const focus = playing && fm ? fm.pos : cp;
  sky.position.copy(cp); stars.position.copy(cp);
  if (world.earth) { world.update(dt, cp); water.position.set(Math.round(cp.x / 1000) * 1000, 0, Math.round(cp.z / 1000) * 1000); if (clouds) { const S = 190000; clouds.mesh.position.set(Math.round(cp.x / S) * S, 0, Math.round(cp.z / S) * S); } }
  sun.position.copy(focus).addScaledVector(sunDir, 4000); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
  if (waterNormals.offset) { waterNormals.offset.x += dt * 0.004; waterNormals.offset.y += dt * 0.002; }
  beaconT += dt; const on = (beaconT % 1.5) < 0.2;
  world.trafficU.uTime.value += dt; world.obsMat.opacity = (beaconT % 1.4) < 0.55 ? (TOD.night > 0.2 ? 1 : 0.55) : (TOD.night > 0.2 ? 0.12 : 0);
  // HUD
  hitMarker = Math.max(0, hitMarker - dt); flashT = Math.max(0, flashT - dt); missileWarn = Math.max(0, missileWarn - dt); hurt = Math.max(0, hurt - dt);
  if (renderer.xr.isPresenting) { drawHUD(vrCanvas.getContext('2d'), vrCanvas.width, vrCanvas.height, true); vrTex.needsUpdate = true; }
  else if (playing) {
    const dpr = Math.min(devicePixelRatio, 2), W = innerWidth, H = innerHeight;
    if (hudCanvas.width !== W * dpr || hudCanvas.height !== H * dpr) { hudCanvas.width = W * dpr; hudCanvas.height = H * dpr; }
    hctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawHUD(hctx, W, H, false);
  }
  audio.update({ kind: fm ? fm.T.kind : 'jet', throttle: playing && fm ? fm.throttle : 0, ab: fm && fm.T.ab && fm.throttle > 0.96, speed: playing && fm ? fm.speed : 0, dead: !playing || !me.alive, stall: fm && fm.stalled && me.alive, firing: firing && playing, cockpit: camMode === 1 || renderer.xr.isPresenting });
  if (!window.__noRender) { if (composer && !renderer.xr.isPresenting) composer.render(dt); else renderer.render(scene, camera); }
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); if (composer) { composer.setSize(innerWidth, innerHeight); } });
window.__gnyc = { me, remotes, camera, scene, TYPES, NET, loop, keys, inp, bigBoom, respawn, aim, get world() { return world; }, get playing() { return playing; } };

// ---------------- Dokunmatik ----------------
setupTouch({ mouseMode, mouseDown: onMouseDown, aim: aimRotate, missile: fireMissile, bomb: dropBomb, flare: dropFlares, key: keyAction, menu: toMenu });
{ const d = document.createElement('div'); d.style.cssText = 'margin-top:14px;display:flex;gap:10px;justify-content:center';
  d.innerHTML = '<button id="respawnBtn" style="pointer-events:auto">YENİDEN DOĞ</button><button id="menuBtn" class="sec" style="pointer-events:auto">MENÜ</button>';
  $('crash').appendChild(d); $('respawnBtn').onclick = () => doRespawn(); $('menuBtn').onclick = () => toMenu(); }

// ---------------- Görevler (seviyeler) ----------------
let missionDef = null;
const mission = createMissions({
  scene, TYPES, world: () => world, me: () => me, Flight, loadModel, applyLivery, updateLivery, particles, bigBoom, nameSprite, animateModel, flash,
  beep: (f) => audio.beep(f, 0.12, 0.08), spawnBullet,
  spawnMissile: (p, v, tgt, bot) => { spawnMissile(p, v, tgt, false, bot); if (tgt === NET.myId) { missileWarn = 5; flash('⚠ FÜZE GELİYOR! L ile isot fişeği at'); } },
  playerId: () => NET.myId, killMe: (r) => { me.killer = null; die(r); },
  boomSound: (p) => { const d = camera.position.distanceTo(p); setTimeout(() => audio.boom(Math.min(1, 900 / (d + 300))), d / 343 * 1000); },
  onKill: (n) => feed(`<b style="color:#ffd36b">${esc(me.name)}</b> ✈ <b>${esc(n)}</b>`), onComplete: () => {},
  startMission: (d) => startMission(d), missionMenu: () => { toMenu(); openMissions(); },
});
function endMission() { if (missionDef) { mission.clear(); missionDef = null; } }
async function startMission(def) {
  endMission(); leaveNet();
  missionDef = def; selType = def.plane; selCat = TYPES[def.plane].cat;
  $('tod').value = def.tod; $('missions').classList.add('hidden');
  const cfgM = mission.start(def), sp = { ...cfgM.spawn };
  if (sp.alt !== undefined && !sp.ground) {
    sp.ground = false;
    if (sp.heading === undefined) { const f = (cfgM.rings && cfgM.rings[0] && cfgM.rings[0].p) || (cfgM.targets && cfgM.targets[0] && new THREE.Vector3(cfgM.targets[0].x, 0, cfgM.targets[0].z)) || (cfgM.bots && cfgM.bots[0] && cfgM.bots[0].p); sp.heading = f ? (Math.atan2(f.x - sp.x, -(f.z - sp.z)) * 180 / Math.PI + 360) % 360 : 0; }
  }
  await startGame(sp);
}
async function doRespawn() { if (missionDef) return startMission(missionDef); if (world.earth && me.spawn) { $('loading').classList.remove('hidden'); setLoad('ARAZİ YÜKLENİYOR…', 0.3); await world.prepare(me.spawn.x, me.spawn.z, me.spawn.alt || 300); $('loading').classList.add('hidden'); } respawn(); }
function openMissions() { renderMissionList($('mlist'), (d) => startMission(d)); $('missions').classList.remove('hidden'); }
$('mbtn').onclick = openMissions;
$('mclose').onclick = () => $('missions').classList.add('hidden');
function rankLine() { const r = rankOf(); $('rankline').innerHTML = `🎖️ <b>${r.name}</b> · ${prog.xp} XP · ★ ${Object.values(prog.stars).reduce((a, b) => a + b, 0)} / ${MISSIONS.length * 3}`; }
rankLine(); setInterval(rankLine, 3000);
window.__gnyc.mission = mission; window.__gnyc.startMission = startMission; window.__gnyc.MISSIONS = MISSIONS;

// ---------------- Kendi üssün ----------------
const bases = createBases({
  scene, TYPES, world: () => world, loadModel, applyLivery, updateLivery, liveryOf, nameSprite, particles,
  remotes: () => remotes, missionTargets: () => mission.targets(), me: () => me, camPos: () => camera.position,
  fireMissile: (o, v, tg) => { spawnMissile(o, v, tg, true); send({ t: 'shot', k: 'm', p: arr(o), v: arr(v), tg }); },
  fireBullet: (p, v, dmg) => { bullets.push({ p, v, life: 3, mine: true, dmg }); if (Math.random() < 0.25) send({ t: 'shot', k: 'g', p: arr(p), v: arr(v) }); },
  flash, feed, beep: () => audio.beep(880, 0.25, 0.08), fireAt: (p) => fires.push({ x: p.x, y: p.y, z: p.z, t: 30, s: 1 }),
  refill: () => { const T = TYPES[me.key], LO = loadoutOf(T, (missionDef && missionDef.load) || cfg(me.key).load); me.fm.hp = T.hp; me.ammo = T.ammo || 511; me.msl = LO.m; me.bombs = LO.b; me.nM = LO.nM; me.nB = LO.nB; me.flares = T.mil || T.missiles ? 30 : 0; updateStores(); },
});
function allSpawns() { const b = bases.spawnPoint(); return b ? [b, ...world.spawns] : world.spawns; }
let baseSent = 0;
function sendBase() { if (!NET.on || !bases.own || performance.now() - baseSent < 800) return; baseSent = performance.now(); send({ t: 'base', b: bases.own }); }
function openBase() { if (!world) return; openEditor(bases, { TYPES, world: () => world, playerName: () => $('pname').value, selType: () => selType,
  onSaved: () => { fillMenu(); baseSent = 0; sendBase(); }, flyFromBase: () => { $('menu').classList.add('hidden'); endMission(); startGame(bases.spawnPoint()); } }); }
$('basebtn').onclick = openBase;
{ const waitWorld = setInterval(() => { if (world) { clearInterval(waitWorld); if (!world.earth) bases.init(); fillMenu(); } }, 200); }
window.__gnyc.bases = bases; window.__gnyc.openBase = openBase;

// ---------------- Harita seçimi ----------------
$('mapsel').value = MAP;
$('mapsel').onchange = () => { const v = $('mapsel').value; location.search = v === 'nyc' ? '' : '?map=' + v; };
if (MAP !== 'nyc') {
  $('mbtn').style.display = 'none'; $('basebtn').style.display = 'none';
  $('mapnote').innerHTML = `Gerçek uydu görüntüsü ve gerçek dağ yükseklikleriyle ${MAPS[MAP].name} ve çevresi. Görevler ve üs kurma New York haritasında. <br><span style="opacity:.7">${EARTH_CREDIT}</span>`;
}
