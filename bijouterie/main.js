/* Grenat — animations sobres : apparitions douces, rangée glissable, en-tête qui s'efface */
(() => {
  const html = document.documentElement;
  const motion = html.classList.contains('fx');
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* Défilement doux, sur ordinateur seulement */
  let lenis = null;
  if (motion && fine && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: -60, duration: 1.4 });
    }));
  }

  /* Menu téléphone */
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('menu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); lenis && lenis.stop(); }
    else { menu.classList.remove('is-open'); setTimeout(() => { if (burger.getAttribute('aria-expanded') === 'false') menu.hidden = true; }, 400); lenis && lenis.start(); }
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') setMenu(false); });

  /* En-tête : se cache en descendant, revient en remontant */
  const head = document.querySelector('.head');
  const heroImg = document.querySelector('.hero-ph img');
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    const y = scrollY;
    head.classList.toggle('is-scrolled', y > 40);
    if (burger.getAttribute('aria-expanded') !== 'true') head.classList.toggle('is-hidden', y > 420 && y > lastY + 2);
    if (y < lastY - 2) head.classList.remove('is-hidden');
    lastY = y;
    /* Légère parallaxe de la photo d'ouverture */
    if (motion && fine && y < innerHeight * 1.2) heroImg.style.translate = `0 ${(y * 0.18).toFixed(1)}px`;
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Apparitions au défilement */
  const watched = document.querySelectorAll('.rv, .row, .emo-big, .proc-ph');
  document.querySelectorAll('.card').forEach((c, i) => { c.style.transitionDelay = `${Math.min(i, 5) * 80}ms`; });
  document.querySelectorAll('.musts-list .must').forEach((c, i) => { c.style.transitionDelay = `${i * 120}ms`; });
  if (motion && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    watched.forEach(el => io.observe(el));
    /* Une fois les cartes apparues, on retire le délai pour un survol net */
    setTimeout(() => document.querySelectorAll('.card').forEach(c => c.addEventListener('transitionend', () => { c.style.transitionDelay = ''; }, { once: true })), 0);
  } else {
    watched.forEach(el => el.classList.add('is-in'));
  }

  /* Rangée de pièces : glisser à la souris et barre de progression */
  const row = document.querySelector('.row');
  const bar = document.querySelector('.row-bar i');
  const updBar = () => {
    const max = row.scrollWidth - row.clientWidth;
    const ratio = row.clientWidth / row.scrollWidth;
    bar.style.width = `${Math.max(ratio, 0.08) * 100}%`;
    const p = max > 0 ? row.scrollLeft / max : 0;
    bar.style.transform = `translateX(${p * (1 / Math.max(ratio, 0.08) - 1) * 100}%)`;
  };
  row.addEventListener('scroll', updBar, { passive: true });
  addEventListener('resize', updBar);
  updBar();
  if (fine) {
    let down = false, sx = 0, sl = 0, moved = false, vx = 0, lx = 0, inertia = 0;
    row.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; sx = lx = e.clientX; sl = row.scrollLeft; vx = 0;
      cancelAnimationFrame(inertia);
    });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 4) { moved = true; row.classList.add('is-drag'); }
      vx = e.clientX - lx; lx = e.clientX;
      row.scrollLeft = sl - dx;
    });
    addEventListener('pointerup', () => {
      if (!down) return;
      down = false; row.classList.remove('is-drag');
      if (!motion) return;
      const glide = () => { vx *= 0.92; row.scrollLeft -= vx; if (Math.abs(vx) > 0.4) inertia = requestAnimationFrame(glide); };
      inertia = requestAnimationFrame(glide);
    });
    row.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  row.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const step = row.querySelector('.card').offsetWidth + 20;
    row.scrollBy({ left: e.key === 'ArrowRight' ? step : -step, behavior: motion ? 'smooth' : 'auto' });
  });

  /* Formulaires de démonstration */
  document.querySelectorAll('form').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const msg = f.querySelector('.form-msg');
    const mail = f.querySelector('input[type=email]');
    let ok = true;
    f.querySelectorAll('input[required], input[type=email]').forEach(i => {
      const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value));
      i.setAttribute('aria-invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) { msg.textContent = mail && mail.getAttribute('aria-invalid') === 'true' ? 'Merci d\'indiquer une adresse e-mail valide.' : 'Merci de remplir les champs.'; return; }
    msg.textContent = f.classList.contains('news') ? 'Merci, à bientôt dans votre boîte.' : 'Merci. Nous vous répondons sous 24 heures pour fixer le créneau (site de démonstration).';
    f.reset();
  }));
})();
