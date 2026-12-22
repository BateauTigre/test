// Obtura, la colline — une seule scène Three.js (r170, WebGL), tout est fait en code :
// colline, herbe instanciée, fleurs, ciel, nuages peints au chargement, logo extrudé depuis le SVG.
// Le défilement pilote la caméra et le logo (aucune animation ne part seule, sauf la chute d'ouverture).
import * as THREE from 'three';
import { SVGLoader } from '../../obtura/vendor/three/SVGLoader.js';
import { openGallery, galState } from './galerie.js?v=52';

const canvas = document.getElementById('gl');
const MOBILE = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEBUG = new URLSearchParams(location.search).has('debug');

/* ---------------------------------------------------------------- moteur */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE, powerPreference: 'high-performance', preserveDrawingBuffer: DEBUG });
} catch (e) { console.warn('WebGL indisponible, affiche seule', e); }
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);
const loaderEl = document.getElementById('loader'), loaderPct = document.getElementById('lpct');
let shownPct = 0;
function setLoad(v) { // progression du chargement, toujours croissante
  shownPct = Math.max(shownPct, v);
  if (loaderEl) { loaderEl.style.setProperty('--p', shownPct.toFixed(3)); loaderPct.textContent = String(Math.round(shownPct * 100)).padStart(2, '0'); }
}
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
if (renderer) start().catch(e => { console.error(e); document.documentElement.classList.add('no-gl'); });
else document.documentElement.classList.add('no-gl');

async function start() {
let ready = false;
setLoad(0.04);
let dprMax = DEBUG ? 1 : Math.min(devicePixelRatio || 1, MOBILE ? 1.35 : 1.75);
let dpr = dprMax;
renderer.setPixelRatio(dpr);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 2000);
camera.rotation.order = 'YXZ';

const SUN = new THREE.Vector3(-0.5, 0.72, 0.48).normalize();
const SKY = { top: new THREE.Color('#0a2c86'), mid: new THREE.Color('#215fc4'), hor: new THREE.Color('#6fa8e6') };

/* ---------------------------------------------------------------- la colline */
// Une calotte de sphère (rayon 30 m) avec de petites bosses : la même formule sert au JS (pied des brins) et au GPU.
const HILL = { R: 30, cz: -5, cy: -30 };
function bump(x, z) { return 0.13 * Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.42 - 0.4) + 0.06 * Math.sin(x * 1.3 - z * 0.9); }
function groundY(x, z) {
  const d = HILL.R * HILL.R - x * x - (z - HILL.cz) * (z - HILL.cz);
  return HILL.cy + Math.sqrt(Math.max(d, 0)) + bump(x, z);
}
const CREST = new THREE.Vector3(0, groundY(0, HILL.cz), HILL.cz);
// coucher de soleil pendant la redescente : tout passe du jour à ces valeurs selon le défilement
const DAY = { top: SKY.top.clone(), mid: SKY.mid.clone(), hor: SKY.hor.clone(), sun: SUN.clone(), sunC: new THREE.Color(1.0, 0.93, 0.78).multiplyScalar(2.6), amb: new THREE.Color(0.22, 0.36, 0.70).multiplyScalar(0.5), cloud: new THREE.Color(1, 1, 1) };
const SET = { top: new THREE.Color('#15133f'), mid: new THREE.Color('#6c2a4e'), hor: new THREE.Color('#c85f2a'), sun: new THREE.Vector3(-0.8, 0.12, 0.55).normalize(),
  sunC: new THREE.Color(1.0, 0.5, 0.24).multiplyScalar(2.3), amb: new THREE.Color(0.40, 0.24, 0.42).multiplyScalar(0.45), cloud: new THREE.Color(0.9, 0.6, 0.55) };
// étape « heure dorée » entre les deux : le haut reste bleu, l'horizon se réchauffe (pas de passage par le gris)
const GOLD = { top: new THREE.Color('#0d2a78'), mid: new THREE.Color('#4559a8'), hor: new THREE.Color('#f0a86c'), sun: new THREE.Vector3(-0.7, 0.35, 0.6).normalize(),
  sunC: new THREE.Color(1.0, 0.75, 0.5).multiplyScalar(2.5), amb: new THREE.Color(0.32, 0.32, 0.56).multiplyScalar(0.48), cloud: new THREE.Color(1.0, 0.9, 0.8) };

const GLSL_NOISE = /* glsl */`
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
`;

// trace de la souris : un petit champ (256×160) peint vu du dessus sur la zone d'herbe.
// Chaque image on y trace le segment parcouru par le curseur, et le champ s'efface doucement :
// l'herbe se couche en continu le long du geste et se relève toute seule, sans à-coups.
const FIELD = { x0: -15, x1: 15, z0: -11.5, z1: 6 };
const fieldRT = new THREE.WebGLRenderTarget(256, 160, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
const U = {
  uTime: { value: 0 },
  uWind: { value: new THREE.Vector2(0.55, -0.25) },
  uField: { value: fieldRT.texture },
  uFieldB: { value: new THREE.Vector4(FIELD.x0, FIELD.z0, 1 / (FIELD.x1 - FIELD.x0), 1 / (FIELD.z1 - FIELD.z0)) },
  uImpact: { value: new THREE.Vector4(0, CREST.z, 99, 0) },
  uLogo: { value: new THREE.Vector4(0, CREST.z, 50, 0) },
  uSun: { value: SUN },
  uHaze: { value: SKY.hor.clone().multiplyScalar(0.9) },
  uSunC: { value: DAY.sunC.clone() }, uAmb: { value: DAY.amb.clone() }, uSet: { value: 0 }, uSnow: { value: 0 },
};

// bascule de chaque brin : vent (rafales qui voyagent), trace de la souris, onde d'atterrissage, place prise par le logo
const GLSL_BEND = /* glsl */`
uniform float uTime; uniform vec2 uWind; uniform sampler2D uField; uniform vec4 uFieldB; uniform vec4 uImpact; uniform vec4 uLogo; uniform vec3 uSun;
${GLSL_NOISE}
vec2 bendAt(vec2 p, float rnd){
  float g = vnoise(p * 0.16 + uTime * vec2(0.42, -0.18));
  float g2 = vnoise(p * 0.8 + uTime * vec2(1.1, -0.5));
  vec2 b = uWind * (0.25 + 1.05 * g * g) + uWind * 0.35 * (g2 - 0.5);
  b += vec2(sin(uTime * 2.1 + rnd * 31.0), cos(uTime * 1.7 + rnd * 17.0)) * 0.03;
  vec2 fuv = (p - uFieldB.xy) * uFieldB.zw;
  if (fuv.x > 0.0 && fuv.x < 1.0 && fuv.y > 0.0 && fuv.y < 1.0) {
    float f = texture2D(uField, fuv).r;
    if (f > 0.002) {
      vec2 e = vec2(2.5 / 256.0, 2.5 / 160.0);
      vec2 g = vec2(texture2D(uField, fuv + vec2(e.x, 0.0)).r - texture2D(uField, fuv - vec2(e.x, 0.0)).r,
                    texture2D(uField, fuv + vec2(0.0, e.y)).r - texture2D(uField, fuv - vec2(0.0, e.y)).r);
      float gl = length(g);
      vec2 dir = gl > 0.004 ? -g / gl : normalize(uWind);
      f = f * f * (3.0 - 2.0 * f);
      b += dir * f * 1.75;
    }
  }
  vec2 di = p - uImpact.xy; float ri = length(di); float a = uImpact.z;
  float ring = exp(-pow((ri - a * 6.0) * 1.3, 2.0)) * exp(-a * 1.0);
  float core = exp(-ri * ri * 0.7) * exp(-a * 1.4);
  b += di / (ri + 0.01) * (ring * 1.5 + core * 1.4) * uImpact.w;
  vec2 dl = p - uLogo.xy; vec2 q = vec2(dl.x / 1.0, dl.y / 0.45);
  float fl = exp(-dot(q, q) * 1.5) * uLogo.w;
  b += normalize(vec2(dl.x * 0.4, dl.y) + 1e-4) * fl * 1.5;
  return b;
}
// ombre du logo au sol : elle se resserre et fonce quand il s'approche
// ombres des nuages qui glissent sur la colline
float cloudShade(vec3 wp){
  float n = vnoise(wp.xz * 0.06 + uTime * vec2(0.05, -0.02)) * 0.65 + vnoise(wp.xz * 0.15 + uTime * vec2(0.08, -0.03)) * 0.35;
  return smoothstep(0.5, 0.78, n) * 0.55;
}
float logoShadow(vec3 wp){
  vec2 c = uLogo.xy - uSun.xz / max(uSun.y, 0.45) * (uLogo.z + 0.8);
  vec2 d = (wp.xz - c) / vec2(0.95 + uLogo.z * 0.15, 0.55 + uLogo.z * 0.12);
  float pres = smoothstep(7.0, 0.0, uLogo.z);
  return exp(-dot(d, d) * 1.6) * pres * 0.85;
}
`;

/* herbe : un brin = 5 segments, 11 sommets, instancié */
const BLADES = MOBILE ? 48000 : 130000;
const camHero = new THREE.Vector3(0, groundY(0, 3.4) + 1.85, 3.4);
function buildGrass() {
  const SEG = 5;
  const pos = [], idx = [];
  for (let i = 0; i < SEG; i++) { const t = i / SEG; pos.push(-1, t, 0, 1, t, 0); }
  pos.push(0, 1, 0);
  for (let i = 0; i < SEG - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  idx.push((SEG - 1) * 2, (SEG - 1) * 2 + 1, SEG * 2);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('aBlade', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const iPos = new Float32Array(BLADES * 3), iData = new Float32Array(BLADES * 4);
  // zone visible depuis la caméra : un coin qui s'ouvre vers la crête (rejet dans le rectangle englobant)
  const z0 = camHero.z - 0.2, z1 = HILL.cz - 4.5, slope = 0.82, w0 = 1.2;
  let n = 0;
  while (n < BLADES) {
    const z = z1 + (z0 - z1) * Math.random();
    const half = (camHero.z - z) * slope + w0;
    const x = (Math.random() * 2 - 1) * ((camHero.z - z1) * slope + w0);
    if (Math.abs(x) > half) continue;
    const near = THREE.MathUtils.clamp((camHero.z - z) / 3, 0, 1);
    iPos[n * 3] = x; iPos[n * 3 + 1] = groundY(x, z) - 0.02; iPos[n * 3 + 2] = z;
    const dl = Math.hypot(x / 1.6, (z - HILL.cz - 0.15) / 1.1);
    const tall = (0.32 + Math.random() * 0.34 + 0.12 * Math.sin(x * 0.7) * Math.cos(z * 0.5)) * (0.45 + 0.55 * THREE.MathUtils.smoothstep(dl, 0.6, 2.6));
    iData[n * 4] = Math.random() * Math.PI;
    iData[n * 4 + 1] = tall;
    iData[n * 4 + 2] = (0.026 + Math.random() * 0.022) * (0.75 + 0.25 * near) * (1 + Math.max(0, camHero.z - z - 3) * 0.045);
    iData[n * 4 + 3] = Math.random();
    n++;
  }
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 3));
  g.setAttribute('iData', new THREE.InstancedBufferAttribute(iData, 4));
  g.instanceCount = BLADES;
  const m = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      ${GLSL_BEND}
      attribute vec3 aBlade; attribute vec3 iPos; attribute vec4 iData;
      varying float vT; varying vec3 vN; varying vec3 vW; varying float vRand; varying float vShadow; varying float vPatch; varying float vCloud;
      void main(){
        float ang = iData.x, h = iData.y, w = iData.z, rnd = iData.w, t = aBlade.y;
        vec2 W2 = vec2(cos(ang), sin(ang));
        vec2 lean = vec2(cos(rnd * 40.0), sin(rnd * 40.0)) * 0.28;
        vec2 b = bendAt(iPos.xz, rnd) + lean;
        float L = length(b); float th = clamp(L, 0.001, 1.5); vec2 dir = b / max(L, 1e-4);
        float horiz = (1.0 - cos(th * t)) / th * h, vert = sin(th * t) / th * h;
        float taper = 1.0 - pow(t, 1.7);
        vec3 Wv = vec3(W2.x, 0.0, W2.y);
        vec3 p = iPos + Wv * aBlade.x * w * 0.5 * taper + vec3(dir.x * horiz, vert, dir.y * horiz);
        vec3 tg = normalize(vec3(dir.x * sin(th * t), cos(th * t), dir.y * sin(th * t)));
        vec3 N = normalize(cross(Wv, tg));
        vN = normalize(N + Wv * aBlade.x * 0.5);
        vT = t; vW = p; vRand = rnd;
        vShadow = logoShadow(p);
        vCloud = cloudShade(iPos);
        vPatch = vnoise(iPos.xz * 0.45) * 0.6 + vnoise(iPos.xz * 1.7) * 0.4;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSun; uniform vec3 uHaze; uniform vec3 uSunC, uAmb; uniform float uSnow;
      varying float vT; varying vec3 vN; varying vec3 vW; varying float vRand; varying float vShadow; varying float vPatch; varying float vCloud;
      void main(){
        vec3 V = normalize(cameraPosition - vW);
        vec3 N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
        vec3 base = vec3(0.005, 0.015, 0.004), mid = vec3(0.026, 0.08, 0.012), tip = vec3(0.13, 0.28, 0.04);
        vec3 col = mix(base, mid, smoothstep(0.0, 0.45, vT));
        col = mix(col, tip, smoothstep(0.35, 1.0, vT));
        col *= 0.72 + 0.5 * vRand;
        col = mix(col, vec3(0.42, 0.40, 0.10) * (0.4 + vT), step(0.95, vRand) * 0.6);
        col *= mix(0.72, 1.18, vPatch);
        // la neige posée : par plaques d'abord, puis partout ; elle tient sur le haut des brins
        float sn = clamp(uSnow * 1.7 - (1.0 - vPatch) * 0.75, 0.0, 1.0) * smoothstep(0.42, 0.8, vT + (vRand - 0.5) * 0.35);
        float diff = max(dot(N, uSun), 0.0) * 0.7 + 0.3;
        float trans = pow(max(dot(-V, uSun), 0.0), 3.0) * vT;
        float spec = pow(max(dot(reflect(-uSun, N), V), 0.0), 20.0) * 0.12 * vT;
        float ao = mix(0.22, 1.0, pow(vT, 0.75));
        float sh = (1.0 - vShadow) * (1.0 - vCloud);
        vec3 sunC = uSunC, skyC = uAmb;
        vec3 c = col * (sunC * diff * sh + skyC) * ao + col * trans * vec3(1.0, 1.0, 0.45) * 1.6 * sh + spec * sunC * sh;
        // neige éclairée à part : blanc bleuté à l’ombre, à peine rosé au soleil (sinon elle tourne à la paille)
        vec3 snowC = mix(vec3(0.42, 0.46, 0.74), vec3(1.05, 0.93, 0.96), clamp(diff * 0.75 + (vT - 0.5) * 0.5 + (vRand - 0.5) * 0.3, 0.0, 1.0)) * (1.0 - vShadow * 0.5);
        c = mix(c, snowC, sn * 0.95);
        float dist = length(cameraPosition - vW);
        c = mix(c, uHaze, smoothstep(12.0, 40.0, dist) * 0.15);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}

/* fleurs jaunes et blanches, piquées dans l'herbe, qui suivent le même vent */
const FLOWERS = MOBILE ? 900 : 2600;
function buildFlowers() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const iPos = new Float32Array(FLOWERS * 3), iData = new Float32Array(FLOWERS * 4);
  let n = 0;
  while (n < FLOWERS) {
    const z = HILL.cz - 3.5 + Math.random() * (camHero.z - 0.6 - HILL.cz + 3.5);
    const x = (Math.random() * 2 - 1) * ((camHero.z - z) * 0.82 + 1);
    // en touffes : on garde surtout là où un bruit est haut
    const k = 0.5 + 0.5 * Math.sin(x * 1.9 + Math.sin(z * 1.3) * 2) * Math.cos(z * 2.2 + x * 0.4);
    if (Math.random() > k * k) continue;
    iPos[n * 3] = x; iPos[n * 3 + 1] = groundY(x, z); iPos[n * 3 + 2] = z;
    iData[n * 4] = Math.random() < 0.8 ? 0 : 1;
    iData[n * 4 + 1] = 0.28 + Math.random() * 0.3;
    iData[n * 4 + 2] = 0.016 + Math.random() * 0.012;
    iData[n * 4 + 3] = Math.random();
    n++;
  }
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 3));
  g.setAttribute('iData', new THREE.InstancedBufferAttribute(iData, 4));
  g.instanceCount = FLOWERS;
  const m = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */`
      ${GLSL_BEND}
      attribute vec3 iPos; attribute vec4 iData;
      varying vec2 vUv; varying float vKind; varying float vShadow; varying float vRot;
      void main(){
        float h = iData.y, s = iData.z, rnd = iData.w;
        vec2 b = bendAt(iPos.xz, rnd) * 0.8 + vec2(cos(rnd * 40.0), sin(rnd * 40.0)) * 0.15;
        float L = length(b); float th = clamp(L, 0.001, 1.4); vec2 dir = b / max(L, 1e-4);
        vec3 head = iPos + vec3(dir.x * (1.0 - cos(th)) / th * h, sin(th) / th * h, dir.y * (1.0 - cos(th)) / th * h);
        vec4 mv = viewMatrix * vec4(head, 1.0);
        mv.xy += position.xy * s;
        vUv = position.xy; vKind = iData.x; vRot = rnd * 6.28; vShadow = logoShadow(head);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv; varying float vKind; varying float vShadow; varying float vRot; uniform float uSnow;
      void main(){
        float r = length(vUv), a = atan(vUv.y, vUv.x) + vRot;
        float petal = 0.62 + 0.3 * cos(a * 5.0);
        if (r > petal) discard;
        vec3 c = mix(vec3(1.0, 0.72, 0.05), vec3(1.0, 0.97, 0.9), vKind);
        c *= 0.75 + 0.45 * (1.0 - r);
        c = mix(c, vec3(0.95, 0.45, 0.02), smoothstep(0.24, 0.1, r));
        c *= 1.0 - vShadow * 0.7;
        c = mix(c, vec3(0.62, 0.58, 0.7), uSnow * 0.55 * smoothstep(0.2, 0.6, r));
        gl_FragColor = vec4(c * 1.1, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}

/* sol sous l'herbe, et pentes lointaines (plus de brins là-bas : une texture d'herbe tramée suffit) */
function buildGround() {
  const g = new THREE.SphereGeometry(HILL.R, MOBILE ? 96 : 160, 64, 0, Math.PI * 2, 0, Math.PI * 0.42);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) + HILL.cz;
    p.setXYZ(i, x, groundY(x, z) - 0.03, z);
  }
  g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */`
      varying vec3 vW; varying vec3 vN;
      void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSun; uniform vec3 uHaze; uniform vec4 uLogo; uniform float uTime, uSnow; uniform vec3 uSunC, uAmb;
      ${GLSL_NOISE}
      varying vec3 vW; varying vec3 vN;
      void main(){
        float n = vnoise(vW.xz * 0.45) * 0.5 + vnoise(vW.xz * 3.0) * 0.3 + vnoise(vW.xz * 18.0) * 0.2;
        float strands = vnoise(vec2(vW.x * 60.0, vW.z * 9.0));
        vec3 col = mix(vec3(0.008, 0.03, 0.005), vec3(0.06, 0.16, 0.018), n * 0.7 + strands * 0.3);
        float dist = length(cameraPosition - vW);
        // loin de la zone d'herbe, le sol prend la teinte des pointes
        col = mix(col, vec3(0.11, 0.27, 0.025) * (0.7 + 0.5 * n), smoothstep(10.0, 18.0, dist));
        col = mix(col, vec3(0.62, 0.66, 0.78), clamp(uSnow * 1.7 - (1.0 - n) * 0.8, 0.0, 1.0) * 0.75);
        float diff = max(dot(normalize(vN), uSun), 0.0) * 0.8 + 0.2;
        vec3 c = col * (uSunC * 0.92 * diff + uAmb);
        float cs = vnoise(vW.xz * 0.06 + uTime * vec2(0.05, -0.02)) * 0.65 + vnoise(vW.xz * 0.15 + uTime * vec2(0.08, -0.03)) * 0.35;
        c *= 1.0 - smoothstep(0.5, 0.78, cs) * 0.4;
        c = mix(c, uHaze, smoothstep(14.0, 50.0, dist) * 0.3);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  return mesh;
}

/* ---------------------------------------------------------------- le ciel */
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uTop: { value: SKY.top }, uMid: { value: SKY.mid }, uHor: { value: SKY.hor }, uSun: U.uSun, uSet: U.uSet, uSpace: { value: 0 } },
  side: THREE.BackSide, depthWrite: false, toneMapped: false,
  vertexShader: /* glsl */`varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: /* glsl */`
    uniform vec3 uTop, uMid, uHor, uSun; uniform float uSet, uSpace; varying vec3 vD;
    void main(){
      vec3 d = normalize(vD);
      vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.32, d.y));
      c = mix(c, uTop, smoothstep(0.25, 0.95, d.y));
      c = mix(c, uHor * 1.02, smoothstep(0.0, -0.3, d.y));
      float s = max(dot(d, uSun), 0.0);
      c += mix(vec3(1.0, 0.95, 0.85), vec3(1.0, 0.62, 0.3), uSet) * (pow(s, mix(600.0, 260.0, uSet)) * 2.0 + pow(s, mix(14.0, 5.0, uSet)) * mix(0.18, 0.55, uSet)) * (1.0 - uSpace * 0.9);
      // l'espace : presque noir, un fin liseré bleu-violet au ras de l'horizon (la Terre est en bas)
      vec3 sp = mix(vec3(0.004, 0.006, 0.018), vec3(0.012, 0.008, 0.03), smoothstep(-0.2, 0.6, d.y));
      sp += vec3(0.10, 0.16, 0.42) * exp(-abs(d.y + 0.05) * 9.0) * 0.55 + vec3(0.30, 0.12, 0.30) * exp(-abs(d.y + 0.02) * 30.0) * 0.25;
      // passage par un violet rosé (comme un crépuscule) au lieu d'un mélange terne orange + nuit
      c = mix(c, c * 0.45 + vec3(0.20, 0.09, 0.26), smoothstep(0.0, 0.45, uSpace));
      c = mix(c, sp, smoothstep(0.25, 1.0, uSpace));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), skyMat);
sky.renderOrder = -10; sky.frustumCulled = false;
scene.add(sky);

/* nuages peints au chargement dans un canvas : peu de détail, haut éclairé crème, bas bleuté */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function noise2(seed) {
  const R = rng(seed), P = new Float32Array(256 * 256); for (let i = 0; i < P.length; i++) P[i] = R();
  const h = (x, y) => P[((y & 255) << 8) | (x & 255)];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
}
function cloudTexture(seed) {
  // densité = somme de bouffées gaussiennes déformées par un bruit ; lumière = la densité baisse vers le haut
  const W = 448, H = 224, R = rng(seed), N = noise2(seed * 7 + 1);
  const puffs = []; const np = 14 + Math.floor(R() * 10);
  for (let i = 0; i < np; i++) {
    const x = 0.16 + 0.68 * R(); const edge = 1.1 - Math.abs(x - 0.5) * 1.6;
    const r = (0.05 + 0.09 * R()) * edge;
    puffs.push([x, 0.68 - r * (0.6 + 1.4 * R()) * edge - 0.08 * R() * edge, r]);
  }
  const den = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    const wu = u + (N(u * 6, v * 6) - 0.5) * 0.05, wv = v + (N(u * 6 + 9, v * 6) - 0.5) * 0.05;
    let d = 0;
    for (const [bx, by, br] of puffs) { const dx = (wu - bx) * 2, dy = wv - by; d += Math.exp(-(dx * dx + dy * dy) / (br * br)); }
    if (v > 0.66) d *= Math.max(0, 1 - (v - 0.66) * 9);
    den[y * W + x] = d;
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); const img = g.createImageData(W, H); const D = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = den[y * W + x], up = den[Math.max(0, y - 8) * W + x];
    const a = Math.min(1, Math.max(0, (d - 0.35) / 0.55));
    const lit = Math.min(1, Math.max(0, 0.72 + (d - up) * 0.9 - (y / H) * 0.35));
    const i = (y * W + x) * 4;
    D[i] = 150 + 105 * lit; D[i + 1] = 170 + 82 * lit; D[i + 2] = 215 + 32 * lit; D[i + 3] = a * 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const cloudTex = [];
for (let k = 1; k <= 4; k++) { await nextFrame(); cloudTex.push(cloudTexture(k)); setLoad(0.08 + k * 0.07); }
const clouds = [];
let zone = 'hero';
function cloud(x, y, z, w, k, fade = 6) {
  const m = new THREE.SpriteMaterial({ map: cloudTex[k % 4], transparent: true, depthWrite: false, toneMapped: false, fog: false });
  const s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.set(w, w * 0.5, 1); s.userData.fade = fade; s.userData.zone = zone;
  scene.add(s); clouds.push(s); return s;
}
{ const R = rng(42);
  // autour de la colline
  cloud(60, 26, -120, 95, 0); cloud(-85, 10, -160, 80, 1); cloud(-46, -6, -70, 44, 2); cloud(110, -2, -170, 70, 3); cloud(-20, 52, -190, 60, 1);
  // la mer de nuages sous la colline
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; cloud(Math.cos(a) * 120, -32 + R() * 6, Math.sin(a) * 120 - 20, 90 + R() * 50, i); }
  zone = 'ascent';
  // traversée pendant la montée
  for (let i = 0; i < 16; i++) { const z = 10 + R() * 55, x = (R() < 0.5 ? -1 : 1) * (6 + R() * 14); cloud(x, 14 + R() * 30, z, 16 + R() * 18, i); }
  zone = 'floor';
  // mer de nuages juste avant les projets : une nappe épaisse qu'on traverse en montant (plus de trou au-dessus
  // de la colline) et qui sert de plancher aux projets vus d'en haut
  for (let n = 0, i = 0; n < 100 && i < 900; i++) { const x = (R() - 0.5) * 150, z = 90 - R() * 150, w = 30 + R() * 34;
    cloud(x, 50.5 + R() * 2.5, z, w, n++, 7); }
  // le cœur de la nappe, serré sur le trajet de la caméra : c'est lui qu'on voit défiler
  for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 26, z = 40 - R() * 46, w = 12 + R() * 16;
    cloud(x, 45.5 + R() * 6, z, w, i, 3.5); }
}

// la mer de nuages, en vrai : deux nappes pleines (dessus bosselé et éclairé, dessous plus sombre) qui
// cachent entièrement le ciel ; les nuages peints s'y ajoutent pour le relief. Au passage, le voile blanc
// couvre l'écran pendant qu'on est dedans.
const DECK = [46.6, 49.4];
const deckU = { uLit: { value: new THREE.Color(1, 1, 1) }, uHaze: U.uHaze, uSun: U.uSun, uA: { value: 1 }, uCamP: { value: new THREE.Vector3() }, uTime: U.uTime };
// relief de cumulus partagé par les deux nappes : bosses rondes (valeur absolue du bruit), plis entre elles
const DECK_H = GLSL_NOISE + `
  float billow(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * abs(vnoise(p) * 2.0 - 1.0); p = p * 2.03 + 3.1; a *= 0.5; } return s; }
  float fbm3(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++){ s += a * vnoise(p); p = p * 2.1 + 1.7; a *= 0.5; } return s; }
  // 0..1 : grosses bosses, sur lesquelles poussent des bosses plus petites
  float deckH(vec2 xz){
    vec2 p = xz * 0.022; p += vec2(fbm3(p * 0.5), fbm3(p * 0.5 + 7.3)) * 1.6;
    float big = billow(p), small = billow(p * 3.1 + 11.0), tiny = billow(p * 7.3 + 4.0);
    return clamp(big * 0.75 + small * 0.42 + tiny * 0.16 - 0.16, 0.0, 1.0);
  }`;
const deckMat = new THREE.ShaderMaterial({
  uniforms: deckU, side: THREE.DoubleSide, transparent: true, depthWrite: true, toneMapped: false, fog: false,
  vertexShader: DECK_H + `
    uniform vec3 uCamP; uniform float uAmp; varying vec3 vW, vN; varying float vH;
    float disp(vec2 xz, float far){ float h = deckH(xz); return uAmp * pow(h, 1.4) * (1.0 - far * 0.35); }
    void main(){
      vec4 w = modelMatrix * vec4(position, 1.0);
      float far = smoothstep(150.0, 600.0, distance(w.xz, uCamP.xz));
      float h0 = disp(w.xz, far), e = 1.0;
      vec3 n = normalize(vec3(-(disp(w.xz + vec2(e, 0.0), far) - h0) / e, sign(uAmp), -(disp(w.xz + vec2(0.0, e), far) - h0) / e));
      w.y += h0; vW = w.xyz; vN = n * sign(uAmp); vH = deckH(w.xz);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: GLSL_NOISE + `
    uniform vec3 uLit, uHaze, uCamP, uSun; uniform float uA, uAmp; varying vec3 vW, vN; varying float vH;
    void main(){
      float d = distance(vW.xz, uCamP.xz);
      // grain fin (petites boules de vapeur), seulement de près
      vec2 q = vW.xz * 0.35; float g = vnoise(q) * 0.5 + vnoise(q * 2.3 + 4.1) * 0.3 + vnoise(q * 5.1) * 0.2;
      float near = 1.0 - smoothstep(30.0, 160.0, d);
      vec3 N = normalize(vN + vec3(g - 0.5, 0.0, vnoise(q + 9.0) - 0.5) * 0.6 * near);
      vec3 L = normalize(uSun + vec3(0.0, 0.35, 0.0));
      vec3 col;
      if (uAmp > 0.0) {
        // dessus : côté soleil blanc, côté opposé et creux lavande
        float lit = clamp(dot(N, L) * 0.75 + 0.3, 0.0, 1.0);
        float cav = smoothstep(0.05, 0.6, vH);                 // fond des plis : à l'ombre
        vec3 shadow = uLit * vec3(0.46, 0.48, 0.68), light = uLit * 1.1;
        col = mix(shadow, light, clamp(lit * (0.35 + 0.65 * cav) + 0.05, 0.0, 1.0));
        col += uLit * pow(clamp(dot(N, L), 0.0, 1.0), 6.0) * 0.1;
        col *= 0.93 + g * 0.14 * near;
      } else {
        // dessous : base bosselée, gris bleuté, plus claire où la nappe est mince
        float lump = clamp(0.5 + dot(N.xz, vec2(0.6, 0.4)) * 2.6, 0.0, 1.0);
        col = uLit * mix(vec3(0.30, 0.32, 0.46), vec3(0.86, 0.85, 0.94), clamp((1.0 - vH) * 0.5 + lump * 0.6 - 0.1, 0.0, 1.0));
        col *= 0.92 + g * 0.16 * near;
      }
      col = mix(col, uHaze, smoothstep(200.0, 650.0, d) * 0.5);
      float a = uA * (1.0 - smoothstep(560.0, 690.0, d));
      if (a < 0.01) discard;
      gl_FragColor = vec4(col, a);
      #include <colorspace_fragment>
    }`,
});
const DECK_CELL = 4;
const decks = DECK.map((y, i) => { const mat = deckMat.clone(); mat.uniforms = { ...deckU, uAmp: { value: i ? 9.0 : -6.0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 350, 350), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = -1; m.frustumCulled = false; scene.add(m); return m; });

/* ---------------------------------------------------------------- éclairage et reflets */
const sunLight = new THREE.DirectionalLight(0xfff2dc, 3.1);
sunLight.position.copy(SUN).multiplyScalar(12).add(CREST);
sunLight.target.position.copy(CREST);

sunLight.shadow.mapSize.set(1024, 1024);
Object.assign(sunLight.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 30 });
sunLight.shadow.bias = -0.0005; sunLight.shadow.normalBias = 0.02;
scene.add(sunLight, sunLight.target);
const hemi = new THREE.HemisphereLight(0x9cc7ff, 0x3a6a1a, 0.5); scene.add(hemi);
const HEMI_GROUND = new THREE.Color(0x3a6a1a), HEMI_GROUND_SPACE = new THREE.Color(0x10142e);
const HEMI_DAY = new THREE.Color(0x9cc7ff), HEMI_SET = new THREE.Color(0xd89ab8), LIGHT_DAY = new THREE.Color(0xfff2dc), LIGHT_SET = new THREE.Color(0xffa060);

// environnement : le même ciel + un sol vert, filtré une fois pour le jour et une fois pour le coucher
const LOOK = {};
function look(k) { // jour → heure dorée → coucher
  const [A, B, t] = k < 0.5 ? [DAY, GOLD, k * 2] : [GOLD, SET, k * 2 - 1];
  for (const key of ['top', 'mid', 'hor', 'sunC', 'amb', 'cloud']) (LOOK[key] ||= new THREE.Color()).lerpColors(A[key], B[key], t);
  (LOOK.sun ||= new THREE.Vector3()).lerpVectors(A.sun, B.sun, t).normalize();
  return LOOK;
}
function setLook(k) {
  const L = look(k);
  SKY.top.copy(L.top); SKY.mid.copy(L.mid); SKY.hor.copy(L.hor);
  SUN.copy(L.sun);
  U.uSunC.value.copy(L.sunC); U.uAmb.value.copy(L.amb);
  U.uHaze.value.copy(SKY.hor).multiplyScalar(0.9); U.uSet.value = k;
}
let envDay, envSet, envSpace;
{
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat));
  const gr = new THREE.Mesh(new THREE.CircleGeometry(100, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.09, 0.1, 0.08) })); // sol neutre : pas de liseré vert sur la laque
  gr.rotation.x = -Math.PI / 2; gr.position.y = -2; env.add(gr);
  const sunM = new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 27, 22) });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 8), sunM); env.add(sun);
  // grande boîte à lumière douce, haute et devant : la face avant du logo garde un reflet blanc au lieu d'un gris plat
  const soft = new THREE.Mesh(new THREE.PlaneGeometry(70, 34), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 2.0, 1.95), side: THREE.DoubleSide }));
  soft.position.set(-15, 38, 75); soft.lookAt(0, 0, 0); env.add(soft);
  const pm = new THREE.PMREMGenerator(renderer);
  setLook(0); sun.position.copy(SUN).multiplyScalar(80);
  envDay = pm.fromScene(env, 0.03).texture;
  setLook(1); sun.position.copy(SUN).multiplyScalar(80); sunM.color.setRGB(30, 15, 6); gr.material.color.setRGB(0.08, 0.07, 0.07); soft.material.color.setRGB(1.6, 1.3, 1.15);
  envSet = pm.fromScene(env, 0.03).texture;
  // l'espace : plus de sol vert (sinon la laque garde des reflets d'herbe), un sol bleu nuit et la lumière du soleil
  soft.material.color.setRGB(0.7, 0.72, 0.8); setLook(0.3); skyMat.uniforms.uSpace.value = 1; gr.material.color.setRGB(0.02, 0.03, 0.08); sunM.color.setRGB(26, 25, 24); sun.position.copy(SUN).multiplyScalar(80);
  const rim = new THREE.Mesh(new THREE.PlaneGeometry(60, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.55, 0.9), side: THREE.DoubleSide }));
  rim.position.set(0, 10, -80); env.add(rim);
  envSpace = pm.fromScene(env, 0.03).texture;
  skyMat.uniforms.uSpace.value = 0;
  setLook(0);
  scene.environment = envDay;
  pm.dispose();
}

/* ---------------------------------------------------------------- le logo, extrudé depuis le SVG d'Obtura */
const LOGO_D = 'M44.05,60.02C45.91,59.69 48.38,58.56 51.04,56.82C56.51,53.24 59.91,49.03 61.37,44.05C62.34,40.72 62.28,37.30 61.20,34.38C59.76,30.49 56.86,27.94 52.92,27.11C52.43,27.01 51.94,26.98 50.80,26.98C49.51,26.98 49.20,27.00 48.53,27.15C45.71,27.78 42.74,29.64 40.41,32.24C39.41,33.36 38.41,34.71 36.57,37.47C33.80,41.62 32.93,42.77 31.30,44.40C30.72,44.98 29.95,45.67 29.59,45.94C27.92,47.18 25.94,48.04 23.85,48.44C22.80,48.63 20.15,48.61 19.17,48.39C17.00,47.91 15.41,47.05 14.04,45.63C12.81,44.36 12.07,42.98 11.66,41.23C11.53,40.65 11.50,40.30 11.50,39.26C11.50,37.31 11.80,36.11 12.76,34.20C13.31,33.09 13.87,32.24 14.67,31.27C15.22,30.61 16.62,29.24 17.37,28.62C21.22,25.43 26.52,23.44 32.17,23.06C34.43,22.91 36.33,23.10 39.30,23.77C40.09,23.95 41.01,24.14 41.34,24.19C42.13,24.31 43.68,24.31 44.28,24.19C46.64,23.75 48.40,22.31 49.39,20.03C49.79,19.10 49.95,18.39 49.99,17.26C50.08,15.09 49.52,13.26 48.17,11.23C47.51,10.24 46.06,8.73 45.03,7.95C42.30,5.90 38.86,4.57 34.94,4.04C33.58,3.85 30.19,3.85 28.87,4.04C25.86,4.46 23.29,5.24 20.80,6.51C13.66,10.12 7.60,17.46 4.12,26.70C2.22,31.74 1.57,36.83 2.29,41.05C2.95,44.85 4.64,48.53 7.24,51.80C7.85,52.57 9.79,54.49 10.56,55.09C12.55,56.63 14.51,57.58 16.67,58.07C17.36,58.22 17.63,58.24 19.12,58.24C20.94,58.23 21.48,58.16 22.85,57.76C25.76,56.90 28.25,55.21 30.58,52.51C31.69,51.22 32.58,49.92 34.24,47.19C35.17,45.66 36.54,43.55 37.12,42.77C37.76,41.90 38.86,40.72 39.52,40.18C41.67,38.43 44.18,38.23 45.73,39.68C47.12,40.97 47.31,43.13 46.23,45.36C45.60,46.64 45.10,47.26 42.83,49.53C40.74,51.63 39.93,52.56 39.31,53.64C38.48,55.07 38.21,56.45 38.54,57.62C39.10,59.65 41.14,60.53 44.05,60.02Z';
const LOGO_SIZE = 2.2; // mètres de large
function buildLogo() {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="${LOGO_D}"/></svg>`);
  const shapes = [];
  for (const p of data.paths) for (const s of SVGLoader.createShapes(p)) {
    const pts = s.extractPoints(28);
    const sh = new THREE.Shape(pts.shape.map(v => new THREE.Vector2(v.x - 32, 32 - v.y)));
    sh.holes = pts.holes.map(h => new THREE.Path(h.map(v => new THREE.Vector2(v.x - 32, 32 - v.y))));
    shapes.push(sh);
  }
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: 9, bevelEnabled: true, bevelThickness: 3.2, bevelSize: 2.4, bevelSegments: MOBILE ? 5 : 8, curveSegments: 1 });
  geo.center();
  geo.scale(LOGO_SIZE / 62, LOGO_SIZE / 62, LOGO_SIZE / 62);
  geo.computeVertexNormals();
  // deux matières : les faces en laque blanche, les arêtes polies (la lumière vit sur les arêtes)
  const face = new THREE.MeshPhysicalMaterial({ color: 0xf5f3ef, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color(0xdfe8ff), envMapIntensity: 1.35 });
  const edge = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.25 });
  const mesh = new THREE.Mesh(geo, [face, edge]);
  geo.computeBoundingBox();
  const pivot = new THREE.Group(); pivot.add(mesh);
  pivot.userData.half = (geo.boundingBox.max.y - geo.boundingBox.min.y) / 2;
  return pivot;
}

const grass = buildGrass(), flowers = buildFlowers(), ground = buildGround(), logo = buildLogo();
scene.add(ground, grass, flowers, logo);

// carrés de verre bleuté en 3D au-dessus de la colline (d'après la capture Fairweather) : de petites dalles
// épaisses aux bords arrondis qui flottent et tournent doucement ; elles restent en bas quand la caméra monte
function roundSq(sz, r) {
  const s = new THREE.Shape(), h = sz / 2;
  s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
}
const groundGlass = new THREE.Group(); scene.add(groundGlass);
const ggMat = new THREE.MeshPhysicalMaterial({ color: 0xbcdcff, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 1.4 });
const ggLine = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
[[-2.4, 1.9, -5, 0.7], [-1.9, 3.3, -7.5, 0.45], [3.1, 1.7, -4, 0.62], [2.5, 3.3, -8, 0.5], [-3.7, 0.95, -3, 0.34], [4.9, 2.7, -9.5, 0.95], [1.4, 0.55, -1.6, 0.24]].forEach(([x, y, z, sz], i) => {
  const s = roundSq(sz, sz * 0.12), d = sz * 0.22;
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: sz * 0.03, bevelSize: sz * 0.03, bevelSegments: 2, curveSegments: 4 });
  geo.translate(0, 0, -d / 2);
  const m = new THREE.Mesh(geo, ggMat);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), ggLine);
  const g = new THREE.Group(); g.add(m, e); g.position.set(x, y, z);
  g.userData = { y0: y, ph: i * 1.9, rx: 0.25 + (i % 3) * 0.15, ry: -0.5 + (i % 4) * 0.3 };
  groundGlass.add(g);
});
function groundGlassFrame(t, low) {
  groundGlass.visible = low;
  if (!low) return;
  groundGlass.children.forEach(g => { const u = g.userData;
    g.position.y = u.y0 + Math.sin(t * 0.6 + u.ph) * 0.09;
    g.rotation.set(u.rx + Math.sin(t * 0.35 + u.ph) * 0.12, u.ry + Math.sin(t * 0.28 + u.ph * 1.3) * 0.2, Math.sin(t * 0.3 + u.ph) * 0.06); });
}
const LOGO_REST = new THREE.Vector3(0.05, CREST.y + logo.userData.half - 0.06, HILL.cz + 0.15);
const REST_ROT = new THREE.Euler(-0.05, -0.34, 0.03);

const mix = (a, b, t) => a + (b - a) * t;

/* ---------------------------------------------------------------- projets */
const PROJECTS = [ // une sélection : tous les projets sont dans la galerie (bouton Projets)
  ['Noa Ellsworth', 'Portrait en points, portfolio', 'noa', 'https://gabyaillet.github.io/port/point/'],
  ['Blendy', 'Smoothies, site vitrine', 'blendy2', 'https://gabyaillet.github.io/port/smootie/'],
  ['Morello House', 'Chocolatier, site vitrine', 'morello2', 'https://gabyaillet.github.io/port/chocolat/'],
  ['VANTA R', 'Voiture de sport, configurateur', 'vantar2', 'https://gabyaillet.github.io/port/voiture/'],
  ['PHOSPHOR', 'Outils créatifs, site vitrine', 'phosphor2', 'https://gabyaillet.github.io/port/jeu/'],
];
const NP = PROJECTS.length;
const SKY_Y = 60, CARD_W = 3.3, CARD_H = CARD_W * 538 / 1024, SPACING = 7.5, CARD_X = 1.75;
const cardX = i => (i % 2 ? 1 : -1) * CARD_X;
let Z0 = 57; // recalculé au redimensionnement : la dernière carte finit au-dessus de la colline
const cardZ = f => Z0 - f * SPACING;
const cardY = i => SKY_Y + 0.28 * Math.sin(i * 2.1);
const cards = [];
const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H, 32, 16);
const texLoader = new THREE.TextureLoader();
PROJECTS.forEach((p, i) => {
  const m = new THREE.ShaderMaterial({
    transparent: true, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { map: { value: null }, uHas: { value: 0 }, uOpacity: { value: 1 }, uBend: { value: 0 }, uHover: { value: 0 }, uSize: { value: new THREE.Vector2(CARD_W, CARD_H) } },
    vertexShader: /* glsl */`
      uniform float uBend, uHover; varying vec2 vUv; varying float vZ;
      void main(){ vUv = uv; vec3 p = position;
        float k = p.x / ${(CARD_W / 2).toFixed(3)};
        p.z += uBend * (k * k - 0.33) * 0.55 + uHover * 0.12;
        vZ = p.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform float uHas, uOpacity, uHover; uniform vec2 uSize; varying vec2 vUv; varying float vZ;
      void main(){
        float r = 0.09;
        vec2 q = abs(vUv - 0.5) * uSize - (uSize * 0.5 - r);
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
        float a = 1.0 - smoothstep(-0.006, 0.006, d);
        vec3 c = uHas > 0.5 ? texture2D(map, vUv).rgb : vec3(0.82, 0.88, 0.97);
        float rim = smoothstep(-0.05, 0.0, d);
        c = mix(c, vec3(1.0), rim * 0.55);
        c += vec3(1.0) * pow(1.0 - abs(vUv.y - 0.15 - vUv.x * 0.3), 18.0) * 0.06;
        c *= 1.0 + uHover * 0.06;
        gl_FragColor = vec4(c, a * uOpacity);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(cardGeo, m);
  mesh.position.set(cardX(i), cardY(i), cardZ(i));
  mesh.rotation.y = -cardX(i) * 0.1;
  mesh.userData = { i, hover: 0 };
  mesh.visible = false;
  scene.add(mesh); cards.push(mesh);
});
function loadCardTextures() {
  let n = 0;
  return Promise.all(PROJECTS.map((p, i) => new Promise(res => texLoader.load(`img/${p[2]}.webp`, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    cards[i].material.uniforms.map.value = t; cards[i].material.uniforms.uHas.value = 1;
    renderer.initTexture(t); // envoyée à la carte graphique maintenant, pas au premier passage
    setLoad(0.4 + (++n / NP) * 0.3); res();
  }, undefined, () => res()))));
}

/* ---------------------------------------------------------------- script de la caméra */
// état = position + tangage (pitch) + lacet (yaw) + roulis, en degrés. Cadrage par la taille, pas par la distance.
const DEG = Math.PI / 180;
let aspect = innerWidth / innerHeight;
let cardDist = 6.2;
function frameSetup() {
  aspect = innerWidth / innerHeight;
  camera.fov = svz.fov = aspect < 0.8 ? 50 : aspect < 1.2 ? 42 : 35;
  camera.aspect = aspect; camera.updateProjectionMatrix();
  const tanH = Math.tan(camera.fov * DEG / 2) * aspect;
  cardDist = Math.max(6.2, (CARD_W * 1.18 / 2) / tanH);
  Z0 = LOGO_REST.z + 5.8 - cardDist + F1 * SPACING;
  cards.forEach((c, i) => c.position.z = cardZ(i));
  buildKeys();
  spaceSetup();
}
const heroPitch = () => Math.atan2(LOGO_REST.y + 1.0 - camHero.y, camHero.z - LOGO_REST.z) / DEG;
const F0 = -0.75, F1 = NP - 1 + 0.4;
function slalom(f) {
  const i0 = Math.floor(f), t = f - i0, s = (1 - Math.cos(Math.PI * t)) / 2;
  const xi = i => cardX(THREE.MathUtils.clamp(i, 0, NP - 1)) * (i < 0 || i > NP - 1 ? 0.6 : 1);
  const yi = i => cardY(THREE.MathUtils.clamp(i, 0, NP - 1));
  const X = xi(i0) + (xi(i0 + 1) - xi(i0)) * s, Y = yi(i0) + (yi(i0 + 1) - yi(i0)) * s;
  const dX = (xi(i0 + 1) - xi(i0)) * Math.PI / 2 * Math.sin(Math.PI * t);
  const z = cardZ(f) + cardDist;
  const x = X * 0.78;
  return { x, y: Y + 0.1, z, pitch: -0.8, yaw: -Math.atan2(X - x, cardDist) / DEG, roll: dX * 0.9 };
}
let KEYS, D0 = new THREE.Vector3(), OFF0 = new THREE.Vector3(0, 1.3, 6.4), OFFH = new THREE.Vector3();
// vise un point : renvoie tangage et lacet (degrés) depuis une position
function aim(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  return { pitch: Math.atan2(dy, Math.hypot(dx, dz)) / DEG, yaw: Math.atan2(-dx, -dz) / DEG };
}
function buildKeys() {
  const H = { x: camHero.x, y: camHero.y, z: camHero.z, pitch: heroPitch(), yaw: 0, roll: 0 };
  const S = slalom(F0), E = slalom(F1);
  D0.set(E.x, SKY_Y + 0.2, E.z - 5.8);
  OFFH.copy(camHero).sub(LOGO_REST);
  const top = new THREE.Vector3(LOGO_REST.x, UP_Y, LOGO_REST.z), C1 = top.clone().add(OFF0), a1 = aim(C1, top);
  const C0 = new THREE.Vector3().copy(D0).add(OFF0), a2 = aim(C0, D0);
  KEYS = [
    [0.000, H],
    [0.035, H],
    [0.170, { x: C1.x, y: C1.y, z: C1.z, pitch: a1.pitch, yaw: 0, roll: 0 }],
    [0.215, { x: C1.x, y: C1.y + 1.5, z: C1.z, pitch: 16, yaw: 0, roll: 0 }],
    [0.300, S],
    [0.800, E],
    [0.850, { x: C0.x, y: C0.y, z: C0.z, pitch: a2.pitch, yaw: a2.yaw, roll: 0 }],
    [0.965, H],
    [1.000, H],
  ];
}
const LOGO_AIM_UP = 0.35, UP_Y = 22;
// interpolation cubique monotone (pas de dépassement), canal par canal
const CH = ['x', 'y', 'z', 'pitch', 'yaw', 'roll'];
function sampleKeys(p) {
  const K = KEYS; let i = 0;
  while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const [p0, A] = K[i], [p1, B] = K[i + 1];
  const t = THREE.MathUtils.clamp((p - p0) / (p1 - p0), 0, 1);
  const out = {};
  for (const c of CH) {
    const m = j => { // pente au nœud j (Fritsch-Carlson simplifié)
      if (j <= 0 || j >= K.length - 1) return 0;
      const d0 = (K[j][1][c] - K[j - 1][1][c]) / (K[j][0] - K[j - 1][0]);
      const d1 = (K[j + 1][1][c] - K[j][1][c]) / (K[j + 1][0] - K[j][0]);
      if (d0 * d1 <= 0) return 0;
      return 2 / (1 / d0 + 1 / d1);
    };
    const h = p1 - p0, y0 = A[c], y1 = B[c], m0 = m(i) * h, m1 = m(i + 1) * h;
    const t2 = t * t, t3 = t2 * t;
    out[c] = (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * m1;
  }
  return out;
}
const P3 = [0.30, 0.80];
const focusAt = p => F0 + (F1 - F0) * THREE.MathUtils.clamp((p - P3[0]) / (P3[1] - P3[0]), 0, 1);
/* ---------------------------------------------------------------- le logo selon le défilement */
const ease = t => t * t * (3 - 2 * t);
const clamp01 = t => Math.min(1, Math.max(0, t));
// trajet du logo, indépendant de la caméra : c'est la caméra qui le suit du regard
const _v = new THREE.Vector3();
function logoTarget(p, out) {
  out.scale = 1;
  if (spT > 0) return spaceLogo(spT, out);
  if (p < 0.035) { out.pos.copy(LOGO_REST); out.rot.copy(REST_ROT); out.vis = true; return out; }
  if (p < 0.17) { // il monte à la verticale, face à nous : la caméra monte avec lui (comme la descente, à l'envers)
    const v = (p - 0.035) / 0.135, ey = 0.5 - 0.5 * Math.cos(Math.PI * v);
    out.pos.set(LOGO_REST.x, LOGO_REST.y + (UP_Y - LOGO_REST.y) * ey, LOGO_REST.z);
    out.rot.set(REST_ROT.x + Math.sin(v * Math.PI) * 0.18, REST_ROT.y - Math.sin(v * Math.PI * 2) * 0.35, REST_ROT.z - Math.sin(v * Math.PI * 3) * 0.05);
    out.vis = true; return out;
  }
  if (p < 0.25) { // la colline n'est plus là : on s'arrête, il file vers le haut
    const u = (p - 0.17) / 0.08;
    out.pos.set(LOGO_REST.x, UP_Y + u * u * 40, LOGO_REST.z - u * 2);
    out.rot.set(REST_ROT.x - u * 0.3, REST_ROT.y + u * 0.5, REST_ROT.z); out.vis = true; return out;
  }
  if (p < 0.80) { out.vis = false; return out; }
  if (p < 0.85) { // il revient d'en haut, devant les projets
    const u = ease((p - 0.80) / 0.05);
    out.pos.copy(D0).add(_v.set(0, (1 - u) * 7, 0));
    out.rot.set(REST_ROT.x + (1 - u) * 0.3, REST_ROT.y + 0.5 - u * 0.5 + (1 - u) * 0.8, REST_ROT.z); out.vis = true; return out;
  }
  // il redescend jusqu'à l'herbe, toujours face à nous, avec un léger balancement
  // d'abord une chute franche à travers la mer de nuages (jusqu'à y 40), puis la descente lente jusqu'à l'herbe :
  // le grand texte n'arrive qu'une fois sous la nappe
  const v = clamp01((p - 0.85) / 0.112), e = ease(v), V1 = 0.16, Y1 = 40;
  const y = v < V1 ? D0.y + (Y1 - D0.y) * ease(v / V1) : Y1 + (LOGO_REST.y - Y1) * (0.5 - 0.5 * Math.cos(Math.PI * (v - V1) / (1 - V1)));
  out.pos.set(D0.x + (LOGO_REST.x - D0.x) * e, y, D0.z + (LOGO_REST.z - D0.z) * e);
  out.rot.set(REST_ROT.x + Math.sin(v * Math.PI) * 0.18, REST_ROT.y + Math.sin(v * Math.PI * 2) * 0.35, REST_ROT.z + Math.sin(v * Math.PI * 3) * 0.05);
  out.vis = true; return out;
}
const _lt = { pos: new THREE.Vector3(), rot: new THREE.Euler(), vis: true }, _cp = new THREE.Vector3(), _ap = new THREE.Vector3();
function camTarget(p) {
  if (spT > 0) return spaceCam(spT);
  if (p > P3[0] && p < P3[1]) return slalom(focusAt(p));
  const T = sampleKeys(p);
  // montée : la caméra suit le logo de près, de la position d'accueil jusqu'au-dessus, puis le laisse partir
  if (p > 0.035 && p < 0.17) {
    logoTarget(p, _lt);
    const v = ease(clamp01((p - 0.035) / 0.135));
    _cp.copy(OFFH).lerp(OFF0, v).add(_lt.pos);
    const mob = aspect < 0.8 ? 1.5 * clamp01((p - 0.035) / 0.03) : 0; // téléphone : le logo descend sous le sommaire
    const a = aim(_cp, _ap.copy(_lt.pos).add(_v.set(0, 1.0 * (1 - v) + mob, 0)));
    Object.assign(T, { x: _cp.x, y: _cp.y, z: _cp.z, pitch: a.pitch, yaw: 0, roll: 0 });
  }
  // descente : la caméra suit le logo de près, un peu au-dessus, jusqu'à la position d'accueil
  if (p >= 0.85 && p < 0.965) {
    logoTarget(p, _lt);
    const v = ease(clamp01((p - 0.85) / 0.112));
    _cp.copy(OFF0).lerp(OFFH, v).add(_lt.pos);
    const a = aim(_cp, _ap.copy(_lt.pos).add(_v.set(0, (LOGO_REST.y + 1.0 - LOGO_REST.y) * v, 0)));
    Object.assign(T, { x: _cp.x, y: _cp.y, z: _cp.z, pitch: a.pitch, yaw: a.yaw * (1 - v), roll: 0 });
  }
  return T;
}

/* ---------------------------------------------------------------- l'espace : les étoiles forment les deux bustes */
// Après les projets, le logo revient puis monte avec nous dans l'espace. On s'arrête, il s'en va, les étoiles
// viennent dessiner les bustes de Gabriel et d'Arthur (la souris les pousse comme l'herbe). Au défilement suivant,
// le logo retombe d'en haut, casse les bustes en passant entre eux et nous ramène jusqu'au-dessus de la colline.
// Têtes : gabriel.bin = LeePerrySmith (CC BY 3.0), arthur.bin = Marble Bust 01 de Poly Haven (CC0). Pas leurs vrais visages.
const SPACE_W = 0.59;  // longueur de la partie « espace » (la scène reste à p = 0.85 pendant ce temps)
// le retour de l'espace vers le ciel (sp 0.88 → 1) dure 2,5 fois plus longtemps qu'avant ; le reste garde sa longueur
const SP_A = 0.44 / SPACE_W;
const spMap = r => r < SP_A ? r / SP_A * 0.88 : 0.88 + (r - SP_A) / (1 - SP_A) * 0.12;
const SPACE_Y = 150;   // hauteur où la caméra s'arrête
let spT = 0, svT = 0; // svT : 0..1 pendant les Services (pause dans la redescente)           // 0..1 pendant la partie espace, 0 ailleurs
const BUST_N = MOBILE ? 26000 : 60000; // points par buste
const Bc = new THREE.Vector3(), Cs = new THREE.Vector3();
const trailRT = new THREE.WebGLRenderTarget(192, 120, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
const bustU = {
  uT: { value: 0 }, uForm: { value: 0 }, uBreak: { value: 0 }, uAlpha: { value: 0 }, uPR: { value: 1 }, uHead: { value: 0.9 }, uPush: { value: 0 },
  uFigA: { value: new THREE.Vector3() }, uFigB: { value: new THREE.Vector3() }, uSpin: { value: new THREE.Vector2(0.32, -0.32) },
  uHit: { value: new THREE.Vector3(0, 99, 0) }, tTrail: { value: trailRT.texture }, uTexel: { value: new THREE.Vector2(1 / 192, 1 / 120) },
};
const bustGeo = new THREE.BufferGeometry();
const busts = (() => {
  const n = BUST_N * 2, aT = new Float32Array(n * 3), aS = new Float32Array(n * 3), aR = new Float32Array(n * 4), r = rng(11);
  for (let i = 0; i < n; i++) {
    // au départ, des étoiles éparpillées devant nous, loin derrière le plan des bustes
    // partout autour (surtout devant et au-dessus) : pas de bande qui s'arrête net quand on lève les yeux
    if (r() < 0.75) { // la plupart dans le champ de vision (un peu plus large, et plus haut) : on les voit venir
      const z = -14 - Math.pow(r(), 0.8) * 60, d = -z + 6.4;
      const g = (r() + r() + r() + r()) / 2 - 1; // en cloche : pas de bord net
      aS[i * 3] = (r() * 2 - 1) * d * 1.1; aS[i * 3 + 1] = (0.2 + g * 1.1) * d * 0.6; aS[i * 3 + 2] = z;
    } else {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, sq = Math.sqrt(1 - u * u), rad = 16 + Math.pow(r(), 0.8) * 70;
      aS[i * 3] = sq * Math.cos(a) * rad; aS[i * 3 + 1] = u * rad; aS[i * 3 + 2] = sq * Math.sin(a) * rad;
    }
    aR[i * 4] = r(); aR[i * 4 + 1] = 0.5; aR[i * 4 + 2] = i < BUST_N ? 0 : 1; aR[i * 4 + 3] = r();
  }
  bustGeo.setAttribute('position', new THREE.BufferAttribute(aT, 3));
  bustGeo.setAttribute('aS', new THREE.BufferAttribute(aS, 3));
  bustGeo.setAttribute('aR', new THREE.BufferAttribute(aR, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: bustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: /* glsl */`
      attribute vec3 aS; attribute vec4 aR;
      uniform float uT, uForm, uBreak, uAlpha, uPR, uHead, uPush; uniform vec3 uFigA, uFigB, uHit; uniform vec2 uSpin, uTexel;
      uniform sampler2D tTrail;
      varying float vA;
      mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
      float tr(vec2 uv){ return texture2D(tTrail, uv).r; }
      void main(){
        float isB = aR.z;
        vec3 lp = position;                          // yeux en 0, 1 = hauteur de la tête
        float cut = smoothstep(-1.5, -.95, lp.y);     // le bas du buste se défait en poussière
        vec3 bp = ry(mix(uSpin.x, uSpin.y, isB) + sin(uT * .23 + isB * 2.) * .1) * (lp * uHead) + mix(uFigA, uFigB, isB);
        bp.y += sin(uT * .8 + isB * 2.1) * .025;
        bp.y -= (1. - cut) * fract(uT * .04 + aR.w * 3.) * .9 * uHead;
        bp.x += (1. - cut) * (aR.x - .5) * .25 * uHead;
        float b = smoothstep(.08, .9, aR.y); b = pow(b, 1.35) * 1.25 * cut;
        float m = clamp(uForm * 1.6 - aR.x * .6, 0., 1.); m = m * m * (3. - 2. * m);
        vec3 swirl = vec3(sin(aR.w * 40. + uT * .6), cos(aR.x * 30. + uT * .5), sin(aR.w * 23. + aR.x * 17.)) * 1.2 * sin(3.14159 * m);
        float mm = 1. - pow(1. - m, 3.);               // elles approchent vite, puis le visage se resserre doucement
        vec3 p = mix(aS, bp, mm) + swirl * (1. - m) * 1.6;
        // le logo passe : chaque point part loin de l'impact, les plus proches d'abord
        vec3 dv = p - uHit; float dl = length(dv);
        vec3 rj = vec3(fract(aR.x * 91.7), fract(aR.w * 57.3), fract(aR.x * 13.1 + aR.w)) - .5;
        float br = clamp(uBreak * 1.5 - dl * .16, 0., 1.);
        p += (dv / max(dl, .001) + rj * 1.1) * (br * (0.9 + 4.5 * aR.w)) + vec3(0., -1.8, 0.) * br * br;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        // la souris : la trace à la place du point sur l'écran, on glisse vers là où elle baisse (comme l'herbe)
        vec4 cp = projectionMatrix * mv; vec2 uv = cp.xy / cp.w * .5 + .5;
        float h = tr(uv);
        vec2 gr = vec2(tr(uv + vec2(uTexel.x * 1.5, 0.)) - tr(uv - vec2(uTexel.x * 1.5, 0.)), tr(uv + vec2(0., uTexel.y * 1.5)) - tr(uv - vec2(0., uTexel.y * 1.5)));
        float st = smoothstep(.03, .6, h) * uPush * m * (1. - br);
        float gn = length(gr); vec2 dir = gn > 1e-4 ? -gr / gn : vec2(0.);
        vec2 jit = vec2(fract(aR.x * 91.7 + aR.w * 7.), fract(aR.w * 57.3 + aR.x * 3.)) - .5;
        float far = .45 + .9 * aR.x * aR.x;
        mv.xy += (dir * far + jit * .45) * st * .34;
        mv.z += st * (aR.w - .3) * .6;
        gl_Position = projectionMatrix * mv;
        float tw = .6 + .4 * sin(uT * (1.3 + aR.x * 2.6) + aR.w * 40.);   // les étoiles scintillent
        vA = mix((.3 + .7 * aR.w * aR.w) * tw, max(b, .35 * (1. - m)), m) * uAlpha * (1. - br * br) * (1. + st * .5);
        gl_PointSize = min(4. * uPR, max(uPR * 1.4 * (1. - m), 1.5 * uPR * (6.4 / -mv.z) * (.65 + .7 * aR.w) * mix(1., .85, m)));
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .15, d) * vA; if (a < .004) discard; gl_FragColor = vec4(vec3(a), 1.); }`,
  });
  const pts = new THREE.Points(bustGeo, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 2;
  scene.add(pts);
  return pts;
})();
async function loadBusts() {
  const raw = await Promise.all(['data/gabriel.bin', 'data/arthur.bin'].map(u => fetch(u).then(r => r.arrayBuffer())));
  const aT = bustGeo.attributes.position.array, aR = bustGeo.attributes.aR.array, f = 2.5 / 32767;
  raw.forEach((b, k) => {
    const tot = b.byteLength / 7, q = new Int16Array(b, 0, tot * 3), sh = new Uint8Array(b, tot * 6, tot);
    for (let i = 0; i < BUST_N; i++) {
      const j = k * BUST_N + i, o = Math.floor(i * tot / BUST_N);
      aT[j * 3] = q[o * 3] * f; aT[j * 3 + 1] = q[o * 3 + 1] * f; aT[j * 3 + 2] = q[o * 3 + 2] * f;
      aR[j * 4 + 1] = sh[o] / 255;
    }
  });
  bustGeo.attributes.position.needsUpdate = bustGeo.attributes.aR.needsUpdate = true;
}
// étoiles du fond, toujours autour de la caméra
const starField = (() => {
  const N = MOBILE ? 1600 : 3200, pos = new Float32Array(N * 3), rr = new Float32Array(N), r = rng(5);
  for (let i = 0; i < N; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos[i * 3] = s * Math.cos(a) * 900; pos[i * 3 + 1] = u * 900; pos[i * 3 + 2] = s * Math.sin(a) * 900; rr[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rr, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 }, uT: bustU.uT, uPR: bustU.uPR }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute float aR; uniform float uA, uT, uPR; varying float vA;
      void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .9999;
        vA = uA * (.25 + .75 * aR * aR) * (.65 + .35 * sin(uT * (1. + aR * 2.) + aR * 70.)); gl_PointSize = uPR * (1. + 1.6 * aR * aR); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .1, d) * vA; if (a < .004) discard; gl_FragColor = vec4(vec3(a), 1.); }`,
  });
  const s = new THREE.Points(g, m); s.frustumCulled = false; s.renderOrder = -9; s.visible = false; scene.add(s);
  return s;
})();
function spaceSetup() { // à chaque redimensionnement : place des bustes et taille selon le cadrage
  Cs.set(D0.x, SPACE_Y, D0.z).add(OFF0);
  Bc.set(D0.x, Cs.y - 0.1, D0.z);
  busts.position.copy(Bc);
  const wh = 2 * 6.4 * Math.tan(camera.fov * DEG / 2), ww = wh * aspect;
  const head = Math.min(wh * 0.235, ww / 5.2), gap = Math.min(wh * 0.37, ww * 0.25);
  bustU.uHead.value = head;
  bustU.uFigA.value.set(-gap, 0.35 * head + 0.05, 0); bustU.uFigB.value.set(gap, 0.35 * head + 0.05, 0);
}
const SP_TOP = 30; // hauteur, au-dessus des bustes, d'où le logo retombe
function spaceLogo(sp, out) {
  const L = REST_ROT;
  out.scale = 1;
  if (sp < 0.24) { // il monte à la verticale, face à nous, la caméra monte avec lui
    const v = sp / 0.24, ey = 0.5 - 0.5 * Math.cos(Math.PI * v);
    out.pos.set(D0.x, D0.y + (SPACE_Y - D0.y) * ey, D0.z);
    out.rot.set(L.x + Math.sin(v * Math.PI) * 0.18, L.y - Math.sin(v * Math.PI * 2) * 0.35, L.z - Math.sin(v * Math.PI * 3) * 0.05);
    out.vis = true; return out;
  }
  if (sp < 0.38) { // on s'arrête, il s'éloigne vers le haut et le fond, de plus en plus petit, jusqu'à n'être plus qu'une étoile
    const u = (sp - 0.24) / 0.14, e = ease(u);
    out.pos.set(D0.x, SPACE_Y + 1.5 * e + 16 * Math.pow(u, 1.4), D0.z - 150 * Math.pow(u, 1.7));
    out.rot.set(L.x - e * 0.5, L.y + e * 1.4, L.z + e * 0.2); out.vis = u < 0.995; out.scale = 1 - 0.85 * Math.pow(u, 3); return out;
  }
  if (sp < 0.74) { out.vis = false; return out; }
  out.scale = 1;
  const yh = Bc.y, L2 = REST_ROT;
  if (sp < 0.83) { // il retombe d'en haut, entre dans le cadre et traverse les bustes en accélérant
    const w = (sp - 0.74) / 0.09;
    out.pos.set(D0.x, yh + 9 - 9.5 * Math.pow(w, 1.6), D0.z);
    out.rot.set(L2.x + (1 - w) * 0.5, L2.y + (1 - w) * 1.2, L2.z + (1 - w) * 0.25); out.vis = true; return out;
  }
  if (sp < 0.88) { // les morceaux volent, il continue de tomber sous nos yeux
    const w = (sp - 0.83) / 0.05;
    out.pos.set(D0.x, yh - 0.5 - 6 * (w * 0.8 + 0.2 * w * w), D0.z);
    out.rot.set(L2.x, L2.y, L2.z); out.vis = true; return out;
  }
  const w = clamp01((sp - 0.88) / 0.12), e = 1 - (1 - w) * (1 - w), y0 = yh - 6.5;
  out.pos.set(D0.x, y0 + (D0.y - y0) * e, D0.z);
  out.rot.set(L2.x + Math.sin(w * Math.PI) * 0.15, L2.y - Math.sin(w * Math.PI) * 0.3, L2.z); out.vis = true; return out;
}
const _st = { pos: new THREE.Vector3(), rot: new THREE.Euler(), vis: true }, _st2 = { pos: new THREE.Vector3(), rot: new THREE.Euler(), vis: true }, _sc = new THREE.Vector3();
function spaceCam(sp) {
  spaceLogo(sp, _st);
  const L = _st.pos;
  if (sp < 0.24) { // collée au logo
    _sc.copy(L).add(OFF0); const a = aim(_sc, L);
    return { x: _sc.x, y: _sc.y, z: _sc.z, pitch: a.pitch, yaw: 0, roll: 0 };
  }
  const flat = -0.9; // regard des bustes
  if (sp < 0.83) {
    let pitch = flat;
    if (sp < 0.46) { // on le regarde partir, puis on redescend vers les étoiles
      const Le = sp < 0.379 ? L : spaceLogo(0.379, _st2).pos;
      const a = Math.min(30, aim(Cs, Le).pitch), back = ease(clamp01((sp - 0.37) / 0.09));
      pitch = mix(a, flat, back);
    }
    return { x: Cs.x, y: Cs.y, z: Cs.z, pitch, yaw: 0, roll: 0 };
  }
  // il est passé : on le regarde tomber, puis on le suit jusqu'au-dessus de la colline, là où reprend la descente
  const k = ease(clamp01((sp - 0.86) / 0.08));
  _sc.copy(L).add(OFF0).lerp(Cs, 1 - k);
  if (_sc.y > Cs.y) _sc.y = Cs.y;
  const a = aim(_sc, L);
  return { x: _sc.x, y: _sc.y, z: _sc.z, pitch: Math.max(-60, a.pitch), yaw: 0, roll: 0 };
}

/* ---------------------------------------------------------------- présentations : clic sur un buste ou un prénom */
// Textes et liens PROVISOIRES : à remplacer par ceux de Gabriel et d'Arthur.
const PEOPLE = [
  { name: 'Gabriel', role: 'Cofondateur · design et développement', text: 'Étudiant ingénieur en informatique à Nantes. Il dessine les sites d’Obtura et les code, de la première idée jusqu’à la 3D.', link: 'https://gabyaillet.github.io/port/' },
  { name: 'Arthur', role: 'Cofondateur · développement et suivi', text: 'Texte provisoire : la présentation d’Arthur arrive bientôt.', link: '' },
];
const bnEls = [...document.querySelectorAll('.bn')], bioEl = document.querySelector('.bio');
const zoom = { who: -1, shown: 0, k: 0, y0: 0 };
let hoverBust = -1;
const bioReady = () => spT > 0.58 && spT < 0.74 && bustU.uBreak.value < 0.01;
function openBio(i) {
  if (!bioReady()) return;
  const P = PEOPLE[i];
  zoom.who = zoom.shown = i; zoom.y0 = scrollY;
  bioEl.className = 'bio ' + (i ? 'l' : 'r');
  bioEl.querySelector('h2').textContent = P.name;
  bioEl.querySelector('.role').textContent = P.role;
  bioEl.querySelector('.d').textContent = P.text;
  const a = bioEl.querySelector('.pf');
  if (P.link) { a.href = P.link; a.textContent = 'Voir son portfolio'; a.removeAttribute('aria-disabled'); a.tabIndex = 0; }
  else { a.removeAttribute('href'); a.textContent = 'Portfolio bientôt en ligne'; a.setAttribute('aria-disabled', 'true'); a.tabIndex = -1; }
  bioEl.setAttribute('aria-hidden', 'false');
}
function closeBio() { zoom.who = -1; bioEl.setAttribute('aria-hidden', 'true'); }
bnEls.forEach(el => el.querySelector('button').addEventListener('click', () => openBio(+el.dataset.who)));
bioEl.querySelector('.back').addEventListener('click', closeBio);
addEventListener('keydown', e => { if (e.key === 'Escape') closeBio(); });
// la caméra va tout près du buste choisi, qui se range d'un côté ; la présentation prend l'autre
const _zh = new THREE.Vector3(), _zc = new THREE.Vector3();
function zoomCam(T, dt) {
  if (zoom.who >= 0 && (!bioReady() || Math.abs(scrollY - zoom.y0) > 60)) closeBio();
  zoom.k += ((zoom.who >= 0 ? 1 : 0) - zoom.k) * (1 - Math.exp(-dt * 2.4));
  if (zoom.k < 0.001) return T;
  const i = zoom.shown, f = i ? bustU.uFigB.value : bustU.uFigA.value, hd = bustU.uHead.value, mob = aspect < 0.8;
  _zh.copy(Bc).add(f); _zh.y += 0.1 * hd;
  _zc.set(_zh.x + (mob ? 0 : (i ? -0.95 : 0.95) * hd), _zh.y - (mob ? 1.0 : 0.2) * hd, _zh.z + (mob ? 4.6 : 3.2) * hd);
  const e = zoom.k * zoom.k * (3 - 2 * zoom.k);
  return { x: mix(T.x, _zc.x, e), y: mix(T.y, _zc.y, e), z: mix(T.z, _zc.z, e), pitch: mix(T.pitch, -1.5, e), yaw: mix(T.yaw, 0, e), roll: mix(T.roll, 0, e) };
}
// prénoms sous les bustes, survol des bustes, apparition de la présentation
const _bp = new THREE.Vector3(), _be = new THREE.Vector3(), bustBox = [null, null];
function toPx(v) { v.project(camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; }
function updateBustUI() {
  camera.updateMatrixWorld();
  const formed = busts.visible ? clamp01((bustU.uForm.value - 0.82) / 0.14) * (1 - clamp01(bustU.uBreak.value * 20)) : 0;
  const a = formed * (1 - clamp01(zoom.k * 2.5));
  hoverBust = -1;
  bnEls.forEach((el, i) => {
    el.style.visibility = a > 0.01 ? 'visible' : 'hidden';
    if (formed <= 0) { bustBox[i] = null; return; }
    const f = i ? bustU.uFigB.value : bustU.uFigA.value, hd = bustU.uHead.value;
    const n = toPx(_bp.copy(Bc).add(f).add(_be.set(0, -1.55 * hd, 0)));
    el.style.opacity = a.toFixed(3);
    el.style.transform = `translate(-50%, ${((1 - a) * 12).toFixed(1)}px) translate(${n.x.toFixed(1)}px, ${n.y.toFixed(1)}px)`;
    el.style.left = el.style.top = '0';
    // zone cliquable : la tête et les épaules
    const c = toPx(_bp.copy(Bc).add(f).add(_be.set(0, -0.3 * hd, 0)));
    const e = toPx(_bp.copy(Bc).add(f).add(_be.set(0.95 * hd, 0.95 * hd, 0)));
    bustBox[i] = { x: c.x, y: c.y, rx: Math.abs(e.x - c.x), ry: Math.abs(e.y - c.y) };
    const b = bustBox[i], dx = (mouse.x - b.x) / b.rx, dy = (mouse.y - b.y) / b.ry;
    if (a > 0.5 && dx * dx + dy * dy < 1) hoverBust = i;
  });
  const bv = clamp01((zoom.k - 0.5) / 0.4) * (zoom.who >= 0 ? 1 : clamp01(zoom.k * 1.5));
  bioEl.style.visibility = bv > 0.01 ? 'visible' : 'hidden';
  bioEl.style.opacity = bv.toFixed(3);
  bioEl.style.transform = `translateY(calc(${innerWidth <= 700 ? '0%' : '-50%'} + ${((1 - bv) * 24).toFixed(1)}px))`;
  if (busts.visible) canvas.classList.toggle('hover', hoverBust >= 0 && zoom.who < 0 || !!hovered);
}

/* ---------------------------------------------------------------- défilement */
// vitesse de défilement bridée (comme test4) : la molette fait avancer la page elle-même, doucement et pas plus
// vite que VMAX ; la barre, le clavier et le doigt restent natifs mais la scène les suit au plus à VMAX.
const lenis = null;
const VMAX = 1.5; // hauteurs d'écran par seconde
const vmaxNow = () => (typeof sceneP === 'number' && !spT && !svT && inText(sceneP) ? 0.8 : VMAX); // plus lent quand un texte est à l'écran
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
let progress = 0, sCur = 0, firstScroll = true, scrollReady = false;
const wheel = { on: false, y: 0, free: false };
let vmS = VMAX; // vitesse max lissée : pas de saut brusque entre 0,8 et 1,5 écran/s
if (!REDUCED) addEventListener('wheel', e => {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  if (galState.open) return; // la galerie gère sa propre molette
  e.preventDefault();
  if (!scrollReady) return;
  if (zoom.who >= 0 || zoom.k > 0.05) { closeBio(); return; } // zoom sur un buste : la molette fait juste revenir
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
  if (!wheel.on || wheel.free) { wheel.y = scrollY; wheel.on = true; wheel.free = false; }
  // pas de réserve : la molette ne peut pas prendre plus d'une petite avance sur la page, sinon ce qu'on a
  // poussé pendant un texte (vitesse réduite) partirait d'un coup à la fin du texte
  const lead = 0.35 * innerHeight;
  wheel.y = Math.max(0, Math.min(maxScroll(), scrollY + lead, Math.max(scrollY - lead, wheel.y + Math.max(-260, Math.min(260, e.deltaY * unit)))));
}, { passive: false });
function readScroll(dt) {
  const VH = innerHeight;
  vmS += (vmaxNow() - vmS) * (1 - Math.exp(-dt * 2.2));
  if (wheel.on) {
    const y = scrollY, d = wheel.y - y;
    if (Math.abs(d) < 0.5) { scrollTo(0, wheel.y); wheel.on = false; }
    else { const vm = vmS; scrollTo(0, y + Math.max(-vm * VH * dt, Math.min(vm * VH * dt, d * (1 - Math.pow(1 - 0.12, dt * 60))))); }
  }
  const target = scrollY;
  if (firstScroll || REDUCED) { sCur = target; firstScroll = false; }
  else { const lim = vmS * VH * dt; sCur += Math.max(-lim, Math.min(lim, (target - sCur) * (1 - Math.pow(1 - 0.16, dt * 60)))); }
  progress = clamp01(sCur / Math.max(1, maxScroll()));
}
const goTo = p => { wheel.y = p * maxScroll(); wheel.on = true; wheel.free = true; };
// « Votre projet » / « Devis rapide » : la page de devis, après un voile couleur coucher de soleil
document.querySelectorAll('[data-devis]').forEach(a => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const v = document.createElement('div'); v.className = 'devveil'; document.body.appendChild(v);
  requestAnimationFrame(() => { v.classList.add('on'); setTimeout(() => { location.href = a.href; }, 520); });
}));
addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('.devveil').forEach(v => v.remove()); });
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault(); if (a.dataset.go === 'projets') openGallery(); else goTo(1); // Projets : la galerie de tous les projets
}));

/* ---------------------------------------------------------------- souris = vent */
let lastMove = -1e9;
const mouse = new THREE.Vector2(innerWidth / 2, innerHeight / 2), mouseN = new THREE.Vector2();
const ray = new THREE.Raycaster();
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _c = new THREE.Vector3(0, HILL.cy, HILL.cz);
function hitHill() {
  ray.setFromCamera(mouseN, camera);
  _o.copy(ray.ray.origin).sub(_c); _d.copy(ray.ray.direction);
  const b = _o.dot(_d), c = _o.lengthSq() - (HILL.R + 0.32) ** 2, disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc); if (t < 0) return null;
  return ray.ray.at(t, new THREE.Vector3());
}
addEventListener('pointermove', e => {
  mouseN.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  mouse.set(e.clientX, e.clientY);
  if (e.pointerType !== 'touch' || e.isPrimary) lastMove = performance.now();
}, { passive: true });

/* clic et survol des cartes */
let hovered = null;
function pickCard() {
  if (camera.position.y < 40) return null;
  ray.setFromCamera(mouseN, camera);
  const hit = ray.intersectObjects(cards.filter(c => c.visible), false)[0];
  return hit ? hit.object : null;
}
canvas.addEventListener('click', () => {
  if (svz.who >= 0) { closeServ(); return; }
  if (hoverBust >= 0 && zoom.who < 0) { openBio(hoverBust); return; }
  if (zoom.who >= 0) { closeBio(); return; }
  const c = pickCard(); if (c) open(PROJECTS[c.userData.i][3], '_blank', 'noopener');
});

/* ---------------------------------------------------------------- interface */
const $ = s => document.querySelector(s);
const letters = [...document.querySelectorAll('.title:not(.t2) .l i')], letters2 = [...document.querySelectorAll('.title.t2 .l i')]; // OBTURA au début, VOTRE PROJET à la fin
const kicker = $('.kicker'), feet = [...document.querySelectorAll('.foot')], projUI = $('.proj'), endUI = $('#contact');
// [côté, début, fin] de chaque texte : jamais deux à l'écran en même temps
// [début, fin] de chaque grand texte (montée ; redescente avant les Services ; après les Services)
const TX_TIMES = [[0.04, 0.225], [0.869, 0.905], [0.922, 0.96]];
const txs = [...document.querySelectorAll('.bt')].map((el, i) => ({ el, segs: [...el.querySelectorAll('.s')], rule: el.querySelector('.rule'), cuts: el.dataset.cut.split(',').map(Number), t: TX_TIMES[i] }));
const TILT = [-4, 2.5, -2, 4.5], LIFT = [1.5, -1, 2, -0.5], TILT_M = [-3, 2.5, -2, 3]; // cartes penchées, chacune un peu différemment
// Services, pendant la redescente (repris de test7, demandé par gab) : sous la mer de nuages il neige ;
// les flocons écrivent les quatre services aux coins de l'écran, se défont, puis se posent sur les brins d'herbe.
const SERV_EXIT = 0.0175;
const SEA_Y = 46; // dessous de la mer de nuages : la neige naît là
const span = (s, a, b) => clamp01((s - a) / (b - a));
const SERVICES = [
  ['01', 'Création', 'CRÉATION', 'On part de votre métier et de vos clients pour dessiner un site qui vous ressemble, du premier croquis à la mise en ligne.', ['Atelier pour cadrer le projet', 'Maquettes sur mesure', 'Mise en ligne et nom de domaine']],
  ['02', 'Design', 'DESIGN', 'Une identité claire, des pages qui respirent et des détails soignés, pour qu’on ait envie de rester.', ['Identité et charte', 'Pages et parcours', 'Animations légères']],
  ['03', 'Développement', 'DÉVELOPPEMENT', 'Un site rapide, accessible et lisible sur tous les écrans, construit proprement pour durer.', ['Code sur mesure', 'Rapide sur téléphone', 'Bases du référencement']],
  ['04', 'Maintenance', 'MAINTENANCE', 'On reste là après la mise en ligne : mises à jour, sauvegardes, petites évolutions et conseils.', ['Mises à jour et sauvegardes', 'Petites évolutions', 'Un contact direct']],
];
const snowU = {
  uPx: { value: 1 },                              // pixels par unité à 1 m (suit le champ de la caméra)
  uAlpha: { value: 0 }, uForm: { value: 0 }, uRel: { value: 0 }, uLand: { value: 0 }, uFall: { value: 0 },
  uCam: { value: new THREE.Vector3() }, uR: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uF: { value: new THREE.Vector3(0, 0, -1) },
  uW: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, // centre du mot (repère caméra : x, y) + hauteur + visibilité
  uFat: { value: MOBILE ? 1.45 : 1 }, uWide: { value: 1 }, uZoom: { value: 0 },
  tTrail: { value: trailRT.texture }, uTexel: bustU.uTexel, // même trace de souris que les bustes
};
const FLAKE_FRAG = /* glsl */`
  varying float vA; varying vec3 vC; varying float vS;
  void main(){
    vec2 q = gl_PointCoord - .5; float d = length(q);
    // les petits flocons restent nets, les gros (tout près de nous) sont doux et un peu irréguliers
    d *= 1. + .08 * sin(atan(q.y, q.x) * 6. + vS * 40.) * step(6., vS);
    float a = smoothstep(.5, mix(.28, .02, clamp(vS / 26., 0., 1.)), d) * vA;
    if (a < .01) discard; gl_FragColor = vec4(vC, a);
  }`;
// 1. la neige de fond : un volume de flocons qui suit la caméra et se répète sans bord visible
const AIR_N = MOBILE ? 9000 : 26000;
const air = (() => {
  const pos = new Float32Array(AIR_N * 3), aR = new Float32Array(AIR_N * 3), r = rng(21);
  for (let i = 0; i < AIR_N; i++) { pos.set([r(), r(), r()], i * 3); aR.set([r(), r(), r()], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(aR, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...snowU, uTime: U.uTime }, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */`
      attribute vec3 aR; uniform float uPx, uAlpha, uTime, uFall; uniform vec3 uCam;
      varying float vA; varying vec3 vC; varying float vS;
      const vec3 B = vec3(22., 13., 22.);
      void main(){
        vec3 q = position * B;
        q.y -= uTime * (.7 + .7 * aR.x) + uFall;   // uFall : la caméra descend, les flocons l'accompagnent en partie
        q.x += uTime * .22 + sin(uTime * (.5 + aR.y) + aR.z * 30.) * .35;
        q.z += cos(uTime * (.4 + aR.z * .8) + aR.y * 30.) * .3;
        vec3 c = vec3(uCam.x, 0., uCam.z - 7.);
        q = mod(q - c, B) - B * .5;
        vec3 e = smoothstep(vec3(.5), vec3(.38), abs(q) / B);
        vec3 wp = q + vec3(uCam.x, uCam.y, uCam.z - 7.);
        float born = smoothstep(${(SEA_Y - 1).toFixed(1)}, ${(SEA_Y - 5).toFixed(1)}, wp.y); // les flocons naissent sous la nappe
        vec4 mv = viewMatrix * vec4(wp, 1.);
        gl_Position = projectionMatrix * mv;
        float sz = (.020 + .032 * aR.x * aR.x) * uPx / max(-mv.z, .1);
        vS = min(sz, 34.);
        vA = uAlpha * born * e.x * e.y * e.z * smoothstep(.35, 1.2, -mv.z) * mix(.92, .3, clamp((sz - 6.) / 20., 0., 1.)) * min(1., sz / 1.6);
        gl_PointSize = max(vS, 1.6);
        vC = mix(vec3(.86, .85, .98), vec3(1., .97, .95), aR.y);
      }`,
    fragmentShader: FLAKE_FRAG,
  });
  const s = new THREE.Points(g, m); s.frustumCulled = false; s.renderOrder = 3; scene.add(s); return s;
})();
// 2. les flocons des mots : chacun a trois vies, sa place dans une lettre, sa dérive pendant la chute, son brin d'herbe
await document.fonts.load('400 100px "Bagel Fat One"', 'é').catch(() => {});
const WORD_N = MOBILE ? 26000 : 90000, wordAR = [];
const words = (() => {
  const r = rng(77), FS = 220, PAD = 30, wd = [];
  let area = 0;
  for (const [, w] of SERVICES) {
    const cv = document.createElement('canvas'); let x = cv.getContext('2d', { willReadFrequently: true });
    const font = () => { x.font = `400 ${FS}px "Bagel Fat One", sans-serif`; x.letterSpacing = `${FS * 0.02}px`; x.fillStyle = '#fff'; };
    // même repère pour les quatre mots : 1 = hauteur d'une capitale, 0 = son milieu (accents et jambages dépassent)
    font(); const M = x.measureText(w), ch = x.measureText('H').actualBoundingBoxAscent, base = Math.ceil(FS * 0.95) + PAD;
    const W = cv.width = Math.ceil(M.width) + PAD * 2, H = cv.height = base + Math.ceil(FS * 0.3) + PAD;
    font(); x.fillText(w, PAD, base);
    const D = x.getImageData(0, 0, W, H).data, inside = [];
    const at = (a, b) => a >= 0 && b >= 0 && a < W && b < H && D[(b * W + a) * 4 + 3] > 127;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at(i, j)) {
      inside.push(i, j, 0);
      if (!at(i, j - 7)) for (let k = 0; k < 2; k++) inside.push(i, j, 1); // dessus des lettres : la neige s'y entasse
    }
    wd.push({ W, H, inside, at, ch, base }); wordAR.push((W - PAD * 2) / ch); area += inside.length;
  }
  const n = WORD_N, P = new Float32Array(n * 3), aW = new Float32Array(n * 4), aG = new Float32Array(n * 4), aB = new Float32Array(n * 4), aC = new Float32Array(n * 3);
  const bp = grass.geometry.attributes.iPos.array, bd = grass.geometry.attributes.iData.array;
  const list = [];
  wd.forEach((o, k) => { const c = k === 3 ? n - list.length : Math.round(n * o.inside.length / area);
    for (let i = 0; i < c; i++) {
      const j = Math.floor(r() * o.inside.length / 3) * 3, top = o.inside[j + 2], ch = o.ch;
      const px = o.inside[j] + r() - 0.5, py = o.inside[j + 1] - (top ? Math.pow(r(), 1.6) * 13 : 0) + r() - 0.5;
      const z = (r() - 0.5) * (top ? 0.12 : 0.2);
      // relief : arêtes du haut et de gauche éclairées, bas et droite dans l'ombre
      const gx = Math.round(px), gy = Math.round(py), E = 9;
      const l = (o.at(gx - E, gy) ? 0 : 0.5) + (o.at(gx, gy - E) ? 0 : 0.9) - (o.at(gx + E, gy) ? 0 : 0.5) - (o.at(gx, gy + E) ? 0 : 0.9);
      list.push([(px - o.W / 2) / ch, (o.base - ch / 2 - py) / ch, z, k, l]);
    } });
  list.sort((a, b) => a[2] - b[2]); // du fond vers l'avant
  for (let i = 0; i < n; i++) {
    const [x, y, z, k, l] = list[i];
    P.set([x, y, z], i * 3);
    aW.set([k, r(), r(), r()], i * 4); // ordre d'arrivée au hasard : le mot apparaît partout à la fois
    aC.set([clamp01(0.62 + l * 0.3 + z * 1.6 + (r() - 0.5) * 0.16), r(), r()], i * 3);
    // un brin d'herbe au hasard, plutôt près de nous (parmi la moitié toujours dessinée)
    let b = 0; for (let q = 0; q < 12; q++) { b = Math.floor(r() * BLADES * 0.5); const d = camHero.z - bp[b * 3 + 2]; if (d > 0.7 && Math.abs(bp[b * 3]) < d * 0.75 + 0.3 && r() < 3.2 / d) break; }
    aG.set([bp[b * 3], bp[b * 3 + 1], bp[b * 3 + 2], bd[b * 4 + 1]], i * 4);
    aB.set([bd[b * 4 + 3], 0.55 + 0.45 * Math.sqrt(r()), r(), r()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  for (const [nm, a, s] of [['aW', aW, 4], ['aG', aG, 4], ['aB', aB, 4], ['aC', aC, 3]]) g.setAttribute(nm, new THREE.BufferAttribute(a, s));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, ...snowU }, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */`
      ${GLSL_BEND}
      attribute vec4 aW, aG, aB; attribute vec3 aC;
      uniform float uPx, uForm, uRel, uLand, uWide, uZoom, uFat; uniform vec3 uCam, uR, uUp, uF; uniform vec4 uW[4];
      uniform sampler2D tTrail; uniform vec2 uTexel;
      varying float vA; varying vec3 vC; varying float vS;
      float tr(vec2 uv){ return texture2D(tTrail, uv).r; }
      // pointe du brin, courbée comme dans le shader de l'herbe : le flocon suit le vent et la souris avec son brin
      vec3 onBlade(){
        float rnd = aB.x, h = aG.w, t = aB.y;
        vec2 b = bendAt(aG.xz, rnd) + vec2(cos(rnd * 40.0), sin(rnd * 40.0)) * 0.28;
        float L = length(b), th = clamp(L, 0.001, 1.5); vec2 dir = b / max(L, 1e-4);
        return aG.xyz + vec3(dir.x * (1.0 - cos(th * t)) / th * h, sin(th * t) / th * h, dir.y * (1.0 - cos(th * t)) / th * h);
      }
      void main(){
        vec4 w = uW[int(aW.x + .5)];
        // 1. des flocons de tout autour dérivent doucement jusqu'à leur place et n'apparaissent qu'en approchant
        float f = clamp((uForm * 1.95 - aW.y) / .95, 0., 1.);
        float fe = f * f * (3. - 2. * f);
        vec2 lp = w.xy + position.xy * w.z;
        float sway = sin(uTime * (.7 + aW.z) + aW.w * 40.);
        float an = aW.z * 6.2832 + (1. - fe) * 1.4, far = (.25 + 1.9 * aW.w * aW.w) * (1. - fe);
        lp += vec2(cos(an) * 1.5, sin(an)) * far + vec2(sway * .1, .12 * sway) * (1. - fe);
        vec3 word = uCam + uR * lp.x + uUp * lp.y + uF * (7. - position.z * w.z + (aC.y - .5) * 2.5 * (1. - fe));
        // 2. la lettre se défait : le flocon glisse vers le bas puis flotte autour de nous pendant la chute
        float rl = clamp((uRel * 1.7 - aW.z * .45 - (1. - aW.y) * .25) , 0., 1.); rl = rl * rl * (3. - 2. * rl);
        vec3 drift = uCam + vec3((aB.z - .5) * 15. * uWide, (aB.w - .38) * 9., -2.4 - 12. * aW.w);
        drift += vec3(sway * .4, sin(uTime * .5 + aW.w * 20.) * .2, cos(uTime * .6 + aB.z * 30.) * .3);
        vec3 p = mix(word, drift, rl);
        p.y -= sin(3.14159 * rl) * (.8 + aW.w);
        // 3. il se pose sur son brin d'herbe
        float ld = clamp(uLand * 1.6 - aB.z * .6, 0., 1.), le = 1. - pow(1. - ld, 2.2);
        if (ld > 0.) {
          vec3 gp = onBlade();
          p = mix(p, gp, le);
          p.x += sin(ld * 9. + aW.w * 30.) * .25 * (1. - ld) * ld * 3.;
          // herbe bousculée par la souris : la poudre se soulève, puis retombe
          float fl = texture2D(uField, (aG.xz - uFieldB.xy) * uFieldB.zw).r;
          p += vec3((aW.z - .5) * .5, .18 + .5 * aW.w, (aB.w - .5) * .5) * smoothstep(.1, .8, fl) * le;
        }
        vec4 mv = viewMatrix * vec4(p, 1.);
        // la souris souffle les lettres, elles se reforment toutes seules
        float held = fe * (1. - rl) * (1. - uZoom);
        if (held > .01) {
          vec4 cp = projectionMatrix * mv; vec2 uv = cp.xy / cp.w * .5 + .5;
          vec2 gr = vec2(tr(uv + vec2(uTexel.x * 1.5, 0.)) - tr(uv - vec2(uTexel.x * 1.5, 0.)), tr(uv + vec2(0., uTexel.y * 1.5)) - tr(uv - vec2(0., uTexel.y * 1.5)));
          float st = smoothstep(.05, .7, tr(uv)) * held, gn = length(gr);
          vec2 dir = gn > 1e-4 ? -gr / gn : vec2(0.);
          mv.xy += (dir * (.3 + .9 * aW.z * aW.z) + (vec2(aC.y, aC.z) - .5) * .6) * st * .42;
          mv.z += st * (aW.w - .3) * .6;
        }
        gl_Position = projectionMatrix * mv;
        float sz = mix(mix((.013 + .010 * aC.y) * uFat, .013 + .02 * aC.y * aC.y, max(rl, 1. - fe)), .009 + .010 * aC.y, le);
        float spx = sz * uPx / max(-mv.z, .1);
        vS = min(spx, 26.);
        float shown = smoothstep(.08, .75, f) * w.w;
        vA = mix(shown, 1., rl) * smoothstep(.3, 1., -mv.z) * mix(1., .4, clamp((spx - 9.) / 16., 0., 1.)) * min(1., spx / 1.5);
        // dans la lettre : ombre lavande en bas, blanc chaud en haut ; en vol : blanc
        float lit = mix(aC.x, .8 + .2 * aC.z, max(rl, 1. - fe));
        vC = mix(vec3(.55, .50, .74), vec3(1., .975, .95), lit);
        vC = mix(vC, mix(vec3(.70, .66, .84), vec3(1., .93, .88), aC.z), le);
        gl_PointSize = max(vS, 1.5);
      }`,
    fragmentShader: FLAKE_FRAG,
  });
  const s = new THREE.Points(g, m); s.frustumCulled = false; s.renderOrder = 4; scene.add(s); return s;
})();
setLoad(0.75);

/* ---------------------------------------------------------------- les Services : 4 mots de neige aux coins de l'écran */
const SV_D = 7, svz = { who: -1, shown: 0, k: 0, y0: 0, fov: 35 };
const servK = $('.svk'), svaEl = $('.sva');
const svBtns = SERVICES.map((S, k) => {
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${S[1]} : voir la présentation`);
  b.addEventListener('click', () => openServ(k)); $('.svbs').appendChild(b); return b;
});
if (MOBILE) servK.querySelector('span').textContent = '· touchez un mot';
// survol d'un mot : les autres s'estompent
let svHov = -1;
svBtns.forEach((b, k) => { b.addEventListener('pointerenter', () => { svHov = k; }); b.addEventListener('pointerleave', () => { if (svHov === k) svHov = -1; }); b.addEventListener('focus', () => { svHov = k; }); b.addEventListener('blur', () => { if (svHov === k) svHov = -1; }); });
const svLab = SERVICES.map((S, k) => {
  const el = document.createElement('div'); el.className = 'svl'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<span class="n">${S[0]} / 04</span>`;
  $('.svbs').before(el);
  return { el, n: el.querySelector('.n') };
});
const servOpenable = () => svT > 0.22 && svT < 0.8;
function openServ(k) {
  if (!servOpenable()) return;
  const S = SERVICES[k];
  svz.who = svz.shown = k; svz.y0 = scrollY; wheel.on = false;
  svaEl.className = 'sva r'; // les mots sont à gauche : la présentation toujours à droite
  svaEl.querySelector('.k').textContent = `(02) Services · ${S[0]} / 04`;
  svaEl.querySelector('h2').textContent = S[1];
  svaEl.querySelector('.d').textContent = S[3];
  svaEl.querySelector('ul').innerHTML = S[4].map(x => `<li>${x}</li>`).join('');
  svaEl.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => svaEl.classList.add('on'));
}
function closeServ() { svz.who = -1; svaEl.classList.remove('on'); svaEl.setAttribute('aria-hidden', 'true'); }
svaEl.querySelector('.back').addEventListener('click', closeServ);
addEventListener('keydown', e => { if (e.key === 'Escape') closeServ(); });
const _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _sw = new THREE.Vector3(), _sz = new THREE.Vector3(), _p = new THREE.Vector3();
const lag = { form: 0, rel: 0, land: 0, cover: 0 };
function snowFrame(s, dt) {
  if (svz.who >= 0 && (!servOpenable() || Math.abs(scrollY - svz.y0) > 60)) closeServ();
  // étapes lues sur le défilement, avec un léger retard : les flocons finissent leur course en douceur
  const kl = 1 - Math.exp(-dt * 3.2);
  // dans test5 : les mots se forment au début de l'arrêt des Services, se défont à la fin et pendant la reprise
  // de la descente, puis la neige se pose quand le logo arrive dans l'herbe
  const after = s > 0.9075, sF = after ? 1 : span(svT, 0.02, 0.36);
  const sR = after ? 0.3 + 0.7 * span(s, 0.9075, 0.93) : 0.3 * span(svT, 0.78, 1);
  lag.form += (sF - lag.form) * (1 - Math.exp(-dt * 2.4));
  lag.rel += (sR - lag.rel) * kl;
  lag.land += (span(s, 0.93, 0.962) - lag.land) * kl;
  lag.cover += (span(s, 0.94, 0.975) - lag.cover) * (1 - Math.exp(-dt * 1.6)); // l'herbe blanchit après les premiers flocons
  snowU.uForm.value = lag.form; snowU.uRel.value = lag.rel; snowU.uLand.value = lag.land; U.uSnow.value = ease(lag.cover);
  words.visible = lag.form > 0.002;
  // repère de la caméra avant tout zoom
  camera.updateMatrixWorld();
  camera.getWorldDirection(snowU.uF.value); snowU.uR.value.setFromMatrixColumn(camera.matrixWorld, 0); snowU.uUp.value.setFromMatrixColumn(camera.matrixWorld, 1);
  snowU.uCam.value.copy(camera.position);
  snowU.uFall.value = -camera.position.y * 0.35;
  // le logo recule un peu pendant que les mots sont là, pour leur laisser la place
  { const bk = ease(lag.form) * (1 - ease(clamp01(lag.rel * 2.5))); if (bk > 0.001) { logo.position.addScaledVector(snowU.uF.value, bk * 3.2); if (aspect >= 0.9) logo.position.addScaledVector(snowU.uR.value, bk * 3.4); } }
  svz.k += ((svz.who >= 0 ? 1 : 0) - svz.k) * (1 - Math.exp(-dt * 2.6)); if (svz.who < 0 && svz.k < 0.001) svz.k = 0;
  const z = ease(svz.k); snowU.uZoom.value = z;
  const hh = Math.tan(svz.fov * DEG / 2) * SV_D, hw = hh * aspect, tall = aspect < 0.9, t = time;
  snowU.uWide.value = Math.min(1, aspect);
  const on = lag.form > 0.35 && lag.rel < 0.2 && servOpenable();
  SERVICES.forEach((S, k) => {
    const sx = k % 2 ? 1 : -1, sy = k < 2 ? 1 : -1, ar = wordAR[k];
    let x, y; // une seule taille pour les quatre mots, réglée sur la largeur de l'écran
    // ordinateur : une liste à gauche, alignée, comme un sommaire (numéro, mot de neige, trait, ligne de détail)
    const h = tall ? Math.min(hh * 0.12, hw * 1.8 / Math.max(...wordAR)) : Math.min(hh * 0.165, hw * 0.92 / Math.max(...wordAR));
    if (tall) { x = 0; y = [0.68, 0.47, -0.42, -0.63][k] * hh; }
    else { x = -hw * 0.86 + h * ar / 2; y = (0.54 - k * 0.37) * hh; }
    y += Math.sin(t * 0.45 + k) * 0.03;
    const dim = svHov >= 0 && svHov !== k && svz.who < 0 ? 0.32 : 1;
    snowU.uW.value[k].set(x, y, h, (svz.shown === k ? 1 : 1 - z) * dim);
    if (!tall) { // numéro, trait et ligne de détail, en HTML, calés sur le mot
      const px = innerHeight / (2 * hh), L = svLab[k], f = ease(clamp01(lag.form * 1.6 - 0.45 - k * 0.1)) * (1 - span(lag.rel, 0, 0.15)) * (1 - z);
      const left = innerWidth / 2 + (x - h * ar / 2) * px, right = left + h * ar * px, col = innerWidth / 2 + (-hw * 0.86 + h * Math.max(...wordAR)) * px + 34;
      const cy = innerHeight / 2 - y * px;
      L.el.style.opacity = (f * dim).toFixed(3);
      L.n.style.transform = `translate(${left.toFixed(1)}px,${(cy - h * px * 0.95).toFixed(1)}px)`;
    }
    const b = svBtns[k], vis = on && svz.who < 0;
    b.style.visibility = vis ? 'visible' : 'hidden';
    if (vis) {
      const px = innerHeight / (2 * hh), w = h * ar * px, H = h * 1.7 * px;
      b.style.width = w.toFixed(0) + 'px'; b.style.height = H.toFixed(0) + 'px';
      b.style.transform = `translate(${(innerWidth / 2 + x * px - w / 2).toFixed(1)}px,${(innerHeight / 2 - y * px - H / 2).toFixed(1)}px)`;
    }
    if (k === svz.shown) { _sw.copy(camera.position).addScaledVector(snowU.uF.value, SV_D).addScaledVector(snowU.uR.value, x).addScaledVector(snowU.uUp.value, y); svz.w = h * ar; }
  });
  servK.style.opacity = (ease(span(lag.form, 0.7, 1)) * (1 - span(lag.rel, 0, 0.2)) * (1 - z) * 0.85).toFixed(3);
  // présentation : la caméra se tourne vers le mot choisi et resserre son champ, le logo s'écarte
  let fov = svz.fov;
  if (z > 0) {
    const sxs = tall ? 0 : -1;
    logo.position.addScaledVector(snowU.uF.value, z * 6).addScaledVector(snowU.uR.value, z * 9);
    // le mot tient dans la moitié de l'écran opposée à la présentation
    const V = Math.min(hw, svz.w * (tall ? 0.6 : 1.06));
    _sz.copy(_sw).addScaledVector(snowU.uR.value, -sxs * V * 0.47);
    if (tall) _sz.addScaledVector(snowU.uUp.value, -svz.w * 0.55);
    _sm.lookAt(camera.position, _sz, camera.up); camera.quaternion.slerp(_sq.setFromRotationMatrix(_sm), z);
    fov = mix(svz.fov, Math.min(svz.fov, 2 * Math.atan(V / aspect / SV_D) / DEG), z);
  }
  if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
  snowU.uPx.value = innerHeight * dpr / (2 * Math.tan(camera.fov * DEG / 2));
}

const reel = $('#reel'), pnum = $('#pnum'), pcat = $('#pcat'), plink = $('#plink');
let reelIdx = -1;
const reelItems = PROJECTS.map(p => { const d = document.createElement('div'); d.textContent = p[0]; d.style.transform = 'translateY(110%)'; reel.appendChild(d); return d; });
function setProject(i) {
  if (i === reelIdx) return;
  const dir = i > reelIdx ? 1 : -1;
  reelItems.forEach((d, k) => {
    d.style.transform = k === i ? 'translateY(0)' : `translateY(${(k < i ? -110 : 110)}%)`;
    d.style.opacity = k === i ? 1 : 0;
  });
  reelIdx = i;
  const [name, cat, , link] = PROJECTS[i];
  pnum.textContent = `${String(i + 1).padStart(2, '0')} / ${String(NP).padStart(2, '0')}`;
  pcat.textContent = cat; plink.href = link; plink.setAttribute('aria-label', `Voir le site ${name}`);
}
let txShiftPx = 0;
const scrim = document.querySelector('.scrim');
// détails : nom de l'étape en bas à droite (change en glissant), légende du logo à l'ouverture
const hud = $('.hud'), hudL = $('.hud .hl'), hudR = $('.hud .hr');
let phaseNow = '';
const mistEl = $('.mist');
const glassLn = [...document.querySelectorAll('.glass .ln')], glassEl = $('.glass');
function phaseOf(p) {
  if (svT > 0) return ['05', 'Services'];
  if (spT > 0) return ['04', 'Dans l’espace'];
  if (p < 0.035) return ['01', 'Sur la colline'];
  if (p < 0.29) return ['02', 'La montée'];
  if (p < 0.8) return ['03', 'Au-dessus des nuages'];
  if (p < 0.85) return ['03', 'Heure dorée'];
  if (p < 0.95) return ['06', 'Coucher de soleil'];
  return ['07', 'Retour sur terre'];
}
function setPhase(p) {
  const [n, name] = phaseOf(p), key = n + name;
  if (key === phaseNow) return;
  phaseNow = key;
  const old = hudR.querySelector('span:not(.out)');
  if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 650); }
  const sp = document.createElement('span'); sp.className = 'in'; sp.innerHTML = `<b>${n}</b>${name}`;
    hudR.appendChild(sp); void sp.offsetWidth; sp.classList.remove('in');
}
let titleIn = 0;      // 0..1 : arrivée des lettres après l'atterrissage (temps)
let titleClock = -1;
let endClock = 0;
function updateUI(p, dt, q) {
  // titre : lettres qui tombent à leur place après l'impact, et repartent vers le haut au premier défilement
  if (titleClock >= 0) titleClock += dt;
  const leave = clamp01((p - 0.02) / 0.06), back = clamp01((p - 0.968) / 0.025), away = clamp01(q / 0.07);
  const atEnd = p > 0.95;
  letters.forEach((l, i) => {
    const tIn = clamp01((titleClock - i * 0.07) / 0.9);
    const k = 1 - Math.pow(1 - tIn, 4); // power4.out
    const y = atEnd ? -115 : (1 - k) * -115 - ease(clamp01(leave * 1.6 - i * 0.1)) * 115;
    l.style.transform = `translateY(${y.toFixed(2)}%)`;
  });
  // à la fin, sur terre : « Votre projet » tombe à la place d'Obtura
  const n2 = letters2.length;
  // les lettres tombent au rythme du temps (pas du défilement) une fois le logo posé, puis repartent doucement
  endClock = atEnd && back > 0.3 ? endClock + dt : Math.max(0, endClock - dt * 3);
  const away2 = 0; // « Votre projet » reste : c'est la fin
  letters2.forEach((l, i) => {
    const k = 1 - Math.pow(1 - clamp01((endClock - i * 0.07) / 1.0), 4);
    const y = atEnd ? (1 - k) * -115 - ease(clamp01(away2 * 1.3 - i * 0.03)) * 115 : -115;
    l.style.transform = `translateY(${y.toFixed(2)}%)`;
  });
  const heroVis = titleClock > 0.5 ? clamp01((titleClock - 0.5) / 0.8) * (1 - leave) : 0;
  kicker.style.opacity = heroVis; feet.forEach(f => f.style.opacity = heroVis);
  // grands textes : le bloc monte du bas, dérive à peine, puis file vers le haut (plus vite que le logo) ;
  // la phrase mise en valeur suit le défilement (coupures data-cut), les autres restent lisibles mais pâles
  const VH = innerHeight; let shift = 0;
  for (const x of txs) {
    { const [a, b] = x.t; shift = Math.max(shift, ease(clamp01((p - a + 0.01) / 0.03)) * ease(clamp01((b + 0.02 - p) / 0.035))); }
    const [a, b] = x.t, RI = 0.02, RO = 0.012;
    const tin = clamp01((p - a) / RI), tout = clamp01((p - (b - RO)) / RO);
    const vis = tin > 0 && tout < 1;
    x.el.style.visibility = vis ? 'visible' : 'hidden';
    if (!vis) continue;
    const drift = (clamp01((p - a) / (b - a)) - 0.5) * -0.06 * VH;
    const y = (1 - ease(tin)) * 0.75 * VH - tout * tout * 1.25 * VH + drift;
    x.el.style.transform = `translateY(calc(-50% + ${y.toFixed(1)}px))`;
    x.rule.style.transform = `scaleX(${ease(clamp01(tin * 1.2 - 0.2)).toFixed(3)})`;
    // poids de chaque phrase : fondu de ±0.006 autour des coupures
    const W = 0.006;
    x.segs.forEach((sg, i) => {
      const lo = i === 0 ? -1 : x.cuts[i - 1], hi = i < x.cuts.length ? x.cuts[i] : 2;
      const on = clamp01((p - lo + W) / (2 * W)) * clamp01((hi + W - p) / (2 * W));
      sg.style.opacity = (0.3 + 0.7 * on).toFixed(3);
    });
  }
  // pendant un grand texte, toute la vue glisse vers la droite (le logo passe à droite du texte) ; elle se recentre au début des Services
  if (svT > 0) shift *= 1 - ease(clamp01(svT / 0.06));
  const sx = innerWidth > 700 ? shift * 0.2 * innerWidth : 0;
  scrim.style.opacity = shift.toFixed(3);
  if (Math.abs(sx - txShiftPx) > 0.05) {
    txShiftPx = sx;
    if (sx > 0.05) camera.setViewOffset(innerWidth, innerHeight, -sx, 0, innerWidth, innerHeight); else camera.clearViewOffset();
  }
  snowFrame(p, dt);
  // carrés de verre et traits blancs, seulement au sol : en montant, les carrés descendent avec la colline
  // (chacun à sa vitesse, comme posés à des profondeurs différentes) et les traits s'effacent un à un
  { const g = clamp01((p - 0.02) / 0.09);
    glassEl.style.visibility = g >= 1 ? 'hidden' : 'visible';
    if (g < 1) {
      glassLn.forEach((e, i) => { e.style.opacity = (1 - ease(clamp01((g - i * 0.2) / 0.5))).toFixed(3); });
    }
  }
  // détails : étape, coordonnées (cachées quand le pied de l'accueil est là), légende du logo
  setPhase(p);
  hudL.style.opacity = (0.8 * (1 - heroVis) * clamp01((p - 0.03) / 0.01) * (p > 0.28 && p < 0.81 ? 0 : 1)).toFixed(3);
  hud.style.opacity = 1;
  // projets
  const pv = clamp01((p - 0.29) / 0.03) * (1 - clamp01((p - 0.79) / 0.03));
  projUI.style.opacity = pv; projUI.style.visibility = pv > 0.01 ? 'visible' : 'hidden';
  if (pv > 0) setProject(THREE.MathUtils.clamp(Math.round(focusAt(p)), 0, NP - 1));
  const ev = atEnd ? ease(clamp01((endClock - 1.2) / 0.7)) : 0; // le contact arrive juste après « Votre projet »
  endUI.style.opacity = ev; endUI.style.visibility = ev > 0.01 ? 'visible' : 'hidden';
}

// petites pauses : pendant que chaque texte est affiché, la scène s'arrête un instant (le défilement continue).
// La page ne s'allonge pas : le reste est à peine resserré pour compenser.
const SERV_W = 0.17; // longueur des Services, pendant la redescente (entre « Qui sommes-nous » et « Travaillez avec nous »)
const HOLDS = [[0.07, 0.03], [0.1325, 0.03], [0.195, 0.03], [0.85, SPACE_W, true], [0.888, 0.03], [0.9075, SERV_W, 'sv'], [0.9325, 0.03], [0.985, 0.1]]; // la dernière : « Votre projet » reste à l'écran // la 4e = l'espace
const HOLD_SUM = HOLDS.reduce((a, h) => a + h[1], 0);
function sceneFromRaw(s) {
  let t = s * (1 + HOLD_SUM);
  spT = 0; svT = 0;
  for (const [c, w, sp] of HOLDS) { if (t < c) return t; if (t < c + w) { if (sp === true) spT = Math.max(1e-4, spMap((t - c) / w)); else if (sp) svT = Math.max(1e-4, (t - c) / w); return c; } t -= w; }
  return Math.min(1, t);
}
const rawFromScene = p => { let t = p; for (const [c, w] of HOLDS) if (p > c) t += w; return t / (1 + HOLD_SUM); };
const inText = p => TX_TIMES.some(([a, b]) => p > a - 0.01 && p < b + 0.01);
const SCENE_END = 0.9573; // la scène (espace et Services compris) occupe 96 % de la page ; ensuite le contact de fin
let sceneP = 0;

/* ---------------------------------------------------------------- ouverture : le logo tombe du ciel */
const intro = { t: REDUCED ? 99 : -0.9, done: REDUCED, landed: REDUCED };
const FALL_T = 1.9, FALL_H = 4.5;
const impact = { age: 99, strength: 0 };
const spring = { y: 0, v: 0, pitch: 0, pv: 0 };
function land(strength = 1) {
  impact.age = 0; impact.strength = strength;
  spring.v -= 0.95 * strength; spring.pv -= 9 * strength;
  if (titleClock < 0) titleClock = 0;
  else if (sceneP > 0.95) titleClock = Math.max(titleClock, 2); // lettres déjà là
}
if (REDUCED) { titleClock = 5; }

/* ---------------------------------------------------------------- champ de la souris */
const fieldCam = new THREE.Camera();
const quad = new THREE.PlaneGeometry(2, 2);
const fadeMesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({
  uniforms: { uA: { value: 0 } }, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(uA); }',
}));
const stampMesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({
  uniforms: { uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uR: { value: 0.6 }, uS: { value: 1 }, uFieldB: U.uFieldB },
  depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform vec2 uA, uB; uniform float uR, uS; uniform vec4 uFieldB; varying vec2 vUv;
    void main(){
      vec2 p = uFieldB.xy + vUv / uFieldB.zw;
      vec2 ab = uB - uA; float h = clamp(dot(p - uA, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0);
      float d = length(p - uA - ab * h);
      gl_FragColor = vec4(exp(-d * d / (uR * uR)) * uS);
    }`,
}));
fadeMesh.frustumCulled = stampMesh.frustumCulled = false;
let stampPrev = null;
function updateField(dt) {
  renderer.setRenderTarget(fieldRT);
  const ac = renderer.autoClear; renderer.autoClear = false;
  fadeMesh.material.uniforms.uA.value = dt / 1.5; // se relève en 1,5 s environ
  renderer.render(fadeMesh, fieldCam);
  const idle = (performance.now() - lastMove) / 1000;
  camera.updateMatrixWorld();
  const h = camera.position.y < 20 && idle < 0.7 ? hitHill() : null;
  if (h) {
    const dist = h.distanceTo(camera.position);
    const u = stampMesh.material.uniforms;
    u.uB.value.set(h.x, h.z);
    u.uA.value.copy(stampPrev && stampPrev.distanceTo(u.uB.value) < 3 ? stampPrev : u.uB.value);
    u.uR.value = 0.5 + dist * 0.035;
    u.uS.value = 1 - clamp01((idle - 0.3) / 0.4);
    renderer.render(stampMesh, fieldCam);
    stampPrev = (stampPrev || new THREE.Vector2()).copy(u.uB.value);
  } else stampPrev = null;
  renderer.autoClear = ac;
  renderer.setRenderTarget(null);
}
renderer.setRenderTarget(fieldRT); renderer.clear(); renderer.setRenderTarget(null);
// même trace pour les bustes, mais vue de l'écran (coordonnées en hauteurs d'écran)
const trailStamp = new THREE.Mesh(quad, stampMesh.material.clone());
trailStamp.frustumCulled = false;
let trailPrev = null;
function sizeTrail() {
  trailRT.setSize(192, Math.max(64, Math.round(192 * innerHeight / innerWidth)));
  bustU.uTexel.value.set(1 / trailRT.width, 1 / trailRT.height);
  trailStamp.material.uniforms.uFieldB.value.set(0, 0, innerHeight / innerWidth, 1);
  renderer.setRenderTarget(trailRT); renderer.clear(); renderer.setRenderTarget(null); trailPrev = null;
}
function updateTrail(dt) {
  renderer.setRenderTarget(trailRT);
  const ac = renderer.autoClear; renderer.autoClear = false;
  fadeMesh.material.uniforms.uA.value = dt / 1.5;
  renderer.render(fadeMesh, fieldCam);
  const idle = (performance.now() - lastMove) / 1000;
  if (idle < 0.7) {
    const u = trailStamp.material.uniforms;
    u.uB.value.set(mouse.x / innerHeight, 1 - mouse.y / innerHeight);
    u.uA.value.copy(trailPrev && trailPrev.distanceTo(u.uB.value) < 0.5 ? trailPrev : u.uB.value);
    u.uR.value = innerWidth < 700 ? 0.11 : 0.085;
    u.uS.value = 1 - clamp01((idle - 0.3) / 0.4);
    renderer.render(trailStamp, fieldCam);
    trailPrev = (trailPrev || new THREE.Vector2()).copy(u.uB.value);
  } else trailPrev = null;
  renderer.autoClear = ac;
  renderer.setRenderTarget(null);
}

/* ---------------------------------------------------------------- boucle */
const cam = { x: camHero.x, y: camHero.y + 1.4, z: camHero.z, pitch: 40, yaw: 0, roll: 0 };
const lt = { pos: new THREE.Vector3(), rot: new THREE.Euler(), vis: true };
const logoCur = { pos: LOGO_REST.clone().add(new THREE.Vector3(0, FALL_H, 0)), rot: new THREE.Euler(), s: 1 };
let lastP = 0, wasAirborne = false, vel = 0, time = 0;
let last = performance.now();
const frameTimes = [];

function tick(now) {
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (galState.full) return; // la galerie couvre tout : la colline se repose
  if (DEBUG && window.__fixedDt) dt = window.__fixedDt;
  time += dt;
  readScroll(dt);
  const pr = DEBUG && window.__p != null ? window.__p : progress;
  const p = sceneFromRaw(Math.min(1, pr / SCENE_END)), q = clamp01((pr - SCENE_END) / (1 - SCENE_END)); sceneP = p;
  vel += ((p - lastP) / Math.max(dt, 1e-3) - vel) * 0.15; lastP = p;

  // --- ouverture
  if (!intro.done) {
    if (p > 0.03) { intro.done = intro.landed = true; titleClock = Math.max(titleClock, 3); }
    intro.t += dt;
  }
  const k = 1 - Math.exp(-dt * 8);
  const T = zoomCam(camTarget(p), dt);

  if (!intro.done) {
    // arrivée calme, comme la redescente : le logo descend doucement face à nous, la caméra descend avec lui
    // (de tout près au-dessus jusqu'à la position d'accueil) et il se pose en douceur dans l'herbe
    const u = clamp01(intro.t / FALL_T), ey = 0.5 - 0.5 * Math.cos(Math.PI * u), e = ease(u);
    lt.pos.copy(LOGO_REST); lt.pos.y += FALL_H * (1 - ey);
    lt.rot.set(REST_ROT.x + Math.sin(u * Math.PI) * 0.18, REST_ROT.y + Math.sin(u * Math.PI * 2) * 0.35, REST_ROT.z + Math.sin(u * Math.PI * 3) * 0.05);
    lt.vis = true;
    if (u >= 1 && !intro.landed) { intro.landed = true; land(0.45); }
    _cp.copy(camHero); _cp.y += 1.4 * (1 - e);
    const a = aim(_cp, _ap.copy(lt.pos).add(_v.set(0, 1.0 * e, 0)));
    cam.x = _cp.x; cam.y = _cp.y; cam.z = _cp.z;
    cam.pitch = a.pitch; cam.yaw = 0; cam.roll = 0;
    logoCur.pos.copy(lt.pos); logoCur.rot.copy(lt.rot);
    if (intro.landed && intro.t > FALL_T + 1.2) intro.done = true;
  } else {
    for (const c of CH) cam[c] += (T[c] - cam[c]) * k;
    logoTarget(p, lt);
    if (lt.vis) {
      const kl = logo.visible ? k : 1; // il réapparaît directement à sa place, sans traverser le ciel
      logoCur.pos.lerp(lt.pos, kl); logoCur.s += ((lt.scale ?? 1) - logoCur.s) * kl;
      logoCur.rot.set(logoCur.rot.x + (lt.rot.x - logoCur.rot.x) * kl, logoCur.rot.y + (lt.rot.y - logoCur.rot.y) * kl, logoCur.rot.z + (lt.rot.z - logoCur.rot.z) * kl);
    }
  }
  logo.visible = lt.vis;
  // nouvel atterrissage à la fin du défilement
  const airborne = logoCur.pos.y - LOGO_REST.y > 0.06;
  if (intro.done && wasAirborne && !airborne && p > 0.9) { land(0.85); wasAirborne = false; }
  if (logoCur.pos.y - LOGO_REST.y > 0.6) wasAirborne = true;

  // ressort de l'atterrissage (c'est nous qui nous posons)
  for (let st = Math.ceil(dt / (1 / 240)), h = dt / st; st > 0; st--) { // pas fixes : stable même si une image traîne
    spring.v += (-spring.y * 120 - spring.v * 11) * h; spring.y += spring.v * h;
    spring.pv += (-spring.pitch * 90 - spring.pv * 10) * h; spring.pitch += spring.pv * h;
  }
  impact.age += dt;
  let bounce = 0;
  if (impact.age < 1.2) bounce = 0.07 * Math.exp(-impact.age * 5) * Math.abs(Math.sin(impact.age * 13)) * impact.strength;

  // souris : léger regard vers le curseur
  const mx = (mouse.x / innerWidth - 0.5), my = (mouse.y / innerHeight - 0.5);
  const look = (camera.position.y < 20 && Math.abs(mouse.x) < 1e4) ? 1 : 0.4;
  camera.position.set(cam.x + spring.y * 0.0, cam.y + spring.y * 0.32, cam.z);
  camera.rotation.set((cam.pitch + spring.pitch - my * 1.4 * look) * DEG, (cam.yaw - mx * 2.2 * look) * DEG, cam.roll * DEG);

  logo.position.copy(logoCur.pos); logo.position.y += bounce;
  logo.rotation.copy(logoCur.rot); logo.scale.setScalar(logoCur.s);
  if (impact.age < 1.5) logo.rotation.z += Math.sin(impact.age * 16) * Math.exp(-impact.age * 4.5) * 0.06 * impact.strength;

  // uniformes de l'herbe
  U.uTime.value = time;
  const tNow = performance.now();
  if (grass.visible || camera.position.y < 30) updateField(dt);
  U.uImpact.value.set(LOGO_REST.x, LOGO_REST.z, impact.age, impact.strength);
  const hAbove = Math.max(0, logo.position.y - LOGO_REST.y);
  U.uLogo.value.set(logo.position.x, logo.position.z, logo.visible ? hAbove : 50, logo.visible ? clamp01(1 - hAbove / 0.5) : 0);
  // vent plus fort pendant la montée
  U.uWind.value.set(0.55, -0.25).multiplyScalar(1 + Math.min(1.2, Math.abs(vel) * 18));

  // visibilité par zone
  const low = camera.position.y < 30;
  grass.visible = flowers.visible = ground.visible = low;
  groundGlassFrame(performance.now() / 1000, low);
  const high = camera.position.y > 38;
  const f = focusAt(p);
  cards.forEach((c, i) => {
    c.visible = high;
    if (!high) return;
    // devant : apparaissent au loin ; dépassées : s'écartent et s'effacent avant de frôler la caméra
    const ahead = i - f, passed = Math.max(0, f - i - 0.04);
    const fadeOut = 1 - clamp01((p - 0.80) / 0.025);
    c.material.uniforms.uOpacity.value = (ahead >= 0 ? clamp01(1.7 - ahead * 0.38) : clamp01(1 - passed * 4)) * fadeOut;
    c.position.x = cardX(i) * (1 + passed * 2.5);
    c.visible = c.material.uniforms.uOpacity.value > 0.003;
    c.material.uniforms.uBend.value += (THREE.MathUtils.clamp(vel * 6, -1, 1) - c.material.uniforms.uBend.value) * 0.1;
    c.userData.hover += ((hovered === c ? 1 : 0) - c.userData.hover) * 0.12;
    c.material.uniforms.uHover.value = c.userData.hover;
    c.rotation.x = c.userData.hover * my * -0.12;
    c.rotation.y = -cardX(i) * 0.1 + c.userData.hover * mx * 0.18;
  });
  if (high) { hovered = pickCard(); canvas.classList.toggle('hover', !!hovered); } else if (hovered) { hovered = null; canvas.classList.remove('hover'); }

  // nuages : fondus près de la caméra pour qu'on les traverse sans à-coup
  const cy = camera.position.y;
  const spc0 = ease(clamp01((cy - 72) / 50));
  // à la redescente, sous la nappe : presque plus de nuages (demandé par gab), seulement la nappe au-dessus et l'horizon
  const descending = spT > 0.86 || (spT === 0 && p > 0.85);
  const zoneVis = { hero: descending ? 0.5 : 1, ascent: clamp01((cy - 2) / 6) * (descending ? 0.08 : 1), floor: clamp01((cy - 45) / 2) }; // la nappe peinte n'existe que vue d'en haut : d'en bas, c'est le dessous plein de la mer de nuages
  // traversée de la mer de nuages : un voile blanc quand la caméra est dans la nappe (à la montée et à la redescente)
  mistEl.style.opacity = Math.min(1, Math.max(0, 1 - (Math.abs(cy - 48) - 1.6) / 3.2)).toFixed(3);
  // il ne neige qu'à la redescente, sous la mer de nuages, et ça ne s'arrête plus jusqu'à la fin
  snowU.uAlpha.value = descending ? ease(clamp01((SEA_Y - 2 - cy) / 8)) : 0;
  air.visible = snowU.uAlpha.value > 0.002;
  if (svT > 0 && !busts.visible) updateTrail(dt);
  // nappes pleines : elles suivent la caméra à l'horizontale, s'éteignent dans l'espace
  for (const m of decks) { m.position.x = Math.round(camera.position.x / DECK_CELL) * DECK_CELL; m.position.z = Math.round(camera.position.z / DECK_CELL) * DECK_CELL; } // posée sur la grille : le relief ne glisse pas
  deckU.uCamP.value.copy(camera.position); deckU.uA.value = (1 - clamp01(spc0 * 2.2)) * (descending ? 1 : clamp01((cy - 8) / 8)); // pas de plafond au-dessus de la colline au début
  deckU.uLit.value.copy(LOOK.cloud).multiplyScalar(1 - 0.72 * spc0);
  for (const m of decks) m.visible = deckU.uA.value > 0.003;
  for (const s of clouds) {
    const d = s.position.distanceTo(camera.position);
    const o = clamp01((d - s.userData.fade * 0.4) / s.userData.fade) * zoneVis[s.userData.zone] * (1 - clamp01(spc0 * 2.2)); // pas de nuage dans l'espace
    s.visible = o > 0.005; s.material.opacity = o;
    if (s.visible) s.material.color.copy(LOOK.cloud).multiplyScalar(1 - 0.72 * spc0); // plus sombres sous le ciel noir
  }
  sky.position.copy(camera.position);
  // l'espace : le ciel s'assombrit avec l'altitude, les étoiles apparaissent
  const spc = spc0;
  skyMat.uniforms.uSpace.value = spc;
  const envWant = spc > 0.35 ? envSpace : (U.uSet.value > 0.5 ? envSet : envDay);
  if (scene.environment !== envWant) scene.environment = envWant;
  hemi.groundColor.lerpColors(HEMI_GROUND, HEMI_GROUND_SPACE, spc);
  bustU.uAlpha.value = spc * ease(clamp01((cy - (Cs.y - 45)) / 38)); // les étoiles des bustes n'apparaissent qu'en haut : pas de nappe vue d'en dessous
  starField.material.uniforms.uA.value = spc; bustU.uT.value = time; bustU.uPR.value = dpr;
  starField.visible = busts.visible = spc > 0.002; starField.position.copy(camera.position);
  if (busts.visible) {
    const sp = spT;
    bustU.uForm.value = clamp01((sp - 0.33) / 0.29); // lent : les étoiles mettent du temps à venir
    bustU.uPush.value = bustU.uForm.value;
    // cassés quand le logo traverse leur plan (lu sur le logo affiché : ça colle à ce qu'on voit, et ça se répare si on remonte)
    const fell = sp > 0.72 || (sp === 0 && p > 0.85 && p < 0.9);
    bustU.uBreak.value = fell && logo.visible ? clamp01((Bc.y + 1.6 - logo.position.y) / 8) : 0;
    bustU.uHit.value.set(logo.position.x - Bc.x, Math.max(logo.position.y - Bc.y, -3) + 0.4, 0);
    updateTrail(dt);
  }
  // coucher de soleil : arrive pendant la redescente, reste à la fin, repart si on remonte
  // (l'espace le fait avancer : on en ressort déjà au coucher, sans passer par un ciel terne)
  const sk = spT > 0 ? 0.31 + 0.39 * ease(spT) : p < 0.85 ? ease(clamp01((p - 0.80) / 0.13)) : 0.7 + 0.3 * ease(clamp01((p - 0.85) / 0.08));
  if (Math.abs(sk - U.uSet.value) > 1e-4 || sk === 0 && U.uSet.value !== 0) {
    setLook(sk);
    sunLight.position.copy(SUN).multiplyScalar(12).add(CREST);
    sunLight.color.lerpColors(LIGHT_DAY, LIGHT_SET, sk); sunLight.intensity = 3.1 - sk * 0.9;
    hemi.color.lerpColors(HEMI_DAY, HEMI_SET, sk);
    hemi.intensity = 0.5 + sk * 0.35;
  }

  updateUI(p, dt, q);
  updateBustUI();
  if (!(DEBUG && window.__skip)) renderer.render(scene, camera);

  // qualité adaptative : on baisse la définition si ça rame
  frameTimes.push(dt); if (frameTimes.length > 90) frameTimes.shift();
  if (frameTimes.length === 90 && !DEBUG) {
    const slow = frameTimes.filter(t => t > 0.024).length;
    if (slow > 45 && dpr > 0.8) { dpr = Math.max(0.8, dpr - 0.2); renderer.setPixelRatio(dpr); frameTimes.length = 0; }
  }
}

function resize() { txShiftPx = -1;
  renderer.setSize(innerWidth, innerHeight, false);
  sizeTrail();
  frameSetup();
}
addEventListener('resize', resize);
resize();

document.addEventListener('visibilitychange', () => {
  if (!ready || DEBUG) return;
  if (document.hidden) renderer.setAnimationLoop(null);
  else { last = performance.now(); renderer.setAnimationLoop(tick); }
});

// chargement : textures, compilation de tous les shaders, quelques images de rodage hors écran,
// mesure de la vitesse de l'appareil pour choisir la définition, puis le rideau se lève et le logo tombe.
await Promise.race([Promise.all([loadCardTextures(), loadBusts().catch(() => {})]), new Promise(r => setTimeout(r, 9000))]);
await (document.fonts ? document.fonts.ready : Promise.resolve());
cards.forEach(c => c.visible = true); busts.visible = starField.visible = true;
await renderer.compileAsync(scene, camera).catch(() => {});
setLoad(0.82);
{ // rodage : on dessine une fois chaque zone (herbe, montée, projets) pour qu'aucune ne saccade la première fois
  const save = camera.position.clone(), rot = camera.rotation.clone();
  const poses = [[0, camHero.y, camHero.z, heroPitch()], [0, 26, 0, 30], [0, SKY_Y, cardZ(0) + cardDist, 0], [Cs.x, Cs.y, Cs.z, -1]];
  for (const [x, y, z, pt] of poses) { camera.position.set(x, y, z); camera.rotation.set(pt * DEG, 0, 0); camera.updateMatrixWorld(); renderer.render(scene, camera); await nextFrame(); }
  camera.position.copy(save); camera.rotation.copy(rot);
}
cards.forEach(c => c.visible = false); busts.visible = starField.visible = false;
setLoad(0.9);
if (!DEBUG) { // banc d'essai : 6 images de l'herbe, chronométrées avec la carte graphique synchronisée
  const gl = renderer.getContext(), px = new Uint8Array(4);
  camera.position.copy(camHero); camera.rotation.set(heroPitch() * DEG, 0, 0); camera.updateMatrixWorld();
  const t0 = performance.now();
  for (let i = 0; i < 6; i++) { renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const ms = (performance.now() - t0) / 6;
  if (ms > 38) { dpr = Math.min(dpr, 0.85); grass.geometry.instanceCount = Math.round(BLADES * 0.5); }
  else if (ms > 20) { dpr = Math.min(dpr, 1.1); grass.geometry.instanceCount = Math.round(BLADES * 0.72); }
  else if (ms > 12) dpr = Math.min(dpr, 1.35);
  renderer.setPixelRatio(dpr);
}
setLoad(1);
await new Promise(r => setTimeout(r, 250));
scrollTo(0, 0); sCur = 0; scrollReady = true;
document.documentElement.classList.add('loaded');
canvas.classList.add('on');
ready = true;
last = performance.now();
if (DEBUG) { window.__tick = t => tick(t); window.__openBio = i => openBio(i); window.__state = { intro, cam, logoCur }; window.__dbg = () => JSON.stringify({ h: hitHill(), lastMove, now: performance.now(), m: mouseN, cy: camera.position.y }); window.__field = () => { const b = new Uint8Array(256 * 160 * 4); renderer.readRenderTargetPixels(fieldRT, 0, 0, 256, 160, b); let m = 0, n = 0; for (let i = 0; i < b.length; i += 4) { m = Math.max(m, b[i]); if (b[i] > 20) n++; } return [m, n]; }; window.__openServ = k => openServ(k); window.__pos = () => JSON.stringify([camera.position, logo.position, sceneP, spT]); window.__ready = true; }
else renderer.setAnimationLoop(tick);
}
