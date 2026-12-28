// Règles du fichier fatigue, sans affichage ni base de données.
// Chaque course ajoute son coût à la fatigue du coureur, chaque fin de mois de compétition en retire. Elle ne descend jamais sous 0.
// Le plafond porte sur la fatigue au départ de la course, avant d'ajouter son coût : un coureur à 22 peut encore prendre le départ.
// Vérifié sur les 352 inscriptions de la saison 15 : aucune ne dépasse, et toutes suivent l'ordre du calendrier.
// Réglages F (public/fatigue) : on = ouvert aux managers, at = première ouverture, max = plafond, dep = heure où les start lists ont été montrées aux joueurs,
//  c {course: {p: coût, n: coureurs par équipe, x: plafond de cette course}}, h ['133|139'] = courses qui se chevauchent.
// Les courses, leur ordre et la récupération de chaque mois viennent du calendrier (js/regles-calendrier.js).
// Inscriptions I (inscriptions/{équipe}) : {coureur: [courses], ok: {coureur: true}}, ok = programmes que le manager a marqués comme terminés.
import {nom} from './commun.js';
import {T,DP} from './langue.js';
import {no} from './regles.js';
export const PLAFOND=22;
// Valeurs du tableau de la saison 15. Une course à étapes coûte son nombre d'étapes, 10 au plus.
const COUTS={TDF:19,GT:17,MAJ:4,CA:3,CB:2};
export const cout=(k,etapes)=>COUTS[k]??Math.min(10,etapes);
// Exceptions de la saison 15 : Itzulia coûte 6 points pour 7 étapes, et la Vuelta a son propre plafond.
const EXCEPTIONS={12:6};
const places=(k,id)=>k==='TDF'||k==='GT'?6:id==='404'?3:5;
const PLAFONDS={18:19};
const CHEVAUCHEMENTS=['133|139','13|281','167|173','15|167','87|167','32|135','72|135','74|599','74|552','8|25','25|348','25|186','18|405'];
export const paire=(a,b)=>[String(a),String(b)].sort((x,y)=>x-y||x.localeCompare(y)).join('|');
// Saison prête à calculer, à partir du calendrier C : M = mois avec leurs courses, C = courses par identifiant.
// Une course : id, n nom, k catégorie, nb étapes, p coût, q places, max plafond, h courses qui la chevauchent.
export function saison(C,F){
 const h={};for(const x of F?.h||CHEVAUCHEMENTS){const [a,b]=x.split('|');(h[a]??=[]).push(b);(h[b]??=[]).push(a)}
 const place=new Set((C?.m||[]).flatMap(m=>m.l));
 const M=(C?.m||[]).map(({i,l,r})=>({i,r,c:l.map(id=>{const c=C.c[id],f=F?.c?.[id]||{};return{id,n:c.n,k:c.k,nb:c.nb,p:f.p??EXCEPTIONS[id]??cout(c.k,c.nb),q:f.n??places(c.k,id),max:f.x??PLAFONDS[id]??F?.max??PLAFOND,h:(h[id]||[]).filter(o=>place.has(o))}})})).filter(m=>m.c.length);
 return{M,C:new Map(M.flatMap(m=>m.c.map(c=>[c.id,c])))};
}
// Parcours d'un coureur : a {course: fatigue au départ}, s [fatigue après la récupération de chaque mois], pb [courses refusées : {id, f} trop fatigué, {id, avec} chevauchement].
export function parcours(S,L){
 const D=new Set(L),a={},s=[],pb=[];let f=0;
 for(const [k,m] of S.M.entries()){
  for(const c of m.c){
   a[c.id]=f;if(!D.has(c.id))continue;
   if(f>c.max)pb.push({id:c.id,f});
   // Un chevauchement n'est compté qu'une fois, à la deuxième des deux courses.
   for(const o of c.h)if(D.has(o)&&a[o]!==undefined)pb.push({id:c.id,avec:o});
   f+=c.p;
  }
  // Pas de récupération après le dernier mois : la saison est finie.
  if(k<S.M.length-1)f=Math.max(0,f-m.r);s.push(f);
 }
 return{a,s,pb};
}
export const raison=(S,p)=>{const c=S.C.get(p.id);return p.avec?T`${c.n} et ${S.C.get(p.avec).n} se chevauchent`:T`${p.f} points de fatigue au départ de ${c.n}, ${c.max} au maximum`};
const cle=p=>p.avec?paire(p.id,p.avec):p.id;
// Inscrits d'une course, parmi les coureurs de l'équipe : un coureur parti ne compte plus.
export const inscrits=(I,equipe,id)=>equipe.filter(i=>I?.[i]?.includes(id));
// Pourquoi un coureur ne peut pas être ajouté à une course ; vide s'il peut. Seuls les problèmes créés par cet ajout comptent.
// deja = problèmes de son programme actuel, à donner s'ils sont connus.
export function obstacle(S,I,equipe,i,id,deja=new Set(parcours(S,I?.[i]||[]).pb.map(cle))){
 const c=S.C.get(id),L=I?.[i]||[];if(!c)return T`Cette course n’est plus au calendrier.`;if(!equipe.includes(i))return T`${nom(i)} n’est plus dans cette équipe.`;
 const neuf=parcours(S,[...L,id]).pb.find(p=>!deja.has(cle(p)));
 if(neuf)return raison(S,neuf)+'.';
 return inscrits(I,equipe,id).length>=c.q?T`${c.n} : les ${c.q} places sont déjà prises.`:'';
}
// Programme d'un coureur, calculé en une fois : p parcours, non {course: pourquoi il ne peut pas être ajouté}, complet = chaque course de la saison est choisie ou impossible.
export function programme(S,I,equipe,i){
 const L=I?.[i]||[],p=parcours(S,L),deja=new Set(p.pb.map(cle)),non={};let complet=S.C.size>0;
 for(const id of S.C.keys())if(!L.includes(id)){const m=obstacle(S,I,equipe,i,id,deja);if(m)non[id]=m;else complet=false}
 return{p,non,complet};
}
// Nouvelle liste de courses du coureur, dans l'ordre du calendrier.
export function basculer(S,I,equipe,i,id){
 const L=I?.[i]||[],on=L.includes(id);if(!on){const m=obstacle(S,I,equipe,i,id);if(m)no(nom(i)+DP+m)}
 return ordonner(S,on?L.filter(x=>x!==id):[...L,id]);
}
const ordonner=(S,L)=>[...S.C.keys()].filter(id=>L.includes(id));
// État d'une équipe : ok = courses complètes, n = courses, pb = problèmes à corriger, trop = courses avec trop d'inscrits.
export function suivi(S,I,equipe){
 const C=[...S.C.values()],n=new Map(C.map(c=>[c.id,inscrits(I,equipe,c.id).length])),pb=equipe.flatMap(i=>parcours(S,I?.[i]||[]).pb.map(p=>nom(i)+DP+raison(S,p)));
 for(const c of C)if(n.get(c.id)>c.q)pb.push(T`${c.n} : ${n.get(c.id)} inscrits pour ${c.q} places`);
 return{ok:C.filter(c=>n.get(c.id)===c.q).length,n:C.length,pb};
}
// Contenu de la table STA_roster_listraces : [coureur, [courses]], par équipe. equipes = {équipe: coureurs}, tout = {équipe: inscriptions}.
export function listes(S,equipes,tout){
 const R=[];for(const [t,l] of Object.entries(equipes))for(const i of l){const L=ordonner(S,tout[t]?.[i]||[]);if(L.length)R.push([+i,L])}
 return R;
}
// Start lists de la saison : {course: {équipe: [coureurs]}}, sans les courses ni les équipes sans inscrit.
export function departs(S,equipes,tout){
 const R={};for(const id of S.C.keys())for(const [t,l] of Object.entries(equipes)){const L=inscrits(tout[t],l,id);if(L.length)(R[id]??={})[t]=L.sort()}
 return R;
}
// Change un réglage d'une course : p coût, n places, x plafond. Une valeur vide revient à la valeur habituelle.
export function reglerCourse(F,id,q,v){
 const c={...F.c?.[id]};if(String(v).trim()==='')delete c[q];else c[q]=valeur(v,...{p:[0,40],n:[1,30],x:[0,99]}[q]);return{...F,c:{...F.c,[id]:c}};
}
export function chevaucher(F,a,b,oui){const p=paire(a,b),h=(F.h||CHEVAUCHEMENTS).filter(x=>x!==p);return{...F,h:oui&&a!==b?[...h,p]:h}}
// Contrôle un réglage saisi par un admin.
export function valeur(v,min,max){v=String(v).trim();if(!/^\d{1,2}$/.test(v)||+v<min||+v>max)no(T`Choisis un nombre entre ${min} et ${max}.`);return+v}
