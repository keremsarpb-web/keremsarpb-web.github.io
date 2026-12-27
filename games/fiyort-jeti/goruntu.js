// Çizim zinciri: yansıma > sahne > hava+bulut (yarım çözünürlük, zamanda biriktirilir) > saydamlar > hareket bulanıklığı > parlama > film rengi
import * as THREE from 'three';
import { U, ORTAK, gecis, ekranMat, L } from './dunya.js';
import { FX } from './efekt.js';
const V3 = THREE.Vector3, HF = THREE.HalfFloatType;
const LIN = `uniform vec2 uYF;float lin(float d){return uYF.x*uYF.y/(uYF.y-d*(uYF.y-uYF.x));}`;
export class Goruntu {
  constructor(renderer, dokular, ayar) {
    this.r = renderer; this.ayar = ayar; this.kare = 0; this.prevVP = new THREE.Matrix4(); this.invVP = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.olc = null; this.acik = { hava: 1, yans: 1, parlama: 1, bulanik: 1 };
    this.yerel = Array.from({ length: 6 }, () => new THREE.Vector4(0, -9999, 0, 1)); this.yKam = new THREE.PerspectiveCamera(); this.yRT = new THREE.WebGLRenderTarget(4, 4, { type: HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.tRefl.value = this.yRT.texture;
    const u = this.u = { tDepth: { value: null }, tVol: { value: null }, tSahne: { value: null }, tEski: { value: null }, tBulut: { value: dokular.bulut }, uInv: { value: this.invVP }, uPrev: { value: this.prevVP }, uYF: FX.uYF, uKare: { value: 0 }, uBoy: { value: new THREE.Vector2() }, uYari: { value: new THREE.Vector2() }, uYerel: { value: this.yerel }, uIleri: { value: new V3() }, uGec: { value: 1 }, uYakin: { value: 34 }, uAdim: { value: new V3(28, 26, 30) }, uOrt: { value: 0 }, uPerde: { value: 1 } };
    // ---- hava ve bulutlar
    this.mHava = ekranMat(ORTAK + LIN + `uniform sampler2D tDepth;uniform highp sampler3D tBulut;uniform mat4 uInv;uniform float uKare;uniform vec4 uYerel[6],uTrail[12];uniform vec3 uIleri,uAdim;
    uniform float uOrt;const float Y0=880.,Y1=1420.;
    float ign(vec2 p){p+=5.588238*mod(uKare,64.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    float hg(float c,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*c,1.5));}
    float delik(vec3 p){float m=1.;for(int i=0;i<11;i++){vec4 a=uTrail[i],b=uTrail[i+1];if(b.y<-900.)break;vec3 e=b.xyz-a.xyz,q=p-a.xyz;float t=clamp(dot(q,e)/max(dot(e,e),1.),0.,1.);float r=9.+(float(i)+t)*4.5;m=min(m,smoothstep(r*.45,r*1.35,length(q-e*t)));}return m;}
    float yerel(vec3 p,bool ince){float d=0.;for(int i=0;i<6;i++){vec4 c=uYerel[i];vec3 q=(p-c.xyz)/(c.w*vec3(1.5,.52,1.));float l=dot(q,q);if(l<1.)d=max(d,1.-l);}if(d<=0.)return 0.;
      vec3 w=p+vec3(uTime*4.,0,0);vec4 n=texture(tBulut,w/307.2);d=clamp(sqrt(d)*1.55-(1.-n.b)*1.35-(1.-n.g)*.35,0.,1.);if(ince&&d>0.)d=clamp(d-(1.-texture(tBulut,w/76.8).g)*.42*(1.-d),0.,1.);return d*.05;}
    float katman(vec3 p,bool ince){float h=(p.y-Y0)/(Y1-Y0);if(h<=0.||h>=1.)return 0.;vec3 w=p+vec3(uTime*9.,0,uTime*3.);float ort=texture(tBulut,vec3(w.xz/6144.,.3)).a;float k=smoothstep(.40,.66,ort+uOrt);vec4 N=texture(tBulut,w/2048.);float n=N.b*.75+N.r*.45;float g=smoothstep(0.,.18,h)*smoothstep(1.,.35,h);
      float e=mix(1.0,.20,k),d=clamp((n*g-e)/.45,0.,1.);if(ince&&d>0.)d=clamp(d-(1.-texture(tBulut,w/256.).g)*.42*(1.-d),0.,1.);return d*.030;}
    void yuru(inout vec4 c,inout float dc,vec3 ro,vec3 rd,float a,float b,int n,bool yer,float j,float faz){float dt=(b-a)/float(n);float t=a+dt*j;for(int i=0;i<n;i++){vec3 p=ro+rd*t;float d=yer?yerel(p,true)*delik(p):katman(p,true);if(d>1e-4){
        float od=0.,s=yer?9.:38.;vec3 q=p;for(int k=0;k<4;k++){q+=uSun*s;od+=(yer?yerel(q,false):katman(q,false))*s;s*=1.9;}
        float vis=yer?gunes(p):1.;float isik=(exp(-od)+.32*exp(-od*.28)+.1*exp(-od*.08));float toz=1.-.6*exp(-d*70.);vec3 S=uSunCol*vis*isik*toz*(faz*5.2+.10)+uAmbUp*(.62+.5*smoothstep(Y0,Y1,p.y))+uFog*.10;
        float T=exp(-d*dt*1.1);vec3 e=S*(1.-T);c.rgb+=c.a*e;dc+=c.a*(1.-T)*t;c.a*=T;if(c.a<.02){c.a=0.;break;}}t+=dt;}}
    void main(){float z=texture(tDepth,vUv).r;vec4 w=uInv*vec4(vUv*2.-1.,1.,1.);vec3 rd=normalize(w.xyz/w.w-uCam);float uz=1./max(dot(rd,uIleri),.1),d=z>=1.?1e5:lin(z)*uz;float j=ign(gl_FragCoord.xy);float cs=dot(rd,uSun);
      vec4 c=vec4(0,0,0,1);float dc=0.;float faz=hg(cs,.80)*.42+hg(cs,.25)*.5+hg(cs,-.3)*.12;
      if(uCloud>0.){vec4 y=vec4(0,0,0,1);float yd=0.;for(int i=0;i<6;i++){vec4 q=uYerel[i];vec3 s=q.w*vec3(1.5,.52,1.),o=(uCam-q.xyz)/s,e=rd/s;float A=dot(e,e),B=dot(o,e),C=dot(o,o)-1.,D=B*B-A*C;if(D>0.){D=sqrt(D);float a=max(0.,(-B-D)/A),b=min((-B+D)/A,d);if(b>a&&y.a>.02)yuru(y,yd,uCam,rd,a,b,int(uAdim.y),true,j,faz);}}
       vec4 k=vec4(0,0,0,1);float kd=0.;float t0=(Y0-uCam.y)/rd.y,t1=(Y1-uCam.y)/rd.y;if(t0>t1){float q=t0;t0=t1;t1=q;}t0=max(t0,0.);t1=min(min(t1,d),15000.);t1=min(t1,t0+5200.);if(t1>t0)yuru(k,kd,uCam,rd,t0,t1,int(uAdim.z),false,j,faz);
       float us=smoothstep(15000.,7000.,t0);k.rgb*=us;k.a=mix(1.,k.a,us);
       c.rgb=(y.rgb+y.a*k.rgb);c.a=y.a*k.a;dc=(yd+y.a*kd)/max(1.-c.a,.001);c.rgb*=uCloud;c.a=mix(1.,c.a,uCloud);}
      // hava: her adımda dağ güneşi kesiyor mu diye bakılır > gerçek ışık hüzmeleri
      float son=min(d,11000.);int n=int(uAdim.x);vec3 I=vec3(0);float T=1.,Tc=1.;float once=0.;float fz=hg(cs,.66)*.62+hg(cs,.1)*.42;vec3 ufuk=gokLUT(normalize(vec3(rd.x,max(rd.y,.03),rd.z)));vec3 am=mix(uFog*.62,ufuk,.42);
      for(int i=0;i<n;i++){float u=(float(i)+j)/float(n),t=son*u*u,dt=t-once;once=t;vec3 p=uCam+rd*t;float y=max(p.y,0.);float rho=uPus*(3.2e-5+2.1e-4*exp(-y/150.)*(.55+.9*texture(tBulut,p/vec3(1536.,384.,1536.)).a)+4.5e-5*exp(-y/900.));float e=exp(-rho*dt);
        float v=gunes(p);vec3 S=uSunCol*v*fz*.95+am;float ort=t>dc&&c.a<.999?c.a:1.;I+=T*(1.-e)*S*ort;T*=e;if(t<=dc)Tc=T;}
      o=vec4(mix(vec3(0),I,uAtmo)+c.rgb*Tc,mix(1.,T,uAtmo)*c.a);}`, { ...U, ...u });
    this.mBirik = ekranMat(LIN + `uniform sampler2D tDepth,tVol,tEski;uniform mat4 uInv,uPrev;uniform vec2 uYari;uniform float uGec;uniform vec3 uCam,uIleri;void main(){vec4 a=vec4(1e9),b=vec4(-1e9),s=vec4(0);float sw=0.,z0=lin(texture(tDepth,vUv).r);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 e2=vUv+vec2(x,y)/uYari;vec4 q=texture(tVol,e2);a=min(a,q);b=max(b,q);float k=1./(1.+60.*abs(lin(texture(tDepth,e2).r)-z0)/z0);s+=q*k;sw+=k;}
      vec4 w=uInv*vec4(vUv*2.-1.,1.,1.);vec3 rd=normalize(w.xyz/w.w-uCam);float d=min(lin(texture(tDepth,vUv).r)/max(dot(rd,uIleri),.1),2600.);vec4 q=uPrev*vec4(uCam+rd*d,1.);vec2 e=q.xy/q.w*.5+.5;float k=(e.x<0.||e.y<0.||e.x>1.||e.y>1.)?0.:uGec;o=mix(s/sw,clamp(texture(tEski,e),a,b),k);}`, { ...U, ...u });
    this.mBirles = ekranMat(LIN + `uniform sampler2D tDepth,tVol,tSahne;uniform vec2 uYari;uniform float uAtmo,uCloud;void main(){vec3 c=texture(tSahne,vUv).rgb;if(uAtmo+uCloud<=0.){o=vec4(c,1);return;}float z=lin(texture(tDepth,vUv).r);vec2 p=vUv*uYari-.5,f=fract(p),i=floor(p)+.5;vec4 s=vec4(0);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 g=vec2(x,y),q=(i+g)/uYari;float k=mix(1.-f.x,f.x,g.x)*mix(1.-f.y,f.y,g.y)+.01;k/=.02+abs(lin(texture(tDepth,q).r)-z)/z;s+=texture(tVol,q)*k;w+=k;}s/=w;o=vec4(min(c*s.a+s.rgb,vec3(120.)),1.);}`, { ...U, ...u });
    // ---- hız tabanlı hareket bulanıklığı: jet keskin kalır, dünya akar
    this.mBlur = ekranMat(LIN + `uniform sampler2D tDepth,tSahne;uniform mat4 uInv,uPrev;uniform float uKare,uYakin,uFilm,uPerde;uniform vec2 uBoy;void main(){float z0=texture(tDepth,vUv).r,z=lin(z0);vec3 c=texture(tSahne,vUv).rgb;if(z<uYakin){o=vec4(c,1);return;}vec4 w=uInv*vec4(vUv*2.-1.,min(z0,.99999)*2.-1.,1.);w/=w.w;vec4 q=uPrev*w;vec2 v=(vUv-(q.xy/q.w*.5+.5))*.62*uPerde*uFilm;float l=length(v*uBoy);if(l<.7){o=vec4(c,1);return;}v*=min(1.,uBoy.y*.045/l);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588*mod(uKare,64.),vec2(.0671,.00584))))-.5;float n=1.;for(int i=0;i<10;i++){vec2 e=vUv+v*((float(i)+.5+j)/10.-.5);float k=step(uYakin,lin(texture(tDepth,e).r));c+=min(texture(tSahne,e).rgb,vec3(40.))*k;n+=k;}o=vec4(c/n,1);}`, { ...U, ...u });
    this.mAsagi = ekranMat(`uniform sampler2D t;uniform vec2 e;uniform float ilk;void main(){vec3 s=vec3(0);float w=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float k=(2.-abs(float(x)))*(2.-abs(float(y)));vec3 c=texture(t,vUv+vec2(x,y)*e).rgb;if(ilk>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.7,5.5,l);c=min(c,vec3(26.));k/=1.+l*.12;}s+=c*k;w+=k;}o=vec4(s/w,1);}`, { t: { value: null }, e: { value: new THREE.Vector2() }, ilk: { value: 0 } });
    this.mYukari = ekranMat(`uniform sampler2D t;uniform vec2 e;void main(){vec3 s=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)s+=texture(t,vUv+vec2(x,y)*e).rgb*(2.-abs(float(x)))*(2.-abs(float(y)));o=vec4(s/16.,1);}`, { t: { value: null }, e: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mSon = ekranMat(`uniform sampler2D tSahne,tBloom;uniform float uFilm,uAtmo,uKare,uHasar,uOran,uPoz;
    vec3 al(vec2 u){if(uFilm<=0.)return texture(tSahne,u).rgb;vec2 q=(u-.5);float k=dot(q,q)*.0075*uFilm;return vec3(texture(tSahne,u-q*k).r,texture(tSahne,u).g,texture(tSahne,u+q*k).b);}
    vec3 ton(vec3 x){x*=.56;const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(B*x,0.,1.);}
    void main(){vec3 c=al(vUv);c+=texture(tBloom,vUv).rgb*.125*uFilm;vec3 gun=pow(clamp(c*.93,0.,1.),vec3(.92));vec3 t=ton(c*uPoz);
     // sıcak ışıklar, mavi gölgeler
     float l=dot(t,vec3(.2126,.7152,.0722));vec3 g=t+(mix(vec3(-.012,.004,.036),vec3(.030,.012,-.026),smoothstep(.04,.68,l)))*(1.-l)*uFilm;g=mix(vec3(dot(g,vec3(.2126,.7152,.0722))),g,1.+.03*uFilm);g=mix(g,g*g*(3.-2.*g),.26*uFilm);
     c=mix(gun,g,uAtmo);vec2 q=(vUv-.5)*vec2(mix(1.,uOran,.5),1.);float vg=dot(q,q);c*=1.-uFilm*.55*smoothstep(.10,.85,vg);c=mix(c,vec3(.55,.02,.01),uHasar*smoothstep(.12,.6,vg)*.8);
     c=pow(max(c,0.),vec3(1./2.2));float n=fract(sin(dot(gl_FragCoord.xy+mod(uKare,97.)*vec2(17.3,9.1),vec2(12.9898,78.233)))*43758.5453)-.5;c+=n*mix(.006,.034*(1.-l*.6),uFilm);o=vec4(c,1);}`, { ...U, ...u, tBloom: { value: null }, uHasar: { value: 0 }, uOran: { value: 1 }, uPoz: { value: 1 } });
    this.boyut(4, 4);
  }
  boyut(w, h) {
    this.w = w = Math.max(4, w | 0); this.h = h = Math.max(4, h | 0); for (const k of ['sahne', 'ara', 'ara2', 'vA', 'vB', 'vC']) this[k]?.dispose(); this.parl?.forEach(x => x.dispose());
    const o = { type: HF, depthBuffer: false }; this.sahne = new THREE.WebGLRenderTarget(w, h, { type: HF, samples: this.ayar.msaa }); this.sahne.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.ara = new THREE.WebGLRenderTarget(w, h, o); this.ara2 = new THREE.WebGLRenderTarget(w, h, o);
    const hw = Math.ceil(w * this.ayar.hacim), hh = Math.ceil(h * this.ayar.hacim); this.vA = new THREE.WebGLRenderTarget(hw, hh, o); this.vB = new THREE.WebGLRenderTarget(hw, hh, o); this.vC = new THREE.WebGLRenderTarget(hw, hh, o); this.parl = []; for (let i = 1; i <= 6; i++) this.parl.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), o));
    this.yRT.setSize(Math.ceil(w * this.ayar.yansima), Math.ceil(h * this.ayar.yansima)); this.u.uBoy.value.set(w, h); this.u.uYari.value.set(hw, hh); FX.uBoy.value.set(w, h); this.gec = false;
  }
  kaydir(dz) { this.prevVP.multiply(new THREE.Matrix4().makeTranslation(0, 0, -dz)); }
  // GPU süre ölçümü (P tuşu)
  olcum(ad, f) { const gl = this.r.getContext(), E = this.olc; if (!E) return f(); const q = gl.createQuery(); gl.beginQuery(E.ext.TIME_ELAPSED_EXT, q); f(); gl.endQuery(E.ext.TIME_ELAPSED_EXT); E.q.push([ad, q]); }
  olcumAc(a) { const ext = this.r.getContext().getExtension('EXT_disjoint_timer_query_webgl2'); this.olc = a && ext ? { ext, q: [], s: {} } : null; return !!this.olc; }
  olcumOku() { const E = this.olc; if (!E) return null; const gl = this.r.getContext(); E.q = E.q.filter(([ad, q]) => { if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return true; const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; E.s[ad] = (E.s[ad] ?? ms) * .9 + ms * .1; gl.deleteQuery(q); return false; }); return E.s; }
  ciz(scene, saydam, cam, deniz, t, hasar) {
    const r = this.r, u = this.u, a = this.acik; cam.updateMatrixWorld(); U.uCam.value.copy(cam.position); cam.getWorldDirection(u.uIleri.value); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.invVP.copy(this.vp).invert(); this.kare++; u.uKare.value = this.kare; FX.uYF.value.set(cam.near, cam.far); if (!this.gec) this.prevVP.copy(this.vp);
    const su = U.uSea.value > 0, hava = (U.uAtmo.value > 0 || U.uCloud.value > 0) && a.hava, film = U.uFilm.value > 0;
    if (su) { this.olcum('dalgalar', () => deniz.guncelle(r, t));
      if (a.yans) this.olcum('yansıma', () => { const y = this.yKam; y.projectionMatrix.copy(cam.projectionMatrix); y.projectionMatrixInverse.copy(cam.projectionMatrixInverse); const f = u.uIleri.value, up = new V3(0, 1, 0).applyQuaternion(cam.quaternion); y.position.set(cam.position.x, -cam.position.y, cam.position.z); y.up.set(up.x, -up.y, up.z).negate(); y.lookAt(y.position.x + f.x, y.position.y - f.y, y.position.z + f.z); y.updateMatrixWorld(); y.matrixWorldInverse.copy(y.matrixWorld).invert(); U.uReflMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(y.projectionMatrix).multiply(y.matrixWorldInverse);
        deniz.mesh.visible = false; U.uRefl.value = 1; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.yRT); r.setClearColor(0, 0); r.clear(); r.render(scene, y); U.uRefl.value = 0; deniz.mesh.visible = true; }); }
    this.olcum('sahne', () => { r.shadowMap.autoUpdate = true; r.setRenderTarget(this.sahne); r.clear(); r.render(scene, cam); });
    u.tDepth.value = FX.tDerin.value = this.sahne.depthTexture; u.tSahne.value = this.sahne.texture;
    if (hava) { this.olcum('hava+bulut', () => gecis(r, this.mHava, this.vA)); this.olcum('biriktirme', () => { u.tVol.value = this.vA.texture; u.tEski.value = this.vC.texture; u.uGec.value = this.gec ? .91 : 0; gecis(r, this.mBirik, this.vB); }); [this.vB, this.vC] = [this.vC, this.vB]; u.tVol.value = this.vC.texture; }
    this.olcum('birleştirme+parçacık', () => { gecis(r, this.mBirles, this.ara); const ac = r.autoClear; r.autoClear = false; r.render(saydam, cam); r.autoClear = ac; });
    let son = this.ara; if (film && a.bulanik) { u.tSahne.value = son.texture; this.olcum('hareket bulanıklığı', () => gecis(r, this.mBlur, this.ara2)); son = this.ara2; }
    if (film && a.parlama) this.olcum('parlama', () => { let k = son; this.parl.forEach((p, i) => { const m = this.mAsagi.uniforms; m.t.value = k.texture; m.e.value.set(1 / k.width, 1 / k.height); m.ilk.value = i ? 0 : 1; gecis(r, this.mAsagi, p); k = p; }); const ac = r.autoClear; r.autoClear = false; for (let i = this.parl.length - 1; i > 0; i--) { const m = this.mYukari.uniforms; m.t.value = this.parl[i].texture; m.e.value.set(1 / this.parl[i].width, 1 / this.parl[i].height); gecis(r, this.mYukari, this.parl[i - 1]); } r.autoClear = ac; });
    u.tSahne.value = son.texture; const m = this.mSon.uniforms; m.tBloom.value = this.parl[0].texture; m.uHasar.value = hasar; m.uOran.value = this.w / this.h; this.olcum('film rengi', () => gecis(r, this.mSon, null)); this.prevVP.copy(this.vp); this.gec = true;
  }
}
