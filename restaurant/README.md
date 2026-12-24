# Basse Mer

Site de démonstration d'un restaurant de poisson fictif à Nantes, réalisé par Obtura Studio.

**L'idée.** On plonge. L'accueil s'ouvre à fleur d'eau, avec « BASSE » au-dessus de la surface et « MER » dessous. En défilant, on passe sous l'eau : le menu du moment, les espèces de saison, puis le fond où l'on réserve à la lueur d'une lampe. On remonte ensuite à quai pour les horaires.

**L'heure compte.** Avant 15 h, soleil haut et eau verte. Après, nuit bleue et lanterne. Le bouton « Midi / Soir » fait courir le soleil et monter la marée dans la même scène, et change le menu au passage.

**La saison.** L'accueil ouvre sur le mois en cours. Les espèces du moment sont pleines, les autres en contour, avec le mois où elles reviennent.

**Les polices.** Young Serif pour les titres et le nom, Schibsted Grotesk pour le reste. Les deux sont dans `fonts/` avec leur licence.

**Comment c'est fait.** HTML, CSS et JavaScript simples, sans construction ni bibliothèque.

- `js/mer.js` : la mer (WebGL 2). Une seule boucle, en pause quand l'onglet est caché. La finesse s'adapte à l'appareil.
- `js/service.js` : le bouton Midi / Soir. `js/saison.js` : les mois. `js/heure.js` : horaires et jours fermés.
- `js/resa.js` : la réservation. `js/carte.js` : le filtre d'allergènes.
- Les images `img/a-*.webp` montrent la même scène avant que la mer ne s'anime, ou si elle ne peut pas.
- Mouvement réduit : la mer est dessinée, mais immobile. Sans JavaScript, tout se lit et la réservation se fait par téléphone.
- D'une page à l'autre, une vague recouvre l'écran (Chrome, Edge et Safari récents ; ailleurs, le lien s'ouvre normalement).

## Inspirations

- Baan Tepa : garder la réservation toujours visible, éviter les textes trop petits.
- Impasto : garder les mains au travail, éviter la longue introduction noire.
- Tòpas : garder l'heure du prochain service en grand, éviter l'écran de chargement et le texte défilant.
- Agrumea : garder un seul objet mis en scène, éviter les informations cachées.
- Clamato : garder les poissons gravés et la carte en simple liste, éviter de copier ses gravures (les nôtres sont redessinées).
- Parsons London : garder la photo d'huîtres franche, éviter les petits dessins dispersés.
- Saint Peter : garder la sobriété et les horaires clairs, éviter le même bouton répété partout.

## Pour un vrai client

- Nom, adresse, téléphone, mail et mentions légales (en-tête, pied de page, `mentions-legales.html`).
- Horaires et fermetures dans `js/heure.js`, et le tableau des horaires dans `index.html` et `reserver.html`.
- Plats, prix, vins et allergènes, à faire valider par la cuisine.
- Photos de la vraie salle, de l'équipe et des plats à la place des photos libres.
- Le formulaire, à relier à l'outil de réservation du restaurant.
- Les étiquettes d'avis, à remplir avec de vrais avis datés, et la phrase « Site de démonstration » à retirer.
- La balise `noindex`, à enlever le jour de la mise en ligne.
