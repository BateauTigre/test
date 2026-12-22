// Galerie de tous les projets, dans la DA de la page : le ciel de jour, des nuages peints, et les cartes des projets
// posées sur une spirale qu'on remonte au défilement. On part sous une mer de nuages, on la traverse, puis la spirale
// tourne pour amener chaque projet devant nous, un par un. Clic sur une carte = ouvrir le site.
// (L'ancien puits de cartes avec la personne : git show 68930bb:test5/js/galerie.js)
import * as THREE from 'three';

export const ALL = [
  ['Ndoto', 'Safari, site vitrine', 'ndoto', 'https://gabyaillet.github.io/port/voyage/'],
  ['Grenat', 'Joaillerie, site vitrine', 'grenat', 'https://gabyaillet.github.io/port/bijouterie/'],
  ['Miette', 'Cookies, site vitrine', 'miette5', 'https://gabyaillet.github.io/port/cookies/'],
  ['Boîte Noire', 'Studio web, site vitrine', 'boitenoire', 'https://gabyaillet.github.io/port/vitrine2/'],
  ['Midi', 'Lunettes de soleil, site vitrine', 'midi2', 'https://gabyaillet.github.io/port/soleil/'],
  ['Blendy', 'Smoothies, site vitrine', 'blendy2', 'https://gabyaillet.github.io/port/smootie/'],
  ['Ethan Vale', 'Photographe animalier, portfolio', 'ethanvale2', 'https://gabyaillet.github.io/port/cartemonde/'],
  ['Morello House', 'Chocolatier, site vitrine', 'morello2', 'https://gabyaillet.github.io/port/chocolat/'],
  ['Maison Levain', 'Boulangerie, site vitrine', 'levain2', 'https://gabyaillet.github.io/port/levain/'],
  ['VANTA R', 'Voiture de sport, configurateur', 'vantar2', 'https://gabyaillet.github.io/port/voiture/'],
  ['PHOSPHOR', 'Outils créatifs, site vitrine', 'phosphor2', 'https://gabyaillet.github.io/port/jeu/'],
  ['Noa Ellsworth', 'Portrait en points, portfolio', 'noa', 'https://gabyaillet.github.io/port/point/'],
  ['Jack', 'Créateur 3D, portfolio', 'jack', 'https://gabyaillet.github.io/port/portfolio2/'],
  ['Carrousel souple', 'Étude WebGL, carrousel', 'carrousel', 'https://gabyaillet.github.io/port/carrousel/'],
  ['La boutique Obtura', 'Intro en 3D', 'boutique', 'https://gabyaillet.github.io/port/magasin/index.html'],
  ['La ville en 2CV', 'Scène 3D', 'ville-2cv', 'https://gabyaillet.github.io/port/vitrine/'],
];
const NA = ALL.length;

export const galState = { open: false, full: false };
const MOBILE = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.querySelector('.gal'), cv = root.querySelector('canvas');
const tip = root.querySelector('.gtip'), tipName = tip.querySelector('b'), tipCat = tip.querySelector('small');
const info = root.querySelector('.ginfo'), infoN = info.querySelector('.n'), infoName = info.querySelector('h3'), infoCat = info.querySelector('.c'), infoA = info.querySelector('a');
const hint = root.querySelector('.ghint');
const PERSON_YAW = Math.PI;
const clamp01 = t => Math.min(1, Math.max(0, t));
const ease = t => t * t * (3 - 2 * t);
const smooth = (a, b, t) => ease(clamp01((t - a) / (b - a)));

// le défilement de la galerie : 0 → RISE = on traverse les nuages, RISE → 1 = les projets un par un
const SCREENS = 1.6 + NA * 0.45;      // longueur, en hauteurs d'écran
const RISE = 1.6 / SCREENS;
const VMAX = 1.5;                     // écrans par seconde, comme la page
let R = null;

// nuages peints (même recette que la colline : bouffées gaussiennes, éclairées par le haut)
function rng(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function cloudTexture(seed) {
  const W = 384, H = 192, Rr = rng(seed * 977 + 13);
  const puffs = [], np = 13 + Math.floor(Rr() * 9);
  for (let i = 0; i < np; i++) {
    const x = 0.16 + 0.68 * Rr(), edge = 1.1 - Math.abs(x - 0.5) * 1.6, r = (0.05 + 0.09 * Rr()) * edge;
    puffs.push([x, 0.68 - r * (0.6 + 1.4 * Rr()) * edge - 0.08 * Rr() * edge, r]);
  }
  const den = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, wu = u + Math.sin(v * 31 + u * 17 + seed) * 0.012, wv = v + Math.sin(u * 27 + seed * 3) * 0.012;
    let d = 0; for (const [bx, by, br] of puffs) { const dx = (wu - bx) * 2, dy = wv - by; d += Math.exp(-(dx * dx + dy * dy) / (br * br)); }
    if (v > 0.66) d *= Math.max(0, 1 - (v - 0.66) * 9);
    den[y * W + x] = d;
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), D = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = den[y * W + x], up = den[Math.max(0, y - 7) * W + x];
    const a = Math.min(1, Math.max(0, (d - 0.35) / 0.55));
    const lit = Math.min(1, Math.max(0, 0.72 + (d - up) * 0.9 - (y / H) * 0.35));
    const i = (y * W + x) * 4;
    D[i] = 150 + 105 * lit; D[i + 1] = 170 + 82 * lit; D[i + 2] = 215 + 32 * lit; D[i + 3] = a * 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function build() {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !MOBILE, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 600);
  const loader = new THREE.TextureLoader();
  const tex = ALL.map(p => { const t = loader.load(`img/${p[2]}.webp`, t => { t.userData.ok = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });

  // le ciel de la page (couleurs du jour de la colline), avec le soleil en haut à droite
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD;
      void main(){ vec3 d = normalize(vD);
        vec3 hor = vec3(.525, .753, .941), mid = vec3(.102, .388, .839), top = vec3(.024, .188, .651);
        vec3 c = mix(hor, mid, smoothstep(-.05, .35, d.y)); c = mix(c, top, smoothstep(.3, .95, d.y));
        c = mix(c, hor * 1.04, smoothstep(0., -.4, d.y));
        float s = max(dot(d, normalize(vec3(.55, .45, .7))), 0.);
        c += vec3(1., .95, .85) * (pow(s, 500.) * 1.6 + pow(s, 12.) * .16);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  // la spirale : chaque carte un peu plus haut et un quart de tour plus loin ; la spirale tourne pour amener la carte devant
  const RH = 4.2, TURN = 0.62, DH = 1.55, CW = 3.0, CH = CW * 640 / 1024;
  const geo = new THREE.PlaneGeometry(CW, CH, 24, 12);
  const cards = ALL.map((p, i) => {
    const m = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide,
      uniforms: { uMap: { value: tex[i] }, uA: { value: 0 }, uHaze: { value: 0 }, uHover: { value: 0 }, uSize: { value: new THREE.Vector2(CW, CH) }, uBend: { value: 0 } },
      vertexShader: `uniform float uBend, uHover; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; float k = p.x / ${(CW / 2).toFixed(3)};
        p.z += uBend * (k * k - .33) * .45 + uHover * .1; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uA, uHaze, uHover; uniform vec2 uSize; varying vec2 vUv;
        void main(){ float r = .09; vec2 q = abs(vUv - .5) * uSize - (uSize * .5 - r);
          float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
          float a = (1. - smoothstep(-.006, .006, d)) * uA; if (a < .01) discard;
          vec3 c = texture2D(uMap, (vUv - .5) * (1. - uHover * .03) + .5).rgb;
          c = mix(c, vec3(1.), smoothstep(-.05, 0., d) * .55);                 // liseré clair, comme les cartes de la page
          c += vec3(1.) * pow(1. - abs(vUv.y - .15 - vUv.x * .3), 18.) * .06;  // reflet
          c = mix(c, vec3(.62, .8, .96), uHaze);                               // perspective aérienne : les cartes lointaines bleuissent
          gl_FragColor = vec4(c * (1. + uHover * .06), a);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(geo, m); mesh.userData = { i, h: 0 }; scene.add(mesh); return mesh;
  });

  // nuages : une mer en bas (on la traverse au début) et des nappes qui passent entre les cartes
  const cTex = [1, 2, 3, 4].map(cloudTexture);
  const clouds = [];
  const cloud = (x, y, z, w, k, front) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cTex[k % 4], transparent: true, depthWrite: false, fog: false }));
    s.position.set(x, y, z); s.scale.set(w, w * 0.5, 1); s.userData = { x, drift: 0.05 + (k % 5) * 0.03, front }; scene.add(s); clouds.push(s); return s;
  };
  { const Rr = rng(7);
    for (let i = 0; i < 14; i++) cloud((Rr() - 0.5) * 80, -10 + Rr() * 3, -34 + Rr() * 34, 22 + Rr() * 16, i, false);         // la mer de nuages
    for (let i = 0; i < 6; i++) cloud((Rr() - 0.5) * 16, -6 + Rr() * 4, 6 + Rr() * 5, 9 + Rr() * 6, i, true);               // ceux qu'on traverse
    for (let i = 0; i < NA; i++) { const y = i * DH + Rr() * 2, side = i % 2 ? -1 : 1;                           // entre les cartes
      cloud(side * (7 + Rr() * 8), y - 1.5, -10 - Rr() * 16, 12 + Rr() * 8, i, false); }
    for (let i = 0; i < 7; i++) cloud((Rr() - 0.5) * 140, 30 + Rr() * 30, -110 - Rr() * 40, 50 + Rr() * 40, i, false);          // grands nuages au loin
  }

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(9, 9);
  const st = { target: 0, cur: 0, hover: null, t: 0, px: 0, py: 0, drag: null, active: -1, idle: 0 };
  const lenPx = () => SCREENS * innerHeight;
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 58 : 40; camera.updateProjectionMatrix(); }
  addEventListener('resize', () => { if (galState.open) resize(); });
  const push = dy => { st.target = Math.max(0, Math.min(lenPx(), st.target + dy)); st.idle = 0; };
  root.addEventListener('wheel', e => { e.preventDefault(); push(Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1)))); }, { passive: false });
  root.addEventListener('pointermove', e => {
    ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    tip.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 18}px)`;
    if (st.drag) { const d = st.drag.y - e.clientY + (st.drag.x - e.clientX) * 0.6; push(d * 2); st.drag.y = e.clientY; st.drag.x = e.clientX; if (Math.abs(e.clientY - st.drag.y0) + Math.abs(e.clientX - st.drag.x0) > 8) st.drag.moved = true; }
  });
  root.addEventListener('pointerdown', e => { if (e.target === cv) st.drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }; });
  addEventListener('pointerup', () => { setTimeout(() => { st.drag = null; }, 0); });
  cv.addEventListener('click', () => { if (st.drag && st.drag.moved) return; if (st.hover) open(ALL[st.hover.userData.i][3], '_blank', 'noopener'); });
  addEventListener('keydown', e => {
    if (!galState.open) return;
    const one = lenPx() * (1 - RISE) / (NA - 1);
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); push(one); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); push(-one); }
  });
  const v = new THREE.Vector3();
  let last = 0, prevPos = 0;
  function frame(now) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; st.t += dt; st.idle += dt;
    const L = lenPx(), one = L * (1 - RISE) / (NA - 1);
    if (st.idle > 0.35 && st.target > L * RISE + 1 && !st.drag) { // à l'arrêt, on se cale sur le projet le plus proche
      const k = Math.round((st.target - L * RISE) / one); st.target += (L * RISE + k * one - st.target) * (1 - Math.exp(-dt * 5));
    }
    const lim = VMAX * innerHeight * dt;
    st.cur += Math.max(-lim, Math.min(lim, (st.target - st.cur) * (1 - Math.pow(1 - 0.14, dt * 60))));
    const s = REDUCED ? Math.max(RISE, st.cur / L) : st.cur / L;
    const f = clamp01(s / RISE), rise = 1 - Math.pow(1 - f, 2.4);
    const q = clamp01((s - RISE) / (1 - RISE)), pos = q * (NA - 1);
    const vel = (pos - prevPos) / Math.max(dt, 1e-3); prevPos = pos;
    // la caméra : sous la mer de nuages au début, puis elle monte avec la spirale, toujours un peu au-dessus de la carte en face
    const camY = THREE.MathUtils.lerp(-14, 0.5, rise) + pos * DH;
    st.px += ((Math.abs(ptr.x) < 2 ? ptr.x : 0) - st.px) * (1 - Math.exp(-dt * 3));
    st.py += ((Math.abs(ptr.y) < 2 ? ptr.y : 0) - st.py) * (1 - Math.exp(-dt * 3));
    camera.position.set(st.px * 0.5, camY + st.py * 0.25, RH + (MOBILE ? 8.2 : 6.4));
    camera.lookAt(0, camY - 0.35 + (1 - rise) * 6, 0);
    // la spirale tourne : la carte « pos » vient devant (angle 0)
    cards.forEach((m, i) => {
      const a = (i - pos) * TURN, y = i * DH;
      m.position.set(Math.sin(a) * RH, y, Math.cos(a) * RH);
      m.rotation.set(0, Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z) * 0.85, 0); // face à nous, presque
      let d = Math.abs(i - pos);
      const near = Math.max(0, 1 - d);
      m.scale.setScalar(0.82 + 0.3 * near * rise);
      const u = m.material.uniforms;
      u.uHaze.value = Math.min(0.75, Math.max(0, (camera.position.distanceTo(m.position) - 6.5) / 14)) + (Math.cos(a) < 0 ? 0.25 : 0);
      u.uBend.value += (THREE.MathUtils.clamp(vel * 0.25, -1, 1) - u.uBend.value) * (1 - Math.exp(-dt * 6)); // la carte plie un peu quand on défile vite
      m.userData.h += ((st.hover === m ? 1 : 0) - m.userData.h) * (1 - Math.exp(-dt * 8)); u.uHover.value = m.userData.h;
      const gone = clamp01(1 - (pos - i - 0.35) / 0.6); // les projets déjà vus s'effacent en descendant (ils ne passent pas sous le texte)
      u.uA.value = u.uMap.value.userData.ok ? Math.min(1, 0.25 + 0.75 * (Math.cos(a) * 0.5 + 0.5) + near) * gone : 0;
      m.visible = gone > 0.01;
      m.renderOrder = Math.round(Math.cos(a) * 10) + 20;
    });
    // nuages : ils dérivent lentement ; ceux qu'on traverse s'effacent quand on est dedans
    for (const c of clouds) {
      c.position.x = c.userData.x + Math.sin(st.t * c.userData.drift + c.userData.x) * 0.8;
      const dz = Math.abs(c.position.z - camera.position.z), dy = Math.abs(c.position.y - camera.position.y);
      c.material.opacity = c.userData.front ? clamp01((dy - 0.6) / 3) * 0.95 : clamp01((dz - 2) / 6);
    }
    // infos du projet en face
    const shown = f > 0.95, act = Math.round(pos);
    info.classList.toggle('on', shown);
    hint.textContent = shown ? 'Défilez pour voir les projets · cliquez pour ouvrir' : 'Défilez pour monter';
    if (shown && act !== st.active) {
      st.active = act; const p = ALL[act];
      infoN.textContent = `${String(act + 1).padStart(2, '0')} / ${NA}`; infoName.textContent = p[0]; infoCat.textContent = p[1]; infoA.href = p[3];
      info.classList.remove('swap'); void info.offsetWidth; info.classList.add('swap');
    }
    ray.setFromCamera(ptr, camera);
    const hit = shown ? ray.intersectObjects(cards, false).find(h => h.object.material.uniforms.uA.value > 0.6) : null;
    st.hover = hit ? hit.object : null;
    cv.style.cursor = st.hover ? 'pointer' : st.drag ? 'grabbing' : 'grab';
    if (st.hover) { const p = ALL[st.hover.userData.i]; if (tipName.textContent !== p[0]) { tipName.textContent = p[0]; tipCat.textContent = p[1]; } }
    tip.classList.toggle('on', !!st.hover && !MOBILE);
    renderer.render(scene, camera);
  }
  return { renderer, resize, frame, st };
}

export function openGallery() {
  if (galState.open) return;
  if (!R) R = build();
  galState.open = true;
  R.st.target = R.st.cur = 0; R.st.active = -1; // on retombe à chaque ouverture
  document.documentElement.classList.add('gal-open');
  root.setAttribute('aria-hidden', 'false');
  R.resize();
  R.renderer.setAnimationLoop(R.frame);
  setTimeout(() => { if (galState.open) galState.full = true; }, 700); // le fond est couvert : la colline peut se reposer
  root.querySelector('.gclose').focus({ preventScroll: true });
}
export function closeGallery() {
  if (!galState.open) return;
  galState.open = false; galState.full = false;
  document.documentElement.classList.remove('gal-open');
  root.setAttribute('aria-hidden', 'true');
  tip.classList.remove('on');
  setTimeout(() => { if (!galState.open && R) R.renderer.setAnimationLoop(null); }, 800);
}
root.querySelector('.gclose').addEventListener('click', closeGallery);
addEventListener('keydown', e => { if (e.key === 'Escape') closeGallery(); });
if (new URLSearchParams(location.search).has('galerie')) addEventListener('load', () => setTimeout(openGallery, 50));
window.__gal = { openGallery, closeGallery, get R() { return R; } };
