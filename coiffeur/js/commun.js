import { maintenant, ouverture, heure, plus, dit } from './tarifs.js';
const { jour, min } = maintenant(), h = ouverture(jour);
document.querySelectorAll(`[data-jour="${jour.getUTCDay()}"]`).forEach(t => t.classList.add('auj'));
let court, phrase;
if (h && min < h[1]) {
  court = min < h[0] ? `Ouvert aujourd'hui de ${heure(h[0])} à ${heure(h[1])}` : `Ouvert, jusqu'à ${heure(h[1])}`;
  phrase = min < h[0] ? `On ouvre à ${heure(h[0])}` : `On ferme à ${heure(h[1])}`;
} else {
  let n = 1; while (!ouverture(plus(jour, n))) n++;
  const d = plus(jour, n), o = ouverture(d), q = n === 1 ? 'demain' : dit(d, { weekday: 'long' });
  court = `Fermé, on rouvre ${q} à ${heure(o[0])}`; phrase = `On rouvre ${q} à ${heure(o[0])}`;
}
const insec = t => t.replace(/ (h|à)\b/g, (m, a) => a === 'h' ? '\u00a0h' : m).replace(/'/g, '’');
document.querySelectorAll('[data-ouvert]').forEach(e => e.textContent = insec(court));
document.querySelectorAll('[data-phrase]').forEach(e => e.innerHTML = phrase.replace(/'/g, '’').replace(/(à )?\d+ h( \d+)?/, '<span class="nb">$&</span>'));
