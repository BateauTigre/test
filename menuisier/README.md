# Atelier Tenon

Site de démonstration d'Obtura Studio pour un menuisier fictif à Nantes. HTML, CSS et JavaScript simples, sans étape de construction : ouvrir `index.html` derrière n'importe quel serveur de fichiers.

## L'idée

Un plateau de tournage, une console en chêne et son nom en lettres géantes. Le défilement démonte la console, la fait éclater, puis les planches se remontent en table, en banc et en bibliothèque, chacune avec son prix. Le même meuble passe ensuite dans les cinq bois. Le devis reprend la scène : le meuble se reconstruit pendant qu'on règle ses mesures. D'une page à l'autre, une planche pousse la nouvelle page.

Sans WebGL, sans JavaScript ou avec les animations réduites, l'accueil montre une image fixe par étape (`img/plan-*`) et le devis garde son dessin coté.

Polices : **Rokkitt** (titres, très grasse ou très fine) et **Golos Text** (texte).

## Sites regardés

- **Woodwrights** : gardé, le meuble plein cadre dès l'arrivée. Évité, les beiges et les listes 01, 02, 03.
- **OTTO** : gardé, un seul objet mis en scène au défilement. Évité, le texte gris pâle qui se lit mal.
- **Indigo** : gardé, une couleur qui remplit tout l'écran. Évité, l'entrée à cliquer avant de voir quoi que ce soit.
- **Prägen Hätlen** : gardé, l'objet dessiné au trait. Évité, les informations minuscules autour.
- **Ekomia** : gardé, l'invitation à configurer son meuble. Évité, la suite de blocs photo, titre, bouton.
- **Benchmark** : gardé, les vrais gros plans de meubles. Évité, l'ouverture sur une forêt, où l'on ne voit pas le métier.
- **Philip Morley** : gardé, un meuble ouvert qui montre comment il marche. Évité, la page qui s'arrête à une photo et un mail.
- **Galvin Brothers** : gardé, l'étiquette jaune vif (ici, le mètre pliant). Évité, le menu de huit rubriques.
- **Another Country** : gardé, le tabouret annoté à la main. Évité, le texte blanc posé sur une photo claire.

## Pour un vrai client

- Nom, adresse, téléphone, mail, horaires : dans chaque page `.html` (en-tête, pied, `l-atelier.html`) et les horaires d'ouverture dans `js/site.js`.
- Prix, essences, taux horaire, limites de mesures : tout en haut de `js/calcul.js`.
- Réalisations : remplacer `img/biblio-*`, `img/table-*`, `img/placard-*` par ses photos (`-l` en paysage, `-p` en portrait, `-detail`), et les textes des pages `projet-….html`.
- Photos d'atelier : `img/photo-*`.
- Formulaire : `js/devis.js` n'envoie rien. Brancher un envoi réel, puis réécrire `confidentialite.html`.
- Avis : remplir la feuille vide de l'accueil avec de vrais avis.
- Mentions légales de l'entreprise, retirer « Site de démonstration » et la balise `noindex`.
- 3D : la console est dans `data/`, les autres meubles se calculent dans `js/meubles.js`, les cadrages de l'accueil sont en haut de `js/film.js`, la lumière et les bois dans `js/moteur.js`. Après un changement de cadrage, refaire les images `img/plan-*`.
