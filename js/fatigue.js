// Onglet Fatigue : chaque manager titulaire inscrit ses coureurs aux courses de la saison, selon leurs points de fatigue. Les admins voient et corrigent toutes les équipes.
import {$,NOTES,esc,nom,parId,say,grille,cache} from './commun.js';
import {T,DP,pl} from './langue.js';
import {maillot,avecEquipe} from './maillots.js';
import {boutonFiche} from './fiche-coureur.js';
import {voir as voirCourse} from './calendrier.js';
import {demander} from './encheres-admin.js';
import {faire} from './actions.js';
import {Refus,parNom,libelle} from './regles.js';
import {CATEGORIES,VIDE,reprendre} from './regles-calendrier.js';
import {saison,programme,basculer,inscrits,suivi,listes,departs,reglerCourse,chevaucher,valeur,PLAFOND} from './regles-fatigue.js';
import * as startlists from './departs.js';
import * as base from './base.js';
// F = undefined tant que rien n'est arrivé, false si les règles Firebase ne sont pas publiées. TOUT = inscriptions de toutes les équipes, pour les admins.
let E=null,C=null,F,S=saison(null),moi=null,admin=false,TOUT=null,I={},suivie='',stop=null,choisie='',vue=matchMedia('(max-width:720px)').matches?'course':'tableau',ouverte='',vu={};
const ecrire=(id,h)=>{if(vu[id]===h)return;vu[id]=h;const k=$(id).contains(document.activeElement)&&document.activeElement.dataset.k;$(id).innerHTML=h;if(k)$(id).querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({preventScroll:true})};
export function demarrer(){
 base.suivreCalendrier(c=>{C=c;calculer()},()=>{C=null;calculer()});
 base.suivreFatigue(f=>{F=f;calculer()},()=>{F=false;calculer()});
}
const calculer=()=>{S=saison(C,F||null);dessiner()};
export function etat(e){E=e;dessiner()}
export function compte(c){moi=c;ecouter()}
export function activer(ok){admin=ok;ecouter()}
const equipeDe=()=>moi?.titulaire&&E?.t[moi.t]?moi.t:'';
// Un admin reçoit toutes les inscriptions, un manager les siennes seulement.
function ecouter(){
 const v=admin?'*':moi?.titulaire&&moi.t||'';if(v!==suivie){
  stop?.();stop=null;suivie=v;I={};TOUT=null;const ko=()=>dessiner();
  if(v==='*')stop=base.suivreToutesInscriptions(x=>{TOUT=x;dessiner()},ko);else if(v)stop=base.suivreInscriptions(v,x=>{I=x||{};dessiner()},ko);
 }
 dessiner();
}
const effectif=t=>Object.keys(E.r).filter(i=>E.r[i][0]===t&&parId.has(i)).sort((a,b)=>parId.get(b)[2]-parId.get(a)[2]||nom(a).localeCompare(nom(b),'fr'));
const duMoment=()=>departs(S,Object.fromEntries(parNom(E).map(t=>[t,effectif(t)])),TOUT);
const equipe=()=>admin?E.t[choisie]?choisie:equipeDe()||parNom(E)[0]:equipeDe();
const lues=t=>admin?TOUT?.[t]||{}:I;
const modifiable=()=>admin||!!F?.on;
const pts=n=>T`${n} point${pl(n)}`;
// Les deux meilleures notes d'un coureur, pour le choisir sans changer d'onglet. Baroudeur et descente n'intéressent pas les managers.
const forts=i=>NOTES.map((n,k)=>[n[0],parId.get(i)[k+4]]).filter(([n])=>n!=='BAR'&&n!=='DES').sort((a,b)=>b[1]-a[1]).slice(0,2).map(([n,v])=>`${T(n)} ${v}`).join(' · ');
function dessiner(){
 if(!E||F===undefined)return;
 startlists.situer({E,dep:F?.dep||0,direct:admin&&TOUT&&F?.at?duMoment:null});
 const pret=S.C.size>0,t=equipe();$('n7').hidden=!(admin||F&&F.at);$('x-admin').hidden=!admin||!F&&F!==null;if(cache('v7',dessiner))return;
 $('x-etat').textContent=F===false?admin?T`Les nouvelles règles ne sont pas encore publiées dans Firebase.`:T`Le fichier fatigue n’est pas encore ouvert.`:!admin&&!F?.at?T`Le fichier fatigue n’est pas encore ouvert.`:!pret?T`Le calendrier de la saison n’est pas encore prêt.`
  :admin?F?.on?T`Ouvert aux managers.`:F?.at?T`Fermé aux managers. Tu peux encore tout modifier.`:T`Pas encore ouvert : seuls les admins voient cet onglet.`
  :!moi?T`Connecte-toi pour inscrire tes coureurs.`:!t?T`Seuls les managers titulaires remplissent le fichier. Demande à un admin de te nommer.`
  :F.on?T`Ouvert : chaque choix s’enregistre tout seul.`:T`Fermé : tu peux relire tes inscriptions, mais plus les changer.`;
 $('x-etat').classList.toggle('on',!!F?.on);
 if(admin&&F!==false)panneau();
 const montrer=pret&&F!==false&&!!t&&(admin||!!F?.at);$('x-corps').hidden=!montrer;if(!montrer)return;
 const L=effectif(t),J=lues(t),s=suivi(S,J,L);
 $('x-choix').hidden=!admin;if(admin){ecrire('x-t',parNom(E).map(i=>`<option value="${esc(i)}">${esc(libelle(E,i))}</option>`).join(''));$('x-t').value=t}
 // Un admin chez une autre équipe que la sienne : on le lui rappelle, car ses choix s'enregistrent chez elle.
 const mien=equipeDe();$('x-main').hidden=!admin||t===mien;$('x-retour').hidden=!mien;if(admin)ecrire('x-main-t',T`Tu as la main sur les start lists de ${maillot(t)+esc(libelle(E,t))}. Chaque choix s’enregistre à la place du manager.`);
 $('x-ok').textContent=s.ok+' / '+s.n;$('x-nb').textContent=L.filter(i=>J[i]?.some(id=>S.C.has(id))).length+' / '+L.length;ecrire('x-pb',s.pb.map(p=>{const i=L.find(i=>p.startsWith(nom(i)+DP));return`<li>${i?`<span>${esc(nom(i))}${boutonFiche(i)}${esc(p.slice(nom(i).length))}</span>`:esc(p)}</li>`}).join(''));
 for(const b of $('x-vues').children)b.setAttribute('aria-pressed',b.dataset.v===vue);
 $('x-liste').hidden=vue!=='course';$('x-g').hidden=$('x-mois').hidden=vue!=='tableau';(vue==='course'?parCourse:tableau)(L,J);
 $('x-note').textContent=(vue==='course'?T`Touche une course, puis les coureurs à inscrire.`:T`Touche une case pour inscrire un coureur (P) ou le retirer. Le chiffre est sa fatigue au départ de la course : la case est rouge quand il dépasse le plafond. Une case hachurée est impossible pour une autre raison : touche-la pour savoir laquelle. Touche le nom d’une course pour voir son profil et ses étapes.`)+' '+(vue==='course'?T`Un coureur marqué en vert a terminé son programme. Pour le marquer toi-même, passe par le tableau.`:T`Un nom sur fond vert a terminé son programme. Il passe au vert tout seul quand plus aucune course n’est possible, ou quand tu coches la case à côté du nom.`)+' '+T`Le bouton « i » montre les notes du coureur.`+' '+T`Une course ajoute son coût à la fatigue du coureur, et chaque fin de mois en retire. Au départ, un coureur doit avoir ${F?.max??PLAFOND} points au plus, ou le plafond indiqué pour la course.`;
}
const cat=c=>`<span class="cat ${c.k}">${CATEGORIES[c.k]||''}</span>`,mois=k=>T`Mois ${k+1}`;
function parCourse(L,J){
 const P=new Map(L.map(i=>[i,programme(S,J,L,i)])),
  // Terminé : marqué à la main, ou plus aucune course possible.
  fini=i=>!!J.ok?.[i]||P.get(i).complet,libre=modifiable();
 ecrire('x-liste',S.M.map((m,k)=>`<h3>${mois(k)}</h3><ul>`+m.c.map(c=>{
  const D=inscrits(J,L,c.id),on=ouverte===c.id;
  return`<li><button class="tete" data-o="${esc(c.id)}" data-k="${esc(c.id)}" aria-expanded="${on}"><b>${esc(c.n)}</b><span class="nb ${D.length===c.q?'plein':D.length>c.q?'trop':''}">${D.length} / ${c.q}</span><small>${cat(c)} ${pts(c.p)}</small></button>${D.length?`<p class="noms">${D.map(i=>`<span>${esc(nom(i))}${boutonFiche(i)}</span>`).join('')}</p>`:''}`
   +(on?`<div class="choix"><p><button data-f="${esc(c.id)}" data-k="f${esc(c.id)}">${T`Profil et étapes`}</button></p>${c.max!==(F?.max??PLAFOND)?`<p>${T`Plafond de cette course : ${pts(c.max)} au départ.`}</p>`:''}${c.h.length?`<p>${T`En même temps que : ${c.h.map(o=>esc(S.C.get(o).n)).join(', ')}.`}</p>`:''}`
    +L.map(i=>{const p=J[i]?.includes(c.id),f=P.get(i).p.a[c.id],non=P.get(i).non[c.id];return`<div class="${fini(i)?'fini':''}"><button data-i="${esc(i)}" data-c="${esc(c.id)}" data-k="${esc(c.id+'/'+i)}" aria-pressed="${!!p}" class="${non?'non':''}" ${libre?'':'disabled'}><b>${esc(nom(i))}</b><span class="${f>c.max?'rouge':''}">${f}</span><small>${fini(i)?`<em>${T`Programme terminé`}</em> · `:''}${non?esc(non):forts(i)}</small></button>${boutonFiche(i)}</div>`}).join('')+'</div>':'')+'</li>'}).join('')
  +`</ul>${k<S.M.length-1?`<p class="recup">${T`Récupération : −${m.r}`}</p>`:''}`).join(''));
}
// Colonnes du tableau : les courses, et après chaque mois la fatigue une fois la récupération faite.
let largeurs='';const large=x=>x.c?104:56;
function tableau(L,J){
 const K=S.M.flatMap((m,k)=>[...m.c.map(c=>({c,m:k})),...(k<S.M.length-1?[{r:m.r,m:k}]:[])]),cols=K.map(x=>`<col style="width:${large(x)}px">`).join(''),libre=modifiable();
 if(largeurs!==cols){largeurs=cols;for(const g of $('x-g').querySelectorAll('colgroup'))g.innerHTML=cols;$('x-g').style.setProperty('--lt',K.reduce((a,x)=>a+large(x),0)+'px')}
 ecrire('x-hn',`<th><span>${T`Coureur`}</span></th>`);
 ecrire('x-hd',K.map(({c,r,m})=>{if(!c)return`<th class="rec" title="${T`Récupération après le mois ${m+1}`}"><span class="haut">${T`Fin du mois ${m+1}`}</span><b>−${r}</b><small></small></th>`;
  const n=inscrits(J,L,c.id).length;return`<th class="${c.k}"><button data-f="${esc(c.id)}" data-k="f${esc(c.id)}" title="${esc(c.n)} · ${CATEGORIES[c.k]||''} · ${pts(c.p)} · ${T`plafond ${c.max}`}"><span class="haut">${esc(c.n)}</span><i>${CATEGORIES[c.k]||''}</i><b>+${c.p}</b><small class="${n===c.q?'plein':n>c.q?'trop':''}">${n}/${c.q}</small></button></th>`}).join(''));
 let A='',B='';
 for(const i of L){
  const {p,non:N,complet:plein}=programme(S,J,L,i),faux=new Set(p.pb.map(x=>x.id));
  const oui=plein||!!J.ok?.[i];
  A+=`<tr class="${oui?'fini':''}"><td><input type="checkbox" data-fini="${esc(i)}" data-k="ok${esc(i)}" aria-label="${T`Programme terminé`}${DP}${esc(nom(i))}" title="${plein?T`Programme terminé : plus aucune course possible`:T`Marquer le programme comme terminé`}" ${oui?'checked':''} ${libre&&!plein?'':'disabled'}><span title="${esc(nom(i))}">${esc(nom(i))}<small>${forts(i)}</small></span>${boutonFiche(i)}</td></tr>`;
  B+='<tr>'+K.map(({c,m})=>{if(!c)return`<td class="rec ${p.s[m]>(F?.max??PLAFOND)?'rouge':''}">${p.s[m]}</td>`;const on=J[i]?.includes(c.id),f=p.a[c.id],non=N[c.id];
   return`<td><button data-i="${esc(i)}" data-c="${esc(c.id)}" data-k="${esc(c.id+'/'+i)}" aria-pressed="${!!on}" class="${faux.has(c.id)?'faux':f>c.max?'rouge':non?'non':''}" aria-label="${esc(nom(i))}, ${esc(c.n)}${DP}${pts(f)}" ${libre?'':'disabled'}>${on?'P':f}</button></td>`}).join('')+'</tr>';
 }
 ecrire('x-tn',A);ecrire('x-tb',B);
 let x=0;ecrire('x-mois',S.M.map((m,k)=>{const g=x;x+=m.c.length*104+56;return`<button data-g="${g}" data-k="g${k}">${mois(k)}</button>`}).join(''));
}
grille($('x-bs'),$('x-ht'),$('x-hd'));
$('x-corps').addEventListener('click',e=>{const f=e.target.closest('[data-f]'),g=e.target.closest('[data-g]');if(f)voirCourse(f.dataset.f,true);else if(g)$('x-bs').scrollTo({left:+g.dataset.g,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
$('x-vues').addEventListener('click',e=>{const v=e.target.dataset.v;if(v){vue=v;dessiner()}});
$('x-retour').addEventListener('click',()=>{choisie='';ouverte='';dessiner();$('x-t').focus({preventScroll:true})});
$('x-t').addEventListener('change',e=>{choisie=e.target.value;ouverte='';dessiner()});
for(const id of['x-liste','x-tb'])$(id).addEventListener('click',async e=>{
 const o=e.target.closest('[data-o]');if(o){ouverte=ouverte===o.dataset.o?'':o.dataset.o;return dessiner()}
 const b=e.target.closest('[data-i]');if(!b||!modifiable())return;const t=equipe(),{i,c}=b.dataset;
 // L'écran change tout de suite ; Firebase confirme ensuite, ou remet l'ancienne liste en cas de refus.
 let L;try{L=basculer(S,lues(t),effectif(t),i,c)}catch(x){return say(x.message,1)}
 say('');base.inscrire(t,i,L).catch(()=>say(T`Inscription refusée. Le fichier vient peut-être d’être fermé : recharge la page.`,1));
});
$('x-tn').addEventListener('change',e=>{
 const i=e.target.dataset.fini;if(!i||!modifiable())return;
 say('');base.terminer(equipe(),i,e.target.checked).catch(()=>{vu['x-tn']='';dessiner();say(T`Inscription refusée. Le fichier vient peut-être d’être fermé : recharge la page.`,1)});
});

// Panneau admin : ouverture, avancement des équipes et réglages des courses.
const changer=(fn,texte)=>faire(async()=>{await base.changerFatigue(fn);return texte});
$('x-ouvrir').addEventListener('click',()=>changer(f=>({...f,on:true,at:f.at||base.horloge()}),T`Le fichier fatigue est ouvert aux managers titulaires.`));
$('x-fermer').addEventListener('click',()=>changer(f=>({...f,on:false}),T`Le fichier fatigue est fermé. Tu peux le rouvrir à tout moment.`));
$('x-vider').addEventListener('click',async()=>{
 if(await demander(T`Effacer toutes les inscriptions ?`,T`Les inscriptions de toutes les équipes seront effacées et le fichier fermé : les joueurs ne verront plus l’onglet jusqu’à la prochaine ouverture. Les coûts, les plafonds et les chevauchements sont gardés. Impossible de revenir en arrière.`,T`Tout effacer`))
  faire(()=>base.viderFatigue([...new Set([...Object.keys(E.t),...Object.keys(TOUT||{})])]),T`Toutes les inscriptions sont effacées et le fichier est fermé.`);
});
$('x-dep').addEventListener('click',async()=>{
 if(!TOUT)return;const L=parNom(E).filter(t=>{const s=suivi(S,TOUT[t]||{},effectif(t));return s.ok<s.n||s.pb.length}).map(t=>E.t[t].n);
 if(await demander(T`Montrer les start lists aux joueurs ?`,(L.length?T`Attention, fichier fatigue incomplet ou à corriger : ${L.join(', ')}.`:T`Toutes les équipes ont terminé leur fichier fatigue.`)+' '+T`Tout le monde verra les coureurs inscrits à chaque course. Si des inscriptions changent ensuite, reviens ici pour mettre à jour les start lists.`,T`Montrer`))
  faire(()=>base.montrerDeparts(duMoment()),T`Les start lists sont visibles dans le calendrier.`);
});
$('x-dep-non').addEventListener('click',()=>faire(()=>base.montrerDeparts(null),T`Les start lists sont de nouveau cachées aux joueurs.`));
$('x-max').addEventListener('change',async e=>{const v=e.target.value;if(!await changer(f=>({...f,max:valeur(v,0,99)}),T`Plafond enregistré.`))e.target.value=F?.max??PLAFOND});
startlists.alArrivee(()=>{if(E&&admin&&F&&!$('v7').hidden)panneau()});
// Firebase ne garde pas l'ordre des clés.
const canon=d=>JSON.stringify(Object.keys(d).sort().map(c=>[c,Object.keys(d[c]).sort().map(t=>[t,d[c][t]])]));
function panneau(){
 $('x-ouvrir').hidden=!!F?.on;$('x-ouvrir').disabled=!S.C.size;$('x-ouvrir').textContent=F?.at?T`Rouvrir aux managers`:T`Ouvrir aux managers`;$('x-fermer').hidden=!F?.on;$('x-vider').hidden=!F?.at;
 const vues=startlists.publies(),change=!!(F?.dep&&vues&&TOUT&&canon(vues)!==canon(duMoment()));
 $('x-dep').disabled=!TOUT;$('x-departs').hidden=!F?.at;$('x-dep').hidden=!!F?.dep&&!change;$('x-dep').textContent=change?T`Mettre à jour les start lists`:T`Montrer les start lists aux joueurs`;$('x-dep-non').hidden=!F?.dep;
 $('x-dep-etat').textContent=!F?.dep?T`Start lists : cachées aux joueurs. Tu en as un aperçu en touchant une course du calendrier.`:change?T`Start lists : visibles des joueurs, mais des inscriptions ou des effectifs ont changé depuis.`:T`Start lists : visibles des joueurs dans le calendrier.`;
 if(document.activeElement!==$('x-max'))$('x-max').value=F?.max??PLAFOND;
 ecrire('x-equipes',parNom(E).map(t=>{const s=suivi(S,TOUT?.[t]||{},effectif(t));return`<li data-e="${esc(t)}"><div><button data-k="${esc(t)}">${avecEquipe(E,t)}</button><span class="${s.pb.length?'err':''}">${s.pb.length?T`${s.pb.length} problème${pl(s.pb.length)}`+' · ':''}${T`${s.ok} / ${s.n} courses`}</span></div><button class="main" data-k="m${esc(t)}" aria-label="${T`Compléter`}${DP}${esc(libelle(E,t))}">${T`Compléter`}</button></li>`}).join(''));
 const champ=(c,q,v,h)=>`<td><input data-c="${esc(c.id)}" data-q="${q}" data-k="${esc(c.id)}-${q}" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="${h}, ${esc(c.n)}" value="${v}"></td>`,TOUTES=[...S.C.values()];
 ecrire('x-courses',TOUTES.map(c=>`<tr><td>${esc(c.n)}</td>${champ(c,'p',c.p,T`Coût`)}${champ(c,'n',c.q,T`Coureurs`)}${champ(c,'x',c.max,T`Plafond`)}<td class="chev">${c.h.map(o=>`<button data-a="${esc(c.id)}" data-b="${esc(o)}" title="${T`Retirer ce chevauchement`}">${esc(S.C.get(o).n)} ×</button>`).join('')}<select data-a="${esc(c.id)}" data-k="${esc(c.id)}-h" aria-label="${T`Ajouter un chevauchement`}, ${esc(c.n)}"><option value="">${T`Ajouter…`}</option>${TOUTES.filter(o=>o!==c&&!c.h.includes(o.id)).map(o=>`<option value="${esc(o.id)}">${esc(o.n)}</option>`).join('')}</select></td></tr>`).join(''));
}
$('x-equipes').addEventListener('click',e=>{const t=e.target.closest('[data-e]')?.dataset.e;if(t){choisie=t;ouverte='';dessiner();$('x-corps').scrollIntoView({behavior:'smooth'})}});
$('x-courses').addEventListener('change',async e=>{
 const {c,q,a}=e.target.dataset,v=e.target.value;if(a)return v&&changer(f=>chevaucher(f,a,v,true),T`Chevauchement ajouté.`);
 // Refusé : la case reprend sa valeur.
 if(!await changer(f=>reglerCourse(f,c,q,v),T`Réglage de ${S.C.get(c).n} enregistré.`)){vu['x-courses']='';dessiner()}
});
$('x-courses').addEventListener('click',e=>{const {a,b}=e.target.dataset;if(b)changer(f=>chevaucher(f,a,b,false),T`Chevauchement retiré.`)});

// Noms des courses de la saison, pour le rappel avant l'export. Calendrier encore vide : celles de la liste du propriétaire.
export const nomsCourses=()=>Object.fromEntries([...(S.C.size?S:saison(reprendre(VIDE),null)).C].map(([i,c])=>[i,c.n]));
// Pour l'export vers le jeu : null tant que le fichier n'a jamais été ouvert. equipes = {équipe: coureurs}.
export function pourExport(equipes){
 if(F===undefined||F&&F.at&&(!TOUT||!S.C.size))throw new Refus(T`Les inscriptions du fichier fatigue ne sont pas encore chargées. Réessaie dans un instant.`);
 if(!F||!F.at)return null;
 const finies=t=>{const s=suivi(S,TOUT[t]||{},equipes[t]);return s.ok===s.n&&!s.pb.length};
 return{L:listes(S,equipes,TOUT),noms:Object.fromEntries([...S.C].map(([i,c])=>[i,c.n])),retard:Object.keys(equipes).filter(t=>!finies(t)).map(t=>E.t[t]?.n||t)};
}
