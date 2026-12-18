/* Obtura en une page, 2e version (18/12/2026) : tout ce qui vit sous le carrousel.
   - Fluid Image Reveal : shader d'Originkit (collé par Gabriel), porté sans bibliothèque, un seul contexte WebGL partagé
     par toutes les images ; chaque image est dessinée puis copiée dans sa propre toile pendant son animation seulement.
   - Vue projet : le cycle leave / enter de Barba.js (transitions à promesses, historique), en version mini ; l'image
     partagée qui grandit et les lignes qui changent une à une s'inspirent de Shared Element Transition et
     Line-by-Line Handoff, Effect Atlas (Copyright (c) 2026 PROJECT Y/O, Effect Atlas License 1.0), code réécrit.
   - Une seule boucle de défilement pour les quatre grandes animations (planche, mots, duo, contact). */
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
     4. Projets : planche contact + vue projet (cycle de Barba)
     ================================================================ */
  const P = (window.OBTURA_PROJ || []).map((p, i) => ({ ...p, i, slug: (p.link.match(/port\/([^/]+)/) || [, 'projet' + i])[1], thumb: p.img.replace('-2x.webp', '.webp') }));
  const grid = $('grid-p'), cap = $('pk-cap');
  const two = n => String(n).padStart(2, '0');
  grid.innerHTML = P.map(p => `<a class="t${p.i ? '' : ' first'}" href="#/projet/${p.slug}" data-i="${p.i}" aria-label="${p.name}, ${p.cat}"><div class="fr"><img src="${p.thumb}" alt="" ${p.i ? 'loading="lazy" ' : ''}decoding="async"><canvas></canvas></div></a>`).join('');
  const thumbs = [...grid.querySelectorAll('.t')];
  const cards = thumbs;
  const tIt = thumbs.map((t, i) => Reveal.make(t.querySelector('.fr'), { duration: i ? 1500 : 2000 }));
  const showCap = i => { cap.innerHTML = i < 0 ? '&nbsp;' : `${P[i].name}<em>${P[i].cat}</em>`; };
  thumbs.forEach((t, i) => { t.addEventListener('pointerenter', () => showCap(i)); t.addEventListener('focus', () => showCap(i)); });
  grid.addEventListener('pointerleave', () => showCap(-1));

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
      const card = cards[i], media = card.querySelector('.fr'), p = P[i]; card.style.visibility = 'hidden';
      fill(i); pvImg.src = p.img; lockScroll(true);
      pv.hidden = false;
      const bg = pv.querySelector('.pv-bg');
      lines().forEach(l => l.style.transform = 'translateY(calc(112% + .3em))');
      if (instant || reduce) { card.style.visibility = ''; lines().forEach(l => l.style.transform = ''); pv.getAnimations({ subtree: true }).forEach(a => a.cancel()); return; }
      pvMedia.style.visibility = 'hidden';
      const from = media.getBoundingClientRect(), to = pvMedia.getBoundingClientRect();
      const fl = flyRect(from, to, media.querySelector('img').currentSrc || p.thumb, 950);
      anim(bg, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease' });
      const li = linesIn(380);
      await fl.done;
      await (pvImg.decode ? pvImg.decode().catch(() => {}) : 0);
      pvMedia.style.visibility = ''; fl.el.remove(); card.style.visibility = '';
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
      if (how === 'close') { await transitions.close(cur); const back = cards[cur]; cur = -1; (lastFocus || back) && (lastFocus || back).focus({ preventScroll: true }); }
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
    const a = e.target.closest('.t'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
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
     5. Contact : le formulaire court
     ================================================================ */
  const copyBtn = $('c-copy');
  copyBtn.addEventListener('click', () => {
    const say = t => { copyBtn.textContent = t; setTimeout(() => copyBtn.textContent = 'contact@obturastudio.fr', 1800); };
    try { navigator.clipboard.writeText('contact@obturastudio.fr').then(() => say('Adresse copiée'), () => say('contact@obturastudio.fr')); } catch (e) {}
  });
  $('qz').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, v = n => (f.elements[n] && f.elements[n].value || '').trim(), note = $('qz-note');
    const ty = (f.querySelector('[name=ty]:checked') || {}).value;
    if (!v('n') || !/.+@.+\..+/.test(v('e'))) { note.textContent = 'Indiquez votre nom et une adresse e-mail valide pour qu’on puisse vous répondre.'; (v('n') ? f.elements.e : f.elements.n).focus(); return; }
    const body = [`Projet : ${ty || 'à préciser'}`, `Nom : ${v('n')}`, `E-mail : ${v('e')}`].join('\n');
    location.href = 'mailto:contact@obturastudio.fr?subject=' + encodeURIComponent('Projet de site' + (ty ? ' · ' + ty : '') + ' · ' + v('n')) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Votre messagerie s’ouvre avec votre demande.';
  });

  /* ================================================================
     6. Défilement : une seule boucle pour les quatre grandes animations
     ================================================================ */
  const lab = $('lab'), secs = [...lab.querySelectorAll('section[data-tone]')];
  const pk = $('pk'), pkT = $('t-proj');
  const sw = $('sw'), swList = $('sw-words'), swLis = [...swList.children];
  const dz = $('dz'), dzT = $('t-team'), dzL = dz.querySelector('.dz-h.l'), dzR = dz.querySelector('.dz-h.r'), dzImg = $('dz-img'), dzN = $('dz-names');
  const cBig = $('c-big'), contact = $('contact');
  const navLinks = [...document.querySelectorAll('.top nav a[href^="#"]')];
  const ease3 = t => 1 - Math.pow(1 - t, 3), eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const prog = el => { const r = el.getBoundingClientRect(); return { r, p: clamp(-r.top / Math.max(1, r.height - innerHeight)) }; };
  let slot = null, swOn = -1;
  const measure = () => {
    const f = thumbs[0]; f.style.transform = ''; const s = f.getBoundingClientRect(), st = f.offsetParent ? null : null;
    const H = innerHeight, W = innerWidth;
    const bw = Math.min(W * (narrow() ? .9 : .78), (H - (narrow() ? 160 : 190)) * 1.6), bh = bw / 1.6;
    // position de la vignette dans la scène collante (indépendante du défilement)
    const stage = grid.parentElement.getBoundingClientRect();
    slot = { x: s.left - stage.left, y: s.top - stage.top, w: s.width, bx: (W - bw) / 2, by: (H - bh) / 2 + (narrow() ? 10 : 24), bw };
  };
  let pending = false;
  function frame() {
    pending = false;
    const H = innerHeight, mid = H * .5;
    let here = null;
    for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { here = s; break; } }
    lab.classList.toggle('dark', !!here); document.body.classList.toggle('lab-dark', !!here);
    const navMap = { projets: '#projets', services: '#services', equipe: '#equipe', contact: '#contact' };
    navLinks.forEach(a => a.classList.toggle('on', !!here && a.getAttribute('href') === navMap[here.id]));
    if (reduce) return;

    // Projets : la première image, grande, se range dans la planche ; les quinze autres se développent autour
    { const { r, p } = prog(pk);
      if (r.top < H && r.bottom > 0) {
        if (!slot) measure();
        if (r.top < H * .55) tIt[0].play();
        const e = eio(clamp((p - .08) / .42));
        const s = slot.bw / slot.w + (1 - slot.bw / slot.w) * e;
        const x = (slot.bx - slot.x) * (1 - e), y = (slot.by - slot.y) * (1 - e);
        thumbs[0].style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
        thumbs[0].style.transformOrigin = '0 0';
        for (let k = 1; k < thumbs.length; k++) { if (p > .3 + k * .022) tIt[k].play(); else if (p < .18) tIt[k].reset(); }
        const tq = clamp((p - .42) / .14);
        pkT.style.opacity = tq.toFixed(3); pkT.style.transform = `translateY(${((1 - tq) * 24).toFixed(1)}px)`;
      } else if (r.top >= H) { tIt.forEach(it => it.reset()); }
    }
    // Services : les quatre mots passent sous la ligne du milieu
    { const { r, p } = prog(sw);
      if (r.top < H && r.bottom > 0) {
        const rowH = swLis[0].offsetHeight, f = p * (swLis.length - 1) * 1.08 - .04;
        const ff = clamp(f, 0, swLis.length - 1);
        swList.style.transform = `translate3d(0,${(-(ff + .5) * rowH).toFixed(1)}px,0)`;
        const k = Math.round(ff); if (k !== swOn) { swOn = k; swLis.forEach((li, i) => li.classList.toggle('on', i === k)); }
      } }
    // Équipe : l'image apparaît, s'ouvre en deux, « Tout, à deux. » est dedans
    { const { r, p } = prog(dz);
      if (r.top < H && r.bottom > 0) {
        const a = ease3(clamp((H - r.top) / H)), o = eio(clamp((p - .22) / .5));
        dzImg.style.opacity = a.toFixed(3); dzImg.style.transform = `scale(${(.9 + .1 * a).toFixed(4)})`;
        const iw = dzImg.offsetWidth, gap = Math.min(dzT.offsetWidth / 2 + innerWidth * .04, (innerWidth - iw) / 2 + iw * .2) * o;
        dzL.style.transform = `translate3d(${(-gap).toFixed(1)}px,0,0)`; dzR.style.transform = `translate3d(${gap.toFixed(1)}px,0,0)`;
        dzT.style.opacity = clamp(o * 1.6 - .4).toFixed(3); dzT.style.transform = `scale(${(.9 + .1 * o).toFixed(4)})`;
        dzN.style.opacity = clamp((p - .75) / .12).toFixed(3);
      } }
    // Contact : le grand mot glisse à sa place en entrant
    { const r = contact.getBoundingClientRect();
      if (r.top < H && r.bottom > 0) { const q = ease3(clamp((H - r.top) / (H * .9))); cBig.style.transform = `translate3d(${((1 - q) * 42).toFixed(2)}%,0,0)`; } }
  }
  const req = () => { if (!pending) { pending = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', () => { slot = null; req(); });
  if (reduce) { tIt.forEach(it => it.play()); swLis.forEach(li => li.classList.add('on')); }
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
