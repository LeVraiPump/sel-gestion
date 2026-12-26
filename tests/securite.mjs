import {initializeTestEnvironment as I,assertFails as F,assertSucceeds as S} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,writeBatch,collection,getDocs} from 'firebase/firestore';import fs from 'fs';
const e=await I({projectId:'demo-sel',firestore:{rules:fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8'),host:'127.0.0.1',port:8085}});await e.clearFirestore();
await e.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,'admins/chef@x.fr'),{role:'owner'});await setDoc(doc(d,'admins/adj@x.fr'),{role:'admin'})});
const u=(m,v=true)=>e.authenticatedContext(m,{email:m,email_verified:v}).firestore(),anon=e.unauthenticatedContext().firestore(),chef=u('Chef@x.fr'),adj=u('adj@x.fr'),pasverif=u('adj@x.fr',false),joueur=u('joueur@x.fr');
let n=0;const t=async(l,p)=>{try{await p;n++}catch(x){console.log('ÉCHEC',l,x.message);process.exitCode=1}};
const both=(d,a,b)=>{const w=writeBatch(d);w.set(doc(d,'prive/etat'),{r:a,teams:{}});w.set(doc(d,'public/effectifs'),{r:b});return w.commit()};
await t('admin écrit état+public',S(both(adj,{1:['a',2]},{1:['a',2]})));await t('incohérent refusé',F(both(adj,{1:['a',2]},{1:['b',2]})));
await t('état seul refusé',F(setDoc(doc(adj,'prive/etat'),{r:{}})));await t('public seul refusé',F(setDoc(doc(adj,'public/effectifs'),{r:{}})));
await t('budget seul ok',S(setDoc(doc(adj,'prive/etat'),{r:{1:['a',2]},teams:{a:{b:3}}})));
for(const[l,d]of[['anonyme',anon],['joueur',joueur],['non vérifié',pasverif]]){await t(l+' lit public',S(getDoc(doc(d,'public/effectifs'))));for(const p of['prive/etat','mouvements/m','admins/chef@x.fr'])await t(l+' lit '+p,F(getDoc(doc(d,p))));await t(l+' liste mouvements',F(getDocs(collection(d,'mouvements'))));await t(l+' écrit',F(both(d,{},{})));await t(l+' écrit mvt',F(setDoc(doc(d,'mouvements/z'),{mail:'joueur@x.fr'})));await t(l+' se nomme admin',F(setDoc(doc(d,'admins/joueur@x.fr'),{role:'owner'})))}
await t('joueur lit sa fiche',S(getDoc(doc(joueur,'admins/joueur@x.fr'))));
await t('mvt',S(setDoc(doc(adj,'mouvements/m'),{mail:'adj@x.fr',p:1})));await t('mvt au nom d’un autre',F(setDoc(doc(adj,'mouvements/n'),{mail:'chef@x.fr'})));await t('modifier mvt',F(updateDoc(doc(adj,'mouvements/m'),{p:2})));await t('effacer mvt',F(deleteDoc(doc(adj,'mouvements/m'))));await t('annuler',S(updateDoc(doc(chef,'mouvements/m'),{x:{mail:'chef@x.fr'}})));await t('réannuler',F(updateDoc(doc(adj,'mouvements/m'),{x:{mail:'adj@x.fr'}})));
await t('adj ajoute admin',F(setDoc(doc(adj,'admins/z@x.fr'),{role:'admin'})));await t('chef ajoute',S(setDoc(doc(chef,'admins/z@x.fr'),{role:'admin'})));await t('chef liste',S(getDocs(collection(chef,'admins'))));await t('chef se retire',F(deleteDoc(doc(chef,'admins/chef@x.fr'))));await t('chef retire',S(deleteDoc(doc(chef,'admins/z@x.fr'))));await t('effacer état',F(deleteDoc(doc(chef,'prive/etat'))));
console.log(n,'contrôles réussis');await e.cleanup();
