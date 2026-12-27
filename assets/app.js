/* ==========================================================================
   Lógica principal: idioma (ES/EN), render de contenido, navegación,
   clústeres de publicaciones por línea de investigación.
   ========================================================================== */
(function(){
  var S=window.SITE;
  window.LANG = localStorage.getItem('eam-lang') || 'es';

  function T(k){ return (S.ui[k]||{})[window.LANG] || (S.ui[k]||{}).es || ''; }
  function L(obj){ return obj ? (obj[window.LANG]||obj.es||'') : ''; }
  function esc(s){ return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* ---------- índices (WoS / Scopus) ---------- */
  function pubBadges(venue){
    var key=(venue||'').split(',')[0].trim();
    var m=(window.JOURNAL_METRICS||{})[key];
    if(!m) return '';
    var html='';
    if(m.wif) html+='<span class="idx-badge wos"><i class="ti ti-circle-check" aria-hidden="true"></i>WoS IF '+m.wif+'</span>';
    if(m.sq) html+='<span class="idx-badge scopus"><i class="ti ti-circle-check" aria-hidden="true"></i>Scopus '+m.sq+(m.sjr?' (SJR)':'')+'</span>';
    return html;
  }

  /* ---------- i18n for static [data-i18n] nodes ---------- */
  function applyStatic(){
    document.querySelectorAll('[data-i18n]').forEach(function(el){
      el.textContent = T(el.getAttribute('data-i18n'));
    });
    document.documentElement.lang = window.LANG;
    document.querySelectorAll('.lang-toggle button').forEach(function(b){
      b.classList.toggle('active', b.getAttribute('data-lang')===window.LANG);
    });
  }

  function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}

  /* ---------- research lines (clickable clusters) ---------- */
  
function renderLines(){
    var g=document.getElementById('lines-grid');
    if(!g)return;
    g.innerHTML='';
    var IMG={conservacion:'conservacion',distritos:'distritos',redes:'network',salud:'gestion',
             energia:'energetica',lineas:'logistica',educacion:'educacion',decision:'decision'};
    S.researchLines.forEach(function(x){
      var count=(window.PUBLICATIONS||[]).filter(function(p){
        return (p[4]||[]).indexOf(x.topic)>=0;
      }).length;
      var card=el('div','line-card',
        '<div class="ic"><i class="ti ti-'+x.icon+'" aria-hidden="true"></i></div>'+
        '<h3>'+L(x.t)+'</h3><p>'+L(x.d)+'</p>'+
        '<span class="line-see">'+T('lines_see')+' ('+count+') <i class="ti ti-arrow-right" aria-hidden="true"></i></span>'
      );
      if(IMG[x.topic]){
        card.style.backgroundImage="url('assets/"+IMG[x.topic]+".jpg')";
        card.style.backgroundSize='cover';
        card.style.backgroundPosition='center';
      }
      card.setAttribute('role','button');
      card.setAttribute('tabindex','0');
      card.addEventListener('click',function(){ openCluster(x); });
      card.addEventListener('keydown',function(e){
        if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openCluster(x); }
      });
      g.appendChild(card);
    });
  }

  /* ---------- cluster modal (publications of a research line) ---------- */
  var cModal,cTitle,cCount,cBody;
  function ensureCluster(){
    if(cModal)return;
    cModal=document.getElementById('cluster-modal');
    cTitle=document.getElementById('cluster-title');
    cCount=document.getElementById('cluster-count');
    cBody=document.getElementById('cluster-body');
    document.getElementById('cluster-close').addEventListener('click',closeCluster);
    cModal.addEventListener('click',function(e){ if(e.target===cModal) closeCluster(); });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeCluster(); });
  }
  function openCluster(line){
    ensureCluster();
    cTitle.innerHTML='<i class="ti ti-'+line.icon+'" aria-hidden="true"></i> '+L(line.t);
    var pubs=(window.PUBLICATIONS||[]).filter(function(p){return (p[4]||[]).indexOf(line.topic)>=0;})
                                      .sort(function(a,b){return b[0]-a[0];});
    cCount.textContent=pubs.length+' '+T('cluster_count');
    cBody.innerHTML=pubs.map(function(p){
      var badges=pubBadges(p[3]);
      return '<div class="cpub">'+
             '<span class="cpub-y">'+p[0]+'</span>'+
             '<div class="cpub-b"><a class="cpub-t" href="'+window.pubLink(p[1])+'" target="_blank" rel="noopener">'+esc(p[1])+' <i class="ti ti-external-link" aria-hidden="true"></i></a>'+
             '<div class="cpub-m">'+(p[2]?esc(p[2])+' · ':'')+'<span class="venue">'+esc(p[3])+'</span></div>'+
             (badges?'<div class="idx-badges">'+badges+'</div>':'')+
             '</div>'+
             '</div>';
    }).join('');
    cBody.scrollTop=0;
    cModal.classList.add('open');
    document.body.style.overflow='hidden';
  }
  function closeCluster(){ if(cModal){ cModal.classList.remove('open'); document.body.style.overflow=''; } }

  /* ---------- trajectory ---------- */
  function tl(list){
    return list.map(function(x){
      return '<li><div class="yr">'+ (x.yr||'') +'</div><div class="tl-role">'+L(x.ti)+'</div>'+
             (x.desc?'<div class="desc">'+L(x.desc)+'</div>':'')+
             (x.note?'<div class="callout" style="margin-top:12px"><p>'+L(x.note)+'</p></div>':'')+'</li>';
    }).join('');
  }
 

function renderTrajectory(){
  var wrap=document.getElementById('traj-wrap');
  if(!wrap)return;

  wrap.innerHTML=
    '<div>'+
      '<h3 class="sub">'+T('traj_academic')+'</h3>'+
      '<ul class="tl">'+tl(S.academic)+'</ul>'+
      (S.institutes&&S.institutes.length?'<h3 class="sub" style="margin-top:34px">'+T('traj_inst')+'</h3>'+
      '<ul class="tl">'+tl(S.institutes)+'</ul>':'')+
    '</div>'+
    '<div>'+
      '<h3 class="sub">'+T('traj_mgmt')+'</h3>'+
      '<ul class="tl">'+tl(S.management)+'</ul>'+
      '<h3 class="sub" style="margin-top:34px">'+T('traj_edu')+'</h3>'+
      '<ul class="tl">'+tl(S.education)+'</ul>'+
    '</div>';
}


  /* ---------- research (projects) ---------- */
  function renderResearch(){
    var ir=document.getElementById('proj-ir'); if(ir){ ir.innerHTML='';
      S.projectsIR.forEach(function(p){
        ir.appendChild(el('div','proj-item proj-item-ir',
          '<div class="tagrow"><span class="code">'+p.code+'</span><span class="yrs">'+p.yrs+'</span></div>'+
          '<h3>'+L(p.t)+'</h3>'));
      });
    }
    var coi=document.getElementById('proj-coi'); if(coi){ coi.innerHTML='';
      (S.projectsCoI||[]).forEach(function(p){
        coi.appendChild(el('div','proj-item proj-item-coi',
          '<div class="tagrow"><span class="code">'+p.code+'</span><span class="yrs">'+p.yrs+'</span></div>'+
          '<h3>'+L(p.t)+'</h3>'+
          (p.lead?'<p class="lead-by">'+L(p.role||S.ui.research_leadby)+': '+p.lead+'</p>':'')));
      });
    }
  var intl=document.getElementById('proj-intl'); if(intl){ intl.innerHTML='';
  S.intlProjects.forEach(function(p){
    intl.appendChild(el('div','intl-card',
      (p.img?'<img class="intl-img" src="'+p.img+'" alt="" loading="lazy">':'')+
      '<div class="intl-content">'+
        '<div class="prog">'+p.prog+' · '+p.yrs+'</div>'+
        '<h3>'+L(p.t)+'</h3>'+
      '</div>'
    ));
  });
}
    var stats=document.getElementById('teach-stats'); if(stats){ stats.innerHTML='';
      S.teaching.forEach(function(s){
        if(s.pop==='graduates' && S.doctorGraduates){
          var scap='<svg viewBox="0 0 24 24" width="13" height="13" fill="#4285F4" aria-hidden="true"><path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3z"/><path d="M5 13.18v3.2C5 17.93 8.13 19 12 19s7-1.07 7-2.62v-3.2l-7 3.82-7-3.82z"/></svg>';
          var items=S.doctorGraduates.map(function(g){
            return '<div class="grad-item">'+
              '<div class="grad-n">'+esc(g.name)+'</div>'+
              '<div class="grad-p">'+esc(L(g.program))+'</div>'+
              '<div class="grad-a"><i class="ti ti-building-bank" aria-hidden="true"></i> '+esc(L(g.affil))+'</div>'+
              '<a class="grad-s" href="'+g.scholar+'" target="_blank" rel="noopener">'+scap+'Google Scholar</a>'+
            '</div>';
          }).join('');
          var d=el('div','stat has-pop',
            '<div class="num">'+s.n+'</div>'+
            '<div class="lbl">'+L(s.t)+
              ' <button type="button" class="grad-trigger" aria-label="'+esc(L(S.ui.grad_hint))+'"><i class="ti ti-users" aria-hidden="true"></i></button>'+
            '</div>'+
            '<div class="grad-pop" role="dialog" aria-label="'+esc(L(S.ui.grad_title))+'">'+
              '<div class="grad-h">'+esc(L(S.ui.grad_title))+'</div>'+items+
            '</div>');
          var trg=d.querySelector('.grad-trigger');
          trg.addEventListener('click',function(e){ e.stopPropagation(); d.classList.toggle('open'); });
          d.querySelector('.grad-pop').addEventListener('click',function(e){ e.stopPropagation(); });
          stats.appendChild(d);
        } else {
          stats.appendChild(el('div','stat','<div class="num">'+s.n+'</div><div class="lbl">'+L(s.t)+'</div>'));
        }
      });
      if(!window.__gradDocClose){
        window.__gradDocClose=true;
        document.addEventListener('click',function(){
          var o=document.querySelector('.stat.has-pop.open'); if(o) o.classList.remove('open');
        });
      }
    }
  }

  /* ---------- publications ---------- */

var pubFilter='all';

function renderPubs(){
  var host=document.getElementById('pub-list');
  if(!host)return;

  var shown=(window.PUBLICATIONS||[]).filter(function(p){
    return pubFilter==='all'||(p[4]||[]).indexOf(pubFilter)>=0;
  });

  host.innerHTML='';

  var lastYear=null;
  var tot=shown.length;
  var items=null;

  shown.forEach(function(p,i){

    if(p[0]!==lastYear){
      lastYear=p[0];

      var group=el('div','pub-group',
        '<div class="pub-year"><span class="y">'+p[0]+'</span></div>'+
        '<div class="pub-items"></div>'
      );

      host.appendChild(group);
      items=group.querySelector('.pub-items');
    }

    var badges=pubBadges(p[3]);

    items.appendChild(el('div','pub',
      '<div class="idx">'+(tot-i)+'</div>'+
      '<div class="body">'+
        '<div class="t"><a class="pub-t-link" href="'+window.pubLink(p[1])+'" target="_blank" rel="noopener">'+esc(p[1])+'</a></div>'+
        '<div class="m">'+(p[2]?esc(p[2])+' · ':'')+'<span class="venue">'+esc(p[3])+'</span></div>'+
        (badges?'<div class="idx-badges">'+badges+'</div>':'')+
      '</div>'
    ));
  });

  renderPubChart(shown);

  var c=document.getElementById('pub-count');
  if(c)c.textContent=shown.length+' '+T('pubs_count');
}

  /* ---------- grafico: publicaciones por año ---------- */
  function renderPubChart(shown){
    var box=document.getElementById('pub-chart'); if(!box)return;
    var all=window.PUBLICATIONS||[]; if(!all.length){box.innerHTML='';return;}
    var ys=all.map(function(p){return p[0];}), min=Math.min.apply(null,ys), max=Math.max.apply(null,ys);
    var cnt={}; shown.forEach(function(p){cnt[p[0]]=(cnt[p[0]]||0)+1;});
    var peak=1, y; for(y=min;y<=max;y++){ if((cnt[y]||0)>peak) peak=cnt[y]; }
    var cols=''; for(y=min;y<=max;y++){
      var n=cnt[y]||0, h=n?Math.max(4,Math.round(n/peak*100)):0;
      cols+='<div class="pc-col'+(n?'':' zero')+'" title="'+y+': '+n+'"><span class="pc-n">'+(n||'')+'</span><span class="pc-bar" style="height:'+h+'%"></span><span class="pc-y" data-y="'+y+'" data-s="'+String(y).slice(2)+'"></span></div>';
    }
    box.innerHTML='<div class="pc-head"><span class="pc-title">'+L({es:'Publicaciones por año',en:'Publications per year'})+'</span><span class="pc-total">'+shown.length+' '+L({es:'en total',en:'in total'})+'</span></div><div class="pc-plot" role="img" aria-label="'+L({es:'Gráfico de barras de publicaciones por año',en:'Bar chart of publications per year'})+'">'+cols+'</div>';
  }
  function renderPubChips(){
    var bar=document.getElementById('pub-chips'); if(!bar)return; bar.innerHTML='';
    var mk=function(key,label){
      var b=el('button','chip'+(pubFilter===key?' active':''),label);
      b.addEventListener('click',function(){ pubFilter=key; renderPubChips(); renderPubs(); });
      return b;
    };
    bar.appendChild(mk('all',T('pubs_all')));
    Object.keys(window.PUB_TOPICS).forEach(function(k){ bar.appendChild(mk(k, L(window.PUB_TOPICS[k]))); });
    var c=el('span','pub-count'); c.id='pub-count'; bar.appendChild(c);
  }


/* ---------- contact ---------- */

function renderContact(){
  var c=S.contact;

  // Bloque azul inferior
  var html=
    '<div class="contact-left">'+
      '<span class="contact-tag">'+T('contact_tag')+'</span>'+
      '<h2 class="contact-name">Eduardo<br>Álvarez-Miranda</h2>'+
      '<div class="links-row">'+
        c.links.map(function(k){
          return '<a class="link-btn" href="'+k.url+'" target="_blank" rel="noopener" title="'+k.label+'" aria-label="'+k.label+'">'+
            (k.svg||'')+
            '<span>'+k.label+'</span>'+
          '</a>';
        }).join('')+
      '</div>'+
    '</div>'+

    '<div class="contact-right">'+
      '<h2 class="contact-heading">'+T('contact_title')+'</h2>'+
      '<ul class="contact-list">'+

        '<li>'+
          '<span class="k">'+T('contact_email_p')+'</span>'+
          '<span class="contact-value"><a href="mailto:'+c.emailPersonal+'">'+c.emailPersonal+'</a></span>'+
        '</li>'+

        '<li>'+
          '<span class="k">'+T('contact_email_i')+'</span>'+
          '<span class="contact-value"><a href="mailto:'+c.emailInst+'">'+c.emailInst+'</a></span>'+
        '</li>'+

        '<li>'+
          '<span class="k">'+T('contact_inst')+'</span>'+
          '<span class="contact-value">'+L(c.institution)+'</span>'+
        '</li>'+

        '<li>'+
          '<span class="k">'+T('contact_loc')+'</span>'+
          '<span class="contact-value">'+L(c.location)+'</span>'+
        '</li>'+

      '</ul>'+
    '</div>';

  // Insertar bloque azul inferior
  var box=document.getElementById('contact-info');
  if(box) box.innerHTML=html;

  // Contacto horizontal superior
  var top=document.getElementById('contact-top');
  if(top) top.innerHTML=
    '<div class="contact-top-data">'+
      '<div><span><i class="ti ti-mail"></i> '+T('contact_email_p')+'</span><strong><a href="mailto:'+c.emailPersonal+'">'+c.emailPersonal+'</a></strong></div>'+
      '<div><span><i class="ti ti-building-bank"></i> '+T('contact_email_i')+'</span><strong><a href="mailto:'+c.emailInst+'">'+c.emailInst+'</a></strong></div>'+
      '<div><span><i class="ti ti-school"></i> '+T('contact_inst')+'</span><strong>'+L(c.institution)+'</strong></div>'+
      '<div><span><i class="ti ti-map-pin"></i> '+T('contact_loc')+'</span><strong>'+L(c.location)+'</strong></div>'+
    '</div>'+
    '<div class="contact-top-social">'+
      c.links.map(function(k){
        return '<a href="'+k.url+'" target="_blank" rel="noopener" title="'+k.label+'" aria-label="'+k.label+'">'+
          (k.svg||'')+
        '</a>';
      }).join('')+
    '</div>';

  // Iconos del footer
  var foot=document.getElementById('footer-links');
  if(foot){
    foot.innerHTML=c.links.map(function(k){
      return '<a href="'+k.url+'" target="_blank" rel="noopener" title="'+k.label+'" aria-label="'+k.label+'">'+
        (k.svg||'')+
      '</a>';
    }).join('');
  }
}


  /* ---------- render all ---------- */
  function renderAll(){
    applyStatic();
    renderLines();
    renderTrajectory();
    renderResearch();
    renderPubChips();
    renderPubs();
    renderContact();
    if(window.ProjectsModule) window.ProjectsModule.render();
    if(window.ScholarModule) window.ScholarModule.render();
    if(window.ConstellationModule) window.ConstellationModule.render();
    if(window.CitasMapaModule) window.CitasMapaModule.render();
    if(window.NewsModule) window.NewsModule.render();
    if(window.AuthModule) window.AuthModule.render();
  }

  function setLang(lang){ window.LANG=lang; localStorage.setItem('eam-lang',lang); renderAll(); }

  function initNav(){
    var toggle=document.getElementById('nav-toggle');
    var links=document.getElementById('nav-links');
    if(toggle) toggle.addEventListener('click',function(){ links.classList.toggle('open'); });
    document.querySelectorAll('#nav-links a[href^="#"]').forEach(function(a){
      a.addEventListener('click',function(){ links.classList.remove('open'); });
    });
    document.querySelectorAll('.lang-toggle button').forEach(function(b){
      b.addEventListener('click',function(){ setLang(b.getAttribute('data-lang')); });
    });
  }

  function visitCounter(){
    var wrap=document.getElementById('visitas-wrap'), el=document.getElementById('visitas'); if(!el)return;
    /* Fuente: GoatCounter (la analitica que ya corre en el sitio). Reemplaza a
       counterapi.dev v1, descontinuada el 2026-08-07 (HTTP 410).
       BASE da continuidad con el ultimo valor mostrado por el contador anterior. */
    var BASE=10159;
    function pinta(total){ el.textContent=Number(total).toLocaleString('es-CL'); wrap.style.display=''; }
    var cached=null; try{cached=sessionStorage.getItem('eam-visitas');}catch(e){}
    if(cached){ pinta(cached); return; }
    fetch('https://ealvarez.goatcounter.com/counter/TOTAL.json?nc='+Date.now(),{cache:'no-store'})
      .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(j){
        var n=Number(j&&j.count);
        if(!isFinite(n)) return;
        var total=n+BASE;
        try{sessionStorage.setItem('eam-visitas',String(total));}catch(e){}
        pinta(total);
      })
      .catch(function(){});
  }

  /* Aviso por correo de cada visita. El envio lo hace un Web App de Google
     Apps Script (ver notificador-visitas/Codigo.gs).
     El correo sale al TERMINAR la visita, para poder informar cuanto duro.
     Se mide tiempo activo (con la pestana visible), no tiempo de reloj.
     La recoleccion esta declarada en el aviso de privacidad del pie.
     Para excluir un equipo propio: abrir el sitio con ?sinaviso=1
     Para volver a incluirlo:       abrir el sitio con ?sinaviso=0 */
  var AVISO_URL='https://script.google.com/macros/s/AKfycbzwYmgN5qj5qNDejY38aqwMOxs2HbSqZ7Re6oyy2qGHVBajT6RgyEgr70Ox9FnKtzwm/exec';
  var AVISO_GEO='https://ipwho.is/';
  function avisoVisita(){
    if(!AVISO_URL) return;
    try{
      if(/[?&]sinaviso=1/.test(location.search)){ localStorage.setItem('eam-sin-aviso','1'); }
      if(/[?&]sinaviso=0/.test(location.search)){ localStorage.removeItem('eam-sin-aviso'); }
      if(localStorage.getItem('eam-sin-aviso')) return;      /* equipo propio */
      if(sessionStorage.getItem('eam-avisado')) return;      /* un aviso por sesion */
      if(navigator.webdriver) return;                        /* navegador automatizado */
      var ua=navigator.userAgent||'';
      if(!ua||/bot|crawl|spider|slurp|headless|phantom|puppeteer|playwright|lighthouse|preview|monitor|scrape/i.test(ua)) return;

      var geo=null, enviado=false, salida=null;
      var activo=0, desde=Date.now();

      /* contador de visitas de este navegador */
      var n=1;
      try{
        n=(parseInt(localStorage.getItem('eam-visita-n'),10)||0)+1;
        localStorage.setItem('eam-visita-n',String(n));
      }catch(e){}

      /* secciones efectivamente vistas */
      var vistas=[];
      try{
        if(window.IntersectionObserver){
          var io=new IntersectionObserver(function(es){
            for(var i=0;i<es.length;i++){
              var id=es[i].target.id;
              if(es[i].isIntersecting && id && vistas.indexOf(id)<0) vistas.push(id);
            }
          },{threshold:0.4});
          Array.prototype.forEach.call(document.querySelectorAll('section[id]'),function(s){ io.observe(s); });
        }
      }catch(e){}

      /* Acciones del visitante (clics en enlaces, descargas, actividad en proyectos).
         Se agregan a 'secciones' y salen en el mismo correo. Con 'clave', la
         etiqueta se reemplaza en vez de repetirse (p. ej. tiempo en un proyecto). */
      var claves={};
      window.eamVista=function(label,clave){
        try{
          label=String(label||'').replace(/[,\r\n]+/g,' ').trim().slice(0,110);
          if(!label) return;
          if(clave && claves[clave]!=null){ vistas[claves[clave]]=label; return; }
          if(vistas.length>=24 || vistas.indexOf(label)>=0) return;
          vistas.push(label);
          if(clave) claves[clave]=vistas.length-1;
        }catch(e){}
      };
      document.addEventListener('click',function(ev){
        try{
          var a=ev.target&&ev.target.closest?ev.target.closest('a[href]'):null;
          if(!a) return;
          var h=a.getAttribute('href')||'';
          var t=(a.getAttribute('aria-label')||a.title||a.textContent||'').replace(/\s+/g,' ').trim().slice(0,40);
          if(/^mailto:/i.test(h)) window.eamVista('Clic: correo');
          else if(/^tel:/i.test(h)) window.eamVista('Clic: teléfono');
          else if(/\.(pdf|docx?|pptx?|xlsx?|zip)([?#]|$)/i.test(h)) window.eamVista('Descarga: '+h.split('/').pop().split(/[?#]/)[0]);
          else if(/^https?:/i.test(h) && a.hostname!==location.hostname) window.eamVista('Clic: '+a.hostname.replace(/^www\./,'')+(t?' ('+t+')':''));
        }catch(e){}
      },true);

      /* ubicacion aproximada; queda lista para cuando termine la visita */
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
        try{ sessionStorage.setItem('eam-avisado','1'); }catch(e){}
        var d={
          pagina:location.pathname+location.search,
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

      /* Cambiar de pestana no es irse: se espera 15 s por si vuelve.
         Cerrar o navegar fuera (pagehide) si es salida definitiva. */
      document.addEventListener('visibilitychange',function(){
        acumular();
        if(document.visibilityState==='hidden'){
          salida=setTimeout(function(){ enviar('salida'); },15000);
        } else if(salida){
          clearTimeout(salida); salida=null;
        }
      });
      window.addEventListener('pagehide',function(){ enviar('salida'); });

      /* red de seguridad: si sigue leyendo a los 2 min, avisar igual */
      setTimeout(function(){ enviar('2min'); },120000);
    }catch(e){}
  }

  document.addEventListener('DOMContentLoaded',function(){
    initNav();
    renderAll();
    visitCounter();
    avisoVisita();
    if(window.buildHero) window.buildHero(document.getElementById('hero-cake'));
  });
})();
