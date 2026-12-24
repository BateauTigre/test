/* Le test de code : une question à la fois, l'explication arrive après la réponse. */
(function(){
var D=JSON.parse(document.getElementById('data').textContent),Q=D.q,n=0,ok=0,$=function(i){return document.getElementById(i)};
function montre(f){
  var q=Q[n];$('panneau').innerHTML=D.p[q[0]];$('avance').textContent='Question '+(n+1)+' sur '+Q.length;$('enonce').textContent=q[1];$('explique').hidden=true;
  var r=$('reponses');r.textContent='';
  q[2].forEach(function(t,i){var b=document.createElement('button'),l=document.createElement('b');b.type='button';l.textContent='ABC'[i];b.append(l,document.createTextNode(t));b.onclick=function(){repond(i)};r.append(b)});
  if(f)$('enonce').focus();
}
function repond(i){
  var q=Q[n],b=$('reponses').children,bon=i===q[3];if(bon)ok++;
  for(var k=0;k<b.length;k++){b[k].disabled=true;if(k===q[3])b[k].className='bon';else if(k===i)b[k].className='faux'}
  var e=$('explique'),p=document.createElement('p'),s=document.createElement('strong'),x=document.createElement('button');
  s.textContent=bon?'Bonne réponse. ':'Raté. ';p.append(s,q[4]);x.type='button';x.className='btn';x.textContent=n<Q.length-1?'Question suivante':'Voir mon résultat';x.onclick=function(){n++;n<Q.length?montre(true):fin()};
  e.textContent='';e.append(p,x);e.hidden=false;x.focus();
}
function fin(){
  $('panneau').innerHTML='<circle cx="150" cy="150" r="122" fill="#fff" stroke="#D9201C" stroke-width="30"/><text x="150" y="196" text-anchor="middle" font-family="Overpass" font-weight="900" font-size="132" letter-spacing="-6" fill="#262A33">'+ok+'</text>';
  $('panneau').setAttribute('aria-label',ok+' bonnes réponses');$('avance').textContent=ok+(ok>1?' bonnes réponses':' bonne réponse')+' sur '+Q.length;
  $('enonce').textContent=ok>=7?'Vous pouvez viser l’examen vite.':ok>=4?'Une bonne base, il reste des trous.':'On reprend tout depuis le début, tranquillement.';
  $('reponses').textContent='';var e=$('explique');e.innerHTML='<p>Le vrai examen compte 40 questions et il faut 35 bonnes réponses. En salle, on corrige ensemble le mardi et le jeudi à 18 h.</p>';
  var a=document.createElement('a');a.className='btn';a.href='index.html#inscrire';a.textContent='Réserver l’heure d’essai';e.append(a);e.hidden=false;$('enonce').focus();
}
montre();
})();
