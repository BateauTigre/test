/* Le mur de l'accueil. Le défilement fait monter la caméra ; une grimpeuse en cinématique inverse suit la voie rouge.
   Unités : y vers le haut depuis le pied du tapis, B = taille de la grimpeuse en pixels. */
(() => {
  if (!document.documentElement.classList.contains('grimpe')) return;
  const $ = (s, r = document) => r.querySelector(s);
  const mur = $('#mur'), scene = $('.scene'), monde = $('.monde'), toile = $('.corde'), c = toile.getContext('2d');
  const GRIPS = { G: [[.64, .21], [.36, .78], [.5, .2], [.26, .69], [.78, .69], [.27, .33], [.78, .55], [.22, .55], [.79, .82]], R: [[.31, .21], [.76, .79], [.28, .54], [.26, .8], [.72, .23], [.58, .19], [.7, .67], [.78, .35], [.61, .57]], O: [[.47, .77], [.61, .76], [.49, .21], [.34, .74], [.63, .23], [.36, .23], [.73, .7], [.24, .66], [.74, .29], [.25, .31]], S: [[.34, .75], [.48, .79], [.7, .76], [.67, .22], [.3, .25], [.49, .2], [.76, .64], [.29, .38]], B: [[.72, .77], [.3, .2], [.69, .22], [.3, .77], [.54, .8], [.77, .65], [.26, .52], [.75, .34]], A: [[.76, .79], [.24, .78], [.29, .6], [.7, .6], [.5, .2], [.32, .47], [.68, .47], [.61, .27], [.39, .28]], C: [[.67, .78], [.53, .79], [.39, .76], [.69, .22], [.54, .2], [.29, .66], [.4, .23], [.29, .32], [.24, .54]] };
  // Point où la main se pose, en fraction de l'image, et largeur de l'image en B.
  const TYPES = { bac: [.45, .33], reglette: [.45, .36], bidoigt: [.44, .28], pince: [.5, .33], plat: [.37, .29], goutte: [.42, .23] };
  const SUITE = ['bac', 'reglette', 'bac', 'bidoigt', 'plat', 'bac', 'pince', 'reglette', 'bac', 'bidoigt'];
  const PAS = .2;
  let W, H, visH, B, mondeH, course, prises = [], degaines = [], table = [], kMax, sol, prisesBox;
  const alea = (g) => () => ((g = (g * 16807) % 2147483647) - 1) / 2147483646;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
  const doux = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- la voie, calculée sur la mise en page réelle ---------- */
  function construire() {
    W = scene.clientWidth; H = scene.clientHeight;
    const tete = $('.tete').offsetHeight; visH = document.documentElement.clientHeight - tete;
    monde.style.transform = 'none';
    prisesBox?.remove();
    { const h = [...monde.querySelectorAll('.etape')].map((e) => e.getBoundingClientRect()); mondeH = Math.round(Math.max(...h.map((r) => r.bottom)) - Math.min(...h.map((r) => r.top))); }
    B = clamp(visH * .33, 180, 330); if (W < 700) B = Math.min(B, W * .6);
    const m = monde.getBoundingClientRect();
    const boite = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - m.left, w: r.width, haut: m.bottom - r.top, bas: m.bottom - r.bottom, h: r.height, cx: r.left - m.left + r.width / 2 }; };
    sol = boite($('.mat')).haut;
    const couloirs = [...monde.querySelectorAll('.couloir')].map(boite);
    const etapes = [...monde.querySelectorAll('.etape')].map(boite);
    const contenus = [...monde.querySelectorAll('.contenu')].map(boite);
    const gros = [...monde.querySelectorAll('.prise-lien img')].map((e) => { const b = boite(e); return { x: b.cx, y: b.haut - b.h * .43, l: b.w }; });
    const plaques = [...monde.querySelectorAll('.prise-lien span')].map(boite);
    const lettres = [...monde.querySelectorAll('[data-lettre]')].flatMap((e) => { const b = boite(e); return GRIPS[e.dataset.lettre].map(([u, v]) => ({ x: b.x + u * b.w, y: b.haut - v * b.h })); });
    const enseigne = boite($('.enseigne'));
    // Axe de la voie : au milieu de chaque couloir, et une traversée douce entre deux textes.
    const cles = [[-1e3, couloirs[0].cx], [enseigne.haut - .1 * B, couloirs[0].cx]];
    contenus.forEach((k, i) => cles.push([k.bas - .05 * B, couloirs[i + 1].cx], [Math.max(k.haut, gros[i].y + .3 * B) + .05 * B, couloirs[i + 1].cx]));
    cles.sort((a, b) => a[0] - b[0]);
    const axe = (y) => { let i = 0; while (i < cles.length - 2 && cles[i + 1][0] < y) i++; const [ya, xa] = cles[i], [yb, xb] = cles[i + 1]; const t = clamp((y - ya) / (yb - ya || 1), 0, 1); return mix(xa, xb, t * .5 + doux(t) * .5); };

    const r = alea(77); prises = [];
    const fin = gros[gros.length - 1];
    let yc = sol + .95 * B, tenues = 0, suivant = 0, petit = 0, saut = 0; // on pose les prises une par une, en montant
    for (let i = -7; ; i++) {
      const cote = i & 1 ? -1 : 1; let p;
      if (i < 0) { const y = sol + B * (.95 + i * PAS); p = i <= -3 ? { x: axe(y) + cote * .075 * B, y: sol + .012 * B, sol: true } : { x: axe(y) + cote * .15 * B, y }; }
      else {
        const pente = Math.abs(axe(yc + .3 * B) - axe(yc)) / (.3 * B); if (i) yc += (i < 3 ? .15 : PAS) * B / Math.sqrt(1 + 2.6 * pente * pente);
        if (saut) { yc = saut; saut = 0; }
        const g = gros[suivant];
        if (g && yc > g.y - .35 * g.l) { // une grosse prise se tient à deux mains, puis on repart au-dessus de sa plaque
          p = { x: g.x + cote * Math.min(.11 * B, g.l * .17), y: g.y, gros: true };
          if (++tenues === 2) { tenues = 0; suivant++; saut = Math.max(g.y + .08 * B, plaques[suivant - 1].haut + .055 * B); petit = 2; if (g === fin) { p.i = i; prises.push(p); break; } }
        } else {
          p = { petit: petit-- > 0, x: axe(yc) + cote * (.105 + r() * .05) * B, y: yc + (petit === 1 ? 0 : (r() - .5) * .04 * B) };
          if (yc > enseigne.bas && yc < enseigne.haut) {
            const v = lettres.map((q) => ({ q, d: Math.hypot(q.x - p.x, (q.y - yc) * 1.5) })).sort((a, b) => a.d - b.d)[0];
            if (v.d < .26 * B) p = { ...v.q, lettre: true };
          }
        }
      }
      p.i = i; prises.push(p);
    }
    kMax = prises[prises.length - 1].i;

    // Prises à l'écran
    prisesBox = document.createElement('div'); prisesBox.className = 'prises'; prisesBox.setAttribute('aria-hidden', 'true');
    let html = '';
    const img = (nom, x, y, l, rot = 0, a = 1) => { html += `<img src="img/${nom}.webp" alt="" style="left:${(x - l / 2).toFixed(1)}px;top:${(mondeH - y - l / 2).toFixed(1)}px;width:${l.toFixed(1)}px;rotate:${rot.toFixed(1)}deg">`; };
    prises.forEach((p) => {
      if (p.sol || p.gros || p.lettre) return;
      const t = p.i < 0 || p.petit ? 'goutte' : SUITE[(p.i + 40) % SUITE.length], [v, l] = TYPES[t], L = l * B * (.92 + r() * .16);
      p.type = t; img(`${t}-rouge`, p.x, p.y - (.5 - v) * L, L, (r() - .5) * 14);
    });
    // Les autres voies : couleurs qui tranchent avec le pan, loin des textes et de la voie rouge.
    const COUL = [['violet', 'vert', 'blanc'], ['jaune', 'vert', 'blanc'], ['violet', 'jaune', 'blanc'], ['violet', 'vert', 'blanc'], ['jaune', 'vert', 'blanc']];
    const OFFRE = { violet: ['bac', 'plat', 'pince', 'goutte'], jaune: ['bac', 'plat', 'pince', 'goutte'], vert: ['bac', 'bidoigt', 'reglette', 'plat', 'goutte'], blanc: ['goutte', 'bidoigt', 'reglette', 'bac'] };
    const VOL = [['volume-violet', 'volume-rouge'], ['volume-jaune', 'volume-encre'], ['volume-jaune', 'volume-violet'], ['volume-vert', 'volume-violet'], ['volume-jaune', 'volume-vert']];
    const pris = plaques.map((q) => [q.cx, q.haut - q.h / 2, q.w * .6]);
    const libre = (x, y, d) => [...contenus, { x: enseigne.x, w: enseigne.w, haut: enseigne.haut, bas: enseigne.bas }, boite($('.sol-texte'))].every((k) => x + d < k.x || x - d > k.x + k.w || y - d > k.haut + 14 || y + d < k.bas - 14)
      && y - d > sol && gros.every((g) => Math.hypot(g.x - x, g.y - y) > d + g.l * .62) && prises.every((p) => Math.hypot(p.x - x, p.y - y) > d + .17 * B) && pris.every((p) => Math.hypot(p[0] - x, p[1] - y) > d + p[2]);
    etapes.forEach((e, i) => {
      VOL[i].forEach((v, j) => { for (let n = 0; n < 60; n++) { const l = B * (j ? .55 : .85) * (.85 + r() * .4), x = r() * W, y = e.bas + r() * e.h; if (libre(x, y, l * .42)) { img(v, x, y, l, (r() - .5) * 60); pris.push([x, y, l * .42]); break; } } });
      const nb = Math.round(clamp(W * e.h / (B * B) * .9, 5, 26));
      for (let n = 0; n < nb * 5 && pris.length < 400; n++) {
        const x = r() * W, y = e.bas + r() * e.h, cl = COUL[i][n % 3], t = OFFRE[cl][Math.floor(r() * OFFRE[cl].length)], l = B * TYPES[t][1] * (.75 + r() * .5);
        if (n < nb * 3 && libre(x, y, l * .46)) { img(`${t}-${cl}`, x, y, l, (r() - .5) * 50); pris.push([x, y, l * .46]); }
      }
    });
    prisesBox.innerHTML = html; prisesBox.style.top = `${-mondeH}px`; monde.append(prisesBox);

    // Dégaines, tous les 0,85 B, posées à côté de l'axe
    degaines = []; for (let y = sol + 1.75 * B; y < fin.y - .3 * B; y += .85 * B) { const s = degaines.length & 1 ? 1 : -1, q = plaques.find((q) => y > q.bas - .75 * B && y - .2 * B < q.haut); if (q) y = q.haut + .24 * B; if (y > fin.y - .2 * B) break; degaines.push({ x: axe(y) + s * .045 * B, y }); }

    course = mondeH - visH;
    mur.style.height = `${course + H}px`;
    const d = Math.min(2, devicePixelRatio || 1); toile.width = W * d; toile.height = H * d; toile.d = d;

    // Table : hauteur du bassin en fonction de l'avancée k
    table = []; let mx = -1e9; for (let k = 1; k <= kMax + 1e-6; k += .125) { mx = Math.max(mx + .01, pose(k).P.y); table.push([k, mx]); }
  }

  /* ---------- la pose ---------- */
  const P = (i) => prises[clamp(i + 7, 0, prises.length - 1)];
  function trajet(a, b, t, cote, h) { // un membre passe d'une prise à l'autre en s'écartant un peu
    const u = doux(t), s = Math.sin(Math.PI * u) * h; return { x: mix(a.x, b.x, u) + cote * s, y: mix(a.y, b.y, u) + s * .3, leve: Math.sin(Math.PI * u) };
  }
  function pose(k) {
    k = clamp(k, 1, kMax); const n = Math.min(Math.floor(k + 1e-6), kMax - 1), f = k - n, mainP = (n - 1) & 1, piedP = mainP;
    // au repos sur n : mains n et n-1, pieds n-4 et n-5
    const m = [], q = []; const cote = (p) => (p ? -1 : 1), tf = clamp(f / .5, 0, 1), th = clamp((f - .5) / .5, 0, 1); // le pied d'abord, la main ensuite
    m[mainP] = trajet(P(n - 1), P(n + 1), th, cote(mainP), .05 * B); m[1 - mainP] = { ...P(n), leve: 0 };
    q[piedP] = trajet(P(n - 5), P(n - 3), tf, cote(piedP), .07 * B); q[1 - piedP] = { ...P(n - 4), leve: 0 };
    const mx = (m[0].x + m[1].x) / 2, my = (m[0].y + m[1].y) / 2, px = (q[0].x + q[1].x) / 2, py = (q[0].y + q[1].y) / 2;
    // le bassin se décale vers le pied qui porte, le buste suit les mains
    const appui = Math.sin(Math.PI * tf) * .035 * B * -cote(piedP), tire = Math.sin(Math.PI * th) * .03 * B * -cote(mainP);
    const S = { x: mix(px, mx, .8) + tire, y: my - .19 * B }, H0 = { x: mix(px, mx, .38) + appui, y: py + .39 * B };
    const T = .29 * B, BR = .325 * B, JA = .475 * B; let ep, ha;
    for (let it = 0; it < 60; it++) {
      let dx = S.x - H0.x, dy = S.y - H0.y, d = Math.hypot(dx, dy) || 1, e = (d - T) / d / 2; S.x -= dx * e; S.y -= dy * e; H0.x += dx * e; H0.y += dy * e;
      // le buste ne se couche jamais : 38 degrés au plus
      dx = S.x - H0.x; dy = S.y - H0.y; const pli = Math.atan2(dx, dy), trop = pli - clamp(pli, -.66, .66); if (trop) { const cx = (S.x + H0.x) / 2, cy = (S.y + H0.y) / 2, a = pli - trop, r = T / 2; S.x = mix(S.x, cx + Math.sin(a) * r, .8); S.y = mix(S.y, cy + Math.cos(a) * r, .8); H0.x = mix(H0.x, cx - Math.sin(a) * r, .8); H0.y = mix(H0.y, cy - Math.cos(a) * r, .8); }
      dx = S.x - H0.x; dy = S.y - H0.y; d = Math.hypot(dx, dy); const nx = dy / d, ny = -dx / d;
      ep = [0, 1].map((p) => ({ x: S.x + nx * cote(p) * .098 * B, y: S.y + ny * cote(p) * .098 * B }));
      ha = [0, 1].map((p) => ({ x: H0.x + nx * cote(p) * .05 * B, y: H0.y + ny * cote(p) * .05 * B }));
      for (const p of [0, 1]) {
        let vx = m[p].x - ep[p].x, vy = m[p].y - ep[p].y, l = Math.hypot(vx, vy); if (l > BR) { const g = (l - BR) / l * .7; S.x += vx * g; S.y += vy * g; }
        const a = cheville(q[p], cote(p)); vx = a.x - ha[p].x; vy = a.y - ha[p].y; l = Math.hypot(vx, vy); if (l > JA) { const g = (l - JA) / l * .7; H0.x += vx * g; H0.y += vy * g; }
      }
    }
    // l'épaule et la hanche donnent encore un peu, comme en vrai
    for (const p of [0, 1]) for (const [o, but, l, max] of [[ep[p], m[p], .329 * B, .06 * B], [ha[p], cheville(q[p], cote(p)), .479 * B, .04 * B]]) { const vx = but.x - o.x, vy = but.y - o.y, d = Math.hypot(vx, vy), g = clamp(d - l, 0, max) / (d || 1); o.x += vx * g; o.y += vy * g; }
    const bras = [0, 1].map((p) => ({ e: ep[p], c: plier(ep[p], m[p], .165 * B, .165 * B, cote(p)), m: m[p] }));
    const jambes = [0, 1].map((p) => { const a = cheville(q[p], cote(p)); return { h: ha[p], g: plier(ha[p], a, .24 * B, .24 * B, -cote(p)), a, p: q[p] }; });
    return { S, P: H0, ep, ha, bras, jambes, m, q, k };
  }
  const cheville = (p, s) => ({ x: p.x - s * .018 * B, y: p.y + .06 * B });
  function plier(a, b, l1, l2, s) { // coude ou genou, toujours du même côté : pas de membre qui se retourne
    const dx = b.x - a.x, dy = b.y - a.y, d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - .01), u = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)), D = Math.hypot(dx, dy) || 1;
    return { x: a.x + dx / D * u + dy / D * h * s, y: a.y + dy / D * u - dx / D * h * s };
  }
  const kPour = (y) => { let a = 0, b = table.length - 1; if (y <= table[0][1]) return 1; if (y >= table[b][1]) return kMax; while (b - a > 1) { const m = (a + b) >> 1; table[m][1] < y ? a = m : b = m; } return mix(table[a][0], table[b][0], (y - table[a][1]) / (table[b][1] - table[a][1])); };

  /* ---------- le dessin ---------- */
  const PEAU = ['#d59468', '#b5714a', '#7f4730'], TEE = ['#ffffff', '#eeebf6', '#b9b1d3'], SHORT = ['#45229a', '#2e1268', '#180636'], CHAU = ['#ffd75e', '#ffb800', '#b87300'];
  let g, cam;
  const X = (p) => p.x, Y = (p) => H - (H - visH) - (p.y - cam);
  function membre(a, b, w0, wm, w1, col) { // segment galbé, éclairé en haut à gauche
    const ax = X(a), ay = Y(a), bx = X(b), by = Y(b), dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; w0 *= B; wm *= B; w1 *= B;
    g.beginPath(); g.moveTo(ax + nx * w0, ay + ny * w0); g.quadraticCurveTo(ax + dx * .4 + nx * (2 * wm - (w0 + w1) / 2), ay + dy * .4 + ny * (2 * wm - (w0 + w1) / 2), bx + nx * w1, by + ny * w1);
    const an = Math.atan2(ny, nx); g.arc(bx, by, w1, an, an - Math.PI, true); g.quadraticCurveTo(ax + dx * .4 - nx * (2 * wm - (w0 + w1) / 2), ay + dy * .4 - ny * (2 * wm - (w0 + w1) / 2), ax - nx * w0, ay - ny * w0); g.arc(ax, ay, w0, an - Math.PI, an - 2 * Math.PI, true); g.closePath();
    if (typeof col === 'string') { g.fillStyle = col; g.fill(); return; }
    const s = nx * -.55 + ny * -.83 > 0 ? 1 : -1, W2 = Math.max(w0, wm), mx = (ax + bx) / 2, my = (ay + by) / 2, gr = g.createLinearGradient(mx + nx * W2 * s, my + ny * W2 * s, mx - nx * W2 * s, my - ny * W2 * s);
    gr.addColorStop(0, col[0]); gr.addColorStop(.45, col[1]); gr.addColorStop(1, col[2]); g.fillStyle = gr; g.fill();
  }
  function main(b, o, cote) {
    const m = b.m, ax = X(b.c), ay = Y(b.c), x = X(m), y = Y(m), l = Math.hypot(x - ax, y - ay) || 1, ux = (x - ax) / l, uy = (y - ay) / l;
    const paume = { x: x - ux * .034 * B, y: y - uy * .034 * B + .008 * B }, col = o || PEAU[1];
    g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = .0165 * B; g.beginPath();
    for (let i = -1.5; i < 2; i++) { const vx = -uy, vy = ux, s = i * .0145 * B; g.moveTo(paume.x + vx * s, paume.y + vy * s); g.lineTo(x + vx * s * 1.1, y + vy * s * 1.1 - .012 * B); }
    const pc = cote * .03 * B; g.moveTo(paume.x, paume.y); g.lineTo(paume.x - pc, paume.y - .012 * B); g.stroke();
    g.fillStyle = col; g.beginPath(); g.ellipse(paume.x, paume.y, .031 * B, .029 * B, Math.atan2(uy, ux), 0, 7); g.fill();
    if (!o) { g.strokeStyle = 'rgba(127,71,48,.55)'; g.lineWidth = .004 * B; g.beginPath(); for (let i = -1; i < 2; i++) { const vx = -uy, vy = ux, s = i * .0145 * B; g.moveTo(paume.x + vx * s + ux * .012 * B, paume.y + vy * s + uy * .012 * B); g.lineTo(x + vx * s, y + vy * s - .006 * B); } g.stroke(); g.strokeStyle = '#e6c3ad'; g.lineWidth = .0125 * B; g.beginPath(); for (let i = -1.5; i < 2; i++) { const vx = -uy, vy = ux, s = i * .016 * B; g.moveTo(x + vx * s, y + vy * s - .004 * B); g.lineTo(x + vx * s, y + vy * s - .012 * B); } g.stroke(); }
  }
  function chausson(j, cote, o) { // vu de dos : talon vers nous, pointe sur la prise
    const x = X(j.p), y = Y(j.p), ax = X(j.a), ay = Y(j.a), t = Math.atan2(y - ay, x - ax), b = .001 * B;
    g.save(); g.translate(ax, ay); g.rotate(t - Math.PI / 2); g.scale(b * 1.22, b * 1.16);
    g.beginPath(); g.moveTo(-24, -14); g.bezierCurveTo(-36, 12, -34, 44, -20, 62); g.bezierCurveTo(-8, 74, 12, 74, 22, 60); g.bezierCurveTo(34, 42, 34, 8, 24, -14); g.closePath(); g.fillStyle = o || CHAU[1]; g.fill();
    if (!o) { g.fillStyle = '#220b4a'; g.beginPath(); g.moveTo(-31, 34); g.bezierCurveTo(-30, 52, -20, 66, -6, 70); g.bezierCurveTo(14, 74, 30, 56, 31, 30); g.bezierCurveTo(16, 46, -14, 48, -31, 34); g.fill(); g.strokeStyle = '#ff5a24'; g.lineWidth = 9; g.beginPath(); g.moveTo(-25, 6); g.quadraticCurveTo(0, 16, 25, 4); g.stroke(); }
    g.restore();
  }
  function corps(o, p) { // o : couleur unie pour l'ombre
    for (const i of [0, 1]) { const b = p.bras[i]; membre(b.c, b.m, .033, .035, .021, o || PEAU); main(b, o, i ? -1 : 1); membre(b.e, b.c, .041, .04, .031, o || PEAU); }
    for (const i of [0, 1]) { const j = p.jambes[i], s = i ? -1 : 1; chausson(j, s, o); membre(j.g, j.a, .041, .051, .024, o || PEAU); membre(j.h, j.g, .072, .066, .041, o || PEAU); }
    for (const i of [0, 1]) { const j = p.jambes[i], t = { x: mix(j.h.x, j.g.x, .56), y: mix(j.h.y, j.g.y, .56) }; membre(j.h, t, .079, .075, .069, o || SHORT); }
    // buste
    const sx = X(p.S), sy = Y(p.S), hx = X(p.P), hy = Y(p.P), an = Math.atan2(sx - hx, hy - sy), u = B / 1000;
    for (const i of [0, 1]) { const b = p.bras[i], t = { x: mix(b.e.x, b.c.x, .5), y: mix(b.e.y, b.c.y, .5) }; membre(b.e, t, .049, .048, .044, o || TEE); }
    g.save(); g.translate(hx, hy); g.rotate(an); g.scale(u, u);
    const T = Math.hypot(sx - hx, sy - hy) / u;
    g.beginPath(); g.moveTo(-84, 22); g.bezierCurveTo(-88, -40, -66, -90, -72, -130); g.bezierCurveTo(-78, -190, -140, -T + 30, -128, -T - 18); g.bezierCurveTo(-118, -T - 58, -56, -T - 52, -34, -T - 62); g.lineTo(34, -T - 62); g.bezierCurveTo(56, -T - 52, 118, -T - 58, 128, -T - 18); g.bezierCurveTo(140, -T + 30, 78, -190, 72, -130); g.bezierCurveTo(66, -90, 88, -40, 84, 22); g.quadraticCurveTo(0, 44, -84, 22);
    if (o) { g.fillStyle = o; g.fill(); } else {
      const gr = g.createLinearGradient(-110, -T, 120, -40); gr.addColorStop(0, TEE[0]); gr.addColorStop(.6, TEE[1]); gr.addColorStop(1, TEE[2]); g.fillStyle = gr; g.fill();
      // plis et logo du club dans le dos
      g.strokeStyle = 'rgba(110,95,160,.38)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-60, -112); g.quadraticCurveTo(-20, -84, 34, -98); g.moveTo(-104, -T + 14); g.quadraticCurveTo(-78, -T + 40, -70, -T + 80); g.moveTo(104, -T + 14); g.quadraticCurveTo(80, -T + 44, 70, -T + 88); g.moveTo(62, -70); g.quadraticCurveTo(30, -50, 6, -54); g.stroke();
      g.fillStyle = '#ff5a24'; g.beginPath(); g.ellipse(0, -T + 66, 46, 30, 0, 0, 7); g.fill(); g.fillStyle = '#220b4a'; g.beginPath(); g.ellipse(0, -T + 54, 32, 10, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -T + 78, 6, 0, 7); g.fill();
      // baudrier
      g.fillStyle = '#ff5a24'; g.beginPath(); g.moveTo(-80, -34); g.quadraticCurveTo(0, -12, 80, -34); g.lineTo(86, 0); g.quadraticCurveTo(0, 24, -86, 0); g.fill();
      g.strokeStyle = '#ff5a24'; g.lineWidth = 15; g.beginPath(); g.moveTo(-40, 8); g.lineTo(-58, 84); g.moveTo(40, 8); g.lineTo(58, 84); g.stroke();
      g.strokeStyle = '#220b4a'; g.lineWidth = 8; g.beginPath(); g.moveTo(-74, -2); g.quadraticCurveTo(-66, 24, -34, 14); g.moveTo(74, -2); g.quadraticCurveTo(66, 24, 34, 14); g.stroke();
    }
    g.restore();
    // cou, tête, chignon
    const nq = { x: p.S.x + Math.sin(an) * .05 * B, y: p.S.y + Math.cos(an) * .05 * B }, regard = clamp((p.m[0].x + p.m[1].x) / 2 - p.S.x, -.1 * B, .1 * B) * .22;
    const tt = { x: nq.x + Math.sin(an) * .078 * B + regard, y: nq.y + .078 * B }; membre(nq, tt, .031, .029, .029, o || PEAU);
    g.save(); g.translate(X(tt), Y(tt)); g.rotate(an * .5 + regard / B * 2); g.scale(u, u);
    g.fillStyle = o || PEAU[1]; g.beginPath(); g.ellipse(-51, 12, 10, 15, 0, 0, 7); g.ellipse(51, 12, 10, 15, 0, 0, 7); g.fill();
    if (o) g.fillStyle = o; else { const q = g.createRadialGradient(-22, -34, 6, 0, 0, 82); q.addColorStop(0, '#7a4530'); q.addColorStop(.55, '#4a2418'); q.addColorStop(1, '#2a100c'); g.fillStyle = q; }
    g.beginPath(); g.moveTo(-50, 8); g.bezierCurveTo(-58, -74, 58, -74, 50, 8); g.bezierCurveTo(46, 44, 22, 58, 0, 58); g.bezierCurveTo(-22, 58, -46, 44, -50, 8); g.fill();
    if (!o) { g.strokeStyle = 'rgba(255,190,140,.22)'; g.lineWidth = 4; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * 40, 14); g.quadraticCurveTo(s * 36, -20, s * 8, -38); g.moveTo(s * 22, 46); g.quadraticCurveTo(s * 24, 0, s * 6, -30); } g.stroke(); }
    g.beginPath(); g.arc(0, -50, 27, 0, 7); g.fill(); if (!o) { g.strokeStyle = '#ffc114'; g.lineWidth = 8; g.beginPath(); g.arc(0, -46, 23, .35, 2.8); g.stroke(); }
    g.restore();
    // sac à magnésie
    g.save(); g.translate(hx, hy); g.rotate(an * .4); g.scale(u, u); g.fillStyle = o || '#1fae66'; g.beginPath(); g.moveTo(-32, 8); g.lineTo(32, 8); g.lineTo(27, 66); g.quadraticCurveTo(0, 82, -27, 66); g.fill();
    if (!o) { g.fillStyle = '#14854b'; g.beginPath(); g.moveTo(8, 8); g.lineTo(32, 8); g.lineTo(27, 66); g.quadraticCurveTo(16, 74, 6, 76); g.fill(); g.fillStyle = '#220b4a'; g.beginPath(); g.ellipse(0, 8, 33, 10, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 9, 23, 5, 0, 0, 7); g.fill(); }
    g.restore();
  }
  function corde(p) {
    const w = clamp(B * .017, 3.6, 5.4), h = { x: p.P.x, y: p.P.y - .02 * B }, pts = [h];
    for (let i = degaines.length - 1; i >= 0; i--) { const d = degaines[i], e = { x: d.x, y: d.y - .165 * B }, t = clamp((h.y + .3 * B - e.y) / (.14 * B), 0, 1); if (t <= 0) continue; const s = degaines[i - 1] || { x: d.x + .3 * B, y: sol }; const q = clamp((h.y - s.y) / (e.y - s.y || 1), 0, 1); pts.push({ x: mix(mix(s.x, h.x, .5), e.x, doux(t)), y: e.y > h.y ? mix(h.y - .16 * B, e.y, doux(t)) : e.y, z: q }); }
    pts.push({ x: degaines[0].x + .4 * B, y: sol + .004 * B });
    const chemin = (ox, oy) => { g.beginPath(); g.moveTo(X(pts[0]) + ox, Y(pts[0]) + oy); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], mou = i === 1 ? .1 * B : .012 * B; if (Y(a) > H + 900 && Y(b) > H + 900) break; const s = i & 1 ? 1 : -1; g.bezierCurveTo(X(a) + s * mou * .5 + ox, Y(a) + Math.max(mou, (Y(b) - Y(a)) * .35) + oy, X(b) - s * mou * .4 + ox, Y(b) - (Y(b) - Y(a)) * .3 + oy, X(b) + ox, Y(b) + oy); } };
    g.lineCap = g.lineJoin = 'round'; chemin(w * 1.1, w * 1.7); g.strokeStyle = 'rgba(34,11,74,.26)'; g.lineWidth = w * 1.2; g.stroke();
    chemin(0, 0); g.strokeStyle = '#220b4a'; g.lineWidth = w + 2; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = w; g.stroke(); g.strokeStyle = '#ff5a24'; g.setLineDash([w * .9, w * 2.2]); g.lineCap = 'butt'; g.lineWidth = w; g.stroke(); g.setLineDash([]);
  }
  function degaine(d) {
    const x = X(d), y = Y(d); if (y < -90 || y > H + 90) return; const u = B / 1000; g.save(); g.translate(x, y); g.scale(u, u);
    const dessin = (o) => { g.lineCap = 'round'; g.fillStyle = o || '#b9b7c6'; g.beginPath(); g.moveTo(-18, -22); g.lineTo(18, -22); g.lineTo(18, 16); g.lineTo(-18, 16); g.fill(); if (!o) { g.fillStyle = '#4b4560'; g.beginPath(); g.arc(0, -8, 9, 0, 7); g.fill(); }
      g.strokeStyle = o || '#4b4560'; g.lineWidth = 9; g.beginPath(); g.ellipse(0, 32, 15, 26, 0, 0, 7); g.stroke(); g.fillStyle = o || '#1fae66'; g.fillRect(-10, 46, 20, 66); if (!o) { g.fillStyle = '#fff'; g.fillRect(-2, 50, 4, 58); } g.beginPath(); g.ellipse(0, 142, 17, 32, 0, 0, 7); g.stroke(); };
    g.save(); g.translate(16, 22); g.globalAlpha = .28; dessin('#220b4a'); g.restore(); dessin(); g.restore();
  }
  const ombre = document.createElement('canvas'), og = ombre.getContext('2d');
  function dessiner(k, camera, ctx = c, dp = toile.d, seul) {
    cam = camera; g = ctx; const p = typeof k === 'object' ? k : pose(k);
    if (!seul) { g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, H); degaines.forEach(degaine); traces(k); corde(p); }
    // ombre portée floue : silhouette dessinée en tout petit puis agrandie
    const q = 1 / 7, x0 = X(p.P) - .75 * B, y0 = Y(p.P) - .95 * B, L = 1.6 * B, V = 1.75 * B; ombre.width = Math.ceil(L * q); ombre.height = Math.ceil(V * q); og.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
    g = og; corps('#220b4a', p); g = ctx; g.save(); g.globalAlpha = .3; g.imageSmoothingQuality = 'high'; g.drawImage(ombre, x0 + .055 * B, y0 + .08 * B, L, V); g.restore();
    corps(null, p); poussiere(p);
    return p;
  }
  function traces(k) { // la magnésie reste sur les prises déjà tenues
    for (const p of prises) { if (p.sol || p.i < 0 || p.i > k) continue; const y = Y(p) + .006 * B; if (y < -60 || y > H + 60) continue; const r = .06 * B, q = g.createRadialGradient(X(p), y, 0, X(p), y, r); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(.5, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(X(p), y, r, r * .42, 0, 0, 7); g.fill(); }
  }
  let grains = [];
  function poussiere() { for (const e of grains) { g.fillStyle = `rgba(255,255,255,${(e.v * .8).toFixed(2)})`; g.beginPath(); g.arc(e.x, Y(e), e.r, 0, 7); g.fill(); } }

  /* ---------- la boucle : elle dort dès que rien ne bouge ---------- */
  let kv = 1, tourne = false, dernier = 0, avant = -1, derniereMain = 1;
  const lire = () => clamp(scrollY - mur.offsetTop + $('.tete').offsetHeight, 0, course);
  function cible(s) { const f = course ? s / course : 0, y = s + mix(sol + .47 * B, visH * .5, doux(Math.min(1, f * 4))); // elle finit au sommet
    const haut = table[table.length - 1][1], fin = clamp((f - .8) / .2, 0, 1); return kPour(mix(y, haut, fin * fin)); }
  function image(t) {
    const s = lire(); if (s !== avant) { dernier = t; avant = s; }
    monde.style.transform = `translate3d(0,${s}px,0)`;
    let kc = cible(s); if (t - dernier > 140) kc = Math.round(kc * 2) / 2; // à l'arrêt, chaque main finit son geste
    kc = clamp(kc, 1, kMax); const e = kc - kv; kv = Math.abs(e) > 9 ? kc : Math.abs(e) < .004 ? kc : kv + e * (Math.abs(e) > 1.5 ? .22 : .16);
    const mn = Math.floor(kv + .02); if (mn > derniereMain && Math.abs(e) < 4 && P(mn)) { const m = P(mn); for (let i = 0; i < 9; i++) grains.push({ x: m.x + (Math.random() - .5) * .1 * B, y: m.y, vx: (Math.random() - .5) * 1.6, vy: Math.random() * 1.3, r: 1 + Math.random() * 2.2, v: 1 }); } derniereMain = mn;
    grains = grains.filter((q) => { q.x += q.vx; q.y += q.vy; q.vy -= .07; q.v -= .035; return q.v > 0; });
    dessiner(kv, s);
    if (kv === kc && !grains.length && t - dernier > 200) { tourne = false; return; }
    requestAnimationFrame(image);
  }
  const reveil = () => { if (!tourne && !document.hidden && scrollY < mur.offsetTop + mur.offsetHeight) { tourne = true; requestAnimationFrame(image); } };
  function refaire() { const f = course ? lire() / course : 0, etait = !!course; construire(); if (etait && f > 0 && f < 1) scrollTo({ top: mur.offsetTop - $('.tete').offsetHeight + f * course, behavior: 'instant' }); kv = cible(lire()); kv = Math.round(kv * 2) / 2; derniereMain = 1e3; avant = -1; reveil(); }

  addEventListener('scroll', reveil, { passive: true });
  document.addEventListener('visibilitychange', reveil);
  let lw = innerWidth, lh = innerHeight, mt; addEventListener('resize', () => { if (innerWidth === lw && Math.abs(innerHeight - lh) < 130) return; lw = innerWidth; lh = innerHeight; clearTimeout(mt); mt = setTimeout(refaire, 160); });
  // Au clavier : l'étape qui reçoit le focus vient au milieu de l'écran.
  const viser = (el) => { scene.scrollTop = 0; const r = el.getBoundingClientRect(), haut = monde.getBoundingClientRect().bottom - r.top - r.height / 2, y = visH - haut + lire(); if (y > visH * .12 && y < visH * .88) return; scrollTo({ top: mur.offsetTop - $('.tete').offsetHeight + clamp(haut - visH * .55, 0, course), behavior: 'instant' }); reveil(); };
  monde.addEventListener('focusin', (e) => { viser(e.target); requestAnimationFrame(() => { if (document.activeElement === e.target) viser(e.target); }); });
  const depart = () => { refaire(); };
  // les lettres et les polices donnent la mise en page : on les attend, mais pas plus d'une seconde
  Promise.race([Promise.all([document.fonts.ready, ...[...document.querySelectorAll('.enseigne img')].map((i) => i.decode().catch(() => {}))]), new Promise((r) => setTimeout(r, 1000))]).then(depart);
  // vérification des poses (utilisée par les tests)
  window.__mur = { plier, liste() { const l = []; for (let k = 1; k <= kMax; k += .25) { const p = pose(k); let e = 0; for (const i of [0, 1]) e = Math.max(e, Math.hypot(p.bras[i].m.x - p.bras[i].e.x, p.bras[i].m.y - p.bras[i].e.y) / B - .33, Math.hypot(p.jambes[i].a.x - p.jambes[i].h.x, p.jambes[i].a.y - p.jambes[i].h.y) / B - .48); if (e > .02) l.push(k + ':' + e.toFixed(2)); } return l.join(' '); }, ecarts() { let pire = 0, ou = 0; for (let k = 1; k <= kMax; k += .05) { const p = pose(k); for (const i of [0, 1]) { const b = p.bras[i], j = p.jambes[i]; const e = Math.max(Math.hypot(b.m.x - b.e.x, b.m.y - b.e.y) - .33 * B, Math.hypot(j.a.x - j.h.x, j.a.y - j.h.y) - .48 * B) / B; if (e > pire) { pire = e; ou = k; } } } return { pire, ou, kMax, B }; }, dessiner, pose, get etat() { return { kv, course, sol, B, W, H, visH, mondeH }; } };
})();
