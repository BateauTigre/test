/* Tri du planning. La semaine complète est dans la page, on ne fait que masquer ; le choix reste dans l'adresse. */
(() => {
  const f = document.getElementById('filtres'), semaine = document.getElementById('semaine'), vide = document.getElementById('vide'), compte = document.getElementById('compte'), tout = document.getElementById('tout');
  const seances = [...document.querySelectorAll('.seance')], jours = [...document.querySelectorAll('.jour')], CLES = ['age', 'niveau', 'jour'];
  const nom = { age: (v) => (v === 'famille' ? 'parent et enfant' : v === 'adultes' ? 'adultes' : GB.AGES[v]), niveau: (v) => GB.NIVEAUX[v], jour: (v) => v };
  const lire = () => Object.fromEntries(CLES.map((k) => [k, f.elements[k].value]));
  const va = (s, c) => CLES.every((k) => !c[k] || s.dataset[k] === c[k] || (k === 'age' && c.age === '13-17' && s.dataset.id === 'ven-1900'));
  function trier(ecrire = true) {
    const c = lire(), ok = seances.filter((s) => va(s, c)), actif = CLES.some((k) => c[k]);
    seances.forEach((s) => { s.hidden = !ok.includes(s); });
    jours.forEach((j) => { const n = ok.filter((s) => s.dataset.jour === j.dataset.jour).length; j.querySelector('.rien').hidden = n > 0; j.hidden = !ok.length || (c.jour ? j.dataset.jour !== c.jour : actif && !n); });
    semaine.classList.toggle('filtree', actif); tout.hidden = !actif;
    compte.textContent = ok.length === seances.length ? `Toute la semaine : ${ok.length} séances.` : ok.length ? `${ok.length} séance${ok.length > 1 ? 's' : ''} pour ${CLES.filter((k) => c[k]).map((k) => nom[k](c[k])).join(', ')}.` : 'Aucune séance avec ces choix.';
    vide.hidden = ok.length > 0; vide.innerHTML = '';
    if (!ok.length) { // on propose ce qui marche en lâchant un seul critère
      const pistes = CLES.filter((k) => c[k]).map((k) => { const s = seances.filter((x) => va(x, { ...c, [k]: '' })); return s.length ? { k, s } : null; }).filter(Boolean);
      const LACHE = { age: 'Avec un autre âge', niveau: 'Avec un autre niveau', jour: 'Un autre jour' };
      const dire = (s, k) => { const d = GB.seance(s.dataset.id); return `${d.jour} à ${GB.h(d.de)}${k === 'niveau' ? ` (${GB.NIVEAUX[d.niveau]})` : k === 'age' ? ` (${nom.age(d.age)})` : ''}`; };
      vide.innerHTML = `<h2>Pas de séance comme ça chez nous</h2>${pistes.length ? '<p>Mais en changeant une seule chose :</p><ul>' + pistes.map(({ k, s }) => `<li><button type="button" class="lien" data-lache="${k}">${LACHE[k]}</button>${s.slice(0, 3).map((x) => dire(x, k)).join(', ')}</li>`).join('') + '</ul>' : ''}<p>Sinon appelle-nous au <a href="tel:+33261914406">02\u00a061\u00a091\u00a044\u00a006</a>, on trouve une place ensemble.</p>`;
    }
    if (ecrire) { const u = new URLSearchParams(CLES.filter((k) => c[k]).map((k) => [k, c[k]])).toString(); history.replaceState(null, '', location.pathname + (u ? '?' + u : '')); }
  }
  const poser = (k, v) => { const r = [...f.elements[k]].find((x) => x.value === v); if (r) r.checked = true; };
  const q = new URLSearchParams(location.search); CLES.forEach((k) => q.get(k) && poser(k, q.get(k)));
  f.addEventListener('change', () => trier()); f.addEventListener('submit', (e) => e.preventDefault());
  tout.addEventListener('click', () => { CLES.forEach((k) => poser(k, '')); trier(); f.elements.age[0].focus(); });
  vide.addEventListener('click', (e) => { const b = e.target.closest('[data-lache]'); if (!b) return; poser(b.dataset.lache, ''); trier(); compte.tabIndex = -1; compte.focus(); });
  trier(false);
})();
