/* Ndoto · expéditions safari — v2 : animations liées au défilement */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const out3 = t => 1 - Math.pow(1 - t, 3);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const small = () => innerWidth <= 900;
  const fmt = n => n.toLocaleString('fr-FR').replace(/ | /g, ' ');

  /* ---------- données ---------- */
  const TRIPS = [
    { id: 'migration', n: 'La Grande Migration', t: 'La Grande <em>Migration</em>', where: 'Kenya · Tanzanie', days: 10, prix: 6900, img: 'troupeau', date: '14 → 23 août',
      txt: 'Masai Mara, Serengeti, la traversée de la rivière Mara. Un million et demi de gnous en mouvement.',
      cam: [748, 548, 5.2], route: [[756.9, 537.1, 'Nairobi'], [734.6, 539.8, 'Masai Mara'], [730.8, 551.4, 'Serengeti']] },
    { id: 'kili', n: 'Le toit de l\'Afrique', t: 'Le toit de <em>l\'Afrique</em>', where: 'Tanzanie', days: 9, prix: 4800, img: 'kili-trek', date: '8 → 16 février',
      txt: 'Sept jours de marche sur la voie Machame, jusqu\'au sommet du Kilimandjaro, à 5 895 m.',
      cam: [758, 556, 7], route: [[748, 566, 'Moshi'], [763.7, 560.1, 'Kilimandjaro']] },
    { id: 'ocean', n: 'Safari et océan', t: 'Safari et <em>océan</em>', where: 'Tanzanie · Zanzibar', days: 12, prix: 7600, img: 'zanzibar', date: '3 → 14 novembre',
      txt: 'Une semaine dans le Serengeti, puis le sable blanc de Zanzibar et un boutre à voile.',
      cam: [762, 576, 4.6], route: [[730.8, 551.4, 'Serengeti'], [787.6, 600.1, 'Zanzibar']] },
    { id: 'dunes', n: 'Dunes et étoiles', t: 'Dunes et <em>étoiles</em>', where: 'Namibie', days: 9, prix: 5400, img: 'dunes', date: '22 → 30 mai',
      txt: 'Lever du soleil sur les dunes rouges de Sossusvlei, puis des nuits sous le ciel le plus pur du continent.',
      cam: [494, 834, 5.4], route: [[502, 819.5, 'Windhoek'], [485.4, 849.7, 'Sossusvlei']] },
    { id: 'rhinos', n: 'La piste des rhinocéros', t: 'La piste des <em>rhinocéros</em>', where: 'Afrique du Sud', days: 8, prix: 5900, img: 'rhinos', date: '10 → 17 juin',
      txt: 'Marches à pied avec des pisteurs, dans une réserve privée en bordure du parc Kruger.',
      cam: [666, 855, 5.4], route: [[643.5, 871.1, 'Johannesburg'], [688.2, 839.8, 'Kruger']] },
  ];
  const DEPS = [
    ['18 → 25 janv.', 'Lumières d\'Amboseli', 'Kenya', 6200, 'migration'],
    ['8 → 16 févr.', 'Le toit de l\'Afrique', 'Tanzanie', 4800, 'kili'],
    ['22 → 30 mai', 'Dunes et étoiles', 'Namibie', 5400, 'dunes'],
    ['10 → 17 juin', 'La piste des rhinocéros', 'Afrique du Sud', 5900, 'rhinos'],
    ['14 → 23 août', 'La Grande Migration', 'Kenya · Tanzanie', 6900, 'migration'],
    ['3 → 14 nov.', 'Safari et océan', 'Tanzanie · Zanzibar', 7600, 'ocean'],
  ];
  const DEP_IMG = { 'Lumières d\'Amboseli': 'elephants-rose' };

  /* expéditions en horizontal */
  const track = $('.hz-track');
  track.insertAdjacentHTML('beforeend', TRIPS.map((t, i) => `
    <article class="trip" tabindex="0" data-open="${t.id}" aria-label="${t.n}, réserver">
      <div class="trip-img"><img src="img/${t.img}.webp" alt="" loading="lazy"><span class="trip-n">(0${i + 1})</span><span class="trip-go">Réserver</span></div>
      <h3>${t.t}</h3>
      <p class="trip-meta"><span>${t.where}</span><span>${t.days} jours · dès ${fmt(t.prix)} €</span></p>
    </article>`).join(''));

  /* départs */
  const depList = $('#depList');
  depList.innerHTML = DEPS.map(d => `
    <li class="dep" tabindex="0" data-open="${d[4]}" data-img="${DEP_IMG[d[1]] || TRIPS.find(t => t.id === d[4]).img}">
      <span class="dep-date">${d[0]}</span><h3>${d[1]}</h3><span class="dep-where">${d[2]}</span><span class="dep-price">${fmt(d[3])} €</span>
    </li>`).join('');
  $('#expSelect').insertAdjacentHTML('beforeend', TRIPS.map(t => `<option value="${t.id}">${t.n}</option>`).join(''));

  /* carte : textes, routes, épingles */
  const steps = $('.map-steps');
  const stepHTML = (meta, title, txt, i) => `<div class="mstep" data-i="${i}"><span class="w" style="--d:0"><span class="meta">${meta}</span></span><span class="w" style="--d:1"><h3>${title}</h3></span><span class="w" style="--d:2"><p>${txt}</p></span></div>`;
  steps.innerHTML = stepHTML('Un continent', 'Cinq <em>itinéraires</em>', 'Faites défiler : la carte vous emmène sur chaque piste.', 0)
    + TRIPS.map((t, i) => stepHTML(`0${i + 1} · ${t.where} · ${t.days} jours`, t.t, t.txt, i + 1)).join('');
  const NS = 'http://www.w3.org/2000/svg';
  const gRoutes = $('.routes'), gPins = $('.pins');
  const pinEls = [], routeEls = [];
  const seenPin = new Map();
  TRIPS.forEach((t, i) => {
    const pts = t.route;
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let k = 1; k < pts.length; k++) { // petites courbes, pas de traits droits
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0;
      d += ` Q${mx - dy * .35} ${my + dx * .35} ${x1} ${y1}`;
    }
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d); path.setAttribute('pathLength', '1'); path.setAttribute('class', 'route');
    gRoutes.append(path); routeEls.push(path);
    pts.forEach(([x, y, name]) => {
      if (seenPin.has(name)) { seenPin.get(name).steps.push(i); return; }
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'pin');
      g.innerHTML = `<circle class="ring" r="10" stroke-width="1.4"/><circle r="4"/><text x="16" y="6" font-size="18">${name}</text>`;
      gPins.append(g);
      const o = { g, x, y, steps: [i] }; seenPin.set(name, o); pinEls.push(o);
    });
  });

  /* ---------- découpages ---------- */
  $$('.curtain-name span').forEach((s, i) => s.style.setProperty('--i', i));
  const heroLetters = $$('.hero-word span');
  heroLetters.forEach((s, i) => { s.innerHTML = `<b style="--i:${i}">${s.textContent}</b>`; });
  $$('.menu-list a').forEach((a, i) => a.style.setProperty('--i', i));
  $$('.contact-title .ln').forEach(l => { l.innerHTML = `<span>${l.innerHTML}</span>`; });
  $$('.karibu-word h2 span').forEach((s, i) => { s.style.setProperty('--r', `${(i % 2 ? 1 : -1) * (8 + (i * 7) % 14)}deg`); });
  // manifeste : un mot = une case qui s'allume
  const mani = $('.mani-txt');
  const words = [];
  [...mani.childNodes].forEach(n => {
    if (n.nodeType !== 3) { words.push(n); return; }
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.append(' '); return; }
      const s = document.createElement('span'); s.className = 'wd'; s.textContent = part; frag.append(s); words.push(s);
    });
    n.replaceWith(frag);
  });

  /* ---------- défilement doux (ordinateur) ---------- */
  let lenis = null;
  if (!reduce && fine && !small() && window.Lenis) lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  const scrollToY = y => (lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }));
  const scrollToEl = el => scrollToY(el.getBoundingClientRect().top + (lenis ? lenis.scroll : scrollY));

  /* ---------- arrivée ---------- */
  const curtain = $('.curtain');
  const html = document.documentElement;
  if (reduce) { curtain.classList.add('gone'); html.classList.add('ready'); }
  else {
    if (lenis) lenis.stop();
    const go = () => {
      curtain.classList.add('show');
      setTimeout(() => { curtain.classList.add('up'); html.classList.add('ready'); if (lenis) lenis.start(); }, 1500);
      setTimeout(() => curtain.classList.add('gone'), 2800);
    };
    (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]) : Promise.resolve()).then(() => requestAnimationFrame(go));
  }

  /* ---------- menu ---------- */
  const menu = $('#menu'), mBtn = $('.menu-btn');
  const menuImgs = $$('.menu-imgs img');
  const showImg = k => menuImgs.forEach(im => im.classList.toggle('cur', im.dataset.k === String(k)));
  showImg(0);
  function setMenu(open) {
    mBtn.setAttribute('aria-expanded', open);
    $('span', mBtn).textContent = open ? 'Fermer' : 'Menu';
    document.body.classList.toggle('menu-open', open);
    if (open) { menu.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('open'))); if (lenis) lenis.stop(); }
    else { menu.classList.remove('open'); setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 900); if (lenis) lenis.start(); }
  }
  mBtn.addEventListener('click', () => setMenu(mBtn.getAttribute('aria-expanded') !== 'true'));
  $$('.menu-list a').forEach(a => a.addEventListener('pointerenter', () => showImg(a.dataset.k)));

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const el = id === '#top' ? null : $(id);
    e.preventDefault();
    const wasOpen = menu.classList.contains('open');
    if (wasOpen) setMenu(false);
    setTimeout(() => (el ? scrollToEl(el) : scrollToY(0)), wasOpen ? 450 : 0);
  });

  /* ---------- point-curseur et boutons aimantés ---------- */
  const dot = $('.dot');
  let mx = -100, my = -100, dx = -100, dy = -100;
  if (fine) {
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; dot.classList.add('on'); }, { passive: true });
    document.addEventListener('pointerleave', () => dot.classList.remove('on'));
    $$('.mag').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`; });
      b.addEventListener('pointerleave', () => { b.style.transition = 'transform .6s cubic-bezier(.22,.8,.18,1), background .35s, color .35s'; b.style.transform = ''; setTimeout(() => { b.style.transition = ''; }, 600); });
    });
  }

  /* ---------- image qui suit la souris (départs) ---------- */
  const float = $('.float'), floatIn = $('.float-in');
  const fImgs = {};
  [...new Set(DEPS.map((d, i) => depList.children[i].dataset.img))].forEach(k => { const im = new Image(); im.src = `img/${k}.webp`; im.alt = ''; fImgs[k] = im; floatIn.append(im); });
  let fx = 0, fy = 0, frot = 0, fOn = false;
  if (fine && !reduce) {
    depList.addEventListener('pointerover', e => {
      const row = e.target.closest('.dep'); if (!row) return;
      Object.values(fImgs).forEach(im => im.classList.remove('cur'));
      fImgs[row.dataset.img].classList.add('cur');
      if (!fOn) { fx = mx; fy = my; }
      fOn = true; float.classList.add('on');
    });
    depList.addEventListener('pointerleave', () => { fOn = false; float.classList.remove('on'); });
  }

  /* ---------- mesures ---------- */
  let vw = innerWidth, vh = innerHeight;
  const heroWord = $('.hero-word'), hero = $('.hero'), frame = $('.hero-frame'), heroBg = $('.hero-bg'), heroFg = $('.hero-fg');
  const top = $('.top');
  const hz = $('.hz'), hzBar = $('.hz-bar'), hzN = $('.hz-n'), trips = $$('.trip');
  const map = $('.map'), cam = $('.cam'), mapBox = $('.map-box svg'), mapN = $('.map-n'), msteps = $$('.mstep');
  const day = $('.day'), dayImgs = $$('.day-imgs img'), caps = $$('.day-caps p'), sun = $('.sun'), sunDot = $('.sun-dot'), cH = $('.c-h'), cM = $('.c-m');
  const karibu = $('.karibu'), cols = $$('.col'), kLetters = $$('.karibu-word h2 span');
  const deps = $$('.dep'), contact = $('.contact');
  const lightZones = [$('.hz'), map, day, karibu, contact];
  const darkZones = $$('[data-theme="dark"]');
  let hzDist = 0;
  function measure() {
    vw = innerWidth; vh = innerHeight;
    if (small()) { hz.style.height = ''; hzDist = 0; }
    else { hzDist = Math.max(0, track.scrollWidth - vw); hz.style.height = `${hzDist + vh}px`; }
    dirty = true;
  }
  addEventListener('resize', measure);
  addEventListener('load', measure);

  const secP = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - vh)); };

  /* ---------- carte : caméra ---------- */
  const camState = { x: 500, y: 500, z: 1 };
  const OVER = [500, 500, 1];
  const N = TRIPS.length, S0 = .16, SL = (.92 - S0) / N;
  function mapUpdate(p) {
    const draw = out3(clamp(p / .1));
    const fill = clamp((p - .06) / .1);
    let target = OVER, step = -1, local = 0;
    if (p >= S0 && p < S0 + N * SL) { step = Math.floor((p - S0) / SL); local = (p - S0 - step * SL) / SL; }
    // caméra : on part de la cible précédente, on rejoint la suivante pendant le premier tiers
    let from, to, k;
    if (step < 0) { from = OVER; to = OVER; k = 1; }
    else { from = step === 0 ? OVER : TRIPS[step - 1].cam; to = TRIPS[step].cam; k = ease(clamp(local / .38)); }
    if (p >= S0 + N * SL) { from = TRIPS[N - 1].cam; to = OVER; k = ease(clamp((p - (S0 + N * SL)) / (1 - S0 - N * SL) * 1.4)); }
    // un zoom arrière au milieu du trajet entre deux régions éloignées
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]) > 120;
    let z = lerp(from[2], to[2], k);
    if (far) z = z * (1 - Math.sin(Math.PI * k) * .62);
    target = [lerp(from[0], to[0], k), lerp(from[1], to[1], k), z];
    camState.x = target[0]; camState.y = target[1]; camState.z = target[2];
    cam.setAttribute('transform', `translate(500 500) scale(${camState.z}) translate(${-camState.x} ${-camState.y})`);
    const sw = 2.4 / camState.z;
    mapBox.style.setProperty('--far', clamp(1 - (camState.z - 1) / 1.5));
    mapBox.style.setProperty('--sw', sw);
    mapBox.style.setProperty('--draw', 1 - draw);
    mapBox.style.setProperty('--fill', fill);
    routeEls.forEach((r, i) => {
      let d = 1;
      if (step > i || p >= S0 + N * SL) d = 0;
      else if (step === i) d = 1 - ease(clamp((local - .3) / .45));
      r.style.setProperty('--d', d);
    });
    const s = 1 / camState.z;
    pinEls.forEach(o => {
      const on = o.steps.some(i => step > i || (step === i && local > .3)) || p >= S0 + N * SL;
      const showLabel = o.steps.includes(step) || (p < S0 + N * SL ? false : false);
      o.g.setAttribute('transform', `translate(${o.x} ${o.y}) scale(${s * (showLabel ? 1 : .7)})`);
      o.g.style.setProperty('--o', on ? 1 : 0);
      o.g.querySelector('text').style.opacity = showLabel ? 1 : 0;
    });
    const cur = p >= S0 + N * SL ? 0 : step + 1;
    msteps.forEach((m, i) => { m.classList.toggle('on', i === cur); m.classList.toggle('out', i < cur && !(cur === 0)); });
    mapN.textContent = String(clamp(step + 1, 0, N)).padStart(2, '0');
  }

  /* ---------- une journée : heure ---------- */
  const KEYS = [[0, 330], [.17, 390], [.27, 720], [.42, 810], [.52, 1110], [.67, 1150], [.77, 1305], [1, 1350]];
  const minutesAt = p => { for (let i = 1; i < KEYS.length; i++) if (p <= KEYS[i][0]) { const [a, va] = KEYS[i - 1], [b, vb] = KEYS[i]; return va + (vb - va) * ease((p - a) / (b - a)); } return 1350; };

  /* ---------- boucle ---------- */
  let dirty = true, lastY = -1, hzX = 0, sk = 0, lastHzX = 0;
  let theme = '', hideRef = 0;
  function update(dt) {
    const y = lenis ? lenis.scroll : scrollY;
    const moved = y !== lastY || dirty;
    lastY = y; dirty = false;

    // le point suit la souris
    if (fine) { dx = lerp(dx, mx, 1 - Math.pow(.0005, dt)); dy = lerp(dy, my, 1 - Math.pow(.0005, dt)); dot.style.transform = `translate3d(${dx}px, ${dy}px, 0)`; }
    // l'image des départs
    if (fOn || float.classList.contains('on')) {
      const px = fx; fx = lerp(fx, mx, 1 - Math.pow(.002, dt)); fy = lerp(fy, my, 1 - Math.pow(.002, dt));
      frot = lerp(frot, clamp((fx - px) * .4, -8, 8), .12);
      float.style.transform = `translate3d(${fx - float.offsetWidth / 2}px, ${fy - float.offsetHeight / 2}px, 0) rotate(${frot}deg)`;
    }
    // inclinaison des images horizontales selon la vitesse
    sk = lerp(sk, clamp((hzX - lastHzX) * -.08, -5, 5), .12); lastHzX = hzX;
    if (Math.abs(sk) > .01) trips.forEach(t => t.style.setProperty('--sk', `${sk.toFixed(2)}deg`));
    if (!moved) return;

    // thème de la page et couleur de l'en-tête
    let dark = false;
    for (const z of darkZones) { const r = z.getBoundingClientRect(); if (r.top < vh * .5 && r.bottom > vh * .5) { dark = true; break; } }
    if ((dark ? 'd' : '') !== theme) { theme = dark ? 'd' : ''; document.body.classList.toggle('dark', dark); }

    // 1. hero
    const hp = secP(hero);
    let heroLight = hero.getBoundingClientRect().bottom > 40;
    if (hero.getBoundingClientRect().bottom > 0) {
      const e = ease(clamp(hp / .8));
      const iy = e * vh * .09, ix = e * vw * (small() ? .05 : .08);
      frame.style.setProperty('--iy', `${iy}px`); frame.style.setProperty('--ix', `${ix}px`); frame.style.setProperty('--ir', `${e * 26}px`);
      heroBg.style.transform = `scale(${1.12 - e * .1})`;
      heroFg.style.transform = `scale(${1.12 - e * .1}) translateY(${e * -2}%)`;
      const spread = e * vw * (small() ? .03 : .06);
      heroWord.style.transform = `translateY(-50%) scale(${1 - e * .32})`;
      heroLetters.forEach((s, i) => { const c = i - 3.5; s.style.transform = `translate3d(${c * spread}px, ${-Math.abs(c) * e * 8}px, 0)`; });
      if (iy > 26) heroLight = false;
    }
    let light = heroLight;
    if (!light) for (const z of lightZones) { const r = z.getBoundingClientRect(); if (r.top < 40 && r.bottom > 40) { light = true; break; } }
    top.classList.toggle('light', light);
    // l'en-tête s'efface quand on descend, revient quand on remonte
    if (Math.abs(y - hideRef) > 8) { top.classList.toggle('hide', y > hideRef && y > vh * .6 && !document.body.classList.contains('menu-open')); hideRef = y; }
    dot.classList.toggle('light', light && !dark);

    // 2. manifeste : les mots s'allument
    const mr = mani.getBoundingClientRect();
    if (mr.top < vh && mr.bottom > 0) {
      const mp = clamp((vh * .82 - mr.top) / (mr.height + vh * .2));
      const lit = Math.floor(mp * words.length * 1.02);
      words.forEach((w, i) => w.classList.toggle('on', i < lit));
    }

    // 3. horizontal
    if (!small()) {
      const r = hz.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        hzX = -p * hzDist;
        track.style.transform = `translate3d(${hzX}px, 0, 0)`;
        hzBar.style.setProperty('--p', p);
        let best = 0, bd = 1e9;
        trips.forEach((t, i) => {
          const tr = t.getBoundingClientRect();
          const c = tr.left + tr.width / 2 - vw / 2;
          t.querySelector('.trip-img').style.setProperty('--px', `${c * -.09}px`);
          if (Math.abs(c) < bd) { bd = Math.abs(c); best = i; }
        });
        hzN.textContent = `0${best + 1}`;
      }
    }

    // 4. carte
    const mr2 = map.getBoundingClientRect();
    if (mr2.top < vh && mr2.bottom > 0) mapUpdate(secP(map));

    // 5. une journée
    const dr = day.getBoundingClientRect();
    if (dr.top < vh && dr.bottom > 0) {
      const p = secP(day);
      dayImgs.forEach((im, k) => {
        if (k === 0) { im.style.setProperty('--z', 1.12 - p * .08); return; }
        const a = k / 4 - .06, rv = ease(clamp((p - a) / .14));
        im.style.setProperty('--c', `${(1 - rv) * 100}%`);
        im.style.setProperty('--z', 1.18 - rv * .1 - clamp((p - a) / (1 - a)) * .04);
      });
      const m = Math.round(minutesAt(p));
      const h = Math.floor(m / 60) % 24, mi = m % 60;
      cH.textContent = String(h).padStart(2, '0'); cM.textContent = String(mi).padStart(2, '0');
      const phase = clamp(Math.floor(p * 4 + .15), 0, 3);
      caps.forEach((c, i) => c.classList.toggle('on', i === phase));
      // le soleil (6 h → 19 h) puis la lune
      const isMoon = m >= 1140;
      const f = isMoon ? clamp((m - 1140) / 300) : clamp((m - 330) / (1140 - 330));
      sunDot.setAttribute('cx', 100 - 90 * Math.cos(Math.PI * f));
      sunDot.setAttribute('cy', 100 - 90 * Math.sin(Math.PI * f));
      sun.classList.toggle('moon', isMoon);
    }

    // 6. karibu
    const kr = karibu.getBoundingClientRect();
    if (kr.top < vh && kr.bottom > 0) {
      const p = clamp((vh - kr.top) / (kr.height + vh));
      cols.forEach(c => { c.style.transform = `translate3d(0, ${(p - .5) * +c.dataset.dir * 22}%, 0)`; });
      kLetters.forEach((s, i) => s.style.setProperty('--f', ease(clamp((p - .6 - i * .03) / .22))));
    }

    // 7. départs : chaque ligne s'éclaire à son tour
    deps.forEach(d => { const r = d.getBoundingClientRect(); d.style.setProperty('--o', (.16 + .84 * clamp((vh * .92 - r.top) / (vh * .3))).toFixed(3)); });

    // 8. contact : le rideau monte, son bord arrondi s'aplatit
    const cr = contact.getBoundingClientRect();
    if (cr.top < vh) {
      const p = clamp(1 - cr.top / vh);
      const rr = (1 - out3(p)) * vh * .16;
      contact.style.setProperty('--cr', `50% 50% 0 0 / ${rr}px ${rr}px 0 0`);
      if (p > .35) contact.classList.add('in');
    }
  }

  let last = performance.now();
  addEventListener('scroll', () => { dirty = true; }, { passive: true });
  function loop(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (lenis) lenis.raf(now);
    if (!document.hidden) update(dt || .016);
    requestAnimationFrame(loop);
  }
  measure();
  requestAnimationFrame(loop);

  /* ---------- fenêtre de réservation ---------- */
  const modal = $('#modal'), box = $('.modal-box'), form = $('#bookForm'), done = $('.modal-done');
  let lastFocus = null;
  function openModal(id) {
    lastFocus = document.activeElement;
    form.hidden = false; done.hidden = true; done.classList.remove('in');
    $('.form-err', form).textContent = '';
    form.elements.exp.value = TRIPS.some(t => t.id === id) ? id : '';
    modal.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('open')));
    document.body.classList.add('locked'); if (lenis) lenis.stop();
    setTimeout(() => form.elements.nom.focus({ preventScroll: true }), 500);
  }
  function closeModal() {
    modal.classList.remove('open');
    document.body.classList.remove('locked'); if (lenis) lenis.start();
    setTimeout(() => { modal.hidden = true; }, 700);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); if (menu.classList.contains('open')) setMenu(false); openModal(o.dataset.open); return; }
    if (e.target.closest('[data-close]')) closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false);
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.trip, .dep')) { e.preventDefault(); openModal(e.target.dataset.open); }
    if (modal.hidden) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab') {
      const f = $$('button, input, select, a[href]', box).filter(el => el.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });
  const telOk = v => /^[@+\d][\w\s().-]{5,}$/.test(v.trim()) || /^\S+@\S+\.\S+$/.test(v.trim());
  form.addEventListener('submit', e => {
    e.preventDefault();
    const el = form.elements, err = $('.form-err', form);
    [el.nom, el.tel].forEach(i => i.classList.remove('bad'));
    if (!el.nom.value.trim()) { el.nom.classList.add('bad'); err.textContent = 'Indiquez votre prénom.'; el.nom.focus(); return; }
    if (!telOk(el.tel.value)) { el.tel.classList.add('bad'); err.textContent = 'Indiquez un numéro de téléphone ou un compte WhatsApp.'; el.tel.focus(); return; }
    if (!el.ok.checked) { err.textContent = 'Cochez la case pour que nous puissions vous recontacter.'; el.ok.focus(); return; }
    err.textContent = '';
    const t = TRIPS.find(x => x.id === el.exp.value);
    $('.done-txt').textContent = `Merci ${el.nom.value.trim()}. Un expert vous appelle au ${el.tel.value.trim()} avec un premier itinéraire${t ? ` pour « ${t.n} »` : ''}.`;
    form.hidden = true; done.hidden = false;
    requestAnimationFrame(() => done.classList.add('in'));
    form.reset(); el.nb.value = '2';
    $('button', done).focus({ preventScroll: true });
  });
  const ask = $('#ask');
  ask.addEventListener('submit', e => {
    e.preventDefault();
    const t = ask.elements.tel, ok = $('.ask-ok');
    t.classList.toggle('bad', !telOk(t.value));
    if (!telOk(t.value)) { ok.textContent = 'Laissez un téléphone ou un e-mail pour que nous puissions répondre.'; t.focus(); return; }
    ok.textContent = 'Asante ! Un expert vous répond sous 24 heures.';
    ask.reset();
  });
})();
