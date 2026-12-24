/* La chevelure de Mèche Courte, en WebGL2 sans bibliothèque.
   Une seule simulation : chaque mèche est une courbe de NP points tirée vers une pose par des ressorts.
   Chaque mèche porte quelques rubans ; les cheveux, les reflets et les ombres sont calculés au pixel.
   Repère : y vers le haut, l'écran fait à peu près 4 unités de haut au repos. */
import { TEINTES } from './teintes.js';
import { ciseaux as mailleCiseaux, chouchou, buste, cape } from './mailles.js';

export const NP = 36;
const SEG = Math.min(innerWidth, innerHeight) < 700 ? 42 : 68, COL = NP + 2;
export const doux = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const mel = (a, b, k) => a + (b - a) * k;
export function alea(n) { let a = n | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

/* matrices 4x4 en colonnes */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const persp = (f, a, n, z) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); };
const ortho = (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
const nor = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const cro = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vue = (e, c, r = 0) => { const z = nor([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = nor(cro([Math.sin(r), Math.cos(r), 0], z)), y = cro(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
export const rot = (rx, ry, rz) => { const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz); return mul(new Float32Array([e, f, 0, 0, -f, e, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), mul(new Float32Array([c, 0, -d, 0, 0, 1, 0, 0, d, 0, c, 0, 0, 0, 0, 1]), new Float32Array([1, 0, 0, 0, 0, a, b, 0, 0, -b, a, 0, 0, 0, 0, 1]))); };
export const place = (m, x, y, z, k = 1) => { const o = new Float32Array(m); for (let i = 0; i < 12; i++) o[i] *= k; o[12] = x; o[13] = y; o[14] = z; return o; };

const COURBE = `
uniform highp sampler2D G; const float NP=${NP}.;
vec4 lit(int i,int g){return texelFetch(G,ivec2(clamp(i,0,${NP - 1}),g),0);}
void courbe(float s,int g,out vec4 p,out vec3 d){
  float x=clamp(s,0.,1.)*(NP-1.); int i=int(min(floor(x),NP-2.)); float t=x-float(i);
  vec4 p0=lit(i-1,g),p1=lit(i,g),p2=lit(i+1,g),p3=lit(i+2,g);
  vec4 k1=.5*(p2-p0),k2=p0-2.5*p1+2.*p2-.5*p3,k3=.5*(3.*(p1-p2)+p3-p0);
  p=p1+t*(k1+t*(k2+t*k3)); d=(k1+t*(2.*k2+3.*t*k3)).xyz;
}`;
/* ombres douces : la lumière s'éteint peu à peu dans l'épaisseur des cheveux */
const OMBRE = `
uniform highp sampler2D S; uniform mat4 LM; uniform float ST;
float bruit(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float ombre(vec3 p,float k,float r){
  vec4 q=LM*vec4(p,1.); vec3 c=q.xyz*.5+.5; if(abs(q.x)>.98||abs(q.y)>.98) return 1.;
  float a=bruit(gl_FragCoord.xy)*6.2832,o=0.; mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
  for(int i=0;i<7;i++){ float t=(float(i)+.5)/7.; float b=float(i)*2.39996; vec2 e=m*vec2(cos(b),sin(b))*sqrt(t)*r*ST; float z=texture(S,c.xy+e).r; o+=exp(-max(0.,(c.z-z)*16.-.05)*k); }
  return o/7.;
}`;
const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec4 a; // meche, x dans la meche, z dans la meche, largeur
layout(location=1) in vec4 b; // graine, ton, vagabondage, genre (0 corps, 1 surface, 2 cheveu seul)
invariant gl_Position; uniform mat4 PV; uniform vec3 OEIL; uniform float LN, PXL, FOU, INCL; uniform int PASSE;
${COURBE}
out vec4 vA; /* u, s, q, ton */ out vec3 vP, vT, vX; out vec4 vB; /* graine, pointe, genre, longueur du bout */ out vec3 vC; /* occlusion, largeur*/
void main(){
  int id=gl_VertexID; float t=float(id>>1)/${SEG}.; float u=float(id&1)*2.-1.;
  int g=int(a.x+.5)+(PASSE==1?int(LN+.5):0);
  vec4 i0=texelFetch(G,ivec2(${NP},g),0), i1=texelFetch(G,ivec2(${NP + 1},g),0);
  if(i0.y<=i0.x+.004||i1.w<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
  float s=mix(i0.x,i0.y,t); vec4 p; vec3 d; courbe(s,g,p,d);
  vec3 T=normalize(d+vec3(0.,-1e-5,0.)), V=normalize(OEIL-p.xyz);
  vec3 X=cross(T,V); float lx=length(X); X=lx>.02?X/lx:vec3(1.,0.,0.); vec3 Z=cross(X,T);
  float w=p.w; float bout=1.-i0.z*smoothstep(.62,1.,(s-i0.x)/(i0.y-i0.x))*.72;
  bool seul=b.w>1.5; float ph=b.x*37.;
  float ox=a.y+b.z*sin(s*7.+ph)*.5, oz=a.z+b.z*cos(s*5.3+ph*1.7)*.5;
  float lar=a.w*w*bout;
  if(seul){ ox*=1.+FOU*(.25+.5*s)*(1.+.6*sin(s*9.+ph)); oz*=1.2; lar=max(a.w*.004,PXL*distance(OEIL,p.xyz)*.55); }
  float q=ox+(seul?0.:u*a.w);
  vec3 P=p.xyz+X*(ox*w*bout+u*lar)+Z*(oz*w*bout*.8-(seul?0.:u*u*a.w*w*.42)+(seul?0.:INCL*u*a.w*w*(fract(ph*.731)>.5?1.:-1.)*(.6+.8*fract(ph*1.37))));
  vA=vec4(u,s,clamp(q,-1.,1.),b.y); vP=P; vT=T; vX=X; vB=vec4(b.x,i0.z,b.w,i0.y); vC=vec3(clamp(.5+.5*oz,0.,1.)*i1.y,a.w,i0.x);
  gl_Position=PV*vec4(P,1.);
}`;
const FS_OMBRE = `#version 300 es
precision highp float; in vec4 vA; in vec4 vB; void main(){ if(abs(vA.x)>.86||vB.z>1.5) discard; }`;
/* temps : 0 tout en une fois ; 1 le cheveu visible seulement (profondeur) ; 2 l'éclairage, une seule fois par pixel */
const FS = (fin, temps = 0) => `#version 300 es
${temps ? '#define TEMPS' + temps : ''}
${fin ? '#define FIN' : ''}
precision highp float; precision highp int;
in vec4 vA; in vec3 vP, vT, vX; in vec4 vB; in vec3 vC; out vec4 o;
uniform sampler2D M; uniform vec3 OEIL, A[4], B[4], L1, C1, L2, C2, CIEL, SOL, BRUME; uniform vec4 F; /* front de teinture : x,y,rayon,douceur */ uniform vec4 BR; /* debut, fin, force, reflet */ uniform vec3 SPOT; uniform float EXPO,PZ,AMB;
${OMBRE}
vec3 film(vec3 x){x*=EXPO; float y=dot(x,vec3(.3,.6,.1)); x=mix(x,vec3(y),.1+.35*smoothstep(.35,1.6,y)); x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.),vec3(1./2.2));}
void main(){
  float u=vA.x,s=vA.y,q=vA.z; bool seul=vB.z>1.5; float c=vB.x*7.31+u*vC.y*1.25;
  vec4 m1=texture(M,vec2(c*.32,s*1.3+vB.x)), m2=texture(M,vec2(c*1.6+.37,s*1.1+vB.x*3.));
  float g=(m1.r-.5)*1.25+(m2.r-.5)*.95; if(seul){g=vA.w*.5;m1.b=.5;m2.b=.5;}
  float al=1.;
  if(!seul){ al=1.-smoothstep(-.12,.12,abs(u)-.72-(m2.b-.5)*.62-(m1.b-.5)*.3);
    float fin=vB.w-mix(.012,.16,vB.y)*(m2.b*.6+m1.b*.5); al*=1.-smoothstep(-.004,.006,s-fin); al*=smoothstep(-.003,.003,s-vC.z-.022*(m2.b*.6+m1.b*.6)); }
  else al=.55*(1.-smoothstep(vB.w-.06,vB.w,s));
#ifdef TEMPS2
  al=1.;
#else
  if(al<.06) discard;
#endif
#ifdef TEMPS1
  o=vec4(film(A[1]*.3),al); return;
#endif
#ifdef FIN
  float rel=seul?0.:(g*.55-u*u*.9)*vC.y*.13; gl_FragDepth=gl_FragCoord.z+(-rel)*PZ*(1.-gl_FragCoord.z)*(1.-gl_FragCoord.z);
#endif
  vec3 T=normalize(vT),V=normalize(OEIL-vP),X=normalize(vX),Z=normalize(cross(X,T));
  float qq=clamp(q*.92+(seul?0.:u*.22)+(m1.g-.5)*.5+(m2.g-.5)*.55,-1.,1.);
  vec3 N=normalize(X*qq+Z*sqrt(max(.04,1.-qq*qq)));
  /* teinture : elle gagne depuis l'endroit touche */
  float fr=1.-smoothstep(F.z-F.w,F.z,distance(vP.xy,F.xy)+g*.16);
  vec3 cr=mix(A[0],B[0],fr),cm=mix(A[1],B[1],fr),cp=mix(A[2],B[2],fr),cl=mix(A[3],B[3],fr);
  float cle=clamp(1.-pow(length((vP.xy-SPOT.xy)/SPOT.z),2.)*.55,0.03,1.);
  float om=ombre(vP+N*.02,2.1,4.5); float occ=mix(.32,1.,smoothstep(.1,.95,vC.x));
  vec3 base=mix(cm,cp,clamp(.22+.5*g+.2*s,0.,1.))*.62; base=mix(cr,base,clamp(.3+.7*occ*(.45+.55*om),0.,1.));
  float tl=dot(T,L1), sl=sqrt(max(0.,1.-tl*tl)), wr=clamp(dot(N,L1)*.6+.4,0.,1.);
  vec3 col=base*C1*(wr*wr*.95*sl+.06)*om*cle;
  col+=base*mix(SOL,CIEL,N.y*.5+.5)*(.35+.65*occ)*AMB;
  /* deux reflets : un blanc et serre, un colore et large, decales de chaque cote */
  vec3 H=normalize(L1+V); float gl=.12+3.4*m2.a*m2.a*(.4+m1.a);
  float t1=dot(normalize(T+N*(-.10+g*.10)),H), t2=dot(normalize(T+N*(.14+g*.16)),H);
  float r1=pow(max(0.,1.-t1*t1),150.), r2=pow(max(0.,1.-t2*t2),26.); float dv=smoothstep(-.25,.6,dot(N,L1));
  vec3 lum=mix(vec3(1.),cl,.7);
  col+=C1*cle*om*dv*occ*BR.w/(1.+2.2*dot(cp,vec3(.3,.6,.1)))*(lum*r1*.38*gl+cp*r2*.95*(.6+.5*g+.4));
  /* contre-jour : la lumiere passe a travers les bords */
  float bord=pow(clamp(1.-dot(N,V),0.,1.),2.2); vec3 H2=normalize(L2+V); float t3=dot(normalize(T+N*g*.12),H2);
  col+=C2*(cp*1.2+cl*.12)*(bord*.55*clamp(dot(N,L2)+.55,0.,1.)+pow(max(0.,1.-t3*t3),60.)*.3*clamp(dot(N,L2)+.3,0.,1.))*(.4+.6*occ);
  if(seul) col=col*1.25+C2*cp*.25;
  col*=1.+g*.16;
  float dz=distance(OEIL,vP); col=mix(col,BRUME,smoothstep(BR.x,BR.y,dz)*BR.z);
  o=vec4(film(col),al);
}`;
/* objets pleins : metal, platre */
const VO = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; uniform mat4 PV,MO; out vec3 vP,vN; out vec2 vU; out vec3 vL;
void main(){ vec4 q=MO*vec4(p,1.); vP=q.xyz; vN=mat3(MO)*n; vU=t; vL=p; gl_Position=PV*q; }`;
const FO = `#version 300 es
precision highp float; in vec3 vP,vN,vL; in vec2 vU; out vec4 o;
uniform vec3 OEIL,L1,C1,L2,C2,CIEL,SOL,BRUME,TEINTE,SPOT; uniform vec4 BR; uniform float EXPO; uniform int GENRE;
${OMBRE}
vec3 film(vec3 x){x*=EXPO; float y=dot(x,vec3(.3,.6,.1)); x=mix(x,vec3(y),.1+.35*smoothstep(.35,1.6,y)); x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.),vec3(1./2.2));}
float boite(vec2 p,vec2 c,vec2 d,float f){vec2 q=abs(p-c)-d; return (1.-smoothstep(-f,f,q.x))*(1.-smoothstep(-f,f,q.y));}
/* plateau photo refletant : grandes boites a lumiere, mur teinte, sol sombre */
vec3 studio(vec3 r,float f){
  vec3 c=mix(SOL*.5,CIEL*1.6,smoothstep(-.6,.9,r.y)); c+=BRUME*.55*smoothstep(.2,-.9,r.z);
  vec2 h=vec2(atan(r.x,r.z),r.y);
  c+=C1*(1.5*boite(h,vec2(-.7,.62),vec2(.55,.2),.05+f)+1.1*boite(h,vec2(1.5,.1),vec2(.12,.8),.04+f)+.9*boite(h,vec2(-2.1,.0),vec2(.16,.9),.05+f)+.5*boite(h,vec2(.35,-.55),vec2(.7,.07),.05+f));
  c+=C2*.8*boite(h,vec2(2.6,.4),vec2(.4,.5),.1+f); return c;
}
void main(){
  vec3 N=normalize(vN),V=normalize(OEIL-vP); if(dot(N,V)<0.) N=-N; vec3 col; float om=ombre(vP+N*.03,3.,2.);
  if(GENRE==0){
    float br=sin(vU.x*900.)*.5+sin(vU.x*2311.+2.)*.5; N=normalize(N+vec3(.0,.012*br,.0)); vec3 R=reflect(-V,N); float fr=pow(1.-clamp(dot(N,V),0.,1.),5.);
    vec3 e=studio(R,.03)*.75+studio(normalize(R+vec3(.0,.09*br,.02)),.2)*.25; col=e*mix(TEINTE,vec3(1.),fr)*(.45+.55*om);
    float d=max(0.,dot(N,normalize(L1+V))); col+=C1*pow(d,240.)*2.*om; col*=mix(1.,.55,vU.y);
  } else {
    float w=clamp(dot(N,L1)*.62+.38,0.,1.); col=TEINTE*(C1*w*w*om+mix(SOL,CIEL,N.y*.5+.5)); float b=pow(1.-clamp(dot(N,V),0.,1.),3.); col+=TEINTE*C2*b*.9*clamp(dot(N,L2)+.6,0.,1.);
    float d=max(0.,dot(N,normalize(L1+V))); col+=C1*pow(d,38.)*.10*om+TEINTE*TEINTE*(1.-w)*w*.35*C1; }
  col=mix(col,BRUME,smoothstep(BR.x,BR.y,distance(OEIL,vP))*BR.z); o=vec4(film(col),1.);
}`;
/* mur du fond et lettres */
const VM = `#version 300 es
precision highp float; uniform mat4 PV; uniform vec4 Q; uniform float QZ; out vec2 vU; out vec3 vP; void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vU=vec2(c.x,1.-c.y); vP=vec3(Q.xy+(c*2.-1.)*Q.zw,QZ); gl_Position=PV*vec4(vP,1.); }`;
const FM = `#version 300 es
precision highp float; in vec2 vU; in vec3 vP; out vec4 o; uniform sampler2D N; uniform vec3 MUR,MUR2,C1,CIEL,OEIL,SPOT,LET; uniform float EXPO,ALPHA; uniform int LETTRES; uniform float OMB;
${OMBRE}
vec3 film(vec3 x){x*=EXPO; float y=dot(x,vec3(.3,.6,.1)); x=mix(x,vec3(y),.1+.35*smoothstep(.35,1.6,y)); x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.),vec3(1./2.2));}
void main(){
  if(LETTRES==1){ vec2 px=1./vec2(textureSize(N,0)); float a=texture(N,vU).a; if(a*ALPHA<.04) discard;
    float h=texture(N,vU+px*vec2(-3.,-4.),1.5).a, b=texture(N,vU+px*vec2(3.,4.),1.5).a; float re=(b-h);
    float om=ombre(vP+vec3(0.,0.,.12),2.4,4.); float cle=clamp(1.-pow(length((vP.xy-SPOT.xy)/SPOT.z),2.)*.4,.1,1.);
    vec3 c=LET*(C1*(.42+.5*re)*om*cle+CIEL*1.1); c+=C1*max(re,0.)*.1*om; o=vec4(film(c),a*ALPHA); return; }
  float d=length((vP.xy-SPOT.xy)*vec2(.8,1.)/SPOT.z); float om=mix(1.,ombre(vP,2.2,7.),.75);
  vec3 c=mix(MUR,MUR2,smoothstep(.1,1.7,d)); c*=mix(OMB,1.06,om); o=vec4(film(c),1.);
}`;
const VP = `#version 300 es
out vec2 u; void main(){ vec2 c=vec2((gl_VertexID<<1)&2,gl_VertexID&2); u=c; gl_Position=vec4(c*2.-1.,0.,1.); }`;
const FLOU = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D I; uniform vec2 D; uniform float SEUIL;
void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<13;i++){ float a=float(i)*2.39996,r=sqrt(float(i)/13.); vec3 t=texture(I,u+vec2(cos(a),sin(a))*r*D).rgb; float l=dot(t,vec3(.3,.6,.1)); float k=1.+l*l*3.; t=max(vec3(0.),t-SEUIL)/(1.-SEUIL); c+=t*k; w+=k; } o=vec4(c/w,1.); }`;
const FIN = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D I,Z,B1,B2; uniform vec4 FO; /* foyer, plage, force, halo */ uniform vec2 R; uniform float T,GR,VI; uniform vec2 PL;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  float z=texture(Z,u).r; float d=2.*PL.x*PL.y/(PL.y+PL.x-(2.*z-1.)*(PL.y-PL.x));
  float coc=clamp((abs(d-FO.x)-FO.y)/FO.y*FO.z,0.,1.); vec3 n=texture(I,u).rgb, b=texture(B1,u).rgb; vec3 c=mix(n,b,smoothstep(0.,.8,coc));
  vec3 ha=texture(B2,u).rgb; c+=ha*FO.w*vec3(1.,.82,.74)*(1.-c*.6);
  vec2 q=(u-.5)*vec2(1.,.9); c*=1.-VI*smoothstep(.12,.62,dot(q,q)*1.6);
  float g=h(u*R/1.35+fract(T)*vec2(17.,31.))-.5; float l=dot(c,vec3(.3,.6,.1)); c+=g*GR*(1.-.6*l);
  c=mix(c,c*c*(3.-2.*c),.18); o=vec4(c,1.);
}`;

/* sans vraie carte graphique, on garde les images fixes : la page reste rapide */
/* ?scene=1 dans l'adresse : la scene animee reste, a pleine qualite, meme sans carte graphique (captures) */
const force = () => window.__essai || new URLSearchParams(location.search).has('scene');
export function possible() {
  try { const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !force() }); if (!g) return false; const ok = g.getParameter(g.MAX_VERTEX_TEXTURE_IMAGE_UNITS) > 0; const e = g.getExtension('WEBGL_lose_context'); e && e.loseContext(); return ok; } catch (e) { return false; }
}
/* texture de cheveux : ton, pente, hasard du bout, eclat. Les mipmaps effacent les details trop fins. */
function mecheTexture() {
  const W = 512, H = 64, r = alea(11), px = new Uint8Array(W * H * 4), L = new Float32Array(W * H);
  const oct = [[256, .5], [128, .32], [48, .3]].map(([n, a]) => { const v = [], q = []; for (let i = 0; i < n; i++) { v.push([r(), r(), r() * 6.28, r(), r() * 6.28]); q.push(r()); } return { n, a, v }; });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (const { n, a, v } of oct) { const f = x / W * n + .35 * Math.sin(y / H * 6.283 + x / W * 12.566), i = Math.floor(f), k = f - i, w = k * k * (3 - 2 * k), V = j => { const e = v[((j % n) + n) % n]; return e[0] + .22 * Math.cos(y / H * 6.283 + e[2]) * e[1] + .16 * Math.cos(y / H * 12.566 + e[4]) * e[3]; }; t += a * ((V(i) * (1 - w) + V(i + 1) * w) - .5); } L[y * W + x] = t; }
  const bouts = Array.from({ length: W }, () => r()), ecl = Array.from({ length: W }, () => r());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, t = L[y * W + x], d = L[y * W + (x + 2) % W] - L[y * W + (x + W - 2) % W]; px[o] = Math.max(0, Math.min(255, 128 + t * 200)); px[o + 1] = Math.max(0, Math.min(255, 128 - d * 230)); px[o + 2] = 255 * (.5 * bouts[x >> 2 << 2] + .5 * bouts[x]); px[o + 3] = 255 * Math.min(1, Math.max(0, .5 + t * .9) * (.4 + .8 * ecl[x >> 1 << 1])); }
  return { W, H, px };
}

/* Téléphone : la netteté suit l'appareil. Si baisser ne change rien (économie d'énergie, 30 images par seconde), on n'insiste pas. */
function rythme(min) {
  let t = [], q = 1, avant = 0, qa = 1, sans = 0, pause = 4, haut = 0, somme = 0; const r = { q: 1, trop: false };
  r.mesure = ms => {
    if (ms > 900 || pause-- > 0) return false; pause = 0; t.push(ms); somme += ms; if (t.length < 12 && (somme < 900 || t.length < 4)) return false; somme = 0; const m = t.sort((a, b) => a - b)[t.length >> 1]; t = [];
    if (m <= 20.5) { avant = sans = haut = 0; return false; }
    if (avant && m > avant * .9) { if (++sans > 1) { pause = 600; avant = sans = 0; if (m > 29 && m < 36) { r.q = q = qa; return true; } return false; } } else { sans = 0; qa = q; }
    const n = Math.max(min, m > 110 ? 0 : q * Math.max(.62, Math.min(.88, Math.sqrt(15 / m)))); if (n === q) { if (m > 75 && ++haut > 1) r.trop = true; avant = 0; return false; }
    avant = m; q = r.q = n; pause = 3; return true;
  };
  return r;
}

export class Scene {
  constructor(o) {
    this.o = Object.assign({ meches: 170, rubans: 7, seuls: 5, dprMax: 2, graine: 5, teinte: 'henne', ombre: 1024, fin: true, garder: false, leger: false }, o); this.c = this.o.canvas;
    const gl = this.gl = this.c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: this.o.garder });
    if (!gl) throw new Error('webgl2');
    this.np = NP; this.N = this.o.meches; const N = this.N, r = alea(this.o.graine);
    this.h = Array.from({ length: N }, (_, i) => ({ i, f: (i + .5) / N, a: r(), b: r(), c: r(), d: r(), e: r(), g: r() }));
    /* tirage sans grappe : les meches voisines en numero sont dispersees dans l'espace */
    this.P = new Float32Array(N * NP * 4); this.Q = new Float32Array(N * NP * 3); this.cible = new Float32Array(N * NP * 4);
    this.tex = new Float32Array(N * 2 * COL * 4); this.debut = new Float32Array(N); this.fin = new Float32Array(N).fill(1); this.pointe = new Float32Array(N).fill(1);
    this.tombe = Array.from({ length: N }, () => null); this.poses = {}; this.objets = [];
    this.teinte = this.o.teinte; this.A = this.pal(this.teinte); this.B = this.A; this.front = { x: 0, y: 0, r: 99 };
    this.t = 0; this.vent = 1; this.fou = 1; this.pousse = { x: 0, y: 0, vx: 0, f: 0, r: .75 };
    this.cam = { oeil: [0, 0, 8.6], vise: [0, 0, 0], roul: 0, fov: 26 };
    this.lum = { cle: [-.5, .62, .6], c1: [2.5, 2.25, 2.1], contre: [.7, .35, -.6], c2: [1.6, 1.2, 1.2], ciel: [.25, .16, .2], sol: [.10, .04, .07], brume: [.05, .012, .035], bd: 8.4, bf: 10.3, bm: .9, reflet: 1, spot: [0, .3, 3.2], expo: .72, mur: [.8, .4, .47], mur2: [.35, .1, .16], foyer: 8, plage: 1.2, flou: 1, halo: .22, grain: .05, vignette: .5, ombremur: .5, murz: -3, portee: 3.6, amb: 1 };
    this.lettres = null; this.prepare(); this.semer();
    this.c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdu = true; if (this.quandPerdu) this.quandPerdu(); });
  }
  pal(n) { const t = TEINTES[n]; return new Float32Array([t.r, t.m, t.p, t.l].flatMap(lin)); }
  prog(v, f) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); p['s' + t] = x; } gl.linkProgram(p); return { p, u: {} }; }
  va(P) { const gl = this.gl; if (!P.ok) { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error([gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map(t => gl.getShaderInfoLog(P.p['s' + t])).join('\n') + gl.getProgramInfoLog(P.p)); const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i), k = a.name.replace('[0]', ''); P.u[k] = gl.getUniformLocation(P.p, a.name); } P.ok = true; } gl.useProgram(P.p); return P.u; }
  texture(w, h, fi, f, t, d, mag, wrap) { const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, fi, w, h, 0, f, t, d || null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE); return x; }
  prepare() {
    const gl = this.gl; const deux = this.o.leger; this.pc = this.prog(VS, FS(this.o.fin && !deux, deux ? 2 : 0)); if (deux) this.pa = this.prog(VS, FS(false, 1)); this.po = this.prog(VS, FS_OMBRE); this.pb = this.prog(VO, FO); this.pm = this.prog(VM, FM); this.pf = this.prog(VP, FLOU); this.pl = this.prog(VM, `#version 300 es
precision mediump float; in vec2 vU; uniform sampler2D N; void main(){ if(texture(N,vU).a<.5) discard; }`); this.pz = this.prog(VP, FIN);
    this.pbo = this.prog(VO, `#version 300 es
precision mediump float; void main(){}`);
    this.G = this.texture(COL, this.N * 2, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.NEAREST);
    const m = mecheTexture(); this.M = this.texture(m.W, m.H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, m.px, gl.LINEAR, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    this.carte(); this.vide = gl.createVertexArray();
  }
  carte() { const gl = this.gl, n = this.o.ombre; if (this.S) { gl.deleteTexture(this.S); gl.deleteFramebuffer(this.fs); } this.S = this.texture(n, n, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, gl.NEAREST); this.fs = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.S, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
  semer() {
    const gl = this.gl, r = alea(this.o.graine + 1), D = [], N = this.N, K = this.o.rubans;
    for (let k = 0; k < K + this.o.seuls; k++) for (let i = 0; i < N; i++) {
      const seul = k >= K, an = (k * 2.4 + r() * 1.2), ra = k === 0 ? 0 : .32 + .4 * r();
      if (seul) { const x = (r() * 2 - 1); D.push(i, x * 1.15, .5 + r() * .6, .5 + r() * .5, r(), r() * 2 - 1, .5 + r() * .6, 2); }
      else D.push(i, k === 0 ? 0 : Math.cos(an) * ra * 1.05, k === 0 ? -.35 : Math.sin(an) * ra + .12, k === 0 ? .98 : .62 - .3 * k / K + r() * .12, r(), r() * 2 - 1, k === 0 ? .04 : .16 + r() * .26, k < 3 ? 0 : 1);
    }
    this.nb = D.length / 8; this.nr = N * K; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.STATIC_DRAW);
    for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  }
  /* maille : { p, n, t, i } */
  objet(m, o) { const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); const n = m.p.length / 3, d = new Float32Array(n * 8); for (let i = 0; i < n; i++) d.set([m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2], m.n[i * 3], m.n[i * 3 + 1], m.n[i * 3 + 2], m.t[i * 2], m.t[i * 2 + 1]], i * 8); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); [[3, 0], [3, 12], [2, 24]].forEach(([k, q], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, q); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.i), gl.STATIC_DRAW); gl.bindVertexArray(null); const x = Object.assign({ v, n: m.i.length, m: rot(0, 0, 0), genre: 0, teinte: [.93, .9, .9], vu: true }, o); this.objets.push(x); return x; }
  paireCiseaux() { const [a, b, v] = mailleCiseaux(); this.cis = [this.objet(a, { vu: false }), this.objet(b, { vu: false }), this.objet(v, { vu: false, teinte: [.8, .5, .36] })]; }
  mannequin() { this.bus = [this.objet(buste(), { genre: 1, teinte: lin('#e58b9d') }), this.objet(cape(), { genre: 1, teinte: lin('#44143a') })]; }
  chouchous() { this.chou = [0, 1].map(() => this.objet(chouchou(), { vu: false, genre: 1, teinte: lin('#3f1236') })); }
  /* place la paire : centre du pivot, ouverture, inclinaison, taille */
  tient(x, y, z, ouv, rx, ry, rz, k) { const g = place(rot(rx, ry, rz), x, y, z, k); this.cis[0].m = mul(g, rot(0, 0, -ouv)); this.cis[1].m = mul(g, rot(0, 0, ouv)); this.cis[2].m = g; }
  /* texte du decor : dessine avec la vraie police, eclaire et ombre comme le reste */
  ecrit(lignes, x, y, l, z, coul) {
    const gl = this.gl, c = document.createElement('canvas'), F = 300, k = c.getContext('2d'); k.font = `${F}px Shrikhand`; const m = lignes.map(t => k.measureText(t).width), W = Math.max(...m), int = .84; c.width = Math.ceil(W + 60); c.height = Math.ceil(F * (1.18 + int * (lignes.length - 1)) + 40);
    k.font = `${F}px Shrikhand`; k.fillStyle = '#fff'; lignes.forEach((t, i) => k.fillText(t, 30 + (i % 2 ? W - m[i] : 0), 20 + F * (.92 + int * i)));
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.lettres = { t, x, y, l: l / 2, h: l / 2 * c.height / c.width, z, a: 1, c: coul || [.95, .8, .78] }; return this.lettres;
  }
  /* une pose : fonction (meche, s) -> [x, y, z, demi-largeur], plus debut/fin/pointe par meche */
  pose(nom, f, par) { const N = this.N, d = new Float32Array(N * NP * 4), e = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const h = this.h[i]; for (let j = 0; j < NP; j++) d.set(f(h, j / (NP - 1)), (i * NP + j) * 4); if (d[(i * NP) * 4 + 1] > 2 && nom[0] !== '_') d[i * NP * 4 + 1] += 3.4; const q = par ? par(h) : null; e.set(q || [0, 1, 1], i * 3); } this.poses[nom] = { d, e }; }
  /* melange deux poses ; chaque meche part un peu apres sa voisine */
  vise(a, b, k) { this.mix = [a, b, k]; }
  viser() {
    const [a, b, k] = this.mix, A = this.poses[a], B = this.poses[b] || A, C = this.cible, N = this.N;
    for (let i = 0; i < N; i++) { const h = this.h[i], ret = .35 * h.g, q = doux(0, 1, Math.min(1, Math.max(0, (k * 1.35 - ret)))); const o = i * NP * 4; for (let j = 0; j < NP * 4; j++) C[o + j] = A.d[o + j] + (B.d[o + j] - A.d[o + j]) * q; const e = i * 3; this.debut[i] = mel(A.e[e], B.e[e], q); this.fin[i] = mel(A.e[e + 1], B.e[e + 1], q); this.pointe[i] = mel(A.e[e + 2], B.e[e + 2], q); }
  }
  net() { this.viser(); for (let i = 0; i < this.N * NP; i++) { for (let q = 0; q < 3; q++) { this.P[i * 4 + q] = this.cible[i * 4 + q]; this.Q[i * 3 + q] = 0; } this.P[i * 4 + 3] = this.cible[i * 4 + 3]; } }
  avance() {
    this.t += 1 / 60; const { P, Q, cible: C, N, t, pousse: u } = this; this.viser(); const ve = this.vent;
    for (let i = 0; i < N; i++) {
      const h = this.h[i]; let sg = 1; if (u.f > .01) { let mi = 1e9; for (let j = 0; j < NP; j += 2) { const c = (i * NP + j) * 4, e = Math.abs(C[c + 1] - u.y); if (e < mi) { mi = e; sg = C[c] >= u.x ? 1 : -1; } } }
      for (let j = 0; j < NP; j++) {
        const n = i * NP + j, a = n * 4, b = n * 3, s = j / (NP - 1), k = .018 + .10 * Math.pow(1 - s, 2.4), am = .84 + .05 * s; let tx = C[a], ty = C[a + 1], tz = C[a + 2];
        const w = ve * .055 * s; tx += w * (Math.sin(t * .8 + ty * 1.1 + tx * .7) + .55 * Math.sin(t * 1.7 + tx * 2.3 + h.a * 5)); tz += w * 1.2 * Math.sin(t * .63 + tx * 1.3 + ty * .8); ty += w * .25 * Math.sin(t * 1.1 + tx * 1.9);
        if (u.f > .01) { const dx = tx - u.x, dy = (ty - u.y) * .72, r2 = (dx * dx + dy * dy) / (u.r * u.r); if (r2 < 4) { const e = Math.exp(-r2 * 1.3) * u.f; tx += sg * e * u.r * .95 + u.vx * e * 2; tz += e * .22 * (tz > 0 ? 1 : -.6); } }
        for (let q = 0; q < 3; q++) { const p = P[a + q], v = Q[b + q] = Q[b + q] * am + ((q === 0 ? tx : q === 1 ? ty : tz) - p) * k; P[a + q] = p + v; }
        P[a + 3] += (C[a + 3] - P[a + 3]) * .1;
      }
    }
    u.vx *= .8;
    if (this.front.r < 40) this.front.r += .035 + this.front.r * .035;
    for (let i = 0; i < N; i++) if (this.tombe[i]) this.chute(i);
  }
  /* coupe la meche i a la hauteur donnee : le bas se detache et tombe au ralenti */
  coupe(i, y) {
    const { P } = this; if (this.tombe[i] && !this.tombe[i].rev) return; let j = 0; while (j < NP - 1 && P[(i * NP + j) * 4 + 1] > y) j++; if (j === 0 || j >= NP - 1) { this.tombe[i] = { rien: true, s: 1 }; return; }
    const y0 = P[(i * NP + j - 1) * 4 + 1], y1 = P[(i * NP + j) * 4 + 1], sc = (j - 1 + (y0 - y) / (y0 - y1 || 1)) / (NP - 1), h = this.h[i]; const d = new Float32Array(NP * 4); for (let q = 0; q < NP * 4; q++) d[q] = P[i * NP * 4 + q];
    const m = Math.min(NP - 1, Math.round(mel(j, NP - 1, .4))); this.tombe[i] = { s: sc, d, cx: d[m * 4], cy: d[m * 4 + 1], cz: d[m * 4 + 2], y: 0, vy: 0, r: 0, vr: (h.a - .5) * .014, inc: 0, vi: (h.b - .3) * .011, x: 0, z: 0, vx: (h.c - .5) * .006, vz: .001 + h.d * .006, e: 0 };
  }
  repousse(i) { const o = this.tombe[i]; if (o) { if (o.rien) this.tombe[i] = null; else { o.rev = true; o.y = -20; } } }
  chute(i) { const o = this.tombe[i]; if (o.rev) { o.rem = (o.rem || 0) + .035; if (o.rem >= 1) this.tombe[i] = null; return; } if (o.rien || o.y < -9) return; o.vy = o.vy * .992 - .00095; o.y += o.vy; o.x += o.vx; o.z += o.vz; o.r += o.vr * Math.min(1, o.e * 4); o.inc += o.vi * Math.min(1, o.e * 4); o.e += 1 / 240; }

  taille(l, h) {
    const gl = this.gl, d = Math.min(devicePixelRatio || 1, this.o.dprMax), W = Math.max(2, Math.round(l * d)), H = Math.max(2, Math.round(h * d)); this.l = l; this.hh = h; this.dpr = d; if (this.W === W && this.H === H) return; this.W = W; this.H = H; this.c.width = W; this.c.height = H;
    for (const k of ['fm', 'fr', 'f1', 'f2', 'f3']) if (this[k]) gl.deleteFramebuffer(this[k]); for (const k of ['tr', 'tz', 't1', 't2', 't3']) if (this[k]) gl.deleteTexture(this[k]); for (const k of ['rc', 'rz']) if (this[k]) gl.deleteRenderbuffer(this[k]);
    const ms = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); this.fm = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fm); this.rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.RGBA8, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.rc); this.rz = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rz); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rz);
    const cible = (f, t, w, h, z) => { this[t] = this.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR); this[f] = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this[f]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this[t], 0); if (z) { this.tz = this.texture(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tz, 0); } };
    cible('fr', 'tr', W, H, true); this.w2 = Math.max(1, W >> 1); this.h2 = Math.max(1, H >> 1); this.w4 = Math.max(1, W >> 3); this.h4 = Math.max(1, H >> 3); cible('f1', 't1', this.w2, this.h2); cible('f2', 't2', this.w4, this.h4); cible('f3', 't3', this.w4, this.h4);
  }
  /* du monde vers l'ecran, en pixels CSS */
  ecran(x, y, z) { const m = this.PV, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.l, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.hh]; }
  /* de l'ecran vers le plan z donne */
  monde(px, py, z = 0) { const c = this.cam, V = this.V, t = Math.tan(c.fov * Math.PI / 360), a = (px / this.l * 2 - 1) * t * this.l / this.hh, b = (1 - py / this.hh * 2) * t, d = [V[0] * a + V[1] * b - V[2], V[4] * a + V[5] * b - V[6], V[8] * a + V[9] * b - V[10]], k = (z - c.oeil[2]) / d[2]; return [c.oeil[0] + d[0] * k, c.oeil[1] + d[1] * k]; }
  mats() { const c = this.cam; this.V = vue(c.oeil, c.vise, c.roul); this.PR = persp(c.fov * Math.PI / 180, this.l / this.hh, .5, 40); this.PV = mul(this.PR, this.V); }
  vers(n, x, y) { if (n === this.teinte) return; this.A = this.front.r > 3 ? this.B : this.A; this.B = this.pal(n); this.teinte = n; this.front = { x, y, r: .05 }; }

    /* fige la forme actuelle comme point de depart d'un nouveau mouvement */
  depart(n) { const e = new Float32Array(this.N * 3); for (let i = 0; i < this.N; i++) e.set([this.debut[i], this.fin[i], this.pointe[i]], i * 3); this.poses[n] = { d: Float32Array.from(this.cible), e }; }
envoie() {
    const { gl, N, P, tex } = this; for (let i = 0; i < N; i++) {
      const o = i * COL * 4; for (let j = 0; j < NP * 4; j++) tex[o + j] = P[i * NP * 4 + j]; const to = this.tombe[i], f = to ? Math.min(this.fin[i], mel(to.s, this.fin[i], to.rem || 0)) : this.fin[i], q = o + NP * 4; tex[q] = this.debut[i]; tex[q + 1] = f; tex[q + 2] = to && !to.rien ? this.pointe[i] * (to.rem || 0) : this.pointe[i]; tex[q + 5] = 1; tex[q + 7] = 1;
      const r = (N + i) * COL * 4, z = r + NP * 4; tex[z + 7] = 0; if (to && !to.rien && to.y > -9) { const c = Math.cos(to.r), s = Math.sin(to.r), ci = Math.cos(to.inc), si = Math.sin(to.inc), ec = 1 + to.e * .9; for (let j = 0; j < NP; j++) { const a = j * 4, sj = j / (NP - 1), av = Math.max(0, sj - to.s) * .55 * Math.min(1.4, -to.vy * 22); let x = to.d[a] - to.cx, y = to.d[a + 1] - to.cy, zz = to.d[a + 2] - to.cz; x += .16 * to.e * Math.sin(sj * 9 + i); const y2 = y * ci - zz * si, z2 = y * si + zz * ci; tex[r + a] = to.cx + x * c - y2 * s + to.x; tex[r + a + 1] = to.cy + x * s + y2 * c + to.y + av; tex[r + a + 2] = to.cz + z2 + to.z; tex[r + a + 3] = to.d[a + 3] * Math.min(1.5, ec); } tex[z] = to.s; tex[z + 1] = 1; tex[z + 2] = 1; tex[z + 5] = 1; tex[z + 7] = 1; this.enchute = true; }
    }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.G); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COL, N * 2, gl.RGBA, gl.FLOAT, tex);
  }
  dessine() {
    if (this.perdu || !this.W) return; const { gl, lum: L, cam } = this; this.mats(); this.enchute = false; this.envoie(); const l1 = nor(L.cle), l2 = nor(L.contre), n = this.nombre || this.nb;
    const cen = [L.spot[0] * .6 + cam.vise[0] * .4, cam.vise[1], 0], ray = L.portee || 3.6; const LM0 = mul(ortho(ray * Math.min(1.5, Math.max(.8, this.l / this.hh)), ray, .5, 16.5), vue([cen[0] + l1[0] * 8, cen[1] + l1[1] * 8, l1[2] * 8], cen));
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    const cheveux = (u, c) => { gl.bindVertexArray(this.vao); gl.uniform1i(u.PASSE, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, c); if (this.enchute) { gl.uniform1i(u.PASSE, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, c); } };
    /* 1. ce que voit la lumiere */
    const refait = !this.o.leger || !this.LM || (this.tourO = !this.tourO); if (refait) this.LM = LM0; const LM = this.LM; let u; if (refait) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs); gl.viewport(0, 0, this.o.ombre, this.o.ombre); gl.clear(gl.DEPTH_BUFFER_BIT); u = this.va(this.po); gl.uniform1i(u.G, 0); gl.uniformMatrix4fv(u.PV, false, LM); gl.uniform3fv(u.OEIL, cam.oeil); gl.uniform1f(u.LN, this.N); gl.uniform1f(u.PXL, .001); gl.uniform1f(u.FOU, 1); cheveux(u, Math.min(n, this.N * 4));
    }
    const obj = this.objets.filter(o => o.vu); if (refait && obj.length) { u = this.va(this.pbo); gl.uniformMatrix4fv(u.PV, false, LM); for (const o of obj) { gl.uniformMatrix4fv(u.MO, false, o.m); gl.bindVertexArray(o.v); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0); } }
    const tl = this.lettres; if (refait && tl && tl.a > .5 && tl.z < .6) { u = this.va(this.pl); gl.uniformMatrix4fv(u.PV, false, LM); gl.uniform4f(u.Q, tl.x, tl.y, tl.l, tl.h); gl.uniform1f(u.QZ, tl.z); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tl.t); gl.uniform1i(u.N, 3); gl.bindVertexArray(this.vide); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0); }
    /* 2. la scene */
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.M); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.S);
    const ouvre = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fm); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (obj.length) { const u = this.va(this.pb); com(u); for (const o of obj) { gl.uniformMatrix4fv(u.MO, false, o.m); gl.uniform3fv(u.TEINTE, o.teinte); gl.uniform1i(u.GENRE, o.genre); gl.bindVertexArray(o.v); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0); } } };
    const com = u => { gl.uniformMatrix4fv(u.PV, false, this.PV); gl.uniform3fv(u.OEIL, cam.oeil); gl.uniform3fv(u.L1, l1); gl.uniform3fv(u.C1, L.c1); gl.uniform3fv(u.L2, l2); gl.uniform3fv(u.C2, L.c2); gl.uniform3fv(u.CIEL, L.ciel); gl.uniform3fv(u.SOL, L.sol); gl.uniform3fv(u.BRUME, L.brume); gl.uniform4f(u.BR, L.bd, L.bf, L.bm, L.reflet); gl.uniform3fv(u.SPOT, L.spot); gl.uniform1f(u.EXPO, L.expo); gl.uniform1i(u.S, 2); gl.uniformMatrix4fv(u.LM, false, LM); gl.uniform1f(u.ST, 1 / 1024); };
    ouvre(); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); for (const p of this.pa ? [this.pa, this.pc] : [this.pc]) { u = this.va(p); const eclaire = this.pa && p === this.pc; if (eclaire) { gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.depthFunc(gl.EQUAL); gl.depthMask(false); } gl.uniform1f(u.INCL, this.pa ? .45 : 0); com(u); gl.uniform1i(u.G, 0); gl.uniform1i(u.M, 1); gl.uniform1f(u.LN, this.N); gl.uniform1f(u.PXL, 2 * Math.tan(cam.fov * Math.PI / 360) / this.H * Math.max(1, this.dpr * .8)); gl.uniform1f(u.FOU, this.fou); gl.uniform1f(u.AMB, L.amb); gl.uniform1f(u.PZ, 40.5 / (.5 * 40)); gl.uniform3fv(u.A, this.A); gl.uniform3fv(u.B, this.B); gl.uniform4f(u.F, this.front.x, this.front.y, this.front.r, Math.min(.9, .1 + this.front.r * .3)); cheveux(u, n); if (eclaire) { gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); } }
    const t = this.lettres; if (t && t.a > .01) { gl.bindVertexArray(this.vide); u = this.va(this.pm); com(u); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(u.N, 3); gl.uniform1i(u.LETTRES, 1); gl.uniform1f(u.ALPHA, t.a); gl.uniform3fv(u.LET, t.c); gl.uniform4f(u.Q, t.x, t.y, t.l, t.h); gl.uniform1f(u.QZ, t.z); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(this.vide); u = this.va(this.pm); com(u); gl.uniform1i(u.LETTRES, 0); gl.uniform3fv(u.MUR, L.mur); gl.uniform3fv(u.MUR2, L.mur2); gl.uniform4f(u.Q, cam.vise[0], cam.vise[1], 14, 9); gl.uniform1f(u.OMB, L.ombremur); gl.uniform1f(u.QZ, L.murz); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    /* 3. profondeur de champ, halo, grain */
    const { W, H } = this; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fr); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST);
    u = this.va(this.pf); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.I, 0); const passe = (f, w, h, src, dx, dy, se) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform2f(u.D, dx, dy); gl.uniform1f(u.SEUIL, se); gl.drawArrays(gl.TRIANGLES, 0, 3); }; const rf = .0085, as = W / H;
    passe(this.f1, this.w2, this.h2, this.tr, rf / as, rf, 0); passe(this.f2, this.w4, this.h4, this.t1, .02 / as, .02, .5); passe(this.f3, this.w4, this.h4, this.t2, .05 / as, .05, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); u = this.va(this.pz); [[this.tr, 'I'], [this.tz, 'Z'], [this.t1, 'B1'], [this.t3, 'B2']].forEach(([x, k], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[k], i); }); gl.uniform4f(u.FO, L.foyer, L.plage, L.flou, L.halo); gl.uniform2f(u.R, l_(this), this.hh); gl.uniform1f(u.T, this.fige ? .37 : this.t * 7.13 % 1); gl.uniform1f(u.GR, L.grain); gl.uniform1f(u.VI, L.vignette); gl.uniform2f(u.PL, .5, 40); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
  /* appareil lent : moins de pixels, puis moins de rubans */
  allege() { this.cran = (this.cran || 0) + 1; if (this.cran > 4) return; if (this.cran !== 3) this.o.dprMax = Math.max(.75, Math.min(this.dpr, this.o.dprMax) * .78); else { this.nombre = this.N * 5; this.o.ombre = 512; this.carte(); } this.taille(this.l, this.hh); }
  regle(q) { this.d0 = this.d0 || this.dpr; this.o.dprMax = this.d0 * q; if (q < .7 && !this.nombre) this.nombre = this.N * Math.min(4, this.o.rubans); this.taille(this.l, this.hh); }
  /* une seule boucle : 60 pas de simulation par seconde, arretee quand l'onglet est cache ou la scene hors de l'ecran */
  lance(image) {
    let avant = 0, reste = 0, moy = 14, vues = 0, tourne = false, lent = 0, avant0 = 0; const tenir = force(), leger = this.o.leger, ryt = rythme(.55); let saute = false; this.visible = true; this.actif = performance.now();
    const pas = t => {
      if (!this.visible || document.hidden || this.perdu) { tourne = false; return; } requestAnimationFrame(pas);
      const dt = avant ? t - avant : 16.7, cal = t - this.actif > (leger ? 1500 : 15000); if (dt < (cal ? leger ? 26 : 30 : leger ? 10 : 0)) { saute = saute || cal; return; } /* personne ne touche : une image sur deux */ avant = t;
      if (leger && !tenir && !saute && ryt.mesure(dt)) this.regle(ryt.q); saute = false;
      if (!leger && !tenir && dt < 120 && t - this.actif < 15000) { moy += (dt - moy) * .05; if (++vues > 50 && moy > 24) { vues = 0; moy = 14; this.allege(); } }
      if (!tenir && avant0) { lent = dt > 140 ? lent + dt : Math.max(0, lent - 60); if (lent > 900 && lent < 3000 && !(this.cran > 2)) { this.allege(); this.allege(); this.allege(); lent = 0; } else if (lent > 900) { this.perdu = true; if (this.quandPerdu) this.quandPerdu(); return; } } avant0 = 1;
      reste += Math.min(60, dt); let n = 0; while (reste >= 16.6 && n < 4) { this.avance(); reste -= 16.67; n++; } if (n === 4) reste = 0; image(t, Math.min(60, dt)); this.dessine();
    };
    const va = () => { if (tourne || !this.visible || document.hidden) return; tourne = true; avant = avant0 = 0; requestAnimationFrame(pas); };
    new IntersectionObserver(([x]) => { this.visible = x.isIntersecting; va(); }).observe(this.c); document.addEventListener('visibilitychange', va); for (const e of ['pointermove', 'scroll', 'keydown', 'touchstart']) addEventListener(e, () => { this.actif = performance.now(); }, { passive: true }); va();
  }
}
const l_ = s => s.l;
