// Panneau admin des enchères : lancement, clôture, remise à zéro et corrections.
import {$,eur,nom} from './commun.js';
import {equipe} from './regles.js';
import {faire} from './actions.js';
import {ouvrir,supprimer,retirerMise,phase} from './regles-encheres.js';
import * as base from './base.js';
import {actuel,droits} from './encheres.js';
let E=null,X=null;
export function activer(ok){$('e-admin').hidden=!ok;droits(ok);if(ok)draw()}
export function etat(e,x){E=e;X=x;if(!$('e-admin').hidden)draw()}
function draw(){
 const n=Object.keys(X?.l||{}).length,on=!!X?.on,lance=on||!!X?.at;
 $('g-lancer').hidden=on||n>0;$('g-regle').hidden=on||n>0;$('g-clore').hidden=!on;$('g-rouvrir').hidden=on||!lance;$('g-zero').hidden=!lance;
 $('g-lancer').textContent=lance?'Lancer de nouvelles enchères':'Lancer les enchères';
 $('g-info').textContent=lance?`Lancées le ${new Date(X.at).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}. ${X.inc?'La mise comprend le salaire de la saison 16.':'Le salaire de la saison 16 s’ajoute à la mise.'}`:'';
}
const A=$('accord');let repondre=null;
function demander(titre,texte,oui){$('o-titre').textContent=titre;$('o-texte').textContent=texte;$('o-oui').textContent=oui;A.showModal();return new Promise(r=>{repondre=r})}
A.addEventListener('close',()=>{repondre?.(A.returnValue==='oui');A.returnValue=''});
$('g-lancer').addEventListener('click',async()=>{const inc=$('g-inc').value==='1';if(await demander('Lancer les enchères ?',`Les managers titulaires pourront miser tout de suite. ${inc?'Le gagnant paie sa mise, saison 16 comprise.':'Le gagnant paie sa mise plus le salaire de la saison 16.'}`,'Lancer'))faire(()=>base.lancerEncheres(inc))});
$('g-clore').addEventListener('click',async()=>{if(await demander('Clôturer les enchères ?','Plus aucun coureur ne pourra être mis aux enchères. Celles déjà ouvertes continuent, surenchères comprises, jusqu’à 24 heures sans nouvelle mise. Tu pourras rouvrir.','Clôturer'))faire(()=>base.agir((e,_,l,x)=>ouvrir(e,x,false)))});
$('g-rouvrir').addEventListener('click',()=>faire(()=>base.agir((e,_,l,x)=>ouvrir(e,x,true))));
$('g-zero').addEventListener('click',async()=>{
 const n=Object.values(X.l).filter(l=>phase(l,base.horloge())==='cours').length,g=Object.keys(X.l).length-n+Object.keys(X.g).length;
 if(await demander('Tout annuler et remettre à zéro ?',`${n} enchère${n>1?'s':''} en cours et ${g} remportée${g>1?'s':''} seront effacées. Les managers sont remboursés et les coureurs remportés redeviennent disponibles. Les transferts sont gardés, sauf ceux d’un coureur remporté pendant ces enchères. Impossible de revenir en arrière.`,'Tout remettre à zéro'))faire(base.remettreAZero);
});
$('f-suppr').addEventListener('click',async()=>{const i=actuel();if(await demander(`Supprimer l’enchère de ${nom(i)} ?`,'Le coureur redevient disponible et l’argent engagé est libéré.','Supprimer'))if(await faire(()=>base.agir((e,_,l,x)=>supprimer(e,x,i))))$('fiche').close()});
$('f-retirer').addEventListener('click',async()=>{const i=actuel(),x=X.l[i];if(await demander(`Retirer la mise de ${equipe(E,x.t)} ?`,`Sa mise de ${eur(x.m)} est effacée. Le manager précédent reprend la tête, avec un nouveau délai de 24 heures.`,'Retirer la mise'))if(await faire(()=>base.agir((e,_,l,y)=>retirerMise(e,y,i,base.horloge()))))$('fiche').close()});
