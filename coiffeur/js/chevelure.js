/* Chevelure de Mèche Courte : WebGL2 sans bibliothèque.
   Quelques dizaines de guides sont simulés ici ; des milliers de brins les suivent dans le vertex shader.
   Unité du monde : le rayon de la tête. Origine : le centre de la tête, y vers le bas. */

export const TEINTES = {
  henne:   { nom: 'Henné cuivré',   r: '#4a1608', m: '#a83e14', p: '#d9733a', l: '#ffd2a0' },
  acajou:  { nom: 'Acajou',         r: '#2a0a10', m: '#6e1c22', p: '#9c3a34', l: '#ffb9a4' },
  aubergine: { nom: 'Aubergine',    r: '#1d0718', m: '#4b1540', p: '#7a2c66', l: '#f3b0dc' },
  noir:    { nom: 'Noir doux',      r: '#0f0b10', m: '#241b22', p: '#3b2d34', l: '#d6c3cf' },
  chatain: { nom: 'Châtain',        r: '#26130b', m: '#56301c', p: '#875634', l: '#f2cf9f' },
  noisette: { nom: 'Noisette',      r: '#3a2011', m: '#855330', p: '#b9824f', l: '#ffe3b4' },
  miel:    { nom: 'Blond miel',     r: '#6b431a', m: '#c08a3e', p: '#e6bd72', l: '#fff3cf' },
  sable:   { nom: 'Blond sable',    r: '#8a6c47', m: '#cfae7f', p: '#ecd6ae', l: '#fffaea' },
  gris:    { nom: 'Gris perle',     r: '#57525a', m: '#9a949c', p: '#cfcacf', l: '#ffffff' },
  rose:    { nom: 'Rose peignoir',  r: '#8d2b4b', m: '#df6b8a', p: '#f7a8b8', l: '#fff0f2' }
};

const rgb = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v; });
const NP = 22, SEG = 26, POW = 1.45; /* points resserres pres du crane */

/* petit générateur fixe : la même chevelure à chaque visite */
function alea(n) { let a = n | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const doux = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

const VS = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec4 a; // f, epaisseur, racine, longueur
layout(location=1) in vec4 b; // largeur, ton, phase, graine
layout(location=2) in vec4 c; // decalage, onde, genre, meche
uniform sampler2D G; uniform vec4 V; /* ox, oy, echelle, dpr */ uniform vec2 R; uniform int M; uniform float L, FR, VOL, SOL, PE; uniform vec2 OMB;
out vec3 vT; out vec4 vC; out vec3 vP; out float vS;
const float NP=${NP}.; const int SEG=${SEG};
vec4 lit(int i,int g){return texelFetch(G,ivec2(clamp(i,0,${NP - 1}),g),0);}
void courbe(float s,int g,out vec4 p,out vec3 d){
  s=max(s,.0004); float x=pow(s,${(1/POW).toFixed(5)})*(NP-1.); int i=int(min(floor(x),NP-2.)); float t=x-float(i);
  vec4 p0=lit(i-1,g),p1=lit(i,g),p2=lit(i+1,g),p3=lit(i+2,g);
  vec4 k1=.5*(p2-p0),k3=2.*p0-5.*p1+4.*p2-p3,k4=3.*(p1-p2)+p3-p0;
  p=p1+t*(k1+.5*t*(k3+t*k4)); d=(k1+t*(k3+1.5*t*k4)).xyz*(NP-1.)*${(1/POW).toFixed(5)}*pow(s,${(1/POW-1).toFixed(5)});
}
float h(float n){return fract(sin(n*91.345)*47453.21);}
void main(){
  int k=gl_VertexID>>1; float cote=float(gl_VertexID&1)*2.-1.; float t=float(k)/float(SEG);
  int gA=int(floor(a.x)), gB=gA+1; float fr=a.x-float(gA); int gN=fr<.5?gA:gB;
  vec4 mA=texelFetch(G,ivec2(${NP},gA),0), mB=texelFetch(G,ivec2(${NP},gB),0), mN=fr<.5?mA:mB;
  vec4 fN=texelFetch(G,ivec2(${NP + 1},gN),0);
  float fin=min(a.w,L), coupe=mix(mA.x,mB.x,fr)+(b.w-.5)*.016+(h(c.w)-.5)*.022;
  bool taille=mN.y>.5; float s0=a.z,s1=fin;
  if(M==1){ if(!taille||coupe>=fin){gl_Position=vec4(2.,2.,2.,1.);return;} s0=max(coupe,s0); }
  else if(taille) s1=min(fin,coupe);
  if(s1<=s0+.002){gl_Position=vec4(2.,2.,2.,1.);return;}
  if(M==1) s1=mix(s1,s0+(s1-s0)*(.28+.3*h(c.w+2.)),fN.w); float s=mix(s0,s1,M==1?t:pow(t,1.3));
  vec4 pA,pB; vec3 dA,dB; courbe(s,gA,pA,dA); courbe(s,gB,pB,dB);
  // les brins se rassemblent en meches vers le bas
  float w=mix(fr,smoothstep(.12,.88,fr),smoothstep(.12,.7,s)*.8);
  vec4 p=mix(pA,pB,w); vec3 d=mix(dA,dB,w);
  float lisse=clamp(p.w,0.,1.);
  vec2 cote2=pB.xy-pA.xy; float ecart=clamp(length(cote2),0.,.09);
  // traces des dents du peigne
  float dent=sin(a.x*6.2832*1.5); p.xy-=cote2*dent*.13*lisse;
  // ondulation propre a chaque meche, et brins un peu fous
  float go=.034*FR*(1.-.85*lisse)*smoothstep(.25,.7,s), gp=s*11.5+a.x*.33+sin(a.x*.7); p.x+=go*sin(gp); d.x+=go*11.5*cos(gp); p.z+=go*cos(gp); d.z-=go*11.5*sin(gp);
  float am=c.y*(1.-.78*lisse)*FR*smoothstep(.1,.55,s), ph=b.z+s*17.;
  p.x+=am*sin(ph); d.x+=am*17.*cos(ph); p.z+=am*.7*cos(ph*.9); d.z-=am*13.*sin(ph*.9);
  float pince=mix(1.,.5,smoothstep(.45,1.,s/max(fin,.01))*(taille?0.:1.));
  p.x+=c.x*pince*(1.+.5*VOL*smoothstep(.15,.5,s));
  // epaisseur de la chevelure
  vec2 axe=vec2(p.x,(p.y+.1)*step(p.y,-.1)); float ep=a.y*smoothstep(a.z,a.z+.2,s)*(1.+VOL*.5);
  p.xy+=normalize(axe+vec2(.0001,0.))*ep*min(1.,length(axe)*1.6); p.z+=ep*.6;
  if(c.z>2.5){ float e=smoothstep(.05,1.,t); p.x+=(b.w-.5)*.42*e*e*(1.-.6*lisse); p.y-=.05*e*b.w; }
  if(M==1){ // meche coupee : elle tourne, s'enroule et tombe
    vec4 q; vec3 z; courbe(mN.x,gN,q,z); float r=fN.z*(.75+.5*h(c.w+3.)), cr=(s-s0)*5.*fN.w*(h(c.w+9.)-.35);
    vec2 v=p.xy-q.xy; float ang=r+cr; mat2 m=mat2(cos(ang),sin(ang),-sin(ang),cos(ang));
    v=m*v; d.xy=m*d.xy; float bas=(h(c.w+5.)*.3)*fN.w; v.y*=mix(1.,.5,fN.w);
    p.xy=q.xy+v+fN.xy+vec2((h(c.w+7.)-.5)*1.5*fN.w,-bas); p.y=min(p.y,SOL-.02-.12*b.w);
  }
  vec3 T=normalize(d+vec3(0.,1e-4,0.));
  float larg=b.x; float bout=(!taille||M==1)?smoothstep(0.,.42,1.-t):1.;
  larg*=mix(.1,1.,bout)*mix(.55,1.,smoothstep(0.,.12,t));
  vec2 dir=normalize(T.xy+vec2(0.,1e-4)); vec2 n=vec2(-dir.y,dir.x);
  float px=max(larg*V.z,1.05*V.w); float fondu=clamp(larg*V.z/(1.05*V.w),.45,1.);
  vec2 ecran=V.xy+(p.xy+OMB)*V.z+n*px*.5*cote;
  gl_Position=vec4(ecran.x/R.x*2.-1.,1.-ecran.y/R.y*2.,0.,1.);
  vT=T; vP=vec3(p.xyz); vS=s; vC=vec4(b.y,a.y,fondu*(c.z>2.5?.55:1.)*PE,cote*(c.z<.5?1.:.35));
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vT; in vec4 vC; in vec3 vP; in float vS; out vec4 o;
uniform vec3 A[4]; uniform vec3 B[4]; uniform float X, BR; uniform int M; uniform vec4 OM; uniform float L;
void main(){
  if(OM.a>0.){o=vec4(OM.rgb*OM.a,OM.a)*vC.z;return;}
  vec3 T=normalize(vT); float g=vC.x; // ton du brin, -1..1
  float front=smoothstep(X*1.5-.42,X*1.5-.06,vS+g*.05); // la couleur descend des racines vers les pointes
  vec3 r=mix(B[0],A[0],front),m=mix(B[1],A[1],front),p=mix(B[2],A[2],front),l=mix(B[3],A[3],front);
  vec3 N=normalize(vec3(vP.x*.95,min(vP.y,.15)*.8,max(vP.z,-.35)+.28));
  vec3 Li=normalize(vec3(-.42,-.62,.66)), H=normalize(Li+vec3(0.,0.,1.));
  float jour=clamp(dot(N,Li)*.62+.42,0.,1.);
  float th=dot(T,H)+g*.075, sh=sqrt(max(0.,1.-th*th));
  float th2=dot(T,H)-.13+g*.12, sh2=sqrt(max(0.,1.-th2*th2));
  float tl=dot(T,Li), dif=sqrt(max(0.,1.-tl*tl));
  float prof=clamp(vC.y/.13,0.,1.); // 0 au fond, 1 en surface
  vec3 col=mix(r,m,smoothstep(.0,.3,vS)*.75+.25); col=mix(col,p,smoothstep(.3,1.05,vS)*.6+g*.24);
  col*=mix(.3,1.,prof*.75+.25)*(.36+.78*jour)*(.6+.5*dif);
  col*=1.+g*.2;
  float face=pow(clamp(dot(N,H),0.,1.),3.);
  col+=l*(pow(sh,70.)*.42+pow(sh2,16.)*.13)*face*BR*mix(.15,1.,prof)*(.55+.45*g+.35);
  col+=p*pow(clamp(dot(N,H),0.,1.),7.)*.17*BR*prof*(1.+g*1.3);
  col*=1.-.24*vC.w*vC.w;
  // ombre de la nuque
  col*=mix(1.,.62,smoothstep(.25,-.5,vP.z));
  o=vec4(col,1.)*vC.z;
}`;

export function possible() {
  try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const e = g.getExtension('WEBGL_lose_context'); e && e.loseContext(); return true; } catch (e) { return false; }
}

export class Chevelure {
  /* o : { canvas, brins, guides, teinte, longueur (0..1), forme, ondes, volume } */
  constructor(o) {
    this.o = Object.assign({ brins: 3600, guides: 84, teinte: 'henne', longueur: 1, ondes: 1, volume: 0, dprMax: 2, graine: 7, bas: 4.35, forme: 'tete', yCoupe: 1.3, ombre: true }, o);
    this.c = this.o.canvas;
    const gl = this.gl = this.c.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: !!this.o.garder });
    if (!gl) throw new Error('webgl2');
    this.G = this.o.guides; this.temps = 0; this.v = { x: 0, y: 0, vx: 0, vy: 0, actif: 0 };
    this.lon = this.lonVise = this.o.longueur; this.ondes = this.ondesVise = this.o.ondes; this.vol = this.volVise = this.o.volume; this.br = this.brVise = 1;
    this.A = this.pal(this.o.teinte); this.B = this.A; this.x = 1; this.teinte = this.o.teinte;
    this.sol = 6; this.w = 2; this.origine = [0, 0, 100];
    this.pose(); this.programme(); this.semer();
    this.c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdu = true; });
    this.c.addEventListener('webglcontextrestored', () => { this.perdu = false; this.programme(); this.semer(); this.reveil(); });
  }
  pal(n) { const t = TEINTES[n]; return new Float32Array([t.r, t.m, t.p, t.l].flatMap(rgb)); }

  /* pose de repos de chaque guide */
  chemin(g, carre) {
    const pts = [], f = g / (this.G - 1) * 2 - 1;
    if (this.o.forme === 'meche') {
      const L = this.o.bas, l = this.o.largeur || .3;
      for (let i = 0; i <= 90; i++) { const u = i / 90, y = u * L; const serre = .42 + .58 * doux(0, .22, u) - .18 * doux(.75, 1, u); pts.push([f * l * serre + .07 * Math.sin(u * L * 1.5 + .5) * u * Math.min(1, L), y, .75 - .55 * f * f + .1 * Math.sin(u * 5)]); }
      return pts;
    }
    if (this.o.forme === 'nappe') {
      const L = this.o.bas, l = this.o.largeur || 1;
      for (let i = 0; i <= 90; i++) { const u = i / 90; pts.push([f * l + .05 * Math.sin(u * 7 + f * 3 + this.o.graine), u * L, .7 + .22 * Math.sin(f * (7 + this.o.graine % 4) + u * 3 + this.o.graine * 1.7)]); }
      return pts;
    }
    const ph = f * 2.35, sp = Math.sin(ph), cp = Math.cos(ph), be = .42, cb = Math.cos(be), sb = Math.sin(be);
    const a = 1, b = 1.17, c = 1.06; let x, y, z;
    for (let i = 0; i <= 46; i++) { const th = .004 + i / 46 * 1.62; const X = a * Math.sin(th) * sp, Y = -b * Math.cos(th), Z = c * Math.sin(th) * cp; x = X; y = Y * cb + Z * sb; z = -Y * sb + Z * cb; pts.push([x, y, z]); }
    // au dela du crane : les cheveux pendent, passent la nuque et s'elargissent sur les epaules
    const x0 = x, y0 = y, z0 = z, fin = this.o.bas + .22 * (1 - Math.abs(f)) - .1;
    for (let i = 1; i <= 90; i++) {
      const u = i / 90, Y = y0 + (fin - y0) * u;
      let k = 1 - .1 * doux(.3, 1.25, Y) + .3 * doux(1.35, 2.5, Y) - .12 * doux(2.7, 4.4, Y);
      if (carre) k = 1 + .15 * doux(.1, .85, Y) - .16 * doux(.85, 1.32, Y);
      const dev = cp < 0 ? .1 * doux(.2, 1.5, Y) * Math.sign(sp) : 0;
      pts.push([x0 * k * 1.02 + dev, Y, z0 * (1 - .22 * doux(.2, 1.3, Y)) + (cp > 0 ? .16 * doux(1.4, 2.4, Y) : 0) + (carre ? -.3 * doux(.9, 1.4, Y) : 0)]);
    }
    return pts;
  }
  pose() {
    const { G } = this, n = G * NP; this.R0 = new Float32Array(n * 3); this.R1 = new Float32Array(n * 3); this.lg = new Float32Array(n); this.sc = new Float32Array(G);
    const ech = (pts, dst, g, long) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); const tot = long || cum[cum.length - 1]; let j = 0; for (let i = 0; i < NP; i++) { const s = tot * Math.pow(i / (NP - 1), POW); while (j < pts.length - 2 && cum[j + 1] < s) j++; const k = (s - cum[j]) / (cum[j + 1] - cum[j] || 1); for (let q = 0; q < 3; q++) dst[(g * NP + i) * 3 + q] = pts[j][q] + (pts[j + 1][q] - pts[j][q]) * k; } return [tot, cum]; };
    for (let g = 0; g < G; g++) {
      const p = this.chemin(g, false), [tot, cum] = ech(p, this.R0, g); for (let i = 1; i < NP; i++) this.lg[g * NP + i] = tot * (Math.pow(i / (NP - 1), POW) - Math.pow((i - 1) / (NP - 1), POW));
      const f = g / (G - 1) * 2 - 1, yc = this.o.yCoupe + .05 * Math.cos(f * 2.3); let j = p.findIndex(q => q[1] >= yc); if (j < 0) j = p.length - 1; this.sc[g] = cum[j] / tot;
      if (this.o.forme === 'tete') ech(this.chemin(g, true), this.R1, g, tot); else for (let i = 0; i < NP * 3; i++) this.R1[g * NP * 3 + i] = this.R0[g * NP * 3 + i];
    }
    this.P = Float32Array.from(this.R0); this.Q = Float32Array.from(this.R0); this.lisse = new Float32Array(n);
    this.coupe = new Uint8Array(G); this.car = new Float32Array(G); this.ch = Array.from({ length: G }, () => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, e: 0 }));
    this.tex = new Float32Array(G * (NP + 2) * 4); this.eveil = 90;
  }
  programme() {
    const gl = this.gl, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    this.u = {}; for (const n of ['G', 'V', 'R', 'M', 'L', 'FR', 'VOL', 'SOL', 'PE', 'OMB', 'A', 'B', 'X', 'BR', 'OM']) this.u[n] = gl.getUniformLocation(p, n);
    this.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NP + 2, this.G, 0, gl.RGBA, gl.FLOAT, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  /* les brins : fond large et sombre, corps, surface fine, puis quelques cheveux rebelles */
  semer() {
    const gl = this.gl, r = alea(this.o.graine), N = this.o.brins, G = this.G - 1.001, tete = this.o.forme === 'tete', L = [], cel = 3.2, mech = [];
    for (let i = 0; i < G * cel + 2; i++) mech.push({ ph: r() * 6.28, on: .012 + r() * .03, ton: (r() - .5) * 1.1, lo: r(), dx: (r() - .5) * .03 });
    const k = this.o.fin || 1;
    for (let i = 0; i < N; i++) {
      const u = i / N, genre = u < .16 ? 0 : u < .55 ? 1 : u < .975 ? 2 : 3;
      let f = r() * G; const m = Math.floor(f * cel), me = mech[m];
      const ep = genre === 0 ? r() * .035 : genre === 1 ? .03 + r() * .06 : genre === 2 ? .08 + r() * .06 : .13 + r() * .03;
      let rac = 0; if (tete) { const q = r(); rac = genre === 0 ? q * .1 : genre === 1 ? (q < .5 ? q * .03 : q * .2) : (q < .72 ? q * .04 : (q - .72) * .7); }
      const lo = genre === 3 ? .5 + r() * .5 : 1 - me.lo * .1 - r() * r() * .16 - (genre === 0 ? .05 : 0);
      const la = (genre === 0 ? .034 + r() * .03 : genre === 1 ? .011 + r() * .013 : genre === 2 ? .0055 + r() * .0085 : .004) * k;
      const co = Math.cos((f / G * 2 - 1) * 2.35);
      const intra = (f * cel - m) - .5;
      L.push({ z: genre === 3 ? 9 : (tete ? (co < -.05 ? -2 : 0) : 0) + genre + ep, d: [f, ep, rac, lo, la, Math.max(-1, Math.min(1, me.ton * .75 + (r() - .5) * 1.1 - Math.abs(intra) * .5)), me.ph + (r() - .5) * .7, r(), me.dx + (r() - .5) * .02, me.on * (.7 + r() * .6), genre, m] });
    }
    L.sort((a, b) => a.z - b.z); const d = new Float32Array(L.length * 12); L.forEach((e, i) => d.set(e.d, i * 12)); this.n = L.length; this.nFond = L.filter(e => e.z < 1).length;
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); const b = this.tampon = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
  }
  /* place la tete : centre et rayon en pixels CSS dans le canvas */
  cadre(l, h, ox, oy, ray, sol) {
    this.dernier = [l, h, ox, oy, ray, sol];
    const d = Math.min(devicePixelRatio || 1, this.o.dprMax); this.dpr = d;
    const W = Math.round(l * d), H = Math.round(h * d); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
    this.origine = [ox, oy, ray]; this.sol = sol == null ? 9 : (sol - oy) / ray; this.reveil();
  }
  monde(x, y) { const [a, b, r] = this.origine; return [(x - a) / r, (y - b) / r]; }
  reveil(n = 80) { this.eveil = Math.max(this.eveil, n); if (this.auto) this.auto(); }
  peigne(x, y, force = 1) { const [X, Y] = this.monde(x, y), v = this.v; if (v.actif > .02) { v.vx = v.vx * .5 + (X - v.x) * .5; v.vy = v.vy * .5 + (Y - v.y) * .5; } v.x = X; v.y = Y; v.actif = force; this.reveil(); }
  lache() { this.v.actif = 0; this.v.vx = this.v.vy = 0; }
  souffle(vx, vy) { for (let i = 0; i < this.Q.length; i += 3) { const k = (i / 3 % NP) / NP; this.Q[i] -= vx * k * k; this.Q[i + 1] -= vy * k * k; } this.reveil(); }
  regle(o) { if (o.longueur != null) this.lonVise = o.longueur; if (o.ondes != null) this.ondesVise = o.ondes; if (o.volume != null) this.volVise = o.volume; if (o.brillance != null) this.brVise = o.brillance; if (o.teinte && o.teinte !== this.teinte) { this.A = this.x > .5 ? this.B : this.A; this.B = this.pal(o.teinte); this.teinte = o.teinte; this.x = 0; } this.reveil(160); }
  net() { this.lon = this.lonVise; this.ondes = this.ondesVise; this.vol = this.volVise; this.br = this.brVise; this.x = 1; }
  /* coupe tout ce qui est a droite de x (monde). x = Infinity : rien, -Infinity : tout */
  ciseaux(x) {
    for (let g = 0; g < this.G; g++) {
      const j = Math.min(NP - 1, Math.round(Math.pow(this.sc[g], 1 / POW) * (NP - 1))), px = this.R0[(g * NP + j) * 3], c = px > x ? 1 : 0;
      if (c && !this.coupe[g]) { this.coupe[g] = 1; const h = this.ch[g], q = Math.sin(g * 12.9898) * 43758.5453, a = q - Math.floor(q); Object.assign(h, { x: 0, y: 0, r: 0, e: 0, vx: (a - .5) * .012, vy: 0, vr: 0, cible: (a < .5 ? 1 : -1) * (1.25 + .4 * a), d: Math.floor(a * 7), a }); this.reveil(200); }
      else if (!c && this.coupe[g] === 1) { this.coupe[g] = 2; this.reveil(200); }
    }
  }
  toutCoupe() { this.coupe.fill(3); this.car.fill(1); for (let i = 0; i < this.P.length; i++) this.P[i] = this.Q[i] = this.R1[i]; }

  avance() {
    const { P, Q, R0, R1, G, lisse, v } = this; let e = 0;
    v.vx *= .86; v.vy *= .86;
    for (let g = 0; g < G; g++) {
      const cible = this.coupe[g] === 1 || this.coupe[g] === 3 ? 1 : 0, k = this.car[g] += (cible - this.car[g]) * .09; e += Math.abs(cible - k) * .01;
            for (let i = 0; i < NP; i++) {
        const n = g * NP + i, a = n * 3, s = Math.pow(i / (NP - 1), POW); let rx = R0[a] + (R1[a] - R0[a]) * k, ry = R0[a + 1] + (R1[a + 1] - R0[a + 1]) * k; const rz = R0[a + 2] + (R1[a + 2] - R0[a + 2]) * k;
        if (i < 3) { P[a] = rx; P[a + 1] = ry; P[a + 2] = rz; continue; }
        const am = .9, st = .012 + .22 * Math.pow(1 - s, 3) + .035 * k;
        let x = P[a], y = P[a + 1], vx = (x - Q[a]) * am, vy = (y - Q[a + 1]) * am; Q[a] = x; Q[a + 1] = y;
        x += vx + (rx - x) * st; y += vy + (ry - y) * st;
        if (v.actif > .02 && rz > -.25) {
          const dx = x - v.x, dy = y - v.y, d2 = dx * dx * 1.7 + dy * dy * .8, ra = .62;
          if (d2 < ra * ra) { const q = 1 - Math.sqrt(d2) / ra, f = q * q * v.actif, m = Math.min(1, s * 3); x += (dx >= 0 ? 1 : -1) * f * .045 * m + v.vx * f * .75 * m; y += v.vy * f * .3 * m; lisse[n] = Math.min(1, lisse[n] + f * .5); if (i + 1 < NP) lisse[n + 1] = Math.min(1, lisse[n + 1] + f * .3); }
        }
        P[a] = x; P[a + 1] = y; P[a + 2] += (rz - P[a + 2]) * .2; lisse[n] *= .9975;
        e = Math.max(e, Math.abs(vx) + Math.abs(vy));
      }
      if (v.actif > .02 || this.eveil > 0) { let av = [0, 0], cx, cy; for (let i = 3; i < NP - 1; i++) { const a = (g * NP + i) * 3, b = a + 3, rx = R0[a] + (R1[a] - R0[a]) * k, ry = R0[a + 1] + (R1[a + 1] - R0[a + 1]) * k; cx = P[a] - rx; cy = P[a + 1] - ry; const nx = P[b] - R0[b] - (R1[b] - R0[b]) * k, ny = P[b + 1] - R0[b + 1] - (R1[b + 1] - R0[b + 1]) * k; P[a] = rx + cx * .5 + (av[0] + nx) * .25; P[a + 1] = ry + cy * .5 + (av[1] + ny) * .25; av[0] = cx; av[1] = cy; } }
      for (let it = 0; it < 3; it++) for (let i = 3; i < NP; i++) {
        const a = (g * NP + i) * 3, b = a - 3, dx = P[a] - P[b], dy = P[a + 1] - P[b + 1], dz = P[a + 2] - P[b + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, q = (d - this.lg[g * NP + i]) / d;
        if (i === 3) { P[a] -= dx * q; P[a + 1] -= dy * q; } else { P[a] -= dx * q * .7; P[a + 1] -= dy * q * .7; P[b] += dx * q * .3; P[b + 1] += dy * q * .3; }
      }
      const h = this.ch[g];
      if (this.coupe[g] === 1) {
        if (h.d > 0) { h.d--; e = 1; } else {
          const j = Math.round(Math.pow(this.sc[g], 1 / POW) * (NP - 1)), max = Math.max(.2, this.sol - P[(g * NP + j) * 3 + 1] - .05 - .3 * h.a);
          if (h.y < max) { h.vy += .0052; h.vy *= .985; h.y += h.vy; h.x += h.vx + Math.sin(h.y * 2.4 + h.a * 6) * .006; e = 1; if (h.y >= max) h.y = max; }
          const q = Math.min(1, h.y / max); h.e = q; h.r = h.cible * q * q * (3 - 2 * q);
        }
      } else if (this.coupe[g] === 2) { h.y *= .82; h.r *= .82; h.x *= .82; h.e *= .82; e = 1; if (h.y < .012) { this.coupe[g] = 0; h.y = h.r = h.x = h.e = 0; } }
    }
    const glisse = (a, b, k) => { const d = this[b] - this[a]; if (Math.abs(d) > .0008) { this[a] += d * k; e = 1; } else this[a] = this[b]; };
    glisse('lon', 'lonVise', .075); glisse('ondes', 'ondesVise', .08); glisse('vol', 'volVise', .08); glisse('br', 'brVise', .06);
    if (this.x < 1) { this.x = Math.min(1, this.x + .018); e = 1; }
    if (v.actif > .02 && Math.abs(v.vx) + Math.abs(v.vy) > .001) e = 1;
    this.eveil = e > .0009 ? Math.max(this.eveil, 12) : this.eveil - 1;
  }
  dessine() {
    if (this.perdu) return; const gl = this.gl, { P, lisse, tex, G } = this, W = NP + 2;
    for (let g = 0; g < G; g++) {
      const o = g * W * 4; for (let i = 0; i < NP; i++) { const a = (g * NP + i) * 3, t = o + i * 4; tex[t] = P[a]; tex[t + 1] = P[a + 1]; tex[t + 2] = P[a + 2]; tex[t + 3] = lisse[g * NP + i]; }
      const h = this.ch[g], t = o + NP * 4; tex[t] = this.sc[g]; tex[t + 1] = this.coupe[g] ? 1 : 0; tex[t + 4] = h.x; tex[t + 5] = h.y; tex[t + 6] = h.r; tex[t + 7] = h.e;
    }
    const d = this.dpr, [ox, oy, r] = this.origine, u = this.u;
    gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(this.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindTexture(gl.TEXTURE_2D, this.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, G, gl.RGBA, gl.FLOAT, tex); gl.bindVertexArray(this.vao);
    gl.uniform1i(u.G, 0); gl.uniform4f(u.V, ox * d, oy * d, r * d, d); gl.uniform2f(u.R, this.c.width, this.c.height); gl.uniform1f(u.L, this.lon); gl.uniform1f(u.FR, this.ondes); gl.uniform1f(u.VOL, this.vol); gl.uniform1f(u.SOL, this.sol); gl.uniform1f(u.X, this.x); gl.uniform1f(u.BR, this.br); gl.uniform3fv(u.A, this.A); gl.uniform3fv(u.B, this.B);
    const tour = (mode, n, ombre) => { gl.uniform1i(u.M, mode); if (ombre) { gl.uniform4f(u.OM, .29, .05, .18, .2); gl.uniform2f(u.OMB, .1, .09); gl.uniform1f(u.PE, .55); } else { gl.uniform4f(u.OM, 0, 0, 0, 0); gl.uniform2f(u.OMB, 0, 0); gl.uniform1f(u.PE, 1); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, n); };
    if (this.o.ombre) tour(0, Math.min(this.n, this.nFond), true);
    tour(0, this.n, false);
    if (this.coupe.some(c => c === 1 || c === 2)) tour(1, this.n, false);
    gl.bindVertexArray(null);
  }
  /* appareil lent : moins de pixels et moins de brins, un peu plus epais */
  allege() {
    if ((this.crans = (this.crans || 0) + 1) > 2) return; this.o.dprMax = Math.max(1, Math.min(this.dpr, this.o.dprMax) * .75); this.o.brins = Math.round(this.o.brins * .65); this.o.fin = (this.o.fin || 1) * 1.2;
    this.gl.deleteBuffer(this.tampon); this.semer(); this.cadre(...this.dernier);
  }
  /* boucle : 60 pas de simulation par seconde, endormie quand plus rien ne bouge ou hors ecran */
  lance() {
    let avant = 0, reste = 0, tourne = false, moy = 16, vues = 0; this.visible = true;
    const pas = t => {
      if (!tourne) return; if (!this.visible || document.hidden || this.eveil <= 0) { tourne = false; return; }
      let dt = avant ? Math.min(50, t - avant) : 16.7; if (avant) { moy += (dt - moy) * .06; if (++vues > 45 && moy > 27) { vues = 0; moy = 16; this.allege(); } } avant = t; reste += dt; let n = 0; while (reste >= 16.6 && n < 3) { this.avance(); reste -= 16.67; n++; } if (n === 3) reste = 0;
      if (this.surImage) this.surImage(); this.dessine(); requestAnimationFrame(pas);
    };
    this.auto = () => { if (tourne || !this.visible || document.hidden) return; tourne = true; avant = 0; requestAnimationFrame(pas); };
    new IntersectionObserver(([x]) => { this.visible = x.isIntersecting; if (this.visible) this.reveil(20); }, { rootMargin: '80px' }).observe(this.c);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.reveil(20); });
    this.auto();
  }
}
