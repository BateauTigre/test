const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x) => Math.min(1, Math.max(0, x)), doux = (t) => t * t * (3 - 2 * t);
const plans = $$('.plan'), PAS = 1.75;            // écrans de défilement entre deux plans, dont un pour l'ouverture
let W = 1, H = 1, portrait = null;

/* L'en-tête est recopié dans chaque plan : il change de couleur exactement là où la lune passe. */
const tete = $('.tete');
plans.slice(1).forEach((p) => { const c = tete.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('a').forEach((a) => (a.tabIndex = -1)); p.append(c); });

/* ---------- films ---------- */
function films() {
  const v = innerWidth < innerHeight; if (v === portrait) return; portrait = v;
  for (const p of plans) {
    if (!p.dataset.film) continue;
    p.source = p.dataset.film + (v ? '-v' : ''); p.style.backgroundImage = `url(img/${p.source}.webp)`;
    p.querySelector('video')?.remove(); p.film = null;
  }
}
function charger(p) {
  if (!p.source || p.film || calme) return;
  const f = document.createElement('video'); f.muted = f.loop = f.playsInline = true; f.preload = 'auto'; f.setAttribute('aria-hidden', 'true');
  f.poster = `img/${p.source}.webp`; f.src = `film/${p.source}.mp4?v=2`; p.prepend(f); p.film = f;
}
const jouer = (p, oui) => { const f = p.film; if (f && f.paused === oui) oui ? f.play().catch(() => {}) : f.pause(); };

/* ---------- la lune qui ouvre un plan : croissant, quartier, pleine, puis elle remplit l'écran ---------- */
function lune(p) {
  const cx = W / 2, cy = H / 2, r0 = Math.min(W, H) * .27;
  const a = doux(clamp(p / .56)) * Math.PI, R = r0 + (Math.hypot(cx, cy) + 4 - r0) * Math.pow(clamp((p - .5) / .5), 2.2);
  const k = Math.cos(a), rx = Math.max(.01, Math.abs(k) * R);
  return `path("M${cx} ${cy - R}A${R} ${R} 0 0 1 ${cx} ${cy + R}A${rx} ${R} 0 0 ${k > 0 ? 0 : 1} ${cx} ${cy - R}Z")`;
}
let vu = -1;
function dessiner(y) {
  if (y === vu) return; vu = y;
  const e = y / H; let fond = 0;
  plans.forEach((p, i) => { p.o = i ? clamp(e - (i * PAS - 1)) : 1; if (p.o >= 1) fond = i; });
  plans.forEach((p, i) => {
    const visible = i === fond || (i > fond && p.o > .004);
    p.classList.toggle('cache', !visible);
    if (calme) p.style.opacity = p.o; else p.style.clipPath = visible && p.o < 1 ? lune(p.o) : 'none';
    if (i <= fond + 1) charger(p);
    jouer(p, visible && !document.hidden);
  });
}

/* ---------- défilement ---------- */
let pos = scrollY, tourne = false, avant = 0;
function boucle(t) {
  const dt = Math.min(.05, (t - avant) / 1000); avant = t;
  pos += (scrollY - pos) * (calme ? 1 : 1 - Math.exp(-dt * 11)); if (Math.abs(scrollY - pos) < .4) pos = scrollY;
  dessiner(pos);
  if (pos !== scrollY) requestAnimationFrame(boucle); else tourne = false;
}
const lancer = () => { if (!tourne) { tourne = true; avant = performance.now(); requestAnimationFrame(boucle); } };
const aller = (id, saut) => scrollTo({ top: plans.findIndex((p) => p.id === id) * PAS * H, behavior: saut || calme ? 'auto' : 'smooth' });
function mesurer() {
  const s = $('.scene'), part = H > 1 ? scrollY / H : 0, large = innerWidth !== W; W = s.clientWidth; const h = s.clientHeight;
  if (h !== H || large) { H = h; $('#page').style.height = ((plans.length - 1) * PAS + 1) * H + 'px'; if (part) scrollTo(0, part * H); }
  films(); vu = -1; pos = scrollY; dessiner(pos);
}
addEventListener('scroll', lancer, { passive: true });
addEventListener('resize', mesurer);
document.addEventListener('visibilitychange', () => { vu = -1; dessiner(pos); });
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); aller(a.hash.slice(1)); } });
document.addEventListener('focusin', (e) => { const p = e.target.closest('#lune'); if (p && p.classList.contains('cache')) aller('lune', true); });

/* ---------- la lune de ce soir (Meeus, formule courte) ---------- */
function phase(d) {
  const T = (d / 864e5 + 2440587.5 - 2451545) / 36525, r = Math.PI / 180, s = (x) => Math.sin(x * r);
  const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T;
  const i = 180 - D - 6.289 * s(m) + 2.1 * s(M) - 1.274 * s(2 * D - m) - .658 * s(2 * D) - .214 * s(2 * m) - .11 * s(D);
  return (((180 - i) % 360) + 360) % 360;                       // 0 nouvelle, 90 premier quartier, 180 pleine
}
function nom(a) {
  const pct = (1 - Math.cos(a * Math.PI / 180)) / 2;
  if (pct < .02) return 'se cache'; if (pct > .985) return 'est pleine';
  if (Math.abs(a - 90) < 6 || Math.abs(a - 270) < 6) return 'est à moitié'; if (pct < .5) return 'est un croissant';
  return pct > .9 ? 'est presque pleine' : 'est aux trois quarts';
}
{
  const a = phase(Date.now()), k = (1 - Math.cos(a * Math.PI / 180)) / 2, img = new Image();
  $('#phase').textContent = `Ce soir, la lune ${nom(a)}.`;
  $('#part').textContent = `Éclairée à ${Math.round(k * 100)} %. À l'heure, la montre dit la même chose.`;
  img.onload = () => {
    const c = $('#disque').getContext('2d'), n = 1000; c.drawImage(img, 0, 0, n, n);
    const d = c.getImageData(0, 0, n, n), q = d.data, sx = Math.sin(a * Math.PI / 180), sz = -Math.cos(a * Math.PI / 180);
    for (let y = 0, j = 0; y < n; y++) for (let x = 0; x < n; x++, j += 4) {
      const u = (x - 499.5) / 498, v = (y - 499.5) / 498, r2 = u * u + v * v; if (r2 >= 1) { q[j + 3] = 0; continue; }
      const l = u * sx + Math.sqrt(1 - r2) * sz, f = .018 + .982 * doux(clamp((l + .03) / .3));
      q[j] *= f; q[j + 1] *= f * .99; q[j + 2] *= f * .97; q[j + 3] = 255 * clamp((1 - Math.sqrt(r2)) * 250);
    }
    c.putImageData(d, 0, 0);
  };
  img.src = 'img/lune.webp?v=2';
}
mesurer();
