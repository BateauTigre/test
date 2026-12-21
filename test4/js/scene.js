/* Obtura, test4 (3e version) : l'accueil d'Obtura (le tambour), puis une seule histoire pilotée par le défilement.
   1. Le tambour se déroule à plat comme une pellicule, les écrans voisins s'écartent ; le cadre de l'écran du centre
      se referme en carré autour de l'image (l'image reste en place, c'est la fenêtre qui change), puis le carré vient au centre.
   2. Le carré (un prisme à 4 faces, comme dans test3) tourne au-dessus d'un grand texte qui défile ;
      ses 4 faces sont les 4 services d'Obtura, la dernière porte le logo.
   3. On entre dans le logo : il grandit jusqu'à remplir l'écran (noir), une boule de particules apparaît.
   4. La boule devient Gabriel et Arthur, côte à côte, en points noir et blanc ; la souris écarte les points.
   5. Les projets (js/projets.js) : carrousel souple piloté par le défilement, puis vol jusqu'à un mur de cartes.
   Tout est rejoué par le défilement, dans les deux sens. La vitesse du défilement est bridée (VMAX). */
import * as THREE from 'three';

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
  m0: .06, m1: 1.3,           // le tambour se déroule, le cadre se referme en carré, le carré vient au centre
  s0: 1.3, s1: 1.85,          // le carré se pousse sur le côté, les services arrivent
  w: [1.45, 2.55, 3.55, 4.55], wd: .55,   // dans le carré : l'écran, puis un service par écran (volet qui monte)
  b0: 5.25, b1: 5.7,          // les services s'en vont, le carré revient au centre (il montre le logo)
  z0: 5.85, z1: 6.85,         // le logo grandit et avale l'écran
  p0: 7.2, p1: 8.5,           // la boule devient Gabriel et Arthur
  pe: 10.3,                   // ils s'en vont : la phrase, puis les projets
};
window.__T = T;
const VMAX = 1.7;             // vitesse maximale de défilement : 1,7 hauteur d'écran par seconde

/* ---------- état du défilement (bridé) ---------- */
let sCur = 0, sTarget = 0, first = true;
const totalScreens = () => T.pe + (window.__projEndRel || 6);
const spacer = $('spacer');
const sizeSpacer = () => { spacer.style.height = ((totalScreens() + 1) * innerHeight) + 'px'; };
sizeSpacer();
window.__seek = s => { sTarget = sCur = s; wheel.on = false; scrollTo(0, s * innerHeight); };
/* La molette (ordinateur) : c'est la page elle-même qui avance doucement et pas plus vite que VMAX,
   pour que la barre de défilement et la scène restent ensemble (avant, la page partait loin et la scène
   mettait plusieurs secondes à rattraper). La barre de défilement, le clavier et le doigt restent natifs. */
const wheel = { on: false, y: 0 };
if (!reduce && !touchDev) addEventListener('wheel', e => {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || html.classList.contains('lock')) return;
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
  if (!wheel.on) { wheel.y = scrollY; wheel.on = true; }
  const max = document.documentElement.scrollHeight - innerHeight;
  wheel.y = Math.max(0, Math.min(max, wheel.y + Math.max(-300, Math.min(300, e.deltaY * unit))));
}, { passive: false });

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
// le carré : demi-côté HC, face avant à HC du centre ; sa face fait K de la hauteur de l’écran
const HC = .3;
function stageProj() {
  const K = Math.min(.54, .7 * VW / VH);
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


/* ---------- les cartes : écrans du tambour, puis le carré des services ---------- */
const cardVS = `
  attribute vec2 a; uniform float c, pw, ph, flt, w, h, fx; uniform vec4 uvr; varying vec2 vA; varying vec2 vUv; varying float sh;
  void main(){
    float phi = c + (a.x - .5) * pw;
    vec3 curved = vec3(sin(phi), (a.y - .5) * ph, cos(phi) - 1.);
    curved *= vec3(w / ${W0.toFixed(6)}, h / ph, w / ${W0.toFixed(6)});
    vec3 flat_ = vec3((a.x - .5) * w + fx, (a.y - .5) * h, 0.);   // le tambour déroulé : la carte à plat, à sa place sur la pellicule
    vec3 p = mix(curved, flat_, flt);
    vA = a; vUv = vec2(mix(uvr.x, uvr.z, a.x), mix(uvr.y, uvr.w, a.y));
    sh = 1. - .12 * smoothstep(.3, 1.5, abs(c)) * (1. - flt);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`;
const cardFS = `
  uniform sampler2D t, t2; uniform float ar, rad, bl, op, wp, dim; uniform vec4 uvr; varying vec2 vA; varying vec2 vUv; varying float sh;
  void main(){
    vec2 q = abs(vA - .5) * vec2(ar, 1.); vec2 b = vec2(ar * .5, .5) - rad;
    float d = length(max(q - b, 0.)) - rad;
    float aa = max(fwidth(d) * .9, 1e-4);
    float al = rad > 0. ? 1. - smoothstep(-aa, aa, d + aa) : 1.;
    // le volet : le service monte depuis le bas, l'écran part vers le haut un peu plus lentement
    vec2 uv1 = vUv + vec2(0., -wp * .18 * (uvr.w - uvr.y));
    vec3 col = vec3(0.);
    for (int k = -3; k <= 3; k++) col += texture2D(t, vec2(clamp(uv1.x + float(k) * bl, 0., 1.), clamp(uv1.y, 0., 1.)), -.5).rgb;
    col /= 7.;
    if (wp > 0.) {
      float e = wp * 1.02;
      vec3 c2 = texture2D(t2, vec2(vA.x, vA.y + (1. - wp) * .22)).rgb;
      float m = 1. - smoothstep(e - .003, e + .003, vA.y);
      col = mix(col * (1. - .45 * smoothstep(0., .5, wp)), c2, m);
    }
    gl_FragColor = vec4(col * sh * dim, al * op);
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
const makeCard = tex => {
  const m = new THREE.ShaderMaterial({
    vertexShader: cardVS, fragmentShader: cardFS, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { t: { value: tex }, t2: { value: blankTex }, c: { value: 0 }, pw: { value: PW }, ph: { value: PH }, flt: { value: 0 }, w: { value: W0 }, h: { value: PH },
      fx: { value: 0 }, uvr: { value: new THREE.Vector4(0, 0, 1, 1) }, ar: { value: AR0 }, rad: { value: .012 }, bl: { value: 0 }, op: { value: 1 }, wp: { value: 0 }, dim: { value: 1 } }
  });
  const mesh = new THREE.Mesh(cardGeo, m); mesh.frustumCulled = false; scene.add(mesh); return mesh;
};
const cards = views.map((v, i) => makeCard(texViews[i]));

/* ---------- les 4 images des services (dans le carré), dessinées une fois ---------- */
const SERVICES = [
  { n: 'Création', l: ['Maquette avant le code', 'Textes et structure des pages', 'Mise en ligne et nom de domaine'] },
  { n: 'Design', l: ['Palette et typographie', 'Pages pensées pour vos clients', 'Animations sobres'] },
  { n: 'Développement', l: ['Chargement rapide', 'Adapté à tous les écrans', 'Bases du référencement'] },
  { n: 'Maintenance', l: ['Mises à jour, corrections, nouvelles pages'] },
];
const svcTex = SERVICES.map(() => { const t = new THREE.Texture(); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; });
function drawServices() {
  const S = 1024;
  SERVICES.forEach((sv, k) => {
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), light = k === 3;
    const ink = light ? '#0A0A0A' : '#F2F2F0', sub = light ? 'rgba(10,10,10,.5)' : 'rgba(242,242,240,.48)', hair = light ? 'rgba(10,10,10,.16)' : 'rgba(242,242,240,.16)';
    g.fillStyle = light ? '#F4F4F2' : '#0D0D0E'; g.fillRect(0, 0, S, S);
    const ls = v => { try { g.letterSpacing = v; } catch (e) {} };
    g.textBaseline = 'alphabetic';
    // en haut : numéro et rubrique
    g.fillStyle = sub; g.font = '500 24px "Inter Tight", sans-serif'; ls('5px');
    g.fillText(`(0${k + 1})`, 64, 92);
    g.textAlign = 'right'; g.fillText('SERVICES', S - 64, 92); g.textAlign = 'left'; ls('0px');
    g.fillStyle = hair; g.fillRect(64, 122, S - 128, 2);
    // le dessin du milieu, un trait fin par service
    g.save(); if (!light) { g.translate(S / 2, S / 2 + 60); g.scale(1.3, 1.3); g.translate(-S / 2, -S / 2 - 60); g.translate(0, 115); }
    g.strokeStyle = light ? 'rgba(10,10,10,.55)' : 'rgba(242,242,240,.55)'; g.lineWidth = 2;
    if (k === 0) {   // une maquette de page
      const x = 262, y = 230, w = 500, h = 330;
      g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x, y + 36); g.lineTo(x + w, y + 36); g.stroke();
      [0, 1, 2].forEach(i => { g.beginPath(); g.arc(x + 22 + i * 18, y + 18, 5, 0, 7); g.stroke(); });
      g.fillStyle = light ? '#0A0A0A' : '#F2F2F0'; g.fillRect(x + 40, y + 84, 250, 22); g.fillRect(x + 40, y + 118, 180, 22);
      g.fillStyle = sub; g.fillRect(x + 40, y + 162, 140, 8);
      [0, 1, 2].forEach(i => g.strokeRect(x + 40 + i * 145, y + 206, 125, 92));
    } else if (k === 1) {   // la lettre et la palette
      g.fillStyle = ink; g.font = 'italic 400 300px "Instrument Serif", serif'; g.textAlign = 'center';
      g.fillText('Aa', S / 2 - 70, 520); g.textAlign = 'left';
      ['#2F45FF', '#7A3CFF', '#FF4F8B', '#FF8A3D'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(700, 300 + i * 64, 22, 0, 7); g.fill(); });
    } else if (k === 2) {   // des lignes de code
      const rows = [[0, 220, 1], [1, 300, .5], [2, 180, .5], [2, 260, .5], [1, 120, .5], [1, 340, 1], [2, 210, .5], [0, 90, .5]];
      rows.forEach(([ind, w, a], i) => {
        g.fillStyle = a === 1 ? ink : sub;
        const x = 250 + ind * 56, y = 232 + i * 42; g.beginPath(); g.roundRect(x, y, w, 14, 7); g.fill();
      });
      g.fillStyle = sub; g.font = '400 24px "Inter Tight", sans-serif'; for (let i = 0; i < 8; i++) g.fillText(String(i + 1).padStart(2, '0'), 196, 247 + i * 42);
    } else {         // le logo, au centre : c'est par lui qu'on entre
      const L = S * LOGO_FR; g.save(); g.translate((S - L) / 2, (S - L) / 2); g.scale(L / 64, L / 64); g.fillStyle = '#0A0A0A'; g.fill(new Path2D(LOGO_D)); g.restore();
    }
    g.restore();
    svcTex[k].image = c; svcTex[k].needsUpdate = true;
  });
}
document.fonts.load('600 92px "Inter Tight"').then(() => Promise.all([document.fonts.load('400 30px "Inter Tight"'), document.fonts.load('500 24px "Inter Tight"'), document.fonts.load('italic 400 300px "Instrument Serif"')])).catch(() => {}).then(drawServices);

/* ---------- le chemin de la carte : le tambour se déroule, le cadre se referme, le carré vient au centre ---------- */
const eExpo = t => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
const SQ = 800 / 1520;   // carré central d'un écran (1520 × 800)

/* ---------- les particules (2e toile, dans la couche noire masquée par le logo) ----------
   La boule de points devient Gabriel (à gauche) et Arthur (à droite), côte à côte, sans décor.
   Sous la souris, les points s'écartent : la souris laisse une trace douce dans une petite image (128 px de haut)
   qui s'efface en une seconde environ ; chaque point lit cette image à sa place sur l'écran et glisse dans le sens
   où la trace baisse, avec un peu de profondeur et de hasard, puis revient quand la trace s'efface. */
const beyond = $('beyond'), ptsCv = $('pts');
const pts = (() => {
  const r2 = new THREE.WebGLRenderer({ canvas: ptsCv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  r2.setClearColor(0x050506, 1);
  r2.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 60);
  const LOOK = new THREE.Vector3(0, -.1, 0);
  cam.position.set(0, .1, 6.4); cam.lookAt(LOOK);

  /* la trace de la souris */
  const tc = document.createElement('canvas'), tg = tc.getContext('2d');
  const touchTex = new THREE.CanvasTexture(tc); touchTex.minFilter = touchTex.magFilter = THREE.LinearFilter; touchTex.generateMipmaps = false;
  const trail = { x: -1, y: -1, px: -1, py: -1, on: false, energy: 0 };
  addEventListener('pointermove', e => { trail.x = e.clientX; trail.y = e.clientY; trail.on = true; }, { passive: true });
  document.addEventListener('pointerleave', () => { trail.on = false; });
  addEventListener('blur', () => { trail.on = false; });
  function sizeTrail() {
    tc.width = 192; tc.height = Math.max(64, Math.round(192 * VH / VW));
    tg.fillStyle = '#000'; tg.fillRect(0, 0, tc.width, tc.height); trail.px = -1;
  }
  function stepTrail(dt, live) {
    const W = tc.width, H = tc.height;
    tg.globalCompositeOperation = 'source-over';
    tg.fillStyle = `rgba(0,0,0,${(1 - Math.pow(.945, dt * 60)).toFixed(4)})`; tg.fillRect(0, 0, W, H);
    if (live && trail.on && trail.x >= 0) {
      const x = trail.x / VW * W, y = trail.y / VH * H;
      const px = trail.px < 0 ? x : trail.px, py = trail.px < 0 ? y : trail.py;
      const d = Math.hypot(x - px, y - py), sp = d / Math.max(dt, .001) / H;   // vitesse en hauteurs d'image par seconde
      trail.energy += (Math.min(1, .35 + sp * .35) - trail.energy) * Math.min(1, dt * 8);
      const R = H * .1 * (VW < 760 ? 1.25 : 1), n = Math.max(1, Math.ceil(d / (R * .25)));
      for (let i = 1; i <= n; i++) {
        const cx = px + (x - px) * i / n, cy = py + (y - py) * i / n;
        const gr = tg.createRadialGradient(cx, cy, 0, cx, cy, R);
        const a = (.16 + .3 * trail.energy) / Math.sqrt(n);
        gr.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`); gr.addColorStop(.45, `rgba(255,255,255,${(a * .55).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        tg.fillStyle = gr; tg.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      }
      trail.px = x; trail.py = y;
    } else trail.px = -1;
    touchTex.needsUpdate = true;
  }

  /* les points */
  const per = touchDev ? 30000 : 70000;
  const geo = new THREE.BufferGeometry();
  const n = per * 2, aS = new Float32Array(n * 3), aT = new Float32Array(n * 3), aR = new Float32Array(n * 4), raw = [null, null];
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {   // la boule : des anneaux de latitude (comme la sphère de test3)
    const ring = i % 75, th = (ring + .5) / 75 * Math.PI, ph = rnd() * Math.PI * 2;
    aS[i * 3] = Math.sin(th) * Math.cos(ph); aS[i * 3 + 1] = Math.cos(th); aS[i * 3 + 2] = Math.sin(th) * Math.sin(ph);
    aR[i * 4] = rnd(); aR[i * 4 + 1] = .5; aR[i * 4 + 2] = i < per ? 0 : 1; aR[i * 4 + 3] = rnd();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(aT, 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(aS, 3));
  geo.setAttribute('aR', new THREE.BufferAttribute(aR, 4));
  const U = { uT: { value: 0 }, uMorph: { value: 0 }, uR: { value: 1 }, uDisp: { value: 0 }, uSize: { value: 1.5 }, uRot: { value: 0 },
    uAlpha: { value: 0 }, uPR: { value: 1 }, uHead: { value: 1 }, uLeave: { value: 0 }, uPush: { value: 0 },
    uFigA: { value: new THREE.Vector3() }, uFigB: { value: new THREE.Vector3() }, uSpin: { value: new THREE.Vector2() },
    tTouch: { value: touchTex }, uTexel: { value: new THREE.Vector2(1 / 192, 1 / 108) } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aS; attribute vec4 aR;
      uniform float uT, uMorph, uR, uDisp, uSize, uRot, uAlpha, uPR, uLeave, uHead, uPush; uniform vec3 uFigA, uFigB; uniform vec2 uSpin, uTexel;
      uniform sampler2D tTouch;
      varying float vA;
      mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
      mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
      float tr(vec2 uv){ return texture2D(tTouch, uv).r; }
      void main(){
        vec3 s = aS;
        float bump = 1. + .035 * sin(7. * s.x + 3. * s.y) * cos(6. * s.z - 4. * s.y);
        vec3 sp = rx(.35) * ry(uRot) * (s * bump);
        sp *= uR * (1. + uDisp * .55 * aR.x);
        sp += (vec3(fract(aR.x * 91.7), fract(aR.w * 57.3), fract(aR.x * 13.1 + aR.w)) - .5) * uDisp * .45 * uR;
        float zf = sp.z / max(uR, .001);
        float aSph = clamp(.3 + 1.8 * pow(1. - abs(zf), 2.2), 0., 1.) * (zf > 0. ? 1. : .55);
        // les bustes, chacun à sa place, qui pivotent doucement sur eux-mêmes
        float isB = aR.z;
        vec3 lp = position;                         // yeux en 0, 1 = hauteur de la tête
        float cut = smoothstep(-1.5, -.95, lp.y);    // le bas du buste se défait en poussière
        vec3 bp = ry(mix(uSpin.x, uSpin.y, isB)) * (lp * uHead) + mix(uFigA, uFigB, isB);
        bp.y += sin(uT * .8 + isB * 2.1) * .025;
        bp.y -= (1. - cut) * fract(uT * .04 + aR.w * 3.) * .9 * uHead;
        bp.x += (1. - cut) * (aR.x - .5) * .25 * uHead;
        float b = smoothstep(.08, .9, aR.y); b = pow(b, 1.35) * 1.25 * cut;
        float m = clamp(uMorph * 1.5 - aR.x * .5, 0., 1.); m = m * m * (3. - 2. * m);
        vec3 swirl = vec3(sin(aR.w * 40. + uT * .6), cos(aR.x * 30. + uT * .5), sin(aR.w * 23. + aR.x * 17.)) * .55 * sin(3.14159 * m);
        vec3 p = mix(sp, bp, m) + swirl;
        float lv = clamp(uLeave * 1.6 - (1. - aR.x) * .6, 0., 1.); lv = lv * lv;
        p.y += lv * 3.6; p.x += (aR.w - .5) * lv * 1.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        // la souris : on lit la trace à la place du point sur l'écran, on glisse vers là où elle baisse
        vec4 cp = projectionMatrix * mv; vec2 uv = cp.xy / cp.w * .5 + .5;
        float h = tr(uv);
        vec2 gr = vec2(tr(uv + vec2(uTexel.x * 1.5, 0.)) - tr(uv - vec2(uTexel.x * 1.5, 0.)), tr(uv + vec2(0., uTexel.y * 1.5)) - tr(uv - vec2(0., uTexel.y * 1.5)));
        float st = smoothstep(.03, .55, h) * uPush * m;
        float gn = length(gr);
        vec2 dir = gn > 1e-4 ? -gr / gn : vec2(0.);
        vec2 jit = vec2(fract(aR.x * 91.7 + aR.w * 7.), fract(aR.w * 57.3 + aR.x * 3.)) - .5;
        float far = .45 + .9 * aR.x * aR.x;          // certains points vont plus loin que d'autres
        mv.xy += (dir * far + jit * .45) * st * .32;
        mv.z += st * (aR.w - .3) * .6;
        gl_Position = projectionMatrix * mv;
        vA = mix(aSph * .75, b, m) * uAlpha * (1. - lv) * (1. + st * .5);
        gl_PointSize = uSize * uPR * (6.4 / -mv.z) * (.65 + .7 * aR.w) * mix(1., .85, m);
      }`,
    fragmentShader: `
      varying float vA;
      void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .15, d) * vA; if (a < .004) discard; gl_FragColor = vec4(vec3(a), 1.); }`
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; sc.add(points);
  const load = (url, k) => fetch(url).then(r => r.arrayBuffer()).then(b => {
    const tot = b.byteLength / 7, q = new Int16Array(b, 0, tot * 3), sh = new Uint8Array(b, tot * 6, tot);
    raw[k] = { q, sh, tot };
  });
  const ready = Promise.all([load('data/gabriel.bin', 0), load('data/arthur.bin', 1)]).then(() => layout());
  let lay = null, filled = false;
  const _v = new THREE.Vector3();
  function layout() {
    const asp = VW / VH;
    cam.fov = 30; cam.aspect = asp; cam.updateProjectionMatrix();
    const wh = 2 * 6.4 * Math.tan(15 * Math.PI / 180), ww = wh * asp;
    // deux bustes côte à côte : on règle la taille pour qu'ils tiennent dans la largeur
    const head = Math.min(.82, ww / 5.2), gap = Math.min(1.25, ww * .25);
    U.uHead.value = head;
    U.uFigA.value.set(-gap, .35 * head + .05, 0); U.uFigB.value.set(gap, .35 * head + .05, 0);
    U.uTexel.value.set(1 / 192, 1 / Math.max(64, Math.round(192 * VH / VW)));
    lay = { wh, ww, head, gap };
    if (!raw[0] || !raw[1] || filled) return;
    const f = 2.5 / 32767;
    for (let k = 0; k < 2; k++) {
      const { q, sh, tot } = raw[k];
      for (let i = 0; i < per; i++) {
        const j = k * per + i, o = Math.floor(i * tot / per);   // sur téléphone, un point sur deux ou trois
        aT[j * 3] = q[o * 3] * f; aT[j * 3 + 1] = q[o * 3 + 1] * f; aT[j * 3 + 2] = q[o * 3 + 2] * f;
        aR[j * 4 + 1] = sh[o] / 255;
      }
    }
    filled = true;
    geo.attributes.position.needsUpdate = true; geo.attributes.aR.needsUpdate = true;
  }
  return {
    U, ready, layout, get lay() { return lay; }, stepTrail,
    // où mettre le nom : sous chaque buste, en pixels
    labelAt(k) { const f = k ? U.uFigB.value : U.uFigA.value; _v.set(f.x, f.y - 1.62 * U.uHead.value, 0).project(cam); return { x: (_v.x * .5 + .5) * VW, y: (-_v.y * .5 + .5) * VH }; },
    resize() { r2.setPixelRatio(Math.min(devicePixelRatio || 1, touchDev ? 1.5 : 2)); r2.setSize(VW, VH, false); U.uPR.value = r2.getPixelRatio(); sizeTrail(); layout(); },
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
// la liste des services, à côté du carré
const svc = $('svc');
svc.querySelector('ol').innerHTML = SERVICES.map((sv, i) => `<li><b>${sv.n}</b></li>`).join('');
const svcRows = [...svc.querySelectorAll('li')], svcDesc = svc.querySelector('.desc'), svcLab = svc.querySelector('.lab'), svcList = svc.querySelector('ol'), svcNum = $('svc-n');
let svcRowH = 100; const sizeSvc = () => { svcRowH = svcRows[0].getBoundingClientRect().height; }; addEventListener('resize', sizeSvc); document.fonts.ready.then(sizeSvc); sizeSvc();
let svcActive = -2;
const duo = $('duo'), names = [...document.querySelectorAll('#duo .nm')];

/* ---------- boucle ---------- */
let lastNow = 0, lastCur = -1, frames = 0;
const XAX = new THREE.Vector3(1, 0, 0);
function frame(now) {
  requestAnimationFrame(frame);
  const dt = lastNow ? Math.min(.1, (now - lastNow) / 1000) : 0; lastNow = now;
  // la molette : la page avance vers sa cible, doucement et pas plus vite que VMAX
  if (wheel.on) {
    const y = scrollY, d = wheel.y - y;
    if (Math.abs(d) < .5) { scrollTo(0, wheel.y); wheel.on = false; }
    else scrollTo(0, y + clamp(d * (1 - Math.pow(1 - .12, dt * 60)), -VMAX * VH * dt, VMAX * VH * dt));
  }
  // défilement bridé (barre de défilement, clavier, doigt)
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

  /* 0–1,3 : le tambour se déroule, le cadre se referme en carré, le carré vient au centre */
  const hp = heroProj(), sp = stageProj();
  const mt = seg(s, T.m0, T.m1);
  const cur = drum.current();
  if (mt <= 0) lastCur = cur;
  const ci = lastCur < 0 ? cur : lastCur;
  const unroll = eIO(seg(mt, 0, .42));                  // le tambour devient une pellicule à plat
  const spread = eExpo(seg(mt, .2, .78));                // les voisins s'écartent
  const close = eExpo(seg(mt, .14, .6));                 // le cadre se referme autour de l'image
  const move = eExpo(seg(mt, .42, 1));                   // le carré vient au centre, à sa taille
  setProj(lerp(hp.sx, sp.sx, move), lerp(hp.sy, sp.sy, move), lerp(hp.ox, sp.ox, move), lerp(hp.oy, sp.oy, move));
  // le carré se pousse sur le côté pour laisser la place à la liste, puis revient au centre avant le logo
  const side = eExpo(seg(s, T.s0, T.s1)) * (1 - eExpo(seg(s, T.b0, T.b1)));
  const phone = VW < 760;
  if (side > 0) camera.projectionMatrix.elements[8] -= (phone ? 0 : .42) * side, camera.projectionMatrix.elements[9] -= (phone ? .4 : 0) * side;
  // les images qui se succèdent dans le carré (un volet qui monte à chaque service)
  let idx = 0; T.w.forEach(w => { if (s >= w) idx++; });
  const wipe = idx ? eIO(seg(s, T.w[idx - 1], T.w[idx - 1] + T.wd)) : 0;
  cards.forEach((m, i) => {
    const u = m.material.uniforms;
    let c = (mod(i - drum.pos + N / 2, N) - N / 2) * STEP;
    u.bl.value = drum.blur * (1 - unroll);
    u.flt.value = unroll; u.dim.value = 1;
    if (i === ci && mt > 0) {
      // la carte du centre : à plat, le cadre se referme (l'image ne bouge pas), puis elle vient au centre
      u.c.value = 0; u.fx.value = 0;
      const h = lerp(PH, 2 * HC, move), ar = lerp(AR0, 1, close), z = lerp(1, HC, move);
      const w = h * ar;
      u.w.value = w; u.h.value = h; u.ar.value = ar;
      const uw = Math.min(1, ar / 1.9);   // pleine hauteur : seule la largeur visible change, l'image reste en place
      if (idx <= 1) { u.t.value = texViews[i]; u.uvr.value.set(.5 - uw / 2, 0, .5 + uw / 2, 1); }
      else { u.t.value = svcTex[idx - 2]; u.uvr.value.set(0, 0, 1, 1); }
      u.rad.value = .012 * (1 - close);
      u.wp.value = wipe; u.t2.value = svcTex[Math.max(0, idx - 1)];
      m.position.set(0, 0, z); m.rotation.set(0, 0, 0);
      u.op.value = 1; m.renderOrder = 100; m.visible = true;
    } else {
      u.c.value = c; u.wp.value = 0;
      const out = Math.sign(c) * spread * (.9 + Math.abs(c) * .5);
      u.fx.value = (c + out) * unroll;
      m.position.set(0, 0, 1); m.rotation.set(0, 0, 0);
      u.w.value = W0; u.h.value = PH; u.ar.value = AR0; u.uvr.value.set(0, 0, 1, 1); u.rad.value = .012;
      const edge = 1 - unroll * clamp((Math.abs(c) - 1.25) / .35);
      u.op.value = (1 - eO(seg(mt, .22, .62))) * edge; m.renderOrder = -Math.abs(c) * 10;
      m.visible = (Math.abs(c) < 1.62 || unroll > 0) && u.op.value > .001;
    }
  });
  { const k = eO(seg(s, .02, .42));
    heroEls.forEach(el => { if (!el) return; el.style.opacity = k ? (1 - k).toFixed(3) : ''; el.style.transform = k ? `translateY(${(-k * 30).toFixed(1)}px)` : ''; el.style.visibility = k >= 1 ? 'hidden' : ''; }); }

  // la liste des services : les lignes montent une à une, celle du service affiché est noire
  // la liste part un peu avant que le carré revienne, pour qu'il ne passe jamais sur le texte
  const lside = eExpo(seg(s, T.s0, T.s1)) * (1 - eO(seg(s, T.b0 - .2, T.b0 + .12)));
  svc.style.visibility = lside > 0 ? 'visible' : 'hidden';
  if (lside > 0) { const side = lside;
    svcLab.style.opacity = eO(clamp(side * 1.6 - .3)).toFixed(3);
    // un seul service à la fois : les noms sont sur une bobine qui tourne avec le défilement
    let pos = 0; for (let k = 1; k < 4; k++) pos += eIO(seg(s, T.w[k], T.w[k] + T.wd));
    svcList.style.transform = `translate3d(0, ${(-pos * svcRowH).toFixed(2)}px, 0)`;
    svcRows.forEach((li, k) => { const d = Math.abs(k - pos); li.style.opacity = (clamp(1 - d * 1.5) * eO(clamp(side * 1.5 - .2))).toFixed(3); li.style.filter = d > .05 ? `blur(${Math.min(8, d * 7).toFixed(1)}px)` : 'none'; });
    svcNum.textContent = `0${Math.round(pos) + 1}`;
    let a = -1; T.w.forEach(w => { if (s >= w + T.wd * .5) a++; });
    if (a !== svcActive) {
      svcActive = a;
      svcRows.forEach((li, k) => li.classList.toggle('on', k === a));
      svcDesc.textContent = SERVICES[Math.max(0, a)].l.join(' · ');
      svcDesc.classList.remove('in'); void svcDesc.offsetWidth; svcDesc.classList.add('in');
    }
    svcDesc.style.opacity = eO(clamp(side * 1.4 - .4)).toFixed(3);
  }
  /* 4,6–5,6 : le logo grandit et avale l'écran */
  const zt = seg(s, T.z0, T.z1);
  let Z = 1;
  if (zt > 0) {
    // taille de la face (carrée, au centre) à l'écran
    const half = HC * sp.sy / (CZ - HC) * VH / 2;   // px
    const L = 2 * half * LOGO_FR, lx = VW / 2 - L / 2, ly = VH / 2 - L / 2;
    const fx = lx + FOCUS.x / 64 * L, fy = ly + FOCUS.y / 64 * L;
    const need = Math.hypot(Math.max(fx, VW - fx), Math.max(fy, VH - fy)) / (FOCUS.r / 64 * L) * 1.05;
    // comme l'étoile de test3 : le carré ne bouge pas, seul le logo grandit (autour de son point le plus épais) jusqu'à avaler l'écran
    Z = Math.pow(need, .6 * eI(zt) + .4 * zt);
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

  /* 5,6–8,6 : la boule, puis Gabriel et Arthur côte à côte */
  if (zt > 0 && s < T.pe + 1.2) {
    const U = pts.U;
    U.uT.value = time;
    const grow = eO(seg(s, T.z0 + .25, T.z1 + .2));
    const lay = pts.lay, wh = lay ? lay.wh : 3.4;
    U.uR.value = lerp(.12, .3, grow) * Math.min(wh, 3.6) * Math.min(1, VW / VH * 1.5);   // sur téléphone, la boule tient dans la largeur
    U.uRot.value = (reduce ? 0 : time * .25) + s * 1.4;
    U.uDisp.value = eIO(seg(s, T.p0 - .3, T.p0 + .3)) * (1 - seg(s, T.p0 + .2, T.p1));
    U.uMorph.value = eIO(seg(s, T.p0, T.p1));
    U.uAlpha.value = grow * lerp(VW < 760 ? .9 : .7, 1.05, U.uMorph.value);
    U.uSize.value = lerp(VW < 760 ? 1.5 : 1.55, VW < 760 ? 1.45 : 1.4, U.uMorph.value);
    U.uSpin.value.set(reduce ? .25 : .28 + Math.sin(time * .3) * .16, reduce ? -.25 : -.28 + Math.sin(time * .3 + 1.7) * .16);
    U.uLeave.value = eIO(seg(s, T.pe - .1, T.pe + .9));
    U.uPush.value = reduce ? 0 : 1;
    pts.stepTrail(dt, s > T.p0 + .5 && s < T.pe);
    pts.render();
    const nm = eO(seg(s, T.p1 - .35, T.p1 + .1)) * (1 - eIO(seg(s, T.pe - .4, T.pe)));
    duo.style.visibility = nm > 0 ? 'visible' : 'hidden';
    if (nm > 0) {
      duo.style.opacity = nm.toFixed(3);
      names.forEach((el, k) => { const p = pts.labelAt(k); el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, 0)`; });
    }
  } else duo.style.visibility = 'hidden';

  if (window.__projets) window.__projets(s, dt, time);
  frames++;
}
addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
window.__scene = { T, get s() { return sCur; } };
