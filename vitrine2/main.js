/* Boîte Noire : comportements de la page.
   Geste principal : la pile d'affiches de l'ouverture, qui suit la souris et change d'affiche.
   Le reste suit le défilement sans à-coups. */
(() => {
  const html = document.documentElement;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tactile = matchMedia('(hover: none), (pointer: coarse)').matches;
  const mobile = () => innerWidth < 768;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const PROJETS = [
    { id: 'ondine', nom: 'Ondine', txt: 'Bains nordiques à Annecy : réservation des créneaux et carte cadeau en ligne', dos: ['#6dc9bc', '#fdf9c9'] },
    { id: 'ferraille', nom: 'Ferraille', txt: 'Salle de bloc à Lyon : planning des ouvertures de voies et abonnements', dos: ['#f4d02f', '#fa435b'] },
    { id: 'gravier', nom: 'Domaine Gravier', txt: 'Vigneron des Côtes-du-Rhône : une page par parcelle et vente au caveau', dos: ['#5a1a2b', '#efe7d6'] },
    { id: 'koen', nom: 'Kōen', txt: 'Bar à ramen : carte du jour mise à jour depuis le téléphone du chef', dos: ['#fa435b', '#f6f1ea'] },
    { id: 'mule', nom: 'Mule', txt: 'Vélos cargo montés à Grenoble : configurateur et essai à réserver', dos: ['#1f4d3a', '#fa435b'] },
    { id: 'archipel', nom: 'Archipel', txt: 'Architectes à Nantes : projets classés par terrain plutôt que par date', dos: ['#f7f7f5', '#9589d3'] },
    { id: 'sillage', nom: 'Sillage', txt: 'Voilerie à La Rochelle : devis de voile sur mesure en quatre questions', dos: ['#13214a', '#f19ec2'] },
    { id: 'pollen', nom: 'Pollen', txt: 'Miellerie des Cévennes : boutique en ligne et carte des ruchers', dos: ['#fdf3a6', '#2a1d05'] },
    { id: 'format', nom: 'Grand Format', txt: 'Imprimerie à Marseille : calcul du prix en direct selon papier et tirage', dos: ['#ffdce0', '#6dc9bc'] },
    { id: 'basalte', nom: 'Basalte', txt: 'Fonds de capital-risque : identité, site et rapports annuels', dos: ['#9589d3', '#fa435b'] },
  ];
  const src = (p) => `img/${p.id}.webp`;

  /* ---------- Défilement adouci, ordinateur seulement ---------- */
  let lenis = null;
  if (!tactile && !calme && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const cible = id === '#haut' ? document.body : document.querySelector(id);
      if (!cible) return;
      e.preventDefault();
      fermerMenu();
      if (lenis) lenis.scrollTo(id === '#haut' ? 0 : cible, { duration: 1.4 });
      else cible.scrollIntoView({ behavior: calme ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Menu téléphone ---------- */
  const burger = document.getElementById('burger');
  const menu = document.getElementById('menu');
  function fermerMenu() {
    if (!menu.classList.contains('ouvert')) return;
    menu.classList.remove('ouvert'); menu.setAttribute('aria-hidden', 'true');
    burger.setAttribute('aria-expanded', 'false'); burger.textContent = 'Menu';
    lenis && lenis.start();
  }
  burger.addEventListener('click', () => {
    if (menu.classList.contains('ouvert')) return fermerMenu();
    menu.classList.add('ouvert'); menu.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true'); burger.textContent = 'Fermer';
    lenis && lenis.stop();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerMenu(); });

  /* ---------- Préchargement des affiches ---------- */
  const images = PROJETS.map((p) => { const im = new Image(); im.decoding = 'async'; im.src = src(p); return im; });

  /* ---------- Ouverture : pile d'affiches ---------- */
  const hero = document.querySelector('.hero');
  const pile = document.getElementById('pile');
  const pileImg = document.getElementById('pile-img');
  const fond = document.getElementById('fond');
  const ctx = fond.getContext('2d', { alpha: false });
  let heroVisible = true;
  let courant = 0;
  const souris = { x: innerWidth / 2, y: innerHeight / 2, active: false };
  const pos = { x: innerWidth / 2, y: innerHeight / 2, r: -4 };

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const b = hero.getBoundingClientRect();
    souris.x = e.clientX - b.left; souris.y = e.clientY - b.top; souris.active = true;
  });
  hero.addEventListener('pointerleave', () => { souris.active = false; });

  function changerAffiche() {
    courant = (courant + 1) % PROJETS.length;
    const p = PROJETS[courant];
    pileImg.src = src(p);
  }

  // Fond : colonnes de blocs gris qui montent du bas comme un égaliseur,
  // franges rouge / vert / bleu décalées, flou léger, coins assombris.
  // Calculé sur une petite image (environ 320 px de large) puis agrandi par le navigateur.
  const FH = 180;
  let FW = 320;
  const gris = document.createElement('canvas');
  const gctx = gris.getContext('2d');
  const teinte = [0, 1, 2].map(() => document.createElement('canvas'));
  const tctx = teinte.map((c) => c.getContext('2d'));
  const NB_COL = 25;
  const hasard = (a, b, c) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
  const phases = Array.from({ length: NB_COL }, (_, i) => [hasard(i, 1, 0) * 6.28, hasard(i, 2, 0) * 6.28, 0.6 + hasard(i, 3, 0) * 0.9]);
  function tailleFond() {
    FW = Math.round(FH * Math.max(0.5, hero.clientWidth / Math.max(1, hero.clientHeight)));
    for (const c of [fond, gris, ...teinte]) { c.width = FW; c.height = FH; }
  }
  tailleFond();
  addEventListener('resize', tailleFond);

  function dessinerFond(t) {
    const s = t / 1000;
    const cw = FW / NB_COL;
    const rh = FH / 34;                       // hauteur d'un bloc
    gctx.fillStyle = '#000'; gctx.fillRect(0, 0, FW, FH);
    const pas = Math.floor(s * 9);            // les blocs clignotent environ 9 fois par seconde
    for (let c = 0; c < NB_COL; c++) {
      const xc = (c + 0.5) / NB_COL;
      const [p1, p2, v] = phases[c];
      // grande colonne au centre, petit massif à gauche, presque rien à droite
      const env = Math.exp(-(((xc - 0.5) / 0.12) ** 2)) * 0.6
        + Math.exp(-(((xc - 0.25) / 0.16) ** 2)) * 0.3
        + Math.exp(-(((xc - 0.7) / 0.12) ** 2)) * 0.18 + 0.06;
      const n = 0.7 + 0.3 * Math.sin(s * v + p1) + 0.15 * Math.sin(s * v * 2.3 + p2);
      const haut = FH - env * n * FH * 0.95;
      const x = Math.round(c * cw);
      const w = Math.round((c + 1) * cw) - x;
      for (let y = FH - rh; y > haut - rh; y -= rh) {
        const r = Math.round(y / rh);
        const h1 = hasard(c, r, pas);
        if (h1 < 0.22) continue;                // trous noirs dans la colonne
        const prof = clamp((y - haut) / (FH - haut + 1), 0, 1);
        let lum = (0.12 + 0.88 * prof ** 1.1) * (0.35 + 0.65 * hasard(c, r, pas + 0.5));
        if (h1 > 0.985) lum = 1;                // un bloc qui s'allume d'un coup
        const g = Math.round(lum * 235);
        gctx.fillStyle = `rgb(${g},${g},${g})`;
        gctx.fillRect(x, Math.round(y), w, Math.ceil(rh));
        // fines lignes de balayage dans le bloc
        gctx.fillStyle = 'rgba(0,0,0,.45)';
        gctx.fillRect(x, Math.round(y + rh * 0.5), w, 1);
      }
      // petits traits isolés qui flottent au-dessus des colonnes
      if (hasard(c, 99, Math.floor(s * 2)) > 0.8) {
        const yy = haut - (0.05 + hasard(c, 98, Math.floor(s * 2)) * 0.25) * FH;
        gctx.fillStyle = 'rgba(200,200,200,.55)';
        gctx.fillRect(x, Math.round(yy), w, 1.5);
      }
    }
    // une copie par couleur, décalée : franges plus larges en bas
    const couleurs = ['#ff0000', '#00ff00', '#0000ff'];
    for (let k = 0; k < 3; k++) {
      const c = tctx[k];
      c.globalCompositeOperation = 'source-over';
      c.drawImage(gris, 0, 0);
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = couleurs[k]; c.fillRect(0, 0, FW, FH);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, FW, FH);
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(1.1px)';
    const bandes = [[0, 0.55, 0.6], [0.55, 0.8, 1.4], [0.8, 1, 2.6]];
    for (const [a0, a1, d] of bandes) {
      const y0 = Math.floor(a0 * FH), hb = Math.ceil((a1 - a0) * FH);
      ctx.drawImage(teinte[0], 0, y0, FW, hb, -d, y0, FW, hb);
      ctx.drawImage(teinte[1], 0, y0, FW, hb, 0, y0, FW, hb);
      ctx.drawImage(teinte[2], 0, y0, FW, hb, d, y0, FW, hb);
    }
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    // coins et haut assombris, le bas reste lumineux
    const v1 = ctx.createRadialGradient(FW * 0.5, FH * 1.05, FH * 0.15, FW * 0.5, FH * 0.9, FW * 0.7);
    v1.addColorStop(0, 'rgba(0,0,0,0)'); v1.addColorStop(1, 'rgba(0,0,0,.85)');
    ctx.fillStyle = v1; ctx.fillRect(0, 0, FW, FH);
  }

  let dernierFond = 0;
  let dernierChangement = 0;
  const RYTHME = 900;
  function boucleHero(t) {
    if (!heroVisible) return;
    const W = hero.clientWidth, H = hero.clientHeight;
    const pw = pile.offsetWidth, ph = pile.offsetHeight;
    let tx, ty;
    if (souris.active && !tactile) { tx = souris.x; ty = souris.y; }
    else { tx = W / 2 + Math.sin(t / 2400) * W * 0.015; ty = H / 2 + Math.cos(t / 3100) * H * 0.012 - (mobile() ? H * 0.06 : 0); }
    const vx = tx - pos.x;
    pos.x = lerp(pos.x, tx, 0.12);
    pos.y = lerp(pos.y, ty, 0.12);
    pos.r = lerp(pos.r, clamp(-5 + vx * 0.03, -16, 8), 0.1);
    pile.style.transform = `translate3d(${pos.x - pw / 2}px, ${pos.y - ph / 2}px, 0) rotate(${pos.r}deg)`;
    if (!calme && t - dernierChangement > RYTHME) { dernierChangement = t; changerAffiche(); }
    if (t - dernierFond > 40) { dernierFond = t; dessinerFond(calme ? 4000 : t); }
    requestAnimationFrame(boucleHero);
  }
  new IntersectionObserver(([e]) => {
    const avant = heroVisible;
    heroVisible = e.isIntersecting && !document.hidden;
    if (heroVisible && !avant) requestAnimationFrame(boucleHero);
  }).observe(hero);
  document.addEventListener('visibilitychange', () => {
    const v = !document.hidden && hero.getBoundingClientRect().bottom > 0;
    if (v && !heroVisible) { heroVisible = true; requestAnimationFrame(boucleHero); } else if (!v) heroVisible = false;
  });

  /* ---------- Projets : tranches ---------- */
  const tranches = document.getElementById('tranches');
  const legende = document.getElementById('legende');
  const legNom = document.getElementById('leg-nom');
  const legTxt = document.getElementById('leg-txt');
  let actif = -1;
  PROJETS.forEach((p, i) => {
    const d = document.createElement('a');
    d.className = 'tranche'; d.href = '#projets';
    d.setAttribute('aria-label', `${p.nom} : ${p.txt}`);
    d.innerHTML = `<img src="${src(p)}" alt="Affiche du projet ${p.nom}" width="720" height="1080" decoding="async">`;
    d.addEventListener('pointerenter', () => activer(i));
    d.addEventListener('focus', () => activer(i));
    d.addEventListener('click', (e) => { e.preventDefault(); activer(i); });
    tranches.appendChild(d);
  });
  const lesTranches = [...tranches.children];
  function activer(i) {
    if (i === actif) return;
    actif = i;
    lesTranches.forEach((t, k) => t.classList.toggle('actif', k === i));
    legNom.textContent = PROJETS[i].nom; legTxt.textContent = PROJETS[i].txt;
    legende.classList.remove('change'); void legende.offsetWidth; legende.classList.add('change');
  }
  activer(PROJETS.length - 1);
  // sur téléphone : la carte au centre du défilement horizontal donne la légende
  tranches.addEventListener('scroll', () => {
    if (!mobile()) return;
    const c = tranches.scrollLeft + tranches.clientWidth / 2;
    let best = 0, dist = Infinity;
    lesTranches.forEach((t, k) => { const m = t.offsetLeft + t.offsetWidth / 2; if (Math.abs(m - c) < dist) { dist = Math.abs(m - c); best = k; } });
    activer(best);
  }, { passive: true });
  if (mobile()) { activer(0); }

  /* ---------- Apparitions ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { threshold: 0.25 });
  // la rangée est masquée par clip-path : on observe la section, pas la rangée
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { tranches.classList.add('vu'); o.disconnect(); } }, { rootMargin: '0px 0px -30% 0px' }).observe(document.querySelector('.projets'));
  io.observe(document.getElementById('pied-nom'));

  /* ---------- Savoir-faire : section tenue ---------- */
  const piste = document.getElementById('sf-piste');
  const affiches = [...document.querySelectorAll('.sf-aff')];
  const textes = [...document.querySelectorAll('.sf-txt')];
  const onglets = [...document.querySelectorAll('#sf-onglets button')];
  const sfN = document.getElementById('sf-n');
  const ANGLES = [-4, 3.5, -2.5];
  let etape = -1;
  function majEtape(i) {
    if (i === etape) return;
    etape = i;
    textes.forEach((t, k) => t.classList.toggle('actif', k === i));
    onglets.forEach((b, k) => { b.classList.toggle('actif', k === i); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
    sfN.textContent = String(i + 1).padStart(2, '0');
  }
  function majSavoirFaire() {
    if (mobile()) { affiches.forEach((a) => (a.style.transform = '')); return; }
    const b = piste.getBoundingClientRect();
    const total = b.height - innerHeight;
    const p = clamp(-b.top / total, 0, 1) * 3;          // 0 → 3
    const vh = innerHeight;
    affiches.forEach((a, k) => {
      // chaque affiche monte du bas en se redressant ; la première est déjà là à l'arrivée
      const local = k === 0 ? clamp((-b.top + vh * 0.9) / (vh * 0.9), 0, 1) : clamp((p - k + 0.45) / 0.55, 0, 1);
      const e = 1 - Math.pow(1 - local, 3);
      const y = (1 - e) * vh * 1.15;
      const r = lerp(16 * (k % 2 ? -1 : 1), ANGLES[k], e);
      const recul = clamp(p - k - 0.6, 0, 1);            // l'affiche recouverte recule un peu
      a.style.transform = `translate(-50%, calc(-50% + ${y}px)) rotate(${r - recul * 2}deg) scale(${1 - recul * 0.06})`;
      a.style.filter = recul > 0 ? `brightness(${1 - recul * 0.45})` : '';
    });
    majEtape(clamp(Math.floor(p + 0.05), 0, 2));
  }
  onglets.forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.i;
    const haut = piste.getBoundingClientRect().top + scrollY;
    const y = haut + ((i + 0.35) / 3) * (piste.offsetHeight - innerHeight);
    lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y, behavior: calme ? 'auto' : 'smooth' });
  }));
  majEtape(0);

  /* ---------- Mur de chiffres ---------- */
  const MOTS = [
    ['12', '12 ans'], ['340', 'projets'], ['(04)', 'Lyon'], ['0', 'modèle'], ['2', 'associés'],
    ['5', 'pays'], ['3', 'chats'], ['9', 'prix'], ['(01)', 'Paris'], ['1', 'vélo cargo'],
    ['48', 'heures'], ['7', 'personnes'], ['0', 'réunion le lundi'], ['14', 'rue Burdeau'],
  ];
  const lignes = [...document.querySelectorAll('.mur-ligne')];
  lignes.forEach((l, i) => {
    let h = '';
    for (let k = 0; k < 9; k++) {
      const [n, m] = MOTS[(i * 3 + k * 2) % MOTS.length];
      h += `<span class="mur-mot"><sup>${n}</sup>${m}</span>`;
    }
    l.innerHTML = h;
    l.setAttribute('aria-hidden', i ? 'true' : 'false');
  });
  const mur = document.querySelector('.mur');
  function majMur() {
    const b = mur.getBoundingClientRect();
    if (b.bottom < -50 || b.top > innerHeight + 50) return;
    const p = (innerHeight - b.top) / (innerHeight + b.height); // 0 → 1
    lignes.forEach((l, i) => {
      const v = +l.dataset.v;
      const max = l.scrollWidth - innerWidth;
      const x = v < 0 ? -p * max * 0.55 - (i * 37) % 200 : -(1 - p) * max * 0.55 - (i * 53) % 200;
      l.style.transform = `translate3d(${x}px,0,0)`;
    });
  }

  /* ---------- Avis ---------- */
  const marques = [...document.querySelectorAll('#avis-marques button')];
  const avis = [...document.querySelectorAll('.avis-un')];
  const barre = document.getElementById('avis-barre');
  const DUREE = 7000;
  let avisI = 0, avisT0 = performance.now(), avisVisible = false;
  function montrerAvis(i) {
    avisI = i; avisT0 = performance.now();
    avis.forEach((a, k) => a.classList.toggle('actif', k === i));
    marques.forEach((m, k) => { m.setAttribute('aria-selected', k === i ? 'true' : 'false'); m.tabIndex = k === i ? 0 : -1; });
  }
  marques.forEach((m, k) => m.addEventListener('click', () => montrerAvis(k)));
  montrerAvis(0);
  new IntersectionObserver(([e]) => { avisVisible = e.isIntersecting; avisT0 = performance.now(); }).observe(document.querySelector('.avis'));
  function majAvis(t) {
    if (!avisVisible || calme) return;
    const p = (t - avisT0) / DUREE;
    barre.style.transform = `scaleX(${clamp(p, 0, 1)})`;
    if (p >= 1) montrerAvis((avisI + 1) % avis.length);
  }

  /* ---------- En-tête : couleur selon la section dessous, se cache en descendant ---------- */
  const hd = document.getElementById('hd');
  const sections = [...document.querySelectorAll('[data-theme]')];
  let dernierY = scrollY;
  function majEntete() {
    const y = 36;
    let clair = false;
    for (const s of sections) { const b = s.getBoundingClientRect(); if (b.top <= y && b.bottom > y) { clair = s.dataset.theme === 'light'; break; } }
    hd.classList.toggle('clair', clair);
    const sy = scrollY;
    if (!menu.classList.contains('ouvert')) hd.classList.toggle('cache', sy > dernierY + 2 && sy > innerHeight * 0.8);
    if (sy < dernierY - 2) hd.classList.remove('cache');
    dernierY = sy;
  }

  /* ---------- Boucle commune liée au défilement ---------- */
  function tout(t) {
    majSavoirFaire();
    if (!calme) majMur();
    majEntete();
    majAvis(t);
    requestAnimationFrame(tout);
  }
  requestAnimationFrame(tout);
  if (calme) majMur();

  // le nom du pied de page remplit toute la largeur
  const piedNom = document.getElementById('pied-nom');
  function ajusterNom() {
    piedNom.style.fontSize = '100px';
    const w = [...piedNom.children].reduce((t, e) => t + e.getBoundingClientRect().width, 0) + parseFloat(getComputedStyle(piedNom.lastElementChild).marginLeft);
    const cs = getComputedStyle(piedNom);
    const dispo = piedNom.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    piedNom.style.fontSize = Math.floor(100 * dispo / w * 0.995) + 'px';
  }
  ajusterNom();
  document.fonts && document.fonts.ready.then(ajusterNom);

  addEventListener('resize', () => { majSavoirFaire(); majMur(); ajusterNom(); });

  /* ---------- Départ ---------- */
  const go = () => requestAnimationFrame(() => html.classList.add('pret'));
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(go);
  requestAnimationFrame(boucleHero);
})();
