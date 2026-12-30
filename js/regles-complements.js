// Une fois les enchères terminées : les admins complètent les effectifs trop petits, puis les dettes sont doublées. Sans affichage ni base de données.
// Un coureur attribué est un mouvement k = 'attribution', de même forme qu'une enchère remportée : p = mise minimum + salaire, e = salaire.
// Une dette doublée est un changement de budget (k = 'budget') avec dette: true. X.dettes {équipe: true} retient celles déjà doublées dans cette série.
import {nom,eur} from './commun.js';
import {T} from './langue.js';
import {no,club,libelle,fin} from './regles.js';
import {SAISON,salaire,situation,total,disponible} from './regles-encheres.js';
import {terminees} from './regles-historique.js';
const solde=(E,X,t)=>{const S=situation(E,X,t);return S.b-S.s};
// Équipes sous le minimum : [{t, c coureurs, n manquants, b budget}], de la plus petite à la plus grande.
export const manquants=(E,X)=>Object.keys(E.t).map(t=>{const S=situation(E,X,t),c=S.c+S.n;return{t,c,n:E.g.min-c,b:S.b-S.s}}).filter(x=>x.n>0).sort((a,b)=>b.n-a.n||club(E,a.t).localeCompare(club(E,b.t),'fr'));
export const dettes=(E,X)=>Object.keys(E.t).filter(t=>solde(E,X,t)<0&&!X?.dettes?.[t]).map(t=>({t,b:solde(E,X,t)}));
// Prix normal d'une enchère sans concurrent : mise minimum, plus le salaire d'une saison.
export const prixAttribution=i=>total(i,{m:salaire(i)});
export function attribuer(E,X,t,i,now,id){
 if(!terminees(X,now))no(T`Les enchères ne sont pas terminées.`);if(!E.t[t])no(T`Cette équipe n’existe plus.`);
 if(!disponible(E,X,i))no(T`Ce coureur est déjà sous contrat.`);
 if(!manquants(E,X).some(x=>x.t===t))no(T`${club(E,t)} a déjà ${E.g.min} coureurs ou plus.`);
 if(X.dettes?.[t])no(T`La dette de ${club(E,t)} est déjà doublée : annule d’abord ce doublement, dans Suivi.`);
 // Seul achat qui peut rendre un budget négatif.
 const N=structuredClone(E),p=prixAttribution(i);N.r[i]=[t,SAISON];N.t[t].b=(N.t[t].b??0)-p;N.m[i]=id;const b=solde(N,X,t);
 return{E:N,l:{k:'attribution',r:i,f:'',t,fn:'Attribution',tn:E.t[t].n,fs:0,s:SAISON,p,e:salaire(i),...(E.m[i]?{a:E.m[i]}:{})},
  texte:T`${nom(i)} rejoint ${club(E,t)} pour ${eur(p)}, fin ${fin(SAISON)}.`+(b<0?T` Attention : le budget de ${club(E,t)} est maintenant négatif (${eur(b)}).`:'')};
}
// Une seule fois par équipe, quand plus aucun effectif n'est à compléter. Un mouvement par équipe, annulable à part.
export function doubler(E,X,now,nouvelId){
 if(!terminees(X,now))no(T`Les enchères ne sont pas terminées.`);if(manquants(E,X).length)no(T`Complète d’abord tous les effectifs.`);
 const D=dettes(E,X);if(!D.length)no(T`Aucune dette à doubler.`);
 const N=structuredClone(E),Y={...X,dettes:{...X.dettes}},ls=D.map(({t,b})=>{N.t[t].b+=b;Y.dettes[t]=true;return{id:nouvelId(),l:{k:'budget',dette:true,t,tn:libelle(E,t),p:b,b:[b,2*b]}}});
 return{E:N,X:Y,ls,texte:T`Dettes doublées : ${D.map(({t,b})=>`${club(E,t)} (${eur(2*b)})`).join(', ')}.`};
}
