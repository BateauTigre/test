// Galerie de tous les projets : un champ d'images sans fin qu'on traverse en profondeur.
// Écrit pour Obtura (aucun code de React Bits Pro) : Three.js seul, un deuxième petit moteur créé à la première ouverture.
// Molette, glisser du doigt ou flèches = avancer / reculer ; survol = nom du projet ; clic = ouvrir le site.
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

export const galState = { open: false, full: false };
const MOBILE = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.querySelector('.gal'), cv = root.querySelector('canvas');
const tip = root.querySelector('.gtip'), tipName = tip.querySelector('b'), tipCat = tip.querySelector('small');
let R = null; // moteur, créé à la première ouverture

function build() {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !MOBILE, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const loader = new THREE.TextureLoader();
  const DZ = MOBILE ? 3.0 : 2.4;                 // écart en profondeur entre deux images
  const COPIES = 2, N = ALL.length * COPIES, L = N * DZ; // longueur d'une boucle
  const geo = new THREE.PlaneGeometry(1, 1, 1, 1);
  const tex = ALL.map(p => { const t = loader.load(`img/${p[2]}.webp`, t => { t.userData.ok = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  const planes = [];
  for (let i = 0; i < N; i++) {
    const k = (i * 7) % ALL.length; // ordre mélangé, sans deux copies côte à côte
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uMap: { value: tex[k] }, uA: { value: 0 }, uHover: { value: 0 }, uAsp: { value: 1.6 }, uBend: { value: 0 } },
      vertexShader: `varying vec2 vUv; uniform float uBend; void main(){ vUv = uv; vec3 p = position; p.z += sin(uv.x * 3.14159) * uBend; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uA, uHover, uAsp; varying vec2 vUv;
        float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
        void main(){
          vec2 p = (vUv - .5) * vec2(uAsp, 1.);
          float d = rbox(p, vec2(uAsp, 1.) * .5, .035);
          float a = (1. - smoothstep(-.004, .004, d)) * uA;
          if (a < .003) discard;
          vec2 uv = (vUv - .5) * (1. - uHover * .05) + .5;   // au survol, l'image avance un peu dans son cadre
          vec3 c = texture2D(uMap, uv).rgb;
          c = mix(c, vec3(dot(c, vec3(.299, .587, .114))), .18 * (1. - uHover)) * (.88 + .12 * uHover);
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(geo, m);
    // autour du couloir central, jamais dessus : on passe entre les images
    const ang = rnd() * Math.PI * 2 + i * 2.39996, rad = (MOBILE ? 0.75 : 1.5) + rnd() * (MOBILE ? 0.9 : 1.6);
    mesh.userData = { k, z0: i * DZ, x: Math.cos(ang) * rad * 1.35, y: Math.sin(ang) * rad * 0.8, s: (MOBILE ? 1.45 : 2.0) * (0.85 + rnd() * 0.35), tilt: (rnd() - 0.5) * 0.12, h: 0 };
    mesh.renderOrder = 1; scene.add(mesh); planes.push(mesh);
  }
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(9, 9);
  const st = { travel: 0, vel: 0, k: 0, hover: null, t: 0, px: 0, py: 0, drag: null };
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 62 : 50; camera.updateProjectionMatrix(); }
  addEventListener('resize', () => { if (galState.open) resize(); });
  root.addEventListener('wheel', e => { e.preventDefault(); st.vel += Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode === 1 ? 30 : 1))) * 0.01; }, { passive: false });
  root.addEventListener('pointermove', e => {
    ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    tip.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 18}px)`;
    if (st.drag) { const dy = e.clientY - st.drag.y; st.vel += -dy * 0.02; st.drag.y = e.clientY; if (Math.abs(e.clientY - st.drag.y0) > 8) st.drag.moved = true; }
  });
  root.addEventListener('pointerdown', e => { if (e.target === cv) st.drag = { y: e.clientY, y0: e.clientY, moved: false }; });
  addEventListener('pointerup', () => { setTimeout(() => { st.drag = null; }, 0); });
  cv.addEventListener('click', () => { if (st.drag && st.drag.moved) return; if (st.hover) open(ALL[st.hover.userData.k][3], '_blank', 'noopener'); });
  addEventListener('keydown', e => { if (!galState.open) return; if (e.key === 'ArrowDown' || e.key === 'PageDown') st.vel += 2.5; if (e.key === 'ArrowUp' || e.key === 'PageUp') st.vel -= 2.5; });
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; st.t += dt;
    st.k += ((galState.open ? 1 : 0) - st.k) * (1 - Math.exp(-dt * 3));
    // avance : dérive lente + élan de la molette, amorti
    st.vel = Math.max(-14, Math.min(14, st.vel)) * Math.exp(-dt * 2.4);
    st.travel += (st.vel + (REDUCED ? 0 : 0.55)) * dt * 1;
    st.px += (ptr.x * (Math.abs(ptr.x) < 2 ? 1 : 0) - st.px) * (1 - Math.exp(-dt * 3));
    st.py += (ptr.y * (Math.abs(ptr.y) < 2 ? 1 : 0) - st.py) * (1 - Math.exp(-dt * 3));
    camera.position.set(st.px * 0.35, st.py * 0.22, 0);
    camera.rotation.set(st.py * 0.05, -st.px * 0.07, 0);
    camera.updateMatrixWorld();
    const enter = 1 - Math.pow(1 - st.k, 3);
    for (const m of planes) {
      const u = m.userData;
      const d = ((u.z0 - st.travel) % L + L) % L; // distance devant nous, de 0 à L : elles reviennent au fond quand on les dépasse
      const z = -d - 0.6 - (1 - enter) * 12;
      const tex = m.material.uniforms.uMap.value, img = tex.image;
      const asp = img && img.width ? img.width / img.height : 1.6;
      m.material.uniforms.uAsp.value = asp;
      m.scale.set(u.s * asp * 0.62, u.s * 0.62, 1);
      m.position.set(u.x, u.y, z);
      m.rotation.set(0, -u.x * 0.06, u.tilt);
      const far = 1 - THREE.MathUtils.smoothstep(d, L * 0.3, L * 0.55), near = THREE.MathUtils.smoothstep(d, 0.2, 2.2);
      m.material.uniforms.uA.value = far * near * enter * (tex.userData.ok ? 1 : 0);
      u.h += ((st.hover === m ? 1 : 0) - u.h) * (1 - Math.exp(-dt * 8));
      m.material.uniforms.uHover.value = u.h;
      m.material.uniforms.uBend.value += (Math.max(-0.25, Math.min(0.25, -st.vel * 0.08)) - m.material.uniforms.uBend.value) * 0.1;
      m.visible = m.material.uniforms.uA.value > 0.003;
    }
    // survol
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(planes.filter(m => m.visible && m.material.uniforms.uA.value > 0.5), false)[0];
    st.hover = hit ? hit.object : null;
    cv.style.cursor = st.hover ? 'pointer' : 'grab';
    if (st.hover) { const p = ALL[st.hover.userData.k]; if (tipName.textContent !== p[0]) { tipName.textContent = p[0]; tipCat.textContent = p[1]; } }
    tip.classList.toggle('on', !!st.hover && !MOBILE);
    renderer.render(scene, camera);
    if (!galState.open && st.k < 0.01) { renderer.setAnimationLoop(null); last = 0; }
  }
  return { renderer, resize, frame, st };
}

export function openGallery() {
  if (galState.open) return;
  if (!R) R = build();
  galState.open = true;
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
}
root.querySelector('.gclose').addEventListener('click', closeGallery);
addEventListener('keydown', e => { if (e.key === 'Escape') closeGallery(); });
if (new URLSearchParams(location.search).has('galerie')) addEventListener('load', () => setTimeout(openGallery, 50));
window.__gal = { openGallery, closeGallery, get R() { return R; } };
