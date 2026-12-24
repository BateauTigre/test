/* Le bouquet : chaque tige est placée en dôme, toutes se rejoignent au col du vase. */
(function(){
var F=JSON.parse(document.getElementById('fleurs').textContent),D={};F.forEach(function(f){D[f.k]=f});
var MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
var FEU={eucalyptus:1,gypsophile:1,fougere:1};
var tiges=document.getElementById('tiges'),sel=document.getElementById('mois'),bouquet=[],NS='http://www.w3.org/2000/svg';
var eur=function(x){return x.toFixed(2).replace('.',',')+' €'};
var mois=new Date().getMonth()+1;
MOIS.forEach(function(m,i){sel.add(new Option(m.charAt(0).toUpperCase()+m.slice(1),i+1))});sel.value=mois;sel.hidden=false;
function dispo(k){return D[k].m.indexOf(+mois)>-1}
function el(n,a,p){var e=document.createElementNS(NS,n);for(var i in a)e.setAttribute(i,a[i]);if(p)p.appendChild(e);return e}
function place(){
  var fl=bouquet.filter(function(k){return!FEU[k]}),fe=bouquet.filter(function(k){return FEU[k]}),pos=[];
  var R=Math.min(205,46+34*Math.sqrt(fl.length)),cy=560-Math.max(170,R+95);
  fl.forEach(function(k,i){var r=R*Math.sqrt((i+.35)/Math.max(fl.length,1)),a=i*2.39996-1.2;pos.push({k:k,x:350+r*Math.cos(a)*1.02,y:cy+r*Math.sin(a)*.86,s:k==='amaryllis'||k==='tournesol'||k==='pivoine'?150:128,z:1,rot:0})});
  fe.forEach(function(k,i){var n=fe.length,a=-Math.PI/2+(n>1?(i/(n-1)-.5)*2.7:.35),rr=R+34;pos.push({k:k,x:350+rr*Math.cos(a)*1.05,y:cy+20+rr*Math.sin(a)*.95,s:150,z:0,rot:(a+Math.PI/2)*57.3*.8})});
  return pos.sort(function(a,b){return a.z-b.z||a.y-b.y});
}
function dessine(neuf){
  tiges.textContent='';
  var pos=place();
  pos.forEach(function(p){el('path',{d:'M'+p.x+' '+p.y+'Q'+(350+(p.x-350)*.35)+' '+(p.y+(560-p.y)*.55)+' '+(350+(p.x-350)*.22)+' 575',stroke:'#0E4A38','stroke-width':p.z?7:4,fill:'none'},tiges)});
  pos.forEach(function(p,i){
    var g=el('g',{class:'tige',transform:'translate('+p.x+' '+p.y+') rotate('+p.rot+')'},tiges),t=el('title',{},g);t.textContent='Retirer : '+D[p.k].n;
    var h=el('g',{class:'tete-fleur'},g);el('use',{href:'#f-'+p.k,x:-p.s/2,y:-p.s/2,width:p.s,height:p.s},h);
    g.addEventListener('click',function(){bouquet.splice(bouquet.lastIndexOf(p.k),1);dessine()});
    if(neuf===p.k&&h.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){neuf=null;h.animate([{transform:'translateY(-90px) scale(.6)'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,1.5,.5,1)'})}
  });
  compte();
}
function compte(){
  var c={},t=0;bouquet.forEach(function(k){c[k]=(c[k]||0)+1;t+=D[k].p});
  document.getElementById('total').textContent=eur(t);
  document.getElementById('nb').textContent=bouquet.length?bouquet.length+(bouquet.length>1?' tiges':' tige'):'Le vase est vide';
  document.getElementById('bouquet').setAttribute('aria-label','Votre bouquet : '+(Object.keys(c).map(function(k){return c[k]+' '+D[k].n.toLowerCase()}).join(', ')||'vide'));
  document.querySelectorAll('.seau').forEach(function(b){var k=b.dataset.f,n=b.querySelector('.n');b.parentNode.hidden=!dispo(k);
    if(c[k]){if(!n){n=document.createElement('span');n.className='n';b.appendChild(n)}n.textContent=c[k]}else if(n)n.remove()});
  var r=document.getElementById('recap');r.textContent='';
  Object.keys(c).forEach(function(k){var li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('span');a.textContent=c[k]+' × '+D[k].n;b.textContent=eur(c[k]*D[k].p);li.append(a,b);r.append(li)});
  var li=document.createElement('li');li.innerHTML='<b>'+(bouquet.length?'Total':'Le vase est vide, ajoutez des fleurs plus haut')+'</b><b>'+(bouquet.length?eur(t):'')+'</b>';r.append(li);
}
function compose(b){
  var fl=F.filter(function(f){return dispo(f.k)&&!FEU[f.k]}).sort(function(){return Math.random()-.5}).slice(0,4),t=0,i=0;bouquet=[];
  ['eucalyptus','fougere','eucalyptus','gypsophile'].slice(0,b>30?4:3).forEach(function(k){bouquet.push(k);t+=D[k].p});
  while(bouquet.length<30){var f=fl[i++%fl.length];if(t+f.p>b){if(fl.every(function(x){return t+x.p>b}))break;continue}bouquet.push(f.k);t+=f.p}
}
document.getElementById('seaux').addEventListener('click',function(e){var b=e.target.closest('.seau');if(!b)return;if(bouquet.length>=30){document.getElementById('nb').textContent='30 tiges, le vase est plein';return}bouquet.push(b.dataset.f);dessine(b.dataset.f)});
document.querySelectorAll('[data-budget]').forEach(function(b){b.addEventListener('click',function(){compose(+b.dataset.budget);dessine()})});
document.getElementById('vider').addEventListener('click',function(){bouquet=[];dessine()});
sel.addEventListener('change',function(){mois=+sel.value;document.getElementById('mois-nom').textContent=MOIS[mois-1];bouquet=bouquet.filter(dispo);if(!bouquet.length)compose(40);dessine()});
document.getElementById('mois-nom').textContent=MOIS[mois-1];
compose(40);dessine();
})();
