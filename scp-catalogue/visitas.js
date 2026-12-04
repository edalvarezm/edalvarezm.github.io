/* Conteo y aviso de visitas del catálogo publicado en www.ealvarez.cl/scp-catalogue/.
   Replica el aviso por correo de assets/app.js (función avisoVisita) del sitio: el envío lo hace el
   mismo Web App de Google Apps Script, al terminar la visita, con la duración activa. Si cambia la
   dirección del Web App en assets/app.js, hay que cambiarla también aquí (AVISO_URL).
   - Un aviso por sesión del catálogo (clave propia, independiente del aviso de la portada).
   - Excluye el equipo propio igual que el sitio: abrir con ?sinaviso=1 (volver a incluirlo: ?sinaviso=0).
   - Excluye navegadores automatizados y robots.
   - En «secciones» informa lo que hizo el visitante en el catálogo: vistas (Catalogue, Glossary,
     Network, Methods), fichas abiertas, búsquedas, descargas y clics a sitios externos.
   El conteo de visitas lo hace GoatCounter (script al final de index.html), como en el resto del sitio. */
(function(){
  var AVISO_URL='https://script.google.com/macros/s/AKfycbzwYmgN5qj5qNDejY38aqwMOxs2HbSqZ7Re6oyy2qGHVBajT6RgyEgr70Ox9FnKtzwm/exec';
  var AVISO_GEO='https://ipwho.is/';
  try{
    if(/[?&]sinaviso=1/.test(location.search)){ localStorage.setItem('eam-sin-aviso','1'); }
    if(/[?&]sinaviso=0/.test(location.search)){ localStorage.removeItem('eam-sin-aviso'); }
    if(localStorage.getItem('eam-sin-aviso')) return;          /* equipo propio */
    if(sessionStorage.getItem('eam-avisado-scp')) return;      /* un aviso por sesión del catálogo */
    if(navigator.webdriver) return;                            /* navegador automatizado */
    var ua=navigator.userAgent||'';
    if(!ua||/bot|crawl|spider|slurp|headless|phantom|puppeteer|playwright|lighthouse|preview|monitor|scrape/i.test(ua)) return;

    var geo=null, enviado=false, salida=null, activo=0, desde=Date.now();
    var n=1;
    try{ n=(parseInt(localStorage.getItem('eam-visita-n'),10)||0)+1; localStorage.setItem('eam-visita-n',String(n)); }catch(e){}

    var vistas=[], claves={};
    function anota(label,clave){
      try{
        label=String(label||'').replace(/[,\r\n]+/g,' ').trim().slice(0,110);
        if(!label) return;
        if(clave && claves[clave]!=null){ vistas[claves[clave]]=label; return; }
        if(vistas.length>=24 || vistas.indexOf(label)>=0) return;
        vistas.push(label);
        if(clave) claves[clave]=vistas.length-1;
      }catch(e){}
    }
    var NOMBRE={catalogue:'Catálogo',glossary:'Glosario',network:'Red',methods:'Métodos'};
    function vista(){ var v=(location.hash||'#catalogue').slice(1); if(NOMBRE[v]) anota('Sección: '+NOMBRE[v]); }
    vista(); window.addEventListener('hashchange',vista);

    /* fichas abiertas */
    var fichas=[];
    function miraFicha(){
      var s=document.getElementById('sheet'), t=document.getElementById('sh-name');
      if(!s||!t){ setTimeout(miraFicha,1000); return; }
      new MutationObserver(function(){
        if(s.open && t.textContent){
          var nm=t.textContent.trim();
          if(fichas.indexOf(nm)<0){ fichas.push(nm); anota('Fichas ('+fichas.length+'): '+fichas.slice(-6).join(' | '),'fichas'); }
        }
      }).observe(s,{attributes:true,attributeFilter:['open']});
    }
    miraFicha();

    /* búsquedas (la última de cada pausa de escritura) */
    var busq=[], tb=null;
    document.addEventListener('input',function(ev){
      if(!ev.target||ev.target.id!=='q') return;
      clearTimeout(tb);
      tb=setTimeout(function(){
        var q=(ev.target.value||'').trim().slice(0,40);
        if(q.length>=2 && busq.indexOf(q)<0){ busq.push(q); anota('Búsquedas: '+busq.slice(-5).join(' | '),'busq'); }
      },1500);
    },true);

    /* descargas y clics */
    document.addEventListener('click',function(ev){
      try{
        var b=ev.target&&ev.target.closest?ev.target.closest('button[id^="dl-"]'):null;
        if(b){ anota('Descarga: '+b.id.replace('dl-','').toUpperCase()); return; }
        var a=ev.target&&ev.target.closest?ev.target.closest('a[href]'):null;
        if(!a) return;
        var h=a.getAttribute('href')||'';
        var t=(a.getAttribute('aria-label')||a.title||a.textContent||'').replace(/\s+/g,' ').trim().slice(0,40);
        if(/^mailto:/i.test(h)) anota('Clic: correo');
        else if(/^https?:/i.test(h) && a.hostname!==location.hostname) anota('Clic: '+a.hostname.replace(/^www\./,'')+(t?' ('+t+')':''));
      }catch(e){}
    },true);

    fetch(AVISO_GEO,{cache:'no-store'}).then(function(r){ return r.json(); })
      .then(function(j){ if(j && j.success!==false) geo=j; }).catch(function(){});

    function acumular(){ if(document.visibilityState==='visible') activo+=Date.now()-desde; desde=Date.now(); }
    function enviar(motivo){
      if(enviado) return; enviado=true; acumular();
      try{ sessionStorage.setItem('eam-avisado-scp','1'); }catch(e){}
      var d={ pagina:location.pathname+location.search, origen:document.referrer||'directo', idioma:navigator.language||'',
              pantalla:(screen.width||0)+'x'+(screen.height||0), agente:ua, duracion:Math.round(activo/1000),
              secciones:vistas.join(','), visita:n, motivo:motivo };
      if(geo){ d.ip=geo.ip||''; d.ciudad=geo.city||''; d.region=geo.region||''; d.pais=geo.country||'';
               d.org=(geo.connection&&(geo.connection.org||geo.connection.isp))||''; }
      var qs=Object.keys(d).map(function(k){ return k+'='+encodeURIComponent(d[k]); }).join('&');
      var url=AVISO_URL+'?'+qs;
      try{ if(navigator.sendBeacon && navigator.sendBeacon(url)) return; }catch(e){}
      try{ fetch(url,{method:'GET',mode:'no-cors',cache:'no-store',keepalive:true}).catch(function(){}); }catch(e){}
    }
    /* cambiar de pestaña no es irse: espera 15 s; cerrar o navegar fuera sí es salida */
    document.addEventListener('visibilitychange',function(){
      acumular();
      if(document.visibilityState==='hidden'){ salida=setTimeout(function(){ enviar('salida'); },15000); }
      else if(salida){ clearTimeout(salida); salida=null; }
    });
    window.addEventListener('pagehide',function(){ enviar('salida'); });
    setTimeout(function(){ enviar('2min'); },120000);              /* si sigue leyendo a los 2 min, avisa igual */
  }catch(e){}
})();

/* Contador público de visitas únicas del catálogo (GoatCounter: cada visitante cuenta una vez cada 8 horas, sin cookies;
   la cifra puede tener hasta 4 horas de retraso). Se agrega al final de la línea de versión de la cabecera. */
(function(){
  try{
    var url='https://ealvarez.goatcounter.com/counter/'+encodeURIComponent('/scp-catalogue/')+'.json';
    var n=null, intentos=0;
    function pon(){
      var m=document.getElementById('meta');
      if(!m||n===null) return false;
      if(!/Version/.test(m.textContent)) return false;
      if(document.getElementById('nvisitas')) return true;
      var s=document.createElement('span'); s.id='nvisitas';
      s.title='Unique visits counted by GoatCounter: each visitor counts once every 8 hours; no cookies are used.';
      s.textContent=' | '+n+' unique visits';
      m.appendChild(s); return true;
    }
    fetch(url,{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){
      if(!j||!j.count) return;
      n=j.count;
      if(!pon()){ var t=setInterval(function(){ if(pon()||++intentos>120) clearInterval(t); },500); }
    }).catch(function(){});
  }catch(e){}
})();
