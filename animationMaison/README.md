# Maison témoin — visite 3D

Visite d'une maison en Three.js, filmée comme un plan-séquence : la porte s'ouvre, puis la caméra traverse
l'entrée, le salon, la cuisine et la chambre. À chaque pièce elle s'arrête : un petit point marque chaque objet,
et un clic fait sortir un trait vers sa fiche (nom, prix, description, ajout à la sélection).

En ligne : https://gabyaillet.github.io/port/animationMaison/

## Fichiers

- `index.html`, `style.css` : la page (polices hébergées dans `assets/fonts`).
- `src/` : le code source. `app.js` est le fichier compilé que la page charge.
  - `house.js` : murs, fenêtres, porte, extérieur, lumières.
  - `furniture.js` : meubles (modèles glTF + meubles construits) et placement des points.
  - `products.js` : fiches produits et prix (fictifs).
  - `tour.js` : trajet de la caméra et arrêts.
  - `materials.js` : matières (parquet, marbre, lin, bouclé…).
  - `main.js` : rendu, post-traitement, interface.
- `assets/models` : meubles glTF (Khronos glTF Sample Assets, CC BY 4.0 / CC0, textures recompressées en WebP).
- `assets/tex` : parquet, herbe (exemples three.js), panorama « Spruit Sunrise » (Poly Haven, CC0).

## Modifier

```bash
npm install
npm run build
```

`npm run serve` lance un petit serveur local. Ajoutez `?debug` à l'adresse pour les outils de test,
ou `?stop=2` pour arriver directement dans une pièce (0 = entrée … 3 = chambre).
