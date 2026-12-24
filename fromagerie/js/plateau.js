/* Le plateau : plus on est nombreux, plus il y a de sortes, et la taille des parts suit les grammes. */
(function(){
var D=JSON.parse(document.getElementById('data').textContent),$=function(i){return document.getElementById(i)},E='#14306B';
var P={3:[[200,250],[480,250],[340,390]],4:[[190,220],[490,220],[215,385],[470,385]],5:[[165,235],[340,170],[515,235],[235,390],[450,390]],6:[[150,240],[330,160],[520,220],[180,395],[355,330],[530,385]],7:[[130,250],[270,150],[430,150],[560,250],[205,385],[350,290],[490,395]]};
var ROT=[-14,18,8,-22,30,-8,12];
function forme(f,k){
  if(f.s==='rond')return'<ellipse cy="12" rx="62" ry="50" fill="'+f.i+'"/><ellipse cy="10" rx="62" ry="50" fill="'+f.c+'" opacity=".75"/><ellipse rx="62" ry="50" fill="'+f.c+'"/><g fill="#fff" opacity=".4"><circle cx="-22" cy="-12" r="9"/><circle cx="18" cy="14" r="12"/><circle cx="26" cy="-20" r="6"/></g>';
  if(f.s==='bloc')return'<path d="M-88 -14L70 -40 92 -4 92 26 -72 54 -88 22Z" fill="'+f.i+'"/><path d="M-88 -14L70 -40 92 -4 -72 24Z" fill="#FFEBAA"/><path d="M-88 -14L-72 24V54L-88 22Z" fill="'+f.c+'"/>';
  var v=f.s==='bleu'?'<g fill="#5F86A6"><ellipse cx="-30" cy="42" rx="9" ry="5"/><ellipse cx="4" cy="34" rx="8" ry="6"/><ellipse cx="36" cy="22" rx="10" ry="5"/><ellipse cx="-52" cy="50" rx="6" ry="5"/><ellipse cx="58" cy="10" rx="6" ry="4"/><ellipse cx="18" cy="42" rx="6" ry="4"/></g>':'';
  return'<path d="M-84 34L-52 -46Q-30 -58 -8 -52L92 -8V18L-84 66Z" fill="'+f.i+'"/><path d="M-84 34L-52 -46Q-30 -58 -8 -52L92 -8Z" fill="'+f.c+'"/><path d="M-84 34V66L-90 58V26L-56 -50Q-52 -54 -48 -54Z" fill="'+f.c+'" style="filter:brightness(.86)"/>'+v;
}
var eur=function(x){return x.toFixed(2).replace('.',',')+' €'};
function maj(){
  var n=+$('gens').value,g=+document.querySelector('[name=mo]:checked').value*n,k=n<=3?3:n<=6?4:n<=12?5:n<=20?6:7;
  $('nb').textContent=n;var part=Math.max(50,Math.round(g/k/10)*10),t=0,u=$('parts'),d='',ech=Math.min(1.3,Math.max(.72,.62+Math.sqrt(part)/42))*(k>5?.92:1);u.textContent='';
  D.slice(0,k).forEach(function(f,i){
    var p=part*f.p/1000;t+=p;var li=document.createElement('li');
    li.innerHTML='<i style="background:'+f.c+'"></i><span>'+f.n+'<small>'+f.f+'</small></span><span>'+(part>=1000?(part/1000).toFixed(2).replace('.',',')+' kg':part+' g')+'</span><b>'+eur(p)+'</b>';u.append(li);
    d+='<g transform="translate('+P[k][i][0]+' '+(P[k][i][1]-6)+') rotate('+ROT[i]+') scale('+ech.toFixed(2)+')"><ellipse cx="4" cy="42" rx="88" ry="34" fill="#00000024"/>'+forme(f)+'</g>'});
  $('parts-dessin').innerHTML=d;
  var tot=part*k;$('poids-total').textContent=(tot>=1000?(tot/1000).toFixed(2).replace('.',',')+' kg':tot+' g')+', soit '+eur(t/n)+' par personne';$('prix-total').textContent=eur(t);
}
$('gens').addEventListener('input',maj);document.querySelectorAll('[name=mo]').forEach(function(r){r.addEventListener('change',maj)});maj();
})();
