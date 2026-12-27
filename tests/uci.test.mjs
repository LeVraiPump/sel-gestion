import test from 'node:test';import assert from 'node:assert/strict';
import * as u from '../js/regles-uci.js';import {lireMots} from '../js/regles-capture.js';import {COURSES} from '../js/courses.js';import {COUREURS} from '../js/donnees.js';import {PAYS} from '../js/pays.js';import {Refus} from '../js/regles.js';
const L=COUREURS.map(r=>String(r[0])),nom=i=>COUREURS.find(r=>String(r[0])===i)[1],E={t:{a:{n:'A',pcm:{id:1,nom:'FDJ - Suez',tag:'fdj'}},b:{n:'B',pcm:{id:2,nom:'NBC Network',tag:'nbc'}},c:{n:'C'}},r:Object.fromEntries(L.slice(0,60).map((i,k)=>[i,['abc'[k%3],2]])),g:{min:20,price:8000},m:{}};
const [A1,B1,C1,A2,B2,C2,A3]=L,l=(...x)=>x.map(i=>({i,n:nom(i),q:'',v:''}));
const course=(k,nb,jours)=>{let C=null;for(const [n,r,x] of jours)C=u.poser(C,{course:'x',n:'X',k,nb,etape:n,ti:'',x:!!x,r},E,n);return u.resumer(C)},calc=(...c)=>u.calculer({c:Object.fromEntries(c.map((x,i)=>[i,x]))}),prime=c=>Object.fromEntries(u.primes(c).map(p=>[p.t,p.m]));
test('barème : 12 places, 5 pour une étape, 3 pour les annexes, toujours décroissant',()=>{
 for(const b of Object.values(u.BAREME)){if(b.c){assert.equal(b.c.length,12);assert.equal(b.P.length,12)}else assert.deepEqual([b.g.length,b.e.length,b.a.length],[12,5,3]);for(const t of[b.c,b.g,b.e,b.a,b.c&&b.P,b.P.g,b.P.a].filter(Boolean))for(let i=1;i<t.length;i++)assert.ok(t[i]<t[i-1])}
 assert.deepEqual([u.pointsDe('TDF','g',2),u.pointsDe('MAJ','e',3),u.pointsDe('GT','e',5)],[110,55,0]);
});
test('points cumulés : étape + général + points + montagne',()=>{
 const {C,Q}=calc(course('GT',2,[[1,{e:l(A1,B1)}],[2,{e:l(B1,A1),g:l(A1,B1),p:l(A1),m:l(A1)}]]));
 assert.equal(C[A1].pts,32+16+150+96+96);assert.equal(Q.a.pts,390);assert.equal(Q.b.pts,16+32+120);
});
test('général, points et montagne ne comptent qu’à la dernière étape',()=>{
 const c=course('GT',3,[[1,{e:l(A1),g:l(A1),p:l(A1),m:l(A1)}]]);assert.equal(calc(c).C[A1].pts,32);assert.deepEqual(u.primes(c),[]);assert.equal(u.terminee(c),false);
});
test('victoires : ni les annexes, ni le chrono par équipes',()=>{
 const {C}=calc(course('TA',3,[[1,{e:l(A1,A2)}],[2,{e:l(A1,A2)},1],[3,{e:l(B1),g:l(A1),p:l(C1),m:l(C1)}]]),course('CB',1,[[1,{e:l(A1)}]]));
 assert.deepEqual([C[A1].v,C[A1].vh],[3,2]);assert.equal(C[C1].v,0);assert.equal(C[A1].pts,20+100+36);assert.equal(C[A2].pts,10);
});
test('primes d’un Tour : une seule par équipe, bonus sauf si c’est celle des étapes',()=>{
 // A : 1er du général et des points, 1 étape. B : 1 étape seulement.
 assert.deepEqual(prime(course('TDF',2,[[1,{e:l(A1)}],[2,{e:l(B1),g:l(A1,C1,A2),p:l(A1)}]])),{a:125000,b:25000,c:95000});
 // Deux coureurs de A gagnent 4 étapes : 3 comptées.
 assert.deepEqual(prime(course('GT',4,[[1,{e:l(A1)}],[2,{e:l(A2)}],[3,{e:l(A1)}],[4,{e:l(A1),g:l(B1,C1,C2,B2,A3)}]])),{a:63000,b:100000,c:80000});
 assert.deepEqual(prime(course('GT',4,[[1,{e:l(A1)}],[2,{e:l(A2)}],[3,{e:l(A1)}],[4,{e:l(A1),g:l(A1)}]])),{a:109000});
});
test('primes d’une classique : chaque coureur classé compte',()=>assert.equal(calc(course('MAJ',1,[[1,{e:l(A1,A2,B1)}]])).Q.a.prime,135000));
test('classement par équipes : ex æquo, multiplicateur, équipes sans point',()=>{
 const R=u.classerEquipes(E,calc(course('CA',1,[[1,{e:l(A1,B1)}]])).Q);assert.deepEqual(R.map(x=>[x.t,x.rang,x.k,x.gain]),[['a',1,1,40000],['b',2,1.1,35200],['c',3,1.2,0]]);
 assert.deepEqual(u.classerEquipes(E,{}).map(x=>x.rang),[1,1,1]);assert.equal(u.coefficient(8),1.7);assert.equal(u.coefficient(16),2.5);
});
test('champions : hors classements généraux, départage aux points, Europe pour un Européen',()=>{
 const de=(e,n)=>Object.entries(PAYS).filter(([,p])=>p[0]===e).flatMap(([,p])=>p[1].map(String))[n],hors=de(0,0),eu=de(1,0),W=k=>course(k,1,[[1,{e:l(hors)}]]),w=course('CB',1,[[1,{e:l(eu)}]]);
 const r=u.champions(calc(W('CB'),W('CA'),w).C);assert.equal(r.europe.i,eu);assert.deepEqual(r.pays.map(x=>x.i),[hors,eu]);
 const fr=PAYS.fr[1].map(String),x=u.champions(calc(course('CB',1,[[1,{e:l(fr[0])}]]),course('CA',1,[[1,{e:l(fr[1])}]])).C).pays[0];assert.equal(x.i,fr[1]);assert.equal(x.points,true);
 assert.deepEqual(u.champions(calc(course('CB',1,[[1,{e:l(fr[0])}]]),course('CB',1,[[1,{e:l(fr[1])}]])).C).pays[0].ex.length,1);
});
test('tous les coureurs ont un pays, tous les noms se retrouvent',()=>{
 assert.deepEqual(L.filter(i=>!u.paysDe(i)),[]);for(const r of COUREURS)assert.equal(u.trouver(r[1].split(' ').reverse().join(' ')),String(r[0]));assert.equal(u.trouver('João Almeida'),u.trouver('Almeida Joao'));assert.equal(u.trouver('Jean Inconnu'),null);
 assert.equal(new Set(COURSES.map(c=>c[0])).size,COURSES.length);
});
test('noms abîmés d’une capture',()=>{
 for(const [s,n] of[['Lôpez Harold Martin','López Harold Martín'],['HE © Powiess Neiison','Powless Neilson'],['kujins Toms','Skujins Toms']])assert.equal(nom(u.deviner(s).i),COUREURS.find(r=>u.trouver(r[1])===u.trouver(n))[1]);
 assert.equal(u.deviner('ME. xx').i,null);
});
const feuille=(n,titre,lignes)=>`<Worksheet ss:Name="${n}"><Table>${[[titre],['Rank','Name','Team','Time','x','Player'],...lignes].map(r=>`<Row ss:AutoFitHeight = "1">${r.map(c=>`<Cell><Data ss:Type = "String"><![CDATA[${c}]]></Data></Cell>`).join('')}</Row>`).join('')}</Table></Worksheet>`;
const inv=i=>nom(i).split(' ').reverse().join(' '),export_=(n,m)=>`<?xml version="1.0"?><Workbook>${feuille('Stage results',`La Vuelta: Stage results after stage ${n}/${m}: Granada > Granada`,[A1,B1,C1].map((i,k)=>[k+1,inv(i),k?'NBC Network':'FDJ- Suez',k?'s.t.':"2h04'10",'max']))}${feuille('Points','x: y',[[1,inv(A1),'FDJ- Suez','25','353','max']])}</Workbook>`;
test('export du jeu : course, étape, équipes du jour',()=>{
 const x=u.lireExport(export_(21,21),'La_Vuelta_Stage21.xls'),b=u.brouillon(x,null);assert.deepEqual([b.course,b.k,b.nb,b.etape,b.ti],['18','GT',21,21,'Granada > Granada']);assert.deepEqual(b.r.e.map(x=>x.i),[A1,B1,C1]);assert.equal(b.r.p[0].v,'353');
 assert.equal(u.equipesDe(b,E)[C1],'b');const v=u.verifier(b,E,null);assert.deepEqual(v.err,[]);assert.ok(v.info.some(t=>/Il manque le classement : Général/.test(t)));
 assert.throws(()=>u.lireExport('PK','a.xls'),Refus);
});
test('contrôles : inconnu, doublon, étape hors course',()=>{
 const b=r=>({course:'18',n:'La Vuelta',k:'GT',nb:21,etape:3,ti:'',x:false,r}),err=(...a)=>u.verifier(b(...a),E,null).err.join();
 assert.match(err({e:[{i:null,n:'Zz',q:'',v:''}]}),/place 1/);assert.match(err({e:l(A1,A1)}),/deux fois/);assert.match(err({}),/Aucun/);assert.match(u.verifier({...b({e:l(A1)}),etape:22},E,null).err.join(),/1 à 21/);
});
test('une capture complète une étape sans effacer le reste ; retirer une étape',()=>{
 const b={course:'18',n:'V',k:'GT',nb:1,etape:1,ti:'',x:false,r:{e:l(A1)}};let C=u.poser(null,b,E,1);C=u.poser(C,{...b,capture:true,r:{g:l(B1)}},E,2);assert.deepEqual(Object.keys(C.e[1].r).sort(),['e','g']);assert.equal(u.oter(C,1),null);assert.throws(()=>u.oter(C,2),Refus);
});
test('capture : place des lignes, onglet actif, classements refusés',()=>{
 const m=(t,x,y,w=60)=>({t,x0:x,y0:y-8,x1:x+w,y1:y+8}),G={x:143,q:433,y:189,u:1,bord:721,droite:818},haut=[m('Tour',66,52,40),m('de',110,52,20),m('Slovaquie',135,52),m('Étape',578,59),m('Général',731,59),m('Étape',72,99),m('2',112,99,8),m(':',124,99,4),m('Nitra',130,99),m('Points',257,139),m('Montagne',403,139),m('Équipe',735,139),m('NOM',143,189,35),m('ÉQUIPE',433,189,52)],T=[m('1er',60,220,22),m('Skujins',194,220),m('Toms',260,220,30),m('NBC',453,220),m('3e',67,280,15),m('Aerts',194,280),m('Toon',240,280,30)];
 const lu=(actifs)=>lireMots(haut,T,G,x=>actifs.includes(x.t+x.y0),'c.png'),r=lu([]);assert.deepEqual([r.nom,r.etape,r.type],['Tour de Slovaquie',2,'e']);assert.deepEqual(r.r.e.map(x=>x.n),['Skujins Toms','','Aerts Toon']);
 assert.equal(lu(['Général51','Points131']).type,'p');assert.throws(()=>lu(['Points131']),/étape seule/);assert.throws(()=>lu(['Équipe131']),/ne rapporte pas/);
});
test('classement du cycle : S15 + saison en cours, équipes parties sans rang',()=>{
 const S=u.TERMINEES[15];assert.equal(S.length,16);assert.equal(new Set(S.map(x=>x[0]).filter(Boolean)).size,14);
 const F={...E,t:Object.fromEntries(S.filter(x=>x[0]).map(x=>[x[0],{n:x[1]}]))},R=u.classerCycle(F,{});
 assert.deepEqual(R.map(x=>x.pts),S.map(x=>x[2]));assert.deepEqual(R.slice(-3).map(x=>x.rang),[14,0,0]);
 // Montants « primes × coef. » du classement final de la S15.
 assert.deepEqual(R.map(x=>x.s[15].gain),[1170600,913880,1055760,1171820,991480,1101450,1044960,1102960,1008360,1170020,989600,963060,1012440,790280,334560,274750]);
 const Q={j02:{pts:1300,v:2,prime:0,c:{},p:[]}},N=u.classerCycle({...F,t:{...F.t,neuf:{n:'Neuf'}}},Q);assert.deepEqual([N[0].t,N[0].pts,N[0].v],['j02',3697,15]);assert.deepEqual([N[14].t,N[14].pts,N[14].rang],['neuf',0,15]);
});
