// Accès à Firebase : connexion, lecture en direct et transactions.
import * as fb from '../vendor/firebase.js';
import {config,emulateurs} from './config.js';
import {T,anglais} from './langue.js';
import {Refus,S_MAX,vuePublique,effectifsParEquipe} from './regles.js';
import {aHeure,solder,aSolder,lancer,programmer,corriger,retirer,sansEncheres,verifierMise,verifierDuree,salaire} from './regles-encheres.js';
import {attribuer,doubler} from './regles-complements.js';
import {poser,oter,remplacer,resumer,SAISON_UCI} from './regles-uci.js';
import {VIDE} from './regles-calendrier.js';
import * as liaisons from './regles-liaisons.js';
import {completer} from './parcours.js';
import {publier} from './regles-historique.js';
import {COUREURS} from './donnees.js';
export const pret=!!config;
let db,auth,fenetre,ETAT,PUBLIC,MVT,ENCH,SAL,UCI,CAL;
// Sur téléphone et dans Safari, Firebase prépare la fenêtre de connexion Google avant tout le reste. Si Google ne répond pas (bloqueur, réseau),
// il fait alors attendre une minute ou plus la connexion et toutes les données. Ici, cette fenêtre se prépare à côté, sans rien bloquer.
class Fenetre extends(fb.browserPopupRedirectResolver){get _shouldInitProactively(){return false}get tot(){return super._shouldInitProactively}}
// Safari, et tous les navigateurs d'un iPhone : après un rechargement, Firestore n'y reçoit souvent plus rien par son canal habituel. Il passe donc par des requêtes simples.
const SAFARI=/AppleWebKit/.test(navigator.userAgent)&&!/Chrom(e|ium)\/|Android/.test(navigator.userAgent);
if(pret){
 const app=fb.initializeApp(config);db=fb.initializeFirestore(app,SAFARI?{experimentalForceLongPolling:true}:{});auth=fb.initializeAuth(app,{popupRedirectResolver:Fenetre,persistence:[fb.indexedDBLocalPersistence,fb.browserLocalPersistence,fb.browserSessionPersistence]});auth.languageCode=anglais?'en':'fr';
 if(emulateurs){fb.connectFirestoreEmulator(db,'127.0.0.1',emulateurs.firestore);fb.connectAuthEmulator(auth,'http://127.0.0.1:'+emulateurs.auth,{disableWarnings:true})}
 // Safari n'ouvre la fenêtre que si elle est prête avant le clic.
 fenetre=auth._popupRedirectResolver;if(fenetre.tot)fenetre._initialize(auth).catch(()=>{});
 ETAT=fb.doc(db,'prive/etat');PUBLIC=fb.doc(db,'public/effectifs');MVT=fb.collection(db,'mouvements');
 ENCH=fb.doc(db,'public/encheres');SAL=fb.doc(db,'prive/salaires');UCI=fb.doc(db,'public/uci');CAL=fb.doc(db,'public/calendrier');
}
const lire=(ref,ok,ko)=>fb.onSnapshot(ref,s=>{if(s.exists()||!s.metadata.fromCache)ok(s.data()??null)},ko);
// Données publiques : la dernière version reçue est gardée dans le navigateur et donnée tout de suite, avant la réponse de Firebase.
// ok(données, direct) : direct est faux pour cette copie. Rien n'est enregistré à partir d'elle : chaque écriture relit la base.
const MEMOIRE='donnees-v1-';
function garder(cle,suivre,ok,ko){
 // Un document absent (enchères jamais lancées) se garde aussi : null.
 let v;try{v=JSON.parse(localStorage.getItem(MEMOIRE+cle)??undefined)}catch{}
 const oublier=()=>{try{localStorage.removeItem(MEMOIRE+cle)}catch{}};
 if(v!==undefined)ok(v,false);
 return suivre(d=>{ok(d,true);try{localStorage.setItem(MEMOIRE+cle,JSON.stringify(d))}catch{oublier()}},e=>{oublier();ko(e)});
}
export const suivrePublic=(ok,ko)=>garder('effectifs',(f,g)=>lire(PUBLIC,f,g),ok,ko);
export const suivreEtat=(ok,ko)=>lire(ETAT,ok,ko);
// sorte : un seul genre de mouvement (l.k). Trié ici, car trier aussi dans la base demanderait un index à créer dans la console Firebase.
export const suivreMouvements=(n,ok,ko,sorte)=>fb.onSnapshot(sorte?fb.query(MVT,fb.where('k','==',sorte)):fb.query(MVT,fb.orderBy('at','desc'),fb.limit(n)),s=>ok(s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>b.at-a.at).slice(0,n)),ko);
// Heure du serveur : celle d'un téléphone peut être décalée de plusieurs minutes, ce qui fausserait les chronos.
let ecart=0;
export const horloge=()=>Date.now()+ecart;
export async function regler(){try{const t=Date.now(),r=await fetch('index.html',{method:'HEAD',cache:'no-store'}),d=Date.parse(r.headers.get('date')),e=d+500-(t+Date.now())/2;if(Math.abs(e)>2000)ecart=e}catch{}}
// Dans le code, l'heure des mises est un nombre de millisecondes ; dans la base, une date posée par le serveur.
const mises=(X,f)=>X&&{...X,l:Object.fromEntries(Object.entries(X.l).map(([i,l])=>[i,{...l,at:f(l.at)}]))};
const lireX=X=>mises(X,a=>a?.toMillis?.()??horloge()),ecrireX=X=>mises(X,a=>fb.Timestamp.fromMillis(a));
export const suivreEncheres=(ok,ko)=>garder('encheres',(f,g)=>fb.onSnapshot(ENCH,s=>{if(s.exists()||!s.metadata.fromCache)f(lireX(s.data({serverTimestamps:'estimate'})??null))},g),ok,ko);
const qui=()=>{const u=auth.currentUser;return{at:horloge(),u:u.displayName||u.email.split('@')[0],mail:u.email.toLowerCase()}};
const refuse=e=>e?.code==='permission-denied';
// Tant que les nouvelles règles ne sont pas copiées dans la console Firebase, les enchères sont illisibles : le reste du site continue.
const encheres=async tx=>{try{return lireX((await tx.get(ENCH)).data()??null)}catch(e){if(refuse(e))return null;throw e}};
// Historique public : écrit dans la même transaction que les mouvements. H = {mouvement: version publique, ou null pour l'enlever}.
// Rangé avec les captures : la règle de profils/ convient (lecture publique, écriture par les admins).
const HIST=()=>fb.doc(db,'profils/historique');
const ecrireH=(tx,H,plus)=>{if(plus||Object.keys(H).length)tx.set(HIST(),{...plus,m:Object.fromEntries(Object.entries(H).map(([i,l])=>[i,l??fb.deleteField()]))},{merge:true})};
export const suivreHistorique=(ok,ko)=>lire(HIST(),d=>ok(d?.m||{}),ko);
// À la connexion d'un admin : rattrape ce qui manque. Tout la première fois, puis les derniers mouvements, qu'un onglet resté sur une ancienne version a pu enregistrer.
export async function completerHistorique(){
 const h=(await fb.getDoc(HIST())).data(),L=(await fb.getDocs(h?.c?fb.query(MVT,fb.orderBy('at','desc'),fb.limit(100)):MVT)).docs.filter(d=>!!publier(d.data())!==!!h?.m?.[d.id]);
 if(h?.c&&!L.length)return;
 // Relus dans la transaction : un mouvement annulé entre-temps ne revient pas.
 await fb.runTransaction(db,async tx=>{const D=await Promise.all(L.map(d=>tx.get(d.ref)));ecrireH(tx,Object.fromEntries(D.map(d=>[d.id,publier(d.data())])),{c:true})});
}
const ecrireE=(tx,E)=>{tx.set(ETAT,{...E,c:effectifsParEquipe(E)});tx.set(PUBLIC,vuePublique(E))};

// Chaque écriture relit l'état dans une transaction : deux achats simultanés ne peuvent pas dépasser un budget.
// Les enchères terminées sont d'abord versées dans les effectifs. mvt = id du mouvement à relire, pour une annulation.
// mvt peut être une fonction de l'état. fn(état, id, mouvement, enchères) renvoie {E, X?, l?, ls?, x?, c?, texte}. ls = plusieurs mouvements [{id, l}]. c = {adresse: champs du compte}, null efface un champ.
export function agir(fn,cible){
 const neuf=fb.doc(MVT);
 return fb.runTransaction(db,async tx=>{
  const s=await tx.get(ETAT);if(!s.exists())throw new Refus(T`Les effectifs de départ ne sont pas encore chargés.`);
  const mvt=typeof cible==='function'?cible(s.data()):cible,ref=mvt?fb.doc(MVT,mvt):neuf;
  let l=null;if(mvt){const m=await tx.get(ref);if(!m.exists())throw new Refus(T`Ce mouvement n’existe plus.`);l={...m.data(),id:mvt}}
  const brut=await encheres(tx),X=aHeure(brut,horloge()),v=X&&aSolder(X,horloge())?solder(s.data(),X,horloge(),()=>fb.doc(MVT).id):{E:s.data(),X,ls:[]};
  const o=fn(v.E,neuf.id,l,v.X),q=qui(),H={};let Y=o.X||v.X;
  if(o.x&&!o.l&&l.k==='enchere'&&Y?.g[l.r]){Y={...Y,g:{...Y.g}};delete Y.g[l.r]}
  ecrireE(tx,o.E);if(Y&&Y!==brut)tx.set(ENCH,ecrireX(Y));
  // Ce qui est enregistré reste en français : chaque écran le traduit à l'affichage.
  for(const g of v.ls){tx.set(fb.doc(MVT,g.id),{...g.l,mail:q.mail,u:'fin de l’enchère'});H[g.id]=publier(g.l)}
  // Une enchère corrigée garde sa date.
  if(o.l){const c={...o.l,...q,at:o.l.at||q.at};tx.set(neuf,c);const p=publier(c);if(p)H[neuf.id]=p}
  for(const g of o.ls||[]){const c={...g.l,...q},p=publier(c);tx.set(fb.doc(MVT,g.id),c);if(p)H[g.id]=p}
  if(o.x){tx.update(ref,{x:q});if(publier(l))H[ref.id]=null}
  ecrireH(tx,H);
  for(const [m,x] of Object.entries(o.c||{}))tx.set(fb.doc(db,'comptes',m),Object.fromEntries(Object.entries(x).map(([k,v])=>[k,v??fb.deleteField()])),{merge:true});
  return o.texte;
 });
}
// Correction ou annulation d'une enchère. Celles qui sont finies sont d'abord versées : le mouvement à remplacer existe alors toujours.
const surEnchere=async(i,fn)=>{if(aSolder(lireX((await fb.getDoc(ENCH)).data()??null),horloge()))await agir(E=>({E}));return agir(fn,E=>E.m[i])};
export const corrigerEnchere=(i,m,s,vu)=>surEnchere(i,(E,id,l,X)=>corriger(E,X,i,m,s,vu,horloge(),id,l));
export const annulerEnchere=i=>surEnchere(i,(E,_,l,X)=>retirer(E,X,i,l));
export const attribuerCoureur=(t,i)=>agir((E,id,_,X)=>attribuer(E,X,t,i,horloge(),id));
export const doublerDettes=()=>agir((E,_,l,X)=>doubler(E,X,horloge(),()=>fb.doc(MVT).id));
export const charger=E=>fb.runTransaction(db,async tx=>{if((await tx.get(ETAT)).exists())throw new Refus(T`Les effectifs sont déjà chargés.`);ecrireE(tx,E);return T`Effectifs de départ chargés. Le site est en service.`});

// Lancement, tout de suite ou programmé : dépose aussi les salaires, que les règles de sécurité lisent pour contrôler chaque mise.
const preparer=fn=>fb.runTransaction(db,async tx=>{
 const s=await tx.get(ETAT);if(!s.exists())throw new Refus(T`Les effectifs de départ ne sont pas encore chargés.`);
 const n=horloge(),X=aHeure(lireX((await tx.get(ENCH)).data()??null),n),o=fn(s.data(),X,n);
 ecrireE(tx,o.E);tx.set(SAL,{p:Object.fromEntries(COUREURS.map(r=>[r[0],r[3]]))});tx.set(ENCH,ecrireX(o.X));
 return o.texte;
});
export const lancerEncheres=()=>preparer(lancer);
export const programmerEncheres=(ouv,ferm)=>preparer((E,X,n)=>programmer(E,X,ouv,ferm,n));
// Remise à zéro : toutes les enchères disparaissent, les remportées sont annulées et remboursées. Les transferts restent.
export async function remettreAZero(){
 const depuis=aHeure((await fb.getDoc(ENCH)).data(),horloge())?.at??0,L=(await fb.getDocs(fb.query(MVT,fb.where('at','>=',depuis)))).docs.map(d=>({...d.data(),id:d.id})).filter(l=>!l.x);
 return fb.runTransaction(db,async tx=>{
  const s=await tx.get(ETAT),X=aHeure((await tx.get(ENCH)).data(),horloge()),o=sansEncheres(s.data(),X,L),x=qui();
  ecrireE(tx,o.E);tx.set(ENCH,{on:false,at:0,l:{},e:{},g:{},d:X?.d??null});
  for(const id of o.ids)tx.update(fb.doc(MVT,id),{x});ecrireH(tx,Object.fromEntries(o.ids.map(i=>[i,null])));
  return T`Remise à zéro faite : toutes les enchères sont effacées et remboursées.`;
 });
}
// Mise d'un manager : une seule écriture, sans relecture. Le serveur la contrôle avec firestore.rules et la refuse si une autre est passée avant.
export async function miser(E,X,t,r,m){
 if(!navigator.onLine)throw new Refus(T`Pas de connexion à Internet : la mise n’est pas partie.`);
 verifierMise(E,X,t,r,m,horloge());const u=X.l[r],sal=salaire(r),plus=(q,n,s)=>({[`e.${q}.n`]:fb.increment(n),[`e.${q}.s`]:fb.increment(s)});
 await fb.updateDoc(ENCH,{d:{r,t,h:horloge()},[`l.${r}`]:{t,m,at:fb.serverTimestamp(),p:{...u?.p,[t]:m}},...plus(t,1,m+sal),...(u?plus(u.t,-1,-u.m-sal):{})});
}
export async function choisirDuree(E,X,t,r,s){
 if(!navigator.onLine)throw new Refus(T`Pas de connexion à Internet : ton choix n’est pas parti.`);
 verifierDuree(E,X,t,r,s,horloge());
 await fb.updateDoc(ENCH,{d:{r,t,h:horloge()},[`l.${r}.s`]:s,...(s===S_MAX?{[`e.${t}.s`]:fb.increment(salaire(r))}:{})});
}

// Résultats : resultats/{course} garde le détail d'une course, public/uci le résumé de toutes, d'où viennent les classements.
export const suivreUci=(ok,ko)=>lire(UCI,ok,ko);
export const suivreCourse=(id,ok,ko)=>lire(fb.doc(db,'resultats',id),ok,ko);
// L = [{id, f(course ou null) → course, ou null pour la supprimer}]. Une seule transaction : le détail et le résumé restent toujours d'accord.
const changerCourses=L=>fb.runTransaction(db,async tx=>{
 const ref=i=>fb.doc(db,'resultats',i),ids=[...new Set(L.map(x=>x.id))],U=(await tx.get(UCI)).data(),C=new Map;
 for(const i of ids)C.set(i,(await tx.get(ref(i))).data()??null);
 for(const {id,f} of L)C.set(id,f(C.get(id)));
 const c={...U?.c};for(const [i,x] of C)if(x){c[i]=resumer(x);tx.set(ref(i),x)}else{delete c[i];tx.delete(ref(i))}
 tx.set(UCI,{s:SAISON_UCI,c});
});
export const enregistrerResultats=(L,E)=>changerCourses(L.map(b=>({id:b.course,f:C=>poser(C,b,E,horloge())})));
export const corrigerResultat=(id,etape,q,avant,apres)=>changerCourses([{id,f:C=>remplacer(C,etape,q,avant,apres)}]);
// etape absente : toute la course.
export const retirerResultat=(id,etape)=>changerCourses([{id,f:C=>etape?oter(C,etape):null}]);

// Calendrier : un seul document. fn(calendrier) → calendrier, rejouée sur la dernière version enregistrée. Renvoie {avant, apres}.
const calendrier=c=>completer(liaisons.calendrier(c));
export const suivreCalendrier=(ok,ko)=>lire(CAL,c=>ok(calendrier(c)),ko);
export const changerCalendrier=fn=>fb.runTransaction(db,async tx=>{const avant=calendrier((await tx.get(CAL)).data()??VIDE),apres={...fn(avant),v:avant.v+1};tx.set(CAL,apres);return{avant,apres}});
// Captures des étapes : une image par document, lue seulement quand on l'ouvre. Une image ne change jamais : une nouvelle capture a un nouvel identifiant,
// et l'ancienne reste dans la base pour que son retrait puisse être annulé.
export const lireProfil=async i=>(await fb.getDoc(fb.doc(db,'profils',i))).data()?.u||'';
export const deposerProfil=(i,u)=>fb.setDoc(fb.doc(db,'profils',i),{u});

// Fichier fatigue : public/fatigue garde les réglages et l'ouverture, inscriptions/{équipe} les courses de chaque coureur : {coureur: [courses]}.
export const suivreFatigue=(ok,ko)=>lire(fb.doc(db,'public/fatigue'),f=>ok(liaisons.fatigue(f)),ko);
export const changerFatigue=fn=>fb.runTransaction(db,async tx=>{const r=fb.doc(db,'public/fatigue');tx.set(r,fn(liaisons.fatigue((await tx.get(r)).data()??{on:false})))});
export const suivreInscriptions=(t,ok,ko)=>lire(fb.doc(db,'inscriptions',t),x=>ok(liaisons.inscriptions(x)),ko);
export const suivreToutesInscriptions=(ok,ko)=>fb.onSnapshot(fb.collection(db,'inscriptions'),s=>ok(Object.fromEntries(s.docs.map(d=>[d.id,liaisons.inscriptions(d.data())]))),ko);
// Start lists montrées aux joueurs : copie des inscriptions {course: {équipe: [coureurs]}}, à part pour n'être lue qu'à l'ouverture d'une course.
// Rangée avec les captures : la règle de profils/ convient (lecture publique, écriture par les admins). d = null : ne plus les montrer.
const DEPARTS=()=>fb.doc(db,'profils/departs');
export const lireDeparts=async()=>liaisons.departs((await fb.getDoc(DEPARTS())).data()?.d);
export const montrerDeparts=d=>fb.runTransaction(db,async tx=>{const r=fb.doc(db,'public/fatigue'),{dep,...f}=(await tx.get(r)).data()??{on:false};tx.set(r,d?{...f,dep:horloge()}:f);tx.set(DEPARTS(),{d:d||{}})});
// Efface les inscriptions de ces équipes et referme le fichier, comme s'il n'avait jamais été ouvert. Les réglages des courses restent.
export const viderFatigue=T=>fb.runTransaction(db,async tx=>{const r=fb.doc(db,'public/fatigue'),{at,dep,...f}=(await tx.get(r)).data()??{};tx.set(r,{...f,on:false});tx.set(DEPARTS(),{d:{}});for(const t of T)tx.set(fb.doc(db,'inscriptions',t),{})});
// Programme d'un coureur marqué comme terminé, ou non, par le manager ou un admin.
export const terminer=(t,i,oui)=>fb.setDoc(fb.doc(db,'inscriptions',t),{ok:{[i]:oui||fb.deleteField()}},{merge:true});
export const inscrire=(t,i,L)=>fb.setDoc(fb.doc(db,'inscriptions',t),{[i]:L.length?L:fb.deleteField()},{merge:true});

// Comptes : chacun s'inscrit à sa première connexion, un admin le nomme ensuite manager titulaire d'une équipe.
export function suivreCompte(mail,cb){
 const ref=fb.doc(db,'comptes',mail),u=auth.currentUser;
 return lire(ref,d=>{if(!d)fb.setDoc(ref,{n:(u.displayName||mail.split('@')[0]).slice(0,60),at:Date.now()}).catch(()=>{});cb(d)},()=>cb(null));
}
// Coureurs suivis d'une personne, qu'elle seule peut lire : {coureur: true}.
export const suivreMarques=(mail,ok,ko)=>lire(fb.doc(db,'suivis',mail),ok,ko);
export const marquer=(mail,m)=>fb.setDoc(fb.doc(db,'suivis',mail),Object.fromEntries(Object.entries(m).map(([i,on])=>[i,on||fb.deleteField()])),{merge:true});
export const suivreComptes=(ok,ko)=>fb.onSnapshot(fb.collection(db,'comptes'),s=>ok(s.docs.map(d=>({mail:d.id,...d.data()}))),ko);

// Admins : un document par adresse, en minuscules.
export const suivreAdmins=(ok,ko)=>fb.onSnapshot(fb.collection(db,'admins'),s=>ok(s.docs.map(d=>({mail:d.id,...d.data()}))),ko);
export const ajouterAdmin=m=>fb.setDoc(fb.doc(db,'admins',m),{role:'admin'});
export const retirerAdmin=m=>fb.deleteDoc(fb.doc(db,'admins',m));

// Session : cb({etat: 'dehors' | 'verifier' | 'refuse' | 'admin', mail, chef}).
export function session(cb,ko){
 let stop,tour=0;
 return fb.onIdTokenChanged(auth,async u=>{
  const n=++tour;stop?.();stop=null;if(!u)return cb({etat:'dehors'});
  const mail=u.email.toLowerCase();if(!u.emailVerified)return cb({etat:'verifier',mail});
  // Juste après la confirmation de l'adresse, l'ancien jeton la dit encore non confirmée et Firebase refuse tout : en demander un neuf d'abord.
  // Le nouveau jeton rappelle cette fonction : seul le dernier appel continue. Hors ligne, on écoute quand même : la réponse viendra au retour du réseau.
  try{if(!(await u.getIdTokenResult()).claims.email_verified)await u.getIdToken(true)}catch{}
  if(n===tour)stop=lire(fb.doc(db,'admins',mail),d=>cb({etat:d?'admin':'refuse',mail,chef:d?.role==='owner'}),ko);
 });
}
// Google injoignable : le dire au bout de 8 secondes, au lieu d'une minute sans réponse. Une fois la fenêtre prête, plus de limite de temps.
export const google=()=>{
 const p=new fb.GoogleAuthProvider;p.setCustomParameters({prompt:'select_account'});let prete=false;fenetre._initialize(auth).then(()=>{prete=true},()=>{});
 const bloque=()=>Object.assign(Error('Google'),{code:'sel/google-bloque'});
 return Promise.race([fb.signInWithPopup(auth,p).catch(e=>{throw prete||!navigator.onLine?e:bloque()}),new Promise((_,non)=>setTimeout(()=>{if(!prete)non(bloque())},8000))]);
};
export const entrer=(m,p)=>fb.signInWithEmailAndPassword(auth,m,p);
export const creer=async(m,p)=>{const c=await fb.createUserWithEmailAndPassword(auth,m,p);await fb.sendEmailVerification(c.user)};
export const renvoyer=()=>fb.sendEmailVerification(auth.currentUser);
export const verifier=async()=>{await auth.currentUser.reload();return auth.currentUser.emailVerified};
export const oublie=m=>fb.sendPasswordResetEmail(auth,m);
export const sortir=()=>fb.signOut(auth);
