# Clignote, auto-école (site de démonstration)

Entreprise fictive, site fait par Obtura Studio. Fait partie de la série dessinée, voir `../demos-dessin/`.

**L’idée.** Un créneau à faire en vue de dessus (canvas), avec une démonstration automatique. Plus un calcul de prix et un test de code de huit questions.

**Polices.** Overpass (dessinée d’après l’écriture des panneaux routiers américains). Licence SIL OFL, fichiers et licences dans `fonts/`.

**Technique.** HTML, CSS et JavaScript sans bibliothèque ni étape de construction. Aucun appel extérieur, aucun cookie. Les formulaires n’envoient rien.

**Pour un vrai client.** Les prix sont dans `js/formules.js`, les questions dans le JSON de `code.html`. Relire les règles du permis sur service-public.gouv.fr avant de réutiliser. Il faut aussi : brancher le formulaire, remplacer les mentions légales et la confidentialité, retirer la mention « Site de démonstration » et la balise `noindex`, et suivre les règles de mise en ligne d’Obtura Studio.
