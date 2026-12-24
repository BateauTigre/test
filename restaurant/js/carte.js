// « Je suis allergique à… » : barre les plats à éviter et compte ceux qui restent.
(function(){
  var f=document.getElementById('filtre');if(!f)return;
  var plats=[].slice.call(document.querySelectorAll('.mets>li[data-a]')),bilan=document.getElementById('bilan'),efface=document.getElementById('effacer');
  function maj(){
    var c=[].slice.call(f.querySelectorAll('input:checked')),v=c.map(function(i){return i.value}),n=0;
    plats.forEach(function(p){
      var a=p.dataset.a.split('|').filter(function(x){return v.indexOf(x)>-1});
      p.classList.toggle('non',a.length>0);p.querySelector('.eviter').textContent=a.length?'À éviter, contient : '+a.join(', ').toLowerCase():'';if(!a.length)n++;
    });
    efface.hidden=!v.length;
    bilan.textContent=v.length?(n===0?'Aucun plat de la carte ne convient. ':n===1?'1 plat sur '+plats.length+' reste possible. ':n+' plats sur '+plats.length+' restent possibles. ')+'Les autres sont barrés.':'Cochez une ou plusieurs cases, la carte barre les plats à éviter.';
  }
  f.addEventListener('change',maj);
  efface.addEventListener('click',function(){f.querySelectorAll('input').forEach(function(i){i.checked=false});maj();f.querySelector('input').focus()});
  maj();
})();
