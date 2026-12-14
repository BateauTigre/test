(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = () => innerWidth <= 700;

  // Découpe en lettres / mots
  document.querySelectorAll('[data-split]').forEach(el => {
    el.setAttribute('aria-label', el.textContent);
    el.innerHTML = [...el.textContent].map(c => c === ' ' ? ' ' : `<span class="ch" aria-hidden="true">${c}</span>`).join('');
  });
  document.querySelectorAll('[data-words]').forEach(el => {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType !== 3) return walk(n);
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) frag.append(' ');
        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; frag.append(s); }
      });
      n.replaceWith(frag);
    });
    walk(el);
  });

  // En-tête : clair sur fond sombre, caché en descendant
  const top = document.querySelector('.top');
  const DARK = '.s-nuit, .final-band, .hist-photo, .coulant, .commander, .foot';
  let lastY = scrollY;
  const headerTone = () => {
    const hit = document.elementsFromPoint(innerWidth - 8, 34).find(e => !top.contains(e) && !e.classList.contains('cursor'));
    top.classList.toggle('dark', !!(hit && hit.closest(DARK)));
    const y = scrollY;
    if (Math.abs(y - lastY) > 4) { top.classList.toggle('hide', y > lastY && y > 120); lastY = y; }
  };

  if (typeof gsap === 'undefined' || reduce) {
    addEventListener('scroll', headerTone, { passive: true }); headerTone();
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  // Défilement adouci : ordinateur seulement
  let lenis = null;
  if (fine && !mobile() && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(500, 33);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); e.preventDefault();
      if (id.length < 2) return lenis.scrollTo(0);
      const t = document.querySelector(id); if (t) lenis.scrollTo(t, { duration: 1.4 });
    }));
  }
  ScrollTrigger.addEventListener('refresh', headerTone);
  gsap.ticker.add(headerTone);

  // Curseur point + boutons aimantés
  if (fine) {
    const cur = document.querySelector('.cursor');
    const xTo = gsap.quickTo(cur, 'x', { duration: .25, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: .25, ease: 'power3' });
    addEventListener('pointermove', e => {
      document.body.classList.add('has-cursor'); xTo(e.clientX); yTo(e.clientY);
      const under = document.elementsFromPoint(e.clientX, e.clientY).find(el => el !== cur);
      document.body.classList.toggle('on-dark', !!(under && under.closest(DARK)));
    }, { passive: true });
    document.querySelectorAll('[data-magnet]').forEach(b => {
      const bx = gsap.quickTo(b, 'x', { duration: .5, ease: 'elastic.out(1,.5)' });
      const by = gsap.quickTo(b, 'y', { duration: .5, ease: 'elastic.out(1,.5)' });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * .25); by((e.clientY - r.top - r.height / 2) * .25); });
      b.addEventListener('pointerenter', () => gsap.to(cur, { scale: 3, duration: .3 }));
      b.addEventListener('pointerleave', () => { bx(0); by(0); gsap.to(cur, { scale: 1, duration: .3 }); });
    });
  }

  // ───── 1. Accueil : comme sur la vidéo, le produit reste en place et se compose
  const stage = document.querySelector('.stage');
  const steps = gsap.utils.toArray('.step');
  const dots = [...document.querySelectorAll('.dots i')];
  const crumbs = gsap.utils.toArray('.mi');

  gsap.set('.l-cookie', { rotate: -18, transformOrigin: '50% 50%' });
  gsap.set('.l-carre', { y: () => -innerHeight * 1.2, rotate: -70, transformOrigin: '50% 50%' });
  gsap.set('.l-pile', { yPercent: -150, rotate: -8, opacity: 0, transformOrigin: '50% 80%' });

  // miettes qui flottent doucement autour du cookie
  crumbs.forEach((c, i) => gsap.to(c, { yPercent: i % 2 ? 35 : -35, rotate: i % 2 ? 25 : -25, duration: 2.6 + i * .35, ease: 'sine.inOut', yoyo: true, repeat: -1 }));

  // arrivée : le cookie roule depuis la droite, les miettes sautent, le titre monte
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from('.prod-in', { xPercent: 70, rotate: 160, opacity: 0, duration: 1.8 }, .1)
    .from('.glow', { opacity: 0, scale: .6, duration: 1.6 }, .3)
    .from(crumbs, { scale: 0, opacity: 0, x: () => gsap.utils.random(-120, 120), y: () => gsap.utils.random(-80, 80), duration: 1.3, stagger: .05, ease: 'back.out(2)' }, .9)
    .from('.s-nuit .big span', { yPercent: 110, opacity: 0, duration: 1.2, stagger: .1 }, .25)
    .from('.s-nuit .eyebrow, .s-nuit .step-p, .s-nuit .btn', { y: 24, opacity: 0, duration: 1, stagger: .08 }, .6)
    .from('.top > *, .dots, .next', { y: -14, opacity: 0, duration: .9, stagger: .06 }, .7);

  // taille finale : sur téléphone, la pile et sa couronne tiennent entre le bouton et le bas
  const finalFit = () => {
    const vh = innerHeight;
    const fin = document.querySelector('.s-final');
    const band = fin.querySelector('.final-band');
    const btnB = fin.querySelector('.btn').getBoundingClientRect().bottom - fin.getBoundingClientRect().top;
    const prod = document.querySelector('.prod');
    const W = prod.offsetWidth, cy = prod.offsetTop + (mobile() ? W / 2 : 0); // sur ordinateur, .prod est centré par translateY(-50%)
    // ordinateur : sous la vague du bandeau ; téléphone : sous le bouton
    const topY = mobile() ? btnB + 14 : band.offsetHeight + band.querySelector('.wave').getBoundingClientRect().height * .75 + 10;
    const bottom = vh - 12, rr = .52 * W;
    const s = Math.min(.8, (bottom - topY) / (2 * rr));
    return { s, y: topY + rr * s - cy };
  };

  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' },
    scrollTrigger: { trigger: '.story', start: 'top top', end: 'bottom bottom', scrub: .8, invalidateOnRefresh: true,
      onUpdate: self => { const i = Math.min(3, Math.round(self.progress * 3)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); } } });
  // 1 → 2 : le carré de chocolat tombe sur le cookie
  tl.to('.l-carre', { y: 0, rotate: 14, duration: .7, ease: 'bounce.out' }, .3)
    .to('.l-cookie', { rotate: -4, duration: .7 }, .3)
    .to('.glow', { opacity: 0, duration: .5 }, .3)
    .to(crumbs, { x: (i) => (i % 2 ? 1 : -1) * 40, y: (i) => (i < 3 ? -30 : 30), duration: .7 }, .3)
  // 2 → 3 : le cookie descend, la pile tombe d'en haut
    .to('.l-cookie, .l-carre', { yPercent: '+=60', scale: .7, opacity: 0, duration: .55, ease: 'power2.in' }, 1.3)
    .to(crumbs, { opacity: 0, scale: .4, duration: .4 }, 1.3)
    .to('.l-pile', { yPercent: 0, rotate: 0, opacity: 1, duration: .7, ease: 'bounce.out' }, 1.45)
    .fromTo('.prod-shadow', { scaleX: 1 }, { scaleX: .8, duration: .7 }, 1.45)
  // 3 → 4 : on la pose, la couronne de texte apparaît
    .to('.prod-in', { scale: () => finalFit().s, x: () => mobile() ? 0 : innerWidth * .02, y: () => finalFit().y, duration: .7 }, 2.3)
    .to('.prod-shadow', { y: () => finalFit().y, scaleX: .7, duration: .7 }, 2.3)
    .to('.ring', { opacity: 1, duration: .5 }, 2.5)
    .to({}, { duration: .1 }, 2.9);

  // titres de chaque section (sur téléphone, seulement une fois la section en place)
  steps.slice(1).forEach(st => {
    const m = mobile();
    gsap.from(st.querySelectorAll('.big span'), { yPercent: 70, opacity: 0, stagger: .12, ease: 'power2.out',
      scrollTrigger: { trigger: st, start: m ? 'top 30%' : 'top 75%', end: m ? 'top 2%' : 'top 15%', scrub: true } });
    gsap.from(st.querySelectorAll('.final-band-t, .eyebrow, .step-p, .btn'), { y: 30, opacity: 0, stagger: .08, ease: 'power2.out',
      scrollTrigger: { trigger: st, start: m ? 'top 20%' : 'top 45%', end: m ? 'top 0%' : 'top 5%', scrub: true } });
  });
  gsap.fromTo('.wave path', { attr: { d: 'M0,0 H1440 V40 C1180,40 1120,40 860,40 C600,40 520,40 300,40 C160,40 80,40 0,40 Z' } },
    { attr: { d: 'M0,0 H1440 V40 C1180,40 1120,118 860,112 C600,106 520,30 300,34 C160,37 80,70 0,96 Z' }, ease: 'none',
      scrollTrigger: { trigger: '.s-final', start: 'top 80%', end: 'top top', scrub: true } });

  gsap.ticker.add(() => {
    const hit = document.elementsFromPoint(innerWidth - 30, innerHeight / 2).find(e => e.closest && e.closest('.step'));
    stage.classList.toggle('dark', !!(hit && hit.closest('.s-nuit')));
  });
  document.querySelector('.next').addEventListener('click', () => {
    const y = scrollY;
    const target = steps.map(s => s.getBoundingClientRect().top + y).find(t => t > y + 10) ?? document.querySelector('.gamme').offsetTop;
    lenis ? lenis.scrollTo(target, { duration: 1.3 }) : scrollTo({ top: target, behavior: 'smooth' });
  });

  // ───── 2. La gamme
  gsap.from('.cats li', { y: 60, opacity: 0, duration: 1.1, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.cats', start: 'top 85%' } });
  gsap.from('.cat-img img', { rotate: -25, scale: 1.25, duration: 1.4, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.cats', start: 'top 85%' } });

  // ───── 3. Histoire
  gsap.fromTo('.hist-title .w', { opacity: .15 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.hist-title', start: 'top 80%', end: 'bottom 50%', scrub: true } });
  gsap.from('.hist-text .eyebrow, .hist-p, .hist-text .btn', { y: 30, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.hist-text', start: 'top 70%' } });
  gsap.fromTo('.hist-photo', { clipPath: 'inset(12% 0 12% 12% round 0px)' }, { clipPath: 'inset(0% 0 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.histoire', start: 'top 90%', end: 'top 20%', scrub: true } });
  gsap.fromTo('.hist-photo img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.histoire', start: 'top bottom', end: 'bottom top', scrub: true } });

  // ───── 4. Bandeau
  gsap.fromTo('.band-track', { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true } });

  // ───── 5. Sélection : les cartes montent comme une fournée qui sort
  gsap.from('.sel-head > *', { y: 40, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.sel-head', start: 'top 85%' } });
  gsap.fromTo('.card', { clipPath: 'inset(100% 0 0 0)', y: 60 }, { clipPath: 'inset(0% 0 0 0)', y: 0, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.cards', start: 'top 85%' } });
  gsap.from('.card-img img', { scale: 1.25, duration: 1.6, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.cards', start: 'top 85%' } });

  // ───── 6. Fondant à cœur
  gsap.fromTo('.coulant-img', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.coulant', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.utils.toArray('.coulant-t').forEach((t, k) => gsap.from(t.querySelectorAll('.ch'), { yPercent: 110, opacity: 0, stagger: .04, ease: 'none',
    scrollTrigger: { trigger: '.coulant', start: k ? 'top 45%' : 'top 65%', end: k ? 'top 5%' : 'top 25%', scrub: true } }));

  // ───── 7. Commander + pied
  gsap.from('.cmd-grid > div > *', { y: 40, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.commander', start: 'top 70%' } });
  gsap.from('.hours div', { y: 30, opacity: 0, stagger: .08, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.hours', start: 'top 85%' } });
  gsap.from('.foot-word .ch', { yPercent: -110, opacity: 0, rotate: i => (i % 2 ? 10 : -10), stagger: .06, ease: 'none',
    scrollTrigger: { trigger: '.foot', start: 'top 95%', end: 'bottom bottom', scrub: true } });

  document.addEventListener('visibilitychange', () => document.hidden ? gsap.ticker.sleep() : gsap.ticker.wake());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
