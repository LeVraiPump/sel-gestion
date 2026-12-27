// Lisibilité : mesure le contraste de chaque texte affiché, au repos et sous le curseur, en clair et en sombre.
// Au survol, chaque élément est essayé avec les vraies règles « :hover » de style.css, changées en une classe. Un élément désactivé ne compte pas.
const mesurer=async()=>{
 const css=await(await fetch('style.css')).text(),essai=document.createElement('style');essai.textContent=css.replaceAll(':hover','.essai-survol');document.querySelector('link[href="style.css"]').after(essai);
 const lire=c=>{const m=(c.match(/[\d.]+/g)||[0,0,0,0]).map(Number);return[m[0],m[1],m[2],m[3]??1]},lum=([r,g,b])=>{const f=v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4;return .2126*f(r)+.7152*f(g)+.0722*f(b)};
 const sur=([r,g,b,a],[R,G,B])=>[r*a+R*(1-a),g*a+G*(1-a),b*a+B*(1-a),1];
 const fond=e=>{const L=[];for(;e;e=e.parentElement){const c=lire(getComputedStyle(e).backgroundColor);if(c[3])L.push(c);if(c[3]===1)break}return L.reduceRight((bas,c)=>sur(c,bas),[255,255,255,1])};
 const nom=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+[...e.classList].filter(c=>c!=='essai-survol').map(c=>'.'+c).join(''),chemin=e=>{const L=[];for(let k=0;e&&k<4;k++,e=e.parentElement){L.unshift(nom(e));if(e.id)break}return L.join('>')};
 const textes=e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),L=new Set;while(w.nextNode())if(w.currentNode.data.trim())L.add(w.currentNode.parentElement);return[...L].filter(x=>x.checkVisibility()&&x.getClientRects().length&&x.tagName!=='OPTION'&&!x.closest(':disabled,svg'))};
 const rates=new Map,voir=(e,quand)=>{for(const x of textes(e)){
  const s=getComputedStyle(x),f=fond(x),t=sur(lire(s.color),f),a=lum(f),b=lum(t),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),px=parseFloat(s.fontSize),grand=px>=24||px>=18.66&&+s.fontWeight>=700;
  if(parseFloat(s.fontSize)&&r<(grand?3:4.5)){const k=quand+' '+chemin(x);if(!rates.has(k))rates.set(k,`${k} « ${x.textContent.trim().slice(0,30)} » ${r.toFixed(1)}`)}
 }};
 voir(document.body,'repos');
 // Une seule fois par sorte d'élément : même place, mêmes classes, mêmes couleurs.
 const vus=new Set;
 for(const e of document.querySelectorAll('button,a,summary,tr,li,label,th,select')){
  if(!e.checkVisibility()||e.matches(':disabled'))continue;const k=chemin(e)+getComputedStyle(e).color+getComputedStyle(e).backgroundColor+[...e.attributes].filter(a=>/^aria-(pressed|current|expanded|selected)/.test(a.name)).map(a=>a.value);if(vus.has(k))continue;vus.add(k);
  const H=[];for(let x=e;x;x=x.parentElement)H.push(x);for(const x of H)x.classList.add('essai-survol');voir(e,'survol');for(const x of H)x.classList.remove('essai-survol');
 }
 essai.remove();return[...rates.values()];
};
export async function contraste(p,ok,l){
 for(const[m,n]of[['light','clair'],['dark','sombre']]){await p.emulateMedia({colorScheme:m});const L=await p.evaluate(mesurer);ok(`lisible, ${n} : ${l}`,!L.length,'\n  '+L.join('\n  '))}
 await p.emulateMedia({colorScheme:null});
}
// Chaque image prise par un test est aussi mesurée.
export function surveiller(p,ok){const photo=p.screenshot.bind(p);p.screenshot=async o=>{const r=await photo(o);await contraste(p,ok,o?.path?.split('/').at(-1)||'image');return r};return p}
