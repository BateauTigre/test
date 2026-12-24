import { nantes, plages, plus, hm, charger3d, surveiller, calme } from './outils.js';

/* ouvert ou fermé, maintenant */
{ const n = nantes(), P = plages(n.jour), o = document.getElementById('ouvert'), en = P.find(p => n.min >= p[0] && n.min < p[1]), suite = P.find(p => n.min < p[0]);
  document.querySelector(`.heures tr[data-j="${n.jour.getUTCDay()}"]`)?.classList.add('auj');
  if (en) o.textContent = `aujourd'hui jusqu'à ${hm(en[1])}`; else if (suite) o.textContent = `aujourd'hui à ${hm(suite[0])}`;
  else { let k = 1; while (!plages(plus(n.jour, k)).length) k++; o.textContent = `${k === 1 ? 'demain' : plus(n.jour, k).toLocaleDateString('fr-FR', { weekday: 'long', timeZone: 'UTC' })} à ${hm(plages(plus(n.jour, k))[0][0])}`; } }

const objet = document.getElementById('objet'), curseur = document.getElementById('lampe');
const lancer = async () => {
  const b = await charger3d(objet.querySelector('canvas')); if (!b) return;
  b.definir({ anneau: 'demijonc', metal: 'rose', pierre: 'tourmaline', forme: 'ovale', mm: 6.5, serti: 'griffes', taille: 53, gravure: '', cote: 'dedans' });
  const P0 = { lac: -.5, ele: .42 }; b.viser(P0); b.eclairer(-.35, .55); b.fixer(); b.dimension(); b.rendre();
  document.documentElement.classList.add('vif-ok'); requestAnimationFrame(() => objet.classList.add('vif'));
  let pris = calme;
  const lampe = (x, y, deCurseur) => {
    b.eclairer(x, y); b.viser({ lac: P0.lac + x * .16, ele: P0.ele + (y - .55) * .10 });
    if (!deCurseur) curseur.value = Math.round(x * 100);
    curseur.setAttribute('aria-valuetext', x < -.2 ? 'lampe à gauche' : x > .2 ? 'lampe à droite' : 'lampe au-dessus');
  };
  curseur.addEventListener('input', () => { pris = true; lampe(curseur.value / 100, .55, true); });
  const depuis = e => { const r = objet.getBoundingClientRect(); lampe(((e.clientX - r.left) / r.width - .5) * 2.1, 1 - (e.clientY - r.top) / r.height); };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && scrollY < innerHeight && !e.target.closest?.('.lampe')) { pris = true; depuis(e); } }, { passive: true });
  objet.addEventListener('pointerdown', e => { pris = true; if (e.pointerType !== 'mouse') depuis(e); });
  objet.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') depuis(e); }, { passive: true });
  // à l'arrivée, la lampe passe une fois au-dessus de la bague
  if (!pris) { const t0 = performance.now(), D = 4600; b.vivant = true; b.avant = (dt, t) => { const k = Math.min(1, (t - t0) / D); if (pris || k === 1) { b.vivant = false; b.avant = null; return; } const s = k * k * (3 - 2 * k); lampe(-.35 + Math.sin(s * Math.PI) * 1.15, .55 + Math.sin(s * Math.PI) * .3); }; }
  // inclinaison du téléphone
  const bt = document.getElementById('incliner'), D = window.DeviceOrientationEvent;
  if (D && matchMedia('(pointer:coarse)').matches && isSecureContext && !calme) {
    let ref = null, recu = false;
    const ori = e => { if (e.beta == null || e.gamma == null) return; recu = true; ref = ref || { b: e.beta, g: e.gamma }; const q = screen.orientation?.angle || 0, g = e.gamma - ref.g, h = e.beta - ref.b, [x, y] = q === 90 ? [h, -g] : q === 270 ? [-h, g] : [g, h]; pris = true; lampe(Math.max(-1, Math.min(1, -.1 + x / 24)), Math.max(0, Math.min(1, .55 + y / 40))); };
    bt.hidden = false;
    bt.addEventListener('click', async () => {
      try { if (D.requestPermission && await D.requestPermission() !== 'granted') throw 0; addEventListener('deviceorientation', ori); bt.textContent = 'Penchez doucement le téléphone';
        setTimeout(() => { if (!recu) refus(); }, 1500); }
      catch (e) { refus(); }
    });
    const refus = () => { bt.hidden = true; curseur.focus({ preventScroll: true }); document.querySelector('label[for=lampe]').textContent = 'Glissez la lampe du doigt'; };
  }
  surveiller(b, objet); window.__orpin = b;
};
// le texte d'abord, la 3D ensuite
const plusTard = () => 'requestIdleCallback' in window ? requestIdleCallback(lancer, { timeout: 1500 }) : setTimeout(lancer, 200);
document.readyState === 'complete' ? plusTard() : addEventListener('load', plusTard);
