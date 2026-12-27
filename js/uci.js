// Onglet Classement UCI : équipes avec leurs primes, coureurs avec leurs victoires, champions provisoires. Tout est recalculé à partir des résultats.
import {$,esc,plain,nombre,eur,nom} from './commun.js';
import {T,LOC,pl,ieme} from './langue.js';
import {avecMaillot,maillot} from './maillots.js';
import {drapeau,drapeauDe,nomPays} from './drapeaux.js';
import {calculer,classerCoureurs,classerEquipes,champions,paysDe,BAREME,TITRES,classique,classerCycle,CYCLE,TERMINEES,SAISON_UCI} from './regles-uci.js';
import {detailPrime} from './resultats.js';
let E=null,U=null,K=null,choix='',pret=false,ouvert='',tri='pts',vu={};
export function etat(e){E=e;dessiner()}
export function donnees(u){pret=true;U=u;K=u&&calculer(u);dessiner()}
const ecrire=(id,h)=>{if(vu[id]===h)return;vu[id]=h;const f=document.activeElement?.dataset?.k;$(id).innerHTML=h;if(f)$(id).querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus({preventScroll:true})};
const eq=t=>E.t[t]?avecMaillot(t,E.t[t].n):'–',fois=k=>'× '+k.toLocaleString(LOC,{minimumFractionDigits:1}),COL=[['pts',T`Points`],['v',T`Victoires`],['vh',T`Victoires hors classements généraux`]];
function dessiner(){
 if(!E||!pret)return;const vide=!Object.keys(U?.c||{}).length,vue=choix||(vide?'cycle':'equipes');
 $('u-etat').hidden=!vide||vue==='cycle';$('u-etat').textContent=U?T`Aucune course jouée pour l’instant : le classement commencera avec le premier résultat.`:T`Les résultats seront bientôt en ligne.`;$('u-corps').hidden=false;
 for(const b of $('u-vues').children){const on=b.dataset.v===vue;b.setAttribute('aria-pressed',on);$('u-'+b.dataset.v).hidden=!on||(vide&&b.dataset.v!=='cycle')}
 if(!vide||vue==='cycle')({cycle,equipes,coureurs,champions:titres})[vue]();
}
function equipes(){
 ecrire('u-eq',classerEquipes(E,K.Q).map(x=>`<tr class="${x.rang<4&&x.pts?'p'+x.rang:''}"><td>${x.rang}</td><td><button data-o="${esc(x.t)}" data-k="${esc(x.t)}" aria-expanded="${ouvert===x.t}">${avecMaillot(x.t,x.n)}</button></td><td class="r"><b>${nombre(x.pts)}</b></td><td class="r pc">${x.v}</td><td class="r">${eur(x.prime)}</td><td class="r">${fois(x.k)}</td><td class="r"><b>${eur(x.gain)}</b></td></tr>`+(ouvert===x.t?`<tr class="det"><td colspan="7">${(x.p.length?`<h4>${T`Primes`}</h4>`+[...x.p].reverse().map(p=>`<div><span><b>${esc(U.c[p.c].n)}</b> · ${detailPrime(p,U.c[p.c].k)}</span><span>${eur(p.m)}</span></div>`).join(''):'')+(x.pts?`<h4>${T`Points`}</h4>`+Object.entries(x.c).sort((a,b)=>b[1]-a[1]).map(([i,n])=>`<div><span>${i?drapeauDe(i)+esc(nom(i)):T`Chronos par équipes`}</span><span>${T`${nombre(n)} pts`}</span></div>`).join(''):'')||T`Aucun point pour l’instant.`}</td></tr>`:'')).join(''));
}
// Une saison pas encore jouée n'a pas de colonne.
function cycle(){
 const S=CYCLE.filter(s=>TERMINEES[s]||s===SAISON_UCI&&Object.keys(U?.c||{}).length),L=classerCycle(E,K?.Q||{});
 ecrire('u-hy',`<th>${T`Rang`}</th><th>${T`Équipe`}</th>`+S.map(s=>`<th class="r">S${s}</th>`).join('')+`<th class="r">${T`Total`}</th><th class="r pc">${T`Victoires`}</th>`);
 ecrire('u-cy',L.map(x=>{const o='y'+(x.t||x.n),bouton=x.t?avecMaillot(x.t,x.n):`<i class="maillot"></i>${esc(x.n)}`;
  return`<tr class="${x.t?x.rang<4&&x.pts?'p'+x.rang:'':'partie'}"><td>${x.rang||'–'}</td><td><button data-o="${esc(o)}" data-k="${esc(o)}" aria-expanded="${ouvert===o}">${bouton}</button></td>`+S.map(s=>`<td class="r">${x.s[s]?nombre(x.s[s].pts):'–'}</td>`).join('')+`<td class="r"><b>${nombre(x.pts)}</b></td><td class="r pc">${x.v}</td></tr>`+(ouvert===o?`<tr class="det"><td colspan="${S.length+4}">${x.t?'':`<p>${T`Équipe qui a quitté la ligue.`}</p>`}${S.filter(s=>x.s[s]).map(s=>saison(s,x.s[s])).join('')}</td></tr>`:'')}).join(''));
}
const saison=(s,x)=>`<h4>${T`Saison ${s}`}${TERMINEES[s]?' · '+esc(x.n):` · ${T`en cours`}`}</h4><div><span>${T`Rang`}</span><span>${ieme(x.rang)}</span></div><div><span>${T`Points`}</span><span>${nombre(x.pts)}</span></div><div><span>${T`Victoires`}</span><span>${x.v}</span></div><div><span>${T`Primes × mult.`}</span><span>${eur(x.prime)} ${fois(x.k)} = ${eur(x.gain)}</span></div>`;
function coureurs(){
 const L=classerCoureurs(K.C),opt=(id,l,tous)=>{const v=$(id).value;ecrire(id,`<option value="">${tous}</option>`+l.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join(''));$(id).value=l.some(x=>x[0]===v)?v:''},abc=(a,b)=>a[1].localeCompare(b[1],LOC);
 opt('u-t',Object.entries(E.t).map(([t,x])=>[t,x.n]).sort(abc),T`Toutes`);opt('u-p',[...new Set(L.map(x=>paysDe(x.i)))].filter(Boolean).map(p=>[p,nomPays(p)]).sort(abc),T`Tous`);
 ecrire('u-hc',`<th>${T`Rang`}</th><th>${T`Coureur`}</th><th>${T`Équipe`}</th>`+COL.map(([k,n])=>`<th class="r ${k}" aria-sort="${tri===k?'descending':'none'}"><button data-s="${k}" data-k="s${k}">${n}${tri===k?' ↓':''}</button></th>`).join(''));
 const m=plain($('u-q').value).split(/\s+/).filter(Boolean),t=$('u-t').value,p=$('u-p').value,F=L.filter(x=>(!t||x.t===t)&&(!p||paysDe(x.i)===p)&&m.every(w=>plain(nom(x.i)).includes(w)));
 if(tri!=='pts')F.sort((a,b)=>b[tri]-a[tri]||b.pts-a.pts);
 ecrire('u-co',F.map(x=>`<tr class="${x.rang<4?'p'+x.rang:''}"><td>${x.rang}</td><td><button data-o="${esc(x.i)}" data-k="c${esc(x.i)}" aria-expanded="${ouvert===x.i}">${drapeauDe(x.i)}${esc(nom(x.i))}</button></td><td class="eq">${eq(x.t)}</td><td class="r"><b>${nombre(x.pts)}</b></td><td class="r">${x.v||'–'}</td><td class="r vh">${x.vh||'–'}</td></tr>`+(ouvert===x.i?`<tr class="det"><td colspan="6">${lignes(x)}</td></tr>`:'')).join(''));
 $('u-vide').hidden=F.length>0;
}
// Détail d'un coureur, course par course.
const lignes=x=>[...new Set(x.l.map(l=>l.c))].reverse().map(c=>{
 const R=U.c[c],L=x.l.filter(l=>l.c===c);
 return`<h4>${esc(R.n)} <span class="cat ${R.k}">${BAREME[R.k].n}</span></h4>`+L.map(l=>`<div class="${l.v?'vic':''}"><span>${ieme(l.r+1)}${classique(R.k)?'':` · ${l.q==='e'?T`Étape ${l.n}`:TITRES[l.q]}`}</span><span>${T`${nombre(l.pts)} pts`}</span></div>`).join('')}).join('');
function titres(){
 const {europe:e,pays}=champions(K.C),n=x=>T`${x.vh} victoire${pl(x.vh)}`,sous=x=>`<small>${esc(E.t[K.C[x.i].t]?.n||'')}</small>`,egal=x=>x.ex.length?`<em>${T`À égalité parfaite avec ${x.ex.map(nom).map(esc).join(', ')}`}</em>`:x.points?`<em>${T`Devant aux points UCI`}</em>`:'';
 const fiche=x=>`${maillot(K.C[x.i].t)}<span><b>${esc(nom(x.i))}</b>${sous(x)}${egal(x)}</span><strong>${n(x)}</strong>`;
 ecrire('u-europe',e?`<h3>${T`Champion d’Europe`}</h3><div class="champ">${drapeau(e.p)}${fiche(e)}</div>`:'');
 ecrire('u-pays',pays.map(x=>`<li><h3>${drapeau(x.p)}${esc(nomPays(x.p))}</h3><div class="champ">${fiche(x)}</div></li>`).join('')||`<li>${T`Aucune victoire pour l’instant.`}</li>`);
}
$('u-vues').addEventListener('click',e=>{const v=e.target.dataset.v;if(v){choix=v;ouvert='';dessiner()}});
for(const i of['u-eq','u-co','u-cy'])$(i).addEventListener('click',e=>{const b=e.target.closest('[data-o]')||e.target.closest('tr:not(.det)')?.querySelector('[data-o]');if(b){ouvert=ouvert===b.dataset.o?'':b.dataset.o;dessiner()}});
$('u-hc').addEventListener('click',e=>{const s=e.target.closest('[data-s]')?.dataset.s;if(s){tri=s;dessiner()}});
$('u-q').addEventListener('input',dessiner);for(const i of['u-t','u-p'])$(i).addEventListener('change',dessiner);
