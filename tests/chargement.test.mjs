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
 };suivre('js/app.js');vus.delete('js/app.js');
 assert.deepEqual([...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m=>m[1]).sort(),[...vus].sort());
});
