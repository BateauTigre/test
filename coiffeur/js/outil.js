import { LONGUEURS, ENVIES, HEURES, parId, proposer, duree, heure, liste, maintenant, plus, cle, ouverture, dit } from './tarifs.js';
import { Chevelure, TEINTES } from './chevelure.js';
const $ = s => document.querySelector(s), choix = $('#choix'), prise = $('#prise'), outil = $('#outil'), recap = $('#recap');
outil.hidden = false;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const eur = n => `${n}\u00a0€`, maj = s => s[0].toUpperCase() + s.slice(1);

/* choix apportes par l'adresse de la page (depuis l'accueil) */
const url = new URLSearchParams(location.search);
for (const [k, v] of url) for (const w of v.split(',')) { const e = [...choix.elements].find(e => e.name === k && e.value === w); if (e && e.type === 'radio') e.checked = true; }
if (url.has('envie')) { const l = url.get('envie').split(','); choix.querySelectorAll('[name=envie]').forEach(e => e.checked = l.includes(e.value)); }
if (url.get('temps') === '30' && !url.has('envie') && !url.has('longueur')) choix.querySelector('[value=court]').checked = true;

const lis = () => { const f = new FormData(choix), env = f.getAll('envie'), sous = { couper: 'coupe', colorer: f.get('couleur'), reparer: 'reparateur', coiffer: f.get('coiffage'), barbe: 'barbe' };
  return { longueur: f.get('longueur'), envies: env, prestations: ENVIES.filter(e => env.includes(e.id)).map(e => sous[e.id]), temps: +f.get('temps'), taille: f.get('taille'), teinte: f.get('teinte'), couleur: f.get('couleur') }; };

let H = null, prop = null, c = lis(), jourChoisi = null;
const verbes = l => liste(l.map(x => 'on ' + x.verbe));
function reponse() {
  const p = prop, L = LONGUEURS.find(l => l.id === c.longueur); let h = p.lignes.map(l => `<p class="ligne"><span>${l.nom}</span><span>${duree(l.min)}</span><span>${eur(l.prix)}</span></p>`).join('');
  if (p.etat === 'vide') return '<p class="phrase">Dites-nous pourquoi vous venez : cochez au moins une envie, et on vous donne le prix.</p>';
  if (p.etat === 'court') return `<p class="phrase alerte">${p.reste.length > 1 ? 'Même en choisissant une seule envie, il' : 'Il'} faut au moins ${duree(Math.min(...p.reste.map(l => l.min)))} pour des cheveux ${L.phrase}, et vous avez ${duree(c.temps)}. On préfère vous le dire plutôt que de bâcler : prenez un créneau plus long.</p>`;
  if (p.etat === 'partage') h += `<p class="phrase alerte">Il faut ${duree(p.voulu.min)}, vous avez ${duree(c.temps)} : cette fois, ${verbes(p.lignes)}. Un autre jour, ${verbes(p.reste)}, pour ${eur(p.reste.reduce((t, l) => t + l.prix, 0))}.</p>`;
  else { const r = c.temps ? c.temps - p.total.min : 0; h += `<p class="phrase">Pour des cheveux ${L.phrase}, ${verbes(p.lignes)} en ${duree(p.total.min)}${c.temps ? r >= 15 ? `. Il vous reste ${duree(r)} pour prendre un café` : ', pile dans votre temps' : ''}.</p>`; }
  return h + (colore() ? '<p class="phrase">Première couleur chez nous ? Passez 48 h avant pour le test d’allergie, il prend cinq minutes.</p>' : '');
}
const colore = () => prop.lignes.some(l => l.famille === 'colorer');

/* la meme chevelure que sur l'accueil : elle raccourcit et change de couleur */
function dessine() {
  if (!H) return; const i = LONGUEURS.findIndex(l => l.id === c.longueur), fait = f => prop.lignes.some(l => l.famille === f); let lon = LONGUEURS[i].dessin;
  if (fait('couper')) lon = c.taille === 'court' ? .3 : c.taille === 'pointes' ? lon - .03 : i ? LONGUEURS[i - 1].dessin + .02 : .3;
  H.regle({ longueur: lon, teinte: fait('colorer') ? c.teinte : 'chatain', ondes: fait('coiffer') ? .1 : fait('reparer') ? .7 : 2, volume: fait('coiffer') ? .9 : 0, brillance: fait('reparer') || fait('coiffer') ? 1.45 : .85 });
}

function jours() {
  const { jour, min } = maintenant(), depart = colore() ? 2 : 0, max = prop.total.min, l = [];
  for (let n = depart; l.length < 6 && n < 40; n++) { const d = plus(jour, n), h = ouverture(d); if (!h) continue; const s = creneaux(d, h, max, n ? 0 : min + 60); if (s.length) l.push({ d, s, n }); }
  return l;
}
/* des creneaux d'exemple, toujours les memes pour un jour donne */
function creneaux(d, [a, b], m, avant) { const r = []; let g = d.getTime() / 864e5; for (let t = a; t + m <= b; t += 30) { g = g * 16807 % 2147483647; if (t >= avant && g % 100 < 58) r.push(t); } return r; }

function majJours() {
  const visible = prop.lignes.length > 0; prise.hidden = !visible; if (!visible) return;
  const l = jours(), garde = l.find(x => cle(x.d) === jourChoisi) || l[0]; jourChoisi = cle(garde.d);
  $('#note-jours').textContent = `Créneaux donnés en exemple. ${colore() ? 'On commence après-demain, à cause du test d’allergie.' : ''}`;
  $('#jours').innerHTML = l.map(({ d, n }) => `<label><input type="radio" name="jour" value="${cle(d)}"${cle(d) === jourChoisi ? ' checked' : ''}><span>${n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : maj(dit(d, { weekday: 'long' }))}<small>${dit(d, { day: 'numeric', month: 'long' })}</small></span></label>`).join('');
  majHeures(garde);
}
function majHeures(j) { const avant = prise.elements.heure?.value; $('#heures').innerHTML = j.s.map(t => `<label><input type="radio" name="heure" value="${t}"${String(t) === avant ? ' checked' : ''}><span>${heure(t)}</span></label>`).join(''); }

/* le henne n'eclaircit pas, le balayage ne fonce pas */
const PERMIS = { henne: ['henne', 'chatain', 'acajou', 'aubergine', 'noir'], balayage: ['miel', 'noisette', 'henne', 'sable', 'gris', 'rose'] };
function teintes() {
  const p = PERMIS[choix.elements.couleur.value]; let vu = null;
  choix.querySelectorAll('[name=teinte]').forEach(e => { const ok = !p || p.includes(e.value); e.disabled = !ok; e.parentElement.hidden = !ok; if (ok && e.checked) vu = e; });
  if (!vu) choix.querySelector(`[name=teinte][value=${p[0]}]`).checked = true;
}
function maj1() {
  teintes(); c = lis(); prop = proposer(c);
  choix.querySelectorAll('.sous').forEach(s => s.hidden = !c.envies.includes(s.dataset.si));

  $('#s-prix').textContent = `${prop.total.prix} €`; $('#s-min').textContent = prop.lignes.length ? duree(prop.total.min) : '';
  $('#s-noms').textContent = prop.lignes.length ? prop.lignes.map((l, i) => i ? l.nom[0].toLowerCase() + l.nom.slice(1) : l.nom).join(', puis ') : prop.etat === 'court' ? 'Pas assez de temps pour cette prestation.' : 'Choisissez ce qu’on vous fait.';
  $('#reponse').innerHTML = reponse(); recap.hidden = true; majJours(); dessine();
  const q = new URLSearchParams({ longueur: c.longueur, envie: c.envies.join(','), temps: c.temps }); if (c.envies.includes('colorer')) { q.set('couleur', c.couleur); q.set('teinte', c.teinte); }
  try { history.replaceState(null, '', '?' + q.toString().replace(/%2C/g, ',')); } catch (e) {}
}
choix.addEventListener('change', maj1); choix.addEventListener('submit', e => e.preventDefault());
prise.addEventListener('change', e => { if (e.target.name === 'jour') { jourChoisi = e.target.value; majHeures(jours().find(x => cle(x.d) === jourChoisi)); } if (e.target.name === 'heure') { $('#e-heure').hidden = true; } });

/* verification, puis recapitulatif */
const faute = (champ, id, texte) => { const e = $(id); e.hidden = !texte; e.textContent = texte || ''; if (champ) texte ? champ.setAttribute('aria-invalid', 'true') : champ.removeAttribute('aria-invalid'); return texte ? 1 : 0; };
const nomOk = () => faute($('#prenom'), '#e-prenom', $('#prenom').value.trim().length > 1 ? '' : 'Écrivez votre prénom, pour qu’on sache qui appeler.');
const telOk = () => faute($('#tel'), '#e-tel', /^(?:\+33|0033|0)[1-9]\d{8}$/.test($('#tel').value.replace(/[\s.()-]/g, '')) ? '' : 'Il manque des chiffres : un numéro français en a dix, par exemple 06 12 34 56 78.');
$('#prenom').addEventListener('input', () => $('#prenom').hasAttribute('aria-invalid') && nomOk()); $('#tel').addEventListener('input', () => $('#tel').hasAttribute('aria-invalid') && telOk());
prise.addEventListener('submit', e => {
  e.preventDefault(); const h = prise.elements.heure?.value, a = faute(null, '#e-heure', h ? '' : 'Choisissez une heure.'), b = nomOk(), t = telOk();
  if (a) return $('#heures input').focus(); if (b) return $('#prenom').focus(); if (t) return $('#tel').focus();
  const d = new Date(jourChoisi + 'T00:00:00Z');
  recap.innerHTML = `<div class="ticket"><h2 id="t-recap">C’est noté, ${esc($('#prenom').value.trim())}</h2><p class="phrase"><strong>${maj(dit(d))}, de ${heure(+h)} à ${heure(+h + prop.total.min)}</strong><br>rue des Bigoudis, quartier Zola, Nantes</p><div style="margin-top:18px">${prop.lignes.map(l => `<p class="ligne" style="margin:0"><span>${l.nom}${l.famille === 'colorer' ? `, ${TEINTES[c.teinte].nom.toLowerCase()}` : ''}</span><span>${duree(l.min)}</span><span>${eur(l.prix)}</span></p>`).join('')}</div><p><strong>Total estimé : ${eur(prop.total.prix)}, ${duree(prop.total.min)}.</strong> Le prix définitif se confirme au fauteuil, avant de commencer.</p>${prop.reste.length ? `<p>À prévoir un autre jour : ${liste(prop.reste.map(l => l.nom.toLowerCase()))}.</p>` : ''}<p class="demo-fin">Démonstration : rien n’a été envoyé.</p></div><button class="bouton" type="button" id="refaire">Changer quelque chose</button>`.replace('n’a été', "n'a été");
  recap.hidden = false; prise.hidden = true; recap.focus({ preventScroll: true }); recap.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  $('#refaire').onclick = () => { recap.hidden = true; prise.hidden = false; prise.querySelector('#jours input:checked').focus(); };
});

/* la figure */
const fig = $('.r-fig'), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
try {
  H = new Chevelure({ canvas: fig.querySelector('canvas'), brins: innerWidth < 1100 ? 2000 : 4000, guides: 72, teinte: 'chatain', longueur: LONGUEURS.find(l => l.id === c.longueur).dessin, ondes: 2, fin: innerWidth < 1100 ? 1.5 : 1.05 });
  const mesure = () => { const a = fig.getBoundingClientRect(), b = fig.querySelector('.crane').getBoundingClientRect(), r = b.width / 2; H.cadre(a.width, a.height, b.left - a.left + r, b.top - a.top + r, r); if (calme) { H.net(); H.dessine(); } };
  if (calme) { choix.addEventListener('change', () => { H.net(); H.dessine(); }); } else H.lance();
  new ResizeObserver(mesure).observe(fig); mesure();
  const m = e => { const a = fig.getBoundingClientRect(); H.peigne(e.clientX - a.left, e.clientY - a.top); };
  if (!calme) { fig.addEventListener('pointermove', m, { passive: true }); for (const n of ['pointerleave', 'pointercancel']) fig.addEventListener(n, () => H.lache()); }
} catch (e) { H = null; const i = new Image(); i.src = 'img/tete-longue.webp'; i.alt = ''; i.className = 'fixe'; fig.querySelector('.crane').append(i); fig.querySelector('canvas').remove(); }
maj1();
if (H && calme) { H.net(); H.dessine(); }
