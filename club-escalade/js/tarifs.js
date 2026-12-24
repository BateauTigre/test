/* L'addition : cotisation au prorata des mois, meilleure réduction entre quotient et famille, licence entière. */
(() => {
  const f = document.getElementById('calc'), sortie = document.getElementById('addition'), $ = (id) => document.getElementById(id);
  const T = { a: { nom: 'Adulte', cot: 150, lic: 60 }, j: { nom: 'Jeune', cot: 110, lic: 50 } }, e = (n) => `${n.toLocaleString('fr-FR')}\u00a0€`;
  // Mois proposé : celui de la prochaine séance.
  const m = +GB.reprise().slice(5, 7); $('mois').value = String(m >= 9 ? 19 - m : 7 - m);
  const nb = (id) => { const i = $(id), v = Math.max(0, Math.min(8, Math.round(+i.value || 0))); return v; };
  function calcul() {
    const a = nb('adultes'), j = nb('jeunes'), mois = +$('mois').value, qf = +$('qf').value;
    const gens = [...Array(a).fill(T.a), ...Array(j).fill(T.j)];
    if (!gens.length) { sortie.innerHTML = '<h3>L’addition</h3><p>Ajoute au moins une personne, on compte tout de suite.</p>'; return; }
    const plein = gens.map((g) => g.cot * mois / 10), famille = gens.map((_, i) => (i === 0 ? 0 : i === 1 ? 15 : 30)), q = gens.map(() => qf);
    const somme = (r) => plein.reduce((s, c, i) => s + Math.round(c * (1 - r[i] / 100)), 0);
    const parQf = qf > 0 && somme(q) <= somme(famille), red = parQf ? q : famille;
    const cot = plein.map((c, i) => Math.round(c * (1 - red[i] / 100))), total = cot.reduce((s, c, i) => s + c + gens[i].lic, 0);
    const num = { a: 0, j: 0 };
    const lignes = gens.map((g, i) => { const n = ++num[g === T.a ? 'a' : 'j'], seul = (g === T.a ? a : j) === 1; return `<tr><th scope="row">${g.nom}${seul ? '' : ' ' + n}${red[i] ? `<br><small>−${red[i]}\u00a0% sur la cotisation</small>` : ''}</th><td>${e(cot[i])}</td><td>${e(g.lic)}</td></tr>`; }).join('');
    const note = [mois < 10 ? `Cotisation pour ${mois}\u00a0mois sur 10.` : 'Cotisation pour l’année entière.', parQf ? 'On a pris la réduction du quotient familial.' : gens.length > 1 ? (qf ? 'La réduction famille est plus avantageuse que le quotient, on l’a prise.' : 'Réduction famille comptée à partir du deuxième inscrit.') : ''].join(' ');
    sortie.innerHTML = `<h3>L’addition</h3><table><thead><tr><th scope="col">Qui</th><th scope="col">Cotisation</th><th scope="col">Licence</th></tr></thead><tbody>${lignes}</tbody></table><p class="total"><span>À payer jusqu’en juin</span> <b>${e(total)}</b></p><p>${note}</p>`;
  }
  f.addEventListener('input', calcul);
  f.addEventListener('change', () => { ['adultes', 'jeunes'].forEach((id) => { $(id).value = nb(id); }); calcul(); });
  f.addEventListener('submit', (ev) => ev.preventDefault());
  f.addEventListener('click', (ev) => { const b = ev.target.closest('[data-pas]'); if (!b) return; const i = $(b.dataset.pour); i.value = Math.max(0, Math.min(8, nb(i.id) + +b.dataset.pas)); calcul(); });
  calcul();
})();
