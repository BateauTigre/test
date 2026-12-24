/* Les pages intérieures : un pan de la paroi derrière toute la page. La caméra descend au rythme du défilement, les panneaux de la page y restent vissés. */
import { T, PETIT, lisse, mix, borne, hasard, teinte, matiereMur, Prises, orienter, metal, visserie, traces, panneaux, volume, chargeLettres, matiereLettre, poseLettre, Poudre, poussiere, faisceau, reflets, Rendu, soleil, placeSoleil, gestes } from './mur3d.js';
const V = (x, y, z) => new T.Vector3(x, y, z), racine = document.documentElement, D = 9, FOV = 48;
const PAGES = { // mots, couleur du mur, des lettres, des prises, et d'où part la caméra
  planning: { mur: 'violet', autre: 'rose', lettre: 'jaune', p: ['jaune', 'rose', 'blanc', 'vert', 'rouge'], de: [-3.4, -2.6, -2.4], vers: [.5, .35], roulis: .05, l: ['Le', 'planning'] },
  tarifs: { mur: 'vert', autre: 'jaune', lettre: 'jaune', p: ['violet', 'jaune', 'blanc', 'rose', 'rouge'], de: [3.4, -2.4, -2.2], vers: [-.5, .3], roulis: -.05, l: ['160€', '210€'], pas: 1.4 },
  club: { mur: 'jaune', autre: 'rouge', lettre: 'rouge', p: ['violet', 'vert', 'rose', 'blanc', 'rouge'], de: [-3, 2.6, -2.0], vers: [.4, -.4], roulis: -.06, l: ['Un club,', 'donc', 'des gens'], lp: ['Un club,', 'donc des', 'gens'] },
  essai: { mur: 'rouge', autre: 'violet', lettre: 'jaune', p: ['violet', 'blanc', 'vert', 'jaune', 'rose'], de: [3.0, -3.0, -2.6], vers: [-.4, .45], roulis: .06, l: ['Viens', 'essayer'] },
  chute: { mur: 'violet', autre: 'rouge', lettre: 'jaune', p: ['jaune', 'rose', 'blanc', 'vert', 'rouge'], de: [-1, 4.6, -1.8], vers: [.1, -.9], roulis: .16, l: ['Raté,', 'la prise', 'a tourné.'], chute: 1 },
};
async function demarre() {
  const toile = document.getElementById('pan'), nom = toile.dataset.pan, C = PAGES[nom], calme = matchMedia('(pointer:coarse)').matches;
  const L = await chargeLettres(new URL(`../3d/${nom}.bin`, import.meta.url)); await document.fonts?.ready; await window.passage;
  const rendu = new Rendu(toile), R = rendu.R, S = new T.Scene(); S.background = new T.Color('#1a0a3c'); S.fog = new T.FogExp2('#2a1260', .012); S.environment = reflets(R); S.environmentIntensity = .55;
  const cam = new T.PerspectiveCamera(FOV, 1, .12, 70), mur = matiereMur(), ouv = document.querySelector('.ouv'), poses = [...document.querySelectorAll('.pose')];
  S.add(new T.HemisphereLight('#cdb8ff', '#4a1fb0', .5)); const DIR = V(-.55, .62, .7).normalize(), cle = soleil(S, '#fff0d8', 3.0, 8, PETIT ? 1024 : 2048), rim = new T.DirectionalLight('#ff4f93', .7); rim.position.set(12, 1, 5); S.add(rim);
  const pool = new T.SpotLight('#fff3dc', 110, 26, .46, .8, 1.7); S.add(pool, pool.target); const poudre = new Poudre(S, PETIT ? 220 : 380), pous = poussiere(S, PETIT ? 180 : 360, [14, 10, 12]);
  const fx = [faisceau(V(-9, 9, 9), V(-1, -4, 0), .25, 2.8, '#ffd9a0', .3), faisceau(V(8, 10, 8), V(2, -4, 0), .25, 2.8, '#fff0dd', .22)], FG = new T.Group(); FG.add(...fx); S.add(FG);
  let W = 0, H = 0, m = 1, objets = [], prises, lettres = [], solides = [], ancres = [], yMax = 0; const matL = matiereLettre(C.lettre);
  function batir() {
    const w = toile.clientWidth, h = toile.clientHeight, doc = document.body.scrollHeight; if (w === W && Math.abs(h - H) < 130 && doc < yMax) return; W = w; H = h; yMax = doc + H * .8; m = 2 * D * Math.tan(FOV * Math.PI / 360) / H; cam.aspect = W / H; rendu.taille(W, H);
    prises?.enleve(); objets.forEach((o) => { S.remove(o); if (!lettres.includes(o)) o.geometry?.dispose(); }); objets = []; lettres = [];
    const r = hasard(nom.length * 31), lw = W * m, lh = yMax * m + 6, X = lw / 2 + 3.5, f = [], haut = H * m, z = [];
    // Une suite de panneaux, plus ou moins penchés, de haut en bas.
    let y = 5, zz = 0, i = 0; const fond = -lh - 3; z.push([y, 0]);
    const oh = ouv.offsetHeight * m + 1; while (y > fond) { const e = i === 0 ? oh + 5 : 5 + r() * 5, y2 = y - e, z2 = i === 0 ? 0 : borne(zz + (r() - .5) * 1.3, -.7, 0), c = C.mur, k = i === 0 ? 0 : [(-.1), .1, -.04][i % 3]; f.push({ s: [V(-X, y2, z2), V(X, y2, z2), V(X, y, zz), V(-X, y, zz)], c, k, sans: [1, 3] }); z.push([y2, z2]); y = y2; zz = z2; i++; }
    const zA = (yy) => { for (let k = 1; k < z.length; k++) if (yy >= z[k][0]) return mix(z[k - 1][1], z[k][1], (z[k - 1][0] - yy) / (z[k - 1][0] - z[k][0])); return 0; }, nA = (yy) => { const d = (zA(yy + .1) - zA(yy - .1)) / .2; return V(0, -d, 1).normalize(); }, en = (x, yy) => ({ p: V(x, yy, zA(yy)), n: nA(yy) });
    const tour = new T.Mesh(panneaux(f), mur); tour.castShadow = tour.receiveShadow = true; S.add(tour); objets.push(tour); solides = [tour];
    // Le mot de la page, en lettres vissées, à la largeur de l'écran.
    const pas = C.pas || .84, port = W / H < .95, mots = port && C.lp || C.l, large = (t) => [...t].reduce((s, c) => s + (c === ' ' ? .24 : L[c].a) - .015, 0), tete = document.querySelector('.tete').offsetHeight * m, dispo = (ouv.dataset.haut ? +ouv.dataset.haut : port ? .5 : .62) * haut, plusL = Math.max(...mots.map(large)), ex = Math.min(lw * (port ? .9 : .84) / plusL, dispo / (mots.length * pas)), vis = [];
    let by = -tete - ex * .86 - .12; ancres = []; mots.forEach((t, j) => { let x = -lw * (port ? .45 : .44) + (j % 2 && !port ? Math.min(.55, lw * .88 - large(t) * ex) : 0); const x0 = x; [...t].forEach((ch, k) => { if (ch === ' ') { x += .24 * ex; return; } const a = (r() - .5) * .1, tomb = C.chute && ch === 's' ? 1 : 0, q = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), a - tomb * .5), o = poseLettre(L, ch, V(x, by + (r() - .5) * .05 * ex - tomb * .22 * ex, 0), q, ex, matL); S.add(o); objets.push(o); lettres.push(o); vis.push(...o.userData.vis); x += (L[ch].a - .015) * ex; }); ancres.push({ x: x + .15 * ex, x0, y: by + .1 * ex, ex }); by -= ex * pas; });
    const bas = by + ex * .6; const vv = visserie(vis), tl = traces(lettres.map((o) => { const b = o.geometry.boundingSphere, e = ex; return { p: b.center.clone().multiplyScalar(e).setZ(0).applyQuaternion(o.quaternion).add(o.position), n: V(0, 0, 1), t: b.radius * e * .98, a: 0, mag: 0, halo: 0 }; })); S.add(...vv, tl); objets.push(...vv, tl);
    // Volumes et prises : sur toute la hauteur, en évitant le mot et les panneaux de texte.
    const boites = [...document.querySelectorAll('[data-panneau],.niveaux>h2')].filter((e) => e.offsetWidth).map((e) => { const b = e.getBoundingClientRect(); return [(b.left - W / 2) * m, (b.right - W / 2) * m, -(b.top + scrollY) * m, -(b.bottom + scrollY) * m]; }), libre = (x, yy, d) => !boites.some(([a, b, t, u]) => x > a - d && x < b + d && yy < t + d && yy > u - d) && !(yy > bas - d * .4 && yy < -tete + d && ancres.some((q) => x > q.x0 - d && x < q.x + d * .3 && yy > q.y - .3 * ex && yy < q.y + .8 * ex)), pris = [], l = [];
    const loin = (p, d) => pris.every((q) => q.p.distanceTo(p) > q.d + d);
    for (let k = 0, n = lh * (port ? .5 : 1.1); k < n; k++) { const x = (r() - .5) * (lw + 1), yy = -r() * lh, t = 1 + r() * .7; if (!libre(x, yy, t * .75) || !loin(V(x, yy, 0), t * 1.1) || (yy > bas - t * 1.35 - .3 && x < Math.max(...ancres.map((q) => q.x)) + t * 1.3)) continue; const a = en(x, yy), np = 4 + (r() * 2 | 0), P = Array.from({ length: np }, (_, i) => { const w = i / np * 6.283 + r() * .5; return [Math.cos(w) * t * (.8 + r() * .4), Math.sin(w) * t * (.8 + r() * .3)]; }), c = r() < .55 ? C.autre : C.p[r() * 5 | 0], g = new T.Mesh(panneaux(volume(a.p, a.n, P, [(r() - .5) * .3, (r() - .5) * .3], t * .62, c === C.mur ? C.autre : c, 0)), mur); g.castShadow = g.receiveShadow = true; S.add(g); objets.push(g); solides.push(g); pris.push({ p: a.p, d: t * 1.15 }); }
    const FO = ['bac', 'reglette', 'pince', 'plat', 'bidoigt', 'goutte', 'bac', 'goutte', 'plat'], n = Math.min(PETIT ? 520 : 900, lh * lw * 2.1); for (let k = 0; k < n; k++) { const x = (r() - .5) * (lw + 2.4), yy = 1 - r() * lh, t = r() < .1 ? .5 + r() * .2 : .1 + r() * r() * .32; if (!libre(x, yy, t * .8)) continue; const a = en(x, yy); if (!loin(a.p, t * .8)) continue; const c = C.p[((x + 9) / 1.7 + r() * .8 | 0) % 5]; l.push({ nom: FO[r() * 9 | 0], p: a.p, n: a.n, t, c, a: (r() - .5) * 1.2, mag: r() }); pris.push({ p: a.p, d: t * .8 }); }
    cadrer(); prises = new Prises(S, l); vue = null; fige = -1; cell.set(99, 99, 99); R.shadowMap.needsUpdate = true;
  }
  // Cadrage de l'ouverture : l'angle est choisi, la distance et le centre se calculent pour que le mot tienne entre l'en-tête et le panneau.
  const O = { t: V(0, 0, 0), d: V(0, 0, 1), k: 9 };
  function cadrer() {
    const P = []; for (const a of ancres) for (const x of [0, .25, .5, .75, 1].map((k) => mix(a.x0, a.x, k))) for (const u of C.pas ? [-.34, .74] : [-.14, .74]) P.push(V(x, a.y + u * a.ex, .1)); const mt = ouv.querySelector('.ouv-mot'), h0 = 1 - 2 * (document.querySelector('.tete').offsetHeight + 14) / H, basse = (ouv.offsetTop + ouv.offsetHeight - parseFloat(getComputedStyle(ouv).paddingBottom) - mt.offsetHeight - 6), h1 = 1 - 2 * Math.min(basse, H * .93) / H, hb = W / H < .95 ? h1 : -.86, g0 = (mt.offsetLeft - 30) / W * 2 - 1, g1 = (mt.offsetLeft + mt.offsetWidth + 30) / W * 2 - 1;
    O.d.set(C.de[0] - C.vers[0], C.de[1] - C.vers[1], D + C.de[2]).normalize(); if (W / H < .95) O.d.x *= .7, O.d.normalize(); O.t.set(0, -H * m / 2, 0); O.k = 9; cam.up.set(0, 1, 0); cam.updateProjectionMatrix();
    for (let i = 0; i < 40; i++) { cam.position.copy(O.t).addScaledVector(O.d, O.k); cam.lookAt(O.t); cam.rotateZ(C.roulis); cam.updateMatrixWorld(); let a = 9, b = -9, c = 9, e = -9; for (const q of P) { pp.copy(q).project(cam); a = Math.min(a, pp.x); b = Math.max(b, pp.x); c = Math.min(c, pp.y - (pp.x > g0 && pp.x < g1 ? h1 - hb : 0)); e = Math.max(e, pp.y); } const f = Math.max((b - a) / 1.84, (e - c) / (h0 - hb)); pp.set((a + b) / 2, (c + e) / 2 - (h0 + hb) / 2, 0).multiplyScalar(O.k * Math.tan(FOV * Math.PI / 360)); pp.x *= cam.aspect; pp.applyQuaternion(cam.quaternion); O.t.x += pp.x * .7; O.t.y += pp.y * .7; O.k *= 1 + (f - 1) * .6; }
  }
  const pp = V(0, 0, 0), ph = V(0, 0, 0); let vue = null;
  function place() { // étiquettes vissées sous les grands chiffres : elles suivent la caméra
    const la = y < H; if (!la && vue === false) return; vue = la; poses.forEach((e) => { const a = ancres[+e.dataset.ligne]; ph.set(a.x, a.y - a.ex * .19, .2).project(cam); pp.set(a.x0 + a.ex * .16, a.y - a.ex * .19, .2).project(cam); e.style.transform = `translate(${((pp.x + 1) * W / 2).toFixed(1)}px,${((1 - pp.y) * H / 2 + y - ouv.offsetTop).toFixed(1)}px) rotate(${Math.atan2((pp.y - ph.y) * H, (ph.x - pp.x) * W).toFixed(3)}rad)`; });
  }
  R.shadowMap.autoUpdate = false; const vise = { x: 0, y: 0, a: 0, b: 0 }, cell = V(99, 99, 99), vs = V(), cible = V(), tmp = V(); let y = scrollY, tourne = false, dernier = 0, debut = 0; let fige = -1, geste = 0, saute = false; const lances = new Set(); for (const e of ['scroll', 'touchstart', 'touchmove']) addEventListener(e, () => { geste = performance.now(); }, { passive: true });
  function placer(yy, t) {
    const k = 1 - lisse(0, H * .7, yy), yc = -(yy + H / 2) * m; vise.a += (vise.x - vise.a) * .05; vise.b += (vise.y - vise.b) * .05; const bx = vise.a * .3 + Math.sin(t * .31) * .06;
    ph.copy(O.t).addScaledVector(O.d, O.k); ph.x += bx * 1.4; ph.y -= vise.b * .4; pp.copy(O.t); cam.position.set(bx * .15, yc, D).lerp(ph, k); cible.set(bx * .15, yc, 0).lerp(pp, k); cam.up.set(0, 1, 0); cam.lookAt(cible); cam.rotateZ(C.roulis * k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return [cam.position.distanceTo(cible), mix(.05, .28, k)];
  }
  function image(dt, foc, o, t) {
    vs.set(0, Math.round(-(y + H / 2) * m), 0); if (!vs.equals(cell)) { cell.copy(vs); placeSoleil(cle, vs, DIR); R.shadowMap.needsUpdate = true; } if (prises.avance(dt)) R.shadowMap.needsUpdate = true;
    const yc = -(y + H / 2) * m; pool.target.position.set(0, yc + .6, 0); pool.position.set(-3, yc + 7, 9); pool.target.updateMatrixWorld(); FG.position.y = yc; poudre.avance(dt, rendu.H); const u = pous.material.uniforms; u.t.value = t; u.h.value = rendu.H; u.c.value.copy(cam.position); fx.forEach((x) => { x.material.uniforms.t.value = t; }); rendu.u.foc.value = foc; rendu.u.ouv.value = o; rendu.image(S, cam, t);
  }
  const presse = (o) => { lances.add(o); o.userData.tp = 0; };
  function boucle(t) {
    if (!tourne) return; requestAnimationFrame(boucle); if (PETIT && debut && t / 1000 - debut > 3) { const cal = t - geste > 1500 && y === scrollY && !lances.size; if (t - dernier < (cal ? 26 : 10)) { saute = saute || cal; return; } } const reel = (t - dernier) / 1000, dt = Math.min(.05, reel || .016), s = t / 1000; dernier = t; if (!debut) debut = s; y = scrollY; const e = s - debut;
    rendu.uE.expo.value = .94 * mix(.6, 1, lisse(0, .8, e)); if (e < 2 && y < H * .6) { lettres.forEach((o, i) => { const k = e - .1 - i * .05; if (k > 0 && !o.userData.la) { o.userData.la = 1; o.userData.tp = 0; lances.add(o); const b = o.geometry.boundingSphere.center, q = o.scale.x; poudre.bouffee(tmp.set(b.x * q, b.y * q, .4).add(o.position).clone(), V(0, 0, 1), PETIT ? 5 : 8, 1.4, .45, 1.5); } }); }
    for (const o of lances) { const k = o.userData.tp += dt; o.scale.z = o.scale.x * (1 - .3 * Math.exp(-k * 7) * Math.cos(k * 26)); R.shadowMap.needsUpdate = true; if (k > 1) lances.delete(o); }
    if (rendu.lent && e > 3 && y === fige && !lances.size && !prises.vives.size && poudre.t > poudre.fin) return; fige = y;
    const [f, o] = placer(y, s); place(); image(dt, f, o, s); if (reel < .5 && !saute) rendu.mesure(reel); saute = false;
  }
  const marche = () => { const v = !document.hidden; if (v && !tourne) { tourne = true; dernier = performance.now(); requestAnimationFrame(boucle); } else if (!v) tourne = false; };
  document.addEventListener('visibilitychange', marche); toile.addEventListener('webglcontextlost', () => { tourne = false; racine.classList.remove('grimpe', 'allumee'); });
  racine.classList.add('prete'); batir(); let att; const re = () => { clearTimeout(att); att = setTimeout(batir, 260); }; addEventListener('resize', re); new ResizeObserver(re).observe(document.body);
  gestes({ cam, poudre, prises: () => prises, lettres: { *[Symbol.iterator]() { yield* lettres; } }, solides: { includes: (o) => solides.includes(o), *[Symbol.iterator]() { yield* solides; } }, taille: () => [W, H], actif: () => tourne, presse, vise, calme });
  toile._mur = { A: { rendu }, repos: () => { const k = {}; for (let i = 0; i < 12; i++) k[i] = Math.min(i * H * .8, document.documentElement.scrollHeight - H); return k; }, regle: (yy) => { tourne = false; poudre.fin = 0; y = yy; const [f, o] = placer(yy, 0); place(); rendu.uE.expo.value = .94; image(.016, f, o, 0); } };
  y = scrollY; placer(y, 0); racine.classList.add('allumee'); marche();
}
if (racine.classList.contains('grimpe')) demarre().catch((e) => { racine.classList.remove('grimpe', 'prete', 'allumee'); console.warn(e); });
