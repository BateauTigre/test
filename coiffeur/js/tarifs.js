/* Seule source des prix et des durées (en minutes). La page tarifs.html reprend ces chiffres mot pour mot. */
export const LONGUEURS = [
  { id: 'court', nom: 'Court', phrase: 'courts', repere: 'au-dessus de la nuque', dessin: .345 },
  { id: 'mi-long', nom: 'Mi-long', phrase: 'mi-longs', repere: 'jusqu’aux épaules', dessin: .5 },
  { id: 'long', nom: 'Long', phrase: 'longs', repere: 'sous les épaules', dessin: .7 },
  { id: 'tres-long', nom: 'Très long', phrase: 'très longs', repere: 'milieu du dos et plus', dessin: 1 }
];
const q = v => [v, v, v, v];
export const PRESTATIONS = [
  { id: 'coupe', famille: 'couper', nom: 'Coupe, shampoing et séchage', prix: [29, 36, 42, 48], min: [30, 45, 45, 60], detail: 'Diagnostic, bac, coupe et séchage simple.', verbe: 'coupe' },
  { id: 'enfant', famille: 'couper', nom: 'Coupe enfant, moins de 12 ans', prix: q(19), min: q(30), detail: 'Même prix pour toutes les longueurs.' },
  { id: 'frange', famille: 'couper', nom: 'Frange ou contours', prix: q(10), min: q(15), detail: 'Entre deux coupes, sans shampoing.' },
  { id: 'racines', famille: 'colorer', nom: 'Couleur des racines', prix: q(42), min: q(75), detail: 'Pose, temps de pause et rinçage.', verbe: 'fait les racines' },
  { id: 'couleur', famille: 'colorer', nom: 'Couleur complète', prix: [52, 64, 76, 92], min: [75, 90, 105, 120], detail: 'De la racine aux pointes, dix teintes au nuancier.', verbe: 'colore' },
  { id: 'henne', famille: 'colorer', nom: 'Henné', prix: [48, 60, 74, 90], min: [120, 135, 150, 180], detail: 'Poudre de plantes, longue pause. Ne permet pas d’éclaircir.', verbe: 'pose le henné' },
  { id: 'balayage', famille: 'colorer', nom: 'Balayage et patine', prix: [70, 90, 110, 135], min: [105, 120, 150, 180], detail: 'Mèches éclaircies à main levée.', verbe: 'fait le balayage' },
  { id: 'profond', famille: 'reparer', nom: 'Soin profond', prix: [18, 22, 26, 32], min: [15, 15, 30, 30], detail: 'Masque et massage au bac.' },
  { id: 'reparateur', famille: 'reparer', nom: 'Soin réparateur', prix: [35, 42, 50, 60], min: [30, 30, 45, 45], detail: 'Pour les cheveux décolorés, cassants ou emmêlés.', verbe: 'fait le soin' },
  { id: 'brushing', famille: 'coiffer', nom: 'Shampoing et brushing', prix: [20, 25, 30, 38], min: [30, 30, 45, 60], detail: 'Lisse, souple ou bouclé.', verbe: 'fait le brushing' },
  { id: 'chignon', famille: 'coiffer', nom: 'Chignon ou coiffure de fête', prix: [45, 55, 65, 75], min: [45, 60, 60, 75], detail: 'Venez avec les cheveux lavés la veille.', verbe: 'coiffe' },
  { id: 'barbe', famille: 'barbe', nom: 'Barbe, taille et contours', prix: q(16), min: q(15), detail: 'Tondeuse, ciseaux et huile.', verbe: 'taille la barbe' },
  { id: 'serviette', famille: 'barbe', nom: 'Barbe à la serviette chaude', prix: q(24), min: q(30), detail: 'Rasage des contours au coupe-chou.' }
];
export const parId = id => PRESTATIONS.find(p => p.id === id);
export const ENVIES = [{ id: 'couper', defaut: 'coupe' }, { id: 'colorer', defaut: 'couleur' }, { id: 'reparer', defaut: 'reparateur' }, { id: 'coiffer', defaut: 'brushing' }, { id: 'barbe', defaut: 'barbe' }];

/* Heures d'ouverture, dimanche = 0. En minutes depuis minuit. */
export const HEURES = [null, null, [540, 1140], [540, 1140], [600, 1260], [540, 1140], [540, 1020]];

export const duree = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
export const heure = m => `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
export const liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];

/* choix : { longueur, prestations: [ids], temps en minutes ou 0 } */
export function proposer({ longueur, prestations, temps }) {
  const i = Math.max(0, LONGUEURS.findIndex(l => l.id === longueur));
  const lignes = prestations.map(parId).filter(Boolean).map(p => ({ ...p, prix: p.prix[i], min: p.min[i] }));
  const som = (a, c) => a.reduce((t, l) => t + l[c], 0), total = { prix: som(lignes, 'prix'), min: som(lignes, 'min') };
  if (!temps || total.min <= temps) return { lignes, reste: [], total, voulu: total, etat: lignes.length ? 'ok' : 'vide' };
  // ce qui tient dans le temps donné, en gardant d'abord ce qui est demandé en premier
  let mieux = [], note = 0;
  for (let b = 1; b < 1 << lignes.length; b++) { const s = lignes.filter((_, k) => b >> k & 1); if (som(s, 'min') > temps) continue; const n = s.reduce((t, l) => t + 100 - lignes.indexOf(l), 0); if (n > note) { note = n; mieux = s; } }
  const reste = lignes.filter(l => !mieux.includes(l));
  return { lignes: mieux, reste, voulu: total, total: { prix: som(mieux, 'prix'), min: som(mieux, 'min') }, etat: mieux.length ? 'partage' : 'court' };
}

/* --- calendrier de Paris --- */
export function maintenant() { const o = {}; new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(p => o[p.type] = +p.value); return { jour: new Date(Date.UTC(o.year, o.month - 1, o.day)), min: o.hour * 60 + o.minute }; }
export const plus = (d, n) => new Date(d.getTime() + n * 864e5);
export const cle = d => d.toISOString().slice(0, 10);
export function ferie(d) {
  const a = d.getUTCFullYear(), k = cle(d).slice(5); if (['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'].includes(k)) return true;
  const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44), p = new Date(Date.UTC(a, m - 1, l + 28 - 31 * Math.floor(m / 4)));
  return [1, 39, 50].some(n => cle(plus(p, n)) === cle(d));
}
export const ouverture = d => ferie(d) ? null : HEURES[d.getUTCDay()];
export const dit = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('fr-FR', { ...o, timeZone: 'UTC' }).format(d).replace(/\b1 (?=[a-zéû]+$)/, '1er ');
