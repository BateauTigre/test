// L'aperçu du devis : le meuble se reconstruit planche par planche pendant qu'on bouge les curseurs, avec ses cotes dans l'espace.
import { creer, borne, mix } from './moteur.js';
import { planches } from './meubles.js';
import { voler, ligne, tracer, cadence } from './film.js';
import { cm } from './calcul.js';
export async function apercu(boite, fige) {
  const canvas = boite.querySelector('canvas'), svg = boite.querySelector('svg'), petit = innerWidth < 1000, cad = cadence(petit, fige);
  await document.fonts.load('700 16px Rokkitt');
  const A = await creer(canvas, { petit, console: false, lettres: false }), cotes = ['l', 'p', 'h'].map(k => ({ k, ...ligne(svg) }));
  A.montrer({}); A.uDec.uMotF.value = 0; A.U.uRelief.value = 1.2;
  let W = 0, H = 0, L = [], but = [], dep = null, ta = 0, c = null, cad0 = null, cadre = null, lacet = -.42, lacetB = -.42, bois = '', avant = '', fr = 1, vu = true, boucle = 0, tr = 0, dernier = 0, mort = false, neuf = true;
  const t0 = performance.now(), copie = b => ({ ...b, c: [...b.c], d: [...b.d], q: [...b.q] });
  const cadrer = c => { const plan = c.type === 'plan', l = c.l * 10, h = plan ? 900 : c.h * 10, p = c.p * 10; return { l, h, p, y0: plan ? 900 - c.h * 10 : 0, cy: h * .5 }; };
  const camera = () => { const { l, h, p } = cadre, r = W / H, champ = 30, tv = Math.tan(champ * Math.PI / 360), haut = W < 1000 && H < 420 ? .60 : .66, ca = Math.abs(Math.cos(lacet)), sa = Math.abs(Math.sin(lacet)), larg = l * ca + p * sa, prof = (l * sa + p * ca) / 2, D = Math.max((larg + 420) / (2 * tv * r), (h + 420 * Math.max(1, h / 1500)) / (2 * tv * haut)) + prof, y = mix(1150, 1500, borne(h / 2400, 0, 1)); return { oeil: [Math.sin(lacet) * D, Math.max(y, h * .62), Math.cos(lacet) * D], cible: [0, h * .5, 0], champ, dy: petit ? -.09 : -.05, ouv: .5, point: D }; };
  const dessiner = t => {
    A.taille(W, H, Math.max(.4, cad.dpr(W, H))); const g = Math.max(cadre.l, cadre.h * .9); A.U.uCone.value = mix(.925, .845, borne((g - 700) / 3000, 0, 1)); A.zone(0, 0, Math.max(1500, cadre.l * .62)); A.uF.uExpo.value = { noyer: 2.6, bouleau: 1.75, frene: 1.85, hetre: 2 }[c.bois] || 2.05; A.uDec.uNappe.value.set(0, .9, 2.4, 1);
    const P = camera(); A.pose(P); A.front(-.82, -.5, .28, fr >= 1 ? 9 : mix(cadre.l / 1000 * .8 + .4, -cadre.l / 1000 * .5 - cadre.h / 1000 * .6 - .4, fr)); A.rendre(t);
    const { l, h, p, y0 } = cadre, s = Math.sin(lacet) < 0 ? 1 : -1, x = l / 2, z = p / 2, pj = v => A.projeter(...v, W, H), e = Math.max(70, P.point * .028);
    // longueur devant au sol, profondeur sur le côté qu'on voit, hauteur au bord
    const D = { l: [[-x, y0, z], [x, y0, z], [0, y0 ? -e : 0, y0 ? 0 : e * 1.6]], p: [[-s * x, y0 || 0, z], [-s * x, y0 || 0, -z], [-s * e * 1.6, y0 ? -e : 0, 0]], h: y0 ? [[s * x, y0, z], [s * x, h, z], [s * e, 0, 0]] : [[s * x, 0, z], [s * x, h, z], [s * e * 1.3, 0, 0]] };
    for (const o of cotes) { const [a, b, v] = D[o.k], m = q => q.map((x, i) => x + v[i]); tracer(o, pj(a), pj(b), pj(m(a)), pj(m(b)), cm(c[o.k])); }
  };
  const image = now => {
    boucle = 0; if (!vu || document.hidden || mort || !c || !W) return; const dt = borne((now - tr) / 1000, .001, .06), k = fige ? 1 : 1 - Math.exp(-dt * 9); let vit = neuf;
    if (dep) { ta = Math.min(1, ta + dt / 1.15); L = voler(dep, but, ta, { c: camera().oeil, v: camera().cible }, .55); A.poser(L); vit = true; if (ta >= 1) { dep = null; L = but.map(copie); A.poser(L); } }
    else { let m = 0; for (let i = 0; i < but.length; i++) { const a = L[i], b = but[i]; for (const n of ['c', 'd', 'q']) for (let j = 0; j < b[n].length; j++) { const e = b[n][j] - a[n][j]; if (Math.abs(e) > .002) { a[n][j] += e * k; m = Math.max(m, Math.abs(e)); } } } if (m > .05 || neuf) { A.poser(L); vit = true; } }
    if (cad0) for (const n in cad0) { const e = cad0[n] - cadre[n]; if (Math.abs(e) > .1) { cadre[n] += e * k; vit = true; } }
    if (Math.abs(lacetB - lacet) > .001) { lacet += (lacetB - lacet) * k; vit = true; }
    if (fr < 1) { fr = Math.min(1, fr + dt / .9); vit = true; if (fr >= 1) A.essences(bois, bois); }
    if (vit) dernier = now; else if (now - tr < 40) { if (now - dernier < 9000) demander(); return; }
    const e = now - tr; tr = now; neuf = false; dessiner((now - t0) / 1000); if (vit && e < 900 && !cad.mesurer(e / 1000)) { mort = true; boite.dispatchEvent(new Event('perdu')); return; }
    if (now - dernier < 9000) demander();
  };
  const demander = () => { if (!boucle && !mort) boucle = requestAnimationFrame(image); }, reveiller = () => { dernier = performance.now(); demander(); };
  const taille = () => { const r = boite.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); neuf = true; reveiller(); };
  new ResizeObserver(taille).observe(boite); new IntersectionObserver(x => { vu = x[0].isIntersecting; if (vu) reveiller(); }).observe(boite); document.addEventListener('visibilitychange', () => { if (!document.hidden) reveiller(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); mort = true; boite.dispatchEvent(new Event('perdu')); });
  // on tourne autour du meuble en glissant
  let px = null; boite.addEventListener('pointerdown', e => { px = e.clientX; boite.setPointerCapture(e.pointerId); }); boite.addEventListener('pointermove', e => { if (px === null) return; lacetB = borne(lacetB - (e.clientX - px) / W * 2.6, -1.15, 1.15); px = e.clientX; reveiller(); }); for (const n of ['pointerup', 'pointercancel']) boite.addEventListener(n, () => { px = null; });
  taille();
  return { montrer(n, direct) { const nl = planches(n), type = !c || c.type !== n.type; cad0 = cadrer(n);
      if (n.bois !== bois) { if (bois && !direct) { A.essences(n.bois, bois); fr = 0; } else A.essences(n.bois, n.bois); bois = n.bois; }
      if (!c || direct) { L = nl.map(copie); cadre = { ...cad0 }; dep = null; } else if (type) { dep = dep ? L.filter(b => b.v !== 0).map(copie) : L; ta = 0; }
      else { if (dep) { dep = null; } // même meuble : les planches glissent, les nouvelles descendent d'en haut
        L = nl.map((b, i) => L[i] ? { ...copie(L[i]), t: b.t, g: b.g } : { ...copie(b), c: [b.c[0], b.c[1] + 900, b.c[2] + 500] }); }
      but = nl; c = { ...n }; neuf = true; reveiller(); }, forcer() { L = but.map(copie); cadre = { ...cad0 }; fr = 1; dep = null; A.essences(bois, bois); A.poser(L); dessiner(3); }, A };
}
