/* Vol continu piloté par le défilement : une suite de clips vidéo, sans habillage.
   Écrit pour Obtura d'après l'étude de scroll-world (github.com/oso95/scroll-world, MIT).

   volVideo(document.querySelector('#vol'), {
     fps: 24,
     clips: [{ src, srcMobile, poster, posterMobile, posterCalme, posterCalmeMobile, scroll: 1.6, linger: 0 }],
     fondu: 0,                          // 0 = clips qui partagent la même image (jointure exacte) ; sinon ~0.12 écran
     onProgress(global, i, local) {}    // position lissée, pour piloter les textes
   })
   #vol est un bloc normal de la page : le moteur lui donne sa hauteur. */
function volVideo(root, { clips, fps = 24, fondu = 0, onProgress }) {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tactile = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const mobile = innerWidth / innerHeight < 0.8;         // la version verticale suit la forme de l'écran
  const borne = x => Math.min(1, Math.max(0, x));
  const doux = x => { x = borne(x); return x * x * (3 - 2 * x); };
  // Ralentit au milieu du clip ; f(0)=0 et f(1)=1, donc les jointures ne bougent pas.
  const pause = (x, l) => (1 - l) * x + l * (4 * (x - 0.5) ** 3 + 0.5);

  const scene = document.createElement('div');
  scene.style.cssText = 'position:sticky;top:0;height:100vh;height:100lvh;overflow:hidden';
  root.append(scene);

  let vh, largeur, fin, boucle = 0, touche = false, ys = null, dernier = 0;
  const segs = clips.map((c, i) => {
    const el = document.createElement('div');
    // Le clip suivant est toujours AU-DESSUS : c'est lui qui recouvre le précédent.
    el.style.cssText = `position:absolute;inset:0;z-index:${i};visibility:${i ? 'hidden' : 'visible'}`;
    const img = document.createElement('img');
    img.alt = ''; img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
    const poster = calme ? (mobile && c.posterCalmeMobile) || c.posterCalme || c.poster : (mobile && c.posterMobile) || c.poster;
    if (poster) img.src = poster; else img.hidden = true;
    el.append(img); scene.append(el);
    return { c, el, img, w: c.scroll || 1.6, etat: 'vide' };
  });

  function mesurer() {
    vh = scene.offsetHeight; largeur = innerWidth;
    let y = 0;
    for (const s of segs) { s.debut = y; y += s.w * vh; s.fin = y; }
    fin = y; root.style.height = y + vh + 'px';
    reveiller();
  }

  async function charger(s) {
    if (calme || s.etat !== 'vide') return;
    s.etat = 'charge';
    try {
      const r = await fetch((mobile && s.c.srcMobile) || s.c.src);
      if (!r.ok) throw new Error(r.status);
      const blob = await r.blob();               // en mémoire : on peut aller à n'importe quelle image
      const v = s.v = document.createElement('video');
      v.muted = v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0';
      v.addEventListener('loadeddata', () => {
        s.etat = 'pret';
        if (touche) amorcer(v);
        v.addEventListener('seeked', () => { v.style.opacity = 1; }, { once: true });
        v.currentTime = temps(s);
        reveiller();
      }, { once: true });
      v.src = s.url = URL.createObjectURL(blob);
      s.el.append(v);
    } catch (e) { s.etat = 'erreur'; }           // l'affiche reste en place
  }
  function vider(s) {
    if (s.etat !== 'pret') return;
    s.v.removeAttribute('src'); s.v.load(); s.v.remove();
    URL.revokeObjectURL(s.url); s.v = null; s.etat = 'vide';
  }
  const amorcer = v => v.play().then(() => v.pause()).catch(() => {});   // iOS : sinon image vide
  // milieu de l'image voulue : la première et la dernière image du clip sont atteintes exactement
  const temps = s => { const n = Math.max(1, Math.round(s.v.duration * fps)); return (Math.round(pause(s.local || 0, s.c.linger || 0) * (n - 1)) + 0.5) / fps; };

  function reveiller() { if (!boucle) { dernier = performance.now(); boucle = requestAnimationFrame(image); } }
  function image(t) {
    boucle = 0;
    const dt = Math.min(0.1, Math.max(0.001, (t - dernier) / 1000)); dernier = t;
    const but = Math.min(fin, Math.max(0, -root.getBoundingClientRect().top));
    // une seule position lissée pour tous les clips et les textes : aucun décalage aux jointures
    if (ys === null || calme) ys = but; else ys += (but - ys) * (1 - Math.exp(-dt * 9));
    if (Math.abs(but - ys) < 0.4) ys = but;
    let encore = ys !== but, actif = 0; const f = calme ? 0.3 * vh : fondu * vh;
    segs.forEach((s, i) => { if (ys >= s.debut) actif = i; s.local = borne((ys - s.debut) / (s.fin - s.debut)); });
    segs.forEach((s, i) => {
      const op = i === 0 || ys >= s.debut ? 1 : f ? doux((ys - s.debut + f) / f) : 0;
      const vu = op > 0 && i >= actif;
      s.el.style.opacity = op; s.el.style.visibility = vu ? 'visible' : 'hidden';
      if (ys > s.debut - 2.2 * vh && ys < s.fin + 1.6 * vh) charger(s);
      else if (ys < s.debut - 4.5 * vh || ys > s.fin + 4 * vh) vider(s);
      if (s.etat !== 'pret') return;
      const but = temps(s);
      if (Math.abs(s.v.currentTime - but) > 0.4 / fps) {
        encore = true;
        if (!s.v.seeking) s.v.currentTime = but;   // jamais deux recherches d'image à la fois
      }
    });
    onProgress && onProgress(ys / fin, actif, segs[actif].local);
    if (encore) reveiller();                       // sinon la boucle s'arrête
  }

  addEventListener('scroll', reveiller, { passive: true });
  addEventListener('resize', () => { if (!(tactile && innerWidth === largeur)) mesurer(); });
  addEventListener('pointerdown', () => { touche = true; segs.forEach(s => s.v && amorcer(s.v)); }, { once: true, passive: true });
  mesurer();
  return { segs, mesurer };
}
