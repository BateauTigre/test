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
  // Si la 3D lâche en route, les hauteurs de la page ne bougent pas : l'image de l'étape remplace le canvas, à la même place.
  let repli = false;
  const plat = () => { if (repli) return; repli = true; R.classList.add('repli');
    const et = [...document.querySelectorAll('.etape')], im = []; let vue = -1, voulue = -1, f = 0;
    const charger = i => im[i] ||= et[i] && (() => { const b = et[i].querySelector('.fixe').cloneNode(true); b.className = 'relais'; const g = b.querySelector('img'); g.alt = ''; g.loading = 'eager'; scene.append(b); return { b, pret: g.decode().catch(() => {}) }; })();
    const choisir = () => { f = 0; const m = innerHeight * .5; let i = 0; et.forEach((e, k) => { const r = e.getBoundingClientRect(), k2 = et[k - 1]?.getBoundingClientRect(); if (k && (r.top <= m || (k < et.length - 1 && k2.top + k2.height * .76 <= m))) i = k; });
      if (i === voulue) return; voulue = i; charger(i).pret.then(() => { if (voulue !== i || vue === i) return; im[vue]?.b.classList.remove('la'); im[i].b.classList.add('la'); vue = i; R.classList.add('pret'); const c = scene.querySelector('canvas'); if (c) setTimeout(() => c.remove(), 500); }).then(() => { charger(i + 1); charger(i + 2); if (i) charger(i - 1); }); };
    addEventListener('scroll', () => { f ||= requestAnimationFrame(choisir); }, { passive: true }); addEventListener('resize', choisir); choisir(); };
  // un texte qui s'en va s'efface avant de passer sur le meuble
  const dits = [...document.querySelectorAll('.etape:not(.accroche,.final)')].map(e => [e, e.querySelector('.dit')]); let g = 0;
  const effacer = () => { g = 0; const H = innerHeight; for (const [e, d] of dits) { const b = e.getBoundingClientRect(); if (b.bottom < -50 || b.top > H) continue; if (innerWidth >= 1080) { const p = (H * .5 - b.top) / b.height, v = Math.min(1, Math.max(0, (.6 - b.top / H) / .16)) * Math.min(1, Math.max(0, (.72 - p) / .13)); d.style.opacity = v < 1 ? v : ''; d.style.visibility = ''; continue; } const haut = parseFloat(getComputedStyle(d).top), sort = haut - d.getBoundingClientRect().top; d.style.opacity = sort > 1 ? Math.max(0, 1 - sort / (H * .16)) : ''; d.style.visibility = sort > H * .16 ? 'hidden' : ''; } };
  addEventListener('scroll', () => { g ||= requestAnimationFrame(effacer); }, { passive: true });
  const lancer = () => import('./film.js').then(m => m.demarrer({ scene, canvas: scene.querySelector('canvas'), svg: $('.cotes'), etapes: [...document.querySelectorAll('.etape')], surPret: ok => ok ? R.classList.add('pret') : plat() })).catch(e => { console.info('3D indisponible', e); plat(); });
  // après le texte et l'image fixe
  if (document.readyState === 'complete') setTimeout(lancer, 40); else addEventListener('load', () => setTimeout(lancer, 40));
}

// images fixes : chaque étape charge la sienne bien avant d'arriver
if (scene && R.classList.contains('sans3d')) { const o = new IntersectionObserver(x => x.forEach(e => { if (e.isIntersecting) { e.target.querySelector('.fixe img').loading = 'eager'; o.unobserve(e.target); } }), { rootMargin: '250% 0px' }); document.querySelectorAll('.etape').forEach(e => o.observe(e)); }
