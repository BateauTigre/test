(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = () => innerWidth <= 700;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Le grand mot occupe toute la largeur, quelle que soit la taille de l'écran
  const word = $('.word-in');
  const fit = () => {
    word.style.fontSize = '100px';
    const w = word.parentElement.clientWidth;
    word.style.fontSize = (100 * w / word.scrollWidth) + 'px';
  };
  fit();
  document.fonts && document.fonts.ready.then(fit);
  addEventListener('resize', fit);

  // Ouvert ou fermé, selon l'heure réelle à Lyon
  (() => {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
    const d = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
    const hours = { 0: [9, 13], 2: [8, 19], 3: [8, 19], 4: [8, 19], 5: [8, 19], 6: [8, 20] };
    const o = hours[d];
    const txt = $('.open-txt');
    if (o && h >= o[0] && h < o[1]) txt.textContent = `Ouvert jusqu'à ${o[1]}h`;
    else { $('.top').classList.add('closed'); txt.textContent = d === 1 ? 'Fermé le lundi' : 'Fermé, à demain 8h'; }
    $('.js-date').textContent = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  })();

  // En-tête : clair sur le bleu, caché en descendant
  const top = $('.top');
  let lastY = scrollY;
  const headerTone = () => {
    const hit = document.elementsFromPoint(innerWidth - 8, 30).find(e => !top.contains(e) && !e.classList.contains('cursor'));
    top.classList.toggle('ink', !!(hit && hit.closest('.commande')));
    const y = scrollY;
    if (Math.abs(y - lastY) > 4) { top.classList.toggle('hide', y > lastY && y > 120); lastY = y; }
  };

  if (typeof gsap === 'undefined' || reduce) {
    addEventListener('scroll', headerTone, { passive: true });
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (fine && !mobile() && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(500, 33);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); e.preventDefault();
      if (id.length < 2) return lenis.scrollTo(0, { duration: 1.6 });
      const t = $(id); if (t) lenis.scrollTo(t, { duration: 1.4 });
    }));
  }
  gsap.ticker.add(headerTone);

  // Curseur : un point
  if (fine) {
    const cur = $('.cursor');
    const xTo = gsap.quickTo(cur, 'x', { duration: .2, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: .2, ease: 'power3' });
    addEventListener('pointermove', e => {
      document.body.classList.add('has-cursor'); xTo(e.clientX); yTo(e.clientY);
      const under = document.elementsFromPoint(e.clientX, e.clientY).find(el => el !== cur);
      document.body.classList.toggle('on-ink', !!(under && under.closest('.commande')));
    }, { passive: true });
  }

  // Traits dessinés à la main : prêts à être tracés
  $$('.draw').forEach(p => { const l = p.getTotalLength(); gsap.set(p, { strokeDasharray: l, strokeDashoffset: l }); });

  // ───── 1. Arrivée : les lettres tombent, le cookie roule jusqu'à sa place, la gommette se colle
  const letters = (() => {
    const t = word.textContent; word.textContent = '';
    return [...t].map(c => { const s = document.createElement('span'); s.textContent = c; s.style.display = 'inline-block'; word.append(s); return s; });
  })();
  fit();
  const cookie = $('.hero-cookie');
  const radius = () => cookie.offsetWidth / 2;
  const roll = { x: innerWidth * .75 };                 // le cookie part de la droite, hors de l'écran
  const placeCookie = (x, y = 0) => gsap.set(cookie, { x, y, rotation: x / radius() * 180 / Math.PI });
  placeCookie(roll.x);

  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .from(letters, { yPercent: -120, rotate: () => gsap.utils.random(-14, 14), opacity: 0, duration: 1.1, stagger: .07, ease: 'bounce.out' }, .1)
    .to(roll, { x: 0, duration: 1.7, ease: 'power3.out', onUpdate: () => placeCookie(roll.x) }, .35)
    .from('.sticker', { scale: 1.8, rotate: -30, opacity: 0, duration: .5, ease: 'back.out(2.2)' }, 1.6)
    .from('.hero-line, .hero-down, .top > *', { y: 20, opacity: 0, duration: .8, stagger: .05 }, 1.2)
    .from('.note-hero', { opacity: 0, duration: .3 }, 1.9)
    .to('.note-hero .draw', { strokeDashoffset: 0, duration: .6, stagger: .25, ease: 'power2.inOut' }, 1.95)
    .to('.u .draw', { strokeDashoffset: 0, duration: .6, stagger: .2, ease: 'power2.inOut' }, 2.1);

  // Au défilement : il repart en roulant vers la droite et tombe sur la suite
  const out = { p: 0 };
  gsap.to(out, { p: 1, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 },
    onUpdate: () => { if (roll.x === 0 || out.p > 0) placeCookie(out.p * innerWidth * .55, out.p * out.p * innerHeight * .5); } });
  gsap.to('.sticker', { y: -120, rotate: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '50% top', scrub: true } });
  gsap.to('.note-hero', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '5% top', end: '30% top', scrub: true } });
  gsap.to(letters, { yPercent: i => 20 + i * 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // ───── 2. Menu : chaque ligne se trace, la photo suit le curseur
  gsap.from('.menu-head .h2', { yPercent: 40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.menu', start: 'top 75%' } });
  gsap.from('.rows', { borderTopColor: 'transparent', duration: .1, scrollTrigger: { trigger: '.rows', start: 'top 85%' } });
  $$('.row').forEach(r => {
    gsap.from(r.children, { y: 40, opacity: 0, duration: .9, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: r, start: 'top 90%' } });
  });
  gsap.from('.note-menu', { opacity: 0, rotate: -12, duration: .6, scrollTrigger: { trigger: '.note-menu', start: 'top 92%' } });

  if (fine) {
    const peek = $('.peek'), pimg = $('img', peek);
    const px = gsap.quickTo(peek, 'x', { duration: .45, ease: 'power3' });
    const py = gsap.quickTo(peek, 'y', { duration: .45, ease: 'power3' });
    const rows = $('.rows');
    rows.addEventListener('pointermove', e => { px(e.clientX + 30); py(e.clientY); });
    $$('.row').forEach(r => r.addEventListener('pointerenter', () => {
      pimg.src = r.dataset.img;
      gsap.to(peek, { opacity: 1, scale: 1, rotate: gsap.utils.random(-6, 6), duration: .4, ease: 'back.out(1.6)' });
    }));
    rows.addEventListener('pointerleave', () => gsap.to(peek, { opacity: 0, scale: .6, duration: .3 }));
  }

  // ───── 3. Chiffres : ils glissent depuis les bords, les notes s'écrivent
  gsap.fromTo('.c1 .c-big', { xPercent: -30 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.c1', start: 'top bottom', end: 'top 35%', scrub: true } });
  gsap.fromTo('.c2 .c-big', { xPercent: 30 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.c2', start: 'top bottom', end: 'top 35%', scrub: true } });
  gsap.fromTo('.c3 .c-big', { xPercent: -20 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.c3', start: 'top bottom', end: 'top 40%', scrub: true } });
  $$('.c .note').forEach(n => gsap.fromTo(n, { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0% -20% 0)', duration: 1.1, ease: 'power1.inOut', scrollTrigger: { trigger: n, start: 'top 85%' } }));

  // ───── 4. Coulisses : sur ordinateur, la bande de photos défile à l'horizontale
  const mm = gsap.matchMedia();
  mm.add('(min-width: 701px)', () => {
    const strip = $('.strip');
    const dist = () => Math.max(0, strip.scrollWidth - innerWidth);
    gsap.to(strip, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.coulisses', start: 'top top', end: () => '+=' + dist(), pin: '.cou-pin', scrub: .6, invalidateOnRefresh: true, anticipatePin: 1 } });
    $$('.ph').forEach((p, i) => gsap.fromTo(p, { rotate: `+=${i % 2 ? 6 : -6}` }, { rotate: getComputedStyle(p).getPropertyValue('--r'), ease: 'none',
      scrollTrigger: { trigger: '.coulisses', start: 'top 60%', end: () => '+=' + (dist() + innerHeight * .4), scrub: true } }));
  });
  gsap.from('.cou-title', { yPercent: 40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.coulisses', start: 'top 75%' } });

  // ───── 5. Le ticket s'imprime
  gsap.fromTo('.ticket', { clipPath: 'inset(0 0 100% 0)', y: -60 }, { clipPath: 'inset(0 0 0% 0)', y: 0, ease: 'none',
    scrollTrigger: { trigger: '.commande', start: 'top 70%', end: 'center 55%', scrub: .5 } });
  gsap.from('.cmd-title', { yPercent: 30, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.commande', start: 'top 70%' } });
  gsap.from('.commande .btn', { y: 30, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.commande', start: 'top 55%' } });

  // ───── Pied : les miettes tombent et rebondissent
  gsap.from('.cr', { y: () => -gsap.utils.random(220, 420), rotate: () => gsap.utils.random(-200, 200), duration: 1.3, stagger: .08, ease: 'bounce.out',
    scrollTrigger: { trigger: '.foot', start: 'top 70%' } });
  gsap.from('.foot-big', { yPercent: 30, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.foot', start: 'top 80%' } });

  document.addEventListener('visibilitychange', () => document.hidden ? gsap.ticker.sleep() : gsap.ticker.wake());
  addEventListener('load', () => { fit(); ScrollTrigger.refresh(); });
})();
