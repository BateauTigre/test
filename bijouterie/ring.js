/* Grenat — bague d'éternité en or 18 carats, diamants taille émeraude (Three.js, calculée en direct) */
import * as THREE from './vendor/three/three.module.min.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const canvas = document.querySelector('.ring-canvas');
const stage = document.querySelector('.ring-stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 900px)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { stage.style.display = 'none'; throw e; }

let dpr = Math.min(devicePixelRatio, mobile ? 1.6 : 2);
renderer.setPixelRatio(dpr);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
const env = new RoomEnvironment();
scene.environment = pmrem.fromScene(env, 0.035).texture;
env.traverse(o => { o.geometry && o.geometry.dispose(); });

const camera = new THREE.PerspectiveCamera(30, 3 / 4, 0.1, 50);
camera.position.set(0, 0, 8.4);

/* lumière chaude et un contre-jour bordeaux pour les reflets */
const key = new THREE.DirectionalLight(0xfff1dc, 2.2); key.position.set(3, 4, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0xff6a4a, 1.4); rim.position.set(-4, -1, -3); scene.add(rim);

const gold = new THREE.MeshPhysicalMaterial({ color: 0xE9B66A, metalness: 1, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 1.25 });
const stoneMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f6ff, metalness: 1, roughness: 0.03, iridescence: 0.35, iridescenceIOR: 1.8, envMapIntensity: 3.2, flatShading: true });

const ring = new THREE.Group();

/* corps : profil en U (deux rails et un fond de chaton) tourné autour de l'axe */
const P = (x, y) => new THREE.Vector2(x, y);
const H = 0.44, RI = 1.0, RO = 1.2;
const prof = [
  P(RI, -H + .06), P(RI + .01, -H + .02), P(RI + .04, -H), P(RO - .02, -H), P(RO + .02, -H + .03), P(RO + .03, -H + .08),
  P(RO + .01, -H + .12), P(RO - .04, -H + .13), P(RI + .07, -H + .13), P(RI + .07, H - .13),
  P(RO - .04, H - .13), P(RO + .01, H - .12), P(RO + .03, H - .08), P(RO + .02, H - .03), P(RO - .02, H), P(RI + .04, H),
  P(RI + .01, H - .02), P(RI, H - .06), P(RI - .004, 0), P(RI, -H + .06)
];
const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 160), gold);
ring.add(body);

/* pierres taille émeraude : rectangle aux coins coupés, biseaux en gradins */
const N = 18;
const tw = 2 * Math.PI * (RO - .02) / N;          // place par pierre
const sw = tw * 0.80, sh = (H - .13) * 2 * 0.92;  // largeur, hauteur de la pierre
const c = Math.min(sw, sh) * 0.2;
const shape = new THREE.Shape();
shape.moveTo(-sw / 2 + c, -sh / 2); shape.lineTo(sw / 2 - c, -sh / 2); shape.lineTo(sw / 2, -sh / 2 + c);
shape.lineTo(sw / 2, sh / 2 - c); shape.lineTo(sw / 2 - c, sh / 2); shape.lineTo(-sw / 2 + c, sh / 2);
shape.lineTo(-sw / 2, sh / 2 - c); shape.lineTo(-sw / 2, -sh / 2 + c); shape.closePath();
const stoneGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 3, curveSegments: 1 });
stoneGeo.translate(0, 0, -0.01);
const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, N);
/* griffes : petites barres d'or entre deux pierres */
const barGeo = new THREE.BoxGeometry(0.035, sh + 0.04, 0.09);
const bars = new THREE.InstancedMesh(barGeo, gold, N);
const m = new THREE.Object3D();
for (let i = 0; i < N; i++) {
  const a = i / N * Math.PI * 2;
  const r = RI + 0.13;
  m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  m.lookAt(m.position.x * 2, 0, m.position.z * 2);
  m.updateMatrix(); stones.setMatrixAt(i, m.matrix);
  const b = a + Math.PI / N, rb = RO - 0.04;
  m.position.set(Math.cos(b) * rb, 0, Math.sin(b) * rb);
  m.lookAt(m.position.x * 2, 0, m.position.z * 2);
  m.updateMatrix(); bars.setMatrixAt(i, m.matrix);
}
ring.add(stones, bars);

/* la bague debout, vue de trois-quarts comme une photo de catalogue */
const holder = new THREE.Group();
ring.rotation.order = 'ZYX';
ring.rotation.z = Math.PI / 2;
holder.add(ring);
holder.rotation.set(0.08, -1.12, 0.14);
scene.add(holder);

/* taille */
function size() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.z = w / h < .7 ? 10 : 9;
  camera.updateProjectionMatrix();
}
size();
addEventListener('resize', size);

/* mouvement : rotation lente sur son axe, la souris incline, le défilement fait tourner */
let mx = 0, my = 0, tx = 0, ty = 0;
if (!mobile) addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5); ty = (e.clientY / innerHeight - .5); }, { passive: true });
let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) req(); }, { rootMargin: '100px' }).observe(stage);
document.addEventListener('visibilitychange', () => { if (!document.hidden) req(); });

let last = performance.now(), spin = 0, raf = 0, slow = 0;
function frame(now) {
  raf = 0;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!reduce) spin += dt * 0.32;
  mx += (tx - mx) * Math.min(1, dt * 4); my += (ty - my) * Math.min(1, dt * 4);
  const sc = Math.min(1.5, scrollY / innerHeight);
  ring.rotation.y = spin + sc * 1.6;
  holder.rotation.x = 0.08 + my * 0.35 + sc * 0.25;
  holder.rotation.y = -1.12 + mx * 0.5;
  holder.position.y = Math.sin(now / 1600) * (reduce ? 0 : 0.05);
  renderer.render(scene, camera);
  /* si ça rame, on baisse la définition */
  if (dt > 0.034 && ++slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - .3); renderer.setPixelRatio(dpr); size(); slow = 0; }
  if (visible && !document.hidden && !reduce) req();
}
function req() { if (!raf) raf = requestAnimationFrame(frame); }
renderer.compile(scene, camera);
req();
if (reduce) addEventListener('scroll', req, { passive: true });
