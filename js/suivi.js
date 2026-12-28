// Onglet Suivi : transferts, budgets, historique et liste des admins. Réservé aux admins.
import {COUREURS} from './donnees.js';
import {$,esc,plain,eur,montant,parId,cles,nom,say} from './commun.js';
import {T,LOC,DP} from './langue.js';
import {avecEquipe} from './maillots.js';
import {Refus,S_MAX,bilan,contrat,equipe,fin,transferer,annuler,annulable,recit,depart,libelle,parNom} from './regles.js';
import {avecGagnes,engages} from './regles-encheres.js';
import {deReglage,ajuster,ajouterEquipe,retenue,retirerEquipe,reglageAnnulable,annulerReglage,reciter} from './regles-equipes.js';
import {boutonFiche} from './fiche-coureur.js';
import * as pcm from './pcm.js';
import * as managers from './managers.js';
import * as base from './base.js';
const PAGE=30;
let R=null,X=null,E=null,LOG=[],moi={},stops=[],stopLog=null,tout=false,vue='tous',pick=null,open=new Set,sort=['need',-1],busy=false,sel=0,hits=[],sure=null,st;
const coupe=()=>say(T`La connexion aux données partagées est coupée. Recharge la page.`,1);
export function ouvrir(s){
 fermer();moi=s;$('chef').hidden=!s.chef;
 stops=[base.suivreEtat(e=>{R=e;voir();$('depart').hidden=!!e||!s.chef;$('attente').hidden=!!e||s.chef;$('bord').hidden=!e;draw()},coupe)];
 if(s.chef)stops.push(base.suivreAdmins(admins,coupe));
 journal();
}
// E = effectifs affichés, enchères gagnées comprises ; R = état enregistré.
const voir=()=>{E=R&&avecGagnes(R,X,base.horloge())},actifs=()=>engages(X,base.horloge());
export function encheres(x){X=x;voir();draw()}
export function fermer(){stops.forEach(f=>f());stopLog?.();stops=[];stopLog=null;R=E=null;LOG=[];pcm.etat(null);managers.etat(null);for(const i of['bord','depart','attente','chef'])$(i).hidden=true;for(const i of['tb','log','admins'])$(i).textContent='';for(const i of['bu','q-retrait'])if($(i).open)$(i).close()}
function journal(){stopLog?.();stopLog=base.suivreMouvements(tout?5000:PAGE+1,l=>{LOG=l;drawLog()},coupe,vue==='budgets'?'budget':'')}
async function save(fn,ok){
 if(busy)return false;busy=true;$('go').disabled=true;
 try{say(await fn()||ok);return true}
 catch(e){say(e instanceof Refus?e.message:e?.code==='permission-denied'?T`Enregistrement refusé : ton accès admin a peut-être été retiré.`:T`Enregistrement impossible pour le moment. Vérifie ta connexion, puis réessaie.`,1);return false}
 finally{busy=false;$('go').disabled=false;draw()}
}

const H=[['n',T`Joueur`],['c',T`Sous contrat`],['need',T`À recruter`],['max',T`Budget transferts max`],['cost',T`Coût minimum`],['b',T`Budget total`]];
const equipes=()=>Object.entries(E.t).sort((a,b)=>a[1].n.localeCompare(b[1].n,'fr'));
function draw(){
 if(!E)return;
 const f=document.activeElement?.dataset?.k,S=bilan(E,actifs()).sort((a,b)=>{const x=a[sort[0]],y=b[sort[0]];return(typeof x==='string'?x.localeCompare(y,'fr'):x-y)*sort[1]||a.n.localeCompare(b.n,'fr')}),sum=k=>S.reduce((a,s)=>a+s[k],0);
 $('s1').textContent=sum('c');$('s2').textContent=sum('need');$('s3').textContent=eur(sum('cost'));$('pp').textContent=eur(E.g.price);
 $('hd').innerHTML=H.map(([k,n],i)=>`<th class="${i>1?'r':''}" aria-sort="${sort[0]===k?(sort[1]>0?'ascending':'descending'):'none'}"><button data-s="${k}" data-k="h${k}">${n}${sort[0]===k?(sort[1]>0?' ↑':' ↓'):''}</button></th>`).join('');
 $('tb').innerHTML=S.map(s=>`<tr><td><button data-t="${esc(s.id)}" data-k="t${esc(s.id)}" aria-expanded="${open.has(s.id)}">${avecEquipe(E,s.id)}</button></td><td><div class="bar"><b>${s.c}</b>${s.en?`<small title="${T`en tête aux enchères`}">+${s.en}</small>`:''}<i style="--w:${Math.min(100,s.c/E.g.min*100)}%"></i></div></td><td class="r ${s.need?'need':''}">${s.need||T`Complet`}</td><td class="r ${s.max!==null&&s.max<0?'need':''}"><b>${s.max===null?'–':eur(s.max)}</b></td><td class="r">${eur(s.cost)}</td><td class="r ${s.b!==null&&s.b<0?'need':''}">${s.b===null?'–':eur(s.b)}<button class="bud" data-b="${esc(s.id)}" data-k="b${esc(s.id)}" title="${T`Modifier le budget`}" aria-label="${T`Modifier le budget de ${esc(libelle(E,s.id))}`}">±</button></td></tr>`+(open.has(s.id)?`<tr><td colspan="6"><div class="ros">${s.l.sort((a,b)=>(parId.get(b)?.[2]||0)-(parId.get(a)?.[2]||0)).map(i=>`<div><button data-r="${esc(i)}" data-k="r${esc(i)}"><span>${esc(nom(i))}</span><small>AVG ${parId.get(i)?.[2]??'–'} · ${fin(E.r[i][1])}</small></button>${boutonFiche(i)}</div>`).join('')||T`Aucun coureur`}</div><button class="bud2" data-b="${esc(s.id)}" data-k="c${esc(s.id)}">${T`Modifier le budget`}</button></td></tr>`:'')).join('');
 if(f)document.querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus({preventScroll:true});
 const L=equipes(),o=`<option value="">${T`Choisir`}</option>`+L.map(([i,t])=>`<option value="${esc(i)}">${esc(t.n)}</option>`).join('')+`<option value="-">${T`Libérer (sans équipe)`}</option>`,v=$('to').value;
 if($('to').dataset.h!==o){$('to').innerHTML=$('to').dataset.h=o;$('to').value=v==='-'||E.t[v]?v:''}
 $('q-n').textContent=S.length;if($('q-retrait').open)listerRetrait();if($('bu').open)majBudget();
 pcm.etat(E,X);managers.etat(E);drawLog();libre();
}
const jour=a=>new Date(a).toLocaleString(LOC,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function drawLog(){
 if(!E)return;const f=document.activeElement?.dataset?.u;
 $('log').innerHTML=(tout?LOG:LOG.slice(0,PAGE)).map(l=>`<li class="${l.x?'x':''}"><span>${deReglage(l)?`<b>${esc(l.tn)}</b>${DP}<em>${esc(reciter(l))}`:`<b>${esc(nom(l.r))}</b>${boutonFiche(l.r)}${DP}<em>${l.r2?esc(recit(l)).replace(esc(nom(l.r2)),n=>n+boutonFiche(l.r2)):esc(recit(l))}`}</em><small>${jour(l.at)} · ${esc(l.k==='enchere'?T`fin de l’enchère`:l.u)}${l.x?`<br>${T`Annulé le ${jour(l.x.at)}`} · ${esc(l.x.u)}`:''}</small></span>${(deReglage(l)?reglageAnnulable:annulable)(E,l)?`<button class="${sure===l.id?'sure':''}" data-u="${esc(l.id)}">${sure===l.id?T`Confirmer ?`:T`Annuler`}</button>`:''}</li>`).join('')||`<li>${T`Aucun mouvement pour l’instant.`}</li>`;
 if(f)document.querySelector(`[data-u="${CSS.escape(f)}"]`)?.focus({preventScroll:true});
 $('more').hidden=LOG.length<=PAGE;$('more').textContent=tout?T`Voir moins`:T`Voir tout l’historique`;
}
// Prolongation possible seulement pour un coureur qui change d'équipe et dont le contrat n'atteint pas la fin du cycle.
const cocher=(c,h,i,o,payeur)=>{const ok=o&&o.s<S_MAX&&payeur;$(c).disabled=!ok;if(!ok)$(c).checked=false;$(h).textContent=!i?T`de S16 à S17`:!o?T`aucun contrat à prolonger`:o.s>=S_MAX?T`déjà en S17, le maximum`:payeur?T`fin S17, + ${eur(parId.get(i)[3])} payés par ${payeur}`:T`fin S17, + ${eur(parId.get(i)[3])}`};
function libre(){
 if(!E)return true;if(pick&&!contrat(E,pick)){pick=null;$('q').value=''}
 const v=$('to').value,o=pick?contrat(E,pick):null,f=o?.t,d=v==='-'||!!v&&f===v;$('amt').disabled=d;if(d)$('amt').value='';
 cocher('ext','exs',pick,o,E.t[v]&&f!==v?equipe(E,v):'');
 if(pick)$('ci').textContent=o.s>=S_MAX?T`Chez ${equipe(E,f)}, fin de contrat ${fin(o.s)} : non prolongeable`:T`Chez ${equipe(E,f)}, fin de contrat ${fin(o.s)} : prolongeable en S17`;
 if(pick)$('ci').insertAdjacentHTML('beforeend',boutonFiche(pick));
 const w=$('swap'),k=w.value,L=f&&E.t[v]&&v!==f?bilan(E).find(x=>x.id===v).l.sort((a,b)=>nom(a).localeCompare(nom(b),'fr')):[];
 w.disabled=!L.length;const h=`<option value="">${T`Aucun`}</option>`+L.map(i=>`<option value="${esc(i)}">${esc(nom(i))}</option>`).join('');if(w.dataset.h!==h){w.innerHTML=w.dataset.h=h;w.value=L.includes(k)?k:''}
 const x=w.value,X=$('sx');X.hidden=!x;if(X.dataset.r!==x){X.dataset.r=x;$('ext2').checked=false}
 if(x){cocher('ext2','exs2',x,contrat(E,x),equipe(E,f));$('sxn').textContent=T`${nom(x)} part chez ${equipe(E,f)}, fin ${fin($('ext2').checked?S_MAX:contrat(E,x).s)}`;$('sxn').insertAdjacentHTML('beforeend',boutonFiche(x))}
 return d;
}
export function choisir(id){pick=id;$('ext').checked=false;$('q').value=nom(id);clore();say('');libre()}
export function viser(id){choisir(id);$('to').focus({preventScroll:true});$('f').scrollIntoView({block:'center'})}
const clore=()=>{$('sug').hidden=true;$('q').setAttribute('aria-expanded','false')};
function chercher(){
 const w=plain($('q').value).split(/\s+/).filter(Boolean),m=w.length&&E?COUREURS.filter(r=>w.every(x=>cles.get(String(r[0])).includes(x))):[];
 hits=m.filter(r=>contrat(E,r[0])).slice(0,7);sel=0;proposer();
 if(!pick)$('ci').textContent=hits.length||!w.length?'':m.length?T`${m[0][1]} est sans équipe : il passe par les enchères.`:T`Aucun coureur trouvé.`;
}
function proposer(){$('sug').hidden=!hits.length;$('q').setAttribute('aria-expanded',String(!!hits.length));$('sug').innerHTML=hits.map((r,i)=>{const c=contrat(E,r[0]);return`<div><button type="button" tabindex="-1" data-p="${r[0]}" aria-selected="${i===sel}"><span>${esc(r[1])}</span><small>${esc(equipe(E,c.t))} · ${fin(c.s)} · AVG ${r[2]}</small></button>${boutonFiche(r[0])}</div>`}).join('')}
for(const i of['to','swap','ext','ext2'])$(i).addEventListener('change',libre);
$('q').addEventListener('input',()=>{pick=null;$('ext').checked=false;libre();chercher()});
$('q').addEventListener('keydown',e=>{if($('sug').hidden)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:-1)+hits.length)%hits.length;proposer()}else if(e.key==='Enter'){e.preventDefault();choisir(String(hits[sel][0]))}else if(e.key==='Escape')clore()});
$('q').addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==$('q'))clore()},200));
$('sug').addEventListener('pointerdown',e=>e.preventDefault());
$('sug').addEventListener('click',e=>{const b=e.target.closest('button');e.preventDefault();if(b)choisir(b.dataset.p)});
$('f').addEventListener('submit',async e=>{
 e.preventDefault();const r=pick,v=$('to').value;
 if(!r)return say(T`Choisis un coureur dans la liste proposée.`,1);if(!v)return say(T`Choisis la nouvelle équipe.`,1);
 const t=v==='-'?'':v;if(contrat(E,r).t===t)return say(T`Ce coureur est déjà dans cette équipe. Un manager ne peut pas prolonger ses propres coureurs.`,1);
 const raw=montant($('amt').value);if(!libre()&&!/^\d{1,9}$/.test(raw))return say(T`Indique le montant du transfert en euros (0 si le coureur est cédé gratuitement).`,1);
 const d={r,t,montant:+raw||0,r2:$('swap').value,ext:$('ext').checked,ext2:$('ext2').checked};
 if(await save(()=>base.agir((etat,id,_l,enCours)=>transferer(etat,id,d,enCours)))){pick=null;$('q').value=$('to').value=$('amt').value='';$('ci').textContent='';$('ext').checked=false;libre()}
});
$('hd').addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.s;if(!k)return;sort=[k,sort[0]===k?-sort[1]:k==='n'?1:-1];draw()});
$('tb').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.b)ouvrirBudget(b.dataset.b);else if(b.dataset.t){const i=b.dataset.t;open.has(i)?open.delete(i):open.add(i);draw()}else if(b.dataset.r)viser(b.dataset.r)});
$('log').addEventListener('click',async e=>{const i=e.target.dataset?.u;if(!i)return;clearTimeout(st);if(sure!==i){sure=i;drawLog();st=setTimeout(()=>{sure=null;drawLog()},5000);return}sure=null;await save(()=>base.agir((etat,_,l,x)=>({...(deReglage(l)?annulerReglage(etat,l,x,managers.gerants(l.t),base.horloge()):annuler(etat,l,x)),x:true}),i))});
$('more').addEventListener('click',()=>{tout=!tout;journal()});
$('l-vues').addEventListener('click',e=>{const v=e.target.dataset.v;if(!v||v===vue)return;vue=v;tout=false;LOG=[];for(const b of $('l-vues').children)b.setAttribute('aria-pressed',b.dataset.v===v);journal()});
// Nombre d'équipes : + en ajoute une, vide. − demande laquelle retirer, et seule une équipe sans coureur, sans mise et sans manager peut l'être.
$('q-plus').addEventListener('click',()=>save(()=>base.agir((e,id)=>ajouterEquipe(e,id.toLowerCase()))));
function listerRetrait(){
 const L=parNom(E).map(t=>[t,retenue(E,X,t,managers.gerants(t))]),o=`<option value="">${T`Choisir`}</option>`+L.sort((a,b)=>!!a[1]-!!b[1]).map(([t,r])=>`<option value="${esc(t)}" ${r?'disabled':''}>${esc(libelle(E,t))}${r?` · ${esc(r)}`:''}</option>`).join(''),s=$('q-t');
 if(s.dataset.h!==o){const v=s.value;s.innerHTML=s.dataset.h=o;s.value=L.some(([t,r])=>t===v&&!r)?v:''}
 $('q-libre').textContent=L.some(x=>!x[1])?'':T`Aucune équipe ne peut être retirée pour l’instant.`;$('q-oui').disabled=!s.value;
}
$('q-moins').addEventListener('click',()=>{$('q-t').value='';listerRetrait();$('q-retrait').showModal()});
$('q-t').addEventListener('change',listerRetrait);
$('q-retrait').addEventListener('close',()=>{const R=$('q-retrait'),t=$('q-t').value,oui=R.returnValue==='oui';R.returnValue='';if(oui&&t)save(()=>base.agir((e,_,l,x)=>retirerEquipe(e,x,t,managers.gerants(t))))});
// Budget d'une équipe : ajouter ou enlever un montant. Le total ne se tape jamais, pour ne pas effacer un transfert passé entre-temps.
let caisse='';
const majBudget=()=>{if(!E.t[caisse])return $('bu').close();$('bu-nom').innerHTML=avecEquipe(E,caisse);$('bu-b').textContent=eur(E.t[caisse].b??0)};
function ouvrirBudget(t){caisse=t;$('bu-f').reset();$('bu-err').textContent='';majBudget();$('bu').showModal();$('bu-m').focus()}
$('bu-non').addEventListener('click',()=>$('bu').close());
$('bu-f').addEventListener('submit',async e=>{
 e.preventDefault();const t=caisse,p=+montant($('bu-m').value)*(e.submitter?.value==='-'?-1:1),motif=$('bu-c').value;
 if(!p||Math.abs(p)>999999999)return $('bu-err').textContent=T`Indique un montant en euros.`;
 $('bu-err').textContent='';
 if(await save(()=>base.agir((etat,_,l,x)=>ajuster(etat,x,t,p,motif,base.horloge()))))$('bu').close();else{$('bu-err').textContent=$('msg').textContent;$('toast').hidden=true}
});
$('copy').addEventListener('click',async()=>{const t=[H.map(h=>h[1]),...bilan(E,actifs()).sort((a,b)=>b.need-a.need).map(s=>[s.n,s.c,s.need,s.max??'',s.cost,s.b??''])].map(r=>r.join('\t')).join('\n');try{await navigator.clipboard.writeText(t);say(T`Tableau copié.`)}catch{say(T`Copie refusée par le navigateur.`,1)}});

$('fichier').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;await save(async()=>{let d;try{d=JSON.parse(await f.text())}catch{}return base.charger(depart(d))});e.target.value=''});
const admins=l=>{$('admins').innerHTML=l.sort((a,b)=>a.mail.localeCompare(b.mail)).map(a=>`<li><span>${esc(a.mail)}<small>${a.role==='owner'?T`Propriétaire`:'Admin'}</small></span>${a.mail===moi.mail?'':`<button data-m="${esc(a.mail)}">${T`Retirer`}</button>`}</li>`).join('')};
$('admins').addEventListener('click',e=>{const m=e.target.dataset?.m;if(m)save(()=>base.retirerAdmin(m),T`${m} n’est plus admin.`)});
$('newa').addEventListener('submit',async e=>{e.preventDefault();const m=$('na').value.trim().toLowerCase();if(m&&await save(()=>base.ajouterAdmin(m),T`${m} est admin.`))$('na').value=''});
