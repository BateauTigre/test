/* Les projets, au plus près d'aristidebenoist.com :
   - fond anthracite, une rangée de fines bandes verticales (chaque projet vu par une tranche, en gris) qui arrivent
     une à une puis défilent vers la gauche avec le défilement ; l'image glisse un peu dans sa bande (parallaxe) ;
   - au survol, la bande reprend ses couleurs ; des petits traits en haut marquent la bande au centre ;
   - au clic, la bande s'ouvre en grande image (l'image ne bouge pas, c'est la fenêtre qui s'ouvre), le fond s'éclaircit,
     le nom arrive en lettres géantes espacées par-dessus, les projets voisins attendent aux bords, les infos en bas ;
     flèches ← → ou clic sur un voisin pour changer de projet, Échap / « Fermer » / la molette pour refermer.
   Piloté par scene.js (window.__projets). */
(() => {
  const P = [{"name": "Ndoto", "cat": "Safari, site vitrine", "st": "En ligne", "img": "ndoto", "link": "https://gabyaillet.github.io/port/voyage/", "text": "Le site vitrine d'une agence de safari en Afrique : l'éléphant passe devant le titre, la carte suit chaque itinéraire, la journée au camp va de l'aube à la nuit."}, {"name": "Grenat", "cat": "Joaillerie, site vitrine", "st": "En ligne", "img": "grenat", "link": "https://gabyaillet.github.io/port/bijouterie/", "text": "Le site vitrine d'une joaillerie nantaise (fictive) : la photo d'abord, le bordeaux de la maison, les pièces avec leurs prix, l'atelier et la prise de rendez-vous."}, {"name": "Miette", "cat": "Cookies, site vitrine", "st": "En ligne", "img": "miette5", "link": "https://gabyaillet.github.io/port/cookies/", "text": "Le site vitrine d'une biscuiterie de quartier, imprimé en deux encres : le cookie arrive en roulant, éclate pour montrer ce qu'il contient, le comptoir change de couleur à chaque cookie et les miettes tombent en bas de page."}, {"name": "Boîte Noire", "cat": "Studio web, site vitrine", "st": "En ligne", "img": "boitenoire", "link": "https://gabyaillet.github.io/port/vitrine2/", "text": "Le site vitrine d'un studio web (fictif) sur fond noir : une pile d'affiches froissées suit la souris, les projets s'ouvrent en tranches au survol, et des mots géants glissent avec le défilement."}, {"name": "Midi", "cat": "Lunettes de soleil, site vitrine", "st": "En ligne", "img": "midi2", "link": "https://gabyaillet.github.io/port/soleil/", "text": "Le site vitrine d'une marque de lunettes de soleil (fictive) : une paire en 3D modélisée dans Blender traverse la page, le décor est flou mais net à travers les verres, la caméra plonge dans un verre polarisé et la paire finit rangée dans son étui."}, {"name": "Blendy", "cat": "Smoothies, site vitrine", "st": "En ligne", "img": "blendy2", "link": "https://gabyaillet.github.io/port/smootie/", "text": "Le site vitrine d'une marque de smoothies (fictive) : quatre parfums, la page prend la couleur de chaque fruit, le gobelet et les fruits glissent en profondeur au passage d'un parfum à l'autre."}, {"name": "Ethan Vale", "cat": "Photographe animalier, portfolio", "st": "En ligne", "img": "ethanvale2", "link": "https://gabyaillet.github.io/port/cartemonde/", "text": "Le portfolio d'un photographe animalier (fictif) : les photos forment une sphère qu'on fait tourner, puis s'alignent en grille et s'ouvrent dans une visionneuse plein écran."}, {"name": "Morello House", "cat": "Chocolatier, site vitrine", "st": "En ligne", "img": "morello2", "link": "https://gabyaillet.github.io/port/chocolat/", "text": "Le site vitrine d'une maison de chocolat au kirsch (fictive) : un récit qui avance au défilement, avec une barre de chocolat en 3D qui change à chaque étape."}, {"name": "Maison Levain", "cat": "Boulangerie, site vitrine", "st": "En ligne", "img": "levain2", "link": "https://gabyaillet.github.io/port/levain/", "text": "Le site vitrine d'une boulangerie parisienne (fictive) : un film qui avance avec le défilement, du lever du jour sur les toits de Paris jusqu'aux pains et viennoiseries."}, {"name": "VANTA R", "cat": "Voiture de sport, configurateur", "st": "En ligne", "img": "vantar2", "link": "https://gabyaillet.github.io/port/voiture/", "text": "Le configurateur d'une voiture de sport (fictive) : on choisit la couleur, les jantes, l'intérieur et la finition, et le prix se met à jour à chaque étape."}, {"name": "PHOSPHOR", "cat": "Outils créatifs, site vitrine", "st": "En ligne", "img": "phosphor2", "link": "https://gabyaillet.github.io/port/jeu/", "text": "Le site d'un collectif d'outils créatifs ouverts (fictif) : un titre en lettres de terminal, une plongée dans un vieil écran cathodique et un ordinateur en 3D."}, {"name": "Noa Ellsworth", "cat": "Portrait en points, portfolio", "st": "En ligne", "img": "noa", "link": "https://gabyaillet.github.io/port/point/", "text": "Le portfolio d'une créatrice (fictive) : son portrait est dessiné par 66 000 points lumineux en 3D."}, {"name": "Jack", "cat": "Créateur 3D, portfolio", "st": "En ligne", "img": "jack", "link": "https://gabyaillet.github.io/port/portfolio2/", "text": "Le portfolio d'un créateur 3D (fictif) : un grand titre, son personnage en 3D au centre, puis ses tarifs et ses projets."}, {"name": "Carrousel souple", "cat": "Étude WebGL, carrousel", "st": "En ligne", "img": "carrousel", "link": "https://gabyaillet.github.io/port/carrousel/", "text": "Une étude de carrousel : les photos glissent en ligne et se plient sous une lentille invisible, avec un léger arc-en-ciel sur les bords. On les tire, on les fait défiler, et un clic ouvre la photo en grand."}, {"name": "La boutique Obtura", "cat": "Intro en 3D", "st": "En ligne", "img": "boutique", "link": "https://gabyaillet.github.io/port/magasin/index.html", "text": "On pousse la porte d'une petite boutique dessinée en 3D, on passe derrière le comptoir et on entre dans l'écran de l'ordinateur."}, {"name": "La ville en 2CV", "cat": "Scène 3D", "st": "En ligne", "img": "ville-2cv", "link": "https://gabyaillet.github.io/port/vitrine/", "text": "Une petite ville en 3D qu'on visite au volant d'une 2CV, devant les lettres « Bienvenue »."}];
  const n = P.length;
  const $ = id => document.getElementById(id);
  const sec = $('projets'), html = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eO = t => 1 - Math.pow(1 - t, 3), eIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const IMG = '../obtura/images/', pad = i => String(i + 1).padStart(2, '0');
  const nameLines = p => (p.name.length > 8 && p.name.includes(' ') ? p.name.toUpperCase().split(' ') : [p.name.toUpperCase()]);
  sec.innerHTML = `
    <div class="pj-bg"></div>
    <div class="pj-ticks" aria-hidden="true">${P.map(() => '<i></i>').join('')}</div>
    <div class="pj-row">${P.map((p, i) => `<button class="pj" type="button" data-i="${i}" aria-label="${p.name}, ${p.cat}"><span class="pj-win"><img class="g" src="${IMG}nb/projets/${p.img}.webp" alt="" decoding="async"><img class="c" src="${IMG}hd/projets/${p.img}.webp" alt="" decoding="async"></span></button>`).join('')}</div>
    <div class="pj-end"><h2>Parlons de votre <em>site</em>.</h2><p><a class="pj-mail" href="mailto:contact@obturastudio.fr">contact@obturastudio.fr</a></p></div>
    <div class="pv" id="pv" hidden role="dialog" aria-modal="true" aria-label="Projet">
      <div class="pv-bg"></div>
      <div class="pv-side l" data-d="-1"><img alt=""></div><div class="pv-side r" data-d="1"><img alt=""></div>
      <div class="pv-main"><img alt=""></div>
      <div class="pv-name" aria-hidden="true"></div>
      <div class="pv-count"><span id="pv-i">01</span><i></i><span>${n}</span></div>
      <button class="pv-close" type="button" id="pv-close">Fermer</button>
      <div class="pv-meta"><dl><div><dt>Type</dt><dd id="pv-cat"></dd></div><div><dt>Statut</dt><dd id="pv-st"></dd></div></dl>
        <p class="pv-mid"><a id="pv-go" href="#" target="_blank" rel="noopener">Voir le site</a><span class="pv-line"></span><span>+</span></p><p class="pv-txt" id="pv-txt"></p></div>
    </div>`;
  const items = [...sec.querySelectorAll('.pj')], wins = items.map(a => a.firstChild), imgs = items.map(a => [...a.querySelectorAll('img')]);
  const ticks = [...sec.querySelectorAll('.pj-ticks i')];
  const bg = sec.querySelector('.pj-bg'), end = sec.querySelector('.pj-end');
  const T0 = () => window.__T.pe + .1, RUN = 3.2;          // la rangée arrive, puis défile sur 3,2 écrans
  window.__projEnd = 10.25 + .1 + 1.1 + RUN + 1.6;
  const geo = () => {
    const VW = innerWidth, VH = innerHeight, mob = VW < 760;
    const U = mob ? Math.min(VW / 390, VH / 844) * .62 : Math.min(VW / 1440, VH / 900);
    return { VW, VH, mob, sw: 75 * U, sh: 277 * U, gap: 15 * U, U };
  };
  window.__projets = (s) => {
    const t0 = T0();
    if (s < t0 - .05) { sec.style.visibility = 'hidden'; ticks[0].parentNode.style.opacity = 0; return; }
    sec.style.visibility = 'visible';
    const { VW, VH, sw, sh, gap, U } = geo();
    const inT = clamp((s - t0) / 1.1), run = clamp((s - t0 - 1.1) / RUN);
    const out = eIO(clamp((s - t0 - 1.1 - RUN + .2) / .9));
    bg.style.opacity = eO(clamp(inT * 2)).toFixed(3);
    html.classList.add('dark');
    const step = sw + gap, len = (n - 1) * step;
    const x0 = VW * .47 - eIO(run) * len;                    // la 1re bande part du milieu, la rangée glisse vers la gauche
    const cy = VH * .47;
    let near = 0, best = 1e9;
    items.forEach((el, i) => {
      const e = eO(clamp(inT * 1.6 - i * .035));
      const x = x0 + i * step + (1 - e) * (220 * U + i * 46 * U) - out * (VW * .7 + (n - i) * 10 * U);
      el.style.width = sw + 'px'; el.style.height = sh + 'px';
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${(cy - sh / 2).toFixed(1)}px, 0)`;
      el.style.opacity = (e * (1 - out)).toFixed(3);
      const c = x + sw / 2, par = clamp((c - VW / 2) / VW, -1, 1) * -.18 * sw;
      imgs[i].forEach(im => im.style.transform = `translate3d(${par.toFixed(1)}px,0,0)`);
      el.style.visibility = x > VW + 20 || x + sw < -20 ? 'hidden' : 'visible';
      const d = Math.abs(c - VW / 2); if (d < best) { best = d; near = i; }
    });
    ticks.forEach((t, i) => t.classList.toggle('on', i === near && inT > .5 && out < .5));
    ticks[0].parentNode.style.opacity = (inT * (1 - out)).toFixed(3);
    const ee = eO(clamp((s - t0 - 1.1 - RUN - .3) / .9));
    end.style.opacity = ee.toFixed(3); end.style.transform = `translate3d(0, ${((1 - ee) * 30).toFixed(1)}px, 0)`;
    end.style.visibility = ee > 0 ? 'visible' : 'hidden';
  };

  /* ---------- la vue d'un projet ---------- */
  const pv = $('pv'), pvBg = pv.querySelector('.pv-bg'), main = pv.querySelector('.pv-main'), mainImg = main.firstChild;
  const sides = [...pv.querySelectorAll('.pv-side')], nameEl = pv.querySelector('.pv-name'), meta = pv.querySelector('.pv-meta');
  let cur = -1, busy = false, open = false;
  const box = () => { const VW = innerWidth, VH = innerHeight, mob = VW < 760;
    const w = Math.min(mob ? VW * .86 : VW * .55, 900), h = w / 1.6; return { x: (VW - w) / 2, y: VH * (mob ? .42 : .45) - h / 2, w, h, VW, VH, mob }; };
  const fill = i => {
    const p = P[i];
    mainImg.src = `${IMG}hd/projets/${p.img}.webp`;
    sides[0].firstChild.src = `${IMG}nb/projets/${P[(i - 1 + n) % n].img}.webp`;
    sides[1].firstChild.src = `${IMG}nb/projets/${P[(i + 1) % n].img}.webp`;
    nameEl.innerHTML = nameLines(p).map(w => `<p>${[...w].map(c => `<span><i>${c}</i></span>`).join('')}</p>`).join('');
    $('pv-i').textContent = pad(i); $('pv-cat').textContent = p.cat; $('pv-st').textContent = p.st; $('pv-go').href = p.link;
    $('pv-txt').textContent = p.text.split(/(?<=[.:]) /)[0].replace(/ :$/, '.');
    paint();
  };
  const paint = () => { const W = nameEl.offsetWidth; nameEl.querySelectorAll('span').forEach(sp => { const i = sp.firstChild; i.style.backgroundSize = W + 'px 100%'; i.style.backgroundPosition = (-(sp.offsetLeft + i.offsetLeft)) + 'px 0'; }); };
  const letters = (on, delay = 0) => [...nameEl.querySelectorAll('i')].forEach((l, j, all) => l.animate(
    on ? [{ transform: 'translateY(105%)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateY(-105%)' }],
    { duration: on ? 900 : 450, delay: delay + j / all.length * (on ? 260 : 120), easing: on ? 'cubic-bezier(.16,1,.3,1)' : 'cubic-bezier(.7,0,.84,0)', fill: 'both' }));
  const EASE = 'cubic-bezier(.76,0,.24,1)';
  function openP(i) {
    if (busy || open) return; busy = true; open = true; cur = i;
    html.classList.add('pv-open');
    const r = items[i].getBoundingClientRect(), b = box();
    pv.hidden = false; fill(i);
    pv.style.setProperty('--x', b.x + 'px'); pv.style.setProperty('--y', b.y + 'px'); pv.style.setProperty('--w', b.w + 'px'); pv.style.setProperty('--h', b.h + 'px');
    // la fenêtre s'ouvre depuis la bande
    const ins = `inset(${r.top - b.y}px ${b.x + b.w - r.right}px ${b.y + b.h - r.bottom}px ${r.left - b.x}px)`;
    main.animate([{ clipPath: ins, filter: 'grayscale(1) brightness(.62)' }, { clipPath: 'inset(0px 0px 0px 0px)', filter: 'none' }], { duration: 1100, easing: EASE, fill: 'both' });
    mainImg.animate([{ transform: `scale(${(r.height / b.h).toFixed(3)})` }, { transform: 'none' }], { duration: 1100, easing: EASE, fill: 'both' });
    pvBg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease', fill: 'both' });
    sides.forEach((sd, k) => sd.animate([{ transform: `translateX(${k ? 60 : -60}vw)` }, { transform: 'none' }], { duration: 1100, delay: 120, easing: EASE, fill: 'both' }));
    meta.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 650, fill: 'both' });
    letters(true, 420);
    setTimeout(() => { busy = false; pv.querySelector('#pv-close').focus({ preventScroll: true }); }, 1100);
  }
  function closeP() {
    if (busy || !open) return; busy = true;
    const r = items[cur].getBoundingClientRect(), b = box();
    const ins = `inset(${r.top - b.y}px ${b.x + b.w - r.right}px ${b.y + b.h - r.bottom}px ${r.left - b.x}px)`;
    letters(false);
    meta.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'both' });
    main.animate([{ clipPath: 'inset(0px 0px 0px 0px)', filter: 'none' }, { clipPath: ins, filter: 'grayscale(1) brightness(.62)' }], { duration: 950, delay: 150, easing: EASE, fill: 'both' });
    mainImg.animate([{ transform: 'none' }, { transform: `scale(${(r.height / b.h).toFixed(3)})` }], { duration: 950, delay: 150, easing: EASE, fill: 'both' });
    sides.forEach((sd, k) => sd.animate([{ transform: 'none' }, { transform: `translateX(${k ? 60 : -60}vw)` }], { duration: 850, delay: 100, easing: EASE, fill: 'both' }));
    pvBg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 450, easing: 'ease', fill: 'both' });
    setTimeout(() => { pv.hidden = true; open = false; busy = false; html.classList.remove('pv-open'); items[cur].focus({ preventScroll: true }); }, 1120);
  }
  function go(d) {   // projet voisin : l'image glisse, les lettres repartent puis reviennent
    if (busy || !open) return; busy = true;
    letters(false);
    meta.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'both' });
    main.animate([{ clipPath: 'inset(0px 0px 0px 0px)' }, { clipPath: d > 0 ? 'inset(0px 100% 0px 0px)' : 'inset(0px 0px 0px 100%)' }], { duration: 600, easing: EASE, fill: 'both' });
    setTimeout(() => {
      cur = (cur + d + n) % n; fill(cur);
      main.animate([{ clipPath: d > 0 ? 'inset(0px 0px 0px 100%)' : 'inset(0px 100% 0px 0px)' }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: 750, easing: EASE, fill: 'both' });
      mainImg.animate([{ transform: `translateX(${d * 8}%) scale(1.08)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
      meta.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 350, fill: 'both' });
      letters(true, 150);
      setTimeout(() => { busy = false; }, 800);
    }, 600);
  }
  items.forEach((el, i) => el.addEventListener('click', () => openP(i)));
  $('pv-close').addEventListener('click', closeP);
  pvBg.addEventListener('click', closeP);
  sides.forEach(sd => sd.addEventListener('click', () => go(+sd.dataset.d)));
  addEventListener('keydown', e => { if (!open) return; if (e.key === 'Escape') closeP(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  pv.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) > 20) closeP(); }, { passive: false });
  pv.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  addEventListener('resize', () => { if (open) { const b = box(); pv.style.setProperty('--x', b.x + 'px'); pv.style.setProperty('--y', b.y + 'px'); pv.style.setProperty('--w', b.w + 'px'); pv.style.setProperty('--h', b.h + 'px'); paint(); } });
})();
