# Mèche Courte, salon de coiffure (site de démonstration)

**L'idée.** Les cheveux sont le site. Une chevelure immense cache le nom ; on l'écarte au doigt ou à la souris. Au défilement, de vrais ciseaux la coupent, puis la même chevelure porte les prix par longueur, change de couleur, se tresse, se boucle, se lisse et s'attache en rideau. Sur le rendez-vous, elle est sur la tête d'une cliente de dos et suit chaque choix. D'une page à l'autre, une mèche balaie l'écran.

**Comment c'est fait.** Un moteur 3D écrit pour ce site, sans bibliothèque ni modèle téléchargé : `js/moteur.js` (cheveux, lumière, coupe), `js/poses.js` (coiffures), `js/decor.js` (cadrages et éclairages), `js/mailles.js` (ciseaux, chouchous, tête et cape). Sans carte graphique, sur un appareil trop lent, en mouvement réduit ou sans JavaScript, des images fixes du même moteur prennent la place.

**Polices.** Shrikhand pour les titres courts (une enseigne peinte de coiffeur des années 70), Sofia Sans pour le texte, Sofia Sans Condensed pour les prix, les horaires et les listes. **Couleurs** : rose peignoir, aubergine, cuivre du henné.

**Outil.** Longueur, envie et temps disponible donnent une prestation, un prix et une durée. Si le temps manque, il le dit et propose de faire en deux fois. Les prix ne dépendent que de la longueur, jamais du genre.

## Sites regardés
- Gielly Green : on retient les aplats profonds d'une seule couleur ; on évite la fenêtre d'inscription qui coupe la visite.
- Studio Namma : on retient les mots immenses à côté d'un texte normal ; on évite la police mono partout.
- Bar Tòpas : on retient les bandes de couleur franches et l'horaire du jour toujours visible ; on évite l'écran de chargement.
- Hershesons : on retient la matière des cheveux en très gros plan ; on évite la boutique qui cache la prise de rendez-vous.
- Fox & Jane : on retient le bouton de réservation impossible à rater ; on évite le texte blanc posé sur des photos chargées.
- Bleach London : on retient la couleur montrée comme une matière ; on évite l'intro obligatoire.

## Pour un vrai client
- Prix, durées et horaires : `js/tarifs.js`, puis les mêmes chiffres dans `tarifs.html`, `index.html` et `le-salon.html`.
- Téléphone, adresse et mail : en-tête et pied de page de chaque page. Retirer les mentions de démonstration et le `noindex`.
- Photos : celles du salon à la place de celles de `img/`. Remplacer la zone vide des avis par de vrais avis datés et sourcés.
- Envoi du formulaire : `js/outil.js` (fonction « submit »), ou un lien vers le logiciel de réservation du salon. Les créneaux affichés sont inventés.
- Mentions légales et confidentialité : à refaire au nom du salon (SIREN, médiateur, durée de conservation des données).
