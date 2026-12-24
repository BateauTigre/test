/* La matière commune à toutes les pages : panneaux peints, prises en résine, lettres vissées, lumière, magnésie, rendu. */
import * as T from '../vendor/three.min.js';
export { T };
export const PETIT = Math.min(innerWidth, innerHeight) < 600;
export const lisse = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
export const borne = (x, a, b) => Math.min(b, Math.max(a, x));
export function hasard(g) { return () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const TEINTES = { jaune: '#ffc400', violet: '#5a24d0', vert: '#12a45c', rouge: '#ff4316', rose: '#ff4f93', blanc: '#fffdf8', encre: '#2a0f5e', nuit: '#180836', bleu: '#1b6dff' };
export const teinte = (n) => new T.Color(TEINTES[n] || n);

/* ---------- textures calculées au chargement ---------- */
function bruitTuile(n, periode, oct, graine) {
  const out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++, periode *= 2, amp *= .55) {
    const r = hasard(graine + o * 17), g = new Float32Array(periode * periode).map(() => r()); tot += amp;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = x / n * periode, fy = y / n * periode, ix = fx | 0, iy = fy | 0, u = lisse(0, 1, fx - ix), v = lisse(0, 1, fy - iy), jx = (ix + 1) % periode, jy = (iy + 1) % periode;
      out[y * n + x] += amp * mix(mix(g[iy * periode + ix], g[iy * periode + jx], u), mix(g[jy * periode + ix], g[jy * periode + jx], u), v);
    }
  }
  return out.map((v) => v / tot);
}
let _tex;
export function textures(aniso = 4) {
  if (_tex) return _tex;
  const n = 256, a = bruitTuile(n, 4, 5, 3), b = bruitTuile(n, 48, 2, 11), c = bruitTuile(n, 9, 4, 29), d = new Uint8Array(n * n * 4), e = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = 255; }
  const h = (x, y) => { const k = ((y + n) % n) * n + (x + n) % n; return b[k] * 1.0 + c[k] * .5; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h(x - 1, y) - h(x + 1, y)) * 2.2, dy = (h(x, y - 1) - h(x, y + 1)) * 2.2, l = 1 / Math.hypot(dx, dy, 1), k = (y * n + x) * 4;
    e[k] = (dx * l * .5 + .5) * 255; e[k + 1] = (dy * l * .5 + .5) * 255; e[k + 2] = (l * .5 + .5) * 255; e[k + 3] = 255;
  }
  const mk = (q) => { const t = new T.DataTexture(q, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  // Trace de magnésie et ombre de contact, une seule image : rouge = poudre, vert = ombre.
  const m = 128, s = new Uint8Array(m * m * 4), r = hasard(5);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    const u = x / m * 2 - 1, v = y / m * 2 - 1, k = (y * m + x) * 4, q = Math.hypot(u, v), nn = c[(y * 2 % n) * n + (x * 2 % n)], n2 = b[(y * 2 % n) * n + (x * 2 % n)];
    s[k] = 255 * borne(lisse(.98, .1, q + (nn - .5) * .55) * lisse(1, .7, q) * (.25 + lisse(.3, .8, nn * .7 + n2 * .3) * 1.1), 0, 1); s[k + 1] = 255 * lisse(1, .28, q) ** 1.6; s[k + 2] = 0; s[k + 3] = 255;
  }
  const tr = new T.DataTexture(s, m, m, T.RGBAFormat); tr.magFilter = T.LinearFilter; tr.minFilter = T.LinearMipmapLinearFilter; tr.generateMipmaps = true; tr.needsUpdate = true;
  return _tex = { bruit: mk(d), relief: mk(e), trace: tr };
}

/* ---------- matériaux ---------- */
export function matiereMur(sol = false) {
  const t = textures(), m = new T.MeshStandardMaterial({ vertexColors: true, roughness: sol ? .5 : .62, metalness: 0, normalMap: t.relief, normalScale: new T.Vector2(.17, .17), envMapIntensity: .55 });
  if (sol) m.defines = { STANDARD: '', SOL: '' };
  m.onBeforeCompile = (s) => {
    s.uniforms.tBruit = { value: t.bruit };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 bords;varying vec4 vBords;varying vec2 vM;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvBords=bords;vM=uv;vNormalMapUv=uv*.8;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBruit;varying vec4 vBords;varying vec2 vM;float gRug;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 n1=texture2D(tBruit,vM*.043).rgb,n2=texture2D(tBruit,vM*.31).rgb,n3=texture2D(tBruit,vM*1.7).rgb;
      float px=max(length(fwidth(vM)),1e-5);
      diffuseColor.rgb*=.9+.2*n1.r;diffuseColor.rgb*=.93+.14*n3.g;
      float usure=0.;
      #ifdef SOL
      vec2 ta=abs(fract(vM/vec2(3.,2.))-.5);ta=(.5-ta)*vec2(3.,2.);float tj=min(ta.x,ta.y);diffuseColor.rgb*=mix(.45,1.,smoothstep(.0,.05+px,tj));diffuseColor.rgb*=1.+.35*smoothstep(.16,.05,tj)*smoothstep(.02,.06,tj);
      usure=smoothstep(.6,.86,n1.b*.6+n2.r*.45)*.3*n3.r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.78,.86),usure);
      #else
      // joints des plaques de contreplaqué, 2,50 m sur 1,25 m
      vec2 pl=vM/vec2(2.5,1.25);pl.x+=.5*mod(floor(pl.y),2.);vec2 j=abs(fract(pl)-.5);j=(.5-j)*vec2(2.5,1.25);float jt=min(j.x,j.y);
      float joint=smoothstep(.006+px,.004,jt)*min(1.,.012/px);diffuseColor.rgb*=1.-.55*joint;
      diffuseColor.rgb*=1.+.10*(smoothstep(.03,.012,jt)-joint)*min(1.,.02/px);
      // inserts : un trou fileté tous les 25 cm
      vec2 g=(fract(vM/.25+.5)-.5)*.25;float d=length(g),fin=min(1.,.02/px);
      float trou=smoothstep(.011+px*.6,.009-px*.2,d)*fin,bague=smoothstep(.02+px*.6,.018,d)*fin-trou;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.42,.46),clamp(bague,0.,1.)*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.006,.02),clamp(trou,0.,1.)*.95);
      // passages de mains et de chaussons
      usure=smoothstep(.56,.8,n1.b*.55+n2.r*.5)*.32*(.4+n3.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.92,.96),usure);
      float gomme=smoothstep(.66,.8,n2.b+.1*n3.g)*.16;diffuseColor.rgb*=1.-gomme;
      float e=min(min(vBords.x,vBords.y),min(vBords.z,vBords.w));
      diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.55,e));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+.05,smoothstep(.035+px,.02,e)*smoothstep(.0,.012,e)*min(1.,.03/px));
      #endif
      gRug=.12*(n2.r-.5)+usure*.3;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+gRug,.2,1.);');
  };
  return m;
}
export function matierePrise(o = {}) {
  const t = textures(), m = new T.MeshStandardMaterial({ roughness: .46, metalness: 0, normalMap: t.relief, normalScale: new T.Vector2(.3, .3), envMapIntensity: 1, ...o });
  m.defines = { ...m.defines };
  m.onBeforeCompile = (s) => {
    s.uniforms.tBruit = { value: t.bruit };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float craie;varying float vCraie;varying vec2 vM;varying vec2 vEtat;varying float vZ;
      #ifdef USE_INSTANCING
      attribute vec2 etat;
      #else
      uniform vec2 etat;
      #endif`).replace('#include <uv_vertex>', '#include <uv_vertex>\nvCraie=craie;vM=uv;vEtat=etat;vNormalMapUv=uv*3.;vZ=position.z;');
    s.uniforms.etat = m.userData.etat || (m.userData.etat = { value: new T.Vector2(1, 0) });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBruit;varying float vCraie;varying vec2 vM;varying vec2 vEtat;varying float vZ;float gC;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q1=texture2D(tBruit,vM*.9).rgb,q2=texture2D(tBruit,vM*3.7).rgb;
      diffuseColor.rgb*=.86+.26*q1.r;diffuseColor.rgb*=.94+.12*q2.g;
      gC=smoothstep(.42,.98,vCraie*vEtat.x*1.25+(q1.b-.5)*.95+(q2.r-.5)*.55)*.9;gC*=step(.01,vCraie*vEtat.x);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.94,.98),gC);
      diffuseColor.rgb*=mix(.55,1.,smoothstep(0.,.05,vZ));`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,gC);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(diffuseColor.rgb*1.4+.12)*vEtat.y;');
  };
  return m;
}

/* ---------- formes des prises : un contour et une hauteur, comme un moule ---------- */
const ell = (x, y, cx, cy, rx, ry, r = 0) => { const c = Math.cos(r), s = Math.sin(r), X = (x - cx) * c + (y - cy) * s, Y = -(x - cx) * s + (y - cy) * c; return (Math.hypot(X / rx, Y / ry) - 1) * Math.min(rx, ry); };
const smin = (a, b, k) => { const h = borne(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h); };
const dome = (d, w, p = .44) => (1 - (1 - borne(-d / w, 0, 1)) ** 2) ** p;
// y vers le haut ; renvoie [contour, hauteur, magnésie]
const FORMES = {
  bac(x, y) {
    let d = smin(ell(x, y, 0, -.1, .76, .46), ell(x, y, 0, .04, .72, .36), .2); d = smin(d, ell(x, y, -.44, .12, .3, .28, -.3), .2); d = smin(d, ell(x, y, .46, .1, .29, .27, .3), .2);
    let h = .62 * dome(d, .5, .5); const p = ell(x, y - .12 * (1 - (x / .62) ** 2), 0, .13, .56, .15);
    h += Math.exp(-(((p - .035) / .055) ** 2)) * .075; h -= h * .93 * lisse(.035, -.07, p); return [d, h, lisse(.12, -.05, p) * lisse(-.35, .05, y) + .25 * lisse(.2, .02, p)];
  },
  reglette(x, y) { const d = ell(x, y, 0, -.02, .82, .25, .06); return [d, .36 * dome(d, .2, .5) * (1 - .5 * lisse(.02, -.26, y)), Math.exp(-(((y - .12) / .08) ** 2)) * .95]; },
  pince(x, y) { let d = smin(ell(x, y, .03, .42, .34, .34), ell(x, y, -.03, -.42, .37, .35), .42); const k = Math.exp(-((y / .22) ** 2)); d = Math.min(d, Math.max(Math.abs(x) - .17, Math.abs(y) - .5)); return [d, (.6 - .16 * k) * dome(d, .3, .5), k * lisse(.02, .16, Math.abs(x))]; },
  plat(x, y) { const d = ell(x, y, 0, 0, .78, .64, -.12); return [d, .66 * dome(d, .74, .66), Math.exp(-((x / .42) ** 2 + ((y - .26) / .2) ** 2)) * .95]; },
  bidoigt(x, y) { const d = smin(ell(x, y, 0, -.05, .6, .54), ell(x, y, .12, .2, .45, .38), .2), p = ell(x, y, .02, .15, .27, .125, .08); let h = .56 * dome(d, .45, .5) + Math.exp(-(((p - .02) / .045) ** 2)) * .05; h -= h * .95 * lisse(.03, -.05, p); return [d, h, lisse(.12, -.02, p)]; },
  goutte(x, y) { const d = ell(x, y, 0, 0, .56, .43, -.35); return [d, .4 * dome(d, .4, .5), Math.exp(-((x / .4) ** 2 + ((y - .2) / .12) ** 2)) * .5]; },
};
export const NOMS = Object.keys(FORMES);
const VIS = { bac: [0, -.34], reglette: [.02, -.08], pince: [0, -.42], plat: [.02, -.16], bidoigt: [0, -.3], goutte: [0, -.03] };
const _geo = {};
export function geoPrise(nom, nr = 16, na = 44) {
  const cle = nom + nr; if (_geo[cle]) return _geo[cle];
  const f = FORMES[nom], pos = [], uv = [], cr = [], idx = [], g = nom.length * 1.7;
  const bosse = (a) => 1 + .022 * Math.sin(a * 3 + g) + .016 * Math.sin(a * 5 + g * 2);
  for (let j = 0; j < na; j++) {
    const a = j / na * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let lo = 0, hi = 1.4; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; f(c * m, s * m)[0] < 0 ? lo = m : hi = m; }
    const R = lo * bosse(a);
    for (let i = 1; i <= nr; i++) {
      const t = 1 - (1 - i / nr) ** 1.55, r = R * t, x = c * r, y = s * r, [, h, k] = f(x / bosse(a), y / bosse(a)), z = i === nr ? -.02 : h * (1 + .03 * Math.sin(x * 9 + g) * Math.sin(y * 8));
      pos.push(x, y + (nom === 'bac' ? z * .22 : 0), z); uv.push(x * .5 + g, y * .5); cr.push(k);
    }
  }
  const [, h0, k0] = f(0, 0), o = pos.length / 3; pos.push(0, nom === 'bac' ? h0 * .22 : 0, h0); uv.push(g, 0); cr.push(k0);
  for (let j = 0; j < na; j++) { const n = (j + 1) % na; idx.push(o, j * nr, n * nr); for (let i = 0; i < nr - 1; i++) { const a = j * nr + i, b = n * nr + i; idx.push(a, a + 1, b + 1, a, b + 1, b); } }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); G.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); G.setAttribute('craie', new T.BufferAttribute(new Float32Array(cr), 1)); G.setIndex(idx); G.computeVertexNormals(); G.computeBoundingSphere();
  const [vx, vy] = VIS[nom]; G.userData = { vis: new T.Vector3(vx, vy + (nom === 'bac' ? f(vx, vy)[1] * .22 : 0), f(vx, vy)[1]) };
  return _geo[cle] = G;
}

/* ---------- un lot de prises instanciées, avec leurs vis, leurs traces et leurs réactions ---------- */
export class Prises {
  constructor(scene, liste, o = {}) { // liste : { nom, p, n, t (taille), a (angle), c (couleur), mag }
    this.liste = liste; this.meshes = []; this.scene = scene; this.vives = new Set(); this.objets = [];
    const par = {}; liste.forEach((h) => { const k = h.nom + (h.t > 1.1 ? '-g' : ''); (par[k] ||= []).push(h); });
    const m = matierePrise(), b = new T.Matrix4(), q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), q2 = new T.Quaternion();
    this.haut = new T.Vector3();
    for (const k in par) {
      const l = par[k], gros = k.endsWith('-g'), G0 = geoPrise(l[0].nom, gros ? 40 : PETIT ? 11 : 15, gros ? 96 : PETIT ? 30 : 42), G = G0.clone(), I = new T.InstancedMesh(G, m, l.length), et = new Float32Array(l.length * 2);
      I.userData.l = l; I.castShadow = I.receiveShadow = true; I.frustumCulled = false;
      l.forEach((h, i) => { h.I = I; h.i = i; h.q = orienter(h.n, h.a || 0); h.e = 1; h.v = 0; h.vis = G0.userData.vis; b.compose(h.p, h.q, new T.Vector3(h.t, h.t, h.t * (h.z || 1))); I.setMatrixAt(i, b); I.setColorAt(i, teinte(h.c)); et[i * 2] = h.mag ?? .5; et[i * 2 + 1] = 0; });
      G.setAttribute('etat', new T.InstancedBufferAttribute(et, 2)); G.attributes.etat.setUsage(T.DynamicDrawUsage); scene.add(I); this.meshes.push(I); this.objets.push(I, G);
    }
    this.vis = visserie(liste.map((h) => ({ p: h.vis.clone().multiplyScalar(h.t).applyQuaternion(h.q).add(h.p), q: h.q, r: Math.max(.028, .062 * h.t) }))); scene.add(...this.vis); this.objets.push(...this.vis);
    this.traces = traces(liste); scene.add(this.traces); this.objets.push(this.traces);
    this.mat = m;
  }
  etat(h, mag, lueur) { const a = h.I.geometry.attributes.etat; if (mag != null) a.array[h.i * 2] = mag; if (lueur != null) a.array[h.i * 2 + 1] = lueur; a.needsUpdate = true; }
  claque(h, force = 1) { h.v += 9 * force; h.lueur = Math.max(h.lueur || 0, .7 * force); this.vives.add(h); }
  avance(dt) {
    if (!this.vives.size) return false; const b = new T.Matrix4();
    for (const h of this.vives) {
      const f = -320 * (h.e - 1) - 15 * h.v; h.v += f * dt; h.e += h.v * dt; h.lueur = (h.lueur || 0) * Math.exp(-dt * 3.4);
      if (Math.abs(h.e - 1) < .002 && Math.abs(h.v) < .02 && h.lueur < .01) { h.e = 1; h.v = 0; h.lueur = 0; this.vives.delete(h); }
      b.compose(h.p, h.q, new T.Vector3(h.t * h.e, h.t * h.e, h.t * (h.z || 1) * (2 - h.e))); h.I.setMatrixAt(h.i, b); h.I.instanceMatrix.needsUpdate = true; this.etat(h, null, Math.max(h.lueur, h.fond || 0));
    }
    return true;
  }
  enleve() { this.objets.forEach((o) => { if (o.isObject3D) this.scene.remove(o); o.dispose?.(); }); }
}
export function orienter(n, a = 0) { // z = normale, y au plus près de la verticale
  const z = n.clone().normalize(), y = new T.Vector3(0, 1, 0); if (Math.abs(z.y) > .98) y.set(0, 0, -1); const x = new T.Vector3().crossVectors(y, z).normalize(); y.crossVectors(z, x);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), a));
}
let _metal; export const metal = () => _metal ||= new T.MeshStandardMaterial({ color: '#c9cbd6', metalness: 1, roughness: .26, envMapIntensity: 1.5 });
export function visserie(l) {
  const tete = new T.CylinderGeometry(1, 1.06, .62, 20).rotateX(Math.PI / 2).translate(0, 0, .02), six = new T.CylinderGeometry(.5, .5, .1, 6).rotateX(Math.PI / 2).translate(0, 0, .3);
  const A = new T.InstancedMesh(tete, metal(), l.length), B = new T.InstancedMesh(six, new T.MeshBasicMaterial({ color: '#07030e' }), l.length), m = new T.Matrix4();
  l.forEach((v, i) => { m.compose(v.p, v.q, new T.Vector3(v.r, v.r, v.r)); A.setMatrixAt(i, m); B.setMatrixAt(i, m); }); A.castShadow = true; A.receiveShadow = true; A.frustumCulled = B.frustumCulled = false; return [A, B];
}
export function traces(l) { // ombre de contact et poudre autour de chaque prise
  const G = new T.PlaneGeometry(2, 2), I = new T.InstancedMesh(G, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { t: { value: textures().trace } },
    vertexShader: 'attribute float mag;varying vec2 v;varying float m;void main(){v=uv;m=mag;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;varying vec2 v;varying float m;void main(){vec2 w=v-.5;float o=texture2D(t,w*1.35+vec2(.5,.56)).g*.62;float c=texture2D(t,v).r*m*.72;vec3 col=mix(vec3(.05,.01,.1),vec3(.82,.8,.86),c/(c+o*.8+1e-4));gl_FragColor=vec4(col,1.-(1.-o)*(1.-c));}' }), l.length);
  const m = new T.Matrix4(), a = new Float32Array(l.length); l.forEach((h, i) => { const s = h.t * 1.28; m.compose(h.p.clone().addScaledVector(h.n, .012), orienter(h.n, (h.a || 0) * .5), new T.Vector3(s * (h.sx || 1), s * (h.sy || 1), 1)); I.setMatrixAt(i, m); a[i] = h.halo ?? (h.mag ?? .5) * .45; });
  G.setAttribute('mag', new T.InstancedBufferAttribute(a, 1)); I.frustumCulled = false; I.renderOrder = 1; return I;
}

/* ---------- panneaux : une liste de facettes convexes ---------- */
export function panneaux(facettes) { // { s: [Vector3…] sens direct, c }
  const pos = [], nor = [], uv = [], col = [], bo = [];
  for (const f of facettes) {
    const s = f.s, n = f.n = new T.Vector3().crossVectors(s[1].clone().sub(s[0]), s[2].clone().sub(s[0])).normalize(), u = f.u = new T.Vector3(0, 1, 0).cross(n); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); const v = f.v = n.clone().cross(u), C = teinte(f.c), k = 1 + (f.k || 0);
    const O = f.O || s[0], bords = s.map((p) => { const d = [99, 99, 99, 99]; s.forEach((a, i) => { if (f.sans?.includes(i)) return; const b = s[(i + 1) % s.length], e = b.clone().sub(a).normalize(), w = p.clone().sub(a); d[i] = w.sub(e.multiplyScalar(w.dot(e))).length(); }); return d; });
    for (let i = 1; i < s.length - 1; i++) for (const q of [0, i, i + 1]) { const p = s[q], w = p.clone().sub(O); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(w.dot(u) + (f.du || 0), w.dot(v)); col.push(C.r * k, C.g * k, C.b * k); bo.push(...bords[q]); }
  }
  const G = new T.BufferGeometry(), A = (n, a, k) => G.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k)); A('position', pos, 3); A('normal', nor, 3); A('uv', uv, 2); A('color', col, 3); A('bords', bo, 4); return G;
}
// Volume : pyramide irrégulière vissée sur un pan. pts : polygone en mètres dans le plan du pan.
export function volume(p, n, pts, sommet, h, c, a = 0) {
  const q = orienter(n, a), M = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(q).add(p), S = M(sommet[0], sommet[1], h), l = pts.map(([x, y]) => M(x, y, -.03)), f = [], ks = [.05, -.1, .1, -.04, .06];
  l.forEach((A, i) => f.push({ s: [A, l[(i + 1) % l.length], S], c, k: ks[i % 5], du: i * .7 })); return f;
}

/* ---------- lettres ---------- */
export async function chargeLettres(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  for (const k in H) {
    const h = H[k], q = new Int16Array(b, 4 + n + h.o, h.n * 3), p = new Float32Array(q.length), uv = new Float32Array(h.n * 2), cr = new Float32Array(h.n);
    for (let i = 0; i < h.n; i++) { p[i * 3] = q[i * 3] / 2e4; p[i * 3 + 1] = q[i * 3 + 1] / 2e4; p[i * 3 + 2] = q[i * 3 + 2] / 2e4; uv[i * 2] = p[i * 3] * 1.1 + k.charCodeAt(0) * .37; uv[i * 2 + 1] = p[i * 3 + 1] * 1.1; cr[i] = .35 + .5 * Math.max(0, Math.sin(p[i * 3] * 7 + k.charCodeAt(0)) * Math.sin(p[i * 3 + 1] * 6 + 1)); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('uv', new T.BufferAttribute(uv, 2)); G.setAttribute('craie', new T.BufferAttribute(cr, 1)); G.setIndex(new T.BufferAttribute(new Uint16Array(b, 4 + n + h.o + h.n * 6, h.t * 3), 1)); G.computeVertexNormals(); G.computeBoundingSphere(); h.G = G;
  }
  return H;
}
export function matiereLettre(c, mag = .8) { const m = matierePrise({ color: teinte(c), roughness: .4 }); m.userData.etat = { value: new T.Vector2(mag, 0) }; return m; }
// Une lettre posée : p = ligne de base à gauche, e = taille du corps en mètres.
export function poseLettre(L, ch, p, q, e, mat, prof = 1) {
  const h = L[ch]; if (!h) return null; const m = new T.Mesh(h.G, mat); m.position.copy(p); m.quaternion.copy(q); m.scale.set(e, e, e * prof); m.castShadow = m.receiveShadow = true;
  m.userData.vis = h.v.map(([x, y, z]) => ({ p: new T.Vector3(x * e, y * e, z * e * prof + .002 * e).applyQuaternion(q).add(p), q, r: .034 * e })); return m;
}

/* ---------- magnésie : bouffées et poussière en suspension, calculées sur la carte graphique ---------- */
export class Poudre {
  constructor(scene, max) {
    this.max = max; this.i = 0; this.t = 0; const G = this.G = new T.BufferGeometry(), A = (n, k) => { const a = new T.BufferAttribute(new Float32Array(max * k), k); a.setUsage(T.DynamicDrawUsage); G.setAttribute(n, a); return a; };
    this.a = { position: A('position', 3), vit: A('vit', 3), vie: A('vie', 4) }; this.a.vie.array.fill(-99); this.fin = 0;
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, h: { value: 900 }, b: { value: textures().bruit }, coul: { value: new T.Color(1, .985, 1).multiplyScalar(.92) } },
      vertexShader: `attribute vec3 vit;attribute vec4 vie;uniform float t,h;varying float a,g;void main(){float d=t-vie.x,k=clamp(d/vie.y,0.,1.);g=vie.w;a=d<0.||k>=1.?0.:smoothstep(0.,.06,k)*pow(1.-k,1.6);
        vec3 p=position+vit*(1.-exp(-d*3.2))/3.2+vec3(sin(g*40.+d*1.3)*.1*d,-.16*d*d*fract(g*7.)+.05*d,cos(g*31.+d)*.08*d);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(h*vie.z*(.35+1.5*sqrt(k))*projectionMatrix[1][1]/-v.z,h*.55);if(a<=0.)gl_Position=vec4(2.,2.,2.,1.);a*=smoothstep(.2,1.4,-v.z);}`,
      fragmentShader: 'uniform sampler2D b;uniform vec3 coul;uniform float t;varying float a,g;void main(){vec2 u=gl_PointCoord-.5;float r=length(u)*2.;vec2 w=mat2(cos(g*9.),-sin(g*9.),sin(g*9.),cos(g*9.))*u;float n=texture2D(b,w*.45+g*3.1).r*.65+texture2D(b,w*1.1+g).b*.5;float c=smoothstep(1.,.1,r+(n-.55)*1.3)*a;if(c<.004)discard;gl_FragColor=vec4(coul*(.86+.5*n+.35*(-u.y)),c*.42);}' });
    this.o = new T.Points(G, this.m); this.o.frustumCulled = false; this.o.renderOrder = 6; scene.add(this.o);
  }
  bouffee(p, n, nb, force = 1, taille = .3, duree = 1.6) {
    const { position: P, vit: V, vie: L } = this.a;
    for (let k = 0; k < nb; k++) {
      const i = this.i = (this.i + 1) % this.max, a = Math.random() * 6.283, s = force * (.35 + Math.random() * 1.5), w = (.3 + Math.random()) * force; const d = new T.Vector3(Math.cos(a) * s, Math.sin(a) * s * .9 + .3 * force, 0).applyQuaternion(orienter(n)).addScaledVector(n, w);
      P.setXYZ(i, p.x + d.x * .06, p.y + d.y * .06, p.z + d.z * .06); V.setXYZ(i, d.x, d.y, d.z); L.setXYZW(i, this.t + Math.random() * .08, duree * (.5 + Math.random()), taille * (.5 + Math.random()), Math.random());
    }
    P.needsUpdate = V.needsUpdate = L.needsUpdate = true; this.fin = Math.max(this.fin, this.t + duree * 1.6);
  }
  avance(dt, h) { this.t += dt; this.m.uniforms.t.value = this.t; this.m.uniforms.h.value = h; this.o.visible = this.t < this.fin; return this.o.visible; }
}
export function poussiere(scene, nb, boite) {
  const G = new T.BufferGeometry(), r = hasard(77), p = new Float32Array(nb * 3), g = new Float32Array(nb); for (let i = 0; i < nb; i++) { p[i * 3] = r(); p[i * 3 + 1] = r(); p[i * 3 + 2] = r(); g[i] = r(); }
  G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('g', new T.BufferAttribute(g, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, h: { value: 900 }, c: { value: new T.Vector3() }, b: { value: new T.Vector3(...boite) }, f: { value: 1 } },
    vertexShader: 'attribute float g;uniform float t,h;uniform vec3 c,b;varying float a;void main(){vec3 p=position*b+vec3(sin(t*.17+g*40.)*.5,t*.05*(g-.3),cos(t*.13+g*27.)*.5);p=mod(p-c,b)-b*.5+c;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;gl_PointSize=clamp(h*.012*(.5+g)/d*projectionMatrix[1][1],1.2,h*.02);a=smoothstep(.3,1.2,d)*smoothstep(b.x*.5,b.x*.2,d)*(.25+.75*g*(.6+.4*sin(t*1.1+g*50.)));}',
    fragmentShader: 'uniform float f;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.93,.86)*a*f*smoothstep(1.,.2,r)*.5,1.);}' });
  const o = new T.Points(G, m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); return o;
}
export function faisceau(p, vers, r0, r1, c, force) { // projecteur visible dans la poudre en suspension
  const L = p.distanceTo(vers), G = new T.CylinderGeometry(r0, r1, L, 40, 1, true).translate(0, -L / 2, 0), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: teinte(c) }, f: { value: force }, t: { value: 0 }, b: { value: textures().bruit } },
    vertexShader: 'varying vec2 v;varying vec3 n,w;varying float d;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);w=normalize(-q.xyz);d=-q.z;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'uniform vec3 c;uniform float f,t;uniform sampler2D b;varying vec2 v;varying vec3 n,w;varying float d;void main(){float e=pow(abs(dot(normalize(n),w)),2.4);float z=texture2D(b,vec2(v.x*2.+t*.01,v.y*.7+t*.02)).r;gl_FragColor=vec4(c*f*e*pow(v.y,1.5)*(.45+.9*z)*smoothstep(.5,5.,d),1.);}' });
  const o = new T.Mesh(G, m); o.position.copy(p); o.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), vers.clone().sub(p).normalize()); o.renderOrder = 4; o.frustumCulled = false; return o;
}

/* ---------- salle : reflets ---------- */
export function reflets(R, teintes = ['#ffffff', '#ffd9a0', '#ff5fa2', '#4a7dff']) {
  const s = new T.Scene(), B = (w, h, d, x, y, z, c, i) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  B(40, 26, 40, 0, 4, 0, '#3a1f78', .32); B(40, .2, 40, 0, -8, 0, '#6a3bb8', .5);
  B(9, .2, 3, -5, 12, 5, teintes[0], 15); B(3, .2, 9, 7, 12, 1, teintes[1], 12); B(8, .2, 2.2, 3, 12, 11, teintes[0], 11); B(.2, 8, 5, -17, 4, 5, teintes[2], 3.2); B(.2, 8, 5, 17, 3, 6, teintes[3], 3.2); B(10, 5, .2, 0, 3, 18, teintes[0], 1.5);
  const g = new T.PMREMGenerator(R), t = g.fromScene(s, .02).texture; g.dispose(); return t;
}

/* ---------- rendu : profondeur de champ, halo, étalonnage, grain ---------- */
/* Téléphone : la netteté suit l'appareil. Si baisser ne change rien (économie d'énergie, 30 images par seconde), on n'insiste pas. */
function rythme(min) {
  let t = [], q = 1, avant = 0, qa = 1, sans = 0, pause = 4, haut = 0, somme = 0; const r = { q: 1, trop: false };
  r.mesure = ms => {
    if (ms > 900 || pause-- > 0) return false; pause = 0; t.push(ms); somme += ms; if (t.length < 12 && (somme < 900 || t.length < 4)) return false; somme = 0; const m = t.sort((a, b) => a - b)[t.length >> 1]; t = [];
    if (m <= 20.5) { avant = sans = haut = 0; return false; }
    if (avant && m > avant * .9) { if (++sans > 1) { pause = 600; avant = sans = 0; if (m > 29 && m < 36) { r.q = q = qa; return true; } return false; } } else { sans = 0; qa = q; }
    const n = Math.max(min, m > 110 ? 0 : q * Math.max(.62, Math.min(.88, Math.sqrt(15 / m)))); if (n === q) { if (m > 75 && ++haut > 1) r.trop = true; avant = 0; return false; }
    avant = m; q = r.q = n; pause = 3; return true;
  };
  return r;
}
export class Rendu {
  constructor(toile, o = {}) {
    const R = this.R = new T.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
    if (!R.capabilities.isWebGL2) throw new Error('webgl2'); R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.info.autoReset = true; textures(Math.min(8, R.capabilities.getMaxAnisotropy()));
    this.q = 1; this.max = o.dpr || (PETIT ? 1.15 : 1.5); this.temps = []; this.toile = toile;
    const H = { type: T.HalfFloatType, depthBuffer: false }; this.A = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: PETIT ? 2 : 4 }); this.A.depthTexture = new T.DepthTexture(4, 4); this.B = new T.WebGLRenderTarget(4, 4, H); this.C = new T.WebGLRenderTarget(4, 4, H); this.D = new T.WebGLRenderTarget(4, 4, H);
    const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (u, f) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: V, fragmentShader: f });
    const u = this.u = { foc: { value: 8 }, ouv: { value: .5 }, near: { value: .1 }, far: { value: 100 }, px: { value: new T.Vector2() }, s: { value: this.A.texture }, z: { value: this.A.depthTexture } };
    const CO = 'uniform sampler2D s,z;uniform float foc,ouv,near,far;uniform vec2 px;varying vec2 v;float prof(vec2 q){float d=texture2D(z,q).r;return near*far/(far-d*(far-near));}float coc(vec2 q){float d=prof(q);return clamp(ouv*abs(d-foc)/max(d,.2)*(d<foc?1.5:1.),0.,1.);}';
    this.mFlou = M(u, CO + `void main(){float c0=coc(v);vec3 a=texture2D(s,v).rgb;float w=1.;float R=max(c0,.12)*px.y*0.+max(c0,.1)*.016;for(int i=1;i<${PETIT ? 11 : 20};i++){float f=float(i),r=sqrt(f/${PETIT ? 11 : 20}.)*R,t=f*2.39996;vec2 q=v+vec2(cos(t)*px.x,sin(t))*r;float c=coc(q);float k=smoothstep(r*.45,r*.95+1e-4,c*.016)+.04;vec3 e=texture2D(s,q).rgb;e=min(e,vec3(6.));a+=e*k;w+=k;}gl_FragColor=vec4(a/w,1.);}`);
    this.mClair = M({ s: { value: this.B.texture } }, 'uniform sampler2D s;varying vec2 v;void main(){vec2 p=1./vec2(textureSize(s,0));vec3 c=vec3(0.);for(int i=0;i<4;i++){c+=texture2D(s,v+p*vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)).rgb*.25;}float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,vec3(8.))*smoothstep(.85,2.,l),1.);}');
    this.uF = { s: { value: null }, d: { value: new T.Vector2() } }; this.mGauss = M(this.uF, 'uniform sampler2D s;uniform vec2 d;varying vec2 v;void main(){vec3 c=texture2D(s,v).rgb*.16;for(int i=1;i<8;i++){float f=float(i),w=.16*exp(-f*f/18.);c+=(texture2D(s,v+d*f*1.6).rgb+texture2D(s,v-d*f*1.6).rgb)*w;}gl_FragColor=vec4(c*.88,1.);}');
    this.uE = { ...u, fl: { value: this.B.texture }, ha: { value: this.C.texture }, t: { value: 0 }, expo: { value: 1 }, vig: { value: .32 }, voile: { value: 0 }, ch: { value: 1 } };
    this.mFin = M(this.uE, CO + `uniform sampler2D fl,ha;uniform float t,expo,vig,voile,ch;
      vec3 neutre(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));const float a=.72;if(p<a)return c;float d=1.-a,n=1.-d*d/(p+d-a);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 w=v-.5;float r2=dot(w,w);float c=coc(v);vec2 k=w*r2*.006*ch;vec3 a=vec3(texture2D(s,v+k).r,texture2D(s,v).g,texture2D(s,v-k).b);a=mix(a,texture2D(fl,v).rgb,smoothstep(.08,.3,c));
      a+=texture2D(ha,v).rgb*.5;a*=expo;a*=1.-vig*smoothstep(.12,.62,r2);a=mix(a,vec3(.94,.93,.97),voile);a=neutre(a);
      float l=dot(a,vec3(.2126,.7152,.0722));a=mix(vec3(l),a,1.1);a=max(a,0.);a=mix(a*12.92,1.055*pow(a,vec3(1./2.4))-.055,step(.0031308,a));a+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.028;gl_FragColor=vec4(a,1.);}`);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); this.tri = new T.Mesh(g, this.mFin); this.tri.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.tri); this.oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  taille(w, h) {
    this.w = w; this.h = h; const d = Math.min(devicePixelRatio || 1, this.max) * this.q, W = Math.max(2, Math.round(w * d)), K = Math.max(2, Math.round(h * d)); this.R.setPixelRatio(1); this.R.setSize(W, K, false); this.H = K;
    this.A.setSize(W, K); this.B.setSize(W >> 1, K >> 1); this.C.setSize(W >> 3, K >> 3); this.D.setSize(W >> 3, K >> 3); this.u.px.value.set(K / W, 1);
  }
  passe(m, c) { this.tri.material = m; this.R.setRenderTarget(c); this.R.render(this.sc, this.oc); }
  image(scene, cam, t) {
    this.u.near.value = cam.near; this.u.far.value = cam.far; this.uE.t.value = t; const R = this.R; R.setRenderTarget(this.A); R.render(scene, cam); this.passe(this.mFlou, this.B); this.passe(this.mClair, this.C);
    this.uF.s.value = this.C.texture; this.uF.d.value.set(1 / this.C.width, 0); this.passe(this.mGauss, this.D); this.uF.s.value = this.D.texture; this.uF.d.value.set(0, 1 / this.C.height); this.passe(this.mGauss, this.C); this.passe(this.mFin, null);
  }
  // La définition baisse si l'appareil peine, remonte prudemment.
  mesure(dt) {
    if (PETIT) { const r = this.ryt ||= rythme(.5); if (r.mesure(dt * 1000)) { this.q = r.q; this.taille(this.w, this.h); } this.trop = r.trop; this.lent = r.q <= .5; return; }
    this.temps.push(dt); this.somme = (this.somme || 0) + dt; if (this.temps.length < 40 && !(this.somme > 1.5 && this.temps.length > 7)) return; const l = this.temps.sort((a, b) => a - b)[this.temps.length * .6 | 0]; this.temps = []; this.somme = 0;
    if (this.q <= .52 && l > .05) this.lent = true; if (this.q <= .52 && l > .13) this.trop = true; const q = this.q; if (l > .026) this.q = Math.max(.5, q * (l > .06 ? .6 : .82)); else if (l < .012 && q < 1 && !this.bas) { this.q = Math.min(1, q * 1.12); } if (this.q < q) this.essais = (this.essais || 0) + 1; if (this.essais > 2 || this.q <= .5) this.bas = true; if (this.q !== q) this.taille(this.w, this.h);
  }
}
export function soleil(scene, couleur, force, demi, carte) {
  const l = new T.DirectionalLight(couleur, force); l.castShadow = true; l.shadow.mapSize.set(carte, carte); Object.assign(l.shadow.camera, { left: -demi, right: demi, top: demi, bottom: -demi, near: 1, far: 60 }); l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 3; scene.add(l, l.target); l.userData.demi = demi; return l;
}
export function placeSoleil(l, cible, dir) { // calé au pixel de la carte d'ombre, pour que les ombres ne scintillent pas
  l.target.position.copy(cible); l.position.copy(cible).addScaledVector(dir, 30); l.target.updateMatrixWorld();
}

/* Toucher une prise ou une lettre : elle claque et lâche un nuage. */
export function gestes({ cam, poudre, prises, lettres, solides, taille, actif, presse, vise, calme }) {
  const rayon = new T.Raycaster(), pt = new T.Vector2();
  const sous = (e) => { const [W, H] = taille(); pt.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); rayon.setFromCamera(pt, cam); rayon.far = 26; const r = rayon.intersectObjects([...solides, ...prises().meshes, ...lettres], false)[0]; if (!r || solides.includes(r.object)) return null; return r.object.isInstancedMesh ? { h: r.object.userData.l[r.instanceId], r } : { m: r.object, r }; };
  const libre = (e) => !e.target.closest?.('a,button,input,select,label,header,footer,.plaque,.sol-texte,.pose');
  addEventListener('click', (e) => { if (!actif() || !libre(e)) return; const s = sous(e); if (!s) return; const n = s.h ? s.h.n : new T.Vector3(0, 0, 1); if (s.h) prises().claque(s.h, 1.2); else presse(s.m); poudre.bouffee(s.r.point.clone().addScaledVector(n, .08), n, 18, s.h ? 1.2 : 1.8, s.h ? .32 : .6, 1.8); });
  if (calme) return; let der = 0, sur = null;
  addEventListener('pointermove', (e) => { const [W, H] = taille(); vise.x = e.clientX / W * 2 - 1; vise.y = e.clientY / H * 2 - 1; const t = performance.now(); if (t - der < 70 || !actif()) return; der = t; const s = libre(e) ? sous(e) : null, k = s && (s.h || s.m); document.body.style.cursor = k ? 'pointer' : ''; if (s?.h && s.h !== sur) prises().claque(s.h, .3); sur = k; }, { passive: true });
}
