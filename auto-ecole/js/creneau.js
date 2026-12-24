/* Le créneau : modèle simple de voiture (deux essieux), unités en pixels du monde. */
(function(){
var c=document.getElementById('rue'),x=c.getContext('2d'),msg=document.getElementById('message'),vol=document.getElementById('volant'),roue=document.getElementById('roue');
var LC=96,LA=44,E=58,PA=18,PLACE=160,TROT=32,calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
var v,pied=0,gagne,touche,depart,coups,sens,auto=null,boucle=0,avant=0,ech=1,ox=0,oy=0,L=0,H=0,flash=0;
var AU=[{x:-96,c:'#D9201C'},{x:-206,c:'#fff'},{x:PLACE,c:'#0A4DA8'},{x:PLACE+112,c:'#B9BEC8'},{x:PLACE+226,c:'#1B7A33'},{x:-320,c:'#8A5BC2'},{x:PLACE+338,c:'#D9201C'},{x:-430,c:'#0A4DA8'},{x:PLACE+450,c:'#fff'}];
function dit(t){if(msg.textContent!==t)msg.textContent=t}
function zero(){v={x:PLACE+76,y:-62,t:0,d:0};pied=0;gagne=touche=false;depart=0;coups=0;sens=0;auto=null;vol.value=0;tourne()}
function tourne(){v.d=+vol.value*Math.PI/180;roue.setAttribute('transform','rotate('+vol.value*7+')')}
function coins(q,m){var a=Math.cos(q.t),b=Math.sin(q.t);return[[-PA-m,-LA/2-m],[LC-PA+m,-LA/2-m],[LC-PA+m,LA/2+m],[-PA-m,LA/2+m]].map(function(p){return[q.x+a*p[0]-b*p[1],q.y+b*p[0]+a*p[1]]})}
function boite(a){return[[a.x,-LA/2],[a.x+LC,-LA/2],[a.x+LC,LA/2],[a.x,LA/2]]}
function chocs(A,B){var P=[A,B],i,j,k;for(j=0;j<2;j++)for(i=0;i<4;i++){var p=P[j][i],q=P[j][(i+1)%4],nx=p[1]-q[1],ny=q[0]-p[0],mn=[1e9,1e9],mx=[-1e9,-1e9];for(k=0;k<2;k++)P[k].forEach(function(s){var u=s[0]*nx+s[1]*ny;mn[k]=Math.min(mn[k],u);mx[k]=Math.max(mx[k],u)});if(mx[0]<=mn[1]||mx[1]<=mn[0])return false}return true}
function bouge(ds){
  var n={x:v.x+ds*Math.cos(v.t),y:v.y+ds*Math.sin(v.t),t:v.t+ds/E*Math.tan(v.d),d:v.d},p=coins(n,-1);
  if(AU.some(function(a){return chocs(p,boite(a))})){touche=true;pied=0;dit('Touché ! Repartez dans l’autre sens, ou recommencez.');return false}
  if(p.some(function(s){return s[1]>TROT+3})){touche=true;pied=0;dit('Vous montez sur le trottoir. Avancez un peu.');return false}
  if(p.some(function(s){return s[1]<-176||s[0]<ox*-1/ech-40&&ds<0||s[0]>(L-ox)/ech+30&&ds>0})){pied=0;return false}
  touche=false;v=n;return true;
}
function gare(){var p=coins(v,0);return Math.abs(v.t)<.1&&p.every(function(s){return s[0]>1&&s[0]<PLACE-1&&s[1]>-LA/2-6})}
function pas(t){
  boucle=0;var dt=Math.min(.04,(t-avant)/1000||0);avant=t;flash+=dt;
  if(auto)autopilote(dt);
  else if(pied){if(!depart)depart=t;if(pied!==sens){coups++;sens=pied}bouge(pied*dt*(pied>0?95:72));if(!touche&&!gagne)dit(pied>0?'Marche avant':'Marche arrière')}
  if(!auto&&!pied&&!gagne&&depart&&gare()){gagne=true;dit('Créneau validé en '+Math.round((t-depart)/1000)+' secondes et '+coups+(coups>1?' manœuvres':' manœuvre')+'. Le vrai est plus long, mais c’est le même geste.')}
  dessine();
  if(pied||auto||(gagne&&!calme&&flash<6))file();
}
function file(){if(!boucle){avant=performance.now();boucle=requestAnimationFrame(pas)}}
var R=E/Math.tan(36*Math.PI/180),TH=Math.acos(1-62/(2*R)),DX=2*R*Math.sin(TH),FIN=34;
function autopilote(dt){
  var a=auto;
  if(a.e===0){dit('1. Roues arrière au niveau du pare-chocs de la voiture de devant. Volant à fond à droite.');a.w=Math.min(36,(a.w||0)+dt*36);vol.value=a.w;tourne();if(a.w>=36){a.p=(a.p||0)+dt;if(a.p>.5){a.e=1;a.s=0}}}
  else if(a.e===1){dit('2. On recule doucement, jusqu’à voir l’avant de la voiture de derrière dans le rétro gauche.');var d=Math.min(34*dt,R*TH-a.s);bouge(-d);a.s+=d;if(a.s>=R*TH-.01){a.e=2}}
  else if(a.e===2){dit('3. À l’arrêt, volant à fond à gauche.');a.w-=dt*46;vol.value=Math.max(-36,a.w);tourne();if(a.w<=-36){a.e=3;a.s=0}}
  else if(a.e===3){dit('4. On recule encore, l’avant rentre tout seul.');var g=Math.min(34*dt,R*TH-a.s);bouge(-g);a.s+=g;if(a.s>=R*TH-.01){v.t=0;a.e=4}}
  else{vol.value=0;tourne();auto=null;gagne=true;flash=0;dit('5. Volant droit, frein à main. À vous, cliquez sur Recommencer.')}
}
function rr(a,b,w,h,r){x.beginPath();x.roundRect(a,b,w,h,r)}
function voiture(col,moi){ // origine : milieu arrière gauche -> (0,-LA/2)
  x.fillStyle='#262A33';[[14,-LA/2-3],[14,LA/2-5],[70,-LA/2-3],[70,LA/2-5]].forEach(function(p,i){x.save();x.translate(p[0]+8,p[1]+4);if(moi&&i>1)x.rotate(v.d);rr(-9,-4,18,8,3);x.fill();x.restore()});
  x.fillStyle=col;x.strokeStyle='#262A33';x.lineWidth=3;rr(0,-LA/2,LC,LA,13);x.fill();x.stroke();
  x.fillStyle='#262A33';x.beginPath();x.moveTo(64,-15);x.quadraticCurveTo(74,0,64,15);x.lineTo(54,12);x.lineTo(54,-12);x.fill();
  x.beginPath();x.moveTo(17,-14);x.quadraticCurveTo(11,0,17,14);x.lineTo(25,12);x.lineTo(25,-12);x.fill();
  if(moi){x.fillStyle='#fff';rr(31,-17,16,34,3);x.fill();x.stroke();x.fillStyle='#262A33';x.font='900 9.5px Overpass';x.textAlign='center';x.save();x.translate(39,0);x.rotate(Math.PI/2);x.fillText('ÉCOLE',0,3.5);x.restore()}
  x.fillStyle='#FFF3B8';rr(LC-7,-18,6,9,2);x.fill();rr(LC-7,9,6,9,2);x.fill();
  if(moi){var on=calme||Math.floor(flash*2.4)%2===0;x.fillStyle=on&&!gagne?'#FF7A00':'#7a3b00';[[2,14],[88,17]].forEach(function(p){rr(p[0],p[1],8,6,2);x.fill()})
    if(pied<0||(auto&&(auto.e===1||auto.e===3))){x.fillStyle='#fff';rr(0,-16,5,10,2);x.fill();rr(0,5,5,10,2);x.fill()}}
}
function arbre(a,b,r){x.fillStyle='#5DAE45';x.beginPath();for(var i=0;i<9;i++){var t=i*Math.PI*2/9;x.arc(a+Math.cos(t)*r*.62,b+Math.sin(t)*r*.62,r*.45,0,7)}x.fill();x.fillStyle='#7CC75F';x.beginPath();x.arc(a-r*.15,b-r*.15,r*.5,0,7);x.fill()}
function dessine(){
  var g=-ox/ech-20,d=(L-ox)/ech+20,i;
  x.setTransform(1,0,0,1,0,0);x.scale(c.width/L,c.width/L);x.fillStyle='#8ED16C';x.fillRect(0,0,L,H);x.translate(ox,oy);x.scale(ech,ech);
  x.fillStyle='#4C515C';x.fillRect(g,-176,d-g,176+TROT);x.fillStyle='#D7DADF';x.fillRect(g,TROT,d-g,34);x.fillRect(g,-204,d-g,28);
  x.strokeStyle='#B7BCC5';x.lineWidth=1.5;x.beginPath();for(i=Math.floor(g/34)*34;i<d;i+=34){x.moveTo(i,TROT);x.lineTo(i,TROT+34);x.moveTo(i,-204);x.lineTo(i,-176)}x.stroke();
  x.strokeStyle='#fff';x.lineWidth=5;x.setLineDash([42,34]);x.beginPath();x.moveTo(Math.floor(g/76)*76,-102);x.lineTo(d,-102);x.stroke();x.setLineDash([]);
  x.lineWidth=4;x.beginPath();x.moveTo(-6,-30);x.lineTo(-6,TROT-3);x.moveTo(PLACE+6,-30);x.lineTo(PLACE+6,TROT-3);x.stroke();
  if(!gagne){x.fillStyle='#FFC61A2e';x.fillRect(-4,-30,PLACE+8,TROT+27)}else{x.fillStyle='#1B7A3399';x.fillRect(-4,-30,PLACE+8,TROT+27)}
  for(i=Math.floor(g/150)*150;i<d;i+=150)arbre(i+40,TROT+74,26);
  for(i=Math.floor(g/190)*190;i<d;i+=190)arbre(i+90,-236,24);
  AU.forEach(function(a){x.save();x.translate(a.x,0);voiture(a.c);x.restore()});
  x.save();x.translate(v.x,v.y);x.rotate(v.t);x.translate(-PA,0);voiture('#FFC61A',true);x.restore();
}
function taille(){var r=c.getBoundingClientRect(),q=Math.min(devicePixelRatio||1,2);L=r.width;H=r.height;c.width=L*q;c.height=H*q;
  ech=Math.min(H/300,L/430);var grand=innerWidth>820;ox=grand?Math.max(L*.5,520*1)-0*ech:L/2-(PLACE/2+38)*ech;oy=H-(grand?84:78)*ech;if(grand&&ox+(PLACE+190)*ech>L)ox=L-(PLACE+190)*ech;dessine()}
function appuie(id,s){var b=document.getElementById(id);
  b.addEventListener('pointerdown',function(e){e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('appui');if(gagne)gagne=false;auto=null;pied=s;file()});
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){b.addEventListener(n,function(){b.classList.remove('appui');if(pied===s)pied=0;file()})});
  b.addEventListener('contextmenu',function(e){e.preventDefault()});
  b.addEventListener('keydown',function(e){if((e.key===' '||e.key==='Enter')){e.preventDefault();gagne=false;auto=null;pied=s;file()}});
  b.addEventListener('keyup',function(){pied=0;file()});b.addEventListener('blur',function(){pied=0})}
appuie('avance',1);appuie('recule',-1);
vol.addEventListener('input',function(){auto=null;tourne();file()});
c.tabIndex=0;c.addEventListener('keydown',function(e){var k={ArrowUp:1,ArrowDown:-1}[e.key];if(k){e.preventDefault();gagne=false;auto=null;pied=k;file()}var t={ArrowLeft:-4,ArrowRight:4}[e.key];if(t){e.preventDefault();auto=null;vol.value=+vol.value+t;tourne();file()}});
c.addEventListener('keyup',function(e){if(/Up|Down/.test(e.key)){pied=0;file()}});
document.getElementById('encore').addEventListener('click',function(){zero();dit('Gardez une pédale appuyée. Au clavier : cliquez sur la rue, puis les quatre flèches.');file()});
document.getElementById('montre').addEventListener('click',function(){zero();v.x=FIN+DX;auto={e:0};file()});
addEventListener('resize',taille);zero();taille();if(document.fonts)document.fonts.ready.then(dessine);
window.__creneau=function(){return{v:v,gagne:gagne,auto:!!auto,touche:touche}};
})();
