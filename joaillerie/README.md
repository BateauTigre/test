# Orpin, bagues sur mesure à Nantes

Site de démonstration, entreprise fictive. Réalisé par Obtura Studio.

## L'idée

Un film en macro, joué par le défilement. Il s'ouvre à l'intérieur d'une tourmaline, où « Orpin » se lit à travers les facettes. On sort par la table de la pierre, on longe l'anneau, on passe dedans pour y graver son mot en direct, puis la pierre change cinq fois de matière et colore toute la page. L'orpin est une plante grasse des fentes de granit : la bague est donc posée sur une vraie roche en relief, avec la plante qui y pousse.

La lampe suit la souris, le doigt ou l'inclinaison du téléphone (demandée seulement après un appui). La même scène sert partout : `creer.html` (anneau, métal, pierre, serti, taille, gravure, prix détaillé, état dans l'adresse), `les-pieces.html`, `l-atelier.html`, `rendez-vous.html`.

## Comment c'est fait

WebGL2 sans bibliothèque.

- `js/film.js` : le moteur (matières, réfraction, reflets projetés, flou de profondeur, éclats). `js/decor.js` : roche et plantes. `js/geometrie.js` : anneaux, tailles de pierre, sertis.
- `js/prises.js` : les positions de caméra de l'accueil, une ligne par plan. `js/accueil.js` les relie au défilement.
- `js/etat.js` : choix, prix, délais, adresse de la page. `js/outils.js` : horaires, jours fériés, lampe.
- La finesse de l'image baisse seule si l'appareil peine. Le calcul s'arrête hors écran.
- Mouvement réduit, pas de WebGL ou pas de JavaScript : des images fixes (`img/f-*.webp`), sorties du même moteur, prennent la place. Elles sont à refaire si on change les prises de vue ou les matières.

## Polices

Federo pour les titres : ses pleins et déliés rappellent une lettre gravée. Commissioner pour le texte, les prix et les formulaires.

## Sites regardés

Les trois premiers viennent de la liste de départ, les autres sont des bijoutiers ajoutés en plus.

- **Indigo** : garder un geste unique dès l'ouverture. Éviter la page noire où il faut cliquer pour entrer.
- **Otto** : garder un seul objet, beaucoup de vide. Éviter les textes trop petits.
- **Pragen** : garder les noms répartis autour d'un objet. Éviter de laisser deviner ce qui se clique.
- **Repossi** (repossi.com) : garder les bagues montrées à des tailles différentes sur un fond pâle. Éviter le bandeau de cookies qui couvre la page.
- **Mociun** (mociun.com) : garder le bijou posé dans un vrai décor, avec de la couleur. Éviter le nom de la marque coupé en bas de l'image.
- **Charlotte Chesnais** (charlottechesnais.com) : garder un logo tiré de la forme des bijoux. Éviter le texte noir posé sur une photo sombre.
- **Catbird** (catbirdnyc.com) : garder les dates limites de commande écrites clairement. Éviter quatre bandeaux empilés avant le premier bijou.

## À changer pour un vrai client

- Nom, adresse, téléphone, e-mail, horaires (pages HTML et `js/outils.js`), mentions légales.
- Tarifs et délais : `js/etat.js`. Ce sont des prix d'exemple. Les prix écrits dans `les-pieces.html` et `index.html` sont à reprendre aussi.
- Formes d'anneau et tailles de pierre : `js/geometrie.js`. Couleurs des métaux et des pierres : `js/film.js`.
- Les deux photos de `l-atelier.html`, à remplacer par celles de l'atelier.
- La zone « Ici, les vrais avis de vos clients ».
- L'envoi du rendez-vous (`js/rendez-vous.js`) : aujourd'hui rien ne part.
- Faire relire par l'artisan le tableau des pierres et le texte sur les poinçons.
- Retirer la mention de démonstration et la balise `noindex`, et changer l'adresse de `og:image`.
