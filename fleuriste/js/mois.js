/* Surligne la colonne du mois en cours. */
document.querySelectorAll('[data-n="'+(new Date().getMonth()+1)+'"]').forEach(function(c){c.classList.add('ici')});
