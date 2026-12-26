import {test} from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {script,regler,reglage,manques,affectations,enCours} from '../js/regles-pcm.js';
import {vuePublique,Refus} from '../js/regles.js';
import {COUREURS} from '../js/donnees.js';
const ids=COUREURS.map(r=>String(r[0])),H=36e5,T0=1e12,refuse=(f,m)=>assert.throws(f,e=>e instanceof Refus&&m.test(e.message));
const etat=()=>({r:{[ids[0]]:['j06',2],[ids[1]]:['j09',3]},t:{j06:{n:'Nene',b:1},j09:{n:'Pump',b:1}},g:{min:20,price:8000},m:{}});
const X={l:{[ids[2]]:{t:'j09',m:1,at:T0-25*H},[ids[3]]:{t:'j09',m:1,at:T0-H},[ids[4]]:{t:'j06',m:1,at:T0-25*H,s:3}}};
test('réglages : départ, saisie, valeurs refusées, jamais publics',()=>{
 const E=etat();assert.deepEqual(reglage(E,'j09'),{id:6,nom:'FDJ - Suez',tag:'fdj'});const N=regler(E,'j09','tag',' ABC ');
 assert.deepEqual(N.t.j09.pcm,{id:6,nom:'FDJ - Suez',tag:'abc'});assert.equal(E.t.j09.pcm,undefined);assert.deepEqual(vuePublique(N),vuePublique(E));
 for(const [k,v] of[['id','x'],['id','0'],['id','119'],['tag','a'],['tag','abcd'],['tag',"a'b"]])refuse(()=>regler(E,'j09',k,v),/ID|maillot/);
});
test('export bloqué : champ vide, ID en double',()=>{
 const E=etat();assert.deepEqual(manques(E),[]);refuse(()=>script(regler(E,'j09','id',12),null,T0),/même ID/);refuse(()=>script(regler(E,'j09','nom',''),null,T0),/il manque le nom/);
 E.t.jnew={n:'Nouveau'};refuse(()=>script(E,null,T0),/Nouveau : il manque l’ID, le nom, le maillot/);
});
test('coureurs gagnés comptés, enchères en cours non',()=>{assert.deepEqual(affectations(etat(),X,T0),{[ids[0]]:'j06',[ids[1]]:'j09',[ids[2]]:'j09',[ids[4]]:'j06'});assert.equal(enCours(X,T0),1);assert.match(script(etat(),X,T0),/ATTENTION : 1 enchère en cours/)});
let sqlite;try{sqlite=createRequire(import.meta.url)('node:sqlite')}catch{}
test('script exécuté dans SQLite',{skip:!sqlite},()=>{
 const d=new sqlite.DatabaseSync(':memory:');d.exec('CREATE TABLE DYN_team(IDteam INT,gene_sz_shortname,gene_sz_name,jersey_sz_abbreviation);CREATE TABLE DYN_cyclist(IDcyclist INT,fkIDteam INT);');
 d.exec("INSERT INTO DYN_team VALUES(12,'Court','Caisse d''Épargne','old'),(6,'Vieux','Vieux','old'),(119,'-','-',''),(7,'Autre','Autre','aut')");
 for(const i of ids)d.prepare('INSERT INTO DYN_cyclist VALUES(?,7)').run(+i);d.prepare('INSERT INTO DYN_cyclist VALUES(1,7)').run();
 const s=script(etat(),X,T0),lire=()=>d.prepare('SELECT * FROM DYN_team ORDER BY IDteam').all().map(r=>Object.values(r).join('|'));
 for(let k=0;k<2;k++){d.exec(s);assert.deepEqual(lire(),['6|FDJ - Suez|FDJ - Suez|fdj','7|Autre|Autre|aut',"12|Court|Caisse d'Épargne|gce",'119|-|-|'])}
 const v=d.prepare(s.slice(s.indexOf('WITH attendu'))).all();assert.deepEqual(v.map(r=>[r.IDteam,r.coureurs,r.resultat]),[[6,2,'OK'],[12,2,'OK'],[119,586,'OK']]);
 assert.equal(d.prepare('SELECT fkIDteam f FROM DYN_cyclist WHERE IDcyclist=1').get().f,7);
});
// Petite base .cdb fabriquée ici : mêmes blocs que celle du jeu, avec une table étrangère à l'export.
const u32=(...x)=>Buffer.from(new Uint32Array(x).buffer),rembourrer=b=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);
const bloc=(t,nom,...c)=>{const n=nom?[u32(1,nom.length+1),rembourrer(Buffer.from(nom+'\0'))]:[u32(0)],k=Buffer.concat([...n,u32(0xBBBBBBBB),...c,u32(0xCCCCCCCC)]);return Buffer.concat([u32(0xAAAAAAAA,k.length+16,t,0),k])};
const col=(nom,L)=>{const T=typeof L[0]==='string'&&L.map(s=>Buffer.from(s+'\0')),b=T&&Buffer.concat(T);return bloc(0x20,nom,bloc(0x24,'',u32(0)),bloc(0x21,nom,u32(T?2:0)),bloc(0x22,'',T?u32(...T.map(t=>t.length)):u32(...L)),...(T?[bloc(0x23,'',u32(b.length),rembourrer(b))]:[]))};
const table=(nom,C)=>bloc(0x10,nom,bloc(0x15,'',u32(1)),bloc(0x11,'',u32(Object.values(C)[0].length)),bloc(0x12,'',u32(0xDDDDDDDD,Object.keys(C).length),...Object.entries(C).map(([n,L])=>col(n,L)),u32(0xEEEEEEEE)));
test('.cdb : effectifs, noms et maillots mis à jour, le reste intact',async()=>{
 const cdb=await import('../js/cdb.js'),{plan,majCdb}=await import('../js/regles-pcm.js');
 const base=equipes=>new Uint8Array(bloc(0,'cyanide database',bloc(2,'',u32(275)),bloc(1,'',u32(0xDDDDDDDD,3),table('AVANT',{x:['é','']}),
  table('DYN_team',{IDteam:[6,7,12,119],gene_sz_shortname:['Vieux','Autre','Court','-'],gene_sz_name:['Vieux','Autre','Caisse d\'Épargne','-'],jersey_sz_abbreviation:['old','aut','','']}),
  table('DYN_cyclist',{IDcyclist:[1,...ids.map(Number)],fkIDteam:[7,...ids.map(()=>7)],gene_sz_lastname:['a',...ids.map(i=>'n'+i)]}))));
 const d=base(),f=await cdb.fermer(d),copie=f.slice(),{sortie,bouges}=await majCdb(cdb,f,plan(etat(),X,T0)),v=await cdb.ouvrir(sortie);
 assert.deepEqual(f,copie);assert.equal(bouges,590);
 assert.deepEqual(cdb.lire(v,'DYN_team','gene_sz_name'),['FDJ - Suez','Autre','Caisse d\'Épargne','-']);assert.deepEqual(cdb.lire(v,'DYN_team','gene_sz_shortname'),['FDJ - Suez','Autre','Court','-']);assert.deepEqual(cdb.lire(v,'DYN_team','jersey_sz_abbreviation'),['fdj','aut','gce','']);
 const e=cdb.lire(v,'DYN_cyclist','fkIDteam');assert.deepEqual(e.slice(0,7),[7,12,6,6,119,12,119]);assert.deepEqual(cdb.lire(v,'AVANT','x'),['é','']);
 // Remettre les anciennes valeurs redonne le fichier d'origine à l'octet près.
 let r=v;for(const [t,c] of[['DYN_team','gene_sz_shortname'],['DYN_team','gene_sz_name'],['DYN_team','jersey_sz_abbreviation'],['DYN_cyclist','fkIDteam']])r=cdb.ecrire(r,t,c,cdb.lire(d,t,c));assert.deepEqual(r,d);
 await assert.rejects(majCdb(cdb,f.slice(0,-3),plan(etat(),X,T0)),/pas une base/);
 const E=regler(etat(),'j09','id',55);await assert.rejects(majCdb(cdb,f,plan(E,X,T0)),/ID 55/);
});
