/* Obtura, test4 : l'accueil d'Obtura (le tambour), puis une seule histoire pilotée par le défilement.
   1. La carte du centre quitte le tambour (le mouvement de la carte de test3), tombe et devient la face avant d'un cube.
   2. Le cube (Rubik's métal, d'après « Metal Rubics » d'Originkit) se mélange puis se remet en ordre en tournant ;
      chaque face porte un écran de projet, une face porte le logo.
   3. On entre dans le logo : il grandit jusqu'à remplir l'écran (noir), une boule de particules apparaît.
   4. La boule devient Gabriel et Arthur, en points noir et blanc.
   5. Les projets (js/projets.js).
   Tout est rejoué par le défilement, dans les deux sens. La vitesse du défilement est bridée (VMAX). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const $ = id => document.getElementById(id);
const html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchDev = matchMedia('(hover: none) and (pointer: coarse)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (s, a, b) => clamp((s - a) / (b - a));
const eIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const eO = t => 1 - Math.pow(1 - t, 3);
const eI = t => t * t * t;
const mod = (n, m) => ((n % m) + m) % m;
const backOut = (t, k = 1.25) => 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);

/* ---------- le scénario (en hauteurs d'écran de défilement) ---------- */
const T = {
  m0: .06, m1: 1.55,          // la carte tombe et devient la face du cube
  g0: 1.55, g1: 1.85,         // les cubes se détachent
  r0: 1.9, r1: 4.75,          // mélange puis remise en ordre
  c1: 5.0,                    // le cube montre la face du logo
  z0: 5.15, z1: 6.15,         // on entre dans le logo
  p0: 6.55, p1: 7.85,         // la boule devient Gabriel, sur son socle
  sw0: 8.55, sw1: 9.35,       // Gabriel redevient poussière, Arthur se forme
  pe: 10.25,                  // le socle s'efface, les projets arrivent
};
window.__T = T;
const VMAX = 1.7;             // vitesse maximale de défilement : 1,7 hauteur d'écran par seconde

/* ---------- état du défilement (bridé) ---------- */
let sCur = 0, sTarget = 0, first = true;
const totalScreens = () => (window.__projEnd || T.pe + 6);
const spacer = $('spacer');
const sizeSpacer = () => { spacer.style.height = ((totalScreens() + 1) * innerHeight) + 'px'; };
sizeSpacer();
window.__seek = s => { sTarget = sCur = s; scrollTo(0, s * innerHeight); };

/* ---------- le tambour (contrôleur dans carousel.js) ---------- */
const views = ObturaScreens.views, N = views.length;
const drum = ObturaDrum({
  el: $('ring'), count: N, reduce, slow: 1.35,
  active: () => html.classList.contains('ready'),
  locked: () => sCur > .015 || sTarget > .015,
  share: () => innerWidth < 700 ? .9 : .66,
  onChange: i => { $('p-name').textContent = views[i].name; $('p-type').textContent = views[i].sub; },
  onOpen: i => { if (views[i].link && views[i].link[0] !== '#') location.href = views[i].link; }
});
const { STEP, PW, CZ } = drum, PH = .2690, AR0 = 2.045, W0 = 2 * Math.sin(PW / 2);

/* ---------- rendu ---------- */
const cv = $('gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { html.classList.add('nogl'); throw e; }
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .02, 12);
camera.position.set(0, 0, CZ);
let VW = innerWidth, VH = innerHeight, PR = 1;
const resize = () => {
  VW = innerWidth; VH = innerHeight;
  PR = Math.min(devicePixelRatio || 1, touchDev ? 1.6 : 2);
  renderer.setPixelRatio(PR); renderer.setSize(VW, VH, false);
  sizeSpacer(); layoutPeople(); pts.resize();
};

// projection à la main : même formule que le tambour d'origine (focale f, centre de la zone du tambour), puis centre de l'écran
function setProj(sx, sy, ox, oy) {
  const n = .02, f = 12, m = camera.projectionMatrix;
  m.set(sx, 0, -ox, 0, 0, sy, -oy, 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0);
  camera.projectionMatrixInverse.copy(m).invert();
}
function heroProj() {
  const r = $('ring').getBoundingClientRect();
  const asp = r.width / Math.max(1, r.height), share = VW < 700 ? .9 : .66;
  const f = Math.min(share * asp * (CZ - Math.cos(PW / 2)) / Math.sin(PW / 2), .9 * (CZ - 1) / (PH / 2));
  drum.st.f = f; drum.st.asp = asp;
  return { sx: f * r.height / VW, sy: f * r.height / VH, ox: (r.left + r.width / 2) / VW * 2 - 1, oy: -((r.top + r.height / 2) / VH * 2 - 1) };
}
// le cube : demi-côté HC, face avant à HC du centre ; sa face fait K de la hauteur de l'écran
const HC = .3;
function stageProj() {
  const K = Math.min(.36, .56 * VW / VH);
  const sy = K * (CZ - HC) / HC;
  return { sx: sy * VH / VW, sy, ox: 0, oy: 0 };
}

/* ---------- textures des écrans ---------- */
const texViews = views.map(() => { const t = new THREE.Texture(); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t; });
const blankTex = new THREE.DataTexture(new Uint8Array([17, 17, 17, 255]), 1, 1); blankTex.needsUpdate = true;
let texReady = false;
(window.__ringTex = ObturaScreens.build()).then(cs => {
  cs.forEach((c, i) => { texViews[i].image = c; texViews[i].needsUpdate = true; });
  texReady = true; html.classList.add('tex');
});
// la face du logo : blanc, logo noir au centre
const LOGO_D = 'M44.05,60.02C45.91,59.69 48.38,58.56 51.04,56.82C56.51,53.24 59.91,49.03 61.37,44.05C62.34,40.72 62.28,37.30 61.20,34.38C59.76,30.49 56.86,27.94 52.92,27.11C52.43,27.01 51.94,26.98 50.80,26.98C49.51,26.98 49.20,27.00 48.53,27.15C45.71,27.78 42.74,29.64 40.41,32.24C39.41,33.36 38.41,34.71 36.57,37.47C33.80,41.62 32.93,42.77 31.30,44.40C30.72,44.98 29.95,45.67 29.59,45.94C27.92,47.18 25.94,48.04 23.85,48.44C22.80,48.63 20.15,48.61 19.17,48.39C17.00,47.91 15.41,47.05 14.04,45.63C12.81,44.36 12.07,42.98 11.66,41.23C11.53,40.65 11.50,40.30 11.50,39.26C11.50,37.31 11.80,36.11 12.76,34.20C13.31,33.09 13.87,32.24 14.67,31.27C15.22,30.61 16.62,29.24 17.37,28.62C21.22,25.43 26.52,23.44 32.17,23.06C34.43,22.91 36.33,23.10 39.30,23.77C40.09,23.95 41.01,24.14 41.34,24.19C42.13,24.31 43.68,24.31 44.28,24.19C46.64,23.75 48.40,22.31 49.39,20.03C49.79,19.10 49.95,18.39 49.99,17.26C50.08,15.09 49.52,13.26 48.17,11.23C47.51,10.24 46.06,8.73 45.03,7.95C42.30,5.90 38.86,4.57 34.94,4.04C33.58,3.85 30.19,3.85 28.87,4.04C25.86,4.46 23.29,5.24 20.80,6.51C13.66,10.12 7.60,17.46 4.12,26.70C2.22,31.74 1.57,36.83 2.29,41.05C2.95,44.85 4.64,48.53 7.24,51.80C7.850,52.57 9.79,54.49 10.56,55.09C12.55,56.63 14.51,57.58 16.67,58.07C17.36,58.22 17.63,58.24 19.12,58.24C20.94,58.23 21.48,58.16 22.85,57.76C25.76,56.90 28.250,55.21 30.58,52.51C31.69,51.22 32.58,49.92 34.24,47.19C35.17,45.66 36.54,43.55 37.12,42.77C37.76,41.90 38.86,40.72 39.52,40.18C41.67,38.43 44.18,38.23 45.73,39.68C47.12,40.97 47.31,43.13 46.23,45.36C45.60,46.64 45.10,47.26 42.83,49.53C40.74,51.63 39.93,52.56 39.31,53.64C38.48,55.07 38.21,56.45 38.54,57.62C39.10,59.65 41.14,60.53 44.05,60.02Z';
const LOGO_FR = .5;   // le logo fait la moitié de la face
const logoTex = (() => {
  const S = 2048, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.fillStyle = '#F4F4F2'; g.fillRect(0, 0, S, S);
  const L = S * LOGO_FR; g.translate((S - L) / 2, (S - L) / 2); g.scale(L / 64, L / 64); g.fillStyle = '#0A0A0A'; g.fill(new Path2D(LOGO_D));
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
})();
// le point du logo où l'on entre : le plus épais du tracé (calculé une fois, en unités 0–64)
const FOCUS = (() => {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.scale(S / 64, S / 64); g.fill(new Path2D(LOGO_D));
  const a = g.getImageData(0, 0, S, S).data, D = new Float32Array(S * S), BIG = 1e9;
  for (let i = 0; i < S * S; i++) D[i] = a[i * 4 + 3] > 127 ? BIG : 0;
  const k1 = 1, k2 = 1.4142;
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; if (!D[i]) continue; D[i] = Math.min(D[i], D[i - 1] + k1, D[i - S] + k1, D[i - S - 1] + k2, D[i - S + 1] + k2); }
  for (let y = S - 2; y > 0; y--) for (let x = S - 2; x > 0; x--) { const i = y * S + x; if (!D[i]) continue; D[i] = Math.min(D[i], D[i + 1] + k1, D[i + S] + k1, D[i + S + 1] + k2, D[i + S - 1] + k2); }
  let best = 0, bi = 0; for (let i = 0; i < S * S; i++) if (D[i] > best && D[i] < BIG / 2) { best = D[i]; bi = i; }
  return { x: (bi % S + .5) / S * 64, y: (Math.floor(bi / S) + .5) / S * 64, r: best / S * 64 };
})();

/* ---------- les cartes du tambour (et la carte qui tombe) ---------- */
const cardVS = `
  attribute vec2 a; uniform float c, pw, ph, flt, w, h; uniform vec4 uvr; varying vec2 vA; varying vec2 vUv; varying float sh;
  void main(){
    float phi = c + (a.x - .5) * pw;
    vec3 curved = vec3(sin(phi), (a.y - .5) * ph, cos(phi) - 1.);
    curved *= vec3(w / ${W0.toFixed(6)}, h / ph, w / ${W0.toFixed(6)});
    vec3 flat_ = vec3((a.x - .5) * w, (a.y - .5) * h, 0.);
    vec3 p = mix(curved, flat_, flt);
    vA = a; vUv = vec2(mix(uvr.x, uvr.z, a.x), mix(uvr.y, uvr.w, a.y));
    sh = 1. - .12 * smoothstep(.3, 1.5, abs(c)) * (1. - flt);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`;
const cardFS = `
  uniform sampler2D t; uniform float ar, rad, bl, op; varying vec2 vA; varying vec2 vUv; varying float sh;
  void main(){
    vec2 q = abs(vA - .5) * vec2(ar, 1.); vec2 b = vec2(ar * .5, .5) - rad;
    float d = length(max(q - b, 0.)) - rad;
    float aa = max(fwidth(d) * .9, 1e-4);
    float al = rad > 0. ? 1. - smoothstep(-aa, aa, d + aa) : 1.;
    vec3 col = vec3(0.);
    for (int k = -3; k <= 3; k++) col += texture2D(t, vec2(clamp(vUv.x + float(k) * bl, 0., 1.), vUv.y), -.5).rgb;
    gl_FragColor = vec4(col / 7. * sh, al * op);
  }`;
const cardGeo = (() => {
  const S = 48, R = 6, v = [];
  for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) {
    const x0 = i / S, x1 = (i + 1) / S, y0 = j / R, y1 = (j + 1) / R;
    v.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('a', new THREE.Float32BufferAttribute(v, 2));
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(v.length / 2 * 3), 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10); return g;
})();
const cards = views.map((v, i) => {
  const m = new THREE.ShaderMaterial({
    vertexShader: cardVS, fragmentShader: cardFS, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { t: { value: texViews[i] }, c: { value: 0 }, pw: { value: PW }, ph: { value: PH }, flt: { value: 0 }, w: { value: W0 }, h: { value: PH },
      uvr: { value: new THREE.Vector4(0, 0, 1, 1) }, ar: { value: AR0 }, rad: { value: .012 }, bl: { value: 0 }, op: { value: 1 } }
  });
  const mesh = new THREE.Mesh(cardGeo, m); mesh.frustumCulled = false; scene.add(mesh); return mesh;
});

/* ---------- le cube ---------- */
const matcap = (() => {   // métal poli, fabriqué ici (la matcap d'Originkit est chez Framer)
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = (x + .5) / S * 2 - 1, ny = -((y + .5) / S * 2 - 1), r2 = nx * nx + ny * ny, i = (y * S + x) * 4;
    if (r2 > 1) { d[i + 3] = 255; continue; }
    const nz = Math.sqrt(1 - r2), ry = 2 * nz * ny, rx = 2 * nz * nx;   // reflet de la vue (0,0,1)
    let e = ry > 0 ? .5 + .45 * Math.pow(ry, .6) : .2 - .14 * Math.pow(-ry, .5);
    e += .5 * Math.exp(-Math.pow((ry - .06) / .05, 2));                 // ligne d'horizon brillante
    e += .6 * Math.exp(-((rx + .45) ** 2 + (ry - .55) ** 2) / .03);    // boîte à lumière en haut à gauche
    e *= .62 + .38 * nz;
    const v = Math.round(clamp(e) * 255); d[i] = v; d[i + 1] = v; d[i + 2] = Math.min(255, v + 4); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const bodyMat = new THREE.MeshMatcapMaterial({ matcap, color: 0x8c8c90 });
const stickVS = `
  uniform vec4 uvr; varying vec2 vUv; varying vec2 vA; varying float vF;
  void main(){ vA = uv; vUv = vec2(mix(uvr.x, uvr.z, uv.x), mix(uvr.y, uvr.w, uv.y));
    vec3 n = normalize(normalMatrix * normal); vF = n.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const stickFS = `
  uniform sampler2D t; uniform float rad, gp; varying vec2 vUv; varying vec2 vA; varying float vF;
  void main(){
    vec2 q = abs(vA - .5); vec2 b = vec2(.5) - rad; float d = length(max(q - b, 0.)) - rad;
    float aa = max(fwidth(d) * .9, 1e-4); float al = rad > 0. ? 1. - smoothstep(-aa, aa, d + aa) : 1.;
    if (al < .01) discard;
    vec3 col = texture2D(t, vUv, -.5).rgb;
    float f = clamp(vF, 0., 1.); float shade = mix(.42, 1., pow(f, .7));
    col *= mix(1., shade, gp);
    col += vec3(.10) * pow(1. - f, 3.) * gp;   // un peu de brillance sur les faces vues de biais
    gl_FragColor = vec4(col, 1.);
  }`;
const cube = new THREE.Group(); cube.visible = false; scene.add(cube);
const pivot = new THREE.Group(); cube.add(pivot);
const third = 2 / 3;
const FACES = [   // normale, droite, haut (vus de l'extérieur)
  { n: [1, 0, 0], r: [0, 0, -1], u: [0, 1, 0] }, { n: [-1, 0, 0], r: [0, 0, 1], u: [0, 1, 0] },
  { n: [0, 1, 0], r: [1, 0, 0], u: [0, 0, -1] }, { n: [0, -1, 0], r: [1, 0, 0], u: [0, 0, 1] },
  { n: [0, 0, 1], r: [1, 0, 0], u: [0, 1, 0] }, { n: [0, 0, -1], r: [-1, 0, 0], u: [0, 1, 0] }
];
const V = a => new THREE.Vector3(...a);
const cubies = [], stickers = [];
const bodyGeo = new RoundedBoxGeometry(third, third, third, 3, third * .0735);
const stickGeo = new THREE.PlaneGeometry(1, 1);
for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
  if (!i && !j && !k) continue;
  const holder = new THREE.Group();
  const home = new THREE.Vector3(i * third, j * third, k * third);
  const body = new THREE.Mesh(bodyGeo, bodyMat); holder.add(body);
  FACES.forEach((F, fi) => {
    const n = V(F.n); if (Math.round(home.dot(n) / third) !== 1) return;
    const r = V(F.r), u = V(F.u);
    const col = Math.round(home.dot(r) / third) + 1, row = Math.round(home.dot(u) / third) + 1;
    const mat = new THREE.ShaderMaterial({ vertexShader: stickVS, fragmentShader: stickFS,
      uniforms: { t: { value: blankTex }, uvr: { value: new THREE.Vector4() }, rad: { value: 0 }, gp: { value: 0 } } });
    const st = new THREE.Mesh(stickGeo, mat);
    st.matrixAutoUpdate = false;
    const basis = new THREE.Matrix4().makeBasis(r, u, n);
    st.userData = { fi, col, row, basis, n };
    holder.add(st); stickers.push(st);
  });
  holder.userData.home = home;
  cube.add(holder); cubies.push(holder);
}
// quelles faces portent quoi : avant = la carte qui tombe, arrière = le logo, autour = les écrans suivants
let faceFor = [];
const SQ = 800 / 1520;  // carré central d'un écran (1520 × 800)
function assignFaces(cur) {
  faceFor = [mod(cur + 1, N), mod(cur + 2, N), mod(cur + 3, N), mod(cur + 4, N), cur, -1];
  for (const st of stickers) {
    const { fi, col, row } = st.userData, u = st.material.uniforms, v = faceFor[fi];
    let r = v < 0 ? [0, 0, 1, 1] : [.5 - SQ / 2, 0, .5 + SQ / 2, 1];
    const cw = (r[2] - r[0]) / 3, ch = (r[3] - r[1]) / 3;
    u.uvr.value.set(r[0] + cw * col, r[1] + ch * row, r[0] + cw * (col + 1), r[1] + ch * (row + 1));
    u.t.value = v < 0 ? logoTex : texViews[v];
  }
}
assignFaces(0);
function setGap(gp) {   // gp : 0 = cubes collés (face lisse), 1 = cubes détachés
  const sc = 1 - .02 * gp, inset = 1 - .075 * gp;
  for (const h of cubies) h.children[0].scale.setScalar(1);
  for (const st of stickers) {
    const { basis, n } = st.userData;
    const m = new THREE.Matrix4().copy(basis);
    m.scale(new THREE.Vector3(third * inset, third * inset, 1));
    m.setPosition(n.clone().multiplyScalar(third / 2 + .0015));
    st.matrix.copy(m);
    st.material.uniforms.rad.value = .09 * gp; st.material.uniforms.gp.value = gp;
  }
  for (const h of cubies) h.scale.setScalar(sc);
}
// les coups : mélange puis le même chemin à l'envers
const MOVES = [[1, 1, 1], [0, -1, -1], [2, 1, 1], [1, -1, -1], [0, 1, 1], [2, -1, 1], [1, 0, 1]];
const SEQ = [...MOVES, ...MOVES.slice().reverse().map(([a, l, d]) => [a, l, -d])];
const AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
const _q = new THREE.Quaternion();
function applyMoves(prog) {   // prog : nombre de coups joués (décimal)
  for (const h of cubies) { h.position.copy(h.userData.home); h.quaternion.identity(); }
  const done = Math.floor(prog), part = prog - done;
  for (let m = 0; m < Math.min(SEQ.length, done + 1); m++) {
    const [a, l, d] = SEQ[m], amt = m < done ? 1 : backOut(part);
    if (m >= done && part <= 0) break;
    _q.setFromAxisAngle(AX[a], d * Math.PI / 2 * amt);
    for (const h of cubies) {
      const c = Math.round(h.position.getComponent(a) / third);
      if (c !== l) continue;
      h.position.applyQuaternion(_q); h.quaternion.premultiply(_q);
      if (m < done) h.position.set(Math.round(h.position.x / third) * third, Math.round(h.position.y / third) * third, Math.round(h.position.z / third) * third);
    }
  }
}

/* ---------- le chemin de la carte (repris de test3 : elle pivote en rapetissant, penche à ~27°, puis se pose) ---------- */
const d2r = Math.PI / 180;
const KEYS = [   // x, y, z, rx, ry, rz, w, h, flat, proj (0 = tambour, 1 = scène)
  [0, 0, 1, 0, 0, 0, W0, PH, 0, 0],
  [.02, -.05, .78, 16 * d2r, -14 * d2r, 16 * d2r, .5, .36, .65, .45],
  [-.01, -.07, .52, 10 * d2r, 18 * d2r, 27 * d2r, 2 * HC * 1.12, 2 * HC * 1.06, 1, .85],
  [0, 0, HC, 0, 0, 0, 2 * HC, 2 * HC, 1, 1]
];
function cardPose(t) {   // t de 0 à 1, morceaux adoucis comme test3, puis un lissage Catmull-Rom entre les clés
  const n = KEYS.length - 1, f = t * n, i = Math.min(n - 1, Math.floor(f)), u = eIO(f - i);
  const p0 = KEYS[Math.max(0, i - 1)], p1 = KEYS[i], p2 = KEYS[i + 1], p3 = KEYS[Math.min(n, i + 2)];
  return p1.map((_, k) => {
    const a = p0[k], b = p1[k], c = p2[k], d = p3[k];
    const m1 = (c - a) * .25, m2 = (d - b) * .25, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c + (u3 - u2) * m2;
  });
}

/* ---------- les particules (2e toile, dans la couche noire masquée par le logo) ----------
   La boule de points devient Gabriel, puis Arthur, posés au-dessus d'un socle à gradins comme les personnages d'igloo.inc :
   brume, anneau de lumière au-dessus, flèches de part et d'autre, étiquette du nom au pied. Les points gardent leur
   texture et leur couleur (blanc et gris, lumière calculée à l'avance) ; celui qu'on ne regarde pas devient poussière. */
const beyond = $('beyond'), ptsCv = $('pts');
const pts = (() => {
  const r2 = new THREE.WebGLRenderer({ canvas: ptsCv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  r2.setClearColor(0x050506, 1);
  r2.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 60);
  sc.fog = new THREE.Fog(0x050506, 7, 17);
  const LOOK = new THREE.Vector3(0, -.15, 0);
  cam.position.set(0, .25, 6.4); cam.lookAt(LOOK);
  /* le décor */
  const deco = new THREE.Group(); sc.add(deco);
  const STAGE_Y = -1.62;
  const fades = [];   // [matériau, opacité de base]
  const addFade = (m, o) => { m.transparent = true; m.opacity = 0; fades.push([m, o]); return m; };
  // halo de brume derrière le personnage
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(120,124,134,.55)'); gr.addColorStop(.45, 'rgba(60,62,70,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const m = addFade(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 1);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), m); halo.position.set(0, .2, -4.5); deco.add(halo); }
  // le socle : des gradins ronds, bords qui brillent
  const tierMat = addFade(new THREE.MeshStandardMaterial({ color: 0x1c1d21, metalness: .55, roughness: .38 }), 1);
  const RADII = [1.0, 1.42, 1.95, 2.6, 3.4, 4.4];
  RADII.forEach((r, k) => {
    const h = .085, y = STAGE_Y - k * h;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 160, 1), tierMat); cyl.position.y = y - h / 2; deco.add(cyl);
    const edge = addFade(new THREE.MeshBasicMaterial({ color: 0xe8ecf4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), .75 - k * .09);
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - .012, r, 200), edge); ring.rotation.x = -Math.PI / 2; ring.position.y = y + .002; deco.add(ring);
    const glow = addFade(new THREE.MeshBasicMaterial({ color: 0x8f98ab, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), .1 - k * .012);
    const g2 = new THREE.Mesh(new THREE.RingGeometry(r - .09, r + .02, 200), glow); g2.rotation.x = -Math.PI / 2; g2.position.y = y + .003; deco.add(g2);
  });
  // le plateau du centre, un peu plus clair
  { const m = addFade(new THREE.MeshStandardMaterial({ color: 0x3a3c42, metalness: .3, roughness: .5 }), 1);
    const top = new THREE.Mesh(new THREE.CircleGeometry(.995, 120), m); top.rotation.x = -Math.PI / 2; top.position.y = STAGE_Y + .001; deco.add(top); }
  // l'anneau de lumière au-dessus
  const ringTop = new THREE.Group(); ringTop.position.set(0, 2.55, -.4); deco.add(ringTop);
  [[2.3, .012, .9], [2.3, .06, .14], [2.3, .16, .05]].forEach(([R, t, o]) => {
    const m = addFade(new THREE.MeshBasicMaterial({ color: 0xf2f4f8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), o);
    const tor = new THREE.Mesh(new THREE.TorusGeometry(R, t, 12, 200), m); tor.rotation.x = Math.PI / 2; ringTop.add(tor);
  });
  sc.add(new THREE.HemisphereLight(0xb8c0d0, 0x020202, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-2, 4, 3); sc.add(key);
  const under = new THREE.PointLight(0xdfe6f5, 6, 6, 2); under.position.set(0, STAGE_Y + .6, .6); sc.add(under);

  /* les points */
  const per = touchDev ? 26000 : 70000;
  const geo = new THREE.BufferGeometry();
  const n = per * 2, aS = new Float32Array(n * 3), aT = new Float32Array(n * 3), aD = new Float32Array(n * 3), aR = new Float32Array(n * 4), raw = [null, null];
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {   // la boule : des anneaux de latitude (comme la sphère de test3)
    const ring = i % 75, th = (ring + .5) / 75 * Math.PI, ph = rnd() * Math.PI * 2;
    aS[i * 3] = Math.sin(th) * Math.cos(ph); aS[i * 3 + 1] = Math.cos(th); aS[i * 3 + 2] = Math.sin(th) * Math.sin(ph);
    // poussière : une coque large autour du socle
    const a = rnd() * Math.PI * 2, rr = 1.6 + Math.pow(rnd(), .7) * 4.2;
    aD[i * 3] = Math.cos(a) * rr; aD[i * 3 + 1] = -1.4 + rnd() * 4.2; aD[i * 3 + 2] = Math.sin(a) * rr - 1.2;
    aR[i * 4] = rnd(); aR[i * 4 + 1] = .5; aR[i * 4 + 2] = i < per ? 0 : 1; aR[i * 4 + 3] = rnd();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(aT, 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(aS, 3));
  geo.setAttribute('aD', new THREE.BufferAttribute(aD, 3));
  geo.setAttribute('aR', new THREE.BufferAttribute(aR, 4));
  const U = { uT: { value: 0 }, uMorph: { value: 0 }, uR: { value: 1 }, uDisp: { value: 0 }, uSize: { value: 1.5 }, uRot: { value: 0 },
    uAlpha: { value: 0 }, uPR: { value: 1 }, uW: { value: new THREE.Vector2(1, 0) }, uSpin: { value: 0 }, uFig: { value: new THREE.Vector3() },
    uHead: { value: 1 }, uLeave: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aS, aD; attribute vec4 aR;
      uniform float uT, uMorph, uR, uDisp, uSize, uRot, uAlpha, uPR, uLeave, uSpin, uHead; uniform vec2 uW; uniform vec3 uFig;
      varying float vA;
      mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
      mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
      void main(){
        vec3 s = aS;
        float bump = 1. + .035 * sin(7. * s.x + 3. * s.y) * cos(6. * s.z - 4. * s.y);
        vec3 sp = rx(.35) * ry(uRot) * (s * bump);
        sp *= uR * (1. + uDisp * .55 * aR.x);
        sp += (vec3(fract(aR.x * 91.7), fract(aR.w * 57.3), fract(aR.x * 13.1 + aR.w)) - .5) * uDisp * .45 * uR;
        float zf = sp.z / max(uR, .001);
        float aSph = clamp(.3 + 1.8 * pow(1. - abs(zf), 2.2), 0., 1.) * (zf > 0. ? 1. : .55);
        // le buste (coordonnées en « hauteur de tête »), qui pivote doucement sur lui-même
        vec3 lp = position;                         // yeux en 0, 1 = hauteur de la tête
        float cut = smoothstep(-1.5, -.95, lp.y);    // le bas du buste se défait en poussière
        vec3 bp = ry(uSpin) * (lp * uHead) + uFig;
        bp.y += sin(uT * .8) * .03;
        bp.y -= (1. - cut) * fract(uT * .04 + aR.w * 3.) * .9;
        bp.x += (1. - cut) * (aR.x - .5) * .25;
        // la poussière qui flotte autour
        vec3 dp = aD + vec3(sin(uT * .13 + aR.w * 6.28) * .25, fract(uT * .012 + aR.x) * 1.2 - .6, cos(uT * .11 + aR.x * 6.28) * .25);
        float w = aR.z < .5 ? uW.x : uW.y;
        float k = clamp(w * 1.45 - aR.x * .45, 0., 1.); k = k * k * (3. - 2. * k);
        vec3 swirl2 = vec3(sin(aR.w * 31. + uT * .5), cos(aR.x * 23. + uT * .4), sin(aR.x * 17. + aR.w * 9.)) * .6 * sin(3.14159 * k);
        vec3 tp = mix(dp, bp, k) + swirl2;
        float b = smoothstep(.08, .9, aR.y); b = pow(b, 1.35) * 1.25 * mix(.0, 1., cut);
        float aT_ = mix(.16, b, k);
        float m = clamp(uMorph * 1.5 - aR.x * .5, 0., 1.); m = m * m * (3. - 2. * m);
        vec3 swirl = vec3(sin(aR.w * 40. + uT * .6), cos(aR.x * 30. + uT * .5), sin(aR.w * 23. + aR.x * 17.)) * .55 * sin(3.14159 * m);
        vec3 p = mix(sp, tp, m) + swirl;
        float lv = clamp(uLeave * 1.6 - (1. - aR.x) * .6, 0., 1.); lv = lv * lv;
        p.y += lv * 3.6; p.x += (aR.w - .5) * lv * 1.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        vA = mix(aSph * .75, aT_, m) * uAlpha * (1. - lv);
        gl_PointSize = uSize * uPR * (6.4 / -mv.z) * (.65 + .7 * aR.w) * mix(1., mix(1.25, .8, k), m);
      }`,
    fragmentShader: `
      varying float vA;
      void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .15, d) * vA; if (a < .004) discard; gl_FragColor = vec4(vec3(a), 1.); }`
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.renderOrder = 10; sc.add(points);
  const load = (url, k) => fetch(url).then(r => r.arrayBuffer()).then(b => {
    const tot = b.byteLength / 7, q = new Int16Array(b, 0, tot * 3), sh = new Uint8Array(b, tot * 6, tot);
    raw[k] = { q, sh, tot };
  });
  const ready = Promise.all([load('data/gabriel.bin', 0), load('data/arthur.bin', 1)]).then(() => layout());
  let lay = null;
  function layout() {
    const asp = VW / VH;
    // assez large pour le socle, même sur un téléphone en hauteur
    cam.fov = Math.max(30, 2 * Math.atan(4.2 / 2 / 6.4 / asp) * 180 / Math.PI); cam.aspect = asp; cam.updateProjectionMatrix();
    const wh = 2 * 6.4 * Math.tan(cam.fov / 2 * Math.PI / 180);
    U.uHead.value = .92; U.uFig.value.set(0, .42, 0);
    lay = { wh, ww: wh * asp };
    if (!raw[0] || !raw[1]) return;
    const f = 2.5 / 32767;
    for (let k = 0; k < 2; k++) {
      const { q, sh } = raw[k];
      for (let i = 0; i < per; i++) {
        const j = k * per + i;
        aT[j * 3] = q[i * 3] * f; aT[j * 3 + 1] = q[i * 3 + 1] * f; aT[j * 3 + 2] = q[i * 3 + 2] * f;
        aR[j * 4 + 1] = sh[i] / 255;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.aR.needsUpdate = true;
  }
  return {
    U, ready, layout, get lay() { return lay; },
    resize() { r2.setPixelRatio(Math.min(devicePixelRatio || 1, touchDev ? 1.5 : 2)); r2.setSize(VW, VH, false); U.uPR.value = r2.getPixelRatio(); layout(); },
    deco(o, rise) {   // le décor apparaît dans la brume
      fades.forEach(([m, b]) => { m.opacity = b * o; m.visible = o > .002; });
      deco.position.y = -(1 - rise) * .6;
    },
    look(mx, my) { cam.position.set(mx * .35, .25 - my * .15, 6.4); cam.lookAt(LOOK); },
    render() { r2.render(sc, cam); }
  };
})();
function layoutPeople() { if (pts) pts.layout(); }


/* ---------- masque du logo (la couche noire n'est visible qu'à travers le logo, qui grandit) ---------- */
const LOGO_URL = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><path d='${LOGO_D}'/></svg>`)}")`;
beyond.style.webkitMaskImage = beyond.style.maskImage = LOGO_URL;
beyond.style.webkitMaskRepeat = beyond.style.maskRepeat = 'no-repeat';

/* ---------- textes ---------- */
const heroEls = [$('hero-mark'), document.querySelector('.hero .cap'), document.querySelector('.hero .m-lead')];
const who = $('who');
// les textes du cube : chaque lettre arrive floue puis nette, et repart vers le haut
const CT = [[2.0, 2.85], [2.95, 3.8], [3.9, 4.75]];
const cubeTxt = [...document.querySelectorAll('#cubetxt .ct')].map(el => {
  const big = el.querySelector('.big'), t = big.textContent; big.textContent = ''; big.setAttribute('aria-label', t);
  const L = [];
  t.split(' ').forEach((w, wi) => {   // un mot ne se coupe jamais
    if (wi) big.appendChild(document.createTextNode(' '));
    const ws = document.createElement('span'); ws.className = 'w'; ws.setAttribute('aria-hidden', 'true'); big.appendChild(ws);
    [...w].forEach(ch => { const sp = document.createElement('span'); sp.textContent = ch; ws.appendChild(sp); L.push(sp); });
  });
  return { el, L, lab: el.querySelector('.xs') };
});
const PEOPLE = [{ name: 'Gabriel', role: 'Design · code' }, { name: 'Arthur', role: 'Co-fondateur' }];
const tag = $('tag'), tagName = $('tag-name'), tagRole = $('tag-role'), tagNum = $('tag-num');
// les flèches : vont à l'autre personne
const goPerson = k => { const t = k ? (T.sw1 + T.pe - .3) / 2 : (T.p1 + T.sw0) / 2; scrollTo({ top: t * innerHeight, behavior: 'smooth' }); };
$('who-prev').addEventListener('click', () => goPerson(0)); $('who-next').addEventListener('click', () => goPerson(1));

/* ---------- boucle ---------- */
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / VW * 2 - 1; mouse.y = e.clientY / VH * 2 - 1; }, { passive: true });
let lastNow = 0, lastCur = -1, frames = 0;
const _e = new THREE.Euler(), _m = new THREE.Matrix4();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = lastNow ? Math.min(.1, (now - lastNow) / 1000) : 0; lastNow = now;
  // défilement bridé
  sTarget = scrollY / VH;
  if (first || reduce) { sCur = sTarget; first = false; }
  else {
    const want = (sTarget - sCur) * (1 - Math.pow(1 - .14, dt * 60)), lim = VMAX * dt;
    sCur += clamp(want, -lim, lim);
    if (Math.abs(sTarget - sCur) < 1e-4) sCur = sTarget;
  }
  const s = sCur; window.__s = s;
  drum.step(now);
  html.classList.toggle('scrolled', s > .015);
  const time = now / 1000;

  /* 0–1 : le tambour, puis la carte qui tombe */
  const hp = heroProj(), sp = stageProj();
  const mt = seg(s, T.m0, T.m1);
  const cur = drum.current();
  if (cur !== lastCur && mt <= 0) { assignFaces(cur); lastCur = cur; }
  const pose = cardPose(mt), pj = eIO(pose[9]);
  setProj(lerp(hp.sx, sp.sx, pj), lerp(hp.sy, sp.sy, pj), lerp(hp.ox, sp.ox, pj), lerp(hp.oy, sp.oy, pj));
  const fadeOthers = seg(s, T.m0, T.m0 + .45);
  const landed = s >= T.m1;
  cards.forEach((m, i) => {
    const u = m.material.uniforms;
    let c = (mod(i - drum.pos + N / 2, N) - N / 2) * STEP;
    const isCur = i === cur && mt > 0;
    u.bl.value = drum.blur;
    if (isCur) {
      c = 0; u.c.value = 0;
      const [x, y, z, rx, ry, rz, w, h, fl] = pose;
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(1);
      u.w.value = w; u.h.value = h; u.flt.value = fl;
      const ar = w / h; u.ar.value = ar;
      const uw = Math.min(1, ar / 1.9); u.uvr.value.set(.5 - uw / 2, 0, .5 + uw / 2, 1);
      u.rad.value = .012 * (1 - clamp(mt * 1.15)) ;
      u.op.value = 1; m.renderOrder = 100; m.visible = !landed;
    } else {
      u.c.value = c; m.position.set(0, -fadeOthers * .12 * (1 + Math.abs(c)), 1); m.rotation.set(0, 0, 0);
      u.w.value = W0; u.h.value = PH; u.flt.value = 0; u.ar.value = AR0; u.uvr.value.set(0, 0, 1, 1); u.rad.value = .012;
      u.op.value = 1 - fadeOthers; m.renderOrder = -Math.abs(c) * 10;
      m.visible = Math.abs(c) < 1.62 && fadeOthers < 1;
    }
  });
  { const k = eO(seg(s, .02, .42));
    heroEls.forEach(el => { if (!el) return; el.style.opacity = k ? (1 - k).toFixed(3) : ''; el.style.transform = k ? `translateY(${(-k * 30).toFixed(1)}px)` : ''; el.style.visibility = k >= 1 ? 'hidden' : ''; }); }

  /* 1–5 : le cube */
  cube.visible = landed && s < T.z1 + .2;
  if (cube.visible) {
    setGap(eIO(seg(s, T.g0, T.g1)) * (1 - eIO(seg(s, T.r1 + .05, T.c1))));
    const moves = seg(s, T.r0, T.r1) * SEQ.length * 1.0;
    applyMoves(moves);
    const tp = eIO(seg(s, T.m1, T.c1));
    const wob = Math.sin(tp * Math.PI) * (reduce ? 0 : 1);
    _e.set(Math.sin(tp * Math.PI) * .55 + Math.sin(time * .7) * .05 * wob, tp * 3 * Math.PI + Math.sin(time * .5) * .06 * wob, Math.sin(tp * Math.PI) * .22);
    cube.quaternion.setFromEuler(_e);
    cube.scale.setScalar(HC);
  }

  cubeTxt.forEach((c, k) => {
    const [a, b] = CT[k], tin = seg(s, a, a + .35), tout = seg(s, b - .3, b);
    const vis = tin > 0 && tout < 1;
    c.el.style.visibility = vis ? 'visible' : 'hidden';
    if (!vis) return;
    c.lab.style.opacity = (eO(tin) * (1 - tout)).toFixed(3);
    c.L.forEach((sp, i) => {
      const ti = eO(clamp((tin - i * .03) / .55)), to = eIO(clamp((tout - i * .02) / .6));
      sp.style.opacity = (ti * (1 - to)).toFixed(3);
      const bl = (1 - ti) * 12 + to * 10;
      sp.style.filter = bl > .05 ? `blur(${bl.toFixed(1)}px)` : 'none';
      sp.style.transform = `translate3d(0, ${((1 - ti) * 26 - to * 30).toFixed(1)}px, 0)`;
    });
  });

  /* 5–6 : on entre dans le logo */
  const zt = seg(s, T.z0, T.z1);
  let Z = 1;
  if (zt > 0) {
    // taille de la face (carrée, au centre) à l'écran
    const half = HC * sp.sy / (CZ - HC) * VH / 2;   // px
    const L = 2 * half * LOGO_FR, lx = VW / 2 - L / 2, ly = VH / 2 - L / 2;
    const fx = lx + FOCUS.x / 64 * L, fy = ly + FOCUS.y / 64 * L;
    const need = Math.hypot(Math.max(fx, VW - fx), Math.max(fy, VH - fy)) / (FOCUS.r / 64 * L) * 1.05;
    Z = Math.pow(need, .62 * eI(zt) + .38 * zt);
    const nfx = fx / VW * 2 - 1, nfy = -(fy / VH * 2 - 1);
    setProj(sp.sx * Z, sp.sy * Z, nfx * (1 - Z), nfy * (1 - Z));
    const full = Z >= need * .999;
    beyond.style.visibility = 'visible';
    if (full) { beyond.style.webkitMaskImage = beyond.style.maskImage = 'none'; }
    else {
      beyond.style.webkitMaskImage = beyond.style.maskImage = LOGO_URL;
      const size = L * Z, px = fx - (fx - lx) * Z, py = fy - (fy - ly) * Z;
      beyond.style.webkitMaskSize = beyond.style.maskSize = `${size.toFixed(2)}px ${size.toFixed(2)}px`;
      beyond.style.webkitMaskPosition = beyond.style.maskPosition = `${px.toFixed(2)}px ${py.toFixed(2)}px`;
    }
    cv.style.visibility = full ? 'hidden' : 'visible';
  } else { beyond.style.visibility = 'hidden'; cv.style.visibility = 'visible'; }
  html.classList.toggle('dark', zt >= 1);

  if (cv.style.visibility !== 'hidden') renderer.render(scene, camera);

  /* 6–10 : la boule, puis Gabriel, puis Arthur, sur le socle */
  if (zt > 0 && s < T.pe + 1.2) {
    const U = pts.U;
    U.uT.value = time;
    const grow = eO(seg(s, T.z0 + .25, T.z1 + .2));
    const lay = pts.lay, wh = lay ? lay.wh : 3.4;
    U.uR.value = lerp(.12, .3, grow) * Math.min(wh, 3.6);
    U.uRot.value = (reduce ? 0 : time * .25) + s * 1.4;
    U.uDisp.value = eIO(seg(s, T.p0 - .3, T.p0 + .3)) * (1 - seg(s, T.p0 + .2, T.p1));
    U.uMorph.value = eIO(seg(s, T.p0, T.p1));
    const sw = eIO(seg(s, T.sw0, T.sw1));
    U.uW.value.set(1 - sw, sw);
    U.uAlpha.value = grow * lerp(VW < 760 ? .9 : .7, 1.05, U.uMorph.value);
    U.uSize.value = lerp(VW < 760 ? 1.5 : 1.55, VW < 760 ? 1.6 : 1.5, U.uMorph.value);
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 2.5); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 2.5);
    U.uSpin.value = reduce ? 0 : Math.sin(time * .32) * .42 + mouse.sx * .35;
    U.uLeave.value = eIO(seg(s, T.pe - .1, T.pe + .9));
    const dOn = eIO(seg(s, T.p0 + .3, T.p1)) * (1 - eIO(seg(s, T.pe - .2, T.pe + .6)));
    pts.deco(dOn, eO(seg(s, T.p0 + .3, T.p1 + .2)));
    pts.look(reduce ? 0 : mouse.sx, reduce ? 0 : mouse.sy);
    pts.render();
    // l'interface façon igloo : flèches, étiquette du nom, textes en fond
    const hud = eO(seg(s, T.p1 - .3, T.p1 + .2)) * (1 - eIO(seg(s, T.pe - .3, T.pe + .2)));
    who.style.visibility = hud > 0 ? 'visible' : 'hidden';
    who.style.opacity = hud.toFixed(3);
    const cur = sw < .5 ? 0 : 1, flip = Math.abs(sw - .5) * 2;   // l'étiquette change au milieu du passage
    if (who.dataset.cur !== String(cur)) { who.dataset.cur = String(cur); tagName.textContent = PEOPLE[cur].name; tagRole.textContent = PEOPLE[cur].role; tagNum.textContent = `0${cur + 1} / 02`; }
    tag.style.opacity = (.15 + .85 * flip).toFixed(3);
    tag.style.setProperty('--sh', ((1 - flip) * 6).toFixed(1) + 'px');
  } else who.style.visibility = 'hidden';

  if (window.__projets) window.__projets(s, dt, time);
  frames++;
}
addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
window.__scene = { T, get s() { return sCur; } };
