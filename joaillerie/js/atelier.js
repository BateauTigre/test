/* L'atelier : la même bague à quatre moments, dans la même lumière ; et la page 404, une monture qui attend sa pierre */
import { scene, lampe, calme } from './outils.js';
const T = document.getElementById('toile'), etapes = [...document.querySelectorAll('[data-etape]')], E0 = { anneau: 'demijonc', metal: 'jaune', pierre: 'saphir', forme: 'rond', mm: 6.5, serti: 'griffes', taille: 53, gravure: '', cote: 'dedans', ecriture: 'orpin' };
const base = { ux: 0, uy: 1, uz: 0, rou: 0, fov: .60, ap: 6, tx: 0, tz: 0, cone: .16, lum: 1, amb: 1, ecl: 1, mot: 0, nom: 0, expo: 1, raie: 1, dx: 0, dy: 0, couche: 0 };
async function tourner() {
  const f = await scene(T, E0); if (!f) return; const L = lampe(document.getElementById('incliner')), seul = !etapes.length; let ou = -1; f.vif = 3.2;
  const placer = t => {
    const D = T.clientHeight > T.clientWidth, k = D ? 1.32 : 1; let i = 1; if (!seul) { i = 0; etapes.forEach((e, j) => { if (e.getBoundingClientRect().top < innerHeight * .62) i = j; }); }
    if (i !== ou) { const de = ou; ou = i; f.vide = i === 1; f.definir({ ...E0, pierre: i === 0 ? 'aucune' : 'saphir', gravure: i === 3 ? 'Nantes, 3 mai' : '' }); f.causK = ''; document.documentElement.dataset.pierre = i > 1 ? 'saphir' : 'aucune'; if (de >= 0) { if (i === 0) f.tomber(2); if (i === 1) f.gerbe(34); if (i === 2) f.eclater(); if (i === 3) for (let j = 0; j < 5; j++) f.etinceler(14, j / 4); } }
    const a = t / 1000, lx = L.pris ? L.x : Math.sin(a * .5) * .6, ly = L.pris ? L.y : Math.sin(a * .33) * .4, c = D ? 0 : -7;
    const p = [{ ox: 6, oy: 15, oz: 37 * k, cx: c, cy: D ? 8 : 10, lac: -.75 }, { ox: 5, oy: 31, oz: 21 * k, cx: c * .7, cy: D ? 15 : 17.5, lac: -.3 }, { ox: -4, oy: 30, oz: 19 * k, cx: c * .7, cy: D ? 17 : 19.5, lac: .2 }, { ox: .6, oy: 9.4, oz: 12.5 * (D ? 1.95 : 1), cx: D ? 0 : -1.7, cy: D ? -.5 : 2.2, lac: 0 }][i]; if (seul && D) p.cy = 19.5;
    Object.assign(f.v, base, p, { cz: 0, foc: Math.hypot(p.oz, p.oy - (i === 3 ? 0 : i ? 22 : 9)) - 1, lx: -.4 + lx * .8, ly: .5 + ly * .4, ty: i === 3 ? 3 : 13, tx: lx * 3 }); f.eco = !f.ecl.length && t - L.t > 2500;
  };
  f.avant = (dt, t) => placer(t); placer(0); f.lancer();
}
if (T && !calme && document.documentElement.classList.contains('film')) { const go = () => setTimeout(tourner, 60); document.readyState === 'complete' ? go() : addEventListener('load', go); }
