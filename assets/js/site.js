var yr=document.getElementById('yr');if(yr)yr.textContent=new Date().getFullYear();
(function(){var r=document.documentElement,b=document.getElementById('theme');
try{var s=localStorage.getItem('theme');if(s)r.dataset.theme=s}catch(e){}
b.onclick=function(){var d=r.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');r.dataset.theme=d==='dark'?'light':'dark';try{localStorage.setItem('theme',r.dataset.theme)}catch(e){}}})();
(function(){var q=document.getElementById('q');if(!q)return;var k='all',btns=document.querySelectorAll('.toolbar button');
function run(){var t=q.value.toLowerCase(),n=0;document.querySelectorAll('.pub').forEach(function(p){var ok=(k==='all'||p.dataset.kind===k)&&p.textContent.toLowerCase().indexOf(t)>-1;p.style.display=ok?'':'none';if(ok)n++});
document.querySelectorAll('#publist h3.year').forEach(function(h){var ol=h.nextElementSibling,any=[].some.call(ol.children,function(li){return li.style.display!=='none'});h.style.display=ol.style.display=any?'':'none'});
document.getElementById('none').style.display=n?'none':'block'}
q.oninput=run;btns.forEach(function(b){b.onclick=function(){btns.forEach(function(x){x.classList.remove('on')});b.classList.add('on');k=b.dataset.k;run()}})})();

/* Gallery: click a photo to view it full size */
(function(){
  var imgs=document.querySelectorAll('.gitem img');if(!imgs.length)return;
  imgs.forEach(function(img){img.addEventListener('click',function(){
    var cap=img.parentNode.querySelector('figcaption');
    var box=document.createElement('div');box.className='lightbox';box.setAttribute('role','dialog');box.setAttribute('aria-label','Photo');
    var big=document.createElement('img');big.src=img.src;big.alt=img.alt;
    var p=document.createElement('p');p.textContent=cap?cap.innerText.split(/\n+/).join(' · '):'';
    var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Close');x.textContent='×';
    box.appendChild(x);box.appendChild(big);box.appendChild(p);document.body.appendChild(box);x.focus();
    function close(){box.remove();document.removeEventListener('keydown',key)}
    function key(e){if(e.key==='Escape')close()}
    box.addEventListener('click',function(e){if(e.target!==big)close()});document.addEventListener('keydown',key);
  })});
})();

/* Research: clicking a topic fills the publication search with that word */
(function(){
  var q=document.getElementById('q');if(!q)return;
  document.querySelectorAll('a[data-q]').forEach(function(a){a.addEventListener('click',function(){
    var all=document.querySelector('.toolbar button[data-k="all"]');if(all)all.click();
    q.value=a.dataset.q;q.oninput();
  })});
  /* publications.html?q=Tuning opens the list already filtered (links from the Research and Home pages) */
  var m=location.search.match(/[?&]q=([^&]*)/);
  if(m){q.value=decodeURIComponent(m[1].replace(/\+/g,' '));q.oninput()}
})();

/* Teaching page: subject tabs (made from each <div class="spane">) and the level filter.
   teaching.html#process opens that subject. Without JavaScript every subject is shown. */
(function(){
  var list=document.querySelector('.stab-list');if(!list)return;
  var panes=[].slice.call(document.querySelectorAll('.spane')),btns=document.querySelectorAll('.cat-bar button'),f='all',cur=panes[0].id,tabs={};
  document.querySelector('.stabs').classList.add('js');
  panes.forEach(function(p){
    var t=document.createElement('button');t.type='button';t.setAttribute('role','tab');t.id='tab-'+p.id;t.setAttribute('aria-controls',p.id);
    t.innerHTML='<span>'+p.querySelector('h3').textContent+'</span><span class="n"></span>';
    t.addEventListener('click',function(){show(p.id,true)});
    t.addEventListener('keydown',function(e){var k=panes.indexOf(p)+(e.key==='ArrowDown'||e.key==='ArrowRight'?1:e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:0);
      if(k!==panes.indexOf(p)&&panes[k]){e.preventDefault();show(panes[k].id,true);tabs[panes[k].id].focus()}});
    p.setAttribute('aria-labelledby',t.id);list.appendChild(t);tabs[p.id]=t});
  function ok(c){return f==='all'||(f==='rich'&&c.dataset.rich==='1')||c.dataset.level.split(' ').indexOf(f)>-1}
  function show(id,push){cur=id;
    panes.forEach(function(p){var on=p.id===id;p.hidden=!on;tabs[p.id].setAttribute('aria-selected',on);tabs[p.id].tabIndex=on?0:-1;tabs[p.id].classList.toggle('on',on)});
    if(push&&history.replaceState)history.replaceState(null,'','#'+id);
    tabs[id].scrollIntoView({block:'nearest',inline:'nearest'});run()}
  function run(){var shown=0;
    panes.forEach(function(p){var n=0;p.querySelectorAll('.pc').forEach(function(c){var v=ok(c);c.hidden=!v;if(v)n++});
      tabs[p.id].querySelector('.n').textContent=n;tabs[p.id].classList.toggle('none',!n);if(p.id===cur)shown=n});
    document.getElementById('cat-none').style.display=shown?'none':'block'}
  btns.forEach(function(b){b.addEventListener('click',function(){btns.forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});f=b.dataset.f;run()})});
  var h=location.hash.slice(1);show(tabs[h]?h:cur,false);
  if(tabs[h])document.getElementById('courses').scrollIntoView();
})();

/* Course menu: close on outside click, on Escape, or after choosing a link */
(function(){
  var m=document.querySelector('details.cmenu');if(!m)return;
  document.addEventListener('click',function(e){if(m.open&&!e.target.closest('.cm-panel')&&!e.target.closest('.cmenu > summary'))m.open=false});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&m.open){m.open=false;m.querySelector('summary').focus()}});
  m.querySelectorAll('.cm-panel a').forEach(function(a){a.addEventListener('click',function(){m.open=false})});
})();

/* Control System Engineering reading progress (no server).
   Lessons a student marks as reviewed are kept in this browser's localStorage under "eee2510-reviewed".
   Used by: the "Mark as reviewed" box on each lesson, the Course menu (ticks, counter, filter)
   and the course home page (counter, ticks, "Continue" button). Only runs on pages with the Course menu. */
(function(){
  if(!document.querySelector('details.cmenu'))return;
  var KEY='eee2510-reviewed',TOTAL=19,done={};
  function load(){done={};try{(JSON.parse(localStorage.getItem(KEY))||[]).forEach(function(n){done[n]=1})}catch(e){}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(Object.keys(done).sort()))}catch(e){}}
  function count(){return Object.keys(done).length}
  function lessonOf(a){var h=(a.getAttribute('href')||'').split('#')[0],m=h.match(/control-system-engineering\/(\d\d)-[^\/]+\.html$/)||h.match(/^(\d\d)-[^\/]+\.html$/);return m?m[1]:null}
  var filter='all';
  function render(){
    var c=count(),txt=c+' / '+TOTAL+' reviewed';
    document.querySelectorAll('.rv-count').forEach(function(el){el.textContent=txt});
    document.querySelectorAll('.rv-bar i').forEach(function(el){el.style.width=(100*c/TOTAL)+'%'});
    document.querySelectorAll('.cm-prog,.review').forEach(function(el){el.hidden=false});
    var rs=document.querySelector('.rv-reset');if(rs)rs.hidden=!c;
    /* ticks next to lesson links: menu, course home list and the lesson sidebar */
    document.querySelectorAll('.cm-mod li[data-lesson]').forEach(function(li){li.classList.toggle('rv-done',!!done[li.dataset.lesson])});
    document.querySelectorAll('ul.lessons li a, .lside li a').forEach(function(a){var n=lessonOf(a);if(n)a.classList.toggle('rv-done',!!done[n])});
    /* lesson page box */
    var box=document.querySelector('.review[data-lesson]');
    if(box){var on=!!done[box.dataset.lesson],b=box.querySelector('.rv-btn');box.classList.toggle('rv-done',on);b.setAttribute('aria-pressed',on);b.textContent=on?'✓ Reviewed · undo':'Mark as reviewed'}
    /* course home: "Continue" button to the first lesson not yet reviewed */
    var rb=document.querySelector('.resume-btn');
    if(rb){var next=null;document.querySelectorAll('ul.lessons li a').forEach(function(a){var n=lessonOf(a);if(!next&&n&&!done[n])next=a});
      rb.hidden=!c||!next;if(next){rb.href=next.getAttribute('href');rb.textContent='Continue with Lesson '+(+lessonOf(next))+' →'}
      var sc=document.querySelector('.start-count');if(sc)sc.hidden=!c}
    applyFilter();
  }
  function applyFilter(){
    var any=false;
    document.querySelectorAll('.cm-mod').forEach(function(mod){var shown=0;
      mod.querySelectorAll('li[data-lesson]').forEach(function(li){var d=!!done[li.dataset.lesson],ok=filter==='all'||(filter==='done')===d;li.hidden=!ok;if(ok)shown++});
      mod.hidden=!shown;if(shown)any=true});
    var e=document.querySelector('.cm-empty');if(e)e.hidden=any;
  }
  document.querySelectorAll('.cm-filter button').forEach(function(b){b.addEventListener('click',function(ev){
    ev.stopPropagation();filter=b.dataset.f;
    document.querySelectorAll('.cm-filter button').forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});applyFilter()})});
  var btn=document.querySelector('.review .rv-btn');
  if(btn)btn.addEventListener('click',function(){load();var n=btn.closest('.review').dataset.lesson;if(done[n])delete done[n];else done[n]=1;save();render()});
  var reset=document.querySelector('.rv-reset');
  if(reset)reset.addEventListener('click',function(){
    if(!reset.classList.contains('arm')){reset.classList.add('arm');reset.textContent='Click again to clear';setTimeout(function(){reset.classList.remove('arm');reset.textContent='Clear progress'},4000);return}
    done={};save();reset.classList.remove('arm');reset.textContent='Clear progress';render()});
  /* keep several open tabs in step */
  window.addEventListener('storage',function(e){if(e.key===KEY){load();render()}});
  load();render();
})();

/* ===== VISITOR STATS (GoatCounter) =====
   Counts visits and visitor countries on the course pages listed below.
   No cookies, no personal data. Dashboard: https://YOUR-CODE.goatcounter.com
   1. Put your GoatCounter site code in STATS_CODE (the part before .goatcounter.com).
   2. To track another course, add its folder name to STATS_COURSES.
   To remove the whole feature, delete this block. */
(function(){
  var STATS_CODE='YOUR-GOATCOUNTER-CODE';
  var STATS_COURSES=['control-system-engineering'];
  if(!STATS_CODE||STATS_CODE.indexOf('YOUR-')===0)return;
  var m=location.pathname.match(/\/courses\/([^\/]+?)(\.html$|\/)/);
  if(!m||STATS_COURSES.indexOf(m[1])<0)return;
  var base='https://'+STATS_CODE+'.goatcounter.com';
  var s=document.createElement('script');s.async=true;
  s.src='https://gc.zgo.at/count.js';s.setAttribute('data-goatcounter',base+'/count');
  document.body.appendChild(s);
  /* "Course visitors: N" in the footer, counted on the course's main page */
  var foot=document.querySelector('footer .wrap');if(!foot||!window.fetch)return;
  var main=location.pathname.slice(0,location.pathname.indexOf('/courses/'))+'/courses/'+m[1]+'.html';
  fetch(base+'/counter/'+encodeURIComponent(main)+'.json').then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||!d.count)return;
    var sp=document.createElement('span');sp.className='visits';sp.textContent=' · Course visitors: '+d.count;
    foot.appendChild(sp);
  }).catch(function(){});
})();

/* Phone "Menu" button on the main pages: close on outside click or Escape */
(function(){
  var m=document.querySelector('details.smenu');if(!m)return;
  document.addEventListener('click',function(e){if(m.open&&!m.contains(e.target))m.open=false});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&m.open){m.open=false;m.querySelector('summary').focus()}});
})();

/* 3D helicopter trainer: open the model inside the course page when there is room for it (phones follow the link) */
(function(){var box=document.querySelector('.heli3d'),a=box&&box.querySelector('.heli3d-start');if(!a)return;
a.addEventListener('click',function(e){if(box.clientWidth<900||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();
var f=document.createElement('iframe');f.src=a.href;f.title='Helicopter trainer in 3D';f.allow='fullscreen';box.replaceChildren(f);f.focus()})})();
