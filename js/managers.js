// Managers titulaires, dans l'onglet Suivi : relie un compte à une équipe. Statut propre au compte, utilisé par les enchères.
import {$,esc} from './commun.js';
import {T} from './langue.js';
import {equipe} from './regles.js';
import {faire} from './actions.js';
import * as base from './base.js';
let E=null,C=[],stop=null;
export function activer(ok){
 stop?.();stop=null;C=[];$('managers').hidden=!ok;if(!ok){vu='';$('g-comptes').textContent='';return}
 stop=base.suivreComptes(l=>{C=l;comptes()},()=>{$('g-comptes').innerHTML=`<li>${T`La liste des comptes n’est pas accessible : les nouvelles règles ne sont pas encore publiées dans Firebase.`}</li>`});
}
export function etat(e){E=e;if(stop)comptes()}
let vu='';
function comptes(){
 if(!E)return;const L=Object.entries(E.t).sort((a,b)=>a[1].n.localeCompare(b[1].n,'fr'));
 // Une équipe attribuée n'est plus proposée que sur la ligne de son manager.
 const prises=new Set(C.filter(c=>c.titulaire).map(c=>c.t)),libres=L.filter(([i])=>!prises.has(i));
 const h=C.sort((a,b)=>!!b.titulaire-!!a.titulaire||(a.n||a.mail).localeCompare(b.n||b.mail,'fr')).map(c=>{const ok=c.titulaire&&E.t[c.t];return`<li><span>${esc(c.n||c.mail)}<small>${esc(c.mail)}</small></span><select data-m="${esc(c.mail)}" class="${ok?'ok':''}" aria-label="${T`Statut de ${esc(c.n||c.mail)}`}"><option value="">${T`Pas manager`}</option>${L.filter(([i])=>!prises.has(i)||ok&&c.t===i).map(([i,t])=>`<option value="${esc(i)}" ${ok&&c.t===i?'selected':''}>${T`Titulaire : ${esc(t.n)}`}</option>`).join('')}</select></li>`}).join('')||`<li>${T`Aucun compte pour l’instant. Chaque joueur apparaît ici dès sa première connexion.`}</li>`;
 if(vu!==h)$('g-comptes').innerHTML=vu=h;
 const o=`<option value="">${T`Équipe`}</option>`+libres.map(([i,t])=>`<option value="${esc(i)}">${esc(t.n)}</option>`).join('');if($('g-t').dataset.h!==o){const v=$('g-t').value;$('g-t').innerHTML=$('g-t').dataset.h=o;$('g-t').value=libres.some(([i])=>i===v)?v:''}
}
$('g-comptes').addEventListener('change',e=>{const m=e.target.dataset.m,t=e.target.value,c=C.find(c=>c.mail===m);if(m)nommer(m,t,t?T`${c?.n||m} est manager titulaire de ${equipe(E,t)}.`:T`${c?.n||m} n’est plus manager titulaire.`)});
$('g-ajout').addEventListener('submit',async e=>{e.preventDefault();const m=$('g-m').value.trim().toLowerCase(),t=$('g-t').value;if(m&&t&&await faire(()=>base.nommer(m,t),T`${m} est manager titulaire de ${equipe(E,t)}.`))e.target.reset()});
// En cas d'échec, la liste revient au statut enregistré.
const nommer=async(m,t,ok)=>{if(!await faire(()=>base.nommer(m,t),ok)){vu='';comptes()}};
