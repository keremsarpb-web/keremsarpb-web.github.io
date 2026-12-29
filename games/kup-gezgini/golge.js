// Ekran kartı programları (GLSL): ışın izleyici, zaman/uzay gürültü temizleme, HDR birleştirme, parlama, ton eşleme.
export const PARCA = 30, GRUP = 6, VARLIK = 16, ISIK = 4;
const BAS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
export const KOSE = `#version 300 es
out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const KAM = `
uniform vec3 uKP,uKX,uKY,uKZ,uOP,uOX,uOY,uOZ; uniform vec2 uTan,uKay,uOTan,uOKay;   // şimdiki ve önceki kamera
vec3 yon(vec2 u){ vec2 a=(u*2.-1.+uKay)*uTan; return normalize(uKZ+uKX*a.x+uKY*a.y); }
vec3 eskiUV(vec3 v){ float z=dot(v,uOZ); return vec3((vec2(dot(v,uOX),dot(v,uOY))/(max(z,1e-4)*uOTan)-uOKay)*.5+.5,z); }
vec2 oktaS(vec3 n){ n/=abs(n.x)+abs(n.y)+abs(n.z); return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); }
vec3 oktaA(vec2 e){ vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); float t=max(-n.z,0.); n.x+=n.x>=0.?-t:t; n.y+=n.y>=0.?-t:t; return normalize(n); }
uniform vec3 uRP,uRPe; uniform vec4 uRQ,uRQe;   // robotun şimdiki ve önceki duruşu
vec3 qd(vec4 q,vec3 v){ vec3 t=2.*cross(q.xyz,v); return v+q.w*t+cross(q.xyz,t); }
vec3 eskiYer(vec3 p,float id){ return id==2.?uRPe+qd(uRQe,qd(vec4(-uRQ.xyz,uRQ.w),p-uRP)):p; }
`;

const ORTAK = BAS + `
#define NG ${GRUP}
#define uPP(i) texelFetch(Pt,ivec2(0,i),0)
#define uPQ(i) texelFetch(Pt,ivec2(1,i),0)
#define uPS(i) texelFetch(Pt,ivec2(2,i),0)
#define NE ${VARLIK}
#define NL ${ISIK}
in vec2 u;
uniform sampler2D T; uniform ivec2 uOC; uniform float uMaxH,uT,uSis,uGece,uKalite; uniform sampler2D Pt; uniform int uKare,uNG,uBen,uNE,uBir;   // uBir=1: döngüler derlerken açılmasın, oyun hızlı yüklensin uniform vec2 uBoy;
uniform vec3 uGun,uGunR,uGokU,uGokA,uDiskR;
uniform vec4 uRB[NG]; uniform ivec2 uRN[NG];   // robot başına sınır küresi ve parça aralığı
uniform vec4 uEP[NE],uEQ[NE]; uniform vec4 uKule;      // kule: yer, yanıyor mu
uniform vec4 uLP[NL]; uniform vec3 uLR[NL]; uniform int uNL; uniform vec3 uFP,uFY,uFR;
${KAM}
const float CS=.5, UZAK=226.;
uint tz; float rnd(){ tz=tz*747796405u+2891336453u; uint w=((tz>>((tz>>28u)+4u))^tz)*277803737u; return float((w>>22u)^w)/4294967296.; }
float hs(vec2 p){ uvec2 q=uvec2(ivec2(floor(p))); uint h=q.x*374761393u+q.y*668265263u; h=(h^(h>>13u))*1274126177u; return float((h^(h>>16u))&65535u)/65535.; }
float gr(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }

// ---- gökyüzü (HDR: güneş diski yüzlerce birim parlaklıkta)
vec3 gokD(vec3 d){
  float y=max(d.y,0.), m=max(dot(d,uGun),0.); vec3 c=mix(uGokA,uGokU,pow(y,.42));
  c+=uGunR*(pow(m,6.)*.045*(1.-y)+pow(m,90.)*.16); return c;
}
vec3 gok(vec3 d){
  vec3 c=gokD(d); float m=dot(d,uGun);
  if(d.y>0.){
    if(uGece>.01){ vec3 a=abs(d); vec2 q=(a.y>.6?d.xz/a.y:vec2(atan(d.z,d.x)*2.4,d.y*2.6))*90.; vec2 i=floor(q),f=q-i-.5; float h=hs(i+500.); if(h>.965) c+=uGece*vec3(.8,.9,1.2)*smoothstep(.3,.0,length(f))*(h-.965)*46.; }
    vec2 q=d.xz/(d.y+.16)*2.2+uT*.006; float b=gr(q)*.5+gr(q*2.1+9.)*.27+gr(q*4.6)*.15+gr(q*9.7)*.08; b=smoothstep(.5,.78,b)*smoothstep(.02,.2,d.y);
    c=mix(c,uGokA*.75+uGunR*(.045+.2*pow(max(m,0.),12.)),b*.8);
    c+=uDiskR*smoothstep(.99955,.99985,m)*(1.-b*.9);
  }
  // ufuktaki kutu dağlar
  float a=atan(d.z,d.x); for(int k=0;k<2;k++){ float f=k==0?26.:15., q=a*f; float h=(k==0?.12:.07)*gr(vec2(floor(q)*.23+50.,float(k)*7.))+.035*hs(vec2(floor(q)+99.,float(k)+3.))-.015; if(d.y<h) c=mix(c,uGokA*(k==0?.72:.52),k==0?.45:.6); }
  return c;
}
vec3 sis(vec3 c,vec3 d,float t){ float f=exp(-pow(t*uSis,1.6)); return mix(gokD(normalize(vec3(d.x,abs(d.y)*.3+.02,d.z))),c,f); }

// ---- ışın–arazi: en yüksek nokta piramidinde yürür, yaprağa gelince kutuyla kesişir
bool arazi(vec3 ro,vec3 rd,float tm,int az,out float ht,out vec3 n,out float bl){
  float t=0.; ht=tm; n=vec3(0.,1.,0.); bl=0.;
  if(ro.y>uMaxH){ if(rd.y>=0.) return false; t=(uMaxH-ro.y)/rd.y; }
  if(rd.y>1e-5) tm=min(tm,(uMaxH-ro.y)/rd.y+.01);
  vec2 d=vec2(abs(rd.x)<1e-6?1e-6:rd.x,abs(rd.z)<1e-6?1e-6:rd.z), iv=1./d, sg=sign(d)*5e-4; ivec2 s=ivec2(greaterThan(d,vec2(0)));
  int lod=2;
  for(int i=0;i<az;i++){
    if(t>tm) return false;
    vec2 p=ro.xz+d*t+sg; float sz=CS*float(1<<lod); ivec2 c=ivec2(floor(p/sz));
    vec2 f=texelFetch(T,(c+(uOC>>lod))&(1023>>lod),lod).rg;
    vec2 tb=(vec2(c+s)*sz-ro.xz)*iv; float te=min(tb.x,tb.y), y0=ro.y+rd.y*t, y1=ro.y+rd.y*te;
    if(min(y0,y1)>f.r){ t=max(te,t); n=tb.x<tb.y?vec3(-sign(d.x),0.,0.):vec3(0.,0.,-sign(d.y)); lod=min(lod+1,6); }
    else if(f.g>=0.){ if(y0<=f.r) ht=t; else { ht=(f.r-ro.y)/rd.y; n=vec3(0.,1.,0.); } bl=f.g; return ht<tm; }
    else lod--;
  }
  return false;
}
float kutu(vec3 o,vec3 d,vec3 h,out vec3 n){ vec3 m=1./d,k=abs(m)*h,a=-m*o-k,b=-m*o+k; float x=max(max(a.x,a.y),a.z),y=min(min(b.x,b.y),b.z); if(x>y||y<0.||x<0.) return -1.; n=-sign(d)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz); return x; }
float silindir(vec3 o,vec3 d,vec3 h,out vec3 n){   // eksen x
  float a=dot(d.yz,d.yz),b=dot(o.yz,d.yz),c=dot(o.yz,o.yz)-h.y*h.y,q=b*b-a*c; if(q<0.) return -1.;
  q=sqrt(q); float t=(-b-q)/a,x=o.x+t*d.x; if(t>0.&&abs(x)<h.x){ n=vec3(0.,(o.yz+d.yz*t)/h.y); return t; }
  float s=-sign(d.x); t=(s*h.x-o.x)/d.x; vec2 p=o.yz+d.yz*t; if(t>0.&&dot(p,p)<h.y*h.y){ n=vec3(s,0.,0.); return t; } return -1.;
}
struct H{ float t; vec3 n; int id,k; vec3 y; float bl; };   // id: 0 gök 1 arazi 2 robot 3 varlık 4 kule
bool kure(vec3 o,vec3 d,vec3 c,float r,float tm){ vec3 q=c-o; float b=dot(q,d); return dot(q,q)-b*b<r*r&&b>-r&&b-r<tm; }
void nesneler(vec3 ro,vec3 rd,bool golge,inout H h){
  vec3 n;
  for(int r=0;r<uNG;r++) if(kure(ro,rd,uRB[r].xyz,uRB[r].w,h.t)) for(int i=uRN[r].x;i<uRN[r].y;i++){
    vec4 q=vec4(-uPQ(i).xyz,uPQ(i).w); vec3 o=qd(q,ro-uPP(i).xyz),d=qd(q,rd); float t=uPP(i).w>.5?silindir(o,d,uPS(i).xyz,n):kutu(o,d,uPS(i).xyz,n);
    if(t>0.&&t<h.t){ h.t=t; h.id=2; h.k=i; h.n=qd(uPQ(i),n); h.y=o+d*t; }
  }
  for(int i=0;i<uNE;i++){ int tp=int(uEP[i].w); if(golge&&tp!=1) continue; float r=tp==0?.42:tp==1?.62:.17; if(!kure(ro,rd,uEP[i].xyz,r*1.75,h.t)) continue;
    vec4 q=vec4(-uEQ[i].xyz,uEQ[i].w); vec3 o=qd(q,ro-uEP[i].xyz),d=qd(q,rd); float t=kutu(o,d,vec3(r),n);
    if(t>0.&&t<h.t){
      if(tp==0){ vec3 p=abs(o+d*t)/r; float mid=p.x+p.y+p.z-max(p.x,max(p.y,p.z))-min(p.x,min(p.y,p.z)); if(mid<.8){ vec3 m; t=kutu(o,d,vec3(r*.55),m); n=m; if(t<0.||t>h.t) continue; h.bl=1.; } else h.bl=0.; }
      h.t=t; h.id=3; h.k=i; h.n=qd(uEQ[i],n); h.y=(o+d*t)/r;
    } }
  vec3 kb=uKule.xyz; if(kure(ro,rd,kb+vec3(0,7,0),8.4,h.t)) for(int i=0;i<7*uBir;i++){
    float f=float(i), a=f*.4+(i==6?uT*.6:0.); vec3 hh=i==0?vec3(1.7,1.5,1.7):i==6?vec3(.75):vec3(1.05-f*.11,1.02,1.05-f*.11); vec3 c=kb+vec3(0,i==0?-.7:i==6?13.2:.3+f*2.1-.5,0);
    mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a)); vec3 o=ro-c,d=rd; o.xz=m*o.xz; d.xz=m*d.xz; float t=kutu(o,d,hh,n);
    if(t>0.&&t<h.t){ h.t=t; h.id=4; h.k=i; h.y=(o+d*t)/hh; n.xz=n.xz*m; h.n=n; }
  }
}
H iz(vec3 ro,vec3 rd,float tm,int az,bool golge){ H h; h.t=tm; h.id=0; h.k=0; h.n=vec3(0.,1.,0.); h.y=vec3(0); h.bl=0.; nesneler(ro,rd,golge,h); float t,b; vec3 n; if(arazi(ro,rd,h.t,az,t,n,b)){ h.t=t; h.n=n; h.bl=b; h.id=1; } return h; }

// ---- malzeme
struct M{ vec3 a,e,n; float f; };   // renk, ışıma, pahlı normal, yansıtma
vec3 pah(vec3 n,vec3 q,vec3 h,float b){ vec3 k=(abs(q)-(h-b))/b; k=clamp(k,0.,1.)*(1.-abs(n)); return normalize(n+sign(q)*k*.75); }
M yuzey(H h,vec3 p,vec3 rd){
  M m; m.e=vec3(0); m.n=h.n; m.f=.02; m.a=vec3(.5);
  if(h.id==1){
    int b=int(h.bl),mt=(b>>3)&7; float S=CS*float(1<<(b&7)),r=float(b>>6)/255.; vec2 c=floor((p.xz-h.n.xz*.01)/S)*S+S*.5; vec2 q=p.xz-c;
    ivec2 ic=ivec2(floor((c)/CS))+uOC; float ust=texelFetch(T,ic&1023,0).r, dy=ust-p.y; float r2=hs(vec2(ic)+.5);
    float sn=1.-smoothstep(30.,110.,h.t), bv=.02+.012*S;
    if(h.n.y>.5) m.n=normalize(mix(h.n,pah(h.n,vec3(q.x,0,q.y),vec3(S*.5,9,S*.5),bv),sn));
    else { float s=max(S,1.),k=mod(dy,s); m.n=normalize(mix(h.n,pah(h.n,vec3(q.x,s*.5-k,q.y),vec3(S*.5,s*.5,S*.5),bv),sn)); }
    vec3 kum=mix(vec3(.62,.40,.20),vec3(.80,.60,.36),r), kaya=mix(vec3(.40,.135,.075),vec3(.60,.25,.13),r);
    m.a=mt==1?kaya:kum;
    if(mt==5) m.a=mix(vec3(.10,.20,.19),vec3(.23,.30,.24),r);
    if(mt==4) m.a=mix(vec3(.62,.60,.55),vec3(.84,.81,.74),r);
    if(mt==2){ m.a=mix(vec3(.025,.05,.06),vec3(.05,.09,.10),r); m.f=.34; }
    if(mt==3){ m.a=vec3(.09,.10,.11); m.f=.1; if(h.n.y<.5){ float k=mod(dy,1.); float s=step(.34,k)*step(k,.5); vec3 rk=r2>.45?vec3(1.,.30,.10):vec3(.12,.85,1.); m.e=rk*s*(2.2+uGece*3.5); } }
    m.a*=.9+.2*r2; if(h.n.y<.5) m.a*=.86;
  } else if(h.id==2){
    vec4 s=uPS(h.k); int mt=int(s.w); vec3 q=h.y; vec3 ln=qd(vec4(-uPQ(h.k).xyz,uPQ(h.k).w),h.n);
    if(uPP(h.k).w<.5) m.n=qd(uPQ(h.k),pah(ln,q,s.xyz,min(.035,min(s.x,min(s.y,s.z))*.5)));
    m.f=.06;
    if(mt==0){ m.a=vec3(.80,.77,.70); vec3 g=abs(fract(q*2.1+.25)-.5)*(1.-abs(ln)); if(max(g.x,max(g.y,g.z))>.485) m.a*=.45; m.f=.07; }   // krem zırh, panel çizgileri
    if(mt==1) m.a=vec3(.88,.24,.035);
    if(mt==7){ m.a=vec3(.13,.135,.15); m.f=.16; }   // düşman zırhı
    if(mt==8) m.a=vec3(.62,.025,.03);
    if(mt==2){ m.a=vec3(.045,.05,.055); m.f=.3; }
    if(mt==3){ m.a=vec3(.1); m.e=vec3(.25,1.,.95)*5.; }
    if(mt==4){ float a=atan(q.z,q.y),rr=length(q.yz)/s.y; m.a=vec3(.035); m.f=.02; if(abs(ln.x)<.5){ if(fract(a*2.8648+step(0.,q.x)*.5)>.6) m.a=vec3(.012); } else if(rr<.6){ m.a=rr<.2?vec3(.88,.24,.035):vec3(.42,.43,.44)*(fract(a*.7958)>.3?1.:.18); m.f=.25; } }
    if(mt==5){ m.a=vec3(.1); m.e=vec3(1.,.16,.05)*4.; }
    if(mt==6){ m.a=vec3(.1); m.e=vec3(1.,.55,.18)*14.; }
  } else if(h.id==3){
    int tp=int(uEP[h.k].w);
    if(tp==0){ if(h.bl>.5){ m.a=vec3(.1); m.e=vec3(.10,.95,1.)*7.; } else { m.a=vec3(.75,.72,.62); m.f=.4; } }
    else if(tp==1){ m.a=vec3(.05,.045,.05); m.f=.25; vec3 q=abs(h.y); float k=min(max(q.x,q.y),min(max(q.y,q.z),max(q.x,q.z))); if(k<.38) m.e=vec3(1.,.07,.03)*9.; else if(k>.9) m.a=vec3(.5,.06,.03); }
    else { m.a=vec3(0); m.e=tp==2?vec3(.2,.9,1.)*24.:vec3(1.,.13,.05)*24.; }
  } else if(h.id==4){
    m.a=h.k%2==0?vec3(.80,.77,.70):vec3(.08,.09,.1); m.f=h.k%2==0?.05:.3;
    if(h.k==6){ m.e=mix(vec3(1.,.35,.06)*2.5,vec3(.2,1.,.8)*14.,uKule.w); m.a=vec3(.1); }
    else if(h.k>0&&abs(h.y.y)>.86&&abs(h.n.y)<.5) m.e=mix(vec3(.5,.14,.02),vec3(.2,1.,.8)*5.,uKule.w);
  }
  return m;
}
vec3 lamba(int i,vec3 p,vec3 n,out vec3 l,out float d){ l=vec3(0.,1.,0.); d=0.;   // i<NL: mermi/çekirdek, i==NL: far
  if(i<NL){ if(i>=uNL) return vec3(0); l=uLP[i].xyz-p; float d2=dot(l,l),r=uLP[i].w; d=sqrt(d2); if(d>r) return vec3(0); l/=d; float w=1.-d2/(r*r); return uLR[i]*(w*w*max(dot(n,l),0.)/(d2+.3)); }
  l=uFP-p; float d2=dot(l,l); d=sqrt(d2); l/=d; if(d>90.) return vec3(0); return uFR*(smoothstep(.80,.96,dot(-l,uFY))*max(dot(n,l),0.)/(1.+d2*.012));
}
vec3 lambalar(vec3 p,vec3 n){ vec3 c=vec3(0),l; float d; for(int i=0;i<=NL*uBir;i++) c+=lamba(i,p,n,l,d); return c; }
vec3 ortam(vec3 n){ return mix(uGokA*.55+uGunR*.03,mix(uGokA,uGokU,.55),n.y*.5+.5)*.8; }
vec3 boya(M m,H h,vec3 p,float gv){ return m.a*(uGunR*max(dot(h.n,uGun),0.)*gv+ortam(h.n)*(h.n.y>.5?1.:.6)+lambalar(p,h.n))+m.e; }
void tohum(uint k){ tz=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uKare)*26699u+k; rnd(); }
// su yüzeyi: dalga eğimi ve yansıtma oranı
vec3 dalga(vec3 w,float ts){
  vec2 q=w.xz+vec2(uOC&4095)*CS; float e=.05,gg=.05/(1.+ts*.03);
  #define DL(q) (gr((q)*1.3+uT*.5)+.5*gr((q)*3.1-uT*.8))
  float a=DL(q); return normalize(vec3((a-DL(q+vec2(e,0)))/e*gg,1.,(a-DL(q+vec2(0,e)))/e*gg));
}
float suT(vec3 o,vec3 d,float t){ float ts=d.y<0.?-o.y/d.y:1e9; return ts>0.&&ts<t&&ts<UZAK?ts:-1.; }
float frn(vec3 n,vec3 d,float f){ return f+(1.-f)*pow(1.-max(dot(n,-d),0.),5.); }
`;
// 1) kameradan çıkan ışın: yüzey, renk, ışıma, sis
export const ILK = ORTAK + `
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; layout(location=3) out vec4 o3;
vec3 parilti(vec3 o,vec3 d,float t){   // kulenin göğe uzanan ışığı ve çekirdek haleleri
  vec3 c=vec3(0); vec2 q=uKule.xz-o.xz; float dl=max(length(d.xz),1e-3); vec2 e=d.xz/dl; float b=dot(q,e); float tt=b/dl, y=o.y+d.y*tt;
  if(b>0.&&tt<t&&y>uKule.y+13.){ float a=abs(q.x*e.y-q.y*e.x); c+=mix(vec3(1.,.42,.1),vec3(.2,1.,.8)*1.8,uKule.w)*(.9*exp(-a*a*2.2)+.10/(1.+a*a*.6))*exp(-(y-uKule.y-13.)*.018)*(.55+.45*uGece+.4*uKule.w)*exp(-tt*.002); }
  for(int i=0;i<uNE;i++){ vec3 l=uEP[i].xyz-o; float s=dot(l,d); if(s<0.||s>t+1.) continue; float a=dot(l,l)-s*s; int tp=int(uEP[i].w); vec3 r=tp==0?vec3(.1,.9,1.)*.22:tp==1?vec3(1.,.08,.03)*.14:tp==2?vec3(.2,.9,1.)*.5:vec3(1.,.13,.05)*.5; c+=r*.12/(a*3.+.1)*exp(-a*.5); }
  return c;
}
void main(){
  vec3 d=yon(u),o=uKP; H h=iz(o,d,UZAK,220,false); float ts=suT(o,d,h.id==0?1e9:h.t); bool su=ts>0.;
  o0=vec4(0); o2=vec4(0); o1=vec4(0,0,1e3,0); vec3 ek=parilti(o,d,su?ts:h.id==0?1e3:h.t);
  if(h.id==0&&!su){ o3=vec4(gok(d)+ek,1); return; }
  vec3 kat=vec3(1),add=vec3(0); float sf=exp(-pow((su?ts:h.t)*uSis,1.6));
  if(su){ vec3 w=o+d*ts; float fr=frn(dalga(w,ts),d,.02); vec3 em=exp(-(h.id==0?30.:h.t-ts)*vec3(.75,.24,.19)); add=(1.-fr)*(1.-em)*(uGokA*.6+uGunR*.05*max(uGun.y,.05))*vec3(.03,.28,.27)*sf; kat=(1.-fr)*em; }
  add+=sis(vec3(0),d,su?ts:h.t); kat*=sf;
  if(h.id==0){ o3=vec4(add+ek,1); o1=vec4(oktaS(vec3(0,1,0)),ts,1); o0=vec4(0,0,0,1); return; }
  M m=yuzey(h,o+d*h.t,d);
  o0=vec4(oktaS(m.n),m.f,su?1:0); o1=vec4(oktaS(h.n),h.t,h.id==2&&h.k>=uBen?3.:float(min(h.id,3))); o2=vec4(m.a*kat,max(dot(m.n,uGun),0.)); o3=vec4(m.e*kat+add+ek,1);
}`;
// 2) gürültülü ışık: güneş diskine gölge ışını + bir sekme ışını + sekmenin gölgesi
export const SEKME = ORTAK + `
out vec4 o0; uniform sampler2D G;
void main(){
  vec4 g=texelFetch(G,ivec2(gl_FragCoord.xy),0); o0=vec4(0); if(g.w<.5) return; tohum(0u);
  vec3 n=oktaA(g.xy),p=uKP+yon(u)*g.z+n*(.004+g.z*4e-5); bool iyi=uKalite>.5;
  vec3 tx=normalize(cross(uGun,vec3(.3,1,.2))),ty=cross(uGun,tx); float a=rnd()*6.2832,rr=sqrt(rnd())*.011; vec3 gd=normalize(uGun+tx*cos(a)*rr+ty*sin(a)*rr);
  float z=rnd()*2.-1.,b=rnd()*6.2832; vec3 rd=normalize(n*1.001+vec3(sqrt(1.-z*z)*vec2(cos(b),sin(b)),z)),gi=vec3(0);
  vec3 ro=p,yr=gd; float tm=170.; int az=110; bool bitti=false; H v; v.id=0; v.n=n; vec3 vp=p;
  for(int k=0;k<3*uBir;k++){
    if(bitti) break; if(k==0&&dot(n,uGun)<=0.) continue;
    if(k==1){ yr=rd; ro=p; tm=iyi?70.:22.; az=iyi?80:40; }
    if(k==2){ yr=uGun; ro=vp; tm=80.; az=44; }
    H h=iz(ro,yr,tm,az,k!=1);
    if(k==0) o0.a=h.id==0?1.:0.;
    else if(k==1){ v=h; if(h.id==0){ gi=gokD(rd); bitti=true; } else { vp=p+rd*h.t+h.n*.004; if(!iyi||dot(h.n,uGun)<=0.){ o0.g=iyi?0.:.4; bitti=true; } } }
    else o0.g=h.id==0?1.:0.;
  }
  if(v.id!=0){ M m=yuzey(v,vp-v.n*.004,rd); gi=boya(m,v,vp,o0.g); }
  o0.rgb=min(gi,vec3(6));
}`;
// 3) keskin ışık: yansıma ışını (su, metal, robot) ve lambaların gölgeli ışığı
export const PARLAK = ORTAK + `
out vec4 o0; uniform sampler2D G,Y,R;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy); vec4 g=texelFetch(G,c,0),y=texelFetch(Y,c,0); o0=vec4(0); if(g.w<.5) return;
  vec3 d=yon(u),n=oktaA(g.xy),mn=oktaA(y.xy),p=uKP+d*g.z+n*(.004+g.z*4e-5),alb=texelFetch(R,c,0).rgb; bool iyi=uKalite>.5,su=y.w>.5;
  vec3 yp=p,yn=mn; float ts=g.z,f=y.z; if(su){ ts=min(-uKP.y/d.y,g.z); yp=uKP+d*ts+vec3(0,.003,0); yn=dalga(yp,ts); f=.02; }
  float kat=frn(yn,d,f)*exp(-pow(ts*uSis,1.6)); vec3 yd=reflect(d,yn); if(su) yd.y=abs(yd.y)+.002; yd=normalize(yd);
  bool yans=su||(f>.05&&g.z<120.&&dot(yd,n)>0.), golgeli=false; H v; v.id=0; v.n=n; v.t=1e3; float gv=0.; vec3 vp=yp,ro,rd,isk=vec3(0);
  for(int k=0;k<(NL+3)*uBir;k++){
    float tm=1.; int az=iyi?110:56; vec3 e=vec3(0);
    if(k==0){ if(!yans) continue; ro=yp; rd=yd; tm=UZAK*.7; }
    else if(k==1){ if(!golgeli) continue; ro=vp; rd=uGun; tm=80.; az=44; }
    else { if(g.z>150.) break; vec3 l; float m; e=alb*lamba(k-2,p,mn,l,m); if(max(e.x,max(e.y,e.z))<.002) continue; ro=p; rd=l; tm=m-(k-2<NL?.8:.02); az=60; }
    H h=iz(ro,rd,tm,az,k!=0);
    if(k==0){ v=h; if(h.id!=0){ vp=ro+rd*h.t+h.n*.004; golgeli=dot(h.n,uGun)>0.; } }
    else if(k==1) gv=h.id==0?1.:0.; else if(h.id==0) isk+=e;
  }
  if(yans){ vec3 r; if(v.id==0) r=gok(yd); else { M m=yuzey(v,vp-v.n*.004,yd); r=sis(boya(m,v,vp,gv),yd,v.t); } isk+=min(r,vec3(400))*kat; }
  o0=vec4(isk,0);
}`;

// Önceki karelerdeki ışınları bu kareye taşı: her piksel onlarca örneğin ortalaması olur
export const ZAMAN = BAS + `
in vec2 u; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform sampler2D A,G,EA,EN,EG; uniform float uSifir; ${KAM}
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy); vec4 a=texelFetch(A,c,0),g=texelFetch(G,c,0); o0=a; o1=vec4(1,0,0,0); if(g.w<.5||uSifir>.5) return;
  float mn=1.,mx=0.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ float s=texelFetch(A,c+ivec2(x,y),0).a; mn=min(mn,s); mx=max(mx,s); }
  vec3 p=eskiYer(uKP+yon(u)*g.z,g.w); vec3 e=eskiUV(p-uOP); if(e.z<=0.||any(lessThan(e.xy,vec2(0)))||any(greaterThan(e.xy,vec2(1)))) return;
  vec2 b=vec2(textureSize(A,0)),q=e.xy*b-.5; ivec2 i=ivec2(floor(q)); vec2 f=q-vec2(i); float t=length(p-uOP),wt=0.,n=0.; vec4 s=vec4(0); vec3 nn=oktaA(g.xy);
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){ ivec2 k=i+ivec2(x,y); vec4 h=texelFetch(EG,k,0); if(h.w!=g.w||abs(h.z-t)>.03*t+.05) continue; if(g.w!=2.&&dot(oktaA(h.xy),nn)<.9) continue; float w=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)+1e-4; s+=texelFetch(EA,k,0)*w; n+=texelFetch(EN,k,0).r*w; wt+=w; }
  if(wt<.01) return; s/=wt; n=min(n/wt+1.,g.w==2.?14.:40.); s.a=clamp(s.a,mn,mx); o0=vec4(mix(s.rgb,a.rgb,1./n),mix(s.a,a.a,1./min(n,18.))); o1=vec4(n,0,0,0);
}`;
export const TEMIZ = BAS + `
in vec2 u; out vec4 o0; uniform sampler2D A,G,Nn; uniform int uAd; ${KAM}
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy),bo=textureSize(A,0); vec4 a=texelFetch(A,c,0),g=texelFetch(G,c,0); o0=a; if(g.w<.5) return;
  vec3 n=oktaA(g.xy),p=yon(u)*g.z; float nn=texelFetch(Nn,c,0).r,la=dot(a.rgb,vec3(.3,.6,.1)),sl=mix(4.,.45,clamp(nn/24.,0.,1.)); vec4 s=a; float w=1.,wa=1.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ if(x==0&&y==0) continue; ivec2 k=c+ivec2(x,y)*uAd; if(any(lessThan(k,ivec2(0)))||any(greaterThanEqual(k,bo))) continue; vec4 h=texelFetch(G,k,0); if(h.w!=g.w) continue;
    vec3 q=yon((vec2(k)+.5)/vec2(bo))*h.z; float e=x*y==0?.6:.36; e*=pow(max(dot(n,oktaA(h.xy)),0.),24.)*exp(-abs(dot(n,q-p))/(.02+.004*g.z)); vec4 b=texelFetch(A,k,0);
    float l=dot(b.rgb,vec3(.3,.6,.1)); float r=e*exp(-abs(l-la)/(sl*(la+.08))); s.rgb+=b.rgb*r; w+=r; if(uAd<3){ s.a+=b.a*e; wa+=e; } }
  o0=vec4(s.rgb/w,s.a/wa);
}`;
export const BIRLES = BAS + `in vec2 u; out vec4 o0; uniform sampler2D A,G,R,E; uniform vec3 uGunR; void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 a=texelFetch(A,c,0),r=texelFetch(R,c,0); vec3 e=texelFetch(E,c,0).rgb; o0=vec4(min(r.rgb*(a.rgb+uGunR*r.a*a.a)+e,vec3(900)),1); if(any(isnan(o0))) o0=vec4(0,0,0,1); }`;
const KESKIN = `vec3 keskin(sampler2D t,vec2 u){ vec2 b=vec2(textureSize(t,0)),p=u*b,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=(c+w2/w)/b,a=(c-1.)/b,z=(c+2.)/b;
  vec4 r=vec4(texture(t,m).rgb,1.)*w.x*w.y+vec4(texture(t,vec2(m.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture(t,vec2(m.x,z.y)).rgb,1.)*w.x*w3.y+vec4(texture(t,vec2(a.x,m.y)).rgb,1.)*w0.x*w.y+vec4(texture(t,vec2(z.x,m.y)).rgb,1.)*w3.x*w.y; return max(r.rgb/r.a,0.); }`;
// Kenar yumuşatma: titreyen kamerayla biriken kareler
export const TAA = BAS + `
in vec2 u; out vec4 o0; uniform sampler2D A,G,EA; uniform float uSifir; ${KAM}
${KESKIN}
vec3 s(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 g(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),1e-3); }
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy); vec3 a=s(texelFetch(A,c,0).rgb),m=vec3(0),v=vec3(0); float zt=1e9; vec4 gg=texelFetch(G,c,0),gz=gg; ivec2 zc=c;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec3 k=s(texelFetch(A,c+ivec2(x,y),0).rgb); m+=k; v+=k*k; vec4 h=texelFetch(G,c+ivec2(x,y),0); if(h.z>0.&&h.z<zt){ zt=h.z; gz=h; zc=c+ivec2(x,y); } }
  m/=9.; v=sqrt(max(v/9.-m*m,0.)); vec2 bo=vec2(textureSize(A,0)); vec3 e=eskiUV(eskiYer(uKP+yon((vec2(zc)+.5)/bo)*gz.z,gz.w)-uOP); vec2 q=u-(((vec2(zc)+.5)/bo)-e.xy)+(uOKay-uKay)*.5;
  if(uSifir>.5||e.z<=0.||any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)))){ o0=vec4(g(a),1); return; }
  float hz=length((q-u)*bo); vec3 h=s(keskin(EA,q)); h=clamp(h,m-v*1.1,m+v*1.1); o0=vec4(g(mix(h,a,gz.w>1.5?.28:mix(.1,.2,clamp(hz*.12,0.,1.)))),1);
}`;
export const ASAGI = BAS + `in vec2 u; out vec4 o0; uniform sampler2D A; uniform float uIlk; void main(){ vec2 p=1./vec2(textureSize(A,0)); vec3 c=vec3(0); float w=0.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec3 k=texture(A,u+vec2(x,y)*p*1.2).rgb; float e=uIlk>.5?1./(1.+max(k.r,max(k.g,k.b))*.15):1.; c+=k*e; w+=e; } o0=vec4(c/w,1); }`;
export const YUKARI = BAS + `in vec2 u; out vec4 o0; uniform sampler2D A; void main(){ vec2 p=1./vec2(textureSize(A,0)); vec3 c=texture(A,u).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i<2?1:-1,i%2==0?1:-1); c+=texture(A,u+d*p).rgb*2.+texture(A,u+vec2(i<2?d.x:0.,i<2?0.:d.y)*p*1.4).rgb; } o0=vec4(c/16.*.62,.0); }`;
export const POZ = BAS + `in vec2 u; out vec4 o0; uniform sampler2D A,E; uniform float uHiz; void main(){ float l=0.; for(int i=0;i<36;i++){ vec2 q=vec2(float(i%6)+.5,float(i/6)+.5)/6.; l+=log(dot(texture(A,q).rgb,vec3(.21,.72,.07))+1e-3); } l=exp(l/36.); float h=clamp(.255/pow(l+.01,.72),.35,3.2),e=texelFetch(E,ivec2(0),0).r; o0=vec4(e>0.?mix(e,h,uHiz):h); }`;
export const SON = BAS + `
in vec2 u; out vec4 o0; uniform sampler2D A,B,P; uniform float uZ,uVur,uPil; uniform vec2 uCik;
${KESKIN}
vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
void main(){
  vec2 p=1./vec2(textureSize(A,0)); vec2 k=(u-.5)*dot(u-.5,u-.5)*.012*uVur; vec3 c=keskin(A,u); if(uVur>.01) c.r=texture(A,u+k*3.).r;
  vec3 n=(texture(A,u+vec2(p.x,0)).rgb+texture(A,u-vec2(p.x,0)).rgb+texture(A,u+vec2(0,p.y)).rgb+texture(A,u-vec2(0,p.y)).rgb)*.25; vec3 s=c+(c-n)*.8; c=clamp(s,min(c,n)*.72,max(c,n)*1.3);
  c+=texture(B,u).rgb*.075; c*=texelFetch(P,ivec2(0),0).r*1.38; vec2 q=u-.5; c*=1.-dot(q,q)*.55; c=aces(c);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.22-uPil*.85); c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.22); c+=uVur*vec3(.35,.0,.0)*dot(q,q);
  c+=(fract(sin(dot(gl_FragCoord.xy+uZ,vec2(12.9898,78.233)))*43758.545)-.5)*.014; o0=vec4(c,1);
}`;
export const TOZ_K = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 r; uniform vec3 uKP,uKX,uKY,uKZ; uniform vec2 uTan,uBoy; out vec4 v; out float z; out vec2 s;
void main(){ vec3 q=a.xyz-uKP; z=dot(q,uKZ); vec2 p=vec2(dot(q,uKX),dot(q,uKY))/(max(z,.01)*uTan); gl_Position=z<.2?vec4(9):vec4(p,0,1); gl_PointSize=clamp(a.w/(max(z,.2)*uTan.y)*uBoy.y,1.,uBoy.y*.4); v=r; s=p*.5+.5; }`;
export const TOZ_P = `#version 300 es
precision highp float; precision highp sampler2D; in vec4 v; in float z; in vec2 s; out vec4 o; uniform sampler2D G; uniform vec2 uBoy; void main(){ float t=texelFetch(G,ivec2(gl_FragCoord.xy),0).z; float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,d)*clamp((t-z)*2.,0.,1.)*abs(v.a); if(a<.002) discard; o=vec4(v.rgb*a,v.a<0.?0.:a); }`;
