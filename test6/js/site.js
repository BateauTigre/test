(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches, tel = matchMedia('(max-width:760px)').matches;
const ver = (document.currentScript?.src.split('?')[1]) || '';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* film d'ouverture : cadrage vertical à part sur téléphone */
const film = $('#film'), pause = $('#pause'), base = tel ? 'video/film-m' : 'video/film';
if (tel) film.poster = 'video/affiche-m.jpg?' + ver;
film.innerHTML = `<source src="${base}.mp4?${ver}" type="video/mp4">`; film.load();
let arretVoulu = calme, vuFilm = true;
const etat = () => { pause.classList.toggle('off', film.paused); pause.setAttribute('aria-label', film.paused ? 'Lancer le film' : 'Mettre le film en pause'); };
const joue = () => { if (!arretVoulu && vuFilm && !document.hidden) film.play().catch(() => {}); else film.pause(); };
film.addEventListener('play', etat); film.addEventListener('pause', etat); etat(); joue();
pause.onclick = () => { arretVoulu = !film.paused; joue(); };
document.addEventListener('visibilitychange', joue);

const zFin = $('.fin-zone'), chaps = $$('.chap');

/* défilement adouci, sur ordinateur seulement */
let lenis = null;
if (!calme && matchMedia('(hover:hover) and (pointer:fine)').matches && window.Lenis) { lenis = new Lenis({ lerp: .11 }); requestAnimationFrame(function f(t) { lenis.raf(t); requestAnimationFrame(f); }); }
const place = c => { // les chapitres de fin sont empilés : on vise leur moment dans le défilement
  if (c.id === 'haut') return 0; const i = chaps.indexOf(c); if (i < 0) return c.getBoundingClientRect().top + scrollY;
  return zFin.getBoundingClientRect().top + scrollY + (zFin.offsetHeight - innerHeight) * i / 3; };
const va = c => { const y = place(c); lenis ? lenis.scrollTo(y, { duration: 1.4, force: true }) : scrollTo({ top: y, behavior: calme ? 'auto' : 'smooth' }); };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const c = document.querySelector(a.hash); if (c) { e.preventDefault(); va(c); if (a.classList.contains('saut')) { c.tabIndex = -1; c.focus({ preventScroll: true }); } } });
const fige = o => { document.body.style.overflow = o ? 'hidden' : ''; if (lenis) o ? lenis.stop() : lenis.start(); };

/* petites vidéos : chargées à l'approche, arrêtées hors écran */
const ioV = new IntersectionObserver(L => L.forEach(({ target: z, isIntersecting: i }) => $$('video', z).forEach(v => {
  if (i) { if (!v.src) v.src = v.dataset.src; if (!calme) v.play().catch(() => {}); } else v.pause();
})), { rootMargin: '15% 0px' });
$$('.porte').forEach(z => ioV.observe(z));

/* tête et menu */
const tete = $('#tete'), menu = $('#menu'), bm = $('.tete-menu'), racine = document.documentElement;
const ouvreMenu = o => { racine.classList.toggle('menu-ouvert', o); menu.inert = !o; bm.setAttribute('aria-expanded', o); $('span', bm).textContent = o ? 'Fermer le menu' : 'Menu'; fige(o); };
bm.onclick = () => ouvreMenu(menu.inert);
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.inert) { ouvreMenu(false); bm.focus(); } });
$$('a', menu).forEach(a => a.addEventListener('click', () => ouvreMenu(false)));

/* scènes liées au défilement */
const haut = $('#haut'), portes = $$('.porte video'), zF = $('.fentes-zone'), rang = $('#rang'), fentes = $$('.fente'), fNom = $('#fNom');
const etroit = matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)'), N = fentes.length;
let y0 = scrollY, prevu = false, fi = -1, tFin = 0, eFin = 0;

// galerie à fentes : une largeur (ou une hauteur sur téléphone) qui se déplace d'un bijou à l'autre
function ouvreFentes(t) {
  const v = etroit.matches, long = v ? rang.clientHeight : rang.clientWidth, jeu = v ? 5 : 8, min = v ? 13 : Math.max(16, long * .016);
  const libre = long - jeu * (N - 1) - min * N, g = fentes.map((_, i) => Math.exp(-((i - t) ** 2) / .34)), som = g.reduce((a, b) => a + b);
  let d = 0; fentes.forEach((f, i) => { const l = min + libre * g[i] / som; f.style.transform = v ? `translateY(${d.toFixed(1)}px)` : `translateX(${d.toFixed(1)}px)`; f.style[v ? 'height' : 'width'] = l.toFixed(1) + 'px'; f.style[v ? 'width' : 'height'] = ''; d += l + jeu; });
  const n = Math.round(t); if (n !== fi) { fi = n; fNom.classList.remove('la'); clearTimeout(fNom.t); fNom.t = setTimeout(() => { fNom.textContent = $('button', fentes[n]).getAttribute('aria-label'); fNom.classList.add('la'); }, fNom.textContent ? 180 : 0); fentes.forEach((f, i) => f.classList.toggle('la', i === n)); }
}
function pose() {
  prevu = false;
  const y = scrollY, H = haut.offsetHeight, p = clamp(y / H);
  if (Math.abs(y - y0) > 6) { tete.classList.toggle('cache', y > y0 && y > H * .5); y0 = y; }
  if (!calme) film.style.transform = `scale(${(1 + p * .09).toFixed(4)})`; pause.style.opacity = 1 - clamp(p * 3);
  haut.style.visibility = p === 1 ? 'hidden' : 'visible'; if ((p < 1) !== vuFilm) { vuFilm = p < 1; joue(); }
  tete.classList.toggle('clair', y > H - 42);
  if (!calme) portes.forEach(v => { const r = v.parentNode.getBoundingClientRect(); if (r.top < H && r.bottom > 0) v.style.transform = `translateY(${(-10.7 * clamp((H - r.top) / (H + r.height))).toFixed(2)}%)`; });
  const f = zF.getBoundingClientRect(); if (f.top < H && f.bottom > 0) {
    // chaque bijou reste ouvert un moment avant de passer au suivant
    const t = clamp(-f.top / (f.height - innerHeight)) * (N - 1), i = Math.floor(t), k = clamp((t - i - .2) / .6); ouvreFentes(i + k * k * (3 - 2 * k));
  }
  const z = zFin.getBoundingClientRect(); tFin = clamp(-z.top / (z.height - innerHeight)) * 3; eFin = clamp((innerHeight - z.top) / innerHeight);
  chaps.forEach((c, i) => { const o = clamp(1 - (Math.abs(tFin - i) - .28) / .15), a = i ? o : Math.min(o, clamp((eFin - .55) / .4)); c.style.opacity = a; c.style.visibility = a ? 'visible' : 'hidden'; if (!calme) c.style.setProperty('--y', ((i - tFin) * 70).toFixed(1) + 'px'); });
}
const demande = () => { if (!prevu) { prevu = true; requestAnimationFrame(pose); } };
addEventListener('scroll', demande, { passive: true }); addEventListener('resize', demande); ouvreFentes(0); pose();
const versFente = i => { const y = zF.getBoundingClientRect().top + scrollY + (zF.offsetHeight - innerHeight) * i / (N - 1); lenis ? lenis.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: calme ? 'auto' : 'smooth' }); };

/* les deux carrés du logo en métal : chargés à l'approche, arrêtés hors écran */
const toile = $('#or'); let scene3 = null, vu3 = false, tourne = false, tl = 0, lents = 0, mesures = 0;
function image(ts) {
  if (!vu3 || document.hidden || !scene3) { tourne = false; return; }
  requestAnimationFrame(image); const dt = ts - tl; tl = ts;
  if (dt > 0 && dt < 200 && mesures < 90) { mesures++; if (dt > 26) lents++; if (mesures === 90 && lents > 45) { scene3.baisse(); mesures = lents = 0; } }
  scene3.rend(tFin, calme ? 0 : ts, eFin);
}
const lance = () => { if (!tourne && scene3 && vu3 && !document.hidden) { tourne = true; requestAnimationFrame(image); } };
document.addEventListener('visibilitychange', lance);
new IntersectionObserver(([e]) => { vu3 = e.isIntersecting; lance(); }).observe(zFin);
const io3 = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io3.disconnect();
  import('./or.js?' + ver).then(m => m.creer(toile, ['img/cadre-erwan.webp', 'img/cadre-boutique.webp'], calme)).then(s => { scene3 = s; window.__or = s; document.documentElement.classList.add('or-pret'); lance(); }).catch(() => document.documentElement.classList.add('sans-3d'));
}, { rootMargin: '250% 0px' }); io3.observe(zFin);

/* toutes les pièces, et la fiche d'un bijou */
const index = $('#index'), pieces = $$('.piece'), fiche = $('#fiche'), fImg = $('#fiche-img'), src = n => `img/photos/${n}.webp?${ver}`;
const choisit = f => { $$('.filtres button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); let i = 0; pieces.forEach(p => { p.hidden = !!f && p.dataset.c !== f; p.classList.remove('entre'); if (!p.hidden) { p.style.setProperty('--i', Math.min(i++, 12)); void p.offsetWidth; p.classList.add('entre'); } }); index.scrollTop = 0; };
$$('.filtres button').forEach(b => b.onclick = () => choisit(b.dataset.f));
$$('[data-tout]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); index.showModal(); fige(true); choisit(b.dataset.tout); }));
function ouvreFiche(b) {
  const nom = $('.piece-nom', b).textContent, v = [b.dataset.a, b.dataset.b].filter(Boolean);
  $('#fiche-nom').textContent = nom; $('#fiche-type').textContent = $('.piece-type', b)?.textContent || '';
  fImg.src = src(v[0]); fImg.alt = nom;
  const vv = $('#fiche-vues'); vv.innerHTML = '';
  if (v.length > 1) v.forEach((n, i) => { const q = document.createElement('button'); q.type = 'button'; q.setAttribute('aria-label', 'Vue ' + (i + 1)); q.setAttribute('aria-pressed', !i); q.innerHTML = `<img src="${src(n)}" alt="">`; q.onclick = () => { fImg.src = src(n); [...vv.children].forEach(x => x.setAttribute('aria-pressed', x === q)); }; vv.append(q); });
  $('#fiche-mail').href = 'mailto:bho-goubill@outlook.fr?subject=' + encodeURIComponent(nom);
  fiche.showModal(); fige(true);
}
$$('.piece button').forEach(b => b.onclick = () => ouvreFiche(b));
fentes.forEach((f, i) => { const b = $('button', f); b.onclick = () => i === fi ? ouvreFiche($(`.piece [data-a="${b.dataset.ouvre}"]`)) : versFente(i); });
[index, fiche].forEach(d => { $('.fermer', d).onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => fige(index.open)); });

/* apparitions */
const io = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -9% 0px' });
$$('.mot>*').forEach((x, i) => { x.classList.add('monte'); x.style.setProperty('--n', i); io.observe(x); });

const j = $$('.horaires tr').find(t => t.dataset.j.includes(new Date().getDay())); if (j) j.classList.add('auj');
})();
