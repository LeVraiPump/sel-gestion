// Chaque texte du site a sa traduction anglaise, avec les mêmes valeurs à insérer.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'fs';import path from 'path';
import {EN} from '../js/en.js';import {cle} from '../js/langue.js';import {NOTES,PROFILS} from '../js/commun.js';
const R=path.resolve(import.meta.dirname,'..');
// Lit un gabarit à partir de son guillemet inversé : texte avec {0}, {1}… et position de fin. Les gabarits emboîtés sont sautés.
function gabarit(s,i){
 let t='',n=0;for(i++;s[i]!=='`';i++){
  if(s[i]==='\\'){t+=s[++i];continue}
  if(s[i]==='$'&&s[i+1]==='{'){t+=`{${n++}}`;i=code(s,i+2);continue}
  t+=s[i];
 }
 return[t,i];
}
function code(s,i){for(let p=1;;i++){const c=s[i];if(c==='`')i=gabarit(s,i)[1];else if(c==="'"||c==='"'){for(i++;s[i]!==c;i++)if(s[i]==='\\')i++}else if(c==='{')p++;else if(c==='}'&&!--p)return i}}
const textes=new Map([...Object.keys(PROFILS),...NOTES.map(n=>n[0])].map(p=>[p,'commun.js']));
for(const f of fs.readdirSync(R+'/js').filter(f=>f!=='langue.js'&&f!=='en.js')){const s=fs.readFileSync(R+'/js/'+f,'utf8');for(const m of s.matchAll(/(?<![\w$.])(?:T|texte)`/g))textes.set(cle(gabarit(s,m.index+m[0].length-1)[0]),f)}
const html=fs.readFileSync(R+'/index.html','utf8').replace(/<(script|svg)\b.*?<\/\1>/gs,'');
const entites=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const page=[...html.matchAll(/>([^<]+)</g),...html.matchAll(/ (?:placeholder|aria-label|title)="([^"]+)"/g),...html.matchAll(/name="description" content="([^"]+)"/g)].map(m=>cle(entites(m[1]))).filter(t=>/\p{L}{2}/u.test(t));
for(const t of page)textes.set(t,'index.html');
// Identiques dans les deux langues.
const PAREILS=new Set(['Saisons en Ligne','Discord','effectifs-depart.json','Admin','Admins']);
test('tous les textes sont traduits',()=>{const L=[...textes].filter(([t])=>!(t in EN)&&!PAREILS.has(t)).map(([t,f])=>f+' : '+t);assert.deepEqual(L,[])});
test('les valeurs à insérer existent',()=>{for(const[fr,en]of Object.entries(EN))for(const x of en.match(/\{\d+\}/g)||[])assert.ok(fr.includes(x),fr+' → '+en)});
test('pas de traduction pour un texte disparu',()=>{
 // « 8 000 € » est écrit dans la page, puis remplacé par la valeur réglée.
 const AUTRES=['8 000 €'];
 assert.deepEqual(Object.keys(EN).filter(t=>!textes.has(t)&&!AUTRES.includes(t)),[]);
});
