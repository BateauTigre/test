// Matières : textures générées une seule fois au chargement (bruit, veines, tissage)
// + textures photo (parquet, herbe). Tout est en PBR (MeshStandard / MeshPhysical).
import * as THREE from 'three';

/* ---------- bruit ---------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function makeNoise(seed = 1) {
  const r = rng(seed), p = new Uint8Array(512), g = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; g[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const f = (t) => t * t * (3 - 2 * t);
  // bruit de valeur périodique (période = per) pour des textures qui se répètent sans couture
  return function n(x, y, per = 256) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const x0 = ((xi % per) + per) % per, y0 = ((yi % per) + per) % per;
    const x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
    const a = g[p[p[x0 & 255] + (y0 & 255)]], b = g[p[p[x1 & 255] + (y0 & 255)]];
    const c = g[p[p[x0 & 255] + (y1 & 255)]], d = g[p[p[x1 & 255] + (y1 & 255)]];
    const u = f(xf), v = f(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
function fbm(n, x, y, oct, per) {
  let s = 0, a = 0.5, t = 0, f = 1;
  for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, per * f); t += a; a *= 0.5; f *= 2; }
  return s / t;
}

function canvasTex(w, h, fill, { srgb = true, repeat = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); const img = ctx.createImageData(w, h);
  fill(img.data, w, h);
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// carte de normales à partir d'une hauteur
function normalFromHeight(H, w, h, strength) {
  return canvasTex(w, h, (d) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = H[y * w + ((x - 1 + w) % w)], r = H[y * w + ((x + 1) % w)];
      const u = H[((y - 1 + h) % h) * w + x], dn = H[((y + 1) % h) * w + x];
      let nx = (l - r) * strength, ny = (dn - u) * strength, nz = 1;
      const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const i = (y * w + x) * 4;
      d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }, { srgb: false });
}

/* ---------- textures générées ---------- */
export function makeTextures() {
  const N = makeNoise(7), N2 = makeNoise(31);
  const T = {};

  // plâtre peint : légère variation de teinte à grande échelle
  {
    const w = 256, H = new Float32Array(w * w);
    T.plaster = canvasTex(w, w, (d) => {
      for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
        const v = fbm(N, x / 32, y / 32, 4, 8), i = (y * w + x) * 4;
        const k = 0.965 + v * 0.05; H[y * w + x] = fbm(N2, x / 4, y / 4, 2, 64);
        d[i] = d[i + 1] = d[i + 2] = 255 * k; d[i + 3] = 255;
      }
    });
    T.plasterN = normalFromHeight(H, w, w, 0.35);
  }

  // marbre blanc veiné (plan de travail, îlot)
  T.marble = canvasTex(1024, 1024, (d, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const t = fbm(N, u * 6, v * 6, 6, 6);
      const t2 = fbm(N2, u * 12, v * 12, 5, 12);
      let vein = Math.abs(Math.sin((u * 3 + v * 1.4 + t * 2.6) * Math.PI * 2));
      vein = Math.pow(1 - vein, 14) * 0.55 + Math.pow(1 - Math.abs(Math.sin((u * 7 - v * 2 + t2 * 3) * Math.PI)), 30) * 0.25;
      const base = 0.93 + (t2 - 0.5) * 0.05;
      const i = (y * w + x) * 4;
      d[i] = 255 * (base - vein * 0.55); d[i + 1] = 255 * (base - vein * 0.55); d[i + 2] = 255 * (base - vein * 0.5 + 0.01); d[i + 3] = 255;
    }
  });

  // travertin (table basse)
  T.travertine = canvasTex(512, 512, (d, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const band = fbm(N, u * 2, v * 22, 5, 2) , pit = fbm(N2, u * 40, v * 40, 2, 40);
      let k = 0.86 + (band - 0.5) * 0.12 - (pit > 0.72 ? (pit - 0.72) * 1.2 : 0);
      const i = (y * w + x) * 4;
      d[i] = 255 * k; d[i + 1] = 255 * k * 0.94; d[i + 2] = 255 * k * 0.84; d[i + 3] = 255;
    }
  });

  // fil du bois de chêne pour les meubles (le fil suit l'axe U)
  {
    const w = 1024, h = 512, H = new Float32Array(w * h);
    T.oak = canvasTex(w, h, (d) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = x / w, v = y / h;
        const warp = fbm(N, u * 2, v * 3, 4, 2);
        const ring = Math.abs(Math.sin((v * 34 + warp * 1.2) * Math.PI));
        const fine = fbm(N2, u * 3, v * 220, 3, 3);
        const k = 0.8 + Math.pow(ring, 0.6) * 0.06 + (fine - 0.5) * 0.16;
        H[y * w + x] = fine * 0.6 + ring * 0.4;
        const i = (y * w + x) * 4;
        d[i] = 255 * Math.min(1, k * 0.86); d[i + 1] = 255 * k * 0.68; d[i + 2] = 255 * k * 0.49; d[i + 3] = 255;
      }
    });
    T.oakN = normalFromHeight(H, w, h, 0.9);
  }

  // tissage (lin, laine, bouclé) : hauteur + couleur neutre, la teinte vient du matériau
  function weave(size, freq, fuzz, seed) {
    const Nw = makeNoise(seed), w = size, H = new Float32Array(w * w);
    const map = canvasTex(w, w, (d) => {
      for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
        const u = x / w, v = y / w;
        const a = Math.sin(u * freq * Math.PI * 2), b = Math.sin(v * freq * Math.PI * 2);
        const cell = (Math.floor(u * freq * 2) + Math.floor(v * freq * 2)) & 1;
        const yarn = cell ? Math.abs(a) : Math.abs(b);
        const n = fbm(Nw, u * 32, v * 32, 3, 32);
        const hgt = yarn * (1 - fuzz) + n * fuzz;
        H[y * w + x] = hgt;
        const k = 0.84 + hgt * 0.16 + (fbm(Nw, u * 4, v * 4, 3, 4) - 0.5) * 0.06;
        const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255 * k; d[i + 3] = 255;
      }
    });
    return { map, normal: normalFromHeight(H, w, w, 2.2) };
  }
  T.linen = weave(256, 24, 0.35, 3);
  T.wool = weave(256, 16, 0.7, 5);
  T.boucle = weave(256, 10, 0.85, 9);

  // jute (tapis d'entrée)
  T.jute = weave(256, 12, 0.25, 13);

  // carreaux de pierre 60 x 60 (entrée) : la texture couvre 1,2 m (2 x 2 carreaux)
  {
    const w = 1024, R = new Float32Array(w * w);
    T.stone = canvasTex(w, w, (d) => {
      const shade = [0.0, 0.035, -0.03, 0.02];
      for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
        const tx = Math.floor(x / (w / 2)), ty = Math.floor(y / (w / 2));
        const lx = (x % (w / 2)) / (w / 2), ly = (y % (w / 2)) / (w / 2);
        const grout = Math.min(lx, 1 - lx, ly, 1 - ly) < 0.004;
        const n = fbm(N, x / 64, y / 64, 5, 16), n2 = fbm(N2, x / 6, y / 6, 2, 171);
        let k = 0.8 + shade[tx + ty * 2] + (n - 0.5) * 0.1 + (n2 - 0.5) * 0.05;
        if (grout) k = 0.62;
        R[y * w + x] = grout ? 1 : 0;
        const i = (y * w + x) * 4;
        d[i] = 255 * k; d[i + 1] = 255 * k * 0.97; d[i + 2] = 255 * k * 0.92; d[i + 3] = 255;
      }
    });
  }

  // enduit de façade
  T.render = canvasTex(512, 512, (d, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = fbm(N, x / 48, y / 48, 5, 10.666), n2 = fbm(N2, x / 3, y / 3, 2, 170.66);
      const k = 0.93 + (n - 0.5) * 0.06 + (n2 - 0.5) * 0.06;
      const i = (y * w + x) * 4; d[i] = 255 * k; d[i + 1] = 255 * k * 0.985; d[i + 2] = 255 * k * 0.955; d[i + 3] = 255;
    }
  });

  // dalles du chemin
  T.paver = canvasTex(512, 512, (d, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = fbm(N, x / 20, y / 20, 5, 25.6), n2 = fbm(N2, x / 2, y / 2, 2, 256);
      const k = 0.62 + (n - 0.5) * 0.14 + (n2 - 0.5) * 0.08;
      const i = (y * w + x) * 4; d[i] = 255 * k; d[i + 1] = 255 * k * 0.98; d[i + 2] = 255 * k * 0.94; d[i + 3] = 255;
    }
  });

  // dégradé radial pour fondre la pelouse dans le paysage
  T.fade = canvasTex(256, 256, (d, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const r = Math.hypot(x / w - 0.5, y / h - 0.5) * 2;
      const a = 1 - Math.min(1, Math.max(0, (r - 0.3) / 0.7));
      const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255 * a * a * (3 - 2 * a); d[i + 3] = 255;
    }
  }, { srgb: false, repeat: false });

  return T;
}

/* ---------- jeu de matériaux ---------- */
export function makeMaterials(T, photo) {
  const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
  const M = {};

  M.wall = new THREE.MeshStandardMaterial({ color: 0xf1ece4, map: T.plaster, normalMap: T.plasterN, normalScale: new THREE.Vector2(0.15, 0.15), roughness: 0.93 });
  M.wallWarm = new THREE.MeshStandardMaterial({ color: 0xe3d6c4, map: T.plaster, normalMap: T.plasterN, normalScale: new THREE.Vector2(0.15, 0.15), roughness: 0.94 });
  M.ceiling = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.96 });
  M.render = new THREE.MeshStandardMaterial({ color: 0xf5ebde, map: T.render, roughness: 0.95 });
  M.plinth = new THREE.MeshStandardMaterial({ color: 0xece6dc, roughness: 0.6 });

  // parquet chêne clair (texture photo), légère cire
  M.floor = new THREE.MeshPhysicalMaterial({
    map: photo.oak, roughnessMap: photo.oakR, bumpMap: photo.oakB, bumpScale: 0.6,
    roughness: 0.72, clearcoat: 0.18, clearcoatRoughness: 0.38, color: 0xf3e8da,
  });
  M.stoneFloor = new THREE.MeshPhysicalMaterial({ map: T.stone, roughness: 0.55, clearcoat: 0.1, clearcoatRoughness: 0.5, color: 0xe8e2d8 });

  M.oak = new THREE.MeshPhysicalMaterial({ map: T.oak, normalMap: T.oakN, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.45, color: 0xffffff });
  M.oakDark = new THREE.MeshPhysicalMaterial({ map: T.oak, normalMap: T.oakN, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, color: 0x6e5848 });
  M.cladding = new THREE.MeshStandardMaterial({ map: rep(photo.oak, 1, 1), roughness: 0.85, color: 0x9a7b62 });

  M.marble = new THREE.MeshPhysicalMaterial({ map: T.marble, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.12 });
  M.travertine = new THREE.MeshPhysicalMaterial({ map: T.travertine, roughness: 0.45, clearcoat: 0.2, clearcoatRoughness: 0.3, color: 0xf0e4d2 });

  M.lacquer = new THREE.MeshPhysicalMaterial({ color: 0xe9e3d9, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.25 }); // façades cuisine
  M.lacquerSage = new THREE.MeshPhysicalMaterial({ color: 0x9aa58a, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  M.brass = new THREE.MeshStandardMaterial({ color: 0xc9a36a, metalness: 1, roughness: 0.28 });
  M.blackMetal = new THREE.MeshStandardMaterial({ color: 0x1d1c1b, metalness: 0.85, roughness: 0.42 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0xbfc1c2, metalness: 1, roughness: 0.22 });
  M.blackGlass = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 });
  M.frame = new THREE.MeshStandardMaterial({ color: 0x2b2a28, metalness: 0.6, roughness: 0.45 }); // menuiseries alu
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.1, envMapIntensity: 1.2, depthWrite: false });
  M.mirror = new THREE.MeshStandardMaterial({ color: 0xe6e8e8, metalness: 1, roughness: 0.02 });
  M.ceramic = new THREE.MeshPhysicalMaterial({ color: 0xe6dccd, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  M.ceramicDark = new THREE.MeshPhysicalMaterial({ color: 0x4a4038, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  M.paper = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0 });

  const fabric = (color, w, sx, sy, sheen = 0xffffff, sr = 0.6) => new THREE.MeshPhysicalMaterial({
    color, map: rep(w.map, sx, sy), normalMap: rep(w.normal, sx, sy), normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: sr,
  });
  M.linenWhite = fabric(0xf2eee6, T.linen, 6, 6, 0xffffff, 0.5);
  M.linenSand = fabric(0xd9c7ab, T.linen, 6, 6, 0xf3e6d0, 0.5);
  M.linenSage = fabric(0xa3ad94, T.linen, 6, 6, 0xdfe6d3, 0.5);
  M.boucle = fabric(0xeee8dc, T.boucle, 4, 4, 0xffffff, 0.8);
  M.woolRug = fabric(0xddd3c3, T.wool, 10, 10, 0xffffff, 0.9);
  M.woolRugDark = fabric(0x8e8273, T.wool, 10, 10, 0xd6cbbb, 0.9);
  M.jute = fabric(0xb89c74, T.jute, 5, 3, 0xe2cfae, 0.7);
  M.leather = new THREE.MeshPhysicalMaterial({ color: 0x6b4a33, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5, normalMap: rep(T.wool.normal, 4, 4), normalScale: new THREE.Vector2(0.15, 0.15) });

  M.grass = new THREE.MeshStandardMaterial({ map: rep(photo.grass, 24, 24), color: 0xc9c49a, roughness: 1, alphaMap: T.fade, transparent: true, depthWrite: true });
  M.paver = new THREE.MeshStandardMaterial({ map: T.paver, roughness: 0.85 });
  M.soil = new THREE.MeshStandardMaterial({ color: 0x3b2f25, roughness: 1 });
  M.leaf = new THREE.MeshStandardMaterial({ color: 0x4f5e3c, roughness: 0.7, side: THREE.DoubleSide });

  M.screenOff = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  M.emitWarm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd7a8, emissiveIntensity: 6 });
  M.emitDown = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0dc, emissiveIntensity: 9 });
  M.books = [0xb7a58a, 0x7d6a55, 0xd6cdbd, 0x5a6352, 0xa1876b, 0xe3dccf, 0x8d7f6d].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  M.T = T;
  return M;
}

export { makeNoise, fbm };
