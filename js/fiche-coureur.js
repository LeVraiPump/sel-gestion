// Fiche d'un coureur avec toutes ses notes, ouverte par un bouton « i » : au survol avec une souris, au toucher ou au clic partout.
import {NOTES,esc,nom,parId,teinte,pastille} from './commun.js';
import {T} from './langue.js';
import {drapeauDe} from './drapeaux.js';
import {maillot} from './maillots.js';
// Même ordre que la fiche du jeu, sur trois colonnes.
const ORDRE=['MON','PLA','BAR','MM','PAV','END','VAL','SPR','RES','CLM','ACC','REC','PRL','DES'],K=new Map(NOTES.map(([k,n],j)=>[k,[n,j+4]]));
// À placer après chaque nom de coureur affiché, mais jamais dans un autre bouton. Vide si le coureur est inconnu.
export const boutonFiche=i=>parId.has(String(i))?`<button type="button" class="inf" data-fiche="${esc(i)}" data-k="i${esc(i)}" aria-label="${T`Notes de ${esc(nom(i))}`}">i</button>`:'';
// Effectifs du moment : la fiche montre le maillot de l'équipe du coureur.
let E=null;export const situerFiches=e=>{E=e};
const carte=document.createElement('div');carte.id='fiche-c';carte.setAttribute('role','status');carte.hidden=true;document.body.append(carte);
let ouvert='',fixe=false;
const fermer=()=>{carte.hidden=true;ouvert='';fixe=false};
function ouvrir(b){
 const i=b.dataset.fiche,r=parId.get(i),t=E?.r[i]?.[0];if(!r)return;ouvert=i;
 carte.innerHTML=`<header>${drapeauDe(i)}<b>${esc(nom(i))}</b>${t?maillot(t):''}</header><dl><div><dt>${T`Moyenne`}</dt><dd>${r[2]}</dd></div><div><dt>${T`Focus Tour`}</dt><dd>${pastille(r[18])}</dd></div><div><dt>${T`Focus classique`}</dt><dd>${pastille(r[19])}</dd></div></dl><ul>${ORDRE.map(k=>{const[n,j]=K.get(k);return`<li><abbr title="${n}">${T(k)}</abbr><span class="${teinte(r[j])}">${r[j]}</span></li>`}).join('')}</ul>`;
 // Une fenêtre ouverte passe devant tout le reste : la fiche s'affiche dedans.
 (b.closest('dialog')||document.body).append(carte);carte.hidden=false;
 // À droite du bouton, ou là où il y a la place.
 const p=b.getBoundingClientRect(),w=carte.offsetWidth,h=carte.offsetHeight,x=p.right+8+w<=innerWidth-8?p.right+8:Math.max(8,Math.min(p.left-w-8,innerWidth-w-8)),cote=x>=p.right||x+w<=p.left;
 carte.style.left=x+'px';carte.style.top=Math.max(8,cote?Math.min(p.top-20,innerHeight-h-8):p.bottom+6+h<=innerHeight-8?p.bottom+6:p.top-h-6)+'px';
}
// Une seule écoute pour tout le site : les longues listes n'ont rien de plus par ligne que leur bouton.
const bouton=e=>e.target.closest?.('[data-fiche]');
document.addEventListener('pointerover',e=>{const b=!fixe&&e.pointerType==='mouse'&&bouton(e);if(b)ouvrir(b)});
document.addEventListener('pointerout',e=>{if(!fixe&&e.pointerType==='mouse'&&bouton(e))fermer()});
// Écouté avant les listes : toucher le « i » n'ouvre pas la ligne, la course ou la mise qui l'entoure.
document.addEventListener('click',e=>{
 const b=bouton(e);if(!b){if(fixe&&!e.target.closest?.('#fiche-c'))fermer();return}
 e.stopPropagation();e.preventDefault();
 if(fixe&&ouvert===b.dataset.fiche)return fermer();ouvrir(b);fixe=true;
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')fermer()});
// La fiche ne suit pas le défilement : elle se ferme.
addEventListener('scroll',e=>{if(!carte.hidden&&e.target!==carte)fermer()},{capture:true,passive:true});addEventListener('hashchange',fermer);document.addEventListener('close',fermer,true);
