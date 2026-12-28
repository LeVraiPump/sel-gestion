// Managers titulaires, dans l'onglet Suivi : relie un compte à une équipe, qui peut en avoir plusieurs. Statut propre au compte, utilisé par les enchères.
import {$,esc} from './commun.js';
import {T} from './langue.js';
import {Refus,club as clubDe} from './regles.js';
import {managersDe,pseudos,attribuer,surnommer} from './regles-managers.js';
import {faire} from './actions.js';
import * as base from './base.js';
// E = état des admins : lui seul contient le nom des équipes dans le jeu.
let E=null,C=[],stop=null;
export function activer(ok){
 stop?.();stop=null;C=[];$('managers').hidden=!ok;if(!ok){vu='';$('g-comptes').textContent='';return}
 stop=base.suivreComptes(l=>{C=l;comptes()},()=>{$('g-comptes').innerHTML=`<li>${T`La liste des comptes n’est pas accessible : les nouvelles règles ne sont pas encore publiées dans Firebase.`}</li>`});
}
export function etat(e){E=e;if(stop)comptes()}
let vu='';
const club=t=>clubDe(E,t),nomDe=c=>c.n||c.mail,surnom=c=>c.titulaire&&E.t[c.t]?pseudos(E.t[c.t].n,managersDe(C,c.t))[c.mail]:'',appeler=c=>surnom(c)||nomDe(c);
function comptes(){
 if(!E)return;const L=Object.keys(E.t).map(t=>[t,club(t)]).sort((a,b)=>a[1].localeCompare(b[1],'fr'));
 // Une équipe peut avoir plusieurs managers. Celles qui en ont déjà un sont rangées à part, en bas du menu, avec son nom.
 const gere=(t,sauf)=>C.filter(c=>c!==sauf&&c.titulaire&&c.t===t).map(appeler).join(', ');
 const menu=(c,texte)=>{
  const ok=c?.titulaire&&E.t[c.t],o=(t,s)=>`<option value="${esc(t)}" ${ok&&c.t===t?'selected':''}>${s}</option>`,pris=L.filter(([t])=>!(ok&&c.t===t)&&gere(t,c));
  return L.filter(x=>!pris.includes(x)).map(([t,n])=>o(t,texte(esc(n)))).join('')+(pris.length?`<optgroup label="${T`Ont déjà un manager`}">${pris.map(([t,n])=>o(t,T`${texte(esc(n))} (avec ${esc(gere(t,c))})`)).join('')}</optgroup>`:'');
 };
 const h=C.sort((a,b)=>!!b.titulaire-!!a.titulaire||nomDe(a).localeCompare(nomDe(b),'fr')).map(c=>{const ok=c.titulaire&&E.t[c.t],duo=ok&&gere(c.t,c);return`<li><span>${esc(nomDe(c))}<small>${esc(c.mail)}</small>${duo?`<small>${T`Gère l’équipe avec ${esc(duo)}`}</small>`:''}</span>${ok?`<input data-p="${esc(c.mail)}" value="${esc(surnom(c))}" maxlength="40" placeholder="${T`Pseudo`}" aria-label="${T`Pseudo de ${esc(nomDe(c))}`}" autocomplete="off" spellcheck="false">`:''}<select data-m="${esc(c.mail)}" class="${ok?'ok':''}" aria-label="${T`Statut de ${esc(nomDe(c))}`}"><option value="">${T`Pas manager`}</option>${menu(c,n=>T`Titulaire : ${n}`)}</select></li>`}).join('')||`<li>${T`Aucun compte pour l’instant. Chaque joueur apparaît ici dès sa première connexion.`}</li>`;
 // Un pseudo en cours de saisie n'est pas effacé par une mise à jour venue d'ailleurs.
 if(vu!==h){const f=document.activeElement?.dataset?.p,v=f&&document.activeElement.value;$('g-comptes').innerHTML=vu=h;const i=f&&$('g-comptes').querySelector(`[data-p="${CSS.escape(f)}"]`);if(i){i.value=v;i.focus({preventScroll:true})}}
 const o=`<option value="">${T`Équipe`}</option>`+menu(null,n=>n);if($('g-t').dataset.h!==o){const v=$('g-t').value;$('g-t').innerHTML=$('g-t').dataset.h=o;$('g-t').value=E.t[v]?v:''}
}
$('g-comptes').addEventListener('change',e=>{
 const {m,p}=e.target.dataset,v=e.target.value;
 if(p)return v.trim()?surnommerCompte(p,v):redessiner();
 const c=C.find(c=>c.mail===m);if(m)nommer(m,v,v?T`${c?.n||m} est manager titulaire de ${club(v)}.`:T`${c?.n||m} n’est plus manager titulaire.`);
});
$('g-ajout').addEventListener('submit',async e=>{e.preventDefault();const m=$('g-m').value.trim().toLowerCase(),t=$('g-t').value;if(m&&t&&await nommer(m,t,T`${m} est manager titulaire de ${club(t)}.`))e.target.reset()});
const redessiner=()=>{vu='';comptes()};
// Le compte et le nom de l'équipe changent ensemble. En cas d'échec, la liste revient à ce qui est enregistré.
const enregistrer=async f=>{const ok=await faire(()=>base.agir(f));if(!ok)redessiner();return ok};
const nommer=(m,t,texte)=>enregistrer(N=>({...attribuer(N,C,m,t),texte}));
const surnommerCompte=(m,v)=>enregistrer(N=>{const o=surnommer(N,C,m,v);return{...o,texte:T`Pseudo enregistré : ${o.E.t[C.find(c=>c.mail===m).t].n}.`}});
// Nom de joueur changé dans « Règles, joueurs et budgets » : c'est le pseudo du manager, s'il y en a un.
export function renommer(t,v){
 const L=managersDe(C,t);if(L.length===1)return surnommerCompte(L[0].mail,v);
 return enregistrer(N=>{
  if(!N.t[t])throw new Refus(T`Ce joueur a été retiré.`);if(L.length)throw new Refus(T`Cette équipe a plusieurs managers : change leurs pseudos dans « Managers titulaires ».`);
  N=structuredClone(N);N.t[t].n=v;return{E:N,texte:T`Nom enregistré.`};
 });
}
