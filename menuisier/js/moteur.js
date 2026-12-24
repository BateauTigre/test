// Le plateau de tournage : un cyclo bleu, un projecteur, du bois calculé dans la masse, de la poussière dans le rai de lumière.
import * as T from '../vendor/three.min.js';

export const lisse = t => (t = Math.min(Math.max(t, 0), 1), t * t * (3 - 2 * t));
export const doux = t => (t = Math.min(Math.max(t, 0), 1), t * t * t * (t * (t * 6 - 15) + 10));
export const mix = (a, b, t) => a + (b - a) * t;
export const borne = (x, a, b) => Math.min(b, Math.max(a, x));
export const NP = 190; // planches au plus

// couleurs en lumière linéaire : clair, sombre, puis [cerne en mm, contraste, pores, maille]
export const BOIS = {
  chene: [[.43, .222, .086], [.165, .068, .022], [2.8, .95, 1, .9]],
  noyer: [[.135, .066, .034], [.034, .016, .010], [5.2, 1, .7, .1]],
  frene: [[.60, .425, .245], [.29, .165, .078], [4.2, 1.15, .9, .1]],
  hetre: [[.50, .262, .150], [.36, .165, .084], [3.0, .5, .12, 1]],
  bouleau: [[.66, .49, .315], [.50, .32, .175], [6.5, .55, .06, .15]]
};
const POS = new T.Vector3(-3.1, 3.55, 2.1), VISE = new T.Vector3(.12, .38, -.2);

const COMMUN = `
precision highp float; precision highp int;
uniform sampler2D uBruit;
float n3(vec3 x){ vec3 i=floor(x),f=x-i; f=f*f*(3.-2.*f); vec2 u=mod(i.xy+vec2(37.,239.)*mod(i.z,256.),256.)+f.xy; vec2 g=textureLod(uBruit,(u+.5)/256.,0.).yx; return mix(g.x,g.y,f.z); }
// même bruit, interpolé à la main : assez fin pour en tirer une pente
float n3f(vec3 x){ vec3 i=floor(x),f=x-i; f=f*f*(3.-2.*f); ivec2 a=ivec2(mod(i.xy+vec2(37.,239.)*mod(i.z,256.),256.)); ivec2 b=ivec2((a.x+1)&255,(a.y+1)&255); vec2 g=mix(mix(texelFetch(uBruit,a,0).yx,texelFetch(uBruit,ivec2(b.x,a.y),0).yx,f.x),mix(texelFetch(uBruit,ivec2(a.x,b.y),0).yx,texelFetch(uBruit,b,0).yx,f.x),f.y); return mix(g.x,g.y,f.z); }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
`;
// le projecteur : cône, chute de lumière
const FAISCEAU = `
uniform vec3 uPos, uAxe; uniform float uCone, uSoir;
float cone(vec3 p){ vec3 d=p-uPos; float l=length(d), c=dot(d/l,uAxe); return smoothstep(uCone,uCone+(1.-uCone)*.72,c); }
`;
const LUMIERE = FAISCEAU + `
uniform sampler2D uOmbre, uDessus; uniform mat4 uVOmbre; uniform vec2 uPlan; uniform float uTanO; uniform vec4 uCadreH; uniform float uTaps;
uniform vec3 uOeil; uniform float uAmb;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec2 spi(float i,float n,float a){ float r=sqrt((i+.5)/n), t=i*2.39996323+a; return r*vec2(cos(t),sin(t)); }
float lin(float z){ return uPlan.x*uPlan.y/(uPlan.y-z*(uPlan.y-uPlan.x)); }
float ombre(vec3 p, vec3 n){
  vec3 q=p+n*.0065; vec4 c=uVOmbre*vec4(q,1.); float d=c.w; vec2 u=c.xy/c.w*.5+.5;
  if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return 1.;
  float a=ign(gl_FragCoord.xy)*6.2832, taille=.085/(2.*uTanO*d), bi=.0022+.0005*d, s=0., k=0.;
  for(float i=0.;i<10.;i++){ float z=lin(textureLod(uOmbre,u+spi(i,10.,a)*taille*1.15,0.).r); if(z<d-bi){ s+=z; k++; } }
  if(k<.5) return 1.;
  float zb=s/k, r=clamp((d-zb)/zb*taille*2.1,.0021,.03); s=0.;
  for(float i=0.;i<uTaps;i++){ float z=lin(textureLod(uOmbre,u+spi(i,uTaps,a)*r,0.).r); s+=step(d-bi-r*1.2,z); }
  return s/uTaps;
}
// ce que le plafond voit de ce point : creux, dessous et contacts
float ciel(vec3 p, vec3 n){
  vec3 q=p+n*.012; vec2 u=(q.xz-uCadreH.xy)/uCadreH.z*.5+.5; float a=ign(gl_FragCoord.xy+7.)*6.2832, s=0.;
  for(float i=0.;i<12.;i++){ vec2 o=spi(i,12.,a); float h=uCadreH.w-textureLod(uDessus,u+o*.16/uCadreH.z,0.).r*uCadreH.w; float dh=h-q.y; s+=dh>.006?1./(1.+dh*1.6+length(o)*.35):0.; }
  return clamp(1.-s/12.*1.12,0.,1.);
}
// boîtes à lumière vues dans les reflets
vec3 studio(vec3 r, float ru){
  float e=mix(.05,.55,ru); vec3 c=mix(vec3(.010,.028,.11),vec3(.035,.085,.30),smoothstep(-.4,.7,r.y));
  vec3 k=normalize(uPos-vec3(0.,.4,0.)); float a=dot(r,k); c+=vec3(1.,.80,.56)*(smoothstep(.90-e*.8,.97+.02,a))*mix(5.,1.1,ru);
  float b=smoothstep(.16+e,.02,abs(r.x-.62))*smoothstep(-.1-e,.25,r.y)*smoothstep(.95+e,.6,r.y)*step(r.z,.35); c+=vec3(.55,.75,1.)*b*mix(1.7,.55,ru);
  return c;
}
vec3 eclaire(vec3 p, vec3 n, vec3 ng, vec3 alb, float ru, float spec, float ao, vec3 chaud){
  vec3 v=normalize(uOeil-p), lk=uPos-p; float d2=dot(lk,lk); lk/=sqrt(d2);
  float nl=max(dot(n,lk),0.); float sh=nl>0.?ombre(p,ng):0.; float cn=cone(p);
  vec3 key=vec3(1.,.80,.56)*(112./d2)*cn*sh*uSoir;
  float oc=ciel(p,ng)*ao;
  vec3 h=normalize(lk+v); float nh=max(dot(n,h),0.), nv=max(dot(n,v),.02), vh=max(dot(v,h),0.), a=ru*ru, a2=a*a, dd=nh*nh*(a2-1.)+1.;
  float D=a2/(3.1416*dd*dd), G=.25/mix(nl*nv,1.,.35+.4*a), Fk=spec+(1.-spec)*pow(1.-vh,5.);
  vec3 o=alb*key*nl/3.1416+key*nl*min(D*G*Fk,9.);
  // contre-jour froid, de derrière à droite
  vec3 lr=normalize(vec3(.75,.55,-.62)); float nr=max(dot(n,lr),0.); vec3 hr=normalize(lr+v); float nhr=max(dot(n,hr),0.), dr=nhr*nhr*(a2-1.)+1.;
  vec3 kr=vec3(.60,.72,1.)*1.15*mix(.25,1.,oc); o+=alb*vec3(1.15,.95,.85)*kr*nr*.42+kr*nr*min(a2/(3.1416*dr*dr)*.30*(spec+(1.-spec)*pow(1.-max(dot(v,hr),0.),5.)),5.);
  // ambiance : le bleu du cyclo renvoyé, un peu de chaud du bois et du sol éclairé
  vec3 amb=mix(mix(vec3(.05,.085,.21),vec3(.11,.155,.30),n.y*.5+.5),vec3(.15,.13,.13),smoothstep(.02,.12,spec))+chaud*(.5-.5*n.y)*.16+vec3(.20,.15,.10)*max(dot(n,normalize(vec3(-.6,.3,.8))),0.)*uSoir;
  o+=alb*amb*oc*uAmb;
  float F=spec+(1.-spec)*pow(1.-nv,5.)*max(1.-ru*1.45,.04); o+=studio(reflect(-v,n),ru)*F*mix(oc,1.,.15)*smoothstep(0.,.25,spec*6.);
  return o;
}
`;
const FIBRE = `
uniform vec3 uB[12]; uniform vec4 uFront; // deux essences, séparées par un front qui avance
vec3 gB(int i,float m){ return mix(uB[i],uB[i+6],m); }
struct Mat { vec3 c; float r; float h; };
// hauteur seule : cernes creusés et pores, relue à un pixel de distance pour le relief
vec2 derive(vec3 p,float s,vec3 g){ return vec2(26.+86.*h1(s+1.)+(n3f(p*vec3(.0021,.012,.012)+g)-.5)*46.+(n3f(p*vec3(.0065,.045,.045)+g+9.)-.5)*2.6, -(h1(s+2.)-.5)*50.4+(n3f(p*vec3(.0032,.009,.009)+g+31.)-.5)*34.); }
float relief(vec3 p, float s, vec3 k1, vec3 g, vec2 de){
  vec2 q=vec2(p.y+de.x+p.x*.022*(h1(s+4.)-.5), p.z*.72+de.y); float r=length(q), rr=r/k1.x+.6*sin(r*.06+s), f=fract(rr);
  float tot=(1.-smoothstep(.0,.55,f))*smoothstep(0.,.12,f), po=smoothstep(.60,.80,n3f(vec3(p.x*.040,q*1.55)+g))*(.22+1.1*tot)+smoothstep(.66,.84,n3f(vec3(p.x*.075,q*3.4)+g+5.))*.45*(.4+tot);
  return -.10*min(po,1.2)*k1.z-.05*tot*k1.y+.035*n3f(vec3(p.x*.016,q*6.5)+g);
}
Mat bois(vec3 p, vec3 n, float s, float px, float m){
  vec3 A=gB(0,m), B=gB(1,m), k1=gB(2,m), k2=gB(3,m); float cern=k1.x, contr=k1.y, por=k1.z, mai=k2.x, plis=k2.y;
  vec3 g=vec3(h1(s)*400.,h1(s+3.)*90.,h1(s+7.)*90.);
  float loin=26.+86.*h1(s+1.), de=(h1(s+2.)-.5)*70.;
  float w1=n3f(p*vec3(.0021,.012,.012)+g)-.5, w2=n3f(p*vec3(.0065,.045,.045)+g+9.)-.5, w3=n3f(p*vec3(.0032,.009,.009)+g+31.)-.5;
  vec2 q=vec2(p.y+loin+w1*46.+p.x*.022*(h1(s+4.)-.5)+w2*2.6, (p.z-de)*.72+w3*34.);
  float r=length(q), th=atan(q.y,q.x), rr=r/cern+.6*sin(r*.06+s), f=fract(rr), id=floor(rr);
  float net=1.-smoothstep(.22,.75,px/cern), an=h1(id*1.7+s);
  float tot=(1.-smoothstep(.0,.55,f))*smoothstep(0.,.07,f), tard=smoothstep(.5,.97,f)*(1.-smoothstep(.97,1.,f));
  float ini=mix(.30,tot*(.6+.6*an),net), fin=mix(.2,tard,net);
  float np=1.-smoothstep(.16,.60,px), n2=1.-smoothstep(.07,.26,px), nf=1.-smoothstep(.035,.14,px);
  // pores : de longs vaisseaux ouverts dans le bois de printemps ; sur le bout, ce sont des points
  float v1=n3(vec3(p.x*.040,q*1.55)+g), v2=n3(vec3(p.x*.075,q*3.4)+g+5.);
  float po=(smoothstep(.60,.80,v1)*(.22+1.1*tot)*np+smoothstep(.66,.84,v2)*.45*(.4+tot)*n2)*por+.16*(1.-np)*por*(.4+1.6*ini);
  float fi=(n3(vec3(p.x*.016,q*6.5)+g)-.5)*nf+(n3(vec3(p.x*.006,q*1.1)+g+3.)-.5)*.8;
  float ma=smoothstep(.64,.82,n3(vec3(p.x*.05,th*95.,r*.085)+g))*mai*np;
  float ta=n3(p*vec3(.0016,.006,.006)+g+50.)-.5;
  float an2=n3(vec3(r/cern*.30,p.x*.0007,s*3.))-.5; // des années plus sombres que d'autres : le dessin tient aussi de loin
  float t=clamp(.16+contr*(.62*ini+.30*fin+.6*an2)+.30*w2+.34*ta+.20*fi,0.,1.15);
  vec3 c=mix(A,B,t); c*=1.+.16*fi; c=mix(c,B*.42,clamp(po,0.,1.)*.72); c=mix(c,A*1.22,ma*.42);
  c*=.90+.22*h1(s+9.);
  float bout=smoothstep(.45,.85,abs(n.x)); c*=mix(1.,.52,bout);
  // plis du contreplaqué, sur les chants
  float pl=step(.5,fract(p.y/2.8+.25)); float ch=plis*(1.-smoothstep(.5,.8,abs(n.y))); c=mix(c,mix(A*.95,B*.62,mix(pl,.5,smoothstep(.6,2.,px))),ch);
  Mat o; o.c=c; o.r=clamp(.40+.28*clamp(po,0.,1.)+.10*ini*contr-.10*ma+.16*bout+.06*fi,.2,1.); o.h=-.085*clamp(po,0.,1.2)*np-.030*ini*net*contr+.030*fi*nf+.02*ma; return o;
}
`;
const VBOIS = `
varying vec3 vP, vNl, vW, vN; varying vec4 vI;
`;
const FBOIS = COMMUN + LUMIERE + FIBRE + VBOIS + `
uniform float uRelief; uniform vec4 uCoupe;
void main(){
  vec3 dx=dFdx(vP), dy=dFdy(vP); 
  // dans le sens du fil, le dessin est bien plus long : le flou se mesure en travers
  vec3 fil=vec3(.09,1.,1.); float px=max(length(dx*fil),length(dy*fil))*1.15;
  vec3 nl=normalize(vNl), n=normalize(vN);
  float av=smoothstep(-.02,.02,dot(vW,uFront.xyz)-uFront.w+(n3(vW*26.)-.5)*.10);
  Mat b; float sp=.045, gn=floor(vI.x*64.+.5)/64.; // la graine doit rester la même sur toute la pièce
  if(vI.z>.5&&dot(vW,uCoupe.xyz)>uCoupe.w) discard; // sous une pente de toit, le meuble est coupé par ce plan
  if(vI.y>4.5) av=0.; // clé ou pièce dans l'autre bois
  if(vI.y>3.5&&vI.y<4.5){ float k=fract(vI.x*7.31); b.c=k<.24?vec3(.33,.31,.27):k<.42?vec3(.055,.10,.27):k<.55?vec3(.34,.055,.035):k<.68?vec3(.50,.33,.09):k<.84?vec3(.035,.04,.055):vec3(.20,.26,.23); if(nl.z<.5) b.c=vec3(.40,.36,.28)*(.8+.25*n3(vP*vec3(.2,9.,.2))); b.r=.72; b.h=0.; }
  else if(vI.y>2.5&&vI.y<3.5){ if(length(vP.xz)>17.) discard; b.c=vec3(.006,.005,.005); b.r=1.; b.h=0.; sp=.0; }
  else if(vI.y>1.5&&vI.y<2.5){ b.c=vec3(.42,.40,.37); b.r=.34; b.h=0.; sp=.5; }
  else { b=bois(vP,nl,gn,px,1.-av); if(vI.y>.5&&vI.y<1.5) b.c=vec3(.10,.046,.024)*(.6+b.c.r*1.6); }
  // relief des pores, lu dans la dérivée d'écran
  vec3 nb=n; float ap=1.-smoothstep(.09,.24,px);
  if(ap>.01&&(vI.y<1.5||vI.y>4.5)){ float s=gn; vec3 k1=gB(2,1.-av), g=vec3(h1(s)*400.,h1(s+3.)*90.,h1(s+7.)*90.); vec2 de=derive(vP,s,g); float h0=relief(vP,s,k1,g,de), e=max(px*.5,.03); vec3 tx=normalize(dx), ty=normalize(dy-tx*dot(tx,dy)); float hx=relief(vP+tx*e,s,k1,g,de)-h0, hy=relief(vP+ty*e,s,k1,g,de)-h0;
    vec3 wx=normalize(dFdx(vW)), wy=dFdy(vW); wy=normalize(wy-wx*dot(wx,wy)); nb=normalize(n-(wx*hx+wy*hy)/e*ap*uRelief); }
  // le fil qui apparaît quand le front de matière passe
  vec3 c=eclaire(vW,nb,n,b.c,b.r,sp,vI.w,b.c);
  gl_FragColor=vec4(c,1.);
}`;
const QUAT = `vec3 tq(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }`;

// ---------- sommets : la console (44 pièces, vrais assemblages) et les planches (boîtes aux arêtes cassées)
const V_CONSOLE = n => `
attribute float iPiece; attribute vec4 aN; uniform vec4 uPp[${n}]; uniform vec4 uPq[${n}]; uniform vec4 uRc[${n}]; uniform vec4 uRi[${n}]; uniform mat4 uTour;
${QUAT} ${VBOIS}
void main(){ int i=int(iPiece+.5); vec4 a=uPp[i], c=uRc[i], k=uRi[i]; vec3 l=position-c.xyz; float gf=c.w;
  vec3 p=tq(uPq[i],l*a.w)+c.xyz*.001*1000.+a.xyz; vec3 w=(uTour*vec4(p*.001,1.)).xyz; vW=w; vec3 nn=normalize(aN.xyz); vN=mat3(uTour)*tq(uPq[i],nn);
  float g=floor(gf/3.+.01), f=gf-3.*g; vec3 e=vec3(l),m=nn; float o=3.-g-f;
  vP=vec3(g<.5?e.x:g<1.5?e.y:e.z, f<.5?e.x:f<1.5?e.y:e.z, o<.5?e.x:o<1.5?e.y:e.z); vNl=vec3(g<.5?m.x:g<1.5?m.y:m.z, f<.5?m.x:f<1.5?m.y:m.z, o<.5?m.x:o<1.5?m.y:m.z);
  vI=vec4(k.x,k.y,0.,mix(.25,1.,aN.w)); gl_Position=PROJ*vec4(w,1.); }`;
const V_PLANCHE = `
attribute vec3 coin, creux; attribute vec3 iC, iD; attribute vec4 iQ, iS; uniform mat4 uTour;
${QUAT} ${VBOIS}
void main(){ float b=min(1.6,min(iD.y,iD.z)*.35); vec3 l=coin*iD-coin*creux*b; float u=clamp(coin.x*.5+.5,0.,1.); l.yz*=mix(1.,iS.y,u); 
  vec3 w=(uTour*vec4((tq(iQ,l)+iC)*.001,1.)).xyz; vW=w; vN=mat3(uTour)*tq(iQ,normal); vP=l; vNl=normal; vI=vec4(iS.x,iS.z,step(1.5,iS.w),1.);
  gl_Position=iS.w<.5?vec4(2.,2.,2.,1.):PROJ*vec4(w,1.); }`;
const V_DECOR = `uniform vec4 uLet[5]; attribute float iPiece; varying vec3 vW, vN; varying float vL;
void main(){ vec3 p=position; vL=iPiece; if(iPiece>-.5){ vec4 a=uLet[int(iPiece+.5)]; p=p*a.w+a.xyz; } vW=p; vN=normal; gl_Position=PROJ*vec4(p,1.); }`;
const F_DECOR = COMMUN + LUMIERE + `varying vec3 vW, vN; varying float vL; uniform sampler2D uMot; uniform vec4 uNappe; uniform vec4 uMotC; uniform float uMotF;
void main(){ vec3 n=normalize(vN); float px=length(fwidth(vW));
  // peinture au rouleau : un grain très léger, quelques traces au sol, de la sciure
  float g=n3(vW*170.)*(1.-smoothstep(.002,.007,px)), t=n3(vW*vec3(2.1,2.1,2.1))+.5*n3(vW*7.); vec3 c=vec3(.020,.056,.225)*(.80+.24*t);
  float ru=.50+.14*t;
  if(vL>-.5){ c=vec3(.062,.150,.50)*(.92+.1*t); ru=.42; }
  else {
    vec2 u=(vW.xy-uMotC.xy)/uMotC.zw+.5; if(uMotF>.001&&vW.z<-1.2&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float a=texture2D(uMot,u).r*uMotF; c=mix(c,vec3(.085,.165,.44),a); }
    float sol=smoothstep(.02,0.,vW.y); if(sol>0.){ float d=length(vW.xz-vec2(.1,.15)); ru=.36+.2*t; }
  }
  n=normalize(n+(g-.5)*.03);
  vec3 o=eclaire(vW,n,normalize(vN),c,ru,.018,1.,vec3(.03,.05,.12));
  vec2 w=(vW.xy-vec2(uNappe.x,uNappe.y))/vec2(uNappe.z,uNappe.z*.62); float nap=exp(-dot(w,w))*uNappe.w*smoothstep(-.2,-1.9,vW.z)*(vL>-.5?.12:1.); o+=c*vec3(.75,1.,1.25)*nap*(.35+.65*ciel(vW,normalize(vN)));
  gl_FragColor=vec4(o,1.); }`;

const PLEIN = 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const F_FINAL = COMMUN + FAISCEAU + `
varying vec2 vU; uniform sampler2D uImg, uProf, uHalo; uniform vec2 uTaille, uPl; uniform mat4 uInv; uniform vec3 uOeil; uniform vec4 uMise; uniform vec4 uVoile; uniform float uT, uDof, uBrume, uNoir, uGrain, uExpo;
float lz(float z){ return uPl.x*uPl.y/(uPl.y-z*(uPl.y-uPl.x)); }
float coc(float z){ return clamp((z-uMise.x)/z*uMise.y,-1.,1.)*uMise.z; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 ton(vec3 x){ x*=.62; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  float zb=texture2D(uProf,vU).r, z=lz(zb), c0=coc(z); vec3 col=texture2D(uImg,vU).rgb;
  if(uDof>1.5){ float a=ign(gl_FragCoord.xy)*6.2832, w=1.; float R=uMise.z;
    for(float i=0.;i<uDof;i++){ float r=sqrt((i+.5)/uDof)*R, t=i*2.39996323+a; vec2 u=vU+r*vec2(cos(t),sin(t))/uTaille; float zi=lz(texture2D(uProf,u).r), ci=coc(zi); float k=abs(ci); if(zi>z+.02) k=min(k,abs(c0)); float m=smoothstep(r-1.5,r+1.5,k); vec3 s=texture2D(uImg,u).rgb; m*=1.+.12*min(dot(s,vec3(.33)),4.); col+=s*m; w+=m; } col/=w; }
  // le rai de lumière : point du rayon le plus proche de l'axe du projecteur, arrêté par ce qui est devant
  vec4 wp=uInv*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(wp.xyz/wp.w-uOeil); vec4 wq=uInv*vec4(vU*2.-1.,zb*2.-1.,1.); float tm=length(wq.xyz/wq.w-uOeil);
  vec3 w0=uOeil-uPos; float b=dot(d,uAxe), dd=dot(d,w0), e=dot(uAxe,w0), de=max(1.-b*b,.02); float s=0.;
  float tc=(b*e-dd)/de; for(float i=0.;i<5.;i++){ float t=clamp(tc+(i-2.+ign(gl_FragCoord.xy)-.5)*.42,.05,tm); vec3 p=uOeil+d*t; float ax=dot(p-uPos,uAxe), ra=length(p-uPos-uAxe*ax)/(max(ax,.1)*tan(acos(uCone+.03))); s+=exp(-ra*ra*3.2)*step(0.,ax)/(1.+ax*ax*.16)*(.62+.55*n3(p*1.7+vec3(uT*.05,-uT*.03,0.)))*smoothstep(tm+.15,tm-.5,t); }
  col+=vec3(.95,.82,.66)*s*.075*uBrume*uSoir;
  col=mix(col,vec3(.010,.028,.105),(1.-exp(-max(z-3.,0.)*.045))*uBrume);
  col+=texture2D(uHalo,vU).rgb*.16;
  vec2 q=vU-.5; q.x*=min(uTaille.x/uTaille.y,1.4); col*=1.-dot(q,q)*.62;
  col*=mix(1.,.16,smoothstep(uVoile.y,uVoile.x,vU.x)*uVoile.w)*mix(1.,.26,uVoile.z>0.?smoothstep(uVoile.z,uVoile.z*.45,vU.y):0.); col*=uNoir; col=ton(col*uExpo);
  // étalonnage : ombres tirées vers le bleu, hautes lumières gardées chaudes
  float l=dot(col,vec3(.3,.6,.1)); col=mix(col,col*vec3(.90,.97,1.16)+vec3(.0,.004,.018),1.-smoothstep(0.,.42,l)); col=mix(vec3(l),col,1.04);
  col=pow(max(col,0.),vec3(1./2.2)); float gr=h1(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233))*.013+fract(uT*7.3)); col+=(gr-.5)*uGrain*(1.-.5*l);
  gl_FragColor=vec4(col,1.); }`;
const F_HALO = `precision highp float; varying vec2 vU; uniform sampler2D uImg; uniform vec2 uPas; uniform float uSeuil;
void main(){ vec3 s=vec3(0.); float w=0.; for(float i=-5.;i<=5.;i++){ float k=exp(-i*i*.11); vec3 c=min(texture2D(uImg,vU+uPas*i).rgb,vec3(12.)); if(uSeuil>0.) c*=smoothstep(uSeuil,uSeuil*2.6,max(c.r,max(c.g,c.b))); s+=c*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`;

export async function creer(canvas, { petit = innerWidth < 760, console: avecConsole = true, lettres = true } = {}) {
  const base = new URL('..', import.meta.url);
  const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
  R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.autoClear = true; R.setClearColor(0x04102e, 1); R.info.autoReset = false;
  const donnees = avecConsole || lettres ? await Promise.all([fetch(new URL('data/console.json', base)).then(r => r.json()), fetch(new URL('data/console.bin', base)).then(r => r.arrayBuffer())]) : null;

  // bruit : G en (x,y) vaut R en (x-37, y-239), pour lire deux tranches d'un coup
  const nb = 256, Y = new Float32Array(nb * nb); let g = 1234567; for (let i = 0; i < Y.length; i++) { g = (g * 1103515245 + 12345) & 0x7fffffff; Y[i] = g / 0x7fffffff; }
  const br = new Uint16Array(nb * nb * 4), hf = v => { if (v <= 0) return 0; let e = Math.floor(Math.log2(v)); if (e < -14) return Math.round(v / 2 ** -24); return ((e + 15) << 10) | Math.min(1023, Math.round((v / 2 ** e - 1) * 1024)); };
  for (let y = 0; y < nb; y++) for (let x = 0; x < nb; x++) { const i = (y * nb + x) * 4; br[i] = hf(Y[((y + 239) % nb) * nb + (x + 37) % nb]); br[i + 1] = hf(Y[y * nb + x]); br[i + 3] = 15360; }
  const bruit = new T.DataTexture(br, nb, nb, T.RGBAFormat, T.HalfFloatType); bruit.wrapS = bruit.wrapT = T.RepeatWrapping; bruit.magFilter = bruit.minFilter = T.LinearFilter; bruit.needsUpdate = true;

  const cam = new T.PerspectiveCamera(35, 1, .012, 26), camO = new T.PerspectiveCamera(62, 1, 1.2, 9.5), camH = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const TO = petit ? 1024 : 2048, rtO = new T.WebGLRenderTarget(TO, TO), rtH = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType });
  rtO.depthTexture = new T.DepthTexture(TO, TO, T.UnsignedIntType); rtO.depthTexture.minFilter = rtO.depthTexture.magFilter = T.NearestFilter;
  camO.position.copy(POS); camO.lookAt(VISE); camO.updateMatrixWorld(); camO.updateProjectionMatrix();
  const axe = VISE.clone().sub(POS).normalize();
  const essence = (o, e) => { const b = BOIS[e]; o[0].set(...b[0]); o[1].set(...b[1]); o[2].set(b[2][0], b[2][1], b[2][2]); o[3].set(b[2][3], e === 'bouleau' ? 1 : 0, 0); };
  const uB = Array.from({ length: 12 }, () => new T.Vector3()); essence(uB, 'chene'); essence(uB.slice(6), 'chene');
  const U = {
    uBruit: { value: bruit }, uPos: { value: POS }, uAxe: { value: axe }, uCone: { value: .925 }, uSoir: { value: 1 }, uOmbre: { value: rtO.depthTexture }, uDessus: { value: rtH.texture },
    uVOmbre: { value: new T.Matrix4().multiplyMatrices(camO.projectionMatrix, camO.matrixWorldInverse) }, uPlan: { value: new T.Vector2(camO.near, camO.far) }, uTanO: { value: Math.tan(camO.fov * Math.PI / 360) },
    uCadreH: { value: new T.Vector4(0, 0, 2.6, 3) }, uTaps: { value: petit ? 7 : 18 }, uOeil: { value: cam.position }, uB: { value: uB }, uFront: { value: new T.Vector4(1, 0, 0, -99) }, uTour: { value: new T.Matrix4() }, uAmb: { value: .62 }, uRelief: { value: 1.1 }, uCoupe: { value: new T.Vector4(0, 1, 0, 99) }
  };
  const S = new T.Scene(), proj = v => v.replaceAll('PROJ', 'projectionMatrix*viewMatrix');
  const matiere = (v, f, u = {}) => { const m = new T.ShaderMaterial({ vertexShader: proj(v), fragmentShader: f, uniforms: { ...U, ...u } }); m.extensions = {}; return m; };
  const F_PROF = 'void main(){ gl_FragColor=vec4(1.); }', COUPE = 'varying vec4 vI; uniform vec4 uCoupe;', F_HAUT = 'varying vec3 vW; void main(){ gl_FragColor=vec4((3.-vW.y)/3.,0.,0.,1.); }';
  const objets = []; // {mesh, normal, prof, haut}
  const poser = (geo, v, f, u) => { const k = v === V_PLANCHE, j = 'if(vI.z>.5&&dot(vW,uCoupe.xyz)>uCoupe.w) discard;', n = matiere(v, f, u), p = matiere(v, k ? COUPE + 'varying vec3 vW; ' + F_PROF.replace('{', '{' + j) : F_PROF, u), h = matiere(v, k ? COUPE + F_HAUT.replace('{', '{' + j) : F_HAUT, u); p.side = h.side = T.DoubleSide; const m = new T.Mesh(geo, n); m.frustumCulled = false; S.add(m); objets.push({ m, n, p, h }); return m; };

  // --- le décor : sol, congé, fond, d'une seule feuille
  const uLet = { value: Array.from({ length: 5 }, () => new T.Vector4(0, -9, 0, .001)) };
  const cvM = document.createElement('canvas'); cvM.width = petit ? 1024 : 2048; cvM.height = cvM.width / 2; const cxM = cvM.getContext('2d'); const texM = new T.CanvasTexture(cvM); texM.colorSpace = ''; texM.anisotropy = 4;
  const uDec = { uLet, uMot: { value: texM }, uMotC: { value: new T.Vector4(0, 1.5, 4, 2) }, uMotF: { value: 0 }, uNappe: { value: new T.Vector4(.3, 1.0, 2.1, .95) } };
  let decor;
  { const prof = [[14, 0, 0, 1], [-1.35, 0, 0, 1]], r = 1.5, z0 = -1.35; for (let i = 1; i <= 20; i++) { const a = i / 20 * Math.PI / 2; prof.push([z0 - Math.sin(a) * r, r - Math.cos(a) * r, Math.sin(a), Math.cos(a)]); } prof.push([z0 - r, 7, 1, 0]);
    const p = [], n = [], k = []; for (const [z, y, nz, ny] of prof) for (const x of [-18, 18]) { p.push(x, y, z); n.push(0, ny, nz); }
    for (let i = 0; i < prof.length - 1; i++) { const a = i * 2; k.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); G.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); G.setAttribute('iPiece', new T.BufferAttribute(new Float32Array(p.length / 3).fill(-1), 1)); G.setIndex(k);
    decor = poser(G, V_DECOR, F_DECOR, uDec); }

  let J, lettresM = null, consoleM = null; const pp = [], pq = [];
  if (donnees) {
    J = donnees[0]; const bin = donnees[1], n = J.nv; let o = 0;
    const P = new Int16Array(bin, 0, n * 4); o = n * 8; const N = new Int8Array(bin, o, n * 4); o += n * 4; const I = new Uint16Array(bin, o, J.ni); o += J.ni * 2; o += (4 - o % 4) % 4;
    const LP = new Int16Array(bin, o, J.nl * 4); o += J.nl * 8; const LN = new Int8Array(bin, o, J.nl * 4);
    const eclater = (P, n, k) => { const p = new Float32Array(n * 3), i = new Float32Array(n); for (let a = 0; a < n; a++) { for (let c = 0; c < 3; c++) p[a * 3 + c] = P[a * 4 + c] / k; i[a] = P[a * 4 + 3]; } return [new T.BufferAttribute(p, 3), new T.BufferAttribute(i, 1)]; };
    if (avecConsole) {
      const G = new T.BufferGeometry(), [p, i] = eclater(P, n, 40); G.setAttribute('position', p); G.setAttribute('iPiece', i); G.setAttribute('aN', new T.BufferAttribute(N, 4, true)); G.setIndex(new T.BufferAttribute(I, 1));
      const nn = J.noms.length; for (let i = 0; i < nn; i++) { pp.push(new T.Vector4(0, 0, 0, 1)); pq.push(new T.Quaternion()); }
      consoleM = poser(G, V_CONSOLE(nn), FBOIS, { uPp: { value: pp }, uPq: { value: pq }, uRc: { value: J.rep.map(r => new T.Vector4(r[0], r[1], r[2], r[6] * 3 + r[7])) }, uRi: { value: J.rep.map((r, i) => new T.Vector4(i * 1.37 + 2, J.genre[i], 0, 0)) } });
    }
    if (lettres) { const G = new T.BufferGeometry(), [p, i] = eclater(LP, J.nl, 8000); G.setAttribute('position', p); G.setAttribute('iPiece', i); const a = new Float32Array(J.nl * 3); for (let k = 0; k < J.nl; k++) for (let c = 0; c < 3; c++) a[k * 3 + c] = LN[k * 4 + c] / 127; G.setAttribute('normal', new T.BufferAttribute(a, 3)); lettresM = poser(G, V_DECOR, F_DECOR, uDec); }
  }

  // --- les planches : une boîte aux arêtes cassées, répétée ; longueur, épaisseur, largeur libres
  const inst = {}; let planchesM;
  { const c = [], k = [], n = [], ix = []; const id = {};
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) for (const u of [1, -1]) for (const v of [1, -1]) { const q = [0, 0, 0]; q[a] = s; q[(a + 1) % 3] = u; q[(a + 2) % 3] = v; id[[a, ...q]] = c.length / 3; c.push(...q); const w = [1, 1, 1]; w[a] = 0; k.push(...w); const m = [0, 0, 0]; m[a] = s; n.push(...m); }
    const tri = (A, B, C) => { const f = i => { const o = [0, 1, 2].map(j => c[i * 3 + j] * (10 - k[i * 3 + j])); return o; }, a = f(A), b = f(B), d = f(C), u = b.map((x, i) => x - a[i]), v = d.map((x, i) => x - a[i]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; (w[0] * a[0] + w[1] * a[1] + w[2] * a[2] > 0) ? ix.push(A, B, C) : ix.push(A, C, B); };
    const quad = (a, b, d, e) => { tri(a, b, d); tri(b, e, d); };
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const m = (u, v) => { const q = [0, 0, 0]; q[a] = s; q[(a + 1) % 3] = u; q[(a + 2) % 3] = v; return id[[a, ...q]]; }; quad(m(1, 1), m(1, -1), m(-1, 1), m(-1, -1)); }
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, d = (a + 2) % 3; for (const s of [1, -1]) for (const t of [1, -1]) { const m = (x, w) => { const q = [0, 0, 0]; q[a] = w; q[b] = s; q[d] = t; return id[[x, ...q]]; }; quad(m(b, 1), m(b, -1), m(d, 1), m(d, -1)); } }
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) tri(id[[0, x, y, z]], id[[1, x, y, z]], id[[2, x, y, z]]);
    const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(c), 3)); G.setAttribute('coin', new T.BufferAttribute(new Float32Array(c), 3)); G.setAttribute('creux', new T.BufferAttribute(new Float32Array(k), 3)); G.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); G.setIndex(ix);
    for (const [nom, t] of [['iC', 3], ['iD', 3], ['iQ', 4], ['iS', 4]]) { inst[nom] = new T.InstancedBufferAttribute(new Float32Array(NP * t), t); inst[nom].setUsage(35048); G.setAttribute(nom, inst[nom]); }
    G.instanceCount = 0; planchesM = poser(G, V_PLANCHE, FBOIS, {}); inst.G = G; }

  // --- la poussière de bois
  const nPou = petit ? 420 : 1100, uPt = { uT: { value: 0 }, uH: { value: 900 }, uMise: { value: new T.Vector4(2, .02, 10, 0) }, uPou: { value: 1 } }; let poussiere;
  { const a = new Float32Array(nPou * 3); for (let i = 0; i < a.length; i++) a[i] = Y[(i * 7 + 11) % Y.length]; const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(a, 3));
    const m = matiere(`uniform float uT,uH,uPou; uniform vec4 uMise; varying float vA; ${FAISCEAU} uniform vec3 uCentre;
      void main(){ vec3 s=position, b=vec3(4.6,3.2,4.2), p; float k=fract(s.x*91.7+s.y*37.1); p.x=s.x+uT*.006*(k-.3)+.02*sin(uT*.21+s.z*40.); p.y=s.y-uT*.0045*(.4+k)+.02*sin(uT*.17+s.x*50.); p.z=s.z+.02*sin(uT*.13+s.y*60.);
        p=(fract(p-uCentre/b+.5)-.5)*b+uCentre; vec4 v=viewMatrix*vec4(p,1.); float z=-v.z; gl_Position=projectionMatrix*v;
        float t=(.0006+.0016*k*k*k)*uH/max(z,.02)*1.4, c=abs((z-uMise.x)/z*uMise.y)*uMise.z*1.3; c=min(c,uH*.018); float d=t+c; gl_PointSize=clamp(d,1.,uH*.03);
        vA=cone(p)*min(1.,t*t/(d*d)*2.2+.012)*smoothstep(.03,.16,z)*step(.004,p.y)*uPou; if(vA<.002) gl_Position=vec4(2.); }`,
      `precision highp float; varying float vA; uniform float uSoir; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; gl_FragColor=vec4(vec3(1.,.82,.58)*2.6*vA*uSoir*smoothstep(1.,.55,r),1.); }`, { ...uPt, uCentre: { value: new T.Vector3() } });
    m.transparent = true; m.depthWrite = false; m.blending = T.AdditiveBlending; poussiere = new T.Points(G, m); poussiere.frustumCulled = false; poussiere.renderOrder = 9; S.add(poussiere); }

  // --- sorties
  const plein = new T.Mesh(new T.PlaneGeometry(2, 2)); plein.frustumCulled = false; const SP = new T.Scene(); SP.add(plein); const camP = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mP = (f, u) => new T.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, blending: T.NoBlending });
  let rt, rh1, rh2, W = 0, H = 0, dpr = 1;
  const uF = { ...U, uImg: { value: null }, uProf: { value: null }, uHalo: { value: null }, uTaille: { value: new T.Vector2() }, uPl: { value: new T.Vector2(cam.near, cam.far) }, uInv: { value: new T.Matrix4() }, uMise: uPt.uMise, uT: uPt.uT, uDof: { value: petit ? 9 : 30 }, uBrume: { value: 1 }, uNoir: { value: 1 }, uGrain: { value: .04 }, uExpo: { value: 2.0 }, uVoile: { value: new T.Vector4(0, .001, -1, 0) } };
  const mF = mP(F_FINAL, uF), uHa = { uImg: { value: null }, uPas: { value: new T.Vector2() }, uSeuil: { value: 0 } }, mH = mP(F_HALO, uHa);
  const passe = (m, cible) => { plein.material = m; R.setRenderTarget(cible); R.render(SP, camP); };

  const A = {
    T, R, U, J, cam, petit, pp, pq, inst, uF, uDec, objets, bruit: Y, tour: U.uTour.value,
    montrer({ console: c = true, planches: p = true, lettres: l = true }) { if (consoleM) consoleM.visible = c; planchesM.visible = p; if (lettresM) lettresM.visible = l; },
    taille(w, h, d) { const nw = Math.max(2, Math.round(w * d)), nh = Math.max(2, Math.round(h * d)); if (nw === W && nh === H) return; W = nw; H = nh; dpr = d; R.setPixelRatio(1); R.setSize(W, H, false);
      rt?.dispose(); rt?.depthTexture?.dispose(); rh1?.dispose(); rh2?.dispose();
      rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: petit ? 2 : 4 }); rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.NearestFilter;
      const o = { type: T.HalfFloatType, depthBuffer: false }; rh1 = new T.WebGLRenderTarget(W >> 2, H >> 2, o); rh2 = new T.WebGLRenderTarget(W >> 2, H >> 2, o); uF.uTaille.value.set(W, H); uPt.uH.value = H; },
    // pose : oeil et cible en mm, champ vertical en degrés, décalage du sujet dans l'image (-.5 à .5), point (mm), ouverture
    pose(p) { cam.aspect = W / H; cam.fov = p.champ; cam.position.set(...p.oeil).multiplyScalar(.001); cam.up.set(p.roule || 0, 1, 0); cam.lookAt(p.cible[0] * .001, p.cible[1] * .001, p.cible[2] * .001);
      cam.setViewOffset(W, H, -(p.dx || 0) * W, -(p.dy || 0) * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const m = p.point ? p.point * .001 : Math.hypot(...p.oeil.map((v, i) => v - p.cible[i])) * .001; uPt.uMise.value.set(m, p.ouv ?? 1.1, H * .014, 0);
      poussiere.material.uniforms.uCentre.value.copy(cam.position).addScaledVector(new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), 1.7); },
    essences(a, b) { essence(uB, a); essence(uB.slice(6), b); },
    front(x, y, z, d) { U.uFront.value.set(x, y, z, d); },
    lettres(tab) { tab.forEach((v, i) => uLet.value[i].set(v[0] / 1000, v[1] / 1000, v[2] / 1000, v[3] / 1000)); },
    mot(texte, x, y, larg, force = 1) { if (texte !== A._mot) { A._mot = texte; const w = cvM.width, h = cvM.height; cxM.fillStyle = '#000'; cxM.fillRect(0, 0, w, h); cxM.fillStyle = '#fff'; cxM.textAlign = 'center'; cxM.textBaseline = 'alphabetic'; let t = h * .9; cxM.font = `900 ${t}px Rokkitt`; const m = cxM.measureText(texte).width; t *= Math.min(1.5, w * .97 / m); cxM.font = `900 ${t}px Rokkitt`; cxM.fillText(texte, w / 2, h * .5 + t * .31); texM.needsUpdate = true; } uDec.uMotC.value.set(x / 1000, y / 1000, larg / 1000, larg / 2000); uDec.uMotF.value = force; },
    zone(x, z, r) { U.uCadreH.value.set(x / 1000, z / 1000, r / 1000, 3); },
    // pose une liste de planches ; e : échelle, sert aux planches qui arrivent ou s'en vont
    poser(L) { const { iC, iD, iQ, iS, G } = inst; const n = Math.min(L.length, NP); for (let i = 0; i < n; i++) { const b = L[i]; iC.setXYZ(i, ...b.c); iD.setXYZ(i, ...b.d); iQ.setXYZW(i, ...b.q); iS.setXYZW(i, b.s, b.t, b.g, b.v ?? 1); } iC.needsUpdate = iD.needsUpdate = iQ.needsUpdate = iS.needsUpdate = true; G.instanceCount = n; A.ombresOk = false; },
    ombresOk: false,
    rendre(t) { R.info.reset(); uPt.uT.value = t; camera_();
      const vue = k => { for (const o of objets) o.m.material = o[k]; };
      if (!A.ombresOk) { poussiere.visible = false; decor.visible = false; camO.fov = Math.acos(U.uCone.value) * 360 / Math.PI + 4; camO.updateProjectionMatrix(); U.uTanO.value = Math.tan(camO.fov * Math.PI / 360); U.uVOmbre.value.multiplyMatrices(camO.projectionMatrix, camO.matrixWorldInverse); vue('p'); R.setRenderTarget(rtO); R.render(S, camO); vue('h');
        const c = U.uCadreH.value; camH.left = -c.z; camH.right = c.z; camH.top = c.z; camH.bottom = -c.z; camH.near = 0; camH.far = 3.5; camH.position.set(c.x, 3, c.y); camH.up.set(0, 0, 1); camH.lookAt(c.x, 0, c.y); camH.updateProjectionMatrix(); camH.updateMatrixWorld(); R.setClearColor(0xffffff, 1); R.setRenderTarget(rtH); R.render(S, camH); R.setClearColor(0x04102e, 1); decor.visible = true; poussiere.visible = true; vue('n'); A.ombresOk = true; }
      R.setRenderTarget(rt); R.render(S, cam);
      uHa.uImg.value = rt.texture; uHa.uSeuil.value = 1.1; uHa.uPas.value.set(5.2 / W, 0); passe(mH, rh1); uHa.uImg.value = rh1.texture; uHa.uSeuil.value = 0; uHa.uPas.value.set(0, 5.2 / H); passe(mH, rh2);
      uF.uImg.value = rt.texture; uF.uProf.value = rt.depthTexture; uF.uHalo.value = rh2.texture; uF.uInv.value.copy(cam.projectionMatrix).invert().premultiply(cam.matrixWorld); passe(mF, null); },
    ratio: () => W / H,
    projeter(x, y, z, w, h) { const v = A._v ||= new T.Vector3(); v.set(x / 1000, y / 1000, z / 1000).applyMatrix4(U.uTour.value).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z]; }
  };
  const camera_ = () => {};
  return A;
}

// lettres : mots posés debout. renvoie [x, y, z, taille] par lettre
export function aligner(av, taille, x0, z, { serre = .93, lignes = null, y = 0 } = {}) {
  const o = []; const L = lignes || [av.map((_, i) => i)];
  L.forEach((l, k) => { const w = l.reduce((s, i) => s + av[i] * serre, 0) * taille; let x = x0 - w / 2; for (const i of l) { const a = av[i] * serre * taille; o[i] = [x + a / 2, y + (L.length - 1 - k) * taille * 1.06, z, taille]; x += a; } });
  return o;
}
