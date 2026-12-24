/* L'accueil : le défilement fait monter la caméra le long de la paroi, les textes sont posés sur ses panneaux. */
import { T, PETIT, lisse, mix, borne, gestes } from './mur3d.js';
import { paroi, cote, devant } from './paroi.js';
const racine = document.documentElement, FORCE = /[?&]3d=1\b/.test(location.search), PALIER = .36, V = (a) => new T.Vector3(...a);
// Chaque étape : où se tient la caméra (p), ce qu'elle regarde (t), l'angle (f), où se pose le panneau à l'écran (n).
const LARGE = {
  sol: { p: [-6.0, .9, 7.3], t: [-1.2, 3.25, 0], f: 62, o: .3 },
  planning: { p: [-3.7, 6.9, 7.2], t: [-1.5, 10.5, 1.8], f: 54, n: [.4, -.05], o: .3 },
  tarifs: { p: [-5.4, 13.4, 10.8], t: [-2.3, 15.8, 2.7], f: 50, n: [-.03, -.46], o: .3 },
  club: { p: [6.0, 20.6, 2.6], t: [6.9, 0, -.7], f: 64, n: [.4, -.02], o: .05, haut: [-.2, 0, -1] },
  sommet: { p: [7.3, 20.0, -.3], t: [3.2, 20.0, -2.6], f: 50, n: [.42, -.12], o: .4 },
  premier: { p: [10.4, 7.9, .4], t: [3.2, 8.7, -2.6], f: 54, n: [.16, .0], o: .3 },
  avis: { p: [9.6, 1.3, 2.4], t: [3.2, 4.7, -2.9], f: 62, n: [.02, -.28], o: .3 },
};
const HAUT = {
  sol: { p: [-3.0, .5, 14.3], t: [-2.1, 1.25, 0], f: 72, r: .15, o: .3 },
  planning: { p: [-4.0, 7.3, 8.6], t: [-3.1, 11.5, 2.0], f: 62, n: [.03, -.29], o: .3 },
  tarifs: { p: [-4.6, 12.6, 16.6], t: [-3.35, 15.2, 2.7], f: 60, n: [0, -.35], o: .3 },
  club: { p: [5.0, 20.3, 1.6], t: [5.7, 0, 3.6], f: 76, n: [.0, -.46], o: .1, haut: [-.1, 0, -1] },
  sommet: { p: [7.5, 19.6, -.2], t: [3.2, 19.35, -1.5], f: 62, n: [0, -.38], o: .4 },
  premier: { p: [10.5, 8.2, .6], t: [3.2, 8.6, -2.9], f: 62, n: [0, -.2], o: .3 },
  avis: { p: [10.2, 1.4, 1.2], t: [3.2, 4.9, -2.9], f: 66, n: [0, -.36], o: .3 },
};
// Points de passage entre deux étapes : [de, fraction, réglage]
const VERS = {
  sol: [[.3, { p: [-3.4, 3.5, 2.6], t: [-.3, 4.6, 0], f: 62, o: .5 }], [.62, { p: [.9, 5.9, 3.3], t: [-.3, 9.2, .8], f: 66, o: .5 }]],
  planning: [[.5, { p: [-1.3, 10.7, 4.9], t: [-2.1, 14.4, 2.8], f: 66, o: .5 }]],
  tarifs: [[.4, { p: [2.6, 16.6, 6.0], t: [2.2, 17.4, 1.8], f: 62, o: .5 }], [.7, { p: [6.9, 18.6, 4.2], t: [3.4, 15.5, -.4], f: 66, o: .3 }]],
  club: [[.5, { p: [6.8, 18.7, 2.4], t: [3.4, 15.8, -1.4], f: 60, o: .4 }]],
  sommet: [[.45, { p: [13.4, 17.2, 12.6], t: [.4, 11.4, 0], f: 54, o: .2 }], [.6, { p: [14.2, 13.6, 13.8], t: [0, 9.2, 0], f: 55, o: .2 }]],
  premier: [], avis: [],
};
async function demarre() {
  const toile = document.getElementById('paroi'), secs = [...document.querySelectorAll('[data-etape]')], calme = matchMedia('(pointer:coarse)').matches;
  await document.fonts?.ready; await window.passage;
  const A = await paroi(toile), { cam, rendu, poudre } = A; let W = 0, H = 0, piste = [], K, repos = {}, seuils = [];
  const plaque = (nom, plan, o) => { const el = document.querySelector(`[data-etape=${nom}] .plaque`), P = { nom, el, plan, ...o }; A.plaques.push(P); return P; };
  plaque('planning', { p: devant(0, 10).p, n: devant(0, 10).n }, { c: 'blanc' }); plaque('tarifs', { p: devant(0, 17).p, n: devant(0, 17).n }, { c: '#2a0f5e' });
  plaque('club', { p: V([0, 0, 0]), n: V([0, 1, 0]) }, { sol: true }); plaque('sommet', cote(0, 20), { c: 'blanc' }); plaque('premier', cote(0, 9), { c: 'jaune' }); plaque('avis', cote(0, 3), { c: 'blanc' });

  /* Suivi : une suite de poses, reliées par des courbes sans dépassement. */
  const champs = (k) => [...k.p, ...k.t, k.f, k.o, k.r || 0, ...(k.haut || [0, 1, 0])];
  function prepare() {
    const w = toile.clientWidth, h = toile.clientHeight; if (w === W && Math.abs(h - H) < 130 && calme && piste.length) { return; } W = w; H = h; K = w / h > .95 ? LARGE : HAUT;
    cam.aspect = W / H; rendu.taille(W, H); const pts = []; repos = {};
    secs.forEach((s, i) => { const nom = s.dataset.etape, y = s.offsetTop + (s.offsetHeight - H) / 2; repos[nom] = i ? y : 0; });
    secs.forEach((s, i) => { const nom = s.dataset.etape, y = repos[nom], pl = i ? H * PALIER : 0; const c = champs(K[nom]); if (i) pts.push([y - pl, c]); pts.push([y + pl, c]); const n = secs[i + 1]; if (n) { const a = y + pl, b = repos[n.dataset.etape] - H * PALIER; for (const [t, k] of VERS[nom]) pts.push([mix(a, b, t), champs(k)]); } });
    piste = pts.map(([y, v]) => ({ y, v, d: v.map(() => 0) }));
    for (let i = 1; i < piste.length - 1; i++) { const a = piste[i - 1], b = piste[i], c = piste[i + 1], h0 = b.y - a.y, h1 = c.y - b.y; b.v.forEach((v, j) => { const s0 = (v - a.v[j]) / h0, s1 = (c.v[j] - v) / h1; b.d[j] = s0 * s1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / s0 + (h1 + 2 * h0) / s1); }); }
    A.monter(W, H, (P) => { const k = K[P.nom]; P.ndc = P.nom === 'club' && W > H && W / H < 1.5 ? [k.n[0] + .13, k.n[1]] : k.n; P.ech = borne(Math.min((H - 150) / (P.el.offsetHeight * 1.08), (W - 36) / (P.el.offsetWidth * 1.03)), .72, 1); return { p: V(k.p), t: V(k.t), fov: k.f, haut: k.haut && V(k.haut).normalize() }; });
    // À quel moment la caméra frôle chaque prise de la voie.
    const q = new T.Vector3(); seuils = A.voie.map((h) => { let m = 1e9, at = 0; for (let y = 0; y <= repos.sommet; y += H / 24) { const c = pose(y); q.set(c[0], c[1], c[2]); const d = q.distanceTo(h.p); if (d < m) { m = d; at = y; } } return { h, y: h === A.FINAL ? repos.sommet - H * .2 : Math.max(at, H * .25), fait: false }; });
  }
  function pose(y) {
    const P = piste; if (y <= P[0].y) return P[0].v; const n = P.length - 1; if (y >= P[n].y) return P[n].v; let i = 0; while (y > P[i + 1].y) i++;
    const a = P[i], b = P[i + 1], h = b.y - a.y, t = (y - a.y) / h, t2 = t * t, t3 = t2 * t; return a.v.map((v, j) => (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * h * a.d[j] + (3 * t2 - 2 * t3) * b.v[j] + (t3 - t2) * h * b.d[j]);
  }
  const vise = { x: 0, y: 0, a: 0, b: 0 }; let y = scrollY, dernier = 0, tourne = false, debut = 0, secousse = 0, visible = true;
  const haut = new T.Vector3(), cible = new T.Vector3(), tmp = new T.Vector3(), bout = new T.Vector3();
  function placer(yy, t) {
    const c = pose(yy); vise.a += (vise.x - vise.a) * .05; vise.b += (vise.y - vise.b) * .05; cam.position.set(c[0], c[1], c[2]); cible.set(c[3], c[4], c[5]); haut.set(c[9], c[10], c[11]).normalize();
    cam.up.copy(haut); cam.lookAt(cible); if (c[8]) cam.rotateZ(c[8]);
    const d = Math.min(9, cam.position.distanceTo(cible)); tmp.set(vise.a * .045 * d + Math.sin(t * .31) * .012 * d, -vise.b * .03 * d + Math.sin(t * .43 + 1) * .01 * d, 0).applyQuaternion(cam.quaternion); cam.position.add(tmp); cam.lookAt(cible); if (c[8]) cam.rotateZ(c[8]);
    if (secousse > .001) { cam.rotateZ(Math.sin(t * 61) * .006 * secousse); cam.rotateX(Math.sin(t * 53 + 1) * .006 * secousse); }
    cam.fov = c[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return [c[7], cam.position.distanceTo(cible)];
  }
  function textes(dt = 9) {
    for (const P of A.plaques) {
      const la = y > repos[P.nom] - H * (P.la ? 1.5 : 1.2) && !(P.nom === 'planning' && y > repos.tarifs - H * .75 && y < repos.club); if (la && !P.la && dt < 1) poudre.bouffee(P.pt.clone().addScaledVector(P.plan.n, .2), P.plan.n, PETIT ? 10 : 18, 2.6, .55, 1.6);
      if (la !== P.la) { P.tp = P.la === undefined ? 9 : 0; P.la = la; A.R.shadowMap.needsUpdate = true; } P.tp = (P.tp || 0) + dt; P.k = la ? 1 - Math.exp(-P.tp * 9) * Math.cos(P.tp * 17) : Math.max(0, 1 - P.tp * 5); A.echelle(P, P.k); if (P.tp < 1.2) A.R.shadowMap.needsUpdate = true;
      const m = A.colle(P, W, H); let ok = !!m && P.k > .02; if (ok) { tmp.copy(cam.position).sub(P.pt).normalize(); ok = tmp.dot(P.plan.n) > .2; } const pr = ok && Math.abs(y - repos[P.nom]) < H * .75; if (P.ok !== ok) { P.ok = ok; P.el.style.opacity = ok ? 1 : 0; if (!ok) P.el.style.transform = 'none'; } if (ok) P.el.style.transform = m + ' translate(-50%,-50%)'; if (P.pr !== pr) { P.pr = pr; P.el.style.pointerEvents = pr ? 'auto' : 'none'; } }
  }
  function voie(dt) {
    let n = 0; for (const s of seuils) {
      if (!s.fait && y >= s.y) { s.fait = true; s.h.fond = .1; if (s.h === A.FINAL) explose(); else { A.prises.etat(s.h, 1.15); A.prises.claque(s.h, .8); if (n++ < 3 && !Object.values(repos).some((r) => Math.abs(y - r) < H * PALIER)) poudre.bouffee(tmp.copy(s.h.p).addScaledVector(s.h.n, .25).clone(), s.h.n, PETIT ? 7 : 12, .8, .34, 1.7); } } else if (s.fait && y < s.y - H * .15) { s.fait = false; s.h.fond = 0; if (s.h === A.FINAL) mains = 0; else A.prises.etat(s.h, .25, 0); }
    }
    const o = A.mMain.opacity; A.mMain.opacity += (mains - o) * Math.min(1, dt * 5);
  }
  let mains = 0, pret = false;
  function explose() { mains = 1; secousse = 1; const h = A.FINAL; h.fond = .06; A.prises.claque(h, 1.3); const p = h.p.clone().addScaledVector(h.n, .6); poudre.bouffee(p, h.n, PETIT ? 44 : 76, 3.0, .6, 2.1); poudre.bouffee(p, h.n, PETIT ? 50 : 90, 5.6, .2, 2.4); }

  /* La lumière monte et les lettres se plaquent au mur, une par une. */
  const L = A.lettres.filter((m) => m.userData.mot !== '160€'); let arrivee = scrollY < innerHeight * .5;
  function entree(t) {
    A.rendu.uE.expo.value = .92 * mix(.55, 1, lisse(0, .9, t)); if (!arrivee) return;
    L.forEach((m, i) => { const k = t - .12 - i * .085, e = m.scale.x; m.userData.z0 ??= m.position.z; if (k > 0 && !m.userData.la) { m.userData.la = 1; const b = m.geometry.boundingSphere.center; poudre.bouffee(tmp.set(b.x * e, b.y * e, .5).applyQuaternion(m.quaternion).add(m.position).clone(), new T.Vector3(0, 0, 1), PETIT ? 7 : 11, 1.6, .6, 1.7); } const f = k <= 0 ? 0 : Math.exp(-k * 7) * Math.cos(k * 26); m.scale.z = e * (1 - .32 * f); }); A.R.shadowMap.needsUpdate = true; if (t > 1.9) { arrivee = false; }
  }
  const lances = new Set(); let geste = 0, saute = false; for (const e of ['scroll', 'touchstart', 'touchmove']) addEventListener(e, () => { geste = performance.now(); }, { passive: true });
  function presse(m) { lances.add(m); m.userData.tp = 0; }
  function boucle(t) {
    if (!tourne) return; requestAnimationFrame(boucle); if (PETIT && pret && !FORCE) { const cal = t - geste > 1500 && y === scrollY && !lances.size; if (t - dernier < (cal ? 26 : 10)) { saute = saute || cal; return; } } const dt = Math.min(.05, (t - dernier) / 1000 || .016), reel = (t - dernier) / 1000; dernier = t; const s = t / 1000; if (!debut) debut = s;
    y += (scrollY - y) * (1 - Math.exp(-Math.min(reel || dt, .3) * 9)); if (Math.abs(scrollY - y) > H * 2.5) y = scrollY; if (Math.abs(scrollY - y) < .4) y = scrollY;
    secousse *= Math.exp(-dt * 3); if (!pret) { entree(s - debut); pret = s - debut > 2.2; }
    for (const m of lances) { const k = m.userData.tp += dt; m.scale.z = m.scale.x * (1 - .3 * Math.exp(-k * 7) * Math.cos(k * 26)); A.R.shadowMap.needsUpdate = true; if (k > 1) lances.delete(m); }
    if (rendu.trop && !FORCE) return secours(); if (rendu.lent && pret && y === scrollY && !lances.size && !A.prises.vives.size && poudre.t > poudre.fin && secousse < .01) return;
    const [o, f] = placer(y, s); voie(dt); textes(dt); A.image(dt, f, o); if (reel < .5 && !saute) rendu.mesure(reel); saute = false;
  }
  const marche = () => { const v = visible && !document.hidden && racine.classList.contains('grimpe'); if (v && !tourne) { tourne = true; dernier = performance.now(); requestAnimationFrame(boucle); } else if (!v) tourne = false; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; marche(); }).observe(document.getElementById('voie'));
  document.addEventListener('visibilitychange', marche);
  // Appareil trop lent ou contexte perdu : on revient aux vues fixes.
  // Le texte lu reste au même endroit de l'écran, alors que la page devient plus courte.
  function secours() {
    if (!racine.classList.contains('grimpe')) return; tourne = false; visible = false;
    const pied = document.querySelector('.tapis'), nom = Object.keys(repos).reduce((a, b) => Math.abs(repos[b] - scrollY) < Math.abs(repos[a] - scrollY) ? b : a), P = A.plaques.find((q) => q.nom === nom), auPied = pied.getBoundingClientRect().top < innerHeight * .75, el = auPied ? pied : P?.el, bas = document.querySelector('.tete').offsetHeight + 12;
    let h = el && (auPied || P.ok) ? el.getBoundingClientRect().top : null; racine.classList.remove('grimpe', 'prete', 'allumee'); A.plaques.forEach((q) => q.el.removeAttribute('style'));
    if (!el) return; const r = el.getBoundingClientRect(); h = h === null ? (innerHeight - r.height) / 2 : h; if (!auPied) h = Math.max(bas, Math.min(h, innerHeight - r.height - 12)); scrollTo({ top: scrollY + r.top - h, behavior: 'instant' });
  }
  toile.addEventListener('webglcontextlost', secours);

  gestes({ cam, poudre, prises: () => A.prises, lettres: A.lettres, solides: [A.tour, ...A.vols], taille: () => [W, H], actif: () => tourne, presse, vise, calme });
  // Au clavier, un lien d'un panneau amène la caméra devant lui.
  document.addEventListener('focusin', (e) => { const s = e.target.closest?.('[data-etape]'); if (s && s.dataset.etape !== 'sol' && Math.abs(scrollY - repos[s.dataset.etape]) > H * .5 && e.target.matches(':focus-visible')) scrollTo({ top: repos[s.dataset.etape], behavior: 'instant' }); });

  racine.classList.add('prete'); prepare(); let att; addEventListener('resize', () => { clearTimeout(att); att = setTimeout(prepare, 120); }); y = scrollY;
  toile._mur = { A, prepare, pose, repos: () => repos, regle: (yy) => { tourne = false; poudre.fin = 0; y = yy; const [o, f] = placer(yy, 0); entree(9); mains = yy > repos.sommet - 5 ? 1 : 0; A.mMain.opacity = mains; seuils.forEach((s) => { const ok = yy >= s.y; if (ok !== s.fait) { s.fait = ok; if (s.h !== A.FINAL) A.prises.etat(s.h, ok ? 1.15 : .25, ok ? .1 : 0); } }); textes(); A.image(.016, f, o); }, explose, secours, boucle: () => { tourne = false; marche(); } };
  dernier = performance.now(); placer(y, 0); racine.classList.add('allumee'); marche();
}
if (racine.classList.contains('grimpe')) demarre().catch((e) => { racine.classList.remove('grimpe', 'prete', 'allumee'); console.warn(e); });
