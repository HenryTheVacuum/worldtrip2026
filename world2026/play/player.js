/* The Play button, the read-out and the scrubber */
(function(){
const $=s=>document.querySelector(s),btn=$('#play'),MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
if(!btn)return;
const STAT=window.TRIP_STATUS||{},FLAG=window.TRIP_FLAGS||{},nf=n=>Math.round(n).toLocaleString('en-CA'),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const el=document.createElement('div');el.className='film';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','The route, played');
el.innerHTML=`<div class="f-shade"></div><div class="f-top"><div class="f-day"><span>Day</span><b>0</b></div><div class="f-date"></div></div>
<button class="f-x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
<div class="f-end"><p><b data-n="days">0</b> days</p><p><b data-n="countries">0</b> countries</p><p><b data-n="km">0</b> km in the air</p></div>
<div class="f-bot"><div class="f-now"><div class="f-where"></div><div class="f-stat"></div></div>
<div class="f-ctl"><button class="f-pp" aria-label="Pause"><svg viewBox="0 0 24 24"><path class="pa" d="M7 5h3.4v14H7zM13.600 5H17v14h-3.400z"/><path class="pl" d="M8 4.600v14.800L20 12z"/></svg></button>
<div class="f-bar" role="slider" tabindex="0" aria-label="Position in the trip" aria-valuemin="0" aria-valuemax="171"><i class="f-tr"></i><i class="f-fi"></i><i class="f-kn"></i></div></div></div>`;
document.body.append(el);
const q=s=>el.querySelector(s),dayB=q('.f-day b'),date=q('.f-date'),where=q('.f-where'),stat=q('.f-stat'),bar=q('.f-bar'),fi=q('.f-fi'),kn=q('.f-kn'),pp=q('.f-pp'),end=q('.f-end');
let t=0,playing=false,open=false,last=0,Q=1,slow=0,cnt=0,ticks=false,raf=0,lastW='',KM=[];
const mapRect=()=>$('#map').getBoundingClientRect();
function fit(){const vw=innerWidth,vh=innerHeight;Film.size(vw,vh,Math.min(devicePixelRatio||1,2)*Q);Film.START=Film.flatCam(mapRect());Film.buildCam();}
const rad=Math.PI/180,gc=(a,b)=>{const p=Math.sin((b[2]-a[2])*rad/2)**2+Math.cos(a[2]*rad)*Math.cos(b[2]*rad)*Math.sin((b[3]-a[3])*rad/2)**2;return 12742*Math.asin(Math.sqrt(p));};
function info(){
  const L=Film.legAt(t),f=Math.min(1,Math.max(0,(t-L.t0)/(L.t1-L.t0))),d=t<L.t0?0:L.from.d+(L.to.d-L.from.d)*f,D=Math.floor(d+.001),dt=new Date(Date.UTC(2026,9,18+D));
  dayB.textContent=D;date.textContent=`${dt.getUTCDate()} ${MON[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
  const c=f<.55&&L.from.c!==L.to.c?L.from.c:L.to.c,moving=f<1&&L.kind!=='hop'&&L.from.c!==L.to.c&&t>=L.t0;
  let w,s='';const nm=x=>x.n==='Home'?'Toronto':x.n==='At sea'?'At sea':x.n;
  if(t<L.t0&&L===Film.LEGS[0])w=`<span class="fl">🇨🇦</span>Toronto`;
  else if(moving){w=L.kind==='ship'?`<span class="fl">🚢</span>Sailing to ${nm(L.to)}`:`<span class="fl">${L.to.c?FLAG[L.to.c]:L.to.n==='Home'?'🇨🇦':'✈️'}</span>${nm(L.from)} → ${nm(L.to)}`;s=L.to.c||'';}
  else{w=`<span class="fl">${FLAG[L.to.c]||(L.to.n==='Home'?'🇨🇦':'')}</span>${L.to.n==='Home'?'Home again':nm(L.to)}`;s=L.to.c;}
  if(w!==lastW){where.innerHTML=w;lastW=w;}
  const st=s?STAT[s]:'';stat.textContent={done:'Been there',now:'We are here now',booked:'Booked',planned:'Coming up'}[st]||'';stat.dataset.s=st||'';
  const p=t/Film.DUR*100;fi.style.width=p+'%';kn.style.left=p+'%';bar.setAttribute('aria-valuenow',D);bar.setAttribute('aria-valuetext',`Day ${D}, ${where.textContent}`);
  const h=Film.ARR.home.t,a=ss(h+2.6,h+3.6,t)*(1-ss(Film.DUR-1.9,Film.DUR-1.2,t));el.style.setProperty('--end',a);el.classList.toggle('ending',a>.01);
  if(a>0){const k=1-Math.pow(1-ss(h+2.7,h+5,t),2),G=window.TRIP_TOTALS;end.querySelectorAll('b').forEach(b=>b.textContent=nf(G[b.dataset.n]*k));}
}
function draw(){Film.state(t);Film.draw(t,Film.camAt(t));info();}
function tick(now){if(!open)return;raf=requestAnimationFrame(tick);const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
  if(playing){t+=dt;
    slow=slow*.96+(dt*1000)*.04;if(++cnt>70&&slow>27&&Q>.55){Q*=.82;cnt=0;fit();}     // keep it smooth on slower phones
    if(t>=Film.DUR){t=Film.DUR;close(true);return;}draw();}}
const setPlay=v=>{playing=v;el.classList.toggle('paused',!v);pp.setAttribute('aria-label',v?'Pause':'Play');};
function buildTicks(){if(ticks)return;ticks=true;const tr=q('.f-tr');Object.entries(Film.ARR).forEach(([id,a])=>{const s=document.createElement('s');s.style.left=a.t/Film.DUR*100+'%';s.dataset.s=STAT[id]||'';tr.append(s);});}
async function start(){
  if(open)return;btn.classList.add('busy');btn.disabled=true;const lab=btn.querySelector('span'),was=lab.textContent;
  try{await Film.load(p=>{lab.textContent=`Loading ${Math.round(p*100)}%`;});}
  catch(e){btn.classList.remove('busy');btn.disabled=false;lab.textContent='Could not load. Try again';console.error(e);return;}
  btn.classList.remove('busy');btn.disabled=false;lab.textContent=was;
  const r=mapRect();if(r.top<0||r.bottom>innerHeight)scrollTo({top:scrollY+r.top-Math.max(0,(innerHeight-r.height)/2),behavior:'instant'});
  if(!Film.cv.parentNode)el.prepend(Film.cv);document.documentElement.classList.add('film-on');el.hidden=false;open=true;t=0;slow=16;cnt=0;fit();buildTicks();setPlay(true);draw();
  el.classList.remove('in');void el.offsetWidth;el.classList.add('in');pp.focus({preventScroll:true});last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
function close(done){if(!open)return;open=false;setPlay(false);el.classList.remove('in');el.classList.add('out');setTimeout(()=>{el.hidden=true;el.classList.remove('out','ending');document.documentElement.classList.remove('film-on');btn.focus({preventScroll:true});},done?700:380);}
btn.addEventListener('click',start);q('.f-x').addEventListener('click',()=>close());pp.addEventListener('click',()=>setPlay(!playing));
const seek=e=>{const r=bar.getBoundingClientRect();t=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))*(Film.DUR-.05);draw();};let was=false;
bar.addEventListener('pointerdown',e=>{bar.setPointerCapture(e.pointerId);was=playing;playing=false;seek(e);e.preventDefault();});bar.addEventListener('pointermove',e=>{if(bar.hasPointerCapture(e.pointerId))seek(e);});
const up=()=>{setPlay(was);last=performance.now();};bar.addEventListener('pointerup',up);bar.addEventListener('pointercancel',up);
bar.addEventListener('keydown',e=>{const k={ArrowRight:2,ArrowLeft:-2}[e.key];if(k){t=Math.min(Film.DUR-.1,Math.max(0,t+k));draw();e.preventDefault();}});
el.addEventListener('click',e=>{if(e.target===Film.cv||e.target.classList.contains('f-shade'))setPlay(!playing);});
addEventListener('keydown',e=>{if(open&&e.key==='Escape')close();if(open&&e.key===' '&&e.target!==pp){setPlay(!playing);e.preventDefault();}});
addEventListener('resize',()=>{if(open){fit();draw();}});document.addEventListener('visibilitychange',()=>{if(document.hidden&&open)setPlay(false);});
window.FilmPlayer={start,close,seekTo(v){t=v;setPlay(false);draw();},get t(){return t;}};
})();
