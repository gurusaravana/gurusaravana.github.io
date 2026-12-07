/* Home page: hero phase portrait, rotating research focus, and the four
   "Research in motion" live sketches (<canvas data-demo="tune|mrac|path|twin">).
   Every sketch is a small real simulation; numbers are illustrative teaching values. */
(function(){
'use strict';
var root=document.documentElement;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- colours follow the site theme (light / dark) ---------- */
var C={};
function readColors(){var g=getComputedStyle(root);
  ['accent','signal','gold','muted','ink','plotgrid','surface'].forEach(function(k){C[k]=g.getPropertyValue('--'+k).trim()||'#888'});
  if(!C.plotgrid||C.plotgrid==='#888')C.plotgrid='rgba(127,127,127,.15)';}
readColors();
function onTheme(){readColors();demos.forEach(function(d){d.dirty=true;if(d.theme)d.theme()});drawAll()}
new MutationObserver(onTheme).observe(root,{attributes:true,attributeFilter:['data-theme']});
if(window.matchMedia)try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',onTheme)}catch(e){}

/* ---------- hero: phase portrait spirals around the photo ---------- */
(function(){
  var svg=document.querySelector('.h-orbit');if(!svg)return;
  var ns='http://www.w3.org/2000/svg',html='';
  for(var k=0;k<4;k++){
    var a0=k*Math.PI/2+0.4,d='';
    for(var p=0;p<=Math.PI*2.4;p+=0.04){var r=196*Math.exp(-0.2*p);if(r<112)break;
      var x=r*Math.cos(a0-p),y=r*Math.sin(a0-p);d+=(d?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);}
    html+='<path class="tr" d="'+d+'"/><circle class="x0" r="4" cx="'+(196*Math.cos(a0)).toFixed(1)+'" cy="'+(196*Math.sin(a0)).toFixed(1)+'"/>';
  }
  svg.innerHTML='<circle class="eq" r="112"/>'+html;
})();

/* ---------- hero: rotating research focus ---------- */
(function(){
  var el=document.getElementById('focus');if(!el||reduce)return;
  var list=['tuning PID controllers with evolutionary algorithms','identifying nonlinear systems from data','model predictive and adaptive control','path planning for autonomous vehicles','sliding mode control of exoskeletons','digital twins of engineering systems'],i=0;
  setInterval(function(){if(document.hidden)return;el.classList.add('out');
    setTimeout(function(){i=(i+1)%list.length;el.textContent=list[i];el.classList.remove('out')},350)},3200);
})();

/* ---------- small drawing helpers ---------- */
function axes(g,x,y,w,h){g.strokeStyle=C.plotgrid;g.lineWidth=1;g.beginPath();
  for(var i=0;i<=4;i++){var yy=y+h*i/4;g.moveTo(x,yy);g.lineTo(x+w,yy)}g.stroke();}
function line(g,pts,col,wid,dash){if(pts.length<2)return;g.strokeStyle=col;g.lineWidth=wid||2;g.setLineDash(dash||[]);g.lineJoin='round';g.beginPath();
  g.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.stroke();g.setLineDash([]);}
function label(g,t,x,y,col,align,size){g.fillStyle=col||C.muted;g.font=(size||10.5)+'px "JetBrains Mono",ui-monospace,monospace';g.textAlign=align||'left';g.textBaseline='alphabetic';g.fillText(t,x,y);}
function alpha(col,a){/* works for #rgb, #rrggbb and rgb()/rgba() */
  if(col[0]==='#'){var h=col.slice(1);if(h.length===3)h=h.replace(/./g,'$&$&');var n=parseInt(h,16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';}
  var m=col.match(/[\d.]+/g);return m?'rgba('+m[0]+','+m[1]+','+m[2]+','+a+')':col;}
function rgb(col){var m=alpha(col,1).match(/[\d.]+/g);return [+m[0],+m[1],+m[2]];}
function randn(){return Math.sqrt(-2*Math.log(Math.random()+1e-12))*Math.cos(2*Math.PI*Math.random());}

/* ======================= Area 01: DE tuning a PI controller ======================= */
/* Plant G(s)=1/(s+1)^3, controller u = Kp e + Ki ∫e, cost = ITAE of a unit step over 25 s. */
function simPI(kp,ki,keep){var dt=0.05,x1=0,x2=0,x3=0,I=0,J=0,ys=keep?[]:null;
  for(var k=0;k<500;k++){var t=k*dt,e=1-x3;I+=e*dt;var u=kp*e+ki*I;
    x1+=dt*(-x1+u);x2+=dt*(-x2+x1);x3+=dt*(-x3+x2);J+=t*Math.abs(e)*dt;
    if(ys&&k%4===0)ys.push(x3);if(Math.abs(x3)>6)return keep?{J:999,y:ys}:999;}
  return keep?{J:J,y:ys}:J;}
function Tune(){
  var KP=[0.1,6],KI=[0.02,2],NG=56,MG=40,map=null,img=null,self=this;
  function cost(p){return simPI(p[0],p[1])}
  function build(){map=[];var lo=1e9,hi=-1e9;
    for(var j=0;j<MG;j++)for(var i=0;i<NG;i++){var J=simPI(KP[0]+(KP[1]-KP[0])*(i+.5)/NG,KI[0]+(KI[1]-KI[0])*(1-(j+.5)/MG));
      var v=J>=999?-1:Math.log(J);map.push(v);if(v>=0){lo=Math.min(lo,v);hi=Math.max(hi,v)}}
    map.lo=lo;map.hi=hi;}
  this.theme=function(){img=null};
  function paint(){if(!map)build();var c=document.createElement('canvas');c.width=NG;c.height=MG;var g=c.getContext('2d'),d=g.createImageData(NG,MG),
    a=rgb(C.accent),s=rgb(C.signal),dark=root.dataset.theme==='dark'||(!root.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);
    for(var n=0;n<map.length;n++){var v=map[n],o=n*4;
      if(v<0){d.data[o]=s[0];d.data[o+1]=s[1];d.data[o+2]=s[2];d.data[o+3]=40;continue;}
      var q=1-(v-map.lo)/(map.hi-map.lo);q=Math.pow(q,2.2);
      d.data[o]=a[0];d.data[o+1]=a[1];d.data[o+2]=a[2];d.data[o+3]=Math.round(20+q*(dark?170:150));}
    g.putImageData(d,0,0);img=c;}
  var pop,cst,prev,gen,best,tGen,hold;
  function reset(){pop=[];cst=[];for(var i=0;i<14;i++){var p=[KP[0]+Math.random()*(KP[1]-KP[0])*0.35,KI[0]+Math.random()*(KI[1]-KI[0])*0.9];pop.push(p);cst.push(cost(p))}
    prev=pop.map(function(p){return p.slice()});gen=0;tGen=0;hold=0;pickBest();}
  function pickBest(){var b=0;for(var i=1;i<pop.length;i++)if(cst[i]<cst[b])b=i;best={p:pop[b].slice(),r:simPI(pop[b][0],pop[b][1],true)};}
  function evolve(){prev=pop.map(function(p){return p.slice()});var np=[],nc=[];
    for(var i=0;i<pop.length;i++){var a,b,c;do{a=Math.random()*14|0}while(a===i);do{b=Math.random()*14|0}while(b===i||b===a);do{c=Math.random()*14|0}while(c===i||c===a||c===b);
      var jr=Math.random()*2|0,t=[];for(var j=0;j<2;j++){var lim=j?KI:KP;t[j]=(Math.random()<0.8||j===jr)?pop[a][j]+0.6*(pop[b][j]-pop[c][j]):pop[i][j];t[j]=Math.min(lim[1],Math.max(lim[0],t[j]));}
      var ct=cost(t);if(ct<=cst[i]){np.push(t);nc.push(ct)}else{np.push(pop[i].slice());nc.push(cst[i])}}
    pop=np;cst=nc;gen++;pickBest();}
  reset();
  this.step=function(dt){if(hold>0){hold-=dt;if(hold<=0)reset();return}
    tGen+=dt;if(tGen>0.55){tGen=0;if(gen>=22)hold=2.5;else evolve();}};
  this.draw=function(g,W,H){if(!img)paint();
    var mw=Math.round(W*0.58),mx=30,my=8,mh=H-34,pw=mw-mx;
    g.imageSmoothingEnabled=true;g.drawImage(img,mx,my,pw,mh);
    g.strokeStyle=C.plotgrid;g.strokeRect(mx+.5,my+.5,pw-1,mh-1);
    label(g,'Kp →',mx+pw,H-12,C.muted,'right');g.save();g.translate(11,my+mh/2);g.rotate(-Math.PI/2);label(g,'Ki →',0,0,C.muted,'center');g.restore();
    label(g,'unstable',mx+6,my+14,C.signal);
    var f=Math.min(1,tGen/0.35);if(hold>0)f=1;
    function P(p){return [mx+(p[0]-KP[0])/(KP[1]-KP[0])*pw,my+(1-(p[1]-KI[0])/(KI[1]-KI[0]))*mh]}
    for(var i=0;i<pop.length;i++){var a=P(prev[i]),b=P(pop[i]),x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;
      g.fillStyle=C.surface;g.strokeStyle=C.ink;g.lineWidth=1.2;g.beginPath();g.arc(x,y,3.6,0,7);g.fill();g.stroke();}
    var bp=P(best.p);g.strokeStyle=C.gold;g.lineWidth=2;g.beginPath();g.arc(bp[0],bp[1],8,0,7);g.stroke();
    label(g,'generation '+gen,mx,H-12,C.muted);
    /* right: step response of the best controller */
    var rx=mw+14,rw=W-rx-6,ry=my+12,rh=mh-34;axes(g,rx,ry,rw,rh);
    function Y(v){return ry+rh-(v/1.8)*rh}
    line(g,[[rx,Y(1)],[rx+rw,Y(1)]],C.muted,1,[4,4]);
    var ys=best.r.y,pts=[];for(var k=0;k<ys.length;k++)pts.push([rx+rw*k/(ys.length-1),Y(Math.max(-0.1,Math.min(1.8,ys[k])))]);
    line(g,pts,C.gold,2.2);
    label(g,'best step response',rx,my+4,C.ink);
    label(g,'Kp '+best.p[0].toFixed(2)+'  Ki '+best.p[1].toFixed(2),rx,H-24,C.muted);
    label(g,'ITAE '+(best.r.J>=999?'—':best.r.J.toFixed(1)),rx,H-12,C.muted);};
}

/* ======================= Area 02: MRAC with the MIT rule ======================= */
/* Plant k/(s+1) with unknown k, model 1/(s+1), u = θ·r, dθ/dt = -γ e ym. */
function Mrac(){
  var t,y,ym,th,hist,WIN=60,self=this;
  function reset(){t=0;y=0;ym=0;th=0.2;hist=[]}
  reset();
  function kOf(t){return (Math.floor(t/60)%2)?0.7:2}
  function rOf(t){return (Math.floor(t/12)%2)?-1:1}
  this.step=function(dt){var n=Math.round(dt*7/0.01);for(var i=0;i<n;i++){var k=kOf(t),r=rOf(t),u=th*r,e=y-ym;
      y+=0.01*(-y+k*u);ym+=0.01*(-ym+r);th+=0.01*(-0.9*e*ym);t+=0.01;
      if(Math.round(t*100)%10===0)hist.push([t,r,ym,y,th,k]);}
    while(hist.length&&hist[0][0]<t-WIN)hist.shift();if(t>600)reset();};
  this.draw=function(g,W,H){var x0=8,w=W-16,y0=22,h1=(H-40)*0.62,y1=y0+h1+18,h2=H-y1-6;
    axes(g,x0,y0,w,h1);var tmin=t-WIN;function X(tt){return x0+(tt-tmin)/WIN*w}
    function Y(v){return y0+h1/2-v*h1/2/1.6}function Z(v){return y1+h2-(v/1.6)*h2}
    var R=[],M=[],P=[],T=[],I=[];hist.forEach(function(s){var x=X(s[0]);R.push([x,Y(s[1])]);M.push([x,Y(s[2])]);P.push([x,Y(Math.max(-1.6,Math.min(1.6,s[3])))]);T.push([x,Z(s[4])]);I.push([x,Z(1/s[5])])});
    line(g,R,C.muted,1,[3,4]);line(g,M,C.gold,2,[6,4]);line(g,P,C.accent,2.2);
    /* gain changes */
    for(var c=Math.ceil(tmin/60)*60;c<=t;c+=60){if(c<=0)continue;var xc=X(c);line(g,[[xc,y0],[xc,y1+h2]],C.signal,1,[2,3]);label(g,'k changes',xc>x0+w-70?xc-4:xc+4,y0+h1-4,C.signal,xc>x0+w-70?'right':'left');}
    label(g,'— model ym',x0,12,C.gold);label(g,'— plant y',x0+92,12,C.accent);
    label(g,'k = '+kOf(t).toFixed(1)+' (unknown)',x0+w,12,C.muted,'right');
    g.strokeStyle=C.plotgrid;g.strokeRect(x0+.5,y1+.5,w-1,h2-1);
    line(g,I,C.muted,1,[3,4]);line(g,T,C.signal,2);
    label(g,'θ = '+th.toFixed(2)+'  → ideal 1/k = '+(1/kOf(t)).toFixed(2),x0+6,y1+13,C.signal);};
}

/* ======================= Area 03: path planning among moving obstacles ======================= */
function Path(){
  var W=1,H=1,car,obs,goal,trail,tt,hold,dir=1;
  function reset(){var m=0.08;car={x:dir>0?m:1-m,y:0.5+0.25*(Math.random()-.5),th:dir>0?0:Math.PI};goal={x:dir>0?1-m:m,y:0.5+0.3*(Math.random()-.5)};
    obs=[];for(var i=0;i<5;i++)obs.push({x:0.24+i*0.13+(Math.random()-.5)*0.04,y:Math.random(),vy:(Math.random()<.5?-1:1)*(0.06+Math.random()*0.08),r:0.045+Math.random()*0.025});
    trail=[];tt=0;hold=0;}
  reset();
  function field(x,y,a){var gx=goal.x-x,gy=(goal.y-y),gd=Math.hypot(gx,gy)+1e-6,fx=gx/gd,fy=gy/gd;
    obs.forEach(function(o){var dx=x-o.x,dy=(y-o.y)*a,d=Math.hypot(dx,dy),R=o.r+0.16;
      if(d<R){var s=1.1*(1/(d-o.r+0.01)-1/(R-o.r+0.01))*0.05;fx+=s*dx/d;fy+=s*dy/d;}});
    return Math.atan2(fy,fx);}
  this.step=function(dt){var a=H/W;
    obs.forEach(function(o){o.y+=o.vy*dt;if(o.y<o.r/a){o.y=o.r/a;o.vy*=-1}if(o.y>1-o.r/a){o.y=1-o.r/a;o.vy*=-1}});
    if(hold>0){hold-=dt;if(hold<=0){dir=-dir;reset()}return}
    var n=4,h=dt/n;for(var k=0;k<n;k++){var want=field(car.x,car.y,a),d=Math.atan2(Math.sin(want-car.th),Math.cos(want-car.th));
      car.th+=Math.max(-3.2*h,Math.min(3.2*h,d*6*h));car.x+=0.13*h*Math.cos(car.th);car.y+=0.13*h*Math.sin(car.th)/a;}
    car.y=Math.min(0.98,Math.max(0.02,car.y));tt+=dt;trail.push([car.x,car.y]);if(trail.length>400)trail.shift();
    if(Math.hypot((goal.x-car.x),(goal.y-car.y)*a)<0.03)hold=1.2;if(tt>30)reset();};
  this.draw=function(g,w,h){W=w;H=h;var a=h/w;function X(x){return x*w}function Y(y){return y*h}
    g.strokeStyle=C.plotgrid;g.lineWidth=1;g.beginPath();for(var i=1;i<10;i++){g.moveTo(X(i/10),0);g.lineTo(X(i/10),h)}for(i=1;i<6;i++){g.moveTo(0,Y(i/6));g.lineTo(w,Y(i/6))}g.stroke();
    /* goal */
    g.strokeStyle=C.gold;g.lineWidth=2;[10,5].forEach(function(r){g.beginPath();g.arc(X(goal.x),Y(goal.y),r,0,7);g.stroke()});label(g,'goal',X(goal.x),Y(goal.y)-15,C.gold,'center');
    /* obstacles */
    obs.forEach(function(o){g.fillStyle=alpha(C.signal,0.18);g.strokeStyle=C.signal;g.lineWidth=1.5;g.beginPath();g.arc(X(o.x),Y(o.y),o.r*w,0,7);g.fill();g.stroke();
      line(g,[[X(o.x),Y(o.y)],[X(o.x),Y(o.y)+o.vy*w*0.6]],C.signal,1.2);});
    /* trail and look-ahead */
    line(g,trail.map(function(p){return [X(p[0]),Y(p[1])]}),alpha(C.accent,0.55),2);
    var px=car.x,py=car.y,th=car.th,la=[[X(px),Y(py)]];for(i=0;i<25;i++){var want=field(px,py,a),d=Math.atan2(Math.sin(want-th),Math.cos(want-th));th+=Math.max(-0.13,Math.min(0.13,d*0.24));px+=0.0052*Math.cos(th);py+=0.0052*Math.sin(th)/a;la.push([X(px),Y(py)])}
    line(g,la,C.accent,1.5,[3,3]);
    g.strokeStyle=alpha(C.accent,0.35);g.setLineDash([2,4]);g.beginPath();g.arc(X(car.x),Y(car.y),0.16*w,0,7);g.stroke();g.setLineDash([]);
    g.save();g.translate(X(car.x),Y(car.y));g.rotate(car.th);g.fillStyle=C.accent;g.beginPath();g.moveTo(10,0);g.lineTo(-7,6);g.lineTo(-4,0);g.lineTo(-7,-6);g.closePath();g.fill();g.restore();};
}

/* ======================= Area 04: digital twin with observer ======================= */
/* Tank: dh/dt = q_in - c√h - L (L = hidden leak). Twin: same model + observer that also estimates L. */
function Twin(){
  var t,h,hh,LL,hist,meas,nextM,WIN=60,c=0.5;
  function reset(){t=0;h=1;hh=0.6;LL=0;hist=[];meas=[];nextM=0}
  reset();
  function q(t){return 0.5+0.12*Math.sin(t/5)}
  function leak(t){var s=t%90;return s<25?0:(s<60?0.15:0.06)}
  this.step=function(dt){var n=Math.round(dt*5/0.01);for(var i=0;i<n;i++){
      h+=0.01*(q(t)-c*Math.sqrt(Math.max(h,0))-leak(t));h=Math.max(h,0);
      if(t>=nextM){nextM=t+0.3;var y=h+0.035*randn();meas.push([t,y]);var e=y-hh;hh+=0.3*1.4*e;LL-=0.3*0.9*e;}
      hh+=0.01*(q(t)-c*Math.sqrt(Math.max(hh,0))-LL);hh=Math.max(hh,0);
      t+=0.01;if(Math.round(t*100)%10===0)hist.push([t,h,hh,leak(t),LL]);}
    while(hist.length&&hist[0][0]<t-WIN)hist.shift();while(meas.length&&meas[0][0]<t-WIN)meas.shift();if(t>900)reset();};
  this.draw=function(g,W,H){var x0=8,w=W-16,y0=22,h1=(H-40)*0.6,y1=y0+h1+18,h2=H-y1-6,tmin=t-WIN;
    function X(tt){return x0+(tt-tmin)/WIN*w}function Y(v){return y0+h1-(v/1.3)*h1}function Z(v){return y1+h2-(v/0.22)*h2}
    axes(g,x0,y0,w,h1);
    g.fillStyle=alpha(C.muted,0.55);meas.forEach(function(m){g.fillRect(X(m[0])-1.2,Y(m[1])-1.2,2.4,2.4)});
    line(g,hist.map(function(s){return [X(s[0]),Y(s[2])]}),C.accent,2.2);
    label(g,'· sensor',x0,12,C.muted);label(g,'— twin level',x0+70,12,C.accent);
    g.strokeStyle=C.plotgrid;g.strokeRect(x0+.5,y1+.5,w-1,h2-1);
    line(g,hist.map(function(s){return [X(s[0]),Z(s[3])]}),C.gold,1.6,[5,4]);
    line(g,hist.map(function(s){return [X(s[0]),Z(Math.max(-0.02,Math.min(0.22,s[4])))]}),C.signal,2);
    label(g,'hidden leak: true',x0+6,y1+13,C.gold);label(g,'estimated '+Math.max(0,LL).toFixed(2),x0+w-6,y1+13,C.signal,'right');};
}

/* ---------- run the sketches only while visible ---------- */
var makers={tune:Tune,mrac:Mrac,path:Path,twin:Twin},demos=[];
document.querySelectorAll('canvas[data-demo]').forEach(function(cv){var M=makers[cv.dataset.demo];if(!M)return;
  var d=new M();d.cv=cv;d.g=cv.getContext('2d');d.vis=false;demos.push(d);});
if(!demos.length)return;
function size(d){var r=d.cv.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
  d.w=Math.max(200,r.width);d.h=Math.max(150,r.height);d.cv.width=Math.round(d.w*dpr);d.cv.height=Math.round(d.h*dpr);d.g.setTransform(dpr,0,0,dpr,0,0);}
function draw(d){if(!d.w)size(d);d.g.clearRect(0,0,d.w,d.h);d.draw(d.g,d.w,d.h);}
function drawAll(){demos.forEach(draw)}
window.addEventListener('resize',function(){demos.forEach(size);drawAll()});
var btn=document.querySelector('.rim-pause'),paused=reduce;
function setBtn(){if(!btn)return;btn.textContent=paused?'Play':'Pause';btn.setAttribute('aria-pressed',paused?'true':'false')}
if(btn)btn.addEventListener('click',function(){paused=!paused;setBtn();if(!paused){last=0;requestAnimationFrame(loop)}});
setBtn();
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){demos.forEach(function(d){if(d.cv===e.target)d.vis=e.isIntersecting})})});
  demos.forEach(function(d){io.observe(d.cv)});}else demos.forEach(function(d){d.vis=true});
/* reduced motion: show a settled still frame */
demos.forEach(function(d){size(d);for(var i=0;i<(reduce?400:1);i++)d.step(0.05);});drawAll();
var last=0;
function loop(ts){if(paused)return;var dt=last?Math.min(0.05,(ts-last)/1000):0.016;last=ts;
  if(!document.hidden)demos.forEach(function(d){if(d.vis){d.step(dt);draw(d)}});requestAnimationFrame(loop);}
if(!paused)requestAnimationFrame(loop);
})();
