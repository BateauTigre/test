/* L'étagère : les livres qui ne correspondent pas se retournent, on ne voit plus que les pages. */
(function(){
var L=JSON.parse(document.getElementById('livres').textContent),$=function(i){return document.getElementById(i)},pile=[],vu=-1;
var dos=[].slice.call(document.querySelectorAll('.livre')),d=$('livre');
var eur=function(x){return x.toFixed(2).replace('.',',')+' €'},T={c:'Se lit en une soirée',m:'Un week-end de lecture',l:'Plusieurs semaines de lecture'};
function trie(){
  var h=$('humeur').value,t=$('duree').value,q=$('pour').value,n=0;
  dos.forEach(function(b){var l=L[b.dataset.i],ok=(!h||l.h.indexOf(h)>-1)&&(!t||l.d===t)&&(!q||l.q.indexOf(q)>-1);b.classList.toggle('tourne',!ok);if(ok)n++});
  var r=$('resultat');r.textContent='';
  if(!h&&!t&&!q){r.textContent=L.length+' classiques en poche sur l’étagère cette semaine. Tirez-en un.';return}
  r.append(n?(n>1?n+' livres vous montrent encore leur dos. ':'Un seul livre vous montre encore son dos. '):'Rien sur cette étagère, mais on a sûrement ça en réserve. ');
  var x=document.createElement('button');x.type='button';x.textContent='Tout remettre';x.onclick=function(){['humeur','duree','pour'].forEach(function(i){$(i).value=''});trie()};r.append(x);
}
['humeur','duree','pour'].forEach(function(i){$(i).value='';$(i).addEventListener('change',trie)});
function ouvre(i){
  vu=+i;var l=L[vu],s=d.style;
  s.setProperty('--c',l.c);s.setProperty('--e',l.e);s.setProperty('--f',"'"+l.f+"'");s.setProperty('--g',l.g);
  $('l-titre').textContent=l.t;$('l-auteur').textContent=l.a;$('l-mot').textContent=l.n;$('l-infos').textContent='Paru en '+l.y+'. '+T[l.d]+'.';$('l-prix').textContent=eur(l.p);
  $('l-garde').textContent=pile.indexOf(vu)>-1?'Retirer de la pile':'Mettre de côté';d.showModal();
}
dos.forEach(function(b){b.addEventListener('click',function(){ouvre(b.dataset.i)})});
d.querySelector('.fermer').onclick=function(){d.close()};
d.addEventListener('click',function(e){if(e.target===d)d.close()});
function garde(i){var k=pile.indexOf(i);if(k>-1)pile.splice(k,1);else pile.push(i);montre()}
$('l-garde').onclick=function(){garde(vu);d.close()};
function montre(){
  var u=$('pile');u.textContent='';
  dos.forEach(function(b){b.classList.toggle('garde',pile.indexOf(+b.dataset.i)>-1)});
  if(!pile.length){u.innerHTML='<li class="rien">Votre pile est vide. Tirez un livre de l’étagère.</li>';return}
  pile.forEach(function(i){var l=L[i],li=document.createElement('li'),s=document.createElement('span'),x=document.createElement('button');
    li.style.cssText='--c:'+l.c+';--e:'+l.e+';--l:'+(l.d==='l'?'30rem':l.d==='m'?'27rem':'24rem');s.textContent=l.t+', '+eur(l.p);x.type='button';x.textContent='Retirer';x.setAttribute('aria-label','Retirer '+l.t);x.onclick=function(){garde(i)};li.append(s,x);u.append(li)});
}
})();
