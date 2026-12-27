// Onglet Liste des coureurs : tous les coureurs de la SEL, sous contrat ou non, avec leur équipe en direct.
import {COUREURS} from './donnees.js';
import {contrat,equipe,fin} from './regles.js';
import {avecMaillot} from './maillots.js';
import {NOTES,PROFILS,esc,plain,nombre as fmt,lettre,teinte,pastille,grille,parId,cache} from './commun.js';
import {T,pl} from './langue.js';
import {boutonFiche} from './fiche-coureur.js';
import {lots} from './lots.js';
import {epingle,comparateur} from './epingles.js';
const $=i=>document.getElementById('c-'+i),vue=document.getElementById('v0');
const D=COUREURS,NOM=1,AVG=2,PRIX=3,FT=18,FC=19,VAINQ=20,ENCH=21,S2='s2',EQ='eq',CT='ct',SANS=T`Sans équipe`,AUX=T`Aux enchères`;
const KEY='coureurs-v3',F=['q','own','fin','price'],DEFAUT=()=>[[AVG,-1],[NOM,1]];
const M=[['AVG',T`Moyenne générale`,AVG],...NOTES.map((s,i)=>[...s,i+4]),['FT',T`Focus Tour`,FT],['FC',T`Focus classique`,FC]];
const C=[[T`Coureur`,NOM],['AVG',AVG,T`Moyenne générale`],[T`Équipe`,EQ],[T`Fin de contrat`,CT],...NOTES.map((s,i)=>[T(s[0]),i+4,s[1]]),[T`Focus Tour`,FT],[T`Focus classique`,FC],[T`Salaire`,PRIX,T`Salaire annuel, et mise minimum aux enchères`],[T`Salaire 2 saisons`,S2],[T`Vainqueur enchère`,VAINQ,T`Dernière enchère connue sur PCM Multi`],[T`Enchère`,ENCH,T`Montant de cette enchère`]];
const W={[EQ]:158,[CT]:62,[AVG]:56,[PRIX]:70,[S2]:84,[VAINQ]:148,[ENCH]:72,[FT]:58,[FC]:72};
let sort=DEFAUT(),rows=[];const el=new Map;
// Équipe et fin de contrat de chaque coureur, vides tant que les effectifs n'ont pas été reçus.
let OU=new Map,recu=false,voulu='';
$('intro').textContent=T`Les ${D.length} coureurs de la SEL, avec leurs notes PCM Multi.`;
$('mins').innerHTML=M.map(([k,n,c])=>c===FT||c===FC?`<label>${n}<select id="c-m${k}"><option value="">${T`Toutes`}</option><option value="5">A</option>${[4,3,2,1].map(v=>`<option value="${v}">${T`${lettre(v)} ou mieux`}</option>`).join('')}</select></label>`:`<label>${T(k)} · ${n}<input id="c-m${k}" type="number" inputmode="numeric" min="50" max="90" placeholder="${T`min.`}"></label>`).join('');
$('pre').insertAdjacentHTML('beforeend',Object.keys(PROFILS).map(p=>`<button data-p="${p}">${T(p)}</button>`).join(''));
const COLS=C.slice(1).map(c=>`<col style="width:${W[c[1]]||44}px">`).join(''),noms=lots($('tn'),36),notes=lots($('tb'),36);$('ht').querySelector('colgroup').innerHTML=COLS;notes.colonnes(COLS);
const val=(r,c)=>c===S2?r[PRIX]*2:c===EQ?OU.get(r)?.[0]||'':c===CT?OU.get(r)?.[1]||0:r[c]??(c===VAINQ?'':0);
const cell=(r,c)=>{const v=val(r,c);return c===NOM?`<td>${epingle(r[0])}<span title="${esc(v)}">${esc(v)}</span>${boutonFiche(r[0])}</td>`:c===EQ?`<td class="${v===SANS||v===AUX?'libre':'qui'}">${OU.get(r)?.[2]?avecMaillot(OU.get(r)[2],v):esc(v)||'…'}</td>`:c===CT?`<td>${v?`<span class="end s${v}">${fin(v)}</span>`:'–'}</td>`:c===VAINQ?`<td>${v?esc(v):'–'}</td>`:c===ENCH?`<td>${v?fmt(v):'–'}</td>`:c===FT||c===FC?`<td>${pastille(v)}</td>`:c===PRIX||c===S2?`<td>${fmt(v)}</td>`:`<td class="${teinte(v)}">${v}</td>`};
const ligne=r=>{if(!el.has(r)){const a=document.createElement('tr'),b=document.createElement('tr');a.innerHTML=cell(r,NOM);b.setAttribute('aria-label',r[NOM]);b.innerHTML=C.slice(1).map(c=>cell(r,c[1])).join('');el.set(r,[a,b])}return el.get(r)};
const champs=()=>[...F,...M.map(m=>'m'+m[0])];
function draw(){
 if(cache('v0',draw))return;
 const mins=M.filter(([k])=>$('m'+k).value!=='').map(([k,,i])=>[i,+$('m'+k).value]);
 M.forEach(([k])=>$('m'+k).classList.toggle('on',$('m'+k).value!==''));
 const q=plain($('q').value).split(/\s+/).filter(Boolean),o=$('own').value,f=$('fin').value,p=$('price').value;
 rows=D.filter(r=>(!o||(o==='-'?[SANS,AUX].includes(val(r,EQ)):val(r,EQ)===o))&&(f===''||val(r,CT)===+f)&&(p===''||r[PRIX]<=+p)&&mins.every(([i,v])=>r[i]>=v)&&q.every(w=>plain(r[NOM]).includes(w)))
 .sort((x,y)=>{for(const[c,d]of sort){const u=val(x,c),v=val(y,c);if(c===CT&&!u!==!v)return u?-1:1;/* sans contrat : toujours en dernier */const z=typeof u==='string'?u.localeCompare(v,'fr'):u-v;if(z)return z*d}return 0});
 const H=C.map(([n,c,t])=>{const on=sort[0][0]===c;return`<th class="${on?'on':''}" aria-sort="${on?(sort[0][1]>0?'ascending':'descending'):'none'}"><button data-c="${c}" title="${t||n}">${n}${on?(sort[0][1]>0?' ↑':' ↓'):''}</button></th>`});
 $('hn').innerHTML=H[0];$('hd').innerHTML=H.slice(1).join('');
 noms.poser(rows.map(r=>ligne(r)[0]));notes.poser(rows.map(r=>ligne(r)[1]));
 $('n').textContent=T`${rows.length} coureur${pl(rows.length)}`;$('none').hidden=rows.length>0;comparaison.dessiner();
 try{localStorage.setItem(KEY,JSON.stringify({f:Object.fromEntries(champs().map(i=>[i,$(i).value])),sort}))}catch{}
}
vue.addEventListener('input',e=>{if(e.target.matches('input,select'))draw()});
$('hs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=[S2,EQ,CT].includes(b.dataset.c)?b.dataset.c:+b.dataset.c,d=sort[0][0]===c?-sort[0][1]:[NOM,PRIX,VAINQ,EQ,CT].includes(c)?1:-1;sort=[[c,d],...sort.filter(s=>s[0]!==c)].slice(0,4);draw();$('hs').querySelector(`[data-c="${c}"]`).focus({preventScroll:true})});
$('pre').addEventListener('click',e=>{const p=PROFILS[e.target.dataset?.p];if(!p)return;M.forEach(([k])=>$('m'+k).value=p[k]??'');const c=M.find(m=>m[0]===Object.keys(p)[0])[2];sort=[[c,-1],...DEFAUT()];draw()});
$('reset').addEventListener('click',()=>{champs().forEach(i=>$(i).value='');sort=DEFAUT();draw()});
$('copy').addEventListener('click',async()=>{
 const t=[C.map(c=>c[0]),...rows.map(r=>C.map(([,c])=>c===CT?(val(r,c)?fin(val(r,c)):''):c===VAINQ?r[c]||'':c===ENCH?r[c]||'':c===FT||c===FC?lettre(r[c]):val(r,c)))].map(r=>r.join('\t')).join('\n');
 try{await navigator.clipboard.writeText(t);$('copy').textContent=T`Copié : ${rows.length} lignes`}catch{$('copy').textContent=T`Copie refusée par le navigateur`}
 setTimeout(()=>$('copy').textContent=T`Copier pour Excel`,2500);
});
grille($('bs'),$('ht'),$('hd'));
const comparaison=comparateur({avant:$('bs').closest('.grid'),grille,ligne:i=>el.get(parId.get(i))?.[0],colonnes:()=>C.map(([n,c,t])=>({k:c===AVG?'AVG':String(c),n,t,l:W[c]||44,d:[NOM,PRIX,VAINQ,EQ,CT].includes(c)?1:-1,v:i=>val(parId.get(i),c)||null,h:c===NOM?null:i=>cell(parId.get(i),c)}))});
if(innerWidth<700)$('det').open=false;
try{const s=JSON.parse(localStorage.getItem(KEY));for(const i of champs())if(s?.f?.[i])$(i).value=s.f[i];voulu=s?.f?.own||'';if(s?.sort?.length&&s.sort.every(x=>C.some(c=>c[1]===x[0])))sort=s.sort}catch{}
draw();
// Appelé à chaque changement d'effectif ou d'enchère. Seules les lignes concernées sont refaites.
export function situer(E,X){
 if(!E)return;let change=!recu;
 for(const r of D){const c=contrat(E,r[0]),n=[c?equipe(E,c.t):X?.l?.[r[0]]?AUX:SANS,c?c.s:0,c?.t],v=OU.get(r);if(!v||n.some((x,k)=>x!==v[k])){OU.set(r,n);el.delete(r);change=true}}
 const N=Object.values(E.t).map(t=>t.n).sort((a,b)=>a.localeCompare(b,'fr')),h=`<option value="">${T`Toutes`}</option><option value="-">${SANS}</option>`+N.map(n=>`<option>${esc(n)}</option>`).join(''),w=$('own');
 if(w.dataset.h!==h){const v=recu?w.value:w.value||voulu;w.innerHTML=w.dataset.h=h;w.value=v==='-'||N.includes(v)?v:'';change=true}
 recu=true;if(!change)return;
 const n=D.filter(r=>OU.get(r)[1]).length;$('intro').textContent=T`Les ${D.length} coureurs de la SEL : ${n} sous contrat, ${D.length-n} sans équipe.`;draw();
}
