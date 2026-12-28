// Parcours complet dans un navigateur, sur les émulateurs Firebase. DEPART = chemin du fichier effectifs-depart.json (hors dépôt). CDB (facultatif) = une base .cdb du jeu.
import {surveiller} from './contraste.mjs';
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(import.meta.dirname,'..'),SORTIE=process.env.CAPTURES||fs.mkdtempSync('/tmp/sel-'),DEPART=process.env.DEPART,PORT=5055,U=`http://127.0.0.1:${PORT}/`,P='demo-sel';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(p)]||'text/plain'});r.end(p.endsWith('js/config.js')?`export const config={apiKey:'x',projectId:'${P}',authDomain:'x',appId:'1'};export const emulateurs={firestore:8085,auth:9099}`:fs.readFileSync(p))}).listen(PORT);
const own={headers:{Authorization:'Bearer owner','content-type':'application/json'}},FS=`http://127.0.0.1:8085/v1/projects/${P}/databases/(default)/documents/`,AU=`http://127.0.0.1:9099/`;
await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${P}/databases/(default)/documents`,{method:'DELETE'});await fetch(AU+`emulator/v1/projects/${P}/accounts`,{method:'DELETE',...own});
console.log('seed owner',(await fetch(FS+'admins/chef@x.fr',{method:'PATCH',...own,body:JSON.stringify({fields:{role:{stringValue:'owner'}}})})).status);
const b=await chromium.launch();let bad=0;const ok=(l,c,d='')=>{console.log(c?'ok  ':'RATÉ',l,c?'':d);if(!c)bad++};
const page=async(o={})=>{const c=await b.newContext({viewport:{width:1280,height:900},...o});await c.route(/fonts\.g/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.log('ERREUR PAGE',e.message);bad++});p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|fonts/.test(m.text()))console.log('console',m.text().slice(0,200))});return surveiller(p,ok)};
const txt=(p,s)=>p.locator(s).innerText(),msg=async(p,re)=>{try{await p.waitForFunction(([s])=>new RegExp(s).test(document.getElementById('msg').textContent),[re.source]);return true}catch{return false}};
const oob=async m=>(await(await fetch(AU+`emulator/v1/projects/${P}/oobCodes`,own)).json()).oobCodes.filter(o=>o.email===m).at(-1);
const creer=async(p,m)=>{await p.goto(U+'#suivi');await p.fill('#a-mail',m);await p.fill('#a-mdp','motdepasse1');await p.click('#a-creer');await p.waitForSelector('#a-verifier:visible');await p.click('#a-verifie');ok(m+' non confirmé bloqué',await msg(p,/pas encore confirmée/));await fetch((await oob(m)).oobLink);await p.click('#a-verifie')};
try{
const j=await page();await j.goto(U+'#coureurs');ok('coureurs : 590',/^590 /.test(await txt(j,'#c-n')));await j.click('#c-pre button >> nth=0');ok('profil grimpeur',+(await txt(j,'#c-n')).split(' ')[0]<590);await j.click('#c-reset');
await j.click('#n2');await j.waitForFunction(()=>/bientôt/.test(document.getElementById('v2msg').textContent));ok('effectifs vides annoncés',true);
const a=await page();await creer(a,'chef@x.fr');await a.waitForSelector('#depart:visible');
await a.setInputFiles('#fichier',DEPART);ok('chargement départ',await msg(a,/en service/));
await a.waitForSelector('#bord:visible');ok('147 sous contrat',await txt(a,'#s1')==='147',await txt(a,'#s1'));
await j.waitForSelector('#rn tr');ok('joueur voit en direct',await j.locator('#rn tr').count()===161,await j.locator('#rn tr').count());ok('noms non cliquables',await j.locator('#rn button:not(.ep,.inf)').count()===0);
const ligne=(p,n)=>p.evaluate(n=>{const i=[...document.querySelectorAll('#rn tr')].findIndex(r=>r.classList.contains('t')&&r.textContent===n);return document.querySelectorAll('#rb tr')[i].textContent.replace(/\s/g,' ')},n);
const attend=async(l,n,re)=>{let t;for(let k=0;k<30;k++){t=await ligne(j,n);if(re.test(t))break;await j.waitForTimeout(100)}ok(l,re.test(t),t)};
await j.click('#n0');ok('liste : contrats en direct',/147 sous contrat, 443 sans équipe/.test(await txt(j,'#c-intro')),await txt(j,'#c-intro'));await j.selectOption('#c-own',{label:'Pump'});ok('liste filtrée par équipe',/^12 /.test(await txt(j,'#c-n')),await txt(j,'#c-n'));await j.selectOption('#c-own','-');ok('sans équipe',/^443 /.test(await txt(j,'#c-n')));await j.click('#c-reset');
{const fins=()=>j.evaluate(()=>[...document.querySelectorAll('#c-tb tr')].map(r=>r.children[2].textContent)),D0=Object.values(JSON.parse(fs.readFileSync(DEPART)).r),s16=D0.filter(c=>c[1]===2).length;await j.selectOption('#c-fin','2');let f=await fins();ok('filtre fin S16',f.length===s16&&f.every(x=>x==='S16'),f.length+'/'+s16);await j.selectOption('#c-fin','0');ok('filtre sans contrat',(await fins()).length===443);await j.click('#c-reset');for(const[sens,un,deux]of[['croissant','S16','S17'],['décroissant','S17','S16']]){await j.click('#c-hd [data-c=ct]');f=await fins();ok('tri fin de contrat '+sens,f[0]===un&&f[146]===deux&&f[147]==='–',f[0]+f[146]+f[147])}}
await j.screenshot({path:SORTIE+'/liste.png'});await j.click('#n2');
await attend('budget public au départ','Pump',/ · Budget total 1 055 460 € · 12 coureurs/);await j.screenshot({path:SORTIE+'/'+'j.png'});
// ancien document public, sans budgets : le site marche, puis un admin le complète tout seul
{const u=FS+'public/effectifs',d=await(await fetch(u,own)).json();delete d.fields.b;await fetch(u,{method:'PATCH',...own,body:JSON.stringify({fields:d.fields})});const v=await page();await v.goto(U+'#effectifs');await v.waitForSelector('#rn tr');ok('ancien format lisible',/coureurs/.test(await v.innerText('#rb')));await attend('budgets complétés par un admin','max',/ · Budget total 1 178 600 €/)}
// deuxième admin, refusé puis ajouté en direct
const c=await page();await creer(c,'adj@x.fr');await c.waitForSelector('#a-refuse:visible');ok('non admin refusé',true);
await a.fill('#na','ADJ@x.fr');await a.click('#newa button');ok('admin ajouté',await msg(a,/adj@x.fr est admin/));await c.waitForSelector('#bord:visible');ok('accès ouvert tout seul',true);ok('adjoint ne gère pas les admins',!await c.isVisible('#chef'));
// adresse confirmée ailleurs, puis page rechargée : l'accès s'affiche sans bouton à toucher ni erreur
{const d=await page();await d.goto(U+'#suivi');await d.fill('#a-mail','rec@x.fr');await d.fill('#a-mdp','motdepasse1');await d.click('#a-creer');await d.waitForSelector('#a-verifier:visible');await fetch((await oob('rec@x.fr')).oobLink);
await d.reload();await d.waitForSelector('#a-refuse:visible');await d.waitForTimeout(500);ok('adresse confirmée puis page rechargée',await txt(d,'#msg')==='',await txt(d,'#msg'));await d.context().close()}
// transfert
const mv=async(p,n,t,m,{swap,ext,ext2,prep}={})=>{await p.fill('#q',n);await p.click('#sug button >> nth=0');await p.selectOption('#to',{label:t});if(ext)await p.check('#ext');if(swap!=null){await p.selectOption('#swap',{index:swap});if(ext2)await p.check('#ext2')}await p.fill('#amt',m);if(!prep)await p.click('#go')};
const rang=(p,n)=>p.evaluate(n=>[...document.querySelectorAll('#tb [data-t]')].find(b=>(b.querySelector('small')||b).textContent.trim()===n).dataset.t,n),bud=async(p,n)=>(await p.locator(`#tb .bud[data-b="${await rang(p,n)}"]`).locator('..').innerText()).replace(/[^\d-]/g,'');
const caisse=async(p,n,m,signe,motif='')=>{await p.click(`#tb .bud[data-b="${await rang(p,n)}"]`);await p.fill('#bu-m',m);await p.fill('#bu-c',motif);await p.click(`#bu [value="${signe}"]`)};
await mv(a,'pogacar','Pump','700 000',{ext:true});ok('transfert + prolongation',await msg(a,/Pogacar.*max → Pump, fin S17 · 700.000 € · prolongé, 157.000 €/),await txt(a,'#msg'));
ok('budgets',await bud(a,'Pump')==='198460'&&await bud(a,'max')==='1878600',await bud(a,'Pump')+' '+await bud(a,'max'));
await j.waitForFunction(()=>{const r=[...document.querySelectorAll('#rn tr')];const i=r.findIndex(x=>/Pogacar/.test(x.textContent));let k=i;while(!r[k].classList.contains('t'))k--;return r[k].textContent==='Pump'});ok('joueur voit Pogacar chez Pump',true);
await c.waitForFunction(()=>/Pogacar/.test(document.getElementById('log').textContent));ok('historique replié',!await c.locator('#log').isVisible());for(const p of[a,c])await p.click('#histo>summary');ok('auteur affiché',/· chef/.test(await txt(c,'#log')),await txt(c,'#log'));
await mv(c,'pogacar','Rizzy','900 000');ok('refus budget',await msg(c,/n’a pas le budget/));
await attend('budget acheteur en direct','Pump',/ · Budget total 198 460 € · 13/);await attend('budget vendeur en direct','max',/ · Budget total 1 878 600 €/);
// achats simultanés : 1 seul des deux gros achats de Pump doit passer
const N=await a.evaluate(async()=>{const m=await import('/vendor/firebase.js');return 1});
const deux=await a.evaluate(()=>[...document.querySelectorAll('#tb tr')].length);
const noms=JSON.parse(fs.readFileSync(DEPART)),D=(await import(ROOT+'/js/donnees.js')).COUREURS;const de=(t,k)=>D.find(r=>String(r[0])===Object.entries(noms.r).filter(([i,x])=>x[0]===t&&i!=='6777')[k][0])[1];
const x1=de('j04',0),x2=de('j07',0);
console.log(x1,x2);await mv(a,x1,'Pump','100 000',{prep:1});await mv(c,x2,'Pump','100 000',{prep:1});await Promise.all([a.click('#go'),c.click('#go')]);await a.waitForTimeout(2500);const bp=+await bud(a,'Pump');ok('achats simultanés : un seul passe',bp===98460,bp+' | '+await txt(a,'#msg')+' | '+await txt(c,'#msg'));
// annuler : vendeur a dépensé -> négatif
await caisse(a,'max','99 000 000','-');await a.waitForFunction(()=>/au maximum/.test(document.getElementById('bu-err').textContent));ok('budget : jamais sous zéro',await a.isVisible('#bu'));await a.screenshot({path:SORTIE+'/budget.png'});await a.click('#bu-non');
await caisse(a,'max','1 877 600','-','Amende <b>');ok('budget modifié',await msg(a,/ : − 1.877.600 €, soit 1.000 €/),await txt(a,'#msg'));ok('fenêtre du budget fermée',!await a.isVisible('#bu'));
await c.click('#l-vues [data-v=budgets]');await c.waitForFunction(()=>/Amende <b>/.test(document.getElementById('log').textContent)&&!/Pogacar/.test(document.getElementById('log').textContent));ok('historique des budgets',await c.locator('#log li').count()===1&&/max.* : budget − 1.877.600 € · 1.878.600 € → 1.000 € · Amende/.test((await txt(c,'#log')).replace(/\s/g,' ')),await txt(c,'#log'));await c.locator('#histo').screenshot({path:SORTIE+'/budgets.png'});await c.click('#l-vues [data-v=tous]');
await attend('budget retiré visible par tous','max',/ · Budget total 1 000 €/);
const bt=c.locator('#log li',{hasText:'Pogacar'}).locator('button:not(.inf)');await bt.click();await bt.click();{const t0=Date.now(),r=await msg(c,/Pogacar.* revient à max.*négatif/);const t=await txt(c,'#msg');console.log('Durée annulation',Date.now()-t0,'ms',JSON.stringify(t.match(/\((.)699(.)000/)?.slice(1).map(x=>x.charCodeAt())));ok('annulation avec négatif',r&&/699.000/.test(t),t)}
await j.waitForFunction(()=>{const r=[...document.querySelectorAll('#rn tr')];let k=r.findIndex(x=>/Pogacar/.test(x.textContent));while(!r[k].classList.contains('t'))k--;return r[k].textContent==='max'});ok('joueur voit le retour',true);
await attend('budget négatif en direct','max',/ · Budget total -699 000 €/);await a.waitForFunction(()=>/Annulé le/.test(document.getElementById('log').textContent));ok('annulation signée',/Annulé le .* · adj/.test(await txt(a,'#log')));
// le changement de budget s'annule, même après d'autres mouvements
{const l=a.locator('#log li',{hasText:'Amende'}).locator('button');await l.click();await l.click();ok('budget rendu',await msg(a,/budget de .* ramené à 1.178.600 €/),await txt(a,'#msg'))}
// nombre d'équipes : ajout, retrait, annulation du retrait
{ok('14 équipes',await txt(a,'#q-n')==='14');const nb=n=>a.waitForFunction(n=>document.getElementById('q-n').textContent===n,n).then(()=>true,()=>false);await a.click('#q-plus');ok('équipe ajoutée',await msg(a,/Équipe 15 est ajoutée/)&&await nb('15'));await caisse(a,'Équipe 15','50000','+');ok('budget donné',await msg(a,/\+ 50.000 €, soit 50.000 €/),await txt(a,'#msg'));
await a.click('#q-moins');const o=await a.evaluate(()=>[...document.querySelectorAll('#q-t option')].map(o=>[o.textContent,o.disabled]));ok('seule l’équipe vide peut partir',o.filter(x=>!x[1]).map(x=>x[0])+''==='Choisir,Équipe 15'&&o.some(x=>/· \d+ coureurs$/.test(x[0])),JSON.stringify(o));ok('rien de choisi, rien de retiré',await a.isDisabled('#q-oui'));
await a.selectOption('#q-t',{label:'Équipe 15'});await a.screenshot({path:SORTIE+'/retrait.png'});await a.click('#q-oui');ok('équipe retirée',await msg(a,/Équipe 15 est retirée/)&&await nb('14'));
const l=a.locator('#log li',{hasText:'équipe retirée'}).locator('button');await l.click();await l.click();ok('équipe de retour',await msg(a,/Équipe 15 est de retour/)&&await nb('15')&&await bud(a,'Équipe 15')==='50000');await a.click('#q-moins');await a.selectOption('#q-t',{label:'Équipe 15'});await a.click('#q-oui');await nb('14')}
// ce que le joueur reçoit réellement
const fuite=await j.evaluate(async()=>{const m=await import('/vendor/firebase.js'),d=m.getFirestore(),r=[];for(const p of['prive/etat','admins/chef@x.fr'])await new Promise(z=>m.onSnapshot(m.doc(d,p),()=>{r.push(p);z()},()=>z()));await new Promise(z=>m.onSnapshot(m.collection(d,'mouvements'),()=>{r.push('mvt');z()},()=>z()));return r});ok('rien de privé lisible par un joueur',!fuite.length,fuite+'');
// clic effectifs -> suivi, échange
await a.click('#n2');await a.locator('#rn button',{hasText:'Pogacar'}).click();ok('clic effectif → formulaire',await a.isVisible('#f')&&/Pogacar/.test(await a.inputValue('#q')));await a.screenshot({path:SORTIE+'/'+'a.png'});
await a.selectOption('#to',{label:'Yanou'});await a.selectOption('#swap',{index:1});await a.fill('#amt','1000');await a.click('#go');ok('échange',await msg(a,/en échange de/),await txt(a,'#msg'));
// export vers PCM : réglages préremplis, enregistrés pour tous les admins, jamais publics
{const l=p=>p.locator('#p-equipes li',{hasText:'Pump'});ok('pcm : 14 équipes préremplies',await a.locator('#p-equipes li').count()===14&&await l(a).locator('[data-k=id]').inputValue()==='6'&&!await a.isDisabled('#p-go'),await txt(a,'#p-info'));
await l(a).locator('[data-k=nom]').fill("L'équipe d'essai");await l(a).locator('[data-k=nom]').blur();ok('pcm : nom enregistré',await msg(a,/Réglage PCM de Pump enregistré/),await txt(a,'#msg'));
await c.waitForFunction(()=>[...document.querySelectorAll('#p-equipes input')].some(i=>i.value==="L'équipe d'essai"));ok('pcm : autre admin à jour',true);
await l(a).locator('[data-k=tag]').fill('x');await l(a).locator('[data-k=tag]').blur();ok('pcm : maillot refusé',await msg(a,/2 ou 3 lettres/)&&await l(a).locator('[data-k=tag]').inputValue()==='fdj',await txt(a,'#msg'));
await l(a).locator('[data-k=id]').fill('1');await l(a).locator('[data-k=id]').blur();await a.waitForFunction(()=>document.getElementById('p-go').disabled);ok('pcm : ID en double signalé',/même ID/.test(await txt(a,'#p-info')));
await l(a).locator('[data-k=id]').fill('6');await l(a).locator('[data-k=id]').blur();await a.waitForFunction(()=>!document.getElementById('p-go').disabled);
const [d]=await Promise.all([a.waitForEvent('download'),a.evaluate(()=>document.getElementById('p-sql').click())]),s=fs.readFileSync(await d.path(),'utf8');ok('pcm : script téléchargé',/L''équipe d''essai/.test(s)&&s.match(/UPDATE DYN_team/g).length===14,s.slice(0,300));
if(process.env.CDB){const [f]=await Promise.all([a.waitForEvent('download'),a.setInputFiles('#p-fichier',process.env.CDB).then(()=>a.click('#p-rappel [value=oui]'))]);await f.saveAs(SORTIE+'/maj.cdb');ok('pcm : .cdb à jour',await msg(a,/changé d’équipe/)&&/-maj\.cdb$/.test(f.suggestedFilename()),await txt(a,'#msg'))}
await a.setInputFiles('#p-fichier',{name:'x.cdb',mimeType:'application/octet-stream',buffer:Buffer.from('rien')});ok('pcm : mauvais fichier refusé',await msg(a,/pas une base .cdb/),await txt(a,'#msg'));
const pub=await(await fetch(FS+'public/effectifs',own)).text();ok('pcm : seul le nom de l’équipe est public',/essai/.test(pub)&&!/"(tag|pcm)"/.test(pub));await a.locator('#pcm').screenshot({path:SORTIE+'/pcm.png'})}
// retrait admin en direct + déconnexion
await a.locator('#admins li',{hasText:'adj@x.fr'}).locator('button').click();await c.waitForSelector('#a-refuse:visible');ok('retrait admin immédiat',!await c.isVisible('#bord')&&(await c.locator('#tb').innerText())==='');
await a.locator('#compte .sortir').click();await a.waitForSelector('#a-dehors:visible');await a.waitForTimeout(500);ok('déconnexion propre',!await a.isVisible('#bord')&&!await a.isVisible('#chef')&&await txt(a,'#msg')==='',await txt(a,'#msg'));await a.screenshot({path:SORTIE+'/'+'login.png'});
await a.fill('#a-mail','chef@x.fr');await a.fill('#a-mdp','mauvaismdp');await a.click('#a-entrer');ok('mauvais mdp',await msg(a,/incorrect/),await txt(a,'#msg'));await a.fill('#a-mdp','motdepasse1');await a.click('#a-entrer');await a.waitForSelector('#bord:visible');ok('reconnexion',true);
// jeton Google (sans la fenêtre)
await c.evaluate(async()=>{const m=await import('/vendor/firebase.js');await m.signOut(m.getAuth());await m.signInWithCredential(m.getAuth(),m.GoogleAuthProvider.credential(JSON.stringify({sub:'g1',email:'chef@x.fr',email_verified:true,name:'Chef G'})))});await c.waitForSelector('#bord:visible');ok('compte Google reconnu',true);
// mobile
const m=await page({viewport:{width:390,height:844}});for(const h of['encheres','coureurs','effectifs','suivi']){await m.goto(U+'#'+h);if(h==='effectifs')await m.waitForSelector('#rn tr');else await m.waitForTimeout(400);const w=await m.evaluate(()=>document.documentElement.scrollWidth);ok('mobile '+h,w<=390,w);await m.screenshot({path:SORTIE+'/'+`m-${h}.png`})}
await a.setViewportSize({width:390,height:844});await a.waitForTimeout(300);ok('mobile admin',await a.evaluate(()=>document.documentElement.scrollWidth)<=390);await a.screenshot({path:SORTIE+'/'+'m-admin.png',fullPage:true});
}catch(e){console.log('ARRÊT',e.message.slice(0,600));bad++}
console.log(bad?bad+' problème(s)':'TOUT PASSE');await b.close();process.exit(bad?1:0);
