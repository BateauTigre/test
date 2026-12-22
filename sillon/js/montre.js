// La montre Sillon, construite en code. 1 unité = 1 mm, le cadran regarde vers +Z.
import * as THREE from '../vendor/three-r188.min.js';

export const R = 16.8;                                   // rayon du cadran
export const C0 = new THREE.Vector2(-4.7, -4.7);         // centre de la petite seconde
const TAU = Math.PI * 2;

/* ---------- outils ---------- */
const lathe = (pts, seg = 256) =>
  new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(Math.max(r, 1e-4), z)), seg).rotateX(Math.PI / 2);

// arc de superellipse, pour des galbes continus
const arc = (r0, z0, r1, z1, n = 2.4, k = 28, flip = false) => {
  const out = [];
  for (let i = 0; i <= k; i++) {
    const a = (i / k) * Math.PI / 2;
    const s = Math.pow(Math.sin(a), 2 / n), c = 1 - Math.pow(Math.cos(a), 2 / n);
    out.push(flip ? [r0 + (r1 - r0) * c, z0 + (z1 - z0) * s] : [r0 + (r1 - r0) * s, z0 + (z1 - z0) * c]);
  }
  return out;
};

/* ---------- matières ---------- */
const GLSL_VARS = 'varying vec3 vP;varying vec3 vAx;varying vec3 vAy;varying vec3 vAz;\n';
function hook(mat, { uniforms = {}, head = '', normal = '', aniso = '', color = '', out = '' }) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = GLSL_VARS + s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      vP=position; vAx=normalMatrix*vec3(1.,0.,0.); vAy=normalMatrix*vec3(0.,1.,0.); vAz=normalMatrix*vec3(0.,0.,1.);`);
    s.fragmentShader = GLSL_VARS + head + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + color)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + (aniso ? `#ifdef USE_ANISOTROPY
        { vec3 tO; ${aniso}
          vec3 tV = normalize(vAx*tO.x+vAy*tO.y+vAz*tO.z); tV = normalize(tV-normal*dot(tV,normal));
          material.anisotropyT = tV; material.anisotropyB = normalize(cross(normal,tV)); }
        #endif` : ''))
      .replace('#include <opaque_fragment>', out + '\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => head + normal + aniso + color + out;
  return mat;
}
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
const metal = (color, roughness, extra = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, side: THREE.DoubleSide, ...extra });
const CIRC = 'tO = vec3(-vP.y, vP.x, 0.)/max(length(vP.xy),1e-3);';

/* ---------- valeurs partagées avec les shaders ---------- */
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWave: { value: 0 }, uWaveA: { value: 1 },
  uTouch: { value: new THREE.Vector3(0, 0, 99) },
  uHM: { value: new THREE.Vector2() },
  uColA: { value: new THREE.Color() }, uColB: { value: new THREE.Color() }, uFront: { value: 2 },
  uLume: { value: new THREE.Color('#9fd0ff') }, uOpen: { value: 0 },
};

const DIAL_HEAD = NOISE + `
uniform float uNight,uWave,uWaveA,uFront,uTime,uOpen; uniform vec3 uTouch,uColA,uColB,uLume; uniform vec2 uHM;
const float R=${R.toFixed(3)}; const vec2 C0=vec2(${C0.x.toFixed(3)},${C0.y.toFixed(3)}); const float NS=15.;
// famille de cercles qui part de la petite seconde et finit au bord du cadran
float onde(vec2 p,out vec2 g){ vec2 d=p-C0; float A=R*R-dot(C0,C0); float b=dot(d,C0);
  float t=(b+sqrt(b*b+A*dot(d,d)))/A; g=(d+t*C0)/max(A*t-b,1e-3); return t; }
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
vec2 dirA(float a){return vec2(sin(a),cos(a));}
float gT; vec2 gG; float gPh;
`;
export function dialMaterial() {
  const m = metal('#ffffff', 0.34, { anisotropy: 0.75, side: THREE.FrontSide });
  return hook(m, {
    uniforms: U, head: DIAL_HEAD,
    color: `
      gT = onde(vP.xy,gG); gPh = gT*NS;
      vec3 cd = mix(uColA,uColB, 1.-smoothstep(uFront-.02,uFront+.02,gT));
      float prof = .5-.5*cos(6.28318*gPh);
      float keep = 1.-smoothstep(.25,.6,fwidth(gPh));
      cd *= mix(1., mix(.72,1.08,prof), keep);
      diffuseColor.rgb = cd;`,
    normal: `
      { vec2 dir = normalize(gG+1e-6);
        float k2 = 1.-smoothstep(.25,.6,fwidth(gPh));
        float s = -.40*sin(6.28318*gPh)*k2;                       // sillons
        float w = (gT-uWave)/.055; s += .34*w*exp(-w*w)*uWaveA;    // l'onde de la seconde
        vec2 nn = dir*s;
        vec2 td = vP.xy-uTouch.xy; float tr=length(td); float tw=(tr-uTouch.z*15.)/1.3;
        nn += td/max(tr,.01)*.6*tw*exp(-tw*tw)*exp(-uTouch.z*1.1);
        normal = normalize(vAx*nn.x+vAy*nn.y+normalize(vAz)); }`,
    aniso: 'vec2 q=normalize(gG+1e-6); tO=vec3(-q.y,q.x,0.);',
    out: `
      { vec2 sh=vec2(.55,-.75)*(1.-uOpen); float k=1.-uOpen;
        float a=seg(vP.xy-sh,vec2(0.),dirA(uHM.x)*8.6); float b=seg(vP.xy-sh*1.35,vec2(0.),dirA(uHM.y)*14.);
        float o=(1.-.42*k*(1.-smoothstep(.15,1.15,a)))*(1.-.36*k*(1.-smoothstep(.05,1.2,b)));
        float r=length(vP.xy); o*=mix(1.,1.-.55*smoothstep(R-2.4,R,r),k);
        o*=1.-.5*(1.-smoothstep(2.3,3.3,length(vP.xy-C0)));
        outgoingLight*=o;
        float pr=.5-.5*cos(6.28318*gPh); float ke=1.-smoothstep(.25,.6,fwidth(gPh));
        float ln=mix(.35,pow(pr,5.),ke);
        float w=(gT-uWave); float fr=exp(-w*w/.0035)+.45*exp(-max(uWave-gT,0.)*7.)*step(gT,uWave);
        float tr=length(vP.xy-uTouch.xy); float tw=(tr-uTouch.z*15.); float tf=exp(-tw*tw/3.2)*exp(-uTouch.z*.9);
        float br=smoothstep(.0,.1,gT);
        outgoingLight += uLume*uNight*br*(ln*(.10+1.15*fr*uWaveA+1.7*tf)+.05*fr*uWaveA+.10*tf)*o; }`,
  });
}
const lumeMat = () => hook(new THREE.MeshPhysicalMaterial({ color: '#eef1f0', roughness: 0.55, metalness: 0, side: THREE.DoubleSide }), {
  uniforms: U, head: 'uniform float uNight; uniform vec3 uLume;\n', out: 'outgoingLight += uLume*uNight*1.25;',
});
const strapMaterial = (col) => hook(new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.6, metalness: 0, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff') }), {
  head: NOISE + 'varying vec2 vS;\n',
  normal: `{ vec2 q=vUv*3.4; float e=.35; float f=1.-smoothstep(.3,1.2,fwidth(q.x)+fwidth(q.y));
     float a=vn(q),b=vn(q+vec2(e,0.)),c=vn(q+vec2(0.,e)); normal=normalize(normal+(vAx*(a-b)+vAy*(a-c))*.42*f); }`,
  out: 'outgoingLight *= mix(.25,1.,smoothstep(17.5,22.5,length(vec2(vP.x*.55,vP.y)))+step(vP.z,-14.)*.0+smoothstep(-6.,-14.,vP.z));',
});

/* ---------- pièces ---------- */
// aiguille à deux facettes : contour (y, demi-largeur), arête centrale plus haute
function facetHand(sections, h, base = 0.12) {
  const v = [];
  const tri = (a, b, c) => v.push(...a, ...b, ...c);
  for (let i = 0; i < sections.length - 1; i++) {
    const [y0, w0] = sections[i], [y1, w1] = sections[i + 1];
    const r0 = [0, y0, h * Math.min(1, w0 / 0.3)], r1 = [0, y1, h * Math.min(1, w1 / 0.3)];
    for (const s of [-1, 1]) {
      const a = [s * w0, y0, 0], b = [s * w1, y1, 0], a2 = [s * w0, y0, -base], b2 = [s * w1, y1, -base];
      if (s < 0) { tri(a, r0, r1); tri(a, r1, b); tri(a2, a, b); tri(a2, b, b2); }
      else { tri(r0, a, b); tri(r0, b, r1); tri(a, a2, b2); tri(a, b2, b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}
function gear(r, teeth, hub, spokes, depth = 0.35, tooth = 0.42) {
  const s = new THREE.Shape(); const n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; const k = i % 4; const rr = k === 1 || k === 2 ? r : r - tooth; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(rr, 0); }
  const ri = r - tooth - r * 0.13, rh = hub, w = r * 0.055 + 0.08;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * TAU, a1 = ((i + 1) / spokes) * TAU; const p = new THREE.Path();
    p.absarc(0, 0, ri, a0 + w / ri, a1 - w / ri, false); p.absarc(0, 0, rh, a1 - w / rh, a0 + w / rh, true); p.closePath(); s.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 40 });
}
// pont : enveloppe lissée de plusieurs disques (tangentes extérieures)
function bridge(discs, depth) {
  const pts = [];
  for (const [x, y, r] of discs) for (let i = 0; i < 64; i++) pts.push([x + Math.cos(i / 64 * TAU) * r, y + Math.sin(i / 64 * TAU) * r]);
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (ps) => { const h = []; for (const p of ps) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  const hull = [...half(pts), ...half([...pts].reverse())];
  return new THREE.ExtrudeGeometry(new THREE.Shape(hull.map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 4 });
}

export function buildWatch(anisoMax = 8) {
  const root = new THREE.Group();
  const parts = {};
  const part = (name, lift, order) => { const g = new THREE.Group(); g.userData = { lift, order }; parts[name] = g; root.add(g); return g; };
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

  /* boîte galet */
  const steel = '#dcdfe1';
  const satin = hook(metal(steel, 0.3, { anisotropy: 0.8 }), { aniso: CIRC });
  const poli = metal('#dfe2e4', 0.055);
  const noir = metal('#24282b', 0.35);
  const boite = part('boite', -17, 0);
  add(boite, lathe([[0, -4.5], [12, -4.5], ...arc(12, -4.5, 19.5, -0.2, 2.5, 40)]), satin);
  add(boite, lathe(arc(19.5, -0.2, 18.75, 1.7, 2.2, 20, true)), satin);
  add(boite, lathe([[18.75, 1.7], [18.62, 1.72], [18.55, 1.62], [18.2, 1.5]]), noir);
  add(boite, lathe([[18.2, 1.5], [17.4, 1.3], [17.3, -1.4], [0, -1.6]]), hook(metal('#8f9497', 0.4, { anisotropy: 0.6 }), { aniso: CIRC }));
  const crown = new THREE.Shape(); const nT = 44;
  for (let i = 0; i <= nT * 4; i++) { const a = i / (nT * 4) * TAU, k = i % 4, r = k === 1 || k === 2 ? 2.35 : 2.2; i ? crown.lineTo(Math.cos(a) * r, Math.sin(a) * r) : crown.moveTo(r, 0); }
  add(boite, new THREE.ExtrudeGeometry(crown, { depth: 1.5, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.18, bevelSegments: 3 }).rotateY(Math.PI / 2), poli, 19.35, 0, -0.9);

  /* lunette + verre */
  const lun = part('lunette', 21, 0.7);
  add(lun, lathe([[18.55, 1.75], ...arc(18.72, 1.8, 17.5, 2.75, 2, 18, true)]), poli);
  add(lun, lathe([[17.5, 2.75], [17.25, 2.6], [16.7, 1.72]]), hook(metal('#a9aeb1', 0.28, { anisotropy: 0.7 }), { aniso: CIRC }));
  const verre = part('verre', 33, 1);
  const glassPts = []; for (let i = 0; i <= 60; i++) { const r = 17.46 * i / 60; glassPts.push([r, 4.35 - 1.5 * Math.pow(r / 17.46, 2.6) - 0.35 * Math.pow(r / 17.46, 14)]); }
  const glass = new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.0, metalness: 0, ior: 1.5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  add(verre, lathe(glassPts), glass).renderOrder = 5;
  // tranche du verre : visible seulement quand la montre est ouverte
  const tranche = new THREE.MeshPhysicalMaterial({ color: '#f4fafb', roughness: 0.1, metalness: 0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  add(verre, lathe([[17.46, 2.5], [17.46, 1.7], [17.2, 1.55], [16.9, 1.6]]), tranche).renderOrder = 4;
  add(verre, lathe(glassPts.map(([r, z]) => [r, z - 0.05])), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })).renderOrder = 3;

  /* cadran */
  const cad = part('cadran', 7.5, 0.35);
  const dialM = dialMaterial();
  const dial = add(cad, new THREE.CircleGeometry(R + 0.1, 256), dialM, 0, 0, 1.6); dial.name = 'dial';
  add(cad, lathe([[0, 1.1], [R + 0.05, 1.1], [R + 0.05, 1.59]]), noir);
  // la goutte : petite seconde
  add(cad, lathe([[0, 0], ...Array.from({ length: 24 }, (_, i) => { const r = 2.1 * (i + 1) / 24; return [r, 0.34 * Math.pow(r / 2.1, 2.2)]; }), [2.22, 0.42], [2.36, 0.38], [2.46, 0.1], [2.5, -0.05]], 128), poli, C0.x, C0.y, 1.62);
  // index facettés
  const lume = lumeMat();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    for (const off of i ? [0] : [-0.42, 0.42]) {
      const L = i % 3 ? 1.7 : 2.5; const g = facetHand([[-L, 0.26], [0, 0.26]], 0.34, 0.2);
      const h = new THREE.Group(); h.rotation.z = -a; h.position.z = 1.8; cad.add(h);
      add(h, g, poli, off, 15.7, 0);
      add(h, new THREE.BoxGeometry(0.17, L * 0.8, 0.05), lume, off, 15.7 - L / 2, 0.33);
    }
  }
  // signature
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 384;
  const label = new THREE.CanvasTexture(cv); label.colorSpace = THREE.SRGBColorSpace; label.anisotropy = anisoMax;
  const labelMat = new THREE.MeshBasicMaterial({ map: label, transparent: true, depthWrite: false });
  add(cad, new THREE.PlaneGeometry(6.4, 2.4), labelMat, 0, 8.4, 1.66).renderOrder = 2;
  const drawLabel = (ink) => { const c = cv.getContext('2d'); c.clearRect(0, 0, 1024, 384); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '300px Murmure'; c.fillText('Sillon', 512, 200); label.needsUpdate = true; };

  /* aiguilles */
  const aig = part('aiguilles', 14, 0.6);
  const hG = new THREE.Group(), mG = new THREE.Group(), sG = new THREE.Group(); aig.add(hG, mG, sG);
  hG.position.z = 2.25; mG.position.z = 2.65; sG.position.set(C0.x, C0.y, 2.1);
  add(hG, facetHand([[-2.6, 0.02], [-1.8, 0.36], [0, 0.62], [7.2, 0.46], [8.8, 0.02]], 0.24), poli);
  add(mG, facetHand([[-3.4, 0.02], [-2.4, 0.3], [0, 0.5], [12.2, 0.32], [14.4, 0.02]], 0.22), poli);
  add(hG, new THREE.BoxGeometry(0.3, 4.2, 0.05), lume, 0, 5, 0.23);
  add(mG, new THREE.BoxGeometry(0.22, 8, 0.05), lume, 0, 8.1, 0.21);
  add(aig, lathe([[0, 3.12], [0.55, 3.1], [0.72, 2.95], [0.74, 1.7]], 64), poli);
  const verm = new THREE.MeshPhysicalMaterial({ color: '#e8371c', roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide });
  add(sG, facetHand([[-0.7, 0.05], [0, 0.13], [1.7, 0.07], [1.95, 0.02]], 0.08, 0.06), verm);
  add(sG, lathe([[0, 0.22], [0.2, 0.2], [0.26, 0.1], [0.26, -0.5]], 32), verm);

  /* mouvement */
  const mvt = part('mouvement', -5, 0.15);
  const cotes = hook(metal('#d9dcde', 0.26, { anisotropy: 0.7 }), {
    head: '',
    normal: 'if(abs(dot(normal,normalize(vAz)))>.9){ float x=(vP.x*.8+vP.y*.6)/1.9; float s=(fract(x)-.5)*.5; normal=normalize(normal-(normalize(vAx)*.8+normalize(vAy)*.6)*s); }',
    aniso: 'tO=vec3(-.6,.8,0.);',
  });
  const perle = hook(metal('#c2c7ca', 0.34, { anisotropy: 0.7 }), {
    normal: 'if(abs(dot(normal,normalize(vAz)))>.9){ vec2 q=mod(vP.xy,1.5)-.75; float r=length(q); normal=normalize(normal+(normalize(vAx)*q.x+normalize(vAy)*q.y)*.16); }',
    aniso: 'vec2 q=mod(vP.xy,1.5)-.75; tO=vec3(-q.y,q.x,0.)/max(length(q),.02);',
  });
  const laiton = hook(metal('#e0b988', 0.24, { anisotropy: 0.6 }), { aniso: CIRC });
  const rubis = new THREE.MeshPhysicalMaterial({ color: '#d1063a', roughness: 0.12, metalness: 0.85 });
  const bleu = metal('#2b4fae', 0.12);
  add(mvt, lathe([[0, -2.4], [16.2, -2.4], [16.4, -2.2], [16.4, -1.3], [16.2, -1.12], [0, -1.1]]), perle);
  const spin = [];
  const wheel = (x, y, z, r, t, sp, speed, m = laiton) => { const g = add(mvt, gear(r, t, r * 0.2, sp), m, x, y, z); spin.push([g, speed]); add(mvt, new THREE.CylinderGeometry(0.22, 0.22, 2, 24).rotateX(Math.PI / 2), poli, x, y, z); return g; };
  const barrel = add(mvt, gear(5.6, 84, 0.1, 0, 0.5), laiton, -7.4, 6.8, -0.9); spin.push([barrel, 0.01]);
  add(mvt, lathe([[0, 0.9], [4.2, 0.9], [4.4, 0.75], [4.4, 0]], 128), hook(metal('#c3c7c9', 0.25, { anisotropy: 0.85 }), { aniso: CIRC }), -7.4, 6.8, -0.4);
  wheel(0, 0, 0.0, 4.4, 64, 5, -0.05); wheel(5.6, 4.1, -0.6, 3.4, 56, 4, 0.18); wheel(9.4, -0.6, 0.05, 3, 48, 4, -0.5);
  wheel(C0.x, C0.y, -0.5, 3.3, 60, 5, 0.105);
  const esc = wheel(7.6, -5.4, -0.55, 1.9, 20, 4, 0, metal('#cfd3d5', 0.12));
  // balancier et spiral
  const bal = new THREE.Group(); bal.position.set(1.4, -10, 0.15); mvt.add(bal);
  { const s = new THREE.Shape(); s.absarc(0, 0, 4.3, 0, TAU, false);
    for (let i = 0; i < 3; i++) { const p = new THREE.Path(), a = i / 3 * TAU; p.absarc(0, 0, 3.6, a + 0.09, a + TAU / 3 - 0.09, false); p.absarc(0, 0, 0.75, a + TAU / 3 - 0.45, a + 0.45, true); p.closePath(); s.holes.push(p); }
    add(bal, new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3, curveSegments: 80 }), metal('#e6c08d', 0.12));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; add(bal, new THREE.CylinderGeometry(0.2, 0.2, 0.5, 20).rotateZ(Math.PI / 2 + a), poli, Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0.25); } }
  class Spi extends THREE.Curve { getPoint(t) { const a = t * TAU * 8, r = 0.6 + 2.3 * t; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0); } }
  const spiral = add(mvt, new THREE.TubeGeometry(new Spi(), 700, 0.035, 5), bleu, 1.4, -10, 1);
  // ponts
  add(mvt, bridge([[-13, 1.2, 1.4], [-3.4, 12.4, 1.7], [-10.5, 9.4, 3]], 0.55), cotes, 0, 0, 1.05);
  add(mvt, bridge([[13, 5.4, 1.5], [5.6, 4.1, 1.35], [10.4, 8.4, 1.8]], 0.55), cotes, 0, 0, 0.75);
  add(mvt, bridge([[13.2, -3.4, 1.4], [7.6, -5.4, 1.1]], 0.5), cotes, 0, 0, 0.55);
  add(mvt, bridge([[-8.6, -11.4, 1.7], [1.4, -10, 1]], 0.5), cotes, 0, 0, 1.35);
  const jewel = (x, y, z, r = 0.5) => { add(mvt, new THREE.CylinderGeometry(r, r, 0.2, 40).rotateX(Math.PI / 2), rubis, x, y, z); add(mvt, new THREE.TorusGeometry(r * 1.12, 0.09, 12, 48), laiton, x, y, z + 0.08); };
  jewel(5.6, 4.1, 1.42); jewel(7.6, -5.4, 1.2, 0.42); jewel(1.4, -10, 2, 0.55); jewel(9.4, -0.6, 0.5, 0.35);
  const screw = (x, y, z) => { add(mvt, lathe([[0, 0.24], [0.5, 0.24], [0.6, 0.14], [0.6, -0.1]], 40), bleu, x, y, z); const b = add(mvt, new THREE.BoxGeometry(1.0, 0.13, 0.02), noir, x, y, z + 0.245); b.rotation.z = x * 3 + y; };
  screw(-13, 1.2, 1.75); screw(-3.4, 12.4, 1.75); screw(13, 5.4, 1.45); screw(10.8, 8.6, 1.45); screw(13.2, -3.4, 1.2); screw(-8.6, -11.4, 2);

  /* bracelet */
  const brac = new THREE.Group(); boite.add(brac);
  const sm = strapMaterial('#20262a'); sm.defines.USE_UV = '';
  { const P = [], I = [], UV = [], N = 220, M = 40, n = 2.7, A = 29.5, B = 25.5, cz = -28.1;
    const pt = (th) => { const c = Math.cos(th), s = Math.sin(th); return [Math.sign(s) * A * Math.pow(Math.abs(s), 2 / n), cz + Math.sign(c) * B * Math.pow(Math.abs(c), 2 / n)]; };
    // longueur d'arc régulière, départ caché sous la boîte
    const raw = []; for (let i = 0; i <= 2000; i++) raw.push(pt(0.3 + (TAU - 0.6) * i / 2000));
    const len = [0]; for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    let j = 0;
    for (let i = 0; i <= N; i++) {
      const L = len[2000] * i / N; while (j < 1999 && len[j + 1] < L) j++;
      const f = (L - len[j]) / (len[j + 1] - len[j] || 1); const y = raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f, z = raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f;
      let ty = raw[j + 1][0] - raw[j][0], tz = raw[j + 1][1] - raw[j][1]; const l = Math.hypot(ty, tz); ty /= l; tz /= l;
      const ny = -tz, nz = ty; const u = Math.abs(i / N - 0.5) * 2;                       // 1 près de la boîte, 0 au fermoir
      const hw = 8.4 + 2.5 * Math.pow(u, 1.6), ht = 1.15 + 0.5 * u;
      for (let k = 0; k < M; k++) { const a = k / M * TAU, c = Math.cos(a), s = Math.sin(a); const X = Math.sign(c) * hw * Math.pow(Math.abs(c), 0.32), H = Math.sign(s) * ht * Math.pow(Math.abs(s), 0.6); P.push(X, y + ny * H, z + nz * H); UV.push(X + (s > 0 ? 0 : 40), L); }
      if (i < N) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M; I.push(a, b, a + M, b, b + M, a + M); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    sm.side = THREE.DoubleSide; add(brac, g, sm); }

  /* une seule horloge pour tout */
  function pose(date, beat) {
    const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
    const sq = Math.floor(s * 8) / 8;                       // 28 800 alternances par heure : 8 pas par seconde
    U.uHM.value.set(h / 12 * TAU, m / 60 * TAU);
    hG.rotation.z = -U.uHM.value.x; mG.rotation.z = -U.uHM.value.y; sG.rotation.z = -sq / 60 * TAU;
    const osc = Math.sin(beat * Math.PI * 8);
    bal.rotation.z = osc * 2.2; const k = 1 + osc * 0.05; spiral.scale.set(k, k, 1); spiral.rotation.z = osc * 0.12;
    esc.rotation.z = -Math.floor(beat * 8) * TAU / 40;
    for (const [g, v] of spin) if (v) g.rotation.z = beat * v;
  }
  const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
  const U_open = (e) => Math.min(1, e * 2);
  function explode(e) {
    for (const k in parts) { const g = parts[k], { lift, order } = g.userData; const d = (1 - order) * 0.3; g.position.z = lift * ease((e - d) / 0.7) + (lift > 0 ? 46 * ease(e - 1) : 0); }
    verre.children[1].material.opacity = 0.55 * U_open(e); verre.children[2].material.opacity = 0.22 * U_open(e); verre.children[1].visible = verre.children[2].visible = e > 0.02;
    U.uOpen.value = Math.min(1, e * 4);
    mvt.visible = e > 0.001;
  }
  return { root, parts, dial, glass, strap: sm, labelMat, drawLabel, pose, explode };
}
