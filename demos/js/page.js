/* Chaque grande capture se parcourt : au passage de la souris, ou avec la réglette (doigt et clavier). */
document.querySelectorAll('.vue').forEach(function (vue) {
  var img = vue.querySelector('img'), film = vue.querySelector('.film'), regle = film.querySelector('input');
  var site = vue.dataset.site, n = +vue.dataset.n, pretes = null;
  function charger() {
    if (pretes) return;
    pretes = [];
    for (var i = 0; i < n; i++) { pretes[i] = new Image(); pretes[i].src = i ? 'img/' + site + '-o' + i + '.webp' : (img.currentSrc || img.src); }
  }
  function montrer(i) {
    charger();
    var p = pretes[i];
    regle.value = i;
    regle.setAttribute('aria-valuetext', 'Vue ' + (i + 1) + ' sur ' + n);
    (p.decode ? p.decode() : Promise.resolve()).then(function () {
      if (+regle.value !== i) return;
      img.removeAttribute('srcset');
      img.src = p.src;
    }, function () {});
  }
  film.hidden = false;
  regle.value = 0;
  regle.addEventListener('focus', charger);
  regle.addEventListener('pointerdown', charger);
  regle.addEventListener('input', function () { montrer(+regle.value); });
  vue.querySelector('.ecran').addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var r = this.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n)));
    if (i !== +regle.value) montrer(i);
  });
});
