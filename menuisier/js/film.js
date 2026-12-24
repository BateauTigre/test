// Le film de l'accueil : tout se déduit de la position du défilement, rien ne se joue tout seul sauf la poussière.
import { creer, aligner, lisse, doux, mix, borne } from './moteur.js';
import { planches, SENS, fois } from './meubles.js';
import { defaut } from './calcul.js';
const h1 = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const v3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1; d = Math.abs(d); let u = 1 - t, v = t; if (d < .9995) { const o = Math.acos(d), i = 1 / Math.sin(o); u = Math.sin((1 - t) * o) * i; v = Math.sin(t * o) * i; } const q = a.map((x, i) => x * u + b[i] * v * s), n = Math.hypot(...q); return q.map(x => x / n); };
const tourne = (k, a) => { const u = [h1(k + .3) - .5, h1(k + 1.7) - .5, h1(k + 2.9) - .5], n = Math.hypot(...u) || 1, s = Math.sin(a / 2) / n; return [u[0] * s, u[1] * s, u[2] * s, Math.cos(a / 2)]; };

// de A vers B : chaque planche part à son heure, tourne d'un tour, et une sur six passe devant l'objectif
export function voler(A, B, t, oeil, ampl = 1) {
  const n = Math.max(A.length, B.length), o = [];
  for (let i = 0; i < n; i++) {
    const dehors = b => ({ ...b, c: [(h1(i + 3) - .5) * 5200 + (h1(i) > .5 ? 2600 : -2600), 1500 + 2400 * h1(i + 5), 1200 + 1600 * h1(i + 8)] });
    const a = A[i] || dehors(B[i]), b = B[i] || dehors(A[i]), r = .5 * (n > 24 ? i / n * .7 + .3 * h1(i + 2) : h1(i + 2)), s = doux((t - r) / (1 - .5));
    if (s <= 0 || s >= 1) { const x = s <= 0 ? a : b; o.push({ ...x, v: (s <= 0 ? A : B)[i] ? 1 : 0 }); continue; }
    const f = 4 * s * (1 - s), c = v3(a.c, b.c, s), k = h1(i + 21);
    c[1] += f * (260 + 760 * k) * ampl; c[0] += f * (h1(i + 13) - .5) * 1500 * ampl; c[2] += f * (h1(i + 17) - .2) * 700 * ampl;
    if (i % 6 === 1) { const w = f * f * .62 * ampl, p = v3(oeil.c, oeil.v, .3); p[0] += (i % 12 === 1 ? -1 : 1) * 420; p[1] += (h1(i) - .5) * 300; for (let j = 0; j < 3; j++) c[j] = mix(c[j], p[j], w); }
    o.push({ c, d: v3(a.d, b.d, s), q: fois(tourne(i, s * Math.PI * 2 * (i % 2 ? 1 : -1)), slerp(a.q, b.q, s)), s: a.s, t: mix(a.t, b.t, s), g: s < .5 ? a.g : b.g });
  }
  return o;
}

/* Les plans. L : écran large, texte à gauche, meuble à droite. P : téléphone, texte en bas, meuble en haut. */
const VG = [.02, .60, -1, .85], VB = [0, .001, .56, 0], CL = 0;
export const PLANS = [
  { // 0 — collé au bois, dans le sens du fil
    L: { oeil: [-86, 806, 455], cible: [6, 768, -260], champ: 41, dy: .12, ouv: .42, point: 300, lettres: ['O', -2000, .05, .94, .56], voile: CL }, P: { oeil: [-52, 838, 500], cible: [4, 758, -220], champ: 60, dy: .13, ouv: .42, point: 330, lettres: ['O', -1900, .03, .97, .585], voile: CL }, cone: .915, expo: 1.75, relief: 2.0, brume: .8 },
  { // 1 — la console devant son nom
    L: { oeil: [-560, 430, 3300], cible: [0, 520, 0], champ: 34, dx: .16, dy: -.03, ouv: .6, lettres: ['L', -1000], voile: [-.25, .3, -1, .5] }, P: { oeil: [-720, 760, 4100], cible: [0, 760, 0], champ: 34, dy: -.06, ouv: .8, lettres: ['P', -1150], voile: [0, .001, .46, 0] }, cone: .895, expo: 2.0 },
  { // 2 — queues d'aronde
    L: { oeil: [905, 1010, 1240], cible: [405, 655, 735], champ: 27, dx: .2, dy: .02, ouv: 1.1, lettres: ['L', -1000], voile: VG }, P: { oeil: [1010, 1080, 1420], cible: [405, 655, 735], champ: 32, dy: -.17, ouv: 1.1, lettres: ['P', -1150], voile: VB }, cone: .925, expo: 2.0, relief: 1.4 },
  { // 3 — le plateau
    L: { oeil: [-1150, 1230, 1100], cible: [-40, 850, 0], champ: 38, dx: .26, dy: .04, ouv: 1, lettres: ['L', -1000], voile: [.08, .66, -1, .92] }, P: { oeil: [-1250, 1420, 1500], cible: [-20, 850, 0], champ: 45, dy: -.24, ouv: 1, lettres: ['P', -1150], voile: [0, .001, .70, 0] }, cone: .925, expo: 1.85, relief: 1.2 },
  { // 4 — tenon et mortaise
    L: { oeil: [1120, 960, 1020], cible: [470, 655, 110], champ: 32, dx: -.12, ouv: 1.1, lettres: ['L', -1000], voile: [1, .46, -1, .85] }, P: { oeil: [1240, 1040, 1160], cible: [470, 655, 110], champ: 38, dy: -.17, ouv: 1.1, lettres: ['P', -1150], voile: VB }, cone: .925, expo: 2.0, relief: 1.4 },
  { // 5 — l'explosion
    L: { oeil: [620, 420, 2650], cible: [0, 720, 0], champ: 50, dx: .12, ouv: .9, point: 2700, lettres: ['L', -1000], voile: [.0, .42, -1, .7] }, P: { oeil: [520, 520, 3300], cible: [0, 700, 0], champ: 50, dy: -.1, ouv: .9, point: 3100, lettres: ['P', -1150], voile: [0, .001, .42, 0] }, cone: .885, expo: 2.0 },
  { // 6 — table
    L: { oeil: [-1500, 900, 3900], cible: [0, 480, 0], champ: 35, dx: .16, dy: .05, ouv: .7, lettres: ['L', -1500, -1300], voile: VG, mot: ['TABLE', .60, .25, .62] }, P: { oeil: [-1700, 1350, 6300], cible: [0, 520, 0], champ: 41, dy: -.10, ouv: .7, lettres: ['P', -1500, -2600], voile: VB, mot: ['TABLE', .5, .20, .92] }, cone: .90, expo: 2.15 },
  { // 7 — banc
    L: { oeil: [1350, 480, 3050], cible: [0, 330, 0], champ: 34, dx: .15, dy: .1, ouv: .8, lettres: ['L', -1500, -1300], voile: VG, mot: ['BANC', .64, .30, .56] }, P: { oeil: [1500, 1000, 5400], cible: [0, 360, 0], champ: 38, dy: -.08, ouv: .8, lettres: ['P', -1500, -2600], voile: VB, mot: ['BANC', .5, .23, .92] }, cone: .915, expo: 2.1 },
  { // 8 — bibliothèque
    L: { oeil: [-1500, 620, 5500], cible: [0, 1130, 0], champ: 34, dx: .2, ouv: .6, lettres: ['L', -1500, -1300], voile: VG }, P: { oeil: [-1700, 900, 7900], cible: [0, 1150, 0], champ: 42, dy: -.13, ouv: .6, lettres: ['P', -1500, -2600], voile: VB }, cone: .875, expo: 2.3 },
  // 9 à 13 — cinq bois sur le même meuble : on longe les étagères
  ...[['chene', 'CHÊNE', [-1750, 1050, 1750], [-560, 1180, 0], [-1750, 1250, 2750], [-420, 1330, 0]], ['noyer', 'NOYER', [-250, 640, 2150], [-250, 900, 0], [-300, 800, 3300], [-120, 1080, 0]], ['frene', 'FRÊNE', [850, 1650, 2300], [230, 1330, 0], [1500, 1900, 3100], [220, 1330, 0]], ['hetre', 'HÊTRE', [420, 430, 2150], [-170, 640, 0], [1400, 520, 2700], [300, 720, 0]], ['bouleau', 'BOULEAU', [-1500, 1250, 3700], [0, 1150, 0], [-1500, 1200, 7300], [0, 1180, 0]]].map(([bois, mot, o, c, op, cp], i) => ({ bois,
    L: { oeil: o, cible: c, champ: 38, dx: .27, ouv: .75, lettres: ['L', -1500, -1300], voile: [.1, .5, -1, .9], mot: [mot, [.55, .56, .56, .6, .58][i], [.36, .30, .30, .30, .40][i], [.80, .78, .78, .72, .80][i]] }, P: { oeil: op, cible: cp, champ: 40, dy: -.15, ouv: .75, lettres: ['P', -1500, -2600], voile: [0, .001, .74, 0], mot: [mot, .5, [.22, .22, .22, .20, .30][i], .94] }, cone: .87, expo: [2.2, 2.7, 1.95, 2.05, 1.9][i], relief: 1.2 })),
  { // 14 — final : contre-plongée, le nom en entier
    L: { oeil: [760, 210, 3500], cible: [0, 560, -300], champ: 36, dx: .14, dy: .06, ouv: .7, lettres: ['L', -1000], voile: [-.3, .34, -1, .45] }, P: { oeil: [620, 260, 4000], cible: [0, 640, 0], champ: 34, dy: -.12, ouv: .7, lettres: ['P', -1150], voile: [0, .001, .64, 0] }, cone: .86, expo: 2.05 }
];
// un point de l'écran (0 à 1) ramené sur le plan vertical z, vu par la caméra d'un plan
const viser = (c, ratio, sx, sy, z) => { const [o, t] = [c.oeil, c.cible], n = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, w = n(t.map((v, i) => v - o[i])), d = n([-w[2], 0, w[0]]), h = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]], T = Math.tan(c.champ * Math.PI / 360), a = (sx - (c.dx || 0) - .5) * 2 * T * ratio, b = -(sy - (c.dy || 0) - .5) * 2 * T, r = w.map((v, i) => v + d[i] * a + h[i] * b), k = (z - o[2]) / r[2]; return [o[0] + r[0] * k, o[1] + r[1] * k]; };
const TEMPS = [[0, 0], [0, 0], [.17, .262], [.36, .56], [.62, .9], [1, 1]];

export async function preparer(canvas, opt) {
  const A = await creer(canvas, opt), J = A.J, nn = J.noms.length;
  const gf = ['xx', 'xy', 'xz', 'yx', 'yy', 'yz', 'zx', 'zy', 'zz'];
  const ORDRE = [0, 1, 2, 14, 17, 18, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16], gros = new Set(ORDRE);
  const decal = (t, i) => { const d = [0, 0, 0]; for (const m of J.moves) if (m.p.includes(i)) { const k = lisse((t - m.a) / (m.b - m.a)); for (let j = 0; j < 3; j++) d[j] += m.d[j] * k; } return d; };
  // une pièce de la console à l'instant t, et e : combien l'explosion l'a emportée
  const piece = (i, t, e, oeil) => {
    const r = J.rep[i], d = decal(t, i); let q = [0, 0, 0, 1];
    if (e > 0) { const u = [r[0] + d[0], r[1] + d[1] - 520, r[2] + d[2]], n = Math.hypot(...u) || 1, k = 180 + 900 * h1(i + 4), petit = !gros.has(i);
      for (let j = 0; j < 3; j++) d[j] += u[j] / n * k * e * [1.25, .8, .9][j]; d[1] += e * 240 * h1(i + 6); d[2] += e * 260 * h1(i + 31);
      if (i % 5 === 2 || (petit && i % 4 === 1)) { const p = v3([oeil[0], oeil[1], oeil[2]], [0, 700, 0], .3 + .3 * h1(i + 50)), w = e * e * .8, s = i % 2 ? 1 : -1; p[0] += s * (300 + 240 * h1(i)); p[1] += (h1(i + 70) - .4) * 520; const c = [r[0], r[1], r[2]]; for (let j = 0; j < 3; j++) d[j] = mix(d[j], p[j] - c[j], w); }
      q = tourne(i, e * (1.1 + 2.6 * h1(i + 12)) * (i % 2 ? 1 : -1)); }
    return { d, q };
  };
  const M = { table: planches(defaut('table')), banc: planches(defaut('banc')), biblio: planches(defaut('bibliotheque')) };
  const RATIO = { v: 1 }, V = {}; // dernier état, pour ne recalculer les ombres que si quelque chose a bougé
  let avant = '';
  const plan = (i, large) => { const p = PLANS[i], c = p[large ? 'L' : 'P']; const q = caler(i, large, RATIO.v); return { dx: 0, dy: 0, ...c, lettres: q.l, mot: q.m, cone: p.cone, expo: p.expo, relief: p.relief || 1.1, brume: p.brume ?? 1, point: c.point || Math.hypot(...c.oeil.map((v, j) => v - c.cible[j])), v: c.voile || [0, .001, -1, 0] }; };
  // nom et mots : placés d'après l'image voulue, quel que soit le format d'écran
  const AV = [5.31, 3.16], cache = {};
  const caler = (i, large, ratio) => { const k = i + '|' + large + '|' + ratio.toFixed(2); if (cache[k]) return cache[k]; const c = PLANS[i][large ? 'L' : 'P'], r = {};
    const l = c.lettres; if (l[0] === 'O') { const [x0, y0] = viser(c, ratio, l[2], l[4], l[1]), [x1] = viser(c, ratio, l[3], l[4], l[1]); r.l = [(x1 - x0) / AV[0], (x0 + x1) / 2, l[1], y0]; } else { const ref = i === 14 ? 14 : 1, q = PLANS[ref][large ? 'L' : 'P'], y = .5, [x0] = viser(q, ratio, large ? .03 : .04, y, l[1]), [x1] = viser(q, ratio, large ? .975 : .96, y, l[1]); r.l = [(x1 - x0) / AV[large ? 0 : 1], (x0 + x1) / 2, l[1], l[2] ?? (large ? 0 : 800)]; }
    if (c.mot) { const z = -2845, [m, sx, sy, w] = c.mot, a = viser(c, ratio, sx - w / 2, sy, z), b = viser(c, ratio, sx + w / 2, sy, z); r.m = [m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0] - a[0]]; }
    return cache[k] = r; };
  /* u : numéro de plan, avec la fraction du passage au suivant ; h : avancée dans l'étape, 0 à 1 ; s : souris */
  function etat(u, h, large, s = [0, 0]) {
    const N = PLANS.length - 1; u = borne(u, 0, N); RATIO.v = A.ratio(); const i = Math.min(N, Math.floor(u)), f = u - i, a = plan(i, large), b = plan(Math.min(N, i + 1), large), k = doux(f), n = (x, y) => mix(x, y, k);
    // caméra : on passe par un arc, et on ne s'arrête jamais tout à fait
    const o = v3(a.oeil, b.oeil, k), c = v3(a.cible, b.cible, k), g = 4 * k * (1 - k);
    if (i === 0) { o[1] += g * 130; o[0] -= g * 420; } if (i === 5) { o[2] += g * 500; } if (i === 8) o[2] += g * 200;
    const der = (h - .5) * (1 - f) * (i === 0 ? 0 : 1) * .16 + s[0] * .035, X = o[0] - c[0], Z = o[2] - c[2]; o[0] = c[0] + X * Math.cos(der) + Z * Math.sin(der); o[2] = c[2] - X * Math.sin(der) + Z * Math.cos(der); o[1] += s[1] * 40;
    if (i === 0) { const av = h * 120 * (1 - k); o[2] -= av; c[2] -= av; }
    if (o[1] < 60) o[1] = 60;
    A.pose({ oeil: o, cible: c, champ: n(a.champ, b.champ), dx: n(a.dx, b.dx), dy: n(a.dy, b.dy), ouv: n(a.ouv, b.ouv), point: n(a.point, b.point) });
    const F = A.uF; F.uExpo.value = n(a.expo, b.expo); F.uBrume.value = n(a.brume, b.brume); A.U.uRelief.value = n(a.relief, b.relief); A.U.uCone.value = n(a.cone, b.cone);
    // le voile : bas de l'image (téléphone) ou côté gauche (écran large), jamais les deux à moitié
    if ((a.v[0] > a.v[1]) !== (b.v[0] > b.v[1]) && a.v[2] < 0 && b.v[2] < 0) { const q = k < .5 ? a.v : b.v; F.uVoile.value.set(q[0], q[1], -1, q[3] * Math.abs(1 - 2 * k)); } // le voile change de côté
    else F.uVoile.value.set(n(a.v[0], b.v[0]), n(a.v[1], b.v[1]), a.v[2] < 0 && b.v[2] < 0 ? -1 : n(Math.max(a.v[2], .001), Math.max(b.v[2], .001)), n(a.v[3], b.v[3]));
    // le nom, debout au fond
    const la = a.lettres, lb = b.lettres, L = la.map((v, j) => mix(v, lb[j], i === 5 ? doux(f * 1.5) : k)); A.lettres(aligner(J.av, L[0], L[1], L[2], { y: L[3], lignes: !large && i > 0 ? [[0, 1, 2], [3, 4]] : null }));
    if (!large && i === 0) { const z = aligner(J.av, la[0], la[1], la[2], { y: la[3] }), w = aligner(J.av, lb[0], lb[1], lb[2], { y: lb[3], lignes: [[0, 1, 2], [3, 4]] }); A.lettres(z.map((p, j) => p.map((x, m) => mix(x, w[j][m], k)))); }
    // le mot peint au mur
    const m = f < .5 ? a.mot : b.mot; if (m) A.mot(...m, a.mot && b.mot && a.mot[0] === b.mot[0] ? 1 : lisse(Math.abs(f - .5) * 2.6 - .3)); else A.uDec.uMotF.value = 0;
    // le bois : un front traverse le meuble pendant le passage
    if (i >= 8 && u < 13.5) { const x = PLANS[i].bois || 'chene', y = PLANS[Math.min(13, i + 1)].bois; A.essences(y, x); A.front(-.82, -.5, .28, i === 13 ? 9 : mix(1.9, -2.6, lisse(f * 1.1))); } else { A.essences('chene', 'chene'); A.front(1, 0, 0, -99); }
    // le meuble
    const yaw = i === 0 ? mix(-Math.PI / 2, 0, k) : 0; A.tour.makeRotationY(yaw);
    const oeil = { c: o, v: c }; let sig;
    if (i < 6 && !(i === 5 && f > 0) || i === 14 || (i === 13 && f > .5)) {
      const T = i < 6 ? TEMPS[i] : [0, 0], t = i < 6 ? (i < 5 ? mix(mix(...T, h), mix(...T, h) , 0) : 1) : 0;
      let tt = t; if (i < 5 && f > 0) { const suiv = TEMPS[i + 1][0]; tt = mix(mix(...T, h), suiv, lisse(f)); }
      const e = i === 5 ? .28 + .72 * h : i === 4 ? .28 * lisse((f - .3) / .7) : 0; sig = 'c' + tt.toFixed(4) + e.toFixed(4) + yaw.toFixed(3);
      if (sig !== avant) for (let j = 0; j < nn; j++) { const { d, q } = piece(j, tt, e, plan(5, large).oeil); A.pp[j].set(...d, 1); A.pq[j].set(...q); }
      A.montrer({ console: true, planches: false });
    } else {
      A.montrer({ console: false, planches: true });
      if (i === 5) { sig = 'x' + f.toFixed(4); if (sig !== avant) { const E = [...ORDRE, ...Array.from({ length: nn }, (_, j) => j).filter(j => !gros.has(j))].map(j => { const { d, q } = piece(j, 1, 1, plan(5, large).oeil), r = J.rep[j], hh = [r[3], r[4], r[5]], ax = r[6], fx = r[7]; return { c: [r[0] + d[0], r[1] + d[1], r[2] + d[2]], d: [hh[ax], hh[fx], hh[3 - ax - fx]], q: fois(q, SENS[gf[ax * 3 + fx]]), s: j * 1.37 + 2, t: 1, g: J.genre[j] }; }); A.poser(voler(E, M.table, f, oeil, .8)); } }
      else { const a1 = i === 6 ? 'table' : i === 7 ? 'banc' : 'biblio', b1 = i === 6 ? 'banc' : 'biblio'; sig = a1 + (i < 8 ? f.toFixed(4) : ''); if (sig !== avant) A.poser(i < 8 && f > 0 ? voler(M[a1], M[b1], f, oeil) : M[a1]); }
    }
    A.zone(0, 0, i >= 5 && i < 14 ? 1900 : 1500);
    const lum = sig + A.U.uCone.value.toFixed(3) + L.map(Math.round); if (lum !== V.l) { A.ombresOk = false; V.l = lum; } avant = sig;
  }
  return { A, etat, J, piece, decal, plan };
}

/* ---------- la projection : une seule boucle, qui s'adapte à la machine et s'arrête quand on ne la voit plus */
const COTES = [
  { e: 1, a: [-400, 760, 190], b: [400, 760, 190], v: [0, 120, 0], t: '800' }, { e: 1, a: [400, 0, 190], b: [400, 760, 190], v: [90, 0, 20], t: '760' },
  { e: 2, p: 'cotd', a: [334, 633, 159], b: [334, 653, 159], v: [0, 0, 34], t: '20' }, { e: 2, p: 'cotd', a: [334, 712, 159], b: [334, 712, 143], v: [0, 26, 0], t: '16' }, { e: 2, p: 'face', a: [334, 628, 165], b: [334, 712, 165], v: [-60, 0, 14], t: '84' },
  { e: 3, p: 'plC', a: [-400, 735, 190], b: [-400, 760, 190], v: [-50, 0, 20], t: '25' }, { e: 3, p: 'plC', a: [-400, 760, 190], b: [400, 760, 190], v: [0, 0, 70], t: '800' },
  { e: 4, p: 'latd', a: [368, 705, 125], b: [368, 705, 149], v: [0, 52, 0], t: '24' }, { e: 4, p: 'latd', a: [368, 615, 149], b: [368, 705, 149], v: [0, 0, 30], t: '90' }, { e: 4, p: 'prd', a: [380, 735, -125], b: [380, 735, -170], v: [0, 40, 0], t: '45' }
];
const NS = 'http://www.w3.org/2000/svg';
export const ligne = svg => { const G = document.createElementNS(NS, 'g'), l = document.createElementNS(NS, 'path'), t = document.createElementNS(NS, 'text'); G.append(l, t); svg.append(G); return { G, l, t }; };
// une cote : attaches, ligne, traits obliques, chiffre dans l'axe
export const tracer = (o, A, B, a, b, texte) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, q = 5, tq = p => `M${p[0] - (ux - uy) * q} ${p[1] - (uy + ux) * q}L${p[0] + (ux - uy) * q} ${p[1] + (uy + ux) * q}`;
  o.l.setAttribute('d', `M${A[0]} ${A[1]}L${a[0] + (a[0] - A[0]) * .08} ${a[1] + (a[1] - A[1]) * .08}M${B[0]} ${B[1]}L${b[0] + (b[0] - B[0]) * .08} ${b[1] + (b[1] - B[1]) * .08}M${a[0]} ${a[1]}L${b[0]} ${b[1]}${tq(a)}${tq(b)}`);
  let an = Math.atan2(uy, ux) * 180 / Math.PI; if (an > 90 || an < -90) an += 180; if (an > 89) an -= 180; const k = an * Math.PI / 180, e = L < 40 ? 17 : 9;
  if (o.x !== texte) o.t.textContent = o.x = texte; o.t.setAttribute('transform', `translate(${(a[0] + b[0]) / 2 + Math.sin(k) * e} ${(a[1] + b[1]) / 2 - Math.cos(k) * e}) rotate(${an})`);
};
// résolution qui suit la machine ; rend faux si même au plus bas l'image ne suit pas
/* Téléphone : la netteté suit l'appareil. Si baisser ne change rien (économie d'énergie, 30 images par seconde), on n'insiste pas. */
function rythme(min) {
  let t = [], q = 1, avant = 0, qa = 1, sans = 0, pause = 4, haut = 0, somme = 0; const r = { q: 1, trop: false };
  r.mesure = ms => {
    if (ms > 900 || pause-- > 0) return false; pause = 0; t.push(ms); somme += ms; if (t.length < 12 && (somme < 900 || t.length < 4)) return false; somme = 0; const m = t.sort((a, b) => a - b)[t.length >> 1]; t = [];
    if (m <= 20.5) { avant = sans = haut = 0; return false; }
    if (avant && m > avant * .9) { if (++sans > 1) { pause = 600; avant = sans = 0; if (m > 29 && m < 36) { r.q = q = qa; return true; } return false; } } else { sans = 0; qa = q; }
    const n = Math.max(min, m > 110 ? 0 : q * Math.max(.62, Math.min(.88, Math.sqrt(15 / m)))); if (n === q) { if (m > 75 && ++haut > 1) r.trop = true; avant = 0; return false; }
    avant = m; q = r.q = n; pause = 3; return true;
  };
  return r;
}
export const cadence = (petit, fige) => { if (petit) { const r = rythme(.5); return { get q() { return r.q; }, mesurer(dt) { if (!fige) r.mesure(dt * 1000); return !r.trop; }, dpr(w, h) { return Math.min(devicePixelRatio || 1, 1.15, Math.sqrt(4.2e5 / (w * h))) * r.q; } }; } let q = 1, m = 16, n = 0; return { get q() { return q; }, mesurer(dt) { if (fige || dt > .8) return true; m += (dt * 1000 - m) * .12; if (++n < 14) return true; if (m > 27 && q > .5) { q = Math.max(.5, q * .8); n = 0; m = 18; } else if (m > 150) return false; else if (m < 11 && q < 1 && n > 240) { q = Math.min(1, q * 1.12); n = 0; } return true; }, dpr(w, h) { return Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.1e6 / (w * h))) * q; } }; };

export async function demarrer({ scene, canvas, svg, etapes, surPret, surPlan }) {
  const petit = innerWidth < 760, fige = location.hash === '#mesure';
  await Promise.all(['900 100px Rokkitt', '700 16px Rokkitt'].map(f => document.fonts.load(f)));
  const { A, etat, J, piece } = await preparer(canvas, { petit });
  const cotes = COTES.map(c => ({ ...c, txt: c.t, ...ligne(svg), i: c.p ? J.noms.indexOf(c.p) : -1 })), film = etapes.map(e => +e.dataset.plan), cad = cadence(petit, fige);
  let W = 0, H = 0, bornes = [], but = [0, 0], est = null, sou = [0, 0], se = [0, 0], boucle = 0, prec = 0, dernier = 0, vu = true, t0 = performance.now(), plan = -1, tr = 0, mort = false;
  const tailler = () => { A.taille(W, H, Math.max(.35, cad.dpr(W, H))); };
  const mesurer = () => { if (mort) return; const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); tailler(); bornes = etapes.map(e => { const b = e.getBoundingClientRect(); return [b.top + scrollY, b.height]; }); est = null; reveiller(); };
  const ou = () => { const y = scrollY + innerHeight * .5, n = bornes.length; for (let i = n - 1; i >= 0; i--) if (y >= bornes[i][0] || !i) { const k = film[i], p = (y - bornes[i][0]) / bornes[i][1], suit = film[i + 1] === k + 1 && k !== 13; const h = i ? borne(p / .55, 0, 1) : borne(scrollY / (innerHeight * .25), 0, 1); const f = suit ? borne((p - .52) / .48, 0, 1) : 0; if (k === 13 && y > bornes[i][0] + bornes[i][1] + innerHeight) return [14, 0]; return [k + f, f > 0 ? 1 : h]; } return [0, 0]; };
  const visible = () => { // la scène est-elle cachée par une feuille opaque ?
    const h = innerHeight; for (const e of etapes) { const b = e.getBoundingClientRect(); if (b.bottom > 8 && b.top < h - 8) return true; } return false; };
  const dessiner = t => { A.taille(W, H, Math.max(.35, cad.dpr(W, H))); etat(est[0], est[1], W > H, se); A.rendre(t);
    const u = est[0]; for (const c of cotes) { const f = borne(1 - Math.abs(u - c.e) * 5, 0, 1); if (f < .02) { if (c.on) { c.G.style.display = 'none'; c.on = 0; } continue; } if (!c.on) { c.G.style.display = ''; c.on = 1; } c.G.style.opacity = f;
      const T = [[0, 0], [0, 0], [.17, .262], [.36, .56], [.62, .9]][c.e], d = c.i < 0 ? [0, 0, 0] : piece(c.i, mix(...T, Math.min(1, est[1])), 0, [0, 0, 0]).d, P = v => A.projeter(v[0] + d[0], v[1] + d[1], v[2] + d[2], W, H), s = (p, v) => p.map((x, j) => x + v[j]); tracer(c, P(c.a), P(c.b), P(s(c.a, c.v)), P(s(c.b, c.v)), c.txt); } };
  const image = now => {
    boucle = 0; if (!vu || document.hidden) return; if (petit && now - prec < 10) return demander(); const brut = (now - prec) / 1000; prec = now; const dt = borne(brut, .001, .06);
    but = ou(); if (!est || Math.abs(but[0] - est[0]) > 4) { est = but.slice(); }
    const k = 1 - Math.exp(-dt * 7.5), ks = 1 - Math.exp(-dt * 3.5); est[0] += (but[0] - est[0]) * k; est[1] += (but[1] - est[1]) * k; if (Math.abs(but[0] - est[0]) < 3e-4) est[0] = but[0]; se[0] += (sou[0] - se[0]) * ks; se[1] += (sou[1] - se[1]) * ks;
    const bouge = Math.abs(but[0] - est[0]) + Math.abs(but[1] - est[1]) > .0015 || Math.hypot(sou[0] - se[0], sou[1] - se[1]) > .01;
    if (bouge) dernier = now; else if (now - tr < 40) return demander(); // au repos, la poussière se contente de 24 images par seconde
    const c0 = now - tr; tr = now; dessiner((now - t0) / 1000);
    if (bouge && c0 < 900 && !cad.mesurer(c0 / 1000)) { arreter(); surPret(false); return; }
    const p = Math.round(est[0]); if (p !== plan) { plan = p; surPlan?.(p); }
    if (now - dernier < 15000) demander(); // sans geste pendant 15 s, l'image se fige
  };
  const demander = () => { if (!boucle && !mort) boucle = requestAnimationFrame(image); }, reveiller = () => { dernier = performance.now(); demander(); }, arreter = () => { mort = true; cancelAnimationFrame(boucle); };
  const regarder = () => { const v = visible(); if (v !== vu) { vu = v; canvas.style.visibility = v ? '' : 'hidden'; } if (vu) reveiller(); };
  addEventListener('scroll', regarder, { passive: true });
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { sou = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; reveiller(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reveiller(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!mort) { arreter(); surPret(false); } });
  let l0 = innerWidth, rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth !== l0 || !petit) { l0 = innerWidth; mesurer(); } }, 120); });
  new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(mesurer, 120); }).observe(document.querySelector('main'));
  // première image avant de montrer quoi que ce soit
  mesurer(); est = ou(); dessiner(0); surPret(true); regarder(); if (fige) window.__film = { A, etat, dessiner, ou, get est() { return est; }, poser(u) { est = u; dessiner(3); }, n: () => A.R.info.render.frame };
}
