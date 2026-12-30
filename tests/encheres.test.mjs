import {test} from 'node:test';import assert from 'node:assert/strict';
import {finir,corriger,retirer,aHeure,programmer,finMax,total,JOUR,SAISON,salaire,phase,situation,miseMax,verifierMise,verifierDuree,avecGagnes,engages,echeance,aSolder,solder,sansEncheres,lancer,ouvrir,supprimer,retirerMise} from '../js/regles-encheres.js';
import {transferer,annuler,bilan,recit,Refus} from '../js/regles.js';import {COUREURS} from '../js/donnees.js';
const ids=COUREURS.map(r=>String(r[0])),H=JOUR/24,T=1e12,pasCher=ids.filter(i=>salaire(i)===4000),L=pasCher[0],M=pasCher[1];
const autres=ids.filter(i=>salaire(i)!==4000);
const etat=(n,m,ba,bb)=>({r:Object.fromEntries([...autres.slice(0,n).map(i=>[i,['a',2]]),...autres.slice(100,100+m).map(i=>[i,['b',2]])]),t:{a:{n:'A',b:ba},b:{n:'B',b:bb}},g:{min:20,price:8000},m:{}});
const refuse=(f,m)=>assert.throws(f,e=>e instanceof Refus&&m.test(e.message)),X0=E=>lancer(E,null,T).X;
// Reproduit l'écriture de base.miser.
const mettre=(E,X,t,i,m,at)=>{verifierMise(E,X,t,i,m,at);const N=structuredClone(X),u=N.l[i];if(u){N.e[u.t].n--;N.e[u.t].s-=u.m+salaire(i)}N.e[t].n++;N.e[t].s+=m+salaire(i);N.l[i]={t,m,at,p:{...u?.p,[t]:m}};return N};
let k=0;const id=()=>'m'+k++;
test('mise minimum = salaire, puis + 500 €',()=>{const E=etat(20,20,1e5,1e5),X=X0(E);refuse(()=>mettre(E,X,'a',L,3500,T),/minimum est de 4/);const Y=mettre(E,X,'a',L,4000,T);refuse(()=>mettre(E,Y,'b',L,4000,T),/4\s500/);refuse(()=>mettre(E,Y,'b',L,4700,T),/500 € en 500/);refuse(()=>mettre(E,Y,'a',L,9000,T),/déjà en tête/);const Z=mettre(E,Y,'b',L,4500,T+H);assert.deepEqual(Z.e,{a:{n:0,s:0},b:{n:1,s:8500}})});
test('une surenchère relance 24 heures',()=>{const E=etat(20,20,1e5,1e5);let X=mettre(E,X0(E),'a',L,4000,T);X=mettre(E,X,'b',L,4500,T+23*H);assert.equal(phase(X.l[L],T+46*H),'cours');assert.equal(phase(X.l[L],T+47*H),'choix');refuse(()=>mettre(E,X,'a',L,5000,T+47*H),/terminée/)});
test('budget : argent engagé et places vides gardés',()=>{const E=etat(18,20,60000,0),X=X0(E);assert.equal(miseMax(E,X,'a',L),48000);assert.equal(situation(E,X,'a').max,52000);refuse(()=>mettre(E,X,'a',L,48500,T),/48\s000.*salaire \(4\s000/);const Y=mettre(E,X,'a',L,30000,T);assert.equal(miseMax(E,Y,'a',M),22000);mettre(E,Y,'a',M,22000,T);refuse(()=>mettre(E,X,'b',L,4000,T),/Budget insuffisant/)});
test('30 coureurs, enchères en cours comprises',()=>{const E=etat(29,20,1e6,1e6),Y=mettre(E,X0(E),'a',L,4000,T);refuse(()=>mettre(E,Y,'a',M,4000,T),/Effectif complet : 29.*1 aux enchères/);const Z=mettre(E,Y,'b',L,4500,T);mettre(E,Z,'a',M,4000,T)});
test('coût total = mise + salaire × saisons (exemples de PCM Multi)',()=>{const i=ids.find(i=>salaire(i)===114000)||autres[0],s=salaire(i);assert.equal(total(i,{m:150000}),150000+s);assert.equal(total(i,{m:150000,s:2}),150000+s);assert.equal(total(i,{m:150000,s:3}),150000+2*s);assert.equal(total(L,{m:4000}),8000)});
test('victoire sans réponse : 1 saison, mise et salaire déduits une fois',()=>{const E=etat(20,20,1e5,1e5),X=mettre(E,X0(E),'a',L,9000,T);const V=avecGagnes(E,X,T+24*H);assert.equal(V.r[L],undefined);assert.equal(V.t.a.b,87000);assert.deepEqual(avecGagnes(E,X,T+48*H).r[L],['a',SAISON]);assert.equal(E.t.a.b,1e5);assert.equal(aSolder(X,T+47*H),false);const S=solder(E,X,T+49*H,id);assert.deepEqual(S.E.r[L],['a',2]);assert.equal(S.E.t.a.b,87000);assert.match(recit(S.ls[0].l),/Enchères → A, fin S16 · mise de 9\s000 € \+ 4\s000 € de salaire/);assert.deepEqual(S.X.e.a,{n:0,s:0});assert.equal(S.X.l[L],undefined);assert.equal(S.ls.length,1)});
test('2 saisons : un second salaire est payé',()=>{const E=etat(20,20,1e5,1e5),X=mettre(E,X0(E),'a',L,9000,T);refuse(()=>verifierDuree(E,X,'a',L,3,T+23*H),/délai/);refuse(()=>verifierDuree(E,X,'b',L,3,T+25*H),/délai/);verifierDuree(E,X,'a',L,3,T+25*H);X.l[L].s=3;X.e.a.s+=4000;assert.ok(aSolder(X,T+25*H));const S=solder(E,X,T+25*H,id);assert.deepEqual(S.E.r[L],['a',3]);assert.equal(S.E.t.a.b,83000);assert.deepEqual(S.X.e.a,{n:0,s:0});assert.equal(S.ls[0].l.p,17000);assert.equal(S.ls[0].l.e,8000);
 const pauvre=etat(20,20,13000,0),Y=mettre(pauvre,X0(pauvre),'a',L,9000,T);refuse(()=>verifierDuree(pauvre,Y,'a',L,3,T+25*H),/insuffisant pour 2 saisons/);verifierDuree(pauvre,Y,'a',L,2,T+25*H)});
test('79 de moyenne ou plus : 2 saisons au plus, sans effet avant le prochain cycle',()=>{
 const de=n=>COUREURS.find(r=>r[2]===n)[0],fort=COUREURS.filter(r=>r[2]>=79);assert.ok(fort.length);
 for(const r of COUREURS){assert.equal(finMax(r[0]),3);assert.equal(finMax(r[0],3),3)}
 assert.equal(finMax(de(79),1),2);assert.equal(finMax(fort[0][0],1),2);assert.equal(finMax(de(78),1),3);
 const i=String(de(79)),E=etat(20,20,1e7,1e7);delete E.r[i];const X=mettre(E,X0(E),'a',i,Math.ceil(salaire(i)/500)*500,T);verifierDuree(E,X,'a',i,3,T+25*H);refuse(()=>verifierDuree(E,X,'a',i,4,T+25*H),/79 de moyenne/)});
test('une enchère gagnée s’annule comme un mouvement',()=>{const E=etat(20,20,1e5,1e5),X=mettre(E,X0(E),'a',L,9000,T),S=solder(E,X,T+49*H,id),l={...S.ls[0].l,id:S.ls[0].id},A=annuler(S.E,l,S.X);assert.deepEqual(A.E,E);assert.match(A.texte,/sans équipe/)});
test('transferts pendant les enchères : l’argent et les places engagés comptent',()=>{
 const E=etat(20,29,1e5,1e5),X=mettre(E,X0(E),'b',L,91000,T),r=autres[0];
 refuse(()=>transferer(E,'x',{r,t:'b',montant:0},X),/29 coureurs et 1 aux enchères/);
 const F=etat(20,21,1e5,1e5),Y=mettre(F,X0(F),'b',L,91000,T);refuse(()=>transferer(F,'x',{r,t:'b',montant:6000},Y),/engagés aux enchères/);transferer(F,'x',{r,t:'b',montant:5000},Y);
 refuse(()=>transferer(F,'x',{r:L,t:'a',montant:0},Y),/encore aux enchères/)});
test('annuler une libération est refusé si le coureur est aux enchères',()=>{const E=etat(21,20,1e6,1e6);const r=autres[0],o=transferer(E,'z',{r,t:''});const Y=mettre(o.E,X0(o.E),'b',r,salaire(r),T);refuse(()=>annuler(o.E,{...o.l,id:'z'},Y),/supprime d’abord/)});
test('affichage : gagnées + en cours = engagements',()=>{const E=etat(18,20,1e5,1e5);let X=mettre(E,X0(E),'a',L,9000,T);X=mettre(E,X,'a',M,4000,T+10*H);const n=T+30*H,a=bilan(E,X.e)[0],v=bilan(avecGagnes(E,X,n),engages(X,n))[0];assert.equal(v.c,18);assert.equal(v.en,2);assert.equal(v.es,8000);assert.equal(a.max,v.max);assert.equal(echeance(X,n),T+34*H)});
test('lancer, clôturer, rouvrir',()=>{const E=etat(20,20,1e5,1e5);let X=mettre(E,X0(E),'a',L,4000,T);refuse(()=>lancer(E,X,T),/déjà en cours/);X=ouvrir(E,X,false).X;refuse(()=>lancer(E,X,T),/déjà en cours/);refuse(()=>mettre(E,X,'a',M,4000,T),/closes/);mettre(E,X,'b',L,4500,T);X=ouvrir(E,X,true).X;mettre(E,X,'a',M,4000,T);const F=etat(20,20,1e5,undefined);refuse(()=>X0(F),/budget de B/)});
test('retirer une mise : la précédente reprend, si elle est encore possible',()=>{const E=etat(20,20,1e5,1e5);let X=mettre(E,X0(E),'a',L,4000,T);X=mettre(E,X,'b',L,50000,T+H);const o=retirerMise(E,X,L,T+2*H);assert.deepEqual(o.X.l[L],{t:'a',m:4000,at:T+2*H,p:{a:4000}});assert.deepEqual(o.X.e,{a:{n:1,s:8000},b:{n:0,s:0}});
 X=mettre(E,X,'a',M,95000,T+H);const z=retirerMise(E,X,L,T+2*H);assert.equal(z.X.l[L],undefined);assert.deepEqual(z.X.e.b,{n:0,s:0});assert.deepEqual(supprimer(E,X,M).X.e.a,{n:0,s:0})});
test('remise à zéro : les enchères s’annulent, les transferts restent',()=>{
 const E=etat(22,22,1e5,1e5),[r1,r2]=autres,rb=autres[100],J=[],faire=(e,o,i)=>{J.push({...o.l,id:i});return o.E};let X=mettre(E,X0(E),'a',L,9000,T);X=mettre(E,X,'b',M,5000,T);
 let N=faire(E,transferer(E,'t1',{r:r1,t:'b',montant:3000},X),'t1');const S=solder(N,X,T+49*H,id);N=S.E;for(const g of S.ls)J.push({...g.l,id:g.id});
 // Le coureur gagné par A est échangé contre rb, puis rb est revendu : ces deux mouvements dépendent de l'enchère.
 N=faire(N,transferer(N,'t2',{r:L,t:'b',montant:1000,r2:rb},S.X),'t2');N=faire(N,transferer(N,'t3',{r:rb,t:'b',montant:500},S.X),'t3');N=faire(N,transferer(N,'t4',{r:r2,t:'b',montant:2000},S.X),'t4');
 const o=sansEncheres(N,S.X,J);let V=transferer(E,'t1',{r:r1,t:'b',montant:3000}).E;V=transferer(V,'t4',{r:r2,t:'b',montant:2000}).E;assert.deepEqual(o.E,V);assert.equal(o.ids.length,4);assert.ok(!o.ids.includes('t1')&&!o.ids.includes('t4'));
 refuse(()=>sansEncheres(N,S.X,J.slice(0,-1).filter(l=>l.id!=='t3')),/Recommence/);refuse(()=>sansEncheres(N,S.X,[]),/Recommence/)});
test('ouverture et fermeture programmées',()=>{
 const E=etat(20,20,1e5,1e5),P=programmer(E,null,T+H,T+5*H,T).X;
 assert.equal(aHeure(P,T),P);assert.equal(echeance(P,T),T+H);refuse(()=>mettre(E,P,'a',L,4000,T),/closes/);
 const O=aHeure(P,T+H);assert.deepEqual([O.on,O.at,O.ouv,O.neuf,O.ferm],[true,T+H,undefined,undefined,T+5*H]);assert.equal(echeance(O,T+H),T+5*H);
 // Une mise arrive avant qu'un admin n'ait enregistré l'ouverture : elle est dans le document brut, qui reste programmé.
 const brut={...P,...(({l,e})=>({l,e}))(mettre(E,O,'a',L,4000,T+2*H))},F=aHeure(brut,T+5*H);
 assert.equal(F.on,false);assert.equal(F.ferm,undefined);refuse(()=>mettre(E,F,'b',M,4000,T+5*H),/closes/);mettre(E,F,'b',L,4500,T+5*H);
 assert.equal(aHeure(null,T),null);assert.equal(aHeure(undefined,T),undefined)});
test('programme : dates refusées, et décisions à la main',()=>{
 const E=etat(20,20,1e5,1e5),X=X0(E);
 refuse(()=>programmer(E,null,T,0,T),/ouverture est déjà passée/);refuse(()=>programmer(E,X,0,T,T),/fermeture est déjà passée/);refuse(()=>programmer(E,null,T+H,T+H,T),/après l’ouverture/);refuse(()=>programmer(E,null,0,T+H,T),/date d’ouverture/);refuse(()=>programmer(E,X,T+H,0,T),/déjà ouvertes/);
 refuse(()=>programmer({...E,t:{...E.t,c:{n:'C'}}},null,T+H,0,T),/budget de C/);
 const Y=programmer(E,X,0,T+H,T).X;assert.equal(Y.on,true);assert.equal(Y.at,X.at);assert.equal(programmer(E,Y,0,0,T).X.ferm,undefined);
 const c=ouvrir(E,Y,false).X;assert.equal(c.on,false);assert.ok(!('ferm'in c));
 const P=programmer(E,null,T+H,T+5*H,T).X,l=lancer(E,P,T+1).X;assert.deepEqual([l.on,l.at,l.ouv,l.neuf,l.ferm],[true,T+1,undefined,undefined,T+5*H]);
 // Closes avec une enchère en cours : l'ouverture rouvre la même série. Une fois tout fini, elle en commence une nouvelle.
 const Z=ouvrir(E,mettre(E,X,'a',L,4000,T),false).X,r=aHeure(programmer(E,Z,T+H,0,T).X,T+H);assert.equal(r.at,X.at);assert.ok(r.l[L]);
 const g={...X,on:false,g:{[M]:{t:'a',m:1,s:2,p:1,at:T}}},p=programmer(E,g,T+H,0,T).X;assert.ok(p.g[M]);assert.deepEqual(aHeure(p,T+H).g,{});assert.equal(aHeure(p,T+H).at,T+H)});
test('tout arrêter : les enchères en cours sont gagnées tout de suite, pour 1 saison',()=>{
 const E=etat(20,20,1e5,1e5);refuse(()=>finir(E,null,T),/en cours/);refuse(()=>finir(E,{...X0(E),on:false},T),/en cours/);
 let X=programmer(E,X0(E),0,T+9*H,T).X;X=mettre(E,X,'a',L,4000,T);X=mettre(E,X,'b',L,4500,T+H);X=mettre(E,X,'a',M,4000,T+2*H);
 const n=T+3*H,F=finir(E,X,n).X;assert.equal(F.on,false);assert.ok(!('ferm'in F));for(const i of[L,M])assert.equal(phase(F.l[i],n),'fini');
 refuse(()=>mettre(E,F,'a',L,5000,n),/terminée/);refuse(()=>mettre(E,F,'a',pasCher[2],4000,n),/closes/);
 const S=solder(E,F,n,id);assert.deepEqual([S.E.r[L],S.E.r[M],S.E.t.b.b,S.E.t.a.b],[['b',2],['a',2],1e5-4500-4000,1e5-8000]);
 // Un coureur gagné plus tôt, dont le contrat restait à choisir : 1 saison aussi. Une durée déjà choisie reste.
 let Z=mettre(E,X,'b',pasCher[2],4000,T+20*H);const Y=finir(E,Z,T+26*H+1).X;assert.deepEqual([Y.l[L].at,Y.l[L].s],[X.l[L].at,2]);
 Z=structuredClone(Z);Z.l[L].s=3;assert.equal(finir(E,Z,T+26*H+1).X.l[L].s,3)});
test('corriger une enchère : en cours, à choisir, puis dans l’effectif',()=>{
 const E=etat(20,20,1e5,1e5),X=mettre(E,X0(E),'a',L,9000,T),v=m=>({t:'a',m}),s=salaire(L);
 let Y=corriger(E,X,L,10000,0,v(9000),T+H,'n').X;assert.deepEqual([Y.l[L].m,Y.l[L].at,Y.l[L].p,Y.e.a],[10000,T,{a:10000},{n:1,s:10000+s}]);
 refuse(()=>corriger(E,X,L,10000,0,v(8500),T+H,'n'),/vient de changer/);refuse(()=>corriger(E,X,L,9000,0,v(9000),T+H,'n'),/Rien n’a changé/);refuse(()=>corriger(E,X,L,9100,0,v(9000),T+H,'n'),/de 500/);refuse(()=>corriger(E,X,L,3500,0,v(9000),T+H,'n'),/minimum/);refuse(()=>corriger(E,X,L,150000,0,v(9000),T+H,'n'),/Budget insuffisant/);
 // Contrat à choisir : le montant seul le laisse au manager, une durée le fixe.
 assert.equal(phase(corriger(E,X,L,10000,0,v(9000),T+25*H,'n').X.l[L],T+25*H),'choix');Y=corriger(E,X,L,9000,3,v(9000),T+25*H,'n').X;assert.equal(phase(Y.l[L],T+25*H),'fini');assert.equal(Y.e.a.s,9000+2*s);
 // Dans l'effectif : nouveau mouvement à la même date, budget et contrat à jour, puis annulable.
 const S=solder(E,X,T+49*H,id),l={...S.ls[0].l,id:S.ls[0].id,u:'x',mail:'x'},o=corriger(S.E,S.X,L,7000,3,{t:'a',m:9000},T+50*H,'n',l);
 assert.equal(o.x,true);assert.deepEqual([o.E.r[L],o.E.t.a.b,o.E.m[L]],[['a',3],1e5-7000-2*s,'n']);assert.deepEqual([o.l.at,o.l.p,o.l.e,o.l.s,o.l.o,o.l.mail,o.l.id],[l.at,7000+2*s,2*s,3,{a:7000},undefined,undefined]);assert.deepEqual(o.X.g[L],{...S.X.g[L],m:7000,s:3,p:7000+2*s});
 const A=retirer(o.E,o.X,L,{...o.l,id:'n'});assert.equal(A.E.t.a.b,1e5);assert.equal(A.E.r[L],undefined);assert.equal(A.x,true);
 const V=transferer(S.E,'t',{r:L,t:'b',montant:0},S.X);refuse(()=>corriger(V.E,S.X,L,7000,2,v(9000),T+50*H,'n',{...V.l,id:'t'}),/bougé/);refuse(()=>retirer(V.E,S.X,L,{...V.l,id:'t'}),/bougé/);
 assert.equal(retirer(E,X,L).X.l[L],undefined);
 // La remise à zéro suit la correction.
 assert.deepEqual(sansEncheres(o.E,o.X,[{...o.l,id:'n'}]).E.t,E.t)});
