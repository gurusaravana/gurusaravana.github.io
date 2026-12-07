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
  var list=['tuning PID controllers with evolutionary algorithms','identifying nonlinear systems from data','model predictive and adaptive control','path planning for autonomous vehicles','fuzzy sliding mode control of walking exoskeletons','digital twins of engineering systems'],i=0;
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

/* ======================= Area 03b: exoskeleton walking with sliding mode control ======================= */
/* Hip and knee joints of a lower-limb exoskeleton follow a walking gait. Each joint:
   θ'' = (τ + d - bθ' - G sinθ)/J. Controller: sliding surface s = ė + λe, model-based
   torque with 20 % model error plus a smoothed switching term -K sat(s/φ).
   (The paper tunes the switching term with fuzzy rules; a boundary layer stands in for that here.) */
function Exo(){
  var T=1.2,t,j,hist,push,WIN=4;
  function ref(i,tt){var ph=((tt/T)%1+1)%1;
    if(i===0)return 0.38*Math.sin(2*Math.PI*ph)+0.05;
    var g=function(c,w){var d=ph-c;d-=Math.round(d);return Math.exp(-d*d/(w*w))};
    return 0.1+0.95*g(0.72,0.15)+0.25*g(0.14,0.08);}
  var P=[{J:1,b:0.5,G:3},{J:0.6,b:0.3,G:1.5}],lam=10,K=9,phi=0.12;
  function reset(){t=0;j=[{q:0.3,w:0},{q:0.6,w:0}];hist=[];push=[]}
  reset();
  function dist(tt){var c=tt%4;return (c>2&&c<2.15)?14:0}
  this.step=function(dt){var h=0.002,n=Math.round(dt/h);for(var k=0;k<n;k++){
      for(var i=0;i<2;i++){var o=j[i],pp=P[i],r=ref(i,t),rd=(ref(i,t+h)-ref(i,t-h))/(2*h),rdd=(ref(i,t+h)-2*r+ref(i,t-h))/(h*h),
        e=o.q-r,ed=o.w-rd,sv=ed+lam*e,sat=Math.max(-1,Math.min(1,sv/phi)),
        tau=0.8*pp.J*(rdd-lam*ed)+0.8*pp.b*o.w+0.8*pp.G*Math.sin(o.q)-K*sat,d=i===1?dist(t):0;
        o.w+=h*(tau+d-pp.b*o.w-pp.G*Math.sin(o.q))/pp.J;o.q+=h*o.w;o.s=sv;}
      t+=h;if(k%10===0)hist.push([t,ref(1,t),j[1].q,j[1].s,dist(t)]);}
    while(hist.length&&hist[0][0]<t-WIN)hist.shift();if(t>400)reset();};
  this.draw=function(g,W,H){var narrow=W<520,lw=narrow?W*0.42:W*0.36;
    /* the leg */
    var hx=lw*0.5,hy=26,L=(H-56)*0.47;
    g.strokeStyle=C.plotgrid;g.lineWidth=2;g.setLineDash([10,8]);g.lineDashOffset=(t/T)*36%18;g.beginPath();g.moveTo(8,hy+2*L+12);g.lineTo(lw-8,hy+2*L+12);g.stroke();g.setLineDash([]);g.lineDashOffset=0;
    function leg(a,b){var kx=hx+L*Math.sin(a),ky=hy+L*Math.cos(a),c=a-b,ax=kx+L*Math.sin(c),ay=ky+L*Math.cos(c);return [kx,ky,ax,ay,c]}
    var R=leg(ref(0,t),ref(1,t)),A=leg(j[0].q,j[1].q);
    line(g,[[hx,hy],[R[0],R[1]],[R[2],R[3]]],C.gold,1.5,[4,4]);
    line(g,[[hx,hy-22],[hx,hy]],C.muted,7);
    line(g,[[hx,hy],[A[0],A[1]],[A[2],A[3]],[A[2]+12*Math.cos(A[4]),A[3]-12*Math.sin(A[4])]],alpha(C.muted,0.8),9);
    /* exoskeleton links and motors */
    function off(x1,y1,x2,y2,o){var dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy),nx=-dy/l*o,ny=dx/l*o;return [[x1+nx+dx*.12,y1+ny+dy*.12],[x2+nx-dx*.12,y2+ny-dy*.12]]}
    line(g,off(hx,hy,A[0],A[1],7),C.accent,3.5);line(g,off(A[0],A[1],A[2],A[3],7),C.accent,3.5);
    [[hx,hy],[A[0],A[1]]].forEach(function(p){g.fillStyle=C.surface;g.strokeStyle=C.signal;g.lineWidth=2.5;g.beginPath();g.arc(p[0],p[1],7,0,7);g.fill();g.stroke()});
    if(dist(t)>0){line(g,[[A[2]+34,A[3]-L*0.4],[A[2]+10,A[3]-L*0.4]],C.signal,2.5);label(g,'push',A[2]+18,A[3]-L*0.4-6,C.signal,'center');}
    label(g,'- - gait reference',8,H-6,C.gold);
    /* knee angle plot */
    var x0=lw+12,w=W-x0-8,y0=22,h1=(H-40)*0.62,y1=y0+h1+18,h2=H-y1-6,tmin=t-WIN;
    function X(tt){return x0+(tt-tmin)/WIN*w}function Y(v){return y0+h1-(v/1.25)*h1}function Z(v){return y1+h2/2-Math.max(-1,Math.min(1,v/1.5))*h2/2}
    axes(g,x0,y0,w,h1);
    hist.forEach(function(s){if(s[4]>0){g.fillStyle=alpha(C.signal,0.12);g.fillRect(X(s[0]),y0,2,y1+h2-y0)}});
    line(g,hist.map(function(s){return [X(s[0]),Y(s[1])]}),C.gold,1.8,[6,4]);
    line(g,hist.map(function(s){return [X(s[0]),Y(s[2])]}),C.accent,2.2);
    label(g,narrow?'— knee':'knee angle: — exoskeleton',x0,12,C.accent);label(g,narrow?'- - ref':'- - reference',x0+w,12,C.gold,'right');
    g.strokeStyle=C.plotgrid;g.strokeRect(x0+.5,y1+.5,w-1,h2-1);line(g,[[x0,Z(0)],[x0+w,Z(0)]],C.plotgrid,1);
    line(g,hist.map(function(s){return [X(s[0]),Z(s[3])]}),C.signal,1.8);
    label(g,narrow?'s → 0':'sliding variable s → 0',x0+6,y1+13,C.signal);
    label(g,(narrow?'':'error ')+(Math.abs(j[1].q-ref(1,t))*57.3).toFixed(1)+'°',x0+w-6,y1+13,C.muted,'right');};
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

/* ======================= Networked control / cyber-physical system ======================= */
/* DC servo x'' = -2x' + 4u, PD controller, sampled every 0.1 s. Sensor→controller and controller→actuator
   packets cross a network with random delays and occasional losses; the dashed curve is the same loop with no network. */
function Cps(){
  var t,p,ideal,uA,uI,hold,lastIdx,pk,hist,nextS,seq,WIN=6,dl=[];
  function reset(){t=0;p={x:0,v:0};ideal={x:0,v:0};uA=0;uI=0;lastIdx=-1;pk=[];hist=[];nextS=0;seq=0;dl=[]}
  reset();
  function r(tt){return (Math.floor(tt/3)%2)?-1:1}
  function delay(){var d=0.03+0.15*Math.pow(Math.random(),2);if(Math.random()<0.1)d+=0.35;return d}
  this.step=function(dt){var h=0.001,n=Math.round(dt*0.5/h);for(var k=0;k<n;k++){
      if(t>=nextS){nextS+=0.1;seq++;
        uI=3*(r(t)-ideal.x)-0.6*ideal.v;
        var d1=delay(),lost=Math.random()<0.04;pk.push({kind:0,t0:t,t1:t+d1,id:seq,y:p.x,v:p.v,r:r(t),lost:lost});dl.push([t,d1,lost]);}
      for(var i=0;i<pk.length;i++){var q=pk[i];if(!q.done&&t>=q.t1){q.done=true;if(q.lost)continue;
        if(q.kind===0){var d2=delay();pk.push({kind:1,t0:t,t1:t+d2,id:q.id,u:3*(q.r-q.y)-0.6*q.v,lost:Math.random()<0.03});}
        else if(q.id>lastIdx){lastIdx=q.id;uA=q.u;}}}
      p.v+=h*(-2*p.v+4*uA);p.x+=h*p.v;ideal.v+=h*(-2*ideal.v+4*uI);ideal.x+=h*ideal.v;t+=h;
      if(k%20===0)hist.push([t,r(t),ideal.x,p.x]);}
    pk=pk.filter(function(q){return t-q.t1<0.4});while(hist.length&&hist[0][0]<t-WIN)hist.shift();while(dl.length&&dl[0][0]<t-WIN)dl.shift();if(t>600)reset();};
  this.draw=function(g,W,H){var ny=26,nx=[W*0.12,W*0.5,W*0.88],names=['Sensor','Controller','Actuator'];
    line(g,[[nx[0],ny],[nx[2],ny]],C.plotgrid,6);
    label(g,'network',(nx[0]+nx[1])/2,ny-10,C.muted,'center');label(g,'network',(nx[1]+nx[2])/2,ny-10,C.muted,'center');
    pk.forEach(function(q){var f=Math.min(1,(t-q.t0)/(q.t1-q.t0)),a=nx[q.kind],b=nx[q.kind+1],x=a+(b-a)*f;
      if(q.lost&&f>=1){label(g,'×',x-12,ny+4,C.signal,'center',14);return}
      if(q.done)return;g.fillStyle=q.kind?C.accent:C.gold;g.beginPath();g.arc(x,ny,4.5,0,7);g.fill();});
    names.forEach(function(nm,i){g.font='600 11px Inter,sans-serif';var tw=g.measureText(nm).width+16;g.fillStyle=C.surface;g.strokeStyle=C.accent;g.lineWidth=1.5;
      g.beginPath();if(g.roundRect)g.roundRect(nx[i]-tw/2,ny-11,tw,22,11);else g.rect(nx[i]-tw/2,ny-11,tw,22);g.fill();g.stroke();g.fillStyle=C.ink;g.textAlign='center';g.fillText(nm,nx[i],ny+4);});
    var x0=8,w=W-16,y0=56,h1=H-y0-40,y1=y0+h1+6,h2=H-y1-4,tmin=t-WIN;
    function X(tt){return x0+(tt-tmin)/WIN*w}function Y(v){return y0+h1/2-v/1.7*h1/2}
    axes(g,x0,y0,w,h1);
    line(g,hist.map(function(s){return [X(s[0]),Y(s[1])]}),C.muted,1,[3,4]);
    line(g,hist.map(function(s){return [X(s[0]),Y(s[2])]}),C.gold,1.8,[6,4]);
    line(g,hist.map(function(s){return [X(s[0]),Y(Math.max(-1.7,Math.min(1.7,s[3])))]}),C.accent,2.2);
    dl.forEach(function(d){var hh=Math.min(1,d[1]/0.45)*h2;g.fillStyle=d[2]?C.signal:alpha(C.signal,0.45);g.fillRect(X(d[0]),y1+h2-(d[2]?h2:hh),2.5,d[2]?h2:hh)});
    label(g,'- - no network',x0+4,y0+12,C.gold);label(g,'— over the network',x0+w-4,y0+12,C.accent,'right');
    label(g,'packet delay per sample (tall = lost)',x0+4,H-2,C.muted,'left',9.5);};
}

/* ======================= Industrial automation: PLC bottle-filling line ======================= */
function Plc(){
  var bottles,count,scan,STN=0.55,prevFull,hold;
  function reset(){bottles=[{x:0.35,f:0},{x:0.12,f:0},{x:-0.11,f:0}];count=0;scan=0;prevFull=false}
  reset();
  var io={RUN:true,PE:false,FULL:false,MOTOR:false,VALVE:false};
  function at(){for(var i=0;i<bottles.length;i++)if(Math.abs(bottles[i].x-STN)<0.004)return bottles[i];return null}
  this.step=function(dt){var b=at();io.PE=!!b;io.FULL=!!(b&&b.f>=1);
    io.VALVE=io.RUN&&io.PE&&!io.FULL;io.MOTOR=io.RUN&&!io.VALVE;
    if(io.FULL&&!prevFull)count++;prevFull=io.FULL;
    if(io.VALVE)b.f=Math.min(1,b.f+dt*0.7);
    if(io.MOTOR){var v=0.12*dt;bottles.forEach(function(q){var nx=q.x+v;if(q.x<STN-0.004&&nx>STN-0.004&&q.f<1)nx=STN;q.x=nx;});
      if(io.FULL){var q=at();if(q)q.x+=0.009;}}
    bottles=bottles.filter(function(q){return q.x<1.08});var minx=Math.min.apply(null,bottles.map(function(q){return q.x}));if(minx>0.12)bottles.push({x:minx-0.23,f:0});
    scan=(scan+dt*1.6)%1;};
  this.draw=function(g,W,H){var cy=H*0.40,X=function(x){return 10+x*(W-20)};
    /* conveyor */
    g.fillStyle=alpha(C.muted,0.25);g.fillRect(6,cy,W-12,8);
    g.strokeStyle=C.muted;g.lineWidth=1;for(var i=0;i<14;i++){var rx=8+i*(W-16)/13;g.beginPath();g.arc(rx,cy+4,4,0,7);g.stroke();}
    /* filler and photo eye */
    var sx=X(STN);g.fillStyle=alpha(C.accent,0.2);g.strokeStyle=C.accent;g.lineWidth=1.5;g.fillRect(sx-16,8,32,20);g.strokeRect(sx-16,8,32,20);label(g,'filler',sx,22,C.ink,'center',9.5);
    if(io.VALVE)line(g,[[sx,28],[sx,cy-40]],C.accent,3);
    line(g,[[sx-34,cy-14],[sx+34,cy-14]],io.PE?C.signal:alpha(C.signal,0.25),1.2,[3,3]);label(g,'PE',sx-38,cy-11,C.signal,'right',9.5);
    bottles.forEach(function(q){var bx=X(q.x),bw=18,bh=34;g.strokeStyle=C.ink;g.lineWidth=1.2;g.fillStyle=alpha(C.accent,0.65);
      g.fillRect(bx-bw/2,cy-q.f*bh,bw,q.f*bh);g.strokeRect(bx-bw/2,cy-bh,bw,bh);g.strokeRect(bx-4,cy-bh-6,8,6);});
    label(g,'count '+count,W-10,16,C.gold,'right',11);label(g,io.MOTOR?'conveyor ON':'conveyor stopped',10,16,io.MOTOR?C.signal:C.muted,'left',10);
    /* ladder logic */
    var L=18,R=W-18,top=cy+26,gap=(H-top-6)/3;
    line(g,[[L,top-8],[L,H-6]],C.ink,2);line(g,[[R,top-8],[R,H-6]],C.ink,2);
    var sy=top-8+scan*(H-top+2);line(g,[[L,sy],[R,sy]],alpha(C.gold,0.35),1);
    function contact(x,y,nm,pass,nc){var c=pass?C.signal:C.muted;line(g,[[x-5,y-7],[x-5,y+7]],c,2);line(g,[[x+5,y-7],[x+5,y+7]],c,2);if(nc)line(g,[[x-6,y+7],[x+6,y-7]],c,1.5);label(g,nm,x,y-10,c,'center',9);}
    function coil(x,y,nm,on){var c=on?C.signal:C.muted;g.strokeStyle=c;g.lineWidth=2;g.beginPath();g.arc(x,y,7,0,7);g.stroke();label(g,nm,x,y-11,c,'center',9);}
    function wire(a,b,y,on){line(g,[[a,y],[b,y]],on?C.signal:C.muted,on?2:1)}
    var u=(R-L)/10;
    /* rung 1: VALVE = RUN · PE · NOT FULL */
    var y=top+gap*0.5;wire(L,L+u*1.5,y,io.RUN);contact(L+u*2,y,'RUN',io.RUN);wire(L+u*2.5,L+u*3.5,y,io.RUN);contact(L+u*4,y,'PE',io.PE);
    wire(L+u*4.5,L+u*5.5,y,io.RUN&&io.PE);contact(L+u*6,y,'FULL',!io.FULL,true);wire(L+u*6.5,R-u*1.2,y,io.VALVE);coil(R-u*0.8,y,'VALVE',io.VALVE);wire(R-u*0.4,R,y,io.VALVE);
    /* rung 2: MOTOR = RUN · NOT VALVE */
    y=top+gap*1.5;wire(L,L+u*1.5,y,io.RUN);contact(L+u*2,y,'RUN',io.RUN);wire(L+u*2.5,L+u*3.5,y,io.RUN);contact(L+u*4,y,'VALVE',!io.VALVE,true);
    wire(L+u*4.5,R-u*1.2,y,io.MOTOR);coil(R-u*0.8,y,'MOTOR',io.MOTOR);wire(R-u*0.4,R,y,io.MOTOR);
    /* rung 3: counter */
    y=top+gap*2.5;wire(L,L+u*1.5,y,io.FULL);contact(L+u*2,y,'FULL',io.FULL);wire(L+u*2.5,R-u*1.6,y,io.FULL);
    g.strokeStyle=io.FULL?C.signal:C.muted;g.lineWidth=1.5;g.strokeRect(R-u*1.6,y-9,u*1.2,18);label(g,'CTU',R-u,y+4,io.FULL?C.signal:C.muted,'center',9);wire(R-u*0.4,R,y,io.FULL);};
}

/* ======================= IEC 61499 distributed automation ======================= */
/* Function blocks spread over three devices. An event token runs E_CYCLE → AI → PUBLISH ⇒ SUBSCRIBE → PID → PUBLISH ⇒ SUBSCRIBE → AO;
   data travels with it. The PID block drives a tank-level loop (shown on the right). */
function Iec(){
  var h=0.3,u=0,I=0,pv=0.3,pvC=0.3,uOut=0,tc=0,hop=-1,t=0,sp=0.6,CYC=0.75,HOP=0.085;
  this.step=function(dt){t+=dt;sp=(Math.floor(t/12)%2)?0.35:0.7;
    tc+=dt;if(tc>=CYC){tc-=CYC;}
    var nh=Math.floor(tc/HOP);if(tc<HOP*7){if(nh!==hop){hop=nh;
        if(hop===1)pv=h;           /* AI sampled the level */
        if(hop===3)pvC=pv;         /* controller received PV */
        if(hop===4){var e=sp-pvC;I+=e*CYC*3;I=Math.max(-2,Math.min(4,I));u=Math.max(0,Math.min(1,1.6*e+0.35*I/1.6));}
        if(hop===6)uOut=u;}}      /* actuator got the new output */
    else hop=-1;
    var sdt=dt*3;h+=sdt*(0.25*uOut-0.15*Math.sqrt(Math.max(h,0)));h=Math.max(0,Math.min(1,h));};
  this.draw=function(g,W,H){var narrow=W<520,tw=narrow?0:Math.min(130,W*0.2),A=W-tw-(narrow?8:22),cw=A/3,busY=H-18;
    var devs=['Device 1 · sensor','Device 2 · controller','Device 3 · actuator'];
    var fb=[[0,0,'E_CYCLE','cycle'],[0,1,'AI','level'],[0,2,'PUBLISH',''],[1,0,'SUBSCRIBE',''],[1,1,'PID','control'],[1,2,'PUBLISH',''],[2,0,'SUBSCRIBE',''],[2,1,'AO','valve']];
    var rg=(busY-34)/3,bh=Math.min(30,rg-12),bw=Math.min(cw-22,108);
    function box(i){var f=fb[i],x=8+f[0]*cw+(cw-bw)/2,y=30+f[1]*rg;return {x:x,y:y,cx:x+bw/2}}
    devs.forEach(function(d,i){var x=8+i*cw+4;g.strokeStyle=C.plotgrid;g.lineWidth=1.2;g.setLineDash([4,4]);g.strokeRect(x,6,cw-8,busY-12);g.setLineDash([]);
      label(g,narrow?['Dev 1','Dev 2','Dev 3'][i]:d,x+6,19,C.muted,'left',9.5);});
    line(g,[[8,busY],[8+A,busY]],C.muted,3);label(g,narrow?'network':'Ethernet · publish / subscribe',8+A,busY+13,C.muted,'right',9.5);
    function P(i){return box(i)}
    var paths=[];
    function down(a,b){var A1=P(a),B1=P(b);return [[A1.cx,A1.y+bh],[B1.cx,B1.y]]}
    function net(a,b){var A1=P(a),B1=P(b),lx=B1.x-8;return [[A1.cx,A1.y+bh],[A1.cx,busY],[lx,busY],[lx,B1.y+bh/2],[B1.x,B1.y+bh/2]]}
    paths=[down(0,1),down(1,2),net(2,3),down(3,4),down(4,5),net(5,6),down(6,7)];
    paths.forEach(function(p,i){line(g,p,hop===i?C.signal:alpha(C.muted,0.6),hop===i?2.2:1.2)});
    fb.forEach(function(f,i){var b=P(i);g.fillStyle=C.surface;g.strokeStyle=C.accent;g.lineWidth=1.4;g.fillRect(b.x,b.y,bw,bh);g.strokeRect(b.x,b.y,bw,bh);
      g.fillStyle=alpha(C.signal,(hop===i||hop===i-1&&i>0)?0.45:0.12);g.fillRect(b.x,b.y,bw,8);
      label(g,f[2],b.cx,b.y+bh-6,C.ink,'center',10);});
    /* data values next to blocks */
    var ai=P(1),pid=P(4),ao=P(7);
    if(!narrow){label(g,'PV '+pv.toFixed(2),ai.x+bw,ai.y-3,C.accent,'right',9.5);label(g,'u '+Math.round(u*100)+'%',pid.x+bw,pid.y-3,C.accent,'right',9.5);label(g,'valve '+Math.round(uOut*100)+'%',ao.x+bw,ao.y-3,C.accent,'right',9.5);}
    /* event token */
    if(hop>=0&&hop<7){var p=paths[hop],f=(tc-hop*HOP)/HOP,L=0,seg=[];for(var i=1;i<p.length;i++){var l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);seg.push(l);L+=l}
      var d=f*L,k=0;while(k<seg.length-1&&d>seg[k]){d-=seg[k];k++}var q=Math.min(1,d/(seg[k]||1)),x=p[k][0]+(p[k+1][0]-p[k][0])*q,y=p[k][1]+(p[k+1][1]-p[k][1])*q;
      g.fillStyle=alpha(C.signal,0.3);g.beginPath();g.arc(x,y,8,0,7);g.fill();g.fillStyle=C.signal;g.beginPath();g.arc(x,y,4,0,7);g.fill();}
    if(narrow)return;
    /* tank */
    var tx=W-tw-4,ty=40,th=H-80,tW=tw*0.62,lx=tx+(tw-tW)/2;
    label(g,'tank level',tx+tw/2,20,C.ink,'center',10);
    g.fillStyle=alpha(C.accent,0.35);g.fillRect(lx,ty+th*(1-h),tW,th*h);g.strokeStyle=C.ink;g.lineWidth=1.5;g.strokeRect(lx,ty,tW,th);
    line(g,[[lx-6,ty+th*(1-sp)],[lx+tW+6,ty+th*(1-sp)]],C.gold,1.6,[5,4]);label(g,'set point',lx+tW/2,ty+th*(1-sp)-5,C.gold,'center',9);
    line(g,[[lx+8,26],[lx+8,ty]],C.accent,1+uOut*5);label(g,Math.round(uOut*100)+'%',lx+14,ty-4,C.accent,'left',9);
    label(g,'level '+h.toFixed(2),tx+tw/2,ty+th+16,C.accent,'center',10);};
}

/* ---------- run the sketches only while visible ---------- */
var makers={tune:Tune,mrac:Mrac,path:Path,exo:Exo,twin:Twin,cps:Cps,plc:Plc,iec:Iec},demos=[];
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
demos.forEach(function(d){size(d);for(var i=0;i<(reduce?400:60);i++)d.step(0.05);});drawAll();
var last=0;
function loop(ts){if(paused)return;var dt=last?Math.min(0.05,(ts-last)/1000):0.016;last=ts;
  if(!document.hidden)demos.forEach(function(d){if(d.vis){d.step(dt);draw(d)}});requestAnimationFrame(loop);}
if(!paused)requestAnimationFrame(loop);
})();
