// En-tête, horaires du jour, scène de l'accueil.
const R = document.documentElement, $ = s => document.querySelector(s);
const menu = $('.menu'), cases = $('.cases');
menu?.addEventListener('click', () => { const o = cases.classList.toggle('ouvert'); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Fermer' : 'Menu'; });
addEventListener('keydown', e => { if (e.key === 'Escape' && cases?.classList.contains('ouvert')) { menu.click(); menu.focus(); } });

// ouvert ou fermé, à l'heure de Nantes
const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
const h = +p.hour + p.minute / 60, sem = !/samedi|dimanche/.test(p.weekday);
const suite = p.weekday === 'vendredi' ? 'lundi à 8\u00a0h' : 'demain à 8\u00a0h';
const etat = sem ? (h < 8 ? 'Fermé, ouvre à 8\u00a0h' : h < 18 ? 'Ouvert jusqu’à 18\u00a0h' : `Fermé, ouvre ${suite}`) : p.weekday === 'samedi' && h < 12 ? 'Samedi : sur rendez-vous' : 'Fermé, ouvre lundi à 8\u00a0h';
document.querySelectorAll('[data-etat]').forEach(e => { e.textContent = etat; });
document.querySelectorAll(`[data-jour~="${p.weekday}"]`).forEach(e => e.classList.add('jour'));

const scene = $('.scene');
if (scene && R.classList.contains('trois-d')) {
  const plat = () => { R.classList.remove('trois-d', 'pret'); R.classList.add('sans3d'); };
  // un texte qui s'en va s'efface avant de passer sur le meuble
  const dits = [...document.querySelectorAll('.etape:not(.accroche,.final)')].map(e => [e, e.querySelector('.dit')]); let g = 0;
  const effacer = () => { g = 0; const H = innerHeight; for (const [e, d] of dits) { const b = e.getBoundingClientRect(); if (b.bottom < -50 || b.top > H) continue; const haut = parseFloat(getComputedStyle(d).top), sort = haut - d.getBoundingClientRect().top; d.style.opacity = sort > 1 ? Math.max(0, 1 - sort / (H * .16)) : ''; d.style.visibility = sort > H * .16 ? 'hidden' : ''; } };
  addEventListener('scroll', () => { g ||= requestAnimationFrame(effacer); }, { passive: true });
  const lancer = () => import('./film.js').then(m => m.demarrer({ scene, canvas: scene.querySelector('canvas'), svg: $('.cotes'), etapes: [...document.querySelectorAll('.etape')], surPret: ok => ok ? R.classList.add('pret') : plat() })).catch(e => { console.info('3D indisponible', e); plat(); });
  // après le texte et l'image fixe
  if (document.readyState === 'complete') setTimeout(lancer, 40); else addEventListener('load', () => setTimeout(lancer, 40));
}
