// Réserver : une phrase à compléter en trois gestes.
(function(){
  var B=window.BasseMer,Z=document.getElementById('resa');if(!Z||!B)return;
  var accueil=Z.dataset.mode==='accueil',q=new URLSearchParams(location.search),e={n:0,jour:'',heure:''};
  var trous={n:Z.querySelector('#trou-n'),jour:Z.querySelector('#trou-jour'),heure:Z.querySelector('#trou-heure')};
  var pans={n:Z.querySelector('#pan-n'),jour:Z.querySelector('#pan-jour'),heure:Z.querySelector('#pan-heure')};
  var suite=Z.querySelector('.suite'),dit=Z.querySelector('.dit-resa'),ordre=['n','jour','heure'],ouvert='n';
  var now=B.paris(),FIN=B.plus(now.iso,34);
  function creneaux(iso){
    var o={midi:[],soir:[]};if(!iso)return o;
    B.services(iso).forEach(function(s){for(var m=s.de;m<=s.dernier;m+=30)if(iso!==now.iso||m>=now.min+60)o[s.nom].push(m)});return o;
  }
  function hTexte(m){var h=Math.floor(m/60),r=m%60;return (h<10?'0':'')+h+':'+(r<10?'0':'')+r}
  function mTexte(t){var a=/^(\d\d):(\d\d)$/.exec(t||'');return a?+a[1]*60+ +a[2]:null}
  function possible(iso,t){var c=creneaux(iso),m=mTexte(t);return c.midi.concat(c.soir).indexOf(m)>-1}
  // ce qui vient de l'accueil (ou d'un lien) est vérifié avant d'être repris
  var qn=+q.get('couverts');if(qn>=1&&qn<=8&&qn%1===0)e.n=qn;
  var qj=q.get('jour');if(B.valide(qj)&&qj>=now.iso&&qj<=FIN){var c0=creneaux(qj);if(c0.midi.length+c0.soir.length)e.jour=qj}
  if(e.jour&&possible(e.jour,q.get('heure')))e.heure=q.get('heure');

  function bouton(txt,val,cle,opt){
    var b=document.createElement('button');b.type='button';b.className='case'+(opt&&opt.classe?' '+opt.classe:'');b.textContent=txt;b.dataset.v=val;
    if(opt&&opt.petit){var s=document.createElement('small');s.textContent=' '+opt.petit;b.appendChild(s)}
    if(opt&&opt.nom)b.setAttribute('aria-label',opt.petit?txt+' '+opt.petit+', '+opt.nom:opt.nom);
    if(opt&&opt.off)b.disabled=true;else{b.setAttribute('aria-pressed',String(String(e[cle])===String(val)));b.addEventListener('click',function(){choisir(cle,val)})}
    return b;
  }
  function dessinerN(){
    var g=pans.n.querySelector('.grille');g.textContent='';
    for(var i=1;i<=8;i++)g.appendChild(bouton(i,i,'n',{nom:i+(i>1?' personnes':' personne')}));
    var p=document.createElement('button');p.type='button';p.className='case plus';p.textContent='Nous serons plus de 8';p.setAttribute('aria-expanded','false');p.setAttribute('aria-controls','grand-groupe');
    p.addEventListener('click',function(){var n=document.getElementById('grand-groupe');n.hidden=!n.hidden;p.setAttribute('aria-expanded',String(!n.hidden))});g.appendChild(p);
  }
  function dessinerJours(){
    var g=pans.jour.querySelector('.grille');g.textContent='';
    ['lun','mar','mer','jeu','ven','sam','dim'].forEach(function(j){var s=document.createElement('span');s.className='jsem';s.setAttribute('aria-hidden','true');s.textContent=j;g.appendChild(s)});
    var dec=(B.date(now.iso).getUTCDay()+6)%7;for(var k=0;k<dec;k++)g.appendChild(document.createElement('span'));
    for(var i=0;i<35-dec;i++){
      var iso=B.plus(now.iso,i),d=B.date(iso),c=creneaux(iso),off=!(c.midi.length+c.soir.length),j=d.getUTCDate(),petit='';
      if(i===0||j===1)petit=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'][d.getUTCMonth()];
      else if(!off&&!c.soir.length)petit='midi';else if(!off&&!c.midi.length)petit='soir';
      g.appendChild(bouton(j,iso,'jour',{off:off,petit:petit,nom:B.enLettres(iso)+(off?', fermé':!c.soir.length?', midi seulement':!c.midi.length?', soir seulement':'')}));
    }
  }
  function dessinerHeures(){
    var z=pans.heure.querySelector('.zone');z.textContent='';var c=creneaux(e.jour);
    if(!e.jour){var p=document.createElement('p');p.textContent='Choisissez d’abord le jour.';z.appendChild(p);return}
    [['midi','Le midi'],['soir','Le soir']].forEach(function(s){
      var h=document.createElement('p');h.className='sousmot';h.id='tit-'+s[0];h.textContent=c[s[0]].length?s[1]:s[1]+' : '+(B.services(e.jour).some(function(x){return x.nom===s[0]})?'trop tard pour réserver ici, appelez-nous':'fermé');z.appendChild(h);
      if(!c[s[0]].length)return;var g=document.createElement('div');g.className='grille heures';g.setAttribute('role','group');g.setAttribute('aria-labelledby',h.id);
      c[s[0]].forEach(function(m){g.appendChild(bouton(B.heure(m),hTexte(m),'heure'))});z.appendChild(g);
    });
  }
  function texte(cle){return cle==='n'?(e.n?e.n+(e.n>1?' personnes':' personne'):'combien ?'):cle==='jour'?(e.jour?B.enLettres(e.jour):'quel jour ?'):(e.heure?B.heure(mTexte(e.heure)):'quelle heure ?')}
  function complet(){return !!(e.n&&e.jour&&e.heure)}
  function phrase(){return 'Une table pour '+texte('n')+', '+texte('jour')+', à '+texte('heure')+'.'}
  function maj(){
    dessinerN();dessinerJours();dessinerHeures();
    ordre.forEach(function(k){trous[k].textContent=texte(k);trous[k].classList.toggle('vide',!e[k]);trous[k].setAttribute('aria-expanded',String(ouvert===k));pans[k].hidden=ouvert!==k});
    suite.hidden=!complet();
    if(accueil&&complet())suite.querySelector('a').href='reserver.html?couverts='+e.n+'&jour='+e.jour+'&heure='+encodeURIComponent(e.heure)+(q.get('service')||new URLSearchParams(location.search).get('service')?'&service='+new URLSearchParams(location.search).get('service'):'');
  }
  function choisir(cle,val){
    e[cle]=val;if(cle==='jour'&&e.heure&&!possible(val,e.heure))e.heure='';
    var suiv=null;ordre.forEach(function(k){if(!suiv&&!e[k])suiv=k});ouvert=suiv;maj();
    if(suiv){var b=pans[suiv].querySelector('.case:not(:disabled)');if(b)b.focus({preventScroll:true});dit.textContent=phrase()}
    else{dit.textContent=phrase()+(accueil?' Continuez pour donner votre nom.':' Donnez votre nom et votre téléphone.');var s=suite.querySelector('a,input');s.focus({preventScroll:true});}
    var r=Z.getBoundingClientRect();if(r.top<-60||Z.querySelector('.phrase').getBoundingClientRect().top<0)Z.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  ordre.forEach(function(k){trous[k].addEventListener('click',function(){ouvert=ouvert===k&&complet()?null:k;maj()})});
  ouvert=null;ordre.forEach(function(k){if(!ouvert&&!e[k])ouvert=k});maj();
  if(accueil)return;

  var f=Z.querySelector('form'),recap=Z.querySelector('.recap'),saisie=Z.querySelector('.saisie');
  var regles={
    nom:function(v){return v.trim().length<2?'Écrivez le nom de la réservation.':''},
    tel:function(v){var n=v.replace(/[\s.\-()]/g,'');return !n?'Donnez un numéro, on vous rappelle si besoin.':!/^(?:(?:\+|00)33|0)[1-9]\d{8}$/.test(n)?'Ce numéro ne semble pas complet : il faut 10 chiffres, par exemple 06 12 34 56 78.':''}
  };
  function verifier(id){var i=f.elements[id],m=regles[id](i.value),p=document.getElementById('err-'+id);p.textContent=m;if(m)i.setAttribute('aria-invalid','true');else i.removeAttribute('aria-invalid');return !m}
  ['nom','tel'].forEach(function(id){f.elements[id].addEventListener('input',function(){if(this.getAttribute('aria-invalid'))verifier(id)})});
  f.addEventListener('submit',function(ev){
    ev.preventDefault();var ok=['nom','tel'].map(verifier);
    if(ok.indexOf(false)>-1){f.elements[ok[0]?'tel':'nom'].focus();return}
    if(!possible(e.jour,e.heure)){now=B.paris();e.heure='';ouvert='heure';maj();return}
    recap.querySelector('.phrase').textContent='Une table pour '+texte('n')+', '+B.enLettres(e.jour,true)+', à '+texte('heure')+'.';
    recap.querySelector('[data-r=nom]').textContent=f.elements.nom.value.trim();
    recap.querySelector('[data-r=tel]').textContent=f.elements.tel.value.trim();
    var m=f.elements.mot.value.trim();recap.querySelector('[data-r=mot]').textContent=m||'Rien de particulier';
    saisie.hidden=true;recap.hidden=false;recap.focus();Z.scrollIntoView({block:'start'});
  });
  recap.querySelector('.modifier').addEventListener('click',function(){recap.hidden=true;saisie.hidden=false;trous.n.focus()});
})();
