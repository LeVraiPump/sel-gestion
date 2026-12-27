// Fichier fatigue dans un navigateur, sur les émulateurs Firebase : ouverture par un admin, inscriptions d'un manager, limites, fermeture et export. CAPTURES = dossier des images.
// CDB=<base du jeu> vérifie aussi l'export des listes de départ dans une vraie base.
import {surveiller,contraste} from './contraste.mjs';
import {fichesPartout} from './fiches.mjs';
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
import {COUREURS} from '../js/donnees.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(import.meta.dirname,'..'),SORTIE=process.env.CAPTURES||fs.mkdtempSync('/tmp/sel-'),PORT=5059,U=`http://127.0.0.1:${PORT}/`,P='demo-sel';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'};
http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(p)]||'text/plain'});r.end(p.endsWith('js/config.js')?`export const config={apiKey:'x',projectId:'${P}',authDomain:'x',appId:'1'};export const emulateurs={firestore:8085,auth:9099}`:fs.readFileSync(p))}).listen(PORT);
const own={headers:{Authorization:'Bearer owner','content-type':'application/json'}},FS=`http://127.0.0.1:8085/v1/projects/${P}/databases/(default)/documents/`,AU=`http://127.0.0.1:9099/`;
await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${P}/databases/(default)/documents`,{method:'DELETE'});await fetch(AU+`emulator/v1/projects/${P}/accounts`,{method:'DELETE',...own});
await fetch(FS+'admins/chef@x.fr',{method:'PATCH',...own,body:JSON.stringify({fields:{role:{stringValue:'owner'}}})});
import {saison15} from './saison15.mjs';
import * as cdb from '../js/cdb.js';
const S=COUREURS.slice(0,60),nom=r=>r[1],depart={r:Object.fromEntries(S.map((r,k)=>[r[0],['j0'+(k%3+1),2]])),t:{j01:{n:'Pump',b:900000},j02:{n:'Max',b:900000},j03:{n:'Leo',b:900000}},g:{min:20,price:8000}};
const b=await chromium.launch();let bad=0;const ok=(l,c,d='')=>{console.log(c?'ok  ':'RATÉ',l,c?'':d);if(!c)bad++};
const page=async(o={})=>{const c=await b.newContext({viewport:{width:1280,height:900},...o});await c.route(/fonts\.g/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.log('ERREUR PAGE',e.message);bad++});return surveiller(p,ok)};
const attend=async(l,f,re)=>{let t;for(let k=0;k<60;k++){try{t=await f()}catch(e){t=e.message}if(re.test(t))break;await new Promise(r=>setTimeout(r,100))}ok(l,re.test(t),t)};
const txt=(p,s)=>p.locator(s).innerText({timeout:1000}).then(t=>t.replace(/\s/g,' '));
try{
const chef=await page();await chef.goto(U+'#suivi');await chef.fill('#a-mail','chef@x.fr');await chef.fill('#a-mdp','motdepasse1');await chef.click('#a-creer');await chef.waitForSelector('#a-verifier:visible');
await fetch((await(await fetch(AU+`emulator/v1/projects/${P}/oobCodes`,own)).json()).oobCodes.at(-1).oobLink);await chef.click('#a-verifie');await chef.waitForSelector('#depart:visible');await chef.setInputFiles('#fichier',{name:'d.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(depart))});await chef.waitForSelector('#bord:visible');

const compte=async(m,o)=>{const p=await page(o);await p.goto(U+'#suivi');await p.fill('#a-mail',m);await p.fill('#a-mdp','motdepasse1');await p.click('#a-creer');await p.waitForSelector('#a-verifier:visible');await fetch((await(await fetch(AU+`emulator/v1/projects/${P}/oobCodes`,own)).json()).oobCodes.at(-1).oobLink);await p.click('#a-verifie');await p.waitForSelector('#a-refuse:visible');return p};
const m=await compte('pump@x.fr'),tel=await compte('max@x.fr',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}),v=await page();await v.goto(U+'#fatigue');
await attend('visiteur : pas encore ouvert',()=>txt(v,'#x-etat'),/n’est pas encore ouvert/);ok('onglet caché avant l’ouverture',!await v.isVisible('#n7')&&!await m.isVisible('#n7'));
await chef.click('#n7');await attend('sans calendrier',()=>txt(chef,'#x-etat'),/calendrier de la saison n’est pas encore prêt/);await chef.click('#x-admin>summary');ok('ouverture bloquée sans calendrier',await chef.isDisabled('#x-ouvrir'));
const val=x=>x===null?{nullValue:null}:Array.isArray(x)?{arrayValue:{values:x.map(val)}}:typeof x==='object'?{mapValue:{fields:champs(x)}}:typeof x==='number'?{integerValue:String(x)}:typeof x==='boolean'?{booleanValue:x}:{stringValue:x},champs=o=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,val(x)]));
const poser=(p,o)=>fetch(FS+p,{method:'PATCH',...own,body:JSON.stringify({fields:champs(o)})});
await poser('public/calendrier',{...saison15(),v:1,on:true});await poser('comptes/pump@x.fr',{n:'P',at:1,titulaire:true,t:'j01'});await poser('comptes/max@x.fr',{n:'M',at:1,titulaire:true,t:'j02'});
await attend('avancement des équipes',()=>txt(chef,'#x-equipes'),/Leo 0 \/ 40 courses.*Max.*Pump/);await chef.click('#x-ouvrir');await attend('ouvert',()=>txt(chef,'#x-etat'),/Ouvert aux managers/);
await attend('visiteur : connexion demandée',()=>txt(v,'#x-etat'),/Connecte-toi/);ok('visiteur : rien d’autre',!await v.isVisible('#x-corps')&&!await v.isVisible('#x-admin'));
// Manager sur PC, tableau
const r=S[0][0],r2=S[3][0],case_=(i,c)=>`#x-tb [data-i="${i}"][data-c="${c}"]`;
await m.click('#n7');await attend('manager : ouvert',()=>txt(m,'#x-etat'),/s’enregistre tout seul/);ok('manager : pas de panneau, 20 coureurs',!await m.isVisible('#x-admin')&&await m.locator('#x-tn tr').count()===20);
for(const c of['133','135','25'])await m.click(case_(r,c));await attend('3 inscriptions',()=>m.locator('#x-tb [aria-pressed=true]').count().then(String),/^3$/);
await attend('fatigue au départ de la Vuelta',()=>txt(m,case_(r,'18')),/^28$/);ok('case rouge au-dessus du plafond, Vuelta à 19',await m.evaluate(([r])=>{const L=[...document.querySelectorAll(`#x-tb [data-i="${r}"]`)];return L.some(b=>b.classList.contains('rouge'))&&L.filter(b=>b.textContent!=='P').every(b=>b.classList.contains('rouge')===(+b.textContent>(b.dataset.c==='18'?19:22)))},[r]));
{const n=await txt(m,'#x-tn');ok('meilleures notes sans baroudeur ni descente',/[A-Z]{2,3} \d\d · [A-Z]{2,3} \d\d/.test(n)&&!/BAR|DES/.test(n),n)}
await m.hover(`#x-tn [data-fiche="${r}"]`);ok('fiche au survol',/Moyenne.*MON.*PLA.*BAR.*DES/.test((await txt(m,'#fiche-c')).replace(/^.*?(?=\d+ Moyenne|Moyenne)/,'')),await txt(m,'#fiche-c'));await m.screenshot({path:SORTIE+'/fiche.png'});await m.mouse.move(5,5);ok('fiche fermée',!await m.isVisible('#fiche-c'));
await m.evaluate(()=>document.getElementById('x-bs').scrollLeft=0);await m.waitForTimeout(200);await m.click('#x-hd [data-f="133"]');await attend('fiche de la course',()=>txt(m,'#k-fiche'),/Paris.*Nice.*8.*Parcours à venir/);await m.screenshot({path:SORTIE+'/course.png'});await m.click('#k-fiche [data-fermer]');
ok('catégorie sous le nom',/Nice\s+Tour A\s+\+8/.test(await txt(m,'#x-hd [data-f="133"]')));await m.click('#x-mois button:nth-child(5)');await attend('aller à un mois',()=>m.evaluate(()=>String(document.getElementById('x-bs').scrollLeft>1000)),/true/);await m.waitForTimeout(400);await m.screenshot({path:SORTIE+'/mois5.png'});await m.emulateMedia({colorScheme:'dark'});await m.screenshot({path:SORTIE+'/sombre.png'});await m.emulateMedia({colorScheme:'light'});await m.evaluate(()=>document.getElementById('x-bs').scrollLeft=0);
await m.click(case_(r,'18'));await attend('Vuelta refusée et expliquée',()=>txt(m,'#toast'),/28 points de fatigue au départ de La Vuelta, 19 au maximum/);
await m.click(case_(r,'139'));await attend('chevauchement refusé',()=>txt(m,'#toast'),/Paris - Nice.*se chevauchent|se chevauchent/);
await m.click(case_(r,'135'));await attend('retrait',()=>txt(m,case_(r,'18')),/^15$/);await m.click(case_(r,'18'));await attend('Vuelta acceptée',()=>txt(m,case_(r,'18')),/^P$/);
await m.reload();await attend('gardé après rechargement',()=>m.locator('#x-tb [aria-pressed=true]').count().then(String),/^3$/);await m.screenshot({path:SORTIE+'/tableau.png'});
// Manager sur téléphone, par course : l'équipe des autres reste invisible
await tel.click('#n7');await attend('par course sur téléphone',()=>txt(tel,'#x-liste'),/Mois 1.*La Marseillaise.*0 \/ 5/);ok('inscriptions des autres invisibles',!(await txt(tel,'#x-liste')).includes(nom(S[0])));
await tel.click('[data-o="404"]');await tel.tap('#x-liste .inf >> nth=1');ok('fiche au toucher',await tel.isVisible('#fiche-c'));await tel.screenshot({path:SORTIE+'/fiche-tel.png'});await tel.tap('#x-etat');ok('fiche refermée',!await tel.isVisible('#fiche-c'));await tel.tap('#x-liste [data-f="404"]');ok('course sur téléphone',await tel.isVisible('#k-fiche'));await tel.tap('#k-fiche [data-fermer]');await tel.tap('#x-vues [data-v=tableau]');await tel.screenshot({path:SORTIE+'/tableau-tel.png'});await tel.tap('#x-vues [data-v=course]');for(const k of[1,4,7])await tel.click(`#x-liste [data-c="404"][data-i="${S[k][0]}"]`);await attend('course complète',()=>txt(tel,'[data-o="404"]'),/3 \/ 3/);await attend('4e coureur refusé d’avance',()=>txt(tel,`#x-liste [data-i="${S[10][0]}"]`),/3 places sont déjà prises/);await attend('compteur',()=>txt(tel,'#x-ok'),/1 \/ 40/);
ok('pas de débordement sur téléphone',await tel.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await tel.screenshot({path:SORTIE+'/telephone.png'});
// Admin : voit et corrige, règle une course
await attend('admin : avancement en direct',()=>txt(chef,'#x-equipes'),/Max 1 \/ 40/);await chef.click('[data-e=j01]');await attend('admin : équipe de Pump',()=>chef.locator('#x-tb [aria-pressed=true]').count().then(String),/^3$/);
await chef.click('#x-reglages>summary');await chef.fill('#x-courses [data-c="18"][data-q=x]','10');await chef.keyboard.press('Tab');await attend('plafond abaissé : problème signalé',()=>txt(chef,'#x-pb'),/15 points de fatigue au départ de La Vuelta, 10 au maximum/);await chef.screenshot({path:SORTIE+'/admin.png',fullPage:true});
await chef.fill('#x-courses [data-c="18"][data-q=x]','');await chef.keyboard.press('Tab');await attend('valeur habituelle',()=>chef.inputValue('#x-courses [data-c="18"][data-q=x]'),/^19$/);await chef.fill('#x-courses [data-c="18"][data-q=n]','x');await chef.keyboard.press('Tab');await attend('réglage refusé',()=>txt(chef,'#toast'),/entre 1 et 30/);
await chef.click('#x-courses [data-a="133"][data-b="139"]');await attend('chevauchement retiré',()=>chef.locator('#x-courses [data-a="133"][data-b="139"]').count().then(String),/^0$/);
await chef.click('#x-fermer');await attend('fermé pour le manager',()=>txt(m,'#x-etat'),/Fermé/);ok('cases bloquées',await m.isDisabled(case_(r,'302')));await chef.click(case_(r,'302'));await attend('admin corrige, vu en direct',()=>txt(m,case_(r,'302')),/^P$/);
if(process.env.CDB){
 await chef.goto(U+'#suivi');await chef.waitForSelector('#p-equipes li');await chef.waitForTimeout(500);
 // Rappel : une course du calendrier manque dans la base. Annuler ne télécharge rien.
 const saison=saison15();await poser('public/calendrier',{...saison,v:2,on:true,c:{...saison.c,'x-pump':{n:'Tour de Pump',k:'CB',nb:1,e:{}}},m:saison.m.map((x,k)=>k?x:{...x,l:[...x.l,'x-pump']})});await attend('course ajoutée',()=>chef.locator('#x-courses [data-c="x-pump"]').count().then(String),/^3$/);
 let recus=0;chef.on('download',()=>recus++);await chef.setInputFiles('#p-fichier',process.env.CDB);await chef.waitForSelector('#p-rappel[open]');ok('rappel des courses absentes',(await txt(chef,'#p-r-titre')).startsWith('1 course')&&await txt(chef,'#p-r-liste')==='Tour de Pump',await txt(chef,'#p-rappel'));
 await chef.screenshot({path:SORTIE+'/rappel.png'});await chef.click('#p-rappel [value=non]');await attend('export annulé',()=>txt(chef,'#msg'),/Export annulé/);await chef.waitForTimeout(500);ok('rien de téléchargé',!recus);
 await chef.setInputFiles('#p-fichier',process.env.CDB);await chef.waitForSelector('#p-rappel[open]');const[f]=await Promise.all([chef.waitForEvent('download',{timeout:20000}),chef.click('#p-rappel [value=oui]')]);await attend('export annoncé',()=>txt(chef,'#msg'),/4 coureurs inscrits.*Fichier fatigue incomplet : Leo, Max, Pump|4 coureurs inscrits/);
 const d=await cdb.ouvrir(new Uint8Array(fs.readFileSync(await f.path()))),c=cdb.lire(d,'STA_roster_listraces','fkIDcyclist'),l=cdb.lire(d,'STA_roster_listraces','gene_ilist_races');ok('listes de départ dans la base',c.length===4&&l[c.indexOf(r)].join()==='302,133,25,18',JSON.stringify([c,l]));
}
if(process.env.CDB){
 // Toutes les courses sont dans la base : pas de rappel.
 await poser('public/calendrier',{...saison15(),v:3,on:true});await attend('course enlevée',()=>chef.locator('#x-courses [data-c="x-pump"]').count().then(String),/^0$/);await Promise.all([chef.waitForEvent('download',{timeout:20000}),chef.setInputFiles('#p-fichier',process.env.CDB)]);ok('pas de rappel si rien ne manque',!await chef.locator('#p-rappel[open]').count());
}
// Aucun texte illisible, au repos ou sous le curseur, dans tous les onglets d'un admin.
for(const h of['encheres','calendrier','resultats','uci','fatigue','coureurs','effectifs','suivi']){await chef.evaluate(x=>{location.hash=x},h);await chef.waitForTimeout(400);await chef.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true});if(h==='fatigue'&&await chef.isVisible('#x-vues'))await contraste(chef,ok,'fatigue par course');await contraste(chef,ok,'onglet '+h);await fichesPartout(chef,ok,h);if(['effectifs','suivi','fatigue'].includes(h))await chef.screenshot({path:SORTIE+`/fiches-${h}.png`,fullPage:h!=='effectifs'})}
// Suivi : équipe ouverte, suggestions, formulaire d'échange, puis historique
{await chef.click('#tb [data-t] >> nth=0');await fichesPartout(chef,ok,'équipe du suivi');await chef.click('.ros .inf >> nth=0');ok('la fiche ne prépare pas de transfert',await chef.isVisible('#fiche-c')&&await chef.inputValue('#q')==='');await chef.keyboard.press('Escape');
await chef.fill('#q',nom(S[0]));await fichesPartout(chef,ok,'suggestions');await chef.screenshot({path:SORTIE+'/suggestions.png'});await chef.click('#sug [data-p]');await chef.selectOption('#to',{label:'Leo'});if(await chef.isDisabled('#swap'))await chef.selectOption('#to',{label:'Max'});await chef.selectOption('#swap',{index:1});await fichesPartout(chef,ok,'échange préparé');await chef.screenshot({path:SORTIE+'/echange.png'});
await chef.fill('#amt','0');await chef.click('#go');await attend('échange dans l’historique',()=>txt(chef,'#log li >> nth=0'),/en échange de/);ok('une fiche pour chacun des deux',await chef.locator('#log li >> nth=0').locator('.inf').count()===2);await fichesPartout(chef,ok,'historique');await chef.locator('#histo').screenshot({path:SORTIE+'/historique.png'})}
// Fin des essais : tout s'efface, sauf les réglages. Annuler ne change rien.
await chef.evaluate(()=>{location.hash='fatigue'});await chef.click('#x-vider');await chef.waitForSelector('#accord[open]');await chef.screenshot({path:SORTIE+'/vider.png'});await chef.click('#accord [value=non]');ok('effacement annulé',/Max 1 \/ 40/.test(await txt(chef,'#x-equipes')));
await chef.click('#x-vider');await chef.click('#o-oui');await attend('inscriptions effacées',()=>txt(chef,'#x-equipes'),/Leo 0 \/ 40.*Max 0 \/ 40.*Pump 0 \/ 40/);await attend('onglet de nouveau caché au manager',()=>m.isVisible('#n7').then(String),/false/);ok('chevauchements gardés',!await chef.locator('#x-courses [data-a="133"][data-b="139"]').count());ok('bouton caché, réouverture possible',!await chef.isVisible('#x-vider')&&await chef.isVisible('#x-ouvrir'));
const en=await page();await en.goto(U+'?lang=en#fatigue');await attend('anglais',()=>txt(en,'#x-etat'),/not open yet/);
}catch(e){console.log('ARRÊT',e.message);bad++}
console.log(bad?bad+' échec(s)':'tout est bon');await b.close();process.exit(bad?1:0);
