(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = () => innerWidth <= 700;

  // Découpe en lettres / mots
  document.querySelectorAll('[data-split]').forEach(el => {
    el.setAttribute('aria-label', el.textContent);
    // lettre par lettre, mais chaque mot reste entier en fin de ligne
    el.innerHTML = el.textContent.split(' ').map(w => `<span class="wd" aria-hidden="true">${[...w].map(c => `<span class="ch">${c}</span>`).join('')}</span>`).join(' ');
  });
  document.querySelectorAll('[data-words]').forEach(el => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.append(' ');
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; frag.append(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) { n.classList.add('w'); }
      });
    };
    walk(el);
  });

  // En-tête et curseur clairs sur fond foncé ; l'en-tête se cache en descendant
  const top = document.querySelector('.top');
  const stage = document.querySelector('.stage');
  const dots = [...document.querySelectorAll('.dots i')];
  const story = document.querySelector('.story');
  let lastY = scrollY;
  const tone = () => {
    const hit = document.elementsFromPoint(innerWidth / 2, 36).find(e => !top.contains(e) && !e.classList.contains('cursor') && !e.classList.contains('film'));
    const film = document.body.classList.contains('film-dark');
    const dark = !!(hit && (hit.closest('.comptoir') || (film && hit.closest('.story'))));
    top.classList.toggle('dark', dark);
    const mid = document.elementsFromPoint(innerWidth / 2, innerHeight / 2).find(e => !e.classList.contains('cursor') && !e.classList.contains('film') && !stage.contains(e));
    const midDark = !!(mid && (mid.closest('.comptoir') || (film && mid.closest('.story'))));
    document.body.classList.toggle('on-dark', midDark);
    stage.classList.toggle('dark', midDark);
    // page du récit en cours : points à droite
    const p = -story.getBoundingClientRect().top / innerHeight;
    const i = Math.max(0, Math.min(3, Math.round(p)));
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    stage.classList.toggle('past-hero', p > .15);
    const y = scrollY;
    if (Math.abs(y - lastY) > 4) { top.classList.toggle('hide', y > lastY && y > 140); lastY = y; }
  };

  if (typeof gsap === 'undefined' || reduce) {
    addEventListener('scroll', tone, { passive: true }); tone();
    document.querySelectorAll('.manifest .w').forEach(w => w.style.opacity = 1);
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  // Défilement adouci : ordinateur seulement
  let lenis = null;
  if (fine && !mobile() && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(500, 33);
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const t = id.length < 2 ? 0 : document.querySelector(id);
    if (t === null) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { duration: 1.6 });
    else scrollTo({ top: t === 0 ? 0 : t.getBoundingClientRect().top + scrollY, behavior: 'smooth' });
  }));
  gsap.ticker.add(tone);

  // Curseur point + boutons aimantés
  if (fine) {
    const cur = document.querySelector('.cursor');
    const xTo = gsap.quickTo(cur, 'x', { duration: .25, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: .25, ease: 'power3' });
    addEventListener('pointermove', e => { document.body.classList.add('has-cursor'); xTo(e.clientX); yTo(e.clientY); }, { passive: true });
    document.querySelectorAll('[data-magnet]').forEach(b => {
      const bx = gsap.quickTo(b, 'x', { duration: .6, ease: 'elastic.out(1,.5)' });
      const by = gsap.quickTo(b, 'y', { duration: .6, ease: 'elastic.out(1,.5)' });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * .3); by((e.clientY - r.top - r.height / 2) * .35); });
      b.addEventListener('pointerleave', () => { bx(0); by(0); gsap.to(cur, { scale: 1, duration: .3 }); });
      b.addEventListener('pointerenter', () => gsap.to(cur, { scale: 3.4, duration: .3 }));
    });
  }

  // Arrivée : le titre monte ligne par ligne
  const s1 = document.querySelector('.s-creme');
  gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .15 })
    .from(s1.querySelectorAll('.big .ln>span'), { yPercent: 140, duration: 1.4, stagger: .1 }, .2)
    .from(s1.querySelectorAll('.label, .step-p, .pill, .hero-note'), { y: 22, opacity: 0, duration: 1.1, stagger: .07 }, .55)
    .from('.top > *, .dots, .scroll-hint', { y: -14, opacity: 0, duration: 1, stagger: .06 }, .7);

  // Pages suivantes du récit : le titre se révèle quand la page monte
  gsap.utils.toArray('.step:not(.s-creme)').forEach(step => {
    const lines = step.querySelectorAll('.big .ln>span');
    const rest = step.querySelectorAll('.label, .step-p, .pill');
    const final = step.classList.contains('s-brun');
    gsap.timeline({ scrollTrigger: { trigger: step, start: final ? 'top 35%' : 'top 70%', end: final ? 'top -5%' : 'top 15%', scrub: .9 } })
      .from(lines, { yPercent: 140, stagger: .15, ease: 'power3.out', duration: 1 }, 0)
      .from(rest, { y: 30, opacity: 0, stagger: .1, ease: 'power2.out', duration: .8 }, .3);
  });
  // le texte de chaque page s'en va doucement vers le haut
  gsap.utils.toArray('.step:not(.s-brun) .step-txt').forEach(t => {
    gsap.to(t, { yPercent: -18, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: t.parentElement, start: mobile() ? 'bottom 100%' : 'bottom 75%', end: mobile() ? 'bottom 84%' : 'bottom 25%', scrub: true } });
  });

  // petites lignes du bas de la première page : elles s'effacent dès qu'on défile
  gsap.to('.hero-info, .hero-note', { opacity: 0, y: -20, ease: 'none',
    scrollTrigger: { trigger: '.story', start: 'top top', end: '+=' + innerHeight * 0.25, scrub: true } });

  // Rideaux au bord arrondi qui s'aplatit
  document.querySelectorAll('.curtain').forEach(c => {
    gsap.fromTo(c, { borderRadius: '50% 50% 0 0 / 100% 100% 0 0', scaleY: 1 },
      { borderRadius: '50% 50% 0 0 / 0% 0% 0 0', scaleY: .15, transformOrigin: '50% 100%', ease: 'none',
        scrollTrigger: { trigger: c.parentElement, start: 'top bottom', end: 'top 25%', scrub: true } });
  });

  // Titre « Trouvez votre tasse. » : lettres qui montent
  gsap.from('.cafes .title .ch', { yPercent: 100, opacity: 0, rotate: 8, stagger: .025, ease: 'power3.out',
    scrollTrigger: { trigger: '.cafes .title', start: 'top 88%', end: 'top 45%', scrub: .8 } });
  gsap.from('.cafes .sec-p, .cafes .sec-head .label', { y: 30, opacity: 0, stagger: .1,
    scrollTrigger: { trigger: '.cafes .sec-head', start: 'top 80%', end: 'top 45%', scrub: .8 } });

  // Cartes : elles montent l'une après l'autre en s'ouvrant
  const cards = gsap.utils.toArray('.card');
  cards.forEach((c, i) => {
    gsap.fromTo(c, { y: 120, clipPath: 'inset(18% 6% 0% 6% round 22px)' },
      { y: 0, clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'power3.out',
        scrollTrigger: { trigger: '.cards', start: `top ${92 - (mobile() ? 0 : i * 6)}%`, end: `top ${50 - (mobile() ? 0 : i * 6)}%`, scrub: .9,
          ...(mobile() ? { trigger: c, start: 'top 98%', end: 'top 60%' } : {}) } });
  });

  // La maison : la page passe du crème au beige, texte révélé mot par mot
  ScrollTrigger.create({ trigger: '.maison', start: 'top 50%', end: 'bottom 50%',
    onToggle: s => document.body.classList.toggle('tone-beige', s.isActive) });
  const words = gsap.utils.toArray('.manifest .w');
  gsap.to(words, { opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '.manifest', start: 'top 78%', end: 'bottom 45%', scrub: true } });
  document.querySelectorAll('[data-count]').forEach(b => {
    const n = +b.dataset.count, o = { v: 0 };
    gsap.to(o, { v: n, duration: 1.8, ease: 'power3.out', onUpdate: () => b.textContent = Math.round(o.v),
      scrollTrigger: { trigger: b, start: 'top 88%', once: true } });
  });

  // Le comptoir
  gsap.from('.comptoir .title', { yPercent: 40, opacity: 0, ease: 'power3.out',
    scrollTrigger: { trigger: '.comptoir .title', start: 'top 90%', end: 'top 55%', scrub: .8 } });
  gsap.from('.cpt-grid > div', { y: 40, opacity: 0, stagger: .12, ease: 'power3.out',
    scrollTrigger: { trigger: '.cpt-grid', start: 'top 90%', end: 'top 60%', scrub: .8 } });
  // Grand mot du pied de page : les lettres tombent une à une
  gsap.from('.word .ch', { yPercent: -110, opacity: 0, rotate: () => gsap.utils.random(-14, 14), stagger: .06, ease: 'bounce.out',
    scrollTrigger: { trigger: '.foot', start: 'top 95%', end: 'bottom bottom', scrub: 1 } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
