// Mouture : un seul geste fort, la vidéo qui avance avec le défilement (js/film.js).
// Ici : le nom ajusté à la largeur, l'en-tête, des fondus calmes, la couleur du fond.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  const top = document.querySelector('.top');
  const story = document.querySelector('.story');
  const mast = document.querySelector('.mast');
  const dateline = document.querySelector('.dateline');

  // le nom remplit exactement la largeur, comme un pochoir sur un sac
  const fit = () => {
    const box = mast.parentElement, cs = getComputedStyle(box);
    const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    mast.style.fontSize = '100px';
    mast.style.fontSize = (100 * avail / mast.scrollWidth) + 'px';
    // la vidéo commence sous la ligne d'infos
    root.style.setProperty('--film-top', Math.round(dateline.offsetTop + dateline.offsetHeight + 14));
  };
  fit();
  document.fonts.ready.then(fit);
  addEventListener('resize', fit);

  // en-tête : clair sur fond sombre, petit nom caché tant que le grand nom est visible
  let lastY = scrollY;
  const head = () => {
    const p = -story.getBoundingClientRect().top / innerHeight;
    const hit = document.elementsFromPoint(innerWidth / 2, 30).find(e => !top.contains(e) && !e.classList.contains('film'));
    const dark = !!(hit && (hit.closest('.comptoir') || (document.body.classList.contains('film-dark') && hit.closest('.story'))));
    top.classList.toggle('dark', dark);
    top.classList.toggle('on-hero', p < 0.45);
    const y = scrollY;
    if (Math.abs(y - lastY) > 4) { top.classList.toggle('hide', y > lastY && y > innerHeight * 0.6); lastY = y; }
  };
  addEventListener('scroll', head, { passive: true });
  setInterval(head, 400);
  head();

  if (typeof gsap === 'undefined' || reduce) return;
  gsap.registerPlugin(ScrollTrigger);

  // défilement adouci, ordinateur seulement
  let lenis = null;
  if (fine && innerWidth > 700 && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    lenis.on('scroll', head);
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

  // arrivée : seules les petites lignes apparaissent, le nom est déjà là
  gsap.from('.dateline, .nav, .nav-cta', { opacity: 0, duration: 1.2, ease: 'power2.out', delay: .35, stagger: .06 });

  // le grand nom et la ligne d'infos montent et s'effacent quand le film démarre
  gsap.to('.st-1 > *', { yPercent: -30, opacity: 0, ease: 'none',
    scrollTrigger: { trigger: '.story', start: 'top top', end: () => '+=' + innerHeight * 0.5, scrub: true } });

  // pages suivantes : le texte entre et sort en fondu, sans effet de lignes
  gsap.utils.toArray('.st-2, .st-3, .st-4').forEach(step => {
    const kids = step.firstElementChild.children;
    gsap.fromTo(kids, { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: .08, ease: 'power2.out',
      scrollTrigger: { trigger: step, start: 'top 75%', end: 'top 30%', scrub: true } });
    if (!step.classList.contains('st-4'))
      gsap.fromTo(kids, { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: step, start: 'bottom 70%', end: 'bottom 35%', scrub: true } });
  });

  // le fond passe du brun de la tasse au papier en arrivant sur les cafés
  gsap.fromTo(document.body, { backgroundColor: '#3A2417', color: '#EFE8D6' }, { backgroundColor: '#E3DFC8', color: '#2B1A10', ease: 'none',
    scrollTrigger: { trigger: '.cafes', start: 'top bottom', end: 'top 30%', scrub: true } });

  // sections : un simple fondu à l'entrée
  gsap.utils.toArray('.cafes-head, .row, .still, .maison-txt, .cpt-title, .infos').forEach(el => {
    gsap.from(el, { opacity: 0, y: 30, duration: 1.1, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  addEventListener('load', () => { fit(); ScrollTrigger.refresh(); });
})();
