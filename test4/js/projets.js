/* Les projets (test4, 3e version) :
   1. le carrousel souple (FlexCarousel de React Bits, déjà fait pour port/carrousel), sans les boutons :
      il avance avec le défilement de la page, la lentille plie les images selon la vitesse ; un clic agrandit l'image ;
   2. puis, comme à la fin de la vidéo de test3, on vole entre des cartes de projets qui flottent en profondeur,
      et l'on arrive sur un mur plein de cartes, avec la prise de contact au milieu.
   Piloté par scene.js (window.__projets). */
import FlexCarousel from './flex-carousel.js';

const P = [{"name": "Ndoto", "cat": "Safari, site vitrine", "img": "ndoto", "link": "https://gabyaillet.github.io/port/voyage/"}, {"name": "Grenat", "cat": "Joaillerie, site vitrine", "img": "grenat", "link": "https://gabyaillet.github.io/port/bijouterie/"}, {"name": "Miette", "cat": "Cookies, site vitrine", "img": "miette5", "link": "https://gabyaillet.github.io/port/cookies/"}, {"name": "Boîte Noire", "cat": "Studio web, site vitrine", "img": "boitenoire", "link": "https://gabyaillet.github.io/port/vitrine2/"}, {"name": "Midi", "cat": "Lunettes de soleil, site vitrine", "img": "midi2", "link": "https://gabyaillet.github.io/port/soleil/"}, {"name": "Blendy", "cat": "Smoothies, site vitrine", "img": "blendy2", "link": "https://gabyaillet.github.io/port/smootie/"}, {"name": "Ethan Vale", "cat": "Photographe animalier, portfolio", "img": "ethanvale2", "link": "https://gabyaillet.github.io/port/cartemonde/"}, {"name": "Morello House", "cat": "Chocolatier, site vitrine", "img": "morello2", "link": "https://gabyaillet.github.io/port/chocolat/"}, {"name": "Maison Levain", "cat": "Boulangerie, site vitrine", "img": "levain2", "link": "https://gabyaillet.github.io/port/levain/"}, {"name": "VANTA R", "cat": "Voiture de sport, configurateur", "img": "vantar2", "link": "https://gabyaillet.github.io/port/voiture/"}, {"name": "PHOSPHOR", "cat": "Outils créatifs, site vitrine", "img": "phosphor2", "link": "https://gabyaillet.github.io/port/jeu/"}, {"name": "Noa Ellsworth", "cat": "Portrait en points, portfolio", "img": "noa", "link": "https://gabyaillet.github.io/port/point/"}, {"name": "Jack", "cat": "Créateur 3D, portfolio", "img": "jack", "link": "https://gabyaillet.github.io/port/portfolio2/"}, {"name": "Carrousel souple", "cat": "Étude WebGL, carrousel", "img": "carrousel", "link": "https://gabyaillet.github.io/port/carrousel/"}, {"name": "La boutique Obtura", "cat": "Intro en 3D", "img": "boutique.webp", "link": "https://gabyaillet.github.io/port/magasin/index.html"}, {"name": "La ville en 2CV", "cat": "Scène 3D", "img": "ville-2cv.webp", "link": "https://gabyaillet.github.io/port/vitrine/"}].map(p => ({ ...p, img: p.img.replace(/\.webp$/, '') }));
const n = P.length;
const $ = id => document.getElementById(id);
const sec = $('projets');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const eO = t => 1 - Math.pow(1 - t, 3), eIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const eQ = t => 1 - Math.pow(1 - t, 5);
const IMG = '../obtura/images/';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* le scénario, en écrans après la fin des bustes (T.pe) */
const SAY = .5, IN = 2.35, RUN = 3.6, FLY = 1.5, END = 2.4;
window.__projEndRel = IN + .6 + RUN + END + .2;

const WALL = 24, PASS = 14;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const items = [];
for (let i = 0; i < WALL + PASS; i++) {
  const wall = i < WALL, p = P[(i * 7) % n];
  items.push({ p, wall, x0: (rnd() * 2 - 1), y0: (rnd() * 2 - 1), z0: wall ? -4300 + rnd() * 1900 : -2300 + rnd() * 2000, d: rnd(), s: wall ? 1 : .8 + rnd() * .7 });
}
sec.innerHTML = `
  <div class="pj-bg"></div>
  <div class="pj-say" id="pj-say"><p class="l1">Deux personnes.</p><p class="l2">Un seul <em>studio</em>.</p></div>
  <div class="pj-car" id="pj-car"></div>
  <p class="pj-lab"><span>(04)</span>Projets</p>
  <div class="pj-field" id="pj-field">${items.map((it, i) => `<a class="fc${it.wall ? ' w' : ''}" href="${it.p.link}" target="_blank" rel="noopener" ${it.wall ? '' : 'tabindex="-1" aria-hidden="true"'} aria-label="${it.p.name}, ${it.p.cat}"><img src="${IMG}nb/projets/${it.p.img}.webp" alt="" decoding="async" loading="lazy"><img class="c" src="${IMG}hd/projets/${it.p.img}.webp" alt="" decoding="async" loading="lazy"><span>${it.p.name}</span></a>`).join('')}</div>
  <div class="pj-end" id="pj-end"><p class="k">Un projet en tête ?</p><h2>Parlons de votre <em>site</em>.</h2><a class="pj-mail" href="mailto:contact@obturastudio.fr">contact@obturastudio.fr</a></div>`;
const say = $('pj-say'), sayL = [...say.children], car = $('pj-car'), field = $('pj-field'), end = $('pj-end'), lab = sec.querySelector('.pj-lab');
const els = [...field.children];
// le mur penche un peu vers la souris (en 3D, doucement)
const tilt = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { tilt.x = e.clientX / innerWidth - .5; tilt.y = e.clientY / innerHeight - .5; }, { passive: true });

/* le mur : une grille qui remplit l'écran, avec un trou au milieu pour le contact */
let grid = null;
function layoutGrid() {
  const VW = innerWidth, VH = innerHeight, phone = VW < 760;
  const C = phone ? 3 : VW / VH > 1.9 ? 7 : 6, R = phone ? 6 : 4, gap = phone ? 6 : 10, pad = phone ? 8 : 14;
  const top = phone ? 58 : 72;   // le menu garde sa bande noire
  const w = (VW - 2 * pad - (C - 1) * gap) / C, h = (VH - top - pad - (R - 1) * gap) / R;
  const hole = phone ? ((r, c) => r === 2 || r === 3) : ((r, c) => (r === 1 || r === 2) && c >= Math.floor((C - 2) / 2) && c < Math.floor((C - 2) / 2) + 2 + (C % 2));
  const cells = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (!hole(r, c)) cells.push({ x: pad + c * (w + gap) + w / 2 - VW / 2, y: top + r * (h + gap) + h / 2 - VH / 2, r, c });
  // les cases du trou : le cadre du contact
  const hc = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (hole(r, c)) hc.push({ r, c });
  const r0 = Math.min(...hc.map(o => o.r)), r1 = Math.max(...hc.map(o => o.r)), c0 = Math.min(...hc.map(o => o.c)), c1 = Math.max(...hc.map(o => o.c));
  const box = { left: pad + c0 * (w + gap), top: top + r0 * (h + gap), width: (c1 - c0 + 1) * w + (c1 - c0) * gap, height: (r1 - r0 + 1) * h + (r1 - r0) * gap };
  // les cases plus proches du centre sont prises en dernier : le mur se remplit du bord vers le milieu
  cells.sort((a, b) => Math.hypot(b.x / VW, b.y / VH) - Math.hypot(a.x / VW, a.y / VH));
  grid = { w, h, cells, box, VW, VH };
  Object.assign(end.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' });
  els.forEach((el, i) => { el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.marginLeft = (-w / 2) + 'px'; el.style.marginTop = (-h / 2) + 'px'; el.hidden = items[i].wall && i >= cells.length; });
}
layoutGrid(); addEventListener('resize', layoutGrid);

/* le carrousel souple : créé au premier passage, piloté par le défilement */
let fc = null, lastF = -1, shown = false;
function makeCarousel() {
  const phone = innerWidth < 760;
  fc = new FlexCarousel(car, {
    items: P.map(p => ({ src: `${IMG}hd/projets/${p.img}.webp`, alt: p.name, title: p.name, subtitle: p.cat })),
    preset: 'liquid', intro: 'rise', cardHeight: phone ? .36 : .5, gap: 12, squeeze: .2,
    focusOnClick: true, captions: true, captureWheel: false, label: 'Projets d’Obtura'
  });
}

window.__projets = (s, dt) => {
  const T = window.__T; if (!T) return;
  const t0 = T.pe + IN;
  if (!fc && s > t0 - .8) makeCarousel();
  const ts = T.pe + SAY;
  const vis = s > ts - .05;
  sec.style.visibility = vis ? 'visible' : 'hidden';
  if (!vis) { lastF = -1; return; }
  sec.style.opacity = eO(clamp((s - ts) / .5)).toFixed(3);
  // la phrase : les lettres, très espacées et floues, se resserrent jusqu'à leur place, puis repartent en s'écartant
  { const a = clamp((s - ts) / 1.0), b = clamp((s - (t0 - .55)) / .55);
    say.style.visibility = a > 0 && b < 1 ? 'inherit' : 'hidden';
    if (a > 0 && b < 1) sayL.forEach((l, k) => {
      const ai = eO(clamp((a - k * .18) / .82)), bo = eIO(clamp((b - (1 - k) * .15) / .85));
      const sp = (1 - ai) * .55 + bo * .35;
      l.style.letterSpacing = (sp - (k ? .01 : .05)).toFixed(3) + 'em';
      l.style.opacity = (ai * (1 - bo)).toFixed(3);
      l.style.filter = (1 - ai) + bo > .02 ? `blur(${((1 - ai) * 14 + bo * 10).toFixed(1)}px)` : 'none';
    }); }
  // 1. le carrousel
  const run = clamp((s - t0 - .6) / RUN);
  const F0 = t0 + .6 + RUN, fl = clamp((s - F0) / FLY), out = eIO(clamp((s - F0 + .25) / .6));
  if (fc) {
    const f = run * .62;
    if (Math.abs(f - lastF) > 1e-5) { fc.drive(f); lastF = f; }
    // l'entrée du carrousel est rejouée chaque fois qu'on arrive dessus en descendant
    const on = s > t0 - .1;
    if (on && !shown) fc.replayIntro();
    shown = on;
    car.style.opacity = on ? (1 - out).toFixed(3) : '0';
    car.style.transform = out > 0 ? `scale(${(1 - out * .22).toFixed(4)})` : '';
    car.style.visibility = out >= 1 ? 'hidden' : 'inherit';
  }
  lab.style.opacity = (eO(clamp((s - t0 - .3) / .5)) * (1 - out)).toFixed(3);
  // 2. le vol entre les cartes, puis le mur
  const fv = s > F0 - .3;
  field.style.visibility = fv ? 'inherit' : 'hidden';
  if (grid && fv) {
    const { VW, VH, cells, w } = grid;
    const camZ = eIO(fl) * 2300;
    els.forEach((el, i) => {
      const it = items[i]; if (el.hidden) return;
      let x = it.x0 * VW * .62, y = it.y0 * VH * .55, z = it.z0 + camZ, sc = it.s, o;
      o = clamp((z + 4600) / 1400) * eO(clamp((s - F0 + .3) / .5));
      if (it.wall) {
        const cell = cells[i];
        const k = eQ(clamp((s - F0 - .45 - it.d * .4) / .8));
        x = lerp(x, cell.x, k); y = lerp(y, cell.y, k); z = lerp(z, 0, k); sc = lerp(sc, 1, k);
        el.classList.toggle('on', k >= 1);
      } else {
        o *= (1 - clamp(z / 350)) * (1 - clamp((fl - .7) / .3));   // ceux qui passent près de nous disparaissent
      }
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o > .002 ? 'inherit' : 'hidden';
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) scale(${sc.toFixed(4)})`;
    });
  }
  if (fv) {
    const settle = eIO(clamp((s - F0 - 1.2) / .6)), k = Math.min(1, dt * 3);
    tilt.sx += (tilt.x - tilt.sx) * k; tilt.sy += (tilt.y - tilt.sy) * k;
    field.style.transform = reduce || settle <= 0 ? '' : `rotateX(${(-tilt.sy * 5 * settle).toFixed(3)}deg) rotateY(${(tilt.sx * 7 * settle).toFixed(3)}deg) scale(${(1 - .04 * settle).toFixed(4)})`;
  }
  const ee = eO(clamp((s - F0 - 1.5) / .6));
  end.style.visibility = ee > 0 ? 'inherit' : 'hidden';
  end.style.opacity = ee.toFixed(3);
  end.style.setProperty('--k', ee.toFixed(3));
};
