/* La paroi de l'accueil : une tour de 21 m, ses voies, sa corde, et la caméra qui la grimpe au défilement. */
import { T, PETIT, lisse, mix, borne, hasard, teinte, textures, matiereMur, matierePrise, Prises, NOMS, orienter, metal, visserie, traces, panneaux, volume, chargeLettres, matiereLettre, poseLettre, Poudre, poussiere, faisceau, reflets, Rendu, soleil, placeSoleil } from './mur3d.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
const X0 = -9.5, X1 = 3.2, Y1 = 7.7, Y2 = 13, Z2 = 2.9, Y3 = 21.6, ZF = -9;
const PROFIL = [[0, 0], [Y1, 0], [Y2, Z2], [Y3, Z2 - .5]];
export const devant = (x, y) => { let i = 0; while (i < 2 && y > PROFIL[i + 1][0]) i++; const [a, b] = PROFIL[i], [c, d] = PROFIL[i + 1], t = (y - a) / (c - a); return { p: V(x, y, mix(b, d, t)), n: V(0, -(d - b), c - a).normalize() }; };
export const cote = (z, y) => ({ p: V(X1, y, z), n: V(1, 0, 0) });

function voies(r) {
  const l = [], pris = [], libre = (p, d) => pris.every((q) => q.p.distanceTo(p) > (q.d + d));
  const pose = (f, nom, t, c, mag, a = 0, o = {}) => { if (!libre(f.p, t * .8)) return null; const h = { nom, p: f.p, n: f.n, t, c, a, mag, ...o }; l.push(h); pris.push({ p: f.p, d: t * .8 }); return h; };
  return { l, pris, pose, libre };
}

// Deux mains blanches de magnésie, imprimées sur le bac quand on le tient.
function empreintes() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round';
  const d = (a, b, e, f, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.stroke(); };
  x.beginPath(); x.ellipse(256, 330, 98, 92, 0, 0, 7); x.fill(); d(182, 255, 148, 122, 44); d(232, 240, 218, 66, 47); d(286, 240, 296, 62, 47); d(336, 262, 370, 116, 42); d(172, 350, 74, 268, 50);
  const im = x.getImageData(0, 0, 512, 512), q = im.data, r = hasard(9); const b = textures().bruit.image.data;
  for (let i = 0; i < 512 * 512; i++) { const X = i % 512, Y = i / 512 | 0, k = ((Y >> 1) * 256 + (X >> 1)) * 4, n = b[k] / 255, m = b[k + 1] / 255; q[i * 4 + 3] *= borne((n * .6 + m * .7 - .38) * 3.2, 0, 1) * (.8 + .2 * r()); q[i * 4] = q[i * 4 + 1] = q[i * 4 + 2] = 255; }
  x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}
export async function paroi(toile, o = {}) {
  const [L] = await Promise.all([chargeLettres(new URL('../3d/mur.bin', import.meta.url))]);
  const rendu = new Rendu(toile, o), R = rendu.R, S = new T.Scene(), r = hasard(41); S.background = new T.Color('#1a0a3c'); S.fog = new T.FogExp2('#2a1260', .017); S.environment = reflets(R); S.environmentIntensity = .55;
  const cam = new T.PerspectiveCamera(45, 1, .12, 90);

  /* ---- la tour ---- */
  const mur = matiereMur(), f = [], Q = (a, b, c, d, col, k = 0, x = {}) => f.push({ s: [a, b, c, d], c: col, k, ...x });
  const z3 = Z2 - .5;
  Q(V(X0, 0, 0), V(X1, 0, 0), V(X1, Y1, 0), V(X0, Y1, 0), 'jaune');
  Q(V(X0, Y1, 0), V(X1, Y1, 0), V(X1, Y2, Z2), V(X0, Y2, Z2), 'violet');
  Q(V(X0, Y2, Z2), V(X1, Y2, Z2), V(X1, Y3, z3), V(X0, Y3, z3), 'rouge');
  Q(V(X1, 0, 0), V(X1, 0, ZF), V(X1, Y1, ZF), V(X1, Y1, 0), 'vert', 0, { sans: [2] });
  f.push({ s: [V(X1, Y1, 0), V(X1, Y1, ZF), V(X1, Y3, ZF), V(X1, Y3, z3), V(X1, Y2, Z2)], c: 'vert', sans: [0], O: V(X1, 0, 0) });
  // Retour de gauche, qui ferme la salle.
  // Bandes peintes en travers des pans.
  Q(V(-15, 0, 6.5), V(X0, 0, 0), V(X0, Y1, 0), V(-15, Y1, 6.5), 'rose', 0, { sans: [2] });
  Q(V(-15, Y1, 6.5), V(X0, Y1, 0), V(X0, Y2, Z2), V(-15, Y2, 8), 'rose', -.12);
  Q(V(-15, Y2, 8), V(X0, Y2, Z2), V(X0, Y3, z3), V(-15, Y3, 8), 'jaune', -.1);
  Q(V(X0, Y3, z3), V(X1, Y3, z3), V(X1, Y3, ZF), V(X0, Y3, ZF), 'encre', .3);
  // Les autres murs, au fond de la salle.
  Q(V(9, 0, -11), V(16, 0, -14), V(16, 12, -12), V(9, 12, -9), 'rose', -.1); Q(V(X1, 0, -13), V(9, 0, -11), V(9, 12, -9), V(X1, 9, -13), 'rouge', -.1);
  Q(V(16, 0, -14), V(24, 0, -8), V(24, 15, -5), V(16, 12, -12), 'jaune', -.15); Q(V(24, 0, -8), V(24, 0, 10), V(24, 10, 8), V(24, 15, -5), 'violet', .1); Q(V(24, 0, 10), V(20, 0, 24), V(18, 13, 24), V(24, 10, 8), 'vert', -.2);
  // Volumes géants vissés aux pans.
  const VOLS = [
    [devant(-7.6, 11), [[-1.6, -1.1], [1.5, -1.3], [1.2, 1.1], [-1, 1.5]], [.1, .1], 1.05, 'rose', .1],
    [devant(1.2, 9.2), [[-1.1, -.9], [1.3, -.6], [.7, 1.2], [-.8, .8]], [.1, 0], .75, 'jaune', -.15],
    [devant(-5.6, 14.6), [[-1.5, -.8], [1.2, -1.1], [1.6, .7], [-.4, 1.5]], [0, .1], .95, 'violet', .05],
    [devant(1, 19.4), [[-1.2, -.8], [1.5, -.9], [.4, 1.3]], [.2, -.1], .9, 'jaune', .1],
    [cote(-2.2, 6.2), [[-1.3, -1], [1.2, -1.2], [1.5, .8], [-.3, 1.6]], [.1, 0], .95, 'rose', .1],
    [cote(-4.2, 11.4), [[-1.4, -.9], [1.3, -1.1], [1, 1.2], [-1.1, 1]], [0, .1], 1, 'violet', -.1],
    [cote(-.9, 15.6), [[-1, -1], [1.1, -.7], [.8, 1.1], [-.6, 1.3]], [.1, .1], .8, 'jaune', .2],
    [cote(-5.4, 18), [[-1.6, -.7], [1, -1.3], [1.6, .9], [-.6, 1.2]], [0, 0], 1.05, 'rouge', 0],
  ]; const vols = VOLS.map((v) => { const m = new T.Mesh(panneaux(volume(v[0].p, v[0].n, ...v.slice(1))), mur); m.castShadow = m.receiveShadow = true; S.add(m); return m; });
  const tour = new T.Mesh(panneaux(f), mur); tour.castShadow = tour.receiveShadow = true; S.add(tour);
  const g = []; g.push({ s: [V(-30, 0, 30), V(34, 0, 30), V(34, 0, -20), V(-30, 0, -20)], c: '#230c78', O: V(0, 0, 0) });
  const gt = (x0, z0, x1, z1, c, h) => { const b = [V(x0, h, z1), V(x1, h, z1), V(x1, h, z0), V(x0, h, z0)]; g.push({ s: b, c, O: V(x0, h, z0) }); [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([i, j]) => { const A = b[i].clone(), B = b[j].clone(); A.y = B.y = 0; g.push({ s: [A, B, b[j], b[i]], c, k: -.2 }); }); };
  gt(X1 + .05, -8.5, 5.9, -2.6, 'rouge', .3); gt(X1 + .05, -2.5, 5.9, 3.2, 'rose', .3); gt(-2.4, .05, X1, 3.2, 'vert', .3); gt(-8, .05, -2.45, 3.2, 'violet', .3); gt(-2.4, 3.25, 5.9, 5.6, 'jaune', .3);
  const tapis = new T.Mesh(panneaux(g), matiereMur(true)); tapis.receiveShadow = true; S.add(tapis);

  /* ---- plafond : poutres, rampes de lumière ---- */
  const noir = new T.MeshStandardMaterial({ color: '#241050', roughness: .7, metalness: .3 }), po = [];
  for (let i = 0; i < 6; i++) { const z = -8 + i * 7; for (const [y, e] of [[25.6, .28], [24.2, .2]]) { const m = new T.Mesh(new T.BoxGeometry(64, e, e), noir); m.position.set(2, y, z); po.push(m); } for (let k = 0; k < 22; k++) { const m = new T.Mesh(new T.BoxGeometry(.12, 2, .12), noir); m.position.set(-28 + k * 2.8, 24.9, z); m.rotation.z = k % 2 ? .78 : -.78; po.push(m); } }
  const lampe = new T.MeshBasicMaterial({ color: new T.Color('#fff4dc').multiplyScalar(5) }); for (let i = 0; i < 5; i++) for (const x of [-9, 1, 11]) { const m = new T.Mesh(new T.BoxGeometry(3.4, .1, .5), lampe); m.position.set(x, 23.8, -2 + i * 7); m.rotation.y = .1; po.push(m); }
  const toit = new T.Mesh(new T.PlaneGeometry(90, 70), new T.MeshStandardMaterial({ color: '#2c1266', roughness: .9 })); toit.rotation.x = Math.PI / 2; toit.position.set(2, 26.6, 6); po.push(toit); S.add(...po);

  /* ---- lettres vissées ---- */
  const vis = [], lettres = [], mot = (t, base, n, e, c, prof, esp, ang = [], dy = []) => { const mat = matiereLettre(c); let x = 0; const q0 = orienter(n), u = V(1, 0, 0).applyQuaternion(q0), w = V(0, 1, 0).applyQuaternion(q0); [...t].forEach((ch, i) => { const q = q0.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), ang[i] || 0)), m = poseLettre(L, ch, base.clone().addScaledVector(u, x).addScaledVector(w, dy[i] || 0), q, e, mat, prof); S.add(m); vis.push(...m.userData.vis); m.userData.mot = t; lettres.push(m); x += (L[ch].a + esp) * e; }); return x; };
  const n0 = V(0, 0, 1); mot('GROS', V(-7.35, 4.2, .0), n0, 3.55, 'rouge', 1, -.012, [.05, -.03, .03, -.05], [0, .06, -.04, .05]); mot('BAC', V(-6.1, 1.2, .0), n0, 3.55, 'rouge', 1, -.012, [-.04, .03, -.03], [.02, -.05, .04]);
  const a160 = devant(-7.0, 16.15); mot('160€', a160.p, a160.n, 3.3, 'jaune', 1, -.02, [.03, -.04, .03, -.03]);

  /* ---- les prises ---- */
  const G = voies(r); G.pris.push(...[[-6.2, 5.4], [-4, 5.4], [-1.6, 5.4], [.6, 5.4], [-5, 2.4], [-2.7, 2.4], [-.6, 2.4], [-6.3, 17.3], [-4.6, 17.3], [-2.6, 17.3], [-.4, 17.3]].map(([x, y]) => ({ p: devant(x, y).p, d: 1.32 })));
  VOLS.forEach((v) => G.pris.push({ p: v[0].p, d: 1.25 }));
  // La voie du visiteur : bien visible, en gros bacs blancs et roses.
  const VOIE = []; const va = (fa, nom, t, a = 0) => { const h = { nom, p: fa.p, n: fa.n, t, c: 'blanc', a, mag: .25, voie: 1, halo: .25 }; G.l.push(h); G.pris.push({ p: fa.p, d: t * .85 }); VOIE.push(h); };
  [[1.9, 1.3, 'bac', .5], [2.4, 3.2, 'pince', .42, .3], [1.9, 7.1, 'bac', .5, -.1], [-.7, 8.35, 'plat', .52], [-2.1, 9.35, 'bac', .5, .12], [-3.1, 10.5, 'bidoigt', .46], [-1.9, 11.5, 'bac', .52, -.15], [-2.9, 12.5, 'pince', .46, .6], [-4.3, 12.62, 'bac', .5, .1], [-1.6, 13.7, 'bac', .55], [-2.4, 14.9, 'reglette', .55, .1], [1.7, 15.3, 'bac', .5, -.1], [2.3, 16.9, 'plat', .5]].forEach(([x, y, n, t, a]) => va(devant(x, y), n, t, a));
  [[1.6, 17.6, 'pince', .48, .2], [-.4, 18.0, 'bac', .5], [-1.5, 18.9, 'bidoigt', .46, .1]].forEach(([z, y, n, t, a]) => va(cote(z, y), n, t, a));
  const FINAL = { nom: 'bac', ...cote(-1.35, 20.15), t: 1.15, c: 'jaune', a: 0, mag: 1.5, voie: 1, halo: .9 }; G.l.push(FINAL); G.pris.push({ p: FINAL.p, d: 1.1 }); VOIE.push(FINAL);
  const FO = ['bac', 'reglette', 'pince', 'plat', 'bidoigt', 'goutte', 'bac', 'goutte', 'goutte'], hs = (fa, t, c) => G.pose(fa, FO[r() * FO.length | 0], t, c, r() * .9, (r() - .5) * 1.2);
  const ligne = (fn, u, y0, y1, c, t0, u0, u1) => { let y = y0, s = r() < .5 ? 1 : -1; while (y < y1) { const t = t0 * (.7 + r() * .7); if (u > u0 + t && u < u1 - t && y > .5) hs(fn(u, y), t, c); if (r() < .45) hs(fn(borne(u + (r() - .5) * 1.1, u0 + .3, u1 - .3), y + .3 + r() * .3), .1 + r() * .07, c); y += .55 + r() * .75; s = -s; u += s * (.2 + r() * .55) + (r() - .5) * .2; } };
  const C1 = ['violet', 'vert', 'rose', 'blanc', 'rouge'], C2 = ['jaune', 'vert', 'rouge', 'rose', 'blanc'], C3 = ['violet', 'jaune', 'blanc', 'vert', 'rose'], C4 = ['jaune', 'rose', 'violet', 'rouge', 'blanc'];
  for (let i = 0; i < 9; i++) { const x = X0 + .8 + i * 1.42; ligne(devant, x, .8, Y1 - .25, C1[i % 5], .24, X0, X1); ligne(devant, x + .3, Y1 + .35, Y2 - .3, C2[i % 5], .27, X0, X1); ligne(devant, x - .1, Y2 + .3, Y3 - .4, C3[i % 5], .26, X0, X1); }
  for (let i = 0; i < 6; i++) ligne((z, y) => cote(z, y), -.8 - i * 1.4, .7, Y3 - .4, C4[i % 5], .27, ZF, y0z(i));
  function y0z() { return -.3; }
  const gauche = (u, y) => { const a = V(X0, y, y < Y1 ? 0 : y < Y2 ? mix(0, Z2, (y - Y1) / (Y2 - Y1)) : Z2), b = V(-15, y, y < Y1 ? 6.5 : y < Y2 ? mix(6.5, 8, (y - Y1) / (Y2 - Y1)) : 8), n = V(.77, 0, .64); return { p: a.lerp(b, u / 8.4), n: n.normalize() }; };
  for (let i = 0; i < 5; i++) ligne(gauche, 1 + i * 1.5, .8, Y1 - .4, C1[(i + 3) % 5], .28, 0, 8);
  // Le reste de la salle, flou : quelques taches de couleur suffisent.
  const fond = (u, y) => { const a = V(24, y, mix(-8, 10, u)); a.x -= .02; return { p: a, n: V(-1, 0, 0) }; }; for (let i = 0; i < 26; i++) hs(fond(r(), 1 + r() * 7), .4 + r() * .25, C2[i % 5]);
  // Des prises sur les volumes.
  for (const [iv, v] of VOLS.entries()) { const q = orienter(v[0].n, v[5]), pts = v[1], s = v[2]; pts.forEach((A, i) => { if (i % 2) return; const B = pts[(i + 1) % pts.length], M = (x, y, z) => V(x, y, z).applyQuaternion(q).add(v[0].p), a = M(A[0], A[1], 0), b = M(B[0], B[1], 0), c = M(s[0], s[1], v[3]), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); G.l.push({ nom: FO[(i + pts.length) % 9], p: a.add(b).add(c).multiplyScalar(1 / 3), n, t: .27, c: C4[(i + 2) % 5] === v[4] ? 'blanc' : C4[(i + 2) % 5], a: r(), mag: .7, vol: iv }); }); }

  /* ---- dégaines et corde ---- */
  const fil = (pts, ray, seg, ferme) => new T.TubeGeometry(new T.CatmullRomCurve3(pts, ferme, 'centripetal'), seg, ray, PETIT ? 7 : 10, ferme);
  const mousqueton = fil([[0, .062], [.03, .052], [.036, .02], [.03, -.03], [.02, -.058], [0, -.066], [-.024, -.052], [-.03, 0], [-.024, .05]].map(([x, y]) => V(x, y, 0)), .0068, 60, true), acier = metal(), doigt = new T.MeshStandardMaterial({ color: '#ff4316', metalness: .85, roughness: .3 });
  const ANCRES = [devant(2.75, 3.6), devant(2.7, 6.7), devant(.1, 9.0), devant(-1.35, 10.6), devant(-1.2, 12.3), devant(-.7, 14.0), devant(1.5, 16.2), cote(.9, 18.35), cote(-.25, 20.3)], Cl = [];
  const plaquette = new T.CylinderGeometry(.034, .034, .014, 24).rotateX(Math.PI / 2), sangle = new T.BoxGeometry(.021, .2, .005), GA = new T.Group();
  ANCRES.forEach((A, i) => { const k = 1.7, g = new T.Group(), ec = A.p.clone().addScaledVector(A.n, .05), pl = new T.Mesh(plaquette, acier); pl.position.copy(A.p).addScaledVector(A.n, .012); pl.quaternion.copy(orienter(A.n)); pl.scale.setScalar(1.6);
    const m1 = new T.Mesh(mousqueton, acier), m2 = new T.Mesh(mousqueton, i % 2 ? doigt : acier), s = new T.Mesh(sangle, new T.MeshStandardMaterial({ color: teinte(['rose', 'jaune', 'vert'][i % 3]), roughness: .85 })); m1.position.y = -.05; s.position.y = -.2; m2.position.y = -.36; m1.rotation.y = 1.2; m2.rotation.y = .5; m2.rotation.z = Math.PI; g.add(m1, m2, s); g.position.copy(ec); g.scale.setScalar(k); g.rotation.y = i * .9; g.traverse((x) => { x.castShadow = true; }); GA.add(g, pl); Cl.push(ec.clone().add(V(0, -.42 * k, .0)).addScaledVector(A.n, .02)); });
  S.add(GA);
  const pts = [V(2.55, .05, 4.5), V(2.9, .06, 4.2), V(2.6, .4, 3.9), V(2.5, 1.02, 3.5), V(2.7, 2.1, 1.5)]; Cl.forEach((c, i) => { if (i) { const b = Cl[i - 1], m = b.clone().lerp(c, .5); m.z += .1; if (i === 7) m.set(X1 + .18, 17.25, z3 + .3); pts.push(m); } pts.push(c); });
  const mCorde = new T.MeshStandardMaterial({ roughness: .8, envMapIntensity: .6 }); const uC = { value: 0 };
  mCorde.onBeforeCompile = (s) => { s.uniforms.tt = uC; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;uniform float tt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=uv;float ec=.02*sin(tt*.9+position.y*.8);transformed.z+=ec+.02;transformed.x+=ec*.6;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;uniform float uLong;').replace('#include <color_fragment>', '#include <color_fragment>\nvec2 c=vec2(vC.x*uLong*26.,vC.y*8.);float br=abs(fract(c.x+c.y*.5)-.5)+abs(fract(c.x-c.y*.5)-.5);vec3 a=vec3(.04,.62,.33),b=vec3(1.,.95,.98);float k=step(.62,fract(c.x*.13+vC.y));diffuseColor.rgb=mix(a,b,k)*(.55+.55*br);'); s.uniforms.uLong = { value: mCorde.userData.l }; };
  const corde = (p, seg, ray = .021) => { const c = new T.CatmullRomCurve3(p, false, 'centripetal'); mCorde.userData.l = c.getLength(); const m = new T.Mesh(new T.TubeGeometry(c, seg, ray, PETIT ? 8 : 12), mCorde); m.castShadow = true; m.receiveShadow = true; S.add(m); return m; };
  corde(pts, 420); const h2 = devant(-8.6, 21).p; corde([h2.clone().add(V(0, 0, .15)), V(-8.7, 14, 3.4), V(-8.9, 8, 3.3), V(-8.5, 3, 3.5), V(-8.2, .06, 3.7), V(-7.4, .05, 4.2), V(-7.7, .05, 5)], 260);

  const mMain = new T.MeshStandardMaterial({ map: empreintes(), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 1, color: '#fffdf8' }), mains = [-1, 1].map((k) => { const m = new T.Mesh(new T.PlaneGeometry(.62, .62), mMain), a = cote(FINAL.p.z - k * 1.3, FINAL.p.y - .62); m.position.copy(a.p).addScaledVector(a.n, .02); m.quaternion.copy(orienter(a.n, -k * .18)); m.scale.x = k; mMain.side = T.DoubleSide; m.renderOrder = 3; S.add(m); return m; });

  /* ---- en bas, celui qui tient la corde : on ne le voit que de tout en haut ---- */
  const gens = new T.Group(), M = (c, ru = .8) => new T.MeshStandardMaterial({ color: teinte(c), roughness: ru }), cap = (r, l, mat, a, b) => { const A = V(...a), B = V(...b), m = new T.Mesh(new T.CapsuleGeometry(r, A.distanceTo(B), 6, 14), mat); m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; return m; };
  const qui = (x, z, ry, haut, bas, tif, tient) => { const g = new T.Group(), peau = M('#d99a72'), H = M(haut), J = M(bas), t = new T.Mesh(new T.SphereGeometry(.115, 20, 16), peau), k = new T.Mesh(new T.SphereGeometry(.128, 20, 16), M(tif, .95)); t.position.set(0, 1.56, .06); k.position.set(0, 1.6, .0); k.scale.set(1, .95, 1); g.add(t, k, cap(.15, 0, H, [-.09, 1.28, 0], [.09, 1.28, 0]), cap(.15, 0, H, [0, 1.28, 0], [0, 1.0, 0]), cap(.085, 0, J, [-.1, .9, 0], [-.17, .14, .06]), cap(.085, 0, J, [.1, .9, 0], [.18, .14, -.12]), cap(.06, 0, M('blanc'), [-.18, .05, .02], [-.19, .05, .2]), cap(.06, 0, M('blanc'), [.18, .05, -.16], [.2, .05, .02]));
    if (tient) g.add(cap(.05, 0, H, [-.22, 1.3, 0], [-.3, 1.42, .22]), cap(.042, 0, peau, [-.3, 1.42, .22], [-.05, 1.62, .5]), cap(.05, 0, H, [.22, 1.3, 0], [.33, 1.05, .1]), cap(.042, 0, peau, [.33, 1.05, .1], [.12, .95, .38])); else g.add(cap(.05, 0, H, [-.22, 1.3, 0], [-.42, 1.08, .06]), cap(.042, 0, peau, [-.42, 1.08, .06], [-.2, .98, .16]), cap(.05, 0, H, [.22, 1.3, 0], [.42, 1.08, .06]), cap(.042, 0, peau, [.42, 1.08, .06], [.2, .98, .16]));
    g.position.set(x, .3, z); g.rotation.y = ry; gens.add(g); };
  qui(2.5, 3.9, 2.9, 'rouge', 'encre', '#2b1410', true); qui(4.4, 4.7, 3.5, 'violet', '#1c5c4a', '#7a3d16', false); qui(5.1, 4.2, 3.0, 'vert', '#2a2a55', '#15100e', false); S.add(gens);

  /* ---- lumière ---- */
  S.add(new T.HemisphereLight('#cdb8ff', '#4a1fb0', .42)); const DIR = V(-.5, .62, .78).normalize(), cle = soleil(S, '#fff0d8', 3.1, PETIT ? 7.5 : 9, PETIT ? 1024 : 2048);
  const rim = new T.DirectionalLight('#ff4f93', .75); rim.position.set(12, 3, 5); S.add(rim); const bas = new T.DirectionalLight('#7a4dff', .5); bas.position.set(-3, -8, 6); S.add(bas); const flanc = new T.DirectionalLight('#ffe2b8', 1.5); flanc.position.set(14, 12, -1); S.add(flanc);
  const pool = new T.SpotLight('#fff3dc', 120, 26, .42, .75, 1.7); S.add(pool, pool.target);
  const fais = [faisceau(V(-12, 25, 13), V(-3, 3, 0), .25, 3.2, '#ffd9a0', .3), faisceau(V(-5, 25, 15), V(0, 7, 1), .25, 3, '#fff0dd', .24), faisceau(V(13, 25, 10), V(3.5, 6, -1), .25, 3, '#ffb3d0', .26), faisceau(V(14, 25, -2), V(4, 12, -4), .25, 3.2, '#ffe0b0', .24)]; S.add(...fais);
  const pous = poussiere(S, PETIT ? 260 : 520, [14, 10, 14]), poudre = new Poudre(S, PETIT ? 260 : 460);

  /* ---- les plaques : des panneaux où viennent se poser les textes de la page ---- */
  const plaques = []; const mPl = (c) => new T.MeshStandardMaterial({ color: teinte(c), roughness: .55, envMapIntensity: .5 });
  function poserPlaque(P, w, h) { // P : { el, plan:{p,n}, cam, ndc:[x,y], c }
    const { el, cle: k } = P, c2 = new T.PerspectiveCamera(k.fov, w / h, .1, 90); c2.position.copy(k.p); if (k.haut) c2.up.copy(k.haut); c2.lookAt(k.t); if (k.roulis) c2.rotateZ(k.roulis); c2.updateMatrixWorld();
    P.ke = null; const pl = P.plan, d = V(P.ndc[0], P.ndc[1], .5).unproject(c2).sub(c2.position).normalize(), t = pl.p.clone().sub(c2.position).dot(pl.n) / d.dot(pl.n), pt = c2.position.clone().addScaledVector(d, t), prof = pt.clone().sub(c2.position).dot(c2.getWorldDirection(V())), s = 2 * prof * Math.tan(k.fov * Math.PI / 360) / h * (P.ech || 1);
    P.s = s; P.w = el.offsetWidth; P.h = el.offsetHeight; P.q = P.sol ? new T.Quaternion().setFromRotationMatrix((() => { const y = V(0, 1, 0).applyQuaternion(c2.quaternion).setY(0).normalize(), z = V(0, 1, 0); return new T.Matrix4().makeBasis(new T.Vector3().crossVectors(y, z), y, z); })()) : orienter(pl.n, P.a || 0); P.pt = pt; const e = P.sol ? .001 : .09; P.dev = e;
    if (P.m) { S.remove(P.m); P.m.geometry.dispose(); S.remove(...P.v); P.v.forEach((x) => x.dispose()); S.remove(P.tr); P.m = null; }
    if (!P.sol) { const W = P.w * s, H = P.h * s, b = Math.min(.05, W * .02), sh = [[-W / 2, -H / 2 + b * .4], [W / 2 - b, -H / 2], [W / 2, H / 2 - b], [-W / 2 + b, H / 2]], M = (x, y, z) => V(x, y, z).applyQuaternion(P.q).add(pt), av = sh.map(([x, y]) => M(x, y, e)), ar = sh.map(([x, y]) => M(x * 1.012, y * 1.012, 0)), F = [{ s: av, c: 'blanc', sans: [0, 1, 2, 3] }]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.push({ s: [ar[i], ar[j], av[j], av[i]], c: 'blanc', sans: [0, 1, 2, 3] }); }
      const G = panneaux(F); P.mat ||= mPl(P.c || 'blanc'); P.mat.transparent = true; P.m = new T.Mesh(G, P.mat); P.m.renderOrder = 7; /* dessiné après la poudre : elle passe toujours derrière */ P.m.castShadow = P.m.receiveShadow = true; S.add(P.m); const rr = borne(12 * s, .012, .06), mg = 17 * s; P.v = visserie([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ p: M(x * (W / 2 - mg), y * (H / 2 - mg), e), q: P.q, r: rr }))); S.add(...P.v);
      P.tr = traces([{ p: pt, n: pl.n, t: 1, a: 0, sx: W * .62, sy: H * .66, mag: 0, halo: 0 }]); S.add(P.tr); }
  }
  let prises; const toutes = G.l;
  function monter(w, h, cles) { // recalcule les plaques et retire les prises qu'elles recouvrent
    for (const P of plaques) { P.cle = cles(P); poserPlaque(P, w, h); }
    const iq = plaques.filter((P) => !P.sol).map((P) => ({ P, q: P.q.clone().invert() })), cache = VOLS.map((v) => iq.some(({ P, q }) => { const d = v[0].p.clone().sub(P.pt).applyQuaternion(q); return Math.abs(d.z) < 1 && Math.abs(d.x) < P.w * P.s / 2 + 1.45 && Math.abs(d.y) < P.h * P.s / 2 + 1.25; })), ok = toutes.filter((k) => !(k.vol >= 0 && cache[k.vol]) && iq.every(({ P, q }) => { const d = k.p.clone().sub(P.pt).applyQuaternion(q); return Math.abs(d.z) > .8 || Math.abs(d.x) > P.w * P.s / 2 + k.t * .62 || Math.abs(d.y) > P.h * P.s / 2 + k.t * .55; }));
    vols.forEach((m, i) => { m.visible = !cache[i]; });
    prises?.enleve(); prises = api.prises = new Prises(S, ok); api.voie = VOIE.filter((k) => ok.includes(k)); R.shadowMap.needsUpdate = true;
  }
  function echelle(P, k) { if (P.sol || P.ke === k) return; P.ke = k; const v = k > .02; for (const m of [P.m, ...P.v, P.tr]) { m.visible = v; m.scale.setScalar(k); m.position.copy(P.pt).multiplyScalar(1 - k); } }
  const mm = new T.Matrix4(), mv = new T.Matrix4(), mE = new T.Matrix4();
  function colle(P, w, h) { // matrice CSS qui pose l'élément sur son panneau
    mv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const c = P.pt.clone().addScaledVector(P.plan.n, P.dev + .004), v = c.clone().applyMatrix4(cam.matrixWorldInverse); if (v.z > -.3) return null;
    mE.compose(c, P.q, V(P.s * (P.ke ?? 1), -P.s * (P.ke ?? 1), P.s)); mm.set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 1, 0, 0, 0, 0, 1).multiply(mv).multiply(mE); const e = mm.elements, k = 1 / e[15]; const n = c.project(cam); if (Math.abs(n.x) > 3 || Math.abs(n.y) > 3) return null;
    return `matrix3d(${[e[0], e[1], 0, e[3], e[4], e[5], 0, e[7], 0, 0, 1, 0, e[12], e[13], 0, e[15]].map((x) => +(x * k).toFixed(7)).join()})`;
  }
  R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
  const vs = V(), vs2 = V(), cell = V(99, 99, 99), dirv = V(); let temps = 0;
  const api = { S, vols, cam, R, rendu, poudre, lettres, FINAL, VOIE, plaques, monter, colle, echelle, mMain, sol: tapis,  tour, fais, cle,
    image(dt, foc, ouv) {
      temps += dt; uC.value = temps; cam.updateMatrixWorld(); cam.getWorldDirection(dirv); vs.copy(cam.position).addScaledVector(dirv, Math.min(6, foc)); vs.set(Math.round(vs.x), Math.round(vs.y), Math.round(vs.z));
      if (!vs.equals(cell)) { cell.copy(vs); placeSoleil(cle, vs, DIR); R.shadowMap.needsUpdate = true; }
      pool.target.position.lerp(vs2.copy(cam.position).addScaledVector(dirv, foc), .5); pool.position.copy(pool.target.position).add(vs2.set(-3, 7, 8)); if (cam.position.x > 4.6) pool.position.add(vs2.set(9, 0, -5)); pool.target.updateMatrixWorld();
      const vg = cam.position.y > 18.2; if (vg !== gens.visible) { gens.visible = vg; R.shadowMap.needsUpdate = true; }
      if (prises.avance(dt)) R.shadowMap.needsUpdate = true;
      poudre.avance(dt, rendu.H); pous.material.uniforms.t.value = temps; pous.material.uniforms.h.value = rendu.H; pous.material.uniforms.c.value.copy(cam.position); fais.forEach((x) => { x.material.uniforms.t.value = temps; });
      rendu.u.foc.value = foc; rendu.u.ouv.value = ouv; rendu.image(S, cam, temps);
    } };
  vis.length && S.add(...visserie(vis)); S.add(traces(lettres.map((m) => { const b = m.geometry.boundingSphere, e = m.scale.x; return { p: b.center.clone().multiplyScalar(e).setZ(0).applyQuaternion(m.quaternion).add(m.position), n: V(0, 0, 1).applyQuaternion(m.quaternion), t: b.radius * e * .98, a: 0, mag: 0, halo: 0 }; })));
  return api;
}
