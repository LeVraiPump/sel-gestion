// Onglet Effectifs : lecture seule, visible par tous, budgets totaux compris. Ne reçoit pas l'historique.
import {$,NOTES,esc,eur,nom,parId,teinte,pastille,titreTri,grille,cache} from './commun.js';
import {T,pl} from './langue.js';
import {avecMaillot} from './maillots.js';
import {boutonFiche} from './fiche-coureur.js';
import {lots} from './lots.js';
import {epingle,comparateur} from './epingles.js';
import {bilan,club,libelle,depuisPublic,fin} from './regles.js';
const FIN='fin',K=[[T`Coureur`,1],['AVG',2,T`Moyenne générale`,56],...NOTES.map((s,i)=>[T(s[0]),i+4,s[1],42]),[T`Focus Tour`,18,'',58],[T`Focus classique`,19,'',72],[T`Salaire`,3,'',84],[T`Fin de contrat`,FIN,'',76]];
let dettes=null,P=null,choisir=null,rs=[2,-1],opts='';
const COLS=K.slice(1).map(c=>`<col style="width:${c[3]}px">`).join(''),noms=lots($('rn')),notes=lots($('rb'));$('ht').querySelector('colgroup').innerHTML=COLS;notes.colonnes(COLS);
const cell=(x,s,c)=>c===FIN?`<td><span class="end s${s}">${fin(s)}</span></td>`:c===3?`<td>${eur(x[3])}</td>`:c>17?`<td>${pastille(x[c])}</td>`:`<td class="${teinte(x[c])}">${x[c]}</td>`;
const cmp=(x,y)=>typeof x==='string'?x.localeCompare(y,'fr'):x-y;
// p = document public ; clic = action d'un admin sur un coureur, absente pour les joueurs.
// d = dettes déjà doublées {équipe: true} une fois les enchères terminées, sinon null.
export function effectifs(p,d){P=p;dettes=d;draw()}
export function auClic(f){choisir=f;draw()}
function draw(){
 $('rosters').hidden=!P;if(!P)return;$('v2msg').textContent='';if(cache('v2',draw))return;
 const E=depuisPublic(P),B0=bilan(E).sort((a,b)=>club(E,a.id).localeCompare(club(E,b.id),'fr'));
 const o=`<option value="">${T`Toutes les équipes`}</option>`+B0.map(t=>`<option value="${esc(t.id)}">${esc(libelle(E,t.id))}</option>`).join('');
 if(opts!==o){const v=$('who').value;$('who').innerHTML=opts=o;$('who').value=P.t[v]?v:''}
 const h=K.map(([n,c,l])=>titreTri(c,n,l,rs[0]===c?rs[1]:0));
 $('hn').innerHTML=h[0];$('h2').innerHTML=h.slice(1).join('');
 const w=$('who').value,get=(x,s)=>rs[0]===FIN?s:x[rs[0]],GA=[],GB=[];
 for(const t of B0.filter(t=>!w||t.id===w)){
  const l=t.l.map(i=>[parId.get(i),P.r[i][1],i]).filter(x=>x[0]).sort((a,b)=>cmp(get(a[0],a[1]),get(b[0],b[1]))*rs[1]||b[0][2]-a[0][2]||cmp(a[0][1],b[0][1]));
  let A=`<tr class="t"><td>${avecMaillot(t.id,t.n)}</td></tr>`;
  let B=`<tr class="t"><td colspan="${K.length-1}">${club(E,t.id)===t.n?'':`<span class="large"><b>${esc(club(E,t.id))}</b> · </span>`}${t.b===null?'':`<b class="${t.b<0?'need':''}">${T`Budget total ${eur(t.b)}`}${t.b<0&&dettes?` (${dettes[t.id]?T`dette doublée`:T`dette à doubler`})`:''}</b> · `}${T`${t.c} coureur${pl(t.c)} · salaires ${eur(l.reduce((a,x)=>a+x[0][3],0))} · ${l.filter(x=>x[1]===2).length} en S16, ${l.filter(x=>x[1]===3).length} en S17`}${t.need?` · ${T`${t.need} à recruter`}`:''}</td></tr>`;
  for(const [x,s,i] of l){const n=esc(x[1]);A+=`<tr data-r="${esc(i)}"><td>${epingle(i)}${choisir?`<button data-r="${esc(i)}" title="${n}">${n}</button>`:`<span title="${n}">${n}</span>`}${boutonFiche(i)}</td></tr>`;B+=`<tr aria-label="${n}">${K.slice(1).map(c=>cell(x,s,c[1])).join('')}</tr>`}
  // Un lot par équipe : une ligne de titre de 52 pixels, puis 36 par coureur.
  const h=52+36*l.length;GA.push({html:A,h});GB.push({html:B,h});
 }
 noms.ecrire(GA);notes.ecrire(GB);
 comparaison.dessiner();
}
$('who').addEventListener('change',draw);
$('hs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c===FIN?FIN:+b.dataset.c;rs=[c,rs[0]===c?-rs[1]:c===1||c===FIN?1:-1];draw();$('hs').querySelector(`[data-c="${c}"]`).focus({preventScroll:true})});
$('rn').addEventListener('click',e=>{const b=e.target.closest('button[data-r]');if(b)choisir?.(b.dataset.r)});
grille($('bs'),$('ht'),$('h2'));
// Ici l'équipe n'a pas de colonne : dans la comparaison, son maillot est devant le nom.
const comparaison=comparateur({avant:$('bs').closest('.grid'),grille,ligne:i=>$('rn').querySelector(`tr[data-r="${i}"]`),colonnes:()=>K.map(([n,c,t,l])=>({k:c===2?'AVG':String(c),n,t,l,d:c===1||c===FIN?1:-1,v:i=>c===FIN?P?.r[i]?.[1]??null:parId.get(i)[c],h:c===1?i=>P?.r[i]?avecMaillot(P.r[i][0],nom(i)):esc(nom(i)):i=>c===FIN&&!P?.r[i]?'<td>–</td>':cell(parId.get(i),P?.r[i]?.[1],c)}))});
