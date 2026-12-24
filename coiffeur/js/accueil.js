/* Accueil : on peigne au doigt ou a la souris, et le defilement coupe. */
import { Chevelure } from './chevelure.js';
const scene = document.getElementById('scene'), plateau = scene.querySelector('.plateau'), nom = scene.querySelector('.nom');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calme) {
  const go = () => { try { demarre(); } catch (e) { plateau.classList.remove('vivant'); scene.classList.remove('longue'); nom.classList.add('coupee'); } };
  // le texte d'abord, la chevelure ensuite
  document.fonts.ready.then(() => requestAnimationFrame(() => setTimeout(go, 30)));
}
function demarre() {
  const canvas = plateau.querySelector('canvas'), crane = plateau.querySelector('.crane'), bande = plateau.querySelector('.bande'), sc = plateau.querySelector('.ciseaux'), pe = plateau.querySelector('.peigne');
  const la = sc.querySelector('.lame-a'), lb = sc.querySelector('.lame-b'), petit = innerWidth < 700 || (navigator.hardwareConcurrency || 4) < 4;
  const H = new Chevelure({ canvas, brins: petit ? 3000 : 4800, guides: petit ? 72 : 88, ondes: 1.7, dprMax: petit ? 1.75 : 2, fin: petit ? 1.12 : 1 });
  let cx, cy, r, l, hb, sw, pw, ph, p = -1;
  const mesure = () => {
    const a = plateau.getBoundingClientRect(), b = crane.getBoundingClientRect(); r = b.width / 2; cx = b.left - a.left + r; cy = b.top - a.top + r; l = a.width;
    hb = bande.offsetTop + (cy + r * 4.4 < bande.offsetTop ? 10 : 0); canvas.style.height = hb + 'px'; H.cadre(l, hb, cx, cy, r, hb - 4); sw = sc.clientWidth || r * 2.7; pw = r * 1.75; ph = pw * 100 / 290; p = -1; suit(); if (!main) repos();
  };
  /* --- peigne --- */
  let main = false, touche = false, px = 0, py = 0;
  const pose = (x, y, a = -14, o = 1) => { px = x; py = y; pe.style.transform = `translate(${x - pw * .36}px,${y - ph * .55}px) rotate(${a}deg)`; pe.style.opacity = o; };
  const repos = () => pose(Math.min(cx + r * 1.42, l - pw * .5), cy - r * .5, -32);
  const dansCheveux = (x, y) => Math.abs(x - cx) < r * 1.9 && y > cy - r * 1.4 && y < Math.min(hb, cy + r * 4.6);
  let demo = 0;
  const bouge = e => {
    const a = plateau.getBoundingClientRect(), x = e.clientX - a.left, y = e.clientY - a.top; touche = true; cancelAnimationFrame(demo);
    if (e.pointerType === 'mouse' ? dansCheveux(x, y) : y < hb) { if (!main) { main = true; H.lache(); pe.style.transition = ''; } H.peigne(x, y); pose(x, y); } else quitte();
  };
  const quitte = () => { if (!main) return; main = false; H.lache(); pe.style.transition = 'transform .45s ease-out'; repos(); };
  plateau.addEventListener('pointermove', bouge, { passive: true }); plateau.addEventListener('pointerdown', bouge, { passive: true });
  for (const n of ['pointerleave', 'pointercancel', 'pointerup']) plateau.addEventListener(n, e => { if (n !== 'pointerup' || e.pointerType !== 'mouse') quitte(); });
  /* un premier coup de peigne, pour montrer que les cheveux repondent */
  const montre = () => { if (touche || scrollY > 40) return; const t0 = performance.now(), D = 2100; main = true; pe.style.transition = ''; (function pas(t) {
    const u = Math.min(1, (t - t0) / D), e = u * u * (3 - 2 * u); if (touche || u >= 1 || p > .03) { if (!touche || !main) { main = true; quitte(); } return; }
    const k = Math.min(1, u * 7), x = cx + r * (.62 - .5 * Math.sin(e * 2.6)), y = cy - r * .55 + e * r * 3.6; H.peigne(x, y, k); pose(x, y, -32 + 18 * k); demo = requestAnimationFrame(pas); })(t0); };
  /* --- ciseaux au defilement --- */
  let vieux = scrollY;
  const suit = () => {
    const a = scene.getBoundingClientRect(), haut = parseFloat(getComputedStyle(plateau).top) || 0, q = Math.min(1, Math.max(0, (haut - a.top) / (a.height - plateau.offsetHeight || 1)));
    const dy = scrollY - vieux; vieux = scrollY; if (Math.abs(dy) > 1 && q < 1) H.souffle(0, Math.max(-.03, Math.min(.03, -dy / r * .05)));
    if (q === p) return; p = q;
    const u = Math.min(1, Math.max(0, (p - .03) / .72)), debut = l + sw * .7, fin = -sw * .75, x = debut + (fin - debut) * u, y = cy + 1.3 * r;
    const ouvre = u <= 0 || u >= 1 ? 16 : 3 + 17 * Math.abs(Math.cos((x - cx) / r * 2.5));
    sc.style.transform = `translate(${x - sw * .514}px,${y - sw * .2286}px)`; la.setAttribute('transform', `rotate(${ouvre})`); lb.setAttribute('transform', `rotate(${-ouvre})`);
    H.ciseaux(u <= 0 ? Infinity : u >= 1 ? -99 : (x - sw * .2 - cx) / r);
    nom.classList.toggle('coupee', x < l * .3 || (l < 700 && u > .8));
  };
  addEventListener('scroll', suit, { passive: true }); new ResizeObserver(mesure).observe(plateau);
  scene.classList.add('longue'); mesure(); H.lance(); for (let i = 0; i < 6; i++) H.avance(); H.dessine(); plateau.classList.add('vivant');
  canvas.addEventListener('webglcontextlost', () => plateau.classList.remove('vivant')); canvas.addEventListener('webglcontextrestored', () => plateau.classList.add('vivant'));
  setTimeout(montre, 1100);
}
