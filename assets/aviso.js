/* Aviso de visitas para los sitios de www.ealvarez.cl distintos de la portada.
   Usa el mismo Web App de Google Apps Script que la portada (assets/app.js) y que
   scp-catalogue/visitas.js, de modo que el correo llega igual: al TERMINAR la visita,
   con duración, ubicación aproximada, procedencia y acciones del visitante.
   El asunto/cuerpo muestran la página como «[Nombre] /ruta/» en la fila «Página».

   Uso: <script src="/assets/aviso.js" defer></script>   (antes de </body>)
   - Un aviso por sesión de la pestaña y por página.
   - Excluye el equipo propio: abrir cualquier página del sitio con ?sinaviso=1
     (volver a incluirlo: ?sinaviso=0). Es la misma marca que usa la portada.
   - Excluye navegadores automatizados, robots y páginas incrustadas en otra (iframe),
     porque la portada ya informa lo que ocurre dentro de sus visores.
   - Páginas con acceso (usuario/contraseña): al ingresar, la página puede llamar
     window.avisoAcceso('usuario') y se envía el aviso en ese momento.
   - Agrega GoatCounter si la página aún no lo tiene. */
(function(){
  var AVISO_URL='https://script.google.com/macros/s/AKfycbzwYmgN5qj5qNDejY38aqwMOxs2HbSqZ7Re6oyy2qGHVBajT6RgyEgr70Ox9FnKtzwm/exec';
  var AVISO_GEO='https://ipwho.is/';
  var NOMBRES=[
    ['/noticias-usach','Noticias USACH'],
    ['/redactor-usach','Redactor USACH'],
    ['/redactor-umce','Redactor UMCE'],
    ['/mesa-usach','Mesa USACH'],
    ['/mesa-umce','Mesa UMCE'],
    ['/mesa','Mesa'],
    ['/projects/redes-rp4','Redes RP4'],
    ['/noticias-anteriores','Noticias anteriores'],
    ['/scp-catalogue','Catálogo SCP']
  ];
  function nombre(){
    var p=location.pathname.toLowerCase();
    for(var i=0;i<NOMBRES.length;i++){ if(p.indexOf(NOMBRES[i][0])===0) return NOMBRES[i][1]; }
    return window.AVISO_NOMBRE||'';
  }
  try{
    if(/[?&]sinaviso=1/.test(location.search)){ localStorage.setItem('eam-sin-aviso','1'); }
    if(/[?&]sinaviso=0/.test(location.search)){ localStorage.removeItem('eam-sin-aviso'); }
  }catch(e){}

  /* conteo (GoatCounter) si la página no lo trae */
  try{
    if(!document.querySelector('script[data-goatcounter]') && !localStorage.getItem('skipgc') && !localStorage.getItem('eam-sin-aviso')){
      var g=document.createElement('script');
      g.async=true; g.src='//gc.zgo.at/count.js';
      g.setAttribute('data-goatcounter','https://ealvarez.goatcounter.com/count');
      document.head.appendChild(g);
    }
  }catch(e){}

  try{
    if(window.top!==window.self) return;                       /* incrustada en otra página */
    if(localStorage.getItem('eam-sin-aviso')) return;          /* equipo propio */
    var KEY='eam-avisado-'+location.pathname;
    if(sessionStorage.getItem(KEY)) return;                    /* un aviso por sesión y página */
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
    window.eamVista=window.eamVista||anota;

    /* cambios de vista dentro de la página (aplicaciones de una sola página) */
    function hash(){ var h=(location.hash||'').slice(1,40); if(h) anota('Vista: '+h); }
    hash(); window.addEventListener('hashchange',hash);

    /* descargas y clics a sitios externos */
    document.addEventListener('click',function(ev){
      try{
        var a=ev.target&&ev.target.closest?ev.target.closest('a[href]'):null;
        if(!a) return;
        var h=a.getAttribute('href')||'';
        var t=(a.getAttribute('aria-label')||a.title||a.textContent||'').replace(/\s+/g,' ').trim().slice(0,40);
        if(/^mailto:/i.test(h)) anota('Clic: correo');
        else if(/\.(pdf|docx?|pptx?|xlsx?|zip|csv)([?#]|$)/i.test(h)) anota('Descarga: '+h.split('/').pop().split(/[?#]/)[0]);
        else if(/^https?:/i.test(h) && a.hostname!==location.hostname) anota('Clic: '+a.hostname.replace(/^www\./,'')+(t?' ('+t+')':''));
      }catch(e){}
    },true);

    fetch(AVISO_GEO,{cache:'no-store'})
      .then(function(r){ return r.json(); })
      .then(function(j){ if(j && j.success!==false) geo=j; })
      .catch(function(){});

    function acumular(){
      if(document.visibilityState==='visible') activo+=Date.now()-desde;
      desde=Date.now();
    }

    function enviar(motivo){
      if(enviado) return; enviado=true;
      acumular();
      try{ sessionStorage.setItem(KEY,'1'); }catch(e){}
      var nm=nombre();
      var d={
        pagina:(nm?'['+nm+'] ':'')+location.pathname+location.search,
        origen:document.referrer||'directo',
        idioma:navigator.language||'',
        pantalla:(screen.width||0)+'x'+(screen.height||0),
        agente:ua,
        duracion:Math.round(activo/1000),
        secciones:vistas.join(','),
        visita:n,
        motivo:motivo
      };
      if(geo){
        d.ip=geo.ip||'';
        d.ciudad=geo.city||'';
        d.region=geo.region||'';
        d.pais=geo.country||'';
        d.org=(geo.connection&&(geo.connection.org||geo.connection.isp))||'';
      }
      var qs=Object.keys(d).map(function(k){return k+'='+encodeURIComponent(d[k]);}).join('&');
      var url=AVISO_URL+'?'+qs;
      try{ if(navigator.sendBeacon && navigator.sendBeacon(url)) return; }catch(e){}
      try{ fetch(url,{method:'GET',mode:'no-cors',cache:'no-store',keepalive:true}).catch(function(){}); }catch(e){}
    }

    /* páginas con acceso: avisa en el momento de ingresar, con el usuario */
    window.avisoAcceso=function(usuario){
      try{
        anota('Ingresó: '+String(usuario||'').slice(0,40));
        setTimeout(function(){ enviar('acceso'); },1200);   /* da tiempo a la geolocalización */
      }catch(e){}
    };

    document.addEventListener('visibilitychange',function(){
      acumular();
      if(document.visibilityState==='hidden'){ salida=setTimeout(function(){ enviar('salida'); },15000); }
      else if(salida){ clearTimeout(salida); salida=null; }
    });
    window.addEventListener('pagehide',function(){ enviar('salida'); });
    setTimeout(function(){ enviar('2min'); },120000);
  }catch(e){}
})();
