/* Les poses : où va chaque mèche. h = hasards de la mèche, s = 0 à la racine, 1 à la pointe.
   e : { l, h } moitié de la largeur et de la hauteur visibles, haut : true sur un écran en hauteur */
import { doux, mel } from './moteur.js';
const { sin, cos, PI, exp, sqrt, abs, max, min, floor } = Math;
const flot = (x, y, g) => .13 * sin(y * 1.15 + x * .9 + g) + .055 * sin(y * 2.6 + x * 2.1 + g * 2);

/* rideau : un fond serre, et devant deux pans qui s'ecartent sur le nom */
export const rideau = (e, ouvert) => [(h, s) => {
  const arr = h.i % 5 < 2, y = mel(e.h * 1.55, -e.h * 1.5 - h.a * .4, s), n = h.i % 5;
  if (arr) { const x = ((h.f + (n * .37)) % 1 * 2 - 1) * e.l * 1.35; return [x + flot(x, y, 1) + .05 * sin(y * 3 + h.b * 6), y, -1.15 + .35 * sin(x * 3.1 + 1) + (h.c - .5) * .4, (.2 + .07 * h.d) * (e.haut ? .8 : 1.15)]; }
  const f = ((h.f + n * .29) % 1) * 2 - 1, sg = f < 0 ? -1 : 1, a = abs(f), traine = h.e < (e.haut ? .1 : .12); let x = f * e.l * 1.28;
  const g = ouvert * exp(-Math.pow(abs(y - e.yn) / (e.h * .86), 2.6)), bord = e.l * (e.bord || .8) * g;
  if (!traine) x = sg * mel(a * e.l * 1.28, bord + a * (e.l * 1.32 - bord), min(1, g * 1.4)); else x += .16 * sin(y * 1.7 + h.b * 6);
  const pli = sin(a * 17 + sg * 2 + h.b); return [x + flot(x, y, 0) * (1 + .5 * g), y, traine ? 1.25 + .25 * h.c : .55 + .28 * pli + .3 * h.c + g * .25, (traine ? (.02 + .045 * h.d) * (1 + .35 * sin(y * 2 + h.a * 6)) * (e.haut ? .7 : 1) : .15 + .08 * h.d) * (e.haut ? .72 : 1.08)];
}, h => [0, 1, .8]];

/* quatre longueurs, pendues au plafond */
export const longueurs = (e, bouts) => [(h, s) => {
  const g = h.i % 4, cx = e.colonnes[g], y0 = e.h * 1.5, y1 = bouts[g] + .1 * (h.a - .5), y = mel(y0, y1, s), R = e.ray, an = h.b * 6.283, ra = sqrt(h.c); const serre = 1 - .22 * doux(.45, 1, s) + .1 * sin(s * 5);
  const o = .05 * sin(y * 2.1 + g * 1.9) + .02 * sin(y * 5 + h.d * 6); return [cx + cos(an) * ra * R * serre + o, y, sin(an) * ra * R * .75 + .2 + .3 * sin(y * 1.7 + g * .8 + 1.2), R * (.42 + .2 * h.d)];
}, h => [0, 1, .28]];

/* nappe couchee qui remplit l'ecran : grandes vagues brillantes */
export const nappe = e => [(h, s) => {
  const v = (h.f + (h.i % 7) * .143) % 1, y0 = (v * 2 - 1) * e.h * 1.5, x = mel(-e.l * 1.6, e.l * 1.6, s), k = e.haut ? 1.5 : 1;
  const u = x * .85 * k + y0 * .5, A = e.haut ? .34 : .42; const y = y0 + A * sin(u) + .15 * sin(u * 2.1 + 1.3 + y0) - x * .12;
  return [x, y + .035 * sin(x * 4 + h.a * 6), .38 * sin(u * 1.0 + 1.2 + y0 * 1.7) + .3 * (h.b - .5) + .22 * sin(y0 * 5.), (.17 + .09 * h.c) * (e.haut ? .85 : 1.1)];
}, h => [0, 1, .6]];

/* tresse a trois brins */
export const tresse = (e, cx, R) => [(h, s) => {
  const b = h.i % 3, y = mel(e.h * 1.45, -e.h * 1.5, s), t = -y * 1.75 / R + b * 2 * PI / 3, an = h.b * 6.283 + y * 1.2, ra = sqrt(h.c) * R * .5;
  const X = R * .92 * sin(t), Z = R * .5 * sin(2 * t); return [cx + X + cos(an) * ra, y + .28 * R * cos(t) * 0, Z + sin(an) * ra * .8, R * (.2 + .09 * h.d)];
}, h => [0, 1, .4]];

/* anglaises : des ressorts de cheveux */
export const boucles = (e, cx, L) => [(h, s) => {
  const n = e.haut ? 6 : 11, g = h.i % n, r = floor(h.i / n) % 3, x0 = cx + ((g + .5) / n * 2 - 1) * L + .06 * sin(g * 5.3), z0 = (g % 2 ? .5 : -.5) + .1 * sin(g * 2.7), y = mel(e.h * 1.45, -e.h * (1.28 - .22 * ((g * .37) % 1)) , s);
  const a = doux(.0, .3, s), ph = g * 1.9 + y * 5.6 * (g % 3 ? 1 : -1), rr = (e.haut ? .13 : .165) * a * (1 - .25 * s), d = (h.b - .5) * 1.5; return [x0 + rr * cos(ph + d) + (h.c - .5) * .07, y + (h.b - .5) * .16 + (h.d - .5) * .08, z0 + rr * sin(ph + d), (.06 + .03 * h.e) * (e.haut ? .85 : 1)];
}, h => [0, 1, .7]];

/* raide : une nappe tendue, un seul grand reflet */
export const raide = (e, cx, L) => [(h, s) => {
  const v = (h.f + (h.i % 5) * .2) % 1 * 2 - 1, y = mel(e.h * 1.5, e.h * (e.bas ?? -.98) + .05 * v * v, s); return [cx + v * L * (1 - .05 * s), y, .4 * (1 - v * v) + .16 * (h.b - .5) + .55 * sin(y * 1.05 + 2.3), L * .11 + .05 * h.c];
}, h => [0, 1, .06]];

/* final : les deux pans noues sur les cotes */
export const noue = e => [(h, s) => {
  const sg = h.i % 2 ? 1 : -1, a = h.a, y = mel(e.h * 1.6, -e.h * 1.35, s), yt = e.haut ? e.h * .3 : -e.h * .1, q = exp(-Math.pow((y - yt) / (e.h * .8), 2) * 1.4), bord = e.haut ? 1.1 : 1.0;
  const large = mel(y > yt ? (e.haut ? 1.05 : .95) : (e.haut ? .32 : .8), .17, q), x = sg * e.l * (bord - large * a);
  return [x + .05 * sin(y * 2 + a * 9), y - .3 * a * q, .3 + .5 * sin(a * 13 + sg) * (1 - .6 * q) + .3 * h.c, (.14 + .07 * h.d) * (e.haut ? .7 : 1.15) * (1 - .4 * q)];
}, h => [0, 1, .8]];
/* tete vue de dos. o : { cx, cy, R, onde, vol, lon, net } ; lon = part de la longueur gardee */
const TOT = 5.1;
export const tete = o => [(h, s) => {
  const ph = (((h.i * .618034) % 1) * 2 - 1) * 2.5, th0 = h.a < .5 ? .02 + .3 * h.b : .32 + 1.05 * h.b, cp = cos(ph), sp = sin(ph), r = 1.03 + .1 * h.c + o.vol * .1 * doux(.02, .3, s), d = s * TOT, cb = cos(.42), sb = sin(.42), arc = (1.62 - th0) * 1.1;
  const p = t => { const X = r * sin(t) * sp, Y = 1.16 * r * cos(t), Z = 1.05 * r * sin(t) * cp; return [X, Y * cb - Z * sb, Y * sb + Z * cb]; }; let x, y, z;
  if (d < arc) [x, y, z] = p(th0 + d / 1.1); else { const [a, b, c] = p(1.62); y = b - (d - arc); const u = -y; const k = 1 - .1 * doux(.3, 1.25, u) + .34 * doux(1.35, 2.5, u) - .1 * doux(2.7, 4.4, u) + o.vol * .22 * doux(.2, 1.2, u); x = a * k + (cp < 0 ? .12 * doux(.2, 1.5, u) * (sp < 0 ? -1 : 1) : 0); z = c * (1 - .2 * doux(.2, 1.3, u)) + (cp > 0 ? .34 * doux(1.2, 2.2, u) : -.1 * doux(1, 2, u)); }
  const w = o.onde * doux(.12, .4, s); x += w * (.05 * sin(d * 4.2 + floor(ph * 3.2) * 1.7) + .02 * sin(d * 7 + h.d * 6)); z += w * .05 * cos(d * 4.2 + floor(ph * 3.2) * 1.7);
  return [o.cx + x * o.R, o.cy + y * o.R, z * o.R, o.R * (.15 + .07 * h.e) * (.45 + .55 * doux(0, .07, s))];
}, h => [0, max(.1, o.lon * (1 - .035 * h.d) - (h.a < .5 ? .02 + .3 * h.b : .32 + 1.05 * h.b) * 1.1 / TOT), .3 + .4 * o.lon]];
