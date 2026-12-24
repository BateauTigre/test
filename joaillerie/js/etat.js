/* Orpin : les choix possibles, le prix et l'état dans l'adresse de la page */
import { aireSection, FORMES } from './geometrie.js';

export const NOMS = {
  anneau: { demijonc: 'demi-jonc', jonc: 'jonc', ruban: 'ruban', couteau: 'couteau', fil: 'fil' },
  metal: { jaune: 'or jaune', rose: 'or rose', gris: 'or gris', platine: 'platine' },
  pierre: { diamant: 'diamant', saphir: 'saphir', emeraude: 'émeraude', tourmaline: 'tourmaline', grenat: 'grenat', aucune: 'sans pierre' },
  forme: { rond: 'ronde', ovale: 'ovale', coussin: 'coussin', emeraude: 'à pans (taille émeraude)', poire: 'poire' },
  serti: { griffes: 'griffes', clos: 'serti clos', etoile: 'serti étoile' },
  cote: { dedans: "à l'intérieur", dehors: "à l'extérieur" },
  ecriture: { orpin: 'dessinée', baton: 'bâton', plume: 'penchée' }
};
export const MM = [4, 5, 6.5];
export const DEFAUT = { anneau: 'demijonc', metal: 'rose', pierre: 'tourmaline', forme: 'ovale', mm: 6.5, serti: 'griffes', taille: 53, gravure: '', cote: 'dedans', ecriture: 'orpin' };
export const LETTRES = /[^A-Za-zÀ-ÖØ-öø-ÿŒœ0-9 .,'’&+\-]/g;
export const maxLettres = c => c === 'dehors' ? 18 : 24;

/* masse volumique (g/cm³) et prix du gramme travaillé, TTC */
const METAL = { jaune: [15.4, 130], rose: [15.1, 130], gris: [15.8, 138], platine: [20.6, 96] };
/* densité de la pierre, prix d'une pierre de 1 carat, pente du prix */
const PIERRE = { diamant: [3.52, 6400, .62], saphir: [4.0, 1150, .45], emeraude: [2.72, 1500, .5], tourmaline: [3.06, 390, .3], grenat: [3.84, 140, .25] };
const FACON = { demijonc: 420, jonc: 420, ruban: 460, couteau: 560, fil: 340 };
const SERTI = { griffes: 320, clos: 380, etoile: 160 };
const dix = x => Math.round(x / 10) * 10;

export const etoilePossible = e => e.anneau === 'ruban' || e.anneau === 'jonc' || e.anneau === 'demijonc';

export function normaliser(q) {
  const e = { ...DEFAUT };
  for (const k of ['anneau', 'metal', 'pierre', 'forme', 'serti', 'cote', 'ecriture']) if (q[k] && Object.hasOwn(NOMS[k], q[k])) e[k] = q[k];
  if (MM.includes(+q.mm)) e.mm = +q.mm;
  const t = Math.round(+q.taille); if (t >= 44 && t <= 66) e.taille = t;
  if (q.gravure) e.gravure = String(q.gravure).normalize('NFC').replace(LETTRES, '').replace(/ {2,}/g, ' ').slice(0, maxLettres(e.cote));
  if (e.serti === 'etoile' && !etoilePossible(e)) e.serti = 'griffes';
  return e;
}
export const lire = (s = location.search) => normaliser(Object.fromEntries(new URLSearchParams(s)));
export function ecrire(e) {
  const p = new URLSearchParams();
  p.set('anneau', e.anneau); p.set('metal', e.metal); p.set('pierre', e.pierre);
  if (e.pierre !== 'aucune') { p.set('serti', e.serti); if (e.serti !== 'etoile') { p.set('forme', e.forme); p.set('mm', e.mm); } }
  p.set('taille', e.taille);
  if (e.gravure) { p.set('gravure', e.gravure); p.set('cote', e.cote); p.set('ecriture', e.ecriture); }
  return p.toString();
}

export const nb = (x, d = 0) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const euros = x => nb(x) + ' €';

export function poids(e) {
  const s = aireSection(e.anneau), r = e.taille / (2 * Math.PI) + s.centre, [d] = METAL[e.metal];
  const tete = e.pierre === 'aucune' || e.serti === 'etoile' ? 0 : (e.serti === 'clos' ? 42 : 26) * Math.pow(e.mm / 6.5, 1.6);
  return (s.aire * 2 * Math.PI * r + tete) * d / 1000;
}
export function carats(e) {
  if (e.pierre === 'aucune') return 0;
  const w = e.serti === 'etoile' ? 2.6 : e.mm, k = e.serti === 'etoile' ? 1 : FORMES[e.forme].k;
  return .00364 * w * w * w * k * PIERRE[e.pierre][0] / 3.52;
}
export function dimensions(e) {
  if (e.serti === 'etoile') return '2,6 mm de diamètre';
  const k = FORMES[e.forme].k, w = e.mm;
  return k === 1 ? `${nb(w, w % 1 ? 1 : 0)} mm de diamètre` : `${nb(w * k, 1)} × ${nb(w, w % 1 ? 1 : 0)} mm`;
}
export function prix(e) {
  const g = poids(e), lignes = [], P = e.metal === 'platine';
  lignes.push([`${NOMS.metal[e.metal][0].toUpperCase() + NOMS.metal[e.metal].slice(1)}, environ ${nb(g, 1)} g`, dix(g * METAL[e.metal][1])]);
  if (e.pierre !== 'aucune') { const c = carats(e), [, p, k] = PIERRE[e.pierre]; lignes.push([`${NOMS.pierre[e.pierre][0].toUpperCase() + NOMS.pierre[e.pierre].slice(1)}, environ ${nb(c, 2)} ct`, Math.max(40, dix(c * p * Math.pow(c, k)))]); }
  lignes.push([`Fabrication de l'anneau`, FACON[e.anneau] + (P ? 180 : 0)]);
  if (e.pierre !== 'aucune') lignes.push([e.serti === 'etoile' ? 'Serti étoile au burin' : e.serti === 'clos' ? 'Chaton et serti clos' : 'Griffes et sertissage', SERTI[e.serti] + (P ? 60 : 0)]);
  if (e.gravure) lignes.push(['Gravure à la main', 60]);
  return { lignes, total: lignes.reduce((s, l) => s + l[1], 0) };
}
export function semaines(e) {
  let n = 4; if (e.pierre !== 'aucune') n += e.serti === 'etoile' ? 1 : 2; if (e.metal === 'platine') n++; if (e.gravure && e.cote === 'dehors') n++; return n;
}
export function resume(e) {
  const r = [['Anneau', `${NOMS.anneau[e.anneau]}, ${NOMS.metal[e.metal]}`]];
  r.push(['Pierre', e.pierre === 'aucune' ? 'sans pierre' : `${NOMS.pierre[e.pierre]}, ${e.serti === 'etoile' ? 'ronde' : NOMS.forme[e.forme]}, ${dimensions(e)}, ${NOMS.serti[e.serti]}`]);
  r.push(['Taille de doigt', `${e.taille} (${e.taille} mm de tour, ${nb(e.taille / Math.PI, 1)} mm de diamètre)`]);
  r.push(['Gravure', e.gravure ? `« ${e.gravure} », ${NOMS.cote[e.cote]}` : 'aucune']);
  return r;
}
