// Historique public dans un navigateur, sur les émulateurs Firebase, avec une ligue inventée. CAPTURES = dossier des images.
import {surveiller} from './contraste.mjs';import {fichesPartout} from './fiches.mjs';
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
import {COUREURS} from '../js/donnees.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(import.meta.dirname,'..'),SORTIE=process.env.CAPTURES||fs.mkdtempSync('/tmp/sel-'),PORT=5059,U=`http://127.0.0.1:${PORT}/`,P='demo-sel',H=36e5;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(p)]||'text/plain'});r.end(p.endsWith('js/config.js')?`export const config={apiKey:'x',projectId:'${P}',authDomain:'x',appId:'1'};export const emulateurs={firestore:8085,auth:9099}`:fs.readFileSync(p))}).listen(PORT);
const own={headers:{Authorization:'Bearer owner','content-type':'application/json'}},FS=`http://127.0.0.1:8085/v1/projects/${P}/databases/(default)/documents/`,AU=`http://127.0.0.1:9099/`;
const V=x=>typeof x==='number'?{integerValue:String(x)}:typeof x==='string'?{stringValue:x}:typeof x==='boolean'?{booleanValue:x}:x instanceof Date?{timestampValue:x.toISOString()}:x===null?{nullValue:null}:Array.isArray(x)?{arrayValue:{values:x.map(V)}}:{mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,V(v)]))}};
const patch=async(d,o,champs)=>{const r=await fetch(FS+d+(champs?'?'+champs.map(c=>'updateMask.fieldPaths='+encodeURIComponent(c)).join('&'):''),{method:'PATCH',...own,body:JSON.stringify({fields:V(o).mapValue.fields})});if(!r.ok)throw Error(await r.text())};
const brut=async d=>(await fetch(FS+d,own)).text();
await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${P}/databases/(default)/documents`,{method:'DELETE'});await fetch(AU+`emulator/v1/projects/${P}/accounts`,{method:'DELETE',...own});
const L=COUREURS.filter(r=>/^[a-z ]+$/i.test(r[1])),id=k=>String(L[k][0]),nom=k=>L[k][1],n0=Date.now();
const t={j09:{n:'Pump',b:900000},j06:{n:'Nene60190',b:800000},j13:{n:'Leo',b:700000}},r={};for(let k=0;k<60;k++)r[id(k)]=[Object.keys(t)[k%3],2+k%2];
const c={j09:20,j06:20,j13:20},g={min:20,price:8000};
await patch('admins/chef@x.fr',{role:'owner'});await patch('prive/etat',{r,t,g,c,m:{[id(0)]:'vieux'}});
await patch('public/effectifs',{r,c,t:{j09:'Pump',j06:'Nene60190',j13:'Leo'},e:{j09:'FDJ - Suez',j06:"Caisse d'Épargne",j13:'Le Chocolat du Cyclisme'},b:{j09:900000,j06:800000,j13:700000},min:20,prix:8000});
const auteur={u:'Nom Privé',mail:'chef@x.fr'};
// Mouvements d'avant cet historique : un transfert, un annulé, un budget.
await patch('mouvements/vieux',{r:id(0),f:'j13',t:'j09',fn:'Leo',tn:'Pump',fs:2,s:3,p:57000,e:7000,at:n0-50*H,...auteur});
await patch('mouvements/annule',{r:id(1),f:'j13',t:'j09',fn:'Leo',tn:'Pump',fs:2,s:2,p:1000,at:n0-49*H,...auteur,x:{at:n0,...auteur}});
await patch('mouvements/caisse',{k:'budget',t:'j09',tn:'Pump',p:5,b:[0,5],c:'motif secret',at:n0-48*H,...auteur});
const b=await chromium.launch();let bad=0;const ok=(l,c,d='')=>{console.log(c?'ok  ':'RATÉ',l,c?'':d);if(!c)bad++};
const page=async(o={})=>{const c=await b.newContext({viewport:{width:1280,height:900},...o});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.log('ERREUR PAGE',e.message);bad++});return surveiller(p,ok)};
const tel={viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2};
const attend=async(l,f,re)=>{let t;for(let k=0;k<80;k++){try{t=await f()}catch(e){t=e.message}if(re.test(t))break;await new Promise(r=>setTimeout(r,100))}ok(l,re.test(t),t)};
const txt=(p,s)=>p.locator(s).innerText({timeout:4000}).then(t=>t.replace(/\s+/g,' ')),nb=p=>()=>p.locator('#h-liste>ul>li').count().then(String);
const oob=async m=>(await(await fetch(AU+`emulator/v1/projects/${P}/oobCodes`,own)).json()).oobCodes.filter(o=>o.email===m).at(-1);
try{
const v=await page(tel);await v.goto(U+'#effectifs');await v.click('#h-vues [data-v=historique]');await attend('avant le premier admin : vide',()=>txt(v,'#h-etat'),/Aucun transfert/);ok('effectifs cachés',!await v.isVisible('#rn'));
const a=await page();await a.goto(U+'#suivi');await a.fill('#a-mail','chef@x.fr');await a.fill('#a-mdp','motdepasse1');await a.click('#a-creer');await a.waitForSelector('#a-verifier:visible');await fetch((await oob('chef@x.fr')).oobLink);await a.click('#a-verifie');await a.waitForSelector('#bord:visible');
await attend('anciens transferts repris, en direct',nb(v),/^1$/);await attend('transfert lisible',()=>txt(v,'#h-liste'),new RegExp(nom(0)+'.*Chocolat.*→ .*FDJ.*Contrat prolongé jusqu’en S17 : 7 000 € de salaire en plus.*50 000 €'));
{const d=await brut('profils/historique');ok('rien de privé dans le document public',!/@|Privé|secret|budget/.test(d),d)}
// Échange avec argent, puis annulation
const saisir=async(k,to,m,ech)=>{await a.fill('#q',nom(k));await a.click('#sug button >> nth=0');await a.selectOption('#to',{label:to});if(ech!=null)await a.selectOption('#swap',id(ech));if(to[0]!=='L'||to==='Leo')await a.fill('#amt',m);await a.click('#go')};
await saisir(3,'Leo','20000',5);await attend('échange en direct',()=>txt(v,'#h-liste'),new RegExp(nom(3)+'.*'+nom(5)+'.*20 000 € payés par Leo'));
await saisir(4,'Libérer (sans équipe)','');await attend('coureur libéré',()=>txt(v,'#h-liste'),new RegExp(nom(4)+'.*→ Sans équipe Libéré'));await attend('trois mouvements',nb(v),/^3$/);
await fichesPartout(v,ok,'historique');await v.screenshot({path:SORTIE+'/h-tel.png'});ok('pas de débordement',await v.evaluate(()=>document.documentElement.scrollWidth)<=390);
await v.selectOption('#who','j06');await attend('filtre par équipe',nb(v),/^1$/);await v.selectOption('#who','');await v.fill('#h-q',nom(5));await attend('recherche : coureur donné en échange',nb(v),/^1$/);await v.fill('#h-q','zzzz');await attend('recherche vide',()=>txt(v,'#h-etat'),/ne correspond/);await v.fill('#h-q','');
await a.click('#histo>summary');{const li=a.locator('#log li',{hasText:nom(4)}).locator('button:not(.inf)');await li.click();await li.click()}await attend('annulé : retiré de l’historique public',nb(v),/^2$/);
// Enchères : 70 et 71 finies, 72 en cours
const X=(on,h72)=>({on,at:n0-100*H,g:{},d:null,e:{j09:{n:0,s:0},j06:{n:0,s:0},j13:{n:0,s:0}},l:{[id(70)]:{t:'j09',m:40000,s:3,at:new Date(n0-60*H),p:{j09:40000,j06:39500,j13:12000}},[id(71)]:{t:'j06',m:9000,at:new Date(n0-55*H),p:{j06:9000}},[id(72)]:{t:'j13',m:30000,at:new Date(n0-h72*H),p:{j13:30000,j09:29000}}}});
await patch('public/encheres',X(true,1));await attend('versées par l’admin',()=>brut('profils/historique').then(d=>String(d.match(/"enchere"/g)?.length)),/^2$/);
await v.waitForTimeout(500);ok('enchères en cours : rien dans l’historique',await nb(v)()==='2'&&!await v.isVisible('#h-sortes')&&await v.isVisible('#n3'));
await a.context().close();
await patch('public/encheres',{on:false,l:{[id(72)]:{at:new Date(n0-30*H)}}},['on',`l.\`${id(72)}\`.at`]);await v.waitForTimeout(500);ok('un contrat reste à choisir : onglet toujours là',await v.isVisible('#n3'));
await patch('public/encheres',{l:{[id(72)]:{at:new Date(n0-49*H)}}},[`l.\`${id(72)}\`.at`]);await attend('tout est terminé : enchères dans l’historique, même pas versées',nb(v),/^5$/);ok('onglet Enchères caché',!await v.isVisible('#n3'));
await v.click('#h-sortes [data-v=encheres]');await attend('filtre enchères',nb(v),/^3$/);await v.locator('#h-liste summary').last().click();await attend('détail des mises, de la plus haute à la plus basse',()=>txt(v,'#h-liste>ul:last-child'),/40 000 € aux enchères 3 équipes ont misé FDJ.*40 000 € Caisse.*39 500 €.*Chocolat.*12 000 €/);await attend('une seule équipe',()=>txt(v,'#h-liste'),/Aucune autre équipe/);
await v.screenshot({path:SORTIE+'/h-encheres-tel.png',fullPage:true});
const w=await page();await w.goto(U);await w.waitForSelector('#rn tr');ok('page d’accueil : Effectifs',await w.isVisible('#v2')&&!await w.isVisible('#v3'));await w.goto(U+'#encheres');await w.waitForTimeout(500);ok('ancien lien : Effectifs',await w.isVisible('#v2')&&!await w.isVisible('#v3'));
await w.click('#h-vues [data-v=historique]');await attend('sur ordinateur',nb(w),/^5$/);await w.locator('#h-liste summary').last().click();await w.screenshot({path:SORTIE+'/h-pc.png',fullPage:true});
await w.goto(U+'?lang=en#effectifs');await w.click('#h-vues [data-v=historique]');await attend('en anglais',()=>txt(w,'#h-liste'),/3 teams placed a bid.*Contract extended until S17: €7,000/);
// L'admin garde l'onglet, et le détail de la dernière enchère est versé sans doublon
await w.goto(U+'?lang=fr#suivi');await w.fill('#a-mail','chef@x.fr');await w.fill('#a-mdp','motdepasse1');await w.click('#a-entrer');await w.waitForSelector('#bord:visible');ok('admin : onglet Enchères gardé',await w.isVisible('#n3'));
await attend('dernière enchère versée',()=>brut('profils/historique').then(d=>String(d.match(/"enchere"/g)?.length)),/^3$/);await v.waitForTimeout(400);ok('sans doublon',await nb(v)()==='3');
await w.click('#n3');await w.click('#e-admin>summary');await attend('admin prévenu',()=>txt(w,'#g-info'),/plus visible que des admins/);await w.screenshot({path:SORTIE+'/h-admin.png'});
await w.click('#g-rouvrir');await v.waitForSelector('#n3:visible');ok('rouvertes : onglet de retour',true);await attend('… et enchères retirées de l’historique',nb(v),/^2$/);
await w.click('#g-zero');await w.click('#o-oui');await attend('remise à zéro : enchères effacées',()=>brut('profils/historique').then(d=>String(/"enchere"/.test(d))),/^false$/);await attend('transferts gardés',nb(v),/^2$/);
}catch(e){console.log('ARRÊT',e.stack.slice(0,900));bad++}
console.log(bad?bad+' problème(s)':'TOUT PASSE');await b.close();process.exit(bad?1:0);
