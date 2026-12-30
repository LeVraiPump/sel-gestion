import {test} from 'node:test';import assert from 'node:assert/strict';
import {publier,terminees,visibles} from '../js/regles-historique.js';
import {JOUR,salaire} from '../js/regles-encheres.js';import {COUREURS} from '../js/donnees.js';
const [A,B]=COUREURS.map(r=>String(r[0])),T=1e12;
test('version publique : ni auteur, ni adresse, ni budget, ni mouvement annulé',()=>{
 const l={r:A,f:'a',t:'b',fn:'A',tn:'B',fs:2,s:2,p:5000,at:T,u:'Chef',mail:'chef@x.fr',a:'z'};
 assert.deepEqual(publier(l),{r:A,f:'a',t:'b',fn:'A',tn:'B',s:2,p:5000,at:T});assert.equal(publier({...l,x:{mail:'chef@x.fr'}}),null);
 for(const k of['budget','equipe'])assert.equal(publier({k,t:'a',tn:'A',p:1,b:[0,1],c:'motif',at:T}),null);
});
test('enchères terminées : closes, délais passés et contrats fixés',()=>{
 const X=(on,l,at=T)=>({on,at,l});assert.equal(terminees(null,T),false);assert.equal(terminees(X(false,{},0),T),false);assert.equal(terminees(X(true,{}),T),false);assert.equal(terminees(X(false,{}),T),true);
 const l={[A]:{t:'a',m:5000,at:T}};assert.equal(terminees(X(false,l),T+JOUR-1),false);assert.equal(terminees(X(false,l),T+JOUR),false);assert.equal(terminees(X(false,{[A]:{...l[A],s:2}}),T+JOUR),true);assert.equal(terminees(X(false,l),T+2*JOUR),true);
});
test('les enchères n’entrent dans l’historique qu’une fois toutes terminées',()=>{
 const H={t:{r:B,f:'a',t:'b',p:1,at:T},e:{k:'enchere',r:A,f:'',t:'a',p:9000,e:4000,at:T+5},v:{k:'enchere',r:B,f:'',t:'a',p:9000,e:4000,at:T-5}},ids=(X,n)=>visibles(H,X,n).map(l=>l.id).join();
 assert.equal(ids(null,T),'e,t,v');assert.equal(ids({on:true,at:T,l:{}},T+9),'t,v');assert.equal(ids({on:false,at:T,l:{}},T+9),'e,t,v');
 // Pas encore versée par un admin : montrée quand même, une seule fois.
 const X={on:false,at:T,l:{[B]:{t:'b',m:6000,at:T+9,p:{a:5500,b:6000}}}},n=T+9+2*JOUR,x=visibles(H,X,n)[0];
 assert.equal(x.p,6000+salaire(B));assert.equal(x.s,2);assert.deepEqual(x.o,{a:5500,b:6000});assert.equal(visibles({...H,w:{...x,id:'w'}},X,n).length,4);
});
