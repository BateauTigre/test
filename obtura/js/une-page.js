/* Obtura en une page (18/12/2026) : tout ce qui vit sous le carrousel.
   - Fluid Image Reveal : shader d'Originkit (collé par Gabriel), porté sans bibliothèque, un seul contexte WebGL partagé
     par toutes les images ; chaque image est dessinée puis copiée dans sa propre toile pendant son animation seulement.
   - Barre d'encre et étiquettes qui se décodent : d'après Mask Decode Reveal, Scribble Ring, Line-by-Line Handoff et
     Shared Element Transition, Effect Atlas. Copyright (c) 2026 PROJECT Y/O. Effect Atlas License 1.0 (effectatlas.com/license).
     Code réécrit pour ce site.
   - Vue projet : le cycle leave / enter de Barba.js (barba.hooks, transitions à promesses, historique), en version mini. */
(() => {
  'use strict';
  const html = document.documentElement;
  html.classList.add('js-lab');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = () => innerWidth <= 860;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const $ = id => document.getElementById(id);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const EASE = 'cubic-bezier(.22,1,.36,1)', EASE_IO = 'cubic-bezier(.62,0,.14,1)';
  const anim = (el, kf, o) => el.animate(kf, Object.assign({ fill: 'both', easing: EASE }, o)).finished.catch(() => {});

  /* ================================================================
     1. Le révélateur : Fluid Image Reveal, un seul WebGL pour tout
     ================================================================ */
  const Reveal = (() => {
    const VS = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
    const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform float uProgress; uniform vec2 uSize; uniform vec2 uImageSize; uniform sampler2D uTexture; uniform int uBlobCount;
#define PI 3.1415926538
#define TWO_PI 6.28318530718
float noise(vec2 point){ float angle = atan(point.y, point.x) + uProgress * PI;
  float w0 = (cos(angle) + 1.) / 2.; float w1 = (sin(2. * angle) + 1.) / 2.; float w2 = (cos(3. * angle) + 1.) / 2.;
  return (w0 + w1 + w2) / 3.; }
/* même courbe que log(exp(-ka) + exp(-kb)) / -k, écrite pour ne jamais déborder */
float softMin(float a, float b, float k){ return min(a, b) - log(1. + exp(-k * abs(a - b))) / k; }
float circleSDF(vec2 pos, float rad){ float a = sin(uProgress * .2) * .25; float amt = .5 + a; return length(pos) + noise(pos) * rad * amt; }
void main(){
  vec2 cover = vUv;
  float ca = uSize.x / uSize.y, ia = uImageSize.x / uImageSize.y; vec2 sc = vec2(1.);
  if (ca > ia) sc.y = ia / ca; else sc.x = ca / ia;
  cover = (vUv - .5) * sc + .5;
  vec4 tex = texture2D(uTexture, cover);
  vec2 coords = vUv * uSize; vec2 center = .5 * uSize;
  float t = pow(uProgress, 2.5);
  float rad = t * length(uSize);
  float circle = circleSDF(coords - center, rad);
  float k = 50. / max(uSize.x, uSize.y);
  int extra = uBlobCount - 1;
  for (int i = 0; i < 20; i++) {
    if (i >= extra) break;
    float idx = float(i), total = float(extra);
    float jitter = fract(sin(idx * 127.1 + 311.7) * 43758.5453) * .5 - .25;
    float angle = idx * TWO_PI / max(total, 1.) + jitter;
    float distRatio = .25 + .2 * fract(sin(idx * 43.3) * 12345.6);
    vec2 off = vec2(cos(angle), sin(angle)) * distRatio * min(uSize.x, uSize.y);
    vec2 q = coords - center - off;
    circle = softMin(circle, length(q) + noise(q) * rad * .4, k);
  }
  gl_FragColor = tex * step(circle, rad);
}`;
    let gl = null, glc = null, prog, U = {}, ok = false;
    const MAXW = 1800, MAXH = 1400;
    try {
      glc = document.createElement('canvas'); glc.width = MAXW; glc.height = MAXH;
      gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
      if (gl) {
        const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
        prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
        gl.useProgram(prog);
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ['uProgress', 'uSize', 'uImageSize', 'uTexture', 'uBlobCount'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.clearColor(0, 0, 0, 0);
        ok = true;
      }
    } catch (e) { ok = false; }

    const texCache = new Map();
    const texFor = img => {
      let t = texCache.get(img.currentSrc || img.src); if (t) return t;
      t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      t.w = img.naturalWidth; t.h = img.naturalHeight; texCache.set(img.currentSrc || img.src, t); return t;
    };

    const items = new Set();       // en cours d'animation
    let raf = 0;
    const easeOut = (() => { // cubic-bezier(0, 0, .58, 1), l'« easeOut » du composant d'origine
      const x1 = 0, y1 = 0, x2 = .58, y2 = 1, cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
      return p => { let t = p; for (let i = 0; i < 8; i++) { const x = ((ax * t + bx) * t + cx) * t - p, d = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(x) < 1e-4 || Math.abs(d) < 1e-6) break; t -= x / d; } t = clamp(t); return ((ay * t + by) * t + cy) * t; };
    })();

    function draw(it, progress) {
      const r = it.el.getBoundingClientRect(); const w = r.width, h = r.height; if (w < 2 || h < 2) return;
      const pr = Math.min(window.devicePixelRatio || 1, narrow() ? 1.25 : 1.5, MAXW / w, MAXH / h);
      const pw = Math.max(1, Math.round(w * pr)), ph = Math.max(1, Math.round(h * pr));
      if (it.cv.width !== pw || it.cv.height !== ph) { it.cv.width = pw; it.cv.height = ph; }
      gl.viewport(0, 0, pw, ph);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.uniform1f(U.uProgress, progress); gl.uniform2f(U.uSize, w, h); gl.uniform2f(U.uImageSize, it.tex.w, it.tex.h);
      gl.uniform1i(U.uTexture, 0); gl.uniform1i(U.uBlobCount, narrow() ? 14 : 20);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      it.ctx.clearRect(0, 0, pw, ph);
      it.ctx.drawImage(glc, 0, MAXH - ph, pw, ph, 0, 0, pw, ph);
    }
    function loop(now) {
      raf = 0;
      items.forEach(it => {
        const p = clamp((now - it.t0) / it.dur);
        draw(it, easeOut(p));
        if (p >= 1) { items.delete(it); it.el.classList.add('done'); it.state = 'done'; it.resolve && it.resolve(); }
      });
      if (items.size) raf = requestAnimationFrame(loop);
    }

    /* une image à révéler : el = .fr (contient img + canvas) */
    function make(el, opts = {}) {
      const img = el.querySelector('img'), cv = el.querySelector('canvas');
      const it = { el, img, cv, ctx: cv && cv.getContext('2d'), state: 'idle', dur: opts.duration || 2000, tex: null };
      if (!ok || reduce || !cv) { el.classList.add('done'); it.play = () => Promise.resolve(); it.reset = () => {}; it.swap = src => { img.src = src; return Promise.resolve(); }; return it; }
      el.classList.add('gl');
      const ready = () => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); })).then(() => img.decode ? img.decode().catch(() => {}) : 0);
      it.play = () => {
        if (it.state !== 'idle') return it.done || Promise.resolve();
        it.state = 'wait';
        return (it.done = ready().then(() => new Promise(res => {
          if (it.state !== 'wait' || !img.naturalWidth) { it.state = 'idle'; return res(); }
          it.tex = texFor(img); it.state = 'run'; it.t0 = performance.now(); it.resolve = res;
          el.classList.remove('done'); items.add(it); if (!raf) raf = requestAnimationFrame(loop);
        })));
      };
      it.reset = () => { if (it.state === 'idle') return; items.delete(it); it.state = 'idle'; el.classList.remove('done'); if (it.ctx) it.ctx.clearRect(0, 0, cv.width, cv.height); };
      /* nouvelle image révélée par-dessus l'ancienne : la toile est au-dessus, l'ancienne image reste visible dessous */
      it.swap = src => {
        const keep = el.querySelector('img');
        const next = new Image(); next.decoding = 'async'; next.src = src;
        return (next.decode ? next.decode() : new Promise(r => next.onload = r)).catch(() => {}).then(() => new Promise(res => {
          items.delete(it);
          el.classList.add('done');             // l'ancienne image reste affichée
          cv.style.visibility = 'visible';
          it.tex = texFor(next); it.state = 'run'; it.t0 = performance.now(); it.dur = opts.swapDuration || 1500;
          it.resolve = () => { keep.src = src; it.img = keep; cv.style.visibility = ''; res(); };
          items.add(it); if (!raf) raf = requestAnimationFrame(loop);
        }));
      };
      return it;
    }
    return { make, ok };
  })();

  /* Les images révélées au défilement : quand leur bas entre dans l'écran ; rejouées une fois sorties de l'écran */
  const revealOnScroll = (el, opts) => {
    const it = Reveal.make(el, opts);
    if (el.classList.contains('done')) return it;
    const start = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) it.play(); }), { rootMargin: '0px 0px -18% 0px' });
    const out = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) it.reset(); }), { rootMargin: '10% 0px 10% 0px' });
    start.observe(el); out.observe(el);
    return it;
  };

  /* ================================================================
     2. Barre d'encre sur les titres, étiquettes qui se décodent
     ================================================================ */
  const splitLines = el => {
    const text = el.textContent.trim(); el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    const rows = []; let top = null;
    el.querySelectorAll('.w').forEach(w => { const t = Math.round(w.offsetTop); if (t !== top) { rows.push([]); top = t; } rows[rows.length - 1].push(w.textContent); });
    el.innerHTML = rows.map(r => `<span class="ink-l" aria-hidden="true"><span class="ink-t">${r.join(' ')}</span><span class="ink-b"></span></span>`).join('');
  };
  const inkPlay = el => {
    if (el.classList.contains('inked')) return;
    const D = 900, S = 70;
    [...el.querySelectorAll('.ink-l')].forEach((l, i) => {
      const bar = l.querySelector('.ink-b'), t = l.querySelector('.ink-t');
      bar.animate([{ transform: 'translateX(0) scaleX(0)', offset: 0 }, { transform: 'translateX(0) scaleX(1)', offset: .34, easing: EASE },
        { transform: 'translateX(0) scaleX(1)', offset: .42, easing: 'cubic-bezier(.33,.55,.2,1)' }, { transform: 'translateX(102%) scaleX(1)', offset: 1 }],
        { duration: D, delay: i * S, fill: 'both', easing: 'linear' });
      t.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: .36 }, { opacity: 1, offset: .5 }, { opacity: 1, offset: 1 }], { duration: D, delay: i * S, fill: 'both' });
    });
    el.classList.add('inked');
  };
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+';
  const decode = el => {
    if (el.dataset.dcDone) return; el.dataset.dcDone = 1;
    const real = el.textContent; const n = real.length; let k = 0;
    const tick = () => {
      // lettre i : trois signes au hasard puis la vraie lettre ; chaque lettre part 40 ms après la précédente
      const out = [...real].map((c, i) => { const r = Math.floor((k - i * 1.5)); if (c === ' ' || r >= 3) return c; if (r < 0) return '\u00a0'; return r === 0 ? '█' : GLYPHS[(i * 7 + r * 13 + c.charCodeAt(0)) % GLYPHS.length]; }).join('');
      el.textContent = out; k++;
      if (k < n * 1.5 + 4) setTimeout(tick, 30); else el.textContent = real;
    };
    tick();
  };
  if (!reduce) {
    const inks = [...document.querySelectorAll('[data-ink]')];
    document.fonts.ready.then(() => {
      inks.forEach(splitLines);
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { inkPlay(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -15% 0px' });
      inks.forEach(el => io.observe(el));
      // si la largeur change avant l'animation, on recoupe les lignes
      let lw = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - lw) < 40) return; lw = innerWidth;
        inks.forEach(el => { const was = el.classList.contains('inked'); el.textContent = el.getAttribute('aria-label'); splitLines(el); if (was) el.querySelectorAll('.ink-t').forEach(t => t.style.opacity = 1); }); });
    });
    const dio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { decode(e.target); dio.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    document.fonts.ready.then(() => document.querySelectorAll('[data-decode]').forEach(el => dio.observe(el)));
  }

  /* ================================================================
     3. Le crayon gras des planches contact (Scribble Ring)
     ================================================================ */
  const NS = 'http://www.w3.org/2000/svg';
  const ringPath = (w, h, seed) => {
    const rnd = n => { const x = Math.sin(seed * 91.7 + n * 12.9898) * 43758.5453; return x - Math.floor(x); };
    const cx = w / 2, cy = h / 2, turns = 1.12 + rnd(1) * .12, a0 = -2.4 - rnd(2) * .5, N = 72;
    let d = '';
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = a0 + t * turns * Math.PI * 2;
      const wob = 1 + .035 * Math.sin(a * 3 + rnd(3) * 6) + .02 * Math.sin(a * 5 + rnd(4) * 6);
      const rx = (w / 2) * (.97 + .06 * t) * wob, ry = (h / 2) * (.93 + .1 * t) * wob;
      const x = cx + Math.cos(a) * rx + (t - .5) * w * .03, y = cy + Math.sin(a) * ry - (t - .5) * h * .05;
      d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    return d;
  };
  const makeRing = (host, seed) => {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'ring-s'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('preserveAspectRatio', 'none');
    const p = document.createElementNS(NS, 'path'); svg.appendChild(p); host.appendChild(svg);
    let len = 0, shown = 0, drawn = null;
    const build = () => { const r = svg.getBoundingClientRect(); const w = Math.max(10, r.width), h = Math.max(10, r.height);
      svg.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`); p.setAttribute('d', ringPath(w, h, seed + Math.random()));
      len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len * (1 - shown); };
    return {
      // dessin piloté : 0 = rien, 1 = cercle complet
      set(v) { if (!len) build(); shown = v; p.style.strokeDashoffset = (len * (1 - v)).toFixed(1); p.style.opacity = 1; },
      draw() { build(); p.style.opacity = 1; drawn && drawn.cancel();
        drawn = p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 650, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'forwards' }); },
      erase() { if (!drawn) return; p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }); },
      rebuild: build
    };
  };

  /* ================================================================
     4. Projets : planche contact + vue projet (cycle de Barba)
     ================================================================ */
  const P = (window.OBTURA_PROJ || []).map((p, i) => ({ ...p, i, slug: (p.link.match(/port\/([^/]+)/) || [, 'projet' + i])[1], thumb: p.img.replace('-2x.webp', '.webp') }));
  const grid = $('grid-p');
  const two = n => String(n).padStart(2, '0');
  grid.innerHTML = P.map(p => {
    const tags = p.cat.split(/,\s*/).map(t => `<span class="tg">${t}</span>`).join('');
    return `<article class="pc panel${p.i % 2 ? ' r' : ''}" data-i="${p.i}">
      <div class="pc-txt">
        <div class="pc-top"><span class="tg solid">${p.st}</span><span class="pc-n">${two(p.i + 1)} / ${P.length}</span></div>
        <h3>${p.name}</h3>
        <p class="d">${p.text}</p>
        <div class="tags">${tags}</div>
        <div class="acts"><a class="o pc-a" href="#/projet/${p.slug}">Ouvrir le projet</a><a class="l" href="${p.link}">Site en ligne ↗</a></div>
      </div>
      <a class="shot pc-a" href="#/projet/${p.slug}" tabindex="-1" aria-hidden="true"><div class="bar"><i></i><i></i><i></i></div><div class="fr"><img src="${p.thumb}" alt="" loading="lazy" decoding="async"><canvas></canvas></div></a>
    </article>`; }).join('');
  const cards = [...grid.querySelectorAll('.pc')];
  cards.forEach((c, i) => {
    revealOnScroll(c.querySelector('.fr'));
    if (reduce) return;
    const ring = makeRing(c.querySelector('.pc-n'), i + 1);
    c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ring.draw(); });
    c.addEventListener('pointerleave', () => ring.erase());
    c.addEventListener('focusin', () => ring.draw()); c.addEventListener('focusout', e => { if (!c.contains(e.relatedTarget)) ring.erase(); });
  });

  /* --- mini Barba : des vues, des transitions à promesses, l'historique --- */
  const pv = $('pv'), pvMedia = $('pv-media'), pvImg = pvMedia.querySelector('img');
  const pvIt = Reveal.make(pvMedia, { swapDuration: 1500 });
  pvMedia.classList.add('done');
  let cur = -1, busy = false, lastFocus = null;
  const fill = i => {
    const p = P[i];
    $('pv-n').textContent = `${two(i + 1)} / ${P.length}`; $('pv-name').firstElementChild.textContent = p.name;
    $('pv-cat').textContent = p.cat; $('pv-text').textContent = p.text; $('pv-go').href = p.link;
    $('pv-prev').lastChild.textContent = 'Précédent'; $('pv-next').firstChild.textContent = 'Suivant';
  };
  const lines = () => [...pv.querySelectorAll('.ln > *')];
  const linesIn = (d = 0) => Promise.all(lines().map((l, i) => anim(l, [{ transform: 'translateY(calc(112% + .3em))' }, { transform: 'none' }], { duration: 760, delay: d + i * 55 })));
  const linesOut = () => Promise.all(lines().map((l, i) => anim(l, [{ transform: 'none' }, { transform: 'translateY(calc(-106% - .3em))' }], { duration: 320, delay: i * 24, easing: 'cubic-bezier(.5,0,.75,0)' })));
  const flyRect = (from, to, src, dur, easing = EASE_IO) => {
    const f = document.createElement('figure'); f.className = 'fly'; f.innerHTML = `<img src="${src}" alt="">`; document.body.appendChild(f);
    const r = x => ({ left: x.left + 'px', top: x.top + 'px', width: x.width + 'px', height: x.height + 'px' });
    Object.assign(f.style, r(from));
    return { el: f, done: anim(f, [r(from), r(to)], { duration: dur, easing }) };
  };
  const lockScroll = on => { html.classList.toggle('pv-open', on); window.__lenis && window.__lenis[on ? 'stop' : 'start'] && window.__lenis[on ? 'stop' : 'start'](); };

  const transitions = {
    /* page -> projet : l'image de la carte grandit à sa place dans la vue, la page s'efface derrière */
    async open(i, { instant = false } = {}) {
      const card = cards[i], media = card.querySelector('.fr'), p = P[i];
      fill(i); pvImg.src = p.img; lockScroll(true);
      pv.hidden = false;
      const bg = pv.querySelector('.pv-bg');
      lines().forEach(l => l.style.transform = 'translateY(calc(112% + .3em))');
      if (instant || reduce) { lines().forEach(l => l.style.transform = ''); pv.getAnimations({ subtree: true }).forEach(a => a.cancel()); return; }
      pvMedia.style.visibility = 'hidden';
      const from = media.getBoundingClientRect(), to = pvMedia.getBoundingClientRect();
      const fl = flyRect(from, to, media.querySelector('img').currentSrc || p.thumb, 950);
      anim(bg, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease' });
      const li = linesIn(380);
      await fl.done;
      await (pvImg.decode ? pvImg.decode().catch(() => {}) : 0);
      pvMedia.style.visibility = ''; fl.el.remove();
      await li;
    },
    /* projet -> page : les lignes partent vers le haut, l'image revient dans sa carte */
    async close(i) {
      const card = cards[i], media = card.querySelector('.fr');
      if (!reduce) {
        await linesOut();
        let to = media.getBoundingClientRect();
        // la carte du projet affiché n'est pas à l'écran (après Suivant) : la page derrière la remet au centre, sans animation
        if (to.top < 70 || to.bottom > innerHeight) { window.scrollTo({ top: to.top + scrollY - (innerHeight - to.height) / 2, behavior: 'instant' }); to = media.getBoundingClientRect(); }
        const from = pvMedia.getBoundingClientRect();
        const visible = to.bottom > 0 && to.top < innerHeight;
        pvMedia.style.visibility = 'hidden';
        const fl = visible ? flyRect(from, to, pvImg.currentSrc, 800) : null;
        await anim(pv.querySelector('.pv-bg'), [{ opacity: 1 }, { opacity: 0 }], { duration: visible ? 700 : 450, easing: 'ease' });
        if (fl) { await fl.done; fl.el.remove(); }
        pvMedia.style.visibility = '';
      }
      pv.hidden = true; pv.getAnimations({ subtree: true }).forEach(a => a.cancel());
      lockScroll(false);
    },
    /* projet -> projet : les lignes partent une à une, la nouvelle image se développe par-dessus l'ancienne */
    async swap(i) {
      if (reduce) { fill(i); pvImg.src = P[i].img; return; }
      await linesOut();
      fill(i);
      const sw = pvIt.swap(P[i].img);
      await wait(260);
      await Promise.all([linesIn(), sw]);
    }
  };
  const go = async (i, how) => {
    if (busy) return; busy = true;
    try {
      if (how === 'close') { await transitions.close(cur); const back = cards[cur] && cards[cur].querySelector('.pc-a'); cur = -1; (lastFocus || back) && (lastFocus || back).focus({ preventScroll: true }); }
      else if (cur < 0) { lastFocus = document.activeElement; cur = i; await transitions.open(i, { instant: how === 'instant' }); $('pv-close').focus({ preventScroll: true }); }
      else { cur = i; await transitions.swap(i); }
    } finally { busy = false; }
  };
  const route = () => {
    const m = location.hash.match(/^#\/projet\/([\w-]+)/); const i = m ? P.findIndex(p => p.slug === m[1]) : -1;
    if (i >= 0 && i !== cur) go(i, cur < 0 && !routedOnce ? 'instant' : undefined);
    else if (i < 0 && cur >= 0) go(-1, 'close');
    routedOnce = true;
  };
  let routedOnce = false;
  addEventListener('popstate', route);
  grid.addEventListener('click', e => {
    const a = e.target.closest('.pc-a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); if (busy) return;
    history.pushState({ pv: 1 }, '', a.getAttribute('href')); route();
  });
  const closeView = () => { if (busy || cur < 0) return; if (history.state && history.state.pv) history.back(); else { history.replaceState(null, '', location.pathname + location.search); route(); } };
  const step = d => { if (busy || cur < 0) return; const n = (cur + d + P.length) % P.length; history.replaceState({ pv: 1 }, '', '#/projet/' + P[n].slug); route(); };
  $('pv-close').addEventListener('click', closeView);
  $('pv-prev').addEventListener('click', () => step(-1));
  $('pv-next').addEventListener('click', () => step(1));
  addEventListener('keydown', e => {
    if (cur < 0) return;
    if (e.key === 'Escape') closeView();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Tab') { // le focus reste dans la vue
      const f = [...pv.querySelectorAll('a[href], button')]; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  window.ObturaOpenProject = link => { const i = P.findIndex(p => p.link === link); if (i < 0) return false; history.pushState({ pv: 1 }, '', '#/projet/' + P[i].slug); route(); return true; };
  if (/^#\/projet\//.test(location.hash)) route();

  /* ================================================================
     6. Méthode : la bande de film et le crayon gras
     ================================================================ */
  const frames = [...document.querySelectorAll('#strip .frame')];
  const fRings = reduce ? [] : frames.map((f, i) => makeRing(f, 40 + i));
  const pin = $('meth-pin');

  /* ================================================================
     7. FAQ
     ================================================================ */
  document.querySelectorAll('#faq-list button').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'))));

  /* ================================================================
     8. Équipe et contact
     ================================================================ */
  document.querySelectorAll('.s-team .fr').forEach(el => revealOnScroll(el, { duration: 2200 }));
  const copyBtn = $('c-copy');
  copyBtn.addEventListener('click', () => {
    const okMsg = t => { copyBtn.textContent = t; setTimeout(() => copyBtn.textContent = "Copier l'adresse", 2000); };
    const fb = () => { const r = document.createRange(); r.selectNodeContents($('c-mail')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); okMsg('Adresse sélectionnée'); };
    try { navigator.clipboard.writeText('contact@obturastudio.fr').then(() => okMsg('Adresse copiée'), fb); } catch (e) { fb(); }
  });
  $('qz').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, v = n => (f.elements[n] && f.elements[n].value || '').trim(), note = $('qz-note');
    const ty = (f.querySelector('[name=ty]:checked') || {}).value, pg = (f.querySelector('[name=pg]:checked') || {}).value, dl = (f.querySelector('[name=dl]:checked') || {}).value;
    if (!v('n') || !/.+@.+\..+/.test(v('e'))) { note.textContent = 'Indiquez votre nom et une adresse e-mail valide pour qu’on puisse vous répondre.'; (v('n') ? f.elements.e : f.elements.n).focus(); return; }
    const body = [`Projet : ${ty || 'à préciser'}`, `Pages : ${pg || 'à préciser'}`, `Délai : ${dl || 'à préciser'}`, '', `Nom : ${v('n')}`, `E-mail : ${v('e')}`, `Activité : ${v('a') || 'à préciser'}`].join('\n');
    location.href = 'mailto:contact@obturastudio.fr?subject=' + encodeURIComponent('Devis rapide' + (ty ? ' · ' + ty : '') + ' · ' + v('n')) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Votre messagerie s’ouvre avec votre demande. Si rien ne s’ouvre, écrivez-nous à contact@obturastudio.fr.';
  });

  /* ================================================================
     9. Défilement : une seule boucle (ton des sections, service, méthode, fuite de lumière, menu)
     ================================================================ */
  const xp = $('xp'), xpCard = $('xp-card'), xpTitle = $('xp-title'), xpText = $('xp-text');
  const lab = $('lab'), secs = [...lab.querySelectorAll('section[data-tone]')], leak = $('leak'), contact = $('contact');
  const navLinks = [...document.querySelectorAll('.top nav a[href^="#"]')];
  const navMap = { projets: '#projets', services: '#services', methode: '#services', faq: '#services', equipe: '#equipe', contact: '#contact' };
  let pending = false;
  function frame() {
    pending = false;
    const H = innerHeight, mid = H * .5;
    // le ton de la section au milieu de l'écran
    let here = null;
    for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { here = s; break; } }
    const dark = here ? here.dataset.tone === 'dark' : false;
    lab.classList.toggle('dark', dark); document.body.classList.toggle('lab-dark', dark && !!here);
    navLinks.forEach(a => a.classList.toggle('on', !!here && a.getAttribute('href') === navMap[here.id]));
    // la carte d'ouverture qui s'agrandit jusqu'au plein écran, puis la phrase
    if (!reduce) {
      const r = xp.getBoundingClientRect(), span = Math.max(1, r.height - H);
      const p = clamp(-r.top / span);
      if (r.bottom > 0 && r.top < H) {
        const g = clamp(p / .62), e = 1 - Math.pow(1 - g, 3);
        const s0w = narrow() ? .72 : .4, s0h = narrow() ? .34 : .44;
        const sx = s0w + (1 - s0w) * e, sy = s0h + (1 - s0h) * e;
        xpCard.style.transform = `scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
        xpCard.style.borderRadius = `${(22 * (1 - e) / sx).toFixed(2)}px / ${(22 * (1 - e) / sy).toFixed(2)}px`;
        const tq = clamp((p - .42) / .18);
        xpTitle.style.opacity = (1 - tq).toFixed(3); xpTitle.style.transform = `translateY(${(-tq * 40).toFixed(1)}px)`;
        const pq = clamp((p - .58) / .2);
        xpText.style.opacity = pq.toFixed(3); xpText.style.transform = `translate(-50%, calc(-50% + ${((1 - pq) * 30).toFixed(1)}px))`;
      }
    }
    // méthode : la progression dans la bande, l'étape entourée au crayon
    if (!reduce) {
      if (!narrow()) {
        const r = pin.getBoundingClientRect(), span = r.height - H;
        const p = clamp(-r.top / Math.max(1, span)) * frames.length;
        frames.forEach((f, i) => { const loc = clamp((p - i) * 1.6); const on = p >= i && p < i + 1 || (i === frames.length - 1 && p >= i);
          f.classList.toggle('on', on); fRings[i].set(on ? loc : 0); });
      } else {
        // téléphone : seule l'étape la plus proche du centre est entourée
        let best = -1, bd = 1e9; frames.forEach((f, i) => { const r = f.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - mid); if (r.bottom > 0 && r.top < H && d < bd) { bd = d; best = i; } });
        frames.forEach((f, i) => { const on = i === best && bd < H * .3; f.classList.toggle('on', on); fRings[i].set(on ? clamp(1.4 - bd / (H * .22)) : 0); });
      }
      // la fuite de lumière monte avec le contact
      const c = contact.getBoundingClientRect(), q = clamp((H - c.top) / (H * 1.1));
      leak.style.opacity = q.toFixed(3);
    } else leak.style.opacity = .6;
  }
  const req = () => { if (!pending) { pending = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', () => { fRings.forEach(r => r.rebuild()); req(); });
  frame();

  /* ================================================================
     10. Aller à une section en douceur (les liens du menu)
     ================================================================ */
  let flying = 0;
  const glide = y => {
    if (reduce) { scrollTo(0, y); return; }
    const y0 = scrollY, d = y - y0, T = clamp(Math.abs(d) / 3200, .7, 1.6) * 1000, t0 = performance.now(), id = ++flying;
    const e = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const tick = now => { if (id !== flying) return; const k = clamp((now - t0) / T); window.scrollTo({ top: y0 + d * e(k), behavior: 'instant' }); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  addEventListener('wheel', () => flying++, { passive: true }); addEventListener('touchstart', () => flying++, { passive: true });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.closest('#grid-p')) return;
    const h = a.getAttribute('href'); if (h.length < 2 || h.startsWith('#/')) return;
    const t = document.querySelector(h); if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (cur >= 0) { closeView(); const id = setInterval(() => { if (!busy && cur < 0) { clearInterval(id); glide(Math.round(t.getBoundingClientRect().top + scrollY)); } }, 60); return; }
    glide(h === '#accueil' ? 0 : Math.round(t.getBoundingClientRect().top + scrollY));
  }, true);
  if (location.hash && !location.hash.startsWith('#/')) { const t = document.querySelector(location.hash); if (t) addEventListener('load', () => scrollTo(0, t.getBoundingClientRect().top + scrollY)); }
})();
