/* Données et dates partagées : le planning, les vacances de la zone B et les prochaines dates. */
const GB = (() => {
  const SEANCES = [{"id":"lun-1715","jour":"lundi","de":"17:15","a":"18:30","age":"9-12","niveau":"debutant","essai":true},{"id":"lun-1830","jour":"lundi","de":"18:30","a":"20:00","age":"13-17","niveau":"debutant","essai":true},{"id":"lun-2015","jour":"lundi","de":"20:15","a":"22:15","age":"adultes","niveau":"debutant","essai":true},{"id":"mar-1715","jour":"mardi","de":"17:15","a":"18:30","age":"6-8","niveau":"debutant","essai":true},{"id":"mar-1830","jour":"mardi","de":"18:30","a":"20:00","age":"13-17","niveau":"progression","essai":true},{"id":"mar-2015","jour":"mardi","de":"20:15","a":"22:15","age":"adultes","niveau":"progression","essai":true},{"id":"mer-1400","jour":"mercredi","de":"14:00","a":"15:15","age":"6-8","niveau":"debutant","essai":true},{"id":"mer-1530","jour":"mercredi","de":"15:30","a":"17:00","age":"9-12","niveau":"progression","essai":true},{"id":"mer-1715","jour":"mercredi","de":"17:15","a":"18:45","age":"13-17","niveau":"autonome","essai":false},{"id":"mer-1900","jour":"mercredi","de":"19:00","a":"22:00","age":"adultes","niveau":"autonome","essai":false},{"id":"jeu-1715","jour":"jeudi","de":"17:15","a":"18:30","age":"9-12","niveau":"debutant","essai":true},{"id":"jeu-1830","jour":"jeudi","de":"18:30","a":"20:00","age":"13-17","niveau":"progression","essai":true},{"id":"jeu-2015","jour":"jeudi","de":"20:15","a":"22:15","age":"adultes","niveau":"debutant","essai":true},{"id":"ven-1730","jour":"vendredi","de":"17:30","a":"19:00","age":"9-12","niveau":"progression","essai":true},{"id":"ven-1900","jour":"vendredi","de":"19:00","a":"22:00","age":"adultes","niveau":"autonome","essai":false},{"id":"sam-1000","jour":"samedi","de":"10:00","a":"11:30","age":"famille","niveau":"debutant","essai":true},{"id":"sam-1130","jour":"samedi","de":"11:30","a":"13:00","age":"9-12","niveau":"debutant","essai":true}];
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const AGES = { '6-8': '6 à 8 ans', '9-12': '9 à 12 ans', '13-17': '13 à 17 ans', adultes: 'adultes', famille: 'un parent et un enfant' };
  const NIVEAUX = { debutant: 'débutant', progression: 'progression', autonome: 'autonome' };
  // Premier et dernier jour sans séance (calendrier officiel, académie de Nantes, zone B).
  const VACANCES = [
    ['2026-12-19', '2027-01-03', 'de Noël'],
    ['2027-02-20', '2027-03-07', 'd’hiver'],
    ['2027-04-17', '2027-05-02', 'de printemps'],
    ['2027-07-03', '2027-08-31', 'd’été'],
  ];
  const FERIES = ['2027-03-29', '2027-05-06', '2027-05-07', '2027-05-08', '2027-05-17'];
  const iso = (d) => d.toISOString().slice(0, 10);
  const jour = (s) => new Date(s + 'T12:00:00Z');
  const plus = (s, n) => { const d = jour(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const aujourdhui = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  const heureParis = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date());
  const vacances = (s) => VACANCES.find(([a, b]) => s >= a && s <= b)
    // Au-delà du calendrier publié, on ferme au moins l'été et les fêtes.
    || (/-(07|08)-/.test(s) && [s.slice(0, 4) + '-07-01', s.slice(0, 4) + '-08-31', 'd’été'])
    || (/-12-(2\d|3\d)|-01-0[1-3]/.test(s) && [s, s, 'de Noël'])
    || null;
  const ferme = (s) => jour(s).getUTCDay() === 0 || !!vacances(s) || FERIES.includes(s) || /-(05-01|05-08|11-11|11-01|01-01|12-25)$/.test(s);
  const seance = (id) => SEANCES.find((x) => x.id === id);
  function prochaines(id, n) {
    const s = seance(id), out = [];
    let d = aujourdhui();
    if (heureParis() > '12:00') d = plus(d, 1); // on ne propose pas le jour même après midi
    for (let i = 0; i < 400 && out.length < n; i++, d = plus(d, 1)) if (JOURS[jour(d).getUTCDay()] === s.jour && !ferme(d)) out.push(d);
    return out;
  }
  function reprise() { let d = aujourdhui(); while (ferme(d)) d = plus(d, 1); return d; }
  const h = (t) => { const [a, b] = t.split(':'); return `${+a}\u00a0h${b === '00' ? '' : '\u00a0' + b}`; };
  const date = (s, o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', ...o }).format(jour(s)).replace(/\b1 (?=\p{L})/u, '1er ');
  return { SEANCES, AGES, NIVEAUX, aujourdhui, vacances, prochaines, reprise, seance, h, date, plus };
})();

(() => {
  const b = document.querySelector('.menu'), n = document.getElementById('nav');
  const ouvre = (o) => { b.setAttribute('aria-expanded', o); n.classList.toggle('ouvert', o); b.firstElementChild.textContent = o ? 'Fermer' : 'Menu'; };
  b.addEventListener('click', () => ouvre(b.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && n.classList.contains('ouvert')) { ouvre(false); b.focus(); } });
  document.addEventListener('click', (e) => { if (!e.target.closest('.tete')) ouvre(false); });
  n.addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.tete')) ouvre(false); });

  // « Fermé pour les vacances » : seulement quand c'est vrai.
  const v = GB.vacances(GB.aujourdhui());
  document.querySelectorAll('[data-etat]').forEach((e) => {
    if (v) e.textContent = `Vacances ${v[2]} : le mur est fermé. On reprend ${GB.date(GB.reprise())}.`;
  });
  // Prochaines séances d'essai débutants, dans l'ordre des dates.
  document.querySelectorAll('[data-prochaines]').forEach((ul) => {
    const l = GB.SEANCES.filter((s) => s.niveau === 'debutant').map((s) => [GB.prochaines(s.id, 1)[0], s]).filter((x) => x[0])
      .sort((a, b) => (a[0] + a[1].de < b[0] + b[1].de ? -1 : 1)).slice(0, +ul.dataset.prochaines);
    if (!l.length) return;
    ul.innerHTML = l.map(([d, s]) => `<li><a href="essai.html?seance=${s.id}&amp;date=${d}"><b>${GB.date(d)}, ${GB.h(s.de)}</b> <span>${GB.AGES[s.age]}</span></a></li>`).join('');
  });
})();
