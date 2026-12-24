# Fromagerie Talon, fromagerie (site de démonstration)

Entreprise fictive, site fait par Obtura Studio. Fait partie de la série dessinée, voir `../demos-dessin/`.

**L’idée.** On fait tourner un couteau sur un fromage, la balance donne le poids et le prix. Une page compose un plateau selon le nombre de personnes.

**Polices.** Sansita (titres), Red Hat Text (texte). Licence SIL OFL, fichiers et licences dans `fonts/`.

**Technique.** HTML, CSS et JavaScript sans bibliothèque ni étape de construction. Aucun appel extérieur, aucun cookie. Les formulaires n’envoient rien.

**Pour un vrai client.** Les fromages, poids et prix au kilo sont dans le JSON de `index.html` et de `plateaux.html`. Il faut aussi : brancher le formulaire, remplacer les mentions légales et la confidentialité, retirer la mention « Site de démonstration » et la balise `noindex`, et suivre les règles de mise en ligne d’Obtura Studio.
