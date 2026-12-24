import { LONGUEURS, ENVIES, HEURES, parId, proposer, duree, heure, liste, maintenant, plus, cle, ouverture, dit } from './tarifs.js';
import { TEINTES } from './teintes.js';
import { Scene, possible, doux } from './moteur.js';
import { tete } from './poses.js';
import { cadreTete } from './decor.js';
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
  H.regle({ longueur: lon, teinte: fait('colorer') ? c.teinte : 'chatain', ondes: fait('coiffer') ? .1 : fait('reparer') ? .6 : 1.2, volume: fait('coiffer') ? .8 : 0, brillance: fait('reparer') || fait('coiffer') ? 1.9 : 1 });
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

/* la tete : une pose recalculee a chaque choix, et de vraies meches qui tombent quand on raccourcit */
const fig = $('.r-fig'), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, k) => a + (b - a) * k;
class Tete {
  constructor(c) {
    const petit = innerWidth < 900; this.S = new Scene({ canvas: c, meches: petit ? 130 : 190, rubans: petit ? 5 : 6, seuls: 4, dprMax: petit ? 1.2 : 1.75, ombre: petit ? 512 : 1024, leger: petit, teinte: 'chatain' }); this.S.mannequin(); this.c = c; this.k = 1; this.v = { lon: .7, onde: 1.2, vol: 0 }; this.sx = this.mx = 0; this.n = 0;
    this.mesure(true); this.S.vise('_a', '_a', 0); this.S.mats(); this.S.net(); new ResizeObserver(() => this.mesure()).observe(c);
  }
  mesure(neuf) { const w = this.c.clientWidth, h = this.c.clientHeight; if (!neuf && (!w || w === this.w && Math.abs(h - this.h) < 60)) return; this.w = w; this.h = h; this.d = cadreTete(this.S, w, h); this.S.cam = this.d.cam; this.S.lum = { ...this.d.lum }; this.pose('_a'); if (!neuf) { this.S.vise('_a', '_a', 0); if (calme) this.fixe(); } }
  pose(n) { this.S.pose(n, ...tete({ ...this.d, ...this.v })); }
  regle({ longueur, teinte, ondes, volume, brillance }) {
    const S = this.S, av = this.v; this.v = { lon: longueur, onde: ondes, vol: volume }; this.S.lum.reflet = brillance; if (teinte !== S.teinte) S.vers(teinte, 0, this.d.cy + this.d.R); if (av.lon === longueur && av.onde === ondes && av.vol === volume) return calme && this.fixe();
    S.viser(); S.depart('_d'); this.pose('_a'); const e = S.poses._a.e, NP = S.np; for (let i = 0; i < S.N; i++) { const f = e[i * 3 + 1], o = S.tombe[i]; if (o && (o.rien || o.y < -9)) S.tombe[i] = null; if (!calme && this.pret && f < S.fin[i] - .03) { const j = Math.min(NP - 1, Math.max(1, Math.round(f * (NP - 1)))); S.coupe(i, S.P[(i * NP + j) * 4 + 1]); } else if (S.tombe[i]) S.repousse(i); }
    this.k = 0; S.vise('_d', '_a', 0); if (calme) this.fixe();
  }
  fixe() { const S = this.S; this.k = 1; S.vise('_a', '_a', 0); S.front.r = 99; S.tombe.fill(null); S.net(); S.fige = 1; this.plan(); S.dessine(); }
  image() { const S = this.S; this.pret = 1; if (this.k < 1) this.k = Math.min(1, this.k + .016); S.vise('_d', '_a', this.k >= 1 ? 1 : doux(0, 1, this.k)); if (this.k >= 1) S.vise('_a', '_a', 0); this.sx += (this.mx - this.sx) * .06; this.plan(); if (performance.now() - (S.pousse.t || 0) > 900) S.pousse.f *= .94; }
  /* la camera : de pres, ou reculee quand la tete se range en haut a gauche */
  plan() { const S = this.S, d = this.d, t = this.t || 0, z = 1 + 1.05 * t, x = .56 * d.e.l * z * t, y = mix(.0, d.cy + 1.5 * d.R - d.H * z, t); S.cam = { ...d.cam, oeil: [x + this.sx * 1.5, y + .1 * (1 - t), 8.6 * z], vise: [x, y, 0] }; S.lum.foyer = 8.2 * z; S.lum.bd = 9 * z + 2; S.lum.bf = 14 * z + 2; }
  touche(e) { const r = this.c.getBoundingClientRect(), g = r.width / this.w, w = this.S.monde((e.clientX - r.left) / g, (e.clientY - r.top) / g, this.d.R), u = this.S.pousse; this.mx = (e.clientX - r.left) / r.width * 2 - 1; Object.assign(u, { x: w[0], y: w[1], f: Math.min(.55, u.f + .08), r: .3, t: performance.now() }); }
}
const tt = $('.r-tete');
if (possible()) try {
  H = new Tete(fig.querySelector('canvas')); fig.classList.add('vif'); if (!calme) { H.S.lance(() => H.image()); fig.addEventListener('pointermove', e => H.touche(e), { passive: true }); H.S.quandPerdu = () => fig.classList.remove('vif'); }
  if (window.__essai) window.__S = { S: H.S, image: () => H.image(), H };
} catch (e) { H = null; console.info(e.message); }
/* sur telephone, la tete se range en haut quand on descend dans les questions */
const range = () => { if (innerWidth >= 900) { fig.style.transform = ''; if (H) H.t = 0; return; } const v = Math.max(0, -tt.getBoundingClientRect().top), max = tt.offsetHeight - 180, t = Math.min(1, v / max); if (H) { H.t = t; fig.style.transform = v ? `translateY(${v}px)` : ''; if (calme) { H.plan(); H.S.dessine(); } } else fig.style.transform = v ? `translate(${-t * 26}%,${v}px) scale(${1 - .52 * t})` : ''; tt.classList.toggle('range', t > .5); };
addEventListener('scroll', range, { passive: true }); addEventListener('resize', range); range();
maj1();
if (H && calme) H.fixe();
