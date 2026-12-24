import { lire, ecrire, resume, prix, euros, semaines, NOMS } from './etat.js';
import { nantes, plages, plus, hm, charger3d } from './outils.js';

const $ = i => document.getElementById(i), form = $('rdv'), avec = new URLSearchParams(location.search).has('anneau'), e = avec ? lire() : null;
const dl = r => r.map(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; }).flat();

if (e) {
  $('vide').hidden = true; $('recap').hidden = false; $('r-dl').append(...dl(resume(e))); $('r-tot').textContent = euros(prix(e).total); $('r-del').textContent = `Prix indicatif TTC. ${semaines(e)} semaines de fabrication.`; $('r-mod').href = 'creer.html?' + ecrire(e);
  if (e.pierre === 'aucune' && e.anneau !== 'fil') $('motif').selectedIndex = 1;
  charger3d($('recap').querySelector('canvas'), { garder: true }).then(b => {
    if (!b) { $('recap').querySelector('canvas').hidden = true; const i = $('r-img'); i.hidden = false; i.src = `img/a-${e.anneau}-${e.metal}.webp`; i.alt = `Anneau ${NOMS.anneau[e.anneau]} en ${NOMS.metal[e.metal]}`; return; }
    b.definir(e); b.viser({ ele: .45, lac: -.5, zoom: .98 }); b.eclairer(-.3, .6); b.fixer(); const r = () => { b.dimension(); b.rendre(); }; r(); new ResizeObserver(r).observe(b.c);
  });
}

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
