// Capture d'écran de la page de résultats du jeu : retrouve la course, l'étape, le classement affiché et ses lignes à partir des mots lus.
// Sans affichage : js/capture.js lit l'image. mots = [{t texte, x0, y0, x1, y1}] ; dore(mot) dit si le mot est sur un onglet jaune, donc actif.
import {plain} from './commun.js';
import {T} from './langue.js';
import {Refus} from './regles.js';
const no=m=>{throw new Refus(m)},cx=m=>(m.x0+m.x1)/2,cy=m=>(m.y0+m.y1)/2,net=s=>plain(s).replace(/[^a-z0-9]/g,'');
const phrase=L=>[...L].sort((a,b)=>a.x0-b.x0).map(m=>m.t).join(' ').trim();
// L'en-tête du tableau donne l'échelle : tout le reste se place par rapport à lui, même si l'image est recadrée ou réduite.
// u = un point sur une fenêtre de 1557 de large, x = début des noms, q = début des équipes, y = hauteur de l'en-tête, bord et droite = colonne des temps.
export function reperer(mots,fichier=''){
 const de=(...L)=>mots.filter(m=>L.includes(net(m.t)));let H=null;
 for(const a of de('nom','name'))for(const b of de('equipe','team'))if(b.x0>a.x1&&Math.abs(cy(a)-cy(b))<(a.y1-a.y0)*1.2)H=[a,b];
 if(!H)no(T`${fichier} : le tableau des résultats n’a pas été trouvé. Prends toute la fenêtre des résultats, ou saisis-les à la main.`);
 const [N,Q]=H,u=(Q.x0-N.x0)/290;return{u,x:N.x0,q:Q.x0,y:cy(N),bord:Q.x0+288*u,droite:Q.x0+385*u};
}
// Zones utiles d'une ligne : place, nom, équipe, temps. Le drapeau, le bouton d'information et les maillots sont entre les deux.
export const LIGNES=20,ligneY=(G,k)=>G.y+(31+30*k)*G.u;
export const zones=G=>[[G.x-100*G.u,G.x-45*G.u],[G.x+47*G.u,G.q-30*G.u],[G.q+14*G.u,G.bord],[G.bord,G.droite]];
// haut = mots de toute l'image, pour les titres et les onglets ; table = mots du tableau.
export function lireMots(haut,table,G,dore,fichier=''){
 const {u,y:y0}=G,N={x0:G.x},Q={x0:G.q},mots=haut,de=(...L)=>mots.filter(m=>L.includes(net(m.t)));
 const bande=(y,d,a=-Infinity,b=Infinity)=>mots.filter(m=>Math.abs(cy(m)-(y0+y*u))<d*u&&m.x0>=N.x0+a*u&&m.x0<N.x0+b*u);
 const nom=phrase(bande(-137,20,-85,280)).replace(/^\W+|\W+$/g,''),ligne=phrase(bande(-90,12,-110,630)),e=ligne.match(/(\d+)\s*[:;.]\s*(.*)$/);
 const actif=(...L)=>de(...L).some(m=>cy(m)<y0-30*u&&m.x0<N.x0+720*u&&dore(m)),general=actif('general','overall'),annexe=actif('points')?'p':actif('montagne','mountain')?'m':'';
 if(actif('jeunes','young')||bande(-49,14,520,720).some(m=>['equipe','team','teams'].includes(net(m.t))&&dore(m)))no(T`${fichier} : ce classement ne rapporte pas de points. Envoie l’étape, le général, les points ou la montagne.`);
 if(annexe&&!general&&e)no(T`${fichier} : ces points sont ceux de l’étape seule. Choisis « Général » en haut de la page du jeu, puis refais la capture.`);
 // Les lignes sont espacées de 30 : la place vient de la hauteur, une ligne illisible ne décale donc pas les suivantes.
 const Z=zones(G),R=[];for(const m of table){const k=Math.round((cy(m)-ligneY(G,0))/(30*u)),z=Z.findIndex(([a,b])=>cx(m)>=a&&cx(m)<b);if(k>=0&&k<LIGNES&&z>=0)((R[k]??=[[],[],[],[]])[z]).push(m)}
 const L=Array.from(R,r=>r&&r[1].length?{n:phrase(r[1]),q:phrase(r[2]),v:phrase(r[3]).replace(/^mt$/i,'m.t').replace(/^\+\s*/,'+ '),rang:+(phrase(r[0]).match(/^\d+/)?.[0]||0)}:null);
 while(L.length&&!L.at(-1))L.pop();if(!L.length)no(T`${fichier} : aucun coureur lu sur cette capture.`);
 // Liste déroulée vers le bas : la première ligne n'est pas forcément la première place.
 const vus={};L.forEach((x,k)=>{if(x?.rang)vus[x.rang-k-1]=(vus[x.rang-k-1]||0)+1});const saut=+(Object.entries(vus).sort((a,b)=>b[1]-a[1])[0]?.[0]||0);
 if(saut>0)no(T`${fichier} : la liste commence à la place ${saut+1}. Remonte tout en haut, puis refais la capture.`);
 const type=annexe||(general?'g':'e');
 return{nom,etape:e?+e[1]:0,nb:0,ti:(e?.[2]||'').replace(/\s*[^\p{L}\d)]*$/u,'').replace(/ - /,' > '),type,capture:true,r:{[type]:L.map(x=>x?{n:x.n,q:x.q,v:x.v}:{n:'',q:'',v:''})}};
}
