// Règles des enchères, sans affichage ni base de données. firestore.rules contrôle les mêmes choses côté serveur : modifier les deux ensemble.
// Enchères X : on (ouvertes), inc (la mise comprend la 1re saison), at (lancement),
//  l {coureur: {t équipe en tête, m mise, at heure de la mise, p {équipe: sa dernière mise}, s contrat choisi après la victoire}},
//  e {équipe: {n, s}} = coureurs et argent engagés (enchères en tête, puis gagnées tant qu'elles ne sont pas versées dans l'effectif),
//  g {coureur: {t, m, s, p, at}} = enchères gagnées et versées, pour l'affichage.
// Rien ne tourne sur un serveur : une enchère est gagnée dès que l'heure est passée, même si personne n'a le site ouvert.
// Les écrans la comptent aussitôt (avecGagnes), et le premier admin connecté l'enregistre dans l'effectif (solder).
import {parId,nom,eur} from './commun.js';
import {Refus,EFFECTIF_MAX,S_MAX,fin,equipe,annuler,annulable} from './regles.js';
const no=m=>{throw new Refus(m)};
export const JOUR=864e5,PAS=500,SAISON=2;
export const salaire=i=>parId.get(String(i))[3];
export const finEnchere=l=>l.at+JOUR;
export const finChoix=l=>l.at+2*JOUR;
export const phase=(l,now)=>now<finEnchere(l)?'cours':l.s||now>=finChoix(l)?'fini':'choix';
// Ce que coûte une mise : la mise seule, ou la mise plus le salaire de la 1re saison.
export const cout=(X,i,m)=>m+(X.inc?0:salaire(i));
export const total=(X,i,l)=>cout(X,i,l.m)+(l.s===S_MAX?salaire(i):0);
export const miseMin=(X,i)=>X.l[i]?X.l[i].m+PAS:salaire(i);
export const disponible=(E,X,i)=>!E.r[i]&&!X?.l?.[i];

// Place et argent d'une équipe, enchères comprises.
export function situation(E,X,t){
 const c=Object.values(E.r).filter(x=>x[0]===t).length,{n=0,s=0}=X?.e?.[t]||{},b=E.t[t]?.b??0;
 return{c,n,s,b,places:EFFECTIF_MAX-c-n,max:b-s-Math.max(0,E.g.min-c-n-1)*E.g.price};
}
export const miseMax=(E,X,t,i)=>Math.floor((situation(E,X,t).max-(X.inc?0:salaire(i)))/PAS)*PAS;
function placer(E,X,t,i,m){
 const S=situation(E,X,t);
 if(S.places<1)no(`Effectif complet : ${S.c} coureurs sous contrat${S.n?` et ${S.n} aux enchères`:''}, le maximum est de ${EFFECTIF_MAX}.`);
 if(cout(X,i,m)>S.max)no(`Budget insuffisant : ta mise maximum est de ${eur(Math.max(0,miseMax(E,X,t,i)))}, en gardant ${eur(E.g.price)} par place à remplir jusqu’à ${E.g.min} coureurs.`);
}
export function verifierMise(E,X,t,i,m,now){
 const l=X?.l[i];
 if(!E.t[t])no('Ton équipe n’existe plus.');
 if(!X||!X.on&&!l)no('Les enchères sont closes : seules celles déjà ouvertes continuent.');
 if(E.r[i])no('Ce coureur est déjà sous contrat.');
 if(l&&phase(l,now)!=='cours')no('Cette enchère est terminée.');
 if(l?.t===t)no('Tu es déjà en tête sur ce coureur.');
 if(!Number.isInteger(m)||m%PAS)no(`Les mises vont de ${PAS} € en ${PAS} €.`);
 if(m<miseMin(X,i))no(`La mise minimum est de ${eur(miseMin(X,i))}.`);
 placer(E,X,t,i,m);
}
export function verifierDuree(E,X,t,i,s,now){
 const l=X?.l[i];
 if(!l||l.t!==t||phase(l,now)!=='choix')no('Le délai est passé, ou la durée de ce contrat est déjà fixée.');
 if(s===SAISON)return;const S=situation(E,X,t),max=S.b-S.s-Math.max(0,E.g.min-S.c-S.n)*E.g.price;
 if(salaire(i)>max)no(`Budget insuffisant pour 2 saisons : il te reste ${eur(Math.max(0,max))} une fois tes enchères et tes places vides comptées.`);
}

// Effectifs et budgets tels qu'ils sont à cette heure, avec les enchères gagnées pas encore versées.
// L'argent part dès la fin de l'enchère ; le coureur rejoint l'effectif quand la durée de son contrat est fixée.
export function avecGagnes(E,X,now){
 const G=Object.entries(X?.l||{}).filter(([i,l])=>phase(l,now)!=='cours'&&!E.r[i]&&E.t[l.t]);if(!G.length)return E;
 const N={...E,r:{...E.r},t:{...E.t}};
 for(const [i,l] of G){if(phase(l,now)==='fini')N.r[i]=[l.t,l.s||SAISON];N.t[l.t]={...N.t[l.t],b:(N.t[l.t].b??0)-total(X,i,l)}}
 return N;
}
// Engagements à ajouter à avecGagnes : enchères en cours, et places des coureurs gagnés dont le contrat reste à choisir (déjà payés).
export function engages(X,now){
 const e={};for(const [i,l] of Object.entries(X?.l||{})){const f=phase(l,now);if(f==='fini')continue;const x=e[l.t]??={n:0,s:0};x.n++;if(f==='cours')x.s+=cout(X,i,l.m)}
 return e;
}
export const gagneNonVerse=(X,t,now)=>Object.entries(X?.l||{}).reduce((a,[i,l])=>l.t===t&&phase(l,now)!=='cours'?a+total(X,i,l):a,0);
// Prochaine heure où quelque chose change tout seul.
export const echeance=(X,now)=>Math.min(Infinity,...Object.values(X?.l||{}).flatMap(l=>[finEnchere(l),l.s?0:finChoix(l)]).filter(a=>a>now));
// Marge avant de verser sans réponse : l'horloge de l'admin n'est exacte qu'à une seconde près.
const mure=(l,now)=>phase(l,now-(l.s?0:5000))==='fini';
export const aSolder=(X,now)=>Object.values(X?.l||{}).some(l=>mure(l,now));
export function solder(E,X,now,nouvelId){
 const ls=[],N=structuredClone(E),Y=structuredClone(X);
 for(const [i,l] of Object.entries(X?.l||{}))if(mure(l,now)){
  const s=l.s||SAISON,p=total(X,i,l),id=nouvelId();
  liberer(Y,i);if(N.r[i]||!N.t[l.t])continue;
  N.r[i]=[l.t,s];N.t[l.t].b=(N.t[l.t].b??0)-p;Y.g[i]={t:l.t,m:l.m,s,p,at:finEnchere(l)};
  ls.push({id,l:{k:'enchere',r:i,f:'',t:l.t,fn:'Enchères',tn:N.t[l.t].n,fs:0,s,p,at:finEnchere(l),...(s===S_MAX?{e:salaire(i)}:{}),...(E.m[i]?{a:E.m[i]}:{})}});N.m[i]=id;
 }
 return{E:N,X:Y,ls};
}
const engager=(X,t,n,s)=>{const x=X.e[t]??={n:0,s:0};x.n+=n;x.s+=s};
function liberer(X,i){const l=X.l[i];engager(X,l.t,-1,-total(X,i,l));delete X.l[i]}

// Commandes des admins. Chacune renvoie {E, X, texte}.
export function lancer(E,X,inc,now){
 if(X?.on||Object.keys(X?.l||{}).length)no('Des enchères sont déjà en cours.');
 const sans=Object.values(E.t).find(t=>typeof t.b!=='number');if(sans)no(`Renseigne d’abord le budget de ${sans.n} dans l’onglet Suivi.`);
 return{E,X:{on:true,inc,at:now,l:{},e:Object.fromEntries(Object.keys(E.t).map(t=>[t,{n:0,s:0}])),g:{},d:X?.d??null},texte:'Les enchères sont lancées.'};
}
export function ouvrir(E,X,on){
 if(!X)no('Aucune enchère n’a été lancée.');
 return{E,X:{...X,on},texte:on?'Les enchères sont rouvertes.':'Enchères clôturées : plus aucun coureur ne peut être mis aux enchères. Celles déjà ouvertes vont jusqu’au bout de leurs 24 heures.'};
}
export function supprimer(E,X,i){
 if(!X?.l[i])no('Cette enchère n’existe plus.');const N=structuredClone(X);liberer(N,i);
 return{E,X:N,texte:`Enchère supprimée : ${nom(i)} est de nouveau disponible.`};
}
// Erreur de saisie : la mise en tête est retirée et la meilleure mise encore possible reprend, avec un nouveau délai de 24 heures.
export function retirerMise(E,X,i,now){
 const l=X?.l[i];if(!l||phase(l,now)!=='cours')no('Cette enchère est terminée.');
 const N=structuredClone(X),p={...l.p};delete p[l.t];liberer(N,i);const de=equipe(E,l.t);
 for(const [t,m] of Object.entries(p).sort((a,b)=>b[1]-a[1])){
  try{placer(E,N,t,i,m)}catch{delete p[t];continue}
  N.l[i]={t,m,at:now,p};engager(N,t,1,cout(N,i,m));
  return{E,X:N,texte:`Mise de ${de} retirée : ${equipe(E,t)} reprend la tête sur ${nom(i)} à ${eur(m)}.`};
 }
 return{E,X:N,texte:`Mise de ${de} retirée : ${nom(i)} est de nouveau disponible.`};
}
// Remise à zéro : annule les enchères remportées, et rien d'autre. Un transfert reste en place, sauf s'il porte sur un coureur
// gagné aux enchères (ou sur un coureur échangé contre lui, puis rebougé) : il n'a plus d'objet et s'annule avec l'enchère.
// L = mouvements non annulés depuis le lancement. Renvoie l'état et les identifiants des mouvements annulés.
export function sansEncheres(E,X,L){
 const M=new Map(L.map(l=>[l.id,l])),S=new Set(L.filter(l=>l.k==='enchere').map(l=>l.id)),recommencer=()=>no('Un autre admin vient d’enregistrer un mouvement. Recommence.');
 for(const i of Object.keys(X?.g||{}))if(!L.some(l=>l.k==='enchere'&&l.r===i))recommencer();
 for(const id of S){const l=M.get(id);for(const i of[l.r,l.r2])if(i)for(let k=E.m[i];k!==id;){const x=M.get(k);if(!x)recommencer();S.add(k);k=x.r===i?x.a:x.a2}}
 const ids=[...S];
 while(S.size){const l=[...S].map(k=>M.get(k)).find(l=>annulable(E,l));if(!l)recommencer();E=annuler(E,l).E;S.delete(l.id)}
 return{E,ids};
}
