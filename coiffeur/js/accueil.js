/* L'accueil : un seul plateau derrière toute la page. Le défilement déplace la caméra, coupe, teint et coiffe. */
import { Scene, possible, doux, mel } from './moteur.js';
import { decor, mots, mixe, passe, noeuds, AUB, CREME } from './decor.js';
import { TEINTES } from './teintes.js';
const $ = s => document.querySelector(s), html = document.documentElement, calme = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- le nuancier marche avec ou sans la 3D */
const radios = [...document.querySelectorAll('[name=nuance]')], nomT = $('#nu-nom'), lienT = $('#nu-lien'); let choisie = null, dernier = null, S = null, d, m;
const montre = t => { nomT.textContent = TEINTES[t].nom; lienT.href = `rendez-vous.html?envie=colorer&temps=0&teinte=${t}`; radios.forEach(r => r.checked = r.value === t); };
const teindre = (t, x, y) => { choisie = t; montre(t); if (S) { const w = S.monde(x, y, .3); S.vers(t, w[0], w[1]); } };
document.querySelector('.nu-choix').addEventListener('change', e => { const r = e.target.parentElement.getBoundingClientRect(); teindre(e.target.value, r.left + r.width / 2, r.top); });

/* passer des images fixes a la scene, ou l'inverse, change la hauteur de la page : on garde ce qui est a l'ecran a sa place */
const garde = change => { const m = innerHeight / 2, e = [...document.querySelectorAll('.vue,.pied')].find(x => { const r = x.getBoundingClientRect(); return r.top <= m && r.bottom > m; }), h = e && e.getBoundingClientRect().top; html.style.overflowAnchor = 'none'; change(); if (!e || scrollY < 1) return; const a = e.classList.contains('vue') ? e.parentElement : e; for (let i = 0; i < 2; i++) scrollTo({ top: a.getBoundingClientRect().top + scrollY - h, behavior: 'instant' }); };
/* l'appareil ne suit pas : les images prennent la place tout de suite, la page raccourcit une fois le defilement pose */
const abandonne = () => { html.classList.add('repli'); document.querySelectorAll('.vue').forEach(v => { v.style.opacity = ''; }); let doigt = 0, mn; const arme = () => { clearTimeout(mn); mn = setTimeout(() => { if (doigt) return; for (const [n, f] of ev) removeEventListener(n, f); garde(() => html.classList.remove('vivant', 'repli')); }, 350); }, ev = [['scroll', arme], ['touchstart', () => { doigt = 1; }], ['touchend', () => { doigt = 0; arme(); }], ['touchcancel', () => { doigt = 0; arme(); }]]; for (const [n, f] of ev) addEventListener(n, f, { passive: true }); arme(); };

function commence() {
  const c = $('#plateau'), petit = Math.min(innerWidth, innerHeight) < 700;
  S = new Scene({ canvas: c, meches: petit ? 118 : 190, rubans: petit ? 5 : 7, seuls: petit ? 4 : 6, dprMax: petit ? 1.15 : 1.75, ombre: petit ? 512 : 1024, leger: petit });
  S.paireCiseaux(); S.chouchous(); garde(() => html.classList.add('vivant'));
  const actes = [...document.querySelectorAll('[data-acte]')]; let pts = [], W = 0, Hh = 0, ys = scrollY, debut = 0, sx = 0, sy = 0, mx = 0, my = 0, avantCoupe = -1;
  const mesure = () => { if (!S || S.perdu) return; const ok = innerHeight >= 480; if (ok !== html.classList.contains('vivant')) { garde(() => html.classList.toggle('vivant', ok)); ys = scrollY; } if (!c.clientWidth) return; const vh = c.clientHeight, y = scrollY; pts = actes.map(e => { const r = e.getBoundingClientRect(), t = r.top + y; return { n: e.dataset.acte, vue: e.querySelector('.vue'), y0: Math.max(0, t), y1: Math.max(0, t) + Math.max(0, r.height - innerHeight) }; }); if (c.clientWidth !== W || Math.abs(vh - Hh) > 90) { W = c.clientWidth; Hh = vh; d = decor(S, W, Hh); if (m) for (const q in m) S.gl.deleteTexture(m[q].t); m = mots(S, d); }
    /* tout en bas, le rideau noue remonte avec la page : le texte reste dans l'ouverture */
    const f = pts[pts.length - 1], fin = document.documentElement.scrollHeight - innerHeight, b0 = (Hh - f.vue.clientHeight) / 2; f.y1 = Math.max(f.y0, fin); [b0, b0 + Math.max(0, fin - f.y0)].forEach((v, i) => { const q = -v * 2 * d.H / Hh, k = d.actes.avis.cam[i]; k.oeil = [0, q, k.oeil[2]]; k.vise = [0, q, k.vise[2]]; }); };
  mesure(); addEventListener('resize', mesure); new ResizeObserver(mesure).observe(document.body);
  /* la teinte de chaque acte, tant que la cliente n'a pas choisi la sienne */
  const teinteDe = (n, p) => choisie || (n === 'nappe' ? p < .22 ? 'henne' : p < .5 ? 'acajou' : p < .78 ? 'rose' : 'miel' : { tresse: 'miel', raide: 'noir' }[n] || 'henne');
  const etat = y => { let i = 0; while (i < pts.length - 1 && y >= pts[i + 1].y0) i++; const a = pts[i], b = pts[i + 1]; if (y <= a.y1 || !b) return { a, b: a, k: 0, p: a.y1 > a.y0 ? Math.min(1, Math.max(0, (y - a.y0) / (a.y1 - a.y0))) : .5 }; return { a, b, k: (y - a.y1) / Math.max(1, b.y0 - a.y1), p: 1 }; }, vite = k => Math.min(1, Math.max(0, (k - .16) / .68));
  const lumDe = (n, p) => { const A = d.actes[n]; return A.lum2 ? mixe(A.lum, A.lum2, doux(.3, .85, p)) : A.lum; };
  let tq = 'henne', touche = 0, glisse = null;
  const image = (t, dt, sec) => {
    ys += (scrollY - ys) * (sec ? 1 : 1 - Math.pow(.0009, dt / 1000)); if (Math.abs(scrollY - ys) < .4) ys = scrollY;
    const { a, b, k, p } = etat(ys), A = d.actes[a.n], B = d.actes[b.n], q = doux(.04, .96, k); if (!debut) debut = t; const ouv = sec ? 0 : doux(0, 1, (t - debut) / 1700), main = !sec && t - debut < 1900 && !touche && a.n === 'rideau';
    S.vise(A.pose, B.pose, vite(k));
    if (main) { const u = S.pousse; u.x = mel(-1.2, 1.3, ouv) * d.e.l; u.y = d.haut ? .5 : .2; u.f = .85 * Math.sin(Math.PI * Math.min(1, ouv * 1.05)); u.vise = 0; }
    sx += (mx - sx) * .05; sy += (my - sy) * .05; const ca = mixe(A.cam[0], A.cam[1], p), cb = mixe(B.cam[0], B.cam[1], 0), C = k ? mixe(ca, cb, q) : ca; C.oeil = [C.oeil[0] + sx * .28, C.oeil[1] - sy * .18, C.oeil[2] + (1 - ouv) * .3]; S.cam = C; S.lum = k ? mixe(lumDe(a.n, 1), lumDe(b.n, 0), q) : lumDe(a.n, p);
    /* la coupe */
    const pc = a.n === 'rideau' ? doux(0, 1, (p - .1) / .62) * .75 + Math.min(1, Math.max(0, (p - .1) / .62)) * .25 : 1; if (pc > 0 || avantCoupe > 0) passe(S, d, a.n === 'rideau' ? pc : 1); avantCoupe = pc;
    const rem = a.n === 'rideau' ? doux(.1, .8, k) : 1; for (const o of S.tombe) if (o && !o.rev) o.rem = rem;
    pts.forEach((o, i) => { if (!o.vue) return; const v = o.n === a.n ? 1 - doux(.04, .42, k) : o.n === b.n ? doux(.5, .9, k) : 1; if (v !== o.o) { o.o = v; o.vue.style.opacity = v === 1 ? '' : v.toFixed(3); } });
    /* les mots du decor suivent la page */
    const n = k > .5 ? b.n : a.n, mot = n === 'rideau' ? m.nom : m[n]; S.lettres = mot || null;
    if (mot) { if (mot.y0 == null) mot.y0 = mot.y; const h = n === a.n ? k : k - 1; mot.y = mot.y0 + h * 2 * d.H * 1.04; if (n === 'rideau') { const f = doux(.38, .8, p); mot.c = AUB.map((v, i) => mel(CREME[i], v, f)); } }
    noeuds(S, d, n === 'avis' || n === 'noue' && (k === 0 || k > .8 || b.n === 'avis'));
    const tv = teinteDe(n, n === a.n ? p : 0); if (tv !== tq) { tq = tv; const w = S.monde(W * (n === 'nappe' ? .15 : .5), Hh * .5, .3); S.vers(tv, w[0], w[1]); if (n === 'nappe') montre(tv); }
    const pr = n === 'rideau' ? .92 : n === 'nappe' ? .4 : .5; S.pousse.r = d.haut ? .5 : .75; if (S.pousse.vise) S.pousse.f += (pr - S.pousse.f) * .12; else S.pousse.f *= .965; if (performance.now() - S.pousse.t > 1400) S.pousse.vise = 0; S.pousse.xr != null && (S.pousse.x += (S.pousse.xr - S.pousse.x) * .25, S.pousse.y += (S.pousse.yr - S.pousse.y) * .25);
  };
  /* au doigt ou a la souris : on ecarte les cheveux, et on teint en glissant */
  const bouge = e => { touche = 1; mx = e.clientX / W * 2 - 1; my = e.clientY / Hh * 2 - 1; const w = S.monde(e.clientX, e.clientY, .7), u = S.pousse; if (u.f < .03) { u.x = w[0]; u.y = w[1]; } else u.vx = Math.max(-.2, Math.min(.2, u.vx + (w[0] - (u.xr ?? w[0])) * .4)); u.xr = w[0]; u.yr = w[1]; u.vise = 1; u.t = performance.now(); if (glisse) { const x = Math.min(9, Math.max(0, Math.floor(e.clientX / W * 10))), r = radios[x]; if (Math.abs(e.clientX - glisse.x) > 14) glisse.ok = 1; if (glisse.ok && r.value !== tq) { tq = r.value; teindre(r.value, e.clientX, e.clientY); } } };
  addEventListener('pointermove', bouge, { passive: true });
  const nu = $('.acte-nappe'); nu.addEventListener('pointerdown', e => { if (!e.target.closest('a,label,input')) glisse = { x: e.clientX }; }, { passive: true }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { glisse = null; }, { passive: true });
  nu.addEventListener('click', e => { if (e.target.closest('a,label,input,fieldset')) return; const r = radios[Math.min(9, Math.floor(e.clientX / W * 10))]; tq = r.value; teindre(r.value, e.clientX, e.clientY); });
  radios.forEach(r => r.addEventListener('change', () => { tq = r.value; }));
  /* premiere image, puis la boucle */
  S.mats(); image(performance.now(), 16, 1); debut = 0; S.net(); if (tq !== 'henne') S.front.r = 99; S.dessine(); S.lance(image);
  S.quandPerdu = abandonne;
  if (window.__essai) window.__S = { S, image, saute: y => { scrollTo({ top: y, behavior: 'instant' }); ys = y; }, etat: () => etat(ys), pts: () => pts };
}
const pret = () => { if (calme.matches || innerHeight < 480 || !possible()) return; try { commence(); } catch (e) { html.classList.remove('vivant'); S = null; console.info(e.message); } };
document.fonts.load('60px Shrikhand', 'Mèche').then(() => requestAnimationFrame(() => setTimeout(pret, 30)), pret);
