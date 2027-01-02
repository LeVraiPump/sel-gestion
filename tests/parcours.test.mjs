import {test} from 'node:test';import assert from 'node:assert/strict';import {existsSync} from 'node:fs';
import {completer,fichier} from '../js/parcours.js';
import {RELIEFS,VIDE,reprendre} from '../js/regles-calendrier.js';
const C=reprendre(VIDE),P={585:[['A','B',1,'plat'],['C','D',2,'vallon']]};
test('les étapes vides sont remplies, celles du site restent',()=>{
 const X={...C,c:{...C.c,585:{...C.c[585],e:{2:{a:'Saisi'}}}}},N=completer(X,P);
 assert.deepEqual(N.c[585].e,{1:{a:'A',b:'B',km:1,p:'plat',i:'f-585-1'},2:{a:'Saisi'}});assert.deepEqual(X.c[585].e,{2:{a:'Saisi'}});
 assert.deepEqual(completer(N,P),N);assert.equal(completer(undefined),undefined);assert.deepEqual(completer(VIDE),VIDE);
 assert.deepEqual(Object.keys(completer({...C,c:{585:{...C.c[585],nb:1}}},P).c[585].e),['1']);
});
test('chaque parcours est complet : toutes les étapes, un profil connu, une image',()=>{
 for(const [id,c] of Object.entries(completer(C).c)){
  const E=Object.entries(c.e);if(!E.length)continue;assert.equal(E.length,c.nb,c.n);
  for(const [j,e] of E){assert.ok(e.a&&e.b&&e.km>0&&RELIEFS[e.p],`${c.n} ${j}`);assert.ok(existsSync(new URL('../'+fichier(e.i),import.meta.url)),e.i)}
 }
 const T=e=>completer({...C,c:{25:{...C.c[25],e}}}).c[25].e;assert.equal(T({4:{a:'Menen',i:'25-4-my6awc6h'}})[4].b,'Roubaix');assert.ok(existsSync(new URL('../parcours/25-4.webp',import.meta.url)));assert.deepEqual(T({4:{a:'Menen',i:'25-4-autre'}}),{4:{a:'Menen',i:'25-4-autre'}});
 const G=(id,j,e)=>completer({...C,c:{[id]:{...C.c[id],e:{[j]:e}}}}).c[id].e[j];
 assert.deepEqual(G(135,6,{a:'Venaria Reale',b:'Bardonecchia',km:184,p:'montagne'}),{a:'Venaria Reale',b:'Bardonecchia (Jafferau)',km:174,p:'montagne',i:'f-135-6'});assert.ok(existsSync(new URL('../parcours/135-6.webp',import.meta.url)));
 assert.deepEqual(G(18,20,{km:215,p:'montagne',i:'x'}),{a:'Alberto',b:'Alberto',km:215,p:'montagne',i:'x'});assert.equal(G(18,20,{a:'Autre',km:215}).b,undefined);
 assert.equal(fichier('25-4-my6awc6h'),'');assert.equal(fichier('f-585-3'),'parcours/585-3.webp');
});
