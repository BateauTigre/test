import { TYPES, ESSENCES, FINITIONS, NOMS, chiffrer, conseils, defaut, euros, fourchette as entre, cm } from './calcul.js';
import { planche } from './dessin.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const F = $('#devis'), zone = $('#dessin'), mes = $('#mesures'), opt = $('#options'), blocOpt = $('#bloc-options');
const mesure = location.hash === '#mesure', garde = {}; let c, annonce = 0;
const borne = (v, [a, b]) => Math.min(b, Math.max(a, v));

// état initial : l'adresse peut porter un meuble (devis.html?type=table&l=220&bois=noyer)
{ const q = new URLSearchParams(location.search), t = TYPES[q.get('type')] ? q.get('type') : 'table'; c = defaut(t);
  for (const [k, v] of q) { const d = TYPES[t].dims[k] || TYPES[t].options[k];
    if (k === 'bois' && ESSENCES[v]) c.bois = v; else if (k === 'finition' && FINITIONS[v]) c.finition = v; else if (k === 'pose' && /^(oui|non)$/.test(v)) c.pose = v;
    else if (k === 'portes' && d && /^(oui|non)$/.test(v)) c.portes = v; else if (d && k !== 'portes' && v !== '' && Number.isFinite(+v)) c[k] = borne(Math.round(+v), d); } }

const libelle = k => c.type === 'plan' ? { l: 'Longueur', p: 'Profondeur', h: 'Épaisseur' }[k] : c.type === 'table' && k === 'p' ? 'Largeur' : (c.type === 'bibliotheque' || c.type === 'placard') && k === 'l' ? 'Largeur' : NOMS[k];
function champs() {
  const T = TYPES[c.type];
  mes.innerHTML = Object.entries(T.dims).map(([k, [a, b]]) => `<div class="mesure"><label for="n-${k}">${libelle(k)}</label><span class="champ-cm"><input type="number" id="n-${k}" name="${k}" inputmode="numeric" min="${a}" max="${b}" step="1" value="${c[k]}" aria-describedby="b-${k} e-${k}"> cm</span><input type="range" id="r-${k}" min="${a}" max="${b}" step="1" value="${c[k]}" aria-label="${libelle(k)}, en centimètres"><small id="b-${k}">De ${a} à ${b} cm</small><p class="erreur" id="e-${k}"></p></div>`).join('');
  const O = Object.entries(T.options); blocOpt.hidden = !O.length;
  opt.innerHTML = O.map(([k, d]) => k === 'portes'
    ? `<div class="mesure"><span>${NOMS[k]}</span><label class="ouinon"><input type="checkbox" name="portes" ${c.portes === 'oui' ? 'checked' : ''}> Avec portes</label></div>`
    : `<div class="mesure" role="group" aria-label="${NOMS[k]}"><span><b>${NOMS[k]}</b>${k === 'etageres' ? ' <small>entre le haut et le bas</small>' : ''}</span><span class="compteur"><button type="button" data-k="${k}" data-d="-1" aria-label="Moins">−</button><output id="o-${k}">${c[k]}</output><button type="button" data-k="${k}" data-d="1" aria-label="Plus">+</button></span></div>`).join('');
}
let vue = null;
function rendre(dire = true) {
  const q = chiffrer(c), T = TYPES[c.type];
  vue?.montrer(c); $('#vue3d').setAttribute('aria-label', `${T.nom} en trois dimensions, ${ESSENCES[c.bois].nom.toLowerCase()}, ${cm(c.l)} sur ${cm(c.p)}, ${c.type === 'plan' ? 'épaisseur' : 'hauteur'} ${cm(c.h)} centimètres`);
  zone.innerHTML = planche(c, { large: matchMedia('(min-width:1000px)').matches ? 1.15 : 2 });
  const fourchette = entre(q); $('#fourchette').textContent = fourchette;
  $('#delai').textContent = `${c.pose === 'oui' ? 'TTC, livré et posé' : 'TTC, retiré à l’atelier'}. ${q.semaines} semaines.`;
  $('#conseils').innerHTML = conseils(c, q).map(x => `<li>${x}</li>`).join('');
  $('#lignes-calcul').innerHTML = [['Bois : ' + cm(Math.round(q.volume * 1000) / 1000) + ' m³ dans le meuble, ' + cm(Math.round(q.brut * 1000) / 1000) + ' m³ à acheter avec les chutes', q.matiere], [`Atelier : environ ${q.heures} heures à 58 €`, q.atelier], [`Finition : ${cm(Math.round(q.surface * 10) / 10)} m²`, q.finition], c.pose === 'oui' ? [`Livraison et pose : 2 personnes, ${cm(q.heuresPose)} h`, q.livraison] : ['Retrait à l’atelier', 0], ['Milieu de la fourchette', q.total]].map(([a, b]) => `<tr><th scope="row">${a}</th><td>${euros(b / 10 | 0 ? Math.round(b / 10) * 10 : b)}</td></tr>`).join('');
  for (const b of $$('.compteur button')) { const [a, z] = T.options[b.dataset.k], v = c[b.dataset.k] + +b.dataset.d; b.setAttribute('aria-disabled', v < a || v > z); }
  const u = new URLSearchParams(c); history.replaceState(null, '', '?' + u);
  if (dire) { clearTimeout(annonce); annonce = setTimeout(() => { $('#annonce').textContent = `${T.nom}, ${ESSENCES[c.bois].nom.toLowerCase()} : ${fourchette}.`; }, 700); }
}
const cocher = () => { for (const k of ['type', 'bois', 'finition', 'pose']) { const e = $(`[name=${k}][value=${c[k]}]`); if (e) e.checked = true; } };
F.addEventListener('input', e => {
  const t = e.target;
  if (t.name === 'type') { garde[c.type] = c; const n = garde[t.value] || { ...defaut(t.value), finition: c.finition, pose: c.pose }; c = { ...n }; champs(); cocher(); }
  else if (['bois', 'finition', 'pose'].includes(t.name)) c[t.name] = t.value;
  else if (t.name === 'portes') c.portes = t.checked ? 'oui' : 'non';
  else if (t.type === 'range') { const k = t.id.slice(2); c[k] = +t.value; const n = $('#n-' + k); n.value = t.value; erreur(n, ''); }
  else if (t.type === 'number') { const d = TYPES[c.type].dims[t.name], v = Number(t.value);
    if (t.value === '' || !Number.isFinite(v) || v < d[0] || v > d[1]) { if (t.value.length >= String(d[0]).length) erreur(t, `Entre ${d[0]} et ${d[1]} cm. Pour une autre mesure, écrivez-la dans le message.`); return; }
    erreur(t, ''); c[t.name] = v; $('#r-' + t.name).value = v; }
  else return;
  rendre();
});
F.addEventListener('focusout', e => { const t = e.target; if (t.type === 'number' && t.name in TYPES[c.type].dims) { const d = TYPES[c.type].dims[t.name], v = Math.round(borne(Number(t.value) || c[t.name], d)); if (String(v) !== t.value) { const avant = t.value; t.value = v; c[t.name] = v; $('#r-' + t.name).value = v; $('#e-' + t.name).textContent = avant ? `${avant} cm n’est pas possible ici, on a mis ${v} cm.` : ''; t.removeAttribute('aria-invalid'); rendre(); } } else if (t.name in regles && t.value) verifier(t.name); });
F.addEventListener('click', e => { const b = e.target.closest('.compteur button'); if (!b || b.getAttribute('aria-disabled') === 'true') return; const k = b.dataset.k; c[k] = borne(c[k] + +b.dataset.d, TYPES[c.type].options[k]); $('#o-' + k).textContent = c[k]; rendre(); });

function erreur(e, m) { const z = $('#e-' + (e.id.replace(/^n-/, ''))); if (z) z.textContent = m; m ? e.setAttribute('aria-invalid', 'true') : e.removeAttribute('aria-invalid'); }
const regles = {
  nom: v => v.trim().length > 1 ? '' : 'Écrivez votre nom, pour qu’on sache qui rappeler.',
  commune: v => v.trim().length > 1 ? '' : 'Écrivez votre commune, pour calculer le déplacement.',
  mail: v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) ? '' : 'Il manque quelque chose dans l’adresse mail. Exemple : camille@exemple.fr',
  tel: v => !v.trim() || /^(\+33|0)[1-9](\d{2}){4}$/.test(v.replace(/[\s.\-()]/g, '')) ? '' : 'Un numéro français a 10 chiffres. Vous pouvez aussi laisser vide.'
};
const verifier = k => { const e = F.elements[k], m = regles[k](e.value); erreur(e, m); return m; };
// sans ceci, quitter un champ faux affiche son erreur, le bouton descend et le doigt tombe à côté
$('button[type=submit]', F).addEventListener('mousedown', e => e.preventDefault());
F.addEventListener('submit', e => {
  e.preventDefault(); const fautes = Object.keys(regles).map(k => [k, verifier(k)]).filter(x => x[1]); const R = $('#fautes');
  if (fautes.length) { R.hidden = false; R.innerHTML = `<h2 class="vh">Champs à corriger</h2><p><b>${fautes.length > 1 ? `Il y a ${fautes.length} champs à corriger :` : 'Il y a un champ à corriger :'}</b></p><ul>${fautes.map(([k, m]) => `<li><a href="#${k}">${m}</a></li>`).join('')}</ul>`; R.focus(); return; }
  R.hidden = true; recap();
});
$('#fautes').addEventListener('click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); $(a.getAttribute('href')).focus(); } });
function recap() {
  const q = chiffrer(c), T = TYPES[c.type], E = F.elements, esc = s => s.replace(/[&<>"]/g, x => `&#${x.charCodeAt()};`);
  const date = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  const autres = Object.keys(T.options).map(k => k === 'portes' ? (c.portes === 'oui' ? 'portes en bas' : 'sans portes') : `${c[k]} ${NOMS[k].toLowerCase().replace(/s? \(.*/, 's')}`).join(', ');
  const case_ = (a, b) => `<div><b>${b}</b>${a}</div>`;
  const z = $('#recap');
  z.innerHTML = `<div class="large"><h2 tabindex="-1">Voilà ce que nous recevrions, ${esc(E.nom.value.trim())}.</h2><p class="rien">Démonstration : rien n’a été envoyé.</p>
  <div class="d"><div class="feuille-dessin">${planche(c, { large: 1.5 })}<div class="cart">${case_('Meuble', T.nom)}${case_('Bois', ESSENCES[c.bois].nom)}${case_('Dimensions', T.dims.h && c.type !== 'plan' ? `${c.l} × ${c.p} × ${c.h} cm` : `${c.l} × ${c.p} cm, ép. ${c.h}`)}${case_('Finition', FINITIONS[c.finition].nom)}${case_('Détails', autres || 'Aucune option')}${case_('Dessin du', date)}</div></div>
  <div><h3>Fourchette indicative</h3><p class="prix-r"><strong>${entre(q)}</strong> TTC, ${c.pose === 'oui' ? 'livré et posé' : 'retiré à l’atelier'}</p><dl class="fiche"><dt>Mail</dt><dd>${esc(E.mail.value.trim())}</dd>${E.tel.value.trim() ? `<dt>Téléphone</dt><dd>${esc(E.tel.value.trim())}</dd>` : ''}<dt>Commune</dt><dd>${esc(E.commune.value.trim())}</dd>${E.message.value.trim() ? `<dt>Message</dt><dd>${esc(E.message.value.trim())}</dd>` : ''}</dl>
  <p style="margin-top:18px">Dans un vrai atelier, on vous rappellerait sous deux jours ouvrés pour fixer la prise de mesures.</p><div class="actes"><button class="bouton" type="button" id="imprimer">Imprimer le dessin</button><button class="lien nu" type="button" id="retour">Modifier la demande</button></div></div></div></div>`;
  $('.outil').hidden = true; z.hidden = false; $('h2', z).focus({ preventScroll: true }); scrollTo(0, 0);
  $('#imprimer').onclick = () => print();
  $('#retour').onclick = () => { z.hidden = true; $('.outil').hidden = false; $('#coord').scrollIntoView(); $('#nom').focus(); };
}
champs(); cocher(); rendre(false);
// la 3D arrive après le dessin ; sans elle, le dessin coté reste
if (!matchMedia('(prefers-reduced-motion:reduce)').matches && !navigator.connection?.saveData) { const boite = $('#vue3d'), R = document.documentElement;
  const lancer = () => { R.classList.add('vol3d'); boite.addEventListener('perdu', () => { const f = $('#devis'), y = f.getBoundingClientRect().top; R.classList.remove('vol3d'); scrollBy({ top: f.getBoundingClientRect().top - y, behavior: 'instant' }); }); import('./apercu.js').then(m => m.apercu(boite, mesure)).then(v => { v.montrer(c, true); vue = v; if (mesure) window.__vue = v; }).catch(e => { console.info('3D indisponible', e); R.classList.remove('vol3d'); }); };
  const g = document.createElement('canvas').getContext('webgl2'); if (g) { g.getExtension('WEBGL_lose_context')?.loseContext(); lancer(); } }
matchMedia('(min-width:1000px)').addEventListener('change', () => rendre(false));
// au moment des coordonnées, le dessin laisse la place sur téléphone
new IntersectionObserver(x => $('.outil').classList.toggle('lache', x[0].isIntersecting || x[0].boundingClientRect.top < 0), { rootMargin: '0px 0px -45% 0px' }).observe($('#coord'));
