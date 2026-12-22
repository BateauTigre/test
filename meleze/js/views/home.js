/* ==========================================================================
   Vue : Accueil
   1. Ouverture : le nom « Mélèze. » se lève derrière les sommets. Au
      défilement il se couche derrière la crête et la mer de nuages monte
      jusqu'à devenir la page (trois calques : ciel, mot, crêtes détourées).
   2. Pourquoi + les missions du moment.
   3. Comment ça marche : un seul objet, la photo, qui devient un bon.
   4. Questions, puis appel final sur la vidéo.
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
  /** Calque de l'ouverture : petite version sur téléphone, grande au-delà. */
  function layer(name, cls) {
    const u = 'img/accueil/' + name;
    return '<picture><source media="(max-width: 767px)" srcset="' + u + '-m.webp"><img src="' + u + '.webp" class="' + cls + '" alt="" fetchpriority="high" decoding="async"></picture>';
  }

  function hero() {
    return '<section class="hero" data-hero>' +
      '<div class="hero-pin">' +
        '<div class="hero-stage" data-stage aria-hidden="true">' +
          layer('ciel', 'hero-sky') +
          '<div class="hero-clip"><p class="hero-word" data-word><span data-rise>Mélèze<i>.</i></span></p></div>' +
          layer('cretes', 'hero-ridge') +
        '</div>' +
        '<div class="hero-shade" aria-hidden="true"></div>' +
        '<div class="hero-copy ' + WRAP + '" data-copy>' +
          '<h1 id="page-title" tabindex="-1">Une heure pour la montagne, une expérience en retour.</h1>' +
          '<div class="hero-side"><p>Pralognan-la-Vanoise, Savoie</p>' +
            '<a href="#/missions" class="btn-light focus-visible:outline-white">Voir les missions</a></div>' +
        '</div>' +
        '<div class="hero-mist" data-mist aria-hidden="true"></div>' +
      '</div>' +
    '</section>';
  }

  /** Carte mission : photo haute, titre, durée, puis ce qu'on reçoit. */
  function missionCard(m, i) {
    const p = Meleze.store.participationFor(m.id);
    return '<li>' +
      '<a href="#/missions?focus=' + esc(m.id) + '" class="mcard group">' +
        '<div class="ph ph-zoom mcard-ph' + (shown ? ' is-in' : '') + '" data-open style="--i:' + i + '">' + photo(m, { sizes: '(min-width:1024px) 30vw, 100vw', alt: '' }) +
          (p ? '<span class="tag absolute left-4 top-4 bg-forest text-white">' + esc(STATUS[p.status] || STATUS.inscrite) + '</span>' : '') +
        '</div>' +
        '<p class="mt-5 text-base text-muted">' + esc(typeOf(m.type).label) + ', ' + esc((missionDuration(m) || 'durée variable').replace(/^Le /, 'le ')) + '</p>' +
        '<h3 class="mt-1.5 text-[1.5rem] leading-[1.12] lg:text-[1.75rem]">' + esc(m.title) + '</h3>' +
        '<p class="mcard-gift">' + icon('gift', 'mt-0.5 h-5 w-5 shrink-0') + '<span><span class="sr-only">En échange : </span>' + esc(m.reward.title) + '</span></p>' +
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

        '<section class="' + WRAP + ' sec" aria-labelledby="now">' +
          '<div class="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">' +
            '<h2 id="now" class="h2">Les missions du moment</h2>' +
            (picks.length ? '<a href="#/missions" class="link min-h-[44px]">' + (all.length > picks.length ? 'Voir les ' + all.length + ' missions' : 'Toutes les missions') + '</a>' : '') +
          '</div>' +
          (picks.length
            ? '<ul class="mt-8 grid gap-x-6 gap-y-14 md:grid-cols-3 lg:mt-12 lg:gap-x-8">' + picks.map(missionCard).join('') + '</ul>'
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
        '<img src="img/accueil/fin.webp" alt="" loading="lazy" decoding="async">' +
        '<video data-hero-video muted loop playsinline preload="none" aria-hidden="true"></video>' +
        '<div class="' + WRAP + ' last-in">' +
          '<h2>Prêt·e à donner une heure à la Vanoise&nbsp;?</h2>' +
          '<a href="#/missions" class="btn-light focus-visible:outline-white">Je choisis ma mission</a>' +
        '</div>' +
      '</section>';
  }

  // ------------------------------------------------------------------------
  // Mouvement
  // ------------------------------------------------------------------------
  let shown = false; // photos déjà ouvertes : elles ne rejouent pas à chaque rendu
  let step = 0;
  let kept = null; // ouverture et vidéo : mêmes éléments d'un rendu à l'autre (rien ne clignote)
  let observers = [];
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
    const last = root.querySelector('[data-last]');
    if (kept) {
      hero.replaceWith(kept.hero);
      last.replaceWith(kept.last);
    } else {
      const q = (s) => hero.querySelector(s);
      kept = { hero, last, word: q('[data-word]'), copy: q('[data-copy]'), mist: q('[data-mist]'), stage: q('[data-stage]') };
      // Arrivée : le nom se lève derrière les sommets, une seule fois.
      const rise = q('[data-rise]');
      if (!calm() && rise.animate) {
        rise.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }],
          { duration: 1700, delay: 250, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      }
      mountVideo(last);
      onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
    }
    update();

    // Photos des missions : elles s'ouvrent une fois, à l'arrivée à l'écran.
    const cards = root.querySelectorAll('[data-open]');
    if (shown || !cards.length) return;
    if (calm() || !('IntersectionObserver' in window)) { cards.forEach((c) => c.classList.add('is-in')); shown = true; return; }
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.querySelector('[data-open]').classList.add('is-in');
      io.unobserve(e.target);
      if (!root.querySelector('[data-open]:not(.is-in)')) shown = true;
    }), { threshold: 0.12 });
    cards.forEach((c) => io.observe(c.closest('li')));
    observers.push(io);
  }

  /** Vidéo de la fin : ordinateur seulement, chargée et lue quand elle est à l'écran. */
  function mountVideo(last) {
    const video = last.querySelector('video');
    const v = Meleze.media && Meleze.media.heroVideo;
    const saveData = !!(navigator.connection && navigator.connection.saveData);
    if (!v || calm() || saveData || !window.matchMedia('(min-width: 768px)').matches || !('IntersectionObserver' in window)) return;
    video.addEventListener('playing', () => video.classList.add('is-on'), { once: true });
    // On commence quand la caméra découvre le sommet.
    video.addEventListener('loadedmetadata', () => { video.currentTime = Math.min(8, video.duration / 2); }, { once: true });
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting) { video.pause(); return; }
      if (!video.src) video.src = v.mp4;
      video.play().catch(() => {});
    }), { threshold: 0.1 });
    io.observe(last);
    observers.push(io);
  }

  function unmount() {
    observers.forEach((o) => o.disconnect());
    observers = [];
    if (onScroll) { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); onScroll = null; }
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    kept = null; shown = false; step = 0;
    document.documentElement.classList.remove('on-hero');
  }

  const actions = { retry() { Meleze.store.refresh(); } };

  return { title: 'Accueil', render, actions, mounted, unmount };
})();
