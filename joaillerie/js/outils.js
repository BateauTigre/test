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

export async function charger3d(canvas, opts) {
  const t = document.createElement('canvas').getContext('webgl2'); if (!t) return null; t.getExtension('WEBGL_lose_context')?.loseContext();
  try { const m = await import('./bague.js'); await Promise.allSettled([document.fonts.load('40px Federo'), document.fonts.load('500 40px Commissioner')]); return new m.Bague(canvas, { mobile, dpr: mobile ? 1.75 : 2, ...opts }); }
  catch (e) { return null; }
}
/* en pause hors écran et onglet caché */
export function surveiller(b, el) {
  let vu = true; const maj = () => vu && !document.hidden ? b.demarrer() : b.arreter();
  new IntersectionObserver(e => { vu = e[0].isIntersecting; maj(); }).observe(el); document.addEventListener('visibilitychange', maj);
  new ResizeObserver(() => { b.sale = true; b.reveil(); }).observe(el);
  b.c.addEventListener('webglcontextlost', () => { b.arreter(); el.classList.remove('vif'); document.documentElement.classList.remove('vif-ok'); document.getElementById('config')?.classList.add('sans3d'); });
}
