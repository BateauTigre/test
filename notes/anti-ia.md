# Ne plus faire « site IA » : bilan et règles

Écrit après ta remarque sur le café : « les textes toujours écrits dans la même typo, la même taille, ça fait beaucoup trop IA ».

## 1. Ce que je refais à chaque fois (audit de mes propres sites dans `port/`)

J'ai relu le CSS et le HTML de cafe, cafe-3d, patisserie, cookies, client, skills, testthrea, voyage et lounge. C'est toujours la même recette, seule la couleur change :

| Tic | Où je l'ai mis |
|---|---|
| Une serif « de luxe » gratuite et connue pour les titres (Playfair, Instrument Serif, Cormorant), avec Inter Tight pour le texte | cafe, cafe-3d, client, skills, testthrea, voyage, cookies |
| Une petite étiquette en police mono, en majuscules et très espacée (.14 à .2em), au-dessus de chaque titre | cafe (8 fois), patisserie (13), skills (10), voyage (16), testthrea (6) |
| Des numéros de section « (01) — Le grain », « (02) — … » | cafe, patisserie, skills, testthrea |
| Un mot du titre mis en couleur d'accent (`<em>`) | cafe (5), skills (11), testthrea (5) |
| Des boutons en pilule | cafe, patisserie, skills, voyage |
| Chaque page bâtie pareil : étiquette, titre énorme sur 2 lignes, petit paragraphe, pilule | café : 4 fois de suite, au même endroit, à la même taille |
| Les mêmes accessoires : indication « Défiler » avec un trait qui descend, bandeau qui défile, compteurs 12/48/86, curseur magnétique, rideau arrondi, mot géant en pied de page | cafe, patisserie, voyage… |
| Le même mouvement partout : chaque ligne monte de sous un masque | tous |
| Les textes inventés au même ton : « Le café, réinventé. », « sans raccourci », la tournure en trois temps | tous |

Résultat : **une seule voix typographique, une seule taille de titre, un seul gabarit de section**. Rien n'est faux, mais tout est « moyen », et c'est justement ce qui fait IA.

## 2. Ce que les autres repèrent comme signes d'un site IA

Ce sont des articles d'agences, pas des études ; un seul signe ne prouve rien, c'est le cumul qui trahit.

- Toujours les mêmes polices à la mode : Inter, Geist, Instrument Serif/Sans, Space Grotesk, General Sans.
- Un titre en sans gras avec **un mot en serif italique colorée** : le raccourci actuel pour faire « premium ».
- **La petite étiquette au-dessus du titre** (le « kicker ») ; l'outil *impeccable* va jusqu'à l'interdire.
- **Les numéros 01 / 02 / 03** quand l'ordre n'apporte rien.
- **La police mono déguisée en « technique »** alors qu'il n'y a ni code ni chiffres.
- Tout en arrondi (pilules partout), texte en dégradé, verre flouté décoratif, halos colorés.
- Des grilles de cartes identiques (icône, titre, texte) et le gabarit « gros chiffre + petit libellé ».
- **Le même fondu ou la même montée sur chaque section**, au lieu d'un seul moment marquant.
- Les tirets cadratins et les formules creuses dans les textes.
- Cause : le modèle reproduit la moyenne de ce qu'il a vu, donc il converge vers les mêmes choix.

## 3. Ce que font les vrais studios (vérifié sur leurs sites)

| Studio | Polices |
|---|---|
| Obys | une police maison (« Obys ») |
| Locomotive | une police maison (« LocomotiveNew ») et Helvetica Now Display |
| Unseen | Saol Display (serif dessinée, avec son italique) et Neue Montreal |
| Cuberto | Suisse Intl |
| Trionn | Familjen Grotesk, Neue Montreal et PP Editorial |
| basement | Geist et Geist Mono, mais leur univers est vraiment « code » ; ce n'est pas un costume |

Ce qui les distingue :
- **La police est choisie pour la marque**, souvent dessinée ou achetée, jamais « la serif élégante par défaut ».
- **De vrais écarts d'échelle** : un mot immense (20–40 % de l'écran) à côté d'un texte courant normal, plutôt que des titres tous au même gros calibre.
- **Chaque section a sa propre mise en page** : texte coupé par l'image, colonne étroite, une seule phrase plein écran, légende minuscule près du sujet…
- **Un seul geste fort par page**, pas dix effets.

## 3 bis. Ce que m'apprennent les galeries (A1 Gallery, Minimal Gallery, Httpster)

**Ce que sont ces sites.** A1 Gallery classe des centaines de sites choisis à la main par type, secteur, style, couleur, police et outil, avec des captures pleine page et des statistiques. Lapa Ninja et Land-book font la même chose, mais leur mur anti-robot m'a bloqué ; je ne l'ai pas contourné. J'ai étudié en image 23 sites (cafés, gastronomie, hôtels, studios) et relevé les fiches de 92 sites (styles et polices). Le tableau des 92 fiches est dans `a1-92-sites.tsv`, à côté de ce fichier. Les captures des sites étudiés ne sont pas versionnées : ce sont des images de sites tiers.

**Les chiffres d'A1** (sur environ 1 000 sites) :
- Styles les plus fréquents : animé (515), gros caractères (428), vidéo (423), minimal (422), photo (397), typographique (382), serif (355).
- Polices les plus utilisées : Inter (304), Geist (102), Geist Mono (81), Neue Montreal (78), Suisse (51). Inter est donc partout ; c'est justement pour ça qu'elle ne distingue rien.
- Sur mes 92 fiches, la police la plus citée est… Arial (8 fois) : des sites primés l'emploient franchement, en très gros ou en très petit. Ce qui compte, c'est l'usage, pas la rareté.
- Les paires reviennent rarement à l'identique. Les serif employées sont dessinées et ont du caractère : Reckless, Editorial Old, Signifier, GT Super, Domaine Display, Moret, Caslon Ionic, Right Serif.

**Ce que font les bons sites de nourriture et de boisson** (Anècdota, Chambres d'Amis, Honey Department, Hungry Tiger, Saba, Monte, Minifundi, Coffee Collective, Impasto, Lorünser, Ostermoor, Raazi…) :

1. **Le nom de la marque est l'image** : écrit d'un bord à l'autre de l'écran (ANÈCDOTA, CHAMBRES d'AMIS, OSTERMOOR, LORÜNSER, MEAT). Ce n'est pas un slogan en gros ; c'est le nom.
2. **La police a une personnalité liée au produit** : la serif irrégulière d'Anècdota évoque la terre et l'huile, la slab épaisse de Honey Department un emballage rétro, le gras arrondi de Hungry Tiger une épice. Jamais une serif « luxe » neutre.
3. **L'échelle est extrême** : un mot géant, puis un texte courant petit (11–14 px) et dense, sans tailles intermédiaires partout.
4. **Une seule encre** : Anècdota est entièrement en rouge sur crème, titres comme texte. Les couleurs viennent de l'emballage ou du produit (le jaune du miel, l'orange de la sauce).
5. **Le produit ou la vraie photo occupe la place**, le texte est rare. Pas de décor abstrait.
6. **Une mise en page différente à chaque section** : texte qui passe sur l'image (Impasto), deux colonnes avec deux échelles (Six N. Five : DIGITAL petit, PHYSICAL grand), lignes décalées (Hillbrook), infos pratiques dans un tableau fin à filets (Monte : horaires, adresse, téléphone).
7. **Peu de boutons** : des liens soulignés (« Book your table »), un bouton rectangulaire quand il faut vendre (Honey Department). Pas de pilules partout.
8. **Des textes concrets, à la première personne** : « Nous sommes Jordi et Carla… » (Anècdota), « Honey but thicker. Squeezed for daily use. », « From baking bread to breaking bread. »
9. **Des détails « imprimés »** : filets fins, bandeau d'annonce en haut, étiquettes produit, fiches techniques (notes, origine) en tableau.

**Pour le café, ça veut dire** : le nom « Mouture » écrit en très grand comme un vrai logo ; une police qui sente le sac de jute ou le tampon de torréfaction ; une seule encre (brun torréfié sur papier kraft, par exemple) ; les fiches café présentées comme des étiquettes (origine, altitude, process, notes) dans un tableau à filets ; et des phrases de torréfacteur, pas des slogans.

## 4. Mes règles à partir de maintenant

**Typographie**
1. Je choisis la police **pour ce sujet précis**, en le disant en une phrase (pour un torréfacteur : l'étiquette d'un sac en toile, un tampon de caisse, une enseigne peinte, une affiche de brûlerie des années 30…). Playfair, Instrument Serif, Cormorant, Inter, Inter Tight, Geist, Space Grotesk et JetBrains Mono sont exclues par défaut.
2. Les titres **ne sont pas tous à la même taille**. Au moins trois niveaux nettement différents sur la page, et chaque section a son propre rapport d'échelle : un mot géant à un endroit, une phrase calme à un autre.
3. Pas de mono, sauf pour du vrai chiffre (prix, horaires, températures).
4. Plus d'étiquette au-dessus des titres, plus de « (01) — … », plus de mot isolé coloré par réflexe.
5. Au plus deux familles, et chacune a un rôle qu'elle seule tient.
6. Écart d'échelle franc : un très grand (souvent le nom de la marque, d'un bord à l'autre), puis un texte courant petit et dense. Pas une échelle de titres moyens répétée.
7. Une seule encre quand c'est possible, prise sur le produit ou son emballage.

**Mise en page**
8. Jamais deux sections de suite avec le même gabarit. Avant de coder, je dessine la page section par section avec une composition différente pour chacune.
9. Le texte peut chevaucher, encadrer ou suivre le sujet ; pas toujours « colonne à gauche, sujet à droite ».
10. Pilules seulement si la marque le justifie, sinon un lien souligné ou un bouton à angles droits.

**Mouvement**
11. Un geste marquant par page (le produit qui défile, par exemple) ; le reste reste calme. Pas la même montée de lignes sur chaque titre.
12. Je retire les accessoires automatiques (« Défiler », bandeau défilant, compteurs, curseur magnétique) sauf s'ils servent ce site-là.

**Textes**
13. Phrases concrètes et propres au lieu, sans slogan creux (« réinventé », « sans compromis », « l'art de… »), sans tirets cadratins en décoration.

**Vérification avant de te montrer**
14. Je compare la capture à mes sites précédents. Si on pourrait échanger le logo avec un autre de mes projets sans que ça se voie, je recommence.
15. Je compte : nombre de polices, de tailles de titre distinctes, d'étiquettes, de pilules, d'`<em>` colorés. Le but n'est pas « zéro partout », mais que chaque élément soit un choix.

## 5. Ce que ça change pour le café

- Une autre police, trouvée dans l'univers de la brûlerie (étiquette, tampon, enseigne), et non une serif de luxe générique.
- Les quatre pages du récit composées différemment : un mot énorme qui passe derrière la tasse, une phrase courte posée près du grain, une colonne étroite façon notice, et une fin en très grand.
- Plus de numéros, plus de petites étiquettes mono, plus de pilules partout.

## Sources

- [Signs of AI slop in design: 21 patterns](https://www.paralect.com/blog/signs-of-ai-slop-in-design)
- [20 Signs a Website Was Made by AI (SCALR)](https://scalr.sg/blog/20-signs-a-website-was-made-by-ai/)
- [AI Slop Web Design guide (925 Studios)](https://www.925studios.co/blog/ai-slop-web-design-guide)
- [How to Keep Your Website From Looking Like Every Other Vibe Coded Website](https://codemyspec.com/blog/vibe-coded-websites-look-the-same)
- [Why every AI-built website looks the same (DEV)](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p)
- [A1 Gallery](https://www.a1.gallery) : fiches, polices et captures de 92 sites
- [Minimal Gallery](https://minimal.gallery) et [Httpster](https://httpster.net)
- [impeccable, règles « craft-floor » et « typeset » (pbakaus/impeccable sur GitHub)](https://github.com/pbakaus/impeccable)
- Les sites d'Obys, Locomotive, Unseen, Cuberto, Trionn et basement, dont j'ai lu le code (polices chargées).
