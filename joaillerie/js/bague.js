/* Orpin : rendu de la bague en WebGL 2, sans bibliothèque.
   - métal : studio calculé dans le shader (boîtes à lumière + zones noires), reflets de la bague sur elle-même
   - pierre : chaque rayon est suivi dans le polyèdre des facettes (réfraction, réflexions internes, dispersion, absorption)
   - sol : ombre douce de la vraie géométrie et lumière renvoyée par la pierre et l'or */

import { ANNEAUX, FORMES, contour, facettes, maillageAnneau, maillagePierre, monture } from './geometrie.js';

export const METAUX = {
  jaune:   { f: [1.0, .675, .265], nom: 'or jaune' },
  rose:    { f: [1.0, .665, .50], nom: 'or rose' },
  gris:    { f: [.86, .83, .775], nom: 'or gris' },
  platine: { f: [.82, .82, .825], nom: 'platine' }
};
export const PIERRES = {
  diamant:    { n: 2.417, d: .030, a: [.004, .004, .007], culasse: 40.9 },
  saphir:     { n: 1.766, d: .014, a: [.66, .36, .045], culasse: 42.5 },
  emeraude:   { n: 1.578, d: .010, a: [.86, .17, .36], culasse: 44 },
  tourmaline: { n: 1.632, d: .013, a: [.05, .40, .19], culasse: 43.5 },
  grenat:     { n: 1.76, d: .018, a: [.10, .95, .62], culasse: 42.5 }
};

/* ---------- mathématiques ---------- */
const V = {
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
};
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
const dirM = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];
const dirMt = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[4] * v[0] + m[5] * v[1] + m[6] * v[2], m[8] * v[0] + m[9] * v[1] + m[10] * v[2]];

/* ---------- shaders ---------- */
const STUDIO = `
uniform vec3 uL; uniform vec3 uOeil; uniform float uExpo;
// boîte à lumière rectangulaire, bords adoucis selon la rugosité
float boite(vec3 d, vec3 c, vec2 t, float s, float roll){
  float k = dot(d,c); if(k<=.02) return 0.;
  vec3 r = normalize(cross(vec3(.02,1.,.03),c)), u = cross(c,r);
  float cr=cos(roll), sr=sin(roll); vec2 q = vec2(dot(d,r),dot(d,u))/k; q = mat2(cr,-sr,sr,cr)*q;
  vec2 e = smoothstep(t+s, t-s, abs(q));
  return e.x*e.y;
}
vec3 studio(vec3 d, float s){
  float y = d.y;
  // salle : plafond sombre, horizon clair, sol de granit
  vec3 c = mix(vec3(.62,.64,.63), vec3(.05,.055,.055), smoothstep(-.05,.44+s*.6,y));
  c = mix(c, mix(vec3(.86,.87,.85),vec3(.26,.275,.27),smoothstep(-.10,-.9,y)), smoothstep(.02+s*.5,-.12-s*.5,y));
  c *= 1.+.35*d.x*uL.x+.25*d.z;
  vec3 L = uL;
  float ky = boite(d, L, vec2(.50,.36), .035+s, .15);
  c = mix(c, vec3(6.2,6.0,5.7), ky);
  // réglettes latérales, elles suivent un peu la lampe
  vec3 g = normalize(vec3(-1.+L.x*.35,.42,.42)), e = normalize(vec3(1.+L.x*.35,.30,-.10)), a = normalize(vec3(L.x*-.5,.55,-1.));
  c = mix(c, vec3(2.3,2.45,2.5), boite(d,g,vec2(.13,.75),.03+s,.12));
  c = mix(c, vec3(2.9,2.85,2.75), boite(d,e,vec2(.10,.62),.03+s,-.18));
  c = mix(c, vec3(2.0,2.05,2.05), boite(d,a,vec2(.95,.13),.03+s,0.));
  // drapeau noir : le contraste qui fait lire le métal poli
  c *= 1.-.93*boite(d, normalize(vec3(L.x*.4+.42,.34,.85)), vec2(.16,.50), .05+s, .1);
  return c;
}
vec3 ton(vec3 c){ // courbe neutre (Khronos PBR Neutral) : garde la couleur du métal
  c *= uExpo;
  float x=min(c.r,min(c.g,c.b)), o = x<.08 ? x-6.25*x*x : .04; c-=o;
  float p=max(c.r,max(c.g,c.b)); const float S=.72;
  if(p>S){ float d=1.-S, n=1.-d*d/(p+d-S); c*=n/p; float g=1.-1./(.15*(p-n)+1.); c=mix(c,vec3(n),g); }
  return pow(clamp(c,0.,1.),vec3(1./2.2));
}`;

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
uniform mat4 uPV, uM; uniform vec3 uDec; out vec3 vP, vN;
void main(){ vP=p+uDec; vN=n; gl_Position=uPV*uM*vec4(vP,1.); }`;

const FS_METAL = `#version 300 es
precision highp float; in vec3 vP, vN; out vec4 o;
uniform mat4 uM; uniform vec3 uF, uOeilL, uPierreC; uniform float uRi, uRo, uW, uRug, uPierreR, uEtoile, uTete;
uniform vec3 uPierreCol; uniform vec4 uGrav; // centre, longueur, hauteur, face (0 rien, 1 dedans, -1 dehors)
uniform sampler2D uTexte, uOmbre, uDome; uniform vec3 uSol; // cx, cz, demi-taille
${STUDIO}
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float texte(vec2 uv){ return (uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?0.:texture(uTexte,uv).r; }
vec3 monde(vec3 d){ return mat3(uM)*d; }
vec3 sortie(vec3 p, vec3 d, float s){
  vec3 w = monde(d), c = studio(w,s);
  if(w.y<-.03){ // le rayon touche le granit : il voit l'ombre de la bague
    vec3 q=(uM*vec4(p,1.)).xyz; q += w*(max(q.y,0.)/-w.y);
    vec2 uv=(q.xz-uSol.xy)/uSol.z*.5+.5;
    float om = (uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)?textureLod(uOmbre,uv,2.+s*6.).a+texture(uDome,uv).a:0.;
    c *= mix(1., 1.-.92*om, smoothstep(-.03,-.2,w.y));
  }
  return c;
}
vec3 suivre(vec3 p, vec3 d, float s){
  vec3 t=vec3(1.);
  for(int i=0;i<3;i++){
    float a=dot(d.xy,d.xy), b=dot(p.xy,d.xy), best=1e5; vec3 N=vec3(0.);
    // paroi intérieure, vue de l'intérieur
    float c=dot(p.xy,p.xy)-uRi*uRi, D=b*b-a*c;
    if(a>1e-5&&D>0.&&c<.25*uRi){ float k=(-b+sqrt(D))/a; float z=p.z+d.z*k; if(k>.35&&abs(z)<uW*.46){best=k;N=vec3(-(p.xy+d.xy*k)/uRi,0.);} }
    // dos de l'anneau, vu du dehors
    c=dot(p.xy,p.xy)-uRo*uRo; D=b*b-a*c;
    if(a>1e-5&&D>0.&&c>.02*uRo){ float k=(-b-sqrt(D))/a; float z=p.z+d.z*k; if(k>.02&&k<best&&abs(z)<uW*.42){best=k;vec2 q=(p.xy+d.xy*k)/uRo;N=normalize(vec3(q,z/uW*1.4));} }
    // pierre
    if(uPierreR>0.){ vec3 q=p-uPierreC; float B=dot(q,d), C2=dot(q,q)-uPierreR*uPierreR, E=B*B-C2; if(E>0.&&C2>0.){ float k=-B-sqrt(E); if(k>.02&&k<best) return t*(uPierreCol*(.10+.34*studio(monde(reflect(d,normalize(q+d*k))),.2))); } }
    if(best>1e4) break;
    p+=d*best; d=reflect(d,N); t*=uF*.96; s+=.05;
  }
  return t*sortie(p,d,s);
}
void main(){
  vec3 N=normalize(vN), Vv=normalize(uOeilL-vP); float creux=0.;
  float r=length(vP.xy), rug=uRug;
  if(uTete<.5){
    vec3 er=vec3(vP.xy/r,0.), et=vec3(vP.y,-vP.x,0.)/r; // et : sens des angles croissants
    float nr=dot(N,er), th=atan(vP.x,vP.y);
    if(uGrav.w!=0. && nr*uGrav.w<-.25){
      float dt=th-uGrav.x; dt-=6.2831853*floor(dt/6.2831853+.5);
      float R=uGrav.w>0.?uRi:uRo; vec2 uv=vec2(dt*R*uGrav.w/uGrav.y+.5, vP.z/uGrav.z+.5);
      vec2 e=vec2(.05/uGrav.y,.05/uGrav.z);
      creux=texte(uv);
      float gx=texte(uv+vec2(e.x,0.))-texte(uv-vec2(e.x,0.)), gz=texte(uv+vec2(0.,e.y))-texte(uv-vec2(0.,e.y));
      N=normalize(N+(et*gx*uGrav.w+vec3(0.,0.,gz))*.85);
    }
    if(uEtoile>0. && vP.y>0. && nr>.3){ // sillons au burin autour de la pierre
      vec2 q=vP.xz; float l=length(q); if(l<uEtoile*.985) discard;
      for(int i=0;i<6;i++){ float a=float(i)*1.0471976+.5235988; vec2 u=vec2(cos(a),sin(a)), v=vec2(-u.y,u.x);
        float x=dot(q,u), y=dot(q,v), L=min(uEtoile*2.05,(uW*.45)/max(abs(u.y),.25)), w=.23*uEtoile*(1.-smoothstep(uEtoile*.8,L,x));
        if(x>0.&&x<L&&abs(y)<w){ float k=1.-abs(y)/w; vec2 g=v*sign(y)*.95; N=normalize(N-vec3(g.x,0.,g.y)*smoothstep(0.,.25,k)*smoothstep(0.,.12,abs(y)/w+.06)); creux=max(creux,.35*k); } }
    }
  }
  float fv=dot(N,Vv); if(fv<-.2) N=-N; else if(fv<0.) N=normalize(N-Vv*fv*1.02);
  // très léger grain de polissage, sinon le métal a l'air d'un miroir de synthèse
  float g=(h(floor(vP.xz*38.)+floor(vP.y*38.))-.5); N=normalize(N+vec3(g,-g,g*.6)*.003);
  vec3 R=reflect(-Vv,N); float nv=max(dot(N,Vv),0.);
  vec3 F=uF+(1.-uF)*pow(1.-nv,5.)*.85;
  vec3 c=suivre(vP+N*.01,R,rug);
  if(uTete>.5){ // près de l'embase, le métal se voit lui-même
    float k=smoothstep(uRo+1.6,uRo-.1,vP.y); c=mix(c,c*uF*.55,k*.7);
  }
  c*=F; c=mix(c, uF*(.05+.22*c), creux*.88);
  o=vec4(ton(c),1.);
}`;

const fsPierre = (N, B) => `#version 300 es
precision highp float; in vec3 vP, vN; out vec4 o;
uniform mat4 uM; uniform vec3 uOeilL, uF, uAbs; uniform vec4 uPl[${N}]; uniform float uSerti2, uIor, uDisp, uSerti, uEch, uFluo;
${STUDIO}
vec3 monde(vec3 d){ return mat3(uM)*d; }
vec3 lampes(vec3 w){ // petites sources vives, elles font les éclats
  float s=0.; vec3 L=uL;
  s+=smoothstep(.985,.996,dot(w,normalize(L+vec3(.75,.1,-.5))));
  s+=smoothstep(.985,.996,dot(w,normalize(L+vec3(-.95,.25,.35))));
  s+=smoothstep(.99,.998,dot(w,normalize(vec3(L.x-.2,.9,-L.z*.7))));
  s+=smoothstep(.99,.998,dot(w,normalize(vec3(-L.x,.75,.6))));
  s+=smoothstep(.99,.998,dot(w,normalize(vec3(.8,.55,.7+L.x*.4))));
  return vec3(13.,12.6,12.)*s;
}
vec3 voir(vec3 d){
  vec3 w=monde(d), c=studio(w,.02)+lampes(w);
  // la tête de celui qui regarde fait de l'ombre : c'est elle qui dessine les facettes sombres
  c*=1.-.88*smoothstep(.90,.985,dot(w,uOeil));
  // vers le bas, la monture
  float b=smoothstep(-.12,-.42,d.y); c=mix(c,uF*(.20+.55*studio(monde(vec3(d.x,-d.y,d.z)),.3)),b*uSerti);
  return c;
}
float fresnel(float ci,float n){ // du dehors vers le dedans, n>1
  float s=1.-ci*ci, ct=sqrt(max(1.-s/(n*n),0.)); float a=(ci-n*ct)/(ci+n*ct), b=(ct-n*ci)/(ct+n*ci); return .5*(a*a+b*b);
}
void main(){
  vec3 N=normalize(vN), D=normalize(vP-uOeilL); float ci=max(-dot(D,N),.0), F=fresnel(ci,uIor);
  vec3 c=F*(studio(monde(reflect(D,N)),.01))*(uSerti2>0.?.38:1.);
  vec3 p=vP, d=refract(D,N,1./uIor), T=(1.-F)*exp(-uAbs*uSerti2), acc=vec3(0.); vec3 ior=vec3(uIor-uDisp,uIor,uIor+uDisp);
  if(dot(d,d)<.5) d=-N;
  for(int i=0;i<${B};i++){
    float t=1e5; vec3 n=vec3(0.,1.,0.);
    for(int k=0;k<${N};k++){ float dn=dot(d,uPl[k].xyz); if(dn>1e-4){ float q=(uPl[k].w-dot(p,uPl[k].xyz))/dn; if(q<t&&q>-.05){t=q;n=uPl[k].xyz;} } }
    t=max(t,0.); p+=d*t; T*=exp(-uAbs*t*uEch);
    float co=dot(d,n), s2=1.-co*co, Fi=1.;
    vec3 k3=1.-ior*ior*s2;
    if(k3.g>0.){ float ct=sqrt(k3.g), a=(uIor*co-ct)/(uIor*co+ct), b=(uIor*ct-co)/(uIor*ct+co); Fi=.5*(a*a+b*b); }
    if(k3.r>0.) acc.r+=T.r*(1.-Fi)*voir(ior.r*d+(sqrt(k3.r)-ior.r*co)*n).r;
    if(k3.g>0.) acc.g+=T.g*(1.-Fi)*voir(ior.g*d+(sqrt(k3.g)-ior.g*co)*n).g;
    if(k3.b>0.) acc.b+=T.b*(1.-Fi)*voir(ior.b*d+(sqrt(k3.b)-ior.b*co)*n).b;
    T*=Fi; d=reflect(d,-n);
  }
  acc+=T*.30;
  c+=acc;
  o=vec4(ton(c*uFluo),1.);
}`;

const FS_PLAT = `#version 300 es
precision mediump float; out vec4 o; uniform vec4 uC; void main(){ o=uC; }`;
const VS_OMBRE = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 uM; uniform vec3 uDec, uSol, uDir;
void main(){ vec3 w=(uM*vec4(p+uDec,1.)).xyz; vec2 q=w.xz-uDir.xz/uDir.y*max(w.y,0.); gl_Position=vec4((q-uSol.xy)/uSol.z,0.,1.); }`;
const VS_CAUS = `#version 300 es
layout(location=0) in vec2 p; layout(location=1) in vec4 c; uniform vec3 uSol; uniform float uPt; out vec3 vC;
void main(){ vC=c.rgb; gl_Position=vec4((p-uSol.xy)/uSol.z,0.,1.); gl_PointSize=c.a*uPt; }`;
const FS_CAUS = `#version 300 es
precision mediump float; in vec3 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; o=vec4(vC*(1.-r)*(1.-r),0.); }`;
const VS_SOL = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 uPV; uniform vec3 uSol; out vec2 vU; void main(){ vU=p.xz*.5+.5; gl_Position=uPV*vec4(uSol.x+p.x*uSol.z,0.,uSol.y+p.z*uSol.z,1.); }`;
const FS_SOL = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uT, uD; uniform float uForce;
void main(){ vec4 t=vec4(0.); float px=1./512.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) t+=(textureLod(uT,vU+vec2(i,j)*px*2.6,1.2)+texture(uD,vU+vec2(i,j)*px*6.))*(i==0&&j==0?.25:(i==0||j==0?.125:.0625));
  vec2 e=abs(vU*2.-1.); float b=smoothstep(1.,.72,length(vU*2.-1.));
  float a=clamp(t.a,0.,1.); a=a*a*.35+a*.65; a*=uForce*b;
  vec3 k=1.-exp(-t.rgb*b*.9);
  o=vec4(vec3(.055,.085,.07)*a + k*(.30+a*.9), min(1.,a*(1.-.55*max(k.r,max(k.g,k.b)))+.30*max(k.r,max(k.g,k.b)))); }`;

/* ---------- moteur ---------- */
export class Bague {
  constructor(canvas, opts = {}) {
    this.c = canvas; this.o = Object.assign({ mobile: false, dpr: 2, garder: false }, opts);
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: this.o.garder, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2 absent');
    this.demi = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    this.progs = {}; this.metal = this.prog(VS, FS_METAL); this.ombre = this.prog(VS_OMBRE, FS_PLAT); this.caus = this.prog(VS_CAUS, FS_CAUS); this.solp = this.prog(VS, FS_PLAT) && this.prog(VS_SOL, FS_SOL);
    this.quad = this.tampon({ p: new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), n: new Float32Array(12).fill(1), i: new Uint32Array([0, 1, 2, 0, 2, 3]) });
    this.cibles(); this.toile = document.createElement('canvas'); this.texT = gl.createTexture(); this.graver('');
    this.lum = { x: -.35, y: .55 }; this.lumV = { x: -.35, y: .55 };
    this.pose = { lac: -.42, couche: 0, tangage: .0, ele: .20, zoom: 1, ox: 0, oy: 0 }; this.poseV = { ...this.pose };
    this.sale = true; this.lent = 0; this.cVao = gl.createVertexArray(); this.cBuf = gl.createBuffer(); this.cIdx = 0;
    gl.bindVertexArray(this.cVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.cBuf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8); gl.bindVertexArray(null);
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p['s' + t] = h; }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) || '') + (gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER]) || '') + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  tampon(m) {
    const gl = this.gl, vao = gl.createVertexArray(), b = []; gl.bindVertexArray(vao);
    [m.p, m.n].forEach((d, k) => { const x = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, x); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0); b.push(x); });
    const x = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); b.push(x); gl.bindVertexArray(null);
    return { vao, b, n: m.i.length };
  }
  liberer(t) { if (t) { t.b.forEach(b => this.gl.deleteBuffer(b)); this.gl.deleteVertexArray(t.vao); } }
  cibles() { this.cO = this.cible(512); this.cD = this.cible(128); this.texO = this.cO.tex; }
  cible(T) {
    const gl = this.gl, tex = gl.createTexture(), nv = Math.log2(T) + 1; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, nv, this.demi ? gl.RGBA16F : gl.RGBA8, T, T);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, T, T); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { tex, fbo, T };
  }

  /* etat : { anneau, metal, pierre, forme, mm, serti, taille, gravure, cote, ecriture } */
  definir(e) {
    this.e = e; const A = ANNEAUX[e.anneau], ri = e.taille / (2 * Math.PI), ro = ri + A.e, avec = e.pierre !== 'aucune';
    const cle = [e.anneau, e.taille, avec && e.serti !== 'etoile'].join();
    this.ri = ri; this.ro = ro; this.larg = A.l;
    const affine = !avec || e.serti === 'etoile' ? 0 : e.anneau === 'ruban' ? .30 : e.anneau === 'fil' ? 0 : .22;
    if (cle !== this.cleA) { this.liberer(this.mA); this.mA = this.tampon(maillageAnneau(e.anneau, ri, affine, this.o.mobile ? 200 : 288)); this.cleA = cle; }
    const cleT = [cle, avec, e.pierre, e.forme, e.mm, e.serti].join();
    if (cleT !== this.cleT) {
      this.cleT = cleT; this.liberer(this.mT); this.liberer(this.mP); this.mT = this.mP = null;
      if (avec) {
        const forme = e.serti === 'etoile' ? 'rond' : e.forme, R = (e.serti === 'etoile' ? 2.6 : e.mm) / 2, G = facettes(forme, R, PIERRES[e.pierre].culasse), dessus = ro - (affine ? A.e * .65 * affine : 0);
        const M = monture({ serti: e.serti, forme, R, gem: G, dessus, larg: A.l });
        this.mT = this.tampon(M); this.mP = this.tampon(maillagePierre(G)); this.G = G; this.yG = M.y; this.R = R; this.K = FORMES[forme].k; this.formeR = forme;
        const n = G.plans.length, b = this.o.mobile ? 5 : 7, k = n + '_' + b; this.pp = this.progs[k] = this.progs[k] || this.prog(VS, fsPierre(n, b));
        this.plats = new Float32Array(G.plans.flat());
      }
    }
    if (this.seule) this.yG = this.G.culasse - ro - .02;
    this.graver(e.gravure || '', e.ecriture); this.sale = true;
  }
  graver(txt, ecr) {
    if (this.txt === txt + ecr) return; this.txt = txt + ecr; const gl = this.gl, c = this.toile, H = 160, x = c.getContext('2d', { willReadFrequently: true });
    const F = ecr === 'plume' ? `italic 400 98px Federo` : ecr === 'baton' ? `500 90px Commissioner` : `400 102px Federo`; x.font = F;
    if ('letterSpacing' in x) x.letterSpacing = '5px';
    const w = Math.min(2048, Math.ceil(x.measureText(txt || ' ').width) + 60); c.width = w; c.height = H; x.font = F; if ('letterSpacing' in x) x.letterSpacing = '5px';
    x.fillStyle = '#000'; x.fillRect(0, 0, w, H); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.filter = 'blur(.8px)'; x.fillText(txt, 30, H * .53);
    gl.bindTexture(gl.TEXTURE_2D, this.texT); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.ratio = txt ? w / H : 0; this.sale = true;
  }

  matrices(asp) {
    const p = this.pose, tete = this.mT ? this.yG + (this.e.serti === 'etoile' ? 0 : this.G.couronne) : this.ro, k = p.couche;
    // debout : l'anneau repose sur sa tranche ; couché : sur le flanc, un peu relevé par la pierre
    const Rp = this.mT && this.e.serti !== 'etoile' ? Math.max(this.R * this.K, this.larg / 2) : this.larg / 2;
    const incl = Math.asin(Math.min(.6, (Rp - this.larg / 2) / (this.yG + this.ro || 1))) * k;
    let M = mul(rotY(p.lac), mul(rotX(-Math.PI / 2 * k + incl * 1 + p.tangage * (1 - k)), rotZ(p.roulis || 0)));
    const y = (1 - k) * this.ro + k * (this.larg / 2 * Math.cos(incl) + Math.sin(incl) * this.ro) + .02; M[13] = y;
    // caméra : longue focale, comme en photo de produit
    const ht = this.ro + tete, f = 1 / Math.tan(.165), cy = (1 - k) * ht * .5 + k * 2.2, larg = k > .5 ? this.ro * 2.5 : Math.max(this.ro * 2.3, 0);
    let dist = Math.max(ht * .5 * f * 1.24 * (1 - k * .15), larg * .5 * f / asp * 1.12) / p.zoom;
    const ce = Math.cos(p.ele), se = Math.sin(p.ele), cib = [p.ox, cy + p.oy, 0], eye = [p.ox, cib[1] + se * dist, ce * dist], z = [0, se, ce], x = [1, 0, 0], u = V.cross(z, x);
    const view = new Float32Array([x[0], u[0], z[0], 0, x[1], u[1], z[1], 0, x[2], u[2], z[2], 0, -V.dot(x, eye), -V.dot(u, eye), -V.dot(z, eye), 1]);
    const n = dist * .3, F = dist * 2.4, P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, this.decX || 0, this.decY || 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]);
    this.M = M; this.PV = mul(P, view); this.eye = eye;
    const w = [eye[0], eye[1] - y, eye[2]]; this.eyeL = dirMt(M, w); this.eyeN = V.norm([eye[0], eye[1] - y, eye[2]]);
    const l = this.lum; this.L = V.norm([l.x * 1.25, .62 + l.y * .75, .62 - l.y * .35]);
    this.sol = [-this.L.x || 0, 0, 24]; this.sol = [-this.L[0] * 5, -this.L[2] * 6 - (1 - k) * 1, 25];
  }

  passeOmbre() {
    const gl = this.gl, { p, u } = this.ombre, T = this.cO.T, L = this.L, m = this.o.mobile;
    gl.clearColor(0, 0, 0, 0); gl.clearStencil(255); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.STENCIL_TEST); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    gl.useProgram(p); gl.uniformMatrix4fv(u.uM, false, this.M); gl.uniform3fv(u.uSol, this.sol);
    const t = V.norm(V.cross([0, 1, 0], L)), b = V.cross(L, t);
    // d'abord la voûte (ombre de contact, floue), puis la lampe (ombre portée, plus nette loin du bord)
    for (const [C, N, dir, tot] of [[this.cD, m ? 18 : 30, 0, .46], [this.cO, m ? 16 : 28, 1, .62]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, C.fbo); gl.viewport(0, 0, C.T, C.T); gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      for (let i = 0; i < N; i++) {
        const a = i * 2.399963, h = (i + .5) / N, r = Math.sqrt(h) * (dir ? .13 : .93), w = tot / N;
        const d = dir ? V.norm([0, 1, 2].map(k => L[k] + t[k] * Math.cos(a) * r + b[k] * Math.sin(a) * r)) : [Math.cos(a) * r, Math.sqrt(1 - r * r), Math.sin(a) * r];
        gl.stencilFunc(gl.NOTEQUAL, i, 255); gl.uniform3fv(u.uDir, d); gl.uniform4f(u.uC, 0, 0, 0, w);
        gl.uniform3f(u.uDec, 0, 0, 0); if (!this.seule) this.trace(this.mA); if (this.mT) { if (!this.seule) this.trace(this.mT); if (this.vide) continue; gl.uniform4f(u.uC, 0, 0, 0, w * .8); gl.uniform3f(u.uDec, 0, this.yG, 0); this.trace(this.mP); }
      }
    }
    gl.disable(gl.STENCIL_TEST);
    // lumière renvoyée au sol
    const D = this.caustiques(); if (D.length) {
      gl.useProgram(this.caus.p); gl.uniform3fv(this.caus.u.uSol, this.sol); gl.uniform1f(this.caus.u.uPt, T / (2 * this.sol[2]));
      gl.bindVertexArray(this.cVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.cBuf); gl.bufferData(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, D.length / 6);
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, this.texO); gl.generateMipmap(gl.TEXTURE_2D);
  }

  /* quelques centaines de rayons suivis ici, en JavaScript : l'or et la pierre renvoient la lampe sur le granit */
  caustiques() {
    const out = [], M = this.M, y0 = M[13], Ll = dirMt(M, this.L), inc = Ll.map(x => -x), poser = (p, d, col, s, gain) => {
      const w = dirM(M, d); if (w[1] > -.12) return; const q = dirM(M, p), h = q[1] + y0; if (h < 0) return; const t = h / -w[1]; if (t > 34) return;
      const g = gain / (1 + t * .05); out.push(q[0] + w[0] * t, q[2] + w[2] * t, col[0] * g, col[1] * g, col[2] * g, s + t * .055);
    };
    // or : la paroi intérieure de l'anneau
    const f = METAUX[this.e.metal].f, ri = this.ri, W = this.larg * .36, NA = this.o.mobile ? 220 : 420;
    if (!this.seule) for (let i = 0; i < NA; i++) for (let j = -2; j <= 2; j++) {
      const a = i / NA * 6.28318, s = Math.sin(a), c = Math.cos(a), n = [-s, -c, 0], z = j / 2 * W, ci = V.dot(n, Ll); if (ci < .05) continue;
      const p = [s * ri, c * ri, z], t = 2 * ci * ri / (Ll[0] * Ll[0] + Ll[1] * Ll[1] || 1e-6), zz = z + Ll[2] * t; if (Math.abs(zz) < this.larg / 2) continue; // l'autre paroi fait écran
      poser(p, [inc[0] + 2 * ci * n[0], inc[1] + 2 * ci * n[1], inc[2]], f, .34, .115 * ci * (420 / NA));
    }
    if (this.mP && !this.vide) {
      const P = this.G.plans, R = this.R, K = this.K, st = PIERRES[this.e.pierre], N = this.o.mobile ? 260 : 620, ab = st.a, C = this.e.serti === 'etoile' ? 0 : 1;
      const iors = [st.n - st.d * .3, st.n, st.n + st.d * .3];
      for (let i = 0; i < N * C; i++) {
        const r = Math.sqrt((i + .5) / N) * .97, a = i * 2.399963, x = Math.cos(a) * r * R, z = Math.sin(a) * r * R * (this.formeR === 'poire' ? 1 : K);
        // point d'entrée sur la couronne
        let y = 1e9, n = null; for (const q of P) if (q[1] > .05) { const h = (q[3] - q[0] * x - q[2] * z) / q[1]; if (h < y) { y = h; n = q; } }
        let ci = V.dot(n, Ll); if (ci <= .02 || y < 0) continue; const e = 1 / st.n, k = 1 - e * e * (1 - ci * ci), g = e * ci - Math.sqrt(k);
        let d = [e * inc[0] + g * n[0], e * inc[1] + g * n[1], e * inc[2] + g * n[2]], p = [x, y, z], T = 1, L = 0;
        for (let b = 0; b < 5 && T > .05; b++) {
          let t = 1e9, m = null; for (const q of P) { const dn = V.dot(d, q); if (dn > 1e-4) { const h = (q[3] - V.dot(p, q)) / dn; if (h < t && h > -.05) { t = h; m = q; } } } if (!m) break;
          t = Math.max(t, 0); L += t; p = [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]; const co = V.dot(d, m), s2 = 1 - co * co; let Fi = 1;
          const kg = 1 - iors[1] * iors[1] * s2; if (kg > 0) { const ct = Math.sqrt(kg), A = (iors[1] * co - ct) / (iors[1] * co + ct); Fi = Math.min(1, A * A * 1.05); }
          for (let c = 0; c < 3; c++) { const q = 1 - iors[c] * iors[c] * s2; if (q <= 0 || Fi > .97) continue; const h = Math.sqrt(q) - iors[c] * co, col = [0, 0, 0]; col[c] = Math.exp(-ab[c] * L * .8);
            poser([p[0], p[1] + this.yG, p[2]], [iors[c] * d[0] + h * m[0], iors[c] * d[1] + h * m[1], iors[c] * d[2] + h * m[2]], col, .30, 330 / N * T * (1 - Fi) * .85 * (R / 2.5)); }
          T *= Fi; d = [d[0] - 2 * co * m[0], d[1] - 2 * co * m[1], d[2] - 2 * co * m[2]];
        }
      }
    }
    return new Float32Array(out);
  }
  trace(m) { const gl = this.gl; gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }

  dimension() {
    const c = this.c, d = Math.min(window.devicePixelRatio || 1, this.o.dpr), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d);
    if (w && h && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; this.sale = true; }
  }
  rendre() {
    if (!this.e || !this.c.width) return; const gl = this.gl, e = this.e; this.matrices(this.c.width / this.c.height); this.passeOmbre();
    gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const pi = PIERRES[e.pierre], F = METAUX[e.metal].f, commun = u => { gl.uniformMatrix4fv(u.uPV, false, this.PV); gl.uniformMatrix4fv(u.uM, false, this.M); gl.uniform3fv(u.uL, this.L); gl.uniform3fv(u.uOeil, this.eyeN); gl.uniform1f(u.uExpo, this.expo || .92); };
    // sol
    gl.useProgram(this.solp.p); gl.uniformMatrix4fv(this.solp.u.uPV, false, this.PV); gl.uniform3fv(this.solp.u.uSol, this.sol); gl.uniform1f(this.solp.u.uForce, this.force ?? .82); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.texO); gl.uniform1i(this.solp.u.uT, 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.cD.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.uniform1i(this.solp.u.uD, 2); this.trace(this.quad);
    gl.enable(gl.DEPTH_TEST);
    // métal
    let { p, u } = this.metal; gl.useProgram(p); commun(u); gl.uniform3fv(u.uF, F); gl.uniform3fv(u.uOeilL, this.eyeL); gl.uniform1f(u.uRi, this.ri); gl.uniform1f(u.uRo, this.ro); gl.uniform1f(u.uW, this.larg); gl.uniform1f(u.uRug, .03);
    gl.uniform3fv(u.uSol, this.sol); gl.uniform1i(u.uOmbre, 0); gl.uniform1i(u.uDome, 2); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.texT); gl.uniform1i(u.uTexte, 1);
    const etoile = this.mP && e.serti === 'etoile'; gl.uniform1f(u.uEtoile, etoile ? this.R : 0); gl.uniform1f(u.uPierreR, this.mP && !etoile && !this.vide ? this.R * .86 : 0); gl.uniform3f(u.uPierreC, 0, this.yG || 0, 0);
    if (pi) gl.uniform3fv(u.uPierreCol, e.serti === 'clos' ? F.map(x => x * 1.6) : pi.a.map(a => Math.exp(-a * 2.6)));
    const h = Math.min(this.larg * .86, e.anneau === 'fil' ? 1.25 : 2.35), g = this.ratio ? (e.cote === 'dehors' ? -1 : 1) : 0, max = (e.cote === 'dehors' ? this.ro : this.ri) * 2.5; let lg = h * this.ratio, hg = h; if (lg > max) { hg *= max / lg; lg = max; }
    gl.uniform4f(u.uGrav, e.cote === 'dehors' ? Math.PI : 1.75, lg || 1, hg || 1, g);
    gl.uniform3f(u.uDec, 0, 0, 0); gl.uniform1f(u.uTete, 0); if (!this.seule) { this.trace(this.mA); if (this.mT) { gl.uniform1f(u.uTete, 1); this.trace(this.mT); } }
    if (this.mP && !this.vide) {
      ({ p, u } = this.pp); gl.useProgram(p); commun(u);
      // la pierre est calculée dans son propre repère
      gl.uniform3f(u.uDec, 0, 0, 0); const M = mul(this.M, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, this.yG, 0, 1])); gl.uniformMatrix4fv(u.uM, false, M);
      gl.uniform3f(u.uOeilL, this.eyeL[0], this.eyeL[1] - this.yG, this.eyeL[2]); gl.uniform3fv(u.uF, F); gl.uniform3fv(u.uAbs, pi.a); gl.uniform4fv(u.uPl, this.plats); gl.uniform1f(u.uIor, pi.n); gl.uniform1f(u.uDisp, pi.d);
      gl.uniform1f(u.uSerti2, e.pierre === 'diamant' ? 0 : 1.1); gl.uniform1f(u.uSerti, this.seule ? 0 : e.serti === 'griffes' ? .5 : 1); gl.uniform1f(u.uEch, Math.min(1.4, 2.6 / this.R)); gl.uniform1f(u.uFluo, e.pierre === 'diamant' ? 1.05 : 1.2); this.trace(this.mP);
    }
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
  }

  /* ---------- boucle : ne dessine que si quelque chose bouge ---------- */
  viser(p) { Object.assign(this.poseV, p); this.reveil(); }
  eclairer(x, y) { this.lumV.x = Math.max(-1, Math.min(1, x)); this.lumV.y = Math.max(0, Math.min(1, y)); this.reveil(); }
  fixer() { Object.assign(this.pose, this.poseV); Object.assign(this.lum, this.lumV); this.sale = true; }
  reveil() { if (!this.raf && this.actif) { this.t0 = performance.now(); this.raf = requestAnimationFrame(t => this.pas(t)); } }
  demarrer() { this.actif = true; this.sale = true; this.reveil(); }
  arreter() { this.actif = false; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; }
  pas(t) {
    const dt = Math.min(.05, Math.max(.001, (t - this.t0) / 1000)); this.t0 = t; this.raf = 0; let bouge = this.sale; this.sale = false;
    if (this.avant) this.avant(dt, t);
    const va = (o, c, v) => { for (const k in c) { const d = c[k] - (o[k] ?? 0); if (Math.abs(d) > 4e-4) { o[k] = (o[k] ?? 0) + d * (1 - Math.exp(-dt * v)); bouge = true; } else o[k] = c[k]; } };
    va(this.lum, this.lumV, 5.5); va(this.pose, this.poseV, 4.2); this.dimension(); if (this.sale) { bouge = true; this.sale = false; }
    if (bouge) this.rendre();
    // appareil lent : on baisse la définition plutôt que la fluidité
    if (bouge && dt >= .045 && this.o.dpr > 1 && !this.o.garder) { if (++this.lent > 10) { this.o.dpr = Math.max(1, this.o.dpr * .75); this.lent = 0; this.sale = true; } } else if (dt < .03) this.lent = 0;
    if (!this.raf && this.actif && (bouge || this.vivant)) this.raf = requestAnimationFrame(x => this.pas(x));
  }
}
