// Obtura · Expérience
// Un seul rendu WebGL fixe derrière la page : particules (Igloo, Active Theory, Resn),
// matière douce (Lusion, Unseen, Dogstudio), images vivantes (14islands, Exo Ape, Aristide Benoist)
// et ouverture plein écran (Immersive Garden). Défilement adouci façon Locomotive (Lenis, ordinateur seulement).
import * as THREE from '../vendor/three.module.min.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bell = (v, a, b, f = 0.1) => ss(a - f, a, v) * (1 - ss(b, b + f, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ---------- Défilement ---------- */
let lenis = null;
if (!coarse && !reduced && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 0.9, smoothWheel: true });
}
const scrollToEl = el => {
  if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
  else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
};
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href').slice(1);
  const el = id === 'top' ? document.body : document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  if (id === 'top') { lenis ? lenis.scrollTo(0, { duration: 1.8 }) : scrollTo({ top: 0, behavior: 'smooth' }); }
  else scrollToEl(el);
}));

/* ---------- Mise en page ---------- */
const S = { hero: $('#hero'), p: $('#particules'), m: $('#matiere'), pay: $('#paysages'), c: $('#contact') };
let L = {}, W = innerWidth, H = innerHeight;
function measure() {
  W = innerWidth; H = innerHeight;
  for (const k in S) L[k] = { top: S[k].offsetTop, h: S[k].offsetHeight };
}
measure();

const caps = { a: $('[data-cap="a"]'), b: $('[data-cap="b"]'), c: $('[data-cap="c"]') };
const bigWord = $('.big-word');
const navLinks = $$('nav.chap a');

function setCap(el, o) {
  el.style.opacity = o.toFixed(3);
  el.style.transform = `translateY(${((1 - o) * 22).toFixed(1)}px)`;
  el.style.visibility = o < 0.002 ? 'hidden' : 'visible';
}

/* ---------- WebGL ---------- */
const canvas = $('#gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, alpha: false, powerPreference: 'high-performance' });
} catch (e) { renderer = null; }
if (!renderer) {
  root.classList.add('nogl');
  canvas.remove();
  // pas de WebGL : la page reste complète, posée
  const raf = t => { lenis && lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  throw new Error('WebGL indisponible : version simple');
}

let DPR = Math.min(devicePixelRatio || 1, coarse ? 1.35 : 1.75);
renderer.setPixelRatio(DPR);
renderer.setSize(W, H, false);
renderer.setClearColor(0x050506, 1);
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.autoClear = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 100);
camera.position.set(0, 0, 10);
const visH = () => 2 * 10 * Math.tan(THREE.MathUtils.degToRad(17.5));
const visW = () => visH() * W / H;

/* ---------- Formes des particules ---------- */
const N = coarse ? 16000 : 38000;
const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const gauss = () => { let u = 0, v = 0; while (!u) u = rand(); while (!v) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

function sampleText(str, fontCss, worldW) {
  const c = document.createElement('canvas');
  c.width = 2400; c.height = 800;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = fontCss.replace('{s}', 400);
  const m = g.measureText(str).width;
  const size = Math.floor(400 * Math.min(1, 2200 / m));
  g.font = fontCss.replace('{s}', size);
  if ('letterSpacing' in g && !fontCss.includes('Serif')) g.letterSpacing = `${(-0.045 * size).toFixed(1)}px`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.fillText(str, c.width / 2, c.height / 2);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const pts = []; let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) {
    if (d[(y * c.width + x) * 4 + 3] > 140) { pts.push(x, y); if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, sc = worldW / (maxX - minX);
  const out = new Float32Array(N * 3), n = pts.length / 2;
  for (let i = 0; i < N; i++) {
    const k = Math.floor(rand() * n) * 2;
    out[i * 3] = (pts[k] + (rand() - .5) * 2.2 - cx) * sc;
    out[i * 3 + 1] = -(pts[k + 1] + (rand() - .5) * 2.2 - cy) * sc;
    out[i * 3 + 2] = (rand() - .5) * 0.14;
  }
  return out;
}

// Grappe de cristaux de quartz (prisme hexagonal + pointes), comme un bloc de glace
function crystalShape() {
  const tris = [], edges = [];
  const shards = [
    { r: .42, h: 2.0, t: .7, tilt: 0, yaw: 0, off: [0, .1, 0] },
    { r: .3, h: 1.4, t: .5, tilt: .55, yaw: .4, off: [.05, -.1, .05] },
    { r: .28, h: 1.25, t: .45, tilt: -.6, yaw: 2.1, off: [-.05, -.15, 0] },
    { r: .22, h: 1.0, t: .38, tilt: .95, yaw: 3.6, off: [0, -.25, -.05] },
    { r: .2, h: .9, t: .35, tilt: -1.05, yaw: 5.0, off: [.02, -.3, .04] },
    { r: .17, h: .7, t: .3, tilt: .4, yaw: 1.3, off: [0, -.28, .1] },
    { r: .16, h: .7, t: .3, tilt: -.35, yaw: 4.4, off: [0, -.3, -.1] },
  ];
  for (const s of shards) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.tilt, s.yaw, 0, 'YXZ'));
    const o = new THREE.Vector3(...s.off);
    const ring = (y) => Array.from({ length: 6 }, (_, i) => new THREE.Vector3(Math.cos(i / 6 * Math.PI * 2) * s.r, y, Math.sin(i / 6 * Math.PI * 2) * s.r));
    const top = ring(s.h * .5), bot = ring(-s.h * .5);
    const tipT = new THREE.Vector3(0, s.h * .5 + s.t, 0), tipB = new THREE.Vector3(0, -s.h * .5 - s.t * .6, 0);
    const T = v => v.clone().applyQuaternion(q).add(o).add(new THREE.Vector3(0, 0, 0));
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      tris.push([T(top[i]), T(top[j]), T(bot[i])], [T(top[j]), T(bot[j]), T(bot[i])]);
      tris.push([T(top[i]), T(top[j]), T(tipT)], [T(bot[i]), T(bot[j]), T(tipB)]);
      edges.push([T(top[i]), T(bot[i])], [T(top[i]), T(top[j])], [T(bot[i]), T(bot[j])], [T(top[i]), T(tipT)], [T(bot[i]), T(tipB)]);
    }
  }
  const areas = tris.map(([a, b, c]) => new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).length() / 2);
  const lens = edges.map(([a, b]) => a.distanceTo(b));
  const pick = (w) => { const tot = w.reduce((s, x) => s + x, 0); let r = rand() * tot; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return w.length - 1; };
  const out = new Float32Array(N * 3), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    if (rand() < .42) {
      const [a, b] = edges[pick(lens)]; v.lerpVectors(a, b, rand());
      v.x += gauss() * .006; v.y += gauss() * .006; v.z += gauss() * .006;
    } else {
      const [a, b, c] = tris[pick(areas)]; let u = rand(), w = rand(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
      v.copy(a).addScaledVector(new THREE.Vector3().subVectors(b, a), u).addScaledVector(new THREE.Vector3().subVectors(c, a), w);
    }
    out.set([v.x * 1.25, v.y * 1.25 - .05, v.z * 1.25], i * 3);
  }
  return out;
}

function galaxyShape() {
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    let x, y, z;
    if (rand() < .14) { // noyau
      const r = Math.abs(gauss()) * .28; const a = rand() * Math.PI * 2, b = Math.acos(2 * rand() - 1);
      x = r * Math.sin(b) * Math.cos(a); z = r * Math.sin(b) * Math.sin(a); y = r * Math.cos(b) * .6;
    } else {
      const arm = Math.floor(rand() * 3);
      const r = .25 + Math.pow(rand(), 1.5) * 2.7;
      const a = arm * Math.PI * 2 / 3 + r * 1.9 + gauss() * .32 / (r * .7 + .4);
      x = Math.cos(a) * r + gauss() * .05 * r; z = Math.sin(a) * r + gauss() * .05 * r;
      y = gauss() * .06 * (1.2 - r / 3);
    }
    out.set([x, y, z], i * 3);
  }
  return out;
}

const geo = new THREE.BufferGeometry();
const rnd = new Float32Array(N * 4);
for (let i = 0; i < N * 4; i++) rnd[i] = rand();
const core = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  const r = Math.cbrt(rand()) * .55, a = rand() * Math.PI * 2, b = Math.acos(2 * rand() - 1);
  core.set([r * Math.sin(b) * Math.cos(a), r * Math.sin(b) * Math.sin(a), r * Math.cos(b)], i * 3);
}

const PU = {
  uTime: { value: 0 }, uMorph: { value: 0 }, uCollapse: { value: 0 }, uIntro: { value: reduced ? 1 : 0 },
  uMouse: { value: new THREE.Vector2(99, 99) }, uMouseF: { value: 0 }, uTS: { value: 1 }, uS3: { value: 1 },
  uRotB: { value: 0 }, uRotC: { value: 0 }, uTilt: { value: new THREE.Vector2() }, uDy: { value: 0 },
  uSize: { value: coarse ? 26 : 22 }, uPR: { value: DPR }, uAlpha: { value: 1 }, uTurb: { value: reduced ? 0 : 1 },
  uHalfW: { value: 4 },
  uC1: { value: new THREE.Color('#2f45ff') }, uC2: { value: new THREE.Color('#7a3cff') },
  uC3: { value: new THREE.Color('#ff4f8b') }, uC4: { value: new THREE.Color('#ff8a3d') },
};
// les couleurs de la charte sont écrites telles quelles (sRGB), sans conversion
for (const k of ['uC1', 'uC2', 'uC3', 'uC4']) PU[k].value.convertLinearToSRGB();

const pMat = new THREE.ShaderMaterial({
  uniforms: PU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    attribute vec3 pA; attribute vec3 pB; attribute vec3 pC; attribute vec3 pD; attribute vec3 pCore; attribute vec4 rnd;
    uniform float uTime, uMorph, uCollapse, uIntro, uMouseF, uTS, uS3, uRotB, uRotC, uDy, uSize, uPR, uAlpha, uTurb, uHalfW;
    uniform vec2 uMouse, uTilt; uniform vec3 uC1, uC2, uC3, uC4;
    varying vec3 vCol; varying float vA;
    mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
    vec3 grad(float t){
      t = clamp(t,0.,1.);
      if(t<.33) return mix(uC1,uC2,t/.33);
      if(t<.66) return mix(uC2,uC3,(t-.33)/.33);
      return mix(uC3,uC4,(t-.66)/.34);
    }
    void main(){
      vec3 a = pA*uTS; a.yz *= 1.;
      vec3 b = pB*uS3; b.xz = rot(uRotB)*b.xz; b.yz = rot(uTilt.y*.35)*b.yz;
      vec3 c = pC*uS3; c.xz = rot(uRotC + rnd.z*.0)*c.xz; c.yz = rot(-1.05 + uTilt.y*.2)*c.yz; c.xy = rot(.32)*c.xy;
      vec3 d = pD*uTS + vec3(0., uDy, 0.);
      float dl = rnd.x*.45;
      float m = uMorph; vec3 p; float f;
      if(m < 1.){ f = smoothstep(dl, dl+.55, m); p = mix(a,b,f); }
      else if(m < 2.){ f = smoothstep(dl, dl+.55, m-1.); p = mix(b,c,f); }
      else { f = smoothstep(dl, dl+.55, m-2.); p = mix(c,d,f); }
      float tb = sin(f*3.14159);
      float t = uTime;
      vec3 q = p*1.3;
      vec3 turb = vec3(sin(q.y*1.7+t*.7+rnd.y*6.28), sin(q.z*1.9+t*.8+rnd.z*6.28), sin(q.x*1.5+t*.6+rnd.w*6.28));
      p += turb*(tb*.75 + .012)*uTurb;
      // ralliement au centre (devient la matière)
      float cc = smoothstep(rnd.y*.4, rnd.y*.4+.6, uCollapse);
      p = mix(p, pCore + turb*.04, cc);
      // arrivée : poussière qui se rassemble
      vec3 dust = (rnd.xyz-.5)*vec3(uHalfW*3.2, 9., 8.) + vec3(0.,0.,-2.);
      float ii = smoothstep(rnd.w*.5, rnd.w*.5+.5, uIntro);
      p = mix(dust, p, ii);
      // la souris écarte les points (Resn)
      vec2 dm = p.xy - uMouse; float dist = length(dm);
      float push = (1.-smoothstep(0., .95, dist)) * uMouseF;
      p.xy += normalize(dm+1e-4) * push * .55; p.z += push*.6;
      vec4 mv = modelViewMatrix*vec4(p,1.);
      gl_Position = projectionMatrix*mv;
      gl_PointSize = uSize*uPR*(.55+rnd.w*.9)/-mv.z*(1.+push*.6);
      float gt = p.x/(uHalfW*1.6) + .5 + p.y*.06 + (rnd.z-.5)*.18;
      float white = step(.52, rnd.y);
      vCol = mix(grad(gt), vec3(1.,.985,.96), white*.82);
      vA = uAlpha*(.55+.45*ii)*(white>.5?.7:.95);
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vCol; varying float vA;
    void main(){
      float d = length(gl_PointCoord-.5);
      float a = smoothstep(.5,.12,d)*vA;
      if(a<.01) discard;
      gl_FragColor = vec4(vCol*a, a);
    }`,
});
const points = new THREE.Points(geo, pMat);
points.frustumCulled = false;
scene.add(points);

/* ---------- Matière douce ---------- */
function studioEnv() {
  const st = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x07070a, side: THREE.BackSide }));
  st.add(box);
  const panel = (c, k, w, h, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); st.add(m);
  };
  panel('#ffffff', 2.6, 10, 2.2, [0, 8, 0], [0, 0, 0]);
  panel('#2f45ff', 5, 3.2, 8, [-7, 0, 2], [0, 0, 0]);
  panel('#7a3cff', 4, 6, 5, [-3, 1, -8], [0, 0, 0]);
  panel('#ff4f8b', 4.5, 3, 7, [7.5, .5, 0], [0, 0, 0]);
  panel('#ff8a3d', 4.5, 6, 2.4, [4, -6, 3], [0, 0, 0]);
  panel('#ffffff', 3, 9, .35, [0, 2.6, 8], [0, 0, 0]);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(st, 0.035).texture;
  pm.dispose();
  return env;
}
scene.environment = studioEnv();

const BU = { uTime: { value: 0 }, uAmp: { value: .26 }, uFreq: { value: .78 } };
const blobMat = new THREE.MeshPhysicalMaterial({
  color: 0x0c0c12, metalness: .55, roughness: .2, clearcoat: 1, clearcoatRoughness: .06,
  iridescence: .55, iridescenceIOR: 1.45, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 620, envMapIntensity: 1.25,
});
blobMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, BU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
    uniform float uTime, uAmp, uFreq;
    vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;} vec4 m289(vec4 x){return x-floor(x*(1./289.))*289.;}
    vec4 perm(vec4 x){return m289(((x*34.)+1.)*x);} vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
    float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
      vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;
      vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
      i=m289(i);vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
      float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
      vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
      vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
      vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
      vec4 norm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
      vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
      return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
    vec3 disp(vec3 p){
      vec3 n = normalize(p);
      float k = snoise(n*uFreq + vec3(0., uTime*.22, uTime*.12));
      k += .22*snoise(n*uFreq*1.9 - vec3(uTime*.17, 0., uTime*.1));
      return n*(1. + k*uAmp);
    }`);
  sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `
    vec3 dP = disp(position);
    vec3 nn = normalize(position);
    vec3 tg = normalize(cross(nn, abs(nn.y) > .99 ? vec3(1.,0.,0.) : vec3(0.,1.,0.)));
    vec3 bt = normalize(cross(nn, tg));
    float e = .012;
    vec3 p1 = disp(position + tg*e), p2 = disp(position + bt*e);
    vec3 objectNormal = normalize(cross(p1 - dP, p2 - dP));
    if(dot(objectNormal, nn) < 0.) objectNormal = -objectNormal;
    #ifdef USE_TANGENT
      vec3 objectTangent = vec3( tangent.xyz );
    #endif`);
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = dP;');
};
const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1, coarse ? 28 : 48), blobMat);
blob.visible = false;
scene.add(blob);

// petite ombre de lumière sous la matière, peinte une fois
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(122,60,255,.55)'); r.addColorStop(.45, 'rgba(255,79,139,.16)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
})();
const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
glow.position.z = -2.5; glow.visible = false;
scene.add(glow);

/* ---------- Images vivantes ---------- */
const iScene = new THREE.Scene();
const iCam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -1000, 1000);
const loader = new THREE.TextureLoader();
const shots = $$('.shot').map((el, i) => {
  const img = $('img', el), frame = $('.frame', el);
  const U = {
    uTex: { value: null }, uSize: { value: new THREE.Vector2(1, 1) }, uImg: { value: new THREE.Vector2(1, 1) },
    uHover: { value: 0 }, uMouse: { value: new THREE.Vector2(.5, .5) }, uTime: { value: 0 }, uVel: { value: 0 },
    uAlpha: { value: 1 }, uOpen: { value: 0 }, uReveal: { value: 0 }, uSeed: { value: i * 1.7 + .3 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`
      uniform float uVel, uOpen, uReveal; uniform vec2 uSize; varying vec2 vUv;
      void main(){
        vUv = uv;
        vec4 w = modelMatrix*vec4(position,1.);
        float bow = sin(uv.x*3.14159);
        w.y -= bow*clamp(uVel,-80.,80.)*.9;                  // 14islands : l'image plie avec la vitesse
        float tr = sin(uOpen*3.14159);
        w.y += sin(uv.x*3.14159)*tr*uSize.y*.09;               // ouverture : la toile se gonfle
        w.x += sin(uv.y*3.14159*2.)*tr*uSize.x*.02;
        w.y -= (1.-uReveal)*(1.-uv.y)*uSize.y*.08;
        gl_Position = projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; uniform vec2 uSize, uImg, uMouse; uniform float uHover, uTime, uVel, uAlpha, uOpen, uReveal, uSeed;
      varying vec2 vUv;
      vec2 cover(vec2 uv){ float rs = uSize.x/uSize.y, ri = uImg.x/uImg.y;
        vec2 s = rs > ri ? vec2(1., ri/rs) : vec2(rs/ri, 1.); return (uv-.5)*s+.5; }
      void main(){
        vec2 uv = vUv;
        // apparition liquide, depuis le bas (Exo Ape)
        float edge = 1.-uReveal*1.25 + .1*sin(uv.x*6.+uSeed*3.+uTime*.8)*(1.-uReveal) + .05*sin(uv.x*13.-uTime)*(1.-uReveal);
        if(1.-uv.y < edge - .0) { /* au-dessus du bord : caché */ }
        float vis = smoothstep(edge-.02, edge+.02, uv.y);
        float zoom = 1. - .06*uHover - .2*(1.-uReveal) - .05*sin(uOpen*3.14159);
        vec2 st = (uv-.5)*zoom+.5;
        // vaguelette sous la souris (Aristide Benoist)
        vec2 d = st - uMouse; vec2 da = d*vec2(uSize.x/uSize.y,1.); float l = length(da);
        st += (d/max(l,1e-3))*sin(l*26.-uTime*4.5)*.008*uHover*smoothstep(.55,0.,l);
        // ouverture : remous plein écran (Immersive Garden)
        float tr = sin(uOpen*3.14159);
        st.x += sin(st.y*10.+uTime*2.)*.012*tr; st.y += sin(st.x*8.-uTime*1.6)*.012*tr;
        vec2 c = clamp(cover(st), .002, .998);
        float sh = clamp(uVel,-60.,60.)*.00045 + tr*.004;
        vec3 col = vec3(texture2D(uTex, c+vec2(0.,sh)).r, texture2D(uTex, c).g, texture2D(uTex, c-vec2(0.,sh)).b);
        float a = uAlpha*vis;
        if(a<.003) discard;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 32, 32), mat);
  mesh.visible = false;
  iScene.add(mesh);
  const s = { el, frame, img, mesh, U, ready: false, revealed: false, rect: null, hover: 0, hoverT: 0 };
  loader.load(img.currentSrc || img.src, tex => {
    tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.anisotropy = 1;
    U.uTex.value = tex; U.uImg.value.set(tex.image.width, tex.image.height); s.ready = true;
  });
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') s.hoverT = 1; });
  el.addEventListener('pointerleave', () => { s.hoverT = 0; });
  el.addEventListener('pointermove', e => {
    const r = frame.getBoundingClientRect();
    U.uMouse.value.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
  });
  el.addEventListener('click', () => openShot(s, i));
  return s;
});

/* ---------- Ouverture plein écran ---------- */
const ou = $('.open-ui');
let open = null; // { s, t, dir }
function openShot(s, i) {
  if (open || !s.ready) return;
  open = { s, t: 0, dir: 1 };
  $('.ou-t', ou).textContent = s.el.dataset.t;
  $('.ou-d', ou).textContent = s.el.dataset.d;
  $('.ou-n', ou).textContent = `(${String(i + 1).padStart(2, '0')})`;
  ou.classList.add('on'); ou.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-open');
  lenis ? lenis.stop() : (document.body.style.overflow = 'hidden');
}
function closeShot() {
  if (!open || open.dir < 0) return;
  open.dir = -1;
  ou.classList.remove('ready');
  setTimeout(() => { ou.classList.remove('on'); ou.setAttribute('aria-hidden', 'true'); }, 300);
}
$('.close', ou).addEventListener('click', closeShot);
addEventListener('keydown', e => { if (e.key === 'Escape') closeShot(); });
const mainEl = $('main');

/* ---------- Souris ---------- */
const mouse = { x: 99, y: 99, tx: 99, ty: 99, f: 0, ft: 0, nx: 0, ny: 0, snx: 0, sny: 0 };
function onPoint(cx, cy) {
  mouse.nx = cx / W * 2 - 1; mouse.ny = -(cy / H * 2 - 1);
  mouse.tx = mouse.nx * visW() / 2; mouse.ty = mouse.ny * visH() / 2;
  if (mouse.x > 50) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
  mouse.ft = 1;
}
addEventListener('pointermove', e => onPoint(e.clientX, e.clientY), { passive: true });
addEventListener('pointerdown', e => onPoint(e.clientX, e.clientY), { passive: true });
document.addEventListener('pointerleave', () => { mouse.ft = 0; });
addEventListener('touchend', () => { mouse.ft = 0; }, { passive: true });

/* ---------- Démarrage ---------- */
let introStart = 0;
async function init() {
  try { await Promise.all([document.fonts.load('600 200px "Inter Tight"'), document.fonts.load('italic 200px "Instrument Serif"')]); } catch (e) {}
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('pA', new THREE.BufferAttribute(sampleText('Obtura', '600 {s}px "Inter Tight"', 8), 3));
  geo.setAttribute('pB', new THREE.BufferAttribute(crystalShape(), 3));
  geo.setAttribute('pC', new THREE.BufferAttribute(galaxyShape(), 3));
  geo.setAttribute('pD', new THREE.BufferAttribute(sampleText('Parlons-en.', 'italic 400 {s}px "Instrument Serif"', 8), 3));
  geo.setAttribute('pCore', new THREE.BufferAttribute(core, 3));
  geo.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
  renderer.compile(scene, camera);
  renderer.compile(iScene, iCam);
  introStart = performance.now();
  requestAnimationFrame(loop);
}

/* ---------- Boucle ---------- */
let last = performance.now(), lastSy = scrollY, vel = 0, running = true, frames = [], dprDropped = false;
let blobRot = { x: 0, y: 0 };
const header = $('header.top'); let headHide = false, headWas = false;

function loop(now) {
  if (!running) return;
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  lenis && lenis.raf(now);
  const t = now / 1000;
  const sy = lenis ? lenis.scroll : scrollY;
  const dv = (sy - lastSy) / Math.max(dt * 60, .5); lastSy = sy;
  vel = lerp(vel, reduced ? 0 : dv, .12);

  // adapte la définition si l'appareil peine
  if (!dprDropped) {
    frames.push(dt); if (frames.length > 90) frames.shift();
    if (frames.length === 90 && now - introStart > 4000) {
      const slow = frames.filter(f => f > .024).length;
      if (slow > 45 && DPR > 1) { DPR = Math.max(1, DPR - .2); renderer.setPixelRatio(DPR); renderer.setSize(W, H, false); PU.uPR.value = DPR; frames = []; }
      else if (now - introStart > 12000) dprDropped = true;
    }
  }

  const vw = visW(), vh = visH();
  PU.uHalfW.value = vw / 2;
  PU.uTime.value = t;
  PU.uIntro.value = reduced ? 1 : clamp((now - introStart) / 2600);
  PU.uIntro.value = 1 - Math.pow(1 - PU.uIntro.value, 3);
  PU.uTS.value = Math.min(1, vw * (coarse ? .8 : .78) / 8);
  PU.uS3.value = Math.min(1.12, vw / 5.2, vh / 4.6);

  // souris lissée
  mouse.x = lerp(mouse.x, mouse.tx, .14); mouse.y = lerp(mouse.y, mouse.ty, .14);
  mouse.f = lerp(mouse.f, mouse.ft, .06);
  mouse.snx = lerp(mouse.snx, mouse.nx, .05); mouse.sny = lerp(mouse.sny, mouse.ny, .05);
  PU.uMouse.value.set(mouse.x, mouse.y); PU.uMouseF.value = mouse.f * (coarse ? .7 : 1);
  PU.uTilt.value.set(mouse.snx, mouse.sny);

  // --- progression des chapitres
  const vhp = H;
  const p1 = (sy - L.p.top) / (L.p.h - vhp);
  const p2 = (sy - L.m.top) / (L.m.h - vhp);
  const pc = (sy - (L.c.top - vhp)) / vhp;
  const inContact = sy > L.pay.top + L.pay.h * .3;

  let morph = ss(-.3, .28, p1) + ss(.5, .86, p1);
  let collapse = ss(-.22, .12, p2);
  if (inContact) { morph = 3; collapse = 1 - ss(.3, .95, pc); }
  PU.uMorph.value = morph; PU.uCollapse.value = collapse;
  PU.uAlpha.value = 1 - ss(.72, 1, collapse);
  PU.uRotB.value = t * (reduced ? 0 : .16) + mouse.snx * .6;
  PU.uRotC.value = t * (reduced ? 0 : .05);
  PU.uDy.value = coarse ? vh * .1 : vh * .12;
  points.visible = PU.uAlpha.value > .002;
  points.rotation.x = -mouse.sny * .08 * (1 - collapse); points.rotation.y = mouse.snx * .1 * (1 - collapse);

  setCap(caps.a, bell(p1, .16, .4, .1));
  setCap(caps.b, bell(p1, .78, 1.02, .1));
  setCap(caps.c, bell(p2, .32, .98, .1));
  bigWord.style.opacity = ss(.05, .32, p2).toFixed(3);

  // --- matière
  const grow = ss(-.08, .34, p2);
  const after = Math.max(0, sy - (L.m.top + L.m.h - vhp)) / vhp;
  blob.visible = grow > .001 && after < 1.6;
  glow.visible = false;
  if (blob.visible) {
    const sc = grow * Math.min(1.25, vw / (coarse ? 3.1 : 4.2), vh / 3.6) * (1 + Math.sin(t * .8) * .015);
    blob.scale.setScalar(Math.max(sc, .001));
    blob.position.set(coarse ? 0 : vw * .12, (coarse ? .25 : .1) + after * vh, 0);
    blobRot.x = lerp(blobRot.x, -mouse.sny * .6, .04); blobRot.y = lerp(blobRot.y, mouse.snx * .9, .04);
    blob.rotation.set(blobRot.x + t * .05, blobRot.y + t * .12, 0);
    BU.uTime.value = t * (reduced ? .2 : 1);
    BU.uAmp.value = lerp(BU.uAmp.value, .19 + Math.min(.2, Math.abs(vel) * .005) + (1 - grow) * .2, .08);
    glow.position.x = blob.position.x; glow.position.y = blob.position.y;
    glow.scale.setScalar(sc * 5.2 + .001);
    glow.material.opacity = grow;
  }

  // --- images
  const oT = open ? (open.t = clamp(open.t + dt / 1.15 * open.dir)) : 0;
  if (open && open.dir > 0 && open.t >= 1 && !ou.classList.contains('ready')) ou.classList.add('ready');
  mainEl.style.opacity = open ? (1 - ease(oT)).toFixed(3) : '';
  for (const s of shots) {
    const r = s.frame.getBoundingClientRect();
    const onScreen = r.bottom > -100 && r.top < H + 100;
    const isOpen = open && open.s === s;
    if (!s.ready || (!onScreen && !isOpen)) { s.mesh.visible = false; continue; }
    if (!s.revealed && r.top < H * .9) s.revealed = true;
    const U = s.U;
    U.uReveal.value = reduced ? (s.revealed ? 1 : 0) : lerp(U.uReveal.value, s.revealed ? 1 : 0, s.revealed ? .035 : 1);
    s.hover = lerp(s.hover, s.hoverT * (open ? 0 : 1), .08);
    U.uHover.value = s.hover; U.uTime.value = t; U.uVel.value = vel;
    let x = r.left, y = r.top, w = r.width, h = r.height;
    if (isOpen) {
      const e = ease(oT);
      x = lerp(x, 0, e); y = lerp(y, 0, e); w = lerp(w, W, e); h = lerp(h, H, e);
      U.uOpen.value = oT; U.uAlpha.value = 1; s.mesh.renderOrder = 10;
    } else {
      U.uOpen.value = 0; U.uAlpha.value = open ? 1 - ease(oT) : 1; s.mesh.renderOrder = 0;
    }
    U.uSize.value.set(w, h);
    s.mesh.scale.set(w, h, 1);
    s.mesh.position.set(x + w / 2 - W / 2, H / 2 - (y + h / 2), 0);
    s.mesh.visible = U.uAlpha.value > .002;
  }
  if (open && open.dir < 0 && open.t <= 0) {
    open = null;
    document.body.classList.remove('is-open');
    lenis ? lenis.start() : (document.body.style.overflow = '');
  }

  // --- menu : se cache en descendant, revient en remontant (rien ne passe dessous)
  if (!open) {
    if (Math.abs(dv) > .5) headHide = dv > 0 && sy > H * .3;
    if (headHide !== headWas) { header.classList.toggle('hid', headHide); headWas = headHide; }
    header.classList.toggle('solid', sy > H * .5);
  }
  // --- menu
  const cur = sy >= L.c.top - vhp * .5 ? 4 : sy >= L.pay.top - vhp * .5 ? 3 : sy >= L.m.top - vhp * .5 ? 2 : sy >= L.p.top - vhp * .5 ? 1 : 0;
  navLinks.forEach(a => a.classList.toggle('on', +a.dataset.c === cur));

  renderer.clear();
  renderer.render(scene, camera);
  renderer.render(iScene, iCam);
}

function resize() {
  measure();
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  iCam.left = -W / 2; iCam.right = W / 2; iCam.top = H / 2; iCam.bottom = -H / 2; iCam.updateProjectionMatrix();
}
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 80); });
new ResizeObserver(() => measure()).observe(document.body);
document.addEventListener('visibilitychange', () => {
  running = !document.hidden;
  if (running) { last = performance.now(); requestAnimationFrame(loop); }
});

// pour les captures de vérification
window.__exp = { get open() { return !!open; } };
init();
