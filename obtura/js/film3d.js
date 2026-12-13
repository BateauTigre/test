/* Comment ça se passe : une scène 3D calculée en direct, la caméra avance avec le défilement (12/2026)
   Entrée aux paravents de papier -> l'atelier et le logo sur son socle -> on dessine -> on construit -> nos projets.
   Chargé seulement quand la section approche ; sans WebGL ou sans animation, la page garde l'image fixe et la liste. */
import * as THREE from '../vendor/three/three.module.min.js';
import { SVGLoader } from '../vendor/three/SVGLoader.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';

export function start(sec, canvas) {
  const portrait = () => innerHeight > innerWidth * 1.05;
  const small = matchMedia('(max-width: 760px)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const FOG = new THREE.Color('#D9B596');
  scene.fog = new THREE.FogExp2(FOG, .045); scene.background = FOG.clone();
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 400);

  const C = h => new THREE.Color(h);
  const std = (h, r = .8, m = 0, e) => new THREE.MeshStandardMaterial({ color: h, roughness: r, metalness: m, ...(e ? { emissive: e[0], emissiveIntensity: e[1] } : {}) });
  const M = {
    sol: std('#B79D84', .9), bois: std('#6E4330', .7), papier: std('#F6E2CB', 1, 0, ['#FFD9B4', 1.15]),
    acier: std('#1B1A19', .5, .5), etabli: std('#2A2320', .7), sombre: std('#221D1A', .85), socle: std('#D4C5B4', .45, .05),
    lampe: new THREE.MeshBasicMaterial({ color: '#FFE7C4' }), trait: new THREE.MeshBasicMaterial({ color: '#2A2522' }),
    roche: std('#B58C69', .95), sable: std('#CFAE88', 1), metal: new THREE.MeshStandardMaterial({ color: '#EDE4D8', roughness: .2, metalness: 1, envMapIntensity: 1.25 })
  };
  const tl = new THREE.TextureLoader();
  const tex = src => { const t = tl.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);

  // lumière : ciel chaud, une lumière rasante, le reste vient des panneaux lumineux et de la brume
  scene.add(new THREE.HemisphereLight('#FFE9D6', '#8A6A55', 1.3));
  const sun = new THREE.DirectionalLight('#FFE2C4', 1.6); sun.position.set(-6, 10, 4); scene.add(sun);

  // un halo doux réutilisable (lanternes, lampes d'établi)
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,236,210,1)'); r.addColorStop(.25, 'rgba(255,214,170,.45)'); r.addColorStop(1, 'rgba(255,200,150,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glow = (x, y, z, s, op = .9) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(x, y, z); sp.scale.set(s, s, 1); scene.add(sp); return sp; };

  // sol infini
  const sol = add(new THREE.PlaneGeometry(600, 600), M.sol, 0, 0, -120); sol.rotation.x = -Math.PI / 2;

  // ---------------------------------------------------------------- silhouettes et établis
  const geo = { corps: new THREE.CapsuleGeometry(.19, .62, 4, 10), tete: new THREE.SphereGeometry(.12, 14, 10), jambe: new THREE.CapsuleGeometry(.075, .78, 3, 8), bras: new THREE.CapsuleGeometry(.055, .55, 3, 8) };
  const habits = ['#1E1C1A', '#2F2A26', '#4A4038', '#C7BCAE', '#15171B', '#6A5A4C'].map(h => std(h, .9));
  const peau = std('#8E6A55', .7);
  const people = [];
  function person(x, z, ry, pose = 'stand', k = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const hab = habits[k % habits.length], s = .94 + (k * 37 % 10) / 100; g.scale.setScalar(s);
    add(geo.jambe, M.sombre, -.09, .47, 0, g); add(geo.jambe, M.sombre, .09, .47, 0, g);
    add(geo.corps, hab, 0, 1.27, 0, g);
    add(geo.tete, peau, 0, 1.78, .02, g);
    const bl = add(geo.bras, hab, -.25, 1.25, 0, g), br = add(geo.bras, hab, .25, 1.25, 0, g);
    if (pose === 'work') { bl.rotation.x = br.rotation.x = -1.0; bl.position.set(-.22, 1.32, .2); br.position.set(.22, 1.32, .2); }
    if (pose === 'talk') { br.rotation.x = -.7; br.rotation.z = .3; br.position.set(.26, 1.33, .15); }
    people.push({ g, pose, ph: k * 1.7 }); return g;
  }
  function bench(x, z, ry, n = 2, k = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    box(1.7, .06, .75, M.etabli, 0, 1.0, 0, g);
    for (const a of [-.78, .78]) for (const b of [-.32, .32]) box(.04, .97, .04, M.acier, a, .49, b, g);
    box(.36, .08, .22, M.acier, .3, 1.07, .05, g);
    const l = new THREE.Vector3(-.45, 1.42, 0); g.localToWorld(l); glow(l.x, l.y, l.z, .9, .8);
    add(new THREE.CylinderGeometry(.07, .08, .08, 14), M.lampe, -.45, 1.42, 0, g);
    for (let i = 0; i < n; i++) { const p = new THREE.Vector3((i - (n - 1) / 2) * .7, 0, -.62); g.localToWorld(p); person(p.x, p.z, ry, 'work', k + i); }
    return g;
  }

  // ---------------------------------------------------------------- le logo (le même tracé que le favicon)
  let logoGeo = null; const logos = [];
  function logo(x, y, z, h = 5.4, ry = 0) {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), M.metal); m.position.set(x, y, z); m.rotation.y = ry; m.userData.h = h; scene.add(m); logos.push(m);
    if (logoGeo) fit(m); return m;
  }
  function fit(m) { m.geometry = logoGeo; const s = m.userData.h / 56; m.scale.set(s, -s, s); }
  fetch('favicon.svg').then(r => r.text()).then(t => {
    const shapes = new SVGLoader().parse(t.replace(/<style>.*?<\/style>/s, '')).paths.flatMap(p => SVGLoader.createShapes(p));
    const g = new THREE.ExtrudeGeometry(shapes, { depth: 7, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.1, bevelSegments: 5, curveSegments: 28 });
    g.computeBoundingBox(); const b = g.boundingBox, c = new THREE.Vector3(); b.getCenter(c); g.translate(-c.x, -c.y, -c.z);
    logoGeo = g; logos.forEach(fit); dirty = true;
  });
  const socle = (x, z, r = 2.8, mat = M.socle) => add(new THREE.CylinderGeometry(r, r + .05, .45, 96), mat, x, .225, z);

  // ---------------------------------------------------------------- décor 1 : entrée aux paravents de papier éclairés
  const grille = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 512); g.fillStyle = '#5a3524';
    for (let i = 0; i <= 6; i++) g.fillRect(0, i * 512 / 6 - 5, 128, 10); g.fillRect(0, 0, 8, 512); g.fillRect(120, 0, 8, 512); g.fillRect(61, 0, 6, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const papierG = new THREE.MeshStandardMaterial({ map: grille, color: '#F8E6D2', emissive: '#FFD4AA', emissiveIntensity: 1.1, emissiveMap: grille, roughness: 1 });
  function paravent(x, z, ry, n = 3, h = 4.2) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    for (let k = 0; k < n; k++) { const v = new THREE.Group(); v.position.x = (k - (n - 1) / 2) * .8; v.rotation.y = (k % 2 ? 1 : -1) * .32; g.add(v);
      box(.78, h, .04, papierG, 0, h / 2, 0, v); }
  }
  paravent(-4.2, -6, 1.2); paravent(4.4, -9, -1.25); paravent(-4.8, -13, 1.1, 2); paravent(3.9, -3, -1.05, 2); paravent(-5.2, -19, 1.25, 2); paravent(5, -16, -1.15);
  for (const [x, y, z] of [[-1.4, 4.3, -7], [1.3, 3.9, -11], [-.6, 4.6, -16]]) {
    const L = box(.9, 1.3, .9, papierG, x, y, z); glow(x, y, z, 4.2, .55);
    add(new THREE.CylinderGeometry(.006, .006, 6, 4), M.acier, x, y + 3.6, z);
  }

  // ---------------------------------------------------------------- décor 2 : l'atelier, le logo sur sa grosse base, l'écran panoramique
  const Z1 = -36;
  const panoGeo = new THREE.CylinderGeometry(15, 15, 7.5, 64, 1, true, -1.15, 2.3);
  const pano = add(panoGeo, new THREE.MeshBasicMaterial({ map: tex('images/hd/collines.webp'), side: THREE.BackSide, fog: true }), 0, 3.75, Z1 + 1);
  pano.rotation.y = Math.PI;
  for (const a of [-1.2, 1.2]) add(new THREE.CylinderGeometry(.5, .5, 7.5, 24), M.socle, Math.sin(a) * 15.3, 3.75, Z1 + 1 - Math.cos(a) * 15.3);
  socle(0, Z1); logo(0, 3.15, Z1);
  bench(-3.4, Z1 + 2.4, .3, 2, 0); bench(3.6, Z1 + 1.6, -.35, 2, 2); bench(-5.8, Z1 - 2, .7, 1, 4); bench(5.8, Z1 - 2.6, -.7, 1, 5);
  person(2.0, Z1 + 4.4, -2.3, 'talk', 3); person(1.3, Z1 + 3.6, .9, 'stand', 1); person(-1.7, Z1 + 6.2, 3.0, 'stand', 4);

  // ---------------------------------------------------------------- décor 3 : on dessine — espace clair, traits suspendus qui se tracent
  const Z2 = -78;
  const mur = add(new THREE.PlaneGeometry(60, 22), new THREE.MeshBasicMaterial({ color: '#FFF4E8', fog: true }), 0, 9, Z2 - 16);
  socle(0, Z2, 2.8, std('#E8DED2', .5)); logo(0, 3.15, Z2, 5.4, .5);
  const traits = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 30; i++) {
    const r = 3.6 + rnd() * 6, y = 1.5 + rnd() * 6, a0 = rnd() * Math.PI * 2, span = .45 + rnd() * .7, tilt = (rnd() - .5) * .5;
    const pts = []; for (let k = 0; k <= 24; k++) { const a = a0 + span * k / 24; pts.push(new THREE.Vector3(Math.cos(a) * r, y + tilt * k / 24, Z2 + Math.sin(a) * r)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .02 + rnd() * .018, 5, false);
    const m = add(g, M.trait); m.userData = { n: g.index.count, at: i / 30 }; g.setDrawRange(0, 0); traits.push(m);
  }
  bench(-3.8, Z2 + 2.4, .5, 2, 1); bench(4.0, Z2 + 1.0, -.6, 2, 3); person(1.6, Z2 + 4.2, 2.8, 'stand', 0);

  // ---------------------------------------------------------------- décor 4 : on construit — sable, rochers, ciel aux couleurs du studio
  const Z3 = -122;
  const dunes = new THREE.PlaneGeometry(80, 60, 120, 90); const pos = dunes.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, .35 * Math.sin(x * .35 + y * .2) + .25 * Math.sin(x * .9 - y * .6) + .12 * Math.sin(x * 2.1 + y * 1.3)); }
  dunes.computeVertexNormals(); const du = add(dunes, M.sable, 0, .02, Z3 - 8); du.rotation.x = -Math.PI / 2;
  const ciel = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d'); const r = g.createLinearGradient(0, 0, 0, 256);
    r.addColorStop(0, '#7C8CFF'); r.addColorStop(.38, '#B494FF'); r.addColorStop(.7, '#FF9DB8'); r.addColorStop(1, '#FFBB8A'); g.fillStyle = r; g.fillRect(0, 0, 8, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  add(new THREE.PlaneGeometry(70, 26), new THREE.MeshBasicMaterial({ map: ciel, fog: true }), 0, 10, Z3 - 22);
  const rochers = [];
  for (const [x, z, sx, sy] of [[-7.4, -3, 1.9, 3.8], [7.2, -4, 1.8, 4.2], [-10, -7, 1.5, 2.4], [10.5, -9, 1.7, 2.8]]) {
    const g = new THREE.SphereGeometry(1, 56, 36), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(1 + .16 * Math.sin(v.x * 5 + x) * Math.cos(v.y * 4 + z) + .08 * Math.sin(v.z * 9)); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const r = add(g, M.roche, x, sy * .8, Z3 + z); r.scale.set(sx, sy, sx); rochers.push(r);
  }
  const logoC = logo(0, -3, Z3 - 2);
  bench(-2.9, Z3 + 2.2, .2, 2, 2); bench(3.1, Z3 + 2.6, -.25, 2, 4); person(-.9, Z3 + 4.8, 3.2, 'stand', 5);

  // ---------------------------------------------------------------- décor 5 : nos projets flottent autour du logo
  const Z4 = -168;
  socle(0, Z4 - 2, 2.6); logo(0, 3.0, Z4 - 2, 5.0);
  const shots = ['boutique', 'ville-2cv', 'vins', 'particules', 'concept-1', 'concept-2', 'concept-3', 'concept-4', 'concept-5', 'concept-6'];
  const spots = [[-6.5, 4.6, 1], [-3.4, 8.2, 3], [-4.6, 6.3, -1], [4.2, 2.6, 3.5], [6.6, 4.8, .5], [3.6, 6.6, -1.2], [-9.4, 8.6, -2], [8.8, 2.9, -2.5], [-1.9, 5.9, 5.2], [2.2, 5.4, 5.4], [-7.5, 7.3, 2.5], [7.8, 7.0, 2], [2.6, 8.9, -4], [2.8, 1.9, -4.5]];
  const cadres = spots.map(([x, y, z], i) => { const s = .85 + ((i * 53) % 40) / 100;
    const m = add(new THREE.PlaneGeometry(1.6 * s, 1.0 * s), new THREE.MeshBasicMaterial({ map: tex(`images/hd/projets/${shots[i % shots.length]}.webp`), side: THREE.DoubleSide, toneMapped: false }), x, y, Z4 + z);
    m.rotation.y = -Math.atan2(x, 12) * .6; m.userData = { y, ph: i * .9 }; return m; });
  add(new THREE.PlaneGeometry(60, 22), new THREE.MeshBasicMaterial({ color: '#FFD9B5', fog: true }), 0, 9, Z4 - 18);

  // ---------------------------------------------------------------- caméra : à hauteur d'homme, elle avance avec le défilement
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // un trajet par décor ; entre deux décors on traverse un voile de brume chaude (comme une coupe au cinéma)
  const C3 = pts => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const shots3 = [
    [0, .34, C3([V(0, 1.65, 4), V(.2, 1.7, -6), V(.5, 1.75, -16), V(2.6, 1.8, Z1 + 12), V(4.4, 1.9, Z1 + 8), V(.6, 1.9, Z1 + 8.6), V(-3.6, 1.95, Z1 + 6.8)]),
             C3([V(0, 2.4, -14), V(0, 2.6, -22), V(0, 3, Z1), V(0, 3.1, Z1), V(0, 3.1, Z1), V(0, 3.1, Z1), V(0, 3.2, Z1 - 1)])],
    [.34, .6, C3([V(-2, 1.9, Z2 + 16), V(-5.5, 2.0, Z2 + 10.5), V(-.8, 2.0, Z2 + 9.8), V(4.5, 2.1, Z2 + 9)]), C3([V(0, 3, Z2), V(0, 3.1, Z2), V(0, 3.15, Z2), V(0, 3.2, Z2)])],
    [.6, .82, C3([V(1, 1.6, Z3 + 20), V(-1.4, 1.35, Z3 + 13), V(1.2, 1.55, Z3 + 9.5)]), C3([V(0, 2.6, Z3 - 2), V(0, 2.8, Z3 - 2), V(0, 3.2, Z3 - 2)])],
    [.82, 1, C3([V(-1.2, 1.8, Z4 + 18), V(.4, 2.0, Z4 + 10.5)]), C3([V(0, 3.6, Z4), V(0, 3.8, Z4)])]];
  const VEIL = [.34, .6, .82], VEILC = new THREE.Color('#F4E2CE');
  // couleur de brume par décor : chaude et sableuse, crème quand on dessine, dorée sur le sable, pêche à la fin
  const fogs = [[0, '#D7B08F', .05], [.14, '#C7A07F', .05], [.24, '#BE9878', .032], [.36, '#EFE3D6', .03], [.55, '#F3E8DC', .026], [.62, '#E2BD98', .03], [.8, '#E7BE98', .028], [.86, '#EDC7A4', .03], [1, '#F0CDAA', .03]];
  const fc = new THREE.Color(), fa = new THREE.Color(), fb = new THREE.Color();

  let cur = 0, tgt = 0, dirty = true, w = 0, h = 0, t0 = performance.now(), last = 0;
  const resize = () => { const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = portrait() ? 68 : 46; cam.updateProjectionMatrix(); dirty = true; };
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  function frame(p, time) {
    const sh = shots3.find(x => p < x[1]) || shots3[3], u = (p - sh[0]) / (sh[1] - sh[0]);
    sh[2].getPoint(u, cam.position); const l = sh[3].getPoint(u);   // même paramètre pour les deux courbes : la caméra et son regard restent synchronisés
    cam.position.y += Math.sin(time * .6) * .012; cam.lookAt(l);
    let i = 0; while (i < fogs.length - 2 && p > fogs[i + 1][0]) i++;
    const [a, ca, da] = fogs[i], [b, cb, db] = fogs[i + 1], k = ease((p - a) / (b - a));
    const veil = VEIL.reduce((m, c) => Math.max(m, Math.exp(-(((p - c) / .008) ** 2))), 0);
    fc.copy(fa.set(ca)).lerp(fb.set(cb), k).lerp(VEILC, veil); scene.fog.color.copy(fc); scene.background.copy(fc); scene.fog.density = da + (db - da) * k + veil * .7;
    traits.forEach(m => { const q = ease((p - .36 - m.userData.at * .16) / .07); m.geometry.setDrawRange(0, Math.floor(m.userData.n * q / 3) * 3); m.rotation.y = 0; });
    logoC.position.y = -3 + 6.15 * ease((p - .62) / .16);
    cadres.forEach(m => { m.position.y = m.userData.y + Math.sin(time * .5 + m.userData.ph) * .12 + (p - .82) * 2; });
    people.forEach(({ g, pose, ph }) => { if (pose !== 'stand') g.children[2].rotation.z = Math.sin(time * 1.3 + ph) * .02; });
    renderer.render(scene, cam);
  }
  return {
    set(p) { tgt = p; },
    tick(now) {
      resize();
      const dt = last ? Math.min(.1, (now - last) / 1000) : .016; last = now;
      cur += (tgt - cur) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(tgt - cur) < .00005) cur = tgt;   // même douceur quel que soit le nombre d'images par seconde
      frame(Math.min(.9999, Math.max(0, cur)), (now - t0) / 1000);
    }
  };
}
