// La règle des mois : les espèces de saison remontent, les autres coulent et disent quand elles reviennent.
(function(){
  var B=window.BasseMer,b=[].slice.call(document.querySelectorAll('.regle-mois button')),l=[].slice.call(document.querySelectorAll('.especes li')),n=document.getElementById('nom-mois'),d=document.getElementById('dit-mois');if(!B||!b.length)return;
  function poser(m,dire){
    b.forEach(function(x){x.setAttribute('aria-pressed',String(+x.value===m))});n.textContent=B.MOIS[m-1];var oui=[];
    l.forEach(function(e){var q=e.dataset.m.split(',').map(Number),ok=q.indexOf(m)>-1,s=e.querySelector('.quand');
      e.classList.toggle('oui',ok);if(!s.dataset.t)s.dataset.t=s.textContent;
      if(ok){s.textContent=s.dataset.t;oui.push(e.querySelector('h3').textContent)}
      else{for(var k=1;k<12&&q.indexOf((m-1+k)%12+1)<0;k++);s.textContent='Pas en ce moment, revient en '+B.MOIS[(m-1+k)%12]}});
    if(dire)d.textContent='En '+B.MOIS[m-1]+' : '+oui.join(', ')+'.'}
  b.forEach(function(x){x.addEventListener('click',function(){poser(+x.value,true)})});
  poser(+B.paris().iso.slice(5,7),false);
})();
