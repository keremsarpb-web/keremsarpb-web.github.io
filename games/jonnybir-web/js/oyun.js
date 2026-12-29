import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Dunya, PIST, SINIR, giydir } from './dunya.js';
import { Iskelet, zombiPoz, jonnyPoz, adimBoyu, EL } from './karakter.js';
import { Ses } from './ses.js';

const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, R = Math.random;
const GUN_SN = 300, SON_GUN = 100, KAYIT = 'jonnybir-kayit-1';   // bir gün 5 dakika
const SILAH = {
  balta: { ad: 'Balta', hasar: 75, ara: .75 },
  tabanca: { ad: 'Tabanca', hasar: 34, ara: .22, sarjor: 12, sac: .012, tepme: .6, dol: 1.2, uc: [0, .017, .125] },
  pompali: { ad: 'Pompalı', hasar: 19, ara: .9, sarjor: 5, sac: .05, tepme: 1.5, tane: 9, dol: 2.1, uc: [0, .022, .57] },
  tufek: { ad: 'Tüfek', hasar: 30, ara: .105, sarjor: 30, sac: .02, tepme: .5, oto: true, dol: 1.8, uc: [0, .012, .59] },
  keskin: { ad: 'Keskin nişancı', hasar: 190, ara: 1.4, sarjor: 5, sac: .002, tepme: 2, dol: 2.4, uc: [0, .016, .87] },
};
const TUR = {
  yuruyen: { can: 90, hiz: 1.15, hasar: 12, gun: 1, w: 10 }, surunen: { can: 65, hiz: .85, hasar: 10, gun: 2, w: 3 }, kosucu: { can: 60, hiz: 4, hasar: 11, gun: 4, w: 4 },
  sisman: { can: 260, hiz: .85, hasar: 24, gun: 8, w: 2.5 }, zirhli: { can: 330, hiz: 1, hasar: 26, gun: 50, w: 2.5, zirh: .3 },
};
// ---------- görüntü
const rn = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); document.body.prepend(rn.domElement);
rn.shadowMap.enabled = true; rn.shadowMap.type = THREE.PCFSoftShadowMap; rn.toneMapping = THREE.ACESFilmicToneMapping; rn.toneMappingExposure = 1.05;
const sahne = new THREE.Scene(), kam = new THREE.PerspectiveCamera(58, 1, .06, 420), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), bes = new EffectComposer(rn, rt), parlak = new UnrealBloomPass(new THREE.Vector2(256, 256), .28, .6, .9);
const film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, yara: { value: 0 }, gece: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float t,yara,gece;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.545);}void main(){vec2 d=u-.5;float r=dot(d,d);vec2 k=d*r*(.006+yara*.03);vec3 c=vec3(texture2D(tDiffuse,u-k).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u+k).b);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.8-yara*.5);c=mix(c*vec3(.93,1.,1.05),c*vec3(1.05,1.,.94),smoothstep(.1,.7,l));c+=(h(u*900.)-.5)*(.028+gece*.012);c*=1.-smoothstep(.12,.62,r)*.75;gl_FragColor=vec4(c,1.);}' });
bes.addPass(new RenderPass(sahne, kam)); bes.addPass(parlak); bes.addPass(new OutputPass()); bes.addPass(film);
let iyi = localStorage.getItem('jonnybir-kalite') !== 'hizli', olcek = 1, kareT = 0, kareN = 0, kareNo = 0;   // olcek: otomatik çözünürlük
function boy() { const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio, iyi ? 1.25 : .75) * olcek; rt.samples = 0; for (const h of [bes.renderTarget1, bes.renderTarget2]) { const m = iyi && olcek > .8 ? 4 : 0; if (h.samples !== m) { h.samples = m; h.dispose(); } } rn.setPixelRatio(p); rn.setSize(w, h); bes.setPixelRatio(p); bes.setSize(w, h); kam.aspect = w / h; kam.updateProjectionMatrix(); $('kalite').textContent = 'Görüntü: ' + (iyi ? 'Otomatik' : 'Hızlı'); }
addEventListener('resize', boy); boy(); $('kalite').onclick = () => { iyi = !iyi; olcek = 1; localStorage.setItem('jonnybir-kalite', iyi ? 'guzel' : 'hizli'); boy(); kaliteUygula(); };
const fener = new THREE.SpotLight(0xffeccb, 0, 42, .42, .55, 1.5); fener.castShadow = true; fener.shadow.mapSize.set(1024, 1024); fener.shadow.camera.near = .3; fener.shadow.bias = -.0006; sahne.add(fener, fener.target);
const namlu = new THREE.PointLight(0xffb258, 0, 16, 1.6); sahne.add(namlu);

// ---------- durum
const G = {}, zombi = [], tus = {}, S = { mod: 'yukle' }; let D, J, silahM = {}, esyaG;
const O = { p: V(), hiz: V(), yaw: 0, pitch: 0, don: 0, faz: 0, nisan: 0, tepme: 0, vurus: 0, kaldir: 0, dolT: 0, ates: 0, nefes: 100, model: null, silah: 'yok', egim: 0, yon: 1, doldur: 0, sars: 0, fener: false };
const yeniKayit = () => ({ gun: 1, can: 100, silah: {}, yedek: {}, bandaj: 1, kit: 0, el: 'yok', p: null, dolap: [], leş: 0, gordu: {} });
let K = yeniKayit(), t = 0, sn = 0, dogT = 0, akT = 0, akH = -1, kalpT = 0, etkin = null, araT = 0, basili = false, ilkAtes = false, geldi = false;
const kaydet = () => { K.p = [O.p.x, O.p.z]; K.dolap = D.dolap.map(d => d.gun); localStorage.setItem(KAYIT, JSON.stringify(K)); };

const yukleyici = new GLTFLoader(), DOSYA = ['jonnybir', ...Object.keys(TUR), 'ev_a', 'ev_b', 'helikopter', 'esyalar'];
let n = 0; Promise.all(DOSYA.map(d => yukleyici.loadAsync(`model/${d}.glb`).then(g => { G[d] = g; $('yuk').textContent = `Yükleniyor… %${Math.round(++n / DOSYA.length * 100)}`; }))).then(kur).catch(e => { $('yuk').textContent = 'Yüklenemedi, sayfayı yenile. (' + e.message + ')'; console.error(e); });

// saç: her kart bir tutam; doku kodla çizilir (soldaki şerit tek teller, kaş ve kirpik için)
let sacDoku;
function sacMal(renk) {
  if (!sacDoku) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 64, 256);
    for (let k = 1; k < 4; k++) for (let i = 0; i < (k === 3 ? 13 : 52); i++) { const a = k * 128 + 10 + R() * 108, b = k * 128 + 64 + (a - k * 128 - 64) * (.55 + R() * .5) + (R() - .5) * 18, u = 256 * (i < 4 ? .97 : .42 + R() * .5), l = 110 + R() * 140 | 0; const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, `rgb(${l * .45 | 0},${l * .45 | 0},${l * .45 | 0})`); g.addColorStop(1, `rgb(${l},${l},${l})`); x.strokeStyle = g; x.lineWidth = 1.6 + R() * 2.4; x.beginPath(); x.moveTo(a, -4); x.quadraticCurveTo(a + (R() - .5) * 14, u * .5, b, u); x.stroke(); }
    sacDoku = new THREE.CanvasTexture(c); sacDoku.colorSpace = THREE.SRGBColorSpace; sacDoku.flipY = false; sacDoku.anisotropy = 8;
  }
  const m = new THREE.MeshStandardMaterial({ map: sacDoku, color: renk, alphaTest: .4, side: THREE.DoubleSide, roughness: .58, envMapIntensity: .55 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); }; return m;
}
// göz kırpma: üst kapağı göz küresinin üstünden aşağı süren hedef şekil
function kirpHazirla(o) {
  const p = o.geometry.attributes.position, d = new Float32Array(p.count * 3), S = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  for (let i = 0; i < p.count; i++) for (const y of [1, -1]) {
    const vx = p.getX(i) - y * .0329, vy = p.getY(i) - 1.5737, vz = p.getZ(i) - .1222, u = Math.hypot(vx, vy, vz); if (u > .024 || u < .01212 || vz < 0) continue;
    const an = Math.atan2(vy, vz) * 57.2958, r = Math.hypot(vy, vz), w = S(.024, .017, u) * Math.exp(-((Math.abs(vx) / .0128) ** 4)), k = an > -8 ? -30 * clamp(1 - (an - 11) / 42, 0, 1) : 5 * clamp(1 - (-25 - an) / 30, 0, 1), a = (an + k * w) / 57.2958;
    d[i * 3 + 1] = r * Math.sin(a) - vy; d[i * 3 + 2] = r * Math.cos(a) - vz;
  }
  o.geometry.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; o.geometry.morphTargetsRelative = true; o.updateMorphTargets();
}
function kur() {
  D = new Dunya(sahne, G); giydir(G.esyalar.scene, D.M, true);
  const pm = new THREE.PMREMGenerator(rn), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(mix(vec3(.16,.14,.12),mix(vec3(.62,.64,.64),vec3(.3,.36,.42),max(y,0.)),smoothstep(-.1,.1,y)),1.);}' }))); sahne.environment = pm.fromScene(es).texture;
  for (const x of ['jonnybir', ...Object.keys(TUR)]) G[x].scene.traverse(o => { if (o.isMesh) { o.material.side = THREE.DoubleSide; if (o.material.map) o.material.map.anisotropy = 8; o.material.metalness = 0; if (x === 'zirhli') o.material.envMapIntensity = 1.4; if (!o.material.map) o.material = sacMal(x === 'jonnybir' ? 0xa8754e : 0x3d342b); else if (x === 'jonnybir') kirpHazirla(o); } });
  J = new Iskelet(G.jonnybir); { const m = []; J.obj.traverse(o => { if (o.morphTargetInfluences?.length) m.push(o); }); J.goz = k => { for (const o of m) o.morphTargetInfluences[0] = k; }; } J.grup = new THREE.Group(); J.grup.add(J.obj); sahne.add(J.grup);
  for (const s in SILAH) { const m = G.esyalar.scene.getObjectByName(s); m.position.set(0, 0, 0); m.quaternion.identity(); const g = new THREE.Group(); g.add(m.clone()); g.visible = false; g.traverse(o => { o.frustumCulled = false; }); J.grup.add(g); silahM[s] = g; }
  esyaG = new THREE.Group(); sahne.add(esyaG); kaliteUygula(); etkiKur(); D.zaman(.52, V(-52, 0, -4), 0);
  S.mod = 'menu'; $('yuk').textContent = 'Kasabada kimse kalmadı. Silahını bul, evleri ara ve 100. günün şafağına kadar hayatta kal.'; $('yeni').disabled = false; $('devam').classList.toggle('gizli', !localStorage.getItem(KAYIT)); O.p.set(-52, 0, -7.6); O.yaw = O.don = .35; requestAnimationFrame(dongu);
}
function kaliteUygula() { if (!D) return; D.gunes.shadow.mapSize.setScalar(iyi ? 2048 : 1024); D.gunes.shadow.map?.dispose(); D.gunes.shadow.map = null; D.otlar.count = iyi ? 9000 : 3500; fener.castShadow = iyi; parlak.enabled = iyi; }

// ---------- etkiler: kan, duman, namlu alevi, yerdeki lekeler
let par, parI = 0, leke, lekeI = 0, alev; const PN = 500, parca = [];
function etkiKur() {
  par = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), new THREE.MeshStandardMaterial({ roughness: .35 }), PN); par.frustumCulled = false; const m = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < PN; i++) { par.setMatrixAt(i, m); par.setColorAt(i, new THREE.Color(0x3a0402)); parca.push({ o: 0, p: V(), v: V(), s: 0 }); } sahne.add(par);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const a = R() * 7, d = R() ** 2 * 115, r = 3 + R() * (d < 50 ? 30 : 8); x.beginPath(); x.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r * (1 + R()), r, a, 0, 7); x.fill(); }
  const tx = new THREE.CanvasTexture(c); leke = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c0201, alphaMap: tx, transparent: true, roughness: .55, envMapIntensity: .25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 140); leke.frustumCulled = false; for (let i = 0; i < 140; i++) leke.setMatrixAt(i, m); sahne.add(leke);
  const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const y = c2.getContext('2d'), g = y.createRadialGradient(64, 64, 0, 64, 64, 60); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffd58a'); g.addColorStop(1, '#ff7a1000'); y.fillStyle = g; for (let i = 0; i < 9; i++) { y.save(); y.translate(64, 64); y.rotate(i * .7); y.scale(1, .22 + R() * .3); y.translate(-64, -64); y.fillRect(0, 0, 128, 128); y.restore(); } alev = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c2), blending: THREE.AdditiveBlending, depthWrite: false })); alev.visible = false; sahne.add(alev);
}
const parcaAt = (p, y, n, renk, hiz = 3, b = .016) => { const c = new THREE.Color(renk); while (n--) { const q = parca[parI]; q.o = .5 + R() * .5; q.p.copy(p); q.v.copy(y).multiplyScalar(hiz * R()).add(V((R() - .5) * hiz, R() * hiz * .7, (R() - .5) * hiz)); q.s = b * (.5 + R() * 1.3); par.setColorAt(parI, c); parI = (parI + 1) % PN; } par.instanceColor.needsUpdate = true; };
const lekeAt = (p, s) => { leke.setMatrixAt(lekeI, new THREE.Matrix4().compose(V(p.x, D.icerde(p) >= 0 ? .075 : .03, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R() * 7, 0)), V(s, 1, s))); lekeI = (lekeI + 1) % 140; leke.instanceMatrix.needsUpdate = true; };
function etkiler(dt) { const m = new THREE.Matrix4(); parca.forEach((q, i) => { if (q.o <= 0) return; q.o -= dt; q.v.y -= 11 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .02) q.o = 0; const s = q.o > 0 ? q.s : 0; par.setMatrixAt(i, m.makeScale(s, s, s).setPosition(q.p)); }); par.instanceMatrix.needsUpdate = true; namlu.intensity = Math.max(0, namlu.intensity - dt * 1100); if (namlu.intensity < 20) alev.visible = false; }

// ---------- zombiler
const havuz = {};
function zombiEkle(tip, x, z) {
  const r = (havuz[tip] ||= []).pop() || new Iskelet(G[tip]); if (!r.grup) { r.grup = new THREE.Group(); r.grup.add(r.obj); }
  const T = TUR[tip], o = { r, tip, T, p: V(x, 0, z), can: T.can * (1 + Math.min(K.gun, 60) * .006), faz: R() * 7, tohum: R() * 99, hiz: T.hiz * (.85 + R() * .35) * (1 + K.gun * .002), saldiri: 0, vurdu: 0, sarsil: 0, hareket: 0, don: R() * 7, ol: 0, ses: 2 + R() * 6, uyar: S.gece > .5 || R() < .3, bekle: 0, boy: .95 + R() * .12, y: V() };
  r.grup.scale.setScalar(o.boy); r.grup.rotation.set(0, o.don, 0); r.grup.position.copy(o.p); r.grup.visible = true; sahne.add(r.grup); zombi.push(o); return o;
}
const cikar = i => { const z = zombi[i]; sahne.remove(z.r.grup); havuz[z.tip].push(z.r); zombi.splice(i, 1); };
function turSec() { const l = Object.entries(TUR).filter(([, v]) => K.gun >= v.gun); let r = R() * l.reduce((a, [, v]) => a + v.w, 0); for (const [k, v] of l) if ((r -= v.w) <= 0) return k; return 'yuruyen'; }
function dogur() { for (let i = 0; i < 12; i++) { const a = R() * 7, d = 27 + R() * 22, x = O.p.x + Math.cos(a) * d, z = O.p.z + Math.sin(a) * d; if (Math.abs(x) > SINIR - 2 || Math.abs(z) > SINIR - 2 || D.dolu[D.hucre({ x, z })] || D.icerde({ x, z }) >= 0) continue; const on = (x - O.p.x) * Math.sin(O.yaw) + (z - O.p.z) * Math.cos(O.yaw); if (on > d * .6 && d < 38) continue; return zombiEkle(turSec(), x, z); } }
const kafaYer = (z, o = V()) => z.r.yer('kafa', .09, o).applyMatrix4(z.r.grup.matrixWorld), govdeYer = (z, o = V()) => z.r.yer('gogus', .05, o).applyMatrix4(z.r.grup.matrixWorld);
function yarala(z, h, kafa, y, yer) { if (z.ol) return; if (z.T.zirh && !kafa) { h *= z.T.zirh; parcaAt(yer, y.clone().negate(), 6, 0xffc46a, 4, .008); } else parcaAt(yer, y, kafa ? 26 : 13, 0x4a0503, kafa ? 4 : 3); z.can -= h * (kafa ? 3.5 : 1); z.sarsil = 1; z.uyar = true; Ses.et(); lekeAt(z.p.clone().addScaledVector(y, .5 + R()), .5 + R() * .7); if (z.can <= 0) { z.ol = .001; z.dusY = y.clone(); K.leş++; lekeAt(z.p, 1.5 + R()); } }
const _y = V(), _k = V();
function zombiler(dt, dondur) {
  let yakin = 99;
  for (let i = zombi.length - 1; i >= 0; i--) {
    const z = zombi[i], g = z.r.grup;
    if (z.ol) { z.ol += dt; const k = clamp((z.ol - .16) / .72, 0, 1), e = k * k * (1.6 - .6 * k); if (z.tip !== 'surunen') { z.r.grup.rotation.set(0, z.don, 0); const geri = Math.sin(z.don) * z.dusY.x + Math.cos(z.don) * z.dusY.z < 0 ? -1 : 1; g.rotateX(geri * e * 1.5); g.position.y = e * .13; } z.sarsil = 0; if (z.ol < 1.2) { z.saldiri = 0; z.hareket *= .9; zombiPoz(z.r, sn, z.faz + e * 1.4, z); } if (z.ol > 14) g.position.y -= dt * .25; if (z.ol > 17) cikar(i); continue; }
    if (dondur && !z.oyuncu) { zombiPoz(z.r, sn, z.faz, z); continue; }
    const dx = O.p.x - z.p.x, dz = O.p.z - z.p.z, d = Math.hypot(dx, dz); yakin = Math.min(yakin, d); if (d > 75 && !z.oyuncu) { cikar(i); continue; }
    if (!z.uyar && (d < (O.fener ? 24 : 15) || (O.hiz.length() > 4 && d < 26))) z.uyar = true;
    z.sarsil = Math.max(0, z.sarsil - dt * 3); z.bekle -= dt; let hz = 0; const erim = z.tip === 'surunen' ? 1.25 : 1.15;
    if (z.oyuncu) { _y.set(Math.sin(z.don), 0, Math.cos(z.don)); hz = z.hiz * (z.oyuncu === 2 ? 0 : 1); }
    else if (z.uyar) { if (d < 1.6 || !D.yon(z.p, _y)) _y.set(dx / d, 0, dz / d); if (d > erim) hz = z.hiz; } else { if (z.bekle < 0) { z.bekle = 3 + R() * 5; z.y.set(R() - .5, 0, R() - .5).normalize(); } _y.copy(z.y); hz = z.hiz * .35; }
    if (z.saldiri > 0) { z.saldiri = Math.max(0, z.saldiri - dt * 1.35); hz *= .15; if (!z.vurdu && z.saldiri < .55) { z.vurdu = 1; if (d < erim + .45 && S.mod === 'oyun') hasarAl(z.T.hasar * (1 + K.gun * .004), dx / d, dz / d); } } else if (z.uyar && d < erim && !z.oyuncu && z.bekle < 0) { z.saldiri = 1; z.vurdu = 0; z.bekle = 1.5; Ses.hirla(.5, 0, z.tip); }
    hz *= 1 - z.sarsil * .85; for (const q of zombi) if (q !== z && !q.ol) { const a = z.p.x - q.p.x, b = z.p.z - q.p.z, m = a * a + b * b; if (m < .36 && m > 1e-5) { const l = Math.sqrt(m); z.p.x += a / l * (.6 - l) * .3; z.p.z += b / l * (.6 - l) * .3; } }
    z.p.x += _y.x * hz * dt; z.p.z += _y.z * hz * dt; D.it(z.p, .22); const ha = d < 2 && !z.oyuncu && z.uyar ? Math.atan2(dx, dz) : Math.atan2(_y.x, _y.z); z.don += Math.atan2(Math.sin(ha - z.don), Math.cos(ha - z.don)) * Math.min(1, dt * 5);
    z.hareket = damp(z.hareket, Math.min(1, hz / z.T.hiz), 6, dt); z.faz += dt * hz * 6.2832 / (adimBoyu(hz) * (z.tip === 'kosucu' ? 1 : .8)); g.position.copy(z.p); g.rotation.set(0, z.don, 0); g.updateMatrixWorld(true); const s = z.saldiri; const sv = z.saldiri; z.saldiri = Math.sin(clamp((1 - s) * 1.0, 0, 1) * Math.PI) * (s > 0 ? 1 : 0); zombiPoz(z.r, sn, z.faz, z); z.saldiri = sv;
    if ((z.ses -= dt) < 0 && d < 34) { z.ses = 3 + R() * 7; const a = Math.atan2(dx, dz) - O.yaw; Ses.hirla(.55 * Math.min(1, 5 / (d + 1.5)), Math.sin(a) * .8, z.tip); }
  }
  return yakin;
}

// ---------- oyuncu
const eldeki = () => SILAH[K.el];
function silahSec(s) { if (!K.silah[s] && s !== 'yok') return; K.el = s; O.dolT = 0; for (const k in silahM) silahM[k].visible = k === s; O.model = silahM[s] || null; O.silah = s; arayuz(); }
function hasarAl(h, x, z) { K.can -= h; O.sars = Math.min(1.4, O.sars + .8); $('kan').style.opacity = 1; O.hiz.x += x * 3; O.hiz.z += z * 3; Ses.aci(); if (K.can <= 0) olum(); arayuz(); }
function olum() { K.can = 0; S.mod = 'son'; document.exitPointerLock?.(); Ses.gerilim(0); setTimeout(() => { $('hud').classList.add('gizli'); $('sonb').textContent = 'ÖLDÜN'; $('sony').textContent = `${K.gun}. günde sürüye yenildin. Öldürdüğün zombi: ${K.leş}.`; $('tekrar').classList.remove('gizli'); $('son').classList.remove('gizli'); }, 1700); }
function doldur() { const s = eldeki(); if (!s?.sarjor || O.dolT > 0 || K.silah[K.el].m >= s.sarjor) return; if (!K.yedek[K.el]) { haber('Mermi yok, evleri ara'); return; } O.dolT = s.dol; Ses.doldur(); }
const _o = V(), _d = V(), _h = V(), _m = V();
function atesEt() {
  const s = eldeki(); if (O.ates > 0 || O.dolT > 0) return;
  if (!s?.sarjor) { O.ates = s ? s.ara : .6; O.vurus = 1; Ses.savur(); const h = s ? s.hasar : 22; setTimeout(() => { if (S.mod !== 'oyun') return; let n = 0; _d.set(Math.sin(O.yaw), 0, Math.cos(O.yaw)); for (const z of zombi) { if (z.ol || n > 1) continue; const dx = z.p.x - O.p.x, dz = z.p.z - O.p.z, d = Math.hypot(dx, dz); if (d < 1.95 && (dx * _d.x + dz * _d.z) / d > .45) { yarala(z, h, s && O.pitch > -.35 && R() < .35, _d.clone(), govdeYer(z)); z.p.addScaledVector(_d, s ? .25 : .5); n++; } } if (n) O.sars += .25; }, 210); return; }
  const k = K.silah[K.el]; if (k.m <= 0) { O.ates = .3; Ses.bos(); doldur(); return; } k.m--; O.ates = s.ara; O.tepme = 1; ilkAtes = true; Ses.ates(K.el);
  kam.getWorldPosition(_o); const uc = V(...s.uc).applyMatrix4(O.model.matrixWorld); namlu.position.copy(uc); namlu.intensity = 90; alev.position.copy(uc); alev.material.rotation = R() * 7; alev.scale.setScalar(K.el === 'tabanca' ? .3 : .55); alev.visible = true;
  for (let i = 0; i < (s.tane || 1); i++) {
    const sp = s.sac * (s.tane ? 1 : O.nisan > .6 ? .35 : 1.6) + O.hiz.length() * .003; kam.getWorldDirection(_d); _d.x += (R() - .5) * 2 * sp; _d.y += (R() - .5) * 2 * sp; _d.z += (R() - .5) * 2 * sp; _d.normalize();
    let kalan = K.el === 'keskin' ? 3 : 1; const bas = Math.max(0, _d.dot(_m.copy(O.p).sub(_o).setY(0))), v = []; const dv = D.isin(_o, _d, 120), dy = _d.y < 0 ? (_o.y - .03) / -_d.y : 999;
    for (const z of zombi) { if (z.ol) continue; const kf = (c, r) => { _m.copy(c).sub(_o); const b = _m.dot(_d), q = _m.lengthSq() - b * b; return b > bas - .3 && q < r * r ? b - Math.sqrt(r * r - q) : 1e9; }; const a = kf(kafaYer(z, _h), .155), b = Math.min(kf(govdeYer(z, _h), z.tip === 'sisman' ? .38 : .27), kf(z.r.yer('kalca', .02, _h).applyMatrix4(z.r.grup.matrixWorld), z.tip === 'sisman' ? .4 : .24), kf(z.r.yer('baldir_L', .12, _h).applyMatrix4(z.r.grup.matrixWorld), .15), kf(z.r.yer('baldir_R', .12, _h).applyMatrix4(z.r.grup.matrixWorld), .15)); const m = Math.min(a, b); if (m < dv) v.push([m, z, a <= b + .12]); }
    v.sort((a, b) => a[0] - b[0]); for (const [m, z, kafa] of v) { if (!kalan--) break; const dus = s.tane ? clamp(1.25 - m / 22, .15, 1) : 1; yarala(z, s.hasar * dus, kafa, _d.clone().setY(0).normalize(), _o.clone().addScaledVector(_d, m)); $('vur').style.opacity = 1; $('vur').style.filter = kafa ? 'drop-shadow(0 0 3px red) sepia(1) saturate(9) hue-rotate(-40deg)' : ''; }
    if (!v.length && Math.min(dv, dy) < 110) parcaAt(_o.clone().addScaledVector(_d, Math.min(dv, dy) - .03), _d.clone().negate(), 6, 0x8b8272, 2.2, .011);
  }
  O.pitch += s.tepme * .011; O.yaw += (R() - .5) * s.tepme * .009; O.sars += s.tepme * .12; for (const z of zombi) if (z.p.distanceToSquared(O.p) < 2000) z.uyar = true; arayuz();
}
function bandaj() { if (K.can >= 100 || S.mod !== 'oyun') return; if (K.bandaj) { K.bandaj--; K.can = Math.min(100, K.can + 40); } else if (K.kit) { K.kit--; K.can = 100; } else return haber('Bandaj yok, evleri ara'); Ses.bandaj(); haber('Yaranı sardın'); arayuz(); }
function yagmala(i) {
  const d = D.dolap[i]; d.gun = K.gun + 3; esyaTazele(); Ses.ac_dolap(); const al = [], ver = (s, n) => { K.yedek[s] = (K.yedek[s] || 0) + n; al.push(`${n} ${SILAH[s].ad.toLocaleLowerCase('tr')} mermisi`); };
  const eksik = [['balta', 1], ['tabanca', 1], ['pompali', 3], ['tufek', 7], ['keskin', 12]].filter(([s, g]) => !K.silah[s] && K.gun >= g).map(a => a[0]);
  if (eksik.length && (K.gun === 1 || R() < .35)) { const s = eksik[0]; K.silah[s] = { m: SILAH[s].sarjor || 0 }; al.push(SILAH[s].ad); silahSec(s); if (SILAH[s].sarjor) ver(s, SILAH[s].sarjor * 2); }
  for (const s in K.silah) if (SILAH[s].sarjor && R() < .62) ver(s, Math.ceil(SILAH[s].sarjor * (.6 + R() * .9)));
  if (R() < .5) { K.bandaj++; al.push('bandaj'); } if (R() < .1) { K.kit++; al.push('ilk yardım çantası'); } if (!al.length) { K.bandaj++; al.push('bandaj'); }
  Ses.bul(); haber('Buldun: ' + al.join(', ')); O.kaldir = 1; arayuz();
}
function esyaTazele() { esyaG.clear(); D.dolap.forEach((d, i) => { if (d.gun > K.gun) return; const m = G.esyalar.scene.getObjectByName(['mermi', 'bandaj', 'cta'][(i * 7 + K.gun) % 3]).clone(); m.position.copy(d.yer); m.rotation.y = i * 1.7; esyaG.add(m); }); }

// ---------- arayüz
let habT; const haber = (y, s = 3.2) => { $('hab').textContent = y; $('hab').style.opacity = 1; clearTimeout(habT); habT = setTimeout(() => $('hab').style.opacity = 0, s * 1000); };
function arayuz() { $('gun').textContent = `${K.gun}. GÜN`; $('cant').textContent = `Can ${Math.ceil(Math.max(0, K.can))}`; $('canb').style.width = K.can + '%'; const s = eldeki(), l = Object.keys(SILAH).map((k, i) => K.silah[k] ? (k === K.el ? `<b>${i + 1} ${SILAH[k].ad}</b>` : `${i + 1} ${SILAH[k].ad}`) : '').filter(Boolean).join(' · '); $('mer').innerHTML = (s?.sarjor ? `${K.silah[K.el].m} <small>/ ${K.yedek[K.el] || 0}</small>` : s ? s.ad : 'Yumruk') + `<div class="v">${l}</div><div>Bandaj ${K.bandaj} · Çanta ${K.kit}</div>`; }
const goster = (m) => { for (const i of ['menu', 'dur', 'son']) $(i).classList.toggle('gizli', i !== m); $('hud').classList.toggle('gizli', !!m || S.mod === 'sine'); };
const kilit = () => { try { rn.domElement.requestPointerLock()?.catch?.(() => {}); } catch {} };

// ---------- ara sahneler (hepsi geçilebilir)
let SN = null;
function oynat(cekim, bitti) { SN = { cekim, i: -1, t: 0, bitti, bas: 0 }; S.mod = 'sine'; goster(null); $('sine').classList.add('sine'); $('gecw').classList.remove('gizli'); tus.Space = false; sonraki(); }
function sonraki() { const s = SN; s.i++; s.t = 0; const c = s.cekim[s.i]; if (!c) return bitir(); c.basla?.(); $('b2').textContent = c.yazi; if (c.karart) $('siyah').style.opacity = 1; s.siyah = c.karart ? 1 : 0; }
function bitir() { const b = SN.bitti; SN = null; $('sine').classList.remove('sine'); $('gecw').classList.add('gizli'); $('b2').textContent = ''; $('siyah').style.opacity = 0; O.kaldir = 0; S.mod = 'oyun'; goster(null); b?.(); }
function sineAdim(dt) { const s = SN, c = s.cekim[s.i]; s.t += dt; s.bas = tus.Space ? s.bas + dt : 0; $('gecw').lastElementChild.style.width = clamp(s.bas / .8, 0, 1) * 100 + '%'; if (s.bas >= .8) return bitir(); const k0 = clamp(s.t / c.sure, 0, 1), k = k0 * k0 * (3 - 2 * k0), u = (a) => c.o.localToWorld(a.clone()); s.siyah = Math.max(0, s.siyah - dt * .8); $('siyah').style.opacity = s.siyah; kam.position.lerpVectors(u(c.k0), u(c.k1), k); const q = .012 + (c.sars || 0); kam.position.x += Math.sin(s.t * 7.3) * q; kam.position.y += Math.sin(s.t * 9.1) * q; kam.lookAt(V().lerpVectors(u(c.b0), u(c.b1), k)); kam.fov = c.f0 + (c.f1 - c.f0) * k; kam.updateProjectionMatrix(); c.her?.(k, s.t); if (s.t >= c.sure) sonraki(); }
const C = (o, k0, k1, b0, b1, sure, f0, f1, yazi, ek = {}) => ({ o, k0: V(...k0), k1: V(...k1), b0: V(...b0), b1: V(...b1), sure, f0, f1, yazi, ...ek });
const yerles = (o, x, z) => { O.p.copy(o.localToWorld(V(x, 0, z))).setY(0); const d = o.getWorldDirection(V()); O.yaw = O.don = Math.atan2(d.x, d.z); O.pitch = 0; O.hiz.set(0, 0, 0); };
function acilis() { const o = D.ev[0].kapi; t = .1; yerles(o, 0, -2.2); oynat([C(o, [-14, 9, 26], [-6, 4, 15], [0, 2, 0], [0, 1.6, 0], 6.5, 48, 38, 'Salgının birinci günü. Kasabada kimse kalmadı.', { karart: 1 }), C(o, [.75, 1.5, -.9], [.42, 1.57, -1.25], [0, 1.52, -2.2], [0, 1.56, -2.2], 5.5, 40, 32, 'Telsiz: Beni duyan var mı? Kurtarma uçuşu 100. günün şafağında.', { basla: () => Ses.telsiz() }), C(o, [.55, 1.75, -3.7], [.4, 1.72, -3.2], [-.1, 1.4, 4], [-.1, 1.4, 12], 5, 50, 44, 'Jonnybir: Yüz gün… Önce bir silah bulmam lazım.')], () => { haber('Evdeki dolapları ara (E)', 6); }); }
function ilkSuru() { let e = D.ev[0]; for (const q of D.ev) if (Math.hypot(q.x - O.p.x, q.z - O.p.z) < Math.hypot(e.x - O.p.x, e.z - O.p.z)) e = q; const o = e.kapi; yerles(o, 0, -.9); while (zombi.length) cikar(0); const yon = O.yaw + Math.PI; const l = [-2.4, -1.1, .2, 1.4, 2.6, -.4, .9].map((x, i) => { const p = o.localToWorld(V(x * 1.25, 0, 15 + (i % 3) * 2.1)), z = zombiEkle(i === 4 ? 'kosucu' : 'yuruyen', p.x, p.z); if (i === 4) z.hiz = 1.2; z.oyuncu = 1; z.don = yon; return z; }); oynat([C(o, [2.3, .3, 4.4], [1.2, .35, 4.4], [0, 1, 14], [0, 1.1, 10], 4.5, 42, 34, 'Işık söndüğünde geldiler.', { karart: 1, basla: () => { Ses.ani(); l.forEach((z, i) => setTimeout(() => Ses.hirla(.5, i / 4 - .8, z.tip), 500 + i * 420)); } }), C(o, [-.75, 1.6, .7], [-.5, 1.62, .45], [0, 1.45, -.9], [0, 1.52, -.9], 3.5, 46, 36, 'Jonnybir: Sakin ol. Nişan al. Nefes ver.', { sars: .008, basla: () => Ses.kalp(.6) })], () => { l.forEach(z => { z.oyuncu = 0; z.uyar = true; if (z.tip === 'kosucu') z.hiz = 3.6; }); haber('Şafağa kadar dayan', 5); }); }
function zirhliSahne() { const o = new THREE.Object3D(), y = V(Math.sin(O.yaw), 0, Math.cos(O.yaw)); let u = 13; while (u > 4 && D.dolu[D.hucre(O.p.clone().addScaledVector(y, u))]) u -= .5; o.position.copy(O.p).addScaledVector(y, u); o.rotation.y = O.yaw + Math.PI; o.updateMatrixWorld(true); const z = zombiEkle('zirhli', o.position.x, o.position.z); z.don = o.rotation.y; z.oyuncu = 2; oynat([C(o, [.7, .15, 1.8], [.35, .2, 2.4], [0, .15, 0], [0, .5, .2], 3.4, 40, 40, '50. gün.', { karart: 1, sars: .02, basla: () => { Ses.ani(); for (let i = 0; i < 4; i++) setTimeout(() => { Ses.ton(60, 28, .4, .8); Ses.patla(300, 60, .3, .5); }, i * 800); } }), C(o, [.1, .6, 3.2], [.12, 1.72, 1.35], [0, 1, 0], [0, 1.56, 0], 4.6, 42, 32, 'Jonnybir: Bunun zırhı var… Yüzüne nişan almalıyım.', { basla: () => Ses.hirla(.9, 0, 'zirhli') })], () => { z.oyuncu = 0; z.uyar = true; }); }
function final() { const o = new THREE.Object3D(); o.position.copy(PIST); o.updateMatrixWorld(true); while (zombi.length) cikar(0); for (let i = 0; i < 9; i++) { const z = zombiEkle(['yuruyen', 'kosucu', 'sisman'][i % 3], PIST.x - 12 + i * 1.6, PIST.z + 21 + (i % 3) * 2); z.don = Math.PI; z.oyuncu = 1; z.hiz = 1; } O.p.set(PIST.x - 1.9, 0, PIST.z + .2); O.don = Math.PI / 2; const h = D.heli; silahSec('yok'); Ses.umut(); oynat([C(o, [15, 2, 19], [11, 2.4, 14], [0, 3.5, 0], [0, 1.8, 0], 6, 36, 44, '100. gün. Şafak.', { karart: 1 }), C(o, [-5.6, 1.35, 3.4], [-4.1, 1.55, 2.3], [-1.6, 1.4, 0], [-1.4, 1.5, 0], 5, 44, 38, 'Pilot: Elini ver! Hemen!', { sars: .02, her: k => { O.p.x = PIST.x - 1.9 + k * .7; O.hizS = .4; O.kaldir = k; } }), C(o, [13, 1.5, 17], [17, 10, 26], [0, 3, 0], [-16, 25, -34], 9, 44, 56, 'Jonnybir: Yüzüncü şafak… Başardım.', { basla: () => { J.grup.visible = false; }, her: k => { const e = k * k; h.position.set(PIST.x - 16 * e, e * 26, PIST.z - 34 * e); h.rotation.set(.25 * k, 0, .1 * k); Ses.heli(1 - k * .8); } })], () => { S.mod = 'son'; Ses.heli(0); document.exitPointerLock?.(); localStorage.removeItem(KAYIT); $('sonb').textContent = 'KURTULDUN'; $('sony').textContent = `100 gün dayandın ve ${K.leş} zombi öldürdün. Kasaba geride kaldı.`; $('tekrar').classList.add('gizli'); goster('son'); $('son').classList.remove('gizli'); $('hud').classList.add('gizli'); }); }

// ---------- akış
function basla(yeni) {
  Ses.ac(); while (zombi.length) cikar(0); K = yeni ? yeniKayit() : { ...yeniKayit(), ...JSON.parse(localStorage.getItem(KAYIT)) }; D.dolap.forEach((d, i) => { d.gun = K.dolap[i] || 0; }); t = 0; geldi = false; D.heli.visible = false; J.grup.visible = true; O.nefes = 100; O.pitch = 0; O.fener = false; Ses.heli(0); silahSec(K.el); esyaTazele(); $('siyah').style.opacity = 0; kilit();
  if (K.p) O.p.set(K.p[0], 0, K.p[1]); if (yeni) acilis(); else { S.mod = 'oyun'; goster(null); haber(`${K.gun}. gün`); if (K.gun >= SON_GUN) heliGel(); }
}
function heliGel() { geldi = true; D.heli.visible = true; D.heli.position.copy(PIST); D.heli.rotation.set(0, 0, 0); haber('HELİKOPTER GELDİ! Doğudaki iniş alanına koş!', 9); Ses.siren(); }
function safak() { K.gun++; t = 0; K.can = Math.min(100, K.can + 20); kaydet(); esyaTazele(); arayuz(); haber(`${K.gun}. gün. Şafak söktü, kaydedildi.`, 4); if (K.gun >= SON_GUN) heliGel(); }
function duraklat() { if (S.mod !== 'oyun') return; S.mod = 'dur'; goster('dur'); Ses.sus(true); }
$('yeni').onclick = () => basla(true); $('devam').onclick = () => basla(false); $('tekrar').onclick = () => localStorage.getItem(KAYIT) ? basla(false) : basla(true); $('don').onclick = () => { Ses.sus(false); S.mod = 'oyun'; goster(null); kilit(); }; const anaM = () => { Ses.sus(false); Ses.heli(0); Ses.gerilim(0); S.mod = 'menu'; goster('menu'); while (zombi.length) cikar(0); $('devam').classList.toggle('gizli', !localStorage.getItem(KAYIT)); }; $('ana').onclick = $('ana2').onclick = anaM;
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) duraklat(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) duraklat(); });
addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'Tab') e.preventDefault(); if (e.repeat) return; tus[e.code] = true; if (S.mod !== 'oyun') return; const i = 'Digit1 Digit2 Digit3 Digit4 Digit5'.split(' ').indexOf(e.code); if (i >= 0) silahSec(Object.keys(SILAH)[i]); if (e.code === 'KeyR') doldur(); if (e.code === 'KeyH') bandaj(); if (e.code === 'KeyF') { O.fener = !O.fener; Ses.tik(); } if (e.code === 'KeyP') duraklat(); });
addEventListener('keyup', e => { tus[e.code] = false; }); addEventListener('blur', () => { for (const k in tus) tus[k] = false; basili = tus.Sag = false; }); addEventListener('contextmenu', e => e.preventDefault());
rn.domElement.addEventListener('mousedown', e => { if (S.mod !== 'oyun') return; if (!document.pointerLockElement) kilit(); if (e.button === 0) { basili = true; atesEt(); } if (e.button === 2) tus.Sag = true; }); addEventListener('mouseup', e => { if (e.button === 0) basili = false; if (e.button === 2) tus.Sag = false; });
addEventListener('mousemove', e => { if (S.mod !== 'oyun' || !document.pointerLockElement) return; const k = .0021 * kam.fov / 58; O.yaw -= e.movementX * k; O.pitch = clamp(O.pitch - e.movementY * k, -1.1, .95); });
addEventListener('wheel', e => { if (S.mod !== 'oyun') return; const l = Object.keys(SILAH).filter(k => K.silah[k]); if (l.length) silahSec(l[(l.indexOf(K.el) + (e.deltaY > 0 ? 1 : -1) + l.length) % l.length]); });

function oyuncu(dt) {
  const s = eldeki(), nis = tus.Sag && s?.sarjor && O.dolT <= 0; let x = (tus.KeyA ? 1 : 0) - (tus.KeyD ? 1 : 0), z = (tus.KeyW ? 1 : 0) - (tus.KeyS ? 1 : 0); const l = Math.hypot(x, z) || 1; x /= l; z /= l;
  const kos = tus.ShiftLeft && z > 0 && !nis && O.nefes > 0 && !O.bitkin, hz = (x || z) ? (kos ? 5.1 : nis ? 1.4 : 2.3) : 0; O.nefes = clamp(O.nefes + dt * (kos ? -14 : 17), 0, 100); if (O.nefes < 1) O.bitkin = true; if (O.nefes > 30) O.bitkin = false;
  const si = Math.sin(O.yaw), co = Math.cos(O.yaw), hx = (z * si + x * co) * hz, hzz = (z * co - x * si) * hz; O.hiz.x = damp(O.hiz.x, hx, 11, dt); O.hiz.z = damp(O.hiz.z, hzz, 11, dt); const ex = O.p.x, ez = O.p.z; O.p.x += O.hiz.x * dt; O.p.z += O.hiz.z * dt; D.it(O.p, .27); const ger = Math.hypot(O.p.x - ex, O.p.z - ez) / Math.max(dt, .001);
  const bak = nis || O.ates > -.7 && s?.sarjor || O.vurus > 0; let h = bak ? O.yaw : hz ? Math.atan2(O.hiz.x, O.hiz.z) : O.don; O.yon = 1; if (bak && z < 0) O.yon = -1; O.don += Math.atan2(Math.sin(h - O.don), Math.cos(h - O.don)) * Math.min(1, dt * (bak ? 18 : 9));
  const f0 = O.faz; O.faz += ger * dt * 6.2832 / adimBoyu(ger); if (Math.floor(f0 / Math.PI) !== Math.floor(O.faz / Math.PI)) Ses.adim(ger > 3.6 ? .5 : .26, D.icerde(O.p) >= 0); O.hizS = damp(O.hizS || 0, Math.min(1.5, ger / 3.4), 9, dt);
  O.nisan = damp(O.nisan, bak && s?.sarjor && O.dolT <= 0 ? 1 : 0, 13, dt); O.ates -= dt; O.tepme = damp(O.tepme, 0, 11, dt); O.vurus = Math.max(0, O.vurus - dt * 1.9); O.kaldir = Math.max(0, O.kaldir - dt * 1.5);
  if (O.dolT > 0) { O.dolT -= dt; if (O.dolT <= 0) { const k = K.silah[K.el], n = Math.min(s.sarjor - k.m, K.yedek[K.el]); k.m += n; K.yedek[K.el] -= n; arayuz(); } } O.doldur = damp(O.doldur, O.dolT > .3 ? 1 : 0, 8, dt); if (basili && s?.oto) atesEt();
  etkin = null; let en = 1.75; D.dolap.forEach((d, i) => { const u = Math.hypot(d.yer.x - O.p.x, d.yer.z - O.p.z); if (u < en && d.gun <= K.gun) { en = u; etkin = i; } }); const ucus = geldi && Math.hypot(O.p.x - PIST.x, O.p.z - PIST.z) < 4.5; let ip = '';
  if (ucus) { ip = '<b>E</b> Helikoptere bin'; if (tus.KeyE) { tus.KeyE = false; $('ipucu').classList.add('gizli'); return final(); } } else if (etkin !== null) { ip = '<b>E</b> basılı tut: eşya ara'; if (tus.KeyE) { araT += dt; ip = 'Aranıyor… ' + Math.round(araT / .9 * 100) + '%'; if (araT > .9) { araT = 0; tus.KeyE = false; yagmala(etkin); } } else araT = 0; } $('ipucu').classList.toggle('gizli', !ip); $('ipucu').innerHTML = ip; $('nefb').style.width = O.nefes + '%';
}
let dur = false;
function kamera(dt) {
  dur = K.el === 'keskin' && O.nisan > .9 && !!tus.Sag && S.mod === 'oyun'; $('dur2').classList.toggle('gizli', !dur); O.sars = Math.max(0, O.sars - dt * 3); const zn = tus.Sag && eldeki()?.sarjor ? O.nisan : 0, kf = dur ? 13 : 58 - zn * 17 + clamp(O.hiz.length() - 3, 0, 2) * 2.5; kam.fov = dur ? kf : damp(kam.fov, kf, 10, dt); kam.updateProjectionMatrix();
  const y = O.yaw + Math.sin(sn * 41) * O.sars * .012, p = O.pitch + Math.sin(sn * 53) * O.sars * .012, d = V(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)), sag = V(-Math.cos(y), 0, Math.sin(y)), ic = D.icerde(O.p) >= 0, piv = V(O.p.x, 1.52, O.p.z); if (dur) { kam.position.copy(piv).addScaledVector(d, .3).setY(1.6); kam.lookAt(V().copy(kam.position).add(d)); return; }
  const yan = Math.max(.12, Math.min(.6, D.isin(piv, sag, .85, true) - .16)); piv.addScaledVector(sag, yan); const ger = d.clone().negate(), ist = (ic ? 1.55 : 2.35) - zn * (ic ? .4 : .95), u = Math.max(.35, Math.min(ist, D.isin(piv, ger, ist + .3, true) - .22)); O.uz = u < (O.uz || 2) ? u : damp(O.uz || 2, u, 6, dt); kam.position.copy(piv).addScaledVector(ger, O.uz); kam.position.y = clamp(kam.position.y + .06, .15, ic ? 2.55 : 9); kam.lookAt(V().copy(piv).addScaledVector(d, 30));
}
function jonny(dt) { const g = J.grup; g.position.set(O.p.x, D.icerde(O.p) >= 0 ? .05 : .02, O.p.z); g.rotation.y = O.don; if (S.mod === 'son' && K.can <= 0) { O.dus = Math.min(1, (O.dus || 0) + dt * 1.3); g.rotation.x = -O.dus * O.dus * 1.5; g.position.y += O.dus * .12; } else { O.dus = 0; g.rotation.x = 0; } O.egim = -O.pitch; const v = O.vurus, hiz = S.mod === 'oyun' ? O.hizS : SN ? O.hizS || 0 : 0; if (S.mod !== 'oyun') O.hizS = damp(O.hizS || 0, 0, 5, dt); const vs = v > .75 ? (1 - v) * 4 : v > .45 ? 1 - (.75 - v) * 5.2 : -.56 * v / .45; jonnyPoz(J, sn, O.faz, { ...O, hiz, olu: S.mod === 'son' && K.can <= 0, vurus: v > 0 ? vs : 0 }); g.updateMatrixWorld(true); g.visible = !dur && !(SN && SN.i === 2 && D.heli.visible) && !(S.mod === 'oyun' && O.uz < .42); }
let son = 0; const imp = V();
function adim(dt) {
  if (S.mod === 'dur') return; sn += dt; let yakin = 99;
  if (S.mod === 'oyun') {
    t += dt / GUN_SN; S.gece = D.gece; if (t >= 1) safak(); if (K.gun === 1 && t > .62 && !K.gordu.suru) { K.gordu.suru = 1; ilkSuru(); } else if (K.gun === 50 && t > .66 && !K.gordu.zirh) { K.gordu.zirh = 1; zirhliSahne(); }
    if (S.mod === 'oyun') oyuncu(dt); const hc = D.hucre(O.p); if ((akT -= dt) < 0 && hc !== akH) { akT = .25; akH = hc; D.akis(O.p); }
    const gunduz = t < .6, hedef = gunduz ? (K.gun === 1 && t < .25 ? 0 : Math.min(3 + K.gun * .12, 10)) : Math.min(8 + K.gun * .45, iyi ? 30 : 20); let can = 0; for (const z of zombi) if (!z.ol) can++; if (S.mod === 'oyun' && (dogT -= dt) < 0) { dogT = gunduz ? 3 : 1.1; if (can < hedef && zombi.length < 42) dogur(); }
    $('vakit').textContent = gunduz ? 'Gündüz: evleri ara' : 'Gece: hayatta kal'; $('saat').firstElementChild.style.width = t * 100 + '%';
  } else if (S.mod === 'menu') t = .52;
  yakin = zombiler(dt, S.mod === 'sine' || S.mod === 'menu'); D.zaman(t, O.p, sn); jonny(dt); if (SN) sineAdim(dt); else if (S.mod === 'menu') { kam.fov = 40; kam.updateProjectionMatrix(); kam.position.set(-52.35 + Math.sin(sn * .2) * .1, 1.5, -5.1); kam.lookAt(-52.75, 1.42, -8); } else kamera(dt);
  etkiler(dt); if (D.heli.visible) { for (const p of D.pervane) p.rotation.y += dt * 24; if (!SN) Ses.heli(clamp(1.2 - O.p.distanceTo(D.heli.position) / 90, .15, 1)); }
  const f = O.fener && S.mod === 'oyun' || (SN && D.gece > .5); fener.intensity = f ? 95 * (Math.sin(sn * 31) > .992 ? .3 : 1) : 0; if (S.mod === 'oyun') { kam.getWorldDirection(imp); fener.position.set(O.p.x, 1.42, O.p.z).addScaledVector(imp, .42); fener.target.position.copy(kam.position).addScaledVector(imp, 22); } else if (SN) { const y = V(Math.sin(O.yaw), 0, Math.cos(O.yaw)); fener.position.copy(O.p).setY(1.4).addScaledVector(y, .7); fener.target.position.copy(fener.position).addScaledVector(y, 10); }
  const kr = clamp(1 - K.can / 35, 0, 1); film.uniforms.t.value = sn % 10; film.uniforms.yara.value = kr; film.uniforms.gece.value = D.gece; sahne.environmentIntensity = .75 - D.gece * .52; if (S.mod !== 'dur') $('kan').style.opacity = damp(+$('kan').style.opacity || 0, S.mod === 'oyun' ? kr * .8 : 0, 3, dt); $('vur').style.opacity = Math.max(0, +$('vur').style.opacity - dt * 5);
  if (S.mod === 'oyun') { Ses.gerilim(clamp(1.15 - yakin / 16, 0, 1) * .8 + D.gece * .25); Ses.ruzgar(D.icerde(O.p) >= 0 ? .02 : .05 + D.gece * .03); if ((kalpT -= dt) < 0) { kalpT = kr > 0 ? .75 : 1.05; if (kr > 0 || yakin < 4) Ses.kalp(.25 + kr * .35); } const a = 7 + (eldeki()?.sac || .01) * 260 * (1.5 - O.nisan) + O.hiz.length() * 2 + O.tepme * 9, c = $('nis').children; $('nis').style.opacity = dur ? 0 : .9; [[-1, -a - 7, 2, 7], [-1, a, 2, 7], [-a - 7, -1, 7, 2], [a, -1, 7, 2]].forEach(([l, u, w, h], i) => { c[i].style.cssText = `left:${l}px;top:${u}px;width:${w}px;height:${h}px`; }); }
}
function dongu(z) {
  requestAnimationFrame(dongu); const ham = z - son, dt = Math.min(.05, ham / 1000 || .016); son = z; if (S.mod === 'dur') return; adim(dt);
  rn.shadowMap.autoUpdate = false; rn.shadowMap.needsUpdate = olcek > .8 || !(++kareNo & 1); bes.render();
  if (S.mod === 'oyun' && ham < 250 && !document.hidden) { kareT += ham; if (++kareN >= 40) { const o = kareT / kareN; kareT = kareN = 0; const y = o > 27 ? Math.max(.5, olcek * .85) : o < 14 && olcek < 1 ? Math.min(1, olcek * 1.06) : olcek; if (Math.abs(y - olcek) > .01) { olcek = y; const g = iyi && olcek > .6; if (fener.castShadow !== g) fener.castShadow = g; boy(); } } }
}
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.OYUN = { get K() { return K; }, O, S, zombi, tus, adim, basla, silahSec, atesEt, yagmala, zombiEkle, final, zirhliSahne, ilkSuru, heliGel, arayuz, get D() { return D; }, get SN() { return SN; }, get t() { return t; }, set t(v) { t = v; }, ciz: () => bes.render(), rn, kam, get J() { return J; }, EL, get silahM() { return silahM; } };
