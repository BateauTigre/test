/* Grenat — comportements et animations */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap && window.ScrollTrigger;

  /* Menu sur tablette et téléphone */
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('menu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* En-tête : se range en descendant, revient en remontant */
  const head = document.querySelector('.head');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    head.classList.toggle('up', y > lastY && y > 400 && menu.hidden);
    lastY = y;
  }, { passive: true });

  /* Pièces de la saison : flèches sur téléphone */
  const row = document.querySelector('.pieces-row');
  const step = () => row.querySelector('.piece').offsetWidth + 12;
  document.querySelector('.pn.prev').onclick = () => row.scrollBy({ left: -step(), behavior: 'smooth' });
  document.querySelector('.pn.next').onclick = () => row.scrollBy({ left: step(), behavior: 'smooth' });

  /* Formulaires (démonstration : rien n'est envoyé) */
  document.querySelector('.rdv-form').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, msg = f.querySelector('.form-msg');
    let ok = true;
    f.querySelectorAll('input[required]').forEach(i => {
      const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value));
      i.classList.toggle('err', bad);
      if (bad) ok = false;
    });
    msg.textContent = ok
      ? 'Merci, nous vous répondons sous 48 heures pour fixer un créneau. (Site de démonstration : rien n\'a été envoyé.)'
      : 'Merci d\'indiquer votre nom et une adresse e-mail valide.';
  });
  document.querySelector('.news').addEventListener('submit', e => {
    e.preventDefault();
    const i = e.target.querySelector('input');
    i.value = ''; i.placeholder = 'Merci, c\'est noté (démonstration)';
  });

  if (!G || reduce) return;
  gsap.registerPlugin(ScrollTrigger);

  /* Défilement adouci, sur ordinateur seulement */
  let lenis = null;
  if (fine && window.Lenis) {
    lenis = new Lenis({ lerp: 0.11 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = id.length > 1 && document.querySelector(id);
    e.preventDefault();
    const y = el ? el.getBoundingClientRect().top + scrollY - 60 : 0;
    if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: 'smooth' });
  }));

  const E = 'expo.out';

  /* Ouverture : la photo se pose, le titre monte ligne par ligne */
  gsap.timeline()
    .from('.hero-media img', { scale: 1.12, duration: 2.2, ease: 'power3.out' }, 0)
    .from('.hero .kicker', { y: 16, opacity: 0, duration: 1, ease: E }, .35)
    .from('.hero-title .line > span', { yPercent: 105, duration: 1.3, stagger: .1, ease: E }, .45)
    .from('.hero .arrow-link', { y: 14, opacity: 0, duration: 1, ease: E }, .9);

  /* La photo d'ouverture descend un peu plus lentement que la page */
  gsap.to('.hero-media', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* Photos : un volet qui s'ouvre de bas en haut, la photo se pose */
  gsap.utils.toArray('main .ph').forEach(ph => {
    if (ph.closest('.hero')) return;
    const img = ph.querySelector('img');
    const tl = gsap.timeline({ scrollTrigger: { trigger: ph, start: 'top 88%', once: true } });
    tl.fromTo(ph, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'power4.out' })
      .from(img, { scale: 1.18, duration: 1.8, ease: 'power3.out', clearProps: 'transform' }, 0);
  });

  /* Textes : montée douce */
  gsap.utils.toArray('.h2, .sec-sub, .feature-text > p, .specs, .feature-text .btn, .cats-grid span, .piece h3, .piece p, .m-facts p, details, .rdv-info p, .field, .rdv-form .btn').forEach(el => {
    gsap.from(el, { y: 26, opacity: 0, duration: 1.1, ease: E, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });

  /* La maison : la phrase se révèle ligne par ligne */
  const mt = document.querySelector('.maison-title');
  gsap.from(mt, { y: 40, opacity: 0, duration: 1.4, ease: E, scrollTrigger: { trigger: mt, start: 'top 85%', once: true } });

  /* Pied de page : le nom monte */
  gsap.from('.foot-logo', { yPercent: 40, opacity: 0, duration: 1.6, ease: E, scrollTrigger: { trigger: '.foot-logo', start: 'top 95%', once: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
