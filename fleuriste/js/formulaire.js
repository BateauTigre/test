/* Formulaires de démonstration : tout reste dans la page, rien n'est envoyé ni enregistré. */
(function(){
  var j=new Date();j.setDate(j.getDate()+1);
  var iso=j.getFullYear()+'-'+('0'+(j.getMonth()+1)).slice(-2)+'-'+('0'+j.getDate()).slice(-2);
  document.querySelectorAll('input[type=date]').forEach(function(d){d.min=iso});
  document.querySelectorAll('form[data-demo]').forEach(function(f){
    f.noValidate=true;
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var premier=null;
      f.querySelectorAll('.erreur').forEach(function(x){x.remove()});
      f.querySelectorAll('[aria-invalid]').forEach(function(x){x.removeAttribute('aria-invalid')});
      f.querySelectorAll('input,select,textarea').forEach(function(c){
        if(c.validity.valid)return;
        var t=c.dataset.erreur||'Remplissez ce champ pour continuer.';
        if(c.type==='date'&&c.value)t='Choisissez une date à partir de demain.';
        var p=document.createElement('p');p.className='erreur';p.id=c.id+'-erreur';p.textContent=t;
        c.setAttribute('aria-invalid','true');c.setAttribute('aria-describedby',p.id);
        c.closest('.champ').appendChild(p);premier=premier||c;
      });
      if(premier){premier.focus();return}
      var r=f.querySelector('.reponse');
      r.hidden=false;r.innerHTML='';
      var a=document.createElement('strong');a.textContent='Démonstration : rien n’a été envoyé.';
      var b=document.createElement('span');b.textContent=' '+(f.dataset.demo||'');
      r.append(a,b);r.tabIndex=-1;r.focus();
    });
  });
})();
