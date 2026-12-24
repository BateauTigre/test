// La marée : l'eau de la scène d'accueil, et la vague qui recouvre la page quand on change d'heure.
(function(){
  var R=document.documentElement,calme=matchMedia('(prefers-reduced-motion: reduce)');
  var lire=function(n){return getComputedStyle(R).getPropertyValue(n).trim()};
  var hex=function(c){c=c.replace('#','');return [0,2,4].map(function(i){return parseInt(c.substr(i,2),16)})};
  var mix=function(a,b,t){return 'rgb('+a.map(function(v,i){return Math.round(v+(b[i]-v)*t)})+')'};
  var doux=function(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
  var scene=null;

  /* ---- L'eau devant l'enseigne ---- */
  var pays=document.querySelector('.paysage');
  if(pays){
    var cv=pays.querySelector('.eau'),cx=cv.getContext('2d'),mots=[].slice.call(pays.querySelectorAll('.enseigne span')),bat=pays.querySelector('.bateau');
    var off=document.createElement('canvas'),ox=off.getContext('2d');
    var W=0,H=0,D=1,N=90,ht=new Float32Array(N),vt=new Float32Array(N),base=0,cap=0,lignes=[],col={},niveau=null,cible=0,vis=true,tid=0,tPrec=0,batX=0,batW=0,batBas=0;
    var couleurs=function(){col={eau:lire('--eau'),fond:lire('--eau2'),mot:lire('--mouille'),ecume:lire('--ecume')}};
    var niveauDe=function(s){return s==='soir'?base-cap*(W<900?.40:.46):base-Math.max(3,cap*.03)};
    var mesurer=function(){
      var r=pays.getBoundingClientRect();W=r.width;H=r.height;D=Math.min(devicePixelRatio||1,W<900?1.5:2);
      cv.width=W*D;cv.height=H*D;off.width=W*D;off.height=H*D;
      var st=getComputedStyle(mots[0]),fs=parseFloat(st.fontSize);
      ox.setTransform(D,0,0,D,0,0);ox.font=st.fontWeight+' '+fs+'px "Young Serif"';ox.textBaseline='alphabetic';
      try{ox.letterSpacing=st.letterSpacing}catch(e){}
      lignes=mots.map(function(m){var b=m.getBoundingClientRect(),asc=1.046*fs,cont=1.412*fs;return {t:m.textContent,x:b.left-r.left,y:b.top-r.top+(b.height-cont)/2+asc}});
      base=Math.max.apply(0,lignes.map(function(l){return l.y}));cap=.75*fs;
      ox.clearRect(0,0,W,H);ox.fillStyle=col.mot;lignes.forEach(function(l){ox.fillText(l.t,l.x,l.y)});
      batW=bat.offsetWidth;batX=bat.offsetLeft+batW/2;batBas=bat.offsetTop+bat.offsetHeight*.885;
      cible=niveauDe(R.dataset.service);if(niveau===null)niveau=cible;
      var e=pays.querySelector('.enseigne'),eb=e.getBoundingClientRect();
      e.style.setProperty('--lx',(batX+batW*.075+r.left-eb.left)+'px');
      e.style.setProperty('--ly',(niveauDe('soir')-batW*.62-(eb.top-r.top))+'px');
    };
    var surf=function(x,t){
      var i=x/W*(N-1),a=Math.max(0,Math.min(N-2,Math.floor(i))),u=i-a,amp=R.dataset.service==='soir'?1:.45;
      return niveau+(ht[a]*(1-u)+ht[a+1]*u)+amp*(Math.sin(x*.011+t*.9)*3.2+Math.sin(x*.023-t*1.35)*1.8+Math.sin(x*.047+t*2.1)*.8);
    };
    var dessiner=function(t){
      for(var p=0;p<2;p++){for(var i=0;i<N;i++){var g=ht[Math.max(0,i-1)],d=ht[Math.min(N-1,i+1)];vt[i]+=(g+d-2*ht[i])*.16-ht[i]*.012;vt[i]*=.982}for(i=0;i<N;i++)ht[i]+=vt[i]}
      niveau+=(cible-niveau)*.09;
      cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);
      var trace=function(dy){cx.beginPath();cx.moveTo(-4,H+4);for(var x=-4;x<=W+8;x+=8)cx.lineTo(x,surf(x,t)+dy);cx.lineTo(W+8,H+4);cx.closePath()};
      cx.save();trace(0);cx.clip();
      var y0=niveau-14,G=cx.createLinearGradient(0,niveau,0,Math.max(niveau+60,base));G.addColorStop(0,col.eau);G.addColorStop(1,col.fond);
      cx.fillStyle=G;cx.fillRect(0,y0,W,H-y0);
      // lettres vues à travers l'eau : tranches décalées
      var pas=2;cx.globalAlpha=.95;
      for(var y=Math.max(0,Math.floor(y0));y<base+2;y+=pas){var k=Math.min(1,(y-niveau)/40+.35);cx.drawImage(off,0,y*D,W*D,pas*D,Math.sin(y*.085+t*1.7)*5*k+Math.sin(y*.21-t*2.3)*1.6*k,y,W,pas)}
      // reflets à la surface
      cx.globalAlpha=.55;cx.strokeStyle=col.ecume;cx.lineWidth=1.4;
      for(var q=0;q<4;q++){var yy=niveau+13+q*q*7+q*9;if(yy>H)break;cx.globalAlpha=.42-q*.09;cx.beginPath();for(var s=0;s<W;s+=170){var x1=s+((q*97+t*(9+q*4))%170),l=60-q*9;cx.moveTo(x1,yy+Math.sin(x1*.03+t)*1.6);cx.quadraticCurveTo(x1+l/2,yy-3+Math.sin(x1*.03+t)*1.6,x1+l,yy)}cx.stroke()}
      cx.restore();
      cx.globalAlpha=1;cx.strokeStyle=col.ecume;cx.lineWidth=2.5;cx.beginPath();for(var x=-4;x<=W+8;x+=8){var sy=surf(x,t);x<0?cx.moveTo(x,sy):cx.lineTo(x,sy)}cx.stroke();
      // le bateau : posé sur la vase, ou porté par l'eau
      var sx=surf(batX,t),monte=Math.max(0,batBas-sx-batW*.02),flotte=Math.min(1,monte/(batW*.12)),pente=(surf(batX+batW*.3,t)-surf(batX-batW*.3,t))/(batW*.6);
      bat.style.transform='translateY('+(-monte).toFixed(2)+'px) rotate('+((1-flotte)*-6+flotte*(pente*38+Math.sin(t*.8)*.7)).toFixed(2)+'deg)';
    };
    var image=function(ms){tid=0;if(!vis||document.hidden)return;if(ms-tPrec>28){tPrec=ms;dessiner(ms/1000)}tid=requestAnimationFrame(image)};
    var relancer=function(){if(calme.matches){niveau=cible;dessiner(1);return}if(!tid&&vis&&!document.hidden)tid=requestAnimationFrame(image)};
    var preparer=function(){couleurs();mesurer();relancer()};
    scene={preparer:preparer,
      yEcran:function(s){var r=pays.getBoundingClientRect();return r.top+niveauDe(s)},
      visible:function(){var r=pays.getBoundingClientRect();return r.bottom>40&&r.top<innerHeight},
      poser:function(){niveau=cible},
      secouer:function(x,f){var i=Math.round(x/W*(N-1));for(var k=-3;k<4;k++)if(vt[i+k]!==undefined)vt[i+k]+=f*(1-Math.abs(k)/4)}};
    (document.fonts&&document.fonts.load?document.fonts.load('80px "Young Serif"','Basse Mer'):Promise.resolve()).then(function(){R.classList.add('canvas-ok');preparer();
      new ResizeObserver(function(){if(Math.abs(pays.clientWidth-W)>1||Math.abs(pays.clientHeight-H)>1)preparer()}).observe(pays);
      new IntersectionObserver(function(e){vis=e[0].isIntersecting;relancer()}).observe(pays);
      document.addEventListener('visibilitychange',relancer);
      calme.addEventListener&&calme.addEventListener('change',relancer);
      if(!calme.matches){var dx=null;pays.parentNode.addEventListener('pointermove',function(e){var r=pays.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(Math.abs(y-niveau)<70&&dx!==null)scene.secouer(x,Math.max(-2.2,Math.min(2.2,Math.abs(x-dx)*.09)));dx=x});
        pays.parentNode.addEventListener('pointerdown',function(e){scene.secouer(e.clientX-pays.getBoundingClientRect().left,5)})}
    });
  }

  /* ---- Changer d'heure ---- */
  var boutons=[].slice.call(document.querySelectorAll('.bascule button')),annonce=document.getElementById('annonce'),occupe=false;
  function marquer(){boutons.forEach(function(b){b.setAttribute('aria-pressed',String(b.value===R.dataset.service))});var m=document.querySelector('meta[name=theme-color]');if(m)m.content=lire('--ciel1')}
  function changer(s){R.dataset.service=s;marquer();if(scene)scene.preparer()}
  function dire(s){if(annonce)annonce.textContent=s==='soir'?'Vous voyez le menu du soir.':'Vous voyez le menu du midi.'}
  function propager(s){
    try{var u=new URL(location.href);u.searchParams.set('service',s);history.replaceState(null,'',u)}catch(e){}
  }
  function basculer(s){
    if(occupe||s===R.dataset.service)return;propager(s);
    if(calme.matches){changer(s);dire(s);return}
    occupe=true;
    var c=document.createElement('canvas');c.className='maree';document.body.appendChild(c);
    var w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,1.5),x=c.getContext('2d');c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);
    var A=hex(lire('--eau')),A2=hex(lire('--eau2')),B,B2,ec=lire('--ecume');
    var depart=scene&&scene.visible()?scene.yEcran(R.dataset.service):h+30,arrivee=null,change=false,t0=null,MONTE=560,DESCEND=560;
    var bulles=[];for(var i=0;i<46;i++)bulles.push({x:Math.random()*w,r:1+Math.random()*4.5,o:Math.random()*90+6,p:Math.random()*6});
    var ligne=function(y,amp,t,k){x.beginPath();x.moveTo(-10,h+10);for(var a=-10;a<=w+14;a+=12)x.lineTo(a,y+amp*(Math.sin(a*.008+t*6+k)*.62+Math.sin(a*.019-t*8+k*2)*.3+Math.sin(a*.041+t*11)*.12));x.lineTo(w+14,h+10);x.closePath()};
    var img=function(ms){
      if(t0===null)t0=ms;var e=ms-t0,t=e/1000,y,alpha=1,m=0;
      if(e<MONTE)y=depart+(-60-depart)*doux(e/MONTE);
      else{
        if(!change){change=true;changer(s);if(scene)scene.poser();B=hex(lire('--eau'));B2=hex(lire('--eau2'));ec=lire('--ecume');arrivee=scene&&scene.visible()?scene.yEcran(s):h+60}
        var v=Math.min(1,(e-MONTE)/DESCEND);y=-60+(arrivee+60)*doux(v);m=Math.min(1,v*2);alpha=v>.7?1-(v-.7)/.3:1;
        if(v>=1){c.remove();occupe=false;dire(s);if(scene)for(var z=0;z<5;z++)scene.secouer(w*(.1+.2*z),z%2?6:-6);return}
      }
      x.clearRect(0,0,w,h);var amp=Math.min(30,14+w*.012),k1=m?mix(A,B,m):mix(A,A,0),k2=m?mix(A2,B2,m):mix(A2,A2,0);
      x.fillStyle=k1;x.globalAlpha=.32*alpha;ligne(y-34,amp,t,1.3);x.fill();x.globalAlpha=.55*alpha;ligne(y-15,amp,t,.6);x.fill();
      x.globalAlpha=alpha;var g=x.createLinearGradient(0,y,0,y+h*.9);g.addColorStop(0,k1);g.addColorStop(1,k2);x.fillStyle=g;ligne(y,amp,t,0);x.fill();
      x.strokeStyle=ec;x.lineWidth=3;x.stroke();
      x.fillStyle=ec;bulles.forEach(function(b){x.globalAlpha=alpha*Math.max(0,1-b.o/100);x.beginPath();x.arc(b.x+Math.sin(t*5+b.p)*5,y+b.o+amp*.5,b.r,0,7);x.fill()});
      requestAnimationFrame(img);
    };
    requestAnimationFrame(img);
  }
  boutons.forEach(function(b){b.addEventListener('click',function(){basculer(b.value)})});
  // l'heure choisie suit le visiteur d'une page à l'autre
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var s=new URLSearchParams(location.search).get('service');
    if(!s||!/^[a-z0-9-]+\.html/.test(a.getAttribute('href')))return;
    var u=new URL(a.href);u.searchParams.set('service',s);a.href=u.href;
  },true);
  marquer();
})();
