/* Services, premier écran : un téléphone en 3D (iPhone 17 noir) sur lequel un site se construit en quatre étapes
   au fil du défilement (structure, identité, contenu, mouvement). Le téléphone tourne entre chaque étape.
   La section est épinglée (sticky) ; l'animation suit le défilement avec une vitesse plafonnée pour rester calme.
   Repris de testthrea/ (12/2026), couleurs et textes adaptés au site. */
import * as THREE from '../vendor/three/three.module.min.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';

/* ------------------------------------------------------------------ outils */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (p, a, b) => clamp((p - a) / (b - a));
const eo = t => 1 - Math.pow(1 - t, 3);                       // ease out
const ei = t => t * t * t;                                     // ease in
const eio = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esin = t => .5 - .5 * Math.cos(Math.PI * t);           // courbe douce, sans pic de vitesse
const eoBack = t => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(pointer: coarse)').matches;

const LOGO = new Path2D('M44.05,60.02C45.91,59.69 48.38,58.56 51.04,56.82C56.51,53.24 59.91,49.03 61.37,44.05C62.34,40.72 62.28,37.30 61.20,34.38C59.76,30.49 56.86,27.94 52.92,27.11C52.43,27.01 51.94,26.98 50.80,26.98C49.51,26.98 49.20,27.00 48.53,27.15C45.71,27.78 42.74,29.64 40.41,32.24C39.41,33.36 38.41,34.71 36.57,37.47C33.80,41.62 32.93,42.77 31.30,44.40C30.72,44.98 29.95,45.67 29.59,45.94C27.92,47.18 25.94,48.04 23.85,48.44C22.80,48.63 20.15,48.61 19.17,48.39C17.00,47.91 15.41,47.05 14.04,45.63C12.81,44.36 12.07,42.98 11.66,41.23C11.53,40.65 11.50,40.30 11.50,39.26C11.50,37.31 11.80,36.11 12.76,34.20C13.31,33.09 13.87,32.24 14.67,31.27C15.22,30.61 16.62,29.24 17.37,28.62C21.22,25.43 26.52,23.44 32.17,23.06C34.43,22.91 36.33,23.10 39.30,23.77C40.09,23.95 41.01,24.14 41.34,24.19C42.13,24.31 43.68,24.31 44.28,24.19C46.64,23.75 48.40,22.31 49.39,20.03C49.79,19.10 49.95,18.39 49.99,17.26C50.08,15.09 49.52,13.26 48.17,11.23C47.51,10.24 46.06,8.73 45.03,7.95C42.30,5.90 38.86,4.57 34.94,4.04C33.58,3.85 30.19,3.85 28.87,4.04C25.86,4.46 23.29,5.24 20.80,6.51C13.66,10.12 7.60,17.46 4.12,26.70C2.22,31.74 1.57,36.83 2.29,41.05C2.95,44.85 4.64,48.53 7.24,51.80C7.85,52.57 9.79,54.49 10.56,55.09C12.55,56.63 14.51,57.58 16.67,58.07C17.36,58.22 17.63,58.24 19.12,58.24C20.94,58.23 21.48,58.16 22.85,57.76C25.76,56.90 28.25,55.21 30.58,52.51C31.69,51.22 32.58,49.92 34.24,47.19C35.17,45.66 36.54,43.55 37.12,42.77C37.76,41.90 38.86,40.72 39.52,40.18C41.67,38.43 44.18,38.23 45.73,39.68C47.12,40.97 47.31,43.13 46.23,45.36C45.60,46.64 45.10,47.26 42.83,49.53C40.74,51.63 39.93,52.56 39.31,53.64C38.48,55.07 38.21,56.45 38.54,57.62C39.10,59.65 41.14,60.53 44.05,60.02Z');

/* ------------------------------------------------------- chronologie (défilement) */
// unités de défilement : 1 unité = 1 hauteur d'écran
const INTRO = .08, ROT = .9, STEP = 2, N = 4;   // tour du téléphone sur presque un écran de défilement
const START = i => INTRO + (i - 1) * STEP;            // début de la rotation de l'étape i
const TOTAL = INTRO + (N - 1) * STEP + ROT * .5 + 3.4 + .5;

// avancement de construction de l'étape i (commence quand le dos du téléphone est visible)
const LAST = 3.4;   // la dernière étape (le site qui vit, cinq écrans) dure plus longtemps
const build = (u, i) => clamp((u - (START(i) + ROT * .5)) / (i === N ? LAST : 1.15));
const stepAt = u => (u < START(1) + ROT * .5 ? 0 : Math.min(N, Math.floor((u - START(1) - ROT * .5) / STEP) + 1));

/* ------------------------------------------------------------ téléphone : mesures */
// iPhone 17 : 71,5 × 149,6 × 7,95 mm  →  1 unité = 100 mm
const PW = .715, PH = 1.496, PD = .0795, PR = .118;
const BEZ = .03;                                        // bord noir autour de l'écran
const SW = PW - BEZ * 2, SH = PH - BEZ * 2, SR = PR - BEZ;

/* ================================================================== ÉCRAN 2D */
const CW = 860, CH = Math.round(CW * SH / SW);
const scr = document.createElement('canvas'); scr.width = CW; scr.height = CH;
const g = scr.getContext('2d');

// le site d'exemple : « CHRONÉ », horlogerie de luxe (repris de la vidéo envoyée par Gabriel, 12/2026)
// cinq écrans plein cadre (I à V) ; montres, rouages et lumières dessinés ici, aucune image extérieure.
const C = { night: '#0A0907', gold: '#C9A45C', goldL: '#E9CF8F', ivory: '#EFE9DC', text: '#EDE6D6', dark: '#221D16', mute: '#8E8778', wire: '#C9C7C3', note: '#5470F0' };
const SERIF = '"Instrument Serif", Georgia, serif', SANS = '"Inter Tight", Arial, sans-serif', MONO = '"Inter Tight", Arial, sans-serif', BIG = '"Anton", Impact, "Arial Narrow", sans-serif';
const imgs = {};   // photos de montres (Unsplash), chargées plus bas

function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ls(c, px) { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; }
const E = (p, y) => { const k = clamp(y / CH, 0, 1.15) * .42; return eo(seg(p, k, k + .5)); };
const off = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };

/* ------------------------------------------------------------------ montres */
const GOLD = ['#FFF3C9', '#E7C574', '#9A7332', '#F4D98F', '#A9813A'];
const STEEL = ['#FFFFFF', '#CFD3D8', '#7B8188', '#EEF0F2', '#8C9197'];
function metal(c, x0, y0, x1, y1, cols) { const gr = c.createLinearGradient(x0, y0, x1, y1); cols.forEach((col, i) => gr.addColorStop(i / (cols.length - 1), col)); return gr; }

const WR = 260, WW = 700, WH = 1560;                      // montre de référence : rayon 260 dans une toile 700 × 1560
const watchCache = {};
function watchBody(type) {
  if (watchCache[type]) return watchCache[type];
  const cv = off(WW, WH), c = cv.getContext('2d'), cx = WW / 2, cy = WH / 2, R = WR;
  const gold = type === 'gold', steel = type !== 'gold';
  // bracelet
  const sw = R * .76;
  for (const dir of [-1, 1]) {
    const y0 = cy + dir * R * .62, y1 = cy + dir * (WH / 2 - 10);
    c.save();
    c.beginPath(); c.moveTo(cx - sw / 2, y0); c.lineTo(cx + sw / 2, y0); c.lineTo(cx + sw * .44, y1); c.lineTo(cx - sw * .44, y1); c.closePath();
    if (type === 'gold') {
      c.fillStyle = metal(c, cx - sw / 2, 0, cx + sw / 2, 0, ['#0c0b0a', '#2b2724', '#3d3833', '#1f1c19', '#0c0b0a']); c.fill();
      c.clip(); c.strokeStyle = 'rgba(232,220,196,.38)'; c.lineWidth = 3; c.setLineDash([12, 9]);
      c.beginPath(); c.moveTo(cx - sw / 2 + 20, y0); c.lineTo(cx - sw * .44 + 20, y1); c.moveTo(cx + sw / 2 - 20, y0); c.lineTo(cx + sw * .44 - 20, y1); c.stroke();
      c.setLineDash([]); c.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 40; i++) c.fillRect(cx - sw / 2, y0 + dir * i * 18, sw, 1);
    } else {
      c.fillStyle = metal(c, cx - sw / 2, 0, cx + sw / 2, 0, type === 'diver' ? ['#3a3d41', '#9aa0a6', '#5b6066', '#c6cace', '#43474c'] : STEEL); c.fill(); c.clip();
      for (let k = 0; k < 24; k++) { const y = y0 + dir * k * 46; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(cx - sw / 2, y, sw, 3); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(cx - sw / 2, y + 3, sw, 2); }
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(cx - sw * .17, y0 - 3000, 3, 6000); c.fillRect(cx + sw * .17, y0 - 3000, 3, 6000);
    }
    c.restore();
  }
  // cornes
  c.fillStyle = metal(c, cx - R, cy - R, cx + R, cy + R, gold ? GOLD : STEEL);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { c.beginPath(); c.ellipse(cx + sx * R * .5, cy + sy * R * .86, R * .13, R * .24, sx * sy * -.25, 0, 7); c.fill(); }
  // boîte
  c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 40; c.shadowOffsetY = 18;
  c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fillStyle = metal(c, cx - R, cy - R, cx + R * .8, cy + R, gold ? GOLD : STEEL); c.fill(); c.restore();
  // couronne
  c.fillStyle = metal(c, 0, cy - 30, 0, cy + 30, gold ? GOLD : STEEL); rr(c, cx + R - 4, cy - 30, 34, 60, 10); c.fill();
  c.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 6; i++) c.fillRect(cx + R + 2 + i * 5, cy - 28, 2, 56);
  // lunette
  let r = R * .9;
  if (type === 'gold') { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = metal(c, cx + r, cy - r, cx - r, cy + r, GOLD); c.fill(); c.strokeStyle = 'rgba(90,60,20,.45)'; c.lineWidth = 3; c.stroke(); r = R * .84; }
  else {
    c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = type === 'diver' ? '#0d0e10' : '#101112'; c.fill();
    c.save(); c.translate(cx, cy);
    for (let i = 0; i < 60; i++) { c.rotate(Math.PI / 30); c.fillStyle = type === 'diver' ? (i % 5 === 4 ? '#E3C67E' : 'rgba(255,255,255,.55)') : 'rgba(255,255,255,.8)'; c.fillRect(-1.5, -r + 6, 3, i % 5 === 4 ? 22 : 10); }
    if (type === 'diver') { c.fillStyle = '#F2E6C4'; c.beginPath(); c.moveTo(0, -r + 6); c.lineTo(-14, -r + 30); c.lineTo(14, -r + 30); c.fill(); }
    c.restore(); r = R * .74;
  }
  // cadran
  const dg = c.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r);
  if (type === 'gold') { dg.addColorStop(0, '#FBF3DE'); dg.addColorStop(1, '#DCCB9F'); }
  else if (type === 'steel') { dg.addColorStop(0, '#FFFFFF'); dg.addColorStop(1, '#D9DBDD'); }
  else { dg.addColorStop(0, '#2a2c30'); dg.addColorStop(1, '#060708'); }
  c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = dg; c.fill();
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
  if (type === 'gold') {   // soleillé + guilloché au centre
    c.strokeStyle = 'rgba(120,90,40,.07)'; c.lineWidth = 2;
    for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke(); }
    c.strokeStyle = 'rgba(120,90,40,.12)'; c.lineWidth = 1.5;
    for (let k = 0; k < 14; k++) for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(cx + Math.cos(j * 2.1) * 8, cy + Math.sin(j * 2.1) * 8, r * .04 + k * r * .03, 0, 7); c.stroke(); }
  }
  c.restore();
  if (type === 'steel') for (const [dx, dy] of [[-.42, 0], [.42, 0], [0, .42]]) {
    const sx = cx + dx * r, sy = cy + dy * r, sr = r * .22;
    c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fillStyle = '#111'; c.fill(); c.strokeStyle = '#c8ccd0'; c.lineWidth = 3; c.stroke();
    c.save(); c.translate(sx, sy); for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.fillStyle = '#ddd'; c.fillRect(-1, -sr + 4, 2, 9); } c.restore();
  }
  // index
  c.save(); c.translate(cx, cy);
  for (let i = 0; i < 12; i++) {
    c.save(); c.rotate(i * Math.PI / 6);
    if (type === 'diver') {
      if (i === 0) { c.fillStyle = '#F2EFE4'; c.beginPath(); c.moveTo(0, -r * .9); c.lineTo(-18, -r * .72); c.lineTo(18, -r * .72); c.fill(); }
      else if (i % 3 === 0) { c.fillStyle = '#F2EFE4'; rr(c, -10, -r * .9, 20, r * .2, 4); c.fill(); }
      else { c.beginPath(); c.arc(0, -r * .82, 13, 0, 7); c.fillStyle = '#F2EFE4'; c.fill(); c.strokeStyle = '#aab'; c.lineWidth = 2; c.stroke(); }
    } else {
      const w = i === 0 ? 9 : 7, L = r * (type === 'steel' ? .12 : .17), col = type === 'gold' ? metal(c, -w, 0, w, 0, GOLD) : '#2b2d30';
      c.fillStyle = col;
      if (i === 0 && type === 'gold') { rr(c, -w * 2.2, -r * .93, w * 1.6, L, 3); c.fill(); rr(c, w * .6, -r * .93, w * 1.6, L, 3); c.fill(); }
      else { rr(c, -w, -r * .93, w * 2, L, 3); c.fill(); }
    }
    c.restore();
  }
  c.restore();
  // inscriptions
  c.textAlign = 'center';
  c.fillStyle = type === 'diver' ? '#EDE7D8' : '#2a241b'; c.font = `400 ${r * .13}px ${SERIF}`; ls(c, 4); c.fillText('CHRONÉ', cx, cy - r * .36);
  c.font = `600 ${r * .05}px ${SANS}`; ls(c, 6); c.fillStyle = type === 'diver' ? '#D9B868' : 'rgba(60,45,25,.7)';
  c.fillText(type === 'diver' ? 'PROFONDEUR 300 M' : type === 'steel' ? 'CHRONOGRAPHE' : 'AUTOMATIC', cx, cy + r * (type === 'steel' ? .7 : .44));
  ls(c, 0); c.textAlign = 'left';
  // verre : reflet doux
  const hl = c.createLinearGradient(cx - r, cy - r, cx + r * .2, cy + r * .2);
  hl.addColorStop(0, 'rgba(255,255,255,.28)'); hl.addColorStop(.45, 'rgba(255,255,255,.04)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = hl; c.fill();
  return (watchCache[type] = cv);
}
function hand(c, len, w, back, col) { c.beginPath(); c.moveTo(0, back); c.lineTo(-w, 0); c.lineTo(0, -len); c.lineTo(w, 0); c.closePath(); c.fillStyle = col; c.fill(); }
// une montre complète, centrée en (x, y), rayon R, inclinée de rot, à l'heure tt (secondes)
function watch(c, type, x, y, R, rot = 0, a = 1, tt = 0, handsOnly = false) {
  if (a <= 0) return;
  const s = R / WR, r = WR * (type === 'gold' ? .84 : .74);
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot); c.scale(s, s);
  if (!handsOnly) c.drawImage(watchBody(type), -WW / 2, -WH / 2);
  const T = 10 * 3600 + 9 * 60 + 30 + tt, hA = (T / 43200) * Math.PI * 2, mA = (T % 3600) / 3600 * Math.PI * 2, sA = (T % 60) / 60 * Math.PI * 2;
  const col = type === 'gold' ? metal(c, -10, 0, 10, 0, GOLD) : type === 'steel' ? '#1d1f22' : '#EDE9DD';
  c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
  c.save(); c.rotate(hA); hand(c, r * .52, 12, 22, col); c.restore();
  c.save(); c.rotate(mA); hand(c, r * .82, 10, 26, col); c.restore();
  c.save(); c.rotate(sA); c.fillStyle = type === 'diver' ? '#D9B868' : type === 'gold' ? '#8a6a2d' : '#C2402F'; c.fillRect(-1.6, -r * .9, 3.2, r * 1.1); c.restore();
  c.shadowColor = 'transparent'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fillStyle = col; c.fill();
  c.restore();
}

/* ------------------------------------------------------------------ rouages */
const gearCache = {};
function gearImg(r, teeth, spokes) {
  const k = `${r}-${teeth}-${spokes}`; if (gearCache[k]) return gearCache[k];
  const S = r * 2 + 20, cv = off(S, S), c = cv.getContext('2d'), o = S / 2;
  c.translate(o, o); c.beginPath();
  const n = teeth * 2;
  for (let i = 0; i <= n * 2; i++) {
    const a = i / (n * 2) * Math.PI * 2, out = (Math.floor(i / 2) % 2 === 0) ? r : r * .88;
    c.lineTo(Math.cos(a) * out, Math.sin(a) * out);
  }
  c.closePath(); c.fillStyle = metal(c, -r, -r, r, r, GOLD); c.fill();
  c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.arc(0, 0, r * .72, 0, 7); c.arc(0, 0, r * .22, 0, 7, true); c.fill();
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = metal(c, -r, -r, r, r, GOLD);
  for (let i = 0; i < spokes; i++) { c.save(); c.rotate(i / spokes * Math.PI * 2); rr(c, -r * .06, -r * .74, r * .12, r * .54, 4); c.fill(); c.restore(); }
  c.beginPath(); c.arc(0, 0, r * .22, 0, 7); c.fill();
  c.beginPath(); c.arc(0, 0, r * .07, 0, 7); c.fillStyle = '#B3262E'; c.fill();     // rubis
  c.strokeStyle = 'rgba(80,50,15,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * .72, 0, 7); c.stroke();
  return (gearCache[k] = cv);
}
const GEARS = [ // x, y (relatifs au centre), rayon, dents, rayons, vitesse
  [0, 0, 150, 34, 5, .25], [-230, -190, 110, 26, 4, -.4], [220, -230, 95, 22, 5, .5], [250, 120, 120, 28, 4, -.35],
  [-260, 170, 90, 20, 3, .55], [-40, 290, 70, 16, 4, -.7], [60, -330, 60, 14, 3, .8], [-330, -20, 55, 14, 3, -.9], [330, -60, 48, 12, 3, 1],
];
function gears(c, cx, cy, spread, a, t) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  GEARS.forEach(([x, y, r, n, sp, v], i) => {
    const im = gearImg(r, n, sp), px = cx + x * spread, py = cy + y * spread;
    c.save(); c.translate(px, py); c.rotate(t * v + i); c.drawImage(im, -im.width / 2, -im.height / 2); c.restore();
  });
  // vis et rubis éparpillés
  for (let i = 0; i < 10; i++) {
    const ang = i * 2.4 + 1, d = (260 + (i * 47) % 160) * spread, x = cx + Math.cos(ang) * d, y = cy + Math.sin(ang) * d * 1.2;
    c.save(); c.translate(x, y); c.rotate(ang + t * .2);
    if (i % 3 === 0) { c.fillStyle = '#B3262E'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); }
    else { c.fillStyle = metal(c, -8, 0, 8, 0, STEEL); rr(c, -8, -26, 16, 52, 5); c.fill(); c.fillStyle = '#333'; c.fillRect(-7, -24, 14, 3); }
    c.restore();
  }
  // balancier au centre
  c.save(); c.translate(cx, cy); c.rotate(Math.sin(t * 6) * .9); c.strokeStyle = metal(c, -60, 0, 60, 0, GOLD); c.lineWidth = 7;
  c.beginPath(); c.arc(0, 0, 58, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-58, 0); c.lineTo(58, 0); c.stroke(); c.restore();
  c.restore();
}

/* ------------------------------------------------------------------ lumières */
function glowStroke(c, w, col, blur) { c.save(); c.globalCompositeOperation = 'lighter'; c.shadowColor = col; c.shadowBlur = blur; c.lineWidth = w; c.strokeStyle = col; c.stroke(); c.restore(); }
function swirl(c, cx, cy, p, t) {           // tourbillon de lumière dorée (passage II → III)
  const a = Math.sin(Math.PI * p); if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  for (let i = 0; i < 26; i++) {
    const r0 = 60 + i * 26, a0 = i * .7 + p * 7;
    c.beginPath(); c.arc(cx, cy, r0 * (.6 + p), a0, a0 + 1.6 + p * 2);
    glowStroke(c, 2 + (i % 3), `rgba(255,${190 + (i * 7) % 50},${90 + (i * 11) % 60},.8)`, 24);
  }
  c.restore();
}
function ribbon(c, t, a, y0) {               // ruban de lumière qui traverse l'écran (écran IV)
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  for (let k = 0; k < 3; k++) {
    const ph = t * .9 + k * .8;
    c.beginPath(); c.moveTo(-60, y0 + 260 + k * 30);
    c.bezierCurveTo(CW * .3, y0 - 140 + Math.sin(ph) * 120, CW * .6, y0 + 380 + Math.cos(ph) * 120, CW + 60, y0 - 40 + k * 26);
    glowStroke(c, 6 - k * 1.6, k === 0 ? 'rgba(255,214,140,.9)' : 'rgba(230,170,80,.55)', 40);
  }
  c.restore();
}
const FLAKES = Array.from({ length: 70 }, (_, i) => ({ a: i * 2.399, sp: .25 + (i * 37 % 100) / 140, s: 6 + (i * 53 % 18), r: i * .7, o: (i * 0.137) % 1 }));
function flakes(c, cx, cy, R, t, a) {       // éclats d'or qui explosent autour de la montre (écran V)
  if (a <= 0) return;
  c.save();
  FLAKES.forEach(f => {
    const k = (t * f.sp * .5 + f.o) % 1, d = R * .9 + k * 420, x = cx + Math.cos(f.a) * d, y = cy + Math.sin(f.a) * d * .9;
    c.globalAlpha = a * (1 - k) * .95; c.save(); c.translate(x, y); c.rotate(f.r + t * f.sp * 2);
    c.fillStyle = metal(c, -f.s, -f.s, f.s, f.s, GOLD);
    c.beginPath(); c.moveTo(-f.s, -f.s * .3); c.lineTo(f.s * .2, -f.s * .8); c.lineTo(f.s, f.s * .2); c.lineTo(-f.s * .1, f.s * .7); c.closePath(); c.fill(); c.restore();
  });
  c.restore();
}

/* ------------------------------------------------------------------ photos (Unsplash, voir images/chrone/CREDITS.txt) */
const PHOTOS = { hero: 'heritage-or.jpg', mvt: 'mouvement.jpg', ivoire: 'ivoire.jpg', sign: 'signature.jpg', t0: 'trio-or.jpg', t1: 'trio-acier.jpg', t2: 'trio-plongee.jpg' };
Object.entries(PHOTOS).forEach(([k, f]) => {
  const im = new Image(); im.decoding = 'async';
  im.onload = () => { imgs[k] = im; dirty = true; };
  im.src = new URL('../images/chrone/' + f, import.meta.url).href;
});
// point de mise au point de chaque photo (en fraction de l'image) : le cadran
const FOC = { hero: [.465, .385], mvt: [.5, .42], ivoire: [.47, .5], sign: [.4, .45] };
const HS = 1.15, HR = 150;                    // écran I : échelle de la photo et rayon des aiguilles posées sur le cadran
// photo plein écran : son point (fx, fy) arrive en (cx, cy) ; s = 1 → la photo couvre juste l'écran
function shot(c, k, s, a = 1, cx = CW / 2, cy = WY, f = FOC[k]) {
  const im = imgs[k]; if (!im || a <= 0) return;
  const w = CW * s, h = CH * s;
  let x = cx - f[0] * w, y = cy - f[1] * h;
  if (s >= 1) { x = clamp(x, CW - w, 0); y = clamp(y, CH - h, 0); }
  c.save(); c.globalAlpha *= a; c.drawImage(im, x, y, w, h); c.restore();
}
function zoomBlur(c, k, s, amt, a = 1) {     // flou de zoom radial : la même photo, plusieurs fois, de plus en plus grande
  shot(c, k, s, a);
  if (amt <= .01) return;
  for (let j = 1; j <= 6; j++) shot(c, k, s * (1 + amt * j * .045), a * .2);
}
function flare(c, x, y, a) {                  // éclat de lumière dorée (sur la couronne)
  if (a <= 0) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  let r = c.createRadialGradient(x, y, 0, x, y, 300);
  r.addColorStop(0, `rgba(255,244,214,${a})`); r.addColorStop(.12, `rgba(255,214,140,${a * .7})`); r.addColorStop(1, 'rgba(255,170,60,0)');
  c.fillStyle = r; c.fillRect(x - 300, y - 300, 600, 600);
  r = c.createLinearGradient(x - CW, 0, x + CW, 0);
  r.addColorStop(0, 'rgba(255,200,120,0)'); r.addColorStop(.5, `rgba(255,226,170,${a * .8})`); r.addColorStop(1, 'rgba(255,200,120,0)');
  c.fillStyle = r; c.fillRect(x - CW, y - 3, CW * 2, 6);
  c.restore();
}
function waves(c, p, t) {                     // ondes de lumière dorée (passage II → III)
  const a = Math.sin(Math.PI * p); if (a <= .01) return;
  c.save(); c.globalAlpha = a;
  for (let k = 0; k < 8; k++) {
    c.beginPath();
    for (let x = -20; x <= CW + 20; x += 10) {
      const y = WY + (k - 3.5) * 52 + Math.sin(x * .011 + t * 1.3 + k * .8 + p * 5) * (40 + k * 10) * (.4 + a * .6);
      x === -20 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    glowStroke(c, 2 + (k % 3) * .8, `rgba(255,${206 - k * 7},${130 - k * 8},.85)`, 22);
  }
  c.restore();
}
function silk(c, t, a, sweep) {               // ruban de soie dorée qui traverse l'écran (écran IV)
  if (a <= 0) return;
  c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter';
  c.beginPath(); c.rect(-10, 0, (CW + 20) * sweep, CH); c.clip();
  for (let k = 0; k < 34; k++) {
    const q = k / 33, ph = t * .7;
    c.beginPath(); c.moveTo(-80, WY + 330 + q * 90);
    c.bezierCurveTo(CW * .28, WY - 300 + Math.sin(ph + q * 1.4) * 90 + q * 60, CW * .66, WY + 330 + Math.cos(ph * .8 + q) * 90 - q * 40, CW + 80, WY - 150 + q * 70);
    c.lineWidth = 2.2; c.strokeStyle = `rgba(255,${190 + Math.round(q * 50)},${110 + Math.round(q * 60)},${.07 + .14 * Math.sin(Math.PI * q)})`; c.stroke();
  }
  c.restore();
}

/* ------------------------------------------------------------------ mise en page de l'écran */
const WY = CH * .44;                         // hauteur du cadran
const TEXTS = [['TIMELESS', 'BY DESIGN.'], ['ENGINEERED TO', 'PERFECTION.'], ['A MASTERPIECE', 'IN EVERY DETAIL.'], ['FIND YOUR', 'SIGNATURE.'], ['MAKE EVERY', 'SECOND COUNT.']];
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

function bg(c, ivory) {
  const dark = c.createRadialGradient(CW / 2, WY, 40, CW / 2, WY, CH * .75); dark.addColorStop(0, '#231d15'); dark.addColorStop(1, '#070605');
  c.fillStyle = dark; c.fillRect(0, 0, CW, CH);
  if (ivory > 0) {
    const lg = c.createRadialGradient(CW / 2, WY, 40, CW / 2, WY, CH * .8); lg.addColorStop(0, '#F6F1E7'); lg.addColorStop(1, '#E2D9C6');
    c.globalAlpha = ivory; c.fillStyle = lg; c.fillRect(0, 0, CW, CH); c.globalAlpha = 1;
  }
}
function tagline(c, i, e, out, col) {        // texte en bas à gauche : monte en entrant, part vers le haut en sortant
  if (e <= 0 || out >= 1) return;
  const [l1, l2] = TEXTS[i], size = 78;
  [l1, l2].forEach((tx, k) => {
    const y = CH - 290 + k * size * 1.02;
    c.save(); c.beginPath(); c.rect(0, y - size, CW, size * 1.2); c.clip();
    c.font = `400 ${size}px ${SERIF}`; ls(c, 1); c.fillStyle = col;
    const ek = seg(e, k * .15, .85 + k * .15), ok = seg(out, k * .1, .8 + k * .1);
    c.fillText(tx, 54, y + (1 - eo(ek)) * size * 1.1 - eio(ok) * size * 1.1); ls(c, 0); c.restore();
  });
  c.globalAlpha = e * (1 - out); c.font = `400 34px ${SERIF}`; c.fillStyle = col; c.textAlign = 'right'; c.fillText(ROMAN[i], CW - 54, CH - 214); c.textAlign = 'left';
  if (i === 4) {   // bouton doré du dernier écran
    c.fillStyle = C.gold; rr(c, 54, CH - 150, 420, 70, 4); c.fill();
    c.fillStyle = '#1a150d'; c.font = `600 20px ${SANS}`; ls(c, 4); c.fillText('DISCOVER THE COLLECTION', 82, CH - 108); ls(c, 0);
  }
  c.globalAlpha = 1;
}
function nav(c, a, ivory) {
  if (a <= 0) return;
  const col = mix('#EDE6D6', '#221D16', ivory);
  c.globalAlpha = a;
  c.font = `400 44px ${SERIF}`; ls(c, 6); c.fillStyle = col; c.fillText('CHRONÉ', 54, 196); ls(c, 0);
  c.fillStyle = C.gold; rr(c, CW - 230, 156, 176, 58, 3); c.fill();
  c.fillStyle = '#1a150d'; c.font = `600 22px ${SANS}`; ls(c, 2); c.fillText('Discover', CW - 196, 194); ls(c, 0);
  c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(CW - 300, 176); c.lineTo(CW - 266, 176); c.moveTo(CW - 300, 194); c.lineTo(CW - 266, 194); c.stroke();
  c.globalAlpha = 1;
}

// les cinq écrans ; kf va de 0 (écran I) à 4 (écran V), les transitions sont entre deux entiers
function scene(c, kf, t, live) {
  const i = Math.min(3, Math.floor(kf)), p = kf - i, cx = CW / 2;
  let ivory = 0;
  if (kf > 1.5 && kf < 2) ivory = ss((kf - 1.5) / .4);
  else if (kf >= 2 && kf < 3) ivory = 1 - ss((p - .2) / .45);
  bg(c, 0);
  const breathe = Math.sin(t * .35) * .015;

  // I : la montre dorée ; I → II : la caméra plonge dans le cadran, éclat sur la couronne, le mouvement apparaît
  if (kf < 1) {
    const z = HS * (1 + ei(p) * 4.5) + breathe, am = ss((p - .42) / .45);
    shot(c, 'hero', z, 1 - ss((p - .6) / .35));
    flare(c, cx + .17 * CW * z, WY - .01 * CH * z, Math.sin(Math.PI * seg(p, .08, .7)) * .9);
    if (am > 0) { zoomBlur(c, 'mvt', 1.05 + (1 - eo(seg(p, .42, 1))) * .9, (1 - am) * 2, am); gears(c, cx, WY, .5 + .9 * eo(seg(p, .5, 1)), am * .35, t); }
  }
  // II : le mouvement, rouages qui dérivent ; II → III : zoom radial, ondes dorées, fond qui devient crème
  else if (kf < 2) {
    const zb = Math.sin(Math.PI * seg(p, 0, .55));
    zoomBlur(c, 'mvt', 1.05 + breathe + ei(seg(p, 0, .6)) * .6, zb, 1);
    gears(c, cx, WY, 1.4 + p * .8, .35 * (1 - ss(p / .35)), t);
    if (ivory > 0) { c.globalAlpha = ivory; bg(c, 1); c.globalAlpha = 1; }
    waves(c, seg(p, .15, .95), t);
    const ai = ss((p - .6) / .4);
    if (ai > 0) shot(c, 'ivoire', 1.06 + (1 - eo(seg(p, .6, 1))) * .25 + breathe, ai);
  }
  // III : la montre sur fond crème, lent travelling avant ; III → IV : des ondes comme sur l'eau révèlent les trois montres
  else if (kf < 3) {
    const s3 = 1.06 + breathe + eo(p) * .05;
    bg(c, 1); shot(c, 'ivoire', s3);
    if (p > 0) {
      const R = Math.max(1, eio(p) * CH * 1.05);
      // anneaux de réfraction : la photo crème est légèrement grossie dans chaque anneau
      for (let k = 0; k < 4; k++) {
        const r0 = R + k * 46, r1 = r0 + 30;
        c.save(); c.beginPath(); c.arc(cx, WY, r1, 0, 7); c.arc(cx, WY, r0, 0, 7, true); c.clip();
        shot(c, 'ivoire', s3 * (1 + .05 * (4 - k) * (1 - p))); c.restore();
      }
      c.save(); c.beginPath(); c.arc(cx, WY, R, 0, 7); c.clip(); bg(c, 0); trio(c, t, 1, 0, 1.12 - .12 * eo(p)); c.restore();
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(cx, WY, Math.max(1, R + k * 46), 0, 7); c.strokeStyle = `rgba(255,236,196,${.5 * (1 - k / 5) * Math.sin(Math.PI * p)})`; c.lineWidth = 4 - k * .6; c.stroke(); }
      c.restore();
    }
  }
  // IV : trois montres en colonnes + ruban de soie ; IV → V : les montres se rejoignent en une seule, éclats d'or
  else {
    const m = ss(seg(p, .05, .6));
    trio(c, t, 1, m, 1);
    silk(c, t, 1 - ss((p - .3) / .5), kf >= 4 ? 1 : eo(clamp(.35 + (kf - 3) * 2.5)));
    const as = ss((p - .35) / .5);
    if (as > 0) shot(c, 'sign', 1.05 + (1 - eo(seg(p, .35, 1))) * .35 + breathe, as);
    flakes(c, cx, WY, 230, t, ss((p - .5) / .4));
  }

  edges(c, ivory);
  const col = mix('#EDE6D6', '#221D16', ivory);
  if (p < .001 || kf >= 4) tagline(c, Math.round(kf), 1, 0, col);
  else { tagline(c, i, 1, seg(p, 0, .5), col); tagline(c, i + 1, seg(p, .5, 1), 0, col); }
  nav(c, 1, ivory);
  return ivory;
}
function edges(c, ivory) {
  const [r, gg, b] = hex(mix('#070605', '#E2D9C6', ivory).replace(/rgb\((\d+),(\d+),(\d+)\)/, (_, x, y, z) => '#' + [x, y, z].map(v => (+v).toString(16).padStart(2, '0')).join(''))), col = k => `rgba(${r},${gg},${b},${k})`;
  let gr = c.createLinearGradient(0, CH - 620, 0, CH - 250); gr.addColorStop(0, col(0)); gr.addColorStop(1, col(.94)); c.fillStyle = gr; c.fillRect(0, CH - 620, CW, 370);
  c.fillStyle = col(.94); c.fillRect(0, CH - 250, CW, 250);
  gr = c.createLinearGradient(0, 110, 0, 340); gr.addColorStop(0, col(.9)); gr.addColorStop(1, col(0)); c.fillStyle = gr; c.fillRect(0, 110, CW, 230);
  c.fillStyle = col(.9); c.fillRect(0, 0, CW, 110);
}
const softCache = {};
function soft(k) {                            // copie de la photo dont les quatre bords deviennent transparents
  if (softCache[k]) return softCache[k];
  const im = imgs[k], o = off(im.width, im.height), x = o.getContext('2d');
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'destination-in';
  [[0, 0, 0, o.height], [0, 0, o.width, 0]].forEach(([a, b, c2, d]) => {
    const gr = x.createLinearGradient(a, b, c2, d);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.2, '#000'); gr.addColorStop(.8, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, o.width, o.height);
  });
  return (softCache[k] = o);
}
// trois photos en colonnes séparées par de fins filets ; m = 0 → 1 : les colonnes glissent vers le centre et s'effacent
function trio(c, t, a, m = 0, z = 1) {
  if (a <= 0) return;
  const cw = CW / 3, names = ['HÉRITAGE OR', 'CHRONO ACIER', 'PLONGÉE NOIRE'], prices = ['8 400 €', '12 900 €', '9 600 €'];
  const ph = 690, pw = ph * .4, top = WY - ph * .52;
  c.save(); c.globalAlpha *= a;
  c.strokeStyle = `rgba(237,230,214,${.14 * (1 - m)})`; c.lineWidth = 2;
  for (const x of [cw, cw * 2]) { c.beginPath(); c.moveTo(x, top - 40); c.lineTo(x, top + ph + 190); c.stroke(); }
  for (let k = 0; k < 3; k++) {
    const im = imgs['t' + k]; if (!im) continue;
    const x0 = cw * (k + .5), x = lerp(x0, CW / 2, m * (k === 1 ? 0 : .8));
    const turn = Math.cos(t * .5 + k * 2.1) * .06;            // les montres tournent doucement sur elles-mêmes
    const sx = (1 - Math.abs(turn)) * z, fy = Math.sin(t * .8 + k * 1.7) * 8;
    c.save(); c.globalAlpha *= 1 - ss((m - (k === 1 ? .55 : .1)) / .4);
    c.translate(x, top + ph / 2 + fy); c.transform(sx, turn * .4, 0, z, 0, 0);
    c.drawImage(soft('t' + k), -pw / 2, -ph / 2, pw, ph);     // bords fondus dans le fond
    c.restore();
    c.globalAlpha = a * (1 - ss(m / .35));
    c.textAlign = 'center';
    c.font = `600 15px ${SANS}`; ls(c, 3); c.fillStyle = 'rgba(237,230,214,.8)'; c.fillText(names[k], x0, top + ph + 56); ls(c, 0);
    c.font = `400 26px ${SERIF}`; c.fillStyle = C.gold; c.fillText(prices[k], x0, top + ph + 96);
    c.textAlign = 'left'; c.globalAlpha = a;
  }
  c.restore();
}

/* ------------------------------------------------------------------ construction en quatre étapes */
function note(txt, x, y, P) {
  const a = E(P.w, y) * (1 - eo(seg(P.d, 0, .3)));
  if (a <= 0) return;
  g.globalAlpha = a * .9; g.fillStyle = C.note; g.font = `600 17px ${MONO}`; ls(g, 2); g.fillText(txt, x, y); g.globalAlpha = 1; ls(g, 0);
}
function wbar(x, y, w, h, P, fade) {         // barre grise du wireframe, qui s'efface quand le vrai élément arrive
  const ew = E(P.w, y); if (ew <= 0 || fade >= 1) return;
  g.globalAlpha = 1 - fade; g.fillStyle = mix('#DAD8D4', '#2a251d', eo(seg(P.d, 0, .4))); rr(g, x, y, w * ew, h, Math.min(h / 2, 8)); g.fill(); g.globalAlpha = 1;
}
function drawStatus(col) {
  g.fillStyle = col; g.font = `600 36px ${SANS}`; ls(g, 0); g.fillText('9:41', 96, 82);
  const x = CW - 214, y = 58;
  for (let i = 0; i < 4; i++) { rr(g, x + i * 13, y + 18 - i * 6, 9, 8 + i * 6, 2); g.fill(); }
  g.strokeStyle = col; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + 82, y + 30, 6 + i * 8, -Math.PI * .75, -Math.PI * .25); g.stroke(); }
  g.globalAlpha = .45; rr(g, x + 114, y + 2, 54, 27, 8); g.lineWidth = 2.5; g.stroke(); g.globalAlpha = 1;
  rr(g, x + 118, y + 6, 40, 19, 5); g.fill();
}
function drawLogo(a, w) {
  g.save(); g.globalAlpha = a;
  const s = 1 - .25 * eo(seg(w, 0, .25)), cy = CH * .46 - (1 - a) * 60;
  g.translate(CW / 2, cy); g.scale(s, s);
  const L = 190; g.save(); g.translate(-L / 2, -L / 2 - 70); g.scale(L / 64, L / 64); g.fillStyle = '#111'; g.fill(LOGO); g.restore();
  g.fillStyle = '#111';
  g.font = `400 92px ${BIG}`; ls(g, 1); const w1 = g.measureText('OBTURA').width;
  g.font = `300 70px ${SANS}`; ls(g, -1); const w2 = g.measureText('Studio').width;
  const x0 = -(w1 + 18 + w2) / 2;
  g.font = `400 92px ${BIG}`; ls(g, 1); g.fillText('OBTURA', x0, 150);
  g.font = `300 70px ${SANS}`; ls(g, -1); g.fillText('Studio', x0 + w1 + 18, 150);
  ls(g, 4); g.font = `500 19px ${MONO}`; g.fillStyle = '#8b8b8b'; g.textAlign = 'center';
  g.fillText('CRÉATION DE SITES WEB', 0, 228);
  g.restore(); g.textAlign = 'left'; ls(g, 0);
}

function drawSite(P) {
  const { w, d, c, a, t } = P;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textAlign = 'left'; ls(g, 0);

  // étape 4 : le site vit, les cinq écrans s'enchaînent (chaque écran se pose un moment)
  if (a > 0) {
    const x = clamp(a * 1.04) * 4, i = Math.min(3, Math.floor(x)), f = x - i;
    const kf = x >= 4 ? 4 : i + ss((f - .35) / .65);
    const ivory = scene(g, kf, t, true);
    drawStatus(mix('#EDE6D6', '#221D16', ivory));
    return;
  }

  // étapes 1 à 3 : l'écran I se construit
  const dark = eo(seg(d, 0, .3));
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, CW, CH);
  if (dark > 0) { g.globalAlpha = dark; bg(g, 0); g.globalAlpha = 1; }
  const la = 1 - eo(seg(w, 0, .2));
  if (la > 0) drawLogo(la, w);
  if (w <= 0) { g.fillStyle = '#111'; drawStatus('#111'); return; }

  // fil de fer
  const ed = eo(seg(d, 0, .6));
  wbar(54, 166, 220, 36, P, ed); wbar(CW - 230, 156, 176, 58, P, ed); wbar(CW - 300, 170, 34, 30, P, ed);
  note('NAV', 300, 192, P);
  {
    const ew = E(w, 500), R = 250;
    if (ew > 0 && ed < 1) {
      g.globalAlpha = 1 - ed; g.strokeStyle = C.wire; g.lineWidth = 3;
      g.beginPath(); g.arc(CW / 2, WY, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ew); g.stroke();
      g.beginPath(); g.moveTo(CW / 2 - R * .7 * ew, WY - R * .7 * ew); g.lineTo(CW / 2 + R * .7 * ew, WY + R * .7 * ew); g.moveTo(CW / 2 + R * .7 * ew, WY - R * .7 * ew); g.lineTo(CW / 2 - R * .7 * ew, WY + R * .7 * ew); g.stroke();
      g.strokeRect(CW / 2 - R * .38, WY - R * 2.2, R * .76, R * 1.45 * ew); g.strokeRect(CW / 2 - R * .38, WY + R * .75, R * .76, R * 1.45 * ew);
      g.globalAlpha = 1;
    }
    note('PRODUIT — OBJET 3D', CW / 2 - 150, WY - R - 30, P);
  }
  wbar(54, CH - 350, 520, 66, P, ed); wbar(54, CH - 270, 600, 66, P, ed); wbar(CW - 90, CH - 250, 36, 40, P, ed);
  note('TITRE ÉCRAN', 54, CH - 370, P); note('I / V', CW - 150, CH - 270, P);

  // identité : fond nuit, typographie, contour doré de la montre
  if (d > 0) {
    nav(g, E(d, 180), 0);
    const eg = E(d, 500) * (1 - eo(seg(c, .1, .5)));
    if (eg > 0) { g.globalAlpha = eg; g.strokeStyle = C.gold; g.lineWidth = 2; g.beginPath(); g.arc(CW / 2, WY, HR * 1.12, 0, 7); g.stroke(); g.beginPath(); g.arc(CW / 2, WY, HR * .95, 0, 7); g.stroke(); g.globalAlpha = 1; }
    tagline(g, 0, E(d, CH - 300), 0, C.text);
  }
  // contenu : d'abord les aiguilles, puis la montre entière qui se révèle
  if (c > 0) {
    const eb = eo(seg(c, .25, .85));
    if (eb > 0) { g.save(); g.beginPath(); g.arc(CW / 2, WY, 60 + eb * 1500, 0, 7); g.clip(); shot(g, 'hero', HS * (1.1 - .1 * eb), eb); g.restore(); edges(g, 0); nav(g, 1, 0); tagline(g, 0, 1, 0, C.text); }
    watch(g, 'gold', CW / 2, WY, HR, 0, eo(seg(c, 0, .2)) * (1 - ss((c - .55) / .3)), c * 20, true);
  }
  drawStatus(mix('#111111', '#EDE6D6', dark));
}

/* ====================================================== cartes flottantes (2D) */
const CARD_W = 600, CARD_H = 380;
// photo de montre aux bords fondus sur une carte ; tant qu'elle n'est pas chargée, la montre dessinée la remplace
function photoOr(x, k, cx, cy, h, fallback) { if (!imgs[k]) return fallback(); x.drawImage(soft(k), cx - h * .2, cy - h / 2, h * .4, h); }
function card(draw) {
  const c = document.createElement('canvas'); c.width = CARD_W; c.height = CARD_H;
  const x = c.getContext('2d');
  const paint = () => {
    x.clearRect(0, 0, CARD_W, CARD_H);
    x.save(); x.shadowColor = 'rgba(0,0,0,.13)'; x.shadowBlur = 26; x.shadowOffsetY = 10;
    rr(x, 24, 20, CARD_W - 48, CARD_H - 52, 30); x.fillStyle = '#FFFFFF'; x.fill(); x.restore();
    x.save(); rr(x, 24, 20, CARD_W - 48, CARD_H - 52, 30); x.clip(); draw(x, 24, 20, CARD_W - 48, CARD_H - 52); x.restore();
  };
  paint();
  return { canvas: c, paint };
}
function cardLabel(x, t, X, Y, col = '#8a8a8a') { x.font = `500 17px ${MONO}`; ls(x, 3); x.fillStyle = col; x.fillText(t, X, Y); ls(x, 0); }
const CARDS = [
  [ // 01 Structure
    card((x, X, Y) => { cardLabel(x, 'ARBORESCENCE', X + 34, Y + 52);
      const box = (bx, by, t, dark) => { rr(x, bx, by, 140, 54, 14); x.fillStyle = dark ? '#1C1C1C' : '#EEECE8'; x.fill(); x.fillStyle = dark ? '#fff' : '#333'; x.font = `500 21px ${SANS}`; x.textAlign = 'center'; x.fillText(t, bx + 70, by + 35); x.textAlign = 'left'; };
      x.strokeStyle = '#bdbab4'; x.lineWidth = 2; x.beginPath(); x.moveTo(X + 276, Y + 140); x.lineTo(X + 276, Y + 170); x.moveTo(X + 106, Y + 170); x.lineTo(X + 446, Y + 170);
      for (const k of [106, 276, 446]) { x.moveTo(X + k, Y + 170); x.lineTo(X + k, Y + 200); } x.stroke();
      box(X + 206, Y + 86, 'Accueil', true); box(X + 36, Y + 200, 'Chambres'); box(X + 206, Y + 200, 'Séjour'); box(X + 376, Y + 200, 'Contact'); }),
    card((x, X, Y, W, H) => { cardLabel(x, 'WIREFRAME', X + 34, Y + 52); x.strokeStyle = '#c4c1bb'; x.lineWidth = 2.5;
      rr(x, X + 34, Y + 80, 220, 200, 14); x.stroke(); x.beginPath(); x.moveTo(X + 34, Y + 80); x.lineTo(X + 254, Y + 280); x.moveTo(X + 254, Y + 80); x.lineTo(X + 34, Y + 280); x.stroke();
      x.fillStyle = '#E4E1DC'; [[280, 92, 220, 26], [280, 136, 180, 26], [280, 196, 230, 12], [280, 220, 200, 12], [280, 244, 120, 12]].forEach(r => { rr(x, X + r[0], Y + r[1], r[2], r[3], r[3] / 2); x.fill(); });
      x.fillStyle = '#5470F0'; x.font = `500 15px ${MONO}`; x.fillText('IMG', X + 48, Y + 106); }),
    card((x, X, Y) => { cardLabel(x, 'MOBILE D\'ABORD', X + 34, Y + 52);
      x.strokeStyle = '#1C1C1C'; x.lineWidth = 3; rr(x, X + 40, Y + 84, 110, 210, 22); x.stroke(); rr(x, X + 78, Y + 96, 34, 10, 5); x.fillStyle = '#1C1C1C'; x.fill();
      x.font = `500 74px ${SANS}`; ls(x, -3); x.fillText('390', X + 186, Y + 190); ls(x, 0); x.font = `400 26px ${SANS}`; x.fillStyle = '#777'; x.fillText('pixels, la base de tout', X + 190, Y + 236); }),
  ],
  [ // 02 Identité
    card((x, X, Y) => { cardLabel(x, 'COULEURS', X + 34, Y + 52);
      [['#0A0907', 'NUIT'], ['#C9A45C', 'OR'], ['#EFE9DC', 'IVOIRE'], ['#B9BDC2', 'ACIER']].forEach(([c, n], i) => {
        x.beginPath(); x.arc(X + 92 + i * 124, Y + 160, 50, 0, 7); x.fillStyle = c; x.fill(); x.strokeStyle = 'rgba(0,0,0,.1)'; x.lineWidth = 2; x.stroke();
        x.font = `600 15px ${MONO}`; ls(x, 2); x.fillStyle = '#777'; x.textAlign = 'center'; x.fillText(n, X + 92 + i * 124, Y + 248); x.fillText(c, X + 92 + i * 124, Y + 272); x.textAlign = 'left'; ls(x, 0); }); }),
    card((x, X, Y) => { cardLabel(x, 'TYPOGRAPHIE', X + 34, Y + 52);
      x.fillStyle = '#0A0907'; x.font = `400 150px ${SERIF}`; x.fillText('Aa', X + 30, Y + 238);
      x.font = `400 34px ${SERIF}`; ls(x, 4); x.fillText('CHRONÉ', X + 250, Y + 150); ls(x, 0);
      x.font = `400 26px ${SERIF}`; x.fillStyle = '#9A7A3C'; x.fillText('Instrument Serif', X + 250, Y + 196);
      x.font = `500 22px ${SANS}`; x.fillStyle = '#777'; x.fillText('Capitales espacées', X + 250, Y + 236); }),
    card((x, X, Y, W, H) => { x.fillStyle = '#0A0907'; x.fillRect(X, Y, W, H); cardLabel(x, 'COMPOSANTS', X + 34, Y + 52, '#8E8778');
      x.fillStyle = '#C9A45C'; rr(x, X + 36, Y + 100, 190, 64, 3); x.fill(); x.fillStyle = '#1a150d'; x.font = `600 24px ${SANS}`; ls(x, 2); x.fillText('Discover', X + 74, Y + 141); ls(x, 0);
      x.fillStyle = '#EDE6D6'; x.font = `400 40px ${SERIF}`; ls(x, 2); x.fillText('TIMELESS', X + 36, Y + 240); ls(x, 0);
      x.font = `400 30px ${SERIF}`; x.textAlign = 'right'; x.fillText('I', X + W - 40, Y + 240); x.textAlign = 'left'; }),
  ],
  [ // 03 Contenu
    card((x, X, Y, W, H) => { const gr = x.createRadialGradient(X + W / 2, Y + H / 2, 10, X + W / 2, Y + H / 2, W * .6); gr.addColorStop(0, '#2a2218'); gr.addColorStop(1, '#0A0907'); x.fillStyle = gr; x.fillRect(X, Y, W, H);
      photoOr(x, 't0', X + W * .32, Y + H / 2, H, () => watch(x, 'gold', X + W * .32, Y + H / 2, 100, -.15, 1, 0)); x.fillStyle = '#EDE6D6'; x.font = `400 30px ${SERIF}`; ls(x, 3); x.fillText('HERITAGE', X + W * .58, Y + H / 2 - 6); ls(x, 0);
      x.font = `500 18px ${SANS}`; x.fillStyle = '#C9A45C'; x.fillText('Or jaune · 39 mm', X + W * .58, Y + H / 2 + 30); }),
    card((x, X, Y, W, H) => { x.fillStyle = '#0A0907'; x.fillRect(X, Y, W, H);
      photoOr(x, 't1', X + W * .3, Y + H / 2, H, () => watch(x, 'steel', X + W * .3, Y + H / 2, 96, .1, 1, 0));
      photoOr(x, 't2', X + W * .72, Y + H / 2, H, () => watch(x, 'diver', X + W * .72, Y + H / 2, 96, -.1, 1, 0)); }),
    card((x, X, Y, W, H) => { x.fillStyle = '#0A0907'; x.fillRect(X, Y, W, H); cardLabel(x, 'TEXTES', X + 34, Y + 52, '#8E8778');
      x.fillStyle = '#EDE6D6'; x.font = `400 42px ${SERIF}`; ls(x, 2); x.fillText('A MASTERPIECE', X + 34, Y + 140); x.fillText('IN EVERY DETAIL.', X + 34, Y + 190); ls(x, 0);
      x.font = `400 20px ${SANS}`; x.fillStyle = '#8E8778'; x.fillText('Cinq écrans, cinq phrases', X + 34, Y + 256); }),
  ],
  [ // 04 Mouvement
    card((x, X, Y) => { cardLabel(x, 'PERFORMANCE', X + 34, Y + 52);
      x.lineWidth = 14; x.lineCap = 'round'; x.strokeStyle = '#E6EFE3'; x.beginPath(); x.arc(X + 130, Y + 180, 78, 0, 7); x.stroke();
      x.strokeStyle = '#3FA35A'; x.beginPath(); x.arc(X + 130, Y + 180, 78, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * .98); x.stroke();
      x.fillStyle = '#2b7a42'; x.font = `600 56px ${SANS}`; x.textAlign = 'center'; x.fillText('98', X + 130, Y + 200); x.textAlign = 'left';
      x.fillStyle = '#2E2823'; x.font = `500 30px ${SANS}`; x.fillText('Chargement', X + 250, Y + 168); x.font = `400 24px ${SANS}`; x.fillStyle = '#888'; x.fillText('en moins d\'une seconde', X + 250, Y + 206); }),
    card((x, X, Y) => { cardLabel(x, 'MISE EN LIGNE', X + 34, Y + 52);
      rr(x, X + 34, Y + 96, 400, 84, 42); x.fillStyle = '#1C1C1C'; x.fill(); x.fillStyle = '#7BD389'; x.beginPath(); x.arc(X + 80, Y + 138, 10, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = `500 28px ${SANS}`; x.fillText('En ligne · chroné', X + 106, Y + 148);
      x.fillStyle = '#888'; x.font = `400 22px ${SANS}`; x.fillText('Nom de domaine, hébergement, HTTPS', X + 36, Y + 240); }),
    card((x, X, Y) => { cardLabel(x, 'SUR CHAQUE ÉCRAN', X + 34, Y + 52);
      x.strokeStyle = '#2E2823'; x.lineWidth = 3;
      rr(x, X + 36, Y + 100, 260, 160, 12); x.stroke(); x.beginPath(); x.moveTo(X + 120, Y + 286); x.lineTo(X + 212, Y + 286); x.stroke();
      rr(x, X + 320, Y + 120, 110, 150, 12); x.stroke(); rr(x, X + 456, Y + 150, 62, 120, 12); x.stroke();
      x.fillStyle = '#7F8F6E'; rr(x, X + 56, Y + 122, 110, 14, 7); x.fill(); rr(x, X + 338, Y + 140, 60, 10, 5); x.fill(); rr(x, X + 468, Y + 168, 34, 8, 4); x.fill(); }),
  ],
];
// position de départ (autour du téléphone) et point d'arrivée sur l'écran
const CARD_FROM = [[.66, .46, .32, -.18], [-.68, .02, .42, .16], [.6, -.5, .2, -.12]];
const CARD_TO_Y = [.32, 0, -.34];

/* ===================================================================== 3D */
let SEC, STICK, renderer;


function startFallback() {
  SEC.classList.add('no-gl');
  SEC.querySelector('.ph-fb-phone').prepend(scr);
  commonLoop(u => { renderScreen(u, performance.now() / 1000); });
}

function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
function planeFromShape(w, h, r, seg = 24) {
  const geo = new THREE.ShapeGeometry(roundedShape(w, h, r), seg);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return geo;
}

let screenTex, renderScreen;
function start3D() {
  const mobile = TOUCH || STICK.clientWidth < 760;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
  camera.position.set(0, 0, 4.3);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .9;
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(2.5, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff3e6, .55); rim.position.set(-3, 1, -2); scene.add(rim);

  const stage = new THREE.Group(); scene.add(stage);
  const phone = new THREE.Group(); phone.rotation.order = 'YXZ'; stage.add(phone);

  // --- coque aluminium (bords arrondis) : iPhone 17 coloris sauge
  const SAGE = new THREE.Color('#3C3D40');   // iPhone 17 noir : aluminium graphite
  const frameMat = new THREE.MeshPhysicalMaterial({ color: SAGE, metalness: .9, roughness: .32, clearcoat: .2, envMapIntensity: 1.1 });
  const BV = .026;
  const body = new THREE.ExtrudeGeometry(roundedShape(PW - BV * 2, PH - BV * 2, PR - BV), {
    depth: PD - BV * 2, bevelEnabled: true, bevelThickness: BV, bevelSize: BV, bevelSegments: 10, curveSegments: 36,
  });
  body.translate(0, 0, -(PD - BV * 2) / 2);
  phone.add(new THREE.Mesh(body, frameMat));

  // --- face avant : verre noir + écran + île dynamique + reflet
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: .08, metalness: 0, clearcoat: 1 });
  const front = new THREE.Mesh(planeFromShape(PW - .02, PH - .02, PR - .01, 32), glassMat);
  front.position.z = PD / 2 + .0004; phone.add(front);

  screenTex = new THREE.CanvasTexture(scr);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  screenTex.generateMipmaps = true; screenTex.minFilter = THREE.LinearMipmapLinearFilter;
  const screen = new THREE.Mesh(planeFromShape(SW, SH, SR, 32), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.z = PD / 2 + .0008; phone.add(screen);

  const island = new THREE.Mesh(planeFromShape(.188, .054, .027, 12), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  island.position.set(0, SH / 2 - .058, PD / 2 + .0012); phone.add(island);

  const sheen = new THREE.Mesh(planeFromShape(SW, SH, SR, 32), new THREE.MeshPhysicalMaterial({
    color: 0x000000, roughness: .06, metalness: 0, clearcoat: 1, clearcoatRoughness: .04,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 1.6,
  }));
  sheen.position.z = PD / 2 + .0016; phone.add(sheen);

  // --- dos : verre givré avec le symbole Obtura
  const backC = document.createElement('canvas'); backC.width = 512; backC.height = Math.round(512 * PH / PW);
  const bR = document.createElement('canvas'); bR.width = backC.width; bR.height = backC.height;
  {
    const b = backC.getContext('2d'), r = bR.getContext('2d');
    b.fillStyle = '#2B2C2F'; b.fillRect(0, 0, backC.width, backC.height);
    r.fillStyle = '#8c8c8c'; r.fillRect(0, 0, bR.width, bR.height);
    const L = 120, cx = backC.width / 2, cy = backC.height / 2;
    for (const [c, col] of [[b, '#38393D'], [r, '#1a1a1a']]) { c.save(); c.translate(cx - L / 2, cy - L / 2); c.scale(L / 64, L / 64); c.fillStyle = col; c.fill(LOGO); c.restore(); }
  }
  const backMap = new THREE.CanvasTexture(backC); backMap.colorSpace = THREE.SRGBColorSpace;
  const backRough = new THREE.CanvasTexture(bR);
  const back = new THREE.Mesh(planeFromShape(PW - .02, PH - .02, PR - .01, 32), new THREE.MeshPhysicalMaterial({
    map: backMap, color: 0xffffff, roughnessMap: backRough, roughness: 1, metalness: 0, clearcoat: .35, clearcoatRoughness: .5,
  }));
  back.rotation.y = Math.PI; back.position.z = -PD / 2 - .0004; phone.add(back);

  // --- bloc photo (iPhone 17 : pastille verticale, deux objectifs)
  const camG = new THREE.Group(); phone.add(camG);
  const plateau = new THREE.ExtrudeGeometry(roundedShape(.2, .37, .1), { depth: .006, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 5, curveSegments: 28 });
  const plat = new THREE.Mesh(plateau, new THREE.MeshPhysicalMaterial({ color: '#26272A', roughness: .18, metalness: .1, clearcoat: 1 }));
  plat.rotation.y = Math.PI; camG.add(plat);
  camG.position.set(PW / 2 - .052 - .1, PH / 2 - .052 - .185, -PD / 2 - .001);
  const ringMat = new THREE.MeshPhysicalMaterial({ color: SAGE, metalness: 1, roughness: .2 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x07080a, roughness: .05, metalness: .2, clearcoat: 1, iridescence: .6, iridescenceIOR: 1.6 });
  for (const ly of [.087, -.087]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(.074, .078, .022, 48), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(0, ly, -.02); camG.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.058, 48), lensMat);
    lens.rotation.y = Math.PI; lens.position.set(0, ly, -.0312); camG.add(lens);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(.026, 32), new THREE.MeshPhysicalMaterial({ color: 0x1b2433, roughness: .02, clearcoat: 1 }));
    inner.rotation.y = Math.PI; inner.position.set(0, ly, -.0316); camG.add(inner);
  }
  const flash = new THREE.Mesh(new THREE.CircleGeometry(.022, 24), new THREE.MeshStandardMaterial({ color: '#f1ead8', roughness: .4 }));
  flash.rotation.y = Math.PI; camG.add(flash);
  flash.position.set(-.16, .09, -.001);

  // --- boutons latéraux
  const btnMat = frameMat;
  const btn = (x, y, h) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.009, h, 4, 12), btnMat); m.position.set(x, y, 0); m.scale.z = 1.6; phone.add(m); };
  btn(-PW / 2 - .003, .43, .06); btn(-PW / 2 - .003, .28, .1); btn(-PW / 2 - .003, .14, .1); btn(PW / 2 + .003, .3, .16); btn(PW / 2 + .003, -.2, .1);

  // --- ombre douce posée derrière
  const shC = document.createElement('canvas'); shC.width = 256; shC.height = 512;
  { const s = shC.getContext('2d'); s.filter = 'blur(26px)'; s.fillStyle = '#000'; rr(s, 60, 60, 136, 392, 40); s.fill(); }
  const shTex = new THREE.CanvasTexture(shC);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(PW * 1.9, PH * 1.38), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: .2, depthWrite: false, toneMapped: false }));
  shadow.position.z = -.9; stage.add(shadow);

  // --- anneau de lumière derrière le téléphone (aux couleurs du site), qui se déroule à chaque étape
  const RING_R = .86, RING_SEG = 360;
  const ringCurve = new THREE.Curve(); ringCurve.getPoint = (t, v = new THREE.Vector3()) => v.set(Math.cos(t * Math.PI * 2) * RING_R, Math.sin(t * Math.PI * 2) * RING_R, 0);
  const ringGeo = (tube) => {
    const geo = new THREE.TubeGeometry(ringCurve, RING_SEG, tube, 10, false);
    const stops = ['#2F45FF', '#7A3CFF', '#FF4F8B', '#FF8A3D'].map(h => new THREE.Color(h));
    const col = [], n = geo.attributes.position.count, uv = geo.attributes.uv;
    for (let k = 0; k < n; k++) {
      const x = uv.getX(k) * (stops.length - 1), i0 = Math.min(stops.length - 2, Math.floor(x));
      const c = stops[i0].clone().lerp(stops[i0 + 1], x - i0); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  };
  const ring = new THREE.Group(); ring.position.set(.05, .06, -.5); stage.add(ring);
  const ringCore = new THREE.Mesh(ringGeo(.011), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true }));
  const ringHalo = new THREE.Mesh(ringGeo(.05), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: .1, depthWrite: false }));
  ring.add(ringHalo, ringCore);
  const ringIdx = ringCore.geometry.index.count;          // les indices suivent le tube : drawRange le déroule
  const setArc = (from, len) => {
    const a = Math.floor(clamp(from) * RING_SEG) * 60, b = Math.floor(clamp(len, 0, 1 - clamp(from)) * RING_SEG) * 60;
    [ringCore, ringHalo].forEach(m => m.geometry.setDrawRange(a, Math.min(b, ringIdx - a)));
  };

  // --- cartes flottantes
  const cardMeshes = CARDS.map(row => row.map(cd => {
    const tex = new THREE.CanvasTexture(cd.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    cd.tex = tex;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5 * CARD_H / CARD_W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    m.visible = false; m.renderOrder = 2; stage.add(m); return m;
  }));
  // les cartes avec photo se redessinent quand les images sont chargées
  const repaintCards = () => CARDS.forEach(r => r.forEach(cd => { cd.paint(); cd.tex.needsUpdate = true; }));

  // --- disposition selon l'écran
  let spread = 1, portrait = false;
  function layout() {
    const w = STICK.clientWidth, h = STICK.clientHeight; renderer.setSize(w, h, false);
    const head = parseFloat(getComputedStyle(SEC).getPropertyValue('--ph-head')) || 70;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), vw = vh * camera.aspect;
    portrait = camera.aspect < .85;
    if (portrait) {
      const s = Math.min(1, (vh * .45) / PH); stage.scale.setScalar(s);
      stage.position.set(0, vh * (.5 - .37 - head / h * .25), 0); spread = Math.min(1, (vw * .5) / (.95 * s));
    } else {
      const s = Math.min(1.05, vw * .36 / (PW * 2.4), vh * .7 / PH); stage.scale.setScalar(s);
      const px = camera.aspect < 1.3 ? -vw * .25 : -vw * .21;
      stage.position.set(px, -vh * head / h * .5, 0); spread = 1;
      STICK.style.setProperty('--px', `${(.5 + px / vw) * 100}%`);
    }
    if (portrait) STICK.style.removeProperty('--px');
  }
  layout(); addEventListener('resize', layout);

  // --- souris : légère inclinaison
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!TOUCH) addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });

  // compile les shaders avant le premier rendu
  renderScreen(0, 0); renderer.compile(scene, camera);

  const T0 = performance.now() / 1000;
  // une « prise de vue » par étape : le téléphone glisse d'une pose à l'autre, comme une caméra qui se déplace
  const POSES = [ // ry, rx, rz, px, py, pz
    [.2, -.04, 0, 0, 0, 0],
    [-.38, .06, .035, .04, .01, .08],
    [.42, -.07, -.045, -.03, 0, .04],
    [-.22, .13, .06, .05, .02, .1],
    [.24, -.03, -.02, 0, 0, 0],
  ];
  const DIR = [0, -1, 1, -1, 1];        // sens du glissement de chaque transition
  let imagesSeen = 0;

  commonLoop((u, t, dt) => {
    // intro au chargement
    const k = REDUCED ? 1 : esin(seg(t - T0, .15, 3.2));
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3);

    let pose = POSES[0].slice(), push = 0, ringTurn = 0, ringLen = .74, ringTilt = 0;
    for (let i = 1; i <= N; i++) {
      const f = esin(seg(u, START(i), START(i) + ROT)); if (f <= 0) break;
      const b = Math.sin(Math.PI * f), d = DIR[i];
      pose = pose.map((v, j) => lerp(v, POSES[i][j], f));
      // au milieu du passage : la caméra s'approche et le téléphone file sur le côté, un peu tourné
      pose[0] += d * .55 * b; pose[2] += d * .05 * b; pose[3] += d * .3 * b; pose[5] += .5 * b; pose[1] += .06 * b;
      push = Math.max(push, b);
      ringTurn += f * Math.PI * .9 * (i % 2 ? 1 : -1);
      ringLen = lerp(ringLen, .12, b) ; ringTilt += .5 * b * d;
    }
    let [ry, rx, rz, px, py, pz] = pose;
    ry += mouse.sx * .14; rx += mouse.sy * .08;
    // fin : le téléphone se tourne un peu vers le texte
    const endT = eo(seg(u, START(N) + ROT + 1.1, TOTAL));
    ry += -.12 * endT; rz += .02 * endT;
    const idle = REDUCED ? 0 : 1;
    py += Math.sin(t * .9) * .012 * idle; rz += Math.sin(t * .6) * .01 * idle;

    phone.rotation.set(rx + (1 - k) * .6, ry - (1 - k) * 1.6, rz + (1 - k) * -.25);
    phone.position.set(px, py - (1 - k) * 2.4, pz - (1 - k) * .8);
    shadow.position.set(.06 + px * .8, -.1 + py, -.9);
    shadow.scale.set(.75 + .25 * Math.abs(Math.cos(ry)), 1, 1);
    shadow.material.opacity = .2 * k * (1 - push * .5);

    // anneau : apparaît après l'intro, tourne doucement, se replie et se redéploie pendant chaque transition
    const kr = REDUCED ? 1 : esin(seg(t - T0, 1.1, 3.4));
    ring.rotation.set(ringTilt * .4 + mouse.sy * .05, ringTilt + mouse.sx * .08, Math.PI * .62 + ringTurn + t * .04 * idle);
    ring.position.x = .05 - px * .35; ring.position.y = .06 + py * .5;
    ring.scale.setScalar(1 + push * .12);
    setArc(0, ringLen * kr);
    ringCore.material.opacity = kr; ringHalo.material.opacity = .1 * kr;

    // cartes : arrivent pendant la rotation, flottent, puis plongent dans l'écran
    for (let i = 1; i <= N; i++) {
      const L = u - START(i);
      cardMeshes[i - 1].forEach((m, j) => {
        const A = seg(L, .15 + j * .08, .65 + j * .08), F = seg(L, .95 + j * .16, 1.4 + j * .16);
        const vis = A > 0 && F < 1;
        m.visible = vis; if (!vis) return;
        const [fx, fy, fz, fr] = CARD_FROM[j], fl = ei(F);
        const bob = Math.sin(t * 1.1 + j * 2) * .02;
        m.position.set(lerp(fx * spread, 0, fl), lerp(fy + bob, CARD_TO_Y[j], fl), lerp(fz, PD / 2 + .02, fl));
        m.rotation.set(lerp(.05 * Math.sin(t + j), 0, fl), lerp(fr - fx * .25, 0, fl), lerp(fr * .4 + bob, 0, fl));
        m.scale.setScalar(eoBack(A) * (1 - .78 * fl) * (portrait ? .85 : 1));
        m.material.opacity = eo(A) * (1 - seg(F, .55, 1));
      });
    }

    const n = Object.keys(imgs).length;
    if (n !== imagesSeen) { imagesSeen = n; repaintCards(); }
    renderScreen(u, t);
    renderer.render(scene, camera);
  });
}

/* ================================================= état de l'écran à l'instant u */
let dirty = true, lastKey = '', lastLive = 0;
renderScreen = (u, t) => {
  const P = { w: build(u, 1), d: build(u, 2), c: build(u, 3), a: build(u, 4), t };
  const key = [P.w, P.d, P.c, P.a].map(v => v.toFixed(4)).join('|');
  const live = P.a > 0 && t - lastLive > 1 / 30;      // pastille animée : 30 i/s suffisent
  if (!dirty && key === lastKey && !live) return;
  if (live) lastLive = t;
  dirty = false; lastKey = key;
  drawSite(P);
  if (screenTex) screenTex.needsUpdate = true;
};

/* ====================================== défilement de la section + textes + boucle */
function commonLoop(frame) {
  // découpe des textes : les titres lettre par lettre, le paragraphe mot par mot
  const gradEms = [];
  SEC.querySelectorAll('.ph-step').forEach(s => {
    let i = 0;
    const split = (el, letters, cls = '') => {
      [...el.childNodes].forEach(ch => {
        if (ch.nodeType === 1) {
          if (ch.tagName === 'EM') { split(ch, letters, 'g'); gradEms.push(ch); }
          else if (ch.tagName !== 'BR') split(ch, letters, cls);
          return;
        }
        if (ch.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.append(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          (letters ? [...p] : [p]).forEach(x => {
            const l = document.createElement('span'); l.className = 'l' + (cls ? ' ' + cls : '');
            l.textContent = x; l.style.setProperty('--i', i++); w.append(l);
          });
          frag.append(w);
        });
        ch.replaceWith(frag);
      });
    };
    s.querySelectorAll('.ph-ttl').forEach(el => split(el, true));
    i = Math.max(i, 8);
    s.querySelectorAll('.ph-txt').forEach(el => split(el, false));
  });
  // dégradé continu malgré les lettres séparées : chaque lettre montre sa part du dégradé
  const placeGrad = () => gradEms.forEach(em => {
    const W = em.offsetWidth, L = [...em.querySelectorAll('.l')];
    const x0 = Math.min(...L.map(l => l.offsetLeft)), x1 = Math.max(...L.map(l => l.offsetLeft + l.offsetWidth));
    L.forEach(l => { l.style.setProperty('--gw', (x1 - x0 || W) + 'px'); l.style.setProperty('--gx', (x0 - l.offsetLeft) + 'px'); });
  });
  placeGrad(); document.fonts.ready.then(placeGrad); addEventListener('resize', placeGrad);

  const steps = [...SEC.querySelectorAll('.ph-step')];
  const bar = SEC.querySelector('.ph-bar i');

  // vitesse plafonnée : 0,5 unité / s hors des tours, 0,26 pendant un tour (un tour complet dure au moins ~3,3 s)
  const MAX_SPEED = .5, MAX_TURN = .26;
  let uS = null, uV = 0, cur = -1, last = performance.now() / 1000, introDone = REDUCED, near = true;
  const t0 = last;
  // hors de l'écran : rien n'est calculé ; au retour, l'animation reprend là où en est le défilement
  new IntersectionObserver(e => { near = e[0].isIntersecting; if (!near) { uS = null; uV = 0; } }, { rootMargin: '10% 0px' }).observe(SEC);

  const loop = now => {
    requestAnimationFrame(loop);
    const t = now / 1000, dt = Math.min(.1, t - last); last = t;
    if (document.hidden || !near) return;
    const span = Math.max(1, SEC.offsetHeight - innerHeight);
    const target = clamp(-SEC.getBoundingClientRect().top / span) * TOTAL;
    if (uS === null) uS = target;
    let turning = 0;
    for (let i = 1; i <= N; i++) turning = Math.max(turning, Math.sin(Math.PI * seg(uS, START(i) - .1, START(i) + ROT + .1)));
    const cap = lerp(MAX_SPEED, MAX_TURN, turning);
    const want = clamp((target - uS) * 2.2, -cap, cap);
    uV += (want - uV) * Math.min(1, dt * 3.5);                 // accélère et freine en douceur
    uS += uV * dt;
    if (Math.abs(target - uS) < 1e-4 && Math.abs(uV) < 1e-3) { uS = target; uV = 0; }
    const u = uS;

    if (!introDone && t - t0 > .55) introDone = true;
    const s = introDone ? stepAt(u) : -1;
    if (s !== cur) {
      cur = s;
      steps.forEach((el, i) => { el.classList.toggle('on', i === s); el.classList.toggle('past', s >= 0 && i < s); });
    }
    if (bar) bar.style.setProperty('--p', clamp(u / (TOTAL - .5)).toFixed(4));
    SEC.classList.toggle('moved', u > .05);
    frame(u, t, dt);
  };
  requestAnimationFrame(loop);
}

export function start(sec) {
  if (!sec || SEC) return;
  SEC = sec; STICK = sec.querySelector('.ph-stick');
  sec.style.setProperty('--ph-len', TOTAL + 1);
  sec.classList.add('live');
  try { renderer = new THREE.WebGLRenderer({ canvas: sec.querySelector('.ph-gl'), antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { renderer = null; }
  if (!renderer) startFallback(); else start3D();

  // les polices doivent être prêtes avant de dessiner sur l'écran
  Promise.all([
    document.fonts.load('italic 400 40px "Instrument Serif"'), document.fonts.load('400 40px "Instrument Serif"'),
    document.fonts.load('400 40px "Anton"'), document.fonts.load('300 40px "Inter Tight"'),
    document.fonts.load('500 40px "Inter Tight"'), document.fonts.load('600 40px "Inter Tight"'),
  ]).then(() => { for (const k in watchCache) delete watchCache[k]; dirty = true; CARDS.forEach(r => r.forEach(cd => { cd.paint(); if (cd.tex) cd.tex.needsUpdate = true; })); }).catch(() => {});
}

// pour vérifier les états de l'écran (captures de contrôle) : n'est utilisé par aucune page
export const _apercu = { drawSite, canvas: scr, imgs, kf: (k, t) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; scene(g, k, t, true); } };
