// Chaque meuble du devis, planche par planche, en millimètres. Origine au sol, au milieu ; face avant vers +z.
// Une planche : c centre, d demi-mesures [fil, épaisseur, largeur], q orientation, s graine du bois, t effilement, g nature (0 bois, 1 noyer, 2 acier, 3 trou, 4 livre)
import { travees, portesPlacard } from './calcul.js';
const V = .70710678;
// vers quoi pointent le fil et la face de la planche
export const SENS = { xy: [0, 0, 0, 1], xz: [V, 0, 0, V], yz: [0, V, V, 0].map((v, i) => [.5, .5, .5, .5][i]), yx: [0, 0, V, V], zy: [0, -V, 0, V], zx: [.5, .5, .5, .5], bas: [0, 0, -V, V], basz: [.5, -.5, -.5, .5] };
// vérifiés par calcul : colonnes = image de x (fil), y (face)
{ const q = (gx, fx) => { const c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], z = c(gx, fx), m = [gx, fx, z], t = m[0][0] + m[1][1] + m[2][2]; let r;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; r = [(m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, s / 4]; }
    else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; r = [s / 4, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s]; }
    else if (m[1][1] > m[2][2]) { const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; r = [(m[1][0] + m[0][1]) / s, s / 4, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s]; }
    else { const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; r = [(m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, s / 4, (m[0][1] - m[1][0]) / s]; }
    return r; };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], N = [0, -1, 0];
  Object.assign(SENS, { xy: q(X, Y), xz: q(X, Z), yz: q(Y, Z), yx: q(Y, X), zy: q(Z, Y), zx: q(Z, X), bas: q(N, X), basz: q(N, Z) }); }
const Y180 = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
const fois = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];

export function planches(c) {
  const l = c.l * 10, p = c.p * 10, h = c.h * 10, o = [], tir = c.tiroirs || 0; let n = 0;
  // x, y, z du centre ; longueur, épaisseur, largeur en mesures entières
  const B = (x, y, z, L, e, w, s = 'xy', r = {}) => { const b = { c: [x, y, z], d: [L / 2, e / 2, w / 2], q: SENS[s], s: 3 + (n++ * 1.618) % 23, t: 1, g: 0, ...r }; o.push(b); return b; };
  const bouton = (x, y, z) => B(x, y, z + 13, 26, 24, 24, 'zy', { g: 1 });
  const dessus = (e, cible, y = h - e / 2) => { const k = Math.max(2, Math.round(p / cible)), w = p / k; for (let i = 0; i < k; i++) B(0, y, -p / 2 + w * (i + .5), l, e, w - .7); };
  if (c.type === 'table' || c.type === 'console') {
    const T = c.type === 'table', e = T ? 34 : 25, a = T ? 70 : 45, r = T ? 50 : 20, z = T ? 110 : 130, H = h - e, ep = T ? 24 : 22;
    dessus(e, T ? 158 : 130);
    for (const sx of [1, -1]) for (const sz of [1, -1]) B(sx * (l / 2 - r - a / 2), H / 2, sz * (p / 2 - r - a / 2), H, a, a, 'bas', { t: .64 });
    const lx = l - 2 * r - 2 * a, lz = p - 2 * r - 2 * a, zf = p / 2 - r - ep / 2 - 6, xf = l / 2 - r - ep / 2 - 6, y = H - z / 2;
    B(0, y, -zf, lx, ep, z, 'xz'); for (const s of [1, -1]) B(s * xf, y, 0, lz, ep, z, 'zx');
    if (!tir) B(0, y, zf, lx, ep, z, 'xz');
    else { B(0, H - 11, zf - 6, lx, 22, 34); B(0, H - z + 11, zf - 6, lx, 22, 34); const w = lx / tir; for (let i = 0; i < tir; i++) { const x = -lx / 2 + w * (i + .5); B(x, y, zf + 1, w - 8, 20, z - 47, 'xz'); bouton(x, y, zf + 11); if (i) B(x - w / 2, y, zf - 6, z - 44, 22, 26, 'yx'); } }
    if (T && l > 2200) B(0, H - 13, 0, lz, 24, 90, 'zy');
  }
  if (c.type === 'banc') {
    const e = 32, H = h - e, x = Math.min(220, l * .14) + 20; dessus(e, 170);
    for (const s of [1, -1]) for (const k of [1, -1]) B(s * (l / 2 - x), H / 2, k * (p - 40) / 4, H, 40, (p - 40) / 2 - .6, 'yx');
    const lx = l - 2 * x - 40;
    if (tir) { const w = lx / tir; for (let i = 0; i < tir; i++) { const u = -lx / 2 + w * (i + .5); B(u, H - 75, p / 2 - 32, w - 5, 20, 146, 'xz'); bouton(u, H - 75, p / 2 - 22); } B(0, H - 75, -p / 2 + 32, lx, 20, 146, 'xz'); B(0, H - 154, 0, lx, 12, p - 60); }
    else B(0, h * .62 - 45, 0, lx + 150, 24, 90, 'xz');
    if (l > 1800 && !tir) B(0, 120, 0, lx, 24, 70, 'xz');
  }
  if (c.type === 'plan') {
    const Y = 900, k = c.decoupes || 0, pos = k === 2 ? [l * .24, l * .74] : [l * .3], tr = []; const D = Math.min(400, p - 140);
    for (let i = 0; i < k; i++) { const w = i ? Math.min(560, l * .28) : Math.min(500, l * .3); tr.push([pos[i] - l / 2 - w / 2, pos[i] - l / 2 + w / 2]); }
    const bande = (z0, z1, coupe) => { const m = Math.max(1, Math.round((z1 - z0) / 110)), w = (z1 - z0) / m; for (let i = 0; i < m; i++) { let x = -l / 2; for (const [a, b] of [...(coupe ? tr : []), [l / 2, l / 2]]) { const L = a - x; if (L > 1) B(x + L / 2, Y - h / 2, z0 + w * (i + .5), L - .3, h, w - .5, 'xy', { s: 4 + i * 2.3 + z0 * .01 + x * .001 }); x = b; } } };
    bande(-p / 2, -D / 2, 0); bande(-D / 2, D / 2, 1); bande(D / 2, p / 2, 0);
    // deux tréteaux pour le porter
    for (const s of [1, -1]) { const x = s * l * .33; B(x, Y - h - 35, 0, p * .92, 60, 70, 'zy', { bati: 1 }); for (const k of [1, -1]) for (const j of [1, -1]) { const a = j * .19, L = Y - h - 70, q = [Math.sin(-a / 2) * 0, 0, Math.sin(a / 2), Math.cos(a / 2)]; B(x + j * L * .5 * Math.sin(.19), L / 2, k * p * .36, L * 1.015, 34, 58, 'yx', { q: fois(q, SENS.yx), bati: 1 }); } B(x, 260, 0, p * .72 + 30, 26, 60, 'zx', { bati: 1 }); }
  }
  if (c.type === 'bibliotheque') {
    const e = 22, k = travees(c), w = (l - e) / k, bas = c.portes === 'oui' ? Math.min(720, h * .32) : 0, y0 = bas || 70, H = h - y0 - e, m = c.etageres;
    for (let i = 0; i <= k; i++) B(-l / 2 + e / 2 + i * w, h / 2, 0, h, e, p, 'yx');
    for (let i = 0; i < k; i++) { const x = -l / 2 + e / 2 + (i + .5) * w; for (let j = 0; j <= m + 1; j++) B(x, j === m + 1 ? h - e / 2 : y0 + H * j / (m + 1) + (j ? e / 2 : -e / 2), -2, w - e + 14, e, p - 6); if (bas) B(x, 70 + e / 2, -2, w - e + 14, e, p - 6); B(x, 35, p / 2 - 30, w - e, 18, 70, 'xz'); }
    if (bas) for (let i = 0; i < k; i++) for (const s of [0, 1]) {
      const W = (w - e) / 2 - 4, HH = bas - e - 74, x = -l / 2 + e + i * w + W / 2 + 2 + s * (W + 4), y = 70 + HH / 2 + 2, z = p / 2 - 9, r = 58;
      B(x, y, z - 5, HH - 2 * r + 12, 10, W - 2 * r + 12, 'yz'); for (const j of [1, -1]) { B(x + j * (W / 2 - r / 2), y, z, HH, 22, r - .5, 'yz'); B(x, y + j * (HH / 2 - r / 2), z, W - 2 * r, 22, r, 'xz'); }
      bouton(x + (s ? -1 : 1) * (W / 2 - 30), y + HH / 2 - 130, z + 11);
    }
    for (let i = 0; i < k; i++) B(-l / 2 + e / 2 + (i + .5) * w, bas / 2, -p / 2 + 5, bas || 60, 8, w - e, 'yz', { fond: 1 });
  }
  if (c.type === 'placard') {
    const e = 18, k = travees(c), w = (l - e) / k, D = portesPlacard(c), a = l / D, pi = p - 24, zi = -12;
    for (let i = 0; i <= k; i++) B(-l / 2 + e / 2 + i * w, h / 2, zi, h, e, pi, 'yx');
    for (let i = 0; i < k; i++) { const x = -l / 2 + e / 2 + (i + .5) * w; for (const y of [h - e / 2, 70 + e / 2]) B(x, y, zi, w - e, e, pi); B(x, 35, p / 2 - 60, w - e, e, 70, 'xz'); const zt = Math.min(tir, 4) * 180; for (let j = 1; j <= c.etageres; j++) B(x, 80 + zt + (h - 80 - zt) * j / (c.etageres + 1), zi, w - e, e, pi - 20); B(x, h / 2, -p / 2 + 5, h - 8, 8, w - e, 'yz'); }
    for (let i = 0; i < tir; i++) { const col = tir > 4 && k > 1 ? i % k : 0, ran = tir > 4 && k > 1 ? Math.floor(i / k) : i; if (80 + (ran + 1) * 180 < h) B(-l / 2 + e / 2 + (col + .5) * w, 80 + ran * 180 + 90, p / 2 - 50, w - e - 6, e, 172, 'xz'); }
    // une porte ouverte, pour montrer l'intérieur
    for (let i = 0; i < D; i++) { const g = i % 2, W = a - 6, HH = h - 76, x = -l / 2 + a * (i + .5), y = 73 + HH / 2, z = p / 2 - 9, ouv = i === 0 ? -1.85 : 0;
      const cx = x - W / 2, ro = Y180(ouv), P = (dx, dz) => [cx + dx * Math.cos(ouv) + dz * Math.sin(ouv), z - dx * Math.sin(ouv) + dz * Math.cos(ouv)];
      const [px, pz] = ouv ? P(W / 2, 9) : [x, z]; B(px, y, pz, HH, e, W, 'yz', { q: ouv ? fois(ro, SENS.yz) : SENS.yz });
      const u = g ? 50 : W - 50, [tx, tz] = P(u, ouv ? 9 : 0), [ux, uz] = P(u, ouv ? 18.4 : 9.4); B(ouv ? ux : cx + u, Math.min(1050, h * .55), ouv ? uz : z + 9.4, 36, .4, 36, 'xz', { g: 3, q: ouv ? fois(ro, SENS.xz) : SENS.xz }); }
  }
  return o;
}
export { fois };
