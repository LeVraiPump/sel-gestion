// Résultats inventés pour la version d'essai : quelques courses jouées par les coureurs sous contrat, au plus fort et au hasard. Toujours les mêmes d'une fabrication à l'autre.
import {COUREURS} from '../js/donnees.js';
import {COURSES} from '../js/courses.js';
import {poser,resumer} from '../js/regles-uci.js';
let g=20260101;const alea=()=>{g=(g*1664525+1013904223)%4294967296;return g/4294967296};
const NOTE=Object.fromEntries(['PLA','MON','MM','VAL','CLM','PRL','PAV','SPR','ACC','DES','BAR','END','RES','REC'].map((n,i)=>[n,i+4]));
// Course, puis la note qui compte à chaque étape (« = » : chrono par équipes).
const JOUEES=[[294,'SPR VAL SPR CLM MM SPR'],[43,'VAL'],[133,'SPR SPR = VAL MM SPR MON VAL'],[77,'SPR'],[4,'PAV'],[25,'SPR VAL SPR SPR = MON SPR VAL SPR MON MM SPR CLM MON MM SPR MON MON SPR CLM SPR']];
const heure=s=>`${Math.floor(s/3600)}h${String(Math.floor(s/60)%60).padStart(2,'0')}'${String(s%60).padStart(2,'0')}`,ecart=s=>s?`+ ${s>=60?Math.floor(s/60)+"'"+String(s%60).padStart(2,'0'):s}`:'s.t.';
export function inventer(depart){
 const E={...depart,m:{}},docs={},c={};let at=Date.UTC(2026,11,1);
 for(const [id,plan] of JOUEES){
  const [,n,k,nb]=COURSES.find(x=>x[0]===id),L=COUREURS.filter(r=>depart.r[r[0]]).map(r=>({r,s:0,p:0,m:0}));let C=null;
  plan.split(' ').forEach((note,j)=>{
   const eq=note==='=',f=x=>eq?0:(x.r[NOTE[note]]-60)*(note==='MON'?1.6:1)+alea()*9,j0=L.map(x=>({x,f:f(x)}));
   if(eq){const T={};for(const o of j0)T[depart.r[o.x.r[0]][0]]??=alea()*20;for(const o of j0)o.f=T[depart.r[o.x.r[0]][0]]}
   j0.sort((a,b)=>b.f-a.f);
   j0.forEach((o,r)=>{o.d=Math.round((j0[0].f-o.f)*(note==='MON'?14:note==='SPR'?0:note==='CLM'||eq?4:3));o.x.s+=o.d;if(!eq){o.x.p+=[20,17,15,13,11,10,9,8,7,6,5,4,3,2,1][r]||0;if(note[0]==='M'||note==='VAL')o.x.m+=[12,9,7,5,3,2,1][r]||0}});
   const l=(A,v)=>A.map((x,r)=>({i:String(x.r[0]),n:x.r[1],q:'',v:v(x,r)})),G=[...L].sort((a,b)=>a.s-b.s),r={e:l(j0.map(o=>o.x),(_,q)=>q?j0[q].d===j0[q-1].d?'s.t.':ecart(j0[q].d):heure(14000+Math.round(alea()*4000)))};
   if(nb>1)Object.assign(r,{g:l(G,(x,q)=>q?ecart(x.s-G[0].s):heure(15000*(j+1)+x.s)),p:l(L.filter(x=>x.p).sort((a,b)=>b.p-a.p),x=>String(x.p)),m:l(L.filter(x=>x.m).sort((a,b)=>b.m-a.m),x=>String(x.m))});
   C=poser(C,{course:String(id),n,k,nb,etape:j+1,ti:'',x:eq,r,capture:false},E,at+=864e5);
  });
  docs['resultats/'+id]=C;c[id]=resumer(C);
 }
 docs['public/uci']={s:16,c};return docs;
}
