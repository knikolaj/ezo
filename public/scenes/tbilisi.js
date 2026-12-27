{
/* ---------- helpers ---------- */
const W=1920,H=1080,M=60,$=i=>document.getElementById(i),cv=$('cv'),CV=cv.getContext('2d',{alpha:false});
let g=CV;
let seed=7;const R=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
/* an added detail runs on its own random sequence, so everything painted after it stays as it was */
const keep=(n,f)=>{const o=seed;seed=n;f();seed=o};
const rr=(a,b)=>a+R()*(b-a),pick=a=>a[Math.floor(R()*a.length)];
const ur=(a,b)=>a+Math.random()*(b-a),up=a=>a[Math.floor(Math.random()*a.length)];
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hex=a=>'#'+a.map(v=>Math.round(cl(v,0,255)).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{a=rgb(a);b=rgb(b);return hex(a.map((v,i)=>v+(b[i]-v)*t))};
const sh=(c,t)=>t<0?mix(c,'#1b1638',-t):mix(c,'#fff6e6',t);
const poly=(c,p,f)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();if(f){c.fillStyle=f;c.fill()}};
const rect=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
const round=(c,x,y,w,h,r,f)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=f;c.fill()};
const ell=(c,x,y,a,b,f)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fillStyle=f;c.fill()};
const line=(c,p,col,w)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.stroke()};
const SNOW='#f3f5ff',SNOWS='#c3cdea';

/* ---------- palettes ---------- */
const P={
 deep:{sky:['#050818','#0e1735','#26315c'],amb:'#323c68',fog:'#182142',star:1.25,lamp:1,on:.14,vs:['#070f33','#10306e','#33648a']},
 night:{sky:['#1a2850','#3c5188','#8f9bbd'],amb:'#7886b8',fog:'#53659a',star:1,lamp:1,on:.6,vs:['#12286a','#2456ac','#6fa6b8']},
 dusk:{sky:['#56689a','#b596b0','#f5c9a4'],amb:'#bdb2cc',fog:'#b79db2',star:.25,lamp:.8,on:.52,vs:['#2c4f9e','#6f86c0','#f0bf58']},
 day:{sky:['#8fb4d2','#c6d9e2','#f6ead8'],amb:'#f7f3f0',fog:'#d6e0e8',star:0,lamp:.1,on:.1,vs:['#2f74ba','#69acd2','#dfe3b0']}};
const blend=(a,b,t)=>({vs:a.vs.map((c,i)=>mix(c,b.vs[i],t)),sky:a.sky.map((c,i)=>mix(c,b.sky[i],t)),amb:mix(a.amb,b.amb,t),fog:mix(a.fog,b.fog,t),star:a.star+(b.star-a.star)*t,lamp:a.lamp+(b.lamp-a.lamp)*t,on:a.on+(b.on-a.on)*t});
const atHour=h=>{const k=[[0,'deep'],[5.5,'deep'],[7,'night'],[8.3,'dusk'],[9.8,'day'],[15,'day'],[16.7,'dusk'],[18.5,'night'],[22,'night'],[23.5,'deep'],[24,'deep']];
 for(let i=1;i<k.length;i++)if(h<=k[i][0])return blend(P[k[i-1][1]],P[k[i][1]],(h-k[i-1][0])/(k[i][0]-k[i-1][0]));return P.deep};
let pal=P.dusk,cache={};
const A=(c,l=0)=>{const k=c+l;if(cache[k])return cache[k];const a=rgb(c),m=rgb(pal.amb),w=[255,205,140],o=a.map((v,i)=>v*(m[i]/255+w[i]/255*l*pal.lamp)),v=pigment(...o);return cache[k]=hex(o.map((q,i)=>cl(q,0,255)+(v[i]-cl(q,0,255))*mood*.85))};

/* ---------- friends ---------- */
const LONG=[24,0,18,0,25,0,22,0,17,0];
const ST={work:'Working',tea:'Tea break',away:'Away',off:'Offline'};
let F=[['Anna','writing an essay','work','#7a4636','#6f9490','#eebd7c'],['Mike','fixing bugs','work','#4a3a40','#b0685a','#e9ae7a'],
['Sonya','drawing a layout','tea','#c99a5c','#857ba3','#f0c68e'],['Leo','preparing a talk','work','#5a4236','#c2985a','#e6b583'],
['Nika','sorting email','away','#3d343c','#a56a7c','#ecbd86'],['Tim','editing video','work','#3d343c','#5f7f9c','#e6ac82'],
['Vera','learning Georgian','work','#96543a','#748f6a','#edbb7c'],['George','','off','#6a4e3c','#8a6a90','#e4b684'],
['Dasha','doing the budget','tea','#5f3f34','#b97a68','#eec48e'],['You','building a town','work','#4a3d46','#c7a55c','#f0bb80']]
.map(a=>({name:a[0],task:a[1],st:a[2],hair:a[3],top:a[4],wall:a[5],lv:a[2]=='off'?0:1,ph:Math.random()*9}));
let set={time:'dusk',snow:'1',names:false,style:'drift',cam:'auto',sound:false,vol:.5};
/* settings and English edits saved by the first version still load */
try{const o=JSON.parse(localStorage.getItem('cozy-tbilisi-old')||'{}'),n=JSON.parse(localStorage.getItem('cozy-tbilisi')||'null'),s=n||{set:{...o.set,names:false},f:(o.f||[]).map(f=>/[\u0400-\u04ff]/.test((f.name||'')+(f.task||''))?{}:f)};Object.assign(set,s.set);(s.f||[]).forEach((o,i)=>F[i]&&Object.assign(F[i],o))}catch{}
/* window.ROOM is set by net.js on an invite page: friends then come from the server, not from the demo list */
const LOOKS=F.map(({hair,top})=>({hair,top})),ONLINE=!!window.ROOM;
if(ONLINE)F.forEach(f=>Object.assign(f,{name:'',task:'',st:'off',lv:0}));
const save=()=>{try{localStorage.setItem('cozy-tbilisi',JSON.stringify({set,...(ONLINE?{}:{f:F.map(({name,task,st,mine})=>mine?{name,task,st,mine}:{})})}))}catch{}};

let S=1;
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
/* Safari gives picture memory back only when a canvas is made tiny */
const drop=(...l)=>{for(const c of l)if(c)c.width=c.height=1};
const world=()=>{const c=mkc((W+2*M)*S,H*S),x=c.getContext('2d');x.setTransform(S,0,0,S,M*S,0);return[c,x]};
/* ---------- watercolour ---------- */
/* tileable 512px noise fields: big = washes, mid = wobble, fine = pigment grain */
const field=(cells,oct)=>{const o=new Float32Array(262144);let amp=1,tot=0;for(let k=0;k<oct;k++){const n=cells<<k,a=new Float32Array(n*n).map(()=>R()),st=512/n;for(let y=0;y<512;y++){const fy=y/st,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),r0=(y0%n)*n,r1=((y0+1)%n)*n;for(let x=0;x<512;x++){const fx=x/st,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%n,p=a[r0+x0]+(a[r0+x1]-a[r0+x0])*sx,q=a[r1+x0]+(a[r1+x1]-a[r1+x0])*sx;o[y<<9|x]+=(p+(q-p)*sy)*amp}}tot+=amp;amp*=.5}
 let lo=9,hi=0;for(let i=0;i<o.length;i++){o[i]/=tot;lo=Math.min(lo,o[i]);hi=Math.max(hi,o[i])}for(let i=0;i<o.length;i++)o[i]=(o[i]-lo)/(hi-lo);return o};
const BIG=field(3,5),MID=field(24,3),FINE=field(128,3),WOB=field(18,2);
const at=(f,x,y)=>f[(y&511)<<9|(x&511)],ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
function watercolour(cn,c,amt=1,wob=3.6){const w=cn.width,h=cn.height,sm=mkc(w/7,h/7),sc=sm.getContext('2d');sc.imageSmoothingQuality='high';sc.drawImage(cn,0,0,sm.width,sm.height);
 const bc=mkc(w,h),b=bc.getContext('2d',{willReadFrequently:true});b.imageSmoothingQuality='high';b.drawImage(sm,0,0,w,h);
 const src=c.getImageData(0,0,w,h),s=src.data,bd=b.getImageData(0,0,w,h).data,out=c.createImageData(w,h),d=out.data,inv=1/S;
 for(let j=0;j<h;j++){const v=j*inv|0;for(let i=0;i<w;i++){const u=i*inv|0,o=(j*w+i)*4,X=i+(at(WOB,u,v)-.5)*wob*S+(at(FINE,u,v)-.5)*.9*S,Y=j+(at(WOB,u+197,v+83)-.5)*wob*S+(at(FINE,u+61,v+17)-.5)*.9*S,x=X|0,y=Y|0;if(X<0||Y<0||x>=w-1||y>=h-1){d[o]=s[o];d[o+1]=s[o+1];d[o+2]=s[o+2];d[o+3]=s[o+3];continue}
  const q=(y*w+x)*4,q1=q+4,q2=q+w*4,q3=q2+4,fx=X-x,fy=Y-y,k0=(1-fx)*(1-fy)*s[q+3],k1=fx*(1-fy)*s[q1+3],k2=(1-fx)*fy*s[q2+3],k3=fx*fy*s[q3+3],a=k0+k1+k2+k3;if(a<3)continue;let r=(s[q]*k0+s[q1]*k1+s[q2]*k2+s[q3]*k3)/a,g0=(s[q+1]*k0+s[q1+1]*k1+s[q2+1]*k2+s[q3+1]*k3)/a,bb=(s[q+2]*k0+s[q1+2]*k1+s[q2+2]*k2+s[q3+2]*k3)/a;const big=at(BIG,u,v),big2=at(BIG,u*2+140,v*2+60),fi=at(FINE,u*2,v*2);
  if(bd[o+3]>200){const l=(r*3+g0*6+bb)/10,lb=(bd[o]*3+bd[o+1]*6+bd[o+2])/10,e=(l-lb)*(l<lb?.5:.1)*amt,m=ss(.55,.85,big2)*.34*amt;r+=e+(bd[o]-r)*m;g0+=e+(bd[o+1]-g0)*m;bb+=e*.8+(bd[o+2]-bb)*m}
  const lum=(r+g0+bb)/765,hue=(at(BIG,u+300,v+210)-.5)*.2*amt;let t=1+((big-.5)*.34+(big2-.5)*.3)*amt+(fi-.5)*(.34-.2*lum);const k=(big2*6)%1;if(k<.09)t*=.94;
  r*=t*(1+hue);g0*=t;bb*=t*(1-hue);const pw=ss(.58,.95,big)*.27*amt;d[o]=r+(255-r)*pw;d[o+1]=g0+(252-g0)*pw;d[o+2]=bb+(246-bb)*pw;d[o+3]=a}}
 c.putImageData(out,0,0);drop(sm,bc)}

/* ---------- layers ---------- */
class Layer{constructor(par,fog,draw,o={}){this.par=par;this.fog=fog;this.draw=draw;this.o=o;this.dirty=new Set()}
 bake(){this.wins=[];this.lights=[];this.shops=[];const cn=mkc((W+2*M)*S,H*S),c=cn.getContext('2d',{willReadFrequently:true});c.setTransform(S,0,0,S,M*S,0);drop(this.alb,this.lit);this.alb=cn;this.draw(c,this);watercolour(cn,c,1,this.o.wob);this.al=null;this.lit=mkc((W+2*M)*S,H*S);this.l=this.lit.getContext('2d',{willReadFrequently:!!GP});this.l.setTransform(S,0,0,S,M*S,0)}
 tint(){const [o,c]=world(),full=im=>c.drawImage(im,-M,0,W+2*M,H);full(this.alb);
  c.globalCompositeOperation='multiply';rect(c,-M,0,W+2*M,H,pal.amb);
  c.globalCompositeOperation='source-over';c.globalAlpha=this.fog;const f=c.createLinearGradient(0,150,0,900);f.addColorStop(0,mix(pal.fog,pal.sky[1],.3));f.addColorStop(1,mix(pal.fog,pal.sky[2],.35));rect(c,-M,0,W+2*M,H,f);c.globalAlpha=1;
  if(this.o.mist){const[y0,y1,a]=this.o.mist,k=rgb(mix(pal.fog,pal.sky[2],.6)).join(),q=c.createLinearGradient(0,y0,0,y1);q.addColorStop(0,`rgba(${k},0)`);q.addColorStop(1,`rgba(${k},${a})`);rect(c,-M,y0,W+2*M,H-y0,q)}
  c.globalCompositeOperation='destination-in';full(this.alb);
  if(this.lights.length&&pal.lamp>.05){const [q,k]=world();rect(k,-M,0,W+2*M,H,'#000');k.globalCompositeOperation='lighter';
   for(const[x,y,r,a,sy=1]of this.lights){k.save();k.translate(x,y);k.scale(1,sy);const d=k.createRadialGradient(0,0,0,0,0,r);d.addColorStop(0,`rgba(255,196,118,${a*.86})`);d.addColorStop(.35,`rgba(255,164,86,${a*.4})`);d.addColorStop(1,'rgba(255,130,60,0)');k.fillStyle=d;k.fillRect(-r,-r,2*r,2*r);k.restore()}
   k.globalCompositeOperation='multiply';k.drawImage(this.alb,-M,0,W+2*M,H);k.globalCompositeOperation='destination-in';k.drawImage(this.alb,-M,0,W+2*M,H);
   c.globalCompositeOperation='lighter';c.globalAlpha=pal.lamp;full(q);c.globalAlpha=1;drop(q)}
  if(this.o.fade){c.globalCompositeOperation='destination-in';const f=c.createLinearGradient(0,this.o.fade[0],0,this.o.fade[1]);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,'#000');rect(c,-M,0,W+2*M,H,f);c.globalCompositeOperation='source-over'}
  this.a=o;this.b=null;this.mx=-1;if(!GP){if(!this.img||this.img.width!=o.width)[this.img,this.imC]=world();blendLayer(this)}todo.push(this);
  const s=mkc(510,270),y=s.getContext('2d',{willReadFrequently:true});y.drawImage(o,0,0,510,270);if(!this.al){const d=y.getImageData(0,0,510,270).data;this.al=new Uint8Array(137700).map((_,i)=>d[i*4+3])}y.globalCompositeOperation='source-in';rect(y,0,0,510,270,'#000');this.sil=s;
  this.l.clearRect(-M,0,W+2*M,H);for(const s of this.shops)s(this.l);
  for(const w of this.wins){w.on=w.r<pal.on;w.lv=w.on?1:0;w.next=ur(5,240);litWin(this.l,w)}
  this.ml=-1;this.newA=this.litAll=true;this.newB=false
 }}
/* sky: warped gradient with blooms and drying lines */
let skyI,cloudI=[];
/* ---------- style: watercolour that slowly turns into thick late-1880s brushwork and back ---------- */
/* mood 0 = watercolour, 1 = strokes. It never reaches either end completely. */
const CYCLE=660;let mood=.12,moodA=-1,styleT=0;
const moodGoal=()=>set.style=='water'?.1:set.style=='gogh'?.94:.1+.84*(.5-.5*Math.cos(styleT/CYCLE*TAU));
/* pigments: shadows go to Prussian and ultramarine, warm lights to chrome yellow, greens to viridian */
function pigment(r,g0,b,j=0,out=[0,0,0]){r=r*1.07+5;g0=g0*1.07+5;b=b*1.07+7;const l=(r*3+g0*6+b)/2550,av=(r+g0+b)/3;let R0=av+(r-av)*1.5,G=av+(g0-av)*1.42,B=av+(b-av)*1.5;
 if(l<.42){const k=(.42-l)*.8*(1-cl((r-b)/60)*.6);R0+=(18-R0)*k;G+=(44-G)*k;B+=(122-B)*k}
 const warm=cl((r-b)/110);if(l>.42&&warm>0){const k=warm*.34*cl((l-.42)*3);R0+=(250-R0)*k;G+=(192-G)*k;B+=(42-B)*k}
 const gr=cl((g0-Math.max(r,b))/24);if(gr>0){R0+=(28-R0)*gr*.4;G+=(118-G)*gr*.3;B+=(92-B)*gr*.4}
 const cool=cl((b-r)/60);if(cool>0){R0+=(36-R0)*cool*.2;G+=(92-G)*cool*.13;B+=(184-B)*cool*.24}
 if(j){const n=(j*7.13)%1,d=(j-.5)*46;R0+=d;G+=d;B+=d*.7;if(n<.13){R0+=16;G+=30;B-=16}else if(n<.28){R0-=26;G+=4;B+=36}else if(n<.36){R0+=34;G+=16;B-=26}else if(n<.42){R0-=16;G+=26;B+=8}}
 out[0]=cl(R0,0,255);out[1]=cl(G,0,255);out[2]=cl(B,0,255);return out}
const vgHex=c=>hex(pigment(...rgb(c)));
/* repaints a finished picture with short directional strokes; strong edges steer the brush, calm areas follow dir() */
function brush(im,w,h,x0,o={}){const r=o.r||.5,sw=Math.ceil(w*r),sh0=Math.ceil(h*r),sm=mkc(sw,sh0),sc=sm.getContext('2d',{willReadFrequently:true});sc.drawImage(im,0,0,sw,sh0);const d=sc.getImageData(0,0,sw,sh0).data,lum=new Float32Array(sw*sh0);for(let i=0;i<lum.length;i++)lum[i]=Math.sqrt((d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10)*15.2*(d[i*4+3]/255);
 const cn=mkc(im.width,im.height),c=cn.getContext('2d',{willReadFrequently:!!o.lite});c.drawImage(im,0,0);c.setTransform(im.width/w,0,0,im.height/h,0,0);c.globalCompositeOperation='source-atop';c.lineCap='round';
 const dir=o.dir||(()=>0),st=o.step||8,big=o.big||1,col=[0,0,0];let s0=o.seed||11;const Q=()=>((s0=(s0*16807)%2147483647)-1)/2147483646;
 const grad=(X,Y)=>{const i=Y*sw+X;return[lum[i+2-sw]+2*lum[i+2]+lum[i+2+sw]-lum[i-2-sw]-2*lum[i-2]-lum[i-2+sw],lum[i+2*sw-1]+2*lum[i+2*sw]+lum[i+2*sw+1]-lum[i-2*sw-1]-2*lum[i-2*sw]-lum[i-2*sw+1]]};
 const pass=(step,len,wid,lo,hi,al)=>{c.globalAlpha=al;for(let y=step/2;y<h;y+=step)for(let x=step/2;x<w;x+=step){const px=x+(Q()-.5)*step*1.3,py=y+(Q()-.5)*step*1.3,X=px*r|0,Y=py*r|0;if(X<3||Y<3||X>=sw-3||Y>=sh0-3)continue;const i=(Y*sw+X)*4;if(d[i+3]<150)continue;const[gx,gy]=grad(X,Y),G=Math.hypot(gx,gy);if(G<lo||G>hi)continue;
  const edge=cl((G-46)/130),a0=dir(px+x0,py),a1=Math.atan2(gx,-gy);let a=a0;if(edge>0){let q=a1-a0;q-=Math.round(q/Math.PI)*Math.PI;a=a0+q*cl(edge*1.6)}a+=(Q()-.5)*.3;
  const L=len*(1-edge*.5)*(.7+Q()*.6)/2,cs=Math.cos(a)*L,sn=Math.sin(a)*L,bend=(Q()-.5)*L*.5;pigment(d[i],d[i+1],d[i+2],Q(),col);c.strokeStyle=`rgb(${col[0]|0},${col[1]|0},${col[2]|0})`;c.lineWidth=wid*(1-edge*.45)*(.75+Q()*.5);c.beginPath();c.moveTo(px-cs,py-sn);c.quadraticCurveTo(px-sn/L*bend,py+cs/L*bend,px+cs,py+sn);c.stroke()}};
 pass(st,22*big,5.6*big,0,o.calm||150,.92);pass(st*.78,13*big,3.1*big,o.calm?40:20,360,.84);if(!o.lite)pass(st*.5,7.5,1.9,170,1e4,.9);
 /* contour: broken Prussian lines where the drawing has an edge */
 const cs=o.lite?3.2:4;for(let y=cs;y<h;y+=cs)for(let x=cs;x<w;x+=cs){const px=x+(Q()-.5)*cs,py=y+(Q()-.5)*cs,X=px*r|0,Y=py*r|0;if(X<3||Y<3||X>=sw-3||Y>=sh0-3||d[(Y*sw+X)*4+3]<90)continue;const[gx,gy]=grad(X,Y),G=Math.hypot(gx,gy);if(G<(o.edge||240)||Q()>.66)continue;const L=(3.4+Q()*3)*(o.lite?.7:1),ux=-gy/G*L,uy=gx/G*L;c.globalAlpha=cl((G-170)/420)*.7;c.strokeStyle=Q()<.7?'#1b2a5e':'#26304a';c.lineWidth=1.1+Q()*.8;c.beginPath();c.moveTo(px-ux,py-uy);c.lineTo(px+ux,py+uy);c.stroke()}
 return cn}
/* the sky is alive: a few thousand strokes carried along a slow current */
const skyV=mkc(1,1),SKH=600;let skyC=null,strokes=[],ramp=[],ramp1=[];
const EDD=[[330,150,130,1],[1500,215,120,-1],[700,96,92,-1],[1800,90,100,1],[60,330,110,-1]],MOON=[1050,128];
function current0(x,y){let u=1.15+.35*Math.sin(y*.013+T*.01),v=.62*Math.sin(x*.0062+y*.004+T*.013)+.34*Math.sin(x*.0151-y*.009-T*.008);for(let i=0;i<EDD.length;i++){const e=EDD[i],ex=e[0]+Math.sin(T*.011+i*2)*46,ey=e[1]+Math.cos(T*.009+i)*20,dx=x-ex,dy=y-ey,k=3.4*Math.exp(-(dx*dx+dy*dy*1.5)/(e[2]*e[2]))*e[3];u-=dy/e[2]*k*1.9;v+=dx/e[2]*k*1.9}const dx=x-MOON[0],dy=y-MOON[1],m=3.6*Math.exp(-(dx*dx+dy*dy)/17000);u-=dy/90*m;v+=dx/90*m;return[u,v]}
/* the current changes slowly, so it is worked out on a coarse grid, a few rows per frame, and read from there */
const FG=24,FX=86,FY=30,FL=new Float32Array(FX*FY*2);let flRow=-1,cu=0,cv0=0;
function flowGrid(){const all=flRow<0;for(let q=0;q<(all?FY:3);q++){flRow=(flRow+1)%FY;for(let i=0;i<FX;i++){const c=current0((i-3)*FG,(flRow-2)*FG),o=(flRow*FX+i)*2;FL[o]=c[0];FL[o+1]=c[1]}}}
function flow2(x,y){const X=cl(x/FG+3,0,FX-1.01),Y=cl(y/FG+2,0,FY-1.01),i=X|0,j=Y|0,a=X-i,b=Y-j,o=(j*FX+i)*2,p=o+FX*2,k0=(1-a)*(1-b),k1=a*(1-b),k2=(1-a)*b,k3=a*b;cu=FL[o]*k0+FL[o+2]*k1+FL[p]*k2+FL[p+2]*k3;cv0=FL[o+1]*k0+FL[o+3]*k1+FL[p+1]*k2+FL[p+3]*k3}
function tone(s){const n=at(BIG,s.x*.5+512|0,s.y*.9|0),dm=Math.hypot(s.x-MOON[0],s.y-MOON[1]);let t=cl((s.y+(n-.5)*250)/430);let k=Math.floor(t*11.99);const r=s.r;if(dm<150*(.75+pal.star*.25)&&pal.star>.02){const q=.5+.5*Math.cos(dm*.17);if(r<.86-dm/230)k=q>.45?12+(r*97|0)%3:15}else{const b=Math.sin(n*21+s.y*.012);if(b>.72&&r<.5)k=16+(r*97|0)%3;else if(r>.955)k=19}s.k=k}
function newSky(){for(const c of ramp)void c;const v=pal.vs,mk=(c,j)=>sh(c,j);ramp=[];for(let i=0;i<12;i++){const t=i/11*2,a=t<1?mix(v[0],v[1],t):mix(v[1],v[2],t-1);ramp.push([mk(a,-.13),a,mk(a,.13),mix(a,['#2f6f9a','#4a62b8','#3f9a96'][i%3],.3)])}
 const L=mix(v[1],'#f6d34e',.75),Z=mix(v[1],'#fff0a8',.8);for(const c of[L,Z,'#f3b52e',mix(v[1],'#7fb0a8',.6),mix(v[1],v[2],.55),mix(v[1],'#dfe9e2',.5),mix(v[2],'#e8dfa8',.4),mix(v[1],'#e8c45a',.55)])ramp.push([sh(c,-.08),c,sh(c,.1),mix(c,v[1],.25)]);ramp1=ramp.map(a=>a.map(c=>rgb(c).map(v=>v/255)));
 if(!strokes.length)for(let i=0;i<5200;i++)strokes.push({x:Math.random()*(W+80)-40,y:Math.random()*SKH-20,r:Math.random(),t:Math.random()*16,d:ur(11,20),l:ur(15,30),w:Math.random()<.3?1:0,j:Math.random()*4|0,k:0});for(const s of strokes)tone(s);skyC=null;GP?.newSky()}
/* moves every stroke along the current and works out its curve: from (x-ax,y-ay) through (x,y) to (x+bx,y+by) */
function moveStrokes(dt){flowGrid();for(const s of strokes){s.t+=dt;if(s.t>s.d||s.x>W+50||s.x<-50){s.t=0;s.x=Math.random()*(W+80)-40;s.y=Math.random()*SKH-20;s.r=Math.random();tone(s)}flow2(s.x,s.y);const m=Math.sqrt(cu*cu+cv0*cv0)||1,u=cu/m,v=cv0/m;s.x+=u*7*dt*(1+wind*.4);s.y+=v*7*dt;const l=s.l*Math.min(1,Math.sin(Math.min(1,s.t/s.d)*Math.PI)*2.2)*.5;
  if(s.vis=l>1.5){flow2(s.x+u*l,s.y+v*l);const n=Math.sqrt(cu*cu+cv0*cv0)||1;s.ax=u*l;s.ay=v*l;s.bx=cu/n*l;s.by=cv0/n*l}}}
function paintCurrent(dt){moveStrokes(dt);if(GP){skyC=1;return GP.strokes()}
 const z=Math.min(1,S*.8),w=Math.ceil(W*z),h=Math.ceil(SKH*z);if(skyV.width!=w||!skyC){skyV.width=w;skyV.height=h;skyC=skyV.getContext('2d');skyC.setTransform(z,0,0,z,0,0);const f=skyC.createLinearGradient(0,0,0,430);pal.vs.forEach((c,i)=>f.addColorStop(i/2,c));skyC.fillStyle=f;skyC.fillRect(0,0,W,SKH)}
 const bins=Array.from({length:160},()=>[]);for(const s of strokes)if(s.vis)bins[(s.k*4+s.j)*2+s.w].push(s);
 const c=skyC;c.lineCap='round';/* interleave tones, so no colour always lies on top */for(let a=0;a<160;a++){const i=(a*61)%160,b=bins[i];if(!b.length)continue;c.strokeStyle=ramp[i>>3][(i>>1)&3];c.lineWidth=i&1?7.4:4.8;c.beginPath();for(const s of b){c.moveTo(s.x-s.ax,s.y-s.ay);c.quadraticCurveTo(s.x,s.y,s.x+s.bx,s.y+s.by)}c.stroke()}}
/* rings of dashes around every light */
const haloS=[0,1].map(z=>{const c=mkc(256,256),x=c.getContext('2d');x.translate(128,128);x.lineCap='round';for(let r=24+z*7;r<122;r+=14){const n=Math.round(r*TAU/21);for(let i=0;i<n;i++){const a=(i+R()*.5)/n*TAU,l=rr(.32,.6)*TAU/n;x.globalAlpha=(1-r/126)*rr(.6,1);x.strokeStyle=pick(['#ffd23c','#ffe98a','#f5a524','#ffc93a']);x.lineWidth=rr(3.4,5.6);x.beginPath();x.arc(0,0,r+rr(-1.5,1.5),a,a+l);x.stroke()}}return c});
function halo(x,y,r,a,sp=1){a*=ss(.12,.8,mood)*cl(pal.lamp*1.3);if(a<.02)return;if(GP){for(const z of[0,1])GP.ring(z,x,y,r,a,T*.035*sp*(z?-1:1));return}g.save();g.translate(x,y);for(const z of[0,1]){g.save();g.rotate(T*.035*sp*(z?-1:1));g.globalAlpha=a;g.drawImage(haloS[z],-r,-r,2*r,2*r);g.restore()}g.restore()}
/* thick-paint relief laid over everything, people and lit rooms included */
const impasto=mkc(512,512);{const c=impasto.getContext('2d');rect(c,0,0,512,512,'#808080');c.lineCap='round';for(let i=0;i<5200;i++){const x=R()*512,y=R()*512,a=(at(BIG,x|0,y|0)-.5)*5+.3,l=rr(5,11),b=R();for(const ox of[0,x<20?512:x>492?-512:0])for(const oy of[0,y<20?512:y>492?-512:0]){if((ox||oy)&&!(x<20||x>492||y<20||y>492))continue;const X=x+ox,Y=y+oy,u=Math.cos(a)*l,v=Math.sin(a)*l;c.globalAlpha=.5;for(const[k,q]of[[1.4,'#5c5c5c'],[-.6,b<.5?'#a2a2a2':'#8c8c8c']]){c.strokeStyle=q;c.lineWidth=2.6;c.beginPath();c.moveTo(X-u,Y-v+k);c.lineTo(X+u,Y+v+k);c.stroke()}}}}
/* a layer keeps both paintings; the blended copy is refreshed now and then, because the drift is so slow */
function blendLayer(l){const c=l.imC;c.clearRect(-M,0,W+2*M,H);c.globalAlpha=1;c.drawImage(l.a,-M,0,W+2*M,H);if(l.b){c.globalAlpha=mood;c.drawImage(l.b,-M,0,W+2*M,H);c.globalAlpha=1}l.mx=l.b?mood:-1;if(Math.abs(mood-(l.ml??-1))>.06){l.ml=mood;relight(l)}}
/* lamplight and shop interiors get dashes of yellow too */
function relight(l){l.litAll=true;l.l.clearRect(-M,0,W+2*M,H);for(const f of l.shops)f(l.l);if(mood>.2&&(l==front||l==mid)){const c=l.l,g0=seed;seed=77;c.save();c.globalCompositeOperation='source-atop';for(let y=l==mid?700:798;y<890;y+=6)for(let x=l==mid?780:0;x<(l==mid?1150:W);x+=9){const a=1.35+Math.sin(x*.03+y*.05)*.5,X=x+rr(-4,4),Y=y+rr(-3,3),q=rr(3.4,6);c.globalAlpha=(mood-.2)*rr(.2,.62);line(c,[[X-Math.cos(a)*q,Y-Math.sin(a)*q],[X+Math.cos(a)*q,Y+Math.sin(a)*q]],pick(['#ffd23c','#f39a2a','#ffe98a','#d8622c','#f8b62e']),2.4)}c.restore();seed=g0}for(const w of l.wins)if(w.lv>.01||w.ev)litWin(l.l,w)}
const show=l=>{if(GP)return GP.layer(l,0);if(l.b&&Math.abs(mood-l.mx)<.03)return put(l,l.img);put(l,l.a);if(l.b){g.globalAlpha=mood;put(l,l.b);g.globalAlpha=1}};
let todo=[],turn=0;
const paintNext=()=>{const l=todo.shift();l.b=brush(l.a,W+2*M,H,-M,l.o);if(GP){l.newB=true;l.ml=mood;relight(l)}else{l.mx=-1;blendLayer(l)}};
function styleStep(dt){styleT+=dt;const t=moodGoal();mood+=cl(t-mood,-dt*.16,dt*.16);if(Math.abs(mood-moodA)>.02){moodA=mood;cache={}}if(todo.length)paintNext();else if(fr%12==0){const l=LY[turn++%LY.length];if(GP){if(Math.abs(mood-l.ml)>.06){l.ml=mood;relight(l)}}else if(Math.abs(l.mx-mood)>.004)blendLayer(l)}const n=mood<.2?4:GP?1:2;if(fr%n==0||!skyC)paintCurrent(dt*n)}

function paintSky(){const w=1020,h=560,cn=mkc(w,h),c=cn.getContext('2d'),im=c.createImageData(w,h),d=im.data,st=pal.sky.map(rgb),wh=rgb(mix(pal.sky[2],'#fff8ea',.4));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const n=at(BIG,x*.5|0,y*.8|0),n2=at(BIG,x*.9+90|0,y*1.7+200|0),t=cl((y+(n-.5)*190+(n2-.5)*60)/285)*2,i=t<1?0:1,k=Math.min(1,t-i),o=(y*w+x)*4;let e=1+(n2-.5)*.34+(at(FINE,x,y)-.5)*.13;const q=(n*7)%1;if(q<.1)e*=.93+q*.7;const m=ss(.55,.86,n2)*.34*cl(y/160);for(let j=0;j<3;j++){const v=(st[i][j]+(st[i+1][j]-st[i][j])*k)*e;d[o+j]=v+(wh[j]-v)*m}d[o+3]=255}
 c.putImageData(im,0,0);skyI=cn;
 const cc=rgb(mix(mix(pal.sky[1],pal.sky[2],.6),'#ffffff',.3-1.1*Math.max(0,pal.star-1)));cloudI=[0,1,2].map(z=>{const w=420,h=150,cn=mkc(w,h),c=cn.getContext('2d'),im=c.createImageData(w,h),d=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=1-Math.hypot((x-w/2)/(w/2),(y-h/2)/(h/2)),n=at(BIG,x*.8+z*170|0,y*1.6+z*90|0)*.75+at(MID,x+z*50,y)*.25,v=f*1.15+n-.86,a=ss(0,.42,v),rim=v>0&&v<.07?.05:0,o=(y*w+x)*4;for(let j=0;j<3;j++)d[o+j]=cc[j]*(1-.16*ss(.4,.9,y/h));d[o+3]=255*cl(a*.62+rim)*ss(0,.15,f)}c.putImageData(im,0,0);return cn})}
const paper=mkc(512,512);{const c=paper.getContext('2d'),im=c.createImageData(512,512),d=im.data;for(let y=0;y<512;y++)for(let x=0;x<512;x++){const o=(y<<9|x)*4,e=(at(FINE,x+1,y+1)-at(FINE,x,y))*34+(at(BIG,x,y)-.5)*16,v=241+e;d[o]=v+3;d[o+1]=v+1;d[o+2]=v-3;d[o+3]=255}c.putImageData(im,0,0)}

/* painted fill: base colour plus loose, clipped brush patches */
function wash(c,p,col,n=9,am=.1){poly(c,p,col);c.save();c.clip();const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 for(let i=0;i<n;i++){c.globalAlpha=rr(.15,.5);c.save();c.translate(x+R()*w,y+R()*h);c.rotate(rr(-.4,.4));ell(c,0,0,rr(.12,.4)*w,rr(.04,.16)*h,sh(col,rr(-am*1.6,am*1.5)));c.restore()}
 c.globalAlpha=1;return()=>c.restore()}
function snowOn(c,x1,y1,x2,y2,t){const L=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/L,uy=(y2-y1)/L;c.save();c.translate(x1,y1);c.rotate(Math.atan2(uy,ux));
 const lip=k=>{c.beginPath();c.moveTo(-t*.4,0);c.quadraticCurveTo(-t*.4,-t,t*.6,-t);c.lineTo(L-t*.6,-t);c.quadraticCurveTo(L+t*.4,-t,L+t*.4,0);let x=L;while(x>0){const s=Math.min(x,rr(t*.8,t*2.4));c.quadraticCurveTo(x-s/2,t*rr(.25,.95)*k,x-s,0);x-=s}c.closePath()};
 const s0=seed;lip(1);c.fillStyle=SNOWS;c.fill();seed=s0;lip(.35);c.fillStyle=SNOW;c.fill();c.restore()}

const WARM=['#f7c877','#f0b45f','#fbd796','#eebb7a','#f9deaa','#eaa75e'],INK='#3b2d3d';
const ink=(c,p,w=1,a=.45)=>{c.globalAlpha=a;line(c,p,INK,w);c.globalAlpha=1};
const inkR=(c,x,y,w,h,k=1,a=.45)=>ink(c,[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],k,a);
const shadeV=(c,x,y,w,h,a,b=0)=>{const q=c.createLinearGradient(0,y,0,y+h);q.addColorStop(0,`rgba(45,28,62,${a})`);q.addColorStop(1,`rgba(45,28,62,${b})`);rect(c,x,y,w,h,q)};
const shadeH=(c,x,y,w,h,a,b=0)=>{const q=c.createLinearGradient(x,0,x+w,0);q.addColorStop(0,`rgba(45,28,62,${a})`);q.addColorStop(1,`rgba(45,28,62,${b})`);rect(c,x,y,w,h,q)};
const leaf=(c,x,y,r,n,cols)=>{for(let i=0;i<n;i++){const a=R()*TAU,q=Math.sqrt(R())*r;c.save();c.translate(x+Math.cos(a)*q,y+Math.sin(a)*q*.8);c.rotate(R()*3);ell(c,0,0,rr(1.2,2.7),rr(.8,1.6),pick(cols));c.restore()}};
const GREEN=['#3f6350','#567a5c','#2f5146','#6d8a62'];
const pathW=(c,x,y,w,h,arch,e=0)=>{c.beginPath();if(arch){c.moveTo(x-e,y+h+e);c.lineTo(x-e,y+w/2);c.arc(x+w/2,y+w/2,w/2+e,Math.PI,0);c.lineTo(x+w+e,y+h+e)}else c.rect(x-e,y-e,w+2*e,h+2*e);c.closePath()};
/* the same glazing bars for every window; the wide type is a three-light window */
function bars(c,x,y,w,h,s,p,col){const b=(a,q,u,v)=>rect(c,a,q,u,v,col);b(x,y,1.8*s,h);b(x+w-1.8*s,y,1.8*s,h);b(x,y,w,1.8*s);b(x,y+h-2*s,w,2*s);
 if(p){b(x+w*.2-1.1*s,y,2.4*s,h);b(x+w*.8-1.1*s,y,2.4*s,h);b(x,y+h*.2,w,1.7*s);b(x+w*.5-.5*s,y,1.1*s,h*.2);for(const q of[0,.8])b(x+w*q,y+h*.6,w*.2,1*s)}
 else{b(x+w/2-1.3*s,y,2.6*s,h);b(x,y+h*.27,w,2*s);b(x,y+h*.63,w,1.1*s)}}
function win(c,L,x,y,w,h,o={}){const p=o.p,s=o.s||w/36,fr=o.fr||'#e6dac6',st=o.stone||'#d9cbb6',fine=s>.55;
 if(fine)for(let i=0;i<3;i++){const q=x+R()*w;shadeV(c,q,y+h+8*s,rr(2,6)*s,rr(10,26)*s,.16)}
 if(o.shut)for(const k of[-1,1]){const u=(p?.24:.4)*w,sx=k<0?x-u-3*s:x+w+3*s;rect(c,sx+2*s,y+2*s,u,h,'rgba(45,28,62,.25)');rect(c,sx,y-1,u,h+1,o.shut);for(let i=1;i<14;i++)rect(c,sx+2*s,y+h*i/14,u-4*s,1*s,sh(o.shut,i%7==0?.25:-.32));inkR(c,sx,y-1,u,h+1,.8*s,.4)}
 pathW(c,x+2.4*s,y+2.6*s,w,h,o.arch,5*s);c.fillStyle='rgba(45,28,62,.24)';c.fill();
 pathW(c,x,y,w,h,o.arch,4.6*s);c.fillStyle=st;c.fill();
 if(fine&&!o.arch){for(let i=0;i<4;i++){rect(c,x-4.6*s,y+h*i/4,4.6*s,.8*s,sh(st,-.25));rect(c,x+w,y+h*(i+.1)/4,4.6*s,.8*s,sh(st,-.25))}
  const hy=y-5*s,e=6*s;if(o.head==1){poly(c,[[x-e,hy-2*s],[x+w/2,hy-13*s],[x+w+e,hy-2*s]],sh(st,.15));poly(c,[[x+4*s,hy-3*s],[x+w/2,hy-10*s],[x+w-4*s,hy-3*s]],sh(st,-.22));snowOn(c,x-e,hy-2*s,x+w/2,hy-13*s,3*s);snowOn(c,x+w/2,hy-13*s,x+w+e,hy-2*s,3*s)}
  else if(o.head==2){c.beginPath();c.moveTo(x-e,hy);c.quadraticCurveTo(x+w/2,hy-13*s,x+w+e,hy);c.closePath();c.fillStyle=sh(st,.08);c.fill();for(let i=1;i<8;i++)ink(c,[[x+w*i/8,hy],[x+w/2+(x+w*i/8-x-w/2)*1.12,hy-6*s]],.6*s,.3)}
  else{rect(c,x-e,hy-4*s,w+2*e,5*s,sh(st,.18));shadeV(c,x-e,hy+1*s,w+2*e,4*s,.35);snowOn(c,x-e,hy-4*s,x+w+e,hy-4*s,2.6*s);poly(c,[[x+w/2-4*s,hy-6*s],[x+w/2+4*s,hy-6*s],[x+w/2+2.6*s,hy+4*s],[x+w/2-2.6*s,hy+4*s]],sh(st,-.05))}}
 pathW(c,x,y,w,h,o.arch);c.save();c.clip();const q=c.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'#6d7f9b');q.addColorStop(.55,'#46546f');q.addColorStop(1,'#38425c');rect(c,x,y,w,h,q);
 poly(c,[[x+w*.05,y+h],[x+w*.5,y],[x+w*.75,y],[x+w*.3,y+h]],'rgba(170,190,212,.25)');
 if(fine)for(const k of[0,1]){c.beginPath();const a=k?x+w:x,b=k?-1:1;c.moveTo(a,y);c.lineTo(a+b*w*.3,y);c.quadraticCurveTo(a+b*w*.24,y+h*.5,a+b*w*.1,y+h);c.lineTo(a,y+h);c.fillStyle='rgba(214,204,206,.3)';c.fill()}
 bars(c,x,y,w,h,s,p,fr);shadeV(c,x,y,w,6*s,.55);shadeH(c,x,y,4*s,h,.42);c.restore();if(s>.35){pathW(c,x,y,w,h,o.arch);c.globalAlpha=.55;c.strokeStyle=INK;c.lineWidth=.9*s;c.stroke();c.globalAlpha=1}
 const sy=y+h+3*s;shadeV(c,x-6*s,sy+4*s,w+12*s,6*s,.32);rect(c,x-7*s,sy,w+14*s,4.6*s,sh(st,.12));if(fine)for(const k of[2,w-6*s])rect(c,x+k,sy+4*s,4*s,5*s,sh(st,-.15));snowOn(c,x-7*s,sy+.4*s,x+w+7*s,sy+.4*s,2.8*s);
 if(o.bal){const by=sy+5*s,a=x-13*s,u=w+26*s;rect(c,a,by,u,5*s,sh(st,-.08));shadeV(c,a+3*s,by+5*s,u-6*s,10*s,.34);for(let i=0;i<=u/(5*s);i++)rect(c,a+i*5*s,by-20*s,1*s,20*s,'#38323f');for(let i=0;i<u/(15*s)-.6;i++){c.beginPath();c.arc(a+(i*15+7.5)*s,by-9*s,4.4*s,0,TAU);c.strokeStyle='#38323f';c.lineWidth=1*s;c.stroke()}rect(c,a,by-21*s,u,1.8*s,'#38323f');snowOn(c,a,by-21*s,a+u,by-21*s,2.4*s)}
 else if(o.box){rect(c,x-1*s,sy+3*s,w+2*s,7.4*s,'#7a5442');shadeV(c,x-1*s,sy+3*s,w+2*s,7*s,.05,.3);for(let i=0;i<w/5/s;i++)leaf(c,x+i*5*s+2,sy+rr(-1,5)*s,4*s,5,GREEN);for(let i=0;i<w/6/s;i++)ell(c,x+R()*w,sy+rr(-3,4)*s,1.5*s,1.4*s,pick(['#b8473f','#d06a55','#f3e6da']))}
 if(!o.seat)L.wins.push({x,y,w,h,p,arch:o.arch,col:pick(WARM),r:R(),cur:R(),fr,s,tv:R()<.04})}
/* small scenes in the ordinary windows */
function fig(c,x,y,s,col,dk,cloth,lean=0){c.save();c.translate(x,y);c.rotate(lean);c.scale(s,s);c.beginPath();c.moveTo(-3,-24);c.quadraticCurveTo(-10,-22,-10,-8);c.lineTo(-9,14);c.lineTo(9,14);c.lineTo(10,-8);c.quadraticCurveTo(10,-22,3,-24);c.closePath();c.fillStyle=mix(dk,cloth,.5);c.fill();rect(c,-2,-28,4,6,mix(col,'#a8694f',.6));ell(c,0,-32,4.7,5.5,mix(col,'#c08463',.6));c.beginPath();c.arc(0,-33.4,5.3,Math.PI*.92,TAU*1.04);c.closePath();c.fillStyle=mix(dk,'#3b2d3d',.55);c.fill();c.restore()}
function roomEvent(c,w,col,dk){const{x,y,h,s}=w,W0=w.w,e=w.ev,z=e.t/e.dur,b=y+h,k=e.k;
 if(k=='walk'){const q=e.d>0?z:1-z;fig(c,x+W0*(-.25+1.5*q),b-Math.abs(Math.sin(e.t*5))*1.2*s,s,col,dk,e.c)}
 else if(k=='stand'){const i=ss(0,.14,z)*(1-ss(.86,1,z)),X=x+W0*(e.d>0?1.25:-.25);fig(c,X+(x+W0*(.5+e.o)-X)*i,b+Math.sin(e.t*1.4)*.5*s,s,col,dk,e.c,Math.sin(e.t*.7)*.02);if(i>.95&&Math.sin(e.t*.6)>.5)line(c,[[x+W0*(.5+e.o)+7*s,b-14*s],[x+W0*(.5+e.o)+12*s,b-26*s],[x+W0*(.5+e.o)+11*s+Math.sin(e.t*9)*2.4*s,b-37*s]],mix(dk,e.c,.5),3.4*s)}
 else if(k=='dance'){const i=ss(0,.1,z)*(1-ss(.9,1,z));c.save();c.globalAlpha*=i;for(const q of[0,1]){const a=Math.sin(e.t*2.6+q*Math.PI*.9);fig(c,x+W0*(.5+(q?.17:-.17)*(w.p?1:.8))+a*2.6*s,b-Math.abs(Math.cos(e.t*2.6))*2*s,s*.94,col,dk,q?'#a5524a':e.c,a*.09)}c.restore()}
 else if(k=='tv'){const f=.5+.5*Math.sin(e.t*7.3)*Math.sin(e.t*3.1+1);c.save();c.globalAlpha*=(.2+.34*f)*cl(Math.min(e.t,e.dur-e.t));rect(c,x,y,W0,h,'#8fb2e6');c.restore()}
 else if(k=='tree'){const X=x+W0*(w.p?.66:.55),i=cl(Math.min(e.t,e.dur-e.t)*.8);c.save();c.globalAlpha*=i;for(let j=0;j<4;j++)poly(c,[[X-(10-j*2)*s,b-(4+j*7)*s],[X,b-(18+j*7)*s],[X+(10-j*2)*s,b-(4+j*7)*s]],mix(col,'#3f6350',.8));for(let j=0;j<9;j++)if(Math.sin(e.t*3+j*2.2)>-.2)ell(c,X+Math.sin(j*2.4)*(8-j*.8)*s,b-(6+j*3.4)*s,1.3*s,1.3*s,['#ffe9a8','#f08a6a','#a9d0e8'][j%3]);c.restore()}
 else if(k=='cat'){const X=x+W0*(.5+e.o),u=Math.sin(e.t*1.3),q=mix(dk,'#3b2d3d',.6);c.save();c.translate(X,b);c.scale(s*e.d,s);c.globalAlpha*=cl(Math.min(e.t,e.dur-e.t)*1.5);ell(c,0,-6,6,7,q);ell(c,2,-15,4.4,4,q);poly(c,[[-1.6,-17],[-.4,-22],[2,-18]],q);poly(c,[[2.6,-18],[5,-22],[6,-16.6]],q);c.beginPath();c.moveTo(-5,-1);c.quadraticCurveTo(-13,-1,-12,-9+u*3);c.strokeStyle=q;c.lineWidth=2.2;c.stroke();c.restore()}}
function litWin(c,w){const{x,y,s,h}=w,W0=w.w;c.clearRect(x-.5,y-.5,W0+1,h+1);const ev=w.ev;if(w.lv<.01){if(ev&&/stand|cat/.test(ev.k)){c.save();pathW(c,x,y,W0,h,w.arch);c.clip();c.globalAlpha=.75*cl(Math.min(ev.t,ev.dur-ev.t));roomEvent(c,w,A('#4a5672'),A('#39435c'));bars(c,x,y,W0,h,s,w.p,A(w.fr));c.restore()}return}c.save();c.globalAlpha=w.lv*.96;pathW(c,x,y,W0,h,w.arch);c.clip();
 const col=w.tv?'#a9bfe0':w.col,f=c.createLinearGradient(0,y,0,y+h);f.addColorStop(0,mix(col,'#d08a50',.4));f.addColorStop(.35,sh(col,.12));f.addColorStop(1,mix(col,'#b5623f',.5));rect(c,x,y,W0,h,f);
 const dk=mix(col,'#6d3a34',.62),md=mix(col,'#9a5a40',.5),u=w.cur;
 if(s>.55){/* a glimpse of the room */
  if(u<.6){rect(c,x+W0*.5,y+h*.3,W0*.34,h*.22,md);rect(c,x+W0*.54,y+h*.33,W0*.26,h*.15,mix(col,'#f6e6c0',.5));rect(c,x,y+h*.78,W0,h*.03,dk)}
  if(u<.32){rect(c,x+W0*.5-.6*s,y,1.2*s,h*.18,dk);poly(c,[[x+W0*.5-6*s,y+h*.26],[x+W0*.5-3*s,y+h*.18],[x+W0*.5+3*s,y+h*.18],[x+W0*.5+6*s,y+h*.26]],'#fff0c4')}
  if(u>.3&&u<.7)for(let i=0;i<(w.p?6:3);i++)for(const v of[.42,.62])rect(c,x+W0*(w.p?.06:.12)+i*3.4*s,y+h*v,2.6*s,h*.13,mix(dk,['#8a4a40','#4a6470','#7a7a4a'][(i+(v>.5))%3],.5));
  if(u>.7&&u<.9){rect(c,x+W0*.66,y+h*.76,6*s,h*.2,dk);c.save();const g0=seed;seed=1+Math.floor(u*9999);leaf(c,x+W0*.66+3*s,y+h*.62,9*s,26,[mix(col,'#46603f',.75),mix(col,'#5b7348',.6)]);seed=g0;c.restore()}
  if(ev)roomEvent(c,w,col,dk)}
 for(const k of[0,1]){const a=k?x+W0:x,b=k?-1:1,z=(u<.5?.36:.2)*(w.p?.6:1);c.beginPath();c.moveTo(a,y);c.lineTo(a+b*W0*z,y);c.quadraticCurveTo(a+b*W0*z*.8,y+h*.5,a+b*W0*z*.3,y+h);c.lineTo(a,y+h);c.globalAlpha=w.lv*.7;c.fillStyle=mix(col,'#c0694a',.42);c.fill();c.globalAlpha=w.lv*.96;for(let i=1;i<3;i++)line(c,[[a+b*W0*z*i/3,y],[a+b*W0*z*i/8,y+h]],mix(col,'#8f4a3c',.5),.6*s)}
 if(w.stn)stained(c,x,y,W0,h,w.p,w.stn,.62);if(s>.55&&mood>.2){/* thick yellow dashes on the lit panes */const g0=seed;seed=1+Math.floor(u*9973);const ga=c.globalAlpha;for(let i=0;i<W0*h/48;i++){if(!i){c.globalAlpha=ga*(mood-.2)*.42;rect(c,x,y,W0,h,'#ffb81e')}c.globalAlpha=ga*(mood-.2)*.95;const X=x+R()*W0,Y=y+R()*h,a=1.3+rr(-.35,.35),l0=rr(3,6)*s;line(c,[[X-Math.cos(a)*l0,Y-Math.sin(a)*l0],[X+Math.cos(a)*l0,Y+Math.sin(a)*l0]],pick(['#ffdf5e','#f8b62e','#fff0a0','#e07a26']),2.3*s)}c.globalAlpha=ga;seed=g0}if(w.shut>.01)for(const k of[0,1]){const u=W0*.52*w.shut,a=k?x+W0-u:x;c.globalAlpha=w.lv*.9;rect(c,a,y,u,h,mix(col,'#b9674c',.42));for(let i=1;i<5;i++)rect(c,a+u*i/5,y,1.2*s,h,mix(col,'#8f4a3c',.5));c.globalAlpha=w.lv*.96}
 bars(c,x,y,W0,h,s,w.p,mix(w.fr,'#7d4a38',.55));shadeV(c,x,y,W0,5*s,.4);shadeH(c,x,y,3*s,h,.28);c.restore()}

const smokes=[];
function chimney(c,L,x,y,s){const w=20*s,h=rr(32,48)*s,col=pick(['#a06a55','#8e6055','#ad7a60']),b=h+34*s;rect(c,x,y-h,w,b,col);for(let j=0;j<b/(4.4*s);j++)for(let i=-1;i<3;i++)rect(c,Math.max(x,x+(i*8+(j%2)*4)*s),y-h+j*4.4*s,6.6*s,3.4*s,sh(col,rr(-.2,.16)));rect(c,x+w,y-h,1,b,col);shadeH(c,x+w*.4,y-h,w*.6,b,0,.45);rect(c,x-3*s,y-h,w+6*s,3*s,sh(col,.1));rect(c,x-2*s,y-h+4*s,w+4*s,2.4*s,sh(col,-.15));
 for(const k of[.08,.55]){poly(c,[[x+w*k,y-h],[x+w*k+1*s,y-h-10*s],[x+w*k+6*s,y-h-10*s],[x+w*k+7*s,y-h]],'#9a5b47');rect(c,x+w*k,y-h-11*s,7*s,2*s,'#7d4438')}snowOn(c,x-3*s,y-h,x+w+3*s,y-h,4*s);if(R()<.62)smokes.push({x:x+w/2,y:y-h-12*s,s,li:L,t:R()})}
const icicles=(c,x,y,w,s)=>{for(let i=x;i<x+w;i+=rr(4,13)*s)if(R()<.7)poly(c,[[i,y],[i+2.4*s,y],[i+1.2*s,y+rr(3,13)*s]],'rgba(226,235,250,.85)')};
/* tiled roof plane between two horizontal edges */
function tiles(c,x0,x1,y,X0,X1,Y,col,s){const p=[[X0,Y],[x0,y],[x1,y],[X1,Y]],e=wash(c,p,col,10,.13),n=Math.round((Y-y)/(7*s));for(let j=0;j<=n;j++){const yy=y+(Y-y)*j/n;for(let i=X0-9;i<X1;i+=9*s){const q=i+(j%2)*4.5*s;c.globalAlpha=rr(.25,.8);c.beginPath();c.moveTo(q,yy-6*s);c.lineTo(q,yy);c.arc(q+4.2*s,yy,4.2*s,Math.PI,0,true);c.lineTo(q+8.4*s,yy-6*s);c.fillStyle=sh(col,rr(-.22,.2));c.fill();c.globalAlpha=.4;c.strokeStyle=sh(col,-.45);c.lineWidth=.8*s;c.stroke()}}c.globalAlpha=1;
 /* drifts: heavy near the ridge, ragged lower down */
 for(let i=0;i<(X1-X0)/(5*s);i++){const v=Math.pow(R(),1.7),yy=y+(Y-y)*v*.8;c.globalAlpha=rr(.5,.95);ell(c,x0+R()*(x1-x0),yy,rr(9,24)*s*(1.1-v*.6),rr(2,6.5)*s,R()<.3?SNOWS:SNOW)}for(let i=0;i<(X1-X0)/(7*s);i++){c.globalAlpha=rr(.5,.9);ell(c,X0+R()*(X1-X0),Y-rr(0,9)*s,rr(8,20)*s,rr(2,5)*s,R()<.3?SNOWS:SNOW)}c.globalAlpha=1;shadeH(c,(X0+X1)/2,y,(X1-X0)/2,Y-y,0,.2);e()}
function wallTex(c,o,x,y,w,b,s,col){const h=b-y,m=o.mat;
 const brick=(X,Y,U,V,k)=>{for(let j=0;j<V/(5.2*s);j++)for(let i=-1;i<U/(12*s)+1;i++){const q=X+(i*12+(j%2)*6)*s,a=Math.max(X,q),z=Math.min(X+U,q+10.8*s);if(z>a){c.globalAlpha=k*rr(.35,1);rect(c,a,Y+j*5.2*s,z-a,4.1*s,sh(col,rr(-.3,.12)))}}c.globalAlpha=1};
 if(m=='brick')brick(x,y,w,h,.62);
 else if(m=='stone'){for(let j=0;j<h/(13*s);j++)for(let i=-1;i<w/(27*s)+1;i++){const q=x+(i*27+(j%2)*13)*s;c.globalAlpha=rr(.15,.5);rect(c,q,y+j*13*s,25.8*s,11.8*s,sh(col,rr(-.2,.18)))}c.globalAlpha=1}
 else{for(let i=0;i<(s>.7?5:2);i++){const u=rr(16,42)*s,v=rr(10,34)*s,X=x+R()*(w-u),Y=y+R()*(h-v);c.save();c.beginPath();for(let a=0;a<9;a++){const t=a/9*TAU;c.lineTo(X+u/2+Math.cos(t)*u*rr(.36,.56),Y+v/2+Math.sin(t)*v*rr(.36,.56))}c.closePath();c.clip();rect(c,X-9,Y-9,u+18,v+18,sh(col,-.1));const k=col;col='#b0735a';brick(X-6*s,Y-6*s,u+12*s,v+12*s,.75);col=k;c.restore()}
  if(s>.7)for(let i=0;i<4;i++){let X=x+R()*w,Y=y+R()*h;const p=[[X,Y]];for(let j=0;j<5;j++)p.push([X+=rr(-5,5),Y+=rr(4,11)]);ink(c,p,.7,.3)}}
 for(let i=0;i<w/(9*s);i++){c.globalAlpha=rr(.04,.13);const Y=y+R()*h*.8;rect(c,x+R()*w,Y,rr(2,8)*s,rr(20,80)*s,sh(col,-.6))}c.globalAlpha=1}
/* little hanging signs with a painted emblem, no lettering */
function emblem(c,x,y,k){ell(c,x,y,13.5,13.5,'#4a3a40');ell(c,x,y,11.6,11.6,'#e9d9b8');const d='#7d4238';
 if(k=='bread'){ell(c,x,y+1,8,5,'#b57a45');for(const q of[-4,0,4])line(c,[[x+q-1,y+3],[x+q+1.6,y-2]],'#e6c08a',1.4)}
 else if(k=='book'){poly(c,[[x-8,y-4],[x,y-2],[x,y+6],[x-8,y+4]],'#4d6d80');poly(c,[[x+8,y-4],[x,y-2],[x,y+6],[x+8,y+4]],'#6a8a98')}
 else if(k=='flower'){for(let i=0;i<5;i++)ell(c,x+Math.cos(i*1.257)*4.6,y+Math.sin(i*1.257)*4.6,3.4,3.4,'#c2707c');ell(c,x,y,2.6,2.6,'#e6b95a')}
 else if(k=='toy'){ell(c,x,y+1,5.4,5.4,'#9a6a45');ell(c,x-5,y-5,2.5,2.5,'#9a6a45');ell(c,x+5,y-5,2.5,2.5,'#9a6a45')}
 else if(k=='music'){ell(c,x,y,8,8,'#3b3644');ell(c,x,y,3,3,'#c2705a')}
 else if(k=='cheese')poly(c,[[x-8,y+4],[x+7,y-5],[x+7,y+4]],'#dfae4e');
 else{round(c,x-6,y-3,10,9,3,d);c.beginPath();c.arc(x+4,y+1,3,-1.4,1.4);c.strokeStyle=d;c.lineWidth=1.6;c.stroke();line(c,[[x-2,y-5],[x-1,y-8]],d,1)}}
function spruce(c,x,b,h){rect(c,x-6,b-9,12,9,'#8a5a48');shadeH(c,x-6,b-9,12,9,0,.4);for(let i=0;i<5;i++){const y=b-8-i*h/6,w=(1-i/6)*h*.3;poly(c,[[x-w,y],[x,y-h*.34],[x+w,y]],i%2?'#4a6b57':'#3b5a4c');for(let j=0;j<7;j++)line(c,[[x+rr(-.8,.8)*w,y-rr(1,6)],[x+rr(-.9,.9)*w,y+2]],pick(GREEN),1.2);for(let j=0;j<3;j++)ell(c,x+rr(-.7,.6)*w,y-rr(1,4),rr(2,5),rr(1,2),SNOW)}}
function shop(c,L,x,b,w,h,[kind,col,aw]){const y=b-h;rect(c,x+3,y+4,w-6,h-4,col);const e=wash(c,[[x+3,y+4],[x+w-3,y+4],[x+w-3,b],[x+3,b]],col,8,.1);e();
 const dw=36,dx=x+w-dw-24,wx=x+20,ww=w-dw-66,wy=y+42,wh=h-66;
 /* pilasters, fascia, stall riser */
 for(const q of[x+4,dx-16,x+w-16]){rect(c,q,y+32,12,h-32,sh(col,.12));rect(c,q+3,y+40,6,h-56,sh(col,-.1));rect(c,q,y+32,2,h-32,sh(col,.32));rect(c,q-1.5,b-13,15,13,sh(col,-.16));shadeH(c,q+12,y+36,5,h-36,.4)}
 rect(c,x+6,y+6,w-12,25,sh(col,-.12));rect(c,x+6,y+6,w-12,2.4,sh(col,.35));rect(c,x+6,y+29,w-12,2.6,sh(col,.24));for(let i=0;i<4;i++){const u=(w-40)/4;inkR(c,x+20+i*u,y+12,u-6,13,1,.3);rect(c,x+20+i*u,y+24,u-6,1,sh(col,.3))}
 rect(c,wx-3,wy-4,ww+6,wh+6,sh(col,.2));rect(c,wx,wy,ww,wh,'#414b66');shadeV(c,wx,wy,ww,8,.5);
 for(let i=0;i<3;i++){const u=ww/3;rect(c,wx+i*u+2,wy+wh+6,u-4,13,sh(col,-.14));inkR(c,wx+i*u+5,wy+wh+8,u-10,9,.8,.45);rect(c,wx+i*u+5,wy+wh+17,u-10,1,sh(col,.25))}
 rect(c,wx-6,wy+wh+1,ww+12,4,sh(col,.34));snowOn(c,wx-6,wy+wh+1.4,wx+ww+6,wy+wh+1.4,2.4);
 rect(c,dx-3,wy-6,dw+6,h-36,sh(col,-.42));rect(c,dx+1,wy,dw-2,h-44,sh(col,.1));rect(c,dx+6,wy+7,dw-12,h-88,'#414b66');rect(c,dx+6,b-30,dw-12,20,sh(col,-.08));inkR(c,dx+6,b-30,dw-12,20,.9,.5);inkR(c,dx+1,wy,dw-2,h-46,1,.6);ell(c,dx+7,b-35,1.9,1.9,'#e2b866');rect(c,dx-6,b-4,dw+12,5,'#a49fae');rect(c,dx-6,b-4,dw+12,1.4,'#d5d2dc');
 for(let i=0;i<20;i++)leaf(c,dx+dw/2+Math.cos(i/20*TAU)*8,wy+24+Math.sin(i/20*TAU)*8,2.6,3,GREEN);ell(c,dx+dw/2,wy+33,2.4,2.4,'#b8473f');
 /* awning */
 const n=Math.round(ww/11),sw=(ww+20)/n;for(let i=0;i<n;i++){const a=wx-10+i*sw,q=i%2?'#eee0ca':aw;c.beginPath();c.moveTo(a+4-i/n*8+(0),y+33);c.lineTo(a+sw+4-(i+1)/n*8,y+33);c.lineTo(a+sw,y+55);c.arc(a+sw/2,y+55,sw/2,0,Math.PI);c.closePath();c.fillStyle=q;c.fill();shadeV(c,a,y+44,sw,11,0,.22)}shadeV(c,wx-6,y+61,ww+12,10,.35);for(let i=0;i<14;i++){c.globalAlpha=rr(.6,1);ell(c,wx+R()*ww,y+rr(34,42),rr(6,18),rr(1.5,4),R()<.3?SNOWS:SNOW)}c.globalAlpha=1;snowOn(c,wx-6,y+34,wx+ww+6,y+34,4);
 for(let i=0;i<w/3.4;i++){const t=i*3.4/w;leaf(c,x+i*3.4,y+3+Math.sin(t*Math.PI*4)*4,5,4,GREEN)}for(let i=0;i<w/16;i++){const t=i*16/w;ell(c,x+i*16+6,y+4+Math.sin(t*Math.PI*4)*4,1.8,1.8,'#b8473f')}for(let i=0;i<w/11;i++)leaf(c,x+R()*w,y+rr(-3,1),4,3,[SNOW]);
 /* hanging sign on an iron bracket */
 const hx=dx-10,hy=y+58;line(c,[[hx,y+36],[hx-1,y+44]],'#38323f',1.4);line(c,[[hx-15,y+36],[hx+13,y+36]],'#38323f',2.2);emblem(c,hx,hy,kind);snowOn(c,hx-9,hy-10,hx+9,hy-10,2.6);
 spruce(c,x+w-9,b+3,40);
 const s0=seed;for(let i=0;i<300;i++)R();const after=seed;L.shops.push(k=>{const keep=seed;seed=s0;k.save();k.beginPath();k.rect(wx,wy+20,ww,wh-20);k.rect(dx+6,wy+7,dw-12,h-88);k.clip();const f=k.createLinearGradient(0,wy,0,wy+wh);f.addColorStop(0,'#e9a55e');f.addColorStop(.4,'#fbd28c');f.addColorStop(1,'#cf7f49');rect(k,wx,wy,ww,wh,f);rect(k,dx+6,wy+7,dw-12,h-88,'#f2bb70');for(let i=0;i<9;i++)rect(k,dx+rr(6,dw-10),wy+rr(10,30),3,rr(5,12),'rgba(140,72,50,.4)');
  for(const q of[.2,.5,.8]){k.globalAlpha=.5;ell(k,wx+ww*q,wy+22,9,5,'#fff0c4')}k.globalAlpha=1;
  for(const sy of[.66,.98]){const yy=wy+wh*sy;rect(k,wx,yy,ww,2,'#8a5038');let px=wx+4;while(px<wx+ww-6){const q=kind;
   if(q=='bread'){ell(k,px+5,yy-3.4,5.6,3.6,pick(['#a8683a','#bd8246','#965636']));line(k,[[px+3,yy-3],[px+5,yy-6]],'#e0b67c',1);px+=rr(10,13)}
   else if(q=='book'||q=='music'){const bh=q=='music'?11:rr(7,13);rect(k,px,yy-bh,3,bh,pick(['#944a45','#4d6d7a','#6a7a55','#77566f','#c08a50','#e4d3b0']));px+=3.6}
   else if(q=='flower'){rect(k,px+2,yy-5,5,5,'#8a5545');leaf(k,px+4.5,yy-9,5,11,['#b8505c','#ecd9cf','#cf8794','#5d7a55','#486548']);px+=10}
   else if(q=='toy'){const t=R();if(t<.35)ell(k,px+4,yy-4.4,4.2,4.2,pick(['#aa4a44','#4f7a90','#c9954a']));else if(t<.7){ell(k,px+4,yy-3.6,3.9,4,'#855a40');ell(k,px+4,yy-9,3.1,3.1,'#855a40');ell(k,px+1.6,yy-11.4,1.2,1.2,'#855a40');ell(k,px+6.4,yy-11.4,1.2,1.2,'#855a40')}else poly(k,[[px,yy],[px+4,yy-12],[px+8,yy]],'#4a7058');px+=11}
   else if(q=='cheese'){poly(k,[[px,yy],[px+9,yy-6],[px+9,yy]],pick(['#d9a550','#e6c987','#c4823f']));px+=11}
   else{round(k,px,yy-6,6,6,1.6,pick(['#eee0cc','#aa5648','#6a8280']));px+=9}}}
  if(kind=='cafe'||kind=='tea')for(const t of[.3,.72]){const px=wx+ww*t;ell(k,px,wy+wh*.68,4.4,5,'#6d3a34');round(k,px-6.5,wy+wh*.78,13,wh*.3,4,'#6d3a34')}
  for(let i=1;i<4;i++)rect(k,wx+ww*i/4-.8,wy,1.7,wh,'#7d4838');rect(k,wx,wy+wh*.42,ww,1.4,'#7d4838');shadeH(k,wx,wy,4,wh,.3);k.restore();seed=keep});seed=after;
 L.lights.push([wx+ww/2,b-20,150,.5],[wx+ww/2,b+22,140,.62,.28])}
/* ---------- Old Tbilisi building kit ---------- */
const STAIN=['#c8503e','#3f7fa8','#e0a63a','#4f8f6a'];
/* one glazed bay of a wooden gallery */
function pane(c,L,x,y,w,h,o){const p=o.p,s=o.s,fr=o.fr;rect(c,x-3*s,y-3*s,w+6*s,h+6*s,sh(fr,-.22));const q=c.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'#6d7f9b');q.addColorStop(.55,'#46546f');q.addColorStop(1,'#38425c');rect(c,x,y,w,h,q);poly(c,[[x+w*.05,y+h],[x+w*.5,y],[x+w*.72,y],[x+w*.27,y+h]],'rgba(176,196,216,.24)');
 const stn=o.stain?[0,1,2,3,4].map(()=>pick(STAIN)):null;if(stn)stained(c,x,y,w,h,p,stn,.55);bars(c,x,y,w,h,s,p,fr);shadeV(c,x,y,w,5*s,.5);shadeH(c,x,y,3*s,h,.35);if(s>.5)inkR(c,x-3*s,y-3*s,w+6*s,h+6*s,.8*s,.4);if(!o.seat)L.wins.push({x,y,w,h,p,col:pick(WARM),r:R(),cur:R(),fr,s,tv:R()<.04,stn})}
function stained(c,x,y,w,h,p,q,a){const g0=c.globalAlpha;c.globalAlpha=g0*a;const xs=p?[0,.2,.5,.8,1]:[0,.5,1],k=p?.2:.27;for(let i=0;i<xs.length-1;i++)rect(c,x+w*xs[i],y,w*(xs[i+1]-xs[i]),h*k,q[i]);c.globalAlpha=g0}
/* turned post with a carved bracket on both sides */
function post(c,x,y0,y1,s,col,l=1,r=1){rect(c,x+1.4*s,y0,3.4*s,y1-y0,'rgba(45,28,62,.28)');rect(c,x-2*s,y0,4*s,y1-y0,col);rect(c,x-2*s,y0,1.2*s,y1-y0,sh(col,.28));const n=y1-y0;for(const k of[.3,.36,.86])rect(c,x-3.2*s,y0+n*k,6.4*s,2.2*s,sh(col,.1));for(const[d,on]of[[-1,l],[1,r]])if(on){c.beginPath();c.moveTo(x+d*2*s,y0+15*s);c.quadraticCurveTo(x+d*4*s,y0+4*s,x+d*17*s,y0+2*s);c.lineTo(x+d*17*s,y0);c.lineTo(x+d*2*s,y0);c.closePath();c.fillStyle=col;c.fill();ell(c,x+d*6.4*s,y0+4.6*s,1.7*s,1.7*s,sh(col,-.5))}}
/* openwork frieze and carved balustrade */
function frieze(c,x,y,w,s,col){rect(c,x,y,w,3*s,sh(col,.12));for(let i=0;i<w/(6*s)-.5;i++){const q=x+i*6*s;poly(c,[[q,y+3*s],[q+6*s,y+3*s],[q+3*s,y+8.4*s]],col);ell(c,q+3*s,y+4.8*s,1*s,1*s,sh(col,-.5))}}
function rail(c,x,y,w,h,s,col,k=0){rect(c,x,y+2*s,w,h-2*s,'rgba(45,28,62,.5)');for(let i=0;i<w/(5.4*s)-.6;i++){const q=x+(i*5.4+2.7)*s;if(k){rect(c,q-1*s,y,2*s,h,col);ell(c,q,y+h*.36,2.1*s,3*s,col);ell(c,q,y+h*.72,1.8*s,2.4*s,col)}else{line(c,[[q-2.6*s,y+h],[q+2.6*s,y+2*s]],col,1.1*s);line(c,[[q+2.6*s,y+h],[q-2.6*s,y+2*s]],col,1.1*s)}}rect(c,x-1*s,y-1*s,w+2*s,3.4*s,sh(col,.14));rect(c,x-1*s,y+h-2*s,w+2*s,3*s,sh(col,-.1));snowOn(c,x-1*s,y-1*s,x+w+1*s,y-1*s,3*s)}
function rug(c,x,y,w,h,k=0){const a=['#9c3b34','#7a2f3a','#a5532f'][k%3],b=['#e2c08a','#d9a24a','#ead6b0'][k%3],d=['#2f4a68','#35545a','#3b3350'][k%3];rect(c,x+2,y+2,w,h,'rgba(45,28,62,.3)');rect(c,x,y,w,h,d);rect(c,x+2,y+2,w-4,h-4,b);rect(c,x+3.4,y+3.4,w-6.8,h-6.8,a);const n=Math.max(1,Math.round(h/17));for(let i=0;i<n;i++){const Y=y+h*(i+.5)/n,X=x+w/2,u=w*.32,v=h/n*.4;poly(c,[[X-u,Y],[X,Y-v],[X+u,Y],[X,Y+v]],d);poly(c,[[X-u*.6,Y],[X,Y-v*.6],[X+u*.6,Y],[X,Y+v*.6]],b);poly(c,[[X-u*.3,Y],[X,Y-v*.3],[X+u*.3,Y],[X,Y+v*.3]],a)}for(let i=0;i<w;i+=2.4)rect(c,x+i,y+h,1,3,b)}
/* bare grapevine: twisted wood with a little snow */
function vine(c,p,w=2.4){for(let k=0;k<2;k++){const q=[];for(let i=0;i<p.length-1;i++)for(let j=0;j<7;j++){const t=j/7,x=p[i][0]+(p[i+1][0]-p[i][0])*t,y=p[i][1]+(p[i+1][1]-p[i][1])*t;q.push([x+Math.sin((i*7+j)*1.3+k*3)*3.4+rr(-1,1),y+Math.cos((i*7+j)*1.1+k*2)*3+rr(-1,1)])}line(c,q,k?'#6a5048':'#4d3a3a',w-k*.8);for(const e of q){if(R()<.5){const a=rr(0,TAU);line(c,[e,[e[0]+Math.cos(a)*9,e[1]+Math.sin(a)*8],[e[0]+Math.cos(a+.5)*14,e[1]+Math.sin(a+.5)*13]],'#6a5048',.9)}if(R()<.45)ell(c,e[0],e[1]-1.6,rr(2,4),1.3,SNOW)}}}
/* cypress as a dark flame */
function cypress(c,x,y,h,L){if(L)hide(L,x-h*.1,x+h*.1,y-h,y);const w=h*.125,n=9,l=[],r0=[];for(let i=0;i<=n;i++){const t=i/n,q=w*Math.pow(Math.sin(Math.pow(1-t,.72)*Math.PI*.86+.18),.8)*(1-t*.5),b=Math.sin(t*5+x)*w*.22*t;l.push([x-q+b+rr(-.12,.12)*w,y-h*t]);r0.push([x+q+b+rr(-.12,.12)*w,y-h*t-rr(0,h*.03)])}l[n]=r0[n]=[x+Math.sin(5+x)*w*.25,y-h];c.beginPath();c.moveTo(...l[0]);for(let i=1;i<=n;i++)c.quadraticCurveTo(l[i-1][0]-w*.3,(l[i-1][1]+l[i][1])/2,...l[i]);for(let i=n-1;i>=0;i--)c.quadraticCurveTo(r0[i][0]+w*.34,(r0[i+1][1]+r0[i][1])/2,...r0[i]);c.closePath();c.fillStyle='#3a5a4c';c.fill();c.save();c.clip();for(let i=0;i<h*.7;i++){const t=R(),X=x+rr(-1.1,1.1)*w,Y=y-h*t,k=rr(.05,.13)*h;c.globalAlpha=rr(.4,.9);c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo(X+(x-X)*.1+rr(-3,3),Y-k*.5,X+(x-X)*.35,Y-k);c.strokeStyle=pick(['#24423d','#2f5146','#54775c','#6f8f66','#2b3f4a']);c.lineWidth=h>60?1.8:1;c.stroke()}c.globalAlpha=1;shadeH(c,x,y-h,w*1.3,h,0,.4);for(let i=0;i<h/7;i++)ell(c,x+rr(-.95,.3)*w,y-h*rr(.05,.9),rr(1,w*.34),rr(.6,1.5),SNOW);c.restore()}
/* Georgian cross-dome church: gabled arms, tall drum, stone cone */
function church(c,L,X,Y,s,st='#d3b892',roof='#8f8a86'){hide(L,X-58*s,X+58*s,Y-76*s,Y);hide(L,X-26*s,X+26*s,Y-180*s,Y-70*s);const tex=(x,y,w,h)=>{for(let i=0;i<w*h/(90*s*s)*.5;i++){c.globalAlpha=.45;rect(c,x+R()*(w-8*s),y+R()*(h-3*s),8*s,3.2*s,sh(st,rr(-.24,.18)))}c.globalAlpha=1},arc=(x,y,w,h,k=-.2)=>{pathW(c,x,y,w,h,1);c.strokeStyle=sh(st,k);c.lineWidth=1.3*s;c.stroke();c.strokeStyle=sh(st,.3);c.lineWidth=.6*s;c.stroke()};
 /* far arm */rect(c,X-58*s,Y-54*s,116*s,54*s,sh(st,-.06));tex(X-58*s,Y-54*s,116*s,54*s);tiles(c,X-54*s,X+54*s,Y-74*s,X-63*s,X+63*s,Y-53*s,roof,.55*s);snowOn(c,X-54*s,Y-74*s,X+54*s,Y-74*s,4*s);
 for(const q of[-50,-38,28,40])arc(X+q*s,Y-46*s,9*s,42*s);for(const q of[-44,35])win(c,L,X+q*s,Y-36*s,5*s,18*s,{arch:1,s:.3*s,stone:sh(st,.2)});
 /* drum */const dx=23*s,dy=Y-126*s;rect(c,X-dx,dy,2*dx,50*s,sh(st,.05));tex(X-dx,dy,2*dx,50*s);for(let i=0;i<5;i++){const q=X-dx+(i+.12)*2*dx/5;arc(q,dy+7*s,2*dx/5*.76,34*s,-.3);if(i%2==0||i==2)win(c,L,q+2*s,dy+13*s,2*dx/5*.36,22*s,{arch:1,s:.25*s,stone:sh(st,.1)})}shadeH(c,X-2*s,dy,dx+2*s,50*s,0,.45);rect(c,X-dx-3*s,dy-2*s,2*dx+6*s,5*s,sh(st,.25));shadeV(c,X-dx,dy+3*s,2*dx,5*s,.35);
 /* cone */const e=wash(c,[[X-dx-6*s,dy-1*s],[X,dy-52*s],[X+dx+6*s,dy-1*s]],roof,6,.12);for(let i=-6;i<7;i++)ink(c,[[X,dy-52*s],[X+i*5*s,dy]],.7*s,.35);for(let j=1;j<7;j++)ink(c,[[X-j*5*s,dy-52*s+j*8*s],[X+j*5*s,dy-52*s+j*8*s]],.5*s,.25);poly(c,[[X-dx-6*s,dy],[X,dy-52*s],[X-3*s,dy-26*s],[X-10*s,dy-12*s],[X-12*s,dy]],'rgba(246,248,255,.86)');shadeH(c,X+3*s,dy-52*s,28*s,52*s,0,.4);e();line(c,[[X,dy-51*s],[X,dy-66*s]],'#d9b25a',1.8*s);line(c,[[X-4.4*s,dy-61*s],[X+4.4*s,dy-61*s]],'#d9b25a',1.8*s);
 /* near arm with its gable */const w=27*s,p=[[X-w,Y],[X-w,Y-60*s],[X,Y-86*s],[X+w,Y-60*s],[X+w,Y]];wash(c,p,sh(st,.08),6,.08)();tex(X-w,Y-58*s,2*w,58*s);for(const[q,h]of[[-22,44],[-7.5,60],[9,44]])arc(X+q*s,Y-h*s,13.5*s,h*s);win(c,L,X-2.6*s,Y-50*s,5.4*s,19*s,{arch:1,s:.3*s,stone:sh(st,.25)});pathW(c,X-6*s,Y-22*s,12*s,22*s,1);c.fillStyle='#5b4038';c.fill();shadeH(c,X+4*s,Y-70*s,w-4*s,70*s,0,.26);line(c,[[X-w-3*s,Y-58*s],[X,Y-87*s],[X+w+3*s,Y-58*s]],sh(st,-.15),3*s);snowOn(c,X-w-4*s,Y-58*s,X,Y-88*s,4.4*s);snowOn(c,X,Y-88*s,X+w+4*s,Y-58*s,4.4*s);line(c,[[X,Y-88*s],[X,Y-97*s]],'#d9b25a',1.4*s);line(c,[[X-3*s,Y-94*s],[X+3*s,Y-94*s]],'#d9b25a',1.4*s)}
/* a house: fl lists storeys from the bottom: gal = glazed gallery, bal = carved open balcony, win = plain wall */
/* light must not shine through whatever stands in front of it */
const hide=(L,x0,x1,y0,y1)=>{L.wins=L.wins.filter(q=>q.x+q.w<x0||q.x>x1||q.y+q.h<y0||q.y>y1)};
/* carved arcade between balcony posts */
function arcade(c,ps,y,h,s,col){for(let i=0;i<ps.length-1;i++){const a=ps[i],b=ps[i+1],m=(a+b)/2,u=(b-a)/2;if(u<3)continue;for(const[d,q]of[[1.6*s,'rgba(45,28,62,.35)'],[0,col]]){c.beginPath();c.rect(a,y+d,b-a,h);c.moveTo(a,y+h+d);c.bezierCurveTo(a+u*.1,y+h*.25+d,m-u*.35,y+h*.2+d,m,y+h*.2+d);c.bezierCurveTo(m+u*.35,y+h*.2+d,b-u*.1,y+h*.25+d,b,y+h+d);c.closePath();c.fillStyle=q;c.fill('evenodd')}for(const k of[a+4.4*s,b-4.4*s])ell(c,k,y+h*.32,1.6*s,1.6*s,sh(col,-.55));for(let k=a+9*s;k<b-8*s;k+=5*s)ell(c,k,y+h*.1+1*s,1*s,1*s,sh(col,-.5))}}
function thouse(c,L,o){const{x,w,base,s,col,trim}=o,fh=(o.fh||96)*s,gp=(o.ground?116:o.foot??12)*s,fl=o.fl,top=base-gp-fl.length*fh,_=s<.95&&hide(L,x-4*s,x+w+4*s,top-26*s,base),k=o.lean||0,X=y=>x+(base-y)*k,tx=X(top),rh=(o.rh||34)*s,ov=(fl[fl.length-1]=='gal'?17:13)*s;
 for(let i=0;i<(o.ch??1);i++){const q=tx+w*[.2,.74][(i+(o.x|0))%2&1];if(R()<.5||s<.7){rect(c,q,top-rh-20*s,5*s,30*s,'#6d6a72');rect(c,q-2*s,top-rh-23*s,9*s,4*s,'#565460');snowOn(c,q-2*s,top-rh-23*s,q+7*s,top-rh-23*s,2.4*s);smokes.push({x:q+2.5*s,y:top-rh-25*s,s:s*.8,li:L,t:R()})}else chimney(c,L,q,top-rh*.7,s*.8)}
 tiles(c,tx+w*(o.hip??.1),tx+w*(1-(o.hip??.1)),top-rh,tx-ov,tx+w+ov,top,o.roof,s*.8);for(let i=0;i<w/(7*s);i++)ell(c,tx+R()*w,top-rr(.2,.95)*rh,rr(8,22)*s,rr(2,5)*s,R()<.25?SNOWS:SNOW);snowOn(c,tx+w*(o.hip??.1),top-rh,tx+w*(1-(o.hip??.1)),top-rh,6*s);
 const e=wash(c,[[x,base],[tx,top],[tx+w,top],[x+w,base]],col,14,.1);wallTex(c,o,Math.min(x,tx),top,w+Math.abs(tx-x),base-(o.ground?gp:0),s,col);shadeH(c,tx+w*.72,top,w*.3+9,base-top,0,.26);shadeH(c,Math.min(x,tx),top,9*s,base-top,.2);shadeV(c,tx-9,top,w+18,22*s,.5);e();
 fl.forEach((t,i)=>{const y=base-gp-(i+1)*fh,q=X(y+fh*.5),cols=(o.cols[i%o.cols.length]).split(''),cw=cols.map(z=>(z=='p'?72:34)*s),gal=t=='gal',pr=gal?8*s:0,X0=q-pr,W0=w+2*pr,gap=(W0-cw.reduce((a,b)=>a+b))/(cols.length+1),wy=y+20*s,wh=fh-(gal?42:44)*s,ry=y+fh-20*s;let pi=0,px=X0+gap;
  if(gal){/* boxed-out wooden gallery */rect(c,X0+4*s,y+fh,W0,7*s,'rgba(45,28,62,.32)');rect(c,X0,y,W0,fh,trim);const e=wash(c,[[X0,y],[X0+W0,y],[X0+W0,y+fh],[X0,y+fh]],trim,8,.13);for(let j=0;j<W0/(4*s);j++){c.globalAlpha=rr(.05,.2);rect(c,X0+R()*W0,y+R()*fh*.6,1,rr(14,40)*s,sh(trim,pick([-.6,.5])))}c.globalAlpha=1;e();shadeV(c,X0,y,W0,9*s,i==fl.length-1?.5:.2);frieze(c,X0,y+3*s,W0,s,sh(trim,.16));
   const n=Math.round(W0/(24*s));for(let j=0;j<n;j++){const a=X0+(j+.12)*W0/n,b=W0/n*.76;rect(c,a,ry-1*s,b,15*s,sh(trim,-.18));poly(c,[[a+b/2,ry+.5*s],[a+b-1*s,ry+6.5*s],[a+b/2,ry+12.5*s],[a+1*s,ry+6.5*s]],sh(trim,.2));ell(c,a+b/2,ry+6.5*s,1.7*s,1.7*s,sh(trim,-.4))}rect(c,X0-1.5*s,ry-4*s,W0+3*s,3*s,sh(trim,.26));snowOn(c,X0-1.5*s,ry-4*s,X0+W0+1.5*s,ry-4*s,2*s);rect(c,X0-2*s,y+fh-4*s,W0+4*s,5*s,sh(trim,-.12));if(i==0)for(let j=0;j<=4;j++){const a=X0+W0*(j+.1)/4.3;poly(c,[[a,y+fh],[a+4*s,y+fh],[a+4*s,y+fh+13*s]],sh(trim,-.25))}}
  else if(t=='win'&&s>.6){rect(c,q,y+fh-3*s,w,3*s,sh(col,.3));shadeV(c,q,y+fh,w,7*s,.28)}
  if(t=='bal'){shadeV(c,q,y,w,fh*.8,.52,.14)}
  cols.forEach((z,j)=>{const f=z=='p'?(o.fr||[]).find(a=>a[1]==i&&(a[2]||0)==pi):0;if(z=='p')pi++;const wo={p:z=='p',s,fr:gal?sh(trim,.3):(o.frame||'#ece0c8'),stain:gal&&o.stain,seat:f?1:0,stone:gal?0:sh(o.wtrim||trim,.12),head:0,shut:t=='win'&&o.shut};if(f)seats[f[0]]={x:px,y:wy,w:cw[j],h:wh,fr:wo.fr};if(t=='win')win(c,L,px,wy,cw[j],wh,wo);else pane(c,L,px,wy,cw[j],wh,wo);if(gal&&j)post(c,px-gap/2,y+4*s,ry-3*s,s*.8,sh(trim,.1),0,0);px+=cw[j]+gap});
  if(t=='bal'){const B0=q-10*s,BW=w+20*s,by=y+fh-3*s;shadeV(c,q,by+6*s,w,17*s,.5);for(let j=0;j<5;j++){const a=B0+12*s+(BW-28*s)*j/4;poly(c,[[a,by+5*s],[a+5*s,by+5*s],[a+5*s,by+15*s],[a+2*s,by+8*s]],sh(trim,-.3))}rect(c,B0,by,BW,6*s,sh(trim,-.05));rect(c,B0,by,BW,1.6*s,sh(trim,.25));frieze(c,B0,y,BW,s,sh(trim,.05));let xx=q+gap/2;const ps=[B0+3*s];cols.forEach((z,j)=>{if(j)ps.push(xx);xx+=cw[j]+gap});ps.push(B0+BW-3*s);arcade(c,ps,y+7*s,14*s,s,sh(trim,.16));ps.forEach((a,j)=>post(c,a,y+2*s,by,s*1.25,sh(trim,.14),0,0));rail(c,B0+1*s,ry,BW-2*s,by-ry,s,sh(trim,.08),o.turned);if(o.rug)for(const a of o.rug)rug(c,q+w*a,ry-1,26*s,25*s,Math.round(a*10));if(o.vine==i+1&&s>.6)vine(c,[[x+(o.vineR?w-6:6),base-4],[q+(o.vineR?w+4:-4),y+fh],[q+(o.vineR?w+5:-5),y+8],[q+w*.5,y+5],[q+(o.vineR?w*.1:w*.9),y+9]]);icicles(c,B0,by+6*s,BW,s*.7)}});
 /* carved eaves */rect(c,tx-ov,top-2*s,w+2*ov,5*s,sh(trim,-.08));for(let i=0;i<(w+2*ov)/(5*s)-.5;i++)poly(c,[[tx-ov+i*5*s,top+3*s],[tx-ov+(i+1)*5*s,top+3*s],[tx-ov+(i+.5)*5*s,top+8*s]],sh(trim,.12));snowOn(c,tx-ov-2*s,top-1.6*s,tx+w+ov+2*s,top-1.6*s,7*s);icicles(c,tx-ov,top+6*s,w+2*ov,s);
 if(s>.7){rect(c,x+w-4,top+10,3.4,base-top-10,'#77757f');rect(c,x+w-4,top+10,1,base-top-10,'#a9a7b0');ink(c,[[tx,top],[x,base]],1,.4)}
 if(o.ground){const[kind,a,b]=o.ground;if(['bakery','wine','rugs'].includes(kind))cellar(c,L,x,base,w,gp,kind,a);else shop(c,L,x,base,w,gp,o.ground)}else if(s>.55){const dw=26*s;round(c,x+w*.5-dw/2-2,base-42*s,dw+4,42*s,[dw/2,dw/2,0,0],sh(col,.3));round(c,x+w*.5-dw/2,base-40*s,dw,40*s,[dw/2,dw/2,0,0],'#6a4a42')}}
/* arched brick ground floors: bakery with a clay oven, wine cellar, carpet seller */
function cellar(c,L,x,b,w,h,kind,col){const y=b-h,dw=36,dx=x+w-60,wx=x+22,ww=w-102,wy=b-88,wh=70;const e=wash(c,[[x,y],[x+w,y],[x+w,b],[x,b]],col,8,.1);wallTex(c,{mat:'brick'},x,y,w,b,1,col);shadeV(c,x,y,w,16,.5);e();rect(c,x,b-9,w,9,sh(col,-.3));
 const ring=(X,Y,w,h)=>{const n=17;pathW(c,X,Y,w,h,1,7);c.fillStyle=sh(col,.12);c.fill();for(let i=0;i<=n;i++){const a=Math.PI+i/n*Math.PI,r=w/2;line(c,[[X+r+Math.cos(a)*r,Y+r+Math.sin(a)*r],[X+r+Math.cos(a)*(r+7),Y+r+Math.sin(a)*(r+7)]],sh(col,-.35),1)}};
 ring(wx,wy,ww,wh);pathW(c,wx,wy,ww,wh,1);c.fillStyle='#4a3a40';c.fill();ring(dx,b-84,dw,84);pathW(c,dx,b-84,dw,82,1);c.fillStyle='#7a5038';c.fill();c.save();c.clip();for(let i=0;i<6;i++){rect(c,dx+i*6,b-84,5.2,82,sh('#7a5038',rr(-.22,.1)))}for(const q of[-58,-20])rect(c,dx,b+q,dw,3,'#3d3238');rect(c,dx+dw/2-.8,b-84,1.6,84,'#3d3238');shadeV(c,dx,b-84,dw,20,.5);c.restore();ell(c,dx+dw/2+5,b-38,2,2.6,'#d9a24a');rect(c,dx-6,b-4,dw+12,5,'#a49fae');snowOn(c,dx-6,b-4,dx-1,b-4,2);
 rect(c,wx-6,b-18,ww+12,5,sh(col,.3));snowOn(c,wx-6,b-18,wx+ww+6,b-18,2.6);line(c,[[dx-14,y+30],[dx-14,y+40]],'#38323f',1.4);line(c,[[dx-24,y+30],[dx-4,y+30]],'#38323f',2);const ex=dx-14,ey=y+53;emblem(c,ex,ey,'none');ell(c,ex,ey,11.6,11.6,'#e9d9b8');
 if(kind=='bakery'){c.save();c.translate(ex,ey);c.rotate(-.5);poly(c,[[-10,0],[-4,-4],[4,-4],[10,0],[4,3],[-4,3]],'#b8793f');line(c,[[-5,-1],[5,-1]],'#e6bd80',1.4);c.restore()}
 else if(kind=='wine')for(const[a,d]of[[-4,-3],[0,-3],[4,-3],[-2,1],[2,1],[0,5]])ell(c,ex+a,ey+d,2.5,2.5,'#6d3a5c');else rug(c,ex-6,ey-7,12,13,0);
 if(kind=='wine'){/* clay jars and a barrel by the door */for(const[X,s]of[[x+10,1],[dx-13,.72]]){const v=s;c.beginPath();c.moveTo(X-6*v,b-46*v);c.bezierCurveTo(X-20*v,b-38*v,X-17*v,b-10*v,X-5*v,b);c.lineTo(X+5*v,b);c.bezierCurveTo(X+17*v,b-10*v,X+20*v,b-38*v,X+6*v,b-46*v);c.closePath();c.fillStyle='#b87a55';c.fill();shadeH(c,X,b-46*v,17*v,46*v,0,.45);rect(c,X-8*v,b-49*v,16*v,4.4*v,'#a5694a');snowOn(c,X-8*v,b-49*v,X+8*v,b-49*v,3*v);for(const q of[-32,-20])ink(c,[[X-14*v,b+q*v],[X+14*v,b+q*v]],1,.3)}vine(c,[[x+4,b-50],[x+5,y+12],[x+w*.5,y+8],[x+w-10,y+13]],2.6)}
 if(kind=='rugs'){rug(c,x+3,y+30,17,56,1);rug(c,dx+dw+5,y+34,17,58,2);rug(c,x+8,b-34,16,30,0)}
 if(kind=='bakery'){for(let i=0;i<4;i++){c.save();c.translate(wx+6+i*6,b-22+(i%2));c.rotate(-1.2+i*.12);poly(c,[[-13,0],[-5,-3.4],[5,-3.4],[13,0],[5,3],[-5,3]],pick(['#c08345','#b5743a']));c.restore()}spruce(c,x+w-9,b+3,36)}
 const s0=seed;for(let i=0;i<120;i++)R();const after=seed;L.shops.push(k=>{const keep=seed;seed=s0;k.save();pathW(k,wx,wy,ww,wh,1);k.clip();const f=k.createLinearGradient(0,wy,0,wy+wh);const bk=kind=='bakery';f.addColorStop(0,bk?'#8a4c36':'#c97a42');f.addColorStop(.5,bk?'#d99050':'#f3bd6c');f.addColorStop(1,bk?'#8f4a34':'#c56f3f');rect(k,wx,wy,ww,wh,f);
  if(kind=='bakery'){const X=wx+ww*.3,Y=b-19;k.beginPath();k.moveTo(X-25,Y+2);k.quadraticCurveTo(X-27,Y-28,X-13,Y-33);k.lineTo(X+13,Y-33);k.quadraticCurveTo(X+27,Y-28,X+25,Y+2);k.fillStyle='#b57a5a';k.fill();for(let i=0;i<5;i++)ink(k,[[X-25+i,Y-4-i*6],[X+25-i,Y-4-i*6]],.8,.35);shadeH(k,X+2,Y-34,24,36,0,.55);ell(k,X,Y-33,14,4.6,'#fff0b0');ell(k,X,Y-32.4,11,3.2,'#ff9a3c');const q=k.createRadialGradient(X,Y-34,2,X,Y-36,34);q.addColorStop(0,'rgba(255,214,120,.85)');q.addColorStop(1,'rgba(255,140,50,0)');k.fillStyle=q;k.fillRect(X-36,Y-70,72,60);fig(k,wx+ww*.68,Y-2,1.05,'#f3bd6c','#4a2a30','#4f7f9a',-.07);round(k,wx+ww*.68-6,Y-42,11,5,2,'#fbf2e2');for(const sy of[.34,.5])for(let i=0;i<5;i++){k.save();k.translate(wx+ww*.8+i*4,wy+wh*sy+4);k.rotate(-1.1);poly(k,[[-8,0],[-3,-2.4],[3,-2.4],[8,0],[3,2],[-3,2]],pick(['#b5743a','#c98a48']));k.restore()}}
  else if(kind=='wine'){for(const sy of[.52,.8]){const Y=wy+wh*sy;rect(k,wx,Y,ww,2.4,'#7a4634');for(let X=wx+5;X<wx+ww-6;X+=8.4){const q=pick(['#4a2438','#5a3a28','#33463a','#8a5a2a']);rect(k,X,Y-12,4.6,12,q);rect(k,X+1.4,Y-16.4,1.8,5,q);rect(k,X,Y-8,4.6,3.4,'#ead9b4')}}for(const X of[.22,.52,.8]){ell(k,wx+ww*X,wy+wh*.97,11,10,'#8a5434');ell(k,wx+ww*X,wy+wh*.97,7.4,6.8,'#a66a42');ell(k,wx+ww*X,wy+wh*.97,1.5,1.5,'#4a2a28')}}
  else{for(let i=0;i<4;i++)rug(k,wx+4+i*ww/4,wy+16+(i%2)*6,ww/4-5,wh-26,i);fig(k,wx+ww*.55,b-17,.95,'#f3bd6c','#6d3a34','#4a5a76')}
  shadeV(k,wx,wy,ww,12,.4);k.restore();if(kind!='wine'){pathW(k,dx+8,b-72,dw-16,24,1);k.fillStyle='#f2bb70';k.fill();rect(k,dx+dw/2-.8,b-72,1.6,24,'#6a4030')}seed=keep});seed=after;L.lights.push([wx+ww/2,b-30,150,kind=='bakery'?.74:.5],[wx+ww/2,b+22,140,.66,.28])}
const seats=[];
/* ---------- scenery: Mtatsminda, the fortress ridge, the church on its cliff, the baths ---------- */
const ridge=(x,a,f,p)=>a*(Math.sin(x*f+p)+.45*Math.sin(x*f*2.3+p*2)+.2*Math.sin(x*f*5.1+p));
const WALL=['#d8bd94','#c98f74','#b9b2a0','#d9a884','#c4a9a0','#e0cda6','#a9b4b0'],WOOD=['#6f93a0','#7f9a80','#a5714a','#8a5f48','#5f7f92','#9aa886','#b08a56'],TROOF=['#9a5c4a','#7a5450','#8a6a5c','#a8694f'];
const flow=(a,b,c=0)=>(x,y)=>a+b*Math.sin(x*.011+y*.017+c)+b*.5*Math.sin(x*.027-y*.013);
const mtaY=x=>372+ridge(x,9,.008,2)-112*ss(1040,1390,x)+ridge(x,3,.05,1);
const slope=f=>(x,y)=>Math.atan((f(x+14)-f(x-14))/28)*cl(1.5-(y-f(x))/170)+.42*Math.sin(x*.012+y*.02);
const FUN=[[1395,452],[1492,266]],TV=[1668,262];
/* a tree far away: a dark cone or a round bare crown with a little snow */
const farTree=(c,x,y,h)=>{const a=c.globalAlpha;if(R()<.8){const w=h*rr(.17,.26);poly(c,[[x-w,y],[x-w*.3,y-h*.6],[x,y-h],[x+w*.35,y-h*.58],[x+w,y]],pick(['#3f5a55','#4b635c','#3a4f54','#566a62']));c.globalAlpha=a*.7;poly(c,[[x-w*.7,y-h*.3],[x,y-h],[x-w*.05,y-h*.42]],SNOW)}else for(let i=0;i<5;i++)line(c,[[x,y],[x+rr(-.3,.3)*h,y-h*rr(.5,.85)]],pick(['#7a6a62','#8a776a']),1);c.globalAlpha=a};
const mount=new Layer(.12,.36,(c,L)=>{
 for(const[f,col,dk,n]of[[x=>338+ridge(x,34,.0056,.6),'#d3d9ea','#a3adcb',2],[mtaY,'#cdd3dd','#8a93ab',4]]){const p=[[-M,H]],l=[];for(let x=-M;x<=W+M;x+=9){const y=f(x)+rr(-2,2);p.push([x,y]);l.push([x,y])}p.push([W+M,H]);const e=wash(c,p,col,24,.07);for(const[x,y]of l)for(let j=0;j<n;j++){const v=y+rr(4,170);c.globalAlpha=rr(.12,.42);line(c,[[x,v],[x+rr(8,26),v+rr(2,13)]],pick([dk,'#f7f8ff','#b7a590']),rr(1.4,4))}
  if(n==4)for(let i=0;i<260;i++){const x=rr(1080,W+M),y=f(x)+rr(3,150);c.globalAlpha=rr(.3,.7);ell(c,x,y,rr(3,8),rr(2,5),pick(['#7c8a88','#93908c','#6d7d84']));if(R()<.4)ell(c,x-1,y-2,rr(2,5),1.4,SNOW)}c.globalAlpha=1;e()}
 /* Mtatsminda is wooded: thick along the crest and in the hollows, thinner on the open slope; the track of the funicular runs in a clearing */
 keep(311,()=>{const t=[];for(let i=0;i<2600;i++){const x=rr(1120,W+M),d=Math.pow(R(),1.5)*150,y=mtaY(x)+d+2,k=(y-FUN[1][1])/(FUN[0][1]-FUN[1][1]),tx=FUN[1][0]+(FUN[0][0]-FUN[1][0])*k;if(k>-.05&&Math.abs(x-tx)<11||x>1482&&x<1572&&d<16||Math.hypot(x-1582,y-322)<26||Math.abs(x-1328)<25||at(BIG,x*1.1|0,y*2|0)<.22+d*.0022)continue;t.push([x,y,rr(9,17)*(.85+d/300)])}t.sort((a,b)=>a[1]-b[1]);for(const[x,y,h]of t){c.globalAlpha=rr(.7,1);farTree(c,x,y,h)}c.globalAlpha=1;
  /* the church of St David half way up */church(c,L,1582,330,.2,'#d2b48c','#8d8783')});
 /* funicular track and the arcaded upper station */
 const[a,b]=FUN;for(const q of[-2.4,2.4])line(c,[[a[0]+q,a[1]],[b[0]+q,b[1]]],'#6a6470',1.3);for(let i=0;i<34;i++){const t=i/34,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;line(c,[[x-4,y+1],[x+4,y-1]],'#8a8088',1)}
 /* the station stands on a stone terrace that follows the ground */
 keep(312,()=>{const p=[[1482,264]];p.push([1568,264]);for(let x=1568;x>=1482;x-=6)p.push([x,mtaY(x)+rr(5,8)]);const e=wash(c,p,'#b3a494',4,.1);for(let i=0;i<60;i++){c.globalAlpha=rr(.25,.6);rect(c,rr(1482,1566),264+rr(0,22),rr(4,8),2.4,sh('#b3a494',rr(-.3,.18)))}c.globalAlpha=1;shadeV(c,1482,264,86,7,.45);e();for(const x of[1478,1571,1578,1586])farTree(c,x,mtaY(x)+4,rr(13,19))});
 rect(c,1488,238,74,28,'#e6dccb');for(let i=0;i<7;i++){pathW(c,1492+i*10,246,6,19,1);c.fillStyle='#6d6a7a';c.fill()}rect(c,1508,226,34,13,'#e6dccb');rect(c,1484,236,82,3.4,'#c9b8a4');snowOn(c,1484,236,1566,236,3.4);snowOn(c,1506,226,1544,226,3);shadeH(c,1530,226,34,40,0,.3);
 /* television mast on its slanting legs */
 const[x,y]=TV,h=158,I='#8d5a58';for(const[u,v]of[[-20,-1.6],[20,1.6],[3,0]])line(c,[[x+u,y+4],[x+v,y-h*.56]],I,2.2);for(let i=0;i<9;i++){const t=i/9,u=20*(1-t)+1.6*t,v=20*(1-t-.11)+1.6*(t+.11),Y=y+4-(h*.56+4)*t,Z=y+4-(h*.56+4)*(t+.11);line(c,[[x-u,Y],[x+v,Z]],i%2?'#e9e0dc':I,1);line(c,[[x+u,Y],[x-v,Z]],i%2?'#e9e0dc':I,1);line(c,[[x-v,Z],[x+v,Z]],I,1.2)}rect(c,x-9,y-h*.44,18,6,'#d9d2d4');rect(c,x-6,y-h*.58,12,5,'#d9d2d4');for(let i=0;i<6;i++)rect(c,x-1.5+i*.12,y-h*(.6+i*.066),3-i*.24,h*.067,i%2?'#efe6e2':'#b0504a')},{mist:[330,560,.7],dir:slope(mtaY),big:1.05});
const hillY=x=>505-158*ss(400,650,x)+ridge(x,7,.012,1)+16*ss(1120,1230,x)-14*ss(1260,1340,x)+66*ss(1430,1930,x);
/* the slope rises to the ridge: terraces of little houses, cypresses and more pointed domes */
const hill=new Layer(.25,.2,(c,L)=>{const p=[[-M,H]];for(let x=-M;x<=W+M;x+=10)p.push([x,hillY(x)+rr(-1.5,1.5)]);p.push([W+M,H]);const e=wash(c,p,'#dcdfe6',26,.07);for(let i=0;i<900;i++){const x=rr(-M,W+M),y=hillY(x)+rr(4,290),a=slope(hillY)(x,y)+rr(-.2,.2),l=rr(10,34);c.globalAlpha=rr(.15,.55);line(c,[[x,y],[x+Math.cos(a)*l,y+Math.sin(a)*l]],pick(['#b39a7c','#a3a9bb','#f6f7ff','#f6f7ff','#8f8674','#c6a988']),rr(1.4,4))}c.globalAlpha=1;e();
 const st='#c0a07c',crn=(x,y,w,n)=>{for(let i=0;i<n;i++)if(R()<.86)rect(c,x+w*(i+.12)/n,y-5,w/n*.62,6,sh(st,rr(-.1,.12)))},block=(x,y,w,h,k=0)=>{const e=wash(c,[[x,y+h],[x+k,y],[x+w-k,y],[x+w,y+h]],st,6,.12);for(let i=0;i<w*h/44;i++){c.globalAlpha=rr(.2,.6);rect(c,x+R()*w,y+R()*h,rr(4,8),2.8,sh(st,rr(-.32,.2)))}c.globalAlpha=1;shadeH(c,x+w*.5,y,w*.5,h,0,.42);e();crn(x+k,y,w-2*k,Math.max(3,Math.round(w/7)));snowOn(c,x+k,y+1,x+w-k,y+1,2.6)};
 /* fortress walls follow the ridge, with towers and one roofless stretch */
 const pts=[[575,30],[640,34],[700,40],[765,38],[835,44],[905,40],[975,46],[1045,38],[1110,30]];
 for(let i=0;i<pts.length-1;i++){const[a,h]=pts[i],[b,k]=pts[i+1],ya=hillY(a),yb=hillY(b),q=[[a,ya+14],[a,ya-h],[b,yb-k],[b,yb+14]],e=wash(c,q,sh(st,-.04),6,.1);for(let j=0;j<46;j++){c.globalAlpha=rr(.2,.6);const x=rr(a,b);rect(c,x,hillY(x)-rr(-10,42),rr(4,9),2.8,sh(st,rr(-.32,.18)))}c.globalAlpha=1;shadeV(c,a,Math.min(ya,yb)-14,b-a,34,0,.36);e();const n=8;for(let j=0;j<n;j++){if(i==5&&j>2&&j<6)continue;const t=(j+.2)/n,x=a+(b-a)*t;rect(c,x,ya-h+(yb-k-ya+h)*t-6,(b-a)/n*.58,8,sh(st,rr(-.1,.1)))}snowOn(c,a,ya-h+1,b,yb-k+1,2.2)}
 block(566,hillY(575)-52,30,70,2);block(690,hillY(700)-70,34,84,3);block(824,hillY(835)-60,28,74,2);block(962,hillY(975)-84,38,100,3);block(1036,hillY(1045)-56,26,70,2);block(1100,hillY(1110)-66,32,82,3);for(const[x,y]of[[704,-48],[978,-60],[1113,-44]])rect(c,x,hillY(x)+y,4,10,'#4a3d44');
 church(c,L,772,hillY(772)-6,.62,'#cdb08a','#9c6a52');
 /* lower curtain wall down the slope */
 for(let i=0;i<5;i++){const x=600-i*26,y=hillY(x)-4;block(x-14,y-20+i*2,26,34,0)}
 /* Mother of Georgia: bowl of wine for friends, sword for the others */
 {const x=1330,y=hillY(1330)+2,A0='#a3acbd',D='#5f6a84';rect(c,x-11,y-16,22,18,'#b9ab98');rect(c,x-14,y-3,28,6,'#a89a88');snowOn(c,x-14,y-3,x+14,y-3,2);const Y=y-16;c.beginPath();c.moveTo(x-9,Y);c.quadraticCurveTo(x-8,Y-24,x-5.6,Y-36);c.lineTo(x-7,Y-47);c.quadraticCurveTo(x,Y-52,x+7,Y-47);c.lineTo(x+5.6,Y-36);c.quadraticCurveTo(x+8,Y-22,x+9,Y);c.closePath();c.fillStyle=A0;c.fill();poly(c,[[x+1,Y],[x+2,Y-46],[x+7,Y-46],[x+5.6,Y-36],[x+9,Y]],D);for(const q of[-5,-2,4])ink(c,[[x+q,Y-1],[x+q*.6,Y-32]],.8,.4);ell(c,x,Y-55,4,5,A0);poly(c,[[x-4.6,Y-57],[x,Y-63],[x+4.6,Y-57],[x+5,Y-47],[x-5,Y-47]],'rgba(112,122,146,.8)');ell(c,x,Y-55,3,4,A0);line(c,[[x-6,Y-45],[x-13,Y-40],[x-15,Y-48]],A0,3);ell(c,x-15.6,Y-50,4.4,2,'#a8b0c0');line(c,[[x+6,Y-45],[x+12,Y-37],[x+8,Y-32]],A0,3);line(c,[[x-13,Y-30],[x+25,Y-33]],'#e3e7ee',1.9);line(c,[[x+9,Y-35],[x+10,Y-28]],'#e3e7ee',1.5);snowOn(c,x-6,Y-47,x+6,Y-47,1.8)}
 /* cable-car station */
 {const x=1200,y=hillY(1200)+4;rect(c,x-20,y-28,40,28,'#cbbfae');rect(c,x-24,y-32,48,5,'#8a5f48');rect(c,x-14,y-22,28,11,'#5a6478');L.wins.push({x:x-14,y:y-22,w:28,h:11,col:WARM[0],r:.05,cur:1,fr:'#e8c8a0',s:.3});snowOn(c,x-24,y-32,x+24,y-32,4)}
 const t0=[];for(let i=0;i<78;i++){const x=rr(560,W+40),y=hillY(x)+rr(52,215);t0.push([y,()=>{const s=.24+(y-400)/760,w=rr(84,130)*s;const e=wash(c,[[x-7*s,y-3],[x+w+7*s,y-3],[x+w+10*s,y+13*s],[x-10*s,y+13*s]],'#a08a78',4,.12);shadeV(c,x-10,y,w+20,14*s,.45);e();thouse(c,L,{x,w,base:y,s,fl:pick([['win'],['gal'],['win','bal'],['win','gal']]),cols:[pick(['sss','sp','ss'])].map(z=>w/s<105?'ss':z=='sp'&&w/s<118?'ss':z),col:pick(WALL),trim:pick(WOOD),roof:pick(TROOF),mat:s>.42?pick(['brick','plaster']):'none',ch:R()<.22?1:0,rh:28})}])}
 for(let i=0;i<64;i++){const x=rr(470,W+50),y=hillY(x)+rr(6,205);if(Math.abs(x-1330)<34&&y<hillY(x)+40)continue;t0.push([y+1,()=>cypress(c,x,y,rr(26,52)*(.7+(y-340)/480),L)])}
 t0.push([hillY(1190)+104,()=>church(c,L,1206,hillY(1206)+100,.56,'#cfae86','#8a8078')],[hillY(1590)+84,()=>church(c,L,1592,hillY(1592)+80,.62,'#c79a78','#a0624c')],[hillY(690)+118,()=>church(c,L,668,hillY(668)+112,.5,'#d6bd98','#7f8a88')]);
 /* old Tbilisi climbs the hill wall to wall: rows of little houses between the bigger ones, roof over roof, thinner towards the crest */
 keep(977,()=>{const clear=(x,y)=>Math.abs(x-1330)<40&&y<hillY(x)+48||Math.abs(x-1206)<46&&y<hillY(1206)+138||Math.abs(x-1592)<48&&y<hillY(1592)+116||Math.abs(x-668)<42&&y>hillY(668)+30&&y<hillY(668)+146;let n=0;for(let r=0;r<15;r++){let x=(r<2?590:556)+rr(0,26);while(x<W+40){const y=hillY(x)+44+r*20.5+rr(-5,5),s=Math.max(.2,.24+(y-400)/760),w=rr(78,136)*s,k=1000+n++*7919,gone=R()<(r<1?.6:r<2?.35:.1);if(!gone&&!clear(x+w/2,y)){const X=x,o={x:X,w,base:y,s,fl:pick([['win'],['gal'],['win','gal'],['win','bal'],['win','win'],['bal']]),cols:[w/s<105?'ss':w/s<118?'ss':pick(['sss','sp','ss'])],col:pick(WALL),trim:pick(WOOD),roof:pick(TROOF),mat:s>.42?pick(['brick','plaster']):'none',ch:0,rh:rr(24,34)};t0.push([y-.5,()=>keep(k,()=>{poly(c,[[X-3*s,y-3],[X+w+3*s,y-3],[X+w+5*s,y+14*s],[X-5*s,y+14*s]],'#8f7b6e');thouse(c,L,o)})])}else if(!clear(x+w/2,y)&&R()<.5){const X=x+w/2;t0.push([y+1,()=>keep(k,()=>cypress(c,X,y,rr(24,44)*(.7+(y-340)/480),L))])}x+=w+rr(-1,9)}}});
 t0.sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]());for(let x=590;x<1130;x+=74)L.lights.push([x,hillY(x)+14,74,.85]);L.lights.push([772,hillY(772)-10,80,.6],[1330,hillY(1330)-8,60,.95],[1206,hillY(1206)+90,70,.7],[1592,hillY(1592)+70,80,.7]);for(let i=0;i<12;i++)L.lights.push([rr(600,W),rr(500,640),90,.3])},{mist:[470,690,.45],dir:slope(hillY),step:5.6,big:.54,calm:120,edge:215});
/* the church on its cliff above the river, with houses hanging over the edge */
const cliff=new Layer(.34,.1,(c,L)=>{const e0=[[-M,428],[60,424],[330,430],[415,436],[440,486],[560,492],[592,520],[604,600],[618,720],[640,H],[-M,H]],e=wash(c,e0,'#b39a80',26,.12);
 for(let j=0;j<26;j++){const y=446+j*11,p=[];for(let x=-M;x<640;x+=22)p.push([x,y+Math.sin(x*.018+j*.5)*6+rr(-3,3)]);c.globalAlpha=rr(.25,.6);line(c,p,pick(['#8a7262','#cbb497','#7a6a66','#a5886c']),rr(1.4,4.6))}for(let i=0;i<150;i++){const x=rr(-M,620),y=rr(450,760);c.globalAlpha=rr(.3,.8);poly(c,[[x,y],[x+rr(10,24),y+rr(-3,3)],[x+rr(8,20),y+rr(14,40)],[x+2,y+rr(10,26)]],pick(['#86705f','#9a836c','#c9b294']))}for(let i=0;i<90;i++){const x=rr(-M,610),y=rr(446,740);c.globalAlpha=rr(.6,1);ell(c,x,y,rr(7,24),rr(1.6,4),R()<.3?SNOWS:SNOW)}c.globalAlpha=1;shadeH(c,430,430,190,600,0,.4);e();
 for(const[a,b,x,y]of[[-M,428,60,424],[60,424,330,430],[330,430,418,436],[438,486,560,492]])snowOn(c,a,b,x,y,7);
 church(c,L,226,430,1.2,'#d2b48c','#8d8783');
 /* mounted king beside it */
 {const x=386,y=434,B='#5f7a74';rect(c,x-15,y-22,34,22,'#b5a48e');snowOn(c,x-15,y-22,x+19,y-22,2);const Y=y-24;for(const q of[-9,-5,8])line(c,[[x+q,Y],[x+q+1,Y-13]],B,2.6);line(c,[[x+11,Y-13],[x+17,Y-9],[x+15,Y-4]],B,2.4);ell(c,x+1,Y-17,13,5.6,B);line(c,[[x+11,Y-19],[x+18,Y-30]],B,6);line(c,[[x+17,Y-31],[x+24,Y-27]],B,4);line(c,[[x-12,Y-18],[x-18,Y-8]],B,2.6);line(c,[[x-1,Y-20],[x+1,Y-34]],'#4d6864',6.4);ell(c,x+1.6,Y-39,3.2,3.8,B);line(c,[[x+2,Y-32],[x+11,Y-40]],B,2.4)}
 for(const[x,y,h]of[[92,428,86],[120,428,66],[326,432,74],[346,432,54],[-20,428,70],[20,428,92]])cypress(c,x,y,h);
 thouse(c,L,{x:442,w:66,base:496,s:.5,fl:['win','bal'],cols:['ss'],col:'#d6b48c',trim:'#6f93a0',roof:'#9a5c4a',mat:'plaster',ch:1,lean:-.02});thouse(c,L,{x:510,w:62,base:502,s:.5,fl:['bal'],cols:['ss'],col:'#c08d74',trim:'#a5714a',roof:'#8a6a5c',mat:'brick',ch:0,lean:.03});
 /* the old quarter at its foot; a raised camera looks down on it */
 keep(613,()=>{for(let r=0;r<6;r++){const s=.44+r*.055,b=576+r*46;let x=-M+rr(-20,0);while(x<585+r*9){const w=rr(96,150)*s,o={x,w,base:b+rr(-7,7),s,fl:pick([['win','gal'],['win','bal'],['gal'],['bal','gal'],['win']]),cols:[w/s>132?'sp':'ss',w/s>120?'sss':'ss'],col:pick(WALL),trim:pick(WOOD),roof:pick(TROOF),mat:pick(['brick','plaster','plaster']),lean:rr(-.02,.02),ch:R()<.3?1:0,rh:rr(24,38)};if(r==0&&(R()<.35||x>400)){x+=w;continue}if(R()<.12)cypress(c,x+12,b,rr(50,80),L);poly(c,[[x-4,b-8],[x+w+4,b-8],[x+w+7,b+30],[x-7,b+30]],'#8f7b6e');thouse(c,L,o);x+=w+rr(0,9)}L.lights.push([rr(0,250),b-20,130,.35],[rr(300,560),b-20,130,.35])}});
 L.lights.push([226,420,190,.75],[226,330,90,.5],[470,490,110,.5],[386,430,50,.6])},{mist:[500,720,.42],dir:flow(.12,.4)});
const back=new Layer(.45,.1,(c,L)=>{const b=x=>694-14*Math.sin(x*.006);wash(c,[[560,H],[560,b(560)-20],[1200,b(1200)-26],[W+M,b(W)-20],[W+M,H]],'#dbe2ee',14)();let x=566,i=0;while(x<W+M){const s=.6,w=rr(128,190)*s;if(i%4==3)cypress(c,x-3,b(x)-30,rr(70,104),L);thouse(c,L,{x,w,base:b(x+w/2),s,fl:pick([['win','gal'],['win','bal'],['bal','gal'],['gal'],['win','bal']]),cols:[w/s>164?'psp':w/s>140?'sp':'sss',w/s>150?'pp':'ss'],col:WALL[(i*3)%7],trim:WOOD[(i*2+1)%7],roof:TROOF[i%4],mat:pick(['brick','plaster','plaster']),lean:rr(-.03,.03),stain:R()<.4,ch:R()<.6?1:0,turned:i%2,rh:rr(24,40)});x+=w+rr(0,8);i++}for(let i=0;i<9;i++)L.lights.push([rr(600,W),680,140,.36])},{mist:[560,740,.4],dir:flow(1.45,.16),step:6,big:.66,calm:120});
/* sulphur baths: brick domes over the hot springs, and one tiled front */
function dome(c,L,x,y,r){const k=.95,e=(()=>{c.beginPath();c.moveTo(x-r,y);c.bezierCurveTo(x-r*1.02,y-r*k*.8,x-r*.5,y-r*k*1.12,x,y-r*k*1.12);c.bezierCurveTo(x+r*.5,y-r*k*1.12,x+r*1.02,y-r*k*.8,x+r,y);c.closePath();c.fillStyle='#b98262';c.fill();c.save();c.clip();return()=>c.restore()})();for(let j=0;j<r*k*1.1/4.6;j++){const Y=y-j*4.6,t=j*4.6/(r*k*1.12),q=r*Math.sqrt(Math.max(0,1-t*t));for(let i=-9;i<9;i++){const a=(i+(j%2)*.5)/9*Math.PI/2,X=x+Math.sin(a)*q;c.globalAlpha=rr(.35,.95);rect(c,X,Y-4,Math.max(1.5,q*Math.cos(a)*.155),3.7,sh('#b98262',rr(-.3,.16)))}}c.globalAlpha=1;for(let i=0;i<r*.34;i++){const a=rr(-1.1,.45),u=rr(.8,1.03);ell(c,x+Math.sin(a)*r*u*.8,y-Math.cos(a)*r*k*1.08*u,rr(4,10),rr(1.6,3.4),R()<.25?SNOWS:SNOW)}c.globalAlpha=1;shadeH(c,x-r*.1,y-r*1.1,r*1.1,r*1.1,0,.68);const hl=c.createRadialGradient(x-r*.45,y-r*.62,2,x-r*.45,y-r*.62,r*.6);hl.addColorStop(0,'rgba(255,226,186,.5)');hl.addColorStop(1,'rgba(255,226,186,0)');c.fillStyle=hl;c.fillRect(x-r,y-r*1.1,r*1.4,r*1.1);shadeV(c,x-r,y-9,2*r,9,0,.45);e();c.beginPath();c.moveTo(x-r,y);c.bezierCurveTo(x-r*1.02,y-r*k*.8,x-r*.5,y-r*k*1.12,x,y-r*k*1.12);c.bezierCurveTo(x+r*.5,y-r*k*1.12,x+r*1.02,y-r*k*.8,x+r,y);c.strokeStyle='rgba(70,38,48,.75)';c.lineWidth=1.8;c.stroke();rect(c,x-r-2,y-1,2*r+4,4,'#e0c8a4');
 const ty=y-r*k*1.1;rect(c,x-7,ty-13,14,16,'#a5705a');for(const q of[-4,1.4])rect(c,x+q,ty-10,2.6,7,'#4a3a40');c.beginPath();c.arc(x,ty-13,8,Math.PI,0);c.fillStyle='#b98262';c.fill();snowOn(c,x-7,ty-15,x+7,ty-15,5);L.shops.push(g=>{for(const q of[-4,1.4])rect(g,x+q,ty-10,2.6,7,'#ffd27a')});for(let i=0;i<2;i++)smokes.push({x:x+rr(-3,3),y:ty-18,s:rr(1.1,1.5),li:L,t:R()})}
const mid=new Layer(.66,.04,(c,L)=>{poly(c,[[560,800],[W+M,800],[W+M,H],[560,H]],'#d9dfee');
 thouse(c,L,{x:640,w:140,base:830,s:.82,fl:['bal','gal'],cols:['ss','sp'],col:'#c98f74',trim:'#7f9a80',roof:'#9a5c4a',mat:'brick',lean:.012,turned:1});thouse(c,L,{x:1124,w:138,base:830,s:.82,fl:['win','bal'],cols:['sss','sss'],col:'#dcc49a',trim:'#6f93a0',roof:'#7a5450',mat:'plaster',lean:-.015});
 /* roofs between the back street and ours: only a raised camera sees them */
 keep(733,()=>{for(const[a,b]of[[-M,636],[1266,W+M]]){let x=a,i=0;while(x<b-60){const w=Math.min(b-x,rr(118,176));thouse(c,L,{x,w,base:812+rr(-6,6),s:.76,fl:pick([['win','gal'],['win','bal'],['bal','gal'],['gal']]),cols:[w>150?'sp':'ss',w>140?'sss':'ss'],col:WALL[(i*3+1)%7],trim:WOOD[(i*2)%7],roof:TROOF[i%4],mat:pick(['brick','plaster']),lean:rr(-.02,.02),ch:R()<.6?1:0,rh:rr(26,42),turned:i%2});x+=w;i++}}});
 /* tiled bathhouse front with its pointed arch */
 {const x=1036,y=690,w=88,h=130,T0='#4f93a5';for(const q of[x-9,x+w]){rect(c,q,y-16,9,h+16,'#c9a57e');for(let i=0;i<16;i++)rect(c,q+1,y-12+i*9,7,4.4,i%2?T0:'#e2c79a');c.beginPath();c.arc(q+4.5,y-16,5.4,Math.PI,0);c.fillStyle='#3f7f95';c.fill();snowOn(c,q-1,y-20,q+10,y-20,2.6)}rect(c,x,y,w,h,'#d3b48c');const e=wash(c,[[x+4,y+4],[x+w-4,y+4],[x+w-4,y+h],[x+4,y+h]],T0,8,.14);for(let j=0;j<18;j++)for(let i=0;i<13;i++){const X=x+4+i*6.6,Y=y+4+j*6.6;c.globalAlpha=rr(.5,1);poly(c,[[X+3.3,Y],[X+6.6,Y+3.3],[X+3.3,Y+6.6],[X,Y+3.3]],pick(['#2f6f92','#5fa8b0','#e6d3a0','#3b7f8c','#8fc0bc','#d99f4a']))}c.globalAlpha=1;e();const arch=(e)=>{c.beginPath();c.moveTo(x+18-e,y+h);c.lineTo(x+18-e,y+58);c.quadraticCurveTo(x+20-e,y+34-e,x+w/2,y+20-e*1.3);c.quadraticCurveTo(x+w-20+e,y+34-e,x+w-18+e,y+58);c.lineTo(x+w-18+e,y+h);c.closePath()};arch(4);c.fillStyle='#e8d6ae';c.fill();arch(0);c.fillStyle='#5a4a5c';c.fill();L.shops.push(g=>{g.save();const o=c;c=g;arch(0);c=o;g.clip();const f=g.createLinearGradient(0,y+20,0,y+h);f.addColorStop(0,'#a5663f');f.addColorStop(1,'#f3bf70');rect(g,x,y,w,h,f);pathW(g,x+w/2-11,y+72,22,60,1);g.fillStyle='#7a4634';g.fill();g.restore()});snowOn(c,x-2,y,x+w+2,y,5);L.lights.push([x+w/2,y+92,100,.8])}
 rect(c,792,760,250,76,'#cdb498');wallTex(c,{mat:'stone'},792,760,250,836,.6,'#cdb498');rect(c,792,796,372,40,'#d2ba9c');wallTex(c,{mat:'brick'},792,796,372,836,.9,'#d2ba9c');snowOn(c,792,796,1164,796,5);for(const[x,y,r]of[[896,764,31],[996,762,33],[946,796,44],[856,797,36],[1030,798,33]])dome(c,L,x,y,r);for(const x of[888,984]){pathW(c,x-8,808,16,28,1);c.fillStyle='#4a3a40';c.fill();L.shops.push(g=>{pathW(g,x-6,811,12,25,1);g.fillStyle='#f0b264';g.fill()})}
 for(const x of[700,888,984,1190])L.lights.push([x,822,120,.5]);L.lights.push([946,770,130,.5])},{mist:[720,860,.16],dir:flow(.1,.5,1),step:6,big:.62,calm:120});
const BASE=890,LAMPS=[128,529,1374,1775];
const cobble=(c,x0,x1,y0,y1,a)=>{for(let y=y0;y<y1;y+=5)for(let x=x0+rr(0,6);x<x1;x+=rr(9,13))if(R()<a*(.4+at(BIG,x*1.4|0,y*4|0))){c.globalAlpha=rr(.25,.6);ell(c,x,y,rr(4,5.6),rr(1.6,2.2),pick(['#a7a3b4','#bab4bd','#928ea6']))}c.globalAlpha=1};
const front=new Layer(1,0,(c,L)=>{seats.length=0;
 wash(c,[[-M,BASE-4],[700,BASE-4],[800,822],[1120,822],[1220,BASE-4],[W+M,BASE-4],[W+M,H],[-M,H]],'#eceff8',40,.05)();cobble(c,770,1150,832,920,.7);cobble(c,-M,W+M,896,922,.6);
 rect(c,-M,922,W+2*M,5,'#b5b2c0');for(let x=-M;x<W+M;x+=34)rect(c,x,922,1.2,5,'#77748c');shadeV(c,-M,927,W+2*M,5,.35);const er=wash(c,[[-M,927],[W+M,927],[W+M,1022],[-M,1022]],'#85869c',50,.1);cobble(c,-M,W+M,930,1022,.5);for(let i=0;i<330;i++){c.globalAlpha=rr(.2,.7);ell(c,rr(-M,W+M),rr(930,1020),rr(12,80),rr(.8,3),pick(['#d8ddea','#eceff8','#666a86','#a5a9bf','#eceff8']))}for(const y of[951,968,1001,1015]){c.globalAlpha=.5;rect(c,-M,y,W+2*M,2.6,'#62647e')}c.globalAlpha=1;er();
 /* zebra crossing: bars lie along the traffic, stacked from kerb to kerb, growing towards the viewer */
 {let y=931,h=6.4;while(y+h<1021){const k=(y-927)/95,a=72+16*k;c.save();c.globalAlpha=1;const e=wash(c,[[960-a,y],[960+a,y],[960+a+1.4,y+h],[960-a-1.4,y+h]],'#f1f1f4',5,.06);for(let i=0;i<9;i++){c.globalAlpha=rr(.2,.5);ell(c,960+rr(-a,a),y+R()*h,rr(4,12),rr(.8,1.8),'#8d8fa6')}c.globalAlpha=1;e();c.restore();y+=h*1.78;h*=1.115}}
 wash(c,[[-M,1022],[W+M,1022],[W+M,H],[-M,H]],'#f2f3fa',36,.045)();cobble(c,-M,W+M,1030,H,.36);rect(c,-M,1020,W+2*M,6,'#bdbccb');snowOn(c,-M,1022,W+M,1022,5);for(let i=0;i<190;i++){c.globalAlpha=.4;ell(c,rr(-M,W+M),rr(1034,1078),rr(3,7),rr(1.2,2.2),'#a9b3d0')}c.globalAlpha=1;
 /* side walls facing the little square */
 for(const[x,k,t,col]of[[760,1,585,'#b07a60'],[1160,-1,590,'#a08a78']]){const p=[[x,BASE],[x,t],[x+k*46,t+30],[x+k*46,BASE-44]],e=wash(c,p,sh(col,-.14));wallTex(c,{mat:'brick'},k>0?x:x-46,t,46,BASE,.9,sh(col,-.14));shadeV(c,x-50,t+10,100,40,.4);e();poly(c,[[x-k*4,t-2],[x-k*18,t-34],[x+k*24,t-12],[x+k*52,t+30]],SNOWS);snowOn(c,Math.min(x,x+k*50),k>0?t:t+31,Math.max(x,x+k*50),k>0?t+31:t,6);for(const y of[t+62,t+164])win(c,L,x+k*23-8,y,16,40,{s:.5,stone:sh(col,.2)})}
 /* cols: s = single, p = wide pane; fr: [friend, storey, which p] */
 const H0=[
  {x:-62,w:192,fl:['bal','gal'],cols:['sp','sp'],mat:'plaster',col:'#d6b98e',trim:'#7fa3b0',roof:'#9a5c4a',ground:['cafe','#5f6f5a','#a4584c'],fr:[[0,0]],turned:1,rug:[.05],lean:.01},
  {x:130,w:202,fl:['gal','bal'],cols:['sps','sps'],mat:'brick',col:'#b9775f',trim:'#8fa58c',roof:'#8a6a5c',ground:['bakery','#b9775f'],fr:[[1,0]],stain:1,fh:91,rh:40,lean:-.012,wtrim:'#dfcbb0'},
  {x:332,w:196,fl:['gal','gal'],cols:['ps','sp'],mat:'plaster',col:'#c9b7a0',trim:'#a07858',roof:'#7a5450',ground:['rugs','#a8745c'],fr:[[2,1],[3,0]],stain:1,fh:99,rh:30,lean:.014},
  {x:528,w:232,fl:['bal','win'],cols:['sps','sps'],mat:'plaster',col:'#cf9a80',trim:'#6b97aa',roof:'#a8694f',ground:['cheese','#6d4a48','#c08a4c'],fr:[[4,0]],vine:1,fh:94,rh:46,ch:2,shut:'#5f8798',frame:'#efe4d0'},
  {x:1160,w:214,fl:['bal','gal'],cols:['psp','psp'],mat:'brick',col:'#b5836a',trim:'#a9793f',roof:'#8a5a4c',ground:['wine','#a56c56'],fr:[[5,1],[6,0,1]],turned:1,fh:95,rh:36,ch:2,rug:[.03]},
  {x:1374,w:196,fl:['bal'],cols:['sp'],mat:'plaster',col:'#a9b5a6',trim:'#a87450',roof:'#9a5c4a',ground:['tea','#565873','#6b8a80'],fr:[[7,0]],vine:1,vineR:1,fh:104,rh:48,lean:-.016},
  {x:1570,w:206,fl:['gal','bal'],cols:['sps','sps'],mat:'plaster',col:'#dcc49a',trim:'#6b8f8a',roof:'#7a5450',ground:['music','#4a4a5c','#c2954f'],fr:[[8,1]],stain:1,rug:[.8],fh:97,lean:.013,rh:34},
  {x:1776,w:206,fl:['bal','win'],cols:['ps','ps'],mat:'brick',col:'#c08a70',trim:'#7f9a80',roof:'#a8694f',ground:['flower','#5f7560','#b8707c'],fr:[[9,0]],fh:92,rh:40,turned:1,lean:-.01,shut:'#7f9a80'}];
 for(const h of H0)thouse(c,L,{base:BASE,s:1,ch:1,...h});
 stall(c,L,1086,908);for(const x of LAMPS)L.lights.push([x,812,240,.6],[x,1046,250,.85,.2],[x,960,230,.36,.3]);L.lights.push([830,886,240,.5,.32],[830,800,130,.85])},{dir:(x,y)=>y>922&&y<1022?.03*Math.sin(x*.02):y>860?.1*Math.sin(x*.015+y*.05):1.5+.14*Math.sin(x*.05+y*.021),step:6,big:.6,calm:110,edge:200});
/* fruit, nuts and strings of churchkhela */
function stall(c,L,x,b){const draw=(k,lit)=>{const s0=seed;seed=4242;rect(k,x-46,b-30,92,8,'#b98d62');for(let i=0;i<13;i++){const X=x-42+i*7,q=['#7a3b2a','#a5562a','#c98a3a','#5f2f38'][i%4],n=5+i%2;line(k,[[X,b-66],[X,b-62]],'#e9dcc0',.8);for(let j=0;j<n;j++)ell(k,X+(j%2?.5:-.5),b-60+j*3.9,2.5-(j==n-1?.8:0),2.5,lit?sh(q,.12):q)}for(const[a,q]of[[-34,'#e08a2e'],[-14,'#b8392f'],[7,'#e6a23a'],[28,'#d9622e']]){for(let i=0;i<9;i++)ell(k,x+a+(i%5-2)*4.2+(i>4?2:0),b-32-(i>4?3.8:0),2.5,2.5,sh(q,rr(-.12,.2)))}seed=s0};
 rect(c,x-46,b-24,92,24,'#8f6448');for(let i=0;i<14;i++)rect(c,x-46+i*6.6,b-24,5.4,24,sh('#8f6448',rr(-.22,.14)));for(const q of[-46,43])rect(c,x+q,b-76,3.4,76,'#6b4a3a');rect(c,x-44,b-68,88,2.4,'#6b4a3a');rect(c,x-44,b-64,88,34,'rgba(58,44,58,.75)');draw(c);for(let i=0;i<12;i++)poly(c,[[x-56+i*9.4,b-70],[x-42+i*7,b-92],[x-42+(i+1)*7,b-92],[x-56+(i+1)*9.4,b-70]],i%2?'#e9dcc6':'#a5524a');shadeV(c,x-46,b-70,92,7,.45);snowOn(c,x-44,b-91,x+44,b-91,7);for(let i=0;i<8;i++)ell(c,x+rr(-46,46),b-rr(74,84),rr(5,12),rr(1.6,3.2),SNOW);
 L.shops.push(k=>{const f=k.createLinearGradient(0,b-64,0,b-30);f.addColorStop(0,'#f6cf88');f.addColorStop(1,'#cf8450');rect(k,x-44,b-64,88,34,f);fig(k,x+18,b-31,.8,'#f6cf88','#6d3a34','#65806a');draw(k,1)});L.lights.push([x,b-10,130,.7,.6])}
/* chichilaki: a New Year tree of curled white hazel shavings */
const bulbs=[];
const tree=new Layer(1,0,(c,L)=>{bulbs.length=0;const X=830,b=918,h=226;rect(c,X-3.4,b-46,6.8,46,'#8a6a50');poly(c,[[X-24,b-13],[X+24,b-13],[X+19,b+4],[X-19,b+4]],'#99544a');shadeH(c,X-24,b-13,48,18,0,.42);snowOn(c,X-23,b-13,X+23,b-13,3);
 for(let i=0;i<760;i++){const t=Math.pow(i/760,.9),y=b-34-t*(h-52),w=(1-t)*52+7,a=rr(-1,1),x=X+a*w*.42,l=rr(18,36)*(1.08-t*.5),q=a*l*.95,c0=pick(['#f4ead2','#e9d8b4','#fbf5e6','#d8c39c','#efe0c0','#c9b08a']);c.beginPath();c.moveTo(X+a*4,y-l*.35);c.bezierCurveTo(x+q*.5,y-l*.55,x+q*1.15,y-l*.1,x+q,y+l*.42);const cx=x+q-Math.sign(a||1)*3.4,cy=y+l*.42;c.quadraticCurveTo(x+q-1,cy+6,cx,cy+3.4);c.quadraticCurveTo(cx-Math.sign(a||1)*2,cy,cx+1,cy-1);c.strokeStyle=c0;c.lineWidth=rr(1.3,2.8);c.lineCap='round';c.globalAlpha=.94;c.stroke()}c.globalAlpha=1;
 for(let i=0;i<16;i++){const a=rr(-.6,.6);line(c,[[X,b-h+20],[X+a*24,b-h+4+Math.abs(a)*22]],pick(['#f4ead2','#e9d8b4']),1.8)}for(let i=0;i<40;i++){const t=R(),y=b-30-t*(h-60),w=(1-t)*58+8;ell(c,X+rr(-.9,.9)*w,y,2.5,2.5,pick(['#b8392f','#9c2f35','#c9762f']))}for(const[y,w]of[[70,50],[118,37],[160,24]]){const p=[];for(let i=0;i<=9;i++)p.push([X-w+2*w*i/9,b-y+Math.sin(i/9*Math.PI)*12]);line(c,p,'#7a3b2a',1);p.forEach(q=>ell(c,q[0],q[1],2,2,'#b8392f'))}
 for(let i=0;i<54;i++){const t=R(),w=(1-t)*62+8;bulbs.push([X+rr(-.95,.95)*w,b-26-t*(h-50),pick(['#ffdc94','#ffe9c0','#ffb08a']),R()*TAU,rr(1.4,2.2)])}},{dir:flow(1.4,.5),step:5,big:.5,calm:120});
const street=new Layer(1.25,0,(c,L)=>{
 for(const[x,d]of[[-26,1],[1946,-1]]){const br=(x,y,a,l,w,n)=>{const mx=x+Math.cos(a+.12)*l*.5,my=y+Math.sin(a+.12)*l*.5,x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;line(c,[[x,y],[mx,my],[x2,y2]],'#5b4a4e',w);if(w>3)line(c,[[x+w*.22,y],[mx+w*.2,my]],'#43363f',w*.4);if(w<7)line(c,[[mx,my-w*.4],[x2,y2-w*.4]],SNOW,w*.4);if(n){for(const k of[-1,1])br(x2,y2,a+k*rr(.2,.58),l*rr(.66,.84),w*.64,n-1);if(R()<.5)br(mx,my,a+pick([-1,1])*rr(.5,.9),l*.5,w*.35,Math.max(0,n-3))}};br(x,1062,-Math.PI/2+d*.03,84,15,6);ell(c,x,1062,44,8,SNOW)}
 const I='#3a3848';for(const x of LAMPS){const b=1048,t=796;poly(c,[[x-12,b],[x-6,b-34],[x+6,b-34],[x+12,b]],I);rect(c,x-3,t+22,6,b-t-50,I);rect(c,x-1.6,t+22,1.4,b-t-52,'#8a8a9c');for(const y of[b-40,b-46,b-92,b-150,t+36])round(c,x-5.4,y,10.8,4,2,'#4a4859');for(const k of[-1,1]){c.beginPath();c.moveTo(x,t+58);c.quadraticCurveTo(x+k*16,t+56,x+k*15,t+42);c.strokeStyle=I;c.lineWidth=2;c.stroke()}
  poly(c,[[x-10,t+24],[x-16,t-12],[x+16,t-12],[x+10,t+24]],'#dcc9a2');line(c,[[x-10,t+24],[x-16,t-12],[x+16,t-12],[x+10,t+24],[x-10,t+24]],I,2.6);line(c,[[x,t-12],[x,t+24]],I,1.4);poly(c,[[x-20,t-11],[x-6,t-26],[x+6,t-26],[x+20,t-11]],I);rect(c,x-2,t-36,4,10,I);snowOn(c,x-18,t-13,x-5,t-26,4);snowOn(c,x-5,t-26,x+5,t-26,4);snowOn(c,x+5,t-26,x+18,t-13,4);ell(c,x,b+2,20,4,SNOW);
  L.lights.push([x,b-20,160,.34]);L.shops.push(q=>{q.globalAlpha=cl(pal.lamp*1.4);poly(q,[[x-9,t+22],[x-14,t-10],[x+14,t-10],[x+9,t+22]],'#fbe0a6');ell(q,x,t+8,5,10,'#fff6dc');rect(q,x-.7,t-10,1.4,32,'#8a5a40');q.globalAlpha=1})}
 for(const x of[330,1580]){for(const k of[-46,40]){rect(c,x+k,1028,5,28,I);c.beginPath();c.arc(x+k+2,1014,7,Math.PI*.5,Math.PI*1.6);c.strokeStyle=I;c.lineWidth=2.4;c.stroke()}for(const y of[1008,1016,1024,1033]){rect(c,x-56,y,112,5.6,'#8f6448');rect(c,x-56,y+4,112,1.6,'#5f4335')}snowOn(c,x-56,1008,x+56,1008,5);snowOn(c,x-57,1033,x+57,1033,6)}
 /* minibus stop */
 {const x=770,b=1046;rect(c,x-2,b-112,4,112,I);rect(c,x-7,b-4,14,4,I);round(c,x-14,b-134,28,28,5,'#3f6f92');round(c,x-10,b-129,20,14,3,'#f0c33a');for(const q of[-7,-1,5])rect(c,x+q-1,b-126,4.6,5,'#3f5a78');for(const q of[-5,5])ell(c,x+q,b-114.6,2.2,2.2,'#2b2a38');snowOn(c,x-12,b-134,x+12,b-134,4);ell(c,x,b+1,14,3,SNOW)}
 /* snowman in a felt hat */
 {const x=1120,b=1060;ell(c,x+6,b,32,5,'rgba(70,70,120,.3)');for(const[y,r]of[[15,18],[41,13],[60,9.5]]){ell(c,x,b-y,r,r*.95,SNOW);c.save();c.beginPath();c.arc(x,b-y,r,0,TAU);c.clip();ell(c,x+r*.7,b-y+r*.5,r*.8,r,'rgba(160,172,208,.6)');c.restore()}line(c,[[x-11,b-44],[x-27,b-56]],'#5b4a4e',1.8);line(c,[[x+11,b-44],[x+26,b-52]],'#5b4a4e',1.8);rect(c,x-9,b-53,18,4,'#7a3b4a');rect(c,x+3,b-52,4,14,'#7a3b4a');poly(c,[[x,b-61],[x+10,b-58],[x,b-57]],'#cc7a42');for(const q of[-3,4])ell(c,x+q,b-63,1.2,1.3,INK);c.beginPath();c.moveTo(x-9,b-67);c.quadraticCurveTo(x-8,b-79,x,b-79);c.quadraticCurveTo(x+8,b-79,x+9,b-67);c.closePath();c.fillStyle='#7d7480';c.fill();line(c,[[x-7,b-70],[x,b-77],[x+7,b-70]],'#3b2d3d',1.4)}},{wob:1.6,step:6,big:.7,dir:flow(1.4,.3)});
tree.o.wob=2;
/* only an upright screen shows below the usual picture: more of the near pavement, and the carved rail of the balcony we are looking from */
const yard=new Layer(1,0,(c,L)=>keep(1201,()=>{const e=wash(c,[[-M,0],[W+M,0],[W+M,330],[-M,330]],'#dfe3f0',40,.05);cobble(c,-M,W+M,2,300,.3);for(let i=0;i<420;i++){c.globalAlpha=.4;ell(c,rr(-M,W+M),rr(2,300),rr(4,12),rr(1.2,3),pick(['#a9b3d0','#ffffff','#c3cdea']))}c.globalAlpha=1;e();
 const y=74,t='#7a5a48';shadeV(c,-M,y-16,W+2*M,24,0,.3);for(let x=-M;x<W+M;x+=228){post(c,x,y-8,y+150,1.7,sh(t,.08),0,0)}rail(c,-M,y+8,W+2*M,96,1.9,sh(t,.05),1);rect(c,-M,y,W+2*M,9,sh(t,.16));rect(c,-M,y+7,W+2*M,2.4,sh(t,-.4));snowOn(c,-M,y+1,W+M,y+1,8);
 for(const l of front.lights){const[x,q,r,a,sy=1]=l;if(q+r*sy>H-30)L.lights.push([x,q-(H-30),r,a,sy])}}),{dy:H-30,fade:[3,28],/* it fades in over the lower edge of the street */dir:()=>.04,step:6,big:.7});
const TOWN=[mount,hill,cliff,back,mid,front,tree,street];let LY=TOWN;

/* ---------- live drawing ---------- */
const glowS=(()=>{const c=mkc(128,128),x=c.getContext('2d'),d=x.createRadialGradient(64,64,0,64,64,64);d.addColorStop(0,'rgba(255,214,140,1)');d.addColorStop(.25,'rgba(255,176,96,.42)');d.addColorStop(1,'rgba(255,140,70,0)');x.fillStyle=d;x.fillRect(0,0,128,128);return c})();
const puffS=()=>{const c=mkc(64,64),x=c.getContext('2d'),d=x.createRadialGradient(32,32,0,32,32,32),k=rgb(mix(mix(pal.amb,'#ffffff',.35),pal.sky[2],.35)).join();d.addColorStop(0,`rgba(${k},.75)`);d.addColorStop(.5,`rgba(${k},.35)`);d.addColorStop(1,`rgba(${k},0)`);x.fillStyle=d;x.fillRect(0,0,64,64);return c};
const flakeS=(()=>{const c=mkc(32,32),x=c.getContext('2d'),d=x.createRadialGradient(16,16,0,16,16,16);d.addColorStop(0,'rgba(255,255,255,1)');d.addColorStop(.45,'rgba(250,250,255,.8)');d.addColorStop(1,'rgba(240,244,255,0)');x.fillStyle=d;x.fillRect(0,0,32,32);return c})();
const glow=(x,y,r,a)=>{if(GP)return GP.glow(x,y,r,a*pal.lamp);g.globalCompositeOperation='lighter';g.globalAlpha=a*pal.lamp;g.drawImage(glowS,x-r,y-r,2*r,2*r);g.globalAlpha=1;g.globalCompositeOperation='source-over'};
/* pictures, dots and light beams that the card can draw itself */
const img=(im,x,y,w,h,a)=>{if(GP)return GP.img(im,x,y,w,h,a);g.globalAlpha=a;g.drawImage(im,x,y,w,h)};
const dot=(x,y,a,b,c,al)=>{if(GP)return GP.dot(x,y,a,b,c,al);g.globalAlpha=al;ell(g,x,y,a,b,c)};
const beam=(p,c,a)=>{if(GP)return GP.beam(p,c,a);g.globalCompositeOperation='lighter';g.globalAlpha=a;poly(g,p,c);g.globalAlpha=1;g.globalCompositeOperation='source-over'};
/* start a group of vector drawing between two layers (only matters with the card) */
const pen=(...a)=>GP&&GP.pen(...a);
/* sideways drift of the scene at parallax p; strips get it from the card instead */
let still=false,SH=0,SV=0;
/* the camera: it can rise to the roofs, and near things then sink faster than far ones. On an upright screen it also steps back: near things shrink more than far ones.
   TOP and BOT are the extra world units above and below the usual 1080, DEEP the strength of that depth, CX the world x in mid-screen, HALF half the visible width */
const RISE=280;let TOP=0,BOT=0,DEEP=0,CX=W/2,HALF=W/2,cy=0,moving=false,choosing=false;
/* hills follow the camera even less than their layer number says */
const far=p=>p<.4?p*.5:p,lift=p=>cy*RISE*p;
/* where a layer of parallax p lies: scale and offset in world units */
const tf=p=>{const n=Math.min(p,1),a=1+DEEP*(1-n),m=far(n)+(n-far(n))*DEEP/.42;let x=CX-(W/2+(CX-W/2)*m)*a-drift*p,y=lift(far(p))+700*(1-a);if(moving&&!GP){const k=view.k;x=(Math.round(view.ox+x*k)-view.ox)/k;y=(Math.round(view.oy+y*k)-view.oy)/k}return{a,x,y}};
const at2=l=>{const t=tf(l.par);if(l.o.dy)t.y+=l.o.dy*t.a;return t};
/* rows of a layer worth drawing: those hidden by nearer layers are skipped, with a reserve for a raised camera */
const rows=l=>DEEP||l.o.dy?[0,H]:[l.y0??0,Math.min(H,(l.y1??H)+cy*RISE*(1.25-far(l.par)))];
/* the sky does not move with the town; on an upright screen it is enlarged to reach the top */
const SKY=()=>{const f=(SKH+TOP)/SKH;return{f,x:x=>CX+(x-W/2)*f,y:y=>y*f-TOP}};
const slide=p=>{if(!still){const t=tf(p);g.translate(t.x,t.y);g.scale(t.a,t.a)}};
let puff,T=0,wind=0,drift=0,view={k:1,ox:0,oy:0,pan:0};

let labA=1;
function friend(i){const f=F[i],z=seats[i];if(!z)return;const t=T+f.ph*10,on=f.st!='off',K=z.w/82,x=0,y=0,w=82,h=70,top=-(z.h/K-h)-1;f.lv+=((on?(f.st=='away'?.45:1):0)-f.lv)*.03;
 if(f.lv>.02){const al=cl(f.lv*1.15);g.save();g.beginPath();g.rect(z.x,z.y,z.w,z.h);g.clip();g.translate(z.x,z.y+z.h);g.scale(K,K);g.translate(0,-h);g.globalAlpha=al;
  const wl=f.st=='away'?mix(f.wall,'#7a5550',.4):f.wall,q=g.createRadialGradient(x+16,y+34,4,x+26,y+34,84);q.addColorStop(0,sh(wl,.42));q.addColorStop(.45,wl);q.addColorStop(1,mix(wl,'#9a5545',.5));rect(g,x,top,w,h-top,q);
  const dk=mix(wl,'#6d3a34',.6);rect(g,x+50,y+20,30,2,dk);for(let j=0;j<8;j++){const b=5+(j*7+i*3)%5;rect(g,x+51+j*3.3,y+20-b,2.6,b,mix(dk,['#944a45','#4d6d7a','#6a7a55','#d9b980','#77566f'][(i+j*2)%5],.65))}
  if(i%2){rect(g,x+24,y+6,15,12,dk);rect(g,x+26,y+8,11,8,mix(wl,'#f6e6c4',.6));poly(g,[[x+26,y+16],[x+30,y+11],[x+33,y+14],[x+35,y+12],[x+37,y+16]],mix(dk,'#6a8280',.6))}else{rect(g,x+30,top,1,12-top,dk);for(let j=0;j<11;j++)ell(g,x+30+Math.sin(j*2.1)*5,y+10+j%5*2,2.2,1.5,mix(wl,['#5a7050','#486048'][j%2],.75))}
  const work=f.st=='work',tea=f.st=='tea',cx=x+38,br=Math.sin(t*1.5)*.7,look=Math.sin(t*.23)>.86?1:0,skin=mix('#e2ab88',wl,.22),hair=mix(f.hair,wl,.12),cloth=mix(f.top,wl,.24);
  if(f.st=='away'){round(g,cx-11,y+34,22,28,6,dk);ell(g,cx,y+55+br*.4,11,5.4,'#4a3a40');ell(g,cx+9,y+52+br*.4,4.6,4.2,'#4a3a40');poly(g,[[cx+6,y+49],[cx+7,y+45],[cx+10,y+48]],'#4a3a40');poly(g,[[cx+10,y+48],[cx+13,y+46],[cx+13,y+50]],'#4a3a40')}
  else if(on){const hy=y+32+br+(work?Math.sin(t*2.1)*.5:0),hx=cx+(tea?-1:2)-look*3;
   if(LONG[f.look??i])round(g,hx-11,hy-7,15.5,LONG[f.look??i],7,sh(hair,-.12));
   g.beginPath();g.moveTo(hx-4,hy+10);g.quadraticCurveTo(cx-18,y+45,cx-19,y+72);g.lineTo(cx+17,y+72);g.quadraticCurveTo(cx+16,y+47,hx+4,hy+10);g.fillStyle=cloth;g.fill();g.beginPath();g.moveTo(hx-4,hy+10);g.quadraticCurveTo(cx-18,y+45,cx-19,y+72);g.lineTo(cx-7,y+72);g.quadraticCurveTo(cx-8,y+50,hx-2,hy+11);g.fillStyle=sh(cloth,.16);g.fill();line(g,[[cx+2,y+52],[cx+5,y+62]],sh(cloth,-.22),1);
   rect(g,hx-3,hy+5,6,7,sh(skin,-.14));ell(g,hx,hy,7.2,8.4,skin);ell(g,hx+2.6,hy+2.6,2.6,1.7,mix(skin,'#c96f58',.35));
   g.beginPath();g.ellipse(hx-1,hy-3,8.4,7.4,0,Math.PI*.9,TAU*1.02);g.quadraticCurveTo(hx+3,hy-5.6,hx-7,hy);g.fillStyle=hair;g.fill();line(g,[[hx-5,hy-7],[hx+2,hy-9]],sh(hair,.2),1);
   if((f.look??i)%4==1||(f.look??i)==9){g.beginPath();g.arc(hx-1,hy-1,9.4,Math.PI*1.05,TAU*.98);g.strokeStyle='#4a4250';g.lineWidth=1.9;g.stroke();round(g,hx-10.6,hy-3,4.4,7.4,2.2,'#4a4250')}
   const bl=(t%4.3)<.13;rect(g,hx+(look?-1:2),hy+(bl?.6:0),1.3,bl?.7:1.7,INK);rect(g,hx+(look?-4.6:5.4),hy+(bl?.6:0),1.2,bl?.7:1.7,INK);
   if(tea){const u=cl(Math.sin(t*.55)*1.6,0,1),my=y+55-u*13;line(g,[[cx+13,y+58],[cx+15,my+5]],sh(cloth,-.12),5.4);round(g,cx+7,my-3,9,8,2,'#f0e4d0');ell(g,cx+14,my+3,2.2,2.2,skin);for(let j=0;j<3;j++){const z=(t*.35+j/3)%1;g.globalAlpha=(1-z)*.5*f.lv;ell(g,cx+12+Math.sin(z*6+j)*2.5,my-6-z*17,2+z*2.6,2.4+z*2.4,'#fff4e0')}g.globalAlpha=al}
   else for(const k of[0,1]){const a=Math.sin(t*(11+k*2)+k*2)*(Math.sin(t*.7)>-.5?1.3:0);line(g,[[cx-8+k*18,y+54],[cx+7+k*9,y+61+a]],sh(cloth,-.12),4.8);ell(g,cx+9+k*9,y+61+a,2.2,1.9,skin)}}
  /* desk, books, lamp, laptop */
  rect(g,x,y+63,w,9,'#83523e');rect(g,x,y+63,w,1.5,'#bd8558');for(let j=0;j<3;j++)rect(g,x+22+j*1.5,y+61.6-j*1.7,11-j*2,1.6,['#944a45','#d9c49a','#4d6d7a'][j]);
  line(g,[[x+10,y+63],[x+8,y+47],[x+13,y+39]],'#54404a',1.6);poly(g,[[x+6,y+42],[x+11,y+35],[x+20,y+43]],'#a5584a');
  if(on&&f.st!='away'){g.globalCompositeOperation='lighter';g.globalAlpha=.2*al;poly(g,[[x+9,y+43],[x+18,y+44],[x+34,y+64],[x+1,y+64]],'#ffd284');g.globalCompositeOperation='source-over';g.globalAlpha=al;poly(g,[[x+52,y+64],[x+56,y+49],[x+73,y+49],[x+70,y+64]],'#6a6d80');line(g,[[x+53,y+63],[x+57,y+49.6]],work?'#dfe9ee':'#8a8c9c',1.6)}
  for(const k of[0,1]){g.beginPath();const a=k?x+w:x,b=k?-1:1,s=Math.sin(T*.6+i+k)*.6;g.moveTo(a,top);g.lineTo(a+b*15,top);g.quadraticCurveTo(a+b*(12+s),y+h*.4,a+b*4,y+h);g.lineTo(a,y+h);g.globalAlpha=.72*al;g.fillStyle=mix(wl,'#b5694e',.36);g.fill();g.globalAlpha=.6*al;for(const m of[5,10])line(g,[[a+b*m,top],[a+b*m*.3,y+h]],mix(wl,'#8f4a3c',.5),.7)}
  g.restore();g.save();g.globalAlpha=al;bars(g,z.x,z.y,z.w,z.h,1,1,mix(z.fr,'#7d4a38',.55));shadeV(g,z.x,z.y,z.w,5,.4);shadeH(g,z.x,z.y,3,z.h,.28);g.restore();g.globalAlpha=1;glow(z.x+z.w/2,z.y+z.h/2,70,.1*f.lv)}}
/* paper name tags: shown while the mouse moves, on hover, or always */
/* the people button: a warm frame round the windows of everyone who is here now */
/* while a visitor chooses a window (choosing), the free ones breathe softly and carry a "free" tag; the chosen one gets the warm frame */
let chosen=-1;
function mark(i){const f=F[i],z=seats[i];if(!z)return;if(choosing&&!f.name){const a=.8+.2*Math.sin(T*2.2+i*.9);g.fillStyle='#ffab45';g.globalAlpha=hov==i?.5:.9*a-.5;g.fillRect(z.x,z.y,z.w,z.h);for(const[e,w,k]of[[6,9,.16],[4.5,5,.3],[3,2.6,1]]){g.globalAlpha=(hov==i?1:a)*k;g.beginPath();g.roundRect(z.x-e,z.y-e,z.w+2*e,z.h+2*e,6);g.strokeStyle='#fff6dc';g.lineWidth=w;g.stroke()}g.globalAlpha=1;return}
 if(!(choosing&&chosen==i)&&(!set.names||f.st=='off'))return;const a=.72+.28*Math.sin(T*1.8+i);for(const[e,w,k]of[[5,7,.22],[4,3.4,.5],[3.4,1.5,1]]){g.globalAlpha=a*k;g.beginPath();g.roundRect(z.x-e,z.y-e,z.w+2*e,z.h+2*e,6);g.strokeStyle=w>2?'#ffc864':'#fff0c8';g.lineWidth=w;g.stroke()}g.globalAlpha=1}
function label(i){const f=F[i],z=seats[i];if(!z)return;const free=!f.name;if(free&&!(ONLINE&&(choosing||hov==i)))return;const a=free||choosing||hov==i||set.names&&f.st!='off'?1:set.names?0:labA;if(a<.02)return;const on=free||f.st!='off',txt=free?'free':hov==i&&f.task&&on?f.name+' · '+f.task:f.name;g.globalAlpha=a*(on?.95:.65);g.font='700 17px Caveat,cursive';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(txt).width+16,x=Math.max(z.x+z.w/2,w/2+22),y=z.y+z.h+8;round(g,x-w/2,y,w,19,[4,7,5,8],'#f3e8d2');g.strokeStyle='rgba(80,56,60,.45)';g.lineWidth=.8;g.stroke();g.fillStyle='#4a3640';g.fillText(txt,x,y+10);g.globalAlpha=1}

/* moving street life */
/* ---------- townsfolk: every person works through a queue of small errands ---------- */
const COAT=['#a85a4c','#5a7a8c','#c2954f','#65806a','#7d6484','#d6c4a6','#4a5a76','#96566a','#8a7058'];
let newcomers=[],people=[],near1=[],far1=[],balls=[],train=null,trainAt=3,cat={x:1250,d:1,sit:6},sleigh=null,sleighAt=50,squall=0,sqT=-40,sqLen=40,nearAt=6;
const DOORS=[88,290,486,718,1332,1528,1734],PANES=[200,399,613,1236,1441,1642,1848],BENCH=[306,352,1556,1602],STOP=640,DO=31;
const kOf=y=>.58+cl((y-905)/155,-.1,1.1)*.42,near=p=>p.y>1000;
const go=(x,y,o)=>({a:'go',x,y,...o}),st=(t,pose,f)=>({a:'st',t,pose,f});
const mkP=(nr,x)=>{const d=Math.random()<.5?1:-1,kid=Math.random()<.13,ex=Math.random();return{x:x??(d>0?-100:W+100),y:nr?ur(1050,1072):ur(903,919),d,v:ur(37,52),s:0,g:ur(0,9),c:up(COAT),c2:up(COAT),hat:Math.floor(ur(0,4)),ph:ur(0,TAU),kid,dog:!kid&&ex>.86,bag:ex<.2,umb:Math.random()<.45,cup:0,al:1,hold:0,n:Math.floor(ur(2,6)),q:[],pose:'',lead:null}};
const follow=p=>{const f=mkP(near(p));Object.assign(f,{lead:p,kid:!p.kid&&Math.random()<.6,dog:false,x:p.x-p.d*20,y:p.y+2,v:p.v*1.25});return f};
function join(nr,x){const p=mkP(nr,x);people.push(p);if(!p.dog&&Math.random()<.24)people.push(follow(p));return p}
/* near-side people drift with the foreground, so nobody jumps when crossing */
const shift=y=>SH-drift*.25*cl((y-950)/75),sink=y=>y+lift(.25)*cl((y-950)/75)-SV;

const free=q=>!q.lead&&!q.hold&&q.al>.9&&q.q.length==1&&q.q[0].a=='go'&&!q.q[0].end&&!q.q[0].cross&&q.x>40&&q.x<W-40;
function meet(p,kind){const kids=kind=='snow',m=people.find(q=>q!=p&&free(q)&&near(q)==near(p)&&Math.abs(q.x-p.x)<760&&(!kids||q.kid));if(!m)return;const c=cl((p.x+m.x)/2,120,W-120),r=(kids?62:15)*kOf(p.y),y=(p.y+m.y)/2,s=p.x<m.x?-1:1,t=kids?ur(9,17):ur(8,22);
 p.q=[go(c+s*r,y),{a:'chat',m,t,kind,f:-s,w:0}];m.q=[go(c-s*r,y+.5),{a:'chat',m:p,t,kind,f:s,w:0}];return 1}
function cross(p){const x=ur(902,1018),n=near(p);p.q=n?[go(x,1032),{a:'gap',w:0},go(x+ur(-10,10),919,{cross:1})]:[go(x,922),{a:'gap',w:0},go(x+ur(-10,10),1036,{cross:1}),go(x+ur(-60,60),ur(1050,1070))]}
function decide(p){const n=near(p),y=n?ur(1050,1072):ur(903,919),stroll=()=>{p.q=[go(cl(p.x+up([-1,1])*ur(160,620),60,W-60),y)];if(Math.random()<.3)p.q.push(st(ur(3,8),up(['phone','look','look'])))};
 if(p.n--<=0){p.q=[go(Math.random()<.5?-130:W+130,y,{end:1})];return}
 const opts=n?[[3,stroll],[p.kid?0:2.2,()=>{const b=BENCH.filter(b=>!people.some(q=>q!=p&&q.q.some(s=>s.b==b)));if(!b.length)return stroll();const x=up(b);p.q=[go(x,1060,{b:x}),{a:'st',t:ur(14,40),pose:'sit',b:x,f:up([-1,1])}]}],
   [p.dog?0:2.4,()=>{p.q=[go(ur(684,752),ur(1036,1046)),{a:'tram',t:80}]}],[2,()=>cross(p)],[4.5,()=>meet(p)||stroll()],[p.kid?9:0,()=>meet(p,'snow')||stroll()],
   [p.kid?3:.8,()=>{const s=up([-1,1]);p.q=[go(1120+s*44,1064),st(ur(3,7),up(['wave','look','photo']),-s)]}],[1,()=>{p.q=[st(ur(4,9),'phone')]}]]
  :[[2.4,stroll],[2,()=>{const x=up(PANES)+ur(-34,34);p.q=[go(x,ur(899,905)),st(ur(4,11),'back')];if(Math.random()<.35){const d=DOORS.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a);p.q.push(go(d,895),{a:'in',t:ur(8,26),w:0})}}],
   [p.dog?0:2.4,()=>{p.q=[go(up(DOORS),895),{a:'in',t:ur(8,30),w:0}]}],[2,()=>{p.q=[go(up([1058,1080,1104])+ur(-6,6),ur(922,926)),st(ur(3,6),'back'),{a:'buy'},st(ur(5,13),'cup')]}],
   [1.7,()=>{p.q=[go(up([ur(782,808),ur(850,905)]),ur(921,926)),st(ur(3,8),'back')];if(Math.random()<.6)p.q.push(st(ur(2,4),'photo'))}],[2,()=>cross(p)],[4.5,()=>meet(p)||stroll()],[.8,()=>{p.q=[st(ur(4,9),'phone')]}]];
 let r=Math.random()*opts.reduce((a,o)=>a+o[0],0);for(const[w,f]of opts)if((r-=w)<0)return void f();stroll()}

/* the crossing is clear when nothing moving is on it or about to reach it */
const half=o=>o.pas?108:CARS[o.t].len,LX=866,RX=1054;
const safe=()=>[...far1,...near1].every(o=>{const f=o.x+o.d*half(o),b=o.x-o.d*half(o),ds=o.d>0?LX-f:f-RX,past=o.d>0?b>RX-14:b<LX+14;return past||ds>-8&&(o.cv<3||ds>290)});
const tramIn=()=>near1.find(o=>o.pas&&o.door>.85);
function step(p,dt){
 if(p.lead){const l=p.lead,k=kOf(p.y),tx=l.x-l.d*21*kOf(l.y),ty=l.y+1.5;p.al=l.al;if(Math.abs(tx-p.x)>320){p.x=tx;p.y=ty}const dx=tx-p.x,dy=ty-p.y,ds=Math.hypot(dx,dy),lim=p.s>4?2:13;move(p,ds>lim?Math.min(p.v*k*(l.run||1),ds*2.2+8):0,dx,dy,ds,dt);if(p.s<4){p.d=l.x>p.x?1:-1;p.pose=l.s<4?(l.pose=='back'||l.pose=='photo'?'back':p.kid&&l.pose!='sit'?'hop':'look'):''}return}
 if(p.hold>0){p.hold-=dt;if(p.hold<=0&&!p.dog&&Math.random()<.3)newcomers.push(follow(p));return}
 if(p.cup>0)p.cup-=dt;
 if(!p.q.length)decide(p);const c=p.q[0],still=()=>move(p,0,0,0,1,dt),done=()=>p.q.shift();
 if(c.f)p.d=p.s<8?c.f:p.d;
 if(c.a=='go'){p.pose='';const dx=c.x-p.x,dy=c.y-p.y,ds=Math.hypot(dx,dy);p.run=(1+squall*.22)*(c.cross?1.25:1);if(ds<2.2||ds<p.s*dt*1.5){if(c.end)return leave(p);done()}else move(p,Math.min(p.v*kOf(p.y)*p.run*(p.kid?1.12:1),ds*3+6),dx,dy,ds,dt)}
 else if(c.a=='st'){still();p.pose=c.pose;if((c.t-=dt)<0){done();p.pose=''}}
 else if(c.a=='buy'){p.cup=ur(35,80);done()}
 else if(c.a=='in'){still();p.pose='back';c.w+=dt;p.al=c.w<.7?1-c.w/.7:c.w>c.t-.7?cl((c.w-c.t+.7)/.7):0;if(c.w>c.t){p.al=1;p.pose='';if(Math.random()<.6)p.bag=true;done()}}
 else if(c.a=='gap'){still();p.pose='look';p.d=Math.sin(T*1.6+p.ph)>0?1:-1;c.w+=dt;if(c.w>.8&&safe())done()}
 else if(c.a=='chat'){still();const on=c.m.q[0]?.a=='chat'&&c.m.q[0].m==p;c.w+=dt;if(on){c.t-=dt;p.pose=c.kind?'throw':c.w<1.1?'wave':'chat';if(c.kind){p.cd=(p.cd??ur(.3,1.5))-dt;if(p.cd<0){p.cd=ur(1.3,2.6);p.tw=.45;const k=kOf(p.y)*.7,f=ur(.75,.95),dx=c.m.x-p.x;balls.push({x:p.x+p.d*12*k,y:p.y-84*k,vx:dx/f*1.0,vy:-70,t:0,f,g0:p.y})}}}else p.pose='look';if(c.t<0||!on&&c.w>16){p.pose='';done()}}
 else if(c.a=='tram'){still();c.t-=dt;p.pose=Math.sin(T*.13+p.ph)>.2?'phone':'look';if(p.pose=='look')p.d=-1;const o=tramIn();if(o&&o.left>1.6){const x=o.x+DO;p.q=[go(x+ur(-5,5),1027),{a:'board',w:0}]}else if(c.t<0)done()}
 else if(c.a=='board'){still();p.pose='back';if(!c.w&&!tramIn()){p.q=[go(ur(684,752),ur(1036,1046)),{a:'tram',t:60}];return}c.w+=dt;p.al=1-cl(c.w/.6);if(c.w>.6)leave(p)}}
function move(p,v,dx,dy,ds,dt){p.s+=cl(v-p.s,-160*dt,95*dt);if(v>0&&ds>.01){const m=Math.min(p.s*dt,ds);p.x+=dx/ds*m;p.y+=dy/ds*m;p.g+=m/(kOf(p.y)*(p.kid?.7:1)*7.6);if(Math.abs(dx)>3)p.d=dx>0?1:-1}else p.s=Math.max(0,p.s-200*dt)}
function leave(p){if(people.filter(q=>!q.lead).length>15){p.gone=1;return}Object.assign(p,mkP(Math.random()<.45),{hold:ur(1,16)})}

/* ---------- traffic ---------- */
function drive(o,list,ped,dt){const h=half(o),f=o.x+o.d*h;let v=o.v;const lim=ds=>{v=Math.min(v,Math.sqrt(110*Math.max(0,ds)))};
 if(ped){const ds=o.d>0?LX-f:f-RX;if(ds>-5&&ds<150&&!(o.cv>45&&ds<o.cv*o.cv/185))lim(ds-4)}
 for(const q of list){const a=(q.x-o.x)*o.d;if(q!=o&&a>0)lim(a-h-half(q)-18)}
 if(o.pas&&!o.served){const ds=STOP-o.x;if(ds<170)lim(ds+.3);if(ds<1&&o.left==null){o.left=ur(8,11);o.cv=v=0}
  if(o.left!=null){v=0;o.cv=0;o.left-=dt;o.door=cl(o.door+(o.left>.9?1:-1)*dt*1.3);if(o.door>.9&&!o.let){o.let=1;for(let i=Math.floor(ur(0,3.4));i>0;i--){const p=mkP(1);Object.assign(p,{x:o.x+DO+ur(-7,7),y:1027,al:0,out:ur(0,2),q:[go(o.x+ur(-190,190),ur(1050,1070))],dog:false});people.push(p)}}if(o.left<0&&o.door==0){o.served=1}}}
 o.br=v<o.cv-3||o.cv<2;o.cv+=cl(v-o.cv,-95*dt,32*dt);o.x+=o.cv*o.d*dt}
const PAINT=['#ddd6c6','#9c3f3a','#6f93ab','#c9b184','#55708f','#5f7a62','#d08a3f','#4a4a58'];
const mkCar=(x,d,y,v)=>({x,d,y,v,cv:v,t:up(['lada','lada','lada','volga','volga','niva','kombi']),c:up(PAINT),load:up([0,0,'tree','gift'])});
const mkTram=x=>({x,d:1,v:84,cv:84,door:0,y:1006,pas:[...Array(7)].map(()=>Math.random()<.65?up(COAT):0)});
function life(dt){
 /* flurries: calm for a minute or two, then the snow thickens and the wind picks up */
 sqT+=dt;if(sqT>sqLen+16){sqT=-ur(55,130);sqLen=ur(28,55)}squall=ss(0,14,sqT)*(1-ss(sqLen,sqLen+16,sqT))*(+set.snow?1:0);
 for(const p of people){if(p.out!=null){p.out-=dt;if(p.out>0)continue;p.al=cl(p.al+dt*1.8);if(p.al<1)continue;p.out=null}step(p,dt)}
 people=people.filter(p=>!p.gone&&!(p.lead&&(p.lead.gone||p.lead.hold>0)));
 if(people.filter(q=>!q.lead).length<14&&Math.random()<dt*.25)join(Math.random()<.4);
 if(newcomers.length){people.push(...newcomers);newcomers=[]}
 for(const o of DOGS)dogStep(o,dt);
 for(const b of balls){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=190*dt}balls=balls.filter(b=>b.t<b.f+.05);
 const ped=people.some(p=>p.al>.1&&(p.y>923&&p.y<1028&&(p.lead||p.q[0]?.cross)&&p.x>LX&&p.x<RX||p.q[0]?.a=='gap'&&p.q[0].w>1.2));
 for(const o of far1)drive(o,far1,ped,dt);for(const o of near1)drive(o,near1,ped,dt);
 far1=far1.filter(o=>o.x>-220);near1=near1.filter(o=>o.x<W+330);
 if((!far1.length||far1[far1.length-1].x<W-420)&&Math.random()<dt*.11)far1.push(mkCar(W+170,-1,958,ur(80,98)));
 if((nearAt-=dt)<0&&!near1.some(o=>o.x<240)){nearAt=ur(9,24);near1.push(Math.random()<.6&&!near1.some(o=>o.pas)?mkTram(-260):mkCar(-170,1,1010,ur(84,100)))}}
/* people already out and about when the scene opens */
for(let i=0;i<13;i++)join(i%5>2,ur(60,W-60));

function person(p){if(p.al<.02||p.hold>0)return;const k=kOf(p.y)*(p.kid?.7:1),l=p.y<940?.5:p.y<1020?.4:.32,wk=cl(p.s/(p.v*kOf(p.y)*.6)),s=Math.sin(p.g)*wk,pose=wk>.25?'':p.pose,back=pose=='back',sit=pose=='sit',ph=p.ph,um=p.umb&&!p.kid&&squall>.45&&!sit&&pose!='photo';
 let bob=wk>.1?Math.abs(s)*1.6:Math.sin(T*1.3+ph)*.6;if(pose=='hop')bob+=Math.abs(Math.sin(T*5+ph))*6*(Math.sin(T*.8+ph)>0?1:0);
 g.save();g.translate(p.x+shift(p.y),sink(p.y));g.scale(k*p.d,k);g.globalAlpha=.28*p.al;ell(g,3,1,20,4.4,'#262650');g.globalAlpha=p.al;
 const L1=A('#2b2a48',l*.5),L2=A('#3a3759',l*.5),SHOE=A('#2b2033',l*.5);
 if(sit){for(const q of[-1,1]){const w=Math.sin(T*.9+ph)*(q>0?1.5:0);line(g,[[0,-33],[14+q*2,-32],[15+q*3+w,-4]],q<0?L1:L2,6.6);line(g,[[15+q*3+w,-3],[21+q*3+w,-2.6]],SHOE,5.4)}}
 else for(const q of[-1,1]){const a=s*q*8;line(g,[[q*(back?3:1),-34],[a*.7+q*(back?4:1),-16],[a+q*(back?4:2),-2]],q<0?L1:L2,6.4);line(g,[[a+q*(back?4:2),-2],[a+q*(back?4:2)+(back?0:5),-1.6]],SHOE,5.4)}
 g.translate(sit?-1:0,sit?-1:-bob);const lean=squall*wk*.05;g.rotate(lean);
 const dark=A(sh(p.c,-.3),l),coat=A(p.c,l);
 if(p.bag&&!sit){line(g,[[-3,-62],[-8-s*4,-42]],A(sh(p.c,-.2),l),6);round(g,-17-s*4,-42,13,15,2,A('#d9a86a',l));line(g,[[-14-s*4,-42],[-10-s*4,-47],[-7-s*4,-42]],A('#8a5a40',l),1)}
 const hem=sit?-31:-27;g.beginPath();g.moveTo(-8,-70);g.quadraticCurveTo(-14,-46,-14,hem);g.quadraticCurveTo(0,hem+5,14,hem);g.quadraticCurveTo(13,-50,8,-70);g.quadraticCurveTo(0,-76,-8,-70);g.fillStyle=coat;g.fill();if(mood>.2){const a0=g.globalAlpha;g.globalAlpha=a0*(mood-.2);for(let i=0;i<9;i++){const u=-9.5+i*2.4,v=(i*37%5)*7;line(g,[[u*.75,-66+v],[u*.95,-57+v],[u*1.12,-49+v]],A(sh(p.c,[.3,-.3,.16,-.18][i%4]),l),2)}g.globalAlpha=a0}g.strokeStyle=`rgba(${59-30*mood|0},${45-3*mood|0},${61+34*mood|0},${.4+.45*mood})`;g.lineWidth=1+1.1*mood;g.stroke();
 if(back){line(g,[[0,-56],[0,hem+2]],dark,1.3);line(g,[[-9,-46],[9,-46]],dark,1.6)}
 else{for(const q of[2,7])line(g,[[q*.6,-50],[q+s,hem]],A(sh(p.c,-.34),l),1.3);g.beginPath();g.moveTo(-8,-70);g.quadraticCurveTo(-14,-46,-14,hem);g.lineTo(-6,hem+2);g.quadraticCurveTo(-6,-50,-3,-72);g.fillStyle=dark;g.fill()}
 /* front arm follows the errand */
 const talk=pose=='chat'&&Math.sin(T*.55+(p.x<(p.q[0]?.m?.x??0)?0:Math.PI))>-.15,sip=cl(Math.sin(T*.6+ph)*2.2-1);let H=[8+s*9,-39];
 if(pose=='phone')H=[14,-60];else if(pose=='photo')H=[18,-83];else if(pose=='wave')H=[14+Math.sin(T*10)*4,-99];else if(talk)H=[13+3*Math.sin(T*3.1),-52-9*Math.abs(Math.sin(T*1.9))];else if(pose=='throw'){p.tw=(p.tw||0)-1/60;H=p.tw>0?[18,-88]:[3,-46]}else if(sit)H=[12,-43];
 if(p.cup>0&&!pose.match(/phone|photo|wave/))H=wk>.25?[13,-52]:[12-sip*2,-53-20*sip];if(um)H=[8,-56];
 const sl=A(sh(p.c,.13),l);if(back){line(g,[[-9,-64],[-13,-50],[-11,-39]],dark,5.6);if(!p.cup&&!um)line(g,[[9,-64],[13,-50],[11,-39]],sl,5.6)}
 if(!back||p.cup>0||um){line(g,[[3,-64],[(H[0]+3)/2+2,(H[1]-64)/2+6],H],sl,6.2);ell(g,H[0],H[1]+(H[1]<-60?-1:1),3.2,3.2,A(p.c2,l))}
 const nod=talk?Math.sin(T*4)*.8:pose=='phone'||sit&&p.kid?1.5:0,hx=back?0:1.5,hy=-81+nod;
 ell(g,hx,hy,8,8.8,A(back?'#6a3a2a':'#e6ae8c',l));if(!back&&p.y>1000){ell(g,hx+5,hy-1,.9,1.1,A('#3b2d3d',l));ell(g,hx+3.6,hy+3,2,1.4,'rgba(200,100,80,.3)')}
 g.save();g.translate(0,nod);
 if(p.hat==0){g.beginPath();g.arc(1,-84,8.8,Math.PI,0);g.fillStyle=A(p.c2,l);g.fill();round(g,-9,-86,20,4.6,2,A(sh(p.c2,.3),l));ell(g,0,-95,3.6,3.6,A('#fff1e0',l))}
 else if(p.hat==1){round(g,-13,-88,28,3.6,1.6,A('#3a2c44',l));round(g,-7,-98,16,11,3,A('#3a2c44',l));rect(g,-7,-91,16,2.6,A(p.c2,l))}
 else if(p.hat==2){g.beginPath();g.arc(0,-83,9.4,Math.PI*.75,TAU*.95);g.fillStyle=A('#6a3a2a',l);g.fill();ell(g,back?0:-8,-78,back?8:4.6,8,A('#6a3a2a',l))}
 else{g.beginPath();g.ellipse(-1,-88,11,5,-.15,0,TAU);g.fillStyle=A(p.c2,l);g.fill()}g.restore();
 round(g,-7,-74,16,6,3,A(p.c2,l));if(!back)line(g,[[-5,-71],[-12-s*2-squall*5,-60-squall*5+Math.sin(flap+ph)*2]],A(p.c2,l),4.6);
 if(p.cup>0&&!um&&!pose.match(/phone|photo|wave/)){poly(g,[[H[0]-1,H[1]-7],[H[0]+7,H[1]-7],[H[0]+5.6,H[1]+3],[H[0]+.4,H[1]+3]],A('#efe4d0',l));for(let j=0;j<2;j++){const z=(T*.5+j/2+ph)%1;g.globalAlpha=(1-z)*.45*p.al;ell(g,H[0]+3+Math.sin(z*6+j)*2,H[1]-9-z*13,1.6+z*2.4,1.8+z*2,'#fff6ea')}g.globalAlpha=p.al}
 if(pose=='phone')round(g,H[0]+1,H[1]-7,3,9,1,'#dcebf6');
 if(pose=='photo'){round(g,H[0],H[1]-6,3.4,9,1,A('#3a3646',l));if((T*.4+ph)%1<.03){g.globalCompositeOperation='lighter';ell(g,H[0]+4,H[1]-2,9,9,'rgba(255,250,235,.7)');g.globalCompositeOperation='source-over'}}
 if(um){const c=A(p.c2,l);g.save();g.translate(H[0],H[1]);g.rotate(.12-wind*.05);line(g,[[0,4],[0,-56]],A('#4a3f4a',l),1.6);g.beginPath();g.moveTo(-32,-46);g.quadraticCurveTo(-26,-72,0,-73);g.quadraticCurveTo(26,-72,32,-46);for(let i=0;i<4;i++)g.quadraticCurveTo(24-i*16,-52,16-i*16,-46);g.fillStyle=c;g.fill();for(const q of[-14,14]){g.beginPath();g.moveTo(0,-73);g.quadraticCurveTo(q,-68,q*1.15,-48);g.strokeStyle=A(sh(p.c2,-.3),l);g.lineWidth=1;g.stroke()}g.beginPath();g.moveTo(-25,-60);g.quadraticCurveTo(-14,-74,0,-74.5);g.quadraticCurveTo(14,-74,22,-65);g.quadraticCurveTo(0,-70,-25,-60);g.fillStyle=A(SNOW,.2);g.fill();g.restore()}
 g.restore();
 if(p.dog){g.save();g.translate(p.x+shift(p.y),sink(p.y));g.scale(k*p.d,k);g.globalAlpha=p.al;const ww=Math.sin(p.g*1.7)*4*wk,rest=wk<.2,dc=A(p.ph>3?'#b98a58':'#e6dac8',l),sn=rest&&Math.sin(T*.4+ph)>.3?9:0;
  line(g,[[H[0],H[1]],[34,-26],[43,-19]],A('#5a2f38',l),1.3);g.beginPath();g.moveTo(28,-16);g.quadraticCurveTo(29,-22,40,-21);g.quadraticCurveTo(52,-23,55,-18);g.quadraticCurveTo(55,-10,48,-11);g.quadraticCurveTo(38,-8,29,-10);g.fillStyle=dc;g.fill();
  for(const[q,z]of[[31,1],[35,-1],[48,-1],[52,1]])line(g,[[q,-13],[q+ww*z*.4,-7],[q+ww*z,-1]],dc,3);line(g,[[52,-18],[57,-24+sn*.9]],dc,6);ell(g,59,-26+sn,5.6,5,dc);round(g,61,-26+sn,8,4,2,dc);ell(g,69,-24.6+sn,1.2,1.1,A('#2b2033',l));poly(g,[[55,-29+sn],[54,-20+sn],[58.5,-26+sn]],A('#7d5540',l));line(g,[[53,-17],[56,-21]],A(p.c2,l),2);line(g,[[29,-18],[24,-24],[22+Math.sin(T*12)*3,-30]],dc,2.6);g.restore()}
 g.globalAlpha=1}

function sprite(w,h,ox,oy,fn){const cn=mkc(w*S,h*S),c=cn.getContext('2d',{willReadFrequently:true});c.setTransform(S,0,0,S,ox*S,oy*S);const G=g;g=c;try{fn()}finally{g=G}watercolour(cn,c,.95,2);return{cn,w,h,ox,oy,vg:brush(cn,w,h,0,{r:1,step:4,big:.42,lite:1,dir:(x,y)=>y/h<.45?0:.05})}}
const stamp=p=>{g.drawImage(p.cn,-p.ox,-p.oy,p.w,p.h);const a=g.globalAlpha;g.globalAlpha=a*mood;g.drawImage(p.vg,-p.ox,-p.oy,p.w,p.h);g.globalAlpha=a};
/* yellow minibus; it keeps the tram's name in the traffic code because it plays the same part */
function tram(o){const{x,d}=o,y=1006,L=212,l=.36;g.save();g.translate(x,y+(o.cv>5?Math.sin(T*9)*.4:0));g.scale(d,1);g.globalAlpha=.4;ell(g,0,1,L/2+5,7,'#1d1d42');g.globalAlpha=1;
 o.sp||=sprite(260,140,130,128,()=>{const body=()=>{g.beginPath();g.moveTo(-104,-13);g.lineTo(-105,-88);g.quadraticCurveTo(-104,-100,-92,-101);g.lineTo(58,-101);g.quadraticCurveTo(70,-100,78,-84);g.lineTo(90,-56);g.quadraticCurveTo(104,-52,105,-40);g.lineTo(105,-13);g.closePath()};body();g.fillStyle=A('#e3ae35',l);g.fill();g.save();g.clip();rect(g,-110,-110,220,18,A('#f0cf78',l));const q=g.createLinearGradient(0,-56,0,-10);q.addColorStop(0,'rgba(255,248,226,.34)');q.addColorStop(.35,'rgba(255,248,226,0)');q.addColorStop(1,'rgba(60,32,50,.5)');rect(g,-110,-56,220,46,q);rect(g,-110,-34,220,4,A('#a84b3a',l));shadeH(g,-106,-104,16,96,.3);for(const w of[-66,72]){ell(g,w,-13,19,18.6,A('#c08f2c',l));ell(g,w,-12.5,16.6,16.6,'#25222f')}rect(g,-110,-13,220,8,'#3a3644');g.restore();
  for(const[a,w]of[[-98,34],[-60,34],[-22,30]]){round(g,a,-90,w,31,4,A('#7c5a34',l));round(g,a+2,-88,w-4,27,3,mix('#7488a4','#ffd98a',pal.lamp>.3?.92:.35))}
  o.pas.forEach((p,i)=>{if(p&&i<6){const X=-88+i*17+(i>3?6:0);ell(g,X,-74,5,6,'#5a2f38');round(g,X-7,-68,14,8,[5,5,0,0],p)}});
  g.beginPath();g.moveTo(52,-59);g.lineTo(52,-90);g.lineTo(60,-90);g.quadraticCurveTo(67,-88,72,-78);g.lineTo(80,-59);g.closePath();g.fillStyle=A('#7c8ca4',.5);g.fill();ell(g,60,-70,4.6,5.4,A('#a9765c',.35));round(g,53,-65,14,7,3,A('#4a5a76',.3));
  round(g,14,-92,34,78,4,A('#c9952c',l));round(g,18,-88,26,30,3,mix('#7488a4','#ffd98a',pal.lamp>.3?.92:.35));line(g,[[-100,-56],[14,-56]],'rgba(60,40,40,.4)',1);body();g.strokeStyle='rgba(50,36,54,.6)';g.lineWidth=1.2;g.stroke();
  round(g,-108,-21,18,6,2.4,A('#4a4854',.4));round(g,90,-21,18,6,2.4,A('#4a4854',.4));ell(g,100,-38,4,5.6,'#fff3cf');round(g,-106.4,-46,4,12,1.6,'#b8443c');line(g,[[82,-60],[88,-66]],A('#5a5662',.4),2);round(g,86,-74,4,10,1.6,A('#4a4854',.4));
  rect(g,-84,-104,92,2.4,A('#6a6672',l));for(const[a,w,h,c]of[[-78,24,12,'#8a5a48'],[-50,18,9,'#5a7a68'],[-28,26,14,'#a5524a']])round(g,a,-104-h,w,h,2,A(c,l));g.beginPath();g.moveTo(-98,-99);g.quadraticCurveTo(-90,-107,-70,-105);g.lineTo(40,-105.6);g.quadraticCurveTo(58,-105,64,-98);for(let i=0;i<6;i++)g.quadraticCurveTo(50-i*27,-97+(i%2)*3,37-i*27,-99);g.closePath();g.fillStyle=A(SNOW,.24);g.fill();
  /* route board: a little sun, no lettering */round(g,60,-108,20,9,2,A('#efe4d0',.4));ell(g,70,-103.5,2.8,2.8,'#d9762f')});
 stamp(o.sp);if(o.door>.01){const w=32*o.door;rect(g,15,-91,w,76,'#f8dba0');shadeV(g,15,-91,w,76,0,.35);rect(g,15,-21,w,6,A('#7c5a48',l));rect(g,15-32+w-.5,-93,2,78,'rgba(60,40,40,.5)');round(g,14-34*o.door,-92,34,78,4,A('#d39f31',l));round(g,18-34*o.door,-88,26,30,3,mix('#7488a4','#ffd98a',.6))}
 for(const w of[-66,72])wheel(w,13.4,o.x/13.4,.3);if(o.br)round(g,-106.4,-46,4,12,1.6,'#f0604c');g.restore();
 if(pal.lamp>.1){const X=x+d*102;glow(X,y-38,70,.7);halo(X,y-38,34,.5);beam([[X,y-40],[X+d*210,y-10],[X+d*210,y+12],[X,y-32]],'#ffd58a',.15*pal.lamp);if(GP)GP.oval(x,y+4,L*.52,16,'#ffb860',.08*pal.lamp);else{g.globalCompositeOperation='lighter';g.globalAlpha=.08*pal.lamp;ell(g,x,y+4,L*.52,16,'#ffb860');g.globalAlpha=1;g.globalCompositeOperation='source-over'}}}

/* ---------- cars: side elevations of the boxy saloons of the 1970s, nose to the right ---------- */
const CARS={
 lada:{len:78,w:[-48,49],b:c=>{c.moveTo(-77,-13);c.lineTo(-78.5,-33);c.quadraticCurveTo(-78,-40,-72,-40.6);c.lineTo(-45,-41.8);c.bezierCurveTo(-41,-47,-36,-57,-31,-60);c.quadraticCurveTo(-12,-62.4,6,-60.4);c.bezierCurveTo(13,-57,19,-49,25,-42);c.lineTo(70,-39);c.quadraticCurveTo(78,-38,78,-32);c.lineTo(77,-13)},
  g:[c=>{c.moveTo(-39,-43);c.lineTo(-29,-57);c.lineTo(-10,-58);c.lineTo(-10,-43)},c=>{c.moveTo(-6,-43);c.lineTo(-6,-58);c.lineTo(5,-57);c.bezierCurveTo(10,-54,15,-48,19,-43)}],door:[-36,-8,20],roof:[-32,8,-61]},
 volga:{len:92,w:[-56,58],b:c=>{c.moveTo(-90,-13);c.lineTo(-92,-31);c.quadraticCurveTo(-91,-38.6,-84,-39.4);c.lineTo(-54,-41.4);c.bezierCurveTo(-48,-47,-41,-56.4,-34,-58.4);c.bezierCurveTo(-22,-61,2,-61,10,-58.6);c.bezierCurveTo(18,-55,25,-47,32,-41.4);c.lineTo(82,-37.6);c.quadraticCurveTo(91.5,-36,91.5,-29);c.lineTo(90,-13)},
  g:[c=>{c.moveTo(-47,-42.6);c.lineTo(-34,-55);c.lineTo(-12,-56.6);c.lineTo(-12,-42.6)},c=>{c.moveTo(-8,-42.6);c.lineTo(-8,-56.6);c.lineTo(8,-55.4);c.bezierCurveTo(14,-52,20,-47,25,-42.6)}],door:[-42,-10,26],roof:[-34,12,-59.6]},
 niva:{len:62,w:[-38,40],b:c=>{c.moveTo(-59,-15);c.lineTo(-61,-38);c.quadraticCurveTo(-61,-44,-56,-46);c.bezierCurveTo(-53,-56,-49,-64,-43,-65.4);c.lineTo(2,-66);c.bezierCurveTo(9,-64,14,-54,19,-46);c.lineTo(54,-43.6);c.quadraticCurveTo(61.5,-42,61.5,-36);c.lineTo(60,-15)},
  g:[c=>{c.moveTo(-50,-47);c.lineTo(-41,-61);c.lineTo(-24,-62);c.lineTo(-24,-47)},c=>{c.moveTo(-20,-47);c.lineTo(-20,-62);c.lineTo(0,-62);c.bezierCurveTo(6,-59,10,-52,13,-47)}],door:[-22,15],roof:[-45,4,-66]},
 kombi:{len:78,w:[-48,49],b:c=>{c.moveTo(-77,-13);c.lineTo(-79,-34);c.quadraticCurveTo(-78,-42,-74,-44);c.lineTo(-68,-58);c.quadraticCurveTo(-65,-61,-58,-61.4);c.quadraticCurveTo(-24,-63,6,-60.6);c.bezierCurveTo(13,-57,19,-49,25,-42);c.lineTo(70,-39);c.quadraticCurveTo(78,-38,78,-32);c.lineTo(77,-13)},
  g:[c=>{c.moveTo(-69,-43);c.lineTo(-63,-57.4);c.lineTo(-41,-58.6);c.lineTo(-41,-43)},c=>{c.moveTo(-37,-43);c.lineTo(-37,-58.6);c.lineTo(-10,-58.6);c.lineTo(-10,-43)},c=>{c.moveTo(-6,-43);c.lineTo(-6,-58.4);c.lineTo(5,-57.2);c.bezierCurveTo(10,-54,15,-48,19,-43)}],door:[-38,-8,20],roof:[-62,8,-61.8]}};
function wheel(x,r,turn,l){ell(g,x,-r,r,r,A('#2a2833',l));ell(g,x,-r,r*.7,r*.7,A('#4a4854',l));ell(g,x,-r,r*.58,r*.58,A('#c3c4ce',l));ell(g,x-r*.12,-r*1.12,r*.36,r*.34,A('#e6e6ea',l));for(let i=0;i<5;i++){const a=turn+i*TAU/5;ell(g,x+Math.cos(a)*r*.42,-r+Math.sin(a)*r*.42,1.1,1.1,A('#5b5966',l))}ell(g,x,-r,1.7,1.7,A('#7d7c88',l))}
function carBody(o){const m=CARS[o.t],l=.34,c=o.c,n=m.len,shape=()=>{g.beginPath();m.b(g);g.closePath()};
 shape();g.fillStyle=A(c,l);g.fill();g.save();g.clip();
 if(m.two){rect(g,-90,-90,180,40,A('#e9dfca',l));g.beginPath();g.moveTo(-90,-48);g.lineTo(46,-48);g.quadraticCurveTo(68,-47,80,-26);g.lineTo(80,-60);g.lineTo(-90,-60);g.closePath();g.fillStyle=A('#e9dfca',l);g.fill();line(g,[[-90,-49],[46,-49],[62,-44],[79,-25]],A('#d9dae2',.3),1.6)}
 else rect(g,-90,-70,180,28,A(sh(c,.1),l));
 const q=g.createLinearGradient(0,-44,0,-10);q.addColorStop(0,'rgba(255,250,238,.42)');q.addColorStop(.2,'rgba(255,250,238,.06)');q.addColorStop(.5,'rgba(40,26,56,.04)');q.addColorStop(1,'rgba(40,26,56,.58)');rect(g,-90,-44,180,36,q);
 shadeH(g,-n-2,-90,16,90,.32);shadeH(g,n-16,-90,18,90,0,.24);
 /* wheel arches */
 for(const w of m.w){ell(g,w,-13,17.6,17.4,A(sh(c,.16),l));ell(g,w,-12.5,15.6,15.6,'#25222f')}rect(g,-90,-12.5,180,8,'#3a3644');g.restore();
 /* glass, with the driver behind it */
 for(const f of m.g){g.beginPath();f(g);g.closePath();g.strokeStyle=A('#d6d7df',.35);g.lineWidth=2.4;g.stroke();g.fillStyle=A('#5d6b80',.4);g.fill()}
 g.save();g.beginPath();for(const f of m.g){f(g);g.closePath()}g.clip();const by=m.two?-53:-42.5,dx=m.two?33:5;ell(g,dx,by-8,4.6,5.4,A('#a9765c',.35));g.beginPath();g.arc(dx-.6,by-9.6,5,Math.PI*.9,TAU);g.fillStyle=A('#4a3a40',.3);g.fill();round(g,dx-8,by-3,15,9,4,A('#5a5468',.3));rect(g,dx-13,by-9,4,12,A('#4a4454',.3));line(g,[[dx+9,by-2],[dx+12,by-6]],A('#2b2833',.3),1.4);
 g.globalAlpha=.3;for(const a of[-60,-26,8])poly(g,[[a,by+4],[a+18,by-34],[a+27,by-34],[a+9,by+4]],A('#dfe8f2',.4));g.globalAlpha=1;g.restore();
 /* seams, trim, lamps, bumpers */
 shape();g.strokeStyle='rgba(50,36,54,.6)';g.lineWidth=1.1;g.stroke();for(const x of m.door){g.beginPath();g.moveTo(x,by+1);g.quadraticCurveTo(x+1.5,-28,x-1,-15);g.strokeStyle='rgba(45,30,50,.5)';g.lineWidth=.9;g.stroke()}for(const x of m.door.slice(1))round(g,x-11,m.two?-44:-36.4,6,1.7,.8,A('#e6e6ec',.4));
 if(!m.two)line(g,[[-n+4,-31],[n-8,-30]],A('#e2e2e8',.35),1.3);line(g,[[-n+18,-13],[n-18,-13]],A(sh(c,-.4),l),1.6);
 round(g,-n-2,-19,13,4.6,2.2,A('#d5d6de',.4));round(g,n-11,-19,13,4.6,2.2,A('#d5d6de',.4));line(g,[[-n-1,-15.4],[-n+10,-15.4]],'rgba(40,30,50,.4)',1);line(g,[[n-10,-15.4],[n+1,-15.4]],'rgba(40,30,50,.4)',1);
 ell(g,n-4.6,-28.6,4.2,5.2,A('#d5d6de',.4));ell(g,n-3.8,-28.6,2.8,4,'#fff3cf');round(g,-n+.4,-32,4,8.5,1.8,'#a8443c');ell(g,n-10,-23.4,1.8,1.2,'#d98f4a');
 const mx=m.two?56:20;line(g,[[mx-1,by+1],[mx+1,by-4]],A('#b9bac4',.4),1.1);ell(g,mx+1.4,by-5,2.4,2.8,A('#d5d6de',.4));
 /* snow on the roof and bonnet, sometimes a load */
 const[a,b,y]=m.roof;g.beginPath();g.moveTo(a-3,y+2.4);g.quadraticCurveTo(a,y-4.6,a+12,y-4.4);g.lineTo(b-10,y-4.2);g.quadraticCurveTo(b+1,y-4,b+3,y+2.6);for(let i=0;i<5;i++){const u=(b-a)/5;g.quadraticCurveTo(b-u*(i+.5),y+(i%2?.4:3),b-u*(i+1),y+1)}g.closePath();g.fillStyle=A(SNOW,.26);g.fill();if(!m.two)ell(g,n*.62,-40,13,1.6,A(SNOW,.26));
 if(o.load=='tree'&&!m.two){const y0=y-6.5;for(let i=0;i<46;i++){const t=i/46,X=a-12+t*(b-a+30),h=8*(1-t)+2;line(g,[[X,y0+rr(-1,1)],[X-rr(4,10),y0+rr(-1,1)*h]],A(pick(GREEN),l),1.9)}rect(g,b+14,y0-1.4,8,2.8,A('#7a5a48',l));for(const X of[a+10,b-8])line(g,[[X,y0-7],[X,y+1]],A('#d9c49a',l),1.1)}
 else if(o.load=='gift'){for(const[X,w,h,q]of[[a+8,20,13,'#5a7a68'],[a+29,15,9,'#a5524a']]){round(g,X,y-2-h,w,h,1.4,A(q,l));rect(g,X+w/2-1.4,y-2-h,2.8,h,A('#e0bd72',l));ell(g,X+w/2-2.6,y-3-h,2.8,1.8,A('#e0bd72',l));ell(g,X+w/2+2.6,y-3-h,2.8,1.8,A('#e0bd72',l))}line(g,[[a+4,y-1.6],[a+48,y-1.6]],A('#5a5662',l),1.4)}}
function car(o){const{x,d,y}=o,m=CARS[o.t],n=m.len;g.save();g.translate(x,y);g.scale(d,1);g.globalAlpha=.4;ell(g,0,1,n+3,5.5,'#1d1d42');g.globalAlpha=1;o.sp||=sprite(200,120,100,112,()=>carBody(o));const j=o.cv>5?Math.sin(T*9+x*.05)*.35:0;g.translate(0,j);stamp(o.sp);g.translate(0,-j);for(const w of m.w)wheel(w,12.4,o.x*o.d/12.4,.3);
 if(o.br){g.globalAlpha=.9;round(g,-n+.4,-32,4,8.5,1.8,'#f0604c');g.globalAlpha=1}
 for(let i=0;i<3;i++){const z=(T*.7+i/3+x*.001)%1;g.globalAlpha=.2*(1-z);ell(g,-n-3-z*16,-10-z*7,2+z*6,2+z*5,A('#e6e4ee',.2))}g.globalAlpha=1;g.restore();
 if(pal.lamp>.1){const X=x+d*(n-2);glow(X,y-28,52,.62);halo(X,y-28,24,.45);beam([[X,y-30],[X+d*170,y-8],[X+d*170,y+8],[X,y-24]],'#ffd58a',.13*pal.lamp)}}
/* ---------- cable car, funicular, cats and street dogs ---------- */
const CAB=t=>[1190-1260*t,322-236*t+Math.sin(t*Math.PI)*46-70*t*t];
const cabs=[0,.25,.5,.75,.12,.62].map((t,i)=>({t,d:i%2?1:-1,c:i%3}));
function cabin(c){line(g,[[0,0],[0,13]],A('#4a4658'),2);round(g,-15,12,30,27,[9,9,6,6],A(['#b04a40','#d9d5cf','#c98f3a'][c],.1));round(g,-12.4,16,24.8,12.5,4,mix(A('#6d7f9b'),'#ffd98a',cl(pal.lamp)*.85));rect(g,-.8,16,1.6,12.5,A('#4a4658'));for(const q of[-6,6]){ell(g,q,24,2.4,2.8,'#5a3a40');rect(g,q-3,26,6,3,A('#5a4a58'))}round(g,-14,10,28,4,2,A(SNOW))}
function cableCar(dt,sheet){if(!sheet)ropes();
 for(const o of cabs){o.t+=o.d*dt*.0125;if(o.t>1.02)o.d=-1;if(o.t<.015&&o.d<0)o.d=1;const[x,y]=CAB(o.t),[x1]=CAB(o.t+.01),k=.42+o.t*.75,Y=y+(o.d>0?5+o.t*14:0);if(!isFinite(x1))continue;g.save();g.translate(x,Y);g.rotate(Math.sin(T*.7+o.t*30)*.03*(1+wind));g.scale(k,k);if(sheet)GP.place(sheet,o.c,[[-18,-2],[18,-2],[18,42],[-18,42]]);else cabin(o.c);g.restore();if(pal.lamp>.2)glow(x,Y+22*k,26*k,.4)}}
function ropes(){for(const k of[0,1]){g.beginPath();for(let i=0;i<=40;i++){const[x,y]=CAB(i/40);i?g.lineTo(x,y+k*(5+i*.35)):g.moveTo(x,y+k*5)}g.strokeStyle=A('#4a4658');g.globalAlpha=.75;g.lineWidth=1.1;g.stroke();g.globalAlpha=1}}
function funicular(){for(const k of[0,.5]){const u=((T*.012+k)%1),t=u<.5?u*2:2-u*2,x=FUN[0][0]+(FUN[1][0]-FUN[0][0])*t,y=FUN[0][1]+(FUN[1][1]-FUN[0][1])*t;g.save();g.translate(x+(k?3:-3),y-3);g.rotate(-1.09);round(g,-7,-4,14,7,1.6,A('#a84b40'));rect(g,-5,-2.6,10,2.8,mix(A('#6d7f9b'),'#ffd98a',cl(pal.lamp)));g.restore()}
 if(pal.lamp>.1){for(const[a,p]of[[1,0],[.72,1.5],[.5,3],[.25,4.2]]){const b=.4+.6*Math.max(0,Math.sin(T*1.6+p));g.globalAlpha=pal.lamp*b;ell(g,TV[0],TV[1]-158*a,1.9,1.9,'#ff7a5c');g.globalAlpha=1;glow(TV[0],TV[1]-158*a,15,.5*b)}for(let i=0;i<7;i++){g.globalAlpha=pal.lamp*.9;rect(g,1493+i*10,248,4,15,'#ffd98a')}g.globalAlpha=1;glow(1526,254,60,.4)}}
/* cats doze on the balcony rails */
const CATS=[[206,-1,'#8a5f4a',0],[610,1,'#4a4048',1],[1310,-1,'#c7a076',2],[1712,1,'#5f5a66',3],[1900,-1,'#a8683f',4]].map(([x,d,c,p])=>({x,d,c,p,y:[662,753,753,656,753][p]}));
function sitCat(o){const z=Math.sin(T*.13+o.p*2)>.55,c=A(o.c,.2);g.save();g.translate(o.x,o.y);g.scale(o.d,1);if(z){round(g,-9,-6,18,7,3.5,c);ell(g,8,-6,4.2,3.8,c);poly(g,[[5.4,-8],[6,-12],[8.6,-9]],c);poly(g,[[8.4,-9],[11,-12],[11.4,-7.6]],c)}else{ell(g,0,-5,5.6,6.6,c);ell(g,2+Math.sin(T*.5+o.p),-13.4,4.2,3.8,c);poly(g,[[-1.2,-15],[-.4,-20],[2,-16.4]],c);poly(g,[[2.6,-16.4],[5,-20],[5.8,-14.8]],c)}g.beginPath();g.moveTo(-5,-1);g.quadraticCurveTo(-9,4,-6+Math.sin(T*1.5+o.p)*3,11);g.strokeStyle=c;g.lineWidth=2.4;g.stroke();g.restore()}
/* big easy-going street dogs: mostly asleep, sometimes off for a stroll */
const DOGS=[[700,1070,'#b98a58'],[1450,1066,'#4a4048'],[250,912,'#e6dac8'],[1290,913,'#8a6448']].map(([x,y,c],i)=>({x,y,c,m:i%2?'lie':'sleep',t:ur(6,30),d:i%2?1:-1,g:0,v:0,tx:x}));
function dogStep(o,dt){o.t-=dt;if(o.m=='walk'){const dx=o.tx-o.x,k=kOf(o.y);o.v+=cl(34*k-o.v,-60*dt,40*dt);o.d=dx>0?1:-1;o.x+=o.d*o.v*dt;o.g+=o.v*dt/(k*5);if(Math.abs(dx)<4){o.m=up(['sit','lie','sniff']);o.t=ur(5,18);o.v=0}}else if(o.t<0){const r=Math.random();if(o.m=='sleep'||o.m=='lie')o.m=r<.55?'sit':'sleep';else if(r<.5){o.m='walk';o.tx=cl(o.x+up([-1,1])*ur(120,420),70,W-70);if(o.y<1000&&o.tx>780&&o.tx<1140)o.tx=o.x<960?ur(200,740):ur(1180,1700)}else o.m=up(['lie','sleep']);o.t=o.m=='sleep'?ur(25,70):ur(6,20)}}
function drawDog(o){const k=kOf(o.y)*1.12,c=A(o.c,.3),dk=A(sh(o.c,-.3),.3),lt=A(sh(o.c,.25),.3);g.save();g.translate(o.x+shift(o.y),sink(o.y));g.scale(k*o.d,k);g.globalAlpha=.25;ell(g,0,1,24,4,'#262650');g.globalAlpha=1;const br=Math.sin(T*1.6+o.x)*.7;
 if(o.m=='sleep'){ell(g,0,-8-br*.5,20,9+br*.5,c);ell(g,-5,-10,12,6,lt);ell(g,14,-6,8,6,c);round(g,16,-6,10,5,2.5,c);poly(g,[[10,-10],[8,-4],[14,-7]],dk);line(g,[[-17,-5],[-10,-1],[6,-1.6]],dk,4)}
 else if(o.m=='lie'){round(g,-20,-14-br*.4,36,14,7,c);line(g,[[12,-4],[26,-2]],c,5);line(g,[[8,-2],[22,-.6]],dk,4);line(g,[[12,-12],[19,-20]],c,9);ell(g,21,-23,7,6,c);round(g,23,-23,11,5,2.5,c);ell(g,34,-21.6,1.5,1.3,'#2b2033');poly(g,[[17,-28],[14,-20],[21,-24]],dk);line(g,[[-18,-6],[-28,-2+Math.sin(T*2)*1.4]],c,3.6)}
 else if(o.m=='sit'){g.beginPath();g.moveTo(-14,0);g.quadraticCurveTo(-16,-16,-2,-24);g.lineTo(9,-26);g.lineTo(11,0);g.closePath();g.fillStyle=c;g.fill();line(g,[[8,-16],[10,-1]],lt,4.6);ell(g,-7,-6,8,6.6,dk);ell(g,9,-32,7,6.4,c);round(g,11,-32,10.6,5,2.5,c);ell(g,21.6,-30.6,1.5,1.3,'#2b2033');poly(g,[[5,-37],[2,-28],[9,-33]],dk);line(g,[[-13,-3],[-22,-3-Math.abs(Math.sin(T*3))*5]],c,3.6)}
 else{const w=Math.sin(o.g)*5*cl(o.v/12),sn=o.m=='sniff'?12:0;for(const[q,z]of[[-13,1],[-9,-1],[9,-1],[13,1]])line(g,[[q,-15],[q+w*z*.5,-8],[q+w*z,-1]],z>0?c:dk,4.4);round(g,-18,-25,35,13,6.5,c);ell(g,-4,-22,12,4,lt);line(g,[[14,-21],[20,-28+sn]],c,8);ell(g,22,-30+sn,6.6,6,c);round(g,24,-30+sn,10.6,5,2.5,c);ell(g,34.6,-28.6+sn,1.5,1.3,'#2b2033');poly(g,[[18,-35+sn],[16,-26+sn],[22,-31+sn]],dk);line(g,[[-17,-22],[-25,-27],[-27,-33+Math.sin(T*5)*3]],c,3.6)}
 /* the tag that shows a dog is vaccinated */ell(g,o.m=='sleep'?10:o.m=='lie'?16:o.m=='sit'?4:18,o.m=='sleep'?-7:o.m=='lie'?-24:o.m=='sit'?-33:-31+(o.m=='sniff'?12:0),1.6,1.6,'#f0c33a');g.restore()}
/* now and then birds cross the valley */
function flock(dt){if(sleigh){sleigh.x+=dt*46;const c=mix(pal.sky[0],'#1b1c34',.62);for(let i=0;i<9;i++){const k=(i+1)>>1,x=sleigh.x-k*19,y=SKY().y(sleigh.y)+(i%2?1:-1)*k*8+Math.sin(T*.9+i)*3,f=Math.sin(T*7+i*1.7)*4.4;line(g,[[x-7,y-f],[x-2,y-1],[x,y],[x+2,y-1],[x+7,y-f]],c,1.7)}if(sleigh.x>W+190)sleigh=null}else if((sleighAt-=dt)<0){sleigh={x:-30,y:ur(90,230)};sleighAt=ur(60,150)}}

function drawCat(){const y=548-13,x=cat.x,mv=cat.sit<=0;g.save();g.translate(x,y+4);g.scale(cat.d,1);const c=A('#3b3048');if(mv){const s=Math.sin(T*8)*4;round(g,-14,-13,26,9,4.5,c);for(const q of[-11,-7,6,10])line(g,[[q,-6],[q+(q%2?s:-s)*.6,3]],c,2.6);ell(g,15,-15,6,5.4,c);poly(g,[[11,-18],[12,-24],[15,-19]],c);poly(g,[[15,-19],[19,-24],[20,-17]],c);g.beginPath();g.moveTo(-13,-10);g.quadraticCurveTo(-24,-14,-22+s*.3,-25);g.strokeStyle=c;g.lineWidth=3;g.stroke()}
 else{ell(g,0,-5,8,9,c);ell(g,3,-17,6,5.4,c);poly(g,[[-2,-20],[0,-27],[3,-21]],c);poly(g,[[4,-21],[8,-27],[9,-19]],c);ell(g,5,-17.4,1,1.3,'#ffd884');g.beginPath();g.moveTo(-6,1);g.quadraticCurveTo(-18,3,-19,-6+Math.sin(T*1.7)*5);g.strokeStyle=c;g.lineWidth=3;g.stroke()}g.restore()}

const flakes=[...Array(1500)].map((_,i)=>({x:Math.random()*W,y:Math.random()*H,z:i%10<6?0:i%10<9?1:2,p:Math.random()*TAU,r:Math.random()}));
const stars=[...Array(170)].map(()=>[ur(0,W),ur(0,330),ur(.5,1.7),ur(0,TAU)]);
const clouds=[...Array(9)].map((_,i)=>({i:i%3,x:(i+ur(0,.8))/9*(W+700)-350,y:i%2?ur(150,262):ur(50,150),s:i%2?ur(.6,.95):ur(1,1.6),v:i%2?ur(5,8):ur(9,14),p:ur(0,TAU)}));
const snowfall=(z,dt)=>{const base=+set.snow;if(!base)return;const Z=(H+TOP+BOT)/H,n=Math.min(2.6,base*.8+squall*2),sz=[2.5,4.4,10][z],v=[36,68,130][z]*(1+squall*.45),al=[.75,.9,.5][z];for(let i=0;i<flakes.length;i++){const f=flakes[i];if(f.z!=z)continue;const a=cl(n*10-i%26);f.y+=dt*v*(.8+f.r*.5)/Z;f.x+=dt*(wind*(14+z*16)*(1+squall*1.6)+Math.sin(T*.9+f.p)*10);if(f.y>H+10){f.y=-10;f.x=Math.random()*W}f.x=(f.x+W+40)%(W+40);let x=f.x-20;if(x<CX-HALF-12)x+=W+40;if(a<=0||Math.abs(x-CX)>HALF+12)continue;const r=sz*(.6+f.r*.8);img(flakeS,x-r,f.y*Z-TOP-r,2*r,2*r,al*a)}g.globalAlpha=1};
const haze=a=>{if(squall<.02)return;if(GP)return GP.fill(CX-HALF,-TOP,2*HALF,H+TOP+BOT,mix(pal.fog,'#ffffff',.4),a*squall);g.globalAlpha=a*squall;rect(g,CX-HALF,-TOP,2*HALF,H+TOP+BOT,mix(pal.fog,'#ffffff',.4));g.globalAlpha=1};

const bloom=mkc(510,270),bx=bloom.getContext('2d'),bl2=mkc(102,54),b2=bl2.getContext('2d'),bloom2=mkc(510,270),bmC=bloom2.getContext('2d');
let fr=0,hov=-1,bulbL=0;
/* rows of a layer that are empty, or always hidden by nearer layers, are skipped */
const put=(l,im)=>{if(GP)return;const t=at2(l),[y0,y1]=rows(l),a=Math.floor(y0*S),b=Math.min(im.height,Math.ceil(Math.min(y1,(H+BOT-t.y)/t.a+2)*S));if(b>a)g.drawImage(im,0,a,im.width,b-a,t.x-M*t.a,t.y+a/im.height*H*t.a,(W+2*M)*t.a,(b-a)/im.height*H*t.a)};
let skyEnd=SKH;
function hidden(){const cov=new Uint8Array(137700);const span=al=>{let a=270,b=-1;for(let y=0;y<270;y++)for(let x=0;x<510;x++){const i=y*510+x;if(al&&al[i]<2)continue;let c=1;for(let d=-6;d<7&&c;d++){const X=x+d;if(X<0||X>509)continue;c=cov[i+d]}if(!c){a=Math.min(a,y);b=y;break}}return[Math.max(0,a*4-8),Math.min(H,b*4+12)]};
 for(let i=LY.length-1;i>=0;i--){const l=LY[i];if(l.o.dy)continue;[l.y0,l.y1]=span(l.al);for(let j=0;j<cov.length;j++)if(l.al[j]>253)cov[j]=1}skyEnd=Math.min(SKH,span(null)[1])}
let winAt=1;
function wins(l,dt){for(const w of l.wins){w.next-=dt;if(w.next<0){w.on=Math.random()<pal.on;w.next=ur(25,170)}const t=w.on?1:0,cv=w.want||0;let dirty=0;if(Math.abs(w.lv-t)>.005){w.lv+=cl(t-w.lv,-dt*.9,dt*.9);dirty=1}if(Math.abs((w.shut||0)-cv)>.005){w.shut=(w.shut||0)+cl(cv-(w.shut||0),-dt*.45,dt*.45);dirty=1}if(w.ev){w.ev.t+=dt;if(w.ev.t>w.ev.dur){w.ev=null;dirty=1}else if(fr%2==0)dirty=1}if(dirty){litWin(l.l,w);l.dirty.add(w)}}}
/* every few seconds something starts in one of the nearer windows */
function indoor(dt){if((winAt-=dt)>0)return;winAt=ur(1.2,3.6);const all=[...front.wins,...front.wins,...mid.wins].filter(w=>w.s>.55&&!w.ev),lit=all.filter(w=>w.lv>.9&&(w.shut||0)<.05);if([...front.wins,...mid.wins].filter(w=>w.ev).length>8)return;
 const r=Math.random();if(r<.13){const w=up(all);w.on=!w.on;w.next=ur(30,150);return}if(r<.24){const w=up(all.filter(w=>w.lv>.9));if(w)w.want=w.want?0:1;return}
 const w=lit.length&&(r<.93||pal.on<.2)&&Math.random()<Math.min(1,lit.length/6)?up(lit):up(all.filter(w=>w.lv<.01));if(!w)return;const k=w.lv>.9?up(['walk','walk','stand','stand','stand','dance','tv','tree','cat']):up(['stand','cat']);w.ev={k,t:0,dur:{walk:ur(4,7),stand:ur(10,24),dance:ur(12,24),tv:ur(25,60),tree:ur(40,90),cat:ur(18,50)}[k],d:up([-1,1]),o:ur(-.14,.14),c:up(COAT)}}
function smoke(l,dt){const t=tf(l.par);for(const s of smokes)if(s.li==l){for(let j=0;j<7;j++){const z=(T*.055+j/7+s.t)%1,r=(5+z*30)*s.s;img(puff,t.x+(s.x+(wind*46*z*z+Math.sin(z*7+s.t*9+T*.2)*7*z)*s.s-r)*t.a,t.y+(s.y-z*105*s.s-r)*t.a,2*r*t.a,2*r*t.a,Math.min(z*7,1)*(1-z)*.95)}}g.globalAlpha=1}

const paperP=g.createPattern(paper,'repeat'),impP=g.createPattern(impasto,'repeat');
/* ---------- graphics card ----------
   With WebGL2 the big pictures, the change of style, the flowing sky, snow, smoke and glow are drawn by the card.
   People, vehicles and friends are still drawn with 2D calls, each group on its own strip, and laid in between.
   Without a card (or with the GPU button off) GP is null and the same frame() draws everything in 2D. */
let GP=null;
const FORCE=/[?&]gpu=force/.test(location.search),rgbC={};
const rgb1=c=>rgbC[c]||(rgbC[c]=rgb(c).map(v=>v/255));
function makeGPU(){
 const el=document.createElement('canvas');el.id='glc';el.setAttribute('aria-hidden','true');el.style.pointerEvents='none';
 const G=el.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!FORCE});if(!G)return null;
 const info=G.getExtension('WEBGL_debug_renderer_info'),name=String(G.getParameter(info?info.UNMASKED_RENDERER_WEBGL:G.RENDERER));
 if((/swiftshader|llvmpipe|software|basic render/i.test(name)&&!FORCE)||G.getParameter(G.MAX_TEXTURE_SIZE)<4096){G.getExtension('WEBGL_lose_context')?.loseContext();return null}
 const prog=(v,f)=>{const p=G.createProgram();for(const[t,s]of[[G.VERTEX_SHADER,v],[G.FRAGMENT_SHADER,f]]){const o=G.createShader(t);G.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);G.compileShader(o);if(!G.getShaderParameter(o,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(o));G.attachShader(p,o)}G.linkProgram(p);if(!G.getProgramParameter(p,G.LINK_STATUS))throw Error(G.getProgramInfoLog(p));
  const u={};for(let i=0,n=G.getProgramParameter(p,G.ACTIVE_UNIFORMS);i<n;i++){const q=G.getActiveUniform(p,i).name;u[q]=G.getUniformLocation(p,q)}return{p,u}};
 const FULL='out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(v*2.-1.,0,1);}';
 const pSpr=prog(`layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 uv;layout(location=3)in vec4 c;uniform vec2 size;out vec2 v;out vec4 k;
  void main(){int i=gl_VertexID;vec2 p=i==0?a.xy:i==1?a.zw:i==2?b.zw:b.xy;v=mix(uv.xy,uv.zw,vec2(i&1,i>>1));k=c;gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0,1);}`,
  'uniform sampler2D t;uniform float soft;in vec2 v;in vec4 k;out vec4 o;void main(){o=texture(t,v)*k;if(soft>.5){vec2 c=clamp((.5-abs(v-.5))/fwidth(v)+.5,0.,1.);o*=c.x*c.y;}}');
 const pLay=prog('uniform vec4 r,q;uniform vec2 size;out vec2 v;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1),p=mix(r.xy,r.zw,c);v=mix(q.xy,q.zw,c);gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0,1);}',
  'uniform sampler2D A,B,L;uniform float m,lit,dark;in vec2 v;out vec4 o;void main(){vec4 a=texture(A,v),b=texture(B,v)*m,l=texture(L,v)*lit;a=b+a*(1.-b.a);if(dark>.5)a.rgb=vec3(0);o=l+a*(1.-l.a);}');
 const pStroke=prog(`layout(location=0)in vec4 a;layout(location=1)in vec2 e;layout(location=2)in vec4 c;uniform vec2 size;uniform float z;out vec3 q;out vec3 k;
  void main(){int i=gl_VertexID>>1;float s=float(gl_VertexID&1)*2.-1.,h=c.a*.5*z,g=h+1.,x=i==0?-1.:i==6?1.:0.,t=clamp(float(i-1)/4.,0.,1.);vec2 A=a.xy*z,C=a.zw*z,E=e*z,p=mix(mix(A,C,t),mix(C,E,t),t),d=mix(C-A,E-C,t);d/=max(length(d),1e-4);
  p+=d*x*g+vec2(-d.y,d.x)*s*g;q=vec3(x*g,s*g,h);k=c.rgb;gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0,1);if(c.a<=0.)gl_Position=vec4(2,2,2,1);}`,
  'in vec3 q;in vec3 k;out vec4 o;void main(){float a=clamp(q.z-length(q.xy)+.5,0.,1.);o=vec4(k*a,a);}');
 const pDown=prog(FULL,'uniform sampler2D t;uniform vec2 s;in vec2 v;out vec4 o;void main(){o=vec4(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)o+=texture(t,v+vec2(x,y)*s*1.6);o/=9.;}');
 const pBloom=prog('uniform vec4 r;uniform vec2 size;out vec2 v;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1),p=mix(r.xy,r.zw,c);v=vec2(c.x,1.-c.y);gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0,1);}',
  `uniform sampler2D near,far;uniform float a;in vec2 v;out vec4 o;const vec2 n=vec2(102,54);
  vec4 cub(vec2 u){u=u*n-.5;vec2 f=fract(u);u-=f;vec2 f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=(u-.5+w1/g0)/n,h1=(u+1.5+w3/g1)/n;
   return(texture(far,h0)*g0.x+texture(far,vec2(h1.x,h0.y))*g1.x)*g0.y+(texture(far,vec2(h0.x,h1.y))*g0.x+texture(far,h1)*g1.x)*g1.y;}
  void main(){o=vec4((cub(v).rgb*.24+texture(near,v).rgb*.05)*a,0);}`);
 const pEnd=prog(FULL,`uniform sampler2D t,paper,paint,old;uniform float m,fade,d;uniform vec2 size;in vec2 v;out vec4 o;
  void main(){vec3 c=texture(t,v).rgb;if(fade>0.)c=mix(c,texture(old,v).rgb,fade);vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/d/512.;vec4 q=texture(paper,p)*(1.-m*.7);c=c*(1.-q.a)+c*q.rgb;
  vec3 s=texture(paint,p).rgb,h=mix(2.*c*s,1.-2.*(1.-c)*(1.-s),step(.5,c));o=vec4(mix(c,h,m*.42),1);}`);
 G.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);G.pixelStorei(G.UNPACK_COLORSPACE_CONVERSION_WEBGL,G.NONE);
 const par=(f,w)=>{G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,f);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,w);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,w)};
 const blank=(w,h)=>{const t=G.createTexture();G.bindTexture(G.TEXTURE_2D,t);G.texStorage2D(G.TEXTURE_2D,1,G.RGBA8,w,h);par(G.LINEAR,G.CLAMP_TO_EDGE);return t};
 const target=(o,w,h)=>{if(o&&o.w==w&&o.h==h)return o;if(o){G.deleteTexture(o.t);G.deleteFramebuffer(o.f)}const t=blank(w,h),f=G.createFramebuffer();G.bindFramebuffer(G.FRAMEBUFFER,f);G.framebufferTexture2D(G.FRAMEBUFFER,G.COLOR_ATTACHMENT0,G.TEXTURE_2D,t,0);return{t,f,w,h}};
 /* small pictures: uploaded once, with mipmaps because they are drawn at many sizes */
 const pics=new Map(),pic=(im,rep)=>{let t=pics.get(im);if(!t){t=G.createTexture();G.bindTexture(G.TEXTURE_2D,t);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,im);G.generateMipmap(G.TEXTURE_2D);par(rep?G.LINEAR:G.LINEAR_MIPMAP_LINEAR,rep?G.REPEAT:G.CLAMP_TO_EDGE);pics.set(im,t)}return t};
 const white=mkc(4,4);rect(white.getContext('2d'),0,0,4,4,'#fff');const disc=mkc(64,64);ell(disc.getContext('2d'),32,32,31,31,'#fff');
 const vS=G.createVertexArray(),bS=G.createBuffer(),vK=G.createVertexArray(),bK=G.createBuffer(),v0=G.createVertexArray();
 const attrs=(v,b,list,st)=>{G.bindVertexArray(v);G.bindBuffer(G.ARRAY_BUFFER,b);let o=0;list.forEach((n,i)=>{G.enableVertexAttribArray(i);G.vertexAttribPointer(i,n,G.FLOAT,false,st*4,o*4);G.vertexAttribDivisor(i,1);o+=n})};attrs(vK,bK,[4,2,4],10);
 let data=new Float32Array(16*3000),n=0,cmds=[],main=null,old=null,sky=null,bl=null,bs=null;
 const bind=(u,t)=>{G.activeTexture(G.TEXTURE0+u);G.bindTexture(G.TEXTURE_2D,t)},into=(o,w,h)=>{G.bindFramebuffer(G.FRAMEBUFFER,o?o.f:null);G.viewport(0,0,o?o.w:w,o?o.h:h)};
 const over=()=>G.blendFunc(G.ONE,G.ONE_MINUS_SRC_ALPHA),BL=[over,()=>G.blendFunc(G.ONE,G.ONE),()=>G.blendFunc(G.DST_COLOR,G.ONE_MINUS_SRC_ALPHA)];
 /* 2D strips for the vector drawing; g points at one of them, or at a dummy that only keeps the transform */
 const dc=mkc(1,1),dummy=dc.getContext('2d'),strips={};let cur={x:0,y:0,q:1,a:1};
 const base=(c,s)=>c.setTransform(view.k*s.q,0,0,view.k*s.q,(view.ox-s.x)*s.q,(view.oy-s.y)*s.q);
 /* corners in canvas pixels, mode: 0 over, 1 add, 2 multiply */
 const quad=(tex,mode,p,u0,v0,u1,v1,r,g0,b,a)=>{const c=cmds[cmds.length-1];if(c&&c.tex==tex&&c.mode==mode)c.n++;else cmds.push({tex,mode,s:n,n:1});if((n+1)*16>data.length){const o=data;data=new Float32Array(o.length*2);data.set(o)}const i=n++*16;for(let j=0;j<8;j++)data[i+j]=p[j];data[i+8]=u0;data[i+9]=v0;data[i+10]=u1;data[i+11]=v1;data[i+12]=r*a;data[i+13]=g0*a;data[i+14]=b*a;data[i+15]=a};
 const P8=new Float32Array(8),box=(x0,y0,x1,y1)=>{P8[0]=P8[6]=x0*view.k+view.ox;P8[1]=P8[3]=y0*view.k+view.oy;P8[2]=P8[4]=x1*view.k+view.ox;P8[5]=P8[7]=y1*view.k+view.oy;return P8};
 const map=(pts)=>{const m=g.getTransform();for(let j=0;j<4;j++){const[x,y]=pts[j];P8[j*2]=(m.a*x+m.c*y+m.e)/cur.q*cur.a+cur.x;P8[j*2+1]=(m.b*x+m.d*y+m.f)/cur.q*cur.a+cur.y}return P8};
 const layTex=(l,k,im)=>{const w=im.width,h=im.height;if(!l.gt||l.gt.w!=w||l.gt.h!=h){if(l.gt)for(const q of['a','b','l'])G.deleteTexture(l.gt[q]);l.gt={w,h,a:blank(w,h),b:blank(w,h),l:blank(w,h),hasB:false}}G.bindTexture(G.TEXTURE_2D,l.gt[k]);G.texSubImage2D(G.TEXTURE_2D,0,0,0,G.RGBA,G.UNSIGNED_BYTE,im)};
 function syncLayer(l){G.activeTexture(G.TEXTURE0);if(l.newA){layTex(l,'a',l.a);l.newA=false;l.gt.hasB=false}
  if(l.newB){layTex(l,'b',l.b);l.newB=false;l.gt.hasB=true;l.a.width=l.b.width=1;l.a=l.b=null}
  if(l.litAll){layTex(l,'l',l.lit);l.litAll=false;l.dirty.clear()}
  else if(l.dirty.size){G.bindTexture(G.TEXTURE_2D,l.gt.l);for(const w of l.dirty){const x=Math.max(0,Math.floor((w.x+M-2)*S)),y=Math.max(0,Math.floor((w.y-2)*S)),W0=Math.min(l.gt.w-x,Math.ceil((w.w+5)*S)),H0=Math.min(l.gt.h-y,Math.ceil((w.h+5)*S));if(W0>0&&H0>0)G.texSubImage2D(G.TEXTURE_2D,0,x,y,G.RGBA,G.UNSIGNED_BYTE,l.l.getImageData(x,y,W0,H0))}l.dirty.clear()}}
 const drawLayer=(l,r,q,w,h,lit,dark)=>{const u=pLay.u;G.uniform4f(u.r,...r);G.uniform4f(u.q,...q);G.uniform2f(u.size,w,h);G.uniform1f(u.m,l.gt.hasB?mood:0);G.uniform1f(u.lit,lit);G.uniform1f(u.dark,dark);bind(0,l.gt.a);bind(1,l.gt.b);bind(2,l.gt.l);G.drawArrays(G.TRIANGLE_STRIP,0,4)};
 const useLay=()=>{G.useProgram(pLay.p);G.bindVertexArray(v0);G.uniform1i(pLay.u.A,0);G.uniform1i(pLay.u.B,1);G.uniform1i(pLay.u.L,2)};
 const skyData=new Float32Array(5200*10);
 /* strips live in ordinary memory (willReadFrequently): handing card-backed 2D canvases to WebGL every frame relies on the
    browser sharing textures between two engines. Whatever is drawn into them must be in ordinary memory too. */
 const strip=(name,x,y,w,h,q)=>{let s=strips[name];if(!s||s.x!=x||s.y!=y||s.w!=w||s.h!=h||s.q!=q){if(s)G.deleteTexture(s.t);const W0=Math.ceil(w*q),H0=Math.ceil(h*q),cn=mkc(W0,H0);s=strips[name]={x,y,w,h,q,cn,c:cn.getContext('2d',{willReadFrequently:true}),t:blank(W0,H0)}}
  const c=s.c;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,s.cn.width,s.cn.height);s.used=true;return s};
 const me={el,name,
  size(w,h){el.width=w;el.height=h;main=target(main,w,h);old=target(old,w,h)},
  /* Start a strip that covers the given part of the world; pen() without a name ends it. p is its parallax: the strip is
     drawn as if the scene stood still and the card shifts it, so it moves exactly like the layers. 2D drawing on a card may
     round edges, and slow things would twitch against the walls. q draws finer than the screen, for small slow details. */
  pen(name,x0,y0,x1,y1,p=0,q=1){SH=SV=0;if(!name){g=dummy;cur={x:0,y:0,q:1,a:1};still=false;base(g,cur);return}
   /* only the part of the strip that can be on the screen, in steps of 64 pixels, so that panning does not make a new one every frame */
   const t=p?tf(p):{a:1,x:0,y:0},k=view.k,sx=t.x+drift*p,L=(CX-HALF-sx)/t.a-(p?24:0),R0=(CX+HALF-sx)/t.a+(p?24:0),x=Math.floor((Math.max(x0,L)*k+view.ox)/64)*64,X=Math.ceil((Math.min(x1,R0)*k+view.ox)/64)*64,y=Math.floor(y0*k+view.oy),Y=Math.ceil(y1*k+view.oy),w=Math.max(1,X-x),h=Math.max(1,Y-y),s=strip(name,x,y,w,h,q);
   g=s.c;base(g,s);still=true;cur={x:s.x*t.a+t.x*k+view.ox*(1-t.a),y:s.y*t.a+t.y*k+view.oy*(1-t.a),q,a:t.a};const x2=cur.x+w*t.a,y2=cur.y+h*t.a;P8.set([cur.x,cur.y,x2,cur.y,x2,y2,cur.x,y2]);quad(s.t,0,P8,0,0,1,1,1,1,1,1)},
  /* a sheet of small pictures; tile() draws picture i, whose world corner is (x,y), and puts it in place */
  sheet(name,n,w,h,q){const s=strip(name,0,0,Math.ceil(w*view.k+2)*n,Math.ceil(h*view.k+2),q);s.n=n;s.tw=w;s.th=h;return s},
  tile(s,i,x,y,p,place=true){const tx=s.w/s.n*i+1,k=view.k;g=s.c;g.setTransform(k*s.q,0,0,k*s.q,(tx-x*k)*s.q,(1-y*k)*s.q);still=true;const t=p?tf(p):{a:1,x:0,y:0},a=t.a,X=(x*a+t.x)*k+view.ox,Y=(y*a+t.y)*k+view.oy;cur={x:X-tx*a,y:Y-a,q:s.q,a};const W0=s.tw*k,H0=s.th*k;if(place){P8.set([X,Y,X+W0*a,Y,X+W0*a,Y+H0*a,X,Y+H0*a]);quad(s.t,0,P8,tx/s.w,1/s.h,(tx+W0)/s.w,(1+H0)/s.h,1,1,1,1)}},
  /* lays picture i of a sheet along the current transform of g */
  place(s,i,pts){const tx=s.w/s.n*i+1,k=view.k;quad(s.t,0,map(pts),tx/s.w,1/s.h,(tx+s.tw*k)/s.w,(1+s.th*k)/s.h,1,1,1,1)},
  dropStrips(){for(const k in strips){G.deleteTexture(strips[k].t);delete strips[k]}},
  img(im,x,y,w,h,a){quad(pic(im),0,box(x,y,x+w,y+h),0,0,1,1,1,1,1,a)},
  fill(x,y,w,h,c,a){quad(pic(white),0,box(x,y,x+w,y+h),0,0,1,1,...rgb1(c),a)},
  /* multiplies a slowly moving rectangle by a colour; a pixel of margin lets the shader smooth its edges, or they would jump by whole pixels */
  tone(x,y,w,h,c,a){const e=1/view.k;quad(pic(white),2,map([[x-e,y-e],[x+w+e,y-e],[x+w+e,y+h+e],[x-e,y+h+e]]),-e/w,-e/h,1+e/w,1+e/h,...rgb1(c),a)},
  dot(x,y,a,b,c,al){quad(pic(disc),0,map([[x-a*1.033,y-b*1.033],[x+a*1.033,y-b*1.033],[x+a*1.033,y+b*1.033],[x-a*1.033,y+b*1.033]]),0,0,1,1,...rgb1(c),al)},
  glow(x,y,r,a){quad(pic(glowS),1,map([[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]]),0,0,1,1,1,1,1,cl(a))},
  ring(z,x,y,r,a,rot){const c=Math.cos(rot)*r,s=Math.sin(rot)*r;quad(pic(haloS[z]),0,map([[x-c+s,y-s-c],[x+c+s,y+s-c],[x+c-s,y+s+c],[x-c-s,y-s+c]]),0,0,1,1,1,1,1,cl(a))},
  /* a light beam: four faint copies, half a pixel apart, keep its edges smooth */
  beam(p,c,a){const k=rgb1(c);map(p);const o=P8.slice(),t=pic(white);for(const[x,y]of[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375]]){for(let j=0;j<8;j++)P8[j]=o[j]+(j&1?y:x);quad(t,1,P8,0,0,1,1,...k,a/4)}},
  oval(x,y,a,b,c,al){quad(pic(disc),1,map([[x-a,y-b],[x+a,y-b],[x+a,y+b],[x-a,y+b]]),0,0,1,1,...rgb1(c),al)},
  mirror(l,x,a,dy){const f=(1021-927)/(120*.95*114/120);quad({lit:l},1,box(x,1021+dy,x+W+2*M,927+dy),0,770/H,1,(770+120*f)/H,1,1,1,a)},
  layer(l,lit){cmds.push({l,lit})},
  sky(a,y1){cmds.push({sky:a,y1})},
  bloom(){cmds.push({bloom:1})},
  newSky(){if(sky){G.deleteTexture(sky.t);G.deleteFramebuffer(sky.f);sky=null}},
  strokes(){const z=Math.min(1,S*.8),w=Math.ceil(W*z),h=Math.ceil(SKH*z);G.disable(G.BLEND);
   if(!sky||sky.w!=w){sky=target(sky,w,h);const c=mkc(4,SKH),x=c.getContext('2d'),f=x.createLinearGradient(0,0,0,430);pal.vs.forEach((c,i)=>f.addColorStop(i/2,c));rect(x,0,0,4,SKH,f);const t=pic(c);into(sky);G.useProgram(pLay.p);useLay();G.uniform4f(pLay.u.r,0,0,w,h);G.uniform4f(pLay.u.q,0,0,1,1);G.uniform2f(pLay.u.size,w,h);G.uniform1f(pLay.u.m,0);G.uniform1f(pLay.u.lit,0);G.uniform1f(pLay.u.dark,0);bind(0,t);bind(1,t);bind(2,t);G.drawArrays(G.TRIANGLE_STRIP,0,4);G.deleteTexture(t);pics.delete(c)}
   let i=0;for(const s of strokes){const c=ramp1[s.k][s.j];skyData[i]=s.x-s.ax;skyData[i+1]=s.y-s.ay;skyData[i+2]=s.x;skyData[i+3]=s.y;skyData[i+4]=s.x+s.bx;skyData[i+5]=s.y+s.by;skyData[i+6]=c[0];skyData[i+7]=c[1];skyData[i+8]=c[2];skyData[i+9]=s.vis?(s.w?7.4:4.8):0;i+=10}
   into(sky);G.enable(G.BLEND);over();G.useProgram(pStroke.p);G.uniform2f(pStroke.u.size,w,h);G.uniform1f(pStroke.u.z,z);G.bindVertexArray(vK);G.bindBuffer(G.ARRAY_BUFFER,bK);G.bufferData(G.ARRAY_BUFFER,skyData,G.STREAM_DRAW);G.drawArraysInstanced(G.TRIANGLE_STRIP,0,14,strokes.length)},
  snap(){const o=main;G.bindFramebuffer(G.READ_FRAMEBUFFER,o.f);G.bindFramebuffer(G.DRAW_FRAMEBUFFER,old.f);G.blitFramebuffer(0,0,o.w,o.h,0,0,o.w,o.h,G.COLOR_BUFFER_BIT,G.NEAREST)},
  forget(im){const t=pics.get(im);if(t){G.deleteTexture(t);pics.delete(im)}},
  end(){const w=el.width,h=el.height;me.pen();for(const l of LY)syncLayer(l);G.activeTexture(G.TEXTURE0);
   for(const k in strips){const s=strips[k];if(s.used){G.bindTexture(G.TEXTURE_2D,s.t);G.texSubImage2D(G.TEXTURE_2D,0,0,0,G.RGBA,G.UNSIGNED_BYTE,s.cn);s.used=false}}
   G.enable(G.BLEND);over();
   if(fr%5==1||!bl){bl=target(bl,510,270);bs=target(bs,102,54);into(bl);G.clearColor(0,0,0,1);G.clear(G.COLOR_BUFFER_BIT);useLay();for(const l of LY)if(l.par>=.2){const r=small(l);drawLayer(l,[r[0],r[1],r[0]+r[2],r[1]+r[3]],[0,0,1,1],510,270,1,1)}
    into(bs);G.disable(G.BLEND);G.useProgram(pDown.p);G.uniform2f(pDown.u.s,1/510,1/270);bind(0,bl.t);G.drawArrays(G.TRIANGLE_STRIP,0,4);G.enable(G.BLEND)}
   G.bindBuffer(G.ARRAY_BUFFER,bS);G.bufferData(G.ARRAY_BUFFER,data.subarray(0,n*16),G.STREAM_DRAW);into(main);const k=view.k;let mode=-1;
   for(const c of cmds){if(c.l){if(mode!=0)BL[mode=0]();const l=c.l,t=at2(l),x=(t.x-M*t.a)*k+view.ox,[y0,y1]=rows(l);useLay();drawLayer(l,[x,(y0*t.a+t.y)*k+view.oy,x+(W+2*M)*t.a*k,(y1*t.a+t.y)*k+view.oy],[0,y0/H,1,y1/H],w,h,c.lit?1:0,0)}
    else if(c.bloom){BL[mode=1]();G.useProgram(pBloom.p);G.bindVertexArray(v0);const u=pBloom.u;G.uniform4f(u.r,-M*k+view.ox,-TOP*k+view.oy,(W+M)*k+view.ox,(H+BOT)*k+view.oy);G.uniform2f(u.size,w,h);G.uniform1f(u.a,pal.lamp);G.uniform1i(u.near,0);G.uniform1i(u.far,1);bind(0,bl.t);bind(1,bs.t);G.drawArrays(G.TRIANGLE_STRIP,0,4)}
    else if('sky'in c){if(!sky)continue;if(mode!=0)BL[mode=0]();useLay();const u=pLay.u;{const z=SKY();G.uniform4f(u.r,z.x(0)*k+view.ox,z.y(0)*k+view.oy,z.x(W)*k+view.ox,z.y(c.y1)*k+view.oy)};G.uniform4f(u.q,0,1,1,1-c.y1/SKH);G.uniform2f(u.size,w,h);G.uniform1f(u.m,c.sky);G.uniform1f(u.lit,0);G.uniform1f(u.dark,0);bind(0,none);bind(1,sky.t);bind(2,none);G.drawArrays(G.TRIANGLE_STRIP,0,4)}
    else{if(mode!=c.mode)BL[mode=c.mode]();G.useProgram(pSpr.p);G.uniform2f(pSpr.u.size,w,h);G.uniform1f(pSpr.u.soft,c.mode==2?1:0);bind(0,c.tex.lit?c.tex.lit.gt.l:c.tex);attrs(vS,bS,[4,4,4,4],16);[0,1,2,3].forEach(i=>G.vertexAttribPointer(i,4,G.FLOAT,false,64,c.s*64+i*16));G.drawArraysInstanced(G.TRIANGLE_STRIP,0,4,c.n)}}
   into(null,w,h);G.disable(G.BLEND);G.useProgram(pEnd.p);G.bindVertexArray(v0);const u=pEnd.u;G.uniform1i(u.t,0);G.uniform1i(u.paper,1);G.uniform1i(u.paint,2);G.uniform1i(u.old,3);G.uniform1f(u.m,mood);G.uniform1f(u.fade,cl(fade));G.uniform1f(u.d,view.d);G.uniform2f(u.size,w,h);
   const pa=pic(paper,1),im=pic(impasto,1);bind(0,main.t);bind(1,pa);bind(2,im);bind(3,old.t);G.drawArrays(G.TRIANGLE_STRIP,0,4);G.activeTexture(G.TEXTURE0);cmds=[];n=0},
  free(){el.remove();for(const l of LY)l.gt=null;G.getExtension('WEBGL_lose_context')?.loseContext()}};
 const none=blank(1,1);
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();if(GP==me){gpuOn(false);showG()}});
 return me}
function gpuOn(on){if(!on==!GP)return !!GP;if(!on){const o=GP;GP=null;g=CV;o.free();cv.style.opacity='';snap=mkc(1,1);fade=0;todo.length=0;skyC=null;job=null}
 else{try{GP=makeGPU()}catch(e){console.warn('GPU drawing is off:',e.message);GP=null}if(GP){cv.after(GP.el);cv.style.opacity=0;todo.length=0;fade=0;job=null;skyC=null}}
 for(const l of LY){l.a=l.b=l.img=null}size(1);return !!GP}
/* a layer with its lit windows on top */
const lay=(l,dt)=>{if(GP){wins(l,dt);return GP.layer(l,1)}show(l);wins(l,dt);put(l,l.lit)};
/* a layer in the little picture of the lights, which covers the whole visible height */
const small=l=>{const t=at2(l),u=510/(W+2*M),v=270/(H+TOP+BOT);return[(t.x-M*t.a+M)*u,(t.y+TOP)*v,510*t.a,H*t.a*v]};
let roomY=900;
const mirror=()=>{const t=tf(1);GP.mirror(front,-M+t.x+Math.sin(T*.7)*1.2,.11*pal.lamp,t.y)};
let flap=0;/* scarves: the phase is summed up, so a change of wind cannot make it jump */
function frame(dt){T+=dt;flap+=dt*(3+squall*4);fr++;styleStep(dt);life(dt);indoor(dt);wind=.75+Math.sin(T*.11)*.7+Math.sin(T*.37)*.35+squall*.9;drift=Math.sin(T*.045)*17;camStep(dt);
 if(GP)pen();else g.setTransform(view.k,0,0,view.k,view.ox,view.oy);
 const va=ss(.02,.9,mood),z=SKY(),sEnd=TOP||cy?SKH:skyEnd;if(GP){if(va<.999)GP.img(skyI,z.x(0),z.y(0),W*z.f,W*560/1020*z.f,1);if(va>0)GP.sky(va,sEnd)}else{if(va<.999){const q=Math.min(560,Math.ceil(sEnd/W*1020));g.drawImage(skyI,0,0,1020,q,z.x(0),z.y(0),W*z.f,q*W/1020*z.f)}if(va>0){const q=Math.min(skyV.height,Math.ceil(sEnd/SKH*skyV.height));g.globalAlpha=va;g.drawImage(skyV,0,0,skyV.width,q,z.x(0),z.y(0),W*z.f,q/skyV.height*SKH*z.f)}g.globalAlpha=1}
 if(pal.star>.02)for(const s of stars)dot(z.x(s[0]),z.y(s[1]),s[2]*(1+mood*.7),s[2]*(1+mood*.7),'#fff6dc',pal.star*(.55+.45*Math.sin(T*1.1+s[3]))*(1-s[1]/400));g.globalAlpha=1;if(pal.star>.3)for(let i=0;i<11;i++){const s=stars[i*7],k=ss(.2,.9,mood)*pal.star,X=z.x(s[0]),Y=z.y(s[1]*.8);halo(X,Y,30+s[2]*13,.9*pal.star,i%2?1:-1);dot(X,Y,3.8,3.8,'#ffec9c',k);g.globalAlpha=1}
 if(pal.star>.02){const mx=z.x(1050),my=z.y(128);glow(mx,my,170,.3);halo(mx,my,152*z.f,.95*cl(pal.star*1.6),.7);dot(mx,my,35,35,'#fbeed0',1);dot(mx-12,my-8,9,7,'#d9bf9c',.35);dot(mx+12,my+11,11,8,'#d9bf9c',.35);dot(mx+10,my-17,5,4,'#d9bf9c',.35);g.globalAlpha=1}
 if(sleigh)pen('birds',-M,-TOP,W+M,320);flock(dt);pen();
 for(const c of clouds){c.x+=dt*c.v*(.7+wind*.35+squall*.7);if(c.x>W+450){c.x=-450;c.y=ur(50,255)}const q=cloudI[c.i],w=420*c.s*1.3*(1+Math.sin(T*.05+c.p)*.07),h=w*.36*(1+Math.sin(T*.037+c.p*2)*.12);img(q,z.x(c.x)-w/2,z.y(c.y)-h/2,w,h,.8*(1-ss(.1,.85,mood)*.86))}g.globalAlpha=1;
 show(mount);pen('rail',1370,90,1700,480,mount.par,2);g.save();slide(mount.par);funicular();g.restore();pen();lay(hill,dt);let cabS=null;if(GP){pen('cable',-M,0,1230,380,hill.par);ropes();cabS=GP.sheet('cabins',3,36,44,2);for(let i=0;i<3;i++){GP.tile(cabS,i,-18,-2,0,false);cabin(i)}pen()}g.save();slide(hill.par);cableCar(dt,cabS);g.restore();
 smoke(cliff,dt);lay(cliff,dt);
 for(const l of[back,mid]){if(l==back)smoke(l,dt);lay(l,dt);if(l==mid)smoke(l,dt);if(l==back){haze(.26);snowfall(0,dt)}}haze(.1);
 smoke(front,dt);lay(front,dt);
 pen('cat',1170,495,1370,560,1,2);g.save();slide(1);
 /* cat strolls along the ridge above the toy shop */
 if(cat.sit>0)cat.sit-=dt;else{cat.x+=dt*20*cat.d;if(cat.x>1330||cat.x<1204||Math.random()<dt*.12){if(cat.x>1330)cat.d=-1;if(cat.x<1204)cat.d=1;cat.sit=ur(6,26)}}drawCat();
 if(GP){g.restore();const w=Math.max(...seats.map(z=>z.w))+8,h=Math.max(...seats.map(z=>z.h))+8,s=GP.sheet('rooms',F.length,w,h,2);for(let i=0;i<F.length;i++){GP.tile(s,i,seats[i].x-4,seats[i].y-4,1);friend(i)}pen();g.save();slide(1)}else for(let i=0;i<F.length;i++)friend(i);
 /* friends' rooms warm up with the rest of the painting */
 if(mood>.2&&GP)for(let i=0;i<F.length;i++){const z=seats[i];GP.tone(z.x,z.y,z.w,z.h,'#ffd05a',(mood-.2)*.52*cl(F[i].lv))}
 else if(mood>.2){g.globalCompositeOperation='multiply';for(let i=0;i<F.length;i++){const z=seats[i];g.globalAlpha=(mood-.2)*.52*cl(F[i].lv);rect(g,z.x,z.y,z.w,z.h,'#ffd05a')}g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 if(GP){g.restore();pen();g.save();slide(1);for(const p of people)if(p.y<916&&p.al>.02&&p.q[0]?.a=='in')glow(p.x,862,46,.35*Math.min(p.al,1-p.al)*2);g.restore();mirror();pen('square',-M,560,W+M,1010,1);g.save();slide(1)}
 for(const o of CATS)sitCat(o);
 /* light strings over the square */
 for(const[a,b,c,d,s]of[[806,628,1114,632,40],[806,728,1114,722,26]]){g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+c)/2,(b+d)/2+s*2,c,d);g.strokeStyle=A('#3b3553');g.lineWidth=1.6;g.stroke();for(let i=1;i<15;i++){const t=i/15,x=a+(c-a)*t,y=(1-t)**2*b+2*t*(1-t)*((b+d)/2+s*2)+t*t*d+5+Math.sin(T*1.2+i)*.8;ell(g,x,y,3.4,4,'#ffe2a0');glow(x,y,19,.55)}}
 g.restore();
 /* wet road mirrors the lit shop windows */
 if(!GP){{const t=tf(1);g.save();g.translate(t.x,t.y);g.beginPath();g.rect(-M,927,W+2*M,94);g.clip();g.globalCompositeOperation='lighter';g.globalAlpha=.11*pal.lamp;g.translate(0,927+37);g.scale(1,-.95);g.drawImage(front.lit,0,770*S,front.lit.width,120*S,-M+Math.sin(T*.7)*1.2,-94+34,W+2*M,114);g.restore()}}
 g.save();slide(1);
 if(!GP)for(const p of people)if(p.y<916&&p.al>.02&&p.q[0]?.a=='in')glow(p.x,862,46,.35*Math.min(p.al,1-p.al)*2);
 for(const o of DOGS)if(o.y<1000)drawDog(o);for(const p of people.filter(p=>p.y<916).sort((a,b)=>a.y-b.y))person(p);g.restore();
 pen();show(tree);g.save();slide(1);
 for(let i=0;i<bulbs.length;i++){const b=bulbs[i],a=.45+.55*Math.sin(T*1.5+b[3]);dot(b[0],b[1],b[4],b[4],b[2],.35+.65*cl(a));if(i%3==0&&a>.2)glow(b[0],b[1],15,.6*a)}g.globalAlpha=1;
 if(GP){g.restore();pen('road',-M,740,W+M,H,1);g.save();slide(1)}
 /* the road: vehicles and people crossing, sorted by depth */
 [...far1.map(o=>[o.y,()=>car(o)]),...near1.map(o=>[o.y,()=>o.pas?tram(o):car(o)]),...people.filter(p=>p.y>=916&&p.y<1022).map(p=>[p.y,()=>person(p)])].sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]());
 g.restore();pen();
 if(BOT){show(yard);if(!GP)put(yard,yard.lit)}
 g.save();slide(1.25);for(const x of LAMPS)halo(x,804,118,1);g.restore();if(GP)GP.layer(street,1);else{show(street);put(street,street.lit)}g.save();slide(1.25);for(const x of LAMPS){const a=.95+Math.sin(T*7+x)*.02;glow(x,804,150,.62*a*(1-mood*.5));glow(x,804,46,.8*a)}g.restore();
 snowfall(1,dt);pen('near',-M,870,W+M,H+BOT,1.25);if(GP){SH=drift*.25;SV=lift(.25)}g.save();slide(1);for(const[,f]of[...people.filter(p=>p.y>=1022).map(p=>[p.y,()=>person(p)]),...DOGS.filter(o=>o.y>1000).map(o=>[o.y,()=>drawDog(o)])].sort((a,b)=>a[0]-b[0]))f();for(const b of balls)ell(g,b.x+shift(b.g0),b.y+sink(b.g0)-b.g0,2.8,2.8,A(SNOW,.3));g.restore();pen();
 /* bloom: tiny occlusion-aware copy of the lights, blurred by upscaling */
 if(GP)GP.bloom();else{
 if(fr%5==1){bx.globalCompositeOperation='source-over';bx.globalAlpha=1;rect(bx,0,0,510,270,'#000');for(const l of LY){if(l.par<.2)continue;const r=small(l);bx.drawImage(l.sil,...r);bx.drawImage(l.lit,...r)}b2.drawImage(bloom,0,0,102,54);const t=bmC;t.globalCompositeOperation='source-over';t.globalAlpha=1;t.imageSmoothingQuality='high';t.drawImage(bl2,0,0,510,270);t.globalCompositeOperation='lighter';t.globalAlpha=.21;t.drawImage(bloom,0,0)}
 g.globalCompositeOperation='lighter';g.globalAlpha=.24*pal.lamp;g.drawImage(bloom2,-M,-TOP,W+2*M,H+TOP+BOT);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 snowfall(2,dt);labA+=((document.body.classList.contains('idle')?0:1)-labA)*.06;if(labA>.02||hov>=0||set.names||choosing){pen('names',-M,470,W+M,roomY+60,1);g.save();slide(1);for(let i=0;i<F.length;i++)mark(i);for(let i=0;i<F.length;i++)label(i);g.restore();pen()}
 if(GP){GP.end();if(fade>0&&!todo.length)fade-=dt/1.6;return}
 /* paper grain over everything */
 g.setTransform(view.d,0,0,view.d,0,0);g.globalCompositeOperation='multiply';g.globalAlpha=1-mood*.7;g.fillStyle=paperP;g.fillRect(0,0,cv.width/view.d+1,cv.height/view.d+1);g.globalCompositeOperation='overlay';g.globalAlpha=mood*.42;g.fillStyle=impP;g.fillRect(0,0,cv.width/view.d+1,cv.height/view.d+1);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 if(fade>0){g.setTransform(1,0,0,1,0,0);g.globalAlpha=fade;g.drawImage(snap,0,0);g.globalAlpha=1;if(!todo.length)fade-=dt/1.6}}

/* ---------- run ---------- */
let snap=mkc(1,1),fade=0,clockT=0,last=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,ready=false,slow=0,q=1;
const curPal=()=>{if(set.time!='clock')return P[set.time];const d=new Date();return atHour(d.getHours()+d.getMinutes()/60)};
function recolor(soft){if(soft&&baked&&GP){GP.snap();fade=1}else if(soft&&baked){snap=mkc(cv.width,cv.height);snap.getContext('2d').drawImage(cv,0,0);fade=1}pal=curPal();cache={};if(GP)for(const im of[puff,skyI,...cloudI])GP.forget(im);puff=puffS();near1.forEach(o=>o.sp=0);far1.forEach(o=>o.sp=0);paintSky();newSky();todo.length=0;for(const l of LY)l.tint();hidden();roomY=Math.max(...seats.map(z=>z.y+z.h))+8;if(paused&&baked){while(todo.length)paintNext();fade=0;frame(0)}}
function size(force){const d=Math.min(devicePixelRatio||1,Math.max(1,2560/innerWidth),(window.LIGHT?.side||1/0)/Math.max(innerWidth,innerHeight))*q,w=innerWidth,h=innerHeight;if(GP){cv.width=cv.height=1;fade=0}else{cv.width=w*d;cv.height=h*d}
 /* 0 on a wide screen, 1 at 9:16 upright */
 const z=cl((1.2-w/h)/(1.2-9/16)),more=H*.5*z,had=BOT>0;TOP=more*.8;BOT=more*.2;DEEP=.42*z;if(BOT>0!=had){LY=BOT?[...TOWN.slice(0,-1),yard,street]:TOWN;if(!BOT){drop(yard.alb,yard.lit,yard.img);yard.img=null}if(baked)force=1}const k=Math.max(w/W,h/(H+more));view.k=k*d;const spare=W*k-w;view.max=spare/2;view.pan=cl((set.pan||0)*spare/2,-spare/2,spare/2);view.oy=Math.round((z?TOP*k:(h-H*k)*(h<H*k?.72:1))*d);view.d=d;pan();if(GP){GP.dropStrips();GP.size(Math.floor(w*d),Math.floor(h*d))}
 const s=Math.min(cl(view.k/q,.6,1.15),(window.LIGHT?.s||9)*.75);if(!baked||force===1||Math.abs(s-S)/S>.12)build(s);else if(paused&&!busy)frame(0)}
function pan(){view.ox=Math.round((-view.max+view.pan)*view.d);HALF=innerWidth*view.d/view.k/2;CX=(innerWidth*view.d/2-view.ox)/view.k}
let baked=false,busy=false,want=0;
/* paints the layers one by one, so the progress text can update */
/* the first look: the whole town at a quarter of the size takes about half a second and is shown soft, as if out of focus, while the sharp one is being painted */
const sizeNow=()=>innerWidth+'x'+innerHeight+'x'+view.d;
async function sketch(){S=.25;smokes.length=0;seed=7;for(const l of LY){await new Promise(r=>setTimeout(r));l.bake()}mood=.1;recolor();todo.length=0;frame(0);document.body.classList.add('painted','fresh');return sizeNow()}
async function build(s){want=s;if(busy)return;busy=true;$('load').hidden=false;const soft=baked?'':await sketch();do{S=s=want;smokes.length=0;seed=7;for(let i=0;i<LY.length;i++){$('load').textContent=`Painting the town… ${Math.round(i/LY.length*60)}%`;await new Promise(r=>setTimeout(r,16));LY[i].bake()}}while(want!=s);if(soft&&soft==sizeNow()&&!paused){if(GP)GP.snap();else{snap=mkc(cv.width,cv.height);snap.getContext('2d').drawImage(cv,0,0)}fade=1}mood=moodGoal();recolor();while(todo.length){$('load').textContent=`Painting the town… ${Math.round(100-todo.length/LY.length*36)}%`;await new Promise(r=>setTimeout(r,8));paintNext()}baked=true;busy=false;$('load').hidden=true;document.body.classList.remove('fresh');frame(.016)}
let fpsN=0,fpsT=0;
function loop(t){requestAnimationFrame(loop);const raw=(t-last)/1000;last=t;if(busy)return;const dt=Math.min(raw,.05),steered=moving=steer(dt);if(paused){if(steered)frame(0);else if(set.cam!='auto'&&!rest&&(set.cam=='high'?camU<1:camU>0)){camStep(dt);frame(0)}return}
 fpsN++;fpsT+=raw;if(fpsT>1){if(!document.body.classList.contains('idle'))$('fps').textContent=Math.round(fpsN/fpsT)+' fps';fpsN=fpsT=0}
 /* long gaps are the tab being away, not a slow machine; with the card the picture always stays sharp */
 if(raw<.25)slow=slow*.98+raw*.02;if(!GP&&slow>.034&&q>.8&&T>8&&!document.hidden){q=.75;slow=.016;size()}
 if((clockT+=dt)>240){clockT=0;if(set.time=='clock'&&JSON.stringify(curPal())!=JSON.stringify(pal))recolor(1)}
 if(Math.random()<dt/28){const f=up(F);if(!ONLINE&&!f.mine&&f.st!='off')f.st=up(['work','work','work','tea','away'])}
 frame(dt);sounds(dt)}
/* ---------- sound: the street as it is on the screen, heard from where the camera is; every hour a quiet church bell ---------- */
let snd=null,sndT=0,hour=new Date().getHours(),heard=new WeakMap();
const once=(o,k,v)=>{let m=heard.get(o);if(!m)heard.set(o,m={});if(m[k]===v)return false;const was=k in m;m[k]=v;return was};
function sounds(dt){if(!snd||!set.sound||snd.ctx.state!='running')return;const side=x=>cl((x-CX)/HALF*.8,-.9,.9),near=x=>1/(1+(Math.max(0,Math.abs(x-CX)-HALF*.6)/330)**2);
 let steps=0;for(const p of people){if(p.s>4&&p.al>.5&&!(p.hold>0)&&once(p,'step',Math.floor(p.g/Math.PI))&&steps<3){const v=near(p.x)*(p.y>1000?.75:.32)*(p.kid?.6:1)*ur(.7,1);if(v>.06){steps++;snd.hit('step',side(p.x),v)}}const c=p.q[0];if(c?.a=='in'&&once(p,'door',c)&&c.w<1)snd.hit('shop',side(p.x),near(p.x))}
 let road=0,rp=0;for(const o of[...far1,...near1]){const v=near(o.x)*cl(o.cv/90);road+=v;rp+=v*side(o.x);if(o.pas&&once(o,'open',o.door>.02))snd.hit('doors',side(o.x),near(o.x))}
 if(Math.random()<dt*1.6)snd.hit('crackle',side(1086),near(1086));for(const b of balls)if(b.t>b.f-.02&&!b.hit&&(b.hit=1))snd.hit('snowball',side(b.x),.7*near(b.x));
 if((sndT-=dt)<0){sndT=.12;snd.state({wind:cl(squall*.75+wind*.16,0,1.5),snow:+set.snow?cl(.3+squall):0,high:Math.min(1,cy),road:[cl(road,0,1.4),road?rp/road:0]});const h=new Date().getHours();if(h!=hour){hour=h;bell()}}}
/* the church on the cliff: three soft strokes */
const bell=()=>{if(snd&&set.sound&&snd.ctx.state=='running')snd.clock(3,false,side0(226)*.6,.5)},side0=x=>cl((x-CX)/HALF*.8,-.9,.9);
function quiet(k=.4){if(snd)snd.volume(set.sound&&!paused&&!document.hidden?set.vol:0,k)}
function sound(on){set.sound=on;if(on&&!snd&&window.townSound)snd=townSound(new AudioContext({latencyHint:'playback'}));if(on)snd?.ctx.resume();else if(snd)setTimeout(()=>{if(!set.sound)snd.ctx.suspend()},900);quiet(on?.9:.25);showSnd()}
const showSnd=()=>{$('sound').setAttribute('aria-pressed',!!set.sound);$('vol').hidden=!set.sound;$('vol').value=Math.round(set.vol*100)};
const louder=d=>{set.vol=cl(Math.round((set.vol+d)*20)/20);if(!set.sound&&d>0)sound(true);quiet(.15);showSnd();save()};
/* controls */
const pop=$('pop');let sel=-1,timer;
const wake=()=>{document.body.classList.remove('idle');clearTimeout(timer);timer=setTimeout(()=>{if(pop.hidden&&!document.querySelector('.hold:not([hidden])'))document.body.classList.add('idle')},3500)};
const hit=e=>{const t=tf(1),x=((e.clientX*view.d-view.ox)/view.k-t.x)/t.a,y=((e.clientY*view.d-view.oy)/view.k-t.y)/t.a;return seats.findIndex(s=>x>s.x-8&&x<s.x+s.w+8&&y>s.y-8&&y<s.y+s.h+24)};
const showSt=()=>{$('fst').innerHTML=Object.entries(ST).map(([k,v])=>`<button id="st-${k}" data-s="${k}" aria-pressed="${F[sel].st==k}">${v}</button>`).join('')};
const touch=()=>{F[sel].mine=1;save();if(paused&&!busy)frame(0)};
function open(i,e){sel=i;$('fname').value=F[i].name;$('ftask').value=F[i].task;showSt();pop.hidden=false;pop.style.left=cl(e.clientX+18,12,Math.max(12,innerWidth-pop.offsetWidth-12))+'px';pop.style.top=cl(e.clientY-60,12,Math.max(12,innerHeight-pop.offsetHeight-12))+'px'}
let drag=null;
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,p:view.pan,m:0};wake()});
addEventListener('pointermove',e=>{wake();if(drag&&view.max>2){const d=e.clientX-drag.x;if(Math.abs(d)>5)drag.m=1;view.pan=cl(drag.p+d,-view.max,view.max);pan()}if(e.target==cv){hov=hit(e);cv.style.cursor=hov<0?'':'pointer'}});
addEventListener('pointerup',e=>{if(drag&&!drag.m&&e.target==cv){const i=hit(e);if(i<0){pop.hidden=true;wake()}else if(ONLINE)window.ROOM.click(i,e.clientX,e.clientY);else open(i,e)}if(drag?.m)keepView();drag=null});
/* the camera, as in the Alpine town: it drifts up to the roofs by itself, or stays below or above; the arrow keys move the view and it then stays where it was left */
let camU=0,camT=0,camUp=false,rest=0,top=1,lifts=0,sx=0,sy=0;const HIGH=1.5,held=new Set();
function camStep(dt){if(rest>0){rest-=dt;if(rest<=0){camT=0;camUp=camU>.5}}else{if(set.cam=='auto'&&choosing){camT=0;camUp=false}else if(set.cam=='auto'){camT+=dt;if(camT>(camUp?46+17*(top-1):80)){camT=0;camUp=!camUp;if(camUp&&!camU)top=++lifts%3?1:HIGH}}else camUp=set.cam=='high';camU=cl(camU+(camUp?1:-1)*dt/(17*top))}
 if(set.cam!='auto'&&!rest)top=Math.max(1,top-dt/20);cy=ss(0,1,camU)*top}
function steer(dt){const on=k=>held.has('Arrow'+k)?1:0,X=on('Right')-on('Left'),Y=on('Up')-on('Down');sx+=(X-sx)*(1-Math.exp(-dt*2.4));sy+=(Y-sy)*(1-Math.exp(-dt*5));if(Math.abs(sx)<.004&&!X)sx=0;if(Math.abs(sy)<.004&&!Y)sy=0;if(!sx&&!sy)return false;
 if(sx&&view.max>2){view.pan=cl(view.pan-sx*dt*innerWidth*.22,-view.max,view.max);pan()}
 if(sy){if(sy>0&&camU>=1)top=Math.min(HIGH,top+sy*dt/3.2);else camU=cl(camU+sy*dt/(3.2*top));cy=ss(0,1,camU)*top;rest=set.cam=='auto'?60:Infinity}return true}
const camera=v=>{set.cam=v;$('camera').value=v;camT=rest=0;delete set.at;save()};
const keepView=()=>{if(view.max>2)set.pan=view.pan/view.max;if(set.cam!='auto'&&rest)set.at=[camU,top];save()};
addEventListener('keyup',e=>{if(held.delete(e.key))setTimeout(keepView,900)});addEventListener('blur',()=>held.clear());
addEventListener('keydown',e=>{wake();if(e.key=='Escape')pop.hidden=true;if(!window.freeKeys?.(e)&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code=='KeyM')sound(!set.sound);else if(e.key=='+'||e.key=='=')louder(.05);else if(e.key=='-')louder(-.05);else if(e.code=='KeyC')camera((rest?camU>.5:camUp)?'low':'high');else if(/^Arrow/.test(e.key)){e.preventDefault();held.add(e.key)}});
$('camera').onchange=e=>camera(e.target.value);for(const s of $('bar').querySelectorAll('select'))s.addEventListener('change',()=>s.blur());if(!/^(auto|low|high)$/.test(set.cam))set.cam='auto';$('camera').value=set.cam;$('camera').hidden=false;if(set.cam!='auto'&&set.at?.every?.(isFinite)){camU=cl(set.at[0]);top=cl(set.at[1],1,HIGH);cy=ss(0,1,camU)*top;rest=Infinity}else delete set.at;
$('fst').onclick=e=>{const s=e.target.dataset.s;if(s){F[sel].st=s;touch();showSt()}};
$('fname').oninput=e=>{F[sel].name=e.target.value;touch()};$('ftask').oninput=e=>{F[sel].task=e.target.value;touch()};
$('time').onchange=e=>{set.time=e.target.value;recolor(1);save()};$('snow').onchange=e=>{set.snow=e.target.value;save()};
$('style').onchange=e=>{set.style=e.target.value;save();if(set.style=='drift')styleT=Math.acos(cl(1-(mood-.1)/.42,-1,1))/TAU*CYCLE;if(paused&&!busy){mood=moodGoal();frame(0)}};
$('gpu').onclick=()=>{if(busy)return;set.gpu=!GP;save();gpuOn(set.gpu);showG()};
const showG=()=>$('gpu').setAttribute('aria-pressed',!!GP);
$('names').onclick=()=>{set.names=!set.names;$('names').setAttribute('aria-pressed',set.names);save();if(paused&&!busy)frame(0)};
const showP=()=>{$('pause').setAttribute('aria-pressed',paused);$('pause').ariaLabel=$('pause').title=paused?'Resume':'Pause'};
$('pause').onclick=()=>{paused=!paused;showP();quiet()};
/* every visit starts silent; only the volume is remembered */
set.sound=false;$('sound').hidden=false;$('sound').onclick=()=>sound(!set.sound);$('vol').oninput=e=>{set.vol=e.target.value/100;quiet(.15);save()};$('vol').addEventListener('change',()=>$('vol').blur());showSnd();document.addEventListener('visibilitychange',()=>quiet());
$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{})};
$('time').value=set.time;$('snow').value=set.snow;$('style').value=set.style;$('style').hidden=false;$('names').setAttribute('aria-pressed',set.names);showP();
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(size,200)});
if(ONLINE)window.ROOM.scene={seats:F.length,looks:LOOKS.length,
 set(list){F.forEach((f,i)=>{const m=list.find(m=>m.seat==i);if(m)Object.assign(f,{name:m.name,task:m.task,st:m.status,look:m.look,...LOOKS[m.look]});else Object.assign(f,{name:'',task:'',st:'off',look:i})});if(paused&&baked&&!busy)frame(0)},
 choose(on,seat){choosing=on;chosen=on?seat??-1:-1;if(paused&&baked&&!busy)frame(0)},wake};
const start=()=>{if(ready)return;near1.push(mkTram(300));if(set.gpu!==false)try{GP=makeGPU()}catch(e){console.warn('GPU drawing is off:',e.message)}
 if(GP){cv.after(GP.el);cv.style.opacity=0}$('gpu').hidden=!GP&&set.gpu!==false;$('fps').hidden=false;showG();size();ready=true;wake();requestAnimationFrame(loop)};
start();
/* the letters are drawn every frame, so the town does not wait for the fonts */
Promise.all(['700 17px Caveat','700 18px Nunito'].map(f=>document.fonts.load(f))).then(()=>{if(paused&&baked&&!busy)frame(0)},()=>{});
}
