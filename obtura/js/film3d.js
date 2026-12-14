/* Comment ça se passe : une scène 3D calculée en direct, la caméra avance avec le défilement (12/2026, v3)
   Reprend plan par plan la mise en scène de la vidéo de référence de Gabriel ; le logo Obtura flotte à la place de l'objet central.
     0 Intro        salle rose et brumeuse, paravents en treillis suspendus, sol brillant ; la caméra tourne vers la droite
     1 On en parle  fond noir, grand écran courbe lumineux (collines), colonnes dorées, établis et silhouettes à contre-jour
       (puis le logo seul dans le noir, un nuage)
     2 On dessine   panneau de ciel bleu entre deux falaises blanches, îlot de sable, deux bureaux face à face
     3 On construit salle crème, anneaux de traits suspendus, tables à dessin hautes et tabourets ; le logo pivote
     4 On l'entretient  salle sombre et dorée, escalier en spirale, deux tableaux turquoise, établis et lampes d'architecte
     5 Nos projets  salle noire, grand écran : on y dessine le logo, puis nos sites défilent ; spectateurs debout
     6 Construisons le vôtre  salle pêche, nos projets en cartes flottantes, un coussin, puis des flammes
   Chargé seulement quand la section approche ; sans WebGL ou sans animation, la page garde l'image fixe et la liste. */
import * as THREE from '../vendor/three/three.module.min.js';
import { SVGLoader } from '../vendor/three/SVGLoader.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { EffectComposer } from '../vendor/three/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../vendor/three/postprocessing/ShaderPass.js';
import { OutputPass } from '../vendor/three/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from '../vendor/three/postprocessing/Pass.js';

// flou de profondeur (comme l'objectif de la vidéo) : chaque pixel est flouté selon sa distance au point net
class DofPass extends Pass {
  constructor(taps) { super();
    this.u = { tDiffuse: { value: null }, tDepth: { value: null }, focus: { value: 6 }, amt: { value: 0 }, maxR: { value: 10 }, cn: { value: .1 }, cf: { value: 300 }, px: { value: new THREE.Vector2(1, 1) } };
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, defines: { TAPS: taps },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `#include <packing>
        uniform sampler2D tDiffuse, tDepth; uniform float focus, amt, maxR, cn, cf; uniform vec2 px; varying vec2 vUv;
        float coc(vec2 uv){ float z = -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cn, cf); return clamp(amt * abs(z - focus) / max(z, .1), 0., 1.) * maxR; }
        void main(){ vec4 c0 = texture2D(tDiffuse, vUv); float r0 = coc(vUv); if (r0 < .5) { gl_FragColor = c0; return; }
          vec3 acc = c0.rgb; float wsum = 1.;
          for (int i = 1; i < TAPS; i++) { float fi = float(i), r = sqrt(fi / float(TAPS)) * r0, a = fi * 2.39996;
            vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px; float rs = coc(uv); float w = smoothstep(r - 1.5, r, max(rs, r0 * .6));
            acc += texture2D(tDiffuse, uv).rgb * w; wsum += w; }
          gl_FragColor = vec4(acc / wsum, c0.a); }` })); }
  setSize(w, h) { this.u.px.value.set(1 / w, 1 / h); }
  render(r, wb, rb) { this.u.tDiffuse.value = rb.texture; this.u.tDepth.value = rb.depthTexture; r.setRenderTarget(this.renderToScreen ? null : wb); this.q.render(r); }
}

export function start(sec, canvas) {
  const small = matchMedia('(max-width: 760px)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  const DPR = Math.min(devicePixelRatio || 1, small ? 1.3 : 1.35);
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (!small) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), .04).texture;   // reflets réservés au métal du logo : les silhouettes restent sombres
  scene.fog = new THREE.FogExp2('#D7A68C', .05); scene.background = new THREE.Color('#D7A68C');
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 300);
  const hemi = new THREE.HemisphereLight('#FFE9D6', '#5A4030', 1); scene.add(hemi);
  const key = new THREE.DirectionalLight('#FFE2C4', 1); key.position.set(-3, 6, 8); scene.add(key);
  const back = new THREE.DirectionalLight('#FFD2A0', 1.4); back.position.set(0, 4, -10); scene.add(back); scene.add(back.target);
  back.castShadow = !small; back.shadow.mapSize.set(1024, 1024); Object.assign(back.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: .5, far: 45 }); back.shadow.bias = -.0006; back.shadow.normalBias = .02;

  // rendu « cinéma » : halo des lumières, vignettage, grain
  const crt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }); crt.depthTexture = new THREE.DepthTexture(1, 1);
  const composer = new EffectComposer(renderer, crt); composer.setPixelRatio(DPR); composer.renderTarget2.depthTexture = new THREE.DepthTexture(1, 1);
  composer.addPass(new RenderPass(scene, cam));
  const dof = new DofPass(small ? 14 : 26); composer.addPass(dof);
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .5, .62, .9); composer.addPass(bloom);
  // sols brillants : la scène est dessinée une seconde fois à l'envers (miroir au niveau du sol), en petit, puis floutée par le sol
  const reflRT = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const reflU = { tRefl: { value: reflRT.texture }, reflK: { value: .4 }, rRes: { value: new THREE.Vector2(1, 1) } }, FLOORS = [];
  const glossy = (mat, lod = 2.2, k = 1) => { mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, reflU); sh.uniforms.rLod = { value: lod }; sh.uniforms.rMul = { value: k };
    sh.fragmentShader = 'uniform sampler2D tRefl; uniform float reflK, rLod, rMul; uniform vec2 rRes;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `
      { vec2 su = gl_FragCoord.xy / rRes; vec3 rc = textureLod(tRefl, su, rLod).rgb * .55 + textureLod(tRefl, su, rLod + 1.6).rgb * .45;
        float ndv = abs(dot(normalize(vViewPosition), normal)); float fr = .3 + .7 * pow(1. - ndv, 2.5);
        #ifdef USE_FOG
        rc *= 1. - fogFactor;
        #endif
        gl_FragColor.rgb += rc * reflK * rMul * fr; }
      #include <dithering_fragment>`); }; mat.customProgramCacheKey = () => 'gl' + lod + k; return mat; };
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, vig: { value: .6 }, vel: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float t, vig; uniform vec2 vel; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec4 c = vec4(0.); for (int i = 0; i < 9; i++) c += texture2D(tDiffuse, vUv + vel * (float(i) / 8. - .5)); c /= 9.; float d = length((vUv - .5) * vec2(1.1, 1.));
        c.rgb *= mix(1., smoothstep(.95, .2, d), vig); c.rgb += (h(vUv * 1400. + fract(t) * 37.) - .5) * .035; gl_FragColor = c; }` });
  composer.addPass(grade);

  // ---------------------------------------------------------------- outils
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const std = (c, r = .85, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  const hdr = (k, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), toneMapped: false, ...o });
  const tl = new THREE.TextureLoader();
  const tex = src => { const t = tl.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const ctex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const add = (geo, mat, x, y, z, P) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); P.add(o); return o; };
  const box = (w, h, d, mat, x, y, z, P) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, P);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const halo = ctex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const glow = (P, x, y, z, sx, sy, color = '#FFD2A0', op = .8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    s.position.set(x, y, z); s.scale.set(sx, sy, 1); P.add(s); return s; };
  // bruit 3D pour les rochers et le sable
  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const n3 = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf), L = (a, b, t) => a + (b - a) * t, c = (i, j, k) => h3(xi + i, yi + j, zi + k);
    return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w); };
  const fbm = (x, y, z) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * n3(x * f, y * f, z * f); f *= 2.07; a *= .5; } return s; };

  // un décor = un groupe ; seul le décor en cours est dessiné
  // un seul monde : les décors sont posés côte à côte dans le noir, sur le même sable, et la caméra passe de l'un à l'autre sans coupure
  const sets = []; const mkSet = (x, floor, fw = 18, fd = 27, fz = -.5) => { const g = new THREE.Group(); g.position.set(x, 0, -6); scene.add(g); sets.push(g);
    if (floor) { const f = add(new THREE.PlaneGeometry(fw, fd), glossy(std(floor[0], floor[1], 0, { envMapIntensity: .25 }), floor[2] ?? 2.2, floor[3] ?? 1), 0, .006, fz, g); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; FLOORS.push(f); }
    return g; };
  const sandT = ctex(512, 512, (g, w, h) => { g.fillStyle = '#B98350'; g.fillRect(0, 0, w, h); let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, rr = 20 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, rr), c = r() < .5 ? '255,210,160' : '70,36,16', a = .05 + r() * .07;
      gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 160; i++) { const y = r() * h, x = r() * w, L = 60 + r() * 120; g.strokeStyle = r() < .5 ? 'rgba(255,220,170,.05)' : 'rgba(50,25,10,.06)'; g.lineWidth = 6 + r() * 10;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L / 2, y - 10 + r() * 20, x + L, y + r() * 10 - 5); g.stroke(); } });
  sandT.wrapS = sandT.wrapT = THREE.RepeatWrapping; sandT.repeat.set(52, 16);
  const sol = add(new THREE.PlaneGeometry(420, 130), glossy(new THREE.MeshStandardMaterial({ map: sandT, color: '#E6B585', roughness: .62, metalness: 0, envMapIntensity: 0 }), 3.2), 70, 0, -6, scene); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; FLOORS.push(sol);

  // ---------------------------------------------------------------- personnages (silhouettes réalistes, posées comme dans la vidéo)
  const UP = V(0, 1, 0);
  const torsoGeo = (() => { const pts = [[.0, 0], [.15, .0], [.165, .1], [.15, .28], [.165, .5], [.185, .72], [.19, .86], [.12, .96], [.055, 1]].map(([r, y]) => new THREE.Vector2(r, y)); return new THREE.LatheGeometry(pts, 20); })();
  const coatGeo = (() => { const pts = [[.17, 0], [.215, -.35], [.24, -.62], [.0, -.62]].map(([r, y]) => new THREE.Vector2(r, y)); return new THREE.LatheGeometry(pts, 20); })();
  const skirtGeo = (() => { const pts = [[.16, 0], [.2, -.3], [.21, -.5], [0, -.5]].map(([r, y]) => new THREE.Vector2(r, y)); return new THREE.LatheGeometry(pts, 20); })();
  const sph = new THREE.SphereGeometry(1, 16, 12);
  function limb(G, a, b, r1, r2, m) { const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, L, 10), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); G.add(o);
    const j = new THREE.Mesh(sph, m); j.scale.setScalar(r2 * 1.02); j.position.copy(b); G.add(j); }
  const C = { noir: std('#121010', .9), sombre: std('#262220', .9), gris: std('#4a4540', .9), beige: std('#a8977d', .85), blanc: std('#d9d4cc', .8), peau: std('#3a2c25', .7), cheveux: std('#141010', .9), chaussure: std('#0d0c0c', .6) };
  // poses : positions des articulations, le personnage regarde vers +z
  function pose(name, o = {}) {
    const hs = o.hs ?? .74, dh = o.dh ?? 1.02;
    const P = { P: V(0, .97, 0), N: V(0, 1.47, .01), H: V(0, 1.62, .03), E: [V(-.24, 1.18, -.02), V(.24, 1.18, -.02)], W: [V(-.25, .93, .04), V(.25, .93, .04)],
      K: [V(-.1, .52, .02), V(.1, .52, .02)], A: [V(-.1, .09, 0), V(.1, .09, 0)] };
    if (name === 'table') { P.N = V(0, 1.45, .1); P.H = V(0, 1.59, .15); P.E = [V(-.25, 1.18, .2), V(.25, 1.18, .2)]; P.W = [V(-.17, dh + .02, .4), V(.17, dh + .02, .4)]; }
    if (name === 'lean') { P.P = V(.03, .96, 0); P.N = V(.06, 1.45, .06); P.H = V(.07, 1.6, .09); P.E[1] = V(.3, 1.2, .12); P.W[1] = V(.28, dh + .02, .34); P.K[0] = V(-.12, .53, .08); P.A[0] = V(-.15, .09, -.02); }
    if (name === 'sit') { P.P = V(0, hs + .08, 0); P.N = V(0, hs + .57, .12); P.H = V(0, hs + .71, .16); P.K = [V(-.1, hs + .05, .42), V(.11, hs + .05, .42)];
      P.A = hs > .6 ? [V(-.1, .32, .32), V(.11, .32, .3)] : [V(-.1, .09, .46), V(.11, .09, .46)];
      P.E = [V(-.23, hs + .3, .24), V(.23, hs + .3, .24)]; P.W = [V(-.14, dh + .03, .46), V(.14, dh + .03, .46)]; }
    if (o.phone) { P.E[1] = V(.24, P.N.y - .22, P.N.z + .06); P.W[1] = V(.11, P.H.y - .04, P.H.z + .02); }
    if (o.head) { P.E[1] = V(.3, P.N.y + .14, P.N.z); P.W[1] = V(.1, P.H.y + .1, P.H.z - .02); }
    if (o.pockets) { P.E = [V(-.25, 1.18, -.04), V(.25, 1.18, -.04)]; P.W = [V(-.19, .97, .05), V(.19, .97, .05)]; }
    if (o.reach) { P.E[1] = V(.36, 1.3, .25); P.W[1] = V(.5, 1.28, .5); }
    return P;
  }
  function person(S, x, z, ry, name, o = {}) {
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; G.scale.setScalar(o.s ?? 1); S.add(G);
    const top = C[o.top || 'noir'], bas = C[o.bas || 'noir'], J = pose(name, o), f = !!o.f;
    // jambes, chaussures
    for (const i of [0, 1]) { const hip = J.P.clone().add(V(i ? .085 : -.085, -.02, 0)); limb(G, hip, J.K[i], f ? .075 : .085, .06, bas); limb(G, J.K[i], J.A[i], .058, .042, bas);
      const sh = add(new THREE.BoxGeometry(.09, .07, .24), C.chaussure, J.A[i].x, J.A[i].y - .04, J.A[i].z + .06, G); }
    // buste (tourné vers le cou), manteau ou jupe
    const d = new THREE.Vector3().subVectors(J.N, J.P), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
    const t = new THREE.Mesh(torsoGeo, top); t.position.copy(J.P); t.quaternion.copy(q); t.scale.set(f ? .88 : 1, L, f ? .62 : .66); G.add(t);
    if (o.coat) { const c = new THREE.Mesh(coatGeo, C[o.coat]); c.position.copy(J.P).add(V(0, .05, 0)); c.scale.set(1, name === 'sit' ? .45 : 1, .75); G.add(c); }
    if (o.skirt) { const c = new THREE.Mesh(skirtGeo, top); c.position.copy(J.P); c.scale.set(1, 1, .8); G.add(c); }
    // bras, mains
    for (const i of [0, 1]) { const S0 = J.N.clone().add(V(i ? (f ? .16 : .185) : -(f ? .16 : .185), -.07, -.01)); const arm = o.coat && !o.coatSleeve ? C[o.coat] : top;
      limb(G, S0, J.E[i], f ? .05 : .058, .046, arm); limb(G, J.E[i], J.W[i], .045, .036, arm); const hd = new THREE.Mesh(sph, C.peau); hd.scale.set(.04, .055, .03); hd.position.copy(J.W[i]); G.add(hd); }
    // cou, tête, cheveux
    limb(G, J.N, J.H.clone().add(V(0, -.07, 0)), .044, .04, C.peau);
    const hd = new THREE.Mesh(sph, C.peau); hd.scale.set(.074, .102, .088); hd.position.copy(J.H); G.add(hd);
    const hair = o.hair || (f ? 'long' : 'court');
    const cap = new THREE.Mesh(sph, C.cheveux); cap.scale.set(.08, .088, .094); cap.position.copy(J.H).add(V(0, .028, -.01)); G.add(cap);
    if (hair === 'long') { const b = new THREE.Mesh(sph, C.cheveux); b.scale.set(.1, .19, .06); b.position.copy(J.H).add(V(0, -.12, -.06)); G.add(b); }
    if (hair === 'queue') { limb(G, J.H.clone().add(V(0, .04, -.1)), J.H.clone().add(V(0, -.2, -.15)), .035, .02, C.cheveux); }
    if (hair === 'capuche') { const b = new THREE.Mesh(sph, C[o.top || 'noir']); b.scale.set(.11, .14, .12); b.position.copy(J.H).add(V(0, .0, -.03)); G.add(b); }
    PEOPLE.push({ G, name, o, type: typeOf(o, PEOPLE.length) });
    return G;
  }
  // ---------------------------------------------------------------- vrais personnages : corps, vêtements et coiffures MakeHuman (CC0, exportés avec persona3d),
  // posés ici d'après la vidéo ; les silhouettes simples ci-dessus servent le temps du chargement (ou si le chargement échoue)
  const PEOPLE = [];
  function typeOf(o, k) { if (o.f) return o.hair === 'long' ? 'f1' : 'f2';
    if (o.top === 'beige' || o.top === 'blanc') return 'h3'; if (o.coat) return 'h1'; return ['h1', 'h2', 'h1', 'h3', 'h2'][k % 5]; }
  async function loadType(id) { const b = await (await fetch(`images/film/ppl/${id}.bin`)).arrayBuffer(); const hl = new DataView(b).getUint32(4, true);
    const H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, hl))); const base = 8 + hl, sec = {}; H.secs.forEach(x => { sec[x.name] = b.slice(base + x.off, base + x.off + x.len); });
    H.parts.forEach(q => { q.P = new Int16Array(sec[q.name + '.p']); q.UV = sec[q.name + '.uv'] ? new Uint16Array(sec[q.name + '.uv']) : null; q.J = new Uint8Array(sec[q.name + '.j']); q.W = new Uint8Array(sec[q.name + '.w']);
      q.I = q.i32 ? new Uint32Array(sec[q.name + '.i']) : new Uint16Array(sec[q.name + '.i']); });
    return H; }
  const pmat = {};
  const matFor = q => pmat[q.tex || 'peau'] ??= q.kind === 'skin' ? std('#5a4236', .62) : new THREE.MeshStandardMaterial({ map: tex(`images/film/ppl/${q.tex}.webp`), color: q.kind === 'hair' ? '#8a7a70' : '#b8b2ac',
    roughness: q.kind === 'hair' ? .65 : .85, alphaTest: q.kind === 'hair' ? .4 : 0, side: q.kind === 'hair' ? THREE.DoubleSide : THREE.FrontSide });
  // une pose = la direction voulue de quelques os (repère du personnage : +z devant, +x à sa gauche) ; les autres suivent leur parent
  function poseOf(name, o, pelvisY) {
    const D = {}, both = (b, x, y, z) => { D[b + '_l'] = V(x, y, z); D[b + '_r'] = V(-x, y, z); };
    let root = V(0, 0, 0);
    both('upperarm', .17, -1, .02); both('lowerarm', .06, -1, .12);
    if (name === 'table') { D.spine_01 = V(0, .94, .34); D.neck_01 = V(0, .9, .42); D.head = V(0, 1, .12); both('upperarm', .12, -.72, .68); both('lowerarm', -.14, -.06, 1); }
    if (name === 'lean') { D.spine_01 = V(.14, .95, .22); D.upperarm_l = V(.2, -.8, .5); D.lowerarm_l = V(-.2, -.1, 1); D.thigh_r = V(-.02, -1, .06); D.calf_r = V(.08, -1, -.06); }
    if (name === 'sit') { const hs = o.hs ?? .74; root = V(0, hs + .09 - pelvisY, -.08); both('thigh', .07, -.1, 1); both('calf', .03, -1, hs > .6 ? -.28 : .08);
      D.spine_01 = V(0, .96, .26); D.neck_01 = V(0, .92, .38); both('upperarm', .14, -.62, .74); both('lowerarm', -.1, -.05, 1); }
    if (o.pockets) { both('upperarm', .2, -1, -.1); both('lowerarm', -.4, -.72, .5); }
    if (o.phone) { D.upperarm_l = V(.32, -.72, .48); D.lowerarm_l = V(-.38, .9, .1); }
    if (o.head) { D.upperarm_l = V(.72, .65, .05); D.lowerarm_l = V(-.8, .5, -.15); }
    if (o.reach) { D.upperarm_l = V(.3, -.3, .9); D.lowerarm_l = V(.12, -.08, 1); }
    return { D, root };
  }
  function bake(T, name, o) {
    const B = T.bones, M = [], pelvis = B.find(b => b.name === 'pelvis'), { D, root } = poseOf(name, o, pelvis ? pelvis.head[1] : 1);
    const Q = [], d0 = V(0, 0, 0), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
    B.forEach((b, i) => { const par = b.parent; let q = par >= 0 ? Q[par] : new THREE.Quaternion(); const want = D[b.name];
      if (want) { d0.set(b.tail[0] - b.head[0], b.tail[1] - b.head[1], b.tail[2] - b.head[2]).normalize(); q = new THREE.Quaternion().setFromUnitVectors(d0, want.clone().normalize()); }
      Q[i] = q; const rh = V(b.head[0], b.head[1], b.head[2]), ph = par >= 0 ? rh.clone().applyMatrix4(M[par]) : rh.clone().add(root);
      M[i] = new THREE.Matrix4().makeTranslation(ph.x, ph.y, ph.z).multiply(m1.makeRotationFromQuaternion(q)).multiply(m2.makeTranslation(-rh.x, -rh.y, -rh.z)); });
    const E = M.map(m => m.elements);
    return T.parts.map(q => { const N = q.P.length / 3, pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { const x = q.P[i * 3] / 12000, y = q.P[i * 3 + 1] / 12000, z = q.P[i * 3 + 2] / 12000; let ox = 0, oy = 0, oz = 0;
        for (let k = 0; k < 4; k++) { const w = q.W[i * 4 + k] / 255; if (!w) continue; const e = E[q.J[i * 4 + k]];
          ox += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); oy += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); oz += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); }
        pos[i * 3] = ox; pos[i * 3 + 1] = oy; pos[i * 3 + 2] = oz; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      if (q.UV) { const uv = new Float32Array(N * 2); for (let i = 0; i < N * 2; i++) uv[i] = q.UV[i] / 65535; g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
      g.setIndex(new THREE.BufferAttribute(q.I, 1)); g.computeVertexNormals(); return { g, m: matFor(q) }; });
  }
  function dressPeople() {
    const ids = [...new Set(PEOPLE.map(e => e.type))], cache = {};
    Promise.all(ids.map(loadType)).then(Ts => { const TY = Object.fromEntries(ids.map((id, i) => [id, Ts[i]]));
      PEOPLE.forEach(e => { const key = e.type + '|' + e.name + '|' + JSON.stringify(e.o); const parts = cache[key] ??= bake(TY[e.type], e.name, e.o);
        e.G.clear(); parts.forEach(({ g, m }) => { const me = new THREE.Mesh(g, m); me.castShadow = true; e.G.add(me); }); }); }).catch(() => {});
  }
  // ---------------------------------------------------------------- mobilier
  const BOIS = std('#33261d', .6), METAL = std('#1a1816', .45, .6), NOIRM = std('#0f0d0c', .7);
  function deskHigh(S, x, z, ry, w = 1.8, h = 1.02, m = BOIS) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; S.add(G);
    box(w, .05, .72, m, 0, h, 0, G);
    for (const s of [-1, 1]) { const leg = box(.05, h, .6, m, s * (w / 2 - .12), h / 2, 0, G); leg.rotation.z = s * .06; }
    box(w - .3, .04, .04, m, 0, .35, 0, G); return G; }
  function drafting(S, x, z, ry, w = 1.2, h = 1.04) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; S.add(G);
    const top = box(w, .03, .7, std('#5a4a3a', .6), 0, h, 0, G); top.rotation.x = -.06;
    for (const a of [-1, 1]) { box(.03, h, .03, METAL, a * (w / 2 - .06), h / 2, -.28, G); box(.03, h, .03, METAL, a * (w / 2 - .06), h / 2, .28, G); }
    box(w - .1, .025, .025, METAL, 0, .18, .28, G); return G; }
  function pedestal(S, x, z, ry) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; S.add(G);
    box(1.0, .8, .58, NOIRM, 0, .4, 0, G); box(1.08, .04, .66, NOIRM, 0, .82, 0, G); return G; }
  function stool(S, x, z, h = .74) { const G = new THREE.Group(); G.position.set(x, 0, z); S.add(G);
    add(new THREE.CylinderGeometry(.17, .17, .04, 20), METAL, 0, h, 0, G);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; limb(G, V(Math.cos(a) * .12, h, Math.sin(a) * .12), V(Math.cos(a) * .2, 0, Math.sin(a) * .2), .012, .012, METAL); }
    const ring = add(new THREE.TorusGeometry(.17, .01, 6, 24), METAL, 0, .3, 0, G); ring.rotation.x = Math.PI / 2; return G; }
  function archLamp(S, G, x, y, z, ry = 0) { const L = new THREE.Group(); L.position.set(x, y, z); L.rotation.y = ry; G.add(L);
    limb(L, V(0, 0, 0), V(0, .45, -.05), .012, .012, METAL); limb(L, V(0, .45, -.05), V(.38, .5, .05), .012, .012, METAL);
    const head = add(new THREE.ConeGeometry(.07, .12, 16, 1, true), METAL, .4, .45, .07, L); head.rotation.z = .3;
    add(new THREE.SphereGeometry(.03, 8, 6), hdr(3), .4, .41, .07, L); const gl = glow(L, .4, .38, .07, .7, .7, '#FFE2B8', .7); return L; }
  function laptop(G, x, y, z, ry = 0) { const L = new THREE.Group(); L.position.set(x, y, z); L.rotation.y = ry; G.add(L);
    box(.34, .015, .24, METAL, 0, 0, 0, L); const s = box(.34, .22, .012, hdr(1.6, { color: new THREE.Color(1.2, 1.3, 1.5) }), 0, .11, -.12, L); s.rotation.x = -.25; return L; }
  function monitor(G, x, y, z, ry = 0) { const L = new THREE.Group(); L.position.set(x, y, z); L.rotation.y = ry; G.add(L);
    box(.05, .25, .05, METAL, 0, .12, 0, L); box(.62, .38, .03, METAL, 0, .44, 0, L); box(.58, .34, .01, hdr(1.3, { color: new THREE.Color(1.1, 1.15, 1.3) }), 0, .44, .02, L); return L; }

  // ---------------------------------------------------------------- le logo (même tracé que le favicon), en métal poli doré ou argenté
  const OR = new THREE.MeshStandardMaterial({ color: '#E0B568', roughness: .22, metalness: 1, envMap: envTex, envMapIntensity: 1.1 });
  const ARGENT = new THREE.MeshStandardMaterial({ color: '#DCDCE0', roughness: .2, metalness: 1, envMap: envTex, envMapIntensity: .95 });
  let logoGeo = null, logoD = ''; const logos = [];
  function logo(S, x, y, z, h, mat) { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.position.set(x, y, z); m.userData = { h, y }; S.add(m); logos.push(m); if (logoGeo) fit(m); return m; }
  function fit(m) { m.geometry = logoGeo; const s = m.userData.h / 56; m.scale.set(s, -s, s); }
  fetch('favicon.svg').then(r => r.text()).then(t => {
    const svg = t.replace(/<style>.*?<\/style>/s, ''); logoD = (svg.match(/ d="([^"]+)"/) || [])[1] || '';
    const shapes = new SVGLoader().parse(svg).paths.flatMap(p => SVGLoader.createShapes(p));
    const g = new THREE.ExtrudeGeometry(shapes, { depth: 6, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1.2, bevelSegments: 6, curveSegments: 32 });
    g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, -c.z);
    logoGeo = g; logos.forEach(fit);
  }).catch(() => {});

  // ================================================================ 0 · intro : salle rose, paravents en treillis
  const S0 = mkSet(0, ['#4A2F23', .22, 1.6, 1.2], 18, 30, 4); S0.position.z = 10;
  const wallM = std('#C99A82', 1);
  box(18.4, 10, .2, wallM, 0, 5, -14, S0); box(.2, 10, 30, wallM, -9, 5, -2, S0);
  const lattice = (sd, w = 256, h = 400) => ctex(w, h, (g) => { let s = sd; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#FCE6CC'); gr.addColorStop(1, '#F2C9A0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7E4A2C'; const F = 10; g.fillRect(0, 0, w, F); g.fillRect(0, h - F, w, F); g.fillRect(0, 0, F, h); g.fillRect(w - F, 0, F, h);
    const cols = [0]; let x = 0; while (x < w - 40) { x += 46 + r() * 36; cols.push(Math.min(w, x)); } cols.push(w);
    cols.forEach(c => g.fillRect(c - 3, 0, 6, h));
    for (let i = 0; i < cols.length - 1; i++) { let y = 0; while (y < h - 30) { y += 34 + r() * 58; g.fillRect(cols[i], y - 3, cols[i + 1] - cols[i], 6); } } });
  const screenM = (sd, k = 1.15, c = '#FFC896') => new THREE.MeshStandardMaterial({ map: lattice(sd), emissiveMap: lattice(sd), emissive: c, emissiveIntensity: k, roughness: 1, side: THREE.DoubleSide });
  for (const [x, sd] of [[-.82, 3], [.82, 5]]) { add(new THREE.PlaneGeometry(1.55, 2.7), screenM(sd), x, 2.75, -9, S0);
    for (const dx of [-.6, .6]) add(new THREE.CylinderGeometry(.006, .006, 4, 4), METAL, x + dx, 6.1, -9, S0); }
  const lg = add(new THREE.PlaneGeometry(2.1, 2.5), screenM(7, 1), -5.4, 1.25, -8.2, S0); lg.rotation.set(0, .4, .07);
  const rg = add(new THREE.PlaneGeometry(1.9, 3.9), screenM(9, 1.7, '#FF9A55'), 6.2, 1.95, -5.2, S0); rg.rotation.y = -.55;
  glow(S0, 0, 2.8, -11.5, 16, 10, '#FFD9C0', .55); glow(S0, 0, .05, -7.5, 9, 1.6, '#FFB27A', .5); glow(S0, -1.5, .05, -1, 7, 1.2, '#FF9F5A', .45); glow(S0, 2.2, .05, 1, 5, 1, '#FF9F5A', .4);
  glow(S0, 6.2, .05, -4.6, 4, 1.4, '#FF8A40', .5);

  // ================================================================ 1 · on en parle : écran courbe, colonnes dorées, établis
  const S1 = mkSet(26, ['#24170F', .3, 1.8, 1.25], 30, 22, 1);
  const panoC = document.createElement('canvas'); panoC.width = 2048; panoC.height = 512; const pg = panoC.getContext('2d'); pg.fillStyle = '#fff'; pg.fillRect(0, 0, 2048, 512);
  const panoT = new THREE.CanvasTexture(panoC); panoT.colorSpace = THREE.SRGBColorSpace; panoT.wrapS = THREE.RepeatWrapping; panoT.repeat.x = -1; panoT.offset.x = 1;
  const im = new Image(); im.onload = () => { const w = 1150, x = (2048 - w) / 2; pg.drawImage(im, 0, im.height * .25, im.width, im.height * .75, x, 150, w, 362);
    const fade = (x0, x1, a0, a1) => { const L = pg.createLinearGradient(x0, 0, x1, 0); L.addColorStop(0, `rgba(255,250,244,${a0})`); L.addColorStop(1, `rgba(255,250,244,${a1})`); pg.fillStyle = L; pg.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), 512); };
    fade(x, x + 260, 1, 0); fade(x + w - 260, x + w, 0, 1); const T = pg.createLinearGradient(0, 120, 0, 300); T.addColorStop(0, 'rgba(255,250,244,1)'); T.addColorStop(1, 'rgba(255,250,244,0)'); pg.fillStyle = T; pg.fillRect(x, 0, w, 300);
    panoT.needsUpdate = true; }; im.src = 'images/hd/collines.webp';
  const pano = add(new THREE.CylinderGeometry(11, 11, 5.4, 96, 1, true, Math.PI - 1.02, 2.04), new THREE.MeshBasicMaterial({ map: panoT, side: THREE.BackSide, color: new THREE.Color(1.22, 1.15, 1.06), toneMapped: false }), 0, 2.7, 3, S1);
  const colT = ctex(4, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, '#FFFBF2'); r.addColorStop(.5, '#FFE0AE'); r.addColorStop(1, '#A8743A'); g.fillStyle = r; g.fillRect(0, 0, 4, 256); });
  const colM = new THREE.MeshStandardMaterial({ color: '#F3D7A6', emissive: '#FFE6BC', emissiveMap: colT, emissiveIntensity: 1.55, roughness: .35, metalness: .3 });
  seed = 21;
  for (const [a0, a1, n] of [[Math.PI + .42, Math.PI + .98, 9], [Math.PI - .98, Math.PI - .36, 9]]) for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (i + rnd() * .5) / n, r = 9.4 - rnd() * 1.6, hgt = 1 + rnd() * 3 + Math.abs(a - Math.PI) * 1.4, rad = .22 + rnd() * .3;
    add(new THREE.CylinderGeometry(rad, rad, hgt, 24), colM, Math.sin(a) * r, hgt / 2, 3 + Math.cos(a) * r, S1); }
  for (const [x, z, r] of [[-4.6, 1.2, .5], [5.2, 2.2, .45], [-1.8, 3.8, .35]]) add(new THREE.CylinderGeometry(r, r, .12, 28), colM, x, .06, z, S1);
  glow(S1, -5, .05, -3, 8, 1.6, '#FFB060', .45); glow(S1, 5, .05, -3, 8, 1.6, '#FFB060', .45); glow(S1, 0, .05, -5, 12, 1.4, '#FFE8CC', .3);
  { // établi de gauche : femme accoudée, homme assis sur un tabouret haut, homme debout
    deskHigh(S1, -2.7, 1.0, 0, 1.9); stool(S1, -2.6, 1.5); person(S1, -2.6, 1.55, Math.PI, 'sit', { dh: 1.02 });
    person(S1, -3.55, 1.25, Math.PI * .62, 'lean', { f: true, hair: 'long' }); person(S1, -1.7, 1.45, Math.PI + .75, 'table', { top: 'sombre' });
    // établi central : homme de dos, une personne assise derrière
    const d = deskHigh(S1, .45, -1.25, 0, 1.4); person(S1, -.4, -.95, Math.PI * .7, 'table'); stool(S1, .45, -1.75); person(S1, .45, -1.75, 0, 'sit', { top: 'sombre' });
    // établi de droite : homme debout derrière, écran et lampe
    const r = deskHigh(S1, 3.3, .65, 0, 1.9); monitor(r, .45, 1.045, -.1); archLamp(S1, r, -.85, 1.045, 0, .3); person(S1, 3.25, .1, 0, 'table', { reach: true });
  }
  const L1 = logo(S1, .15, 2.75, -1.5, 2.35, ARGENT);
  const cloudT = ctex(256, 128, (g) => { for (let i = 0; i < 60; i++) { const x = 40 + Math.random() * 176, y = 50 + Math.random() * 40, r = 14 + Math.random() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(240,236,232,.5)'); gr.addColorStop(1, 'rgba(240,236,232,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); } });
  

  // ================================================================ 2 · on dessine : ciel, falaises, îlot de sable
  const S2 = mkSet(53);
  const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, transparent: true, opacity: .7, depthWrite: false })); cloud.position.set(6, 3.8, -5); cloud.scale.set(3, 1.4, 1); S2.add(cloud);
  const skyT = ctex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2B5CC9'); gr.addColorStop(.32, '#6E9FE8'); gr.addColorStop(.62, '#E6EEF9'); gr.addColorStop(1, '#FFFFFF'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const rg = g.createRadialGradient(w / 2, h * .9, 0, w / 2, h * .9, w); rg.addColorStop(0, 'rgba(255,253,248,1)'); rg.addColorStop(1, 'rgba(255,253,248,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); });
  const ciel = add(new THREE.PlaneGeometry(10.5, 9.5), new THREE.MeshBasicMaterial({ map: skyT, color: new THREE.Color(1.05, 1.05, 1.05), toneMapped: false }), 0, 4.75, -7.5, S2);
  const glow2 = glow(S2, 0, 1.2, -6.8, 12, 4, '#FFF4E4', .3); glow(S2, 0, .05, 2.5, 16, 4, '#FFE2C4', .4); glow(S2, 0, .05, -2.5, 12, 3, '#FFEBD6', .3);
  const ROCHE = std('#F2E8DA', .95, 0, { emissive: '#4A3626', emissiveIntensity: .6, vertexColors: true });
  function rock(S, x, z, sx, sy, sz, sd, ry = 0) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 120, 140, false), p = g.attributes.position, v = new THREE.Vector3(), col = new Float32Array(p.count * 3);
    const cA = new THREE.Color('#FBF3E8'), cB = new THREE.Color('#E2CBB2'), cC = new THREE.Color('#B48E70'), tc = new THREE.Color();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const y = v.y + .5, th = Math.atan2(v.z, v.x), cx = Math.cos(th), cz = Math.sin(th);
      const top = .74 + .36 * fbm(cx * 1.2 + sd, cz * 1.2, 7) - .1 * Math.max(0, cx);   // sommet incliné et déchiqueté
      const yy = Math.min(y, top), strata = n3(cx * 7 + sd, yy * 1.4, cz * 7) * .6 + n3(cx * 19, yy * 3, cz * 19 + sd) * .4, ledge = Math.pow(1 - Math.abs(Math.sin(yy * 11 + fbm(cx, cz, sd) * 5)), 14) * .5;
      const r = (1 - yy * .2) * (1 - Math.pow(Math.max(0, yy - top + .14) / .14, 2.5) * .3) * (.76 + .56 * fbm(cx * 1.3 + sd, yy * 1.5, cz * 1.3) + .09 * strata + .03 * ledge + .04 * n3(cx * 11 + sd, yy * 4, cz * 11)) * (Math.hypot(v.x, v.z) > .001 ? 1 : 0);
      p.setXYZ(i, cx * r, yy - .5, cz * r);
      const shade = .45 + .6 * strata - .2 * ledge; tc.copy(cB).lerp(cA, Math.min(1, Math.max(0, shade + (yy - .3) * .5))); if (yy < .18) tc.lerp(cC, (.18 - yy) / .18 * .7);
      col[i * 3] = tc.r; col[i * 3 + 1] = tc.g; col[i * 3 + 2] = tc.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = add(g, ROCHE, x, sy * .5 - .15, z, S); m.scale.set(sx, sy, sz); m.rotation.y = ry; return m; }
  rock(S2, -3.9, -4.2, 1.45, 5.0, 1.15, 3, .4); rock(S2, 3.9, -4.6, 1.4, 4.7, 1.1, 7, -.3); rock(S2, -6.4, -6.2, 1.7, 3.2, 1.4, 11);
  { const g = new THREE.RingGeometry(.001, 1, 220, 30), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x); const R = 5.6 + 2.2 * (fbm(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6, 0) - .5) * 2;
      p.setXYZ(i, x * R, y * R * .8, (.08 + .14 * fbm(x * 3, y * 3, 1)) * (1 - ease((r - .85) / .15))); }
    g.computeVertexNormals();
    const crackT = ctex(1024, 1024, (c, w, h) => { c.fillStyle = '#7A5A42'; c.fillRect(0, 0, w, h); let sd = 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const P = []; for (let i = 0; i < 220; i++) P.push([r() * w, r() * h]);
      for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { let d1 = 1e9, d2 = 1e9; for (const [px, py] of P) { const d = (px - x) ** 2 + (py - y) ** 2; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        const e = Math.sqrt(d2) - Math.sqrt(d1); c.fillStyle = e < 3 ? 'rgba(30,18,10,.85)' : e < 9 ? 'rgba(50,32,20,.35)' : `rgba(${150 + r() * 30 | 0},${112 + r() * 20 | 0},${82 + r() * 16 | 0},.22)`; c.fillRect(x, y, 4, 4); } });
    const s = add(g, std('#B89276', 1, 0, { map: crackT, bumpMap: crackT, bumpScale: 2 }), 0, .01, -.6, S2); s.rotation.x = -Math.PI / 2; }
  { const a = pedestal(S2, -.85, .15, -.25); laptop(a, -.1, .84, .05, Math.PI); stool(S2, -1.45, .45, .66); person(S2, -1.45, .45, Math.PI / 2 - .25, 'sit', { hs: .66, dh: .84, f: true, hair: 'queue', top: 'sombre' });
    person(S2, -.55, -.35, -.25, 'table', { f: true, hair: 'long', dh: .84 });
    const b = pedestal(S2, 1.1, 0, .25); laptop(b, 0, .84, -.05, 0); archLamp(S2, b, -.35, .84, -.15, Math.PI - .4); stool(S2, 1.75, .25, .66); person(S2, 1.75, .25, -Math.PI / 2 + .25, 'sit', { hs: .66, dh: .84, top: 'sombre' }); }
  const L2 = logo(S2, -.1, 2.8, -1.4, 1.8, OR);
  const clouds2 = [[-1.6, 1.1, 6.5, 6], [1.8, 1.4, 5.5, 5], [0, .7, 4.2, 6], [3.4, .9, 3.2, 4]].map(([x, y, z, s]) => { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, transparent: true, opacity: .95, depthWrite: false, color: '#FFF4E8' }));
    c.position.set(x, y, z); c.scale.set(s * .7, s * .4, 1); S2.add(c); return c; });

  // ================================================================ 3 · on construit : salle crème, anneaux de traits
  const S3 = mkSet(78, ['#E6CFB4', .55, 3.2, .5], 30, 24, 1);
  const cyclo = add(new THREE.CylinderGeometry(12, 12, 13, 72, 1, true, Math.PI - 1.15, 2.3), new THREE.MeshBasicMaterial({ color: '#F1E2D0', side: THREE.BackSide }), 0, 6.5, 1.5, S3);
  glow(S3, 0, .6, -16, 46, 7, '#FFB463', .9); glow(S3, 0, 4, -12, 30, 14, '#FFF3E6', .35);
  const TRAIT = std('#2A2420', .7); const traits = [];
  for (let k = 0; k < 14; k++) { const r = 2.4 + k * .46 + (rnd() - .5) * .2, y = 1.7 + k * .3, n = 6 + Math.round(k * .6 + rnd() * 2);
    for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2 + rnd() * .3, span = .4 + rnd() * .45, pts = []; const am = a0 + span / 2; if ((Math.sin(am) < -.25 && Math.abs(Math.cos(am) * r) < 2.4) || (Math.sin(am) > 0 && Math.abs(Math.cos(am) * r) < 2.6)) continue;
      for (let j = 0; j <= 10; j++) { const a = a0 + span * j / 10; pts.push(V(Math.cos(a) * r, y - Math.sin(a) * .12, Math.sin(a) * r)); }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .032, 6, false); const m = add(g, TRAIT, 0, 0, -1, S3); m.userData = { n: g.index.count, at: rnd() }; g.setDrawRange(0, 0); traits.push(m); } }
  { drafting(S3, -1.6, .6, .15); stool(S3, -2.05, 1.1); person(S3, -2.05, 1.1, Math.PI - .85, 'sit', { top: 'noir', bas: 'noir' }); person(S3, -1.0, .35, -Math.PI / 2 - .35, 'table', { top: 'beige', bas: 'noir' });
    person(S3, -1.75, -.05, .1, 'stand', { f: true, hair: 'queue', top: 'sombre', s: .97 });
    drafting(S3, -3.4, -1.7, .3); person(S3, -3.85, -1.5, Math.PI / 2, 'table', { top: 'noir' }); stool(S3, -3.0, -1.25); person(S3, -3.0, -1.25, Math.PI + .3, 'sit', { top: 'gris' });
    drafting(S3, 3.0, -.3, -.1); stool(S3, 2.6, .15); person(S3, 2.6, .15, Math.PI - .25, 'sit', { f: true, hair: 'long', top: 'gris' }); stool(S3, 3.4, .15); person(S3, 3.4, .15, Math.PI + .3, 'sit', { top: 'noir' }); }
  const L3 = logo(S3, .35, 3.05, -1.1, 2.0, ARGENT);

  // ================================================================ 4 · on l'entretient : escalier en spirale, tableaux turquoise
  const S4 = mkSet(102, ['#2E1C10', .28, 1.8, 1.3], 24, 20, 0);
  const mur4 = std('#2A1B10', 1); box(22, 10, .2, mur4, 0, 5, -9.5, S4);
  for (const x of [-9, -6.8, 6.8, 9]) box(.9, 8.6, .9, std('#3A2817', .9), x, 4.3, -8.6, S4);
  const paint = sd => ctex(512, 400, (g, w, h) => { let s = sd; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9AD8C8'); gr.addColorStop(.5, '#22A396'); gr.addColorStop(1, '#D9C27A'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) { g.globalAlpha = .07 + r() * .2; g.strokeStyle = ['#0E6E72', '#EAF7F0', '#19A694', '#F4D58C', '#0A4E57'][i % 5]; g.lineWidth = 5 + r() * 28; g.beginPath(); const x = r() * w, y = r() * h;
      g.moveTo(x, y); g.bezierCurveTo(x + r() * 60 - 30, y + r() * 140, x + r() * 60 - 30, y + r() * 200, x + r() * 40 - 20, y + r() * 260); g.stroke(); } g.globalAlpha = 1; });
  const tab1 = add(new THREE.PlaneGeometry(4.6, 3.6), new THREE.MeshBasicMaterial({ map: paint(5), color: new THREE.Color(1.25, 1.25, 1.25), toneMapped: false }), -4.4, 3.6, -9.3, S4);
  const tab2 = add(new THREE.PlaneGeometry(4.6, 3.6), new THREE.MeshBasicMaterial({ map: paint(9), color: new THREE.Color(1.25, 1.25, 1.25), toneMapped: false }), 4.6, 3.6, -9.3, S4);
  glow(S4, .6, 2.6, -6.5, 9, 7, '#FFC478', .55); add(new THREE.PlaneGeometry(2.6, 6.5), hdr(3.2, { color: new THREE.Color(3.4, 2.9, 2.2) }), .5, 3.25, -9.35, S4); glow(S4, .5, 2.2, -8.6, 7, 6, '#FFE2B0', .75); glow(S4, .5, .05, -5.5, 6, 2.4, '#FFD08A', .6); glow(S4, 0, .05, -2, 14, 2.6, '#FF9F45', .6); glow(S4, 0, .05, 3, 10, 2, '#FF9F45', .35);
  const BOISE = new THREE.MeshStandardMaterial({ color: '#C8893F', roughness: .45, emissive: '#8A4A12', emissiveIntensity: .45 });
  const escalier = new THREE.Group(); escalier.position.set(.5, 0, -3.4); S4.add(escalier);
  for (let i = 0; i < 30; i++) { const a = -i * .34, y = .12 + i * .2; const st = box(1.75, .09, .6, BOISE, Math.cos(a) * 1.15, y, Math.sin(a) * 1.15, escalier); st.rotation.y = -a + Math.PI / 2;
    const rs = box(1.75, .2, .05, BOISE, Math.cos(a) * 1.15, y - .1, Math.sin(a) * 1.15, escalier); rs.rotation.y = -a + Math.PI / 2; }
  { const pts = []; for (let i = 0; i <= 60; i++) { const a = -i * .17, y = .05 + i * .1; pts.push(V(Math.cos(a) * 2.05, y, Math.sin(a) * 2.05)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .09, 6, false), BOISE, 0, 0, 0, escalier); }
  for (let i = 0; i < 5; i++) box(1.9 + i * .15, .2, .55, BOISE, 1.3, .1 + i * .2, -1.6 + i * .5 - 2.3, S4);
  { const a = deskHigh(S4, -3.7, 1.45, 0, 2.5, 1.0); archLamp(S4, a, .95, 1.025, 0, .2); stool(S4, -4.0, .95); person(S4, -4.0, .95, 0, 'sit', { phone: true, dh: 1.0 });
    person(S4, -2.1, 1.7, Math.PI / 2 + .3, 'stand', { f: true, hair: 'queue', pockets: true }); person(S4, -1.15, 1.35, -Math.PI / 2 - .2, 'stand', { pockets: true, top: 'noir', coat: 'noir' });
    const b = deskHigh(S4, -1.6, -1.7, 0, 1.2, .78); stool(S4, -1.6, -2.15, .5); person(S4, -1.6, -2.15, 0, 'sit', { hs: .5, dh: .78, top: 'blanc', coat: 'blanc', coatSleeve: true });
    person(S4, 2.6, -.9, -.35, 'stand', { f: true, top: 'blanc', coat: 'blanc', coatSleeve: true, hair: 'court' }); const c = deskHigh(S4, 3.3, -1.5, 0, 1.3, .8); stool(S4, 3.3, -1.95, .52); person(S4, 3.3, -1.95, 0, 'sit', { hs: .52, dh: .8, top: 'beige' });
    const d = deskHigh(S4, 3.6, 1.7, 0, 1.8, 1.06, NOIRM); archLamp(S4, d, -.6, 1.085, -.1, -.2); stool(S4, 4.35, 1.75); person(S4, 4.35, 1.75, -Math.PI / 2, 'sit', { dh: 1.06, coat: 'noir' }); }
  const L4 = logo(S4, .15, 2.45, -1.3, 2.2, OR);

  // ================================================================ 5 · nos projets : grand écran, on y dessine le logo puis nos sites défilent
  const S5 = mkSet(125, ['#1C120B', .32, 2, 1], 24, 20, 0);
  // l'écran incurvé : seul notre logo y apparaît, tracé puis rempli, en encre sombre sur une lumière chaude (comme l'écran de la vidéo)
  const drawC = document.createElement('canvas'); drawC.width = 2048; drawC.height = 1024; const dg = drawC.getContext('2d'); const drawT = new THREE.CanvasTexture(drawC); drawT.colorSpace = THREE.SRGBColorSpace; drawT.anisotropy = 8;
  let drawn = -1, pathLen = 0;
  function drawLogo(q, s = 0) { const key = q * 1000 + Math.round(s * 60); if (Math.abs(key - drawn) < 2) return; drawn = key;
    const cx = 960 + s * 160, gr = dg.createRadialGradient(cx, 430, 40, cx, 470, 1250);
    gr.addColorStop(0, '#FFF0D8'); gr.addColorStop(.28, '#FBC98A'); gr.addColorStop(.58, '#D27A36'); gr.addColorStop(.85, '#6E3214'); gr.addColorStop(1, '#2C1309');
    dg.fillStyle = gr; dg.fillRect(0, 0, 2048, 1024);
    const ls = dg.createLinearGradient(0, 0, 0, 1024); ls.addColorStop(0, 'rgba(40,16,6,.35)'); ls.addColorStop(.3, 'rgba(40,16,6,0)'); ls.addColorStop(.8, 'rgba(40,16,6,0)'); ls.addColorStop(1, 'rgba(40,16,6,.4)'); dg.fillStyle = ls; dg.fillRect(0, 0, 2048, 1024);
    if (logoD) { const p = new Path2D(logoD); if (!pathLen) { try { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', logoD); pathLen = el.getTotalLength() || 420; } catch (e) { pathLen = 420; } }
      const sc = 8.6 + q * .25; dg.save(); dg.translate(1024 - 32 * sc, 470 - 32 * sc); dg.scale(sc, sc);
      const a = Math.min(1, q / .62), b = Math.max(0, Math.min(1, (q - .45) / .55));
      dg.lineJoin = dg.lineCap = 'round'; dg.strokeStyle = '#2A1309'; dg.lineWidth = 1.25; dg.setLineDash([pathLen, pathLen]); dg.lineDashOffset = pathLen * (1 - a); dg.stroke(p); dg.setLineDash([]);
      if (b > 0) { dg.globalAlpha = b * b * (3 - 2 * b); dg.fillStyle = '#2A1309'; dg.fill(p); }
      dg.restore(); }
    drawT.needsUpdate = true; }
  const ecran = new THREE.Group(); ecran.position.set(1.2, 3.25, -4.2); S5.add(ecran);
  const ecranG = new THREE.PlaneGeometry(13, 6.5, 96, 1), R5 = 8.5; { const ps = ecranG.attributes.position; for (let k = 0; k < ps.count; k++) { const a = ps.getX(k) / R5; ps.setXYZ(k, R5 * Math.sin(a), ps.getY(k), R5 * (1 - Math.cos(a))); } ecranG.computeVertexNormals(); }
  const draw = add(ecranG, new THREE.MeshBasicMaterial({ map: drawT, color: new THREE.Color(1.2, 1.15, 1.1), toneMapped: false, transparent: true, side: THREE.DoubleSide }), 0, 0, 0, ecran);
  const films = [];
  glow(S5, 1.2, .05, -2.5, 12, 2, '#FFB070', .4);
  { deskHigh(S5, -.2, .4, 0, 1.6, 1.05, NOIRM); person(S5, -.8, .55, Math.PI * .85, 'lean', { f: true, hair: 'capuche', dh: 1.05 }); stool(S5, -.15, .9); person(S5, -.15, .9, Math.PI, 'sit', { dh: 1.05 });
    person(S5, .6, 1.0, Math.PI - .2, 'table', { dh: 1.05 }); person(S5, 4.6, .9, Math.PI - .4, 'stand', { head: true }); person(S5, 3.2, -.4, Math.PI + .2, 'stand', { pockets: true, f: true, hair: 'long', s: .97 }); }

  // ================================================================ 6 · construisons le vôtre : salle pêche, cartes flottantes, puis des flammes
  const S6 = mkSet(150);
  const peche = new THREE.MeshBasicMaterial({ color: '#EBC2A4' }); box(18.2, 9, .2, peche, 0, 4.5, -9, S6); box(.2, 9, 22, peche, -9, 4.5, 1, S6); box(.2, 9, 22, peche, 9, 4.5, 1, S6); box(18.2, .2, 22, peche, 0, 7, 1, S6); box(18.2, .05, 22, new THREE.MeshBasicMaterial({ color: '#E9B996' }), 0, .03, 1, S6);
  const cards = []; const shots = ['boutique', 'ville-2cv', 'vins', 'particules', 'concept-1', 'concept-2', 'concept-3', 'concept-4', 'concept-5', 'concept-6']; seed = 5;
  const grid = [[-6.6, 2.4, -5], [-4.9, 3.9, -5.8], [-3.6, 2.0, -4.2], [-2.4, 3.6, -6], [-1.1, 2.2, -5.2], [0, 3.95, -6.2], [1.1, 2.1, -4.8], [2.3, 3.5, -5.6], [3.5, 2.3, -4.4], [4.7, 3.9, -5.4], [5.9, 2.2, -4.6], [6.8, 3.5, -5.2],
    [-5.6, 1.0, -3.4], [-1.9, .95, -3.1], [2.2, 1.0, -3.0], [3.5, 1.5, .2], [-3.1, 4.9, -6.6], [2.8, 4.9, -6.6]];
  grid.forEach(([x, y, z], i) => { const w = (i === 15 ? 1.55 : .9 + rnd() * .7), h = w * .72, G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = (rnd() - .5) * .5 - x * .03; S6.add(G);
    const b = add(new THREE.PlaneGeometry(w + .08, h + .08), std('#F7F1EB', .9), 0, 0, -.005, G);
    const m = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(`images/hd/projets/${shots[i % shots.length]}.webp`), toneMapped: false }), 0, 0, 0, G);
    cards.push({ G, b, m, y, ph: rnd() * 6 }); });
  { const c = add(new THREE.CapsuleGeometry(.32, 4.6, 8, 24), std('#F3D3BC', .9), 0, .3, 2.6, S6); c.rotation.z = Math.PI / 2; c.scale.set(1, 1, 2.1); }
  const feu = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, k: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float t, k;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.02; a *= .5; } return s; }
      void main(){ vec2 p = v * vec2(4., 2.4); float q = fbm(p + vec2(0., -t * .6)); float f = fbm(p * 1.3 + q * 2.2 + vec2(t * .1, -t * 1.1));
        float flame = smoothstep(.42, .95, f * (1.3 - v.y * .5));
        vec3 c = mix(vec3(.16, .04, .01), vec3(.62, .18, .03), smoothstep(.0, .4, flame)); c = mix(c, vec3(1., .5, .12), smoothstep(.35, .7, flame)); c = mix(c, vec3(1., .86, .55), smoothstep(.75, 1., flame));
        gl_FragColor = vec4(c * 1.08, k * (.93 + .07 * flame)); }` });
  add(new THREE.PlaneGeometry(18, 9), feu, 0, 4.5, -8.85, S6); const fg = add(new THREE.PlaneGeometry(22, 9), feu, -8.85, 4.5, 1, S6); fg.rotation.y = Math.PI / 2;
  const fd = add(new THREE.PlaneGeometry(22, 9), feu, 8.85, 4.5, 1, S6); fd.rotation.y = -Math.PI / 2; const ff = add(new THREE.PlaneGeometry(18, 22), feu, 0, .06, 1, S6); ff.rotation.x = -Math.PI / 2;

  // ---------------------------------------------------------------- un seul trajet de caméra, minuté sur la vidéo (secondes sur 11,54 s)
  const DUR = 11.54;
  // [seconde, décor, position de la caméra, point regardé] (coordonnées du décor)
  const KEYS = [
    [0, S0, [0, 1.55, 5], [0, 2.4, -10]], [1.0, S0, [0, 1.55, 3.6], [0, 2.4, -10]], [1.3, S0, [.6, 1.55, 2.2], [4.5, 2.3, -8]], [1.42, S0, [2.6, 1.5, .6], [26, 2.4, -17.5]], [1.52, S0, [7, 1.45, -1], [26, 2.4, -17.5]],
    [1.62, S1, [-8.5, 1.4, 6], [2, 2.2, -3]], [1.8, S1, [-4, 1.15, 7.2], [1, 2.1, -2]], [2.1, S1, [0, 1.15, 7.4], [0, 2.15, -1.5]], [2.42, S1, [.5, 1.2, 7.0], [.2, 2.15, -1.5]], [2.6, S1, [5, 1.5, 6.4], [16, 2.5, -3]],
    [2.72, S2, [-7.2, 2.0, -.9], [-.1, 2.8, -1.4]], [2.92, S2, [-4.2, 1.5, 5.2], [-.1, 2.6, -1.4]], [3.25, S2, [-.3, 1.15, 7.2], [0, 2.5, -1.5]], [3.7, S2, [.3, 1.15, 6.6], [0, 2.5, -1.5]], [3.96, S2, [4.2, 1.6, 6.8], [-.3, 2.6, -1.4]],
    [4.08, S3, [-6.5, 1.5, 5.5], [.35, 3.0, -1.1]], [4.3, S3, [-2.2, 1.25, 7.6], [0, 2.6, -1]], [4.8, S3, [.4, 1.25, 6.6], [.2, 2.6, -1]], [5.2, S3, [2.4, 1.3, 5.4], [1, 2.6, -1]], [5.36, S3, [6.5, 1.6, 4.6], [14, 2.5, -3]],
    [5.48, S4, [-6.5, 1.45, 5.5], [-.5, 2.5, -4]], [5.8, S4, [-2.2, 1.2, 6.8], [0, 2.4, -3.5]], [6.2, S4, [0, 1.2, 7.0], [.1, 2.4, -3.5]], [6.45, S4, [.4, 1.22, 6.8], [0, 2.4, -3.5]], [6.62, S4, [4.5, 1.5, 7.5], [9, 2.2, -4]],
    [6.78, S5, [-6.5, 1.5, 6.5], [-2.5, 1.6, -2]], [6.98, S5, [-2.4, 1.5, 7.0], [1.0, 2.8, -4.2]], [7.3, S5, [.2, 1.45, 6.0], [1.1, 2.9, -4.2]], [7.55, S5, [1.6, 1.45, 5.6], [1.9, 2.9, -4.2]], [7.86, S5, [7.5, 1.6, 7], [16, 2.6, -3]],
    [8.0, S6, [-6, 1.7, 23], [2.5, 2.5, 0]], [8.3, S6, [0, 1.75, 10.5], [0, 2.7, -5]], [9.6, S6, [0, 1.75, 7.8], [0, 2.8, -5]], [11.54, S6, [.3, 1.8, 7.2], [.2, 2.8, -5]]];
  const KT = KEYS.map(k => k[0]);
  const w3 = (S, a) => V(a[0] + S.position.x, a[1], a[2] + S.position.z);
  const camC = new THREE.CatmullRomCurve3(KEYS.map(k => w3(k[1], k[2])), false, 'centripetal'), lookC = new THREE.CatmullRomCurve3(KEYS.map(k => w3(k[1], k[3])), false, 'centripetal');
  // lumière, brume et encre du titre le long du trajet
  const ATM = [
    [0, '#D9A88E', .05, 1.1, .4, .3, .45, 'w'], [1.3, '#D9A88E', .045, 1.1, .4, .3, .5, 'w'], [1.5, '#060403', .02, .3, 1.6, .2, .72, 'w'], [2.6, '#060403', .02, .3, 1.6, .2, .72, 'w'],
    [2.8, '#0E0906', .02, .7, 1.6, .3, .7, 'w'], [3.9, '#1A120C', .022, .95, 1.7, .28, .66, 'w'], [4.1, '#1A120C', .02, .9, 1.2, .2, .6, 'w'], [4.25, '#EBD3BA', .026, 1.6, .5, .15, .35, 'n'],
    [5.3, '#EBD3BA', .026, 1.6, .5, .15, .35, 'n'], [5.45, '#130C08', .022, .45, 1.8, .36, .7, 'w'], [6.6, '#130C08', .022, .45, 1.8, .36, .7, 'w'], [6.8, '#060504', .02, .2, 1.2, .35, .75, 'w'],
    [7.85, '#060504', .02, .2, 1.2, .35, .75, 'w'], [8.1, '#EEC6A6', .03, 1.5, .5, .2, .4, 'n'], [11.54, '#EEC6A6', .03, 1.5, .5, .2, .4, 'n']];
  // chaque décor anime ses objets sur son propre temps
  const span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const fa = new THREE.Color(), fb = new THREE.Color(), fb2 = new THREE.Vector3(), tmpV = new THREE.Vector3(), mv = new THREE.Vector2(), prevVP = new THREE.Matrix4(), look = new THREE.Vector3(), focus = new THREE.Vector3();
  let started = false;
  // ombres portées : seulement les petits objets (personnages, meubles), pas les murs
  sets.forEach(g => g.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o.geometry) { o.geometry.computeBoundingSphere(); const sc = Math.max(o.scale.x, o.scale.y, o.scale.z);
    if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius * sc < 2.2) o.castShadow = true; } }));

  dressPeople();
  let cur = 0, tgt = 0, w = 0, h = 0, t0 = performance.now(), last = 0, ink = 'w';
  const resize = () => { const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height;
    renderer.setSize(w, h, false); composer.setSize(w, h); const db = renderer.getDrawingBufferSize(new THREE.Vector2()); reflU.rRes.value.copy(db); reflRT.setSize(Math.round(db.x / 2), Math.round(db.y / 2));
    dof.u.maxR.value = (small ? 7 : 11) * DPR; cam.aspect = w / h; cam.fov = h > w * 1.05 ? 64 : 44; cam.updateProjectionMatrix(); };
  function renderRefl() {
    if (reflU.reflK.value < .01) return;
    FLOORS.forEach(f => { f.userData.v = f.visible; f.visible = false; }); const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    scene.scale.y = -1; scene.updateMatrixWorld(); renderer.setRenderTarget(reflRT); renderer.render(scene, cam); renderer.setRenderTarget(null);
    scene.scale.y = 1; scene.updateMatrixWorld(); renderer.shadowMap.autoUpdate = au; FLOORS.forEach(f => { f.visible = f.userData.v; }); }
  function frame(p, time) {
    const t = p * DUR, tall = h > w * 1.05;
    let i = 0; while (i < KT.length - 2 && t >= KT[i + 1]) i++;
    const f = Math.min(1, Math.max(0, (t - KT[i]) / (KT[i + 1] - KT[i]))), uu = (i + f) / (KT.length - 1);
    camC.getPoint(uu, cam.position); lookC.getPoint(uu, look);
    look.y += (tall ? .55 : .35) * span(t, 1.2, 1.5);   // le sujet sous le titre centré
    cam.position.y += Math.sin(time * .5) * .01; cam.position.x += Math.sin(time * .37) * .012; cam.lookAt(look);
    // ne dessiner que les décors proches
    sets.forEach(g => { g.visible = Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z) < 30; });
    // brume, lumières, halo, vignettage
    let j = 0; while (j < ATM.length - 2 && t >= ATM[j + 1][0]) j++;
    const A = ATM[j], B = ATM[j + 1], k = Math.min(1, Math.max(0, (t - A[0]) / (B[0] - A[0])));
    fa.set(A[1]).lerp(fb.set(B[1]), k); scene.fog.color.copy(fa); scene.background.copy(fa); scene.fog.density = A[2] + (B[2] - A[2]) * k;
    hemi.intensity = A[3] + (B[3] - A[3]) * k; key.intensity = hemi.intensity * .9; back.intensity = A[4] + (B[4] - A[4]) * k;
    bloom.strength = A[5] + (B[5] - A[5]) * k; grade.uniforms.vig.value = A[6] + (B[6] - A[6]) * k; grade.uniforms.t.value = time; ink = k < .5 ? A[7] : B[7];
    // le contre-jour (et ses ombres) suit le décor regardé
    let near = sets[0], dm = 1e9; sets.forEach(g => { const d = Math.hypot(g.position.x - look.x, g.position.z - look.z); if (d < dm) { dm = d; near = g; } });
    focus.set(near.position.x, 0, near.position.z - 1); back.target.position.copy(focus); back.position.set(focus.x - 2, 9, focus.z - 12);
    // point net et sol brillant, décor par décor (valeurs prises sur la vidéo)
    const si = sets.indexOf(near), FOC = [null, L1, L2, L3, L4, ecran], DA = [1.1, .55, 1.15, 1.45, 1.3, 1.35, 1.2], RK = [.3, .6, .14, .3, .65, .45, .2];
    if (FOC[si]) FOC[si].getWorldPosition(tmpV); else tmpV.copy(look);
    const fd = Math.max(1, tmpV.sub(cam.position).dot(cam.getWorldDirection(fb2)));
    const sm = window.__filmSnap || window.__filmExport ? 1 : .12;
    dof.u.focus.value += (fd - dof.u.focus.value) * sm; dof.u.amt.value += ((DA[si] ?? 1.3) - dof.u.amt.value) * sm; reflU.reflK.value += ((RK[si] ?? .3) - reflU.reflK.value) * sm;
    dof.u.cn.value = cam.near; dof.u.cf.value = cam.far;
    // ce qui bouge
    const bob = Math.sin(time * .9) * .04;
    let u = span(t, 1.5, 2.7); L1.rotation.y = -.6 + u * 1.6 + Math.sin(time * .3) * .05; L1.position.y = L1.userData.y + bob;
    u = span(t, 2.65, 4.0); L2.rotation.y = 1.4 - u * 1.9; L2.position.y = L2.userData.y + bob; cloud.position.x = 6 - u * 1.5; cloud.material.opacity = .7 * (1 - span(t, 2.85, 3.1));
    clouds2.forEach(c => { c.visible = false; });
    u = span(t, 4.0, 5.4); L3.rotation.y = Math.PI / 2 * (1 - ease(u / .5)) + (u > .5 ? -(u - .5) * 1.2 : 0); L3.position.y = L3.userData.y + bob;
    traits.forEach(m => { const q = ease((u * 1.8 - m.userData.at * .6)); m.geometry.setDrawRange(0, Math.floor(m.userData.n * q / 3) * 3); });
    u = span(t, 5.4, 6.7); L4.rotation.y = -1.1 + u * 1.5; L4.position.y = L4.userData.y + bob;
    u = span(t, 6.8, 7.9); drawLogo(ease(u / .42), u); draw.material.opacity = 1; draw.material.color.setScalar(1.15 * ease(span(t, 6.74, 6.92)));
    cyclo.material.color.set('#2A1A10').lerp(fb.set('#F1E2D0'), ease(span(t, 4.1, 4.3)));
    // chaque décor s'allume quand la caméra arrive, comme dans la vidéo
    pano.material.color.setRGB(1.22, 1.15, 1.06).multiplyScalar(.04 + .96 * ease(span(t, 1.55, 1.75)));
    const k2 = ease(span(t, 2.79, 2.95)); ciel.material.color.setScalar(.02 + 1.03 * k2); glow2.material.opacity = .3 * k2; ROCHE.emissiveIntensity = .6 * k2; ROCHE.color.set('#F2E8DA').multiplyScalar(.15 + .85 * k2);
    const k4 = .05 + .95 * ease(span(t, 5.58, 5.76)); tab1.material.color.setScalar(1.25 * k4); tab2.material.color.setScalar(1.25 * k4);
    films.forEach((m, i) => { const c = .3 + i * .17, o = ease((u - c) / .05) * (i === films.length - 1 ? 1 : 1 - ease((u - c - .17) / .05)); m.material.opacity = o; m.scale.setScalar(1 + (u - c) * .12); });
    const fk = ease(span(t, 10.0, 10.9)); feu.uniforms.t.value = time; feu.uniforms.k.value = fk;
    cards.forEach(c => { c.G.position.y = c.y + Math.sin(time * .5 + c.ph) * .05; c.m.material.color.setScalar(1 - fk * .82); c.b.material.color.set('#F7F1EB').lerp(fb.set('#3A1E10'), fk * .7); });
    if (fk > .45) ink = 'w';
    // flou de mouvement d'après le déplacement de l'image
    cam.updateMatrixWorld(); const fw = cam.getWorldDirection(tmpV).multiplyScalar(8).add(cam.position).applyMatrix4(prevVP);
    if (started && fw.z < 1) mv.set(fw.x * .5, fw.y * .5).clampLength(0, .05); else mv.set(0, 0);
    grade.uniforms.vel.value.lerp(mv, .6); started = true; prevVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (!window.__filmNoRender) { renderRefl(); composer.render(); }
  }
  if (window.__filmExport) window.__film = { THREE, scene, cam, sets, frame, L1, L2, L3, L4, pano, ciel, glow2, ROCHE, cyclo, tab1, tab2, draw, films, cards, traits, feu, cloud, sol, hemi, drawC, drawLogo, key, back, PEOPLE, DUR, renderer, composer, dof, reflU, bloom };   // export Blender (outil interne)
  return {
    set(p) { tgt = p; },
    get busy() { return Math.abs(tgt - cur) > .004; },
    get ink() { return ink; },
    tick(now) {
      resize();
      const dt = last ? Math.min(.1, (now - last) / 1000) : .016; last = now;
      // vitesse plafonnée : la caméra avance au plus d'une seconde de film par seconde, même si on défile très vite
      const VMAX = 1 / DUR, mv = Math.max(-VMAX * dt, Math.min(VMAX * dt, (tgt - cur) * (1 - Math.exp(-dt * 4.2))));
      cur += mv; if (Math.abs(tgt - cur) < .00005 || window.__filmSnap) cur = tgt;
      frame(Math.min(.9999, Math.max(0, cur)), (now - t0) / 1000);
    }
  };
}
