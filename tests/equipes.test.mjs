import {test} from 'node:test';import assert from 'node:assert/strict';
import {ajuster,ajouterEquipe,retenue,retirerEquipe,annulerReglage,reglageAnnulable,reciter} from '../js/regles-equipes.js';
import {Refus} from '../js/regles.js';import {lancer,salaire,JOUR} from '../js/regles-encheres.js';import {COUREURS} from '../js/donnees.js';
const A=String(COUREURS[0][0]),L=String(COUREURS.find(r=>r[3]===4000)[0]),T=1e12,refuse=(f,m)=>assert.throws(f,e=>e instanceof Refus&&m.test(e.message));
const etat=()=>({r:{[A]:['a',2]},t:{a:{n:'A',b:100000},b:{n:'B',b:50000}},g:{min:20,price:8000},m:{}});
const mise=(E,t,m,at)=>{const X=lancer(E,null,T).X;X.l[L]={t,m,at,p:{[t]:m}};X.e[t]={n:1,s:m+salaire(L)};return X};
test('budget ajouté puis annulé, même après un autre changement',()=>{const E=etat(),o=ajuster(E,null,'b',10000,' Prime ',T);assert.equal(o.E.t.b.b,60000);assert.equal(E.t.b.b,50000);assert.deepEqual(o.l.b,[50000,60000]);assert.equal(o.l.c,'Prime');assert.match(reciter(o.l),/budget \+ 10\s000 € · 50\s000 € → 60\s000 € · Prime/);
 const p=ajuster(o.E,null,'b',-5000,'',T);assert.equal('c'in p.l,false);assert.equal(annulerReglage(p.E,o.l,null,'',T).E.t.b.b,45000);refuse(()=>annulerReglage(p.E,{...o.l,x:{}},null,'',T),/déjà annulé/)});
test('budget : ni négatif, ni entamé par les enchères',()=>{const E=etat();refuse(()=>ajuster(E,null,'b',-50001,'',T),/50\s000 € au maximum/);ajuster(E,null,'b',-50000,'',T);for(const p of[0,NaN,1.5])refuse(()=>ajuster(E,null,'b',p,'',T),/montant/);
 const X=mise(E,'b',20000,T),libre=30000-salaire(L);refuse(()=>ajuster(E,X,'b',-libre-1,'',T),/engagé/);ajuster(E,X,'b',-libre,'',T);
 // Gagnée mais pas encore versée : l'argent est déjà retiré du budget affiché.
 assert.deepEqual(ajuster(E,X,'b',1000,'',T+JOUR).l.b,[libre,libre+1000]);refuse(()=>ajuster(E,X,'b',-libre-1,'',T+JOUR),/au maximum à B\.$/)});
test('annuler un ajout déjà dépensé : budget négatif, signalé',()=>{const o=ajuster(etat(),null,'b',10000,'',T);o.E.t.b.b=3000;const z=annulerReglage(o.E,o.l,null,'',T);assert.equal(z.E.t.b.b,-7000);assert.match(z.texte,/négatif/)});
test('équipe ajoutée : nom libre, sans budget',()=>{const o=ajouterEquipe(etat(),'x1');assert.deepEqual(o.E.t.jx1,{n:'Équipe 3'});assert.equal(ajouterEquipe({...etat(),t:{a:{n:'Équipe 2'}}},'x').l.tn,'Équipe 3');assert.deepEqual(annulerReglage(o.E,o.l,null,'',T).E,etat())});
test('retrait : jamais avec un coureur, une mise ou un manager',()=>{const E=etat(),X=mise(E,'b',20000,T);assert.match(retenue(E,null,'a'),/1 coureur$/);refuse(()=>retirerEquipe(E,null,'a'),/ne peut pas/);refuse(()=>retirerEquipe(E,X,'b'),/enchères/);refuse(()=>retirerEquipe(E,null,'b','Pump'),/titulaire : Pump/);
 const o=retirerEquipe(E,null,'b','');assert.deepEqual(Object.keys(o.E.t),['a']);assert.ok(reglageAnnulable(o.E,o.l));assert.deepEqual(annulerReglage(o.E,o.l,null,'',T).E,E);refuse(()=>annulerReglage(E,o.l,null,'',T),/déjà revenue/)});
