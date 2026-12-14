// Catalogue : chaque objet de la maison a une fiche. Marque et produits fictifs.
export const ROOMS = [
  { id: 'entree', name: 'L’entrée', short: 'Entrée', line: 'Pierre calcaire, chêne fumé et une lumière qui accueille.' },
  { id: 'salon', name: 'Le salon', short: 'Salon', line: 'Du velours, du travertin et la lumière douce de la grande baie.' },
  { id: 'cuisine', name: 'La cuisine', short: 'Cuisine', line: 'Marbre veiné, laque douce et une grande table pour tous.' },
  { id: 'chambre', name: 'La chambre', short: 'Chambre', line: 'Lin lavé, bois clair : tout invite au repos.' },
];

export const PRODUCTS = {
  // ---------- entrée ----------
  console: { room: 'entree', name: 'Console Lune', cat: 'Rangement', price: 690, desc: 'Console fine en chêne fumé massif, tiroir unique à fermeture douce. Elle accueille les clés, le courrier et un photophore.', specs: [['Dimensions', '120 × 35 × 78 cm'], ['Matière', 'Chêne massif, finition huilée'], ['Livraison', '3 à 4 semaines']] },
  miroir: { room: 'entree', name: 'Miroir Halo', cat: 'Décoration', price: 249, desc: 'Grand miroir rond au cadre en laiton brossé. Il double la lumière de l’entrée.', specs: [['Diamètre', '80 cm'], ['Cadre', 'Laiton brossé'], ['Fixation', 'Murale, incluse']] },
  applique: { room: 'entree', name: 'Applique Grange', cat: 'Luminaire', price: 149, desc: 'Applique en métal noir à réflecteur strié et verre clair. Lumière chaude 2 700 K, variable.', specs: [['Dimensions', 'Ø 19 × 26 cm'], ['Ampoule', 'LED E27, 806 lm'], ['Finition', 'Noir mat']] },
  chaiseDamas: { room: 'entree', name: 'Chaise Damas', cat: 'Assise', price: 389, desc: 'Petite chaise basse tapissée d’un damas tissé, piètement doré. Pratique pour se chausser.', specs: [['Dimensions', '83 × 57 × 69 cm'], ['Tissu', 'Damas jacquard'], ['Pieds', 'Métal doré']] },
  photophore: { room: 'entree', name: 'Photophore Brume', cat: 'Décoration', price: 59, desc: 'Photophore en verre soufflé teinté fumé, socle en bois. Pour une bougie de 7 cm.', specs: [['Hauteur', '31 cm'], ['Verre', 'Soufflé bouche'], ['Socle', 'Bois naturel']] },
  tapisJute: { room: 'entree', name: 'Tapis Sable', cat: 'Textile', price: 129, desc: 'Tapis d’entrée en jute tissé à la main, bord surpiqué. Robuste et doux sous le pied.', specs: [['Dimensions', '90 × 150 cm'], ['Matière', '100 % jute'], ['Entretien', 'Aspirateur']] },
  banc: { room: 'entree', name: 'Banc Patère', cat: 'Rangement', price: 420, desc: 'Banc en chêne avec étagère à chaussures et barre à patères en laiton au-dessus.', specs: [['Dimensions', '110 × 38 × 46 cm'], ['Patères', '5, laiton massif'], ['Matière', 'Chêne huilé']] },

  // ---------- salon ----------
  canape: { room: 'salon', name: 'Canapé Velours', cat: 'Assise', price: 2190, desc: 'Canapé trois places en velours côtelé, assise profonde en mousse à mémoire et plumes. Il se transforme en lit d’appoint.', specs: [['Dimensions', '219 × 102 × 79 cm'], ['Tissu', 'Velours, anti-taches'], ['Garantie', '10 ans structure']] },
  fauteuil: { room: 'salon', name: 'Fauteuil Mousse', cat: 'Assise', price: 790, desc: 'Fauteuil bas au tissu doux et brillant, pieds en bois. On s’y installe pour lire au soleil.', specs: [['Dimensions', '83 × 57 × 69 cm'], ['Tissu', 'Microfibre satinée'], ['Pieds', 'Hêtre teinté']] },
  tableBasse: { room: 'salon', name: 'Table basse Travertin', cat: 'Table', price: 1150, desc: 'Plateau rond en travertin naturel adouci, sur un pied colonne. Chaque pierre est unique.', specs: [['Dimensions', 'Ø 90 × 36 cm'], ['Pierre', 'Travertin, bouche-pores'], ['Poids', '68 kg']] },
  vase: { room: 'salon', name: 'Vase & bouquet', cat: 'Décoration', price: 79, desc: 'Petit vase en verre épais et son bouquet de fleurs séchées, prêt à poser.', specs: [['Hauteur', '20 cm'], ['Verre', 'Recyclé'], ['Fleurs', 'Séchées, durables']] },
  plante: { room: 'salon', name: 'Plante & pot', cat: 'Végétal', price: 89, desc: 'Plante d’intérieur facile dans un pot en terre cuite. Elle aime la lumière douce de la baie.', specs: [['Hauteur', '84 cm'], ['Pot', 'Terre cuite émaillée'], ['Arrosage', '1 fois / semaine']] },
  lampadaire: { room: 'salon', name: 'Lampadaire Arc', cat: 'Luminaire', price: 420, desc: 'Lampadaire en arc, pied en marbre, abat-jour en papier. Une lumière tamisée au-dessus du canapé.', specs: [['Hauteur', '195 cm'], ['Socle', 'Marbre blanc'], ['Ampoule', 'LED 2 700 K']] },
  meubleTV: { room: 'salon', name: 'Meuble TV Lignes', cat: 'Rangement', price: 1290, desc: 'Meuble bas suspendu en chêne, façades à rainures verticales, ouverture par pression.', specs: [['Dimensions', '180 × 40 × 45 cm'], ['Matière', 'Chêne plaqué'], ['Rangement', '3 portes']] },
  ecran: { room: 'salon', name: 'Écran cadre 65″', cat: 'Image', price: 1490, desc: 'Téléviseur 4K extra-plat posé au mur comme un tableau, cadre noir mat.', specs: [['Diagonale', '165 cm'], ['Définition', '4K HDR'], ['Épaisseur', '2,5 cm']] },
  tapisSalon: { room: 'salon', name: 'Tapis Laine', cat: 'Textile', price: 690, desc: 'Grand tapis en laine bouclée tissée à la main, ton grège. Il absorbe le bruit et réchauffe le parquet.', specs: [['Dimensions', '240 × 300 cm'], ['Matière', '100 % laine'], ['Fabrication', 'Tissé main']] },
  bibliotheque: { room: 'salon', name: 'Étagère Murale', cat: 'Rangement', price: 360, desc: 'Étagères flottantes en chêne, fixations invisibles. Livres, céramiques, souvenirs.', specs: [['Dimensions', '160 × 25 cm'], ['Charge', '30 kg / tablette'], ['Matière', 'Chêne massif']] },

  // ---------- cuisine ----------
  ilot: { room: 'cuisine', name: 'Îlot Carrare', cat: 'Cuisine sur mesure', price: 8900, desc: 'Îlot central en marbre veiné, façades laquées sauge, tiroirs à sortie totale. Le cœur de la maison.', specs: [['Dimensions', '320 × 100 × 92 cm'], ['Plan', 'Marbre poli 3 cm'], ['Délai', '8 semaines, pose incluse']] },
  cuisine: { room: 'cuisine', name: 'Linéaire Ivoire', cat: 'Cuisine sur mesure', price: 12400, desc: 'Meubles bas et colonnes laqués ivoire, plan en marbre, évier sous-plan et mitigeur laiton.', specs: [['Longueur', '5 m'], ['Façades', 'Laque mate'], ['Poignées', 'Laiton brossé']] },
  four: { room: 'cuisine', name: 'Four vapeur', cat: 'Électroménager', price: 1290, desc: 'Four encastrable multifonction avec cuisson vapeur, porte en verre noir.', specs: [['Volume', '70 L'], ['Classe', 'A+'], ['Nettoyage', 'Pyrolyse']] },
  suspension: { room: 'cuisine', name: 'Suspension Grange', cat: 'Luminaire', price: 260, desc: 'Suspension en métal noir, verre clair et réflecteur strié. Par deux au-dessus de l’îlot.', specs: [['Diamètre', '26 cm'], ['Câble', 'Réglable, 2 m'], ['Ampoule', 'LED E27']] },
  tabouret: { room: 'cuisine', name: 'Tabouret Comptoir', cat: 'Assise', price: 180, desc: 'Tabouret de comptoir en chêne avec repose-pieds en laiton et assise en cuir.', specs: [['Hauteur d’assise', '65 cm'], ['Matière', 'Chêne, cuir pleine fleur'], ['Lot', 'Vendu à l’unité']] },
  plat: { room: 'cuisine', name: 'Plat aux olives', cat: 'Art de la table', price: 65, desc: 'Plat couvert en verre irisé à reflets nacrés, feuille d’or sur le bouton.', specs: [['Diamètre', '23 cm'], ['Contenance', '62 cl'], ['Lavage', 'À la main']] },
  tableRepas: { room: 'cuisine', name: 'Table Familiale', cat: 'Table', price: 1490, desc: 'Grande table en chêne massif aux angles adoucis, pieds fuselés. Six couverts, huit en se serrant.', specs: [['Dimensions', '220 × 95 × 75 cm'], ['Matière', 'Chêne massif'], ['Finition', 'Huile mate']] },
  chaiseRepas: { room: 'cuisine', name: 'Chaise Bistrot', cat: 'Assise', price: 210, desc: 'Chaise en chêne au dossier courbé et assise tressée en lin. Légère et solide.', specs: [['Dimensions', '46 × 52 × 80 cm'], ['Assise', 'Lin tressé'], ['Lot', 'Vendue à l’unité']] },
  suspensionRepas: { room: 'cuisine', name: 'Suspension Lin', cat: 'Luminaire', price: 310, desc: 'Grande suspension en lin tendu sur une armature fine. Une lumière douce sur la table.', specs: [['Diamètre', '60 cm'], ['Abat-jour', 'Lin naturel'], ['Câble', 'Textile, 2 m']] },

  // ---------- chambre ----------
  lit: { room: 'chambre', name: 'Lit Nuage', cat: 'Lit', price: 1890, desc: 'Lit coffre à tête de lit capitonnée en bouclé, sommier à lattes. Le rangement se cache sous le matelas.', specs: [['Couchage', '160 × 200 cm'], ['Tête de lit', 'Bouclé, 110 cm'], ['Rangement', 'Coffre à vérins']] },
  linge: { room: 'chambre', name: 'Linge Lin lavé', cat: 'Textile', price: 249, desc: 'Parure en lin lavé : housse de couette, drap et deux taies. Plus douce à chaque lavage.', specs: [['Taille', '240 × 220 cm'], ['Matière', '100 % lin français'], ['Coloris', 'Blanc & sable']] },
  plaid: { room: 'chambre', name: 'Plaid Sauge', cat: 'Textile', price: 89, desc: 'Plaid en lin épais, coloris sauge, bords effilés. Posé en travers du lit.', specs: [['Dimensions', '130 × 170 cm'], ['Matière', 'Lin & coton'], ['Lavage', '30 °C']] },
  chevet: { room: 'chambre', name: 'Chevet Galet', cat: 'Rangement', price: 290, desc: 'Table de chevet en chêne aux arêtes arrondies, un tiroir et une niche ouverte.', specs: [['Dimensions', '50 × 40 × 50 cm'], ['Matière', 'Chêne massif'], ['Lot', 'Vendu à l’unité']] },
  lampeChevet: { room: 'chambre', name: 'Lampe Céramique', cat: 'Luminaire', price: 139, desc: 'Lampe à poser au pied en céramique émaillée et abat-jour en lin. Variateur sur le cordon.', specs: [['Hauteur', '48 cm'], ['Pied', 'Céramique émaillée'], ['Abat-jour', 'Lin']] },
  bancLit: { room: 'chambre', name: 'Banc Bouclé', cat: 'Assise', price: 450, desc: 'Banc de bout de lit rembourré en bouclé crème sur piètement en chêne.', specs: [['Dimensions', '140 × 42 × 45 cm'], ['Tissu', 'Bouclé'], ['Pieds', 'Chêne']] },
  armoire: { room: 'chambre', name: 'Armoire Claire', cat: 'Rangement', price: 1650, desc: 'Armoire deux portes en chêne clair, penderie et étagères, poignées en laiton.', specs: [['Dimensions', '160 × 60 × 230 cm'], ['Intérieur', 'Penderie + 5 tablettes'], ['Finition', 'Chêne vernis mat']] },
  tapisChambre: { room: 'chambre', name: 'Tapis Galet', cat: 'Textile', price: 380, desc: 'Tapis tufté épais, coloris taupe, aux bords irréguliers. Doux au réveil.', specs: [['Dimensions', '200 × 290 cm'], ['Matière', 'Laine & viscose'], ['Épaisseur', '2 cm']] },
};

export const fmtPrice = (n) => n.toLocaleString('fr-FR') + ' €';
