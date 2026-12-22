// Obtura, la descente sous la neige : copie de la redescente de test5 (logo, ciel, colline d'herbe) avec de la neige.
// Les flocons s'empilent pour écrire les quatre services, se défont, puis se posent sur les brins d'herbe.
// Tout suit le défilement et se rejoue à l'envers si on remonte ; seule la neige de fond tombe toute seule.
import * as THREE from 'three';
import { SVGLoader } from '../../obtura/vendor/three/SVGLoader.js';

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
let dpr = DEBUG ? 1 : Math.min(devicePixelRatio || 1, MOBILE ? 1.35 : 1.75);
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

// la mer de nuages, entre l'espace et la neige : on la traverse, puis on la voit au-dessus de nous, c'est d'elle que tombe la neige
const SEA_Y = 105, NIGHT_CLOUD = new THREE.Color('#7f88c4'); // vue de nuit, d'en haut : bleutée
{ const R = rng(42), N = MOBILE ? 48 : 80;
  for (let i = 0; i < N; i++) cloud((R() - 0.5) * 140, SEA_Y - 4 + R() * 7, 14 - R() * 125, 26 + R() * 34, i, 7);
  // le cœur de la nappe, serré sur le trajet de la caméra : c'est lui qu'on voit défiler
  for (let i = 0; i < 26; i++) cloud((R() - 0.5) * 26, SEA_Y - 5 + R() * 9, 4 - R() * 40, 12 + R() * 16, i, 3.5);
  // nuages isolés sous la nappe, à toutes les hauteurs de la chute, et ceux de la colline
  for (let i = 0; i < 16; i++) { const sx = i % 2 ? 1 : -1, z = -45 - R() * 110; cloud(sx * (0.1 + 0.5 * R()) * -z, 10 + i * 5 + R() * 6, z, 16 + R() * 22, i, 8); }
  cloud(60, 26, -120, 95, 0); cloud(-85, 10, -160, 80, 1); cloud(-46, -6, -70, 44, 2); cloud(110, -2, -170, 70, 3); cloud(-20, 52, -190, 60, 1);
}
await nextFrame();
const grass = buildGrass(), flowers = buildFlowers(), ground = buildGround(), logo = buildLogo();
scene.add(ground, grass, flowers, logo);
const LOGO_REST = new THREE.Vector3(0.05, CREST.y + logo.userData.half - 0.06, HILL.cz + 0.15);
const REST_ROT = new THREE.Euler(-0.05, -0.34, 0.03);
setLoad(0.5);

const $ = s => document.querySelector(s);
const DEG = Math.PI / 180;
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const clamp01 = t => Math.min(1, Math.max(0, t));
const span = (s, a, b) => clamp01((s - a) / (b - a));

/* ---------------------------------------------------------------- étoiles (haut de la descente) */
const stars = (() => {
  const N = MOBILE ? 1600 : 3200, pos = new Float32Array(N * 3), rr = new Float32Array(N), r = rng(5);
  for (let i = 0; i < N; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos.set([s * Math.cos(a) * 900, u * 900, s * Math.sin(a) * 900], i * 3); rr[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rr, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 }, uTime: U.uTime, uPR: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute float aR; uniform float uA, uTime, uPR; varying float vA;
      void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .9999;
        vA = uA * (.25 + .75 * aR * aR) * (.65 + .35 * sin(uTime * (1. + aR * 2.) + aR * 70.)); gl_PointSize = uPR * (1. + 1.6 * aR * aR); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .1, d) * vA; if (a < .004) discard; gl_FragColor = vec4(vec3(a), 1.); }`,
  });
  const s = new THREE.Points(g, m); s.frustumCulled = false; s.renderOrder = -9; scene.add(s);
  return s;
})();

/* ---------------------------------------------------------------- la neige */
const SERVICES = [
  ['01', 'Création', 'CRÉATION', 'On part de votre métier et de vos clients pour dessiner un site qui vous ressemble, du premier croquis à la mise en ligne.', ['Atelier pour cadrer le projet', 'Maquettes sur mesure', 'Mise en ligne et nom de domaine']],
  ['02', 'Design', 'DESIGN', 'Une identité claire, des pages qui respirent et des détails soignés, pour qu’on ait envie de rester.', ['Identité et charte', 'Pages et parcours', 'Animations légères']],
  ['03', 'Développement', 'DÉVELOPPEMENT', 'Un site rapide, accessible et lisible sur tous les écrans, construit proprement pour durer.', ['Code sur mesure', 'Rapide sur téléphone', 'Bases du référencement']],
  ['04', 'Maintenance', 'MAINTENANCE', 'On reste là après la mise en ligne : mises à jour, sauvegardes, petites évolutions et conseils.', ['Mises à jour et sauvegardes', 'Petites évolutions', 'Un contact direct']],
];
const trailRT = new THREE.WebGLRenderTarget(192, 120, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
const snowU = {
  uPx: { value: 1 },                              // pixels par unité à 1 m (suit le champ de la caméra)
  uAlpha: { value: 0 }, uForm: { value: 0 }, uRel: { value: 0 }, uLand: { value: 0 }, uFall: { value: 0 },
  uCam: { value: new THREE.Vector3() }, uR: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uF: { value: new THREE.Vector3(0, 0, -1) },
  uW: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, // centre du mot (repère caméra : x, y) + hauteur + visibilité
  uFat: { value: MOBILE ? 1.45 : 1 }, uWide: { value: 1 }, uZoom: { value: 0 },
  tTrail: { value: trailRT.texture }, uTexel: { value: new THREE.Vector2(1 / 192, 1 / 120) },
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

/* ---------------------------------------------------------------- la descente (s = position dans la page, 0..1) */
const TOP_Y = 134, MID_Y = 80; // départ parmi les étoiles, arrêt des Services
const T1 = [0.02, 0.33], HOLD = [0.35, 0.70], T2 = [0.70, 0.93];
const OFF0 = new THREE.Vector3(0, 1.3, 6.4), OFFH = new THREE.Vector3().copy(camHero).sub(LOGO_REST);
const _v = new THREE.Vector3(), _cp = new THREE.Vector3();
let aspect = 1, svT = 0;
function aim(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  return { pitch: Math.atan2(dy, Math.hypot(dx, dz)) / DEG, yaw: Math.atan2(-dx, -dz) / DEG };
}
function logoTarget(s, out) { // toujours face à nous, avec un léger balancement
  const back = ease(span(s, 0.31, 0.40)) * (1 - ease(span(s, 0.68, 0.78))); // il recule un peu pour laisser la place aux mots
  const two = s > HOLD[0], v = two ? span(s, ...T2) : span(s, ...T1), ey = 0.5 - 0.5 * Math.cos(Math.PI * v);
  out.pos.set(LOGO_REST.x, two ? mix(MID_Y, LOGO_REST.y, ey) : mix(TOP_Y, MID_Y, ey), LOGO_REST.z);
  out.back = back;
  out.rot.set(REST_ROT.x + Math.sin(v * Math.PI) * 0.18, REST_ROT.y + Math.sin(v * Math.PI * 2) * 0.35, REST_ROT.z + Math.sin(v * Math.PI * 3) * 0.05);
  return out;
}
const _lt = { pos: new THREE.Vector3(), rot: new THREE.Euler() };
function camTarget(s) {
  logoTarget(s, _lt);
  const v = ease(span(s, ...T2));
  // sous la nappe, la caméra passe un peu plus bas que le logo et lève les yeux : on voit les nuages d'où tombe la neige
  _cp.copy(OFF0); _cp.y = mix(mix(OFF0.y, -1.9, ease(span(s, 0.15, 0.225))), 0.1, ease(span(s, 0.25, 0.345)));
  _cp.lerp(OFFH, v).add(_lt.pos);
  const a = aim(_cp, _v.copy(_lt.pos).add(new THREE.Vector3(0, v, 0)));
  return { x: _cp.x, y: _cp.y, z: _cp.z, pitch: a.pitch, yaw: a.yaw * (1 - v) };
}

/* ---------------------------------------------------------------- défilement (vitesse bridée, comme test5) */
const VMAX = 1.5, TX_TIMES = [[0.215, 0.34], [0.745, 0.88]];
const inText = s => TX_TIMES.some(([a, b]) => s > a - 0.01 && s < b + 0.01);
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
// une fois les mots formés, un petit coup de molette suffit pour les faire éclater : la zone où rien ne bouge
// (s de 0,49 à 0,625) est resserrée dans la page
const REST = [0.49, 0.625, 0.03], RCUT = REST[1] - REST[0] - REST[2];
const sceneOf = p => { const q = p * (1 - RCUT); return q < REST[0] ? q : q < REST[0] + REST[2] ? REST[0] + (q - REST[0]) * (REST[1] - REST[0]) / REST[2] : q + RCUT; };
let progress = 0, sCur = 0, firstScroll = true, scrollReady = false, sceneS = 0, vmS = VMAX;
const wheel = { on: false, y: 0 };
if (!REDUCED) addEventListener('wheel', e => {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault();
  if (!scrollReady) return;
  if (svz.who >= 0) { closeServ(); return; } // présentation ouverte : la molette fait juste revenir
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
  if (!wheel.on) { wheel.y = scrollY; wheel.on = true; }
  const lead = 0.35 * innerHeight; // pas de réserve : la molette ne prend qu'une petite avance
  wheel.y = Math.max(0, Math.min(maxScroll(), scrollY + lead, Math.max(scrollY - lead, wheel.y + Math.max(-260, Math.min(260, e.deltaY * unit)))));
}, { passive: false });
function readScroll(dt) {
  const VH = innerHeight;
  vmS += ((inText(sceneS) ? 0.8 : VMAX) - vmS) * (1 - Math.exp(-dt * 2.2));
  if (wheel.on) {
    const y = scrollY, d = wheel.y - y;
    if (Math.abs(d) < 0.5) { scrollTo(0, wheel.y); wheel.on = false; }
    else scrollTo(0, y + Math.max(-vmS * VH * dt, Math.min(vmS * VH * dt, d * (1 - Math.pow(1 - 0.12, dt * 60)))));
  }
  if (firstScroll || REDUCED) { sCur = scrollY; firstScroll = false; }
  else { const lim = vmS * VH * dt; sCur += Math.max(-lim, Math.min(lim, (scrollY - sCur) * (1 - Math.pow(1 - 0.16, dt * 60)))); }
  progress = clamp01(sCur / Math.max(1, maxScroll()));
}
document.querySelectorAll('[data-devis]').forEach(a => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const v = document.createElement('div'); v.className = 'devveil'; document.body.appendChild(v);
  requestAnimationFrame(() => { v.classList.add('on'); setTimeout(() => { location.href = a.href; }, 520); });
}));
addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('.devveil').forEach(v => v.remove()); });

/* ---------------------------------------------------------------- souris */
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
  mouse.set(e.clientX, e.clientY); lastMove = performance.now();
}, { passive: true });

/* ---------------------------------------------------------------- les Services : 4 mots de neige aux coins de l'écran */
const SV_D = 7, svz = { who: -1, shown: 0, k: 0, y0: 0, fov: 35 };
const servK = $('.svk'), svaEl = $('.sva');
const svBtns = SERVICES.map((S, k) => {
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${S[1]} : voir la présentation`);
  b.addEventListener('click', () => openServ(k)); $('.svbs').appendChild(b); return b;
});
if (MOBILE) servK.querySelector('span').textContent = '· touchez un mot';
const servOpenable = () => svT > 0.3 && svT < 0.84;
function openServ(k) {
  if (!servOpenable()) return;
  const S = SERVICES[k];
  svz.who = svz.shown = k; svz.y0 = scrollY; wheel.on = false;
  svaEl.className = 'sva ' + (k % 2 ? 'l' : 'r');
  svaEl.querySelector('.k').textContent = `(02) Services · ${S[0]} / 04`;
  svaEl.querySelector('h2').textContent = S[1];
  svaEl.querySelector('.d').textContent = S[3];
  svaEl.querySelector('ul').innerHTML = S[4].map(x => `<li>${x}</li>`).join('');
  svaEl.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => svaEl.classList.add('on'));
}
function closeServ() { svz.who = -1; svaEl.classList.remove('on'); svaEl.setAttribute('aria-hidden', 'true'); }
svaEl.querySelector('.back').addEventListener('click', closeServ);
canvas.addEventListener('click', closeServ);
addEventListener('keydown', e => { if (e.key === 'Escape') closeServ(); });
const _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _sw = new THREE.Vector3(), _sz = new THREE.Vector3(), _p = new THREE.Vector3();
const lag = { form: 0, rel: 0, land: 0, cover: 0 };
function snowFrame(s, dt) {
  if (svz.who >= 0 && (!servOpenable() || Math.abs(scrollY - svz.y0) > 60)) closeServ();
  // étapes lues sur le défilement, avec un léger retard : les flocons finissent leur course en douceur
  const kl = 1 - Math.exp(-dt * 3.2);
  lag.form += (span(s, 0.33, 0.475) - lag.form) * (1 - Math.exp(-dt * 2.4));
  lag.rel += (span(s, 0.63, 0.80) - lag.rel) * kl;
  lag.land += (span(s, 0.815, 0.95) - lag.land) * kl;
  lag.cover += (span(s, 0.86, 0.985) - lag.cover) * (1 - Math.exp(-dt * 1.6)); // l'herbe blanchit après les premiers flocons
  snowU.uForm.value = lag.form; snowU.uRel.value = lag.rel; snowU.uLand.value = lag.land; U.uSnow.value = ease(lag.cover);
  words.visible = lag.form > 0.002;
  // repère de la caméra avant tout zoom
  camera.updateMatrixWorld();
  camera.getWorldDirection(snowU.uF.value); snowU.uR.value.setFromMatrixColumn(camera.matrixWorld, 0); snowU.uUp.value.setFromMatrixColumn(camera.matrixWorld, 1);
  snowU.uCam.value.copy(camera.position);
  snowU.uFall.value = -camera.position.y * 0.35;
  svz.k += ((svz.who >= 0 ? 1 : 0) - svz.k) * (1 - Math.exp(-dt * 2.6)); if (svz.who < 0 && svz.k < 0.001) svz.k = 0;
  const z = ease(svz.k); snowU.uZoom.value = z;
  const hh = Math.tan(svz.fov * DEG / 2) * SV_D, hw = hh * aspect, tall = aspect < 0.9, t = time;
  snowU.uWide.value = Math.min(1, aspect);
  const on = lag.form > 0.35 && lag.rel < 0.2 && servOpenable();
  SERVICES.forEach((S, k) => {
    const sx = k % 2 ? 1 : -1, sy = k < 2 ? 1 : -1, ar = wordAR[k];
    let x, y; // une seule taille pour les quatre mots, réglée sur la largeur de l'écran
    const h = tall ? Math.min(hh * 0.12, hw * 1.8 / Math.max(...wordAR)) : Math.min(hh * 0.24, hw * 1.84 / (wordAR[2] + wordAR[3]));
    if (tall) { x = 0; y = [0.68, 0.47, -0.42, -0.63][k] * hh; }
    else { x = sx * (hw * 0.95 - h * ar / 2); y = (sy > 0 ? 0.64 : -0.62) * hh; }
    y += Math.sin(t * 0.45 + k) * 0.03;
    snowU.uW.value[k].set(x, y, h, svz.shown === k ? 1 : 1 - z);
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
    const sxs = tall ? 0 : svz.shown % 2 ? 1 : -1;
    logo.position.addScaledVector(snowU.uF.value, z * 6).addScaledVector(snowU.uUp.value, z * (svz.shown < 2 ? -2.2 : 2.6));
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

/* ---------------------------------------------------------------- textes */
const txs = [...document.querySelectorAll('.bt')].map((el, i) => ({ el, segs: [...el.querySelectorAll('.s')], rule: el.querySelector('.rule'), cuts: el.dataset.cut.split(',').map(Number), t: TX_TIMES[i] }));
const letters2 = [...document.querySelectorAll('.title.t2 .l i')], endUI = $('#contact'), hint = $('.hint'), scrim = $('.scrim'), mistEl = $('.mist'), hudL = $('.hud .hl'), hudR = $('.hud .hr');
let phaseNow = '', txShiftPx = 0, endClock = 0;
function setPhase(s) {
  const [n, name] = s < 0.12 ? ['01', 'Dans l’espace'] : s < 0.19 ? ['02', 'La mer de nuages'] : s < 0.35 ? ['03', 'Les premiers flocons'] : s < 0.70 ? ['04', 'Services'] : s < 0.92 ? ['05', 'Coucher de soleil'] : ['06', 'La neige se pose'];
  if (n === phaseNow) return; phaseNow = n;
  const old = hudR.querySelector('span:not(.out)');
  if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 650); }
  const sp = document.createElement('span'); sp.className = 'in'; sp.innerHTML = `<b>${n}</b>${name}`;
  hudR.appendChild(sp); void sp.offsetWidth; sp.classList.remove('in');
}
function updateUI(s, dt) {
  const VH = innerHeight; let shift = 0;
  // grands textes : le bloc monte du bas, dérive à peine, puis file vers le haut ; la phrase en valeur suit le défilement
  for (const x of txs) {
    const [a, b] = x.t, tin = span(s, a, a + 0.045), tout = span(s, b - 0.03, b);
    shift = Math.max(shift, ease(span(s, a - 0.02, a + 0.045)) * (1 - ease(span(s, b - 0.045, b + 0.015))));
    const vis = tin > 0 && tout < 1;
    x.el.style.visibility = vis ? 'visible' : 'hidden';
    if (!vis) continue;
    const y = (1 - ease(tin)) * 0.75 * VH - tout * tout * 1.25 * VH + (span(s, a, b) - 0.5) * -0.06 * VH;
    x.el.style.transform = `translateY(calc(${innerWidth > 700 ? '-50%' : '0%'} + ${y.toFixed(1)}px))`;
    x.rule.style.transform = `scaleX(${ease(clamp01(tin * 1.2 - 0.2)).toFixed(3)})`;
    x.segs.forEach((sg, i) => {
      const lo = i === 0 ? -1 : x.cuts[i - 1], hi = i < x.cuts.length ? x.cuts[i] : 2;
      sg.style.opacity = (0.3 + 0.7 * span(s, lo - 0.01, lo + 0.01) * (1 - span(s, hi - 0.01, hi + 0.01))).toFixed(3);
    });
  }
  // pendant un grand texte, la vue glisse vers la droite : le logo passe à droite du texte
  const sx = innerWidth > 700 ? shift * 0.2 * innerWidth : 0;
  scrim.style.opacity = shift.toFixed(3);
  if (Math.abs(sx - txShiftPx) > 0.05) {
    txShiftPx = sx;
    if (sx > 0.05) camera.setViewOffset(innerWidth, innerHeight, -sx, 0, innerWidth, innerHeight); else camera.clearViewOffset();
  }
  // sur terre : « Votre projet » tombe lettre par lettre, puis le contact
  endClock = s > 0.935 ? endClock + dt : Math.max(0, endClock - dt * 3);
  letters2.forEach((l, i) => { const k = 1 - Math.pow(1 - clamp01(endClock - i * 0.07), 4); l.style.transform = `translateY(${((1 - k) * -115).toFixed(2)}%)`; });
  const ev = ease(clamp01((endClock - 1.2) / 0.7));
  endUI.style.opacity = ev; endUI.style.visibility = ev > 0.01 ? 'visible' : 'hidden';
  document.documentElement.classList.toggle('onsnow', s > 0.93 && lag.cover > 0.35);
  hudL.style.opacity = (0.8 * (1 - shift) * (1 - span(s, 0.90, 0.93)) * (1 - clamp01(svz.k * 3))).toFixed(3);
  hint.style.opacity = (0.8 * (1 - span(s, 0.01, 0.05))).toFixed(3);
  setPhase(s);
}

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
  snowU.uTexel.value.set(1 / trailRT.width, 1 / trailRT.height);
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
const CH = ['x', 'y', 'z', 'pitch', 'yaw'], cam = camTarget(0), lt = { pos: new THREE.Vector3(), rot: new THREE.Euler() };
const logoCur = { pos: logoTarget(0, lt).pos.clone(), rot: lt.rot.clone() };
const impact = { age: 99, strength: 0 }, spring = { y: 0, v: 0, pitch: 0, pv: 0 };
let wasAirborne = true, last = performance.now(), time = 0, lookK = -1;
const frameTimes = [];
function tick(now) {
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (DEBUG && window.__fixedDt) dt = window.__fixedDt;
  time += dt;
  readScroll(dt);
  const s = sceneS = DEBUG && window.__p != null ? window.__p : sceneOf(progress);
  svT = s > HOLD[0] && s < HOLD[1] ? span(s, ...HOLD) : 0;
  const k = 1 - Math.exp(-dt * 8), T = camTarget(s);
  for (const c of CH) cam[c] += (T[c] - cam[c]) * k;
  logoTarget(s, lt);
  logoCur.pos.lerp(lt.pos, k);
  for (const c of ['x', 'y', 'z']) logoCur.rot[c] += (lt.rot[c] - logoCur.rot[c]) * k;

  // il se pose : petit rebond, onde dans l'herbe
  const above = logoCur.pos.y - LOGO_REST.y;
  if (wasAirborne && above <= 0.06) { impact.age = 0; impact.strength = 0.85; spring.v -= 0.81; spring.pv -= 7.6; wasAirborne = false; }
  if (above > 0.6) wasAirborne = true;
  for (let st = Math.ceil(dt * 240), h = dt / st; st > 0; st--) {
    spring.v += (-spring.y * 120 - spring.v * 11) * h; spring.y += spring.v * h;
    spring.pv += (-spring.pitch * 90 - spring.pv * 10) * h; spring.pitch += spring.pv * h;
  }
  impact.age += dt;
  const mx = mouse.x / innerWidth - 0.5, my = mouse.y / innerHeight - 0.5, lk = camera.position.y < 20 ? 1 : 0.4 * (1 - svz.k);
  camera.position.set(cam.x, cam.y + spring.y * 0.32, cam.z);
  camera.rotation.set((cam.pitch + spring.pitch - my * 1.4 * lk) * DEG, (cam.yaw - mx * 2.2 * lk) * DEG, 0);
  logo.position.copy(logoCur.pos); logo.position.z -= lt.back * 2.6; logo.position.y -= lt.back * 0.45; logo.rotation.copy(logoCur.rot);
  if (impact.age < 1.5) {
    logo.position.y += 0.07 * Math.exp(-impact.age * 5) * Math.abs(Math.sin(impact.age * 13)) * impact.strength;
    logo.rotation.z += Math.sin(impact.age * 16) * Math.exp(-impact.age * 4.5) * 0.06 * impact.strength;
  }

  U.uTime.value = time;
  const cy = camera.position.y, low = cy < 30;
  grass.visible = flowers.visible = ground.visible = low;
  if (low) updateField(dt);
  U.uImpact.value.set(LOGO_REST.x, LOGO_REST.z, impact.age, impact.strength);
  const hA = Math.max(0, logo.position.y - LOGO_REST.y);
  U.uLogo.value.set(logo.position.x, logo.position.z, hA, clamp01(1 - hA / 0.5));

  // le ciel : la nuit étoilée devient le coucher de soleil, les étoiles laissent la place aux flocons
  const spc = ease(clamp01((cy - (SEA_Y + 1)) / 20));
  sky.position.copy(camera.position); stars.position.copy(camera.position);
  skyMat.uniforms.uSpace.value = spc;
  stars.material.uniforms.uA.value = spc; stars.material.uniforms.uPR.value = dpr; stars.visible = spc > 0.002;
  snowU.uAlpha.value = ease(clamp01((SEA_Y - 2 - cy) / 8)); // il ne neige que sous la mer de nuages, et ça ne s'arrête plus
  const envWant = spc > 0.05 ? envSpace : envSet;
  if (scene.environment !== envWant) scene.environment = envWant;
  hemi.groundColor.lerpColors(HEMI_GROUND, HEMI_GROUND_SPACE, spc);
  const sk = s < 0.35 ? 0.35 + 0.58 * ease(s / 0.35) : 0.93 + 0.07 * ease(span(s, 0.35, 0.85));
  if (Math.abs(sk - lookK) > 1e-4) {
    lookK = sk; setLook(sk);
    sunLight.position.copy(SUN).multiplyScalar(12).add(CREST);
    sunLight.color.lerpColors(LIGHT_DAY, LIGHT_SET, sk); sunLight.intensity = 3.1 - sk * 0.9;
    hemi.color.lerpColors(HEMI_DAY, HEMI_SET, sk); hemi.intensity = 0.5 + sk * 0.35;
  }
  // nuages fondus près de la caméra, plus légers une fois dessous pour laisser lire les mots
  const below = clamp01((SEA_Y - 4 - cy) / 10);
  mistEl.style.opacity = (Math.max(0, 1 - Math.abs(cy - (SEA_Y - 2)) / 8) ** 1.2 * 0.94).toFixed(3);
  for (const c of clouds) {
    const o = clamp01((c.position.distanceTo(camera.position) - c.userData.fade * 0.4) / c.userData.fade) * (1 - 0.4 * below) * (1 - 0.65 * ease(svz.k));
    c.visible = o > 0.005; c.material.opacity = o;
    if (c.visible) c.material.color.copy(LOOK.cloud).lerp(NIGHT_CLOUD, spc);
  }
  updateUI(s, dt);
  snowFrame(s, dt);
  if (svT > 0) updateTrail(dt);
  if (!(DEBUG && window.__skip)) renderer.render(scene, camera);

  // qualité adaptative : on baisse la définition si ça rame
  frameTimes.push(dt); if (frameTimes.length > 90) frameTimes.shift();
  if (frameTimes.length === 90 && !DEBUG && dpr > 0.8 && frameTimes.filter(t => t > 0.024).length > 45) { dpr = Math.max(0.8, dpr - 0.2); renderer.setPixelRatio(dpr); frameTimes.length = 0; }
}
function resize() {
  txShiftPx = -1; camera.clearViewOffset();
  renderer.setSize(innerWidth, innerHeight, false); sizeTrail();
  aspect = innerWidth / innerHeight;
  camera.fov = svz.fov = aspect < 0.8 ? 50 : aspect < 1.2 ? 42 : 35;
  camera.aspect = aspect; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
document.addEventListener('visibilitychange', () => {
  if (!ready || DEBUG) return;
  if (document.hidden) renderer.setAnimationLoop(null); else { last = performance.now(); renderer.setAnimationLoop(tick); }
});

// chargement : shaders compilés, une image de rodage par zone, banc d'essai pour choisir la définition
await document.fonts.ready;
await renderer.compileAsync(scene, camera).catch(() => {});
setLoad(0.88);
for (const y of [TOP_Y, MID_Y, camHero.y]) { camera.position.set(0, y, camHero.z); camera.updateMatrixWorld(); renderer.render(scene, camera); await nextFrame(); }
if (!DEBUG) {
  const gl = renderer.getContext(), px = new Uint8Array(4), t0 = performance.now();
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
document.documentElement.classList.add('loaded'); canvas.classList.add('on');
ready = true; last = performance.now();
if (DEBUG) { window.__tick = tick; window.__openServ = openServ; window.__mouse = (x, y) => { mouseN.set(x * 2 - 1, 1 - y * 2); mouse.set(x * innerWidth, y * innerHeight); lastMove = performance.now(); }; window.__ready = true; }
else renderer.setAnimationLoop(tick);
}
