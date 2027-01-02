{
/* ---------- helpers ---------- */
const W=1920,H=1080,M=60,EX=384,NX=(W+2*M+EX)/4,$=i=>document.getElementById(i),cv=$('cv'),CV=cv.getContext('2d',{alpha:false});
let g=CV;
/* the painting is random but repeatable; keep() runs a detail on its own sequence, so adding it leaves the rest of the town as it was */
let seed=7;const keep=(n,f)=>{const q=seed;seed=n;f();seed=q};const R=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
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
 deep:{sky:['#050818','#0e1735','#26315c'],amb:'#323c68',fog:'#182142',star:1.25,lamp:1,on:.14},
 night:{sky:['#1a2850','#3c5188','#8f9bbd'],amb:'#7886b8',fog:'#53659a',star:1,lamp:1,on:.6},
 dusk:{sky:['#56689a','#b596b0','#f5c9a4'],amb:'#bdb2cc',fog:'#b79db2',star:.25,lamp:.8,on:.52},
 day:{sky:['#8fb4d2','#c6d9e2','#f6ead8'],amb:'#f7f3f0',fog:'#d6e0e8',star:0,lamp:.1,on:.1}};
const blend=(a,b,t)=>({sky:a.sky.map((c,i)=>mix(c,b.sky[i],t)),amb:mix(a.amb,b.amb,t),fog:mix(a.fog,b.fog,t),star:a.star+(b.star-a.star)*t,lamp:a.lamp+(b.lamp-a.lamp)*t,on:a.on+(b.on-a.on)*t});
const atHour=h=>{const k=[[0,'deep'],[5.5,'deep'],[7,'night'],[8.3,'dusk'],[9.8,'day'],[15,'day'],[16.7,'dusk'],[18.5,'night'],[22,'night'],[23.5,'deep'],[24,'deep']];
 for(let i=1;i<k.length;i++)if(h<=k[i][0])return blend(P[k[i-1][1]],P[k[i][1]],(h-k[i-1][0])/(k[i][0]-k[i-1][0]));return P.deep};
let pal=P.dusk,cache={};
const A=(c,l=0)=>{const k=c+l;if(cache[k])return cache[k];const a=rgb(c),m=rgb(pal.amb),w=[255,205,140];
 return cache[k]=hex(a.map((v,i)=>v*(m[i]/255+w[i]/255*l*pal.lamp)))};

/* ---------- friends ---------- */
const ST={work:'Working',tea:'Tea break',away:'Away',off:'Offline'};
let F=[['Anna','writing an essay','work','#7a4636','#6f9490','#eebd7c'],['Mike','fixing bugs','work','#4a3a40','#b0685a','#d6a27c'],
['Sonya','drawing a layout','tea','#c99a5c','#857ba3','#f0c68e'],['Leo','preparing a talk','work','#8a5f3c','#c2985a','#cdb488'],
['Nika','sorting email','away','#2b2530','#a56a7c','#ecbd86'],['Tim','editing video','work','#241f28','#5f7f9c','#b9a698'],
['Vera','learning Georgian','work','#b0502e','#748f6a','#e6b094'],['George','','off','#6a4e3c','#8a6a90','#a9b39c'],
['Dasha','doing the budget','tea','#7c2f2c','#b97a68','#eec48e'],['You','building a town','work','#4a3d46','#c7a55c','#c99c86'],
['Ida','planning a trip','work','#c4683a','#5d8a7c','#a3b2b4'],['Oscar','','off','#a39ca2','#7d5f52','#e8b88a'],
['Mila','sketching a poster','tea','#3f7f86','#c9775a','#d9a5a0'],['Felix','reading a thesis','work','#c79a5e','#6a6f9a','#c6b98e'],
['Emma','baking plans','away','#e6c98c','#9c5a68','#b58d92']]
.map(a=>({name:a[0],task:a[1],st:a[2],hair:a[3],top:a[4],wall:a[5],lv:a[2]=='off'?0:1,ph:Math.random()*9}));
let set={time:'dusk',snow:'1',names:false,cam:'auto',sound:false,vol:.5,place:'town',clock:'hymn',fps:60};
/* settings and English edits saved by the first version still load */
try{const o=JSON.parse(localStorage.getItem('gorod')||'{}'),n=JSON.parse(localStorage.getItem('cozy-town')||'null'),s=n||{set:{...o.set,names:false},f:(o.f||[]).map(f=>/[\u0400-\u04ff]/.test((f.name||'')+(f.task||''))?{}:f)};Object.assign(set,s.set);(s.f||[]).forEach((o,i)=>F[i]&&Object.assign(F[i],o))}catch{}
/* window.ROOM is set by net.js on an invite page: friends then come from the server, not from the demo list */
const LOOKS=F.map(({hair,top})=>({hair,top})),ONLINE=!!window.ROOM;
if(ONLINE)F.forEach(f=>Object.assign(f,{name:'',task:'',st:'off',lv:0}));
const save=()=>{try{localStorage.setItem('cozy-town',JSON.stringify({set,...(ONLINE?{}:{f:F.map(({name,task,st,mine})=>mine?{name,task,st,mine}:{})})}))}catch{}};

let S=1;
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
/* Safari gives picture memory back only when a canvas is made tiny */
const drop=(...l)=>{for(const c of l)if(c)c.width=c.height=1};
/* the left margin is a whole number of pixels, so a layer can lie on the screen pixel for pixel */
const MX=()=>Math.ceil(M*S)/S;
const world=(w=W+2*M)=>{const c=mkc(w*S+1,H*S),x=c.getContext('2d');x.setTransform(S,0,0,S,MX()*S,0);return[c,x]};
/* ---------- watercolour ---------- */
/* tileable 512px noise fields: big = washes, mid = wobble, fine = pigment grain */
const field=(cells,oct)=>{const o=new Float32Array(262144);let amp=1,tot=0;for(let k=0;k<oct;k++){const n=cells<<k,a=new Float32Array(n*n).map(()=>R()),st=512/n;for(let y=0;y<512;y++){const fy=y/st,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),r0=(y0%n)*n,r1=((y0+1)%n)*n;for(let x=0;x<512;x++){const fx=x/st,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%n,p=a[r0+x0]+(a[r0+x1]-a[r0+x0])*sx,q=a[r1+x0]+(a[r1+x1]-a[r1+x0])*sx;o[y<<9|x]+=(p+(q-p)*sy)*amp}}tot+=amp;amp*=.5}
 let lo=9,hi=0;for(let i=0;i<o.length;i++){o[i]/=tot;lo=Math.min(lo,o[i]);hi=Math.max(hi,o[i])}for(let i=0;i<o.length;i++)o[i]=(o[i]-lo)/(hi-lo);return o};
const BIG=field(3,5),MID=field(24,3),FINE=field(128,3),WOB=field(18,2);
const at=(f,x,y)=>f[(y&511)<<9|(x&511)],ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
function watercolour(cn,c,amt=1,wob=3.6,soft=1){const w=cn.width,h=cn.height,sm=mkc(w/7,h/7),sc=sm.getContext('2d');sc.imageSmoothingQuality='high';sc.drawImage(cn,0,0,sm.width,sm.height);
 const bc=mkc(w,h),b=bc.getContext('2d',{willReadFrequently:true});b.imageSmoothingQuality='high';b.drawImage(sm,0,0,w,h);
 const src=c.getImageData(0,0,w,h),s=src.data,bd=b.getImageData(0,0,w,h).data,out=c.createImageData(w,h),d=out.data,inv=1/S,fine=Math.min(.9,wob);
 for(let j=0;j<h;j++){const v=j*inv|0;for(let i=0;i<w;i++){const u=i*inv|0,o=(j*w+i)*4,X=i+(at(WOB,u,v)-.5)*wob*S+(at(FINE,u,v)-.5)*fine*S,Y=j+(at(WOB,u+197,v+83)-.5)*wob*S+(at(FINE,u+61,v+17)-.5)*fine*S,x=X|0,y=Y|0;if(X<0||Y<0||x>=w-1||y>=h-1){d[o]=s[o];d[o+1]=s[o+1];d[o+2]=s[o+2];d[o+3]=s[o+3];continue}
  const q=(y*w+x)*4,q1=q+4,q2=q+w*4,q3=q2+4,fx=X-x,fy=Y-y,k0=(1-fx)*(1-fy)*s[q+3],k1=fx*(1-fy)*s[q1+3],k2=(1-fx)*fy*s[q2+3],k3=fx*fy*s[q3+3],a=k0+k1+k2+k3;if(a<3)continue;let r=(s[q]*k0+s[q1]*k1+s[q2]*k2+s[q3]*k3)/a,g0=(s[q+1]*k0+s[q1+1]*k1+s[q2+1]*k2+s[q3+1]*k3)/a,bb=(s[q+2]*k0+s[q1+2]*k1+s[q2+2]*k2+s[q3+2]*k3)/a;const big=at(BIG,u,v),big2=at(BIG,u*2+140,v*2+60),fi=at(FINE,u*2,v*2);
  if(bd[o+3]>200){const l=(r*3+g0*6+bb)/10,lb=(bd[o]*3+bd[o+1]*6+bd[o+2])/10,e=(l-lb)*(l<lb?.5+.3*(1-soft):.1+.12*(1-soft))*amt,m=ss(.55,.85,big2)*.34*amt*soft;r+=e+(bd[o]-r)*m;g0+=e+(bd[o+1]-g0)*m;bb+=e*.8+(bd[o+2]-bb)*m}
  const lum=(r+g0+bb)/765,hue=(at(BIG,u+300,v+210)-.5)*.2*amt;let t=1+((big-.5)*.34+(big2-.5)*.3)*amt+(fi-.5)*(.34-.2*lum);const k=(big2*6)%1;if(k<.09)t*=.94;
  r*=t*(1+hue);g0*=t;bb*=t*(1-hue);const pw=ss(.58,.95,big)*.27*amt;d[o]=r+(255-r)*pw;d[o+1]=g0+(252-g0)*pw;d[o+2]=bb+(246-bb)*pw;d[o+3]=a}}
 c.putImageData(out,0,0);drop(sm,bc)}

/* ---------- layers ---------- */
/* a layer is W wide with a margin on both sides; wide ones go on to the right by EX. n: columns of its small maps, one per four units */
class Layer{constructor(par,fog,draw,o={}){this.par=par;this.fog=fog;this.draw=draw;this.o=o;this.w=W+2*M+(o.wide?EX:0);this.n=this.w/4}
 bake(){this.wins=[];this.lights=[];this.ridges=[];this.shops=[];this.homes=[];this.hung=null;const cn=mkc(this.w*S+1,H*S),c=cn.getContext('2d',{willReadFrequently:true});c.setTransform(S,0,0,S,MX()*S,0);drop(this.alb,this.lit,this.img);this.img=null;this.alb=cn;this.draw(c,this);watercolour(cn,c,1,this.o.wob,this.o.soft);[this.lit,this.l]=world(this.w);if(!this.wins.length&&!this.shops.length)drop(this.lit)}
 tint(){const {w,n}=this,[o,c]=world(w),full=im=>c.drawImage(im,-MX(),0,im.width/S,im.height/S);full(this.alb);
  c.globalCompositeOperation='multiply';rect(c,-M,0,w,H,pal.amb);
  c.globalCompositeOperation='source-over';c.globalAlpha=this.fog;const f=c.createLinearGradient(0,150,0,900);f.addColorStop(0,mix(pal.fog,pal.sky[1],.3));f.addColorStop(1,mix(pal.fog,pal.sky[2],.35));rect(c,-M,0,w,H,f);c.globalAlpha=1;
  if(this.o.mist){const[y0,y1,a]=this.o.mist,k=rgb(mix(pal.fog,pal.sky[2],.6)).join(),q=c.createLinearGradient(0,y0,0,y1);q.addColorStop(0,`rgba(${k},0)`);q.addColorStop(1,`rgba(${k},${a})`);rect(c,-M,y0,w,H-y0,q)}
  c.globalCompositeOperation='destination-in';full(this.alb);
  if(this.lights.length&&pal.lamp>.05){const [q,k]=world(w);rect(k,-M,0,w,H,'#000');k.globalCompositeOperation='lighter';
   for(const[x,y,r,a,sy=1]of this.lights){k.save();k.translate(x,y);k.scale(1,sy);const d=k.createRadialGradient(0,0,0,0,0,r);d.addColorStop(0,`rgba(255,196,118,${a*.86})`);d.addColorStop(.35,`rgba(255,164,86,${a*.4})`);d.addColorStop(1,'rgba(255,130,60,0)');k.fillStyle=d;k.fillRect(-r,-r,2*r,2*r);k.restore()}
   k.globalCompositeOperation='multiply';k.drawImage(this.alb,-MX(),0,this.alb.width/S,this.alb.height/S);k.globalCompositeOperation='destination-in';k.drawImage(this.alb,-MX(),0,this.alb.width/S,this.alb.height/S);
   c.globalCompositeOperation='lighter';c.globalAlpha=pal.lamp;full(q);c.globalAlpha=1;drop(q)}
  drop(this.img);this.img=o;this.halo=this.glow=null;
  const s=mkc(n,270),y=s.getContext('2d',{willReadFrequently:true});y.drawImage(o,0,0,n,270);{const d=y.getImageData(0,0,n,270).data;this.al=new Uint8Array(n*270).map((_,i)=>d[i*4+3])}
  this.l.clearRect(-M,0,w,H);for(const s of this.shops)s(this.l);
  for(const w of this.wins){w.own=null;w.on=w.home?true:!taken(w)&&w.r<pal.on;w.lv=w.on?1:0;w.next=ur(5,240);litWin(this.l,w)}
 }}
/* sky: warped gradient with blooms and drying lines */
let skyI,cloudI=[];
function paintSky(){const w=1020,h=560,cn=mkc(w,h),c=cn.getContext('2d'),im=c.createImageData(w,h),d=im.data,st=pal.sky.map(rgb),wh=rgb(mix(pal.sky[2],'#fff8ea',.4));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const n=at(BIG,x*.5|0,y*.8|0),n2=at(BIG,x*.9+90|0,y*1.7+200|0),t=cl((y+(n-.5)*190+(n2-.5)*60)/285)*2,i=t<1?0:1,k=Math.min(1,t-i),o=(y*w+x)*4;let e=1+(n2-.5)*.34+(at(FINE,x,y)-.5)*.13;const q=(n*7)%1;if(q<.1)e*=.93+q*.7;const m=ss(.55,.86,n2)*.34*cl(y/160);for(let j=0;j<3;j++){const v=(st[i][j]+(st[i+1][j]-st[i][j])*k)*e;d[o+j]=v+(wh[j]-v)*m}d[o+3]=255}
 c.putImageData(im,0,0);skyI=cn;
 const cc=rgb(mix(mix(pal.sky[1],pal.sky[2],.6),'#ffffff',.3-1.1*Math.max(0,pal.star-1)));cloudI=[0,1,2].map(z=>{const w=420,h=150,cn=mkc(w,h),c=cn.getContext('2d'),im=c.createImageData(w,h),d=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=1-Math.hypot((x-w/2)/(w/2),(y-h/2)/(h/2)),n=at(BIG,x*.8+z*170|0,y*1.6+z*90|0)*.75+at(MID,x+z*50,y)*.25,v=f*1.15+n-.86,a=ss(0,.42,v),rim=v>0&&v<.07?.05:0,o=(y*w+x)*4;for(let j=0;j<3;j++)d[o+j]=cc[j]*(1-.16*ss(.4,.9,y/h));d[o+3]=255*cl(a*.62+rim)*ss(0,.15,f)}c.putImageData(im,0,0);return cn})}
const paper=mkc(512,512);{const c=paper.getContext('2d'),im=c.createImageData(512,512),d=im.data;for(let y=0;y<512;y++)for(let x=0;x<512;x++){const o=(y<<9|x)*4,e=(at(FINE,x+1,y+1)-at(FINE,x,y))*34+(at(BIG,x,y)-.5)*16,v=241+e;d[o]=v+3;d[o+1]=v+1;d[o+2]=v-3;d[o+3]=255}c.putImageData(im,0,0)}

/* painted fill: base colour plus loose, clipped brush patches */
function wash(c,p,col,n=9,am=.1){poly(c,p,col);c.save();c.clip();const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 for(let i=0;i<n;i++){c.globalAlpha=rr(.15,.5);c.save();c.translate(x+R()*w,y+R()*h);c.rotate(rr(-.4,.4));ell(c,0,0,rr(.12,.4)*w,rr(.04,.16)*h,sh(col,rr(-am*1.6,am*1.5)));c.restore()}
 c.globalAlpha=1;return()=>c.restore()}
function snowOn(c,x1,y1,x2,y2,t,dk=SNOWS,lt=SNOW){const L=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/L,uy=(y2-y1)/L;c.save();c.translate(x1,y1);c.rotate(Math.atan2(uy,ux));
 const lip=k=>{c.beginPath();c.moveTo(-t*.4,0);c.quadraticCurveTo(-t*.4,-t,t*.6,-t);c.lineTo(L-t*.6,-t);c.quadraticCurveTo(L+t*.4,-t,L+t*.4,0);let x=L;while(x>0){const s=Math.min(x,rr(t*.8,t*2.4));c.quadraticCurveTo(x-s/2,t*rr(.25,.95)*k,x-s,0);x-=s}c.closePath()};
 const s0=seed;lip(1);c.fillStyle=dk;c.fill();seed=s0;lip(.35);c.fillStyle=lt;c.fill();c.restore()}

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
function rail(c,x,y,w,h,s,k=q=>q){const by=y+h+8*s,a=x-13*s,u=w+26*s,I=k('#38323f');for(let i=0;i<=u/(5*s);i++)rect(c,a+i*5*s,by-20*s,1*s,20*s,I);for(let i=0;i<u/(15*s)-.6;i++){c.beginPath();c.arc(a+(i*15+7.5)*s,by-9*s,4.4*s,0,TAU);c.strokeStyle=I;c.lineWidth=1*s;c.stroke()}rect(c,a,by-21*s,u,1.8*s,I);keep(Math.round(x*7+y)+11,()=>snowOn(c,a,by-21*s,a+u,by-21*s,2.4*s,k(SNOWS),k(SNOW)))}
/* strings of small lights: [x, y, colour, phase, size]; drawn live, so they glow and shimmer */
const fairy=[],WHITE=['#ffe2a4'],MIXED=['#ffd98e','#f0906c','#a9d0e0','#f6e6b8','#9fc79a'];
function swags(x,y,w,n,dip,s,cols){const m=Math.max(4,Math.round(w/n/(5.4*s)));for(let i=0;i<n;i++)for(let j=i?1:0;j<=m;j++){const t=j/m;fairy.push([x+(i+t)*w/n,y+dip*4*t*(1-t),cols[(i*m+j)%cols.length],(i*m+j)*1.7+x,1.35*s])}}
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
 if(o.bal){const by=sy+5*s,a=x-13*s,u=w+26*s;rect(c,a,by,u,5*s,sh(st,-.08));shadeV(c,a+3*s,by+5*s,u-6*s,10*s,.34);rail(c,x,y,w,h,s);if(o.fairy)swags(a,by-19*s,u,Math.round(u/(26*s)),7*s,s,o.fairy)}
 else if(o.box){rect(c,x-1*s,sy+3*s,w+2*s,7.4*s,'#7a5442');shadeV(c,x-1*s,sy+3*s,w+2*s,7*s,.05,.3);for(let i=0;i<w/5/s;i++)leaf(c,x+i*5*s+2,sy+rr(-1,5)*s,4*s,5,GREEN);for(let i=0;i<w/6/s;i++)ell(c,x+R()*w,sy+rr(-3,4)*s,1.5*s,1.4*s,pick(['#b8473f','#d06a55','#f3e6da']))}
 if(!o.seat)L.wins.push({x,y,w,h,p,arch:o.arch,col:pick(WARM),r:R(),cur:R(),fr,s,tv:R()<.04,bal:o.bal});else{keep(4000+o.no*7919,()=>L.wins.push({x,y,w,h,p,seat:o.no,col:pick(WARM),r:R(),cur:R(),fr,s,bal:o.bal}));if(o.seat==2)for(let i=0;i<4;i++)R()}/* the later windows took the place of ordinary ones: the rest of the street stays as it was */}
/* rooms behind the nearer windows: origin at the bottom left, w and h in window units (34 or 72 wide), k(colour, strength) tints with the lamplight */
const BOOKS=['#8a4a40','#4a6470','#7a7a4a','#a06a3c','#5f4a62'],TINT=['#f7c877','#eeb08a','#d9c98a','#c4c69a','#f3d6ae','#e6a878','#cfc4b0'];
const books=(c,x,y,w,k,h=8)=>{for(let q=x;q<x+w-2;){const a=rr(1.8,3),b=h*rr(.7,1);rect(c,q,y-b,a,b,k(pick(BOOKS),.62));q+=a+(R()<.12?3:.4)}};
const plant=(c,x,y,r,k,pot=1)=>{leaf(c,x,y-r*.7,r,Math.round(r*3.4),[k('#46603f',.75),k('#5b7348',.65),k('#6d8a52',.55)]);if(pot)poly(c,[[x-r*.45,y],[x+r*.45,y],[x+r*.34,y+r*.7],[x-r*.34,y+r*.7]],k('#9a4f3a',.6))};
const pictureOn=(c,x,y,w,h,k,q)=>{rect(c,x,y,w,h,k('#6d3a34',.65));rect(c,x+1,y+1,w-2,h-2,k('#f8ecd0',.7));if(q==0)poly(c,[[x+1,y+h-1],[x+w*.35,y+h*.4],[x+w*.55,y+h*.65],[x+w*.75,y+h*.45],[x+w-1,y+h-1]],k('#6a8280',.6));else if(q==1){ell(c,x+w/2,y+h*.45,w*.18,h*.2,k('#8a4a40',.6));rect(c,x+w*.3,y+h*.62,w*.4,h*.24,k('#4a6470',.6))}else ell(c,x+w*.6,y+h*.4,w*.18,w*.18,k('#d0703c',.6))};
const lampOn=(c,x,y,k,drop)=>{if(drop)rect(c,x-.4,y-drop,.8,drop,k('#6d3a34',.7));poly(c,[[x-7,y+6],[x-3,y-1],[x+3,y-1],[x+7,y+6]],k('#c0643c',.55));c.save();c.globalAlpha*=.5;poly(c,[[x-7,y+6],[x+7,y+6],[x+15,y+30],[x-15,y+30]],'rgba(255,236,180,.35)');c.restore();ell(c,x,y+6,3.4,1.6,'#fff3cf')};
const stool=(c,x,y,k)=>{rect(c,x-5,y-11,10,2,k('#6d3a34',.7));rect(c,x-4,y-10,1.4,10,k('#6d3a34',.7));rect(c,x+2.6,y-10,1.4,10,k('#6d3a34',.7))};
/* what makes a room feel lived in: planked walls with a beam, pools of lamplight, small bulbs, checked cloth, candles, a sleeping cat */
const planks=(c,w,h,k,t=.2)=>{for(let i=0;i<w/7;i++){rect(c,i*7,-h,6.6,h,k(i%2?'#a8683c':'#94552f',t+.07));rect(c,i*7+6.5,-h,.6,h,k('#5a3020',t+.12))}rect(c,0,-h,w,4.4,k('#6d3f28',.62));rect(c,0,-h+4.4,w,1,k('#3f2218',.4))};
const warmth=(c,x,y,r,a=.5)=>{const q=c.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,`rgba(255,222,146,${a})`);q.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r)};
const strand=(c,x0,x1,y,dip,k)=>{const n=Math.round((x1-x0)/5.5),a=c.globalAlpha;c.beginPath();c.moveTo(x0,y);c.quadraticCurveTo((x0+x1)/2,y+dip*2,x1,y);c.strokeStyle=k('#5a3a3a',.7);c.lineWidth=.5;c.stroke();for(let i=0;i<=n;i++){const t=i/n,X=x0+(x1-x0)*t,Y=y+dip*4*t*(1-t);c.globalAlpha=a*.28;ell(c,X,Y+.8,2.8,2.8,'#ffd98a');c.globalAlpha=a;ell(c,X,Y+.8,.95,1.1,'#fff1c0')}};
const plaid=(c,x,y,w,h,k,q='#b0443c')=>{rect(c,x,y,w,h,k(q,.72));for(let i=0;i<w/4;i++)rect(c,x+i*4+.6,y,Math.min(1.4,w-i*4-.6),h,k('#fbeed6',.46));for(let j=0;j<h/4;j++)rect(c,x,y+j*4+.6,w,Math.min(1.3,h-j*4-.6),k('#fbeed6',.4))};
const wax=(c,x,y,n,k)=>{warmth(c,x,y-n-1,9,.42);rect(c,x-.8,y-n,1.6,n,k('#fbf1dc',.9));ell(c,x,y-n-1.4,.9,1.7,'#fff6d2')};
const catNap=(c,x,y,k,q='#5a4048')=>{q=k(q,.8);ell(c,x,y-2.6,5.6,2.9,q);ell(c,x-4.6,y-2.9,2.4,2.2,q);poly(c,[[x-6.6,y-4],[x-6,y-6.8],[x-4.4,y-4.8]],q);poly(c,[[x-4.6,y-4.8],[x-3,y-6.7],[x-2.6,y-3.8]],q);c.beginPath();c.moveTo(x+5,y-2);c.quadraticCurveTo(x+7,y+.6,x+1,y-.4);c.strokeStyle=q;c.lineWidth=1.5;c.stroke()};
const mug=(c,x,y,k,q='#b0443c')=>{rect(c,x-1.8,y-3.6,3.6,3.6,k(q,.8));c.beginPath();c.arc(x+2.1,y-1.9,1.1,-1.5,1.5);c.strokeStyle=k(q,.8);c.lineWidth=.7;c.stroke()};
const knit=(c,x,y,s,k,q)=>{/* a jumper with a band of snowflakes, hung by its shoulders */poly(c,[[x-3*s,y],[x+3*s,y],[x+8*s,y+3*s],[x+7.4*s,y+11*s],[x+5*s,y+10.6*s],[x+4.8*s,y+13*s],[x-4.8*s,y+13*s],[x-5*s,y+10.6*s],[x-7.4*s,y+11*s],[x-8*s,y+3*s]],k(q,.75));for(let i=0;i<4;i++){const X=x+(-3.6+i*2.4)*s;line(c,[[X-.8*s,y+5*s],[X+.8*s,y+6.6*s]],k('#fff6e4',.8),.6*s);line(c,[[X+.8*s,y+5*s],[X-.8*s,y+6.6*s]],k('#fff6e4',.8),.6*s)}rect(c,x-4.8*s,y+8*s,9.6*s,.8*s,k('#fff6e4',.6))};
/* plants are not all one plant. (x,y) = the rim of the pot, r = size; 0 bush, 1 cactus, 2 snake plant, 3 monstera, 4 trailing, 5 palm, 6 cyclamen, 7 small tree */
const POTS=['#9a4f3a','#c9a27a','#5f7a80','#d9cbb4','#7a5a6a'];
const flora=(c,x,y,r,k,t,p=0)=>{const g1=k('#46653f',.78),g2=k('#5f7f4c',.72),g3=k('#7a9a5c',.62);
 if(t==1){round(c,x-r*.24,y-r*1.35,r*.48,r*1.4,r*.24,g1);round(c,x+r*.2,y-r*.86,r*.5,r*.24,r*.12,g1);round(c,x+r*.5,y-r*1.2,r*.24,r*.56,r*.12,g1);round(c,x-r*.62,y-r*.62,r*.44,r*.22,r*.1,g1);round(c,x-r*.66,y-r*.98,r*.23,r*.56,r*.11,g1);for(const q of[-.1,.08])line(c,[[x+r*q,y-r*1.25],[x+r*q,y]],g3,.5);ell(c,x,y-r*1.38,r*.16,r*.13,k('#e0708a',.85))}
 else if(t==2)for(let i=0;i<7;i++){const a=(i-3)*.13,l=r*(1.75-Math.abs(i-3)*.22),X=x+(i-3)*r*.11,u=r*.13,q=[X+Math.sin(a)*l,y-l];poly(c,[[X-u,y],[X-u*.9+Math.sin(a)*l*.6,y-l*.6],q,[X+u*.9+Math.sin(a)*l*.6,y-l*.6],[X+u,y]],i%2?g1:g2);line(c,[[X,y],q],g3,.5)}
 else if(t==3)for(let i=0;i<7;i++){const a=-Math.PI*(.1+i*.133),l=r*(1.05+(i*3%4)*.2),X=x+Math.cos(a)*l*.95,Y=y-r*.1+Math.sin(a)*l,q=r*.36;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(X-x)*.25,Y+r*.1,X,Y);c.strokeStyle=g1;c.lineWidth=r*.05;c.stroke();c.save();c.translate(X,Y);c.rotate(a+Math.PI/2+(i-3)*.22);c.beginPath();c.moveTo(0,q);c.bezierCurveTo(-q*1.5,q*.7,-q*1.1,-q*.9,0,-q*1.25);c.bezierCurveTo(q*1.1,-q*.9,q*1.5,q*.7,0,q);c.fillStyle=i%2?g1:g2;c.fill();for(const m of[-1,1])for(const u of[.35,-.15])line(c,[[m*q*1.05,u*q-q*.12],[m*q*.4,u*q]],k('#f3d9a8',.55),r*.055);line(c,[[0,q*.9],[0,-q]],g3,.5);c.restore()}
 else if(t==4){leaf(c,x,y-r*.25,r*.55,Math.round(r*2.4),[g1,g2,g3]);for(let i=0;i<5;i++){const m=(i-2)*r*.26,l=r*(1+(i*2%3)*.45);for(let j=0;j<l/1.7;j++)ell(c,x+m*(1+j*.06)+Math.sin(j*1.3+i)*.9,y+j*1.7,1.15,.85,j%2?g2:g1)}}
 else if(t==5){for(let i=0;i<8;i++){const a=-Math.PI*(.04+i*.131),l=r*1.55,X=x+Math.cos(a)*l,Y=y-r*.5+Math.sin(a)*l*.75+Math.abs(Math.cos(a))*r*.5,mx=x+Math.cos(a)*l*.5,my=y-r*.55+Math.sin(a)*l*.72;for(let j=1;j<9;j++){const u=j/9,v=1-u,bx=v*v*x+2*v*u*mx+u*u*X,by=v*v*(y-r*.2)+2*v*u*my+u*u*Y,b=r*.34*Math.sin(u*2.6+.35);for(const m of[-1,1])line(c,[[bx,by],[bx+Math.cos(a+m*.95)*b,by+Math.sin(a+m*.95)*b*.7+b*.35]],(i+j)%2?g1:g2,r*.045+.25)}}rect(c,x-r*.06,y-r*.4,r*.12,r*.4,k('#8a5a3c',.8))}
 else if(t==6){for(let i=0;i<9;i++)ell(c,x+(i-4)*r*.17,y-r*.16-(i%3)*r*.1,r*.2,r*.15,i%2?g1:g2);for(let i=0;i<5;i++){const X=x+(i-2)*r*.24,Y=y-r*(.75+(i*2%3)*.2);line(c,[[X*.7+x*.3,y-r*.1],[X,Y]],g2,.5);ell(c,X,Y,r*.13,r*.2,k(p%2?'#e8e0ea':'#d9607c',.85));ell(c,X+r*.1,Y+r*.03,r*.09,r*.16,k(p%2?'#f6f0f4':'#e8809a',.85))}}
 else if(t==7){line(c,[[x,y],[x+r*.05,y-r*.75]],k('#7a5a44',.85),r*.09);line(c,[[x+r*.08,y],[x-r*.03,y-r*.75]],k('#6a4a38',.85),r*.06);for(const[a,b,q]of[[0,-1.25,.55],[-.38,-1,.38],[.4,-1.02,.4]])leaf(c,x+a*r,y+b*r,q*r,Math.round(r*2.6),[g1,g2,g1,g3])}
 else leaf(c,x,y-r*.6,r*.95,Math.round(r*3.6),[g1,g2,g3]);
 const q=r*(t==5||t==7||t==3?.36:.34),b=k(POTS[(p+t)%5],.75),d=r*.5;if(t==7||t==3){/* a basket */poly(c,[[x-q,y],[x+q,y],[x+q*.8,y+d],[x-q*.8,y+d]],k('#b98a5a',.78));for(let j=1;j<4;j++)line(c,[[x-q,y+d*j/4],[x+q,y+d*j/4]],k('#7a5434',.6),.5)}else{poly(c,[[x-q,y],[x+q,y],[x+q*.74,y+d],[x-q*.74,y+d]],b);rect(c,x-q*1.12,y-r*.04,q*2.24,r*.13,b)}};
const ROOMS=[
 /* sitting room */(c,w,h,k)=>{pictureOn(c,w*.5-(w>50?-4:7),-h*.76,w>50?20:15,13,k,Math.floor(R()*3));const a=w>50?6:-8,u=w>50?40:32;round(c,a,-22,u,22,6,k('#8a4a40',.55));round(c,a-3,-14,7,14,3,k('#7a3d38',.6));round(c,a+u-5,-14,7,14,3,k('#7a3d38',.6));rect(c,a+4,-10,u-9,1,k('#5a2f30',.6));round(c,a+6,-19,9,8,2,k('#e6c078',.7));const X=w>50?58:29;rect(c,X-.6,-34,1.2,34,k('#5a3a34',.7));poly(c,[[X-6,-33],[X-3.4,-42],[X+3.4,-42],[X+6,-33]],'#fff0c4')},
 /* reading nook: a few shelves, a wing chair with a plaid, a lamp, the cat */(c,w,h,k,dk)=>{const big=w>50,u=big?33:w-4;planks(c,w,h,k);for(let i=0;i<(big?4:2);i++){const y=-h+17+i*11;if(y>(big?-8:-36))break;rect(c,2,y-9.4,u,9.4,k('#5a332e',.42));books(c,3,y,u*(i%2?.62:.86),k,8);if(i%2)flora(c,2+u*.84,y-3.6,3.6,k,[4,6,1][i%3],i);rect(c,1,y,u+2,1.4,k('#8a5436',.75))}const x=big?52:18;warmth(c,x+(big?11:9),-36,24,.55);rect(c,x+(big?13:11),-38,1,38,k('#5a3a34',.75));poly(c,[[x+(big?7:5),-36],[x+(big?10:8),-44],[x+(big?17:15),-44],[x+(big?20:18),-36]],'#ffeebd');round(c,x-10,-27,20,27,[8,8,3,3],k('#7a4a3a',.72));round(c,x-12,-14,5.4,14,2.4,k('#8a5644',.75));round(c,x+7,-14,5.4,14,2.4,k('#8a5644',.75));plaid(c,x-7,-13,14,8,k);plaid(c,x-9,-26,6,14,k);if(big){catNap(c,x+9,-13.6,k);rect(c,34,-12,8,1.4,k('#8a5436',.8));rect(c,37.4,-11,1.2,11,k('#6d4a3a',.8));mug(c,37,-12,k,'#d9cbb4')}},
 /* chalet kitchen: copper on the beam, bunches of herbs, jam jars, bread, checked cloth under the worktop */(c,w,h,k,dk,o)=>{planks(c,w,h,k,.16);const Y=-h+5;for(let i=0;i<w/9-1;i++){const x=7+i*9.4;if(i%3==1){line(c,[[x,Y],[x,Y+3]],dk,.5);for(let j=0;j<6;j++)line(c,[[x,Y+3],[x+(j-2.5)*1.2,Y+11-(j%2)]],k(j%2?'#6d7f4a':'#8a7a9a',.7),.9)}else{line(c,[[x,Y],[x,Y+4]],dk,.6);ell(c,x,Y+7.4,3.6,3.4,k('#b5623a',.85));ell(c,x-1,Y+6.6,1.3,1.1,k('#f0b27a',.7))}}const s=-31;for(let i=0;i<w/6.6-1;i++){const x=5+i*6.4,q=['#b0443c','#d08a3c','#7a3a5a','#c9a24a','#6d7f4a'][i%5];round(c,x-2,s-6,4.4,6,1,k(q,.72));plaid(c,x-2.3,s-7.4,5,1.8,k,i%2?'#b0443c':'#4a6a8a')}rect(c,3,s,w-6,1.5,k('#7a4a30',.8));rect(c,0,-15,w,2.4,k('#c08a5c',.85));plaid(c,0,-12.6,w,12.6,k);for(let i=0;i<w/6;i++)rect(c,i*6,-12.6,.9,12.6,k('#7a2f2c',.35));const X=w*.7;round(c,X-5,-22.5,10,7.5,3,k('#a5423c',.8));rect(c,X-5.6,-23,11.2,1.4,k('#7a2f2c',.8));if(w>50){rect(c,9,-16.4,17,1.6,k('#8a5a38',.85));ell(c,16,-18.6,6,3.2,k('#c98a4a',.88));for(let i=0;i<3;i++)line(c,[[13+i*3,-20.6],[14.6+i*3,-18.8]],k('#f3d9a8',.8),.7);flora(c,35,-19,4,k,0,2);wax(c,63,-15,5,k)}o.steam=[X,-25]},
 /* a bed built into the wall: carved headboard, patchwork, fairy lights */(c,w,h,k)=>{const big=w>50,a=big?9:2,u=w-2*a;planks(c,w,h,k,.24);rect(c,a-2,-h+5,3.4,h,k('#7a4a30',.75));rect(c,a+u-1.4,-h+5,3.4,h,k('#7a4a30',.75));c.beginPath();c.moveTo(a+1,-31);c.quadraticCurveTo(w/2,-41,a+u-1,-31);c.lineTo(a+u-1,-10);c.lineTo(a+1,-10);c.closePath();c.fillStyle=k('#8a5434',.8);c.fill();for(const q of big?[-1,1]:[0]){const X=w/2+q*11,Y=-30;ell(c,X-1.3,Y,1.6,1.6,k('#5a3020',.8));ell(c,X+1.3,Y,1.6,1.6,k('#5a3020',.8));poly(c,[[X-2.8,Y+.6],[X+2.8,Y+.6],[X,Y+4]],k('#5a3020',.8))}for(let i=0;i<(big?2:1);i++)round(c,a+4+i*24,-21,big?20:u-8,8,3,k('#fdf4e2',.88));const Q=['#b0443c','#4a6a8a','#e0b25a','#6d7f5a','#f0e2c8','#8a5a78'];for(let i=0;i<u/6-.4;i++)for(let j=0;j<3;j++){const X=a+1+i*6,W=Math.min(5.7,a+u-1-X);rect(c,X,-14+j*4.9,W,4.6,k(Q[(i*2+j*3)%6],.66));if((i+j)%2)ell(c,X+W/2,-11.7+j*4.9,.9,.9,k('#fff6e4',.6))}strand(c,a+1,a+u-1,-h+9,4,k);if(big){catNap(c,48,-13.6,k,'#c98a4a')}},
 /* a sill full of plants, no two alike */(c,w,h,k,dk,o)=>{const big=w>50;for(let i=0;i<(big?3:1);i++){const x=(big?13:17)+i*23;for(const q of[-3,3])line(c,[[x+q,-h+13+i%2*3],[x,-h]],dk,.6);flora(c,x,-h+13+i%2*3,6,k,i%2?0:4,i)}rect(c,2,-16.4,w-4,1.8,k('#8a5436',.8));const S=big?[[9,2,7],[21,1,8],[33,6,8],[45,3,8.6],[60,2,9]]:[[9,1,7],[24,3,8]];for(const[x,t,r]of S)flora(c,x,-16.4-r*.5,r,k,t,x);if(big){flora(c,11,-6,9.4,k,5,1);flora(c,60,-5,9,k,0,3);if(o.ev?.k!='water'){round(c,30,-8,9,7,2,k('#4d7f86',.8));line(c,[[39,-4],[45,-9]],k('#4d7f86',.8),1.4);c.beginPath();c.arc(33,-8,3,Math.PI,0);c.strokeStyle=k('#4d7f86',.8);c.lineWidth=1;c.stroke()}}else flora(c,17,-5,8,k,7,1)},
 /* supper: a low lamp, a checked cloth, a pot of fondue on its flame, bread and wine; the wall above stays dim */(c,w,h,k)=>{const x=w/2,big=w>50;planks(c,w,h,k);{const Y=-h*.62+5,q=c.createLinearGradient(0,-h,0,Y+9);q.addColorStop(0,'rgba(74,34,40,.5)');q.addColorStop(.75,'rgba(74,34,40,.3)');q.addColorStop(1,'rgba(74,34,40,0)');rect(c,0,-h,w,Y+9+h,q)}lampOn(c,x,-h*.62,k,h);warmth(c,x,-20,26,.4);if(big)for(const q of[-1,1]){const X=x+q*27;round(c,X-5.4,-29,10.8,29,[5,5,0,0],k('#8a5434',.8));ell(c,X-1.1,-23,1.4,1.4,k('#5a3020',.85));ell(c,X+1.1,-23,1.4,1.4,k('#5a3020',.85));poly(c,[[X-2.4,-22.4],[X+2.4,-22.4],[X,-19.4]],k('#5a3020',.85));const Z=-h*.74;for(let i=0;i<12;i++){const a=i/12*TAU;leaf(c,X-q*3+Math.cos(a)*5,Z+Math.sin(a)*5,1.8,3,[k('#46653f',.75),k('#5f7f4c',.7)])}ell(c,X-q*3,Z+5.4,1.5,1.2,k('#b0443c',.85))}const u=big?22:14;plaid(c,x-u,-15,2*u,10,k);rect(c,x-u,-15.6,2*u,1.3,k('#fbeed6',.7));rect(c,x-1.4,-5,2.8,5,k('#7a4a3a',.7));rect(c,x-3,-17.4,6,1,k('#3f3038',.8));ell(c,x,-18,1.2,1.1,'#ffc860');round(c,x-4.4,-23,8.8,4.6,2,k('#a5423c',.85));rect(c,x-4,-23.4,8,1,k('#f6dc90',.9));line(c,[[x+3,-23.4],[x+8,-29]],k('#8a5a3c',.85),.7);for(const q of big?[-13,13]:[-9,9]){poly(c,[[x+q-1.6,-21],[x+q+1.6,-21],[x+q+.6,-18.4],[x+q-.6,-18.4]],k('#8a2f3c',.8));rect(c,x+q-.3,-18.4,.6,2.8,k('#fff6e4',.7))}if(big){ell(c,x+18.4,-16.8,3,1.6,k('#c98a4a',.85));wax(c,x-18.4,-15.6,5,k)}},
 /* fireplace */(c,w,h,k,dk,o)=>{if(!o.hearth){/* a tiled stove with a warm bench: mittens dry on the rail, the cat has the best place */const big=w>50,X=big?42:18,U=big?15:13;planks(c,w,h,k);warmth(c,X,-8,30,.45);for(let j=0;j<6;j++)for(let i=0;i<4;i++){const a=X-U+i*U/2,b=-7-(j+1)*6.2;rect(c,a,b,U/2,6.2,k((i+j)%2?'#5f8a78':'#6d9a86',.78));inkR(c,a,b,U/2,6.2,.5,.3);if((i+j)%3==0)ell(c,a+U/4,b+3.1,1.3,1.3,k('#f0e2c0',.7))}rect(c,X-U-1.4,-46.4,2*U+2.8,2.4,k('#4f7a68',.85));rect(c,X-U-1.4,-7.4,2*U+2.8,7.4,k('#4f7a68',.85));round(c,X-6.6,-15,13.2,15,[6,6,0,0],k('#3f2a2c',.9));round(c,X-5.2,-13.4,10.4,13.4,[5,5,0,0],'#4a2428');line(c,[[X-U,-27],[X+U,-27]],k('#d9b46a',.85),.8);for(let i=0;i<3;i++){const a=X-U+4+i*(U-3.4),q=k(['#b0443c','#e0b25a','#4a6a8a'][i],.88);round(c,a-2,-27,4.2,6,1.8,q);ell(c,a+2.4,-24,1.1,1.7,q);rect(c,a-2,-27,4.2,1.3,k('#fff6e4',.85))}o.fire=[X,4.4];if(big){rect(c,3,-13,X-U-5,2.2,k('#8a5434',.88));rect(c,5,-11,2,11,k('#6d4028',.88));rect(c,21,-11,2,11,k('#6d4028',.88));plaid(c,5,-13.4,9,3.4,k);catNap(c,17,-13,k);for(let j=0;j<2;j++)for(let i=0;i<3-j;i++)ell(c,9.4+i*4.2+j*2.1,-2.2-j*3.8,2.1,2,k('#c99a68',.88));for(let i=0;i<2;i++)pictureOn(c,6+i*12,-h*.74+i*3,9,11,k,i);flora(c,64,-4,8,k,2,1)}return}const x=w>50?36:17,u=w>50?18:13;rect(c,x-u,-29,2*u,29,k('#a08a80',.55));for(let j=0;j<5;j++)for(let i=0;i<u/4;i++)rect(c,x-u+1+i*8+(j%2)*3-1,-27+j*5.4,6.4,4.4,k('#8a7068',rr(.4,.65)));rect(c,x-u-2,-31,2*u+4,3,k('#6d4a3a',.7));c.beginPath();c.moveTo(x-u*.6,0);c.lineTo(x-u*.6,-12);c.arc(x,-12,u*.6,Math.PI,0);c.lineTo(x+u*.6,0);c.fillStyle='#4a2428';c.fill();o.fire=[x,u*.5];if(o.hearth){for(const q of[-.7,.7]){rect(c,x+u*q-.8,-37,1.6,6,k('#fbf1dc',.85));ell(c,x+u*q,-38.4,1,1.8,'#fff6d2')}plant(c,x,-33.4,3.6,k);pictureOn(c,x-8,-h*.86,16,10,k,0);for(let i=0;i<4;i++)ell(c,x+u+5+i%2*4,-2.6-(i>1?4:0),2.2,2.2,k('#a5744c',.75))}if(w>50){books(c,3,-14,12,k);rect(c,2,-14,14,1,dk);plant(c,63,-8,6,k)}},
 /* painter: sketches pegged on a string, jars of brushes, a work lamp */(c,w,h,k,dk)=>{const big=w>50,x=big?46:18;planks(c,w,h,k,.14);line(c,[[2,-h+9],[w-2,-h+11]],dk,.5);for(let i=0;i<(big?5:2);i++){const X=6+i*13,Y=-h+9.6+i*.3;poly(c,[[X,Y],[X+9,Y+.3],[X+8.6,Y+10],[X-.2,Y+9.6]],k('#fbf3e0',.85));if(i%3==0)poly(c,[[X+1,Y+8],[X+4,Y+3],[X+8,Y+8]],k('#7f93a8',.7));else if(i%3==1){ell(c,X+4.4,Y+4.6,2.4,2.6,k('#d9854a',.75))}else{ell(c,X+4,Y+5,1.2,3,k('#6d7f4a',.75));ell(c,X+4,Y+2.4,1.7,1.4,k('#c9576a',.8))}rect(c,X+4,Y-1,1,2,k('#8a5a3c',.9))}warmth(c,x,-24,24,.42);line(c,[[x-9,0],[x,-38]],k('#8a5a3c',.8),1.6);line(c,[[x+9,0],[x,-38]],k('#8a5a3c',.8),1.6);rect(c,x-11,-34,22,18,k('#fbf3e0',.92));poly(c,[[x-11,-16],[x-4,-26],[x+2,-20],[x+7,-25],[x+11,-16]],k('#6f8aa0',.7));ell(c,x+5,-29.5,2,2,k('#d9854a',.8));rect(c,x-12,-16,24,1.8,k('#8a5a3c',.8));if(big){rect(c,58,-15,12,1.6,k('#8a5a3c',.8));rect(c,63,-14,1.6,14,k('#6d4a3a',.75));for(const[q,b]of[[60.6,'#d9cbb4'],[66,'#5f7a80']]){rect(c,q-2,-20,4.4,5,k(b,.8));for(let i=0;i<4;i++){line(c,[[q-1+i*.8,-20],[q-3+i*2,-27-i%2*2]],k('#8a5a3c',.8),.6);ell(c,q-3+i*2,-27.6-i%2*2,.7,1.2,k(['#c9573f','#e0b25a','#5a8a7a','#6a7fb0'][i],.8))}}flora(c,8,-5,9.6,k,5,3)}},
 /* piano */(c,w,h,k)=>{const a=w>50?10:-6,u=w>50?44:36;rect(c,a,-28,u,28,k('#4a2c2c',.72));rect(c,a-1,-30,u+2,2.4,k('#6a4038',.75));rect(c,a,-15,u,3,k('#fdf6e4',.92));for(let i=0;i<u/2.6;i++)if(i%7!=2&&i%7!=6)rect(c,a+1+i*2.6,-15,1.2,1.8,'#3a2228');rect(c,a+u*.36,-26,11,8,k('#fdf6e4',.9));for(let i=0;i<3;i++)rect(c,a+u*.36+1.4,-24+i*2.2,8,.5,'#6a4038');for(const q of[.12,.86]){rect(c,a+u*q-.7,-36,1.4,6,k('#f3e2c0',.8));ell(c,a+u*q,-37.2,1,1.7,'#fff6d2')}pictureOn(c,w/2-7,-h*.84,15,11,k,0)},
 /* nursery: a tent with a lamp inside, bunting, a train on the floor, a bear */(c,w,h,k,dk)=>{const big=w>50,x=big?50:22;planks(c,w,h,k,.12);strand(c,2,w-2,-h+8,4.4,k);if(big){for(let i=0;i<6;i++){const X=4+i*6.4,y=-h*.68+Math.sin(i/5*Math.PI)*3;poly(c,[[X,y],[X+5,y],[X+2.5,y+6]],k(['#b0443c','#5a7a9a','#e0b25a'][i%3],.72))}rect(c,3,-20,30,1.6,k('#8a5436',.8));const X=11;ell(c,X,-25,3.8,4.4,k('#9a6a40',.85));ell(c,X,-31.4,3.2,3.1,k('#9a6a40',.85));for(const q of[-2.5,2.5])ell(c,X+q,-34,1.3,1.3,k('#9a6a40',.85));poly(c,[[X-2.6,-28.6],[X+2.6,-28.6],[X+3,-26.8],[X-3,-26.8]],k('#b0443c',.85));books(c,18,-20,13,k,7.4)}warmth(c,x,-10,20,.6);line(c,[[x-15,0],[x+3,-43]],k('#8a5a3c',.85),1.2);line(c,[[x+15,0],[x-3,-43]],k('#8a5a3c',.85),1.2);poly(c,[[x,-37],[x-14,0],[x+14,0]],k('#f0e0c4',.86));for(let j=0;j<4;j++)for(let i=0;i<=j;i++)ell(c,x+(i-j/2)*6.2,-29+j*7.6,.9,.9,k('#c98a5a',.6));poly(c,[[x,-26],[x-6.4,0],[x+6.4,0]],'#ffdf9c');poly(c,[[x,-26],[x-6.4,0],[x-9.4,0],[x-1,-29]],k('#d9b98a',.8));ell(c,x,-3,4.4,3,k('#b0443c',.6));for(let i=0;i<(big?3:1);i++){const X=(big?8:3)+i*8.4;round(c,X,-5.4,7,3.6,1,k(['#b0443c','#4a6a8a','#6d7f5a'][i],.82));for(const q of[1.6,5.2])ell(c,X+q,-1.4,1.4,1.4,k('#5a3a30',.85));if(!i)rect(c,X+1,-8.2,2,3,k('#b0443c',.82))}},
 /* back from the snow: skis and a sledge, coats and scarves on pegs, boots, a lantern on the bench */(c,w,h,k,dk)=>{const big=w>50,Y=-h*.7;planks(c,w,h,k,.24);rect(c,2,Y,big?42:w-4,2,k('#7a4a30',.85));for(let i=0;i<(big?4:2);i++){const x=(big?8:10)+i*(big?10.4:14),q=k(COAT[(i*3+Math.floor(R()*8))%8],.66);ell(c,x,Y+3,1.2,1.2,dk);c.beginPath();c.moveTo(x-1.6,Y+3);c.quadraticCurveTo(x-6,Y+10,x-5,-13);c.lineTo(x+5,-13);c.quadraticCurveTo(x+6,Y+10,x+1.6,Y+3);c.fillStyle=q;c.fill();rect(c,x-.3,Y+7,.6,-13-Y-9,k('#3f2a30',.4));if(i%2==0){line(c,[[x-2.6,Y+4],[x-3,Y+20]],k('#e0b25a',.8),2);for(let j=0;j<3;j++)rect(c,x-4,Y+8+j*4,2.2,1.2,k('#b0443c',.75))}else{ell(c,x,Y-1.4,3.4,2.4,k('#b0443c',.8));ell(c,x,Y-4.2,1.3,1.3,k('#fff6e4',.85));rect(c,x-3.4,Y-1.2,6.8,1.5,k('#fff6e4',.75))}}rect(c,2,-10,big?42:w-4,2,k('#8a5434',.85));for(const q of big?[4,40]:[4,w-6])rect(c,q,-8,2,8,k('#6d4028',.85));for(let i=0;i<(big?3:2);i++)for(const q of[0,3.4])round(c,9+i*11+q,-6,2.8,6,1,k(['#5a3a30','#b0443c','#4a5a6a'][i],.8));if(big){for(const[q,a]of[[52,.07],[56,.02]]){c.save();c.translate(q,0);c.rotate(a);round(c,-1.3,-h*.92,2.8,h*.92,1.3,k('#3f7a80',.8));rect(c,-1.3,-h*.5,2.8,4,k('#f0d9a8',.8));c.restore()}line(c,[[60,0],[61.6,-h*.7]],dk,.8);c.save();c.translate(65,-2);c.rotate(-1.36);for(const q of[-3.4,3.4]){line(c,[[0,q],[22,q],[27,q-(q>0?3:-3)]],k('#a5423c',.85),1.4)}for(let i=0;i<4;i++)rect(c,3+i*5,-4.4,3,8.8,k('#c98a54',.85));c.restore();warmth(c,30,-14,13,.6);rect(c,27.6,-17,4.8,6.6,k('#4a3a34',.85));rect(c,28.6,-16,2.8,4.8,'#ffe7a8');poly(c,[[27,-17],[30,-20],[33,-17]],k('#4a3a34',.85))}},
 /* the tree is up: presents, stockings on the beam, a chair with a plaid */(c,w,h,k,dk,o)=>{const big=w>50,x=big?50:19;planks(c,w,h,k,.18);warmth(c,x,-22,27,.4);for(let j=0;j<5;j++){const y=-4-j*7,u=13-j*2.2;c.beginPath();c.moveTo(x,y-13);c.quadraticCurveTo(x+u*.4,y-5,x+u,y);c.quadraticCurveTo(x+u*.5,y+1.8,x,y+.8);c.quadraticCurveTo(x-u*.5,y+1.8,x-u,y);c.quadraticCurveTo(x-u*.4,y-5,x,y-13);c.fillStyle=k(j%2?'#46694f':'#3b5a45',.85);c.fill()}for(let j=0;j<10;j++){const u=j/10;ell(c,x+Math.sin(j*2.9+1)*10*(1-u*.85),-7-u*33,1.4,1.4,k(['#b0443c','#e0b25a','#d9cbb4'][j%3],.9))}rect(c,x-1.4,-4,2.8,4,k('#6d3a34',.7));{const p=[];for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?1.3:3;p.push([x+Math.cos(a)*r,-46+Math.sin(a)*r])}poly(c,p,'#fff0a8')}o.tree=x;for(const[q,u,v,b]of[[-13,7,'#b0443c','#fff0d0'],[8,8.6,'#4a6a8a','#e0b25a'],[-5,5.6,'#e0b25a','#b0443c']]){rect(c,x+q,-u,u,u,k(v,.8));rect(c,x+q+u/2-.6,-u,1.2,u,k(b,.85));ell(c,x+q+u/2-1.3,-u-.7,1.3,.9,k(b,.85));ell(c,x+q+u/2+1.3,-u-.7,1.3,.9,k(b,.85))}if(big){for(let i=0;i<3;i++){const X=6+i*9,Y=-h+7;round(c,X,Y,4,7.4,1,k(['#b0443c','#5a7a68','#c9973f'][i],.8));round(c,X,Y+5.4,6.6,3.6,1.6,k(['#b0443c','#5a7a68','#c9973f'][i],.8));rect(c,X-.4,Y-.6,4.8,2,k('#fff6e4',.85))}round(c,7,-25,21,25,[7,7,3,3],k('#8a5644',.68));round(c,4,-13,5.6,13,2.4,k('#7a4a3a',.72));round(c,25,-13,5.6,13,2.4,k('#7a4a3a',.72));plaid(c,8.6,-25,7,17,k,'#4a6a5a');round(c,16,-17,8.6,7,2,k('#e6c078',.75))}}];
/* four more rooms, the last in ROOMS: an aquarium, a woodcarver's, a knitter's, an attic with a telescope */
ROOMS.push((c,w,h,k,dk,o)=>{/* nothing is on but the lamp of the tank, which stands on a low cupboard */const big=w>50,a=big?10:3,u=big?52:28,t=25,y=-10,X=a+u/2,Y=y-t/2,W1='#33283a';pictureOn(c,big?w-20:w/2-8,-h+7,14,9,k,2);
 {const q=c.createRadialGradient(X,Y,6,X,Y,u*.55+20);q.addColorStop(0,'rgba(120,215,220,.42)');q.addColorStop(.5,'rgba(90,170,200,.16)');q.addColorStop(1,'rgba(80,150,190,0)');rect(c,0,-h,w,h,q)}
 rect(c,a-2.4,y,u+4.8,-y,W1);rect(c,a-3,y,u+6,1.5,'#54405a');for(let i=0,n=Math.floor(u/14);i<n;i++){rect(c,a+.6+i*u/n,y+2.6,u/n-1.2,5.8,'#43344a');rect(c,a+(i+.5)*u/n-.5,y+4.8,1,1,'#a98a6a')}
 {const q=c.createLinearGradient(0,y-t,0,y);q.addColorStop(0,'#8fdde0');q.addColorStop(.3,'#4fa9b8');q.addColorStop(1,'#2b6c8c');rect(c,a,y-t,u,t,q)}
 for(const[p,z]of big?[[.2,9],[.56,12]]:[[.4,9]])poly(c,[[a+u*p,y-t],[a+u*p+3,y-t],[a+u*p+z,y-2],[a+u*p-2,y-2]],'rgba(220,255,250,.13)');
 for(let i=0;i<u/6-1;i++){const x=a+4+i*6,H=[13,7,16,5,10][i%5],G=['#4f8a5a','#3b7050','#6aa060'][i%3];c.beginPath();c.moveTo(x,y-2);c.quadraticCurveTo(x+(i%2?3:-3),y-2-H*.5,x+(i%2?-1:1),y-2-H);c.strokeStyle=G;c.lineWidth=1.7;c.stroke()}
 rect(c,a,y-3,u,3,'#c9ad80');for(let i=0;i<u/7;i++)ell(c,a+3+i*7,y-2.8,1.7,1.1,['#8f8a94','#b59a78','#6f7484'][i%3]);if(big){/* a small sunken arch */const x=a+u*.7;rect(c,x-4,y-9,2.6,7,'#8f8696');rect(c,x+2,y-9,2.6,7,'#8f8696');rect(c,x-5,y-11,10.6,2.4,'#a39aa8')}
 rect(c,a-1,y-t-2.6,u+2,2.8,W1);rect(c,a+2,y-t+.2,u-4,.9,'#f4ffff');for(const q of[a,a+u-.8])rect(c,q,y-t,.8,t,'rgba(225,250,250,.5)');o.fish=[a,y-t,u]},
(c,w,h,k,dk)=>{/* woodcarver: little animals on the shelf, bells on the beam, tools, shavings */const big=w>50;planks(c,w,h,k,.26);for(let i=0;i<(big?4:2);i++){const x=8+i*(big?9.6:15),Y=-h+5,r=2.6+i%2*.9;line(c,[[x,Y],[x,Y+3]],k('#5a3020',.8),1.4);poly(c,[[x-r*.6,Y+3],[x+r*.6,Y+3],[x+r*1.15,Y+3+r*2],[x-r*1.15,Y+3+r*2]],k('#c9973f',.85));ell(c,x,Y+3+r*2.1,.8,.8,k('#6d4028',.85))}const S=-30;rect(c,3,S,big?42:w-6,1.5,k('#8a5436',.85));const W1=k('#6d3f28',.86);for(let i=0;i<(big?4:2);i++){const x=9+i*(big?10.6:15);if(i%3==0){/* deer */ell(c,x,S-5,3.4,2,W1);for(const q of[-2.4,-1.2,1.2,2.4])rect(c,x+q-.3,S-4,.7,4,W1);line(c,[[x+2.6,S-5.6],[x+4,S-9]],W1,1.3);ell(c,x+4.8,S-9.4,1.4,.9,W1);line(c,[[x+4,S-10],[x+2.8,S-13]],W1,.6);line(c,[[x+4.4,S-10],[x+5.6,S-13]],W1,.6)}else if(i%3==1){ell(c,x,S-2.6,2.6,2.6,W1);ell(c,x,S-6.4,2,1.9,W1);for(const q of[-1.4,1.4])poly(c,[[x+q-.8,S-7.4],[x+q,S-10],[x+q+.8,S-7.4]],W1)}else{poly(c,[[x-3.6,S],[x-3.6,S-5],[x,S-9],[x+3.6,S-5],[x+3.6,S]],W1);rect(c,x-1,S-3.4,2,3.4,'#ffdf9c')}}warmth(c,w*.62,-22,22,.5);rect(c,0,-14,w,2.6,k('#b07a4c',.88));rect(c,3,-11.4,3,11.4,k('#7a4a30',.85));rect(c,w-6,-11.4,3,11.4,k('#7a4a30',.85));line(c,[[w*.62+9,-14],[w*.62+10,-26],[w*.62+2,-30]],dk,1);poly(c,[[w*.62-3,-26],[w*.62,-31],[w*.62+4,-30],[w*.62+4,-25]],k('#5a7a68',.85));{const X=w*.62-2;ell(c,X,-17,3.6,3.2,W1);ell(c,X+.6,-21.4,2.5,2.4,W1);for(const q of[-1.2,2.4])poly(c,[[X+q-.9,-22.6],[X+q,-26],[X+q+.9,-22.6]],W1)}for(let i=0;i<7;i++)ell(c,w*.35+i*3,-14.4+i%2*.4,1.4,.7,k('#f0d0a0',.8));if(big){for(let i=0;i<4;i++){line(c,[[52+i*4.6,S-12],[52+i*4.6,S-5]],k('#8a8f98',.8),.9);round(c,51+i*4.6,S-5,2,5,.8,k('#8a5434',.85))}rect(c,50,S-8,19,1.2,k('#7a4a30',.8));for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){ell(c,14+i*5+j*2.5,-2.6-j*4.2,2.4,2.2,k('#c99a68',.85));ell(c,14+i*5+j*2.5,-2.6-j*4.2,1.2,1.1,k('#a5744c',.8))}}},
(c,w,h,k,dk)=>{/* knitting: jumpers on a line, a wall of yarn, a basket and a half-made scarf */const big=w>50;planks(c,w,h,k,.14);line(c,[[1,-h+8],[w-1,-h+9]],dk,.5);for(let i=0;i<(big?3:1);i++)knit(c,(big?12:12)+i*20,-h+8.4,.94,k,['#b0443c','#4a6a8a','#5f7f5c'][i]);const X=big?44:20,u=big?25:13,V=['#b0443c','#e0b25a','#5a7a8c','#8a5a78','#6d7f5a','#d98a6a','#f0e2c8'];rect(c,X-1,-30,u+2,30,k('#7a4a30',.8));for(let j=0;j<3;j++)for(let i=0;i<u/6.4-.4;i++){const x=X+3+i*6.3,y=-25.4+j*9.6;rect(c,x-2.8,y-4,5.6,8,k('#4a2c24',.55));ell(c,x,y+1,2.7,2.6,k(V[(i*2+j*3)%7],.82));line(c,[[x-1.8,y],[x+1.6,y+2]],k('#fff6e4',.5),.4);line(c,[[x-1,y-1],[x+2,y+.8]],k('#fff6e4',.5),.4)}if(big){warmth(c,16,-20,20,.35);round(c,8,-24,20,24,[7,7,3,3],k('#8a5644',.75));round(c,5,-12,5.4,12,2.4,k('#7a4a3a',.78));round(c,26,-12,5.4,12,2.4,k('#7a4a3a',.78));for(let j=0;j<7;j++)rect(c,14+Math.sin(j)*.4,-15+j*2.4,7,2.2,k(j%2?'#e0b25a':'#b0443c',.82));line(c,[[12,-18],[23,-14]],k('#fbf1dc',.9),.8);line(c,[[23,-18],[12,-14]],k('#fbf1dc',.9),.8)}poly(c,[[big?33:4,-7],[big?43:15,-7],[big?41.6:13.6,0],[big?34.4:5.4,0]],k('#b98a5a',.85));for(let i=0;i<3;i++)ell(c,(big?35.4:6.4)+i*2.9,-7.8-i%2,2.2,2,k(V[i*2],.85))},
(c,w,h,k,dk)=>{/* under the roof: slanting beams, a telescope, cushions, a paper moon */const big=w>50;planks(c,w,h,k,.2);for(const q of[0,1]){const a=q?w:0,b=q?-1:1;poly(c,[[a,-h],[a+b*w*.34,-h],[a,-h*.42]],k('#4a2c34',.5));line(c,[[a+b*w*.36,-h],[a,-h*.4]],k('#7a4a30',.85),3)}{const X=w/2,Y=-h*.74;warmth(c,X,Y,17,.6);line(c,[[X,-h],[X,Y-5]],dk,.5);ell(c,X,Y,5.4,5.4,'#fff0c0');for(const[q,u,r]of[[-1.8,-1,1.2],[1.6,1.6,1.5],[1.4,-2.4,.8]])ell(c,X+q,Y+u,r,r,'#f0d596');for(let i=0;i<5;i++){const a=X+(i-2)*(big?9:5);if(i==2)continue;line(c,[[a,-h],[a,-h+9+i%2*5]],dk,.35);ell(c,a,-h+10+i%2*5,1.1,1.1,'#fff3c4')}}const x=big?54:23;for(const q of[-7,0,7])line(c,[[x,-19],[x+q,0]],k('#8a5a3c',.88),1.2);c.save();c.translate(x,-21);c.rotate(-.5);round(c,-11,-2.4,17,4.8,1.6,k('#b98a3c',.88));round(c,5,-3,6,6,1.4,k('#8a5a2c',.88));rect(c,-13,-1.4,3,2.8,k('#5a3a30',.88));c.restore();if(big){books(c,4,-1,14,k,7);round(c,9,-10,18,7,3,k('#4a6a8a',.75));round(c,20,-8,18,8,3.4,k('#b0443c',.72));round(c,26,-14,13,7.6,3,k('#e0b25a',.75));catNap(c,17,-9.6,k);wax(c,43,0,6,k)}else{round(c,2,-7,16,7,3,k('#b0443c',.72));round(c,4,-12,11,6,2.6,k('#4a6a8a',.75))}});
const KX=ROOMS.length-4;
/* what a window holds is decided once, from its own number, so a house keeps its rooms */
let lastRoom=0,hearths=1,tanks=0;/* one aquarium in the whole town is a find, four are a shop */const lately=[];/* the last rooms given out: neighbours should differ */function furnish(w){const n=w.no=1+Math.floor((w.r*7919%1)*2e9),far=w.s<.7;keep(n,()=>{const deck=far?[0,1,3,5,0,1]:[0,1,2,3,4,5,7,8,9,10,11,0,1,2,4,5,7];let k=pick(far?deck:[...deck,6,6,6,KX,KX,KX+1,KX+1,KX+2,KX+2,KX+3,KX+3].filter(q=>!lately.includes(q)));if(k==lastRoom)k=pick(deck.filter(q=>q!=k));if(k==KX&&tanks++)k=KX+1+n%3;if(!far&&R()<.09&&hearths<2){k=6;w.hearth=hearths++}if(w.home){k=6;w.hearth=1}w.kind=lastRoom=k;if(!far){lately.push(k);if(lately.length>7)lately.shift()}w.paper=pick(TINT);w.drape=pick([0,0,0,1,2,3]);w.cloth=pick(['#c0694a','#a5584a','#c99a5c','#7f8f86','#b98a90']);const l=R();w.str=!far&&l<.26?1+Math.floor(l/.26*3):0;if(w.home||k==KX){w.str=0;w.drape=3}});
 /* small far windows stay still; in near ones lights, steam and fire move */
 w.dim=!far&&w.kind!=KX&&!w.hearth&&!w.tv&&w.no*31%100<34?.3+w.no%9*.035:0;w.live=!far&&(w.kind==KX||w.str==1||w.str==2||w.kind==6||w.kind==11||w.kind==2)}
function curtains(c,w,col){const{x,y,s,h}=w,W0=w.w,q=w.cloth||'#c0694a',d=s>.55?w.drape:0,al=w.lv;
 if(d==1){/* roller blind, half down */const u=h*(.16+(w.cur*7%1)*.2);c.globalAlpha=al*.86;rect(c,x,y,W0,u,mix(col,q,.38));for(let i=1;i<5;i++)rect(c,x,y+u*i/5,W0,.6*s,mix(col,'#8f4a3c',.4));rect(c,x,y+u,W0,1.6*s,mix(col,'#7a3d38',.6));c.globalAlpha=al*.96;return}
 if(d==2){/* café curtain on a rod */const t=y+h*.6;c.globalAlpha=al*.72;c.beginPath();c.moveTo(x,t);c.lineTo(x+W0,t);c.lineTo(x+W0,y+h);c.lineTo(x,y+h);c.fillStyle=mix(col,'#fff2da',.6);c.fill();for(let i=0;i<W0/(4*s);i++)rect(c,x+i*4*s,t,1*s,h*.4,mix(col,q,.3));c.globalAlpha=al*.96;rect(c,x,t-1*s,W0,1.4*s,mix(col,'#7a3d38',.7));return}
 const u0=w.cur;for(const k of[0,1]){const a=k?x+W0:x,b=k?-1:1,z=(d==3?.13:u0<.5?.3:.2)*(w.p?.6:1);c.beginPath();c.moveTo(a,y);c.lineTo(a+b*W0*z,y);c.quadraticCurveTo(a+b*W0*z*.8,y+h*.5,a+b*W0*z*.3,y+h);c.lineTo(a,y+h);c.globalAlpha=al*.7;c.fillStyle=mix(col,q,.42);c.fill();c.globalAlpha=al*.96;for(let i=1;i<3;i++)line(c,[[a+b*W0*z*i/3,y],[a+b*W0*z*i/8,y+h]],mix(col,'#8f4a3c',.5),.6*s)}}
/* lights on the inside of the glass: a swag, a frame of bulbs or a paper star */
function inLights(c,w){const{x,y,s,h}=w,W0=w.w,a0=c.globalAlpha;const bulb=(X,Y,i)=>{const t=.5+.5*Math.sin(T*1.1+i*2.1+w.r*50),q=w.str==2?'#ffe2a4':MIXED[i%5];c.globalAlpha=a0*(.18+.2*t);ell(c,X,Y,3.4*s,3.4*s,q);c.globalAlpha=a0*(.65+.35*t);ell(c,X,Y,1.25*s,1.35*s,mix(q,'#fffaf0',.35))};
 if(w.str==3){const X=x+W0/2,Y=y+h*.4,r=8*s;line(c,[[X,y],[X,Y]],'#6d3a34',.6*s);c.globalAlpha=a0*.3;ell(c,X,Y,r*1.7,r*1.7,'#ffd08a');c.globalAlpha=a0;for(const[k,q]of[[1,'#ffe7ae'],[.55,'#fff8e2']]){c.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,u=(i%2?r*.42:r)*k;c.lineTo(X+Math.cos(a)*u,Y+Math.sin(a)*u)}c.closePath();c.fillStyle=q;c.fill()}return}
 const n=w.p?2:1,m=w.p?8:7;c.globalAlpha=a0*.7;for(let i=0;i<n;i++){c.beginPath();c.moveTo(x+W0*i/n,y+3*s);c.quadraticCurveTo(x+W0*(i+.5)/n,y+21*s,x+W0*(i+1)/n,y+3*s);c.strokeStyle='#5a3a3a';c.lineWidth=.6*s;c.stroke();}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const t=(j+.5)/m;bulb(x+W0*(i+t)/n,y+3*s+36*s*t*(1-t),i*m+j)}c.globalAlpha=a0}
/* firelight: the corners fall dark, the hearth throws warm light over the floor and the wall */
function fireLight(c,w){const{x,y,s,h}=w,[X,u]=w.fire,fx=x+X*s,fy=y+h-9*s,q=.93+.07*Math.sin(T*6.1)*Math.sin(T*2.3+1),d=c.createRadialGradient(fx,fy,6*s,fx,fy,54*s);d.addColorStop(0,'rgba(58,22,34,0)');d.addColorStop(.4,'rgba(58,22,34,.2)');d.addColorStop(1,'rgba(58,22,34,.62)');rect(c,x,y,w.w,h,d);
 c.save();c.globalCompositeOperation='lighter';const l=c.createRadialGradient(fx,fy,2*s,fx,fy,40*s*q);l.addColorStop(0,'rgba(255,150,60,.62)');l.addColorStop(.35,'rgba(240,110,40,.26)');l.addColorStop(1,'rgba(220,90,40,0)');rect(c,x,y,w.w,h,l);c.restore()}
/* things that never stand still: a fire, a kettle, the tree's lights */
function roomAlive(c,w){const{x,y,s,h}=w;c.save();c.translate(x,y+h);c.scale(s,s);const a0=c.globalAlpha;
 if(w.fire){const[X,u]=w.fire;for(let i=0;i<4;i++){const f=(.6+.4*Math.sin(T*(6+i*1.3)+i*2+w.r*30))*(w.hearth?1.25:1),q=X+(i-1.5)*u*.42;poly(c,[[q-u*.36,-1],[q+Math.sin(T*4+i)*1.2,-4-9*f],[q+u*.36,-1]],['#f08a3c','#ffc04f','#ffd982','#f29a44'][i])}c.globalAlpha=a0*(.16+.08*Math.sin(T*7+w.r*9));ell(c,X,-8,20,15,'#ffb050')}
 if(w.steam&&w.kind==2)for(let j=0;j<3;j++){const z=(T*.3+j/3)%1;c.globalAlpha=a0*(1-z)*.5;ell(c,w.steam[0]+Math.sin(z*5+j)*2,w.steam[1]-z*14,1.4+z*2.6,1.4+z*2.2,'#fff6e4')}
 if(w.fish){const[X,Y,u]=w.fish;for(let j=0;j<(u>40?5:3);j++){const a=T*(.2+j*.06)+j*2+w.r*30,q=X+u/2+Math.sin(a)*(u/2-5),d=Math.cos(a)<0?-1:1,b=Y+5+j*3.4+Math.sin(T*.7+j)*.8,f=['#f08a4a','#ffd070','#e8605a','#d9ecf2','#f0a06a'][j];ell(c,q,b,2.2,1.2,f);poly(c,[[q-d*1.7,b],[q-d*4,b-1.5],[q-d*4,b+1.5]],f)}for(let j=0;j<3;j++){const z=(T*.4+j/3)%1;c.globalAlpha=a0*(1-z)*.7;ell(c,X+u*.82+Math.sin(z*9+j),Y+21-z*18,.8,.8,'#e8f8f8')}c.globalAlpha=a0}
 if(w.tree)for(let j=0;j<13;j++){c.globalAlpha=a0*(.45+.55*Math.sin(T*1.6+j*2.2));const u=j/13;ell(c,w.tree+Math.sin(j*2.4)*11*(1-u*.85),-6-u*36,1.2,1.2,['#ffe9a8','#f08a6a','#a9d0e8'][j%3])}c.restore()}
/* small scenes in the ordinary windows */
/* gloom < 1: a figure behind an unlit window, seen only by the light of the street */
let gloom=1;const taken=w=>w.seat!=null&&!!F[w.seat].name;
const MANE=['#3b2d3d','#6a3a2a','#a8643a','#2a2430','#c79a5e','#9a939a','#8a3f30','#55402f'];let manN=0;/* who stands there: hair by the event and the colour of the coat */
function fig(c,x,y,s,col,dk,cloth,lean=0){const hq=manN+cloth.charCodeAt(2)*3+cloth.charCodeAt(5),hs=(hq*7>>1)%7,hc=gloom<1?mix(dk,'#3b2d3d',.55):mix(dk,MANE[hq%8],.72);c.save();c.translate(x,y);c.rotate(lean);c.scale(s,s);if(hs==1)round(c,-7,-37,14,17,5,hc);else if(hs==2)round(c,-6.6,-37,13,12,5,hc);else if(hs==3)ell(c,-3.6,-39,3.2,3,hc);else if(hs==4)for(let i=0;i<9;i++){const a=Math.PI*(.88+i*.155);ell(c,Math.cos(a)*5.6,-33.6+Math.sin(a)*5.2,2.7,2.6,hc)}else if(hs==5){c.beginPath();c.moveTo(-3,-38);c.quadraticCurveTo(-12,-37,-10,-22);c.quadraticCurveTo(-7,-28,-3,-31);c.closePath();c.fillStyle=hc;c.fill()}c.beginPath();c.moveTo(-3,-24);c.quadraticCurveTo(-10,-22,-10,-8);c.lineTo(-9,14);c.lineTo(9,14);c.lineTo(10,-8);c.quadraticCurveTo(10,-22,3,-24);c.closePath();c.fillStyle=mix(dk,cloth,.5*gloom);c.fill();rect(c,-2,-28,4,6,mix(col,'#a8694f',.6*gloom));ell(c,0,-32,4.7,5.5,mix(col,'#c08463',.6*gloom));if(hs==6){ell(c,-4.3,-32,1.3,2.6,hc);c.beginPath();c.ellipse(0,-30.4,4.6,4.3,0,0,Math.PI);c.closePath();c.fillStyle=hc;c.fill()}else{c.beginPath();c.arc(0,-33.4,5.3,Math.PI*.92,TAU*1.04);c.closePath();c.fillStyle=hc;c.fill()}c.restore()}
/* longer scenes for the lit rooms; the room decides which ones fit (FIT). Units and origin as in ROOMS; people walk in, do their thing and leave */
const FIT={0:['read','violin'],1:['read','read'],2:['cook','cook'],3:['read','heart'],4:['water','water'],5:['cake','read'],7:['paint','paint'],8:['piano','piano'],9:['kids','kids'],10:['heart','kids'],11:['dress','dress'],12:['read','heart'],6:['read','violin'],13:['walk','stand'],14:['read','read'],15:['read','heart']},SPAN={read:[40,90],violin:[28,55],cook:[24,45],heart:[18,28],water:[16,28],cake:[17,22],paint:[34,65],piano:[28,55],kids:[10,18],dress:[18,30],candle:[9,15]};
function roomLife(c,w,col,dk){const e=w.ev,t=e.t,W0=w.w/w.s,i=ss(0,2.4,t)*(1-ss(e.dur-2.4,e.dur,t)),on=i>.98,big=W0>50,k=(q,a=.6)=>mix(col,q,a),ink2=mix(dk,'#3b2d3d',.5);c.save();c.translate(w.x,w.y+w.h);c.scale(w.s,w.s);const a0=c.globalAlpha,step=on?0:-Math.abs(Math.sin(t*5))*1.2;
 const who=(X,z,cloth,lean=0,dy=0)=>{const from=X>W0/2?W0+12:-12;fig(c,from+(X-from)*i,dy+step,z,col,dk,cloth,lean)},arm=(p,cloth=e.c)=>{if(on){line(c,p,mix(dk,cloth,.5),3.2);const q=p[p.length-1];ell(c,q[0],q[1],1.5,1.4,k('#c08463'))}};
 const note=(X,Y,q)=>{const z=(t*.3+q)%1,a=X+Math.sin(z*6+q*9)*3+z*7,b=Y-z*20;c.globalAlpha=a0*i*(1-z)*Math.min(1,z*5);ell(c,a,b,1.8,1.3,ink2);line(c,[[a+1.5,b],[a+1.5,b-5.6],[a+4,b-4.4]],ink2,.8);c.globalAlpha=a0};
 ({read(){const X=!big?15:w.kind==1?52:w.kind==6?13:w.kind==KX+2?18:26;who(X,.95,e.c,.04+Math.sin(t*.5)*.01,1);if(on){const f=(t*.13)%1,Y=-13+Math.sin(t*.8)*.4;arm([[X-6,-13],[X-1,-7],[X+5,Y+2]]);poly(c,[[X+2,Y],[X+8,Y+2],[X+8,Y-7],[X+2,Y-9]],k('#fff6e0',.9));poly(c,[[X+8,Y+2],[X+14,Y],[X+14,Y-9],[X+8,Y-7]],k('#f0e0c0',.85));line(c,[[X+2,Y+.6],[X+8,Y+2.6],[X+14,Y+.6]],k('#8a4a40',.8),1.2);if(f<.1){const u=6*Math.cos(f*10*Math.PI);poly(c,[[X+8,Y+2],[X+8+u,Y],[X+8+u,Y-10],[X+8,Y-7]],k('#ffffff',.9))}}},
 violin(){const X=big?36:17,b=Math.sin(t*2.7);who(X,1,e.c,Math.sin(t*.9)*.035);if(on){c.save();c.translate(X+4,-24);c.rotate(-.32);ell(c,3,0,4.6,2.7,k('#a0522d',.85));ell(c,8,0,3.2,2.1,k('#a0522d',.85));line(c,[[10,0],[19,-1]],k('#4a2c2c',.85),1.2);c.restore();arm([[X-7,-17],[X-3,-10],[X+7+b*3,-19-b*1.2]]);line(c,[[X+4+b*5,-32],[X+12+b*5,-14]],k('#5a3a30',.9),.8);for(const q of[0,.37,.71])note(X+12,-32,q)}},
 cook(){const P=W0*.7,X=big?P-17:P-14,a=t*2.6;who(X,.98,e.c,.03);if(on){arm([[X+7,-16],[X+10,-20],[P-3+Math.cos(a)*1.6,-28]]);line(c,[[P-3+Math.cos(a)*1.6,-28.6],[P+Math.cos(a)*2.4,-22+Math.sin(a)*.6]],k('#8a5a3c',.85),1.2);rect(c,X-7,-13,12,14,k('#f6ead2',.75));for(let j=0;j<3;j++){const z=(t*.35+j/3)%1;c.globalAlpha=a0*(1-z)*.45;ell(c,P+Math.sin(z*5+j)*3,-25-z*17,1.8+z*3.4,1.6+z*2.8,'#fff6e4')}c.globalAlpha=a0}},
 water(){const X0=big?14+(W0-34)*(.5-.5*Math.cos(cl((t-2.4)/(e.dur-4.8))*Math.PI)):9;who(on?X0:t<3?(big?14:9):W0-20,.96,e.c,.03+(on?Math.sin(t*1.1)*.012:0));if(on){const X=X0+13,tip=Math.sin(t*.9)>-.4;arm([[X0+6,-17],[X-4,-24]]);c.save();c.translate(X,-27);c.rotate(tip?.42:.05);round(c,-5,-3,8,6.4,1.4,k('#4d7f86',.85));line(c,[[3,1],[9,-3]],k('#4d7f86',.85),1.4);c.beginPath();c.arc(-1.4,-3.4,3,Math.PI,0);c.strokeStyle=k('#4d7f86',.85);c.lineWidth=1;c.stroke();c.restore();if(tip)for(let j=0;j<5;j++){const z=(t*1.9+j/5)%1;c.globalAlpha=a0*(1-z*.5);ell(c,X+9.6+z*2+j%2,-26+z*9,.55,1.1,'#d9ecf2')}c.globalAlpha=a0}},
 paint(){const P=big?46:18,X=big?P-20:P-13,u=Math.floor(t*.9),n=Math.min(12,Math.floor((t-2.4)/3)),j=v=>(v*7.31)%1;who(X,.98,e.c,.02);if(on){for(let q=0;q<n;q++)ell(c,P-7+j(q+1)*15,-30+j(q+4.4)*12,1.5,1.1,['#c9573f','#e0b25a','#5a8a7a','#6a7fb0'][q%4]);const bx=P-8+j(u+2)*11,by=-30+j(u+5)*11+Math.sin(t*6)*.9;arm([[X+7,-17],[X+10,-14],[bx-4,by+3]]);line(c,[[bx-4,by+3],[bx,by]],k('#5a3a30',.9),.9);ell(c,X-5,-8,5,3.4,k('#b98a5c',.85));for(let q=0;q<3;q++)ell(c,X-8+q*2.8,-9+q%2,1,.8,['#c9573f','#e0b25a','#5a8a7a'][q])}},
 piano(){const X=big?30:14;who(X,.95,e.c,Math.sin(t*.8)*.05,3);if(on){for(const q of[0,1]){const h2=Math.sin(t*(q?7:5.3)+q*2)*1.1;arm([[X+(q?6:-6),-14],[X+(q?11:-9),-9],[X+(q?10:-7)+Math.sin(t*(.7+q*.2)+q)*4,-13.6+h2]])}for(const q of[.1,.45,.8])note(X+13,-34,q)}},
 kids(){for(const q of[0,1]){const a=t*1.5+q*1.3,X=W0/2+Math.sin(a)*(W0*.36),up2=Math.abs(Math.sin(t*4.4+q*1.7))*4.5;fig(c,X+(1-i)*(q?W0:-W0),9-up2,.62,col,dk,q?'#c9573f':'#5a8aa0',Math.cos(a)*.08);if(!q&&on)line(c,[[X+4,-7-up2],[X+8,-19-up2]],mix(dk,'#5a8aa0',.5),2.2)}if(on){const X=W0/2+Math.sin(t*1.5)*(W0*.36)+9,Y=-24-Math.abs(Math.sin(t*4.4))*4.5;ell(c,X,Y-5,4.4,5.2,k('#d9604a',.85));line(c,[[X,Y],[X-1,Y+5]],ink2,.5)}},
 dress(){const X=(w.tree??(big?50:19))-(big?17:12),q0=Math.max(0,t-2.4)/3.6,n=Math.min(5,Math.floor(q0)),f=q0%1,P=[[7,-14],[13,-26],[21,-18],[15,-37],[19,-9]].map(([a,b])=>[X+a+(big?0:-3),b]);who(X,.96,e.c,.03);if(on){const C=['#e0533f','#ffd65c','#7fb4dc','#f0906c','#fff0c4'];for(let q=0;q<n;q++)ell(c,P[q][0],P[q][1],2,2.1,C[q]);if(n<5){const z=ss(.1,.7,f),[a,b]=P[n],hx=X+4+(a-X-4)*z,hy=-8+(b+8)*z;arm([[X+6,-17],[X+8+(hx-X-8)*.5,(hy-15)/2],[hx-2,hy]]);ell(c,hx,hy,2,2.1,C[n])}}},
 cake(){const X=W0/2,blow=t>e.dur*.62;for(const q of[-1,1])who(X+q*(big?19:12),q>0?.95:.86,q>0?e.c:'#a5524a',q*(blow&&t<e.dur*.7?-.2:-.05),2);if(on){if(blow)for(const q of[-1,1]){const h2=Math.abs(Math.sin(t*7))*2.4,a=X+q*(big?12:8);arm([[X+q*(big?15:10),-15],[a+q*h2*.4,-20]],q>0?e.c:'#a5524a')}rect(c,X-8,-22,16,7,k('#f6e2d0',.92));rect(c,X-8,-19,16,1.6,k('#c9605a',.85));for(let j=0;j<5;j++){const a=X-6+j*3;rect(c,a-.4,-26,.9,4,'#f3e8cf');if(!blow){const f=.8+.2*Math.sin(t*9+j*2);c.globalAlpha=a0*.25;ell(c,a,-28,3.4,3.4,'#ffc860');c.globalAlpha=a0;ell(c,a,-27.6,.8,1.6*f,'#fff0b0')}else{const z=(t-e.dur*.62)*.5;if(z<1){c.globalAlpha=a0*(1-z)*.5;ell(c,a+Math.sin(z*7+j)*1.6,-28-z*12,1+z*1.6,1+z*1.6,'#f4ece4');c.globalAlpha=a0}}}}},
 heart(){const X=big?30:15,Y=-24,n=ss(3.4,9,t);who(X-8,.74,e.c,.05,5);if(on){c.globalAlpha=a0*.34*ss(2.4,3.8,t);ell(c,X+6,Y-1,9.5,9,'#f6f8ff');c.globalAlpha=a0;const H=q=>{const a=q*TAU;return[X+6+6*Math.sin(a)**3,Y-1-(5*Math.cos(a)-2*Math.cos(2*a)-.8*Math.cos(3*a)-.4*Math.cos(4*a))]};const p=[];for(let q=0;q<=n*30;q++)p.push(H(q/30));if(p.length>1)line(c,p,k('#8a4a40',.75),1.5);const[a,b]=H(Math.min(1,n));if(n<1)arm([[X-3,-9],[X-1,-10],[a,b]])}},
 /* somebody crosses a dark room with a candle */
 candle(){const z=t/e.dur,q=e.d>0?z:1-z,X=-10+(W0+20)*q,m=e.d,f=.9+.1*Math.sin(t*11)*Math.sin(t*5.3),l=c.createRadialGradient(X+m*10,-24,1,X+m*10,-24,34*f);l.addColorStop(0,'rgba(255,196,110,.75)');l.addColorStop(.35,'rgba(240,150,70,.3)');l.addColorStop(1,'rgba(220,120,60,0)');fig(c,X,-Math.abs(Math.sin(t*3.4))*.9,1,mix(col,'#c98a50',.35),mix(dk,'#7a4a3a',.35),e.c);c.fillStyle=l;c.fillRect(X-30,-64,80,66);line(c,[[X+m*5,-14],[X+m*10,-17]],mix(dk,e.c,.35),3);rect(c,X+m*10-.8,-22,1.6,5,'#f3e8cf');ell(c,X+m*10,-24,1,2*f,'#fff3c0')}})[e.k]?.();c.restore()}
function roomEvent(c,w,col,dk){manN=w.ev.n|0;if(SPAN[w.ev.k])return roomLife(c,w,col,dk);const{x,y,h,s}=w,W0=w.w,e=w.ev,z=e.t/e.dur,b=y+h,k=e.k;
 if(k=='walk'){const q=e.d>0?z:1-z;fig(c,x+W0*(-.25+1.5*q),b-Math.abs(Math.sin(e.t*5))*1.2*s,s,col,dk,e.c)}
 else if(k=='stand'){const i=ss(0,.14,z)*(1-ss(.86,1,z)),X=x+W0*(e.d>0?1.25:-.25);fig(c,X+(x+W0*(.5+e.o)-X)*i,b+Math.sin(e.t*1.4)*.5*s,s,col,dk,e.c,Math.sin(e.t*.7)*.02);if(i>.95&&Math.sin(e.t*.6)>.5)line(c,[[x+W0*(.5+e.o)+7*s,b-14*s],[x+W0*(.5+e.o)+12*s,b-26*s],[x+W0*(.5+e.o)+11*s+Math.sin(e.t*9)*2.4*s,b-37*s]],mix(dk,e.c,.5*gloom),3.4*s)}
 else if(k=='talk'){/* two people come to the window and chat, hardly moving */const i=ss(0,.16,z)*(1-ss(.84,1,z));for(const q of[0,1]){const m=q?1:-1,X=x+W0*(.5+m*(w.p?.13:.2)),from=x+W0*(.5+m*.85),on=Math.sin(e.t*.45+q*Math.PI)>.2,l=Math.sin(e.t*.6+q*2)*.012-m*.02;fig(c,from+(X-from)*i,b+Math.sin(e.t*1.1+q*2)*.3*s,s*(q?.92:.98),col,dk,q?'#a5524a':e.c,l);if(i>.97&&on)line(c,[[X-m*6*s,b-15*s],[X-m*9*s,b-(20+Math.sin(e.t*1.7)*1.6)*s]],mix(dk,q?'#a5524a':e.c,.55),3*s)}}
 else if(k=='tv'){const f=.5+.5*Math.sin(e.t*7.3)*Math.sin(e.t*3.1+1);c.save();c.globalAlpha*=(.2+.34*f)*cl(Math.min(e.t,e.dur-e.t));rect(c,x,y,W0,h,'#8fb2e6');c.restore()}
 else if(k=='tree'){const X=x+W0*(w.p?.66:.55),i=cl(Math.min(e.t,e.dur-e.t)*.8);c.save();c.globalAlpha*=i;for(let j=0;j<4;j++)poly(c,[[X-(10-j*2)*s,b-(4+j*7)*s],[X,b-(18+j*7)*s],[X+(10-j*2)*s,b-(4+j*7)*s]],mix(col,'#3f6350',.8));for(let j=0;j<9;j++)if(Math.sin(e.t*3+j*2.2)>-.2)ell(c,X+Math.sin(j*2.4)*(8-j*.8)*s,b-(6+j*3.4)*s,1.3*s,1.3*s,['#ffe9a8','#f08a6a','#a9d0e8'][j%3]);c.restore()}
 else if(k=='cat'){const X=x+W0*(.5+e.o),u=Math.sin(e.t*1.3),q=mix(dk,'#3b2d3d',.6);c.save();c.translate(X,b);c.scale(s*e.d,s);c.globalAlpha*=cl(Math.min(e.t,e.dur-e.t)*1.5);ell(c,0,-6,6,7,q);ell(c,2,-15,4.4,4,q);poly(c,[[-1.6,-17],[-.4,-22],[2,-18]],q);poly(c,[[2.6,-18],[5,-22],[6,-16.6]],q);c.beginPath();c.moveTo(-5,-1);c.quadraticCurveTo(-13,-1,-12,-9+u*3);c.strokeStyle=q;c.lineWidth=2.2;c.stroke();c.restore()}}
const railOver=(c,w)=>{if(w.bal)rail(c,w.x,w.y,w.w,w.h,w.s,q=>A(q,.25));w.over?.(c)};
function litWin(c,w){const{x,y,s,h}=w,W0=w.w;c.clearRect(x-.5,y-.5,W0+1,h+1);const ev=w.ev;if(w.lv<.01){if(taken(w))return;if(ev&&/stand|cat|candle/.test(ev.k)){c.save();pathW(c,x,y,W0,h,w.arch);c.clip();c.globalAlpha=.7*cl(Math.min(ev.t,ev.dur-ev.t));gloom=ev.k=='candle'?.7:.64;roomEvent(c,w,A('#4a5672'),A('#39435c'));gloom=1;bars(c,x,y,W0,h,s,w.p,A(w.fr));railOver(c,w);c.restore()}else if(w.str&&s>.55){c.save();c.beginPath();c.rect(x,y,W0,h);c.clip();c.globalAlpha=cl(pal.lamp*1.2);inLights(c,w);c.globalAlpha=1;railOver(c,w);c.restore()}return}c.save();c.globalAlpha=w.lv*.96;pathW(c,x,y,W0,h,w.arch);c.clip();
 const near=s>.55;if(near&&w.kind==null)furnish(w);/* the room with the fireplace is lit by the fire; a television leaves a room dim */const cosy=near&&w.kind==6&&w.hearth,tank=near&&w.kind==KX,col=tank?'#34405f':cosy?'#96593f':w.tv?'#7488b4':near?mix(w.col,w.paper,.5):w.col,f=c.createLinearGradient(0,y,0,y+h);f.addColorStop(0,tank?'#232a47':mix(col,'#d08a50',.4));f.addColorStop(.35,sh(col,tank?0:.12));f.addColorStop(1,tank?'#262a44':mix(col,'#b5623f',.5));rect(c,x,y,W0,h,f);
 const dk=mix(col,'#6d3a34',.62);
 if(near){const room=c=>{c.scale(s,s);keep(w.no,()=>ROOMS[w.kind](c,W0/s,h/s,(q,t=.6)=>mix(col,q,t),dk,w))};
  /* while something moves in a room, the room itself is painted once and shown again */if((ev||w.live)&&w.lv>.99){const key=S+'/'+(ev?.k=='water');if(w.pic?.key!=key){const p=w.pic=mkc(Math.ceil(W0*S)+1,Math.ceil(h*S)+1),q=p.getContext('2d');p.key=key;q.setTransform(S,0,0,S,0,h*S);room(q)}c.drawImage(w.pic,x,y,w.pic.width/S,w.pic.height/S)}else{w.pic=null;c.save();c.translate(x,y+h);room(c);c.restore()}
  if(cosy)fireLight(c,w);if(w.live)roomAlive(c,w);if(ev)roomEvent(c,w,col,dk);
  /* only a lamp is on */if(w.dim){const X=x+W0*(.35+w.cur*.3),Y=y+h*.52,d=c.createRadialGradient(X,Y,6*s,X,Y,W0*.35+30*s);d.addColorStop(0,'rgba(60,28,48,0)');d.addColorStop(1,`rgba(44,22,50,${w.dim+.22})`);rect(c,x,y,W0,h,d)}}
 curtains(c,w,col);if(w.str&&near)inLights(c,w);
 if(w.shut>.01)for(const k of[0,1]){const u=W0*.52*w.shut,a=k?x+W0-u:x;c.globalAlpha=w.lv*.9;rect(c,a,y,u,h,mix(col,'#b9674c',.42));for(let i=1;i<5;i++)rect(c,a+u*i/5,y,1.2*s,h,mix(col,'#8f4a3c',.5));c.globalAlpha=w.lv*.96}
 bars(c,x,y,W0,h,s,w.p,mix(w.fr,'#7d4a38',.55));shadeV(c,x,y,W0,5*s,.4);shadeH(c,x,y,3*s,h,.28);railOver(c,w);c.restore()}

const smokes=[];
function chimney(c,L,x,y,s){const w=20*s,h=rr(32,48)*s,col=pick(['#a06a55','#8e6055','#ad7a60']),b=h+34*s;rect(c,x,y-h,w,b,col);for(let j=0;j<b/(4.4*s);j++)for(let i=-1;i<3;i++)rect(c,Math.max(x,x+(i*8+(j%2)*4)*s),y-h+j*4.4*s,6.6*s,3.4*s,sh(col,rr(-.2,.16)));rect(c,x+w,y-h,1,b,col);shadeH(c,x+w*.4,y-h,w*.6,b,0,.45);rect(c,x-3*s,y-h,w+6*s,3*s,sh(col,.1));rect(c,x-2*s,y-h+4*s,w+4*s,2.4*s,sh(col,-.15));
 for(const k of[.08,.55]){poly(c,[[x+w*k,y-h],[x+w*k+1*s,y-h-10*s],[x+w*k+6*s,y-h-10*s],[x+w*k+7*s,y-h]],'#9a5b47');rect(c,x+w*k,y-h-11*s,7*s,2*s,'#7d4438')}snowOn(c,x-3*s,y-h,x+w+3*s,y-h,4*s);if(R()<.62)smokes.push({x:x+w/2,y:y-h-12*s,s,li:L,t:R()})}
const icicles=(c,x,y,w,s)=>{for(let i=x;i<x+w;i+=rr(4,13)*s)if(R()<.7)poly(c,[[i,y],[i+2.4*s,y],[i+1.2*s,y+rr(3,13)*s]],'rgba(226,235,250,.85)')};
/* tiled roof plane between two horizontal edges */
function tiles(c,x0,x1,y,X0,X1,Y,col,s){const p=[[X0,Y],[x0,y],[x1,y],[X1,Y]],e=wash(c,p,col,10,.13),n=Math.round((Y-y)/(7*s));for(let j=0;j<=n;j++){const yy=y+(Y-y)*j/n;for(let i=X0-9;i<X1;i+=9*s){const q=i+(j%2)*4.5*s;c.globalAlpha=rr(.25,.8);c.beginPath();c.moveTo(q,yy-6*s);c.lineTo(q,yy);c.arc(q+4.2*s,yy,4.2*s,Math.PI,0,true);c.lineTo(q+8.4*s,yy-6*s);c.fillStyle=sh(col,rr(-.22,.2));c.fill();c.globalAlpha=.4;c.strokeStyle=sh(col,-.45);c.lineWidth=.8*s;c.stroke()}}c.globalAlpha=1;
 /* drifts: heavy near the ridge, ragged lower down */
 for(let i=0;i<(X1-X0)/(5*s);i++){const v=Math.pow(R(),1.7),yy=y+(Y-y)*v*.8;c.globalAlpha=rr(.5,.95);ell(c,x0+R()*(x1-x0),yy,rr(9,24)*s*(1.1-v*.6),rr(2,6.5)*s,R()<.3?SNOWS:SNOW)}for(let i=0;i<(X1-X0)/(7*s);i++){c.globalAlpha=rr(.5,.9);ell(c,X0+R()*(X1-X0),Y-rr(0,9)*s,rr(8,20)*s,rr(2,5)*s,R()<.3?SNOWS:SNOW)}c.globalAlpha=1;shadeH(c,(X0+X1)/2,y,(X1-X0)/2,Y-y,0,.2);e()}
function dormer(c,L,x,y,s,o){const w=34*s,h=40*s,col=o.col;poly(c,[[x+w,y],[x+w+13*s,y+12*s],[x+w+13*s,y+h],[x+w,y+h+3*s]],'rgba(45,28,62,.35)');rect(c,x-2*s,y-4*s,w+4*s,h+8*s,sh(col,.06));win(c,L,x+7*s,y+5*s,w-14*s,h-10*s,{fr:o.frame,stone:sh(col,.22),s:.62*s});poly(c,[[x-9*s,y-3*s],[x+w/2,y-24*s],[x+w+9*s,y-3*s]],sh(col,-.08));poly(c,[[x+2*s,y-5*s],[x+w/2,y-19*s],[x+w-2*s,y-5*s]],sh(col,.14));ell(c,x+w/2,y-10*s,2.6*s,2.6*s,sh(col,-.4));snowOn(c,x-10*s,y-3*s,x+w/2,y-24*s,5*s);snowOn(c,x+w/2,y-24*s,x+w+10*s,y-3*s,5*s)}

function wallTex(c,o,x,y,w,b,s,col){const h=b-y,m=o.mat;
 const brick=(X,Y,U,V,k)=>{for(let j=0;j<V/(5.2*s);j++)for(let i=-1;i<U/(12*s)+1;i++){const q=X+(i*12+(j%2)*6)*s,a=Math.max(X,q),z=Math.min(X+U,q+10.8*s);if(z>a){c.globalAlpha=k*rr(.35,1);rect(c,a,Y+j*5.2*s,z-a,4.1*s,sh(col,rr(-.3,.12)))}}c.globalAlpha=1};
 if(m=='brick')brick(x,y,w,h,.62);
 else if(m=='stone'){for(let j=0;j<h/(13*s);j++)for(let i=-1;i<w/(27*s)+1;i++){const q=x+(i*27+(j%2)*13)*s;c.globalAlpha=rr(.15,.5);rect(c,q,y+j*13*s,25.8*s,11.8*s,sh(col,rr(-.2,.18)))}c.globalAlpha=1}
 else{for(let i=0;i<(s>.7?5:2);i++){const u=rr(16,42)*s,v=rr(10,34)*s,X=x+R()*(w-u),Y=y+R()*(h-v);c.save();c.beginPath();for(let a=0;a<9;a++){const t=a/9*TAU;c.lineTo(X+u/2+Math.cos(t)*u*rr(.36,.56),Y+v/2+Math.sin(t)*v*rr(.36,.56))}c.closePath();c.clip();rect(c,X-9,Y-9,u+18,v+18,sh(col,-.1));const k=col;col='#b0735a';brick(X-6*s,Y-6*s,u+12*s,v+12*s,.75);col=k;c.restore()}
  if(s>.7)for(let i=0;i<4;i++){let X=x+R()*w,Y=y+R()*h;const p=[[X,Y]];for(let j=0;j<5;j++)p.push([X+=rr(-5,5),Y+=rr(4,11)]);ink(c,p,.7,.3)}}
 for(let i=0;i<w/(9*s);i++){c.globalAlpha=rr(.04,.13);const Y=y+R()*h*.8;rect(c,x+R()*w,Y,rr(2,8)*s,rr(20,80)*s,sh(col,-.6))}c.globalAlpha=1}
function house(c,L,o){const{x,w,base,s}=o,col=o.col,fl=o.floors,fh=o.fh*s,sp=o.shop?116*s:12*s,top=base-fl*fh-sp,rh=(o.rh||105)*s,mx=x+w/2,mans=o.type=='mans',stone=o.stone||sh(col,.34);
 for(let i=0;i<(o.ch||1);i++)chimney(c,L,x+w*(mans?[o.chx??.14,.78][i]:pick([.1,.82])),top-rh*(mans?1:.12),s);
 L.ridges.push(mans?[x+w*.1,x+w*.8,top-rh,s]:[mx-w*.16,mx+w*.12,top-rh*({step:1.05,gable:1.15,bell:1.1}[o.type]??1),s]);
 const half=(f,n)=>{const l=[];for(let i=0;i<=n;i++)l.push(f(i/n));return[[x,base],[x,top],...l,...l.slice().reverse().map(([a,b])=>[2*mx-a,b]),[x+w,top],[x+w,base]]};
 let steps=[];if(o.type=='step'){for(let i=0;i<5;i++){const a=x+w*.084*i,y=top-rh*(i+1)/5*1.05;steps.push([a,y],[a+w*.084,y])}}
 const face=o.type=='step'?[[x,base],[x,top],...steps,...steps.slice().reverse().map(([a,b])=>[2*mx-a,b]),[x+w,top],[x+w,base]]:o.type=='gable'?[[x,base],[x,top],[mx,top-rh*1.15],[x+w,top],[x+w,base]]:o.type=='bell'?half(t=>[x+w*.03+w*.36*(.5-.5*Math.cos(t*Math.PI)),top-rh*1.1*t],12):[[x,base],[x,top],[x+w,top],[x+w,base]];
 if(mans)tiles(c,x+w*.08,x+w*.92,top-rh,x-6*s,x+w+6*s,top,o.roof,s);
 const e=wash(c,face,col,16,.09);wallTex(c,o,x,mans?top:top-rh*1.15,w,base-(o.shop?sp:0),s,col);
 /* timber frame */
 if(o.mat=='timber'){const b='#6a4a3c',B=(p,k=7)=>{line(c,p.map(q=>[q[0]+1.6*s,q[1]+1.6*s]),'rgba(45,28,62,.25)',k*s);line(c,p,b,k*s);line(c,p.map(q=>[q[0]-1.5*s,q[1]-1.5*s]),sh(b,.14),1.2*s)};for(let i=0;i<=fl;i++)B([[x,top+i*fh],[x+w,top+i*fh]],8);for(const k of o.posts||[0.02,.29,.71,.98])B([[x+w*k,top],[x+w*k,base-sp]]);if(o.type=='gable'){B([[mx,top-rh*1.1],[mx,top-rh*.55]]);B([[x+w*.2,top-rh*.42],[x+w*.8,top-rh*.42]]);B([[x+w*.14,top],[x+w*.34,top-rh*.42]],5);B([[x+w*.86,top],[x+w*.66,top-rh*.42]],5)}for(let i=0;i<fl;i++){B([[x+w*.03,top+(i+1)*fh],[x+w*.1,top+i*fh+fh*.12]],4);B([[x+w*.97,top+(i+1)*fh],[x+w*.9,top+i*fh+fh*.12]],4)}}
 shadeH(c,x+w*.7,top-rh*1.2,w*.3,base-top+rh*1.2,0,.24);shadeH(c,x,top,7*s,base-top,.22);
 if(mans)shadeV(c,x,top,w,30*s,.45);e();
 if(o.mat!='timber'&&s>.6)for(let i=0;i<(base-sp-top)/(11*s);i++)for(const k of[0,1]){const u=(i%2?9:14)*s;rect(c,k?x+w-u:x,top+i*11*s,u,10*s,sh(stone,rr(-.12,.06)));}
 if(o.mat!='timber')for(let i=0;i<fl;i++){const y=base-sp-i*fh;rect(c,x,y-4*s,w,3*s,sh(stone,.12));rect(c,x,y-1*s,w,2.6*s,sh(stone,-.12));shadeV(c,x,y+1.6*s,w,8*s,.3)}
 /* windows: every floor uses the same columns */
 const cols=(o.cols||'s'.repeat(Math.max(2,Math.round(w/(64*s))))).split(''),cw=cols.map(k=>(k=='p'?72:34)*s),gap=(w-cw.reduce((a,b)=>a+b))/(cols.length+1);
 for(let i=0;i<fl;i++){const y=base-sp-(i+1)*fh,hh=o.shop?61:fh*.56;let px=x+gap,pi=0;cols.forEach((k,j)=>{const q=k=='p'?(o.fr||[]).find(q=>q[1]==i&&(q[2]||0)==pi):0;if(k=='p')pi++;const wo={p:k=='p',s,fr:o.frame,stone,head:o.head?.[i%o.head.length]??0,shut:o.shut,box:o.box&&R()<.55,bal:o.bal==i&&(k=='p'||cols.length<3),fairy:o.fairy?.[j],arch:o.arch&&k!='p'};if(q){wo.seat=q[0]>9?2:1;wo.no=q[0];seats[q[0]]={x:px,y:y+21*s,w:cw[j],h:hh,fr:o.frame||'#e6dac6'}}win(c,L,px,y+21*s,cw[j],hh,wo);px+=cw[j]+gap})}
 if(mans){const n=Math.max(1,Math.round(w/(92*s)));for(let j=0;j<n;j++)dormer(c,L,x+w*(j+.5)/n-17*s,top-rh*.6,s,o);snowOn(c,x+w*.08,top-rh,x+w*.92,top-rh,9*s);rect(c,x-8*s,top-3*s,w+16*s,5*s,sh(stone,.15));for(let i=0;i<w/(9*s);i++)rect(c,x+i*9*s,top+2*s,4.4*s,5*s,sh(stone,-.1));snowOn(c,x-9*s,top-2*s,x+w+9*s,top-2*s,6*s);icicles(c,x-6*s,top+1*s,w+12*s,s)}
 else{const aw=26*s;win(c,L,mx-aw/2,top-rh*.42,aw,38*s,{arch:1,fr:o.frame,stone,s:.72*s});if(o.type!='gable'||s>.7){ell(c,mx,top-rh*.72,6*s,6*s,sh(stone,-.05));ell(c,mx,top-rh*.72,3.8*s,3.8*s,'#46506c')}
  if(o.type=='gable'){for(const k of[-1,1])line(c,[[mx+k*(w/2+5*s),top+7*s],[mx,top-rh*1.15+5*s]],sh(stone,-.2),7*s);snowOn(c,x-7*s,top+3*s,mx,top-rh*1.15,9*s);snowOn(c,mx,top-rh*1.15,x+w+7*s,top+3*s,9*s)}
  if(o.type=='step')for(let i=0;i<5;i++)for(const k of[0,1]){const[a,y]=steps[i*2],u=i==4?0:0,X=k?2*mx-a-w*.084:a;rect(c,X-2*s,y,w*.084+4*s,4*s,sh(stone,.05));shadeV(c,X,y+4*s,w*.084,7*s,.25);snowOn(c,X-3*s,y,X+w*.084+3*s,y,5.5*s)}
  if(o.type=='step'){const y=top-rh*1.05;rect(c,x+w*.42,y,w*.16,4*s,stone);snowOn(c,x+w*.41,y,x+w*.59,y,6*s)}
  if(o.type=='bell'){for(let i=2;i<14;i++)for(const k of[0,1]){const a=face[i],b=face[i+1];if(!b||Math.abs(a[1]-b[1])<.01)continue;const P=k?[[2*mx-b[0],b[1]],[2*mx-a[0],a[1]]]:[a,b];line(c,P,sh(stone,.05),5*s);snowOn(c,P[0][0],P[0][1]-1,P[1][0],P[1][1]-1,4.6*s)}rect(c,x+w*.37,top-rh*1.1-2*s,w*.26,5*s,stone);snowOn(c,x+w*.36,top-rh*1.1-2*s,x+w*.64,top-rh*1.1-2*s,6*s)}}
 if(s>.7){/* downpipe, lantern, ivy */
  const dx=x+w-3.4*s,dy=mans?top+4*s:top+8*s;rect(c,dx,dy,3.6*s,base-dy,'#6e6f7d');rect(c,dx,dy,1.1*s,base-dy,'#a5a8b5');for(let i=1;i<6;i++)rect(c,dx-1.2*s,dy+(base-dy)*i/6,6*s,2.4*s,'#565766');rect(c,dx-2.4*s,dy-4*s,8*s,7*s,'#5f606f');
  if(o.ivy){const side=o.ivy<0?x+4:x+w-14;for(let i=0;i<34;i++){const t=i/34;leaf(c,side+Math.sin(t*7)*7+rr(-6,6),base-sp-t*fh*2.1,(12-t*8)*s,9,GREEN)}for(let i=0;i<12;i++)leaf(c,side+rr(-8,8),base-sp-R()*fh*1.6,4,3,[SNOW,SNOWS])}}
 for(let i=1;i<face.length-2;i++)if(!mans)ink(c,[face[i],face[i+1]],.8*s,.3);ink(c,[[x,top],[x,base]],1*s,.4);
 if(o.shop)shop(c,L,x,base,w,sp,o.shop);else if(s>.6){const dw=28*s;round(c,x+w*.5-dw/2-3,base-58*s,dw+6,58*s,[dw/2,dw/2,0,0],stone);round(c,x+w*.5-dw/2,base-54*s,dw,54*s,[dw/2,dw/2,0,0],'#6a4a42')}}

/* little hanging signs with a painted emblem, no lettering */
function emblem(c,x,y,k){ell(c,x,y,13.5,13.5,'#4a3a40');ell(c,x,y,11.6,11.6,'#e9d9b8');const d='#7d4238';
 if(k=='bread'){ell(c,x,y+1,8,5,'#b57a45');for(const q of[-4,0,4])line(c,[[x+q-1,y+3],[x+q+1.6,y-2]],'#e6c08a',1.4)}
 else if(k=='book'){poly(c,[[x-8,y-4],[x,y-2],[x,y+6],[x-8,y+4]],'#4d6d80');poly(c,[[x+8,y-4],[x,y-2],[x,y+6],[x+8,y+4]],'#6a8a98')}
 else if(k=='flower'){for(let i=0;i<5;i++)ell(c,x+Math.cos(i*1.257)*4.6,y+Math.sin(i*1.257)*4.6,3.4,3.4,'#c2707c');ell(c,x,y,2.6,2.6,'#e6b95a')}
 else if(k=='toy'){ell(c,x,y+1,5.4,5.4,'#9a6a45');ell(c,x-5,y-5,2.5,2.5,'#9a6a45');ell(c,x+5,y-5,2.5,2.5,'#9a6a45')}
 else if(k=='music'){ell(c,x,y,8,8,'#3b3644');ell(c,x,y,3,3,'#c2705a')}
 else if(k=='clock'){ell(c,x,y,8,8,'#8a5a3a');ell(c,x,y,6.4,6.4,'#fbf3de');line(c,[[x,y],[x,y-4.6]],'#3a2f3a',1.3);line(c,[[x,y],[x+3.2,y+1.6]],'#3a2f3a',1.3)}
 else if(k=='sweets'){for(const q of[-1,1])poly(c,[[x+q*4,y],[x+q*9,y-4],[x+q*9,y+4]],'#c2705a');ell(c,x,y,5,5,'#b8433c');line(c,[[x-3,y+3],[x+3,y-3]],'#f6e6d2',1.6)}
 else if(k=='cheese')poly(c,[[x-8,y+4],[x+7,y-5],[x+7,y+4]],'#dfae4e');
 else{round(c,x-6,y-3,10,9,3,d);c.beginPath();c.arc(x+4,y+1,3,-1.4,1.4);c.strokeStyle=d;c.lineWidth=1.6;c.stroke();line(c,[[x-2,y-5],[x-1,y-8]],d,1)}}
function spruce(c,x,b,h){rect(c,x-6,b-9,12,9,'#8a5a48');shadeH(c,x-6,b-9,12,9,0,.4);for(let i=0;i<5;i++){const y=b-8-i*h/6,w=(1-i/6)*h*.3;poly(c,[[x-w,y],[x,y-h*.34],[x+w,y]],i%2?'#4a6b57':'#3b5a4c');for(let j=0;j<7;j++)line(c,[[x+rr(-.8,.8)*w,y-rr(1,6)],[x+rr(-.9,.9)*w,y+2]],pick(GREEN),1.2);for(let j=0;j<3;j++)ell(c,x+rr(-.7,.6)*w,y-rr(1,4),rr(2,5),rr(1,2),SNOW)}}
/* roofs over shop windows other than the striped awning; a and b are the ends, y the top */
const HOODS={
 /* a round canopy on ribs */
 toy(c,a,b,y,aw){const w=b-a,n=6,p=t=>a+w*t;c.beginPath();c.moveTo(a,y+23);c.bezierCurveTo(a+1,y+6,a+9,y-4,a+24,y-4);c.lineTo(b-24,y-4);c.bezierCurveTo(b-9,y-4,b-1,y+6,b,y+23);c.closePath();c.fillStyle=aw;c.fill();c.save();c.clip();for(let i=0;i<n;i+=2){c.beginPath();c.moveTo(p(i/n),y+23);c.quadraticCurveTo(p(i/n)+(.5-i/n)*8,y+4,p(.5+(i/n-.5)*.72),y-4);c.lineTo(p(.5+((i+1)/n-.5)*.72),y-4);c.quadraticCurveTo(p((i+1)/n)+(.5-(i+1)/n)*8,y+4,p((i+1)/n),y+23);c.closePath();c.fillStyle=sh(aw,-.16);c.fill()}shadeV(c,a,y+8,w,15,0,.26);c.restore();
  for(let i=1;i<n;i++){c.beginPath();c.moveTo(p(i/n),y+23);c.quadraticCurveTo(p(i/n)+(.5-i/n)*8,y+4,p(.5+(i/n-.5)*.72),y-4);c.strokeStyle=sh(aw,-.34);c.lineWidth=1.1;c.stroke()}
  rect(c,a,y+22,w,6.5,'#eee0ca');for(let q=a+2;q<b-2;q+=5.4){rect(c,q,y+28,3.4,2.4,'#eee0ca');rect(c,q,y+24.4,3.4,1.2,sh(aw,.1))}shadeV(c,a+4,y+31,w-8,8,.34);snowOn(c,a+18,y-3,b-18,y-3,5);for(let i=0;i<6;i++){c.globalAlpha=.85;ell(c,rr(a+18,b-18),y+rr(0,5),rr(6,13),rr(1.4,3),SNOW)}c.globalAlpha=1},
 /* iron and glass on two rods */
 flower(c,a,b,y){const w=b-a,I='#3a3a48';for(const q of[a+12,b-12])line(c,[[q,y+15],[q+(q<a+w/2?9:-9),y-5]],I,1.4);poly(c,[[a+8,y+4],[b-8,y+4],[b,y+18],[a,y+18]],'#a9c3c6');c.save();c.globalAlpha=.55;for(let i=0;i<9;i++){const q=a+8+(w-16)*i/9;poly(c,[[q+2,y+5],[q+7,y+5],[q+5,y+17],[q-1,y+17]],pick(['#dcebea','#c4dad9','#8fb0b8']))}c.restore();for(let i=0;i<=9;i++){const t=i/9;line(c,[[a+8+(w-16)*t,y+4],[a+w*t,y+18]],I,1.1)}line(c,[[a+8,y+4],[b-8,y+4]],I,1.8);rect(c,a-1,y+17,w+2,3,I);for(let q=a+4;q<b-4;q+=8){c.beginPath();c.arc(q+4,y+20,3.4,0,Math.PI);c.strokeStyle=I;c.lineWidth=1.1;c.stroke();ell(c,q+4,y+24.4,1,1,I)}shadeV(c,a+3,y+24,w-6,8,.26);snowOn(c,a+7,y+5,b-7,y+5,4);for(let i=0;i<5;i++){c.globalAlpha=.8;ell(c,rr(a+14,b-14),y+rr(7,14),rr(7,15),rr(1.4,2.8),SNOW)}c.globalAlpha=1;icicles(c,a,y+20,w,.6)},
 /* a little shingled roof on carved brackets */
 tea(c,a,b,y){const w=b-a,W1='#6d4a3a';for(const q of[a+7,b-11]){rect(c,q,y+16,4,17,W1);c.beginPath();c.moveTo(q+2,y+32);c.quadraticCurveTo(q+(q<a+w/2?12:-8),y+29,q+(q<a+w/2?13:-9),y+18);c.strokeStyle=W1;c.lineWidth=2.4;c.stroke()}poly(c,[[a+7,y-3],[b-7,y-3],[b+1,y+17],[a-1,y+17]],'#8a6248');for(let j=0;j<4;j++)for(let q=a+6-j*2+(j%2)*4;q<b-5+j*2;q+=8.4)round(c,q,y-2+j*4.8,7.4,5.6,[0,0,3,3],sh('#8a6248',rr(-.24,.2)));rect(c,a-2,y+17,w+4,3.4,W1);rect(c,a-2,y+17,w+4,1,sh(W1,.3));shadeV(c,a+4,y+20,w-8,10,.36);snowOn(c,a+5,y-2,b-5,y-2,6);for(let i=0;i<9;i++){c.globalAlpha=rr(.7,1);ell(c,rr(a+10,b-10),y+rr(2,14),rr(7,16),rr(1.6,3.4),R()<.3?SNOWS:SNOW)}c.globalAlpha=1;snowOn(c,a-2,y+17.4,b+2,y+17.4,2.4);icicles(c,a,y+20,w,.75)},
 /* one plain cloth with a straight edge and a band */
 book(c,a,b,y,aw){const w=b-a;poly(c,[[a+7,y],[b-7,y],[b,y+20],[a,y+20]],aw);c.save();c.globalAlpha=.5;for(let i=0;i<7;i++){const q=rr(a+8,b-20);poly(c,[[q,y],[q+rr(4,9),y],[q+rr(3,9),y+20],[q-2,y+20]],sh(aw,rr(-.14,.14)))}c.restore();rect(c,a,y+19.6,w,9,sh(aw,-.1));rect(c,a,y+25,w,2,'#8f4552');rect(c,a,y+19.4,w,1.2,sh(aw,-.36));shadeV(c,a+3,y+28.6,w-6,9,.35);line(c,[[a,y+20],[a+7,y]],sh(aw,-.3),1);line(c,[[b,y+20],[b-7,y]],sh(aw,-.3),1);snowOn(c,a+6,y+1,b-6,y+1,5);for(let i=0;i<8;i++){c.globalAlpha=rr(.6,1);ell(c,rr(a+12,b-12),y+rr(3,15),rr(6,17),rr(1.4,3.2),R()<.3?SNOWS:SNOW)}c.globalAlpha=1}};
/* toys on the shelves of the toy shop: x is the middle, y the shelf, v a variant */
const TOYS={
 tree(k,x,y){rect(k,x-1,y-2.4,2,2.4,'#6d4030');rect(k,x-2.6,y-.8,5.2,.8,'#a5463f');for(const[w,b,h]of[[4.6,2,4.6],[3.6,4.8,4.2],[2.5,7.4,3.8]]){poly(k,[[x-w,y-b],[x,y-b-h],[x+w,y-b]],'#3f6a52');line(k,[[x-w+.4,y-b],[x+w-.4,y-b]],'#f3f5ff',.8)}ell(k,x-1.6,y-3.6,.8,.8,'#d0503c');ell(k,x+1.3,y-6,.7,.7,'#f0c050');ell(k,x,y-11.6,1.2,1.2,'#ffd34e')},
 bear(k,x,y,v){const c=v?'#a8744a':'#7d4f36',l=v?'#e0bd92':'#c09468';for(const q of[-1,1]){ell(k,x+q*2.7,y-1.1,1.6,1.3,c);ell(k,x+q*3.3,y-4.4,1.1,1.9,c);ell(k,x+q*2.3,y-10.6,1.3,1.3,c)}ell(k,x,y-3.7,3.2,3.6,c);ell(k,x,y-3.3,1.8,2.2,l);ell(k,x,y-8.4,2.9,2.7,c);ell(k,x,y-7.7,1.4,1.1,l);ell(k,x,y-8.1,.5,.4,'#33222a');for(const q of[-1.2,1.2])ell(k,x+q,y-9.1,.4,.4,'#33222a');poly(k,[[x-1.9,y-6.2],[x,y-5.4],[x+1.9,y-6.2],[x+1.9,y-4.4],[x,y-5.2],[x-1.9,y-4.4]],v?'#4f7a90':'#c2453c')},
 train(k,x,y,v){const c=v?'#3f6f8a':'#b8433c';rect(k,x-11.5,y-2.8,10,1.4,'#4a3038');rect(k,x-11,y-6.6,9,4,v?'#c9954a':'#4f7a5c');for(const q of[-9,-6.5,-4])ell(k,x+q,y-7,1.4,1.3,q==-6.5?'#f0c050':v?'#b8433c':'#4f7a90');rect(k,x-1.6,y-2.6,2,.8,'#4a3038');rect(k,x,y-9.4,4.6,7.4,c);rect(k,x-.6,y-10.4,5.8,1.3,'#4a3038');rect(k,x+1.1,y-8,2.4,2.2,'#ffe9b0');round(k,x+4,y-6.6,7,4.6,1.4,c);rect(k,x+7.6,y-9.4,1.6,3,'#4a3038');rect(k,x+7,y-10,2.8,.9,'#e2b866');for(const q of[-9,-4,2,8.4]){ell(k,x+q,y-1.5,1.6,1.6,'#33262e');ell(k,x+q,y-1.5,.6,.6,'#e2b866')}},
 soldier(k,x,y,v){for(const q of[-1,1])rect(k,x+q*1.1-.8,y-3.4,1.6,3.4,'#2f3448');rect(k,x-2.3,y-7.6,4.6,4.4,v?'#3f6f8a':'#c03d36');line(k,[[x,y-7.4],[x,y-3.6]],'#f0c860',.7);rect(k,x-3.2,y-7.4,1,3.6,v?'#3f6f8a':'#c03d36');rect(k,x+2.2,y-7.4,1,3.6,v?'#3f6f8a':'#c03d36');rect(k,x-1.6,y-9.8,3.2,2.4,'#eebf98');rect(k,x-1.2,y-8.3,2.4,.9,'#fff8ec');rect(k,x-1.9,y-13,3.8,3.4,'#2b2433');rect(k,x-1.9,y-10.4,3.8,.7,'#f0c860')},
 blocks(k,x,y){[[-5,0,'#c2453c'],[.4,0,'#4f7a90'],[-2.4,-5.2,'#e0ab48']].forEach(([a,b,c])=>{rect(k,x+a,y+b-5,5,5,c);rect(k,x+a+1.2,y+b-3.8,2.6,2.6,'#fbeed0');rect(k,x+a,y+b-5,5,.7,sh(c,.3))})},
 top(k,x,y){poly(k,[[x-4.2,y-5.4],[x+4.2,y-5.4],[x,y]],'#4f7a90');ell(k,x,y-5.6,4.3,1.9,'#c2453c');ell(k,x,y-6.2,2.8,1.1,'#f0c860');rect(k,x-.5,y-9.6,1,3.6,'#6d4030');ell(k,x,y-9.8,1,1,'#c2453c')},
 ball(k,x,y){ell(k,x,y-4.2,4.2,4.2,'#c2453c');k.save();k.beginPath();k.arc(x,y-4.2,4.2,0,TAU);k.clip();rect(k,x-5,y-5.4,10,2.4,'#fbeed0');ell(k,x-1.5,y-6.4,1.2,.9,'rgba(255,255,255,.6)');k.restore()},
 horse(k,x,y){k.beginPath();k.arc(x,y-9,8.6,Math.PI*.22,Math.PI*.78);k.strokeStyle='#a5463f';k.lineWidth=1.4;k.stroke();for(const q of[-3.6,3])line(k,[[x+q*.8,y-5],[x+q*1.2,y-1.4]],'#d9b48a',1.4);ell(k,x-.4,y-6,4.6,2.1,'#e6c79c');poly(k,[[x+1.4,y-6],[x+4,y-11.6],[x+6,y-11.4],[x+8,y-9],[x+6.8,y-8.2],[x+5.4,y-9],[x+4,y-5]],'#e6c79c');line(k,[[x+3.6,y-11.6],[x+1.8,y-7.6]],'#7d4a36',1.4);line(k,[[x-4.8,y-6.6],[x-6.6,y-3.6]],'#7d4a36',1.4);rect(k,x-2.2,y-8.6,3.4,2,'#4f7a90');ell(k,x+5.4,y-10.2,.4,.4,'#33222a')}};
/* what stands where: kind, place across a window 112 wide, variant; nothing stands behind the bars at 28, 56 and 84 */
const TOYROW=[[['train',14.5,0],['tree',36,0],['bear',48,0],['blocks',64,0],['ball',77,0],['blocks',92,0],['tree',104,0]],[['bear',8,1],['tree',20,0],['horse',41,0],['soldier',62,0],['soldier',69.4,1],['top',77.6,0],['train',97.5,1]]];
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
 if(!leaves.some(o=>o.x==dx+dw/2))leaves.push({x:dx+dw/2,y:wy,w:dw-2,h:h-44,col,a:0});
 /* awning */
 const striped=c=>{const n=Math.round(ww/11),sw=(ww+20)/n;for(let i=0;i<n;i++){const a=wx-10+i*sw,q=i%2?'#eee0ca':aw;c.beginPath();c.moveTo(a+4-i/n*8+(0),y+33);c.lineTo(a+sw+4-(i+1)/n*8,y+33);c.lineTo(a+sw,y+55);c.arc(a+sw/2,y+55,sw/2,0,Math.PI);c.closePath();c.fillStyle=q;c.fill();shadeV(c,a,y+44,sw,11,0,.22)}shadeV(c,wx-6,y+61,ww+12,10,.35);for(let i=0;i<14;i++){c.globalAlpha=rr(.6,1);ell(c,wx+R()*ww,y+rr(34,42),rr(6,18),rr(1.5,4),R()<.3?SNOWS:SNOW)}c.globalAlpha=1;snowOn(c,wx-6,y+34,wx+ww+6,y+34,4);},own=HOODS[kind];
 /* another kind of roof uses up the same random numbers, so the rest of the street stays as it was */
 if(own){striped(mkc(1,1).getContext('2d'));keep(x+900|0,()=>own(c,wx-10,wx+ww+10,y+33,aw,col))}else striped(c);
 for(let i=0;i<w/3.4;i++){const t=i*3.4/w;leaf(c,x+i*3.4,y+3+Math.sin(t*Math.PI*4)*4,5,4,GREEN)}for(let i=0;i<w/16;i++){const t=i*16/w;ell(c,x+i*16+6,y+4+Math.sin(t*Math.PI*4)*4,1.8,1.8,'#b8473f')}for(let i=0;i<w/11;i++)leaf(c,x+R()*w,y+rr(-3,1),4,3,[SNOW]);
 /* hanging sign on an iron bracket */
 const hx=dx-10,hy=y+58;line(c,[[hx,y+36],[hx-1,y+44]],'#38323f',1.4);line(c,[[hx-15,y+36],[hx+13,y+36]],'#38323f',2.2);emblem(c,hx,hy,kind);snowOn(c,hx-9,hy-10,hx+9,hy-10,2.6);
 spruce(c,x+w-9,b+3,40);
 if(VENUES[kind])Object.assign(VENUES[kind],{x:wx,y:wy,w:ww,h:wh});
 const s0=seed;for(let i=0;i<300;i++)R();const after=seed;L.shops.push(k=>{const keep=seed;seed=s0;k.save();k.beginPath();k.rect(wx,wy+20,ww,wh-20);k.rect(dx+6,wy+7,dw-12,h-88);k.clip();const f=k.createLinearGradient(0,wy,0,wy+wh),dim=kind=='music';f.addColorStop(0,dim?'#7d4636':'#e9a55e');f.addColorStop(.4,dim?'#94563a':'#fbd28c');f.addColorStop(1,dim?'#84473a':'#cf7f49');rect(k,wx,wy,ww,wh,f);rect(k,dx+6,wy+7,dw-12,h-88,dim?'#a3643f':'#f2bb70');for(let i=0;i<9;i++)rect(k,dx+rr(6,dw-10),wy+rr(10,30),3,rr(5,12),'rgba(140,72,50,.4)');
  for(const q of[.2,.5,.8]){k.globalAlpha=dim?.2:.5;ell(k,wx+ww*q,wy+22,9,5,'#fff0c4')}k.globalAlpha=1;
  for(const sy of kind=='cafe'||kind=='tea'?[.52]:[.66,.98]){const yy=wy+wh*sy;rect(k,wx,yy,ww,2,'#8a5038');let px=wx+4;while(px<wx+ww-6){const q=kind;
   if(q=='bread'){loaf(px+5,yy,pick(['#94542a','#a8662f','#7f4526']));BREAD.bars=[1,2,3].map(i=>wx+ww*i/4);px+=rr(10,13)}
   else if(q=='book'||q=='music'){const bh=q=='music'?11:rr(7,13);rect(k,px,yy-bh,3,bh,pick(['#944a45','#4d6d7a','#6a7a55','#77566f','#c08a50','#e4d3b0']));px+=3.6}
   else if(q=='flower'){rect(k,px+2,yy-5,5,5,'#8a5545');leaf(k,px+4.5,yy-9,5,11,['#b8505c','#ecd9cf','#cf8794','#5d7a55','#486548']);px+=10}
   else if(q=='toy'){TOYROW[sy<.8?0:1].forEach(([n,u,v])=>TOYS[n](k,wx+u*ww/112,yy,v));break}
   else if(q=='clock'){const w=pick(['#8a5a3a','#c9973f','#6a3a34','#4f6f6a']),a=rr(0,TAU);if(R()<.5){poly(k,[[px,yy],[px+1,yy-8],[px+5,yy-12],[px+9,yy-8],[px+10,yy]],w)}else{ell(k,px+5,yy-5,4.8,4.8,w);ell(k,px+2.4,yy-10,1.6,1.3,w);ell(k,px+7.6,yy-10,1.6,1.3,w);rect(k,px+1.6,yy-1.2,1.4,1.2,w);rect(k,px+7,yy-1.2,1.4,1.2,w)}ell(k,px+5,yy-5.4,3.3,3.3,'#fff8e6');line(k,[[px+5,yy-5.4],[px+5+Math.cos(a)*2.4,yy-5.4+Math.sin(a)*2.4]],'#3a2f3a',.8);line(k,[[px+5,yy-5.4],[px+5+Math.cos(a+2)*1.7,yy-5.4+Math.sin(a+2)*1.7]],'#3a2f3a',.8);px+=13}
   else if(q=='sweets'){if(R()<.72){const w=pick(['#c2453c','#e0ab48','#7fa39a','#cf8794','#8a5a78']);round(k,px,yy-9,8,9,2,'rgba(255,250,238,.8)');for(let j=0;j<9;j++)ell(k,px+1.6+(j%3)*2.4,yy-1.4-(j/3|0)*2.2,1.2,1.1,j%4?w:sh(w,.3));rect(k,px+1,yy-10.6,6,1.8,'#8a5038');px+=10.5}else{line(k,[[px+3,yy],[px+3,yy-7]],'#fff4e0',1);ell(k,px+3,yy-8.6,3,3,'#d0503c');ell(k,px+3,yy-8.6,1.7,1.7,'#fff0dc');ell(k,px+3,yy-8.6,.8,.8,'#d0503c');px+=8}}
   else if(q=='cheese'){poly(k,[[px,yy],[px+9,yy-6],[px+9,yy]],pick(['#d9a550','#e6c987','#c4823f']));px+=11}
   else{round(k,px,yy-6,6,6,1.6,pick(['#eee0cc','#aa5648','#6a8280']));px+=9}}}
  if(kind=='cafe'){/* a barista at the coffee machine and guests at two tables */const B=wy+wh,W1='#6d3a34',who=(px,q,h,k=1)=>{round(k_,px-5.2*k,B-h+5,10.4*k,h,4,q);ell(k_,px,B-h,3.7,4.3,'#c98d68');k_.beginPath();k_.arc(px,B-h-1,4.2,Math.PI*.95,TAU*1.02);k_.closePath();k_.fillStyle='#4a2c30';k_.fill()},k_=k;
   who(wx+ww-34,'#40564f',25);rect(k,wx+ww-34-3,B-19,6,9,'#f3e6cc');rect(k,wx+ww-48,B-11,48,11,'#8a5038');rect(k,wx+ww-48,B-12.4,48,2,'#e9cfa0');round(k,wx+ww-25,B-26,21,14,2,'#c9cdd2');rect(k,wx+ww-25,B-26,21,3,'#8f969f');rect(k,wx+ww-22,B-18,15,6,'#5a5f69');for(const q of[-19,-12])rect(k,wx+ww+q,B-15,3,2.6,'#fff4dc');ell(k,wx+ww-7,B-21,1.2,1.2,'#d0503c')}
  if(kind=='music'){{const X=wx+ww*.65,Y=wy+wh*.62,q=k.createRadialGradient(X,Y,3,X,Y,34);rect(k,wx+ww*.5+1,wy+18,ww*.25-2,wh*.98-18,'#94563a');q.addColorStop(0,'rgba(255,200,120,.4)');q.addColorStop(1,'rgba(255,190,110,0)');rect(k,wx,wy+18,ww,wh-18,q)}gramophone(k,wx+ww*.65,wy+wh*.98)};
  for(let i=1;i<4;i++)rect(k,wx+ww*i/4-.8,wy,1.7,wh,'#7d4838');rect(k,wx,wy+wh*.42,ww,1.4,'#7d4838');shadeH(k,wx,wy,4,wh,.3);k.restore();seed=keep});seed=after;
 const dim=kind=='music'?.5:1;L.lights.push([wx+ww/2,b-20,150,.5*dim],[wx+ww/2,b+22,140,.62*dim,.28])}
const seats=[],leaves=[];
/* the bread in the bakery window: just before a customer comes out a loaf or two leave the shelf; when about five are left, a fresh batch is laid out one by one.
   on: it is there, a: how much of it is seen */
const BREAD={door:290,l:[],bars:[],wait:0,fill:false,t:0},loaf=(x,y,c)=>{if(!BREAD.l.some(o=>Math.abs(o.x-x)+Math.abs(o.y-y)<1))BREAD.l.push({x,y,c,on:true,a:1})};
function selling(dt){const B=BREAD,left=B.l.filter(o=>o.on);for(const o of B.l)o.a=cl(o.a+(o.on?dt:-dt)*1.8);if(!B.l.length)return;
 if(B.fill){if((B.t-=dt)<0){B.t=.45;const o=B.l.find(o=>!o.on);if(o)o.on=true;else B.fill=false}return}
 if(left.length<=5){if((B.wait+=dt)>6){B.wait=0;B.fill=true}return}
 for(const p of people){const c=p.q[0];if(c?.a!='in'||c.bun!=null||p.job||Math.abs(p.x-B.door)>20||c.w<c.t/2||c.t-c.w>2.8)continue;c.bun=0;if(Math.random()<.85)for(let n=Math.random()<.35?2:1;n--;){const o=up(B.l.filter(o=>o.on));if(o){o.on=false;c.bun++}}}}
function shelves(){for(const o of BREAD.l)if(o.a>.01&&!away(o.x,o.y,20)){const y=o.y-5*(1-ss(0,1,o.a));g.globalAlpha=o.a;ell(g,o.x,y-3.4,5.6,3.6,o.c);line(g,[[o.x-2,y-3],[o.x,y-6]],'#e0b67c',1)}g.globalAlpha=1;for(const x of BREAD.bars)for(const y of new Set(BREAD.l.map(o=>o.y)))rect(g,x-.8,y-12,1.7,12,'#7d4838')}
/* guests of the café and the tea room: they come in from the door, sit, sip and talk, and leave again. seats and tables count from the left end of the window; few..many is how many guests there usually are */
const VENUES={cafe:{seats:[9,31,48,69],tables:[20,58.5],few:1,many:4},tea:{seats:[11,35,56,80],tables:[23,68],few:0,many:3}};
const HAIR=['#4a2c30','#6a3a2a','#8a5a3a','#3a2c44','#b08a5a','#8d8790'];
function guests(v,dt){if(!v.x)return;const T0=T;v.g||=[];
 if(v.want==null){v.want=Math.max(1,Math.round(ur(v.few,v.many)));v.next=ur(15,45);v.gap=0;for(let i=0;i<v.want;i++){const free=v.seats.map((_,i)=>i).filter(i=>!v.g.some(p=>p.i==i)),i=up(free);v.g.push({i,x:v.seats[i],on:1,c:up(COAT),h:up(HAIR),k:ur(0,TAU),bun:Math.random()<.4})}}
 if((v.next-=dt)<0){v.want=Math.round(ur(v.few-.49,v.many+.49));v.next=v.want?ur(25,70):ur(10,22)}
 v.gap-=dt;const here=v.g.filter(p=>!p.off);if(v.gap<0&&here.length!=v.want){v.gap=ur(2.5,8);if(here.length<v.want){const free=v.seats.map((_,i)=>i).filter(i=>!v.g.some(p=>p.i==i));if(free.length)v.g.push({i:up(free),x:v.w+7,on:0,c:up(COAT),h:up(HAIR),k:ur(0,TAU),bun:Math.random()<.4})}else up(here).off=true}
 for(const p of v.g){const to=p.off?v.w+8:v.seats[p.i],d=to-p.x;if(Math.abs(d)>.4){if(p.on>0)p.on=Math.max(0,p.on-dt*1.6);else p.x+=Math.sign(d)*Math.min(Math.abs(d),dt*15)}else if(!p.off)p.on=Math.min(1,p.on+dt*1.4)}
 v.g=v.g.filter(p=>!p.off||p.x<v.w+7);
 const B=v.y+v.h,W1='#6d3a34';g.save();g.beginPath();g.rect(v.x,v.y+20,v.w,v.h-20);g.clip();g.translate(v.x,B);
 for(const p of [...v.g].sort((a,b)=>a.on-b.on)){const e=ss(0,1,p.on),walk=p.on<=0,h=25-7.4*e,mate=v.g.find(q=>q!=p&&q.on==1&&q.i>>1==p.i>>1),side=p.i%2?-1:1,t=T0+p.k*7,say=mate&&p.on==1&&Math.sin(T0*.42+(side>0?0:Math.PI)+(p.i>>1)*2)>.1,sip=p.on==1?cl(Math.sin(t*.37)*4-3.1):0,nod=say?Math.sin(T0*5)*.5:Math.sin(t*1.1)*.25,bob=walk?Math.abs(Math.sin(p.x*.55))*1.1:0,face=walk?(p.off?1:-1):side,X=p.x+(say?side*.5:0);
  round(g,X-5.2,-h+5-bob,10.4,h,4,p.c);rect(g,X-5.2,-h+13-bob,10.4,.8,'rgba(60,30,40,.25)');ell(g,X+face*.6,-h+nod-bob,3.7,4.3,'#c98d68');g.beginPath();g.arc(X-face*.3,-h-1+nod-bob,4.2,face>0?Math.PI*.8:Math.PI*.98,face>0?TAU*1.0:TAU*1.1);g.closePath();g.fillStyle=p.h;g.fill();if(p.bun)ell(g,X-face*3.6,-h-3.4+nod-bob,1.9,1.9,p.h);
  if(sip>.02){const a=X+side*(5.2-1.4*sip),b=-12.6-(h-14.4)*sip;line(g,[[X+side*3.4,-h+9],[a,b+2.4]],p.c,2.4);round(g,a-1.6,b-1.4,3.4,3.3,1,'#fff4dc')}else if(say){const q=Math.sin(T0*3.1)*1.6;line(g,[[X+side*3.4,-h+9],[X+side*7,-h+9.5-q]],p.c,2.3);ell(g,X+side*7.2,-h+9-q,1.2,1.2,'#c98d68')}}
 v.tables.forEach((X,j)=>{rect(g,X-8,-10,16,2,W1);rect(g,X-1,-9,2,9,W1);for(const p of v.g)if(p.i>>1==j&&p.on>.9&&cl(Math.sin((T0+p.k*7)*.37)*4-3.1)<=.02){const q=X+(p.i%2?4:-4);round(g,q-1.8,-13.4,3.6,3.4,1,'#fff4dc');g.globalAlpha=.3+.15*Math.sin(T0*2+q);line(g,[[q,-15],[q+Math.sin(T0*1.4+q)*1.1,-19]],'#fff',.8);g.globalAlpha=1}});
 g.translate(-v.x,-B);for(let i=1;i<4;i++)rect(g,v.x+v.w*i/4-.8,v.y,1.7,v.h,'#7d4838');rect(g,v.x,v.y+v.h*.42,v.w,1.4,'#7d4838');shadeH(g,v.x,v.y,4,v.h,.3);g.restore()}
/* a gramophone in the window of the music shop; x, y: the middle of its foot */
function gramophone(k,x,y){round(k,x-8,y-6,16,6,1,'#6a3a2a');rect(k,x-8,y-6,16,1.2,'#a5703c');rect(k,x-9,y-1,18,1.4,'#4a2a26');ell(k,x-1,y-6.8,6.4,1.5,'#2b2433');line(k,[[x+6,y-6],[x+7,y-10],[x+3,y-11]],'#8a6a3a',1.4);poly(k,[[x+2,y-10],[x+4.4,y-11.4],[x-5,y-25],[x-15,y-15]],'#c9973f');ell(k,x-10,y-20,7,5.6,'#e2b866');ell(k,x-10.4,y-20.2,4.6,3.6,'#8a5a2c');line(k,[[x+8,y-3],[x+11,y-3],[x+11,y-5]],'#4a3a40',1)}
/* ---------- scenery ---------- */
const ridge=(x,a,f,p)=>a*(Math.sin(x*f+p)+.45*Math.sin(x*f*2.3+p*2)+.2*Math.sin(x*f*5.1+p));
const FACADE=['#d3b094','#e0c89c','#c08d78','#b0b5a0','#e2d7c2','#bf938c','#c9a067','#9fadb5','#ccbdb4'],ROOF=['#96604f','#6a5054','#5f6d74','#a26d52','#625e72'];
function fir(c,x,y,s,near=0){rect(c,x-1.6*s,y-5*s,3.2*s,6*s,'#5a463f');const n=6,col=pick(['#4f6d68','#5b7a73','#456159','#64817a']);
 for(let i=0;i<n;i++){const yy=y-3*s-i*6.6*s,w=(1-i/(n+.6))*12*s*rr(.85,1.12),k=near?7:5;c.beginPath();c.moveTo(x+rr(-1,1)*s,yy-11*s);for(let j=0;j<=k;j++)c.lineTo(x+w-2*w*j/k,yy+(j%2?-1.8:1.6)*s);c.closePath();c.fillStyle=sh(col,rr(-.2,.06));c.fill();poly(c,[[x+w*.2,yy-7*s],[x+w,yy+1*s],[x+w*.2,yy]],'rgba(45,34,72,.22)');for(let j=0;j<2;j++)ell(c,x+rr(-.75,.35)*w,yy-rr(0,2.6)*s,rr(1.6,4)*s,rr(.7,1.5)*s,SNOW)}}
const mount=new Layer(.12,.42,c=>{for(const[y0,a,f,q,col,dk]of[[214,64,.0047,5.2,'#c6cfe4','#a3aecd'],[272,50,.0061,3,'#cfd6e8','#9ba6c6'],[318,58,.0052,1,'#dde2f0','#8b97bd']]){const p=[[-M,H]],l=[];for(let x=-M;x<=W+M;x+=9){const y=y0+ridge(x,a,f,q)+ridge(x,5,.07,q)+rr(-4,4);p.push([x,y]);l.push([x,y])}p.push([W+M,H]);const e=wash(c,p,col,26,.07);
  for(let i=0;i<l.length;i++)for(let j=0;j<3;j++){const[x,y]=l[i],v=y+rr(0,150),u=rr(4,20);c.globalAlpha=rr(.12,.5);poly(c,[[x,v],[x+u*.7,v+u*1.7],[x+u*.2,v+u*2.6],[x-u*.25,v+u]],dk)}
  for(let i=2;i<l.length-2;i+=2){const[x,y]=l[i],d=l[i+1][1]-l[i-1][1];for(let j=0;j<3;j++){const v=y+rr(4,90),u=rr(8,26);c.globalAlpha=rr(.12,.4);line(c,[[x,v],[x+(d>0?1:-1)*u*.5,v+u*.8],[x+(d>0?1:-1)*u*.7,v+u*1.6]],sh(dk,-.12),rr(.6,1.4))}}
  for(let i=0;i<120;i++){c.globalAlpha=rr(.2,.6);const x=rr(-M,W+M),v=y0+rr(-30,170);line(c,[[x,v],[x+rr(4,16),v+rr(10,34)]],'#f7f8ff',rr(1,3))}c.globalAlpha=1;e()}},{mist:[270,520,.75]});
const hillY=x=>470+ridge(x,30,.0042,4)-130*Math.exp(-(((x-1400)/330)**2));
/* the trodden path: from the church door down to the town; [x, y, half width] */
const PX=1371,PY=hillY(1400)+36,PATH=(()=>{const k=[[PX,PY,2.2],[PX-9,PY+7,2.4],[PX-48,PY+15,2.8],[PX-112,PY+24,3.2],[PX-150,PY+35,3.7],[PX-120,PY+47,4.2],[PX-50,PY+57,4.8],[PX-12,PY+70,5.5],[PX-50,PY+88,6.4],[PX-130,PY+106,7.4],[PX-190,PY+130,8.6],[PX-200,PY+160,10]],o=[];for(let i=0;i<k.length-1;i++)for(let j=0;j<12;j++){const t=j/12,a=k[Math.max(0,i-1)],b=k[i],c=k[i+1],d=k[Math.min(k.length-1,i+2)];o.push([0,1,2].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t)))}return o})(),PLAMP=[8,34,56,78,98];
const onPath=(x,y,w,h)=>PATH.some(p=>Math.abs(p[0]-x)<p[2]+w&&p[1]<y+4&&p[1]>y-h);
function trail(c,L){const side=k=>PATH.map(p=>[p[0],p[1]+p[2]*.42*k]);c.lineCap=c.lineJoin='round';for(const[u,q,dy]of[[2.5,'#c3cbe2',1.2],[1.9,'#b4aebf',0],[1.2,'#c9c2cb',-.3]])for(let i=1;i<PATH.length;i++){const a=PATH[i-1],b=PATH[i];line(c,[[a[0],a[1]+dy],[b[0],b[1]+dy]],q,b[2]*u*.8)}
 for(let i=0;i<150;i++){const p=PATH[Math.floor(R()*PATH.length)];c.globalAlpha=rr(.25,.7);ell(c,p[0]+rr(-1,1)*p[2],p[1]+rr(-.5,.5)*p[2],rr(.6,1.6),rr(.4,.8),pick(['#8f889f','#a39bab','#f3f5ff']))}c.globalAlpha=1;
 for(const i of PLAMP){const p=PATH[i],s=.24+p[2]*.045,x=p[0]+(i%4?1:-1)*(p[2]+4),b=p[1];rect(c,x-1*s,b-26*s,2*s,26*s,'#3a3848');poly(c,[[x-3*s,b-26*s],[x-4.6*s,b-36*s],[x+4.6*s,b-36*s],[x+3*s,b-26*s]],'#f2d9a0');poly(c,[[x-6*s,b-36*s],[x,b-42*s],[x+6*s,b-36*s]],'#3a3848');L.lights.push([x,b-14*s,46*s+10,.8,.7]);L.shops.push(k=>{k.globalAlpha=cl(pal.lamp*1.3);rect(k,x-3.6*s,b-35*s,7.2*s,9*s,'#ffe6ae');k.globalAlpha=1})}}
/* now and then someone walks up to the church or home from it, with a lantern */
let pilgrims=[],pilAt=ur(10,60);
/* by the real clock, like the hands on the tower: from five minutes to the hour people climb to the church one by one, and when the bell has struck they all come out together */
const mass={come:null,out:-1,n:0};
const pilgrim=(d,o={})=>({t:d>0?PATH.length-1:0,d,c:up(COAT),h:up(COAT),v:ur(1.08,1.28),p:ur(0,9),o:0,w:0,...o});
function service(){const c=new Date(),h=c.getHours(),q=c.getMinutes()*60+c.getSeconds(),many=()=>pal.star>1.1?Math.round(ur(3,5)):Math.round(ur(7,10));
 if(q>=3300){if(mass.come?.h!=h){mass.n=many();mass.come={h,at:[...Array(mass.n)].map((_,i)=>3300+(i+ur(0,.7))*165/mass.n)}}
  const a=mass.come.at;while(a.length&&q>=a[0]){if(q-a.shift()<4){const two=a.length&&Math.random()<.25&&a.shift();pilgrims.push(pilgrim(1,{lan:Math.random()<.45}));if(two)pilgrims.push(pilgrim(1,{v:pilgrims.at(-1).v,o:1}))}}}
 else if(q>=26&&q<60&&mass.out!=h){mass.out=h;const n=mass.n||many();mass.n=0;for(let i=0;i<n;i++)pilgrims.push(pilgrim(-1,{w:(i>>1)*ur(1.5,2.1)+i%2*.5,v:ur(1.12,1.2),o:i%2?1:-1,lan:i%3==0}))}
 return q>3240||q<150}
function churchgoers(dt){if(!service()&&(pilAt-=dt)<0&&!pilgrims.length){pilAt=ur(80,200);const d=Math.random()<.5?1:-1,n=Math.random()<.35?2:1;for(let i=0;i<n;i++)pilgrims.push({t:(d>0?PATH.length-1:0)-d*i*1.4,d,c:up(COAT),h:up(COAT),v:ur(1,1.3),p:ur(0,9),lan:i==0})}
 for(const p of pilgrims){if(p.w>0){p.w-=dt;continue}p.t+=p.d*p.v*dt*-1;const i=Math.floor(p.t),a=PATH[cl(i,0,PATH.length-1)],b=PATH[cl(i+1,0,PATH.length-1)],f=cl(p.t-i),x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,k=.1+a[2]*.0105,xo=(p.o||0)*k*11,al=cl(p.d>0?p.t/2.5:p.t/2.5);p.al=al;g.save();g.translate(x+xo,y+(p.o||0)*k*3);g.scale(k,k);g.globalAlpha=al;const s=Math.sin(T*6+p.p)*5;line(g,[[-2,-22],[-2+s,0]],A('#2b2a48',.2),6);line(g,[[2,-22],[2-s,0]],A('#3a3759',.2),6);poly(g,[[-7,-62],[7,-62],[12,-18],[-12,-18]],A(p.c,.35));ell(g,0,-70,7.5,8,A('#e6ae8c',.35));g.beginPath();g.arc(0,-73,8.4,Math.PI,0);g.fillStyle=A(p.h,.35);g.fill();if(p.lan){ell(g,15,-32,4,5,'#ffe2a0')}g.restore();if(p.lan)glow(x+xo+15*k,y-32*k,6.5,.75*al)}g.globalAlpha=1;
 pilgrims=pilgrims.filter(p=>p.t>-.5&&p.t<PATH.length+3)}
/* now and then, while it is light enough, one or two skiers come down the valley behind the viaduct, winding between the firs; firs nearer to us hide them */
let skiers=[],skiAt=ur(12,35);
function skiing(dt){if((skiAt-=dt)<0&&!skiers.length&&pal.star<.6){skiAt=ur(35,90);const x=ur(70,430),d=x<170?1:x>330?-1:up([-1,1]),n=Math.random()<.5?2:1;for(let i=0;i<n;i++)skiers.push({x:x+i*ur(8,16),y:0,d,wait:i*ur(1.6,2.6),ph:ur(0,TAU),v:ur(7,8.6),c:up(['#c2453c','#e0a83c','#3f7f95','#5d8a5a','#a8527a']),h:up(['#e6d6b8','#c2453c','#33506e']),tr:[]})}
 for(const p of skiers){if((p.wait-=dt)>0)continue;p.y||=hillY(p.x)+1;const y0=p.y,x0=p.x;p.ph+=dt*1.55;let vx=Math.sin(p.ph)*25+p.d*5;for(const[x,y]of hill.firs){const a=y-p.y,b=p.x-x;if(a>-2&&a<13&&Math.abs(b)<8)vx+=(b<0?-1:1)*(8-Math.abs(b))*8}
  p.vx=(p.vx??vx)+(vx-(p.vx??vx))*Math.min(1,dt*3.5);p.x+=p.vx*dt;p.y+=p.v*(1.15-Math.abs(p.vx)/70)*dt;const deep=p.y-hillY(p.x),k=.155+cl(deep/150)*.075,al=cl(deep/5)*(1-cl((deep-132)/18));p.out=deep>150;
  p.tr.push([p.x,p.y]);if(p.tr.length>260)p.tr.shift();for(let i=p.tr.length-1,j=0;i>8;i-=8,j++){g.globalAlpha=.5*al*(1-j*8/p.tr.length);line(g,[p.tr[i],p.tr[i-8]],A('#8f9cc4'),.9)}
  const m=p.vx<0?-1:1,t=cl(Math.abs(p.vx)/25),lean=p.vx/25*.3;g.save();g.globalAlpha=al;g.translate(p.x,p.y);g.scale(k*m,k);g.rotate(.12*t);
  for(const q of[-3,4])line(g,[[-26,q],[20,q],[27,q-5]],A('#3a3550',.2),3);line(g,[[-3,-2],[5,-16],[-4,-30]],A('#2f3557',.2),8);line(g,[[4,1],[11,-15],[1,-30]],A('#3b4168',.2),8);g.rotate(lean*m*.6);poly(g,[[-9,-30],[7,-30],[15,-56],[1,-62]],A(p.c,.3));line(g,[[9,-52],[19,-40],[25,-44]],A(p.c,.3),6);line(g,[[25,-46],[2,-8]],A('#5a5670',.2),1.8);ell(g,12,-68,7.5,8,A('#e6ae8c',.35));g.beginPath();g.arc(12,-70,8.6,Math.PI*.95,TAU*1.02);g.closePath();g.fillStyle=A(p.h,.35);g.fill();ell(g,10,-80,3,3,A(p.h,.35));line(g,[[4,-60],[-9,-57+Math.sin(T*9+p.ph)*3]],A(p.h,.35),4);g.restore();
  /* powder thrown up in the turns */
  if(t<.75)for(let i=0;i<4;i++){const z=(T*1.7+i/4)%1;g.globalAlpha=al*(.75-t)*(1-z);ell(g,p.x-m*(1+z*4),p.y-z*2.6,.8+z*1.7,.6+z,A(SNOW,.2))}
  /* the nearer firs, painted over again */
  for(const[x,y,s]of hill.firs)if(y>p.y&&y-47*s<p.y+1&&Math.abs(x-p.x)<12*s+6){g.save();g.globalAlpha=1;g.beginPath();g.moveTo(x-12.4*s,y-2*s);g.lineTo(x-1*s,y-47*s);g.lineTo(x+1*s,y-47*s);g.lineTo(x+12.4*s,y-2*s);g.closePath();g.clip();const X=x-13*s,Y=y-48*s,w=26*s,h=48*s;g.drawImage(hill.img,(X+MX())*S,Y*S,w*S,h*S,X,Y,w,h);g.restore()}}
 g.globalAlpha=1;skiers=skiers.filter(p=>!p.out)}
/* the church: a stone tower with a belfry, a nave with buttresses, an apse */
const CH={x:1400,y:hillY(1400)+34,tx:1371,ty:-134};
function church(c,L){const X=CH.x,Y=CH.y,st='#d8ccc0',sd='#c3b5ab',lt='#ece3d8';
 const wall=(x,y,w,h,col)=>{wash(c,[[x,y+h],[x,y],[x+w,y],[x+w,y+h]],col,8,.07)();for(let j=0;j<h/4.6;j++)for(let i=-1;i<w/10;i++){const a=Math.max(x,x+i*10+(j%2)*5),b=Math.min(x+w,x+i*10+(j%2)*5+9.3);if(b>a){c.globalAlpha=rr(.08,.42);rect(c,a,y+j*4.6,b-a,Math.min(4,h-j*4.6),sh(col,rr(-.22,.16)))}}c.globalAlpha=1};
 const quoin=(x,y,h,k)=>{for(let j=0;j<h/6;j++){const u=j%2?6:4;rect(c,k>0?x:x-u,y+j*6,u,Math.min(5.3,h-j*6),sh(lt,rr(-.1,.05)));}};
 const ledge=(x,y,w,snow=2.4)=>{rect(c,x,y,w,3,lt);shadeV(c,x+1,y+3,w-2,5,.32);if(snow)snowOn(c,x,y,x+w,y,snow)};
 /* pointed opening: q grows the frame around it */
 const lancet=(x,y,w,h,q=0)=>{c.beginPath();c.moveTo(x-q,y+h+q);c.lineTo(x-q,y+w*.75);c.quadraticCurveTo(x-q,y+w*.1,x+w/2,y-q*1.3);c.quadraticCurveTo(x+w+q,y+w*.1,x+w+q,y+w*.75);c.lineTo(x+w+q,y+h+q);c.closePath()};
 const glass=(x,y,w,h,r)=>{lancet(x,y,w,h,2.4);c.fillStyle=lt;c.fill();lancet(x,y,w,h);const f=c.createLinearGradient(0,y,0,y+h);f.addColorStop(0,'#6a7894');f.addColorStop(1,'#3b4560');c.fillStyle=f;c.fill();const lead=(k,q)=>{rect(k,x+w/2-.5,y+w*.35,1,h-w*.35,q);for(let j=1;j<4;j++)rect(k,x,y+h*(.2+j*.2),w,.7,q)};lead(c,'#8d8792');rect(c,x-3.4,y+h+1.6,w+6.8,2.2,lt);snowOn(c,x-3.4,y+h+1.8,x+w+3.4,y+h+1.8,1.5);
  if(r)L.shops.push(k=>{k.save();k.globalAlpha=cl(pal.lamp*1.25)*r;k.beginPath();k.moveTo(x,y+h);k.lineTo(x,y+w*.75);k.quadraticCurveTo(x,y+w*.1,x+w/2,y);k.quadraticCurveTo(x+w,y+w*.1,x+w,y+w*.75);k.lineTo(x+w,y+h);k.closePath();k.clip();const f=k.createLinearGradient(0,y,0,y+h);f.addColorStop(0,'#ffe3a2');f.addColorStop(1,'#eda457');rect(k,x,y,w,h,f);k.globalAlpha*=.5;for(let j=0;j<8;j++)rect(k,x+(j%2)*w/2,y+j*h/8,w/2,h/8,['#d9705a','#7fa3b8','#f3d07c','#8fae7c'][(j*3+(x|0))%4]);k.globalAlpha*=2;lead(k,'#8a5a40');k.restore()})};
 /* apse at the far end */
 {const a=X+104,b=X+129;wall(a,Y-56,b-a,56,sh(st,-.06));shadeH(c,a+8,Y-56,b-a-8,56,0,.42);glass(a+8,Y-44,7,24,.7);ledge(a-1,Y-58,b-a+3,0);const e=wash(c,[[a-3,Y-57],[a+4,Y-84],[b+4,Y-57]],'#66707f',4,.1);for(let j=0;j<5;j++)ink(c,[[a-3,Y-60-j*5],[b+4,Y-60-j*5]],.6,.28);e();snowOn(c,a+4,Y-84,b+4,Y-57,3.6)}
 /* nave: wall, buttresses between the windows, a steep roof */
 wall(X-8,Y-80,114,80,st);shadeH(c,X+40,Y-80,66,80,0,.16);rect(c,X-8,Y-9,114,9,sd);shadeV(c,X-8,Y-9,114,3,.25);for(let i=0;i<4;i++)glass(X+9+i*25,Y-63,9.5,40,i%4==2?.35:1);
 for(let i=0;i<5;i++){const x=X-3+i*25;rect(c,x+6,Y-58,4,58,'rgba(45,28,62,.2)');poly(c,[[x,Y],[x,Y-34],[x+1,Y-38],[x+1,Y-58],[x+6,Y-58],[x+6,Y-38],[x+7,Y-34],[x+7,Y]],sh(st,.1));for(let j=0;j<9;j++){c.globalAlpha=.3;rect(c,x+.6,Y-5-j*6,5.8,.7,'#9a8c88')}c.globalAlpha=1;shadeH(c,x+4,Y-56,3,56,0,.25);snowOn(c,x-.4,Y-35,x+7.4,Y-35,2);snowOn(c,x+.4,Y-58,x+6.6,Y-58,2)}
 for(let i=0;i<19;i++)rect(c,X-7+i*6,Y-82,3,4,sh(lt,-.08));shadeV(c,X-8,Y-78,114,9,.38);tiles(c,X-4,X+98,Y-137,X-12,X+111,Y-82,'#66707f',.52);
 for(const x of[X+24,X+66]){poly(c,[[x-6,Y-99],[x,Y-112],[x+6,Y-99]],'#7a6a66');poly(c,[[x-3,Y-99.6],[x,Y-106],[x+3,Y-99.6]],'#3b4058');snowOn(c,x-7,Y-99,x,Y-112,2.2);snowOn(c,x,Y-112,x+7,Y-99,2.2)}
 snowOn(c,X-4,Y-137,X+98,Y-137,4.4);snowOn(c,X-13,Y-81,X+112,Y-81,3.2);icicles(c,X-8,Y-78,116,.5);line(c,[[X+97,Y-139],[X+97,Y-151]],'#4a4450',1.3);line(c,[[X+93.6,Y-147],[X+100.4,Y-147]],'#4a4450',1.3);
 /* tower: three stages, each a little narrower */
 const T0=[[X-54,50,0,62],[X-52.5,47,62,52],[X-51,44,114,74]];for(const[x,w,y,h]of T0){wall(x,Y-y-h,w,h,sh(st,.05));shadeH(c,x+w*.5,Y-y-h,w*.5,h,0,.34);quoin(x,Y-y-h,h,1);quoin(x+w,Y-y-h,h,-1)}rect(c,X-55.5,Y-8,53,8,sd);
 ledge(X-56,Y-63,54);ledge(X-54.5,Y-115,51);
 /* belfry: twin openings with louvres, a bell behind them */
 for(const x of[X-45,X-26.5]){lancet(x,Y-180,12,27,2.2);c.fillStyle=lt;c.fill();lancet(x,Y-180,12,27);c.fillStyle='#39364c';c.fill();c.save();lancet(x,Y-180,12,27);c.clip();c.beginPath();c.moveTo(x+2.4,Y-161);c.quadraticCurveTo(x+3,Y-171,x+6,Y-171);c.quadraticCurveTo(x+9,Y-171,x+9.6,Y-161);c.fillStyle='#a8874e';c.fill();for(let j=0;j<4;j++)rect(c,x,Y-159+j*3,12,1.5,'#8b7a70');c.restore();rect(c,x-3,Y-152,18,2,lt);snowOn(c,x-3,Y-152,x+15,Y-152,1.4)}
 /* clock face; the hands are drawn live and show the time */
 {const x=CH.tx,y=Y+CH.ty;ell(c,x+1,y+1.4,14.4,14.4,'rgba(45,28,62,.3)');ell(c,x,y,14,14,'#b99655');ell(c,x,y,12.4,12.4,'#f7ecd2');for(let i=0;i<12;i++){const a=i*Math.PI/6,r=i%3?10.6:9.6;line(c,[[x+Math.cos(a)*r,y+Math.sin(a)*r],[x+Math.cos(a)*11.7,y+Math.sin(a)*11.7]],INK,i%3?.8:1.5)}}
 glass(X-33.5,Y-104,9,32,1);
 /* door: steps, a pointed arch in three rings, two lanterns */
 for(const[q,k]of[[7,lt],[4.6,sd],[2.4,lt]]){lancet(X-37,Y-31,16,31,q);c.fillStyle=sh(k,-.04);c.fill()}rect(c,X-46,Y,34,9,sd);lancet(X-37,Y-31,16,31);c.fillStyle='#6a4438';c.fill();for(let i=1;i<4;i++)rect(c,X-37+i*4,Y-26,.6,26,'#4d3029');rect(c,X-29.5,Y-30,1,30,'#3b2d3d');for(const y of[Y-21,Y-9])for(const q of[X-36,X-27.6])rect(c,q,y,6.6,1,'#3b2d3d');ell(c,X-29,Y-45.5,5.2,5.2,lt);ell(c,X-29,Y-45.5,3.9,3.9,'#47526c');for(let i=0;i<3;i++){const a=i*Math.PI/3;line(c,[[X-29-Math.cos(a)*3.9,Y-45.5-Math.sin(a)*3.9],[X-29+Math.cos(a)*3.9,Y-45.5+Math.sin(a)*3.9]],lt,.8)}
 L.shops.push(k=>{k.globalAlpha=cl(pal.lamp*1.2)*.9;for(let i=0;i<6;i++){const a=i*Math.PI/3+.52;ell(k,X-29+Math.cos(a)*2.3,Y-45.5+Math.sin(a)*2.3,1.2,1.2,'#ffd891')}k.globalAlpha=1});
 for(const q of[X-49,X-9.5]){rect(c,q-1,Y-27,2,2.4,'#3a3848');poly(c,[[q-2,Y-24.6],[q+2,Y-24.6],[q+1.4,Y-18.6],[q-1.4,Y-18.6]],'#f2d9a0');L.lights.push([q,Y-21,20,.8]);L.shops.push(k=>{k.globalAlpha=cl(pal.lamp*1.3);rect(k,q-1.6,Y-24.4,3.2,5.4,'#ffe6ae');k.globalAlpha=1})}
 for(const[y,w]of[[0,30],[2.4,34]]){rect(c,X-29-w/2,Y+y,w,2.6,'#b7b0b8');rect(c,X-29-w/2,Y+y,w,1,'#eef0f8')}L.lights.push([X-29,Y-6,34,.9]);
 /* spire: three faces, copper gone green, snow on the side of the wind */
 const x0=X-54,x1=X-4,yb=Y-188,yt=Y-290,xm=X-29;ledge(X-55,Y-190,52,0);for(let i=0;i<9;i++)rect(c,X-52+i*5.4,Y-187,2.6,3,sh(lt,-.1));
 for(const[a,b,p,q,k]of[[x0,X-42,-46,0,.16],[X-42,X-15,0,0,-.02],[X-15,x1,0,0,-.24]]){const e=wash(c,[[a,yb],[a+(xm-a)*.34,yb-24],[xm,yt],[b+(xm-b)*.34,yb-24],[b,yb]],sh('#6f8c92',k),5,.1);for(let j=0;j<26;j++){c.globalAlpha=rr(.14,.4);line(c,[[x0,yb-2-j*4],[x1,yb-2-j*4]],sh('#6f8c92',k-.4),.7)}c.globalAlpha=1;e()}
 for(const a of[X-42,X-15])ink(c,[[a,yb],[a+(xm-a)*.34,yb-24],[xm,yt]],.8,.4);poly(c,[[x0,yb],[x0+25*.34,yb-24],[xm,yt],[X-42+13*.5,yb-40],[X-46,yb-12],[X-48,yb]],'rgba(246,248,255,.82)');for(let i=0;i<14;i++){const t=R()*.8;c.globalAlpha=rr(.4,.9);ell(c,xm+(rr(-.55,.3))*25*(1-t),yb-3-t*98,rr(2,5)*(1-t*.7),rr(.8,1.8),SNOW)}c.globalAlpha=1;snowOn(c,x0-1,yb,x1+1,yb,2.6);
 poly(c,[[X-34,yb-12],[xm,yb-27],[X-24,yb-12]],'#8a7f80');poly(c,[[X-31.4,yb-12.6],[xm,yb-21],[X-26.6,yb-12.6]],'#39364c');snowOn(c,X-35,yb-12,xm,yb-27,2);snowOn(c,xm,yb-27,X-23,yb-12,2);
 ell(c,xm,yt-1,2.6,2.6,'#cda85c');line(c,[[xm,yt],[xm,yt-18]],'#c9a45c',1.8);line(c,[[xm-5,yt-12.6],[xm+5,yt-12.6]],'#c9a45c',1.8);
 /* snow blown against the walls */
 for(let i=0;i<26;i++)ell(c,X+rr(-2,130),Y+rr(0,4),rr(5,14),rr(1.6,3.6),pick([SNOW,SNOW,SNOWS]));for(const q of[X-54,X-4])for(let i=0;i<4;i++)ell(c,q+rr(-5,4),Y+rr(1,4),rr(4,8),rr(1.6,3),SNOW)}
/* the clock hands */
function clockHands(){const d=new Date(),m=d.getMinutes()/60,h=d.getHours()/12+m/12,x=CH.tx,y=CH.y+CH.ty,k=(a,r,w)=>line(g,[[x-Math.sin(a*TAU)*2,y+Math.cos(a*TAU)*2],[x+Math.sin(a*TAU)*r,y-Math.cos(a*TAU)*r]],A(INK,.2),w);k(h,6.6,1.8);k(m,10,1.2);ell(g,x,y,1.3,1.3,A('#b99655',.3))}
/* a hillside cottage, x is its left corner and y the ground: a long house with a dormer, or a chalet with its gable and balcony to the valley */
const hutDoor=i=>{let d;keep(700+i*37,()=>{const s=rr(.42,.5),chalet=R()<.5,w=(chalet?rr(68,80):rr(78,94))*s;d=w*(chalet?.42:.62)+2.4});return d};
/* somebody has already been through the snow: from every door a narrow path runs to the lane, to the door of a neighbour below, or down the slope */
function trodden(c,huts){const D=huts.map(([x,y],i)=>[x+hutDoor(i),y+1.5]),out=[];
 D.forEach(([x,y],i)=>{let to=null,m=150;for(const[a,b]of[...PATH.map(p=>[p[0],p[1]]),...D.filter((q,j)=>j!=i&&q[1]>y+9).map(q=>[q[0]+(q[0]<x?5:-5),q[1]+3.5])]){const d=Math.hypot(a-x,(b-y)*1.6);if(b>y+7&&d<m){m=d;to=[a,b]}}to||=[x+rr(-34,34),y+rr(56,84)];
  const[a,b]=to,e=Math.min(9,(b-y)*.5),bend=rr(-7,7),n=Math.ceil(Math.hypot(a-x,b-y)/1.5),p=[];for(let j=0;j<=n;j++){const t=j/n,u=1-t;p.push([u*u*u*x+3*u*u*t*(x+bend*.3)+3*u*t*t*(x+(a-x)*.62+bend)+t*t*t*a+Math.sin(t*9+i)*.8*Math.sin(t*Math.PI),u*u*u*y+3*u*u*t*(y+e)+3*u*t*t*(b-e*.6)+t*t*t*b])}out.push(...p);
  const z=.75+(y-380)/420;c.lineCap=c.lineJoin='round';for(const[w,q,dy,al]of[[5.4,'#fbfcff',-.7,.95],[3.8,'#8f9ac2',.1,.9],[2.5,'#b3bcd9',.8,.95]]){c.globalAlpha=al;line(c,p.map(q=>[q[0],q[1]+dy]),q,w*z)}
  /* the footprints themselves, left and right by turns */
  c.globalAlpha=.75;for(let j=1;j<p.length-1;j+=2){const[u,v]=p[j],[u1,v1]=p[j+1],l=Math.hypot(u1-u,v1-v)||1,k=(j>>1)%2?.62:-.62;ell(c,u-(v1-v)/l*k*z,v+(u1-u)/l*k*z*.7,.72*z,.6*z,'#67729e')}
  /* the doorstep, trodden flat */c.globalAlpha=.8;ell(c,x,y+.8,5*z,1.5*z,'#b3bbd8');c.globalAlpha=1});return out}
function cottage(c,L,x,y){const s=rr(.42,.5),chalet=R()<.5,w=(chalet?rr(68,80):rr(78,94))*s,h=(chalet?46:43)*s,col=pick(FACADE),wood=pick(['#8b6248','#775544','#9a7050','#6d5550']),dk=sh(wood,-.32),roof=pick(ROOF),st='#a59da2',my=y-h*.5;
 const win=(X,Y,a,b,lit)=>{rect(c,X-.7,Y-.7,a+1.4,b+1.4,'#efe4d2');rect(c,X,Y,a,b,'#4c5470');L.wins.push({x:X,y:Y,w:a,h:b,col:pick(WARM),r:lit??R()*.8,cur:1,fr:'#e8c8a0',s:.2})},
  shut=(X,Y,a,b,k)=>{for(const q of[X-3,X+a+.9]){rect(c,q,Y-.4,2.1,b+.8,k);rect(c,q,Y+b*.45,2.1,.5,sh(k,-.3))}},
  slats=(x0,y0,a,b)=>{for(let q=y0+1.7;q<y0+b;q+=1.8){c.globalAlpha=rr(.3,.6);rect(c,x0,q,a,.45,dk)}c.globalAlpha=1},
  door=X=>{const H=h*.42;rect(c,X-.7,y-H-.7,6.2,H+.7,'#e5d8c4');rect(c,X,y-H,4.8,H,pick(['#5f7560','#7a4038','#48647a','#6a4a3c']));rect(c,X+1,y-H+1,2.8,H*.34,'#f0cf92');rect(c,X-1.4,y-1,7.6,1.4,SNOWS);ell(c,X+2.4,y-H*.42,1.1,1.1,'#4f6b50');ell(c,X+2.4,y-H*.42+.9,.45,.45,'#c04a42')};
 /* snow trodden and heaped round the walls */
 for(let i=0;i<5;i++)ell(c,x+rr(-3,w+3),y+rr(.4,2),rr(4,9),rr(1,2),pick([SNOW,SNOWS]));
 rect(c,x,y-h,w,h,col);for(let i=0;i<7;i++){c.globalAlpha=.16;ell(c,x+rr(2,w-2),y-rr(3,h),rr(2,6),rr(.8,2),pick(['#fff4e0','#7a5a5a']))}c.globalAlpha=1;
 rect(c,x,y-4*s-1,w,4*s+1,st);for(let q=x+1;q<x+w-1;q+=rr(2.4,4))rect(c,q,y-rr(1.4,2.6),rr(1.4,2.4),1,pick(['#8c858f','#bdb5b4']));
 const chim=(X,Y)=>{rect(c,X,Y-8*s-2,5.6*s+1,10*s+3,'#9b7467');shadeH(c,X+2,Y-8*s-2,5.6*s-1,10*s+3,0,.3);for(let q=0;q<3;q++)rect(c,X,Y-q*2.2,5.6*s+1,.4,'#6b4c4a');rect(c,X-.6,Y-8*s-2.6,5.6*s+2.2,1.2,'#77564f');snowOn(c,X-.7,Y-8*s-2.4,X+5.6*s+1.7,Y-8*s-2.4,1.7);if(R()<.6)smokes.push({x:X+2,y:Y-9*s-4,s:.26,li:L,t:R()})};
 if(chalet){const px=x+w/2,py=y-h-w*.36,ex=5*s+1.4,ey=ex*.72;L.ridges.push([px-3,px+3,py,s]);
  poly(c,[[x,my],[x,y-h],[px,py],[x+w,y-h],[x+w,my]],wood);c.save();c.beginPath();c.moveTo(x,my);c.lineTo(x,y-h);c.lineTo(px,py);c.lineTo(x+w,y-h);c.lineTo(x+w,my);c.clip();slats(x,py,w,my-py);shadeH(c,px,py,w/2,my-py,0,.3);c.restore();shadeH(c,px,my,w/2,h*.5,0,.26);
  chim(x+w*.7,y-h-w*.12);
  for(const d of[-1,1]){line(c,[[px,py-.6],[px+d*(w/2+ex),y-h+ey-.2]],dk,2.4);line(c,[[px,py-1.8],[px+d*(w/2+ex),y-h+ey-1.4]],d<0?SNOW:SNOWS,2.8);ell(c,px+d*(w/2+ex-.6),y-h+ey-1,2,1.6,d<0?SNOW:SNOWS)}ell(c,px,py-2,2.4,1.6,SNOW);
  shut(px-2.2,y-h-w*.1,4.4,4.6,dk);win(px-2.2,y-h-w*.1,4.4,4.6);
  for(const q of[.2,.62]){shut(x+w*q,my-7.2,4.6,5,sh(wood,-.18));win(x+w*q,my-7.2,4.6,5)}
  /* balcony with snow on its rail and boxes of fir twigs */
  rect(c,x-1.2,my,w+2.4,1.3,dk);for(let q=x-.6;q<x+w+1;q+=1.9)rect(c,q,my-2.6,.7,2.8,sh(wood,.12));rect(c,x-1.2,my-3,w+2.4,.8,dk);snowOn(c,x-1.4,my-2.9,x+w+1.4,my-2.9,1.3);rect(c,x,my+1.3,w,1.4,'rgba(50,34,60,.3)');
  door(x+w*.42);win(x+w*.12,y-h*.36,4.8,4);win(x+w*.74,y-h*.36,4.8,4)}
 else{const rh=25*s,ex=5*s,half=R()<.55,X0=x-ex,X1=x+w+ex,a=x+w*.12,b=x+w*.88;L.ridges.push([a,b,y-h-rh,s]);
  if(half){for(const q of[0,.24,.5,.76,1])rect(c,x+w*q-(q?q<1?.5:1:0),y-h,1,h-3,wood);rect(c,x,my-.4,w,1,wood);line(c,[[x+w*.02,my],[x+w*.22,y-h]],wood,.8);line(c,[[x+w*.98,my],[x+w*.78,y-h]],wood,.8)}else{rect(c,x,y-h,w,h*.42,wood);slats(x,y-h,w,h*.42)}
  shadeH(c,x+w*.5,y-h,w*.5,h,0,.32);const n=h*.5;for(const q of[.08,.36,.8]){const X=x+w*q,Y=y-h+n*.42;shut(X,Y,4.8,5.2,pick(['#5f7560','#7a4038','#48647a']));win(X,Y,4.8,5.2)}
  door(x+w*.62);win(x+w*.14,y-h*.38,5,4.2);win(x+w*.36,y-h*.38,5,4.2);
  chim(x+w*(R()<.5?.24:.7),y-h-rh*.8);
  rect(c,X0+1,y-h,X1-X0-2,1.8,'rgba(50,34,60,.34)');poly(c,[[X0,y-h+.8],[a,y-h-rh],[b,y-h-rh],[X1,y-h+.8]],roof);
  poly(c,[[X0+1.6,y-h-1.6],[a,y-h-rh-1.2],[b,y-h-rh-1.2],[X1-1.6,y-h-1.6]],SNOW);c.globalAlpha=.75;poly(c,[[x+w*.6,y-h-1.6],[x+w*.68,y-h-rh-.8],[b,y-h-rh-.8],[X1-1.6,y-h-1.6]],SNOWS);c.globalAlpha=1;snowOn(c,X0+.8,y-h-1,X1-.8,y-h-1,1.7);
  if(w>38){const X=x+w*.44,Y=y-h-rh*.18;poly(c,[[X,Y],[X,Y-5],[X+3.6,Y-8],[X+7.2,Y-5],[X+7.2,Y]],col);win(X+1.8,Y-5,3.6,4);line(c,[[X-1,Y-4.4],[X+3.6,Y-8.6],[X+8.2,Y-4.4]],dk,1);line(c,[[X-1,Y-5.4],[X+3.6,Y-9.6],[X+8.2,Y-5.4]],SNOW,1.7)}
  icicles(c,X0+2,y-h+.4,X1-X0-4,.24)}
 /* by the wall: firewood under snow, or a bit of fence */
 if(R()<.5){const X=x+w+.6;for(let j=0;j<3;j++)for(let i=0;i<4-(j>1);i++)ell(c,X+1.2+i*2,y-1-j*1.7,1,.95,pick(['#b98a5c','#a3764d','#8a6242']));snowOn(c,X,y-5,X+8,y-5,1.7)}
 else for(let i=0;i<4;i++){const X=x+w+2+i*2.6;rect(c,X,y-4+i*.5,.9,5,'#7a5a4a');ell(c,X+.45,y-4+i*.5,.9,.6,SNOW);if(i<3)line(c,[[X,y-2+i*.5],[X+2.6,y-1.5+i*.5]],'#7a5a4a',.6)}
 for(let i=0;i<4;i++)ell(c,x+rr(0,w),y+rr(1.2,2.4),rr(3,7),rr(.7,1.3),SNOW)}
const hill=new Layer(.25,.26,(c,L)=>{L.firs=[];const p=[[-M,H]];for(let x=-M;x<=W+M;x+=16)p.push([x,hillY(x)]);p.push([W+M,H]);const e=wash(c,p,'#e6eaf6',26,.06);for(let i=0;i<130;i++){const x=rr(-M,W+M),y=hillY(x)+rr(4,130);c.globalAlpha=rr(.1,.35);ell(c,x,y,rr(20,70),rr(1.5,5),'#a9b4d4')}c.globalAlpha=1;keep(41,()=>trail(c,L));e();
 /* trees, cottages and the church, painted back to front */
 const t0=[];for(let i=0;i<330;i++){const x=rr(-M,W+M),y=hillY(x)+rr(-1,120);if(x>1282&&x<1546&&y<446||onPath(x,y,7,30))continue;t0.push([y,(to=c)=>{const s=rr(.55,.95)*(.62+(y-350)/420);if(to==c)L.firs.push([x,y,s]);fir(to,x,y,s)},x])}
 /* lit windows are drawn over the whole layer, so nothing may stand in front of a cottage */
 const huts=[];for(let i=0;i<120&&huts.length<30;i++){const x=rr(700,1900),y=hillY(x)+rr(18,112);if(huts.some(q=>Math.abs(q[0]-x)<54&&Math.abs(q[1]-y)<46)||x>1262&&x<1556&&y<446||onPath(x+12,y,18,26))continue;huts.push([x,y]);t0.push([y,()=>keep(700+huts.findIndex(h=>h[0]==x)*37,()=>cottage(c,L,x,y))])}
 let way=[];keep(1707,()=>{way=trodden(c,huts)});
 /* a fir that would hide a path is painted on nothing, so the others keep their random numbers */
 const dry=mkc(1,1).getContext('2d');for(const q of t0)if(q.length>2&&way.some(p=>Math.abs(p[0]-q[2])<5&&p[1]<q[0]+2&&p[1]>q[0]-15)){const f=q[1];q[1]=()=>f(dry)}
 {const free=t0.filter(q=>q.length<3||!huts.some(h=>q[0]>h[1]&&q[0]-56<h[1]&&q[2]>h[0]-13&&q[2]<h[0]+55));t0.length=0;t0.push(...free)}
 t0.push([CH.y-3,()=>church(c,L)]);
 t0.sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]());L.lights.push([CH.x,CH.y-30,150,.55])},{mist:[430,640,.7],wob:1.1,soft:.45});
const VY=342;
/* the mountain the railway runs into: a rock wall over the tunnel, snowfields and a wooded foot */
const TOP_X=938,CREST=[[520,H],[600,VY+190],[652,VY+66],[680,VY+14],[693,VY+2],[696,VY-50],[702,VY-64],[727,VY-67],[732,VY-86],[740,VY-108],[756,VY-119],[776,VY-131],[808,VY-146],[842,VY-168],[880,VY-181],[910,VY-180],[938,VY-190],[972,VY-184],[1002,VY-170],[1034,VY-144],[1062,VY-122],[1090,VY-88],[1122,VY-52],[1152,VY-8],[1184,VY+36],[1226,VY+98],[1290,VY+196],[1340,VY+300],[1366,H]];
const peak=x=>{for(let i=1;i<CREST.length;i++)if(x<=CREST[i][0]){const a=CREST[i-1],b=CREST[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return H};
function massif(c){const p=[];for(let i=1;i<CREST.length;i++){const a=CREST[i-1],b=CREST[i],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/11));for(let j=0;j<n;j++){const t=j/n,k=a[1]>900?0:1;p.push([a[0]+(b[0]-a[0])*t+rr(-2,2)*k,a[1]+(b[1]-a[1])*t+(rr(-4.5,4.5)+Math.sin(i*3+t*6)*2)*k])}}p.push([1366,H]);
 const e=wash(c,p,'#e0e7f5',30,.05),rock='#8a90ad';
 /* the side away from the light turns away softly; broad hollows run down the slope instead of ribs that meet in a point */
 shadeH(c,950,VY-200,220,H-VY+200,0,.2);rect(c,1170,VY-200,200,H-VY+200,'rgba(45,28,62,.2)');
 /* bare rock only just under the crest */
 for(let i=0;i<210;i++){const x=rr(716,1170),y=peak(x)+3+Math.pow(R(),1.6)*46,u=rr(3,13);c.globalAlpha=rr(.12,.42);poly(c,[[x,y],[x+u*rr(.3,.9),y+u*rr(.2,.7)],[x+u*rr(.1,.6),y+u*rr(1,2)],[x-u*rr(.2,.7),y+u*rr(.6,1.3)]],sh(rock,rr(-.18,.14)))}c.globalAlpha=1;
 for(const[x,y,u,v]of[[836,VY-92,46,16],[930,VY-70,70,20],[1004,VY-28,60,18],[880,VY-14,56,16],[1096,VY+22,48,20],[960,VY+48,80,20]]){c.globalAlpha=.16;ell(c,x,y,u,v,'#707aa8');c.globalAlpha=.5;ell(c,x-8,y-v*.8,u*.9,v*.45,'#f3f5ff')}c.globalAlpha=1;
 for(let i=0;i<34;i++){const x=rr(700,1200),y=rr(VY-20,VY+240);if(y<peak(x)+30)continue;c.globalAlpha=rr(.12,.35);ell(c,x,y,rr(20,60),rr(2,6),'#a9b4d4')}c.globalAlpha=1;e();
 for(let i=1;i<p.length;i++)if(p[i][1]<VY+120&&p[i][0]>690)line(c,[p[i-1],p[i]],'#f6f8ff',2.6)}
/* the tunnel mouth, seen at an angle: it faces back along the track. The train passes in front of its far side and behind its near side */
const TUN={x:706,rx:11.5,ry:23,sp:VY-31,fl:VY-5};
function portal(c){const{x,rx,ry,sp,fl}=TUN,st='#9a8f97',mouth=(e=0,f=0)=>{c.beginPath();c.moveTo(x-rx-e,fl+f);c.lineTo(x-rx-e,sp);c.ellipse(x,sp,rx+e,ry+e,0,Math.PI,0);c.lineTo(x+rx+e,fl+f+(e?7:3));c.closePath()};
 /* deck up to the mouth */
 rect(c,600,VY-6,x-600,8,sh('#b5a59c',.06));rect(c,600,VY+2,x-604,12,'#b5a59c');rect(c,600,VY+14,x-606,6,sh('#b5a59c',.16));shadeH(c,650,VY-6,x-650,26,0,.3);snowOn(c,600,VY-5,684,VY-5,4);
 /* the vault comes a little way out of the slope; the mountain itself begins right behind it */
 {const D=17,ox=rx+8,oy=ry+7,B=fl+15;c.save();c.beginPath();c.moveTo(x,sp-oy);c.lineTo(x+D,sp-oy+1);c.ellipse(x+D,sp+1,ox,oy,0,-Math.PI/2,0);c.lineTo(x+D+ox,B);c.lineTo(x,B);c.closePath();c.fillStyle=st;c.fill();c.clip();
  for(let j=0;j<13;j++)for(let i=0;i<6;i++){c.globalAlpha=rr(.3,.75);rect(c,x+4+i*8.4+(j%2)*4.2,sp-oy+j*5.6,7.6,4.8,sh(st,rr(-.26,.1)))}c.globalAlpha=1;shadeH(c,x+8,sp-oy,D+ox-8,80,0,.34);c.restore()}
 /* arch stones, heavier on the near side */
 const n=17;for(let i=0;i<n;i++){const a=Math.PI*(1+(i+.5)/n),w=5+3.4*(i/n),d=Math.PI/n/2*.86,P=(b,o)=>[x+Math.cos(b)*(rx+o),sp+Math.sin(b)*(ry+o)];poly(c,[P(a-d,0),P(a-d,w),P(a+d,w),P(a+d,0)],sh('#b3a7a8',i==8?.2:rr(-.14,.12)))}
 for(let j=0;j<4;j++){rect(c,x-rx-5,sp+1+j*6.6,5,5.8,sh('#b3a7a8',rr(-.24,-.04)));rect(c,x+rx,sp+1+j*8.6,8.6,7.8,sh('#b3a7a8',rr(-.06,.16)))}
 /* inside: the far wall catches a little light, then darkness */
 mouth();c.save();c.clip();const f=c.createLinearGradient(x-rx,0,x+rx,0);f.addColorStop(0,'#6f6373');f.addColorStop(.35,'#3d3448');f.addColorStop(.7,'#231e33');rect(c,x-rx-2,sp-ry-2,2*rx+4,ry+40,f);for(let j=0;j<8;j++)rect(c,x-rx,sp-14+j*6,7,.8,'rgba(30,24,44,.5)');c.restore();mouth();c.strokeStyle='#3b2d3d';c.globalAlpha=.5;c.lineWidth=.9;c.stroke();c.globalAlpha=1;
 /* above the vault the mountain breaks off: a bare rock face over a snowy ledge */
 for(let i=0;i<70;i++){const v=R(),X=729+v*13+Math.pow(R(),1.4)*26,Y=VY-68-v*38+rr(-3,5),u=rr(3,8);c.globalAlpha=rr(.35,.85)*(1-cl((X-738-v*8)/26));poly(c,[[X,Y],[X+u*.7,Y+u*.3],[X+u*.55,Y+u*1.9],[X-u*.15,Y+u*1.5]],sh('#83839f',rr(-.26,.16)))}c.globalAlpha=1;
 /* snow lies on the vault and closes over it from the slope behind */
 for(let i=0;i<=16;i++){const a=-Math.PI*(.86-.8*i/16),k=Math.cos(a),X=x+k*(rx+6)+(k>0?i*.9:0),Y=sp+Math.sin(a)*(ry+7);if(i<13)ell(c,X,Y-1.6,rr(4,6.4),rr(2.2,3.6),i%4==3?SNOWS:SNOW)}
 for(let i=0;i<22;i++){const t=i/21,X=x+15+Math.sin(t*1.7)*18+rr(-1,2),Y=sp-ry-9+t*(ry+48);ell(c,X+7,Y,rr(8,12),rr(4,6.5),i%4==2?'#c9d2e8':'#e3e9f6')}
 for(let i=0;i<24;i++){const t=i/23;ell(c,693+t*55,VY+15+t*6+rr(-1.5,2),rr(6,9)+t*5,rr(3,5)+t*2,i%4==1?'#cfd8ec':'#e6ebf7')}}
/* everything the train may cover: up to the inner edge of the near side of the arch */
const beforeArch=()=>{const{x,rx,ry,sp,fl}=TUN;g.beginPath();g.moveTo(-M,0);g.lineTo(x,0);g.lineTo(x,sp-ry);g.ellipse(x,sp,rx,ry,0,-Math.PI/2,0);g.lineTo(x+rx,fl+6);g.lineTo(-M,fl+6);g.closePath()};
/* the spur of the same mountain behind the track: from the ledge over the vault down to the bridge, then on behind the piers into the valley */
function spur(c){const k=[[428,H],[440,VY+350],[466,VY+288],[496,VY+232],[530,VY+180],[562,VY+136],[596,VY+93],[618,VY+69],[640,VY+30],[660,VY-9],[673,VY-27],[682,VY-37],[692,VY-55],[700,VY-73],[720,VY-76],[734,VY-102]],p=[];for(let i=1;i<k.length;i++){const a=k[i-1],b=k[i],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/10));for(let j=0;j<n;j++){const t=j/n,q=i>1?1:0;p.push([a[0]+(b[0]-a[0])*t+rr(-1.6,1.6)*q,a[1]+(b[1]-a[1])*t+rr(-2.4,2.4)*q])}}
 const top=x=>{for(let i=1;i<k.length;i++)if(x<=k[i][0]){const a=k[i-1],b=k[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return VY-102},e=wash(c,[...p,[740,VY-102],[740,H]],'#e0e7f5',18,.04);
 for(let i=0;i<120;i++){const x=rr(450,716),y=top(x)+3+Math.pow(R(),1.6)*50,u=rr(3,10);c.globalAlpha=rr(.1,.36);poly(c,[[x,y],[x+u*rr(.3,.9),y+u*rr(.2,.7)],[x+u*rr(.1,.6),y+u*rr(1,2)],[x-u*rr(.2,.7),y+u*rr(.6,1.3)]],sh('#8a90ad',rr(-.18,.14)))}
 for(let i=0;i<16;i++){const x=rr(480,700),y=top(x)+rr(20,190);c.globalAlpha=rr(.12,.3);ell(c,x,y,rr(16,44),rr(2,5),'#a9b4d4')}c.globalAlpha=1;e();
 for(let i=2;i<p.length;i++)line(c,[p[i-1],p[i]],'#f6f8ff',2.4);
 const t=[];for(let i=0;i<300&&t.length<30;i++){const x=rr(470,680),y=rr(VY+44,VY+300);if(y<top(x)+34||R()<.35)continue;t.push([x,y,rr(.8,1.05)*(.88+cl((y-VY)/200)*.4)])}t.sort((a,b)=>a[1]-b[1]).forEach(q=>fir(c,...q,1))}
const viad=new Layer(.34,.17,c=>{keep(83,()=>spur(c));const col='#b5a59c';c.save();c.beginPath();c.rect(-M,VY,800+M,430);for(let x=-M+6;x<740;x+=84){c.moveTo(x,VY+430);c.lineTo(x,VY+62);c.arc(x+33,VY+62,33,Math.PI,0);c.lineTo(x+66,VY+430);c.closePath()}c.fillStyle=col;c.fill('evenodd');c.clip('evenodd');
 for(let j=0;j<42;j++)for(let i=0;i<48;i++){c.globalAlpha=rr(.1,.5);rect(c,-M+(i*18+(j%2)*9),VY+j*7,16.6,5.8,sh(col,rr(-.26,.18)))}keep(52,()=>{for(let j=42;j<62;j++)for(let i=0;i<48;i++){c.globalAlpha=rr(.1,.5);rect(c,-M+(i*18+(j%2)*9),VY+j*7,16.6,5.8,sh(col,rr(-.26,.18)))}});c.globalAlpha=1;for(let x=-M+6;x<740;x+=84)shadeH(c,x+66,VY+50,18,380,.1,.4);shadeV(c,-M,VY+20,860,14,.35);c.restore();
 for(let x=-M+6;x<700;x+=84)for(let i=0;i<=12;i++){const a=Math.PI+i/12*Math.PI;line(c,[[x+33+Math.cos(a)*33,VY+62+Math.sin(a)*33],[x+33+Math.cos(a)*41,VY+62+Math.sin(a)*41]],sh(col,-.3),1)}
 rect(c,-M,VY+14,800+M,6,sh(col,.16));rect(c,-M,VY-6,800+M,8,sh(col,.06));snowOn(c,-M,VY-5,745,VY-5,5);icicles(c,-M,VY+20,760,1);
 keep(77,()=>massif(c));keep(79,()=>portal(c));
 keep(78,()=>{const t0=[];for(let i=0;i<820&&t0.length<270;i++){const x=rr(640,1290),y=rr(VY-150,VY+260),top=peak(x);if(y<top+44||x<764&&y<VY+40&&y>VY-110)continue;const up=cl((VY+40-y)/190);if(R()<up*.62||at(BIG,x*.9|0,y*1.3|0)<.36)continue;t0.push([x,y,rr(.8,1.1)*(.92-up*.1)*(.88+cl((y-VY)/200)*.44)])}
 t0.sort((a,b)=>a[1]-b[1]).forEach(q=>fir(c,...q,1))})},{mist:[420,640,.6]});
const MATS=['plaster','brick','timber','plaster','stone','brick'];
/* a row ends exactly at xs[1]: a house reaching into the next row would leave its lit windows on top of the neighbour */
const row=(xs,base,s,fls,types,L,c,k=0)=>{let x=xs[0],i=0;while(x<xs[1]-2){let w=rr(105,160)*s*1.25;const rest=xs[1]-x,mat=MATS[(i+k)%6];if(rest<w+70*s)w=rest;const o={x,w,base:base(x+w/2),s,fh:74,floors:pick(fls),type:mat=='timber'?'gable':types[i%types.length],mat,col:mat=='timber'?'#e2d3b8':FACADE[(i*4+k)%9],roof:ROOF[(i*2+k)%5],rh:rr(80,115),head:[Math.floor(rr(0,3))],shut:R()<.25?pick(['#6d857d','#7a5a5c','#64788a']):0,box:R()<.4,ch:1};/* clear of the windows of the row behind, and well on its roof */if(k==5&&i==7)o.chx=.74;house(c,L,o);const top=o.base-(74*o.floors+12)*s;L.homes.push({x,w,s,top,fl:o.floors,ridge:o.type=='mans'?.1:.5,tip:top-o.rh*s*{mans:1,gable:1.13,step:1.05,bell:1.1}[o.type]});x+=w-1;i++}};
const back=new Layer(.45,.14,(c,L)=>{const b=x=>690-95*Math.exp(-(((x-1450)/420)**2))+(x<760?26:0);const p=[[-M,H]];for(let x=-M;x<=W+M;x+=20)p.push([x,b(x)-26]);p.push([W+M,H]);wash(c,p,'#dbe2f3',14)();row([760,W+M],b,.62,[2,3,3],['gable','mans','step','bell','gable'],L,c);row([-M,761],b,.62,[2,2,3],['mans','gable','bell','step'],L,c,2);for(let i=0;i<9;i++)L.lights.push([rr(-M,W),b(900)-10,150,.34])},{mist:[500,730,.62],wob:1.2,soft:.6,hang:{no:[3,6,7,12,18],low:{0:1,5:2,9:1,15:1}}});
const mid=new Layer(.66,.06,(c,L)=>{poly(c,[[-M,800],[W+M,800],[W+M,H],[-M,H]],'#d3daf0');row([-M,W+M],()=>806,.86,[2,3,3,2],['bell','step','mans','gable','step'],L,c,5);for(let x=0;x<W;x+=210)L.lights.push([x,812,210,.42])},{mist:[640,850,.45],wob:1.2,soft:.45,hang:{no:[6,9],low:{7:1,11:1}}});
const BASE=890,LAMPS=[128,529,1374,1775,2176];
const cobble=(c,x0,x1,y0,y1,a)=>{for(let y=y0;y<y1;y+=5)for(let x=x0+rr(0,6);x<x1;x+=rr(9,13))if(R()<a*(.4+at(BIG,x*1.4|0,y*4|0))){c.globalAlpha=rr(.25,.6);ell(c,x,y,rr(4,5.6),rr(1.6,2.2),pick(['#a7a3b4','#bab4bd','#928ea6']))}c.globalAlpha=1};
/* the second street runs behind the first row, one flight of steps higher; it shows in the gap between the houses */
const UP=782,SX=1048,GAP=[806,1114];
function upper(c){const x0=780,x1=1140;wash(c,[[x0,UP-22],[x1,UP-22],[x1,UP+8],[x0,UP+8]],'#e6eaf5',12,.05)();cobble(c,x0,x1,UP-18,UP+6,.5);rect(c,x0,UP-23,x1-x0,3,'#b9bccd');
 const col='#a99c98';rect(c,x0,UP+8,x1-x0,70,col);for(let j=0;j<8;j++)for(let i=-1;i<20;i++){c.globalAlpha=rr(.2,.65);rect(c,x0+i*20+(j%2)*10,UP+10+j*8,18.6,6.8,sh(col,rr(-.26,.2)))}c.globalAlpha=1;
 for(const x of[828,892,956]){c.beginPath();c.moveTo(x-15,UP+66);c.lineTo(x-15,UP+34);c.arc(x,UP+34,15,Math.PI,0);c.lineTo(x+15,UP+66);c.closePath();c.fillStyle='#5f5762';c.fill();for(let i=0;i<=8;i++){const a=Math.PI+i/8*Math.PI;line(c,[[x+Math.cos(a)*15,UP+34+Math.sin(a)*15],[x+Math.cos(a)*20,UP+34+Math.sin(a)*20]],sh(col,.2),1.6)}}
 rect(c,x0,UP+6,x1-x0,5,sh(col,.3));shadeV(c,x0,UP+11,x1-x0,10,.4);snowOn(c,x0,UP+7,x1,UP+7,4);icicles(c,x0,UP+11,x1-x0,.8);for(let i=0;i<40;i++)leaf(c,982+rr(-8,6),UP+10+R()*46,4,4,GREEN)}
function stairs(c,L){const n=11,yt=UP+7,yb=868;for(let i=0;i<n;i++){const t=i/(n-1),y=yt+(yb-yt)*i/n,h=(yb-yt)/n,w=44+t*9;rect(c,SX-w,y,2*w,h+1,i%2?'#b3aab0':'#aaa1a9');rect(c,SX-w,y,2*w,h*.52,'#f0f2fa');for(let j=0;j<5;j++){c.globalAlpha=rr(.25,.6);ell(c,SX+rr(-.35,.35)*w,y+h*.28,rr(3,8),h*.2,'#a7a9bd')}c.globalAlpha=1;rect(c,SX-w,y+h*.52,2*w,1,'#7f7888')}
 for(const k of[-1,1]){const p=[[SX+k*44,yt-4],[SX+k*52,yt-4],[SX+k*63,yb+2],[SX+k*53,yb+2]];wash(c,p,'#9d9096',5,.1)();ink(c,[...p,p[0]],.8,.4);snowOn(c,Math.min(SX+k*44,SX+k*52)-1,yt-4,Math.max(SX+k*44,SX+k*52)+1,yt-4,3);line(c,[[SX+k*48,yt-4],[SX+k*58,yb-2]],SNOW,6);
  const x=SX+k*58,b=yb+4;rect(c,x-8,b-26,16,26,'#a59a9e');shadeH(c,x,b-26,8,26,0,.35);rect(c,x-10,b-29,20,4,'#c3b9b8');snowOn(c,x-10,b-29,x+10,b-29,4);lantern(c,L,x,b-31,.8)}
 lantern(c,L,972,UP+8,1.25);ell(c,SX,yb+4,60,4,SNOW)}
/* small post lamp */
function lantern(c,L,x,b,s){const I='#3a3848';rect(c,x-1.3*s,b-30*s,2.6*s,30*s,I);rect(c,x-3.4*s,b-3*s,6.8*s,3*s,I);const q=k=>[[x-3.4*s*k,b-31*s],[x-5*s*k,b-41*s],[x+5*s*k,b-41*s],[x+3.4*s*k,b-31*s]];poly(c,q(1),'#dcc9a2');line(c,[...q(1),q(1)[0]],I,1.1*s);poly(c,[[x-6.4*s,b-41*s],[x,b-47*s],[x+6.4*s,b-41*s]],I);snowOn(c,x-6*s,b-42*s,x+6*s,b-42*s,2.6*s);
 L.lights.push([x,b-34*s,70*s,.6]);L.shops.push(k=>{k.globalAlpha=cl(pal.lamp*1.3);poly(k,q(.8),'#ffe6ae');k.globalAlpha=1});posts.push([x,b-36*s,34*s])}
const posts=[];
/* things people leave about, and small fittings on the walls */
function details(c,L){const sled=(x,b)=>{line(c,[[x-15,b-1],[x+13,b-1],[x+18,b-7]],'#6b4a3a',1.8);rect(c,x-13,b-9,27,3,'#b5563f');for(const q of[-9,8])line(c,[[x+q,b-7],[x+q,b-1]],'#6b4a3a',1.6);line(c,[[x+17,b-7],[x+25,b-2]],'#8a6a50',1);snowOn(c,x-13,b-9,x+14,b-9,2)};
 const crate=(x,b,cols)=>{rect(c,x-13,b-13,26,13,'#9a6f4c');for(let i=0;i<3;i++){rect(c,x-13,b-13+i*4.5,26,3.6,sh('#9a6f4c',rr(-.12,.15)));}rect(c,x-13,b-13,2.4,13,'#77523a');rect(c,x+10.6,b-13,2.4,13,'#77523a');for(let j=0;j<2;j++)for(let i=0;i<6-j;i++)ell(c,x-10+i*4+j*2,b-14.5-j*3.2,2.5,2.4,pick(cols))};
 const barrel=(x,b)=>{round(c,x-9,b-24,18,24,5,'#8a5d42');for(const y of[-20,-6])rect(c,x-9.4,b+y,18.8,2.2,'#4a4450');for(let i=-2;i<3;i++)rect(c,x+i*3.6,b-23,.7,22,'#65432f');shadeH(c,x,b-24,9,24,0,.35);snowOn(c,x-9,b-23,x+9,b-23,4)};
 const skis=(x,b)=>{for(const[q,k]of[[0,'#b5483f'],[5,'#b5483f'],[10,'#4a6a80'],[15,'#4a6a80']]){line(c,[[x+q,b],[x+q+4,b-54]],k,2.2);line(c,[[x+q+4,b-54],[x+q+3,b-58]],k,2)}for(const q of[21,25])line(c,[[x+q,b],[x+q+3,b-40]],'#5a5560',1.1)};
 const board=(x,b)=>{poly(c,[[x-9,b],[x-7,b-24],[x+7,b-24],[x+9,b]],'#7a5442');poly(c,[[x-6.4,b-5],[x-5.2,b-21],[x+5.2,b-21],[x+6.4,b-5]],'#39454a');for(let i=0;i<4;i++){c.globalAlpha=.7;rect(c,x-4+rr(0,1.5),b-19+i*3.4,rr(4,7),1,'#d9dccf')}c.globalAlpha=1;snowOn(c,x-7,b-24,x+7,b-24,2)};
 const post=(x,b)=>{rect(c,x-8,b-30,16,30,'#a5423c');c.beginPath();c.arc(x,b-30,8,Math.PI,0);c.fillStyle='#b54d45';c.fill();rect(c,x-5,b-27,10,1.8,'#4a2530');rect(c,x-4,b-22,8,6,'#e6d8c0');shadeH(c,x,b-36,8,36,0,.3);snowOn(c,x-7,b-35,x+7,b-35,4)};
 const cans=(x,b)=>{for(const q of[0,13]){round(c,x+q,b-17,11,17,2,'#a9b0bb');rect(c,x+q+2,b-21,7,5,'#969daa');rect(c,x+q+1,b-17,2,16,'#cfd5dd');rect(c,x+q,b-9,11,1,'#7f8794')}};
 const pot=(x,b)=>{poly(c,[[x-7,b-11],[x+7,b-11],[x+5,b],[x-5,b]],'#9a5b47');leaf(c,x,b-18,8,30,GREEN);leaf(c,x,b-22,6,5,[SNOW])};
 const wood=(x,b)=>{for(let j=0;j<4;j++)for(let i=0;i<7-j;i++){ell(c,x+i*7+j*3.5,b-4-j*6,3.4,3.2,'#b98d62');ell(c,x+i*7+j*3.5,b-4-j*6,1.8,1.7,'#9a6f4c')}snowOn(c,x+8,b-24,x+34,b-24,4)};
 cans(26,897);crate(176,899,['#c98a4a','#b87436']);crate(204,900,['#a8443c','#c4604a']);board(318,900);pot(346,898);pot(505,898);barrel(556,898);crate(650,900,['#b8606c','#cf8794','#ecd9cf']);sled(1262,900);skis(1392,895);board(1484,901);post(1562,900);barrel(1604,898);pot(1752,898);wood(1846,899);
 /* wall lanterns and wreaths between the shops */
 const lamp=x=>{const y=812;line(c,[[x,y-10],[x,y-16],[x+0,y-20]],'#38323f',2);rect(c,x-4,y-10,8,12,'#38323f');rect(c,x-2.6,y-8,5.2,8,'#f0d79a');poly(c,[[x-5.4,y-10],[x,y-15],[x+5.4,y-10]],'#38323f');snowOn(c,x-5,y-11,x+5,y-11,2);L.lights.push([x,y,60,.5]);L.shops.push(k=>{k.globalAlpha=cl(pal.lamp*1.3);rect(k,x-2.6,y-8,5.2,8,'#ffe6ae');k.globalAlpha=1})};for(const x of[131,333,529,1375,1571,1777])lamp(x);
 keep(904,()=>{lamp(W+63);lamp(W+267);pot(W+86,898);crate(W+178,900,['#c9973f','#7f95a0']);barrel(W+282,898);board(W+368,901)});
 const wreath=(x,y,r)=>{const hang=(c,GREEN,red)=>{for(let i=0;i<22;i++){const a=i/22*TAU;leaf(c,x+Math.cos(a)*r,y+Math.sin(a)*r,r*.38,4,GREEN)}for(let i=0;i<6;i++)ell(c,x+Math.cos(i*1.05+.4)*r,y+Math.sin(i*1.05+.4)*r,1.3,1.3,red);poly(c,[[x-5,y+r+4],[x,y+r],[x+5,y+r+4],[x+2,y+r+1.5],[x-2,y+r+1.5]],red)};
  keep(x,()=>hang(c,GREEN,'#b8473f'));const w=L.wins.find(w=>x>w.x&&x<w.x+w.w&&y+r>w.y&&y-r<w.y+w.h);if(w)w.over=c=>keep(x,()=>hang(c,GREEN.map(q=>A(q,.3)),A('#b8473f',.3)))};
 wreath(231,640-100,11);wreath(1673,436,11);wreath(1472,612-30,10);
 /* weather vane, aerials, a string of lights under two cornices */
 const vane=(x,y)=>{line(c,[[x,y],[x,y-21]],'#4a4450',1.4);line(c,[[x-6.5,y-11.5],[x+6.5,y-11.5]],'#4a4450',1);};for(const q of VANES)vane(...q);
 for(const[x,y]of[[600,376],[1262,376],[70,374]]){line(c,[[x,y],[x,y-34]],'#5a5664',1.2);for(let i=0;i<4;i++)line(c,[[x-9+i*1.2,y-32+i*5],[x+9-i*1.2,y-32+i*5]],'#5a5664',.9)}
 for(const[x,w,y]of[[528,232,488],[1160,214,488],[1776,206,586]])for(let i=0;i<w/11;i++){const t=i*11/w,X=x+4+i*11,Y=y+7+Math.abs(Math.sin(t*Math.PI*4))*5;ell(c,X,Y,1.7,2.2,['#ffd98e','#e88a6a','#9cc4d8','#f3e3b0'][i%4]);if(i%2)L.shops.push(k=>{k.globalAlpha=cl(pal.lamp);ell(k,X,Y,1.7,2.2,'#ffe3a0');k.globalAlpha=1})}
 /* footprints, a manhole, tyre marks */
 for(let k=0;k<7;k++){let x=rr(-M,W),y=rr(1040,1066);const d=rr(-.1,.1);for(let i=0;i<26;i++){c.globalAlpha=.4;ell(c,x,y+(i%2?2.2:-2.2),2.8,1.1,'#98a3c4');x+=11;y+=d*11}}c.globalAlpha=1;
 for(let k=0;k<4;k++){let x=rr(-M,W);for(let i=0;i<18;i++){c.globalAlpha=.4;ell(c,x+i*8,910+(i%2?1.5:-1.5)+k,2,.8,'#98a3c4')}}c.globalAlpha=1;
 for(const x of[640,1290]){ell(c,x,968,19,5,'#5f6078');ell(c,x,967.4,16.5,4,'#74758c');for(let i=-3;i<4;i++)line(c,[[x+i*4,964.6],[x+i*4,970]],'#5f6078',.8)}}
/* square, pavements and road up to X */
function ground(c,L,X){const k=(X+M)/(W+2*M);
 wash(c,[[-M,BASE-4],[700,BASE-4],[780,846],[1140,846],[1220,BASE-4],[X,BASE-4],[X,H],[-M,H]],'#eceff8',40,.05)();stairs(c,L);
 cobble(c,770,1150,868,920,.62);cobble(c,-M,X,896,922,.5);
 rect(c,-M,922,X+M,5,'#b5b2c0');for(let x=-M;x<X;x+=34)rect(c,x,922,1.2,5,'#77748c');shadeV(c,-M,927,X+M,5,.35);const er=wash(c,[[-M,927],[X,927],[X,1022],[-M,1022]],'#85869c',50,.1);
 cobble(c,-M,X,930,1022,.42);
 for(let i=0;i<330*k;i++){c.globalAlpha=rr(.2,.7);ell(c,rr(-M,X),rr(930,1020),rr(12,80),rr(.8,3),pick(['#d8ddea','#eceff8','#666a86','#a5a9bf','#eceff8']))}c.globalAlpha=1;er();
 /* zebra crossing: bars parallel to the traffic, stacked kerb to kerb, growing towards the viewer */
 for(let i=0;i<7;i++){const t=i/6,y=931+i*12.9+t*1.5,h=6+t*2.2,w=60+t*7;c.globalAlpha=.9;poly(c,[[960-w,y],[960+w,y],[960+w+1,y+h],[960-w-1,y+h]],'#f3f2f0');for(let j=0;j<7;j++){c.globalAlpha=rr(.2,.6);ell(c,960+rr(-w,w),y+rr(0,h),rr(3,11),rr(.6,1.6),'#8f90a6')}}c.globalAlpha=.75;rect(c,1050,931,5,40,'#f3f2f0');rect(c,862,976,5,43,'#f3f2f0');c.globalAlpha=1;
 for(const y of[983,1003]){rect(c,-M,y,X+M,3.2,'#4d4e64');rect(c,-M,y,X+M,1,'#d5dae8')}

 wash(c,[[-M,1022],[X,1022],[X,H],[-M,H]],'#f2f3fa',36,.045)();cobble(c,-M,X,1030,H,.26);rect(c,-M,1020,X+M,6,'#bdbccb');snowOn(c,-M,1022,X,1022,5);
 for(let i=0;i<190*k;i++){c.globalAlpha=.4;ell(c,rr(-M,X),rr(1034,1078),rr(3,7),rr(1.2,2.2),'#a9b3d0')}c.globalAlpha=1;}
/* the side of a house on the square, seen at a slant: the floors, bands and windows of its front go on round the corner and run together towards the horizon.
   x is the corner, k the way the wall goes; d is the depth along the wall, 0 at the corner and 1 at the back */
const cornerW=[];
/* a friend's room shines round the corner as bright as the friend's own window */
function corners(){for(const z of cornerW){z.of||=front.wins.filter(w=>Math.abs(w.y+w.h/2-z.row)<12&&(z.k>0?w.x+w.w<=z.edge:w.x>=z.edge)).sort((a,b)=>z.k*(b.x-a.x))[0];const w=z.of,a=taken(w)?cl(F[w.seat].lv*1.15):w.lv*(1-.45*(w.shut||0));if(a>.01){g.globalAlpha=a;g.drawImage(z.cn,z.x,z.y,z.w,z.h)}}g.globalAlpha=1}
function flank(c,L,x,k,o){const HZ=668,W0=46,s1=.811,sc=d=>1/(1+(1/s1-1)*d),X=(d,out=0)=>x+k*(W0*(1-sc(d))/(1-s1)+out*sc(d)),Y=(y,d)=>HZ+(y-HZ)*sc(d),P=(d,y,out)=>[X(d,out),Y(y,d)],Q=(d0,d1,y0,y1,f,out=0,g=c)=>poly(g,[P(d0,y0,out),P(d1,y0,out),P(d1,y1,out),P(d0,y1,out)],f);
 const fh=96,top=BASE-3*fh-116,rh=104,col=sh(o.col,-.17),stone=sh(o.col,.16),st=sh(stone,-.12);
 const e=wash(c,[P(0,top),P(1,top),P(1,BASE),P(0,BASE)],col,14,.1);
 if(o.mat=='stone')for(let j=0;j<(BASE-top)/13;j++)for(let i=-1;i<7;i++){const a=(i+(j%2)*.5)*.17;c.globalAlpha=rr(.2,.6);Q(cl(a),cl(a+.158),top+j*13,top+j*13+11.8,sh(col,rr(-.2,.16)))}
 else{for(const[a,y]of[[.52,top+150],[.2,top+330]])for(let j=0;j<6;j++)for(let i=0;i<3;i++){c.globalAlpha=rr(.4,.8);const q=a+(i+(j%2)*.5)*.075+rr(-.01,.01);Q(q,q+.066,y+j*5.2,y+j*5.2+4.2,sh('#a5694f',rr(-.25,.1)))}for(let i=0;i<16;i++){c.globalAlpha=rr(.05,.14);const a=R(),y=top+R()*300;Q(a,a+rr(.02,.09),y,y+rr(20,80),sh(col,-.6))}}
 c.globalAlpha=1;shadeH(c,k>0?x:x-W0,top,W0,BASE-top,k>0?.05:.3,k>0?.3:.05);
 /* corner stones, near and far */
 for(let i=0;i<(BASE-top)/11;i++){Q(0,i%2?.075:.13,top+i*11,top+i*11+10,sh(st,rr(-.12,.06)));Q(i%2?.94:.9,1,top+i*11,top+i*11+10,sh(st,rr(-.2,0)))}
 for(let i=0;i<3;i++){const y=BASE-116-i*fh;Q(0,1,y-4,y-1,sh(stone,.12));Q(0,1,y-1,y+1.6,sh(stone,-.2));c.globalAlpha=.3;Q(0,1,y+1.6,y+9,'#2d1c3e');c.globalAlpha=1}
 /* windows on the same lines as those of the front */
 for(let i=0;i<3;i++)for(const d of[.2,.56]){const y=BASE-116-(i+1)*fh+21,h=61,a=d,b=d+.2,t=.028;Q(a-t*.4,b+t*1.6,y-3,y+h+7,'rgba(45,28,62,.28)');Q(a-t,b+t,y-4,y+h+3,stone);Q(a-t*1.5,b+t*1.5,y-10,y-4,sh(stone,.12));Q(a-t*1.5,b+t*1.5,y+h+2,y+h+6,sh(stone,.16));
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#63748f');g.addColorStop(1,'#38425c');Q(a,b,y,y+h,g);const bars=q=>{const F='#e6dac6';Q(a,a+.022,y,y+h,F,0,q);Q(b-.022,b,y,y+h,F,0,q);Q((a+b)/2-.013,(a+b)/2+.013,y,y+h,F,0,q);for(const v of[0,.29,.64,.965])Q(a,b,y+h*v,y+h*v+1.8,F,0,q)};bars(c);Q(a,a+.012,y,y+h,'rgba(45,28,62,.4)');
  const r=R(),w=pick(WARM),glass=q=>{const f=q.createLinearGradient(0,y,0,y+h);f.addColorStop(0,sh(w,.1));f.addColorStop(1,sh(w,-.16));Q(a,b,y,y+h,f,0,q);q.globalAlpha=.55;Q(a,a+.055,y,y+h,'#c98f6a',0,q);Q(b-.055,b,y,y+h,'#c98f6a',0,q);q.globalAlpha=1;bars(q)};
  /* the window by the corner looks out of the same room as the last window of the front: they are lit together (corners()) */
  if(d<.5){const X0=k>0?x:x-W0,cn=mkc(W0*S,(h+4)*S),q=cn.getContext('2d');q.setTransform(S,0,0,S,-X0*S,-(y-2)*S);glass(q);cornerW.push({cn,x:X0,y:y-2,w:W0,h:h+4,edge:x,k,row:y+h/2})}else L.shops.push(q=>{if(r<=pal.on)glass(q)});
  snowOn(c,...(k>0?[...P(a-t*1.5,y+h+2),...P(b+t*1.5,y+h+2)]:[...P(b+t*1.5,y+h+2),...P(a-t*1.5,y+h+2)]),2);snowOn(c,...(k>0?[...P(a-t*1.5,y-10),...P(b+t*1.5,y-10)]:[...P(b+t*1.5,y-10),...P(a-t*1.5,y-10)]),2.2)}
 /* the board of the shop goes on round the corner, below it a plinth */
 Q(0,1,BASE-112,BASE-84,sh(o.shop,-.2));Q(0,1,BASE-112,BASE-109,sh(o.shop,.2));Q(0,1,BASE-87,BASE-84,sh(o.shop,.08));c.globalAlpha=.35;Q(0,1,BASE-84,BASE-74,'#2d1c3e');c.globalAlpha=1;Q(0,1,BASE-20,BASE,sh(st,-.18));Q(0,1,BASE-22,BASE-19,sh(st,.1));e();
 /* the slope of the roof: courses of tiles between the two hips */
 const C=(d,v)=>{const y=top-rh*v,out=6-25*v;return[X(d,out),Y(y,d)]},rf=sh(o.roof,k>0?-.2:-.1),q=wash(c,[C(0,0),C(0,1),C(1,1),C(1,0)],rf,9,.12),n=15;
 for(let j=n;j>=0;j--)for(let i=-1;i<11;i++){const a=(i+(j%2)*.5)/10.5,b=a+.088,v=j/n,A=C(cl(a),v),B=C(cl(b),v),D=C(cl(b),v+1/n),E=C(cl(a),v+1/n);c.globalAlpha=rr(.35,.85);poly(c,[A,B,D,E],sh(rf,rr(-.2,.2)));c.globalAlpha=.4;line(c,[A,B],sh(rf,-.5),.8)}c.globalAlpha=1;
 for(let i=0;i<15;i++){const v=1-Math.pow(R(),1.6)*.75,[a,b]=C(R(),v);c.save();c.translate(a,b);c.rotate(k*.62);c.globalAlpha=rr(.55,.95);ell(c,0,0,rr(5,13)*(.4+v*.7),rr(2,5),R()<.3?SNOWS:SNOW);c.restore()}for(let i=0;i<8;i++){const[a,b]=C(R(),rr(.01,.08));c.save();c.translate(a,b);c.rotate(k*.62);c.globalAlpha=rr(.6,.95);ell(c,0,0,rr(5,11),rr(2,4),SNOW);c.restore()}c.globalAlpha=1;q();
 /* a dormer looking over the square: its cheek is turned to us */
 {const d0=.34,d1=.66,y0=top-58,y1=top-16,u=-3,a=P(d0,y0,u),b=P(d1,y0,u),a1=P(d0,y1,u),b1=P(d1,y1,u),m=P((d0+d1)/2,y0-20,u);poly(c,[a,a1,[a[0]-k*13,a[1]+1]],sh(o.col,-.05));poly(c,[a,b,b1,a1],stone);const g0=P(d0+.08,y0+5,u),g1=P(d1-.08,y0+5,u),g2=P(d1-.08,y1-5,u),g3=P(d0+.08,y1-5,u);poly(c,[g0,g1,g2,g3],'#4a5872');line(c,[[(g0[0]+g1[0])/2,(g0[1]+g1[1])/2],[(g3[0]+g2[0])/2,(g3[1]+g2[1])/2]],'#e6dac6',1);poly(c,[P(d0-.05,y0+1,u),m,P(d1+.05,y0+1,u)],sh(o.col,-.12));
  poly(c,[P(d0-.07,y0+2,u),m,[m[0]-k*21,m[1]+2],[a[0]-k*17,a[1]+1]],SNOWS);poly(c,[P(d0-.07,y0,u),[m[0],m[1]-2],[m[0]-k*20,m[1]-1],[a[0]-k*15,a[1]-2]],SNOW);line(c,[[m[0],m[1]-1],P(d1+.07,y0+1,u)],SNOW,3);if(R()<.9)L.shops.push(q=>{if(pal.on<.3)return;poly(q,[g0,g1,g2,g3],'#f3bd6c');line(q,[[(g0[0]+g1[0])/2,(g0[1]+g1[1])/2],[(g3[0]+g2[0])/2,(g3[1]+g2[1])/2]],'#e6dac6',1)})}
 /* cornice, gutter snow and the ridge */
 poly(c,[P(0,top-3,6),P(1,top-3,6),P(1,top+4,3),P(0,top+4,3)],sh(stone,.12));for(let i=0;i<12;i++)Q(i/12,i/12+.045,top+4,top+9,sh(stone,-.14));c.globalAlpha=.34;Q(0,1,top+9,top+26,'#2d1c3e');c.globalAlpha=1;
 const SN=(A,B,t)=>k>0?snowOn(c,A[0],A[1],B[0],B[1],t):snowOn(c,B[0],B[1],A[0],A[1],t);SN(P(0,top-3,8),P(1,top-3,8),5);SN(C(0,1),C(1,1),7);line(c,[C(0,0),C(0,1)],SNOW,3.4);line(c,[C(1,0),C(1,1)],SNOWS,2.4);for(let i=0;i<9;i++){const[a,b]=P(R(),top,7);poly(c,[[a-1.2,b],[a+1.2,b],[a,b+rr(4,11)]],'rgba(226,235,250,.85)')}
 line(c,[P(1,top+6),P(1,BASE)],'#6e6f7d',2.4)}
const front=new Layer(1,0,(c,L)=>{seats.length=0;cornerW.forEach(z=>drop(z.cn));cornerW.length=0;leaves.length=0;posts.length=0;fairy.length=0;
 /* square, pavements and road */
 upper(c);
 /* the ground is painted wider than W; a first pass over nothing uses up the random numbers the houses are used to */
 {const s0=seed;ground(mkc(1,1).getContext('2d'),{lights:[],shops:[]},W+M);const s1=seed;seed=s0;posts.length=0;ground(c,L,W+M+EX);seed=s1}
 /* side walls facing the square */
 /* the old plain walls are painted on nothing: they use up the random numbers the houses are used to */
 {const dry=mkc(1,1).getContext('2d'),D={wins:[],lights:[],shops:[]};((c,L)=>{for(const[x,k,t,col]of[[760,1,488,'#b98a74'],[1160,-1,488,'#9d9490']]){const p=[[x,BASE],[x,t],[x+k*46,t+34],[x+k*46,BASE-44]],e=wash(c,p,sh(col,-.14));wallTex(c,{mat:'brick'},k>0?x:x-46,t,46,BASE,.9,sh(col,-.14));shadeV(c,x-50,t+20,100,40,.4);e();poly(c,[[x,t],[x-k*18,t-100],[x+k*20,t-62],[x+k*50,t+36]],SNOWS);snowOn(c,Math.min(x,x+k*50),k>0?t:t+36,Math.max(x,x+k*50),k>0?t+36:t,6);for(const y of[t+74,t+170,t+270])win(c,L,x+k*23-8,y,16,44,{s:.5,stone:sh(col,.2)})}})(dry,D)}
 keep(611,()=>{flank(c,L,760,1,{col:'#d0a58c',roof:'#84524e',shop:'#506a63'});flank(c,L,1160,-1,{col:'#bdb3a8',roof:'#5c706f',shop:'#84504a',mat:'stone'})});
 /* cols: s = single window, p = three-light window; fr: [friend, floor, which p] */
 const H0=[
  {x:-62,w:192,floors:3,type:'mans',mat:'stone',col:'#a3b0b4',roof:'#5d697c',cols:'sp',head:[0,1,0],shop:['flower','#5f7560','#b8707c'],fr:[[0,1]]},
  {x:130,w:202,floors:2,type:'step',mat:'brick',col:'#bb7f69',stone:'#dfcbb0',cols:'sps',head:[2],shop:['bread','#6d4a48','#c08a4c'],fr:[[1,0],[10,1]],frame:'#efe4d0'},
  {x:332,w:196,floors:3,type:'bell',mat:'plaster',col:'#e0c698',cols:'ps',head:[0,1,0],shop:['book','#48647a','#d8c49a'],fr:[[2,2],[3,0]],bal:1,fairy:[WHITE,WHITE],ivy:-1},
  {x:528,w:232,floors:3,type:'mans',mat:'plaster',col:'#d0a58c',roof:'#84524e',cols:'sps',head:[1,0,0],shop:['cafe','#506a63','#a4584c'],fr:[[4,1],[11,2]],box:1,ch:2},
  {x:1160,w:214,floors:3,type:'mans',mat:'stone',col:'#bdb3a8',roof:'#5c706f',cols:'psp',head:[1,0,2],shop:['toy','#84504a','#4f8078'],fr:[[5,2],[6,0,1],[13,0]],bal:1,fairy:[0,0,MIXED],ch:2},
  {x:1374,w:196,floors:2,type:'gable',mat:'timber',col:'#e4d2ae',cols:'sp',posts:[.02,.4,.98],head:[0],shop:['tea','#565873','#6b8a80'],fr:[[7,1],[12,0]],frame:'#efe4d0',box:1},
  {x:1570,w:206,floors:3,type:'step',mat:'brick',col:'#ad7770',stone:'#dccab8',cols:'sps',head:[2],shop:['music','#4a4a5c','#c2954f'],fr:[[8,1]],bal:2,fairy:[0,WHITE],ivy:1},
  {x:1776,w:206,floors:2,type:'gable',mat:'plaster',col:'#d9ceb6',cols:'ps',head:[1,0],shop:['cheese','#8e6a48','#b8954f'],fr:[[9,1],[14,0]],box:1}];
 for(const h of H0)house(c,L,{base:BASE,s:1,fh:96,rh:104,...h});
 /* beyond W: seen only from an upright screen */
 keep(903,()=>{for(const h of[{x:W+62,w:204,floors:3,type:'bell',mat:'plaster',col:'#9fb0a6',cols:'ps',head:[1,0,2],shop:['clock','#5a4a5e','#c08a5c'],bal:1,fairy:[WHITE],ivy:-1},{x:W+266,w:182,floors:3,type:'mans',mat:'brick',col:'#b98a6c',roof:'#5d6480',stone:'#e2d2ba',cols:'sp',head:[2,0,1],shop:['sweets','#9a5a62','#7fa39a'],box:1}])house(c,L,{base:BASE,s:1,fh:96,rh:104,...h})});
 /* a bicycle by the bookshop */
 {const x=398,b=898,k='#4a5a66';for(const q of[0,34]){c.beginPath();c.arc(x+q,b-11,11,0,TAU);c.strokeStyle='#3d3844';c.lineWidth=1.8;c.stroke();for(let i=0;i<6;i++)line(c,[[x+q,b-11],[x+q+Math.cos(i)*10,b-11+Math.sin(i)*10]],'#8a8694',.5)}line(c,[[x,b-11],[x+10,b-27],[x+28,b-27],[x+15,b-11],[x,b-11]],k,2);line(c,[[x+15,b-11],[x+9,b-31]],k,2);line(c,[[x+34,b-11],[x+27,b-34],[x+33,b-36]],k,2);line(c,[[x+5,b-32],[x+13,b-32]],'#3d3844',3);snowOn(c,x+5,b-33,x+13,b-33,2);rect(c,x+30,b-34,12,9,'#a5784f')}
 for(const[x,k]of[[792,0],[1138,1]])kiosk(c,L,x,k);
 for(const x of LAMPS)L.lights.push([x,812,240,.6],[x,1046,250,.85,.2],[x,960,230,.36,.3]);
 details(c,L);
 {const w=L.wins.find(w=>w.p&&w.x>SPOTS.fire.x&&w.x<SPOTS.fire.x+40&&w.y>690&&w.y<710);w.home=1;w.r=0;w.tv=false}
 L.lights.push([960,880,330,.5,.32],[960,700,300,.25],[1048,800,150,.5],[960,790,170,.4,.4])},{wob:1.1,soft:.3,wide:1});
function kiosk(c,L,x,k){const b=904;rect(c,x-42,b-58,84,58,'#8f6448');for(let i=0;i<14;i++){rect(c,x-42+i*6,b-24,5,24,sh('#8f6448',rr(-.2,.15)));rect(c,x-42+i*6,b-58,.8,58,'#5f4335')}rect(c,x-34,b-50,68,26,'#3a2f3a');rect(c,x-41,b-24,82,4,'#b98d62');shadeV(c,x-40,b-20,80,7,.4);for(let i=0;i<12;i++){const u=9,v=6;poly(c,[[x-54+i*u,b-56],[x-36+i*v,b-84],[x-36+(i+1)*v,b-84],[x-54+(i+1)*u,b-56]],i%2?'#e9dcc6':k?'#5a7a68':'#a5524a')}shadeV(c,x-42,b-56,84,8,.45);snowOn(c,x-38,b-83,x+38,b-83,8);for(let i=0;i<9;i++)ell(c,x+rr(-46,46),b-rr(60,72),rr(5,12),rr(1.6,3.4),SNOW);
 L.shops.push(q=>{const f=q.createLinearGradient(0,b-50,0,b-24);f.addColorStop(0,'#f6d193');f.addColorStop(1,'#d98f55');rect(q,x-34,b-50,68,26,f);for(let i=0;i<9;i++)ell(q,x-31+i*7.6,b-48+Math.sin(i*1.4)*1.5,1.8,1.8,['#b8473f','#5a8068','#d9a550'][i%3]);for(let i=0;i<8;i++)ell(q,x-30+i*8.4,b-26.5,3,2,['#a8683a','#c9954a','#944a45'][i%3])});L.lights.push([x,b+8,110,.66,.35])}

const bulbs=[];
const TX=890;
const tree=new Layer(1,0,(c,L)=>{bulbs.length=0;const X=TX,b=918,h=332,n=13;rect(c,X-7,b-34,14,34,'#6d5044');poly(c,[[X-28,b-14],[X+28,b-14],[X+22,b+4],[X-22,b+4]],'#99544a');shadeH(c,X-28,b-14,56,18,0,.45);snowOn(c,X-27,b-14,X+27,b-14,3);
 for(let i=0;i<n;i++){const y=b-24-i*h/(n+.4),w=(1-i/(n+.9))*92+6,hh=h/n*2,col=['#3d5f50','#466b59','#375648'][i%3],k=11,pt=[];for(let j=0;j<=k;j++){const t=1-2*j/k;pt.push([X+t*w*rr(.92,1.06),y+(1-t*t)*13+rr(-3,3)])}
  c.beginPath();c.moveTo(X,y-hh);c.quadraticCurveTo(X+w*.3,y-hh*.3,...pt[0]);for(let j=1;j<=k;j++){const m=[(pt[j-1][0]+pt[j][0])/2,(pt[j-1][1]+pt[j][1])/2-rr(7,12)];c.quadraticCurveTo(pt[j-1][0]-3,m[1]+4,...m);c.lineTo(...pt[j])}c.quadraticCurveTo(X-w*.3,y-hh*.3,X,y-hh);c.closePath();c.fillStyle=col;c.fill();c.save();c.clip();
  for(let j=0;j<w*1.3;j++){const px=X+rr(-1,1)*w,py=y+13-Math.pow(R(),.8)*hh;c.globalAlpha=rr(.4,.9);line(c,[[px,py],[px+(px-X)*.07+rr(-2,2),py+rr(5,11)]],sh(col,pick([-.35,-.2,.1,.18])),1.5)}c.globalAlpha=1;shadeH(c,X,y-hh,w,hh+20,0,.42);shadeV(c,X-w,y-hh*.55,2*w,hh*.4,.34);c.restore();
  for(let j=0;j<=k;j++){const[a,q]=pt[j];for(let m=0;m<5;m++)ell(c,a+rr(-9,7),q-rr(3,9),rr(2,7),rr(1,2.6),R()<.35?SNOWS:SNOW)}
  for(let j=0;j<w/22;j++){const t=rr(-.85,.85);ell(c,X+t*w,y+8*(1-t*t)-rr(0,7),3.4,3.6,pick(['#a5463f','#c2954f','#a5463f','#6f8a96']))}
  for(let j=0;j<w/9;j++){const t=rr(-.93,.93);bulbs.push([X+t*w,y-hh*.3*(1-Math.abs(t))*R()*1.5+10*(1-t*t),pick(['#ffdc94','#ffdc94','#ffe9c0','#ffb08a']),R()*TAU,rr(1.3,2.2)])}}
 L.lights.push([X,b-150,230,.4])});
/* a snow heap: a few overlapping humps with a shaded foot and crumbs around */
function heap(c,x,b,w,h,n){keep(Math.abs(Math.round(x*3))+n+100|0,()=>{const m=[0,1,2].map(i=>[(i-1)*.52+rr(-.16,.16),rr(.5,1),rr(.3,.46)]),top=u=>{let y=0;for(const[a,k,s]of m)y=Math.max(y,k*Math.exp(-(((u-a)/s)**2)));return b-h*y*Math.sqrt(Math.max(0,1-u*u))},p=[];for(let i=0;i<=26;i++){const u=i/13-1;p.push([x+u*w,top(u)+(i%26?rr(-.5,.5):0)])}for(let i=12;i>0;i--){const u=i/6.5-1;p.push([x+u*w*.96,b+3.4*Math.sqrt(1-u*u)])}
 ell(c,x+3,b+2,w*1.08,4.6,'rgba(90,98,140,.28)');poly(c,p,'#fdfdff');c.save();c.beginPath();p.forEach(q=>c.lineTo(...q));c.clip();for(const[a,k,s]of m){c.globalAlpha=.5;ell(c,x+(a+s*.8)*w,b-h*k*.2,s*w*.5,h*k*.36,'#d5dcf3')}c.globalAlpha=.55;rect(c,x-w,b+1.6,2*w,4,SNOWS);c.globalAlpha=1;for(let i=0;i<w/3;i++)ell(c,x+rr(-.8,.8)*w,b-rr(0,h*.7),rr(1.4,4),rr(.6,1.5),'#ffffff');c.restore();
 for(let i=0;i<5;i++){const q=x+pick([-1,1])*w*rr(.95,1.35),r=rr(1.2,2.8);ell(c,q,b+rr(0,3),r,r*.7,SNOW);ell(c,q+r*.3,b+3,r*.6,r*.3,SNOWS)}})}
/* one under each lamp, all different: a wide low one, a swept one with a shovel, a small tall one, two children's snowballs beside a flat one */
const HEAPS=[(c,x,b)=>heap(c,x-5,b,37,15,1),
 (c,x,b)=>{heap(c,x+9,b,30,22,2);line(c,[[x+25,b-5],[x+36,b-44]],'#8a5f42',2.4);line(c,[[x+32,b-45],[x+40,b-43]],'#6b4a3a',2.6);poly(c,[[x+20,b-10],[x+30,b-7.4],[x+27,b+2],[x+18,b-1]],'#7d8798');ell(c,x+22,b-1,9,3.4,SNOW)},
 (c,x,b)=>heap(c,x+2,b,23,13,3),
 (c,x,b)=>{heap(c,x+4,b,32,11,4);for(const[q,r]of[[-31,5.4],[-22,4],[-27,3.4]]){const y=b+1-r*.7-(r<3.6?7.5:0);ell(c,x+q,y,r,r,SNOW);ell(c,x+q+r*.25,y+r*.35,r*.66,r*.5,SNOWS)}}];
const street=new Layer(1.25,0,(c,L)=>{
 for(const[x,d]of[[-22,1],[1944,-1],[W+EX+26,-1]]){const br=(x,y,a,l,w,n)=>{const mx=x+Math.cos(a+.07)*l*.5,my=y+Math.sin(a+.07)*l*.5,x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;line(c,[[x,y],[mx,my],[x2,y2]],'#5b4a4e',w);if(w>3)line(c,[[x+w*.22,y],[mx+w*.2,my]],'#43363f',w*.4);if(w<7)line(c,[[mx,my-w*.4],[x2,y2-w*.4]],SNOW,w*.4);if(n){for(const k of[-1,1])br(x2,y2,a+k*rr(.2,.58),l*rr(.66,.84),w*.64,n-1);if(R()<.5)br(mx,my,a+pick([-1,1])*rr(.5,.9),l*.5,w*.35,Math.max(0,n-3))}};br(x,1062,-Math.PI/2+d*.03,90,15,6);heap(c,x,1066,46,15,x)}
 const I='#3a3848';for(const x of LAMPS){const b=1048,t=796;poly(c,[[x-12,b],[x-6,b-34],[x+6,b-34],[x+12,b]],I);rect(c,x-3,t+22,6,b-t-50,I);rect(c,x-1.6,t+22,1.4,b-t-52,'#8a8a9c');for(const y of[b-40,b-46,b-92,b-150,t+36])round(c,x-5.4,y,10.8,4,2,'#4a4859');for(const k of[-1,1]){c.beginPath();c.moveTo(x,t+58);c.quadraticCurveTo(x+k*16,t+56,x+k*15,t+42);c.strokeStyle=I;c.lineWidth=2;c.stroke()}
  poly(c,[[x-10,t+24],[x-16,t-12],[x+16,t-12],[x+10,t+24]],'#dcc9a2');line(c,[[x-10,t+24],[x-16,t-12],[x+16,t-12],[x+10,t+24],[x-10,t+24]],I,2.6);line(c,[[x,t-12],[x,t+24]],I,1.4);poly(c,[[x-20,t-11],[x-6,t-26],[x+6,t-26],[x+20,t-11]],I);rect(c,x-2,t-36,4,10,I);snowOn(c,x-18,t-13,x-5,t-26,4);snowOn(c,x-5,t-26,x+5,t-26,4);snowOn(c,x+5,t-26,x+18,t-13,4);HEAPS[LAMPS.indexOf(x)%4](c,x,b+5);
  for(let i=0;i<46;i++){const a=i/46*TAU;leaf(c,x+Math.cos(a)*13,t+70+Math.sin(a)*13,5,4,GREEN)}for(let i=0;i<6;i++)ell(c,x+Math.cos(i*1.05)*13,t+70+Math.sin(i*1.05)*13,1.8,1.8,'#b8473f');poly(c,[[x-9,t+78],[x,t+83],[x-7,t+96]],'#a5463f');poly(c,[[x+9,t+78],[x,t+83],[x+7,t+96]],'#a5463f');
  L.lights.push([x,b-20,160,.34]);L.shops.push(q=>{q.globalAlpha=cl(pal.lamp*1.4);poly(q,[[x-9,t+22],[x-14,t-10],[x+14,t-10],[x+9,t+22]],'#fbe0a6');ell(q,x,t+8,5,10,'#fff6dc');rect(q,x-.7,t-10,1.4,32,'#8a5a40');q.globalAlpha=1})}
 for(const x of[330,1580,2060]){for(const k of[-46,40]){rect(c,x+k,1028,5,28,I);c.beginPath();c.arc(x+k+2,1014,7,Math.PI*.5,Math.PI*1.6);c.strokeStyle=I;c.lineWidth=2.4;c.stroke()}for(const y of[1008,1016,1024,1033]){rect(c,x-56,y,112,5.6,'#8f6448');rect(c,x-56,y+4,112,1.6,'#5f4335')}snowOn(c,x-56,1008,x+56,1008,5);snowOn(c,x-57,1033,x+57,1033,6)}
 /* tram stop */
 {const x=806,b=1046;rect(c,x-2,b-112,4,112,I);rect(c,x-7,b-4,14,4,I);round(c,x-14,b-134,28,28,14,'#8f3a3a');round(c,x-11,b-131,22,22,11,'#eadfc8');round(c,x-7,b-127,14,11,2.5,'#8f3a3a');rect(c,x-5,b-125,4,4.5,'#eadfc8');rect(c,x+1,b-125,4,4.5,'#eadfc8');for(const q of[-4,4])ell(c,x+q,b-114.6,1.7,1.7,'#8f3a3a');snowOn(c,x-10,b-131,x+10,b-131,4);rect(c,x-9,b-100,18,24,'#d8ceb8');for(let i=0;i<5;i++)rect(c,x-6,b-96+i*4,rr(7,12),1,'#8a8090');ell(c,x,b+1,14,3,SNOW)}},{wide:1});
street.o.wob=1.1;street.o.soft=.4;tree.o.wob=2;tree.o.soft=.5;viad.o.wob=2.2;
const LY=[mount,hill,viad,back,mid,front,tree,street],SEEDS=[7,573382324,882262563,2025951370,935351764,656268597,2024487271,1426632186];

/* ---------- live drawing ---------- */
const glowS=(()=>{const c=mkc(128,128),x=c.getContext('2d'),d=x.createRadialGradient(64,64,0,64,64,64);d.addColorStop(0,'rgba(255,214,140,1)');d.addColorStop(.25,'rgba(255,176,96,.42)');d.addColorStop(1,'rgba(255,140,70,0)');x.fillStyle=d;x.fillRect(0,0,128,128);return c})();
const puffS=()=>{const c=mkc(64,64),x=c.getContext('2d'),d=x.createRadialGradient(32,32,0,32,32,32),k=rgb(mix(mix(pal.amb,'#ffffff',.35),pal.sky[2],.35)).join();d.addColorStop(0,`rgba(${k},.75)`);d.addColorStop(.5,`rgba(${k},.35)`);d.addColorStop(1,`rgba(${k},0)`);x.fillStyle=d;x.fillRect(0,0,64,64);return c};
/* powder snow torn off a roof: thin threads and grains that fan out down the wind, three pictures of it */
const wispS=()=>[0,1,2].map(()=>{const c=mkc(224,80),x=c.getContext('2d'),k=rgb(mix(mix(pal.amb,'#ffffff',.72),pal.sky[2],.1)).join(),row=(u,f)=>56-u*18+Math.sin(u*5)*3+f*(4+u*22);x.lineCap='round';
 for(let i=0;i<26;i++){const u=Math.pow(Math.random(),1.3)*.8,f=Math.random()+Math.random()-1,X=14+u*180,Y=row(u,f),r=ur(6,13)*(.6+u);x.save();x.translate(X,Y);x.rotate(ur(-.3,.05));x.scale(2.1,1);const d=x.createRadialGradient(0,0,0,0,0,r);d.addColorStop(0,`rgba(${k},${.2*(1-u*.7)})`);d.addColorStop(1,`rgba(${k},0)`);x.fillStyle=d;x.fillRect(-r,-r,2*r,2*r);x.restore()}
 for(let i=0;i<70;i++){const u=Math.pow(Math.random(),1.4)*.78,f=(Math.random()+Math.random()-1)*1.1,X=8+u*200,Y=row(u,f),l=ur(12,46);x.strokeStyle=`rgba(${k},${ur(.12,.42)*(1-u*.8)})`;x.lineWidth=ur(.6,1.9);x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+l*.5,Y-ur(1,7),X+l,row(u+l/200,f)-ur(-2,4));x.stroke()}
 for(let i=0;i<150;i++){const u=Math.random(),f=(Math.random()+Math.random()-1)*1.4;x.fillStyle=`rgba(${k},${ur(.4,1)*(1-u*.6)})`;x.beginPath();x.arc(10+u*204,row(u,f),ur(.5,1.25),0,TAU);x.fill()}return c});
const flakeS=(()=>{const c=mkc(32,32),x=c.getContext('2d'),d=x.createRadialGradient(16,16,0,16,16,16);d.addColorStop(0,'rgba(255,255,255,1)');d.addColorStop(.45,'rgba(250,250,255,.8)');d.addColorStop(1,'rgba(240,244,255,0)');x.fillStyle=d;x.fillRect(0,0,32,32);return c})();
const glow=(x,y,r,a)=>{g.globalCompositeOperation='lighter';g.globalAlpha=a*pal.lamp;g.drawImage(glowS,x-r,y-r,2*r,2*r);g.globalAlpha=1;g.globalCompositeOperation='source-over'};
/* the camera can rise from the third floor to the sixth: near things sink faster than far ones, so roofs and mountains open up */
/* on an upright screen it also steps back: near things shrink more than far ones, so mountains keep their size and rise over the roofs.
   TOP and BOT are the extra world units above and below the usual 1080, DEEP the strength of that depth, CX the world x in mid-screen */
const RISE=280;let TOP=0,BOT=0,DEEP=0,END=W,CX=W/2,HALF=W/2;
/* while the arrow keys move the view every layer lands on whole screen pixels, so thin window bars do not shimmer */
/* hills and mountains are far beyond the houses, so they follow the camera even less than their layer number says */
const slide=p=>p<.4?p*.5:p;
/* the front houses stand still on whole pixels and stay crisp; the slow sideways drift moves everything else around them */
const tf=p=>{const n=Math.min(p,1),a=1+DEEP*(1-n),m=slide(n)+(n-slide(n))*DEEP/.42;let x=CX-(W/2+(CX-W/2)*m)*a-drift*(slide(p)-1),y=lift(slide(p))+700*(1-a);const k=view.k;if(sideways)x=(Math.round(view.ox+x*k)-view.ox)/k;if(!gliding)y=(Math.round(view.oy+y*k)-view.oy)/k;return{a,x,y}};
/* layers sit on whole pixels, so windows keep their sharpness while we steer: up and down always, sideways only while panning (the slow drift would make houses hop by a pixel). The slow automatic lift glides: whole-pixel steps show there as a tremble */
let moving=false,sideways=false,gliding=false;
let cy=0,camU=0,camT=0,camUp=false;const lift=p=>cy*RISE*p,cam=p=>{const t=tf(p);g.translate(t.x,t.y);g.scale(t.a,t.a)};
/* after the arrow keys the camera rests where it was left: for a minute when it drifts by itself, otherwise until another view is chosen */
/* every third automatic lift goes about two floors higher; top is the height of the current one */
const HIGH=1.66;let rest=0,top=1,lifts=0;
function camStep(dt){if(rest>0){rest-=dt;if(rest<=0){camT=0;camUp=camU>.5}}else{if(set.cam=='auto'&&choosing){camT=0;camUp=false}else if(set.cam=='auto'){camT+=dt;if(camT>(camUp?46+17*(top-1):80)){camT=0;camUp=!camUp;if(camUp&&!camU)top=++lifts%3?1:HIGH}}else camUp=set.cam=='high';camU=cl(camU+(camUp?1:-1)*dt/(17*top))}
 const t0=top;if(set.cam!='auto'&&!rest)top=Math.max(1,top-dt/20);cy=ss(0,1,camU)*top;return camU>0&&camU<1||top!=t0}
/* flap: how far scarves have waved. Never multiply T by a speed that changes: the wave would jump */
let wisps=[],puff,flap=0,T=0,wind=0,drift=0,view={k:1,ox:0,oy:0,pan:0,lo:0};

let labA=1;
/* the rooms of friends are painted anew in every frame from the same few colours: remember them */
const inks=new Map,keepInk=(k,f)=>{let v=inks.get(k);if(v===undefined){if(inks.size>3000)inks.clear();inks.set(k,v=f())}return v},mixK=(a,b,t)=>keepInk(a+b+t,()=>mix(a,b,t)),shK=(a,k)=>keepInk(a+k,()=>sh(a,k));
/* what tells the friends apart. A person (hair, laptop) goes by look, a room (walls, things, light) by window */
const HAIRDO=['long','short','bob','side','braid','curly','bun','beard','pony','short','curls','bald','fringe','knot','buns'],LAPS=['#8f929e','#2a2932','#c3c4ca','#3b3944','#6a6d80'];
/* [on the wall to the left, on the right, lamp, how dim] */
const NEST=[[0,0,0,0],[8,5,1,.5],[2,2,0,0],[3,1,2,.22],[4,0,0,0],[5,9,1,.55],[7,2,2,.12],[6,1,3,.45],[9,4,0,0],[1,6,2,.3],[10,3,1,.5],[8,2,0,.1],[5,1,2,.2],[6,3,3,.72],[7,4,0,0]],WOODS=['#83523e','#5a3b34','#b07f58','#7a5a48'];
function decoLeft(g,v,i,wl,dk,top){const m=(c,t)=>mixK(wl,c,t);
 if(v==1||v==4){rect(g,24,6,15,12,dk);rect(g,26,8,11,8,m('#f6e6c4',.6));poly(g,v==1?[[26,16],[30,11],[33,14],[35,12],[37,16]]:[[28,15],[31.5,9.6],[35,15]],mixK(dk,v==1?'#6a8280':'#b5664a',.6))}
 else if(v==0){rect(g,30,top,1,12-top,dk);for(let j=0;j<11;j++)ell(g,30+Math.sin(j*2.1)*5,10+j%5*2,2.2,1.5,m(['#5a7050','#486048'][j%2],.75))}
 else if(v==2){/* crossed skis and a red pennant */for(const q of[-1,1]){g.save();g.translate(31,11);g.rotate(q*.62);round(g,-1.4,-12,2.8,24,1.4,m(q>0?'#a5483c':'#3f7a80',.8));rect(g,-1.4,-1.6,2.8,3.4,m('#f0d9a8',.8));g.restore()}}
 else if(v==3){rect(g,22,4,18,14,m('#a8744c',.6));for(let j=0;j<5;j++)rect(g,24+j%3*5.2,6+(j>2?6:0),4,4.4,m(['#fff6e0','#a9c4cc','#f0c0a0','#e6d59a','#c4d0a4'][j],.8))}
 else if(v==5){/* a guitar on its hook */g.save();g.translate(28,17);g.rotate(.22);ell(g,0,3,6,5.4,m('#a5602f',.8));ell(g,0,-3.6,4.4,4,m('#a5602f',.8));ell(g,0,-.4,1.9,1.9,m('#4a2a28',.8));rect(g,-1,-19,2,16,m('#5a3830',.8));rect(g,-1.8,-22,3.6,4,m('#4a2a28',.8));g.restore()}
 else if(v==6){/* a round window with the night in it */ell(g,30,11,8.4,8.4,dk);ell(g,30,11,7,7,'#3d4a74');ell(g,32,8.6,2.2,2.2,'#f6ecc8');for(let j=0;j<4;j++)ell(g,26+j*2.6,8+(T*1.6+j*3.7)%9,.6,.6,'#eef2ff');rect(g,29.5,4,1,14,dk);rect(g,23,10.5,14,1,dk)}
 else if(v==7)for(let j=0;j<6;j++){const x=14+j*6,y=5+Math.sin(j/5*Math.PI)*4;poly(g,[[x,y],[x+5,y],[x+2.5,y+6]],m(['#c0604a','#6a8a9a','#e0b25a'][j%3],.7))}
 else if(v==8){/* a map with a route */rect(g,20,3,22,15,m('#f4e4bc',.85));for(const[a,b,r,q]of[[25,8,3.4,'#9ab08a'],[34,12,4.4,'#9ab08a'],[30,6,2.2,'#a9c4cc']])ell(g,a,b,r,r*.7,m(q,.75));line(g,[[24,14],[29,10],[33,13],[38,7]],m('#b5483f',.8),.8);ell(g,38,7,1.1,1.1,'#b5483f')}
 else if(v==9){ell(g,31,10,7.4,8.4,m('#b98a4c',.85));ell(g,31,10,5.9,6.9,m('#dfe9ea',.7));poly(g,[[27,13],[33,4],[35,5],[29,16]],'rgba(255,255,255,.3)')}
 else{/* a cat asleep on a shelf */g.save();g.translate(-5,7);rect(g,19,17,24,1.8,dk);const b=Math.sin(T*1.3+i)*.3;ell(g,31,13.6-b*.5,7,3.7+b,'#5a4a52');ell(g,25.6,13.6,2.9,2.6,'#5a4a52');poly(g,[[23.4,12],[24,8.8],[26,11.4]],'#5a4a52');poly(g,[[25.6,11.4],[27.4,8.9],[28,12]],'#5a4a52');line(g,[[37.6,14.6],[40,18],[39.4,22]],'#5a4a52',1.8);g.restore()}}
function decoRight(g,v,i,wl,dk,top){const m=(c,t)=>mixK(wl,c,t),row=(x,y,n)=>{for(let j=0;j<n;j++){const b=5+(j*7+i*3)%5;rect(g,x+j*3.3,y-b,2.6,b,mixK(dk,['#944a45','#4d6d7a','#6a7a55','#d9b980','#77566f'][(i+j*2)%5],.65))}};
 if(v==0||v==4){rect(g,50,20,30,2,dk);if(v)for(let j=0;j<4;j++)round(g,52+j*7,14.6,4.6,5.4,1,m(['#a5584a','#e6d2a8','#6a8280','#c98a4a'][j],.75));else row(51,20,8);rect(g,50,36,24,1.6,dk);keep(600+i*7919,()=>flora(g,60,33,6.4,m,[6,4,1,2][i%4],i))}
 else if(v==1){rect(g,49,top,33,66-top,mixK(dk,wl,.18));for(let j=0;j<5;j++){const y=13+j*12;if(y-11>top-6){rect(g,50.5,y-10.5,30,10.5,mixK(dk,'#4a2a2c',.3));row(51.5,y,j%2?7:9)}rect(g,49,y,33,1.4,mixK(dk,'#a06a4a',.5))}}
 else if(v==2){g.save();g.translate(64,48);g.rotate(Math.sin(T*.5+i)*.008);keep(500+i*7919,()=>flora(g,0,0,18,m,i%4==2?3:i%4==3?7:5,i));g.restore()}
 else if(v==3){/* an aquarium on a low cupboard; its lamp is the brightest thing in the room */const Y0=29,q0=g.createRadialGradient(64,Y0+10,5,64,Y0+10,34);q0.addColorStop(0,'rgba(120,215,220,.45)');q0.addColorStop(1,'rgba(90,170,200,0)');rect(g,28,top,54,70-top,q0);rect(g,47,Y0+21,34,21,'#3a2c3c');rect(g,46.4,Y0+21,35.2,1.6,'#5a4458');
  const f=g.createLinearGradient(0,Y0,0,Y0+21);f.addColorStop(0,'#8fdde0');f.addColorStop(.35,'#4fa9b8');f.addColorStop(1,'#2b6c8c');rect(g,49,Y0,30,21,f);rect(g,49,Y0+18.4,30,2.6,'#c9ad80');for(let j=0;j<5;j++)line(g,[[52+j*5.6,Y0+18.4],[51.4+j*5.6+Math.sin(T+j)*1,Y0+[7,12,5,11,8][j]]],['#4f8a5a','#6aa060'][j%2],1.4);
  for(let j=0;j<3;j++){const a=T*(.22+j*.07)+j*2+i,X=64+Math.sin(a)*11,d=Math.cos(a)<0?-1:1,Y=Y0+5+j*4,q=['#f08a4a','#ffd070','#e8605a'][j];ell(g,X,Y,2.1,1.2,q);poly(g,[[X-d*1.6,Y],[X-d*3.8,Y-1.4],[X-d*3.8,Y+1.4]],q)}rect(g,48,Y0-2.4,32,2.6,'#33283a');rect(g,51,Y0+.2,26,.8,'#f4ffff')}
 else if(v==5){/* floor lamp with a shade */rect(g,69,22,1.2,42,dk);poly(g,[[62,23],[65,11],[74,11],[77,23]],m('#f6c98a',.85));g.save();g.globalCompositeOperation='lighter';const q=g.createRadialGradient(69.6,20,2,69.6,20,30);q.addColorStop(0,'rgba(255,190,110,.34)');q.addColorStop(1,'rgba(255,170,90,0)');rect(g,39,top,43,54-top,q);g.restore()}
 else if(v==6){rect(g,52,8,26,1.8,dk);for(let j=0;j<3;j++){const X=57+j*8;g.beginPath();g.moveTo(X-1.4,9);g.quadraticCurveTo(X-5,16,X-4,34);g.lineTo(X+4,34);g.quadraticCurveTo(X+5,16,X+1.4,9);g.closePath();g.fillStyle=m(['#5a7a8c','#a85a4c','#c2954f'][(i+j)%3],.7);g.fill()}ell(g,65,6.4,5,1.5,m('#5a4038',.8));ell(g,65,4.6,2.9,2.6,m('#5a4038',.8))}
 else{/* a record player and records */rect(g,50,34,30,2,dk);round(g,53,28,20,6,1.4,m('#7a4a38',.8));ell(g,61,27.6,7,1.8,'#2f2a34');ell(g,61,27.5,2.2,.7,m('#d0604a',.9));line(g,[[71,25],[70,27],[66,27.4]],m('#e6e0d8',.8),.8);for(let j=0;j<2;j++){ell(g,57+j*14,12,5.6,5.6,'#2f2a34');ell(g,57+j*14,12,2,2,m(j?'#e0b25a':'#c0604a',.9))}}}
function hairBack(g,st,hx,hy,c,t){const d=shK(c,-.12);if(st=='long')round(g,hx-11,hy-7,15.5,24,7,d);else if(st=='bob'||st=='fringe')round(g,hx-10.8,hy-7.5,16,st=='bob'?17:15,6,d);
 else if(st=='braid'){round(g,hx-10,hy-7,13,12,6,d);for(let j=0;j<5;j++)ell(g,hx-8.4-j*.5+Math.sin(t*.9+j*.4)*j*.12,hy+6+j*4.2,3-j*.22,2.9,j%2?c:d);ell(g,hx-10.6,hy+26,1.5,1.2,'#c9574a')}
 else if(st=='pony'){const s=Math.sin(t*1.1)*1.2;g.beginPath();g.moveTo(hx-6,hy-8);g.quadraticCurveTo(hx-17,hy-8,hx-15.5+s,hy+13);g.quadraticCurveTo(hx-11+s*.5,hy+4,hx-6,hy-1);g.closePath();g.fillStyle=d;g.fill();ell(g,hx-7.6,hy-5.4,1.5,2.4,'#c9574a')}
 else if(st=='bun')ell(g,hx-6.6,hy-9.4,4.8,4.5,d);else if(st=='buns'){ell(g,hx-7.2,hy-10,4.2,4,d);ell(g,hx+4.4,hy-11,3.8,3.7,d)}else if(st=='knot'){ell(g,hx-1.4,hy-12.6,3.7,3.3,d);ell(g,hx-1.4,hy-10,2.2,1,shK(c,-.3))}
 else if(st=='curly'||st=='curls'){const n=st=='curls'?13:9;for(let j=0;j<n;j++){const a=Math.PI*(.86+j*(st=='curls'?.1:.13));ell(g,hx-1+Math.cos(a)*8.6,hy-2.4+Math.sin(a)*7.8,4,3.8,j%2?c:d)}if(st=='curls')for(let j=0;j<8;j++)ell(g,hx-9.6+j%2*3.4,hy+2+j*2.4,3.8,3.5,j%2?d:c)}}
function hairFront(g,st,hx,hy,c){if(st=='bald'){ell(g,hx-6.4,hy+.4,2,3.9,c);ell(g,hx-2,hy-6.4,2.6,1.1,'rgba(255,246,226,.4)')}
 else{g.beginPath();g.ellipse(hx-1,hy-3,8.4,7.4,0,Math.PI*.9,TAU*1.02);if(st=='fringe'){g.lineTo(hx+7,hy-2.4);g.lineTo(hx-7.4,hy-1.6)}else g.quadraticCurveTo(hx+3,hy-5.6,hx-7,hy);g.closePath();g.fillStyle=c;g.fill();line(g,[[hx-5,hy-7],[hx+2,hy-9]],shK(c,.2),1);
  if(st=='side'){g.beginPath();g.moveTo(hx-7,hy-7);g.quadraticCurveTo(hx-1,hy-16,hx+9,hy-9);g.quadraticCurveTo(hx+7,hy-5,hx-7,hy-7);g.fillStyle=shK(c,.08);g.fill()}else if(st=='curly'||st=='curls')for(let j=0;j<5;j++)ell(g,hx-6+j*3,hy-8+Math.abs(j-2)*.9,2.7,2.5,j%2?shK(c,.1):c)}
 if(st=='beard'||st=='bald'){g.beginPath();g.ellipse(hx+.3,hy+2.6,7,6.7,0,-.08,Math.PI*1.02);g.quadraticCurveTo(hx+.6,hy+3.6,hx+7.2,hy+2.2);g.closePath();g.fillStyle=shK(c,-.06);g.fill();rect(g,hx+1.6,hy+5,4,.8,'#a5584a')}}
function friend(i){const f=F[i],z=seats[i];if(!z)return;const t=T+f.ph*10,on=f.st!='off',K=z.w/82,x=0,y=0,w=82,h=70,top=-(z.h/K-h)-1;const aim=on?(f.st=='away'?.45:1):0;f.lv=Math.abs(aim-f.lv)<.003?aim:f.lv+(aim-f.lv)*.03;
 const m=g.getTransform(),off=((z.x+z.w+75)*m.a+m.e<0||(z.x-75)*m.a+m.e>cv.width);
 if(f.lv>.02&&!off){const al=cl(f.lv*1.15),[dl,dr,lamp,dim]=NEST[i%NEST.length],look0=f.look??i,wood=WOODS[(i*3+(i>>2))%4],room=()=>{g.translate(z.x,z.y+z.h);g.scale(K,K);g.translate(0,-h);g.globalAlpha=al};
  /* what stands still in the room is painted once, on the pixel grid of the screen, and laid down like a stamp in every frame.
     A picture painted at another fraction of a pixel is painted again as soon as the town rests */
  const PX=(z.x-6)*m.a+m.e,PY=(z.y-6)*m.a+m.f,key=[f.st,f.wall,f.look,z.fr,m.a,al,z.x,z.y].join(),fx=PX-Math.floor(PX),fy=PY-Math.floor(PY),q0=f.pics;
  if(f.lv!=aim)f.pics=null;else if(!q0||q0.key!=key||f.px==PX&&f.py==PY&&(Math.abs(q0.fx-fx)>.04||Math.abs(q0.fy-fy)>.04))f.pics={key,fx,fy};f.px=PX;f.py=PY;
  const still=(n,fn,inside=1)=>{const p=f.pics;if(!p)return fn();if(!p[n]){const cn=p[n]=mkc((z.w+12)*m.a+2,(z.h+12)*m.a+2),G=g;g=cn.getContext('2d');g.setTransform(m.a,0,0,m.a,fx-(z.x-6)*m.a,fy-(z.y-6)*m.a);try{if(inside)room();else g.globalAlpha=al;fn()}finally{g=G}}g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(p[n],PX-p.fx,PY-p.fy);g.restore()};
  g.save();g.beginPath();g.rect(z.x,z.y,z.w,z.h);g.clip();room();
  const w0=dr==3?mixK(f.wall,'#26304f',.62):f.wall,wl=f.st=='away'?mixK(w0,'#7a5550',dr==3?.15:.4):w0,dk=mixK(wl,'#6d3a34',.6),moveR=dr==2||dr==3,moveL=dl==6||dl==10;
  still('back',()=>{const q=g.createRadialGradient(x+16,y+34,4,x+26,y+34,84);q.addColorStop(0,shK(wl,.42));q.addColorStop(.45,wl);q.addColorStop(1,mixK(wl,'#9a5545',.5));rect(g,x,top,w,h-top,q);if(!moveR)decoRight(g,dr,i,wl,dk,top);if(!moveL)decoLeft(g,dl,i,wl,dk,top)});
  if(moveR)decoRight(g,dr,i,wl,dk,top);if(moveL)decoLeft(g,dl,i,wl,dk,top);
  const work=f.st=='work',tea=f.st=='tea',cx=x+38,br=Math.sin(t*1.5)*.7,look=Math.sin(t*.23)>.86?1:0,skin=mixK(['#e2ab88','#d79a74','#edbd9c','#c98f6c'][look0*3%4],wl,.2),hair=mixK(f.hair,wl,.12),cloth=mixK(f.top,wl,.24),st=HAIRDO[look0%HAIRDO.length];
  if(f.st=='away'){round(g,cx-11,y+34,22,28,6,dk);ell(g,cx,y+55+br*.4,11,5.4,'#4a3a40');ell(g,cx+9,y+52+br*.4,4.6,4.2,'#4a3a40');poly(g,[[cx+6,y+49],[cx+7,y+45],[cx+10,y+48]],'#4a3a40');poly(g,[[cx+10,y+48],[cx+13,y+46],[cx+13,y+50]],'#4a3a40')}
  else if(on){const hy=y+32+br+(work?Math.sin(t*2.1)*.5:0),hx=cx+(tea?-1:2)-look*3;
   hairBack(g,st,hx,hy,hair,t);
   g.beginPath();g.moveTo(hx-4,hy+10);g.quadraticCurveTo(cx-18,y+45,cx-19,y+72);g.lineTo(cx+17,y+72);g.quadraticCurveTo(cx+16,y+47,hx+4,hy+10);g.fillStyle=cloth;g.fill();g.beginPath();g.moveTo(hx-4,hy+10);g.quadraticCurveTo(cx-18,y+45,cx-19,y+72);g.lineTo(cx-7,y+72);g.quadraticCurveTo(cx-8,y+50,hx-2,hy+11);g.fillStyle=shK(cloth,.16);g.fill();line(g,[[cx+2,y+52],[cx+5,y+62]],shK(cloth,-.22),1);
   rect(g,hx-3,hy+5,6,7,shK(skin,-.14));ell(g,hx,hy,7.2,8.4,skin);ell(g,hx+2.6,hy+2.6,2.6,1.7,mixK(skin,'#c96f58',.35));hairFront(g,st,hx,hy,hair);
   if(look0%4==1){g.beginPath();g.arc(hx-1,hy-1,9.4,Math.PI*1.05,TAU*.98);g.strokeStyle='#4a4250';g.lineWidth=1.9;g.stroke();round(g,hx-10.6,hy-3,4.4,7.4,2.2,'#4a4250')}
   const bl=(t%4.3)<.13;rect(g,hx+(look?-1:2),hy+(bl?.6:0),1.3,bl?.7:1.7,INK);rect(g,hx+(look?-4.6:5.4),hy+(bl?.6:0),1.2,bl?.7:1.7,INK);
   if(look0==3||look0==7||look0==10){g.strokeStyle='#4a3a40';g.lineWidth=.7;for(const u of look?[-.4,-4]:[2.6,6]){g.beginPath();g.arc(hx+u,hy+.8,2,0,TAU);g.stroke()}}
   if(tea){const u=cl(Math.sin(t*.55)*1.6,0,1),my=y+55-u*13;line(g,[[cx+13,y+58],[cx+15,my+5]],shK(cloth,-.12),5.4);round(g,cx+7,my-3,9,8,2,['#f0e4d0','#8fb0b8','#d98a6a'][i%3]);ell(g,cx+14,my+3,2.2,2.2,skin);for(let j=0;j<3;j++){const z=(t*.35+j/3)%1;g.globalAlpha=(1-z)*.5*f.lv;ell(g,cx+12+Math.sin(z*6+j)*2.5,my-6-z*17,2+z*2.6,2.4+z*2.4,'#fff4e0')}g.globalAlpha=al}
   else for(const k of[0,1]){const a=Math.sin(t*(11+k*2)+k*2)*(Math.sin(t*.7)>-.5?1.3:0);line(g,[[cx-8+k*18,y+54],[cx+7+k*9,y+61+a]],shK(cloth,-.12),4.8);ell(g,cx+9+k*9,y+61+a,2.2,1.9,skin)}}
  /* desk, books, lamp, laptop */
  still('desk',()=>{rect(g,x,y+63,w,9,wood);rect(g,x,y+63,w,1.5,shK(wood,.3));for(let j=0;j<(i%3==1?2:3);j++)rect(g,x+22+j*1.5,y+61.6-j*1.7,11-j*2,1.6,['#944a45','#d9c49a','#4d6d7a','#6a7a55'][(i+j)%4]);
  if(dim){/* the big light is off: the corners go dark, the lamp keeps a warm circle */const d=g.createRadialGradient(x+17,y+44,8,x+26,y+42,66);d.addColorStop(0,'rgba(46,24,52,0)');d.addColorStop(.45,`rgba(46,24,52,${dim*.62})`);d.addColorStop(1,`rgba(36,20,52,${Math.min(.86,dim*1.45)})`);rect(g,x,top,w,h-top+2,d)}
  if(lamp==0){line(g,[[x+10,y+63],[x+8,y+47],[x+13,y+39]],'#54404a',1.6);poly(g,[[x+6,y+42],[x+11,y+35],[x+20,y+43]],['#a5584a','#c2954f','#5a7a8c'][i%3])}
  else if(lamp==1){rect(g,x+10.4,y+46,1.4,17,'#b98a4c');rect(g,x+6,y+61.6,10,1.6,'#b98a4c');round(g,x+3,y+41,17,6,3,'#3f7a5c');rect(g,x+4,y+46.4,15,1,'#ffe9b0')}
  else if(lamp==2){rect(g,x+7,y+60,8,3,'#7a5a48');ell(g,x+11,y+53,6.4,6.4,'#fff0cc');g.globalAlpha=al*.3;ell(g,x+11,y+53,10,10,'#ffdf9a');g.globalAlpha=al}
  else for(const[a,b]of[[8,9],[13,6]]){rect(g,x+a-1.3,y+63-b,2.6,b,'#f6ead0');g.globalAlpha=al*.24;ell(g,x+a,y+60-b,6,6,'#ffc460');g.globalAlpha=al}});
  if(lamp==3)for(const[a,b]of[[8,9],[13,6]])ell(g,x+a+Math.sin(t*5+a)*.2,y+60-b,1,2.1+.3*Math.sin(t*9+a),'#fff0b0');
  if(on&&f.st!='away'){g.globalCompositeOperation='lighter';g.globalAlpha=.2*al;if(lamp<2)poly(g,[[x+9,y+43],[x+18,y+44],[x+34,y+64],[x+1,y+64]],'#ffd284');if(dim&&work){const e=g.createRadialGradient(x+53,y+50,2,x+50,y+45,24);e.addColorStop(0,'rgba(169,200,238,.5)');e.addColorStop(1,'rgba(169,200,238,0)');g.globalAlpha=dim*al;rect(g,x+22,y+18,56,46,e)}g.globalCompositeOperation='source-over';g.globalAlpha=al;const lp=LAPS[(look0*2+1)%5];poly(g,[[x+52,y+64],[x+56,y+49],[x+73,y+49],[x+70,y+64]],lp);line(g,[[x+53,y+63],[x+57,y+49.6]],work?'#dfe9ee':'#8a8c9c',1.6);line(g,[[x+57,y+49.4],[x+72.6,y+49.4]],shK(lp,.3),.7);ell(g,x+63.4,y+56.6,1.2,1.2,shK(lp,lp=='#c3c4ca'?-.25:.35))}
  for(const k of[0,1]){g.beginPath();const a=k?x+w:x,b=k?-1:1,s=Math.sin(T*.6+i+k)*.6;g.moveTo(a,top);g.lineTo(a+b*15,top);g.quadraticCurveTo(a+b*(12+s),y+h*.4,a+b*4,y+h);g.lineTo(a,y+h);const cu=mixK(wl,['#b5694e','#5f7f86','#8a5a6a','#a98a4c'][(i*3+1)%4],.36+dim*.3);g.globalAlpha=.72*al;g.fillStyle=dim?shK(cu,-dim*.4):cu;g.fill();g.globalAlpha=.6*al;for(const m of[5,10])line(g,[[a+b*m,top],[a+b*m*.3,y+h]],mixK(wl,'#8f4a3c',.5),.7)}
  if(on&&[1,3,6,9,10,13].includes(i))for(let j=0;j<13;j++){const u=(j+.5)/13,a=.6+.4*Math.sin(T*1.2+j*1.9+i),X=x+u*w,Y=top+3+30*u*(1-u),q=i%2?'#ffe2a4':MIXED[j%5];g.globalAlpha=.22*a*al;ell(g,X,Y,3.6,3.6,q);g.globalAlpha=a*al;ell(g,X,Y,1.3,1.4,mixK(q,'#fffaf0',.3))}
  g.restore();g.save();g.globalAlpha=al;still('glass',()=>{bars(g,z.x,z.y,z.w,z.h,1,1,mixK(z.fr,'#7d4a38',.55));shadeV(g,z.x,z.y,z.w,5,.4);shadeH(g,z.x,z.y,3,z.h,.28)},0);g.restore();g.globalAlpha=1;glow(z.x+z.w/2,z.y+z.h/2,70,.1*f.lv*(1-dim*.7))}}
/* paper name tags: shown while the mouse moves, on hover, or always */
/* the people button: a warm frame round the windows of everyone who is here now */
/* while a visitor chooses a window (choosing), the free ones breathe softly and carry a "free" tag; the chosen one gets the warm frame */
let choosing=false,chosen=-1;
function mark(i){const f=F[i],z=seats[i];if(!z)return;if(choosing&&!f.name){const a=.8+.2*Math.sin(T*2.2+i*.9);g.fillStyle='#ffab45';g.globalAlpha=hov==i?.5:.9*a-.5;g.fillRect(z.x,z.y,z.w,z.h);for(const[e,w,k]of[[6,9,.16],[4.5,5,.3],[3,2.6,1]]){g.globalAlpha=(hov==i?1:a)*k;g.beginPath();g.roundRect(z.x-e,z.y-e,z.w+2*e,z.h+2*e,6);g.strokeStyle='#fff6dc';g.lineWidth=w;g.stroke()}g.globalAlpha=1;return}
 if(!(choosing&&chosen==i)&&(!set.names||f.st=='off'))return;const a=.72+.28*Math.sin(T*1.8+i);for(const[e,w,k]of[[5,7,.22],[4,3.4,.5],[3.4,1.5,1]]){g.globalAlpha=a*k;g.beginPath();g.roundRect(z.x-e,z.y-e,z.w+2*e,z.h+2*e,6);g.strokeStyle=w>2?'#ffc864':'#fff0c8';g.lineWidth=w;g.stroke()}g.globalAlpha=1}
function label(i){const f=F[i],z=seats[i];if(!z)return;const free=!f.name;if(free&&!(ONLINE&&(choosing||hov==i)))return;const a=free||choosing||hov==i||set.names&&f.st!='off'?1:set.names?0:labA;if(a<.02)return;const on=free||f.st!='off',txt=free?'free':hov==i&&f.task&&on?f.name+' · '+f.task:f.name;g.globalAlpha=a*(on?.95:.65);g.font='700 17px Caveat,cursive';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(txt).width+16,x=Math.max(z.x+z.w/2,w/2+22),y=z.y+z.h+8;round(g,x-w/2,y,w,19,[4,7,5,8],'#f3e8d2');g.strokeStyle='rgba(80,56,60,.45)';g.lineWidth=.8;g.stroke();g.fillStyle='#4a3640';g.fillText(txt,x,y+10);g.globalAlpha=1}

/* the snowman stands nearest to the viewer, so everybody passes behind it */
let snowman=null;
function drawSnowman(){snowman||=sprite(90,120,45,108,()=>{const x=0,b=0,l=.3,C=q=>A(q,l);ell(g,6,0,32,5,'rgba(70,70,120,.3)');for(const[y,r]of[[15,18],[41,13],[60,9.5]]){ell(g,x,b-y,r,r*.95,C(SNOW));g.save();g.beginPath();g.arc(x,b-y,r,0,TAU);g.clip();ell(g,x+r*.75,b-y+r*.55,r*.8,r,'rgba(130,144,190,.3)');g.restore()}line(g,[[-11,-44],[-27,-56]],C('#5b4a4e'),1.8);line(g,[[11,-44],[26,-52]],C('#5b4a4e'),1.8);rect(g,-9,-53,18,4,C('#a5524a'));rect(g,3,-52,4,14,C('#a5524a'));poly(g,[[0,-61],[10,-58],[0,-57]],C('#cc7a42'));for(const q of[-3,4])ell(g,q,-63,1.2,1.3,INK);for(const q of[-44,-38])ell(g,1,q,1.2,1.2,INK);rect(g,-10,-70,20,2.6,C(INK));rect(g,-6.5,-83,13,13,C(INK));rect(g,-6.5,-73,13,2.4,C('#a5524a'));snowOn(g,-6.5,-83,6.5,-83,2.4,C(SNOWS),C(SNOW))});
 g.save();g.translate(1120+shift(1025),sink(1074));g.scale(1.06,1.06);stamp(snowman);g.restore()}
/* more of the near pavement, for upright screens: it starts a little above the lower edge of the street, fades in over it and runs on under the drift */
let apron=null;
function pavement(){const w=street.w,t=tf(1);if(t.y+H*t.a-30>H+BOT)return;
 if(!apron){apron=sprite(w,100,M,32,()=>keep(11,()=>{wash(g,[[-M,-32],[W+M+EX,-32],[W+M+EX,68],[-M,68]],'#f2f3fa',40,.045)();cobble(g,-M,W+M+EX,-32,68,.26);for(let i=0;i<400;i++){g.globalAlpha=.4;ell(g,rr(-M,W+M+EX),rr(-30,66),rr(3,7),rr(1.2,2.2),'#a9b3d0')}g.globalAlpha=1}),1.1);
  /* the same light as on the street: the colour of the hour, then the pools under the lamps */
  const c=apron.cn.getContext('2d'),lit=mkc(apron.cn.width,apron.cn.height),k=lit.getContext('2d');k.drawImage(apron.cn,0,0);k.setTransform(S,0,0,S,M*S,32*S);k.globalCompositeOperation='multiply';
  const pool=mkc(lit.width,lit.height),q=pool.getContext('2d');q.setTransform(S,0,0,S,M*S,32*S);rect(q,-M,-32,w,100,'#000');q.globalCompositeOperation='lighter';
  for(const[x,y,r,a,sy=1]of front.lights){if(y+r*sy<H-32)continue;q.save();q.translate(x,y-H);q.scale(1,sy);const d=q.createRadialGradient(0,0,0,0,0,r);d.addColorStop(0,`rgba(255,196,118,${a*.86})`);d.addColorStop(.35,`rgba(255,164,86,${a*.4})`);d.addColorStop(1,'rgba(255,130,60,0)');q.fillStyle=d;q.fillRect(-r,-r,2*r,2*r);q.restore()}
  k.drawImage(pool,-M,-32,w,100);
  c.globalCompositeOperation='multiply';rect(c,-M,-32,w,100,pal.amb);c.globalCompositeOperation='lighter';c.globalAlpha=pal.lamp;c.drawImage(lit,-M,-32,w,100);c.globalAlpha=1;
  c.globalCompositeOperation='destination-in';const f=c.createLinearGradient(0,-29,0,-5);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,'#000');rect(c,-M,-32,w,100,f);drop(lit,pool)}
 g.save();cam(1);g.translate(0,H);stamp(apron);g.restore()}
/* a snowdrift, a paling fence and dry grass in front of everything; only an upright screen shows that far down */
let bank=null;
function foreground(){const p=1.45,w=street.w;bank||=sprite(w,170,M,20,()=>keep(5,()=>{const C=(q,l=.3)=>A(q,l),top=x=>1.5*Math.sin(x*.021)+3*Math.sin(x*.0083+1)+4,pt=[[-M,150]];for(let x=-M;x<=W+M+EX;x+=12)pt.push([x,top(x)]);pt.push([W+M+EX,150]);const e=wash(g,pt,C('#e9edf8'),44,.05);
 for(let i=0;i<240;i++){g.globalAlpha=rr(.2,.5);ell(g,rr(-M,W+M+EX),rr(12,150),rr(10,46),rr(1,4),C(R()<.5?'#c3cdea':'#ffffff'))}g.globalAlpha=1;e();
 for(let x=-M;x<W+M+EX;x+=17){const h=rr(50,57),b=118+rr(-2,2),q=C(sh('#8a6248',rr(-.16,.12)));poly(g,[[x,b],[x,b-h],[x+5,b-h-6],[x+10,b-h],[x+10,b]],q);shadeH(g,x+6,b-h,4,h,0,.3);snowOn(g,x-1,b-h-2,x+11,b-h-2,4,C(SNOWS),C(SNOW));ell(g,x+5,b,10,4,C(SNOW))}
 for(const y of[74,100]){rect(g,-M,y,w,4.6,C('#7a543e'));rect(g,-M,y-1.6,w,2.4,C(SNOW))}
 for(let i=0;i<60;i++){const x=rr(-M,W+M+EX),b=rr(122,140);for(let j=0;j<6;j++){const a=rr(-.4,.4),u=rr(14,34);line(g,[[x+j,b],[x+j+a*u,b-u]],C(pick(['#8f7a5c','#a58f6a','#6d5a4c'])),1);if(j%2)ell(g,x+j+a*u,b-u,1.4,2.6,C('#a58f6a'))}ell(g,x+2,b+1,9,3,C(SNOW))}}));
 const y=lift(p)+H-4;if(y<H+BOT+20){g.save();g.translate(-drift*p,y);stamp(bank);g.restore()}}
/* stall keepers: they stir, tidy the counter, look about, and hand a cup to whoever is waiting */
const KEEP=[{x:792,s:0,c:'#5a2c38',ap:'#fbf2e0',hat:'#a5332f'},{x:1138,s:0,c:'#2f4c46',ap:'#fbf2e0',hat:'#8a3a4a'}];
/* places to listen from: a click on the café or on the window with the fireplace. Steam over the cup on the café's sign says so, more of it while we listen */
const SPOTS={cafe:{x:528,y:BASE-116,w:232,h:116,name:'Café',go:'Listen inside'},fire:{x:600,y:694,w:88,h:76,name:'Fireplace',go:'Listen by the fire'},square:{x:744,y:800,w:104,h:104,more:[1090,800,96,104],name:'Christmas market',go:'Listen on the square'},music:{x:1570,y:BASE-116,w:206,h:116,name:'Gramophone',go:'Play the records'},church:{x:CH.x-58,y:CH.y-268,w:172,h:270,par:hill.par,name:'Church',go:'Listen to the organ'}},CAFE={sx:690,sy:BASE-58},inside=()=>set.sound&&SPOTS[set.place]?set.place:null;
const HORN={x:1570+20+(206-36-66)*.65-10,y:BASE-116+42+50*.98-20};
function cafeSign(){const on=inside()=='cafe',{sx,sy}=CAFE,n=on?5:3;if(on)glow(sx,sy,44,.5+.08*Math.sin(T*1.3));for(let i=0;i<n;i++){const z=(T*.16+i/n)%1;g.globalAlpha=Math.sin(z*Math.PI)*(on?.6:.34);line(g,[0,1,2,3].map(j=>[sx-1+Math.sin(z*5+j*1.1+i*2)*(1.4+z*3),sy-8-z*24-j*3]),'#fff6ea',1.8+z*1.6)}g.globalAlpha=1;
 {const{x,y,w,h}=SPOTS.fire,k=inside()=='fire'?1:.45;glow(x+w/2,y+h*.75,58+3*Math.sin(T*5.3),k*(.34+.05*Math.sin(T*7)+.04*Math.sin(T*11.3)))}
 /* notes drift up from the gramophone, more of them while it plays */
 {const on=inside()=='music',n=on?4:1;if(on)glow(HORN.x,HORN.y,34,.2+.04*Math.sin(T*1.9));for(let i=0;i<n;i++){const z=(T*(on?.13:.07)+i/n)%1,x=HORN.x+6+z*20+Math.sin(z*7+i*2)*4,y=HORN.y-12-z*44,s=1+z*.3;g.globalAlpha=Math.sin(z*Math.PI)*(on?.85:.45);const c='#fff0cf';ell(g,x,y,2.1*s,1.6*s,c);line(g,[[x+1.8*s,y],[x+1.8*s,y-8*s]],c,.9);if(i%2)line(g,[[x+1.8*s,y-8*s],[x+5*s,y-5.6*s]],c,1.2);else{ell(g,x+6*s,y-1,2.1*s,1.6*s,c);line(g,[[x+7.8*s,y-1],[x+7.8*s,y-9*s]],c,.9);line(g,[[x+1.8*s,y-8*s],[x+7.8*s,y-9*s]],c,1.5)}}g.globalAlpha=1}
 if(inside()=='square')for(const x of[796,1138])glow(x,852,70,.42+.05*Math.sin(T*1.7+x))}
/* Santa, far away in the haze: four reindeer at a gallop, the first with a red nose, a sleigh with a sack and a wave of the hand; x is the leader's place, way(x) the height there */
function ride(x,way){const Z=.5,air=mix(pal.sky[0],pal.sky[1],.55),K=(c,l=.3)=>mix(A(c,l),air,.6),at=(d,f)=>{const X=x-d*Z,y=way(X)+Math.sin(T*2.6-d*.035)*3;g.save();g.translate(X,y);g.rotate(Math.atan2(way(X+20)-way(X-20),40)+Math.sin(T*2.6-d*.035+1)*.03);g.scale(Z,Z);f();g.restore();return[X,y]};
 /* star dust left behind */
 for(let i=0;i<14;i++){const d=150+i*9+Math.sin(i*2.3)*4,X=x-d*Z,z=i/14,q=.5+.5*Math.sin(T*5+i*1.9);g.globalAlpha=(1-z)*(.1+.35*q);ell(g,X,way(X)+Math.sin(i*1.7)*(3+z*12)+z*10,1.5-z*.6,1.5-z*.6,i%3?'#ffe9b0':'#fff8e8')}g.globalAlpha=1;
 const P=[],coat=K('#7a5340'),dark=K('#4d3530'),pale=K('#b08d72'),red=K('#b8433c'),gold=K('#f0c46a');
 for(let i=3;i>=0;i--)P[i]=at(i*27,()=>{const h=T*9-i*1.3,leg=(px,a,far)=>{const s=Math.sin(h+a),kx=px+s*3.4,ky=6.4,fold=Math.max(0,Math.cos(h+a))*3.4;line(g,[[px,1.5],[kx,ky],[kx+s*3-fold*.8,ky+5.4-fold]],far?dark:coat,1.5)};
  leg(-6,2.4,1);leg(6,.5,1);ell(g,0,0,9.2,4.2,coat);ell(g,-.5,2.2,6.4,1.8,pale);poly(g,[[4,-3],[9.5,-11],[13,-9.6],[9,2]],coat);leg(-7,2,0);leg(7,0,0);
  ell(g,13.4,-11,4.2,2.3,coat);ell(g,16.4,-10.4,1.8,1.6,pale);poly(g,[[10.4,-12.4],[7.4,-14.6],[11,-14]],coat);ell(g,13,-11.6,.6,.6,'#2a1d22');ell(g,-9.4,-2.4,2,1.5,K('#efe6da'));
  for(const k of[0,1]){const c=k?K('#d9bd94'):K('#a88a68');line(g,[[11.4-k,-13],[10-k*2,-18],[12-k*2,-22.5]],c,1.1);line(g,[[10.2-k*2,-17],[7-k*2,-20]],c,1);line(g,[[10.8-k*2,-20],[14-k*2,-21]],c,.9)}
  line(g,[[4.4,-3.6],[5.4,3.6]],red,1.8);line(g,[[7.6,-6.6],[11.6,-4.6]],red,1.6);ell(g,5.2,3.4,1,1,gold);if(!i)ell(g,18.2,-10.6,1.5,1.5,mix('#ff6a55',air,.25))});
 const S=at(122,()=>{const wood=K('#6a4632'),side=K('#a53a38'),lit=K('#c95347');
  /* runners */g.lineCap='round';g.beginPath();g.moveTo(-23,12);g.lineTo(14,12);g.quadraticCurveTo(25,12,24,3);g.strokeStyle=K('#d9b25e');g.lineWidth=1.8;g.stroke();for(const q of[-15,-2,10])line(g,[[q,6],[q-1,12]],wood,1.4);
  /* sack and parcels behind the seat */g.beginPath();g.moveTo(-20,-3);g.bezierCurveTo(-28,-13,-22,-24,-13,-22);g.bezierCurveTo(-5,-21,-4,-10,-6,-3);g.closePath();g.fillStyle=K('#8d6a48');g.fill();line(g,[[-17,-19],[-14,-25],[-10,-20]],K('#8d6a48'),3);line(g,[[-17,-19.6],[-10,-20]],gold,1.2);for(const[q,u,w,c]of[[-22,-12,7,'#4f7f6a'],[-9,-13,6,'#5a7ea6']]){rect(g,q,u,w,8,K(c));rect(g,q+w/2-.6,u,1.2,8,gold)}
  /* Santa */const wave=Math.sin(T*3.1)*.35;g.beginPath();g.moveTo(-5,-1);g.quadraticCurveTo(-6,-15,2,-16);g.quadraticCurveTo(10,-14,9.4,-1);g.closePath();g.fillStyle=lit;g.fill();rect(g,-4.6,-5.4,13.6,1.9,K('#3a2830'));rect(g,1.6,-5.8,2.6,2.6,gold);line(g,[[6,-12],[12,-8.6],[16,-9.4]],lit,3.2);ell(g,16.4,-9.4,1.5,1.5,K('#f3efe8'));
  g.save();g.translate(-2,-13);g.rotate(wave);line(g,[[0,0],[-5,-5],[-6,-11]],side,3.2);ell(g,-6,-11,1.9,1.4,K('#f7f3ee'));ell(g,-6.1,-13.2,1.6,1.8,K('#5a3a3a'));g.restore();
  ell(g,3.4,-19,4,4.2,K('#e9b592'));g.beginPath();g.moveTo(-.6,-19);g.quadraticCurveTo(0,-10,5.6,-10.6);g.quadraticCurveTo(9,-13,7.6,-17.6);g.quadraticCurveTo(4,-15.6,-.6,-19);g.fillStyle=K('#f7f3ee');g.fill();ell(g,7.4,-19,1.1,1,K('#d98a72'));ell(g,5.4,-20.2,.6,.6,'#2a1d22');const f=Math.sin(T*4)*1.6;poly(g,[[-1.4,-21],[7.6,-22.4],[2.4,-28],[-6,-25+f],[-4,-23+f]],lit);line(g,[[-1.6,-21],[7.8,-22.4]],K('#f7f3ee'),2.4);ell(g,-6.2,-24+f,1.8,1.8,K('#f7f3ee'));
  /* the body of the sleigh in front of them */g.beginPath();g.moveTo(-25,-9);g.quadraticCurveTo(-23,6,-12,7);g.lineTo(10,7);g.quadraticCurveTo(19,6,21,-7);g.quadraticCurveTo(15,-5,12,-2);g.quadraticCurveTo(-6,1,-17,-4);g.quadraticCurveTo(-21,-6,-25,-9);g.closePath();g.fillStyle=side;g.fill();g.strokeStyle=K('#e0ba66');g.lineWidth=1.2;g.stroke();line(g,[[-15,2.6],[10,3.4]],K('#e0ba66'),.8);line(g,[[20.6,-7],[23,-11],[26,-9.6]],K('#e0ba66'),1.6);ell(g,24,-5,2.2,2.6,'#ffe2a0')});
 /* reins */g.beginPath();g.moveTo(S[0]+16*Z,S[1]-9*Z);for(let i=3;i>=0;i--)g.quadraticCurveTo(P[i][0]-6*Z,P[i][1]-1*Z,P[i][0]+6*Z,P[i][1]-4*Z);g.strokeStyle=K('#6a3a34');g.lineWidth=.6;g.stroke();
 glow(P[0][0]+18*Z,P[0][1]-10.6*Z,5,.4);glow(S[0]+24*Z,S[1]-5*Z,9,.4)}
function keeper(o,i,dt){const b=904,t=T+i*17.3,x=o.x,who=people.find(p=>Math.abs(p.x-x)<36&&p.y>910&&p.y<934&&p.al>.5&&p.s<6&&/back|cup/.test(p.pose));o.s+=((who?1:0)-o.s)*Math.min(1,dt*3);const s=o.s,phase=Math.sin(t*.21),task=Math.sin(t*.13+i)>.1?1:0;
 const X=x+(1-s)*(phase*(i?17:12)-(i?-3:7))+s*cl((who?who.x:o.lx??x)-x,-20,20);if(who)o.lx=who.x;o.px=(o.px??X)+(X-(o.px??X))*Math.min(1,dt*2.4);const px=o.px,mv=Math.abs(Math.cos(t*.21))*(1-s),d=s>.5?(who&&who.x<px?-1:1):Math.cos(t*.21)>0?1:-1,bob=Math.abs(Math.sin(t*4))*mv*.9+Math.sin(t*1.3)*.4,k=q=>mix(q,'#d98f55',.06),look=s>.5?0:Math.sin(t*.5)>.55?-1:0;
 g.save();g.beginPath();g.rect(x-34,b-50,68,22.4);g.clip();
 /* a pot on the stove, with steam */
 const qx=x-24;round(g,qx-6,b-35,12,8,2,'#6a5a5e');rect(g,qx-7,b-36,14,1.6,'#8d7c7c');for(let j=0;j<3;j++){const z=(T*.35+j/3)%1;g.globalAlpha=(1-z)*.55;ell(g,qx+Math.sin(z*6+j)*2.4,b-37-z*12,1.6+z*3,1.6+z*2.4,'#fff6e4')}g.globalAlpha=1;
 g.translate(px,b-27-bob);g.scale(d*1.08,1.08);round(g,-8.8,-10,17.6,16,5,k(o.c));round(g,-3.8,-6.6,8,12,2,k(o.ap));line(g,[[-4,-8],[-1,-5]],k(o.ap),1.2);line(g,[[4.6,-8],[2,-5]],k(o.ap),1.2);
 g.save();g.translate(look*1.2,Math.sin(t*2)*.25);ell(g,.6,-14.6,4.7,5.2,k('#e6ae8c'));if(i)ell(g,-4,-14,2.6,3.4,k('#7a4a34'));g.beginPath();g.arc(.2,-16.2,5.2,Math.PI*.98,TAU*1.02);g.closePath();g.fillStyle=k(o.hat);g.fill();rect(g,-5.2,-17,11,1.8,k(sh(o.hat,.3)));if(!i)ell(g,.2,-21.4,1.7,1.7,k('#fff1e0'));ell(g,3.2+look*3,-14.6,.7,.9,INK);ell(g,2.6+look*3,-12.6,1.3,.8,'rgba(200,90,70,.4)');g.restore();
 /* arms: serving, or stirring and wiping */
 const give=s>.4?.5+.5*Math.sin(t*1.7):0,H=s>.4?[9+give*4,-5-give*3]:task?[9+Math.cos(t*4.2)*2.4,-4.6+Math.sin(t*4.2)*1]:[6+Math.sin(t*2.6)*5,-1.6];line(g,[[-6,-7],[-8,-2],[-3+(s>.4?0:Math.sin(t*2.6)*2),0]],k(sh(o.c,-.12)),3.4);line(g,[[5,-7],[8,-3.4],H],k(sh(o.c,.1)),3.4);ell(g,H[0],H[1],1.8,1.8,k('#e6ae8c'));
 if(s>.4){poly(g,[[H[0]-.6,H[1]-4.6],[H[0]+4,H[1]-4.6],[H[0]+3.4,H[1]+1],[H[0],H[1]+1]],'#f6ead2');ell(g,H[0]+1.7,H[1]-6.4-give,1.6,1.6,'rgba(255,250,235,.5)')}else if(task)line(g,[[H[0],H[1]],[H[0]+2,H[1]+4]],'#c9b08a',1);g.restore()}

/* moving street life */
/* ---------- townsfolk: every person works through a queue of small errands ---------- */
const LEGS=['#4f6484','#6b5648','#7c7468','#5d4350','#3f5a55'];
const COAT=['#a85a4c','#5a7a8c','#c2954f','#65806a','#7d6484','#d6c4a6','#4a5a76','#96566a','#8a7058'];
let newcomers=[],people=[],near1=[],far1=[],balls=[],train=null,trainAt=3,cat={x:1250,d:1,sit:6},sleigh=null,sleighAt=50,squall=0,sqT=-40,sqLen=40,gale=0,gaT=-ur(120,300),gaLen=30,nearAt=6;
/* END: how far to the right the view can go now */
const inView=a=>a.filter(x=>x<END-50),DOORS=[88,290,486,718,1332,1528,1734,2144],PANES=[200,399,613,1236,1441,1642,1848,2053],BENCH=[306,352,1556,1602,2036,2082],STOP=620,TDOOR=735;
const kOf=y=>y<889?.538-.05*cl((889-y)/105):.58+cl((y-905)/155,-.1,1.1)*.42,near=p=>p.y>1000;
const go=(x,y,o)=>({a:'go',x,y,...o}),st=(t,pose,f)=>({a:'st',t,pose,f});
const mkP=(nr,x)=>{const d=Math.random()<.5?1:-1,kid=Math.random()<.13,ex=Math.random();return{x:x??(d>0?-100:END+100),y:nr?ur(1050,1072):ur(903,919),d,v:ur(37,52),s:0,g:ur(0,9),c:up(COAT),c2:up(COAT),hat:Math.floor(ur(0,4)),ph:ur(0,TAU),kid,dog:!kid&&ex>.86,bag:ex<.2,umb:Math.random()<.45,fit:Math.random()<.42?up(['puffer','puffer','long','poncho','parka']):'',legs:Math.random()<.35?up(LEGS):'',cup:0,al:1,hold:0,n:Math.floor(ur(2,6)),q:[],pose:'',lead:null}};
const follow=p=>{const f=mkP(near(p));Object.assign(f,{lead:p,kid:!p.kid&&Math.random()<.6,dog:false,x:p.x-p.d*20,y:p.y+2,v:p.v*1.25});return f};
function join(nr,x){const p=mkP(nr,x);people.push(p);if(!p.dog&&Math.random()<.24)people.push(follow(p));return p}
/* near-side people drift with the foreground, so nobody jumps when crossing */
const shift=y=>-drift*.25*cl((y-950)/75),sink=y=>y+lift(.25)*cl((y-950)/75);

const free=q=>q.y>895&&!q.lead&&!q.hold&&q.al>.9&&q.q.length==1&&q.q[0].a=='go'&&!q.q[0].end&&!q.q[0].cross&&q.x>40&&q.x<END-40;
function meet(p,kind){const kids=kind=='snow',m=people.find(q=>q!=p&&free(q)&&near(q)==near(p)&&Math.abs(q.x-p.x)<760&&(!kids||q.kid));if(!m)return;const c=cl((p.x+m.x)/2,120,END-120),r=(kids?62:15)*kOf(p.y),y=(p.y+m.y)/2,s=p.x<m.x?-1:1,t=kids?ur(9,17):ur(8,22);
 p.q=[go(c+s*r,y),{a:'chat',m,t,kind,f:-s,w:0}];m.q=[go(c-s*r,y+.5),{a:'chat',m:p,t,kind,f:s,w:0}];return 1}
function cross(p){const x=ur(902,1018),n=near(p);p.q=n?[go(x,1032),{a:'gap',w:0},go(x+ur(-10,10),919,{cross:1})]:[go(x,922),{a:'gap',w:0},go(x+ur(-10,10),1036,{cross:1}),go(x+ur(-60,60),ur(1050,1070))]}
/* the second street: some pass by, some stop at the railing, some come down the steps to the first one */
function upstairs(){const d=Math.random()<.5?1:-1,p=mkP(0),far=d>0?GAP[1]+30:GAP[0]-30,x=ur(SX-24,SX+24),r=Math.random();Object.assign(p,{x:d>0?GAP[0]-30:GAP[1]+30,y:ur(UP-9,UP),d,dog:p.dog&&r<.45});p.up=1;
 if(r<.5)p.q=[go(x,UP),go(x+ur(-8,8),872,{down:1}),go(ur(1000,1080),ur(903,914))];
 else if(r<.72)p.q=[go(ur(968,1090),UP-1),st(ur(6,16),up(['look','look','phone','photo'])),go(far,p.y,{end:1})];
 else p.q=[go(far,p.y,{end:1})];
 people.push(p);if(!p.dog&&Math.random()<.35)people.push(Object.assign(follow(p),{up:1}))}
function climb(p){const x=ur(SX-24,SX+24);p.q=[go(x,898),go(x+ur(-8,8),868),go(x,UP,{back:1}),go(Math.random()<.5?GAP[0]-30:GAP[1]+30,UP-3,{end:1})]}
function decide(p){p.up=0;const n=near(p),y=n?ur(1050,1072):ur(903,919),stroll=()=>{p.q=[go(cl(p.x+up([-1,1])*ur(160,620),60,END-60),y)];if(Math.random()<.3)p.q.push(st(ur(3,8),up(['phone','look','look'])))};
 if(p.n--<=0){p.q=[go(Math.random()<.5?-130:END+130,y,{end:1})];return}
 const opts=n?[[3,stroll],[p.kid?0:2.2,()=>{const b=inView(BENCH).filter(b=>!people.some(q=>q!=p&&q.q.some(s=>s.b==b)));if(!b.length)return stroll();const x=up(b);p.q=[go(x,1060,{b:x}),{a:'st',t:ur(14,40),pose:'sit',b:x,f:up([-1,1])}]}],
   [p.dog?0:2.4,()=>{p.q=[go(ur(700,785),ur(1036,1046)),{a:'tram',t:80}]}],[2,()=>cross(p)],[4.5,()=>meet(p)||stroll()],[p.kid?9:0,()=>meet(p,'snow')||stroll()],
   [p.kid?3:.8,()=>{const s=up([-1,1]);p.q=[go(1120+s*44,1064),st(ur(3,7),up(['wave','look','photo']),-s)]}],[1,()=>{p.q=[st(ur(4,9),'phone')]}]]
  :[[2.4,stroll],[2,()=>{const x=up(inView(PANES))+ur(-34,34);p.q=[go(x,ur(899,905)),st(ur(4,11),'back')];if(!p.dog&&Math.random()<.5){const d=inView(DOORS).reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a);p.q.push(go(d,895),{a:'in',t:ur(8,26),w:0})}}],
   [p.dog?0:4,()=>{const near=inView(DOORS).filter(d=>Math.abs(d-p.x)<620);p.q=[go(up(near.length?near:inView(DOORS)),895),{a:'in',t:ur(9,30),w:0}]}],[2,()=>{p.q=[go(up([782,804,1126,1148])+ur(-6,6),ur(922,926)),st(ur(3,6),'back'),{a:'buy'},st(ur(5,13),'cup')]}],
   [1.7,()=>{p.q=[go(ur(822,962),ur(921,926)),st(ur(3,8),'back')];if(Math.random()<.6)p.q.push(st(ur(2,4),'photo'))}],[2,()=>cross(p)],[p.x>560&&p.x<1500?1.9:.5,()=>climb(p)],[4.5,()=>meet(p)||stroll()],[.8,()=>{p.q=[st(ur(4,9),'phone')]}]];
 let r=Math.random()*opts.reduce((a,o)=>a+o[0],0);for(const[w,f]of opts)if((r-=w)<0)return void f();stroll()}

/* the crossing is clear when nothing moving is on it or about to reach it */
const half=o=>o.pas?174:CARS[o.t].len,tail=o=>o.pas&&TRAMS[o.k].trail?272:0,LX=866,RX=1054;
const safe=()=>[...far1,...near1].every(o=>{const f=o.x+o.d*half(o),b=o.x-o.d*(half(o)+tail(o)),ds=o.d>0?LX-f:f-RX,past=o.d>0?b>RX-14:b<LX+14;return past||ds>-8&&(o.cv<3||ds>290)});
const tramIn=()=>near1.find(o=>o.pas&&o.door>.85);
function step(p,dt){
 if(p.lead){const l=p.lead,k=kOf(p.y),inn=l.q[0]?.a=='in',tx=inn?l.x+3:l.x-l.d*21*kOf(l.y),ty=l.y+1.5;p.al=l.al;p.z=inn?l.z:0;if(Math.abs(tx-p.x)>320){p.x=tx;p.y=ty}const dx=tx-p.x,dy=ty-p.y,ds=Math.hypot(dx,dy),lim=p.s>4?2:13;move(p,ds>lim?Math.min(p.v*k*(l.run||1),ds*2.2+8):0,dx,dy,ds,dt);if(p.s<4){p.d=l.x>p.x?1:-1;p.pose=l.s<4?(l.pose=='back'||l.pose=='photo'?'back':p.kid&&l.pose!='sit'?'hop':'look'):''}return}
 if(p.hold>0){p.hold-=dt;if(p.hold<=0&&!p.dog&&Math.random()<.3)newcomers.push(follow(p));return}
 if(p.cup>0)p.cup-=dt;
 if(!p.q.length)decide(p);const c=p.q[0],still=()=>move(p,0,0,0,1,dt),done=()=>p.q.shift();
 if(c.f)p.d=p.s<8?c.f:p.d;
 if(c.a=='go'){p.pose='';const dx=c.x-p.x,dy=c.y-p.y,ds=Math.hypot(dx,dy);p.run=(1+squall*.22+gale*.2*p.d)*(c.cross?1.25:1);if(ds<2.2||ds<p.s*dt*1.5){if(c.end)return leave(p);done()}else move(p,Math.min(p.v*kOf(p.y)*p.run*(p.kid?1.12:1),ds*3+6),dx,dy,ds,dt)}
 else if(c.a=='st'){still();p.pose=c.pose;if((c.t-=dt)<0){done();p.pose=''}}
 else if(c.a=='dig'){p.s=0;c.w+=dt;const n=Math.floor(c.w/STROKE),u=c.w/STROKE%1,rest=n%5!=0&&n%5!=2,full=2*Math.floor(n/5)+(n%5>0)+(n%5>2);p.pose='dig';p.u=rest?-1:u;p.n1=n;p.x=c.x+c.f*(full*5+(rest?0:9*ss(0,.4,u)*(1-ss(.62,1,u))));if(c.w>c.t&&u<.1){done();p.pose=''}}
 else if(c.a=='buy'){p.cup=ur(35,80);done()}
 else if(c.a=='in'){still();c.w+=dt;if(c.bye&&c.w>c.t/2)return leave(p);/* z: how far through the door */const back=c.t-c.w;p.pose=back<2?'look':'back';p.z=c.w<c.t/2?ss(.55,1.35,c.w):ss(.2,1,back);p.al=1-ss(.6,1,p.z);if(c.w>c.t){p.al=1;p.z=0;p.pose='';if(c.bun||Math.random()<.6)p.bag=true;done()}}
 else if(c.a=='gap'){still();p.pose='look';p.d=Math.sin(T*1.6+p.ph)>0?1:-1;c.w+=dt;if(c.w>.8&&safe())done()}
 else if(c.a=='chat'){still();const on=c.m.q[0]?.a=='chat'&&c.m.q[0].m==p;c.w+=dt;if(on){c.t-=dt;p.pose=c.kind?'throw':c.w<1.1?'wave':'chat';if(c.kind){p.cd=(p.cd??ur(.3,1.5))-dt;if(p.cd<0){p.cd=ur(1.3,2.6);p.tw=.45;const k=kOf(p.y)*.7,f=ur(.75,.95),dx=c.m.x-p.x;balls.push({x:p.x+p.d*12*k,y:p.y-84*k,vx:dx/f*1.0,vy:-70,t:0,f,g0:p.y})}}}else p.pose='look';if(c.t<0||!on&&c.w>16){p.pose='';done()}}
 else if(c.a=='tram'){still();c.t-=dt;p.pose=Math.sin(T*.13+p.ph)>.2?'phone':'look';if(p.pose=='look')p.d=-1;const o=tramIn();if(o&&o.left>1.6){const x=o.x+(Math.abs(p.x-o.x+119)<Math.abs(p.x-o.x-115)?-119:115);p.q=[go(x+ur(-5,5),1027),{a:'board',w:0}]}else if(c.t<0)done()}
 else if(c.a=='board'){still();p.pose='back';if(!c.w&&!tramIn()){p.q=[go(ur(700,785),ur(1036,1046)),{a:'tram',t:60}];return}c.w+=dt;p.al=1-cl(c.w/.6);if(c.w>.6)leave(p)}}
function move(p,v,dx,dy,ds,dt){p.s+=cl(v-p.s,-160*dt,95*dt);if(v>0&&ds>.01){const m=Math.min(p.s*dt,ds);p.x+=dx/ds*m;p.y+=dy/ds*m;p.g+=m/(kOf(p.y)*(p.kid?.7:1)*7.6);if(Math.abs(dx)>3)p.d=dx>0?1:-1}else p.s=Math.max(0,p.s-200*dt)}
/* the street sweeper clears the pavement with a shovel: most mornings, at other hours now and then. Two strokes out of five, between them he leans on the shovel */
const STROKE=3.2,morning=()=>{const h=new Date().getHours();return h>5&&h<11};
function sweeper(dt){const s=visit('sweeper',dt,pal.star<1.1&&squall<.5&&gale<.2&&(morning()||Math.floor(Date.now()/6e5)%4==0));if(!s||s.met||people.some(p=>p.job))return;s.met=1;const p=mkP(0),[door,x,d]=[[1332,1262,-1],[718,600,-1],[1332,1402,1],[486,566,1]][s.k%4];/* out of a door and back into it when the work is done */Object.assign(p,{x:door,y:895,d,v:44,kid:false,dog:false,bag:false,umb:false,fit:'parka',hat:0,c:'#c2803a',c2:'#5a7a8c',legs:'#4a4a5c',job:1,al:0,q:[{a:'in',t:4,w:2.3},go(x,911),{a:'dig',t:115,w:0,x,f:d},go(door,895),{a:'in',t:4,w:0,bye:1}]});people.push(p)}
function leave(p){p.job=p.z=0;if(p.up||people.filter(q=>!q.lead).length>15){p.gone=1;return}Object.assign(p,mkP(Math.random()<.45),{hold:ur(1,16)})}

/* ---------- traffic ---------- */
function drive(o,list,ped,dt){const h=half(o),f=o.x+o.d*h;let v=o.v;const lim=ds=>{v=Math.min(v,Math.sqrt(110*Math.max(0,ds)))};
 if(ped){const ds=o.d>0?LX-f:f-RX;if(ds>-5&&ds<150&&!(o.cv>45&&ds<o.cv*o.cv/185))lim(ds-4)}
 for(const q of list){const a=(q.x-o.x)*o.d;if(q!=o&&a>0)lim(a-h-half(q)-tail(q)-18)}
 if(o.pas&&!o.served){const ds=STOP-o.x;if(ds<170)lim(ds+.3);if(ds<1&&o.left==null){o.left=ur(8,11);o.cv=v=0}
  if(o.left!=null){v=0;o.cv=0;o.left-=dt;o.door=cl(o.door+(o.left>.9?1:-1)*dt*1.3);if(o.door>.9&&!o.let){o.let=1;for(let i=Math.floor(ur(0,3.4));i>0;i--){const p=mkP(1);Object.assign(p,{x:o.x+up([-119,115])+ur(-6,6),y:1027,al:0,out:ur(0,2),q:[go(o.x+ur(-190,190),ur(1050,1070))],dog:false});people.push(p)}}if(o.left<0&&o.door==0){o.served=1}}}
 o.br=v<o.cv-3||o.cv<2;o.cv+=cl(v-o.cv,-95*dt,32*dt);o.x+=o.cv*o.d*dt}
const PAINT=['#9c4a42','#5f7d7c','#c29a58','#566a88','#ddd2bc','#6d7c62','#7c5a70','#b0705a'];
const mkCar=(x,d,y,v)=>({x,d,y,v,cv:v,t:up(['sedan','sedan','hatch','hatch','wagon','van']),c:up(PAINT),load:up([0,0,'tree','gift'])});
/* the depot: old wooden cars, a streamlined one, one with a trailer, and the winter tram with lights; never the same twice in a row */
const TRAMS=[
 {no:'7',low:'#a34a42',top:'#ecdfc6',trim:'#e0ae55',door:'#8f3035',fr:'#7c2c33',board:'#8f3a3a',win:'sq',roof:'flat'},
 {no:'3',low:'#3f6b56',top:'#efe6cf',trim:'#d9b46a',door:'#2f5645',fr:'#2c4a3d',board:'#2f5645',win:'arch',roof:'clere',trail:1},
 {no:'12',low:'#41638a',top:'#e4e9ec',trim:'#c9d3da',door:'#345274',fr:'#2e4563',board:'#345274',win:'band',roof:'round'},
 {no:'5',low:'#cf9638',top:'#f3e6c6',trim:'#8a4a3a',door:'#a8702a',fr:'#7a5224',board:'#8a4a3a',win:'sq',roof:'clere'},
 {no:'24',low:'#5c2f4a',top:'#7a3f58',trim:'#e6c074',door:'#4a2740',fr:'#432138',board:'#4a2740',win:'arch',roof:'flat',lights:1}];
let tramWas=-1;const nextTram=()=>{let k;do k=Math.floor(Math.random()*TRAMS.length);while(k==tramWas);return tramWas=k};
/* passengers: fewer at night and only a few deep in the night */
const rider=()=>{const kid=Math.random()<.12;return{c:up(COAT),skin:up(['#d9a07c','#c98d68','#a86f50','#e0b08e']),hair:up(['#3a2a2c','#5a3a2c','#8a5a34','#b58a52','#8f8a8c','#6a3028']),cut:up(['short','short','bob','bun','long']),hat:Math.random()<.45?up(['beanie','beanie','cap','brim','scarf']):'',hc:up(COAT),kid,act:kid?'':up(['','','','phone','book','nap','stand']),f:up([-1,1]),dx:ur(-2.5,2.5)}};
const riders=n=>{const q=.7-.25*pal.star-Math.max(0,pal.star-1)*.9;return[...Array(n)].map(()=>Math.random()<q?rider():0)};
const mkTram=x=>({x,d:1,k:nextTram(),v:84,cv:84,door:0,y:1006,pas:riders(13)});
function life(dt){
 /* flurries: calm for a minute or two, then the snow thickens and the wind picks up */
 sqT+=dt;if(sqT>sqLen+16){sqT=-ur(55,130);sqLen=ur(28,55)}squall=ss(0,14,sqT)*(1-ss(sqLen,sqLen+16,sqT))*(+set.snow?1:0);
 /* a gale, two or three times in half an hour, with snow or without */
 gaT+=dt;if(gaT>gaLen+9){gaT=-ur(420,840);gaLen=ur(22,45)}gale=ss(0,7,gaT)*(1-ss(gaLen,gaLen+9,gaT))*(.86+.14*Math.sin(T*1.7)*Math.sin(T*.6));
 for(const p of people){if(p.out!=null){p.out-=dt;if(p.out>0)continue;p.al=cl(p.al+dt*1.8);if(p.al<1)continue;p.out=null}step(p,dt)}
 people=people.filter(p=>!p.gone&&!(p.lead&&(p.lead.gone||p.lead.hold>0)));
 if(people.filter(q=>!q.lead&&!q.up).length<14&&Math.random()<dt*.25)join(Math.random()<.4);
 if(people.filter(q=>q.up&&!q.lead).length<3&&Math.random()<dt*.16)upstairs();
 if(newcomers.length){people.push(...newcomers);newcomers=[]}
 for(const b of balls){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=190*dt}balls=balls.filter(b=>b.t<b.f+.05);
 const ped=people.some(p=>p.al>.1&&(p.y>923&&p.y<1028&&(p.lead||p.q[0]?.cross)&&p.x>LX&&p.x<RX||p.q[0]?.a=='gap'&&p.q[0].w>1.2));
 for(const o of far1)drive(o,far1,ped,dt);for(const o of near1)drive(o,near1,ped,dt);
 far1=far1.filter(o=>o.x>-220);near1=near1.filter(o=>o.x<END+330+tail(o));
 if((!far1.length||far1[far1.length-1].x<END-420)&&Math.random()<dt*.11)far1.push(mkCar(END+170,-1,958,ur(80,98)));
 if((nearAt-=dt)<0&&!near1.some(o=>o.x-tail(o)<240)){nearAt=ur(9,24);near1.push(Math.random()<.6&&!near1.some(o=>o.pas)?mkTram(-260):mkCar(-170,1,1010,ur(84,100)))}}
/* people already out and about when the scene opens */
for(let i=0;i<13;i++)join(i%5>2,ur(60,W-60));

/* shop doors swing open for whoever goes in or comes out: warm light inside, the leaf turned on its hinge */
function shopDoors(dt){for(const o of leaves){const want=people.some(p=>{const c=p.q[0];return c?.a=='in'&&Math.abs(p.x-o.x)<20&&(c.w<1.5||c.t-c.w<1.7&&c.t-c.w>.1)});o.a=cl(o.a+(want?2.6:-1.9)*dt);if(o.a<=0)continue;const a=ss(0,1,o.a),x=o.x-o.w/2,{y,w,h,col}=o,lamp=cl(.35+pal.lamp);
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,A('#8a5a3c',.5*lamp));f.addColorStop(.35,A('#e8b06a',.75*lamp));f.addColorStop(1,A('#b5774a',.55*lamp));rect(g,x,y,w,h,f);rect(g,x+w*.56,y+h*.34,w*.4,1.6,A('#6d3a34',.3));rect(g,x+w*.56,y+h*.52,w*.4,1.6,A('#6d3a34',.3));for(let i=0;i<4;i++){rect(g,x+w*.58+i*3.2,y+h*.34-6,2.4,6,A(['#a5584a','#d9b46a','#5f7a6a','#efe0c4'][i],.4));rect(g,x+w*.58+i*3.2,y+h*.52-5,2.4,5,A(['#efe0c4','#5f7a6a','#a5584a','#d9b46a'][i],.4))}rect(g,x,y+h-5,w,5,A('#7a5038',.4));
 const u=w*(1-.8*a),sk=5*a;poly(g,[[x,y],[x+u,y+sk],[x+u,y+h-sk*.3],[x,y+h]],A(sh(col,.02-.2*a),.2));poly(g,[[x+u*.18,y+8+sk*.4],[x+u*.82,y+8+sk],[x+u*.82,y+h*.52],[x+u*.18,y+h*.52]],A('#d9a868',.4*lamp));poly(g,[[x+u*.18,y+h*.66],[x+u*.82,y+h*.66],[x+u*.82,y+h*.88],[x+u*.18,y+h*.88]],A(sh(col,-.2),.15));line(g,[[x+u,y+sk],[x+u,y+h-sk*.3]],A(sh(col,.3),.2),1.2);g.restore();pool(o.x,903,46,11,.55*a)}}
/* somebody in a doorway is cut off by its frame */
function inDoor(p){if(!(p.z>0))return person(p);const o=leaves.find(o=>Math.abs(o.x-p.x)<24),y=p.y;g.save();if(o){g.beginPath();if(p.z>.3)g.rect(o.x-o.w/2,o.y-4,o.w,o.h+6);else g.rect(o.x-60,o.y-60,120,o.h+80);g.clip()}p.y=y-6*p.z;person(p);p.y=y;g.restore()}
/* is something at (x, y) on the ground of the street certainly off the screen? m: how far it reaches to the sides */
const away=(x,y,m)=>Math.abs(x-CX)>HALF+m||y+lift(1)>H+BOT+220;
function person(p){if(p.al<.02||p.hold>0||away(p.x,p.y,140))return;const k=kOf(p.y)*(p.kid?.7:1),l=p.y<940?.5:p.y<1020?.4:.32,wk=cl(p.s/(p.v*kOf(p.y)*.6)),s=Math.sin(p.g)*wk,pose=wk>.25?'':p.pose,back=pose=='back'||wk>.25&&!!(p.lead||p).q[0]?.back,sit=pose=='sit',ph=p.ph,um=p.umb&&!p.kid&&squall>.45&&gale<.35&&!sit&&pose!='photo';
 let bob=wk>.1?Math.abs(s)*1.6:Math.sin(T*1.3+ph)*.6;if(pose=='hop')bob+=Math.abs(Math.sin(T*5+ph))*6*(Math.sin(T*.8+ph)>0?1:0);
 g.save();g.translate(p.x+shift(p.y),sink(p.y));g.scale(k*p.d,k);g.globalAlpha=.28*p.al;ell(g,3,1,20,4.4,'#262650');g.globalAlpha=p.al;
 /* most people wear a plain coat; some a puffer jacket, a long fur-edged coat, a poncho or a hooded parka */
 const fit=p.fit,fur=fit?A('#efe3d3',l):'',L1=A(p.legs?sh(p.legs,-.2):'#2b2a48',l*.5),L2=A(p.legs||'#3a3759',l*.5),SHOE=A('#2b2033',l*.5);
 if(sit){for(const q of[-1,1]){const w=Math.sin(T*.9+ph)*(q>0?1.5:0);line(g,[[0,-33],[14+q*2,-32],[15+q*3+w,-4]],q<0?L1:L2,6.6);line(g,[[15+q*3+w,-3],[21+q*3+w,-2.6]],SHOE,5.4)}}
 else for(const q of[-1,1]){const a=s*q*8;line(g,[[q*(back?3:1),-34],[a*.7+q*(back?4:1),-16],[a+q*(back?4:2),-2]],q<0?L1:L2,6.4);line(g,[[a+q*(back?4:2),-2],[a+q*(back?4:2)+(back?0:5),-1.6]],SHOE,5.4)}
 g.translate(sit?-1:0,sit?-1:-bob);const lean=squall*wk*.05+gale*(p.d<0?.15:.07)*(sit?.2:.4+.6*wk);g.rotate(lean);
 const dark=A(sh(p.c,-.3),l),coat=A(p.c,l);
 if(p.bag&&!sit){line(g,[[-3,-62],[-8-s*4,-42]],A(sh(p.c,-.2),l),6);round(g,-17-s*4,-42,13,15,2,A('#d9a86a',l));line(g,[[-14-s*4,-42],[-10-s*4,-47],[-7-s*4,-42]],A('#8a5a40',l),1)}
 const hem=sit?-31:fit=='puffer'?-37:fit=='long'?-13:fit=='poncho'?-33:-27,wide=fit=='long'?16.5+Math.abs(s)*1.5:fit=='puffer'?14.5:14;
 const body=()=>{g.beginPath();if(fit=='puffer'){g.moveTo(-8,-71);g.bezierCurveTo(-17,-64,-16.5,-46,-13,hem);g.quadraticCurveTo(0,hem+3,13,hem);g.bezierCurveTo(16.5,-46,15.5,-64,8,-71)}else{g.moveTo(-8,-70);g.quadraticCurveTo(fit=='long'?-11:-14,-46,-wide,hem);g.quadraticCurveTo(0,hem+5,wide,hem);g.quadraticCurveTo(fit=='long'?10:13,-50,8,-70)}g.quadraticCurveTo(0,-76,-8,-70)};
 body();g.fillStyle=coat;g.fill();g.strokeStyle='rgba(59,45,61,.4)';g.lineWidth=1;g.stroke();
 if(fit=='puffer'){g.save();body();g.clip();if(!back){g.globalAlpha*=.5;rect(g,-20,-76,14,42,dark);g.globalAlpha=p.al}for(let i=0;i<5;i++){const y=-65+i*6.6;g.beginPath();g.moveTo(-17,y);g.quadraticCurveTo(0,y+4,17,y);g.strokeStyle=A(sh(p.c,-.3),l);g.lineWidth=1.3;g.stroke();g.beginPath();g.moveTo(-17,y+2);g.quadraticCurveTo(0,y+6,17,y+2);g.strokeStyle=A(sh(p.c,.16),l);g.stroke()}if(!back)line(g,[[4,-70],[5,hem+2]],A(sh(p.c,-.4),l),1.2);g.restore()}
 else if(back){line(g,[[0,-56],[0,hem+2]],dark,1.3);if(fit!='poncho')line(g,[[-9,-46],[9,-46]],dark,1.6)}
 else{if(fit!='poncho')for(const q of[2,7])line(g,[[q*.6,-50],[q+s,hem]],A(sh(p.c,-.34),l),1.3);g.beginPath();g.moveTo(-8,-70);g.quadraticCurveTo(fit=='long'?-11:-14,-46,-wide,hem);g.lineTo(-6,hem+2);g.quadraticCurveTo(-6,-50,-3,-72);g.fillStyle=dark;g.fill()}
 if(fit=='long'){g.beginPath();g.moveTo(-wide,hem);g.quadraticCurveTo(0,hem+5,wide,hem);g.strokeStyle=fur;g.lineWidth=4;g.lineCap='round';g.stroke();line(g,[[-10.5,-50],[10.5,-50]],A(sh(p.c2,-.1),l),2.6)}
 if(fit=='parka')for(const q of back?[-9,4]:[1.5])round(g,q,-43,7,7.5,1.5,dark);
 /* front arm follows the errand */
 const talk=pose=='chat'&&Math.sin(T*.55+(p.x<(p.q[0]?.m?.x??0)?0:Math.PI))>-.15,sip=cl(Math.sin(T*.6+ph)*2.2-1);let H=[8+s*9,-39];
 if(pose=='phone')H=[14,-60];else if(pose=='photo')H=[18,-83];else if(pose=='wave')H=[14+Math.sin(T*10)*4,-99];else if(talk)H=[13+3*Math.sin(T*3.1),-52-9*Math.abs(Math.sin(T*1.9))];else if(pose=='throw'){p.tw=(p.tw||0)-1/60;H=p.tw>0?[18,-88]:[3,-46]}else if(sit)H=[12,-43];
 /* the shovel: hands and blade. Pushed along the ground, lifted, tossed; between the strokes he leans on it, on the way it lies on his shoulder */
 let blade=null,load=0;if(p.job){const u=p.u??0;if(pose!='dig'){H=[9,-46];blade=[-17,-92]}else if(u<0){H=[13,-52];blade=[16,-3]}else{const a=ss(0,.4,u),b=ss(.42,.56,u),q=ss(.62,.95,u);H=[8+6*a*(1-q)+3*b*(1-q),-44+8*a*(1-b)-8*b*(1-q)];blade=[27+9*a*(1-q)+4*b*(1-q),-3-34*b*(1-q)];load=u<.54?a*Math.min(1,(u-.02)*9):0}}
 if(p.cup>0&&!pose.match(/phone|photo|wave/))H=wk>.25?[13,-52]:[12-sip*2,-53-20*sip];if(um)H=[8,-56];
 const sl=A(sh(p.c,.13),l);if(back){line(g,[[-9,-64],[-13,-50],[-11,-39]],dark,5.6);if(!p.cup&&!um)line(g,[[9,-64],[13,-50],[11,-39]],sl,5.6)}
 if(!back||p.cup>0||um){line(g,[[3,-64],[(H[0]+3)/2+2,(H[1]-64)/2+6],H],sl,fit=='puffer'?7.6:6.2);if(fit=='long'||fit=='parka')ell(g,H[0]-.6,H[1]-(H[1]<-60?-2.4:1.6),3.6,2.4,fur);ell(g,H[0],H[1]+(H[1]<-60?-1:1),3.2,3.2,A(p.c2,l))}
 if(fit=='poncho'){const w=16+Math.abs(s),y=hem-4,cape=()=>{g.beginPath();g.moveTo(-7,-71);g.quadraticCurveTo(-15,-56,-w,y+3);g.lineTo(back?0:3,y+9);g.lineTo(w,y+1);g.quadraticCurveTo(13,-58,7,-71);g.closePath()};g.save();cape();g.fillStyle=coat;g.fill();g.clip();for(const[o,k,t]of[[-4,p.c2,3],[-9.5,'#efe3d3',1.6],[-14,p.c2,1.6]])line(g,[[-w-3,y+3+o],[back?0:3,y+9+o],[w+3,y+1+o]],A(k,l),t);g.restore();for(let i=0;i<=8;i++){const t=i/8*2,X=t<1?-w+(w+(back?0:3))*t:(back?0:3)+(w-(back?0:3))*(t-1),Y=t<1?y+3+6*t:y+9-8*(t-1);line(g,[[X,Y],[X-s*.6,Y+3.4]],A(p.c2,l),1)}}
 const nod=talk?Math.sin(T*4)*.8:pose=='phone'||sit&&p.kid?1.5:0,hx=back?0:1.5,hy=-81+nod;
 ell(g,hx,hy,8,8.8,A(back?'#6a3a2a':'#e6ae8c',l));if(!back&&p.y>1000){ell(g,hx+5,hy-1,.9,1.1,A('#3b2d3d',l));ell(g,hx+3.6,hy+3,2,1.4,'rgba(200,100,80,.3)')}
 g.save();g.translate(0,nod);
 if(p.hat==0){g.beginPath();g.arc(1,-84,8.8,Math.PI,0);g.fillStyle=A(p.c2,l);g.fill();round(g,-9,-86,20,4.6,2,A(sh(p.c2,.3),l));ell(g,0,-95,3.6,3.6,A('#fff1e0',l))}
 else if(p.hat==1){round(g,-13,-88,28,3.6,1.6,A('#3a2c44',l));round(g,-7,-98,16,11,3,A('#3a2c44',l));rect(g,-7,-91,16,2.6,A(p.c2,l))}
 else if(p.hat==2){g.beginPath();g.arc(0,-83,9.4,Math.PI*.75,TAU*.95);g.fillStyle=A('#6a3a2a',l);g.fill();ell(g,back?0:-8,-78,back?8:4.6,8,A('#6a3a2a',l))}
 else{g.beginPath();g.ellipse(-1,-88,11,5,-.15,0,TAU);g.fillStyle=A(p.c2,l);g.fill()}g.restore();
 /* a fur collar or a hood instead of a scarf */
 if(fit=='long'||fit=='parka'){if(fit=='parka')ell(g,back?0:-6,-74,back?9.5:7,back?7:6,coat);for(let i=0;i<6;i++)ell(g,-7+i*2.9,-71.5+Math.sin(i*1.25)*1.4+(fit=='parka'&&i<2&&!back?-3+i:0),3.1,2.9,fur)}
 else round(g,-7,-74,16,6,3,A(p.c2,l));if(!back&&fit!='long'&&fit!='parka')line(g,[[-5,-71],[-12-s*2-squall*5-(p.d>0?-26:7)*gale,-60-squall*5-gale*8+Math.sin(flap+ph)*(2+gale*2)]],A(p.c2,l),4.6);
 if(p.cup>0&&!um&&!pose.match(/phone|photo|wave/)){poly(g,[[H[0]-1,H[1]-7],[H[0]+7,H[1]-7],[H[0]+5.6,H[1]+3],[H[0]+.4,H[1]+3]],A('#efe4d0',l));for(let j=0;j<2;j++){const z=(T*.5+j/2+ph)%1;g.globalAlpha=(1-z)*.45*p.al;ell(g,H[0]+3+Math.sin(z*6+j)*2,H[1]-9-z*13,1.6+z*2.4,1.8+z*2,'#fff6ea')}g.globalAlpha=p.al}
 if(blade){const[X,Y]=blade,q=Math.hypot(X-H[0],Y-H[1])||1,ux=(X-H[0])/q,uy=(Y-H[1])/q,back2=pose=='dig'?16:10;line(g,[[H[0]-ux*back2,H[1]-uy*back2],[X,Y]],A('#9a6a42',l),2.6);poly(g,[[X-uy*7,Y+ux*7],[X+uy*7,Y-ux*7],[X+uy*6+ux*13,Y-ux*6+uy*13],[X-uy*6+ux*13,Y+ux*6+uy*13]],A('#5f7f95',l));if(load>.05)ell(g,X+ux*7,Y+uy*7-3*load,8*load,5*load,A(SNOW,.25));ell(g,H[0],H[1],3.2,3.2,A(p.c2,l));
  if(pose=='dig'&&p.u>.54&&p.u<.98){const z=(p.u-.54)/.44;g.globalAlpha=p.al*(1-z)*.95;for(let j=0;j<8;j++)ell(g,46+z*(20+j%4*9)+j%3*3,-40-j%3*5-22*z*(1+j%2*.4)+78*z*z,3.4-j%3*.7,2.8-j%3*.5,A(SNOW,.25));g.globalAlpha=p.al}}
 if(pose=='phone')round(g,H[0]+1,H[1]-7,3,9,1,'#dcebf6');
 if(pose=='photo'){round(g,H[0],H[1]-6,3.4,9,1,A('#3a3646',l));if((T*.4+ph)%1<.03){g.globalCompositeOperation='lighter';ell(g,H[0]+4,H[1]-2,9,9,'rgba(255,250,235,.7)');g.globalCompositeOperation='source-over'}}
 if(um){const c=A(p.c2,l);g.save();g.translate(H[0],H[1]);g.rotate(.12-wind*.05);line(g,[[0,4],[0,-56]],A('#4a3f4a',l),1.6);g.beginPath();g.moveTo(-32,-46);g.quadraticCurveTo(-26,-72,0,-73);g.quadraticCurveTo(26,-72,32,-46);for(let i=0;i<4;i++)g.quadraticCurveTo(24-i*16,-52,16-i*16,-46);g.fillStyle=c;g.fill();for(const q of[-14,14]){g.beginPath();g.moveTo(0,-73);g.quadraticCurveTo(q,-68,q*1.15,-48);g.strokeStyle=A(sh(p.c2,-.3),l);g.lineWidth=1;g.stroke()}g.beginPath();g.moveTo(-25,-60);g.quadraticCurveTo(-14,-74,0,-74.5);g.quadraticCurveTo(14,-74,22,-65);g.quadraticCurveTo(0,-70,-25,-60);g.fillStyle=A(SNOW,.2);g.fill();g.restore()}
 g.restore();
 if(p.dog){g.save();g.translate(p.x+shift(p.y),sink(p.y));g.scale(k*p.d,k);g.globalAlpha=p.al;const ww=Math.sin(p.g*1.7)*4*wk,rest=wk<.2,dc=A(p.ph>3?'#b98a58':'#e6dac8',l),sn=rest&&Math.sin(T*.4+ph)>.3?9:0;
  line(g,[[H[0],H[1]],[34,-26],[43,-19]],A('#5a2f38',l),1.3);g.beginPath();g.moveTo(28,-16);g.quadraticCurveTo(29,-22,40,-21);g.quadraticCurveTo(52,-23,55,-18);g.quadraticCurveTo(55,-10,48,-11);g.quadraticCurveTo(38,-8,29,-10);g.fillStyle=dc;g.fill();
  for(const[q,z]of[[31,1],[35,-1],[48,-1],[52,1]])line(g,[[q,-13],[q+ww*z*.4,-7],[q+ww*z,-1]],dc,3);line(g,[[52,-18],[57,-24+sn*.9]],dc,6);ell(g,59,-26+sn,5.6,5,dc);round(g,61,-26+sn,8,4,2,dc);ell(g,69,-24.6+sn,1.2,1.1,A('#2b2033',l));poly(g,[[55,-29+sn],[54,-20+sn],[58.5,-26+sn]],A('#7d5540',l));line(g,[[53,-17],[56,-21]],A(p.c2,l),2);line(g,[[29,-18],[24,-24],[22+Math.sin(T*12)*3,-30]],dc,2.6);g.restore()}
 g.globalAlpha=1}

function sprite(w,h,ox,oy,fn,wob=2){const cn=mkc(w*S,h*S),c=cn.getContext('2d',{willReadFrequently:true});c.setTransform(S,0,0,S,ox*S,oy*S);const G=g;g=c;try{fn()}finally{g=G}watercolour(cn,c,.95,wob);return{cn,w,h,ox,oy}}
const stamp=p=>g.drawImage(p.cn,-p.ox,-p.oy,p.w,p.h);
/* somebody in a tram window, a little darker than outside because the lamp is behind them */
function passenger(x,p){const K=(c,t=.3)=>mix(c,'#4a2836',t),f=p.f,s=p.kid?.82:1,up=p.act=='stand'?-9:p.kid?5:0,nap=p.act=='nap'?.3:0;g.save();g.translate(x,-66+up);g.scale(s*f,s);
 if(p.act=='stand'){line(g,[[6,-8],[10,-24],[9,-46]],K(p.c),3.6);round(g,-9.5,-11,19,24,[7,7,0,0],K(p.c))}else round(g,-10.5,-11,21,14,[7,7,0,0],K(p.c));
 g.translate(0,-11);g.rotate(nap);const H=K(p.hair,.25);if(p.cut=='long')round(g,-7.6,-14,11,18,5,H);if(p.cut=='bob')round(g,-7.6,-14,12,12.5,5,H);if(p.cut=='bun')ell(g,-6.4,-13,3,3,H);
 rect(g,-2,-3,4,4,K(p.skin,.42));ell(g,.6,-7.4,5.8,6.6,K(p.skin,.2));g.beginPath();g.moveTo(5.4,-10.4);g.quadraticCurveTo(1,-10,-1.4,-7);g.quadraticCurveTo(-2.4,-3.4,-4.6,-2.8);g.quadraticCurveTo(-8,-8,-5,-12.4);g.quadraticCurveTo(0,-16.6,5.4,-12);g.closePath();g.fillStyle=H;g.fill();if(!nap)ell(g,3.6,-7.4,.7,.9,'#2f1f28');
 const h=K(p.hc,.15);if(p.hat=='beanie'){g.beginPath();g.arc(.2,-10,6.6,Math.PI*.98,TAU*1.0);g.closePath();g.fillStyle=h;g.fill();rect(g,-6.6,-11,13.4,2.4,sh(h,.18));ell(g,0,-17.4,2,2,sh(h,.3))}else if(p.hat=='cap'){round(g,-6.2,-15.6,12,5.4,[5,5,1,1],h);rect(g,2,-11.4,8,1.6,sh(h,-.2))}else if(p.hat=='brim'){round(g,-5,-18,10.4,6.6,[3,3,0,0],h);rect(g,-9,-12.2,18.4,1.8,sh(h,-.15))}else if(p.hat=='scarf'){g.beginPath();g.arc(-.4,-7.6,7.4,Math.PI*.6,TAU*.97);g.closePath();g.fillStyle=h;g.fill()}
 g.rotate(-nap);if(!p.hat||p.hat=='beanie')if(p.cut!='long')round(g,-5.4,-1.4,11,3.4,1.6,K(p.hc,.25));
 if(p.act=='phone'){rect(g,8,-1.6,2.6,4.6,'#33303f');g.globalAlpha=.5;ell(g,7,-1,3.4,3.4,'#cfe0ff');g.globalAlpha=1}if(p.act=='book'){poly(g,[[4,1],[9,-2.4],[9.6,4],[4.6,7]],K('#f3e8d2',.12));poly(g,[[9,-2.4],[13,-.4],[13,5.6],[9.6,4]],K('#8f4552',.1))}
 g.restore()}
/* how bright the lamps inside a tram look: at dusk there is still light outside, so less than at night */
const glassLit=()=>Math.min(1,.54+.12*pal.lamp+.36*pal.star);
/* one tram car: the front one has doors, a number and a driver, the trailer only windows */
function tramCar(K,L,l,pas,front){const lit=glassLit(),sm=K.roof=='round',r=sm?34:16,glass=(a,b)=>mix(a,b,lit);
 round(g,-L/2,-126,L,108,[r*.8,r,8,8],A(K.top,l));round(g,-L/2,-58,L,40,[0,0,8,8],A(K.low,l));rect(g,-L/2,-62,L,4,A(K.trim,l));rect(g,-L/2+8,-29,L-16,2.4,A(K.trim,l));
 shadeV(g,-L/2+(sm?6:0),-118,L-(sm?12:0),14,.22);shadeV(g,-L/2,-44,L,26,0,.34);for(let i=0;i<(L-100)/42;i++)rect(g,-L/2+58+i*42,-56,.8,24,'rgba(50,30,50,.3)');if(!sm)inkR(g,-L/2,-125,L,106,1,.4);
 if(sm){round(g,-L/2+4,-135,L-8,13,[13,13,3,3],A(K.low,l));round(g,-L/2+14,-141,L-28,9,[8,8,0,0],A(SNOW,.2))}
 else{round(g,-L/2-3,-133,L+6,12,6,A(K.fr,l));if(K.roof=='clere'){round(g,-L/2+20,-146,L-40,14,[7,7,0,0],A(K.top,l));for(let i=0;i<(L-60)/19;i++)round(g,-L/2+30+i*19,-142.5,12,6.5,1.5,glass('#6f86a8','#ffcf7a'));round(g,-L/2+16,-152,L-32,8,[6,6,0,0],A(SNOW,.2));for(const q of[-1,1])round(g,q>0?L/2-20:-L/2+2,-139,18,7,[5,5,0,0],A(SNOW,.2))}else round(g,-L/2+6,-141,L-12,10,[6,6,0,0],A(SNOW,.2))}
 const base=K.roof=='clere'?-152:sm?-139:-141;
 if(front){if(K.roof=='flat'){round(g,-70,-149,140,11,4,A(K.board,l));rect(g,-66,-153,132,5,A(SNOW,.2))}const y=K.roof=='flat'?-149:base;line(g,[[-10,y],[-32,-170],[4,-196]],A('#4a4868',.2),2.4);line(g,[[-14,-197],[22,-197]],A('#4a4868',.2),3)}
 const wn=(wx,w,p)=>{if(K.win!='band')round(g,wx,-113,w+4,48,K.win=='arch'?[15,15,4,4]:4,A(K.fr,l));round(g,wx+2,-111,w,44,K.win=='arch'?[13,13,3,3]:3,glass('#6f86a8','#ffd277'));if(K.win=='sq')rect(g,wx+2,-99,w,1.6,'#c8814a');if(K.win=='arch')rect(g,wx+2,-97,w,1.4,'#b5773f');if(p){g.save();g.beginPath();g.rect(wx+2,-111,w,44);g.clip();passenger(wx+16+p.dx,p);g.restore()}};
 if(front){if(K.win=='band')round(g,-L/2+74,-115,L-148,52,9,A(K.fr,l));
  for(let i=0;i<7;i++){const wx=-L/2+40+i*39;if(i==0||i==6){round(g,wx,-116,30,92,3,A(K.door,l));round(g,wx+4,-111,22,56,3,glass('#6f86a8','#ffd884'))}else wn(wx,29,pas[i])}
  round(g,L/2-28,-113,24,48,sm?[4,18,4,4]:4,glass('#6f86a8','#ffe0a0'));ell(g,L/2-14,-84,6,7,'#4a2a38');round(g,L/2-24,-77,19,11,[6,6,0,0],'#33466f');
  round(g,-15,-51,30,22,11,A(sh(K.low,-.12),l));g.fillStyle='#ffe2a4';g.font='700 18px Nunito,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(K.no,0,-39.5);ell(g,L/2-2,-42,5.4,7,'#fff1c4')}
 else{for(let i=0;i<6;i++)wn(-L/2+15+i*39,29,pas[7+i]);round(g,-L/2-1,-46,4,9,1.6,'#a8443c')}
 if(K.lights){for(let i=0;i<L/7;i++)leaf(g,-L/2+4+i*7,-60+Math.sin(i*.9)*2,4,3,GREEN.map(q=>A(q,l)));for(let i=0;i<L/28;i++){ell(g,-L/2+14+i*28,-57+Math.sin(i*3.6)*2,2,2,A('#c04a42',l))}}}
function bogies(L,at,turn,l){rect(g,-L/2+24,-20,L-48,14,A('#2f2c48',l));for(const q of at){ell(g,q,-10,12,12,A('#23223c',l));g.save();g.translate(q,-10);g.rotate(turn);for(let i=0;i<3;i++){g.rotate(Math.PI/3);rect(g,-9,-1,18,2,A('#7d7fa3',l))}g.restore()}}
function tram(o){if(away(o.x,1006,760))return;const{x,d}=o,K=TRAMS[o.k],y=1006,L=348,L2=252,X2=-(L/2+16+L2/2),l=.38;g.save();g.translate(x,y+(o.cv>5?Math.sin(T*8)*.35:0));g.scale(d,1);
 g.globalAlpha=.35;ell(g,0,1,L/2+8,8,'#1d1d42');if(K.trail)ell(g,X2,1,L2/2+8,8,'#1d1d42');g.globalAlpha=1;
 if(K.trail){line(g,[[X2+L2/2-4,-16],[-L/2+4,-16]],A('#2f2c48',l),4);o.s2||=sprite(284,190,142,170,()=>tramCar(K,L2,l,o.pas,0),.35);g.save();g.translate(X2,0);bogies(L2,[-90,-60,60,90],o.x/12*d,l);stamp(o.s2);g.restore()}
 bogies(L,[-118,-84,84,118],o.x/12*d,l);o.sp||=sprite(380,220,190,205,()=>tramCar(K,L,l,o.pas,1),.35);stamp(o.sp);
 if(o.door>.01)for(const q of[-134,100]){rect(g,q+3,-112,24,87,mix('#6f86a8','#f8dba0',glassLit()));shadeV(g,q+3,-112,24,87,0,.35);rect(g,q+3,-31,24,6,A('#7c5a48',l));const w=12*(1-o.door);for(const e of[q+3,q+27-w]){rect(g,e,-112,w,87,A(K.door,l));if(w>5)rect(g,e+2,-107,w-4,52,mix('#6f86a8','#f0cc88',glassLit()))}}
 if(K.lights)for(let i=0;i<25;i++){const u=i/24,q=-L/2+8+u*(L-16),v=-121+Math.abs(Math.sin(u*Math.PI*6))*6,a=.55+.45*Math.sin(T*1.7+i*2.3);g.globalAlpha=.5+.5*a;ell(g,q,v,2,2.3,MIXED[i%5]);if(i%3==0)glow(q,v,13,.6*a);g.globalAlpha=1}
 g.restore();
 if(pal.lamp>.1){glow(x+d*(L/2),y-42,96,.8);beams(x+d*L/2,y,d,39,260);pool(x,y+4,L*.62,24,.3);if(K.trail)pool(x+d*X2,y+4,L2*.62,22,.3)}}
/* ---------- cars: side elevations of 1960s models, nose to the right ---------- */
const CARS={
 sedan:{len:82,w:[-49,50],b:c=>{c.moveTo(-81,-13);c.bezierCurveTo(-85,-24,-84,-35,-78,-38);c.bezierCurveTo(-68,-41,-55,-41.5,-46,-41.5);c.bezierCurveTo(-39,-52,-32,-59.5,-19,-60.5);c.bezierCurveTo(-9,-61.5,0,-61,6,-60);c.bezierCurveTo(16,-58,24,-49,31,-41.5);c.bezierCurveTo(50,-40.5,70,-38,77,-33);c.bezierCurveTo(83,-28,83,-18,80,-12.5)},
  g:[c=>{c.moveTo(-40,-42.5);c.bezierCurveTo(-34,-51,-28,-56,-18,-56.8);c.lineTo(-9,-57);c.lineTo(-9,-42.5)},c=>{c.moveTo(-5,-42.5);c.lineTo(-5,-57);c.lineTo(5,-56.4);c.bezierCurveTo(13,-54.5,19,-48,24.5,-42.5)}],door:[-34,-7,25],roof:[-30,12,-60.5]},
 hatch:{len:63,w:[-40,40],b:c=>{c.moveTo(-61,-12.5);c.bezierCurveTo(-65,-25,-64,-37,-60,-42);c.bezierCurveTo(-57,-54,-52,-60,-41,-61);c.bezierCurveTo(-25,-62.5,-8,-62.5,2,-61);c.bezierCurveTo(12,-59,20,-49,26,-42);c.bezierCurveTo(42,-41,55,-38,59,-33);c.bezierCurveTo(64,-27,64,-18,61,-12)},
  g:[c=>{c.moveTo(-53,-43);c.bezierCurveTo(-51,-52,-47,-56.6,-40,-57);c.lineTo(-22,-58);c.lineTo(-22,-43)},c=>{c.moveTo(-18,-43);c.lineTo(-18,-58);c.lineTo(0,-57.4);c.bezierCurveTo(8,-55.6,15,-48,19.5,-43)}],door:[-20,20],roof:[-46,7,-61.5]},
 wagon:{len:82,w:[-49,50],b:c=>{c.moveTo(-81,-13);c.bezierCurveTo(-85,-26,-84,-38,-80,-42);c.bezierCurveTo(-77,-54,-73,-60,-62,-61);c.bezierCurveTo(-40,-62.5,-12,-62.5,6,-60.6);c.bezierCurveTo(16,-58.5,24,-49,31,-41.5);c.bezierCurveTo(50,-40.5,70,-38,77,-33);c.bezierCurveTo(83,-28,83,-18,80,-12.5)},
  g:[c=>{c.moveTo(-73,-42.5);c.bezierCurveTo(-71,-52,-68,-56.4,-61,-57);c.lineTo(-39,-57.8);c.lineTo(-39,-42.5)},c=>{c.moveTo(-35,-42.5);c.lineTo(-35,-57.8);c.lineTo(-9,-57.8);c.lineTo(-9,-42.5)},c=>{c.moveTo(-5,-42.5);c.lineTo(-5,-57.6);c.lineTo(5,-56.8);c.bezierCurveTo(13,-54.8,19,-48,24.5,-42.5)}],door:[-36,-7,25],roof:[-66,12,-61.5]},
 van:{len:78,w:[-45,47],two:1,b:c=>{c.moveTo(-75,-12.5);c.bezierCurveTo(-79,-36,-78,-66,-72,-76);c.bezierCurveTo(-68,-83,-60,-84,-48,-84.5);c.bezierCurveTo(-20,-85.5,20,-85.5,44,-84);c.bezierCurveTo(56,-83,62,-76,67,-62);c.bezierCurveTo(73,-48,77,-38,77.5,-28);c.bezierCurveTo(78,-20,78,-16,76,-12)},
  g:[c=>c.rect(-67,-73,24,20),c=>c.rect(-38,-73,24,20),c=>c.rect(-9,-73,24,20),c=>{c.moveTo(21,-53);c.lineTo(21,-73);c.lineTo(42,-73);c.lineTo(42,-53)},c=>{c.moveTo(46,-53);c.lineTo(46,-73);c.lineTo(54,-73);c.bezierCurveTo(59,-68,62,-60,64.5,-53)}],door:[18,44],roof:[-62,48,-84.6]}};
function wheel(x,r,turn,l){ell(g,x,-r,r,r,A('#2a2833',l));ell(g,x,-r,r*.7,r*.7,A('#4a4854',l));ell(g,x,-r,r*.58,r*.58,A('#c3c4ce',l));ell(g,x-r*.12,-r*1.12,r*.36,r*.34,A('#e6e6ea',l));for(let i=0;i<5;i++){const a=turn+i*TAU/5;ell(g,x+Math.cos(a)*r*.42,-r+Math.sin(a)*r*.42,1.1,1.1,A('#5b5966',l))}ell(g,x,-r,1.7,1.7,A('#7d7c88',l))}
/* headlights: a soft cone in the air and a blurred patch on the wet road, painted once and moved with the car */
const beamS=(()=>{const c=mkc(256,96),x=c.getContext('2d'),im=x.createImageData(256,96),d=im.data;for(let j=0;j<96;j++)for(let i=0;i<256;i++){const u=i/255,v=(j-47.5)/(7+37*u),o=(j*256+i)*4;d[o]=255;d[o+1]=213;d[o+2]=138;d[o+3]=255*Math.exp(-v*v*2.6)*Math.pow(1-u,1.5)*ss(0,.07,u)*ss(0,.12,1-Math.abs(j-47.5)/48)}x.putImageData(im,0,0);return c})();
function beams(X,y,d,h,len){g.save();g.translate(X,y-h);g.scale(d,1);g.globalCompositeOperation='lighter';g.globalAlpha=.27*pal.lamp;g.rotate(h/len*.8);g.drawImage(beamS,-4,-30,len,60);g.restore();pool(X+d*len*.36,y+3,len*.42,9,.2)}
const pool=(x,y,rx,ry,a)=>{g.globalCompositeOperation='lighter';g.globalAlpha=a*pal.lamp;g.drawImage(glowS,x-rx,y-ry,2*rx,2*ry);g.globalAlpha=1;g.globalCompositeOperation='source-over'};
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
 const mx=m.two?56:25;line(g,[[mx-1,by+1],[mx+1,by-4]],A('#b9bac4',.4),1.1);ell(g,mx+1.4,by-5,2.4,2.8,A('#d5d6de',.4));
 /* snow on the roof and bonnet, sometimes a load */
 const[a,b,y]=m.roof;g.beginPath();g.moveTo(a-3,y+2.4);g.quadraticCurveTo(a,y-4.6,a+12,y-4.4);g.lineTo(b-10,y-4.2);g.quadraticCurveTo(b+1,y-4,b+3,y+2.6);for(let i=0;i<5;i++){const u=(b-a)/5;g.quadraticCurveTo(b-u*(i+.5),y+(i%2?.4:3),b-u*(i+1),y+1)}g.closePath();g.fillStyle=A(SNOW,.26);g.fill();if(!m.two)ell(g,n*.62,-40,13,1.6,A(SNOW,.26));
 if(o.load=='tree'&&!m.two){const y0=y-6.5;for(let i=0;i<46;i++){const t=i/46,X=a-12+t*(b-a+30),h=8*(1-t)+2;line(g,[[X,y0+rr(-1,1)],[X-rr(4,10),y0+rr(-1,1)*h]],A(pick(GREEN),l),1.9)}rect(g,b+14,y0-1.4,8,2.8,A('#7a5a48',l));for(const X of[a+10,b-8])line(g,[[X,y0-7],[X,y+1]],A('#d9c49a',l),1.1)}
 else if(o.load=='gift'){for(const[X,w,h,q]of[[a+8,20,13,'#5a7a68'],[a+29,15,9,'#a5524a']]){round(g,X,y-2-h,w,h,1.4,A(q,l));rect(g,X+w/2-1.4,y-2-h,2.8,h,A('#e0bd72',l));ell(g,X+w/2-2.6,y-3-h,2.8,1.8,A('#e0bd72',l));ell(g,X+w/2+2.6,y-3-h,2.8,1.8,A('#e0bd72',l))}line(g,[[a+4,y-1.6],[a+48,y-1.6]],A('#5a5662',l),1.4)}}
function car(o){if(away(o.x,o.y,460))return;const{x,d,y}=o,m=CARS[o.t],n=m.len;g.save();g.translate(x,y);g.scale(d,1);g.globalAlpha=.4;ell(g,0,1,n+3,5.5,'#1d1d42');g.globalAlpha=1;o.sp||=sprite(200,120,100,112,()=>carBody(o));const j=o.cv>5?Math.sin(T*9+x*.05)*.35:0;g.translate(0,j);stamp(o.sp);g.translate(0,-j);for(const w of m.w)wheel(w,12.4,o.x*o.d/12.4,.3);
 if(o.br){g.globalAlpha=.9;round(g,-n+.4,-32,4,8.5,1.8,'#f0604c');g.globalAlpha=1}
 for(let i=0;i<3;i++){const z=(T*.7+i/3+x*.001)%1;g.globalAlpha=.2*(1-z);ell(g,-n-3-z*16,-10-z*7,2+z*6,2+z*5,A('#e6e4ee',.2))}g.globalAlpha=1;g.restore();
 if(pal.lamp>.1){const X=x+d*(n-2);glow(X,y-28,52,.62);beams(X,y,d,27,185)}}
/* a steam engine with a tender, nose to the right, and whatever it pulls; x: the middle of the engine, y: the rail.
   Every train is made up anew: two to five coaches in one of four colours, sometimes with a mail van or a dining car, or a slower goods train with a guard's van at the end */
const WHEELS=[-17,-6.4,4.2],LIVERY=[['#a8413c','#ecdcc0','#8a3436','#7c2f33'],['#4d7358','#eadfc2','#3c5c47','#36513f'],['#3f6486','#e6e0d2','#33506d','#2d465f'],['#8a5a3a','#ead2a4','#6d4630','#5c3a29']],
 LEN={coach:72,diner:72,mail:52,box:44,tank:46,logs:50,coal:42,firs:50,crates:50,guard:34};
function mkTrain(d){const goods=ur(0,1)<.45,t={d,goods,v:goods?50:64,cars:[],len:56},add=(k,o)=>{t.cars.push({k,c:0,n:Math.floor(ur(0,99)),...o});t.len+=LEN[k]+4};
 if(goods){const n=Math.floor(ur(4,8.99)),pool=['box','box','tank','logs','coal','firs','crates'];let k=up(pool);for(let i=0;i<n;i++){/* wagons of one kind like to stand together */if(ur(0,1)<.6)k=up(pool);add(k,{c:k=='box'?up(['#8f4a3c','#6f5a48','#5d6d5a','#8a6a44']):k=='tank'?up(['#565a68','#b9b2a4','#8f4a3c']):0})}add('guard')}
 else{const c=Math.floor(ur(0,4)),n=Math.floor(ur(2,5.99)),din=n>2&&ur(0,1)<.6?1+Math.floor(ur(0,n-1)):-1;if(ur(0,1)<.4)add('mail',{c});for(let i=0;i<n;i++)add(i==din?'diner':'coach',{c})}
 t.x=d>0?-60:1080;return t}
const iron=(x,r,c)=>{const IR=A('#23222f');ell(g,x,-r,r,r,IR);ell(g,x,-r,r*.76,r*.76,A(c));for(let i=0;i<4;i++){const a=i*Math.PI/4;line(g,[[x-Math.cos(a)*r*.8,-r-Math.sin(a)*r*.8],[x+Math.cos(a)*r*.8,-r+Math.sin(a)*r*.8]],IR,.8)}ell(g,x,-r,r*.26,r*.26,A('#e0b45e'))};
/* one carriage, x: its middle */
function wagon({k,c,n},x){const BR='#e0b45e',IR='#23222f',w=LEN[k],l=x-w/2,bog=q=>{round(g,x+q-9,-6,18,3.4,1,A('#3d3a48'));for(const z of[-5.4,5.4])iron(x+q+z,3.1,'#6d6a78')},cap=(y,a=.6)=>snowOn(g,l+a,y,l+w-a,y,2,A(SNOWS),A(SNOW));
 rect(g,l-3,-6,w+6,1.8,A(IR));
 if(k=='coach'||k=='diner'||k=='mail'){const[RED,CR,DOOR,LOW]=LIVERY[c];for(const q of k=='mail'?[-15,15]:[-23,23])bog(q);
  rect(g,l,-26,w,21,A(RED));if(k!='mail')rect(g,l,-24.6,w,11.4,A(k=='diner'?RED:CR));rect(g,l,-13.2,w,.9,A(BR));rect(g,l,-7,w,2,A(LOW));for(const q of[l+1,l+w-8]){rect(g,q,-25,7,19.4,A(DOOR));rect(g,q+1.4,-22.6,4.2,8,'#ffd27a')}
  if(k=='coach')for(let j=0;j<6;j++){const q=l+11+j*8.6;rect(g,q-.7,-23.4,7.4,9.2,A('#8a6a4a'));rect(g,q,-22.7,6,7.8,'#ffd68a');rect(g,q,-20.4,6,.6,A('#8a6a4a'));if((j*5+n)%4<2){ell(g,q+3,-17.6,1.5,1.7,'#6d4038');round(g,q+.9,-16.4,4.2,1.6,.8,'#6d4038')}}
  /* the dining car: wide windows, a red lamp on every table */
  else if(k=='diner'){rect(g,l,-25.2,w,.9,A(BR));for(let j=0;j<4;j++){const q=l+10.6+j*13;rect(g,q-.8,-23.8,12.4,9.8,A(BR));rect(g,q,-23,10.8,8.2,'#ffe09a');rect(g,q,-16,10.8,1.2,'#fff4dc');poly(g,[[q+4,-18.2],[q+4.7,-20.4],[q+6.1,-20.4],[q+6.8,-18.2]],'#c4503f');rect(g,q+5.1,-18.2,.6,2.2,'#8a5a3c');for(const[z,e]of[[2,0],[8.8,1]])if((n>>j*2+e)%3!=1||n%2==e){ell(g,q+z,-18.8,1.3,1.5,'#6d4038');round(g,q+z-1.7,-17.6,3.4,2,.8,'#6d4038')}}}
  else{for(const q of[-9,7]){rect(g,x+q-5,-24,11,16.6,A(DOOR));rect(g,x+q-5,-16,11,.7,A(LOW))}rect(g,x-12.4,-22.4,7,3.6,'#ffd27a');rect(g,x+4,-22.4,7,3.6,'#ffd27a')}
  poly(g,[[l-1.6,-26],[l+1.4,-29.6],[l+w-1.4,-29.6],[l+w+1.6,-26]],A('#5b5866'));rect(g,l+7,-31.4,w-14,2.2,A('#4a4756'));cap(-29.4);cap(-31.2,7)}
 else{for(const q of[-w/2+8,w/2-8])iron(x+q,3.4,'#6d6a78');if(w>=46)for(const q of[-w/2+15.4,w/2-15.4])iron(x+q,3.4,'#6d6a78');rect(g,l,-8.4,w,2.6,A('#3d3a48'));
  if(k=='box'){rect(g,l+1,-26,w-2,17.8,A(c));for(let q=l+3;q<l+w-2;q+=3.4)rect(g,q,-26,.6,17.8,A(sh(c,-.2)));rect(g,x-6.5,-25,13,16.6,A(sh(c,-.12)));line(g,[[x-6,-9],[x+6,-24.4]],A(sh(c,.16)),1);rect(g,x-7.4,-25.6,15,.9,A('#3d3a48'));poly(g,[[l-.4,-26],[l+3,-29],[l+w-3,-29],[l+w+.4,-26]],A('#5b5866'));cap(-28.8,1.4)}
  if(k=='tank'){round(g,l+2,-23,w-4,14,6.6,A(c));round(g,l+4,-21.4,w-8,2.6,1.3,A(sh(c,.22)));rect(g,l+3,-12.6,w-6,3,A(sh(c,-.22)));for(const q of[-12,11])rect(g,x+q,-23,1.4,14.6,A(sh(c,-.3)));round(g,x-4,-26.4,8,4.6,1.6,A(sh(c,-.12)));line(g,[[x+6,-23],[x+6,-8.6]],A('#3d3a48'),.7);line(g,[[x+8.6,-22.6],[x+8.6,-8.6]],A('#3d3a48'),.7);snowOn(g,l+7,-22.8,x-5,-22.8,1.8,A(SNOWS),A(SNOW));snowOn(g,x+10,-22.8,l+w-7,-22.8,1.8,A(SNOWS),A(SNOW));snowOn(g,x-3.4,-26.2,x+3.4,-26.2,1.4,A(SNOWS),A(SNOW))}
  if(k=='logs'){for(let r=0;r<3;r++)for(let i=0;i<2;i++){const y=-11.2-r*4.6,X=l+3+i*22.6+r*.8;round(g,X,y-2.3,21.6-r,4.6,2,A(['#8a6244','#7a5439','#96704e'][(r+i+n)%3]));rect(g,X+2,y-1,17-r,.6,A('#5f4130'));ell(g,X+20.6-r,y,1.8,2.2,A('#d9b585'));ell(g,X+20.6-r,y,.8,1,A('#a67c52'))}for(const q of[-21,-1,21])rect(g,x+q-.6,-24,1.3,16,A('#3d3a48'));snowOn(g,l+5,-22.6,l+w-6,-22.6,2,A(SNOWS),A(SNOW))}
  if(k=='coal'){for(let i=0;i<9;i++)ell(g,l+6+i*3.8,-20.6-Math.sin(i/8*Math.PI)*3,3.2,2.6,A(i%2?'#1f1e29':'#2b2a38'));poly(g,[[l+1,-21],[l+w-1,-21],[l+w-4,-8.4],[l+4,-8.4]],A('#5a5560'));for(const q of[-14,-5,4,13])rect(g,x+q,-21,1.2,12.6,A('#403c49'));rect(g,l,-21.8,w,1.4,A('#403c49'));snowOn(g,l+12,-24.4,l+w-14,-24.4,1.3,A(SNOWS),A(SNOW))}
  /* spruces for the squares down the valley, lying in a row */
  if(k=='firs'){for(let i=0;i<5;i++){const X=l+4+i*8.4,G=A(['#3f6350','#4d735b','#365645'][(i+n)%3]);line(g,[[X-1.6,-9.4],[X+3,-12]],A('#7a5439'),1.6);poly(g,[[X,-9],[X+1,-17.4],[X+13.6,-22.4],[X+7,-10.6]],G);for(let j=0;j<3;j++)line(g,[[X+2+j*2.8,-10.6-j*1.4],[X+4+j*2.8,-17-j*1.2]],A('#2c4a3c'),.7);snowOn(g,X+1.6,-17.6,X+11,-21.4,1.2,A(SNOWS),A(SNOW))}for(const q of[-w/2+2,w/2-2.4])rect(g,x+q-.6,-19,1.3,11,A('#3d3a48'));line(g,[[l+2,-15],[l+w-2,-15]],A('#d9c49a'),.6)}
  if(k=='crates'){let X=l+3;for(let i=0;X<l+w-10;i++){const u=[13,10,15][(i+n)%3],h=[11,14,9][(i*2+n)%3],q=['#b58a58','#a3764a','#c29c68'][(i+n)%3];rect(g,X,-8.4-h,u,h,A(q));for(const z of[0,h/2-.5,h-1.2])rect(g,X,-8.4-h+z,u,1.1,A(sh(q,-.24)));line(g,[[X+.6,-9],[X+u-.6,-7.8-h]],A(sh(q,-.18)),.8);snowOn(g,X+.5,-8.4-h,X+u-.5,-8.4-h,1.5,A(SNOWS),A(SNOW));X+=u+1.4}}
  /* the guard sits by a small stove at the end of the train */
  if(k=='guard'){rect(g,l+5,-24,w-10,15.8,A('#6d4a3c'));for(let q=l+7;q<l+w-6;q+=3.2)rect(g,q,-24,.5,15.8,A('#553728'));rect(g,x-8,-21,6.4,6.6,A('#e0c79a'));rect(g,x-7.2,-20.2,4.8,5,'#ffd27a');rect(g,x+3,-22,5.4,13.8,A('#553728'));rect(g,x+4,-20.4,3.4,4,'#ffd27a');ell(g,x-4.6,-17,1.2,1.4,'#6d4038');rect(g,l,-14,5,.9,A(IR));rect(g,l+.2,-14,.9,6,A(IR));rect(g,l+w-5,-14,5,.9,A(IR));rect(g,x-9.6,-31,2.2,5,A(IR));poly(g,[[l+1.6,-24],[l+5,-27.2],[l+w-5,-27.2],[l+w-1.6,-24]],A('#5b5866'));cap(-27,3);ell(g,l+2.6,-16,1.5,1.7,'#ff6a4c')}}
 rect(g,l+w,k=='coach'||k=='diner'||k=='mail'?-23:-7.6,4,k=='coach'||k=='diner'||k=='mail'?15:1.4,A(IR))}
function paintTrain(){const K='#363a49',RED='#a8413c',BR='#e0b45e',IR='#23222f';
 {let x=-56;for(const o of train.cars){const w=LEN[o.k];wagon(o,x-2-w/2);x-=w+4}}
 /* tender */
 rect(g,-54,-6.4,29,2,A(IR));for(const q of[-48,-39.6,-31.2])iron(q,3.4,RED);poly(g,[[-54,-6],[-54,-19],[-51,-21],[-27,-21],[-27,-6]],A(K));rect(g,-52,-17.6,23,.8,A(BR));rect(g,-52,-9,23,.8,A(BR));for(let i=0;i<9;i++)ell(g,-50+i*2.6,-21.4-Math.sin(i/8*Math.PI)*2.6,2.4,1.9,A('#1f1e29'));snowOn(g,-49,-23,-31,-23,1.4,A(SNOWS),A(SNOW));
 /* engine: frame, wheels, cab, boiler with bands, domes, chimney, smokebox and buffers */
 rect(g,-27,-8,59,2.6,A(RED));for(const q of WHEELS)iron(q,5.2,RED);iron(16,3,RED);iron(24.4,3,RED);round(g,16.4,-9.6,9,4.6,1,A(K));rect(g,16.4,-7.8,9,.7,A(BR));
 rect(g,-27,-27,14.6,19.4,A(K));rect(g,-24.4,-24.4,4.4,7,'#ffc868');rect(g,-18.8,-24.4,4.4,7,'#ffc868');rect(g,-26,-14.6,12,.8,A(BR));poly(g,[[-29.6,-27],[-27.4,-30],[-13,-30],[-10.4,-27]],A('#4a4756'));snowOn(g,-28,-29.6,-12,-29.6,2,A(SNOWS),A(SNOW));
 round(g,-13,-21.6,37,12.6,3,A(K));rect(g,-13,-20.2,36,2,A('#5a6072'));for(const q of[-6,3,12])rect(g,q,-21.6,1,12.6,A(BR));rect(g,-12,-9.6,38,1.2,A('#4a4756'));line(g,[[-12,-17],[22,-17]],A('#8d8a94'),.6);
 round(g,-3.6,-25.6,5.6,5,2.4,A(BR));round(g,6.4,-24.6,4.6,4,2,A('#4a4756'));rect(g,20.6,-22.2,7,13.8,A('#292a36'));ell(g,27.6,-15.3,1.5,6.4,A('#4a4756'));
 poly(g,[[19.6,-22],[20.2,-31],[25.2,-31],[25.8,-22]],A('#292a36'));rect(g,18.8,-32.6,7.8,2.2,A('#4a4756'));snowOn(g,-2,-21.6,18,-21.6,1.2,A(SNOWS),A(SNOW));
 rect(g,30,-9.4,2.4,5,A(RED));rect(g,32.4,-8.4,2.6,1.6,A(IR));poly(g,[[27,-4.4],[34,-1],[27,-1]],A(IR));ell(g,29.4,-20.6,2,2,'#fff0b8');ell(g,30.6,-11.2,1.3,1.3,'#fff0b8')}
function drawTrain(){if(!train)return;const y=VY-7;g.save();beforeArch();g.clip();
 /* steam stays where it left the chimney and thins out */
 for(let j=0;j<11;j++){const z=(T*.42+j/11)%1,a=z*2.6,r=3.4+z*13;g.globalAlpha=Math.min(1,z*9)*(1-z)*(.55+.25*(1-cl(pal.star)));g.drawImage(flakeS,train.x+train.d*(23-52*a)+wind*3*a+Math.sin(j*2.1)*z*4-r,y-35-15*z-r,2*r,2*r)}g.globalAlpha=1;
 train.sp||=sprite(train.len+54,60,train.len+10,50,paintTrain,.6);g.translate(train.x,y);g.scale(train.d,1);stamp(train.sp);
 /* the rod turns with the driving wheels */
 {const p=train.x*train.d/5.2,X=Math.cos(p)*2.7,Y=-5.2+Math.sin(p)*2.7;line(g,[[WHEELS[0]+X,Y],[WHEELS[2]+X,Y]],A('#c9c6cc'),1.3);line(g,[[WHEELS[2]+X,Y],[17.6,-7.4]],A('#a9a6b0'),1);for(const q of WHEELS)ell(g,q+X,Y,.9,.9,A('#5a5866'))}
 g.restore();{const{x,rx,ry,sp,fl}=TUN,f=g.createLinearGradient(x-rx,0,x+rx,0);f.addColorStop(0,'rgba(28,22,42,0)');f.addColorStop(.8,'rgba(28,22,42,.85)');g.save();g.beginPath();g.ellipse(x,sp,rx,ry,0,Math.PI,0);g.lineTo(x+rx,fl+3);g.lineTo(x-rx,fl+3);g.closePath();g.clip();rect(g,x-rx,sp-ry,2*rx,ry+30,f);g.restore()}if(train.x+train.d*36<TUN.x-4)glow(train.x+train.d*36,y-13,46,.8)}
/* a black cat with a white bib and socks; it walks, sits and looks round, or curls up and sleeps */
function drawCat(){const x=cat.x,z=.76;g.save();g.translate(x,377);g.scale(cat.d*z,z);const c=A('#3b3048'),hi=A('#544660'),wh=A('#efe6e2'),in_=A('#a87880'),br=Math.sin(T*1.5)*.5;
 const curve=(p,col,w)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=6)g.bezierCurveTo(...p.slice(i,i+6));g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke()},shape=(p,col)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=6)g.bezierCurveTo(...p.slice(i,i+6));g.closePath();g.fillStyle=col;g.fill()};
 /* head seen three quarters on, looking the way the cat faces */
 const head=(X,Y,turn,shut)=>{g.save();g.translate(X,Y);g.rotate(turn);const tw=Math.sin(T*.9+2)>.985?1.4:0;
  shape([-6.4,-1.5, -6.6,-6,-6.4,-9,-5.6,-10.6, -4,-9.6,-2.6,-7.6,-1.4,-6],c);shape([1,-6, 2.6,-7.8,4.4+tw,-9.8,6+tw,-10.4, 6.8,-8,6.8,-5,6.4,-1.5],c);shape([-5.2,-4.6, -5.4,-6.6,-5.3,-7.8,-5,-8.6, -4,-7.8,-3.4,-6.8,-2.8,-5.8],in_);shape([3,-5.6, 3.8,-6.8,4.8+tw,-8,5.5+tw,-8.4, 5.9,-7,5.8,-5.6,5.5,-4.4],in_);
  ell(g,0,-1,7,5.9,c);ell(g,2,1.7,3.4,2.5,wh);poly(g,[[1.4,.1],[3.4,.1],[2.4,1.3]],in_);
  if(shut)for(const q of[-1.6,4.6])line(g,[[q-1.1,-1.6],[q,-1.1],[q+1.1,-1.6]],hi,.8);else for(const q of[-1.6,4.6]){ell(g,q,-1.8,1.35,1.5,'#ffd884');ell(g,q+.3,-1.8,.45,1.2,'#2b2033')}
  g.globalAlpha=.5;for(const d of[-1,1])for(const e of[0,1.6])line(g,[[2.4+d*3,1.6+e*.5],[2.4+d*8.4,.8+e]],wh,.35);g.globalAlpha=1;g.restore()};
 if(cat.sit<=0){const f=T*6.4,leg=(X,p,col)=>{const a=Math.sin(f+p),u=Math.max(0,Math.cos(f+p));g.beginPath();g.moveTo(X,-10);g.quadraticCurveTo(X+a*1.6+1.2,-5.4,X+a*4.4,-u*2.2);g.strokeStyle=col;g.lineWidth=3.2;g.lineCap='round';g.stroke();ell(g,X+a*4.4+.7,-u*2.2-.2,2,1.35,wh)},sw=Math.sin(T*2.2)*2.5,bob=Math.sin(f*2)*.35;
  leg(-10.5,Math.PI,hi);leg(9,0,hi);g.translate(0,bob);curve([-13,-14, -20,-15,-22,-21,-20+sw*.4,-27, -19+sw*.7,-30.5,-22.5+sw,-32,-24+sw,-30],c,2.9);
  shape([-15,-12, -15.5,-18,-9,-18.6,-2,-17.4, 4,-16.6,9,-18.6,13,-18.6, 17,-17,15.6,-10,11.5,-8.2, 4,-6.4,-4,-7.6,-9,-7, -13,-6.6,-15,-9,-15,-12],c);curve([-9,-17, -4,-16.4,2,-15.6,7,-17],hi,1);
  shape([13,-15, 17,-13,15,-9,11.4,-8.4, 11,-11,12,-13,13,-15],wh);g.translate(0,-bob);leg(-7,0,c);leg(12,Math.PI,c);head(17.5,-19.5+bob,.06,false)}
 else if(cat.nap){/* asleep: a loaf with the tail wrapped round the paws */
  shape([-14,0, -16,-7,-10,-12.4-br,-2,-12-br, 6,-11.8-br,13,-9,13,0],c);curve([-9,-10.6-br, -4,-12-br,2,-11.6-br,5,-10.4-br],hi,1);head(9,-6.4-br*.4,.2,true);curve([-13,-2.2, -8,1.4,2,1.2,10,-.8],c,3.4);curve([-10,-2, -5,.2,1,.4,6,-.6],hi,.8)}
 else{const look=Math.sin(T*.31)>.35?-.12:.05,fl=Math.sin(T*1.7)*2.4,blink=(T*.23)%1<.03;
  curve([-8,-1.6, -15,1.6,-20,-1,-19,-6, -18.6,-8.6,-20.5+fl*.4,-10,-22+fl,-9],c,3);
  shape([-9.5,0, -12.5,-7,-9,-15,-3,-19.5-br, 0,-22-br,6,-22-br,7.6,-18.5-br, 9.4,-13,8,-6,9.4,0],c);curve([-8.4,-4, -9,-9,-6.4,-13,-3.4,-16],hi,1);
  shape([1.4,-17-br, 4,-15,7.4,-16,7.8,-18-br, 9.2,-13,7.6,-8.4,5,-7, 2.6,-9,1,-13,1.4,-17-br],wh);line(g,[[4,-7],[4.6,-1]],hi,.8);for(const q of[2.6,7.4])ell(g,q,-.7,2.6,1.5,wh);
  head(3.4,-23.4-br,look,blink)}
 g.restore()}

/* ---------- rare guests ----------
   When they come is worked out from the real clock, so all friends see the same fox and the same falling star in the same minute.
   [a visit in every so many minutes, how long it lasts in seconds, salt]. ?guest=fox,meteor,aurora in the address calls them at once, again and again */
const GUESTS={fox:[18,92,3],sweeper:[10,170,11],meteor:[3,1.3,7],aurora:[25,170,5]},CALLED=(/[?&]guest=([a-z,]+)/.exec(location.search)||[])[1]?.split(',')||[],here={},done={};
function visit(n,dt,ok){const[m,dur,salt]=GUESTS[n],now=Date.now()/1000;let s=here[n];
 if(!s){if(CALLED.includes(n)){if(T<(done[n]??3))return null;s=here[n]={t:0,k:T|0,age:0}}
  else{const k=Math.floor(now/m/60),r=Math.sin(k*127.1+salt*311.7)*43758.5453,at=(k+(r-Math.floor(r))*(1-dur/m/60))*m*60,late=now-at;if(!ok||done[n]==k||late<0||late>(T<12||n=='aurora'?dur-2:3))return null;done[n]=k;s=here[n]={t:late,k,age:0}}}
 s.t+=dt;s.age+=dt;if(s.t>dur){here[n]=null;if(CALLED.includes(n))done[n]=T+5;return null}return s}
/* a picture that only adds light, laid along the current transform */
const shineOn=(im,x,y,w,h,a)=>{g.globalCompositeOperation='lighter';g.globalAlpha=a;g.drawImage(im,x,y,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over'};
const trailS=(()=>{const c=mkc(256,32),x=c.getContext('2d'),im=x.createImageData(256,32),d=im.data;for(let j=0;j<32;j++)for(let i=0;i<256;i++){const u=i/255,v=(j-15.5)/(1.2+u*u*5),o=(j*256+i)*4,e=Math.exp(-v*v)*Math.pow(u,2.2)*ss(1,.965,u)+Math.exp(-((i-244)**2+(j-15.5)**2)/22);d[o]=255;d[o+1]=246;d[o+2]=224;d[o+3]=255*cl(e)}x.putImageData(im,0,0);return c})();
/* fx, fy: from the painted sky to the screen */
function meteor(dt,fx,fy){const s=visit('meteor',dt,pal.star>.7);if(!s)return;const r=v=>{const q=Math.sin(s.k*v)*9871.3;return q-Math.floor(q)},d=r(3.7)<.5?-1:1,z=s.t/1.3,L=150+r(5.1)*90,x=fx(W*(.2+r(1.3)*.6)),y=fy(26+r(2.9)*70),way=z*(300+r(4.3)*120);
 g.save();g.translate(x,y);g.scale(d,1);g.rotate(.3+r(6.7)*.22);const l=L*Math.min(1,z*2.4);shineOn(trailS,way-l,-4.5,l,9,cl(Math.min(z*7,(1-z)*2.6))*cl(pal.star));g.restore()}
/* The fox: looks over the ridge, jumps up, trots, sits, hears something under the snow and dives for it, sleeps a little and leaps down the other side of the roof. y: the upper edge of the snow on the ridge, where the paws stand; below it the roof hides her */
const FOX={y:372,x0:594,x1:688};
function fox(dt){const s=visit('fox',dt,pal.star>.2&&gale<.3);if(!s)return;const t=s.t,d=s.k%2?1:-1,a=d>0?FOX.x0:FOX.x1,mid=(FOX.x0+FOX.x1)/2,u=(p,q)=>cl((t-p)/(q-p)),mix2=(p,q,z)=>p+(q-p)*z;
 /* low: how far below the ridge she is */
 const jump=u(6.4,7.5),leap=u(89.7,90.8),low=t<6.4?31-12*ss(0,1.4,t):t<7.5?19*(1-jump)-Math.sin(jump*Math.PI)*15:140*leap*leap-72*leap,X1=mid-d*14,X2=mid+d*14,X3=mid+d*34;let x=a,pose='stand',k=0,hop=0,look=Math.sin(t*1.3)>.2?1:-1;
 if(t>=6.4&&t<7.5){pose='dive';k=.12+.31*jump}else if(t<8)look=t<3.4?1:-1;else if(t<11.4){x=mix2(a,X1,u(8,11.4));pose='walk'}else if(t<27){x=X1;pose='sit'}else if(t<29.4){x=X1;pose='crouch';k=ss(27,28.4,t)}else if(t<30.2){const z=u(29.4,30.2);x=mix2(X1,X2,z);hop=Math.sin(z*Math.PI)*20;pose='dive';k=z}else if(t<34.4){x=X2;pose='dig';k=t-30.2}else if(t<36){x=X2;pose='shake';k=t-34.4}else if(t<44){x=X2;pose='sit'}else if(t<80){x=X2;pose='nap';k=ss(44,45.5,t)}else if(t<83){x=X2;pose='stretch';k=Math.sin(u(80,83)*Math.PI)}else if(t<86.4){x=mix2(X2,X3,u(83,85));pose=t<85?'walk':'stand'}else if(t<88.6)x=X3;else if(t<89.7){x=X3;pose='crouch';k=ss(88.6,89.4,t)}else{if(leap==1)return;x=X3+d*14*leap;pose='dive';k=.12+1.05*leap}
 g.save();g.beginPath();g.rect(FOX.x0-60,FOX.y-70,FOX.x1-FOX.x0+120,71);g.clip();g.translate(x,FOX.y+low-hop);const z=.82;g.scale(d*z,z);
 const c=A('#c9713b',.09),hi=A('#de8f57',.09),dk=A('#a5562f',.09),wh=A('#f6eadb',.09),sock=A('#4c3638',.14),br=Math.sin(T*1.7)*.4;
 const shape=(p,col)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=6)g.bezierCurveTo(...p.slice(i,i+6));g.closePath();g.fillStyle=col;g.fill()};
 const head=(X,Y,turn,o={})=>{g.save();g.translate(X,Y);g.scale(o.back?-1:1,1);g.rotate(turn);const tw=Math.sin(T*.8+1)>.97?1.2:0;poly(g,[[-5.6,-3.6],[-5.2-tw,-13.4],[-.6,-6.4]],dk);poly(g,[[-5.1,-9],[-5.2-tw,-13.4],[-3,-10]],sock);
  shape([-6.6,-1, -7.2,-6,-2.6,-8,1.2,-7.2, 5,-6.4,7.4,-2.8,12.6,-.6, 13.8,.4,13,1.8,11.4,2, 7,3.6,2,5.4,-1.6,5, -5.4,4.6,-6.4,2,-6.6,-1],c);poly(g,[[-1.8,-5.8],[1.4+tw,-14.2],[4.8,-5]],c);poly(g,[[1.4+tw,-14.2],[.1,-10.6],[3,-10]],sock);poly(g,[[.2,-6.4],[1.6+tw,-11],[3.4,-5.8]],A('#e9b79a',.2));
  shape([-4,4, -1,1.4,4,.5,11.8,1.2, 11.4,2.4,7.6,3.4,3.4,4.8, 0,5.6,-3,5.4,-4,4],wh);ell(g,12.8,.1,1.35,1.15,sock);if(o.shut)line(g,[[2.8,-2],[4.2,-1.4],[5.6,-2]],sock,.9);else{ell(g,4.2,-2.5,1.05,1.25,'#2a1c1e');ell(g,4.6,-2.9,.35,.4,'#fff4dc')}g.restore()};
 const tail=(p,q)=>{shape(p,c);shape(q,wh)},leg=(X,Y,a,lift,col)=>{const fx=X+a,fy=-lift;g.lineCap='round';g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+a*.3+1,Y*.5,fx,fy-1);g.strokeStyle=col;g.lineWidth=3;g.stroke();line(g,[[X+a*.62+.4,-5.4-lift*.6],[fx,fy-1]],sock,2.7);ell(g,fx+.8,fy-.8,1.9,1.1,sock)};
 const body=(sw)=>{tail([-13,-18, -20,-23,-30,-18+sw,-40,-8+sw, -36,-4+sw,-28,-5+sw,-22,-8, -17,-10,-13,-12,-13,-18],[-40,-8+sw, -36,-12.4+sw,-33,-13+sw,-31.6,-13+sw, -32.6,-9+sw,-32,-7+sw,-30.6,-5+sw, -34,-4+sw,-37,-4.6+sw,-40,-8+sw]);shape([-15,-13, -16,-20,-9,-20.6,-2,-19.4, 4,-18.6,8,-21,13,-22, 18,-20,17,-11,12,-9.4, 4,-7.6,-4,-9.4,-9,-8.6, -14,-8,-15,-10,-15,-13],c);shape([13,-20, 19,-17,16.6,-9,11.4,-9, 9,-10.6,11.6,-14,13,-20],wh);line(g,[[-9,-18.6],[1,-17.6],[8,-19]],hi,1.2)};
 if(pose=='walk'||pose=='stand'||pose=='stretch'){const f=T*8.4,m=pose=='walk'?1:0,L=(X,p,col)=>leg(X,-11,Math.sin(f+p)*5*m,Math.max(0,Math.cos(f+p))*2.6*m,col);if(pose=='stretch')g.transform(1,0,0,1,0,0);L(-10,Math.PI,dk);L(11,0,dk);g.save();if(pose=='stretch')g.rotate(k*.2);g.translate(0,Math.sin(f*2)*.4*m);body(Math.sin(T*2.3)*1.6);head(18,-25+k*(pose=='stretch'?5:0),pose=='stretch'?-k*.35:.04,{back:look<0&&!m,shut:pose=='stretch'&&k>.5});g.restore();L(-7,0,c);L(13.6,Math.PI,c)}
 else if(pose=='sit'){const sw=Math.sin(T*1.5)*1.2,lk=Math.sin(t*.55)>.1;shape([-11,0, -15,-8,-9,-18,-1,-24-br, 4,-27,9,-25,9.6,-20, 11,-12,9.6,-6,10,0],c);shape([5,-23, 11,-20,11,-10,8,-5, 5,-9,3,-16,5,-23],wh);line(g,[[5.4,-13],[6.6,-2]],dk,3.2);line(g,[[9,-13],[9.4,-2]],c,3.2);line(g,[[6.2,-5],[6.6,-1.2]],sock,2.8);line(g,[[9.3,-5],[9.6,-1.2]],sock,2.8);ell(g,-4.4,-6.4,7.2,6.4,hi);tail([-9,-3, -20,-9+sw,-17,1,-6,1, 0,1.4,5,1,9,-1, 7,-5,-2,-5.6,-9,-3],[9,-1, 5,1.2,2,1.3,-.6,1.2, .4,-1,.6,-3,-.4,-4.6, 3,-4.4,7,-3.4,9,-1]);head(6,-30-br,lk?.02:-.12,{back:!lk&&Math.sin(t*.55)<-.35,shut:(T*.21)%1<.03})}
 else if(pose=='nap'){const w=k;shape([-15,0, -18,-9*w-2,-9,-14-br*1.6,-1,-14-br*1.6, 8,-14-br*1.6,16,-9,14.6,0],c);ell(g,-5,-7,7,5.4,hi);head(8.4,-6.6-br*.6,.42,{shut:true});tail([-14,-4, -13,2.4,2,2.4,13,.6, 19,-.6,20,-4,16,-5, 8,-4.4,-4,-1,-14,-4],[13,.6, 19,-.6,20,-4,16,-5, 13,-5,11,-4,9.6,-3.4, 11,-2,12,-1,13,.6])}
 else if(pose=='crouch'){const w=Math.sin(T*9)*.5*k;g.translate(0,k*3);leg(-10,-9,-2,0,dk);leg(11,-9,2,0,dk);g.save();g.rotate(-k*.05);body(-3*k+Math.sin(T*6)*1.4);head(18+w,-23-k*2,.34*k);g.restore();leg(-7,-9,-3,0,c);leg(13.6,-9,3,0,c)}
 else if(pose=='dive'){g.rotate(-.75+k*1.75);leg(-10,-11,-6,2,dk);leg(11,-11,5,6,dk);body(5);head(18,-24,.2);leg(-7,-11,-7,2,c);leg(13.6,-11,6,7,c)}
 else if(pose=='dig'){/* head in the snow, tail in the air */const w=Math.sin(T*13)*3;leg(-10,-13,0,0,dk);g.save();g.translate(0,1);g.rotate(.52);body(-9+w);head(17,-19,.7,{shut:true});g.restore();leg(-7,-13,1,0,c);for(let j=0;j<9;j++){const z=(k*1.7+j*.37)%1;g.globalAlpha=(1-z)*.9;ell(g,17+(j%3-1)*7*z+j%2*3,-2-Math.sin(z*Math.PI)*(9+j%4*3),1.7,1.4,wh)}g.globalAlpha=1;ell(g,18,0,10,3.4,wh)}
 else if(pose=='shake'){const w=Math.sin(t*34)*(1.6-k);leg(-10,-11,0,0,dk);leg(11,-11,0,0,dk);g.save();g.transform(1,0,w*.06,1,0,0);body(w*3);head(18,-25,w*.16,{shut:true});g.restore();leg(-7,-11,0,0,c);leg(13.6,-11,0,0,c);for(let j=0;j<8;j++){const z=cl(k/1.5);g.globalAlpha=1-z;ell(g,12+Math.cos(j*2.4)*(6+22*z),-24+Math.sin(j*2.4)*(5+14*z)+z*z*12,1.3,1.2,wh)}g.globalAlpha=1}
 g.restore();}
/* northern lights, only in the deep of the night: three curtains of rays painted small and laid soft over the sky */
const rayS=(()=>{const c=mkc(4,96),x=c.getContext('2d'),f=x.createLinearGradient(0,0,0,96);f.addColorStop(0,'rgba(150,90,200,0)');f.addColorStop(.3,'rgba(150,96,214,.26)');f.addColorStop(.58,'rgba(74,190,190,.5)');f.addColorStop(.86,'rgba(110,255,170,.95)');f.addColorStop(.95,'rgba(170,255,190,.8)');f.addColorStop(1,'rgba(120,255,170,0)');x.fillStyle=f;x.fillRect(0,0,4,96);return c})();
let veil=null;
function aurora(dt,fy){const s=visit('aurora',dt,pal.star>1.05);if(!s){if(veil){drop(veil);veil=null}return}if(!veil||fr%2==0){veil||=mkc(320,110);const c=veil.getContext('2d'),t=s.t;c.clearRect(0,0,320,110);c.globalCompositeOperation='lighter';
  for(let q=0;q<3;q++)for(let i=0;i<160;i++){const u=i/159,x=i*2,a=u*6.3,fold=Math.sin(a*1.3+t*.05+q*2.1)*11+Math.sin(a*2.9-t*.083+q)*5+Math.sin(a*6.1+t*.13+q*3)*1.8,band=.5+.5*Math.sin(a*(.8+q*.23)-t*.042+q*2.4),ray=.74+.16*Math.sin(a*7.3+t*.23+q*5+Math.sin(a*2.7+t*.11)*2.6)+.1*Math.sin(a*15.7-t*.19+Math.sin(a*4.1)*3),e=band*band*ray*(.62-q*.13)*Math.sin(Math.PI*cl(u*.94+.03))**.5;if(e<.02)continue;const hh=44+30*band+8*Math.sin(a*9-t*.21);c.globalAlpha=e;c.drawImage(rayS,x,82-q*13+fold-hh,2,hh)}}
 g.imageSmoothingQuality='high';const y=fy(-26);shineOn(veil,-M,y,W+2*M,fy(352)-y,.95*Math.min(s.age/14,1)*ss(170,146,s.t)*cl(pal.star)*(1-.6*squall));g.imageSmoothingQuality='low'}
const flakes=[...Array(1500)].map((_,i)=>({x:Math.random()*W,y:Math.random()*H,z:i%10<6?0:i%10<9?1:2,p:Math.random()*TAU,r:Math.random()}));
const stars=[...Array(170)].map(()=>[ur(0,W),ur(0,330),ur(.5,1.7),ur(0,TAU)]);
const clouds=[...Array(9)].map((_,i)=>({i:i%3,x:(i+ur(0,.8))/9*(W+700)-350,y:i%2?ur(150,262):ur(50,150),s:i%2?ur(.6,.95):ur(1,1.6),v:i%2?ur(5,8):ur(9,14),p:ur(0,TAU)}));
const snowfall=(z,dt)=>{const base=+set.snow;if(!base)return;const Z=(H+TOP+BOT)/H,n=Math.min(2.6,base*.8+squall*2),sz=[2.5,4.4,10][z],v=[36,68,130][z]*(1+squall*.45),al=[.75,.9,.5][z];for(let i=0;i<flakes.length;i++){const f=flakes[i];if(f.z!=z)continue;const a=cl(n*10-i%26);f.y+=dt*v*(.8+f.r*.5)/Z;f.x+=dt*(wind*(14+z*16)*(1+squall*1.6)+Math.sin(T*.9+f.p)*10);if(f.y>H+10){f.y=-10;f.x=Math.random()*W}f.x=(f.x+W+40)%(W+40);let x=f.x-20;if(x<CX-HALF-12)x+=W+40;if(a<=0||Math.abs(x-CX)>HALF+12)continue;g.globalAlpha=al*a;const r=sz*(.6+f.r*.8);g.drawImage(flakeS,x-r,f.y*Z-TOP-r,2*r,2*r)}g.globalAlpha=1};
const haze=a=>{if(squall<.02)return;g.globalAlpha=a*squall;rect(g,CX-HALF,-TOP,2*HALF,H+TOP+BOT,mix(pal.fog,'#ffffff',.4));g.globalAlpha=1};

/* soft light around windows and lamps. It is blurred once in the layer's own place and then moves with the layer, pixel for pixel: a glow put together on a screen grid shimmered in stripes while the camera rose */
const h1=mkc(NX,270),h1c=h1.getContext('2d'),h2=mkc(NX/5,54),h2c=h2.getContext('2d');h1c.imageSmoothingQuality=h2c.imageSmoothingQuality='high';
/* the shop windows on the wet road: upside down, soft, drawn out towards us and fading */
const wet=mkc(NX/3,7),wetc=wet.getContext('2d');wetc.imageSmoothingQuality='high';
function mirrorShops(){wetc.setTransform(1,0,0,-1,0,7);wetc.globalCompositeOperation='source-over';wetc.clearRect(0,0,NX/3,7);wetc.drawImage(h1,0,770/4,NX,30,0,0,NX/3,7);wetc.setTransform(1,0,0,1,0,0);wetc.globalCompositeOperation='destination-in';const f=wetc.createLinearGradient(0,0,0,7);f.addColorStop(0,'rgba(0,0,0,.35)');f.addColorStop(.3,'#000');f.addColorStop(1,'rgba(0,0,0,0)');wetc.fillStyle=f;wetc.fillRect(0,0,NX/3,7)}
function halo(l){const n=l.n;l.stale=false;l.halo||=mkc(n,270);const c=l.halo.getContext('2d');h1c.clearRect(0,0,NX,270);h1c.drawImage(l.lit,0,0,n,270);for(const{own:o}of l.wins)if(o)h1c.drawImage(o.cn,(o.x+M)/4,o.y/4,o.w/4,o.h/4);if(l==front)mirrorShops();h2c.clearRect(0,0,h2.width,54);h2c.drawImage(h1,0,0,n,270,0,0,n/5,54);c.clearRect(0,0,n,270);c.imageSmoothingQuality='high';c.globalCompositeOperation='source-over';c.globalAlpha=1;c.drawImage(h2,0,0,n/5,54,0,0,n,270);c.globalCompositeOperation='lighter';c.globalAlpha=.21;c.drawImage(h1,0,0);
 /* only the rows that can ever glow are drawn */
 if(!l.glow){const d=c.getImageData(0,0,n,270).data;let a=270,b=0;for(let y=0;y<270;y++)for(let x=0;x<n;x++)if(d[(y*n+x)*4+3]>1){a=Math.min(a,y);b=y+1;break}for(const w of l.wins){a=Math.min(a,w.y/4-14);b=Math.max(b,(w.y+w.h)/4+14)}l.glow=[Math.max(0,Math.floor(a)),Math.min(270,Math.ceil(b))]}}
const shine=l=>{if(!l.halo||l.stale&&fr%4==0&&LY[(fr>>2)%LY.length]==l||l.stale&&l==front&&fr%6==3)halo(l);g.globalCompositeOperation='lighter';g.globalAlpha=.24*pal.lamp;const t=tf(l.par),[a,b]=l.glow;if(b>a)g.drawImage(l.halo,0,a,l.n,b-a,t.x-M*t.a,t.y+a*4*t.a,l.w*t.a,(b-a)*4*t.a);g.globalAlpha=1;g.globalCompositeOperation='source-over'};
let fr=0,hov=-1,bulbL=0;
/* rows of a layer that are empty, hidden behind nearer layers or below the screen are skipped; a raised camera uncovers more */
/* and so is everything outside box, the part of the layer that has any paint on it; a picture of lights also ends where its glow ends */
const put=(l,im)=>{const t=tf(l.par),[X0,X1,Y0,Y1]=l.box,[c,d]=im==l.lit&&l.glow||[0,270],e=DEEP?H:(l.y1??H)+cy*RISE*(1.25-slide(l.par)),a=Math.floor(Math.max(DEEP?0:l.y0??0,Y0,c*4-8,0)*S),b=Math.min(im.height,Math.ceil(Math.min((H+BOT-t.y)/t.a+2,e,Y1,d*4+8)*S)),p=Math.max(0,Math.floor((Math.max(X0,(CX-HALF-t.x)/t.a-3)+MX())*S)),q=Math.min(im.width,Math.ceil((Math.min(X1,(CX+HALF-t.x)/t.a+3)+MX())*S));if(b>a&&q>p)g.drawImage(im,p,a,q-p,b-a,t.x+(p/S-MX())*t.a,t.y+a/S*t.a,(q-p)/S*t.a,(b-a)/S*t.a)};
function paintBox(l){let x0=l.n,x1=0,y0=270,y1=0;for(let y=0;y<270;y++)for(let x=0;x<l.n;x++)if(l.al[y*l.n+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y}l.box=[x0*4-M-12,x1*4-M+16,y0*4-12,y1*4+16]}
function hidden(){LY.forEach(paintBox);const cov=new Uint8Array(137700);for(let i=LY.length-1;i>=0;i--){const l=LY[i],al=l.n==510?l.al:l.al.filter((_,i)=>i%l.n<510);let a=270,b=-1;for(let y=0;y<270;y++)for(let x=0;x<510;x++){const n=y*510+x;if(al[n]<2)continue;let c=1;for(let d=-6;d<7&&c;d++){const X=x+d;if(X>=0&&X<510)c=cov[n+d]}if(!c){a=Math.min(a,y);b=y;break}}l.y0=Math.max(0,a*4-8);l.y1=Math.min(H,b*4+12);for(let n=0;n<cov.length;n++)if(al[n]>253)cov[n]=1}}
let winAt=1;
/* A window in which something moves has a small canvas of its own over the big picture with the lights, so that picture stays as it is:
   changing one window in it would make the browser hand over the whole picture again. It goes back into the big one after a quiet while */
function ownWin(l,w){let o=w.own;if(!o){const X=Math.floor((w.x-1+MX())*S),Y=Math.floor((w.y-1)*S),cn=mkc((w.w+3)*S+1,(w.h+3)*S+1),c=cn.getContext('2d');c.setTransform(S,0,0,S,MX()*S-X,-Y);o=w.own={cn,c,x:X/S-MX(),y:Y/S,w:cn.width/S,h:cn.height/S};l.l.clearRect(w.x-.5,w.y-.5,w.w+1,w.h+1)}o.calm=0;litWin(o.c,w)}
function putOwn(l){const t=tf(l.par),L0=-view.ox/view.k,R1=(cv.width-view.ox)/view.k;for(const{own:o}of l.wins)if(o){const x=t.x+o.x*t.a,w=o.w*t.a;if(x+w>L0&&x<R1)g.drawImage(o.cn,x,t.y+o.y*t.a,w,o.h*t.a)}}
/* The aquarium moves: when its light goes out, it changes places with another dark room, so next time it shines somewhere else. There is never a second one */
function moveTank(w){const L=[...front.wins,...mid.wins].filter(q=>q!=w&&q.s>.55&&q.lv<.01&&!q.on&&!q.home&&!q.hearth&&!q.ev&&!taken(q)&&Math.abs(tf(q.par||1).x+q.x-CX)<HALF);if(!L.length)return;const q=up(L);if(q.kind==null)furnish(q);for(const k of['kind','str','drape','live','dim','tv'])[w[k],q[k]]=[q[k],w[k]];w.pic=q.pic=null;q.next=ur(15,70)}
function wins(l,dt){for(const w of l.wins){if(w.home){w.on=true;w.want=0;w.next=99}w.next-=dt;/* a friend's window is an ordinary room until somebody takes it */if(taken(w)){w.on=false;w.next=ur(3,14);w.want=0;if(w.lv<.01&&w.ev)w.ev=null}else if(w.next<0){if(w.ev)w.next=w.ev.dur-w.ev.t+ur(2,20);else{w.on=Math.random()<pal.on;w.next=ur(25,170)}}const t=w.on?1:0,cv=w.want||0;let dirty=0;if(Math.abs(w.lv-t)>.005){w.lv+=cl(t-w.lv,-dt*.9,dt*.9);dirty=1;if(w.kind==KX&&!w.on&&w.lv<.005)moveTank(w)}if(Math.abs((w.shut||0)-cv)>.005){w.shut=(w.shut||0)+cl(cv-(w.shut||0),-dt*.45,dt*.45);dirty=1}if(w.ev){w.ev.t+=dt;if(w.ev.t>w.ev.dur){w.ev=null;dirty=1}else if(fr%(set.fps<60?1:2)==0)dirty=1}if(w.live&&(fr+w.no)%(set.fps<60?2:3)==0&&(w.lv>.01||w.str&&!taken(w)))dirty=1;if(dirty){ownWin(l,w);l.stale=true}else if(w.own&&!w.ev&&++w.own.calm>40){drop(w.own.cn);w.own=null;litWin(l.l,w)}}}
/* Music at home: once in some minutes somebody plays the violin or the piano, never two at a time. It is scheduled in live(), so that it is heard in a hidden tab too;
   len: the length of the recording, the player needs 2.4 seconds to come and as much to go */
const TUNES={violin:[['violin1',28.9],['violin2',24.1]],piano:[['piano1',24.2],['piano2',19.9]]};let playing=null,fiddles=Math.floor(ur(0,4)),tuneAt=ur(35,90),tuneWas='';
function music(dt){if(playing){const s=playing,e=s.w.ev;s.t+=dt;if(e?.tune==s.name)e.t=s.t;if(s.t>s.len+5||taken(s.w)){playing=null;tuneAt=T+ur(200,420)}return}
 if(T<tuneAt)return;tuneAt=T+15;const all=[...front.wins,...mid.wins].filter(w=>w.s>.55&&!w.ev&&!w.home&&!taken(w)&&w.lv>.9&&(w.shut||0)<.05&&!(w.kind==6&&w.hearth)&&Math.abs(tf(w.par||1).x+w.x-CX)<HALF),grand=all.filter(w=>w.kind==8),fiddle=all.filter(w=>FIT[w.kind]?.includes('violin')),k=grand.length&&(tuneWas!='piano'||!fiddle.length)?'piano':'violin',w=up(k=='piano'?grand:fiddle.length?fiddle:all.filter(w=>w.kind!=8));if(!w)return;
 if(k=='violin'&&++fiddles%4){/* the violin is a rare guest: three of its four turns pass in silence */tuneWas=k;tuneAt=T+ur(200,420);return}
 const[name,len]=up(TUNES[k]);tuneWas=k;w.want=0;w.ev={k,t:0,dur:len+5,d:up([-1,1]),o:ur(-.14,.14),c:up(COAT),n:Math.random()*99|0,tune:name};playing={w,name,len,t:0,on:0}}
/* every few seconds something starts in one of the nearer windows */
function indoor(dt){if((winAt-=dt)>0)return;winAt=ur(1.2,3.6);const all=[...front.wins,...front.wins,...mid.wins].filter(w=>w.s>.55&&!w.ev&&!w.home&&!taken(w)),lit=all.filter(w=>w.lv>.9&&(w.shut||0)<.05);if([...front.wins,...mid.wins].filter(w=>w.ev).length>10)return;
 const r=Math.random();if(r<.13){const w=up(all.filter(w=>!w.ev));w.on=!w.on;w.next=ur(30,150);return}if(r<.24){const w=up(all.filter(w=>w.lv>.9));if(w)w.want=w.want?0:1;return}
 const w=lit.length&&(r<.93||pal.on<.2)&&Math.random()<Math.min(1,lit.length/6)?up(lit):up(all.filter(w=>w.lv<.01));if(!w)return;const fit=(FIT[w.kind]||[]).filter(q=>!TUNES[q]),k=w.lv>.9?fit.length&&Math.random()<.55?up(fit):up(['read','heart','walk','walk','stand','stand','stand','talk','tv','tree','cat']):up(['stand','cat','candle']);w.ev={k,t:0,dur:SPAN[k]?ur(...SPAN[k]):{walk:ur(4,7),stand:ur(10,24),talk:ur(16,34),tv:ur(25,60),tree:ur(40,90),cat:ur(18,50)}[k],d:up([-1,1]),o:ur(-.14,.14),c:up(COAT),n:Math.random()*99|0}}
function smoke(l,dt){const t=tf(l.par);g.save();cam(l.par);for(const s of smokes)if(s.li==l&&Math.abs(t.x+s.x*t.a-CX)<HALF+150){for(let j=0;j<7;j++){const z=(T*.055+j/7+s.t)%1,r=(5+z*30)*s.s;g.globalAlpha=Math.min(z*7,1)*(1-z)*.95;g.drawImage(puff,s.x+(wind*46*z*z+Math.sin(z*7+s.t*9+T*.2)*7*z)*s.s-r,s.y-z*105*s.s-r,2*r,2*r)}}g.globalAlpha=1;g.restore()}

const paperP=g.createPattern(paper,'repeat');
/* iron railing of the second street, in front of whoever walks there */
/* strings on the houses of the second and third rows: along the eaves, lower down between two floors, and from roof to roof; hang says which houses go without (no) and how many floors down the others hang (low). Bulbs behind the front houses are skipped */
function strings(l){const t=tf(l.par),f=tf(1),near=l==mid;
 l.hung||=(()=>{const o=[],k=l.o.hang,hang=(x,y,X,Y,dip,s,cols,k)=>{const n=Math.max(5,Math.round((X-x)/(10*s))),p=[];for(let i=0;i<=n;i++){const u=i/n;p.push([x+(X-x)*u,y+(Y-y)*u+dip*4*u*(1-u),cols[(i+k)%cols.length],i*1.7+k*2.3])}o.push({p,s})};
  l.homes.forEach((h,i)=>{const e=l.homes[i+1],cols=i%2?MIXED:WHITE;
   if(k.low[i]||i%3!=1&&!k.no.includes(i)){const n=h.w>120*h.s?2:1,y=h.top+7*h.s+(k.low[i]||0)*74*h.s;for(let j=0;j<n;j++)hang(h.x+3+(h.w-6)*j/n,y,h.x+3+(h.w-6)*(j+1)/n,y,(n>1?11:15)*h.s,h.s,cols,i+j)}
   if(e&&i%3==1&&!k.no.includes(i)&&Math.abs(e.x-h.x-h.w)<3)hang(h.x+h.w*(1-h.ridge),h.tip+3,e.x+e.w*e.ridge,e.tip+3,24*h.s,h.s,cols,i)});return o})();
 const seen=(x,y)=>{const X=Math.round(((t.x+x*t.a-f.x)/f.a+M)/4),Y=Math.round((t.y+y*t.a-f.y)/f.a/4),n=front.n;if(Y<1||X<1||X>n-2)return true;if(Y>268)return false;for(const d of[-n-1,1-n,n-1,n+1])if(front.al[Y*n+X+d]<250)return true;return false};
 g.save();cam(l.par);const wire=A('#4a425e'),k=near?1:.8,sway=wind*.5+gale*3+squall;
 for(const{p,s}of l.hung){if(t.x+p.at(-1)[0]*t.a<CX-HALF-40||t.x+p[0][0]*t.a>CX+HALF+40)continue;const q=p.map(([x,y,,h],i)=>[x+Math.sin(T*.9+h*.3)*sway*Math.sin(i/(p.length-1)*Math.PI),y]),v=q.map(a=>seen(...a));if(!v.includes(true))continue;
  g.globalAlpha=.7*k;line(g,q,wire,.8);for(let i=0;i<q.length;i++){if(!v[i])continue;const a=.72+.28*Math.sin(T*1.2+p[i][3]);g.globalAlpha=k*(.45+.55*a*cl(pal.lamp+.25));ell(g,q[i][0],q[i][1]+1.6*s,1.7*s,2*s,pal.lamp>.3?mixK(p[i][2],'#fffaf0',.25):p[i][2]);if(i%2==0)glow(q[i][0],q[i][1]+1.6*s,10*s,.6*a*k)}}
 g.globalAlpha=1;g.restore()}
function fairyLights(){for(let i=0;i<fairy.length;i++){const[x,y,q,p,z]=fairy[i];if(away(x,y+190,30))continue;const a=.72+.28*Math.sin(T*1.3+p);g.globalAlpha=.45+.55*a*cl(pal.lamp+.25);ell(g,x,y,z,z*1.15,pal.lamp>.3?mixK(q,'#fffaf0',.3):q);if(i%2==0)glow(x,y,8.5,.62*a)}g.globalAlpha=1}
function railing(){const c=A('#3b3648',.2),y=UP+7;for(const[x0,x1]of[[GAP[0],SX-46],[SX+46,GAP[1]]]){line(g,[[x0,y-17],[x1,y-17]],c,1.8);line(g,[[x0,y-3],[x1,y-3]],c,1.1);g.beginPath();for(let x=x0+3;x<x1;x+=6){g.moveTo(x,y-17);g.lineTo(x,y)}g.strokeStyle=c;g.lineWidth=.9;g.stroke();line(g,[[x0,y-18.6],[x1,y-18.6]],A(SNOW,.2),2)}}
/* the gale takes powder snow off the roofs: gusts run across the town, far roofs give a little, near ones only a pale veil */
function roofPowder(l){if(gale<.03)return;g.save();cam(l.par);const near=l==front,step=near||l==mid?1:l==back?2:3;for(let i=0;i<l.ridges.length;i+=step){const[x0,x1,y,s]=l.ridges[i],gust=ss(-.35,.55,Math.sin(T*1.15-x0*.0052)+.35*Math.sin(T*2.7+i));if(gust<.03)continue;
  for(let j=0;j<(near?3:1);j++){const v=(i*.618+j*.377)%1,r=T*(.42+v*.2)+v*7,z=r%1,h=(Math.floor(r)*.618+v)%1,w=(120+110*z)*Math.pow(s,.8),X=x0+(x1-x0)*h+z*(70+v*50)*s-w*.05,Y=y-3*s-w*.25+z*z*20*s,im=wisps[(i+j+Math.floor(r))%3],al=Math.min(1,gale*gust*Math.min(1,z*6)*(1-z)*(near?1.5:2.6));g.globalAlpha=al;g.drawImage(im,X,Y,w,w*.36)}}g.globalAlpha=1;g.restore()}
/* weather vanes point into the wind: it backs and veers now and then, and they swing past before they settle. a = 0: the figure looks to the right.
   Each has its own figure and weight: a light cock on one roof, a heavier ibex on the other. [x, y of the ridge, figure, stiffness, damping, angle, speed] */
const VANES=[[231,470,'cock',8.5,1.7,Math.PI,0],[1673,374,'ibex',4.6,1.5,Math.PI,0]];
const VANE={cock(d){g.beginPath();g.moveTo(-2,-1);g.quadraticCurveTo(-7,-3,-7.4,-8);g.quadraticCurveTo(-13,-6,-12.4,-13);g.quadraticCurveTo(-9.6,-17.4,-5.6,-12.6);g.quadraticCurveTo(-2,-8.6,2,-12);g.quadraticCurveTo(3,-17.4,6.4,-16.6);g.lineTo(10.4,-14.4);g.lineTo(7.4,-13);g.quadraticCurveTo(8.6,-4,2,-1);g.closePath();g.fillStyle=d;g.fill();for(const q of[3.4,5.6,7.6])ell(g,q,-17.2,1.4,1.7,d)},
 ibex(d){for(const p of[[[-7,-8],[-9.4,-4.4],[-8.2,0]],[[-5,-7],[-5.4,-3.6],[-4.4,0]],[[4,-8],[4,-4],[3.4,0]],[[6,-9],[8.6,-5.6],[7.4,-2.6]]])line(g,p,d,1.7);poly(g,[[-9.6,-11.6],[-7.6,-13.2],[3,-13],[6.6,-18],[9.4,-19.4],[13.2,-16.6],[12.4,-15.2],[9.6,-15.4],[7.8,-8.4],[3.4,-6.6],[-5,-7],[-8.8,-7]],d);line(g,[[-9,-11.6],[-11,-13.4]],d,1.3);
  g.beginPath();g.moveTo(8.2,-19);g.quadraticCurveTo(6.6,-27.4,-1.6,-23.6);g.quadraticCurveTo(4.6,-24.4,6.2,-18);g.closePath();g.fillStyle=d;g.fill();line(g,[[11.4,-15.2],[11,-12.8]],d,1)}};
function vanes(dt){const w=wind+.5*Math.sin(T*.043+1),to=Math.PI*ss(-.45,.85,w)+.1*Math.sin(T*1.3)*(1+wind)+gale*.3*Math.sin(T*5.1);dt=Math.min(dt,.1);const c=A('#4a4450'),d=A('#5a5260');
 for(const v of VANES){v[6]+=((to-v[5])*v[3]-v[6]*v[4])*dt;v[5]+=v[6]*dt;const[x,y,fig,,,a]=v,k=Math.cos(a);g.save();g.translate(x,y-18);g.scale(.78,.78);line(g,[[-15*k,0],[13*k,0]],c,1.5);g.scale(k,1);if(fig=='cock'){poly(g,[[11,-3.4],[18,0],[11,3.4]],c);poly(g,[[-10,0],[-17,-4],[-20,-4],[-16,0],[-20,4],[-17,4]],c)}else{poly(g,[[12,0],[15,-3],[18,0],[15,3]],c);poly(g,[[-11,-3],[-18,-3.6],[-18,3.6],[-11,3]],c)}VANE[fig](d);g.restore();ell(g,x,y-18,1.5,1.5,c)}}
/* everything that moves by itself and can be heard; a hidden tab runs this without drawing */
function live(dt){T+=dt;sweeper(dt);life(dt);selling(dt);music(dt);wind=.75+Math.sin(T*.11)*.7+Math.sin(T*.37)*.35+squall*.9+gale*2.3;
 if(sleigh){sleigh.x+=dt*44;if(sleigh.x>W+240)sleigh=null}else if((sleighAt-=dt)<0){sleigh={x:-40};sleighAt=ur(150,320)}
 if(train){train.x+=dt*train.v*train.d;if(train.d>0?train.x>Math.max(1180,TUN.x+30+train.len):train.x<-120-train.len)train=null}else if((trainAt-=dt)<0){train=mkTrain(Math.random()<.5?1:-1);trainAt=ur(22,50)}}
/* the lofi spot (lofi.js): an ordinary far window, and behind it a girl in headphones, always at home. It is painted over the lit picture of its layer, so the window keeps its frame and its place */
let lofiW;const lofiPane=()=>lofiW??=mid.wins.find(w=>Math.abs(w.x-1018.7)<3&&Math.abs(w.y-564.3)<3)||null;
function lofi(){const w=lofiPane();if(!w)return;Object.assign(w,{on:false,ev:null,next:1e9});const t=tf(mid.par),k=w.s*.9;g.save();g.translate(t.x,t.y);g.scale(t.a,t.a);LOFI.pane(g,w.x,w.y,w.w,w.h,view.k*t.a,T,pal.lamp,c=>{c.save();c.translate(w.x,w.y);c.scale(k,k);
 LOFI.room(c,w.w/k,w.h/k,T,{k:.95,gk:.76,ck:.7,girl:25,cat:10,lamp:11,lampY:7,wall:'#6d4740',hair:'#4a2f2a',shade:'#b5573c',fur:['#453b47','#2b242f'],back:(box,path)=>{for(let y=6;y<60;y+=8)box(0,y,60,.8,'#59383a')}});c.restore();bars(c,w.x,w.y,w.w,w.h,w.s,w.p,A(w.fr));if(pal.lamp<.9){c.globalAlpha=.3*(1-pal.lamp);rect(c,w.x,w.y,w.w,w.h,'#b9c6da')}});glow(w.x+w.w*.4,w.y+w.h*.5,26,.16);g.restore()}
function frame(dt){fr++;live(dt);indoor(dt);flap+=dt*(3+squall*4+gale*7);drift=Math.sin(T*.045)*9;gliding=camStep(dt)&&!moving;
 g.setTransform(view.k,0,0,view.k,view.ox,view.oy);
 const FULL=H+TOP+BOT,high=y=>y*(1+TOP/300)-TOP;g.save();g.translate(CX-W/2,0);g.drawImage(skyI,0,-TOP,W,W*560/1020+TOP*1.1);
 if(pal.star>.02)for(const s of stars){g.globalAlpha=pal.star*(.55+.45*Math.sin(T*1.1+s[3]))*(1-s[1]/400);ell(g,s[0],high(s[1]),s[2],s[2],'#fff6dc')}g.globalAlpha=1;
 aurora(dt,high);meteor(dt,x=>x,high);
 if(pal.star>.02){const mx=1050,my=high(128);g.globalAlpha=pal.star*.5+.5*cl(pal.star*2);glow(mx,my,170,.3);ell(g,mx,my,35,35,'#fbeed0');g.globalAlpha*=.35;ell(g,mx-12,my-8,9,7,'#d9bf9c');ell(g,mx+12,my+11,11,8,'#d9bf9c');ell(g,mx+10,my-17,5,4,'#d9bf9c');g.globalAlpha=1}
 if(sleigh)ride(sleigh.x,q=>high(170-Math.sin(q/W*Math.PI)*80));
 for(const c of clouds){c.x+=dt*c.v*(.7+wind*.35+squall*.7);if(c.x>W+450){c.x=-450;c.y=ur(50,255)}g.globalAlpha=.8;const q=cloudI[c.i],w=420*c.s*1.3*(1+Math.sin(T*.05+c.p)*.07),h=w*.36*(1+Math.sin(T*.037+c.p*2)*.12);g.drawImage(q,c.x-w/2,high(c.y)-h/2,w,h)}g.globalAlpha=1;g.restore();
 for(const l of[mount,hill])put(l,l.img);wins(hill,dt);put(hill,hill.lit);putOwn(hill);shine(hill);smoke(hill,dt);roofPowder(hill);g.save();cam(hill.par);clockHands();churchgoers(dt);skiing(dt);if(inside()=='church')glow(CH.x+20,CH.y-42,95,.5+.06*Math.sin(T*.9));g.restore();
 put(viad,viad.img);g.save();cam(viad.par);drawTrain();g.restore();
 for(const l of[back,mid]){smoke(l,dt);put(l,l.img);wins(l,dt);put(l,l.lit);putOwn(l);shine(l);if(l==mid)lofi();strings(l);roofPowder(l);if(l==back){haze(.26);snowfall(0,dt)}}haze(.1);
 smoke(front,dt);put(front,front.img);wins(front,dt);put(front,front.lit);putOwn(front);g.save();cam(1);corners();for(const k in VENUES)guests(VENUES[k],dt);shelves();g.restore();shine(front);roofPowder(front);
 g.save();cam(1);vanes(dt);
 /* cat strolls along the ridge above the toy shop */
 if(cat.sit>0)cat.sit-=dt;else{cat.x+=dt*20*cat.d;if(cat.x>1312||cat.x<1232||Math.random()<dt*.12){if(cat.x>1312)cat.d=-1;if(cat.x<1232)cat.d=1;cat.nap=Math.random()<.4;cat.sit=cat.nap?ur(24,60):ur(8,26)}}drawCat();fox(dt);
 for(let i=0;i<F.length;i++)friend(i);
 KEEP.forEach((o,i)=>keeper(o,i,dt));cafeSign();fairyLights();
 /* light strings over the square */
 for(const[a,b,c,d,s]of[[806,560,1114,560,46],[806,640,1114,650,40]]){const blow=gale*(26+16*Math.sin(T*2.3+b))+squall*5*Math.sin(T*1.6+b);g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+c)/2+blow,(b+d)/2+s*2-Math.abs(blow)*.5,c,d);g.strokeStyle=A('#3b3553');g.lineWidth=1.6;g.stroke();for(let i=1;i<15;i++){const t=i/15,x=a+(c-a)*t+2*t*(1-t)*blow,y=(1-t)**2*b+2*t*(1-t)*((b+d)/2+s*2-Math.abs(blow)*.5)+t*t*d+5+Math.sin(T*1.2+i)*.8;ell(g,x,y,3.4,4,'#ffe2a0');glow(x,y,19,.55)}}
 g.restore();
 /* wet road mirrors the lit shop windows */
 g.save();g.translate(0,lift(1));g.beginPath();g.rect(0,927,END,94);g.clip();g.globalCompositeOperation='lighter';g.globalAlpha=.1*pal.lamp;g.drawImage(wet,-M+Math.sin(T*.7)*1.2,921,front.w,106);g.restore();
 g.save();cam(1);
 shopDoors(dt);
 for(const[,f]of[...people.filter(p=>p.y<916).map(p=>[p.y,()=>{if(p.y>850)return inDoor(p);g.save();g.beginPath();g.rect(GAP[0],0,GAP[1]-GAP[0],H);g.clip();person(p);g.restore()}]),[UP+3,railing]].sort((a,b)=>a[0]-b[0]))f();for(const[x,y,r]of posts)glow(x,y,r,.7);g.restore();
 put(tree,tree.img);g.save();cam(1);
 for(let i=0;i<bulbs.length;i++){const b=bulbs[i];if(away(b[0],b[1]+190,30))continue;const a=.45+.55*Math.sin(T*1.5+b[3]);g.globalAlpha=.35+.65*cl(a);ell(g,b[0],b[1],b[4],b[4],b[2]);if(i%3==0&&a>.2)glow(b[0],b[1],15,.6*a)}g.globalAlpha=1;
 {g.save();g.translate(TX,561);const z=1+Math.sin(T*1.6)*.04;g.scale(z,z);g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?6.6:14.6;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fillStyle=g.strokeStyle='#ffe08a';g.lineJoin='round';g.lineWidth=5;g.stroke();g.fill();g.restore();glow(TX,561,70,.7)}
 /* the road: vehicles and people crossing, sorted by depth */
 [...far1.map(o=>[o.y,()=>car(o)]),...near1.map(o=>[o.y,()=>o.pas?tram(o):car(o)]),...people.filter(p=>p.y>=916&&p.y<1022).map(p=>[p.y,()=>person(p)])].sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]());
 g.restore();
 if(BOT)pavement();put(street,street.img);put(street,street.lit);shine(street);g.save();cam(1.25);for(const x of LAMPS)if(x<END+80){const a=.95+Math.sin(T*7+x)*.02;glow(x,804,150,.62*a);glow(x,804,46,.8*a)}g.restore();
 snowfall(1,dt);g.save();cam(1);for(const p of people.filter(p=>p.y>=1022).sort((a,b)=>a.y-b.y))person(p);drawSnowman();if(BOT)foreground();for(const b of balls)ell(g,b.x+shift(b.g0),b.y+sink(b.g0)-b.g0,2.8,2.8,A(SNOW,.3));g.restore();
 snowfall(2,dt);labA+=((document.body.classList.contains('idle')?0:1)-labA)*.06;g.save();cam(1);for(let i=0;i<F.length;i++)mark(i);for(let i=0;i<F.length;i++)label(i);g.restore();
 /* paper grain over everything */
 g.setTransform(view.d,0,0,view.d,0,0);g.globalCompositeOperation='multiply';g.fillStyle=paperP;g.fillRect(0,0,cv.width/view.d+1,cv.height/view.d+1);g.globalCompositeOperation='source-over';
 if(fade>0){g.setTransform(1,0,0,1,0,0);g.globalAlpha=fade;g.drawImage(snap,0,0);g.globalAlpha=1;fade-=dt/1.6;if(fade<=0)drop(snap)}}

/* ---------- run ---------- */
let snap=mkc(1,1),fade=0,clockT=0,last=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,ready=false,slow=0,q=1,lag=0,softT=0,softFor=90;
const curPal=()=>{if(set.time!='clock')return P[set.time];const d=new Date();return atHour(d.getHours()+d.getMinutes()/60)};
function recolor(soft){if(soft&&baked){snap=mkc(cv.width,cv.height);snap.getContext('2d').drawImage(cv,0,0);fade=1}pal=curPal();cache={};snowman=bank=apron=null;puff=puffS();wisps=wispS();near1.forEach(o=>o.sp=o.s2=0);far1.forEach(o=>o.sp=0);if(train)train.sp=0;paintSky();for(const l of LY)l.tint();hidden();if(paused&&baked){fade=0;frame(0)}}
function size(){const d=Math.min(devicePixelRatio||1,Math.max(1,2560/innerWidth),(window.LIGHT?.side||1/0)/Math.max(innerWidth,innerHeight))*q,w=innerWidth,h=innerHeight;cv.width=w*d;cv.height=h*d;
 /* 0 on a wide screen, 1 at 9:16 upright */
 const z=cl((1.2-w/h)/(1.2-9/16)),more=H*.5*z;TOP=more*.8;BOT=more*.2;DEEP=.42*z;const k=Math.max(w/W,h/(H+more));view.k=k*d;const spare=W*k-w;view.max=spare/2;
 /* an upright screen may go on to the right along the added houses, as far as the layers behind them reach */
 {const half=w/k/2,far=Math.min(...[.12,.25,.45,.66].map(p=>W/2+(W/2+M-(half+10)/(1+DEEP*(1-p)))/p),W+EX-half),more=z?Math.max(0,far-(W-half)):0;END=W+more;view.lo=-spare/2-more*k}
 view.pan=cl((set.pan||0)*spare/2,view.lo,spare/2);view.oy=(z?TOP*k:(h-H*k)*(h<H*k?.72:1))*d;view.oy=Math.round(view.oy);view.d=d;pan();
 const s=Math.min(cl(view.k/q,.6,1.4),window.LIGHT?.s||9);clearTimeout(sharpT);const off=Math.abs(s-S)/S;if(!baked||off>.12)build(s);else{if(paused&&!busy)frame(0);/* a stretched town looks soft: paint it again for the new size once the window has settled */if(off>.002)sharpT=setTimeout(()=>build(s,1),1500)}}
function pan(){view.ox=Math.round((-view.max+view.pan)*view.d);HALF=cv.width/view.k/2;CX=(cv.width/2-view.ox)/view.k}
let baked=false,busy=false,want=0;
/* paints the layers one by one, so the progress text can update */
let sharpT=0;
async function build(s,again){want=s;if(busy)return;busy=true;$('load').hidden=false;do{S=s=want;smokes.length=0;hearths=1;tanks=0;for(let i=0;i<LY.length;i++){$('load').textContent=`${again?'Sharpening the picture':'Painting the town'}… ${Math.round(i/LY.length*100)}%`;await new Promise(r=>setTimeout(r,16));seed=SEEDS[i];LY[i].bake()}}while(want!=s);recolor();baked=true;busy=false;$('load').hidden=true;frame(.016);townVeil.off()}
/* screens of 120 Hz and more ask for twice the frames: the town takes no more than the setting allows. A frame that comes a little early still counts, so a 60 Hz screen never misses one */
let due=0,fpsN=0,fpsT=0;function loop(t){requestAnimationFrame(loop);const step=1000/set.fps;if(t<due-step*.3)return;due=Math.min(Math.max(due,t-step)+step,t+step);const raw=(t-last)/1000;last=t;if(busy)return;const dt=Math.min(raw,.05);const steered=moving=steer(dt);sideways=moving&&Math.abs(sx)>.15;if(paused){if(steered)frame(0);else if(set.cam!='auto'&&!rest&&(set.cam=='high'?camU<1:camU>0)){camStep(dt);frame(0)}return}
 /* a machine that stays slow gets fewer pixels, but only for a while: a passing load must not leave the picture soft for good */
 fpsN++;fpsT+=raw;if(fpsT>1){if(!document.body.classList.contains('idle'))$('fps').textContent=Math.round(fpsN/fpsT)+' fps';fpsN=fpsT=0}
 if(raw<.25)slow=slow*.98+raw*.02;/* what counts as slow depends on the frame rate that was asked for */lag=slow>Math.max(.036,.0013*step)&&!document.hidden?lag+raw:0;if(q==1&&lag>6&&T>8){q=.75;slow=.016;lag=0;softT=softFor;softFor=Math.min(softFor*2,1800);size()}else if(q<1&&(softT-=raw)<0){q=1;slow=.016;size()}
 if((clockT+=dt)>240){clockT=0;if(set.time=='clock')recolor(1)}
 if(Math.random()<dt/28){const f=up(F);if(!ONLINE&&!f.mine&&f.st!='off')f.st=up(['work','work','work','tea','away'])}
 frame(dt);sounds(dt)}
/* controls */
/* ---------- sound: what is on the screen, heard from where the camera is ---------- */
let snd=null,sndT=0,hour=-1,heard=new WeakMap(),ears=[],earAt=1;
const once=(o,k,v)=>{let m=heard.get(o);if(!m)heard.set(o,m={});if(m[k]===v)return false;const was=k in m;m[k]=v;return was};
/* at: the moment on the audio clock these sounds belong to, when the town runs a little ahead of the ear */
let birdAt=ur(6,30);const SPOTMUSIC={music:1,church:1,square:1};
function sounds(dt,at){if(!snd||!set.sound||snd.ctx.state!='running')return;const hit=(k,p,v)=>snd.hit(k,p,v,at),pan=x=>cl((x-CX)/HALF*.8,-.9,.9),near=x=>1/(1+(Math.max(0,Math.abs(x-CX)-HALF*.6)/330)**2);
 /* a robin sings when the sun is up and the air is calm, most of all in the morning */if((birdAt-=dt)<0){birdAt=morning()?ur(9,26):ur(70,200);if(pal.star<.6&&squall<.3&&gale<.2)hit('robin',ur(-.8,.8),ur(.45,1))}
 if(playing&&!playing.on&&playing.t>2.4&&!SPOTMUSIC[inside()]){playing.on=1;snd.tune(playing.name,pan(tf(1).x+playing.w.x),playing.t-2.4).catch(()=>{})}
 /* of the whole crowd only one or two walkers are heard at a time, each until they stop or go away: every step of everybody is just a rustle */
 {const walks=p=>p.s>4&&p.al>.5&&!(p.hold>0)&&p.y>850&&near(p.x)>.55;ears=ears.filter(p=>walks(p)&&people.includes(p));if((earAt-=dt)<0&&ears.length<2){earAt=ur(2,7);const l=people.filter(p=>walks(p)&&!ears.includes(p)),n=l.filter(p=>p.y>1000);if(l.length)ears.push(up(n.length?n:l))}}
 for(const p of people){if(p.pose=='dig'&&p.u>=0&&p.u<.3&&once(p,'dig',p.n1)&&!away(p.x,p.y,200))hit('shovel',pan(p.x),near(p.x)*.5);if(ears.includes(p)&&once(p,'step',Math.floor(p.g/Math.PI)))hit('step',pan(p.x),near(p.x)*(p.y>1000?.65:.35)*(p.kid?.6:1)*ur(.75,1));const c=p.q[0];if(c?.a=='in'&&once(p,'door',c)&&c.w<1)hit('shop',pan(p.x),near(p.x))}
 let road=0,rp=0,tr=0,tp=0,sp=0;for(const o of[...far1,...near1]){const v=near(o.x)*cl(o.cv/90);if(o.pas){tr=v;tp=pan(o.x);sp=cl(o.cv/84);if(once(o,'joint',Math.floor(o.x/118))&&v>.08)hit('joint',tp,v);if(once(o,'open',o.door>.02))hit('doors',tp,near(o.x))}else{road+=v;rp+=v*pan(o.x)}}
 if(train){const q=train.x+train.d*30,inside=q>TUN.x?.18:1,v=near(q)*inside*.9;if(!train.wh&&q>150&&q<TUN.x-20){train.wh=1;hit('whistle',pan(q)*.6,.9)}train.ch=(train.ch||0)-dt;if(train.ch<0&&train.x-train.d*150>-90){train.ch=train.goods?.33:.26;hit('chuff',pan(q)*.7,v*ur(.8,1))}}
 if(sleigh&&Math.random()<dt*9)hit('jingle',pan(sleigh.x),near(sleigh.x)*ur(.2,.5));
 for(const x of[792,1138])if(Math.random()<dt*1.6)hit('crackle',pan(x),near(x));
 for(const b of balls)if(b.t>b.f&&!b.hit&&(b.hit=1))hit('snowball',pan(b.x),.7*near(b.x));
 if((sndT-=dt)<0){sndT=.12;snd.state({wind:cl(squall*.75+wind*.16+gale*.4,0,1.5),snow:+set.snow?cl(.3+squall):0,high:Math.min(1,cy),road:[cl(road,0,1.4),road?rp/road:0],tram:[tr,tp,sp],place:set.place,at});
  toll()}}
/* the first stroke falls on the hour itself, as in a real tower, so the hymn starts nineteen seconds before it */
function toll(){const d=new Date(Date.now()+(set.clock=='hymn'&&inside()!='church'?19300:100)+1500),h=d.getHours();if(hour>=0&&h!=hour&&d.getMinutes()<1)ring(h%12||12,Math.max(0,1.5-d.getSeconds()-d.getMilliseconds()/1000));hour=h}
/* the church clock on the hour; inside the church the organ is playing already, so there is only the bell */
function ring(n,wait=0){if(set.clock!='off'&&snd&&set.sound&&snd.ctx.state=='running')snd.clock(n,set.clock=='hymn'&&inside()!='church',cl((1371-CX)/HALF*.8,-.9,.9)*.5,.96,wait)}
function quiet(k=.4){if(snd)snd.volume(set.sound&&!paused?set.vol:0,k)}
/* in a hidden tab nothing is drawn, but the town goes on for the ear. The browser wakes us only about once a second there, so every time the next two seconds are played out in advance */
let behind=0,ahead=0;
function unseen(){if(!snd||!set.sound||paused||busy||snd.ctx.state!='running')return;const now=snd.ctx.currentTime;for(ahead=Math.max(ahead,now);ahead<now+2.4;ahead+=.05){live(.05);sounds(.05,ahead)}}
function background(){clearInterval(behind);if(document.hidden){ahead=0;unseen();behind=setInterval(unseen,1000)}}
function sound(on){set.sound=on;if(on&&!snd&&window.townSound)snd=townSound(new AudioContext({latencyHint:'playback'}),window.TAPES&&(async n=>Uint8Array.from(atob(window.TAPES[n]),c=>c.charCodeAt(0)).buffer));if(on){snd?.mix(levels());snd?.ctx.resume()}else if(snd)setTimeout(()=>{if(!set.sound)snd.ctx.suspend()},900);quiet(on?.9:.25);showSnd()}
const showSnd=()=>{$('sound').setAttribute('aria-pressed',!!set.sound);$('vol').hidden=$('mix').hidden=!set.sound;$('vol').value=Math.round(set.vol*100)};
const louder=d=>{set.vol=cl(Math.round((set.vol+d)*20)/20);if(!set.sound&&d>0)sound(true);quiet(.15);showSnd();save()};
const pop=$('pop');let sel=-1,timer;
const wake=()=>{document.body.classList.remove('idle');clearTimeout(timer);timer=setTimeout(()=>{if(pop.hidden&&!document.querySelector('.hold:not([hidden])'))document.body.classList.add('idle')},3500)};
const spot=(e,par=1)=>{const t=tf(par);return[((e.clientX*view.d-view.ox)/view.k-t.x)/t.a,((e.clientY*view.d-view.oy)/view.k-t.y)/t.a]};
/* is this point of the screen behind the houses or the tree? */
const behindTown=e=>[viad,back,mid,front,tree].some(l=>{const[x,y]=spot(e,l.par),a=Math.floor((x+M)/4),b=Math.floor(y/4);return a>=0&&a<l.n&&b>=0&&b<270&&l.al[b*l.n+a]>90});
const spotAt=e=>Object.keys(SPOTS).find(k=>{const s=SPOTS[k],[x,y]=spot(e,s.par),on=(X,Y,w,h)=>x>X&&x<X+w&&y>Y&&y<Y+h;return(on(s.x,s.y,s.w,s.h)||s.more&&on(...s.more))&&!(s.par&&behindTown(e))});
LOFI.place({unit:()=>view.k/view.d,at:()=>{const w=lofiPane();if(!w)return;const t=tf(mid.par),X=x=>((x*t.a+t.x)*view.k+view.ox)/view.d,Y=y=>((y*t.a+t.y)*view.k+view.oy)/view.d;return[X(w.x),Y(w.y),X(w.x+w.w),Y(w.y+w.h)]},covered:e=>[front,tree].some(l=>{const[x,y]=spot(e,l.par),a=Math.floor((x+M)/4),b=Math.floor(y/4);return a>=0&&a<l.n&&b>=0&&b<270&&l.al[b*l.n+a]>90})});
const hit=e=>{const[x,y]=spot(e);return seats.findIndex(s=>x>s.x-8&&x<s.x+s.w+8&&y>s.y-8&&y<s.y+s.h+24)};
const showSt=()=>{$('fst').innerHTML=Object.entries(ST).map(([k,v])=>`<button id="st-${k}" data-s="${k}" aria-pressed="${F[sel].st==k}">${v}</button>`).join('')};
const touch=()=>{F[sel].mine=1;save();if(paused&&!busy)frame(0)};
function open(i,e){sel=i;$('fname').value=F[i].name;$('ftask').value=F[i].task;showSt();pop.hidden=false;pop.style.left=cl(e.clientX+18,12,Math.max(12,innerWidth-pop.offsetWidth-12))+'px';pop.style.top=cl(e.clientY-60,12,Math.max(12,innerHeight-pop.offsetHeight-12))+'px'}
let drag=null;
let spotWas=false,spotNow=null;addEventListener('pointerdown',e=>{spotWas=!$('spot').hidden;if(!$('spot').contains(e.target))$('spot').hidden=true},true);
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,p:view.pan,m:0};wake()});
addEventListener('pointermove',e=>{wake();if(drag&&view.max>2){const d=e.clientX-drag.x;if(Math.abs(d)>5)drag.m=1;view.pan=cl(drag.p+d,view.lo,view.max);pan()}if(e.target==cv){hov=hit(e);cv.style.cursor=hov<0&&!spotAt(e)&&!LOFI.over(e)?'':'pointer'}});
addEventListener('pointerup',e=>{if(drag&&!drag.m&&e.target==cv){const i=hit(e);if(i<0&&spotAt(e)&&!spotWas){pop.hidden=true;spotCard(e,spotAt(e))}else if(i<0){pop.hidden=true;wake()}else if(ONLINE)window.ROOM.click(i,e.clientX,e.clientY);else open(i,e)}if(drag?.m)keepView();drag=null});
const camera=v=>{set.cam=v;$('camera').value=v;camT=rest=0;delete set.at;save()};
/* arrow keys steer while held: sideways along the street, up to the roofs and down; the camera then stays where it was left */
const held=new Set();let sx=0,sy=0;
function steer(dt){const on=k=>held.has('Arrow'+k)?1:0,X=on('Right')-on('Left'),Y=on('Up')-on('Down'),e=1-Math.exp(-dt*5);sx+=(X-sx)*(1-Math.exp(-dt*2.4));sy+=(Y-sy)*e;if(Math.abs(sx)<.004&&!X)sx=0;if(Math.abs(sy)<.004&&!Y)sy=0;if(!sx&&!sy)return false;
 if(sx&&view.max>2){view.pan=cl(view.pan-sx*dt*innerWidth*.22,view.lo,view.max);pan()}if(sy){/* at the usual height of the roofs the arrow goes on up to the highest view */if(sy>0&&camU>=1)top=Math.min(HIGH,top+sy*dt/3.2);else camU=cl(camU+sy*dt/(3.2*top));cy=ss(0,1,camU)*top;rest=set.cam=='auto'?60:Infinity}return true}
/* a height chosen with the arrows stays, also after a reload, until another view is picked from the list */
const keepView=()=>{if(view.max>2)set.pan=view.pan/view.max;if(set.cam!='auto'&&rest)set.at=[camU,top];save()};
addEventListener('keyup',e=>{if(held.delete(e.key))setTimeout(keepView,900)});addEventListener('blur',()=>held.clear());
addEventListener('keydown',e=>{wake();if(e.key=='Escape')pop.hidden=$('spot').hidden=true;if(!window.freeKeys?.(e)&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code=='KeyM')sound(!set.sound);else if(e.key=='+'||e.key=='=')louder(.05);else if(e.key=='-')louder(-.05);else if(e.code=='KeyC')camera((rest?camU>.5:camUp)?'low':'high');else if(/^Arrow/.test(e.key)){e.preventDefault();held.add(e.key)}});
$('camera').onchange=e=>camera(e.target.value);for(const s of $('bar').querySelectorAll('select'))s.addEventListener('change',()=>s.blur());if(!/^(auto|low|high)$/.test(set.cam))set.cam='auto';delete set.camU;$('camera').value=set.cam;$('camera').hidden=false;if(set.cam!='auto'&&set.at?.every?.(isFinite)){camU=cl(set.at[0]);top=cl(set.at[1],1,HIGH);cy=ss(0,1,camU)*top;rest=Infinity}else delete set.at;
$('fst').onclick=e=>{const s=e.target.dataset.s;if(s){F[sel].st=s;touch();showSt()}};
$('fname').oninput=e=>{F[sel].name=e.target.value;touch()};$('ftask').oninput=e=>{F[sel].task=e.target.value;touch()};
if(set.fps!=120&&set.fps!=30)set.fps=60;$('rate').value=set.fps;$('rate').hidden=$('fps').hidden=false;$('rate').onchange=e=>{set.fps=+e.target.value;save()};
$('time').onchange=e=>{set.time=e.target.value;recolor(1);save()};$('snow').onchange=e=>{set.snow=e.target.value;save()};
$('names').onclick=()=>{set.names=!set.names;$('names').setAttribute('aria-pressed',set.names);save();if(paused&&!busy)frame(0)};
const showP=()=>{$('pause').setAttribute('aria-pressed',paused);$('pause').ariaLabel=$('pause').title=paused?'Resume':'Pause'};
$('pause').onclick=()=>{paused=!paused;showP();quiet()};
if(!set.mix||typeof set.mix!='object')set.mix={};const levels=window.townMixer({},set.mix,(l,k)=>{snd?.mix(l);sndT=0;if(k)snd?.taste(k);save()});
/* every visit starts silent; only the volume and the mixer are remembered */
set.sound=false;$('sound').hidden=false;$('sound').onclick=()=>sound(!set.sound);$('vol').oninput=e=>{set.vol=e.target.value/100;quiet(.15);save()};showSnd();document.addEventListener('visibilitychange',background);window.arriveTown?.(()=>sound(true),()=>{if(set.sound)snd?.ctx.resume()});
/* where we listen from: the street or one of SPOTS; the place itself and the Atmosphere menu both switch it */
const listen=p=>{set.place=$('place').value=p;sndT=0;if(!set.sound)sound(true);save()};
function spotCard(e,k){const c=$('spot'),s=SPOTS[spotNow=k];$('spot-name').textContent=s.name;c.ariaLabel=s.name;$('spot-in').textContent=inside()==k?'Back to the street':s.go;$('spot-off').hidden=!set.sound;c.hidden=false;c.style.left=cl(e.clientX+18,12,Math.max(12,innerWidth-c.offsetWidth-12))+'px';c.style.top=cl(e.clientY-c.offsetHeight-12,12,Math.max(12,innerHeight-c.offsetHeight-12))+'px'}
$('spot-in').onclick=e=>{$('spot').hidden=true;listen(inside()==spotNow?'town':spotNow);if(e.detail)$('spot-in').blur();wake()};$('spot-off').onclick=e=>{$('spot').hidden=true;sound(false);if(e.detail)$('spot-off').blur();wake()};
/* the list is shared by all towns: keep only the places of this one */
for(const o of[...$('place').options])if(o.value!='town'&&!SPOTS[o.value])o.remove();
if(!SPOTS[set.place])set.place='town';$('place').value=set.place;$('place').hidden=false;$('place').addEventListener('change',e=>listen(e.target.value));
if(!/^(hymn|bell|off)$/.test(set.clock))set.clock='hymn';$('clock').value=set.clock;$('clock').hidden=false;$('clock').addEventListener('change',e=>{set.clock=e.target.value;save();ring(1)});
$('vol').addEventListener('change',()=>$('vol').blur());
$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{})};
$('time').value=set.time;$('snow').value=set.snow;$('names').setAttribute('aria-pressed',set.names);showP();
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(size,200)});
if(ONLINE)window.ROOM.scene={seats:F.length,looks:LOOKS.length,
 /* where a window is on the screen now: left, top, right, bottom */
 where(i){const s=seats[i],t=tf(1),x=v=>((v*t.a+t.x)*view.k+view.ox)/view.d,y=v=>((v*t.a+t.y)*view.k+view.oy)/view.d;return s&&[x(s.x),y(s.y),x(s.x+s.w),y(s.y+s.h)]},
 set(list){F.forEach((f,i)=>{const m=list.find(m=>m.seat==i);if(m)Object.assign(f,{name:m.name,task:m.task,st:m.status,look:m.look,...LOOKS[m.look]});else Object.assign(f,{name:'',task:'',st:'off',look:i})});if(paused&&baked&&!busy)frame(0)},
 choose(on,seat){choosing=on;chosen=on?seat??-1:-1;if(paused&&baked&&!busy)frame(0)},wake};
const start=()=>{if(ready)return;near1.push(mkTram(380));size();ready=true;wake();requestAnimationFrame(loop)};
start();
/* the letters are drawn every frame, so the town does not wait for the fonts */
Promise.all(['700 17px Caveat','700 18px Nunito'].map(f=>document.fonts.load(f))).then(()=>{near1.forEach(o=>o.sp=o.s2=0);if(paused&&baked&&!busy)frame(0)},()=>{});
}
