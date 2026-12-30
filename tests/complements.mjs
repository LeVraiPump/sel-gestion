// Effectifs complétés par un admin après les enchères, puis dettes doublées, dans un navigateur. Émulateurs Firebase et ligue inventée. CAPTURES = dossier des images.
import {surveiller} from './contraste.mjs';import {fichesPartout} from './fiches.mjs';
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
import {COUREURS} from '../js/donnees.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(import.meta.dirname,'..'),SORTIE=process.env.CAPTURES||fs.mkdtempSync('/tmp/sel-'),PORT=5063,U=`http://127.0.0.1:${PORT}/`,P='demo-sel',H=36e5;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(p)]||'text/plain'});r.end(p.endsWith('js/config.js')?`export const config={apiKey:'x',projectId:'${P}',authDomain:'x',appId:'1'};export const emulateurs={firestore:8085,auth:9099}`:fs.readFileSync(p))}).listen(PORT);
const own={headers:{Authorization:'Bearer owner','content-type':'application/json'}},FS=`http://127.0.0.1:8085/v1/projects/${P}/databases/(default)/documents/`,AU=`http://127.0.0.1:9099/`;
const V=x=>typeof x==='number'?{integerValue:String(x)}:typeof x==='string'?{stringValue:x}:typeof x==='boolean'?{booleanValue:x}:x instanceof Date?{timestampValue:x.toISOString()}:x===null?{nullValue:null}:Array.isArray(x)?{arrayValue:{values:x.map(V)}}:{mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,V(v)]))}};
const patch=async(d,o,champs)=>{const r=await fetch(FS+d+(champs?'?'+champs.map(c=>'updateMask.fieldPaths='+encodeURIComponent(c)).join('&'):''),{method:'PATCH',...own,body:JSON.stringify({fields:V(o).mapValue.fields})});if(!r.ok)throw Error(await r.text())};
const brut=async d=>(await fetch(FS+d,own)).text();
await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${P}/databases/(default)/documents`,{method:'DELETE'});await fetch(AU+`emulator/v1/projects/${P}/accounts`,{method:'DELETE',...own});
const S=COUREURS.filter(r=>/^[a-z ]+$/i.test(r[1])),pris=S.filter(r=>r[3]>4500),[A,B]=S.filter(r=>r[3]===4500),id=r=>String(r[0]);
// Pump : 18 coureurs et 16 000 €, l'exemple du propriétaire. Leo : 20 coureurs.
const r={};pris.slice(0,38).forEach((x,k)=>r[id(x)]=[k<18?'j09':'j13',2]);
const t={j09:{n:'Pump',b:16000},j13:{n:'Leo',b:9000}},g={min:20,price:8000},c={j09:18,j13:20};
await patch('admins/chef@x.fr',{role:'owner'});await patch('prive/etat',{r,t,g,c,m:{}});
await patch('public/effectifs',{r,c,t:{j09:'Pump',j13:'Leo'},e:{j09:'FDJ - Suez',j13:'Le Chocolat du Cyclisme'},b:{j09:16000,j13:9000},min:20,prix:8000});
await patch('public/encheres',{on:true,at:Date.now()-100*H,g:{},l:{},d:null,e:{j09:{n:0,s:0},j13:{n:0,s:0}}});
const b=await chromium.launch();let bad=0;const ok=(l,c,d='')=>{console.log(c?'ok  ':'RATÉ',l,c?'':d);if(!c)bad++};
const page=async(o={})=>{const c=await b.newContext({viewport:{width:1280,height:900},...o});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.log('ERREUR PAGE',e.message);bad++});return surveiller(p,ok)};
const tel={viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2};
const attend=async(l,f,re)=>{let t;for(let k=0;k<80;k++){try{t=await f()}catch(e){t=e.message}if(re.test(t))break;await new Promise(r=>setTimeout(r,100))}ok(l,re.test(t),t)};
const txt=(p,s)=>p.locator(s).innerText({timeout:4000}).then(t=>t.replace(/\s+/g,' ')),nb=p=>()=>p.locator('#h-liste>ul>li').count().then(String);
const oob=async m=>(await(await fetch(AU+`emulator/v1/projects/${P}/oobCodes`,own)).json()).oobCodes.filter(o=>o.email===m).at(-1);
const budget=()=>brut('public/effectifs').then(d=>JSON.stringify(JSON.parse(d).fields.b.mapValue.fields.j09.integerValue));
try{
const v=await page(tel);await v.goto(U+'#effectifs');
const a=await page(tel);await a.goto(U+'#suivi');await a.fill('#a-mail','chef@x.fr');await a.fill('#a-mdp','motdepasse1');await a.click('#a-creer');await a.waitForSelector('#a-verifier:visible');await fetch((await oob('chef@x.fr')).oobLink);await a.click('#a-verifie');await a.waitForSelector('#bord:visible');
await a.click('#n3');await a.waitForSelector('#e-admin');const toucher=async x=>{await a.fill('#e-q',x[1]);await a.click(`#e-tn tr[data-r="${id(x)}"] button:not(.ep,.mq)`);await a.waitForSelector('#mise:visible')};
await a.click('#e-vues [data-v=libres]');await toucher(A);ok('enchères ouvertes : pas d’attribution',!await a.isVisible('#f-attr')&&!await a.isVisible('#g-compl'));
await a.click('#e-admin>summary');await a.click('#g-clore');await a.click('#o-oui');await attend('équipe incomplète signalée',()=>txt(a,'#g-compl'),/Il manque 2 coureurs.*FDJ - Suez.*18 \/ 20 · budget 16 000 €/);ok('équipe complète absente',!/Chocolat/.test(await txt(a,'#g-compl')));
await a.locator('#g-compl').screenshot({path:SORTIE+'/c-panneau.png'});
await a.click('#g-cp-liste button');await attend('du moins cher au plus cher',()=>a.locator('#e-tb tr').first().textContent().then(s=>s.replace(/\s/g,' ')),/^4 000/);
await toucher(A);await attend('prix normal',()=>txt(a,'#f-at-ok'),/Attribuer pour 9 000 €/);ok('budget suffisant : pas d’alerte',!await a.isVisible('#f-at-non'));await a.click('#f-at-ok');await attend('premier coureur',()=>txt(a,'#toast'),/rejoint FDJ - Suez pour 9 000 €, fin S16/);
await toucher(B);await attend('alerte avant le budget négatif',()=>txt(a,'#f-at-non'),/-2 000 €.*doublée à la fin, soit -4 000 €/);await a.screenshot({path:SORTIE+'/c-attribuer.png'});
await a.click('#f-at-ok');await attend('confirmation',()=>txt(a,'#accord'),/budget négatif \?.*-2 000 €.*-4 000 €/);await a.click('#accord button[value=non]');await a.waitForTimeout(200);ok('refusée : rien ne change',await budget()==='"7000"');
await a.click('#f-at-ok');await a.click('#o-oui');await attend('budget négatif enregistré',budget,/"-2000"/);await attend('tout le monde le voit',()=>v.locator('#rb').textContent().then(s=>s.replace(/\s/g,' ')),/Budget total -2 000 € \(dette à doubler\)/);
await attend('dette à doubler',()=>txt(a,'#g-dettes'),/Budget négatif.*FDJ - Suez.*-2 000 € → -4 000 €/);await a.locator('#g-compl').scrollIntoViewIfNeeded();await a.screenshot({path:SORTIE+'/c-dette.png'});
await a.click('#g-dt-ok');await a.click('#o-oui');await attend('dette doublée',budget,/"-4000"/);await attend('… une seule fois',()=>txt(a,'#g-dettes'),/déjà doublées/);ok('plus de bouton',!await a.isVisible('#g-dt-ok'));await attend('… et affichée',()=>v.locator('#rb').textContent().then(s=>s.replace(/\s/g,' ')),/-4 000 € \(dette doublée\)/);await v.screenshot({path:SORTIE+'/c-effectifs.png'});
await v.click('#h-vues [data-v=historique]');await attend('historique public : attributions, sans la dette',nb(v),/^2$/);await attend('… lisible',()=>txt(v,'#h-liste'),/S16 · 4 500 € de salaire en plus 4 500 € attribué par un admin/);await fichesPartout(v,ok,'attributions');await v.screenshot({path:SORTIE+'/c-historique.png'});ok('pas de débordement',await v.evaluate(()=>document.documentElement.scrollWidth)<=390&&await a.evaluate(()=>document.documentElement.scrollWidth)<=390);
// Annulations
await a.click('#n1');await a.click('#histo>summary');await attend('historique des admins',()=>txt(a,'#log'),/-2 000 € → -4 000 € · dette doublée.*Attribué par un admin → Pump/);const annule=async x=>{const l=a.locator('#log li:not(.x)',{hasText:x}).first().locator('button:not(.inf)');await l.click();await l.click()};
await annule(B[1]);await attend('le doublement s’annule d’abord',()=>txt(a,'#msg'),/déjà doublée/);await annule('dette doublée');await attend('doublement annulé',budget,/"-2000"/);await annule(B[1]);await attend('attribution annulée',budget,/"7000"/);
await a.click('#n3');await attend('de nouveau à compléter',()=>txt(a,'#g-compl'),/Il manque 1 coureur\..*19 \/ 20 · budget 7 000 €/);ok('plus de dette',!await a.isVisible('#g-dettes'));
await a.click('#g-zero');await a.click('#o-oui');await attend('remise à zéro : attribution annulée aussi',budget,/"16000"/);
await a.goto(U+'?lang=en#encheres');await a.waitForSelector('#n3:visible');ok('anglais',/Auctions/.test(await txt(a,'nav')));
}catch(e){console.log('ARRÊT',e.stack.slice(0,900));bad++}
console.log(bad?bad+' problème(s)':'TOUT PASSE');await b.close();process.exit(bad?1:0);
