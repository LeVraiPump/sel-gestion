// Fabrique la version d'essai : tout le site dans un seul fichier HTML, sans Internet ni Firebase.
// node demo/construire.mjs <effectifs.json> <sortie.html>   (effectifs.json : même format que effectifs-depart.json, hors dépôt)
import {build} from 'esbuild';import fs from 'fs';import path from 'path';
const [,,DEPART,SORTIE]=process.argv,ici=import.meta.dirname,R=path.join(ici,'..'),depart=JSON.parse(fs.readFileSync(DEPART));
const equipes=Object.entries(depart.t).sort((a,b)=>a[1].n.localeCompare(b[1].n,'fr')),pump=equipes.find(e=>e[1].n==='Pump')?.[0];
const comptes=[{mail:'toi@essai',n:pump?'Admin et manager Pump':'Admin',t:pump},...equipes.filter(e=>e[0]!==pump).map(([t,e])=>({mail:t+'@essai',n:'Manager '+e.n,t})),{mail:'nouveau@essai',n:'Nouveau joueur, pas encore titulaire'}];
const o=await build({stdin:{contents:"import './js/app.js';import './demo/barre.js';",resolveDir:R},bundle:true,minify:true,format:'esm',target:'es2022',write:false,charset:'utf8',plugins:[{name:'essai',setup(b){b.onResolve({filter:/vendor\/firebase\.js$/},()=>({path:path.join(ici,'firebase.js')}));b.onLoad({filter:/js[\\/]config\.js$/},()=>({contents:'export const config={},emulateurs=null'}))}}]});
const js=x=>x.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
const html=fs.readFileSync(path.join(R,'index.html'),'utf8').replace(/<link rel="modulepreload"[^>]*>/g,'').replace('<link rel="stylesheet" href="style.css">',()=>`<style>${fs.readFileSync(path.join(R,'style.css'),'utf8')}</style>`).replace("<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})</script>",'').replace('<title>','<title>Essai · ').replace(/<script type="module" src="js\/app\.js"><\/script>/,()=>`<script>globalThis.ESSAI=${js(JSON.stringify({depart,comptes}))}</script><script type="module">${js(o.outputFiles[0].text)}</script>`);
fs.writeFileSync(SORTIE,html);console.log(SORTIE,Math.round(html.length/1024)+' Ko');
