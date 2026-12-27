// Règles du calendrier de la saison, sans affichage ni base de données : courses, étapes, soirées de jeu et leurs dates.
// Document public/calendrier :
//  v numéro de version, on visible par tous, d date de la première soirée (AAAA-MM-JJ, ou vide),
//  c {course: {n nom, k catégorie (voir BAREME), nb nombre d'étapes, w version du parcours, u adresse du parcours, e {étape: {a départ, b arrivée, km, p profil, i capture (profils/{i})}}}},
//  m [mois de compétition: {i identifiant stable, l: [courses], r points de fatigue récupérés après ce mois}] : l'ordre officiel des courses, indépendant des soirées. Une course de c absente des mois est en attente, hors du fichier de fatigue,
//  s [soirée: {l: [{c course, a première étape, b dernière étape}], d date choisie à la main}], x {course retirée: comme c}, pour pouvoir la remettre.
// Une classique est une course d'une seule étape. Les dates se comptent depuis la première soirée. Une date choisie à la main vaut pour sa soirée, et les suivantes repartent de là.
// Un morceau de course est désigné par ses étapes et non par sa place : deux admins peuvent travailler en même temps.
import {plain} from './commun.js';
import {T} from './langue.js';
import {Refus} from './regles.js';
import {classique,idAutre} from './regles-uci.js';
import {COURSES} from './courses.js';
const no=m=>{throw new Refus(m)};
export const VIDE={v:0,on:false,d:'',c:{},m:[],s:[],x:{}};
export const CATEGORIES={TDF:T`Tour de France`,GT:T`Grand Tour`,MAJ:T`Monument`,CA:T`Classique A`,CB:T`Classique B`,TA:T`Tour A`,TB:T`Tour B`};
export const RELIEFS={plat:T`Plat`,vallon:T`Vallonné`,moyenne:T`Moyenne montagne`,montagne:T`Haute montagne`,paves:T`Pavés`,clm:T`Chrono individuel`,clme:T`Chrono par équipes`,prologue:T`Prologue`};
export const ETAPES_MAX=30;
// Courses de la saison 16 : liste envoyée par le propriétaire le 27 décembre 2026 (« Parcours S16 V1 »). La répartition en mois est une proposition, à ajuster sur le site.
// Points récupérés après le mois, puis : IDrace (0 si la course n'est pas dans la base du jeu), nom, catégorie, étapes, version du parcours, page du parcours sur pcmmod.com.
// Le Tour de France, le Giro et la Vuelta ont été ajoutés à sa demande.
const S16=[
 [2,[0,'Vuelta al Táchira','TB',10,'2026','race.php?id_race_year=3572'],[0,'Saudi en Ligne by LeChien','CA',1,'','stage.php?id=7785'],[0,'Bahrein Sprint Challenge','CB',1,'','stage.php?id=7789'],[404,'Worlds ITT','MAJ',1,'Port of Spain','stage.php?id=5624'],[403,'Worlds','MAJ',1,'à voter']],
 [2,[133,'Paris-Nice','TA',8,'Alexandre27','race.php?id_race_year=3972'],[139,'Tirreno-Adriatico','TA',7,'2020'],[43,'Strade Bianche','CA',1,'2026'],[163,'Milano-Torino','CA',1,'Alexandre27','stage.php?id=7620'],[77,'Milano-Sanremo','MAJ',1,'2026']],
 [2,[39,'E3 Saxo Classic','CA',1,'2026'],[13,'In Flanders Fields','CA',1,'2026'],[11,'Ronde van Vlaanderen','MAJ',1,'2026'],[4,'Paris-Roubaix','MAJ',1,'2026']],
 [2,[0,'Trophée d’Abidjan','CA',1,'','stage.php?id=7787'],[173,'Amstel Gold Race','CA',1,'2026'],[15,'Flèche Wallonne','CA',1,'2026'],[87,'Liège-Bastogne-Liège','MAJ',1,'Alexandre27','stage.php?id=7392']],
 [4,[44,'Eschborn-Frankfurt','CA',1,'2026'],[135,"Giro d'Italia",'GT',21],[32,'Tro Bro Leon','CB',1,'comme en S15'],[72,'Grand Prix de Denain','CB',1,'comme en S15']],
 [2,[0,'Tour de Yorkshire','CB',1,'','stage.php?id=7494'],[599,'Mercan’Tour Classic','CB',1,'comme en S15'],[552,'Andorra MoraBanc Clàssica','CB',1,'comme en S15'],[74,'Tour Auvergne Rhône-Alpes','TA',8,'Alexandre27','race.php?id_race_year=3971'],[5,'Tour de Suisse','TA',5,'2026']],
 [4,[25,'Tour de France','TDF',21],[0,'Vuelta BANTRA','TB',3,'2026, étapes 1, 3 et 5','race.php?id=337&year=2026'],[186,'Tour of Magnificent Qinghai','TB',4,'2023'],[0,'Tour of Guyana','CB',1,'','stage.php?id=7781']],
 [4,[388,'Clasica Jaen','CB',1,'comme en S15'],[301,'Trophée par Équipes','TB',3,'comme en S15, temps pris sur le 4e coureur'],[18,'La Vuelta','GT',21]],
 [2,[0,'Renewi Tour','TA',5,'2026'],[28,'Bretagne Classic','CA',1,'Alexandre27','stage.php?id=7495'],[0,'Memorial Ercole Baldini','CB',1,'','stage.php?id=7678']],
 [0,[0,'Tour du Lac Poyang','TA',5,'2023','race.php?id_race_year=1393'],[191,'Chrono des Nations','CA',1,'2022','stage.php?id=458'],[172,'Il Lombardia','MAJ',1,'2025','stage.php?id=7525']]];
export const mois=L=>L.map(([r,...l])=>({r,l:l.map(([i,n,k,nb,w,u])=>({id:i?String(i):idAutre(n),n,k,nb,...(w?{w}:{}),...(u?{u:'https://pcmmod.com/race/'+u}:{})}))}));
export const MODELE=mois(S16);

// Dates : tous les mercredis, vendredis et dimanches à 20h35, heure de Paris.
export const JOURS=[3,5,0];
const jour=s=>new Date(s+'T12:00:00Z'),iso=d=>d.toISOString().slice(0,10);
// Colonne de la semaine : un jour inhabituel se range avec la soirée habituelle la plus proche.
export const colonne=s=>[2,0,0,0,1,1,2][jour(s).getUTCDay()];
export function premiere(s){if(!/^\d{4}-\d\d-\d\d$/.test(s)||isNaN(jour(s)))return'';const d=jour(s);while(!JOURS.includes(d.getUTCDay()))d.setUTCDate(d.getUTCDate()+1);return iso(d)}
// Dates des n premières soirées, ou des chaînes vides tant que la première n'est pas fixée.
export function dates(C,n=C.s.length){
 if(!C.d)return Array(n).fill('');const L=[];
 for(let i=0,p='';i<n;i++){const d=jour(p||C.d);if(p)d.setUTCDate(d.getUTCDate()+1);const x=C.s[i]?.d;L.push(p=x&&x>p?x:premiere(iso(d)))}
 return L;
}
// Date choisie à la main pour une soirée, vide pour revenir au rythme habituel. Pour la première soirée, elle devient le début de la saison.
export function dater(C,i,d){
 if(d&&!premiere(d))no(T`Cette date n’est pas valable.`);if(!i)return{...C,d:d||''};
 if(!C.d)no(T`Choisis d’abord la date de la première soirée.`);if(d&&d<=dates(C,i)[i-1])no(T`Cette date doit venir après celle de la soirée d’avant.`);
 const s=[...C.s];while(s.length<=i)s.push({l:[]});const {d:_,...x}=s[i];s[i]=d?{...x,d}:x;return ranger({...C,s});
}
export const aujourdhui=n=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(n);

// Courses
// Dans l'ordre des mois, puis celles qui ne sont dans aucun mois.
export const rangees=C=>[...new Set([...C.m.flatMap(m=>m.l),...Object.keys(C.c)])].map(id=>({id,...C.c[id]}));
// i ne change jamais et ne ressert pas à un autre mois tant qu'il existe : le fichier de fatigue peut s'y accrocher.
const neufMois=(C,r)=>({i:'m'+(Math.max(0,...C.m.map(m=>+m.i.slice(1)))+1),l:[],r});
// Les nouvelles courses vont à la fin du mois m, ou du dernier. Une course retirée revient avec ses étapes.
export function ajouter(C,L,m=C.m.length-1){
 const c={...C.c},x={...C.x},neuf=[],M=C.m.length?[...C.m]:[neufMois(C,0)];m=Math.max(0,m);
 for(const {id,n,k,nb,w,u} of L)if(!c[id]){c[id]=x[id]||{n,k,nb:classique(k)?1:nb,...(w?{w}:{}),...(u?{u}:{}),e:{}};delete x[id];neuf.push(id)}
 M[m]={...M[m],l:[...M[m].l,...neuf]};return{...C,c,x,m:M};
}
export const manquantes=C=>MODELE.flatMap(m=>m.l).filter(x=>!C.c[x.id]);
// Ajoute les courses et les mois du modèle. Les courses déjà là restent où elles sont.
export function reprendre(C,modele=MODELE){for(const {r,l} of modele){const L=l.filter(x=>!C.c[x.id]);if(L.length)C=ajouter({...C,m:[...C.m,neufMois(C,r)]},L)}return{...C,m:C.m.filter(m=>m.l.length)}}

// Mois de compétition
const moisDe=(C,i)=>C.m[i]||no(T`Ce mois n’existe plus.`),sansCourse=(M,id)=>M.map(m=>m.l.includes(id)?{...m,l:m.l.filter(x=>x!==id)}:m);
// Met une course dans le mois i, avant la course donnée ou à la fin.
export function classer(C,id,i,avant){connue(C,id);moisDe(C,i);const m=sansCourse(C.m,id),l=[...m[i].l],q=avant?l.indexOf(avant):-1;l.splice(q<0?l.length:q,0,id);m[i]={...m[i],l};return{...C,m}}
// La course reste dans la liste, avec ses étapes et ses soirées, mais n'est plus dans aucun mois.
export const aUnMois=(C,id)=>C.m.some(m=>m.l.includes(id));
export const sortir=(C,id)=>{connue(C,id);return{...C,m:sansCourse(C.m,id)}};
export const ajouterMois=C=>({...C,m:[...C.m,neufMois(C,2)]});
export function retirerMois(C,i){if(moisDe(C,i).l.length)no(T`Ce mois n’est pas vide.`);return{...C,m:C.m.filter((_,q)=>q!==i)}}
export function recuperer(C,i,r){moisDe(C,i);if(!Number.isInteger(r)||r<0||r>50)no(T`La récupération est un nombre de points entre 0 et 50.`);return{...C,m:C.m.map((m,q)=>q===i?{...m,r}:m)}}

// Course absente de la base du jeu.
export function nouvelle(C,n,k,nb){
 n=n.trim();if(!n)no(T`Donne un nom à la course.`);const id=idAutre(n);if(C.c[id])no(T`${n} est déjà dans le calendrier.`);
 return{id,n,k,nb:nombreEtapes(k,nb)};
}
function nombreEtapes(k,nb){if(classique(k))return 1;nb=+nb;if(!Number.isInteger(nb)||nb<2||nb>ETAPES_MAX)no(T`Une course à étapes a entre 2 et ${ETAPES_MAX} étapes.`);return nb}
const connue=(C,id)=>C.c[id]||no(T`Cette course n’est plus dans le calendrier.`);
// f = {n, k, nb, w, u, e {étape: {a, b, km, p}}}. Les captures, enregistrées à part, restent en place.
export function changer(C,id,f){
 const y=connue(C,id),n=f.n.trim(),nb=nombreEtapes(f.k,f.nb),e={};if(!n)no(T`Donne un nom à la course.`);
 for(let j=1;j<=nb;j++){
  const z=f.e[j]||{},r={},km=String(z.km??'').trim().replace(',','.').replace(/\s*km$/i,'');
  for(const q of['a','b'])if(z[q]?.trim())r[q]=z[q].trim().slice(0,60);
  if(km){if(!/^\d{1,3}(\.\d+)?$/.test(km))no(nb>1?T`Étape ${j} : la distance doit être un nombre de kilomètres.`:T`La distance doit être un nombre de kilomètres.`);r.km=Math.round(km*10)/10}
  if(RELIEFS[z.p])r.p=z.p;if(y.e[j]?.i)r.i=y.e[j].i;
  if(Object.keys(r).length)e[j]=r;
 }
 const w=(f.w||'').trim().slice(0,80),u=(f.u||'').trim(),{w:_,u:_u,...z}=y;if(u&&!/^https:\/\/[^\s"<>]+$/.test(u))no(T`Le lien du parcours doit commencer par https://.`);
 return ranger({...C,c:{...C.c,[id]:{...z,n,k:f.k,nb,...(w?{w}:{}),...(u?{u}:{}),e}},s:liberer(C.s,id,nb+1,Infinity)});
}
// i = identifiant de la capture, ou vide pour l'enlever.
export function capturer(C,id,j,i){
 const y=connue(C,id),z={...y.e[j]};if(j>y.nb)no(T`Cette étape n’existe plus.`);if(i)z.i=i;else delete z.i;
 return{...C,c:{...C.c,[id]:{...y,e:{...y.e,[j]:z}}}};
}
export function retirer(C,id){const y=connue(C,id),c={...C.c};delete c[id];return ranger({...C,c,m:sansCourse(C.m,id),x:{...C.x,[id]:y},s:liberer(C.s,id,1,Infinity)})}

// Soirées
const liberer=(S,c,a,b)=>S.map(s=>({...s,l:s.l.flatMap(m=>m.c!==c||m.b<a||m.a>b?[m]:[...(m.a<a?[{...m,b:a-1}]:[]),...(m.b>b?[{...m,a:b+1}]:[])])}));
// Deux morceaux qui se suivent dans la même soirée n'en font qu'un. Les soirées vides de la fin disparaissent, celles du milieu restent : ce sont des pauses.
function ranger(C){
 const s=C.s.map(({l,...x})=>({...x,l:l.reduce((L,m)=>{const p=L.at(-1);if(p?.c===m.c&&p.b+1===m.a)L[L.length-1]={...p,b:m.b};else L.push(m);return L},[])}));
 while(s.length&&!s.at(-1).l.length)s.pop();return{...C,s};
}
const trouver=(C,c,a,b)=>{for(const [s,{l}] of C.s.entries()){const i=l.findIndex(m=>m.c===c&&m.a===a&&m.b===b);if(i>=0)return[s,i]}no(T`Un autre admin vient de déplacer cette course. Réessaie.`)};
// Met les étapes a à b de la course dans la soirée s, avant le morceau {c, a} ou à la fin. Elles quittent l'endroit où elles étaient.
export function placer(C,c,a,b,s,avant){
 const y=connue(C,c),S=liberer(C.s,c,a,b=Math.min(b,y.nb));while(S.length<=s)S.push({l:[]});
 const l=[...S[s].l],i=avant?l.findIndex(m=>m.c===avant.c&&m.a===avant.a):-1;l.splice(i<0?l.length:i,0,{c,a,b});S[s]={...S[s],l};return ranger({...C,s:S});
}
export const enlever=(C,c,a,b)=>ranger({...C,s:liberer(C.s,c,a,b)});
// Change les étapes d'un morceau. Les étapes gagnées sont prises au morceau voisin, et celles perdues lui reviennent : on déplace la coupure.
export function regler(C,c,a0,b0,a,b){
 const [s,i]=trouver(C,c,a0,b0),nb=connue(C,c).nb;if(![a,b].every(Number.isInteger)||a<1||b>nb||a>b)no(T`Choisis des étapes entre 1 et ${nb}, dans l’ordre.`);
 const S=liberer(C.s.map((x,k)=>k===s?{...x,l:x.l.map((m,q)=>q===i?{c:'',a,b}:m)}:x),c,a,b).map(({l,...x})=>({...x,l:l.map(m=>m.c===c&&m.a===b0+1&&b<b0?{...m,a:b+1}:m.c===c&&m.b===a0-1&&a>a0?{...m,b:a-1}:m.c?m:{c,a,b})}));
 return ranger({...C,s:S});
}
// Coupe un morceau en deux : la suite passe à la soirée d'après.
export function couper(C,c,a,b){const [s]=trouver(C,c,a,b),m=a+Math.ceil((b-a+1)/2);if(a===b)no(T`Une seule étape ne se coupe pas.`);return placer(C,c,m,b,s+1,C.s[s+1]?.l[0])}
// Pause : une soirée vide décale toutes les suivantes.
export const inserer=(C,s)=>({...C,s:[...C.s.slice(0,s),{l:[]},...C.s.slice(s)]});
export const fermer=(C,s)=>C.s[s]?.l.length?no(T`Cette soirée n’est plus vide.`):ranger({...C,s:C.s.filter((_,i)=>i!==s)});
// Morceaux pas encore placés : [{c, a, b}], dans l'ordre de la liste des courses.
export function aPlacer(C){
 const pris={};for(const {l} of C.s)for(const m of l)for(let j=m.a;j<=m.b;j++)(pris[m.c]??=new Set).add(j);
 return rangees(C).flatMap(({id,nb})=>{const L=[];for(let j=1;j<=nb;j++)if(!pris[id]?.has(j)){const p=L.at(-1);if(p&&p.b===j-1)p.b=j;else L.push({c:id,a:j,b:j})}return L});
}
// Morceaux d'une course : [{s soirée, a, b}], dans l'ordre où ils se jouent.
export const soirees=(C,id)=>C.s.flatMap(({l},s)=>l.filter(m=>m.c===id).map(m=>({s,a:m.a,b:m.b})));
export const desordre=C=>rangees(C).filter(({id})=>soirees(C,id).some((m,i,L)=>i&&m.a<L[i-1].a));

// Tableau collé depuis un tableur : une étape par ligne. Le numéro est facultatif, et l'ordre des colonnes est reconnu au contenu, sauf départ puis arrivée.
export function relief(s){
 const x=plain(s);
 return/equipe|ttt|team/.test(x)?'clme':/prologue/.test(x)?'prologue':/clm|chrono|contre|\bitt\b|\btt\b|time trial/.test(x)?'clm':/pave|cobble/.test(x)?'paves':/moy|medium|mi-montagne/.test(x)?'moyenne':/montagne|mountain/.test(x)?'montagne':/vallon|accident|hill/.test(x)?'vallon':/^(plat|plate|plaine|flat|sprint)$/.test(x.trim())?'plat':'';
}
export function lireTableau(t,nb){
 const e={};let n=0;
 for(const ligne of t.split(/\r?\n/)){
  const L=ligne.split(/\t|;/).flatMap(x=>x.split(/\s+(?:>|→|->)\s+/)).map(x=>x.trim()).filter(Boolean),z={},V=[];if(!L.length||!/\d/.test(ligne)&&/d[ée]part|arriv|start|finish|profil/i.test(ligne))continue;
  const m=L.length>1&&L[0].match(/^(?:[ée]tape|stage)?\s*(\d{1,2})$/i);if(m){n=+m[1];L.shift()}else n++;
  for(const x of L){const r=V.length<2&&!z.km&&!/prologue|chrono|clm/i.test(x)?'':relief(x);if(/^\d+([.,]\d+)?\s*(km)?$/i.test(x))z.km=x.replace(/\s*km$/i,'').replace(',','.');else if(r)z.p=r;else V.push(x)}
  // Une ville peut porter un nom de profil : le profil n'est cherché parmi les textes qu'après les deux villes.
  if(V.length===1&&!z.p&&relief(V[0])){z.p=relief(V[0]);V.pop()}
  if(V[0])z.a=V[0];if(V[1])z.b=V[1];if(n<1||n>nb)no(T`Le tableau contient une étape ${n}, mais la course en a ${nb}.`);e[n]=z;
 }
 if(!Object.keys(e).length)no(T`Aucune étape reconnue. Colle une ligne par étape : numéro, départ, arrivée, kilomètres, profil.`);
 return e;
}
