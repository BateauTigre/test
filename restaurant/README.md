# Basse Mer

Site de démonstration d'un restaurant de poisson fictif à Nantes, réalisé par Obtura Studio.

**L'idée.** La page suit l'heure du visiteur. Avant 15 h, c'est la marée basse : estran clair, bateau posé, menu du midi. Après 15 h, la mer est montée : nuit, lampe allumée, menu du soir. Le bouton « Midi / Soir » fait monter l'eau sur toute la page et change tout au passage.

**Les polices.** Young Serif pour les titres et le nom, Schibsted Grotesk pour le reste. Les deux sont dans `fonts/` avec leur licence.

**Comment c'est fait.** HTML, CSS et JavaScript simples, sans construction ni bibliothèque. Les horaires et les jours fermés sont dans `js/heure.js`, la marée dans `js/maree.js`, la réservation dans `js/resa.js`, le filtre d'allergènes dans `js/carte.js`. Sans JavaScript, les deux menus s'affichent et la réservation se fait par téléphone.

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
