/* Miette, pâtisserie : le cookie qui roule, les nouveautés qui arrivent une à une,
   la carte où chaque pâtisserie remplace la précédente, les miettes qui tombent pour de vrai. */
(() => {
  const html = document.documentElement;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = () => innerWidth <= 700;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  if (typeof gsap === 'undefined') html.classList.replace('fx', 'calme');
  const reduce = html.classList.contains('calme');

  // Ouvert ou fermé, selon l'heure réelle à Lyon
  (() => {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
    const d = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
    const hours = { 0: [8, 13], 2: [8, 19], 3: [8, 19], 4: [8, 19], 5: [8, 19], 6: [8, 19] };
    const o = hours[d], txt = $('.open-txt');
    txt.textContent = o && h >= o[0] && h < o[1] ? `Ouvert jusqu'à ${o[1]}h` : d === 1 ? 'Fermé le lundi' : 'Fermé, à demain 8h';
  })();

  // En-tête : transparent sur l'accueil, blanc ensuite ; il se cache en descendant
  const top = $('.top'), hero = $('.hero');
  let lastY = scrollY;
  const headerState = () => {
    const y = scrollY;
    top.classList.toggle('solid', y > hero.offsetHeight - 80);
    if (Math.abs(y - lastY) > 4) { top.classList.toggle('hide', y > lastY && y > 160); lastY = y; }
  };
  addEventListener('scroll', headerState, { passive: true });
  headerState();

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

  // Découpe un texte en mots puis en lettres (les mots ne se coupent jamais)
  const split = el => {
    const words = el.textContent.trim().split(/\s+/); el.textContent = ''; const out = [];
    words.forEach((w, i) => {
      const ws = document.createElement('span'); ws.className = 'w';
      [...w].forEach(c => { const s = document.createElement('span'); s.className = 'l'; s.textContent = c; ws.append(s); out.push(s); });
      el.append(ws); if (i < words.length - 1) el.append(' ');
    });
    return out;
  };

  /* ───── 1. Accueil : le cookie géant arrive en roulant, rebondit, et se pose ───── */
  const cookie = $('.hero-cookie'), shadow = $('.ck-shadow'), stage = $('.stage');
  const radius = () => cookie.offsetWidth / 2;
  const roll = { x: 0, y: 0 };
  const placeCookie = () => {
    gsap.set(cookie, { x: roll.x, y: roll.y, rotation: roll.x / radius() * 180 / Math.PI });
    const lift = Math.max(0, -roll.y) / radius();
    gsap.set(shadow, { x: roll.x, scaleX: 1 - lift * .4, opacity: 1 - lift * .8 });
  };
  roll.x = innerWidth - stage.getBoundingClientRect().left + 40; placeCookie();
  gsap.timeline({ delay: .1 })
    .from('.top > *', { y: -20, opacity: 0, duration: .8, stagger: .06, ease: 'power3.out' }, 0)
    .from('.hero .kicker', { y: 16, opacity: 0, duration: .7, ease: 'power3.out' }, .15)
    .from('.h1 .ln > *', { yPercent: 110, duration: 1.1, stagger: .12, ease: 'power4.out' }, .2)
    .from('.hero-p, .hero-txt .btn', { y: 24, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out' }, .55)
    // il arrive de la droite en roulant, dépasse un peu, revient, puis se pose
    .to(roll, { x: -radius() * .35, duration: 1.9, ease: 'power3.out', onUpdate: placeCookie }, .35)
    .to(roll, { x: 0, duration: 1.1, ease: 'power2.inOut', onUpdate: placeCookie }, 2.25)
    // en se posant, des miettes s'échappent sur le sol
    .from('.scatter img', { y: -160, x: () => rnd(-80, 80), opacity: 0, rotation: '+=220', duration: 1, stagger: .06, ease: 'bounce.out' }, 1.1)
    .from('.ck-note', { opacity: 0, y: 10, duration: .6, ease: 'power2.out' }, 2.9);

  // au repos, il respire un peu (petit bercement) et suit la souris
  if (fine) {
    const rx = gsap.quickTo(cookie.firstElementChild, 'rotationY', { duration: .8, ease: 'power3' }), ry = gsap.quickTo(cookie.firstElementChild, 'rotationX', { duration: .8, ease: 'power3' });
    gsap.set(stage, { perspective: 900 });
    hero.addEventListener('pointermove', e => { rx((e.clientX / innerWidth - .5) * 18); ry(-(e.clientY / innerHeight - .5) * 14); });
  }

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

  // Au défilement : le cookie repart en roulant vers la droite et descend la pente
  const out = { p: 0 };
  gsap.to(out, { p: 1, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .6 },
    onUpdate: () => { roll.x = out.p * innerWidth * .8; roll.y = out.p * out.p * innerHeight * .3; placeCookie(); } });
  gsap.to('.ck-note', { opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: '2% top', end: '15% top', scrub: true } });
  gsap.to('.hero-txt', { y: -60, opacity: .2, ease: 'none', scrollTrigger: { trigger: hero, start: '20% top', end: 'bottom top', scrub: true } });

  /* ───── 2. Nouveautés : les cartes arrivent l'une après l'autre ───── */
  gsap.from('.news-intro > *', { y: 30, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.news', start: 'top 72%' } });
  const cards = $$('.card');
  const cardTl = gsap.timeline({ scrollTrigger: { trigger: '.news-cards', start: 'top 78%' } });
  cards.forEach((c, i) => {
    cardTl.fromTo($('.card-im', c), { clipPath: 'inset(100% 0 0 0)', y: 60 }, { clipPath: 'inset(0% 0 0 0)', y: 0, duration: 1.1, ease: 'power4.out' }, i * .28)
      .from($('img', c), { scale: 1.3, duration: 1.4, ease: 'power3.out' }, i * .28)
      .from($('figcaption', c), { y: 14, opacity: 0, duration: .7, ease: 'power3.out' }, i * .28 + .5);
  });

  /* ───── 3. La carte : une pâtisserie par écran, la couleur s'ouvre en cercle ───── */
  const menu = $('.menu'), items = $$('.mn-it'), dots = $$('.mn-dots i'), mnI = $('.mn-i');
  const parts = items.map(it => ({ it, name: split($('.mn-name', it)), img: $('.mn-img', it), txt: [$('.mn-d', it), $('.mn-p', it)],
    bg: it.style.getPropertyValue('--bg').trim(), fg: it.style.getPropertyValue('--fg').trim() }));
  gsap.set(menu, { backgroundColor: parts[0].bg, color: parts[0].fg });
  const mnPin = $('.mn-pin');
  const wipes = parts.map((p, i) => { if (!i) return null; const w = document.createElement('i'); w.className = 'mn-wipe'; w.style.background = p.bg; mnPin.insertBefore(w, $('.mn-list', mnPin)); return w; });
  gsap.set(items, { visibility: 'visible' });
  parts.forEach((p, i) => { if (i) { gsap.set(p.name, { yPercent: 120 }); gsap.set(p.img, { y: innerHeight, rotation: -40, scale: .7 }); gsap.set(p.txt, { opacity: 0, y: 30 }); } });
  const STEP = 1.6;
  let cur = -1;
  const setCur = i => { if (i === cur) return; cur = i; mnI.textContent = String(i + 1).padStart(2, '0'); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
  setCur(0);
  const mnTl = gsap.timeline({ defaults: { ease: 'none' },
    scrollTrigger: { trigger: menu, start: 'top top', end: () => '+=' + innerHeight * (parts.length - .2), pin: mnPin, scrub: .7, invalidateOnRefresh: true, anticipatePin: 1 },
    onUpdate: () => setCur(Math.max(0, Math.min(parts.length - 1, Math.floor((mnTl.time() - .4 + STEP * .55) / STEP)))) });
  mnTl.to({}, { duration: .4 });
  // la première arrive pendant que la section monte (pas d'écran vide)
  gsap.from(parts[0].img, { y: 160, rotation: -20, scale: .8, ease: 'none', scrollTrigger: { trigger: menu, start: 'top bottom', end: 'top top', scrub: .7 } });
  gsap.from(parts[0].name, { yPercent: 110, stagger: .03, ease: 'power3.out', scrollTrigger: { trigger: menu, start: 'top 80%', end: 'top 20%', scrub: .7 } });
  for (let i = 1; i < parts.length; i++) {
    const a = parts[i - 1], b = parts[i], at = (i - 1) * STEP + .4;
    mnTl.to(a.name, { yPercent: -120, duration: .6, stagger: .02, ease: 'power2.in' }, at)
      .to(a.img, { y: () => -innerHeight * 1.25, rotation: 40, scale: .7, duration: .8, ease: 'power2.in' }, at)
      .to(a.txt, { opacity: 0, y: -20, duration: .3 }, at)
      .fromTo(wipes[i], { clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(75% at 50% 55%)', duration: .8, ease: 'power2.inOut' }, at + .2)
      .to(menu, { color: b.fg, duration: .4 }, at + .45)
      .to(b.name, { yPercent: 0, duration: .7, stagger: .025, ease: 'power3.out' }, at + .55)
      .to(b.img, { y: 0, rotation: 0, scale: 1, duration: .9, ease: 'back.out(1.3)' }, at + .45)
      .to(b.txt, { opacity: 1, y: 0, duration: .5, ease: 'power2.out' }, at + .9)
      .to({}, { duration: .3 }, at + 1.3);
  }

  /* ───── 4. Nos rayons : les photos se dévoilent l'une après l'autre ───── */
  $$('.tile').forEach((t, i) => {
    const im = $('.tile-im', t);
    gsap.timeline({ scrollTrigger: { trigger: t, start: 'top 85%' }, delay: (i % 3) * .15 })
      .fromTo(im, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: 'power4.inOut' })
      .from($('img', im), { scale: 1.25, duration: 1.6, ease: 'power3.out' }, .1)
      .from($('span', t), { y: 12, opacity: 0, duration: .6, ease: 'power3.out' }, .7);
    gsap.to($('img', im), { yPercent: -6, ease: 'none', scrollTrigger: { trigger: t, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ───── Fin : le texte monte, les miettes tombent et s'entassent ───── */
  gsap.from('.foot-big', { yPercent: 30, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.foot', start: 'top 75%' } });
  gsap.from('.foot-info p', { y: 20, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.foot', start: 'top 65%' } });
  gsap.from('.foot-note', { opacity: 0, duration: .6, delay: 1.4, scrollTrigger: { trigger: '.foot', start: 'top 50%' } });
  ScrollTrigger.create({ trigger: '.foot', start: 'top 55%', end: 'bottom top', onEnter: crumbs.start, onEnterBack: crumbs.start, onLeaveBack: crumbs.stop });

  document.addEventListener('visibilitychange', () => document.hidden ? gsap.ticker.sleep() : gsap.ticker.wake());
  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
