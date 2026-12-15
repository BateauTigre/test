/* Miette : préchauffage, cookie qui roule, cookie qui éclate, comptoir qui change de couleur,
   photos jetées sur la table, ticket qui s'imprime, miettes qui tombent pour de vrai. */
(() => {
  const html = document.documentElement;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = () => innerWidth <= 700;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  if (typeof gsap === 'undefined') html.classList.replace('fx', 'calme');
  const reduce = html.classList.contains('calme');

  // Le grand mot occupe toute la largeur
  const word = $('.word-in');
  const fit = () => {
    word.style.fontSize = '100px';
    word.style.fontSize = (100 * word.parentElement.clientWidth / word.scrollWidth) + 'px';
  };
  fit();
  document.fonts && document.fonts.ready.then(() => { fit(); window.ScrollTrigger && ScrollTrigger.refresh(); });
  addEventListener('resize', fit);

  // Ouvert ou fermé, selon l'heure réelle à Lyon
  (() => {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
    const d = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
    const hours = { 0: [9, 13], 2: [8, 19], 3: [8, 19], 4: [8, 19], 5: [8, 19], 6: [8, 20] };
    const o = hours[d], txt = $('.open-txt');
    if (o && h >= o[0] && h < o[1]) txt.textContent = `Ouvert jusqu'à ${o[1]}h`;
    else { $('.top').classList.add('closed'); txt.textContent = d === 1 ? 'Fermé le lundi' : 'Fermé, à demain 8h'; }
    const s = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    $('.js-date').textContent = s.charAt(0).toUpperCase() + s.slice(1);
  })();

  // En-tête : sa couleur suit le fond qui passe dessous ; il se cache en descendant
  const top = $('.top');
  let lastY = scrollY;
  const toneAt = (x, y) => {
    const el = document.elementsFromPoint(x, y).find(e => !top.contains(e) && !e.classList.contains('cursor') && !e.classList.contains('four'));
    const s = el && el.closest('[data-tone]');
    return s ? s.dataset.tone : 'light';
  };
  const headerTone = () => {
    top.classList.toggle('ink', toneAt(innerWidth / 2, 34) === 'dark');
    const y = scrollY;
    if (Math.abs(y - lastY) > 4) { top.classList.toggle('hide', y > lastY && y > 120); lastY = y; }
  };

  /* ───── Les miettes du bas : une petite physique maison (toile 2D) ───── */
  const crumbs = (() => {
    const foot = $('.foot'), cv = $('.crumbs'), g = cv.getContext('2d'), line = $('.foot-line');
    const srcs = [1, 2, 3, 4, 5, 6].map(i => { const im = new Image(); im.src = `img/miette${i}.webp`; return im; });
    let W = 0, H = 0, floor = 0, dpr = 1, list = [], running = false, started = false, raf = 0, last = 0;
    const mouse = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = foot.clientWidth; H = foot.clientHeight; floor = line.offsetTop - 2;
      cv.width = W * dpr; cv.height = H * dpr;
      list.forEach(c => { c.x = Math.min(Math.max(c.x, c.r), W - c.r); if (c.y > floor - c.r) c.y = c.py = floor - c.r; c.px = c.x; });
    };
    const make = () => {
      const n = Math.round(Math.min(150, Math.max(45, W / 11)));
      const big = mobile() ? [7, 14] : [9, 21];
      list = Array.from({ length: n }, (_, i) => {
        const r = rnd(big[0], big[1]), x = rnd(r, W - r), y = -rnd(20, H * 1.2) - i * 6;
        return { x, y, px: x + rnd(-1, 1), py: y, r, a: rnd(0, 6.28), im: srcs[i % 6] };
      });
    };
    const step = dt => {
      const G = 2200 * dt * dt, now = performance.now();
      for (const c of list) {
        const vx = (c.x - c.px) * .992, vy = (c.y - c.py) * .992;
        c.px = c.x; c.py = c.y; c.x += vx; c.y += vy + G;
        // la souris pousse les miettes
        const dx = c.x - mouse.x, dy = c.y - mouse.y, d2 = dx * dx + dy * dy, R = 70 + c.r;
        if (d2 < R * R && now - mouse.t < 120) {
          const d = Math.sqrt(d2) || 1, f = (R - d) / R;
          c.x += dx / d * f * 6 + mouse.vx * .06 * f; c.y += dy / d * f * 6 + mouse.vy * .06 * f - f * 3;
        }
      }
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < list.length; i++) {
          const a = list[i];
          for (let j = i + 1; j < list.length; j++) {
            const b = list[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r;
            if (dx > m || dx < -m || dy > m || dy < -m) continue;
            const d2 = dx * dx + dy * dy;
            if (d2 < m * m && d2 > .01) { const d = Math.sqrt(d2), o = (m - d) / d * .5; a.x -= dx * o; a.y -= dy * o; b.x += dx * o; b.y += dy * o; }
          }
          if (a.y > floor - a.r) { a.y = floor - a.r; a.px += (a.x - a.px) * .35; a.py = a.y + (a.y - a.py) * .3; }
          if (a.x < a.r) { a.x = a.r; a.px = a.x + (a.x - a.px) * .5; }
          if (a.x > W - a.r) { a.x = W - a.r; a.px = a.x + (a.x - a.px) * .5; }
        }
      }
      for (const c of list) c.a += (c.x - c.px) / c.r;
    };
    const draw = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (const c of list) {
        if (c.y < -c.r || !c.im.complete) continue;
        g.save(); g.translate(c.x, c.y); g.rotate(c.a);
        const s = c.r * 2.3; g.drawImage(c.im, -s / 2, -s / 2, s, s); g.restore();
      }
    };
    const loop = now => {
      const dt = Math.min(.1, (now - last) / 1000) || 1 / 60; last = now;
      const n = Math.max(1, Math.round(dt * 120));
      for (let i = 0; i < n; i++) step(1 / 120);
      draw();
      if (running) raf = requestAnimationFrame(loop);
    };
    addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      mouse.vx = x - mouse.x; mouse.vy = y - mouse.y; mouse.x = x; mouse.y = y; mouse.t = performance.now();
    }, { passive: true });
    addEventListener('resize', () => { if (started) { size(); draw(); } });
    return {
      start() { if (!started) { started = true; size(); make(); } if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); } },
      stop() { running = false; cancelAnimationFrame(raf); },
      still() { started = true; size(); make(); list.forEach(c => { c.y = c.py = rnd(0, floor); }); for (let i = 0; i < 900; i++) step(1 / 120); draw(); }
    };
  })();

  if (reduce) {
    addEventListener('scroll', headerTone, { passive: true });
    addEventListener('load', () => setTimeout(crumbs.still, 100));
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
      if (id.length < 2) return lenis.scrollTo(0, { duration: 1.8 });
      const t = $(id); if (t) lenis.scrollTo(t, { duration: 1.6 });
    }));
  }
  gsap.ticker.add(headerTone);

  // Curseur : un point qui grossit au-dessus du cookie
  if (fine) {
    const cur = $('.cursor');
    const xTo = gsap.quickTo(cur, 'x', { duration: .2, ease: 'power3' }), yTo = gsap.quickTo(cur, 'y', { duration: .2, ease: 'power3' });
    addEventListener('pointermove', e => {
      document.body.classList.add('has-cursor'); xTo(e.clientX); yTo(e.clientY);
      document.body.classList.toggle('on-ink', toneAt(e.clientX, e.clientY) === 'dark');
      document.body.classList.toggle('on-cookie', !!(e.target.closest && e.target.closest('.hero-cookie')));
    }, { passive: true });
  }

  // Les traits dessinés à la main sont prêts à être tracés
  $$('.draw').forEach(p => { const l = p.getTotalLength(); gsap.set(p, { strokeDasharray: l, strokeDashoffset: l }); });

  // Découpe un texte en lettres
  const split = el => { const t = el.textContent; el.textContent = ''; return [...t].map(c => { const s = document.createElement('span'); s.className = 'l'; s.textContent = c === ' ' ? ' ' : c; el.append(s); return s; }); };

  /* ───── 0. Préchauffage : 0 → 180°, puis le rideau se lève avec un bord arrondi ───── */
  const four = $('.four'), heat = { t: 0 };
  if (lenis) lenis.stop(); else document.body.style.overflow = 'hidden';
  const intro = gsap.timeline({ paused: true });
  gsap.timeline()
    .to(heat, { t: 180, duration: 1.25, ease: 'power2.inOut', onUpdate: () => { $('.four-n').textContent = Math.round(heat.t); } })
    .to('.four-bar i', { scaleX: 1, duration: 1.25, ease: 'power2.inOut' }, 0)
    .to('.four > *', { y: -40, opacity: 0, duration: .4, stagger: .05, ease: 'power2.in' }, '+=.1')
    .fromTo(four, { clipPath: 'ellipse(150% 150% at 50% 0%)' }, { clipPath: 'ellipse(150% 0% at 50% 0%)', duration: 1, ease: 'power3.inOut',
      onStart: () => intro.play() }, '-=.15')
    .add(() => { four.remove(); if (lenis) lenis.start(); else document.body.style.overflow = ''; });

  /* ───── 1. Accueil : les lettres tombent, le cookie roule jusqu'à sa place ───── */
  const letters = split(word); fit();
  const cookie = $('.hero-cookie');
  const radius = () => cookie.offsetWidth / 2;
  const roll = { x: innerWidth * .75 };
  const placeCookie = (x, y = 0) => gsap.set(cookie, { x, y, rotation: x / radius() * 180 / Math.PI });
  placeCookie(roll.x);
  intro.from(letters, { yPercent: -130, rotate: () => rnd(-14, 14), opacity: 0, duration: 1.1, stagger: .07, ease: 'bounce.out' }, .15)
    .to(roll, { x: 0, duration: 1.7, ease: 'power3.out', onUpdate: () => placeCookie(roll.x) }, .4)
    .from('.sticker', { scale: 1.8, rotate: -30, opacity: 0, duration: .5, ease: 'back.out(2.2)' }, 1.65)
    .from('.hero-line, .hero-down, .top > *', { y: 20, opacity: 0, duration: .8, stagger: .05, ease: 'power4.out' }, 1.2)
    .from('.note-hero', { opacity: 0, duration: .3 }, 1.95)
    .to('.note-hero .draw', { strokeDashoffset: 0, duration: .6, stagger: .25, ease: 'power2.inOut' }, 2)
    .to('.u .draw', { strokeDashoffset: 0, duration: .6, stagger: .2, ease: 'power2.inOut' }, 2.15);

  // Un clic sur le cookie : il croque, les miettes giclent
  const sprites = [1, 2, 3, 4, 5, 6].map(i => `img/miette${i}.webp`);
  cookie.addEventListener('click', e => {
    const r = cookie.getBoundingClientRect();
    const x0 = e.clientX || r.left + r.width / 2, y0 = e.clientY || r.top + r.height / 2;
    gsap.fromTo(cookie.firstElementChild, { scale: .9 }, { scale: 1, duration: .8, ease: 'elastic.out(1.2,.35)' });
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('img'); b.className = 'bit'; b.src = sprites[i % 6]; b.alt = '';
      b.style.width = rnd(10, 26) + 'px'; document.body.append(b);
      const dx = rnd(-260, 260), up = rnd(60, 220), t = rnd(.9, 1.4);
      gsap.set(b, { x: x0, y: y0, rotation: rnd(0, 360) });
      gsap.to(b, { x: x0 + dx, rotation: '+=' + rnd(-540, 540), duration: t, ease: 'none' });
      gsap.to(b, { y: y0 - up, duration: t * .32, ease: 'power2.out' });
      gsap.to(b, { y: innerHeight + 60, duration: t * .68, delay: t * .32, ease: 'power2.in', onComplete: () => b.remove() });
    }
  });

  // Au défilement : le cookie repart en roulant vers la droite, la gommette s'envole
  const out = { p: 0 };
  gsap.to(out, { p: 1, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 },
    onUpdate: () => { if (roll.x === 0 || out.p > 0) placeCookie(out.p * innerWidth * .6, out.p * out.p * innerHeight * .45); } });
  gsap.to('.sticker', { y: -140, rotate: 50, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '45% top', scrub: true } });
  gsap.to('.note-hero', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '5% top', end: '25% top', scrub: true } });
  gsap.to(letters, { yPercent: i => 18 + i * 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // La vitesse du défilement étire les grands mots, comme une pâte
  const stretch = gsap.quickTo(word, 'scaleY', { duration: .5, ease: 'power3' });
  const skews = $$('.dd-bg, .cou-title, .foot-big').map(el => gsap.quickTo(el, 'skewX', { duration: .6, ease: 'power3' }));
  let vel = 0;
  ScrollTrigger.create({ onUpdate: s => { vel = gsap.utils.clamp(-3000, 3000, s.getVelocity()); } });
  gsap.ticker.add(() => {
    vel *= .9;   // revient au repos quand on s'arrête
    stretch(1 + Math.abs(vel) / 3000 * .28); skews.forEach(f => f(-vel / 3000 * 9));
  });

  /* ───── 2. Le cookie éclaté : il arrive en roulant, se brise, montre ce qu'il contient ───── */
  const dd = $('.dedans'), ddPin = $('.dd-pin'), ddCookie = $('.dd-cookie');
  const labels = $$('.dd-labels li'), N = labels.length;
  const cx = 49, cy = 51, base = rnd(0, Math.PI * 2);
  const angles = Array.from({ length: N }, (_, i) => base + i * Math.PI * 2 / N + rnd(-.2, .2));
  // chaque fissure part du centre en zigzag ; deux morceaux voisins partagent la même fissure
  const cracks = angles.map(a => {
    const pts = [[cx, cy]];
    for (let k = 1; k <= 4; k++) { const rr = k * 13, j = rnd(-.22, .22); pts.push([cx + Math.cos(a + j) * rr, cy + Math.sin(a + j) * rr]); }
    pts.push([cx + Math.cos(a) * 95, cy + Math.sin(a) * 95]);
    return pts;
  });
  const shards = angles.map((a, i) => {
    const b = i === N - 1 ? angles[0] + Math.PI * 2 : angles[i + 1];
    const arc = []; for (let t = 0; t <= 6; t++) { const u = a + (b - a) * t / 6; arc.push([cx + Math.cos(u) * 95, cy + Math.sin(u) * 95]); }
    const poly = [...cracks[i], ...arc, ...cracks[(i + 1) % N].slice().reverse()];
    const el = document.createElement('div'); el.className = 'sh';
    el.style.clipPath = `polygon(${poly.map(p => p[0].toFixed(1) + '% ' + p[1].toFixed(1) + '%').join(',')})`;
    ddCookie.append(el);
    return { el, mid: (a + b) / 2 };
  });
  const bits = Array.from({ length: 14 }, (_, i) => { const im = document.createElement('img'); im.className = 'ck'; im.src = sprites[i % 6]; im.alt = ''; ddCookie.append(im); return im; });

  // place les étiquettes autour du cookie, dans la direction de leur morceau
  const placeLabels = () => {
    const W = ddPin.clientWidth, H = ddPin.clientHeight, m = mobile();
    const rx = m ? W * .3 : Math.min(W * .34, ddCookie.offsetWidth * 1.08), ry = m ? H * .32 : H * .37;
    if (m) {   // téléphone : le cookie en haut, les étiquettes rangées en deux colonnes dessous
      const rowH = Math.max(...labels.map(l => l.offsetHeight)) + 10, y0 = Math.min(H * .6, H - 3 * rowH - 50);
      labels.forEach((li, i) => gsap.set(li, { x: i % 2 ? W * .52 : 16, y: y0 + Math.floor(i / 2) * rowH }));
      return;
    }
    labels.forEach((li, i) => {
      const a = shards[i].mid, c = Math.cos(a), s = Math.sin(a);
      let x = W / 2 + c * rx, y = H / 2 + s * ry;
      const w = li.offsetWidth, h = li.offsetHeight;
      x = c < -.2 ? x - w : c > .2 ? x : x - w / 2;
      y = s < -.2 ? y - h : s > .2 ? y : y - h / 2;
      const pad = m ? 14 : 30;
      gsap.set(li, { x: gsap.utils.clamp(pad, W - w - pad, x), y: gsap.utils.clamp(m ? 70 : 90, H - h - (m ? 70 : 40), y) });
    });
  };
  placeLabels();
  addEventListener('resize', placeLabels);

  const ddR = () => ddCookie.offsetWidth / 2;
  const ddRoll = { x: -1 };
  const placeDd = () => gsap.set(ddCookie, { x: ddRoll.x * innerWidth * .7, rotation: ddRoll.x * innerWidth * .7 / ddR() * 180 / Math.PI });
  placeDd();
  const disc = $('.dd-disc');
  const ddTl = gsap.timeline({ defaults: { ease: 'none' },
    scrollTrigger: { trigger: dd, start: 'top top', end: () => '+=' + innerHeight * 2.8, pin: ddPin, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1,
      onUpdate: s => { dd.dataset.tone = s.progress > .93 ? 'dark' : 'light'; } } });
  // il arrive en roulant pendant que la section monte (pas d'écran vide)
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: dd, start: 'top 85%', end: 'top top', scrub: .8 } })
    .to(ddRoll, { x: 0, duration: 1, ease: 'power2.out', onUpdate: placeDd }, 0)
    .from('.dd-bg span', { xPercent: i => i ? 40 : -40, opacity: 0, duration: 1, ease: 'power2.out' }, 0);
  ddTl.to({}, { duration: .25 })
    // il se brise
    .to(shards.map(s => s.el), { x: i => Math.cos(shards[i].mid) * ddR() * (mobile() ? .45 : .7), y: i => Math.sin(shards[i].mid) * ddR() * (mobile() ? .45 : .7),
      rotation: () => rnd(-28, 28), scale: .92, duration: 1.4, ease: 'power3.out' }, .25)
    .fromTo(bits, { x: 0, y: 0, scale: .4, opacity: 0 }, { x: () => rnd(-1, 1) * ddR() * 1.6, y: () => rnd(-1, 1) * ddR() * 1.4, rotation: () => rnd(-360, 360), scale: () => rnd(.7, 1.6), opacity: 1, duration: 1.4, ease: 'power3.out' }, .25)
    .to('.dd-bg', { opacity: .3, duration: .6 }, .25)
    .from(labels, { opacity: 0, y: '+=30', duration: .6, stagger: .12, ease: 'power2.out' }, .6)
    // il se recolle
    .to(labels, { opacity: 0, duration: .4, stagger: .04 }, 2.6)
    .to(shards.map(s => s.el), { x: 0, y: 0, rotation: 0, scale: 1, duration: 1, ease: 'power3.inOut' }, 2.7)
    .to(bits, { x: 0, y: 0, scale: .3, opacity: 0, duration: .9, ease: 'power3.in' }, 2.7)
    .to('.dd-bg', { opacity: 0, duration: .6 }, 2.9)
    .from('.dd-end', { opacity: 0, y: 30, duration: .5 }, 3.4)
    // un disque bleu sort du cookie et avale l'écran
    .to('.dd-end', { opacity: 0, duration: .3 }, 4.2)
    .to(ddCookie, { scale: .2, opacity: 0, duration: .7, ease: 'power2.in' }, 4.2)
    .to(disc, { scale: () => Math.hypot(innerWidth, innerHeight) / 10 * 1.08, duration: 1, ease: 'power2.in' }, 4.35);

  /* ───── 3. Le comptoir : un cookie par écran, toute la page change de couleur ───── */
  const menu = $('.menu'), items = $$('.mn-it'), dots = $$('.mn-dots i'), mnI = $('.mn-i');
  const parts = items.map(it => ({ it, name: split($('.mn-name', it)), img: $('.mn-img', it), txt: [$('.mn-d', it), $('.mn-p', it)],
    bg: it.style.getPropertyValue('--bg').trim(), fg: it.style.getPropertyValue('--fg').trim(), tone: it.dataset.tone }));
  gsap.set(menu, { backgroundColor: parts[0].bg, color: parts[0].fg });
  // chaque couleur arrive en cercle qui s'ouvre depuis le cookie (pas de mélange grisâtre entre deux couleurs)
  const mnPin = $('.mn-pin');
  const wipes = parts.map((p, i) => { if (!i) return null; const w = document.createElement('i'); w.className = 'mn-wipe'; w.style.background = p.bg; mnPin.insertBefore(w, $('.mn-list', mnPin)); return w; });
  gsap.set(items, { visibility: 'visible' });
  parts.forEach((p, i) => { if (i) { gsap.set(p.name, { yPercent: 140 }); gsap.set(p.img, { y: innerHeight, rotation: -120, scale: .7 }); gsap.set(p.txt, { opacity: 0, y: 30 }); } });
  const STEP = 1.6;
  let cur = -1;
  const setCur = i => { if (i === cur) return; cur = i; mnI.textContent = String(i + 1).padStart(2, '0'); dots.forEach((d, k) => d.classList.toggle('on', k === i)); menu.dataset.tone = parts[i].tone; };
  setCur(0);
  const mnTl = gsap.timeline({ defaults: { ease: 'none' },
    scrollTrigger: { trigger: menu, start: 'top top', end: () => '+=' + innerHeight * (parts.length - .2), pin: '.mn-pin', scrub: .7, invalidateOnRefresh: true, anticipatePin: 1 },
    onUpdate: () => setCur(Math.max(0, Math.min(parts.length - 1, Math.floor((mnTl.time() - .4 + STEP * .55) / STEP)))) });
  mnTl.to({}, { duration: .4 });
  // le premier cookie entre en tournant pendant que le disque bleu l'amène
  gsap.from(parts[0].img, { rotation: -60, scale: .6, ease: 'none', scrollTrigger: { trigger: menu, start: 'top bottom', end: 'top top', scrub: .7 } });
  gsap.from(parts[0].name, { yPercent: 110, stagger: .04, ease: 'power3.out', scrollTrigger: { trigger: menu, start: 'top bottom', end: 'top 35%', scrub: .7 } });
  for (let i = 1; i < parts.length; i++) {
    const a = parts[i - 1], b = parts[i], at = (i - 1) * STEP + .4;
    mnTl.to(a.name, { yPercent: -140, duration: .6, stagger: .03, ease: 'power2.in' }, at)
      .to(a.img, { y: () => -innerHeight, rotation: 140, scale: .7, duration: .8, ease: 'power2.in' }, at)
      .to(a.txt, { opacity: 0, y: -20, duration: .3 }, at)
      .fromTo(wipes[i], { clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(75% at 50% 55%)', duration: .8, ease: 'power2.inOut' }, at + .2)
      .to(menu, { color: b.fg, duration: .4 }, at + .45)
      .to(b.name, { yPercent: 0, duration: .7, stagger: .035, ease: 'power3.out' }, at + .55)
      .to(b.img, { y: 0, rotation: 0, scale: 1, duration: .9, ease: 'back.out(1.3)' }, at + .45)
      .to(b.txt, { opacity: 1, y: 0, duration: .5, ease: 'power2.out' }, at + .9)
      .to({}, { duration: .3 }, at + 1.3);
  }

  /* ───── 4. Chiffres : ils montent en escalier et comptent ───── */
  gsap.from('.c-big', { yPercent: 60, opacity: 0, duration: 1.1, stagger: .15, ease: 'power3.out', scrollTrigger: { trigger: '.chiffres', start: 'top 70%' } });
  $$('.cnt').forEach((n, i) => { const to = +n.textContent, o = { v: 0 }; n.textContent = '0';
    gsap.to(o, { v: to, duration: 1.8, delay: i * .15, ease: 'power3.out', onUpdate: () => { n.textContent = Math.round(o.v); }, scrollTrigger: { trigger: '.chiffres', start: 'top 65%' } }); });
  $$('.c .note').forEach(n => gsap.fromTo(n, { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0% -20% 0)', duration: 1.1, ease: 'power1.inOut', scrollTrigger: { trigger: n, start: 'top 85%' } }));
  gsap.to('.chiffres .c', { y: i => -30 * (i + 1), ease: 'none', scrollTrigger: { trigger: '.chiffres', start: 'top top', end: 'bottom top', scrub: true } });

  /* ───── 5. Coulisses : les photos sont jetées une à une sur la table ───── */
  const phs = $$('.ph');
  const couTl = gsap.timeline({ defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.coulisses', start: 'top top', end: () => '+=' + innerHeight * 2, pin: '.cou-pin', scrub: .7, invalidateOnRefresh: true, anticipatePin: 1 } });
  gsap.from('.cou-title', { scale: 1.6, opacity: 0, ease: 'power2.out', scrollTrigger: { trigger: '.coulisses', start: 'top 85%', end: 'top top', scrub: .7 } });
  phs.forEach((p, i) => {
    const r = parseFloat(p.style.getPropertyValue('--r')) || 0, side = i % 2 ? 1 : -1, fx = rnd(.6, .9), fy = rnd(.3, .8), spin = rnd(70, 140);
    couTl.fromTo(p, { x: () => side * innerWidth * fx, y: () => innerHeight * fy, rotation: r + side * spin, scale: 1.35 },
      { x: 0, y: 0, rotation: r, scale: 1, duration: .7, ease: 'power3.out' }, .05 + i * .45);
  });
  couTl.to({}, { duration: .4 });

  /* ───── 6. Commander : le titre monte, le ticket s'imprime ───── */
  gsap.from('.cmd-title', { yPercent: 30, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.commande', start: 'top 70%' } });
  gsap.from('.commande .btn', { y: 30, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.commande', start: 'top 55%' } });
  gsap.fromTo('.ticket', { clipPath: 'inset(0 0 100% 0)', y: -60 }, { clipPath: 'inset(0 0 0% 0)', y: 0, ease: 'none',
    scrollTrigger: { trigger: '.commande', start: 'top 70%', end: 'center 55%', scrub: .5 } });

  /* ───── Fin : le texte monte, les miettes tombent et s'entassent ───── */
  gsap.from('.foot-big', { yPercent: 30, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.foot', start: 'top 80%' } });
  gsap.from('.foot-note', { opacity: 0, duration: .6, delay: 1.4, scrollTrigger: { trigger: '.foot', start: 'top 50%' } });
  ScrollTrigger.create({ trigger: '.foot', start: 'top 55%', end: 'bottom top', onEnter: crumbs.start, onEnterBack: crumbs.start, onLeaveBack: crumbs.stop });

  document.addEventListener('visibilitychange', () => document.hidden ? gsap.ticker.sleep() : gsap.ticker.wake());
  addEventListener('load', () => { fit(); placeLabels(); ScrollTrigger.refresh(); });
})();
