// Fiche des coureurs : tout nom de coureur affiché doit avoir son bouton « i » juste à côté.
export async function fichesPartout(p,ok,l){
 const L=await p.evaluate(async()=>{
  const {COUREURS}=await import('./js/donnees.js'),sans=[],W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(W.nextNode()){
   const t=W.currentNode.data,e=W.currentNode.parentElement;if(t.length<5||!e.checkVisibility()||e.closest('script,option,dialog,#toast,#msg,#fiche-c'))continue;
   for(const r of COUREURS)if(t.includes(r[1])&&!e.closest('td,li,div,p,h2,label')?.querySelector(`.inf[data-fiche="${r[0]}"]`))sans.push(r[1]+' dans '+(e.closest('[id]')?.id||'?'));
  }
  return[...new Set(sans)];
 });
 ok('fiche partout : '+l,!L.length,L.slice(0,5).join(' / '));
}
