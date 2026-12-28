import {test} from 'node:test';import assert from 'node:assert/strict';
import {saison,parcours,programme,obstacle,basculer,suivi,listes,departs,cout,paire,valeur,reglerCourse,chevaucher} from '../js/regles-fatigue.js';
import {ajouter} from '../js/regles-calendrier.js';
import {saison15} from './saison15.mjs';
import {Refus} from '../js/regles.js';import {COUREURS} from '../js/donnees.js';
const ids=COUREURS.map(r=>String(r[0])),refuse=(f,m)=>assert.throws(f,e=>e instanceof Refus&&m.test(e.message));
// Extrait du calendrier de la saison 15, avec les noms remplacés.
const L=[[2,[302,'CB'],[404,'MAJ'],[403,'MAJ']],[2,[133,'TA',8],[139,'TA',7]],[4,[25,'TDF',21],[8,'TB',3]],[2,[301,'TB',3],[18,'GT',21]]];
const MOIS={m:L.map(([r,...l],k)=>({i:'m'+(k+1),r,l:l.map(x=>String(x[0]))})),c:Object.fromEntries(L.flatMap(([,...l])=>l.map(([id,k,nb=1])=>[id,{n:'Course '+id,k,nb,e:{}}])))};
const S=saison(MOIS,null);
test('coûts, places et plafonds du tableau',()=>{
 assert.deepEqual([...S.C.values()].map(x=>[x.id,x.p,x.q,x.max]),[['302',2,5,22],['404',4,3,22],['403',4,5,22],['133',8,5,22],['139',7,5,22],['25',19,6,22],['8',3,5,22],['301',3,5,22],['18',17,6,19]]);
 assert.equal(cout('TB',11),10);assert.equal(paire(139,133),'133|139');
});
test('la fatigue s’ajoute, récupère chaque mois et ne passe pas sous 0',()=>{
 const p=parcours(S,['302','133','25']);assert.deepEqual(p.a,{302:0,404:2,403:2,133:0,139:8,25:6,8:25,301:21,18:21});assert.deepEqual(p.s,[0,6,21,21]);assert.deepEqual(p.pb,[]);
});
test('le plafond porte sur la fatigue au départ',()=>{
 // 19 du Tour - 4 = 15 avant la Vuelta : permis. Avec 6 points de plus avant le Tour : 21, refusé (19 au plus).
 assert.deepEqual(parcours(S,['25','18']).pb,[]);assert.deepEqual(parcours(S,['133','25','18']).pb,[{id:'18',f:21}]);
 assert.deepEqual(parcours(saison(MOIS,{c:{18:{x:21}}}),['133','25','18']).pb,[]);
 const T=saison(MOIS,{max:7});assert.deepEqual(parcours(T,['404','403','133']).pb,[]);assert.deepEqual(parcours(saison(MOIS,{max:3}),['404','403']).pb,[{id:'403',f:4}]);
});
test('chevauchement : une seule des deux courses',()=>{assert.deepEqual(parcours(S,['25','8']).pb.filter(p=>p.avec),[{id:'8',avec:'25'}]);assert.deepEqual(parcours(saison(MOIS,{h:[],max:40}),['25','8']).pb,[])});
test('inscrire : obstacles et retrait',()=>{
 const eq=ids.slice(0,8),I={[eq[0]]:['133','25'],[eq[1]]:['404'],[eq[2]]:['404'],[eq[3]]:['404']};
 assert.match(obstacle(S,I,eq,eq[0],'18'),/21 points de fatigue au départ de Course 18, 19 au maximum/);assert.match(obstacle(S,I,eq,eq[0],'139'),/se chevauchent/);
 // Ajouter une course en début de saison peut bloquer une course déjà choisie plus tard.
 assert.match(obstacle(S,{[eq[0]]:['25','18']},eq,eq[0],'133'),/au départ de Course 18/);
 assert.match(obstacle(S,I,eq,eq[4],'404'),/3 places/);assert.match(obstacle(S,I,eq,ids[20],'302'),/plus dans cette équipe/);assert.match(obstacle(S,I,eq,eq[4],'999'),/calendrier/);
 assert.equal(obstacle(S,I,eq,eq[4],'302'),'');refuse(()=>basculer(S,I,eq,eq[0],'18'),/21 points/);
 assert.deepEqual(basculer(S,I,eq,eq[0],'302'),['302','133','25']);assert.deepEqual(basculer(S,I,eq,eq[0],'133'),['25']);
 // Une liste déjà en défaut peut toujours être allégée, ou complétée si l'ajout ne crée rien de nouveau.
 const D={[eq[0]]:['133','25','18']};assert.deepEqual(basculer(S,D,eq,eq[0],'18'),['133','25']);
});
test('programme terminé : plus aucune course possible',()=>{
 const eq=ids.slice(0,8),a=eq[0];assert.equal(programme(S,{},eq,a).complet,false);assert.equal(programme(saison(null),{},eq,a).complet,false);
 // Tout est choisi ou refusé pour fatigue, chevauchement ou manque de place. Une place libérée rouvre le programme.
 const s=saison(MOIS,{c:{302:{n:1},404:{n:1},403:{n:1},301:{n:1},139:{n:1}}}),b=eq[1],I={[a]:['133','25'],[b]:['302','404','403','301','139'],ok:{[b]:true}};
 assert.equal(programme(s,I,eq,a).complet,true);assert.equal(programme(s,{...I,[b]:['302','404','403','139']},eq,a).complet,false);
 assert.deepEqual(listes(s,{j:eq},{j:I}).map(x=>x[0]),[+a,+b]);
});
test('suivi d’une équipe et listes pour le jeu',()=>{
 const eq=ids.slice(0,8),I={[eq[0]]:['404'],[eq[1]]:['404'],[eq[2]]:['404','777'],[ids[30]]:['302']};
 assert.deepEqual(suivi(S,I,eq),{ok:1,n:9,pb:[]});assert.equal(suivi(saison(MOIS,{c:{404:{n:2}}}),I,eq).pb.length,1);assert.equal(suivi(S,{[eq[0]]:['25','133','18']},eq).pb.length,1);
 // Le coureur parti et la course retirée du calendrier ne sont pas exportés.
 assert.deepEqual(listes(S,{j1:eq,j2:[]},{j1:I}),[[+eq[0],['404']],[+eq[1],['404']],[+eq[2],['404']]]);
 for(const v of['','x','-1','99'])refuse(()=>valeur(v,0,40),/entre 0 et 40/);assert.equal(valeur(' 7 ',0,40),7);
});
test('réglages d’une course et chevauchements',()=>{
 let F=reglerCourse({},'133','p','9');F=reglerCourse(F,'133','n','4');assert.deepEqual(F.c,{133:{p:9,n:4}});assert.deepEqual(reglerCourse(F,'133','p','').c,{133:{n:4}});refuse(()=>reglerCourse(F,'133','n','0'),/entre 1 et 30/);
 F=chevaucher({},'139','133',false);assert.deepEqual(saison(MOIS,F).C.get('133').h,[]);assert.deepEqual(saison(MOIS,chevaucher(F,'404','403',true)).C.get('403').h,['404']);
});
test('calendrier de la saison 15 : mêmes coûts que le tableau du propriétaire',()=>{
 const X=saison(saison15(),null);assert.deepEqual(X.M.map(m=>m.c.map(c=>c.p).join(' ')+' | '+m.r),['2 2 2 4 4 | 2','8 7 3 4 3 2 | 2','4 6 4 3 3 | 2','10 3 3 4 | 2','3 17 2 2 | 4','2 2 8 | 2','19 3 3 4 | 4','2 3 17 | 4','3 5 | 2','2 2 3 4 | 0']);
});
test('chevauchement réglé par un admin, sur une course ajoutée à la main ou absente de la saison 15',()=>{
 let C=ajouter(saison15(),[{id:'x-tour-de-pump',n:'Tour de Pump',k:'TB',nb:4},{id:'19',n:'GP de Romandie',k:'TA',nb:6}]),F=chevaucher({on:true},'x-tour-de-pump','19',true);
 const X=saison(C,F),eq=ids.slice(0,8),I={[eq[0]]:['19']};assert.deepEqual(X.C.get('19').h,['x-tour-de-pump']);assert.match(obstacle(X,I,eq,eq[0],'x-tour-de-pump'),/Tour de Pump.*GP de Romandie|GP de Romandie.*Tour de Pump/);
 assert.deepEqual(X.C.get('133').h,['139']);assert.equal(obstacle(saison(C,chevaucher(F,'19','x-tour-de-pump',false)),I,eq,eq[0],'x-tour-de-pump'),'');
});
test('une course sans mois ne compte plus, même dans les chevauchements',()=>{
 const C={c:{a:{n:'A',k:'CB',nb:1},b:{n:'B',k:'CB',nb:1}},m:[{i:'m1',l:['a'],r:2}]},S=saison(C,{h:['a|b']});assert.deepEqual(S.C.get('a').h,[]);
 assert.deepEqual(saison({...C,m:[{i:'m1',l:['a','b'],r:2}]},{h:['a|b']}).C.get('a').h,['b']);
});
test('programme : mêmes refus que course par course',()=>{const eq=ids.slice(0,6),I={[eq[0]]:['133','25'],[eq[1]]:['133'],[eq[2]]:['133'],[eq[3]]:['133'],[eq[4]]:['133']};
 for(const i of eq){const {p,non}=programme(S,I,eq,i);assert.deepEqual(p,parcours(S,I[i]||[]));for(const id of S.C.keys())if(!I[i]?.includes(id))assert.equal(non[id]||'',obstacle(S,I,eq,i,id))}});

test('start lists : par course et par équipe, sans les coureurs partis ni les courses vides',()=>{
 const S=saison(saison15(),{}),L=departs(S,{j01:['1','2'],j02:['3']},{j01:{1:['133','18'],2:['133'],9:['133'],ok:{1:true}},j02:{3:['18','x-inconnue']}});
 assert.deepEqual(L,{133:{j01:['1','2']},18:{j01:['1'],j02:['3']}});
});
