// Galerie de tous les projets : un puits de cartes courbes. Tout se fait au défilement :
// on tombe de haut au milieu du puits jusqu'au fond, au niveau d'une petite personne debout dans une lumière bleue,
// puis les projets défilent un par un derrière elle, devant la caméra. Clic sur une carte = ouvrir le site.
// Écrit pour Obtura avec Three.js seul ; deuxième petit moteur créé à la première ouverture.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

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

// le défilement de la galerie : 0 → FALL = la chute, FALL → 1 = les projets un par un
const SCREENS = 3 + NA * 0.45;        // longueur, en hauteurs d'écran
const FALL = 3 / SCREENS;
const VMAX = 1.5;                     // écrans par seconde, comme la page
let R = null;

function build() {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !MOBILE, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x05060c, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 200);
  camera.rotation.order = 'YXZ';
  const loader = new THREE.TextureLoader();
  const tex = ALL.map(p => { const t = loader.load(`img/${p[2]}.webp`, t => { t.userData.ok = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });

  // carte courbe : un morceau de cylindre vu de l'intérieur
  const cardMat = (t) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: true,
    uniforms: { uMap: { value: t }, uA: { value: 1 }, uLit: { value: 0.7 }, uHover: { value: 0 }, uAsp: { value: 1.6 } },
    vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv = vec2(1. - uv.x, uv.y); vec4 mv = modelViewMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uA, uLit, uHover, uAsp; varying vec2 vUv; varying float vD;
      float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      void main(){
        vec2 p = (vUv - .5) * vec2(uAsp, 1.);
        float d = rbox(p, vec2(uAsp, 1.) * .5, .04);
        float a = (1. - smoothstep(-.006, .006, d)) * uA;
        if (a < .01) discard;
        vec3 c = texture2D(uMap, (vUv - .5) * (1. - uHover * .04) + .5).rgb;
        float fog = exp(-vD * .055);                       // le fond du puits se perd dans le noir
        c *= mix(.12, 1., fog) * (uLit + uHover * .25);
        c += vec3(.25, .45, 1.) * (1. - smoothstep(0., .02, -d)) * .12;  // fin liseré bleuté
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
  const curved = (r, h, theta) => new THREE.CylinderGeometry(r, r, h, 20, 1, true, -theta / 2, theta);

  // le puits : des anneaux tous pareils, 16 cartes chacun (tous les projets), posés en quinconce.
  // L'anneau du bas, à hauteur des yeux, est le même que les autres : c'est lui qui tourne au défilement.
  const RW = 7, STEP = Math.PI * 2 / NA, CH = 1.5, CW = STEP * 0.88, DY = 1.85, Y0 = 2.3;
  const NR = MOBILE ? 14 : 18;
  const PZ = -4; // la personne s'avance vers le mur : les cartes sont grandes et proches
  const cardGeo = curved(RW, CH, CW);
  const shared = tex.map(t => cardMat(t));
  // l'anneau du bas : 16 cartes séparées (survol, clic, carte choisie qui avance)
  const bottom = new THREE.Group(); bottom.position.y = Y0; scene.add(bottom);
  for (let i = 0; i < NA; i++) {
    const m = new THREE.Mesh(cardGeo, cardMat(tex[i]));
    m.rotation.y = Math.PI + i * STEP; m.userData.i = i; m.userData.ry = m.rotation.y;
    bottom.add(m);
  }
  const bcards = bottom.children;
  // les anneaux du dessus, en quinconce, fusionnés par image : 16 dessins au lieu de ~270 (téléphone)
  const upper = new THREE.Group(); scene.add(upper);
  {
    const parts = tex.map(() => []), mtx = new THREE.Matrix4(), rot = new THREE.Matrix4();
    for (let j = 1; j < NR; j++) {
      const base = j * STEP * 0.5 + (j % 3) * 0.13;
      for (let i = 0; i < NA; i++) {
        const k = (i + j * 5) % NA;
        mtx.makeTranslation(0, Y0 + j * DY, 0).multiply(rot.makeRotationY(base + Math.PI + i * STEP));
        parts[k].push(cardGeo.clone().applyMatrix4(mtx));
      }
    }
    parts.forEach((ps, k) => { const m = new THREE.Mesh(mergeGeometries(ps), shared[k]); m.frustumCulled = false; upper.add(m); });
  }
  // le sol : une flaque de lumière bleue, la personne au milieu et son ombre
  const lc = document.createElement('canvas'); lc.width = lc.height = 256;
  const lg = lc.getContext('2d'), gr = lg.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(120,170,255,1)'); gr.addColorStop(0.35, 'rgba(45,95,230,.75)'); gr.addColorStop(0.75, 'rgba(15,30,90,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  lg.fillStyle = gr; lg.fillRect(0, 0, 256, 256);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4.6, 64), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = PZ; scene.add(floor);
  const shc = document.createElement('canvas'); shc.width = shc.height = 128;
  const sg = shc.getContext('2d'), sgr = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  sgr.addColorStop(0, 'rgba(0,0,10,.85)'); sgr.addColorStop(1, 'rgba(0,0,10,0)'); sg.fillStyle = sgr; sg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.set(0.8, 1.9, 1); shadow.position.set(0, 0.005, PZ + 0.7); scene.add(shadow);
  // la personne : un vrai modèle humain (Michelle, Mixamo, des exemples de Three.js), debout, de dos.
  // Le modèle est livré bras en croix : on baisse les bras une fois au chargement, puis elle respire doucement.
  let breathe = null;
  const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _ax = new THREE.Vector3();
  function turnWorld(bone, ax, ang) { // tourne un os autour d'un axe du monde
    bone.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(_pq); bone.getWorldQuaternion(_wq);
    _q.setFromAxisAngle(_ax.copy(ax).normalize(), ang);
    bone.quaternion.copy(_pq.invert().multiply(_q).multiply(_wq));
    bone.updateWorldMatrix(false, true);
  }
  const choix = ['personne.glb', null, Math.PI]; // Michelle, choisie par gab
  let mixer = null;
  new GLTFLoader().loadAsync('models/' + choix[0]).then(g => {
    const p = g.scene;
    // ses vraies matières, passées en sombre (couleurs ternies et assombries) + léger contour bleu-violet
    const dark = m => { m.envMapIntensity = 0.25; m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float lum = dot(diffuseColor.rgb, vec3(.299, .587, .114));
        diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, .55) * .42 * vec3(.9, .93, 1.1);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fr = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.);
        totalEmissiveRadiance += mix(vec3(.22, .42, 1.), vec3(.72, .32, 1.), normal.x * .5 + .5) * fr * .6;`);
    }; m.needsUpdate = true; };
    p.traverse(o => { if (o.isMesh) { o.frustumCulled = false; [].concat(o.material).forEach(dark); } });
    const bone = n => p.getObjectByName('mixamorig' + n) || p.getObjectByName(n);
    const clip = choix[1] && g.animations.find(c => c.name === choix[1]);
    if (clip) { mixer = new THREE.AnimationMixer(p); mixer.clipAction(clip).play(); mixer.update(0); }
    const L = bone('LeftArm'), Rr = bone('RightArm');
    if (!clip && L && Rr) {
      // bras le long du corps, quelle que soit la pose livrée (croix ou A)
      p.updateMatrixWorld(true);
      const a = new THREE.Vector3(), b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
      for (const [up, fo] of [[L, bone('LeftForeArm')], [Rr, bone('RightForeArm')]]) {
        up.getWorldPosition(a); fo.getWorldPosition(b); b.sub(a);
        const out = Math.sign(b.x) || 1;
        const cur = Math.atan2(b.y, b.x), want = Math.atan2(-1, out * 0.22);
        turnWorld(up, Z, want - cur);
        turnWorld(fo, new THREE.Vector3(1, 0, 0), -0.25);
      }
    }
    p.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(p), h = box.max.y - box.min.y;
    p.scale.setScalar(1.7 / h); p.position.y = -box.min.y * 1.7 / h; p.position.z = PZ;
    p.rotation.y = choix[2]; // regarde les projets, dos à nous
    scene.add(p);
    const sp = bone('Spine1'), hd = bone('Head');
    const q0 = sp ? sp.quaternion.clone() : null, h0 = hd ? hd.quaternion.clone() : null;
    breathe = (t, dt) => {
      if (mixer) { mixer.update(dt); return; }
      if (sp) { sp.quaternion.copy(q0); sp.rotateX(Math.sin(t * 1.6) * 0.015); }
      if (hd) { hd.quaternion.copy(h0); hd.rotateY(Math.sin(t * 0.37) * 0.06); hd.rotateX(-0.12); }
    };
  }).catch(() => {});
  const spot = new THREE.SpotLight(0x7aa4ff, 60, 22, 0.42, 0.85, 1.2); spot.position.set(0, 10, PZ + 0.6); spot.target.position.set(0, 0, PZ); scene.add(spot, spot.target);
  const rim = new THREE.DirectionalLight(0x9db8ff, 0.9); rim.position.set(0, 3, -5); scene.add(rim); // liseré : la lumière des cartes devant lui
  scene.add(new THREE.HemisphereLight(0x3a5fc0, 0x050510, 0.5));

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(9, 9);
  const st = { target: 0, cur: 0, hover: null, t: 0, px: 0, py: 0, drag: null, active: -1, idle: 0 };
  const lenPx = () => SCREENS * innerHeight;
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 68 : 55; camera.updateProjectionMatrix(); }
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
    const one = lenPx() * (1 - FALL) / (NA - 1);
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); push(one); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); push(-one); }
  });
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; st.t += dt; st.idle += dt;
    // à l'arrêt, on se cale doucement sur le projet le plus proche
    const L = lenPx(), one = L * (1 - FALL) / (NA - 1);
    if (st.idle > 0.35 && st.target > L * FALL + 1 && !st.drag) {
      const k = Math.round((st.target - L * FALL) / one); st.target += (L * FALL + k * one - st.target) * (1 - Math.exp(-dt * 5));
    }
    const lim = VMAX * innerHeight * dt;
    st.cur += Math.max(-lim, Math.min(lim, (st.target - st.cur) * (1 - Math.pow(1 - 0.14, dt * 60))));
    const s = REDUCED ? Math.max(FALL, st.cur / L) : st.cur / L;
    // la chute : au centre du puits, tête en bas, en tournant un peu ; on se redresse en arrivant au niveau de la personne
    const f = clamp01(s / FALL), e = 1 - Math.pow(1 - f, 2.2);
    const top = Y0 + NR * DY + 3;
    const land = smooth(0.55, 1, f);
    const camY = top + (2.25 - top) * e;
    camera.position.set(0, camY, PZ + (MOBILE ? 3.6 : 3.1) * land); // on tombe juste au-dessus d’elle
    const pitch = -88 + 81 * Math.pow(land, 1.3);
    const yaw = (1 - e) * 1.4;
    // au fond, le regard suit un peu la souris
    st.px += ((Math.abs(ptr.x) < 2 ? ptr.x : 0) - st.px) * (1 - Math.exp(-dt * 3));
    st.py += ((Math.abs(ptr.y) < 2 ? ptr.y : 0) - st.py) * (1 - Math.exp(-dt * 3));
    camera.rotation.set((pitch + st.py * 3 * land) * Math.PI / 180, yaw - st.px * 0.06 * land, 0);
    camera.updateMatrixWorld();
    upper.rotation.y += 0.025 * dt; // le puits tourne lentement
    if (breathe) breathe(st.t, dt);
    // les projets passent un par un derrière la personne
    const q = clamp01((s - FALL) / (1 - FALL)), pos = q * (NA - 1);
    bottom.rotation.y = -pos * STEP; // l'anneau du bas : la carte du projet « pos » passe devant nous
    const act = Math.round(pos);
    bcards.forEach((m, i) => {
      let d = Math.abs(i - pos); d = Math.min(d, NA - d);
      const u = m.material.uniforms;
      const f = land * Math.max(0, 1 - d * 1.2) ** 2;  // 1 = la carte choisie
      u.uLit.value = 0.3 + 0.75 * Math.max(0, 1 - d * 0.9) ** 1.5;
      // elle avance vers nous et grandit un peu
      const ry = m.userData.ry; m.position.set(-Math.sin(ry) * f * 2.2, f * 0.1, -Math.cos(ry) * f * 2.2); m.scale.setScalar(1 + f * 0.12);
      m.renderOrder = f > 0.5 ? 2 : 0;
      m.userData.h = (m.userData.h || 0) + (((st.hover === m) ? 1 : 0) - (m.userData.h || 0)) * (1 - Math.exp(-dt * 8));
      u.uHover.value = m.userData.h;
      u.uA.value = u.uMap.value.userData.ok ? 1 : 0;
    });
    for (const m of shared) { m.uniforms.uA.value = m.uniforms.uMap.value.userData.ok ? 1 : 0; m.uniforms.uLit.value = 0.7 - 0.38 * land; } // le reste s'assombrit au fond
    // infos du projet en face
    const shown = land > 0.9;
    info.classList.toggle('on', shown);
    hint.textContent = shown ? 'Défilez pour voir les projets · cliquez pour ouvrir' : 'Défilez pour descendre';
    if (shown && act !== st.active) {
      st.active = act; const p = ALL[act];
      infoN.textContent = `${String(act + 1).padStart(2, '0')} / ${NA}`; infoName.textContent = p[0]; infoCat.textContent = p[1]; infoA.href = p[3];
      info.classList.remove('swap'); void info.offsetWidth; info.classList.add('swap');
    }
    // survol
    ray.setFromCamera(ptr, camera);
    const hit = shown ? ray.intersectObjects(bcards, false)[0] : null;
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
