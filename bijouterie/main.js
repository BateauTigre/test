/* Grenat — animations de la page (la bague 3D est dans ring.js) */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = window.gsap && window.ScrollTrigger;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* Défilement adouci : ordinateur seulement */
  let lenis = null;
  if (hasGsap && fine && !reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = id === '#' ? document.body : document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === '#' ? 0 : el, { duration: 1.6 });
    else (id === '#' ? window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }) : el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }));
  }));

  /* Découpage en lettres / en mots */
  document.querySelectorAll('[data-letters]').forEach(el => {
    el.innerHTML = [...el.textContent].map(c => `<span class="ch">${c}</span>`).join('');
  });
  document.querySelectorAll('[data-words]').forEach(el => {
    const out = [];
    el.childNodes.forEach(n => {
      const wrap = n.nodeType === 3 ? null : n.cloneNode(false);
      const words = n.textContent.split(/(\s+)/).map(w => /\s+/.test(w) || !w ? w : `<span class="w">${w}</span>`).join('');
      if (wrap) { wrap.innerHTML = words; out.push(wrap.outerHTML); } else out.push(words);
    });
    el.innerHTML = out.join('');
  });

  /* Curseur : point simple */
  const cur = document.querySelector('.cursor');
  if (fine && !reduce) {
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => { cx += (x - cx) * .25; cy += (y - cy) * .25; cur.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); };
    loop();
    /* boutons aimantés */
    document.querySelectorAll('[data-magnet]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)'; b.style.transform = ''; setTimeout(() => b.style.transition = '', 600); });
    });
  } else cur.remove();

  /* En-tête : se cache en descendant, revient en remontant */
  const top = document.querySelector('.top');
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY;
    top.classList.toggle('is-hidden', y > lastY && y > innerHeight * .6);
    top.classList.toggle('is-solid', y > 40);
    lastY = y;
  }, { passive: true });

  /* Carrousel des créations */
  const deck = document.querySelector('.deck');
  const cards = [...deck.querySelectorAll('.card')];
  const count = document.querySelector('.deck-count .cur');
  let active = 2;
  const n = cards.length;
  function layout() {
    const w = cards[0].offsetWidth;
    const narrow = innerWidth < 700;
    cards.forEach((c, i) => {
      let d = i - active;
      if (d > n / 2) d -= n; if (d < -n / 2) d += n;
      const a = Math.abs(d);
      const x = d * w * (narrow ? .72 : .92);
      const z = -a * (narrow ? 160 : 120);
      const ry = -d * 14;
      const s = a === 0 ? 1.12 : 1 - a * .06;
      c.style.transform = `translate(-50%,-50%) translate3d(${x}px,${a * 10}px,${z}px) rotateY(${ry}deg) scale(${s})`;
      c.style.zIndex = 10 - a;
      c.style.opacity = a > 2 ? 0 : 1;
      c.style.filter = a === 0 ? 'none' : `brightness(${1 - a * .18})`;
      c.classList.toggle('is-on', a === 0);
      c.setAttribute('aria-hidden', a === 0 ? 'false' : 'true');
    });
    count.textContent = String(active + 1).padStart(2, '0');
  }
  const go = k => { active = (active + k + n) % n; layout(); };
  document.querySelector('.prev').onclick = () => go(-1);
  document.querySelector('.next').onclick = () => go(1);
  deck.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  cards.forEach((c, i) => c.addEventListener('click', () => { if (!moved && i !== active) { active = i; layout(); } }));
  let sx = null, moved = false;
  deck.addEventListener('pointerdown', e => { sx = e.clientX; moved = false; });
  addEventListener('pointerup', e => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) { moved = true; go(dx < 0 ? 1 : -1); setTimeout(() => moved = false, 50); }
  });
  layout();
  addEventListener('resize', layout);

  /* Cadran de l'atelier : construit en SVG */
  const svg = document.querySelector('.dial');
  const NS = 'http://www.w3.org/2000/svg';
  const C = { x: 60, y: 500 }, R = 290, R0 = 308, R1 = 660;
  const steps = [
    { name: 'Polissage', img: 'img/polissage.webp', w: 820, h: 482 },
    { name: 'Sertissage', img: 'img/sertissage.webp', w: 820, h: 800 },
    { name: 'Contrôle', img: 'img/controle.webp', w: 820, h: 709 },
    { name: 'Écrin', img: 'img/ecrin.webp', w: 820, h: 574 },
  ];
  const span = 37, gap = 2.2, start = -(steps.length * span + (steps.length - 1) * gap) / 2;
  const rad = a => a * Math.PI / 180;
  const pt = (r, a) => [C.x + r * Math.cos(rad(a)), C.y + r * Math.sin(rad(a))];
  const mid = i => start + i * (span + gap) + span / 2;
  let html = `<defs>
    <radialGradient id="dg" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#7a281e"/><stop offset="1" stop-color="#3a0f0d"/></radialGradient>
    <linearGradient id="hand" x1="0" x2="1"><stop offset="0" stop-color="#b98a4e"/><stop offset=".5" stop-color="#f4d9a4"/><stop offset="1" stop-color="#c99a5c"/></linearGradient>
    <radialGradient id="pave" cx="35%" cy="35%"><stop offset="0" stop-color="#fff7e6"/><stop offset=".45" stop-color="#e2b877"/><stop offset="1" stop-color="#7d5426"/></radialGradient>
    <pattern id="sparkle" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.6" fill="#fff6dd" opacity=".55"/></pattern>`;
  steps.forEach((s, i) => {
    const a0 = start + i * (span + gap), a1 = a0 + span;
    const [x0, y0] = pt(R0, a0), [x1, y1] = pt(R1, a0), [x2, y2] = pt(R1, a1), [x3, y3] = pt(R0, a1);
    s.d = `M${x0},${y0} L${x1},${y1} A${R1},${R1} 0 0 1 ${x2},${y2} L${x3},${y3} A${R0},${R0} 0 0 0 ${x0},${y0}Z`;
    html += `<clipPath id="w${i}"><path d="${s.d}"/></clipPath>`;
  });
  html += `</defs>`;
  steps.forEach((s, i) => {
    /* image cadrée sur le milieu du quartier */
    const [mx, my] = pt((R0 + R1) / 2 + 20, mid(i));
    const size = 470, ratio = s.h / s.w;
    const W = ratio < 1 ? size / ratio : size, H = ratio < 1 ? size : size * ratio;
    html += `<g class="wedge" data-i="${i}"><g clip-path="url(#w${i})"><image href="${s.img}" x="${mx - W / 2}" y="${my - H / 2}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/></g>
      <path d="${s.d}" fill="none" stroke="rgba(232,149,107,.45)" stroke-width="1.5"/></g>`;
  });
  html += `<circle cx="${C.x}" cy="${C.y}" r="${R + 10}" fill="none" stroke="rgba(226,184,119,.35)" stroke-width="2"/>
    <circle cx="${C.x}" cy="${C.y}" r="${R}" fill="url(#dg)"/>`;
  for (let a = -90; a <= 90; a += 6) {
    const [ax, ay] = pt(R - 16, a), [bx, by] = pt(R - (a % 30 === 0 ? 34 : 24), a);
    html += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="rgba(243,230,218,${a % 30 === 0 ? .45 : .18})" stroke-width="${a % 30 === 0 ? 2 : 1}"/>`;
  }
  steps.forEach((s, i) => {
    const a = mid(i), [lx, ly] = pt(R - 66, a);
    html += `<text class="lab" data-i="${i}" x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${a + 90} ${lx} ${ly})">${s.name}</text>`;
  });
  html += `<g class="hand" style="transform-origin:${C.x}px ${C.y}px">
      <path d="M${C.x - 40},${C.y} L${C.x + 60},${C.y - 5} L${C.x + 215},${C.y - 1.4} L${C.x + 217},${C.y + 1.4} L${C.x + 60},${C.y + 5}Z" fill="url(#hand)"/>
      <circle cx="${C.x + 66}" cy="${C.y}" r="11" fill="none" stroke="url(#hand)" stroke-width="3"/>
    </g>
    <circle cx="${C.x}" cy="${C.y}" r="34" fill="url(#pave)"/><circle cx="${C.x}" cy="${C.y}" r="34" fill="url(#sparkle)"/>`;
  svg.innerHTML = html;
  const fitDial = () => svg.setAttribute('viewBox', innerWidth <= 900 ? '0 150 740 700' : '0 -170 740 1340');
  fitDial(); addEventListener('resize', fitDial);
  const hand = svg.querySelector('.hand');
  const wedges = [...svg.querySelectorAll('.wedge')];
  const labs = [...svg.querySelectorAll('.lab')];
  const stepEls = [...document.querySelectorAll('.step')];
  let cur_i = -1;
  function setStep(p) {
    const f = Math.min(steps.length - 1, Math.max(0, p * (steps.length - .4) - .3));
    hand.style.transform = `rotate(${mid(0) + f * (span + gap)}deg)`;
    const i = Math.round(f);
    if (i === cur_i) return;
    cur_i = i;
    wedges.forEach((w, k) => w.classList.toggle('dim', k !== i));
    labs.forEach((l, k) => l.classList.toggle('on', k === i));
    stepEls.forEach((s, k) => s.classList.toggle('is-on', k === i));
  }
  setStep(0);

  if (!hasGsap || reduce) {
    document.querySelectorAll('[data-words] .w').forEach(w => w.style.opacity = 1);
    /* sans animation : le cadran suit quand même la position */
    const at = document.querySelector('.atelier');
    addEventListener('scroll', () => {
      const r = at.getBoundingClientRect();
      setStep(Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))));
    }, { passive: true });
    return;
  }

  /* --- Animations liées au défilement --- */

  /* Arrivée de l'accueil */
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro.from('.word-1 .ch', { yPercent: 105, opacity: 0, duration: 1.4, stagger: .05 }, .15)
    .from('.word-2 .ch', { yPercent: 105, opacity: 0, duration: 1.4, stagger: .045 }, .35)
    .from('.reveal', { opacity: 0, y: 18, duration: 1.2, stagger: .08 }, .8)
    .from('.top', { opacity: 0, y: -14, duration: 1 }, .6);

  /* L'accueil s'écarte en sortant : les deux mots glissent chacun de son côté */
  gsap.to('.word-1', { xPercent: -14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.word-2', { xPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.ring-stage', { yPercent: 18, scale: .86, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* Manifeste : mot par mot */
  gsap.to('.manifest-text .w', { opacity: 1, stagger: .06, ease: 'none',
    scrollTrigger: { trigger: '.manifest-text', start: 'top 82%', end: 'bottom 45%', scrub: true } });

  /* Titres qui montent */
  gsap.utils.toArray('.h2, .label, .side').forEach(el => gsap.from(el, { y: 40, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));

  /* Créations : le cadre s'ouvre, les cartes se déploient en éventail depuis le centre */
  gsap.from('.frame', { clipPath: 'inset(8% 6% 8% 6% round 28px)', ease: 'none', scrollTrigger: { trigger: '.frame', start: 'top 95%', end: 'top 35%', scrub: true } });
  gsap.from('.frame-title', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.frame', start: 'top 70%' } });
  ScrollTrigger.create({ trigger: '.deck', start: 'top 80%', once: true, onEnter: () => {
    cards.forEach(c => { c.style.transition = 'none'; c.style.transform = 'translate(-50%,-40%) scale(.7)'; c.style.opacity = 0; });
    requestAnimationFrame(() => requestAnimationFrame(() => { cards.forEach((c, i) => { c.style.transition = ''; c.style.transitionDelay = `${Math.abs(i - active) * .08}s`; }); layout(); setTimeout(() => cards.forEach(c => c.style.transitionDelay = ''), 1400); }));
  } });

  /* Atelier : l'aiguille suit le défilement */
  ScrollTrigger.create({ trigger: '.atelier', start: 'top top', end: 'bottom bottom', onUpdate: s => setStep(s.progress) });
  gsap.from('.dial', { rotate: -25, opacity: 0, transformOrigin: '8% 50%', ease: 'none', scrollTrigger: { trigger: '.atelier', start: 'top 90%', end: 'top 10%', scrub: true } });

  /* Sur mesure : la carte s'agrandit, la photo glisse lentement */
  gsap.fromTo('.mesure-card', { scale: .86, borderRadius: 40 }, { scale: 1, borderRadius: 22, ease: 'none', scrollTrigger: { trigger: '.mesure', start: 'top 85%', end: 'center 55%', scrub: true } });
  gsap.fromTo('.mesure-img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.mesure', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.mesure-bg', { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.mesure', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.mesure-copy > *, .mini', { y: 30, opacity: 0, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.mesure-card', start: 'top 60%' } });

  /* Rendez-vous */
  gsap.from('.facts li, .rdv-form > *', { y: 24, opacity: 0, duration: 1, stagger: .06, ease: 'expo.out', scrollTrigger: { trigger: '.rdv', start: 'top 70%' } });

  /* Pied de page : les lettres montent une à une */
  gsap.from('.foot-word .ch', { yPercent: 100, opacity: 0, stagger: .06, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.foot', start: 'top 85%' } });

  /* Couleur de la page : fondu quand une section passe le milieu de l'écran */
  const tones = [['.hero', '#4A1513'], ['.manifest', '#4A1513'], ['.creations', '#3A100E'], ['.atelier', '#4A1513'], ['.rdv', '#3A100E']];
  tones.forEach(([sel, col], k) => ScrollTrigger.create({ trigger: sel, start: 'top 50%', end: 'bottom 50%',
    onToggle: s => { if (s.isActive) document.body.style.backgroundColor = col; } }));

  addEventListener('load', () => ScrollTrigger.refresh());
})();

/* Formulaire : démonstration, rien n'est envoyé */
document.querySelector('.rdv-form').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, msg = f.querySelector('.form-msg');
  let ok = true;
  f.querySelectorAll('input[required]').forEach(i => { const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)); i.classList.toggle('err', bad); if (bad) ok = false; });
  msg.textContent = ok ? 'Merci, nous vous rappelons sous 48 h. (Site de démonstration : rien n\'a été envoyé.)' : 'Il manque votre nom ou une adresse e-mail valide.';
});
