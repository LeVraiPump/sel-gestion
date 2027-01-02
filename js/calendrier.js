// Onglet Calendrier : courses par soirée ou par catégorie, et la fiche d'une course avec ses étapes. Lecture publique ; les admins modifient dans calendrier-admin.js.
import {fichier} from './parcours.js';
import {$,esc,nombre} from './commun.js';
import {T,DP,LOC} from './langue.js';
import {classique} from './regles-uci.js';
import {VIDE,CATEGORIES,RELIEFS,rangees,soirees,dates,colonne,aujourdhui} from './regles-calendrier.js';
import * as atelier from './calendrier-admin.js';
import * as departs from './departs.js';
import * as base from './base.js';
let C=null,lisible=true,pret=false,admin=false,vue='',ouverte='',volet='',vu='',vuF='';const ouvertes=new Set;
// null = pas encore de calendrier, undefined = illisible (règles de sécurité pas encore publiées).
export function donnees(c){pret=true;lisible=c!==undefined;atelier.recevoir(c||VIDE)}
atelier.relier(c=>{C=c;dessiner()});
departs.relier(()=>{if(C)fiche()});
export function activer(ok){admin=ok;if(!ok&&(vue==='courses'||vue==='soirees'))vue='';dessiner()}
export const badge=k=>`<span class="cat ${k}">${CATEGORIES[k]}</span>`;
const FORME={plat:'0 17 9 15 20 16 32 14 48 15',vallon:'0 16 7 11 13 15 21 9 28 14 36 8 42 13 48 11',moyenne:'0 17 9 14 17 7 23 12 32 5 39 12 48 9',montagne:'0 18 8 15 17 3 24 14 33 6 37 10 48 0',paves:'0 16 48 16',clm:'0 16 14 14 30 15 48 13',clme:'0 16 14 14 30 15 48 13',prologue:'0 16 48 16'};
const PLUS={paves:'<path d="M3 9h6v4H3zM12 9h6v4h-6zM21 9h6v4h-6zM30 9h6v4h-6zM39 9h6v4h-6z"/>',clm:'<circle cx="24" cy="6" r="4.4"/>',clme:'<circle cx="13" cy="6" r="4.4"/><circle cx="24" cy="6" r="4.4"/><circle cx="35" cy="6" r="4.4"/>',prologue:'<circle cx="24" cy="8" r="4.4"/>'};
export const dessin=p=>FORME[p]?`<svg class="relief ${p}" viewBox="0 0 48 20" aria-hidden="true"><path d="M0 20L${FORME[p]} 48 20z"/>${PLUS[p]||''}</svg>`:'<i class="relief"></i>';
const date=(s,o)=>new Date(s+'T12:00:00Z').toLocaleDateString(LOC,{timeZone:'UTC',...o});
export const longue=s=>date(s,{weekday:'long',day:'numeric',month:'long'}),courte=s=>date(s,{weekday:'short',day:'numeric',month:'short'});
export const quand=(s,D)=>D[s]?courte(D[s]):T`Soirée ${s+1}`;
export const tranche=(c,a,b)=>classique(c.k)?'':a===1&&b===c.nb?T`${c.nb} étapes`:a===b?T`Étape ${a} sur ${c.nb}`:T`Étapes ${a} à ${b} sur ${c.nb}`;
// Une ligne par semaine sur grand écran : chaque soirée se range sous son jour.
export const depart=s=>s?` style="--c:${colonne(s)+1}"`:'';
export const jourTitre=(s,i)=>s?`<b>${esc(longue(s))}</b><small>${T`Soirée ${i+1}`}</small>`:`<b>${T`Soirée ${i+1}`}</b>`;

function dessiner(){
 // Caché au public tant qu'un admin ne l'a pas ouvert.
 const ouvert=!!C?.on;$('n6').hidden=!admin&&!ouvert;if(!pret||!C)return;
 const voir=lisible&&(admin||ouvert),L=voir?rangees(C):[],plan=C.s.some(s=>s.l.length),v=vue||(plan?'date':admin&&!L.length?'courses':'cat');
 $('k-vues').hidden=!voir||!admin&&!L.length;for(const b of $('k-vues').children){b.setAttribute('aria-pressed',b.dataset.v===v);if(/courses|soirees/.test(b.dataset.v))b.hidden=!admin}
 const edite=voir&&admin&&(v==='courses'||v==='soirees');
 // L'admin reste où il travaille, même quand la première course arrive.
 if(edite)vue=v;atelier.montrer(edite?v:'');$('k-corps').hidden=!voir||edite;
 const m=!lisible?admin?T`Le calendrier attend les nouvelles règles de sécurité : publie firestore.rules dans la console Firebase, puis recharge la page.`:T`Le calendrier sera bientôt en ligne.`:!voir||!L.length?edite?'':T`Le calendrier sera bientôt en ligne.`:v==='date'&&!plan?T`Les soirées ne sont pas encore fixées.`:admin&&!ouvert&&!edite?T`Aperçu : les joueurs ne voient pas encore cet onglet.`:'';
 $('k-etat').textContent=m;$('k-etat').hidden=!m;
 const h=!voir||edite||!L.length?'':v==='date'?plan?parDate():'':parCategorie(L);
 if(h!==vu){const f=document.activeElement?.dataset?.k;$('k-corps').innerHTML=vu=h;if(f)$('k-corps').querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus({preventScroll:true})}
 fiche();
}
function parDate(){
 const D=dates(C),J=aujourdhui(base.horloge()),suite=D[0]?D.findIndex((d,i)=>d>=J&&C.s[i].l.length):-1;
 const carte=(s,i)=>`<li class="soir ${i===suite?'suite':D[i]&&D[i]<J?'passe':''}"${depart(D[i])}><h3>${i===suite?`<em>${D[i]===J?T`Ce soir`:T`Prochaine soirée`}</em>`:''}${jourTitre(D[i],i)}</h3>`+(s.l.length?s.l.map(m=>{const c=C.c[m.c];return`<button data-c="${esc(m.c)}" data-k="${i}-${esc(m.c)}-${m.a}">${badge(c.k)}<b>${esc(c.n)}</b>${classique(c.k)?'':`<small>${tranche(c,m.a,m.b)}</small>`}</button>`}).join(''):`<p>${T`Pas de course`}</p>`)+'</li>';
 const L=C.s.map(carte),passe=i=>D[i]&&D[i]<J,avenir=L.filter((_,i)=>!passe(i)),finies=L.filter((_,i)=>passe(i)&&C.s[i].l.length);
 // Une soirée passée descend en bas de page dès le lendemain. Une soirée sans date reste à sa place.
 return`<p class="note">${C.d?T`Rendez-vous à 20h35 (heure de Paris), le mercredi, le vendredi et le dimanche. Touche une course pour voir ses étapes.`:T`Les dates ne sont pas encore fixées. On joue le mercredi, le vendredi et le dimanche à 20h35 (heure de Paris).`}</p>`+(avenir.length?`<ul class="soirs">${avenir.join('')}</ul>`:'')+(finies.length?`<section class="passees"><h2>${T`Soirées passées`}</h2><ul class="soirs">${finies.join('')}</ul></section>`:'');
}
const jours=(id,D)=>{const S=soirees(C,id);return S.length?[...new Set(S.map(m=>quand(m.s,D)))].join(', '):T`Date à venir`};
function parCategorie(L){
 const D=dates(C),tot=c=>Object.values(c.e).reduce((a,e)=>a+(e.km||0),0),tot1=id=>soirees(C,id)[0]?.s??Infinity;
 return Object.keys(CATEGORIES).map(k=>{const l=L.filter(c=>c.k===k).sort((a,b)=>tot1(a.id)-tot1(b.id));return l.length?`<section class="kcat"><h3>${badge(k)}<small>${l.length}</small></h3><ul>${l.map(c=>`<li><button data-c="${esc(c.id)}" data-k="c${esc(c.id)}"><b>${esc(c.n)}</b><span>${[classique(k)?'':T`${c.nb} étapes`,tot(c)?T`${nombre(Math.round(tot(c)))} km`:''].filter(Boolean).join(' · ')}</span><small>${esc(jours(c.id,D))}</small></button></li>`).join('')}</ul></section>`:''}).join('');
}
// Fiche d'une course, dans une fenêtre.
const captures=c=>Object.values(c.e).map(e=>e.i).filter(Boolean),toutOuvert=c=>captures(c).every(i=>ouvertes.has(i));
const resume=id=>{const D=dates(C),S=soirees(C,id),c=C.c[id];return classique(c.k)||!S.length?jours(id,D):S.map(m=>`${quand(m.s,D)}${DP}${tranche(c,m.a,m.b).toLowerCase()}`).join(' · ')};
function fiche(){
 const c=C.c[ouverte],F=$('k-fiche');if(!ouverte)return;if(!c||!lisible){F.close();return}
 const D=dates(C),S=soirees(C,ouverte),cl=classique(c.k),depart=departs.pour(ouverte),enListe=!!depart&&(volet||(depart.apercu?'parcours':'depart'))==='depart';
 const h=`<button class="fermer" data-fermer data-k="x" aria-label="${T`Fermer`}">✕</button>${badge(c.k)}<h2 id="k-nom">${esc(c.n)}</h2><p>${esc(resume(ouverte))}</p>${c.w||c.u?`<p class="version">${c.w?`${T`Parcours`}${DP}${esc(c.w)} `:''}${c.u&&/^https:/.test(c.u)?`<a href="${esc(c.u)}" target="_blank" rel="noopener">${T`Voir le parcours`}</a>`:''}</p>`:''}${depart?`<div class="vues" role="group" aria-label="${T`Affichage de la course`}"><button data-volet="depart" data-k="vd" aria-pressed="${enListe}">${T`Start list`}</button><button data-volet="parcours" data-k="vp" aria-pressed="${!enListe}">${T`Parcours`}</button></div>`:''}`+(enListe?departs.afficher(depart):`${captures(c).length>1?`<button class="tout" data-tout data-k="tout" aria-expanded="${toutOuvert(c)}">${toutOuvert(c)?T`Replier tout`:T`Déplier tout`}</button>`:''}<ol class="etapes">`+Array.from({length:c.nb},(_,q)=>{
  const j=q+1,e=c.e[j]||{},m=S.find(x=>x.a<=j&&x.b>=j),nom=[e.a,e.b].filter(Boolean).map(esc).join(' → '),d=[e.km?T`${nombre(e.km)} km`:'',e.p?RELIEFS[e.p]:'',!cl&&m?esc(quand(m.s,D)):''].filter(Boolean).join(' · '),o=e.i&&ouvertes.has(e.i);
  return`<li class="${!cl&&m&&S.indexOf(m)%2?'autre':''}">${cl?'':`<b>${j}</b>`}${dessin(e.p)}<span>${nom||T`Parcours à venir`}${d?`<small>${d}</small>`:''}</span>${e.i?`<button data-i="${esc(e.i)}" data-k="i${j}" aria-expanded="${!!o}">${o?T`Masquer`:T`Voir le profil`}</button>`:''}${o?`<div class="capture" data-capture="${esc(e.i)}" data-alt="${cl?T`Profil de la course`:T`Profil de l’étape ${j}`}">${T`Chargement…`}</div>`:''}</li>`}).join('')+'</ol>');
 if(h!==vuF){const f=document.activeElement?.dataset?.k;$('k-detail').innerHTML=vuF=h;if(f)$('k-detail').querySelector(`[data-k="${f}"]`)?.focus({preventScroll:true});montrerImages()}
 if(!F.open)F.showModal();
}
const IMAGES=new Map;
// Les images arrivent une par une : chacune se place sans redessiner les autres.
function montrerImages(){
 for(const x of $('k-detail').querySelectorAll('[data-capture]')){const u=IMAGES.get(x.dataset.capture);if(u===undefined||x.firstElementChild)continue;if(!u){x.textContent=T`Cette image n’a pas pu être chargée.`;continue}const b=document.createElement('button'),g=new Image;b.dataset.grand='';g.alt=x.dataset.alt;g.src=u;b.append(g,T`Agrandir`);x.replaceChildren(b)}
}
async function charger(i){
 const f=fichier(i);if(f){IMAGES.set(i,f);return montrerImages()}
 if(!IMAGES.has(i)){let u='';try{u=await base.lireProfil(i)}catch(e){console.error(e)}IMAGES.set(i,/^data:image\/(webp|jpeg|png);base64,/.test(u)?u:'');montrerImages();if(!IMAGES.get(i))IMAGES.delete(i)}
}
// parcours = montrer d'abord les étapes, même si la start list est en ligne. Une course d'un jour s'ouvre avec son profil déplié.
export const voir=(id,parcours)=>{departs.relancer();ouverte=id;volet=parcours?'parcours':'';ouvertes.clear();const c=C.c[id],L=c&&classique(c.k)?captures(c):[];L.forEach(i=>ouvertes.add(i));fiche();L.forEach(charger);$('k-fiche').scrollTop=0};
$('k-corps').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)voir(b.dataset.c)});
$('k-vues').addEventListener('click',e=>{const v=e.target.dataset.v;if(v){vue=v;dessiner()}});
$('k-fiche').addEventListener('click',e=>{
 // Un clic à côté de la fenêtre la ferme.
 if(e.target===$('k-fiche')||e.target.closest('[data-fermer]'))return $('k-fiche').close();
 const c=C.c[ouverte],b=e.target.closest('[data-i]'),g=e.target.closest('[data-grand]');if(!c)return;
 if(g)return agrandir(g.firstElementChild);
 const p=e.target.closest('[data-partage]');if(p)return departs.partager(p,departs.pour(ouverte),{n:c.n,k:CATEGORIES[c.k],badge:badge(c.k),d:resume(ouverte)});
 const v=e.target.closest('[data-volet]');if(v){volet=v.dataset.volet;return fiche()}
 if(e.target.closest('[data-tout]')){const L=captures(c),oui=!toutOuvert(c);ouvertes.clear();if(oui)L.forEach(i=>ouvertes.add(i));fiche();if(oui)L.forEach(charger)}
 else if(b){const i=b.dataset.i;if(ouvertes.delete(i))return fiche();ouvertes.add(i);fiche();charger(i)}
});
$('k-fiche').addEventListener('close',()=>{ouverte=vuF='';ouvertes.clear();$('k-detail').innerHTML=''});

// ── Capture en grand ──
// Deux tailles : l'image entière, ou assez grande pour lire les petits textes, à faire glisser dans l'écran.
const G=$('k-grand'),Z=$('k-zoom'),I=$('k-photo');let grand=false,glisse=null;
const entiere=()=>Math.min(Z.clientWidth,Z.clientHeight*I.naturalWidth/I.naturalHeight,I.naturalWidth*1.5);
const lisibleA=()=>Math.max(entiere()*1.8,Math.min(I.naturalWidth*1.5,Z.clientHeight*I.naturalWidth/I.naturalHeight));
// (x, y) : point de l'écran qui reste sous le doigt quand la taille change.
function taille(oui,x=0,y=0){
 const a=I.getBoundingClientRect(),u=a.width?(x-a.left)/a.width:0,v=a.height?(y-a.top)/a.height:0;
 grand=oui;I.style.width=Math.floor(oui?lisibleA():entiere())+'px';$('k-taille').textContent=oui?T`Voir en entier`:T`Agrandir`;Z.classList.toggle('loupe',!oui);
 const b=I.getBoundingClientRect();Z.scrollLeft+=b.left+u*b.width-x;Z.scrollTop+=b.top+v*b.height-y;
}
async function agrandir(g){
 I.src=g.src;I.alt=g.alt;$('k-legende').textContent=g.alt;G.showModal();
 try{await I.decode()}catch{return G.close()}
 // Sur un téléphone, l'image entière est déjà dans la fiche : on commence en grand.
 Z.scrollLeft=Z.scrollTop=0;taille(entiere()<I.naturalWidth*.6);
}
G.addEventListener('click',e=>{
 if(e.target.closest('[data-fermer]')||e.target===Z)return G.close();
 if(e.target.id==='k-taille'){const z=Z.getBoundingClientRect();taille(!grand,z.left+z.width/2,z.top+z.height/2)}
 else if(e.target===I&&!glisse?.bouge)taille(!grand,e.clientX,e.clientY);
});
G.addEventListener('close',()=>{I.removeAttribute('src');I.style.width=''});
addEventListener('resize',()=>{if(G.open)taille(grand)});
// À la souris, l'image se tire comme une carte. Au doigt, le défilement du navigateur suffit.
Z.addEventListener('pointerdown',e=>{glisse=e.pointerType==='mouse'&&e.button===0?{x:e.clientX,y:e.clientY,l:Z.scrollLeft,t:Z.scrollTop,bouge:false}:null});
addEventListener('pointermove',e=>{if(!glisse||!G.open||!(e.buttons&1))return;const x=e.clientX-glisse.x,y=e.clientY-glisse.y;if(Math.hypot(x,y)>5)glisse.bouge=true;if(glisse.bouge){Z.scrollLeft=glisse.l-x;Z.scrollTop=glisse.t-y}});
