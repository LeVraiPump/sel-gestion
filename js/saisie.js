// Ajout d'un résultat par un admin : lit les exports et les captures, montre ce qui a été compris, puis enregistre après vérification.
import {boutonFiche} from './fiche-coureur.js';
import {$,esc,parId,nom,say} from './commun.js';
import {COUREURS} from './donnees.js';
import {COURSES} from './courses.js';
import {T,DP,pl} from './langue.js';
import {Refus} from './regles.js';
import {BAREME,TITRES,classique,places,trouver,lireExport,brouillon,fiche,ajuster,utiles,verifier,idAutre,equipesChrono,equipesDe,tempsAffiche} from './regles-uci.js';
import {faire} from './actions.js';
import {avecMaillot} from './maillots.js';
import * as base from './base.js';
let E=null,U=null,B=[],num=0,lecture=Promise.resolve();
export function etat(e,u){E=e;U=u;dessiner()}
export function vider(){B=[];dessiner()}
$('r-noms').innerHTML=[...COUREURS].sort((a,b)=>a[1].localeCompare(b[1],'fr')).map(r=>`<option value="${esc(r[1])}">`).join('');
const image=f=>/^image\//.test(f.type)||/\.(png|jpe?g|webp|bmp)$/i.test(f.name);
function ajouter(b){
 // Captures d'une même étape : elles se complètent dans un seul brouillon.
 const m=b.capture&&B.find(x=>x.capture&&x.course&&x.course===b.course&&x.etape===b.etape);
 if(m){Object.assign(m.r,b.r);m.ti||=b.ti;return}
 b.id=++num;B.push(b);
}
async function lire(F){
 const rate=[];$('r-admin').open=true;
 for(const [k,f] of F.entries()){
  $('r-lu').className='';$('r-lu').textContent=F.length>1?T`Lecture de ${f.name} (${k+1} sur ${F.length})…`:T`Lecture de ${f.name}…`;
  try{ajouter(brouillon(image(f)?await(await import('./capture.js')).lireCapture(f):lireExport(await f.text(),f.name),U))}
  catch(e){if(!(e instanceof Refus))console.error(e);rate.push(e instanceof Refus?e.message:T`${f.name} n’a pas pu être lu.`)}
  dessiner();
 }
 $('r-lu').className=rate.length?'err':'';$('r-lu').innerHTML=rate.map(esc).join('<br>');
}
// Une lecture à la fois : des fichiers ajoutés pendant une lecture attendent leur tour.
const recevoir=F=>{F=[...F];if(F.length)lecture=lecture.then(()=>lire(F))};
$('r-choisir').addEventListener('click',()=>$('r-fichiers').click());
$('r-fichiers').addEventListener('change',e=>{recevoir(e.target.files);e.target.value=''});
const actif=()=>!$('v4').hidden&&!$('r-admin').hidden;
addEventListener('paste',e=>{const F=[...e.clipboardData?.files||[]].filter(image);if(actif()&&F.length){e.preventDefault();recevoir(F)}});
addEventListener('dragover',e=>{if(actif()&&e.dataTransfer?.types.includes('Files'))e.preventDefault()});
addEventListener('drop',e=>{if(actif()&&e.dataTransfer?.files.length){e.preventDefault();recevoir(e.dataTransfer.files)}});
$('r-main').addEventListener('click',()=>{B.push({id:++num,course:'',n:'',k:'CB',nb:1,etape:1,ti:'',x:false,r:{e:[]},capture:false,main:true});dessiner();$('r-brouillons').lastElementChild.querySelector('select').focus()});

const autres=()=>Object.entries(U?.c||{}).filter(([i])=>!COURSES.some(c=>String(c[0])===i));
function choixCourse(b){
 const o=(i,n)=>`<option value="${esc(i)}" ${b.course===i?'selected':''}>${esc(n)}</option>`,neuve=b.libre||b.course&&!COURSES.some(c=>String(c[0])===b.course)&&!U?.c?.[b.course],titre=k=>classique(k)?T`Classiques ${BAREME[k].n}`:T`Courses à étapes ${BAREME[k].n}`;
 return`<option value="">${T`Choisir`}</option>`+Object.keys(BAREME).map(k=>`<optgroup label="${titre(k)}">${COURSES.filter(c=>c[2]===k).map(c=>o(String(c[0]),c[1])).join('')}</optgroup>`).join('')+autres().map(([i,c])=>o(i,c.n)).join('')+`<option value="+" ${neuve?'selected':''}>${T`Autre course`}</option>`;
}
function champs(b,q){
 const n=places(b.k,q),l=b.r[q]||[],d=l.length||b.main||b.plus?.[q];
 if(!d)return`<div class="cl vide"><h4>${TITRES[q]}</h4><button data-plus="${q}">${T`Remplir à la main`}</button></div>`;
 return`<div class="cl"><h4>${classique(b.k)?T`Classement`:TITRES[q]}${l.length>n?`<small>${T`${l.length} classés`}</small>`:''}</h4><ol>${Array.from({length:n},(_,r)=>{const x=l[r]||{};return`<li><input list="r-noms" data-q="${q}" data-r="${r}" data-k="${b.id}${q}${r}" class="${x.n&&!x.i?'faux':x.doute?'doute':''}" value="${esc(x.i?nom(x.i):x.n||'')}" aria-label="${T`${TITRES[q]}, place ${r+1}`}" autocomplete="off" spellcheck="false">${x.i?boutonFiche(x.i):''}</li>`}).join('')}</ol></div>`;
}
// Classement des équipes tiré des coureurs, à vérifier avant l'enregistrement.
const chrono=b=>`<div class="cl"><h4>${T`Équipes`}</h4><ol>${equipesChrono({i:b.r.e.map(x=>x.i||'?'),v:b.r.e.map(x=>x.v||'')},equipesDe(b,E)).slice(0,places(b.k,'e')).map(x=>`<li><span>${avecMaillot(x.t,E.t[x.t]?.n||'')}</span><small>${esc(tempsAffiche(x.v))}</small></li>`).join('')}</ol></div>`;
function carte(b){
 const {err,info}=verifier(b,E,U),cl=classique(b.k),neuve=b.libre||b.course&&!fiche(b.course,U).n,U1=utiles(b),reste=['e','g','p','m'].filter(q=>b.r[q]?.length&&!U1.includes(q));
 // Un export sans souci reste replié : on ne voit que son résumé.
 const o=b.ouvert??(b.capture||b.main||err.length>0),v=b.r[cl||b.etape!==b.nb||!b.r.g?'e':'g']?.[0];
 return`<details class="brou ${err.length?'faute':''}" data-b="${b.id}" ${o?'open':''}><summary><span><b>${esc(b.n||T`Nouvelle course`)}</b>${cl||!b.course?'':' · '+T`Étape ${b.etape||'?'} sur ${b.nb}`}${v?.i&&!b.x?`<small>${T`Vainqueur`}${DP}${esc(nom(v.i))}${boutonFiche(v.i)}</small>`:''}</span></summary>
<div class="top"><label>${T`Course`}<select data-f="course" data-k="${b.id}course">${choixCourse(b)}</select></label>${neuve?`<label>${T`Nom de la course`}<input data-f="n" data-k="${b.id}n" value="${esc(b.n)}" maxlength="60"></label><label>${T`Catégorie`}<select data-f="k" data-k="${b.id}k">${Object.entries(BAREME).map(([k,x])=>`<option value="${k}" ${b.k===k?'selected':''}>${classique(k)?T`Classique ${x.n}`:T`Course à étapes ${x.n}`}</option>`).join('')}</select></label>`:''}${cl?'':`<label>${T`Étape`}<input data-f="etape" data-k="${b.id}etape" type="number" min="1" max="${b.nb}" value="${b.etape||''}"></label><label>${T`Nombre d’étapes`}<input data-f="nb" data-k="${b.id}nb" type="number" min="1" max="30" value="${b.nb}"></label>`}</div>
${cl?'':`<label class="chk"><input type="checkbox" data-f="x" data-k="${b.id}x" ${b.x?'checked':''}><span>${T`Chrono par équipes`}<small>${T`les points, la victoire et la prime vont à l’équipe, pas aux coureurs`}</small></span></label>`}
<div class="cls">${U1.map(q=>champs(b,q)).join('')}${b.x&&b.r.e?chrono(b):''}</div>${reste.length?`<p class="note">${T`Aussi enregistré pour l’affichage : ${reste.map(q=>TITRES[q]).join(', ')}.`}</p>`:''}
${err.length?`<ul class="err">${err.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${info.length?`<ul class="info">${info.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
<div class="row"><button class="go" data-ok data-k="${b.id}ok" ${err.length?'disabled':''}>${T`Enregistrer`}</button><button data-non>${T`Ne pas garder`}</button></div></details>`;
}
let vu='';
function dessiner(){
 if(!E)return;B.sort((a,b)=>a.n.localeCompare(b.n,'fr')||a.etape-b.etape);
 const h=B.map(carte).join('');if(h!==vu){const f=document.activeElement?.dataset?.k;$('r-brouillons').innerHTML=vu=h;if(f)$('r-brouillons').querySelector(`[data-k="${f}"]`)?.focus({preventScroll:true})}
 const n=bons().length;$('r-tout').hidden=B.length<2||!n;$('r-tout').textContent=T`Enregistrer ${n} résultat${pl(n)}`;
}
const bons=()=>B.filter(b=>!verifier(b,E,U).err.length),de=e=>B.find(b=>b.id===+e.target.closest('[data-b]')?.dataset.b);
async function garder(L){
 const n=L.length,un=L[0];
 if(await faire(()=>base.enregistrerResultats(L,E),n>1?T`${n} résultats enregistrés.`:classique(un.k)?T`Résultat enregistré : ${un.n}.`:T`Résultat enregistré : ${un.n}, étape ${un.etape}.`)){B=B.filter(b=>!L.includes(b));$('r-lu').textContent='';dessiner()}
}
$('r-tout').addEventListener('click',()=>garder(bons()));
$('r-brouillons').addEventListener('toggle',e=>{const b=de(e);if(b)b.ouvert=e.target.open},true);
$('r-brouillons').addEventListener('click',e=>{
 const b=de(e),d=e.target.dataset;if(!b)return;
 if('ok'in d)garder([b]);else if('non'in d){B=B.filter(x=>x!==b);dessiner()}else if(d.plus){(b.plus??={})[d.plus]=true;dessiner()}
});
$('r-brouillons').addEventListener('change',e=>{
 const b=de(e),d=e.target.dataset,v=e.target.value;if(!b)return;b.ouvert=true;
 if(d.f==='course'){
  b.libre=v==='+';if(b.libre){b.course=b.n?idAutre(b.n):''}else{b.course=v;const f=fiche(v,U);if(f.n){Object.assign(b,f);if(b.etape>b.nb||classique(b.k))b.etape=1}}
  // Le résultat n'a pas changé de contenu : seul un export au format course à étapes garde ses quatre classements.
  ajuster(b);
 }
 else if(d.f==='n'){b.n=v;b.course=v.trim()?idAutre(v):''}
 else if(d.f==='k'){b.k=v;if(!classique(v)&&b.nb<2)b.nb=5;ajuster(b)}
 else if(d.f==='x')b.x=e.target.checked;
 else if(d.f)b[d.f]=Math.trunc(+v)||0;
 else if(d.q){
  const l=b.r[d.q]??=[],r=+d.r,i=v.trim()?trouver(v):null;while(l.length<=r)l.push({n:'',q:'',v:''});
  // Nom corrigé : le temps lu reste, l'équipe lue aussi sauf si c'était un autre coureur bien reconnu.
  l[r]={...l[r],n:v.trim(),i,doute:false,q:l[r].i&&!l[r].doute&&l[r].i!==i?'':l[r].q};
  while(l.length&&!l.at(-1).i&&!l.at(-1).n)l.pop();
 }
 dessiner();
});
