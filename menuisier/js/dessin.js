// Dessin coté : vue de face et vue de côté à la même échelle, en cm. Rend une chaîne SVG.
import { TYPES, ESSENCES, FINITIONS, travees, portesPlacard, cm } from './calcul.js';
const TEINTE = { chene: '#dcb98a', frene: '#ead8b8', noyer: '#8f6547', hetre: '#e3b996', bouleau: '#efdfc0' };
const r = (x, y, w, h, c = '') => `<rect class="${c || 'b'}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/>`;
const f = x => +x.toFixed(2);
const L = (x1, y1, x2, y2, c = 't') => `<path class="${c}" d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}"/>`;
const P = (d, c = 'b') => `<path class="${c}" d="${d}"/>`;
// silhouette de 172 cm, pieds à y=0, y vers le bas donc négatif
const CORPS = 'M-6-150C-15-149-21-146-23-140L-28-112-31-84-27-83-23-105-19-124-18-100-19-52-18-3-24 0H-6L-3-52 0-88 3-52 6 0H24L18-3 19-52 18-100 19-124 23-105 27-83 31-84 28-112 23-140C21-146 15-149 6-150L5-153H-5Z';
export const silhouette = (x, y) => `<g class="s" transform="translate(${f(x)} ${f(y)})"><circle cx="0" cy="-162" r="10"/><path d="${CORPS}"/></g>`;

/* meuble vu de face, origine en bas à gauche (0,0), y négatif vers le haut */
export function face(c) {
  const { l, h, p } = c, o = []; const tir = c.tiroirs || 0;
  const pied = (x, w1, w2, H, sens) => P(sens > 0 ? `M${x} ${-H}h${w1}v${f(H * .22)}L${f(x + w2)} 0H${x}Z` : `M${x} ${-H}h${-w1}v${f(H * .22)}L${f(x - w2)} 0H${x}Z`);
  const bouton = (x, y) => `<circle class="n" cx="${f(x)}" cy="${f(y)}" r="1.3"/>`;
  if (c.type === 'table') { const e = 3.4, d = 6; o.push(pied(d, 7, 4.6, h - e, 1), pied(l - d, 7, 4.6, h - e, -1), r(d + 7, -(h - e), l - 2 * d - 14, 11), r(0, -h, l, e)); if (l > 220) o.push(L(d + 7, -(h - e - 9), l - d - 7, -(h - e - 9), 'c')); }
  if (c.type === 'console') {
    const e = 2.5, d = 2, H = h - e, z = 13; o.push(pied(d, 4.5, 2.8, H, 1), pied(l - d, 4.5, 2.8, H, -1), r(d + 4.5, -H, l - 2 * d - 9, z), r(0, -h, l, e));
    if (tir) { const w = (l - 2 * d - 9) / tir; for (let i = 0; i < tir; i++) o.push(r(d + 4.5 + i * w + .3, -H + 2.2, w - .6, z - 4.4), bouton(d + 4.5 + i * w + w / 2, -H + z / 2)); }
  }
  if (c.type === 'banc') {
    const e = 3.2, x = Math.min(22, l * .14); o.push(r(x, -(h - e), 4, h - e), r(l - x - 4, -(h - e), 4, h - e));
    if (tir) { const w = (l - 2 * x - 8) / tir; for (let i = 0; i < tir; i++) o.push(r(x + 4 + i * w, -(h - e), w, 15), bouton(x + 4 + i * w + w / 2, -(h - e) + 7.5)); }
    else o.push(r(x + 4, -(h * .62), l - 2 * x - 8, 9));
    o.push(r(0, -h, l, e));
  }
  if (c.type === 'plan') {
    const n = c.decoupes || 0; // vue de dessus : l x p
    o.push(r(0, -p, l, p)); if (l > 300) o.push(L(l / 2, -p, l / 2, 0, 't'));
    const pos = n === 2 ? [l * .24, l * .74] : [l * .3]; for (let i = 0; i < n; i++) { const w = i ? Math.min(56, l * .28) : Math.min(50, l * .3), d = Math.min(i ? 48 : 40, p - 14); o.push(`<rect class="v" x="${f(pos[i] - w / 2)}" y="${f(-p / 2 - d / 2)}" width="${f(w)}" height="${f(d)}" rx="${i ? 1 : 4}"/>`); }
  }
  if (c.type === 'bibliotheque' || c.type === 'placard') {
    const e = 2.2, n = travees(c), w = (l - e) / n; o.push(r(0, -h, l, h, 'f'));
    if (c.type === 'bibliotheque') {
      const bas = c.portes === 'oui' ? Math.min(72, h * .32) : 0, y0 = bas || 7, H = h - y0 - e, k = c.etageres;
      for (let i = 1; i <= k; i++) o.push(r(0, -(y0 + H * i / (k + 1)) - e / 2, l, e));
      o.push(r(0, -h, l, e), r(0, -y0 - (bas ? 0 : 0), l, e));
      for (let i = 0; i <= n; i++) o.push(r(i * w, -h, e, h));
      if (bas) for (let i = 0; i < n; i++) for (const s of [0, 1]) { const x = i * w + e / 2 + s * w / 2, a = w / 2; o.push(r(x + .3, -bas + 2, a - .6, bas - 9), r(x + 6, -bas + 8, a - 12, bas - 21, 'p'), bouton(s ? x + 3 : x + a - 3, -bas + 14)); }
      o.push(r(0, -7, l, 7));
    } else {
      const d = portesPlacard(c), a = l / d; o.push(r(0, -7, l, 7));
      for (let i = 0; i < d; i++) { o.push(r(i * a + .3, -h + .3, a - .6, h - 7.6)); const g = i % 2 ? i * a + 5 : (i + 1) * a - 5; o.push(`<circle class="v" cx="${f(g)}" cy="-105" r="1.7"/>`); }
      // l'intérieur, en traits cachés
      for (let i = 1; i < n; i++) o.push(L(i * w + e / 2, -h + 2, i * w + e / 2, -8, 'c'));
      const zt = Math.min(tir, 4) * 18; for (let i = 0; i < tir; i++) { const col = tir > 4 && n > 1 ? i % n : 0, ran = tir > 4 && n > 1 ? Math.floor(i / n) : i; if (8 + (ran + 1) * 18 < h) o.push(`<rect class="c" x="${f(col * w + e + 1)}" y="${f(-8 - (ran + 1) * 18)}" width="${f(w - e - 2)}" height="16"/>`); }
      for (let i = 1; i <= c.etageres; i++) { const y = 8 + zt + (h - 8 - zt) * i / (c.etageres + 1); o.push(L(e, -y, l - e, -y, 'c')); }
    }
  }
  return o.join('');
}
export function cote(c) {
  const { h, p } = c, o = []; const tir = c.tiroirs || 0;
  if (c.type === 'table' || c.type === 'console') { const t = c.type === 'table', e = t ? 3.4 : 2.5, d = t ? 5 : 2, a = t ? 7 : 4.5, b = t ? 4.6 : 2.8, H = h - e, z = t ? 11 : 13; o.push(P(`M${d} ${-H}h${a}v${f(H * .22)}L${d + b} 0H${d}Z`), P(`M${f(p - d)} ${-H}h${-a}v${f(H * .22)}L${f(p - d - b)} 0H${f(p - d)}Z`), r(d + a, -H, p - 2 * d - 2 * a, z), r(0, -h, p, e)); }
  if (c.type === 'banc') o.push(r(2, -(h - 3.2), p - 4, h - 3.2), r(0, -h, p, 3.2));
  if (c.type === 'plan') o.push(r(0, -h, p, h, 'coupe'));
  if (c.type === 'bibliotheque') { const bas = c.portes === 'oui' ? Math.min(72, h * .32) : 0; o.push(r(0, -h, p, h)); if (bas) o.push(L(0, -bas, p, -bas), L(p - 2, -bas, p - 2, -7)); for (let i = 1; i <= c.etageres; i++) { const y0 = bas || 7, y = y0 + (h - y0 - 2.2) * i / (c.etageres + 1); o.push(L(1, -y, p - 1, -y, 'c')); } if (h > 220) o.push(L(0, -(bas || h / 2), p, -(bas || h / 2), 't')); }
  if (c.type === 'placard') { o.push(r(0, -h, p, h), L(p - 1.8, -h, p - 1.8, -7)); for (let i = 1; i <= c.etageres; i++) { const zt = Math.min(tir, 4) * 18, y = 8 + zt + (h - 8 - zt) * i / (c.etageres + 1); o.push(L(1, -y, p - 3, -y, 'c')); } }
  return o.join('');
}
/* cotes : traits d'attache, ligne, traits obliques */
const CH = (x1, x2, y, t, k, haut = 1) => `<g class="q"><path d="M${f(x1)} ${f(y - haut * 5 * k)}V${f(y + haut * 1.6 * k)}M${f(x2)} ${f(y - haut * 5 * k)}V${f(y + haut * 1.6 * k)}M${f(x1)} ${f(y)}H${f(x2)}"/><path class="o" d="M${f(x1 - k)} ${f(y + k)}l${f(2 * k)} ${f(-2 * k)}M${f(x2 - k)} ${f(y + k)}l${f(2 * k)} ${f(-2 * k)}"/><text x="${f((x1 + x2) / 2)}" y="${f(y - 1.3 * k)}" font-size="${f(4.4 * k)}">${t}</text></g>`;
const CV = (y1, y2, x, t, k) => `<g class="q"><path d="M${f(x + 5 * k)} ${f(y1)}H${f(x - 1.6 * k)}M${f(x + 5 * k)} ${f(y2)}H${f(x - 1.6 * k)}M${f(x)} ${f(y1)}V${f(y2)}"/><path class="o" d="M${f(x - k)} ${f(y1 + k)}l${f(2 * k)} ${f(-2 * k)}M${f(x - k)} ${f(y2 + k)}l${f(2 * k)} ${f(-2 * k)}"/><text transform="translate(${f(x - 1.3 * k)} ${f((y1 + y2) / 2)}) rotate(-90)" font-size="${f(4.4 * k)}">${t}</text></g>`;

export function planche(c, { titre = '', large = 1.5 } = {}) {
  const plan = c.type === 'plan', hF = plan ? c.p : c.h, gens = !plan;
  const ref = gens ? Math.max(hF, 172) : hF;
  // k : taille d'une unité de trait, choisie pour que les chiffres restent lisibles quelle que soit la taille du meuble
  let k = 1, x0, x1, y0, y1, wS = gens ? 62 : 0, esp;
  for (let i = 0; i < 6; i++) { esp = 16 * k; const W = 14 * k + wS + c.l + esp + c.p + 12 * k, H = ref + 26 * k; k = Math.max(W / 100, H * large / 100) * .95; }
  const xs = 14 * k, xf = xs + wS, xc = xf + c.l + esp; const o = [];
  x0 = 0; x1 = xc + Math.max(c.p, 14 * k) + 8 * k; y0 = -ref - 6 * k; y1 = 20 * k;
  if (gens) o.push(silhouette(xs + 26, 0));
  if (!plan) o.push(`<path class="sol" d="M${f(x0 + 3 * k)} 0H${f(x1 - 3 * k)}"/>`);
  o.push(`<g transform="translate(${f(xf)} 0)">${face(c)}</g><g transform="translate(${f(xc)} 0)">${cote(c)}</g>`);
  o.push(CH(xf, xf + c.l, 8 * k, cm(c.l), k), CH(xc, xc + c.p, 8 * k, cm(c.p), k));
  if (plan) o.push(CV(-c.p, 0, xf - 5.5 * k, cm(c.p), k), `<g class="q"><text x="${f(xc + c.p / 2)}" y="${f(-c.h - 2 * k)}" font-size="${f(4.4 * k)}">ép. ${cm(c.h)}</text></g>`);
  else o.push(CV(-c.h, 0, xc - 6 * k, cm(c.h), k));
  const n = c.type === 'bibliotheque' ? travees(c) : 0; if (n > 1) { const w = (c.l - 2.2) / n; o.push(CH(xf + 2.2, xf + w, -c.h - 3.2 * k, cm(Math.round((w - 2.2) * 10) / 10), k * .82, -1)); y0 = Math.min(y0, -c.h - 9 * k); }
  o.push(`<g class="leg" font-size="${f(3.7 * k)}"><text x="${f(xf)}" y="${f(16 * k)}">${plan ? 'Vue de dessus' : 'Vue de face'}</text><text x="${f(xc)}" y="${f(16 * k)}">${plan ? 'Coupe' : 'De côté'}</text>${gens ? `<text x="${f(3 * k)}" y="${f(16 * k)}">1,72 m</text>` : ''}</g>`);
  const E = ESSENCES[c.bois];
  const alt = `${TYPES[c.type].nom}, ${E.nom.toLowerCase()}, ${plan ? `${cm(c.l)} × ${cm(c.p)} cm, épaisseur ${cm(c.h)} cm` : `longueur ${cm(c.l)}, profondeur ${cm(c.p)}, hauteur ${cm(c.h)} cm`}`;
  return `<svg class="planche" viewBox="${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(y1 - y0)}" role="img" aria-label="Dessin coté. ${titre || alt}" style="--bois:${TEINTE[c.bois]}">${o.join('')}</svg>`;
}
export { FINITIONS };
