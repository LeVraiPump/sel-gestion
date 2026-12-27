// Un simple rechargement montre toujours la dernière version du site.
// GitHub Pages autorise le navigateur à garder chaque fichier 10 minutes. Ici, on lui fait d'abord demander si le fichier a changé :
// sinon la copie gardée sert, sans rien retélécharger. Aucun fichier n'est stocké ici, il n'y a donc rien à modifier à chaque mise à jour.
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{
 const q=e.request;
 if(q.method!=='GET'||!q.url.startsWith(registration.scope))return;
 e.respondWith(fetch(q,{cache:'no-cache'}).then(r=>{
  if(!r.ok)return r;
  // Sans cet en-tête, Chrome reprend les fichiers de sa mémoire vive au rechargement, sans passer par ici.
  const h=new Headers(r.headers);h.set('cache-control','no-cache');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});
 // Vérification impossible (connexion coupée) : comportement habituel du navigateur.
 }).catch(()=>fetch(q)));
});
