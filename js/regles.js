// Règles de la ligue, sans affichage ni base de données : chaque fonction reçoit l'état et renvoie le nouvel état.
// État : r {coureur: [équipe, contrat]}, t {équipe: {n: nom, b: budget}}, g {min, price}, m {coureur: dernier mouvement non annulé}.
// Contrat : 2 finit en S16, 3 en S17 (fin du cycle).
import {parId,nom,eur} from './commun.js';
import {T,DP} from './langue.js';
// Refus d'une action, avec un message à afficher tel quel.
export class Refus extends Error{}
export const no=m=>{throw new Refus(m)};
export const S_MAX=3,EFFECTIF_MAX=30;
export const fin=s=>'S'+(14+(+s||0));
export const equipe=(E,i)=>E.t[i]?.n||T`Sans équipe`;
// Réglages relevés dans OfficialRelease.cdb le 26 décembre 2026, utilisés tant qu'un admin n'a rien changé.
const DEPART={
 j01:[2,'XDS Astana','xat'],j02:[14,'Orgullo Paisa','org'],j03:[33,'US POSTAL','usp'],j04:[3,'Decathlon CMA CGM Team','dct'],j05:[15,'Team Bianchi','bia'],
 j06:[12,'Caisse d\'Épargne','gce'],j07:[10,'NBC Network','nbc'],j08:[1,'Santander','std'],j09:[6,'FDJ - Suez','fdj'],j10:[16,'Mitchelton - Scott','mts'],
 j11:[9,'Mercatone Uno - Bianchi','mer'],j12:[20,'Ben & Jerry\'s - Dan\'s Chocolates','bjd'],j13:[42,'Le Chocolat du Cyclisme','mil'],j14:[5,'SpaceX Cycling Team','spx']
};
export const reglage=(E,t)=>{const [id='',nom='',tag='']=DEPART[t]||[];return E.t[t]?.pcm||{id,nom,tag}};
// Nom de l'équipe, celui du menu « Export vers Pro Cycling Manager ». Les joueurs le reçoivent dans e, les admins dans pcm.
const nomJeu=(E,t)=>E.t[t]?.pcm?E.t[t].pcm.nom:E.t[t]?.e??reglage(E,t).nom;
export const club=(E,t)=>E.t[t]?nomJeu(E,t)||E.t[t].n:T`Sans équipe`;
export const parNom=E=>Object.keys(E.t).sort((a,b)=>club(E,a).localeCompare(club(E,b),'fr'));
// Dans un menu déroulant : « Team Bianchi (Rizzy) ».
export const libelle=(E,t)=>{const e=club(E,t),n=E.t[t].n;return e===n?n:`${e} (${n})`};
// Une équipe à plusieurs managers s'appelle « Rizzy + poochoo » : leurs pseudos, dans l'ordre d'arrivée.
export const decouper=n=>String(n||'').split(' + ').filter(Boolean);
export const contrat=(E,i)=>{const c=E.r[i];return c&&E.t[c[0]]?{t:c[0],s:c[1]}:null};
// Nombre de coureurs par équipe : firestore.rules ne sait pas compter, il lit ce résumé pour contrôler les enchères.
export const effectifsParEquipe=E=>{const c=Object.fromEntries(Object.keys(E.t).map(i=>[i,0]));for(const [t] of Object.values(E.r))c[t]=(c[t]||0)+1;return c};
// Ce que tous les joueurs reçoivent : contrats, noms des managers (t) et des équipes (e), budgets totaux (b) et prix minimum, sans l'historique.
export const vuePublique=E=>({r:E.r,t:Object.fromEntries(Object.entries(E.t).map(([i,t])=>[i,t.n])),e:Object.fromEntries(Object.keys(E.t).map(i=>[i,nomJeu(E,i)])),b:Object.fromEntries(Object.entries(E.t).map(([i,t])=>[i,t.b??null])),min:E.g.min,prix:E.g.price,c:effectifsParEquipe(E)});
// L'inverse : un état sans historique, à partir du document public.
export const depuisPublic=P=>({r:P.r,t:Object.fromEntries(Object.entries(P.t).map(([i,n])=>[i,{n,b:P.b?.[i],e:P.e?.[i]}])),g:{min:P.min,price:P.prix??8000},m:{}});
// eng {équipe: {n, s}} : coureurs et argent engagés aux enchères. Ils comptent comme des places prises et de l'argent dépensé.
export function bilan(E,eng={}){
 const c={};for(const [i,[t]] of Object.entries(E.r))(c[t]??=[]).push(i);
 return Object.entries(E.t).map(([id,t])=>{const l=c[id]||[],en=eng[id]?.n||0,es=eng[id]?.s||0,need=Math.max(0,E.g.min-l.length-en),cost=need*E.g.price,b=typeof t.b==='number'?t.b:null;return{id,n:t.n,l,c:l.length,en,es,need,cost,b,max:b===null?null:b-es-cost}});
}
const prolonger=(i,o)=>{if(o.s>=S_MAX)no(T`Le contrat de ${nom(i)} va déjà jusqu’en ${fin(S_MAX)}, le maximum.`);return parId.get(String(i))[3]};
// b = budget, m = à payer, vides = places encore vides après le mouvement : le prix minimum est gardé pour chacune.
function payer(E,x,m,vides){
 if(!(m>0))return;if(x.b===null)no(T`Renseigne d’abord le budget de ${x.n} dans l’onglet Suivi.`);
 const libre=x.b-x.es,eng=x.es?T`, ${eur(x.es)} engagés aux enchères`:'';if(m>libre)no(T`Le manager n’a pas le budget. (${x.n}${eng})`);const max=libre-vides*E.g.price;
 if(m>max)no(T`Le manager n’a pas le budget pour valider ce transfert puis compléter son effectif derrière. (${x.n} : ${eur(Math.max(0,max))} maximum pour ce transfert, ${eur(m)} à payer${eng})`);
}
// Mouvement enregistré : r coureur, f → t équipes (t vide = libéré), fs → s contrats, p payé par t dont e = salaire de prolongation.
// Échange : r2 donné par t à f, fs2 → s2 contrats, e2 = salaire de prolongation payé par f. e et e2 disparaissent. a, a2 = mouvements précédents.
// X = enchères en cours, s'il y en a.
export function transferer(E,id,{r,t='',montant=0,r2='',ext=false,ext2=false},X){
 for(const i of[r,r2])if(X?.l?.[i])no(T`${nom(i)} est encore aux enchères, ou attend le choix de son contrat.`);
 const o=contrat(E,r);if(!o)no(T`${nom(r)} est sans équipe : il passe par les enchères.`);
 const f=o.t;if(t&&!E.t[t])no(T`Cette équipe n’existe plus.`);if(f===t)no(T`Ce coureur est déjà dans cette équipe.`);
 if(!Number.isInteger(montant)||montant<0)no(T`Montant invalide.`);
 const o2=r2?contrat(E,r2):null;if(r2&&(!t||o2?.t!==t))no(T`${nom(r2)} doit appartenir à l’équipe de l’acheteur pour être échangé.`);
 const e=t&&ext?prolonger(r,o):0,e2=o2&&ext2?prolonger(r2,o2):0,p=(t?montant:0)+e,s=t?(e?S_MAX:o.s):0,s2=o2?(e2?S_MAX:o2.s):0;
 const B0=bilan(E,X?.e),A=B0.find(x=>x.id===t),V=B0.find(x=>x.id===f),vides=(x,d)=>Math.max(0,E.g.min-x.c-x.en-d);
 if(A&&!r2&&A.c+A.en>=EFFECTIF_MAX)no(T`Transfert refusé : ${A.n} a déjà ${A.c} coureurs${A.en?T` et ${A.en} aux enchères`:''}, le maximum est de ${EFFECTIF_MAX}.`);
 if(p-e>0&&V.b===null)no(T`Renseigne d’abord le budget de ${V.n} dans l’onglet Suivi.`);
 if(A)payer(E,A,p,vides(A,r2?0:1));if(e2)payer(E,{...V,b:V.b===null?null:V.b+p-e},e2,vides(V,0));
 const N=structuredClone(E);if(t)N.r[r]=[t,s];else delete N.r[r];if(r2)N.r[r2]=[f,s2];
 solde(N,t,-p);solde(N,f,p-e-e2);
 // tn est enregistré en français, et traduit à l'affichage par recit.
 const l={r,f,t,fn:V.n,tn:t?A.n:'Sans équipe',fs:o.s,s,p,...(e?{e}:{}),...(r2?{r2,fs2:o2.s,s2}:{}),...(e2?{e2}:{}),...(E.m[r]?{a:E.m[r]}:{}),...(r2&&E.m[r2]?{a2:E.m[r2]}:{})};
 N.m[r]=id;if(r2)N.m[r2]=id;
 return{E:N,l,texte:nom(r)+DP+recit(l)};
}
const solde=(E,i,v)=>{const t=E.t[i];if(t&&v)t.b=(typeof t.b==='number'?t.b:0)+v};
export const annulable=(E,l)=>!l.x&&E.m[l.r]===l.id&&(!l.r2||E.m[l.r2]===l.id);
// Un budget peut devenir négatif ici : le vendeur rend l'argent même s'il l'a déjà dépensé. L'autre cas est l'attribution d'un coureur (js/regles-complements.js).
// Une enchère remportée (k = 'enchere') est un mouvement sans équipe de départ, avec p = mise + salaires et e = salaires : l'annuler rend le coureur libre.
export function annuler(E,l,X){
 if(l.x)no(T`Ce mouvement est déjà annulé.`);if(!annulable(E,l))no(T`Un des coureurs a bougé depuis : annule d’abord son mouvement le plus récent.`);
 for(const i of[l.r,l.r2])if(X?.l?.[i])no(T`${nom(i)} est aux enchères : supprime d’abord cette enchère.`);
 if(l.k==='attribution'&&X?.dettes?.[l.t])no(T`La dette de ${club(E,l.t)} est déjà doublée : annule d’abord ce doublement, dans Suivi.`);
 for(const i of[l.f,l.r2?l.t:''])if(i&&!E.t[i])no(T`Impossible d’annuler : une des équipes a été retirée.`);
 const N=structuredClone(E),p=l.p||0,e=l.e||0,e2=l.e2||0,rendre=(i,a)=>{if(a)N.m[i]=a;else delete N.m[i]};
 if(l.f)N.r[l.r]=[l.f,l.fs];else delete N.r[l.r];rendre(l.r,l.a);if(l.r2){N.r[l.r2]=[l.t,l.fs2];rendre(l.r2,l.a2)}
 solde(N,l.t,p);solde(N,l.f,-(p-e-e2));
 const b=l.f?N.t[l.f].b:0;
 return{E:N,texte:(l.f?T`Mouvement annulé : ${nom(l.r)} revient à ${equipe(N,l.f)}`:T`Mouvement annulé : ${nom(l.r)} est de nouveau sans équipe`)+(l.r2?T`, ${nom(l.r2)} à ${equipe(N,l.t)}`:'')+(p?T`, ${eur(p)} rendus à ${equipe(N,l.t)}`:'')+(e2?T`, ${eur(e2)} de prolongation rendus à ${equipe(N,l.f)}`:'')+'.'+(b<0?T` Attention : le budget de ${equipe(N,l.f)} est maintenant négatif (${eur(b)}).`:'')};
}
export function recit(l){
 const de=l.f?l.fn:T`Enchères`,vers=l.t?l.tn:T`Sans équipe`,m=l.p-(l.e||0);
 if(l.k==='enchere')return`${de} → ${vers}`+T`, fin ${fin(l.s)}`+T` · mise de ${eur(m)} + ${eur(l.e||0)} de salaire`;
 if(l.k==='attribution')return T`Attribué par un admin`+` → ${vers}`+T`, fin ${fin(l.s)}`+` · ${eur(m)}`+T` + ${eur(l.e||0)} de salaire`;
 return`${de} → ${vers}`+(l.t?T`, fin ${fin(l.s)}`:'')+(m?` · ${eur(m)}`:'')+(l.e?T` · prolongé, ${eur(l.e)} de salaire payés par ${vers}`:'')
  +(l.r2?T` · en échange de ${nom(l.r2)}, fin ${fin(l.s2)}`:'')+(l.e2?T`, prolongé, ${eur(l.e2)} de salaire payés par ${de}`:'');
}
// Contrôle du fichier de départ avant de l'enregistrer.
export function depart(d){
 const g=d?.g,ok=d?.r&&d?.t&&Number.isInteger(g?.min)&&Number.isInteger(g?.price)&&Object.values(d.t).every(t=>typeof t.n==='string'&&t.n&&Number.isInteger(t.b))&&Object.entries(d.r).every(([i,c])=>parId.has(i)&&Array.isArray(c)&&d.t[c[0]]&&[2,3].includes(c[1]));
 if(!ok)no(T`Ce fichier n’est pas un fichier de départ valide.`);
 return{r:d.r,t:d.t,g:{min:g.min,price:g.price},m:{}};
}
