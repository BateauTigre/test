// Cartes Services « liquides » : les photos sont immobiles et rectangulaires tant que la souris ne bouge pas ;
// sous le pointeur elles fondent comme un liquide, leurs bords coulent dans les vides et se cassent en gouttes,
// puis tout se calme en moins de deux secondes. WebGL 2, deux passes par image :
//   1. un champ d'ondes (disques doux additionnés, demi-définition, demi-flottant),
//   2. la scène : chaque pixel lit le champ v et va chercher la photo décalée de (sin 2πv, cos 2πv)·v·150 px.
// Au repos (plus aucune onde), plus rien n'est dessiné.

const FIELD_VS = `#version 300 es
in vec2 aP; uniform vec2 uC, uRes; uniform float uR; out vec2 vP;
void main(){ vP = aP; vec2 c = uC + aP * uR; gl_Position = vec4(c.x / uRes.x * 2. - 1., 1. - c.y / uRes.y * 2., 0., 1.); }`;
const FIELD_FS = `#version 300 es
precision highp float; in vec2 vP; uniform float uS, uRot; out vec4 o;
void main(){
  float r = length(vP); if (r > 1.) discard;
  float a = atan(vP.y, vP.x) + uRot;
  float rr = r * (1. + .07 * sin(3. * a) + .05 * sin(5. * a + 1.7));
  float v = (1. - smoothstep(.5, 1., rr)) * mix(.45, 1., smoothstep(0., .55, rr));
  o = vec4(v * uS, 0., 0., 1.);
}`;
const SCENE_VS = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP, 0., 1.); }`;
const SCENE_FS = `#version 300 es
precision highp float;
uniform sampler2D uField, uT0, uT1, uT2, uT3;
uniform vec4 uRect[4]; uniform float uAlpha[4]; uniform vec2 uAsp[4];
uniform vec2 uFieldSize; uniform float uDpr, uH, uScale, uRad;
out vec4 o;
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec4 card(int i, vec2 q, vec2 px){
  vec4 R = uRect[i];
  vec2 l = (q - R.xy) / R.zw;
  float ra = R.z / R.w, ia = uAsp[i].x;                 // cadrage « cover »
  vec2 s = ra > ia ? vec2(1., ia / ra) : vec2(ra / ia, 1.);
  vec2 uv = (l - .5) * s + .5;
  float d = rbox(q - R.xy - R.zw * .5, R.zw * .5, uRad);
  float a = clamp(.5 - d / px.x, 0., 1.) * uAlpha[i];   // bord net à un pixel près, même fondu
  return vec4(uv, a, 0.);
}
void main(){
  vec2 css = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) / uDpr;
  float v = texture(uField, vec2(css.x * .5 / uFieldSize.x, 1. - css.y * .5 / uFieldSize.y)).r;
  vec2 q = css + vec2(sin(6.28318 * v), cos(6.28318 * v)) * v * 150. * uScale;
  vec2 px = max(fwidth(q), vec2(1e-3));
  vec4 c0 = card(0, q, px), c1 = card(1, q, px), c2 = card(2, q, px), c3 = card(3, q, px);
  vec3 col = vec3(0.); float al = 0.;
  // dégradés explicites calculés hors des branches (textures mipmappées, pas d'escalier)
  vec2 g0x = dFdx(c0.xy), g0y = dFdy(c0.xy), g1x = dFdx(c1.xy), g1y = dFdy(c1.xy), g2x = dFdx(c2.xy), g2y = dFdy(c2.xy), g3x = dFdx(c3.xy), g3y = dFdy(c3.xy);
  // la carte 0 est dessinée en dernier : elle passe devant les autres
  if (c3.z > 0.) { vec3 t = textureGrad(uT3, c3.xy, g3x, g3y).rgb; col = mix(col, t, c3.z); al = max(al, c3.z); }
  if (c2.z > 0.) { vec3 t = textureGrad(uT2, c2.xy, g2x, g2y).rgb; col = mix(col, t, c2.z); al = max(al, c2.z); }
  if (c1.z > 0.) { vec3 t = textureGrad(uT1, c1.xy, g1x, g1y).rgb; col = mix(col, t, c1.z); al = max(al, c1.z); }
  if (c0.z > 0.) { vec3 t = textureGrad(uT0, c0.xy, g0x, g0y).rgb; col = mix(col, t, c0.z); al = max(al, c0.z); }
  o = vec4(col * al, al);   // alpha prémultiplié : le ciel se voit autour
}`;

export function createLiquid(canvas, imgs, { reduced = false } = {}) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
  const api = { ok: false, active: false, frame() {}, sweep() {}, rects: [] };
  if (!gl || reduced) return api;
  const halfOK = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');

  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  let pField, pScene;
  try { pField = prog(FIELD_VS, FIELD_FS); pScene = prog(SCENE_VS, SCENE_FS); } catch (e) { console.warn(e); return api; }
  const U = (p, n) => gl.getUniformLocation(p, n);
  const uf = { C: U(pField, 'uC'), Res: U(pField, 'uRes'), R: U(pField, 'uR'), S: U(pField, 'uS'), Rot: U(pField, 'uRot') };
  const us = { Field: U(pScene, 'uField'), T: [0, 1, 2, 3].map(i => U(pScene, 'uT' + i)), Rect: U(pScene, 'uRect'), Alpha: U(pScene, 'uAlpha'), Asp: U(pScene, 'uAsp'),
    FieldSize: U(pScene, 'uFieldSize'), Dpr: U(pScene, 'uDpr'), H: U(pScene, 'uH'), Scale: U(pScene, 'uScale'), Rad: U(pScene, 'uRad') };

  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // les 4 photos en textures mipmappées
  const tex = imgs.map(() => gl.createTexture());
  const asp = new Float32Array(8);
  let loaded = 0;
  imgs.forEach((im, i) => {
    const up = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      asp[i * 2] = im.naturalWidth / im.naturalHeight;
      if (++loaded === imgs.length) { api.ok = true; canvas.classList.add('on'); dirty = true; }
    };
    (im.complete && im.naturalWidth ? Promise.resolve() : new Promise(r => { im.addEventListener('load', r, { once: true }); })).then(() => (im.decode ? im.decode().catch(() => {}) : 0)).then(up);
  });

  // le champ d'ondes
  const fieldTex = gl.createTexture(), fbo = gl.createFramebuffer();
  let fw = 0, fh = 0, W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1, 3000 / Math.max(1, innerWidth));
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; }
    const nfw = Math.max(1, Math.round(innerWidth / 2)), nfh = Math.max(1, Math.round(innerHeight / 2));
    if (nfw !== fw || nfh !== fh) {
      fw = nfw; fh = nfh;
      gl.bindTexture(gl.TEXTURE_2D, fieldTex);
      if (halfOK) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    dirty = true;
  }
  addEventListener('resize', resize);

  // les ondes : chacune a sa vie (diamètre qui s'ouvre, force qui retombe, lente rotation)
  const ripples = [];
  let rot0 = 0, scale = 1, dirty = true, lastDrop = 0, lx = -1e9, ly = -1e9;
  const now = () => (window.__lnow != null ? window.__lnow : performance.now() / 1000); // __lnow : horloge fixée pour les tests
  function drop(x, y) {
    const t = now();
    if (t - lastDrop < 0.015) return;
    lastDrop = t;
    if (ripples.length >= 160) ripples.shift();
    ripples.push({ x, y, t0: t, a0: rot0 }); rot0 += 2.4;
  }
  function onMove(x, y) {
    if (!api.active || !api.ok) return;
    if (Math.hypot(x - lx, y - ly) <= 1) return;
    lx = x; ly = y; drop(x, y);
  }
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') onMove(e.clientX, e.clientY); }, { passive: true });
  const onTouch = e => { const t = e.touches[0]; if (t) onMove(t.clientX, t.clientY); };
  addEventListener('touchstart', onTouch, { passive: true });
  addEventListener('touchmove', onTouch, { passive: true });

  // passage automatique : une courbe lisse qui traverse les photos, en ondulant
  let sw = null;
  api.sweep = () => { if (api.ok && api.rects.length) sw = { t0: now() }; };
  function sweepStep() {
    if (!sw) return;
    const R = api.rects, u = Math.min(1, (now() - sw.t0) / 1.3);
    const c = R.map(r => [r.x + r.w / 2, r.y + r.h / 2]);
    const first = c[0], last = c[c.length - 1];
    const a = [first[0] - (last[0] - first[0]) * 0.08, first[1] - (last[1] - first[1]) * 0.08];
    const b = [last[0] + (last[0] - first[0]) * 0.08, last[1] + (last[1] - first[1]) * 0.08];
    // chemin : du point d'entrée, par chaque centre, jusqu'au point de sortie (segments arrondis)
    const pts = [a, ...c, b], n = pts.length - 1, f = u * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
    const cr = (A, B, C, D) => 0.5 * (2 * B + (C - A) * k + (2 * A - 5 * B + 4 * C - D) * k * k + (3 * B - A - 3 * C + D) * k * k * k);
    const x = cr(p0[0], p1[0], p2[0], p3[0]), y = cr(p0[1], p1[1], p2[1], p3[1]) + Math.sin(u * 6.8 * Math.PI / 2) * R[0].h * 0.22 * (R.length > 2 && Math.abs(R[0].y - R[2].y) < 2 ? 1 : 0.4);
    drop(x, y);
    if (u >= 1) sw = null;
  }

  let sig = '';
  api.frame = (rects, alphas, radius) => {
    if (!api.ok) return;
    api.rects = rects;
    if (!W) resize();
    sweepStep();
    const t = now();
    for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].t0 > 2.6) ripples.splice(i, 1);
    const s2 = rects.map(r => `${r.x | 0},${r.y | 0},${r.w | 0},${r.h | 0}`).join() + alphas.map(a => a.toFixed(2)).join();
    if (!ripples.length && s2 === sig && !dirty) return; // au repos : rien ne bouge, rien n'est dessiné
    sig = s2; dirty = false;
    scale = Math.min(1.8, Math.max(0.45, (rects[0] ? rects[0].h : 500) / 500));

    // 1. le champ
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (ripples.length) {
      gl.useProgram(pField); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform2f(uf.Res, fw, fh);
      for (const r of ripples) {
        const a = t - r.t0;
        const d = (600 - 410 * Math.exp(-a / 0.9)) * scale;
        const e = Math.min(1, Math.max(0, (a - 2.0) / 0.6)), fade = 1 - e * e * (3 - 2 * e);
        const s = 0.5 * Math.exp(-a / 0.33) * fade;
        gl.uniform2f(uf.C, r.x / 2, r.y / 2); gl.uniform1f(uf.R, d / 4); gl.uniform1f(uf.S, s); gl.uniform1f(uf.Rot, r.a0 + 0.5 * a);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.BLEND);
    }
    // 2. la scène
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(pScene);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fieldTex); gl.uniform1i(us.Field, 0);
    tex.forEach((tx, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(us.T[i], 1 + i); });
    const rc = new Float32Array(16), al = new Float32Array(4);
    rects.forEach((r, i) => { rc.set([r.x, r.y, r.w, r.h], i * 4); al[i] = alphas[i]; });
    gl.uniform4fv(us.Rect, rc); gl.uniform1fv(us.Alpha, al); gl.uniform2fv(us.Asp, asp);
    gl.uniform2f(us.FieldSize, fw, fh); gl.uniform1f(us.Dpr, dpr); gl.uniform1f(us.H, H); gl.uniform1f(us.Scale, scale); gl.uniform1f(us.Rad, radius);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  api.rest = () => !ripples.length && !sw;
  api.dbg = () => ({ n: ripples.length, sw: !!sw, t: now(), last: ripples[ripples.length - 1], fw, fh, W, H, halfOK });
  canvas.addEventListener('webglcontextlost', () => { api.ok = false; canvas.classList.remove('on'); canvas.style.display = 'none'; imgs.forEach(i => i.style.opacity = 1); });
  return api;
}
