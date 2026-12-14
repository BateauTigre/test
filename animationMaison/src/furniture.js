// Mobilier : modèles glTF (Khronos, CC BY / CC0) + meubles construits en géométrie arrondie.
// Chaque objet vendu est enregistré avec register(id, objet, point d'ancrage du trait).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { makeNoise } from './materials.js';

export async function buildFurniture(scene, M, loadGLB, opts = {}) {
  const root = new THREE.Group(); root.name = 'furniture'; scene.add(root);
  const products = []; const roomLights = {}; const dynamic = {};
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const shadow = (o, cast = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
  const tag = (o, id) => { o.traverse((m) => { if (m.isMesh) m.userData.product = id; }); return o; };
  function register(id, obj, anchor, side) { tag(obj, id); products.push({ id, obj, anchor, side }); }
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (parent || root).add(m); return m; };
  // UV à l'échelle du monde (1 = 1 m), fil du bois dans le sens le plus long de chaque face
  function worldUV(g, w, h, d) {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let a, b, da, db;
      if (ay >= ax && ay >= az) { a = x; b = z; da = w; db = d; } else if (ax >= az) { a = z; b = y; da = d; db = h; } else { a = x; b = y; da = w; db = h; }
      if (db > da) [a, b] = [b, a];
      uv.setXY(i, a + 0.37, b + 0.11);
    }
    return g;
  }
  const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(worldUV(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), w, h, d), mat, x, y, z, parent);
  const group = (x = 0, y = 0, z = 0, ry = 0, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (parent || root).add(g); return g; };
  const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg);
  const light = (room, color, intensity, dist, x, y, z) => { const l = new THREE.PointLight(color, intensity, dist, 2); l.position.set(x, y, z); scene.add(l); (roomLights[room] ||= []).push(l); return l; };

  async function glb(name, x, y, z, ry = 0, s = 1) {
    const g = await loadGLB(name);
    g.traverse((o) => { if (o.isLight) o.visible = false; });
    g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); root.add(g); return shadow(g);
  }

  // tissu drapé : un plan posé sur un volume (w x d au sommet top), qui retombe de drop sur les côtés listés
  const N = makeNoise(77);
  function drape(w, d, top, drop, mat, { sides = [1, 1, 1, 1], wrinkle = 0.012, seg = 90, fold = 0 } = {}) {
    // sides : [-x, +x, -z, +z]
    const ex0 = sides[0] ? drop : 0, ex1 = sides[1] ? drop : 0, ez0 = sides[2] ? drop : 0, ez1 = sides[3] ? drop : 0;
    const W = w + ex0 + ex1, D = d + ez0 + ez1;
    const g = new THREE.PlaneGeometry(W, D, seg, Math.round(seg * D / W)); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + (ex1 - ex0) / 2, z = p.getZ(i) + (ez1 - ez0) / 2;
      let y = top, ox = x, oz = z;
      const dx = Math.max(0, Math.abs(x) - w / 2), dz = Math.max(0, Math.abs(z) - d / 2);
      const n = N(x * 9 + 3, z * 9 + 5, 256) - 0.5, n2 = N(x * 3 + 11, z * 3 + 1, 256) - 0.5;
      if (dx > 0 || dz > 0) {
        // la partie qui dépasse tombe à la verticale en s'arrondissant sur l'arête
        const r = 0.035;
        const fall = (dd) => { const a = Math.min(dd, r * Math.PI / 2); const ang = a / r; return [r * Math.sin(ang) + Math.max(0, dd - r * Math.PI / 2) * 0.04, r * (1 - Math.cos(ang)) + Math.max(0, dd - r * Math.PI / 2)]; };
        if (dx > 0) { const [out, down] = fall(dx); ox = Math.sign(x) * (w / 2 + out); y -= down; }
        if (dz > 0) { const [out, down] = fall(dz); oz = Math.sign(z) * (d / 2 + out); y -= down; }
        const k = Math.min(1, Math.max(dx, dz) / 0.1);
        if (dx > 0) ox += Math.sign(x) * (Math.sin(z * 14 + n * 4) * 0.012 * k);
        if (dz > 0) oz += Math.sign(z) * (Math.sin(x * 14 + n * 4) * 0.012 * k);
      } else {
        y += n * wrinkle + n2 * wrinkle * 1.5;
        if (fold) y += Math.max(0, 1 - Math.abs(x - fold) / 0.12) * 0.035;
      }
      p.setXYZ(i, ox, y, oz);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
    m.material = mat; return m;
  }

  // recolorer un tissu (on garde le motif, on change la teinte selon la luminosité)
  function recolor(obj, tint) {
    const done = new Map();
    obj.traverse((m) => {
      // seulement les tissus (matières avec « sheen ») : on ne touche pas au bois ni au métal
      if (!m.isMesh || !(m.material.sheen > 0)) return;
      if (!m.material.map) { m.material = m.material.clone(); m.material.color.setRGB(tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.8); if (m.material.sheenColor) m.material.sheenColor.setRGB(0.9, 0.9, 0.85); return; }
      const src = m.material.map;
      if (!done.has(src)) {
        const img = src.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height);
        for (let i = 0; i < d.data.length; i += 4) {
          const l = (d.data[i] * 0.3 + d.data[i + 1] * 0.55 + d.data[i + 2] * 0.15) / 255, k = 0.35 + l * 0.75;
          d.data[i] = 255 * Math.min(1, tint[0] * k); d.data[i + 1] = 255 * Math.min(1, tint[1] * k); d.data[i + 2] = 255 * Math.min(1, tint[2] * k);
        }
        x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = src.flipY;
        t.wrapS = src.wrapS; t.wrapT = src.wrapT; t.repeat.copy(src.repeat); t.offset.copy(src.offset); t.channel = src.channel; t.anisotropy = 8;
        done.set(src, t);
      }
      m.material = m.material.clone(); m.material.map = done.get(src); m.material.color.set(0xffffff);
      m.material.sheenColorMap = null; m.material.specularColorMap = null; if (m.material.specularColor) m.material.specularColor.set(0xffffff);
      if (m.material.sheenColor) m.material.sheenColor.setRGB(0.55, 0.55, 0.5);
      m.material.needsUpdate = true;
    });
  }

  // rideau plissé
  function curtain(width, height, mat, folds = 9) {
    const g = new THREE.PlaneGeometry(width, height, folds * 8, 24); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin((x / width) * folds * Math.PI * 2) * 0.035 + Math.sin(y * 3 + x * 2) * 0.004); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
  }
  const sheer = new THREE.MeshPhysicalMaterial({ color: 0xf6f1e8, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.72, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.6, depthWrite: true });

  /* ============================ ENTRÉE ============================ */
  {
    // console
    const c = group(0.1, 0, -3.265);
    rbox(1.2, 0.035, 0.35, 0.008, M.oakDark, 0, 0.7625, 0, c);
    rbox(1.08, 0.11, 0.3, 0.006, M.oakDark, 0, 0.69, 0, c);
    mesh(new THREE.BoxGeometry(0.16, 0.008, 0.01), M.brass, 0, 0.69, 0.152, c);
    for (const [x, z] of [[-0.56, -0.14], [0.56, -0.14], [-0.56, 0.14], [0.56, 0.14]]) rbox(0.035, 0.745, 0.035, 0.008, M.oakDark, x, 0.3725, z, c);
    rbox(1.08, 0.02, 0.28, 0.005, M.oakDark, 0, 0.12, 0, c);
    register('console', c, V(0.55, 0.74, -3.1), 1);
    // objets posés
    rbox(0.22, 0.03, 0.16, 0.004, M.books[1], 0.35, 0.795, -3.28); rbox(0.2, 0.025, 0.15, 0.004, M.books[2], 0.36, 0.823, -3.27);
    mesh(lathe([[0, 0], [0.07, 0.002], [0.085, 0.03], [0.09, 0.045], [0.084, 0.046], [0.078, 0.032], [0, 0.012]]), M.ceramicDark, 0.62, 0.78, -3.25);
    // panier à chaussures sous la console
    rbox(0.42, 0.2, 0.28, 0.03, M.jute, -0.25, 0.23, -3.27);
    const ph = await glb('GlassHurricaneCandleHolder', -0.22, 0.78, -3.26, 0, 1);
    register('photophore', ph, V(-0.22, 1.05, -3.26), -1);
    light('entree', 0xffb46b, 0.25, 2, -0.22, 0.86, -3.26); // bougie

    // miroir rond (vrai reflet)
    const mg = group(0.1, 1.58, -3.425);
    const ring = mesh(new THREE.TorusGeometry(0.4, 0.014, 16, 96), M.brass, 0, 0, 0, mg);
    let mirror;
    if (opts.reflections !== false) {
      mirror = new Reflector(new THREE.CircleGeometry(0.392, 64), { textureWidth: 1024, textureHeight: 1024, color: 0xd8d8d4, clipBias: 0.003 });
      mirror.position.z = 0.002; mg.add(mirror); dynamic.mirror = mirror;
    } else mirror = mesh(new THREE.CircleGeometry(0.392, 64), M.mirror, 0, 0, 0.002, mg);
    register('miroir', mg, V(0.1 + 0.32, 1.58 + 0.25, -3.42), 1);

    // appliques murales (modèle grange)
    for (const x of [-0.75, 0.95]) {
      const a = await glb('AnisotropyBarnLamp', x, 1.82, -3.44, 0, 1.05);
      register('applique', a, V(x, 1.78, -3.3), x < 0 ? -1 : 1);
      light('entree', 0xffcf96, 0.7, 4, x, 1.62, -3.12);
    }

    // chaise
    const ch = await glb('ChairDamaskPurplegold', 1.08, 0, -2.98, -Math.PI / 2, 1);
    recolor(ch, [0.62, 0.66, 0.55]);
    register('chaiseDamas', ch, V(1.05, 0.55, -2.85), 1);

    // banc + patères
    const b = group(1.25, 0, -0.98);
    rbox(0.38, 0.04, 1.1, 0.008, M.oak, 0, 0.44, 0, b);
    rbox(0.36, 0.02, 1.06, 0.005, M.oak, 0, 0.14, 0, b);
    for (const [x, z] of [[-0.16, -0.52], [0.16, -0.52], [-0.16, 0.52], [0.16, 0.52]]) rbox(0.035, 0.42, 0.035, 0.008, M.oak, x, 0.21, z, b);
    rbox(0.32, 0.06, 0.4, 0.03, M.linenSand, 0.0, 0.49, 0.25, b);
    rbox(0.26, 0.1, 0.3, 0.02, M.leather, -0.02, 0.2, -0.25, b); // chaussures, simplifiées en panier cuir
    const rail = rbox(0.03, 0.06, 1.1, 0.01, M.oak, 0.17, 1.7, 0, b);
    for (let i = 0; i < 5; i++) { const h = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.08, 12), M.brass, 0.12, 1.7, -0.44 + i * 0.22, b); h.rotation.z = Math.PI / 2; }
    // manteau suspendu : un drapé vertical simple
    // sac en toile suspendu à une patère
    const bag = rbox(0.06, 0.38, 0.32, 0.03, M.linenSand, 0.1, 1.42, -0.0, b); bag.rotation.x = 0.04;
    mesh(new THREE.TorusGeometry(0.1, 0.006, 8, 32, Math.PI), M.leather, 0.12, 1.6, 0, b).rotation.y = Math.PI / 2;
    register('banc', b, V(1.25, 0.6, -0.9), 1);

    // tapis de jute
    const t = rbox(0.9, 0.01, 1.5, 0.004, M.jute, 0, 0.007, -1.65);
    register('tapisJute', t, V(-0.2, 0.02, -1.9), -1);
  }

  /* ============================ SALON ============================ */
  {
    const sofa = await glb('GlamVelvetSofa', -7.3, 0, -2.6, Math.PI / 2, 1);
    sofa.traverse((m) => { if (m.isMesh && m.material.metalness < 0.5) { m.material = m.material.clone(); m.material.color.set(0xa89377); if (m.material.sheenColor) m.material.sheenColor.set(0xe9dcc6); } });
    register('canape', sofa, V(-7.1, 0.62, -3.3), -1);
    // coussins & plaid sur le canapé
    rbox(0.42, 0.4, 0.14, 0.07, M.linenSand, -7.55, 0.66, -1.85).rotation.set(0, Math.PI / 2 - 0.25, 0.1);
    rbox(0.4, 0.38, 0.13, 0.07, M.boucle, -7.55, 0.65, -3.4).rotation.set(0, Math.PI / 2 + 0.2, -0.08);

    // tapis
    const rug = rbox(2.4, 0.014, 3.0, 0.006, M.woolRug, -5.95, 0.008, -2.6);
    register('tapisSalon', rug, V(-5.0, 0.02, -3.9), 1);

    // table basse ronde en travertin
    const tb = group(-5.85, 0, -2.6);
    mesh(lathe([[0, 0.31], [0.44, 0.31], [0.452, 0.318], [0.455, 0.335], [0.452, 0.352], [0.44, 0.36], [0, 0.36]], 96), M.travertine, 0, 0, 0, tb);
    mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.31, 64), M.travertine, 0, 0.155, 0, tb);
    register('tableBasse', tb, V(-5.5, 0.36, -2.2), 1);
    rbox(0.24, 0.03, 0.18, 0.004, M.books[0], -5.95, 0.375, -2.8).rotation.y = 0.3;
    rbox(0.21, 0.025, 0.16, 0.004, M.books[5], -5.94, 0.402, -2.79).rotation.y = 0.15;
    const vase = await glb('GlassVaseFlowers', -5.75, 0.36, -2.45, 0.6, 1.25);
    register('vase', vase, V(-5.7, 0.55, -2.45), 1);

    // fauteuil
    const arm = await glb('SheenChair', -5.0, 0, -0.95, -2.3, 1.08);
    recolor(arm, [0.78, 0.8, 0.68]);
    register('fauteuil', arm, V(-5.0, 0.62, -0.95), 1);

    // plante
    const pl = await glb('DiffuseTransmissionPlant', -7.45, 0, -0.55, 0.4, 1.35);
    register('plante', pl, V(-7.4, 0.95, -0.6), -1);

    // lampadaire arc
    const lp = group(-7.62, 0, -4.15);
    mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.05, 48), new THREE.MeshPhysicalMaterial({ map: M.T.marble, roughness: 0.2, clearcoat: 0.6 }), 0, 0.025, 0, lp);
    const arc = new THREE.CubicBezierCurve3(V(0, 0.05, 0), V(0, 2.1, 0), V(0.6, 2.25, 0.35), V(1.0, 1.95, 0.7));
    mesh(new THREE.TubeGeometry(arc, 64, 0.012, 12), M.brass, 0, 0, 0, lp);
    const shade = mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.26, 48, 1, true), M.paper, 1.0, 1.82, 0.7, lp);
    shade.material = M.paper.clone(); shade.material.emissiveIntensity = 0.5; dynamic.lampShade = shade.material;
    mesh(new THREE.SphereGeometry(0.035, 16, 12), M.emitWarm, 1.0, 1.78, 0.7, lp);
    register('lampadaire', lp, V(-6.62, 1.95, -3.45), -1);
    light('salon', 0xffc88a, 3.2, 6, -6.62, 1.7, -3.45);

    // meuble TV suspendu + écran
    const tv = group(-1.78, 0, -2.6);
    rbox(0.4, 0.45, 1.8, 0.01, M.oak, 0, 0.42, 0, tv);
    for (let i = 1; i < 18; i++) mesh(new THREE.BoxGeometry(0.004, 0.43, 0.006), M.oakDark, 0.2, 0.42, -0.9 + i * 0.1, tv).rotation.y = Math.PI / 2;
    register('meubleTV', tv, V(-1.8, 0.65, -1.9), 1);
    const scr = group(-1.578, 1.32, -2.6);
    rbox(0.025, 0.84, 1.46, 0.004, M.blackMetal, 0, 0, 0, scr);
    const panel = mesh(new THREE.PlaneGeometry(1.43, 0.81), M.screenOff, -0.0135, 0, 0, scr); panel.rotation.y = -Math.PI / 2;
    register('ecran', scr, V(-1.6, 1.6, -3.1), 1);
    // objets sur le meuble TV
    mesh(lathe([[0, 0], [0.06, 0], [0.075, 0.08], [0.05, 0.2], [0.028, 0.24], [0.03, 0.26], [0, 0.26]]), M.ceramic, -1.8, 0.645, -3.2);
    mesh(lathe([[0, 0], [0.09, 0], [0.1, 0.05], [0.095, 0.07], [0, 0.03]]), M.ceramicDark, -1.8, 0.645, -2.0);

    // étagères au-dessus du canapé
    const sh = group(-7.88, 0, -2.6);
    for (const y of [1.45, 1.82]) rbox(0.25, 0.035, 1.6, 0.006, M.oak, 0.125, y, 0, sh);
    const bk = M.books; let z = -0.7;
    for (let i = 0; i < 9; i++) { const h = 0.2 + ((i * 37) % 7) * 0.012, w = 0.025 + ((i * 13) % 4) * 0.006; rbox(0.17, h, w, 0.003, bk[i % bk.length], 0.1, 1.4675 + h / 2, z, sh); z += w + 0.003; }
    mesh(lathe([[0, 0], [0.05, 0], [0.06, 0.06], [0.04, 0.15], [0.02, 0.18], [0, 0.18]]), M.ceramicDark, 0.12, 1.4675, 0.5, sh);
    mesh(lathe([[0, 0], [0.07, 0], [0.08, 0.04], [0, 0.04]]), M.ceramic, 0.12, 1.8375, -0.3, sh);
    register('bibliotheque', sh, V(-7.7, 1.86, -2.0), -1);

    // voilages de la baie
    for (const x of [-7.05, -3.35]) { const cu = curtain(0.6, 2.55, sheer, 5); cu.position.set(x, 1.3, -0.12); root.add(cu); }
    rbox(4.3, 0.02, 0.02, 0.005, M.blackMetal, -5.2, 2.6, -0.12);
  }

  /* ============================ CUISINE & REPAS ============================ */
  {
    // linéaire bas le long du mur du fond
    const k = group(0, 0, 0);
    const x0 = -1.2, x1 = 2.6, depth = 0.62, zB = -10 + depth / 2;
    rbox(x1 - x0, 0.1, depth - 0.08, 0.002, M.blackMetal, (x0 + x1) / 2, 0.05, zB - 0.04, k); // socle en retrait
    const fronts = [[-1.2, -0.6], [-0.6, 0.0], [0.0, 0.6], [0.6, 1.2], [1.2, 1.9], [1.9, 2.6]];
    for (const [a, b] of fronts) {
      rbox(b - a - 0.004, 0.77, 0.02, 0.003, M.lacquer, (a + b) / 2, 0.105 + 0.385, -10 + depth - 0.01, k);
      if (a === 0.0 || a === -0.6) continue;
      mesh(new THREE.BoxGeometry(0.18, 0.012, 0.012), M.brass, (a + b) / 2, 0.83, -10 + depth + 0.008, k);
    }
    rbox(x1 - x0, 0.77, depth - 0.03, 0.002, M.lacquer, (x0 + x1) / 2, 0.49, zB - 0.015, k);
    // plan de travail + crédence en marbre
    rbox(x1 - x0 + 0.02, 0.03, depth + 0.02, 0.004, M.marble, (x0 + x1) / 2, 0.89, zB + 0.01, k);
    rbox(x1 - x0 + 0.02, 0.2, 0.015, 0.002, M.marble, (x0 + x1) / 2, 1.005, -9.992, k);
    // four sous la plaque
    const ov = group(-0.3, 0, -10 + depth + 0.002);
    rbox(0.58, 0.58, 0.02, 0.006, M.blackGlass, 0, 0.42, 0, ov);
    mesh(new THREE.BoxGeometry(0.46, 0.014, 0.02), M.steel, 0, 0.68, 0.02, ov);
    register('four', ov, V(-0.3, 0.5, -9.35), -1);
    // plaque à induction
    rbox(0.6, 0.006, 0.5, 0.004, M.blackGlass, -0.3, 0.908, -9.69, k);
    // évier + robinet laiton
    mesh(new THREE.BoxGeometry(0.5, 0.004, 0.4), M.steel, 1.0, 0.9065, -9.7, k);
    const fct = new THREE.CatmullRomCurve3([V(1.0, 0.905, -9.93), V(1.0, 1.2, -9.93), V(1.0, 1.3, -9.83), V(1.0, 1.22, -9.68)]);
    mesh(new THREE.TubeGeometry(fct, 48, 0.012, 12), M.brass, 0, 0, 0, k);
    // colonnes (frigo + rangement)
    for (const [a, b] of [[2.62, 3.28], [3.28, 3.94]]) {
      rbox(b - a - 0.004, 2.3, depth, 0.003, M.lacquer, (a + b) / 2, 1.15, zB, k);
      mesh(new THREE.BoxGeometry(0.012, 0.5, 0.012), M.brass, a < 3 ? b - 0.06 : a + 0.06, 1.1, -10 + depth + 0.008, k);
    }
    // étagère ouverte
    rbox(1.2, 0.035, 0.24, 0.005, M.oak, -0.6, 1.62, -9.88, k);
    for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16 + i * 0.03, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.35 }), -1.0 + i * 0.16, 1.637 + (0.16 + i * 0.03) / 2, -9.88, k);
    mesh(lathe([[0, 0], [0.1, 0.0], [0.12, 0.06], [0, 0.02]]), M.ceramic, -0.25, 1.6375, -9.88, k);
    // planche à découper
    rbox(0.45, 0.022, 0.3, 0.01, M.oak, 1.9, 0.916, -9.78, k).rotation.y = 0.12;
    register('cuisine', k, V(2.25, 1.6, -9.4), 1);

    // îlot
    const il = group(1.2, 0, -7.45);
    rbox(3.0, 0.86, 0.9, 0.004, M.lacquerSage, 0, 0.43, -0.05, il);
    for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.004, 0.76, 0.004), M.blackMetal, -1.5 + 0.6 * (i + 0.5) + 0.3, 0.46, 0.402, il);
    rbox(3.2, 0.03, 1.15, 0.006, M.marble, 0, 0.875, 0.05, il);
    register('ilot', il, V(-0.1, 0.92, -6.95), -1);
    const dish = await glb('IridescentDishWithOlives', 1.6, 0.89, -7.5, 0.3, 0.9);
    register('plat', dish, V(1.6, 1.12, -7.5), 1);
    mesh(lathe([[0, 0], [0.13, 0], [0.16, 0.07], [0.155, 0.075], [0.12, 0.012], [0, 0.012]]), M.ceramic, 0.4, 0.89, -7.6);
    for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.04, 20, 14), new THREE.MeshPhysicalMaterial({ color: [0xd9a441, 0xc8b03a, 0xe0b545][i], roughness: 0.45, clearcoat: 0.6 }), 0.36 + i * 0.05, 0.94, -7.6 + (i % 2) * 0.05);

    // tabourets
    for (const [i, x] of [0.25, 1.2, 2.15].entries()) {
      const s = group(x, 0, -6.55, (i - 1) * 0.08);
      mesh(new THREE.CylinderGeometry(0.19, 0.18, 0.035, 48), M.oak, 0, 0.64, 0, s);
      const pad = rbox(0.33, 0.04, 0.33, 0.02, M.leather, 0, 0.675, 0, s); pad.scale.set(1, 1, 1);
      for (let j = 0; j < 4; j++) {
        const a = j * Math.PI / 2 + Math.PI / 4, leg = mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.64, 12), M.oak, Math.cos(a) * 0.15, 0.31, Math.sin(a) * 0.15, s);
        leg.rotation.set(Math.sin(a) * -0.09, 0, Math.cos(a) * 0.09);
      }
      const r = mesh(new THREE.TorusGeometry(0.165, 0.007, 8, 48), M.brass, 0, 0.24, 0, s); r.rotation.x = Math.PI / 2;
      if (i === 1) register('tabouret', s, V(x, 0.72, -6.45), 1);
    }

    // suspensions dôme au-dessus de l'îlot
    const domeMat = M.blackMetal;
    for (const x of [0.35, 2.05]) {
      const p = group(x, 0, -7.4);
      mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.7, 6), M.blackMetal, 0, 2.7 - 0.35, 0, p);
      const dome = mesh(lathe([[0.012, 0.3], [0.04, 0.29], [0.1, 0.25], [0.15, 0.17], [0.175, 0.07], [0.18, 0.0], [0.176, 0.0], [0.171, 0.07], [0.146, 0.168], [0.097, 0.245], [0.038, 0.285], [0.012, 0.294]], 64), domeMat, 0, 1.7, 0, p);
      dome.material = M.blackMetal;
      mesh(new THREE.SphereGeometry(0.045, 20, 14), M.emitWarm, 0, 1.78, 0, p);
      if (x < 1) register('suspension', p, V(x, 1.98, -7.4), -1);
      const sl = new THREE.SpotLight(0xffd2a0, 6, 4, 1.05, 0.7, 2); sl.position.set(x, 1.76, -7.4); sl.target.position.set(x, 0, -7.4); scene.add(sl, sl.target); (roomLights.cuisine ||= []).push(sl);
    }

    // table de repas
    const t = group(-5.4, 0, -8.35);
    rbox(2.2, 0.04, 0.95, 0.012, M.oak, 0, 0.73, 0, t);
    for (const [x, z] of [[-0.98, -0.36], [0.98, -0.36], [-0.98, 0.36], [0.98, 0.36]]) { const l = mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.71, 20), M.oak, x, 0.355, z, t); l.rotation.set(-z * 0.12, 0, x * 0.03); }
    register('tableRepas', t, V(-4.6, 0.76, -8.0), 1);
    // couverts : carafe, bols
    mesh(lathe([[0, 0], [0.06, 0], [0.065, 0.12], [0.03, 0.22], [0.032, 0.26], [0, 0.26]]), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.28 }), -5.6, 0.75, -8.3);
    mesh(lathe([[0, 0], [0.11, 0], [0.13, 0.06], [0, 0.015]]), M.ceramic, -5.2, 0.75, -8.4);
    // chaises bistrot
    function chair(x, z, ry, id) {
      const c = group(x, 0, z, ry);
      rbox(0.44, 0.035, 0.42, 0.01, M.oak, 0, 0.45, 0, c);
      rbox(0.4, 0.025, 0.38, 0.012, M.linenSand, 0, 0.478, 0.01, c);
      for (const [lx, lz] of [[-0.19, 0.18], [0.19, 0.18], [-0.19, -0.18], [0.19, -0.18]]) { const l = mesh(new THREE.CylinderGeometry(0.016, 0.013, 0.45, 12), M.oak, lx, 0.225, lz, c); l.rotation.set(lz * 0.15, 0, -lx * 0.15); }
      for (const lx of [-0.19, 0.19]) { const p = mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.38, 12), M.oak, lx, 0.65, -0.19, c); p.rotation.x = -0.12; }
      const back = mesh(new THREE.TorusGeometry(0.26, 0.022, 10, 40, 1.6), M.oak, 0, 0.8, 0.02, c); back.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - 0.8); back.scale.set(1, 0.85, 1.6);
      if (id) register(id, c, V(x, 0.82, z), -1);
      return c;
    }
    chair(-6.0, -7.72, Math.PI, null); chair(-4.8, -7.72, Math.PI, 'chaiseRepas');
    chair(-6.0, -8.98, 0, null); chair(-4.8, -8.98, 0, null);
    chair(-6.75, -8.35, -Math.PI / 2, null);

    // suspension en lin
    const sp = group(-5.4, 0, -8.35);
    mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.82, 6), M.blackMetal, 0, 2.29, 0, sp);
    const ls = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.32, 64, 1, true), M.paper, 0, 1.72, 0, sp);
    ls.material = M.paper.clone(); ls.material.emissiveIntensity = 0.35; ls.material.color.set(0xe8dcc8);
    mesh(new THREE.SphereGeometry(0.05, 16, 12), M.emitWarm, 0, 1.72, 0, sp);
    register('suspensionRepas', sp, V(-5.1, 1.88, -8.35), 1);
    light('cuisine', 0xffcf96, 3.5, 6, -5.4, 1.62, -8.35);
  }

  /* ============================ CHAMBRE ============================ */
  {
    const bz = -7.0;
    // lit
    const bed = group(0, 0, 0);
    rbox(0.1, 1.15, 1.9, 0.045, M.boucle, 7.89, 0.575, bz, bed);
    for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.004, 0.95, 0.004), M.boucle, 7.835, 0.62, bz - 0.76 + i * 0.38, bed); // coutures verticales
    rbox(2.05, 0.3, 1.72, 0.04, M.linenSand, 6.815, 0.2, bz, bed);
    rbox(2.0, 0.22, 1.62, 0.07, M.linenWhite, 6.84, 0.46, bz, bed);
    register('lit', bed, V(7.75, 1.12, bz - 0.7), 1);
    // couette drapée (blanc) repliée en tête
    const duvet = drape(1.55, 1.64, 0.6, 0.32, M.linenWhite, { sides: [1, 0, 1, 1], fold: 0.68, wrinkle: 0.01 });
    duvet.position.set(6.6, 0, bz); root.add(duvet);
    register('linge', duvet, V(6.4, 0.62, bz + 0.45), -1);
    // plaid sauge en travers du pied de lit
    const plaid = drape(0.55, 1.74, 0.66, 0.36, M.linenSage, { sides: [0, 0, 1, 1], wrinkle: 0.008, seg: 60 });
    plaid.position.set(6.25, 0, bz); root.add(plaid);
    register('plaid', plaid, V(6.25, 0.66, bz - 0.6), 1);
    // oreillers : boîte gonflée (épaisse au centre, fine et pincée sur les bords)
    function pillowGeo(w, h, t) {
      const g = new THREE.BoxGeometry(w, h, t, 24, 18, 2); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const nx = p.getX(i) / (w / 2), ny = p.getY(i) / (h / 2);
        const f = Math.max(0.12, Math.sqrt(Math.max(0, (1 - nx ** 4) * (1 - ny ** 4))));
        const pinch = 1 - 0.06 * (nx * nx * ny * ny);
        p.setXYZ(i, p.getX(i) * pinch + Math.sin(ny * 3 + nx) * 0.004, p.getY(i) * pinch, p.getZ(i) * f + Math.sin(nx * 7 + ny * 5) * 0.003 * f);
      }
      g.computeVertexNormals(); return g;
    }
    for (const [z, s, r] of [[-0.42, 1, 0.05], [0.42, 1, -0.06], [-0.28, 0.75, 0.1], [0.3, 0.75, -0.08]]) {
      const big = s === 1;
      const pi = mesh(pillowGeo(big ? 0.7 : 0.5, big ? 0.5 : 0.36, big ? 0.2 : 0.16), big ? M.linenWhite : M.linenSand, big ? 7.64 : 7.47, big ? 0.82 : 0.74, bz + z);
      pi.rotation.set(0, Math.PI / 2, 0); pi.rotateX(-(big ? 0.3 : 0.42)); pi.rotateZ(r);
    }

    // chevets + lampes
    for (const [i, z] of [bz - 1.17, bz + 1.17].entries()) {
      const n = group(7.72, 0, z);
      rbox(0.42, 0.5, 0.5, 0.05, M.oak, 0, 0.27, 0, n);
      mesh(new THREE.BoxGeometry(0.003, 0.004, 0.42), M.oakDark, -0.211, 0.34, 0, n);
      rbox(0.3, 0.02, 0.4, 0.01, M.oakDark, 0, 0.18, 0, n);
      if (i === 0) register('chevet', n, V(7.55, 0.52, z - 0.1), 1);
      const lp = group(7.72, 0.52, z + (i ? -0.05 : 0.05));
      mesh(lathe([[0, 0], [0.07, 0], [0.095, 0.06], [0.1, 0.12], [0.08, 0.2], [0.03, 0.26], [0.016, 0.3], [0, 0.3]], 48), M.ceramic, 0, 0, 0, lp).material = M.ceramic;
      const sh = mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.2, 48, 1, true), M.paper, 0, 0.36, 0, lp);
      sh.material = M.paper.clone(); sh.material.emissiveIntensity = 0.55; sh.material.color.set(0xeee4d2);
      mesh(new THREE.SphereGeometry(0.03, 14, 10), M.emitWarm, 0, 0.35, 0, lp);
      if (i === 1) register('lampeChevet', lp, V(7.72, 0.98, z - 0.05), 1);
      light('chambre', 0xffc78a, 1.4, 4, 7.6, 0.86, z);
      if (i === 1) { rbox(0.18, 0.025, 0.13, 0.004, M.books[3], 7.62, 0.535, z + 0.15).rotation.y = 0.2; }
    }
    // banc bouclé au pied du lit
    const bb = group(5.45, 0, bz);
    rbox(0.42, 0.14, 1.4, 0.06, M.boucle, 0, 0.385, 0, bb);
    rbox(0.4, 0.03, 1.36, 0.01, M.oak, 0, 0.305, 0, bb);
    for (const [x, z] of [[-0.16, -0.62], [0.16, -0.62], [-0.16, 0.62], [0.16, 0.62]]) rbox(0.04, 0.3, 0.04, 0.012, M.oak, x, 0.15, z, bb);
    register('bancLit', bb, V(5.45, 0.47, bz + 0.55), -1);
    // tapis
    const rg = rbox(2.0, 0.02, 2.9, 0.01, M.woolRugDark, 6.1, 0.01, bz);
    register('tapisChambre', rg, V(5.3, 0.03, bz - 1.2), -1);
    // armoire
    const ar = group(4.92, 0, -9.69);
    rbox(1.6, 2.3, 0.6, 0.006, M.oak, 0, 1.15, 0, ar);
    mesh(new THREE.BoxGeometry(0.004, 2.22, 0.01), M.oakDark, 0, 1.15, 0.301, ar);
    for (const x of [-0.06, 0.06]) mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.35, 12), M.brass, x, 1.1, 0.33, ar);
    register('armoire', ar, V(5.5, 1.9, -9.4), -1);
    // rideaux de la chambre
    for (const x of [5.75, 7.85]) { const cu = curtain(0.55, 2.55, M.linenWhite, 5); cu.position.set(x, 1.3, -9.85); root.add(cu); }
    // tableau au-dessus du lit
    const art = document.createElement('canvas'); art.width = 512; art.height = 384; const cx = art.getContext('2d');
    cx.fillStyle = '#e9dfcf'; cx.fillRect(0, 0, 512, 384);
    cx.fillStyle = '#c9a77f'; cx.beginPath(); cx.arc(200, 210, 110, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#8c9c7b'; cx.fillRect(250, 80, 150, 230);
    cx.strokeStyle = '#3a312b'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(60, 300); cx.bezierCurveTo(180, 120, 330, 360, 460, 140); cx.stroke();
    const at = new THREE.CanvasTexture(art); at.colorSpace = THREE.SRGBColorSpace;
    const fr = group(7.98, 1.72, bz, -Math.PI / 2);
    rbox(1.04, 0.79, 0.03, 0.004, M.oakDark, 0, 0, 0, fr);
    mesh(new THREE.PlaneGeometry(0.96, 0.71), new THREE.MeshStandardMaterial({ map: at, roughness: 0.9 }), 0, 0, 0.0155, fr);
  }

  // figer ce qui ne bouge pas
  root.updateMatrixWorld(true);
  root.traverse((o) => { o.matrixAutoUpdate = false; });
  return { products, roomLights, dynamic, root };
}
