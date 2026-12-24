// Midi ou soir : le bouton, l'annonce, et l'heure choisie qui suit de page en page.
(function(){
  var R=document.documentElement,boutons=[].slice.call(document.querySelectorAll('.bascule button')),annonce=document.getElementById('annonce'),occupe=false;
  function marquer(s){boutons.forEach(function(b){b.setAttribute('aria-pressed',String(b.value===s))});var m=document.querySelector('meta[name=theme-color]');if(m)m.content=s==='soir'?'#04161f':'#0b4a4c'}
  function basculer(s){
    if(occupe||s===R.dataset.service)return;
    try{var u=new URL(location.href);u.searchParams.set('service',s);history.replaceState(null,'',u)}catch(e){}
    var poser=function(){R.dataset.service=s;R.classList.remove('monte');marquer(s)},fin=function(){occupe=false;if(annonce)annonce.textContent=s==='soir'?'Vous voyez le menu du soir.':'Vous voyez le menu du midi.'};
    marquer(s);
    if(window.Mer&&R.classList.contains('gl-ok')){occupe=true;R.classList.add('monte');window.Mer.basculer(s,poser,fin)}else{poser();fin()}
  }
  boutons.forEach(function(b){b.addEventListener('click',function(){basculer(b.value)})});
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var s=new URLSearchParams(location.search).get('service');
    if(!s||!/^[a-z0-9-]+\.html/.test(a.getAttribute('href')))return;
    var u=new URL(a.href);u.searchParams.set('service',s);a.href=u.href;
  },true);
  // au clavier : le quai ne se lit qu'une fois la mer redescendue, on y va d'un coup
  var quai=document.querySelector('.quai'),ancre=document.getElementById('horaires');
  if(quai)quai.addEventListener('focusin',function(){if(R.classList.contains('gl-ok')&&ancre.getBoundingClientRect().top>4)requestAnimationFrame(function(){ancre.scrollIntoView({behavior:'instant',block:'start'})})});
  marquer(R.dataset.service);
})();
