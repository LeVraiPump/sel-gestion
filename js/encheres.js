// Onglet Enchères : listes, mises et choix du contrat. Tout le monde peut regarder, un manager titulaire peut miser.
import {COUREURS} from './donnees.js';
import {$,NOTES,PROFILS,MINIMUMS as MINS,champsMinimums,titreTri,esc,plain,eur,nombre as f0,montant,nom,parId,cles,teinte,pastille,grille,say,cache} from './commun.js';
import {T,LOC,pl} from './langue.js';
import {maillot,avecMaillot} from './maillots.js';
import {boutonFiche} from './fiche-coureur.js';
import {lots} from './lots.js';
import {epingle,comparateur} from './epingles.js';
import {suivis,marque,majMarque,auChangement} from './suivis.js';
import {Refus,libelle,EFFECTIF_MAX,S_MAX,depuisPublic,decouper,equipe,fin} from './regles.js';
import {PAS,SAISON,finMax,salaire,phase,finEnchere,finChoix,total,miseMin,miseMax,situation,disponible,verifierMise,verifierDuree} from './regles-encheres.js';
import {manquants,prixAttribution} from './regles-complements.js';
import {terminees} from './regles-historique.js';
import * as base from './base.js';
const IDS=[...cles.keys()],KEY='encheres-v1';
let recues=false,direct=false,choisie=false,E=null,X=null,moi=null,admin=null,vue='cours',sorts={},r0=null,sure=false,lignes=new Map,ordre='',tete='',avant=null;
const now=base.horloge,t=()=>moi?.titulaire&&E?.t[moi.t]?moi.t:'';

// Une colonne : [clé, titre, valeur de tri, affichage, largeur, titre complet, sens du premier tri].
const NOTE=[['AVG','AVG',i=>parId.get(i)[2],i=>note(i,2),46,T`Moyenne générale`],...NOTES.map(([k,n],j)=>[k,T(k),i=>parId.get(i)[j+4],i=>note(i,j+4),42,n]),['FT',T`Focus Tour`,i=>parId.get(i)[18],i=>`<td>${pastille(parId.get(i)[18])}</td>`,58],['FC',T`Focus classique`,i=>parId.get(i)[19],i=>`<td>${pastille(parId.get(i)[19])}</td>`,72]];
const note=(i,k)=>{const v=parId.get(i)[k];return`<td class="${teinte(v)}">${v}</td>`};
const NOM=['nom',T`Coureur`,nom,null,0,'',1],PRIX=['prix',T`Salaire`,salaire,i=>`<td>${f0(salaire(i))}</td>`,72,T`Salaire annuel, et mise minimum`,1];
const etatDe=l=>{const p=phase(l,now());return p==='cours'?l.t===t()?'tete':t()&&l.p?.[t()]?'passe':'':'gagne'};
const ENCOURS=[NOM,['mise',T`Mise`,i=>X.l[i].m,i=>`<td class="mise">${f0(X.l[i].m)}</td>`,72,T`Mise la plus haute`,-1],['temps',T`Temps`,i=>X.l[i].at,i=>`<td><time data-f="${finEnchere(X.l[i])}"></time></td>`,68,T`Temps restant`,1],['tete',T`En tête`,i=>equipe(E,X.l[i].t),i=>`<td class="qui ${etatDe(X.l[i])}">${l(X.l[i])}</td>`,158,T`Manager en tête`,1],...NOTE,PRIX];
// « Mes enchères » : en tête (0), dépassé par un autre (1), remporté (2).
const MIENNES=[NOM,['mise',T`Mise`,i=>mienne(i).m,i=>`<td class="mise">${f0(mienne(i).m)}</td>`,72,T`Mise la plus haute, ou mise gagnante`,-1],['temps',T`Temps`,i=>mienne(i).at,i=>groupe(i)<2?`<td><time data-f="${finEnchere(X.l[i])}"></time></td>`:`<td>${gagne(i).s?`<span class="end s${gagne(i).s}">${fin(gagne(i).s)}</span>`:T`en attente`}</td>`,76,T`Temps restant, ou fin de contrat`,1],['tete',T`En tête`,i=>equipe(E,mienne(i).t),i=>`<td class="qui ${groupe(i)<2?etatDe(X.l[i]):''}">${l(mienne(i))}</td>`,158,T`Manager en tête`,1],...NOTE,PRIX];
const groupe=i=>{const x=X.l[i];return!x||phase(x,now())!=='cours'?2:x.t===t()?0:1},mienne=i=>groupe(i)<2?X.l[i]:gagne(i);
const perdues=()=>t()?Object.keys(X?.l||{}).filter(i=>etatDe(X.l[i])==='passe'):[];
// Enchères perdues que la personne ne veut plus voir, gardées dans le navigateur : {coureur: sa dernière mise, et la série d'enchères}.
// Si elle mise de nouveau sur le coureur puis perd encore la tête, il revient dans la liste.
const KEYM='encheres-masquees';let masquees={};try{masquees=JSON.parse(localStorage.getItem(KEYM))||{}}catch{}
const trace=i=>[X.at,t(),X.l[i].p[t()]].join(),masquee=i=>masquees[i]===trace(i);
function masquer(L,on){for(const i of L)if(on)masquees[i]=trace(i);else delete masquees[i];try{localStorage.setItem(KEYM,JSON.stringify(masquees))}catch{}draw()}
const l=x=>avecMaillot(x.t,x.t===t()?T`Toi`:equipe(E,x.t));
// Coureur suivi : enchère en cours, sinon équipe qui l'a (t) et prix payé (m), sinon disponible à son salaire.
const ouEnEst=i=>{const x=X?.l?.[i];if(x&&phase(x,now())==='cours')return{x,t:x.t,m:x.m,o:x.at};const g=x||X?.g?.[i]?gagne(i):null,c=E.r[i]?.[0]||g?.t;return c?{t:c,m:g?.t===c?g.p:0,o:9e15}:{m:salaire(i),o:8e15}};
const VUES={
 cours:{n:T`En cours`,C:ENCOURS,tri:[['temps',1]],ids:()=>Object.keys(X?.l||{}).filter(i=>phase(X.l[i],now())==='cours'),vide:T`Aucune enchère en cours. Ouvre « Disponibles » pour en lancer une.`},
 libres:{n:T`Disponibles`,C:[NOM,['prix',T`Prix`,salaire,i=>`<td class="mise">${f0(salaire(i))}</td>`,74,T`Mise minimum : le salaire annuel`,1],...NOTE,['s2',T`Salaire 2 saisons`,i=>2*salaire(i),i=>`<td>${f0(2*salaire(i))}</td>`,84],['vq',T`Vainqueur enchère`,i=>parId.get(i)[20]||'',i=>`<td>${esc(parId.get(i)[20]||'–')}</td>`,140,T`Dernière enchère connue sur PCM Multi`,1],['ve',T`Enchère`,i=>parId.get(i)[21]||0,i=>`<td>${parId.get(i)[21]?f0(parId.get(i)[21]):'–'}</td>`,72,T`Montant de cette enchère`]],tri:[['AVG',-1],['nom',1]],ids:()=>E?IDS.filter(i=>disponible(E,X,i)):[],vide:T`Aucun coureur disponible.`},
 miennes:{n:T`Mes enchères`,C:MIENNES,tri:[['temps',1]],ids:()=>t()?[...Object.keys(X?.l||{}).filter(i=>{const e=etatDe(X.l[i]);return e==='tete'||e==='passe'&&!masquee(i)||e==='gagne'&&X.l[i].t===t()}),...Object.keys(X?.g||{}).filter(i=>!X.l[i]&&X.g[i].t===t())]:[],vide:T`Tu n’as misé sur aucune enchère en cours.`},
 finies:{n:T`Remportées`,C:[NOM,['paye',T`Payé`,i=>gagne(i).p,i=>`<td class="mise">${f0(gagne(i).p)}</td>`,74,T`Coût total : mise + un salaire par saison`,-1],['mg',T`Mise`,i=>gagne(i).m,i=>`<td>${f0(gagne(i).m)}</td>`,72,T`Mise gagnante, sans le salaire`,-1],PRIX,['a',T`Équipe`,i=>equipe(E,gagne(i).t),i=>`<td class="qui">${l(gagne(i))}</td>`,158,'',1],['fin',T`Contrat`,i=>gagne(i).s||SAISON,i=>`<td>${gagne(i).s?`<span class="end s${gagne(i).s}">${fin(gagne(i).s)}</span>`:T`en attente`}</td>`,76,T`Fin de contrat`,1],...NOTE],tri:[['quand',-1]],ids:()=>[...Object.keys(X?.l||{}).filter(i=>phase(X.l[i],now())!=='cours'),...Object.keys(X?.g||{}).filter(i=>!X.l[i])],vide:T`Aucune enchère remportée pour l’instant.`},
 suivis:{n:T`Suivis`,C:[NOM,['mise',T`Mise`,i=>ouEnEst(i).m,i=>{const s=ouEnEst(i);return`<td class="${s.x?'mise':''}">${s.m?f0(s.m):'–'}</td>`},72,T`Mise la plus haute, mise minimum ou prix payé`,-1],['temps',T`Temps`,i=>ouEnEst(i).o,i=>{const s=ouEnEst(i);return`<td>${s.x?`<time data-f="${finEnchere(s.x)}"></time>`:s.t?T`terminé`:'–'}</td>`},68,T`Temps restant`,1],['tete',T`Situation`,i=>{const s=ouEnEst(i);return s.t?equipe(E,s.t):''},i=>{const s=ouEnEst(i);return`<td class="qui ${s.x?etatDe(s.x):''}">${s.t?l(s):T`Disponible`}</td>`},158,T`Manager en tête, ou équipe du coureur`,1],...NOTE,PRIX],tri:[['temps',1]],ids:()=>E?suivis():[],vide:T`Tu ne suis aucun coureur. Touche le marque-page à côté d’un nom pour le retrouver ici.`}
};
const gagne=i=>{const x=X.l[i];return x?{t:x.t,s:x.s||(phase(x,now())==='fini'?SAISON:0),m:x.m,p:total(i,x),at:finEnchere(x)}:X.g[i]};
// Manager lié à un coureur : en tête ou vainqueur, sinon dernier vainqueur connu sur PCM Multi pour un coureur disponible.
const managerDe=i=>{const s=vue==='suivis'&&ouEnEst(i).t;if(s)return equipe(E,s);const x=X?.l[i]||X?.g?.[i];return x?equipe(E,x.t):parId.get(i)[20]||''};
const MANAGER={cours:T`Manager en tête`,miennes:T`Manager en tête`,libres:T`Dernier vainqueur connu`,finies:T`Remporté par`,suivis:T`Manager`},ANCIENS=COUREURS.map(r=>r[20]).filter(Boolean);
function managers(){
 const w=$('e-mg'),L=(noms=>[...new Set([...noms,...ANCIENS.filter(n=>!noms.some(x=>decouper(x).includes(n)))])])(Object.values(E.t).map(t=>t.n)).sort((a,b)=>a.localeCompare(b,'fr')),h=`<option value="">${T`Tous`}</option>`+L.map(n=>`<option>${esc(n)}</option>`).join('');
 if(w.dataset.h!==h){const v=w.value;w.innerHTML=w.dataset.h=h;w.value=L.includes(v)?v:''}
 $('e-mgt').textContent=MANAGER[vue];
}
const tri=()=>sorts[vue]??=VUES[vue].tri;

const COLN=lots($('e-tn'),44),COLB=lots($('e-tb'),44),ranger=L=>{COLN.poser(L.map(x=>x.a));COLB.poser(L.map(x=>x.b))};
const rang=i=>i===r0?[lignes.get(i),LM]:[lignes.get(i)];
// « Mes enchères » : chaque groupe a sa ligne de titre, de la même hauteur qu'un coureur. Celle des enchères perdues reste tant qu'il y en a de masquées.
const TITRES=[[T`Tu es en tête`,T`Si personne ne surenchérit, ils sont à toi.`],[T`Tu n’es plus en tête`,T`Un autre manager a misé plus que toi.`],[T`Remportés`,T`Ils sont définitivement à toi.`]].map(([n,aide],g)=>{const a=document.createElement('tr'),b=document.createElement('tr');a.className=b.className='groupe g'+g;a.dataset.g=b.dataset.g='g'+g;a.innerHTML='<td></td>';b.innerHTML='<td></td>';return{a,b,n,aide}});
function parGroupe(ids,caches){
 return TITRES.flatMap((L,g)=>{
  const l=ids.filter(i=>groupe(i)===g),c=g===1?caches:0;if(!l.length&&!c)return[];
  const n=`${L.n} (${l.length})`,h=(c?`<button class="montrer">${T`Réafficher (${c})`}</button>`:'')+`<span class="large">${L.aide}</span>`;
  if(L.a.firstChild.textContent!==n)L.a.firstChild.textContent=n;if(L.h!==h)L.b.firstChild.innerHTML=L.h=h;return[L,...l.flatMap(rang)]});
}
// Changement demandé par la personne : liste refaite, et remontée au début si elle était plus bas.
function refaire(){r0=null;ordre='';draw();if($('e-g').getBoundingClientRect().top<0)$('e-g').scrollIntoView()}
// Rendu : une ligne n'est réécrite que si son contenu a changé, et n'est déplacée que si l'ordre a changé.
function draw(){
 // Tant que rien n'est en cours, l'onglet s'ouvre sur les coureurs disponibles.
 if(!choisie&&E&&recues){choisie=direct;vue=VUES.cours.ids().length?'cours':'libres'}
 const pret=!!E,V=VUES[vue],C=V.C;$('e-corps').hidden=!pret;if(!pret)return;
 // Le nombre d'enchères à regarder s'affiche sur l'onglet, même fermé.
 if(cache('v3',draw)){entete();aChoisir();return}
 const S=tri(),q=plain($('e-q').value).split(/\s+/).filter(Boolean),px=$('e-px').value,mg=$('e-mg').value,mins=MINS.filter(m=>$('e-m'+m[0]).value!=='').map(m=>[m[2],+$('e-m'+m[0]).value]),nf=mins.length+(px!==''?1:0)+(mg?1:0);
 managers();
 for(const e of $('e-mins').querySelectorAll('input,select'))e.classList.toggle('on',e.value!=='');$('e-dett').textContent=T`Filtres`+(nf?` (${nf})`:'');
 const val=(i,k)=>k==='quand'?gagne(i).at:C.find(c=>c[0]===k)[2](i);
 const passe=i=>parId.has(i)&&q.every(w=>cles.get(i).includes(w))&&(!mg||managerDe(i)===mg||decouper(mg).includes(managerDe(i)))&&(px===''||salaire(i)<=+px)&&mins.every(([k,v])=>parId.get(i)[k]>=v),filtre=nf||q.length,ids=V.ids().filter(passe)
  .sort((a,b)=>{if(vue==='miennes'){const g=groupe(a)-groupe(b);if(g)return g}for(const[k,d]of S){const x=val(a,k),y=val(b,k),z=typeof x==='string'?x.localeCompare(y,'fr'):x-y;if(z)return z*d}return parId.get(b)[2]-parId.get(a)[2]||nom(a).localeCompare(nom(b),'fr')});
 const h=C.map(([k,n,,,,l])=>titreTri(k,n,l,S[0][0]===k?S[0][1]:0)),H=vue+h.join('');
 if(tete!==H){tete=H;$('e-hn').innerHTML=h[0];$('e-hd').innerHTML=h.slice(1).join('');const w=C.slice(1).reduce((a,c)=>a+c[4],0),cols=C.slice(1).map(c=>`<col style="width:${c[4]}px">`).join('');$('e-ht').querySelector('colgroup').innerHTML=cols;$('e-ht').style.minWidth=w+'px';COLB.colonnes(cols,w);
  // Une ligne sur toute la largeur compte exactement les colonnes de la liste : une de trop prendrait de la place, et décalerait les titres.
  for(const L of[LM,...TITRES])L.b.firstChild.colSpan=C.length-1}
 for(const i of ids){
  const html=C.slice(1).map(c=>c[3](i)).join('');let L=lignes.get(i);
  if(!L){const a=document.createElement('tr'),b=document.createElement('tr'),n=esc(nom(i));a.dataset.r=b.dataset.r=i;a.innerHTML=`<td>${epingle(i)}${marque(i)}<button title="${n}">${n}</button>${boutonFiche(i)}</td>`;b.setAttribute('aria-label',nom(i));lignes.set(i,L={a,b,h:''})}
  if(L.h!==html){L.b.innerHTML=html;L.h=html}
  // Enchère perdue : une croix prend la place de l'épingle. Elle est rangée à la fin, pour que le nom reste le premier bouton de la ligne.
  const p=vue==='miennes'&&groupe(i)===1;if(!!L.p!==p){L.p=p;const d=L.a.firstChild;d.querySelector('.ep').style.display=p?'none':'';if(p)d.insertAdjacentHTML('beforeend',`<i class="croix"><button class="cacher" data-i="${i}" title="${T`Masquer`}" aria-label="${T`Masquer ${esc(nom(i))}`}">×</button></i>`);else d.querySelector('.croix').remove()}
  majMarque(L.a,i);const x=X?.l[i],c=x&&vue!=='finies'&&phase(x,now())==='cours'?etatDe(x):'';if(L.c!==c){L.a.className=L.c=c}
 }
 // Le coureur ouvert a quitté la liste (enchère ouverte par un autre, par exemple) : sa ligne de mise se ferme.
 if(r0&&!ids.includes(r0))r0=null;if(!r0&&!D.hidden){D.hidden=true;GARAGE.append(D)}
 for(const[i,L]of lignes)if(L.a.classList.contains('choisi')!==(i===r0)){L.a.classList.toggle('choisi',i===r0);L.b.classList.toggle('choisi',i===r0)}
 const caches=vue==='miennes'?perdues().filter(masquee).length:0,rangs=vue==='miennes'?parGroupe(ids,caches):ids.flatMap(rang);
 const o=vue+r0+'|'+rangs.map(x=>x.a.dataset.r||x.a.dataset.g).join();if(ordre!==o){ordre=o;const f=document.activeElement?.closest?.('#e-tn tr')?.dataset.r;const champ=document.activeElement?.closest?.('#mise')&&document.activeElement;ranger(rangs);if(champ?.isConnected)champ.focus({preventScroll:true});if(f)$('e-tn').querySelector(`[data-r="${f}"] button:not(.ep,.mq)`)?.focus({preventScroll:true})}
 if(filtre)$('e-dett').textContent+=' · '+T`${ids.length} coureur${pl(ids.length)}`;
 if(r0){if(D.hidden){LM.a.firstChild.append(D);D.hidden=false}panneau()}
 $('e-vide').hidden=rangs.length>0;const ailleurs=!ids.length&&filtre?Object.keys(VUES).filter(v=>v!=='suivis').map(v=>[v,VUES[v].ids().filter(passe).length]).filter(x=>x[1]):[];
 const vide=!filtre?esc(V.vide):ailleurs.length?`${T`Rien dans « ${V.n} » pour cette recherche, mais il y a des coureurs ailleurs :`} ${ailleurs.map(([v,n])=>`<button data-v="${v}">${VUES[v].n} (${n})</button>`).join(' ')}`:T`Aucun coureur ne correspond à ta recherche.`;if($('e-vide').dataset.h!==vide)$('e-vide').innerHTML=$('e-vide').dataset.h=vide;$('e-g').hidden=!rangs.length;
 for(const b of $('e-vues').children){const v=b.dataset.v,n=VUES[v].ids().filter(passe).length;b.hidden=v==='miennes'&&!t();b.setAttribute('aria-pressed',v===vue);const s=`${VUES[v].n} <b>${n}</b>`;if(b.innerHTML!==s)b.innerHTML=s}
 comparaison.dessiner();entete();aChoisir();chronos();
}
// Date complète, à l'heure de l'appareil : « mercredi 30 décembre à 20:35 ».
export const quand=a=>new Date(a).toLocaleString(LOC,{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
let acces='';
function entete(){
 const lance=X&&(X.on||X.at),k=t(),S=k&&lance?situation(E,X,k):null;
 $('e-etat').textContent=X?.ouv?X.ferm?T`Ouverture des enchères le ${quand(X.ouv)}, fermeture le ${quand(X.ferm)}.`:T`Ouverture des enchères le ${quand(X.ouv)}.`:!lance?T`Les enchères ne sont pas encore lancées.`:X.on?X.ferm?T`Enchères ouvertes jusqu’au ${quand(X.ferm)}`:T`Enchères ouvertes`:T`Enchères clôturées : celles déjà ouvertes vont jusqu’au bout de leurs 24 heures.`;$('e-etat').className=X?.on?'on':'';
 $('e-moi').hidden=$('e-reserve').hidden=!S;if(S){const k=S.places<1?0:Math.max(0,E.g.min-S.c-S.n-1);$('e-reserve').textContent=!k?'':k>1?T`${eur(k*E.g.price)} restent réservés : ${eur(E.g.price)} pour chacune des ${k} autres places à remplir jusqu’à ${E.g.min} coureurs.`:T`${eur(E.g.price)} restent réservés pour la dernière place à remplir jusqu’à ${E.g.min} coureurs.`;$('e-tot').textContent=eur(S.b-S.s);const m=S.places<1?0:Math.max(0,Math.floor((S.max)/PAS)*PAS);$('e-max').textContent=eur(m);$('e-eng').textContent=eur(S.s);$('e-pl').textContent=`${S.c+S.n} / ${EFFECTIF_MAX}`}
 const co=$('e-co');co.classList.toggle('ok',!!k);
 $('e-cot').textContent=!moi?T`Se connecter`:k?equipe(E,k):admin?T`Mon compte`:T`Compte en attente`;
 // Connecté : le bloc se replie. En attente d'un admin : il s'ouvre pour l'expliquer.
 const e=!moi?'':k?'ok':admin?'admin':moi.n?'attente':'';if(e!==acces){acces=e;co.open=e==='attente'}
 $('e-attend').hidden=!moi||!!k;
}
// Coureurs gagnés dont le contrat reste à choisir : toujours en haut de l'onglet.
let choixVu='';
function aChoisir(){
 const k=t(),L=k&&X?Object.entries(X.l).filter(([,x])=>x.t===k&&!x.s&&phase(x,now())==='choix').sort((a,b)=>a[1].at-b[1].at):[];
 const h=L.map(([i,x])=>{let non='';try{verifierDuree(E,X,k,i,S_MAX,now())}catch(e){non=e.message}
  return`<div class="gagne" data-r="${i}">${maillot(k)}<h2>${T`${esc(nom(i))+boutonFiche(i)} est à toi !`}</h2><p>${T`Choisis la durée de son contrat pour l’ajouter à ton effectif. Sans réponse dans ${`<time data-f="${finChoix(x)}"></time>`}, il signe pour 1 saison.`}</p><div class="duo"><button data-s="${SAISON}"><b>${T`1 saison`}</b><span>${T`fin ${fin(SAISON)} · déjà payée`}</span></button><button data-s="${S_MAX}" ${non?'disabled':''}><b>${T`2 saisons`}</b><span>${T`fin ${fin(S_MAX)} · + ${eur(salaire(i))}`}</span></button></div>${non?`<small>${esc(non)}</small>`:''}</div>`}).join('');
 if(choixVu!==h){$('e-choix').innerHTML=choixVu=h}
 const n=L.length+(k&&X?Object.values(X.l).filter(x=>etatDe(x)==='passe').length-perdues().filter(masquee).length:0),b=$('n3').querySelector('i');b.hidden=!n;b.textContent=n;b.title=T`${n} enchère${pl(n)} à regarder`;
}
$('e-choix').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const D=b.closest('.gagne'),i=D.dataset.r,s=+b.dataset.s;
 if(s===S_MAX&&!b.classList.contains('sure')){b.classList.add('sure');b.querySelector('span').textContent=T`Confirmer : payer ${eur(salaire(i))} ?`;return}
 for(const x of D.querySelectorAll('button'))x.disabled=true;
 try{await base.choisirDuree(E,X,t(),i,s);say(T`${nom(i)} signe jusqu’en ${fin(s)}.`)}catch(x){say(erreur(x),1);choixVu='';aChoisir()}
});
const erreur=e=>e instanceof Refus?e.message:e?.code==='permission-denied'?T`Refusé par le serveur : la situation vient de changer. Vérifie la mise et réessaie.`:T`Envoi impossible pour le moment. Vérifie ta connexion, puis réessaie.`;

// Ligne de mise, ouverte sous le coureur touché : une ligne vide de même hauteur dans chaque tableau, et le panneau posé par-dessus.
const D=$('mise'),LM=(()=>{const a=document.createElement('tr'),b=document.createElement('tr');a.className=b.className='sous';a.innerHTML='<td></td>';b.innerHTML='<td></td>';return{a,b}})(),GARAGE=D.parentNode;D.hidden=true;
new ResizeObserver(()=>$('e-g').style.setProperty('--hm',D.offsetHeight+'px')).observe(D);
new ResizeObserver(()=>$('e-g').style.setProperty('--lg',$('e-g').clientWidth+'px')).observe($('e-g'));
function basculer(i){if(r0===i)return fermer();r0=i;corr='';sure=false;$('f-err').textContent='';$('f-m').value='';D.dataset.neuf='1';D.setAttribute('aria-label',T`Miser sur ${nom(i)}`);draw();if(matchMedia('(pointer:fine)').matches&&!$('f-form').hidden)$('f-m').select();D.scrollIntoView({block:'nearest'})}
export function fermer(){r0=null;draw()}
const saisie=()=>+montant($('f-m').value);
function panneau(){
 const i=r0,x=X?.l[i],ph=x?phase(x,now()):'',k=t(),lance=X&&(X.on||x);
 const pris=E.r[i],g=ph&&ph!=='cours';
 const attr=attribution(i);
 const mien=x?.t===k&&!!k,peut=k&&lance&&!pris&&!g&&!mien;
 $('f-form').hidden=!peut;
 $('f-info').textContent=attr?'':pris?T`Ce coureur est déjà sous contrat.`:g?T`Enchère terminée.`:mien?T`Tu es en tête. Si personne ne surenchérit, il est à toi.`:!lance&&X?.ouv?T`Les enchères ouvrent le ${quand(X.ouv)}.`:!lance?T`Les enchères ne sont pas ouvertes : tu pourras miser dès qu’un admin les aura lancées.`:!base.pret||!moi?T`Connecte-toi pour miser.`:!k?T`Un admin doit d’abord te nommer manager titulaire.`:'';
 if(peut){
  const min=miseMin(X,i);if(D.dataset.neuf){$('f-m').value=f0(min);D.dataset.neuf=''}
  const m=saisie();let err='';try{verifierMise(E,X,k,i,m,now())}catch(z){err=z.message}
  $('f-non').textContent=err;$('f-min').hidden=m>=min;$('f-min').textContent=T`Mettre ${eur(min)}`;
  $('f-moins').disabled=m-PAS<min;$('f-ok').disabled=!!err||D.classList.contains('envoi');
  $('f-ok').textContent=D.classList.contains('envoi')?T`Envoi…`:sure?T`Confirmer ${eur(m)} ?`:x?T`Surenchérir`:T`Ouvrir l’enchère`;$('f-ok').classList.toggle('sure',sure);
  $('f-aide').textContent=T`Coût total pour 1 saison : ${eur(m+salaire(i))} (mise + ${eur(salaire(i))} de salaire). Ta mise maximum sur ce coureur : ${eur(Math.max(0,miseMax(E,X,k,i)))}.`;
 }
 for(const k of['f-non','f-aide'])$(k).hidden=!peut;if(!peut)$('f-min').hidden=true;
 const a=admin&&(x||X?.g?.[i])?gagne(i):null;$('f-admin').hidden=!a;if(!a)return;$('f-retirer').hidden=ph!=='cours'||Object.keys(x.p||{}).length<2;
 // La saisie de l'admin n'est effacée que si l'enchère a changé.
 const cle=[i,a.t,a.m,a.s,ph].join();if(cle===corr)return;corr=cle;vu={t:a.t,m:a.m};$('c-m').value=f0(a.m);$('c-sl').hidden=ph==='cours';
 $('c-s').innerHTML=(ph==='choix'?`<option value="0">${T`Au choix du manager`}</option>`:'')+[[SAISON,T`1 saison`],[S_MAX,T`2 saisons`]].filter(([s])=>s<=finMax(i)).map(([s,n])=>`<option value="${s}">${n+T`, fin ${fin(s)}`}</option>`).join('');$('c-s').value=a.s||(ph==='choix'?0:SAISON);

}
// Enchères terminées : un admin peut donner un coureur libre à une équipe sous le minimum. L'équipe choisie reste proposée pour le coureur suivant.
let cible='';
function attribution(i){
 const L=admin&&E&&terminees(X,now())&&disponible(E,X,i)?manquants(E,X):[];$('f-attr').hidden=!L.length;if(!L.length)return false;
 const s=$('f-at'),h=L.map(x=>`<option value="${esc(x.t)}">${esc(libelle(E,x.t))} · ${x.c} / ${E.g.min}</option>`).join('');if(s.dataset.h!==h)s.innerHTML=s.dataset.h=h;
 const x=L.find(x=>x.t===cible)||L[0],b=x.b-prixAttribution(i);s.value=cible=x.t;
 $('f-at-ok').textContent=T`Attribuer pour ${eur(prixAttribution(i))}`;
 $('f-at-non').textContent=b<0?T`Budget dépassé : ${eur(b)}. Cette dette sera doublée à la fin, soit ${eur(2*b)}.`:'';return true;
}
$('f-at').addEventListener('change',()=>{cible=$('f-at').value;panneau()});
// Équipe et coureur choisis, avec le budget qui resterait.
export const donner=()=>({t:cible,i:r0,b:manquants(E,X).find(x=>x.t===cible)?.b-prixAttribution(r0)});
// Depuis le panneau admin : coureurs disponibles, du moins cher au plus cher.
export function completer(t){cible=t;vue='libres';choisie=true;r0=null;$('e-q').value='';sorts.libres=[['prix',1],['AVG',-1]];refaire();$('e-g').scrollIntoView()}
// Ce que l'admin a saisi, et l'enchère qu'il avait sous les yeux.
let corr='',vu=null;
export const correction=()=>({i:r0,m:+montant($('c-m').value),s:$('c-sl').hidden?0:+$('c-s').value,vu});
const change=v=>{$('f-m').value=v?f0(v):'';sure=false;$('f-err').textContent='';panneau()};
$('f-m').addEventListener('input',()=>{sure=false;$('f-err').textContent='';panneau()});
$('f-m').addEventListener('blur',()=>{if(saisie())$('f-m').value=f0(saisie())});
for(const[b,d]of[['f-moins',-PAS],['f-plus',PAS]])$(b).addEventListener('click',()=>change(Math.max(miseMin(X,r0),(d>0?Math.floor:Math.ceil)(saisie()/PAS)*PAS+d)));
$('f-min').addEventListener('click',()=>change(miseMin(X,r0)));
$('f-form').addEventListener('submit',async e=>{
 e.preventDefault();const i=r0,m=saisie(),min=miseMin(X,i),X0=X;if($('f-ok').disabled)return;
 // Un zéro de trop coûte cher : une mise très au-dessus du minimum se confirme.
 if(!sure&&m>=2*min&&m-min>=10000){sure=true;return panneau()}
 D.classList.add('envoi');panneau();
 try{await base.miser(E,X,t(),i,m);const deja=!!X0?.l[i];say(deja?T`C’est fait : tu es en tête sur ${nom(i)} à ${eur(m)}.`:T`Enchère ouverte : tu es en tête sur ${nom(i)} à ${eur(m)}.`);if(r0===i)fermer()}
 catch(x){draw();if(r0===i)$('f-err').textContent=erreur(x);else say(erreur(x),1)}
 finally{D.classList.remove('envoi');sure=false;if(r0)panneau()}
});

// Chronos : heures et minutes, puis minutes et secondes dans la dernière heure.
const duree=d=>{const s=Math.max(0,Math.ceil(d/1000)),h=Math.floor(s/3600),m=Math.floor(s/60)%60,z=x=>String(x).padStart(2,'0');return h?T`${h} h ${z(m)}`:`${m}:${z(s%60)}`};
export function chronos(){if($('v3').hidden)return;const n=now();for(const e of document.querySelectorAll('#v3 time')){const d=e.dataset.f-n,s=d>0?duree(d):T`terminé`;if(e.textContent!==s)e.textContent=s;const u=d<36e5;if(e.classList.contains('vite')!==u)e.classList.toggle('vite',u)}}
setInterval(chronos,1000);

// Prévient le manager qui vient de perdre la tête.
function prevenir(Y){
 const k=t();if(!k||!avant)return;const L=Object.entries(avant).filter(([i,x])=>x.t===k&&Y?.l[i]&&Y.l[i].t!==k);
 if(L.length)say(L.length>1?T`Tu n’es plus en tête sur ${L.length} coureurs.`:T`${equipe(E,Y.l[L[0][0]].t)} passe devant toi sur ${nom(L[0][0])} : ${eur(Y.l[L[0][0]].m)}.`);
}
export function donnees(P,Y,ok,d){recues=ok;direct=d;E=P?depuisPublic(P):null;if(E)prevenir(Y);X=Y;avant=Y?.l;draw()}
export function compte(c){moi=c;draw()}
export function droits(f){admin=f;draw()}
export const actuel=()=>r0;
$('e-vues').innerHTML=Object.keys(VUES).map(v=>`<button data-v="${v}"></button>`).join('');
$('e-profil').insertAdjacentHTML('beforeend',Object.keys(PROFILS).map(p=>`<option value="${p}">${T(p)}</option>`).join(''));
for(const z of['e-vues','e-vide'])$(z).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const garder=z==='e-vide';vue=b.dataset.v;choisie=true;r0=null;if(!garder)$('e-q').value='';$('e-bs').scrollLeft=0;refaire()});
$('e-mins').innerHTML=`<label><span id="e-mgt">Manager</span><select id="e-mg"><option value="">${T`Tous`}</option></select></label><label>${T`Salaire maximum`}<input id="e-px" type="number" inputmode="numeric" min="0" step="500"></label>`+champsMinimums('e-m');
// Choisir un profil remplit les notes minimales. Le menu ne garde son nom que tant que les notes sont les siennes.
const champ=k=>$('e-m'+k),profilDesNotes=()=>Object.keys(PROFILS).find(n=>MINS.every(([k])=>champ(k).value===String(PROFILS[n][k]??'')))||'';
$('e-profil').addEventListener('input',e=>{const p=PROFILS[e.target.value]||{};for(const [k] of MINS)champ(k).value=p[k]??'';refaire()});
$('e-mins').addEventListener('input',()=>{$('e-profil').value=profilDesNotes();refaire()});
$('e-raz').addEventListener('click',()=>{for(const e of $('v3').querySelectorAll('.mins input,.mins select,#e-q,#e-profil'))e.value='';refaire()});
$('e-q').addEventListener('input',refaire);
$('e-hs').addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.c;if(!k)return;const S=tri(),d=S[0][0]===k?-S[0][1]:VUES[vue].C.find(c=>c[0]===k)[6]||-1;sorts[vue]=[[k,d],...S.filter(s=>s[0]!==k)].slice(0,4);try{localStorage.setItem(KEY,JSON.stringify(sorts))}catch{}refaire();$('e-hs').querySelector(`[data-c="${k}"]`).focus({preventScroll:true})});
for(const b of['e-tn','e-tb'])$(b).addEventListener('click',e=>{
 const c=e.target.closest('.cacher,.montrer');if(c)return c.dataset.i?masquer([c.dataset.i],true):masquer(perdues(),false);
 const i=e.target.closest('tr')?.dataset.r;if(i&&(admin||vue!=='finies'&&(vue!=='miennes'||groupe(i)<2)))basculer(i)});
try{const s=JSON.parse(localStorage.getItem(KEY));for(const v in VUES)if(Array.isArray(s?.[v])&&s[v].length&&s[v].every(([k,d])=>(k==='quand'&&v==='finies'||VUES[v].C.some(c=>c[0]===k))&&(d===1||d===-1)))sorts[v]=s[v]}catch{}
grille($('e-bs'),$('e-ht'),$('e-hd'));
// Comparaison : colonnes de la liste affichée. Celles d'une enchère restent vides pour un coureur qui n'est pas dans cette liste.
const PROPRES=['mise','temps','tete','paye','mg','a','fin'];
const comparaison=comparateur({avant:$('e-g'),grille,plus:marque,ligne:i=>lignes.get(i)?.a,suite:chronos,colonnes:()=>{const V=VUES[vue==='miennes'?'cours':vue],dedans=new Set(E?V.ids():[]),a=(k,i)=>vue==='suivis'||!PROPRES.includes(k)||dedans.has(i);return V.C.map(([k,n,v,h,l,t,d])=>({k,n,t,l,d,v:i=>a(k,i)?v(i)||null:null,h:h&&(i=>a(k,i)?h(i):'<td>–</td>')}))}});
auChangement(draw);
