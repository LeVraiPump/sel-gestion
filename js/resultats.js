// Onglet Résultats : courses déjà jouées, puis classements de chaque étape. Lecture publique ; les admins ajoutent et retirent.
import {$,esc,eur,nom} from './commun.js';
import {T,pl,ieme} from './langue.js';
import {avecMaillot,maillot} from './maillots.js';
import {drapeauDe} from './drapeaux.js';
import {boutonFiche} from './fiche-coureur.js';
import {BAREME,TITRES,classique,places,pointsDe,primes,terminee,corriger,equipesChrono,tempsAffiche} from './regles-uci.js';
import {faire} from './actions.js';
import * as saisie from './saisie.js';
import * as base from './base.js';
const HAUT=25;
let long=false,indiv=false,E=null,U=null,admin=false,ouverte='',C=null,stop=null,jour=0,q='e',sure='',vu='';
export function etat(e){E=e;saisie.etat(E,U);dessiner()}
// null = pas lisible, {c: {}} = aucune course.
export function donnees(u){U=u;saisie.etat(E,U);dessiner()}
export function activer(ok){admin=ok;$('r-admin').hidden=!ok;if(!ok){saisie.vider();corr=null}dessiner()}
const equipe=t=>E?.t[t]?avecMaillot(t,E.t[t].n):'';
export const categorie=k=>`<span class="cat ${k}">${BAREME[k].n}</span>`;
const temps=v=>esc(tempsAffiche(v));
// Correction en cours : {j étape, q classement, avant, r}. Rien n'est enregistré avant le bouton.
let corr=null;
function ouvrir(id){
 stop?.();stop=null;ouverte=id;C=null;jour=0;q='e';sure='';long=false;corr=null;if(id)stop=base.suivreCourse(id,c=>{if(!c)return ouvrir('');C=c;if(!C.e[jour]){jour=Math.max(...Object.keys(C.e));q=!classique(C.k)&&C.e[jour].r.g?'g':'e'}dessiner()},()=>ouvrir(''));
 dessiner();if(id)$('v4').scrollIntoView({block:'start'});
}
function dessiner(){
 const L=Object.entries(U?.c||{}).sort((a,b)=>b[1].at-a[1].at);
 $('r-etat').hidden=L.length>0;$('r-etat').textContent=U?T`Aucune course jouée pour l’instant.`:T`Les résultats seront bientôt en ligne.`;
 $('r-liste').hidden=!!ouverte;$('r-course').hidden=!ouverte;
 const h=ouverte?C&&U?.c[ouverte]?course():`<p>${T`Chargement…`}</p>`:L.map(([i,c])=>{
  const fin=terminee(c),n=Math.max(...Object.keys(c.e)),g=fin&&!classique(c.k)?c.f.g[0]:c.e[n]?.i[0],y=!fin&&c.e[n]?.y?.[0];
  return`<li>${categorie(c.k)}<button data-c="${esc(i)}"><b>${esc(c.n)}</b></button><span class="vq">${g?`${maillot(c.t[g]||'')}${drapeauDe(g)}${esc(nom(g))}${boutonFiche(g)}`:y?equipe(y):''}</span><small>${classique(c.k)?T`Classique`:fin?T`Terminée · ${c.nb} étapes`:T`Étape ${n} sur ${c.nb}`}</small></li>`}).join('');
 // Rien n'est redessiné si rien n'a changé : le menu ouvert et la sélection restent en place.
 if(vu===h)return;vu=h;const f=document.activeElement?.dataset?.k;$(ouverte?'r-course':'r-liste').innerHTML=h;
 if(f)$('r-course').querySelector(`[data-k="${f}"]`)?.focus({preventScroll:true});$('r-course').querySelector('.jours [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'});
}
const ecrit=i=>i[0]==='?'?i.slice(1):nom(i);
const podium=l=>`<ol class="podium">${l.slice(0,3).map((i,r)=>`<li>${maillot(C.t[i]||'')}<b>${ieme(r+1)}</b><span>${drapeauDe(i)}${esc(nom(i))}${boutonFiche(i)}</span><small>${esc(E?.t[C.t[i]]?.n||'')}</small></li>`).join('')}</ol>`;
function course(){
 const cl=classique(C.k),e=C.e[jour],R=U.c[ouverte],dernier=cl||jour===C.nb,qs=['e','g','p','m'].filter(x=>e.r[x]);if(!qs.includes(q))q=qs[0];
 const edit=corr?.j===jour&&corr.q===q,l=edit?corr.r:e.r[q],pts=r=>q==='e'?e.x?0:pointsDe(C.k,q,r):dernier?pointsDe(C.k,q,r):0,avecPts=!!pts(0),final=!cl&&R.f?.g,gagnant=cl?C.e[1].r.e?.i:final;
 let h=`<button class="lien" data-retour data-k="retour">← ${T`Toutes les courses`}</button><div class="titre-course">${categorie(C.k)}<h2>${esc(C.n)}</h2></div>`+(gagnant?podium(gagnant):'');
 if(!cl)h+=`<div class="jours" role="group" aria-label="${T`Étapes`}">${Object.keys(C.e).map(Number).sort((a,b)=>a-b).map(n=>`<button data-j="${n}" data-k="j${n}" aria-pressed="${n===jour}" aria-label="${T`Étape ${n}`}">${n}</button>`).join('')}</div><h3>${T`Étape ${jour}`}${e.x?` · ${T`chrono par équipes`}`:''}${e.ti?`<small>${esc(e.ti)}</small>`:''}</h3>`;
 if(qs.length>1)h+=`<div class="vues" role="group" aria-label="${T`Classement affiché`}">${qs.map(x=>`<button data-q="${x}" data-k="q${x}" aria-pressed="${x===q}">${TITRES[x]}</button>`).join('')}</div>`;
 if(e.x&&q==='e')h+=`<table class="clt"><thead><tr><th>${T`Rang`}</th><th>${T`Équipe`}</th><th class="r">${T`Temps`}</th><th class="r">${T`Points UCI`}</th></tr></thead><tbody>${equipesChrono(l,C.t).map((x,r)=>`<tr class="${r<places(C.k,'e')?'haut':''}"><td>${r+1}</td><td>${equipe(x.t)}</td><td class="r">${temps(x.v)}</td><td class="r"><b>${pointsDe(C.k,'e',r)||''}</b></td></tr>`).join('')}</tbody></table><p class="note">${T`Chaque équipe a le temps de son premier coureur. Les points UCI, la victoire et la prime vont à l’équipe, pas aux coureurs.`}</p>`;
 if(edit)h+=`<p class="note">${T`Change le numéro d’une place pour déplacer un coureur : les autres se décalent, et il prend le temps de celui qu’il suit.`}</p>`;
 const coureurs=`<table class="clt ${edit?'corr':''}"><thead><tr><th>${T`Rang`}</th><th>${T`Coureur`}</th><th>${T`Équipe`}</th><th class="r">${q==='p'||q==='m'?T`Points`:T`Temps`}</th>${avecPts?`<th class="r">${T`Points UCI`}</th>`:''}${edit?'<th></th>':''}</tr></thead><tbody>${l.i.slice(0,long?Infinity:HAUT).map((i,r)=>`<tr class="${avecPts&&r<places(C.k,q)?'haut':''}"><td>${edit?`<input type="number" min="1" max="${l.i.length}" value="${r+1}" data-place="${r}" data-k="p${esc(i)}" aria-label="${T`Place de ${esc(ecrit(i))}`}">`:r+1}</td><td>${i[0]==='?'?esc(i.slice(1)):drapeauDe(i)+esc(nom(i))+boutonFiche(i)}</td><td class="eq">${equipe(C.t[i])}</td><td class="r">${temps(l.v[r]||'')}</td>${avecPts?`<td class="r"><b>${pts(r)||''}</b></td>`:''}${edit?`<td class="r"><button data-hors="${r}" data-k="h${esc(i)}" aria-label="${T`Retirer ${esc(ecrit(i))}`}">✕</button></td>`:''}</tr>`).join('')}</tbody></table>`+(l.i.length>HAUT?`<div class="row"><button data-long data-k="long">${long?T`Voir moins`:T`Voir les ${l.i.length} coureurs`}</button></div>`:'');
 h+=e.x&&q==='e'&&!edit?`<details data-indiv ${indiv?'open':''}><summary>${T`Ordre d’arrivée des coureurs`}</summary>${coureurs}</details>`:coureurs;
 if(admin)h+=`<div class="row">${edit?`<button class="go" data-corr="ok" data-k="cok" ${corr.r===corr.avant?'disabled':''}>${T`Enregistrer la correction`}</button><button data-corr="non" data-k="cnon">${T`Annuler`}</button>`:`<button data-corr="oui" data-k="coui">${T`Corriger ce classement`}</button>${e.o?.[q]?`<button data-corr="origine" data-k="cori">${T`Revenir au classement d’origine`}</button>`:''}`}</div>`;
 if(!dernier&&q!=='e')h+=`<p class="note">${T`Ce classement ne donne des points UCI qu’à la dernière étape.`}</p>`;
 const P=primes(R);
 if(P.length)h+=`<details><summary>${T`Primes de la course`}</summary><table class="clt"><tbody>${P.map(p=>`<tr><td>${equipe(p.t)}</td><td>${detailPrime(p,C.k)}</td><td class="r"><b>${eur(p.m)}</b></td></tr>`).join('')}</tbody></table></details>`;
 if(admin){const b=(k,t)=>`<button data-suppr="${k}" data-k="s${k}" class="${sure===k?'danger':''}">${sure===k?T`Confirmer ?`:t}</button>`;h+=`<div class="row">${cl?'':b('jour',T`Retirer l’étape ${jour}`)}${b('tout',T`Retirer toute la course`)}</div><p class="note">${T`Les points, les victoires et les primes se recalculent tout seuls. Un résultat ajouté de nouveau remplace l’ancien.`}</p>`}
 return h;
}
export const detailPrime=(p,k)=>(p.i?`${drapeauDe(p.i)}${esc(nom(p.i))}${boutonFiche(p.i)}, ${ieme(p.r+1)}${classique(k)?'':` · ${TITRES[p.q]}`}`:p.n>1?T`${p.n} étapes gagnées`:T`1 étape gagnée`)+(p.b?T` + bonus ${eur(p.b)}`:'');
$('r-liste').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)ouvrir(b.dataset.c)});
$('r-course').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('retour'in d)return ouvrir('');
 if(d.suppr){if(sure!==d.suppr){sure=d.suppr;return dessiner()}sure='';const id=ouverte,j=d.suppr==='jour'?jour:0,n=C.n;await faire(()=>base.retirerResultat(id,j),j?T`Étape ${j} retirée : ${n}.`:T`Course retirée : ${n}.`);return dessiner()}
 sure='';
 if(d.corr){
  const c=corr,id=ouverte,j=jour,cl=q,n=C.n;
  if(d.corr==='oui'){const r=C.e[j].r[cl];corr={j,q:cl,avant:r,r}}
  else if(d.corr==='non')corr=null;
  else if(d.corr==='ok'){if(await faire(()=>base.corrigerResultat(id,c.j,c.q,c.avant,c.r),T`Classement corrigé : ${n}.`))corr=null}
  else await faire(()=>base.corrigerResultat(id,j,cl,C.e[j].r[cl]),T`Classement d’origine remis : ${n}.`);
  return dessiner();
 }
 if(d.hors){corr.r=corriger(corr.r,corr.q,+d.hors);return dessiner()}
 if('long'in d)long=!long;if(d.j){jour=+d.j;corr=null}if(d.q){q=d.q;corr=null}dessiner();
});
$('r-course').addEventListener('change',e=>{
 const p=e.target.dataset.place;if(p===undefined||!corr)return;const a=Math.trunc(+e.target.value);vu='';if(a>0&&a-1!==+p)corr.r=corriger(corr.r,corr.q,+p,a-1);dessiner();
});
$('r-course').addEventListener('toggle',e=>{if('indiv'in e.target.dataset)indiv=e.target.open},true);
