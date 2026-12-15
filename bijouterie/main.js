/* Grenat — comportements et grandes animations au défilement */
(() => {
  const root = document.documentElement;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap && window.ScrollTrigger;
  if (!G) root.classList.remove('fx');
  const fx = root.classList.contains('fx');
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  /* ---------- menu ---------- */
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open); menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* ---------- en-tête qui se range ---------- */
  const head = $('.head');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    head.classList.toggle('up', y > lastY + 2 && y > 300 && menu.hidden);
    if (y < lastY - 2) head.classList.remove('up');
    lastY = y;
  }, { passive: true });

  /* ---------- formulaires (démonstration) ---------- */
  $('.rdv-form').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, msg = f.querySelector('.form-msg');
    let ok = true;
    f.querySelectorAll('input[required]').forEach(i => {
      const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value));
      i.classList.toggle('err', bad); if (bad) ok = false;
    });
    msg.textContent = ok ? 'Merci, nous vous répondons sous 48 heures pour fixer un créneau. (Site de démonstration : rien n\'a été envoyé.)'
                         : 'Merci d\'indiquer votre nom et une adresse e-mail valide.';
  });
  $('.news').addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'); i.value = ''; i.placeholder = 'Merci, c\'est noté (démonstration)'; });

  /* ---------- la loupe de joaillier (souris seulement) ---------- */
  const lens = $('.lens');
  if (fine && fx) {
    const Z = 2.6, L = 190;
    $$('.piece .ph').forEach(ph => {
      const img = ph.querySelector('img');
      const hd = new Image(); let ready = false;
      ph.addEventListener('pointerenter', () => {
        if (!hd.src) { hd.onload = () => { ready = true; lens.style.backgroundImage = `url(${hd.src})`; }; hd.src = ph.dataset.hd; }
        else if (ready) lens.style.backgroundImage = `url(${hd.src})`;
        lens.classList.add('on');
      });
      ph.addEventListener('pointerleave', () => lens.classList.remove('on'));
      ph.addEventListener('pointermove', e => {
        const r = ph.getBoundingClientRect();
        const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
        const s = Math.max(r.width / nw, r.height / nh), rw = nw * s, rh = nh * s;
        const ox = (r.width - rw) / 2, oy = (r.height - rh) / 2;
        const x = e.clientX - r.left, y = e.clientY - r.top;
        lens.style.transform = '';
        lens.style.left = e.clientX + 'px'; lens.style.top = e.clientY + 'px';
        lens.style.backgroundSize = `${rw * Z}px ${rh * Z}px`;
        lens.style.backgroundPosition = `${-((x - ox) * Z - L / 2)}px ${-((y - oy) * Z - L / 2)}px`;
      });
    });
  }

  /* ---------- découpage en mots ---------- */
  const splitWords = el => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) frag.appendChild(document.createTextNode(w));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('inl')) walk(n);
      });
    };
    walk(el);
    return [...el.querySelectorAll('.w')];
  };

  if (!fx) return;
  gsap.registerPlugin(ScrollTrigger);
  const vw = () => innerWidth, vh = () => innerHeight;
  const mobile = () => innerWidth <= 900;

  /* défilement adouci, ordinateur seulement */
  let lenis = null;
  if (fine && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'), el = id.length > 1 && document.querySelector(id);
    e.preventDefault();
    const y = el ? el.getBoundingClientRect().top + scrollY : 0;
    if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: 'smooth' });
  }));

  /* en-tête clair sur les zones sombres */
  const darkZones = ['.intro', '.maison-in', '.foot'];
  const setDark = () => {
    const y = 36;
    head.classList.toggle('on-dark', darkZones.some(s => { const r = $(s).getBoundingClientRect(); return r.top <= y && r.bottom >= y; }));
  };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: setDark });
  setDark();

  /* =====================================================================
     1. OUVERTURE — on traverse la bague
     Le mot GRENAT, un cercle d'or au centre ; en défilant le cercle s'ouvre
     jusqu'à remplir l'écran, les lettres s'écartent, on passe à travers.
     ===================================================================== */
  const photo = $('.intro-photo'), ring = $('.intro-ring'), pimg = $('.intro-photo img');
  const letters = $$('.intro-word span');
  const st = { r: 0 };
  const r0 = () => Math.min(vw(), vh()) * (mobile() ? .3 : .21);
  const rMax = () => Math.hypot(vw(), vh()) / 2 + 30;
  const paint = () => {
    photo.style.clipPath = `circle(${st.r}px at 50% 50%)`;
    const d = (st.r + 16) * 2;
    ring.style.width = ring.style.height = d + 'px';
  };
  paint();
  gsap.set('.intro-title .line > span, .intro-title .kicker span', { yPercent: 110 });

  const ready = () => {
    document.body.classList.remove('is-loading');
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from(letters, { yPercent: 70, opacity: 0, duration: 1.6, stagger: .07 }, 0)
      .fromTo(st, { r: 0 }, { r: r0(), duration: 1.8, ease: 'expo.inOut', onUpdate: paint }, .2)
      .from(pimg, { scale: 1.9, duration: 2.2, ease: 'expo.out' }, .3)
      .to(ring, { opacity: 1, duration: 1 }, .9)
      .from('.intro-foot', { opacity: 0, y: 10, duration: 1 }, 1.2)
      .from('.head', { opacity: 0, y: -12, duration: 1 }, 1.2);
  };
  buildIntroScroll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready); else ready();

  function buildIntroScroll() {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.intro-pin', start: 'top top', end: () => '+=' + vh() * 1.9, pin: true, scrub: .6, invalidateOnRefresh: true }
    });
    tl.fromTo(st, { r: () => r0() }, { r: () => rMax(), duration: 1, ease: 'power2.in', onUpdate: paint }, 0)
      .fromTo(pimg, { scale: 1.45 }, { scale: 1, duration: 1, ease: 'power1.out' }, 0)
      .to(ring, { opacity: 0, duration: .25 }, .55)
      .to('.intro-foot', { opacity: 0, duration: .2 }, 0);
    letters.forEach((l, i) => {
      const k = i - (letters.length - 1) / 2;
      tl.to(l, { x: () => k * vw() * .32, y: () => (Math.abs(k) - 1.2) * vh() * .1, rotate: k * 4, duration: .9, ease: 'power2.in' }, 0);
    });
    tl.to('.intro-title .kicker span', { yPercent: 0, duration: .18, ease: 'power3.out' }, .8)
      .to('.intro-title .line > span', { yPercent: 0, duration: .22, stagger: .06, ease: 'power3.out' }, .82)
      .to({}, { duration: .15 });
  }

  /* =====================================================================
     2. PHRASE-BIJOU — les mots s'allument, les photos s'ouvrent dans la phrase
     ===================================================================== */
  const words = splitWords($('.phrase-text'));
  const ptl = gsap.timeline({ scrollTrigger: { trigger: '.phrase', start: 'top 70%', end: 'bottom 55%', scrub: .5 } });
  ptl.to(words, { color: '#1C1416', stagger: .08, duration: .3, ease: 'none' }, 0);
  $$('.inl').forEach((el, i) => {
    ptl.fromTo(el, { width: 0 }, { width: '1.9em', duration: .5, ease: 'power2.inOut' }, .25 + i * .55);
    ptl.fromTo(el.querySelector('img'), { scale: 1.6 }, { scale: 1, duration: .5, ease: 'power2.out' }, .25 + i * .55);
  });

  /* =====================================================================
     3. COLLECTIONS — défilement horizontal, chaque photo glisse dans son cadre
     ===================================================================== */
  const track = $('.hz-track'), cur = $('.hz-cur'), bar = $('.hz-bar i');
  const dist = () => Math.max(0, track.scrollWidth - vw());
  const hzTween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: '.hz-pin', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .8, invalidateOnRefresh: true,
      onUpdate: s => { bar.style.transform = `scaleX(${.25 + s.progress * .75})`; cur.textContent = String(Math.min(4, 1 + Math.floor(s.progress * 3.999))).padStart(2, '0'); }
    }
  });
  $$('.panel').forEach(p => {
    gsap.fromTo(p.querySelector('img'), { xPercent: 7 }, { xPercent: -7, ease: 'none',
      scrollTrigger: { trigger: p, containerAnimation: hzTween, start: 'left right', end: 'right left', scrub: true } });
    gsap.from(p.querySelector('h3'), { yPercent: 60, opacity: 0, ease: 'power2.out',
      scrollTrigger: { trigger: p, containerAnimation: hzTween, start: 'left 85%', end: 'left 45%', scrub: true } });
  });
  gsap.from('.panel', { yPercent: 18, opacity: 0, stagger: .08, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.hz', start: 'top 75%', once: true } });

  /* =====================================================================
     4. ONDE — la photo monte comme de l'eau, bord ondulé
     ===================================================================== */
  const wave = $('#wave path');
  const setWave = p => {
    if (p >= .999) { wave.setAttribute('d', 'M0,0 L1,0 L1,1 L0,1Z'); return; }
    const L = .78 - p * .98, A = .05 * (1 - p) + .006, ph = p * 11;
    let d = 'M0,1.01 ';
    for (let i = 0; i <= 48; i++) {
      const x = i / 48;
      const y = L + A * Math.sin(x * Math.PI * 3 + ph) + A * .45 * Math.sin(x * Math.PI * 6.4 - ph * 1.4);
      d += `L${x.toFixed(4)},${y.toFixed(4)} `;
    }
    wave.setAttribute('d', d + 'L1,1.01 Z');
  };
  setWave(0);
  const ondeImg = $('.onde-media img');
  const ondeST = mobile()
    ? { trigger: '.onde-media', start: 'top 90%', end: 'bottom 60%', scrub: .5 }
    : { trigger: '.onde-pin', start: 'top top', end: () => '+=' + vh() * 1.3, pin: true, scrub: .5, invalidateOnRefresh: true };
  const otl = gsap.timeline({ scrollTrigger: { ...ondeST, onUpdate: s => setWave(Math.min(1, s.progress / .62)) } });
  otl.fromTo(ondeImg, { scale: 1.25, yPercent: 6 }, { scale: 1, yPercent: 0, duration: .7, ease: 'none' }, 0)
;
  gsap.from('.onde-text > *', { y: 50, opacity: 0, stagger: .08, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.onde-text', start: 'top 75%', once: true } });
  gsap.from('.specs div', { x: 40, opacity: 0, stagger: .08, duration: 1.1, ease: 'expo.out', delay: .3, scrollTrigger: { trigger: '.onde-text', start: 'top 75%', once: true } });
  if (!mobile()) otl.to({}, { duration: .15 });

  /* pièces de la saison : entrée en cascade */
  gsap.from('.piece', { y: 80, opacity: 0, stagger: .1, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.pieces-row', start: 'top 82%', once: true } });

  /* =====================================================================
     5. LA MAISON — le bordeaux envahit la page en cercle, la phrase s'allume
     ===================================================================== */
  gsap.fromTo('.maison-in', { clipPath: 'circle(0% at 50% 0%)' }, { clipPath: 'circle(142% at 50% 0%)', ease: 'none',
    scrollTrigger: { trigger: '.maison', start: 'top 95%', end: 'top 5%', scrub: .4 } });
  const mw = splitWords($('.maison-title'));
  gsap.to(mw, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.maison-title', start: 'top 75%', end: 'bottom 45%', scrub: .5 } });
  gsap.fromTo('.f1', { rotate: -9, xPercent: 12, yPercent: 14 }, { rotate: -2, xPercent: 0, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.fan', start: 'top 90%', end: 'bottom 50%', scrub: .6 } });
  gsap.fromTo('.f2', { rotate: 10, xPercent: -18, yPercent: -26 }, { rotate: 2, xPercent: 0, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.fan', start: 'top 90%', end: 'bottom 50%', scrub: .6 } });
  gsap.from('.m-facts p', { y: 40, opacity: 0, stagger: .12, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.m-facts', start: 'top 80%', once: true } });

  /* =====================================================================
     6. PORTÉES — un portrait plein écran recule et devient une mosaïque
     ===================================================================== */
  const grid = $('.worn-grid'), main = $('.t-main'), others = $$('.worn-grid .t:not(.t-main)');
  const zoomFrom = () => {
    const w = main.offsetWidth, h = main.offsetHeight;
    const s = Math.max(vw() / w, vh() / h) * 1.02;
    const gr = grid.getBoundingClientRect(), pin = $('.worn-pin').getBoundingClientRect();
    const cx = gr.left - pin.left + main.offsetLeft + w / 2, cy = gr.top - pin.top + main.offsetTop + h / 2;
    grid.style.transformOrigin = `${main.offsetLeft + w / 2}px ${main.offsetTop + h / 2}px`;
    return { s, x: vw() / 2 - cx, y: vh() / 2 - cy };
  };
  let zf = null;
  const wtl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.worn-pin', start: 'top top', end: () => '+=' + vh() * 1.6, pin: true, scrub: .6, invalidateOnRefresh: true,
      onRefreshInit: () => { gsap.set(grid, { clearProps: 'transform' }); zf = null; } }
  });
  wtl.fromTo(grid, { scale: () => (zf = zf || zoomFrom()).s, x: () => (zf = zf || zoomFrom()).x, y: () => (zf = zf || zoomFrom()).y },
                   { scale: 1, x: 0, y: 0, duration: 1, ease: 'power2.inOut' }, 0)
     .fromTo(others, { opacity: 0 }, { opacity: 1, duration: .5, stagger: { each: .04, from: 'center' } }, .35)
     .from('.worn-cap > *', { y: 40, opacity: 0, stagger: .08, duration: .25, ease: 'power2.out' }, .85)
     .to({}, { duration: .2 });

  /* =====================================================================
     Services, rendez-vous, pied de page
     ===================================================================== */
  $$('.services .h2, details, .rdv-info > *, .field, .rdv-form .btn, .sec-head > *').forEach(el =>
    gsap.from(el, { y: 30, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
  gsap.from('.foot-logo span', { yPercent: 105, stagger: .07, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.foot-logo', start: 'top 98%', once: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
