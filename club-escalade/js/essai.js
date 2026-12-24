/* Séance d'essai : l'âge filtre les séances, la séance donne les vraies prochaines dates, rien n'est envoyé. */
(() => {
  const f = document.getElementById('essai'), $ = (id) => document.getElementById(id), sel = $('seance'), dates = $('dates'), bilan = $('bilan'), recap = $('recap');
  const q = new URLSearchParams(location.search), groupes = [...sel.querySelectorAll('optgroup')].map((g) => ({ g, o: [...g.children] }));
  let voulue = ''; // la séance demandée, gardée même si l'âge tapé l'écarte un instant
  const age = () => { const v = $('age').value.trim(); return /^\d{1,2}$/.test(v) ? +v : NaN; };
  const convient = (s, a) => ({ '6-8': a >= 6 && a <= 8, '9-12': a >= 9 && a <= 12, '13-17': a >= 13 && a <= 17, adultes: a >= 18, famille: (a >= 6 && a <= 12) || a >= 18 }[s.age]);
  const maj = (t) => t[0].toUpperCase() + t.slice(1);
  const dateChoisie = () => f.querySelector('[name=date]:checked')?.value;

  function listeSeances() {
    const a = age(), avant = sel.value, garde = voulue, ok = a >= 6; let n = 0;
    groupes.forEach(({ g, o }) => { const v = o.filter((x) => !ok || convient(GB.seance(x.value), a)); n += v.length; g.replaceChildren(...v); g.remove(); if (v.length) sel.append(g); });
    sel.value = [...sel.options].some((x) => x.value === garde) ? garde : '';
    const perdu = garde && !sel.value;
    $('seance-aide').textContent = !ok ? 'Donne d’abord l’âge, on ne garde que les séances qui vont.' : perdu ? `La séance choisie n’est pas pour cet âge. Il y en a ${n} qui vont.` : `${n} séances vont à cet âge.`;
    if (sel.value !== avant) listeDates();
  }
  function listeDates(jour) {
    const box = dates.querySelector('div'), garde = jour || dateChoisie(); dates.hidden = !sel.value; box.innerHTML = '';
    if (sel.value) box.innerHTML = GB.prochaines(sel.value, 4).map((d, i) => `<label><input type="radio" name="date" value="${d}"${d === garde || (!garde && !i) ? ' checked' : ''}><span>${maj(GB.date(d))}</span></label>`).join('');
    if (sel.value && !dateChoisie()) box.querySelector('input').checked = true;
    fiche();
  }
  function mineur() {
    const m = age() < 18; $('parent').hidden = !m; $('accord-l').hidden = !m; $('contact-l').textContent = m ? 'Le parent ou responsable' : 'Comment te joindre ?';
  }
  function fiche() {
    const s = GB.seance(sel.value), d = dateChoisie(), n = $('prenom').value.trim();
    $('f-nom').textContent = n ? `La voie de ${n}` : 'Ta voie';
    $('f-quand').textContent = s && d ? `${maj(GB.date(d))}, de ${GB.h(s.de)} à ${GB.h(s.a)}` : 'à choisir';
    $('f-avec').textContent = s ? `Le groupe ${s.age === 'famille' ? 'parent et enfant' : GB.AGES[s.age]}, ${GB.NIVEAUX[s.niveau]}` : 'à choisir';
    $('f-cot').textContent = s?.niveau === 'progression' ? '5b pour commencer' : '4a pour s’échauffer';
  }
  function erreur(i, texte) {
    const id = i.id + '-err'; $(id)?.remove(); const aide = i.id === 'age' ? 'age-aide' : i.id === 'seance' ? 'seance-aide' : '';
    if (texte) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', [aide, id].filter(Boolean).join(' ')); const p = document.createElement('p'); p.className = 'erreur'; p.id = id; p.textContent = texte; (i.type === 'checkbox' ? i.closest('label') : i).after(p); }
    else { i.removeAttribute('aria-invalid'); aide ? i.setAttribute('aria-describedby', aide) : i.removeAttribute('aria-describedby'); }
  }
  const REGLES = {
    prenom: (v) => (v ? '' : 'Écris le prénom de la personne qui grimpe.'),
    age: (v) => (!/^\d{1,2}$/.test(v) ? 'Écris l’âge en chiffres, par exemple 12.' : +v < 6 ? 'On commence à 6 ans. Reviens nous voir bientôt.' : ''),
    seance: (v) => (v ? '' : 'Choisis une séance dans la liste.'),
    pnom: (v) => (age() < 18 && v.length < 3 ? 'Écris le prénom et le nom du parent.' : ''),
    tel: (v) => (/^(?:\+33|0)[1-9]\d{8}$/.test(v.replace(/[\s.\-()]/g, '').replace(/^0033/, '+33').replace(/^\+330/, '+33')) ? '' : 'Écris un numéro à dix chiffres, par exemple 02 61 91 00 00.'),
    mail: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Écris une adresse complète, comme prenom@exemple.fr.'),
    accord: () => (age() < 18 && !$('accord').checked ? 'Sans l’accord d’un parent, on ne peut pas faire grimper un mineur.' : ''),
  };
  const verifier = (id) => { const t = REGLES[id]($(id).value.trim()); erreur($(id), t); return t; };

  $('age').addEventListener('input', () => { mineur(); listeSeances(); fiche(); });
  $('prenom').addEventListener('input', fiche); sel.addEventListener('change', () => { voulue = sel.value; listeDates(); }); dates.addEventListener('change', fiche);
  Object.keys(REGLES).forEach((id) => $(id).addEventListener('input', () => { const i = $(id); if (i.hasAttribute('aria-invalid') && !REGLES[id](i.value.trim())) erreur(i, ''); }));
  f.addEventListener('submit', (e) => {
    e.preventDefault(); const faux = Object.keys(REGLES).map((id) => [id, verifier(id)]).filter((x) => x[1]);
    bilan.hidden = !faux.length;
    if (faux.length) { bilan.innerHTML = `<p><b>${faux.length === 1 ? 'Il reste une chose à corriger' : `Il reste ${faux.length} choses à corriger`} :</b></p><ul>${faux.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ul>`; bilan.focus(); return; }
    const s = GB.seance(sel.value), d = dateChoisie(), v = (id) => { const x = document.createElement('i'); x.textContent = $(id).value.trim(); return x.innerHTML; }, m = age() < 18, ch = $('pointure').value;
    const l = [['Qui', `${v('prenom')}, ${age()}\u00a0ans`], ['Quand', `${maj(GB.date(d, { year: 'numeric' }))}, de ${GB.h(s.de)} à ${GB.h(s.a)}`], ['Groupe', `${maj(s.age === 'famille' ? 'parent et enfant' : GB.AGES[s.age])}, ${GB.NIVEAUX[s.niveau]}`], ['Chaussons', !ch ? 'les tiens' : ch.startsWith('à') ? `prêtés, ${ch}` : `prêtés, en ${ch}`], ['Baudrier', $('baudrier').value === 'prêté' ? 'prêté' : 'le tien'], m && ['Parent', `${v('pnom')}, d’accord pour cette séance`], ['Téléphone', v('tel')], ['Mail', v('mail')], ['Prix', 'gratuit']].filter(Boolean);
    recap.innerHTML = `<h2>C’est noté, ${v('prenom')}</h2><p class="demo">Démonstration : rien n’a été envoyé.</p><dl>${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p>Sur un vrai site, le club recevrait cette demande et te répondrait par mail.</p><button type="button" class="lien" id="modifier">Modifier ma demande</button>`;
    $('corps').hidden = true; recap.hidden = false; recap.focus(); recap.scrollIntoView({ block: 'start' });
    $('modifier').addEventListener('click', () => { recap.hidden = true; $('corps').hidden = false; $('prenom').focus(); });
  });
  bilan.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); $(a.hash.slice(1)).focus(); });

  // Séance et date choisies sur une autre page, si elles sont encore possibles.
  const id = q.get('seance'); if (id && GB.seance(id)?.essai) { sel.value = voulue = id; listeDates(GB.prochaines(id, 4).includes(q.get('date')) ? q.get('date') : ''); }
  mineur(); fiche();
})();
