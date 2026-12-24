/* L'ouverture des pages Tarifs et Le salon : la même chevelure, arrêtée dès qu'elle sort de l'écran. */
import { Scene, possible, doux } from './moteur.js';
import { ouverture } from './decor.js';
const o = document.querySelector('[data-ouv]'), n = o.dataset.ouv, c = o.querySelector('canvas');
const commence = () => {
  const petit = innerWidth < 700, S = new Scene({ canvas: c, meches: petit ? 90 : 150, rubans: petit ? 5 : 6, seuls: 4, dprMax: petit ? 1.15 : 1.75, leger: petit, ombre: petit ? 512 : 1024 }); let d, W = 0, H = 0, sx = 0, mx = 0;
  const radios = [...document.querySelectorAll('[name=l]')], voulue = () => Math.max(0, radios.findIndex(r => r.checked)), rien = () => !radios.some(r => r.checked); let de = n === 'tarifs' ? 'l3' : 'b', a = de, k = 1;
  const mesure = () => { const w = c.clientWidth, h = c.clientHeight; if (!w || w === W && Math.abs(h - H) < 60) return; W = w; H = h; if (d) S.gl.deleteTexture(d.mot.t); d = ouverture(S, n, W, H); S.cam = d.cam; S.lum = d.lum; S.lettres = d.mot; };
  mesure(); new ResizeObserver(mesure).observe(c);
  const choisit = () => { const v = 'l' + (rien() ? 3 : voulue()); if (v === a) return; S.depart('_d'); de = '_d'; a = v; k = 0; }; radios.forEach(r => r.addEventListener('change', choisit));
  const image = () => { if (k < 1) k = Math.min(1, k + .014); S.vise(de, a, doux(0, 1, k)); sx += (mx - sx) * .05; S.cam = { ...d.cam, oeil: [d.cam.oeil[0] + sx * .5, 0, 8.6] }; if (performance.now() - (S.pousse.t || 0) > 1200) S.pousse.f *= .96; };
  o.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), w = S.monde(e.clientX - r.left, e.clientY - r.top, .6), u = S.pousse; mx = e.clientX / W * 2 - 1; Object.assign(u, { x: w[0], y: w[1], f: Math.min(.6, u.f + .08), r: .55, t: performance.now() }); }, { passive: true });
  S.mats(); image(); S.net(); if (n === 'tarifs') choisit(); S.dessine(); o.classList.add('vif'); S.quandPerdu = () => o.classList.remove('vif'); S.lance(image); if (window.__essai) window.__S = { S, image };
};
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && possible()) document.fonts.load('60px Shrikhand', 'Tarifs').then(() => setTimeout(() => { try { commence(); } catch (e) { console.info(e.message); } }, 30));
