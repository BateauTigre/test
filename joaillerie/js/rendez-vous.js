import { lire, ecrire, resume, prix, euros, semaines, NOMS } from './etat.js';
import { nantes, plages, plus, hm, scene, lampe, calme } from './outils.js';

const $ = i => document.getElementById(i), form = $('rdv'), avec = new URLSearchParams(location.search).has('anneau'), e = avec ? lire() : null;
const dl = r => r.map(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; }).flat();

/* la bague dessinée, ou une monture qui attend sa pierre, dans la même lumière que le reste du site */
const vue = (boite, b0) => { const toile = boite.querySelector('canvas'), img = boite.querySelector('img'); document.documentElement.dataset.pierre = b0.vide ? 'aucune' : b0.pierre;
  scene(toile, b0, { fixe: calme, garder: calme }).then(b => {
    if (!b) { toile.hidden = true; img.hidden = false; return; } if (!b0.vide) img.hidden = true; b.vide = !!b0.vide; b.placer();
    const L = lampe(null), k = b0.vide, h = e?.pierre === 'aucune' ? 2 * b.ro + 5 : 2 * b.ro + 9, a = toile.clientWidth / toile.clientHeight, d = k ? Math.max(24, 15 / (.56 * a)) : Math.max(h / .56, (2 * b.ro + 6) / (.56 * a));
    b.viser(k ? { ox: 5, oy: 20 + d * .45, oz: d * .85, cx: 0, cy: 18, cz: 0, fov: .55, foc: d - 2, ap: 6, lac: -.3, cone: .17, ty: 14, nom: 0 } : { ox: 0, oy: h * .5 + d * .12, oz: d, cx: 0, cy: h * .5 - 1.6, cz: 0, fov: .55, foc: d - 1, ap: 5, lac: -.5, cone: .17, ty: 10, nom: 0 });
    b.avant = (dt, t) => { b.v.lx = -.35 + (L.pris ? L.x * .8 : Math.sin(t / 2000) * .5); b.v.ly = .55 + L.y * .4; b.eco = performance.now() - L.t > 3000; }; b.lancer();
  }); };
if (e) {
  $('vide').hidden = true; $('recap').hidden = false; $('r-dl').append(...dl(resume(e))); $('r-tot').textContent = euros(prix(e).total); $('r-del').textContent = `Prix indicatif TTC. ${semaines(e)} semaines de fabrication.`; $('r-mod').href = 'creer.html?' + ecrire(e);
  if (e.pierre === 'aucune' && e.anneau !== 'fil') $('motif').selectedIndex = 1;
  $('r-img').src = `img/a-${e.anneau}-${e.metal}.webp`; $('r-img').alt = `Anneau ${NOMS.anneau[e.anneau]} en ${NOMS.metal[e.metal]}`; vue($('recap').querySelector('.im'), e);
} else vue($('vide').querySelector('.im'), { anneau: 'demijonc', metal: 'jaune', pierre: 'saphir', forme: 'rond', mm: 6.5, serti: 'griffes', taille: 53, gravure: '', cote: 'dedans', ecriture: 'orpin', vide: true });

/* les douze prochains jours ouverts ; un rendez-vous dure 45 minutes */
const n = nantes(), creneaux = d => plages(d).flatMap(([a, z]) => { const o = []; for (let m = a; m + 45 <= z; m += 45) o.push(m); return o; }).filter(m => +d !== +n.jour || m > n.min + 60);
const jours = []; for (let k = 0; jours.length < 12 && k < 60; k++) { const d = plus(n.jour, k); if (creneaux(d).length) jours.push(d); }
const fr = (d, o) => d.toLocaleDateString('fr-FR', { timeZone: 'UTC', ...o });
$('jours').innerHTML = jours.map((d, i) => `<label><input type="radio" name="jour" value="${i}"><small>${fr(d, { weekday: 'long' })}</small><b>${d.getUTCDate()}</b><small>${fr(d, { month: 'long' })}</small></label>`).join('');
let heure = null;
$('jours').addEventListener('change', () => {
  const d = jours[+form.elements.jour.value], c = creneaux(d); $('e-jour').textContent = ''; $('n-heure').textContent = `Le ${fr(d, { weekday: 'long', day: 'numeric', month: 'long' })} :`;
  $('heures').innerHTML = c.map(m => `<label><input type="radio" name="heure" value="${m}"${m === heure ? ' checked' : ''}><span>${hm(m)}</span></label>`).join(''); if (!c.includes(heure)) heure = null;
});
$('heures').addEventListener('change', x => { heure = +x.target.value; $('e-heure').textContent = ''; });

const erreur = (id, msg, champ) => { $('e-' + id).textContent = msg; if (champ) champ.setAttribute('aria-invalid', !!msg); return !msg; };
const V = {
  nom: () => erreur('nom', $('nom').value.trim().length > 1 ? '' : 'Écrivez votre nom, pour savoir qui accueillir.', $('nom')),
  tel: () => { const t = $('tel').value.replace(/[\s.\-()]/g, ''), m = $('mail').value.trim(); if (!t && !m) return erreur('tel', 'Laissez un téléphone ou un e-mail pour la confirmation.', $('tel')); return erreur('tel', !t || /^(\+33|0033|0)[1-9]\d{8}$/.test(t) ? '' : 'Ce numéro semble incomplet. Il faut dix chiffres, par exemple 02 61 91 01 47.', $('tel')); },
  mail: () => { const m = $('mail').value.trim(); return erreur('mail', !m || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m) ? '' : `Cette adresse n'est pas complète, par exemple nom@domaine.fr.`, $('mail')); }
};
for (const k of ['nom', 'tel', 'mail']) { // on corrige pendant la frappe ; à la sortie du champ on attend un peu, pour que le bouton ne bouge pas sous le doigt
  $(k).addEventListener('input', () => { if ($('e-' + k).textContent || k === 'mail' && $('e-tel').textContent) { const o = $('e-tout'); V[k](); if (k === 'mail') V.tel(); if (!$('fait').hidden) o.textContent = ''; } });
  $(k).addEventListener('blur', () => setTimeout(() => { if ($(k).value && !$('saisie').hidden) V[k](); }, 350));
}

form.addEventListener('submit', x => {
  x.preventDefault(); const j = form.elements.jour?.value;
  const ok = [erreur('jour', j ? '' : 'Choisissez un jour.'), erreur('heure', heure !== null && j ? '' : 'Choisissez une heure.'), V.nom(), V.tel(), V.mail()], nbE = ok.filter(o => !o).length;
  $('e-tout').textContent = nbE ? `Il manque ${nbE === 1 ? 'une information' : nbE + ' informations'} plus haut.` : '';
  if (nbE) { const c = [form.querySelector('[name=jour]'), form.querySelector('[name=heure]') || form.querySelector('[name=jour]'), $('nom'), $('tel'), $('mail')][ok.indexOf(false)]; c.focus(); c.scrollIntoView({ block: 'center' }); return; }
  const r = [['Quand', `${fr(jours[+j], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} à ${hm(heure)}, 45 minutes`], ['Où', 'Orpin, rue des Joubarbes, quartier Chantenay, Nantes'], ['Pourquoi', $('motif').value], ['Vous', [$('nom').value.trim(), $('tel').value.trim(), $('mail').value.trim()].filter(Boolean).join(', ')]];
  if ($('mot').value.trim()) r.push(['Votre mot', $('mot').value.trim()]); if (e) r.push(...resume(e), ['Prix indicatif', euros(prix(e).total)]);
  $('f-dl').replaceChildren(...dl(r)); $('saisie').hidden = true; $('fait').hidden = false; scrollTo(0, 0); $('t-fait').focus();
});
$('refaire').addEventListener('click', () => { $('fait').hidden = true; $('saisie').hidden = false; $('motif').focus(); });
