(function(){
  var d=document;
  var $=function(s,r){return (r||d).querySelector(s)};
  var $$=function(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))};
  var norm=function(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')};
  var escH=function(s){return s.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var HOY=new Date(); HOY.setHours(0,0,0,0);
  var views=$$('.view'), nav=$('#nav'), menuBtn=$('#menuBtn'), sp=$('#searchPanel'), q=$('#q'), searchBtn=$('#searchBtn');
  var first=true;

  function toast(msg){var t=d.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=msg;d.body.appendChild(t);setTimeout(function(){t.remove()},2200)}
  function selectNode(n){var r=d.createRange();r.selectNodeContents(n);var s=getSelection();s.removeAllRanges();s.addRange(r)}
  function copyText(text,node){
    var fallback=function(){if(node){selectNode(node);toast('Texto seleccionado: copialo con Ctrl+C')}else toast('No se pudo copiar')};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){toast('Copiado')}).catch(fallback)}else fallback();
  }

  /* ---------- navegación entre vistas ---------- */
  function closeMenu(){nav.classList.remove('open');menuBtn.setAttribute('aria-expanded','false')}
  function closeSearch(){sp.hidden=true;searchBtn.setAttribute('aria-expanded','false')}
  function openSearch(){sp.hidden=false;searchBtn.setAttribute('aria-expanded','true');closeMenu();renderResults();q.focus();q.select()}
  function show(){
    var id='';
    try{id=decodeURIComponent(location.hash.slice(1))}catch(_){}
    if(!id)id='inicio';
    var target=d.getElementById(id), view=target&&target.closest('.view');
    if(!view){view=$('#no-encontrada');target=view}
    views.forEach(function(v){v.classList.toggle('on',v===view)});
    $$('a',nav).forEach(function(a){
      var on=a.getAttribute('href')==='#'+view.getAttribute('data-nav');
      a.classList.toggle('on',on);
      if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    closeMenu();closeSearch();
    if(target.tagName==='DETAILS')target.open=true;
    if(target===view){
      window.scrollTo(0,0);
      if(!first){var h=$('h1',view);if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}}
    }else{
      target.scrollIntoView();
    }
    first=false;
  }
  window.addEventListener('hashchange',show);
  menuBtn.addEventListener('click',function(){var o=nav.classList.toggle('open');menuBtn.setAttribute('aria-expanded',o);if(o)closeSearch()});

  /* ---------- buscador ---------- */
  var IDX=[];
  try{IDX=JSON.parse($('#idx').textContent)}catch(_){}
  function renderResults(){
    var box=$('#qres'), raw=q.value.trim(), term=norm(raw);
    $('#qhint').hidden=!!term;
    if(!term){box.innerHTML='';return}
    var toks=term.split(/\s+/);
    var score=function(e){var t=norm(e.t);return (t===term?8:0)+(t.indexOf(term)===0?4:0)+(t.indexOf(term)>-1?2:0)+(e.k.indexOf(term)>-1?1:0)};
    var hits=IDX.filter(function(e){
      if(!e.w)e.w=e.k.split(/[^a-z0-9]+/);
      return toks.every(function(t){return e.w.some(function(w){return w.indexOf(t)===0})});
    });
    hits.sort(function(a,b){return score(b)-score(a)});
    if(!hits.length){box.innerHTML='<p class="empty">No encontramos nada con «'+escH(raw)+'». Probá con otra palabra o <a href="#contacto">escribinos</a>.</p>';return}
    var max=14;
    box.innerHTML='<p class="rev">'+hits.length+(hits.length===1?' resultado':' resultados')+(hits.length>max?' · se muestran los primeros '+max:'')+'</p>'+
      hits.slice(0,max).map(function(e){return '<a class="res" href="'+e.h+'"><b>'+escH(e.t)+'</b><span>'+escH(e.s)+'</span></a>'}).join('');
  }
  searchBtn.addEventListener('click',function(){if(sp.hidden)openSearch();else closeSearch()});
  q.addEventListener('input',renderResults);
  q.addEventListener('keydown',function(e){if(e.key==='Enter'){var a=$('#qres a.res');if(a){e.preventDefault();a.click()}}});
  d.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&!sp.hidden){closeSearch();searchBtn.focus()}
    else if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(d.activeElement.tagName)){e.preventDefault();openSearch()}
  });

  /* ---------- filtros ---------- */
  function filterPubs(){
    var a=$('#fAnio').value,t=$('#fTipo').value,l=$('#fLinea').value,x=norm($('#fTexto').value.trim()),n=0,rows=$$('#pubList .pub');
    rows.forEach(function(r){
      var ok=(!a||r.getAttribute('data-anio')===a)&&(!t||r.getAttribute('data-tipo')===t)&&(!l||(' '+r.getAttribute('data-lineas')+' ').indexOf(' '+l+' ')>-1)&&(!x||r.getAttribute('data-txt').indexOf(x)>-1);
      r.hidden=!ok;if(ok)n++;
    });
    $('#pubCount').textContent=n+' de '+rows.length;
    $('#pubEmpty').hidden=n>0;
  }
  ['fAnio','fTipo','fLinea'].forEach(function(id){$('#'+id).addEventListener('change',filterPubs)});
  $('#fTexto').addEventListener('input',filterPubs);
  filterPubs();

  $$('[data-tema-f]').forEach(function(btn){btn.addEventListener('click',function(){
    var v=btn.getAttribute('data-tema-f'),n=0;
    $$('[data-tema-f]').forEach(function(b){b.setAttribute('aria-pressed',b===btn)});
    $$('#temaList .tema').forEach(function(r){var ok=!v||r.getAttribute('data-tipo')===v;r.hidden=!ok;if(ok)n++});
    $('#temaEmpty').hidden=n>0;
  })});

  /* ---------- convocatorias: las vencidas se ocultan solas ---------- */
  var abiertas=0;
  $$('[data-cierre]').forEach(function(c){
    var p=c.getAttribute('data-cierre').split('-'), f=new Date(+p[0],p[1]-1,+p[2]);
    var dias=Math.round((f-HOY)/864e5);
    if(dias<0){c.hidden=true;return}
    if(c.closest('#convList'))abiertas++;
    var ev=c.hasAttribute('data-ev');
    var s=$('.falta',c);
    if(s)s.textContent=dias===0?(ev?' · es hoy':' · cierra hoy'):dias===1?(ev?' · es mañana':' · cierra mañana'):' · faltan '+dias+' días';
  });
  $$('[data-conv-count]').forEach(function(e){e.textContent=abiertas});
  $('#convEmpty').hidden=abiertas>0;
  $$('.cur').forEach(function(g){g.nextElementSibling.hidden=$$('.conv',g).some(function(c){return !c.hidden})});
  $$('[data-vence]').forEach(function(e){var p=e.getAttribute('data-vence').split('-');e.hidden=new Date(+p[0],p[1]-1,+p[2])>=HOY});

  /* ---------- clics delegados ---------- */
  d.addEventListener('click',function(e){
    var t=e.target;
    if(!sp.hidden&&!t.closest('header.site')&&!t.closest('[data-open-search]'))closeSearch();
    var el;
    if((el=t.closest('[data-skip]'))){e.preventDefault();var m=$('#contenido');m.focus({preventScroll:true});m.scrollIntoView();return}
    if((el=t.closest('[data-open-search]'))){openSearch();return}
    if((el=t.closest('[data-q]'))){q.value=el.getAttribute('data-q');renderResults();q.focus();return}
    if((el=t.closest('a.res'))){if(el.getAttribute('href')===location.hash){e.preventDefault();show()}return}
    if((el=t.closest('[data-copy]'))){copyText(el.getAttribute('data-copy'),$('code',el.parentElement));return}
    if((el=t.closest('[data-copy-prev]'))){var pre=el.previousElementSibling;copyText(pre.textContent,pre);return}
    if((el=t.closest('[data-motivo]'))){$('#cTipo').value=el.getAttribute('data-motivo');return}
  });

  /* ---------- formulario de ejemplo ---------- */
  $('#cform').addEventListener('submit',function(e){
    e.preventDefault();
    var ok=['cNombre','cMail','cMsg'].every(function(id){return $('#'+id).value.trim()});
    $('#cOut').textContent=ok?'Formulario de ejemplo: en el sitio real la consulta llegará al correo del grupo.':'Completá nombre, correo y mensaje para enviar la consulta.';
  });

  /* ---------- interruptores del modelo ---------- */
  function toggle(btnId,cls,key){
    var b=$('#'+btnId);
    var set=function(on){d.body.classList.toggle(cls,on);b.setAttribute('aria-pressed',on);try{localStorage.setItem(key,on?'1':'0')}catch(_){}};
    b.addEventListener('click',function(){set(!d.body.classList.contains(cls))});
    try{if(localStorage.getItem(key)==='1')set(true)}catch(_){}
  }
  toggle('notesBtn','notes','grsiNotes');
  toggle('maqBtn','maq-on','grsiMaq');

  show();
})();

/* red de nodos viva de la portada: se acerca al cursor y un clic lanza una onda */
(function(){
  var hero=document.getElementById('hero'),c=document.getElementById('red'),b=document.getElementById('redBtn');
  if(!hero||!c||!c.getContext)return;
  /* nombres de los nodos naranja: vienen de contenido/sitio.yml (nodos_portada). El primero queda siempre encendido; los demás rotan */
  var NOMBRES=[];try{NOMBRES=JSON.parse(c.getAttribute('data-nombres'))||[]}catch(_){}
  var FU='600 14px Montserrat, Arial, sans-serif';
  var x=c.getContext('2d'),BG='#1D4036',LI='#4d8070',BR='#D38129',W=0,H=0,P=[],N=[],prox=0,m=null,ola=null,T=4,last=0,vis=false,raf=0;
  var quieto=matchMedia('(prefers-reduced-motion: reduce)').matches, on=!quieto;
  function nodos(){
    var r=7,R=function(){return (r=r*16807%2147483647)/2147483647};R();R();
    var paso=W<700?92:112,cols=Math.ceil(W/paso)+1,fil=Math.ceil(H/paso)+1;P=[];
    for(var j=0;j<fil;j++)for(var i=0;i<cols;i++)P.push({u:(i+(R()-.5)*.95)*paso,v:(j+(R()-.5)*.95)*paso,a:R()*6.3,k:.35+R()*.6,o:R(),s:0});
    /* los naranja van separados entre sí y fuera del texto */
    var ch=W<900,el=[],sep=ch?105:W<1300?125:170;
    P.slice().sort(function(a,b2){return a.o-b2.o}).forEach(function(p){
      if(el.length>=Math.min(12,NOMBRES.length)||p.v<34||p.v>H-(ch?26:34)||p.u<24||p.u>W-24)return;
      if(ch?p.v<H-165:p.u<Math.max(W*.6,W/2+90))return;
      if(p.u>W-(W>1160?(W-1080)/2+70:90)&&p.u<W-(W>1160?(W-1080)/2-30:0)&&p.v>H-90)return;
      if(el.every(function(q){return Math.hypot(p.u-q.u,p.v-q.v)>sep})){p.n=NOMBRES[el.length];el.push(p)}
    });
    N=el;prox=el.length;
  }
  function linea(a,b2,d,e,col,al){x.globalAlpha=al;x.strokeStyle=col;x.lineWidth=1.6;x.beginPath();x.moveTo(a,b2);x.lineTo(d,e);x.stroke()}
  function dibujar(){
    x.clearRect(0,0,W,H);
    var lim=W<700?120:148;
    P.forEach(function(p){
      p.x=p.u+Math.cos(T*p.k+p.a)*18;p.y=p.v+Math.sin(T*p.k*1.2+p.a)*16;
      if(m){var dx=m[0]-p.x,dy=m[1]-p.y,d=Math.hypot(dx,dy);if(d<190){var f=(1-d/190)*.35;p.x+=dx*f;p.y+=dy*f}}
    });
    var turno=N.length>1?N[1+Math.floor(T/2.8)%(N.length-1)]:null;
    N.forEach(function(p){
      var meta=!on||p===N[0]?1:m?Math.max(0,Math.min(1,(175-Math.hypot(p.x-m[0],p.y-m[1]))/75)):p===turno&&T/2.8%1<.78?1:0;
      p.s+=(meta-p.s)*(on?.12:1);
      /* si no entran todos los nombres, el nodo que se apagó solo toma el siguiente */
      if(p.s>.6)p.vio=1;
      if(on&&!m&&p!==N[0]&&p.vio&&p.s<.09){p.vio=0;if(N.length<NOMBRES.length){do{prox=(prox+1)%NOMBRES.length}while(N.some(function(q){return q.n===NOMBRES[prox]}));p.n=NOMBRES[prox]}}
    });
    for(var i=0;i<P.length;i++)for(var j=i+1;j<P.length;j++){
      var p=P[i],q=P[j],D=Math.hypot(p.x-q.x,p.y-q.y);if(D>lim)continue;
      linea(p.x,p.y,q.x,q.y,LI,1-D/(lim*1.06));
      var act=Math.max(p.s,q.s);if(on&&act>.05)linea(p.x,p.y,q.x,q.y,BR,act*(1-D/(lim*1.2)));
      if((i*7+j)%6===0){var g=(T*.42+i*.13)%1;x.globalAlpha=1;x.fillStyle=BR;x.beginPath();x.arc(p.x+(q.x-p.x)*g,p.y+(q.y-p.y)*g,2.3,0,7);x.fill()}
    }
    if(m)P.forEach(function(p){var D=Math.hypot(p.x-m[0],p.y-m[1]);if(D<165)linea(p.x,p.y,m[0],m[1],BR,1-D/190)});
    x.globalAlpha=1;
    P.forEach(function(p){
      var h=ola&&Math.abs(Math.hypot(p.x-ola[0],p.y-ola[1])-ola[2])<34;
      x.beginPath();x.arc(p.x,p.y,p.n?8+p.s*4:h?10:5,0,7);x.fillStyle=BG;x.fill();x.strokeStyle=h||p.n?BR:LI;x.lineWidth=p.n?3:2.6;x.stroke();
      if(p.n){x.beginPath();x.arc(p.x,p.y,2.5+p.s*2,0,7);x.fillStyle=BR;x.fill()}
    });
    /* rótulos: primero el más cercano; si uno taparía a otro, no se dibuja */
    var puestos=[];x.font=FU;x.textBaseline='middle';x.textAlign='left';
    N.filter(function(p){return p.s>.04}).sort(function(a,b2){return a===N[0]?-1:b2===N[0]?1:b2.s-a.s}).forEach(function(p){
      var w=x.measureText(p.n).width+24,h=30,cx=Math.max(8,Math.min(W-8-w,p.x-w/2)),rx,ry;
      /* prueba a la derecha, a la izquierda, arriba y abajo */
      var lugar=[[p.x+20,p.y-15],[p.x-20-w,p.y-15],[cx,p.y-50],[cx,p.y+20]].filter(function(o){
        return o[0]>=8&&o[0]+w<=W-8&&o[1]>=4&&o[1]+h<=H-4&&!puestos.some(function(r){return o[0]<r[0]+r[2]+6&&o[0]+w+6>r[0]&&o[1]<r[1]+36&&o[1]+36>r[1]});
      })[0];
      if(!lugar)return;rx=lugar[0];ry=lugar[1];
      puestos.push([rx,ry,w]);
      x.globalAlpha=p.s;x.fillStyle='#EFE4D8';x.beginPath();if(x.roundRect)x.roundRect(rx,ry,w,h,8);else x.rect(rx,ry,w,h);x.fill();
      x.fillStyle='#1D4036';x.fillText(p.n,rx+12,ry+16);
    });
    x.globalAlpha=1;
  }
  function cuadro(n){
    raf=0;if(!on||!vis)return;
    var dt=Math.min(.033,(n-last)/1000||.016);last=n;T+=dt;
    if(ola&&(ola[2]+=dt*420)>W)ola=null;
    dibujar();raf=requestAnimationFrame(cuadro);
  }
  function seguir(){if(on&&vis&&!raf)raf=requestAnimationFrame(cuadro)}
  function medir(){
    var r=c.getBoundingClientRect();if(!r.width)return;
    var k=Math.min(2,window.devicePixelRatio||1),nw=Math.round(r.width),nh=Math.round(r.height);
    if(nw===W&&nh===H)return;W=nw;H=nh;c.width=W*k;c.height=H*k;x.setTransform(k,0,0,k,0,0);nodos();dibujar();
  }
  function rotulo(){b.classList.toggle('off',!on);b.setAttribute('aria-label',on?'Pausar la animación':'Reproducir la animación')}
  function pos(e){var r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  hero.addEventListener('pointermove',function(e){m=on?pos(e):null});
  hero.addEventListener('pointerleave',function(){m=null});
  hero.addEventListener('pointerup',function(e){if(e.pointerType!=='mouse')m=null});
  hero.addEventListener('pointerdown',function(e){if(on&&!e.target.closest('button,a')){var q=pos(e);ola=[q[0],q[1],0]}});
  b.addEventListener('click',function(){on=!on;m=null;rotulo();if(on)seguir();else dibujar()});
  var tam=new ResizeObserver(medir);tam.observe(c);
  var ver=new IntersectionObserver(function(e){vis=e[e.length-1].isIntersecting;medir();seguir()});ver.observe(hero);
  rotulo();medir();
  if(document.fonts&&document.fonts.load)document.fonts.load(FU).then(function(){if(W)dibujar()}).catch(function(){});
})();
