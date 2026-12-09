// Gökyüzü NYC – boya ve kamuflaj (her modelde çalışan desen shader'ı)
import * as THREE from 'three';

export const PATTERNS = [['orig', 'Orijinal boya'], ['duz', 'Düz renk'], ['iki', 'Üst / alt iki renk'], ['kamo', 'Kamuflaj'], ['dijital', 'Dijital kamuflaj'], ['serit', 'Akrobasi şeritleri'], ['dama', 'Damalı']];
const PAT_ID = { orig: -1, duz: 0, iki: 1, kamo: 2, dijital: 3, serit: 4, dama: 5 };
export const PRESETS = [
  ['Varsayılan', null],
  ['Hava üstünlüğü grisi', ['iki', '#8d969e', '#b5bcc2', '#6f767c']],
  ['Hayalet koyu gri', ['duz', '#5b6168', '#5b6168', '#5b6168']],
  ['Orman kamuflajı', ['kamo', '#4b5a3a', '#6b6a45', '#2f3326']],
  ['Çöl kamuflajı', ['kamo', '#c9b089', '#a8875c', '#7a6a4c']],
  ['Kış kamuflajı', ['kamo', '#e8ecef', '#b8c0c6', '#7c868f']],
  ['Deniz dijital', ['dijital', '#5e7d9e', '#8fa8c0', '#3d556e']],
  ['Flanker mavisi', ['kamo', '#a9c4d8', '#7fa1bd', '#5a7f9f']],
  ['Gece siyahı', ['duz', '#1c1e22', '#1c1e22', '#1c1e22']],
  ['Akrobasi kırmızı-beyaz', ['serit', '#d62828', '#f5f5f5', '#1d3557']],
  ['Ay yıldız', ['serit', '#e30a17', '#ffffff', '#e30a17']],
  ['Altın', ['duz', '#c9a227', '#c9a227', '#c9a227']],
  ['Damalı yarış', ['dama', '#f2f2f2', '#151515', '#151515']],
  ['Okyanus', ['iki', '#2b4a6f', '#9fb6c8', '#1b2f47']],
  ['Pembe şeker', ['iki', '#ff8fb1', '#ffe3ec', '#c2557a']],
];
export const SMOKE = [['#ffffff', 'Beyaz'], ['#e30a17', 'Kırmızı'], ['#1e6fff', 'Mavi'], ['#2bd96b', 'Yeşil'], ['#ffd23f', 'Sarı'], ['#ff7b1c', 'Turuncu'], ['#c04dff', 'Mor']];

const GLSL = `
uniform vec3 lvC1, lvC2, lvC3; uniform float lvPat, lvScale; varying vec3 lvP;
float lvH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float lvN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(lvH(i), lvH(i + vec3(1,0,0)), f.x), mix(lvH(i + vec3(0,1,0)), lvH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(lvH(i + vec3(0,0,1)), lvH(i + vec3(1,0,1)), f.x), mix(lvH(i + vec3(0,1,1)), lvH(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 lvColor() {
  vec3 p = lvP * lvScale;
  if (lvPat < 0.5) return lvC1;
  if (lvPat < 1.5) return mix(lvC2, lvC1, smoothstep(-0.15, 0.15, p.y));
  if (lvPat < 2.5) { float n = lvN(p * 0.55) * 0.65 + lvN(p * 1.3 + 7.0) * 0.35; return n < 0.44 ? lvC1 : (n < 0.6 ? lvC2 : lvC3); }
  if (lvPat < 3.5) { vec3 q = floor(p * 2.2) / 2.2; float n = lvN(q * 0.7) * 0.7 + lvH(floor(p * 4.4)) * 0.3; return n < 0.42 ? lvC1 : (n < 0.6 ? lvC2 : lvC3); }
  if (lvPat < 4.5) { float s = fract(p.z * 0.22 - abs(p.x) * 0.16); return s < 0.55 ? lvC1 : (s < 0.8 ? lvC2 : lvC3); }
  float c = mod(floor(p.x * 1.2) + floor(p.z * 1.2) + floor(p.y * 1.2), 2.0); return c < 0.5 ? lvC1 : lvC2;
}`;

function hook(m, u) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lvP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlvP = (modelMatrix * vec4(transformed, 1.0)).xyz; lvP = (lvInv * vec4(lvP, 1.0)).xyz;').replace('#include <common>', '#include <common>\nuniform mat4 lvInv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= lvColor();
{ vec3 q = lvP * lvScale; vec2 g = vec2(q.z * 0.9, abs(q.x) * 1.3 + q.y * 0.4);
  vec2 f = abs(fract(g) - 0.5); vec2 w = fwidth(g) * 1.2 + 0.006;
  float line = 1.0 - min(smoothstep(0.5 - w.x, 0.5, f.x) + smoothstep(0.5 - w.y, 0.5, f.y), 1.0);
  float fade = clamp(1.0 - max(fwidth(g.x), fwidth(g.y)) * 4.0, 0.0, 1.0);
  diffuseColor.rgb *= 1.0 - (1.0 - line) * 0.22 * fade; }`);
  };
  m.customProgramCacheKey = () => 'livery1';
}

// lv: [desen, c1, c2, c3]; root: uçak nesnesi; T: tip
export function applyLivery(root, lv, T) {
  if (!root) return;
  const restore = () => root.traverse((o) => { if (o.isMesh && o.userData.lvOrig) { o.material = o.userData.lvOrig; } });
  if (!lv || lv[0] === 'orig') {
    if (root.userData.procedural) lv = ['iki', '#8d969e', '#b5bcc2', '#6f767c']; else { restore(); root.userData.lvU = null; return; }
  }
  const u = root.userData.lvU || (root.userData.lvU = { lvC1: { value: new THREE.Color() }, lvC2: { value: new THREE.Color() }, lvC3: { value: new THREE.Color() }, lvPat: { value: 0 }, lvScale: { value: 1 }, lvInv: { value: new THREE.Matrix4() } });
  u.lvC1.value.set(lv[1]); u.lvC2.value.set(lv[2] || lv[1]); u.lvC3.value.set(lv[3] || lv[2] || lv[1]);
  u.lvPat.value = PAT_ID[lv[0]] ?? 0; u.lvScale.value = 14 / Math.max(6, T.len);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const orig = o.userData.lvOrig || o.material;
    if (Array.isArray(orig)) return;
    if (root.userData.procedural ? !o.userData.skin : (orig.transparent || orig.opacity < 0.95 || o.parent?.name === 'rotor' || o.parent?.name === 'prop')) return;
    o.userData.lvOrig = orig;
    if (!o.userData.lvMat) {
      const m = orig.clone();
      if (!root.userData.procedural) { // dokuyu koru ama rengi aç: desen rengi baskın olsun
        m.color = new THREE.Color(1, 1, 1); if (m.map) m.map = m.map; m.metalness = Math.min(m.metalness ?? 0.3, 0.5);
      }
      hook(m, u); o.userData.lvMat = m;
    }
    o.material = o.userData.lvMat;
  });
  root.userData.lvActive = true;
}
// desenin uçak üzerinde sabit kalması için her karede uçağın ters matrisi
export function updateLivery(root) { const u = root && root.userData.lvU; if (u) u.lvInv.value.copy(root.matrixWorld).invert(); }
