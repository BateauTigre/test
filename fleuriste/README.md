# Trois Bottes, fleuriste (site de démonstration)

Entreprise fictive, site fait par Obtura Studio. Fait partie de la série dessinée, voir `../demos-dessin/`.

**L’idée.** Le visiteur compose un bouquet dans le vase : chaque fleur touchée s’ajoute, le prix se met à jour. L’étal suit le mois en cours.

**Polices.** Caprasimo (titres), Figtree (texte). Licence SIL OFL, fichiers et licences dans `fonts/`.

**Technique.** HTML, CSS et JavaScript sans bibliothèque ni étape de construction. Aucun appel extérieur, aucun cookie. Les formulaires n’envoient rien.

**Pour un vrai client.** Les fleurs, prix et mois sont dans la liste en JSON à la fin de `index.html` ; chaque fleur est un `<symbol>` SVG. Il faut aussi : brancher le formulaire, remplacer les mentions légales et la confidentialité, retirer la mention « Site de démonstration » et la balise `noindex`, et suivre les règles de mise en ligne d’Obtura Studio.
