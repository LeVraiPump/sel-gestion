// Start lists : les coureurs inscrits à une course, équipe par équipe, dans la fiche de la course.
// Les joueurs voient la copie faite quand un admin les montre (dep = heure de cette copie, dans public/fatigue). Avant, seuls les admins ont un aperçu, tiré des inscriptions du moment.
import {esc,nom,parId,plain} from './commun.js';
import {T} from './langue.js';
import {avecEquipe,maillot} from './maillots.js';
import {drapeauDe} from './drapeaux.js';
import {boutonFiche} from './fiche-coureur.js';
import {parNom} from './regles.js';
import {dessiner} from './image-depart.js';
import * as base from './base.js';
let E=null,dep=0,direct=null,publie=null,lu=0,rate=false,redessiner=()=>{},copie=()=>{};
// redessiner : quelque chose a pu changer. copie : la copie publiée vient d'arriver.
export const relier=f=>{redessiner=f},alArrivee=f=>{copie=f};
// x = {E effectifs, dep, direct : fonction qui donne les start lists du moment, pour les admins}
export function situer(x){E=x.E;dep=x.dep;direct=x.direct;if(!dep)publie=null,lu=0;redessiner()}
async function charger(){
 const v=dep;if(lu===v)return;lu=v;
 let d;try{d=await base.lireDeparts()}catch(e){console.error(e)}
 if(v!==dep)return;rate=!d;if(d)publie=d;redessiner();copie();
}
// Après un échec, nouvel essai à chaque ouverture d'une fiche.
export const relancer=()=>{if(rate){rate=false;lu=0}};
// Start list d'une course : null = rien à montrer. l = {équipe: [coureurs]}, absent pendant le chargement. apercu = pas encore visible des joueurs.
export function pour(id){
 if(!E)return null;if(dep){charger();return{l:publie?publie[id]||{}:null}}
 const l=direct?.()[id];return l?{l,apercu:true}:null;
}
export const publies=()=>{if(dep)charger();return publie};
// Dossards, une dizaine par équipe : l'équipe dont le meilleur coureur a la plus haute moyenne passe devant ; à égalité, on compare le deuxième, puis les suivants.
// Dans une équipe, la meilleure moyenne porte le premier dossard, les autres suivent par ordre alphabétique.
export function dossards(l){
 const moyenne=i=>parId.get(String(i))?.[2]||0,alpha=(a,b)=>nom(a).localeCompare(nom(b),'fr');
 const L=parNom(E).filter(t=>l[t]?.length).map(t=>{const c=[...l[t]].sort((a,b)=>moyenne(b)-moyenne(a)||alpha(a,b));return{t,c,m:c.map(moyenne)}});
 const force=(a,b)=>{for(let k=0;k<Math.max(a.m.length,b.m.length);k++){const d=(b.m[k]||0)-(a.m[k]||0);if(d)return d}return 0};
 return L.sort(force).map(({t,c:[chef,...reste]},k)=>({t,c:[chef,...reste.sort(alpha)].map((i,q)=>({i,d:k*10+q+1}))}));
}
export function afficher({l,apercu}){
 if(!l)return`<p>${rate?T`La start list n’a pas pu être chargée. Ferme cette fenêtre et réessaie.`:T`Chargement…`}</p>`;const L=dossards(l);
 return(apercu?`<p class="note">${T`Aperçu : seuls les admins voient cette start list. Pour la montrer aux joueurs, passe par Fatigue, puis Panneau admin.`}</p>`:'')
  +(L.length?`<div class="row partage"><button class="go" data-partage="copier" data-k="pc">${T`Copier l’image`}</button><button data-partage="telecharger" data-k="pt">${T`Télécharger`}</button><span role="status"></span></div><ul class="departs">${L.map(({t,c})=>`<li><h3>${avecEquipe(E,t)}</h3><ol>${c.map(({i,d})=>`<li><b>${d}</b>${drapeauDe(i)}${boutonFiche(i)}<span>${esc(nom(i))}</span></li>`).join('')}</ol>${maillot(t)}</li>`).join('')}</ul>`:`<p>${T`Aucun coureur inscrit à cette course.`}</p>`);
}
// Image de toute la start list, copiée pour être collée sur Discord, ou téléchargée. b = bouton touché, dont le voisin affiche le résultat.
export async function partager(b,{l},infos){
 const dire=t=>{b.parentElement.querySelector('[role=status]').textContent=t},image=dessiner(E,dossards(l),infos);dire(T`Préparation de l’image…`);
 const telecharger=async()=>{const u=URL.createObjectURL(await image),a=document.createElement('a');a.href=u;a.download=`start-list-${plain(infos.n).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)};
 try{
  if(b.dataset.partage==='telecharger'){await telecharger();return dire(T`Image téléchargée.`)}
  // L'image est donnée au presse-papiers avant d'être prête : Safari exige que la copie commence pendant le clic.
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':image})]);dire(T`Image copiée : colle-la dans Discord.`)}
  catch(e){console.error(e);await telecharger();dire(T`Ton navigateur ne peut pas copier d’image : elle a été téléchargée.`)}
 }catch(e){console.error(e);dire(T`L’image n’a pas pu être créée. Réessaie.`)}
}
