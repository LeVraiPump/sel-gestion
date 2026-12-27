// Coureurs suivis : un marque-page dans l'onglet Enchères. La liste est gardée dans le navigateur, et dans le compte de la personne connectée.
import {esc,nom} from './commun.js';
import {T,DP} from './langue.js';
import * as base from './base.js';
const KEY='suivis-v1';
// de = compte auquel la liste appartient, vide sans compte. p = changements pas encore enregistrés dans le compte : {coureur: vrai si suivi}.
let ids=[],p={},de='',lie='',stop=null,vue=()=>{};
try{const s=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(s?.ids)){ids=s.ids.map(String);p=s.p||{};de=s.de||''}}catch{}
const garder=()=>{try{localStorage.setItem(KEY,JSON.stringify({ids,p,de}))}catch{}};
export const suivis=()=>ids;
export const auChangement=f=>{vue=f};
const etat=(b,i)=>{const on=ids.includes(i),t=on?T`Ne plus suivre`:T`Suivre ce coureur`;b.setAttribute('aria-pressed',on);b.title=t;b.setAttribute('aria-label',t+DP+nom(i))};
export const marque=i=>{const on=ids.includes(String(i)),t=on?T`Ne plus suivre`:T`Suivre ce coureur`;return`<button type="button" class="mq" data-m="${esc(i)}" aria-pressed="${on}" title="${t}" aria-label="${esc(t+DP+nom(i))}"></button>`};
export const majMarque=(tr,i)=>{const b=tr.querySelector('.mq');if(b.getAttribute('aria-pressed')!==String(ids.includes(i)))etat(b,i)};
function envoyer(){
 const e={...p};if(!lie||!Object.keys(e).length)return;
 // En cas d'échec, les changements restent en attente jusqu'à la prochaine connexion.
 base.marquer(lie,e).then(()=>{for(const i in e)if(p[i]===e[i])delete p[i];garder()},()=>{});
}
// Une personne se connecte ou se déconnecte. Ce qu'elle suivait sans compte s'ajoute à la liste de son compte.
export function relier(mail){
 stop?.();stop=null;lie='';if(!mail)return;
 stop=base.suivreMarques(mail,d=>{
  if(de&&de!==mail)p={};de=mail;
  const S=new Set(Object.keys(d||{}));for(const i in p)p[i]?S.add(i):S.delete(i);
  ids=[...ids.filter(i=>S.has(i)),...[...S].filter(i=>!ids.includes(i))];garder();vue();
  if(!lie){lie=mail;envoyer()}
 // Refusé tant que les nouvelles règles ne sont pas publiées dans Firebase : la liste reste dans le navigateur.
 },()=>{lie=''});
}
// Écouté avant les listes : toucher le marque-page n'ouvre pas la ligne de mise.
document.addEventListener('click',e=>{
 const b=e.target.closest?.('.mq');if(!b)return;e.stopPropagation();
 const i=b.dataset.m,on=!ids.includes(i),cmp=b.closest('.cmp');ids=on?[...ids,i]:ids.filter(x=>x!==i);p[i]=on;garder();vue();envoyer();
 cmp?.querySelector(`.mq[data-m="${i}"]`)?.focus({preventScroll:true});
},true);
