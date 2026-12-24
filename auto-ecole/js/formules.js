/* Calcul du prix selon l'âge, la boîte et les heures. */
(function(){
var $=function(i){return document.getElementById(i)},h=$('heures'),val=function(n){return document.querySelector('[name='+n+']:checked').value};
var f=function(x){return x.toString().replace(/\B(?=(\d{3})+$)/g,'\u202f')+' €'};
function maj(){
  var jeune=val('age')==='15',a=val('boite')==='a',min=a?13:20,base=(a?990:1290)+(jeune?130:0),hr=a?56:54;
  h.min=min;var n=+h.value,plus=n-min;
  $('h-aff').textContent=n+' h';$('t-nom').textContent=jeune?'Conduite accompagnée, boîte '+(a?'automatique':'manuelle'):'Permis B, boîte '+(a?'automatique':'manuelle');
  $('t-prix').textContent=f(base+plus*hr);
  $('t-det').textContent='Forfait de '+min+' heures'+(plus?', plus '+plus+(plus>1?' heures':' heure')+' à '+hr+' €.':'.');
  $('t-note').textContent=jeune?'À votre âge, c’est la seule formule possible. Vous pourrez passer l’examen dès 17 ans.':val('age')==='17'?'Vous pouvez passer l’examen tout de suite et conduire seul dès que vous l’avez.':'Beaucoup d’élèves dépassent le minimum légal. On vous donne notre avis après l’heure d’essai.';
}
document.querySelectorAll('.calcul input').forEach(function(i){i.addEventListener('input',maj)});maj();
})();
