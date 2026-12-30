// Nombre d'équipes et budgets changés à la main, sans affichage ni base de données. Chaque changement est un mouvement de l'historique, annulable.
// k = 'budget' : t équipe, tn son nom, p montant ajouté (négatif s'il est enlevé), b [budget avant, après], c motif, dette = true pour une dette doublée.
// k = 'equipe' : t équipe, tn son nom, et d = ce que contenait l'équipe si elle a été retirée.
import {eur} from './commun.js';
import {T,pl} from './langue.js';
import {no,club,libelle} from './regles.js';
import {gagneNonVerse} from './regles-encheres.js';
export const deReglage=l=>l.k==='budget'||l.k==='equipe';
const signe=p=>(p<0?'− ':'+ ')+eur(Math.abs(p));
// Budget affiché partout : les enchères gagnées sont déjà payées, même pas encore versées dans l'effectif.
const affiche=(E,X,t,now)=>(E.t[t].b??0)-gagneNonVerse(X,t,now);
// Ce qu'on peut enlever : pas l'argent engagé aux enchères, sinon le budget deviendrait négatif à la fin de l'enchère.
export function ajuster(E,X,t,p,motif,now){
 if(!E.t[t])no(T`Cette équipe n’existe plus.`);if(!Number.isInteger(p)||!p)no(T`Indique un montant en euros.`);
 const avant=affiche(E,X,t,now),libre=(E.t[t].b??0)-(X?.e?.[t]?.s||0),n=club(E,t),c=String(motif||'').trim().slice(0,100);
 if(p<0&&-p>libre)no(avant>libre?T`Tu peux enlever ${eur(Math.max(0,libre))} au maximum à ${n} : le reste est engagé aux enchères.`:T`Tu peux enlever ${eur(Math.max(0,libre))} au maximum à ${n}.`);
 const N=structuredClone(E);N.t[t].b=(N.t[t].b??0)+p;
 return{E:N,l:{k:'budget',t,tn:libelle(E,t),p,b:[avant,avant+p],...(c?{c}:{})},texte:T`Budget de ${n} : ${signe(p)}, soit ${eur(avant+p)}.`};
}
export function ajouterEquipe(E,id){
 const N=structuredClone(E),pris=new Set(Object.values(E.t).map(t=>t.n));let k=Object.keys(E.t).length+1;while(pris.has('Équipe '+k))k++;
 const t='j'+id,n='Équipe '+k;N.t[t]={n};
 return{E:N,l:{k:'equipe',t,tn:n},texte:T`${n} est ajoutée. Donne-lui un budget dans le tableau.`};
}
// Pourquoi une équipe ne peut pas être retirée, ou '' si elle est libre. gerant = pseudos de ses managers titulaires.
export function retenue(E,X,t,gerant=''){
 const c=Object.values(E.r).filter(x=>x[0]===t).length;
 return c?T`${c} coureur${pl(c)}`:Object.values(X?.l||{}).some(l=>l.t===t||l.p?.[t])?T`mises aux enchères`:gerant?T`manager titulaire : ${gerant}`:'';
}
export function retirerEquipe(E,X,t,gerant){
 if(!E.t[t])no(T`Cette équipe n’existe plus.`);const n=club(E,t),r=retenue(E,X,t,gerant);if(r)no(T`${n} ne peut pas être retirée (${r}).`);
 const N=structuredClone(E),d=N.t[t];delete N.t[t];
 return{E:N,l:{k:'equipe',t,tn:libelle(E,t),d},texte:T`${n} est retirée. Tu peux annuler dans l’historique.`};
}
export const reglageAnnulable=(E,l)=>!l.x&&(l.d?!E.t[l.t]:!!E.t[l.t]);
export function annulerReglage(E,l,X,gerant,now){
 if(l.x)no(T`Ce mouvement est déjà annulé.`);if(!reglageAnnulable(E,l))no(l.d?T`Cette équipe est déjà revenue.`:T`Impossible d’annuler : une des équipes a été retirée.`);
 if(l.k==='equipe'){if(!l.d)return{E:retirerEquipe(E,X,l.t,gerant).E,texte:T`Mouvement annulé : ${l.tn} est retirée.`};const N=structuredClone(E);N.t[l.t]=l.d;return{E:N,texte:T`Mouvement annulé : ${l.tn} est de retour.`}}
 const N=structuredClone(E),n=club(E,l.t);N.t[l.t].b=(N.t[l.t].b??0)-l.p;const b=affiche(N,X,l.t,now);let Y;if(l.dette&&X?.dettes){Y={...X,dettes:{...X.dettes}};delete Y.dettes[l.t]}
 return{E:N,...(Y?{X:Y}:{}),texte:T`Mouvement annulé : budget de ${n} ramené à ${eur(b)}.`+(b<0?T` Attention : le budget de ${n} est maintenant négatif (${eur(b)}).`:'')};
}
export const reciter=l=>l.k==='equipe'?l.d?T`équipe retirée, avec un budget de ${eur(l.d.b??0)}`:T`équipe ajoutée`:T`budget ${signe(l.p)}`+` · ${eur(l.b[0])} → ${eur(l.b[1])}`+(l.dette?' · '+T`dette doublée`:l.c?` · ${l.c}`:'');
