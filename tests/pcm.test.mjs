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
// Colonnes d'autres types : [type, contenu de 0x22, contenu de 0x23].
const brute=(nom,t,a,b)=>bloc(0x20,nom,bloc(0x24,'',u32(0)),bloc(0x21,nom,u32(t)),bloc(0x22,'',a),...(b?[bloc(0x23,'',b)]:[]));
const grande=(nom,n,...C)=>bloc(0x10,nom,bloc(0x15,'',u32(1)),bloc(0x11,'',u32(n)),bloc(0x12,'',u32(0xDDDDDDDD,C.length),...C,u32(0xEEEEEEEE)));
const bits=L=>{const o=Buffer.alloc(4*Math.ceil(L.length/32));L.forEach((x,i)=>{if(x)o[i>>3]|=1<<(i&7)});return o};
const listes=L=>[u32(...L.map(l=>l.length)),u32(4*L.flat().length,...L.flat())];
// 40 équipes : La Pulga est la 13, T-Mobile la 11. sans = les équipes déjà absentes.
const monde=(sans=[],noms={})=>{
 const I=[...Array(39).keys()].map(i=>i+1).concat(119).filter(i=>!sans.includes(i)),nom=i=>noms[i]||({11:'T-Mobile Team',13:'La Pulga Ciclismo',119:'-'}[i]||'Équipe '+i),k=I.filter(i=>i!==119);
 return new Uint8Array(bloc(0,'cyanide database',bloc(1,'',u32(0xDDDDDDDD,6),
  grande('DYN_team',I.length,col('IDteam',I),col('gene_sz_shortname',I.map(nom)),col('gene_sz_name',I.map(nom)),col('jersey_sz_abbreviation',I.map(()=>'abc')),brute('f',1,Buffer.from(new Float32Array(I.map(i=>i/2)).buffer)),brute('b',3,bits(I.map(i=>i%3===0))),brute('o',4,rembourrer(Buffer.from(I))),brute('c',5,rembourrer(Buffer.from(new Int16Array(I.map(i=>-300-i)).buffer))),brute('l',11,...listes(I.map(i=>Array(i%3).fill(i)))),brute('vide',11,u32(...I.map(()=>0)))),
  table('DYN_cyclist',{IDcyclist:[1,2,...ids.map(Number)],fkIDteam:[7,sans.length?119:13,...ids.map(()=>7)]}),
  table('DYN_coach',{IDcoach:[1,2],fkIDteam:[sans.length?119:11,7]}),
  table('DYN_brand_contract',{IDbrand_contract:k,fkIDteam:k}),table('DYN_team_sponsor',{IDteam_sponsor:k,fkIDteam:k}),
  grande('STA_race',2,col('IDrace',[1,2]),brute('gene_ilist_fkIDteam',11,...listes([k,[1,11,13].filter(i=>!sans.includes(i))]))))));
};
test('.cdb : La Pulga et T-Mobile supprimées sans référence cassée',async()=>{
 const cdb=await import('../js/cdb.js'),{plan,majCdb,perdues,supprimer}=await import('../js/regles-pcm.js'),P=plan(etat(),X,T0);
 // Comparée à la même base construite sans ces équipes : tous les types de colonnes, à l'octet près.
 assert.deepEqual(supprimer(cdb,monde(),[11,13]),monde([11,13]));
 const a=await majCdb(cdb,await cdb.fermer(monde()),P),b=await majCdb(cdb,await cdb.fermer(monde([11,13])),P),va=await cdb.ouvrir(a.sortie);
 assert.deepEqual(a.retirees,['T-Mobile Team','La Pulga Ciclismo']);assert.deepEqual(b.retirees,[]);assert.deepEqual(va,await cdb.ouvrir(b.sortie));assert.deepEqual(perdues(cdb,va),[]);
 // Une équipe reprise par un manager reste, même avec l'ancien ID.
 const c=await majCdb(cdb,await cdb.fermer(monde()),plan(regler(etat(),'j09','id',13),X,T0));assert.deepEqual(c.retirees,['T-Mobile Team']);assert.ok(cdb.lire(await cdb.ouvrir(c.sortie),'DYN_team','IDteam').includes(13));
 // Un autre jeu de noms : l'ID seul ne suffit pas à supprimer.
 assert.deepEqual((await majCdb(cdb,await cdb.fermer(monde([],{11:'Nouvelle',13:'Autre'})),P)).retirees,[]);
 // Référence dans une table imprévue : refus, rien n'est donné.
 const d=new Uint8Array(bloc(0,'x',bloc(1,'',u32(0xDDDDDDDD,2),table('DYN_team',{IDteam:[11,119]}),table('GAM_user',{fkIDteam_duplicate:[11]}))));refuse(()=>supprimer(cdb,d,[11]),/GAM_user/);
});
test('.cdb : listes de départ du fichier fatigue',async()=>{
 const cdb=await import('../js/cdb.js'),{plan,majCdb,coursesAbsentes,LISTES}=await import('../js/regles-pcm.js'),P=plan(etat(),X,T0),I=[[+ids[0],['302','x-autre','25']],[+ids[1],['18']],[+ids[2],['999']]];
 // Table pleine ou vide au départ : le résultat est le même, et une table vide n'a pas de bloc 23.
 const base=(A,B,L)=>new Uint8Array(bloc(0,'cyanide database',bloc(1,'',u32(0xDDDDDDDD,4),table('DYN_team',{IDteam:[6,12,119],gene_sz_shortname:['a','b','-'],gene_sz_name:['a','b','-'],jersey_sz_abbreviation:['a','b','c']}),table('DYN_cyclist',{IDcyclist:ids.map(Number),fkIDteam:ids.map(()=>119)}),table('STA_race',{IDrace:[302,25,18],gene_sz_race_name:['Marseillaise','Double','Double']}),
  grande(LISTES,A.length,col('IDroster_listraces',A),col('fkIDcyclist',B),brute('gene_ilist_races',11,...(L.length?listes(L):[u32()]))))));
 const plein=base([1,2,3],[7,8,9],[[1],[2,3],[4]]),vide=base([],[],[]);
 const r=await majCdb(cdb,await cdb.fermer(plein),P,I),v=await majCdb(cdb,await cdb.fermer(vide),P,I),d=await cdb.ouvrir(r.sortie);
 assert.deepEqual(d,await cdb.ouvrir(v.sortie));assert.equal(r.inscrits,2);assert.deepEqual(r.absentes,['x-autre','999']);
 assert.deepEqual(['IDroster_listraces','fkIDcyclist','gene_ilist_races'].map(c=>cdb.lire(d,LISTES,c)),[[1,2],[+ids[0],+ids[1]],[[302,25],[18]]]);
 // Course ajoutée à la main : reconnue à son nom, sauf si deux courses le portent.
 const h=await majCdb(cdb,await cdb.fermer(vide),P,[[+ids[0],['x-m','x-d','18']]],{'x-m':'marseillaise','x-d':'Double'});assert.deepEqual(h.absentes,['x-d']);assert.deepEqual(cdb.lire(await cdb.ouvrir(h.sortie),LISTES,'gene_ilist_races'),[[302,18]]);
 // Rappel avant l'export : seulement les courses introuvables.
 assert.deepEqual(await coursesAbsentes(cdb,await cdb.fermer(vide),{302:'Autre nom',999:'Z','x-m':'La Marseillaise','x-n':'marseillaise','x-d':'Double'}),['999','x-m','x-d']);
 // Fichier fatigue jamais ouvert : la table ne change pas.
 const s=await majCdb(cdb,await cdb.fermer(plein),P);assert.equal(s.inscrits,undefined);assert.deepEqual(cdb.lire(await cdb.ouvrir(s.sortie),LISTES,'gene_ilist_races'),[[1],[2,3],[4]]);
 assert.match(script(etat(),X,T0,I),/VALUES \(1, \d+, '\(302,25\)'\);/);assert.doesNotMatch(script(etat(),X,T0),/roster/);
});
