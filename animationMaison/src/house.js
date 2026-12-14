// Architecture : murs avec ouvertures, sols, plafond, toit, menuiseries, porte d'entrée,
// abords extérieurs et éclairage. Unités : mètres. Façade avant sur z = 0, rue côté +z.
import * as THREE from 'three';

export const H = 2.7; // hauteur sous plafond

/* Plan (vu de dessus)
   x : -8 ……………………… -1.5 ……… 1.5 ……… 4 ……………… 8
   z 0      SALON          | ENTRÉE |  (salle de bain fermée)
   z -3.5   SALON / REPAS  ―――――――――――――――――――――――――――――
   z -10    REPAS  | CUISINE         | CHAMBRE
*/

function wallGeometry(len, h, holes, thick) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, h); s.lineTo(0, h); s.lineTo(0, 0);
  for (const o of holes) {
    const p = new THREE.Path();
    p.moveTo(o.s0, o.y0); p.lineTo(o.s0, o.y1); p.lineTo(o.s1, o.y1); p.lineTo(o.s1, o.y0); p.lineTo(o.s0, o.y0);
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, steps: 1 });
  // textures à l'échelle : 1 répétition = 3 m
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
  return g;
}

export function buildHouse(scene, M, opts = {}) {
  const house = new THREE.Group(); house.name = 'house'; scene.add(house);
  const statics = [];
  const add = (mesh, parent = house, cast = true, receive = true) => {
    mesh.castShadow = cast; mesh.receiveShadow = receive; parent.add(mesh); statics.push(mesh); return mesh;
  };
  const box = (w, h, d, mat, x, y, z, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return add(m, house, cast); };

  // segment de mur. holes en coordonnées monde (x ou z selon l'axe) : {a, b, y0, y1}
  function wall(ax, az, bx, bz, { thick = 0.12, from = -thick / 2, holes = [], mat = M.wall, plinth = 0, ext = 0, h = H } = {}) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const toS = (w) => (Math.abs(ux) > 0.5 ? (w - ax) / ux : (w - az) / uz);
    const hl = holes.map((o) => { const s0 = toS(o.a) + ext, s1 = toS(o.b) + ext; return { s0: Math.min(s0, s1), s1: Math.max(s0, s1), y0: o.y0, y1: o.y1 }; });
    const g = wallGeometry(len + ext * 2, h, hl, thick);
    const m = new THREE.Mesh(g, mat);
    m.rotation.y = Math.atan2(-uz, ux);
    m.position.set(ax - ux * ext + nx * from, 0, az - uz * ext + nz * from);
    add(m);
    // plinthes (côtés demandés : +1 = côté normal, -1 = côté opposé)
    if (plinth) {
      const sides = plinth === 2 ? [1, -1] : [plinth];
      const floorHoles = hl.filter((o) => o.y0 < 0.1).sort((a, b) => a.s0 - b.s0);
      const runs = []; let cur = ext;
      for (const o of floorHoles) { if (o.s0 > cur) runs.push([cur, o.s0]); cur = Math.max(cur, o.s1); }
      if (len + ext > cur) runs.push([cur, len + ext]);
      for (const sd of sides) for (const [r0, r1] of runs) {
        const L = r1 - r0; if (L < 0.05) continue;
        const pm = new THREE.Mesh(new THREE.BoxGeometry(L, 0.08, 0.014), M.plinth);
        const mid = (r0 + r1) / 2 - ext, off = sd > 0 ? from + thick + 0.007 : from - 0.007;
        pm.position.set(ax + ux * mid + nx * off, 0.04, az + uz * mid + nz * off);
        pm.rotation.y = m.rotation.y; add(pm, house, false);
      }
    }
    return m;
  }

  // ---------- murs extérieurs (plâtre intérieur + enduit extérieur) ----------
  const T_IN = 0.1, T_OUT = 0.2;
  const front = [
    { a: -7.2, b: -3.2, y0: 0.25, y1: 2.45 }, // baie du salon
    { a: -0.5, b: 0.5, y0: 0, y1: 2.3 },      // porte d'entrée
    { a: 0.62, b: 1.1, y0: 0, y1: 2.3 },      // imposte vitrée
    { a: 5.0, b: 6.2, y0: 1.55, y1: 2.1 },    // salle de bain
  ];
  const back = [
    { a: -7.2, b: -3.8, y0: 0, y1: 2.45 },    // baie coulissante, coin repas
    { a: 0.2, b: 1.8, y0: 1.1, y1: 2.2 },     // fenêtre cuisine
    { a: 6.0, b: 7.6, y0: 0.5, y1: 2.3 },     // fenêtre chambre
  ];
  const left = [{ a: -8.6, b: -9.6, y0: 0.9, y1: 2.2 }]; // petite fenêtre côté repas (axe z)
  const ext = [
    [-8, 0, 8, 0, front], [8, 0, 8, -10, []], [8, -10, -8, -10, back], [-8, -10, -8, 0, left],
  ];
  for (const [ax, az, bx, bz, holes] of ext) {
    wall(ax, az, bx, bz, { thick: T_IN, from: 0, holes, mat: M.wall, plinth: -1 });
    wall(ax, az, bx, bz, { thick: T_OUT, from: T_IN, holes, mat: M.render, ext: 0.3, h: H + 0.3 });
  }

  // ---------- cloisons ----------
  wall(-1.5, 0, -1.5, -3.5, { holes: [{ a: -0.25, b: -1.6, y0: 0, y1: 2.3 }], plinth: 2 }); // entrée | salon
  wall(1.5, 0, 1.5, -3.5, { plinth: 1, mat: M.wall });                                       // entrée | sdb
  wall(-1.56, -3.5, 8, -3.5, { plinth: 2 });                                                 // entrée/sdb | cuisine/chambre
  wall(4, -3.5, 4, -10, { holes: [{ a: -3.95, b: -4.9, y0: 0, y1: 2.15 }], plinth: 2 });      // cuisine | chambre

  // ---------- sols & plafond ----------
  const floorG = new THREE.PlaneGeometry(16, 10); floorG.rotateX(-Math.PI / 2); floorG.translate(0, 0, -5);
  { const uv = floorG.attributes.uv, p = floorG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2.56, p.getZ(i) / 1.28); }
  add(new THREE.Mesh(floorG, M.floor), house, false);
  const stoneG = new THREE.PlaneGeometry(2.94, 3.44); stoneG.rotateX(-Math.PI / 2); stoneG.translate(0, 0.002, -1.75);
  { const uv = stoneG.attributes.uv, p = stoneG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 0.3) / 1.2, p.getZ(i) / 1.2); }
  add(new THREE.Mesh(stoneG, M.stoneFloor), house, false);
  // seuil de porte
  box(1.0, 0.02, 0.3, M.oakDark, 0, 0.01, 0.15, false);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), M.ceiling); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, -5); add(ceil, house, false);
  // toit plat : dalle + acrotère anthracite
  box(16.9, 0.42, 10.9, M.render, 0, H + 0.21 + 0.001, -5, true);
  box(17.0, 0.12, 11.0, M.frame, 0, H + 0.48, -5, true);

  // ---------- menuiseries ----------
  function windowFrame(x0, x1, y0, y1, axis, plane, inward, { mullions = 0, slider = false } = {}) {
    // axis 'x' : fenêtre dans un mur parallèle à x, situé en z = plane (côté intérieur de l'enduit)
    const g = new THREE.Group(); const w = x1 - x0, hgt = y1 - y0, p = 0.055, d = 0.07;
    const parts = [
      [w, p, d, (x0 + x1) / 2, y0 + p / 2], [w, p, d, (x0 + x1) / 2, y1 - p / 2],
      [p, hgt, d, x0 + p / 2, (y0 + y1) / 2], [p, hgt, d, x1 - p / 2, (y0 + y1) / 2],
    ];
    const n = slider ? 1 : mullions;
    for (let i = 1; i <= n; i++) parts.push([p * (slider ? 1.4 : 0.8), hgt, d * (slider ? 1.3 : 1), x0 + (w * i) / (n + 1), (y0 + y1) / 2]);
    for (const [a, b, c, cx, cy] of parts) { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), M.frame); m.position.set(cx, cy, 0); m.castShadow = true; g.add(m); statics.push(m); }
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - p, hgt - p), M.glass); gl.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); g.add(gl);
    gl.renderOrder = 2; gl.userData.glass = true;
    // appui de fenêtre intérieur en chêne (si allège)
    if (y0 > 0.2) { const s = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.03, 0.2), M.oak); s.position.set((x0 + x1) / 2, y0 - 0.015, inward * 0.1); s.castShadow = s.receiveShadow = true; g.add(s); statics.push(s); }
    if (axis === 'x') g.position.z = plane; else { g.rotation.y = Math.PI / 2; g.position.x = plane; }
    house.add(g); return g;
  }
  windowFrame(-7.2, -3.2, 0.25, 2.45, 'x', 0.16, -1, { mullions: 1 });
  windowFrame(0.62, 1.1, 0, 2.3, 'x', 0.16, -1);
  windowFrame(5.0, 6.2, 1.55, 2.1, 'x', 0.16, -1);
  // mur arrière : la coordonnée locale x part dans le même sens que le monde
  windowFrame(-7.2, -3.8, 0, 2.45, 'x', -10.16, 1, { slider: true });
  windowFrame(0.2, 1.8, 1.1, 2.2, 'x', -10.16, 1);
  windowFrame(6.0, 7.6, 0.5, 2.3, 'x', -10.16, 1, { mullions: 0 });
  // mur gauche (x = -8), fenêtre entre z -8.6 et -9.6 : rotation +90° => local x = -z
  windowFrame(8.6, 9.6, 0.9, 2.2, 'z', -8.16, 1);

  // encadrement de la porte d'entrée + porte pivotante
  const doorGroup = new THREE.Group(); doorGroup.position.set(0.5, 0, 0.17); house.add(doorGroup);
  const leaf = new THREE.Group(); doorGroup.add(leaf);
  {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.99, 2.29, 0.06), M.oakDark); slab.position.set(-0.5, 1.15, 0); slab.castShadow = slab.receiveShadow = true; leaf.add(slab);
    // rainures verticales
    for (let i = 1; i < 5; i++) { const gr = new THREE.Mesh(new THREE.BoxGeometry(0.006, 2.1, 0.062), M.frame); gr.position.set(-0.5 - 0.5 + i * 0.2, 1.15, 0); leaf.add(gr); }
    // poignée bâton noire, des deux côtés
    for (const s of [1, -1]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.9, 16), M.blackMetal); bar.position.set(-0.88, 1.1, s * 0.085); bar.castShadow = true; leaf.add(bar);
      for (const yy of [0.72, 1.48]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 8), M.blackMetal); st.rotation.x = Math.PI / 2; st.position.set(-0.88, yy, s * 0.055); leaf.add(st); }
    }
  }
  // dormant
  for (const [w, h2, x, y] of [[0.05, 2.33, -0.525, 1.165], [0.05, 2.33, 0.525, 1.165], [1.1, 0.05, 0, 2.31]]) box(w, h2, 0.12, M.frame, x, y, 0.17, true);

  // porte de la chambre (ouverte, plaquée contre la cloison)
  {
    const g = new THREE.Group(); g.position.set(3.94, 0, -4.9);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.12, 0.93), M.lacquer); s.position.set(-0.47, 1.06, 0); s.rotation.y = 0;
    // pivote de 90° : la porte se range le long du mur côté cuisine
    const piv = new THREE.Group(); piv.rotation.y = -Math.PI / 2 + 0.12; piv.add(s); s.position.set(0, 1.06, 0.47);
    s.castShadow = s.receiveShadow = true; g.add(piv);
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 12), M.brass); k.rotation.z = Math.PI / 2; k.position.set(-0.04, 1.0, 0.85); piv.add(k);
    house.add(g);
    // chambranles
    for (const z of [-3.95, -4.9]) box(0.16, 2.17, 0.03, M.lacquer, 4, 1.085, z + (z > -4 ? -0.015 : 0.015), false);
    box(0.16, 0.03, 0.98, M.lacquer, 4, 2.165, -4.425, false);
  }

  // ---------- extérieur ----------
  const outside = new THREE.Group(); scene.add(outside);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M.grass); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.005, -4); grass.receiveShadow = true; outside.add(grass);
  // terrasse béton devant l'entrée
  const terr = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 1.8), M.paver); terr.position.set(0, -0.04, 1.2); terr.receiveShadow = terr.castShadow = true; outside.add(terr);
  // pas japonais
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.55), M.paver);
    s.position.set(Math.sin(i * 0.6) * 0.15, -0.01, 2.7 + i * 0.95); s.rotation.y = (i % 2 ? 1 : -1) * 0.03; s.receiveShadow = true; outside.add(s);
  }
  // auvent au-dessus de la porte
  const can = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.0), M.frame); can.position.set(0.2, 2.62, 0.78); can.castShadow = true; outside.add(can);
  // bardage bois autour de l'entrée
  {
    const clad = new THREE.Group();
    for (let i = 0; i < 22; i++) {
      const x = -1.55 + i * 0.141; if (x > -0.58 && x < 1.18) continue;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, H + 0.3, 0.03), M.cladding); b.position.set(x + 0.06, (H + 0.3) / 2, 0.315); b.castShadow = b.receiveShadow = true; clad.add(b);
    }
    for (let i = 0; i < 13; i++) { const x = -0.58 + i * 0.141; if (x > 1.12) break; const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.03), M.cladding); b.position.set(x + 0.06, 2.3 + 0.2, 0.315); b.castShadow = true; clad.add(b); }
    outside.add(clad);
  }
  // bande de gravier + touffes de graminées le long de la façade
  {
    const gravel = new THREE.MeshStandardMaterial({ color: 0x8d877d, map: M.T.paverTex || null, roughness: 1 });
    for (const [x0, x1] of [[-8.3, -2.1], [2.1, 8.3]]) {
      const g = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.04, 0.9), gravel); g.position.set((x0 + x1) / 2, -0.005, 0.75); g.receiveShadow = true; outside.add(g);
      const e = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.06, 0.02), M.frame); e.position.set((x0 + x1) / 2, 0.0, 1.2); outside.add(e);
    }
    const blade = new THREE.PlaneGeometry(0.018, 1, 1, 5); blade.translate(0, 0.5, 0);
    { const p = blade.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.9)); p.setZ(i, y * y * 0.18); } blade.computeVertexNormals(); }
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x9c9a62, roughness: 0.85, side: THREE.DoubleSide });
    const clumps = []; for (let x = -7.9; x < 8; x += 0.75) if (Math.abs(x) > 2.3 && !(x > -7.4 && x < -3.0 && false)) clumps.push(x);
    const per = 70, inst = new THREE.InstancedMesh(blade, grassMat, clumps.length * per);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    let n = 0, r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (const cx of clumps) for (let i = 0; i < per; i++) {
      const a = rnd() * Math.PI * 2, d = rnd() * 0.12;
      ps.set(cx + Math.cos(a) * d, 0, 0.75 + Math.sin(a) * d);
      e3.set((rnd() - 0.5) * 0.5, a, (rnd() - 0.5) * 0.6); q.setFromEuler(e3);
      const h = 0.45 + rnd() * 0.4; sc.set(1, h, 1);
      inst.setMatrixAt(n++, m4.compose(ps, q, sc));
    }
    inst.castShadow = true; inst.receiveShadow = true; outside.add(inst);
  }

  // ---------- éclairage ----------
  const lights = { rooms: {} };
  // soleil bas du matin, à l'arrière droite (aligné sur le panorama) : il entre par les baies du fond
  const sun = new THREE.DirectionalLight(0xffd6a6, 14);
  sun.position.set(5.1, 9.0, -21.2); sun.target.position.set(0, 0, -5);
  sun.castShadow = true; sun.shadow.mapSize.set(opts.shadowSize || 4096, opts.shadowSize || 4096);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 50 });
  sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.008; sun.shadow.radius = 3;
  scene.add(sun, sun.target); lights.sun = sun;

  // spots encastrés : disque lumineux au plafond + SpotLight (pas d'ombre, sauf le principal de chaque pièce)
  function downlight(x, z, room, intensity = 18, shadow = false) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 32), M.plinth); ring.position.set(x, H - 0.004, z); house.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.04, 32), M.emitDown); disc.rotation.x = Math.PI / 2; disc.position.set(x, H - 0.01, z); house.add(disc);
    const l = new THREE.SpotLight(0xffe9d2, intensity, 9, 0.95, 0.85, 2);
    l.position.set(x, H - 0.02, z); l.target.position.set(x, 0, z);
    if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 4; }
    scene.add(l, l.target); (lights.rooms[room] ||= []).push(l); return l;
  }
  downlight(0, -1.0, 'entree', 14, false); downlight(0, -2.6, 'entree', 14, true);
  downlight(-4.8, -1.2, 'salon', 10); downlight(-4.8, -4.6, 'salon', 10);
  downlight(0.6, -9.1, 'cuisine', 16, true); downlight(2.4, -9.1, 'cuisine', 14);
  downlight(-5.5, -8.3, 'cuisine', 9);
  downlight(6.0, -5.2, 'chambre', 7); downlight(5.2, -8.6, 'chambre', 7);

  statics.forEach((m) => { m.updateMatrix(); m.matrixAutoUpdate = false; });
  return { house, outside, door: doorGroup, lights };
}
