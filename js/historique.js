// Historique public, dans l'onglet Effectifs : transferts, puis enchères une fois qu'elles sont toutes terminées. Lu seulement quand on l'ouvre.
import {$,esc,eur,nom,plain,cles} from './commun.js';
import {T,LOC} from './langue.js';
import {avecEquipe} from './maillots.js';
import {boutonFiche} from './fiche-coureur.js';
import {fin} from './regles.js';
import {visibles} from './regles-historique.js';
import * as base from './base.js';
const PAGE=60;
let E=null,X=null,H=null,ouvert=false,lu=false,sorte='tous',max=PAGE;
export function etat(e,x){E=e;X=x;draw()}
// Le maillot reste sur la ligne de son équipe, et la flèche devant l'équipe d'arrivée.
const equipe=(t,n,avant='')=>`<span class="h-eq">${avant}${E.t[t]?avecEquipe(E,t):`<span class="club">${esc(t?n||'–':T`Sans équipe`)}</span>`}</span>`;
const coureur=(i,chemin,contrat)=>`<div class="h-c"><b>${esc(nom(i))}</b>${boutonFiche(i)}<span class="h-de">${chemin}</span>${contrat?`<small>${contrat}</small>`:''}</div>`;
const contrat=(s,e)=>e?T`Contrat prolongé jusqu’en ${fin(s)} : ${eur(e)} de salaire en plus`:T`Contrat jusqu’en ${fin(s)}`;
function transfert(l){
 const de=[l.f,l.fn],vers=[l.t,l.tn],va=(a,b)=>equipe(...a)+equipe(...b,'<i>→</i>'),m=l.p-(l.e||0);
 return coureur(l.r,va(de,vers),l.t?contrat(l.s,l.e):'')+(l.r2?coureur(l.r2,va(vers,de),contrat(l.s2,l.e2)):'')
  +`<strong>${!l.t?T`Libéré`:m?eur(m):l.r2?T`Échange`:T`Gratuit`}${m&&l.r2?`<small>${T`payés par ${esc(E.t[l.t]?.n||l.tn)}`}</small>`:''}</strong>`;
}
function enchere(l){
 const o=Object.entries(l.o||{}).sort((a,b)=>b[1]-a[1]);
 return coureur(l.r,equipe(l.t,l.tn),T`Contrat jusqu’en ${fin(l.s)}`+' · '+T`${eur(l.e||0)} de salaire en plus de la mise`)+`<strong>${eur(l.p-(l.e||0))}<small>${T`aux enchères`}</small></strong>`
  +(o.length>1?`<details><summary>${T`${o.length} équipes ont misé`}</summary><ol>${o.map(([t,m])=>`<li><span>${equipe(t)}</span><b>${eur(m)}</b></li>`).join('')}</ol></details>`:o.length?`<small class="h-seul">${T`Aucune autre équipe n’a misé.`}</small>`:'');
}
const attribution=l=>coureur(l.r,equipe(l.t,l.tn),T`Contrat jusqu’en ${fin(l.s)}`+' · '+T`${eur(l.e||0)} de salaire en plus`)+`<strong>${eur(l.p-(l.e||0))}<small>${T`attribué par un admin`}</small></strong>`;
const sorteDe=l=>l.k==='enchere'||l.k==='attribution'?'encheres':'transferts';
function draw(){
 if(!ouvert||!E||!H)return;
 const tout=visibles(H,X,base.horloge()),encheres=tout.some(l=>l.k==='enchere');$('h-sortes').hidden=!encheres;if(!encheres)sorte='tous';
 for(const b of $('h-sortes').children)b.setAttribute('aria-pressed',b.dataset.v===sorte);
 const w=$('who').value,q=plain($('h-q').value).split(/\s+/).filter(Boolean),L=tout.filter(l=>(sorte==='tous'||sorteDe(l)===sorte)&&(!w||l.f===w||l.t===w)&&(!q.length||[l.r,l.r2].some(i=>i&&q.every(m=>(cles.get(i)||'').includes(m)))));
 let jour='',h='';
 for(const l of L.slice(0,max)){
  const j=new Date(l.at).toLocaleDateString(LOC,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  if(j!==jour){h+=`${jour?'</ul>':''}<h3>${j}</h3><ul>`;jour=j}
  h+=`<li>${l.k==='enchere'?enchere(l):l.k==='attribution'?attribution(l):transfert(l)}</li>`;
 }
 if(jour)h+='</ul>';
 // Rien n'est réécrit si rien n'a changé : le détail d'une enchère reste ouvert.
 if($('h-liste').dataset.h!==h)$('h-liste').innerHTML=$('h-liste').dataset.h=h;
 $('h-etat').textContent=L.length?'':tout.length?T`Aucun mouvement ne correspond à ta recherche.`:T`Aucun transfert pour l’instant.`;
 $('h-plus').hidden=L.length<=max;
}
$('h-vues').addEventListener('click',e=>{
 const v=e.target.dataset.v;if(!v)return;ouvert=v==='historique';
 for(const b of $('h-vues').children)b.setAttribute('aria-pressed',b.dataset.v===v);
 $('h-effectifs').hidden=ouvert;$('h-corps').hidden=!ouvert;
 if(ouvert&&!lu){lu=true;base.suivreHistorique(m=>{H=m;draw()},()=>{lu=false;$('h-etat').textContent=T`L’historique n’est pas accessible pour le moment. Recharge la page.`})}
 draw();
});
const refaire=()=>{max=PAGE;draw()};
$('h-sortes').addEventListener('click',e=>{const v=e.target.dataset.v;if(v){sorte=v;refaire()}});
$('h-q').addEventListener('input',refaire);$('who').addEventListener('change',refaire);
$('h-plus').addEventListener('click',()=>{max+=PAGE;draw()});
