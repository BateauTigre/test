/* Le film de l'accueil : pour chaque acte, une pose, une lumière et un trajet de caméra. */
import { mel, rot, place } from './moteur.js';
import * as P from './poses.js';
const BASE = { cle: [-.5, .62, .6], c1: [2.5, 2.25, 2.1], contre: [.7, .35, -.6], c2: [1.6, 1.2, 1.2], ciel: [.25, .16, .2], sol: [.10, .04, .07], brume: [.05, .012, .035], bd: 8.4, bf: 10.3, bm: .9, reflet: 1, spot: [0, .3, 3.2], expo: .72, mur: [.30, .07, .15], mur2: [.05, .012, .03], foyer: 7.7, plage: 1.25, flou: 1, halo: .22, grain: .05, vignette: .5, ombremur: .4, murz: -3, portee: 3.6, amb: 1 };
const ROSE = { mur: [.92, .43, .52], mur2: [.70, .27, .36], ciel: [.44, .28, .32], sol: [.3, .12, .16], brume: [.6, .25, .32], bd: 9, bf: 14, bm: .35, vignette: .2, ombremur: .66, amb: .5, halo: .16, foyer: 8.4, plage: 1.6 };
const PALE = { mur: [1.25, .78, .82], mur2: [.95, .5, .56], ciel: [.6, .46, .48], sol: [.4, .24, .27], brume: [.8, .5, .55], bd: 9, bf: 14, bm: .3, vignette: .12, ombremur: .7, amb: .4, halo: .12, foyer: 8.4, plage: 1.6 };
export const COLONNES = { haut: [-.74, -.25, .25, .745], large: [-.72, -.27, .2, .69] }, BOUTS = { haut: [.44, .2, -.06, -.32], large: [.5, .2, -.18, -.56] };
export function decor(S, l, h) {
  S.taille(l, h); const haut = h > l, D = 8.6, H = Math.tan(26 * Math.PI / 360) * D, e = { h: H, l: H * l / h, haut, yn: haut ? .5 : .22, bord: haut ? 1.02 : .745 };
  const g = haut ? 'haut' : 'large'; e.colonnes = COLONNES[g].map(v => v * e.l); e.ray = haut ? e.l * .235 : e.l * .135;
  S.pose('ferme', ...P.rideau(e, .3)); S.pose('rideau', ...P.rideau(e, 1)); S.pose('longueurs', ...P.longueurs(e, BOUTS[g].map(v => v * H))); S.pose('nappe', ...P.nappe(e));
  const cx = haut ? 0 : e.l * .36; S.pose('tresse', ...P.tresse(e, haut ? 0 : e.l * .62, haut ? .5 : .66)); S.pose('boucles', ...P.boucles(e, 0, e.l * 1.1)); S.pose('raide', ...P.raide(e, haut ? e.l * .2 : e.l * .4, haut ? e.l * .72 : e.l * .46)); S.pose('noue', ...P.noue(e));
  const cam = (x, y, z, vx = x, vy = y, r = 0) => ({ oeil: [x, y, z], vise: [vx, vy, 0], roul: r, fov: 26 }), L = (...o) => Object.assign({}, BASE, ...o);
  const sp = haut ? { spot: [.1, .6, 2.6], cle: [-.3, .5, .8] } : {};
  const actes = {
    rideau: { pose: 'rideau', cam: [cam(0, 0, 9), cam(0, .05, 8.5)], lum: L(sp), lum2: L(ROSE, { expo: .74, spot: [0, .3, 4] }) },
    longueurs: { pose: 'longueurs', cam: [cam(0, 0, 8.6), cam(0, 0, 8.6)], lum: L(ROSE, { cle: [-.42, .4, .85], spot: [0, .6, 4.2] }) },
    nappe: { pose: 'nappe', cam: [cam(-.35, .3, haut ? 7.4 : 6.6, -.35, .3, -.05), cam(.45, -.2, haut ? 6.6 : 5.9, .45, -.2, .06)], lum: L({ spot: [-.2, .5, 2.7], expo: .7, bd: 7, bf: 9.5, bm: .5, foyer: 6.4, plage: .9, vignette: .6, c2: [1.8, 1.3, 1.4] }) },
    tresse: { pose: 'tresse', cam: [cam(haut ? .1 : .7, .5, 8.2, .1, .1), cam(haut ? -.4 : -1.1, -.6, 7.7, .1, -.1)], lum: L({ mur: [.16, .035, .09], mur2: [.035, .008, .022], cle: [-.62, .5, .5], contre: [.8, .2, -.35], c2: [3.4, 1.7, 2], ciel: [.16, .08, .13], spot: [haut ? .2 : 1, .3, 3.2], foyer: 7.4, plage: 1.3, vignette: .45, bm: .3 }) },
    boucles: { pose: 'boucles', cam: [cam(-.6, .2, 8.4, 0, 0), cam(.6, -.1, 8, 0, 0)], lum: L(ROSE, { cle: [-.55, .45, .7], spot: [0, .5, 4.4] }) },
    raide: { pose: 'raide', cam: [cam(.5, .1, 8.6, 0, 0), cam(-.5, 0, 8.1, 0, 0)], lum: L(PALE, { cle: [-.35, .62, .72], spot: [0, .6, 4.4], reflet: 1.5 }) },
    noue: { pose: 'noue', cam: [cam(0, 0, 9), cam(0, 0, 8.6)], lum: L(ROSE, { cle: [-.2, .62, .85], spot: [0, .5, 4.6], ombremur: .84 }) }
  };
  actes.avis = { ...actes.noue, cam: [cam(0, 0, 8.6), cam(0, 0, 8.3)] };
  return { e, actes, haut, H };
}
const mix = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => v + (b[i] - v) * k);
export const mixe = (a, b, k) => { const o = {}; for (const q in a) o[q] = mix(a[q], b[q], k); return o; };
/* les mots du decor */
export const AUB = [.055, .012, .035], CREME = [.95, .80, .78];
export function mots(S, d) {
  const { e, haut } = d; const m = {}; m.nom = S.ecrit(['Mèche', 'Courte'], 0, haut ? .62 : .24, haut ? e.l * 1.92 : e.l * 1.36, .05, CREME);
  const pose = (k, t, x, y, l, z, c) => { m[k] = S.ecrit([t], x, y, l, z, c); };
  pose('tresse', 'Tresser', haut ? e.l * .06 : -e.l * .2, haut ? .95 : .3, e.l * (haut ? 1.52 : 1.36), haut ? 1.05 : .1, haut ? AUB : [.95, .42, .5]);
  pose('boucles', 'Boucler', 0, haut ? .9 : .3, e.l * (haut ? 1.5 : 1.8), haut ? .98 : .2, AUB);
  pose('raide', 'Lisser', haut ? 0 : -e.l * .06, haut ? .9 : .3, e.l * (haut ? 1.68 : 1.42), 1.0, [.62, .1, .03]);
  return m;
}
/* la ligne de coupe, un peu en biais, et le passage des ciseaux */
export const coupeY = (d, x) => (d.haut ? 1.42 : 1.46) + (d.haut ? .10 : .045) * x;
export function passe(S, d, p) { /* p : 0 a droite de l'ecran, 1 sorti a gauche */
  const k = d.haut ? .62 : 1.12, x0 = d.e.l + 1.9 * k, x = mel(x0, -d.e.l - 1.5 * k, p), vu = p > .001 && p < .999; S.cis.forEach(o => o.vu = vu); const cp = Math.abs(Math.sin(p * Math.PI * (d.haut ? 3 : 4))), y = coupeY(d, x - .7 * k);
  S.tient(x, y, 1.0, .05 + .30 * cp, .42 + .1 * Math.sin(p * 7), .22 - .3 * p, Math.atan(d.haut ? .10 : .045) + .03 * Math.sin(p * 9), k);
  const xc = x - .75 * k; for (let i = 0; i < S.N; i++) { const o = i * 4 * S.np, to = S.tombe[i]; let j = 0; while (j < S.np - 1 && S.P[o + j * 4 + 1] > 1.4) j++; const xi = S.P[o + j * 4]; if (!to || to.rev) { if (vu && xi > xc || p >= .999) S.coupe(i, coupeY(d, xi) + .02 * (S.h[i].c - .5)); if (S.tombe[i]) S.tombe[i].xi = xi; } else if (p <= .001 || to.xi < xc - .25) S.repousse(i); }
}
/* les deux chouchous du dernier acte */
export function noeuds(S, d, vu) { S.chou.forEach((o, i) => { o.vu = vu; const sg = i ? 1 : -1, k = d.haut ? .72 : 1.6; if (vu) o.m = place(rot(.25, 0, sg * .28), sg * d.e.l * (d.haut ? .97 : .905), d.haut ? d.H * .3 - .04 : -d.H * .1 - .1, .5, k); }); }
/* les ouvertures des autres pages, et la tete du rendez-vous */
export function ouverture(S, n, l, h) {
  S.taille(l, h); const haut = h > l * .92, H = Math.tan(13 * Math.PI / 180) * 8.6, e = { h: H, l: H * l / h, haut }; const cam = { oeil: [0, 0, 8.6], vise: [0, 0, 0], roul: 0, fov: 26 }, o = { e, haut, H, cam };
  if (n === 'tarifs') { [.42, .02, -.38, -.84].forEach((b, i) => S.pose('l' + i, ...P.raide({ ...e, bas: b }, e.l * (haut ? .3 : .5), e.l * (haut ? .66 : .38)))); o.lum = Object.assign({}, BASE, ROSE, { cle: [-.35, .62, .72], spot: [0, .6, 5] }); o.mot = S.ecrit(['Tarifs'], haut ? 0 : -e.l * .22, haut ? -.1 : -.12, e.l * (haut ? 1.8 : 1.36), 1.0, AUB); }
  if (n === 'salon') { S.pose('b', ...P.boucles(e, 0, e.l * 1.1)); o.lum = Object.assign({}, BASE, { mur: [.17, .035, .09], mur2: [.05, .01, .03], bm: .3, contre: [.8, .2, -.35], c2: [3, 1.6, 1.9], spot: [0, .3, 5], vignette: .3, foyer: 8, plage: 1.6 }); o.mot = S.ecrit(haut ? ['Le', 'salon'] : ['Le salon'], 0, haut ? -.1 : -.12, e.l * (haut ? 1.7 : 1.72), haut ? .8 : .2, CREME); }
  return o;
}
export function cadreTete(S, l, h) {
  S.taille(l, h); const H = Math.tan(13 * Math.PI / 180) * 8.6, e = { h: H, l: H * l / h }; const R = Math.min(.47, e.l * .47), cy = H - R * 1.5 - 2 * H * (l < 700 ? 92 : 78) / h; S.bus.forEach(b => { b.m = place(rot(0, 0, 0), 0, cy, 0, R); });
  return { R, cx: 0, cy, H, e, cam: { oeil: [0, .1, 8.6], vise: [0, 0, 0], roul: 0, fov: 26 }, lum: Object.assign({}, BASE, ROSE, { cle: [-.55, .6, .62], contre: [.85, .25, -.3], c2: [2.6, 1.7, 1.8], spot: [0, .5, 4.4], bm: .15, amb: .42, foyer: 8.2, plage: 2 }) };
}
