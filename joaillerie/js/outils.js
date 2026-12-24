/* Orpin : petites aides partagées (heure de Nantes, chargement prudent de la 3D) */
export const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const mobile = matchMedia('(max-width:899px)').matches || matchMedia('(pointer:coarse)').matches;

export function nantes() { // date et heure de Paris, quel que soit le fuseau du visiteur
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { jour: new Date(Date.UTC(+p.year, +p.month - 1, +p.day)), min: (+p.hour % 24) * 60 + +p.minute };
}
export const plus = (d, n) => new Date(d.getTime() + n * 864e5);
export function ferie(d) {
  const y = d.getUTCFullYear(), md = `${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
  if (['1-1', '5-1', '5-8', '7-14', '8-15', '11-1', '11-11', '12-25'].includes(md)) return true;
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  const paques = new Date(Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1));
  return [1, 39, 50].some(k => +plus(paques, k) === +d);
}
export const plages = d => { const j = d.getUTCDay(); return ferie(d) || j === 0 || j === 1 ? [] : j === 6 ? [[600, 1020]] : [[600, 750], [840, 1110]]; };
export const hm = m => `${Math.floor(m / 60)}\u00a0h${m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : ''}`;

/* la scène, partagée par toutes les pages. Rend null si l'appareil ne sait pas : les images fixes restent en place */
export async function scene(canvas, etat, o = {}) {
  const abandon = () => { document.documentElement.classList.remove('film', 'vif'); document.documentElement.classList.add('sans3d'); };
  try {
    const [m] = await Promise.all([import('./film.js'), Promise.allSettled([document.fonts.load('40px Federo'), document.fonts.load('500 40px Commissioner')])]);
    const f = await m.Film.creer(canvas, { mobile, dpr: mobile ? 1 : 1.5, ...o }, etat); let vu = true; const maj = () => vu && !document.hidden && !o.fixe ? f.demarrer() : f.arreter();
    f.lancer = () => { f.fixer(); f.rendre(); requestAnimationFrame(() => document.documentElement.classList.add('vif'));
      new IntersectionObserver(e => { vu = e[0].isIntersecting; maj(); }).observe(canvas); document.addEventListener('visibilitychange', maj); new ResizeObserver(() => { f.sale = true; o.fixe ? f.rendre() : f.reveil(); }).observe(canvas); maj(); };
    canvas.addEventListener('webglcontextlost', () => { f.arreter(); abandon(); }); window.__orpin = f;
    // téléphone vraiment trop juste : les images fixes prennent la place, sans perdre l'endroit lu
    f.quandTrop = () => { f.arreter(); const m = innerHeight / 2, e = [...document.querySelectorAll('main section, main > div')].findLast(x => { const r = x.getBoundingClientRect(); return r.top <= m && r.bottom > m; }), r = e && e.getBoundingClientRect(), k = r && (m - r.top) / r.height; abandon(); if (r && scrollY > 1) { const n = e.getBoundingClientRect(); if (n.height) scrollTo({ top: scrollY + n.top + k * n.height - m, behavior: 'instant' }); } };
    return f;
  } catch (e) { abandon(); return null; }
}
/* la lampe : elle suit la souris, le doigt (même pendant qu'on fait défiler) ou l'inclinaison. x et y vont de -1 à 1 */
export function lampe(bt) {
  const L = { x: 0, y: 0, t: 0, pris: false }, pose = (x, y) => { L.x = Math.max(-1, Math.min(1, x)); L.y = Math.max(-1, Math.min(1, y)); L.t = performance.now(); L.pris = true; };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pose(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }, { passive: true });
  const doigt = e => { const t = e.touches[0]; if (t) pose(t.clientX / innerWidth * 2 - 1, 1 - t.clientY / innerHeight * 2); }; addEventListener('touchstart', doigt, { passive: true }); addEventListener('touchmove', doigt, { passive: true });
  L.poser = pose; const D = window.DeviceOrientationEvent;
  if (bt && D && matchMedia('(pointer:coarse)').matches && isSecureContext && !calme) {
    let ref = null, recu = false; const dit = document.getElementById('dit-lampe'), refus = () => { bt.hidden = true; if (dit) dit.textContent = 'Glissez le doigt sur l\'image : la lampe suit.'; };
    const ori = e => { if (e.beta == null || e.gamma == null) return; recu = true; ref = ref || { b: e.beta, g: e.gamma }; const q = screen.orientation?.angle || 0, g = e.gamma - ref.g, h = e.beta - ref.b, [x, y] = q === 90 ? [h, -g] : q === 270 ? [-h, g] : [g, h]; pose(x / 22, y / 26); };
    bt.hidden = false; bt.addEventListener('click', async () => { try { if (D.requestPermission && await D.requestPermission() !== 'granted') throw 0; addEventListener('deviceorientation', ori); bt.textContent = 'Penchez doucement le téléphone'; setTimeout(() => { if (!recu) refus(); }, 1500); } catch (e) { refus(); } });
  }
  return L;
}

/* écran en hauteur : le texte s'efface en montant, avant de passer devant la pierre */
export function effacer(blocs) {
  const l = [...blocs].map(b => [b, 1]);
  return () => { const H = innerHeight, D = H > innerWidth; for (const x of l) { const t = x[0].getBoundingClientRect().top / H, o = !D || x[0].contains(document.activeElement) ? 1 : Math.max(0, Math.min(1, (t - .20) / .14)); if (Math.abs(o - x[1]) > .01 || (o !== x[1] && (o === 0 || o === 1))) { x[1] = o; x[0].style.opacity = o; } } };
}
