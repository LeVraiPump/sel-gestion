import {COUREURS} from './donnees.js';
import {T,DP,LOC,anglais} from './langue.js';
// Les abréviations servent aussi d'identifiants : à afficher avec T(abréviation).
export const NOTES=[['PLA',T`Plaine`],['MON',T`Montagne`],['MM',T`Moy. montagne`],['VAL',T`Vallon`],['CLM',T`Chrono`],['PRL',T`Prologue`],['PAV',T`Pavés`],['SPR',T`Sprint`],['ACC',T`Accélération`],['DES',T`Descente`],['BAR',T`Baroudeur`],['END',T`Endurance`],['RES',T`Résistance`],['REC',T`Récupération`]];
// Les clés servent aussi d'identifiants : à afficher avec T(clé).
export const PROFILS={Grimpeur:{MON:75},Puncheur:{VAL:75,ACC:73,RES:73},Sprinteur:{SPR:76,ACC:75},Pavés:{PAV:75},CLM:{CLM:75},Rouleur:{PLA:75},'Courses par étapes':{MON:76,MM:76,CLM:69,REC:70}};
export const $=i=>document.getElementById(i);
export const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
export const plain=s=>s.toLowerCase().replace(/ø/g,'o').replace(/æ/g,'ae').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export const nombre=v=>v.toLocaleString(LOC);
export const eur=v=>anglais?(v<0?'-€':'€')+nombre(Math.abs(v)):nombre(v)+' €';
// Montant tapé à la main : « 25 000 », « 25.000 » ou « 25,000 ». Refusé (chaîne vide) s'il a des centimes ou autre chose que des chiffres.
export const montant=s=>{const x=s.replace(/[\s€]/g,'');return/^\d[\d.,]*$/.test(x)&&!/[.,]\d{0,2}$/.test(x)?x.replace(/[.,]/g,''):''};
export const parId=new Map(COUREURS.map(r=>[String(r[0]),r]));
// Nom de chaque coureur sans accents ni majuscules, pour les recherches.
export const cles=new Map(COUREURS.map(r=>[String(r[0]),plain(r[1])]));
export const nom=i=>parId.get(String(i))?.[1]||String(i);
export const lettre=v=>'EDCBA'[v-1];
export const teinte=v=>v>=78?'c':v>=75?'b':v>=70?'a':'';
export const pastille=v=>`<span class="f f${v}">${lettre(v)}</span>`;

// Filtres par note minimum : [clé, nom, colonne dans donnees.js], et leurs champs. p = début de leur identifiant.
export const MINIMUMS=[['AVG',T`Moyenne générale`,2],...NOTES.map(([k,n],j)=>[k,n,j+4]),['FT',T`Focus Tour`,18],['FC',T`Focus classique`,19]];
export const champsMinimums=p=>MINIMUMS.map(([k,n,c])=>c>17?`<label>${n}<select id="${p+k}"><option value="">${T`Toutes`}</option><option value="5">A</option>${[4,3,2,1].map(v=>`<option value="${v}">${T`${lettre(v)} ou mieux`}</option>`).join('')}</select></label>`:`<label>${T(k)} · ${n}<input id="${p+k}" type="number" inputmode="numeric" min="50" max="90" placeholder="${T`min.`}"></label>`).join('');
// Titre de colonne qui trie la liste. sens = 1 croissant, -1 décroissant, 0 si la liste est triée autrement.
export const titreTri=(c,n,titre,sens)=>`<th class="${sens?'on':''}" aria-sort="${sens?(sens>0?'ascending':'descending'):'none'}"><button data-c="${c}" title="${titre||n}">${n}${sens?(sens>0?' ↑':' ↓'):''}</button></th>`;
// Petit bouton à deux états placé avant un nom (épingle, marque-page). actif(i) = état du coureur, oui et non = ce que fait le bouton selon cet état.
export function interrupteur(classe,donnee,actif,oui,non){
 const lire=i=>{const on=actif(String(i));return[on,on?oui:non]};
 return{html:i=>{const[on,t]=lire(i);return`<button type="button" class="${classe}" data-${donnee}="${esc(i)}" aria-pressed="${on}" title="${t}" aria-label="${esc(t+DP+nom(i))}"></button>`},
  maj(b,i){const[on,t]=lire(i);b.setAttribute('aria-pressed',on);b.title=t;b.setAttribute('aria-label',t+DP+nom(i))}};
}

// Un onglet caché n'est pas dessiné : il l'est à son ouverture, une seule fois, avec les dernières données.
const attente=new Map;
export const cache=(vue,dessiner)=>{const h=$(vue).hidden;if(h)attente.set(vue,dessiner);return h};
export const reveler=()=>{for(const[v,f]of attente)if(!$(v).hidden){attente.delete(v);f()}};

let tt;
export function say(m,e){
 const M=$('msg'),b=$('toast');M.textContent=m;M.className=e?'err':'';clearTimeout(tt);
 const y=M.getBoundingClientRect();b.hidden=!m||(y.height>0&&y.top>=0&&y.bottom<=innerHeight);
 if(!b.hidden){b.textContent=m;b.className=e?'err':'';tt=setTimeout(()=>b.hidden=true,7000)}
}
// Grille à en-tête collant : le corps défile nativement, l'en-tête suit en CSS (scroll-timeline) ou, à défaut, par script.
export function grille(corps,table,entete){
 const css=CSS.supports('timeline-scope','--x'),suivre=()=>{table.style.transform=`translateX(${-corps.scrollLeft}px)`};
 if(!css)corps.addEventListener('scroll',suivre,{passive:true});
 const R=new ResizeObserver(()=>{table.style.setProperty('--max',corps.scrollWidth-corps.clientWidth);if(!css)suivre()});R.observe(corps);R.observe(corps.firstElementChild);
 entete.addEventListener('focusin',e=>{const b=e.target.getBoundingClientRect(),w=corps.getBoundingClientRect();if(b.left<w.left)corps.scrollLeft-=w.left-b.left;else if(b.right>w.right)corps.scrollLeft+=b.right-w.right});
 corps.closest('.grid').querySelector('.head').addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();corps.scrollLeft+=e.deltaX}},{passive:false});
}
