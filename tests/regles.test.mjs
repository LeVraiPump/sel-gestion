import {test} from 'node:test';import assert from 'node:assert/strict';
import {transferer,annuler,annulable,bilan,vuePublique,depuisPublic,depart,Refus} from '../js/regles.js';
import {COUREURS} from '../js/donnees.js';
const ids=COUREURS.map(r=>String(r[0])),sal=i=>COUREURS.find(r=>String(r[0])===i)[3];
// a : n coureurs en S16, b : m coureurs dont le premier en S17.
const etat=(n,m,ba,bb)=>({r:Object.fromEntries([...ids.slice(0,n).map(i=>[i,['a',2]]),...ids.slice(100,100+m).map((i,k)=>[i,['b',k?2:3]])]),t:{a:{n:'A',b:ba},b:{n:'B',b:bb}},g:{min:20,price:8000},m:{}});
const A=ids[0],B=ids[100],B1=ids[101],refuse=(f,m)=>assert.throws(f,e=>e instanceof Refus&&m.test(e.message));
const argent=E=>E.t.a.b+E.t.b.b;
test('transfert simple : argent déplacé, contrat gardé, état de départ intact',()=>{const E=etat(21,21,100000,100000),o=transferer(E,'x',{r:A,t:'b',montant:30000});assert.deepEqual(o.E.r[A],['b',2]);assert.equal(o.E.t.a.b,130000);assert.equal(o.E.t.b.b,70000);assert.deepEqual(E.r[A],['a',2]);assert.equal(o.l.p,30000)});
test('refus : budget, puis réserve pour les places vides',()=>{refuse(()=>transferer(etat(21,21,0,10000),'x',{r:A,t:'b',montant:10001}),/n’a pas le budget\. \(B\)/);refuse(()=>transferer(etat(21,17,0,50000),'x',{r:A,t:'b',montant:34001}),/compléter son effectif derrière.*34\s000/);transferer(etat(21,17,0,50000),'x',{r:A,t:'b',montant:34000})});
test('prolongation : payée par l’acheteur, disparaît, S17 au maximum',()=>{const E=etat(21,21,0,1e6),o=transferer(E,'x',{r:A,t:'b',montant:5000,ext:true});assert.deepEqual(o.E.r[A],['b',3]);assert.equal(o.E.t.a.b,5000);assert.equal(argent(E)-argent(o.E),sal(A));refuse(()=>transferer(etat(21,21,1e6,1e6),'x',{r:B,t:'a',ext:true}),/déjà jusqu’en S17/)});
test('échange : chacun paie la prolongation du coureur reçu',()=>{const E=etat(21,21,1e6,1e6),o=transferer(E,'x',{r:A,t:'b',montant:9000,r2:B1,ext:true,ext2:true});assert.equal(o.E.t.a.b,1e6+9000-sal(B1));assert.equal(o.E.t.b.b,1e6-9000-sal(A));assert.deepEqual(o.E.r[B1],['a',3]);refuse(()=>transferer(E,'x',{r:A,t:'b',r2:ids[1]}),/doit appartenir/)});
test('30 coureurs : refus, sauf échange un contre un',()=>{refuse(()=>transferer(etat(21,30,0,1e6),'x',{r:A,t:'b'}),/maximum est de 30/);transferer(etat(21,30,0,1e6),'x',{r:A,t:'b',r2:B1})});
test('sans équipe, même équipe, équipe retirée',()=>{const E=etat(21,21,0,0);refuse(()=>transferer(E,'x',{r:ids[60],t:'a'}),/enchères/);refuse(()=>transferer(E,'x',{r:A,t:'a'}),/déjà dans/);refuse(()=>transferer(E,'x',{r:A,t:'z'}),/n’existe plus/)});
test('libération : sans argent, annulable',()=>{const E=etat(21,21,5,5),o=transferer(E,'x',{r:A,t:'',montant:999});assert.equal(o.E.r[A],undefined);assert.equal(argent(o.E),10);assert.deepEqual(annuler(o.E,{...o.l,id:'x'}).E,E)});
test('annulation : ordre imposé, tout revient, négatif permis pour le vendeur',()=>{
 const E=etat(21,21,0,1e6);const o1=transferer(E,'x',{r:A,t:'b',montant:50000,r2:B1,ext:true}),l1={...o1.l,id:'x'};
 const o2=transferer(o1.E,'y',{r:B1,t:'b',montant:0}),l2={...o2.l,id:'y'};
 assert.equal(annulable(o2.E,l1),false);refuse(()=>annuler(o2.E,l1),/a bougé depuis/);
 const r2=annuler(o2.E,l2);assert.deepEqual(r2.E,o1.E);assert.deepEqual(annuler(r2.E,l1).E,E);refuse(()=>annuler(o1.E,{...l1,x:{}}),/déjà annulé/);
 o1.E.t.a.b=10000;const n=annuler(o1.E,l1);assert.equal(n.E.t.a.b,-40000);assert.match(n.texte,/négatif/)});
test('la vue publique : noms, budgets et contrats, rien d’autre',()=>{const p=vuePublique(etat(2,2,111,undefined));assert.deepEqual(p.t,{a:'A',b:'B'});assert.deepEqual(p.b,{a:111,b:null});assert.deepEqual(Object.keys(p).sort(),['b','c','e','min','prix','r','t']);assert.deepEqual(p.c,{a:2,b:2});assert.deepEqual(vuePublique(depuisPublic(p)),p)});
test('fichier de départ contrôlé',()=>{const {r,t,g}=etat(3,3,1,1);assert.deepEqual(depart({r,t,g}).m,{});for(const d of[null,{},{r,t},{r:{zz:['a',2]},t,g},{r:{[A]:['q',2]},t,g}])refuse(()=>depart(d),/valide/)});
test('bilan',()=>{const b=bilan(etat(17,21,100000,5))[0];assert.deepEqual([b.c,b.need,b.cost,b.max],[17,3,24000,76000])});
