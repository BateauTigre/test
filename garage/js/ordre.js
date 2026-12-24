/* Schéma cliquable : une zone ouvre ses symptômes, un symptôme coché remplit l'ordre de réparation. */
(function(){
var blocs=[].slice.call(document.querySelectorAll('.bloc')),cases=[].slice.call(document.querySelectorAll('.bloc input')),lignes=document.getElementById('lignes');
function ouvre(z){
  blocs.forEach(function(b){b.hidden=b.dataset.bloc!==z});
  document.querySelectorAll('#zones button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.zone===z)});
  colore(z);
}
function colore(z){
  document.querySelectorAll('.piece,.repere').forEach(function(p){
    var k=(p.getAttribute('class').match(/z-(\w+)/)||[])[1],coche=cases.some(function(c){return c.checked&&c.closest('.bloc').dataset.bloc===k});
    p.classList.toggle('on',k===z||coche)});
}
function actif(){var b=document.querySelector('#zones [aria-pressed=true]');return b?b.dataset.zone:''}
function calcule(){
  var a=0,b=0,t=0;lignes.textContent='';
  cases.filter(function(c){return c.checked}).forEach(function(c){
    a+=+c.dataset.min;b+=+c.dataset.max;t+=+c.dataset.t;
    var li=document.createElement('li'),s=document.createElement('span'),i=document.createElement('i'),x=document.createElement('button');
    s.textContent=c.dataset.op;i.textContent=c.dataset.min===c.dataset.max?c.dataset.min+' €':c.dataset.min+' à '+c.dataset.max+' €';
    x.type='button';x.textContent='Retirer';x.setAttribute('aria-label','Retirer : '+c.dataset.op);x.onclick=function(){c.checked=false;calcule();document.getElementById('ordre').querySelector('h2').scrollIntoView({block:'nearest'})};
    li.append(s,i,x);lignes.append(li)});
  if(!t){var v=document.createElement('li');v.className='vide';v.textContent='Rien pour l’instant. Cochez un problème et il s’écrit ici.';lignes.append(v)}
  document.getElementById('prix').textContent=a===b?a+' €':a+' à '+b+' €';
  var h=Math.floor(t/60),m=t%60;document.getElementById('duree').textContent=t?(h?h+' h ':'')+(m?m+(h?'':' min'):''):'0 h';
  colore(actif());
}
document.addEventListener('click',function(e){var z=e.target.closest('[data-zone]');if(z){ouvre(z.dataset.zone);if(z.classList.contains('repere')&&innerWidth<1000)document.getElementById('symptomes').scrollIntoView({block:'center'})}});
cases.forEach(function(c){c.addEventListener('change',calcule)});
cases.forEach(function(c){c.checked=false});
ouvre('freins');cases.filter(function(c){return c.closest('.bloc').dataset.bloc==='freins'})[0].checked=true;calcule();
})();
