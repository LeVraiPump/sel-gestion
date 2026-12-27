// Calendrier, côté admin : liste des courses et des mois, étapes et captures, puis répartition par soirée.
// Tout se déplace à la souris (glisser-déposer) ou en deux touches : la course, puis sa place.
import {$,esc,say} from './commun.js';
import {T,DP,LOC,pl} from './langue.js';
import {Refus} from './regles.js';
import {classique} from './regles-uci.js';
import {COURSES} from './courses.js';
import * as R from './regles-calendrier.js';
import {echec} from './actions.js';
import {badge,longue,depart,jourTitre,tranche,voir} from './calendrier.js';
import * as base from './base.js';
let C=R.VIDE,serveur=null,attente=0,file=Promise.resolve(),pile=[],afficher=()=>{},vue='';
const vus={};
// Chaque modification s'affiche tout de suite, puis s'enregistre. Elles partent une par une, dans l'ordre ; en cas d'échec, l'écran revient à ce qui est enregistré.
export function relier(f){afficher=f}
export function recevoir(c){if(serveur&&c.v<serveur.v)return;serveur=c;if(!attente)poser(c)}
function poser(c){C=c;afficher(c);dessiner()}
function modifier(fn,ok,memoire=true){
 let n;try{n={...fn(C),v:C.v+1}}catch(e){echec(e);return Promise.resolve(false)}
 attente++;poser(n);
 return file=file.then(async()=>{
  try{const r=await base.changerCalendrier(fn);if(!serveur||r.apres.v>serveur.v)serveur=r.apres;if(memoire)pile.push({avant:r.avant,v:r.apres.v});if(ok)say(ok);return true}
  catch(e){if(!memoire)pile=[];echec(e);return false}
  finally{attente--;if(!attente)poser(serveur)}
 });
}
async function defaire(){
 const p=pile.pop();if(!p)return;
 if(await modifier(c=>{if(c.v!==p.v)throw new Refus(T`Le calendrier a changé depuis : cette modification ne peut plus être annulée d’un coup.`);return p.avant},T`Modification annulée.`,false)&&pile.length&&pile.at(-1).v===p.avant.v)pile.at(-1).v=serveur.v;
}

// Sélection : {c} une course à classer dans un mois, {c, a, b} un morceau à placer dans une soirée.
let pris=null;
const meme=(x,y)=>!!x&&!!y&&x.c===y.c&&x.a===y.a&&x.b===y.b;
function choisir(x){pris=meme(pris,x)?null:x;dessiner()}
export function montrer(v){if(v!==vue){vue=v;pris=null}dessiner()}
const ecrire=(id,h)=>{
 if(vus[id]===h)return;vus[id]=h;const f=document.activeElement?.dataset?.k,o=$(id),y=o.querySelector('.reserve ul')?.scrollTop;o.innerHTML=h;
 // La liste de gauche reste où elle était.
 hauteur();if(y)o.querySelector('.reserve ul').scrollTop=y;
 if(f)o.querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus({preventScroll:true});
};
// La liste de gauche s'arrête au bas de l'écran : sa fin reste toujours accessible.
function hauteur(){for(const r of document.querySelectorAll('.reserve'))r.style.maxHeight=innerWidth>720?Math.max(260,innerHeight-Math.max(8,r.parentNode.getBoundingClientRect().top)-8)+'px':''}
addEventListener('scroll',hauteur,{passive:true});addEventListener('resize',hauteur);
function dessiner(){
 $('k-admin').hidden=!vue;$('k-courses').hidden=vue!=='courses';$('k-plan').hidden=vue!=='soirees';
 const x=pris&&C.c[pris.c];if(!x)pris=null;$('k-main').hidden=!vue||!pris;if(!vue)return;
 const D=R.dates(C),n=C.s.length;
 if(document.activeElement!==$('k-debut'))$('k-debut').value=C.d;
 $('k-resume').textContent=!C.d?T`Pas encore de date : les soirées sont numérotées, tu pourras choisir le jour plus tard.`:n?T`${n} soirée${pl(n)}, du ${longue(D[0])} au ${longue(D[n-1])}.`:T`Début le ${longue(C.d)}.`;
 $('k-on').textContent=C.on?T`Cacher le calendrier aux joueurs`:T`Montrer le calendrier aux joueurs`;$('k-on').className=C.on?'':'go';$('k-defaire').disabled=!pile.length||attente>0;
 if(pris)ecrire('k-main',`<span><b>${esc(x.n)}</b>${pris.a&&!classique(x.k)?' · '+tranche(x,pris.a,pris.b):''}<small>${pris.a?T`Touche une soirée, ou une course pour passer juste avant.`:T`Touche un mois, ou une course pour passer juste avant.`}</small></span>${!pris.a&&R.aUnMois(C,pris.c)?`<button data-sortir>${T`Retirer du mois`}</button>`:''}<button data-lacher>${T`Annuler`}</button>`);
 if(vue==='courses')courses();else plan();
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&pris)choisir(pris)});
$('k-main').addEventListener('click',e=>{if('lacher'in e.target.dataset)choisir(pris);if('sortir'in e.target.dataset)sortir(pris.c)});
$('k-defaire').addEventListener('click',defaire);
$('k-on').addEventListener('click',()=>{const on=!C.on;modifier(c=>({...c,on}),on?T`Le calendrier est visible par tous.`:T`Le calendrier est caché : seuls les admins le voient.`)});
$('k-debut').addEventListener('change',e=>{const v=e.target.value,d=R.premiere(v);if(v&&!d)return;modifier(c=>({...c,d}),d&&d!==v?T`On ne joue pas ce jour-là : la première soirée est fixée au ${longue(d)}.`:'')});

// ── Courses et mois ──
// B = course ouverte, avec ce qui est tapé : {id, n, k, nb, e, sale, colle}. Rien n'est enregistré avant le bouton, ou avant d'ouvrir une autre course.
let B=null,ajout={id:'',n:'',k:'CB',nb:5};
const brouillon=id=>{const c=C.c[id];return{id,n:c.n,k:c.k,nb:c.nb,w:c.w||'',u:c.u||'',e:structuredClone(c.e),sale:false,colle:''}};
const garder=b=>{const f={n:b.n,k:b.k,nb:b.nb,w:b.w,u:b.u,e:structuredClone(b.e)};return modifier(c=>R.changer(c,b.id,f),T`${f.n} : modifications enregistrées.`)};
async function ouvrir(id){
 if(B?.sale){const b=B;if(!await garder(b))return;if(B===b)B=null}
 B=id&&C.c[id]?brouillon(id):null;dessiner();
}
addEventListener('beforeunload',e=>{if(B?.sale)e.preventDefault()});
const categories=k=>Object.entries(R.CATEGORIES).map(([i,n])=>`<option value="${i}" ${i===k?'selected':''}>${n}</option>`).join('');
function courses(){
 if(B&&!C.c[B.id])B=null;if(B&&!B.sale){const c=B.colle;B=brouillon(B.id);B.colle=c}
 const L=R.rangees(C),reste=R.manquantes(C),dispo=COURSES.filter(c=>!C.c[c[0]]&&!C.x[c[0]]),autre=ajout.id==='+';
 const et=L.reduce((a,c)=>a+c.nb,0),o=(i,n)=>`<option value="${esc(i)}" ${ajout.id===i?'selected':''}>${esc(n)}</option>`;
 let h=reste.length?`<div class="encart"><p>${L.length?T`Une partie des courses de la saison 16 n’est pas dans la liste.`:T`Pour aller vite, pars de la liste « Parcours S16 V1 », avec les catégories, les étapes et les liens des parcours. La répartition en mois est une proposition, à ajuster.`}</p><button data-s15 data-k="s15" class="${L.length?'':'go'}">${T`Ajouter ${reste.length} course${pl(reste.length)} de la S16`}</button></div>`:'';
 h+=`<form id="k-ajout"><label>${T`Ajouter une course`}<select data-n="id" data-k="aid"><option value="">${T`Choisir`}</option><option value="+" ${autre?'selected':''}>${T`Autre course`}</option>${Object.keys(C.x).length?`<optgroup label="${T`Courses retirées`}">${Object.entries(C.x).map(([i,c])=>o(i,c.n)).join('')}</optgroup>`:''}${Object.entries(R.CATEGORIES).map(([k,n])=>`<optgroup label="${n}">${dispo.filter(c=>c[2]===k).map(c=>o(String(c[0]),c[1])).join('')}</optgroup>`).join('')}</select></label>${autre?`<label>${T`Nom de la course`}<input data-n="n" data-k="an" value="${esc(ajout.n)}" maxlength="60" required></label><label>${T`Catégorie`}<select data-n="k" data-k="ak">${categories(ajout.k)}</select></label>${classique(ajout.k)?'':`<label>${T`Nombre d’étapes`}<input data-n="nb" data-k="anb" type="number" min="2" max="${R.ETAPES_MAX}" value="${ajout.nb}"></label>`}`:''}<button class="go" ${ajout.id?'':'disabled'}>${T`Ajouter`}</button></form>`;
 if(L.length)h+=`<p class="note">${T`${L.length} course${pl(L.length)}, ${et} étape${pl(et)}. Touche une course pour remplir ses étapes. Pour la changer de mois, glisse-la depuis la liste « Toutes les courses » ou par ses points. Tu peux aussi toucher la course dans la liste, puis le mois. Pour la retirer de son mois, fais un clic droit dessus ou ramène-la dans la liste. L’ordre des mois est celui du fichier de fatigue : reporter une soirée n’y change rien.`}</p>`;
 if(L.length)h+=`<div class="rangement">${mini()}<div class="lesmois">`;
 h+=C.m.map((m,i)=>`<section class="mois ${pris?'cible':''}" data-mois="${i}"><header><h3>${T`Mois ${i+1}`}</h3>${pris?`<button data-ici data-k="ici${i}">${T`Placer ici`}</button>`:''}${m.l.length?'':`<button data-otermois data-k="om${i}">${T`Retirer ce mois`}</button>`}</header><ul>${m.l.map(id=>ligne(id)).join('')||`<li class="rien">${T`Aucune course dans ce mois.`}</li>`}</ul><label class="recup">${T`Récupération après ce mois`}<input type="number" min="0" max="50" value="${m.r}" data-recup="${i}" data-k="r${m.i}"></label></section>`).join('');
 if(L.length)h+=`<div class="row"><button data-plusmois data-k="pm">${T`Ajouter un mois`}</button></div></div></div>`;
 ecrire('k-courses',h);
}
// Toutes les courses en petit, par catégorie : la même course s'y prend sans avoir à la chercher dans les mois.
function mini(){
 const ou=new Map(C.m.flatMap((m,i)=>m.l.map(id=>[id,i]))),L=R.rangees(C).map(c=>({...c,i:ou.get(c.id)}));
 return`<div class="reserve mini"><h3>${T`Toutes les courses`}<small>${L.length}</small></h3><ul>${Object.entries(R.CATEGORIES).map(([k,n])=>{const l=L.filter(c=>c.k===k).sort((a,b)=>a.n.localeCompare(b.n,LOC));return l.length?`<li class="titre-cat">${n} <span>${l.length}</span></li>`+l.map(c=>`<li data-mini="${esc(c.id)}" draggable="true" class="${pris?.c===c.id?'pris':''}"><button data-saisir data-k="z${esc(c.id)}" aria-pressed="${pris?.c===c.id}"><b>${esc(c.n)}</b>${c.i===undefined?`<small class="attente">${T`À placer`}</small>`:`<small>${T`Mois ${c.i+1}`}</small>`}</button></li>`).join(''):''}).join('')}</ul></div>`;
}
function ligne(id){
 const c=C.c[id],E=Object.values(c.e),faites=E.filter(e=>e.a&&e.b&&e.km&&e.p).length,im=E.filter(e=>e.i).length,cl=classique(c.k),o=B?.id===id;
 const info=[cl?'':T`${c.nb} étapes`,faites===c.nb?T`complet`:faites?T`${faites} sur ${c.nb} remplies`:T`à remplir`,im?im>1?T`${im} captures`:T`1 capture`:''].filter(Boolean).join(' · ');
 return`<li data-course="${esc(id)}" class="${pris?.c===id?'pris':''} ${o?'ouverte':''}"><div class="tete" draggable="true"><button class="poignee" data-prendre data-k="p${esc(id)}" aria-pressed="${pris?.c===id}" aria-label="${T`Déplacer ${esc(c.n)}`}"></button><button class="nom" data-ouvrir data-k="o${esc(id)}" aria-expanded="${o}">${badge(c.k)}<b>${esc(c.n)}</b><small class="${faites===c.nb?'fait':''}">${info}</small></button></div>${o?editeur():''}</li>`;
}
function editeur(){
 const b=B,cl=classique(b.k),nb=cl?1:Math.min(R.ETAPES_MAX,Math.max(0,Math.trunc(+b.nb)||0)),x=C.c[b.id].e;
 return`<form class="editeur"><div class="top"><label>${T`Nom de la course`}<input data-f="n" data-k="fn" value="${esc(b.n)}" maxlength="60" required></label><label>${T`Catégorie`}<select data-f="k" data-k="fk">${categories(b.k)}</select></label>${cl?'':`<label>${T`Nombre d’étapes`}<input data-f="nb" data-k="fnb" type="number" min="2" max="${R.ETAPES_MAX}" value="${esc(b.nb)}"></label>`}<label>${T`Version du parcours`}<input data-f="w" data-k="fw" value="${esc(b.w)}" maxlength="80"></label><label>${T`Lien du parcours`}<input data-f="u" data-k="fu" type="url" value="${esc(b.u)}" placeholder="https://" maxlength="200"></label></div>
<div class="grille"><div class="titres" aria-hidden="true"><span></span><span>${T`Départ`}</span><span>${T`Arrivée`}</span><span>${T`Km`}</span><span>${T`Profil`}</span><span>${T`Capture`}</span></div>${Array.from({length:nb},(_,q)=>{const j=q+1,e=b.e[j]||{},l=(f,n)=>`data-j="${j}" data-f="${f}" data-k="${f}${j}" aria-label="${cl?n:T`Étape ${j}, ${n.toLowerCase()}`}"`;
  return`<div data-etape="${j}"><b>${cl?'':j}</b><input ${l('a',T`Départ`)} placeholder="${T`Départ`}" value="${esc(e.a||'')}" maxlength="60" autocomplete="off"><input ${l('b',T`Arrivée`)} placeholder="${T`Arrivée`}" value="${esc(e.b||'')}" maxlength="60" autocomplete="off"><input ${l('km',T`Km`)} placeholder="${T`Km`}" inputmode="decimal" value="${esc(typeof e.km==='number'?e.km.toLocaleString(LOC):e.km??'')}" maxlength="8" autocomplete="off"><select ${l('p',T`Profil`)}><option value="">${T`Profil`}</option>${Object.entries(R.RELIEFS).map(([p,n])=>`<option value="${p}" ${p===e.p?'selected':''}>${n}</option>`).join('')}</select><span class="cap"><button type="button" data-image="${j}" data-k="im${j}"><span class="tel">${T`Capture`} · </span>${x[j]?.i?T`Changer`:T`Ajouter`}</button>${x[j]?.i?`<button type="button" data-sans="${j}" data-k="sa${j}" aria-label="${T`Retirer la capture`}">✕</button>`:''}</span></div>`}).join('')}</div>
<details ${b.colle?'open':''}><summary>${T`Coller les étapes depuis un tableur`}</summary><label>${T`Une ligne par étape : numéro, départ, arrivée, kilomètres, profil`}<textarea data-f="colle" data-k="fcolle" rows="4" placeholder="1&#9;Nice&#9;Menton&#9;145&#9;${T`Haute montagne`}">${esc(b.colle)}</textarea></label><button type="button" data-lire data-k="lire">${T`Remplir les étapes`}</button></details>
<p class="note">${T`Une capture s’ajoute tout de suite. Tu peux aussi la coller avec Ctrl + V dans la ligne de son étape.`}${cl?'':' '+T`Pour en ajouter plusieurs d’un coup, choisis-les dans l’ordre des étapes, à partir de la première sans capture.`}</p>
<div class="row"><button class="go" data-k="fok">${T`Enregistrer`}</button><button type="button" data-voir data-k="fv">${T`Voir la fiche`}</button>${cl?'':`<button type="button" data-plusieurs data-k="fp">${T`Ajouter plusieurs captures`}</button>`}<button type="button" data-retirer data-k="fr">${T`Retirer du calendrier`}</button></div></form>`;
}
const K=$('k-courses');
K.addEventListener('submit',async e=>{
 e.preventDefault();
 if(e.target.id==='k-ajout'){
  const {id,n,k,nb}=ajout,connue=COURSES.find(c=>String(c[0])===id);let x;
  try{x=id==='+'?R.nouvelle(C,n,k,nb):connue?{id,n:connue[1],k:connue[2],nb:connue[3]}:{id}}catch(er){return echec(er)}
  ajout={id:'',n:'',k:'CB',nb:5};if(B?.sale&&!await garder(B))return;B=null;
  const fait=modifier(c=>R.ajouter(c,[x]));if(C.c[x.id]){await ouvrir(x.id);K.querySelector('.editeur')?.scrollIntoView({block:'center'})}return fait;
 }
 if(B&&await garder(B)&&B)B.sale=false;
});
K.addEventListener('input',e=>{
 const {f,j,n}=e.target.dataset,v=e.target.value;
 if(n){ajout[n]=v;if(n==='id'||n==='k')dessiner();return}
 if(!f||!B)return;if(f!=='colle')B.sale=true;
 if(j)(B.e[j]??={})[f]=v;else B[f]=v;
 if(f==='k'){if(!classique(v)&&B.nb<2)B.nb=5;dessiner()}
});
K.addEventListener('change',e=>{
 const d=e.target.dataset;if(d.f==='nb')dessiner();
 if(d.recup!==undefined){const i=+d.recup,r=e.target.value===''?NaN:+e.target.value;vus['k-courses']='';modifier(c=>R.recuperer(c,i,r)).then(ok=>{if(!ok){vus['k-courses']='';dessiner()}})}
});
async function sortir(id){
 pris=null;if(B?.id===id){if(B.sale&&!await garder(B))return;B=null}
 if(!R.aUnMois(C,id))return dessiner();return modifier(c=>R.sortir(c,id),T`${C.c[id].n} n’est plus dans un mois. Elle reste dans la liste, avec ses étapes.`);
}
// Clic droit : retirer. Au doigt, un appui long ne doit rien retirer.
K.addEventListener('contextmenu',e=>{const x=e.target.closest('.tete,[data-mini]'),id=x&&(x.dataset.mini||x.closest('[data-course]').dataset.course);if(!id||e.pointerType==='touch'||!R.aUnMois(C,id))return;e.preventDefault();sortir(id)});
const moisDe=e=>+e.target.closest('[data-mois]')?.dataset.mois;
K.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset,id=b.closest('[data-course]')?.dataset.course,i=moisDe(e);
 if('s15'in d)return modifier(R.reprendre,T`Courses de la saison 16 ajoutées.`);
 if('plusmois'in d)return modifier(R.ajouterMois);
 if('otermois'in d)return modifier(c=>R.retirerMois(c,i));
 // Une course est en main : la touche suivante lui donne sa place.
 if(pris&&('ici'in d||id&&id!==pris.c&&('prendre'in d||'ouvrir'in d))){const c=pris.c;pris=null;return modifier(x=>R.classer(x,c,i,id))}
 if('saisir'in d)return choisir({c:b.parentNode.dataset.mini});
 if('prendre'in d)return choisir({c:id});
 if('ouvrir'in d)return ouvrir(B?.id===id?'':id);
 if('voir'in d)return voir(B.id);
 if('retirer'in d){const {id,n}=B;B=null;return modifier(c=>R.retirer(c,id),T`${n} est retirée. Tu peux la remettre avec ses étapes depuis « Ajouter une course ».`)}
 if('lire'in d){try{const L=R.lireTableau(B.colle,classique(B.k)?1:+B.nb||0);for(const [j,z] of Object.entries(L))B.e[j]={...B.e[j],...z};B.sale=true;B.colle='';say(T`Étapes remplies. Vérifie, puis enregistre.`)}catch(er){echec(er)}return dessiner()}
 if('image'in d)return demander(+d.image,false);
 if('plusieurs'in d){const x=C.c[B.id].e;let j=1;while(x[j]?.i)j++;return demander(j,true)}
 if('sans'in d){const c=B.id,j=+d.sans;return modifier(x=>R.capturer(x,c,j,''),T`Capture retirée.`)}
});

// ── Captures ──
// Réduite dans le navigateur avant l'envoi : un document Firestore ne peut pas dépasser 1 Mo.
const POIDS=700000;
async function reduire(f){
 let img;try{img=await createImageBitmap(f)}catch{throw new Refus(T`${f.name} n’est pas une image lisible.`)}
 for(const [L,q] of[[1600,.82],[1400,.7],[1100,.6],[800,.5]]){
  const z=Math.min(1,L/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*z);c.height=Math.round(img.height*z);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  // Safari ne sait pas écrire le WebP et rend un PNG à la place.
  let u=c.toDataURL('image/webp',q);if(!u.startsWith('data:image/webp'))u=c.toDataURL('image/jpeg',q);if(u.length<POIDS)return u;
 }
 throw new Refus(T`${f.name} est trop lourde, même réduite.`);
}
let cible=null;
function demander(j,plusieurs){cible={c:B.id,j,nb:C.c[B.id].nb};$('k-image').multiple=plusieurs;$('k-image').click()}
async function deposer({c,j,nb},F){
 // Les étapes ajoutées dans le formulaire n'existent pas encore dans la base.
 if(j+F.length-1>nb)return say(nb>1?T`Il y a plus de captures que d’étapes. Si tu viens de changer le nombre d’étapes, enregistre d’abord.`:T`Une seule capture par course d’un jour.`,1);
 let n=0;
 try{for(const f of F){if(F.length>1)say(T`Envoi de la capture ${n+1} sur ${F.length}…`);const u=await reduire(f),i=`${c}-${j+n}-${Date.now().toString(36)}`,q=j+n;await base.deposerProfil(i,u);if(!await modifier(x=>R.capturer(x,c,q,i)))return;n++}say(n>1?T`${n} captures ajoutées.`:T`Capture ajoutée.`)}
 catch(e){echec(e)}
}
$('k-image').addEventListener('change',e=>{const F=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true}));e.target.value='';if(cible&&F.length)deposer(cible,F)});
K.addEventListener('paste',e=>{const F=[...e.clipboardData?.files||[]].filter(f=>f.type.startsWith('image/')),l=e.target.closest('[data-etape]');if(B&&l&&F.length){e.preventDefault();deposer({c:B.id,j:+l.dataset.etape,nb:C.c[B.id].nb},F.slice(0,1))}});

// ── Soirées ──
let filtre='';
function morceau(m){
 const c=C.c[m.c],k=`${esc(m.c)}-${m.a}`,ici=meme(pris,m),place=m.s!==undefined,d=`data-c="${esc(m.c)}" data-a="${m.a}" data-b="${m.b}"`;
 return`<li class="morceau ${ici?'pris':''}" draggable="true" ${d}><button class="nom" data-prendre data-k="m${k}" aria-pressed="${ici}">${badge(c.k)}<b>${esc(c.n)}</b>${classique(c.k)||place?'':`<small>${tranche(c,m.a,m.b)}</small>`}</button>${place?`<button class="croix" data-enlever data-k="x${k}" aria-label="${T`Retirer ${esc(c.n)} de cette soirée`}">✕</button>${classique(c.k)?'':`<div class="bornes"><span>${T`Étapes`}</span><input type="number" min="1" max="${c.nb}" value="${m.a}" data-borne="a" data-k="a${k}" aria-label="${T`Première étape`}"><span>${T`à`}</span><input type="number" min="1" max="${c.nb}" value="${m.b}" data-borne="b" data-k="b${k}" aria-label="${T`Dernière étape`}"><span>${T`sur ${c.nb}`}</span>${m.b>m.a?`<button data-couper data-k="c${k}">${T`Couper en deux`}</button>`:''}</div>`}`:''}</li>`;
}
function plan(){
 const tous=R.aPlacer(C),L=tous.filter(m=>!filtre||C.c[m.c].k===filtre),D=R.dates(C,C.s.length+1),mauvais=R.desordre(C),J=R.aujourdhui(base.horloge());
 if(!R.rangees(C).length)return ecrire('k-plan',`<p>${T`Ajoute d’abord des courses dans « Modifier les courses ».`}</p>`);
 const h=`<div class="reserve"><h3>${T`À placer`}<small>${tous.length}</small></h3><label>${T`Catégorie`}<select data-filtre data-k="filtre"><option value="">${T`Toutes`}</option>${categories(filtre)}</select></label><ul>${L.map(morceau).join('')||`<li class="rien">${tous.length?T`Rien dans cette catégorie.`:T`Toutes les courses sont placées.`}</li>`}</ul></div>
<div class="planning">${mauvais.length?`<p class="err">${T`Étapes dans le désordre`}${DP}${mauvais.map(c=>esc(c.n)).join(', ')}</p>`:''}<p class="note">${T`Glisse une course dans une soirée, ou touche la course puis la soirée. Pour jouer un tour en deux soirées, coupe-le, puis change ses numéros d’étape : l’autre moitié suit. Une date changée à la main décale les soirées d’après.`}</p><ol class="soirs ${pris?'cible':''}">${[...C.s,{l:[]}].map((s,i)=>{const fin=i===C.s.length;return`<li class="soir ${fin?'neuve':''} ${D[i]&&D[i]<J?'passe':''}" data-soir="${i}"${depart(D[i])}><h3>${jourTitre(D[i],i)}</h3>${pris?`<button class="ici" data-ici data-k="ici${i}">${T`Placer ici`}</button>`:''}<ul>${s.l.map(m=>morceau({...m,s:i})).join('')||`<li class="rien">${fin?T`Dépose une course ici.`:T`Pas de course`}</li>`}</ul>${fin?'':`<div class="outils">${D[i]?`<label class="date">${s.d?T`Date changée`:T`Changer la date`}<input type="date" value="${D[i]}" data-date data-k="d${i}"></label>${s.d&&i?`<button data-normale data-k="n${i}">${T`Date habituelle`}</button>`:''}`:''}${s.l.length?`<button data-pause data-k="pa${i}">${T`Pause avant`}</button>`:`<button data-fermer data-k="fe${i}">${T`Supprimer la soirée`}</button>`}</div>`}</li>`}).join('')}</ol></div>`;
 ecrire('k-plan',h);
}
const P=$('k-plan'),lireM=x=>x&&{c:x.dataset.c,a:+x.dataset.a,b:+x.dataset.b},soirDe=x=>x.closest('[data-soir]')?.dataset.soir;
const redessiner=()=>{vus['k-plan']='';dessiner()};
function mettre(m,i,avant){pris=null;if(meme(m,avant))return dessiner();return modifier(c=>R.placer(c,m.c,m.a,m.b,i,avant))}
P.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset,m=lireM(b.closest('.morceau')),i=soirDe(b)===undefined?-1:+soirDe(b);
 if('ici'in d)return mettre(pris,i);
 if('prendre'in d)return pris&&!meme(pris,m)&&i>=0?mettre(pris,i,m):choisir(m);
 if('enlever'in d){pris=null;return modifier(c=>R.enlever(c,m.c,m.a,m.b))}
 if('couper'in d)return modifier(c=>R.couper(c,m.c,m.a,m.b));
 if('pause'in d)return modifier(c=>R.inserer(c,i));
 if('fermer'in d)return modifier(c=>R.fermer(c,i));
 if('normale'in d)return modifier(c=>R.dater(c,i,''));
});
P.addEventListener('contextmenu',e=>{const x=e.target.closest('.planning .morceau');if(!x||e.pointerType==='touch'||e.target.matches('input'))return;e.preventDefault();const m=lireM(x);pris=null;modifier(c=>R.enlever(c,m.c,m.a,m.b))});
P.addEventListener('change',e=>{
 const d=e.target.dataset,x=e.target;if('filtre'in d){filtre=x.value;return dessiner()}
 if('date'in d){const i=+soirDe(x),v=x.value;if(!v)return redessiner();return modifier(c=>R.dater(c,i,v)).then(ok=>ok||redessiner())}
 if(d.borne){const m=lireM(x.closest('.morceau')),[a,b]=d.borne==='a'?[+x.value,m.b]:[m.a,+x.value];modifier(c=>R.regler(c,m.c,m.a,m.b,a,b)).then(ok=>ok||redessiner())}
});

// Glisser-déposer, à la souris. Au doigt, la sélection en deux touches prend le relais.
let glisse=null,marque=null;
const marquer=x=>{if(x===marque)return;marque?.classList.remove('dessus');marque=x;x?.classList.add('dessus')};
for(const Z of[K,P]){
 Z.addEventListener('dragstart',e=>{const x=e.target.closest?.('[draggable]');if(!x)return;glisse=Z===P?lireM(x):x.dataset.mini?{c:x.dataset.mini,liste:true}:{c:x.closest('[data-course]').dataset.course};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',C.c[glisse.c].n)});
 const place=e=>e.target.closest?.(Z===P?'.planning .morceau,[data-soir],.reserve':glisse.liste?'[data-course],[data-mois]':'[data-course],[data-mois],.mini');
 Z.addEventListener('dragover',e=>{if(!glisse)return;const x=place(e);marquer(x);if(x){e.preventDefault();e.dataTransfer.dropEffect='move'}});
 Z.addEventListener('drop',e=>{
  const x=place(e),m=glisse;if(!m||!x)return;e.preventDefault();lacher();
  if(x.matches('.mini'))sortir(m.c);
  else if(Z===K){const avant=x.dataset.course;if(avant!==m.c)modifier(c=>R.classer(c,m.c,+x.closest('[data-mois]').dataset.mois,avant))}
  else if(x.matches('.reserve'))modifier(c=>R.enlever(c,m.c,m.a,m.b));
  else mettre(m,+soirDe(x),x.matches('.morceau')?lireM(x):undefined);
 });
}
const lacher=()=>{glisse=null;marquer(null)};
addEventListener('dragend',lacher);
