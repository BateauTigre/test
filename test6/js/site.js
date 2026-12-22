(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches, tel = matchMedia('(max-width:760px)').matches;
const ver = (document.currentScript?.src.split('?')[1]) || '';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* film d'ouverture : cadrage vertical à part sur téléphone */
const film = $('#film'), pause = $('#pause'), et = $$('.etapes button'), base = tel ? 'video/film-m' : 'video/film';
if (tel) film.poster = 'video/affiche-m.jpg?' + ver;
film.innerHTML = `<source src="${base}.mp4?${ver}" type="video/mp4">`; film.load();
const debuts = et.map(b => +b.dataset.t);
let arretVoulu = calme, vuFilm = true;
const etat = () => { pause.classList.toggle('off', film.paused); pause.setAttribute('aria-label', film.paused ? 'Lancer le film' : 'Mettre le film en pause'); };
const joue = () => { if (!arretVoulu && vuFilm && !document.hidden) film.play().catch(() => {}); else film.pause(); };
film.addEventListener('play', etat); film.addEventListener('pause', etat); etat(); joue();
pause.onclick = () => { arretVoulu = !film.paused; joue(); };
et.forEach((b, i) => b.onclick = () => { film.currentTime = debuts[i] + .03; arretVoulu = false; joue(); });
const marque = () => {
  const t = film.currentTime, d = film.duration || 1;
  et.forEach((b, i) => { const a = debuts[i], z = debuts[i + 1] ?? d; b.style.setProperty('--p', clamp((t - a) / (z - a)).toFixed(3)); b.classList.toggle('la', t >= a && t < z); });
};
(function boucle() { if (!film.paused) marque(); requestAnimationFrame(boucle); })();
film.addEventListener('seeked', marque);
document.addEventListener('visibilitychange', joue);

/* défilement adouci, sur ordinateur seulement */
let lenis = null;
if (!calme && matchMedia('(hover:hover) and (pointer:fine)').matches && window.Lenis) { lenis = new Lenis({ lerp: .11 }); requestAnimationFrame(function f(t) { lenis.raf(t); requestAnimationFrame(f); }); }
const va = c => { const y = c.id === 'haut' ? 0 : c.getBoundingClientRect().top + scrollY; lenis ? lenis.scrollTo(y, { duration: 1.4, force: true }) : scrollTo({ top: y, behavior: calme ? 'auto' : 'smooth' }); };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const c = document.querySelector(a.hash); if (c) { e.preventDefault(); va(c); if (a.classList.contains('saut')) { c.tabIndex = -1; c.focus({ preventScroll: true }); } } });
const fige = o => { document.body.style.overflow = o ? 'hidden' : ''; if (lenis) o ? lenis.stop() : lenis.start(); };

/* petites vidéos : chargées à l'approche, arrêtées hors écran */
const ioV = new IntersectionObserver(L => L.forEach(({ target: z, isIntersecting: i }) => $$('video', z).forEach(v => {
  if (i) { if (!v.src) v.src = v.dataset.src; if (!calme) v.play().catch(() => {}); } else v.pause();
})), { rootMargin: '15% 0px' });
$$('.porte,.gestes').forEach(z => ioV.observe(z));

/* tête et menu */
const tete = $('#tete'), menu = $('#menu'), bm = $('.tete-menu'), racine = document.documentElement;
const ouvreMenu = o => { racine.classList.toggle('menu-ouvert', o); menu.inert = !o; bm.setAttribute('aria-expanded', o); $('span', bm).textContent = o ? 'Fermer' : 'Menu'; fige(o); };
bm.onclick = () => ouvreMenu(menu.inert);
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.inert) { ouvreMenu(false); bm.focus(); } });
$$('a', menu).forEach(a => a.addEventListener('click', () => ouvreMenu(false)));

/* scènes liées au défilement */
const haut = $('#haut'), fTxt = $('#filmTxt'), fEt = $('#etapes'), sections = $$('main>section');
const portes = $$('.porte video'), zUne = $('.une-zone'), uImg = $('#uneImg'), uTxt = $('#uneTxt');
const zG = $('.gestes-zone'), gV = $$('.geste-vue'), gT = $$('.gestes-txt li'), fil = $('#fil'), mImg = $('#mesureImg'), mes = $('.mesure');
const doux = x => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;
const tablette = matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)');
let y0 = scrollY, prevu = false, gi = 0;
function pose() {
  prevu = false;
  const y = scrollY, H = haut.offsetHeight, petit = tablette.matches;
  if (Math.abs(y - y0) > 6) { tete.classList.toggle('cache', y > y0 && y > H * .5); y0 = y; }
  // le film s'assombrit et s'éloigne pendant que la page passe par-dessus
  const p = clamp(y / H);
  if (p <= 1 && !calme) { film.style.transform = `scale(${mix(1, 1.09, p).toFixed(4)})`; fTxt.style.transform = fEt.style.transform = `translateY(${(-p * H * .22).toFixed(1)}px)`; }
  fTxt.style.opacity = fEt.style.opacity = pause.style.opacity = 1 - clamp(p * 2.4);
  haut.style.visibility = p === 1 ? 'hidden' : 'visible';
  if ((p < 1) !== vuFilm) { vuFilm = p < 1; joue(); }
  // la tête prend la couleur de la partie qu'elle survole
  let ton = 'sombre'; for (const s of sections) if (s !== haut && s.getBoundingClientRect().top <= 42) ton = s.dataset.ton;
  if (mainFin.getBoundingClientRect().top <= 42) ton = 'clair';
  tete.classList.toggle('pose', p === 1); tete.classList.toggle('clair', ton === 'clair' && y > H * .5);
  if (!calme) portes.forEach(v => { const r = v.parentNode.getBoundingClientRect(); if (r.top < H && r.bottom > 0) v.style.transform = `translateY(${(-10.7 * clamp((H - r.top) / (H + r.height))).toFixed(2)}%)`; });
  // la bague arrive en gros plan au centre, puis se range pour laisser venir son nom
  const u = zUne.getBoundingClientRect();
  if (u.top < H && u.bottom > 0) {
    const e = clamp((H - u.top) / H), t = calme ? 1 : doux(clamp(-u.top / (u.height - H) / .72));
    uImg.style.transform = petit ? `translateY(${mix(7, 0, t).toFixed(2)}%) scale(${mix(1.34, 1, t).toFixed(4)})` : `translateX(${mix(-16, 0, t).toFixed(2)}%) scale(${mix(1.3, 1, t).toFixed(4)})`;
    uImg.style.opacity = calme ? 1 : clamp((e - .25) / .6); const k = doux(clamp((t - .55) / .45)); uTxt.style.opacity = k; uTxt.style.visibility = k ? 'visible' : 'hidden';
  }
  // gestes : chaque vidéo recouvre la précédente en volet
  const g = zG.getBoundingClientRect(), n = gV.length;
  if (g.top < H && g.bottom > 0) {
    const t = clamp(-g.top / (g.height - H)) * n; fil.style.transform = `scaleX(${(t / n).toFixed(4)})`;
    gV.forEach((v, i) => { if (!i) return; const q = doux(clamp((t - i + .28) / .56)); v.style.clipPath = `inset(${((1 - q) * 100).toFixed(2)}% 0 0 0)`; v.firstElementChild.style.transform = `translateY(${((1 - q) * 14).toFixed(2)}%)`; v.style.visibility = q ? 'visible' : 'hidden'; });
    const i = Math.min(n - 1, Math.floor(t)); if (i !== gi) { gi = i; gT.forEach((x, k) => x.classList.toggle('la', k === i)); }
  }
  const m = mes.getBoundingClientRect(); if (!calme && m.top < H && m.bottom > 0) mImg.style.transform = `translateY(${mix(-4.5, 4.5, clamp((H - m.top) / (H + m.height))).toFixed(2)}%)`;
}
const mainFin = $('.pied');
const demande = () => { if (!prevu) { prevu = true; requestAnimationFrame(pose); } };
addEventListener('scroll', demande, { passive: true }); addEventListener('resize', demande); pose();
$$('.portes a').forEach(a => a.addEventListener('click', () => choisit(a.dataset.cat)));

/* créations : familles, suite, fiche */
const pieces = $$('.piece'), plus = $('#plus'); let fam = '', tout = false;
function range(anime) {
  let i = 0;
  pieces.forEach(p => {
    const ok = !fam || p.dataset.c === fam, montre = ok && (fam || tout || i < 8); const avant = p.hidden;
    p.hidden = !montre; p.classList.remove('entre');
    if (montre) { if (anime === 'tout' || avant) { p.style.setProperty('--i', anime === 'tout' ? Math.min(i, 11) : i % 8); void p.offsetWidth; p.classList.add('entre'); } }
    if (ok) i++;
  });
  plus.parentNode.hidden = !!fam || tout;
}
const choisit = f => { fam = f; $$('.filtres button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); range('tout'); demande(); };
$$('.filtres button').forEach(b => b.onclick = () => choisit(b.dataset.f));
plus.onclick = () => { tout = true; const n = pieces[8]; range(); $('button', n).focus({ preventScroll: true }); };

const fiche = $('#fiche'), fi = $('#fiche-img'), src = n => `img/photos/${n}.webp?${ver}`;
function ouvreFiche(b) {
  const nom = $('.piece-nom', b).textContent, v = [b.dataset.a, b.dataset.b].filter(Boolean);
  $('#fiche-nom').textContent = nom; $('#fiche-type').textContent = $('.piece-type', b)?.textContent || '';
  fi.src = src(v[0]); fi.alt = nom;
  const vv = $('#fiche-vues'); vv.innerHTML = '';
  if (v.length > 1) v.forEach((n, i) => { const q = document.createElement('button'); q.type = 'button'; q.setAttribute('aria-label', 'Vue ' + (i + 1)); q.setAttribute('aria-pressed', !i); q.innerHTML = `<img src="${src(n)}" alt="">`; q.onclick = () => { fi.src = src(n); [...vv.children].forEach(x => x.setAttribute('aria-pressed', x === q)); }; vv.append(q); });
  $('#fiche-mail').href = 'mailto:bho-goubill@outlook.fr?subject=' + encodeURIComponent(nom);
  fiche.showModal(); fige(true);
}
$$('.piece button').forEach(b => b.onclick = () => ouvreFiche(b));
$$('[data-ouvre]').forEach(b => b.onclick = () => ouvreFiche($(`.piece [data-a="${b.dataset.ouvre}"]`)));
$('.fiche-fermer').onclick = () => fiche.close();
fiche.addEventListener('click', e => { if (e.target === fiche) fiche.close(); });
fiche.addEventListener('close', () => fige(false));

/* apparitions */
const io = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -9% 0px' });
range();
$$('.mot,.erwan-txt,.mesure-txt,.boutique,.boutique-infos,.crea').forEach(z => [...z.children].filter(x => !x.matches('.grille,.boutique-infos,.crea-plus')).forEach((x, i) => { x.classList.add('monte'); x.style.setProperty('--n', i); io.observe(x); }));
$$('.erwan figure').forEach(x => { x.classList.add('monte'); io.observe(x); });

const j = $(`.horaires tr[data-j="${new Date().getDay()}"]`); if (j) j.classList.add('auj');
})();
