/* Orpin : toute la géométrie de la bague, en millimètres.
   Repère de la bague : axe du doigt = z, pierre vers +y. */

const TAU = Math.PI * 2;

/* ---------- Sections d'anneau : [saillie radiale, position axiale, normale radiale, normale axiale] ---------- */

export const ANNEAUX = {
  jonc:       { l: 2.5, e: 2.5 },
  demijonc:   { l: 2.7, e: 1.75 },
  ruban:      { l: 4.2, e: 1.6 },
  couteau:    { l: 3.0, e: 2.1 },
  fil:        { l: 1.5, e: 1.5 }
};

function arc(out, cx, cz, r, a0, a1, n) {
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, c = Math.cos(a), s = Math.sin(a);
    out.push([cx + r * c, cz + r * s, c, s]);
  }
}

/* polygone convexe (sens direct) aux angles arrondis */
function polyArrondi(pts, rayons, seg = 6) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = rayons[i];
    let u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]];
    const lu = Math.hypot(...u), lv = Math.hypot(...v);
    u = u.map(x => x / lu); v = v.map(x => x / lv);
    const n0 = Math.atan2(-u[0], u[1]); let n1 = Math.atan2(-v[0], v[1]);
    while (n1 < n0) n1 += TAU;
    const t = Math.tan((n1 - n0) / 2) * r;
    const cx = p[0] - u[0] * t - Math.cos(n0) * r, cz = p[1] - u[1] * t - Math.sin(n0) * r;
    arc(out, cx, cz, r, n0, n1, seg);
  }
  return out;
}

export function section(type) {
  const { l, e } = ANNEAUX[type], w = l / 2, out = [];
  if (type === 'jonc' || type === 'fil') { arc(out, e / 2, 0, e / 2, 0, TAU * 47 / 48, 47); return out; }
  if (type === 'ruban')
    return polyArrondi([[0, -w], [e, -w], [e, w], [0, w]], [.42, .2, .2, .42], 8);
  if (type === 'couteau')
    return polyArrondi([[0, -w], [e * .42, -w], [e, 0], [e * .42, w], [0, w]], [.35, .3, .14, .3, .35], 8);
  // demi-jonc : dos bombé, intérieur presque plat
  const N = 34, h = .35, b = e - h;
  for (let i = 0; i <= N; i++) {
    const a = -Math.PI / 2 + Math.PI * i / N, c = Math.cos(a), s = Math.sin(a);
    const nx = c / b, nz = s / w, k = Math.hypot(nx, nz);
    out.push([h + b * c, w * s, nx / k, nz / k]);
  }
  arc(out, h, w - h, h, Math.PI / 2, Math.PI, 7);
  arc(out, h, -w + h, h, Math.PI, Math.PI * 1.5, 7);
  return out;
}

export function aireSection(type) {
  const p = section(type); let a = 0, c = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length], k = p[i][0] * q[1] - q[0] * p[i][1];
    a += k; c += (p[i][0] + q[0]) * k;
  }
  return { aire: Math.abs(a / 2), centre: c / (3 * a) };
}

/* ---------- Petites aides de maillage ---------- */

class Maille {
  constructor() { this.p = []; this.n = []; this.i = []; }
  grille(lignes, cols, f, boucleL, boucleC, inverse) {
    const base = this.p.length / 3, P = [];
    for (let a = 0; a < lignes; a++) for (let b = 0; b < cols; b++) P.push(f(a, b));
    const g = (a, b) => P[((a + lignes) % lignes) * cols + (b + cols) % cols];
    for (let a = 0; a < lignes; a++) for (let b = 0; b < cols; b++) {
      const q = g(a, b); this.p.push(q[0], q[1], q[2]);
      if (q.length > 3) { this.n.push(q[3], q[4], q[5]); continue; }
      const a0 = boucleL ? g(a - 1, b) : g(Math.max(a - 1, 0), b), a1 = boucleL ? g(a + 1, b) : g(Math.min(a + 1, lignes - 1), b);
      const b0 = boucleC ? g(a, b - 1) : g(a, Math.max(b - 1, 0)), b1 = boucleC ? g(a, b + 1) : g(a, Math.min(b + 1, cols - 1));
      const ux = a1[0] - a0[0], uy = a1[1] - a0[1], uz = a1[2] - a0[2], vx = b1[0] - b0[0], vy = b1[1] - b0[1], vz = b1[2] - b0[2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const k = (inverse ? -1 : 1) / (Math.hypot(x, y, z) || 1);
      this.n.push(x * k, y * k, z * k);
    }
    const L = boucleL ? lignes : lignes - 1, C = boucleC ? cols : cols - 1;
    for (let a = 0; a < L; a++) for (let b = 0; b < C; b++) {
      const A = base + a * cols + b, B = base + ((a + 1) % lignes) * cols + b, D = base + a * cols + (b + 1) % cols, E = base + ((a + 1) % lignes) * cols + (b + 1) % cols;
      this.i.push(A, B, D, D, B, E);
    }
  }
  fin() { return { p: new Float32Array(this.p), n: new Float32Array(this.n), i: new Uint32Array(this.i) }; }
}

/* ---------- Anneau ---------- */

export function maillageAnneau(type, ri, affine, N = 256) {
  const s = section(type), m = new Maille(), F = t => { // l'anneau s'affine vers la pierre
    let d = Math.abs(t) > Math.PI ? TAU - Math.abs(t) : Math.abs(t);
    return 1 - affine * Math.exp(-Math.pow(d / .75, 2));
  };
  m.grille(N, s.length, (a, b) => {
    const t = a / N * TAU, q = s[b], f = F(t), r = ri + q[0] * (.35 + .65 * f), st = Math.sin(t), ct = Math.cos(t);
    return [st * r, ct * r, q[1] * f, st * q[2], ct * q[2], q[3]];
  }, true, true);
  return m.fin();
}

/* ---------- Contours de pierre (demi-largeur 1 selon x, longueur selon z) ---------- */

export const FORMES = {
  rond: { k: 1 }, ovale: { k: 1.34 }, coussin: { k: 1.08 }, emeraude: { k: 1.36 }, poire: { k: 1.5 }
};

export function contour(forme, N = 192) {
  const pts = [], k = FORMES[forme].k;
  if (forme === 'emeraude') {
    const c = .34, r = .05, P = [[1, -k + c], [1, k - c], [1 - c, k], [-1 + c, k], [-1, k - c], [-1, -k + c], [-1 + c, -k], [1 - c, -k]];
    for (let i = 0; i < 8; i++) {
      const p = P[i], q = P[(i + 1) % 8], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = L > 1 ? 14 : 6;
      for (let j = 0; j <= n; j++) { const t = r + (L - 2 * r) * j / n; pts.push([p[0] + u[0] * t, p[1] + u[1] * t]); }
    }
  } else for (let i = 0; i < N; i++) {
    const t = i / N * TAU, c = Math.cos(t), s = Math.sin(t);
    if (forme === 'coussin') { const e = 2 / 2.75; pts.push([Math.sign(c) * Math.pow(Math.abs(c), e), k * Math.sign(s) * Math.pow(Math.abs(s), e)]); }
    else if (forme === 'poire') {
      // ventre rond en bas, pointe en haut (+z)
      const z = s, x = c * (z > 0 ? Math.pow(1 - z * z, .5) * .0 + (1 - Math.pow(z, 1.55)) / Math.max(Math.sqrt(1 - z * z), 1e-3) : 1);
      pts.push([x, z > 0 ? z * (2 * k - 1) : z]);
    } else pts.push([c, s * k]);
  }
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z) || 1;
    return { x: p[0], z: p[1], nx: x / l, nz: z / l };
  });
}

/* ---------- Facettes : plans (nx, ny, nz, d) avec n·p <= d. Rondiste en y = 0 ---------- */

const T = .57;                      // table : 57 % du diamètre
const RONDISTE = .022;
const CC = Math.tan(34.5 * Math.PI / 180) * (1 - T);  // hauteur de couronne

export function facettes(forme, R, culasse = 40.9) {
  const C = contour(forme), plans = [], roue = [];
  const support = (nx, nz) => { let m = -1e9; for (const q of C) m = Math.max(m, q.x * nx + q.z * nz); return m; };
  const plan = (nx, nz, d1, y1, d2, y2) => { // plan passant par deux points (distance, hauteur) vus de profil
    let a = y1 - y2, b = d2 - d1; if (a < 0) { a = -a; b = -b; } const l = Math.hypot(a, b); a /= l; b /= l;
    plans.push([nx * a, b, nz * a, (a * d1 + b * y1) * R]);
  };
  const g = RONDISTE;
  let hc = CC, pd = Math.tan(culasse * Math.PI / 180);
  if (forme === 'emeraude') {
    hc = .30; const D = [];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; D.push([Math.round(Math.cos(a)), Math.round(Math.sin(a))]); }
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; D.push([Math.cos(a), Math.sin(a)]); }
    const cour = [[0, 0], [.12, .135], [.235, .23], [.35, .30]], cul = [[0, 0], [.17, .235], [.42, .52], [.80, .86]];
    for (const [x, z] of D) {
      const h = support(x, z);
      for (let k = 0; k < 3; k++) {
        plan(x, z, h - cour[k][0], g + cour[k][1], h - cour[k + 1][0], g + cour[k + 1][1]);
        plan(x, z, h - cul[k][0], -g - cul[k][1], h - cul[k + 1][0], -g - cul[k + 1][1]);
      }
    }
    pd = 1.02;
  } else {
    // chaque facette touche le contour au point de même paramètre qu'une pierre ronde
    const at = a => { const q = C[Math.round(((a / TAU) % 1 + 1) % 1 * C.length) % C.length]; return [q.nx, q.nz, q.x * q.nx + q.z * q.nz]; };
    const c1 = Math.cos(Math.PI / 16), c2 = Math.cos(Math.PI / 8);
    for (let k = 0; k < 8; k++) {
      const a = k * TAU / 8, [x, z, h] = at(a), [sx, sz, sh] = at(a + TAU / 16);
      plan(x, z, h, g, h * T, g + hc);                                   // bézel
      plan(sx, sz, sh * T * c2, g + hc, sh * .763, g + hc * .6863);      // étoile
      plan(x, z, h, -g, 0, -g - pd);                                     // pavillon
      for (const o of [1, 3]) {
        const [hx, hz, hh] = at(a + o * TAU / 32);
        plan(hx, hz, hh * c1, g, hh * .7483, g + hc * .6863);            // haléfis du dessus
        plan(hx, hz, hh * c1, -g, hh * .2256, -g - pd * .7875);          // haléfis du dessous
      }
    }
  }
  plans.push([0, 1, 0, (g + hc) * R]);
  const pas = forme === 'emeraude' ? 1 : 2;
  for (let i = 0; i < C.length; i += pas) { const q = C[i]; roue.push([q.nx, 0, q.nz, (q.x * q.nx + q.z * q.nz) * R * .9985]); }
  return { plans, roue, couronne: (g + hc) * R, culasse: (g + pd) * R };
}

/* maillage du polyèdre : chaque plan est une grande face découpée par tous les autres */
export function maillagePierre({ plans, roue }) {
  const tous = plans.concat(roue), p = [], n = [], idx = [];
  tous.forEach((P, k) => {
    const N = P, a = Math.abs(N[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    let u = [N[1] * a[2] - N[2] * a[1], N[2] * a[0] - N[0] * a[2], N[0] * a[1] - N[1] * a[0]]; const l = Math.hypot(...u); u = u.map(x => x / l);
    const v = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]], S = 60;
    let poly = [[-S, -S], [S, -S], [S, S], [-S, S]].map(([s, t]) => [0, 1, 2].map(i => N[i] * N[3] + u[i] * s + v[i] * t));
    for (let j = 0; j < tous.length && poly.length; j++) {
      if (j === k) continue; const Q = tous[j], out = [];
      if (Math.abs(Q[0] - N[0]) + Math.abs(Q[1] - N[1]) + Math.abs(Q[2] - N[2]) < 1e-5) { if (j < k) poly = []; continue; }
      for (let i = 0; i < poly.length; i++) {
        const A = poly[i], B = poly[(i + 1) % poly.length], da = A[0] * Q[0] + A[1] * Q[1] + A[2] * Q[2] - Q[3], db = B[0] * Q[0] + B[1] * Q[1] + B[2] * Q[2] - Q[3];
        if (da <= 1e-7) out.push(A);
        if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) { const t = da / (da - db); out.push([0, 1, 2].map(i => A[i] + (B[i] - A[i]) * t)); }
      }
      poly = out;
    }
    if (poly.length < 3) return;
    const b = p.length / 3; poly.forEach(q => { p.push(...q); n.push(N[0], N[1], N[2]); });
    for (let i = 1; i < poly.length - 1; i++) idx.push(b, b + i, b + i + 1);
  });
  return { p: new Float32Array(p), n: new Float32Array(n), i: new Uint32Array(idx) };
}

/* ---------- Monture ---------- */

function catmull(P, n) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, P.length - 1)];
    for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); }
  }
  out.push(P[P.length - 1]); return out;
}

/* griffe : tige qui monte de l'anneau, longe la culasse, passe le rondiste et se rabat sur la couronne */
function griffe(m, ex, ez, prof, seg = 22) {
  const C = catmull(prof, 10), n = C.length, bouts = 6, L = [];
  for (let i = 0; i < n; i++) {
    const a = C[Math.max(i - 1, 0)], b = C[Math.min(i + 1, n - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L.push({ r: C[i][0], y: C[i][1], w: C[i][2], tr: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l, k: 1, d: 0 });
  }
  const f = L[n - 1];
  for (let j = 1; j <= bouts; j++) { const a = j / bouts * Math.PI / 2; L.push({ ...f, r: f.r + f.tr * Math.sin(a) * f.w * .8, y: f.y + f.ty * Math.sin(a) * f.w * .8, w: f.w * Math.max(Math.cos(a), .02), d: Math.sin(a), k: Math.cos(a) }); }
  m.grille(L.length, seg, (i, j) => {
    const q = L[i], a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a);
    // normale dans le plan (radial, y) : (ty, -tr) ; latéral : (-ez, ex)
    const R = q.r + q.ty * c * q.w, Y = q.y - q.tr * c * q.w, S = s * q.w;
    const nR = q.ty * c * q.k + q.tr * q.d, nY = -q.tr * c * q.k + q.ty * q.d, nS = s * q.k;
    return [ex * R - ez * S, Y, ez * R + ex * S, ex * nR - ez * nS, nY, ez * nR + ex * nS];
  }, false, true);
}

/* surface qui suit le contour de la pierre : liste de [échelle, décalage, hauteur] */
function chaton(m, C, R, prof, ferme) {
  m.grille(prof.length, C.length, (i, j) => {
    const [s, o, y, kz = 1] = prof[i], q = C[j]; return [q.x * R * s + q.nx * o, y, (q.z * R * s + q.nz * o) * kz];
  }, ferme, true);
}

export function monture({ serti, forme, R, gem, dessus, larg }) {
  // y du rondiste au-dessus du centre de la bague
  const m = new Maille(), C = contour(forme), k = FORMES[forme].k;
  let yG;
  if (serti === 'etoile') {
    yG = dessus - gem.couronne * .55;
    const pr = [[1, .02, dessus + .01], [1, .0, yG + .02], [.9, 0, yG - .2]];
    chaton(m, C, R, pr, false);
    return { y: yG, ...m.fin() };
  }
  if (serti === 'clos') {
    yG = dessus + Math.max(gem.culasse * .42, gem.culasse - .62); // la pointe de la pierre reste dans le chaton
    const b = dessus - .75, h = yG - b, g = [];
    const kz = Math.min(1, larg * .40 / (R * k * .6)), P = [[.60, 0, b], [.66, .02, b + h * .15], [.79, .10, b + h * .38], [.90, .28, b + h * .62], [.97, .44, b + h * .82], [1, .50, b + h * .97], [1, .50, yG + .12]].map(([s, o, y]) => [s, o, y, Math.max(((1 - (yG - y) / gem.culasse) * k * R + .22) / (s * k * R + o), kz + (1 - kz) * Math.pow(Math.min(1, (y - b) / (h * .8)), .5))]).map(q => [q[0], q[1], q[2], Math.min(1, q[3])]);
    g.push([.02, 0, b, kz]);
    catmull(P, 5).forEach(q => g.push(q));
    const rl = .17; // lèvre rabattue
    for (let i = 1; i <= 9; i++) { const a = i / 9 * Math.PI * .92; g.push([1, .50 - rl * 1.9 * (1 - Math.cos(a)) , yG + .12 + Math.sin(a) * rl * 1.25 + (1 - Math.cos(a)) * .05]); }
    g.push([1, -.16, yG + .06]); g.push([1, -.14, yG - .1]);
    chaton(m, C, R, g, false);
    return { y: yG, ...m.fin() };
  }
  yG = dessus + gem.culasse * .86;
  const e = Math.min(.44, .28 + R * .042), H = yG - dessus;
  // où poser les griffes, en paramètre de contour
  const pos = forme === 'rond' ? (R > 3 ? [0, 1, 2, 3, 4, 5].map(i => i / 6 + 1 / 12) : [.125, .375, .625, .875])
    : forme === 'poire' ? [.25, .02, .48, .64, .86] : forme === 'emeraude' ? null : [.115, .385, .615, .885];
  const ang = pos ? pos.map(t => C[Math.round(t * C.length) % C.length]) : [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => ({ x: a * .83, z: b * (k - .17) }));
  for (const q of ang) {
    const d = Math.hypot(q.x, q.z), ex = q.x / d, ez = q.z / d, D = d * R, pente = (gem.couronne) / (D * .43);
    griffe(m, ex, ez, [
      [Math.min(D * .30, 1.5), dessus - .5, e * 1.02], [Math.min(D * .42, 1.9), dessus + H * .22, e * .98], [D * .74, yG - H * .36, e * .96],
      [D + e * .62, yG - .05, e * .97], [D + e * .52, yG + gem.couronne * .22, e * .96], [D * .925, yG + (D * .075) * pente + e * .55, e * .84], [D * .86, yG + (D * .14) * pente * .96 + e * .42, e * .72]
    ]);
  }
  // panier : un fil qui relie les griffes sous la pierre
  const tube = (s, y, r) => { const g = []; for (let i = 0; i < 12; i++) { const a = -i / 12 * TAU; g.push([s, Math.cos(a) * r, y + Math.sin(a) * r]); } chaton(m, C, R, g, true); };
  tube(.70, yG - H * .40, e * .72);
  // embase soudée sur l'anneau
  const b = Math.min(1, 1.55 / R);
  chaton(m, C, R, catmull([[.10, 0, dessus + H * .20], [.30 * b, 0, dessus + H * .19], [.42 * b, .04, dessus + H * .13], [.45 * b, .10, dessus + .05], [.56 * b, .22, dessus - .45]], 4).reverse(), false);
  return { y: yG, ...m.fin() };
}
