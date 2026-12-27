// Coureurs épinglés : la même liste « Comparer les coureurs » dans chaque onglet, gardée dans le navigateur.
import {esc,nom,parId} from './commun.js';
import {boutonFiche} from './fiche-coureur.js';
import {T,DP} from './langue.js';
const KEY='epingles-v1',vues=[];
let ids=[];try{const s=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(s))ids=[...new Set(s.map(String))].filter(i=>parId.has(i))}catch{}
// Bouton placé avant le nom du coureur, dans toutes les listes.
const etat=(b,i)=>{const on=ids.includes(i),t=on?T`Retirer de la comparaison`:T`Épingler pour comparer`;b.setAttribute('aria-pressed',on);b.title=t;b.setAttribute('aria-label',t+DP+nom(i))};
export const epingle=i=>{const on=ids.includes(String(i)),t=on?T`Retirer de la comparaison`:T`Épingler pour comparer`;return`<button type="button" class="ep" data-e="${esc(i)}" aria-pressed="${on}" title="${t}" aria-label="${esc(t+DP+nom(i))}"></button>`};
function changer(L){
 const touches=[...new Set([...ids,...L])].filter(i=>ids.includes(i)!==L.includes(i));ids=L;
 try{localStorage.setItem(KEY,JSON.stringify(ids))}catch{}
 for(const v of vues){for(const i of touches){const b=v.ligne(i)?.querySelector('.ep');if(b)etat(b,i)}v.dessiner()}
}
// Écouté avant les listes : toucher l'épingle n'ouvre pas la ligne de mise du coureur.
document.addEventListener('click',e=>{
 const b=e.target.closest?.('.ep');if(!b)return;e.stopPropagation();
 const i=b.dataset.e,cmp=b.closest('.cmp'),rang=cmp?[...cmp.querySelectorAll('.ep')].indexOf(b):0,y=b.getBoundingClientRect().top,R=document.documentElement;
 R.style.overflowAnchor='none';
 changer(ids.includes(i)?ids.filter(x=>x!==i):[...ids,i]);
 if(cmp){const r=cmp.querySelectorAll('.ep');r[Math.min(rang,r.length-1)]?.focus({preventScroll:true})}
 // La liste du haut change de hauteur : la ligne touchée reste sous la souris.
 else scrollBy({top:b.getBoundingClientRect().top-y,behavior:'instant'});
 requestAnimationFrame(()=>requestAnimationFrame(()=>R.style.overflowAnchor=''));
},true);
// Ajoute la liste au-dessus d'une grille, avec les mêmes colonnes et son propre tri.
// colonnes() : [{k:clé, n:titre, t:titre complet, l:largeur, v:valeur de tri ou null, h:cellule, d:sens du premier tri}], le nom en premier.
// plus(i) : autre bouton placé après l'épingle ; ligne(i) : la ligne du coureur dans la grille ; suite() : appelé après chaque dessin.
export function comparateur({avant,grille,colonnes,ligne,suite,plus=()=>''}){
 const D=document.createElement('section');D.className='cmp';D.hidden=true;
 D.innerHTML=`<div class="row"><h2>${T`Comparer les coureurs`}</h2><button type="button" class="vider">${T`Tout retirer`}</button></div><div class="grid"><div class="head"><div class="nm"><table><thead><tr></tr></thead></table></div><div class="win"><table><colgroup></colgroup><thead><tr></tr></thead></table></div></div><div class="body"><div class="nm"><table><tbody></tbody></table></div><div class="scroll"><table><colgroup></colgroup><tbody></tbody></table></div></div></div>`;
 const aller=document.createElement('button');aller.type='button';aller.className='aller';aller.hidden=true;avant.before(D,aller);
 const q=s=>D.querySelector(s),hn=q('.head .nm tr'),hd=q('.win tr'),tn=q('.body .nm tbody'),tb=q('.scroll tbody'),corps=q('.scroll');
 let tri=[['AVG',-1]],tete='',vu='',C=[],haut=false;
 const bouton=()=>{aller.hidden=!ids.length||!haut;aller.textContent=`↑ ${T`Comparer (${ids.length})`}`};
 function dessiner(){
  D.hidden=!ids.length;bouton();if(!ids.length)return;
  C=colonnes();const S=tri.filter(s=>C.some(c=>c.k===s[0]));if(!S.length)S.push(['AVG',-1]);
  const h=C.map(c=>{const on=S[0][0]===c.k,d=S[0][1]>0;return`<th class="${on?'on':''}" aria-sort="${on?(d?'ascending':'descending'):'none'}"><button data-c="${c.k}" title="${c.t||c.n}">${c.n}${on?(d?' ↑':' ↓'):''}</button></th>`}),H=h.join('');
  if(tete!==H){
   tete=H;hn.innerHTML=h[0];hd.innerHTML=h.slice(1).join('');const w=C.slice(1).reduce((a,c)=>a+c.l,0);
   for(const g of D.querySelectorAll('colgroup')){g.innerHTML=C.slice(1).map(c=>`<col style="width:${c.l}px">`).join('');g.parentNode.style.minWidth=w+'px'}
  }
  // Une valeur absente (coureur sans contrat, sans enchère…) passe toujours en dernier.
  const L=[...ids].sort((a,b)=>{for(const[k,d]of S){const c=C.find(c=>c.k===k),x=c.v(a),y=c.v(b);if(x==null||y==null){if((x==null)!==(y==null))return x==null?1:-1;continue}const z=typeof x==='string'?x.localeCompare(y,'fr'):x-y;if(z)return z*d}return parId.get(b)[2]-parId.get(a)[2]||nom(a).localeCompare(nom(b),'fr')});
  const A=L.map(i=>`<tr><td>${epingle(i)}${plus(i)}<span title="${esc(nom(i))}">${C[0].h?.(i)??esc(nom(i))}</span>${boutonFiche(i)}</td></tr>`).join(''),B=L.map(i=>`<tr aria-label="${esc(nom(i))}">${C.slice(1).map(c=>c.h(i)).join('')}</tr>`).join('');
  if(vu!==A+B){vu=A+B;tn.innerHTML=A;tb.innerHTML=B;suite?.()}
 }
 q('.head').addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.c;if(!k)return;const on=e.target.closest('th').classList.contains('on'),d=on?-tri.find(s=>s[0]===k)[1]:C.find(c=>c.k===k).d||-1;tri=[[k,d],...tri.filter(s=>s[0]!==k)].slice(0,4);dessiner();q(`.head [data-c="${k}"]`).focus({preventScroll:true})});
 q('.vider').addEventListener('click',()=>changer([]));
 aller.addEventListener('click',()=>D.scrollIntoView({block:'start'}));
 // Bouton de retour, seulement quand la comparaison est passée au-dessus de l'écran.
 new IntersectionObserver(([e])=>{haut=!e.isIntersecting&&e.boundingClientRect.bottom<=0&&e.boundingClientRect.height>0;bouton()}).observe(D);
 grille(corps,q('.win table'),hd);
 const v={dessiner,ligne};vues.push(v);return v;
}
