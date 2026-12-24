import { NOMS, LETTRES, maxLettres, etoilePossible, normaliser, lire, ecrire, prix, euros, nb, semaines, dimensions, carats } from './etat.js';
import { charger3d, surveiller, calme } from './outils.js';

const $ = i => document.getElementById(i), form = $('reglages'), conf = $('config'), vitrine = $('vitrine');
let e = lire(), b = null, vue = 'face', tour = null, minuteur;

const VUES = {
  face: () => ({ couche: 0, ele: .42, lac: -.5, zoom: innerWidth < 900 ? 1.02 : .9, ox: 0, oy: innerWidth < 900 ? -.8 : -.3 }),
  dessus: () => e.pierre === 'aucune' ? { couche: 0, ele: .85, lac: -.35, zoom: .95, ox: 0, oy: 0 } : { couche: 0, ele: 1.08, lac: -.3, zoom: e.serti === 'etoile' ? 1.5 : 1.7, ox: 0, oy: e.serti === 'etoile' ? 5.6 : 7.6 },
  gravure: () => e.cote === 'dehors' ? { couche: 1, ele: .40, lac: 0, zoom: e.pierre === 'aucune' || e.serti === 'etoile' ? 1.3 : 1.02, ox: 0, oy: e.pierre === 'aucune' || e.serti === 'etoile' ? -.6 : .2 } : { couche: 1, ele: .64, lac: 1.75, zoom: e.pierre === 'aucune' ? 1.1 : .98, ox: e.pierre === 'aucune' || e.serti === 'etoile' ? 0 : -2.4, oy: -.6 }
};
function voir(v) {
  vue = v; tour = null; document.querySelectorAll('[data-vue]').forEach(x => x.setAttribute('aria-pressed', x.dataset.vue === v));
  const p = VUES[v](); $('tour').value = Math.round(p.lac * 57.3); if (b) { b.viser(p); if (v === 'gravure') b.eclairer(-.15, e.cote === 'dehors' ? 0 : .5); if (calme) b.fixer(); }
}
function tourner(rad) { tour = rad; $('tour').value = Math.round(((rad * 57.3 + 180) % 360 + 360) % 360 - 180); if (b) { b.viser({ lac: rad }); if (calme) b.fixer(); } }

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
  const dit = `Bague ${NOMS.anneau[e.anneau]} en ${NOMS.metal[e.metal]}, ${sans ? 'sans pierre' : NOMS.pierre[e.pierre] + ' en ' + NOMS.serti[e.serti]}${e.gravure ? `, gravée « ${e.gravure} »` : ''}`;
  vitrine.querySelector('canvas').setAttribute('aria-label', dit);
  if (conf.classList.contains('sans3d')) secours(dit);
  if (b) {
    b.definir(e); b.reveil();
    const v = quoi === 'gravure' || quoi === 'cote' || quoi === 'ecriture' ? 'gravure' : ['pierre', 'forme', 'mm', 'serti'].includes(quoi) ? (vue === 'gravure' ? 'face' : vue) : quoi && vue === 'gravure' ? 'face' : vue;
    if (v !== vue || quoi === 'cote' || quoi === 'pierre' && vue !== 'face') voir(v);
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
  b = await charger3d(vitrine.querySelector('canvas'));
  if (!b) { conf.classList.add('sans3d'); maj(); return; }
  if (e.gravure && document.referrer.includes('index')) vue = 'gravure';
  b.definir(e); voir(vue); b.eclairer(-.3, .6); b.fixer(); surveiller(b, vitrine); window.__orpin = b;
  const toile = vitrine.querySelector('.toile'); let der = null, v = 0;
  toile.addEventListener('pointerdown', x => { der = x.clientX; toile.setPointerCapture(x.pointerId); });
  toile.addEventListener('pointermove', x => {
    const r = toile.getBoundingClientRect(); if (x.pointerType === 'mouse' || der !== null) b.eclairer(((x.clientX - r.left) / r.width - .5) * 2, 1 - (x.clientY - r.top) / r.height);
    if (der === null) return; const d = x.clientX - der; der = x.clientX; v = d; tourner((tour ?? b.poseV.lac) + d * .011);
  });
  const fin = () => { if (der !== null && !calme && Math.abs(v) > 2) tourner((tour ?? 0) + v * .05); der = null; v = 0; };
  toile.addEventListener('pointerup', fin); toile.addEventListener('pointercancel', () => { der = null; });
})();
