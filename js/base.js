// Accès à Firebase : connexion, lecture en direct et transactions.
import * as fb from '../vendor/firebase.js';
import {config,emulateurs} from './config.js';
import {Refus,S_MAX,vuePublique,effectifsParEquipe} from './regles.js';
import {solder,aSolder,lancer,verifierMise,verifierDuree,cout,salaire} from './regles-encheres.js';
import {COUREURS} from './donnees.js';
export const pret=!!config;
let db,auth,ETAT,PUBLIC,MVT,ENCH,LANCE,SAL;
if(pret){
 const app=fb.initializeApp(config);db=fb.getFirestore(app);auth=fb.getAuth(app);auth.languageCode='fr';
 if(emulateurs){fb.connectFirestoreEmulator(db,'127.0.0.1',emulateurs.firestore);fb.connectAuthEmulator(auth,'http://127.0.0.1:'+emulateurs.auth,{disableWarnings:true})}
 ETAT=fb.doc(db,'prive/etat');PUBLIC=fb.doc(db,'public/effectifs');MVT=fb.collection(db,'mouvements');
 ENCH=fb.doc(db,'public/encheres');LANCE=fb.doc(db,'prive/lancement');SAL=fb.doc(db,'prive/salaires');
}
const lire=(ref,ok,ko)=>fb.onSnapshot(ref,s=>{if(s.exists()||!s.metadata.fromCache)ok(s.data()??null)},ko);
export const suivrePublic=(ok,ko)=>lire(PUBLIC,ok,ko);
export const suivreEtat=(ok,ko)=>lire(ETAT,ok,ko);
export const suivreMouvements=(n,ok,ko)=>fb.onSnapshot(fb.query(MVT,fb.orderBy('at','desc'),fb.limit(n)),s=>ok(s.docs.map(d=>({...d.data(),id:d.id}))),ko);
// Heure du serveur : celle d'un téléphone peut être décalée de plusieurs minutes, ce qui fausserait les chronos.
let ecart=0;
export const horloge=()=>Date.now()+ecart;
export async function regler(){try{const t=Date.now(),r=await fetch('index.html',{method:'HEAD',cache:'no-store'}),d=Date.parse(r.headers.get('date')),e=d+500-(t+Date.now())/2;if(Math.abs(e)>2000)ecart=e}catch{}}
// Dans le code, l'heure des mises est un nombre de millisecondes ; dans la base, une date posée par le serveur.
const mises=(X,f)=>X&&{...X,l:Object.fromEntries(Object.entries(X.l).map(([i,l])=>[i,{...l,at:f(l.at)}]))};
const lireX=X=>mises(X,a=>a?.toMillis?.()??horloge()),ecrireX=X=>mises(X,a=>fb.Timestamp.fromMillis(a));
export const suivreEncheres=(ok,ko)=>fb.onSnapshot(ENCH,s=>{if(s.exists()||!s.metadata.fromCache)ok(lireX(s.data({serverTimestamps:'estimate'})??null))},ko);
const qui=()=>{const u=auth.currentUser;return{at:horloge(),u:u.displayName||u.email.split('@')[0],mail:u.email.toLowerCase()}};
const refuse=e=>e?.code==='permission-denied';
// Tant que les nouvelles règles ne sont pas copiées dans la console Firebase, les enchères sont illisibles : le reste du site continue.
const encheres=async tx=>{try{return lireX((await tx.get(ENCH)).data()??null)}catch(e){if(refuse(e))return null;throw e}};
const ecrireE=(tx,E)=>{tx.set(ETAT,{...E,c:effectifsParEquipe(E)});tx.set(PUBLIC,vuePublique(E))};

// Chaque écriture relit l'état dans une transaction : deux achats simultanés ne peuvent pas dépasser un budget.
// Les enchères terminées sont d'abord versées dans les effectifs. mvt = id du mouvement à relire, pour une annulation.
// fn(état, id, mouvement, enchères) renvoie {E, X?, l?, x?, texte}.
export function agir(fn,mvt){
 const ref=mvt?fb.doc(MVT,mvt):fb.doc(MVT);
 return fb.runTransaction(db,async tx=>{
  const s=await tx.get(ETAT);if(!s.exists())throw new Refus('Les effectifs de départ ne sont pas encore chargés.');
  let l=null;if(mvt){const m=await tx.get(ref);if(!m.exists())throw new Refus('Ce mouvement n’existe plus.');l={...m.data(),id:mvt}}
  const X=await encheres(tx),v=X&&aSolder(X,horloge())?solder(s.data(),X,horloge(),()=>fb.doc(MVT).id):{E:s.data(),X,ls:[]};
  const o=fn(v.E,ref.id,l,v.X),q=qui();let Y=o.X||v.X;
  if(o.x&&l.k==='enchere'&&Y?.g[l.r]){Y={...Y,g:{...Y.g}};delete Y.g[l.r]}
  ecrireE(tx,o.E);if(Y&&Y!==X)tx.set(ENCH,ecrireX(Y));
  for(const g of v.ls)tx.set(fb.doc(MVT,g.id),{...g.l,mail:q.mail,u:'fin de l’enchère'});
  if(o.l)tx.set(ref,{...o.l,...q});if(o.x)tx.update(ref,{x:q});
  return o.texte;
 });
}
export const charger=E=>fb.runTransaction(db,async tx=>{if((await tx.get(ETAT)).exists())throw new Refus('Les effectifs sont déjà chargés.');ecrireE(tx,E);return'Effectifs de départ chargés. Le site est en service.'});

// Lancement : garde l'état du moment pour pouvoir y revenir, et les salaires pour les règles de sécurité.
export const lancerEncheres=inc=>fb.runTransaction(db,async tx=>{
 const s=await tx.get(ETAT);if(!s.exists())throw new Refus('Les effectifs de départ ne sont pas encore chargés.');
 const X=lireX((await tx.get(ENCH)).data()??null),o=lancer(s.data(),X,inc,horloge());
 ecrireE(tx,o.E);tx.set(LANCE,{E:o.E,at:o.X.at});tx.set(SAL,{p:Object.fromEntries(COUREURS.map(r=>[r[0],r[3]]))});tx.set(ENCH,ecrireX(o.X));
 return o.texte;
});
// Remise à zéro : effectifs et budgets du lancement, mouvements faits depuis annulés, annulations faites depuis rétablies.
export async function remettreAZero(){
 const cle=E=>JSON.stringify(Object.entries(E.m||{}).sort()),avant=(await fb.getDoc(ETAT)).data(),L=(await fb.getDoc(LANCE)).data();
 if(!L)throw new Refus('Aucun lancement enregistré.');
 const [faits,annules]=await Promise.all([fb.getDocs(fb.query(MVT,fb.where('at','>=',L.at))),fb.getDocs(fb.query(MVT,fb.where('x.at','>=',L.at)))]);
 return fb.runTransaction(db,async tx=>{
  const s=await tx.get(ETAT),X=(await tx.get(ENCH)).data();
  if(cle(s.data())!==cle(avant))throw new Refus('Un autre admin vient d’enregistrer un mouvement. Recommence.');
  const x=qui();ecrireE(tx,L.E);tx.set(ENCH,{on:false,inc:true,at:0,l:{},e:{},g:{},d:X?.d??null,zero:x.at});
  for(const d of faits.docs)if(!d.data().x)tx.update(d.ref,{x});
  for(const d of annules.docs)if(d.data().at<L.at)tx.update(d.ref,{x:fb.deleteField()});
  return'Remise à zéro faite : effectifs et budgets sont revenus à l’état du lancement.';
 });
}
// Mise d'un manager : une seule écriture, sans relecture. Le serveur la contrôle avec firestore.rules et la refuse si une autre est passée avant.
export async function miser(E,X,t,r,m){
 if(!navigator.onLine)throw new Refus('Pas de connexion à Internet : la mise n’est pas partie.');
 verifierMise(E,X,t,r,m,horloge());const u=X.l[r],plus=(q,n,s)=>({[`e.${q}.n`]:fb.increment(n),[`e.${q}.s`]:fb.increment(s)});
 await fb.updateDoc(ENCH,{d:{r,t,h:horloge()},[`l.${r}`]:{t,m,at:fb.serverTimestamp(),p:{...u?.p,[t]:m}},...plus(t,1,cout(X,r,m)),...(u?plus(u.t,-1,-cout(X,r,u.m)):{})});
}
export async function choisirDuree(E,X,t,r,s){
 if(!navigator.onLine)throw new Refus('Pas de connexion à Internet : ton choix n’est pas parti.');
 verifierDuree(E,X,t,r,s,horloge());
 await fb.updateDoc(ENCH,{d:{r,t,h:horloge()},[`l.${r}.s`]:s,...(s===S_MAX?{[`e.${t}.s`]:fb.increment(salaire(r))}:{})});
}

// Comptes : chacun s'inscrit à sa première connexion, un admin le nomme ensuite manager titulaire d'une équipe.
export function suivreCompte(mail,cb){
 const ref=fb.doc(db,'comptes',mail),u=auth.currentUser;
 return lire(ref,d=>{if(!d)fb.setDoc(ref,{n:(u.displayName||mail.split('@')[0]).slice(0,60),at:Date.now()}).catch(()=>{});cb(d)},()=>cb(null));
}
export const suivreComptes=(ok,ko)=>fb.onSnapshot(fb.collection(db,'comptes'),s=>ok(s.docs.map(d=>({mail:d.id,...d.data()}))),ko);
export const nommer=(mail,t)=>fb.setDoc(fb.doc(db,'comptes',mail),t?{titulaire:true,t}:{titulaire:false,t:fb.deleteField()},{merge:true});

// Admins : un document par adresse, en minuscules.
export const suivreAdmins=(ok,ko)=>fb.onSnapshot(fb.collection(db,'admins'),s=>ok(s.docs.map(d=>({mail:d.id,...d.data()}))),ko);
export const ajouterAdmin=m=>fb.setDoc(fb.doc(db,'admins',m),{role:'admin'});
export const retirerAdmin=m=>fb.deleteDoc(fb.doc(db,'admins',m));

// Session : cb({etat: 'dehors' | 'verifier' | 'refuse' | 'admin', mail, chef}).
export function session(cb,ko){
 let stop;
 return fb.onIdTokenChanged(auth,u=>{
  stop?.();stop=null;if(!u)return cb({etat:'dehors'});
  const mail=u.email.toLowerCase();if(!u.emailVerified)return cb({etat:'verifier',mail});
  stop=lire(fb.doc(db,'admins',mail),d=>cb({etat:d?'admin':'refuse',mail,chef:d?.role==='owner'}),ko);
 });
}
export const google=()=>{const p=new fb.GoogleAuthProvider;p.setCustomParameters({prompt:'select_account'});return fb.signInWithPopup(auth,p)};
export const entrer=(m,p)=>fb.signInWithEmailAndPassword(auth,m,p);
export const creer=async(m,p)=>{const c=await fb.createUserWithEmailAndPassword(auth,m,p);await fb.sendEmailVerification(c.user)};
export const renvoyer=()=>fb.sendEmailVerification(auth.currentUser);
export const verifier=async()=>{await auth.currentUser.reload();await auth.currentUser.getIdToken(true);return auth.currentUser.emailVerified};
export const oublie=m=>fb.sendPasswordResetEmail(auth,m);
export const sortir=()=>fb.signOut(auth);
