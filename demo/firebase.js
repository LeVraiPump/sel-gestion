// Version d'essai : remplace le SDK Firebase par une base gardée dans le navigateur, avec les seules fonctions utilisées par js/base.js.
// Les règles de firestore.rules n'y sont pas appliquées : seuls les contrôles du site jouent (elles sont testées par test:securite).
import {vuePublique,effectifsParEquipe} from '../js/regles.js';
const CLE='sel-essai-v3',MOI='sel-essai-moi',vrai=Date.now.bind(Date),{depart,comptes,docs={}}=globalThis.ESSAI;
const vide=()=>({z:0,docs:{'admins/toi@essai':{role:'owner'},'prive/etat':{...depart,m:{},c:effectifsParEquipe(depart)},'public/effectifs':vuePublique(depart),...structuredClone(docs),...Object.fromEntries(comptes.map(c=>['comptes/'+c.mail,{n:c.n,at:1,...(c.t?{titulaire:true,t:c.t}:{})}]))}});
let B=null;const lireB=()=>{try{return JSON.parse(localStorage.getItem(CLE))}catch{return null}};
B=lireB()||vide();
Date.now=()=>vrai()+B.z;globalThis.fetch=()=>Promise.reject(Error('essai'));
const ecouteurs=new Set,prevenir=()=>queueMicrotask(()=>{for(const f of [...ecouteurs])f()});
// Quand le temps avance, tout est renvoyé : les écrans recalculent les délais.
const garder=()=>{try{localStorage.setItem(CLE,JSON.stringify(B))}catch{}prevenir()};
// Une autre fenêtre de l'essai a écrit : cette fenêtre se met à jour, comme avec la vraie base.
addEventListener('storage',e=>{if(e.key===CLE){B=lireB()||vide();prevenir()}});
export const essai={vider(){for(const p in B.docs)if(p.startsWith('resultats/')||p==='public/uci')delete B.docs[p];garder()},avancer(h){B.z+=h*36e5;garder()},recommencer(){B=vide();garder();location.reload()},choisir(m){sessionStorage.setItem(MOI,m);connecter()},get moi(){return sessionStorage.getItem(MOI)??'toi@essai'}};
// Les dates sont gardées sous la forme {$t: millisecondes}.
export class Timestamp{constructor(t){this.$t=t}toMillis(){return this.$t}static fromMillis(t){return new Timestamp(t)}}
const sortir=x=>x&&typeof x==='object'?'$t'in x?new Timestamp(x.$t):Array.isArray(x)?x.map(sortir):Object.fromEntries(Object.entries(x).map(([k,v])=>[k,sortir(v)])):x;
class Op{constructor(k,n){this.k=k;this.n=n}}
export const serverTimestamp=()=>new Op('date'),increment=n=>new Op('plus',n),deleteField=()=>new Op('moins');
const entrer=(x,v)=>x instanceof Op?x.k==='date'?{$t:Date.now()}:x.k==='plus'?(v||0)+x.n:undefined:x instanceof Timestamp?{$t:x.$t}:Array.isArray(x)?x.map(y=>entrer(y)):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,y])=>[k,entrer(y,v?.[k])]).filter(e=>e[1]!==undefined)):x;
// Comme Firestore avec merge : les objets se complètent, le reste est remplacé.
const simple=x=>x&&Object.getPrototypeOf(x)===Object.prototype,fondre=(a,d)=>Object.fromEntries(Object.entries({...a,...Object.fromEntries(Object.entries(d).map(([k,v])=>[k,simple(v)?fondre(a?.[k],v):entrer(v,a?.[k])]))}).filter(e=>e[1]!==undefined));
const mettre=(p,d,o)=>{const a=B.docs[p];B.docs[p]=o?.merge?fondre(a,d):entrer(d)};
const changer=(p,d)=>{if(!B.docs[p])throw Error('absent');for(const [c,v] of Object.entries(d)){const L=c.split('.'),f=L.pop();let o=B.docs[p];for(const k of L)o=o[k]??={};const n=entrer(v,o[f]);if(n===undefined)delete o[f];else o[f]=n}};
const photo=p=>({id:p.split('/').pop(),ref:{p},exists:()=>!!B.docs[p],data:()=>sortir(B.docs[p]),metadata:{fromCache:false}});
export const initializeApp=()=>({}),initializeFirestore=()=>({}),connectFirestoreEmulator=()=>{},connectAuthEmulator=()=>{};
export const doc=(a,...s)=>{const p=[...(a.c?[a.c]:[]),...(s.length?s:[Math.random().toString(36).slice(2,12)])].join('/');return{p,id:p.split('/').pop()}};
export const collection=(d,c)=>({c,q:[]});
export const query=(r,...q)=>({c:r.c,q:[...r.q,...q]}),orderBy=(k,s)=>({o:k,s}),limit=n=>({n}),where=(k,o,v)=>({k,op:o,v});
const chercher=r=>{let L=Object.keys(B.docs).filter(p=>p.startsWith(r.c+'/')).map(photo);const val=(d,k)=>k.split('.').reduce((o,x)=>o?.[x],B.docs[d.ref.p]);for(const q of r.q){if(q.k)L=L.filter(d=>q.op==='=='?val(d,q.k)===q.v:val(d,q.k)>=q.v);if(q.o)L.sort((a,b)=>(val(a,q.o)-val(b,q.o))*(q.s==='desc'?-1:1));if(q.n)L=L.slice(0,q.n)}return{docs:L}};
const lire=r=>r.c?chercher(r):photo(r.p);
export const getDoc=async r=>lire(r),getDocs=getDoc;
export const onSnapshot=(r,ok)=>{let v;const f=()=>{const s=lire(r),n=B.z+JSON.stringify(r.c?s.docs.map(d=>[d.id,B.docs[d.ref.p]]):B.docs[r.p]??null);if(n!==v){v=n;ok(s)}};ecouteurs.add(f);queueMicrotask(f);return()=>ecouteurs.delete(f)};
const relire=()=>{B=lireB()||B},pause=()=>new Promise(r=>setTimeout(r,120));
export const setDoc=async(r,d,o)=>{await pause();relire();mettre(r.p,d,o);garder()},updateDoc=async(r,d)=>{await pause();relire();changer(r.p,d);garder()},deleteDoc=async r=>{await pause();relire();delete B.docs[r.p];garder()};
export const runTransaction=async(_,f)=>{await pause();relire();const L=[];const v=await f({get:async r=>photo(r.p),set:(r,d,o)=>L.push(()=>mettre(r.p,d,o)),update:(r,d)=>L.push(()=>changer(r.p,d)),delete:r=>L.push(()=>{delete B.docs[r.p]})});for(const w of L)w();garder();return v};
// Connexion : on choisit qui on est dans la barre du bas, sans mot de passe.
const auth={currentUser:null};const suivis=new Set;
function connecter(){const m=essai.moi,c=comptes.find(c=>c.mail===m);auth.currentUser=m?{email:m,emailVerified:true,displayName:c?.n||null,reload:async()=>{},getIdToken:async()=>{},getIdTokenResult:async()=>({claims:{email_verified:true}})}:null;for(const f of suivis)f(auth.currentUser)}
export const browserPopupRedirectResolver=class{async _initialize(){}};
export const initializeAuth=(a,o)=>Object.assign(auth,{_popupRedirectResolver:new o.popupRedirectResolver}),indexedDBLocalPersistence=0,browserLocalPersistence=0,browserSessionPersistence=0,onIdTokenChanged=(a,f)=>{suivis.add(f);queueMicrotask(connecter);return()=>suivis.delete(f)};
export const signOut=async()=>{essai.choisir('');dispatchEvent(new Event('essai'))};
export class GoogleAuthProvider{setCustomParameters(){}}
const non=async()=>{throw{code:'essai'}};
export const signInWithPopup=non,signInWithEmailAndPassword=non,createUserWithEmailAndPassword=non,sendEmailVerification=non,sendPasswordResetEmail=non,signInWithCredential=non;
