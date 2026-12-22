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

/* défilement adouci, sur ordinateur seulement */
let lenis = null;
if (!calme && matchMedia('(hover:hover) and (pointer:fine)').matches && window.Lenis) { lenis = new Lenis({ lerp: .11 }); requestAnimationFrame(function f(t) { lenis.raf(t); requestAnimationFrame(f); }); }
const va = c => { const y = c.getBoundingClientRect().top + scrollY; lenis ? lenis.scrollTo(y, { duration: 1.4, force: true }) : scrollTo({ top: y, behavior: calme ? 'auto' : 'smooth' }); };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const c = document.querySelector(a.hash); if (c) { e.preventDefault(); va(c); if (a.classList.contains('saut')) { c.tabIndex = -1; c.focus({ preventScroll: true }); } } });
const fige = o => { document.body.style.overflow = o ? 'hidden' : ''; if (lenis) o ? lenis.stop() : lenis.start(); };

/* petites vidéos des gestes : chargées à l'approche, arrêtées hors écran */
const ioV = new IntersectionObserver(L => L.forEach(({ target: v, isIntersecting: i }) => {
  if (i) { if (!v.src) v.src = v.dataset.src; if (!calme) v.play().catch(() => {}); } else v.pause();
}), { rootMargin: '15% 0px' });
$$('.gestes-liste video').forEach(v => ioV.observe(v));

/* tête et menu */
const tete = $('#tete'), menu = $('#menu'), bm = $('.tete-menu'), racine = document.documentElement;
const ouvreMenu = o => { racine.classList.toggle('menu-ouvert', o); menu.inert = !o; bm.setAttribute('aria-expanded', o); $('span', bm).textContent = o ? 'Fermer' : 'Menu'; fige(o); };
bm.onclick = () => ouvreMenu(menu.inert);
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.inert) { ouvreMenu(false); bm.focus(); } });
$$('a', menu).forEach(a => a.addEventListener('click', () => ouvreMenu(false)));

/* gestes : le panneau survolé ou touché s'ouvre */
$$('.gestes-liste li').forEach((l, _, L) => { const o = () => L.forEach(x => x.classList.toggle('la', x === l)); $('button', l).onclick = o; $('button', l).onfocus = o; l.addEventListener('pointerenter', e => e.pointerType === 'mouse' && o()); });

/* titres mot à mot */
$$('.gestes h2,.crea h2,.mesure h2,.boutique h2').forEach(h => {
  let n = 0; h.classList.add('titre');
  (function coupe(el) { [...el.childNodes].forEach(c => { if (c.nodeType === 1) return coupe(c); if (!c.data.trim()) return;
    const f = document.createDocumentFragment(); c.data.split(/(\s+)/).forEach(m => { if (!m.trim()) return f.append(m); const w = document.createElement('span'); w.className = 'w'; w.innerHTML = '<span></span>'; w.firstChild.textContent = m; w.style.setProperty('--n', n++); f.append(w); }); c.replaceWith(f); }); })(h);
});

/* scènes liées au défilement */
const zf = $('.film-zone'), fen = $('#fen'), carre = $('#carre'), oTxt = $('#ouvTxt'), oBas = $('#ouvBas'), suite = $('#suite'), sEl = [...suite.children];
const zfam = $('.fam-zone'), fam_ = $('.fam'), fImg = $$('.fam-img'), fNom = $$('.fam-noms button'), c1 = $('.fam-carre.c1'), c2 = $('.fam-carre.c2'); let fi_ = 0;
const nuit = $('#nuit'), mes = $('.mesure'), mFond = $('#mesureFond'), mImg = $('#mesureImg');
const doux = x => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;
function famille(i) {
  if (i === fi_) return; fi_ = i;
  fImg.forEach((x, k) => { x.classList.toggle('la', k === i); x.classList.toggle('avant', k < i); }); fNom.forEach((x, k) => { x.classList.toggle('la', k === i); x.setAttribute('aria-current', k === i); });
  fam_.style.setProperty('--teinte', fNom[i].dataset.teinte);
  c1.style.transform = `translate(${[0, -7, 6, 0, -5, 4][i]}%,${[0, 5, -4, 0, 4, -3][i]}%) scale(${[1, .86, .8, 1.1, .9, 1.06][i]})`; c2.style.transform = `translate(${[0, 34, 62, 0, 70, 14][i]}%,${[0, -16, 20, 0, -10, 18][i]}%)`;
}
let y0 = scrollY, prevu = false;
function pose() {
  prevu = false;
  const y = scrollY, W = innerWidth, H = fen.offsetHeight;
  if (Math.abs(y - y0) > 6) { tete.classList.toggle('cache', y > y0 && y > zf.offsetHeight - H); y0 = y; }
  let blanc = false;
  if (y < zf.offsetHeight) {
    const p = clamp(y / (zf.offsetHeight - H)), t = doux(clamp(p / .62)), petit = W < 761;
    const q = petit ? Math.min(W * .74, H * .42) : Math.min(W * .37, H * .7), x = petit ? W * .5 - q * .43 : W - q - W * .075, yy = petit ? H * .115 : (H - q) / 2 + H * .02;
    const l = x * t, h = yy * t, r = (W - x - q) * t, b = (H - yy - q) * t;
    fen.style.clipPath = `inset(${h.toFixed(1)}px ${r.toFixed(1)}px ${b.toFixed(1)}px ${l.toFixed(1)}px)`;
    fen.style.setProperty('--o', (1 - t).toFixed(3)); film.style.transform = `scale(${mix(1, petit ? .92 : .86, t).toFixed(4)}) translateX(${petit ? 0 : (t * 15).toFixed(2)}%)`;
    const g = q * .795, cx = mix(x + q * .1, x - q * .142, doux(clamp((p - .4) / .4)));
    carre.style.cssText = `width:${g}px;height:${g}px;left:${cx}px;top:${yy + q * .104}px;opacity:${clamp((p - .45) / .12)}`;
    const s = clamp(p / .2); oTxt.style.transform = `translateY(${-s * 90}px)`; oTxt.style.opacity = oBas.style.opacity = 1 - s; oTxt.style.visibility = oBas.style.visibility = s === 1 ? 'hidden' : 'visible';
    const e = clamp((p - .48) / .3); suite.style.visibility = e ? 'visible' : 'hidden';
    sEl.forEach((c, i) => { const k = doux(clamp(e * 1.6 - i * .28)); c.style.opacity = k; c.style.transform = `translateY(${(1 - k) * 46}px)`; });
    blanc = h > 46;
  } else blanc = true;
  const z = zfam.getBoundingClientRect();
  if (z.top < H && z.bottom > 0) famille(Math.min(5, Math.floor(clamp(-z.top / (z.height - H)) * 6)));
  const n = nuit.getBoundingClientRect(), dansNuit = n.top < H * .55 && n.bottom > H * .3; nuit.classList.toggle('la', n.top < H * .55);
  const m = mes.getBoundingClientRect(), sousTete = n.top < 40 && m.top > 40;
  if (m.top < H * 1.1 && m.bottom > 0) { const k = clamp(1 - m.top / H); mFond.style.setProperty('--r', (18 * (1 - doux(k))).toFixed(2) + 'vw'); if (!calme) { const a = clamp((H - m.top) / (m.height + H)); mImg.style.transform = `translateY(${mix(70, -70, a).toFixed(1)}px) rotate(${mix(-11, 7, a).toFixed(2)}deg)`; } }
  tete.classList.toggle('pose', blanc && !sousTete); tete.classList.toggle('sombre', sousTete);  tete.classList.toggle('fond', y > zf.offsetHeight - H + 4);
}
const demande = () => { if (!prevu) { prevu = true; requestAnimationFrame(pose); } };
addEventListener('scroll', demande, { passive: true }); addEventListener('resize', demande); famille(-0); fi_ = -1; famille(0); pose();
fNom.forEach((b, i) => b.onclick = () => { const h = zfam.offsetHeight - innerHeight, y = zfam.getBoundingClientRect().top + scrollY + h * (i + .5) / 6; lenis ? lenis.scrollTo(y, { duration: 1 }) : scrollTo({ top: y, behavior: 'smooth' }); });
$('.fam-lien').addEventListener('click', () => choisit(fNom[fi_].dataset.cat));

/* créations : familles, suite, fiche */
const pieces = $$('.piece'), plus = $('#plus'); let fam = '', tout = false;
function range(anime) {
  let i = 0;
  pieces.forEach(p => {
    const ok = !fam || p.dataset.c === fam, montre = ok && (fam || tout || i < 10); const avant = p.hidden;
    p.hidden = !montre; p.classList.remove('entre', 'grand', 'droite');
    if (montre && [0, 7].includes(i % 10)) p.classList.add('grand'); if (montre && i % 10 === 7) p.classList.add('droite');
    if (montre) { if (anime === 'tout' || avant) { p.style.setProperty('--i', anime === 'tout' ? Math.min(i, 11) : i % 10); void p.offsetWidth; p.classList.add('entre'); } }
    if (ok) i++;
  });
  plus.parentNode.hidden = !!fam || tout;
}
const choisit = f => { fam = f; $$('.filtres button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); range('tout'); demande(); };
$$('.filtres button').forEach(b => b.onclick = () => choisit(b.dataset.f));
plus.onclick = () => { tout = true; const n = pieces[10]; range(); $('button', n).focus({ preventScroll: true }); };

const fiche = $('#fiche'), fi = $('#fiche-img'), src = n => `img/pieces/${n}.webp`;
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
$('.fiche-fermer').onclick = () => fiche.close();
fiche.addEventListener('click', e => { if (e.target === fiche) fiche.close(); });
fiche.addEventListener('close', () => fige(false));

/* apparitions */
$$('.filtres,.gestes-liste,.erwan-txt,.mesure-txt,.boutique-txt').forEach(x => x.classList.add('monte'));
$$('.erwan-photo div,.cadre-logo div').forEach(x => x.classList.add('ouvre'));
const io = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -9% 0px' });
range(); $$('.titre,.monte,.pied-nom').forEach(x => io.observe(x));
// un élément entièrement masqué par clip-path n'est jamais « visible » : on observe son parent
$$('.ouvre').forEach(x => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { x.classList.add('vu'); o.disconnect(); } }, { threshold: .15 }); o.observe(x.parentNode); });

const j = $(`.horaires tr[data-j="${new Date().getDay()}"]`); if (j) j.classList.add('auj');
})();
