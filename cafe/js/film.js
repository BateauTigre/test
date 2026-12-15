// Mouture : la vidéo du récit, image par image, avancée par le défilement.
// p va de 0 à 3 (une unité par page) ; chaque page tombe sur une image clé.
(() => {
  const canvas = document.querySelector('.film');
  const story = document.querySelector('.story');
  if (!canvas || !story) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const N = 192, DIR = 'img/film1/';
  const KEYS = [[0, 0], [1, 84], [2, 124], [3, 191]];   // page → image
  const imgs = new Array(N);
  let colors = null;
  fetch(DIR + 'colors.json').then(r => r.json()).then(c => { colors = c; dirty = true; }).catch(() => {});

  // chargement progressif : une image sur 8 d'abord, puis on remplit les trous
  const order = [];
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!order.includes(i)) order.push(i);
  let next = 0;
  const loadMore = () => {
    if (next >= order.length) return;
    const i = order[next++];
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { imgs[i] = im; if (i === 0) document.documentElement.classList.add('film-ready'); dirty = true; loadMore(); };
    im.onerror = loadMore;
    im.src = `${DIR}f${String(i + 1).padStart(3, '0')}.webp`;
  };
  for (let k = 0; k < 6; k++) loadMore();

  const nearest = i => {
    if (imgs[i]) return imgs[i];
    for (let d = 1; d < N; d++) { if (imgs[i - d]) return imgs[i - d]; if (imgs[i + d]) return imgs[i + d]; }
    return null;
  };

  const clamp01 = v => Math.min(1, Math.max(0, v));
  const seg = (p, a, b) => clamp01((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const frameAt = p => {
    for (let k = 0; k < KEYS.length - 1; k++) {
      const [p0, f0] = KEYS[k], [p1, f1] = KEYS[k + 1];
      if (p <= p1) return f0 + (f1 - f0) * clamp01((p - p0) / (p1 - p0));
    }
    return N - 1;
  };

  let W = 0, H = 0, dpr = 1, off = null, octx = null;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, innerWidth <= 700 ? 2 : 1.75);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dirty = true;
  };
  addEventListener('resize', resize);

  let pT = 0, pS = 0, dirty = true, lastF = -1, lastKey = '', t = 0, last = performance.now();

  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
  function draw(p, fx) {
    // fondu entre les deux images voisines : le mouvement reste continu même lentement
    // fenêtre courte : les grains qui tombent vite ne se dédoublent pas
    const f = Math.floor(fx), w = Math.min(1, Math.max(0, (fx - f - 0.4) / 0.2)), fr = w * w * (3 - 2 * w);
    const im = nearest(f);
    if (!im) return;
    const im2 = fr > 0.01 && f + 1 < N && im === imgs[f] ? imgs[f + 1] : null;
    const put = (dx, dy, dw, dh, c = ctx) => {
      const a0 = c.globalAlpha;
      c.drawImage(im, dx, dy, dw, dh);
      if (im2 && im2 !== im) { c.globalAlpha = a0 * fr; c.drawImage(im2, dx, dy, dw, dh); c.globalAlpha = a0; }
    };
    const iw = im.naturalWidth, ih = im.naturalHeight;
    const cw = canvas.width, ch = canvas.height;
    const col = colors ? colors[f] : ['#e4e1cc', '#e4e1cc', '#e4e1cc'];
    // au tout début, la vidéo tient sous le grand nom ; elle s'agrandit en plein écran en défilant
    const hero = 1 - ease(seg(p, 0.04, 0.8));
    const filmTop = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--film-top')) || 0) * dpr;
    if (W / H >= 1) {
      // ordinateur : la vidéo couvre l'écran, poussée à droite autant que le sujet le permet
      const s = Math.max(cw / iw, ch / ih);
      let dw = iw * s, dh = ih * s;
      let dx = (cw - dw) / 2;
      dx += Math.max(0, Math.min(cw * 0.06, cw - (dx + dw * 0.93)));
      let dy = (ch - dh) / 2;
      if (hero > 0) {
        const hh = Math.max(ch * 0.3, ch * 0.985 - filmTop), hw = hh * iw / ih;
        dx += ((cw - hw) / 2 - dx) * hero; dy += (filmTop - dy) * hero;
        dw += (hw - dw) * hero; dh += (hh - dh) * hero;
        // fond : la couleur du haut de la vidéo au-dessus, celle du bas en dessous
        const g0 = ctx.createLinearGradient(0, dy, 0, dy + dh);
        g0.addColorStop(0, col[0]); g0.addColorStop(1, col[1]);
        ctx.fillStyle = g0; ctx.fillRect(0, 0, cw, ch);
        // la vidéo passe par un calque dont les bords deviennent transparents : aucun cadre visible
        if (!off) { off = document.createElement('canvas'); octx = off.getContext('2d'); }
        if (off.width !== cw || off.height !== ch) { off.width = cw; off.height = ch; }
        octx.globalCompositeOperation = 'source-over'; octx.clearRect(0, 0, cw, ch);
        put(dx, dy, dw, dh, octx);
        const k = Math.min(1, hero * 1.4), ex = dw * 0.26 * k, ey = dh * 0.2 * k;
        octx.globalCompositeOperation = 'destination-in';
        const gx = octx.createLinearGradient(dx, 0, dx + dw, 0);
        gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(ex / dw, '#000'); gx.addColorStop(1 - ex / dw, '#000'); gx.addColorStop(1, 'rgba(0,0,0,0)');
        octx.fillStyle = gx; octx.fillRect(0, 0, cw, ch);
        const gy = octx.createLinearGradient(0, dy, 0, dy + dh);
        gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(ey / dh, '#000'); gy.addColorStop(1 - ey / dh * 0.5, '#000'); gy.addColorStop(1, 'rgba(0,0,0,0)');
        octx.fillStyle = gy; octx.fillRect(0, 0, cw, ch);
        // plus on avance, moins le masque compte : on mêle la vidéo nette par-dessus
        ctx.drawImage(off, 0, 0);
        if (k < 1) { ctx.globalAlpha = 1 - k; put(dx, dy, dw, dh); ctx.globalAlpha = 1; }
      } else {
        put(dx, dy, dw, dh);
      }
      if (dx > 0 && hero === 0) {
        // le bord gauche se fond dans la couleur du fond de la vidéo
        ctx.fillStyle = col[2]; ctx.fillRect(0, 0, dx + 1, ch);
        const g = ctx.createLinearGradient(dx, 0, dx + cw * 0.08, 0);
        g.addColorStop(0, rgba(col[2], 1)); g.addColorStop(1, rgba(col[2], 0));
        ctx.fillStyle = g; ctx.fillRect(dx, 0, cw * 0.08, ch);
      }
    } else {
      // téléphone : la vidéo cadrée sur le sujet, en haut (en bas pour la tasse) ;
      // haut et bas se fondent dans la couleur du fond, le texte reste à côté
      const dw = cw * 1.5, dh = dw * ih / iw;
      const dx = cw / 2 - dw * 0.64;
      const fin = ease(seg(p, 2.25, 2.75));
      const topY = 58 * dpr + (Math.max(58 * dpr, filmTop) - 58 * dpr) * hero, botY = ch - dh - 36 * dpr;
      const dy = topY + (botY - topY) * fin;
      const g0 = ctx.createLinearGradient(0, 0, 0, ch);
      g0.addColorStop(0, col[0]); g0.addColorStop(1, col[1]);
      ctx.fillStyle = g0; ctx.fillRect(0, 0, cw, ch);
      put(dx, dy, dw, dh);
      const gt = ctx.createLinearGradient(0, dy, 0, dy + dh * 0.22);
      gt.addColorStop(0, rgba(col[0], 1)); gt.addColorStop(1, rgba(col[0], 0));
      ctx.fillStyle = gt; ctx.fillRect(0, dy - 1, cw, dh * 0.22 + 1);
      const gb = ctx.createLinearGradient(0, dy + dh * 0.72, 0, dy + dh);
      gb.addColorStop(0, rgba(col[1], 0)); gb.addColorStop(1, rgba(col[1], 1));
      ctx.fillStyle = gb; ctx.fillRect(0, dy + dh * 0.72, cw, dh * 0.28 + 1);
    }
  }

  // couleur de la page sous l'en-tête : sombre quand la vidéo l'est
  let darkNow = null;
  const tone = f => {
    if (!colors) return;
    const c = colors[Math.round(f)][0];
    const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    const dark = (0.299 * r + 0.587 * g + 0.114 * b) < 120;
    if (dark !== darkNow) { darkNow = dark; document.body.classList.toggle('film-dark', dark); }
  };

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const r = story.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight || document.hidden) return;
    pT = Math.min(3, Math.max(0, -r.top / innerHeight));
    // lissage exponentiel indépendant de la cadence de l'écran (60, 120 Hz…)
    pS += (pT - pS) * (1 - Math.exp(-dt * 7));
    if (Math.abs(pT - pS) < 0.0002) pS = pT;
    // au repos sur la première page, l'orbite respire doucement
    let f = frameAt(pS);
    if (!reduce) { t += dt; f += (1 - seg(pS, 0, 0.08)) * (6 - 6 * Math.cos(t * 0.7)); }
    // à l'arrêt, une seule image nette
    const fx = Math.max(0, Math.min(N - 1, pS === pT && seg(pS, 0, 0.08) === 1 ? Math.round(f) : f));
    const fi = Math.round(fx);
    tone(fi);
    const key = `${Math.round(fx * 24)}|${W}|${H}|${Math.round(pS * 200)}`;
    if (!dirty && key === lastKey) return;
    lastKey = key; dirty = false;
    draw(pS, fx);
  }

  resize();
  requestAnimationFrame(t0 => { last = t0; frame(t0); });
})();
