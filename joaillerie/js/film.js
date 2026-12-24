/* Orpin : la scène. Une bague posée sur du granit, une lampe, une caméra. WebGL 2, sans bibliothèque.
   Image en grande dynamique : pierre suivie rayon par rayon, métal qui se reflète lui-même, ombre portée,
   lumière de la pierre renvoyée sur tout le décor, puis flou de profondeur, halo et étalonnage. */
import { ANNEAUX, FORMES, facettes, maillageAnneau, maillagePierre, monture } from './geometrie.js';
import { roche, rosette, fleur, semis } from './decor.js';

export const METAUX = { jaune: [1.0, .66, .24], rose: [1.0, .62, .44], gris: [.86, .82, .76], platine: [.80, .81, .83] };
/* n : indice, d : dispersion, a : absorption, l : lumière renvoyée, v : teinte de l'air */
export const PIERRES = {
  diamant:    { n: 2.417, d: .040, a: [.004, .004, .007], culasse: 40.9, l: [.95, 1.0, 1.08], v: [.045, .065, .068] },
  saphir:     { n: 1.766, d: .016, a: [.74, .40, .040], culasse: 42.5, l: [.10, .32, 1.7], v: [.010, .036, .10] },
  emeraude:   { n: 1.578, d: .012, a: [.92, .13, .40], culasse: 44, l: [.05, 1.12, .60], v: [.008, .072, .038] },
  tourmaline: { n: 1.632, d: .015, a: [.045, .50, .20], culasse: 43.5, l: [1.6, .24, .66], v: [.060, .026, .052] },
  grenat:     { n: 1.76, d: .020, a: [.09, 1.05, .74], culasse: 42.5, l: [1.6, .10, .09], v: [.072, .030, .014] },
  aucune:     { n: 1.5, d: 0, a: [0, 0, 0], culasse: 41, l: [0, 0, 0], v: [.026, .045, .030] }
};

const V = { norm: a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]] };
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
const versMonde = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
const versLocal = (m, v) => { const x = v[0] - m[12], y = v[1] - m[13], z = v[2] - m[14]; return [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z]; };
const regard = (o, c, r = 0, h = [0, 1, 0]) => { const z = V.norm(V.sub(o, c)); let x = V.norm(V.cross(Math.abs(V.dot(V.norm(h), z)) > .9995 ? [0, 0, -1] : h, z)), y = V.cross(z, x); if (r) { const k = Math.cos(r), s = Math.sin(r), a = x.map((q, i) => q * k + y[i] * s); y = y.map((q, i) => q * k - x[i] * s); x = a; } return { x, y, z, m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, o), -V.dot(y, o), -V.dot(z, o), 1]) }; };

/* ------------------------------------------------------------------ morceaux communs */
const TETE = `#version 300 es
precision highp float; precision highp sampler2DShadow;
`;
const MONDE = `
uniform vec3 uOeil, uLp, uLd, uLc, uAir, uPg, uTeinte; uniform vec2 uCone; uniform float uEclat, uAmb;
uniform sampler2D uCaus;
vec2 octa(vec3 d){ d=vec3(d.x,-.6*d.y-.8*d.z,.8*d.y-.6*d.z); d/=abs(d.x)+abs(d.y)+abs(d.z); vec2 q=d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x<0.?-1.:1.,d.z<0.?-1.:1.); return q*.5+.5; }
float faisceau(vec3 P){ vec3 v=normalize(P-uLp); return smoothstep(uCone.y,uCone.x,dot(v,uLd)); }
vec3 feux(vec3 P, float flou){ // lumière sortie de la pierre
  if(uEclat<.001) return vec3(0.); vec3 v=P-uPg; float d=length(v); if(d<.01) return vec3(0.); v/=d;
  vec3 f=(textureLod(uCaus,octa(v),flou).rgb*1.1 + textureLod(uCaus,octa(v),min(flou+2.,4.)).rgb*.7 + uTeinte*.014) * uEclat * 150./(150.+d*d*.45);
  return f/(1.+max(f.r,max(f.g,f.b))*.42);
}
vec3 brume(vec3 c, vec3 P){ float d=length(P-uOeil), h=clamp(P.y*.03,0.,1.); float f=1.-exp(-max(d-26.,0.)*.0105); return mix(c, uAir*(.30+.45*h), f); }
float boite(vec3 d, vec3 c, vec2 t, float s, float roll){
  float k=dot(d,c); if(k<=.02) return 0.; vec3 r=normalize(cross(vec3(.02,1.,.03),c)), u=cross(c,r);
  float cr=cos(roll), sr=sin(roll); vec2 q=vec2(dot(d,r),dot(d,u))/k; q=mat2(cr,-sr,sr,cr)*q; vec2 e=smoothstep(t+s,t-s,abs(q)); return e.x*e.y; }
// ce que voit un reflet : la nuit verte, la lampe, deux lames de jour, la roche éclairée
vec3 ciel(vec3 d, float s){
  vec3 L=-uLd;
  vec3 c=mix(vec3(.030,.052,.040), vec3(.008,.014,.011), smoothstep(-.05,.7,d.y))*uAmb;
  c+=uTeinte*.022*(1.-abs(d.y))*uEclat;
  c+=uLc*.40*boite(d,L,vec2(.40,.27),.05+s,.2);
  c+=uLc*.045*exp(-6.*(1.-max(dot(d,L),0.))/(.1+s));
  vec3 g=normalize(vec3(-1.,.50,-.35+L.x*.3)), e=normalize(vec3(.95,.34,-.62)), a=normalize(vec3(L.x*-.4,.9,-.75));
  c+=vec3(1.25,1.75,1.65)*boite(d,g,vec2(.075,.9),.03+s,.16)*uAmb;
  c+=vec3(2.1,1.95,1.6)*boite(d,e,vec2(.055,.8),.03+s,-.2)*uAmb;
  c+=vec3(1.0,1.25,1.15)*boite(d,a,vec2(1.0,.07),.03+s,.05)*uAmb;
  c+=vec3(1.5,1.35,1.05)*boite(d,normalize(vec3(L.x*.9+.25,.62,.9)),vec2(.42,.16),.10+s,.35)*uAmb; c*=1.-.8*boite(d,normalize(vec3(-.35,.10,.95)),vec2(.30,.5),.12+s,.2);
  return c;
}
vec3 reflet(vec3 P, vec3 d, float s){
  vec3 c=ciel(d,s);
  if(d.y<.02 && P.y>-2.){ float t=min((max(P.y,0.)+.02)/max(-d.y,.004),90.); vec3 q=P+d*t; float a=smoothstep(.02,-.06,d.y);
    vec3 r=vec3(.30,.33,.31)*(uLc*.11*faisceau(q)*max(-uLd.y,.15)+vec3(.030,.045,.038)*uAmb+feux(q,2.)*.55); r=mix(r,uAir,1.-exp(-t*.016)); c=mix(c,r,a); }
  else if(d.z<-.15){ float t=(-30.-P.z)/d.z; vec3 q=P+d*t; if(t>0.&&q.y<30.){ float a=smoothstep(30.,18.,q.y)*smoothstep(-.15,-.3,d.z)*.8; c=mix(c,vec3(.28,.31,.29)*(uLc*.10*faisceau(q)+vec3(.02,.03,.025)*uAmb+feux(q,2.)*.6),a*(1.-clamp(max(c.r,c.g)*.5,0.,1.))); } }
  return c;
}`;
const OMBRE = `
uniform sampler2DShadow uOmb; uniform mat4 uOPV; uniform float uOpx;
float ombre(vec3 P, vec3 N, float r){
  vec4 q=uOPV*vec4(P+N*.09,1.); vec3 u=q.xyz/q.w*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.) return 1.;
  float s=0., a=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*6.283; 
  for(int i=0;i<8;i++){ float k=sqrt((float(i)+.5)/8.)*r, t=a+float(i)*2.4; s+=texture(uOmb,vec3(u.xy+vec2(cos(t),sin(t))*k*uOpx,u.z-.0006)); }
  return s*.125;
}`;
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 uPV, uM; uniform vec3 uDec; out vec3 vP, vN, vW; out float vZ;
void main(){ vP=p+uDec; vN=n; vec4 w=uM*vec4(vP,1.); vW=w.xyz; gl_Position=uPV*w; vZ=gl_Position.w; }`;

/* ------------------------------------------------------------------ métal */
const FS_METAL = TETE + `in vec3 vP, vN, vW; in float vZ; out vec4 o;
uniform mat4 uM; uniform vec3 uF, uOeilL, uPierreC, uPierreCol; uniform float uRi, uRo, uW, uRug, uPierreR, uEtoile, uTete, uRaie, uChaud;
uniform vec4 uGrav; uniform sampler2D uTexte;
${MONDE}${OMBRE}
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float b1(float x){ float i=floor(x), f=x-i; return mix(h(vec2(i,1.)),h(vec2(i+1.,1.)),f*f*(3.-2.*f)); }
float b2(vec2 x){ vec2 i=floor(x), f=x-i; f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float texte(vec2 uv){ return (uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?0.:texture(uTexte,uv).r; }
vec3 monde(vec3 d){ return mat3(uM)*d; }
vec3 suivre(vec3 p, vec3 d, float s){
  vec3 t=vec3(1.);
  for(int i=0;i<3;i++){
    float a=dot(d.xy,d.xy), b=dot(p.xy,d.xy), best=1e5; vec3 N=vec3(0.);
    float c=dot(p.xy,p.xy)-uRi*uRi, D=b*b-a*c;
    if(a>1e-5&&D>0.&&c<.25*uRi){ float k=(-b+sqrt(D))/a; float z=p.z+d.z*k; if(k>.35&&abs(z)<uW*.46){best=k;N=vec3(-(p.xy+d.xy*k)/uRi,0.);} }
    c=dot(p.xy,p.xy)-uRo*uRo; D=b*b-a*c;
    if(a>1e-5&&D>0.&&c>.02*uRo){ float k=(-b-sqrt(D))/a; float z=p.z+d.z*k; if(k>.02&&k<best&&abs(z)<uW*.42){best=k;vec2 q=(p.xy+d.xy*k)/uRo;N=normalize(vec3(q,z/uW*1.4));} }
    if(uPierreR>0.){ vec3 q=p-uPierreC; float B=dot(q,d), C2=dot(q,q)-uPierreR*uPierreR, E=B*B-C2; if(E>0.&&C2>0.){ float k=-B-sqrt(E); if(k>.02&&k<best){ vec3 n=normalize(q+d*k); return t*uPierreCol*(.06+.5*ciel(monde(reflect(d,n)),.2)+.35*uEclat*(.4+.6*max(n.y,0.))); } } }
    if(best>1e4) break;
    p+=d*best; d=reflect(d,N); t*=mix(uF,vec3(1.),.35)*.97; s+=.045;
  }
  return t*reflet((uM*vec4(p,1.)).xyz,monde(d),s);
}
void main(){
  vec3 N=normalize(vN), Vv=normalize(uOeilL-vP); float creux=0., bord=0., r=length(vP.xy), rug=uRug, pres=smoothstep(26.,5.,vZ);
  if(uTete<.5){
    vec3 er=vec3(vP.xy/r,0.), et=vec3(vP.y,-vP.x,0.)/r; float nr=dot(N,er), th=atan(vP.x,vP.y);
    if(uGrav.w!=0. && nr*uGrav.w<-.25){
      float dt=th-uGrav.x; dt-=6.2831853*floor(dt/6.2831853+.5); float R=uGrav.w>0.?uRi:uRo, sg=uGrav.w>0.?-1.:-1.;
      vec2 uv=vec2(dt*R*sg/uGrav.y+.5, (uGrav.w>0.?-vP.z:vP.z)/uGrav.z+.5), e=vec2(.05/uGrav.y,.05/uGrav.z);
      creux=smoothstep(.12,.75,texte(uv)); bord=smoothstep(.02,.3,texte(uv))*(1.-creux);
      float gx=texte(uv+vec2(e.x,0.))-texte(uv-vec2(e.x,0.)), gz=texte(uv+vec2(0.,e.y))-texte(uv-vec2(0.,e.y));
      N=normalize(N+(et*gx*sg+vec3(0.,0.,uGrav.w>0.?-gz:gz))*1.15);
    }
    if(uEtoile>0. && vP.y>0. && nr>.3){
      vec2 q=vP.xz; float l=length(q); if(l<uEtoile*.985) discard;
      for(int i=0;i<6;i++){ float a=float(i)*1.0471976+.5235988; vec2 u=vec2(cos(a),sin(a)), v=vec2(-u.y,u.x);
        float x=dot(q,u), y=dot(q,v), L=min(uEtoile*2.05,(uW*.45)/max(abs(u.y),.25)), w=.23*uEtoile*(1.-smoothstep(uEtoile*.8,L,x));
        if(x>0.&&x<L&&abs(y)<w){ float k=1.-abs(y)/w; vec2 g=v*sign(y)*.95; N=normalize(N-vec3(g.x,0.,g.y)*smoothstep(0.,.25,k)*smoothstep(0.,.12,abs(y)/w+.06)); creux=max(creux,.35*k); } }
    }
    // micro-rayures : fines, le long de l'anneau, plus quelques coups isolés
    float az=vP.z, l=th*r, f1=b1(az*46.+b2(vec2(l*.35,az*2.))*3.)-.5, f2=b1(az*150.+3.*b1(l*.6))-.5;
    float coup=smoothstep(.986,1.,b2(vec2(az*21.+l*.9,l*.42)))*1.6-smoothstep(.988,1.,b2(vec2(az*17.-l*.6+9.,l*.5)))*1.3;
    float k=uRaie*pres; N=normalize(N+vec3(er.x*0.,0.,1.)*(f1*.050+f2*.045)*k+et*(b2(vec2(l*3.,az*9.))-.5)*.016*k+vec3(0.,0.,coup*.10*k)); rug+=.035*k;
  }
  float fv=dot(N,Vv); if(fv<-.2) N=-N; else if(fv<0.) N=normalize(N-Vv*fv*1.02);
  vec3 R=reflect(-Vv,N); float nv=max(dot(N,Vv),0.); vec3 F=uF+(1.-uF)*pow(1.-nv,5.)*.85;
  vec3 c=suivre(vP+N*.01,R,rug);
  if(uTete>.5){ float k=smoothstep(uRo+1.6,uRo-.1,vP.y); c=mix(c,c*uF*.55,k*.7); }
  c*=F;
  // lampe directe (lobe large) et lumière de la pierre
  vec3 Nw=monde(N), Vw=normalize(uOeil-vW), L=normalize(uLp-vW), H=normalize(L+Vw); float fa=faisceau(vW), om=uTete>.5?1.:ombre(vW,Nw,2.5);
  c+=F*uLc*fa*om*(pow(max(dot(Nw,H),0.),220.)*1.3+pow(max(dot(Nw,H),0.),26.)*.045);
  vec3 fe=feux(vW,2.5); c+=uF*fe*(.10+.6*pow(max(dot(reflect(normalize(vW-uPg),Nw),Vw),0.),5.))*step(.001,uEclat);
  c=mix(c, uF*(vec3(.012)+.20*c), creux*.9); c+=uF*bord*.35*(.2+fa*om)*uLc*.10;
  c+=vec3(1.,.34,.08)*uChaud*creux*2.2;
  o=vec4(brume(c,vW),vZ);
}`;

/* ------------------------------------------------------------------ pierre */
const fsPierre = (N, B, dedans) => TETE + `${dedans ? 'in vec2 vQ;' : 'in vec3 vP, vN, vW; in float vZ;'} out vec4 o;
uniform mat4 uM; uniform vec3 uOeilL, uF, uAbs, uCX, uCY, uCZ; uniform vec4 uPl[${N}]; uniform float uSerti2, uIor, uDisp, uSerti, uEch, uEntree, uMotF, uMotL, uMotY, uTempo, uFond, uZ, uFeu; uniform vec2 uTan, uDec2; uniform sampler2D uMot;
${MONDE}
vec3 monde(vec3 d){ return mat3(uM)*d; }
vec3 lampes(vec3 w){
  float s=0.; vec3 L=-uLd;
  s+=smoothstep(.972,.992,dot(w,L))*1.6;
  s+=smoothstep(.985,.996,dot(w,normalize(L+vec3(.75,.1,-.5))));
  s+=smoothstep(.985,.996,dot(w,normalize(L+vec3(-.95,.25,.35))));
  s+=smoothstep(.99,.998,dot(w,normalize(vec3(L.x-.2,.9,-L.z*.7))));
  s+=smoothstep(.99,.998,dot(w,normalize(vec3(-L.x,.75,.6))));
  s+=smoothstep(.99,.998,dot(w,normalize(vec3(.8,.55,.7+L.x*.4))));
  return uLc*.62*s;
}
vec3 voir(vec3 d){
  vec3 w=monde(d), c=ciel(w,.03)*1.6+lampes(w)+vec3(.05,.075,.062)*uAmb*(1.+w.y)*(1.-.7*uFond);
  c*=1.-.85*smoothstep(.90,.985,dot(w,normalize(uOeil-uPg)))*(1.-uFond);
  float b=smoothstep(-.08,-.45,d.y);
  if(uFond>0.){ // vu du dedans : par le fond de la pierre, on devine le vert des orpins et la lampe sur le granit
    vec2 h=normalize(d.xz+1e-4); vec2 l=normalize(-uLd.xz+1e-4); float k=dot(h,l), y=-d.y;
    float g=smoothstep(.55,1.,k+.10*sin(y*5.))*smoothstep(.05,.5,y)*smoothstep(1.02,.55,y);
    vec3 e=vec3(.020,.050,.034)+uLc*.17*g*g+vec3(.08,.62,.24)*1.5*smoothstep(.35,1.,dot(h,vec2(-l.y,l.x)))*smoothstep(.1,.6,y)+vec3(.10,.55,.28)*.7*smoothstep(.5,1.,dot(h,vec2(l.y,-l.x)))+uLc*.030*smoothstep(.6,1.,-k);
    c=mix(c,e,b*uFond); b*=1.-uFond; }
  c=mix(c,uF*(.05+.42*ciel(monde(vec3(d.x,-d.y,d.z)),.3))+vec3(.02,.035,.028)+uLc*.035*pow(max(dot(normalize(d.xz+1e-4),normalize(-uLd.xz+1e-4)),0.),2.),b*uSerti);
  return c;
}
float fresnel(float ci,float n){ float s=1.-ci*ci, ct=sqrt(max(1.-s/(n*n),0.)); float a=(ci-n*ct)/(ci+n*ct), b=(ct-n*ci)/(ct+n*ci); return .5*(a*a+b*b); }
void main(){
  vec3 c=vec3(0.), p, d, T=vec3(1.), acc=vec3(0.), D;
  ${dedans ? `D=normalize(uCX*(vQ.x+uDec2.x)*uTan.x+uCY*(vQ.y+uDec2.y)*uTan.y-uCZ); p=uOeilL; d=D; T=exp(-uAbs*1.9)*1.0;`
    : `vec3 N=normalize(vN); D=normalize(vP-uOeilL); float ci=max(-dot(D,N),0.), F=fresnel(ci,uIor)*uEntree;
  vec3 Rw=monde(reflect(D,N)); vec3 tn=uTeinte/max(max(uTeinte.r,uTeinte.g),uTeinte.b); c=F*reflet(vW,Rw,.015)*(uSerti2>0.?.30*mix(vec3(1.),tn,.75):vec3(1.)); c+=F*lampes(Rw)*.8;
  p=vP; d=refract(D,N,1./mix(1.,uIor,uEntree)); T=(1.-F)*exp(-uAbs*uSerti2); if(dot(d,d)<.5) d=-N;`}
  vec3 ior=vec3(uIor-uDisp,uIor,uIor+uDisp); float mot=0.; vec3 mc=vec3(0.), feu=vec3(0.), iris=vec3(0.); vec3 Fl=normalize(vec3(-uLd.x*.55,.62,-uLd.z*.55)*mat3(uM)), Fm=normalize(vec3(uLd.z,.5,-uLd.x)*mat3(uM));
  for(int i=0;i<${B};i++){
    float t=1e5; vec3 n=vec3(0.,1.,0.);
    for(int k=0;k<${N};k++){ float dn=dot(d,uPl[k].xyz); if(dn>1e-4){ float q=(uPl[k].w-dot(p,uPl[k].xyz))/dn; if(q<t&&q>-.05){t=q;n=uPl[k].xyz;} } }
    ${dedans ? '' : `for(int j=0;j<3;j++){ vec3 q=normalize(d+(float(j)-1.)*uDisp*(uSerti2>0.?2.:4.5)*cross(n,d)); float a=dot(q,Fl), b=dot(q,Fm); feu[j]+=exp(-float(i)*.38)*(.022+.17*smoothstep(.35,.95,a)+1.05*smoothstep(.90,.985,a)+.75*smoothstep(.86,.97,b)); }
    if(uSerti2<=0.&&i>0){ float a=max(dot(d,Fl),dot(d,Fm)), h=fract((a-.74)*3.1+dot(n,vec3(1.7,.6,2.3))); iris+=exp(-float(i)*.25)*smoothstep(.80,.90,a)*smoothstep(1.,.95,a)*step(.60,fract(dot(n,vec3(7.3,3.1,5.7))+dot(d,Fl)*1.3))*max(vec3(1.)-abs(vec3(h*3.-.4,h*3.-1.5,h*3.-2.6)),0.); }`}
    t=max(t,0.); p+=d*t; T*=exp(-uAbs*t*uEch);
    if(uMotF>.002 && i<3){ // le nom, écrit derrière la pierre : chaque facette le décale et sépare ses couleurs
      vec3 e=uOeilL; float k=(uMotY-e.y)/min(D.y,-.05); vec2 q=(i==0)?(e+D*k).xz:p.xz*1.15; vec2 s=n.xz*(i==0?.045:.42)*uMotL*.5;
      vec3 m; for(int j=0;j<3;j++){ float g=1.+(float(j)-1.)*(i==0?.5:.10); vec2 u=(q+s*g-uPl[0].xz*0.); u=vec2(dot(u,uCX.xz),dot(u,normalize(uCY.xz+1e-5)))/uMotL; u=vec2(u.x+.5,u.y*4.+.5); m[j]=(u.x<0.||u.x>1.||u.y<0.||u.y>1.)?0.:texture(uMot,u).r; }
      float hz=fract(sin(dot(n,vec3(41.,17.,29.)))*437.5); float w=i==0?1.:.34*hz*hz/float(i); mc+=m*w*mix(vec3(1.),T*T*1.3,i==0?.12:.9); if(i==0) mot=m.g;
    }
    float co=dot(d,n), s2=1.-co*co, Fi=1.; vec3 k3=1.-ior*ior*s2;
    if(k3.g>0.){ float ct=sqrt(k3.g), a=(uIor*co-ct)/(uIor*co+ct), b=(uIor*ct-co)/(uIor*ct+co); Fi=.5*(a*a+b*b); }
    if(k3.r>0.) acc.r+=T.r*(1.-Fi)*voir(ior.r*d+(sqrt(k3.r)-ior.r*co)*n).r;
    if(k3.g>0.) acc.g+=T.g*(1.-Fi)*voir(ior.g*d+(sqrt(k3.g)-ior.g*co)*n).g;
    if(k3.b>0.) acc.b+=T.b*(1.-Fi)*voir(ior.b*d+(sqrt(k3.b)-ior.b*co)*n).b;
    T*=Fi; d=reflect(d,-n);
  }
  acc+=T*(.05+uTeinte*.10); c+=acc*1.1; ${dedans ? '' : 'vec3 plus=(1.-F)*(uSerti2>0.?feu*uTeinte*tn*.62+feu*feu*feu*.10*uLc/max(uLc.g,.01):iris*1.5)*uFeu;'}
  ${dedans ? '' : 'if(uSerti2<=0.){ c=mix(vec3(dot(c,vec3(.333))),c,1.35)*.62; c/=1.+.35*max(c.r,max(c.g,c.b)); } c+=plus;'} c=c*(1.-.45*mot*uMotF)+mc*uMotF*vec3(2.5,2.4,2.2);
  o=vec4(${dedans ? 'c,uZ' : 'brume(c,vW),vZ'});
}`;
const VS_PLEIN = `#version 300 es
out vec2 vQ; void main(){ vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vQ=q; gl_Position=vec4(q,0.,1.); }`;

/* ------------------------------------------------------------------ granit */
const FS_GRAIN = TETE + `in vec2 vQ; out vec4 o;
vec2 h2(vec2 p,float n){ p=mod(p,n); return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float h1(vec2 p,float n){ p=mod(p,n); return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453); }
float bn(vec2 x,float n){ vec2 i=floor(x),f=x-i; f=f*f*(3.-2.*f); return mix(mix(h1(i,n),h1(i+vec2(1,0),n),f.x),mix(h1(i+vec2(0,1),n),h1(i+vec2(1,1),n),f.x),f.y); }
vec4 cel(vec2 x,float n){ vec2 i=floor(x),f=x-i; float a=9.,b=9.; vec2 id=vec2(0.); for(int y=-1;y<=1;y++)for(int k=-1;k<=1;k++){ vec2 g=vec2(k,y),r=g+h2(i+g,n)-f; float d=dot(r,r); if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d; } return vec4(sqrt(b)-sqrt(a),h1(id,n),h1(id+7.,n),sqrt(a)); }
void main(){ vec2 u=vQ*.5+.5; vec2 w=vec2(bn(u*24.,24.),bn(u*24.+9.,24.))-.5;
  vec4 A=cel(u*13.+w*.35,13.), B=cel(u*37.+w*.7,37.), C=cel(u*96.,96.);
  float f=.5*bn(u*32.,32.)+.25*bn(u*64.,64.)+.125*bn(u*128.,128.)+.12*bn(u*256.,256.);
  // trois minéraux : feldspath clair, quartz gris, mica noir
  float t=A.y; float alb=t<.46?.46+.14*A.z:t<.84?.35+.10*A.z:.12; float mica=t<.84?0.:1.; float ros=t<.20?1.:0.;
  if(B.y>.80&&mica<.5){ alb*=.32; mica=.8; } if(B.y<.12){ alb=.72; mica=0.; }
  alb*=.72+.5*f; float l=.5*bn(u*6.,6.)+.3*bn(u*12.,12.)+.2*bn(u*24.+3.,24.); float ht=.08*smoothstep(0.,.10,A.x)*(.4+.6*A.z)+.26*f+.07*smoothstep(0.,.12,B.x)*B.z+.03*C.y+.42*l;
  o=vec4(alb,ht,mica*step(.35,C.y),ros*.8+.1*C.z); }`;
const FS_ROCHE = TETE + `in vec3 vP, vN, vW; in float vZ; out vec4 o; uniform sampler2D uG, uNom; uniform vec4 uNomR; uniform vec3 uNomC; uniform vec3 uRc; uniform float uAnneauR;
${MONDE}${OMBRE}
vec4 gr(vec3 P, vec3 a){ return texture(uG,P.xz/12.)*a.y+texture(uG,P.xy/12.+.37)*a.z+texture(uG,P.zy/12.+.71)*a.x; }
void main(){
  vec3 N=normalize(vN), a=pow(abs(N),vec3(5.)); a/=a.x+a.y+a.z; vec4 g=gr(vW,a), G=gr(vW*.23+3.,a);
  // relief des grains : dérivée de la hauteur à l'écran
  float ht=g.g*.55+G.g*1.3; vec3 dx=dFdx(vW), dy=dFdy(vW), r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); 
  vec3 gd=sign(det)*(dFdx(ht)*r1+dFdy(ht)*r2); N=normalize(abs(det)*N-gd*.55);
  vec3 alb=mix(vec3(g.r),vec3(g.r)*vec3(1.12,.96,.90),g.a)*vec3(.93,1.,.965)*(.55+.75*G.r); 
  // mousse et terre dans les creux
  float bas=smoothstep(-.5,-4.,vW.y+G.g*1.2)*smoothstep(-16.,-2.,vW.z+4.*G.r); alb=mix(alb,vec3(.035,.052,.026)*(1.+g.g),bas*.85);
  float li=smoothstep(.60,.86,G.g+.25*g.g-.12)*(1.-smoothstep(.0,.5,g.b)); alb=mix(alb,vec3(.30,.36,.20)*(.6+.7*g.g),li*.45*smoothstep(7.,16.,length(vW.xz)));
  vec3 Vw=normalize(uOeil-vW), L=normalize(uLp-vW), H=normalize(L+Vw); float nl=max(dot(N,L),0.), fa=faisceau(vW), om=fa>.001&&nl>0.?ombre(vW,normalize(vN),3.5):0.;
  float mi=g.b, nh=max(dot(N,H),0.);
  vec3 li0=uLc*fa*om; vec3 c=alb*li0*nl*.115;
  c+=li0*(mi*pow(nh,60.)*.8+.03*pow(nh,14.)*(1.-mi))*step(.0001,nl);
  // éclairage d'appoint, très bas, et contact sous l'anneau
  float ao=smoothstep(-3.5,.6,vW.y+1.4*g.g)*.8+.2; vec2 q=(vW-uRc).xz; float ct=1.-.75*exp(-dot(q/vec2(4.2,1.7),q/vec2(4.2,1.7)))*uAnneauR;
  c+=alb*ao*ct*(vec3(.030,.046,.040)*(N.y*.5+.6)+vec3(.05,.075,.07)*pow(max(dot(N,normalize(vec3(-.8,.25,-.6))),0.),2.))*uAmb;
  // la pierre éclaire la roche
  vec3 vg=uPg-vW; float dg=length(vg); vec3 fe=feux(vW,.0); float ng=max(dot(N,vg/dg),0.); c+=fe*(alb*(.25+.95*ng)+mi*pow(max(dot(N,normalize(vg/dg+Vw)),0.),30.)*.9)*ct;
  // un nom projeté sur la paroi, comme une diapositive de lumière
  if(uNomR.w>.002){ vec2 u=vec2((vW.x-uNomR.x)/uNomR.z+.5,(vW.y-uNomR.y)/(uNomR.z*.25)+.5); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.&&vW.z<-14.){ float m0=textureLod(uNom,u,0.).r, m1=textureLod(uNom,u,4.).r, m=m0*.92+m1*.22; vec3 k=uNomC*(1.+1.6*textureLod(uCaus,octa(normalize(vW-uPg)),1.).g); c+=m*uNomR.w*k*(alb*.95+.10+mi*.12)*(.45+.55*max(dot(N,normalize(vec3(0.,.1,1.))),0.)); } }
  o=vec4(brume(c,vW),vZ);
}`;

/* ------------------------------------------------------------------ orpins */
const VS_PLANTE = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec4 a; layout(location=4) in vec4 b; uniform mat4 uPV; uniform float uTps; out vec3 vN, vW, vC; out float vZ, vT;
void main(){ float cy=cos(b.z), sy=sin(b.z); mat3 Y=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy); float x=b.x, z=b.y; mat3 X=mat3(cos(x),-sin(x),0.,sin(x),cos(x),0.,0.,0.,1.), Z=mat3(1.,0.,0.,0.,cos(z),sin(z),0.,-sin(z),cos(z)); mat3 M=X*Z*Y;
  vec3 q=M*(p*a.w)+a.xyz; if(c.z>.5) q.xz+=.10*vec2(sin(uTps*.7+a.x),cos(uTps*.6+a.z)); vW=q; vN=M*n; vC=c; vT=b.w; gl_Position=uPV*vec4(q,1.); vZ=gl_Position.w; }`;
const FS_PLANTE = TETE + `in vec3 vN, vW, vC; in float vZ, vT; out vec4 o; ${MONDE}${OMBRE}
void main(){ vec3 N=normalize(vN), Vw=normalize(uOeil-vW); 
  vec3 v=mix(vec3(.075,.17,.060),vec3(.17,.27,.10),vT); v=mix(v*.55,v,smoothstep(0.,.5,vC.x)); vec3 pt=mix(vec3(.62,.10,.20),vec3(.42,.30,.10),vT*.6); float k=smoothstep(.70,1.,vC.x); vec3 al=mix(v,pt,k*.85);
  if(vC.z>.5) al=vC.z>1.5?vec3(.85,.62,.35):mix(vec3(.78,.28,.42),vec3(.80,.52,.60),smoothstep(.1,.9,vC.x))*(.8+.4*vT);
  vec3 L=normalize(uLp-vW), H=normalize(L+Vw); float nl=dot(N,L), fa=faisceau(vW), om=ombre(vW,N,3.);
  vec3 li=uLc*fa*om; float fin=vC.z>.5?1.:.45+.5*k; vec3 c=al*li*(max(nl,0.)*.26+max(-nl,0.)*.17*fin+.02);
  float nh=max(dot(N,H),0.); c+=li*(pow(nh,46.)*.16+pow(nh,9.)*.018)*step(0.,nl);
  c+=al*(vec3(.035,.055,.045)*(N.y*.5+.7)+vec3(.07,.10,.09)*pow(1.-max(dot(N,Vw),0.),3.))*uAmb*(.3+.7*smoothstep(-1.5,1.,vW.y));
  vec3 vg=normalize(uPg-vW); c+=feux(vW,.8)*(al+.05)*(.3+.9*max(dot(N,vg),0.));
  o=vec4(brume(c,vW),vZ); }`;

/* ------------------------------------------------------------------ ombre, lumière de la pierre, poussières, éclats */
const VS_NOIR = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 uPV, uM; uniform vec3 uDec; void main(){ gl_Position=uPV*uM*vec4(p+uDec,1.); }`;
const FS_NOIR = `#version 300 es
precision mediump float; void main(){}`;
const vsCaus = (N, C) => `#version 300 es
precision highp float; uniform vec4 uPl[${N}]; uniform mat4 uM; uniform vec3 uLl, uAbs; uniform vec2 uRk; uniform float uIor, uDisp, uEch, uGain; uniform int uN; out vec3 vC;
vec2 octa(vec3 d){ d=vec3(d.x,-.6*d.y-.8*d.z,.8*d.y-.6*d.z); d/=abs(d.x)+abs(d.y)+abs(d.z); vec2 q=d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x<0.?-1.:1.,d.z<0.?-1.:1.); return q*.5+.5; }
void main(){
  int id=gl_VertexID, ch=id%3; id/=3; int saut=id%${C}; id/=${C}; vec2 g=(vec2(id%uN,id/uN)+.5)/float(uN)*2.-1.; gl_Position=vec4(9.); gl_PointSize=2.; vC=vec3(0.);
  if(dot(g,g)>1.) return; vec2 xz=g*uRk; float y=1e5; vec3 n=vec3(0.,1.,0.);
  for(int k=0;k<${N};k++){ vec4 q=uPl[k]; if(q.y>.05){ float h=(q.w-q.x*xz.x-q.z*xz.y)/q.y; if(h<y){y=h;n=q.xyz;} } }
  vec3 p=vec3(xz.x,y,xz.y); if(y<0.) return; 
  vec3 b=vec3(sin(p.x*2.3+p.z*1.1),0.,cos(p.z*2.1-p.x*1.3))*.034; vec3 L=normalize(uLl-p*.018); float ci=dot(n,L); if(ci<.03) return;
  float nr=uIor+(float(ch)-1.)*uDisp; vec3 d=refract(-L,normalize(n+b),1./nr); float T=.95*ci, dist=0.;
  for(int i=0;i<=saut;i++){
    float t=1e5; for(int k=0;k<${N};k++){ float dn=dot(d,uPl[k].xyz); if(dn>1e-4){ float q=(uPl[k].w-dot(p,uPl[k].xyz))/dn; if(q<t&&q>-.05){t=q;n=uPl[k].xyz;} } }
    
    t=max(t,0.); p+=d*t; dist+=t; vec3 m=normalize(n+vec3(sin(p.y*2.+p.z*1.7),0.,cos(p.x*1.9))*.030); float co=dot(d,m), k2=1.-nr*nr*(1.-co*co), Fi=1.;
    if(k2>0.){ float ct=sqrt(k2), a=(nr*co-ct)/(nr*co+ct); Fi=clamp(a*a,0.,1.); }
    if(i==saut){ if(k2<=0.) return; T*=1.-Fi; d=nr*d+(sqrt(k2)-nr*co)*m; } else { T*=Fi; d=reflect(d,m); }
  }
  if(T<.004) return; vec3 q=normalize(p+d*24.); vec3 w=mat3(uM)*q; gl_Position=vec4(octa(w)*2.-1.,0.,1.); vec3 col=vec3(.10); col[ch]=1.; vC=col*exp(-uAbs*dist*uEch*1.7)*T*uGain; }`;
const FS_CAUS = `#version 300 es
precision mediump float; in vec3 vC; out vec4 o; void main(){ o=vec4(vC,1.); }`;
const VS_POUSSE = `#version 300 es
precision highp float; uniform mat4 uPV; uniform vec3 uLp, uLd, uOeil, uLc, uPg, uTeinte; uniform vec2 uCone; uniform float uTps, uH, uAp, uFoc, uEclat; out vec4 vC;
float h(float n){ return fract(sin(n*91.345)*47453.545); }
void main(){ float i=float(gl_VertexID); vec3 p=vec3(h(i)*64.-32.,h(i+.3)*34.-1.,h(i+.7)*66.-26.); p+=vec3(sin(uTps*.11+i),sin(uTps*.07+i*2.),cos(uTps*.09+i*1.7))*1.6; p.y=mod(p.y+uTps*(.12+.2*h(i+.1)),33.)-1.;
  vec4 c=uPV*vec4(p,1.); gl_Position=c; float z=max(c.w,.1), co=min(uAp*abs(z-uFoc)/z*uH*1.3,uH*.030), s=uH*.05/z+co; gl_PointSize=max(2.,min(s,uH*.034));
  float f=smoothstep(uCone.y,uCone.x,dot(normalize(p-uLp),uLd)); vec3 l=uLc*.055*f+uTeinte*uEclat*9./(30.+dot(p-uPg,p-uPg)); float e=uH*.0021/max(s*.5,uH*.0021); vC=vec4(l*(.25+h(i+.9))*e*e*2.2*smoothstep(2.5,8.,z),z); }`;
const FS_POUSSE = `#version 300 es
precision highp float; in vec4 vC; out vec4 o; uniform sampler2D uProf; uniform vec2 uPo; void main(){ if(texture(uProf,gl_FragCoord.xy*uPo).a<vC.a) discard; vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; o=vec4(vC.rgb*(.7+.3*r)*smoothstep(1.,.55,r),0.); }`;
const VS_ECLAT = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 v; uniform mat4 uPV; uniform vec2 uRes; out vec2 vU; out float vK, vZ;
void main(){ float s=gl_VertexID%2==0?-1.:1., t=gl_VertexID<2?0.:1.; vec4 A=uPV*vec4(a.xyz,1.), B=uPV*vec4(a.xyz-v.xyz*.022,1.); vec2 d=(A.xy/A.w-B.xy/B.w)*uRes; float l=length(d); d=l>.01?d/l:vec2(1.,0.); vec2 n=vec2(-d.y,d.x); float w=max(1.,v.w*uRes.y*1.1/A.w); vec4 P=t<.5?A:B; P.xy+=(n*s*w+d*(t<.5?w:-w))/uRes*P.w; gl_Position=P; vU=vec2(s,t); vK=a.w; vZ=A.w; }`;
const FS_ECLAT = `#version 300 es
precision highp float; in vec2 vU; in float vK, vZ; out vec4 o; uniform vec3 uC; uniform sampler2D uProf; uniform vec2 uPo; void main(){ if(texture(uProf,gl_FragCoord.xy*uPo).a<vZ-.3) discard; float k=smoothstep(1.,.2,abs(vU.x))*(1.-vU.y*.8); o=vec4(mix(uC*vec3(1.,.55,.25),uC*vec3(1.3,1.1,.9),vK)*k*vK*7.,0.); }`;

/* ------------------------------------------------------------------ tirage */
const FS_FLOU = TETE + `in vec2 vQ; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uAp, uFoc, uMax; uniform int uNb;
float cc(float z){ return clamp(uAp*(z-uFoc)/max(z,.05),-uMax,uMax); }
void main(){ vec2 u=vQ*.5+.5; vec4 c=texture(uT,u); float C=cc(c.a); vec3 s=min(c.rgb,vec3(14.)); float w=1.; float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
  for(int i=0;i<uNb;i++){ float r=sqrt((float(i)+.5)/float(uNb)), t=float(i)*2.39996+j; vec4 q=textureLod(uT,u+vec2(cos(t),sin(t))*r*uMax*uPx,0.); float k=abs(cc(q.a)), l=cc(q.a)>C+.6?min(k,abs(C)+.0001):k; float m=smoothstep(r*uMax-1.2,r*uMax+1.2,l); vec3 e=min(q.rgb,vec3(14.)); s+=e*m; w+=m; }
  o=vec4(s/w,abs(C)); }`;
const FS_BAS = TETE + `in vec2 vQ; out vec4 o; uniform sampler2D uT, uP; uniform vec2 uPx; uniform float uSeuil;
void main(){ vec2 u=vQ*.5+.5; vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 w=u+uPx*vec2(i%2==0?-1.:1.,i<2?-1.:1.); vec3 c=texture(uT,w).rgb+texture(uP,w).rgb; if(uSeuil>0.){ c=min(c,vec3(9.)); float m=max(c.r,max(c.g,c.b)); c*=max(m-uSeuil,0.)/max(m,.001); } s+=c; } o=vec4(s*.25,1.); }`;
const FS_HAUT = TETE + `in vec2 vQ; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ vec2 u=vQ*.5+.5; vec3 s=texture(uT,u).rgb*4.; s+=(texture(uT,u+uPx*vec2(1,0)).rgb+texture(uT,u-uPx*vec2(1,0)).rgb+texture(uT,u+uPx*vec2(0,1)).rgb+texture(uT,u-uPx*vec2(0,1)).rgb)*2.; s+=texture(uT,u+uPx).rgb+texture(uT,u-uPx).rgb+texture(uT,u+uPx*vec2(1,-1)).rgb+texture(uT,u-uPx*vec2(1,-1)).rgb; o=vec4(s/16.,1.); }`;
const FS_FIN = TETE + `in vec2 vQ; out vec4 o; uniform sampler2D uT, uF, uB, uP; uniform vec2 uRes; uniform float uAp, uFoc, uMax, uTps, uExpo, uHalo, uNuit; uniform vec3 uTeinte;
vec3 film(vec3 x){ x*=uExpo; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 u=vQ*.5+.5; float r2=dot(vQ,vQ); vec2 ab=vQ*r2*.0009;
  vec4 c=texture(uT,u); vec4 f=texture(uF,u); c.r=texture(uT,u+ab).r; c.b=texture(uT,u-ab).b; float C=max(abs(clamp(uAp*(c.a-uFoc)/max(c.a,.05),-uMax,uMax)),f.a*.85); vec3 x=mix(c.rgb,f.rgb,smoothstep(.7,2.4,C));
  x+=texture(uP,u).rgb; vec3 b=texture(uB,u).rgb; x+=b*uHalo; x*=1.-.30*smoothstep(.35,2.1,r2); x*=uNuit;
  float l=dot(x,vec3(.25,.6,.15)); x=max(x+vec3(-.0015,.0022,.0006)*smoothstep(.10,.0,l),0.);
  x=film(x); x=pow(x,vec3(1./2.2)); x=mix(x,x*x*(3.-2.*x),.28); 
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uTps)*61.,vec2(12.9898,78.233)))*43758.5453)-.5; x+=g*.030*(1.-.6*x); o=vec4(x,1.); }`;

/* ================================================================== moteur */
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
export class Film {
  /* prépare tout sans figer la page : les programmes se compilent en parallèle quand le navigateur le permet */
  static async creer(c, o, e) { const f = new Film(c, o); f.definir(e); if (f.G) { f.pierreProg(false); if (o.dedans) f.pierreProg(true); f.causProg(); } await f.attendre(); f.preparer(); f.fixer(); return f; }
  attendre() { const gl = this.gl, x = gl.getExtension('KHR_parallel_shader_compile'); gl.flush(); if (!x) return new Promise(r => setTimeout(r, 0)); return new Promise(r => { const v = () => this.file.every(p => gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR)) ? r() : setTimeout(v, 30); v(); }); }
  constructor(c, o = {}) {
    this.c = c; this.o = Object.assign({ mobile: false, dpr: 1.5, garder: false }, o);
    const gl = this.gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: this.o.garder });
    if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('webgl2 absent');
    gl.getExtension('OES_texture_float_linear'); this.vide0 = gl.createVertexArray(); this.progs = {}; this.file = []; const m = this.o.mobile;
    this.metal = this.prog(VS, FS_METAL); this.rocheP = this.prog(VS, FS_ROCHE); this.planteP = this.prog(VS_PLANTE, FS_PLANTE); this.noir = this.prog(VS_NOIR, FS_NOIR); this.noirP = this.prog(VS_PLANTE, FS_NOIR);
    this.pouP = this.prog(VS_POUSSE, FS_POUSSE); this.eclP = this.prog(VS_ECLAT, FS_ECLAT); this.flouP = this.prog(VS_PLEIN, FS_FLOU); this.basP = this.prog(VS_PLEIN, FS_BAS); this.hautP = this.prog(VS_PLEIN, FS_HAUT); this.finP = this.prog(VS_PLEIN, FS_FIN);
    this.mR = this.tampon(roche(m ? 170 : 250)); const s = semis(!m); this.mF = this.tampon(rosette(!m), s.R); this.mFl = this.tampon(fleur(!m), s.F);
    this.grainP = this.prog(VS_PLEIN, FS_GRAIN); this.cibleOmbre(m ? 1024 : 2048); this.TC = m ? 256 : 512; this.caus = this.cible(this.TC, this.TC, true);
    this.texT = this.tex2(); this.texM = this.tex2(); this.texN = this.tex2(); this.graver(''); this.ecrire(this.texM, 'Orpin', 2.0); this.nom = '';
    this.eclB = gl.createBuffer(); this.eclV = gl.createVertexArray(); gl.bindVertexArray(this.eclV); gl.bindBuffer(gl.ARRAY_BUFFER, this.eclB); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    this.ecl = []; this.tps = 0; this.saut = 0; this.vs = 0; this.coup = 0;
    /* la prise : caméra, lampe, réglages d'image. Les pages écrivent dans v, l'image suit */
    this.v = { ox: 0, oy: 14, oz: 60, cx: 0, cy: 10, cz: 0, ux: 0, uy: 1, uz: 0, fov: .5, rou: 0, foc: 60, ap: 6, lx: -.35, ly: .55, tx: 0, ty: 8, tz: 0, cone: .30, lum: 1, amb: 1, ecl: 1, lac: 0, couche: 0, mot: 0, nom: 0, nx: 0, ny: 15, nz: 44, expo: 1, raie: 1, nuit: 1, dx: 0, dy: 0 };
    this.p = { ...this.v }; this.te = [0, 0, 0]; this.ai = [.02, .03, .025]; this.chaud = 0; this.sale = true; this.lent = 0;
  }
  preparer() { if (!this.tGrain) this.grain(); }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram(), S = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); this.file.push(p); let u = null;
    return { p, get u() { if (u) return u; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(S.map(h => gl.getShaderInfoLog(h)).join('\n') + gl.getProgramInfoLog(p)); u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); } return u; } };
  }
  tampon(m, inst) {
    const gl = this.gl, vao = gl.createVertexArray(), b = []; gl.bindVertexArray(vao);
    [m.p, m.n, m.c].forEach((d, k) => { if (!d) return; const x = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, x); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0); b.push(x); });
    if (inst) { const x = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, x); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW); for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(3 + k); gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(3 + k, 1); } b.push(x); }
    const x = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); b.push(x); gl.bindVertexArray(null); return { vao, b, n: m.i.length, k: inst ? inst.length / 8 : 0 };
  }
  liberer(t) { if (t) { t.b.forEach(b => this.gl.deleteBuffer(b)); this.gl.deleteVertexArray(t.vao); } }
  trace(m) { const gl = this.gl; gl.bindVertexArray(m.vao); m.k ? gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, m.k) : gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
  plein() { const gl = this.gl; gl.bindVertexArray(this.vide0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  tex2() { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  cible(w, h, mip) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h };
  }
  cibleOmbre(T) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, T, T);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); this.omb = { t, f, T };
  }
  grain() {
    const gl = this.gl, T = this.o.mobile ? 512 : 1024, t = this.tGrain = gl.createTexture(), P = this.grainP; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.log2(T) + 1, gl.RGBA8, T, T); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, T, T); gl.useProgram(P.p); this.plein(); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
  }
  poser(t, c) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); this.sale = true; }
  /* un mot blanc sur noir, 4 fois plus large que haut */
  ecrire(t, mot, gras = 0) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 2048; c.height = 512; x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 512); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.lineJoin = 'round';
    let k = 460; x.font = `${k}px Federo`; const l = x.measureText(mot).width; if (l > 1960) x.font = `${k *= 1960 / l}px Federo`; this.long = Math.min(1960, l) / 2048; x.lineWidth = gras * 4; const y = 256 + k * .26; x.fillText(mot, 1024, y); if (gras) x.strokeText(mot, 1024, y); this.poser(t, c);
  }
  nommer(m) { if (m !== this.nom) { this.nom = m; if (m) this.ecrire(this.texN, m, 1); } }
  graver(txt, ecr) {
    if (this.txt === txt + ecr) return; this.txt = txt + ecr; const c = this.toile = this.toile || document.createElement('canvas'), H = 256, x = c.getContext('2d', { willReadFrequently: true }), F = ecr === 'plume' ? `italic 400 160px Federo` : ecr === 'baton' ? `500 146px Commissioner` : `400 166px Federo`;
    x.font = F; if ('letterSpacing' in x) x.letterSpacing = '8px'; const w = Math.min(4096, Math.ceil(x.measureText(txt || ' ').width) + 90); c.width = w; c.height = H; x.font = F; if ('letterSpacing' in x) x.letterSpacing = '8px';
    x.fillStyle = '#000'; x.fillRect(0, 0, w, H); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.filter = 'blur(2px)'; x.fillText(txt, 45, H * .53); this.poser(this.texT, c); this.ratio = txt ? w / H : 0;
  }

  definir(e) {
    this.e = e; if (!this.g) { const pi = PIERRES[e.pierre]; this.g = { n: pi.n, d: pi.d, a: [...pi.a] }; } const A = ANNEAUX[e.anneau], ri = e.taille / (2 * Math.PI), ro = ri + A.e, avec = e.pierre !== 'aucune', et = e.serti === 'etoile'; this.ri = ri; this.ro = ro; this.larg = A.l;
    const affine = !avec || et ? 0 : e.anneau === 'ruban' ? .30 : e.anneau === 'fil' ? 0 : .22, cle = [e.anneau, e.taille, avec && !et].join();
    if (cle !== this.cleA) { this.liberer(this.mA); this.mA = this.tampon(maillageAnneau(e.anneau, ri, affine, this.o.mobile ? 220 : 360)); this.cleA = cle; }
    const cleT = [cle, avec, avec && (e.culasse || PIERRES[e.pierre].culasse), e.forme, e.mm, e.serti].join();
    if (cleT !== this.cleT) {
      this.cleT = cleT; this.liberer(this.mT); this.liberer(this.mP); this.mT = this.mP = null;
      if (avec) { const forme = et ? 'rond' : e.forme, R = (et ? 2.6 : e.mm) / 2, G = this.G = facettes(forme, R, e.culasse || PIERRES[e.pierre].culasse), M = monture({ serti: e.serti, forme, R, gem: G, dessus: ro - (affine ? A.e * .65 * affine : 0), larg: A.l });
        this.mT = this.tampon(M); this.mP = this.tampon(maillagePierre(G)); this.yG = M.y; this.R = R; this.K = FORMES[forme].k; this.formeR = forme; this.plats = new Float32Array(G.plans.flat()); }
    }
    this.graver(e.gravure || '', e.ecriture); this.causK = ''; this.sale = true;
  }
  pierreProg(ded, n = this.G.plans.length) { const b = this.o.mobile ? 5 : 7, k = n + '_' + ded; return this.progs[k] = this.progs[k] || this.prog(ded ? VS_PLEIN : VS, fsPierre(n, b, ded)); }
  causProg(n = this.G.plans.length) { const C = this.o.mobile ? 2 : 4, k = 'c' + n; this.causC = C; return this.progs[k] = this.progs[k] || this.prog(vsCaus(n, C), FS_CAUS); }

  /* compile d'avance les programmes d'une autre taille de pierre */
  prevoir(e) { if (e.pierre === 'aucune') return; const n = facettes(e.serti === 'etoile' ? 'rond' : e.forme, 2, 42).plans.length; this.pierreProg(false, n); this.causProg(n); }

  /* place de la bague : debout, ou couchée (0 à 1), tournée de lac */
  placer() {
    const p = this.p, k = p.couche, W = this.larg / 2, Rp = this.mT && this.e.serti !== 'etoile' ? Math.max(this.R * this.K, W) : W, incl = Math.asin(Math.min(.6, (Rp - W) / ((this.yG || 0) + this.ro || 1))) * k;
    const M = mul(rotY(p.lac), rotX(-Math.PI / 2 * k + incl)); M[13] = (1 - k) * (this.ro - .42) + k * (W * Math.cos(incl) + Math.sin(incl) * this.ro + .12) + Math.sin(k * Math.PI) * 2.2 + this.saut; this.M = M;
    this.pg = this.mP ? versMonde(M, [0, this.yG, 0]) : [0, this.ro, 0];
  }
  dimension() {
    const c = this.c, d = Math.min(window.devicePixelRatio || 1, this.o.dpr), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d), gl = this.gl; if (!w || !h) return; if (c.width === w && c.height === h && this.sc) return; c.width = w; c.height = h; this.sale = true;
    if (this.sc) { for (const t of [this.sc, this.fl, this.po, ...this.bl]) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } gl.deleteFramebuffer(this.ms.f); this.ms.r.forEach(r => gl.deleteRenderbuffer(r)); }
    this.sc = this.cible(w, h); this.fl = this.cible(Math.ceil(w / 2), Math.ceil(h / 2)); this.po = this.cible(Math.ceil(w / 2), Math.ceil(h / 2)); this.noirT = this.noirT || this.cible(1, 1); this.bl = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bl.push(this.cible(a, b)); }
    const n = Math.min(this.o.mobile ? 2 : 4, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)[0] || 0), f = gl.createFramebuffer(), r = [gl.createRenderbuffer(), gl.createRenderbuffer()]; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([k, at], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, r[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, k, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r[i]); }); this.ms = { f, r };
  }

  commun(u) {
    const gl = this.gl, p = this.p; gl.uniform3fv(u.uOeil, this.oeil); gl.uniform3fv(u.uLp, this.Lp); gl.uniform3fv(u.uLd, this.Ld); gl.uniform3f(u.uLc, 15.5 * p.lum, 13.6 * p.lum, 10.8 * p.lum); gl.uniform3fv(u.uAir, this.ai); gl.uniform3fv(u.uPg, this.pg); gl.uniform3fv(u.uTeinte, this.te); gl.uniform2f(u.uCone, Math.cos(p.cone * .62), Math.cos(p.cone * 1.12)); gl.uniform1f(u.uEclat, this.mP && !this.vide ? p.ecl * p.lum * (1 + this.coup * 1.6) : 0); gl.uniform1f(u.uAmb, p.amb);
    if (u.uCaus) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.caus.t); gl.uniform1i(u.uCaus, 0); }
    if (u.uOmb) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.omb.t); gl.uniform1i(u.uOmb, 1); gl.uniformMatrix4fv(u.uOPV, false, this.OPV); gl.uniform1f(u.uOpx, 1 / this.omb.T * this.omb.T / 1024); }
    if (u.uPV) gl.uniformMatrix4fv(u.uPV, false, this.PV); if (u.uTps) gl.uniform1f(u.uTps, this.tps);
  }
  lumiere() {
    const p = this.p, az = Math.atan2(this.oeil[0], this.oeil[2] + 1e-4); // la lampe suit l'œil quand il tourne autour
    const x = p.lx * 1.35, y = .55 + p.ly * .95, z = .62 - p.ly * .5, c = Math.cos(az * .8), s = Math.sin(az * .8), d = V.norm([x * c + z * s, y, -x * s + z * c]), T = [p.tx + p.lx * 2.5, p.ty, p.tz]; this.Lp = T.map((t, i) => t + d[i] * 78); this.Ld = d.map(v => -v);
    const w = regard(this.Lp, T), f = 1 / Math.tan(Math.min(p.cone * 1.2, .42)), n = 30, F = 170; this.OPV = mul(new Float32Array([f, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]), w.m);
  }
  passeOmbre() {
    const gl = this.gl, { p, u } = this.noir; gl.bindFramebuffer(gl.FRAMEBUFFER, this.omb.f); gl.viewport(0, 0, this.omb.T, this.omb.T); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3);
    gl.useProgram(p); gl.uniformMatrix4fv(u.uPV, false, this.OPV); const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); gl.uniform3f(u.uDec, 0, 0, 0); gl.uniformMatrix4fv(u.uM, false, I); this.trace(this.mR);
    if (!this.seule) { gl.uniformMatrix4fv(u.uM, false, this.M); this.trace(this.mA); if (this.mT) this.trace(this.mT); if (this.mP && !this.vide) { gl.uniform3f(u.uDec, 0, this.yG, 0); this.trace(this.mP); } }
    gl.useProgram(this.noirP.p); gl.uniformMatrix4fv(this.noirP.u.uPV, false, this.OPV); gl.uniform1f(this.noirP.u.uTps, this.tps); this.trace(this.mF); this.trace(this.mFl); gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  passeCaus() {
    if (!this.mP || this.vide) return; const k = [this.cleT, this.g.n.toFixed(2), ...this.g.a.map(x => x.toFixed(2)), ...this.Ld.map(x => x.toFixed(2)), this.p.lac.toFixed(2), this.p.couche.toFixed(2)].join(); if (k === this.causK) return; this.causK = k;
    const gl = this.gl, { p, u } = this.causProg(), pi = PIERRES[this.e.pierre], N = this.o.mobile ? 64 : 128, C = this.caus; gl.bindFramebuffer(gl.FRAMEBUFFER, C.f); gl.viewport(0, 0, C.w, C.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(p);
    gl.uniform4fv(u.uPl, this.plats); gl.uniformMatrix4fv(u.uM, false, this.M); const l = versLocal(this.M, this.Ld.map((d, i) => -d + this.M[12 + i])); gl.uniform3fv(u.uLl, l); gl.uniform3fv(u.uAbs, this.g.a); gl.uniform2f(u.uRk, this.R, this.R * (this.formeR === 'poire' ? 1.4 : this.K)); gl.uniform1f(u.uIor, this.g.n); gl.uniform1f(u.uDisp, this.g.d * .9); gl.uniform1f(u.uEch, Math.min(1.4, 2.6 / this.R)); gl.uniform1f(u.uGain, 15 * (128 / N) ** 2 * (C.w / 512) ** 2 * (this.g.n > 2 ? .55 : 1)); gl.uniform1i(u.uN, N);
    gl.bindVertexArray(this.vide0); gl.drawArrays(gl.POINTS, 0, N * N * this.causC * 3); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, C.t); gl.generateMipmap(gl.TEXTURE_2D);
  }

  rendre() {
    this.dimension(); if (!this.e || !this.sc) return; const gl = this.gl, e = this.e, v = this.p, W = this.c.width, H = this.c.height, asp = W / H, pi = PIERRES[e.pierre]; this.placer();
    this.oeil = [v.ox, v.oy, v.oz]; const cam = regard(this.oeil, [v.cx, v.cy, v.cz], v.rou, [v.ux, v.uy, v.uz]), f = 1 / Math.tan(v.fov / 2), n = .06, F = 240; this.PV = mul(new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, v.dx, v.dy, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]), cam.m); this.lumiere();
    const oL = versLocal(this.M, this.oeil), oG = this.mP ? [oL[0], oL[1] - this.yG, oL[2]] : oL; let ds = 1e9; if (this.mP) { ds = -1e9; for (const q of this.G.plans) ds = Math.max(ds, V.dot(q, oG) - q[3]); } const ded = this.ded = ds < .012 && !this.vide;
    this.passeCaus(); if (!ded) { if (this.o.mobile && this.OPVd && (this.tour = !this.tour) && !this.sale) this.OPV = this.OPVd; else { this.passeOmbre(); this.OPVd = this.OPV; this.sale = false; } } // téléphone : les ombres se redessinent une image sur deux
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.f); gl.viewport(0, 0, W, H); gl.clearColor(this.ai[0] * .28, this.ai[1] * .28, this.ai[2] * .28, 200); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    const met = METAUX[e.metal], loc = a => [0, 1, 2].map(i => this.M[i * 4] * a[0] + this.M[i * 4 + 1] * a[1] + this.M[i * 4 + 2] * a[2]);
    const gemme = d => { const { p, u } = this.pierreProg(d); gl.useProgram(p); this.commun(u); const M = mul(this.M, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, this.yG, 0, 1])); gl.uniformMatrix4fv(u.uM, false, M); if (u.uDec) gl.uniform3f(u.uDec, 0, 0, 0); gl.uniform3fv(u.uOeilL, oG); gl.uniform3fv(u.uF, met); gl.uniform3fv(u.uAbs, this.g.a); gl.uniform4fv(u.uPl, this.plats); gl.uniform1f(u.uIor, this.g.n); gl.uniform1f(u.uDisp, this.g.d); gl.uniform1f(u.uFeu, v.lum); gl.uniform1f(u.uSerti2, e.pierre === 'diamant' ? 0 : .8); gl.uniform1f(u.uSerti, e.serti === 'griffes' ? .75 : 1); gl.uniform1f(u.uEch, Math.min(1.4, 2.6 / this.R));
      gl.uniform1f(u.uEntree, Math.min(1, Math.max(0, ds) / 2.4)); gl.uniform1f(u.uFond, d ? 1 : 1 - Math.min(1, Math.max(0, ds) / 9)); gl.uniform1f(u.uZ, v.foc); gl.uniform3fv(u.uCX, loc(cam.x)); gl.uniform3fv(u.uCY, loc(cam.y)); gl.uniform3fv(u.uCZ, loc(cam.z)); gl.uniform2f(u.uTan, asp / f, 1 / f); if (u.uDec2) gl.uniform2f(u.uDec2, v.dx, v.dy); gl.uniform1f(u.uMotF, v.mot); gl.uniform1f(u.uMotL, this.motL || 3); gl.uniform1f(u.uMotY, -.25 * this.R); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.texM); gl.uniform1i(u.uMot, 2); d ? this.plein() : this.trace(this.mP); };
    if (ded) { gl.disable(gl.DEPTH_TEST); gemme(true); }
    else {
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      if (!this.seule) {
        const { p, u } = this.metal; gl.useProgram(p); this.commun(u); gl.uniformMatrix4fv(u.uM, false, this.M); gl.uniform3fv(u.uF, met); gl.uniform3fv(u.uOeilL, oL); gl.uniform1f(u.uRi, this.ri); gl.uniform1f(u.uRo, this.ro); gl.uniform1f(u.uW, this.larg); gl.uniform1f(u.uRug, .03); gl.uniform1f(u.uRaie, v.raie); gl.uniform1f(u.uChaud, this.chaud); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.texT); gl.uniform1i(u.uTexte, 2);
        const et = this.mP && e.serti === 'etoile'; gl.uniform1f(u.uEtoile, et ? this.R : 0); gl.uniform1f(u.uPierreR, this.mP && !et && !this.vide ? this.R * .86 : 0); gl.uniform3f(u.uPierreC, 0, this.yG || 0, 0); gl.uniform3fv(u.uPierreCol, e.serti === 'clos' ? met.map(x => x * 1.4) : this.g.a.map(a => Math.exp(-a * 2.6)));
        const h = Math.min(this.larg * .80, e.anneau === 'fil' ? 1.25 : 3.1), max = (e.cote === 'dehors' ? this.ro : this.ri) * (e.cote === 'dehors' ? 2.2 : 1.9); let lg = h * this.ratio, hg = h; if (lg > max) { hg *= max / lg; lg = max; } gl.uniform4f(u.uGrav, Math.PI, lg || 1, hg || 1, this.ratio ? (e.cote === 'dehors' ? -1 : 1) : 0);
        gl.uniform3f(u.uDec, 0, 0, 0); gl.uniform1f(u.uTete, 0); this.trace(this.mA); if (this.mT) { gl.uniform1f(u.uTete, 1); this.trace(this.mT); }
      }
      if (this.mP && !this.vide) gemme(false);
      { const { p, u } = this.planteP; gl.useProgram(p); this.commun(u); this.trace(this.mF); this.trace(this.mFl); }
      { const { p, u } = this.rocheP; gl.useProgram(p); this.commun(u); gl.uniformMatrix4fv(u.uM, false, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])); gl.uniform3f(u.uDec, 0, 0, 0); gl.uniform3f(u.uRc, 0, 0, 0); gl.uniform1f(u.uAnneauR, this.seule ? 0 : 1 - v.couche); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tGrain); gl.uniform1i(u.uG, 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.texN); gl.uniform1i(u.uNom, 3); gl.uniform4f(u.uNomR, v.nx, v.ny, v.nz, this.nom ? v.nom : 0); const k = this.te; gl.uniform3f(u.uNomC, 1.1 + k[0] * 5, 1.1 + k[1] * 5, 1.1 + k[2] * 5); this.trace(this.mR); }
      gl.disable(gl.DEPTH_TEST);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.sc.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); this.tirage(W, H);
  }
  /* poussières et éclats de métal : tracés après le flou, chacun a le sien ; la profondeur de l'image les cache */
  legers(W, H) {
    const gl = this.gl, v = this.p, met = METAUX[this.e.metal]; gl.bindFramebuffer(gl.FRAMEBUFFER, this.po.f); gl.viewport(0, 0, this.po.w, this.po.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (this.ded) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const prof = u => { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.sc.t); gl.uniform1i(u.uProf, 4); gl.uniform2f(u.uPo, 1 / this.po.w, 1 / this.po.h); };
    { const { p, u } = this.pouP; gl.useProgram(p); this.commun(u); prof(u); gl.uniform1f(u.uH, this.po.h); gl.uniform1f(u.uAp, v.ap * .001); gl.uniform1f(u.uFoc, v.foc); gl.bindVertexArray(this.vide0); gl.drawArrays(gl.POINTS, 0, this.o.mobile ? 110 : 260); }
    if (this.ecl.length) { const D = new Float32Array(this.ecl.length * 8); this.ecl.forEach((q, i) => D.set([q.x, q.y, q.z, Math.min(1, q.t * 2.2), q.vx, q.vy, q.vz, q.s], i * 8)); const { p, u } = this.eclP; gl.useProgram(p); prof(u); gl.uniformMatrix4fv(u.uPV, false, this.PV); gl.uniform2f(u.uRes, W, H); gl.uniform3fv(u.uC, met); gl.bindVertexArray(this.eclV); gl.bindBuffer(gl.ARRAY_BUFFER, this.eclB); gl.bufferData(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.ecl.length); }
    gl.disable(gl.BLEND);
  }
  tirage(W, H) {
    const gl = this.gl, v = this.p, ap = v.ap * .001 * H, max = Math.min(H * .022, this.o.mobile ? 18 : 30); let q; const T = (u, k, t) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(u, k); }, vers = c => { gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.f : null); gl.viewport(0, 0, c ? c.w : W, c ? c.h : H); };
    q = this.flouP; gl.useProgram(q.p); vers(this.fl); T(q.u.uT, 0, this.sc); gl.uniform2f(q.u.uPx, 1 / W, 1 / H); gl.uniform1f(q.u.uAp, ap); gl.uniform1f(q.u.uFoc, v.foc); gl.uniform1f(q.u.uMax, max); gl.uniform1i(q.u.uNb, this.o.mobile ? 12 : 44); this.plein(); this.legers(W, H);
    q = this.basP; gl.useProgram(q.p); this.bl.forEach((b, i) => { const s = i ? this.bl[i - 1] : this.fl; vers(b); T(q.u.uT, 0, s); gl.uniform2f(q.u.uPx, .5 / s.w, .5 / s.h); T(q.u.uP, 1, i ? this.noirT : this.po); gl.uniform1f(q.u.uSeuil, i ? 0 : .85); this.plein(); });
    q = this.hautP; gl.useProgram(q.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = this.bl.length - 1; i > 0; i--) { vers(this.bl[i - 1]); T(q.u.uT, 0, this.bl[i]); gl.uniform2f(q.u.uPx, 1 / this.bl[i].w, 1 / this.bl[i].h); this.plein(); } gl.disable(gl.BLEND);
    q = this.finP; gl.useProgram(q.p); vers(null); T(q.u.uT, 0, this.sc); T(q.u.uF, 1, this.fl); T(q.u.uB, 2, this.bl[0]); T(q.u.uP, 3, this.po); gl.uniform2f(q.u.uRes, W, H); gl.uniform1f(q.u.uAp, ap); gl.uniform1f(q.u.uFoc, v.foc); gl.uniform1f(q.u.uMax, max); gl.uniform1f(q.u.uTps, this.tps); gl.uniform1f(q.u.uExpo, .95 * v.expo); gl.uniform1f(q.u.uHalo, .085); gl.uniform1f(q.u.uNuit, v.nuit); this.plein(); gl.bindVertexArray(null);
  }

  /* ---------- éclats : le burin lève des copeaux à l'endroit de la dernière lettre */
  etinceler(n = 26, u = 1) {
    if (!this.ratio) return; const h = Math.min(this.larg * .8, 3.1), L = Math.min(h * this.ratio, this.ri * 1.9), d = this.e.cote === 'dehors', R = d ? this.ro : this.ri, a = Math.PI - (u - .5) * L / R * 1; // lu de gauche à droite
    for (let i = 0; i < n; i++) { const z = (Math.random() - .5) * h * .7, b = a + (Math.random() - .5) * .08, q = versMonde(this.M, [Math.sin(b) * R, Math.cos(b) * R, z]), o = versMonde(this.M, [0, 0, 0]), k = d ? -1 : 1, N = V.norm(V.sub(o, q)).map(x => x * k), s = 9 + Math.random() * 30; this.ecl.push({ x: q[0], y: q[1], z: q[2], vx: N[0] * s + (Math.random() - .3) * 20, vy: Math.abs(N[1]) * s * .9 + Math.random() * 12, vz: N[2] * s + (Math.random() - .35) * 22, s: .035 + Math.random() * .07, t: .7 + Math.random() * .9 }); }
    if (this.ecl.length > 260) this.ecl.splice(0, this.ecl.length - 260); this.chaud = 1; this.reveil();
  }

  /* l'anneau se repose sur la pierre ; des éclats partent de tout son tour ; la pierre lance ses feux */
  tomber(h = 3.2) { this.saut = h; this.vs = 0; this.reveil(); }
  gerbe(n = 40) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, z = (Math.random() - .5) * this.larg, q = versMonde(this.M, [Math.sin(a) * this.ro, Math.cos(a) * this.ro, z]), d = V.sub(versMonde(this.M, [Math.sin(a), Math.cos(a), 0]), versMonde(this.M, [0, 0, 0])), s = 5 + Math.random() * 20; this.ecl.push({ x: q[0], y: q[1], z: q[2], vx: d[0] * s, vy: d[1] * s + 8, vz: d[2] * s + (Math.random() - .3) * 16, s: .03 + Math.random() * .05, t: .4 + Math.random() * .8 }); } this.reveil(); }
  eclater() { this.coup = 1; this.reveil(); }

  /* ---------- une seule boucle ---------- */
  viser(p) { Object.assign(this.v, p); this.reveil(); }
  fixer() { Object.assign(this.p, this.v); const pi = PIERRES[this.e?.pierre || 'aucune']; this.g = { n: pi.n, d: pi.d, a: [...pi.a] }; this.te = [...pi.l]; this.ai = [...pi.v].map((x, i) => x * .55 + [.006, .012, .009][i]); this.sale = true; }
  reveil() { if (!this.raf && this.actif) { this.t0 = performance.now(); this.raf = requestAnimationFrame(t => this.pas(t)); } }
  demarrer() { this.actif = true; this.sale = true; this.reveil(); }
  arreter() { this.actif = false; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; }
  avancer(dt) {
    const g = (o, c, k) => { for (const i in c) o[i] += (c[i] - o[i]) * k; }, a = 1 - Math.exp(-dt * (this.vif || 6)), { lx, ly, tx, ty, ...r } = this.v; g(this.p, r, a); g(this.p, { lx, ly, tx, ty }, 1 - Math.exp(-dt * 5));
    const pi = PIERRES[this.e.pierre], b = 1 - Math.exp(-dt * 3.2); g(this.te, pi.l, b); if (this.e.pierre !== 'aucune') { g(this.g.a, pi.a, b); this.g.n += (pi.n - this.g.n) * b; this.g.d += (pi.d - this.g.d) * b; } g(this.ai, pi.v.map((x, i) => x * .55 + [.006, .012, .009][i]), b); this.chaud *= Math.exp(-dt * 2.6); this.coup *= Math.exp(-dt * 2.4);
    if (this.saut > 0 || this.vs) { this.vs -= 95 * dt; this.saut += this.vs * dt; if (this.saut <= 0) { this.saut = 0; this.vs = this.vs < -9 ? this.vs * -.30 : 0; } }
    for (const q of this.ecl) { q.t -= dt; q.vy -= 52 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .15 && q.vy < 0) { q.vy *= -.35; q.vx *= .6; q.vz *= .6; q.y = .15; } } this.ecl = this.ecl.filter(q => q.t > 0);
  }
  pas(t) {
    if (this.eco && (this.pair = !this.pair)) { this.raf = requestAnimationFrame(x => this.pas(x)); return; }
    if (this.o.mobile && t - this.t0 < 10 && t > this.t0) { this.raf = requestAnimationFrame(x => this.pas(x)); return; }
    this.raf = 0; const br = (t - this.t0) / 1000, dt = Math.min(.05, Math.max(.001, br)); this.t0 = t; this.tps += dt; if (this.avant) this.avant(dt, t); this.avancer(dt); this.rendre();
    // appareil lent : la définition baisse avant la fluidité
    if (this.o.mobile) { if (!this.eco && !this.o.garder) { this.ryt ||= rythme(.55); this.d0 ||= Math.min(this.o.dpr, window.devicePixelRatio || 1); if (this.ryt.mesure(br * 1000)) this.o.dpr = this.d0 * this.ryt.q; if (this.ryt.trop && this.quandTrop) return this.quandTrop(); } }
    else if (!this.eco && br > .03 && br < .5 && !this.o.garder) { if (++this.lent > 14 && this.o.dpr > .6) { this.o.dpr = Math.max(.6, Math.min(this.o.dpr, window.devicePixelRatio || 1) * .8); this.lent = 0; } } else if (this.lent) this.lent -= .5;
    if (!this.raf && this.actif) this.raf = requestAnimationFrame(x => this.pas(x));
  }
}
