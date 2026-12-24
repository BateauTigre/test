/* Change les prix selon la taille de la voiture. */
document.querySelectorAll('.gabarit input').forEach(function(r){r.addEventListener('change',function(){document.querySelectorAll('[data-p]').forEach(function(c){c.textContent=c.dataset.p.split(',')[r.value]+' €'})})});
