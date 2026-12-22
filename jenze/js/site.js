(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const doux = t => t * t * t * (t * (t * 6 - 15) + 10);
  const corps = document.body;

  /* En-tête : se cache en descendant, revient en montant */
  const tete = $('#tete'), menu = $('.tete-menu');
  let avant = scrollY;
  const surScroll = () => {
    const y = scrollY;
    tete.classList.toggle('pose', y > 40);
    if (Math.abs(y - avant) > 6) { tete.classList.toggle('cache', y > avant && y > 200); avant = y; }
  };
  addEventListener('scroll', surScroll, { passive: true }); surScroll();
  tete.addEventListener('focusin', () => tete.classList.remove('cache'));
  const ouvrir = o => {
    document.documentElement.classList.toggle('menu-ouvert', o);
    document.documentElement.style.overflow = o ? 'hidden' : '';
    menu.setAttribute('aria-expanded', o); menu.firstElementChild.textContent = o ? 'Fermer' : 'Menu';
  };
  menu.addEventListener('click', () => ouvrir(menu.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { ouvrir(false); menu.focus(); } });
  matchMedia('(min-width:801px)').addEventListener('change', () => ouvrir(false));

  /* Fond noir <-> gris quand une partie claire passe le milieu de l'écran */
  const clairs = $$('[data-clair]');
  if (clairs.length) {
    const vus = new Set();
    const io = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? vus.add(e.target) : vus.delete(e.target));
      corps.classList.toggle('clair', vus.size > 0);
    }, { rootMargin: '-50% 0px -49.5% 0px' });
    clairs.forEach(c => io.observe(c));
  }

  /* Les deux carrés du logo se décalent quand la photo arrive */
  const ioC = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); ioC.unobserve(e.target); } }), { threshold: .35 });
  $$('.cadre:not(.vu)').forEach(c => ioC.observe(c));

  /* Une scène épinglée qui suit le défilement en douceur */
  const scene = (sec, n, dessine) => {
    let cible = 0, val = -1, tourne = false;
    const lire = () => { const r = sec.getBoundingClientRect(); cible = borne(-r.top / Math.max(1, r.height - innerHeight)) * (n - 1); };
    const image = () => {
      const d = cible - val;
      val = Math.abs(d) < .0008 || calme ? cible : val + d * .14;
      dessine(val);
      if (val !== cible) requestAnimationFrame(image); else tourne = false;
    };
    const go = () => { lire(); if (!tourne && val !== cible) { tourne = true; requestAnimationFrame(image); } };
    lire(); val = cible; dessine(val);
    addEventListener('scroll', go, { passive: true });
    addEventListener('resize', () => { lire(); val = cible; dessine(val); });
  };

  /* Accueil : la vitrine */
  const vit = $('#vitrine');
  if (vit) {
    const cadres = $$('.vit-img', vit), ims = cadres.map(c => c.firstElementChild), txts = $$('.vit-txt', vit);
    const or = $('.vit-or', vit), fil = $('.vit-fil', vit), blanc = $('.vit-blanc', vit), n = cadres.length;
    scene(vit, n, v => {
      const q = blanc.offsetWidth, i = Math.min(n - 1, Math.floor(v)), f = v - i;
      const t = calme ? Math.round(f) : doux(borne((f - .3) / .5)); // un temps de pause sur chaque bijou
      cadres.forEach((c, k) => {
        const im = ims[k];
        if (k === i && t < 1) { c.style.visibility = 'visible'; c.style.transform = `translate3d(${-t * 100}%,0,0)`; im.style.transform = `translate3d(${t * 100}%,0,0)`; }
        else if (k === i + 1 && t > 0) { c.style.visibility = 'visible'; c.style.transform = `translate3d(${(1 - t) * 100}%,0,0)`; im.style.transform = `translate3d(${(t - 1) * 100}%,0,0)`; }
        else c.style.visibility = 'hidden';
      });
      // le carré doré passe d'un côté à l'autre du carré blanc
      const p = i % 2 ? 1 - t : t;
      or.style.transform = `translate3d(${p * q * .494}px,0,0)`;
      fil.style.opacity = t > 0 && t < 1 ? Math.min(1, Math.sin(t * Math.PI) * 3) : 0;
      fil.style.transform = `translate3d(${q * (1.33 - 1.66 * t)}px,0,0)`;
      const a = Math.min(n - 1, t > .5 ? i + 1 : i);
      txts.forEach(x => x.classList.toggle('actif', +x.dataset.i === a));
    });
    const im0 = ims[0], pret = () => corps.classList.add('pret');
    im0.complete ? pret() : im0.addEventListener('load', pret, { once: true });
  }

  /* Atelier : le même bijou sous trois angles */
  const ang = $('.angles');
  if (ang) {
    const v = $$('.angles-vue img', ang);
    scene(ang, v.length, x => v.forEach((im, k) => { if (k) im.style.opacity = doux(borne((x - k + 1 - .25) / .5)); if (k < v.length - 1) im.style.visibility = x >= k + .8 ? 'hidden' : 'visible'; }));
  }

  /* Services : l'image suit la ligne survolée */
  const lignes = $$('.serv'), vues = $$('.serv-vue img');
  lignes.forEach((l, i) => ['pointerenter', 'focusin'].forEach(ev => l.addEventListener(ev, () => {
    lignes.forEach((x, k) => x.classList.toggle('actif', k === i)); vues.forEach((x, k) => x.classList.toggle('actif', k === i));
  })));

  /* Horaires : ouvert ou fermé, à l'heure de Janzé */
  const M = [600, 750], H = { 2: [M, [870, 1110]], 3: [M, [870, 1110]], 4: [M], 5: [M, [870, 1110]], 6: [M, [870, 1080]] };
  const J = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const pf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const val = k => pf.find(x => x.type === k).value;
  const jour = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(val('weekday')), min = +val('hour') * 60 + +val('minute');
  const h = m => Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '');
  const la = (H[jour] || []).find(([a, b]) => min >= a && min < b);
  let texte;
  if (la) texte = `Ouvert, jusqu’à ${h(la[1])}`;
  else for (let d = 0; d < 8 && !texte; d++) {
    const s = (H[(jour + d) % 7] || []).find(([a]) => d || a > min);
    if (s) texte = `Fermé, ouvre ${d === 0 ? 'aujourd’hui' : d === 1 ? 'demain' : J[(jour + d) % 7]} à ${h(s[0])}`;
  }
  $$('[data-etat]').forEach(e => { e.textContent = texte; e.hidden = false; e.classList.toggle('ouvert', !!la); });
  $$(`.horaires tr[data-j="${jour}"]`).forEach(t => t.classList.add('auj'));

  /* Créations : filtres et loupe */
  const grille = $('#grille');
  if (grille) {
    const pieces = JSON.parse($('#pieces').textContent), lis = $$('li', grille), boutons = $$('.filtres button');
    const filtrer = f => {
      const fait = () => { lis.forEach(l => l.hidden = f !== 'tout' && l.dataset.cat !== f); boutons.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); };
      document.startViewTransition && !calme ? document.startViewTransition(fait) : fait();
    };
    boutons.forEach(b => b.addEventListener('click', () => filtrer(b.dataset.f)));
    grille.addEventListener('pointerover', e => {
      const d = e.pointerType === 'mouse' && e.target.closest('button')?.querySelector('.dos');
      if (d && !d.src) { d.onload = () => d.classList.add('la'); d.src = d.dataset.src; }
    });
    const L = $('#loupe'), im = $('.loupe-vue img', L), titre = $('h2', L), mes = $('.loupe-mesure', L), angs = $('.loupe-angles', L), dem = $('.lien', L);
    let cur = 0, jeton = 0;
    const url = (f, s) => `img/bijoux/${f}${s ? '-s' : ''}.webp`;
    const montrer = (f, alt) => { // la petite photo tout de suite, la grande dès qu'elle est prête
      const j = ++jeton, g = new Image(); im.src = url(f, 1); im.alt = alt; g.src = url(f); g.decode().then(() => { if (j === jeton) im.src = g.src; }).catch(() => {});
    };
    const remplir = i => {
      cur = i; const p = pieces[i];
      titre.textContent = p.n; mes.hidden = !p.m; montrer(p.p[0], p.n);
      dem.href = 'contact.html?bijou=' + encodeURIComponent(p.n);
      angs.replaceChildren(...(p.p.length > 1 ? p.p.map((f, k) => {
        const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', !k); b.setAttribute('aria-label', `Angle ${k + 1}`);
        b.innerHTML = `<img src="${url(f, 1)}" alt="">`;
        b.onclick = () => { montrer(f, p.n); [...angs.children].forEach(x => x.setAttribute('aria-pressed', x === b)); if (!calme) im.animate([{ opacity: 0 }, { opacity: 1 }], 350); };
        return b;
      }) : []));
    };
    const voler = (de, vers, ms) => im.animate([
      { transform: `translate(${de.left + de.width / 2 - vers.left - vers.width / 2}px,${de.top + de.height / 2 - vers.top - vers.height / 2}px) scale(${de.width / vers.width})` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.22,.8,.24,1)' });
    grille.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const de = $('.tuile', b).getBoundingClientRect();
      remplir(+b.dataset.i); L.showModal(); document.documentElement.style.overflow = 'hidden';
      if (!calme) voler(de, im.getBoundingClientRect(), 750);
    });
    const pas = d => {
      const vis = lis.map((l, i) => l.hidden ? -1 : i).filter(i => i >= 0);
      const i = vis[(vis.indexOf(cur) + d + vis.length) % vis.length];
      if (calme) return remplir(i);
      im.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-d * 50}px)` }], { duration: 180, easing: 'ease-in' }).onfinish = () => {
        remplir(i); im.animate([{ opacity: 0, transform: `translateX(${d * 50}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,.8,.24,1)' });
      };
    };
    $$('.loupe-nav button', L).forEach(b => b.addEventListener('click', () => pas(+b.dataset.d)));
    L.addEventListener('keydown', e => { if (e.key === 'ArrowRight') pas(1); if (e.key === 'ArrowLeft') pas(-1); });
    let x0 = null; const zone = $('.loupe-vue', L);
    zone.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    zone.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 45) pas(d < 0 ? 1 : -1); });
    $('.loupe-fermer', L).addEventListener('click', () => L.close());
    L.addEventListener('close', () => { jeton++; document.documentElement.style.overflow = ''; const b = $('button', lis[cur]); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); });
  }

  /* Contact : prépare l'e-mail dans la messagerie du visiteur */
  const form = $('#formulaire');
  if (form) {
    const bijou = new URLSearchParams(location.search).get('bijou');
    if (bijou) form.message.value = `Bonjour,\n\nJ’aimerais un bijou dans l’esprit de « ${bijou.slice(0, 80)} ».\n\n`;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const err = $('.form-erreur', form), faux = [form.nom, form.email, form.message].filter(c => { const f = !c.checkValidity() || !c.value.trim(); c.setAttribute('aria-invalid', f); return f; });
      err.hidden = !faux.length;
      if (faux.length) { err.textContent = faux[0] === form.nom ? 'Indiquez votre nom.' : faux[0] === form.email ? 'Vérifiez votre adresse e-mail.' : 'Écrivez votre message.'; faux[0].focus(); return; }
      const v = k => form[k].value.trim();
      const txt = `${v('message')}\n\n${v('nom')}\n${v('email')}${v('tel') ? '\n' + v('tel') : ''}`;
      location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent('Demande de ' + v('nom') + ' depuis le site')}&body=${encodeURIComponent(txt)}`;
      $('.form-ok', form).hidden = false;
    });
  }
})();
