import {test} from 'node:test';import assert from 'node:assert/strict';
import {manquants,dettes,prixAttribution,attribuer,doubler} from '../js/regles-complements.js';
import {salaire,sansEncheres,aHeure,JOUR} from '../js/regles-encheres.js';
import {annuler,recit,transferer,Refus} from '../js/regles.js';import {annulerReglage,reciter} from '../js/regles-equipes.js';
import {publier} from '../js/regles-historique.js';import {COUREURS} from '../js/donnees.js';
const T=1e12,ids=COUREURS.map(r=>String(r[0])),a4=ids.filter(i=>salaire(i)===4000),a45=ids.filter(i=>salaire(i)===4500),pris=ids.filter(i=>salaire(i)>4500);
const etat=(n,b)=>({r:Object.fromEntries([...pris.slice(0,n).map(i=>[i,['a',2]]),...pris.slice(50,70).map(i=>[i,['b',2]])]),t:{a:{n:'A',b,e:'A'},b:{n:'B',b:5000,e:'B'}},g:{min:20,price:8000},m:{}});
const X={on:false,at:T,l:{},g:{},e:{a:{n:0,s:0},b:{n:0,s:0}},d:null},n=T+9;let k=0;const id=()=>'d'+k++,refuse=(f,m)=>assert.throws(f,e=>e instanceof Refus&&m.test(e.message));
test('exemple du propriétaire : 18 coureurs, 16 000 €',()=>{
 const E=etat(18,16000);assert.deepEqual(manquants(E,X),[{t:'a',c:18,n:2,b:16000}]);assert.equal(prixAttribution(a4[0]),8000);
 let N=attribuer(E,X,'a',a4[0],n,'1').E;N=attribuer(N,X,'a',a4[1],n,'2').E;assert.equal(N.t.a.b,0);assert.deepEqual(N.r[a4[0]],['a',2]);assert.deepEqual([manquants(N,X),dettes(N,X)],[[],[]]);refuse(()=>doubler(N,X,n,id),/Aucune dette/);
 // Plus que des coureurs à 4 500 € : 18 000 € pour 16 000 €.
 const o=attribuer(E,X,'a',a45[0],n,'1'),z=attribuer(o.E,X,'a',a45[1],n,'2');assert.equal(z.E.t.a.b,-2000);assert.match(z.texte,/négatif \(-2\s000/);assert.match(recit(z.l),/Attribué par un admin → A, fin S16 · 4\s500 € \+ 4\s500 € de salaire/);
 refuse(()=>doubler(o.E,X,n,id),/Complète d’abord/);
 const d=doubler(z.E,X,n,id);assert.equal(d.E.t.a.b,-4000);assert.equal(d.E.t.b.b,5000);assert.equal(d.ls.length,1);assert.match(reciter(d.ls[0].l),/-2\s000 € → -4\s000 € · dette doublée/);assert.equal(publier(d.ls[0].l),null);
 refuse(()=>doubler(d.E,d.X,n,id),/Aucune dette/);
 // Annuler : le doublement d'abord, puis les attributions.
 const l1={...o.l,id:'1'},l2={...z.l,id:'2'};refuse(()=>annuler(d.E,l2,d.X),/déjà doublée/);refuse(()=>attribuer({...d.E,r:etat(18,0).r},d.X,'a',a4[0],n,'x'),/déjà doublée/);
 const u=annulerReglage(d.E,{...d.ls[0].l,id:d.ls[0].id},d.X,'',n);assert.deepEqual(u.E,z.E);assert.deepEqual(u.X.dettes,{});assert.equal(doubler(u.E,u.X,n,id).E.t.a.b,-4000);
 assert.deepEqual(annuler(annuler(u.E,l2,u.X).E,l1,u.X).E,E);
 // Remise à zéro : attributions et doublement partent ensemble, même si le coureur a été transféré depuis.
 const L=[l1,l2,{...d.ls[0].l,id:d.ls[0].id}],r=sansEncheres(d.E,d.X,L);assert.deepEqual(r.E,E);assert.equal(r.ids.length,3);refuse(()=>sansEncheres(d.E,d.X,L.slice(0,2)),/Recommence/);
 const v=transferer(z.E,'3',{r:a45[0],t:'b',montant:0},X);assert.deepEqual(sansEncheres(v.E,X,[l1,l2,{...v.l,id:'3'}]).E,E)});
test('refus : enchères en cours, effectif suffisant, coureur pris',()=>{
 const E=etat(19,0);refuse(()=>attribuer(E,{...X,on:true},'a',a4[0],n,'1'),/pas terminées/);refuse(()=>attribuer(E,null,'a',a4[0],n,'1'),/pas terminées/);refuse(()=>attribuer(E,{...X,l:{[a4[1]]:{t:'b',m:4000,at:n,p:{}}}},'a',a4[0],n,'1'),/pas terminées/);
 refuse(()=>attribuer(E,X,'b',a4[0],n,'1'),/déjà 20/);refuse(()=>attribuer(E,X,'a',pris[0],n,'1'),/sous contrat/);refuse(()=>attribuer(E,X,'z',a4[0],n,'1'),/n’existe plus/)});
test('nouvelle série programmée : les dettes doublées avant sont oubliées',()=>{const Y=aHeure({...X,dettes:{a:true},ouv:T+JOUR,neuf:true},T+JOUR);assert.ok(!Y.dettes);assert.ok(aHeure({...X,dettes:{a:true},ouv:T+JOUR},T+JOUR).dettes.a)});
