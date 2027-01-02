// Connexion quand Google ne répond pas (bloqueur de contenu, réseau), sur téléphone et PC simulés, avec les émulateurs Firebase.
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const {chromium,devices}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(import.meta.dirname,'..'),PORT=5064,U=`http://127.0.0.1:${PORT}/`,P='demo-sel';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(p)]||'text/plain'});r.end(p.endsWith('js/config.js')?`export const config={apiKey:'x',projectId:'${P}',authDomain:'x',appId:'1'};export const emulateurs={firestore:8085,auth:9099};`:fs.readFileSync(p))}).listen(PORT);
const own={headers:{Authorization:'Bearer owner','content-type':'application/json'}},FS=`http://127.0.0.1:8085/v1/projects/${P}/databases/(default)/documents/`,AU='http://127.0.0.1:9099/';
await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${P}/databases/(default)/documents`,{method:'DELETE'});await fetch(AU+`emulator/v1/projects/${P}/accounts`,{method:'DELETE',...own});
const signer=(f,c)=>fetch(AU+`identitytoolkit.googleapis.com/v1/accounts:${f}?key=x`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(c)}).then(r=>r.json());
const M={email:'max@x.fr',password:'motdepasse1',returnSecureToken:true},{idToken}=await signer('signUp',M);await signer('sendOobCode',{requestType:'VERIFY_EMAIL',idToken});
await fetch((await(await fetch(AU+`emulator/v1/projects/${P}/oobCodes`,own)).json()).oobCodes.at(-1).oobLink);
const b=await chromium.launch();let bad=0;const ok=(l,c,d='')=>{console.log(c?'ok  ':'RATÉ',l,c?'':d);if(!c)bad++};
// Google qui marche : le strict nécessaire pour que Firebase juge sa fenêtre prête.
const GAPI=`{const f={ping:(ok)=>{ok();return Promise.resolve()},restyle(){},register(){},send:(a,b,ok)=>ok([{webStorageSupport:true}])};
window.gapi={load:(n,o)=>o.callback(),iframes:{Iframe:class{},CROSS_ORIGIN_IFRAMES_FILTER:{},getContext:()=>({open:(o,ok)=>Promise.resolve(ok(f))})}};const n=new URL(document.currentScript.src).searchParams.get('onload');window[n]?.()}`;
const appareil=n=>{const {defaultBrowserType,...d}=devices[n];return d};
const essai=async(nom,o,google)=>{
 const c=await b.newContext(o),vus=[];await c.route(/fonts\.g/,r=>r.abort());
 await c.route(/apis\.google\.com/,r=>{vus.push(1);if(google==='marche')return r.fulfill({contentType:'text/javascript',body:GAPI});if(google==='refuse')return r.abort()});
 const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>ok(nom+' : erreur de page',false,e.message));
 const voir=(l,s,t=5000)=>p.waitForSelector(s,{timeout:t}).then(()=>ok(`${nom} : ${l}`,true),()=>ok(`${nom} : ${l}`,false));
 await p.goto(U+'#encheres',{waitUntil:'domcontentloaded'});await p.click('#e-cot');await voir('champs de connexion affichés','#a-mail:visible');
 await p.waitForFunction(()=>!/Chargement|tardent/.test(document.querySelector('#e-etat').textContent)).then(()=>ok(nom+' : données reçues',true),()=>ok(nom+' : données reçues',false));
 return{p,c,vus,voir};
};
try{
 await Promise.all([
  ...[['iPhone, Google muet',appareil('iPhone 14')],['Android, Google muet',appareil('Pixel 7')],['PC, Google muet',{}]].map(async([n,o])=>{
   const {p,c,voir}=await essai(n,o,'muet');
   await p.click('#a-google');await p.waitForFunction(()=>/Google ne répond pas/.test(document.body.innerText),null,{timeout:10000}).then(()=>ok(n+' : message clair',true),()=>ok(n+' : message clair',false));
   await p.screenshot({path:`/tmp/connexion-${n.split(',')[0]}.png`});
   await p.waitForSelector('#toast',{state:'hidden',timeout:15000});await p.fill('#a-mail',M.email);await p.fill('#a-mdp',M.password);await p.click('#a-entrer');await voir('connecté par e-mail','#compte:visible');
   await p.reload({waitUntil:'domcontentloaded'});await p.click('#e-cot');await voir('toujours connecté après rechargement','#compte:visible');await c.close();
  }),
  (async()=>{const n='iPhone, Google refusé',{p,c}=await essai(n,appareil('iPhone 14'),'refuse');await p.click('#a-google');await p.waitForFunction(()=>/Google ne répond pas/.test(document.body.innerText)).then(()=>ok(n+' : message clair',true),()=>ok(n+' : message clair',false));await c.close()})(),
  ...[['iPhone',appareil('iPhone 14'),1],['PC',{},0]].map(async([a,o,tot])=>{
   const n=a+', Google marche',{p,c,vus}=await essai(n,o,'marche');await p.waitForTimeout(500);ok(n+(tot?' : fenêtre préparée avant le clic':' : rien chargé avant le clic'),vus.length===tot,vus.length);
   const f=c.waitForEvent('page',{timeout:5000}).catch(()=>null);await p.click('#a-google');const w=await f;ok(n+' : fenêtre Google ouverte',!!w);
   // Plus longue que la limite de 8 secondes : la fenêtre ouverte ne doit pas être coupée.
   await p.waitForTimeout(8500);ok(n+' : pas de message pendant la connexion',!/Google ne répond pas/.test(await p.innerText('body')));await c.close();
  })
 ]);
}catch(e){ok('déroulé complet',false,e.stack)}
await b.close();console.log(bad?`${bad} échec(s)`:'Tout est bon');process.exit(bad?1:0);
