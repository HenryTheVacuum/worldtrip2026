/* Westbound: the route, played. One flat map, lifted into 3D. No libraries. */
(function(){
const W=1740,H=660,TAU=Math.PI*2,BASE=window.FILM_BASE||'play/';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},hyp=Math.hypot;
/* ---------- the map's own projection ---------- */
const WARP=[[-180,0],[-125,54],[-35,405],[-25,435],[60,949],[90,1149],[113,1460],[145,1677],[180,1740]];
const mx=lon=>{for(let i=1;i<WARP.length;i++)if(lon<=WARP[i][0]){const[a,p]=WARP[i-1],[b,q]=WARP[i];return p+(lon-a)/(b-a)*(q-p);}return W;};
const LA=[[74,0],[40,.279],[-56,.985]],LW=[[74,0],[40,.279],[-48,1.087]],LE=[[74,0],[40,.279],[0,.8035],[-48,1]];
const band=(T,la)=>{let i=1;while(i<T.length-1&&la<T[i][0])i++;const[a,p]=T[i-1],[b,q]=T[i];return(p+(a-la)/(a-b)*(q-p))*H;};
const my=(la,lo)=>{if(lo<-18){const e=ss(-35,-18,lo);return mix(band(LA,la),band(LW,la),e);}return mix(band(LW,la),band(LE,la),ss(52,75,lo));};
/* ---------- trip ---------- */
const T=window.TRIP,IDS=T.ids,C={};T.C.forEach(c=>C[c.id]=c);
const LANES={1:[[1.15,103.45],[2.0,102.4],[3.0,101.0],[4.6,99.6],[6.4,98.6]],2:[[6.0,97.6],[4.0,98.6],[2.4,100.6],[1.3,102.9],[.9,104.6],[-1.4,106.9],[-4.4,109.9],[-6.2,112.9],[-7.5,115.6],[-8.5,115.75]]};
const EXAG=17;let hgt=null;
const ground=(x,y)=>{if(!hgt)return 0;const u=((x%W)+W)%W/W*hgt.w,v=clamp(y/H*hgt.h,0,hgt.h-1.01),i=Math.floor(u)%hgt.w,j=Math.floor(v);return hgt.d[(j*hgt.w+i)*4]/255*EXAG;};
let S=[],LEGS=[],ARR={},DUR=0,CAM=null,HUD=[];
function buildTrip(){
  S=[];LEGS=[];HUD=[];ARR={};
  const P=T.P.map(([n,c,la,lo,d,by],i)=>({n,c,d,by,x:mx(lo)-(i?W:0),y:my(la,lo)}));
  const push=(x,y,z)=>S.push([x,y,z]);
  let t=2.6,prev=P[0],cur='',lane=0;push(prev.x,prev.y,1.2);
  for(let i=1;i<P.length;i++){
    const p=P[i],k0=S.length-1,dx=p.x-prev.x,dy=p.y-prev.y,len=hyp(dx,dy)||.01,far=p.c!==cur||p.by==='sea'&&p.c==='cruise'||prev.c==='cruise';
    if(p.c==='cruise'&&p.n==='At sea')continue;                       // the lanes already pass here
    let dur,n,kind=p.by;
    if(prev.c!=='philippines'&&kind==='sea'||prev.c==='cruise'){
      const w=[[prev.x,prev.y],...LANES[++lane].map(([la,lo])=>[mx(lo)-W,my(la,lo)]),[p.x,p.y]];n=120;kind='ship';dur=lane===1?2.1:3.0;
      for(let k=1;k<=n;k++){const q=k/n*(w.length-1),a=Math.min(Math.floor(q),w.length-2),f=q-a,g=(j,c)=>w[clamp(j,0,w.length-1)][c],cr=c=>.5*(2*g(a,c)+(g(a+1,c)-g(a-1,c))*f+(2*g(a-1,c)-5*g(a,c)+4*g(a+1,c)-g(a+2,c))*f*f+(3*g(a,c)-g(a-1,c)-3*g(a+1,c)+g(a+2,c))*f*f*f);push(cr(0),cr(1),1.1);}
    }else{
      const inside=p.c===prev.c&&p.c!==''&&!(p.by==='air'&&len>45);kind=inside?'hop':'air';
      n=inside?10:72;dur=inside?.17+len/240:clamp(.80+len/380,1.0,3.1);
      const up=inside?Math.min(len*.12,3):Math.min(len*.24,86)+5,b=inside?.12:len<60?.22:.13,nx=-dy/len,ny=dx/len,s=ny<0?1:-1,qx=(prev.x+p.x)/2+nx*s*len*b,qy=(prev.y+p.y)/2+ny*s*len*b;
      const g0=ground(prev.x,prev.y),g1=ground(p.x,p.y);
      for(let k=1;k<=n;k++){const f=k/n,u=1-f,x=u*u*prev.x+2*u*f*qx+f*f*p.x,y=u*u*prev.y+2*u*f*qy+f*f*p.y,base=inside?ground(x,y):Math.max(mix(g0,g1,f),0);push(x,y,base+1.2+up*Math.pow(4*f*u,.85));}
    }
    const L={k0,k1:S.length-1,t0:t,t1:t+dur,kind,len,from:prev,to:p,big:far||kind!=='hop'};LEGS.push(L);t+=dur;
    const first=p.c&&p.c!==cur;
    if(first){cur=p.c;ARR[p.c]=p.c==='cruise'?{t:L.t0+.05,x:mx(100.2)-W,y:my(3.6,100.2),d:C[p.c].a}:{t:t-.12,x:p.x,y:p.y,d:C[p.c].a};t+=p.c==='cruise'?.4:.5;}else if(kind==='hop')t+=.05;else t+=p.c===''?.22:.3;
    const nx=P[i+1];if(p.c&&(!nx||nx.c!==p.c)){t+=.5;if(p.c!=='cruise')t=Math.max(t,ARR[p.c].t+1.5);}
    if(p.n==='Home'){ARR.home={t:t,x:p.x,y:p.y};}
    prev=p;
  }
  DUR=t+9;
  buildCam();
}
/* ---------- camera: rough keys, then a wide smoothing pass so it always anticipates ---------- */
let VW=1,VH=1,FOV=.9,PORT=true;
const FPS=60;
const distFor=w=>w/(2*Math.tan(FOV/2)*(VW/VH));
const legAt=t=>{let a=0,b=LEGS.length-1;while(a<b){const m=(a+b+1)>>1;if(LEGS[m].t0<=t)a=m;else b=m-1;}return LEGS[a];};
const prog=(L,t)=>{const f=clamp((t-L.t0)/(L.t1-L.t0),0,1),e=f*f*(3-2*f);return L.kind==='air'?mix(f,e,.72):L.kind==='ship'?mix(f,e,.5):e;};
const head=t=>{if(t<=LEGS[0].t0)return 0;const L=legAt(t);return mix(L.k0,L.k1,prog(L,t));};
const at=k=>{k=clamp(k,0,S.length-1);const i=Math.min(Math.floor(k),S.length-2),f=k-i,a=S[i],b=S[i+1];return[mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)];};
function frame(id){                       // how to frame a country: centre + width on screen
  const e=T.ext[id],a=ARR[id];if(!e||!a)return a?[a.x,a.y,PORT?215:380]:null;
  const cx=(e[0]+e[2])/2-W,cy=(e[1]+e[3])/2,w=e[2]-e[0],h=e[3]-e[1],k=w>260?.45:.75;
  const ww=clamp(Math.max(w*1.3,h*1.12),145,440)*(PORT?1:1.75);
  return[mix(a.x,cx,k),mix(a.y,cy,k),ww];
}
let START=null;                           // the camera that matches the flat map on the page
function flatCam(r){const k=r.width/W,d=VH/2/Math.tan(FOV/2)/k;return{x:(VW/2-r.left)/k,y:(VH/2-r.top)/k,d,tilt:0,yaw:0,lift:0};}
function buildCam(){
  const N=Math.ceil(DUR*FPS)+1,raw=[],home=ARR.home.t;
  for(let i=0;i<N;i++){
    const t=i/FPS;let k;
    if(t<LEGS[0].t0-.35){const p=S[0];k=[p[0],p[1]-6,PORT?250:430,.80,.18];}
    else{
      const L=legAt(t),f=prog(L,t),p=at(head(t)),T1=L.to.c?frame(L.to.c):null,far=PORT?1:1.75;
      if(t>home+1.9){const u=ss(home+1.9,home+7.6,t);k=PORT?[mix(-560,-640,u),mix(330,325,u),mix(640,690,u),mix(1.12,1.06,u),1.5]:[mix(-640,-700,u),340,mix(1750,1850,u),mix(.98,.94,u),mix(1.15,1.0,u)];}
      else if(L.kind==='hop'&&t<=L.t1+.6||t>L.t1&&L.kind!=='ship'){const F=T1||[p[0],p[1],230*far];const a=ARR[L.to.c]||{t:L.t0},u=t-a.t;k=[mix(F[0],p[0],.18),mix(F[1],p[1],.18),F[2]*(1+.0*u),.86,.14-.11*Math.min(u,3)];}
      else{
        const dx=L.to.x-L.from.x,dy=L.to.y-L.from.y,yaw=clamp(Math.atan2(-dx,-dy),-1.5,1.5)*.36;   // lean the view towards where we are going
        const w=clamp(L.len*(L.kind==='ship'?1.15:1.02),185,PORT?620:560)*far,lead=.16,q=at(Math.min(head(t)+(L.k1-L.k0)*lead,L.k1)),F=T1||[q[0],q[1],230*far],e=ss(.5,1,f);
        k=[mix(mix(p[0],q[0],.6),F[0],e),mix(mix(p[1],q[1],.6),F[1],e),mix(w,F[2],ss(.45,1,f)),mix(1.0,.86,e),yaw*(1-e*.6)];
      }
    }
    raw.push(k);
  }
  const sm=(a,s)=>{const r=Math.ceil(s*FPS*2.6),g=[];for(let i=-r;i<=r;i++)g.push(Math.exp(-i*i/(2*s*s*FPS*FPS)));return a.map((_,i)=>{const o=[0,0,0,0,0];let q=0;for(let j=-r;j<=r;j++){const v=a[clamp(i+j,0,a.length-1)],w=g[j+r];q+=w;for(let c=0;c<5;c++)o[c]+=w*(c===2?Math.log(v[2]):v[c]);}for(let c=0;c<5;c++)o[c]/=q;o[2]=Math.exp(o[2]);return o;});};
  CAM=sm(raw,.36);
}
const camAt=t=>{const q=clamp(t*FPS,0,CAM.length-1.001),i=Math.floor(q),f=q-i,a=CAM[i],b=CAM[i+1],v=a.map((x,j)=>mix(x,b[j],f));let c={x:v[0],y:v[1],d:distFor(v[2]),tilt:v[3],yaw:v[4],lift:1};
  const bl=(A,B,e)=>({x:mix(A.x,B.x,e),y:mix(A.y,B.y,e),d:Math.exp(mix(Math.log(A.d),Math.log(B.d),e)),tilt:mix(A.tilt,B.tilt,e),yaw:mix(A.yaw,B.yaw,e),lift:mix(A.lift,B.lift,e)});
  if(START&&t<2.5){const e=ss(.15,2.4,t);c=bl(START,c,e);}
  if(START&&t>DUR-1.7){const e=ss(DUR-1.7,DUR-.1,t),E={...START,x:START.x-W};c=bl(c,E,e);}
  return c;};
/* ---------- gl ---------- */
let gl,cv,PR={},TX={},GEO={},ready=false,loading=null,NAMES={};
const HEAD='#version 300 es\nprecision highp float;precision highp int;\nfloat sms(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\n#define smoothstep sms\n';
const COMMON=`uniform mat4 uM;uniform vec3 uEye;uniform vec2 uRes;uniform float uT,uD,uN;
vec3 sky(vec3 d){float h=max(d.z,0.),g=1.-uN,w=dot(normalize(d.xy+1e-5),vec2(-1.,0.))*.5+.5;w=w*w*w;
 vec3 lo=mix(vec3(.013,.062,.083),mix(vec3(.16,.115,.055),vec3(.95,.42,.075),g),w),mi=mix(vec3(.005,.026,.037),mix(vec3(.012,.036,.044),vec3(.26,.13,.055),g),w),hi=vec3(.0017,.0085,.0130);
 vec3 c=mix(mix(lo,mi,smoothstep(0.,.10,h)),hi,smoothstep(.05,.34,h));float s=dot(normalize(d),normalize(vec3(-1.,.02,.030)));return c+g*(vec3(1.,.44,.08)*(pow(max(s,0.),50.)*.42+pow(max(s,0.),400.)*.5)+vec3(1.,.72,.34)*smoothstep(.99875,.99905,s)*2.0*smoothstep(0.,.035,d.z));}
vec3 tone(vec3 x){x*=1.06;x=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);return pow(x,vec3(1./2.2));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
const GVS=HEAD+COMMON+`layout(location=0) in vec2 a;uniform vec4 uO;uniform float uLift;uniform sampler2D tH;out vec2 m;out vec3 w;
void main(){vec2 p=uO.xy+a*uO.zw;m=p;float z=texture(tH,vec2(p.x/1740.,clamp(p.y/660.,0.,1.))).r*${EXAG.toFixed(1)}*uLift*step(0.,p.y)*step(p.y,660.);w=vec3(p.x,-p.y,z);gl_Position=uM*vec4(w,1.);}`;
const GFS=HEAD+COMMON+`in vec2 m;in vec3 w;out vec4 o;uniform sampler2D tRel,tBor,tCol,tCoast,tOut,tWho,tCl;uniform float uLit;uniform vec4 uC[27];uniform vec4 uWave;uniform float uLift,uFlat;
float dec(float v){return (v*64.-12.)/4.708;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec2 gv=w.xy-uEye.xy;float gq=length(gv);if(uLift>.5){float q=uN*max(gv.y/gq,0.)/max(-uEye.y+30.,1.),R=1./(2.05*uD);if(gq*sqrt(q*q+R*R)>1.)discard;}
 vec2 uv=vec2(m.x/1740.,clamp(m.y/660.,.001,.999));float fx=clamp(fract(uv.x),.0002,.9998);
 float rel=texture(tRel,uv).r,sd=dec(textureLod(tCoast,vec2(fx,uv.y),0.).r);vec3 day=pow(texture(tCol,uv).rgb,vec3(2.0));
 float px=max(fwidth(m.x)+fwidth(m.y),.02)*.5,land=smoothstep(px,-px,sd);
 float bd=dec(textureLod(tBor,vec2(fx,uv.y),0.).r),go=0.,goE=0.,lit=0.,edge=0.,shal=0.,front=0.,flash=0.,rim=0.;
 for(int q=0;q<4;q++){vec2 t=vec2(float(q&1),float(q>>1));vec2 u=(vec2(fx,uv.y)+t)*.5;float s=dec(textureLod(tOut,u,0.).r);if(s>10.5)continue;
  int id=int(textureLod(tWho,u,0.).r*255.+.5);vec4 c=uC[id];if(id>0){go=max(go,smoothstep(px,-px,s));goE=max(goE,1.-smoothstep(px*.4,px*1.2+.45,abs(s)));}if(c.z<=0.)continue;
  float dx=m.x-c.x;dx-=1740.*floor(dx/1740.+.5);float d=length(vec2(dx,m.y-c.y)),n=vn(m*.22)*9.+vn(m*.9)*3.;float r=smoothstep(c.z,c.z-10.,d+n);
  float in_=smoothstep(px,-px,s)*r;in_*=uLit;r*=uLit;lit=max(lit,in_);flash=max(flash,in_*c.w);
  front=max(front,smoothstep(px,-px,s)*exp(-abs(d+n-c.z+4.)*.22)*step(.001,c.w));
  edge=max(edge,(1.-smoothstep(px*.5,px*1.5+.05,abs(s)))*r);rim=max(rim,exp(-max(s,0.)*.55)*step(0.,s)*r*(.35+c.w));shal=max(shal,exp(-max(s,0.)*.42)*r);}
 // the chart: ink sea, teal land, the places on the route a shade brighter
 float rl=smoothstep(.10,.95,rel);vec3 dark=mix(vec3(.0022,.0135,.0195),vec3(.0150,.0780,.1060),rl)*(1.+.85*go);dark+=vec3(.010,.012,.004)*go*rl;
 float sh=exp(-max(sd,0.)*.32),far=exp(-max(sd,0.)*.10);
 vec3 sea=mix(vec3(.0014,.0085,.0140),vec3(.0046,.0225,.0335),smoothstep(.1,.95,rel))+vec3(.001,.010,.013)*far*.5;
 dark+=vec3(.014,.052,.064)*(1.-smoothstep(px*.4,px*1.2+.30,bd))*(1.-lit)*clamp(.8/px,.25,1.);
 // awake: true colour, sharpened with the relief
 float gd=dot(day,vec3(.3,.55,.15));vec3 vc=max(mix(vec3(gd),day,1.10),0.);vec3 warm=mix(vec3(.80,.92,1.18),vec3(1.22,1.03,.80),smoothstep(.2,.8,rel));
 vec3 awake=(vc*1.72+.020)*(.16+1.75*rel*rel+.35*rel)*warm;awake+=awake*flash*1.0+vec3(1.,.62,.25)*flash*.05;
 vec3 seaL=sea+vec3(.003,.040,.044)*shal*shal*.9+vec3(.008,.07,.06)*pow(shal,7.)*.4;
 vec3 col=mix(seaL,mix(dark,awake,lit),land);
 col+=vec3(.017,.075,.096)*(1.-smoothstep(px*.4,px*1.2+.25,abs(sd)))*(1.-edge)*clamp(.8/px,.3,1.);col+=vec3(.05,.15,.17)*goE*(1.-edge)*.55*clamp(.8/px,.3,1.);col+=vec3(.95,.60,.22)*edge*(.34+flash*.9)*clamp(.75/px,.3,1.)+vec3(.9,.45,.1)*rim*.03+vec3(.95,.55,.12)*front*1.0;
 col=mix(col,vec3(.0028,.0148,.0225)*(.94+.12*vn(m*.03)),max(smoothstep(585.,655.,m.y),max(smoothstep(1.,-1.,m.y),smoothstep(12.,-1.,m.y)*(1.-uN))));
 // clouds: only their shadows here
 float cl=texture(tCl,uv+vec2(uT*.0006+.0035,.006)).r;col*=1.-.42*cl*uLift;
 // sun glitter on open water
 vec3 v=normalize(w-uEye);if(uLift>.01){vec2 q=m*.55;float aa=smoothstep(.6,.15,px);float n1=vn(q+uT*.5)+vn(q*2.3-uT*.7)*.5;vec3 rf=normalize(vec3(v.xy,abs(v.z)*.6)+vec3(n1-.75,vn(q+9.)-.5,0.)*.22);col+=sky(rf)*(1.-land)*.10*uLift*aa;col+=vec3(.9,.50,.16)*pow(max(dot(rf,normalize(vec3(-1.,.12,.16))),0.),26.)*(1.-land)*.20*uLift*aa;}
 // landing ripple
 float dw=length(m-uWave.xy);col+=vec3(1.,.74,.38)*uWave.w*(exp(-abs(dw-uWave.z)*.55)*.9+exp(-abs(dw-uWave.z*.62)*.8)*.35);
 // poles and distance melt into the sky
 float ed=smoothstep(-6.,46.,m.y)*smoothstep(690.,600.,m.y);ed=mix(1.,ed,uLift);
 float dist=length(w-uEye),fg=1.-exp(-pow(max(dist/uD-.95,0.)*.62,1.7));fg=max(fg,smoothstep(1.56,1.86,length(w.xy-uEye.xy)/uD));vec3 sk=sky(vec3(normalize(v.xy),0.));fg=1.-(1.-fg)*mix(1.,smoothstep(-6.,70.,m.y),uLift*uN);col=mix(col,sk,fg*uLift);
 vec3 fl=mix(vec3(.0392,.1255,.1608),vec3(.0706,.2275,.2824),land);fl=mix(fl,vec3(.227,.478,.557),.7*(1.-smoothstep(.10,.45,bd))*land);fl=mix(fl,vec3(.169,.396,.467),1.-smoothstep(.15,.55,abs(sd)));fl=mix(fl,vec3(.451,.784,.824),.17*go);fl=mix(fl,vec3(.525,.827,.863),.55*(goE-0.)*step(.01,goE));
 if(m.y<0.||m.y>660.)fl=vec3(.0196,.0863,.1137);
 o=vec4(mix(fl,tone(col),smoothstep(0.,.55,uLift))+(hash(gl_FragCoord.xy)-.5)/200.,1.);}`;
const SVS=HEAD+`layout(location=0) in vec2 a;out vec2 v;void main(){v=a*2.-1.;gl_Position=vec4(v,.9999,1.);}`;
const SFS=HEAD+COMMON+`in vec2 v;out vec4 o;uniform vec3 uF,uR,uU;uniform vec2 uTan;
void main(){vec3 d=normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y);float l=length(d.xy),ny=d.y/l;float q=uN*max(ny,0.)/max(-uEye.y+30.,1.),R=1./(2.05*uD);float h=d.z/l+uEye.z*sqrt(q*q+R*R);vec3 a=vec3(d.xy/l,h);vec3 c=h<0.?sky(vec3(a.xy,0.)):sky(a);
 o=vec4(tone(c)+(hash(gl_FragCoord.xy)-.5)/160.,1.);}`;
const CVS=HEAD+COMMON+`layout(location=0) in vec2 a;uniform vec4 uO;uniform float uZ;out vec2 m;out vec3 w;void main(){m=uO.xy+a*uO.zw;w=vec3(m.x,-m.y,uZ);gl_Position=uM*vec4(w,1.);}`;
const CFS=HEAD+COMMON+`in vec2 m;in vec3 w;out vec4 o;uniform sampler2D tCl;uniform float uA;void main(){float c=texture(tCl,vec2(m.x/1740.+uT*.0006,m.y/660.)).r;float d=length(w-uEye);float a=smoothstep(.16,.95,c)*uA*smoothstep(-6.,60.,m.y)*smoothstep(690.,600.,m.y)*exp(-pow(max(d/uD-.95,0.)*.62,1.7))*smoothstep(1.9,1.4,d/uD)*smoothstep(.25,.75,d/uD);vec3 v=normalize(w-uEye);float we=dot(normalize(v.xy),vec2(-1.,0.))*.5+.5;o=vec4(tone(mix(vec3(.075,.17,.20),vec3(.42,.24,.10),we*we*(.35+.65*(1.-uN)))),a);}`;
// ribbon of light; width is in screen pixels
const RVS=HEAD+COMMON+`layout(location=0) in vec3 p;layout(location=1) in vec3 q;layout(location=2) in vec2 s;layout(location=3) in vec3 cc;out vec3 vC;uniform float uW,uFlatZ,uLift;out float e,k;out vec3 w;
void main(){vec3 A=vec3(p.x,-p.y,mix(p.z,1.4,uFlatZ)*uLift),B=vec3(q.x,-q.y,mix(q.z,1.4,uFlatZ)*uLift);vec4 a=uM*vec4(A,1.),b=uM*vec4(B,1.);vec2 d=(b.xy/max(b.w,.01)-a.xy/max(a.w,.01))*uRes;d=length(d)>1e-4?normalize(d):vec2(1,0);float sg=s.y;a.xy+=vec2(-d.y,d.x)*sg*uW/uRes*a.w;gl_Position=a;e=sg;k=s.x;w=A;vC=cc;}`;
const RFS=HEAD+COMMON+`in float e,k;in vec3 w,vC;out vec4 o;uniform float uK,uShadow,uW,uPx;uniform float uSea0,uSea1;void main(){if(k>uK)discard;float x=abs(e)*uW;float d=length(w-uEye),fg=exp(-pow(max(d/uD-1.1,0.)*.5,1.7));
 if(uShadow>.5){o=vec4(0.,0.,0.,.42*smoothstep(uW,0.,x)*fg);return;}
 float hot=exp(-(uK-k)*.030),core=smoothstep(1.,.45,x/uPx/1.55),halo=exp(-x/uPx*.42)*.40;float gy=dot(vC,vec3(.3,.55,.15));vec3 g=max(mix(vec3(gy),vC,1.35),0.)*1.35;
 vec3 c=mix(g*1.0,vec3(1.,.97,.90),core*(.04+.88*hot))*(core*(.85+1.1*hot)+halo*(.55+1.6*hot));o=vec4(c*fg*smoothstep(1.,.75,abs(e)),0.);}`;
const MVS=HEAD+COMMON+`layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 c;uniform mat4 uObj;uniform float uSh,uGz;uniform vec2 uSd;out vec3 N,K,w;void main(){vec4 q=uObj*vec4(p,1.);if(uSh>.5){float h=max(q.z-uGz,0.);q.xy+=uSd*h;q.z=uGz+.35;}w=q.xyz;N=mat3(uObj)*n;K=c;gl_Position=uM*q;}`;
const MFS=HEAD+COMMON+`in vec3 N,K,w;out vec4 o;uniform float uSh,uA;void main(){if(uSh>.5){o=vec4(0.,0.,0.,.5*uA);return;}vec3 n=normalize(N),v=normalize(uEye-w);float k=max(dot(n,normalize(vec3(-.75,.25,.55))),0.),f=n.z*.5+.5,r=pow(1.-max(dot(n,v),0.),3.);vec3 c=K*(vec3(1.35,.98,.66)*k*1.35+mix(vec3(.07,.09,.14),vec3(.30,.40,.58),f)*.95)+vec3(1.,.55,.25)*r*.55;o=vec4(tone(c),uA);}`;
const PVS=HEAD+COMMON+`layout(location=0) in vec4 p;uniform vec4 uC[27];uniform float uA_[27];uniform float uPx;out float a;void main(){int id=int(p.z+.5);vec4 c=uC[id];float age=uA_[id];float d=length(p.xy-vec2(c.x+1740.*floor((p.x-c.x)/1740.+.5),c.y));vec2 q=p.xy;q.x+=1740.*floor((c.x-q.x)/1740.+.5);float b=age-d*.0032-fract(p.w*7.3)*.9;float L=1.3+fract(p.w*3.7)*1.2,f=b/L;a=(b<0.||f>1.)?0.:smoothstep(0.,.12,f)*(1.-f)*(1.-f);float z=3.+f*(12.+fract(p.w*11.1)*34.)*min(uD/230.,2.);
 vec3 w=vec3(q.x+sin(p.w*60.+uT*2.)*1.6*f,-q.y+cos(p.w*50.+uT*1.7)*1.6*f,z);gl_Position=uM*vec4(w,1.);gl_PointSize=clamp(uPx*(1.2+fract(p.w*5.1)*2.1),1.5,24.);if(a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
const PFS=HEAD+`in float a;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float k=exp(-r*5.);o=vec4(vec3(1.,.62,.22)*k*1.1+vec3(1.,.9,.7)*pow(k,6.),0.)*a;}`;
// standing letters: each rises on its own beat
const LVS=HEAD+COMMON+`layout(location=0) in vec4 p;layout(location=1) in vec2 t;uniform vec3 uP;uniform vec2 uX,uB;uniform float uS,uH,uAge,uOut;out vec2 uv;out float ly,h;void main(){float a=uAge-p.w*.055;float e=a<0.?0.:1.-exp(-a*6.5)*cos(a*9.);float dn=smoothstep(0.,1.,uOut*1.35-p.w*.03);float z=p.y*uH-uH*1.08*(1.-e)-uH*1.15*dn;vec2 q=uP.xy+uX*p.x*uS+uB*p.z*uH*.20;gl_Position=uM*vec4(q,uP.z+z,1.);uv=t;ly=p.z;h=p.y*uH+z-p.y*uH;if(uP.z+z<0.)h=-1.;h=z;}`;
const LFS=HEAD+COMMON+`in vec2 uv;in float ly,h;out vec4 o;uniform sampler2D tT;uniform float uAl;void main(){if(h<0.)discard;float a=texture(tT,uv).r;a=smoothstep(.35,.65,a);if(a<.02)discard;vec3 c=ly>.02?mix(vec3(.80,.36,.045),vec3(.16,.062,.012),ly):mix(vec3(.70,.82,.82),vec3(.95,.985,.98),smoothstep(1.,.35,uv.y))*1.0;o=vec4(ly>.02?tone(c):c,a*uAl);}`;
function prog_(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),nm=a.name.replace('[0]','');u[nm]=gl.getUniformLocation(p,a.name);}return{p,u};}
function vao(bufs,idx){const v=gl.createVertexArray();gl.bindVertexArray(v);for(const[d,ls]of bufs){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);let st=0;ls.forEach(l=>st+=l[1]);let o=0;for(const[loc,n]of ls){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,st*4,o*4);o+=n;}}
  let n=0;if(idx){const b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);n=idx.length;}gl.bindVertexArray(null);return{v,n};}
/* ---------- models (x forward, y left, z up) ---------- */
function mesh(){const V=[];const tri=(a,b,c,k)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hyp(...n)||1;for(const p of[a,b,c])V.push(...p,n[0]/l,n[1]/l,n[2]/l,...k);};
  const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k);};
  const lathe=(prof,k,o=[0,0,0],seg=16)=>{for(let i=0;i<prof.length-1;i++)for(let j=0;j<seg;j++){const f=(q,a)=>[q[0]+o[0],Math.cos(a)*q[1]+o[1],Math.sin(a)*q[1]+(q[2]||0)+o[2]],a0=j/seg*TAU,a1=(j+1)/seg*TAU,A=f(prof[i],a0),B=f(prof[i],a1),Cc=f(prof[i+1],a1),Dd=f(prof[i+1],a0),n=q=>{const y=q[1]-o[1],z=q[2]-o[2],l=hyp(y,z)||1;return[(prof[i][1]-prof[i+1][1])*.6,y/l,z/l];},kk=typeof k==='function'?k((prof[i][0]+prof[i+1][0])/2,(a0+a1)/2):k;for(const p of[A,B,Cc,A,Cc,Dd])V.push(...p,...n(p),...kk);}};
  const slab=(pts,t,k,axis=2)=>{const up=pts.map(p=>{const q=[...p];q[axis]+=t;return q;}),dn=pts.map(p=>{const q=[...p];q[axis]-=t;return q;});for(let i=1;i<pts.length-1;i++){tri(up[0],up[i],up[i+1],k);tri(dn[0],dn[i+1],dn[i],k);}for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length;quad(dn[i],dn[j],up[j],up[i],k);}};
  const box=(a,b,k)=>{const p=(i,j,l)=>[i?b[0]:a[0],j?b[1]:a[1],l?b[2]:a[2]];quad(p(0,0,1),p(1,0,1),p(1,1,1),p(0,1,1),k);quad(p(0,0,0),p(1,0,0),p(1,0,1),p(0,0,1),k);quad(p(1,1,0),p(0,1,0),p(0,1,1),p(1,1,1),k);quad(p(1,0,0),p(1,1,0),p(1,1,1),p(1,0,1),k);quad(p(0,1,0),p(0,0,0),p(0,0,1),p(0,1,1),k);};
  return{V,tri,quad,lathe,slab,box,done:()=>{const f=new Float32Array(V);const g=vao([[f,[[0,3],[1,3],[2,3]]]]);g.n=f.length/9;return g;}};}
function planeModel(){const m=mesh(),w=[.92,.94,.97],a=[.96,.50,.07],g=[.55,.60,.68],d=[.06,.09,.14];
  m.lathe([[1.0,.0,-.02],[.975,.035,-.018],[.93,.062,-.012],[.86,.084,-.004],[.74,.1],[.5,.104],[.2,.104],[-.2,.104],[-.45,.1,.003],[-.62,.084,.014],[-.78,.058,.032],[-.92,.03,.05],[-1.,.008,.06]],(x,q)=>{const s=Math.sin(q);return x>.86&&s>.35&&x<.95?d:x<-.5?a:Math.abs(s-.12)<.13&&x<.8?[.30,.36,.46]:w;},[0,0,0],20);
  for(const s of[1,-1]){const o=q=>s>0?q:q.slice().reverse();m.slab(o([[.26,.07*s,-.045],[-.10,.92*s,.055],[-.20,.92*s,.055],[-.17,.36*s,-.01],[-.20,.07*s,-.045]]),.010,w);m.slab(o([[-.10,.92*s,.055],[-.17,.97*s,.14],[-.215,.97*s,.14],[-.20,.92*s,.055]]),.006,a);
    m.slab(o([[-.70,.03*s,.055],[-.88,.36*s,.085],[-.95,.36*s,.085],[-.90,.03*s,.055]]),.007,w);m.lathe([[.27,.030],[.29,.046],[.20,.053],[.06,.046],[-.02,.028]],a,[0,.31*s,-.085],12);m.box([.0,.30*s-.008,-.06],[.18,.30*s+.008,-.012],g);}
  m.slab([[-.60,0,.09],[-.86,0,.40],[-.97,0,.40],[-.93,0,.07]],.009,a,1);return m.done();}
function shipModel(){const m=mesh(),w=[.95,.96,.98],b=[.10,.26,.55],a=[1,.5,.1],d=[.10,.16,.24];const pr=(z,s)=>[[1.0*s,0,z],[.72,.155*s,z],[.3,.19*s,z],[-.86,.175*s,z],[-.92,.12,z],[-.92,-.12,z],[-.86,-.175*s,z],[.3,-.19*s,z],[.72,-.155*s,z]];
  const loft=(A,B,k)=>{for(let i=0;i<A.length;i++){const j=(i+1)%A.length;m.quad(A[i],B[i],B[j],A[j],k);m.quad(A[i],A[j],B[j],B[i],k);}},cap=(A,k)=>{for(let i=1;i<A.length-1;i++)m.tri(A[0],A[i+1],A[i],k),m.tri(A[0],A[i],A[i+1],k);};
  loft(pr(-.02,.9),pr(.15,1.04),b);cap(pr(.15,1.04),w);const dk=(x0,x1,y,z0,z1)=>{m.box([x0,-y,z0],[x1,y,z1],w);m.box([x0-.004,-y-.004,z0+.022],[x1+.004,y+.004,z0+.036],d);};
  dk(-.84,.66,.160,.15,.21);dk(-.82,.60,.156,.21,.27);dk(-.80,.54,.150,.27,.33);dk(-.70,.46,.135,.33,.385);m.box([.30,-.17,.385],[.42,.17,.43],w);m.box([-.46,-.05,.385],[-.26,.05,.53],a);m.box([-.45,-.055,.50],[-.27,.055,.53],d);return m.done();}
/* ---------- names ---------- */
const NAME={korea:'SOUTH KOREA',bali:'INDONESIA',hk:'HONG KONG',cruise:'ALL ABOARD',srilanka:'SRI LANKA',home:'HOME'};
function nameGeo(id){if(NAMES[id])return NAMES[id];const s=NAME[id]||(C[id]?C[id].name.toUpperCase():id.toUpperCase()),c=document.createElement('canvas'),x=c.getContext('2d'),fs=150,f=`800 ${fs}px "Big Shoulders Display",Impact,sans-serif`;x.font=f;const sp=4;let tw=0;const ad=[...s].map(ch=>{const w=x.measureText(ch).width;const o=tw;tw+=w+sp;return[o,w];});
  c.width=Math.ceil(tw+20);c.height=132;x.font=f;x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.textBaseline='alphabetic';[...s].forEach((ch,i)=>x.fillText(ch,10+ad[i][0],122));
  const V=[],cw=c.width,LAY=9;for(let l=LAY-1;l>=0;l--)ad.forEach(([o,w],i)=>{const a=(o+10-sp/2)/cw,b=(o+10+w+sp/2)/cw,z=l/(LAY-1);for(const[q,r]of[[a,0],[b,0],[b,1],[a,0],[b,1],[a,1]])V.push(q-.5,r,z,i,q,1-r);});
  const g=vao([[new Float32Array(V),[[0,4],[1,2]]]]);g.n=V.length/6;g.asp=cw/132;g.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,g.t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);tp(gl.LINEAR_MIPMAP_LINEAR,gl.CLAMP_TO_EDGE);return NAMES[id]=g;}
const tp=(f,w)=>{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f===gl.NEAREST?f:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);};
/* ---------- load ---------- */
const img=u=>new Promise((ok,no)=>{const i=new Image();i.decoding='async';i.onload=()=>ok(i);i.onerror=()=>no(Error('Could not load '+u));i.src=BASE+u;});
function load(onp){return loading||(loading=(async()=>{
  cv=document.createElement('canvas');cv.className='film-cv';gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('This browser cannot draw the 3D map.');
  const big=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=8192,F={tRel:big?'relief.webp':'relief-s.webp',tBor:'borders.webp',tCol:'colour.webp',tCoast:'coast.webp',tOut:'outline.webp',tWho:'who.png',tH:'height.webp',tCl:'clouds.webp'};let n=0;const ks=Object.keys(F);
  const ims=await Promise.all(ks.map(k=>img(F[k]).then(i=>{onp&&onp(++n/ks.length);return i;})));
  const an=gl.getExtension('EXT_texture_filter_anisotropic');gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  ks.forEach((k,j)=>{const t=TX[k]=gl.createTexture(),c=k==='tCol';gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,c?gl.RGB8:gl.R8,c?gl.RGB:gl.RED,gl.UNSIGNED_BYTE,ims[j]);const mip=/tRel|tCol|tCl/.test(k);if(mip)gl.generateMipmap(gl.TEXTURE_2D);tp(k==='tWho'?gl.NEAREST:mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR,/tWho|tOut|tCoast|tBor/.test(k)?gl.CLAMP_TO_EDGE:gl.REPEAT);if(mip&&an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,k==='tCl'?1:6);});
  const hc=document.createElement('canvas');hc.width=870;hc.height=330;const hx=hc.getContext('2d',{willReadFrequently:true});hx.drawImage(ims[ks.indexOf('tH')],0,0,870,330);hgt={w:870,h:330,d:hx.getImageData(0,0,870,330).data};
  await (document.fonts?Promise.race([document.fonts.load('800 80px "Big Shoulders Display"','WEST'),new Promise(r=>setTimeout(r,2500))]):0);
  PR.g=prog_(GVS,GFS);PR.s=prog_(SVS,SFS);PR.c=prog_(CVS,CFS);PR.r=prog_(RVS,RFS);PR.m=prog_(MVS,MFS);PR.p=prog_(PVS,PFS);PR.l=prog_(LVS,LFS);
  const nx=440,ny=380,v=new Float32Array((nx+1)*(ny+1)*2),ix=new Uint32Array(nx*ny*6);let q=0;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){v[q++]=i/nx;v[q++]=j/ny;}q=0;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;ix[q++]=a;ix[q++]=b;ix[q++]=a+1;ix[q++]=a+1;ix[q++]=b;ix[q++]=b+1;}
  GEO.g=vao([[v,[[0,2]]]],ix);GEO.q=vao([[new Float32Array([0,0,1,0,0,1,1,1]),[[0,2]]]]);GEO.plane=planeModel();GEO.ship=shipModel();
  GEO.p=vao([[new Float32Array(T.pts.flatMap(([x,y,i],k)=>[x,y,i,(k*.6180339)%1])),[[0,4]]]]);GEO.p.n=T.pts.length;
  buildTrip();
  const lin=h=>(h[0]==='#'?[1,3,5].map(i=>parseInt(h.substr(i,2),16)):h.match(/\d+/g).slice(0,3).map(Number)).map(v=>Math.pow(v/255,2.2)),CO=window.TRIP_COLS||{},cols=LEGS.map(l=>lin(l.to.n==='Home'?CO.home||'#D9574A':CO[l.to.c||'laos']||'#F2A93C'));let ci=0;const colAt=i=>{while(ci<LEGS.length-1&&i>LEGS[ci].k1)ci++;while(ci&&i<LEGS[ci].k0)ci--;const a=cols[ci],b=cols[Math.max(ci-1,0)],f=ss(LEGS[ci].k0,LEGS[ci].k1,i);return a.map((v,j)=>mix(b[j],v,f));};
  const R=[];S.forEach((p,i)=>{const a=S[Math.max(i-1,0)],b=S[Math.min(i+1,S.length-1)],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hyp(...d)||1;for(const s of[-1,1])R.push(...p,p[0]+d[0]/l,p[1]+d[1]/l,p[2]+d[2]/l,i,s,...colAt(i));});
  GEO.r=vao([[new Float32Array(R),[[0,3],[1,3],[2,2],[3,3]]]]);GEO.r.n=S.length*2;ready=true;
})().catch(e=>{loading=null;throw e;}));}
/* ---------- draw ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;};
const use=(P,M,E,t,d)=>{gl.useProgram(P.p);const u=P.u;u.uM&&gl.uniformMatrix4fv(u.uM,false,M);u.uEye&&gl.uniform3fv(u.uEye,E);u.uRes&&gl.uniform2f(u.uRes,cv.width,cv.height);u.uT&&gl.uniform1f(u.uT,t);u.uD&&gl.uniform1f(u.uD,d);u.uN&&gl.uniform1f(u.uN,NW);return u;};
const tex=(u,l)=>l.forEach((k,i)=>{if(u[k]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,TX[k]);gl.uniform1i(u[k],i);}});
let NW=1;const UC=new Float32Array(27*4),UA=new Float32Array(27),RMAX={};
function state(t,still){           // which countries are awake, and how far the colour has spread
  UA.fill(-1);IDS.forEach((id,i)=>{let x=0,y=0,R=0,w=0;const e=T.ext[id];
    if(id==='canada'){[x,y]=S[0];R=t>1.1?700*(1-Math.pow(1-clamp((t-1.1)/1.9,0,1),2)):0;w=t>1.1?Math.exp(-(t-1.1)*1.6)*.8:0;if(ARR.home&&t>ARR.home.t){w=Math.exp(-(t-ARR.home.t)*1.2);UA[i]=t-ARR.home.t;}}
    else if(e&&ARR[id]){const a=ARR[id];x=a.x;y=a.y;const far=RMAX[id]||(RMAX[id]=Math.max(hyp(e[0]-W-x,e[1]-y),hyp(e[2]-W-x,e[1]-y),hyp(e[0]-W-x,e[3]-y),hyp(e[2]-W-x,e[3]-y))+40),q=t-a.t;
      if(q>0){const T0=.75+far/420;R=far*(1-Math.pow(1-clamp(q/T0,0,1),2.4))+10*Math.min(q*8,1);w=Math.exp(-Math.max(q-.25,0)*1.5)*ss(0,.12,q);if(w<.004)w=0;UA[i]=q;}
      if(still&&still(id)&&t<1.3){R=Math.max(R,far*1.2*(1-ss(.1,1.2,t)));}}
    UC.set([x,y,R,w],i*4);});}
function draw(t,cam,opt={}){
  const w=cv.width,h=cv.height,asp=w/h,fy=1/Math.tan(FOV/2),ct=Math.cos(cam.tilt),st=Math.sin(cam.tilt),cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),hd=[-sy,cy,0];
  const E=[cam.x-hd[0]*st*cam.d,-cam.y-hd[1]*st*cam.d,ct*cam.d],F=[hd[0]*st,hd[1]*st,-ct],R=[cy,sy,0],U=[hd[0]*ct,hd[1]*ct,st];
  const n=cam.d*.04,f=cam.d*14,dt=(a)=>-(a[0]*E[0]+a[1]*E[1]+a[2]*E[2]),V=new Float32Array([R[0],U[0],-F[0],0,R[1],U[1],-F[1],0,R[2],U[2],-F[2],0,dt(R),dt(U),-dt(F),1]),P=new Float32Array([fy/asp,0,0,0,0,fy,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]),M=mul(P,V);
  gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearColor(.01,.02,.04,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const L=cam.lift,D=cam.d;let u;NW=1-ss(.55,1.1,Math.abs(cam.yaw));const y0=-60-1100*(1-NW);
  // ground: a sheet that follows the camera, snapped so it never swims
  const cell=D>900?8:4,gw=440*cell,ox=Math.floor((cam.x-sy*st*D*.5-gw/2)/cell)*cell;
  u=use(PR.g,M,E,t,D);tex(u,['tRel','tBor','tCol','tCoast','tOut','tWho','tCl','tH']);gl.uniform4f(u.uO,ox,y0,gw,1460-y0);gl.uniform1f(u.uLift,L);gl.uniform4fv(u.uC,UC);gl.uniform1f(u.uLit,opt.map?1:1-ss(DUR-1.6,DUR-.5,t));
  let wv=[0,0,0,0];for(const k in ARR){const q=t-ARR[k].t;if(q>0&&q<1.6)wv=[ARR[k].x,ARR[k].y,q*Math.min(D*.32,120),Math.pow(1-q/1.6,2)*L];}gl.uniform4fv(u.uWave,wv);
  gl.bindVertexArray(GEO.g.v);gl.drawElements(gl.TRIANGLES,GEO.g.n,gl.UNSIGNED_INT,0);
  // sky
  gl.depthFunc(gl.LEQUAL);u=use(PR.s,M,E,t,D);gl.uniform3fv(u.uF,F);gl.uniform3fv(u.uR,R);gl.uniform3fv(u.uU,U);gl.uniform2f(u.uTan,asp/fy,1/fy);gl.bindVertexArray(GEO.q.v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(opt.map)return;
  gl.enable(gl.BLEND);gl.depthMask(false);
  // clouds drift between ground and plane
  const cz=Math.min(26,D*.10);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);u=use(PR.c,M,E,t,D);tex(u,['tCl']);gl.uniform4f(u.uO,ox,-50,gw,760);gl.uniform1f(u.uZ,cz);gl.uniform1f(u.uA,.26*L*ss(160,420,D));gl.bindVertexArray(GEO.q.v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  const K=head(t),seaA=LEGS.filter(l=>l.kind==='ship'),s0=seaA[0].k0,s1=seaA[seaA.length-1].k1,dpr=w/VW,cur=legAt(t),pos=at(K);
  // route: shadow, then light
  const rib=(sh,wd)=>{u=use(PR.r,M,E,t,D);gl.uniform1f(u.uW,wd*dpr);gl.uniform1f(u.uFlatZ,sh);gl.uniform1f(u.uLift,Math.max(L,.05));gl.uniform1f(u.uK,K);gl.uniform1f(u.uShadow,sh);u.uPx&&gl.uniform1f(u.uPx,dpr);gl.uniform1f(u.uSea0,s0);gl.uniform1f(u.uSea1,s1);gl.bindVertexArray(GEO.r.v);gl.drawArrays(gl.TRIANGLE_STRIP,0,GEO.r.n);};
  if(t>LEGS[0].t0){gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);rib(1,3.4);}
  // letters
  for(const id in ARR){const a=ARR[id],q=t-a.t-.05;const ks=Object.keys(ARR),nx=ARR[ks[ks.indexOf(id)+1]];const lv=LEGS.find(l=>l.from.c===id&&l.to.c!==id),end=id==='home'?a.t+1.5:lv?lv.t0+(id==='cruise'?-.1:.12):1e9;if(q<0||t>end+.8)continue;
    const g=nameGeo(id),F2=id==='home'?[a.x,a.y,PORT?250:430]:frame(id),wd=Math.min(F2[2]*(PORT?.80:.46),F2[2]*(PORT?.27:.125)*g.asp),yaw=.05,hx=[-Math.sin(yaw),Math.cos(yaw)],X=[Math.cos(yaw),Math.sin(yaw)],off=F2[2]*(PORT?.40:.17);
    let bx=F2[0]+hx[0]*off,by=-F2[1]+hx[1]*off,bz=0;for(let i=-2;i<=2;i++)bz=Math.max(bz,ground(bx+X[0]*wd*i*.22,-(by+X[1]*wd*i*.22)));
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);u=use(PR.l,M,E,t,D);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,g.t);gl.uniform1i(u.tT,0);gl.uniform3f(u.uP,bx,by,bz*.8);gl.uniform2fv(u.uX,X);gl.uniform2fv(u.uB,hx);gl.uniform1f(u.uS,wd);gl.uniform1f(u.uH,wd/g.asp*1.12);gl.uniform1f(u.uAge,q);gl.uniform1f(u.uOut,ss(end,end+.75,t));gl.uniform1f(u.uAl,1);gl.bindVertexArray(g.v);gl.drawArrays(gl.TRIANGLES,0,g.n);}
  gl.blendFunc(gl.ONE,gl.ONE);if(t>LEGS[0].t0)rib(0,13);
  // plane or ship
  const vis=cur.kind==='hop'?0:ss(cur.t0-.05,cur.t0+.28,t)*(1-ss(cur.t1-.05,cur.t1+.32,t));
  if(vis>.01){const ship=cur.kind==='ship',a=at(K-1.2),b=at(K+1.2);let dx=b[0]-a[0],dy=-(b[1]-a[1]),dz=ship?0:b[2]-a[2];const l=hyp(dx,dy)||1,yw=Math.atan2(dy,dx),pt=clamp(Math.atan2(dz,l),-.5,.5)*.8,a2=at(K+4),b2=at(K+6),t2=Math.atan2(-(b2[1]-a2[1]),b2[0]-a2[0]);let tr=t2-yw;tr=Math.atan2(Math.sin(tr),Math.cos(tr));const ro=ship?Math.sin(t*2.2)*.03:clamp(-tr*5,-.6,.6),z=vis*D*(ship?.040:.050)*(PORT?1:.85);
    const cY=Math.cos(yw),sY=Math.sin(yw),cP=Math.cos(pt),sP=Math.sin(pt),cR=Math.cos(ro),sR=Math.sin(ro),fw=[cY*cP,sY*cP,sP],le=[-sY*cR-cY*sP*sR,cY*cR-sY*sP*sR,cP*sR],up=[fw[1]*le[2]-fw[2]*le[1],fw[2]*le[0]-fw[0]*le[2],fw[0]*le[1]-fw[1]*le[0]];
    const O=new Float32Array([...fw.map(v=>v*z),0,...le.map(v=>v*z),0,...up.map(v=>v*z),0,pos[0],-pos[1],pos[2]*L+(ship?.2:z*.14),1]),G=ship?GEO.ship:GEO.plane,gz=ship?.6:ground(pos[0],pos[1]);
    const mdl=sh=>{u=use(PR.m,M,E,t,D);gl.uniformMatrix4fv(u.uObj,false,O);gl.uniform1f(u.uSh,sh);gl.uniform1f(u.uGz,gz);gl.uniform2f(u.uSd,.55,-.25);gl.uniform1f(u.uA,vis);gl.bindVertexArray(G.v);gl.drawArrays(gl.TRIANGLES,0,G.n);};
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true);gl.colorMask(false,false,false,false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-2);mdl(1);gl.colorMask(true,true,true,true);gl.depthFunc(gl.EQUAL);gl.depthMask(false);gl.enable(gl.STENCIL_TEST);mdl(1);gl.disable(gl.STENCIL_TEST);gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);mdl(0);gl.enable(gl.BLEND);gl.depthMask(false);}
  gl.depthMask(true);gl.disable(gl.BLEND);
}
function size(vw,vh,q){VW=vw;VH=vh;PORT=vw<vh;FOV=PORT?.95:.80;cv.width=Math.round(vw*q);cv.height=Math.round(vh*q);}
window.Film={load,size,draw,state,camAt,flatCam,buildCam,get DUR(){return DUR;},get cv(){return cv;},get ARR(){return ARR;},get LEGS(){return LEGS;},set START(v){START=v;},head,at,C,legAt,W,H};
})();
