// Maillots des équipes : un dessin simple par manager, utilisé partout où une équipe est affichée.
// Dessin dans un carré de 100 sur 108 : le corps va de x = 24 à 76, les manches sont de part et d'autre.
import {esc} from './commun.js';
import {club} from './regles.js';
const NOIR='#14141a',FORME='M34 6 6 20 0 50 20 54 24 40V102H76V40L80 54 100 50 94 20 66 6Q50 16 34 6Z';
const p=(couleur,d)=>`<path fill="${couleur}" d="${d}"/>`,trait=(couleur,largeur,d)=>`<path fill="none" stroke="${couleur}" stroke-width="${largeur}" d="${d}"/>`,rond=(couleur,x,y,rx,ry=rx)=>`<ellipse fill="${couleur}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const GAUCHE='M26 10 6 20-2 50 20 56 24 40Z',DROITE='M74 10 94 20 102 50 80 56 76 40Z',manches=c=>p(c,GAUCHE+DROITE),poignets=c=>p(c,'M-2 41 23 46 20 57-2 53ZM102 41 77 46 80 57 102 53Z'),col=c=>trait(c,9,'M32 5Q50 24 68 5');
// Une ligne par équipe : [couleur de fond, décor].
export const MAILLOTS={
 // Vrais maillots des managers, simplifiés : couleurs et formes, sans texte ni logo.
 j06:['#2d2d31',p('#e5232b','M24 38H29V102H24ZM71 38H76V102H71ZM39 32H61V54H39Z')+trait('#fff',2.5,'M43 47 57 38M43 41H52M49 48H57')+p('#fff','M37 59H63V63H37ZM34 69H66V73H34ZM31 78H33V102H31ZM67 78H69V102H67Z')+poignets('#e5232b')+col('#e5232b')],                                                   // Nene60190, Caisse d'Épargne
 j09:['#29292e',p('#e8262d','M29 32H54L46 56H27Z')+p('#2b3bea','M54 32H74L71 56H46Z')+p('#fff','M37 37H62V41H37ZM34 46H66V51H34Z')+trait('#fff',4,'M25 11 9 22 6 34M75 11 91 22 94 34')],                                             // Pump, FDJ Suez
 j10:['#f573b5',trait('#ffd0e8',1.6,'M24 60 36 68 33 82 46 90 44 104M36 68 52 62 60 74 76 70M60 74 57 88 68 104M57 88 46 90M8 22 18 32 14 46M92 22 82 32 87 46M30 14 36 26M70 14 63 27')+p('#3b2a35','M31 34H69V44H31Z')],                       // royal42, Torelli
 j03:['#fff',trait('#2450a4',6,'M33 7Q21 20 22.5 42M67 7Q79 20 77.5 42')+poignets('#2450a4')+rond('#ee2e2a',31,104,8)+rond('#ee2e2a',69,104,8)+trait('#ee2e2a',5,'M29 40Q31 78 50 81Q69 78 71 40')+trait('#1f1f23',6,'M25 38Q27 84 50 86Q73 84 75 38')+trait('#1f1f23',5.5,'M23 37Q50 27 77 37')+p('#1f1f23','M45 14H55L60 33H40ZM41 86H59L61 110H39Z')+p('#fff','M31 40Q50 33 69 40Q67 78 50 80Q33 78 31 40Z')+p('#38246e','M36 43H67L63 64H33Z')+p('#fff','M33 64 60 50 65 51 62 55 41 64ZM36 43 59 45.5 65 51H58L55 48.5 36 46ZM45 51H54L47 55.5Z')+p('#38246e','M36 67H63V70H36Z')+p('#ee2e2a','M38 72H61V73.5H38Z')+col('#2450a4')],   // John Gacho, US Postal
 j11:['#f8dc62',p('#55c3d6','M20 60H80V110H20Z')+p('#e3a21f','M33 104V94H42V72L33 75V67L48 60H57V94H67V104Z')+rond('#fff',50,34,22,7)+rond('#55b4dd',50,48,21,7)+trait('#23407c',2,'M37 34H50M38 48H62')+trait('#d8322f',2,'M53 34H63')+poignets('#23407c')],      // Yanou, Mercatone Uno
 j05:['#87d63f',p('#7fdcc8','M20 56H80L72 66Q56 70 20 78Z')+p('#2c3f86','M20 77Q60 73 80 54Q76 92 20 104Z')+p('#fff','M22 33Q50 28 78 33V55H22Z')+trait('#2c3f86',5,'M33 40H67')+trait('#14141a',3,'M39 49H61')+trait('#2c3f86',6,'M28 9 9 20M72 9 91 20')+poignets('#fff')+col('#fff')], // Rizzy, Liquigas
 j08:['#e3241d',manches('#fff')+trait('#14141a',4,'M-2 38 24 43M102 38 76 43')+trait('#e3241d',3,'M-2 42 23 47M102 42 77 47')+p('#fff','M36 33H68V38H36Z')+rond('#fff',31,35.5,3.5)+col('#29292e')],                                             // Pepito, Santander
 j02:['#25467f',p('#bcb722',GAUCHE)+p('#2f9e63',DROITE)+p('#e2492f','M102 41 77 46 80 57 102 53Z')+p('#c5dc2c','M33 52H67V63H33Z')+rond('#fff',42,42,9)+rond('#fff',59,42,9)+rond('#f59a1c',42,42,4.2)+rond('#f59a1c',59,42,4.2)+p('#fff','M38 71H62V75H38Z')],  // JgCol, 100% Huevos
 j04:['#5fc48c','<linearGradient id="d" x2="0" y2="1"><stop offset=".36" stop-color="#2447b8"/><stop offset=".78" stop-color="#ee2526"/></linearGradient>'+p('url(#d)','M38 0Q38 15 29 21 23 26 24 42V110H76V42Q77 26 71 21 62 15 62 0Z')+p('#fff','M37 36H69V42H37ZM34 47H66V53H34Z')+rond('#fff',32,39,3.5,3)+trait('#2a2f7c',3.5,'M23 19 12 26 8 42M77 19 88 26 92 42')],  // KTrenard, Decathlon CMA CGM
 // Maillots provisoires, à remplacer quand le manager aura donné le sien.
 j01:['#ff7a1a',p(NOIR,'M0 46H100V62H0ZM0 67H100V72H0Z')],                   // Francesco Bonavita
 j07:['#7cc7f2',p('#6b3fc9','M0 0H100V34H0Z')],                              // Paul67
 j12:['#fff',Array.from({length:64},(_,i)=>rond('#e6362c',1+i%8*14+(i>>3)%2*7,10+(i>>3)*13,4.4)).join('')], // cocopi
 j13:['#a9e5cf',p('#1f2a5c','M50 0H100V110H50Z')],                           // danielmiko
 j14:['#fff',p('#19a974','M0 34 50 62 100 34V52L50 80 0 52Z')+manches('#19a974')] // max
};
export const dessin=([fond,decor])=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 0 106 108"><clipPath id="c"><path d="${FORME}"/></clipPath><g clip-path="url(#c)">${p(fond,FORME)}${decor}<path d="M76 40V102H64Q70 60 66 6L94 20 100 50 80 54Z" fill="${NOIR}" opacity=".12"/></g><g fill="none" stroke="${NOIR}" stroke-width="3" stroke-linejoin="round"><path d="${FORME}"/><path d="M34 6Q50 24 66 6"/><path d="M24 40V24M76 40V24" stroke-width="1.6"/></g></svg>`;
// Chaque dessin n'est chargé qu'une fois, comme image de fond d'une classe : la liste reste fluide avec des centaines de maillots.
const IDS=Object.keys(MAILLOTS),style=document.createElement('style');
style.textContent=IDS.map(i=>`.m-${i}{background-image:url("data:image/svg+xml,${encodeURIComponent(dessin(MAILLOTS[i])).replace(/'/g,'%27')}")}`).join('\n');document.head.append(style);
// Équipe ajoutée depuis le site : toujours le même maillot, pris dans la liste, en attendant le sien.
const cle=id=>MAILLOTS[id]?id:IDS[[...String(id)].reduce((a,c)=>(a*31+c.charCodeAt())%9973,7)%IDS.length];
export const maillot=id=>`<i class="maillot m-${cle(id)}" aria-hidden="true"></i>`;
// Nom d'équipe précédé de son maillot.
export const avecMaillot=(id,texte)=>`${maillot(id)}${esc(texte)}`;
// Nom de l'équipe, suivi de celui de son manager, moins visible.
export const nomsEquipe=(E,t)=>{const e=club(E,t),n=E.t[t]?.n;return`<span class="club">${esc(e)}${n&&n!==e?` <small>${esc(n)}</small>`:''}</span>`};
export const avecEquipe=(E,t)=>maillot(t)+nomsEquipe(E,t);

// En-tête : les maillots sont suspendus dans un nouvel ordre à chaque visite. Seuls ceux qui tiennent dans la largeur se voient.
const ordre=[...IDS];for(let i=ordre.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ordre[i],ordre[j]]=[ordre[j],ordre[i]]}
const cintre='<svg viewBox="0 0 60 26"><path d="M30 14V8a5 5 0 1 0-5-5M30 13 8 25H52Z"/></svg>';
document.getElementById('cintres').innerHTML=ordre.map(i=>`<li data-m="${i}">${cintre}${maillot(i)}<b></b></li>`).join('');
export function nommerCintres(E){for(const li of document.querySelectorAll('#cintres li')){const t=E.t[li.dataset.m],n=t?.n||'';li.hidden=!t;if(li.lastChild.textContent!==n)li.lastChild.textContent=n}}
