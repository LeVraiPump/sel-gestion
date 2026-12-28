// Start lists : les coureurs inscrits à une course, équipe par équipe, dans la fiche de la course.
// Les joueurs voient la copie faite quand un admin les montre (dep = heure de cette copie, dans public/fatigue). Avant, seuls les admins ont un aperçu, tiré des inscriptions du moment.
import {esc,nom,parId} from './commun.js';
import {T} from './langue.js';
import {avecEquipe,maillot} from './maillots.js';
import {drapeauDe} from './drapeaux.js';
import {boutonFiche} from './fiche-coureur.js';
import {parNom} from './regles.js';
import {TERMINEES} from './regles-uci.js';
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
// Dossards : une dizaine par équipe, dans l'ordre du classement UCI de la dernière saison. Le leader (meilleure moyenne) porte le premier, les autres suivent par ordre alphabétique.
const RANGS=Object.values(TERMINEES).at(-1).map(x=>x[0]),rang=t=>{const r=RANGS.indexOf(t);return r<0?99:r};
export function dossards(l){
 const moyenne=i=>parId.get(String(i))?.[2]||0,alpha=(a,b)=>nom(a).localeCompare(nom(b),'fr');
 return parNom(E).filter(t=>l[t]?.length).sort((a,b)=>rang(a)-rang(b)).map((t,k)=>{
  const [chef,...reste]=[...l[t]].sort((a,b)=>moyenne(b)-moyenne(a)||alpha(a,b));return{t,c:[chef,...reste.sort(alpha)].map((i,q)=>({i,d:k*10+q+1}))}});
}
export function afficher({l,apercu}){
 if(!l)return`<p>${rate?T`La start list n’a pas pu être chargée. Ferme cette fenêtre et réessaie.`:T`Chargement…`}</p>`;const L=dossards(l);
 return(apercu?`<p class="note">${T`Aperçu : seuls les admins voient cette start list. Pour la montrer aux joueurs, passe par Fatigue, puis Panneau admin.`}</p>`:'')
  +(L.length?`<ul class="departs">${L.map(({t,c})=>`<li><h3>${avecEquipe(E,t)}</h3><ol>${c.map(({i,d})=>`<li><b>${d}</b>${drapeauDe(i)}${boutonFiche(i)}<span>${esc(nom(i))}</span></li>`).join('')}</ol>${maillot(t)}</li>`).join('')}</ul>`:`<p>${T`Aucun coureur inscrit à cette course.`}</p>`);
}
