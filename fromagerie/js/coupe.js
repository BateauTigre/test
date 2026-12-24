/* La coupe : deux secteurs (le reste et la part), dessinés avec une épaisseur pour voir la pâte. */
(function(){
var D=JSON.parse(document.getElementById('data').textContent),$=function(i){return document.getElementById(i)},svg=$('meule'),NS='http://www.w3.org/2000/svg';
var A0=12,i=0,ang=40,achats=[],bleus=[];
for(var z=0;z<40;z++)bleus.push([Math.random(),Math.random()]);
function pt(r,a){a=a*Math.PI/180;return (r*Math.cos(a)).toFixed(1)+' '+(r*Math.sin(a)).toFixed(1)}
function secteur(r,a,b){return'M0 0L'+pt(r,a)+'A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+pt(r,b)+'Z'}
function arc(r,a,b){return'M'+pt(r,a)+'A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+pt(r,b)}
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e}
function flanc(g,c,a,b){ // empilement de couches : pâte sur les faces coupées, croûte sur l'arrondi
  g.textContent='';el('path',{d:secteur(c.R,a,b),fill:'#00000022',transform:'translate(6 '+(c.h+12)+')'},g);
  for(var y=c.h;y>0;y-=3){
    var bas=y>c.h-7,cendre=c.k==='morbier'&&Math.abs(y-c.h/2)<2.2;
    el('path',{d:secteur(c.R,a,b),fill:bas?c.cr:cendre?'#3B3A3A':c.pa,transform:'translate(0 '+y+')'},g);
    el('path',{d:arc(c.R-3,a,b),fill:'none',stroke:c.cr,'stroke-width':7,transform:'translate(0 '+y+')'},g)}
  // veines ou trous visibles sur la tranche qui fait face
  [[a,1],[b,-1]].forEach(function(f){var an=((f[0]%360)+360)%360;if((f[1]>0&&an>90&&an<270)||(f[1]<0&&(an<90||an>270)))return;if(Math.abs(Math.cos(an*Math.PI/180))<.12)return;
    if(c.k==='fourme'||c.k==='tomme'||c.k==='nectaire')bleus.slice(0,c.k==='fourme'?34:12).forEach(function(q){var r=c.R*(.1+q[0]*.78),y=9+q[1]*(c.h-22),p=pt(r,f[0]).split(' ');
      el('ellipse',{cx:p[0],cy:+p[1]+y,rx:(c.k==='fourme'?6:4)*Math.abs(Math.cos(an*Math.PI/180))+1,ry:c.k==='fourme'?4:3,fill:c.k==='fourme'?'#5F86A6':'#E9C46A'},g)})});
}
var eur=function(x){return x.toFixed(2).replace('.',',')+' €'};
function grammes(){return Math.round(D[i].p*1000*ang/360)}
function dessine(){
  var c=D[i],b=A0+ang,mil=(A0+b)/2*Math.PI/180,e=ang>150?40:66;
  $('p-part').setAttribute('d',secteur(c.R,A0,b));$('p-reste').setAttribute('d',secteur(c.R,b,A0+360));
  flanc($('g-reste').querySelector('.flanc'),c,b,A0+360);flanc($('g-part').querySelector('.flanc'),c,A0,b);
  $('g-part').setAttribute('transform','translate('+(e*Math.cos(mil)).toFixed(1)+' '+(e*Math.sin(mil)).toFixed(1)+')');
  document.querySelectorAll('.dessus').forEach(function(u){u.setAttribute('href','#t-'+c.k)});
  var br=b*Math.PI/180,de=c.h*Math.abs(Math.cos(br))+26;$('couteau').setAttribute('transform','translate('+(e*Math.cos(mil)-de*Math.sin(br)).toFixed(1)+' '+(e*Math.sin(mil)+de*Math.cos(br)).toFixed(1)+') rotate('+b+') translate('+((c.R-250)*.9+14)+' 0) scale(.88)');
  var g=grammes(),n=Math.max(1,Math.round(g/50));
  $('poids').textContent=g>=1000?(g/1000).toFixed(2).replace('.',',')+' kg':g+' g';$('prix').textContent=eur(g*c.pr/1000);
  $('gens').textContent='Pour '+n+(n>1?' personnes':' personne')+' en fin de repas';$('kilo').textContent=c.pr+' € le kilo';$('mot').textContent=c.m;$('angle').value=ang;$('angle').setAttribute('aria-valuetext',g+' grammes');
}
function vise(e){var m=svg.getScreenCTM().inverse(),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m),a=Math.atan2(p.y-330,p.x-330)*180/Math.PI-A0;a=(a+360)%360;ang=a>270?8:Math.max(8,Math.min(180,Math.round(a)));dessine()}
var tient=false;
svg.addEventListener('pointerdown',function(e){tient=true;svg.setPointerCapture(e.pointerId);vise(e)});
svg.addEventListener('pointermove',function(e){if(tient)vise(e)});
['pointerup','pointercancel'].forEach(function(n){svg.addEventListener(n,function(){tient=false})});
$('angle').addEventListener('input',function(){ang=+this.value;dessine()});
$('choix').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;i=+b.dataset.f;ang={brie:40,nectaire:60,morbier:18,reblochon:180,fourme:45,tomme:62}[D[i].k];document.querySelectorAll('#choix button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});dessine()});
$('ajoute').addEventListener('click',function(){achats.push({n:D[i].n,g:grammes(),e:grammes()*D[i].pr/1000});papier();var b=this;b.textContent='C’est emballé';setTimeout(function(){b.textContent='Mettre dans le papier'},1400)});
function papier(){
  var u=$('achats'),t=0;u.textContent='';
  if(!achats.length){u.innerHTML='<li class="vide">Rien encore. Coupez une première part plus haut.</li>';return}
  achats.forEach(function(a,k){t+=a.e;var li=document.createElement('li'),s=document.createElement('span'),p=document.createElement('b'),x=document.createElement('button');s.textContent=a.n+', '+a.g+' g';p.textContent=eur(a.e);x.type='button';x.textContent='Retirer';x.setAttribute('aria-label','Retirer '+a.n);x.onclick=function(){achats.splice(k,1);papier()};li.append(s,p,x);u.append(li)});
  var li=document.createElement('li');li.className='somme';li.innerHTML='<span>Total</span><span>'+eur(t)+'</span>';u.append(li);
}
dessine();
})();
