// Les horaires de la maison, à l'heure de Paris, quel que soit le fuseau du visiteur.
window.BasseMer=(function(){
  var JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
  var MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  // minutes : ouverture, fermeture, dernière arrivée
  var MIDI={nom:'midi',de:720,a:840,dernier:810},DIM={nom:'midi',de:720,a:870,dernier:840},SOIR={nom:'soir',de:1140,a:1320,dernier:1290};
  var SEMAINE=[[DIM],[],[MIDI,SOIR],[MIDI,SOIR],[MIDI,SOIR],[MIDI,SOIR],[MIDI,SOIR]];
  var EXCEPTIONS={'12-24':[MIDI],'12-25':[],'01-01':[]};
  function deux(n){return (n<10?'0':'')+n}
  function paris(){
    var p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
    return {iso:p.year+'-'+p.month+'-'+p.day,min:(+p.hour%24)*60+ +p.minute};
  }
  function date(iso){var a=iso.split('-');return new Date(Date.UTC(+a[0],a[1]-1,+a[2],12))}
  function isoDe(d){return d.getUTCFullYear()+'-'+deux(d.getUTCMonth()+1)+'-'+deux(d.getUTCDate())}
  function plus(iso,n){var d=date(iso);d.setUTCDate(d.getUTCDate()+n);return isoDe(d)}
  function valide(iso){return /^\d{4}-\d\d-\d\d$/.test(iso||'')&&isoDe(date(iso))===iso}
  function services(iso){return EXCEPTIONS[iso.slice(5)]||SEMAINE[date(iso).getUTCDay()]}
  function heure(m){var h=Math.floor(m/60),r=m%60;return h+' h'+(r?' '+deux(r):'')}
  function enLettres(iso,annee){var d=date(iso),n=d.getUTCDate();return JOURS[d.getUTCDay()]+' '+(n===1?'1er':n)+' '+MOIS[d.getUTCMonth()]+(annee?' '+d.getUTCFullYear():'')}
  function etat(){
    var n=paris(),s=services(n.iso),i;
    for(i=0;i<s.length;i++)if(n.min>=s[i].de&&n.min<s[i].a)return {ouvert:true,texte:'Ouvert, la cuisine sert jusqu’à '+heure(s[i].a)};
    for(i=0;i<s.length;i++)if(n.min<s[i].de)return {ouvert:false,texte:'Fermé, on '+(i||n.min>600?'rouvre':'ouvre')+' à '+heure(s[i].de)};
    for(var j=1;j<9;j++){var iso=plus(n.iso,j),t=services(iso);if(t.length)return {ouvert:false,texte:'Fermé, on rouvre '+(j===1?'demain':enLettres(iso).split(' ').slice(0,j>6?3:1).join(' '))+' à '+heure(t[0].de)}}
    return {ouvert:false,texte:'Fermé en ce moment'};
  }
  function afficher(){
    var e=etat(),n=paris();
    document.querySelectorAll('.etat').forEach(function(x){x.textContent=e.texte;x.dataset.ouvert=e.ouvert?'oui':'non'});
    var j=date(n.iso).getUTCDay();
    document.querySelectorAll('.horaires tr[data-jours]').forEach(function(r){r.classList.toggle('jour',r.dataset.jours.indexOf(j)>-1)});
    var m=date(n.iso).getUTCMonth();
    document.querySelectorAll('.mois').forEach(function(r){var c=r.children[m];if(c)c.classList.add('ici');var l=r.closest('.espece');if(l&&!l.classList.contains('tetes'))l.classList.toggle('hors',!c.classList.contains('oui'))});
    document.querySelectorAll('[data-mois]').forEach(function(x){x.textContent=(/^[ao]/.test(MOIS[m])?'d’':'de ')+MOIS[m]});
  }
  afficher();setInterval(afficher,30000);
  return {paris:paris,services:services,plus:plus,date:date,valide:valide,heure:heure,enLettres:enLettres,etat:etat,JOURS:JOURS,MOIS:MOIS};
})();
