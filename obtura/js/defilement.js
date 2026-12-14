/* Défilement contrôlé, sur toutes les pages (12/2026, demande de Gabriel)
   À la molette ou au pavé tactile, la page suit en douceur avec une vitesse maximale : même en tournant
   la molette très vite, elle reste tranquille et rattrape à son rythme (comme le téléphone de Services).
   Sur téléphone et tablette (doigt), le défilement reste natif. Rien non plus si l'appareil demande moins d'animations.
   Les gestes déjà pris par une animation de la page (preventDefault) sont laissés à cette animation.
   Expose window.__lenis.stop() / start() (même nom qu'avant, utilisé par la page Projets). */
(() => {
  if (window.__defile) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const root = document.documentElement;
  const MAX = () => innerHeight * 2.2;            // vitesse maximale : 2,2 hauteurs d'écran par seconde
  let target = scrollY, pos = scrollY, vel = 0, running = false, stopped = false, last = 0, mine = -1;

  const maxY = () => Math.max(0, root.scrollHeight - innerHeight);
  // la molette au-dessus d'un bloc qui défile lui-même (liste, fenêtre) : on le laisse faire
  const innerScroller = (n, dy) => {
    for (; n && n !== document.body && n !== root; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) {
        if ((dy < 0 && n.scrollTop > 0) || (dy > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1)) return true;
      }
    }
    return false;
  };

  addEventListener('wheel', e => {
    if (e.defaultPrevented || stopped || e.ctrlKey || e.metaKey) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (document.body.classList.contains('menu-open')) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    if (innerScroller(e.target, dy)) return;
    e.preventDefault();
    if (!running) { pos = target = scrollY; vel = 0; }
    target = Math.min(maxY(), Math.max(0, target + dy));
    if (!running) { running = true; last = performance.now(); mine = scrollY; requestAnimationFrame(tick); }
  }, { passive: false });

  function tick(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    // quelqu'un d'autre a fait défiler (clavier, ancre, animation de la page) : on lui laisse la main
    if (Math.abs(scrollY - mine) > 3) { running = false; vel = 0; return; }
    target = Math.min(maxY(), target);
    const dist = target - pos, cap = MAX();
    const want = Math.max(-cap, Math.min(cap, dist * 5));
    vel += (want - vel) * Math.min(1, dt * 9);       // accélère et freine en douceur
    pos += vel * dt;
    if (Math.abs(dist) < .6 && Math.abs(vel) < 8) { pos = target; running = false; }
    window.scrollTo({ top: pos, behavior: 'instant' });
    mine = scrollY;
    if (running) requestAnimationFrame(tick);
  }

  window.__defile = true;
  window.__lenis = {
    stop() { stopped = true; running = false; vel = 0; },
    start() { stopped = false; },
  };
})();
