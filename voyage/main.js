/* Ndoto · expéditions safari — animations et interactions */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const small = () => innerWidth <= 900;

  /* ---------- données ---------- */
  const TRIPS = [
    { id: 'migration', n: 'La Grande Migration', title: 'La Grande<br>Migration', where: 'Kenya · Tanzanie', pays: ['Kenya', 'Tanzanie'], type: 'safari', saison: 3, prix: 6900, days: 10, img: 'troupeau',
      info: 'Kenya et Tanzanie, 10 jours. Amboseli, Masai Mara, Serengeti et le cratère du Ngorongoro. La traversée de la rivière Mara : de juillet à octobre.',
      date: '14 → 23 août 2027', stay: 'lodges et tentes', move: '4x4 et vol intérieur', food: 'pension complète' },
    { id: 'kili', n: 'Sur le toit de l\'Afrique', title: 'Sur le toit<br>de l\'Afrique', where: 'Tanzanie · Kilimandjaro', pays: ['Tanzanie'], type: 'trek', saison: 1, prix: 4800, days: 9, img: 'kili-trek',
      info: 'Tanzanie, 9 jours. Montée du Kilimandjaro par la voie Machame, avec des porteurs et des guides de montagne. Meilleure période : janvier à mars.',
      date: '8 → 16 février 2027', stay: 'refuges et bivouacs', move: 'à pied', food: 'pension complète' },
    { id: 'dunes', n: 'Dunes et étoiles', title: 'Dunes<br>et étoiles', where: 'Namibie', pays: ['Namibie'], type: 'desert', saison: 2, prix: 5400, days: 9, img: 'dunes',
      info: 'Namibie, 9 jours. Lever du soleil sur les dunes de Sossusvlei, l\'argile blanche de Deadvlei et un safari à Etosha. Meilleure période : mai à octobre.',
      date: '22 → 30 mai 2027', stay: 'camp du désert', move: '4x4', food: 'pension complète' },
    { id: 'rhinos', n: 'La piste des rhinocéros', title: 'La piste des<br>rhinocéros', where: 'Afrique du Sud', pays: ['Afrique du Sud'], type: 'safari', saison: 2, prix: 5900, days: 8, img: 'rhinos',
      info: 'Afrique du Sud, 8 jours. Marches avec des pisteurs dans une réserve privée près du parc Kruger, à la rencontre des rhinocéros. Toute l\'année.',
      date: '10 → 17 juin 2027', stay: 'lodge', move: '4x4 ouvert', food: 'pension complète' },
    { id: 'ocean', n: 'Safari et océan', title: 'Safari<br>et océan', where: 'Tanzanie · Zanzibar', pays: ['Tanzanie', 'Zanzibar'], type: 'plage', saison: 4, prix: 7600, days: 12, img: 'zanzibar',
      info: 'Tanzanie et Zanzibar, 12 jours. Une semaine dans le Serengeti, puis le sable blanc, l\'océan turquoise et un boutre à voile.',
      date: '3 → 14 novembre 2027', stay: 'lodge et hôtel', move: '4x4 et vol', food: 'demi-pension' },
    { id: 'lumieres', n: 'Lumières d\'Amboseli', title: 'Lumières<br>d\'Amboseli', where: 'Kenya', pays: ['Kenya'], type: 'safari', saison: 1, prix: 6200, days: 8, img: 'elephants-rose',
      info: 'Kenya, 8 jours. Un safari photo avec un photographe : les éléphants au pied du Kilimandjaro, à l\'aube et au crépuscule.',
      date: '18 → 25 janvier 2027', stay: 'camp de tentes', move: '4x4 photo', food: 'pension complète' },
  ];
  const fmt = n => n.toLocaleString('fr-FR').replace(/ | /g, ' ');
  const arrow = '<svg viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

  /* liste sombre */
  const list = $('#expList');
  list.innerHTML = TRIPS.slice(0, 5).map((t, i) => `
    <li class="exp-row reveal" tabindex="0" data-id="${t.id}" role="button" aria-label="Demander l'expédition ${t.n}">
      <div class="exp-name"><sup>0${i + 1}</sup><h3>${t.title}</h3></div>
      <p class="exp-info">${t.info}<b>dès ${fmt(t.prix)} €</b></p>
      <span class="exp-go" aria-hidden="true">${arrow}</span>
      <div class="exp-thumb"><img src="img/${t.img}.webp" alt="" loading="lazy"></div>
    </li>`).join('');

  /* cartes des départs */
  const grid = $('#depGrid');
  grid.innerHTML = TRIPS.map(t => `
    <article class="dep" data-id="${t.id}">
      <h3>${t.n}</h3><p class="dep-where">${t.where}</p>
      <div class="dep-img"><img src="img/${t.img}.webp" alt="${t.n}" loading="lazy"><span>dès ${fmt(t.prix)} € · 8 voyageurs au plus · ${t.date}</span></div>
      <dl><div><dt>Logement</dt><dd>${t.stay}</dd></div><div><dt>Transport</dt><dd>${t.move}</dd></div><div><dt>Repas</dt><dd>${t.food}</dd></div></dl>
      <button class="btn-dark" data-open="${t.id}">Réserver une place</button>
    </article>`).join('');

  $$('.exp-select').forEach(s => s.insertAdjacentHTML('beforeend', TRIPS.map(t => `<option value="${t.id}">${t.n}</option>`).join('')));

  /* ---------- filtres ---------- */
  const filters = $('#filters');
  function applyFilter(src) {
    const f = Object.fromEntries(new FormData(src));
    let shown = 0;
    $$('.dep', grid).forEach(card => {
      const t = TRIPS.find(x => x.id === card.dataset.id);
      let ok = true;
      if (f.pays && !t.pays.includes(f.pays)) ok = false;
      if (f.voyage && t.type !== f.voyage) ok = false;
      if (f.saison && t.saison !== +f.saison) ok = false;
      if (f.budget) { const [a, b] = f.budget.split('-').map(Number); if (t.prix < a || t.prix >= b) ok = false; }
      card.classList.toggle('hide', !ok);
      card.classList.remove('pop');
      if (ok) { card.style.setProperty('--i', shown++); void card.offsetWidth; card.classList.add('pop'); }
    });
    $('#depEmpty').hidden = shown > 0;
  }
  filters.addEventListener('submit', e => { e.preventDefault(); applyFilter(filters); });
  $('#depReset').addEventListener('click', () => { filters.reset(); applyFilter(filters); });
  $('#search').addEventListener('submit', e => {
    e.preventDefault();
    for (const el of e.target.elements) if (el.name && filters.elements[el.name]) filters.elements[el.name].value = el.value;
    applyFilter(filters);
    scrollToEl($('#departs'));
  });

  /* ---------- défilement doux (ordinateur seulement) ---------- */
  let lenis = null;
  if (!reduce && fine && !small() && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  }
  function scrollToEl(el) {
    if (lenis) lenis.scrollTo(el, { offset: -20, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const el = id === '#top' ? document.body : $(id);
    if (!el) return;
    e.preventDefault();
    if (id === '#top') { lenis ? lenis.scrollTo(0, { duration: 1.4 }) : scrollTo({ top: 0, behavior: 'smooth' }); }
    else scrollToEl(el);
  });

  /* ---------- découpe des titres en mots ---------- */
  $$('.split').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
            w.append(s); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  });
  $$('.hero-word span').forEach((s, i) => s.style.setProperty('--i', i));
  $$('.camp-list .reveal').forEach((el, i) => el.style.setProperty('--d', `${i * 0.08}s`));
  $$('.exp-row').forEach((el, i) => el.style.setProperty('--d', `${i * 0.06}s`));

  /* ---------- apparitions ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('.split, .reveal, .ph, .step').forEach(el => io.observe(el));

  /* ---------- hero : entrée ---------- */
  const heroImg = $('.hero-bg img');
  const start = () => requestAnimationFrame(() => document.documentElement.classList.add('ready'));
  if (heroImg.complete) start(); else { heroImg.addEventListener('load', start); setTimeout(start, 2500); }
  // le mot passe dans un conteneur qu'on déplace au défilement
  const word = $('.hero-word');
  const wrap = document.createElement('span'); wrap.className = 'wrap';
  while (word.firstChild) wrap.append(word.firstChild);
  word.append(wrap);

  /* ---------- éléments suivis au défilement ---------- */
  const heroFrame = $('.hero-frame'), heroBg = $('.hero-bg'), heroFg = $('.hero-fg');
  const progressBar = $('.progress i');
  const mini = $('.mini');
  const trailDot = $('.trail-dot');
  const rules = $$('.rule');
  const rulesBox = $('.rules-cards');
  const statsBg = $('.stats-bg'), afrImg = $('.afr-img'), statsCard = $('.stats-card');
  const camp = $('.camp-card'), clock = $('#campClock'), campLbl = $('#campLbl'), campPill = $('#campPill');
  const tl = $('.timeline'), tlLine = $('.tl-line'), steps = $$('.step');
  const speeds = $$('[data-speed]');
  const darkZones = $$('[data-theme="dark"]');

  // n'animer que ce qui est à l'écran
  const visible = new Set();
  const vio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)), { rootMargin: '20% 0px' });
  [heroFrame, rulesBox, $('.stats'), camp, tl, ...speeds].forEach(el => vio.observe(el));

  let vh = innerHeight;
  addEventListener('resize', () => { vh = innerHeight; dirty = true; });

  // progression d'un élément : 0 quand son haut touche le bas de l'écran, 1 quand son bas touche le haut
  const prog = (r, a = 0, b = 1) => { const p = (vh - r.top) / (vh + r.height); return clamp((p - a) / (b - a)); };

  let counted = false;
  function countUp() {
    if (counted) return; counted = true;
    $$('[data-count]').forEach(el => {
      const end = +el.dataset.count, dec = +(el.dataset.dec || 0);
      if (reduce) return;
      const t0 = performance.now(), dur = 1800;
      const step = now => {
        const k = clamp((now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
        const v = end * e;
        el.textContent = dec ? v.toFixed(dec).replace('.', ',') : fmt(Math.round(v));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  let theme = '';
  let dirty = true, lastY = -1;
  function update() {
    const y = lenis ? lenis.scroll : scrollY;
    if (y === lastY && !dirty) return;
    lastY = y; dirty = false;
    const max = document.documentElement.scrollHeight - vh;
    progressBar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    // fond sombre quand une zone sombre occupe le milieu de l'écran
    let dark = false;
    for (const z of darkZones) { const r = z.getBoundingClientRect(); if (r.top < vh * .5 && r.bottom > vh * .5) { dark = true; break; } }
    const th = dark ? 'dark' : '';
    if (th !== theme) { theme = th; document.body.classList.toggle('dark', dark); }

    mini.classList.toggle('on', y > vh * .9);
    if (reduce) return;

    // hero : l'image s'éloigne doucement, le mot monte et s'efface
    if (visible.has(heroFrame)) {
      const r = heroFrame.getBoundingClientRect();
      const p = clamp(-r.top / r.height);
      const s = 1.02 + p * .06;
      heroBg.style.transform = heroFg.style.transform = `translateY(${p * 18}%) scale(${s})`;
      wrap.style.transform = `translateY(${p * -40}%) scale(${1 - p * .12})`;
      wrap.style.opacity = 1 - p * 1.3;
    }

    // petit point qui part vers la cible
    const tr = trailDot.ownerSVGElement.getBoundingClientRect();
    const tp = clamp((vh * .85 - tr.top) / (vh * .45));
    trailDot.setAttribute('cx', 6 + tp * 134);

    // parallaxe lente
    for (const el of speeds) {
      if (!visible.has(el)) continue;
      const r = el.getBoundingClientRect();
      const c = (r.top + r.height / 2 - vh / 2);
      el.style.transform = `translate3d(0, ${c * +el.dataset.speed}px, 0)`;
    }

    // trois cartes qui se déploient vers le haut, l'une après l'autre
    if (visible.has(rulesBox)) {
      const r = rulesBox.getBoundingClientRect();
      const base = small() ? null : clamp((vh - r.top) / (r.height * 1.05));
      rules.forEach((card, i) => {
        let p;
        if (base === null) { const cr = card.getBoundingClientRect(); p = clamp((vh - cr.top) / (cr.height * .95)); }
        else p = clamp((base - i * .1) / .72);
        const e = 1 - Math.pow(1 - p, 3);
        card.style.setProperty('--c', `${(1 - e) * 58}%`);
        card.style.setProperty('--z', 1.25 - e * .25);
        card.style.setProperty('--o', clamp((p - .6) / .4));
      });
    }

    // chiffres : fond et carte d'Afrique en parallaxe
    if (visible.has($('.stats'))) {
      const r = statsCard.getBoundingClientRect();
      const p = prog(r);
      statsBg.style.transform = `translate3d(0, ${(p - .5) * -14}%, 0)`;
      afrImg.setAttribute('y', -40 - (p - .5) * 180);
      if (p > .25) countUp();
    }

    // camp : du coucher du soleil à la nuit
    if (visible.has(camp)) {
      const r = camp.getBoundingClientRect();
      const p = clamp((vh * .8 - r.top) / (r.height * .95));
      camp.style.setProperty('--n', clamp((p - .35) / .4));
      camp.style.setProperty('--z', 1.12 - p * .1);
      camp.style.setProperty('--p', p);
      const mins = 18 * 60 + 30 + Math.round(p * 195 / 5) * 5;
      clock.textContent = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
      const night = p > .55;
      const lbl = night ? 'nuit sous les étoiles' : p > .3 ? 'dîner au coin du feu' : 'coucher du soleil';
      if (campLbl.textContent !== lbl) campLbl.textContent = lbl;
      const pill = night ? 'Au camp, la Voie lactée se lève' : 'Au camp, le soleil se couche';
      if (campPill.textContent !== pill) campPill.textContent = pill;
    }

    // déroulé : la ligne se dessine, les points s'allument
    if (visible.has(tl)) {
      const r = tl.getBoundingClientRect();
      const p = clamp((vh * .6 - r.top) / r.height);
      tlLine.style.setProperty('--p', p);
      const lineY = r.top + p * r.height;
      steps.forEach(s => { const d = s.querySelector('.tl-dot').getBoundingClientRect(); s.classList.toggle('on', d.top + 6 <= lineY); });
    }
  }

  /* ---------- image qui suit la souris (liste des expéditions) ---------- */
  const float = $('.float'), floatIn = $('.float-in');
  const imgs = {};
  TRIPS.slice(0, 5).forEach(t => { const im = new Image(); im.src = `img/${t.img}.webp`; im.alt = ''; imgs[t.id] = im; floatIn.append(im); });
  let mx = 0, my = 0, fx = 0, fy = 0, rot = 0, floatOn = false;
  if (fine && !reduce) {
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    list.addEventListener('pointerover', e => {
      const row = e.target.closest('.exp-row'); if (!row) return;
      Object.values(imgs).forEach(im => im.classList.remove('cur'));
      imgs[row.dataset.id].classList.add('cur');
      if (!floatOn) { fx = mx; fy = my; }
      floatOn = true; float.classList.add('on');
    });
    list.addEventListener('pointerleave', () => { floatOn = false; float.classList.remove('on'); });
  }
  function moveFloat(dt) {
    if (!floatOn && !float.classList.contains('on')) return;
    const k = 1 - Math.pow(.001, dt * .6);
    const px = fx; fx = lerp(fx, mx, k); fy = lerp(fy, my, k);
    rot = lerp(rot, clamp((fx - px) * .5, -10, 10), .15);
    const w = float.offsetWidth, h = float.offsetHeight;
    float.style.transform = `translate3d(${fx - w * .5}px, ${fy - h * .55}px, 0) rotate(${rot}deg)`;
  }

  /* ---------- boucle ---------- */
  let last = performance.now();
  addEventListener('scroll', () => { dirty = true; }, { passive: true });
  function loop(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (lenis) lenis.raf(now);
    if (!document.hidden) { update(); moveFloat(dt); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- fenêtre de réservation ---------- */
  const modal = $('#modal'), box = $('.modal-box'), form = $('#bookForm'), done = $('.modal-done');
  let lastFocus = null;
  function openModal(id) {
    lastFocus = document.activeElement;
    form.hidden = false; done.hidden = true; done.classList.remove('in');
    $('.form-err', form).textContent = '';
    if (id && TRIPS.some(t => t.id === id)) form.elements.exp.value = id;
    modal.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('open')));
    document.body.classList.add('locked'); if (lenis) lenis.stop();
    setTimeout(() => form.elements.nom.focus({ preventScroll: true }), 350);
  }
  function closeModal() {
    modal.classList.remove('open');
    document.body.classList.remove('locked'); if (lenis) lenis.start();
    setTimeout(() => { modal.hidden = true; }, 500);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); openModal(o.dataset.open); return; }
    if (e.target.closest('[data-close]')) closeModal();
  });
  list.addEventListener('click', e => { const r = e.target.closest('.exp-row'); if (r) openModal(r.dataset.id); });
  list.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('exp-row')) { e.preventDefault(); openModal(e.target.dataset.id); } });
  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab') { // garder le focus dans la fenêtre
      const f = $$('button, input, select, textarea, a[href]', box).filter(el => el.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });
  const telOk = v => /^[@+\d][\w\s().-]{5,}$/.test(v.trim());
  form.addEventListener('submit', e => {
    e.preventDefault();
    const el = form.elements, err = $('.form-err', form);
    [el.nom, el.tel].forEach(i => i.classList.remove('bad'));
    if (!el.nom.value.trim()) { el.nom.classList.add('bad'); err.textContent = 'Indiquez votre prénom.'; el.nom.focus(); return; }
    if (!telOk(el.tel.value)) { el.tel.classList.add('bad'); err.textContent = 'Indiquez un numéro de téléphone ou un compte WhatsApp.'; el.tel.focus(); return; }
    if (!el.ok.checked) { err.textContent = 'Cochez la case pour que nous puissions vous recontacter.'; el.ok.focus(); return; }
    err.textContent = '';
    const name = el.nom.value.trim(), tel = el.tel.value.trim();
    const t = TRIPS.find(x => x.id === el.exp.value);
    $('.done-txt').textContent = `Merci ${name}. Un expert vous appelle au ${tel} et vous envoie un premier itinéraire${t ? ` pour « ${t.n} »` : ''}.`;
    form.hidden = true; done.hidden = false;
    requestAnimationFrame(() => done.classList.add('in'));
    form.reset(); el.nb.value = '2';
    $('button', done).focus({ preventScroll: true });
  });

  /* formulaire du pied de page */
  const ff = $('#footForm');
  ff.addEventListener('submit', e => {
    e.preventDefault();
    const el = ff.elements, ok = $('.foot-ok', ff);
    el.nom.classList.toggle('bad', !el.nom.value.trim());
    el.tel.classList.toggle('bad', !telOk(el.tel.value));
    if (!el.nom.value.trim() || !telOk(el.tel.value)) { ok.textContent = 'Indiquez votre prénom et un numéro de téléphone.'; return; }
    ok.textContent = `Merci ${el.nom.value.trim()}, un expert vous rappelle très vite.`;
    ff.reset();
  });
})();
