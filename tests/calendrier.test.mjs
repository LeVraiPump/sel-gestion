import test from 'node:test';import assert from 'node:assert/strict';
import {saison15} from './saison15.mjs';import * as c from '../js/regles-calendrier.js';import {BAREME} from '../js/regles-uci.js';import {Refus} from '../js/regles.js';
const A=c.ajouter(c.VIDE,[{id:'1',n:'Nice',k:'TA',nb:8},{id:'2',n:'Roubaix',k:'MAJ',nb:1},{id:'3',n:'Giro',k:'GT',nb:21}]),plan=C=>C.s.map(s=>s.l.map(m=>`${m.c}:${m.a}-${m.b}`).join(' ')).join(' | '),reste=C=>c.aPlacer(C).map(m=>`${m.c}:${m.a}-${m.b}`).join(' ');
test('catégories : les mêmes que le barème',()=>assert.deepEqual(Object.keys(c.CATEGORIES).sort(),Object.keys(BAREME).sort()));
test('dates : mercredi, vendredi, dimanche, changement d’année compris',()=>{
 assert.deepEqual(c.dates({...A,d:'2026-12-30'},5),['2026-12-30','2027-01-01','2027-01-03','2027-01-06','2027-01-08']);
 assert.equal(c.premiere('2027-01-04'),'2027-01-06');assert.equal(c.premiere('n’importe quoi'),'');assert.deepEqual(c.dates(A,2),['','']);
 assert.equal(c.aujourdhui(Date.parse('2027-01-05T23:30:00Z')),'2027-01-06');assert.equal(c.aujourdhui(Date.parse('2027-07-05T22:30:00Z')),'2027-07-06');
});
test('date changée à la main : les suivantes repartent de là',()=>{
 let C={...A,d:'2027-01-06'};for(let i=0;i<4;i++)C=c.placer(C,'3',i+1,i+1,i);
 const D=c.dater(C,1,'2027-01-09');assert.deepEqual(c.dates(D),['2027-01-06','2027-01-09','2027-01-10','2027-01-13']);
 assert.deepEqual(c.dates(c.dater(D,1,'')),c.dates(C));assert.throws(()=>c.dater(C,1,'2027-01-06'),Refus);assert.throws(()=>c.dater(A,1,'2027-01-06'),Refus);
 // Le début de la saison recule : une date à la main devenue impossible est ignorée.
 assert.equal(c.dates({...D,d:'2027-02-03'})[1],'2027-02-05');assert.equal(c.dater(C,0,'2027-02-03').d,'2027-02-03');
 assert.deepEqual(c.placer(D,'2',1,1,1).s[1].d,'2027-01-09');
});
test('placer, couper, déplacer la coupure',()=>{
 let C=c.placer(A,'1',1,8,0);assert.equal(reste(C),'2:1-1 3:1-21');C=c.couper(C,'1',1,8);assert.equal(plan(C),'1:1-4 | 1:5-8');
 C=c.regler(C,'1',1,4,1,3);assert.equal(plan(C),'1:1-3 | 1:4-8');C=c.regler(C,'1',4,8,6,8);assert.equal(plan(C),'1:1-5 | 1:6-8');C=c.regler(C,'1',1,5,1,8);assert.equal(plan(C),'1:1-8');
 C=c.regler(C,'1',1,8,2,3);assert.equal(plan(C),'1:2-3');assert.equal(reste(C),'1:1-1 1:4-8 2:1-1 3:1-21');
 C=c.placer(C,'2',1,1,0,{c:'1',a:2});assert.equal(plan(C),'2:1-1 1:2-3');C=c.placer(C,'1',4,8,0);assert.equal(plan(C),'2:1-1 1:2-8');
 C=c.placer(C,'1',2,8,2);assert.equal(plan(C),'2:1-1 |  | 1:2-8');C=c.fermer(C,1);assert.equal(plan(C),'2:1-1 | 1:2-8');C=c.inserer(C,1);assert.equal(plan(C),'2:1-1 |  | 1:2-8');
 C=c.enlever(C,'1',2,8);assert.equal(plan(C),'2:1-1');for(const [a,b] of[[0,1],[3,2],[1,9],[1.5,2]])assert.throws(()=>c.regler(c.placer(A,'1',1,8,0),'1',1,8,a,b),Refus);
 assert.throws(()=>c.regler(C,'1',1,8,1,2),Refus);assert.throws(()=>c.fermer(C,0),Refus);
});
test('étapes dans le désordre signalées',()=>{const C=c.placer(c.placer(A,'1',4,8,0),'1',1,3,1);assert.deepEqual(c.desordre(C).map(x=>x.id),['1']);assert.equal(c.desordre(c.placer(C,'1',1,3,0,{c:'1',a:4})).length,0)});
test('modifier une course : étapes, captures, moins d’étapes',()=>{
 let C=c.capturer(c.placer(A,'1',1,8,0),'1',2,'1-2-x');C=c.changer(C,'1',{n:' Paris - Nice ',k:'TA',nb:'5',e:{1:{a:'Paris',b:'Auxerre',km:'185,54 km',p:'plat'},7:{a:'perdu'}}});
 assert.deepEqual(C.c['1'],{n:'Paris - Nice',k:'TA',nb:5,e:{1:{a:'Paris',b:'Auxerre',km:185.5,p:'plat'},2:{i:'1-2-x'}}});assert.equal(plan(C),'1:1-5');
 for(const f of[{n:'',k:'TA',nb:5},{n:'x',k:'TA',nb:1},{n:'x',k:'TA',nb:31}])assert.throws(()=>c.changer(C,'1',{e:{},...f}),Refus);assert.throws(()=>c.changer(C,'1',{n:'x',k:'TA',nb:5,e:{1:{km:'loin'}}}),Refus);
 assert.equal(c.changer(C,'1',{n:'x',k:'CB',nb:5,e:{}}).c['1'].nb,1);
});
test('retirer puis remettre une course garde ses étapes',()=>{let C=c.placer(A,'1',1,8,0);C=c.retirer(c.capturer(C,'1',1,'i'),'1');assert.equal(plan(C),'');assert.ok(!c.rangees(C).some(x=>x.id==='1'));C=c.ajouter(C,[{id:'1'}]);assert.equal(C.c['1'].e[1].i,'i');assert.deepEqual(C.x,{});assert.equal(c.rangees(C).at(-1).id,'1')});
test('mois : reprise de la S15, ordre, récupération',()=>{
 let C=saison15();assert.equal(c.rangees(C).length,40);assert.deepEqual(C.m.map(m=>m.r),[2,2,2,2,4,2,4,4,2,0]);assert.equal(C.m[6].l[0],'25');
 C=c.classer(C,'25',0,'98');assert.deepEqual(C.m[0].l.slice(0,3),['302','25','98']);C=c.recuperer(C,0,3);assert.equal(C.m[0].r,3);assert.throws(()=>c.recuperer(C,0,-1),Refus);
 C=c.ajouterMois(C);assert.equal(C.m.length,11);assert.deepEqual(C.m.map(m=>m.i),Array.from({length:11},(_,i)=>'m'+(i+1)));assert.throws(()=>c.retirerMois(C,0),Refus);assert.equal(c.retirerMois(C,10).m.length,10);
 
});
test('tableau collé',()=>{
 assert.deepEqual(c.lireTableau('Étape\tDépart\tArrivée\tKm\tProfil\n1\tPlateau\tMontagne-sur-Mer\t185,5\tPlat\n\nÉtape 3\tNice\tNice\t12 km\tContre-la-montre',8),{1:{a:'Plateau',b:'Montagne-sur-Mer',km:'185.5',p:'plat'},3:{a:'Nice',b:'Nice',km:'12',p:'clm'}});
 assert.deepEqual(c.lireTableau('Nice > Menton;120;Haute montagne\nMenton > Nice;90;Moyenne montagne',8),{1:{a:'Nice',b:'Menton',km:'120',p:'montagne'},2:{a:'Menton',b:'Nice',km:'90',p:'moyenne'}});
 assert.throws(()=>c.lireTableau('9\ta\tb\t12',8),Refus);assert.throws(()=>c.lireTableau(' ',8),Refus);
 for(const [s,p] of[['CLM par équipes','clme'],['Pavés','paves'],['Vallonné','vallon'],['Hilly','vallon'],['Prologue','prologue'],['Flat','plat'],['Time trial','clm'],['Medium mountain','moyenne']])assert.equal(c.relief(s),p);
});
test('liste de la S16 : ajout, liens, courses manquantes',()=>{
 let C=c.reprendre(c.VIDE);const L=c.rangees(C),n=k=>L.filter(x=>x.k===k).length;assert.equal(new Set(L.map(x=>x.id)).size,40);assert.deepEqual(['MAJ','TA','TB','CA','CB','GT','TDF'].map(n),[7,6,4,11,9,2,1]);assert.equal(c.manquantes(C).length,0);
 assert.equal(C.c['133'].u,'https://pcmmod.com/race/race.php?id_race_year=3972');C=c.retirer(C,'43');assert.equal(c.manquantes(C).length,1);assert.equal(c.rangees(c.reprendre(C)).at(-1).id,'43');
 const f={n:'x',k:'TA',nb:8,e:{}};C=c.changer(C,'133',{...f,w:' 2026 ',u:'https://a.fr/x'});assert.deepEqual([C.c['133'].w,C.c['133'].u],['2026','https://a.fr/x']);assert.ok(!('u'in c.changer(C,'133',f).c['133']));assert.throws(()=>c.changer(C,'133',{...f,u:'javascript:alert(1)'}),Refus);
});
test('sortir une course de son mois la garde dans la liste',()=>{
 let C=c.reprendre(c.VIDE);C=c.placer(C,'43',1,1,0);const S=c.sortir(C,'43');
 assert.ok(!c.aUnMois(S,'43'));assert.equal(c.rangees(S).length,40);assert.equal(c.rangees(S).at(-1).id,'43');assert.equal(c.soirees(S,'43').length,1);assert.equal(c.manquantes(S).length,0);assert.ok(c.aUnMois(c.classer(S,'43',0),'43'));
});
