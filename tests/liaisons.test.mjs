import {test} from 'node:test';import assert from 'node:assert/strict';
import * as L from '../js/regles-liaisons.js';
import {reprendre,VIDE,rangees} from '../js/regles-calendrier.js';
import {COURSES} from '../js/courses.js';
test('une course reliée garde ses étapes, captures, mois et soirées',()=>{
 const C={v:3,on:true,d:'',c:{'x-renewi-tour':{n:'Renewi Tour',k:'TA',nb:5,e:{1:{i:'x-renewi-tour-1-a'}}},133:{n:'P',k:'TA',nb:8,e:{}}},x:{'x-pump':{n:'Pump'}},m:[{i:'m1',r:2,l:['133','x-renewi-tour']}],s:[{l:[{c:'x-renewi-tour',a:1,b:5}],d:'2027-01-06'}]},N=L.calendrier(C);
 assert.deepEqual(N.c,{133:C.c[133],334:C.c['x-renewi-tour']});assert.deepEqual(N.m[0],{i:'m1',r:2,l:['133','334']});assert.deepEqual(N.s,[{l:[{c:'334',a:1,b:5}],d:'2027-01-06'}]);
 assert.deepEqual(N.x,C.x);assert.deepEqual(L.calendrier(N),N);assert.equal(L.calendrier(undefined),undefined);assert.equal(L.calendrier(null),null);
});
test('fatigue : chevauchements, réglages et inscriptions suivent',()=>{
 const F=L.fatigue({on:true,h:['11|x-vuelta-al-tachira','x-memorial-ercole-baldini|x-vuelta-al-tachira','133|139'],c:{'x-vuelta-bantra':{p:4}}});
 assert.deepEqual(F,{on:true,h:['11|585','6|585','133|139'],c:{58:{p:4}}});assert.deepEqual(L.fatigue({on:false}),{on:false});
 assert.deepEqual(L.inscriptions({12:['133','x-renewi-tour'],ok:{12:true}}),{12:['133','334'],ok:{12:true}});assert.deepEqual(L.departs({'x-renewi-tour':{j01:['1']}}),{334:{j01:['1']}});
});
test('les 40 courses de la saison sont dans la base du jeu',()=>{
 const R=rangees(reprendre(VIDE)),ids=new Set(COURSES.map(c=>String(c[0])));assert.equal(R.length,40);assert.deepEqual(R.filter(c=>!ids.has(c.id)).map(c=>c.n),[]);
});
