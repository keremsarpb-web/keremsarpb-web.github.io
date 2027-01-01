// Dünya: arazi, deniz, gökyüzü, köyler, köprüler. Her malzeme 0-6 grafik kademesini U içindeki sayılarla yumuşak geçişle uygular.
import * as THREE from 'three';
import { HARITA } from './haritalar.js';
import { sehir, sehirUret, sehirIsle, binaUst, binaYuz, ZEMIN, BINA_VH, BINA_V, BINA_FH, BINA_F, AX, AZ, bayrakCiz } from './sehir.js';
export const NX = 1024, NZ = 2048, C = 6, W = NX * C, L = NZ * C;
const TAU = Math.PI * 2, V3 = THREE.Vector3;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mod = (a, n) => ((a % n) + n) % n;
export let harita = HARITA.fiyort; export const KOPRU = [];
export const merkez = z => harita.merkez(z);
export function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Güneş haritaya göre değişir; hep -z yönünde (vadinin ucunda)
export const GUN_BATIMI = new V3();
const OGLE = new V3(.45, .75, .5).normalize();
export const U = {
  uTime: { value: 0 }, uCam: { value: new V3() }, uSun: { value: OGLE.clone() }, uSunCol: { value: new V3() }, uAmbUp: { value: new V3() }, uAmbDn: { value: new V3() }, uFog: { value: new V3() },
  uEro: { value: 1 }, uPbr: { value: 1 }, uSea: { value: 1 }, uAtmo: { value: 1 }, uCloud: { value: 1 }, uFilm: { value: 1 }, uRefl: { value: 0 },
  tHS: { value: null }, tCone: { value: null }, tNor: { value: null }, tRock: { value: null }, tSky: { value: null }, tWA: { value: null }, tWB: { value: null }, tRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() },
  uKaya: { value: [new V3(), new V3(), new V3()] }, uCim: { value: [new V3(), new V3()] }, uCimA: { value: new THREE.Vector4() }, uDerin: { value: new V3() }, uSig: { value: new V3() }, uOy: { value: [new V3(), new V3()] }, uGece: { value: 0 }, uPus: { value: 1 }, uKat: { value: 0 }, uSehir: { value: 0 }, uLav: { value: 0 }, uOrman: { value: 0 }, uRihtim: { value: 0 }, tSeh: { value: null },
  uTrail: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, -999, 0, 0)) },
};
export function haritaSec(id) { const h = harita = HARITA[id] || HARITA.fiyort, v = (u, a) => u.set(a[0], a[1], a[2]); KOPRU.length = 0; KOPRU.push(...h.kopru); GUN_BATIMI.set(Math.sin(h.az) * Math.cos(h.el), Math.sin(h.el), -Math.cos(h.az) * Math.cos(h.el)); h.kaya.forEach((k, i) => v(U.uKaya.value[i], k)); h.cim.forEach((k, i) => v(U.uCim.value[i], k)); h.oyun.forEach((k, i) => v(U.uOy.value[i], k)); U.uCimA.value.set(h.cimE, h.cimY, h.kar[0], h.kar[1]); v(U.uDerin.value, h.derin); v(U.uSig.value, h.sig); U.uGece.value = h.gece; U.uPus.value = h.pus; U.uKat.value = h.tur === 'kanyon' ? 1 : 0; U.uSehir.value = h.tur === 'sehir' ? 1 : 0; U.uLav.value = h.lav || 0; U.uOrman.value = h.orman || 0; U.uRihtim.value = h.rihtim || 0; }
// arazide her yerde kullanılan ortak GLSL
export const ORTAK = /* glsl */`
precision highp float; precision highp sampler2D; precision highp sampler3D;
uniform float uTime,uEro,uPbr,uSea,uAtmo,uCloud,uFilm,uRefl,uGece,uPus; uniform vec3 uCam,uSun,uSunCol,uAmbUp,uAmbDn,uFog; uniform sampler2D tHS,tNor,tRock,tSky;
uniform vec3 uKaya[3],uCim[2],uOy[2],uDerin,uSig;uniform vec4 uCimA;uniform float uKat,uSehir,uLav,uOrman,uRihtim;uniform sampler2D tSeh;
const float PI=3.14159265;
vec2 hsUV(vec2 p){return vec2((p.x/${C}.+512.5)/${NX}.,(p.y/${C}.+.5)/${NZ}.);}
float gunes(vec3 p){float s=textureLod(tHS,hsUV(p.xz),0.).g;return mix(1.,smoothstep(-6.,22.,p.y-s),uAtmo);}
vec3 gokLUT(vec3 d){float v=asin(clamp(d.y,-1.,1.))/PI*2.;v=.5+.5*sign(v)*sqrt(abs(v));return textureLod(tSky,vec2(atan(d.x,-d.z)/(2.*PI)+.5,v),0.).rgb;}
vec3 gokGunduz(vec3 d){return mix(vec3(.62,.80,.90),vec3(.16,.42,.78),pow(clamp(d.y,0.,1.),.55))*1.05;}
// kutup gecesi: yıldızlar ve kuzey ışıkları
vec3 kuzey(vec3 d){if(d.y<.015)return vec3(0);vec3 c=vec3(0);vec3 g=floor(d*170.);float y=fract(sin(dot(g,vec3(12.99,78.23,37.72)))*43758.55);c+=vec3(.75,.85,1.)*step(.9972,y)*smoothstep(.75,.0,length(fract(d*170.)-.5)*1.6)*smoothstep(.03,.3,d.y)*1.6;if(uSehir>.5)return c*.35;
 for(int i=0;i<9;i++){float h=1.+float(i)*.085;vec2 p=d.xz/(d.y+.10)*h*.055;float w=textureLod(tRock,p*vec2(.55,.22)+vec2(uTime*.0011,0.),2.).a;float b=textureLod(tRock,vec2(p.x*.9+w*.5,p.y*.10+uTime*.0016),1.).a;float s=pow(max(0.,1.-abs(b-.50)*13.),2.5);float e=float(i)/9.;c+=mix(vec3(.10,1.,.42),vec3(.42,.16,.85),e*e)*s*(1.-e*.65)*.85*smoothstep(.015,.2,d.y)*smoothstep(.32,.56,w);}
 return c;}
vec3 gok(vec3 d){vec3 c=mix(gokGunduz(d),uAtmo>0.?gokLUT(d):vec3(0),uAtmo);if(uGece*uAtmo>0.)c+=kuzey(d)*uAtmo;return c;}
// ana geçişte havayı hacim geçişi ekler; yansımada ve gündüz kademelerinde burada basit sis var
vec3 sis(vec3 c,vec3 p){vec3 v=p-uCam;float d=length(v);float k=mix(1.-exp(-max(d-900.,0.)*.00016),(1.-exp(-d*.00030*uPus))*uRefl,uAtmo);
 vec3 dir=v/d;return mix(c,mix(vec3(.62,.80,.90),uFog*(1.+2.2*(1.-uGece)*pow(max(dot(dir,uSun),0.),6.)),uAtmo),k);}
`;
const HEP = o => ({ ...U, ...o });

// ---------------------------------------------------------------- arazi verisi
export const veri = { H: null, HK: null, uK: 1 };
export function yukseklik(x, z) { const h = zemin(x, z); return sehir.var ? Math.max(h, binaUst(x, z, L)) : h; }
export const binaMi = (x, z) => sehir.var && binaUst(x, z, L) > 0, binaNormal = (p, o) => binaYuz(p, o, L);
export function zemin(x, z) { return ornek(veri.H, x, z) * veri.uK + (veri.uK < 1 ? ornek(veri.HK, x, z) * (1 - veri.uK) : 0); }
function ornek(A, x, z) {
  const fx = clamp(x / C + 512, 0, NX - 1.001), fz = mod(z / C, NZ), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = j * NX + i, b = ((j + 1) % NZ) * NX + i;
  return (A[a] * (1 - u) + A[a + 1] * u) * (1 - v) + (A[b] * (1 - u) + A[b + 1] * u) * v;
}
async function araziOku(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('arazi.bin yüklenemedi');
  const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const Q = new Int16Array(NX * NZ), H = new Float32Array(NX * NZ), n = NX * NZ;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, z = b[k] | (b[n + k] << 8), d = (z >> 1) ^ -(z & 1), l = i ? Q[k - 1] : 0, u = j ? Q[k - NX] : 0, q = i && j ? Q[k - NX - 1] : 0; Q[k] = d + l + u - q; H[k] = Q[k] / 6; }
  return { H, flow: b.subarray(n * 2) };
}
// ilk kademenin oyuncak dağları: kıyı boyunca altıgen koniler
function koniler() {
  const A = new Float32Array(NX * NZ).fill(-25), R = rng(7);
  const koy = (x, z, r, h, rot) => { const n = 7, c = Math.cos(Math.PI / n); for (let j = Math.floor((z - r) / C); j <= (z + r) / C; j++) for (let i = Math.max(0, Math.floor((x - r) / C + 512)); i <= Math.min(NX - 1, (x + r) / C + 512); i++) { const dx = (i - 512) * C - x, dz = j * C - z, a = mod(Math.atan2(dz, dx) + rot, TAU / n) - Math.PI / n, d = Math.hypot(dx, dz) * Math.cos(a) / c / r, k = mod(j, NZ) * NX + i; const v = h * (1 - d); if (v > A[k]) A[k] = v; } };
  for (let j = 0; j < NZ; j++) { const z = j * C, c = merkez(z); for (let i = 0; i < NX; i++) { const d = Math.abs((i - 512) * C - c) - 330; if (d > 0) A[j * NX + i] = Math.min(12, d * .15); } }
  for (let z = 0; z < L; z += 210) for (const s of [-1, 1]) for (let q = 0; q < 5; q++) { const r = 210 + R() * 190 + q * 50; koy(merkez(z) + s * (370 + r * .8 + q * 420 + R() * 80), z + R() * 160, r, r * (1.35 + R() * .9), R() * 6); }
  return A;
}
export async function araziKur(renderer, url) {
  for (const t of ['tHS', 'tCone', 'tNor']) U[t].value?.dispose();
  const { H, flow } = await araziOku(url); veri.H = H; veri.HK = harita.tur === 'sehir' ? H : koniler(); sehirUret(harita, (x, z) => ornek(H, x, z), merkez, KOPRU, L); const Hb = sehir.var ? sehirIsle(H, NX, NZ, C) : H;
  U.tSeh.value?.dispose(); U.tSeh.value = new THREE.DataTexture(sehir.tip, AX, AZ, THREE.RedFormat); U.tSeh.value.unpackAlignment = 1; U.tSeh.value.needsUpdate = true;
  // güneş ufku: bu yüksekliğin üstündeki her nokta güneş görür (sis ışınları ve bulutlar da bunu okur)
  const S = new Float32Array(NX * NZ), dx = GUN_BATIMI.x / -GUN_BATIMI.z, drop = C * Math.sqrt(1 + dx * dx) * Math.tan(harita.el);
  { let row = new Float32Array(NX), nx = new Float32Array(NX);
    for (let j = 0; j < NZ * 2; j++) { const J = j % NZ, o = J * NX; for (let i = 0; i < NX; i++) { const f = clamp(i + dx, 0, NX - 1.001), a = f | 0, u = f - a, s = row[a] * (1 - u) + row[a + 1] * u - drop; S[o + i] = Math.max(-80, s); nx[i] = Math.max(s, Hb[o + i]); } [row, nx] = [nx, row]; } }
  const hf = THREE.DataUtils.toHalfFloat, D = new Uint16Array(NX * NZ * 2), K = new Uint16Array(NX * NZ), N = new Uint8Array(NX * NZ * 4);
  // geniş alan ortalaması: vadi dibi karartması
  const B = new Float32Array(NX * NZ), T = new Float32Array(NX * NZ), R = 12;
  for (let j = 0; j < NZ; j++) { let s = 0; for (let i = -R; i < NX; i++) { s += Hb[j * NX + Math.min(NX - 1, i + R)] - (i - R - 1 >= 0 ? Hb[j * NX + i - R - 1] : Hb[j * NX]); if (i === -R) s = Hb[j * NX] * (2 * R + 1); if (i >= 0) T[j * NX + i] = s / (2 * R + 1); } }
  for (let i = 0; i < NX; i++) { let s = 0; for (let j = -R; j <= R; j++) s += T[mod(j, NZ) * NX + i]; for (let j = 0; j < NZ; j++) { B[j * NX + i] = s / (2 * R + 1); s += T[((j + R + 1) % NZ) * NX + i] - T[mod(j - R, NZ) * NX + i]; } }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, gx = (H[j * NX + Math.min(NX - 1, i + 1)] - H[j * NX + Math.max(0, i - 1)]) / (2 * C), gz = (H[((j + 1) % NZ) * NX + i] - H[((j + NZ - 1) % NZ) * NX + i]) / (2 * C), l = 1 / Math.sqrt(1 + gx * gx + gz * gz);
    D[k * 2] = hf(H[k]); D[k * 2 + 1] = hf(S[k]); K[k] = hf(veri.HK[k]);
    N[k * 4] = (-gx * l * .5 + .5) * 255; N[k * 4 + 1] = (-gz * l * .5 + .5) * 255; N[k * 4 + 2] = flow[(j >> 1) * (NX / 2) + (i >> 1)]; N[k * 4 + 3] = clamp(1 - (B[k] - H[k]) / (sehir.var ? 170 : 60), .25, 1) * 255;
  }
  const mk = (d, f, t, mip) => { const x = new THREE.DataTexture(d, NX, NZ, f, t); x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; x.generateMipmaps = mip; x.anisotropy = mip ? 8 : 1; x.needsUpdate = true; return x; };
  U.tHS.value = mk(D, THREE.RGFormat, THREE.HalfFloatType, false); U.tCone.value = mk(K, THREE.RedFormat, THREE.HalfFloatType, false); U.tNor.value = mk(N, THREE.RGBAFormat, THREE.UnsignedByteType, true);
}

// ---------------------------------------------------------------- ekran üçgeni ile doku üretme
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
quad.frustumCulled = false; quadScene.add(quad);
export function gecis(renderer, mat, rt, layer) { quad.material = mat; renderer.setRenderTarget(rt, layer); renderer.render(quadScene, quadCam); }
export const ekranMat = (frag, uniforms, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;in vec2 vUv;out vec4 o;' + frag, uniforms, depthTest: false, depthWrite: false, ...o });
const HF = { type: THREE.HalfFloatType, depthBuffer: false };

const GURULTU = `
vec2 h2(vec2 p,float n){p=mod(p,n);vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float gn(vec2 p,float n){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
#define G(a) dot(h2(i+a,n)*2.-1.,f-a)
return mix(mix(G(vec2(0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1)),u.x),u.y);}
float fb(vec2 p,float n){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*gn(p*n,n);n*=2.;a*=.52;}return s;}`;
export function dokular(renderer, dusuk) {
  // kaya: r yükseklik, g/b eğim, a leke
  const R = dusuk ? 512 : 1024, h = new THREE.WebGLRenderTarget(R, R, { ...HF, wrapS: 1000, wrapT: 1000 });
  gecis(renderer, ekranMat(GURULTU + `
  float vor(vec2 p,float n){p*=n;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+h2(i+g,n)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
  void main(){vec2 p=vUv+.035*vec2(fb(vUv,4.),fb(vUv+.37,4.));float c=smoothstep(0.,.10,vor(p,7.))*.5+smoothstep(0.,.14,vor(p+.3,17.))*.5;
  float r=1.-abs(fb(p,5.))*2.6;float v=.46*r+.13*c+.50*(fb(vUv,11.)+.5)+.10*fb(vUv,48.);o=vec4(v,fb(vUv+.5,3.)+.5,0.,1.);}`, {}), h);
  const t = new THREE.WebGLRenderTarget(R, R, { ...HF, wrapS: 1000, wrapT: 1000, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
  gecis(renderer, ekranMat(`uniform sampler2D t;void main(){float e=1./${R}.;vec4 c=texture(t,vUv);o=vec4(c.r,(texture(t,vUv+vec2(e,0)).r-texture(t,vUv-vec2(e,0)).r)*${(R / 40).toFixed(1)},(texture(t,vUv+vec2(0,e)).r-texture(t,vUv-vec2(0,e)).r)*${(R / 40).toFixed(1)},c.g);}`, { t: { value: h.texture } }), t);
  U.tRock.value = t.texture; h.dispose();
    // bulut gürültüsü: Perlin-Worley 3B doku
  const n = dusuk ? 64 : 128, c3 = new THREE.WebGL3DRenderTarget(n, n, n, { depthBuffer: false }); const x = c3.texture; x.minFilter = x.magFilter = THREE.LinearFilter; x.wrapS = x.wrapT = x.wrapR = THREE.RepeatWrapping;
  const m = ekranMat(`uniform float z;vec3 h3(vec3 p,float n){p=mod(p,n);vec3 q=fract(p*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yxx)*q.zyx);}
  float wo(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p);float a=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int w=-1;w<2;w++){vec3 g=vec3(x,y,w),r=g+h3(i+g,n)-f;a=min(a,dot(r,r));}return 1.-sqrt(a);}
  float pe(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  #define Q(a) dot(h3(i+a,n)*2.-1.,f-a)
  return mix(mix(mix(Q(vec3(0)),Q(vec3(1,0,0)),u.x),mix(Q(vec3(0,1,0)),Q(vec3(1,1,0)),u.x),u.y),mix(mix(Q(vec3(0,0,1)),Q(vec3(1,0,1)),u.x),mix(Q(vec3(0,1,1)),Q(vec3(1,1,1)),u.x),u.y),u.z);}
  void main(){vec3 p=vec3(vUv,z);float f=0.,a=.5,n=4.;for(int i=0;i<4;i++){f+=a*pe(p,n);n*=2.;a*=.5;}f=clamp(f*1.1+.5,0.,1.);
  float w=wo(p,4.)*.625+wo(p,8.)*.25+wo(p,16.)*.125,w2=wo(p,8.)*.625+wo(p,16.)*.25+wo(p,32.)*.125;
  o=vec4(clamp((f-(1.-w))/w*.9+.1,0.,1.),w2,w,f);}`, { z: { value: 0 } });
  for (let i = 0; i < n; i++) { m.uniforms.z.value = (i + .5) / n; gecis(renderer, m, c3, i); }
  renderer.setRenderTarget(null); return { bulut: x };
}

// gökyüzü: Rayleigh + Mie + ozon, çoklu saçılma yaklaşımıyla; harita değişince yeniden hesaplanır
let gokRT = null;
export function gokUret(renderer) {
  const s = new THREE.WebGLRenderTarget(512, 256, { ...HF, wrapS: 1000 });
  gecis(renderer, ekranMat(`uniform vec3 uSun,uTon;const float PI=3.14159265,Rg=6360e3,Rt=6420e3;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6),bO=vec3(.65e-6,1.88e-6,.085e-6);const float bM=9e-6;
  float hit(vec3 p,vec3 d,float r){float b=dot(p,d),c=dot(p,p)-r*r,q=b*b-c;return q<0.?-1.:-b+sqrt(q);}
  vec3 od(vec3 p,vec3 d){float t=hit(p,d,Rt)/12.;vec3 s=vec3(0);for(int i=0;i<12;i++){float h=length(p+d*t*(float(i)+.5))-Rg;h=max(h,0.);s+=vec3(exp(-h/8e3),exp(-h/1200.),max(0.,1.-abs(h-25e3)/15e3))*t;}return s;}
  vec3 tr(vec3 k){return exp(-(bR*k.x+bM*1.11*k.y+bO*k.z));}
  void main(){float v=vUv.y*2.-1.;v=sign(v)*v*v*PI*.5;float a=(vUv.x-.5)*2.*PI;float yy=max(sin(v),.004);vec3 d=normalize(vec3(sin(a)*cos(v),yy,-cos(a)*cos(v)));
  vec3 p=vec3(0,Rg+250.,0);float t=hit(p,d,Rt)/40.;vec3 s=vec3(0),k=vec3(0);float c=dot(d,uSun);float pr=.0597*(1.+c*c),g=.78,pm=.0796*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);
  for(int i=0;i<40;i++){vec3 q=p+d*t*(float(i)+.5);float h=length(q)-Rg;vec3 de=vec3(exp(-h/8e3),exp(-h/1200.),max(0.,1.-abs(h-25e3)/15e3))*t;vec3 T=tr(k+de*.5);k+=de;vec3 L=tr(od(q,uSun));
   s+=T*(L*(bR*de.x*pr+bM*de.y*pm)+vec3(.45,.55,.8)*.022*(bR*de.x+bM*de.y));}
  vec3 q=s*20.*mix(1.,.55,smoothstep(0.,-.3,sin(v)));q/=1.+max(q.r,max(q.g,q.b))*.20;o=vec4(q*uTon,1.);}`, { uSun: { value: GUN_BATIMI }, uTon: { value: new V3(...harita.gokT) } }), s);
    gokRT?.dispose(); gokRT = s; U.tSky.value = s.texture; renderer.setRenderTarget(null);
}

// ---------------------------------------------------------------- arazi ağı: kameraya kilitli iç içe halkalar
const ARAZI_KAPLAMA = ZEMIN + /* glsl */`
vec3 gX,gY; // yalnız baskın eksenler okunur (3 yerine çoğunlukla 1-2 doku)
vec4 kaya(vec3 p,vec3 w,float s){vec4 a=vec4(0),b=a,c=a;float q=1./s;if(w.x>.04)a=textureGrad(tRock,p.zy*q,gX.zy*q,gY.zy*q);if(w.y>.04)b=textureGrad(tRock,p.xz*q,gX.xz*q,gY.xz*q);if(w.z>.04)c=textureGrad(tRock,p.xy*q,gX.xy*q,gY.xy*q);float h=a.r*w.x+b.r*w.y+c.r*w.z;return vec4(vec3(0,a.b,a.g)*w.x+vec3(b.g,0,b.b)*w.y+vec3(c.g,c.b,0)*w.z,h);}
vec3 araziRenk(vec3 p,vec3 fn){
 gX=dFdx(p);gY=dFdy(p);float dist=distance(p,uCam);vec4 nt=texture(tNor,hsUV(p.xz));vec2 q=nt.rg*2.-1.;vec3 n=normalize(vec3(q.x,sqrt(max(.02,1.-dot(q,q))),q.y));
 // 0: yeşil koni, beyaz tepe
 vec3 oy=p.y>330.+40.*sin(p.x*.05)?uOy[1]:(p.y<9.?mix(uOy[0],vec3(.8,.75,.4),.3):uOy[0]);
 vec3 c0=oy*(uAmbUp*.9+uSunCol*max(dot(fn,uSun),0.)*.95);
 // 1: aşınmış biçim, düz boya
 float eg=1.-n.y;vec3 a1=mix(vec3(.62,.62,.60),uOy[1],smoothstep(200.,600.,p.y));a1=mix(a1,mix(uOy[0],vec3(.5),.3),smoothstep(.34,.2,eg)*smoothstep(260.,120.,p.y));
 float vis=gunes(p);vec3 c=c0;
 if(uEro>0.){
   vec3 N=n,al=a1,isi=vec3(0);float rough=.9,ao=mix(1.,nt.a,.85);if(uSehir>.5){vec3 b=a1;float r=.9;vec3 e=vec3(0);if(sehirZemin(p,n,dist,vec4(0,0,0,.6),b,r,e))al=a1=mix(vec3(.45),b,.5+.5*uPbr);}
  if(uPbr>0.){
   vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;w=max(w-.04,0.);w/=w.x+w.y+w.z;
   vec4 k1=kaya(p,w,192.),k2=dist<4200.?kaya(p,w,48.):vec4(0,0,0,.6);vec4 k3=dist<420.?kaya(p,w,8.):vec4(0,0,0,.6);float f3=smoothstep(420.,120.,dist);
   vec3 dn=k1.xyz*1.1+k2.xyz*.95+k3.xyz*.55*f3;float hk=k1.w*.45+k2.w*.35+mix(.6,k3.w,f3)*.2;
   vec4 leke=texture(tRock,p.xz/1536.);
   // katmanlar: yüksekliğe bağlı bantlar, hafifçe eğilmiş ve bükülmüş
   float y=p.y+p.x*.09+26.*(leke.a-.5)+10.*k1.w;float s1=texture(tRock,vec2(y/210.,.31)).r,s2=texture(tRock,vec2(y/48.,.71)).r;float st=s1*.6+s2*.4;
   dn.y+=(texture(tRock,vec2(y/48.,.71)).g)*mix(.35,1.1,uKat);
   vec3 ro=mix(uKaya[0],uKaya[1],smoothstep(.38,.86,st*mix(.55,.85,uKat)+hk*mix(.5,.22,uKat)));ro=mix(ro,uKaya[2],smoothstep(.5,.75,leke.a)*.5);
   ro*=.55+.75*smoothstep(.25,.8,hk);ro*=mix(1.,.62,smoothstep(.45,.9,nt.b));
   vec3 nd=normalize(n-dn*(.55+.35*eg));float duz=nd.y*.5+n.y*.5;
   // çimen yalnız az eğimde
   float ci=smoothstep(.70,.86,duz+uCimA.x+(.12*(hk-.55)))*smoothstep(uCimA.y+90.,uCimA.y-90.,p.y+90.*(leke.a-.5))*smoothstep(3.,9.,p.y);
   vec3 cim=mix(uCim[0],uCim[1],leke.r*.8+.25*(k2.w-.5));if(uOrman>0.){vec4 t1=texture(tRock,p.xz/61.+.13),t2=texture(tRock,p.zx/143.);cim=mix(cim,vec3(.62,.36,.045),smoothstep(.5,.72,t1.r));cim=mix(cim,vec3(.34,.035,.012),smoothstep(.55,.75,t2.r)*.8);cim*=.55+.8*smoothstep(.3,.75,t1.a);}ro=mix(ro,cim*(.6+.7*k2.w),ci);
   // kar yalnız yüksekte ve asla dik kayada
   float ka=smoothstep(.60-.20*uGece,.76-.20*uGece,duz+.20*(hk-.6)+.1*smoothstep(600.,1000.,p.y))*smoothstep(uCimA.z,uCimA.w,p.y+160.*(leke.r-.5)+110.*(nt.b-.3));
   ro=mix(ro,vec3(.80,.84,.90),ka);nd=normalize(mix(nd,normalize(n-dn*.14),max(ka,ci*.6)));
   if(uCimA.x>.15){float ku=smoothstep(11.,5.,p.y+5.*(leke.r-.5))*smoothstep(.75,.9,n.y);ro=mix(ro,vec3(.62,.54,.38)*(.8+.3*k2.w),ku);}
   // su çizgisinde koyu ıslak taş
   float is=smoothstep(7.,1.5,p.y+4.*(k2.w-.6));ro*=mix(1.,.34,is);rough=mix(mix(.93,.6,ka),.28,is);
    if(uLav>0.){float c1=smoothstep(.40,.66,nt.b+.30*(leke.a-.5))*smoothstep(70.,190.,p.y),ka=smoothstep(.42,.62,texture(tRock,p.xz/70.+vec2(0.,uTime*.004)).r+.12*sin(uTime*.35+p.x*.01));float l=c1*(1.-ka*.75);ro*=1.-.5*c1;isi+=mix(vec3(3.2,.30,.02),vec3(9.,2.6,.30),l*l)*l*uLav;}
    if(uSehir>.5&&sehirZemin(p,n,dist,k2,ro,rough,isi)){nd=n;hk=.75;}
    al=mix(a1,ro,uPbr);N=normalize(mix(n,nd,uPbr));ao*=mix(1.,.55+.6*hk,uPbr*(1.-ka*.6));
  }
  vec3 V=normalize(uCam-p),H=normalize(V+uSun);float nl=max(dot(N,uSun),0.);
  // rüzgârda karda yarı saydamlık ve çimende arkadan ışık için hafif sarma
  vec3 dif=al*(uSunCol*nl*vis+mix(uAmbDn,uAmbUp,N.y*.5+.5)*ao+uSunCol*.05*ao*(1.-vis*.5)*max(0.,-dot(normalize(N.xz+1e-4),normalize(uSun.xz))*.5+.5));
  float a=rough*rough,nh=max(dot(N,H),0.),D=a*a/(PI*pow(nh*nh*(a*a-1.)+1.,2.));float F=.04+.96*pow(1.-max(dot(V,H),0.),5.);
  vec3 c1=dif+uSunCol*vis*nl*min(D,20.)*F*.25*uPbr/max(.2,dot(N,V)+nl)+isi*uAtmo*uPbr;
  c=mix(c0,c1,uEro);
 }
 return sis(c,p);}
`;
export class Arazi {
  constructor(N) {
    this.group = new THREE.Group(); this.N = N; this.halkalar = [];
    const seviye = N >= 200 ? 5 : 6;
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: HEP({ uO: { value: new THREE.Vector4() } }),
      vertexShader: ORTAK + `uniform vec4 uO;uniform sampler2D tCone;out vec3 vP;
      float hh(ivec2 g){ivec2 i=ivec2(clamp(g.x+512,0,${NX - 1}),(g.y%${NZ}+${NZ})%${NZ});float a=uEro>0.?texelFetch(tHS,i,0).r:0.;return uEro<1.?mix(texelFetch(tCone,i,0).r,a,uEro):a;}
      void main(){ivec2 s=ivec2(uO.z);ivec2 v=ivec2(position.xz),b=ivec2(uO.xy),g=b+v*s;vec2 d=abs(vec2(v))/${(N / 2).toFixed(1)};float m=smoothstep(.78,.95,max(d.x,d.y));float h=hh(g);
      if(m>0.){ivec2 od=ivec2(v.x&1,v.y&1);h=mix(h,.5*(hh(g-od*s)+hh(g+od*s)),m);}
      vP=vec3(float(g.x)*${C}.,h,float(g.y)*${C}.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader: ORTAK + ARAZI_KAPLAMA + `in vec3 vP;out vec4 o;void main(){if(uRefl>.5&&vP.y<-.4)discard;vec3 f=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(f,uCam-vP)<0.)f=-f;o=vec4(araziRenk(vP,f),1.);}` });
    // halkalar bloklara bölünür: görüş dışındaki bloklar hiç çizilmez
    const der = this.derinlik = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: HEP({ tCone: U.tCone, uO: { value: new THREE.Vector4() } }), vertexShader: mat.vertexShader, fragmentShader: 'precision highp float;in vec3 vP;void main(){}', colorWrite: false });
    const n = N / 2, B = N / 8, pos = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) pos.push(i, 0, j); const pa = new THREE.Float32BufferAttribute(pos, 3), blok = (bi, bj, ic) => { const idx = [], q = N / 4 - 1; for (let j = bj; j < bj + B; j++) for (let i = bi; i < bi + B; i++) { if (ic && i >= -q && i < q && j >= -q && j < q) continue; const a = (j + n) * (N + 1) + i + n; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } return idx; };
    for (let l = 0; l < seviye; l++) { const s = 1 << l, o = new THREE.Vector4(0, 0, s, 0), hal = { o, b: [] }; this.halkalar.push(hal);
      for (let bj = -n; bj < n; bj += B) for (let bi = -n; bi < n; bi += B) { const idx = blok(bi, bj, l > 0); if (!idx.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new V3((bi + B / 2) * s * C, 600, (bj + B / 2) * s * C), Math.hypot(B * s * C * .71, 720) + 12 * s);
        for (const [mm, sira] of [[der, -6], [mat, -3]]) { const m = new THREE.Mesh(g, mm); m.renderOrder = sira + l * .1; m.onBeforeRender = () => { if (mm.userData.son !== o) { mm.userData.son = o; mm.uniforms.uO.value.copy(o); mm.uniformsNeedUpdate = true; } }; this.group.add(m); hal.b.push(m); } } }
  }
  guncelle(cam) { for (const h of this.halkalar) { const o = h.o, s = o.z * 2; o.x = Math.round(cam.x / C / s) * s; o.y = Math.round(cam.z / C / s) * s; for (const m of h.b) m.position.set(o.x * C, 0, o.y * C); } }
}

// ---------------------------------------------------------------- deniz: 128 dalga (iki karo x 64), her biri kendi gerçek hızında
export class Deniz {
  constructor(renderer, dusuk) {
    const R = rng(3), g = 9.81, ruzgar = 1.75;
    this.kademe = [[256, 6, 40, dusuk ? 256 : 512, .040], [32, 2, 26, dusuk ? 128 : 256, .070]].map(([boy, lo, hi, res, egim]) => {
      const w = []; let tur = 0; while (w.length < 64) { const t = (w.length + R()) / 64, m = lo * Math.pow(hi / lo, t) * (boy === 256 ? .5 : 1), a = ruzgar + (R() + R() + R() - 1.5) * 1.35, kx = Math.round(Math.cos(a) * m), kz = Math.round(Math.sin(a) * m); if (!kx && !kz || ++tur > 5000) continue; const k = Math.hypot(kx, kz) * TAU / boy; w.push({ v: new THREE.Vector4(kx, kz, egim * (.55 + R() * .9) / k * .36, R() * TAU), w: Math.sqrt(g * k) }); }
      const rt = new THREE.WebGLRenderTarget(res, res, { ...HF, wrapS: 1000, wrapT: 1000, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
      const mat = ekranMat(`uniform vec4 w[64];void main(){vec2 p=vUv*6.2831853;float h=0.;vec2 s=vec2(0);for(int i=0;i<64;i++){vec4 q=w[i];float f=dot(q.xy,p)+q.w;h+=q.z*sin(f);s+=q.xy*q.z*cos(f);}s*=${(TAU / boy).toFixed(8)};o=vec4(s,h,dot(s,s));}`, { w: { value: w.map(e => e.v) } });
      return { w, rt, mat, faz: w.map(e => e.v.w) };
    });
    U.tWA.value = this.kademe[0].rt.texture; U.tWB.value = this.kademe[1].rt.texture;
    const pos = [], idx = [], S = dusuk ? 96 : 160, K = dusuk ? 90 : 150; for (let r = 0; r <= K; r++) for (let s = 0; s < S; s++) { const q = r === 0 ? 0 : 1.2 * (Math.pow(1.0635 ** (150 / K), r) - 1) * 1.0, a = s / S * TAU; pos.push(Math.cos(a) * Math.min(q, 14000), 0, Math.sin(a) * Math.min(q, 14000)); }
    for (let r = 0; r < K; r++) for (let s = 0; s < S; s++) { const a = r * S + s, b = r * S + (s + 1) % S; idx.push(a, b, a + S, b, b + S, a + S); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: HEP({}),
      vertexShader: ORTAK + `uniform sampler2D tWA;out vec3 vP;void main(){vec3 p=position+vec3(uCam.x,0.,uCam.z);float d=length(position.xz);if(uSea>0.)p.y+=textureLod(tWA,p.xz/256.,clamp(log2(d/90.),0.,6.)).z*uSea*smoothstep(2500.,600.,d);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: ORTAK + `uniform sampler2D tWA,tWB,tRefl;uniform mat4 uReflMat;uniform vec4 uTrail[12];in vec3 vP;out vec4 o;
      void main(){vec3 p=vP;vec3 c0=vec3(.11,.52,.80)*(uAmbUp*.55+uSunCol*.62*uSun.y);
       float h=texture(tHS,hsUV(p.xz)).r;c0=mix(c0,vec3(.30,.72,.88),.5*smoothstep(-7.,0.,h)*uEro);
       if(uSea<=0.){o=vec4(sis(c0,p),1.);return;}
       vec3 v=uCam-p;float dist=length(v);v/=dist;
       vec4 a=texture(tWA,p.xz/256.),b=texture(tWB,p.xz/32.),a2=texture(tWA,p.zx/768.+.37);float ru=texture(tRock,p.xz/1536.+vec2(0,uTime*.0012)).a;ru=mix(.35,1.35,smoothstep(.36,.66,ru));
       vec2 s=a.xy*.85+a2.yx*.55+b.xy*ru;float va=max(a.w-dot(a.xy,a.xy),0.)*.8+max(a2.w-dot(a2.xy,a2.xy),0.)*.3+max(b.w-dot(b.xy,b.xy),0.)*ru*ru+.0011;
       // alçak uçan jetin izi: su yarılır, köpürür
       float iz=0.;for(int i=0;i<11;i++){vec4 A=uTrail[i],B=uTrail[i+1];if(A.w<=0.||B.w<=0.)continue;vec2 e=B.xz-A.xz,q=p.xz-A.xz;float t=clamp(dot(q,e)/max(dot(e,e),1.),0.,1.);float y=mix(A.w,B.w,t);float ya=(float(i)+t);float ge=2.5+ya*2.6;float d=length(q-e*t);
         float kol=exp(-pow((d-ge)/(1.6+ya*.5),2.)),ic=exp(-d*d/(ge*ge)*1.5);iz=max(iz,y*(kol+.55*ic)*exp(-ya*.23));}
       vec4 kb=texture(tRock,p.xz/16.+a.xy*.8),kc=texture(tRock,p.xz/4.8-vec2(uTime*.02,0.));
       s+=(kb.gb*.35)*iz;
       vec3 n=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(n,v),0.);n=normalize(n+v*max(0.,.06-dot(n,v)));nv=max(dot(n,v),.03);
       float F=.02+.98*pow(1.-nv,5.)/(1.+18.*va);
       vec3 r=reflect(-v,n);r.y=abs(r.y)+.015;vec3 rc=gok(normalize(r));
       // aynalanmış sahne, dalgayla bükülür
       vec4 q=uReflMat*vec4(p.x+n.x*min(dist*.45,60.),0.,p.z+n.z*min(dist*.45,60.),1.);vec2 ru2=q.xy/q.w;float lod=clamp(1.2+sqrt(va)*18.,0.,5.);
       vec4 pr=textureLod(tRefl,clamp(ru2,.002,.998),lod);rc=mix(rc,pr.rgb/max(pr.a,.05),pr.a);
       float vis=gunes(p+vec3(0,1,0));
       float dep=max(0.,-h+a.z);vec3 isik=uAmbUp+uSunCol*vis*.30;
       vec3 der=uDerin,tur=uSig,kum=vec3(.24,.22,.16)*(.5+.8*texture(tRock,p.xz/48.).r);
       vec3 T=exp(-dep*vec3(.42,.13,.11));vec3 su=mix(der,tur,exp(-dep*.13))*(1.-T)+kum*T*.55;
       su+=vec3(.015,.105,.095)*max(0.,a.z*.9+.25)*pow(max(dot(-v,uSun),0.),3.)*vis*2.5;
       vec3 c=su*isik*(1.-F)+rc*F;
       vec3 H=normalize(v+uSun);float c2=H.y*H.y,m2=va+.0009;float D=exp(-(1.-c2)/c2/m2);vec2 sh=H.xz/H.y+s;D=exp(-dot(sh,sh)/m2)/(PI*m2*max(c2*c2,.01));
       float FH=.02+.98*pow(1.-max(dot(H,v),0.),5.);c+=uSunCol*vis*min(D*FH/(4.*max(nv,.12)),34.)*.85;
       // köpük: tepeler + kıyı + iz
       float tex=kb.r*.6+kc.r*.55;float te=smoothstep(1.0,2.2,a.z*.7+b.z*2.2*ru)*ru*.32;
       float kiy=smoothstep(3.4,.2,dep+.7*sin(uTime*.9+kb.a*9.+p.x*.02+p.z*.021))*.95;float kp=clamp(max(max(te,kiy),iz*1.25),0.,1.);
       kp=smoothstep(1.02-kp*.95,1.35-kp*.75,tex)*smoothstep(0.,.05,kp);c=mix(c,vec3(.80,.84,.86)*(uAmbUp*1.1+uSunCol*vis*.42),kp*.9);
       o=vec4(mix(sis(c0,p),sis(c,p),uSea),1.);}` });
    this.mesh = new THREE.Mesh(ge, this.mat); this.mesh.frustumCulled = false;
  }
  guncelle(renderer, t) { for (const k of this.kademe) { k.w.forEach((e, i) => { e.v.w = (k.faz[i] - e.w * t) % TAU; }); gecis(renderer, k.mat, k.rt); } }
}

// ---------------------------------------------------------------- gök kubbesi
export function gokKur() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, depthWrite: false, uniforms: HEP({}),
    vertexShader: 'out vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: ORTAK + `in vec3 d;out vec4 o;void main(){vec3 v=normalize(d);vec3 c=gok(v);float s=dot(v,uSun);c+=uSunCol*uAtmo*(smoothstep(.99985,.99993,s)*mix(26.,9.,uGece)*(1.-uRefl)+.05*pow(max(s,0.),900.));o=vec4(c,uRefl>.5?0.:1.);}` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

// ---------------------------------------------------------------- hazır three malzemelerine sis ve dağ gölgesi ekler
export function uyarla(mat, ek) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); ek && Object.assign(s.uniforms, ek.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 ksP;' + (ek?.vHead || '')).replace('#include <project_vertex>', (ek?.vert || '') + '\n#include <project_vertex>\nvec4 ksq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nksq=instanceMatrix*ksq;\n#endif\nksP=(modelMatrix*ksq).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + ORTAK.replace('const float PI=3.14159265;', '').replace(/precision highp \w+;/g, '') + 'varying vec3 ksP;' + (ek?.fHead || ''))
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=gunes(ksP);'))
      .replace('#include <opaque_fragment>', (ek?.frag || '') + '\n#include <opaque_fragment>\ngl_FragColor.rgb=sis(gl_FragColor.rgb,ksP);');
  };
  mat.customProgramCacheKey = () => 'ks' + (ek?.key || ''); return mat;
}

// ---------------------------------------------------------------- köyler, ağaçlar, köprüler
export function cevreKur(scene, dusuk) {
  const R = rng(42), parcalar = [], DIL = 16, H = (x, z) => ornek(veri.H, x, z), HK = (x, z) => ornek(veri.HK, x, z);
  const birlestir = l => { const p = [], n = [], c = []; for (const [g0, col] of l) { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); const k = new THREE.Color(col); for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const cati = new THREE.CylinderGeometry(.01, 5.4, 3.6, 4, 1).rotateY(Math.PI / 4); cati.scale(1.02, 1, .92);
  const evG = birlestir([[new THREE.BoxGeometry(7, 6, 6.4).translate(0, 2, 0), '#ffffff'], harita.duzDam ? [new THREE.BoxGeometry(7.6, .7, 7).translate(0, 5.3, 0), '#8f6f4a'] : [cati.translate(0, 6.7, 0), '#1d1a1a'], [new THREE.BoxGeometry(.8, 2.4, .8).translate(1.6, 7.6, .8), '#6a4038']]);
  const top = (r, x, y, z, k = .8) => new THREE.IcosahedronGeometry(r, 0).rotateY(x + y).scale(1, k, 1).translate(x, y, z), dal = a => new THREE.ConeGeometry(.75, 5.2, 3, 1, true).scale(1, 1, .3).rotateZ(-1.95).translate(2.3, 8.4, 0).rotateY(a);
  const agacG = harita.agacT === 'palmiye' ? birlestir([...[0, 1, 2, 3, 4, 5, 6].map(i => [dal(i * TAU / 7), i % 2 ? '#ffffff' : '#c8d0b0']), [new THREE.CylinderGeometry(.24, .42, 9.4, 5, 1, true).translate(0, 4.4, 0), '#e8b98a']]) : harita.agacT === 'yaprak' ? birlestir([[top(3.5, 0, 6.6, 0), '#ffffff'], [top(2.7, 1.4, 4.9, .8), '#dcd4cc'], [new THREE.CylinderGeometry(.35, .5, 4.4, 5, 1, true).translate(0, 1.6, 0), '#59402a']]) : birlestir([[new THREE.ConeGeometry(2.5, 6, 7, 1, true).translate(0, 4, 0), '#ffffff'], [new THREE.ConeGeometry(1.8, 5, 7, 1, true).translate(0, 7, 0), '#ffffff'], [new THREE.ConeGeometry(1.0, 4, 7, 1, true).translate(0, 9.6, 0), '#ffffff'], [new THREE.CylinderGeometry(.3, .4, 2.4, 5, 1, true).translate(0, .6, 0), '#59402a']]);
  // iki yükseklik: kademe 0'da koni dünyasına, sonra gerçek araziye otur
  const ek = pencere => ({ key: pencere ? 'ev' : 'agac', uniforms: {}, vHead: 'attribute vec2 aY;uniform float uEro;varying vec3 vL;', vert: 'transformed.y+=mix(aY.x,aY.y,uEro);vL=position;', fHead: 'varying vec3 vL;',
    frag: pencere ? `vec2 pw=abs(fract(vec2(vL.x+vL.z,vL.y)*vec2(.42,.36)+.2)-.5);float pn=step(pw.x,.2)*step(pw.y,.22)*step(vL.y,4.6)*step(.4,vL.y);float yk=step(.45,fract(sin(dot(floor(ksP.xz*.09),vec2(12.99,78.23)))*43758.5));outgoingLight=mix(outgoingLight,mix(vec3(.03,.04,.05),vec3(5.,2.4,.8),yk*uAtmo),pn*uPbr);` : '' });
  const evM = uyarla(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, envMapIntensity: .8 }), ek(true)), agM = uyarla(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide, envMapIntensity: .55 }), ek(false));
  const renk = harita.evR || ['#b5271f', '#c9372a', '#e0a92c', '#e9e4d6', '#d8d2c4', '#2f5d8a', '#a53a22', '#8f1f1b'];
  const koy = [[], [], []].map(() => Array.from({ length: DIL }, () => [])), M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), Y = new V3(0, 1, 0);
  const kiyi = (z, s) => { const c = merkez(z); for (let d = 150; d < 900; d += 5) if (H(c + s * d, z) > 2) return c + s * d; return null; };
  const ekle = (tip, x, z, y0, y1, olcek, rot, col) => { const d = Math.floor(z / L * DIL) % DIL; koy[tip][d].push({ x, z, y0, y1, olcek, rot, col }); };
  // köyler: yumuşak kıyıları bul
  let evS = 0; for (let z = 0; z < L; z += 14) for (const s of [-1, 1]) { const kx = kiyi(z, s); if (kx === null) continue; const yum = H(kx + s * 90, z); if (yum > 34 || KOPRU.some(b => Math.abs(z - b) < 90)) continue;
    const grup = Math.sin(z / L * TAU * 9 + s * 2) + Math.sin(z / L * TAU * 23) * .6; if (grup < -.1) continue;
    for (let k = 0; k < 4; k++) { if (R() < 1 - .7 * harita.ev) continue; const x = kx + s * (10 + k * 19 + R() * 9), zz = z + R() * 9, y = H(x, zz); if (y < 1.6 || y > 40) continue; ekle(0, x, zz, HK(x, zz) - y, 0, .85 + R() * .65, Math.round(R() * 2) * Math.PI / 2 + (R() - .5) * .4, renk[R() * renk.length | 0]); koy[0][Math.floor(zz / L * DIL) % DIL].at(-1).yy = y - .4; evS++; } }
  // ağaçlar
  const AG = sehir.var ? 0 : (dusuk ? 9000 : 30000) * harita.agac; for (let k = 0; k < AG; k++) { const z = R() * L, s = R() < .5 ? -1 : 1, x = merkez(z) + s * (220 + Math.pow(R(), 1.5) * 1100), y = H(x, z); if (y < 4 || y > (harita.agacY || 330)) continue; const gx = H(x + 6, z) - H(x - 6, z), gz = H(x, z + 6) - H(x, z - 6); if (Math.hypot(gx, gz) / 12 > .82) continue; if (Math.sin(x * .013 + Math.sin(z * .011) * 2) + Math.sin(z * .017) < -.5) continue; const o = { x, z, y0: HK(x, z) - y, y1: 0, yy: y - .6, olcek: .8 + R() * 1.1, rot: R() * 6, col: harita.agacR[R() * harita.agacR.length | 0] }; koy[1][Math.floor(z / L * DIL) % DIL].push(o); }
  const binaM = uyarla(new THREE.MeshStandardMaterial({ roughness: .82, envMapIntensity: .7 }), { key: 'bina', uniforms: {}, vHead: BINA_VH, vert: BINA_V, fHead: BINA_FH, frag: BINA_F }), binaG = [new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.CylinderGeometry(.5, .5, 1, 28).translate(0, .5, 0), new THREE.CylinderGeometry(.001, Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).toNonIndexed().translate(0, .5, 0), new THREE.SphereGeometry(.5, 20, 8, 0, TAU, 0, Math.PI / 2).scale(1, 2, 1), new THREE.CylinderGeometry(.02, .5, 1, 8, 1, true).translate(0, .5, 0)]; binaG[2].computeVertexNormals();
  if (sehir.var) {
    const agEkle = (x, z) => { const y = H(x, z); if (y < 5) return; koy[1][Math.floor(mod(z, L) / L * DIL) % DIL].push({ x, z, y0: 0, y1: 0, yy: y - .6, olcek: .7 + R() * .6, rot: R() * 6, col: harita.agacR[R() * harita.agacR.length | 0] }); };
    for (const [x, z, w, d] of sehir.park) for (let k = 0; k < (dusuk ? harita.koru ? 5 : 10 : harita.koru || 34); k++) agEkle(x + (R() - .5) * w, z + (R() - .5) * d);
    if (!dusuk) for (let j = 0; j < AZ; j++) for (let i = -28; i <= 28; i += 4) for (const s of [-1, 1]) for (let k = 24; k < 80; k += 24) if (sehir.tip[j * AX + i + 32] && sehir.tip[j * AX + i + 31] && Math.abs(i * 96 - merkez(j * 96)) < 1100) agEkle(i * 96 + s * 21, j * 96 + k);
    const gr = Array.from({ length: DIL }, () => [[], [], [], [], []]); for (const k of sehir.kutu) gr[Math.floor(k[3] / L * DIL) % DIL][k[0]].push(k);
    for (let d = 0; d < DIL; d++) gr[d].forEach((l, b) => { if (!l.length) return; const oz = (d + .5) * L / DIL, g = binaG[b].clone(), S = new Float32Array(l.length * 4), im = new THREE.InstancedMesh(g, binaM, l.length), kl = new THREE.Color(); l.forEach((k, i) => { im.setMatrixAt(i, M.compose(new V3(k[1], k[2], k[3] - oz), Qt.identity(), new V3(k[4], k[5], k[6]))); im.setColorAt(i, kl.set(k[7])); S.set([k[8], k[9], H(k[1], k[3]), b === 1 ? 1 : 0], i * 4); }); g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); im.computeBoundingSphere(); im.userData.z = oz; im.userData.tip = 2; scene.add(im); parcalar.push(im); });
  }
  for (let d = 0; d < DIL; d++) for (const [tip, g, m] of [[0, evG, evM], [1, agacG, agM]]) {
    const l = koy[tip][d]; if (!l.length) continue; const oz = (d + .5) * L / DIL, gg = g.clone(); gg.setAttribute('aY', new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap(e => [e.y0 / e.olcek, 0])), 2));
    const im = new THREE.InstancedMesh(gg, m, l.length); l.forEach((e, i) => { im.setMatrixAt(i, M.compose(new V3(e.x, e.yy, e.z - oz), Qt.setFromAxisAngle(Y, e.rot), new V3(e.olcek, e.olcek, e.olcek))); im.setColorAt(i, new THREE.Color(e.col)); });
    im.computeBoundingSphere(); im.boundingSphere.radius += 500; im.userData.z = oz; im.userData.tip = tip; scene.add(im); parcalar.push(im);
  }
  // asma köprüler: videodaki gibi kızıl çelik
  let direk = null; const celik = uyarla(new THREE.MeshStandardMaterial({ color: harita.celik || '#7d2a1c', roughness: .55, metalness: .25 }));
  for (const bz of KOPRU) {
    const g = [], c = merkez(bz), kut = (x, y, z, a, b, d) => g.push([new THREE.BoxGeometry(a, b, d).translate(x, y, z), '#fff']);
    let sol = -200, sag = 200; while (H(c + sol, bz) < 66 && sol > -900) sol -= 6; while (H(c + sag, bz) < 66 && sag < 900) sag += 6; sol -= 25; sag += 25; if (sehir.var) { sol = -540; sag = 540; for (const s of [-1, 1]) { const q = new THREE.BoxGeometry(262, 1.6, 15); q.rotateZ(-s * Math.atan2(56, 256)); q.translate(s * (540 + 128), 36, 0); g.push([q, '#fff']); for (const [x, y] of [[360, 62], [450, 62], [540, 62], [600, 48], [660, 35], [720, 22]]) kut(s * x, y / 2 + 2, 0, 5, y, 10); } }
    const D = 64, KY = 205, kx = [-172, 172], cub = (a, b, r) => { const v = new V3().subVectors(b, a), len = v.length(), q = new THREE.CylinderGeometry(r, r, len, 5, 1, true); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, v.normalize())); q.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); g.push([q, '#fff']); };
    kut((sol + sag) / 2, D, 0, sag - sol, 1.2, 15); for (const z of [-7.6, 7.6]) { kut((sol + sag) / 2, D + 1.6, z, sag - sol, .7, .5); kut((sol + sag) / 2, D - 5.6, z, sag - sol, .7, .5); for (let x = sol; x < sag; x += 12) { cub(new V3(x, D - 5.6, z), new V3(x + 6, D, z), .3); cub(new V3(x + 6, D, z), new V3(x + 12, D - 5.6, z), .3); } }
    for (const x of kx) { for (const z of [-9.5, 9.5]) { kut(x, 85, z, 7, 250, 4.6); } for (const y of [40, 92, 128, 164, 202]) kut(x, y, 0, 5, 5.5, 19); kut(x, -8, 0, 22, 26, 34); }
    const kablo = x => { if (x < kx[0]) { const t = (x - sol) / (kx[0] - sol); return D + 2 + (KY - D - 2) * t * (.75 + .25 * t); } if (x > kx[1]) { const t = (sag - x) / (sag - kx[1]); return D + 2 + (KY - D - 2) * t * (.75 + .25 * t); } const t = x / kx[1]; return D + 9 + (KY - D - 9) * t * t; };
    for (const z of [-9.5, 9.5]) for (let x = sol; x < sag; x += 11) { const x2 = Math.min(sag, x + 11); cub(new V3(x, kablo(x), z), new V3(x2, kablo(x2), z), .75); if (kablo(x) > D + 3) cub(new V3(x, D, z), new V3(x, kablo(x), z), .17); }
    const m = new THREE.Mesh(birlestir(g), celik); m.position.x = c; m.userData.z = bz; m.userData.kopru = true; m.geometry.computeBoundingSphere(); scene.add(m); parcalar.push(m);
  }
  // dalgalanan bayraklar
  const byr = []; let byM = null, byT = null; if (harita.bayrak) {
    byT = new THREE.CanvasTexture(bayrakCiz()); byT.colorSpace = THREE.SRGBColorSpace; byT.anisotropy = 8; byM = uyarla(new THREE.MeshStandardMaterial({ map: byT, side: THREE.DoubleSide, roughness: .75 }));
    for (const [z, s, d, h] of harita.bayrak) { const c = merkez(z); let r = 60; while (r < 1100 && H(c + s * r, z) < 2) r += 3; const x = c + s * (r + d), y = Math.max(H(x, z), 2), G = h * .3, g = new THREE.PlaneGeometry(G * 1.5, G, 18, 6).translate(G * .75, 0, 0), m = new THREE.Mesh(g, byM), di = new THREE.Mesh(birlestir([[new THREE.CylinderGeometry(.28, .6, h, 8).translate(0, h / 2, 0), '#fff'], [new THREE.SphereGeometry(.9, 8, 6).translate(0, h, 0), '#fff']]), direk ||= uyarla(new THREE.MeshStandardMaterial({ color: '#d5d8da', roughness: .4, metalness: .6 })));
      di.position.set(x, y, z); di.userData.z = z; m.position.y = h - G * .55; m.castShadow = true; di.add(m); scene.add(di); parcalar.push(di); byr.push([m, g.attributes.position.array.slice(), G]); } }
  const bayrakSalla = () => { const t = U.uTime.value; for (const [m, p0, G] of byr) { if (!m.parent.visible) continue; const a = m.geometry.attributes.position, p = a.array; for (let i = 0; i < p.length; i += 3) { const u = p0[i] / (G * 1.5); p[i] = p0[i] * .95; p[i + 1] = p0[i + 1] - u * u * G * .10; p[i + 2] = Math.sin(u * 7 - t * 4.6 + p0[i + 1] / G) * u * G * .13; } a.needsUpdate = true; m.geometry.computeVertexNormals(); } };
  // oyuncak bulutlar (hacimli buluttan önce)
  const tb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), uyarla(new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true, roughness: 1 })), 180), bul = []; for (let i = 0; i < 45; i++) { const x = (R() - .5) * 4200, y = 620 + R() * 260, z = R() * L; for (let k = 0; k < 4; k++) bul.push([x + (k - 1.5) * 44, y + R() * 12, z + R() * 30, 34 + R() * 30]); }
  tb.frustumCulled = false; scene.add(tb);
  return { parcalar, tb, bul, evS, evM, agM,
    sil() { for (const p of [...parcalar, tb]) { scene.remove(p); p.geometry.dispose(); p.dispose?.(); } for (const m of [evM, agM, celik, binaM, tb.material]) m.dispose(); byr.forEach(([m]) => m.geometry.dispose()); byT?.dispose(); byM?.dispose(); direk?.dispose(); [evG, agacG, ...binaG].forEach(g => g.dispose()); },
    guncelle(cam) { bayrakSalla(); for (const p of parcalar) { p.position.z = p.userData.z + Math.round((cam.z - p.userData.z) / L) * L; if (p.userData.tip !== undefined) { const u = Math.abs(p.position.z - cam.z); p.visible = u < (p.userData.tip === 1 ? (sehir.var ? 1900 : 3600) : dusuk && p.userData.tip === 2 ? 4600 : 6300); } }
      const s = Math.max(0, 1 - U.uCloud.value * 1.4); tb.visible = s > .01; if (tb.visible) { bul.forEach((b, i) => tb.setMatrixAt(i, M.compose(new V3(b[0], b[1], b[2] + Math.round((cam.z - b[2]) / L) * L), Qt.identity(), new V3(b[3] * 1.5 * s, b[3] * .55 * s, b[3] * s)))); tb.instanceMatrix.needsUpdate = true; } } };
}
export function kopruCarp(p) { for (const bz of KOPRU) { const dz = Math.abs(mod(p.z - bz + L / 2, L) - L / 2), x = p.x - merkez(bz); if (sehir.var && Math.abs(x) > 540) { if (dz < 9 && Math.abs(x) < 800 && Math.abs(p.y - 64 + (Math.abs(x) - 540) * .219) < 3) return true; continue; } if (dz < 12 && p.y > 57 && p.y < 68) return true; if (dz < 14 && p.y < 212 && Math.abs(Math.abs(x) - 172) < 7) return true; } return false; }

// ---------------------------------------------------------------- kademe değerlerini ışığa çevir
export function isikGuncelle(gunesL) {
  const a = U.uAtmo.value, k = a * a * (3 - 2 * a); U.uSun.value.copy(OGLE).lerp(GUN_BATIMI, k).normalize();
  U.uSunCol.value.set(1.55, 1.48, 1.35).lerp(new V3(...harita.gun), k); U.uAmbUp.value.set(.42, .52, .62).lerp(new V3(...harita.ust), k); U.uAmbDn.value.set(.25, .28, .26).lerp(new V3(...harita.alt_), k); U.uFog.value.set(.62, .80, .90).lerp(new V3(...harita.sis), k);
  gunesL.color.setRGB(U.uSunCol.value.x, U.uSunCol.value.y, U.uSunCol.value.z); gunesL.intensity = Math.PI; veri.uK = U.uEro.value;
}
