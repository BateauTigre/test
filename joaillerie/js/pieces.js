/* Les pièces : une seule scène derrière la page, une bague par écran. Entre deux, la lampe s'éteint et se rallume. */
import { scene, lampe, calme, effacer } from './outils.js';
import { lire } from './etat.js';
const P = [...document.querySelectorAll('.piece')], E = P.map(p => ({ ...lire(p.dataset.q), gravure: '' })), N = P.map(p => p.querySelector('h2').textContent), doux = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const base = { ux: 0, uy: 1, uz: 0, rou: 0, fov: .60, ap: 5, tz: 0, cone: .16, amb: 1, ecl: 1, mot: 0, expo: 1, raie: 1, dx: 0, dy: 0, couche: 0, nom: 1 };
async function tourner() {
  const f = await scene(document.getElementById('toile'), E[0]); if (!f) return; E.forEach(e => f.prevoir(e)); const L = lampe(document.getElementById('incliner')), voile = effacer(document.querySelectorAll('.piece .dit')); let ou = -1, T = [], av = -1, bouge = 0;
  const mesurer = () => { T = P.map(p => { const r = p.getBoundingClientRect(); return [r.top + scrollY, r.height]; }); }; mesurer();
  const placer = t => {
    const H = innerHeight, D = H > innerWidth, y = scrollY + H * .5; if (scrollY !== av) { av = scrollY; bouge = t; voile(); } let i = 0; while (i < T.length - 1 && y > T[i + 1][0]) i++;
    if (i !== ou) { ou = i; f.definir(E[i]); f.placer(); f.nommer(N[i].toLowerCase()); document.documentElement.dataset.pierre = E[i].pierre; }
    const [t0, h] = T[i], k = Math.max(-.2, Math.min(1.2, (y - t0) / h)), s = i % 2 ? 1 : -1, sans = E[i].pierre === 'aucune', et = E[i].serti === 'etoile', g = sans ? 2 * f.ro - .6 : f.pg[1], q = doux(.2, .85, k), bas = sans || et;
    const d = (D ? 47 : 40) - q * (D ? 17 : bas ? 9 : 17), a = s * (.12 + .22 * q), haut = g + (bas ? 7 : 9) + q * (bas ? 5 : 4), vise = g - (D ? 6.5 - (i ? 0 : 7 * (1 - doux(.25, .44, k))) : 5.5) + q * (bas ? 1.5 : 3.6), cote = D ? 0 : s * d * .165, seul = L.pris ? 0 : 1, b = t / 1000, lx = L.x * .85 + seul * Math.sin(b * .5) * .6, ly = L.y * .4 + seul * Math.sin(b * .33) * .2;
    const lum = Math.min(i === 0 ? 1 : doux(0, H * .22, y - t0), i === T.length - 1 ? 1 : doux(0, H * .22, t0 + h - y));
    Object.assign(f.v, base, { ox: Math.sin(a) * d + L.x * .5, oy: haut + L.y * .3, oz: Math.cos(a) * d, cx: Math.cos(a) * cote, cy: vise, cz: -Math.sin(a) * cote, foc: Math.hypot(d, haut - g) - .8, lac: s * (.55 - q * .5), lx: s * .5 + lx, ly: .55 + ly, tx: lx * 3, ty: 14 + ly * 5, lum: .02 + lum * 1.05, amb: .25 + lum * .75, nom: lum * (i ? doux(H * .28, H * .5, y - t0) : doux(.30, .44, k)) * (i === T.length - 1 ? 1 : doux(H * .26, H * .48, t0 + h - y)), nx: -Math.sin(a) * 34 + (D ? 0 : cote * 2), dy: D ? -.40 * doux(.66, .86, k) : 0, ny: D ? (bas ? 24.5 - q * 9 : 25 - q * 7.5) : bas ? 19 - q * 6 : 21 - q * 5, nz: D ? 29 - q * 7 : 54 - q * 10 });
    f.vif = 9; f.eco = t - bouge > 1800 && t - L.t > 1200;
  };
  f.avant = (dt, t) => placer(t); placer(0); f.lancer(); addEventListener('resize', mesurer); new ResizeObserver(mesurer).observe(document.querySelector('main'));
}
if (!calme && document.documentElement.classList.contains('film')) { const go = () => setTimeout(tourner, 60); document.readyState === 'complete' ? go() : addEventListener('load', go); }
