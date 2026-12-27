// Résultats et classement UCI dans un navigateur, sur les émulateurs Firebase, avec une ligue et des résultats inventés. CAPTURES = dossier des images.
// CAPTURE_JEU=<capture d'écran d'une étape> vérifie aussi la lecture d'une vraie capture.
import {surveiller} from './contraste.mjs';
import {fichesPartout} from './fiches.mjs';
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
import {COUREURS} from '../js/donnees.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(import.meta.dirname,'..'),SORTIE=process.env.CAPTURES||fs.mkdtempSync('/tmp/sel-'),PORT=5057,U=`http://127.0.0.1:${PORT}/`,P='demo-sel';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'};
http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(p)]||'text/plain'});r.end(p.endsWith('js/config.js')?`export const config={apiKey:'x',projectId:'${P}',authDomain:'x',appId:'1'};export const emulateurs={firestore:8085,auth:9099}`:fs.readFileSync(p))}).listen(PORT);
const own={headers:{Authorization:'Bearer owner','content-type':'application/json'}},FS=`http://127.0.0.1:8085/v1/projects/${P}/databases/(default)/documents/`,AU=`http://127.0.0.1:9099/`;
await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${P}/databases/(default)/documents`,{method:'DELETE'});await fetch(AU+`emulator/v1/projects/${P}/accounts`,{method:'DELETE',...own});
await fetch(FS+'admins/chef@x.fr',{method:'PATCH',...own,body:JSON.stringify({fields:{role:{stringValue:'owner'}}})});
const S=COUREURS.slice(0,60),nom=r=>r[1],depart={r:Object.fromEntries(S.map((r,k)=>[r[0],['j'+(k%3+1),2]])),t:{j1:{n:'Pump',b:900000},j2:{n:'Max',b:900000},j3:{n:'Leo',b:900000}},g:{min:20,price:8000}};
const feuille=(n,titre,L)=>`<Worksheet ss:Name="${n}"><Table>${[[titre],['Rank','Name','Team','Time','General','Player'],...L.map((r,k)=>[k+1,nom(r),'',k?'s.t.':"4h00'00",String(300-k),''])].map(l=>`<Row>${l.map(c=>`<Cell><Data ss:Type="String"><![CDATA[${c}]]></Data></Cell>`).join('')}</Row>`).join('')}</Table></Worksheet>`;
const xls=(course,n,nb,e,g)=>({name:`${course.replace(/ /g,'_')}_Stage${n}.xls`,mimeType:'application/vnd.ms-excel',buffer:Buffer.from(`<?xml version="1.0"?><Workbook>${[['Stage results',e],['General results',g],['Points',g],['Mountain',g]].map(([f,L])=>feuille(f,`${course}: x after stage ${n}/${nb}: A > B`,L)).join('')}</Workbook>`)});
const b=await chromium.launch();let bad=0;const ok=(l,c,d='')=>{console.log(c?'ok  ':'RATÉ',l,c?'':d);if(!c)bad++};
const page=async(o={})=>{const c=await b.newContext({viewport:{width:1280,height:900},...o});await c.route(/fonts\.g/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.log('ERREUR PAGE',e.message);bad++});return surveiller(p,ok)};
const attend=async(l,f,re)=>{let t;for(let k=0;k<60;k++){try{t=await f()}catch(e){t=e.message}if(re.test(t))break;await new Promise(r=>setTimeout(r,100))}ok(l,re.test(t),t)};
const txt=(p,s)=>p.locator(s).innerText({timeout:1000}).then(t=>t.replace(/\s/g,' '));
try{
const chef=await page();await chef.goto(U+'#suivi');await chef.fill('#a-mail','chef@x.fr');await chef.fill('#a-mdp','motdepasse1');await chef.click('#a-creer');await chef.waitForSelector('#a-verifier:visible');
await fetch((await(await fetch(AU+`emulator/v1/projects/${P}/oobCodes`,own)).json()).oobCodes.at(-1).oobLink);await chef.click('#a-verifie');await chef.waitForSelector('#depart:visible');await chef.setInputFiles('#fichier',{name:'d.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(depart))});await chef.waitForSelector('#bord:visible');
const v=await page({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await v.goto(U+'#resultats');await attend('aucune course',()=>txt(v,'#r-etat'),/Aucune course jouée/);await v.click('#n5');await attend('avant la première course : le cycle',()=>txt(v,'#u-cy'),/SpaceX Cycling Team/);await v.click('#n4');ok('visiteur : pas d’ajout',!await v.isVisible('#r-admin'));
// Réglage du site en ligne avant l'ouverture de la saison : Résultats caché, cycle visible
const cache=await page({viewport:{width:390,height:844}});await cache.route('**/js/config.js',async r=>{const x=await r.fetch();await r.fulfill({response:x,body:await x.text()+';export const resultatsOuverts=false'})});
await cache.goto(U+'#resultats');await attend('Résultats caché : retour à l’accueil',async()=>[await cache.isVisible('#v3'),await cache.isVisible('#n4'),await cache.isVisible('#v4')].join(),/^true,false,false$/);
await cache.click('#n5');await attend('cycle seul avec la S15',()=>txt(cache,'#u-cycle'),/S15 Total.*T-Mobile Team 266 266/);await cache.click('[data-v=equipes]');await attend('pas encore de course',()=>txt(cache,'#u-etat'),/commencera avec le premier résultat/);
await cache.click('[data-v=baremes]');await attend('barèmes avant la première course',()=>txt(cache,'#u-tables'),/1er 180 150 100 60.*6e à 10e 45 000 €.*2e et 3e 45 000 €.*1er 110 60 36/);ok('barèmes : pas de débordement',await cache.evaluate(()=>[...document.querySelectorAll('.bareme')].every(t=>t.scrollWidth<=t.parentElement.clientWidth+1)));await cache.screenshot({path:SORTIE+'/baremes.png'});
// Deux exports d'un coup : étape 1 puis dernière étape
await chef.click('#n4');await chef.click('#r-admin>summary');
await chef.setInputFiles('#r-fichiers',[xls('La Vuelta',21,21,[S[1],S[0],S[2]],S.slice(0,20)),xls('La Vuelta',1,21,S.slice(0,20).reverse(),S.slice(0,20)),{name:'faux.xls',mimeType:'application/vnd.ms-excel',buffer:Buffer.from('PK')}]);
await attend('fichier refusé, expliqué',()=>txt(chef,'#r-lu'),/faux\.xls n’est pas un export/);ok('deux brouillons',await chef.locator('.brou').count()===2);ok('rien d’enregistré avant',/Aucune course/.test(await txt(v,'#r-etat')));
await chef.click('#r-tout');await attend('visible en direct',()=>txt(v,'#r-liste'),/CWT GT ?La Vuelta.*Terminée · 21 étapes/);
await fichesPartout(v,ok,'liste des courses');await v.tap('#r-liste .inf');ok('la fiche n’ouvre pas la course',await v.isVisible('#fiche-c')&&await v.isVisible('#r-liste'));await v.screenshot({path:SORTIE+'/resultats-tel.png'});await v.keyboard.press('Escape');await v.click('#r-liste button');await attend('général affiché',()=>txt(v,'#r-course tbody >> nth=0'),new RegExp(nom(S[0])+'.*150'));ok('visiteur : pas de retrait',await v.locator('[data-suppr]').count()===0);await v.screenshot({path:SORTIE+'/course-tel.png'});await fichesPartout(v,ok,'course');ok('visiteur : pas de correction',await v.locator('[data-corr]').count()===0);
await v.click('#n5');await attend('classement : points de l’étape, du général et des annexes',()=>txt(v,'#u-eq tr >> nth=0'),/^1 Pump.*€.*× 1,0/);await v.click('#u-eq [data-o] >> nth=0');await fichesPartout(v,ok,'détail d’une équipe');await v.screenshot({path:SORTIE+'/equipe-tel.png'});await v.click('#u-eq [data-o] >> nth=0');for(const x of['coureurs','champions']){await v.click(`#u-vues [data-v=${x}]`);await fichesPartout(v,ok,x);await v.screenshot({path:SORTIE+`/uci-${x}-tel.png`})}
await v.click('[data-v=cycle]');await attend('cycle : saison en cours et équipes parties',()=>txt(v,'#u-cycle'),/S15 S16 Total.*1 Pump.*T-Mobile Team 266 – 266/);ok('cycle : pas de débordement',await v.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await v.click('[data-v=coureurs]');await attend('points et victoires du premier',()=>txt(v,'#u-co tr >> nth=0'),new RegExp(nom(S[0])+'.*358.*1.*–'));
await v.click('#u-co button >> nth=0');await attend('détail',()=>txt(v,'.det'),/2e · Étape 21.*16 pts.*1er · Général.*150 pts/);await v.fill('#u-q',nom(S[1]));ok('recherche',await v.locator('#u-co tr:not(.det)').count()===1);await v.click('[data-v=champions]');await attend('champion d’Europe',()=>txt(v,'#u-europe'),/1 victoire/);
ok('pas de débordement sur téléphone',await v.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
// À la main : une classique, nom inconnu bloqué
await chef.click('#r-main');await chef.selectOption('.brou [data-f=course]',{label:'Milano - Sanremo'});for(let k=0;k<3;k++){await chef.fill(`.brou [data-r="${k}"]`,k===1?'Inconnu Zz':nom(S[10+k]));await chef.keyboard.press('Tab')}
await attend('nom inconnu bloqué',()=>txt(chef,'.brou .err'),/place 2/);ok('bouton bloqué',await chef.isDisabled('[data-ok]'));await chef.fill('.brou [data-r="1"]',nom(S[11]));await chef.keyboard.press('Tab');await chef.click('[data-ok]');await attend('classique enregistrée',()=>txt(chef,'#toast'),/Milano - Sanremo/);
// Remplacer, retirer une étape, retirer la course
await chef.setInputFiles('#r-fichiers',xls('La Vuelta',1,21,[S[5],S[6]],S.slice(0,20)));await attend('remplacement annoncé',()=>chef.locator('.brou .info').textContent(),/sera remplacé/);await chef.click('.brou summary');await chef.click('[data-ok]');await attend('remplacé',()=>txt(chef,'#toast'),/étape 1/);
await chef.click('#r-liste [data-c="18"]');await chef.click('[data-j="1"]');await chef.click('[data-q=e]');await attend('nouveau vainqueur',()=>txt(chef,'#r-course tbody >> nth=0'),new RegExp('^1 '+nom(S[5])));await chef.screenshot({path:SORTIE+'/course.png'});
// Corriger : retirer le vainqueur, descendre le nouveau, enregistrer, puis revenir à l'origine
await chef.click('[data-corr=oui]');await chef.click('[data-hors="0"]');await attend('coureur retiré',()=>txt(chef,'#r-course tbody >> nth=0'),new RegExp(nom(S[6])));await chef.click('[data-corr=non]');
await chef.click('[data-corr=oui]');await chef.fill('[data-place="0"]','2');await chef.keyboard.press('Tab');await chef.click('[data-corr=ok]');await attend('coureur déplacé',()=>txt(chef,'#r-course tbody >> nth=0'),new RegExp('^1 '+nom(S[6])+'.*2 '+nom(S[5])));
await chef.click('[data-corr=origine]');await attend('classement d’origine',()=>txt(chef,'#r-course tbody >> nth=0'),new RegExp('^1 '+nom(S[5])));
await chef.click('[data-suppr=jour]');await chef.click('[data-suppr=jour]');await attend('étape retirée',()=>txt(chef,'.jours'),/^\s*21\s*$/);await chef.click('[data-suppr=tout]');await chef.click('[data-suppr=tout]');await attend('course retirée',()=>txt(chef,'#r-liste'),/^(?!.*Vuelta).*Milano/);
await v.click('[data-v=equipes]');await attend('classement recalculé',()=>txt(v,'#u-eq'),/1 Max.*110|1 Pump.*110|1 Leo.*110/);
if(process.env.CAPTURE_JEU){await chef.setInputFiles('#r-fichiers',process.env.CAPTURE_JEU);await chef.waitForSelector('.brou',{timeout:30000});ok('capture : aucun nom à corriger',await chef.locator('.brou .faux,.brou .doute').count()===0&&!await chef.isDisabled('[data-ok]'));await chef.screenshot({path:SORTIE+'/capture.png',fullPage:true})}
const en=await page();await en.goto(U+'?lang=en#uci');await attend('anglais',()=>txt(en,'#u-corps thead >> nth=0'),/Rank Team Points Wins/);
}catch(e){console.log('ARRÊT',e.message);bad++}
console.log(bad?bad+' échec(s)':'tout est bon');await b.close();process.exit(bad?1:0);
