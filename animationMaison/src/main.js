import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';

import { makeTextures, makeMaterials } from './materials.js';
import { buildHouse } from './house.js';
import { buildFurniture } from './furniture.js';
import { ROOMS, PRODUCTS, fmtPrice } from './products.js';
import { START, STOPS, SEGMENTS, OUTRO, cruise, handheld, roomAt } from './tour.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const isMobile = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEBUG = params.has('debug');

/* ------------------------------------------------------------------ rendu */
const canvas = $('#gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
} catch (e) {
  document.body.classList.add('no-webgl');
  throw e;
}
let pixelRatio = Math.min(devicePixelRatio, isMobile ? 1.35 : 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 300);
camera.position.copy(START.pos); camera.lookAt(START.look);

/* --------------------------------------------------------------- chargement */
const progressEl = $('#load-pct'), barEl = $('#load-bar');
let loaded = 0, total = 1;
const manager = new THREE.LoadingManager();
manager.onProgress = (_u, l, t) => { loaded = l; total = t; setProgress(l / t * 0.8); };
function setProgress(p) { const v = Math.round(p * 100); progressEl.textContent = String(v).padStart(2, '0'); barEl.style.transform = `scaleX(${p})`; }

const texLoader = new THREE.TextureLoader(manager);
const gltfLoader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
// ciel HDR compacté : moitié gauche = couleur (racine carrée), moitié droite = multiplicateur (x 32)
function loadSky(url) {
  return new Promise((res, rej) => new THREE.ImageLoader(manager).load(url, (img) => {
    const w = img.width / 2, h = img.height, c = document.createElement('canvas'); c.width = img.width; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const src = x.getImageData(0, 0, img.width, h).data, out = new Float32Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
      const a = (y * img.width + i) * 4, b = (y * img.width + i + w) * 4, o = ((h - 1 - y) * w + i) * 4;
      const m = (src[b] / 255) ** 2 * 32;
      out[o] = (src[a] / 255) ** 2 * m; out[o + 1] = (src[a + 1] / 255) ** 2 * m; out[o + 2] = (src[a + 2] / 255) ** 2 * m; out[o + 3] = 1;
    }
    const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.FloatType);
    t.colorSpace = THREE.LinearSRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    res(t);
  }, undefined, rej));
}
const loadTex = (u, srgb = true) => new Promise((res, rej) => texLoader.load(u, (t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); res(t); }, undefined, rej));
const glbCache = {};
function loadGLB(name) {
  glbCache[name] ||= new Promise((res, rej) => gltfLoader.load(`assets/models/${name}.glb`, (g) => res(g.scene), undefined, rej));
  return glbCache[name].then((s) => s.clone(true));
}

async function init() {
  const [oak, oakRB, grass, hdr] = await Promise.all([
    loadTex('assets/tex/oak_floor.webp'), loadTex('assets/tex/oak_floor_rb.webp', false),
    loadTex('assets/tex/grass.webp'),
    loadSky('assets/tex/sky.webp'),
    ...['GlamVelvetSofa', 'SheenChair', 'ChairDamaskPurplegold', 'AnisotropyBarnLamp', 'GlassVaseFlowers', 'IridescentDishWithOlives', 'GlassHurricaneCandleHolder', 'DiffuseTransmissionPlant'].map((n) => loadGLB(n)),
  ]);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  // (le soleil du panorama est déjà écrêté dans l'image : la vraie lumière directionnelle le remplace)

  const T = makeTextures();
  const M = makeMaterials(T, { oak, oakR: oakRB, oakB: oakRB, grass });
  setProgress(0.84);

  // ciel + sol du panorama, tourné pour que le soleil arrive de l'avant gauche
  const skyRot = 1.885; // soleil derrière la maison (aligné sur la lumière directionnelle)
  const sky = new GroundedSkybox(hdr, 2.2, 120);
  sky.position.y = 2.2 - 0.04; sky.rotation.y = skyRot; scene.add(sky);
  scene.environmentRotation.set(0, skyRot, 0);
  scene.backgroundRotation.set(0, skyRot, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envExt = pmrem.fromEquirectangular(hdr).texture;
  // l'extérieur garde toujours la lumière du ciel, quelle que soit la pièce où se trouve la caméra
  for (const k of ['render', 'grass', 'paver', 'cladding']) { M[k].envMap = envExt; M[k].envMapRotation.set(0, skyRot, 0); }
  scene.environment = envExt; scene.environmentIntensity = 1;

  const H = buildHouse(scene, M, { shadowSize: isMobile ? 2048 : 3072 });
  const F = await buildFurniture(scene, M, loadGLB, { reflections: true });
  // rideaux et vitres ne bloquent pas les clics
  scene.traverse((o) => { if (o.isMesh && (o.userData.glass || (o.material && o.material.transparent && !o.userData.product))) o.userData.noHit = true; });
  sky.userData.noHit = true;
  setProgress(0.9);

  // lumière des pièces (spots + lampes), regroupée par pièce
  const roomLights = {};
  for (const src of [H.lights.rooms, F.roomLights]) for (const k in src) (roomLights[k] ||= []).push(...src[k]);
  for (const k in roomLights) for (const l of roomLights[k]) l.userData.base = l.intensity;

  // ombres : calculées une fois (et pendant l'ouverture de la porte)
  renderer.shadowMap.needsUpdate = true;

  // éclairage indirect : on photographie chaque pièce depuis l'intérieur (2 rebonds)
  const envs = { ext: envExt };
  {
    const rt = new THREE.WebGLCubeRenderTarget(isMobile ? 128 : 256, { type: THREE.HalfFloatType });
    const cube = new THREE.CubeCamera(0.05, 80, rt);
    const spots = { entree: [0, 1.4, -1.8], salon: [-4.6, 1.3, -2.6], cuisine: [0.8, 1.4, -6.0], chambre: [6.0, 1.3, -6.0] };
    if (F.dynamic.mirror) F.dynamic.mirror.visible = false;
    renderer.shadowMap.needsUpdate = true;
    for (let pass = 0; pass < 2; pass++) {
      const next = {};
      for (const [k, p] of Object.entries(spots)) {
        scene.environment = pass === 0 ? envExt : envs[k];
        scene.environmentIntensity = pass === 0 ? 0.35 : 1;
        cube.position.set(...p); cube.update(renderer, scene);
        renderer.shadowMap.needsUpdate = false;
        next[k] = pmrem.fromCubemap(rt.texture).texture;
      }
      if (pass === 1) for (const k in spots) envs[k].dispose();
      Object.assign(envs, next);
    }
    rt.dispose();
    if (F.dynamic.mirror) F.dynamic.mirror.visible = true;
    scene.environment = envExt; scene.environmentIntensity = 1;
  }
  pmrem.dispose();
  setProgress(0.95);

  return { H, F, M, envs, roomLights };
}

/* ------------------------------------------------------- post-traitement */
let composer, gtao, bloom, lens;
const LensShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, grain: { value: 0.035 }, vignette: { value: 0.32 }, ca: { value: 0.0012 }, fade: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time, grain, vignette, ca, fade; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 d = vUv - .5; float r2 = dot(d,d);
      vec3 c;
      c.r = texture2D(tDiffuse, vUv - d * ca * r2 * 4.).r;
      c.g = texture2D(tDiffuse, vUv).g;
      c.b = texture2D(tDiffuse, vUv + d * ca * r2 * 4.).b;
      c *= 1. - vignette * smoothstep(.15, .9, r2 * 1.6);
      float g = h(vUv * vec2(1931.,1277.) + fract(time) * 91.) - .5;
      c += g * grain * (1.1 - dot(c, vec3(.3,.5,.2)));
      c = mix(c, vec3(.957,.937,.902), fade);
      gl_FragColor = vec4(c, 1.);
    }`,
};
function setupComposer() {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: isMobile ? 0 : 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  gtao = new GTAOPass(scene, camera, size.x, size.y);
  gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.4, scale: 1.45, samples: isMobile ? 8 : 12, distanceFallOff: 1 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  gtao.blendIntensity = 1;
  gtao.setSceneClipBox(new THREE.Box3(new THREE.Vector3(-8.6, -0.2, -10.6), new THREE.Vector3(8.6, 3.3, 1.6))); // pas d'ombrage d'ambiance sur le ciel
  gtao.enabled = !isMobile && !params.has('noao');
  composer.addPass(gtao);
  bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.09, 0.4, 3.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  lens = new ShaderPass(LensShader);
  if (isMobile) lens.uniforms.ca.value = 0;
  composer.addPass(lens);
}

/* ----------------------------------------------------------- état visite */
const state = { mode: 'loading', stop: -1, seg: null, t: 0, clock: 0, room: 'ext', exposure: 0.95 };
let W; // monde (maison, meubles…)
const EXPOSURE = { ext: 1.05, entree: 1.35, salon: 1.1, cuisine: 1.1, chambre: 1.05 };

const pointer = new THREE.Vector2(), look = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); });

function fitFov(base) {
  // en portrait on élargit pour garder la même largeur de champ
  const a = camera.aspect, hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(base) / 2) * 1.6);
  const v = a < 1.6 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / a)) : base;
  return Math.min(v, 82);
}

const tmpLook = new THREE.Vector3();
function placeCamera(pos, target, fov, dt) {
  const amp = reduced ? 0 : (state.mode === 'stop' ? 0.7 : 1);
  const h = handheld(state.clock, amp);
  // regard légèrement guidé par la souris pendant les arrêts
  const k = state.mode === 'stop' && !isMobile ? 1 : 0;
  look.x += (pointer.x * k - look.x) * Math.min(1, dt * 2.2);
  look.y += (pointer.y * k - look.y) * Math.min(1, dt * 2.2);
  camera.position.set(pos.x + h.x, pos.y + h.y, pos.z + h.z);
  tmpLook.copy(target);
  const right = new THREE.Vector3().subVectors(target, pos).cross(camera.up).normalize();
  tmpLook.addScaledVector(right, look.x * 0.18).add(new THREE.Vector3(0, look.y * 0.1, 0));
  camera.lookAt(tmpLook);
  camera.rotateZ(h.roll);
  const f = fitFov(fov);
  if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
}

function setRoomEnv(room) {
  if (room === state.room) return;
  state.room = room;
  scene.environment = W.envs[room] || W.envs.ext;
  scene.environmentIntensity = room === 'ext' ? 1 : 1.0;
}

/* --------------------------------------------------------- points des objets */
// Pendant un arrêt, chaque objet visible porte un petit point discret.
// Au clic (sur le point ou sur l'objet), un trait sort et déroule la fiche : nom, prix, description.
const svg = $('#lines'), tagsEl = $('#tags'), card = $('#card');
let hot = []; // {p, dot}
let active = null; // {p, dot?, path, cx, cy, side}
const ray = new THREE.Raycaster();
const tmpV = new THREE.Vector3();
const toScreen = (v) => { tmpV.copy(v).project(camera); return { x: (tmpV.x * 0.5 + 0.5) * innerWidth, y: (-tmpV.y * 0.5 + 0.5) * innerHeight }; };

function clearHotspots(instant = false) {
  closeCard();
  document.body.classList.remove('show-tags');
  const old = hot; hot = [];
  setTimeout(() => old.forEach((h) => h.dot.remove()), instant ? 0 : 450);
}

function visibleAnchor(p) {
  tmpV.copy(p.anchor).project(camera);
  if (tmpV.z > 1 || Math.abs(tmpV.x) > 0.94 || Math.abs(tmpV.y) > 0.9) return false;
  const dir = p.anchor.clone().sub(camera.position); const dist = dir.length(); dir.normalize();
  ray.set(camera.position, dir); ray.far = dist + 0.5;
  const hits = ray.intersectObjects(scene.children, true).filter((h) => !h.object.userData.noHit && h.object.visible);
  if (!hits.length) return true;
  return hits[0].object.userData.product === p.id || hits[0].distance > dist - 0.18;
}

function showHotspots(room) {
  clearHotspots(true);
  camera.updateMatrixWorld();
  const seen = new Set(); let i = 0;
  for (const p of W.F.products) {
    if (PRODUCTS[p.id].room !== room || seen.has(p.id) || !visibleAnchor(p)) continue;
    seen.add(p.id); i++;
    const dot = document.createElement('button'); dot.className = 'dot';
    dot.setAttribute('aria-label', PRODUCTS[p.id].name);
    dot.style.setProperty('--d', (0.2 + i * 0.07) + 's');
    dot.onclick = (e) => { e.stopPropagation(); openCard(p.id); };
    tagsEl.append(dot); hot.push({ p, dot });
  }
  updateHotspots();
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('show-tags')));
}

function openCard(id) {
  if (active && active.p.id === id) return closeCard();
  closeCard(true);
  const h = hot.find((q) => q.p.id === id);
  const p = h ? h.p : W.F.products.find((q) => q.id === id);
  const info = PRODUCTS[id];
  $('#p-cat').textContent = `${info.cat} · ${ROOMS.find((r) => r.id === info.room).short}`;
  $('#p-name').textContent = info.name;
  $('#p-price').textContent = fmtPrice(info.price);
  $('#p-desc').textContent = info.desc;
  $('#p-specs').innerHTML = info.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  syncAdd(id);
  // placement de la fiche du côté où il y a de la place
  const sw = innerWidth, sh = innerHeight, pad = 24, small = sw <= 700;
  const s = toScreen(p.anchor);
  card.style.left = card.style.top = '0px';
  const cw = card.offsetWidth, ch = card.offsetHeight;
  let side = s.x < sw * 0.5 ? 1 : -1, cx, cy;
  if (small) { cx = 8; cy = sh - ch - 8; side = 0; }
  else {
    cx = side > 0 ? s.x + 120 : s.x - 120 - cw;
    if (cx + cw > sw - pad) { side = -1; cx = s.x - 120 - cw; }
    if (cx < pad) { side = 1; cx = Math.min(s.x + 120, sw - pad - cw); }
    cy = Math.min(Math.max(s.y - ch * 0.3, 80), sh - ch - 90);
  }
  if (!small) { card.style.left = cx + 'px'; card.style.top = cy + 'px'; }
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('pathLength', '1'); svg.append(path);
  active = { p, dot: h && h.dot, path, cx, cy, side, small };
  if (h) h.dot.classList.add('on');
  updateLine();
  requestAnimationFrame(() => requestAnimationFrame(() => { path.classList.add('on'); card.classList.add('open'); card.setAttribute('aria-hidden', 'false'); }));
  document.body.classList.add('card-open');
}
function closeCard(instant) {
  if (!active) return;
  const a = active; active = null;
  card.classList.remove('open'); card.setAttribute('aria-hidden', 'true');
  a.path.classList.remove('on'); if (a.dot) a.dot.classList.remove('on');
  setTimeout(() => a.path.remove(), instant ? 0 : 800);
  document.body.classList.remove('card-open');
}
function updateLine() {
  if (!active) return;
  const s = toScreen(active.p.anchor), a = active;
  let d;
  if (a.small) { const top = innerHeight - card.offsetHeight - 8; d = `M${s.x} ${s.y} L${s.x} ${top}`; }
  else {
    // trait : il part de l'objet, monte en diagonale puis file à l'horizontale jusqu'à la fiche
    const ax = a.side > 0 ? a.cx : a.cx + card.offsetWidth, ay = a.cy + 40;
    const dy = ay - s.y, ex = ax - a.side * 44, kx = s.x + a.side * Math.min(Math.abs(dy), Math.max(0, (ex - s.x) * a.side));
    d = `M${s.x.toFixed(1)} ${s.y.toFixed(1)} L${kx.toFixed(1)} ${ay.toFixed(1)} L${ax.toFixed(1)} ${ay.toFixed(1)}`;
  }
  a.path.setAttribute('d', d);
}
function updateHotspots() {
  for (const h of hot) { const s = toScreen(h.p.anchor); h.dot.style.transform = `translate(${s.x}px, ${s.y}px)`; }
  updateLine();
}

/* --------------------------------------------------------- sélection */
const selection = new Map();
function syncAdd(id) {
  const inSel = selection.has(id);
  $('#p-add').textContent = inSel ? 'Dans votre sélection' : 'Ajouter à la sélection';
  $('#p-add').classList.toggle('in', inSel);
}
function syncSelection() {
  let sum = 0; for (const id of selection.keys()) sum += PRODUCTS[id].price;
  $('#sel-count').textContent = selection.size;
  $('#sel-list').innerHTML = selection.size
    ? [...selection.keys()].map((id) => `<li><span>${PRODUCTS[id].name}</span><b>${fmtPrice(PRODUCTS[id].price)}</b></li>`).join('') + `<li class="sum"><span>Total</span><b>${fmtPrice(sum)}</b></li>`
    : '<li class="empty">Rien pour l’instant. Touchez un point pour découvrir un objet.</li>';
  return sum;
}
$('#p-add').onclick = () => { if (!active) return; const id = active.p.id; selection.has(id) ? selection.delete(id) : selection.set(id, 1); syncAdd(id); syncSelection(); };
$('#p-close').onclick = () => closeCard();
$('#selection').onclick = (e) => { e.stopPropagation(); document.body.classList.toggle('sel-open'); };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeCard(); document.body.classList.remove('sel-open'); }
  if ((e.key === 'ArrowRight' || e.key === ' ') && state.mode === 'stop' && !active) { e.preventDefault(); next(); }
});

// clic direct sur un objet 3D pendant un arrêt ; clic dans le vide = on referme
function pick(e) {
  const m = new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(m, camera); ray.far = 30;
  const hit = ray.intersectObjects(scene.children, true).find((h) => !h.object.userData.noHit);
  const id = hit && hit.object.userData.product;
  return id && PRODUCTS[id].room === STOPS[state.stop].room ? id : null;
}
canvas.addEventListener('click', (e) => {
  document.body.classList.remove('sel-open');
  if (state.mode !== 'stop') return;
  const id = pick(e);
  if (id) openCard(id); else closeCard();
});
canvas.addEventListener('pointermove', (e) => {
  if (state.mode !== 'stop' || isMobile) return;
  canvas.style.cursor = pick(e) ? 'pointer' : '';
});

/* --------------------------------------------------------- navigation */
const nextBtn = $('#next'), rail = $('#rail');
rail.innerHTML = ROOMS.map((r, i) => `<button data-i="${i}">${r.short}</button>`).join('');
rail.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.i); });
nextBtn.onclick = () => next();

function setRoomInfo(i) {
  const r = ROOMS[i];
  $('#ri-idx').textContent = `${String(i + 1).padStart(2, '0')} — ${String(ROOMS.length).padStart(2, '0')}`;
  $('#ri-name').textContent = r.name;
  $('#ri-line').textContent = r.line;
  [...rail.children].forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('done', j < i); });
  nextBtn.querySelector('span').textContent = i === ROOMS.length - 1 ? 'Fin de la visite' : ROOMS[i + 1].name;
}

function startSegment(i, speed = 1) {
  clearHotspots();
  document.body.classList.remove('stopped'); document.body.classList.add('moving');
  state.mode = 'travel'; state.seg = SEGMENTS[i]; state.segIndex = i; state.t = 0; state.speed = speed;
}
function next() {
  if (state.mode !== 'stop') return;
  if (state.stop < STOPS.length - 1) startSegment(state.stop + 1);
  else startOutro();
}
function arrive(i) {
  state.mode = 'stop'; state.stop = i;
  document.body.classList.remove('moving'); document.body.classList.add('stopped');
  setRoomInfo(i);
  document.body.classList.add('room-in');
  placeCamera(STOPS[i].pos, STOPS[i].look, STOPS[i].fov, 0.016);
  showHotspots(STOPS[i].room);
  if (i === 0 && !localStorage.getItem('mt-hint')) { document.body.classList.add('hint'); setTimeout(() => document.body.classList.remove('hint'), 5200); localStorage.setItem('mt-hint', '1'); }
}
// aller directement à une pièce : la suivante en plan-séquence, sinon fondu
function goTo(i) {
  if (state.mode !== 'stop' || i === state.stop) return;
  if (i === state.stop + 1) return startSegment(i);
  clearHotspots(); state.mode = 'fade';
  document.body.classList.add('moving');
  fadeTo(1, 0.55).then(() => {
    state.room = null; setRoomEnv(STOPS[i].room);
    state.exposure = EXPOSURE[STOPS[i].room];
    state.cam = { pos: STOPS[i].pos, look: STOPS[i].look, fov: STOPS[i].fov };
    arrive(i);
    return fadeTo(0, 0.7);
  });
}
function fadeTo(v, d) {
  return new Promise((res) => {
    const from = lens.uniforms.fade.value, t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / (d * 1000)); lens.uniforms.fade.value = from + (v - from) * k * k * (3 - 2 * k); if (k < 1) requestAnimationFrame(step); else res(); };
    step();
  });
}
function startOutro() {
  clearHotspots();
  document.body.classList.remove('stopped'); document.body.classList.add('moving');
  state.mode = 'outro'; state.seg = OUTRO; state.t = 0; state.speed = 1;
  setTimeout(() => { document.body.classList.add('the-end'); $('#end-total').textContent = fmtPrice(syncSelection()); $('#end-count').textContent = selection.size; }, 2200);
}
$('#restart').onclick = () => {
  document.body.classList.remove('the-end');
  fadeTo(1, 0.6).then(() => {
    W.H.door.rotation.y = 0; renderer.shadowMap.needsUpdate = true;
    state.room = null; setRoomEnv('ext'); state.exposure = EXPOSURE.ext;
    state.cam = { pos: START.pos, look: START.look, fov: 50 };
    state.mode = 'intro'; document.body.classList.remove('moving', 'stopped'); document.body.classList.add('at-door');
    return fadeTo(0, 0.9);
  });
};
$('#enter').onclick = () => {
  document.body.classList.remove('at-door'); document.body.classList.add('started');
  startSegment(0);
};

/* --------------------------------------------------------- boucle */
let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsChecked = false;
const posTmp = new THREE.Vector3(), lookTmp = new THREE.Vector3();
state.cam = { pos: START.pos, look: START.look, fov: 50 };

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now;
  dt = Math.min(dt, 0.1); // si l'appareil saccade, on n'avance pas par bonds
  state.clock += dt;

  if (state.mode === 'travel' || state.mode === 'outro') {
    const s = state.seg;
    state.t = Math.min(1, state.t + dt / s.dur * (reduced ? 1.6 : 1) * state.speed);
    const u = state.mode === 'outro' ? cruise(state.t, 0.35) : cruise(state.t);
    s.posC.getPointAt(u, posTmp); s.lookC.getPointAt(u, lookTmp);
    const fromFov = state.mode === 'outro' ? STOPS[3].fov : (state.segIndex === 0 ? 50 : STOPS[state.segIndex - 1].fov);
    const toFov = state.mode === 'outro' ? 50 : STOPS[state.segIndex].fov;
    state.cam = { pos: posTmp, look: lookTmp, fov: fromFov + (toFov - fromFov) * u };
    if (s.door) {
      const [a, b] = s.door; const k = Math.min(1, Math.max(0, (state.t - a) / (b - a)));
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const ang = -1.78 * e; if (W.H.door.rotation.y !== ang) { W.H.door.rotation.y = ang; renderer.shadowMap.needsUpdate = true; }
    }
    if (state.t >= 1 && state.mode === 'travel') arrive(state.segIndex);
  }

  // pièce courante -> éclairage indirect et exposition (comme une caméra en automatique)
  if (W) {
    const r = roomAt(state.cam.pos);
    setRoomEnv(r);
    const target = EXPOSURE[r] ?? 1;
    state.exposure += (target - state.exposure) * Math.min(1, dt * 1.4);
    renderer.toneMappingExposure = state.exposure;
    if (W.F.dynamic.mirror) W.F.dynamic.mirror.visible = r === 'entree' || r === 'ext' && state.mode !== 'intro' || state.mode === 'loading';
  }

  placeCamera(state.cam.pos, state.cam.look, state.cam.fov, dt);
  if (lens) lens.uniforms.time.value = state.clock;
  if (state.mode === 'stop') updateHotspots();

  if (composer) composer.render(dt); else renderer.render(scene, camera);

  // qualité adaptative : si ça rame pendant le premier trajet, on baisse la définition
  if (!fpsChecked && state.mode === 'travel') {
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 2.5) {
      fpsChecked = true; const fps = fpsN / fpsAcc;
      if (fps < 38) { pixelRatio = Math.max(1, pixelRatio * 0.75); if (fps < 28) gtao.enabled = false; onResize(); }
    }
  }
}

function onResize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio); renderer.setSize(innerWidth, innerHeight, false);
  if (composer) { composer.setPixelRatio(pixelRatio); composer.setSize(innerWidth, innerHeight); }
  svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
  if (state.mode === 'stop') { clearHotspots(true); showHotspots(STOPS[state.stop].room); }
}
addEventListener('resize', onResize);

/* --------------------------------------------------------- démarrage */
syncSelection();
svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
init().then(async (w) => {
  W = w;
  setupComposer();
  // compiler tous les shaders avant de montrer quoi que ce soit (pas d'à-coup au premier mouvement)
  W.H.door.rotation.y = -1.2; renderer.shadowMap.needsUpdate = true;
  for (const s of STOPS) { setRoomEnv(s.room); placeCamera(s.pos, s.look, s.fov, 0.016); await renderer.compileAsync(scene, camera); composer.render(0.016); }
  W.H.door.rotation.y = 0; renderer.shadowMap.needsUpdate = true;
  state.room = null; setRoomEnv('ext'); state.exposure = EXPOSURE.ext;
  setProgress(1);
  state.mode = 'intro';
  requestAnimationFrame(frame);
  setTimeout(() => document.body.classList.add('ready', 'at-door'), 250);
  if (params.has('stop')) { const i = +params.get('stop'); document.body.classList.remove('at-door'); document.body.classList.add('started'); state.room = null; setRoomEnv(STOPS[i].room); state.exposure = EXPOSURE[STOPS[i].room]; state.cam = { pos: STOPS[i].pos, look: STOPS[i].look, fov: STOPS[i].fov }; arrive(i); }
  if (DEBUG) Object.assign(window, { THREE, scene, camera, state, W, renderer, startSegment, goTo, gtao, composer, seek: (i, t) => { document.body.classList.remove('at-door'); document.body.classList.add('started'); startSegment(i); state.speed = 0; state.t = t; } });
}).catch((e) => { console.error(e); document.body.classList.add('load-error'); $('#load-msg').textContent = 'Le chargement a échoué. Rechargez la page.'; });
