
/* ==========================================================================
   Noticias de interés — una noticia por área de investigación.
   Lee assets/news.json y conserva la actualización automática.
   ========================================================================== */
(function(){
 var COL={
  conservacion:'#3047C7',
  distritos:'#1EA463',
  redes:'#E0552C',
  salud:'#D98A00',
  energia:'#3047C7',
  lineas:'#1EA463',
  educacion:'#E0552C'
};

  var IMG={
    conservacion:'conservacion-noticias.jpg',
    distritos:'distritos-noticias.jpg',
    redes:'network-noticias.jpg',
    salud:'gestion-noticias.jpg',
    energia:'energetica-noticias.jpg',
    lineas:'logistica-noticias.jpg',
    educacion:'educacion-noticias.jpg'
  };

  var LAB={
    es:{updated:'Actualizado',read:'Leer noticia'},
    en:{updated:'Updated',read:'Read news'}
  };

  var DATA=null;
  var loading=false;

  function LG(){
    return (window.LANG==='en')?'en':'es';
  }

  function esc(s){
    return String(s==null?'':s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  }

  function fmtDate(s){
    var p=String(s||'').split('-');
    var d=new Date(+p[0],(+p[1]||1)-1,+p[2]||1);
    try{
      return d.toLocaleDateString(
        LG()==='en'?'en-US':'es-CL',
        {day:'numeric',month:'short',year:'numeric'}
      );
    }catch(e){
      return s;
    }
  }

  function render(){
    var host=document.getElementById('news-grid');
    if(!host) return;

    if(!DATA){
      if(loading) return;
      loading=true;

      fetch('assets/news.json?nc='+Date.now(),{cache:'no-store'})
        .then(function(r){
          return r.json();
        })
        .then(function(j){
          DATA=j;
          loading=false;
          draw(host);
        })
        .catch(function(){
          loading=false;
          host.style.display='none';
        });

      return;
    }

    draw(host);
  }

  function draw(host){
    var L=LG();
    var lines=(window.SITE&&window.SITE.researchLines)||[];
    var byTopic={};

    (DATA.items||[]).forEach(function(it){
      byTopic[it.topic]=it;
    });

    var cards=lines.map(function(rl){
      var it=byTopic[rl.topic];
      if(!it) return '';

      var c=COL[rl.topic]||'#3047c7';
      var area=(rl.t&&(rl.t[L]||rl.t.es))||rl.topic;
      var img=IMG[rl.topic];
      var url=esc(it.url);

      return '<article class="news-card" style="--news-color:'+c+'">'+

        '<div class="news-image">'+
          (img?
            '<img src="'+esc(encodeURI('assets/'+img))+'" alt="'+esc(area)+'" loading="lazy">':
            ''
          )+
        '</div>'+

        '<div class="news-content">'+

          '<div class="news-meta">'+
            '<span class="news-area">'+esc(area)+'</span>'+
            (it.lang?
              '<span class="news-lang">'+esc(it.lang)+'</span>':
              ''
            )+
          '</div>'+

          '<a class="news-title" href="'+url+'" target="_blank" rel="noopener">'+
            esc(it.title)+
          '</a>'+

          '<div class="news-source">'+
            esc(it.source)+' · '+esc(it.date)+
          '</div>'+

          '<p class="news-summary">'+esc(it.summary||'')+'</p>'+

          '<a class="news-read" href="'+url+'" target="_blank" rel="noopener">'+
            LAB[L].read+' ↗'+
          '</a>'+

        '</div>'+
      '</article>';
    }).join('');

    host.classList.add('news-grid');
    host.innerHTML=cards;

    var up=document.getElementById('news-updated');
    if(up){
      up.textContent=LAB[L].updated+': '+fmtDate(DATA.updated);
    }

    host.style.display='';
  }

  window.NewsModule={render:render};
})();
