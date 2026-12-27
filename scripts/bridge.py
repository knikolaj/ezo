"""Adds the online-room bridge to a standalone scene script (run once per new scene)."""
import sys
p=sys.argv[1]; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
r("LONG[i])","LONG[f.look??i])"); r("LONG[i],","LONG[f.look??i],")
r("if(i%4==1||i==9){","if((f.look??i)%4==1||(f.look??i)==9){")
r("const save=()=>{try{","""/* window.ROOM is set by net.js on an invite page: friends then come from the server, not from the demo list */
const LOOKS=F.map(({hair,top})=>({hair,top})),ONLINE=!!window.ROOM;
if(ONLINE)F.forEach(f=>Object.assign(f,{name:'',task:'',st:'off',lv:0}));
const save=()=>{try{""")
r("f:F.map(({name,task,st,mine})=>mine?{name,task,st,mine}:{})","...(ONLINE?{}:{f:F.map(({name,task,st,mine})=>mine?{name,task,st,mine}:{})})")
r("{const f=up(F);if(!f.mine","{const f=up(F);if(!ONLINE&&!f.mine")
r("else open(i,e)}drag=null","else if(ONLINE)window.ROOM.click(i,e.clientX,e.clientY);else open(i,e)}drag=null")
r("if(pop.hidden)document.body.classList.add('idle')","if(pop.hidden&&!document.querySelector('.hold:not([hidden])'))document.body.classList.add('idle')")
r("const start=()=>{","""if(ONLINE)window.ROOM.scene={seats:F.length,looks:LOOKS.length,
 set(list){F.forEach((f,i)=>{const m=list.find(m=>m.seat==i);if(m)Object.assign(f,{name:m.name,task:m.task,st:m.status,look:m.look,...LOOKS[m.look]});else Object.assign(f,{name:'',task:'',st:'off',look:i})});if(paused&&baked&&!busy)frame(0)},wake};
const start=()=>{""")
open(p,'w').write(s)
