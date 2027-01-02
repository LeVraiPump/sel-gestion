// Chargement : index.html annonce au navigateur tous les fichiers dont la page a besoin, pour qu'ils arrivent ensemble et non l'un après l'autre.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'fs';import path from 'path';
const R=path.resolve(import.meta.dirname,'..'),html=fs.readFileSync(R+'/index.html','utf8');
// Chargés plus tard, seulement quand ils servent.
const PLUS_TARD=['js/en.js','js/capture.js','js/regles-capture.js','js/cdb.js'];
test('modulepreload : la liste suit les imports',()=>{
 const vus=new Set,suivre=f=>{
  if(vus.has(f)||PLUS_TARD.includes(f))return;vus.add(f);if(f.startsWith('vendor/'))return;
  const s=fs.readFileSync(path.join(R,f),'utf8'),L=[...s.matchAll(/^(?:import|export)\b[^'"`]*?from '(\.[^']+)'/gm)];if(f==='js/app.js')L.push(...s.matchAll(/import\('(\.[^']+)'\)/g));
  for(const m of L)suivre(path.posix.join(path.posix.dirname(f),m[1]));
 };suivre('js/app.js');
 assert.deepEqual([...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m=>m[1]).sort(),[...vus].sort());
});
test('rien d’importé sans être utilisé',()=>{
 const L=[];for(const f of fs.readdirSync(R+'/js')){const s=fs.readFileSync(path.join(R,'js',f),'utf8');for(const m of s.matchAll(/^import \{([^}]+)\}/gm))for(const x of m[1].split(',')){const n=x.trim().split(' as ').pop();if(s.split(new RegExp('(?<![\\p{L}\\w$])'+n.replace('$','\\$')+'(?![\\p{L}\\w$])','u')).length<3)L.push(f+' : '+n)}}
 assert.deepEqual(L,[]);
});
// Safari : un await en dehors d'une fonction, dans des fichiers importés plusieurs fois, laisse une partie du site non chargée
// (« Cannot access … before initialization »). C'était la cause des enchères et de la connexion bloquées sur iPhone, le 2 janvier 2027.
test('pas d’await en dehors d’une fonction',async()=>{
 const {transform}=await import('esbuild');
 for(const f of ['vendor/firebase.js',...fs.readdirSync(R+'/js').map(f=>'js/'+f)])await assert.doesNotReject(transform(fs.readFileSync(path.join(R,f),'utf8'),{format:'esm',target:'es2022',supported:{'top-level-await':false},logLevel:'silent'}),f);
});
