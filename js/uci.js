// Onglet Classement UCI : équipes avec leurs primes, coureurs avec leurs victoires, champions provisoires. Tout est recalculé à partir des résultats.
import {$,esc,plain,nombre,eur,nom,cache} from './commun.js';
import {T,LOC,pl,ieme} from './langue.js';
import {avecEquipe,nomsEquipe,maillot} from './maillots.js';
import {libelle} from './regles.js';
import {drapeau,drapeauDe,nomPays} from './drapeaux.js';
import {boutonFiche} from './fiche-coureur.js';
import {calculer,classerCoureurs,classerEquipes,champions,paysDe,BAREME,TITRES,classique,classerCycle,CYCLE,TERMINEES,SAISON_UCI,coefficient} from './regles-uci.js';
import {detailPrime,categorie} from './resultats.js';
let E=null,U=null,K=null,choix='',pret=false,ouvert='',tri='pts',vu={};
export function etat(e){E=e;dessiner()}
export function donnees(u){pret=true;U=u;K=u&&calculer(u);dessiner()}
const ecrire=(id,h)=>{if(vu[id]===h)return;vu[id]=h;const f=document.activeElement?.dataset?.k;$(id).innerHTML=h;if(f)$(id).querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus({preventScroll:true})};
const eq=t=>E.t[t]?avecEquipe(E,t):'–',fois=k=>'× '+k.toLocaleString(LOC,{minimumFractionDigits:1}),COL=[['pts',T`Points`],['v',T`Victoires`],['vh',T`Victoires hors classements généraux`]];
function dessiner(){
 if(!E||!pret||cache('v5',dessiner))return;const vide=!Object.keys(U?.c||{}).length,vue=choix||(vide?'cycle':'equipes');
 const seule=v=>v==='cycle'||v==='baremes';$('u-etat').hidden=!vide||seule(vue);$('u-etat').textContent=U?T`Aucune course jouée pour l’instant : le classement commencera avec le premier résultat.`:T`Les résultats seront bientôt en ligne.`;$('u-corps').hidden=false;
 for(const b of $('u-vues').children){const on=b.dataset.v===vue;b.setAttribute('aria-pressed',on);$('u-'+b.dataset.v).hidden=!on||(vide&&!seule(b.dataset.v))}
 if(!vide||seule(vue))({cycle,baremes,equipes,coureurs,champions:titres})[vue]();
}
function equipes(){
 ecrire('u-eq',classerEquipes(E,K.Q).map(x=>`<tr class="${x.rang<4&&x.pts?'p'+x.rang:''}"><td>${x.rang}</td><td><button data-o="${esc(x.t)}" data-k="${esc(x.t)}" aria-expanded="${ouvert===x.t}">${avecEquipe(E,x.t)}</button></td><td class="r"><b>${nombre(x.pts)}</b></td><td class="r pc">${x.v}</td><td class="r">${eur(x.prime)}</td><td class="r">${fois(x.k)}</td><td class="r"><b>${eur(x.gain)}</b></td></tr>`+(ouvert===x.t?`<tr class="det"><td colspan="7">${(x.p.length?`<h4>${T`Primes`}</h4>`+[...x.p].reverse().map(p=>`<div><span><b>${esc(U.c[p.c].n)}</b> · ${detailPrime(p,U.c[p.c].k)}</span><span>${eur(p.m)}</span></div>`).join(''):'')+(x.pts?`<h4>${T`Points`}</h4>`+Object.entries(x.c).sort((a,b)=>b[1]-a[1]).map(([i,n])=>`<div><span>${i?drapeauDe(i)+esc(nom(i))+boutonFiche(i):T`Chronos par équipes`}</span><span>${T`${nombre(n)} pts`}</span></div>`).join(''):'')||T`Aucun point pour l’instant.`}</td></tr>`:'')).join(''));
}
// Barèmes de la saison, tirés de BAREME : ce qui est affiché est toujours ce qui est compté.
function baremes(){
 const tours=['TDF','GT','TA','TB'],jours=['MAJ','CA','CB'],suite=(a,b)=>a===b?ieme(a):b===a+1?T`${ieme(a)} et ${ieme(b)}`:T`${ieme(a)} à ${ieme(b)}`;
 // groupes = [titre, [[ligne, valeur selon la catégorie]]].
 const table=(titre,K,groupes,f)=>`<table class="clt bareme"><caption>${titre}</caption><thead><tr><th>${T`Place`}</th>${K.map(k=>`<th class="r">${categorie(k)}</th>`).join('')}</tr></thead>${groupes.map(([g,L])=>`<tbody>${g?`<tr class="grp"><th colspan="${K.length+1}">${g}</th></tr>`:''}${L.map(([n,v])=>`<tr><td>${n}</td>${K.map(k=>`<td class="r">${f(v(BAREME[k]))}</td>`).join('')}</tr>`).join('')}</tbody>`).join('')}</table>`;
 const rangs=(n,v)=>Array.from({length:n},(_,r)=>[ieme(r+1),b=>v(b)[r]]),B=BAREME.TDF,n=Object.keys(E.t).length;
 ecrire('u-tables',`<h3>${T`Courses à étapes`}</h3><div class="paire">${table(T`Points UCI`,tours,[[T`Général`,rangs(B.g.length,b=>b.g)],[T`Étape`,rangs(B.e.length,b=>b.e)],[T`Points et montagne`,rangs(B.a.length,b=>b.a)]],nombre)}<div>${table(T`Primes`,tours,[[T`Général`,[[1,1],[2,2],[3,3],[4,5],[6,10]].map(([a,z],r)=>[suite(a,z),b=>b.P.g[r]])],[T`Points ou montagne`,[[1,1],[2,3]].map(([a,z],r)=>[suite(a,z),b=>b.P.a[r]])],[T`Étapes gagnées`,B.P.e.map((_,r)=>[r===2?T`3 ou plus`:r+1,b=>b.P.e[r]])],[T`Bonus`,[[T`Par étape`,b=>b.P.b]]]],eur)}<p class="note">${T`Une équipe touche une seule prime par course : la plus grosse. Un bonus s’ajoute pour chaque étape gagnée, 3 bonus au plus. Si la prime est celle des étapes, le bonus compte à partir de la 4e victoire : avec 5 étapes gagnées, c’est la prime « 3 ou plus » et 2 bonus.`}</p></div></div>
<h3>${T`Classiques`}</h3><div class="paire">${table(T`Points UCI`,jours,[['',rangs(BAREME.MAJ.c.length,b=>b.c)]],nombre)}<div>${table(T`Primes`,jours,[['',rangs(BAREME.MAJ.P.length,b=>b.P)]],eur)}<p class="note">${T`Chaque coureur classé rapporte sa prime à son équipe.`}</p></div></div>
<h3>${T`Multiplicateur de fin de saison`}</h3><p class="note">${T`En fin de saison, les primes de chaque équipe sont multipliées selon son rang UCI : ${fois(coefficient(1))} pour la première, puis + 0,1 par place, jusqu’à ${fois(coefficient(n))} pour la dernière.`}</p>`);
}
// Une saison pas encore jouée n'a pas de colonne.
function cycle(){
 const S=CYCLE.filter(s=>TERMINEES[s]||s===SAISON_UCI&&Object.keys(U?.c||{}).length),L=classerCycle(E,K?.Q||{});
 ecrire('u-hy',`<th>${T`Rang`}</th><th>${T`Équipe`}</th>`+S.map(s=>`<th class="r">S${s}</th>`).join('')+`<th class="r">${T`Total`}</th><th class="r pc">${T`Victoires`}</th>`);
 ecrire('u-cy',L.map(x=>{const o='y'+(x.t||x.n),bouton=x.t?avecEquipe(E,x.t):`<i class="maillot"></i>${esc(x.n)}`;
  return`<tr class="${x.t?x.rang<4&&x.pts?'p'+x.rang:'':'partie'}"><td>${x.rang||'–'}</td><td><button data-o="${esc(o)}" data-k="${esc(o)}" aria-expanded="${ouvert===o}">${bouton}</button></td>`+S.map(s=>`<td class="r">${x.s[s]?nombre(x.s[s].pts):'–'}</td>`).join('')+`<td class="r"><b>${nombre(x.pts)}</b></td><td class="r pc">${x.v}</td></tr>`+(ouvert===o?`<tr class="det"><td colspan="${S.length+4}">${x.t?'':`<p>${T`Équipe qui a quitté la ligue.`}</p>`}${S.filter(s=>x.s[s]).map(s=>saison(s,x.s[s])).join('')}</td></tr>`:'')}).join(''));
}
const saison=(s,x)=>`<h4>${T`Saison ${s}`}${TERMINEES[s]?' · '+esc(x.n):` · ${T`en cours`}`}</h4><div><span>${T`Rang`}</span><span>${ieme(x.rang)}</span></div><div><span>${T`Points`}</span><span>${nombre(x.pts)}</span></div><div><span>${T`Victoires`}</span><span>${x.v}</span></div><div><span>${T`Primes × mult.`}</span><span>${eur(x.prime)} ${fois(x.k)} = ${eur(x.gain)}</span></div>`;
function coureurs(){
 const L=classerCoureurs(K.C),opt=(id,l,tous)=>{const v=$(id).value;ecrire(id,`<option value="">${tous}</option>`+l.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join(''));$(id).value=l.some(x=>x[0]===v)?v:''},abc=(a,b)=>a[1].localeCompare(b[1],LOC);
 opt('u-t',Object.keys(E.t).map(t=>[t,libelle(E,t)]).sort(abc),T`Toutes`);opt('u-p',[...new Set(L.map(x=>paysDe(x.i)))].filter(Boolean).map(p=>[p,nomPays(p)]).sort(abc),T`Tous`);
 ecrire('u-hc',`<th>${T`Rang`}</th><th>${T`Coureur`}</th><th>${T`Équipe`}</th>`+COL.map(([k,n])=>`<th class="r ${k}" aria-sort="${tri===k?'descending':'none'}"><button data-s="${k}" data-k="s${k}">${n}${tri===k?' ↓':''}</button></th>`).join(''));
 const m=plain($('u-q').value).split(/\s+/).filter(Boolean),t=$('u-t').value,p=$('u-p').value,F=L.filter(x=>(!t||x.t===t)&&(!p||paysDe(x.i)===p)&&m.every(w=>plain(nom(x.i)).includes(w)));
 if(tri!=='pts')F.sort((a,b)=>b[tri]-a[tri]||b.pts-a.pts);
 ecrire('u-co',F.map(x=>`<tr class="${x.rang<4?'p'+x.rang:''}"><td>${x.rang}</td><td><button data-o="${esc(x.i)}" data-k="c${esc(x.i)}" aria-expanded="${ouvert===x.i}">${drapeauDe(x.i)}${esc(nom(x.i))}</button>${boutonFiche(x.i)}</td><td class="eq">${eq(x.t)}</td><td class="r"><b>${nombre(x.pts)}</b></td><td class="r">${x.v||'–'}</td><td class="r vh">${x.vh||'–'}</td></tr>`+(ouvert===x.i?`<tr class="det"><td colspan="6">${lignes(x)}</td></tr>`:'')).join(''));
 $('u-vide').hidden=F.length>0;
}
// Détail d'un coureur, course par course.
const lignes=x=>[...new Set(x.l.map(l=>l.c))].reverse().map(c=>{
 const R=U.c[c],L=x.l.filter(l=>l.c===c);
 return`<h4>${esc(R.n)} <span class="cat ${R.k}">${BAREME[R.k].n}</span></h4>`+L.map(l=>`<div class="${l.v?'vic':''}"><span>${ieme(l.r+1)}${classique(R.k)?'':` · ${l.q==='e'?T`Étape ${l.n}`:TITRES[l.q]}`}</span><span>${T`${nombre(l.pts)} pts`}</span></div>`).join('')}).join('');
function titres(){
 const {europe:e,pays}=champions(K.C),n=x=>T`${x.vh} victoire${pl(x.vh)}`,sous=x=>E.t[K.C[x.i].t]?nomsEquipe(E,K.C[x.i].t):'',egal=x=>x.ex.length?`<em>${T`À égalité parfaite avec ${x.ex.map(i=>esc(nom(i))+boutonFiche(i)).join(', ')}`}</em>`:x.points?`<em>${T`Devant aux points UCI`}</em>`:'';
 const fiche=x=>`${maillot(K.C[x.i].t)}<span><b>${esc(nom(x.i))}</b>${boutonFiche(x.i)}${sous(x)}${egal(x)}</span><strong>${n(x)}</strong>`;
 ecrire('u-europe',e?`<h3>${T`Champion d’Europe`}</h3><div class="champ">${drapeau(e.p)}${fiche(e)}</div>`:'');
 ecrire('u-pays',pays.map(x=>`<li><h3>${drapeau(x.p)}${esc(nomPays(x.p))}</h3><div class="champ">${fiche(x)}</div></li>`).join('')||`<li>${T`Aucune victoire pour l’instant.`}</li>`);
}
$('u-vues').addEventListener('click',e=>{const v=e.target.dataset.v;if(v){choix=v;ouvert='';dessiner()}});
for(const i of['u-eq','u-co','u-cy'])$(i).addEventListener('click',e=>{const b=e.target.closest('[data-o]')||e.target.closest('tr:not(.det)')?.querySelector('[data-o]');if(b){ouvert=ouvert===b.dataset.o?'':b.dataset.o;dessiner()}});
$('u-hc').addEventListener('click',e=>{const s=e.target.closest('[data-s]')?.dataset.s;if(s){tri=s;dessiner()}});
$('u-q').addEventListener('input',dessiner);for(const i of['u-t','u-p'])$(i).addEventListener('change',dessiner);
