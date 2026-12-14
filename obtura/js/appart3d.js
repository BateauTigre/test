/* Services, premier écran : notre appart en 3D, vu de dessus en coin comme une maquette (12/2026)
   Une pièce ouverte : mur de briques avec grande verrière et voilages orange, mezzanine en béton avec transats,
   bureau (le logo Obtura à l'écran), canapé vert, tapis rouille, table en verre, chevalet, plantes.
   La lumière du soleil entre par la verrière. La pièce pivote un peu avec la souris (ou toute seule sur téléphone).
   Les ombres sont calculées une seule fois ; on ne redessine que quand la caméra bouge. */
import * as THREE from '../vendor/three/three.module.min.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';

const LOGO = 'M44.05,60.02C45.91,59.69 48.38,58.56 51.04,56.82C56.51,53.24 59.91,49.03 61.37,44.05C62.34,40.72 62.28,37.30 61.20,34.38C59.76,30.49 56.86,27.94 52.92,27.11C52.43,27.01 51.94,26.98 50.80,26.98C49.51,26.98 49.20,27.00 48.53,27.15C45.71,27.78 42.74,29.64 40.41,32.24C39.41,33.36 38.41,34.71 36.57,37.47C33.80,41.62 32.93,42.77 31.30,44.40C30.72,44.98 29.95,45.67 29.59,45.94C27.92,47.18 25.94,48.04 23.85,48.44C22.80,48.63 20.15,48.61 19.17,48.39C17.00,47.91 15.41,47.05 14.04,45.63C12.81,44.36 12.07,42.98 11.66,41.23C11.53,40.65 11.50,40.30 11.50,39.26C11.50,37.31 11.80,36.11 12.76,34.20C13.31,33.09 13.87,32.24 14.67,31.27C15.22,30.61 16.62,29.24 17.37,28.62C21.22,25.43 26.52,23.44 32.17,23.06C34.43,22.91 36.33,23.10 39.30,23.77C40.09,23.95 41.01,24.14 41.34,24.19C42.13,24.31 43.68,24.31 44.28,24.19C46.64,23.75 48.40,22.31 49.39,20.03C49.79,19.10 49.95,18.39 49.99,17.26C50.08,15.09 49.52,13.26 48.17,11.23C47.51,10.24 46.06,8.73 45.03,7.95C42.30,5.90 38.86,4.57 34.94,4.04C33.58,3.85 30.19,3.85 28.87,4.04C25.86,4.46 23.29,5.24 20.80,6.51C13.66,10.12 7.60,17.46 4.12,26.70C2.22,31.74 1.57,36.83 2.29,41.05C2.95,44.85 4.64,48.53 7.24,51.80C7.85,52.57 9.79,54.49 10.56,55.09C12.55,56.63 14.51,57.58 16.67,58.07C17.36,58.22 17.63,58.24 19.12,58.24C20.94,58.23 21.48,58.16 22.85,57.76C25.76,56.90 28.25,55.21 30.58,52.51C31.69,51.22 32.58,49.92 34.24,47.19C35.17,45.66 36.54,43.55 37.12,42.77C37.76,41.90 38.86,40.72 39.52,40.18C41.67,38.43 44.18,38.23 45.73,39.68C47.12,40.97 47.31,43.13 46.23,45.36C45.60,46.64 45.10,47.26 42.83,49.53C40.74,51.63 39.93,52.56 39.31,53.64C38.48,55.07 38.21,56.45 38.54,57.62C39.10,59.65 41.14,60.53 44.05,60.02Z';

export function start(host) {
  const cv = document.createElement('canvas');
  let gl;
  try { gl = cv.getContext('webgl2', { antialias: true, alpha: true }) || cv.getContext('webgl', { antialias: true, alpha: true }); } catch (e) { gl = null; }
  if (!gl) return null;
  cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
  const R = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: true, alpha: true });
  R.setClearColor(0x000000, 0);
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .98;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .3;
  const g = new THREE.Group(); scene.add(g);
  const PI = Math.PI, rnd = mulberry(7);

  /* ---------- textures dessinées ---------- */
  const aniso = R.capabilities.getMaxAnisotropy();
  function tex(w, h, draw, rx = 1, ry = 1, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, aniso);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
  }
  const speck = (x, w, h, n, cols, smin, smax) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; const s = smin + rnd() * (smax - smin); x.globalAlpha = .35 + rnd() * .65; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, s, s * (.5 + rnd() * .5), rnd() * PI, 0, PI * 2); x.fill(); } x.globalAlpha = 1; };
  const grainy = (x, w, h, base, amp, n = 9000) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = (rnd() - .5) * amp; x.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } };
  // sol : béton ciré avec un peu de terrazzo
  const floorT = tex(1024, 1024, (x, w, h) => { grainy(x, w, h, '#7C7168', .18, 26000); speck(x, w, h, 900, ['#6A6058', '#A79E94', '#5C534C', '#B7AEA3'], 1, 4); const gr = x.createRadialGradient(w * .4, h * .3, 50, w * .5, h * .5, w * .8); gr.addColorStop(0, 'rgba(255,240,225,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.08)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }, 2.4, 1.8);
  const concT = tex(512, 512, (x, w, h) => { grainy(x, w, h, '#C9A994', .14, 12000); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(120,80,60,${.02 + rnd() * .05})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 80, 10 + rnd() * 40, rnd() * PI, 0, PI * 2); x.fill(); } speck(x, w, h, 260, ['#A98872', '#E0C6B4'], .6, 1.8); });
  const pillarT = tex(256, 1024, (x, w, h) => { grainy(x, w, h, '#9E9289', .18, 9000); speck(x, w, h, 200, ['#7E736B', '#B9AFA6'], .6, 2); });
  function brickT(wm, hm) {
    const t = tex(1024, 1024, (x, w, h) => {
      x.fillStyle = '#D8C6B6'; x.fillRect(0, 0, w, h);
      const rows = 16, cols = 5, bh = h / rows, bw = w / cols;
      for (let r = 0; r < rows; r++) for (let c = -1; c < cols; c++) {
        const ox = (r % 2) * bw / 2, hue = 12 + rnd() * 10, l = 42 + rnd() * 14, s = 38 + rnd() * 14;
        x.fillStyle = `hsl(${hue},${s}%,${l}%)`; const X = c * bw + ox + 3, Y = r * bh + 3; x.fillRect(X, Y, bw - 6, bh - 6);
        for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${rnd() > .5 ? '255,230,210' : '60,25,15'},${rnd() * .12})`; x.fillRect(X + rnd() * (bw - 8), Y + rnd() * (bh - 8), 2 + rnd() * 8, 1 + rnd() * 3); }
      }
    }, wm / 2.4, hm / 2.4);
    return t;
  }
  const tilesT = tex(256, 256, (x, w, h) => { x.fillStyle = '#E8ECF4'; x.fillRect(0, 0, w, h); const n = 6, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = `hsl(228,${62 + rnd() * 10}%,${40 + rnd() * 6}%)`; x.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); } });
  const stripeT = tex(256, 256, (x, w, h) => { const n = 7; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#A3442E' : '#3846A8'; x.fillRect(i * w / n, 0, w / n + 1, h); } for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(rnd() * w, 0, 1.5, h); } });
  const checkT = tex(256, 256, (x, w, h) => { const n = 8, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? '#F2EEE6' : '#1E1B19'; x.fillRect(i * s, j * s, s, s); } });
  const screenT = tex(640, 400, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#F7F3EE'); gr.addColorStop(1, '#ECE5DD'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.save(); x.translate(w / 2 - 92, h / 2 - 96); x.scale(2.9, 2.9); x.fillStyle = '#212121'; x.fill(new Path2D(LOGO)); x.restore();
    x.fillStyle = '#212121'; x.font = '600 26px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('OBTURA', w / 2, h - 56);
  });
  const holesT = tex(1024, 320, (x, w, h) => {
    x.fillStyle = '#F1EEEA'; x.fillRect(0, 0, w, h);
    const ov = [[90, 100, 60, 70], [90, 230, 60, 55], [230, 160, 70, 125], [380, 95, 55, 65], [380, 225, 55, 60], [520, 160, 70, 125], [665, 100, 60, 70], [665, 230, 60, 55], [810, 160, 70, 125], [945, 160, 48, 110]];
    for (const [cx, cy, rx, ry] of ov) { const gr = x.createRadialGradient(cx - rx * .2, cy - ry * .3, 4, cx, cy, Math.max(rx, ry)); gr.addColorStop(0, '#B9B3AC'); gr.addColorStop(.8, '#9A948D'); gr.addColorStop(1, '#D9D4CE'); x.fillStyle = gr; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, PI * 2); x.fill(); }
    x.fillStyle = '#C8402E'; x.beginPath(); x.ellipse(230, 200, 52, 40, 0, 0, PI * 2); x.fill(); x.fillStyle = '#2E8A55'; x.beginPath(); x.ellipse(810, 215, 52, 46, 0, 0, PI * 2); x.fill();
  });
  // tableaux (dessins simples et originaux)
  const paint = {
    tulipe: (x, w, h, c) => { x.fillStyle = '#F6F0EA'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4F7A44'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, h * .92); x.quadraticCurveTo(w * .45, h * .6, w / 2, h * .38); x.stroke(); x.fillStyle = '#5E8C4E'; x.beginPath(); x.ellipse(w * .38, h * .7, 12, 40, -.5, 0, PI * 2); x.fill(); x.fillStyle = c; x.beginPath(); x.moveTo(w * .35, h * .2); x.lineTo(w * .42, h * .34); x.lineTo(w / 2, h * .18); x.lineTo(w * .58, h * .34); x.lineTo(w * .65, h * .2); x.quadraticCurveTo(w * .7, h * .42, w / 2, h * .44); x.quadraticCurveTo(w * .3, h * .42, w * .35, h * .2); x.fill(); },
    herbe: (x, w, h) => { x.fillStyle = '#F3EEE4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4D7A3E'; x.lineWidth = 5; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(w * (.4 + i * .03), h * .92); x.quadraticCurveTo(w * (.3 + i * .07), h * .5, w * (.2 + i * .1), h * (.15 + (i % 3) * .08)); x.stroke(); } },
    branche: (x, w, h) => { x.fillStyle = '#EFE4D4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4A3226'; x.lineWidth = 4; x.beginPath(); x.moveTo(w * .2, h * .9); x.bezierCurveTo(w * .5, h * .6, w * .3, h * .4, w * .7, h * .15); x.moveTo(w * .42, h * .58); x.lineTo(w * .72, h * .5); x.stroke(); x.fillStyle = '#C8483C'; for (let i = 0; i < 26; i++) { x.globalAlpha = .7; x.beginPath(); x.arc(w * (.3 + rnd() * .5), h * (.15 + rnd() * .55), 4 + rnd() * 7, 0, PI * 2); x.fill(); } x.globalAlpha = 1; },
    dragon: (x, w, h) => { x.fillStyle = '#F5F1EA'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3B4FA8'; x.lineWidth = 6; x.beginPath(); x.moveTo(w * .15, h * .7); x.bezierCurveTo(w * .4, h * .2, w * .6, h * .9, w * .85, h * .35); x.stroke(); x.fillStyle = '#E2A33A'; x.beginPath(); x.arc(w * .7, h * .3, 14, 0, PI * 2); x.fill(); },
    planche: (x, w, h) => { x.fillStyle = '#F7F4EF'; x.fillRect(0, 0, w, h); const cs = ['#6C93B8', '#D9B276', '#7A9C6A', '#C45C44', '#2B3A6B', '#E5D2B0']; for (let i = 0; i < 6; i++) { x.fillStyle = cs[i]; x.fillRect(w * (.08 + (i % 2) * .46), h * (.06 + Math.floor(i / 2) * .31), w * .38, h * .24); } x.fillStyle = '#212121'; x.fillRect(w * .54, h * .72, w * .3, 10); },
    portrait: (x, w, h) => { x.fillStyle = '#E8DCC8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3A2C22'; x.lineWidth = 4; x.beginPath(); x.ellipse(w / 2, h * .45, w * .22, h * .26, 0, 0, PI * 2); x.stroke(); for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(w * (.25 + rnd() * .5), h * .2); x.quadraticCurveTo(w * (.1 + rnd() * .8), h * .5, w * (.2 + rnd() * .6), h * .85); x.stroke(); } },
    couchant: (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#E8A35A'); gr.addColorStop(.55, '#C7552E'); gr.addColorStop(1, '#4A2418'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#5B2A1A'; x.beginPath(); x.moveTo(0, h * .7); x.quadraticCurveTo(w * .5, h * .5, w, h * .72); x.lineTo(w, h); x.lineTo(0, h); x.fill(); },
    vague: (x, w, h) => { x.fillStyle = '#2E5C6E'; x.fillRect(0, 0, w, h); x.strokeStyle = '#DDEBEA'; x.lineWidth = 7; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0, h * (.3 + i * .14)); x.bezierCurveTo(w * .3, h * (.1 + i * .14), w * .6, h * (.5 + i * .1), w, h * (.25 + i * .14)); x.stroke(); } },
    paysage: (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5E9BD8'); gr.addColorStop(.5, '#BFDDF2'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#FFFFFF'; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(w * (.2 + i * .2), h * (.18 + (i % 2) * .08), 40, 14, 0, 0, PI * 2); x.fill(); } x.fillStyle = '#6FA84C'; x.beginPath(); x.moveTo(0, h * .62); x.quadraticCurveTo(w * .3, h * .45, w * .6, h * .6); x.quadraticCurveTo(w * .8, h * .7, w, h * .55); x.lineTo(w, h); x.lineTo(0, h); x.fill(); x.fillStyle = '#3F7A35'; x.beginPath(); x.moveTo(0, h * .8); x.quadraticCurveTo(w * .5, h * .62, w, h * .82); x.lineTo(w, h); x.lineTo(0, h); x.fill(); },
    carte: (x, w, h, c) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(w * .5, h * .45, w * .22, 0, PI * 2); x.fill(); }
  };
  const art = (k, c, w = 256, h = 320) => tex(w, h, (x, W, H) => paint[k](x, W, H, c));

  /* ---------- matériaux et formes ---------- */
  const mats = {};
  const M = (col, r = .7, m = 0, o = {}) => { const k = col + r + m + JSON.stringify(o); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: col, roughness: r, metalness: m, ...o })); };
  const velvet = (col, sh) => new THREE.MeshPhysicalMaterial({ color: col, roughness: .9, sheen: 1, sheenRoughness: .45, sheenColor: new THREE.Color(sh) });
  const WHITE = M('#ECE3DA', .92), CHROME = M('#E2E2E4', .14, 1), WOOD = M('#B7814E', .7), DARK = M('#2A2420', .6);
  const sh = m => { m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return m; };
  const mesh = (geo, mat) => sh(new THREE.Mesh(geo, mat));
  function put(o, p, x, y, z, ry = 0, rx = 0, rz = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); (p || g).add(o); return o; }
  // boîte posée : y = dessous
  const bx = (w, h, d, mat, x, y, z, p, ry = 0) => put(mesh(new THREE.BoxGeometry(w, h, d), mat), p, x, y + h / 2, z, ry);
  const cy = (r1, r2, h, mat, x, y, z, p, seg = 32) => put(mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat), p, x, y + h / 2, z);
  function rrShape(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.max(.001, Math.min(r, w / 2, h / 2)); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5); return s; }
  const rbGeo = {};
  function rboxGeo(w, h, d, r) {
    const k = [w, h, d, r].map(v => v.toFixed(3)).join(); if (rbGeo[k]) return rbGeo[k];
    r = Math.min(r, w / 2 - .002, h / 2 - .002, d / 2 - .002); const b = r * .65;
    const geo = new THREE.ExtrudeGeometry(rrShape(w - 2 * b, h - 2 * b, r - b), { depth: Math.max(.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 8 });
    geo.translate(0, 0, -(d - 2 * b) / 2); geo.computeVertexNormals(); return (rbGeo[k] = geo);
  }
  const rb = (w, h, d, r, mat, x, y, z, p, ry = 0) => put(mesh(rboxGeo(w, h, d, r), mat), p, x, y + h / 2, z, ry);
  const grp = (x, z, ry = 0, y = 0, p) => put(new THREE.Group(), p, x, y, z, ry);
  const plane = (w, h, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; };

  /* ---------- la pièce : 12 m × 9 m, murs de 5 m ---------- */
  const W2 = 6, D2 = 4.5, HW = 5, T = .22;
  bx(12.4, .38, 9.4, M('#756A61', .55), 0, -.38, 0);
  const floor = put(plane(12, 9, new THREE.MeshStandardMaterial({ map: floorT, roughness: .42, metalness: 0, envMapIntensity: .9 })), null, 0, .001, 0, 0, -PI / 2);
  floor.castShadow = false;
  // mur gauche (cadres) et mur du fond
  bx(T, HW, 9 + T, WHITE, -W2 - T / 2, 0, -T / 2);
  bx(4 + T, HW, T, WHITE, -4 - T / 2, 0, -D2 - T / 2); // fond blanc derrière le bureau (x -6 → -2)
  // briques avec la verrière : x -2 → 3.6, ouverture x -1.45 → 3.15, y .62 → 4.45
  const bm = (w, h) => [WHITE, WHITE, WHITE, WHITE, new THREE.MeshStandardMaterial({ map: brickT(w, h), roughness: .9 }), WHITE];
  const OX0 = -1.45, OX1 = 3.15, OY0 = .62, OY1 = 4.45, BZ = -D2 - T / 2;
  bx(.55, HW, T, bm(.55, HW), -1.725, 0, BZ); bx(.45, HW, T, bm(.45, HW), 3.375, 0, BZ);
  bx(OX1 - OX0, OY0, T, bm(OX1 - OX0, OY0), (OX0 + OX1) / 2, 0, BZ); bx(OX1 - OX0, HW - OY1, T, bm(OX1 - OX0, HW - OY1), (OX0 + OX1) / 2, OY1, BZ);
  // pilier béton puis mur blanc à droite
  bx(.8, HW, T + .14, new THREE.MeshStandardMaterial({ map: pillarT, roughness: .85 }), 4.0, 0, BZ + .07);
  bx(1.6, HW, T, WHITE, 5.2, 0, BZ);
  // verrière : ciel lumineux derrière, petits bois clairs, appui
  const sky = put(plane(OX1 - OX0 + .2, OY1 - OY0 + .2, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.6, 1.48), toneMapped: true })), null, (OX0 + OX1) / 2, (OY0 + OY1) / 2, -D2 - .5);
  sky.castShadow = sky.receiveShadow = false;
  const FR = M('#F3ECE3', .6);
  for (let i = 0; i <= 6; i++) { const x = OX0 + (OX1 - OX0) * i / 6; bx(i % 2 ? .035 : .07, OY1 - OY0, .07, FR, x, OY0, -D2 - .06); }
  for (let j = 0; j <= 4; j++) { const y = OY0 + (OY1 - OY0) * j / 4; bx(OX1 - OX0, j % 4 ? .035 : .07, .07, FR, (OX0 + OX1) / 2, y - .02, -D2 - .06); }
  bx(OX1 - OX0 + .2, .06, .26, WHITE, (OX0 + OX1) / 2, OY0 - .06, -D2 + .05);
  // voilages orange, plis en vague, laissent passer la lumière
  const curtM = new THREE.MeshStandardMaterial({ color: '#E8763E', roughness: .95, transparent: true, opacity: .62, side: THREE.DoubleSide, emissive: '#D8602A', emissiveIntensity: .35, depthWrite: false });
  for (const [cx, w] of [[-1.25, .75], [.25, .7], [1.55, .7], [2.95, .78]]) {
    const geo = new THREE.PlaneGeometry(w, 4.35, 48, 1), pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i); pa.setZ(i, Math.sin(x / w * PI * 6) * .045 + Math.sin(x * 9.1) * .01); }
    geo.computeVertexNormals();
    const c = new THREE.Mesh(geo, curtM); c.renderOrder = 2; put(c, null, cx, 4.62 - 4.35 / 2, -D2 + .2);
  }
  const rod = cy(.022, .022, 4.9, CHROME, 0, 0, 0); rod.rotation.z = PI / 2; rod.position.set(.85, 4.66, -D2 + .2);
  for (const cx of [-1.25, .25, 1.55, 2.95]) for (let k = -2; k <= 2; k++) rb(.06, .14, .03, .01, M('#D86A36', .9), cx + k * .16, 4.52, -D2 + .2);

  /* ---------- mezzanine en béton (devant à gauche) ---------- */
  const MZ = { x0: -W2, x1: -2.55, z0: .25, z1: D2, h: 1.95 };
  const mz = bx(MZ.x1 - MZ.x0, MZ.h, MZ.z1 - MZ.z0, new THREE.MeshStandardMaterial({ map: concT, roughness: .88 }), (MZ.x0 + MZ.x1) / 2, 0, (MZ.z0 + MZ.z1) / 2);
  mz.material.map.repeat.set(1.6, 1);
  bx(MZ.x1 - MZ.x0 + .04, .05, MZ.z1 - MZ.z0 + .04, M('#DCC6B4', .8), (MZ.x0 + MZ.x1) / 2, MZ.h, (MZ.z0 + MZ.z1) / 2);
  for (let i = 0; i < 4; i++) bx(.38, MZ.h * (i + 1) / 5, 1.0, M('#E4D6C8', .85), MZ.x1 + .19 + (3 - i) * .38, 0, .85); // marches vers le bureau
  // sur la mezzanine : tapis rond vert, deux transats, table basse, tabourets, poufs
  const top = grp(0, 0, 0, MZ.h + .05);
  put(mesh(new THREE.CylinderGeometry(1.35, 1.35, .02, 64), M('#5E8E44', 1)), top, -4.3, .01, 2.55);
  function transat(x, z, ry) {
    const t = grp(x, z, ry, 0, top), Y = M('#E2B33A', .55);
    for (const s of [-.3, .3]) { const a = bx(.05, .05, 1.25, Y, s, .25, 0, t); a.rotation.x = -.52; bx(.05, .5, .05, Y, s, 0, .38, t); bx(.05, .32, .05, Y, s, 0, -.15, t); }
    const f = bx(.58, .02, 1.05, M('#F0C94E', .85, 0, { side: THREE.DoubleSide }), 0, .3, 0, t); f.rotation.x = -.5;
  }
  transat(-5.15, 1.45, .55); transat(-4.15, 1.2, .35);
  { const t = grp(-3.85, 2.8, .3, 0, top); bx(1.1, .05, .6, M('#D9B56A', .6), 0, .32, 0, t); for (const [a, b] of [[-.48, -.24], [.48, -.24], [-.48, .24], [.48, .24]]) bx(.04, .32, .04, M('#D9B56A', .6), a, 0, b, t); }
  cy(.16, .14, .42, M('#E9E6E2', .8), -4.7, 0, 2.9, top); cy(.15, .13, .36, M('#E9E6E2', .8), -4.35, 0, 3.35, top);
  for (const [x, z] of [[-3.25, 1.0], [-2.95, 1.75], [-3.35, 3.7], [-2.95, 3.05]]) cy(.31, .31, .17, M('#9A8A3E', .9), x, 0, z, top, 40);
  // façade de la mezzanine : rideau rayé, étagère jaune, étagère spirale bleue, tabouret rouge
  put(plane(1.15, 1.65, new THREE.MeshStandardMaterial({ map: stripeT, roughness: .95 })), null, MZ.x1 + .012, .83, 3.35, PI / 2).castShadow = false;
  bx(.06, .06, 1.3, DARK, MZ.x1 + .03, 1.66, 3.35);
  { const s = grp(MZ.x1 + .32, 1.85, -PI / 2), Y = M('#E7B528', .5);
    bx(1.0, .04, .5, Y, 0, 0, 0, s); bx(1.0, .04, .5, Y, 0, .44, 0, s); bx(1.0, .04, .5, Y, 0, .88, 0, s); bx(.04, .92, .5, Y, -.48, 0, 0, s); bx(.04, .92, .5, Y, .48, 0, 0, s); bx(1, .92, .03, Y, 0, 0, -.24, s);
    const cols = ['#C8402E', '#2C3E8C', '#E9E2D5', '#2E7D52', '#D9A23A', '#1F1F1F'];
    for (let i = 0; i < 14; i++) { const hh = .28 + rnd() * .1; bx(.045, hh, .3, M(cols[i % 6], .8), -.4 + i * .06, .48, -.05, s); }
    bx(.5, .1, .35, M('#8A6A4A', .7), -.15, .04, 0, s); }
  { const s = grp(MZ.x1 + .32, 4.05); cy(.02, .02, 2.1, M('#3647B8', .35, .3), 0, 0, 0, s); for (let i = 0; i < 11; i++) { const p = bx(.36, .025, .36, M('#3647B8', .35, .3), 0, .1 + i * .19, 0, s); p.rotation.y = i * .42; } bx(.5, .03, .5, M('#3647B8', .35, .3), 0, 0, 0, s); }
  { const s = grp(-1.75, 2.7, .3), Rd = M('#D33A2C', .45); for (let i = 0; i < 6; i++) bx(.08, .06, .5, Rd, -.2 + i * .08, .42, 0, s); for (const a of [-.2, .2]) for (const b of [-.2, .2]) bx(.05, .42, .05, Rd, a, 0, b, s); }

  /* ---------- coin bureau (fond gauche) ---------- */
  { const d = grp(-3.55, -3.95); bx(2.3, .05, .9, WHITE, 0, .92, 0, d); bx(.05, .92, .85, WHITE, -1.08, 0, 0, d); bx(.05, .92, .85, WHITE, 1.08, 0, 0, d); bx(2.1, .25, .05, WHITE, 0, .67, -.4, d);
    bx(.3, .02, .18, M('#DDDDDD', .4), 0, .97, -.05, d); bx(.05, .3, .05, M('#DDDDDD', .4), 0, .97, -.12, d);
    const sc = rb(1.0, .64, .05, .02, M('#F4F2EF', .5), 0, 1.22, -.12, d); bx(.92, .56, .005, new THREE.MeshStandardMaterial({ map: screenT, emissive: '#ffffff', emissiveMap: screenT, emissiveIntensity: .55, roughness: .3 }), 0, 1.26, -.09, d);
    rb(.62, .02, .2, .01, M('#E6E3DF', .5), -.05, .97, .22, d);
    const lp = M('#E8682C', .45); cy(.09, .1, .03, lp, .85, .97, -.12, d); cy(.018, .018, .4, lp, .85, 1.0, -.12, d); const hd = put(mesh(new THREE.SphereGeometry(.13, 24, 16, 0, PI * 2, 0, PI / 2), lp), d, .78, 1.42, -.05); hd.rotation.x = 2.2;
    for (let i = 0; i < 4; i++) bx(.05, .3, .22, M(['#C9C2B7', '#2C3E8C', '#E8D7B8', '#7C2E22'][i], .8), -.95 + i * .06, .97, -.25, d);
    bx(.16, .1, .12, M('#E3A94A', .6), .55, .97, .18, d); }
  { const c = grp(-3.3, -3.0, PI + .2), Bl = M('#2F3D9E', .55); rb(.55, .08, .5, .03, Bl, 0, .5, 0, c); for (const [a, b] of [[-.22, -.2], [.22, -.2], [-.22, .2], [.22, .2]]) cy(.025, .025, .5, Bl, a, 0, b, c, 12);
    const ar = put(mesh(new THREE.TorusGeometry(.26, .055, 14, 40, PI), Bl), c, 0, .6, -.25); }
  { const s = grp(-5.5, -3.95); bx(.62, .7, .62, new THREE.MeshStandardMaterial({ map: tilesT, roughness: .35 }), 0, 0, 0, s); plant(s, 0, .7, 0, .9); }
  rb(.75, .45, .3, .05, M('#EDEBE7', .5), -4.65, 1.62, -4.33); // radio sur l'étagère
  bx(1.1, .04, .32, WHITE, -4.65, 1.58, -4.33);
  { const o = grp(-2.85, -4.36), Rd = M('#D8302A', .5); rb(.8, 1.05, .06, .02, Rd, 0, 1.75, 0, o); for (const [x, y, w] of [[-.18, 2.3, .3], [.15, 2.1, .36], [-.12, 1.9, .4], [.2, 2.55, .2]]) bx(w, .12, .14, Rd, x, y, .06, o); }
  bx(.8, .03, .18, WHITE, -1.95 - .2, 2.6, -D2 + .1); for (let i = 0; i < 3; i++) cy(.05, .04, .1, M(['#F2EEE6', '#E8B04A', '#D04A35'][i], .5), -2.4 + i * .18, 2.63, -D2 + .1, null, 16);
  // cadres sur le mur gauche (face +x) et planche d'inspiration au fond
  function frame(k, c, w, h, x, y, z, ry, col = '#3A2E28') { const f = grp(x, z, ry, y); bx(w, h, .05, M(col, .55), 0, -h / 2, 0, f); put(plane(w - .1, h - .1, new THREE.MeshStandardMaterial({ map: art(k, c), roughness: .8 })), f, 0, 0, .03); }
  const LX = -W2 + .03;
  frame('tulipe', '#E58FA0', .5, .78, LX, 3.4, -.3, PI / 2, '#5B3F8C'); frame('tulipe', '#D8423A', .52, .82, LX, 3.55, -1.0, PI / 2, '#C8302A');
  frame('herbe', '', .5, .78, LX, 3.5, -1.72, PI / 2, '#C99A3A'); frame('branche', '', .78, 1.0, LX, 3.8, -2.65, PI / 2, '#5A3A28'); frame('dragon', '', .5, .55, LX, 3.85, -3.6, PI / 2, '#C9A040');
  frame('planche', '', 1.0, 1.3, -3.4, 4.1, -D2 + .03, 0, '#EDE7DF');
  // portraits et paysages sur le pilier, étagères à cartes sur le mur blanc
  frame('portrait', '', .5, .62, 4.0, 3.9, -D2 + .1, 0, '#6A5644'); frame('couchant', '', .5, .5, 4.0, 3.1, -D2 + .1, 0, '#3A2E28'); frame('vague', '', .5, .5, 4.0, 2.4, -D2 + .1, 0, '#2A2A2A');
  for (const [y, n] of [[3.3, 4], [2.5, 4]]) { bx(1.4, .03, .14, WHITE, 5.2, y, -D2 + .07); bx(1.4, .06, .015, WHITE, 5.2, y, -D2 + .14);
    for (let i = 0; i < n; i++) { const c = put(plane(.26, .34, new THREE.MeshStandardMaterial({ map: art('carte', ['#E7B54A', '#C8402E', '#3B5BA8', '#7AA65A', '#E58FA0'][(i + y * 3) % 5 | 0], 128, 168), roughness: .8 })), null, 4.7 + i * .33, y + .2, -D2 + .1); c.rotation.x = -.12; c.castShadow = true; } }

  /* ---------- côté verrière ---------- */
  { const s = grp(-1.15, -3.85), Cr = M('#EADCC2', .6); put(mesh(new THREE.CylinderGeometry(.42, .42, 1.4, 40, 1, true, -PI * .2, PI * 1.4), new THREE.MeshStandardMaterial({ color: '#EADCC2', roughness: .6, side: THREE.DoubleSide })), s, 0, .7, 0);
    for (let i = 0; i < 4; i++) cy(.42, .42, .04, Cr, 0, i * .45, 0, s); plant(s, 0, 1.4, 0, .55); }
  { const s = grp(.35, -3.55); cy(.018, .018, HW, CHROME, 0, 0, 0, s, 12); cy(.12, .12, .03, CHROME, 0, 0, 0, s);
    const disc = put(mesh(new THREE.CylinderGeometry(.33, .33, .03, 56), new THREE.MeshStandardMaterial({ color: '#F4B8E4', emissive: '#F7A8DD', emissiveIntensity: .9, roughness: .3 })), s, .06, 2.7, .06); disc.rotation.set(PI / 2, 0, 0); disc.rotation.y = 0; disc.lookAt(new THREE.Vector3(8, 2.7, 6)); disc.rotateX(PI / 2);
    const ring = put(mesh(new THREE.TorusGeometry(.34, .02, 10, 56), CHROME), s, .06, 2.7, .06); ring.lookAt(new THREE.Vector3(8, 2.7, 6)); }
  { const c = grp(1.35, -3.2, .35), Gr = velvet('#2E8A4A', '#7FD39A'); rb(.8, .26, .78, .12, Gr, 0, .3, 0, c); const bk = rb(.8, .7, .22, .11, Gr, 0, .45, -.34, c); bk.rotation.x = -.25;
    for (const s of [-.38, .38]) { bx(.03, .03, .9, CHROME, s, .02, 0, c); bx(.03, .3, .03, CHROME, s, .02, .3, c); bx(.03, .3, .03, CHROME, s, .02, -.3, c); } }
  { const c = grp(2.35, -3.05, -.5); for (const s of [-.27, .27]) { bx(.025, .45, .025, CHROME, s, 0, .25, c); bx(.025, .95, .025, CHROME, s, 0, -.25, c); bx(.025, .025, .55, CHROME, s, .45, 0, c); }
    bx(.56, .02, .5, M('#C9B7C7', .2, .2, { transparent: true, opacity: .6 }), 0, .46, 0, c); const bb = bx(.56, .42, .02, M('#C9B7C7', .2, .2, { transparent: true, opacity: .6 }), 0, .52, -.25, c); }
  { const s = grp(3.05, -3.95), Y = M('#E3AE2C', .5); bx(1.25, 1.2, .6, Y, 0, .18, 0, s); for (const a of [-.55, .55]) for (const b of [-.24, .24]) cy(.025, .02, .18, DARK, a, 0, b, s, 8);
    for (let i = 0; i < 6; i++) bx(.9, .14, .02, M('#231E1B', .5), .05, .27 + i * .17, .3, s);
    const Rd = M('#D8402C', .4, 0, { emissive: '#7A1A0E', emissiveIntensity: .4 }); cy(.035, .06, .28, Rd, -.1, 1.38, 0, s, 16); const dome = put(mesh(new THREE.SphereGeometry(.26, 32, 16, 0, PI * 2, 0, PI / 2), Rd), s, -.1, 1.62, 0); dome.scale.y = .55;
    cy(.1, .08, .2, M('#F0EDE8', .6), .4, 1.38, 0, s, 20); }
  { const s = grp(4.85, -3.7); for (let i = 0; i < 4; i++) { bx(.75, .1, .04, WOOD, 0, .04 + i * .12, .33, s); bx(.75, .1, .04, WOOD, 0, .04 + i * .12, -.33, s); bx(.04, .1, .7, WOOD, .35, .04 + i * .12, 0, s); bx(.04, .1, .7, WOOD, -.35, .04 + i * .12, 0, s); } bx(.75, .03, .7, WOOD, 0, .5, 0, s);
    cy(.2, .16, .38, M('#3C4E5C', .7), 0, .53, 0, s); plant(s, 0, .9, 0, 1.6, true); }
  // chevalet avec un paysage, petite table rouge
  { const s = grp(5.1, -1.2, .74), Wd = M('#A8693A', .7); for (const [a, b, rz, rx] of [[-.35, .12, .12, .1], [.35, .12, -.12, .1], [0, -.35, 0, -.3]]) { const l = bx(.04, 2.1, .04, Wd, a, 0, b, s); l.rotation.set(rx, 0, rz); }
    bx(1.0, .04, .12, Wd, 0, .95, .2, s); const cnv = put(mesh(new THREE.BoxGeometry(.95, .72, .03), [WHITE, WHITE, WHITE, WHITE, new THREE.MeshStandardMaterial({ map: art('paysage', '', 400, 300), roughness: .8 }), WHITE]), s, 0, 1.36, .22); cnv.rotation.x = -.1; }
  { const s = grp(5.45, .55), Rd = M('#D6362A', .4); cy(.34, .34, 1.05, Rd, 0, 0, 0, s, 40); for (let i = 0; i < 3; i++) { const b = put(mesh(new THREE.SphereGeometry(.045, 12, 8), M('#B92A20', .4)), s, Math.cos(.8) * .34, .4 + i * .2, Math.sin(.8) * .34); }
    const Y = M('#EDBB2C', .35); cy(.06, .07, .45, Y, 0, 1.05, 0, s, 20); const hk = put(mesh(new THREE.TorusGeometry(.14, .06, 14, 30, PI * 1.2), Y), s, -.1, 1.5, 0); hk.rotation.z = -.2; }
  { const s = grp(5.3, 2.6); cy(.24, .2, .42, M('#E6DDD2', .8), 0, 0, 0, s); plant(s, 0, .42, 0, 1.25, true); }

  /* ---------- salon : tapis, table en verre, cubes, canapé vert, console blanche ---------- */
  put(mesh(new THREE.CylinderGeometry(2.0, 2.0, .025, 72), M('#9C4428', 1)), null, 2.05, .012, .25).receiveShadow = true;
  { const s = grp(2.05, .2, .1); const glass = new THREE.MeshPhysicalMaterial({ color: '#FFE8D8', roughness: .04, metalness: 0, transmission: .92, thickness: .04, ior: 1.45, transparent: true });
    const tp = bx(1.5, .035, .95, glass, 0, .42, 0, s); tp.castShadow = false;
    for (const [a, b] of [[-.7, -.42], [.7, -.42], [-.7, .42], [.7, .42]]) cy(.02, .02, .42, CHROME, a, 0, b, s, 10); bx(1.42, .02, .02, CHROME, 0, .05, -.42, s); bx(1.42, .02, .02, CHROME, 0, .05, .42, s);
    bx(.32, .06, .24, M('#2B6FB8', .6), -.25, .455, .05, s); bx(.28, .05, .2, M('#E5C44A', .6), -.22, .515, .06, s); cy(.07, .06, .14, M('#F2F0EC', .5), .4, .455, -.1, s, 20); }
  for (const [x, z, c] of [[.85, .7, '#2E6FC4'], [3.25, -.35, '#D8402C'], [2.6, 1.45, '#E5B83A'], [3.35, .95, '#3D8A52'], [1.2, -.95, '#E58A2E']]) rb(.44, .4, .44, .06, M(c, .55), x, 0, z, null, rnd() * .6);
  { const s = grp(1.45, 2.95), Gr = velvet('#285E33', '#78B987'), dark = velvet('#1F4D29', '#5E9A6B');
    rb(3.2, .3, 1.15, .1, dark, 0, .05, 0, s); // socle
    for (let i = 0; i < 3; i++) { rb(1.04, .28, .98, .14, Gr, -1.06 + i * 1.06, .35, -.06, s); const bk = rb(1.04, .62, .36, .17, Gr, -1.06 + i * 1.06, .38, .42, s); bk.rotation.x = .12; }
    rb(.36, .62, 1.15, .16, Gr, -1.78, .05, 0, s); // accoudoir gauche
    // méridienne (retour du L)
    rb(1.05, .3, 1.6, .1, dark, 1.98, .05, -1.05, s); rb(.98, .28, 1.5, .14, Gr, 1.98, .35, -1.05, s); rb(.34, .6, 1.6, .16, Gr, 2.58, .05, -1.05, s);
    const thr = rb(.7, .08, 1.0, .04, M('#D9C3A5', .95), -1.5, .7, .25, s); thr.rotation.set(.3, .2, -.4);
    rb(.5, .45, .16, .07, new THREE.MeshStandardMaterial({ map: checkT, roughness: .9 }), -.6, .6, .18, s).rotation.x = .15; }
  { const s = grp(1.35, 4.02), Wt = M('#EFEBE6', .55); rb(3.0, .78, .46, .05, Wt, 0, 0, 0, s);
    put(plane(2.9, .68, new THREE.MeshStandardMaterial({ map: holesT, roughness: .6 })), s, 0, .39, .232);
    bx(.36, .05, .26, M('#2B2B2B', .6), .35, .78, 0, s); bx(.32, .04, .22, M('#C9B79A', .7), .35, .83, 0, s); plant(s, -1.15, .78, 0, .8); cy(.08, .07, .16, M('#DCD3C8', .6), 1.1, .78, 0, s, 20); plant(s, 1.1, .94, 0, .5); }
  { const s = grp(-1.1, 1.2); cy(.2, .17, .36, M('#C67A4E', .8), 0, 0, 0, s); plant(s, 0, .36, 0, 1.05); }

  /* ---------- plantes ---------- */
  function plant(p, x, y, z, size = 1, tall = false) {
    const s = grp(x, z, rnd() * PI, y, p), lm = [M('#3F7A3A', .7), M('#4F8C44', .7), M('#2F6530', .7)];
    if (!tall) cy(.11 * size, .09 * size, .16 * size, M('#E8E1D8', .7), 0, 0, 0, s, 16);
    const n = tall ? 16 : 11, hgt = tall ? .9 : .35;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = (tall ? .12 : .06) * size, yy = (tall ? .2 : .14) * size + (i / n) * hgt * size;
      const lf = put(mesh(new THREE.SphereGeometry(.12 * size, 10, 8), lm[i % 3]), s, Math.cos(a) * r, yy, Math.sin(a) * r);
      lf.scale.set(tall ? .9 : .5, .16, 1.6); lf.rotation.set(-.5 - rnd() * .4, a, 0);
    }
    if (tall) cy(.015, .02, .9 * size, M('#5A4030', .8), 0, 0, 0, s, 8);
  }

  /* ---------- lumière : soleil par la verrière, ciel doux, appoint chaud ---------- */
  scene.add(new THREE.HemisphereLight('#FFEBDA', '#7A5A48', .62));
  const sun = new THREE.DirectionalLight('#FFC994', 6.2); sun.position.set(2.6, 9.5, -14); sun.target.position.set(.4, 0, -.5); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 4, far: 32 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  const fill = new THREE.DirectionalLight('#FFE4D2', 1.15); fill.position.set(10, 16, 9.5); scene.add(fill);
  fill.castShadow = true; fill.shadow.mapSize.set(2048, 2048); Object.assign(fill.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); fill.shadow.bias = -.0005; fill.shadow.normalBias = .02; fill.shadow.radius = 4;
  const glow = new THREE.PointLight('#FFA866', 10, 10, 2); glow.position.set(.85, 2.6, -3.2); scene.add(glow);
  // ombre douce sous la maquette
  const blobT = tex(256, 256, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(60,35,25,.55)'); gr.addColorStop(.55, 'rgba(60,35,25,.32)'); gr.addColorStop(1, 'rgba(60,35,25,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }, 1, 1, false);
  const sh0 = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 14), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); sh0.rotation.x = -PI / 2; sh0.position.set(.5, -.4, .6); scene.add(sh0);

  /* ---------- caméra orthographique, cadrage calculé pour que la pièce tienne ---------- */
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 200);
  const TGT = new THREE.Vector3(0, 1.4, 0), AZ = .74, EL = .6, DIST = 60;
  let az = AZ + .22, el = EL - .05, tAz = AZ, tEl = EL, lastT = 0, running = false, visible = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;
  if (reduce) { az = AZ; el = EL; }
  const place = (a, e) => { cam.position.set(TGT.x + Math.sin(a) * Math.cos(e) * DIST, TGT.y + Math.sin(e) * DIST, TGT.z + Math.cos(a) * Math.cos(e) * DIST); cam.lookAt(TGT); cam.updateMatrixWorld(); };
  const corners = []; for (const x of [-6.2, 6.2]) for (const y of [-.4, HW]) for (const z of [-4.7, 4.7]) corners.push(new THREE.Vector3(x, y, z));
  function fit() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, w < 760 ? 2 : 1.75)); R.setSize(w, h, false);
    place(AZ, EL); const inv = cam.matrixWorldInverse; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const c of corners) { const v = c.clone().applyMatrix4(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    const wide = w > 900 && w / h > 1.15, head = wide ? 80 : 0;
    const rw = wide ? w * .64 : w, rh = h - head, pad = wide ? 1.04 : 1.03;
    const s = Math.max((x1 - x0) * pad / rw, (y1 - y0) * pad / rh), cx = (x0 + x1) / 2, cyy = (y0 + y1) / 2;
    const xc = (w - rw) + rw / 2 - (wide ? w * .02 : 0), yc = head + rh / 2;
    cam.left = cx - xc * s; cam.right = cam.left + w * s; cam.top = cyy + yc * s; cam.bottom = cam.top - h * s; cam.updateProjectionMatrix();
    R.shadowMap.needsUpdate = true; kick();
  }
  function frame_(now) {
    const dt = Math.min(.05, (now - (lastT || now)) / 1000); lastT = now;
    if (touch && !reduce) { tAz = AZ + Math.sin(now / 5200) * .07; tEl = EL + Math.sin(now / 7300) * .015; }
    const k = 1 - Math.exp(-dt * (az > AZ + .05 ? 2.2 : 3.2));
    az += (tAz - az) * k; el += (tEl - el) * k;
    place(az, el); R.render(scene, cam);
    const still = Math.abs(tAz - az) < 1e-4 && Math.abs(tEl - el) < 1e-4;
    if ((still && !(touch && !reduce)) || !visible) { running = false; lastT = 0; return; }
    requestAnimationFrame(frame_);
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame_); } }
  if (!reduce && !touch) addEventListener('pointermove', e => { tAz = AZ + (e.clientX / innerWidth - .5) * .16; tEl = EL + (e.clientY / innerHeight - .5) * .05; kick(); }, { passive: true });
  new ResizeObserver(fit).observe(host);
  new IntersectionObserver(es => { visible = es[0].isIntersecting && !document.hidden; if (visible) kick(); }).observe(host);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });
  fit();
  R.compile(scene, cam);
  R.shadowMap.needsUpdate = true; place(az, el); R.render(scene, cam);
  requestAnimationFrame(() => host.classList.add('ready'));
  kick();
  return { renderer: R };
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
