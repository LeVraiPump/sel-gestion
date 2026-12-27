// Fiche d'un coureur avec toutes ses notes, ouverte par un bouton « i » : au survol avec une souris, au toucher ou au clic partout.
import {NOTES,esc,nom,parId,teinte,pastille} from './commun.js';
import {T} from './langue.js';
import {drapeauDe} from './drapeaux.js';
import {maillot} from './maillots.js';
// Même ordre que la fiche du jeu, sur trois colonnes.
const ORDRE=['MON','PLA','BAR','MM','PAV','END','VAL','SPR','RES','CLM','ACC','REC','PRL','DES'],K=new Map(NOTES.map(([k,n],j)=>[k,[n,j+4]]));
export const boutonFiche=i=>`<button type="button" class="inf" data-r="${esc(i)}" data-k="r${esc(i)}" aria-label="${T`Notes de ${esc(nom(i))}`}">i</button>`;
const carte=document.createElement('div');carte.id='fiche-c';carte.setAttribute('role','status');carte.hidden=true;document.body.append(carte);
let ouvert='',fixe=false;
const fermer=()=>{carte.hidden=true;ouvert='';fixe=false};
function ouvrir(b,equipe){
 const i=b.dataset.r,r=parId.get(i),t=equipe();if(!r)return;ouvert=i;
 carte.innerHTML=`<header>${drapeauDe(i)}<b>${esc(nom(i))}</b>${t?maillot(t):''}</header><dl><div><dt>${T`Moyenne`}</dt><dd>${r[2]}</dd></div><div><dt>${T`Focus Tour`}</dt><dd>${pastille(r[18])}</dd></div><div><dt>${T`Focus classique`}</dt><dd>${pastille(r[19])}</dd></div></dl><ul>${ORDRE.map(k=>{const[n,j]=K.get(k);return`<li><abbr title="${n}">${T(k)}</abbr><span class="${teinte(r[j])}">${r[j]}</span></li>`}).join('')}</ul>`;
 carte.hidden=false;
 // À droite du bouton, ou là où il y a la place.
 const p=b.getBoundingClientRect(),w=carte.offsetWidth,h=carte.offsetHeight,x=p.right+8+w<=innerWidth-8?p.right+8:Math.max(8,Math.min(p.left-w-8,innerWidth-w-8)),cote=x>=p.right||x+w<=p.left;
 carte.style.left=x+'px';carte.style.top=Math.max(8,cote?Math.min(p.top-20,innerHeight-h-8):p.bottom+6+h<=innerHeight-8?p.bottom+6:p.top-h-6)+'px';
}
// zone = élément qui contient les boutons, equipe = fonction qui donne l'équipe affichée.
export function fiches(zone,equipe){
 const bouton=e=>e.target.closest?.('[data-r]');
 zone.addEventListener('pointerover',e=>{const b=bouton(e);if(b&&e.pointerType==='mouse'&&!fixe)ouvrir(b,equipe)});
 zone.addEventListener('pointerout',e=>{if(bouton(e)&&e.pointerType==='mouse'&&!fixe)fermer()});
 zone.addEventListener('click',e=>{const b=bouton(e);if(!b)return;if(fixe&&ouvert===b.dataset.r)return fermer();ouvrir(b,equipe);fixe=true});
}
document.addEventListener('click',e=>{if(fixe&&!e.target.closest('[data-r],#fiche-c'))fermer()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')fermer()});
// La fiche ne suit pas le défilement : elle se ferme.
addEventListener('scroll',e=>{if(!carte.hidden&&e.target!==carte)fermer()},{capture:true,passive:true});addEventListener('hashchange',fermer);
