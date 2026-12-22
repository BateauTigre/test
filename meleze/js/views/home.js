/* ==========================================================================
   Vue : Accueil
   1. Ouverture : le jour se lève et « Mélèze. » monte derrière les sommets.
      Au défilement le nom se couche derrière la crête et la mer de nuages
      devient la page (trois calques : ciel, mot, crêtes détourées).
   2. Pourquoi « Mélèze » : la forêt dorée s'ouvre jusqu'aux bords de l'écran.
   3. Les missions du moment : trois grands panneaux, celui qu'on regarde s'élargit.
   4. Comment ça marche : un seul objet, la photo, qui devient un bon.
   5. Questions, puis appel final qui sort de la brume.
   Les missions viennent du serveur (store).
   ========================================================================== */
window.Meleze = window.Meleze || {};
Meleze.views = Meleze.views || {};

Meleze.views.home = (function () {
  'use strict';
  const { esc, icon, photo, missionDuration, typeOf, currentSeason, spinner } = Meleze.ui;

  const WRAP = 'mx-auto max-w-app px-5 sm:px-8 lg:px-12';
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const STEPS = [
    ['Choisissez une mission', 'Utile au village et à la montagne, en une à deux heures.'],
    ['Prenez la photo', 'Une IA la vérifie en quelques secondes.'],
    ['Recevez votre cadeau', 'Montrez votre bon au partenaire.'],
  ];

  const FAQ = [
    ['C’est vraiment gratuit ?', 'Oui. On ne vous demande jamais de carte bancaire.'],
    ['Comment ma mission est-elle validée ?', 'Dans « Mon espace », prenez la photo demandée. Une IA la vérifie en quelques secondes.'],
    ['Ma photo est-elle gardée ?', 'Mélèze ne la garde pas. Elle est envoyée à l’IA d’Anthropic (États-Unis), seulement pour la vérification. Détails dans les mentions légales.'],
    ['Comment utiliser mon bon ?', 'Devant le partenaire, appuyez sur « Utiliser mon bon ». Il ne sert qu’une fois.'],
    ['Et si je change de téléphone ?', 'Ajoutez votre e-mail dans « Mon espace » : vous retrouverez vos bons avec un code reçu par e-mail.'],
  ];

  const STATUS = { inscrite: 'Inscrit·e', validee: 'Validée' };

  // ------------------------------------------------------------------------
  // Morceaux
  // ------------------------------------------------------------------------
  /** Calque de l'ouverture : cadrage serré et net sur téléphone, jusqu'à 3840 px au-delà. */
  function layer(name, ext, cls) {
    const u = 'img/accueil/' + name;
    return '<picture class="' + cls + '"><source media="(max-aspect-ratio: 3/5)" srcset="' + u + '-tel.' + ext + '">' +
      '<img srcset="' + u + '-2400.' + ext + ' 2400w, ' + u + '-3840.' + ext + ' 3840w" sizes="max(100vw, 122vh)" src="' + u + '-2400.' + ext + '" alt="" fetchpriority="high" decoding="async"></picture>';
  }

  function hero() {
    return '<section class="hero" data-hero>' +
      '<div class="hero-pin">' +
        '<div class="hero-stage" data-stage aria-hidden="true">' +
          layer('ciel', 'avif', 'hero-sky') +
          '<div class="hero-clip"><p class="hero-word" data-word><span data-rise>Mélèze<i>.</i></span></p></div>' +
          layer('cretes', 'webp', 'hero-ridge') +
        '</div>' +
        '<div class="hero-shade" aria-hidden="true"></div><div class="hero-night" data-night aria-hidden="true"></div>' +
        '<div class="hero-copy ' + WRAP + '" data-copy>' +
          '<h1 id="page-title" tabindex="-1">Une heure pour la montagne, une expérience en retour.</h1>' +
          '<div class="hero-side"><p>Pralognan-la-Vanoise, Savoie</p>' +
            '<a href="#/missions" class="btn-light focus-visible:outline-white">Voir les missions</a></div>' +
        '</div>' +
        '<div class="hero-mist" data-mist aria-hidden="true"></div>' +
      '</div>' +
    '</section>';
  }

  /** Panneau mission : la photo, le titre, et ce qu'on reçoit quand le panneau est ouvert. */
  function panel(m, i) {
    const p = Meleze.store.participationFor(m.id);
    const dur = missionDuration(m) || 'Durée variable';
    return '<li class="pan' + (i === open ? ' is-open' : '') + '" data-pan="' + i + '">' +
      '<a href="#/missions?focus=' + esc(m.id) + '">' +
        photo(m, { sizes: '(min-width:768px) 60vw, 100vw', alt: '' }) +
        '<div class="pan-top"><span>' + esc(typeOf(m.type).label) + '</span><span>' + (p ? esc(STATUS[p.status] || STATUS.inscrite) : esc(dur)) + '</span></div>' +
        '<div class="pan-in"><h3>' + esc(m.title) + '</h3>' +
          '<div class="pan-more"><div><p class="pan-gift"><span>En échange</span>' + esc(m.reward.title) + '</p></div></div></div>' +
      '</a></li>';
  }

  /** À la place des missions : bientôt, chargement, erreur ou aucune mission. '' s'il y en a. */
  function missionsState(state) {
    const box = (title, text, extra) => '<div class="bloc bg-sunk p-7 sm:p-10"' + (extra === true ? ' role="status"' : '') + '>' +
      '<p class="flex items-center gap-3 text-[1.5rem] font-semibold leading-tight tracking-[-0.025em]">' + (extra === true ? spinner() : '') + title + '</p>' +
      (text ? '<p class="mt-2 text-lg text-muted">' + text + '</p>' : '') + (typeof extra === 'string' ? extra : '') + '</div>';
    if (!state.configured) return box('Bientôt disponible', 'Les premières missions arrivent très bientôt.');
    if (state.missions.length) return '';
    if (!state.known && (state.status === 'loading' || state.status === 'idle')) return box('Chargement des missions…', '', true);
    if (!state.known) {
      return box('Missions indisponibles', esc(state.error || 'Vérifiez votre connexion.'),
        '<button type="button" class="btn-dark mt-6" data-action="retry">Réessayer</button>');
    }
    return box('Aucune mission pour le moment', 'Revenez bientôt : de nouvelles missions arrivent.');
  }

  /** La photo de la mission, qui passe dans le viseur puis devient un bon. */
  function stepsVisual(m) {
    return '<div class="obj" aria-hidden="true">' +
      '<div class="obj-ph">' + photo(m || 'sentiers', { sizes: '(min-width:1024px) 40vw, 90vw', alt: '' }) + '</div>' +
      '<div class="obj-view"><i></i><i></i><i></i><i></i><span>' + icon('check', 'h-5 w-5') + 'Photo validée</span></div>' +
      '<div class="obj-bon"><p>' + esc(m ? m.reward.partner : 'Un partenaire du village') + '</p>' +
        '<p>' + esc(m ? m.reward.title : 'Votre cadeau') + '</p></div>' +
    '</div>';
  }

  function render(state) {
    // Les 3 missions mises en avant : celles de la saison en cours d'abord.
    const season = currentSeason();
    const out = (m) => ((m.seasons || []).includes(season) ? 0 : 1);
    const all = state.configured ? state.missions : [];
    const picks = all.map((m, i) => ({ m, i })).sort((a, b) => out(a.m) - out(b.m) || a.i - b.i).slice(0, 3).map((x) => x.m);
    const example = all.find((m) => m.type === 'nature') || all[0];

    return hero() +

      '<div class="after-hero">' +
        '<section class="' + WRAP + '">' +
          '<p class="statement">Pour rendre un peu à la Vanoise, simplement, avec des gens d’ici.</p>' +
        '</section>' +

        '<section class="larch" data-larch aria-labelledby="why"><div class="larch-pin"><div class="larch-ph" data-larch-ph>' +
          photo('melezes', { sizes: '100vw', alt: '' }) +
          '<h2 id="why" class="' + WRAP + '">Le mélèze dore la vallée en octobre.</h2>' +
        '</div></div></section>' +

        '<section class="' + WRAP + ' sec" aria-labelledby="now">' +
          '<div class="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">' +
            '<h2 id="now" class="h2">Les missions du moment</h2>' +
            (picks.length ? '<a href="#/missions" class="link min-h-[44px]">' + (all.length > picks.length ? 'Voir les ' + all.length + ' missions' : 'Toutes les missions') + '</a>' : '') +
          '</div>' +
          (picks.length
            ? '<ul class="pans mt-8 lg:mt-12" data-pans>' + picks.map(panel).join('') + '</ul>'
            : '<div class="mt-8 lg:mt-12">' + missionsState(state) + '</div>') +
        '</section>' +
      '</div>' +

      '<section class="steps" data-steps data-step="' + step + '" aria-labelledby="how">' +
        '<div class="steps-pin ' + WRAP + '">' +
          '<div class="steps-text">' +
            '<h2 id="how" class="steps-h">Comment ça marche</h2>' +
            '<ol>' + STEPS.map((s) => '<li><h3>' + s[0] + '</h3><div><p>' + s[1] + '</p></div></li>').join('') + '</ol>' +
          '</div>' + stepsVisual(example) +
        '</div>' +
      '</section>' +

      '<section class="' + WRAP + ' sec grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16" aria-labelledby="faq">' +
        '<h2 id="faq" class="h2">Vos questions</h2>' +
        '<div class="faq">' + FAQ.map(([q, a]) =>
          '<details class="acc"><summary>' + q + '<span class="acc-icon">' + icon('plus', 'h-6 w-6') + '</span></summary><p>' + a + '</p></details>').join('') +
        '</div>' +
      '</section>' +

      '<section class="last" data-last>' +
        photo('chemin', { sizes: '100vw', alt: '' }) +
        '<div class="last-mist" aria-hidden="true"></div>' +
        '<div class="' + WRAP + ' last-in">' +
          '<h2>Prêt·e à donner une heure à la Vanoise&nbsp;?</h2>' +
          '<a href="#/missions" class="btn-dark last-btn">Je choisis ma mission</a>' +
        '</div>' +
      '</section>';
  }

  // ------------------------------------------------------------------------
  // Mouvement
  // ------------------------------------------------------------------------
  let open = 0; // panneau mission ouvert (ordinateur)
  let step = 0;
  let kept = null; // ouverture et forêt : mêmes éléments d'un rendu à l'autre (rien ne clignote)
  let lastY = 0;
  let frame = 0;
  let onScroll = null;

  const clamp = (v) => Math.max(0, Math.min(1, v));

  function update() {
    frame = 0;
    if (!kept) return;
    const vh = window.innerHeight;
    const { hero, word, copy, mist, stage } = kept;
    const p = clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight - vh || 1));
    document.documentElement.classList.toggle('on-hero', p < 0.62);
    if (!calm() && p < 1.01) {
      word.style.transform = 'translate3d(0,' + (p * 135).toFixed(2) + '%,0)';
      stage.style.transform = 'scale(' + (1 + p * 0.06).toFixed(4) + ')';
      copy.style.opacity = clamp(1 - p * 4).toFixed(3);
      copy.style.visibility = p > 0.25 ? 'hidden' : '';
      mist.style.transform = 'translate3d(0,' + (100 - clamp((p - 0.05) / 0.85) * 100).toFixed(2) + '%,0)';
    }
    // En-tête : il s'efface quand on descend, revient dès qu'on remonte.
    const y = window.scrollY;
    if (Math.abs(y - lastY) > 6) {
      document.documentElement.classList.toggle('nav-off', y > lastY && p >= 0.62);
      lastY = y;
    }
    // La forêt s'ouvre d'un cadre arrondi jusqu'aux bords de l'écran.
    if (!calm()) {
      const r = kept.larch.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        const o = clamp((vh * 0.75 - r.top) / (vh * 0.75));
        const e = 1 - (1 - o) * (1 - o);
        kept.larchPh.style.clipPath = 'inset(' + ((1 - e) * 16).toFixed(2) + '% ' + ((1 - e) * 22).toFixed(2) + '% round ' + ((1 - e) * 32).toFixed(1) + 'px)';
        kept.larchImg.style.transform = 'scale(' + (1.18 - e * 0.18).toFixed(4) + ')';
      }
    }
    const box = document.querySelector('[data-steps]');
    if (box) {
      const r = box.getBoundingClientRect();
      const q = clamp(-r.top / (r.height - vh || 1));
      const s = q < 0.3 ? 0 : q < 0.64 ? 1 : 2;
      if (s !== step) { step = s; box.dataset.step = s; }
    }
  }

  function mounted(root) {
    const hero = root.querySelector('[data-hero]');
    const larch = root.querySelector('[data-larch]');
    if (kept) {
      hero.replaceWith(kept.hero);
      larch.replaceWith(kept.larch);
    } else {
      const q = (x) => hero.querySelector(x);
      const larchPh = larch.querySelector('[data-larch-ph]');
      kept = { hero, larch, larchPh, larchImg: larchPh.querySelector('img'), word: q('[data-word]'), copy: q('[data-copy]'), mist: q('[data-mist]'), stage: q('[data-stage]') };
      // Arrivée, une seule fois : le jour se lève, le nom monte derrière les sommets.
      if (!calm() && hero.animate) {
        const ease = 'cubic-bezier(.16,1,.3,1)';
        q('[data-rise]').animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 2000, delay: 350, easing: ease, fill: 'backwards' });
        q('[data-night]').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 2600, delay: 100, easing: 'ease-out', fill: 'backwards' });
      }
      lastY = window.scrollY;
      onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
    }
    update();

    // Panneaux : celui qu'on survole ou qu'on atteint au clavier s'élargit.
    const pans = root.querySelector('[data-pans]');
    if (!pans) return;
    const show = (e) => {
      const li = e.target.closest('[data-pan]');
      if (!li || Number(li.dataset.pan) === open) return;
      open = Number(li.dataset.pan);
      Array.from(pans.children).forEach((c, i) => c.classList.toggle('is-open', i === open));
    };
    pans.addEventListener('pointerover', show);
    pans.addEventListener('focusin', show);
  }

  function unmount() {
    if (onScroll) { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); onScroll = null; }
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    kept = null; open = 0; step = 0;
    document.documentElement.classList.remove('on-hero', 'nav-off');
  }

  const actions = { retry() { Meleze.store.refresh(); } };

  return { title: 'Accueil', render, actions, mounted, unmount };
})();
