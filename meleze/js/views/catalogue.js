/* ==========================================================================
   Vue : Catalogue des missions (filtres Type + Saison)
   Une mission par rangée : grande photo, titre, l'essentiel (durée, lieu,
   quand), le cadeau en échange sur un ticket, « Je participe ». Le reste est
   replié dans « Plus d’infos ». « Je participe » inscrit le touriste (compte
   anonyme créé à ce moment-là, jamais avant).
   ========================================================================== */
window.Meleze = window.Meleze || {};
Meleze.views = Meleze.views || {};

Meleze.views.catalogue = (function () {
  'use strict';
  const { esc, icon, photo, missionDuration, date, typeOf, seasonLabel, toast, spinner, notice, soon } = Meleze.ui;
  const store = Meleze.store;

  /** Conteneur commun : même largeur et mêmes marges que les autres pages. */
  const WRAP = 'mx-auto max-w-app px-5 sm:px-8 lg:px-12';

  // Filtres conservés pendant la navigation (pas besoin de les persister)
  const filters = { season: 'all', type: 'all' };
  let joining = null; // mission en cours d'inscription (un seul envoi à la fois)

  function chip(group, value, label, active) {
    return '<button type="button" class="chip" data-action="filter" data-group="' + group + '" data-value="' + esc(value) + '" aria-pressed="' + active + '">' + label + '</button>';
  }

  /** Liste de définitions : libellé discret, valeur. */
  function facts(rows, cls) {
    return '<dl class="facts ' + (cls || '') + '">' + rows.filter(Boolean).map((r) => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join('') + '</dl>';
  }

  /** Libellé du bouton quand le touriste participe déjà (lien vers « Mon espace »). */
  const ACTIVE_LABEL = {
    inscrite: 'Inscrit·e : prendre la photo',
    validee: 'Mission validée : voir mon bon',
  };

  /** « Nouveau » pendant deux semaines après la publication. */
  const isNew = (m) => {
    const t = Date.parse(m.createdAt || '');
    return !isNaN(t) && Date.now() - t < 14 * 24 * 3600 * 1000;
  };

  function card(m, focusId) {
    const p = store.participationFor(m.id);
    const named = '<span class="sr-only"> : ' + esc(m.title) + '</span>';
    let cta;
    if (p) {
      cta = '<a href="#/wallet" class="btn-secondary w-full sm:w-auto">' + (ACTIVE_LABEL[p.status] || ACTIVE_LABEL.inscrite) + named + '</a>';
    } else if (joining === m.id) {
      cta = '<button type="button" class="btn-primary w-full sm:w-auto" data-action="join" data-id="' + esc(m.id) + '" disabled aria-busy="true">' + spinner('h-5 w-5') + 'Inscription…' + named + '</button>';
    } else {
      cta = '<button type="button" class="btn-primary w-full sm:w-auto" data-action="join" data-id="' + esc(m.id) + '"' + (joining ? ' disabled' : '') + '>Je participe' + named + '</button>';
    }

    return '<li id="mission-' + esc(m.id) + '" class="mrow">' +
      '<div class="ph mrow-ph">' + photo(m, { sizes: '(min-width:1024px) 40vw, 100vw' }) +
        (isNew(m) ? '<span class="tag absolute left-4 top-4 bg-white">Nouveau</span>' : '') +
      '</div>' +
      '<div class="mrow-body">' +
        '<p class="text-lg text-muted">' + esc(typeOf(m.type).label) + '</p>' +
        '<h2 class="mrow-title">' + esc(m.title) + '</h2>' +
        '<p class="mt-5 max-w-[56ch] text-lg text-muted">' + esc(m.description) + '</p>' +
        facts([
          ['Durée', esc(missionDuration(m) || 'Variable')],
          m.location ? ['Où', esc(m.location)] : null,
          m.schedule ? ['Quand', esc(m.schedule)] : null,
        ], 'facts-3 mt-8') +
        '<div class="gift">' +
          '<span class="gift-ic" aria-hidden="true">' + icon('gift', 'h-7 w-7') + '</span>' +
          '<div class="gift-tx"><p class="text-base opacity-85">En échange, offert par ' + esc(m.reward.partner) + '</p>' +
          '<p class="mt-1 text-[1.25rem] font-semibold leading-[1.2] tracking-[-0.02em] sm:text-[1.5rem]">' + esc(m.reward.title) + '</p></div>' +
        '</div>' +
        '<div class="mt-7">' + cta + '</div>' +
        '<details class="acc acc-s mt-5"' + (focusId === m.id ? ' open' : '') + '>' +
          '<summary>Plus d’infos<span class="acc-icon">' + icon('plus', 'h-5 w-5') + '</span></summary>' +
          facts([
            m.photoHint ? ['Photo à prendre', esc(m.photoHint)] : null,
            m.host ? ['Avec', esc(m.host)] : null,
            m.spots != null && m.spots !== '' ? ['Places', esc(m.spots)] : null,
            ['Saisons', (m.seasons || []).map((x) => esc(seasonLabel(x))).join(', ')],
            p && p.status === 'validee' ? ['Déjà faite', p.validatedAt ? 'le ' + esc(date(p.validatedAt)) : 'oui'] : null,
          ], 'pb-2 pt-3') +
        '</details>' +
      '</div>' +
    '</li>';
  }

  /**
   * Mission ciblée depuis l'accueil (#/missions?focus=<id>) : on ne la traite
   * qu'une fois par arrivée sur la page, pour ne pas ramener l'écran dessus à
   * chaque nouveau rendu (inscription, filtre…).
   */
  let handledFocus = null;
  let scrollPending = false;

  /** Bandeau discret : données affichées depuis la copie locale (hors connexion, serveur injoignable). */
  function offlineBanner(state) {
    if ((state.status !== 'offline' && state.status !== 'error') || !state.known) return '';
    return '<p class="bloc-s mt-6 bg-ink px-5 py-3 text-base font-medium text-surface" role="status">' +
      (state.status === 'offline' ? 'Hors connexion' : 'Serveur injoignable') + ' : dernières missions enregistrées sur cet appareil.</p>';
  }

  /** Page sans liste : bientôt disponible, chargement ou erreur. */
  function statusPage(state) {
    if (!state.configured) return soon('Les premières missions arrivent très bientôt.');
    if (!state.known && (state.status === 'loading' || state.status === 'idle')) {
      return notice({ title: 'Chargement des missions…', busy: true });
    }
    if (!state.known) {
      return notice({
        title: 'Missions indisponibles',
        text: state.error || 'Vérifiez votre connexion.',
        extra: '<button type="button" class="btn-dark mt-6" data-action="retry">Réessayer</button>',
      });
    }
    return '';
  }

  function render(state, params) {
    const { SEASONS, TYPES } = Meleze.data;
    const head = '<section class="' + WRAP + ' pt-10 lg:pt-20">' +
      '<h1 id="page-title" tabindex="-1" class="c-h1">Les missions</h1>' +
      '<p class="mt-4 max-w-xl text-xl leading-snug text-muted lg:text-2xl">Choisissez une mission, recevez un cadeau en échange.</p>' +
      offlineBanner(state) +
    '</section>';
    const waiting = statusPage(state);
    if (waiting) return head + '<section class="' + WRAP + ' pb-16 pt-8 lg:pb-24" aria-live="polite">' + waiting + '</section>';

    if (params.focus && params.focus !== handledFocus) {
      handledFocus = params.focus;
      scrollPending = true;
      // La mission ciblée doit être visible : on retire les filtres qui la masqueraient.
      const target = state.missions.find((m) => m.id === params.focus);
      if (target && ((filters.season !== 'all' && !(target.seasons || []).includes(filters.season)) ||
          (filters.type !== 'all' && target.type !== filters.type))) {
        filters.season = 'all'; filters.type = 'all';
      }
    }
    const list = state.missions.filter((m) =>
      (filters.season === 'all' || (m.seasons || []).includes(filters.season)) &&
      (filters.type === 'all' || m.type === filters.type));
    const filtered = filters.season !== 'all' || filters.type !== 'all';
    const plural = (n) => n + ' mission' + (n > 1 ? 's' : '');
    return head +

    '<div class="filters ' + WRAP + '" role="group" aria-label="Filtres" data-filters>' +
      '<div role="group" aria-label="Type de mission">' +
        '<button type="button" class="chip" data-action="clear-filters" aria-pressed="' + !filtered + '">Toutes</button>' +
        TYPES.map((t) => chip('type', t.id, esc(t.label), filters.type === t.id)).join('') + '</div>' +
      '<div role="group" aria-label="Saison">' +
        SEASONS.map((x) => chip('season', x.id, esc(x.label), filters.season === x.id)).join('') + '</div>' +
    '</div>' +

    '<section class="' + WRAP + ' pb-20 pt-8 lg:pb-32 lg:pt-12">' +
      '<p class="sr-only" aria-live="polite">' + plural(list.length) + '</p>' +
      (list.length
        ? '<ul class="mrows">' + list.map((m) => card(m, params.focus)).join('') + '</ul>'
        : state.missions.length
          ? '<div class="bloc bg-sunk px-6 py-16 text-center sm:py-24">' +
              '<p class="mx-auto max-w-md text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] sm:text-3xl">Aucune mission ne correspond à ces filtres.</p>' +
              '<button type="button" class="btn-dark mt-7" data-action="clear-filters">Voir toutes les missions</button>' +
            '</div>'
          : notice({ title: 'Aucune mission pour le moment', text: 'Revenez bientôt : de nouvelles missions arrivent.' })) +
    '</section>';
  }

  const actions = {
    // Un filtre déjà choisi se désélectionne ; « Toutes » remet tout à zéro.
    filter(el, app) {
      const { group, value } = el.dataset;
      filters[group] = filters[group] === value ? 'all' : value;
      app.rerender();
    },
    'clear-filters'(el, app) {
      filters.season = 'all'; filters.type = 'all';
      app.rerender();
    },
    retry() { store.refresh(); },
    join(el, app) {
      const m = store.getMission(el.dataset.id);
      if (!m || joining || el.disabled) return; // un seul envoi à la fois
      if (store.participationFor(m.id)) { app.go('#/wallet'); return; }
      joining = m.id;
      app.rerender();
      store.join(m.id)
        .then(() => toast('C’est noté ! Prenez la photo depuis « Mon espace ».'),
          (err) => toast((err && err.message) || 'Inscription impossible. Réessayez.', 'error'))
        .then(() => { joining = null; app.rerender(); });
    },
  };

  let rowLeft = 0; // défilement de la rangée de filtres (téléphone), rétabli après un rendu

  /** Après rendu : on amène la mission ciblée (lien depuis l'accueil) à l'écran. */
  function mounted(root, params) {
    if (params.focus && scrollPending) {
      const target = document.getElementById('mission-' + params.focus);
      if (target) { scrollPending = false; target.scrollIntoView({ block: 'start', behavior: 'instant' }); }
    }
    const row = root.querySelector('[data-filters]');
    if (!row) return;
    row.scrollLeft = rowLeft;
    row.addEventListener('scroll', () => { rowLeft = row.scrollLeft; }, { passive: true });
  }

  /** Page quittée : la prochaine arrivée avec ?focus= ciblera de nouveau la mission. */
  function unmount() {
    handledFocus = null;
    scrollPending = false;
    rowLeft = 0;
  }

  return { title: 'Missions', render, actions, mounted, unmount };
})();
