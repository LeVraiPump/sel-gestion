// Parcours des enchères dans un navigateur, sur les émulateurs Firebase, avec une ligue inventée. CAPTURES = dossier des images.
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
import {COUREURS} from '../js/donnees.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(import.meta.dirname,'..'),SORTIE=process.env.CAPTURES||fs.mkdtempSync('/tmp/sel-'),PORT=5056,U=`http://127.0.0.1:${PORT}/`,P='demo-sel';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(p)]||'text/plain'});r.end(p.endsWith('js/config.js')?`export const config={apiKey:'x',projectId:'${P}',authDomain:'x',appId:'1'};export const emulateurs={firestore:8085,auth:9099}`:fs.readFileSync(p))}).listen(PORT);
const own={headers:{Authorization:'Bearer owner','content-type':'application/json'}},FS=`http://127.0.0.1:8085/v1/projects/${P}/databases/(default)/documents/`,AU=`http://127.0.0.1:9099/`,H=36e5;
const patch=(d,champs,f)=>fetch(FS+d+(champs?'?'+champs.map(c=>'updateMask.fieldPaths='+encodeURIComponent(c)).join('&'):''),{method:'PATCH',...own,body:JSON.stringify({fields:f})}).then(async r=>{if(!r.ok)throw Error(await r.text())});
const V=x=>typeof x==='number'?{integerValue:String(x)}:typeof x==='string'?{stringValue:x}:typeof x==='boolean'?{booleanValue:x}:x instanceof Date?{timestampValue:x.toISOString()}:x===null?{nullValue:null}:{mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,V(v)]))}};
const O=v=>v.mapValue?Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,O(x)])):v.arrayValue?(v.arrayValue.values||[]).map(O):v.integerValue?+v.integerValue:v.timestampValue?Date.parse(v.timestampValue):Object.values(v)[0];
const doc=async d=>{const r=await(await fetch(FS+d,own)).json();return O({mapValue:r})};
// Avance le temps : la mise date d'il y a h heures.
const vieillir=(i,h)=>patch('public/encheres',[`l.\`${i}\`.at`],{l:V({[i]:{at:new Date(Date.now()-h*H)}})});
await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${P}/databases/(default)/documents`,{method:'DELETE'});await fetch(AU+`emulator/v1/projects/${P}/accounts`,{method:'DELETE',...own});
await patch('admins/chef@x.fr',null,{role:V('owner')});
const tries=[...COUREURS].sort((a,b)=>a[3]-b[3]),pas=tries.slice(100,161).map(r=>String(r[0])),libres=tries.filter(r=>!pas.includes(String(r[0]))),[A,B,C,X1]=libres.filter(r=>/^[a-z ]+$/i.test(r[1])&&r[3]===4000),nom=r=>r[1],id=r=>String(r[0]);
const depart={r:Object.fromEntries(pas.map((i,k)=>[i,[k<19?'j1':k<48?'j2':'j3',k%3?2:3]])),t:{j1:{n:'Pump',b:100000},j2:{n:'Max',b:900000},j3:{n:'Leo',b:500000}},g:{min:20,price:8000}};
const b=await chromium.launch();let bad=0;const ok=(l,c,d='')=>{console.log(c?'ok  ':'RATÉ',l,c?'':d);if(!c)bad++};
const page=async(o={})=>{const c=await b.newContext({viewport:{width:1280,height:900},...o});await c.route(/fonts\.g/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.log('ERREUR PAGE',e.message);bad++});p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|fonts/.test(m.text()))console.log('console',m.text().slice(0,200))});return p};
const tel={viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2};
const attend=async(l,f,re)=>{let t;for(let k=0;k<60;k++){try{t=await f()}catch(e){t=e.message}if(re.test(t))break;await new Promise(r=>setTimeout(r,100))}ok(l,re.test(t),t)};
const txt=(p,s)=>p.locator(s).innerText({timeout:1000}).then(t=>t.replace(/\s/g,' ')),toast=(p,l,re)=>attend(l,()=>txt(p,'#toast'),re);
const oob=async m=>(await(await fetch(AU+`emulator/v1/projects/${P}/oobCodes`,own)).json()).oobCodes.filter(o=>o.email===m).at(-1);
const creer=async(p,m,onglet='encheres')=>{await p.goto(U+'#'+onglet);if(onglet==='encheres')await p.click('#e-cot');await p.fill('#a-mail',m);await p.fill('#a-mdp','motdepasse1');await p.click('#a-creer');await p.waitForSelector('#a-verifier:visible');await fetch((await oob(m)).oobLink);await p.click('#a-verifie')};
const liste=(p,v)=>p.click(`#e-vues [data-v=${v}]`),ouvre=async(p,r)=>{await p.fill('#e-q','');await p.fill('#e-q',nom(r));await p.click(`#e-tn tr[data-r="${id(r)}"] button`);await p.waitForSelector('#mise:visible')};
const rangee=(p,r)=>txt(p,`#e-tb tr[data-r="${id(r)}"]`),accord=p=>p.click('#o-oui');
try{
const chef=await page();await creer(chef,'chef@x.fr','suivi');await chef.waitForSelector('#depart:visible');fs.writeFileSync(SORTIE+'/depart.json',JSON.stringify(depart));await chef.setInputFiles('#fichier',SORTIE+'/depart.json');await chef.waitForSelector('#bord:visible');
const v=await page(tel);await v.goto(U+'#encheres');await attend('visiteur avant lancement',()=>txt(v,'#e-etat'),/pas encore lancées/);
const pump=await page(tel),max=await page();await creer(pump,'pump@x.fr');await creer(max,'max@x.fr');await attend('compte en attente',()=>txt(pump,'#e-attend'),/manager titulaire/);
// Comptes et lancement
await chef.waitForSelector('#g-comptes select[data-m="max@x.fr"]');
await chef.selectOption('#g-comptes select[data-m="pump@x.fr"]',{label:'Titulaire : Pump'});await attend('manager nommé',()=>txt(chef,'#msg'),/titulaire de Pump/);await chef.selectOption('#g-comptes select[data-m="max@x.fr"]',{label:'Titulaire : Max'});await attend('second manager',()=>txt(chef,'#msg'),/titulaire de Max/);
await chef.fill('#g-m','leo@x.fr');await chef.selectOption('#g-t',{label:'Leo'});await chef.click('#g-ajout button');await attend('manager ajouté à l’avance',()=>txt(chef,'#msg'),/leo@x.fr est manager/);
await attend('accès ouvert tout seul',()=>txt(pump,'#e-cot'),/^Pump/);await chef.screenshot({path:SORTIE+'/admin.png',fullPage:true});
await chef.click('#n3');await chef.click('#e-admin>summary');await chef.click('#g-lancer');await accord(chef);await toast(chef,'lancement',/sont lancées/);await patch('public/encheres',['at'],{at:V(Date.now()-100*H)});await attend('ouvert en direct',()=>txt(pump,'#e-etat'),/Enchères ouvertes/);
await attend('mise max de départ',()=>txt(pump,'#e-moi'),/100 000 €.*0 €.*19 \/ 30/);
// Mise, surenchère
ok('ouverture sur les disponibles',await pump.getAttribute('#e-vues [data-v=libres]','aria-pressed')==='true');ok('connexion repliée',!await pump.isVisible('#compte'));await pump.screenshot({path:SORTIE+'/accueil.png'});await liste(pump,'libres');await pump.screenshot({path:SORTIE+'/libres.png'});await liste(pump,'cours');await pump.fill('#e-q','van');await attend('recherche : trouve les disponibles',()=>txt(pump,'#e-vide'),/Disponibles \(\d+\)/);await pump.click('#e-vide button');await attend('… et les montre',()=>txt(pump,'#e-tn'),/van der Poel/);await pump.fill('#e-q','');await pump.waitForTimeout(200);ok('disponibles avec tous les filtres',await pump.locator('#e-tn tr').count()===529);await pump.locator('#e-tn tr button').nth(4).click();await pump.waitForTimeout(150);await pump.screenshot({path:SORTIE+'/fiche.png'});ok('ligne sous le coureur',await pump.evaluate(()=>{const a=document.querySelector('#e-tn .choisi').getBoundingClientRect(),m=document.getElementById('mise').getBoundingClientRect(),n=document.querySelector('#e-tn .sous').nextElementSibling.getBoundingClientRect(),b=document.querySelector('#e-tb .sous').nextElementSibling.getBoundingClientRect();return Math.abs(a.bottom-m.top)<2&&Math.abs(m.bottom-n.top)<2&&Math.abs(n.top-b.top)<1}));await pump.locator('#e-tn tr button').nth(4).click();ok('reclic : la ligne se ferme',await pump.locator('.sous').count()===0);await ouvre(pump,A);ok('prix proposé',await pump.inputValue('#f-m')==='4 000'.replace(' ',' ')||/4.000/.test(await pump.inputValue('#f-m')));
await pump.fill('#f-m','3000');await attend('sous le minimum',()=>txt(pump,'#f-non'),/minimum est de 4 000/);ok('bouton bloqué',await pump.isDisabled('#f-ok'));await pump.click('#f-min');
await pump.fill('#f-m','200000');await attend('au-dessus du budget',()=>txt(pump,'#f-non'),/mise maximum est de 100 000/);
await pump.fill('#f-m','40000');await pump.click('#f-ok');await attend('grosse mise à confirmer',()=>txt(pump,'#f-ok'),/Confirmer 40 000/);await pump.fill('#f-m','4000');
let t0=Date.now();await pump.click('#f-ok');await toast(pump,'enchère ouverte',/Enchère ouverte : tu es en tête sur .* à 4 000 €/);ok('on reste sur les disponibles',await pump.getAttribute('#e-vues [data-v=libres]','aria-pressed')==='true'&&await pump.locator('.sous').count()===0);console.log('     durée d’une mise',Date.now()-t0,'ms');
await v.goto(U+'#coureurs');await v.fill('#c-q',nom(A));await attend('liste : aux enchères',()=>txt(v,'#c-tb'),/Aux enchères/);await v.goto(U+'#encheres');await liste(max,'cours');await max.screenshot({path:SORTIE+'/pc.png'});await attend('visible chez les autres',()=>rangee(max,A),/4 000 (24 h 00|23 h 59) Pump/);await attend('engagé',()=>txt(pump,'#e-moi'),/4 000 €.*20 \/ 30/);
await liste(pump,'miennes');await ouvre(pump,A);ok('pas de surenchère sur soi',!await pump.isVisible('#f-form')&&/en tête/.test(await txt(pump,'#f-info')));
await ouvre(max,A);await max.keyboard.press('Enter');await toast(max,'surenchère au clavier',/en tête sur .* 4 500/);await toast(pump,'prévenu',/Max passe devant toi/);await attend('pastille',()=>txt(pump,'#n3 i'),/1/);
await attend('argent libéré',()=>txt(pump,'#e-moi'),/0 €.*19 \/ 30/);await pump.screenshot({path:SORTIE+'/miennes.png'});
// 30 coureurs : Max en a 29 + 1 enchère
await liste(max,'libres');await ouvre(max,B);await attend('effectif complet',()=>txt(max,'#f-non'),/Effectif complet : 29/);
// Enchère qui bouge pendant qu'on regarde
await max.fill('#e-q','');await ouvre(pump,A);await patch('public/encheres',[`l.\`${id(A)}\`.m`,'e.j2.s'],{l:V({[id(A)]:{m:6000}}),e:V({j2:{s:6000}})});await attend('dépassé pendant la saisie',()=>txt(pump,'#f-non'),/minimum est de 6 500/);await pump.click('#f-min');await pump.click('#f-ok');await toast(pump,'reprise',/en tête .* 6 500/);
// Sans réseau
await liste(pump,'libres');await ouvre(pump,B);await pump.context().setOffline(true);await pump.click('#f-ok');await attend('hors ligne',()=>txt(pump,'#f-err'),/Pas de connexion/);await pump.context().setOffline(false);await pump.click('#f-ok');await toast(pump,'deuxième coureur',/en tête/);
// Admin : retirer une mise
await liste(chef,'cours');await ouvre(chef,A);await chef.click('#f-retirer');await accord(chef);await toast(chef,'mise retirée',/Max reprend la tête .* 6 000|Max reprend la tête .* 4 500/);

// Fin du délai : B gagné par Pump, 1 saison par défaut ; A gagné par Max, 2 saisons
await chef.close();await vieillir(id(B),25);await vieillir(id(A),25);
await attend('choix du contrat affiché',()=>txt(pump,'#e-choix'),/est à toi !.*(22 h 59|23 h 00).*1 saison.*2 saisons/);await pump.screenshot({path:SORTIE+'/choix.png'});
await v.goto(U+'#effectifs');await attend('déduit sans admin connecté',()=>txt(v,'#rb'),/Budget total 96 000 € · 19 coureurs/);
await max.click('#e-choix [data-s="3"]');await attend('2 saisons à confirmer',()=>txt(max,'#e-choix'),/Confirmer : payer 4 000/);await max.click('#e-choix [data-s="3"]');await toast(max,'2 saisons',/signe jusqu’en S17/);
await attend('contrat choisi : dans l’effectif, salaire déduit',()=>txt(v,'#rb'),/Budget total 89\d \d00 € · 30 coureurs/);
await vieillir(id(B),49);await attend('sans réponse : choix fermé',()=>pump.locator('.gagne').count().then(String),/^0$/);await attend('… et coureur dans l’effectif',()=>txt(v,'#rb'),/Budget total 96 000 € · 20 coureurs/);
// Un admin revient : tout est versé et inscrit dans l'historique
const chef2=await page();await chef2.goto(U+'#suivi');await chef2.fill('#a-mail','chef@x.fr');await chef2.fill('#a-mdp','motdepasse1');await chef2.click('#a-entrer');await chef2.waitForSelector('#bord:visible');
await attend('historique',()=>txt(chef2,'#log'),new RegExp(`Enchères → .*Enchères → `));await attend('versé',async()=>JSON.stringify((await doc('prive/etat')).r[id(B)]),/\["j1",2\]/);ok('2 saisons versées',(await doc('prive/etat')).r[id(A)]?.[1]===3);ok('plus rien d’engagé',JSON.stringify((await doc('public/encheres')).e)===JSON.stringify({j1:{n:0,s:0},j2:{n:0,s:0},j3:{n:0,s:0}})||Object.values((await doc('public/encheres')).e).every(x=>!x.n&&!x.s));
await liste(v.url()&&max,'finies');await attend('liste des remportées',()=>txt(max,'#e-tb'),/Pump/);
// Annuler une victoire, puis un transfert, puis remise à zéro
const li=chef2.locator('#log li',{hasText:nom(B)}).locator('button');await li.click();await li.click();await attend('victoire annulée',()=>txt(chef2,'#msg'),/de nouveau sans équipe, 4 000 € rendus à Pump/);
await chef2.fill('#q',nom(COUREURS.find(r=>id(r)===pas[0])));await chef2.click('#sug button >> nth=0');await chef2.selectOption('#to',{label:'Leo'});await chef2.fill('#amt','1000');await chef2.click('#go');await attend('transfert pendant les enchères',()=>txt(chef2,'#msg'),/Pump → Leo/);
await liste(pump,'libres');await ouvre(pump,C);await pump.click('#f-ok');await toast(pump,'encore une',/en tête/);
await chef2.click('#n3');await chef2.click('#e-admin>summary');await chef2.click('#g-clore');await accord(chef2);await toast(chef2,'clôture',/clôturées/);await pump.fill('#e-q','');await ouvre(pump,X1);ok('plus d’ouverture',!await pump.isVisible('#f-form'));await chef2.click('#g-rouvrir');await toast(chef2,'réouverture',/rouvertes/);
// Charge : 300 enchères, 250 à verser d'un coup, puis remise à zéro
{const L=libres.slice(20,320),l={};L.forEach((r,k)=>l[id(r)]={t:'j3',m:r[3],at:new Date(Date.now()-(k%23)*H-6e5),p:{j3:r[3],...(k%5?{}:{j1:r[3]-500})}});await patch('public/encheres',['l'],{l:V(l)});
const m=await page(tel);t0=Date.now();await m.goto(U+'#encheres');await m.waitForSelector('#e-tb tr:nth-child(300)',{state:'attached'});console.log('     ouverture avec 300 enchères',Date.now()-t0,'ms');
const cdp=await m.context().newCDPSession(m);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
console.log('     tri par note, téléphone 4× plus lent',await m.evaluate(async()=>{const t=performance.now();document.querySelector('#e-hd [data-c=MON]').click();document.body.offsetHeight;const a=performance.now()-t;await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));return Math.round(a)+' ms, affiché '+Math.round(performance.now()-t)+' ms'}));
await m.waitForSelector('#e-tb tr:nth-child(300)',{state:'attached'});const o=await m.evaluate(()=>[...document.querySelectorAll('#e-tb tr')].map(r=>+r.children[5].textContent));ok('tri par montagne',o.length===300&&o.every((x,i)=>!i||o[i-1]>=x),o.slice(0,9));
await m.screenshot({path:SORTIE+'/tri.png'});await m.click('#e-dett');await m.fill('#e-mMON','75');ok('filtre par note',await m.evaluate(()=>{const r=[...document.querySelectorAll('#e-tb tr')];return r.length>0&&r.length<300&&r.every(x=>+x.children[5].textContent>=75)}));await m.screenshot({path:SORTIE+'/filtre.png'});await m.click('#e-raz');ok('filtres vidés',/300/.test(await txt(m,'#e-vues [data-v=cours]')));ok('pas de débordement',await m.evaluate(()=>document.documentElement.scrollWidth)<=390);
for(const k of Object.keys(l).slice(0,250))l[k].at=new Date(Date.now()-60*H);await patch('public/encheres',['l'],{l:V(l)});t0=Date.now();await attend('250 enchères versées d’un coup',async()=>String(Object.keys((await doc('public/encheres')).l).length),/^50$/);console.log('     versement',Date.now()-t0,'ms')}
await chef2.click('#g-zero');await attend('texte de remise à zéro',()=>txt(chef2,'#o-texte'),/50 enchères en cours et \d+ remportées/);await chef2.screenshot({path:SORTIE+'/zero.png'});await accord(chef2);await toast(chef2,'remise à zéro',/toutes les enchères sont effacées/);
{const e=await doc('prive/etat'),x=await doc('public/encheres');const att={...depart.r,[pas[0]]:['j3',depart.r[pas[0]][1]]};ok('enchères annulées, transfert gardé',JSON.stringify(Object.entries(e.r).sort())===JSON.stringify(Object.entries(att).sort())&&e.t.j1.b===101000&&e.t.j2.b===900000&&e.t.j3.b===499000,JSON.stringify(e.t));ok('enchères vides',!Object.keys(x.l).length&&!x.on);const M=[];let s='';do{const r=await(await fetch(FS+'mouvements?pageSize=100&pageToken='+s,own)).json();M.push(...r.documents||[]);s=r.nextPageToken||''}while(s);ok('historique : seul le transfert reste',M.length>250&&M.filter(d=>!d.fields.x).length===1,M.filter(d=>!d.fields.x).length)}
await attend('joueurs prévenus',()=>txt(pump,'#e-etat'),/pas encore lancées/);
}catch(e){console.log('ARRÊT',e.stack.slice(0,900));bad++}
console.log(bad?bad+' problème(s)':'TOUT PASSE');await b.close();process.exit(bad?1:0);
