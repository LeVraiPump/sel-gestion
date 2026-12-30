// Panneau admin des enchères : lancement, clôture, remise à zéro et corrections.
import {$,esc,eur,nom} from './commun.js';
import {T,LOC,pl} from './langue.js';
import {avecEquipe} from './maillots.js';
import {equipe,club} from './regles.js';
import {manquants,dettes} from './regles-complements.js';
import {faire} from './actions.js';
import {ouvrir,finir,nouvelleSerie,retirerMise,phase} from './regles-encheres.js';
import {terminees} from './regles-historique.js';
import * as base from './base.js';
import {actuel,correction,completer,donner,droits,fermer,quand} from './encheres.js';
let E=null,X=null;
export function activer(ok){$('e-admin').hidden=!ok;droits(ok);if(ok)draw()}
export function etat(e,x){E=e;X=x;if(!$('e-admin').hidden)draw()}
const enCours=()=>Object.values(X?.l||{}).filter(l=>phase(l,base.horloge())==='cours').length;
function draw(){
 const n=Object.keys(X?.l||{}).length,on=!!X?.on,lance=on||!!X?.at;
 $('g-lancer').hidden=on||n>0;$('g-clore').hidden=!on;$('g-rouvrir').hidden=on||!lance;$('g-zero').hidden=!lance;$('g-stop').hidden=!on&&!enCours();
 $('g-lancer').textContent=lance?T`Lancer de nouvelles enchères`:T`Lancer les enchères`;
 $('g-info').textContent=lance?T`Lancées le ${new Date(X.at).toLocaleString(LOC,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}.`+(terminees(X,base.horloge())&&!X.ouv?' '+T`Tout est terminé : cet onglet n’est plus visible que des admins, et le détail des enchères est dans Effectifs > Historique.`:''):'';
 // Une saisie en cours n'est effacée que si le programme enregistré a changé.
 $('g-ouvl').hidden=on;const p=[on,X?.ouv,X?.ferm].join();if(p!==prevu){prevu=p;$('g-ouv').value=champ(X?.ouv);$('g-ferm').value=champ(X?.ferm)}
 $('g-deplan').hidden=!X?.ouv&&!X?.ferm;
 $('g-prevu').textContent=[X?.ouv&&T`Ouverture prévue le ${quand(X.ouv)}.`,X?.ferm&&T`Fermeture prévue le ${quand(X.ferm)}.`].filter(Boolean).join(' ');
 complements();
}
// Effectifs à compléter, puis dettes à doubler. Le panneau s'ouvre tout seul la première fois qu'il y a quelque chose à faire.
let prevenu=false;
const ecrire=(id,h)=>{if($(id).dataset.h!==h)$(id).innerHTML=$(id).dataset.h=h};
function complements(){
 const fini=!!E&&terminees(X,base.horloge());$('g-compl').hidden=!fini;if(!fini){prevenu=false;return}
 const L=manquants(E,X),D=dettes(E,X),n=L.reduce((a,x)=>a+x.n,0),faites=Object.keys(X.dettes||{}).filter(t=>E.t[t]);
 $('g-cp-info').textContent=n?T`Il manque ${n} coureur${pl(n)}. Choisis une équipe, puis touche un coureur disponible : elle paie la mise minimum et le salaire d’une saison, même si son budget devient négatif.`:T`Tous les effectifs ont au moins ${E.g.min} coureurs.`;
 ecrire('g-cp-liste',L.map(x=>`<li><span>${avecEquipe(E,x.t)}<small>${x.c} / ${E.g.min} · ${T`budget ${eur(x.b)}`}</small></span><button data-t="${esc(x.t)}">${T`Choisir un coureur`}</button></li>`).join(''));
 $('g-dettes').hidden=!D.length&&!faites.length;$('g-dt-ok').hidden=!D.length;$('g-dt-ok').disabled=n>0;
 $('g-dt-info').textContent=!D.length?T`Dettes déjà doublées. Pour revenir en arrière, annule le mouvement dans Suivi > Historique > Budgets.`:n?T`⚠ Budget négatif. La dette sera doublée une fois tous les effectifs complets.`:T`⚠ Budget négatif : la dette est à doubler, une seule fois.`;
 ecrire('g-dt-liste',(D.length?D.map(x=>[x.t,`${eur(x.b)} → ${eur(2*x.b)}`]):faites.map(t=>[t,eur(E.t[t].b)])).map(([t,s])=>`<li><span>${avecEquipe(E,t)}</span><b>${s}</b></li>`).join(''));
 if(!prevenu&&(L.length||D.length)){prevenu=true;$('e-admin').open=true}
}
$('g-cp-liste').addEventListener('click',e=>{const t=e.target.dataset.t;if(t)completer(t)});
$('f-attr').addEventListener('submit',async e=>{
 e.preventDefault();const {t,i,b}=donner();
 if(b<0&&!await demander(T`Passer ${club(E,t)} en budget négatif ?`,T`Avec ${nom(i)}, son budget passe à ${eur(b)}. À la fin des attributions, cette dette sera doublée : ${eur(2*b)}. Tu pourras annuler dans Suivi.`,T`Attribuer quand même`))return;
 if(await faire(()=>base.attribuerCoureur(t,i))&&actuel()===i)fermer();
});
$('g-dt-ok').addEventListener('click',async()=>{
 const D=dettes(E,X);if(await demander(T`Doubler les dettes ?`,D.map(x=>`${club(E,x.t)} : ${eur(x.b)} → ${eur(2*x.b)}`).join(', ')+'. '+T`Tu pourras annuler dans Suivi.`,T`Doubler les dettes`))faire(()=>base.doublerDettes());
});
// Les champs de date sont à l'heure de l'appareil.
let prevu='';
const champ=a=>a?new Date(a-new Date(a).getTimezoneOffset()*6e4).toISOString().slice(0,16):'',heure=id=>$(id).value?new Date($(id).value).getTime():0;
$('g-plan').addEventListener('submit',async e=>{
 e.preventDefault();const ouv=X?.on?0:heure('g-ouv'),ferm=heure('g-ferm');
 if(ouv&&X?.at&&nouvelleSerie(X,base.horloge())&&!await demander(T`Programmer de nouvelles enchères ?`,T`Les précédentes sont terminées. À l’ouverture, la liste « Remportées » repart de zéro. Les coureurs déjà remportés restent dans leur équipe.`,T`Programmer`))return;
 faire(()=>base.programmerEncheres(ouv,ferm));
});
$('g-deplan').addEventListener('click',()=>faire(()=>base.programmerEncheres(0,0)));
const A=$('accord');let repondre=null;
export function demander(titre,texte,oui){$('o-titre').textContent=titre;$('o-texte').textContent=texte;$('o-oui').textContent=oui;A.showModal();return new Promise(r=>{repondre=r})}
A.addEventListener('close',()=>{repondre?.(A.returnValue==='oui');A.returnValue=''});
$('g-lancer').addEventListener('click',async()=>{if(await demander(T`Lancer les enchères ?`,T`Les managers titulaires pourront miser tout de suite.`,T`Lancer`))faire(()=>base.lancerEncheres())});
$('g-clore').addEventListener('click',async()=>{if(await demander(T`Clôturer les enchères ?`,T`Plus aucun coureur ne pourra être mis aux enchères. Celles déjà ouvertes continuent, surenchères comprises, jusqu’à 24 heures sans nouvelle mise. Une fois la dernière terminée et les contrats choisis, cet onglet disparaît pour les joueurs, et le détail passe dans Effectifs > Historique. Tu pourras rouvrir.`,T`Clôturer`))faire(()=>base.agir((e,_,l,x)=>ouvrir(e,x,false)))});
$('g-finir').addEventListener('click',async()=>{
 const n=enCours();
 if(await demander(T`Tout arrêter maintenant ?`,T`${n} enchère${pl(n)} en cours : chaque coureur est gagné tout de suite par l’équipe en tête, à sa mise actuelle, avec un contrat de 1 saison. Ceux dont le contrat restait à choisir signent aussi pour 1 saison. Plus aucune mise ne passe, et rouvrir les enchères ne relancera pas celles-ci. Tu pourras corriger ou annuler chacune dans « Remportées ».`,T`Oui, tout arrêter`))faire(()=>base.agir((e,_,l,x)=>finir(e,x,base.horloge())));
});
$('g-rouvrir').addEventListener('click',()=>faire(()=>base.agir((e,_,l,x)=>ouvrir(e,x,true))));
$('g-zero').addEventListener('click',async()=>{
 const n=Object.values(X.l).filter(l=>phase(l,base.horloge())==='cours').length,g=Object.keys(X.l).length-n+Object.keys(X.g).length;
 if(await demander(T`Tout annuler et remettre à zéro ?`,T`${n} enchère${pl(n)} en cours et ${g} remportée${pl(g)} seront effacées. Les managers sont remboursés et les coureurs remportés redeviennent disponibles, comme ceux attribués par les admins. Les dettes doublées sont annulées. Les transferts sont gardés, sauf ceux d’un coureur remporté pendant ces enchères. Impossible de revenir en arrière.`,T`Tout remettre à zéro`))faire(base.remettreAZero);
});
$('f-suppr').addEventListener('click',async()=>{const i=actuel();if(await demander(T`Annuler l’enchère de ${nom(i)} ?`,T`Le coureur redevient disponible et l’argent est rendu à l’équipe.`,T`Annuler l’enchère`))if(await faire(()=>base.annulerEnchere(i)))fermer()});
$('f-corr').addEventListener('submit',async e=>{e.preventDefault();const {i,m,s,vu}=correction();if(await faire(()=>base.corrigerEnchere(i,m,s,vu)))if(actuel()===i)fermer()});
$('f-retirer').addEventListener('click',async()=>{const i=actuel(),x=X.l[i];if(await demander(T`Retirer la mise de ${equipe(E,x.t)} ?`,T`Sa mise de ${eur(x.m)} est effacée. Le manager précédent reprend la tête, avec un nouveau délai de 24 heures.`,T`Retirer la mise`))if(await faire(()=>base.agir((e,_,l,y)=>retirerMise(e,y,i,base.horloge()))))fermer()});
