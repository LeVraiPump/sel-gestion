// Onglet Coureurs : liste filtrable des coureurs passés par les enchères.
import {COUREURS} from './donnees.js';
import {NOTES,esc,plain,lettre,teinte,pastille,grille} from './commun.js';
const $=i=>document.getElementById('c-'+i),vue=document.getElementById('v0');
const D=COUREURS.filter(r=>r.length>20),NOM=1,AVG=2,PRIX=3,FT=18,FC=19,VAINQ=20,ENCH=21,S2='s2';
const PROFILS={Grimpeur:{MON:75},Puncheur:{VAL:75,ACC:73,RES:73},Sprinteur:{SPR:76,ACC:75},Pavés:{PAV:75},CLM:{CLM:75},Rouleur:{PLA:75},'Courses par étapes':{MON:76,MM:76,CLM:69,REC:70}};
const fmt=v=>v.toLocaleString('fr-FR'),KEY='coureurs-v2',F=['q','own','price'],DEFAUT=()=>[[AVG,-1],[NOM,1]];
const M=[['AVG','Moyenne générale',AVG],...NOTES.map((s,i)=>[...s,i+4]),['FT','Focus Tour',FT],['FC','Focus classique',FC]];
const C=[['Coureur',NOM],['AVG',AVG,'Moyenne générale'],...NOTES.map((s,i)=>[s[0],i+4,s[1]]),['Focus Tour',FT],['Focus classique',FC],['Prix',PRIX],['Salaire 2 saisons',S2],['Vainqueur enchère',VAINQ],['Enchère',ENCH]];
const W={[AVG]:56,[PRIX]:70,[S2]:84,[VAINQ]:148,[ENCH]:72,[FT]:58,[FC]:72};
let sort=DEFAUT(),rows=[];const el=new Map;
const sans=D.filter(r=>!r[VAINQ]).length;
$('intro').textContent=`${sans} coureurs non remportés aux enchères, plus ${D.length-sans} coureurs déjà remportés, avec leurs notes PCM Multi.`;
$('mins').innerHTML=M.map(([k,n,c])=>c===FT||c===FC?`<label>${n}<select id="c-m${k}"><option value="">Toutes</option><option value="5">A</option>${[4,3,2,1].map(v=>`<option value="${v}">${lettre(v)} ou mieux</option>`).join('')}</select></label>`:`<label>${k} · ${n}<input id="c-m${k}" type="number" inputmode="numeric" min="50" max="90" placeholder="min."></label>`).join('');
$('own').insertAdjacentHTML('beforeend',[...new Set(D.map(r=>r[VAINQ]).filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(o=>`<option>${esc(o)}</option>`).join(''));
$('pre').insertAdjacentHTML('beforeend',Object.keys(PROFILS).map(p=>`<button data-p="${p}">${p}</button>`).join(''));
vue.querySelectorAll('colgroup').forEach(g=>g.innerHTML=C.slice(1).map(c=>`<col style="width:${W[c[1]]||44}px">`).join(''));
const val=(r,c)=>c===S2?r[PRIX]*2:r[c];
const cell=(r,c)=>{const v=val(r,c);return c===NOM?`<td title="${esc(v)}">${esc(v)}</td>`:c===VAINQ?`<td>${v?`<span class="tag">${esc(v)}</span>`:'Sans équipe'}</td>`:c===ENCH?`<td>${v?fmt(v):'–'}</td>`:c===FT||c===FC?`<td>${pastille(v)}</td>`:c===PRIX||c===S2?`<td>${fmt(v)}</td>`:`<td class="${teinte(v)}">${v}</td>`};
const ligne=r=>{if(!el.has(r)){const a=document.createElement('tr'),b=document.createElement('tr');a.innerHTML=cell(r,NOM);b.setAttribute('aria-label',r[NOM]);b.innerHTML=C.slice(1).map(c=>cell(r,c[1])).join('');el.set(r,[a,b])}return el.get(r)};
const champs=()=>[...F,...M.map(m=>'m'+m[0])];
function draw(){
 const mins=M.filter(([k])=>$('m'+k).value!=='').map(([k,,i])=>[i,+$('m'+k).value]);
 M.forEach(([k])=>$('m'+k).classList.toggle('on',$('m'+k).value!==''));
 const q=plain($('q').value).split(/\s+/).filter(Boolean),o=$('own').value,p=$('price').value;
 rows=D.filter(r=>(!o||(o==='-'?!r[VAINQ]:r[VAINQ]===o))&&(p===''||r[PRIX]<=+p)&&mins.every(([i,v])=>r[i]>=v)&&q.every(w=>plain(r[NOM]).includes(w)))
 .sort((x,y)=>{for(const[c,d]of sort){const u=val(x,c),v=val(y,c),z=typeof u==='string'?u.localeCompare(v,'fr'):u-v;if(z)return z*d}return 0});
 const H=C.map(([n,c,t])=>{const on=sort[0][0]===c;return`<th class="${on?'on':''}" aria-sort="${on?(sort[0][1]>0?'ascending':'descending'):'none'}"><button data-c="${c}" title="${t||n}">${n}${on?(sort[0][1]>0?' ↑':' ↓'):''}</button></th>`});
 $('hn').innerHTML=H[0];$('hd').innerHTML=H.slice(1).join('');
 $('tn').replaceChildren(...rows.map(r=>ligne(r)[0]));$('tb').replaceChildren(...rows.map(r=>ligne(r)[1]));
 $('n').textContent=rows.length+(rows.length>1?' coureurs':' coureur');$('none').hidden=rows.length>0;
 try{localStorage.setItem(KEY,JSON.stringify({f:Object.fromEntries(champs().map(i=>[i,$(i).value])),sort}))}catch{}
}
vue.addEventListener('input',e=>{if(e.target.matches('input,select'))draw()});
$('hs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c===S2?S2:+b.dataset.c,d=sort[0][0]===c?-sort[0][1]:[NOM,PRIX,VAINQ].includes(c)?1:-1;sort=[[c,d],...sort.filter(s=>s[0]!==c)].slice(0,4);draw();$('hs').querySelector(`[data-c="${c}"]`).focus({preventScroll:true})});
$('pre').addEventListener('click',e=>{const p=PROFILS[e.target.dataset?.p];if(!p)return;M.forEach(([k])=>$('m'+k).value=p[k]??'');const c=M.find(m=>m[0]===Object.keys(p)[0])[2];sort=[[c,-1],...DEFAUT()];draw()});
$('reset').addEventListener('click',()=>{champs().forEach(i=>$(i).value='');sort=DEFAUT();draw()});
$('copy').addEventListener('click',async()=>{
 const t=[C.map(c=>c[0]),...rows.map(r=>C.map(([,c])=>c===VAINQ?r[c]||'Sans équipe':c===ENCH?r[c]||'':c===FT||c===FC?lettre(r[c]):val(r,c)))].map(r=>r.join('\t')).join('\n');
 try{await navigator.clipboard.writeText(t);$('copy').textContent='Copié : '+rows.length+' lignes'}catch{$('copy').textContent='Copie refusée par le navigateur'}
 setTimeout(()=>$('copy').textContent='Copier pour Excel',2500);
});
grille(vue,$('bs'),$('ht'),$('hd'));
if(innerWidth<700)$('det').open=false;
try{const s=JSON.parse(localStorage.getItem(KEY));for(const i of champs())if(s?.f?.[i])$(i).value=s.f[i];if(s?.sort?.length&&s.sort.every(x=>C.some(c=>c[1]===x[0])))sort=s.sort}catch{}
draw();
