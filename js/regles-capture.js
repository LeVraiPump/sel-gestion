// Capture d'écran de la page de résultats du jeu : retrouve la course, l'étape, le classement affiché et ses lignes à partir des mots lus.
// Sans affichage : js/capture.js lit l'image. mots = [{t texte, x0, y0, x1, y1}] ; dore(mot) dit si le mot est sur un onglet jaune, donc actif.
import {plain} from './commun.js';
import {T} from './langue.js';
import {Refus} from './regles.js';
import {trouverCourse,ecart,duree} from './regles-uci.js';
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
// Temps possibles pour un texte lu : [secondes, confiance]. L'apostrophe des minutes est souvent perdue (« 312 ») ou lue comme un 1 (« 2149 »).
export function tempsLus(s){
 const m=s.replace(/^\+/,'').replace(/\s/g,'').match(/^(?:(\d+)h)?(?:(\d{1,2})[^\dh]+)?(\d+)\D*$/);if(!m)return[];
 const [,h,mn,f]=m,H=(h||0)*3600,L=[],voir=(a,b,p)=>{if(+a<60&&+b<60&&b.length===2)L.push([H+a*60+ +b,p])};
 if(mn!==undefined||f.length===2)voir(mn||0,f,3);
 else{const s=f.slice(-2),a=f.slice(0,-2);if(a.length===1||a.length===2)voir(a,s,1);if(/^\d{1,2}1$/.test(a))voir(a.slice(0,-1),s,1)}
 return L;
}
// L = lectures de chaque ligne. Garde la suite de temps la plus sûre qui ne redescend jamais. Une ligne illisible reste vide.
export function remettreTemps(L){
 const meme=L.map(l=>l.some(s=>/^[ms]\.?t/i.test(s.replace(/\s/g,'')))),premier={};
 for(const s of L[0]||[])for(const [t,p] of tempsLus(s))premier[t]=(premier[t]||0)+p;
 let S=[{t:0,p:0,l:[]}];
 for(let k=1;k<L.length;k++){
  const c={};if(!meme[k])for(const s of L[k])for(const [t,p] of tempsLus(s))c[t]=(c[t]||0)+p;
  const N=new Map,voir=(x,t,p,v)=>{const y=N.get(t);if(!y||x.p+p>y.p)N.set(t,{t,p:x.p+p,l:[...x.l,v]})};
  for(const x of S){voir(x,x.t,0,meme[k]?'s.t.':'');for(const [t,p] of Object.entries(c))if(+t>=x.t)voir(x,+t,p,ecart(+t))}
  S=[...N.values()];
 }
 const un=Object.entries(premier).sort((a,b)=>b[1]-a[1])[0];return[un?duree(+un[0]):'',...S.sort((a,b)=>b.p-a.p)[0].l].slice(0,L.length);
}
// haut = mots de toute l'image, pour les titres et les onglets ; table = mots du tableau, temps = autres lectures de la colonne des temps.
export function lireMots(haut,table,G,dore,fichier='',temps=[]){
 const {u,y:y0}=G,N={x0:G.x},Q={x0:G.q},mots=haut,de=(...L)=>mots.filter(m=>L.includes(net(m.t)));
 const bande=(y,d,a=-Infinity,b=Infinity)=>mots.filter(m=>Math.abs(cy(m)-(y0+y*u))<d*u&&m.x0>=N.x0+a*u&&m.x0<N.x0+b*u);
 const lu=phrase(bande(-137,20,-85,280)).replace(/^\W+|\W+$/g,''),ligne=phrase(bande(-90,12,-110,630)),e=ligne.match(/(\d+)\s*[:;.]\s*(.*)$/);
 // Une course d'un jour n'a pas de ligne « Étape » : son nom est plus bas, juste au-dessus des onglets.
 const jour=e?'':phrase(bande(-97,20,-85,520)).replace(/^\W+|\W+$/g,''),nom=jour&&(!lu||trouverCourse(jour))?jour:lu;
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
 if(!annexe){const T=L.map((x,k)=>[x?.v||'',...temps.map(l=>phrase(l.filter(m=>Math.round((cy(m)-ligneY(G,0))/(30*u))===k)))].filter(Boolean));remettreTemps(T).forEach((v,k)=>{if(L[k]&&(v||temps.length))L[k].v=v})}
 return{nom,etape:e?+e[1]:0,nb:0,ti:(e?.[2]||'').replace(/\s*[^\p{L}\d)]*$/u,'').replace(/ - /,' > '),type,capture:true,r:{[type]:L.map(x=>x?{n:x.n,q:x.q,v:x.v}:{n:'',q:'',v:''})}};
}
