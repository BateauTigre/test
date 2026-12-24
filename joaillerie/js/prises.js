/* Orpin : le découpage du film de l'accueil. Une seule caméra, des prises accrochées au défilement.
   Chaque ligne : [section, avancement dans la section de 0 à 1, réglages]. Les unités sont des millimètres. */
export const FILM = { anneau: 'demijonc', metal: 'jaune', pierre: 'tourmaline', forme: 'rond', mm: 6.5, serti: 'griffes', taille: 53, gravure: 'Pour Louise', cote: 'dedans', ecriture: 'orpin', culasse: 43 };
export const SUITE = ['tourmaline', 'saphir', 'emeraude', 'grenat', 'diamant'];
export const MOTS = { tourmaline: 'tourmaline', saphir: 'saphir', emeraude: 'émeraude', grenat: 'grenat', diamant: 'diamant' };
const base = { ux: 0, uy: 1, uz: 0, rou: 0, ap: 7, lx: -.35, ly: .55, tx: 0, ty: 10, tz: 0, cone: .22, lum: 1, amb: 1, ecl: 1, mot: 0, nom: 0, expo: 1, raie: 1, dx: 0, dy: 0, lac: 0, couche: 0, nx: 0, ny: 19, nz: 46 };
const pr = (o, c, x) => { const v = { ...base, ox: o[0], oy: o[1], oz: o[2], cx: c[0], cy: c[1], cz: c[2], ...x }; v.foc = v.foc ?? Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]); return v; };
/* un point le long de l'anneau : angle depuis la pierre, distance au centre */
const sur = (a, r, z) => [Math.sin(a) * r, 9.77 + Math.cos(a) * r, z];
export function prises(debout) {
  const D = debout, h = { ux: 0, uy: .02, uz: -1 };
  return [
    ['ouvre', 0, pr([0, 23.35, .01], [0, 0, 0], { ...h, fov: D ? 2.0 : 1.7, foc: 3, ap: 0, mot: 1, dy: D ? -.30 : -.26 })],
    ['ouvre', .10, pr([0, 23.5, .02], [0, 0, 0], { ...h, fov: D ? 1.95 : 1.65, foc: 2.4, ap: 0, mot: 1, dy: D ? -.28 : -.22 })],
    ['ouvre', .30, pr([0, 26.6, .5], [0, 15, -.1], { ...h, fov: D ? 1.35 : 1.05, foc: 3.6, ap: 3, mot: .8, ty: 12 })],
    ['ouvre', .50, pr([1.5, 32, 5], [0, 19, 0], { ux: 0, uy: .5, uz: -.8, fov: D ? 1.25 : .82, foc: 11, ap: 8, mot: .1, ty: 12 })],
    ['ouvre', .72, pr([9, 29, D ? 25 : 19], [D ? 1 : -2, 14, 0], { fov: D ? .82 : .72, foc: D ? 27 : 21, ap: 9, lx: -.6, ty: 12 })],
    ['route', .08, pr([13.4, 15.4, 5.2], [D ? 5.5 : 4, 17.4, -1.5], { ux: .5, uy: .86, fov: D ? 1.05 : .92, foc: 9, ap: 9, lx: -.7, ty: 12 })],
    ['route', .36, pr(sur(.72, 14.4, 4.3), sur(1.22, 10.1, .2), { ux: .55, uy: .83, fov: D ? 1.1 : .92, foc: 6.6, ap: 15, amb: 1.7, lx: -.6, ty: 12, tx: 3, cone: .14 })],
    ['route', .62, pr(sur(1.36, 14.2, 5.0), sur(1.95, 9.9, 0), { ux: .4, uy: .9, fov: D ? 1.1 : .92, foc: 7.8, ap: 14, amb: 1.5, lx: -.5, ty: 8, tx: 3, cone: .14 })],
    ['route', .88, pr([10, 6.6, 17], [D ? 1.5 : -1, 5, 0], { fov: D ? .95 : .72, foc: 17, ap: 9, lx: -.4, ty: 5, cone: .18 })],
    ['graver', .18, pr([.8, D ? 9.6 : 8.4, D ? 14 : 7.6], [0, D ? 2.6 : 1.9, -.3], { fov: D ? .98 : .86, foc: D ? 15.8 : 10, ap: 8, ty: 3, cone: .18, lx: -.3, dy: D ? .06 : .16 })],
    ['graver', .78, pr([-.9, D ? 9.2 : 8.1, D ? 13.2 : 7.1], [0, D ? 2.5 : 1.8, -.3], { fov: D ? .98 : .86, foc: D ? 15 : 9.4, ap: 8, ty: 3, cone: .18, lx: .1, dy: D ? .06 : .16 })],
    ...SUITE.flatMap((p, i) => {
      const s = i % 2 ? 1 : -1, a = s * [.12, .26, .20, .32, .10][i];
      const v = (t, d, y, cy, nz, ny) => { const k = a + t * s, o = [Math.sin(k) * d, y, Math.cos(k) * d], g = D ? 0 : -s * (d * .16); // la pierre d'un côté, le texte de l'autre
        const c = [Math.cos(k) * -g * s * s, cy, Math.sin(k) * g]; return pr(o, c, { fov: D ? .80 : .60, foc: Math.hypot(d, y - 22.4) - .8, ap: D ? 5 : 6, cone: .15, lx: s * .55, ly: .6, ty: 16, nom: 1, nx: -Math.sin(k) * 34 + (D ? 0 : -g * 2.1), ny, nz, lum: 1.05 }); };
      return D ? [['p-' + p, .22, v(-.05, 40, 33, 16.6, 29, 26)], ['p-' + p, .66, v(.08, 25, 34, 19.4, 20, 21)], ['p-' + p, .88, { ...v(.12, 26, 35, 19.6, 20, 21), dy: -.34 }]]
        : [['p-' + p, .22, v(-.05, 33, 32, 16.6, 52, 18.5)], ['p-' + p, .72, v(.08, 20, 34, 20.4, 41, 15)]];
    }),
    ['plante', .30, pr([-17.5, 9.5, 3.5], [-15, .6, -8.6], { fov: D ? .95 : .72, foc: 14, ap: 12, tx: -14, ty: 0, tz: -8, cone: .12, lx: .5, ly: .5 })],
    ['plante', .75, pr([-15, 7.8, 9.5], [-11.5, 1.4, -8], { fov: D ? .95 : .72, foc: 18.6, ap: 11, tx: -12, ty: 0, tz: -8, cone: .13, lx: .2, ly: .5 })],
    ['venir', .25, pr([-13, 12, D ? 66 : 48], [D ? 0 : 10, D ? 17 : 14, -2], { fov: D ? .86 : .62, foc: 50, ap: 3, cone: .17, lx: -.5, ty: 8 })],
    ['venir', 1, pr([-7, 16, D ? 74 : 58], [D ? 0 : 11, D ? 18 : 15, -2], { fov: D ? .86 : .62, foc: 60, ap: 3, cone: .20, lx: -.2, ty: 8 })]
  ];
}
export const pierreDe = s => s.startsWith('p-') ? s.slice(2) : s === 'plante' || s === 'venir' ? 'diamant' : 'tourmaline';
