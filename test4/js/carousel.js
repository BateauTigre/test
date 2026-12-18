/* Le contrôleur du tambour de l'accueil d'Obtura (repris de obtura/index.html, ObturaCarousel), sans son dessin :
   il calcule seulement la position (pos) ; le dessin est fait par la scène Three.js (js/scene.js), pour que la carte
   du centre puisse ensuite quitter le tambour et devenir la face du cube sans changer de toile. */
window.ObturaDrum = function (opts) {
  const { el, count: N, onChange = () => {}, onOpen = () => {}, active = () => true, locked = () => false, share = () => .66, slow = 1, reduce = false } = opts;
  const mod = (n, m) => ((n % m) + m) % m;
  const CURVE = [0, .0019, .0039, .0081, .0122, .0163, .0223, .0284, .0344, .0423, .0503, .0581, .0678, .0795, .0909, .1061, .1228, .1413, .1613, .1863,
    .2161, .2508, .295, .3519, .4247, .5108, .5948, .6625, .7145, .7552, .7877, .815, .8391, .8595, .8762, .8933, .9062, .9173, .9284, .9375,
    .9466, .9534, .9605, .9675, .9722, .977, .9817, .9842, .9891, .9914, .9939, .9964, 1];
  const PERIOD = (CURVE.length - 1) / 30 * 1000;
  const along = ms => { const f = (ms % PERIOD) / 1000 * 30, i = Math.floor(f); return Math.floor(ms / PERIOD) + CURVE[i] + (CURVE[i + 1] - CURVE[i]) * (f - i); };
  const STEP = .64, PW = .55, CZ = 1.6;
  let pos = 0, vel = 0, goal = null, mode = 'auto', base = 0, clock = 0, lastInput = -1e9, lastNow = 0, shown = -1, blur = 0;
  let dragging = false, dragX = 0, dragPos = 0, samples = [], moved = 0;
  const st = { f: 1, asp: 1 };
  const screenX = phi => Math.sin(phi) * st.f / st.asp / (CZ - Math.cos(phi));
  const pick = clientX => {
    const r = el.getBoundingClientRect(), x = (clientX - r.left) / r.width * 2 - 1;
    let best = null;
    for (let i = 0; i < N; i++) {
      const d = mod(i - pos + N / 2, N) - N / 2, c = d * STEP;
      if (Math.abs(c) > 1.5) continue;
      const a = screenX(c - PW / 2), b = screenX(c + PW / 2);
      if (x >= Math.min(a, b) && x <= Math.max(a, b)) best = { i, d };
    }
    return best;
  };
  const pxPerScreen = () => el.clientWidth * share() * .9;
  const touch = () => { lastInput = performance.now(); if (mode === 'auto') { mode = 'free'; vel = 0; } };
  const to = d => { touch(); goal = Math.round(goal ?? pos) + d; };
  el.addEventListener('pointerdown', e => {
    if (e.button || locked()) return; touch(); dragging = true; moved = 0; goal = null; vel = 0;
    dragX = e.clientX; dragPos = pos; samples = [[performance.now(), pos]];
    el.setPointerCapture(e.pointerId); el.classList.add('drag');
  });
  el.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - dragX; moved = Math.max(moved, Math.abs(dx));
    pos = dragPos - dx / pxPerScreen(); lastInput = performance.now();
    samples.push([performance.now(), pos]); if (samples.length > 6) samples.shift();
  });
  const release = e => {
    if (!dragging) return; dragging = false; el.classList.remove('drag');
    if (moved < 5) {
      const hit = pick(e.clientX);
      if (hit && Math.abs(hit.d) > .5) goal = Math.round(pos) + Math.round(hit.d);
      else if (hit) { goal = Math.round(pos); onOpen(mod(hit.i, N)); }
      return;
    }
    const [t0, p0] = samples[0], [t1, p1] = samples[samples.length - 1];
    vel = t1 > t0 ? (p1 - p0) / ((t1 - t0) / 1000) : 0;
    vel = Math.max(-12, Math.min(12, vel));
  };
  el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
  el.addEventListener('wheel', e => {
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!dx || locked()) return;
    e.preventDefault(); touch(); goal = null;
    vel += dx / pxPerScreen() * 22; vel = Math.max(-12, Math.min(12, vel));
  }, { passive: false });
  el.tabIndex = 0;
  el.addEventListener('keydown', e => {
    if (locked()) return;
    if (e.key === 'ArrowRight') { to(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { to(-1); e.preventDefault(); }
    if (e.key === 'Enter') onOpen(mod(Math.round(pos), N));
  });
  // appelé par la scène à chaque image
  function step(now) {
    const dt = lastNow ? Math.min(.05, (now - lastNow) / 1000) : 0; lastNow = now;
    const prev = pos;
    if (locked()) {                                   // la page défile : le tambour se pose sur la carte la plus proche et ne bouge plus
      if (dragging) { dragging = false; el.classList.remove('drag'); }
      if (mode === 'auto') { mode = 'free'; }
      if (goal === null) goal = Math.round(pos);
      vel = 0; lastInput = now;
      const k = 1 - Math.exp(-dt * 12); pos += (goal - pos) * k;
      if (Math.abs(goal - pos) < .0005) pos = goal;
    } else if (mode === 'auto') {
      if (!document.hidden && active() && !reduce) clock += dt * 1000;
      pos = base + along(clock / slow);
    } else if (!dragging) {
      if (goal !== null) {
        const k = 1 - Math.exp(-dt * 9); pos += (goal - pos) * k;
        if (Math.abs(goal - pos) < .001) { pos = goal; goal = null; }
      } else if (Math.abs(vel) > .35) { pos += vel * dt; vel *= Math.exp(-dt * 3.2); }
      else { goal = Math.round(pos); vel = 0; }
      if (goal === null && !reduce && now - lastInput > 3500 && Math.abs(pos - Math.round(pos)) < .002) { mode = 'auto'; base = Math.round(pos); clock = 0; }
    }
    const v = dt ? Math.abs(pos - prev) / dt : 0;
    blur = reduce ? 0 : Math.min(.022, Math.max(0, v - .6) * .0035);
    const ci = mod(Math.round(pos), N);
    if (ci !== shown) { shown = ci; onChange(ci); }
  }
  return { step, st, get pos() { return pos; }, get blur() { return blur; }, current: () => mod(Math.round(pos), N), settled: () => Math.abs(pos - Math.round(pos)) < .0006, STEP, PW, CZ };
};
