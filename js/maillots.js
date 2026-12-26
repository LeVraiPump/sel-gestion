// Maillots des équipes : un dessin simple par manager, utilisé partout où une équipe est affichée.
// Une ligne par équipe : [couleur du maillot, motif, couleur du motif, couleur des manches (facultative)].
import {esc} from './commun.js';
const NOIR='#14141a',BLANC='#fff',BLEU='#1d3fd6',ROUGE='#e6362c',JAUNE='#ffcb1f',VERT='#19a974',ROSE='#ff9ec4',ORANGE='#ff7a1a',CIEL='#7cc7f2',VIOLET='#6b3fc9',MARINE='#1f2a5c',BORDEAUX='#8e1f3c',GRIS='#4b4b5a',MENTHE='#a9e5cf';
// Dessins provisoires, à remplacer au fur et à mesure par les vrais maillots des managers.
export const MAILLOTS={
 j01:[ROSE,'bas',BLEU],          // Francesco Bonavita
 j02:[MARINE,'chevron',CIEL],    // JgCol
 j03:[VERT,'bas',BLANC],         // John Gacho
 j04:[BORDEAUX,'croix',JAUNE],   // KTrenard
 j05:[JAUNE,'diagonale',NOIR],   // Rizzy
 j06:[ROUGE,'rayures',BLANC],    // Nene60190
 j07:[CIEL,'epaules',ROUGE],     // Paul67
 j08:[VIOLET,'pois',JAUNE],      // Pepito
 j09:[BLEU,'bandes',JAUNE],      // Pump
 j10:[GRIS,'diagonale',MENTHE],  // royal42
 j11:[ORANGE,'bandes',NOIR],     // Yanou
 j12:[BLANC,'pois',ROUGE],       // Ivan
 j13:[MENTHE,'moitie',MARINE],   // danielmiko
 j14:[BLANC,'chevron',VERT,VERT] // max
};
const MOTIFS={
 bas:'<path d="M0 58H100V110H0Z"/>',
 bandes:'<path d="M0 46H100V62H0ZM0 67H100V72H0Z"/>',
 diagonale:'<path d="M16 104 76 10H100L42 104Z"/>',
 rayures:'<path d="M29 0h9V110h-9ZM46 0h8V110h-8ZM62 0h9V110h-9Z"/>',
 chevron:'<path d="M0 34 50 62 100 34V52L50 80 0 52Z"/>',
 croix:'<path d="M42 0H58V46H100V62H58V110H42V62H0V46H42Z"/>',
 epaules:'<path d="M0 0H100V34H0Z"/>',
 moitie:'<path d="M50 0H100V110H50Z"/>',
 pois:Array.from({length:8},(_,l)=>Array.from({length:8},(_,c)=>`<circle cx="${1+c*14+(l%2?7:0)}" cy="${10+l*13}" r="4.4"/>`).join('')).join('')
};
const FORME='M34 6 6 20 0 50 20 54 24 40V102H76V40L80 54 100 50 94 20 66 6Q50 16 34 6Z',MANCHES='M24 12 6 20 0 50 20 54 24 40ZM76 12 94 20 100 50 80 54 76 40Z';
export const dessin=([fond,motif,couleur,manches])=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 0 106 108"><clipPath id="c"><path d="${FORME}"/></clipPath><g clip-path="url(#c)"><path d="${FORME}" fill="${fond}"/><g fill="${couleur}">${MOTIFS[motif]}</g>${manches?`<path d="${MANCHES}" fill="${manches}"/>`:''}<path d="M76 40V102H64Q70 60 66 6L94 20 100 50 80 54Z" fill="${NOIR}" opacity=".12"/></g><g fill="none" stroke="${NOIR}" stroke-width="3" stroke-linejoin="round"><path d="${FORME}"/><path d="M34 6Q50 24 66 6"/><path d="M50 15V50" stroke-width="1.6"/></g></svg>`;
// Chaque dessin n'est chargé qu'une fois, comme image de fond d'une classe : la liste reste fluide avec des centaines de maillots.
const IDS=Object.keys(MAILLOTS),style=document.createElement('style');
style.textContent=IDS.map(i=>`.m-${i}{background-image:url("data:image/svg+xml,${encodeURIComponent(dessin(MAILLOTS[i])).replace(/'/g,'%27')}")}`).join('\n');document.head.append(style);
// Équipe ajoutée depuis le site : toujours le même maillot, pris dans la liste, en attendant le sien.
const cle=id=>MAILLOTS[id]?id:IDS[[...String(id)].reduce((a,c)=>(a*31+c.charCodeAt())%9973,7)%IDS.length];
export const maillot=id=>`<i class="maillot m-${cle(id)}" aria-hidden="true"></i>`;
// Nom d'équipe précédé de son maillot.
export const avecMaillot=(id,texte)=>`${maillot(id)}${esc(texte)}`;

// En-tête : les maillots sont suspendus dans un nouvel ordre à chaque visite. Seuls ceux qui tiennent dans la largeur se voient.
const ordre=[...IDS];for(let i=ordre.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ordre[i],ordre[j]]=[ordre[j],ordre[i]]}
const cintre='<svg viewBox="0 0 60 26"><path d="M30 14V8a5 5 0 1 0-5-5M30 13 8 25H52Z"/></svg>';
document.getElementById('cintres').innerHTML=ordre.map(i=>`<li data-t="${i}">${cintre}${maillot(i)}<b></b></li>`).join('');
export function nommerCintres(E){for(const li of document.querySelectorAll('#cintres li')){const t=E.t[li.dataset.t],n=t?.n||'';li.hidden=!t;if(li.lastChild.textContent!==n)li.lastChild.textContent=n}}
