// Panneau admin des enchères : lancement, clôture, remise à zéro, corrections et managers titulaires.
import {$,esc,eur,nom,say} from './commun.js';
import {Refus,equipe} from './regles.js';
import {ouvrir,supprimer,retirerMise,phase} from './regles-encheres.js';
import * as base from './base.js';
import {actuel,droits} from './encheres.js';
let E=null,X=null,C=[],stop=null,busy=false;
export function activer(ok){stop?.();stop=null;C=[];$('e-admin').hidden=!ok;droits(ok);if(ok)stop=base.suivreComptes(l=>{C=l;comptes()},()=>{$('g-comptes').innerHTML='<li>La liste des comptes n’est pas accessible : les nouvelles règles ne sont pas encore publiées dans Firebase.</li>'})}
export function etat(e,x){E=e;X=x;if(!$('e-admin').hidden)draw()}
function draw(){
 const n=Object.keys(X?.l||{}).length,on=!!X?.on,lance=on||!!X?.at;
 $('g-lancer').hidden=on||n>0;$('g-regle').hidden=on||n>0;$('g-clore').hidden=!on;$('g-rouvrir').hidden=on||!lance;$('g-zero').hidden=!lance;
 $('g-lancer').textContent=lance?'Lancer de nouvelles enchères':'Lancer les enchères';
 $('g-info').textContent=lance?`Lancées le ${new Date(X.at).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}. ${X.inc?'La mise comprend le salaire de la saison 16.':'Le salaire de la saison 16 s’ajoute à la mise.'}`:'';
 comptes();
}
let vu='';
function comptes(){
 if(!E)return;const T=Object.entries(E.t).sort((a,b)=>a[1].n.localeCompare(b[1].n,'fr'));
 const h=C.sort((a,b)=>!!b.titulaire-!!a.titulaire||(a.n||a.mail).localeCompare(b.n||b.mail,'fr')).map(c=>{const ok=c.titulaire&&E.t[c.t];return`<li><span>${esc(c.n||c.mail)}<small>${esc(c.mail)}</small></span><select data-m="${esc(c.mail)}" class="${ok?'ok':''}" aria-label="Statut de ${esc(c.n||c.mail)}"><option value="">Pas manager</option>${T.map(([i,t])=>`<option value="${esc(i)}" ${ok&&c.t===i?'selected':''}>Titulaire : ${esc(t.n)}</option>`).join('')}</select></li>`}).join('')||'<li>Aucun compte pour l’instant. Chaque joueur apparaît ici dès sa première connexion.</li>';
 if(vu!==h)$('g-comptes').innerHTML=vu=h;
 const o='<option value="">Équipe</option>'+T.map(([i,t])=>`<option value="${esc(i)}">${esc(t.n)}</option>`).join('');if($('g-t').dataset.h!==o){$('g-t').innerHTML=$('g-t').dataset.h=o}
}
async function faire(fn,ok){
 if(busy)return false;busy=true;
 try{say(await fn()||ok);return true}
 catch(e){say(e instanceof Refus?e.message:e?.code==='permission-denied'?'Refusé par Firebase : vérifie que les dernières règles de sécurité y sont publiées.':'Action impossible pour le moment. Vérifie ta connexion, puis réessaie.',1);return false}
 finally{busy=false;vu='';comptes()}
}
const A=$('accord');let repondre=null;
function demander(titre,texte,oui){$('o-titre').textContent=titre;$('o-texte').textContent=texte;$('o-oui').textContent=oui;A.showModal();return new Promise(r=>{repondre=r})}
A.addEventListener('close',()=>{repondre?.(A.returnValue==='oui');A.returnValue=''});
$('g-lancer').addEventListener('click',async()=>{const inc=$('g-inc').value==='1';if(await demander('Lancer les enchères ?',`Les managers titulaires pourront miser tout de suite. ${inc?'Le gagnant paie sa mise, saison 16 comprise.':'Le gagnant paie sa mise plus le salaire de la saison 16.'} L’état actuel des effectifs et des budgets est gardé pour une remise à zéro.`,'Lancer'))faire(()=>base.lancerEncheres(inc))});
$('g-clore').addEventListener('click',async()=>{if(await demander('Clôturer les enchères ?','Plus aucun coureur ne pourra être mis aux enchères. Celles déjà ouvertes continuent, surenchères comprises, jusqu’à 24 heures sans nouvelle mise. Tu pourras rouvrir.','Clôturer'))faire(()=>base.agir((e,_,l,x)=>ouvrir(e,x,false)))});
$('g-rouvrir').addEventListener('click',()=>faire(()=>base.agir((e,_,l,x)=>ouvrir(e,x,true))));
$('g-zero').addEventListener('click',async()=>{
 const n=Object.values(X.l).filter(l=>phase(l,base.horloge())==='cours').length,g=Object.keys(X.l).length-n+Object.keys(X.g).length;
 if(await demander('Tout annuler et remettre à zéro ?',`${n} enchère${n>1?'s':''} en cours et ${g} remportée${g>1?'s':''} seront effacées. Les effectifs et les budgets reviennent à leur état du lancement : les transferts et les budgets modifiés depuis sont annulés aussi. Impossible de revenir en arrière.`,'Tout remettre à zéro'))faire(base.remettreAZero);
});
$('g-comptes').addEventListener('change',e=>{const m=e.target.dataset.m,t=e.target.value,c=C.find(c=>c.mail===m);if(m)faire(()=>base.nommer(m,t),t?`${c?.n||m} est manager titulaire de ${equipe(E,t)}.`:`${c?.n||m} n’est plus manager titulaire.`)});
$('g-ajout').addEventListener('submit',async e=>{e.preventDefault();const m=$('g-m').value.trim().toLowerCase(),t=$('g-t').value;if(m&&t&&await faire(()=>base.nommer(m,t),`${m} est manager titulaire de ${equipe(E,t)}.`))e.target.reset()});
$('f-suppr').addEventListener('click',async()=>{const i=actuel();if(await demander(`Supprimer l’enchère de ${nom(i)} ?`,'Le coureur redevient disponible et l’argent engagé est libéré.','Supprimer'))if(await faire(()=>base.agir((e,_,l,x)=>supprimer(e,x,i))))$('fiche').close()});
$('f-retirer').addEventListener('click',async()=>{const i=actuel(),x=X.l[i];if(await demander(`Retirer la mise de ${equipe(E,x.t)} ?`,`Sa mise de ${eur(x.m)} est effacée. Le manager précédent reprend la tête, avec un nouveau délai de 24 heures.`,'Retirer la mise'))if(await faire(()=>base.agir((e,_,l,y)=>retirerMise(e,y,i,base.horloge()))))$('fiche').close()});
