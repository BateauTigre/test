# Gros Bac

Site de démonstration d'un club d'escalade associatif inventé, à Nantes.

## L'idée

La page d'accueil est un vrai mur en 3D de 21 mètres, et c'est le visiteur qui grimpe. On part au pied des lettres GROS BAC, on passe dans le dévers, on contourne l'arête, on regarde en bas, on attrape le dernier bac, puis on redescend au tapis. Les textes sont vissés au mur sur des panneaux. Chaque prise passée prend la magnésie, et on peut toucher toutes les autres.

Planning, tarifs, club et essai ont chacun leur pan de mur, leur couleur et leur angle. On passe d'une page à l'autre dans un nuage de magnésie. Si les animations sont coupées, si l'appareil est trop lent ou si JavaScript manque, les mêmes vues s'affichent en images fixes.

L'outil du site est le planning : âge, niveau, jour. La séance choisie passe dans l'adresse vers le formulaire d'essai, qui propose les vraies prochaines dates, hors vacances et jours fériés.

## Polices et couleurs

Bagel Fat One pour les titres, ronde comme une prise. Lexend pour le texte. Mur jaune, violet, rouge orangé, vert, blanc de craie, encre violette.

## Sites regardés

| Site | À garder | À éviter |
| --- | --- | --- |
| Otto | un seul objet éclairé comme au studio, en grand | le noir et blanc froid |
| Topas | le nom géant traité comme un objet, les grands aplats | l'écran de chargement et le bandeau qui défile |
| The Climbing Hangar | les découpes de travers, comme des volumes | les avis à étoiles |
| VauxWall | les horaires en grille de couleur | trois cartes identiques |
| Arkose | l'offre de première visite visible tout de suite | la photo sombre derrière le titre |
| Boulder Planet | des lettres en forme de prises | les zones vides pendant le défilement |
| Xnrgy | la réservation toujours à portée | les petits textes en chasse fixe |
| Phive | le jaune comme couleur de marque | le mur de cookies |

## Où changer quoi

- Trajet de la caméra de l'accueil : `LARGE`, `HAUT` et `VERS` dans `js/accueil.js`.
- Couleurs et mots géants des autres pages : `PAGES` dans `js/pan.js`. Un nouveau mot demande de recalculer ses lettres dans `3d/`.
- Pour garder la 3D même sur un appareil très lent (démonstration, tests) : ajouter `?3d=1` à l’adresse de l’accueil.
- Après un changement de scène, refaire les images `img/vue-*.webp`.

## Pour un vrai client

- Nom, adresse, téléphone, mail, horaires, tarifs : dans chaque page HTML, avec les séances répétées dans `js/commun.js`.
- Vacances scolaires et jours fériés : `js/commun.js`, à refaire chaque été.
- Règles de réduction : `js/tarifs.js` et le texte de `tarifs.html`.
- Le formulaire d'essai n'envoie rien : brancher un service d'envoi et revoir la page Confidentialité.
- Les deux photos : `img/grimpeur-dos.webp` (600 × 800) et `img/mur-volumes.webp` (970 × 646), à remplacer par des photos du club.
- La zone d'avis de l'accueil, les mentions légales, les liens `og:image`, et la balise `noindex` à retirer.
- Faire relire les règles de sécurité et la partie santé par le club et sa fédération.
