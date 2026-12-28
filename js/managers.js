// Managers titulaires, dans l'onglet Suivi : relie un compte à une équipe, qui peut en avoir plusieurs. Statut propre au compte, utilisé par les enchères.
import {$,esc} from './commun.js';
import {T} from './langue.js';
import {equipe} from './regles.js';
import {reglage} from './regles-pcm.js';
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
// Nom de l'équipe dans le jeu, sinon celui du joueur.
const club=t=>reglage(E,t).nom||equipe(E,t),nomDe=c=>c.n||c.mail;
function comptes(){
 if(!E)return;const L=Object.keys(E.t).map(t=>[t,club(t)]).sort((a,b)=>a[1].localeCompare(b[1],'fr'));
 // Une équipe peut avoir plusieurs managers. Celles qui en ont déjà un sont rangées à part, en bas du menu, avec son nom.
 const gere=(t,sauf)=>C.filter(c=>c!==sauf&&c.titulaire&&c.t===t).map(nomDe).join(', ');
 const menu=(c,texte)=>{
  const ok=c?.titulaire&&E.t[c.t],o=(t,s)=>`<option value="${esc(t)}" ${ok&&c.t===t?'selected':''}>${s}</option>`,pris=L.filter(([t])=>!(ok&&c.t===t)&&gere(t,c));
  return L.filter(x=>!pris.includes(x)).map(([t,n])=>o(t,texte(esc(n)))).join('')+(pris.length?`<optgroup label="${T`Ont déjà un manager`}">${pris.map(([t,n])=>o(t,T`${texte(esc(n))} (avec ${esc(gere(t,c))})`)).join('')}</optgroup>`:'');
 };
 const h=C.sort((a,b)=>!!b.titulaire-!!a.titulaire||nomDe(a).localeCompare(nomDe(b),'fr')).map(c=>{const ok=c.titulaire&&E.t[c.t],duo=ok&&gere(c.t,c);return`<li><span>${esc(nomDe(c))}<small>${esc(c.mail)}</small>${duo?`<small>${T`Gère l’équipe avec ${esc(duo)}`}</small>`:''}</span><select data-m="${esc(c.mail)}" class="${ok?'ok':''}" aria-label="${T`Statut de ${esc(nomDe(c))}`}"><option value="">${T`Pas manager`}</option>${menu(c,n=>T`Titulaire : ${n}`)}</select></li>`}).join('')||`<li>${T`Aucun compte pour l’instant. Chaque joueur apparaît ici dès sa première connexion.`}</li>`;
 if(vu!==h)$('g-comptes').innerHTML=vu=h;
 const o=`<option value="">${T`Équipe`}</option>`+menu(null,n=>n);if($('g-t').dataset.h!==o){const v=$('g-t').value;$('g-t').innerHTML=$('g-t').dataset.h=o;$('g-t').value=E.t[v]?v:''}
}
$('g-comptes').addEventListener('change',e=>{const m=e.target.dataset.m,t=e.target.value,c=C.find(c=>c.mail===m);if(m)nommer(m,t,t?T`${c?.n||m} est manager titulaire de ${club(t)}.`:T`${c?.n||m} n’est plus manager titulaire.`)});
$('g-ajout').addEventListener('submit',async e=>{e.preventDefault();const m=$('g-m').value.trim().toLowerCase(),t=$('g-t').value;if(m&&t&&await faire(()=>base.nommer(m,t),T`${m} est manager titulaire de ${club(t)}.`))e.target.reset()});
// En cas d'échec, la liste revient au statut enregistré.
const nommer=async(m,t,ok)=>{if(!await faire(()=>base.nommer(m,t),ok)){vu='';comptes()}};
