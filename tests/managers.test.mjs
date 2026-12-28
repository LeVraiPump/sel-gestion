import test from 'node:test';import assert from 'node:assert/strict';
import {attribuer,surnommer,pseudos} from '../js/regles-managers.js';
import {club,libelle,vuePublique,depuisPublic,Refus} from '../js/regles.js';
const base=()=>({r:{},t:{j05:{n:'Rizzy',b:1},j09:{n:'Pump',b:1}},g:{min:20,price:8000},m:{}});
// Applique un changement comme le ferait Firestore.
function jeu(){
 let E=base(),C=[];const poser=o=>{E=o.E;for(const [mail,x] of Object.entries(o.c)){let c=C.find(c=>c.mail===mail);if(!c)C.push(c={mail,n:'Vrai Nom'});Object.assign(c,x)}};
 return{donner:(m,t)=>poser(attribuer(E,C,m,t)),nommer:(m,p)=>poser(surnommer(E,C,m,p)),n:t=>E.t[t].n,compte:m=>C.find(c=>c.mail===m),get E(){return E},get C(){return C}};
}
test('duo : le premier garde son pseudo, le second s’ajoute, puis chacun peut partir',()=>{
 const J=jeu();J.donner('a@x','j05');assert.equal(J.n('j05'),'Rizzy');J.donner('b@x','j05');assert.equal(J.n('j05'),'Rizzy');assert.equal(J.compte('a@x').p,'Rizzy');
 assert.deepEqual(pseudos(J.n('j05'),J.C),{'a@x':'Rizzy','b@x':''});
 J.nommer('b@x','poochoo');assert.equal(J.n('j05'),'Rizzy + poochoo');J.nommer('a@x','Riz');assert.equal(J.n('j05'),'Riz + poochoo');
 J.donner('a@x','j09');assert.equal(J.n('j05'),'poochoo');assert.equal(J.n('j09'),'Riz');J.donner('b@x','');assert.equal(J.n('j05'),'poochoo');
});
test('deux comptes déjà nommés sans pseudo : le nom actuel revient à l’autre',()=>{
 const E=base(),C=[{mail:'a@x',titulaire:true,t:'j05'},{mail:'b@x',titulaire:true,t:'j05'}],o=surnommer(E,C,'b@x','poochoo');
 assert.equal(o.E.t.j05.n,'Rizzy + poochoo');assert.equal(o.c['a@x'].p,'Rizzy');assert.equal(E.t.j05.n,'Rizzy');
});
test('un compte sans équipe ne donne pas son nom, une adresse est refusée',()=>{
 const J=jeu();J.donner('a@x','j05');assert.throws(()=>J.nommer('a@x','moi@x.fr'),Refus);assert.throws(()=>J.nommer('a@x','  '),Refus);assert.ok(!JSON.stringify(J.E).includes('Vrai'));
});
test('nom d’équipe : export, puis document public, puis nom de départ, puis manager',()=>{
 const E=base();E.t.j05.pcm={id:1,nom:'Liquigas',tag:'liq'};E.t.jx={n:'Neuf'};assert.equal(club(E,'j05'),'Liquigas');assert.equal(club(E,'jx'),'Neuf');assert.equal(libelle(E,'j05'),'Liquigas (Rizzy)');
 const P=vuePublique(E),D=depuisPublic(P);assert.equal(club(D,'j05'),'Liquigas');assert.equal(club(D,'jx'),'Neuf');assert.deepEqual(vuePublique(D).e,P.e);delete P.e;assert.equal(club(depuisPublic(P),'j05'),'Team Bianchi');
});
