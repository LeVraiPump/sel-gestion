// Langue du site : français par défaut, anglais au choix. Le choix est lu en tête d'index.html, avant l'affichage.
// Les textes restent écrits en français dans le code : T`Enchère de ${nom}` cherche « Enchère de {0} » dans js/en.js.
// Un texte absent de js/en.js s'affiche en français ; tests/langue.test.mjs le signale.
const page=globalThis.document;
export const anglais=page?.documentElement.lang==='en';
// Les traductions ne sont téléchargées que par ceux qui lisent en anglais, par index.html, avant le reste du site.
const EN=anglais&&globalThis.TEXTES_EN||{};
export const LOC=anglais?'en-GB':'fr-FR';
export const cle=s=>(typeof s==='string'?s:s.reduce((a,x,i)=>`${a}{${i-1}}${x}`)).replace(/\s+/g,' ').trim();
// Les espaces autour du texte sont gardés, sauf si la traduction s'en passe (« , fin S16 »).
const traduire=s=>{const t=EN[cle(s)];return t===undefined?s:s.match(/^\s*/)[0]+t+s.match(/\s*$/)[0]};
export function T(s,...v){
 const m=typeof s==='string'?s:s.reduce((a,x,i)=>`${a}{${i-1}}${x}`);
 return(anglais?traduire(m):m).replace(/\{(\d+)\}/g,(_,i)=>v[i]);
}
// Deux-points : espace avant en français seulement.
export const DP=anglais?': ':' : ';
// Marque du pluriel : « 0 coureur » en français, « 0 riders » en anglais.
export const pl=n=>n>1||anglais&&n!==1?'s':'';
// Rang : « 1er, 2e » en français, « 1st, 2nd » en anglais.
export const ieme=n=>anglais?n+(/1\d$/.test(n)?'th':['th','st','nd','rd'][n%10]||'th'):n+(n===1?'er':'e');

if(page){
 if(anglais){
  const W=page.createTreeWalker(page.documentElement,NodeFilter.SHOW_TEXT,n=>/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT);
  for(let n;n=W.nextNode();)if(n.data.trim())n.data=traduire(n.data);
  for(const e of page.querySelectorAll('[placeholder],[aria-label],[title],meta[name=description]'))for(const a of['placeholder','aria-label','title','content'])if(e.hasAttribute(a)&&!(a==='content'&&e.name!=='description'))e.setAttribute(a,traduire(e.getAttribute(a)));
 }
 const b=page.getElementById('langue');
 if(b){
  const vers=anglais?['fr','Français','Lire le site en français']:['en','English','Read this site in English'];
  b.lang=vers[0];b.title=vers[2];b.innerHTML=`<span>${vers[1]}</span><b>${vers[0].toUpperCase()}</b>`;b.setAttribute('aria-label',vers[2]);
  b.addEventListener('click',()=>{
   const u=new URL(location.href);u.searchParams.delete('lang');
   // Navigateur sans mémoire (navigation privée stricte) : la langue passe par l'adresse.
   try{localStorage.setItem('langue',vers[0])}catch{u.searchParams.set('lang',vers[0])}
   history.replaceState(null,'',u);location.reload();
  });
 }
 delete page.documentElement.dataset.traduction;
}
