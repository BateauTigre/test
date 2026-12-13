/* Comment ça se passe : une scène 3D calculée en direct, la caméra avance avec le défilement (12/2026, v3)
   Reprend plan par plan la mise en scène de la vidéo de référence de Gabriel ; le logo Obtura flotte à la place de l'objet central.
     0 Intro        salle rose et brumeuse, paravents en treillis suspendus, sol brillant ; la caméra tourne vers la droite
     1 On en parle  fond noir, grand écran courbe lumineux (collines), colonnes dorées, établis et silhouettes à contre-jour
       (puis le logo seul dans le noir, un nuage)
     2 On dessine   panneau de ciel bleu entre deux falaises blanches, îlot de sable, deux bureaux face à face
     3 On construit salle crème, anneaux de traits suspendus, tables à dessin hautes et tabourets ; le logo pivote
     4 On l'entretient  salle sombre et dorée, escalier en spirale, deux tableaux turquoise, établis et lampes d'architecte
     5 Nos projets  salle noire, grand écran : on y dessine le logo, puis nos sites défilent ; spectateurs debout
     6 Construisons le vôtre  salle pêche, nos projets en cartes flottantes, un coussin, puis des flammes
   Chargé seulement quand la section approche ; sans WebGL ou sans animation, la page garde l'image fixe et la liste. */
import * as THREE from '../vendor/three/three.module.min.js';
import { SVGLoader } from '../vendor/three/SVGLoader.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { EffectComposer } from '../vendor/three/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../vendor/three/postprocessing/ShaderPass.js';
import { OutputPass } from '../vendor/three/postprocessing/OutputPass.js';

export function start(sec, canvas) {
  const small = matchMedia('(max-width: 760px)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  const DPR = Math.min(devicePixelRatio || 1, small ? 1.3 : 1.5);
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), .04).texture;   // reflets réservés au métal du logo : les silhouettes restent sombres
  scene.fog = new THREE.FogExp2('#D7A68C', .05); scene.background = new THREE.Color('#D7A68C');
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 300);
  const hemi = new THREE.HemisphereLight('#FFE9D6', '#5A4030', 1); scene.add(hemi);
  const key = new THREE.DirectionalLight('#FFE2C4', 1); key.position.set(-3, 6, 8); scene.add(key);
  const back = new THREE.DirectionalLight('#FFD2A0', 1.4); back.position.set(0, 4, -10); scene.add(back);

  // rendu « cinéma » : halo des lumières, vignettage, grain
  const composer = new EffectComposer(renderer); composer.setPixelRatio(DPR);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .5, .4, 1.0); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, vig: { value: .6 }, vel: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float t, vig; uniform vec2 vel; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec4 c = vec4(0.); for (int i = 0; i < 9; i++) c += texture2D(tDiffuse, vUv + vel * (float(i) / 8. - .5)); c /= 9.; float d = length((vUv - .5) * vec2(1.1, 1.));
        c.rgb *= mix(1., smoothstep(.95, .2, d), vig); c.rgb += (h(vUv * 1400. + fract(t) * 37.) - .5) * .035; gl_FragColor = c; }` });
  composer.addPass(grade);

  // ---------------------------------------------------------------- outils
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const std = (c, r = .85, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  const hdr = (k, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), toneMapped: false, ...o });
  const tl = new THREE.TextureLoader();
  const tex = src => { const t = tl.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const ctex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const add = (geo, mat, x, y, z, P) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); P.add(o); return o; };
  const box = (w, h, d, mat, x, y, z, P) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, P);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const halo = ctex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const glow = (P, x, y, z, sx, sy, color = '#FFD2A0', op = .8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    s.position.set(x, y, z); s.scale.set(sx, sy, 1); P.add(s); return s; };
  // bruit 3D pour les rochers et le sable
  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const n3 = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf), L = (a, b, t) => a + (b - a) * t, c = (i, j, k) => h3(xi + i, yi + j, zi + k);
    return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w); };
  const fbm = (x, y, z) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * n3(x * f, y * f, z * f); f *= 2.07; a *= .5; } return s; };

  // un décor = un groupe ; seul le décor en cours est dessiné
  const sets = []; const mkSet = (z, floorColor, floorRough = .55) => { const g = new THREE.Group(); g.position.z = z; g.visible = false; scene.add(g); sets.push(g);
    if (floorColor) { const f = add(new THREE.PlaneGeometry(90, 90), std(floorColor, floorRough, 0, { envMapIntensity: .25 }), 0, 0, 0, g); f.rotation.x = -Math.PI / 2; }
    return g; };

  // ---------------------------------------------------------------- personnages (silhouettes réalistes, posées comme dans la vidéo)
  const UP = V(0, 1, 0);
  const torsoGeo = (() => { const pts = [[.0, 0], [.15, .0], [.165, .1], [.15, .28], [.165, .5], [.185, .72], [.19, .86], [.12, .96], [.055, 1]].map(([r, y]) => new THREE.Vector2(r, y)); return new THREE.LatheGeometry(pts, 20); })();
  const coatGeo = (() => { const pts = [[.17, 0], [.215, -.35], [.24, -.62], [.0, -.62]].map(([r, y]) => new THREE.Vector2(r, y)); return new THREE.LatheGeometry(pts, 20); })();
  const skirtGeo = (() => { const pts = [[.16, 0], [.2, -.3], [.21, -.5], [0, -.5]].map(([r, y]) => new THREE.Vector2(r, y)); return new THREE.LatheGeometry(pts, 20); })();
  const sph = new THREE.SphereGeometry(1, 16, 12);
  function limb(G, a, b, r1, r2, m) { const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, L, 10), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); G.add(o);
    const j = new THREE.Mesh(sph, m); j.scale.setScalar(r2 * 1.02); j.position.copy(b); G.add(j); }
  const C = { noir: std('#121010', .9), sombre: std('#262220', .9), gris: std('#4a4540', .9), beige: std('#a8977d', .85), blanc: std('#d9d4cc', .8), peau: std('#3a2c25', .7), cheveux: std('#141010', .9), chaussure: std('#0d0c0c', .6) };
  // poses : positions des articulations, le personnage regarde vers +z
  function pose(name, o = {}) {
    const hs = o.hs ?? .74, dh = o.dh ?? 1.02;
    const P = { P: V(0, .97, 0), N: V(0, 1.47, .01), H: V(0, 1.62, .03), E: [V(-.24, 1.18, -.02), V(.24, 1.18, -.02)], W: [V(-.25, .93, .04), V(.25, .93, .04)],
      K: [V(-.1, .52, .02), V(.1, .52, .02)], A: [V(-.1, .09, 0), V(.1, .09, 0)] };
    if (name === 'table') { P.N = V(0, 1.45, .1); P.H = V(0, 1.59, .15); P.E = [V(-.25, 1.18, .2), V(.25, 1.18, .2)]; P.W = [V(-.17, dh + .02, .4), V(.17, dh + .02, .4)]; }
    if (name === 'lean') { P.P = V(.03, .96, 0); P.N = V(.06, 1.45, .06); P.H = V(.07, 1.6, .09); P.E[1] = V(.3, 1.2, .12); P.W[1] = V(.28, dh + .02, .34); P.K[0] = V(-.12, .53, .08); P.A[0] = V(-.15, .09, -.02); }
    if (name === 'sit') { P.P = V(0, hs + .08, 0); P.N = V(0, hs + .57, .12); P.H = V(0, hs + .71, .16); P.K = [V(-.1, hs + .05, .42), V(.11, hs + .05, .42)];
      P.A = hs > .6 ? [V(-.1, .32, .32), V(.11, .32, .3)] : [V(-.1, .09, .46), V(.11, .09, .46)];
      P.E = [V(-.23, hs + .3, .24), V(.23, hs + .3, .24)]; P.W = [V(-.14, dh + .03, .46), V(.14, dh + .03, .46)]; }
    if (o.phone) { P.E[1] = V(.24, P.N.y - .22, P.N.z + .06); P.W[1] = V(.11, P.H.y - .04, P.H.z + .02); }
    if (o.head) { P.E[1] = V(.3, P.N.y + .14, P.N.z); P.W[1] = V(.1, P.H.y + .1, P.H.z - .02); }
    if (o.pockets) { P.E = [V(-.25, 1.18, -.04), V(.25, 1.18, -.04)]; P.W = [V(-.19, .97, .05), V(.19, .97, .05)]; }
    if (o.reach) { P.E[1] = V(.36, 1.3, .25); P.W[1] = V(.5, 1.28, .5); }
    return P;
  }
  function person(S, x, z, ry, name, o = {}) {
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; G.scale.setScalar(o.s ?? 1); S.add(G);
    const top = C[o.top || 'noir'], bas = C[o.bas || 'noir'], J = pose(name, o), f = !!o.f;
    // jambes, chaussures
    for (const i of [0, 1]) { const hip = J.P.clone().add(V(i ? .085 : -.085, -.02, 0)); limb(G, hip, J.K[i], f ? .075 : .085, .06, bas); limb(G, J.K[i], J.A[i], .058, .042, bas);
      const sh = add(new THREE.BoxGeometry(.09, .07, .24), C.chaussure, J.A[i].x, J.A[i].y - .04, J.A[i].z + .06, G); }
    // buste (tourné vers le cou), manteau ou jupe
    const d = new THREE.Vector3().subVectors(J.N, J.P), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
    const t = new THREE.Mesh(torsoGeo, top); t.position.copy(J.P); t.quaternion.copy(q); t.scale.set(f ? .88 : 1, L, f ? .62 : .66); G.add(t);
    if (o.coat) { const c = new THREE.Mesh(coatGeo, C[o.coat]); c.position.copy(J.P).add(V(0, .05, 0)); c.scale.set(1, name === 'sit' ? .45 : 1, .75); G.add(c); }
    if (o.skirt) { const c = new THREE.Mesh(skirtGeo, top); c.position.copy(J.P); c.scale.set(1, 1, .8); G.add(c); }
    // bras, mains
    for (const i of [0, 1]) { const S0 = J.N.clone().add(V(i ? (f ? .16 : .185) : -(f ? .16 : .185), -.07, -.01)); const arm = o.coat && !o.coatSleeve ? C[o.coat] : top;
      limb(G, S0, J.E[i], f ? .05 : .058, .046, arm); limb(G, J.E[i], J.W[i], .045, .036, arm); const hd = new THREE.Mesh(sph, C.peau); hd.scale.set(.04, .055, .03); hd.position.copy(J.W[i]); G.add(hd); }
    // cou, tête, cheveux
    limb(G, J.N, J.H.clone().add(V(0, -.08, 0)), .05, .045, C.peau);
    const hd = new THREE.Mesh(sph, C.peau); hd.scale.set(.088, .112, .1); hd.position.copy(J.H); G.add(hd);
    const hair = o.hair || (f ? 'long' : 'court');
    const cap = new THREE.Mesh(sph, C.cheveux); cap.scale.set(.096, .1, .108); cap.position.copy(J.H).add(V(0, .03, -.012)); G.add(cap);
    if (hair === 'long') { const b = new THREE.Mesh(sph, C.cheveux); b.scale.set(.12, .2, .07); b.position.copy(J.H).add(V(0, -.12, -.07)); G.add(b); }
    if (hair === 'queue') { limb(G, J.H.clone().add(V(0, .04, -.1)), J.H.clone().add(V(0, -.2, -.15)), .035, .02, C.cheveux); }
    if (hair === 'capuche') { const b = new THREE.Mesh(sph, C[o.top || 'noir']); b.scale.set(.13, .16, .14); b.position.copy(J.H).add(V(0, .0, -.03)); G.add(b); }
    return G;
  }
  // ---------------------------------------------------------------- mobilier
  const BOIS = std('#33261d', .6), METAL = std('#1a1816', .45, .6), NOIRM = std('#0f0d0c', .7);
  function deskHigh(S, x, z, ry, w = 1.8, h = 1.02, m = BOIS) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; S.add(G);
    box(w, .05, .72, m, 0, h, 0, G);
    for (const s of [-1, 1]) { const leg = box(.05, h, .6, m, s * (w / 2 - .12), h / 2, 0, G); leg.rotation.z = s * .06; }
    box(w - .3, .04, .04, m, 0, .35, 0, G); return G; }
  function drafting(S, x, z, ry, w = 1.2, h = 1.04) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; S.add(G);
    const top = box(w, .03, .7, std('#5a4a3a', .6), 0, h, 0, G); top.rotation.x = -.06;
    for (const a of [-1, 1]) { box(.03, h, .03, METAL, a * (w / 2 - .06), h / 2, -.28, G); box(.03, h, .03, METAL, a * (w / 2 - .06), h / 2, .28, G); }
    box(w - .1, .025, .025, METAL, 0, .18, .28, G); return G; }
  function pedestal(S, x, z, ry) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; S.add(G);
    box(1.0, .8, .58, NOIRM, 0, .4, 0, G); box(1.08, .04, .66, NOIRM, 0, .82, 0, G); return G; }
  function stool(S, x, z, h = .74) { const G = new THREE.Group(); G.position.set(x, 0, z); S.add(G);
    add(new THREE.CylinderGeometry(.17, .17, .04, 20), METAL, 0, h, 0, G);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; limb(G, V(Math.cos(a) * .12, h, Math.sin(a) * .12), V(Math.cos(a) * .2, 0, Math.sin(a) * .2), .012, .012, METAL); }
    const ring = add(new THREE.TorusGeometry(.17, .01, 6, 24), METAL, 0, .3, 0, G); ring.rotation.x = Math.PI / 2; return G; }
  function archLamp(S, G, x, y, z, ry = 0) { const L = new THREE.Group(); L.position.set(x, y, z); L.rotation.y = ry; G.add(L);
    limb(L, V(0, 0, 0), V(0, .45, -.05), .012, .012, METAL); limb(L, V(0, .45, -.05), V(.38, .5, .05), .012, .012, METAL);
    const head = add(new THREE.ConeGeometry(.07, .12, 16, 1, true), METAL, .4, .45, .07, L); head.rotation.z = .3;
    add(new THREE.SphereGeometry(.03, 8, 6), hdr(3), .4, .41, .07, L); const gl = glow(L, .4, .38, .07, .7, .7, '#FFE2B8', .7); return L; }
  function laptop(G, x, y, z, ry = 0) { const L = new THREE.Group(); L.position.set(x, y, z); L.rotation.y = ry; G.add(L);
    box(.34, .015, .24, METAL, 0, 0, 0, L); const s = box(.34, .22, .012, hdr(1.6, { color: new THREE.Color(1.2, 1.3, 1.5) }), 0, .11, -.12, L); s.rotation.x = -.25; return L; }
  function monitor(G, x, y, z, ry = 0) { const L = new THREE.Group(); L.position.set(x, y, z); L.rotation.y = ry; G.add(L);
    box(.05, .25, .05, METAL, 0, .12, 0, L); box(.62, .38, .03, METAL, 0, .44, 0, L); box(.58, .34, .01, hdr(1.3, { color: new THREE.Color(1.1, 1.15, 1.3) }), 0, .44, .02, L); return L; }

  // ---------------------------------------------------------------- le logo (même tracé que le favicon), en métal poli doré ou argenté
  const OR = new THREE.MeshStandardMaterial({ color: '#E4BE76', roughness: .2, metalness: 1, envMap: envTex, envMapIntensity: 1.5 });
  const ARGENT = new THREE.MeshStandardMaterial({ color: '#ECECEE', roughness: .16, metalness: 1, envMap: envTex, envMapIntensity: 1.4 });
  let logoGeo = null, logoD = ''; const logos = [];
  function logo(S, x, y, z, h, mat) { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.position.set(x, y, z); m.userData = { h, y }; S.add(m); logos.push(m); if (logoGeo) fit(m); return m; }
  function fit(m) { m.geometry = logoGeo; const s = m.userData.h / 56; m.scale.set(s, -s, s); }
  fetch('favicon.svg').then(r => r.text()).then(t => {
    const svg = t.replace(/<style>.*?<\/style>/s, ''); logoD = (svg.match(/ d="([^"]+)"/) || [])[1] || '';
    const shapes = new SVGLoader().parse(svg).paths.flatMap(p => SVGLoader.createShapes(p));
    const g = new THREE.ExtrudeGeometry(shapes, { depth: 6, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1.2, bevelSegments: 6, curveSegments: 32 });
    g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, -c.z);
    logoGeo = g; logos.forEach(fit);
  }).catch(() => {});

  // ================================================================ 0 · intro : salle rose, paravents en treillis
  const S0 = mkSet(0, '#5E4234', .32);
  const wallM = std('#C99A82', 1);
  box(30, 10, .2, wallM, 0, 5, -14, S0); box(.2, 10, 30, wallM, -9, 5, -2, S0); box(.2, 10, 30, wallM, 9, 5, -2, S0); box(30, .2, 30, std('#B98A72', 1), 0, 8, -2, S0);
  const lattice = (sd, w = 256, h = 400) => ctex(w, h, (g) => { let s = sd; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#FBDDB8'); gr.addColorStop(1, '#F1BC8C'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6A321E'; const F = 10; g.fillRect(0, 0, w, F); g.fillRect(0, h - F, w, F); g.fillRect(0, 0, F, h); g.fillRect(w - F, 0, F, h);
    const cols = [0]; let x = 0; while (x < w - 40) { x += 46 + r() * 36; cols.push(Math.min(w, x)); } cols.push(w);
    cols.forEach(c => g.fillRect(c - 3, 0, 6, h));
    for (let i = 0; i < cols.length - 1; i++) { let y = 0; while (y < h - 30) { y += 34 + r() * 58; g.fillRect(cols[i], y - 3, cols[i + 1] - cols[i], 6); } } });
  const screenM = (sd, k = 1.15, c = '#FFC896') => new THREE.MeshStandardMaterial({ map: lattice(sd), emissiveMap: lattice(sd), emissive: c, emissiveIntensity: k, roughness: 1, side: THREE.DoubleSide });
  for (const [x, sd] of [[-.82, 3], [.82, 5]]) { add(new THREE.PlaneGeometry(1.55, 2.7), screenM(sd), x, 2.75, -9, S0);
    for (const dx of [-.6, .6]) add(new THREE.CylinderGeometry(.006, .006, 4, 4), METAL, x + dx, 6.1, -9, S0); }
  const lg = add(new THREE.PlaneGeometry(2.1, 2.5), screenM(7, 1), -5.4, 1.25, -8.2, S0); lg.rotation.set(0, .4, .07);
  const rg = add(new THREE.PlaneGeometry(1.9, 3.9), screenM(9, 1.7, '#FF9A55'), 6.2, 1.95, -5.2, S0); rg.rotation.y = -.55;
  glow(S0, 0, 2.8, -11.5, 16, 10, '#FFD9C0', .55); glow(S0, 0, .05, -7.5, 9, 1.6, '#FFB27A', .5); glow(S0, -1.5, .05, -1, 7, 1.2, '#FF9F5A', .45); glow(S0, 2.2, .05, 1, 5, 1, '#FF9F5A', .4);
  glow(S0, 6.2, .05, -4.6, 4, 1.4, '#FF8A40', .5);

  // ================================================================ 1 · on en parle : écran courbe, colonnes dorées, établis
  const S1 = mkSet(-60, '#4A3324', .4);
  const panoC = document.createElement('canvas'); panoC.width = 2048; panoC.height = 512; const pg = panoC.getContext('2d'); pg.fillStyle = '#fff'; pg.fillRect(0, 0, 2048, 512);
  const panoT = new THREE.CanvasTexture(panoC); panoT.colorSpace = THREE.SRGBColorSpace; panoT.wrapS = THREE.RepeatWrapping; panoT.repeat.x = -1; panoT.offset.x = 1;
  const im = new Image(); im.onload = () => { const w = 1150, x = (2048 - w) / 2; pg.drawImage(im, 0, im.height * .25, im.width, im.height * .75, x, 150, w, 362);
    const fade = (x0, x1, a0, a1) => { const L = pg.createLinearGradient(x0, 0, x1, 0); L.addColorStop(0, `rgba(255,250,244,${a0})`); L.addColorStop(1, `rgba(255,250,244,${a1})`); pg.fillStyle = L; pg.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), 512); };
    fade(x, x + 260, 1, 0); fade(x + w - 260, x + w, 0, 1); const T = pg.createLinearGradient(0, 120, 0, 300); T.addColorStop(0, 'rgba(255,250,244,1)'); T.addColorStop(1, 'rgba(255,250,244,0)'); pg.fillStyle = T; pg.fillRect(x, 0, w, 300);
    panoT.needsUpdate = true; }; im.src = 'images/hd/collines.webp';
  const pano = add(new THREE.CylinderGeometry(11, 11, 5.4, 96, 1, true, Math.PI - 1.02, 2.04), new THREE.MeshBasicMaterial({ map: panoT, side: THREE.BackSide, color: new THREE.Color(1.22, 1.15, 1.06), toneMapped: false }), 0, 2.7, 3, S1);
  const colT = ctex(4, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, '#FFFBF2'); r.addColorStop(.5, '#FFE0AE'); r.addColorStop(1, '#A8743A'); g.fillStyle = r; g.fillRect(0, 0, 4, 256); });
  const colM = new THREE.MeshStandardMaterial({ color: '#F3D7A6', emissive: '#FFE1B0', emissiveMap: colT, emissiveIntensity: 1.05, roughness: .35, metalness: .3 });
  seed = 21;
  for (const [a0, a1, n] of [[Math.PI + .42, Math.PI + .98, 9], [Math.PI - .98, Math.PI - .36, 9]]) for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (i + rnd() * .5) / n, r = 9.4 - rnd() * 1.6, hgt = 1 + rnd() * 3 + Math.abs(a - Math.PI) * 1.4, rad = .22 + rnd() * .3;
    add(new THREE.CylinderGeometry(rad, rad, hgt, 24), colM, Math.sin(a) * r, hgt / 2, 3 + Math.cos(a) * r, S1); }
  for (const [x, z, r] of [[-4.6, 1.2, .5], [5.2, 2.2, .45], [-1.8, 3.8, .35]]) add(new THREE.CylinderGeometry(r, r, .12, 28), colM, x, .06, z, S1);
  glow(S1, -5, .05, -3, 8, 1.6, '#FFB060', .45); glow(S1, 5, .05, -3, 8, 1.6, '#FFB060', .45); glow(S1, 0, .05, -5, 12, 1.4, '#FFE8CC', .3);
  { // établi de gauche : femme accoudée, homme assis sur un tabouret haut, homme debout
    deskHigh(S1, -2.7, 1.0, 0, 1.9); stool(S1, -2.6, 1.5); person(S1, -2.6, 1.55, Math.PI, 'sit', { dh: 1.02 });
    person(S1, -3.55, 1.25, Math.PI * .62, 'lean', { f: true, hair: 'long' }); person(S1, -1.7, 1.45, Math.PI + .75, 'table', { top: 'sombre' });
    // établi central : homme de dos, une personne assise derrière
    const d = deskHigh(S1, .45, -1.25, 0, 1.4); person(S1, -.4, -.95, Math.PI * .7, 'table'); stool(S1, .45, -1.75); person(S1, .45, -1.75, 0, 'sit', { top: 'sombre' });
    // établi de droite : homme debout derrière, écran et lampe
    const r = deskHigh(S1, 3.3, .65, 0, 1.9); monitor(r, .45, 1.045, -.1); archLamp(S1, r, -.85, 1.045, 0, .3); person(S1, 3.25, .1, 0, 'table', { reach: true });
  }
  const L1 = logo(S1, .15, 2.75, -1.5, 2.35, ARGENT);
  // le logo seul dans le noir, un nuage
  const S1b = mkSet(-100);
  const L1b = logo(S1b, 0, 2, 0, 1.25, OR);
  const cloudT = ctex(256, 128, (g) => { for (let i = 0; i < 60; i++) { const x = 40 + Math.random() * 176, y = 50 + Math.random() * 40, r = 14 + Math.random() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(240,236,232,.5)'); gr.addColorStop(1, 'rgba(240,236,232,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); } });
  const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, transparent: true, opacity: .8, depthWrite: false, fog: false })); cloud.position.set(3.6, 2.9, -1.5); cloud.scale.set(3, 1.5, 1); S1b.add(cloud);

  // ================================================================ 2 · on dessine : ciel, falaises, îlot de sable
  const S2 = mkSet(-130, '#24180F', .6);
  const skyT = ctex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2B5CC9'); gr.addColorStop(.32, '#6E9FE8'); gr.addColorStop(.62, '#E6EEF9'); gr.addColorStop(1, '#FFFFFF'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const rg = g.createRadialGradient(w / 2, h * .9, 0, w / 2, h * .9, w); rg.addColorStop(0, 'rgba(255,253,248,1)'); rg.addColorStop(1, 'rgba(255,253,248,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); });
  add(new THREE.PlaneGeometry(10.5, 9.5), new THREE.MeshBasicMaterial({ map: skyT, color: new THREE.Color(1.05, 1.05, 1.05), toneMapped: false }), 0, 4.75, -7.5, S2);
  glow(S2, 0, 1.2, -6.8, 12, 4, '#FFF4E4', .3);
  const ROCHE = std('#F2E8DA', .95);
  function rock(S, x, z, sx, sy, sz, sd, ry = 0) { const g = new THREE.SphereGeometry(1, 80, 60), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * 1.4 + sd, v.y * 1.1, v.z * 1.4), rid = 1 - Math.abs(n3(v.x * 2.6 + sd, v.y * 6, v.z * 2.6) * 2 - 1);
      const str = n3(v.x * 7 + sd, v.y * .9, v.z * 7); v.multiplyScalar(.72 + n * .5 + rid * .1 + str * .18); if (v.y < -.35) v.y = -.35; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const m = add(g, ROCHE, x, sy * .35, z, S); m.scale.set(sx, sy, sz); m.rotation.y = ry; return m; }
  rock(S2, -3.9, -4.2, 1.35, 3.7, 1.1, 3, .4); rock(S2, 3.9, -4.6, 1.3, 3.4, 1.05, 7, -.3); rock(S2, -6.2, -6, 1.6, 2.4, 1.4, 11);
  { const g = new THREE.RingGeometry(.001, 1, 220, 30), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x); const R = 5.6 + 2.2 * (fbm(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6, 0) - .5) * 2;
      p.setXYZ(i, x * R, y * R * .8, (.08 + .14 * fbm(x * 3, y * 3, 1)) * (1 - ease((r - .85) / .15))); }
    g.computeVertexNormals(); const s = add(g, std('#C08F60', 1), 0, .01, -.6, S2); s.rotation.x = -Math.PI / 2; }
  { const a = pedestal(S2, -.85, .15, -.25); laptop(a, -.1, .84, .05, Math.PI); stool(S2, -1.45, .45, .66); person(S2, -1.45, .45, Math.PI / 2 - .25, 'sit', { hs: .66, dh: .84, f: true, hair: 'queue', top: 'sombre' });
    person(S2, -.55, -.35, -.25, 'table', { f: true, hair: 'long', dh: .84 });
    const b = pedestal(S2, 1.1, 0, .25); laptop(b, 0, .84, -.05, 0); archLamp(S2, b, -.35, .84, -.15, Math.PI - .4); stool(S2, 1.75, .25, .66); person(S2, 1.75, .25, -Math.PI / 2 + .25, 'sit', { hs: .66, dh: .84, top: 'sombre' }); }
  const L2 = logo(S2, -.1, 2.8, -1.4, 1.8, OR);
  const clouds2 = [[-1.6, 1.1, 6.5, 6], [1.8, 1.4, 5.5, 5], [0, .7, 4.2, 6], [3.4, .9, 3.2, 4]].map(([x, y, z, s]) => { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, transparent: true, opacity: .95, depthWrite: false, color: '#FFF4E8' }));
    c.position.set(x, y, z); c.scale.set(s * .7, s * .4, 1); S2.add(c); return c; });

  // ================================================================ 3 · on construit : salle crème, anneaux de traits
  const S3 = mkSet(-190, '#D7AE84', .9);
  glow(S3, 0, .6, -16, 46, 7, '#FFB463', .9); glow(S3, 0, 4, -12, 30, 14, '#FFF3E6', .35);
  const TRAIT = std('#2A2420', .7); const traits = [];
  for (let k = 0; k < 14; k++) { const r = 2.4 + k * .46 + (rnd() - .5) * .2, y = 3.55 + k * .1, n = 9 + k + Math.round(rnd() * 3);
    for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2 + rnd() * .2, span = .12 + rnd() * .2, pts = []; if (Math.sin(a0 + span / 2) < -.25) continue;
      for (let j = 0; j <= 10; j++) { const a = a0 + span * j / 10; pts.push(V(Math.cos(a) * r, y - Math.sin(a) * .12, Math.sin(a) * r)); }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .02, 5, false); const m = add(g, TRAIT, 0, 0, -1, S3); m.userData = { n: g.index.count, at: rnd() }; g.setDrawRange(0, 0); traits.push(m); } }
  { drafting(S3, -1.6, .6, .15); stool(S3, -2.05, 1.1); person(S3, -2.05, 1.1, Math.PI - .85, 'sit', { top: 'noir', bas: 'noir' }); person(S3, -1.0, .35, -Math.PI / 2 - .35, 'table', { top: 'beige', bas: 'noir' });
    person(S3, -1.75, -.05, .1, 'stand', { f: true, hair: 'queue', top: 'sombre', s: .97 });
    drafting(S3, -3.4, -1.7, .3); person(S3, -3.85, -1.5, Math.PI / 2, 'table', { top: 'noir' }); stool(S3, -3.0, -1.25); person(S3, -3.0, -1.25, Math.PI + .3, 'sit', { top: 'gris' });
    drafting(S3, 3.0, -.3, -.1); stool(S3, 2.6, .15); person(S3, 2.6, .15, Math.PI - .25, 'sit', { f: true, hair: 'long', top: 'gris' }); stool(S3, 3.4, .15); person(S3, 3.4, .15, Math.PI + .3, 'sit', { top: 'noir' }); }
  const L3 = logo(S3, .35, 3.05, -1.1, 2.0, ARGENT);

  // ================================================================ 4 · on l'entretient : escalier en spirale, tableaux turquoise
  const S4 = mkSet(-250, '#3A2515', .35);
  const mur4 = std('#2A1B10', 1); box(28, 10, .2, mur4, 0, 5, -9.5, S4); box(.2, 10, 24, mur4, -11, 5, -1, S4); box(.2, 10, 24, mur4, 11, 5, -1, S4); box(28, .2, 24, std('#1C130C', 1), 0, 8.6, -1, S4);
  for (const x of [-9, -6.8, 6.8, 9]) box(.9, 8.6, .9, std('#3A2817', .9), x, 4.3, -8.6, S4);
  const paint = sd => ctex(512, 400, (g, w, h) => { let s = sd; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9AD8C8'); gr.addColorStop(.5, '#22A396'); gr.addColorStop(1, '#D9C27A'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) { g.globalAlpha = .07 + r() * .2; g.strokeStyle = ['#0E6E72', '#EAF7F0', '#19A694', '#F4D58C', '#0A4E57'][i % 5]; g.lineWidth = 5 + r() * 28; g.beginPath(); const x = r() * w, y = r() * h;
      g.moveTo(x, y); g.bezierCurveTo(x + r() * 60 - 30, y + r() * 140, x + r() * 60 - 30, y + r() * 200, x + r() * 40 - 20, y + r() * 260); g.stroke(); } g.globalAlpha = 1; });
  add(new THREE.PlaneGeometry(4.6, 3.6), new THREE.MeshBasicMaterial({ map: paint(5), color: new THREE.Color(1.25, 1.25, 1.25), toneMapped: false }), -4.4, 3.6, -9.3, S4);
  add(new THREE.PlaneGeometry(4.6, 3.6), new THREE.MeshBasicMaterial({ map: paint(9), color: new THREE.Color(1.25, 1.25, 1.25), toneMapped: false }), 4.6, 3.6, -9.3, S4);
  glow(S4, .6, 2.6, -6.5, 9, 7, '#FFC478', .55); glow(S4, 0, .05, -2, 14, 2.6, '#FF9F45', .6); glow(S4, 0, .05, 3, 10, 2, '#FF9F45', .35);
  const BOISE = new THREE.MeshStandardMaterial({ color: '#B8763A', roughness: .55, emissive: '#7A3A0C', emissiveIntensity: .45 });
  const escalier = new THREE.Group(); escalier.position.set(.5, 0, -3.4); S4.add(escalier);
  for (let i = 0; i < 30; i++) { const a = -i * .34, y = .12 + i * .2; const st = box(1.75, .09, .6, BOISE, Math.cos(a) * 1.15, y, Math.sin(a) * 1.15, escalier); st.rotation.y = -a + Math.PI / 2;
    const rs = box(1.75, .2, .05, BOISE, Math.cos(a) * 1.15, y - .1, Math.sin(a) * 1.15, escalier); rs.rotation.y = -a + Math.PI / 2; }
  { const pts = []; for (let i = 0; i <= 60; i++) { const a = -i * .17, y = .05 + i * .1; pts.push(V(Math.cos(a) * 2.05, y, Math.sin(a) * 2.05)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .09, 6, false), BOISE, 0, 0, 0, escalier); }
  for (let i = 0; i < 5; i++) box(1.9 + i * .15, .2, .55, BOISE, 1.3, .1 + i * .2, -1.6 + i * .5 - 2.3, S4);
  { const a = deskHigh(S4, -3.7, 1.45, 0, 2.5, 1.0); archLamp(S4, a, .95, 1.025, 0, .2); stool(S4, -4.0, .95); person(S4, -4.0, .95, 0, 'sit', { phone: true, dh: 1.0 });
    person(S4, -2.1, 1.7, Math.PI / 2 + .3, 'stand', { f: true, hair: 'queue', pockets: true }); person(S4, -1.15, 1.35, -Math.PI / 2 - .2, 'stand', { pockets: true, top: 'noir', coat: 'noir' });
    const b = deskHigh(S4, -1.6, -1.7, 0, 1.2, .78); stool(S4, -1.6, -2.15, .5); person(S4, -1.6, -2.15, 0, 'sit', { hs: .5, dh: .78, top: 'blanc', coat: 'blanc', coatSleeve: true });
    person(S4, 2.6, -.9, -.35, 'stand', { f: true, top: 'blanc', coat: 'blanc', coatSleeve: true, hair: 'court' }); const c = deskHigh(S4, 3.3, -1.5, 0, 1.3, .8); stool(S4, 3.3, -1.95, .52); person(S4, 3.3, -1.95, 0, 'sit', { hs: .52, dh: .8, top: 'beige' });
    const d = deskHigh(S4, 3.6, 1.7, 0, 1.8, 1.06, NOIRM); archLamp(S4, d, -.6, 1.085, -.1, -.2); stool(S4, 4.35, 1.75); person(S4, 4.35, 1.75, -Math.PI / 2, 'sit', { dh: 1.06, coat: 'noir' }); }
  const L4 = logo(S4, .15, 2.45, -1.3, 2.2, OR);

  // ================================================================ 5 · nos projets : grand écran, on y dessine le logo puis nos sites défilent
  const S5 = mkSet(-310, '#1E1611', .35);
  const drawC = document.createElement('canvas'); drawC.width = 1024; drawC.height = 512; const dg = drawC.getContext('2d'); const drawT = new THREE.CanvasTexture(drawC); drawT.colorSpace = THREE.SRGBColorSpace;
  let drawn = -1, pathLen = 0;
  function drawLogo(q) { if (Math.abs(q - drawn) < .004) return; drawn = q;
    const gr = dg.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#F6E3CF'); gr.addColorStop(1, '#FFF4E6'); dg.fillStyle = gr; dg.fillRect(0, 0, 1024, 512);
    if (logoD) { const p = new Path2D(logoD); if (!pathLen) { try { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', logoD); pathLen = el.getTotalLength() || 420; } catch (e) { pathLen = 420; } }
      dg.save(); dg.translate(380, 110); dg.scale(4.6, 4.6); dg.lineWidth = .9; dg.lineCap = 'round'; dg.strokeStyle = '#3B2A20'; dg.setLineDash([pathLen, pathLen]); dg.lineDashOffset = pathLen * (1 - q); dg.stroke(p); dg.restore(); }
    drawT.needsUpdate = true; }
  const ecran = new THREE.Group(); ecran.position.set(1.2, 2.8, -4.2); S5.add(ecran);
  const draw = add(new THREE.PlaneGeometry(10.5, 5.25), new THREE.MeshBasicMaterial({ map: drawT, color: new THREE.Color(1.2, 1.15, 1.1), toneMapped: false, transparent: true }), 0, 0, 0, ecran);
  const films = ['boutique', 'vins', 'ville-2cv', 'particules'].map((n, i) => { const t = tex(`images/hd/projets/${n}.webp`);
    return add(new THREE.PlaneGeometry(10.5, 5.9), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.1, 1.1, 1.1), toneMapped: false, transparent: true, opacity: 0 }), 0, 0, .01 + i * .005, ecran); });
  glow(S5, 1.2, .05, -2.5, 12, 2, '#FFB070', .4);
  { deskHigh(S5, -.2, .4, 0, 1.6, 1.05, NOIRM); person(S5, -.8, .55, Math.PI * .85, 'lean', { f: true, hair: 'capuche', dh: 1.05 }); stool(S5, -.15, .9); person(S5, -.15, .9, Math.PI, 'sit', { dh: 1.05 });
    person(S5, .6, 1.0, Math.PI - .2, 'table', { dh: 1.05 }); person(S5, 4.6, .9, Math.PI - .4, 'stand', { head: true }); person(S5, 3.2, -.4, Math.PI + .2, 'stand', { pockets: true, f: true, hair: 'long', s: .97 }); }

  // ================================================================ 6 · construisons le vôtre : salle pêche, cartes flottantes, puis des flammes
  const S6 = mkSet(-370, '#E4B08E', .95);
  const peche = new THREE.MeshBasicMaterial({ color: '#EBC2A4' }); box(24, 9, .2, peche, 0, 4.5, -9, S6); box(.2, 9, 22, peche, -9, 4.5, 1, S6); box(.2, 9, 22, peche, 9, 4.5, 1, S6); box(24, .2, 22, peche, 0, 7, 1, S6); box(24, .05, 22, new THREE.MeshBasicMaterial({ color: '#E9B996' }), 0, -.02, 1, S6);
  const cards = []; const shots = ['boutique', 'ville-2cv', 'vins', 'particules', 'concept-1', 'concept-2', 'concept-3', 'concept-4', 'concept-5', 'concept-6']; seed = 5;
  const grid = [[-6.6, 2.4, -5], [-4.9, 3.9, -5.8], [-3.6, 2.0, -4.2], [-2.4, 3.6, -6], [-1.1, 2.2, -5.2], [0, 3.95, -6.2], [1.1, 2.1, -4.8], [2.3, 3.5, -5.6], [3.5, 2.3, -4.4], [4.7, 3.9, -5.4], [5.9, 2.2, -4.6], [6.8, 3.5, -5.2],
    [-5.6, 1.0, -3.4], [-1.9, .95, -3.1], [2.2, 1.0, -3.0], [3.5, 1.5, .2], [-3.1, 4.9, -6.6], [2.8, 4.9, -6.6]];
  grid.forEach(([x, y, z], i) => { const w = (i === 15 ? 1.55 : .9 + rnd() * .7), h = w * .72, G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = (rnd() - .5) * .5 - x * .03; S6.add(G);
    const b = add(new THREE.PlaneGeometry(w + .08, h + .08), std('#F7F1EB', .9), 0, 0, -.005, G);
    const m = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(`images/hd/projets/${shots[i % shots.length]}.webp`), toneMapped: false }), 0, 0, 0, G);
    cards.push({ G, b, m, y, ph: rnd() * 6 }); });
  { const c = add(new THREE.CapsuleGeometry(.32, 4.6, 8, 24), std('#F3D3BC', .9), 0, .3, 2.6, S6); c.rotation.z = Math.PI / 2; c.scale.set(1, 1, 2.1); }
  const feu = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, k: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float t, k;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.02; a *= .5; } return s; }
      void main(){ vec2 p = v * vec2(4., 2.4); float q = fbm(p + vec2(0., -t * .6)); float f = fbm(p * 1.3 + q * 2.2 + vec2(t * .1, -t * 1.1));
        float flame = smoothstep(.42, .95, f * (1.3 - v.y * .5));
        vec3 c = mix(vec3(.16, .04, .01), vec3(.62, .18, .03), smoothstep(.0, .4, flame)); c = mix(c, vec3(1., .5, .12), smoothstep(.35, .7, flame)); c = mix(c, vec3(1., .86, .55), smoothstep(.75, 1., flame));
        gl_FragColor = vec4(c * 1.08, k * (.93 + .07 * flame)); }` });
  add(new THREE.PlaneGeometry(24, 9), feu, 0, 4.5, -8.85, S6); const fg = add(new THREE.PlaneGeometry(22, 9), feu, -8.85, 4.5, 1, S6); fg.rotation.y = Math.PI / 2;
  const fd = add(new THREE.PlaneGeometry(22, 9), feu, 8.85, 4.5, 1, S6); fd.rotation.y = -Math.PI / 2; const ff = add(new THREE.PlaneGeometry(24, 22), feu, 0, .02, 1, S6); ff.rotation.x = -Math.PI / 2;

  // ---------------------------------------------------------------- les plans (repris du minutage de la vidéo)
  const C3 = pts => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  // début, fin, décor, trajet, regard, brume, densité, ciel, contre-jour, halo, vignettage, encre du titre, couleur du voile vers le plan suivant
  const SH = [
    { a: 0, b: .126, S: S0, pos: C3([V(0, 1.55, 5), V(0, 1.55, 3.2), V(.4, 1.55, 1.2), V(1.4, 1.5, -.6)]), look: C3([V(0, 2.4, -10), V(0, 2.4, -10), V(2.2, 2.3, -8), V(6.6, 2, -5)]), fog: '#D9A88E', den: .055, hemi: 1.1, back: .4, bloom: .3, vig: .45, ink: 'w', veil: '#140C08' },
    { a: .126, b: .228, S: S1, pos: C3([V(-7.5, 1.35, 6.5), V(-4, 1.3, 9), V(0, 1.35, 9.6), V(.6, 1.4, 9.2), V(3.2, 1.5, 5.2)]), look: C3([V(3.5, 2, -4), V(1, 2.2, -2), V(0, 2.3, -1.5), V(.2, 2.3, -1.5), V(7, 2.4, -4)]), fog: '#0B0806', den: .022, hemi: .25, back: 1.6, bloom: .38, vig: .72, ink: 'w', veil: '#000000' },
    { a: .228, b: .245, S: S1b, pos: C3([V(0, 2, 6.4), V(0, 2, 5.6)]), look: C3([V(0, 2, 0), V(0, 2, 0)]), fog: '#000000', den: .02, hemi: .15, back: .6, bloom: .7, vig: .85, ink: 'w', veil: '#0E0906' },
    { a: .245, b: .347, S: S2, pos: C3([V(0, 1.7, 14.5), V(0, 1.65, 11.8), V(-.3, 1.65, 10.8), V(-2.8, 1.6, 7.5)]), look: C3([V(0, 2.4, -3), V(0, 2.55, -2), V(0, 2.55, -2), V(1.6, 2.5, -2)]), fog: '#120C08', den: .022, hemi: .55, back: 1.6, bloom: .28, vig: .7, ink: 'w', veil: '#140C07' },
    { a: .347, b: .462, S: S3, pos: C3([V(-1, 1.45, 10.5), V(0, 1.45, 8.6), V(.5, 1.5, 8.3), V(3, 1.55, 6.4), V(5, 1.6, 4.8)]), look: C3([V(0, 2.6, -1), V(0, 2.7, -1), V(.2, 2.7, -1), V(1, 2.7, -1), V(2, 2.6, -1.5)]), fog: '#EBD3BA', den: .026, hemi: 1.6, back: .4, bloom: .15, vig: .35, ink: 'n', veil: '#1A120C' },
    { a: .462, b: .572, S: S4, pos: C3([V(-6.5, 1.45, 5.5), V(-2.5, 1.4, 8.4), V(0, 1.4, 8.8), V(.2, 1.42, 8.6), V(-2, 1.5, 4.8), V(-4, 1.55, 3)]), look: C3([V(-.5, 2.5, -4), V(0, 2.5, -3.5), V(.1, 2.5, -3.5), V(0, 2.5, -3.5), V(-2.5, 2.4, -4), V(-5.5, 2.2, -4)]), fog: '#130C08', den: .022, hemi: .45, back: 1.8, bloom: .5, vig: .7, ink: 'w', veil: '#050403' },
    { a: .572, b: .69, S: S5, pos: C3([V(6, 1.5, 4.5), V(3.4, 1.5, 6.8), V(.8, 1.5, 8.2), V(-1.6, 1.5, 7)]), look: C3([V(7, 2.6, -3.5), V(3.6, 2.95, -4), V(1.2, 3.05, -4.2), V(1.6, 3.05, -4.2)]), fog: '#060504', den: .02, hemi: .2, back: 1.2, bloom: .35, vig: .75, ink: 'w', veil: '#FFD7B0' },
    { a: .69, b: 1, S: S6, pos: C3([V(0, 1.7, 15), V(0, 1.75, 9), V(0, 1.75, 7.6), V(.3, 1.8, 7.2)]), look: C3([V(0, 2.6, -5), V(0, 2.7, -5), V(0, 2.8, -5), V(.2, 2.8, -5)]), fog: '#EEC6A6', den: .03, hemi: 1.5, back: .5, bloom: .2, vig: .4, ink: 'n', veil: '#EEC6A6' }];
  const fa = new THREE.Color(), fb = new THREE.Color(), tmpV = new THREE.Vector3(), mv = new THREE.Vector2(), prevVP = new THREE.Matrix4(); let prevS = null;

  let cur = 0, tgt = 0, w = 0, h = 0, t0 = performance.now(), last = 0, shown = null, ink = 'w';
  const resize = () => { const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height;
    renderer.setSize(w, h, false); composer.setSize(w, h); cam.aspect = w / h; cam.fov = h > w * 1.05 ? 62 : 40; cam.updateProjectionMatrix(); };
  function frame(p, time) {
    let si = SH.findIndex(s => p < s.b); if (si < 0) si = SH.length - 1; const sh = SH[si];
    if (shown !== sh.S) { if (shown) shown.visible = false; sh.S.visible = true; shown = sh.S; }
    const u = (p - sh.a) / (sh.b - sh.a), tall = h > w * 1.05;
    sh.pos.getPoint(u, cam.position); cam.position.add(sh.S.position); const l = sh.look.getPoint(u).add(sh.S.position);
    if (si) l.y += tall ? .55 : .35;   // le sujet sous le titre centré
    cam.position.y += Math.sin(time * .5) * .01; cam.position.x += Math.sin(time * .37) * .012; cam.lookAt(l);
    // voile entre deux plans : la brume se referme vers la couleur de transition, comme dans la vidéo
    const len = sh.b - sh.a, prev = SH[si - 1];
    const vw = Math.min(.01, len * .18), vin = si === 0 ? 0 : Math.exp(-(((u * len) / vw) ** 2)), vout = si === SH.length - 1 ? 0 : Math.exp(-((((1 - u) * len) / vw) ** 2));
    fa.set(sh.fog); if (vout >= vin) fa.lerp(fb.set(sh.veil), vout); else fa.lerp(fb.set(prev.veil), vin);
    scene.fog.color.copy(fa); scene.background.copy(fa); scene.fog.density = sh.den + Math.max(vin, vout) * 1.4;
    hemi.intensity = sh.hemi; key.intensity = sh.hemi * .9; back.intensity = sh.back; bloom.strength = sh.bloom; grade.uniforms.vig.value = sh.vig; grade.uniforms.t.value = time;
    ink = sh.ink;
    // ce qui bouge
    const bob = Math.sin(time * .9) * .04;
    L1.rotation.y = -.6 + u * 1.6 + Math.sin(time * .3) * .05; L1.position.y = L1.userData.y + bob;
    L1b.rotation.y = -1.3 + u * 1.6; L1b.position.y = L1b.userData.y + bob; cloud.position.x = 3.6 - u * .8;
    L2.rotation.y = .9 - u * 1.4; L2.position.y = L2.userData.y + bob; clouds2.forEach((c, i) => { c.material.opacity = .8 * (1 - ease((u - .02) / .14)); c.position.x += Math.sin(time * .2 + i) * .0005; });
    L3.rotation.y = Math.PI / 2 * (1 - ease(u / .55)) + (u > .55 ? -(u - .55) * 1.2 : 0); L3.position.y = L3.userData.y + bob;
    traits.forEach(m => { const q = ease((u * 1.6 - m.userData.at * .6)); m.geometry.setDrawRange(0, Math.floor(m.userData.n * q / 3) * 3); });
    escalier.rotation.y = 0; L4.rotation.y = -1.1 + u * 1.5; L4.position.y = L4.userData.y + bob;
    drawLogo(ease(u / .3)); draw.material.opacity = 1;
    films.forEach((m, i) => { const c = .3 + i * .17, o = ease((u - c) / .05) * (i === films.length - 1 ? 1 : 1 - ease((u - c - .17) / .05)); m.material.opacity = o; m.scale.setScalar(1 + (u - c) * .12); });
    feu.uniforms.t.value = time; const fk = ease((u - .6) / .25); feu.uniforms.k.value = fk;
    cards.forEach(c => { c.G.position.y = c.y + Math.sin(time * .5 + c.ph) * .05; c.m.material.color.setScalar(1 - fk * .82); c.b.material.color.set('#F7F1EB').lerp(fb.set('#3A1E10'), fk * .7); });
    if (sh.S === S6 && fk > .45) ink = 'w';
    cam.updateMatrixWorld(); const fw = cam.getWorldDirection(tmpV).multiplyScalar(8).add(cam.position).applyMatrix4(prevVP);
    if (prevS === sh.S && fw.z < 1) mv.set(fw.x * .5, fw.y * .5).clampLength(0, .045); else mv.set(0, 0);
    grade.uniforms.vel.value.lerp(mv, .6); prevS = sh.S; prevVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    composer.render();
  }
  return {
    set(p) { tgt = p; },
    get ink() { return ink; },
    tick(now) {
      resize();
      const dt = last ? Math.min(.1, (now - last) / 1000) : .016; last = now;
      cur += (tgt - cur) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(tgt - cur) < .00005 || window.__filmSnap) cur = tgt;   // même douceur quel que soit le nombre d'images par seconde
      frame(Math.min(.9999, Math.max(0, cur)), (now - t0) / 1000);
    }
  };
}
