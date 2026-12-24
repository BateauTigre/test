/* Mailles calculées : la paire de ciseaux. x vers la gauche = pointe des lames, pivot à l'origine. */
const S = Math.sin, C = Math.cos;
function bande(m, anneaux, ferme, plat) { /* anneaux : liste de listes de [x,y,z], meme nombre de points */
  const n = anneaux[0].length, R = anneaux.length;
  const nrm = (r, i) => { const a = anneaux[Math.max(0, r - 1)], b = anneaux[Math.min(R - 1, r + 1)], c = anneaux[r], i0 = (i + n - 1) % n, i1 = (i + 1) % n; const u = [b[i][0] - a[i][0], b[i][1] - a[i][1], b[i][2] - a[i][2]], v = [c[i1][0] - c[i0][0], c[i1][1] - c[i0][1], c[i1][2] - c[i0][2]]; return cr(u, v); };
  if (!plat) { const o = m.p.length / 3; for (let r = 0; r < R; r++) for (let i = 0; i <= n; i++) { m.p.push(...anneaux[r][i % n]); m.n.push(...nrm(r, i % n)); m.t.push(r / R, 0); } for (let r = 0; r < R - 1; r++) for (let i = 0; i < n; i++) { const a = o + r * (n + 1) + i, b = a + n + 1; m.i.push(a, b, a + 1, a + 1, b, b + 1); } }
  else for (let i = 0; i < n; i++) { const o = m.p.length / 3, j = (i + 1) % n; for (let r = 0; r < R; r++) { const c = anneaux[r], a = anneaux[Math.max(0, r - 1)], b = anneaux[Math.min(R - 1, r + 1)]; const u = [0, 1, 2].map(k => b[i][k] - a[i][k] + b[j][k] - a[j][k]), v = [0, 1, 2].map(k => c[j][k] - c[i][k] + 1e-7), N = cr(u, v); m.p.push(...c[i], ...c[j]); m.n.push(...N, ...N); m.t.push(c[i][1] * .31, 0, c[j][1] * .31, 0); if (r < R - 1) { const q = o + r * 2; m.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } }
}
const cr = (a, b) => { const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1; return c.map(x => x / l); };
export const vide = () => ({ p: [], n: [], t: [], i: [] });
/* tube de section elliptique le long d'une courbe plane : pts [x, y, z, demi-largeur dans le plan, demi-epaisseur] */
export function tube(m, pts, k = 14, exp = 1) { const A = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; return Array.from({ length: k }, (_, q) => { const t = q / k * 6.2832, c = Math.sign(C(t)) * Math.pow(Math.abs(C(t)), exp), s = Math.sign(S(t)) * Math.pow(Math.abs(S(t)), exp); return [p[0] + nx * p[3] * c, p[1] + ny * p[3] * c, p[2] + p[4] * s]; }); }); bande(m, A); }
/* revolution : anneaux elliptiques horizontaux [y, rx, rz, cz, cx] */
export function tour(m, pts, k = 40) { bande(m, pts.map(([y, rx, rz, cz = 0, cx = 0]) => Array.from({ length: k }, (_, q) => { const t = q / k * 6.2832; return [cx + rx * S(t), y, cz + rz * C(t)]; }))); }
function moitie(sens, ergot) {
  const m = vide(), L = 1.75, W = [], n = 34;
  for (let i = 0; i <= n; i++) { const u = i / n, x = .16 - u * (L + .16), w = (.05 + .15 * Math.pow(1 - u, .75)) * (1 - Math.pow(u, 14)) * Math.sqrt(Math.min(1, .02 + u * 6)) + .004, t = .036 * (1 - u * .55) + .002, e = -.012; W.push([[x, e, 0], [x, e + w * .16, t * .72], [x, e + w * .62, t], [x, e + w * .9, t * .8], [x, e + w, t * .3], [x, e + w, 0]].map(p => [p[0], p[1] * sens, p[2] * sens + .002 * sens])); }
  bande(m, W, true, true);
  /* branche : de la lame vers l'anneau, de l'autre cote */
  const B = []; for (let i = 0; i <= 26; i++) { const u = i / 26, x = -.02 + u * 1.08, y = .07 - .37 * u * u * (3 - 2 * u) * 1.02 + .03 * S(u * 3.1); B.push([x, y * sens, .012 * sens, .1 - .058 * Math.pow(u, .6), .03 + .016 * u]); } tube(m, B, 16, .75);
  const cx = 1.36, cy = -.415, R = []; for (let i = 0; i <= 56; i++) { const a = i / 56 * 6.2832 + 2.7; R.push([cx + .34 * C(a) * 1.02, (cy + .235 * S(a) - .035 * C(a)) * sens, .012 * sens, .045 + .012 * C(a - 2.7), .042]); } tube(m, R, 14);
  if (ergot) { const E = []; for (let i = 0; i <= 14; i++) { const u = i / 14; E.push([cx + .32 + .27 * u, (cy - .06 - .17 * u * u) * sens, .012 * sens, .04 * (1 - .55 * u) * Math.sqrt(1.001 - Math.pow(u, 6)), .036 * (1 - .5 * u) * Math.sqrt(1.001 - Math.pow(u, 6))]); } tube(m, E, 12); }
  return m;
}
export function ciseaux() {
  const v = vide(), P = [[.001, .068], [.03, .068], [.066, .062], [.08, .045], [.074, .0445], [.07, .001]]; const A = P.map(([r, z]) => Array.from({ length: 28 }, (_, q) => { const t = q / 28 * 6.2832; return [r * C(t), r * S(t), z]; })); bande(v, A.reverse());
  return [moitie(1, false), moitie(-1, true), v];
}
/* chouchou : anneau de tissu fronce */
export function chouchou() { const m = vide(), n = 120, k = 18, A = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; A.push(Array.from({ length: k }, (_, q) => { const t = q / k * 6.2832, r = .085 * (1 + .16 * S(a * 23 + 2 * S(t)) + .1 * S(a * 37 + t)), R = .2; return [(R + r * C(t)) * C(a) * 1.08, r * 1.35 * S(t) + .02 * S(a * 5), (R + r * C(t)) * S(a)]; })); } A.push(A[0]); bande(m, A); return m; }
/* tete a coiffer en platre et sa cape, vues de dos ; unite = rayon de la tete, y vers le haut */
const file = (N, q0) => { const P = []; for (let i = 0; i < N.length - 1; i++) for (let q = 0; q < q0; q++) { const u = q / q0, a = N[Math.max(0, i - 1)], b = N[i], c = N[i + 1], d = N[Math.min(N.length - 1, i + 2)]; P.push(b.map((_, k) => b[k] + .5 * u * (c[k] - a[k] + u * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + u * (3 * (b[k] - c[k]) + d[k] - a[k]))))); } return P.reverse(); };
export function buste() { const m = vide(), T = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 2.72 + .001; T.push([1.12 * C(a) - .02, .93 * S(a), S(a), .02 - .12 * (1 - C(a)) * .5]); } tour(m, T.reverse(), 44); tour(m, file([[-.55, .5, .52, -.2], [-.95, .47, .47, -.14], [-1.3, .46, .45, -.06], [-1.6, .5, .47, -.02], [-1.9, .7, .5, 0]], 6), 40); return m; }
export function cape() { const m = vide(), R = file([[-1.36, .50, .49, -.05], [-1.42, .53, .53, -.05], [-1.56, .6, .55, -.03], [-1.76, .92, .62, 0], [-1.95, 1.4, .72, .02], [-2.18, 1.84, .82, .03], [-2.6, 2.1, .95, .03], [-3.6, 2.3, 1.1, 0], [-5.4, 2.5, 1.25, 0], [-9, 2.9, 1.5, 0]], 7), k = 150; bande(m, R.map(([y, rx, rz, cz]) => Array.from({ length: k }, (_, q) => { const t = q / k * 6.2832, f = Math.min(1, Math.max(0, (-1.5 - y) / 2.6)), pl = 1 + f * (.035 * S(t * 13 + 1.5 * S(t * 3)) + .018 * S(t * 29 + y)); return [rx * pl * S(t), y - .12 * f * Math.abs(S(t)), cz + rz * pl * C(t)]; }))); return m; }
