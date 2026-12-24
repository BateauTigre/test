// La mer. Un seul dessin plein écran : l'objectif est à fleur d'eau, puis il plonge avec la page.
// WebGL2 sans bibliothèque. La ligne d'eau est accrochée au document : elle monte quand on défile.
(function(){
'use strict';
var R=document.documentElement,B=document.body,scene=B.dataset.mer;
if(!scene)return;
var P=new URLSearchParams(location.search),calme=matchMedia('(prefers-reduced-motion: reduce)');
var cv=document.getElementById('mer'),gl=cv&&cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
if(!gl){R.classList.add('sans-gl');return}

/* ------------------------------------------------------------------ shaders */
var COMMUN=`#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes;uniform float uClair,uT,uJour,uCam,uTan,uLigne,uFond,uLampe,uPort,uDec;uniform vec3 uSol,uLampPos;
#define PROCHE 1.15
// jour = 1 à midi, 0 le soir
float lentille(float x){return .030*sin(x*2.3+uT*.85)+.017*sin(x*5.3-uT*1.3+1.)+.006*sin(x*12.7+uT*2.3)+.0025*sin(x*31.-uT*4.1);}
vec3 rayon(vec2 n){return normalize(vec3(n.x*uTan*uRes.x/uRes.y,(n.y-uDec)*uTan,1.));}
// hauteur (en coordonnées écran -1..1) de l'eau sur l'objectif
float ligne(float nx){return uLigne+lentille(nx*uTan*uRes.x/uRes.y*PROCHE)/(PROCHE*uTan);}
vec3 absorb(){return mix(vec3(.24,.085,.092),vec3(.30,.105,.070),1.-uJour);}
float jourSous(float y){return exp(min(y,0.)*.20);}
// couleur de l'eau elle-même, selon la direction du regard et la profondeur
vec3 milieu(vec3 d,float y){
  vec3 haut=mix(vec3(.008,.105,.190),vec3(.050,.385,.315),uJour),bas=mix(vec3(.001,.009,.024),vec3(.000,.034,.043),uJour);
  float k=smoothstep(-.62,.85,d.y);
  vec3 c=mix(bas,haut,k*k*(.55+.45*k));
  float s=max(dot(d,normalize(vec3(uSol.x,max(uSol.y,.25)+.35,uSol.z))),0.);
  c+=mix(vec3(.02,.06,.07),vec3(.20,.46,.30),uJour)*pow(s,5.)*.75;
  float js=jourSous(y);return c*mix(vec3(.05,.11,.20),vec3(1.),smoothstep(.10,1.,js));
}
// lueur d'une lampe à travers l'eau ou l'air, intégrée le long du rayon
float lueur(vec3 ro,vec3 rd,vec3 l,float tmax){vec3 q=ro-l;float b=dot(rd,q),c=dot(q,q),h=inversesqrt(max(c-b*b,.0012));return h*(atan((tmax+b)*h)-atan(b*h));}
vec3 film(vec3 c){c=max(c,0.);c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
var FOND=COMMUN+`
uniform sampler2D uMot,uBruit;uniform vec4 uBoite;uniform vec4 uPose;uniform float uMarge,uIter;uniform vec2 uDoigt;
in vec2 vN;out vec4 O;
vec4 bruit(vec2 p){return texture(uBruit,p);}
float fbm(vec2 p){return bruit(p).r*.52+bruit(p*2.07+.31).r*.26+bruit(p*4.3+.7).r*.14+bruit(p*8.9).r*.08;}
/* houle : ondes pincées, chacune portée par la précédente */
float mer(vec2 p,int n){
  float a=0.,s=0.,w=1.,f=.62,v=1.05;vec2 d;float an=.4;
  for(int i=0;i<n;i++){d=vec2(sin(an),cos(an));float x=dot(d,p)*f+uT*v;float e=exp(sin(x)-1.);p+=d*e*cos(x)*w*-.26;s+=e*w;a+=w;w*=.79;f*=1.205;v*=1.075;an+=1232.399;}
  return s/a;}
#define AMP .46
float H(vec2 p,int n){float r=length(p);return (mer(p*1.7,n)-.36)*AMP*smoothstep(.7,3.4,r)*mix(1.,.72,uJour);}
vec3 Nmer(vec2 p,float t){float e=max(.0035,t*.0016);int n=t<5.?@22:14@:t<14.?@16:10@:@11:7@;float h=H(p,n);vec3 v=vec3(h-H(p+vec2(e,0.),n),e,h-H(p+vec2(0.,e),n));v.xz*=1./(1.+t*.03);return normalize(v);}
float caustiques(vec2 p){
  vec2 q=p*.15;vec4 w=bruit(q*.45+uT*.004),w2=bruit(q*1.7-uT*.006);q+=(w.rb-.5)*.20+(w2.br-.5)*.055;
  float a=bruit(q+vec2(uT*.011,uT*.007)).g,b=bruit(q*1.27+vec2(-uT*.009,uT*.012)+.4).g;
  float m=min(a,b);return m*m*4.2/(1.+m*1.2)+a*b*.5;}
/* ciel */
vec3 ciel(vec3 d,bool net){
  float y=max(d.y,0.),sy=uSol.y;
  float jour=smoothstep(-.10,.34,sy),crep=exp(-pow((sy-.02)/.13,2.));
  vec3 zen=mix(vec3(.004,.030,.062),vec3(.045,.165,.235),jour),hor=mix(vec3(.014,.100,.135),vec3(.36,.56,.55),jour);
  float ouest=pow(max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSol.x,0.,uSol.z+.0001))),0.),3.);
  hor=mix(hor,mix(vec3(.35,.20,.20),vec3(1.35,.56,.20),ouest),crep*.85);zen=mix(zen,vec3(.10,.13,.24),crep*.5);
  zen=mix(zen,vec3(.17,.37,.44),uClair);hor=mix(hor,vec3(.40,.57,.57),uClair);
  vec3 c=mix(hor,zen,1.-exp(-y*3.4));
  c+=(1.-jour)*(1.-crep)*vec3(.10,.115,.080)*exp(-y*13.)*(.35+.65*ouest);
  float s=max(dot(d,uSol),0.);
  vec3 so=mix(vec3(1.5,.55,.16),vec3(1.35,1.18,.80),jour)*smoothstep(-.06,.03,sy);
  c+=so*(pow(s,8.)*.10+pow(s,70.)*.20+pow(s,900.)*1.3+smoothstep(.99955,.9998,s)*18.);
  // nuages
  vec2 p=d.xz/(y+.13);
  float n=fbm(p*.048+vec2(uT*.0007,0.)+(fbm(p*.021+.4)-.5)*.22);
  float cou=smoothstep(.50,.74,n+.05*crep+.02);
  if(net){float n2=fbm((p+normalize(uSol.xz+.001)*.9)*.048+vec2(uT*.0007,0.)+(fbm(p*.021+.4)-.5)*.22);
    float lum=clamp(.62+(n-n2)*5.,0.,1.);
    vec3 cl=mix(vec3(.012,.035,.055),mix(vec3(.20,.31,.34),vec3(.80,.80,.72),lum),jour);
    cl+=crep*mix(vec3(.10,.05,.09),vec3(1.5,.55,.22),lum)*(.4+.6*ouest);cl+=so*pow(s,14.)*.35*lum;
    c=mix(c,cl,cou*.86*smoothstep(0.,.10,y));
    // étoiles
    if(jour<.4){vec2 g=d.xy/(.35+d.z)*62.;vec2 id=floor(g);vec4 r=texelFetch(uBruit,ivec2(mod(id,256.)),0);vec4 r2=texelFetch(uBruit,ivec2(mod(id.yx+vec2(37.,91.),256.)),0);vec2 o=fract(g)-.5-vec2(r.a*7.-floor(r.a*7.)-.5,r2.a-.5)*.8;float e=step(.925,fract(r.a*3.7+r2.a*5.3))*exp(-dot(o,o)*260.)*(.12+.88*pow(fract(r.a*37.),3.));c+=vec3(.85,.95,1.)*e*(1.-jour/.4)*(1.-cou)*smoothstep(.02,.25,y)*1.4;}
  }else c=mix(c,mix(vec3(.02,.045,.065),vec3(.50,.60,.58),jour)+crep*vec3(.7,.25,.1),cou*.6*smoothstep(0.,.10,y));
  return c;}
/* le mot : uBoite = centre x,y,z + demi-largeur ; uPose = demi-hauteur, demi-épaisseur, cos, sin */
vec3 local(vec3 p){p-=uBoite.xyz;return vec3(p.x*uPose.z-p.z*uPose.w,p.y,p.x*uPose.w+p.z*uPose.z);}
vec3 localD(vec3 d){return vec3(d.x*uPose.z-d.z*uPose.w,d.y,d.x*uPose.w+d.z*uPose.z);}
vec3 monde(vec3 d){return vec3(d.x*uPose.z+d.z*uPose.w,d.y,-d.x*uPose.w+d.z*uPose.z);}
float mot2(vec2 q){vec2 u=vec2(q.x/uBoite.w,-q.y/uPose.x)*.5+.5;if(abs(u.x-.5)>.5||abs(u.y-.5)>.5)return uMarge;return (texture(uMot,u).r*2.-1.)*uMarge;}
float mot3(vec3 q){float d=mot2(q.xy)+.010*0.;vec2 w=vec2(d,abs(q.z)-uPose.y);float b=.014;w+=b;return min(max(w.x,w.y),0.)+length(max(w,0.))-b;}
float touche(vec3 ro,vec3 rd,int n,out vec3 q){
  vec3 o=local(ro),d=localD(rd),b=vec3(uBoite.w,uPose.x,uPose.y+.02),i=1./(abs(d)+1e-6)*sign(d+1e-9),a=-i*o,k=abs(i)*b,t1=a-k,t2=a+k;
  float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);q=vec3(0.);if(tn>tf||tf<0.)return -1.;
  float t=max(tn,0.);for(int j=0;j<n;j++){q=o+d*t;float h=mot3(q);if(h<.0025)return t;t+=max(h*.72,.002);if(t>tf)return -1.;}return t<tf&&mot3(q)<.03?t:-1.;}
vec3 lampe(vec3 p,vec3 n){vec3 l=uLampPos-p;float r2=dot(l,l);return vec3(1.,.50,.17)*uLampe*max(dot(n,l)/sqrt(r2)*.85+.15,0.)*2.6/(r2+.35);}
/* matière des lettres : peinture de balise, mouillée et mangée d'algues vers le bas */
vec3 lettre(vec3 ro,vec3 rd,float t,vec3 q,bool sous){
  vec3 p=ro+rd*t;vec2 e=vec2(.012,0.);
  vec3 n=normalize(vec3(mot3(q+e.xyy)-mot3(q-e.xyy),mot3(q+e.yxy)-mot3(q-e.yxy),mot3(q+e.yyx)-mot3(q-e.yyx)));
  vec2 tx=abs(n.z)>.6?q.xy:abs(n.x)>.6?q.zy+3.:q.xz+7.;
  float g=fbm(tx*.23),g2=fbm(tx*.9+.3),coul=fbm(vec2(tx.x*1.3,tx.y*.10));
  n=normalize(n+vec3(bruit(tx*.55).r-.5,bruit(tx*.55+.5).r-.5,0.)*.16);n=monde(n);
  vec3 c=mix(vec3(.80,.43,.020),vec3(.94,.60,.055),g);
  c*=.80+.35*g2;
  c=mix(c,vec3(.50,.20,.045),smoothstep(.60,.75,coul)*.55*smoothstep(.0,.6,g2));           // coulures de rouille
  float mar=p.y+(g-.5)*.34+(g2-.5)*.16;
  c=mix(c,c*vec3(.50,.52,.44),smoothstep(.30,.10,mar));                                  // zone mouillée
  c=mix(c,vec3(.045,.105,.035)*(.5+g2*1.3),smoothstep(.07,-.10,mar)*(sous?.10+.42*smoothstep(.42,.68,g):.75));        // algues
  float bal=smoothstep(.62,.74,bruit(tx*2.3).r*bruit(tx*5.1+.2).b*1.9)*smoothstep(.16,.02,mar)*smoothstep(-.55,-.1,mar);c=mix(c,vec3(.62,.62,.52)*(.5+g2),bal*.7);
  float jour=smoothstep(-.10,.34,uSol.y),crep=exp(-pow((uSol.y-.02)/.13,2.));
  vec3 so=mix(vec3(1.5,.55,.16),vec3(1.45,1.28,1.0),jour)*smoothstep(-.06,.03,uSol.y);
  // le soleil est devant nous : un contre-jour, et une clé latérale pour le relief
  vec3 cle=normalize(vec3(-.62,.62,-.50));
  float ao=mix(.62,1.,smoothstep(-.05,.5,p.y));
  vec3 l=so*max(dot(n,uSol),0.)*1.5+mix(vec3(.05,.10,.16),vec3(.92,.90,.82),jour)*max(dot(n,cle),0.)*mix(1.,1.,jour)+mix(vec3(.018,.045,.075),vec3(.30,.40,.42),jour)*(.6+.4*n.y)*ao+crep*vec3(.5,.22,.12);
  if(sous){float cz=caustiques(vec2(p.x+p.z*.4,p.z-p.y*.8+p.x*.2)*1.5);
    l=mix(vec3(.05,.13,.17),vec3(.42,.70,.60),jour)*(.55+.45*n.y+.25*max(dot(n,cle),0.))+mix(vec3(.04,.11,.13),vec3(1.0,1.22,.95),jour)*cz*(.35+.65*max(n.y,0.)+.35*max(-n.z,0.));l*=jourSous(p.y);}
  l+=lampe(p,n)*(sous?1.5:1.);
  c*=l;
  vec3 h=normalize(cle-rd);float mouil=smoothstep(.5,.0,mar);
  if(!sous){c+=mix(.05,.30,mouil)*pow(max(dot(n,h),0.),mix(24.,90.,mouil))*mix(vec3(.10,.16,.2),vec3(1.),jour);
    vec3 rf=reflect(rd,n);c+=ciel(rf,false)*(.02+.22*mouil)*pow(1.-max(dot(n,-rd),0.),3.);
    vec3 hl=normalize(normalize(uLampPos-p)-rd);c+=vec3(1.,.55,.2)*uLampe*pow(max(dot(n,hl),0.),40.)*.5/(1.+dot(uLampPos-p,uLampPos-p));}
  return c;}
/* la lampe : une lanterne de pont au bout de son bout */
float sLampe(vec3 p){p.xz=p.xz+0.;float r=length(p.xz);float verre=max(r-.105+.02*p.y,abs(p.y)-.13);float chap=max(r-.15+(p.y-.13)*.75,abs(p.y-.19)-.07);float pied=max(r-.135,abs(p.y+.165)-.035);
  float a=atan(p.z,p.x);float k=6.2832/6.;a=mod(a+k*.5,k)-k*.5;vec3 c=vec3(r*cos(a)-.135,p.y,r*sin(a));float cage=max(length(c.xz)-.009,abs(p.y)-.15);float an=length(vec2(length(p.xy-vec2(0.,.31))-.055,p.z))-.012;return min(min(min(verre,chap),min(pied,cage)),an);}
bool dessLampe(vec3 ro,vec3 rd,float tmax,out vec3 c,out float t){
  c=vec3(0.);vec3 o=ro-uLampPos;float b=dot(o,rd);float d2=dot(o,o)-b*b;t=0.;
  // le bout, au-dessus
  float k=dot(rd.xz,rd.xz);t=max(-dot(o.xz,rd.xz)/k,0.);vec3 q=o+rd*t;float w=.0065+t*.0004;
  if(length(q.xz)<w&&q.y>.35&&t<tmax){c=vec3(.03,.025,.02)+vec3(1.,.5,.18)*uLampe*.35/(1.+q.y*q.y*9.);return true;}
  if(d2>.18)return false;t=max(-b-.45,0.);
  for(int i=0;i<44;i++){q=o+rd*t;float h=sLampe(q);if(h<.0015){if(t>tmax)return false;
      float r=length(q.xz);vec2 e=vec2(.002,0.);vec3 n=normalize(vec3(sLampe(q+e.xyy)-sLampe(q-e.xyy),sLampe(q+e.yxy)-sLampe(q-e.yxy),sLampe(q+e.yyx)-sLampe(q-e.yyx)));
      bool v=r<.112&&abs(q.y)<.128;
      if(v){float f=max(dot(n,-rd),0.);c=vec3(.05,.07,.07)+vec3(4.6,2.05,.62)*uLampe*(.35+.9*f*f)*(1.-abs(q.y)*2.6);}
      else c=vec3(.10,.075,.045)*(.35+max(dot(n,normalize(vec3(-.5,.7,-.5))),0.)*(.5+uJour))+vec3(1.,.5,.18)*uLampe*(r<.14?.5:.12)*(1.-.5*n.y)*.4;
      return true;}t+=h*.85;if(t>-b+.45)break;}
  return false;}
vec3 surface(vec3 ro,vec3 rd,float t){
  vec3 p=ro+rd*t,n=Nmer(p.xz,t);
  float jour=smoothstep(-.10,.34,uSol.y),crep=exp(-pow((uSol.y-.02)/.13,2.));
  if(dot(n,rd)>-.02)n=normalize(n-rd*(dot(n,rd)+.02));
  float f=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);f=min(f,mix(.62,.50,smoothstep(3.,30.,t)));
  vec3 r=reflect(rd,n);r.y=abs(r.y);vec3 cr=ciel(r,false),q;
  if(uBoite.w>0.&&t<uBoite.z+uBoite.w){float tm=touche(p+n*.02,r,14,q);if(tm>0.)cr=lettre(p,r,tm,q,false);}
  cr+=vec3(1.,.50,.17)*uLampe*lueur(p,r,uLampPos,30.)*.05;
  { // reflet franc de la flamme, étiré par les vagues
    vec3 l=uLampPos-p;float dl=length(l);float s=max(dot(r,l/dl),0.);cr+=vec3(1.,.52,.19)*uLampe*(pow(s,420.)*13.+pow(s,50.)*.8);}
  vec3 so=mix(vec3(1.7,.62,.18),vec3(1.5,1.32,.95),jour)*smoothstep(-.06,.03,uSol.y);
  cr+=so*(pow(max(dot(r,uSol),0.),260.)*9.+pow(max(dot(r,uSol),0.),24.)*.20);
  // le corps de l'eau
  vec3 d=refract(rd,n,.752);float h=p.y/AMP;
  vec3 eau=mix(vec3(.003,.022,.034),vec3(.010,.150,.135),jour);
  eau+=mix(vec3(.003,.03,.035),vec3(.05,.40,.27),jour)*smoothstep(-.3,.55,h)*(.35+.9*pow(max(dot(rd,vec3(uSol.x,0.,uSol.z)),0.),3.));
  eau+=crep*vec3(.10,.035,.02);eau+=lampe(p-vec3(0.,.3,0.),vec3(0.,1.,0.))*vec3(.10,.17,.12);
  if(uBoite.w>0.&&t<uBoite.z+uBoite.w){float tm=touche(p,d,16,q);if(tm>0.){vec3 a=exp(-tm*absorb()*4.5);eau=mix(eau,lettre(p,d,tm,q,true)*1.3,a*.9);}}
  vec3 c=mix(eau,cr,f);
  // écume : crêtes, et tour des lettres
  float ec=0.;vec2 u=p.xz*.55;float dent=bruit(u+vec2(uT*.01,0.)).g*.62+bruit(u*2.9-uT*.013).g*.38,fi=bruit(p.xz*2.7).r;
  if(uBoite.w>0.){vec3 lq=local(vec3(p.x,.0,p.z));float dm=length(max(vec2(mot2(lq.xy),abs(lq.z)-uPose.y),0.));
    float on=.5+.5*sin(dm*34.-uT*2.6+fi*5.);ec+=smoothstep(.16,.0,dm+(fi-.5)*.10)*(.55+.45*dent)+smoothstep(.62,.08,dm)*on*dent*.42;}
  ec+=smoothstep(.38,.95,h+dent*.42-.12)*smoothstep(.34,.72,dent)*.8;
  ec*=smoothstep(.25,.62,dent+.18)*(1.-smoothstep(6.,26.,t)*.8);
  c=mix(c,(mix(vec3(.055,.10,.13),vec3(.93,.98,.95),jour)+crep*vec3(.5,.24,.14)+lampe(p,vec3(0.,1.,0.))*.9),clamp(ec,0.,.92));
  // brume d'horizon
  c=mix(c,ciel(normalize(vec3(rd.x,.012,rd.z)),false),1.-exp(-t*t*.00028));
  return c;}
vec3 dessus(vec3 ro,vec3 rd){
  float t=-1.,tm=1e4;vec3 q,c;
  if(rd.y<.10){ // marche jusqu'à la houle
    float a=0.;for(int i=0;i<@56:42@;i++){vec3 p=ro+rd*a;float h=p.y-H(p.xz,a<4.?@11:8@:@8:6@);if(h<.0012*(1.+a*(rd.y>0.?.1:1.))){t=max(a,.001);break;}if(rd.y>.004&&a>16.)break;a+=max(h*.72,.0022*(1.+a*2.5));if(a>90.)break;}
    if(t<0.&&rd.y<-.0005)t=-ro.y/rd.y>0.?min(-ro.y/rd.y,900.):900.;}
  if(uBoite.w>0.)tm=touche(ro,rd,46,q);
  if(tm>0.&&tm<1e3&&(t<0.||tm<t))c=lettre(ro,rd,tm,q,false),t=tm;
  else if(t>0.)c=surface(ro,rd,t);else c=ciel(rd,true);
  float fin=t>0.?t:60.;vec3 l;float tl;if(uLampe>.001){if(dessLampe(ro,rd,fin,l,tl)){c=l;fin=tl;}
    c+=vec3(1.,.47,.15)*uLampe*(lueur(ro,rd,uLampPos,fin)*.016);}
  return c;}
float sol(vec2 p){float r=bruit(p*.031).r;float q=bruit(p*.07+.3).b;return -uFond+(r-.5)*1.3+(q-.5)*.30+sin(p.y*6.4+sin(p.x*.8+q*5.)*1.6+r*16.)*.022*smoothstep(.25,.6,q);}
vec3 dessous(vec3 ro,vec3 rd){
  vec3 k=absorb(),c=milieu(rd,ro.y),q;float t=60.;bool plein=false;vec3 m=c;
  if(rd.y>.004){ // la surface vue d'en bas
    float ts=(.02-ro.y)/rd.y;if(ts<60.){vec3 p=ro+rd*max(ts,0.);float e=max(.012,ts*.006);vec2 b=p.xz;int n=ts<4.?@15:10@:@10:7@;float h=mer(b*1.7,n);vec3 no=normalize(vec3((mer(b*1.7+vec2(e*1.7,0.),n)-h)*AMP,e*1.35,(mer(b*1.7+vec2(0.,e*1.7),n)-h)*AMP));no.y=-no.y;
      vec3 rr=refract(rd,normalize(vec3(no.x,no.y,no.z)),1.333);vec3 s;
      float co=dot(rd,no),fen=smoothstep(0.,.42,1.-1.777*(1.-co*co))*.62;vec3 re=milieu(reflect(rd,no),ro.y)*1.05;if(dot(rr,rr)<.01)s=re;else{s=ciel(rr,false)*mix(vec3(.75,.95,1.),vec3(.80,1.05,.92),uJour);float g=max(dot(rr,uSol),0.);s+=mix(vec3(1.2,.5,.2),vec3(2.4,2.3,1.6),uJour)*(pow(g,40.)*2.+pow(g,6.)*.35)*smoothstep(-.06,.03,uSol.y);
        vec3 l=uLampPos-p;s+=vec3(1.,.5,.18)*uLampe*pow(max(dot(rr,normalize(l)),0.),30.)*3.*step(0.,uLampPos.y);s=mix(re,s,fen);}
      c=mix(m,s,exp(-ts*k*.85));t=ts;}}
  else{ // le fond
    float a=(ro.y+uFond-1.1)/max(-rd.y,.001);a=max(a,0.);if(a<46.){for(int i=0;i<26;i++){vec3 p=ro+rd*a;float h=p.y-sol(p.xz);if(h<.004*(1.+a))break;a+=h*.7;if(a>46.)break;}
      if(a<46.){vec3 p=ro+rd*a;float e=.012+a*.003;float h=sol(p.xz);vec3 n=normalize(vec3(h-sol(p.xz+vec2(e,0.)),e,h-sol(p.xz+vec2(0.,e))));
        vec3 s=mix(vec3(.15,.16,.14),vec3(.33,.32,.26),fbm(p.xz*.32))*(.8+.4*bruit(p.xz*3.1).r);
        s*=.86+.28*bruit(p.xz*7.3).a;
        vec3 li=milieu(vec3(0.,1.,0.),p.y)*1.1+mix(vec3(.02,.06,.08),vec3(.7,1.,.8),uJour)*caustiques(p.xz*1.1)*jourSous(p.y)*1.7*max(n.y,0.);
        s=s*(li+lampe(p,n)*mix(vec3(.95,.86,.98),vec3(.85,1.,1.25),uJour)*1.35);c=mix(m,s,exp(-a*k*.8));t=a;}}}
  if(uBoite.w>0.){float tm=touche(ro,rd,46,q);if(tm>0.&&tm<t){c=mix(m,lettre(ro,rd,tm,q,true),exp(-tm*k*.50));t=tm;}}
  // rais de lumière : on compte la lumière que laissent passer les vagues
  float g=0.,pr=jourSous(ro.y);if(pr>.03){vec3 sl=normalize(vec3(uSol.x*.8,max(uSol.y,.5)+.5,uSol.z*.35));float tm=min(t,15.),dt=tm/@16.:9.@,a=dt*(.82+.18*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
    for(int i=0;i<@16:9@;i++){vec3 p=ro+rd*a;vec2 x=(p-sl*(p.y/sl.y)).xz;float w=bruit(x*.085+vec2(uT*.0035,uT*.002)).g*bruit(x*.031-uT*.002).r;g+=w*w*exp(-a*.13)*exp(min(p.y,0.)*.22);a+=dt;}
    g*=dt;c+=mix(vec3(.05,.13,.16),vec3(.52,.95,.62),uJour)*g*1.0*(.35+.65*smoothstep(-.5,.5,rd.y));}
  vec3 l;float tl;if(uLampe>.001){if(dessLampe(ro,rd,t,l,tl)){c=mix(m,l,exp(-tl*k*.35));t=tl;}
    float g2=lueur(ro,rd,uLampPos,t);c+=vec3(1.,.42,.12)*uLampe*(uLampPos.y>0.?g2*.008:g2*.010+min(g2*g2*.0021,1.2));}
  return c;}
void main(){
  vec3 ro=vec3(0.,uCam,0.),rd=rayon(vN),c;
  float li=ligne(vN.x),d=vN.y-li;
  if(d>0.)c=dessus(ro+rd*PROCHE/rd.z*1.,rd);
  else{vec2 v=vN;v+=vec2(lentille(vN.y*3.+vN.x),lentille(vN.x*4.+2.))*.25*smoothstep(0.,-.25,d);v.y=li+(v.y-li)*.97;rd=rayon(v*vec2(.965,1.));vec3 o=ro+rd*PROCHE/rd.z;o.y=min(o.y,-.012);c=dessous(o,rd);}
  O=vec4(film(c),1.);}
`;
var ECRAN=COMMUN+`
uniform sampler2D uImg;uniform vec2 uPas;in vec2 vN;out vec4 O;
float al(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  vec2 u=vN*.5+.5;float li=ligne(vN.x),d=(vN.y-li)*uRes.y*.5/uPort;
  // le ménisque : une loupe mince le long de la ligne d'eau
  float m=exp(-d*d/110.);vec2 v=u;v.y+=(d>0.?-1.:1.)*m*.022;
  // jamais de mélange entre l'air et l'eau : on reste de son côté
  float lu=(li*.5+.5);if(d>0.)v.y=max(v.y,lu+uPas.y*1.6);else v.y=min(v.y,lu-uPas.y*1.6);
  vec3 c=texture(uImg,v).rgb;
  c=mix(vec3(dot(c,vec3(.25,.6,.15))),c,1.16);c=mix(c,c*c*(3.-2.*c),.28);vec3 b=textureLod(uImg,v,4.).rgb*.55+textureLod(uImg,v,6.).rgb*.45;c+=max(b-.42,0.)*mix(.55,.40,uJour);
  float j=mix(.45,1.,uJour);
  c=mix(c,c*vec3(.42,.60,.60),exp(-pow((d+5.)/5.5,2.))*.75);
  c+=vec3(.86,1.,.95)*exp(-pow((d-.4)/1.25,2.))*.62*j+vec3(.6,.9,.85)*exp(-pow((d-6.)/3.6,2.))*.16*j;
  c+=vec3(1.,.5,.2)*uLampe*(1.-uJour)*exp(-pow((d-.4)/1.4,2.))*.35*exp(-vN.x*vN.x*3.);
  float vi=dot(vN*vec2(.62,.70),vN*vec2(.62,.70));c*=1.-.26*vi;
  c+=(al(gl_FragCoord.xy+fract(uT)*61.)-.5)*.022;
  O=vec4(c,1.);}
`;
var PLEIN=`#version 300 es
out vec2 vN;void main(){vN=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(vN,0.,1.);}`;

function prog(v,f){var p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(s){var h=gl.createShader(s[0]);gl.shaderSource(h,s[1]);gl.compileShader(h);gl.attachShader(p,h);p['s'+s[0]]=h});gl.linkProgram(p);return p}
function pret(p){if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error('mer',gl.getProgramInfoLog(p),gl.getShaderInfoLog(p['s'+gl.VERTEX_SHADER]),gl.getShaderInfoLog(p['s'+gl.FRAGMENT_SHADER]));return false}
  p.u={};for(var i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){var a=gl.getActiveUniform(p,i);p.u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}return true}

/* texture de bruit, faite ici : r,b = nuages, g = filets de caustique, a = grain */
function bruitTex(){
  var N=256,o=new Uint8Array(N*N*4),g=7,al=function(){g=(g*1664525+1013904223)>>>0;return g/4294967296};
  function val(per){var G=new Float32Array(per*per);for(var i=0;i<G.length;i++)G[i]=al();return function(x,y){x=x/N*per;y=y/N*per;var a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);var A=G[b%per*per+a%per],Bb=G[b%per*per+(a+1)%per],C=G[(b+1)%per*per+a%per],D=G[(b+1)%per*per+(a+1)%per];return (A+(Bb-A)*u)*(1-v)+(C+(D-C)*u)*v}}
  function f(){var o=[val(8),val(16),val(32),val(64)];return function(x,y){return o[0](x,y)*.5+o[1](x,y)*.27+o[2](x,y)*.15+o[3](x,y)*.08}}
  var a=f(),b=f(),C=11,pts=[];for(var i=0;i<C*C;i++)pts.push([al(),al()]);
  for(var y=0,k=0;y<N;y++)for(var x=0;x<N;x++,k+=4){
    var wa=a(x,y),wb=b(x,y),px=x/N*C+(wa-.5)*2.6+C,py=y/N*C+(wb-.5)*2.6+C,cx=Math.floor(px),cy=Math.floor(py),d1=9,d2=9;
    for(var j=-1;j<2;j++)for(i=-1;i<2;i++){var q=pts[((cy+j+C*2)%C)*C+(cx+i+C*2)%C],dx=cx+i+q[0]-px,dy=cy+j+q[1]-py,d=Math.sqrt(dx*dx+dy*dy);if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}
    var na=a(x,y),nb=b(x,y);
    o[k]=Math.max(0,Math.min(255,((na-.5)*1.7+.5)*255));o[k+1]=255*Math.pow(Math.max(0,1-(d2-d1)*1.12),3.);o[k+2]=Math.max(0,Math.min(255,((nb-.5)*1.7+.5)*255));o[k+3]=al()*255}
  var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,o);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t}

/* ------------------------------------------------------------------ poissons, particules, photos */
var V_POISSON=COMMUN+`
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;
out vec3 vP;out vec3 vNo;out vec3 vMon;out vec2 vS;flat out float vG;
void main(){vec3 p=aP;float o=sin(p.x*3.4+uT*(6.+iB.w*3.)+iB.z*6.28)*.085*(1.-smoothstep(-.6,.9,p.x)*.85);p.z+=o;
  float cy=cos(iB.x),sy=sin(iB.x),cp=cos(iB.y),sp=sin(iB.y);p*=iA.w;vec3 q=vec3(p.x*cp-p.y*sp,p.x*sp+p.y*cp,p.z);q=vec3(q.x*cy-q.z*sy,q.y,q.x*sy+q.z*cy);
  vec3 n=vec3(aN.x*cp-aN.y*sp,aN.x*sp+aN.y*cp,aN.z);vNo=vec3(n.x*cy-n.z*sy,n.y,n.x*sy+n.z*cy);
  vP=aP;vMon=iA.xyz+q;vG=iB.w;vec3 v=vMon-vec3(0.,uCam,0.);float as=uRes.x/uRes.y;gl_Position=vec4(v.x/(uTan*as),v.y/uTan+uDec*v.z,(v.z-.3)/40.*v.z,v.z);vS=vec2(0.);}`;
var F_POISSON=COMMUN+`
uniform sampler2D uBruit;in vec3 vP;in vec3 vNo;in vec3 vMon;flat in float vG;out vec4 O;
void main(){vec2 n=gl_FragCoord.xy/(uRes*uPort)*2.-1.;if(n.y>ligne(n.x)-.004)discard;
  vec3 N=normalize(vNo),d=vMon-vec3(0.,uCam,0.);float t=length(d);d/=t;
  float h=clamp(vP.y*5.+.5,0.,1.),q=step(vP.x,-.62);
  vec3 dos=mix(vec3(.018,.075,.085),vec3(.03,.10,.075),vG),fl=vec3(.62,.72,.70),c=mix(fl,dos,smoothstep(.50,.74,h));
  c*=.82+.30*texture(uBruit,vP.xy*vec2(2.6,5.)).g;c=mix(c,vec3(.72,.62,.30),exp(-pow((h-.56)/.045,2.))*.4*(1.-q));
  float oe=length(vec2(vP.x-.60,(vP.y-.022)*1.05));c=mix(c,vec3(.80,.78,.60),smoothstep(.052,.044,oe));c=mix(c,vec3(.005),smoothstep(.031,.024,oe));
  c=mix(c,c*.35,q*.6);
  vec2 k=vMon.xz*.17+vMon.y*.05;float cz=pow(min(texture(uBruit,k+uT*.011).g,texture(uBruit,k*1.3-uT*.012).g),1.6)*3.;
  float js=jourSous(vMon.y);vec3 am=milieu(vec3(0.,.9,.3),vMon.y)*1.5;
  vec3 l=am*(.65+.5*N.y)+mix(vec3(.04,.10,.13),vec3(1.0,1.2,.95),uJour)*js*(cz*max(N.y*.6+.4,0.)+.16);
  vec3 ref=reflect(d,N);float ec=pow(max(dot(ref,normalize(vec3(.3,.8,.15))),0.),5.);
  vec3 q2=uLampPos-vMon;float r2=dot(q2,q2);vec3 la=vec3(1.,.52,.2)*uLampe*(max(dot(N,q2)/sqrt(r2),0.)*.8+.2)*2.2/(r2+.4);
  c=c*(l+la)+(am*1.6+js*uJour*.5)*ec*fl*(1.-smoothstep(.5,.75,h));
  c=mix(milieu(d,uCam),c,exp(-t*absorb()*.95));O=vec4(film(c),1.);}`;
var V_GRAIN=COMMUN+`
uniform float uTaille;out float vA;out float vL;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float i=float(gl_VertexID);vec3 b=vec3(9.,6.,7.),h=vec3(h1(i+.1),h1(i+31.7),h1(i+77.3));
  vec3 p=h*b+vec3(uT*.035*(h.y-.3)+sin(uT*.23+i)*.12,-uT*.028*(.4+h.x)+cos(uT*.31+i*1.7)*.09-uCam*1.,sin(uT*.19+i*.6)*.15);p=mod(p,b);p.xy-=b.xy*.5;p.z+=.45;
  float as=uRes.x/uRes.y;gl_Position=vec4(p.x/(uTan*as),p.y/uTan+uDec*p.z,0.,p.z);
  float g=.35+h1(i+5.)*1.;float flou=abs(p.z-2.6);gl_PointSize=uTaille*(g*2.4+flou*2.)/p.z;vA=.50*exp(-p.z*.24)/(1.+flou*1.3)*smoothstep(.45,1.1,p.z);
  vec3 q=uLampPos-(p+vec3(0.,uCam,0.));vL=uLampe/(.25+dot(q,q));}`;
var F_GRAIN=COMMUN+`in float vA;in float vL;out vec4 O;void main(){vec2 n=gl_FragCoord.xy/(uRes*uPort)*2.-1.;if(n.y>ligne(n.x)-.004)discard;
  float r=length(gl_PointCoord-.5)*2.,a=smoothstep(1.,.25,r)*vA;float js=jourSous(uCam);O=vec4(mix(vec3(.25,.45,.55),vec3(.75,1.,.86),uJour)*a*(.10+js*.9)+vec3(1.,.55,.22)*a*vL*1.3,0.);}`;
var V_PLAN=COMMUN+`
uniform vec4 uRect;uniform vec2 uTourne;out vec2 vU;out vec2 vPx;
void main(){vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1);vU=u;vec2 c=uRect.xy+uRect.zw*.5,p=(u-.5)*uRect.zw*1.;p=vec2(p.x*uTourne.x-p.y*uTourne.y,p.x*uTourne.y+p.y*uTourne.x);p+=c;vPx=p;gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);}`;
var F_PLAN=COMMUN+`
uniform sampler2D uImg,uBruit;uniform float uTexte,uVoile;uniform vec4 uRect;in vec2 vU;in vec2 vPx;out vec4 O;
void main(){vec2 n=gl_FragCoord.xy/(uRes*uPort)*2.-1.;if(n.y>ligne(n.x)-.004)discard;
  vec2 e=vec2(1.6)/uRect.zw,w=vec2(sin(vPx.y*.021+uT*1.1)+.5*sin(vPx.y*.053-uT*1.7),sin(vPx.x*.017+uT*.9))*e*mix(.7,1.8,uTexte);
  vec4 t=texture(uImg,vU+w);if(t.a<.004)discard;vec3 c=t.rgb/t.a;c=c*c;
  vec2 k=vPx*.0016;vec2 g=texture(uBruit,k*.6+uT*.005).rb-.5;k+=g*.10;
  float a=min(texture(uBruit,k+uT*vec2(.010,.006)).g,texture(uBruit,k*1.31+uT*vec2(-.008,.011)+.4).g);a=a*a*4./(1.+a*1.4);
  float js=jourSous(uCam);
  if(uTexte>.5){O=vec4(t.rgb*mix(.86,1.,clamp(a*.9+.25,0.,1.)),t.a);return;}
  { // la photo prend la lumière du haut, et la lampe
    float b=mix(.42,.95,uJour);b*=mix(.42,1.,js);vec3 l=mix(vec3(.62,.86,1.),vec3(.86,1.02,.92),uJour)*b*(.74+.42*(1.-vU.y));l+=mix(vec3(.12,.24,.28),vec3(.85,1.,.78),uJour)*a*(.10+js*.75);
    vec2 lp=vec2((uLampPos.x/uLampPos.z)/(uTan*uRes.x/uRes.y),(uLampPos.y-uCam)/uLampPos.z/uTan+uDec);vec2 dl=(n-lp)*vec2(uRes.x/uRes.y,1.);l+=vec3(1.,.55,.24)*uLampe*.95/(.35+dot(dl,dl)*1.6);
    c*=l;c=mix(c,milieu(vec3(0.,.2,1.),uCam),uVoile);}
  O=vec4(film(c*.92)*t.a,t.a);}`;

function maillage(){ // un corps fuselé et une queue, une fois pour toutes
  var v=[],n=14,m=8,R0=[];for(var i=0;i<=n;i++){var u=i/n,x=.78-u*1.42,h=.155*Math.pow(Math.sin(Math.PI*Math.min(1,Math.pow(u,.62)*.93+.03)),.9)+.012;R0.push([x,h])}
  function P(i,j){var a=j/m*Math.PI*2,r=R0[i];return [r[0],Math.sin(a)*r[1],Math.cos(a)*r[1]*.46, .15*(i<4?1.6:-.4),Math.sin(a)*.75,Math.cos(a)*1.2]}
  for(i=0;i<n;i++)for(var j=0;j<m;j++){var a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);[a,b,c,a,c,d].forEach(function(p){v.push.apply(v,p)})}
  function tri(){for(var k=0;k<3;k++){var p=arguments[k];v.push(p[0],p[1],0,0,.2,1)}}
  tri([-.60,.012],[-.98,.20],[-.80,.0]);tri([-.60,-.012],[-.80,0],[-.98,-.20]);tri([.10,.14],[-.18,.25],[-.24,.10]);tri([.05,-.13],[-.16,-.21],[-.20,-.10]);
  return new Float32Array(v)}

/* ------------------------------------------------------------------ réglages de la scène */
var logiciel=false;try{var di=gl.getExtension('WEBGL_debug_renderer_info');logiciel=/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(di?di.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch(e){}
if(logiciel&&!navigator.webdriver&&!P.has('gl')){R.classList.add('sans-gl');return}
var fige=calme.matches||P.has('fige')||(logiciel&&!P.has('gl'));            // image fixe : on ne redessine que si la page bouge
var W=0,H=0,D=1,ech=1,echMax=1,w=0,h=0,portrait=false,tan=.5,L0=0,Lq=0,dec0=0,decQ=0,bande=0,FOND_Y=14;
var pF,pE,pP,pG,pL,bruitT,motT,ft,fb,vaoF,nTri,nF=0,inst,poissons=[],plans=[],cles=[],quai=null,quaiH=0,tMot=0;
var srv=function(){return R.dataset.service==='soir'?0:1};
var jour=srv(),vJour=jour,anim=null,defil=scrollY,vDefil=defil,temps=P.has('t')?+P.get('t'):14,avant=0,tid=0,vu=true,doigt={x:-9,y:-9,vx:0,f:0,px:0,py:0},soupl={x:0,y:0};
var lisse=function(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},mel=function(a,b,t){return a+(b-a)*t};

function texImage(el,mip){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function surface(){
  w=Math.max(2,Math.round(W*ech));h=Math.max(2,Math.round(H*ech));if(ft)gl.deleteTexture(ft);ft=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,ft);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,ft,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
function haut(el){var y=0;while(el){y+=el.offsetTop;el=el.offsetParent}return y}
function mesurer(){
  W=cv.clientWidth;H=cv.clientHeight;portrait=W<H*.86;D=Math.min(devicePixelRatio||1,fige?2:1.5);cv.width=Math.round(W*D);cv.height=Math.round(H*D);
  tan=(portrait?.27:.83)*H/W;var ou=document.querySelector('.ouverture'),l=ou.querySelector('.ligne-eau');
  L0=haut(l);bande=W*(portrait?.085:.034);var ndc=function(y){return 1-2*y/H};dec0=ndc(L0-bande);
  quai=document.querySelector('.quai');if(quai){Lq=H*(portrait?.77:.64);decQ=ndc(Lq-bande*1.25)}
  cles=[];[].forEach.call(document.querySelectorAll('[data-prof]'),function(e){if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return;cles.push([haut(e)+e.offsetHeight/2-H/2,+e.dataset.prof])});
  cles.unshift([L0+H*.12,0]);if(quai)cles.push([haut(quai),-.6]);cles.sort(function(a,b){return a[0]-b[0]});
  var nb=portrait?.62:1;echMax=fige?(logiciel?.62:1):D>1?1:.9;ech=Math.min(ech||1,echMax);if(!fige&&!mesurer.fait)ech=Math.min(echMax,Math.sqrt((portrait?120000:620000)/(W*H)));mesurer.fait=true;surface();
  plans.forEach(function(p){placer(p)});
}
/* photos détourées et grands mots, posés dans l'eau à la place exacte des éléments de la page */
function placer(p){p.vis=!!p.el.offsetParent;if(!p.vis)return;p.x=0;var e=p.el;while(e){p.x+=e.offsetLeft;e=e.offsetParent}p.y=haut(p.el);p.w=p.el.offsetWidth;p.h=p.el.offsetHeight;if(p.texte&&p.w!==p.cw){ecrire(p)}}
function ecrire(p){
  var s=getComputedStyle(p.el),f=parseFloat(s.fontSize),m=Math.ceil(f*.22),c=document.createElement('canvas'),k=Math.min(D,2200/(p.w+2*m)),x=c.getContext('2d');p.m=m;p.cw=p.w;
  c.width=Math.ceil((p.w+2*m)*k);c.height=Math.ceil((p.h+2*m)*k);x.scale(k,k);x.fillStyle=p.el.dataset.mot||'#fff';x.textBaseline='alphabetic';try{x.letterSpacing=s.letterSpacing}catch(e){}
  var base=p.el.getBoundingClientRect();
  (function lire(n){[].forEach.call(n.childNodes,function(q){if(q.nodeType===3&&q.textContent.trim()){var st=getComputedStyle(q.parentNode),fs=parseFloat(st.fontSize),r=document.createRange();x.font=st.fontWeight+' '+fs+'px '+st.fontFamily;
      var t=q.textContent,deb=0,prec=null,lignes=[];for(var i=0;i<t.length;i++){r.setStart(q,i);r.setEnd(q,i+1);var b=r.getBoundingClientRect();if(!b.width)continue;if(prec===null||b.top>prec+fs*.4){lignes.push({t:'',x:b.left,y:b.top,h:b.height});prec=b.top}lignes[lignes.length-1].t+=t[i]}
      var tr=p.el.dataset.rot?1:1;lignes.forEach(function(l){x.fillText(l.t,(l.x-base.left)*tr+m,(l.y-base.top)+(l.h-1.412*fs)/2+1.046*fs+m)})}else if(q.nodeType===1)lire(q)})})(p.el);
  if(p.t)gl.deleteTexture(p.t);p.t=texImage(c,true)}
function chercher(){
  [].forEach.call(document.querySelectorAll('img[data-flotte]'),function(i){var p={el:i,texte:false,prof:+i.dataset.flotte||.5,rot:(+i.dataset.rot||0)*Math.PI/180,ph:plans.length*1.7};
    var ok=function(){if(p.t)return;p.t=texImage(i,true);placer(p);i.classList.add('dans-eau');demander()};plans.push(p);
    // la photo n'est chargée qu'à l'approche
    if(i.complete&&i.naturalWidth)ok();else i.addEventListener('load',ok)});
  [].forEach.call(document.querySelectorAll('[data-mot]'),function(e){plans.push({el:e,texte:true,prof:.12,rot:0,ph:plans.length*1.3})})}

/* ------------------------------------------------------------------ le banc */
function creerBanc(){
  nF=P.has('sansbanc')?0:portrait?90:210;poissons=[];for(var i=0;i<nF;i++){var g=i<nF*.62?0:1,a=Math.random()*6.28,r=Math.pow(Math.random(),.6);poissons.push({g:g,ox:Math.cos(a)*r*(g?1.5:2.5),oy:(Math.random()-.5)*(g?1.0:1.7)*(1.1-r*.6),oz:Math.sin(a)*r*1.5,s:.17+Math.random()*.10,p:Math.random(),v:.8+Math.random()*.5,x:0,y:0,z:0,dx:0,dy:0,yaw:0,pit:0,c:Math.random()})}
  inst=new Float32Array(nF*8)}
function nager(dt,cam){
  if(!nF)return;var t=temps,as=W/H,mx=doigt.x*tan*as,my=(doigt.y-uDecCour)*tan;
  for(var i=0;i<nF;i++){var f=poissons[i],s=f.g?-1:1,ph=t*(f.g?.115:.085)+f.g*2.2,
    cx=Math.sin(ph)*(portrait?1.7:3.6),cz=(f.g?5.6:4.3)+Math.cos(ph)*1.25,cy=(f.g?-7.6:-4.4)+Math.sin(t*.13+f.g)*.6,a=t*.32*f.v*s+f.p*6.28,
    e=1+.22*Math.sin(t*.5+f.p*9.),ca=Math.cos(a*.5),sa=Math.sin(a*.5),
    x=cx+(f.ox*ca-f.oz*sa)*e*(portrait?.62:1),z=cz+(f.ox*sa+f.oz*ca)*.7,y=cy+f.oy*e+Math.sin(t*1.1+f.p*20)*.05;
    if(z<1.5)z=1.5+(1.5-z)*.3;
    // ils s'écartent du doigt
    var qx=x+f.dx-mx*z,qy=y+f.dy-cam-my*z,d2=qx*qx+qy*qy,r=.95;if(doigt.f>.02&&d2<r*r){var d=Math.sqrt(d2)+.001,k=(1-d/r)*doigt.f*dt*9;f.dx+=qx/d*k;f.dy+=qy/d*k*.8}
    f.dx*=Math.pow(.18,dt);f.dy*=Math.pow(.18,dt);x+=f.dx;y+=f.dy;
    var vx=x-f.x,vy=y-f.y,vz=z-f.z;if(f.x===0&&f.y===0){vx=.01;vy=vz=0}f.x=x;f.y=y;f.z=z;
    if(dt>0&&Math.abs(vx)+Math.abs(vz)>1e-5){var ya=Math.atan2(vz,vx),dy=ya-f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));f.yaw+=dy*Math.min(1,dt*5);f.pit+=(Math.max(-.6,Math.min(.6,Math.atan2(vy,Math.hypot(vx,vz))))-f.pit)*Math.min(1,dt*4)}
    var o=i*8;inst[o]=x;inst[o+1]=y;inst[o+2]=z;inst[o+3]=f.s;inst[o+4]=f.yaw;inst[o+5]=f.pit;inst[o+6]=f.p;inst[o+7]=f.c}
}

/* ------------------------------------------------------------------ où est la caméra ? */
var uDecCour=0,etat={};
function position(s){
  var L=L0-s,prof=0,i,dq=0,q=0;
  for(i=0;i<cles.length;i++)if(s<=cles[i][0])break;
  if(i===0)prof=0;else if(i===cles.length)prof=cles[i-1][1];else prof=mel(cles[i-1][1],cles[i][1],lisse(cles[i-1][0],cles[i][0],s));
  var dec=mel(dec0,-.02,lisse(L0*.6,L0+H*1.1,s)),loin=0;
  if(quai){var a=haut(quai),b=a+quai.offsetHeight-H,a0=a-H*.3,u=(s-a0)/Math.max(1,b-a0);
    if(s>a-H*.9){loin=1;dec=mel(-.02,decQ,lisse(a-H*.6,a+(b-a)*.35,s))}
    if(u>0){q=Math.min(1,u/.62);q=q*q*(3-2*q);L=mel(-H*.25,Lq,q);prof=mel(-.6,0,Math.min(1,u*4));if(s>b)L=Lq-(s-b)}
    if(u>0&&s>b)dec=decQ+(0)*1}
  return {L:L,prof:prof,dec:dec,loin:loin,q:q}
}
function calculer(){
  var e=position(vDefil),L=e.L;
  // la marée : l'eau passe par-dessus l'objectif quand on change d'heure
  if(anim&&anim.vague>0)L=mel(L,Math.min(L,-H*.16),anim.vague);
  var Lb=Math.max(L,-H*.22),li=1-2*Lb/H,cam=-(li-e.dec)*tan*1.15+e.prof;
  if(L<-H*.2)li=3;
  var el=mel(-.36,.30,vJour),az=mel(portrait?-.16:.95,portrait?.17:.44,vJour);if(vJour>.02&&vJour<.98)el+=Math.sin(vJour*Math.PI)*.03;
  if(e.loin){az=mel(portrait?.1:-.55,portrait?-.16:-.50,vJour);el=mel(-.36,.17,vJour)}
  etat={li:li,L:L,cam:cam,dec:e.dec,el:el,az:az,loin:e.loin};uDecCour=e.dec;
  var nuit=1-vJour,sous=lisse(-.1,-1.6,cam),fond=lisse(-7,-11.5,cam),as=W/H;
  if(scene==='reserver')fond=Math.max(fond,lisse(0,-.75,cam));etat.lampe=Math.max(nuit*.95,fond*1.05);
  var lz=portrait?4.0:3.9,lxs=portrait?.74:1.16,lys=portrait?Math.min(scene==='accueil'?1.02:.86,.46*H/W):.86;if(e.loin){lxs=portrait?.55:2.1;lys=portrait?.92:1.0}
  var dx=portrait?.52:2.0,dy=portrait?1.62:.72;if(scene!=='accueil'){dy+=fond*(portrait?0:.62);dx+=fond*(portrait?.1:.35)}
  etat.lp=[mel(lxs,dx,sous),mel(lys,cam+dy+(1-Math.max(nuit,fond))*5,sous),lz];if(scene==='reserver'&&!portrait)etat.lp[0]=mel(lxs,2.35,fond);
  var c=B.dataset.mot,seul=scene!=='accueil',z=4.4,m=motInfo,X=z*tan*as;
  if(!m||!m.t){etat.boite=null;return}
  var ratio=m.iw/m.ih,larg=seul?(portrait?1.86:Math.min(1.62,ratio*.30)):(portrait?1.98:1.335),hw=X*larg/2,et=seul?(portrait?1.5:1.18):(portrait?1.36:1.04),hh=hw/ratio*et,x=seul?-X+hw+(portrait?X*.05:X*.02):(portrait?0:-X+hw+X*.015),y=seul?hh*.40:-hh*.035;
  if(e.loin){z=portrait?11:12;hw=portrait?1.55:2.6;hh=hw/ratio*1.05;x=portrait?.5:3.6;y=-hh*.03}
  etat.boite=[x,y,z,hw];etat.hh=hh;etat.marge=hw*2*m.marge;etat.ep=e.loin?.12:.13}
var motInfo=null;

function U(p,wr,hr,port){var u=p.u,f=function(k,v){if(u[k]!==undefined)gl.uniform1f(u[k],v)},c=Math.cos(etat.el);gl.useProgram(p);
  if(u.uRes)gl.uniform2f(u.uRes,wr,hr);f('uT',temps);f('uJour',vJour);f('uClair',etat.loin?vJour:0);f('uCam',etat.cam);f('uTan',tan);f('uLigne',etat.li);f('uFond',FOND_Y);f('uLampe',etat.lampe);f('uPort',port);f('uDec',etat.dec);
  if(u.uSol)gl.uniform3f(u.uSol,Math.sin(etat.az)*c,Math.sin(etat.el),Math.cos(etat.az)*c);if(u.uLampPos)gl.uniform3f(u.uLampPos,etat.lp[0],etat.lp[1],etat.lp[2]);
  if(u.uMot)gl.uniform1i(u.uMot,0);if(u.uImg)gl.uniform1i(u.uImg,0);if(u.uBruit)gl.uniform1i(u.uBruit,1);
  if(u.uBoite){var b=etat.boite,voir=b&&etat.cam>-5.5;gl.uniform4f(u.uBoite,voir?b[0]:0,voir?b[1]:0,voir?b[2]:0,voir?b[3]:0);gl.uniform4f(u.uPose,voir?etat.hh:1,etat.ep||.1,1,0);f('uMarge',etat.marge||1)}
  if(u.uPas)gl.uniform2f(u.uPas,1/w,1/h)}
function dessiner(dt){
  calculer();nager(dt,etat.cam);
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(vide);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,bruitT);gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);if(motInfo&&motInfo.t)gl.bindTexture(gl.TEXTURE_2D,motInfo.t);else gl.bindTexture(gl.TEXTURE_2D,bruitT);U(pF,W,H,1);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.bindTexture(gl.TEXTURE_2D,ft);gl.generateMipmap(gl.TEXTURE_2D);U(pE,W*D,H*D,D);gl.drawArrays(gl.TRIANGLES,0,3);
  if(etat.li>-1){
    if(nF&&etat.cam<-1.2&&etat.cam>-11.5){gl.enable(gl.DEPTH_TEST);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.bindVertexArray(vaoF);gl.bindBuffer(gl.ARRAY_BUFFER,bInst);gl.bufferSubData(gl.ARRAY_BUFFER,0,inst);U(pP,W,H,D);gl.drawArraysInstanced(gl.TRIANGLES,0,nTri,nF);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(vide)}
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    U(pL,W,H,D);plans.forEach(function(p){if(!p.t||!p.vis)return;var m=p.texte?p.m:0,y=p.y-vDefil,b=fige?0:1;if(y>H+90||y+p.h<-90)return;
      var o=b*Math.sin(temps*.55+p.ph),mil=(y+p.h/2-H/2)/H,dy=p.texte?0:mil*p.prof*70+o*7*p.prof*2,dx=p.texte?0:soupl.x*p.prof*-34+b*Math.sin(temps*.4+p.ph*2.)*5;
      var a=p.rot+(p.texte?0:b*Math.sin(temps*.42+p.ph)*.022+soupl.x*.03*p.prof+mil*-.10*p.prof);
      gl.uniform4f(pL.u.uRect,p.x-m+dx,y-m+dy,p.w+2*m,p.h+2*m);gl.uniform2f(pL.u.uTourne,Math.cos(a),Math.sin(a));gl.uniform1f(pL.u.uTexte,p.texte?1:0);gl.uniform1f(pL.u.uVoile,p.texte?0:.05);gl.bindTexture(gl.TEXTURE_2D,p.t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)});
    gl.blendFunc(gl.ONE,gl.ONE);U(pG,W,H,D);gl.uniform1f(pG.u.uTaille,D*(H/900+.35)*2.1);gl.drawArrays(gl.POINTS,0,portrait?150:340);
  }
  if(quai){var pl=quai.querySelector('.hors-eau');if(pl){var hq=haut(quai),r=vDefil>hq-H*.3?Math.max(0,etat.L-6-Math.max(0,hq-vDefil)+Math.max(0,vDefil-hq-quai.offsetHeight+H)):0;pl.style.clipPath='inset(-10vh -100vw '+(r<=0?'100%':Math.max(-40,H-r)+'px')+' -100vw)'}}
}
/* ------------------------------------------------------------------ la boucle, une seule */
/* Téléphone : la netteté suit l'appareil. Si baisser ne change rien (économie d'énergie, 30 images par seconde), on n'insiste pas. */
function rythme(min) {
  var t = [], q = 1, avant = 0, qa = 1, sans = 0, pause = 4, haut = 0, somme = 0; var r = { q: 1, trop: false };
  r.mesure = function(ms) {
    if (ms > 900 || pause-- > 0) return false; pause = 0; t.push(ms); somme += ms; if (t.length < 12 && (somme < 900 || t.length < 4)) return false; somme = 0; var m = t.sort(function(a, b) { return a - b })[t.length >> 1]; t = [];
    if (m <= 20.5) { avant = sans = haut = 0; return false; }
    if (avant && m > avant * .9) { if (++sans > 1) { pause = 600; avant = sans = 0; if (m > 29 && m < 36) { r.q = q = qa; return true; } return false; } } else { sans = 0; qa = q; }
    var n = Math.max(min, m > 110 ? 0 : q * Math.max(.62, Math.min(.88, Math.sqrt(15 / m)))); if (n === q) { if (m > 75 && ++haut > 1) r.trop = true; avant = 0; return false; }
    avant = m; q = r.q = n; pause = 3; return true;
  };
  return r;
}
var lent=[],nImg=0,ryt=rythme(.45),ech0=0,geste=0,saute=false;
['scroll','touchstart','touchmove','pointerdown'].forEach(function(e){addEventListener(e,function(){geste=performance.now()},{passive:true})});
function image(ms){tid=0;if(!vu||document.hidden)return;
  // téléphone : 60 images par seconde au plus, 30 quand personne ne touche l'écran
  if(portrait&&!fige&&avant&&!anim){var ec=ms-avant,cal=ms-geste>1500&&vDefil===scrollY;if(ec<(cal?26:10)){saute=saute||cal;demander();return}}
  var dt=avant?Math.min(.05,(ms-avant)/1000):0,brut=avant?ms-avant:16;avant=ms;
  defil=scrollY;
  if(fige)vDefil=defil;else vDefil+=(defil-vDefil)*(1-Math.pow(.00001,dt));if(Math.abs(defil-vDefil)<.3)vDefil=defil;
  if(anim)avancer(ms);
  if(!fige)temps+=dt;
  doigt.f*=Math.pow(.25,dt);soupl.x+=((doigt.x>-5?doigt.x:0)-soupl.x)*Math.min(1,dt*3);
  dessiner(fige?0:dt);
  if(!prem){prem=true;R.classList.add('gl-ok')}
  if(!fige){ // la finesse suit l'appareil
    if(portrait){if(++nImg>8&&!anim&&!saute){ech0=ech0||ech;if(ryt.mesure(brut)){ech=ech0*ryt.q;surface()}if(ryt.trop){fige=true;ech=.4;surface()}}saute=false}
    else if(++nImg>8&&!anim){lent.push(brut);if(lent.length>=24){lent.sort(function(a,b){return a-b});var md=lent[12];lent=[];
      if(md>150||(ech<=.31&&md>70)){fige=true;ech=.4;surface()}else if(md>21&&ech>.3){ech=Math.max(.3,ech*(md>34?.72:.86));surface()}else if(md<17.6&&ech<echMax&&nImg>200&&!image.plein){ech=Math.min(echMax,ech*1.1);surface();image.essai=(image.essai||0)+1;if(image.essai>5)image.plein=true}}}
    demander()}
  else if(anim||vDefil!==scrollY)demander();
}
var prem=false;
function demander(){if(!tid&&vu&&!document.hidden)tid=requestAnimationFrame(image)}

/* ------------------------------------------------------------------ changer d'heure */
var DUREE=1700,rafVisible=function(){return etat.L>-H*.1};
function avancer(ms){var a=anim;if(a.t0===null)a.t0=ms;var u=Math.min(1,(ms-a.t0)/a.duree);
  a.vague=a.surface?(u<.42?lisse(0,.40,u):1-lisse(.50,1,u)):0;
  vJour=mel(a.de,a.a,lisse(.05,.95,u));
  if(!a.fait&&u>=.44){a.fait=true;a.poser()}
  if(u>=1){vJour=a.a;anim=null;a.fin()}}
window.Mer={
  basculer:function(s,poser,fin){var a=s==='midi'?1:0;if(!prem||fige){jour=vJour=a;poser();mesurer();fin();demander();return}
    anim={t0:null,duree:DUREE,de:vJour,a:a,vague:0,surface:rafVisible(),fait:false,poser:function(){poser();mesurer()},fin:fin};demander()},
  mesurer:function(){if(prem){mesurer();demander()}}};

/* ------------------------------------------------------------------ mise à l'eau */
var bInst,vide;
// téléphone : moins de vaguelettes et moins de pas, l'écran est trop petit pour les voir
var tel=Math.min(innerWidth,innerHeight)<700&&innerWidth<innerHeight;
pF=prog(PLEIN,FOND.replace(/@([\d.]+):([\d.]+)@/g,tel?'$2':'$1'));pE=prog(PLEIN,ECRAN);pP=prog(V_POISSON,F_POISSON);pG=prog(V_GRAIN,F_GRAIN);pL=prog(V_PLAN,F_PLAN);
function partir(){
  if(![pF,pE,pP,pG,pL].every(pret)){R.classList.add('sans-gl');return}
  vide=gl.createVertexArray();fb=gl.createFramebuffer();bruitT=bruitTex();
  var g=maillage(),b=gl.createBuffer();nTri=g.length/6;vaoF=gl.createVertexArray();gl.bindVertexArray(vaoF);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,g,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
  W=cv.clientWidth;H=cv.clientHeight;portrait=W<H*.86;creerBanc();bInst=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bInst);gl.bufferData(gl.ARRAY_BUFFER,Math.max(4,inst.byteLength),gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,32,0);gl.vertexAttribDivisor(2,1);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,16);gl.vertexAttribDivisor(3,1);gl.bindVertexArray(null);
  chercher();plans.sort(function(a,b){return (b.texte?1:0)-(a.texte?1:0)});mesurer();for(var i=0;i<60&&nF;i++){temps+=.05;nager(.05,-5)}temps-=3;
  var charge=function(){return new Promise(function(ok){var src=B.dataset.lettres;if(scene==='accueil')src=src.replace('*',portrait?'p':'p');if(motInfo&&motInfo.src===src)return ok();var i=new Image;i.onload=function(){motInfo={t:texImage(i,false),iw:i.naturalWidth,ih:i.naturalHeight,src:src,marge:+B.dataset.marge};ok()};i.onerror=ok;i.src=src})};
  Promise.all([charge(),document.fonts.load('80px "Young Serif"','24 €')]).then(function(){mesurer();demander();
    var ro,at;ro=new ResizeObserver(function(){clearTimeout(at);at=setTimeout(function(){if(cv.clientWidth!==W||Math.abs(cv.clientHeight-H)>1||B.scrollHeight!==ro.h){ro.h=B.scrollHeight;mesurer();demander()}},80)});ro.h=B.scrollHeight;ro.observe(B);ro.observe(cv);
    addEventListener('scroll',demander,{passive:true});document.addEventListener('visibilitychange',function(){avant=0;demander()});
    addEventListener('pointermove',function(e){var x=e.clientX/W*2-1,y=1-e.clientY/H*2;if(doigt.x>-5)doigt.f=Math.min(1,doigt.f+Math.hypot(x-doigt.x,y-doigt.y)*3);doigt.x=x;doigt.y=y},{passive:true});
    addEventListener('pointerdown',function(e){doigt.x=e.clientX/W*2-1;doigt.y=1-e.clientY/H*2;doigt.f=1},{passive:true});
    addEventListener('touchmove',function(e){var t=e.touches[0];doigt.x=t.clientX/W*2-1;doigt.y=1-t.clientY/H*2;doigt.f=1},{passive:true});
    calme.addEventListener&&calme.addEventListener('change',function(){fige=calme.matches;avant=0;mesurer();demander()});
    if(document.fonts.ready)document.fonts.ready.then(function(){plans.forEach(function(p){p.cw=0});mesurer();demander()});
  })}
cv.addEventListener('webglcontextlost',function(e){e.preventDefault();vu=false;R.classList.remove('gl-ok');R.classList.add('sans-gl')});
// on laisse la compilation se faire en parallèle, l'image d'attente est déjà là
var ex=gl.getExtension('KHR_parallel_shader_compile'),tour=0;(function att(){if(ex&&tour++<400&&![pF,pE,pP,pG,pL].every(function(p){return gl.getProgramParameter(p,ex.COMPLETION_STATUS_KHR)}))return setTimeout(att,16);partir()})();
})();
