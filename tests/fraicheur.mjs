// Après une mise en ligne, un simple rechargement montre la nouvelle version. Le serveur imite GitHub Pages : 10 minutes de cache et un etag.
import http from 'http';import fs from 'fs';import path from 'path';import crypto from 'crypto';import {createRequire} from 'module';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(import.meta.dirname,'..'),PORT=5057,U=`http://127.0.0.1:${PORT}/sel-gestion/`,types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
let version=1,envois=0,inchanges=0;
http.createServer((q,r)=>{
 const f=decodeURIComponent(q.url.split('?')[0]).replace('/sel-gestion/','')||'index.html',p=path.join(ROOT,f);if(!fs.existsSync(p)){r.writeHead(404);return r.end()}
 let t=fs.readFileSync(p);
 if(f==='js/config.js')t='export const config=null,emulateurs=null';
 if(f==='index.html')t+=`<!--v${version}--><script>window.vPage=${version}</script>`;
 if(f==='js/commun.js')t+=`\nwindow.vModule=${version};`;
 if(f==='style.css')t+=`\n:root{--v:${version}}`;
 const etag=`"${crypto.createHash('md5').update(t).digest('hex')}"`,h={'content-type':types[path.extname(p)]||'text/plain','cache-control':'max-age=600',etag};
 if(q.headers['if-none-match']===etag){inchanges++;r.writeHead(304,h);return r.end()}
 envois++;r.writeHead(200,h);r.end(t);
}).listen(PORT);
// Pas de route() ici : Playwright couperait le cache du navigateur.
const b=await chromium.launch({args:['--host-resolver-rules=MAP fonts.googleapis.com 127.0.0.1:9']});let bad=0;const ok=(l,c,d='')=>{console.log(c?'ok  ':'RATÉ',l,c?'':d);if(!c)bad++};
const ouvrir=async o=>{const c=await b.newContext(o);const p=await c.newPage();p.on('pageerror',e=>{console.log('ERREUR PAGE',e.message);bad++});await p.goto(U);return p};
const vu=async p=>{await p.waitForFunction(()=>window.vModule);return p.evaluate(()=>[vPage,vModule,+getComputedStyle(document.documentElement).getPropertyValue('--v')].join())};
const sans=await ouvrir({serviceWorkers:'block'}),avec=await ouvrir();
await avec.evaluate(()=>navigator.serviceWorker.ready);await avec.waitForFunction(()=>navigator.serviceWorker.controller);
ok('première visite',await vu(sans)==='1,1,1'&&await vu(avec)==='1,1,1');
await avec.reload();await vu(avec);envois=inchanges=0;await avec.reload();await vu(avec);
ok('rien de retéléchargé sans mise à jour',envois===0&&inchanges>10,`${envois} envois, ${inchanges} inchangés`);
version=2;await sans.reload();const ancien=await vu(sans);ok('sans sw.js, d’anciens fichiers restent (témoin)',ancien!=='2,2,2',ancien);
await avec.reload();let v=await vu(avec);ok('rechargement : page, code et style à jour',v==='2,2,2',v);
version=3;const autre=await avec.context().newPage();await autre.goto(U+'?lang=en');v=await vu(autre);ok('nouvel onglet à jour',v==='3,3,3',v);
await b.close();console.log(bad?bad+' raté(s)':'Tout est bon');process.exit(bad?1:0);
