// Accès à Firebase : connexion, lecture en direct et transactions.
import * as fb from '../vendor/firebase.js';
import {config,emulateurs} from './config.js';
import {Refus,vuePublique} from './regles.js';
export const pret=!!config;
let db,auth,ETAT,PUBLIC,MVT;
if(pret){
 const app=fb.initializeApp(config);db=fb.getFirestore(app);auth=fb.getAuth(app);auth.languageCode='fr';
 if(emulateurs){fb.connectFirestoreEmulator(db,'127.0.0.1',emulateurs.firestore);fb.connectAuthEmulator(auth,'http://127.0.0.1:'+emulateurs.auth,{disableWarnings:true})}
 ETAT=fb.doc(db,'prive/etat');PUBLIC=fb.doc(db,'public/effectifs');MVT=fb.collection(db,'mouvements');
}
const lire=(ref,ok,ko)=>fb.onSnapshot(ref,s=>{if(s.exists()||!s.metadata.fromCache)ok(s.data()??null)},ko);
export const suivrePublic=(ok,ko)=>lire(PUBLIC,ok,ko);
export const suivreEtat=(ok,ko)=>lire(ETAT,ok,ko);
export const suivreMouvements=(n,ok,ko)=>fb.onSnapshot(fb.query(MVT,fb.orderBy('at','desc'),fb.limit(n)),s=>ok(s.docs.map(d=>({...d.data(),id:d.id}))),ko);
// Chaque écriture relit l'état dans une transaction : deux achats simultanés ne peuvent pas dépasser un budget.
// fn(état, id, mouvement) renvoie {E, l?, x?, texte}. mvt = id du mouvement à relire, pour une annulation.
export function agir(fn,mvt){
 const ref=mvt?fb.doc(MVT,mvt):fb.doc(MVT);
 return fb.runTransaction(db,async tx=>{
  const s=await tx.get(ETAT);if(!s.exists())throw new Refus('Les effectifs de départ ne sont pas encore chargés.');
  let l=null;if(mvt){const m=await tx.get(ref);if(!m.exists())throw new Refus('Ce mouvement n’existe plus.');l={...m.data(),id:mvt}}
  const o=fn(s.data(),ref.id,l),u=auth.currentUser,qui={at:Date.now(),u:u.displayName||u.email.split('@')[0],mail:u.email.toLowerCase()};
  tx.set(ETAT,o.E);tx.set(PUBLIC,vuePublique(o.E));
  if(o.l)tx.set(ref,{...o.l,...qui});if(o.x)tx.update(ref,{x:qui});
  return o.texte;
 });
}
export const charger=E=>fb.runTransaction(db,async tx=>{if((await tx.get(ETAT)).exists())throw new Refus('Les effectifs sont déjà chargés.');tx.set(ETAT,E);tx.set(PUBLIC,vuePublique(E));return'Effectifs de départ chargés. Le site est en service.'});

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
