import {initializeTestEnvironment as I,assertFails as F,assertSucceeds as S} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,writeBatch,collection,getDocs,deleteField,serverTimestamp,increment,Timestamp} from 'firebase/firestore';import fs from 'fs';
const e=await I({projectId:'demo-sel',firestore:{rules:fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8'),host:'127.0.0.1',port:8085}});await e.clearFirestore();
await e.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,'admins/chef@x.fr'),{role:'owner'});await setDoc(doc(d,'admins/adj@x.fr'),{role:'admin'})});
const u=(m,v=true)=>e.authenticatedContext(m,{email:m,email_verified:v}).firestore(),anon=e.unauthenticatedContext().firestore(),chef=u('Chef@x.fr'),adj=u('adj@x.fr'),pasverif=u('adj@x.fr',false),joueur=u('joueur@x.fr');
let n=0;const t=async(l,p)=>{try{await p;n++}catch(x){console.log('ÉCHEC',l,x.message);process.exitCode=1}};
const both=(d,a,b)=>{const w=writeBatch(d);w.set(doc(d,'prive/etat'),{r:a,c:{a:1},teams:{}});w.set(doc(d,'public/effectifs'),{r:b,c:{a:1}});return w.commit()};
await t('admin écrit état+public',S(both(adj,{1:['a',2]},{1:['a',2]})));await t('incohérent refusé',F(both(adj,{1:['a',2]},{1:['b',2]})));
await t('ancien onglet, sans le nombre de coureurs : refusé',F((()=>{const w=writeBatch(adj),r={1:['b',2]};w.set(doc(adj,'prive/etat'),{r,c:{a:1}});w.set(doc(adj,'public/effectifs'),{r});return w.commit()})()));
await t('état seul refusé',F(setDoc(doc(adj,'prive/etat'),{r:{}})));await t('public seul refusé',F(setDoc(doc(adj,'public/effectifs'),{r:{}})));
await t('budget seul ok',S(setDoc(doc(adj,'prive/etat'),{r:{1:['a',2]},c:{a:1},teams:{a:{b:3}}})));
for(const[l,d]of[['anonyme',anon],['joueur',joueur],['non vérifié',pasverif]]){await t(l+' lit public',S(getDoc(doc(d,'public/effectifs'))));for(const p of['prive/etat','mouvements/m','admins/chef@x.fr'])await t(l+' lit '+p,F(getDoc(doc(d,p))));await t(l+' liste mouvements',F(getDocs(collection(d,'mouvements'))));await t(l+' écrit',F(both(d,{},{})));await t(l+' écrit mvt',F(setDoc(doc(d,'mouvements/z'),{mail:'joueur@x.fr'})));await t(l+' se nomme admin',F(setDoc(doc(d,'admins/joueur@x.fr'),{role:'owner'})))}
await t('joueur lit sa fiche',S(getDoc(doc(joueur,'admins/joueur@x.fr'))));
await t('mvt',S(setDoc(doc(adj,'mouvements/m'),{mail:'adj@x.fr',p:1})));await t('mvt au nom d’un autre',F(setDoc(doc(adj,'mouvements/n'),{mail:'chef@x.fr'})));await t('modifier mvt',F(updateDoc(doc(adj,'mouvements/m'),{p:2})));await t('effacer mvt',F(deleteDoc(doc(adj,'mouvements/m'))));await t('annuler',S(updateDoc(doc(chef,'mouvements/m'),{x:{mail:'chef@x.fr'}})));await t('réannuler',F(updateDoc(doc(adj,'mouvements/m'),{x:{mail:'adj@x.fr'}})));await t('rétablir',F(updateDoc(doc(adj,'mouvements/m'),{x:deleteField()})));
await t('adj ajoute admin',F(setDoc(doc(adj,'admins/z@x.fr'),{role:'admin'})));await t('chef ajoute',S(setDoc(doc(chef,'admins/z@x.fr'),{role:'admin'})));await t('chef liste',S(getDocs(collection(chef,'admins'))));await t('chef se retire',F(deleteDoc(doc(chef,'admins/chef@x.fr'))));await t('chef retire',S(deleteDoc(doc(chef,'admins/z@x.fr'))));await t('effacer état',F(deleteDoc(doc(chef,'prive/etat'))));

// Enchères : a a 18 coureurs et 60 000 €, b 29 coureurs et 500 000 €, c 20 coureurs et 20 000 €.
const H=36e5,il=h=>Timestamp.fromMillis(Date.now()-h*H),mails={a:'ma@x.fr',b:'mb@x.fr',c:'mc@x.fr'},D=Object.fromEntries(Object.entries(mails).map(([k,m])=>[k,u(m)])),X=doc(chef,'public/encheres');
const poser=async(x={},etat={})=>e.withSecurityRulesDisabled(async c=>{const d=c.firestore();
 await setDoc(doc(d,'prive/etat'),{r:{1:['a',2]},c:{a:18,b:29,c:20},t:{a:{n:'A',b:60000},b:{n:'B',b:500000},c:{n:'C',b:20000}},g:{min:20,price:8000},...etat});await setDoc(doc(d,'prive/salaires'),{p:{1:4000,2:4000,3:10000,4:4000}});
 for(const[k,m]of Object.entries(mails))await setDoc(doc(d,'comptes',m),{titulaire:true,t:k});
 await setDoc(doc(d,'public/encheres'),{on:true,at:1,l:{},e:{a:{n:0,s:0},b:{n:0,s:0},c:{n:0,s:0}},g:{},d:null,...x})});
// s = coût compté dans les engagements (mise + salaire), up = enchère dépassée {t, s}.
const SAL={1:4000,2:4000,3:10000,4:4000},mise=(k,r,m,{t=k,s=m+(SAL[r]||0),up,p={},h=Date.now(),n=1,qui=D[k],...plus}={})=>updateDoc(doc(qui,'public/encheres'),{d:{r,t,h},[`l.${r}`]:{t,m,at:serverTimestamp(),p:{...p,[t]:m}},[`e.${t}.n`]:increment(n),[`e.${t}.s`]:increment(s),...(up?{[`e.${up.t}.n`]:increment(-1),[`e.${up.t}.s`]:increment(-up.s)}:{}),...plus});
const cas=async(l,x,ok,f,etat)=>{await poser(x,etat);await t(l,(ok?S:F)(f()))};
await cas('ouvrir au salaire',{},1,()=>mise('a','2',4000));
await cas('sous le salaire',{},0,()=>mise('a','3',9500));
await cas('pas un multiple de 500',{},0,()=>mise('a','2',4100));
await cas('coureur sous contrat',{},0,()=>mise('b','1',4000));
await cas('coureur inconnu',{},0,()=>mise('b','99',4000));
await cas('enchères closes',{on:false},0,()=>mise('a','2',4000));
{const h=x=>Date.now()+x*H;
await cas('ouverture programmée, trop tôt',{on:false,ouv:h(.1),neuf:true},0,()=>mise('a','2',4000));await cas('ouverture programmée, heure passée',{on:false,ouv:h(-.1),neuf:true},1,()=>mise('a','2',4000));
await cas('… avec fermeture à venir',{on:false,ouv:h(-1),ferm:h(1)},1,()=>mise('a','2',4000));await cas('… et fermeture passée',{on:false,ouv:h(-2),ferm:h(-1)},0,()=>mise('a','2',4000));
await cas('fermeture programmée à venir',{ferm:h(.1)},1,()=>mise('a','2',4000));await cas('fermeture programmée passée',{ferm:h(-.1)},0,()=>mise('a','2',4000));
await cas('manager change le programme',{ferm:h(1)},0,()=>mise('a','2',4000,{ferm:h(9)}));await cas('manager programme',{on:false},0,()=>updateDoc(doc(D.a,'public/encheres'),{ouv:h(-1)}));await cas('admin programme',{on:false},1,()=>updateDoc(doc(adj,'public/encheres'),{ouv:h(1),neuf:true}));
await cas('surenchère après la fermeture programmée',{l:{4:{t:'b',m:4000,at:il(1),p:{b:4000}}},e:{a:{n:0,s:0},b:{n:1,s:8000},c:{n:0,s:0}},ferm:h(-.1)},1,()=>mise('a','4',4500,{up:{t:'b',s:8000},p:{b:4000}}));}
await cas('au nom d’une autre équipe',{},0,()=>mise('b','2',4000,{t:'a'}));
await cas('compte sans statut',{},0,()=>mise('a','2',4000,{qui:joueur}));
await cas('sans connexion',{},0,()=>mise('a','2',4000,{qui:anon}));
await cas('admin sans équipe',{},0,()=>mise('a','2',4000,{qui:adj}));
await cas('engagement minoré',{},0,()=>mise('a','2',10000,{s:500}));
await cas('salaire non engagé',{},0,()=>mise('a','2',4000,{s:4000}));
await cas('place non comptée',{},0,()=>mise('a','2',4000,{n:0}));
await cas('mise partie trop tard',{},0,()=>mise('a','2',4000,{h:Date.now()-5*6e4}));
await cas('heure inventée',{},0,()=>mise('a','2',4000,{'l.2':{t:'a',m:4000,at:il(23),p:{a:4000}}}));
await cas('autre champ modifié',{},0,()=>mise('a','2',4000,{on:false}));
await cas('deux coureurs à la fois',{},0,()=>mise('a','2',4000,{'l.4':{t:'a',m:4000,at:serverTimestamp(),p:{a:4000}}}));
await cas('budget pile : 60 000 − 1 place × 8 000 − 4 000 de salaire',{},1,()=>mise('a','2',48000));
await cas('budget dépassé de 500',{},0,()=>mise('a','2',48500));
await cas('30e coureur',{},1,()=>mise('b','2',4000));
const deB={l:{4:{t:'b',m:4000,at:il(1),p:{b:4000}}},e:{a:{n:0,s:0},b:{n:1,s:8000},c:{n:0,s:0}}};
await cas('31e coureur',deB,0,()=>mise('b','2',4000));
await cas('surenchère',deB,1,()=>mise('a','4',4500,{up:{t:'b',s:8000},p:{b:4000}}));
await cas('surenchère trop faible',deB,0,()=>mise('a','4',4000,{up:{t:'b',s:8000},p:{b:4000}}));
await cas('surenchère sur soi',deB,0,()=>mise('b','4',4500,{p:{b:4000}}));
await cas('rival non libéré',deB,0,()=>mise('a','4',4500,{p:{b:4000}}));
await cas('salaire du rival non libéré',deB,0,()=>mise('a','4',4500,{up:{t:'b',s:4000},p:{b:4000}}));
await cas('mise du rival effacée',deB,0,()=>mise('a','4',4500,{up:{t:'b',s:8000}}));
await cas('surenchère après clôture',{...deB,on:false},1,()=>mise('a','4',4500,{up:{t:'b',s:8000},p:{b:4000}}));
const gagne=(h,o={})=>({l:{4:{t:'a',m:4000,at:il(h),p:{a:4000},...o}},e:{a:{n:1,s:8000},b:{n:0,s:0},c:{n:0,s:0}}}),deux=(k,s,plus={},d=k)=>updateDoc(doc(D[k],'public/encheres'),{d:{r:'4',t:d,h:Date.now()},'l.4.s':s,...plus});
await cas('surenchère après 24 h',gagne(24.01),0,()=>mise('b','4',4500,{up:{t:'a',s:8000},p:{a:4000}}));
await cas('surenchère après « Tout arrêter »',{...gagne(24+5/3600),on:false},0,()=>mise('b','4',4500,{up:{t:'a',s:8000},p:{a:4000}}));
await cas('surenchère à 23 h 59',gagne(23.98),1,()=>mise('b','4',4500,{up:{t:'a',s:8000},p:{a:4000}}));
await cas('1 saison',gagne(25),1,()=>deux('a',2));await cas('2 saisons payées',gagne(25),1,()=>deux('a',3,{'e.a.s':increment(4000)}));
await cas('2 saisons non payées',gagne(25),0,()=>deux('a',3));await cas('3 saisons',gagne(25),0,()=>deux('a',4,{'e.a.s':increment(4000)}));
await cas('durée choisie avant la fin',gagne(23),0,()=>deux('a',2));await cas('durée choisie trop tard',gagne(48.01),0,()=>deux('a',2));
await cas('durée déjà choisie',gagne(25,{s:2}),0,()=>deux('a',3,{'e.a.s':increment(4000)}));await cas('durée choisie par un rival',gagne(25),0,()=>deux('b',2));await cas('… même en son nom',gagne(25),0,()=>deux('b',2,{},'a'));
await cas('2 saisons sans budget',gagne(25),0,()=>deux('a',3,{'e.a.s':increment(4000)}),{c:{a:18,b:29,c:20},t:{a:{b:19500},b:{b:0},c:{b:0}}});
await cas('2 saisons, budget pile',gagne(25),1,()=>deux('a',3,{'e.a.s':increment(4000)}),{c:{a:18,b:29,c:20},t:{a:{b:20000},b:{b:0},c:{b:0}}});
await cas('admin clôture',{},1,()=>updateDoc(doc(adj,'public/encheres'),{on:false}));await cas('admin contourne les contrôles',{},0,()=>updateDoc(doc(adj,'public/encheres'),{d:{r:'2',t:'a',h:1},'l.2':{t:'a',m:4000}}));
await cas('manager clôture',{},0,()=>updateDoc(doc(D.a,'public/encheres'),{on:false}));await cas('manager efface',{},0,()=>deleteDoc(doc(D.a,'public/encheres')));
// Deux mises au même moment : sur le même coureur une seule passe, sur deux coureurs les deux passent.
await poser();{const r=await Promise.allSettled([mise('a','2',4000),mise('b','2',4000)]);await t('mises simultanées',r.filter(x=>x.status==='fulfilled').length===1?Promise.resolve():Promise.reject(Error('les deux ou aucune')))}
// Deux comptes pour la même équipe : même budget, même place dans les inscriptions.
{const second=u('duo@x.fr'),nomme=()=>e.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'comptes/duo@x.fr'),{titulaire:true,t:'a'}));
await poser({},{c:{a:20,b:29,c:20}});await nomme();await t('duo : deux coureurs au même moment',S(Promise.all([mise('a','2',4000),mise('a','4',4000,{qui:second})])));
await poser({},{c:{a:20,b:29,c:20}});await nomme();await t('duo : le budget reste commun',Promise.allSettled([mise('a','2',40000),mise('a','4',40000,{qui:second})]).then(r=>{if(r.filter(x=>x.status==='fulfilled').length!==1)throw Error('budget dépassé')}));
await poser({l:{4:{t:'a',m:4000,at:il(1),p:{a:4000}}},e:{a:{n:1,s:8000},b:{n:0,s:0},c:{n:0,s:0}}});await nomme();await t('duo : pas de surenchère entre eux',F(mise('a','4',4500,{qui:second,p:{a:4000}})));}
await poser();await t('coureurs différents',S(Promise.all([mise('a','2',4000),mise('b','4',4000),mise('c','3',10000)])));
await poser();await t('deux achats au-delà du budget',Promise.allSettled([mise('a','2',40000),mise('a','4',40000)]).then(r=>{if(r.filter(x=>x.status==='fulfilled').length!==1)throw Error('budget dépassé')}));
// Comptes
await t('inscription',S(setDoc(doc(joueur,'comptes/joueur@x.fr'),{n:'J',at:1})));await t('se nommer titulaire',F(setDoc(doc(joueur,'comptes/joueur@x.fr'),{n:'J',at:1,titulaire:true,t:'a'})));await t('… après coup',F(updateDoc(doc(joueur,'comptes/joueur@x.fr'),{titulaire:true})));
await t('inscrire un autre',F(setDoc(doc(joueur,'comptes/z@x.fr'),{n:'J',at:1})));await t('lire un autre compte',F(getDoc(doc(joueur,'comptes/ma@x.fr'))));await t('lister les comptes',F(getDocs(collection(joueur,'comptes'))));await t('admin liste',S(getDocs(collection(adj,'comptes'))));await t('admin nomme',S(setDoc(doc(adj,'comptes/joueur@x.fr'),{titulaire:true,t:'a'},{merge:true})));
{const w=d=>setDoc(doc(d,'suivis/joueur@x.fr'),{4:true},{merge:true});await t('suivre un coureur',S(w(joueur)));await t('ne plus suivre',S(updateDoc(doc(joueur,'suivis/joueur@x.fr'),{4:deleteField()})));await t('lire ses suivis',S(getDoc(doc(joueur,'suivis/joueur@x.fr'))));for(const[l,d]of[['rival',D.a],['admin',adj],['propriétaire',chef],['anonyme',anon],['non vérifié',u('joueur@x.fr',false)]]){await t(l+' lit les suivis d’un autre',F(getDoc(doc(d,'suivis/joueur@x.fr'))));await t(l+' les change',F(w(d)))}await t('lister les suivis',F(getDocs(collection(chef,'suivis'))));await t('suivis : trop de champs',F(setDoc(doc(joueur,'suivis/joueur@x.fr'),Object.fromEntries(Array.from({length:1001},(_,k)=>[k,true])))))}
for(const p of['prive/salaires']){await t('joueur lit '+p,F(getDoc(doc(joueur,p))));await t('joueur écrit '+p,F(setDoc(doc(joueur,p),{})))}
for(const p of['public/uci','resultats/18','public/calendrier','profils/18-1-a']){await t('admin écrit '+p,S(setDoc(doc(adj,p),{s:16})));await t('visiteur lit '+p,S(getDoc(doc(anon,p))));for(const[l,d]of[['anonyme',anon],['joueur',joueur],['manager',D.a],['non vérifié',pasverif]]){await t(l+' écrit '+p,F(setDoc(doc(d,p),{s:16})));await t(l+' efface '+p,F(deleteDoc(doc(d,p))))}await t('admin efface '+p,S(deleteDoc(doc(adj,p))))}
// Fichier fatigue : le manager titulaire de a n'écrit que ses inscriptions, et seulement si le fichier est ouvert.
{const w=(d,x='a')=>setDoc(doc(d,'inscriptions/'+x),{4:['25']},{merge:true}),on=v=>setDoc(doc(adj,'public/fatigue'),{on:v,at:1});
await t('manager : réglages absents',F(w(D.a)));await t('admin ouvre',S(on(true)));await t('visiteur lit les réglages',S(getDoc(doc(anon,'public/fatigue'))));await t('manager ouvre',F(setDoc(doc(D.a,'public/fatigue'),{on:true})));
await t('manager inscrit',S(w(D.a)));await t('manager marque un programme terminé',S(setDoc(doc(D.a,'inscriptions/a'),{ok:{4:true}},{merge:true})));await t('manager retire',S(updateDoc(doc(D.a,'inscriptions/a'),{4:deleteField()})));await t('manager relit',S(getDoc(doc(D.a,'inscriptions/a'))));await t('manager efface',F(deleteDoc(doc(D.a,'inscriptions/a'))));await t('manager liste tout',F(getDocs(collection(D.a,'inscriptions'))));
for(const[l,d]of[['rival',D.b],['anonyme',anon],['compte sans équipe',u('ma2@x.fr')],['non vérifié',u('ma@x.fr',false)]]){await t(l+' lit',F(getDoc(doc(d,'inscriptions/a'))));await t(l+' inscrit',F(w(d)))}
await t('fermeture',S(on(false)));await t('manager après fermeture',F(w(D.a)));await t('manager relit après fermeture',S(getDoc(doc(D.a,'inscriptions/a'))));await t('admin corrige',S(w(adj)));await t('admin liste',S(getDocs(collection(adj,'inscriptions'))))}
await t('enchères lisibles sans compte',S(getDoc(doc(anon,'public/encheres'))));
console.log(n,'contrôles réussis');await e.cleanup();
