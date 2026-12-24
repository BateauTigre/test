# Garage Culbuteur, garage auto (site de démonstration)

Entreprise fictive, site fait par Obtura Studio. Fait partie de la série dessinée, voir `../demos-dessin/`.

**L’idée.** Une voiture de profil avec neuf zones. Une zone ouvre ses symptômes, un symptôme coché remplit l’ordre de réparation avec prix et durée.

**Polices.** Saira Condensed (titres), Libre Franklin (texte). Licence SIL OFL, fichiers et licences dans `fonts/`.

**Technique.** HTML, CSS et JavaScript sans bibliothèque ni étape de construction. Aucun appel extérieur, aucun cookie. Les formulaires n’envoient rien.

**Pour un vrai client.** Les symptômes, prix et durées sont dans les cases à cocher de `index.html` (`data-op`, `data-min`, `data-max`, `data-t`). Il faut aussi : brancher le formulaire, remplacer les mentions légales et la confidentialité, retirer la mention « Site de démonstration » et la balise `noindex`, et suivre les règles de mise en ligne d’Obtura Studio.
