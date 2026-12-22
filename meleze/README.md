# Mélèze, nouveau design

Refonte visuelle du site https://gabyaillet.github.io/Jules-/ (dépôt `Jules-`). Mêmes couleurs, même logo,
mêmes fonctions et **même base de données** (`js/config.js`) : une inscription faite ici est une vraie inscription.
Le mode d'emploi du serveur reste dans le dépôt `Jules-`, dossier `supabase/`.

- Styles : `src/input.css`, puis `npm install` et `npm run build` (→ `dist/styles.css`).
- Pages : `js/views/` (accueil, missions, mon espace, partenaires, mentions légales).
- Accueil : `img/accueil/` contient le ciel, les crêtes détourées et la brume (photo Unsplash 1506905925346, 3840 px).
- Toutes les photos viennent d'Unsplash en haute définition : identifiants et cadrages dans `js/photos.js`.
- Après une modification, changer `VERSION` dans `sw.js`.
