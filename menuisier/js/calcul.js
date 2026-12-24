// Le chiffrage de l'atelier : volume de bois, heures, finition, pose. Toutes les longueurs en cm, prix TTC.
export const TAUX = 58; // euros de l'heure, TTC
export const ESSENCES = {
  chene: { nom: 'Chêne', de: 'de chêne', m3: 2600, kg: 700, portee: 90, bouge: .19, perte: 1.5, note: 'Dur, veiné, il fonce un peu avec les années. C’est le bois que nous travaillons le plus.' },
  frene: { nom: 'Frêne', de: 'de frêne', m3: 2100, kg: 690, portee: 90, bouge: .22, perte: 1.5, note: 'Clair et souple. Bien pour les bancs et les tables qu’on veut lumineux.' },
  noyer: { nom: 'Noyer', de: 'de noyer', m3: 5200, kg: 640, portee: 85, bouge: .18, perte: 1.6, note: 'Brun, doux au toucher, plus tendre que le chêne. Le plus cher des cinq.' },
  hetre: { nom: 'Hêtre', de: 'de hêtre', m3: 1500, kg: 720, portee: 90, bouge: .28, perte: 1.45, note: 'Rosé, très dur, économique. Il n’aime pas l’humidité.' },
  bouleau: { nom: 'Contreplaqué de bouleau', de: 'de contreplaqué de bouleau', m3: 3400, kg: 680, portee: 75, bouge: 0, perte: 1.2, note: 'Des panneaux stables, chants visibles. Le bon choix pour les placards et les grands volumes.' }
};
export const FINITIONS = {
  huile: { nom: 'Huile dure', m2: 26, note: 'Deux couches. Se répare soi-même, une couche par an sur une table.' },
  vernis: { nom: 'Vernis mat à l’eau', m2: 38, note: 'Trois couches. Rien à faire pendant des années, mais une rayure se reprend en atelier.' },
  brut: { nom: 'Brut, poncé', m2: 9, note: 'Vous faites la finition chez vous. Il faut la passer dans la semaine.' }
};
export const TYPES = {
  table: { nom: 'Table', une: 'une table', dims: { l: [120, 300, 200], p: [70, 110, 95], h: [72, 78, 75] }, options: {} },
  banc: { nom: 'Banc', une: 'un banc', dims: { l: [80, 250, 160], p: [28, 45, 36], h: [42, 50, 45] }, options: { tiroirs: [0, 3, 0] } },
  bibliotheque: { nom: 'Bibliothèque', une: 'une bibliothèque', dims: { l: [60, 400, 240], h: [80, 270, 230], p: [22, 45, 32] }, options: { etageres: [1, 7, 4], portes: ['non', 'oui', 'oui'] } },
  placard: { nom: 'Placard', une: 'un placard', dims: { l: [60, 400, 240], h: [90, 270, 240], p: [35, 70, 60] }, options: { etageres: [0, 7, 3], tiroirs: [0, 8, 2] } },
  plan: { nom: 'Plan de travail', une: 'un plan de travail', dims: { l: [60, 400, 220], p: [40, 90, 65], h: [3, 6, 4] }, options: { decoupes: [0, 2, 1] } },
  console: { nom: 'Console, bureau', une: 'une console', dims: { l: [70, 200, 80], p: [30, 80, 38], h: [72, 110, 76] }, options: { tiroirs: [0, 3, 1] } }
};
export const NOMS = { l: 'Longueur', p: 'Profondeur', h: 'Hauteur', etageres: 'Étagères', portes: 'Portes en bas', tiroirs: 'Tiroirs', decoupes: 'Découpes (évier, plaque)' };
const EP = 2.2;
export const travees = c => {
  const m = ESSENCES[c.bois].portee;
  return Math.max(1, Math.ceil((c.l - EP) / (m + EP)));
};
export const portesPlacard = c => { const n = travees(c); return Math.max(n, Math.ceil(c.l / 60)); };
export const defaut = type => {
  const t = TYPES[type], c = { type, bois: type === 'placard' ? 'bouleau' : 'chene', finition: 'huile', pose: 'oui' };
  for (const [k, v] of Object.entries({ ...t.dims, ...t.options })) c[k] = v[2];
  return c;
};
export function chiffrer(c) {
  const E = ESSENCES[c.bois], F = FINITIONS[c.finition], ply = c.bois === 'bouleau';
  const { l, p, h } = c; let v = 0, s = 0, H = 0, pose = 0; // v en cm3, s en m2 à finir, H en heures
  const tir = c.tiroirs || 0;
  if (c.type === 'table') { v = l * p * 3.4 + 4 * 7 * 7 * h + 2 * (l + p) * 11 * 2.4; s = 2 * l * p / 1e4 + .9; H = 15 + l * p / 1e4 * 5.5 + (l > 220 ? 3 : 0); pose = 1.5; }
  if (c.type === 'banc') { v = l * p * 3.2 + 2 * p * h * 4 + l * 9 * 2.4; s = 2 * l * p / 1e4 + 2 * p * h / 1e4 + .3; H = 9 + l * p / 1e4 * 5; pose = 1; }
  if (c.type === 'console') { v = l * p * 2.5 + 4 * 4.5 * 4.5 * h + 2 * (l + p) * 13 * 2.2; s = 2 * l * p / 1e4 + .8; H = 14 + l * p / 1e4 * 7; pose = 1; }
  if (c.type === 'plan') { v = l * p * h; s = 2.2 * l * p / 1e4; H = 4 + l * p / 1e4 * 4.5 + (c.decoupes || 0) * 1.5 + (l > 300 ? 2 : 0); pose = 2.5 + l / 200; }
  if (c.type === 'bibliotheque') {
    const n = travees(c), bas = c.portes === 'oui' ? Math.min(72, h * .32) : 0;
    v = (n + 1) * h * p * EP + (c.etageres + 2 + (bas ? 1 : 0)) * l * p * EP + l * h * .8; s = (2 * (n + 1) * h * p + 2 * (c.etageres + 2) * l * p + l * h) / 1e4;
    H = 9 + (n + 1) * 1.8 + n * (c.etageres + 2) * .85; if (bas) { v += l * bas * 2; s += 2 * l * bas / 1e4; H += 2 * n * 4; } pose = 3 + l * h / 1e4 * .8;
  }
  if (c.type === 'placard') {
    const n = travees(c), d = portesPlacard(c);
    v = (n + 1) * h * p * 1.8 + (c.etageres + 2) * l * p * 1.8 + l * h * (.8 + 1.8); s = (2 * (n + 1) * h * p + 2 * (c.etageres + 2) * l * p + 3 * l * h) / 1e4;
    H = 8 + (n + 1) * 1.3 + n * (c.etageres + 2) * .5 + d * (ply ? 1.6 : 4.5); pose = 4 + l * h / 1e4 * 1.1;
  }
  if (tir) { const w = c.type === 'placard' ? (l / travees(c)) : l / tir; v += tir * (w * 16 * 2 + 2 * p * 14 * 1.4 + w * 14 * 1.4 + w * p * .8); s += tir * .6; H += tir * 4.5; }
  if (ply && c.type !== 'placard') H *= .82;
  const matiere = v / 1e6 * E.perte * E.m3 + 45, finition = s * F.m2, atelier = H * TAUX, livraison = c.pose === 'oui' ? pose * 2 * TAUX + 60 : 0;
  const total = matiere + finition + atelier + livraison, r = x => Math.round(x / 50) * 50;
  return { total, bas: r(total * .9), haut: r(total * 1.12), matiere, finition, atelier, livraison, heures: Math.round(H), heuresPose: Math.round(pose * 2) / 2, volume: v / 1e6, brut: v / 1e6 * E.perte, surface: s, poids: Math.round(v / 1e6 * E.kg), semaines: H < 25 ? '5 à 6' : H < 60 ? '6 à 8' : '8 à 10' };
}
const f1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
export function conseils(c, q = chiffrer(c)) {
  const E = ESSENCES[c.bois], o = [];
  if (c.type === 'bibliotheque' || c.type === 'placard') {
    const n = travees(c), port = (c.l - (n + 1) * EP) / n;
    if (n > 1) o.push(`Au-delà de ${E.portee} cm de portée, une étagère ${E.de} de ${c.type === 'placard' ? '18 mm fléchit sous les piles' : '22 mm fléchit sous les livres'}. On met ${n - 1 === 1 ? 'un montant' : (n - 1) + ' montants'}, et la portée tombe à ${Math.round(port)} cm.`);
    if (c.h > 220) o.push('Au-dessus de 220 cm, le meuble est fait en deux corps. Sinon, il ne se redresse pas sous un plafond de 250 cm.');
    if (c.type === 'placard' && c.p < 58) o.push(`Un cintre demande 58 cm. À ${f1(c.p)} cm de profondeur, prévoyez des étagères plutôt qu’une penderie.`);
    if (c.type === 'bibliotheque' && c.p < 26) o.push('À moins de 26 cm de profondeur, les grands livres dépassent. Parfait pour les poches et les BD.');
    if (c.type === 'placard' && c.bois !== 'bouleau') o.push('En bois massif, les portes sont à cadre et panneau, pour que le bois puisse bouger. Comptez plus d’heures qu’en contreplaqué.');
  }
  if (c.type === 'table') {
    o.push(`On y mange à ${2 * Math.floor((c.l - 20) / 60) + (c.p >= 80 ? 2 : 0)}, avec 60 cm par personne.`);
    if (c.l > 220) o.push('Au-delà de 220 cm, on ajoute une traverse sous le plateau pour qu’il reste droit.');
    if (c.p > 100) o.push('Au-delà de 100 cm de large, on se passe mal les plats. Vérifiez aussi 80 cm libres derrière les chaises.');
  }
  if (c.type === 'plan') {
    if (c.l > 300) o.push('Au-delà de 300 cm, le plan est fait en deux longueurs, assemblées chez vous. Sinon, il ne prend pas l’escalier.');
    if ((c.bois === 'hetre' || c.bois === 'noyer') && c.decoupes) o.push(`Le ${E.nom.toLowerCase()} noircit autour d’un évier. Le chêne ou le frêne tiennent mieux l’eau.`);
    if (c.finition === 'brut') o.push('Un plan de travail brut se tache le premier jour. On vous conseille l’huile dure.');
    if (c.h < 3.8 && c.decoupes) o.push('Avec une découpe, on préfère 4 cm d’épaisseur : il reste peu de bois devant l’évier.');
  }
  if (c.type === 'banc') { o.push(`On s’y assoit à ${Math.max(1, Math.floor(c.l / 50))}.`); if (c.l > 180) o.push('Au-delà de 180 cm, une traverse relie les deux pieds sous l’assise.'); }
  if (c.type === 'console') { if (c.h >= 95) o.push('À cette hauteur, on travaille debout ou sur un tabouret haut.'); else if (c.p >= 55) o.push('Assez profond pour un bureau : on garde 62 cm libres sous la ceinture pour les genoux.'); }
  const w = c.type === 'placard' ? c.l / travees(c) : c.tiroirs ? c.l / c.tiroirs : 0;
  if (c.tiroirs && w > 85) o.push(`Un tiroir de ${Math.round(w)} cm de large coince si on tire d’un seul côté. Mettez-en un de plus.`);
  if (E.bouge && ['table', 'plan', 'banc', 'console'].includes(c.type)) o.push(`Entre l’hiver et l’été, ${c.type === 'banc' ? 'l’assise' : 'ce plateau'} bouge d’environ ${Math.max(1, Math.round(c.p * 10 * E.bouge / 100 * 3))} mm en largeur. ${c.type === 'plan' ? 'On le fixe avec des équerres à trous ovales' : 'Il est tenu par des taquets'} qui le laissent faire.`);
  if (q.poids > 45) o.push(`Environ ${q.poids} kg. ${q.poids > 120 ? 'Il part en plusieurs morceaux et se monte chez vous.' : 'Il faut être deux pour le déplacer.'}`);
  return o;
}
export const euros = x => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, '\u202f') + '\u00a0€';
export const cm = x => String(x).replace('.', ',');
export const fourchette = q => `${euros(q.bas).replace(/\u00a0€/, '')} à ${euros(q.haut)}`;
