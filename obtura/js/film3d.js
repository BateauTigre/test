/* Comment ça se passe : une scène 3D calculée en direct, la caméra avance avec le défilement (12/2026, v2)
   Mise en scène : six tableaux qui s'enchaînent par des voiles de brume, comme un spectacle de théâtre.
     0 Intro      salle aux paravents de papier, brume rose et sable
     1 On en parle   scène sombre, écran panoramique lumineux, silhouettes à contre-jour, le logo sur sa grosse base
       (puis le logo seul dans le noir)
     2 On dessine    salle crème, des arcs se tracent autour du logo
     3 On construit  désert, ciel lumineux, rochers, le logo sort du sable
     4 On l'entretient  atelier sombre, deux grands écrans, un escalier en spirale autour du logo
     5 Nos projets   nos sites flottent dans la brume, puis tout s'embrase aux couleurs du studio
   Chargé seulement quand la section approche ; sans WebGL ou sans animation, la page garde l'image fixe et la liste. */
import * as THREE from '../vendor/three/three.module.min.js';
import { SVGLoader } from '../vendor/three/SVGLoader.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';

export function start(sec, canvas) {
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
  scene.fog = new THREE.FogExp2('#D9B596', .04); scene.background = new THREE.Color('#D9B596');
  const cam = new THREE.PerspectiveCamera(46, 1, .1, 400);
  const hemi = new THREE.HemisphereLight('#FFE9D6', '#6A4E3E', 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#FFE2C4', 1.4); sun.position.set(-6, 10, 4); scene.add(sun);

  const std = (c, r = .8, m = 0, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e ? { emissive: e[0], emissiveIntensity: e[1] } : {}) });
  const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
  const M = {
    sol: std('#B79D84', .9), noir: basic('#0E0B09'), socle: std('#D4C5B4', .45, .05), sable: std('#CFAE88', 1), roche: std('#B58C69', .95),
    trait: basic('#231E1B'), lampe: basic('#FFE7C4'), marche: std('#CDBBA6', .6, .1),
    metal: new THREE.MeshStandardMaterial({ color: '#EDE4D8', roughness: .18, metalness: 1, envMapIntensity: 1.3 })
  };
  const tl = new THREE.TextureLoader();
  const tex = src => { const t = tl.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const add = (geo, mat, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const halo = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,236,210,1)'); r.addColorStop(.25, 'rgba(255,214,170,.45)'); r.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const glow = (x, y, z, s, parent, op = .9) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(x, y, z); sp.scale.set(s, s, 1); parent.add(sp); return sp; };

  // un décor = un groupe ; seul le décor en cours est dessiné (léger pour les téléphones)
  const sets = []; const mkSet = z => { const g = new THREE.Group(); g.position.z = z; g.visible = false; scene.add(g); sets.push(g); return g; };
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), M.sol); sol.rotation.x = -Math.PI / 2; sol.position.z = -150; scene.add(sol);

  // ---------------------------------------------------------------- silhouettes noires à contre-jour, établis
  const geo = { corps: new THREE.CapsuleGeometry(.19, .62, 4, 10), tete: new THREE.SphereGeometry(.12, 14, 10), jambe: new THREE.CapsuleGeometry(.075, .78, 3, 8), bras: new THREE.CapsuleGeometry(.055, .55, 3, 8) };
  const people = [];
  function person(P, x, z, ry, pose = 'stand', k = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(.94 + (k * 37 % 10) / 100); P.add(g);
    add(geo.jambe, M.noir, -.09, .47, 0, g); add(geo.jambe, M.noir, .09, .47, 0, g);
    const corps = add(geo.corps, M.noir, 0, 1.27, 0, g); add(geo.tete, M.noir, 0, 1.78, .02, g);
    const bl = add(geo.bras, M.noir, -.25, 1.25, 0, g), br = add(geo.bras, M.noir, .25, 1.25, 0, g);
    if (pose === 'work') { bl.rotation.x = br.rotation.x = -1.0; bl.position.set(-.22, 1.32, .2); br.position.set(.22, 1.32, .2); }
    if (pose === 'talk') { br.rotation.x = -.7; br.rotation.z = .3; br.position.set(.26, 1.33, .15); }
    people.push({ corps, ph: k * 1.7 }); return g;
  }
  function bench(P, x, z, ry, n = 2, k = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; P.add(g);
    box(1.7, .06, .75, M.noir, 0, 1.0, 0, g);
    for (const a of [-.78, .78]) for (const b of [-.32, .32]) box(.04, .97, .04, M.noir, a, .49, b, g);
    add(new THREE.CylinderGeometry(.07, .08, .08, 14), M.lampe, -.45, 1.42, 0, g); glow(-.45, 1.42, 0, .9, g, .8);
    for (let i = 0; i < n; i++) person(g, (i - (n - 1) / 2) * .7, -.62, 0, 'work', k + i);
  }

  // ---------------------------------------------------------------- le logo (le même tracé que le favicon)
  let logoGeo = null; const logos = [];
  function logo(P, x, y, z, h = 5.4) { const m = new THREE.Mesh(new THREE.BufferGeometry(), M.metal); m.position.set(x, y, z); m.userData.h = h; P.add(m); logos.push(m); if (logoGeo) fit(m); return m; }
  function fit(m) { m.geometry = logoGeo; const s = m.userData.h / 56; m.scale.set(s, -s, s); }
  fetch('favicon.svg').then(r => r.text()).then(t => {
    const shapes = new SVGLoader().parse(t.replace(/<style>.*?<\/style>/s, '')).paths.flatMap(p => SVGLoader.createShapes(p));
    const g = new THREE.ExtrudeGeometry(shapes, { depth: 7, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.1, bevelSegments: 5, curveSegments: 28 });
    g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, -c.z);
    logoGeo = g; logos.forEach(fit);
  }).catch(() => {});
  const socle = (P, x, z, r = 2.8, mat = M.socle) => add(new THREE.CylinderGeometry(r, r + .05, .45, 96), mat, x, .225, z, P);

  // ================================================================ 0 · intro : salle aux paravents de papier
  const S0 = mkSet(0);
  const grille = canvasTex(128, 512, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 512); g.fillStyle = '#5a3524';
    for (let i = 0; i <= 6; i++) g.fillRect(0, i * 512 / 6 - 5, 128, 10); g.fillRect(0, 0, 8, 512); g.fillRect(120, 0, 8, 512); g.fillRect(61, 0, 6, 512); });
  const papier = new THREE.MeshStandardMaterial({ map: grille, color: '#F8E6D2', emissive: '#FFD4AA', emissiveIntensity: 1.1, emissiveMap: grille, roughness: 1 });
  const paravent = (x, z, ry, n = 3, h = 4.2) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S0.add(g);
    for (let k = 0; k < n; k++) { const v = new THREE.Group(); v.position.x = (k - (n - 1) / 2) * .8; v.rotation.y = (k % 2 ? 1 : -1) * .32; g.add(v); box(.78, h, .04, papier, 0, h / 2, 0, v); } };
  paravent(-4.2, -6, 1.2); paravent(4.4, -9, -1.25); paravent(-4.8, -13, 1.1, 2); paravent(3.9, -3, -1.05, 2); paravent(-5.2, -19, 1.25, 2); paravent(5, -16, -1.15); paravent(0, -26, 0, 4, 5);
  for (const [x, y, z] of [[-1.4, 4.3, -7], [1.3, 3.9, -11], [-.6, 4.6, -16]]) { box(.9, 1.3, .9, papier, x, y, z, S0); glow(x, y, z, 4.2, S0, .55); }

  // ================================================================ 1 · on en parle : scène sombre, écran panoramique, silhouettes à contre-jour
  const S1 = mkSet(-60);
  const pano = add(new THREE.CylinderGeometry(13, 13, 7, 72, 1, true, -1.05, 2.1), basic('#ffffff', { map: tex('images/hd/collines.webp'), side: THREE.BackSide, toneMapped: false }), 0, 3.5, -2, S1);
  pano.rotation.y = Math.PI;
  for (const x of [-9.5, 9.5]) glow(x, 3, -10, 9, S1, .35);
  socle(S1, 0, 0); const logo1 = logo(S1, 0, 3.15, 0);
  bench(S1, -3.6, 2.4, .3, 2, 0); bench(S1, 3.6, 1.8, -.35, 2, 2); bench(S1, -6.2, -1.6, .7, 1, 4); bench(S1, 6.2, -2.2, -.7, 1, 5);
  person(S1, 1.9, 4.6, -2.3, 'talk', 3); person(S1, 1.2, 3.8, .9, 'stand', 1);
  // le logo seul dans le noir, juste après
  const S1b = mkSet(-100);
  const logoNoir = logo(S1b, 0, 2.4, 0, 3.4);
  const spot = new THREE.PointLight('#FFD9A8', 40, 14, 2); spot.position.set(2.5, 4.5, 4); S1b.add(spot);

  // ================================================================ 2 · on dessine : salle crème, des arcs se tracent autour du logo
  const S2 = mkSet(-140);
  add(new THREE.PlaneGeometry(70, 24), basic('#FFF4E8'), 0, 10, -16, S2);
  socle(S2, 0, 0, 2.8, std('#E8DED2', .5)); const logo2 = logo(S2, 0, 3.15, 0);
  const traits = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 34; i++) {
    const r = 3.6 + rnd() * 7, y = 2 + rnd() * 6.5, a0 = rnd() * Math.PI * 2, span = .5 + rnd() * .8, tilt = (rnd() - .5) * .6;
    const pts = []; for (let k = 0; k <= 24; k++) { const a = a0 + span * k / 24; pts.push(V(Math.cos(a) * r, y + tilt * k / 24, Math.sin(a) * r)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .018 + rnd() * .02, 5, false);
    const m = add(g, M.trait, 0, 0, 0, S2); m.userData = { n: g.index.count, at: i / 34 }; g.setDrawRange(0, 0); traits.push(m);
  }
  bench(S2, -3.8, 2.6, .5, 2, 1); bench(S2, 4.0, 1.4, -.6, 2, 3); person(S2, 1.6, 4.4, 2.8, 'stand', 0);

  // ================================================================ 3 · on construit : désert, ciel lumineux, le logo sort du sable
  const S3 = mkSet(-190);
  const dunes = new THREE.PlaneGeometry(80, 60, 120, 90), dp = dunes.attributes.position;
  for (let i = 0; i < dp.count; i++) { const x = dp.getX(i), y = dp.getY(i); dp.setZ(i, .35 * Math.sin(x * .35 + y * .2) + .25 * Math.sin(x * .9 - y * .6) + .12 * Math.sin(x * 2.1 + y * 1.3)); }
  dunes.computeVertexNormals(); const du = add(dunes, M.sable, 0, .02, -8, S3); du.rotation.x = -Math.PI / 2;
  const ciel = canvasTex(8, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256);
    r.addColorStop(0, '#7FA6FF'); r.addColorStop(.45, '#BFD4FF'); r.addColorStop(.8, '#FFE1C4'); r.addColorStop(1, '#FFC79A'); g.fillStyle = r; g.fillRect(0, 0, 8, 256); });
  add(new THREE.PlaneGeometry(40, 18), basic('#ffffff', { map: ciel, toneMapped: false }), 0, 8.5, -14, S3);
  for (const [x, z, sx, sy] of [[-6.6, -3, 1.9, 3.9], [6.4, -4, 1.8, 4.3], [-9.5, -7, 1.5, 2.6], [9.8, -9, 1.7, 3]]) {
    const g = new THREE.SphereGeometry(1, 56, 36), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + .16 * Math.sin(v.x * 5 + x) * Math.cos(v.y * 4 + z) + .08 * Math.sin(v.z * 9)); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const r = add(g, M.roche, x, sy * .8, z, S3); r.scale.set(sx, sy, sx);
  }
  const logo3 = logo(S3, 0, -3, -2);
  bench(S3, -2.9, 2.2, .2, 2, 2); bench(S3, 3.1, 2.6, -.25, 2, 4); person(S3, -.9, 4.8, 3.2, 'stand', 5);

  // ================================================================ 4 · on l'entretient : atelier sombre, deux grands écrans, escalier en spirale
  const S4 = mkSet(-240);
  for (const [x, img] of [[-7.5, 'lac'], [7.5, 'canopee']]) {
    const s = add(new THREE.PlaneGeometry(9, 6.5), basic('#ffffff', { map: tex(`images/hd/${img}.webp`), toneMapped: false }), x, 3.6, -6, S4);
    s.rotation.y = -Math.sign(x) * .35; glow(x, 3.6, -5.5, 12, S4, .3);
  }
  const logo4 = logo(S4, 0, 3.2, -1, 4.6);
  const escalier = new THREE.Group(); escalier.position.set(0, 0, -1); S4.add(escalier);
  for (let i = 0; i < 22; i++) { const a = i * .4, y = .12 + i * .2; const m = box(1.5, .1, .5, M.marche, Math.cos(a) * 3.6, y, Math.sin(a) * 3.6, escalier); m.rotation.y = -a; }
  add(new THREE.CylinderGeometry(.05, .05, 7, 8), M.noir, 0, 3.5, 0, escalier);
  bench(S4, -4.6, 3.4, .45, 2, 0); bench(S4, 4.8, 3.0, -.5, 2, 3); person(S4, 2.2, 5.2, 2.9, 'stand', 2); person(S4, -1.8, 5.6, -2.9, 'talk', 4);

  // ================================================================ 5 · nos projets flottent, puis tout s'embrase aux couleurs du studio
  const S5 = mkSet(-290);
  socle(S5, 0, -2, 2.6); const logo5 = logo(S5, 0, 3.0, -2, 5.0);
  const shots = ['boutique', 'ville-2cv', 'vins', 'particules', 'concept-1', 'concept-2', 'concept-3', 'concept-4', 'concept-5', 'concept-6'];
  const spots = [[-6.5, 4.6, 1], [-3.4, 8.2, 3], [-4.6, 6.3, -1], [4.2, 2.6, 3.5], [6.6, 4.8, .5], [3.6, 6.6, -1.2], [-9.4, 8.6, -2], [8.8, 2.9, -2.5], [-1.9, 5.9, 5.2], [2.2, 5.4, 5.4], [-7.5, 7.3, 2.5], [7.8, 7.0, 2], [2.6, 8.9, -4], [-8.4, 3.2, -1]];
  const cadres = spots.map(([x, y, z], i) => { const s = .85 + ((i * 53) % 40) / 100;
    const m = add(new THREE.PlaneGeometry(1.6 * s, 1.0 * s), basic('#ffffff', { map: tex(`images/hd/projets/${shots[i % shots.length]}.webp`), side: THREE.DoubleSide, toneMapped: false, transparent: true }), x, y, z, S5);
    m.rotation.y = -Math.atan2(x, 12) * .6; m.userData = { y, ph: i * .9 }; return m; });
  // le feu : un rideau de flammes procédurales, bleu, violet, rose, orange (le dégradé du studio)
  const feu = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false,
    uniforms: { t: { value: 0 }, k: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float t, k;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.03; a *= .5; } return s; }
      void main(){
        vec2 p = v * vec2(3.2, 2.); float q = fbm(p + vec2(0., -t * .55)); float f = fbm(p + q * 1.6 + vec2(t * .08, -t * .9));
        float flame = smoothstep(.25, .85, f * (1.25 - v.y * .7));
        vec3 c = mix(vec3(.184, .27, 1.), vec3(.478, .235, 1.), smoothstep(.0, .35, flame));
        c = mix(c, vec3(1., .31, .545), smoothstep(.3, .6, flame)); c = mix(c, vec3(1., .54, .24), smoothstep(.55, .85, flame)); c = mix(c, vec3(1., .93, .8), smoothstep(.85, 1., flame));
        gl_FragColor = vec4(c * (.35 + flame), k * smoothstep(0., .25, flame + .1)); }` });
  const rideau = add(new THREE.PlaneGeometry(64, 30), feu, 0, 10, -14, S5);
  const fondRose = add(new THREE.PlaneGeometry(64, 30), basic('#F2CDB0'), 0, 10, -14.2, S5);

  // ---------------------------------------------------------------- les plans : position de la caméra et regard, avec le même paramètre
  const C3 = pts => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  //  [début, fin, décor, trajet caméra, regard, brume, densité, lumière ambiante]
  const SH = [
    [0, .12, S0, C3([V(0, 1.65, 6), V(.2, 1.7, -4), V(.4, 1.75, -14)]), C3([V(0, 2.4, -14), V(0, 2.5, -22), V(0, 2.6, -28)]), '#D8B092', .05, 1.3],
    [.12, .3, S1, C3([V(-7, 1.8, 11.5), V(-2.5, 1.75, 10.5), V(2.5, 1.8, 10), V(6.5, 1.9, 9)]), C3([V(-.5, 3, 0), V(0, 3.1, 0), V(0, 3.1, 0), V(.5, 3.2, 0)]), '#17110D', .03, .25],
    [.3, .37, S1b, C3([V(-2.6, 2.6, 6.4), V(0, 2.4, 6.8), V(2.6, 2.3, 6.2)]), C3([V(0, 2.4, 0), V(0, 2.4, 0), V(0, 2.4, 0)]), '#050404', .05, .05],
    [.37, .53, S2, C3([V(-2.5, 1.9, 16), V(-5.5, 2.0, 10.5), V(-.8, 2.0, 9.8), V(4.5, 2.1, 9)]), C3([V(0, 3, 0), V(0, 3.1, 0), V(0, 3.15, 0), V(0, 3.2, 0)]), '#EFE3D6', .028, 1.4],
    [.53, .69, S3, C3([V(1, 1.6, 20), V(-1.4, 1.35, 13), V(1.2, 1.55, 9.5)]), C3([V(0, 2.6, -2), V(0, 2.8, -2), V(0, 3.2, -2)]), '#E8C9A8', .026, .9],
    [.69, .84, S4, C3([V(-3.5, 1.9, 15), V(0, 1.8, 12), V(3.2, 2.2, 9.5)]), C3([V(0, 3.2, -1), V(0, 3.3, -1), V(0, 3.6, -1)]), '#1E1712', .03, .3],
    [.84, 1, S5, C3([V(-1.2, 1.8, 18), V(.4, 2.0, 10.5)]), C3([V(0, 3.6, 0), V(0, 3.8, 0)]), '#EDC7A4', .03, 1.2]];
  const fa = new THREE.Color(), fb = new THREE.Color(), pv = new THREE.Vector3();
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);

  let cur = 0, tgt = 0, w = 0, h = 0, t0 = performance.now(), last = 0, shown = null;
  const resize = () => { const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = h > w * 1.05 ? 68 : 46; cam.updateProjectionMatrix(); };
  function frame(p, time) {
    const k = SH.findIndex(s => p < s[1]), sh = SH[k === -1 ? SH.length - 1 : k], si = SH.indexOf(sh);
    if (shown !== sh[2]) { if (shown) shown.visible = false; sh[2].visible = true; shown = sh[2]; }
    const u = (p - sh[0]) / (sh[1] - sh[0]);
    sh[3].getPoint(u, cam.position); cam.position.add(sh[2].position); const l = sh[4].getPoint(u).add(sh[2].position);
    if (si) l.y += h > w * 1.05 ? .9 : 1.5;   // le regard un peu plus haut : le sujet descend sous le titre centré
    cam.position.y += Math.sin(time * .6) * .012; cam.lookAt(l);
    // voile : à l'entrée et à la sortie de chaque plan, la brume s'épaissit vers la couleur du plan voisin
    const prev = SH[Math.max(0, si - 1)], next = SH[Math.min(SH.length - 1, si + 1)], len = sh[1] - sh[0];
    const vin = si === 0 ? 0 : Math.exp(-(((u * len) / .012) ** 2)), vout = si === SH.length - 1 ? 0 : Math.exp(-((((1 - u) * len) / .012) ** 2));
    fa.set(sh[5]); if (vin > vout) fa.lerp(fb.set(prev[5]), vin * .5); else fa.lerp(fb.set(next[5]), vout * .5);
    scene.fog.color.copy(fa); scene.background.copy(fa); scene.fog.density = sh[6] + Math.max(vin, vout) * .7;
    hemi.intensity = sh[7]; sun.intensity = sh[7] * 1.1; sol.visible = sh[2] !== S1b;
    // ce qui bouge avec le défilement
    logo1.rotation.y = (u - .5) * .5;
    logoNoir.rotation.y = -.9 + u * 1.8; logoNoir.position.y = 2.4 + Math.sin(time * .8) * .06;
    logo2.rotation.y = .5 - u * .4;
    traits.forEach(m => { const q = ease((u - .05 - m.userData.at * .55) / .3); m.geometry.setDrawRange(0, Math.floor(m.userData.n * q / 3) * 3); });
    logo3.position.y = -3 + 6.15 * ease(u / .7);
    escalier.rotation.y = u * 1.2; logo4.rotation.y = -u * .6;
    logo5.rotation.y = Math.sin(time * .3) * .15;
    cadres.forEach(m => { m.position.y = m.userData.y + Math.sin(time * .5 + m.userData.ph) * .12 + u * 1.5;
      // aucune image ne passe sous le titre : celles qui entrent dans la bande du haut s'effacent
      m.getWorldPosition(pv).project(cam); const tall = h > w * 1.05, band = ease((pv.y - (tall ? .2 : .12)) / .2) * ease(((tall ? 1.2 : .62) - Math.abs(pv.x)) / .15);
      m.material.opacity = 1 - band; m.visible = band < .98; });
    feu.uniforms.t.value = time; feu.uniforms.k.value = ease((u - .45) / .4); fondRose.visible = feu.uniforms.k.value < 1;
    people.forEach(({ corps, ph }) => { corps.rotation.z = Math.sin(time * 1.3 + ph) * .02; });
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
