import { NOMS, LETTRES, maxLettres, etoilePossible, normaliser, lire, ecrire, prix, euros, nb, semaines, dimensions, carats } from './etat.js';
import { scene, lampe, calme } from './outils.js';

const $ = i => document.getElementById(i), form = $('reglages'), conf = $('config'), vitrine = $('vitrine'), toile = vitrine.querySelector('canvas'), racine = document.documentElement;
let e = lire(), b = null, vue = 'face', tour = null, minuteur;

/* les trois prises de vue, calculées pour le cadre disponible */
const VUES = {
  face: a => { const ro = f().ro, h = e.pierre === 'aucune' ? 2 * ro + 5 : 2 * ro + 9, d = Math.max(h / (innerWidth < 900 ? .54 : .47), (2 * ro + 6) / (.56 * a)); return { ox: 0, oy: h * .5 + d * .27, oz: d, cx: 0, cy: h * .5 - 1.6, cz: 0, fov: .55, foc: d - 1, ap: 5, couche: 0, cone: .17, ty: 10, nom: 0 }; },
  dessus: a => { const g = f().pg, y = g[1], l = e.pierre === 'aucune' || e.serti === 'etoile' ? 17 : 13, d = Math.max(l / .56, l * 1.05 / (.56 * a)); return { ox: 0, oy: y + d * .80, oz: d * .60, cx: 0, cy: y - 1.4, cz: 0, fov: .55, foc: d - 1, ap: 6, couche: 0, cone: .17, ty: 14, nom: 0 }; },
  gravure: a => { const long = Math.max(10, Math.min(20, (f().ratio || 4) * 2.3 + 3)), d = Math.max(8.4, long / (.62 * a)); return e.cote === 'dehors' ? { ox: 0, oy: 4 + d * .40, oz: 10 + d, cx: 0, cy: .1, cz: 9, fov: .60, foc: d, ap: 6, couche: 1, cone: .16, ty: 2, nom: 0 } : { ox: .4, oy: Math.min(15, 2 + d * .72), oz: d * .86, cx: 0, cy: 2.1, cz: -.3, fov: .60, foc: Math.hypot(d * .86, d * .72) - .3, ap: 6, couche: 0, cone: .16, ty: 3, nom: 0 }; }
};
const f = () => b, base = { ux: 0, uy: 1, uz: 0, rou: 0, tx: 0, tz: 0, lx: -.35, ly: .55, lum: 1, amb: 1, ecl: 1, mot: 0, expo: 1, raie: 1, dx: 0, dy: innerWidth < 900 ? -.05 : -.10 };
let L = { x: 0, y: 0 };
function cadrer() { if (!b) return; const p = { ...base, ...VUES[vue](toile.clientWidth / toile.clientHeight), lac: tour ?? { face: -.5, dessus: -.3, gravure: 0 }[vue] }; p.lx += L.x * .8; p.ly += L.y * .4; p.tx += L.x * 3; b.viser(p); if (calme) { b.fixer(); b.rendre(); } }
function voir(v) { vue = v; tour = null; document.querySelectorAll('[data-vue]').forEach(x => x.setAttribute('aria-pressed', x.dataset.vue === v)); $('tour').value = v === 'gravure' ? 0 : v === 'face' ? -28 : -17; cadrer(); }
function tourner(rad) { tour = rad; $('tour').value = Math.round(((rad * 57.3 + 180) % 360 + 360) % 360 - 180); cadrer(); }
// chaque choix a sa réaction dans la scène
function reagir(q) { if (!b || calme) return; if (q === 'anneau' || q === 'taille') b.tomber(q === 'taille' ? .6 : 3.2); else if (q === 'metal') { b.gerbe(60); b.tomber(.8); } else if (['pierre', 'forme', 'mm', 'serti'].includes(q)) { b.eclater(); if (q !== 'pierre') { b.p.lac -= 1.6; b.reveil(); } } else if (q === 'gravure') b.etinceler(26, .5 + .5 * (b.ratio - .5) / Math.max(b.ratio, .5)); else if (q === 'ecriture' || q === 'cote') for (let i = 0; i < 5; i++) b.etinceler(10, i / 4); }

function maj(quoi) {
  if (e.serti === 'etoile' && !etoilePossible(e)) e.serti = 'griffes';
  for (const k of ['anneau', 'metal', 'pierre', 'forme', 'mm', 'serti', 'cote', 'ecriture']) for (const r of form.elements[k]) r.checked = r.value === String(e[k]);
  const sans = e.pierre === 'aucune', et = e.serti === 'etoile';
  $('f-serti').hidden = sans; $('f-forme').hidden = $('f-mm').hidden = sans || et;
  const rad = [...form.elements.serti].find(r => r.value === 'etoile'), ok = etoilePossible(e); rad.disabled = !ok;
  $('n-serti').hidden = ok && !et; $('n-serti').textContent = ok ? `Pierre ronde de 2,6 mm, enfoncée dans l'anneau.` : `Le serti étoile demande un anneau assez épais : demi-jonc, jonc ou ruban.`;
  if (!sans) $('n-mm').textContent = `${dimensions(e)}, environ ${nb(carats(e), 2)} carat${carats(e) >= 2 ? 's' : ''}.`;
  $('taille').value = e.taille; const t = `Taille ${e.taille}, soit ${nb(e.taille / Math.PI, 1)} mm de diamètre`; $('o-taille').textContent = t; $('taille').setAttribute('aria-valuetext', t);
  $('gravure').maxLength = maxLettres(e.cote) + 12; if (document.activeElement !== $('gravure')) $('gravure').value = e.gravure;
  $('n-grav').textContent = `${e.gravure.length} signe${e.gravure.length > 1 ? 's' : ''} sur ${maxLettres(e.cote)}. Lettres, chiffres, espaces et . , ' - & +`;
  const p = prix(e), s = semaines(e); $('lignes').innerHTML = p.lignes.map(l => `<tr><th scope="row">${l[0]}</th><td>${euros(l[1])}</td></tr>`).join('');
  $('total').textContent = euros(p.total); $('delai').textContent = `Comptez ${s} semaines après votre accord.`;
  clearTimeout(minuteur); minuteur = setTimeout(() => { $('b-prix').textContent = euros(p.total); $('b-delai').textContent = `${s} semaines environ`; }, quoi ? 180 : 0);
  const q = ecrire(e); history.replaceState(null, '', '?' + q); $('aller').href = 'rendez-vous.html?' + q;
  const dit = `Bague ${NOMS.anneau[e.anneau]} en ${NOMS.metal[e.metal]}, ${sans ? 'sans pierre' : NOMS.pierre[e.pierre] + ', ' + NOMS.serti[e.serti]}${e.gravure ? `, gravée « ${e.gravure} »` : ''}`;
  toile.setAttribute('aria-label', dit); racine.dataset.pierre = e.pierre;
  if (racine.classList.contains('sans3d')) secours(dit);
  if (b) {
    b.definir({ ...e }); b.placer();
    const v = quoi === 'gravure' || quoi === 'cote' || quoi === 'ecriture' ? 'gravure' : ['pierre', 'forme', 'mm', 'serti'].includes(quoi) ? (vue === 'gravure' ? 'face' : vue) : quoi && vue === 'gravure' ? 'face' : vue;
    if (v !== vue || quoi === 'cote' || quoi === 'pierre' && vue !== 'face') voir(v); else cadrer(); reagir(quoi);
  }
}
function secours(dit) { $('sec-a').src = `img/a-${e.anneau}-${e.metal}.webp`; const p = $('sec-p'); p.hidden = e.pierre === 'aucune'; if (!p.hidden) p.src = `img/p-${e.pierre}.webp`; $('sec-t').textContent = dit; }

form.addEventListener('submit', x => x.preventDefault());
form.addEventListener('change', x => { const n = x.target.name; if (!NOMS[n] && n !== 'mm') return; e[n] = n === 'mm' ? +x.target.value : x.target.value; if (n === 'cote' && e.gravure.length > maxLettres(e.cote)) { e.gravure = e.gravure.slice(0, maxLettres(e.cote)).trim(); $('gravure').value = e.gravure; $('e-grav').textContent = `À l'extérieur, 18 signes au plus : nous avons raccourci le texte.`; } maj(n); });
$('taille').addEventListener('input', x => { e.taille = +x.target.value; maj('taille'); });
$('gravure').addEventListener('input', x => {
  const v = x.target.value.normalize('NFC'), bon = v.replace(LETTRES, '').replace(/ {2,}/g, ' '), m = maxLettres(e.cote), err = $('e-grav');
  err.textContent = /[^ ]/.test(v) && v.replace(LETTRES, '') !== v ? `Ce signe ne se grave pas. Restez sur des lettres, des chiffres et . , ' - & +` : bon.length > m ? `${m} signes au plus ${NOMS.cote[e.cote]}.` : '';
  x.target.setAttribute('aria-invalid', !!err.textContent); if (bon.slice(0, m) !== v) x.target.value = bon.slice(0, m); e.gravure = bon.slice(0, m).trimStart(); maj('gravure');
});
$('gravure').addEventListener('focus', () => voir('gravure'));
$('b-tour').addEventListener('click', () => { const v = parseFloat($('tourmm').value.replace(',', '.')), er = $('e-tour'); const ok = v >= 43.5 && v < 66.5; er.textContent = ok ? '' : `Écrivez un tour de doigt entre 44 et 66 mm, par exemple 53.`; $('tourmm').setAttribute('aria-invalid', !ok); if (ok) { e.taille = Math.round(v); maj('taille'); $('taille').focus(); } });
$('tourmm').addEventListener('keydown', x => { if (x.key === 'Enter') { x.preventDefault(); $('b-tour').click(); } });
document.querySelectorAll('[data-vue]').forEach(x => x.addEventListener('click', () => voir(x.dataset.vue)));
$('tour').addEventListener('input', x => tourner(x.target.value / 57.3));
$('copier').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); $('copie').textContent = 'Lien copié.'; } catch { $('copie').textContent = `Copiez l'adresse en haut du navigateur.`; } });
addEventListener('popstate', () => { e = lire(); maj(); });

maj(); if (e.gravure && !new URLSearchParams(location.search).has('anneau')) vue = 'gravure';
(async () => {
  b = await scene(toile, { ...e }, { fixe: calme, garder: calme }); if (!b) { maj(); return; }
  if (e.gravure && document.referrer.includes('index')) vue = 'gravure';
  b.placer(); L = lampe(null); voir(vue); b.lancer(); if (!calme) { b.avant = () => { b.v.lx = base.lx + L.x * .8; b.v.ly = base.ly + L.y * .4; b.v.tx = L.x * 3; b.eco = performance.now() - L.t > 4000 && !b.ecl.length && !b.saut; }; }
  new ResizeObserver(cadrer).observe(toile);
  // les autres tailles de pierre se préparent pendant que rien ne bouge
  setTimeout(() => { for (const forme of ['rond', 'ovale', 'coussin', 'emeraude', 'poire']) b.prevoir({ ...e, pierre: 'saphir', serti: 'griffes', forme }); }, 1200);
  let der = null, v = 0; toile.addEventListener('pointerdown', x => { der = x.clientX; toile.setPointerCapture(x.pointerId); });
  toile.addEventListener('pointermove', x => { if (der === null) return; const d = x.clientX - der; der = x.clientX; v = d; tourner((tour ?? b.v.lac) + d * .011); });
  const fin = () => { if (der !== null && !calme && Math.abs(v) > 2) tourner((tour ?? 0) + v * .05); der = null; v = 0; }; toile.addEventListener('pointerup', fin); toile.addEventListener('pointercancel', () => { der = null; });
})();

// sur ordinateur, la barre du prix se range quand le pied de page arrive
new IntersectionObserver(x => $('barre').classList.toggle('range', x[0].isIntersecting && !$('barre').contains(document.activeElement))).observe(document.querySelector('.pied'));
