import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

/* ------------------------------------------------------------------
   Midi : site vitrine (concept). Une paire de lunettes en 3D, dessinée
   en code, traverse la page. Le décor est flou, il est net à travers
   les verres teintés.
------------------------------------------------------------------- */

const Q = new URLSearchParams(location.search);
const STILL = Q.get('still');                        // rendu d'une image fixe (version posée)
const canvas = document.getElementById('gl');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!STILL, powerPreference: 'high-performance' });
} catch (e) { renderer = null; }
if (!renderer) document.body.classList.add('pose');

const mobile = () => innerWidth < 820;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ramp = (u, a, b) => clamp((u - a) / (b - a), 0, 1);

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x0b0b0b, STILL ? 0 : 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
camera.position.set(0, 0, 5);
const pmrem = new THREE.PMREMGenerator(renderer);
// studio noir et panneaux lumineux : reflets nets comme en photo produit
const studio = new THREE.Scene();
studio.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.BackSide })));
const panel = (w, h, x, y, z, k, tint = 0xffffff) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: tint, side: THREE.DoubleSide }));
  m.material.color.multiplyScalar(k); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
};
panel(9, 3.5, 0, 8, 3, 3.2);            // grande boîte à lumière au-dessus
panel(.45, 9, -7, 1, 4, 4);              // bande à gauche
panel(.35, 8, 7, -.5, 3, 3);             // bande à droite
panel(12, 2.5, 0, -3, 9, .7, 0xffe9d6); // débouchage chaud devant
panel(7, 1, 0, 3, -7, 2.2);             // contre-jour
scene.environment = pmrem.fromScene(studio, .02).texture;
const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
new THREE.CubeCamera(.1, 100, cubeRT).update(renderer, studio);
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(2, 3, 4);
scene.add(key);

/* ---------------- Géométrie des lunettes (en millimètres) ---------------- */
const A = 27, B = 22, CX = 37, RIM = 4.9, N = 2.7, TOP = .08;
const FF = .075;                                        // galbe : chaque moitié penche de ~4°
const bend = x => -Math.abs(x) * FF;

function lensField(x, y, cx, g) {                        // super-ellipse, élargie en haut
  const a = A + g, b = B + g;
  const px = (x - cx) / (a * (1 + TOP * clamp(y / B, -1.2, 1.2)));
  const py = y / b;
  return (Math.pow(Math.pow(Math.abs(px), N) + Math.pow(Math.abs(py), N), 1 / N) - 1) * b;
}
function box(x, y, cx, cy, hx, hy) {
  const dx = Math.abs(x - cx) - hx, dy = Math.abs(y - cy) - hy;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
}
function smin(a, b, k) { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); }
function frontField(x, y) {
  let d = smin(lensField(x, y, -CX, RIM), lensField(x, y, CX, RIM), 3);
  d = smin(d, box(x, y, 0, 12.5, CX - A + 2, 3.6), 4);              // pont
  const ex = CX + A + RIM - 1;
  d = smin(d, box(x, y, ex, 12, 4, 4.2), 2.5);                       // tenons
  d = smin(d, box(x, y, -ex, 12, 4, 4.2), 2.5);
  return d;
}
function contour(f, x0, x1, y0, y1, h) {                // marching squares → plus grand contour
  const nx = Math.ceil((x1 - x0) / h), ny = Math.ceil((y1 - y0) / h);
  const v = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f(x0 + i * h, y0 + j * h);
  const V = (i, j) => v[j * (nx + 1) + i];
  const pts = new Map(), adj = new Map();
  const ept = (k, ax, ay, bx, by, fa, fb) => {
    if (!pts.has(k)) { const t = fa / (fa - fb); pts.set(k, [lerp(ax, bx, t), lerp(ay, by, t)]); }
    return k;
  };
  const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const f0 = V(i, j), f1 = V(i + 1, j), f2 = V(i + 1, j + 1), f3 = V(i, j + 1);
    const X = x0 + i * h, Y = y0 + j * h;
    const ins = [f0 < 0, f1 < 0, f2 < 0, f3 < 0];
    const e = [];
    if (ins[0] !== ins[1]) e[0] = ept(`h${i},${j}`, X, Y, X + h, Y, f0, f1);
    if (ins[1] !== ins[2]) e[1] = ept(`v${i + 1},${j}`, X + h, Y, X + h, Y + h, f1, f2);
    if (ins[3] !== ins[2]) e[2] = ept(`h${i},${j + 1}`, X, Y + h, X + h, Y + h, f3, f2);
    if (ins[0] !== ins[3]) e[3] = ept(`v${i},${j}`, X, Y, X, Y + h, f0, f3);
    const k = e.filter(Boolean);
    if (k.length === 2) link(k[0], k[1]);
    else if (k.length === 4) {
      const c = (f0 + f1 + f2 + f3) / 4 < 0;
      const iso = ins.map(s => s !== c);                       // coins isolés
      const around = [[3, 0], [0, 1], [1, 2], [2, 3]];
      around.forEach((p, n) => { if (iso[n]) link(e[p[0]], e[p[1]]); });
    }
  }
  const seen = new Set(); let best = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop = []; let prev = null, cur = start;
    while (cur && !seen.has(cur)) {
      seen.add(cur); loop.push(pts.get(cur));
      const nb = adj.get(cur); const nxt = nb[0] !== prev ? nb[0] : nb[1];
      prev = cur; cur = nxt;
    }
    if (loop.length > best.length) best = loop;
  }
  return best;
}
function lensPath(cx, g, n = 140) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const y = (B + g) * Math.sign(s) * Math.pow(Math.abs(s), 2 / N);
    const x = cx + (A + g) * (1 + TOP * clamp(y / B, -1.2, 1.2)) * Math.sign(c) * Math.pow(Math.abs(c), 2 / N);
    out.push(new THREE.Vector2(x, y));
  }
  return out;
}
function bendGeo(g, extra) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, p.getZ(i) + bend(x) + (extra ? extra(x, y) : 0));
  }
  g.computeVertexNormals();
  return g;
}
// normales lissées sauf sur les arêtes vives (> angle) : reflets continus sur l'acétate poli
function creased(g, angle = 50) {
  const p = g.attributes.position.array, n = p.length / 3, cosA = Math.cos(angle * Math.PI / 180);
  const T = n / 3, U = new Float32Array(T * 3), Fw = new Float32Array(T * 3);
  for (let t = 0; t < T; t++) {
    const i = t * 9;
    const ux = p[i] - p[i + 3], uy = p[i + 1] - p[i + 4], uz = p[i + 2] - p[i + 5];
    const vx = p[i + 6] - p[i + 3], vy = p[i + 7] - p[i + 4], vz = p[i + 8] - p[i + 5];
    const cx = vy * uz - vz * uy, cy = vz * ux - vx * uz, cz = vx * uy - vy * ux;
    const l = Math.hypot(cx, cy, cz) || 1;
    Fw[t * 3] = cx; Fw[t * 3 + 1] = cy; Fw[t * 3 + 2] = cz;
    U[t * 3] = cx / l; U[t * 3 + 1] = cy / l; U[t * 3 + 2] = cz / l;
  }
  const keys = new Array(n), map = new Map();
  for (let v = 0; v < n; v++) {
    const k = Math.round(p[v * 3] * 100) + ',' + Math.round(p[v * 3 + 1] * 100) + ',' + Math.round(p[v * 3 + 2] * 100);
    keys[v] = k;
    const l = map.get(k); if (l) l.push(v / 3 | 0); else map.set(k, [v / 3 | 0]);
  }
  const N = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const o = (v / 3 | 0) * 3;
    let sx = 0, sy = 0, sz = 0;
    for (const f of map.get(keys[v])) {
      const q = f * 3;
      if (U[q] * U[o] + U[q + 1] * U[o + 1] + U[q + 2] * U[o + 2] > cosA) { sx += Fw[q]; sy += Fw[q + 1]; sz += Fw[q + 2]; }
    }
    const l = Math.hypot(sx, sy, sz) || 1;
    N[v * 3] = sx / l; N[v * 3 + 1] = sy / l; N[v * 3 + 2] = sz / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
}

const DEPTH = 6;
function buildFront(side) {                             // une moitié (side = ±1), recouvrement au pont
  const f = (x, y) => Math.max(frontField(x, y), -side * x - 2.2);
  const loop = contour(f, -82, 82, -36, 36, .45).filter((_, i) => i % 2 === 0);
  const shape = new THREE.Shape(loop.map(p => new THREE.Vector2(p[0], p[1])));
  shape.holes.push(new THREE.Path(lensPath(side * CX, 0)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: true, bevelThickness: 1.9, bevelSize: 1.5, bevelSegments: 7, curveSegments: 4 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - side * p.getX(i) * FF);   // plan incliné
  g.computeVertexNormals();
  creased(g, 38);
  // galbe « optique » : on courbe les normales de la face (champ linéaire, donc lisse sur les grands triangles)
  const P = g.attributes.position, Nn = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const nz = Nn.getZ(i);
    if (Math.abs(nz) < .6) continue;
    const sg = Math.sign(nz), x = P.getX(i), y = P.getY(i);
    const v = new THREE.Vector3(Nn.getX(i) + sg * x * .0042, Nn.getY(i) + sg * (y - 4) * .0075, nz).normalize();
    Nn.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
function buildLens(cx) {                                 // verre en anneaux : surface lisse
  const path = lensPath(cx, 1.2, 128), R = 24, n = path.length;
  const pos = [], idx = [];
  for (let r = 0; r <= R; r++) {
    const k = r / R;
    for (let i = 0; i < n; i++) {
      const x = cx + (path[i].x - cx) * k, y = path[i].y * k;
      pos.push(x, y, DEPTH * .55 + 3.2 * (1 - k * k) + bend(x));
    }
  }
  for (let r = 0; r < R; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function buildTemple() {
  const s = new THREE.Shape();
  s.moveTo(0, 15.5);
  s.bezierCurveTo(40, 15, 80, 13.5, 112, 12.2);
  s.bezierCurveTo(128, 11.4, 138, 4, 141, -8);
  s.bezierCurveTo(142, -12, 138, -13, 136.5, -9.5);
  s.bezierCurveTo(133, 0, 125, 5.4, 110, 6.6);
  s.bezierCurveTo(80, 7.6, 40, 8.2, 0, 8.4);
  s.lineTo(0, 15.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 3.2, bevelEnabled: true, bevelThickness: .7, bevelSize: .6, bevelSegments: 3, curveSegments: 28 });
  g.rotateY(Math.PI / 2);
  g.translate(-1.6, 0, 0);
  return creased(g, 38);
}

/* ---------------- Matières ---------------- */
function tortoise() {                                   // écaille : bruit étiré, palette miel → brun
  const W = 768, c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d'), im = g.createImageData(W, W), d = im.data;
  const P = 256, grid = new Float32Array(P * P);
  let seed = 11; for (let i = 0; i < grid.length; i++) grid[i] = ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const vn = (x, y, p) => {                             // bruit de valeur périodique
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const q = (i, j) => grid[(((j % p) + p) % p) * P + (((i % p) + p) % p)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(q(xi, yi), q(xi + 1, yi), sx), lerp(q(xi, yi + 1), q(xi + 1, yi + 1), sx), sy);
  };
  const fbm = (x, y) => { let v = 0, a = .5, f = 1; for (let o = 0; o < 5; o++) { const p = 8 * f; v += a * vn(x * p, y * p, p); a *= .5; f *= 2; } return v; };
  const ramp = [[0, [7, 3, 2]], [.3, [20, 8, 4]], [.5, [36, 14, 6]], [.66, [66, 27, 9]], [.8, [112, 50, 16]], [.92, [150, 76, 28]], [1, [178, 104, 44]]];
  const fbw = (x, y) => { let v = 0, a = .5, f = 1; for (let o = 0; o < 3; o++) { const p = 8 * f; v += a * vn(x * p, y * p, p); a *= .5; f *= 2; } return v; };
  const F = new Float32Array(W * W); let lo = 9, hi = -9;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / W;
    const w = fbm(u + .35 * fbw(u + 3.1, v), v + .35 * fbw(u, v + 1.7));
    F[y * W + x] = w; lo = Math.min(lo, w); hi = Math.max(hi, w);
  }
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const t = Math.pow(clamp(((F[y * W + x] - lo) / (hi - lo) - .12) / .8, 0, 1), 1.25);
    let k = 0; while (k < ramp.length - 2 && t > ramp[k + 1][0]) k++;
    const [t0, c0] = ramp[k], [t1, c1] = ramp[k + 1], m = clamp((t - t0) / (t1 - t0), 0, 1);
    const o = (y * W + x) * 4;
    d[o] = lerp(c0[0], c1[0], m); d[o + 1] = lerp(c0[1], c1[1], m); d[o + 2] = lerp(c0[2], c1[2], m); d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 75, 1 / 75);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const COLORIS = [
  { nom: 'Minuit', mot: 'Minuit', desc: 'Acétate noir, verres gris-vert.', tint: [.56, .64, .55],
    mat: () => new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: .14, clearcoat: 1, clearcoatRoughness: .02 }) },
  { nom: 'Cristal', mot: 'Cristal', desc: 'Acétate translucide, verres rosés.', tint: [.90, .70, .70],
    mat: () => new THREE.MeshPhysicalMaterial({ color: 0xf2f6f5, roughness: .05, transmission: 1, thickness: 5, ior: 1.5, attenuationColor: 0xd9e6e2, attenuationDistance: 40, clearcoat: 1, clearcoatRoughness: .03 }) },
  { nom: 'Olive', mot: 'Olive', desc: 'Acétate vert, verres ambre.', tint: [.86, .72, .42],
    mat: () => new THREE.MeshPhysicalMaterial({ color: 0x334026, roughness: .14, clearcoat: 1, clearcoatRoughness: .02 }) },
  { nom: 'Écaille miel', mot: 'Écaille', desc: 'Acétate écaille, verres dégradés brun.', tint: [.86, .62, .40],
    mat: () => new THREE.MeshPhysicalMaterial({ map: tortoise(), roughness: .12, clearcoat: 1, clearcoatRoughness: .02, specularIntensity: 1, ior: 1.5 }) },
];
COLORIS.forEach(c => { c.m = c.mat(); c.mb = c.m.clone(); c.mb.envMapIntensity = .5; });   // branches : reflets rasants adoucis

/* ---------------- Décors (dessinés dans un canvas, nets et flous) ---------------- */
const IMG = {};
const loadImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

let TW = 0, TH = 0;
function surface() {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH;
  return [c, c.getContext('2d')];
}
function cover(g, img) {
  if (!img) return;
  const s = Math.max(TW / img.width, TH / img.height);
  const w = img.width * s, h = img.height * s;
  g.drawImage(img, (TW - w) / 2, (TH - h) / 2, w, h);
}
function words(g, lines, font, color, fitW, maxH, cy, lh = .9) {
  let size = 100;
  g.font = font.replace('S', size + 'px');
  const w = Math.max(...lines.map(l => g.measureText(l).width));
  size = Math.min(size * fitW / w, maxH / (lines.length * lh));
  g.font = font.replace('S', size + 'px');
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  const y0 = cy - (lines.length - 1) * size * lh / 2;
  lines.forEach((l, i) => g.fillText(l, TW / 2, y0 + i * size * lh));
  return size;
}
const portrait = () => TW / TH < .8;
const SCENES = {
  hero(g) {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, TW, TH);
    words(g, ['Plein', 'soleil.'], '900 S Figtree', '#f3f0ea', TW * (portrait() ? .9 : .6), TH * (portrait() ? .4 : .56), TH * .47, .86);
  },
  mot(g, i) {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, TW, TH);
    words(g, [COLORIS[i].mot], '900 S Figtree', '#f3f0ea', TW * (portrait() ? .92 : .7), TH * .34, TH * .45);
  },
  crique(g, i) {
    cover(g, IMG.crique);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, TW, TH);
    const L = i ? ['Catégorie 3.', 'Pour la pleine lumière.'] : ['Polarisés.', 'Le reflet s’efface, la couleur reste.'];
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = TH * .02;
    const s = words(g, [L[0]], '700 S Figtree', '#ffffff', TW * (portrait() ? .66 : .34), TH * .12, TH * .46);
    g.font = `500 ${Math.round(s * .3)}px Figtree`;
    g.fillText(L[1], TW / 2, TH * .46 + s * .82);
    g.shadowBlur = 0;
  },
  atelier(g) {
    g.fillStyle = '#ece7de'; g.fillRect(0, 0, TW, TH);
    words(g, ['Fait main,', 'à Nantes.'], 'italic 400 S "Instrument Serif"', '#151515', TW * (portrait() ? .9 : .66), TH * (portrait() ? .34 : .52), TH * (portrait() ? .36 : .40), .92);
  },
  plage(g) {
    cover(g, IMG.plage);
    g.fillStyle = 'rgba(246,243,236,.30)'; g.fillRect(0, 0, TW, TH);
    words(g, ['Aussi à', 'votre vue.'], '700 S Figtree', '#14222a', TW * (portrait() ? .8 : .4), TH * .3, TH * .47, .95);
  },
  fin(g) {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, TW, TH);
    words(g, ['Le soleil,', 'en clair.'], '900 S Figtree', '#f3f0ea', TW * (portrait() ? .9 : .6), TH * (portrait() ? .34 : .5), TH * (portrait() ? .36 : .38), .88);
  },
};
const ORDER = ['hero', 'mot0', 'mot1', 'mot2', 'mot3', 'crique0', 'crique1', 'plage', 'atelier', 'fin'];
const TEX = {};
function buildTextures() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const cap = mobile() ? 1500 : 2400;
  const k = Math.min(dpr, cap / Math.max(innerWidth, innerHeight));
  TW = Math.round(innerWidth * k); TH = Math.round(innerHeight * k);
  for (const id of ORDER) {
    const [c, g] = surface();
    const m = id.match(/^([a-z]+)(\d)?$/);
    SCENES[m[1]](g, +m[2] || 0);
    let t = TEX[id];
    if (t) { t.image = c; t.needsUpdate = true; }
    else {
      t = TEX[id] = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.NoColorSpace;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    }
  }
}

/* ---------------- Shaders : fond flou, verres nets ---------------- */
const shared = { tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { ...shared, uBlur: { value: 0 }, uDim: { value: 0 }, uSh: { value: new THREE.Vector4(.5, .3, .2, 0) } },
  depthWrite: false, depthTest: false,
  vertexShader: `void main(){ gl_Position = vec4(position.xy, .999, 1.); }`,
  fragmentShader: `
    precision highp float;
    uniform sampler2D tA, tB; uniform float uMix, uBlur, uDim; uniform vec2 uRes; uniform vec4 uSh;
    vec3 tap(vec2 uv, float b){ return mix(texture2D(tA, uv, b).rgb, texture2D(tB, uv, b).rgb, uMix); }
    void main(){
      vec2 uv = gl_FragCoord.xy / uRes;
      vec3 c;
      if (uBlur < .01) c = tap(uv, 0.);
      else {
        float r = uBlur * .022, b = uBlur * 5.5;
        vec2 asp = vec2(uRes.y / uRes.x, 1.);
        c = tap(uv, b) * .2;
        for (int i = 0; i < 10; i++) {
          float a = float(i) * 2.39996, d = sqrt((float(i) + .5) / 10.);
          c += tap(uv + vec2(cos(a), sin(a)) * d * r * asp, b) * .08;
        }
      }
      vec2 d = (uv - uSh.xy) / vec2(uSh.z, uSh.z * .16 * uRes.x / uRes.y);
      c *= 1. - uSh.w * exp(-dot(d, d) * 2.2);                  // ombre douce sous les lunettes
      c *= 1. - uDim;
      gl_FragColor = vec4(c, 1.);
    }`,
}));
bg.frustumCulled = false; bg.renderOrder = -10;
if (!STILL) scene.add(bg);

const lensMat = new THREE.ShaderMaterial({
  uniforms: { ...shared, uTint: { value: new THREE.Vector3(...COLORIS[3].tint) }, uLocal: { value: 1 }, uAsp: { value: 1.6 }, uEnv: { value: cubeRT.texture }, uStill: { value: STILL ? 1 : 0 } },
  side: THREE.DoubleSide, transparent: !!STILL,
  vertexShader: `
    varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vL; varying vec3 vWP; varying vec3 vWN;
    void main(){
      vWP = (modelMatrix * vec4(position, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);
      vL = vec2(position.x - sign(position.x) * ${CX.toFixed(1)}, position.y);
      vec4 mv = modelViewMatrix * vec4(position, 1.);
      vN = normalize(normalMatrix * normal); vV = -mv.xyz; vY = position.y;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    precision highp float;
    uniform sampler2D tA, tB; uniform samplerCube uEnv; uniform float uMix, uStill, uLocal, uAsp; uniform vec2 uRes; uniform vec3 uTint;
    varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vL; varying vec3 vWP; varying vec3 vWN;
    void main(){
      vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(vV);
      // chaque verre montre tout le décor en petit (uLocal = 1) ou la vue à travers (uLocal = 0)
      float Z = uAsp < .8 ? .76 : .8;
      vec2 loc = .5 + vec2(vL.x, vL.y * uAsp) / (${(2 * A).toFixed(1)} * Z);
      vec2 uv = mix(gl_FragCoord.xy / uRes, loc, uLocal) + N.xy * .012;
      vec3 c = mix(texture2D(tA, uv, -.5).rgb, texture2D(tB, uv, -.5).rgb, uMix);
      float l = dot(c, vec3(.299, .587, .114));
      c = mix(vec3(l), c, 1.28);                                  // polarisé : couleurs plus franches
      c = clamp((c - .5) * 1.06 + .5, 0., 1.);
      float grad = mix(.62, 1., smoothstep(20., -16., vY));       // verre dégradé
      c *= mix(uTint * grad, vec3(1.), .3);
      // bord du verre : ombre de la rainure puis liseré poli
      float lx = vL.x / (${A}. * (1. + ${TOP} * clamp(vL.y / ${B}., -1.2, 1.2))), ly = vL.y / ${B}.;
      float rr = pow(pow(abs(lx), ${N}) + pow(abs(ly), ${N}), 1. / ${N});
      c *= 1. - .5 * smoothstep(.8, .94, rr);
      c += vec3(.42) * exp(-pow((rr - .918) / .009, 2.));
      // reflet du studio dans le verre (Fresnel)
      vec3 Vw = normalize(cameraPosition - vWP), Nw = normalize(vWN) * (gl_FrontFacing ? 1. : -1.);
      vec3 Rw = reflect(-Vw, Nw);
      vec3 e = textureCube(uEnv, vec3(-Rw.x, Rw.y, Rw.z)).rgb;
      e = e / (1. + e);
      float fr = .04 + .96 * pow(1. - abs(dot(Nw, Vw)), 5.);
      float sky = fr;
      c = mix(c, e * 1.1, clamp(fr, 0., 1.)) + e * .07;
      if (uStill > .5) { gl_FragColor = vec4(uTint * grad * .25 + e * (fr + .07), .86); return; }
      gl_FragColor = vec4(c, 1.);
    }`,
});

/* ---------------- Assemblage ---------------- */
const glasses = new THREE.Group();          // position / échelle
const tilt = new THREE.Group();             // rotation
glasses.add(tilt);
scene.add(glasses);
const front = new THREE.Group();
const fronts = [-1, 1].map(sd => new THREE.Mesh(buildFront(sd), COLORIS[3].m));
front.add(...fronts);
tilt.add(front);
const lensL = new THREE.Mesh(buildLens(-CX), lensMat), lensR = new THREE.Mesh(buildLens(CX), lensMat);
tilt.add(lensL, lensR);
const tGeo = buildTemple();
const metalH = new THREE.MeshStandardMaterial({ color: 0xcfcac2, metalness: 1, roughness: .3 });
const HX = CX + A + RIM + 1.2;
const hinges = [-1, 1].map(sd => {
  const pivot = new THREE.Group();
  pivot.position.set(sd * HX, 0, bend(HX) + .2);
  const arm = new THREE.Mesh(tGeo, COLORIS[3].m);
  pivot.add(arm); tilt.add(pivot);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(.9, 5.5, 15), metalH);
  plate.position.set(-sd * 2.5, 12, -9);
  pivot.add(plate);
  pivot.userData = { sd, arm };
  return pivot;
});
const metal = new THREE.MeshStandardMaterial({ color: 0xd9d4cc, metalness: 1, roughness: .25 });
for (const sd of [-1, 1]) for (const dy of [-2.2, 2.2]) {
  const r = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, 1, 20), metal);
  r.rotation.x = Math.PI / 2;
  const x = sd * (CX + A + 1.5);
  r.position.set(x, 13.2 + dy, bend(x) + DEPTH + 1.1);
  tilt.add(r);
}
/* ---------------- Étui ---------------- */
function rrect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
const CW = 176, CD = 64, CH = 42;
const etui = new THREE.Group(), etuiMesh = new THREE.Group();
etui.add(etuiMesh);
scene.add(etui);
const cuir = new THREE.MeshPhysicalMaterial({ color: 0x121212, roughness: .55, sheen: .5, sheenRoughness: .5, sheenColor: 0x444444, clearcoat: .2, clearcoatRoughness: .5 });
const daim = new THREE.MeshStandardMaterial({ color: 0xb9a587, roughness: 1 });
{
  const wall = rrect(CW, CD, 22); wall.holes.push(rrect(CW - 9, CD - 9, 18));
  const gw = new THREE.ExtrudeGeometry(wall, { depth: CH, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1.2, bevelSegments: 4, curveSegments: 16 });
  gw.rotateX(-Math.PI / 2);
  etuiMesh.add(new THREE.Mesh(gw, cuir));
  const gb = new THREE.ExtrudeGeometry(rrect(CW, CD, 22), { depth: 4, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1.2, bevelSegments: 4, curveSegments: 16 });
  gb.rotateX(-Math.PI / 2);
  etuiMesh.add(new THREE.Mesh(gb, cuir));
  const fond = new THREE.Mesh(new THREE.ShapeGeometry(rrect(CW - 10, CD - 10, 17), 16), daim);
  fond.rotation.x = -Math.PI / 2; fond.position.y = 5.4;
  etuiMesh.add(fond);
}
const lidPivot = new THREE.Group();
lidPivot.position.set(0, CH + 1.2, -CD / 2);
etuiMesh.add(lidPivot);
{
  const gl = new THREE.ExtrudeGeometry(rrect(CW, CD, 22), { depth: 13, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1.2, bevelSegments: 5, curveSegments: 16 });
  gl.rotateX(-Math.PI / 2); gl.translate(0, 0, CD / 2);
  lidPivot.add(new THREE.Mesh(gl, cuir));
  const lining = new THREE.Mesh(new THREE.ShapeGeometry(rrect(CW - 6, CD - 6, 19), 16), daim);
  lining.rotation.x = Math.PI / 2; lining.position.set(0, -1.7, CD / 2);
  lidPivot.add(lining);
}
{
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  etui.userData.draw = () => {
  g.clearRect(0, 0, 512, 160);
  g.strokeStyle = g.fillStyle = '#d8c39a'; g.lineCap = 'round';
  g.lineWidth = 11; g.beginPath(); g.arc(92, 112, 44, Math.PI, 0); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.moveTo(34, 128); g.lineTo(150, 128); g.stroke();
  g.font = '700 104px Figtree'; g.textBaseline = 'alphabetic'; g.fillText('Midi', 182, 130);
  };
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(56, 17.5), new THREE.MeshStandardMaterial({ map: t, transparent: true, metalness: .9, roughness: .35, color: 0xffffff }));
  logo.position.set(0, CH * .52, CD / 2 + 1.25);
  etuiMesh.add(logo);
  etui.userData.tex = t;
}
etui.visible = false;

// centre la paire autour de son milieu
tilt.position.set(0, -2, -2);
tilt.scale.setScalar(1);

let colorNow = -1;
function setColor(i) {
  if (i === colorNow) return;
  colorNow = i;
  const c = COLORIS[i];
  fronts.forEach(f => (f.material = c.m));
  hinges.forEach(h => (h.userData.arm.material = c.mb));
  lensMat.uniforms.uTint.value.set(...c.tint);
}
setColor(3);

/* ---------------- Mise en page et défilement ---------------- */
let VW = 1, VH = 1, S0 = 1, SD = 1, CY = -.2;
const piste = document.getElementById('piste');
const U_END = 13.6;
function layout(full = true) {
  const w = innerWidth, h = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, mobile() ? 2 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const db = renderer.getDrawingBufferSize(new THREE.Vector2());
  shared.uRes.value.copy(db);
  VH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  VW = VH * camera.aspect;
  const frac = w < 820 ? .9 : .5;
  CY = w < 820 ? -.08 : -.2;
  S0 = Math.min(frac * VW / 1.42, .62 * VH / .56);        // la face mesure ~1,42 unité
  SD = Math.min(.84 * VW / .56, .9 * VH / .46);           // un verre remplit l'écran
  if (!full) return;
  layout.h = h;
  if (!STILL) piste.style.height = Math.round((U_END + 1) * h) + 'px';
  buildTextures();
}

// Poses : x, y en fractions d'écran, rotations en radians, échelle relative
const P = (x, y, rx, ry, rz, s, fold = 0, m) => ({ x, y, rx, ry, rz, s, fold, m });
const AT = P(.15, .03, .2, -.62, -.1, .74, 0, { x: 0, y: .17, s: .66 });
const KEYS = [
  [0.0, P(0, -.01, .07, -.1, 0, 1)],
  [1.45, P(0, -.01, .07, -.1, 0, 1)],
  [2.35, P(0, .0, .16, -.42, .0, .9)],
  [5.95, P(0, .0, .16, -.42, .0, .9)],
  [6.85, P(0, 0, 0, 0, 0, 'D')],
  [8.15, P(0, 0, 0, 0, 0, 'D')],
  [8.95, P(0, -.01, .05, 0, 0, 1)],
  [9.9, P(0, -.01, .05, 0, 0, 1)],
  [10.7, AT],
  [11.4, AT],
  [12.05, P(0, .14, .12, 0, 0, 'F')],
  [12.15, P(0, .14, .12, 0, 0, 'F')],
  [12.6, P(0, .14, .12, 0, 0, 'F', 1)],
  [13.15, P(0, 'IN', -1.5708, 0, 0, 'F', 1)],
  [13.6, P(0, 'IN', -1.5708, 0, 0, 'F', 1)],
];
const SF = () => S0 * (innerWidth < 820 ? .78 : .86);
function poseAt(u) {
  let i = 0;
  while (i < KEYS.length - 1 && u > KEYS[i + 1][0]) i++;
  let [ua, a] = KEYS[i], [ub, b] = KEYS[Math.min(i + 1, KEYS.length - 1)];
  if (mobile()) { if (a.m) a = { ...a, ...a.m }; if (b.m) b = { ...b, ...b.m }; }
  const t = ub > ua ? ease(ramp(u, ua, ub)) : 0;
  const S = v => (v === 'D' ? SD : v === 'F' ? SF() : v * S0);
  const Y = v => (v === 'IN' ? CY + 4 * SF() * .01 / VH : v);
  const out = {};
  for (const k of ['x', 'rx', 'ry', 'rz', 'fold']) out[k] = lerp(a[k], b[k], t);
  out.y = lerp(Y(a.y), Y(b.y), t);
  out.s = lerp(S(a.s), S(b.s), t);
  // plongée dans le verre gauche : on le garde centré
  const dA = a.s === 'D' ? 1 : 0, dB = b.s === 'D' ? 1 : 0;
  out.dive = lerp(dA, dB, t);
  return out;
}
// un tour complet à chaque changement de coloris (l'écaille ouvre et ferme la collection)
const SPINS = [2.2, 3.2, 4.2, 5.2];
const SEQ = [3, 0, 1, 2, 3];
function spinAt(u) {
  let turn = 0, col = 3;
  SPINS.forEach((c, k) => {
    const p = ramp(u, c - .32, c + .32);
    turn += ease(p);
    if (p > .25) col = SEQ[k + 1];
  });
  return { turn, col };
}
// décors : [début du fondu, fin, de, vers]
const FADES = [
  [1.75, 2.3, 'hero', 'mot0'],
  [3.0, 3.4, 'mot0', 'mot1'],
  [4.0, 4.4, 'mot1', 'mot2'],
  [5.0, 5.4, 'mot2', 'mot3'],
  [6.05, 6.6, 'mot3', 'crique0'],
  [7.35, 7.7, 'crique0', 'crique1'],
  [8.2, 8.6, 'crique1', 'plage'],
  [10.0, 10.4, 'plage', 'atelier'],
  [11.45, 11.9, 'atelier', 'fin'],
];
function decorAt(u) {
  let A = 'hero', B = 'hero', m = 0;
  for (const [a, b, from, to] of FADES) {
    if (u < a) break;
    if (u <= b) { A = from; B = to; m = smooth(ramp(u, a, b)); break; }
    A = B = to; m = 0;
  }
  return [A, B, m];
}
function blurAt(u, intro) {
  const k = [[0, 1], [6.3, 1], [6.8, .85], [8.2, .85], [8.7, .8], [11.4, .8], [11.9, 1], [99, 1]];
  let i = 0; while (u > k[i + 1][0]) i++;
  return lerp(k[i][1], k[i + 1][1], smooth(ramp(u, k[i][0], k[i + 1][0]))) * intro;
}

/* ---------------- Calques HTML ---------------- */
const layers = [...document.querySelectorAll('.calque')].map(el => ({ el, r: el.dataset.r.split(',').map(Number) }));
const dots = [...document.querySelectorAll('.points button')];
const cNum = document.getElementById('c-num'), cNom = document.getElementById('c-nom'), cDesc = document.getElementById('c-desc'), vNum = document.getElementById('v-num');
let shownCol = 0;
function updateDom(u) {
  for (const L of layers) {
    const [a, b, c, d] = L.r;
    const o = Math.min(ramp(u, a, b), 1 - ramp(u, c, d));
    L.el.style.opacity = o.toFixed(3);
    L.el.style.transform = `translateY(${((1 - o) * (u < (b + c) / 2 ? 16 : -16)).toFixed(1)}px)`;
    L.el.classList.toggle('actif', o > .5);
    L.el.style.visibility = o < .002 ? 'hidden' : 'visible';
  }
  const ci = clamp(Math.round(u - 2.7), 0, 3);
  if (ci !== shownCol) {
    shownCol = ci;
    cNum.textContent = '0' + (ci + 1); cNom.textContent = COLORIS[ci].nom; cDesc.textContent = COLORIS[ci].desc;
  }
  vNum.textContent = u > 7.55 ? '02' : '01';
  const marks = [0, 2.05, 6.55, 8.55, 10.35, 11.7];
  let on = 0; marks.forEach((m, i) => { if (u >= m) on = i; });
  dots.forEach((d, i) => d.classList.toggle('on', i === on));
  document.body.classList.toggle('clair', u > 8.45 && u < 11.65);
}

/* ---------------- Défilement ---------------- */
let lenis = null;
if (!STILL && matchMedia('(pointer:fine)').matches && innerWidth >= 820 && window.Lenis) {
  lenis = new window.Lenis({ duration: 1.15, easing: t => 1 - Math.pow(1 - t, 4), smoothWheel: true });
}
const goTo = u => {
  const y = u * (layout.h || innerHeight);
  if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: 'smooth' });
};
document.querySelectorAll('[data-u]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); goTo(+el.dataset.u); }));
document.getElementById('c-prec').addEventListener('click', () => goTo(2.7 + Math.max(0, shownCol - 1)));
document.getElementById('c-suiv').addEventListener('click', () => goTo(2.7 + Math.min(3, shownCol + 1)));

let mx = 0, my = 0, smx = 0, smy = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });

/* ---------------- Boucle ---------------- */
let uS = scrollY / innerHeight, last = performance.now(), t0 = null, running = true;
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(frame); } });

function frame(now) {
  if (!running) return;
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (t0 === null) t0 = now;
  if (lenis) lenis.raf(now);
  const target = STILL ? +STILL : scrollY / (layout.h || innerHeight);
  uS = STILL ? target : lerp(uS, target, 1 - Math.pow(.0008, dt));
  const u = uS;
  const intro = STILL ? 1 : ease(clamp((now - t0) / 1900, 0, 1));
  smx = lerp(smx, mx, 1 - Math.pow(.02, dt)); smy = lerp(smy, my, 1 - Math.pow(.02, dt));

  const p = poseAt(u), sp = spinAt(u);
  setColor(sp.col);
  const time = now / 1000, idle = STILL ? 0 : (1 - p.dive) * (1 - ramp(u, 11.9, 12.4));
  // arrivée : les lunettes viennent d'en haut à droite en tournant
  const ix = (1 - intro) * .55 * VW, iy = (1 - intro) * .5 * VH;
  const s = p.s * 0.01 * (.6 + .4 * intro);
  glasses.scale.setScalar(s);
  glasses.position.set(p.x * VW + ix + p.dive * CX * s, p.y * VH + iy + p.dive * 2 * s, 0);
  tilt.rotation.set(
    p.rx + (1 - intro) * .5 + idle * (Math.sin(time * .6) * .025 + smy * .12),
    p.ry - (1 - intro) * 1.4 + sp.turn * Math.PI * 2 + idle * (Math.sin(time * .45) * .05 + smx * .22),
    p.rz + (1 - intro) * -.3,
  );
  hinges.forEach(h => {
    const sd = h.userData.sd;
    h.rotation.y = sd * p.fold * 1.47;
    h.position.y = sd > 0 ? p.fold * 1.6 : 0;           // une branche passe au-dessus de l'autre
  });

  // étui : monte, attend ouvert, se referme
  etui.visible = u > 11.5;
  if (etui.visible) {
    const sc = SF() * .01;
    etui.scale.setScalar(sc);
    etui.position.set(0, (CY - (1 - ease(ramp(u, 11.6, 12.3))) * .9) * VH, 0);
    etui.rotation.set(.12, idle * smx * .1, 0);
    etuiMesh.position.set(0, -CH * .25, 0);
    lidPivot.rotation.x = -1.9 * (1 - ease(ramp(u, 13.05, 13.5)));
  }
  // ombre posée sur les décors clairs
  const light = smooth(ramp(u, 8.3, 8.8)) * (1 - smooth(ramp(u, 11.4, 11.8)));
  if (light > 0) {
    const v = glasses.position.clone().add(new THREE.Vector3(0, -50 * s, 0)).project(camera);
    bg.material.uniforms.uSh.value.set(v.x * .5 + .5, v.y * .5 + .5, 85 * s / VW, .3 * light);
  } else bg.material.uniforms.uSh.value.w = 0;

  const [ta, tb, m] = decorAt(u);
  shared.tA.value = TEX[ta]; shared.tB.value = TEX[tb]; shared.uMix.value = m;
  bg.material.uniforms.uBlur.value = blurAt(u, intro);
  lensMat.uniforms.uLocal.value = 1 - smooth(ramp(u, 6.0, 6.6)) * (1 - smooth(ramp(u, 8.15, 8.6)));
  lensMat.uniforms.uAsp.value = TW / TH;
  if (!STILL) updateDom(u);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

(async () => {
  await Promise.all([document.fonts.load('900 100px Figtree'), document.fonts.load('700 100px Figtree'), document.fonts.load('500 100px Figtree'), document.fonts.load('italic 400 100px "Instrument Serif"')]).catch(() => {});
  [IMG.crique, IMG.plage] = await Promise.all([loadImg('img/crique.webp'), loadImg('img/plage.webp')]);
  etui.userData.draw(); etui.userData.tex.needsUpdate = true;
  scene.environmentIntensity = 1.6;
  layout();
  renderer.compile(scene, camera);
  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    const w0 = layout.w;
    rt = setTimeout(() => { const full = !mobile() || innerWidth !== w0; layout(full); layout.w = innerWidth; }, 150);
  });
  layout.w = innerWidth;
  document.documentElement.classList.add('pret');
  requestAnimationFrame(frame);
})();
