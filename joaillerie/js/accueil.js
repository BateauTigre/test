import { nantes, plages, plus, hm, scene, lampe, calme, mobile, effacer } from './outils.js';
import { FILM, MOTS, prises, pierreDe } from './prises.js';
import { LETTRES } from './etat.js';

/* ouvert ou fermé, maintenant */
{ const n = nantes(), P = plages(n.jour), o = document.getElementById('ouvert'), en = P.find(p => n.min >= p[0] && n.min < p[1]), suite = P.find(p => n.min < p[0]);
  document.querySelector(`.heures tr[data-j="${n.jour.getUTCDay()}"]`)?.classList.add('auj');
  if (en) o.textContent = `aujourd'hui jusqu'à ${hm(en[1])}`; else if (suite) o.textContent = `aujourd'hui à ${hm(suite[0])}`;
  else { let k = 1; while (!plages(plus(n.jour, k)).length) k++; o.textContent = `${k === 1 ? 'demain' : plus(n.jour, k).toLocaleDateString('fr-FR', { weekday: 'long', timeZone: 'UTC' })} à ${hm(plages(plus(n.jour, k))[0][0])}`; } }


const racine = document.documentElement, $ = i => document.getElementById(i), mot = $('mot'), toile = $('toile'), curseur = $('lampe'), doux = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* le montage : chaque prise est accrochée à une hauteur de page, et la caméra passe par toutes sans à-coup (Hermite monotone) */
function montage() {
  const H = innerHeight, y0 = scrollY, L = prises(H > innerWidth), S = {}; for (const s of document.querySelectorAll('[data-prise]')) { const r = s.getBoundingClientRect(); S[s.dataset.prise] = [r.top + y0, r.height]; }
  const X = [], K = Object.keys(L[0][2]); let av = -1; for (const [s, k] of L) { const [t, h] = S[s]; let x = s === 'ouvre' ? k * (h - H * .5) : t + k * h - H * .5; x = Math.max(x, av + 1); X.push(x); av = x; }
  const n = X.length, P = {}, M = {}; for (const c of K) { const v = P[c] = L.map(l => l[2][c]), d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (X[i + 1] - X[i])); for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); M[c] = m; }
  const bornes = Object.entries(S).map(([s, [t, h]]) => [s, t - H * .5, t + h - H * .5]);
  return y => { let i = 0; while (i < n - 2 && y > X[i + 1]) i++; const h = X[i + 1] - X[i], t = Math.max(0, Math.min(1, (y - X[i]) / h)), t2 = t * t, t3 = t2 * t, o = {}; for (const c of K) o[c] = P[c][i] * (2 * t3 - 3 * t2 + 1) + M[c][i] * h * (t3 - 2 * t2 + t) + P[c][i + 1] * (3 * t2 - 2 * t3) + M[c][i + 1] * h * (t3 - t2);
    const b = bornes.find(b => y < b[2]) || bornes[bornes.length - 1]; o.nom *= b[0].startsWith('p-') ? doux(H * .2, H * .5, y - b[1]) * doux(H * .28, H * .5, b[2] - y) : 0; return [o, b[0]]; };
}

async function tourner() {
  const f = await scene(toile, FILM, { dedans: true }); if (!f) return; let M = montage(), ou = '', bouge = 0, dernier = -1; const L = lampe($('incliner')), voile = effacer(document.querySelectorAll('.gemme .dit'));
  const cadre = () => { f.motL = innerHeight > innerWidth ? 3.5 : Math.min(6.2, 3.9 * innerWidth / innerHeight); }; cadre();
  const placer = t => {
    const y = scrollY, [v, s] = M(y); if (y !== dernier) { dernier = y; bouge = t; voile(); }
    if (s !== ou) { ou = s; const p = pierreDe(s); racine.dataset.pierre = p; if (p !== f.e.pierre) f.definir({ ...f.e, pierre: p }); f.nommer(s.startsWith('p-') ? MOTS[p] : f.nom); }
    const seul = L.pris ? 0 : 1, a = t / 1000; let x = L.x * .85 + seul * Math.sin(a * .55) * .55, z = L.y * .4 + seul * Math.sin(a * .37) * .18;
    v.lx += x; v.ly = Math.max(-.35, Math.min(1.1, v.ly + z)); v.tx += x * 3.5; v.ty += z * 6; v.ox += L.x * .012 * v.foc; v.oy += L.y * .008 * v.foc;
    if (s === 'graver') { const k = Math.max(0, f.ratio * 2.16 / 10.5 - 1); v.oz *= 1 + .55 * k; v.foc *= 1 + .45 * k; }
    Object.assign(f.v, v); f.eco = t - bouge > 1800 && t - L.t > 1200 && !f.ecl.length; racine.style.setProperty('--lx', f.p.lx.toFixed(3)); racine.style.setProperty('--ly', f.p.ly.toFixed(3));
  };
  f.avant = (dt, t) => placer(t); placer(0); f.lancer();
  let l = innerWidth; const refaire = () => { M = montage(); cadre(); }; addEventListener('resize', () => { if (innerWidth !== l || !mobile) { l = innerWidth; refaire(); } }); document.fonts.ready.then(refaire); new ResizeObserver(refaire).observe(document.querySelector('main'));
  curseur.closest('.lampe').hidden = false; curseur.addEventListener('input', () => { L.poser(curseur.value / 100, .1); curseur.setAttribute('aria-valuetext', curseur.value < -20 ? 'lampe à gauche' : curseur.value > 20 ? 'lampe à droite' : 'lampe au-dessus'); });
  // la gravure se fait en direct : le burin lève des copeaux à chaque lettre
  mot.addEventListener('input', () => { const v = mot.value.normalize('NFC').replace(LETTRES, '').replace(/ {2,}/g, ' ').slice(0, 24), avant = f.e.gravure; if (v !== mot.value) mot.value = v; const g = v.trim() || 'Pour Louise'; f.definir({ ...f.e, gravure: g }); if (v.length && g !== avant) f.etinceler(v.length >= avant.length || avant === 'Pour Louise' ? 34 : 14, .5 + .5 * (f.ratio - .5) / f.ratio); });
}
if (!calme && racine.classList.contains('film')) { const go = () => setTimeout(tourner, 60); document.readyState === 'complete' ? go() : addEventListener('load', go); }
