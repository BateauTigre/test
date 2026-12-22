/** Mélèze — configuration Tailwind. Les couleurs pointent vers les variables de src/input.css (thèmes clair et sombre). */
const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './js/**/*.js'],
  theme: {
    extend: {
      colors: {
        // Jetons sémantiques (suivent le thème)
        surface: v('surface'), // fond de page (blanc)
        card: v('card'), // cartes
        sunk: v('sunk'), // gris neutre très clair (champs, encadrés)
        ink: v('ink'), // texte principal (quasi noir)
        muted: v('muted'), // texte secondaire (gris)
        line: v('line'), // bordures
        brand: v('brand'), // boutons principaux (vert Mélèze)
        'brand-hover': v('brand-hover'), // survol / appui des boutons verts
        'on-brand': v('on-brand'),
        'brand-ink': v('brand-ink'), // vert lisible en texte (liens, accents)
        accent: v('accent'), // l'accent unique
        ok: v('ok'),
        danger: v('danger'),

        // Couleurs fixes, quel que soit le thème
        forest: '#178350', // vert Mélèze : l'unique accent (4,8:1 sur blanc, blanc dessus 4,8:1)
        'forest-dark': '#126B41', // survol / appui (6,5:1 sur blanc)
        night: '#0F1412', // quasi noir
      },
      fontFamily: {
        // Polices auto-hébergées (fonts/), repli système.
        logo: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'], // le logo seulement
        display: ['"Inter Tight"', 'system-ui', 'sans-serif'],
        sans: ['"Inter Tight"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      maxWidth: { app: '118rem' },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
};
