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
new IntersectionObserver(([e]) => { vuFilm = e.isIntersecting; joue(); }).observe(film);
document.addEventListener('visibilitychange', joue);

/* petites vidéos des gestes : chargées à l'approche, arrêtées hors écran */
const ioV = new IntersectionObserver(L => L.forEach(({ target: v, isIntersecting: i }) => {
  if (i) { if (!v.src) v.src = v.dataset.src; if (!calme) v.play().catch(() => {}); } else v.pause();
}), { rootMargin: '15% 0px' });
$$('.geste-vue video').forEach(v => ioV.observe(v));

/* tête et menu */
const tete = $('#tete'), menu = $('#menu'), bm = $('.tete-menu'), racine = document.documentElement;
const ouvreMenu = o => { racine.classList.toggle('menu-ouvert', o); menu.inert = !o; bm.setAttribute('aria-expanded', o); $('span', bm).textContent = o ? 'Fermer' : 'Menu'; document.body.style.overflow = o ? 'hidden' : ''; };
bm.onclick = () => ouvreMenu(menu.inert);
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.inert) { ouvreMenu(false); bm.focus(); } });
$$('a', menu).forEach(a => a.addEventListener('click', () => ouvreMenu(false)));

/* phrase, mot à mot */
$$('.mots').forEach(p => { p.innerHTML = p.textContent.split(' ').map(m => `<span class="m">${m}</span>`).join(' '); });
const mots = $$('.mots .m'), phrase = $('.mots');

/* couvertures */
const zone = $('.couvs'), couv = $$('.couv');
let y0 = scrollY, prevu = false;
function pose() {
  prevu = false;
  const y = scrollY, H = innerHeight;
  tete.classList.toggle('pose', y > H - 80);
  if (Math.abs(y - y0) > 6) { tete.classList.toggle('cache', y > y0 && y > H); y0 = y; }
  const r = phrase.getBoundingClientRect(), k = clamp((H * .88 - r.top) / (H * .5));
  mots.forEach((m, i) => m.classList.toggle('vu', i / mots.length < k));
  const z = zone.getBoundingClientRect();
  if (z.bottom > -H && z.top < H * 1.2) {
    const p = -z.top / (z.height - H) * 2.5; // 0 à 2,5 : une unité par couverture, la dernière reste un temps
    couv.forEach((c, i) => {
      const a = clamp((p - (i - 1) - .42) / .58), s = 1 - (1 - a) ** 2;
      c.style.clipPath = i ? `inset(${((1 - s) * 100).toFixed(2)}% 0 0 0)` : 'none';
      c.style.visibility = i && !a ? 'hidden' : 'visible';
      if (!calme) { c.style.setProperty('--x', ((i - p) * 5).toFixed(2)); c.style.setProperty('--s', (1 + clamp(i - p, -1, 1) * -.09).toFixed(4)); }
    });
  }
}
const demande = () => { if (!prevu) { prevu = true; requestAnimationFrame(pose); } };
addEventListener('scroll', demande, { passive: true }); addEventListener('resize', demande); pose();

/* créations : familles, suite, fiche */
const pieces = $$('.piece'), plus = $('#plus'); let fam = '', tout = false;
function range(anime) {
  let i = 0;
  pieces.forEach(p => {
    const ok = !fam || p.dataset.c === fam, montre = ok && (fam || tout || i < 12); const avant = p.hidden;
    p.hidden = !montre; p.classList.remove('entre');
    if (montre) { if (anime === 'tout' || avant) { p.style.setProperty('--i', anime === 'tout' ? Math.min(i, 11) : i % 12); void p.offsetWidth; p.classList.add('entre'); } }
    if (ok) i++;
  });
  plus.parentNode.hidden = !!fam || tout;
}
const choisit = f => { fam = f; $$('.filtres button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); range('tout'); demande(); };
$$('.filtres button').forEach(b => b.onclick = () => choisit(b.dataset.f));
$$('.cat').forEach(a => a.addEventListener('click', () => choisit(a.dataset.cat)));
plus.onclick = () => { tout = true; const n = pieces[12]; range(); $('button', n).focus({ preventScroll: true }); };

const fiche = $('#fiche'), fi = $('#fiche-img'), src = n => `img/bijoux/${n}.webp`;
function ouvreFiche(b) {
  const nom = $('.piece-nom', b).textContent, v = [b.dataset.a, b.dataset.b].filter(Boolean);
  $('#fiche-nom').textContent = nom; $('#fiche-type').textContent = $('.piece-type', b).textContent.trim();
  fi.src = src(v[0]); fi.alt = nom;
  const vv = $('#fiche-vues'); vv.innerHTML = '';
  if (v.length > 1) v.forEach((n, i) => { const q = document.createElement('button'); q.type = 'button'; q.setAttribute('aria-label', 'Vue ' + (i + 1)); q.setAttribute('aria-pressed', !i); q.innerHTML = `<img src="${src(n)}" alt="">`; q.onclick = () => { fi.src = src(n); [...vv.children].forEach(x => x.setAttribute('aria-pressed', x === q)); }; vv.append(q); });
  $('#fiche-mail').href = 'mailto:bho-goubill@outlook.fr?subject=' + encodeURIComponent(nom);
  fiche.showModal(); document.body.style.overflow = 'hidden';
}
$$('.piece button').forEach(b => b.onclick = () => ouvreFiche(b));
$$('[data-ouvre]').forEach(b => b.onclick = () => ouvreFiche($(`.piece button[data-a="${b.dataset.ouvre}"]`)));
$('.fiche-fermer').onclick = () => fiche.close();
fiche.addEventListener('click', e => { if (e.target === fiche) fiche.close(); });
fiche.addEventListener('close', () => { document.body.style.overflow = ''; });

/* apparitions */
$$('.cats li,.crea-tete,.gestes-tete,.erwan-txt,.mesure-txt,.montres,.boutique-txt').forEach(x => x.classList.add('monte'));
$$('.erwan-photo div,.boutique figure').forEach(x => x.classList.add('ouvre'));
const io = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -9% 0px' });
$$('.monte').forEach(x => io.observe(x));
// un élément entièrement masqué par clip-path n'est jamais « visible » : on observe son parent
$$('.ouvre').forEach(x => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { x.classList.add('vu'); o.disconnect(); } }, { threshold: .15 }); o.observe(x.parentNode); });

const j = $(`.horaires tr[data-j="${new Date().getDay()}"]`); if (j) j.classList.add('auj');
})();
