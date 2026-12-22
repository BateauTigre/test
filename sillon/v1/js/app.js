import * as THREE from '../vendor/three-r188.min.js';
import { buildWatch, U, R } from './montre.js';
import { studio } from './studio.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const html = document.documentElement, debug = new URLSearchParams(location.search).has('debug');
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const D = Math.PI / 180;

/* ---------- finitions ---------- */
const FINIS = {
  brume:  { nom: 'Brume',  detail: 'Cadran argent, bracelet graphite', cadran: '#d3d9dc', bracelet: '#2a3034', encre: '#22282b', fond: '#bcc5c8', haut: '#e4e9ea', lume: '#9fd0ff' },
  abysse: { nom: 'Abysse', detail: 'Cadran bleu-vert, bracelet nuit',  cadran: '#0f5a66', bracelet: '#0f2529', encre: '#e8f0f0', fond: '#8aa3a6', haut: '#cbd9d9', lume: '#8fe3f0' },
  argile: { nom: 'Argile', detail: 'Cadran cuivre, bracelet terre',    cadran: '#c25c3a', bracelet: '#4a2318', encre: '#fff1e8', fond: '#c3a698', haut: '#e9dcd3', lume: '#ffc9a0' },
};
let fini = 'abysse';

/* ---------- plans de caméra, un par partie ----------
   h : hauteur cadrée en mm (paysage), l : largeur cadrée en mm (portrait)
   az, pi, ro : angles ; x, y, z : point visé ; ox, oy : décalage dans l'écran (part de l'écran) */
const PLANS = [
  { id: 'ouverture', at: 0,   h: 52,  l: 56, az: 0,   pi: 0,   ro: 0,  x: 0, y: 0, z: 0, ox: -.018, oy: 0, pox: 0, poy: 0, e: 0, n: 0 },
  { id: 'seconde',   at: .5,  h: 26,  l: 27, az: -22, pi: -32, ro: -10, x: 1.6, y: -2.2, z: 1.6, ox: -.215, oy: 0, pox: 0, poy: -.2, e: 0, n: 0 },
  { id: 'nuit',      at: .5,  h: 41,  l: 44, az: 0,   pi: -8,  ro: 0,  x: 0, y: 0, z: 0, ox: .2, oy: 0, pox: 0, poy: -.17, e: 0, n: 1 },
  { id: 'galet',     at: .5,  h: 52,  l: 62, az: 84,  pi: 7,   ro: 90, x: 0, y: 0, z: -8, ox: 0, oy: .14, pox: 0, poy: -.14, e: 0, n: 0 },
  { id: 'dessous',   at: .36, h: 80,  l: 84, az: 22,  pi: -62, ro: 12, x: 0, y: 0, z: 7, ox: .08, oy: 0, pox: -.1, poy: -.14, e: 1, n: 0 },
  { id: 'dessous',   at: .68, h: 37,  l: 37, az: 12,  pi: -34, ro: 6,  x: 0, y: 0, z: -6, ox: .17, oy: .02, pox: 0, poy: -.17, e: 2, n: 0 },
  { id: 'choisir',   at: .5,  h: 50,  l: 52, az: -16, pi: -14, ro: 0,  x: 0, y: 0, z: 0, ox: .17, oy: 0, pox: .1, poy: -.2, e: 0, n: 0 },
  { id: 'fin',       at: 0,   h: 74,  l: 88, az: 38,  pi: -20, ro: 14, x: 0, y: 0, z: -14, ox: -.16, oy: 0, pox: 0, poy: -.17, e: 0, n: 0 },
];
const CLES = ['h', 'l', 'az', 'pi', 'ro', 'x', 'y', 'z', 'ox', 'oy', 'pox', 'poy', 'e', 'n', 'v'];
for (const p of PLANS) { p.pox ??= p.ox; p.poy ??= p.oy; p.v = ['seconde', 'galet', 'dessous'].includes(p.id) ? 1 : 0; }   // v : voile sous le texte, sur téléphone

let vw = 1, vh = 1, portrait = false, textes = [];
function mesurer() {
  vw = innerWidth; vh = $('#gl').clientHeight || innerHeight; portrait = vw < vh;
  for (const p of PLANS) { const s = $('#' + p.id); p.s = s.offsetTop + (s.offsetHeight - innerHeight) * p.at; }
  textes = $$('.s').map((s) => { const c = s.firstElementChild, a = s.offsetTop, b = a + s.offsetHeight - innerHeight; return { a, b, id: s.id, els: [...c.children].filter((e) => !e.classList.contains('lecteur')) }; });
}
const etat = {}; const cible = {};
function viser(y) {
  let i = 0; while (i < PLANS.length - 2 && y > PLANS[i + 1].s) i++;
  const A = PLANS[i], B = PLANS[i + 1], t = smooth(((y - A.s) / (B.s - A.s) - .16) / .68);
  for (const k of CLES) cible[k] = A[k] + (B[k] - A[k]) * t;
}

/* ---------- textes : ils apparaissent et s'effacent en sillons ---------- */
const raie = (el, o) => {
  if (el._o === o) return; el._o = o; el.classList.add('raie');
  el.classList.toggle('plein', o >= .995); el.classList.toggle('vide', o <= .01); el.style.setProperty('--o', o.toFixed(3));
};
function ecrire(y) {
  const H = innerHeight;
  for (const t of textes) {
    let o;
    if (t.id === 'ouverture') o = 1 - clamp((y - H * .08) / (H * .3));
    else if (t.id === 'fin') o = clamp((y - t.a + H * .32) / (H * .3));
    else o = Math.min(clamp((y - t.a) / (H * .28)), clamp((t.b - y) / (H * .28)));
    for (const e of t.els) raie(e, o);
  }
  raie($('.mot'), 1 - clamp((y - H * .05) / (H * .6)));
  const s2 = textes[1]; html.classList.toggle('entre', y > H * .75 && !(y > s2.a - H * .2 && y < s2.b + H * .35));   // caché quand le cadran passe dessous
}

/* ---------- 3D ---------- */
let renderer, scene, cam, w, envRot = new THREE.Euler(), souris = { x: 0, y: 0, sx: 0, sy: 0 };
let dpr = 1, vague = 0, debutFront = -10, horloge = 0;
const cFond = [new THREE.Color(), new THREE.Color()], cHaut = [new THREE.Color(), new THREE.Color()], cBrac = [new THREE.Color(), new THREE.Color()];
const NUIT = new THREE.Color('#06090b'), NUITH = new THREE.Color('#0d1418'), ENCRE = new THREE.Color('#101416'), CLAIR = new THREE.Color('#e9eff1');
const tmp = new THREE.Color(), tmp2 = new THREE.Color(), v3 = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3();

function choisir(nom, direct) {
  const f = FINIS[nom], a = FINIS[fini]; fini = nom;
  cFond[0].copy(cFond[1].getHex() && !direct ? cFond[1] : tmp.set(a.fond)); cHaut[0].copy(cHaut[1].getHex() && !direct ? cHaut[1] : tmp.set(a.haut)); cBrac[0].copy(cBrac[1].getHex() && !direct ? cBrac[1] : tmp.set(a.bracelet));
  cFond[1].set(f.fond); cHaut[1].set(f.haut); cBrac[1].set(f.bracelet);
  if (direct) { cFond[0].copy(cFond[1]); cHaut[0].copy(cHaut[1]); cBrac[0].copy(cBrac[1]); }
  U.uColA.value.set(a.cadran); U.uColB.value.set(f.cadran); U.uLume.value.set(f.lume);
  debutFront = direct || calme ? -10 : horloge;
  if (w) w.drawLabel(f.encre);
  $('#detail').textContent = f.detail + '.'; $('#nomfini').textContent = f.nom;
  $('#demande').href = 'mailto:contact@obturastudio.fr?subject=' + encodeURIComponent('Essayer la Sillon ' + f.nom);
}

function cadrer(s, mx, my) {
  const mm = portrait ? s.l * Math.max(vh / vw, 1.85) : s.h;                     // on cadre par la taille, pas par la distance
  const dist = mm / 2 / Math.tan(cam.fov * D / 2);
  const az = (s.az + mx * 5) * D, pi = (s.pi - my * 4) * D;
  dir.set(Math.sin(az) * Math.cos(pi), Math.sin(pi), Math.cos(az) * Math.cos(pi));
  v3.set(s.x, s.y, s.z); cam.position.copy(v3).addScaledVector(dir, dist);
  up.set(0, 1, 0).addScaledVector(dir, -dir.y).normalize(); right.crossVectors(up, dir);
  const ro = s.ro * D; up.multiplyScalar(Math.cos(ro)).addScaledVector(right, -Math.sin(ro));
  if (s.ro > 45) up.set(0, 0, 1).lerp(up, 0.0001 + 0);
  cam.up.copy(up); cam.lookAt(v3); cam.near = Math.max(1, dist - 90); cam.far = dist + 160;
  const ox = portrait ? s.pox : s.ox, oy = portrait ? s.poy : s.oy;
  cam.aspect = vw / vh; cam.setViewOffset(vw, vh, -ox * vw, -oy * vh, vw, vh);
}

const REP = [['Verre saphir', 'verre', 3.2, 17], ['Aiguilles', 'aiguilles', 2.6, 8], ['Cadran', 'cadran', 1.6, 16.8], ['Mouvement', 'mouvement', -1.6, 16.2], ['Boîte', 'boite', -1, 19.4]];
const reps = REP.map(([t]) => { const s = document.createElement('span'), i = document.createElement('i'); s.textContent = t; $('.reperes').append(i, s); return { s, i }; });
function reperes(o) {
  $('.reperes').style.opacity = o; $('.reperes').style.visibility = o > .01 ? 'visible' : 'hidden'; if (o <= .01) return;
  right.setFromMatrixColumn(cam.matrixWorld, 0); const pts = REP.map(([, p, z, r]) => { v3.set(0, 0, z + w.parts[p].position.z).addScaledVector(right, r).project(cam); return [(v3.x + 1) / 2 * vw, (1 - v3.y) / 2 * vh]; });
  const col = Math.min(Math.max(...pts.map((p) => p[0])) + (portrait ? 14 : 46), vw - (portrait ? 104 : 150));
  pts.forEach(([x, y], k) => { reps[k].s.style.transform = `translate(${col}px,${y}px) translateY(-50%)`; reps[k].i.style.transform = `translate(${x + 6}px,${y}px)`; reps[k].i.style.width = Math.max(0, col - x - 6) + 'px'; });
}

let dernier = 0;
function image(ms, force) {
  const dt = force ? 1 : Math.min(.1, (ms - dernier) / 1000); dernier = ms; if (!force) horloge += dt;
  const y = scrollY; viser(y); ecrire(y);
  const k = calme || force ? 1 : 1 - Math.exp(-dt * 6);
  for (const c of CLES) etat[c] = etat[c] === undefined ? cible[c] : etat[c] + (cible[c] - etat[c]) * k;
  souris.sx += (souris.x - souris.sx) * (1 - Math.exp(-dt * 4)); souris.sy += (souris.y - souris.sy) * (1 - Math.exp(-dt * 4));

  // l'heure du visiteur, et une seule horloge pour toutes les pièces
  const now = window.__date || new Date(); const f = calme ? .35 : now.getMilliseconds() / 1000;
  w.pose(now, calme ? 0 : now.getSeconds() + f); w.explode(etat.e);
  U.uWave.value = f * 1.35; U.uWaveA.value = Math.pow(1 - f, .6) * (1 - etat.e);
  U.uNight.value = smooth(etat.n * 1.15 - .1); U.uTouch.value.z += dt;
  const n = smooth(etat.n * 1.3);

  const q = clamp((horloge - debutFront) / 1.5), qe = smooth(q); U.uFront.value = q >= 1 ? 2 : qe * 1.15;
  tmp.copy(cFond[0]).lerp(cFond[1], qe).lerp(NUIT, n); html.style.setProperty('--fond', '#' + tmp.getHexString());
  tmp2.copy(cHaut[0]).lerp(cHaut[1], qe).lerp(NUITH, n); html.style.setProperty('--fond-haut', '#' + tmp2.getHexString());
  // l'encre bascule franchement pour rester lisible
  tmp.copy(ENCRE).lerp(CLAIR, smooth((n - .35) / .3)); html.style.setProperty('--encre', '#' + tmp.getHexString());
  w.strap.color.copy(cBrac[0]).lerp(cBrac[1], qe);

  $('.voile').style.opacity = portrait ? etat.v : 0;
  scene.environmentIntensity = 1.05 * (1 - n) + .05 * n;
  w.labelMat.opacity = 1 - .85 * n;
  envRot.set(souris.sy * .3 - etat.pi * D * .35, souris.sx * .55 + etat.az * D * .4 + (calme ? 0 : Math.sin(horloge * .22) * .16), 0);
  scene.environmentRotation.copy(envRot);
  cadrer(etat, souris.sx, souris.sy); cam.updateMatrixWorld();
  reperes(Math.min(clamp((etat.e - .8) / .18), clamp((1.35 - etat.e) / .25)));
  renderer.render(scene, cam);
}
// qualité : si l'appareil peine, on baisse d'abord la définition
let lents = 0, vus = 0, avant = 0;
function boucle(ms) {
  const d = ms - avant; avant = ms;
  if (d < 200) { vus++; if (d > 24) lents++; if (vus === 90) { if (lents > 45 && dpr > .9) { dpr = Math.max(.9, dpr - .25); renderer.setPixelRatio(dpr); } vus = lents = 0; } }
  image(ms);
}
function taille() {
  mesurer(); renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false); 
}

function heure() {
  const d = new Date(); $('#heure').textContent = `Il est ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}, elle le sait.`;
}

async function demarrer() {
  mesurer(); ecrire(scrollY); heure(); setInterval(heure, 5000); choisir('abysse', true);
  $$('input[name=cadran]').forEach((r) => { r.checked = r.value === 'abysse'; r.addEventListener('change', () => choisir(r.value)); });
  addEventListener('resize', () => { mesurer(); if (renderer) taille(); });
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { html.classList.add('sans3d'); addEventListener('scroll', () => ecrire(scrollY), { passive: true }); return; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; renderer.setClearColor(0, 0);
  dpr = Math.min(devicePixelRatio || 1, vw < 800 ? 1.75 : 2);
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(22, 1, 1, 1000);
  scene.environment = studio(renderer);
  await document.fonts.load('40px Murmure').catch(() => {});
  w = buildWatch(renderer.capabilities.getMaxAnisotropy()); scene.add(w.root); choisir('abysse', true); taille(); await document.fonts.ready; mesurer();
  w.explode(1); await renderer.compileAsync(scene, cam);
  image(performance.now(), true); html.classList.add('pret');
  window.__sillon = { image, etat, cible, choisir, U, PLANS };
  if (debug) return;

  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { souris.x = e.clientX / vw * 2 - 1; souris.y = e.clientY / vh * 2 - 1; } }, { passive: true });
  const ray = new THREE.Raycaster(), p2 = new THREE.Vector2();
  addEventListener('click', (e) => {
    if (e.target.closest('a,label,input')) return;
    ray.setFromCamera(p2.set(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2), cam); const h = ray.intersectObject(w.dial)[0];
    if (h) { const p = w.dial.worldToLocal(h.point); U.uTouch.value.set(p.x, p.y, 0); }
  });
  document.addEventListener('visibilitychange', () => renderer.setAnimationLoop(document.hidden ? null : boucle));
  $('#gl').addEventListener('webglcontextlost', (e) => { e.preventDefault(); renderer.setAnimationLoop(null); });
  $('#gl').addEventListener('webglcontextrestored', () => renderer.setAnimationLoop(boucle));
  dernier = performance.now(); renderer.setAnimationLoop(boucle);
}
demarrer();
