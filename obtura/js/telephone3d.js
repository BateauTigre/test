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
const TOTAL = INTRO + N * STEP + .5;

// avancement de construction de l'étape i (commence quand le dos du téléphone est visible)
const build = (u, i) => clamp((u - (START(i) + ROT * .5)) / 1.15);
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

// le site d'exemple : « Brume », un refuge de montagne. Thème sombre, grands titres condensés, accent feu.
const C = { bg: '#0E0E0C', ink: '#F2EEE6', fire: '#FF6B2C', mute: '#8F8A80', card: '#1B1A17', line: 'rgba(242,238,230,.14)', wire: '#C9C7C3', note: '#5470F0', beige: '#2A2925' };
const SERIF = '"Instrument Serif", Georgia, serif', SANS = '"Inter Tight", Arial, sans-serif', MONO = '"Inter Tight", Arial, sans-serif', BIG = '"Anton", Impact, "Arial Narrow", sans-serif';
const SITE_H = 3840, MAXS = SITE_H - CH;

const imgs = {};
for (const n of ['chalet', 'brume', 'lac', 'canopee']) { const im = new Image(); im.src = `images/telephone/${n}.jpg`; im.onload = () => { imgs[n] = im; dirty = true; }; }

function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ls(c, px) { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; }
function cover(c, im, x, y, w, h, zoom = 1, dy = 0) {
  if (!im) { c.fillStyle = C.beige; c.fillRect(x, y, w, h); return; }
  const s = Math.max(w / im.width, h / im.height) * zoom, iw = im.width * s, ih = im.height * s;
  c.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2 + dy, iw, ih);
}
// apparition d'un élément selon sa hauteur dans la page (les éléments du haut d'abord)
const E = (p, y) => { const k = clamp(y / CH, 0, 1.15) * .42; return eo(seg(p, k, k + .5)); };
const A = (a, x) => { g.globalAlpha = clamp(a); x(); g.globalAlpha = 1; };

// --- briques : chacune se dessine en fil de fer (w), en identité (d), en contenu (c)
function wire(x, y, w, h, r, P, cross) {          // cadre gris du wireframe, qui s'efface quand l'identité arrive
  const ew = E(P.w, y), ed = E(P.d, y);
  if (ew <= 0 || ed >= 1) return;
  g.save(); g.globalAlpha = 1 - ed; g.strokeStyle = C.wire; g.lineWidth = 3;
  rr(g, x, y, w * ew, h, r); g.stroke();
  if (cross) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * ew, y + h * ew); g.moveTo(x + w, y); g.lineTo(x + w - w * ew, y + h * ew); g.stroke(); }
  g.restore();
}
function bar(x, y, w, h, P) {                      // barre de texte factice : grise, puis teintée, puis remplacée par le vrai texte
  const ew = E(P.w, y), ed = E(P.d, y), ec = E(P.c, y);
  if (ew <= 0 || ec >= 1) return;
  g.globalAlpha = 1 - ec; g.fillStyle = mix('#DAD8D4', '#34322E', ed); rr(g, x, y, w * ew, h, h / 2); g.fill(); g.globalAlpha = 1;
}
function note(txt, x, y, P) {                      // annotations bleues du wireframe
  const a = E(P.w, y) * (1 - eo(seg(P.d, 0, .3)));
  if (a <= 0) return;
  g.globalAlpha = a * .9; g.fillStyle = C.note; g.font = `600 17px ${MONO}`; ls(g, 2); g.fillText(txt, x, y); g.globalAlpha = 1; ls(g, 0);
}
function rise(txt, x, y, font, color, e, size) {   // texte qui monte depuis un masque
  if (e <= 0) return;
  g.save(); g.beginPath(); g.rect(x - 20, y - size * 1.05, CW, size * 1.3); g.clip();
  g.font = font; g.fillStyle = color; g.fillText(txt, x, y + (1 - e) * size * 1.1); g.restore();
}
function label(txt, x, y, col, a = 1) { if (a <= 0) return; g.globalAlpha = a; g.font = `600 18px ${MONO}`; ls(g, 4); g.fillStyle = col; g.fillText(txt, x, y); ls(g, 0); g.globalAlpha = 1; }
function photo(name, x, y, w, h, r, P, zoomExtra = 0, dy = 0) {
  const ed = E(P.d, y), ec = E(P.c, y + h * .25);
  if (ed <= 0) return;
  g.save(); rr(g, x, y, w, h, r); g.clip();
  g.globalAlpha = ed; g.fillStyle = C.card; g.fillRect(x, y, w, h); g.globalAlpha = 1;
  if (ec > 0) {
    const hh = h * eio(ec);
    g.beginPath(); g.rect(x, y + h - hh, w, hh); g.clip();
    cover(g, imgs[name], x, y, w, h, 1.2 - .2 * eo(ec) + zoomExtra, dy);
  }
  g.restore();
}
function shade(x, y, w, h, r, a) {                 // dégradé sombre en bas d'une photo, pour lire le texte
  if (a <= 0) return;
  g.save(); rr(g, x, y, w, h, r); g.clip();
  const gr = g.createLinearGradient(0, y + h * .35, 0, y + h); gr.addColorStop(0, 'rgba(14,14,12,0)'); gr.addColorStop(1, 'rgba(14,14,12,.85)');
  g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore(); g.globalAlpha = 1;
}
function badge(cx, cy, r, rot, a) {                // pastille ronde au texte circulaire
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.scale(.6 + .4 * eoBack(a), .6 + .4 * eoBack(a));
  g.fillStyle = C.fire; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.rotate(rot); g.fillStyle = '#0E0E0C'; g.font = `700 17px ${SANS}`; ls(g, 0); g.textAlign = 'center';
  const t = 'RÉSERVEZ · ÉTÉ 2027 · RÉSERVEZ · ÉTÉ 2027 · ', n = t.length;
  for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * Math.PI * 2); g.fillText(t[i], 0, -r + 26); g.restore(); }
  g.rotate(-rot); g.font = `400 46px ${BIG}`; g.fillText('↓', 0, 16);
  g.restore(); g.textAlign = 'left';
}
function fitBig(txt, w) { g.font = `400 100px ${BIG}`; ls(g, 0); return 100 * w / g.measureText(txt).width; }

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

// barre de navigation en pilule (reste en haut quand on défile dans le site)
function drawNav(P, y) {
  const { w, d, c } = P;
  wire(32, y, 796, 80, 40, P);
  bar(70, y + 28, 130, 24, { ...P, c: d }); bar(320, y + 30, 230, 18, { ...P, c: d });
  note('NAV', 690, y + 50, P);
  const ed = E(d, 140);
  if (ed > 0) {
    A(ed, () => { g.fillStyle = 'rgba(30,29,26,.86)'; rr(g, 32, y, 796, 80, 40); g.fill(); g.strokeStyle = C.line; g.lineWidth = 2; g.stroke(); });
    g.globalAlpha = ed; g.font = `400 40px ${BIG}`; ls(g, 1); g.fillStyle = C.ink; g.fillText('BRUME', 70, y + 56); ls(g, 0);
    g.font = `600 16px ${SANS}`; g.fillText('®', 70 + 116, y + 34);
    g.font = `500 24px ${SANS}`; g.fillStyle = 'rgba(242,238,230,.7)'; g.fillText('Séjours', 330, y + 49); g.fillText('Refuge', 448, y + 49); g.fillText('Journal', 560, y + 49);
    g.fillStyle = C.fire; g.beginPath(); g.arc(780, y + 40, 28, 0, 7); g.fill();
    g.fillStyle = '#0E0E0C'; g.font = `600 30px ${SANS}`; g.textAlign = 'center'; g.fillText('↗', 780, y + 51); g.textAlign = 'left';
    g.globalAlpha = 1;
  }
}

function drawSite(P) {
  const { w, d, c, a, t } = P;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textAlign = 'left'; ls(g, 0);
  const dark = eo(seg(d, 0, .3));
  g.fillStyle = mix('#FFFFFF', C.bg, dark); g.fillRect(0, 0, CW, CH);

  const la = 1 - eo(seg(w, 0, .2));
  if (la > 0) drawLogo(la, w);
  if (w <= 0) { g.fillStyle = '#111'; drawStatus('#111'); return; }

  const sy = eio(seg(a, .1, .9)) * MAXS, live = eo(seg(a, 0, .2)), spin = t * .6 * live;
  g.save(); g.translate(0, -sy);

  // --- grande image d'accueil, avec le nom en très grand
  const HX = 24, HY = 222, HW = 812, HH = 1010;
  wire(HX, HY, HW, HH, 48, P, true); note('HERO — IMAGE PLEINE LARGEUR', HX + 30, HY + 50, P);
  photo('chalet', HX, HY, HW, HH, 48, P, .06 * live - sy * .00004, sy * .18);
  shade(HX, HY, HW, HH, 48, E(c, HY + 300));
  label('REFUGE ALPIN — ALT. 1 600 M', HX + 40, HY + 70, C.ink, E(c, HY) * .9);
  badge(704, HY + 140, 92, spin + .3, E(d, HY + 100));
  bar(HX + 40, HY + HH - 250, 720, 190, { ...P, c: d });
  {
    const fs = fitBig('BRUME', HW - 70), e = E(d, HY + HH - 200);
    g.save(); rr(g, HX, HY, HW, HH, 48); g.clip();
    'BRUME'.split('').reduce((x, ch, i) => {
      g.font = `400 ${fs}px ${BIG}`; const cw = g.measureText(ch).width;
      rise(ch, x, HY + HH - 36, `400 ${fs}px ${BIG}`, C.ink, seg(e, i * .1, .6 + i * .1), fs * .86);
      return x + cw;
    }, HX + 34);
    g.restore();
  }

  // --- accroche
  bar(40, 1300, 520, 46, { ...P, c: d }); bar(40, 1366, 360, 46, { ...P, c: d }); bar(40, 1450, 600, 22, P);
  note('H2 + ACCROCHE', 600, 1340, P);
  rise('Dormir au-dessus', 40, 1346, `600 66px ${SANS}`, C.ink, E(d, 1300), 66);
  rise('des nuages.', 40, 1424, `italic 400 82px ${SERIF}`, C.fire, E(d, 1366), 82);
  A(E(c, 1450), () => { g.font = `400 28px ${SANS}`; g.fillStyle = C.mute; g.fillText('Trois chambres, un sauna, et le silence.', 40, 1476); });

  // --- bandeau qui défile
  {
    const y = 1530, ew = E(w, y), ed = E(d, y);
    g.save(); g.translate(CW / 2, y + 60); g.rotate(-.035); g.translate(-CW / 2, -(y + 60));
    if (ed < 1 && ew > 0) { g.globalAlpha = 1 - ed; g.strokeStyle = C.wire; g.lineWidth = 3; g.strokeRect(-20, y, (CW + 40) * ew, 120); g.globalAlpha = 1; }
    if (ed > 0) {
      g.fillStyle = C.fire; g.fillRect(-20, y, (CW + 40) * ed, 120);
      const ec = E(c, y); g.save(); g.beginPath(); g.rect(-20, y, CW + 40, 120); g.clip();
      g.globalAlpha = ec; g.font = `400 66px ${BIG}`; ls(g, 1); g.fillStyle = '#0E0E0C';
      const txt = 'SAUNA  ✦  RANDONNÉE  ✦  FEU DE BOIS  ✦  CIEL ÉTOILÉ  ✦  ', tw = g.measureText(txt).width;
      const off = -((t * 90 * live + a * 900) % tw);
      for (let x = off - 20; x < CW + 20; x += tw) g.fillText(txt, x, y + 86);
      ls(g, 0); g.restore(); g.globalAlpha = 1;
    }
    note('BANDEAU', 40, y - 14, P);
    g.restore();
  }

  // --- deux cartes chambres
  [['brume', 'LA BRUME', '120 €', 24], ['lac', 'LE LAC', '140 €', 438]].forEach(([n, name, price, x], i) => {
    const y = 1720, cw = 398, chh = 560;
    wire(x, y, cw, chh, 36, P, true);
    photo(n, x, y, cw, chh, 36, P, 0, -sy * .05);
    const ec = E(c, y + 100);
    shade(x, y, cw, chh, 36, ec);
    A(ec, () => {
      g.fillStyle = 'rgba(14,14,12,.55)'; rr(g, x + 24, y + 24, 76, 44, 22); g.fill();
      g.fillStyle = C.ink; g.font = `600 22px ${SANS}`; g.fillText(`0${i + 1}`, x + 46, y + 54);
      g.font = `400 58px ${BIG}`; ls(g, 1); g.fillText(name, x + 28, y + chh - 40); ls(g, 0);
      g.fillStyle = C.fire; rr(g, x + cw - 132, y + chh - 88, 108, 52, 26); g.fill();
      g.fillStyle = '#0E0E0C'; g.font = `600 22px ${SANS}`; g.fillText(price, x + cw - 112, y + chh - 54);
    });
  });
  note('CARTES', 40, 1700, P);

  // --- chiffres clés
  {
    const y = 2380;
    bar(40, y, 200, 18, P);
    label('EN CHIFFRES', 40, y + 18, C.mute, E(c, y));
    [['3', 'CHAMBRES'], ['1600', 'MÈTRES'], ['4,9', 'AVIS ★']].forEach(([v, l], i) => {
      const x = 40 + i * 270;
      bar(x, y + 70, 200, 120, P);
      const e = E(d, y + 60 + i * 40);
      if (e > 0) { g.globalAlpha = e; g.fillStyle = C.line; g.fillRect(x, y + 56, 240 * e, 2); g.globalAlpha = 1; }
      rise(v, x, y + 196, `400 140px ${BIG}`, i === 2 ? C.fire : C.ink, E(c, y + 40 + i * 50), 140);
      label(l, x, y + 246, C.mute, E(c, y + 100));
    });
  }

  // --- grande photo et bouton rond
  wire(24, 2720, 812, 640, 48, P, true);
  photo('canopee', 24, 2720, 812, 640, 48, P, 0, -sy * .06);
  {
    const e = E(d, 3000), pulse = 1 + .04 * Math.sin(t * 3) * live;
    if (e > 0) {
      g.save(); g.translate(690, 3330); g.scale(e * pulse, e * pulse); g.fillStyle = C.fire; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.fill();
      g.fillStyle = '#0E0E0C'; g.font = `400 38px ${BIG}`; ls(g, 1); g.textAlign = 'center'; g.fillText('RÉSERVER', 0, 14); ls(g, 0); g.restore(); g.textAlign = 'left';
    }
  }

  // --- pied de page plein
  {
    const y = 3440, ew = E(w, y), ed = E(d, y), ec = E(c, y);
    if (ew > 0) {
      g.globalAlpha = 1 - ed; g.strokeStyle = C.wire; g.lineWidth = 3; g.strokeRect(0, y, CW, SITE_H - y);
      g.globalAlpha = ed; g.fillStyle = C.fire; g.fillRect(0, y, CW, SITE_H - y); g.globalAlpha = 1;
      label('BONJOUR@BRUME.FR', 40, y + 80, '#0E0E0C', ec); label('INSTAGRAM ↗', 560, y + 80, '#0E0E0C', ec);
      const fs = fitBig('BRUME', CW - 80);
      rise('BRUME', 40, SITE_H - 50, `400 ${fs}px ${BIG}`, '#0E0E0C', ec, fs * .86);
    }
  }
  g.restore();

  // --- couches fixes : fond de la barre d'état, menu, pastille « en ligne », doigt
  if (dark > 0) { g.fillStyle = C.bg; g.globalAlpha = dark * clamp(sy / 40); g.fillRect(0, 0, CW, 116); g.globalAlpha = 1; }
  drawNav(P, 118 - Math.min(sy, 0));
  drawStatus(mix('#111111', '#F2EEE6', dark));

  if (a > 0) {
    const sw = Math.sin(Math.PI * seg(a, .1, .9));
    if (sw > .01) {
      const k = (a * 9) % 1, fy = CH * .62 - k * 260;
      g.globalAlpha = sw * .3 * (1 - k); g.fillStyle = '#fff';
      g.beginPath(); g.arc(CW * .7, fy, 46, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    if (live > 0) {
      const pw = 410, ph = 84, px = (CW - pw) / 2, py = CH - 160 + (1 - live) * 40;
      g.globalAlpha = live; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 30; g.shadowOffsetY = 10;
      g.fillStyle = C.ink; rr(g, px, py, pw, ph, ph / 2); g.fill(); g.shadowColor = 'transparent';
      const pulse = .5 + .5 * Math.sin(t * 4);
      g.fillStyle = '#3FB85F'; g.globalAlpha = live * (.25 + .25 * pulse); g.beginPath(); g.arc(px + 50, py + ph / 2, 13 + pulse * 7, 0, 7); g.fill();
      g.globalAlpha = live; g.beginPath(); g.arc(px + 50, py + ph / 2, 9, 0, 7); g.fill();
      g.fillStyle = '#0E0E0C'; g.font = `500 29px ${SANS}`; g.fillText('En ligne · brume.fr', px + 82, py + ph / 2 + 10);
      g.globalAlpha = 1;
    }
  }
}

/* ====================================================== cartes flottantes (2D) */
const CARD_W = 600, CARD_H = 380;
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
      [['#0E0E0C', 'NUIT'], ['#F2EEE6', 'NEIGE'], ['#FF6B2C', 'FEU'], ['#8F8A80', 'ROCHE']].forEach(([c, n], i) => {
        x.beginPath(); x.arc(X + 92 + i * 124, Y + 160, 50, 0, 7); x.fillStyle = c; x.fill(); x.strokeStyle = 'rgba(0,0,0,.1)'; x.lineWidth = 2; x.stroke();
        x.font = `600 15px ${MONO}`; ls(x, 2); x.fillStyle = '#777'; x.textAlign = 'center'; x.fillText(n, X + 92 + i * 124, Y + 248); x.fillText(c, X + 92 + i * 124, Y + 272); x.textAlign = 'left'; ls(x, 0); }); }),
    card((x, X, Y) => { cardLabel(x, 'TYPOGRAPHIE', X + 34, Y + 52);
      x.fillStyle = '#0E0E0C'; x.font = `400 168px ${BIG}`; x.fillText('Aa', X + 30, Y + 252);
      x.font = `400 40px ${BIG}`; x.fillText('ANTON', X + 250, Y + 150); x.font = `italic 400 38px ${SERIF}`; x.fillStyle = '#FF6B2C'; x.fillText('Instrument Serif', X + 250, Y + 200);
      x.font = `500 24px ${SANS}`; x.fillStyle = '#777'; x.fillText('Inter Tight', X + 250, Y + 244); }),
    card((x, X, Y) => { cardLabel(x, 'COMPOSANTS', X + 34, Y + 52);
      rr(x, X + 36, Y + 92, 330, 74, 37); x.fillStyle = '#1E1D1A'; x.fill(); x.fillStyle = '#F2EEE6'; x.font = `400 30px ${BIG}`; ls(x, 1); x.fillText('BRUME', X + 66, Y + 141); ls(x, 0);
      x.fillStyle = '#FF6B2C'; x.beginPath(); x.arc(X + 330, Y + 129, 24, 0, 7); x.fill(); x.fillStyle = '#0E0E0C'; x.font = `600 26px ${SANS}`; x.fillText('↗', X + 319, Y + 139);
      x.fillStyle = '#FF6B2C'; rr(x, X + 36, Y + 196, 130, 56, 28); x.fill(); x.fillStyle = '#0E0E0C'; x.font = `600 24px ${SANS}`; x.fillText('120 €', X + 66, Y + 233);
      x.beginPath(); x.arc(X + 446, Y + 172, 70, 0, 7); x.fillStyle = '#FF6B2C'; x.fill(); x.fillStyle = '#0E0E0C'; x.font = `400 26px ${BIG}`; x.textAlign = 'center'; x.fillText('RÉSERVER', X + 446, Y + 182); x.textAlign = 'left'; }),
  ],
  [ // 03 Contenu
    card((x, X, Y, W, H) => { if (imgs.brume) cover(x, imgs.brume, X, Y, W, H); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(X, Y + H - 96, W, 96); x.fillStyle = '#fff'; x.font = `400 46px ${BIG}`; ls(x, 1); x.fillText('LA BRUME', X + 30, Y + H - 32); ls(x, 0); }),
    card((x, X, Y, W, H) => { if (imgs.lac) cover(x, imgs.lac, X, Y, W, H); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(X, Y + H - 96, W, 96); x.fillStyle = '#fff'; x.font = `400 46px ${BIG}`; ls(x, 1); x.fillText('LE LAC', X + 30, Y + H - 32); ls(x, 0); }),
    card((x, X, Y) => { cardLabel(x, 'TEXTES', X + 34, Y + 52); x.fillStyle = '#0E0E0C'; x.font = `600 48px ${SANS}`; ls(x, -1); x.fillText('Dormir au-dessus', X + 34, Y + 140); ls(x, 0);
      x.font = `italic 400 56px ${SERIF}`; x.fillStyle = '#FF6B2C'; x.fillText('des nuages.', X + 34, Y + 200);
      x.font = `400 22px ${SANS}`; x.fillStyle = '#888'; x.fillText('Rédaction, traduction, référencement', X + 34, Y + 262); }),
  ],
  [ // 04 Mouvement
    card((x, X, Y) => { cardLabel(x, 'PERFORMANCE', X + 34, Y + 52);
      x.lineWidth = 14; x.lineCap = 'round'; x.strokeStyle = '#E6EFE3'; x.beginPath(); x.arc(X + 130, Y + 180, 78, 0, 7); x.stroke();
      x.strokeStyle = '#3FA35A'; x.beginPath(); x.arc(X + 130, Y + 180, 78, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * .98); x.stroke();
      x.fillStyle = '#2b7a42'; x.font = `600 56px ${SANS}`; x.textAlign = 'center'; x.fillText('98', X + 130, Y + 200); x.textAlign = 'left';
      x.fillStyle = '#2E2823'; x.font = `500 30px ${SANS}`; x.fillText('Chargement', X + 250, Y + 168); x.font = `400 24px ${SANS}`; x.fillStyle = '#888'; x.fillText('en moins d\'une seconde', X + 250, Y + 206); }),
    card((x, X, Y) => { cardLabel(x, 'MISE EN LIGNE', X + 34, Y + 52);
      rr(x, X + 34, Y + 96, 400, 84, 42); x.fillStyle = '#1C1C1C'; x.fill(); x.fillStyle = '#7BD389'; x.beginPath(); x.arc(X + 80, Y + 138, 10, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = `500 28px ${SANS}`; x.fillText('En ligne · brume.fr', X + 106, Y + 148);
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
  const turns = [ // sens et inclinaison de chaque transition
    { y: 1, x: 0, tx: .35, tz: -.12, dx: .25 },
    { y: -1, x: 0, tx: -.3, tz: .16, dx: -.2 },
    { y: 0, x: 1, tx: 0, tz: .1, dx: .18, ty: .5 },
    { y: 1, x: 0, tx: .25, tz: .22, dx: -.15 },
  ];
  let imagesSeen = 0;

  commonLoop((u, t, dt) => {
    // intro au chargement
    const k = REDUCED ? 1 : esin(seg(t - T0, .15, 3.2));
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3);

    let ry = .2 + mouse.sx * .14, rx = -.04 + mouse.sy * .08, rz = 0, px = 0, py = 0, pz = 0;
    for (let i = 1; i <= N; i++) {
      const f = esin(seg(u, START(i), START(i) + ROT)), b = Math.sin(Math.PI * f), T = turns[i - 1];
      ry += T.y * Math.PI * 2 * f + (T.ty || 0) * b;
      rx += T.x * Math.PI * 2 * f + T.tx * b;
      rz += T.tz * b; px += T.dx * b; pz -= .55 * b; py += .04 * b;
    }
    // fin : le téléphone se tourne un peu vers le texte
    const endT = eo(seg(u, START(N) + ROT + 1.1, TOTAL));
    ry += -.12 * endT; rz += .02 * endT;
    const idle = REDUCED ? 0 : 1;
    py += Math.sin(t * .9) * .012 * idle; rz += Math.sin(t * .6) * .01 * idle;

    phone.rotation.set(rx + (1 - k) * .6, ry - (1 - k) * 1.6, rz + (1 - k) * -.25);
    phone.position.set(px, py - (1 - k) * 2.4, pz - (1 - k) * .8);
    shadow.position.set(.06 + px * .8, -.1 + py, -.9);
    shadow.scale.set(.35 + .65 * Math.abs(Math.cos(ry)) * Math.abs(Math.cos(rx)) + .1, 1, 1);
    shadow.material.opacity = .2 * k * (1 + pz * .5);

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
  // découpe des textes en mots (révélation par masque)
  SEC.querySelectorAll('.ph-step').forEach(s => {
    let i = 0;
    s.querySelectorAll('.ph-ttl, .ph-txt').forEach(el => {
      const walk = node => {
        [...node.childNodes].forEach(ch => {
          if (ch.nodeType === 3) {
            const frag = document.createDocumentFragment();
            ch.textContent.split(/(\s+)/).forEach(p => {
              if (!p) return;
              if (/^\s+$/.test(p)) { frag.append(document.createTextNode(p)); return; }
              const w = document.createElement('span'); w.className = 'w';
              const inner = document.createElement('span'); inner.textContent = p; inner.style.setProperty('--i', i++);
              w.append(inner); frag.append(w);
            });
            ch.replaceWith(frag);
          } else if (ch.nodeType === 1 && ch.tagName === 'EM') {
            // le mot en dégradé est révélé d'un bloc, pour que le dégradé reste continu
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.className = 'g'; inner.textContent = ch.textContent; inner.style.setProperty('--i', i++);
            w.append(inner); ch.textContent = ''; ch.append(w);
          } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
        });
      };
      walk(el);
    });
  });

  const steps = [...SEC.querySelectorAll('.ph-step')];
  const bars = [...SEC.querySelectorAll('.ph-bar i')];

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
    bars.forEach((b, i) => b.style.setProperty('--p', build(u, i + 1).toFixed(3)));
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
    document.fonts.load('italic 400 40px "Instrument Serif"'),
    document.fonts.load('400 40px "Anton"'), document.fonts.load('300 40px "Inter Tight"'),
    document.fonts.load('500 40px "Inter Tight"'), document.fonts.load('600 40px "Inter Tight"'),
  ]).then(() => { dirty = true; CARDS.forEach(r => r.forEach(cd => { cd.paint(); if (cd.tex) cd.tex.needsUpdate = true; })); }).catch(() => {});
}
