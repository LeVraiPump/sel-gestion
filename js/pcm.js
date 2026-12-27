// Export vers Pro Cycling Manager, dans l'onglet Suivi : réglages de chaque équipe, mise à jour d'un fichier .cdb et script SQL de secours.
import {$,esc,say} from './commun.js';
import {T,pl} from './langue.js';
import {avecMaillot} from './maillots.js';
import {Refus} from './regles.js';
import {reglage,regler,manques,enCours,plan,majCdb,coursesAbsentes,script} from './regles-pcm.js';
import {faire,echec} from './actions.js';
import {pourExport,nomsCourses} from './fatigue.js';
import * as base from './base.js';
let E=null,X=null;
const CHAMPS=[['id','ID','numeric',6],['nom',T`Nom exact de l’équipe`,'text',60],['tag',T`Maillot`,'text',3]];
export function etat(e,x){
 E=e;X=x;const U=$('p-equipes');if(!E){U.textContent='';return}
 for(const li of[...U.children])if(!E.t[li.dataset.id])li.remove();
 let rang=0;
 for(const [t,{n}] of Object.entries(E.t).sort((a,b)=>a[1].n.localeCompare(b[1].n,'fr'))){
  let li=[...U.children].find(l=>l.dataset.id===t);
  if(!li){li=document.createElement('li');li.dataset.id=t;li.innerHTML='<span></span>'+CHAMPS.map(([k,,mode,max])=>`<input data-k="${k}" inputmode="${mode}" maxlength="${max}" autocomplete="off" spellcheck="false">`).join('')}
  // Déplacer une ligne ferait perdre le champ en cours de saisie : seulement si l'ordre a changé.
  if(U.children[rang]!==li)U.insertBefore(li,U.children[rang]||null);rang++;
  if(li.dataset.n!==n){li.dataset.n=n;li.firstChild.innerHTML=avecMaillot(t,n);for(const [k,l] of CHAMPS)li.querySelector(`[data-k=${k}]`).setAttribute('aria-label',`${l}, ${n}`)}
  remplir(li);
 }
 const pb=manques(E),ec=enCours(X,base.horloge());$('p-go').disabled=$('p-sql').disabled=pb.length>0;
 $('p-info').innerHTML=pb.length?pb.map(esc).join('<br>'):ec?ec>1?T`${ec} enchères en cours : ces coureurs seront exportés sans équipe.`:T`1 enchère en cours : ce coureur sera exporté sans équipe.`:'';
 $('p-info').className=pb.length?'err':'';
}
const remplir=(li,force)=>{const r=reglage(E,li.dataset.id);for(const i of li.querySelectorAll('input'))if(force||document.activeElement!==i)i.value=r[i.dataset.k]};
$('p-equipes').addEventListener('change',async e=>{
 const li=e.target.closest('li'),t=li.dataset.id,k=e.target.dataset.k,v=e.target.value;
 // Refusé : le champ reprend la valeur enregistrée.
 if(!await faire(()=>base.agir(etat=>({E:regler(etat,t,k,v),texte:T`Réglage PCM de ${li.dataset.n} enregistré.`})))&&E)remplir(li,true);
});
// Inscriptions du fichier fatigue, pour les coureurs que l'export place dans chaque équipe.
const departs=P=>pourExport(Object.fromEntries(P.T.map(x=>[x.t,x.l.map(String)])));
const donner=(contenu,nom)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([contenu],{type:'application/octet-stream'}));a.download=nom;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
// Le fichier est lu et modifié dans le navigateur ; l'original n'est jamais touché.
$('p-go').addEventListener('click',()=>$('p-fichier').click());
// Rappel avant l'export : courses de la saison absentes de la base choisie. Renvoie false si l'admin préfère compléter sa base d'abord.
function rappeler(absentes,noms){
 const n=absentes.length,R=$('p-rappel');if(!n)return true;
 $('p-r-titre').textContent=n>1?T`${n} courses manquent dans cette base`:T`1 course manque dans cette base`;
 $('p-r-liste').innerHTML=absentes.map(c=>`<li>${esc(noms[c])}${/^\d+$/.test(c)?` (ID ${c})`:''}</li>`).join('');
 R.returnValue='';R.showModal();return new Promise(r=>R.addEventListener('close',()=>r(R.returnValue==='oui'),{once:true}));
}
$('p-fichier').addEventListener('change',async e=>{
 const f=e.target.files[0];if(!f)return;let cdb,octets;
 try{
  if(typeof CompressionStream==='undefined')throw new Refus(T`Ton navigateur est trop ancien : mets-le à jour, ou utilise le script SQL.`);
  cdb=await import('./cdb.js');octets=new Uint8Array(await f.arrayBuffer());const noms=nomsCourses();
  if(!await rappeler(await coursesAbsentes(cdb,octets,noms),noms)){say(T`Export annulé : rien n’a été téléchargé.`);return}
 }catch(x){echec(x);return}finally{e.target.value=''}
 const p=E,x=X;
 await faire(async()=>{
  const P=plan(p,x,base.horloge()),D=departs(P),{sortie,bouges,retirees,inscrits,absentes}=await majCdb(cdb,octets,P,D?.L,D?.noms),nom=f.name.replace(/\.cdb$/i,'')+'-maj.cdb';
  donner(sortie,nom);const eq=retirees.join(T` et `),ote=!eq?'':retirees.length>1?T`, ${eq} supprimées`:T`, ${eq} supprimée`;
  const suite=D?' '+T`Listes de départ : ${inscrits} coureurs inscrits.`+(absentes.length?' '+T`Courses absentes de cette base, laissées de côté : ${absentes.map(c=>D.noms[c]).join(', ')}.`:'')+(D.retard.length?' '+T`Fichier fatigue incomplet : ${D.retard.join(', ')}.`:''):'';
  return(bouges>1?T`${nom} est téléchargé : ${bouges} coureurs ont changé d’équipe${ote}. Ton fichier d’origine n’a pas bougé.`:T`${nom} est téléchargé : ${bouges} coureur a changé d’équipe${ote}. Ton fichier d’origine n’a pas bougé.`)+suite;
 });
});
$('p-sql').addEventListener('click',()=>faire(async()=>{donner(script(E,X,base.horloge(),departs(plan(E,X,base.horloge()))?.L),'sel-effectifs-pcm.sql');return T`Script téléchargé : sel-effectifs-pcm.sql.`}));
