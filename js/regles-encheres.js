// Règles des enchères, sans affichage ni base de données. firestore.rules contrôle les mêmes choses côté serveur : modifier les deux ensemble.
// Enchères X : on (ouvertes), at (lancement),
//  l {coureur: {t équipe en tête, m mise, at heure de la mise, p {équipe: sa dernière mise}, s contrat choisi après la victoire}},
//  e {équipe: {n, s}} = coureurs et argent engagés, mise et salaire compris (enchères en tête, puis gagnées tant qu'elles ne sont pas versées dans l'effectif),
//  g {coureur: {t, m, s, p, at}} = enchères gagnées et versées, pour l'affichage.
//  dettes {équipe: true} = dettes déjà doublées après ces enchères (js/regles-complements.js).
//  ouv, ferm = ouverture et fermeture programmées (facultatives), neuf = l'ouverture commence une nouvelle série au lieu de rouvrir la précédente.
// Rien ne tourne sur un serveur : une enchère est gagnée dès que l'heure est passée, même si personne n'a le site ouvert.
// Les écrans la comptent aussitôt (avecGagnes), et le premier admin connecté l'enregistre dans l'effectif (solder).
import {parId,nom,eur} from './commun.js';
import {T} from './langue.js';
import {no,EFFECTIF_MAX,S_MAX,fin,equipe,annuler,annulable} from './regles.js';
// Enchères telles qu'elles sont à cette heure : ouvertes ou closes toutes seules si l'heure programmée est passée. firestore.rules fait le même calcul.
// Tout le code reçoit ce résultat. Le premier admin connecté l'enregistre. Renvoie X lui-même si rien n'a changé.
export function aHeure(X,now){
 const o=X?.ouv&&now>=X.ouv,f=X?.ferm&&now>=X.ferm;if(!o&&!f)return X;
 const {ouv,ferm,neuf,...N}=X;if(o){N.on=true;if(neuf){N.at=ouv;N.g={};delete N.dettes}}
 if(f)N.on=false;else if(ferm)N.ferm=ferm;return N;
}
export const JOUR=864e5,PAS=500,SAISON=2;
export const salaire=i=>parId.get(String(i))[3];
// Fin de contrat la plus lointaine pour un coureur remporté aux enchères : la fin du cycle, et 2 saisons au plus à partir de 79 de moyenne.
// En S16, les deux limites donnent S17 : la règle ne compte qu'en première saison d'un cycle.
export const MOYENNE_LIMITEE=79,SAISONS_LIMITEES=2;
export const finMax=(i,saison=SAISON)=>parId.get(String(i))[2]>=MOYENNE_LIMITEE?Math.min(S_MAX,saison+SAISONS_LIMITEES-1):S_MAX;
export const finEnchere=l=>l.at+JOUR;
export const finChoix=l=>l.at+2*JOUR;
export const phase=(l,now)=>now<finEnchere(l)?'cours':l.s||now>=finChoix(l)?'fini':'choix';
// Le salaire n'est jamais compris dans la mise : le gagnant paie sa mise, plus un salaire par saison de contrat. Sans choix, une saison.
export const salaires=(i,s)=>salaire(i)*((s||SAISON)-SAISON+1);
export const total=(i,l)=>l.m+salaires(i,l.s);
export const miseMin=(X,i)=>X.l[i]?X.l[i].m+PAS:salaire(i);
export const disponible=(E,X,i)=>!E.r[i]&&!X?.l?.[i];

// Place et argent d'une équipe, enchères comprises. max = ce qu'elle peut encore dépenser pour un coureur, mise et salaire ensemble.
export function situation(E,X,t){
 const c=Object.values(E.r).filter(x=>x[0]===t).length,{n=0,s=0}=X?.e?.[t]||{},b=E.t[t]?.b??0;
 return{c,n,s,b,places:EFFECTIF_MAX-c-n,max:b-s-Math.max(0,E.g.min-c-n-1)*E.g.price};
}
export const miseMax=(E,X,t,i)=>Math.floor((situation(E,X,t).max-salaire(i))/PAS)*PAS;
function placer(E,X,t,i,m){
 const S=situation(E,X,t);
 if(S.places<1)no(T`Effectif complet : ${S.c} coureurs sous contrat${S.n?T` et ${S.n} aux enchères`:''}, le maximum est de ${EFFECTIF_MAX}.`);
 if(m+salaire(i)>S.max)no(T`Budget insuffisant : ta mise maximum sur ce coureur est de ${eur(Math.max(0,miseMax(E,X,t,i)))}, en payant son salaire (${eur(salaire(i))}) et en gardant ${eur(E.g.price)} par place à remplir jusqu’à ${E.g.min} coureurs.`);
}
export function verifierMise(E,X,t,i,m,now){
 const l=X?.l[i];
 if(!E.t[t])no(T`Ton équipe n’existe plus.`);
 if(!X||!X.on&&!l)no(T`Les enchères sont closes : seules celles déjà ouvertes continuent.`);
 if(E.r[i])no(T`Ce coureur est déjà sous contrat.`);
 if(l&&phase(l,now)!=='cours')no(T`Cette enchère est terminée.`);
 if(l?.t===t)no(T`Tu es déjà en tête sur ce coureur.`);
 if(!Number.isInteger(m)||m%PAS)no(T`Les mises vont de ${eur(PAS)} en ${eur(PAS)}.`);
 if(m<miseMin(X,i))no(T`La mise minimum est de ${eur(miseMin(X,i))}.`);
 placer(E,X,t,i,m);
}
export function verifierDuree(E,X,t,i,s,now){
 const l=X?.l[i];
 if(!l||l.t!==t||phase(l,now)!=='choix')no(T`Le délai est passé, ou la durée de ce contrat est déjà fixée.`);
 if(s>finMax(i))no(T`Un coureur à ${MOYENNE_LIMITEE} de moyenne ou plus signe pour ${SAISONS_LIMITEES} saisons au maximum.`);
 if(s===SAISON)return;const S=situation(E,X,t),max=S.b-S.s-Math.max(0,E.g.min-S.c-S.n)*E.g.price;
 if(salaire(i)>max)no(T`Budget insuffisant pour 2 saisons : il te reste ${eur(Math.max(0,max))} une fois tes enchères et tes places vides comptées.`);
}

// Effectifs et budgets tels qu'ils sont à cette heure, avec les enchères gagnées pas encore versées.
// L'argent part dès la fin de l'enchère ; le coureur rejoint l'effectif quand la durée de son contrat est fixée.
export function avecGagnes(E,X,now){
 const G=Object.entries(X?.l||{}).filter(([i,l])=>phase(l,now)!=='cours'&&!E.r[i]&&E.t[l.t]);if(!G.length)return E;
 const N={...E,r:{...E.r},t:{...E.t}};
 for(const [i,l] of G){if(phase(l,now)==='fini')N.r[i]=[l.t,l.s||SAISON];N.t[l.t]={...N.t[l.t],b:(N.t[l.t].b??0)-total(i,l)}}
 return N;
}
// Engagements à ajouter à avecGagnes : enchères en cours, et places des coureurs gagnés dont le contrat reste à choisir (déjà payés).
export function engages(X,now){
 const e={};for(const [i,l] of Object.entries(X?.l||{})){const f=phase(l,now);if(f==='fini')continue;const x=e[l.t]??={n:0,s:0};x.n++;if(f==='cours')x.s+=total(i,l)}
 return e;
}
export const gagneNonVerse=(X,t,now)=>Object.entries(X?.l||{}).reduce((a,[i,l])=>l.t===t&&phase(l,now)!=='cours'?a+total(i,l):a,0);
// Prochaine heure où quelque chose change tout seul.
export const echeance=(X,now)=>Math.min(Infinity,...[X?.ouv,X?.ferm].filter(a=>a>now),...Object.values(X?.l||{}).flatMap(l=>[finEnchere(l),l.s?0:finChoix(l)]).filter(a=>a>now));
// Marge avant de verser sans réponse : l'horloge de l'admin n'est exacte qu'à une seconde près.
const mure=(l,now)=>phase(l,now-(l.s?0:5000))==='fini';
export const aSolder=(X,now)=>Object.values(X?.l||{}).some(l=>mure(l,now));
export function solder(E,X,now,nouvelId){
 const ls=[],N=structuredClone(E),Y=structuredClone(X);
 for(const [i,l] of Object.entries(X?.l||{}))if(mure(l,now)){
  const s=l.s||SAISON,p=total(i,l),id=nouvelId();
  liberer(Y,i);if(N.r[i]||!N.t[l.t])continue;
  N.r[i]=[l.t,s];N.t[l.t].b=(N.t[l.t].b??0)-p;Y.g[i]={t:l.t,m:l.m,s,p,at:finEnchere(l)};
  ls.push({id,l:{k:'enchere',r:i,f:'',t:l.t,fn:'Enchères',tn:N.t[l.t].n,fs:0,s,p,at:finEnchere(l),e:salaires(i,s),o:l.p||{},...(E.m[i]?{a:E.m[i]}:{})}});N.m[i]=id;
 }
 return{E:N,X:Y,ls};
}
const engager=(X,t,n,s)=>{const x=X.e[t]??={n:0,s:0};x.n+=n;x.s+=s};
function liberer(X,i){const l=X.l[i];engager(X,l.t,-1,-total(i,l));delete X.l[i]}

// Commandes des admins. Chacune renvoie {E, X, texte}.
const budgets=E=>{const sans=Object.values(E.t).find(t=>typeof t.b!=='number');if(sans)no(T`Renseigne d’abord le budget de ${sans.n} dans l’onglet Suivi.`)};
const vierges=E=>Object.fromEntries(Object.keys(E.t).map(t=>[t,{n:0,s:0}]));
export function lancer(E,X,now){
 if(X?.on||Object.keys(X?.l||{}).length)no(T`Des enchères sont déjà en cours.`);
 budgets(E);
 return{E,X:{on:true,at:now,l:{},e:vierges(E),g:{},d:X?.d??null,...(X?.ferm?{ferm:X.ferm}:{})},texte:T`Les enchères sont lancées.`};
}
export function ouvrir(E,X,on){
 if(!X)no(T`Aucune enchère n’a été lancée.`);
 // Une décision à la main l'emporte sur le programme. Rouvrir garde la fermeture prévue.
 const {ouv,ferm,neuf,...N}=X;
 return{E,X:{...N,on,...(on&&ferm?{ferm}:{})},texte:on?T`Les enchères sont rouvertes.`:T`Enchères clôturées : plus aucun coureur ne peut être mis aux enchères. Celles déjà ouvertes vont jusqu’au bout de leurs 24 heures.`};
}
// Fin immédiate : chaque enchère en cours est gagnée par l'équipe en tête, à sa mise actuelle. Sa dernière mise est datée de 24 heures plus tôt :
// les écrans et firestore.rules la voient finie, sans rien d'autre à changer. 5 secondes de marge, car l'horloge de l'admin n'est pas exacte.
// Contrat d'une saison pour tous, y compris les coureurs gagnés plus tôt dont la durée restait à choisir : un admin peut ensuite corriger.
export function finir(E,X,now){
 const L=Object.entries(X?.l||{}).filter(([,l])=>phase(l,now)!=='fini');if(!X?.on&&!L.length)no(T`Aucune enchère n’est en cours.`);
 const {ouv,ferm,neuf,...N}=X,at=Math.max(now-5000,X.at)-JOUR;
 return{E,X:{...N,on:false,l:{...X.l,...Object.fromEntries(L.map(([i,l])=>[i,{...l,at:Math.min(l.at,at),s:SAISON}]))}},texte:T`Enchères terminées. Coureurs attribués pour 1 saison : ${L.length}.`};
}
// Correction par un admin : montant de la mise et durée du contrat, même une fois le coureur dans l'effectif. s = 0 : durée laissée au gagnant.
// vu = {t, m} affichés à l'admin : si une mise vient de passer, rien n'est changé. l = dernier mouvement du coureur.
// Un mouvement ne se modifie pas : l'ancien est annulé, et un nouveau le remplace à la même date.
export function corriger(E,X,i,m,s,vu,now,id,l){
 if(!Number.isInteger(m)||m%PAS)no(T`Les mises vont de ${eur(PAS)} en ${eur(PAS)}.`);if(m<salaire(i))no(T`La mise minimum est de ${eur(salaire(i))}.`);
 if(s>finMax(i))no(T`Un coureur à ${MOYENNE_LIMITEE} de moyenne ou plus signe pour ${SAISONS_LIMITEES} saisons au maximum.`);
 const x=X?.l[i],verse=!x&&l?.k==='enchere'&&l.r===i?l:null,g=X?.g?.[i],avant=x||g;
 if(!avant||avant.t!==vu.t||avant.m!==vu.m||x&&phase(x,now)==='fini')no(T`Cette enchère vient de changer. Vérifie, puis recommence.`);
 if(!x&&(!verse||!annulable(E,l)))no(T`Ce coureur a bougé depuis : annule d’abord son mouvement le plus récent, dans Suivi.`);
 const t=avant.t,duree=x&&phase(x,now)==='cours'?0:s||(x?0:SAISON),ancien=x?total(i,x):l.p,p=total(i,{m,s:duree}),d=p-ancien;
 if(m===avant.m&&duree===(avant.s||0))no(T`Rien n’a changé.`);
 const S=situation(E,X,t),reste=S.b-S.s-Math.max(0,E.g.min-S.c-S.n)*E.g.price;if(d>0&&d>reste)no(T`Budget insuffisant : il reste ${eur(Math.max(0,reste))} à ${equipe(E,t)}, une fois ses enchères et ses places vides comptées.`);
 const Y=structuredClone(X),texte=T`Enchère corrigée : ${nom(i)}, ${equipe(E,t)}, mise de ${eur(m)}`+(duree?T`, fin ${fin(duree)}`:'')+'.';
 if(x){Y.l[i]={...x,m,p:{...x.p,[t]:m},...(duree?{s:duree}:{})};engager(Y,t,0,d);return{E,X:Y,texte}}
 const N=structuredClone(E),{id:_,u,mail,...reprise}=l;N.r[i]=[t,duree];N.t[t].b-=d;N.m[i]=id;Y.g[i]={...g,m,s:duree,p};
 return{E:N,X:Y,x:true,l:{...reprise,s:duree,p,e:salaires(i,duree),o:{...l.o,[t]:m}},texte};
}
// Annulation par un admin, à tout moment : enchère en cours, contrat à choisir, ou coureur déjà dans l'effectif.
export function retirer(E,X,i,l){
 if(X?.l[i])return supprimer(E,X,i);
 if(l?.k!=='enchere'||l.r!==i)no(T`Ce coureur a bougé depuis : annule d’abord son mouvement le plus récent, dans Suivi.`);
 return{...annuler(E,l,X),x:true};
}
// Une nouvelle série commence si la précédente est finie, ou s'il n'y en a jamais eu. Sinon, l'ouverture programmée rouvre celle qui est close.
export const nouvelleSerie=(X,now)=>!X?.at||Object.values(X.l).every(l=>phase(l,now)==='fini');
// ouv et ferm : heures en millisecondes, 0 pour aucune. Remplace le programme précédent.
export function programmer(E,X,ouv,ferm,now){
 if(X?.on&&ouv)no(T`Les enchères sont déjà ouvertes.`);
 if(ouv&&ouv<=now)no(T`La date d’ouverture est déjà passée.`);
 if(ferm&&ferm<=now)no(T`La date de fermeture est déjà passée.`);
 if(ferm&&ouv&&ferm<=ouv)no(T`La fermeture doit venir après l’ouverture.`);
 if(ferm&&!ouv&&!X?.on)no(T`Choisis aussi une date d’ouverture.`);
 if(ouv)budgets(E);
 const {ouv:_,ferm:__,neuf,...N}=X||{on:false,at:0,l:{},g:{},d:null};
 return{E,X:{...N,e:{...vierges(E),...N.e},...(ouv?{ouv,...(nouvelleSerie(X,now)?{neuf:true}:{})}:{}),...(ferm?{ferm}:{})},texte:ouv||ferm?T`Programme enregistré.`:T`Plus rien n’est programmé.`};
}
export function supprimer(E,X,i){
 if(!X?.l[i])no(T`Cette enchère n’existe plus.`);const N=structuredClone(X);liberer(N,i);
 return{E,X:N,texte:T`Enchère supprimée : ${nom(i)} est de nouveau disponible.`};
}
// Erreur de saisie : la mise en tête est retirée et la meilleure mise encore possible reprend, avec un nouveau délai de 24 heures.
export function retirerMise(E,X,i,now){
 const l=X?.l[i];if(!l||phase(l,now)!=='cours')no(T`Cette enchère est terminée.`);
 const N=structuredClone(X),p={...l.p};delete p[l.t];liberer(N,i);const de=equipe(E,l.t);
 for(const [t,m] of Object.entries(p).sort((a,b)=>b[1]-a[1])){
  try{placer(E,N,t,i,m)}catch{delete p[t];continue}
  N.l[i]={t,m,at:now,p};engager(N,t,1,total(i,N.l[i]));
  return{E,X:N,texte:T`Mise de ${de} retirée : ${equipe(E,t)} reprend la tête sur ${nom(i)} à ${eur(m)}.`};
 }
 return{E,X:N,texte:T`Mise de ${de} retirée : ${nom(i)} est de nouveau disponible.`};
}
// Remise à zéro : annule les enchères remportées, avec les coureurs attribués et les dettes doublées ensuite, et rien d'autre. Un transfert reste en place, sauf s'il porte sur un coureur
// gagné aux enchères (ou sur un coureur échangé contre lui, puis rebougé) : il n'a plus d'objet et s'annule avec l'enchère.
// L = mouvements non annulés depuis le lancement. Renvoie l'état et les identifiants des mouvements annulés.
export function sansEncheres(E,X,L){
 const M=new Map(L.map(l=>[l.id,l])),S=new Set(L.filter(l=>l.k==='enchere'||l.k==='attribution').map(l=>l.id)),D=L.filter(l=>l.dette),recommencer=()=>no(T`Un autre admin vient d’enregistrer un mouvement. Recommence.`);
 for(const i of Object.keys(X?.g||{}))if(!L.some(l=>l.k==='enchere'&&l.r===i))recommencer();
 for(const id of S){const l=M.get(id);for(const i of[l.r,l.r2])if(i)for(let k=E.m[i];k!==id;){const x=M.get(k);if(!x)recommencer();S.add(k);k=x.r===i?x.a:x.a2}}
 for(const t of Object.keys(X?.dettes||{}))if(!D.some(l=>l.t===t))recommencer();
 const ids=[...S,...D.map(l=>l.id)];
 if(D.length){E=structuredClone(E);for(const l of D)if(E.t[l.t])E.t[l.t].b-=l.p}
 while(S.size){const l=[...S].map(k=>M.get(k)).find(l=>annulable(E,l));if(!l)recommencer();E=annuler(E,l).E;S.delete(l.id)}
 return{E,ids};
}
