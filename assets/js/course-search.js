/* Search box on the Control System Engineering course page.
   The list of lessons, topics, simulations, formulas and problems is assets/js/cse-search.json,
   made by tools/course_search.py. It is loaded the first time a student uses the box.
   Everything runs in the browser; what a student types is not sent anywhere.
   control-system-engineering.html?q=bode opens the page with a search already done. */
(function(){
  var form=document.querySelector('.csearch');if(!form)return;
  var box=form.querySelector('input'),out=document.getElementById('cs-results'),say=document.getElementById('cs-say'),clear=form.querySelector('.cs-clear');
  var src=new URL('cse-search.json',document.currentScript.src).href,data=null,loading=null,FIRST=7,all=false;
  function plain(s){return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ζ/g,'zeta').replace(/ω/g,'omega').replace(/τ/g,'tau')}
  function split(s){return plain(s).match(/[a-z0-9]+(?:\.[0-9]+)?/g)||[]}
  function load(){
    if(!loading)loading=fetch(src).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
      d.forEach(function(e){e.tw=split(e.t);e.pw=split(e.p);e.ww=e.w.split(' ')});data=d;run()}).catch(function(){loading=null;
      if(box.value.trim()){out.hidden=false;out.innerHTML='<p class="cs-none">The search list could not be loaded. Check your connection and try again.</p>'}});
    return loading}
  /* true when a and b differ by one letter (typed wrong, missing, extra) or two swapped letters */
  function near(a,b){
    if(a.length<4||/\d/.test(a)||Math.abs(a.length-b.length)>1||a[0]!==b[0])return false;
    var i=0;while(i<a.length&&a[i]===b[i])i++;
    return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||
      (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))}
  /* whole: this word is in the list as typed, so "exam" should not also bring every "example" */
  function hit(list,t,fuzzy,whole){var best=0;
    for(var i=0;i<list.length;i++){var w=list[i];
      if(w===t)return 3;
      if((w.indexOf(t)===0&&(!whole||w.length-t.length<3))||(t.length>3&&w===t.replace(/s$/,'')))best=2;
      else if(!best&&fuzzy&&near(t,w))best=1}
    return best}
  var WEIGHT={Lesson:6,Topic:3,Simulation:2.5,Formulas:2,Lab:1.5,'Course info':2,Slides:1,Problems:0,Figure:-8,Document:0};
  function find(terms,fuzzy){
    var res=[],whole={};
    terms.forEach(function(t){whole[t]=data.some(function(e){return e.tw.indexOf(t)>-1||e.ww.indexOf(t)>-1})});
    data.forEach(function(e){
      var s=0,miss=false,inTitle=0,parts=[];
      terms.forEach(function(t){
        var a=hit(e.tw,t,fuzzy,whole[t]),b=hit(e.pw,t,fuzzy,whole[t]),c=hit(e.ww,t,fuzzy,whole[t]);
        if(!a&&!b&&!c){miss=true;return}
        if(a)inTitle++;
        parts.push([a,b,c])});
      if(miss)return;
      /* a title counts fully only when it has every word typed */
      var full=inTitle===terms.length;
      parts.forEach(function(x){s+=Math.max(x[0]*(full?10:2.5),x[1]*(full?4:2),x[2]*2)});
      if(full)s+=12+8*terms.length/e.tw.length;
      res.push({e:e,s:s+WEIGHT[e.k]})});
    return res.sort(function(x,y){return y.s-x.s})}
  function marked(el,text,terms){
    text.split(/([\s\-–()\/,:]+)/).forEach(function(w){
      var p=split(w)[0],on=p&&terms.some(function(t){return p.indexOf(t)===0});
      if(on){var m=document.createElement('mark');m.textContent=w;el.appendChild(m)}else el.appendChild(document.createTextNode(w))})}
  function row(r,terms){
    var li=document.createElement('li'),a=document.createElement('a'),k=document.createElement('span'),t=document.createElement('span'),b=document.createElement('b'),s=document.createElement('small');
    a.href=r.e.u;k.className='cs-kind';k.textContent=r.e.k;t.className='cs-t';
    marked(b,r.e.t,terms);t.appendChild(b);
    if(r.e.p){marked(s,r.e.p,terms);t.appendChild(s)}
    a.appendChild(k);a.appendChild(t);li.appendChild(a);return li}
  function run(){
    var q=box.value.trim(),terms=split(q);clear.hidden=!box.value;
    if(!terms.length){out.hidden=true;out.textContent='';say.textContent='';return}
    if(!data){load();return}
    var res=find(terms,false),close=false;
    if(!res.length){res=find(terms,true);close=res.length>0}
    out.textContent='';out.hidden=false;
    if(!res.length){
      var p=document.createElement('p');p.className='cs-none';p.textContent='Nothing found for “'+q+'”. Try one shorter word, such as “stability” or “damping”.';
      out.appendChild(p);say.textContent='No results';return}
    if(close){var c=document.createElement('p');c.className='cs-none';c.textContent='No exact match for “'+q+'”. Showing the closest ones.';out.appendChild(c)}
    var ul=document.createElement('ul');
    res.slice(0,all?res.length:FIRST).forEach(function(r){ul.appendChild(row(r,terms))});out.appendChild(ul);
    if(!all&&res.length>FIRST){var m=document.createElement('button');m.type='button';m.className='cs-more';m.textContent='Show all '+res.length+' results';
      m.addEventListener('click',function(){all=true;run();var n=out.querySelectorAll('a')[FIRST];if(n)n.focus()});out.appendChild(m)}
    say.textContent=res.length+(res.length===1?' result':' results')}
  box.addEventListener('focus',load);
  box.addEventListener('input',function(){all=false;run()});
  form.addEventListener('submit',function(e){e.preventDefault();var a=out.querySelector('a');if(a)a.click()});
  function reset(){box.value='';all=false;run();box.focus()}
  clear.addEventListener('click',reset);
  form.querySelectorAll('.cs-try button').forEach(function(b){b.addEventListener('click',function(){box.value=b.textContent;all=false;run();box.focus({preventScroll:true})})});
  form.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&box.value){e.preventDefault();reset();return}
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
    var l=[box].concat([].slice.call(out.querySelectorAll('a'))),i=l.indexOf(document.activeElement);
    if(i<0||l.length<2)return;
    e.preventDefault();l[Math.max(0,Math.min(l.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus()});
  document.addEventListener('keydown',function(e){
    if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))return;
    e.preventDefault();box.focus()});
  var m=location.search.match(/[?&]q=([^&]*)/);
  if(m){try{box.value=decodeURIComponent(m[1].replace(/\+/g,' '))}catch(e){}run()}
})();

/* The "More" parts of the course page are closed until needed. A link to one of them
   (#sims, #slides, #map, #co4 ...) opens it, here and from the Course menu on any page. */
(function(){
  var folds=document.querySelectorAll('details.fold');if(!folds.length)return;
  function open(){
    var id=location.hash.slice(1);if(!id)return;
    var t=document.getElementById(/^co[1-9]$/i.test(id)?'map':id),d=t&&t.closest('details.fold');
    if(d){d.open=true;requestAnimationFrame(function(){t.scrollIntoView()})}}
  /* the course map measures itself, so tell it when it becomes visible */
  folds.forEach(function(d){d.addEventListener('toggle',function(){if(d.open)window.dispatchEvent(new Event('resize'))})});
  document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href')===location.hash)open()});
  window.addEventListener('hashchange',open);open();
})();
