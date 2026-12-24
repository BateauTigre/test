# Orpin, bagues sur mesure à Nantes

Site de démonstration, entreprise fictive. Réalisé par Obtura Studio.

## L'idée

L'orpin est une plante grasse qui pousse dans les fentes du granit. Le site pose donc une bague sur une pierre grise et laisse le visiteur déplacer la lampe : souris, doigt, ou téléphone qu'on incline. La même bague se modifie ensuite dans `creer.html` (anneau, métal, pierre, serti, taille, gravure), avec un prix détaillé, puis part avec la demande de rendez-vous.

La 3D est écrite en WebGL2 sans bibliothèque : environ 50 Ko de code au lieu de 700 Ko. Sans WebGL, des images fixes prennent le relais et tout reste utilisable.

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
- Formes d'anneau et tailles de pierre : `js/geometrie.js`. Couleurs des métaux et des pierres : `js/bague.js`.
- Les trois photos d'atelier, à remplacer par celles de l'atelier.
- La zone « Ici, les vrais avis de vos clients ».
- L'envoi du rendez-vous (`js/rendez-vous.js`) : aujourd'hui rien ne part.
- Faire relire par l'artisan le tableau des pierres et le texte sur les poinçons.
- Retirer la mention de démonstration et la balise `noindex`, et changer l'adresse de `og:image`.
