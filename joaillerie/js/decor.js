/* Orpin : la roche et les plantes, en millimètres. La bague est posée à l'origine, l'œil est vers +z. */
const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hach = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
const bruit = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hach(i, j) * (1 - a) + hach(i + 1, j) * a) * (1 - b) + (hach(i, j + 1) * (1 - a) + hach(i + 1, j + 1) * a) * b; };
const fbm = (x, y, n) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * bruit(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; };

export const fente = x => -8.2 + 3.4 * (bruit(x * .085, 3.3) - .5) + 1.5 * (bruit(x * .33, 8.1) - .5) + .05 * x;
export function hauteur(x, z) {
  const r = Math.hypot(x, z * 1.05), loin = lisse(9, 27, r);
  // dalles : un bruit large, cassé en paliers
  let y = (bruit(x * .5, z * .5) - .5) * .22 + (fbm(x * .16, z * .16, 3) - .45) * (.25 + 3.4 * loin);
  const p = fbm(x * .055 + 4, z * .055, 3) * 9, q = Math.floor(p), f = p - q; y += loin * ((q + lisse(.62, .95, f)) * 1.05 - 3.9);
  // la paroi du fond, avec ses ressauts
  const m = z + 7 * (bruit(x * .045, 1.7) - .5) + 3 * (bruit(x * .21, 5.2) - .5), mur = lisse(-19, -41, m);
  y += mur * (50 + 9 * (bruit(x * .04, 9) - .5)) + Math.sin(mur * 3.1416) * (fbm(x * .11, z * .13 + 30, 3) - .45) * 13;
  // devant, la pierre plonge
  y -= Math.pow(Math.max(0, z - 13), 1.35) * .17;
  // la fente
  const d = Math.abs(z - fente(x)), l = .55 + 1.25 * bruit(x * .17, 2.2) * lisse(-60, -4, -Math.abs(x) + 4 * bruit(x * .3, 1)) + .35;
  y -= 6.5 * (1 - lisse(l * .35, l * 1.5, d)); y += .55 * Math.exp(-Math.pow((d - l * 1.7) / 1.1, 2)) * (bruit(x * .6, 4) - .2);
  return y;
}
export function roche(N) {
  const G = N + 1, p = new Float32Array(G * G * 3), n = new Float32Array(G * G * 3), i = new Uint32Array(N * N * 6);
  const X = u => { const s = u * 2 - 1; return Math.sign(s) * (Math.abs(s) * 26 + Math.pow(Math.abs(s), 3) * 74); }, Z = v => { const s = v * 2 - 1.12; return s < 0 ? -(-s * 33 + Math.pow(-s, 3) * 26) : s * 24 + Math.pow(s, 3) * 62; };
  let k = 0;
  for (let b = 0; b < G; b++) for (let a = 0; a < G; a++, k += 3) {
    const x = X(a / N), z = Z(b / N), y = hauteur(x, z), e = .12, dx = hauteur(x + e, z) - y, dz = hauteur(x, z + e) - y, l = Math.hypot(dx, e, dz);
    p[k] = x; p[k + 1] = y; p[k + 2] = z; n[k] = -dx / l; n[k + 1] = e / l; n[k + 2] = -dz / l;
  }
  k = 0; for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const A = b * G + a; i[k++] = A; i[k++] = A + G; i[k++] = A + 1; i[k++] = A + 1; i[k++] = A + G; i[k++] = A + G + 1; }
  return { p, n, i };
}

/* une feuille charnue ou un pétale : grille fermée, posée le long de +z, dessus vers +y. c : [pointe, dessous, 0 feuille / 1 pétale] */
function feuille(o, L, W, E, az, el, y0, r0, genre, nu, nv, cour) {
  const b = o.p.length / 3, ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el), P = [];
  for (let a = 0; a <= nu; a++) for (let j = 0; j < nv; j++) {
    const u = a / nu, w = W * (genre ? Math.pow(Math.max(0, Math.sin(Math.pow(u, .75) * 3.1415)), .8) * .9 + .03 : (Math.pow(Math.max(0, Math.sin(Math.min(1, Math.pow(u, 1.25) * .97 + .03) * 3.1415)), .62) * .93 + .05 * (1 - u))), t = E * (genre ? .5 : Math.pow(Math.max(0, Math.sin((u * .9 + .08) * 3.1415)), .55) + .05);
    const f = j / nv * 6.28318, x = Math.cos(f) * w, s = Math.sin(f), y = s * t * (s > 0 ? .55 : 1) + cour * u * u * L + (genre ? 0 : .1 * x * x / W), z = r0 + u * L;
    const y1 = y0 + (z - r0) * se + y * ce, z1 = r0 + (z - r0) * ce - y * se; P.push([x * ca + z1 * sa, y1, -x * sa + z1 * ca]); o.c.push(u, s < 0 ? 1 : 0, genre);
  }
  const g = (a, j) => P[Math.max(0, Math.min(nu, a)) * nv + (j + nv) % nv];
  for (let a = 0; a <= nu; a++) for (let j = 0; j < nv; j++) {
    const q = g(a, j), A = g(a - 1, j), B = g(a + 1, j), C = g(a, j - 1), D = g(a, j + 1), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - C[0], vy = D[1] - C[1], vz = D[2] - C[2];
    const x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux, l = Math.hypot(x, y, z) || 1; o.p.push(...q); o.n.push(-x / l, -y / l, -z / l);
    if (a < nu) { const i0 = b + a * nv + j, i1 = b + a * nv + (j + 1) % nv; o.i.push(i0, i0 + nv, i1, i1, i0 + nv, i1 + nv); }
  }
}
const clos = o => ({ p: new Float32Array(o.p), n: new Float32Array(o.n), c: new Float32Array(o.c), i: new Uint32Array(o.i) });
export function rosette(fin) {
  const o = { p: [], n: [], c: [], i: [] }, N = 30;
  for (let i = 0; i < N; i++) { const t = i / (N - 1), a = i * 2.39996, el = 1.36 - 1.28 * Math.pow(t, .8) + .1 * Math.sin(i * 7.3), L = .55 + 1.75 * Math.pow(t, .75); feuille(o, L, L * .31, L * .15, a, el, .75 - .75 * t, .04 + .22 * t, 0, fin ? 9 : 6, fin ? 10 : 7, .10 - .22 * t); }
  return clos(o);
}
export function fleur(fin) {
  const o = { p: [], n: [], c: [], i: [] }; for (let i = 0; i < 5; i++) feuille(o, 1.25, .33, .045, i * 1.25664, .36, 0, .06, 1, fin ? 8 : 5, 6, -.12);
  for (let i = 0; i < 10; i++) feuille(o, .72, .028, .05, i * .628 + .3, .95, .02, .05, 2, 3, 4, 0);
  feuille(o, 2.6, .07, .14, 0, -1.5708, 0, 0, 0, 3, 5, 0); return clos(o);
}
/* où poussent les plantes : le long de la fente, par touffes. 8 nombres : x y z taille, axe (x, z), tour, teinte */
export function semis(dense) {
  const R = [], F = []; let g = 7; const h = () => (g = Math.imul(g ^ g >>> 15, 2246822519) + 1013904223 | 0, (g >>> 0) / 4294967296);
  const touffes = [[-15.5, 5.5, 26], [-9.4, 2.4, 8], [9.2, 2.8, 10], [16.5, 5.2, 20], [27, 5, 9], [-29, 6, 10], [2.6, 1.5, 4]];
  for (const [cx, l, n] of touffes) for (let i = 0; i < Math.round(n * (dense ? 1 : .75)); i++) {
    const t = (h() + h() - 1), x = cx + t * l, dz = (h() - .5) * 3.4 * (1 - Math.abs(t) * .6), z = fente(x) + dz, s = (.8 + 1.5 * h() * (1 - Math.abs(t) * .55)), e = .5, gx = hauteur(x + 1.6, z) - hauteur(x - 1.6, z);
    const y = Math.max(hauteur(x, z), Math.min(hauteur(x, z + 1.7), hauteur(x, z - 1.7)) - .5) + .25; R.push(x, y, z, s, Math.max(-.5, Math.min(.5, -gx * .12)) + (h() - .5) * e, (h() - .35) * .8, h() * 6.28, h());
    if (h() > .52) for (let k = 0; k < 2 + h() * 3; k++) F.push(x + (h() - .5) * 2.4 * s, y + 1.7 * s + h() * 1.8, z + (h() - .3) * 2 * s, .7 + h() * .55, (h() - .5) * .9, h() * .9, h() * 6.28, h());
  }
  return { R: new Float32Array(R), F: new Float32Array(F) };
}
