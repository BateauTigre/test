/* Les deux carrés du logo en métal, rendus en direct. L'image est pilotée par site.js : pose(t), t de 0 à 3 (un chapitre par unité). */
import * as T from './vendor/three.module.min.js';
const mix = (a, b, t) => a + (b - a) * t, borne = v => Math.min(1, Math.max(0, v)), doux = x => x * x * x * (x * (x * 6 - 15) + 10);

function cadre(cote, barre, prof, mat) { // jonc carré : une section bombée balayée le long d'un carré aux angles à peine adoucis
  const c = cote / 2 - barre / 2, ra = barre * .62, tour = [], K = 10, M = 28, pos = [], idx = [];
  for (let q = 0; q < 4; q++) for (let k = 0; k <= K; k++) { const a = q * Math.PI / 2 + k / K * Math.PI / 2, sx = [1, -1, -1, 1][q], sy = [1, 1, -1, -1][q]; tour.push([sx * (c - ra) + Math.cos(a) * ra, sy * (c - ra) + Math.sin(a) * ra, Math.cos(a), Math.sin(a)]); }
  const n = tour.length, sg = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (const [x, y, nx, ny] of tour) for (let j = 0; j < M; j++) { const f = j / M * Math.PI * 2, o = sg(Math.cos(f), .72) * barre / 2, z = sg(Math.sin(f), .72) * prof / 2; pos.push(x + nx * o, y + ny * o, z); }
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const A = i * M + j, B = ((i + 1) % n) * M + j, C = ((i + 1) % n) * M + (j + 1) % M, D = i * M + (j + 1) % M; idx.push(A, B, C, A, C, D); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return new T.Mesh(g, mat);
}
function studio(r) { // studio photo : pièce claire, grands panneaux blancs, drapeaux noirs pour dessiner le métal
  const s = new T.Scene(), p = (w, h, k, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(60, 32, 16), new T.MeshBasicMaterial({ color: new T.Color(.2, .205, .215), side: T.BackSide })));
  p(30, 14, 4.5, -14, 24, 14); p(5, 46, 6, 30, 4, 12); p(4, 40, 5, -32, 0, 6); p(44, 8, 2.2, 0, -28, 10);
  p(9, 9, 3.2, 5, 5, 34); p(10, 44, .02, 17, 0, 24); p(10, 44, .02, -20, 0, 24); p(50, 6, .03, 0, 15, 27); p(50, 6, .04, 0, -13, 28); p(16, 30, .05, 24, 0, -20); p(16, 30, .05, -26, 0, -18);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; p(1.6, 30, i % 2 ? 9 : 4, Math.cos(a) * 30, Math.sin(a) * 30, 9); } // fines lignes de lumière, elles filent le long du jonc
  const g = new T.PMREMGenerator(r), e = g.fromScene(s, .01).texture; g.dispose(); return e;
}

export async function creer(canvas, images, calme) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; r.setClearColor(0, 0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 100), HV = 10; cam.position.z = HV / 2 / Math.tan(12 * Math.PI / 180);
  scene.environment = studio(r);
  const or = new T.MeshPhysicalMaterial({ color: '#ffb23e', metalness: 1, roughness: .07 }), noir = new T.MeshPhysicalMaterial({ color: '#4a4a50', metalness: 1, roughness: .14, clearcoat: 1, clearcoatRoughness: .04 });
  // proportions du logo : carré orange 95, carré noir 119,5, décalés de (-29.25, -0.25)
  const u = 1 / 119.5, tout = new T.Group(), grand = cadre(1, .034, .05, noir), petit = cadre(95 * u, .034, .05, or), P = new T.Group();
  tout.add(P, petit); P.add(grand); scene.add(tout);
  const tex = await Promise.all(images.map(x => new T.TextureLoader().loadAsync(x)));
  const plans = tex.map((t, i) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(.94, .94), new T.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true })); m.position.z = i ? -.004 : .004; if (i) m.rotation.y = Math.PI; P.add(m); return m; });
  let larg = 10, W = 0, H = 0, dpr = Math.min(devicePixelRatio, innerWidth < 761 ? 1.6 : 2);
  const taille = () => { W = canvas.clientWidth; H = canvas.clientHeight; r.setPixelRatio(dpr); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); larg = HV * W / H; };
  taille();
  const DX = -29.25 * u, DY = -.25 * u;
  // une pose par chapitre : place du groupe, taille, rotation du groupe, puis des deux carrés l'un par rapport à l'autre
  const poses = () => { const h = larg < 8.5, s = h ? Math.min(larg * .7, 4) : Math.min(5.6, larg * .36), x = larg * .23, yh = 2.35;
    return [
      { x: h ? 0 : x, y: h ? yh : 0, s: s * (h ? .92 : 1.02), ry: 0, a: [.62, -.72, .3], b: [-.5, .95, -.34], dx: 0, dy: 0, dz: 0 },
      { x: h ? 0 : x, y: h ? yh : 0, s, ry: 0, a: [0, 0, 0], b: [0, 0, 0], dx: DX, dy: DY, dz: -.12 },
      { x: h ? 0 : -x, y: h ? yh + .25 : 0, s: h ? s * .86 : s, ry: Math.PI, a: [0, 0, 0], b: [0, 0, 0], dx: -DX, dy: DY, dz: .12 },
      { x: h ? -DX * .5 * s * .5 : -DX * .25 * s, y: h ? 2.1 : 1.75, s: s * (h ? .7 : .62), ry: Math.PI * 2, a: [0, 0, 0], b: [0, 0, 0], dx: DX, dy: DY, dz: -.12 }]; };
  let sx = 0, sy = 0, cx = 0, cy = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { sx = e.clientX / innerWidth * 2 - 1; sy = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  function rend(t, temps, entree = 1) {
    const L = poses(), i = Math.min(2, Math.floor(t)), k = doux(borne((t - i - .22) / .56)), A = L[i], B = L[i + 1], v = n => mix(A[n], B[n], k);
    cx += (sx - cx) * .06; cy += (sy - cy) * .06;
    const libre = calme ? 0 : i ? 0 : 1 - k, s = v('s'), o = doux(borne(entree));
    tout.position.set(v('x'), v('y') - (1 - o) * 3.2, 0); tout.scale.setScalar(s * mix(.8, 1, o));
    tout.rotation.set(cy * .1, v('ry') + cx * .16, 0);
    const tour = temps * .00016 * libre + (calme ? 0 : (t + (1 - o) * .7) * .9 * libre);
    P.rotation.set(mix(A.a[0], B.a[0], k) + tour * .7, mix(A.a[1], B.a[1], k) + tour, mix(A.a[2], B.a[2], k));
    petit.rotation.set(mix(A.b[0], B.b[0], k) - tour, mix(A.b[1], B.b[1], k) - tour * .6, mix(A.b[2], B.b[2], k));
    petit.position.set(v('dx'), v('dy'), v('dz'));
    scene.environmentRotation.set(cy * .3, cx * .5 + t * .7, 0);
    plans[0].material.opacity = i === 0 ? doux(borne((k - .6) / .4)) : 1; plans[0].visible = plans[0].material.opacity > .01 && t < 2;
    plans[1].material.opacity = i === 2 ? 1 - doux(borne(k / .42)) : 1; plans[1].visible = plans[1].material.opacity > .01 && t > 1;
    r.render(scene, cam);
  }
  await r.compileAsync(scene, cam); addEventListener('resize', taille);
  return { rend, baisse() { if (dpr > 1) { dpr = Math.max(1, dpr - .3); taille(); } } };
}
