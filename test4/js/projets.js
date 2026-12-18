/* Les projets, à la manière d'aristidebenoist.com : une rangée de fines bandes verticales (chaque projet vu par une
   tranche, en gris), puis, au défilement, chaque projet s'ouvre à son tour : la bande s'élargit en fenêtre (l'image ne
   bouge pas, c'est le cadre qui s'ouvre), ses voisins deviennent de grands panneaux coupés au bord de l'écran, le fond
   s'éclaircit et le nom arrive en lettres géantes espacées par-dessus l'image. Puis il se referme en bande et le suivant s'ouvre.
   Au survol, une bande reprend ses couleurs. Piloté par scene.js (window.__projets). */
(() => {
  const P = [{"name": "Ndoto", "cat": "Safari, site vitrine", "st": "En ligne", "img": "ndoto", "link": "https://gabyaillet.github.io/port/voyage/", "text": "Le site vitrine d'une agence de safari en Afrique : l'éléphant passe devant le titre, la carte suit chaque itinéraire, la journée au camp va de l'aube à la nuit."}, {"name": "Grenat", "cat": "Joaillerie, site vitrine", "st": "En ligne", "img": "grenat", "link": "https://gabyaillet.github.io/port/bijouterie/", "text": "Le site vitrine d'une joaillerie nantaise (fictive) : la photo d'abord, le bordeaux de la maison, les pièces avec leurs prix, l'atelier et la prise de rendez-vous."}, {"name": "Miette", "cat": "Cookies, site vitrine", "st": "En ligne", "img": "miette5", "link": "https://gabyaillet.github.io/port/cookies/", "text": "Le site vitrine d'une biscuiterie de quartier, imprimé en deux encres : le cookie arrive en roulant, éclate pour montrer ce qu'il contient, le comptoir change de couleur à chaque cookie et les miettes tombent en bas de page."}, {"name": "Boîte Noire", "cat": "Studio web, site vitrine", "st": "En ligne", "img": "boitenoire", "link": "https://gabyaillet.github.io/port/vitrine2/", "text": "Le site vitrine d'un studio web (fictif) sur fond noir : une pile d'affiches froissées suit la souris, les projets s'ouvrent en tranches au survol, et des mots géants glissent avec le défilement."}, {"name": "Midi", "cat": "Lunettes de soleil, site vitrine", "st": "En ligne", "img": "midi2", "link": "https://gabyaillet.github.io/port/soleil/", "text": "Le site vitrine d'une marque de lunettes de soleil (fictive) : une paire en 3D modélisée dans Blender traverse la page, le décor est flou mais net à travers les verres, la caméra plonge dans un verre polarisé et la paire finit rangée dans son étui."}, {"name": "Blendy", "cat": "Smoothies, site vitrine", "st": "En ligne", "img": "blendy2", "link": "https://gabyaillet.github.io/port/smootie/", "text": "Le site vitrine d'une marque de smoothies (fictive) : quatre parfums, la page prend la couleur de chaque fruit, le gobelet et les fruits glissent en profondeur au passage d'un parfum à l'autre."}, {"name": "Ethan Vale", "cat": "Photographe animalier, portfolio", "st": "En ligne", "img": "ethanvale2", "link": "https://gabyaillet.github.io/port/cartemonde/", "text": "Le portfolio d'un photographe animalier (fictif) : les photos forment une sphère qu'on fait tourner, puis s'alignent en grille et s'ouvrent dans une visionneuse plein écran."}, {"name": "Morello House", "cat": "Chocolatier, site vitrine", "st": "En ligne", "img": "morello2", "link": "https://gabyaillet.github.io/port/chocolat/", "text": "Le site vitrine d'une maison de chocolat au kirsch (fictive) : un récit qui avance au défilement, avec une barre de chocolat en 3D qui change à chaque étape."}, {"name": "Maison Levain", "cat": "Boulangerie, site vitrine", "st": "En ligne", "img": "levain2", "link": "https://gabyaillet.github.io/port/levain/", "text": "Le site vitrine d'une boulangerie parisienne (fictive) : un film qui avance avec le défilement, du lever du jour sur les toits de Paris jusqu'aux pains et viennoiseries."}, {"name": "VANTA R", "cat": "Voiture de sport, configurateur", "st": "En ligne", "img": "vantar2", "link": "https://gabyaillet.github.io/port/voiture/", "text": "Le configurateur d'une voiture de sport (fictive) : on choisit la couleur, les jantes, l'intérieur et la finition, et le prix se met à jour à chaque étape."}, {"name": "PHOSPHOR", "cat": "Outils créatifs, site vitrine", "st": "En ligne", "img": "phosphor2", "link": "https://gabyaillet.github.io/port/jeu/", "text": "Le site d'un collectif d'outils créatifs ouverts (fictif) : un titre en lettres de terminal, une plongée dans un vieil écran cathodique et un ordinateur en 3D."}, {"name": "Noa Ellsworth", "cat": "Portrait en points, portfolio", "st": "En ligne", "img": "noa", "link": "https://gabyaillet.github.io/port/point/", "text": "Le portfolio d'une créatrice (fictive) : son portrait est dessiné par 66 000 points lumineux en 3D."}, {"name": "Jack", "cat": "Créateur 3D, portfolio", "st": "En ligne", "img": "jack", "link": "https://gabyaillet.github.io/port/portfolio2/", "text": "Le portfolio d'un créateur 3D (fictif) : un grand titre, son personnage en 3D au centre, puis ses tarifs et ses projets."}, {"name": "Carrousel souple", "cat": "Étude WebGL, carrousel", "st": "En ligne", "img": "carrousel", "link": "https://gabyaillet.github.io/port/carrousel/", "text": "Une étude de carrousel : les photos glissent en ligne et se plient sous une lentille invisible, avec un léger arc-en-ciel sur les bords. On les tire, on les fait défiler, et un clic ouvre la photo en grand."}, {"name": "La boutique Obtura", "cat": "Intro en 3D", "st": "En ligne", "img": "boutique", "link": "https://gabyaillet.github.io/port/magasin/index.html", "text": "On pousse la porte d'une petite boutique dessinée en 3D, on passe derrière le comptoir et on entre dans l'écran de l'ordinateur."}, {"name": "La ville en 2CV", "cat": "Scène 3D", "st": "En ligne", "img": "ville-2cv", "link": "https://gabyaillet.github.io/port/vitrine/", "text": "Une petite ville en 3D qu'on visite au volant d'une 2CV, devant les lettres « Bienvenue »."}];
  const n = P.length, STEPP = .8;
  const $ = id => document.getElementById(id);
  const sec = $('projets'), html = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eO = t => 1 - Math.pow(1 - t, 3), eIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const sm = t => t * t * (3 - 2 * t);
  const IMG = '../obtura/images/', pad = i => String(i + 1).padStart(2, '0');
  sec.innerHTML = `
    <div class="pj-bg"></div>
    <div class="pj-row">${P.map((p, i) => `<a class="pj" href="${p.link}" target="_blank" rel="noopener" aria-label="${p.name}, ${p.cat}"><span class="pj-win"><img class="g" src="${IMG}nb/projets/${p.img}.webp" alt="" decoding="async"><img class="c" src="${IMG}hd/projets/${p.img}.webp" alt="" decoding="async"></span></a>`).join('')}</div>
    <div class="pj-names" aria-hidden="true">${P.map(p => `<div class="pj-name">${(p.name.length > 8 && p.name.includes(' ') ? p.name.toUpperCase().split(' ') : [p.name.toUpperCase()]).map(w => `<p>${[...w].map(c => `<span><i>${c}</i></span>`).join('')}</p>`).join('')}</div>`).join('')}</div>
    <div class="pj-meta"><dl><div><dt>Type</dt><dd id="pj-cat"></dd></div><div><dt>Statut</dt><dd id="pj-st"></dd></div></dl>
      <p class="pj-mid"><a id="pj-go" href="#" target="_blank" rel="noopener">Voir le site</a><span id="pj-n"></span></p><p class="pj-txt" id="pj-txt"></p></div>
    <div class="pj-end"><h2>Parlons de votre <em>site</em>.</h2><p><a class="pj-mail" href="mailto:contact@obturastudio.fr">contact@obturastudio.fr</a></p></div>`;
  const items = [...sec.querySelectorAll('.pj')], wins = items.map(a => a.firstChild), imgs = items.map(a => [...a.querySelectorAll('img')]);
  const nameEls = [...sec.querySelectorAll('.pj-name')], letters = nameEls.map(el => [...el.querySelectorAll('i')]);
  const bg = sec.querySelector('.pj-bg'), meta = sec.querySelector('.pj-meta'), end = sec.querySelector('.pj-end');
  let shown = -1;
  // le dégradé d'Obtura court sur tout le nom (et pas lettre par lettre)
  const paint = el => { const W = el.offsetWidth; el.querySelectorAll('p').forEach(line => line.querySelectorAll('span').forEach(sp => { const i = sp.firstChild; i.style.backgroundSize = W + 'px 100%'; i.style.backgroundPosition = (-(sp.offsetLeft + i.offsetLeft)) + 'px 0'; })); };
  addEventListener('resize', () => nameEls.forEach(el => { el.dataset.fs = ''; }));
  const T0 = () => window.__T.pe + .15;                    // la rangée arrive
  const A0 = () => T0() + 1.25;                            // le 1er projet est ouvert
  window.__projEnd = 9.1 + .15 + 1.25 + (n - 1) * STEPP + 2.6;
  const DARK = [17, 17, 17], LIGHT = [222, 220, 216];
  window.__projets = (s) => {
    const VW = innerWidth, VH = innerHeight, mob = VW < 760;
    const t0 = T0();
    if (s < t0 - .05) { sec.style.visibility = 'hidden'; return; }
    sec.style.visibility = 'visible';
    const U = mob ? VW / 390 * .42 : Math.min(VW / 1440, VH / 900);
    const sw = 75 * U, sh = 277 * U, ow = Math.min(790 * U, VW * (mob ? .84 : .6)), oh = ow / 1.6, g0 = 15 * U, g1 = mob ? 22 * U : 110 * U;
    // le fond : on sort du noir des portraits
    const inT = clamp((s - t0) / 1.0), a = (s - A0()) / STEPP;
    const o = P.map((_, i) => sm(clamp(1 - (Math.abs(a - i) - .15) / .7)));
    const omax = Math.max(...o);
    const fadeEnd = eIO(clamp((a - (n - 1) - .55) / 1.1));
    const lum = sm(clamp((a + .75) / .55)) * (1 - sm(clamp((a - (n - 1) - .2) / .55)));
    const c = DARK.map((d, k) => Math.round(lerp(d, LIGHT[k], lum)));
    bg.style.background = `rgb(${c})`;
    bg.style.opacity = eO(clamp(inT * 2.2)).toFixed(3);
    html.classList.toggle('dark', lum < .5);
    sec.classList.toggle('light', lum >= .5);
    // tailles
    const nb = P.map((_, i) => Math.max(o[i - 1] || 0, o[i + 1] || 0) * .92);
    const ws = P.map((_, i) => sw + (ow - sw) * o[i] + (ow * .62 - sw) * nb[i] * (1 - o[i]));
    const hs = P.map((_, i) => lerp(sh, oh, Math.max(o[i], nb[i])));
    const gap = lerp(g0, g1, omax);
    const xs = []; let x = 0;
    for (let i = 0; i < n; i++) { xs.push(x + ws[i] / 2); x += ws[i] + gap; }
    const af = clamp(a, 0, n - 1), i0 = Math.floor(af), fr = af - i0;
    const focus = i0 >= n - 1 ? xs[n - 1] : lerp(xs[i0], xs[i0 + 1], sm(clamp((fr - .2) / .6)));
    const cx = VW / 2, cy = VH * (mob ? .44 : .47);
    items.forEach((el, i) => {
      // arrivée : chaque bande entre par la droite, les écarts se resserrent
      const e = eO(clamp(inT * 1.7 - i * .035));
      const enter = (1 - e) * (VW * .55 + i * 60 * U);
      const leave = fadeEnd * (VW * .9 + (n - i) * 8 * U);
      const px = cx + (xs[i] - focus) + enter - leave;
      el.style.width = ow + 'px'; el.style.height = oh + 'px';
      el.style.transform = `translate3d(${(px - ow / 2).toFixed(1)}px, ${(cy - oh / 2).toFixed(1)}px, 0)`;
      const ix = Math.max(0, (ow - ws[i]) / 2), iy = Math.max(0, (oh - hs[i]) / 2);
      wins[i].style.clipPath = `inset(${iy.toFixed(1)}px ${ix.toFixed(1)}px round ${(2 + 2 * o[i]).toFixed(1)}px)`;
      const k = hs[i] / oh;
      imgs[i].forEach(im => im.style.transform = `scale(${k.toFixed(4)})`);
      el.style.setProperty('--o', o[i].toFixed(3));
      el.style.opacity = (e * (1 - fadeEnd)).toFixed(3);
      el.style.visibility = px + ow / 2 < -50 || px - ow / 2 > VW + 50 ? 'hidden' : 'visible';
      el.style.zIndex = Math.round(o[i] * 10);
    });
    // le nom en lettres géantes
    const big = clamp(oh * .62, 60, VH * .3);
    nameEls.forEach((el, i) => {
      const on = o[i];
      if (on <= .001) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = 'visible';
      if (el.dataset.fs !== big.toFixed(0)) { el.dataset.fs = big.toFixed(0); el.style.setProperty('--fs', big.toFixed(1) + 'px'); el.style.width = Math.min(VW * .94, ow * (mob ? 1.1 : 1.45)) + 'px'; paint(el); }
      el.style.transform = `translate3d(${(cx - (xs[i] - focus) * 0).toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      const L = letters[i];
      L.forEach((sp, j) => {
        const t = eO(clamp((on - .55) / .45 * 1.4 - j / L.length * .4));
        sp.style.transform = `translate3d(0, ${((1 - t) * 105).toFixed(1)}%, 0)`;
      });
    });
    // les infos du projet ouvert
    const act = o.indexOf(omax);
    if (act !== shown && omax > .01) {
      shown = act; const p = P[act];
      $('pj-cat').textContent = p.cat; $('pj-st').textContent = p.st; $('pj-go').href = p.link;
      $('pj-n').textContent = `${pad(act)} / ${n}`; $('pj-txt').textContent = p.text.split(/(?<=[.:]) /)[0].replace(/ :$/, '.');
    }
    const mo = clamp(Math.min(lum, (omax - .5) / .5) * 1.2);
    meta.style.opacity = mo.toFixed(3);
    meta.style.visibility = mo > 0 ? 'visible' : 'hidden';
    // la fin
    const ee = eO(clamp((a - (n - 1) - 1.1) / .9));
    end.style.opacity = ee.toFixed(3); end.style.transform = `translate3d(0, ${((1 - ee) * 30).toFixed(1)}px, 0)`;
    end.style.visibility = ee > 0 ? 'visible' : 'hidden';
  };
})();
