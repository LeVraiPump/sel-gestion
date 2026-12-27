// Export vers Pro Cycling Manager, sans affichage ni base de données : relie chaque manager à une équipe du jeu et écrit le script SQL.
// Réglage d'une équipe, dans E.t[id].pcm : id = IDteam, nom = nom exact, tag = abréviation du maillot (jersey_sz_abbreviation).
import {parId,plain,nom as nomCoureur} from './commun.js';
import {T,pl} from './langue.js';
import {Refus} from './regles.js';
import {phase} from './regles-encheres.js';
const no=m=>{throw new Refus(m)},IMPOSSIBLE=T`Export impossible.`;
// Équipe « - » de la base du jeu, où sont rangés les coureurs sans équipe.
export const SANS=119;
// Réglages relevés dans OfficialRelease.cdb le 26 décembre 2026, utilisés tant qu'un admin n'a rien changé.
const DEPART={
 j01:[2,'XDS Astana','xat'],j02:[14,'Orgullo Paisa','org'],j03:[33,'US POSTAL','usp'],j04:[3,'Decathlon CMA CGM Team','dct'],j05:[15,'Team Bianchi','bia'],
 j06:[12,'Caisse d\'Épargne','gce'],j07:[10,'NBC Network','nbc'],j08:[1,'Santander','std'],j09:[6,'FDJ - Suez','fdj'],j10:[16,'Mitchelton - Scott','mts'],
 j11:[9,'Mercatone Uno - Bianchi','mer'],j12:[20,'Ben & Jerry\'s - Dan\'s Chocolates','bjd'],j13:[42,'Le Chocolat du Cyclisme','mil'],j14:[5,'SpaceX Cycling Team','spx']
};
export const reglage=(E,t)=>{const [id='',nom='',tag='']=DEPART[t]||[];return E.t[t]?.pcm||{id,nom,tag}};
// Contrôle un champ saisi et renvoie sa valeur propre.
export function champ(k,v){
 v=String(v).trim().replace(/\s+/g,' ');if(!v)return'';
 if(k==='id'){if(!/^\d{1,6}$/.test(v)||!+v)no(T`L’ID d’équipe est un nombre, celui de la colonne IDteam.`);if(+v===SANS)no(T`L’ID ${SANS} est celui des coureurs sans équipe.`);return+v}
 if(k==='tag'){if(!/^[a-z0-9]{2,3}$/i.test(v))no(T`L’abréviation du maillot a 2 ou 3 lettres ou chiffres.`);return v.toLowerCase()}
 return v.slice(0,60);
}
export function regler(E,t,k,v){
 if(!E.t[t])no(T`Ce joueur a été retiré.`);const N=structuredClone(E);N.t[t].pcm={...reglage(E,t),[k]:champ(k,v)};return N;
}
// Ce qui empêche l'export : un champ vide, ou un ID ou un maillot donné à deux équipes.
export function manques(E){
 const L=[],vus={id:{},tag:{}};
 for(const t of Object.keys(E.t)){
  const r=reglage(E,t),n=E.t[t].n,vides=[['id',T`l’ID`],['nom',T`le nom`],['tag',T`le maillot`]].filter(([k])=>!r[k]).map(x=>x[1]);
  if(vides.length)L.push(T`${n} : il manque ${vides.join(', ')}.`);
  for(const k of['id','tag'])if(r[k]){if(vus[k][r[k]])L.push(T`${vus[k][r[k]]} et ${n} ont ${k==='id'?T`le même ID`:T`le même maillot`} (${r[k]}).`);else vus[k][r[k]]=n}
 }
 return L;
}
export const enCours=(X,now)=>Object.values(X?.l||{}).filter(l=>phase(l,now)==='cours').length;
// Équipe de chaque coureur. Un coureur gagné aux enchères compte déjà, même si la durée de son contrat reste à choisir.
export function affectations(E,X,now){
 const r=Object.fromEntries(Object.entries(E.r).filter(([,c])=>E.t[c[0]]).map(([i,c])=>[i,c[0]]));
 for(const [i,l] of Object.entries(X?.l||{}))if(!r[i]&&E.t[l.t]&&phase(l,now)!=='cours')r[i]=l.t;
 return r;
}
const texte=s=>`'${String(s).replace(/'/g,"''")}'`,commentaire=s=>String(s).replace(/[\r\n]+/g,' ');
// Ce que la base du jeu doit contenir : T = équipes et leurs coureurs, libres = coureurs sans équipe.
export function plan(E,X,now){
 const pb=manques(E);if(pb.length)no(IMPOSSIBLE+' '+pb.join(' '));
 const r=affectations(E,X,now),T=Object.keys(E.t).map(t=>({t,n:E.t[t].n,...reglage(E,t),l:[]})).sort((a,b)=>a.id-b.id),par=new Map(T.map(x=>[x.t,x])),libres=[];
 for(const i of parId.keys())(r[i]?par.get(r[i]).l:libres).push(+i);
 for(const l of[libres,...T.map(x=>x.l)])l.sort((a,b)=>a-b);
 return{T,libres};
}
// Équipes supprimées de la ligue, retirées de la base du jeu à chaque export. Reconnues à leur nom : un ID peut resservir.
const SUPPRIMEES=['La Pulga Ciclismo','T-Mobile Team','T-Mobile'];
// Colonnes du jeu qui contiennent l'ID d'une équipe, quelle que soit la table.
const REFERENCE=/^(fkID(old|new|prev|main_|u23|research_|dev_)?team|fkIDteam_duplicate|gene_ilist_fkIDteam)$/;
const references=(cdb,d)=>cdb.sommaire(d).filter(t=>t.lignes).flatMap(t=>t.colonnes.filter(c=>REFERENCE.test(c)).map(c=>[t.table,c]));
// Références qui ne mènent à aucune équipe : elles peuvent faire planter le jeu.
export function perdues(cdb,d){
 const ids=new Set([0,...cdb.lire(d,'DYN_team','IDteam')]);
 return references(cdb,d).flatMap(([t,c])=>[...new Set(cdb.lire(d,t,c).flat())].filter(i=>!ids.has(i)).map(i=>`${t}.${c} = ${i}`));
}
// Supprime des équipes et tout ce qui en dépend : coureurs et personnel sans équipe, contrats effacés, courses sans elles.
export function supprimer(cdb,d,X){
 const F=new Set(X);if(!F.size)return d;
 for(const [t,c] of references(cdb,d)){
  const L=cdb.lire(d,t,c);
  if(c==='gene_ilist_fkIDteam'){if(L.some(l=>l.some(i=>F.has(i))))d=cdb.ecrire(d,t,c,L.map(l=>l.filter(i=>!F.has(i))))}
  else if(!L.some(i=>F.has(i)))continue;
  else if(c==='fkIDteam'&&['DYN_cyclist','DYN_coach','DYN_physician','DYN_scout'].includes(t))d=cdb.ecrire(d,t,c,L.map(i=>F.has(i)?SANS:i));
  else if(c==='fkIDteam'&&['DYN_brand_contract','DYN_team_sponsor'].includes(t))d=cdb.retirer(d,t,k=>!F.has(L[k]));
  else no(T`Cette base utilise une équipe à supprimer dans une table imprévue (${t}). Rien n’a été téléchargé.`);
 }
 const ids=cdb.lire(d,'DYN_team','IDteam');return cdb.retirer(d,'DYN_team',k=>!F.has(ids[k]));
}
// Table des listes de départ : une ligne par coureur inscrit, avec ses courses dans l'ordre du calendrier.
export const LISTES='STA_roster_listraces';
// Une course ajoutée à la main (« x-… ») est cherchée par son nom dans la base. Si deux courses portent ce nom, elle compte comme absente.
const simple=s=>plain(s).replace(/[^a-z0-9]+/g,' ').trim();
// Renvoie la fonction qui donne l'IDrace d'une course du site dans la base d, ou 0.
function numeros(cdb,d,courses,noms){
 const R=cdb.lire(d,'STA_race','IDrace'),connues=new Set(R),aNommer=[...new Set(courses)].filter(c=>!/^\d+$/.test(c)&&noms[c]),N=aNommer.length?cdb.lire(d,'STA_race','gene_sz_race_name').map(simple):[];
 const parNom=new Map(aNommer.map(c=>[c,R.filter((_,k)=>N[k]===simple(noms[c]))]).filter(x=>x[1].length===1).map(([c,l])=>[c,l[0]]));
 return c=>parNom.get(c)??(connues.has(+c)?+c:0);
}
// Courses du site introuvables dans une base .cdb, pour le rappel avant l'export. noms = {course: nom}.
export async function coursesAbsentes(cdb,octets,noms){const L=Object.keys(noms),numero=numeros(cdb,await cdb.ouvrir(octets),L,noms);return L.filter(c=>!numero(c))}
// inscrits = [[coureur, [courses]]]. noms = {course: nom}. Une course absente du jeu est laissée de côté et signalée. Renvoie {d, C, absentes}.
export function inscrire(cdb,d,inscrits,noms={}){
 const numero=numeros(cdb,d,inscrits.flatMap(x=>x[1]),noms);
 const coureurs=new Set(cdb.lire(d,'DYN_cyclist','IDcyclist')),absentes=new Set;
 const L=inscrits.filter(([i])=>coureurs.has(i)).map(([i,l])=>[i,l.flatMap(c=>numero(c)?[numero(c)]:(absentes.add(c),[]))]).filter(([,l])=>l.length);
 const C={IDroster_listraces:L.map((_,k)=>k+1),fkIDcyclist:L.map(x=>x[0]),gene_ilist_races:L.map(x=>x[1])};
 return{d:cdb.remplir(d,LISTES,C),C,absentes:[...absentes]};
}
// Applique le plan à une base .cdb. cdb = js/cdb.js, chargé seulement au moment de l'export. inscrits = listes de départ du fichier fatigue, absentes si elles ne doivent pas changer. Renvoie le nouveau fichier et ce qui a changé.
export async function majCdb(cdb,octets,{T:liste,libres},inscrits,courses){
 let d=await cdb.ouvrir(octets);
 const ids=cdb.lire(d,'DYN_team','IDteam'),absentes=[...liste.map(x=>x.id),SANS].filter(i=>!ids.includes(i));
 if(absentes.length)no(T`Équipe absente de cette base : ID ${absentes.join(', ')}.`);
 const coureurs=cdb.lire(d,'DYN_cyclist','IDcyclist'),connus=new Set(coureurs),equipes=cdb.lire(d,'DYN_cyclist','fkIDteam');
 const vers=new Map([...libres.map(i=>[i,SANS]),...liste.flatMap(x=>x.l.map(i=>[i,x.id]))]),perdus=[...vers.keys()].filter(i=>!connus.has(i));
 if(perdus.length)no(T`${perdus.length} coureur${pl(perdus.length)} du site absent${pl(perdus.length)} de cette base : ${perdus.slice(0,5).map(nomCoureur).join(', ')}${perdus.length>5?'…':''}.`);
 const voulu=coureurs.map((i,k)=>vers.get(i)??equipes[k]),par=new Map(liste.map(x=>[x.id,x])),changer=(L,f)=>L.map((a,k)=>{const x=par.get(ids[k]);return x?f(x,a,k):a});
 const noms=cdb.lire(d,'DYN_team','gene_sz_name'),neuf={
  // Le nom court du jeu n'est remplacé que si le nom change : il peut être volontairement plus court.
  gene_sz_shortname:changer(cdb.lire(d,'DYN_team','gene_sz_shortname'),(x,a,k)=>noms[k]===x.nom?a:x.nom),
  gene_sz_name:changer(noms,x=>x.nom),jersey_sz_abbreviation:changer(cdb.lire(d,'DYN_team','jersey_sz_abbreviation'),x=>x.tag)};
 d=cdb.ecrire(d,'DYN_cyclist','fkIDteam',voulu);for(const c in neuf)d=cdb.ecrire(d,'DYN_team',c,neuf[c]);
 // Une équipe reprise par un manager a déjà son nouveau nom, et n'est jamais supprimée.
 const deja=new Set(perdues(cdb,d)),retirees=ids.map((id,k)=>({id,nom:noms[k]})).filter(x=>!par.has(x.id)&&SUPPRIMEES.includes(x.nom));
 d=supprimer(cdb,d,retirees.map(x=>x.id));const casse=perdues(cdb,d).filter(x=>!deja.has(x));if(casse.length)no(T`Références cassées : ${casse.slice(0,3).join(', ')}. Rien n’a été téléchargé.`);
 const F=new Set(retirees.map(x=>x.id)),places=voulu.map(i=>F.has(i)?SANS:i);for(const c in neuf)neuf[c]=neuf[c].filter((_,k)=>!F.has(ids[k]));
 const R=inscrits&&inscrire(cdb,d,inscrits,courses);if(R)d=R.d;
 // Relit le fichier produit avant de le donner.
 const sortie=await cdb.fermer(d),v=await cdb.ouvrir(sortie),pareil=(t,c,L)=>{const l=cdb.lire(v,t,c);return l.length===L.length&&l.every((x,i)=>String(x)===String(L[i]))};
 if(!pareil('DYN_cyclist','fkIDteam',places)||!Object.keys(neuf).every(c=>pareil('DYN_team',c,neuf[c]))||R&&!Object.keys(R.C).every(c=>pareil(LISTES,c,R.C[c])))no(T`Le fichier produit n’est pas bon : rien n’a été téléchargé.`);
 return{sortie,bouges:places.filter((x,i)=>x!==equipes[i]).length,retirees:retirees.map(x=>x.nom),inscrits:R?.C.fkIDcyclist.length,absentes:R?.absentes||[]};
}
// Solution de secours : script pour n'importe quel logiciel SQLite. On peut le relancer sans risque.
export function script(E,X,now,inscrits){
 const {T,libres}=plan(E,X,now);
 const placer=(id,l)=>l.length?`UPDATE DYN_cyclist SET fkIDteam = ${id} WHERE IDcyclist IN (${l.join(', ')});`:'-- aucun coureur',ec=enCours(X,now);
 const s=[`-- SEL : effectifs et équipes pour Pro Cycling Manager, ${new Date(now).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'})}`,
  '-- À exécuter en entier sur une copie de la base, ouverte au format SQLite. Le dernier tableau affiché sert à vérifier.',
  ...(ec?[`-- ATTENTION : ${ec} enchère${ec>1?'s':''} en cours. Ces coureurs sont exportés sans équipe.`]:[]),'',
  '-- Coureurs sans équipe : '+libres.length,placer(SANS,libres)];
 for(const x of T){
  const n=texte(x.nom);
  s.push('',`-- ${commentaire(x.n)} : ${commentaire(x.nom)}, ${x.l.length} coureurs`,
   // Le nom court du jeu n'est remplacé que si le nom change : il peut être volontairement plus court.
   `UPDATE DYN_team SET gene_sz_shortname = CASE WHEN gene_sz_name = ${n} THEN gene_sz_shortname ELSE ${n} END, gene_sz_name = ${n}, jersey_sz_abbreviation = ${texte(x.tag)} WHERE IDteam = ${x.id};`,
   placer(x.id,x.l));
 }
 if(inscrits){
  const L=inscrits.map(([i,l])=>[i,l.filter(c=>/^\d+$/.test(c))]).filter(([,l])=>l.length);
  s.push('',`-- Listes de départ du fichier fatigue : ${L.length} coureurs`,`DELETE FROM ${LISTES};`,...L.map(([i,l],k)=>`INSERT INTO ${LISTES} (IDroster_listraces, fkIDcyclist, gene_ilist_races) VALUES (${k+1}, ${i}, '(${l.join(',')})');`));
 }
 const attendu=T.map(x=>`(${x.id}, ${x.l.length})`).join(', ');
 s.push('','-- Vérification : chaque ligne doit indiquer OK.',
  `WITH attendu(id, n) AS (VALUES ${attendu}, (${SANS}, ${libres.length})) SELECT a.id AS IDteam, t.gene_sz_name AS equipe, t.jersey_sz_abbreviation AS maillot, (SELECT COUNT(*) FROM DYN_cyclist c WHERE c.fkIDteam = a.id) AS coureurs, a.n AS attendus, CASE WHEN t.IDteam IS NULL THEN 'ID ABSENT DE LA BASE' WHEN (SELECT COUNT(*) FROM DYN_cyclist c WHERE c.fkIDteam = a.id) = a.n THEN 'OK' ELSE 'A VERIFIER' END AS resultat FROM attendu a LEFT JOIN DYN_team t ON t.IDteam = a.id ORDER BY a.id;`,'');
 return s.join('\n');
}
