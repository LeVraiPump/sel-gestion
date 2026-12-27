// Règles du classement UCI, sans affichage ni base de données : barème, points, victoires, primes, titres de champion.
// Course enregistrée (resultats/{course}) :
//  n nom, k catégorie, nb nombre d'étapes, at dernière modification, t {coureur: équipe pendant la course},
//  e {étape: {ti départ > arrivée, x chrono par équipes, at, r {classement: {i: [coureurs dans l'ordre], v: [temps ou points]}}, o {classement: r avant toute correction}}}.
//  Classements : e étape (ou classique), g général, p points, m montagne. Un coureur absent de la base est écrit « ?Nom ».
// Résumé (public/uci) : s saison, c {course: {n, k, nb, at, e {étape: {i: [5 premiers], x, y: [5 premières équipes d'un chrono par équipes]}}, f {g, p, m: premiers du dernier jour}, t}}.
// Points, victoires et primes ne sont jamais enregistrés : tout est recalculé à partir des résultats, donc corriger ou retirer une course suffit.
import {parId,plain} from './commun.js';
import {T} from './langue.js';
import {Refus} from './regles.js';
import {reglage} from './regles-pcm.js';
import {PAYS} from './pays.js';
import {COURSES} from './courses.js';
const no=m=>{throw new Refus(m)};
export const SAISON_UCI=16;
// Barème envoyé par le propriétaire le 27 décembre 2026. Il l'emporte sur celui de la présentation « La Réforme », un peu différent.
// g général, e étape, a points et montagne, c classique. P = primes : g [1er, 2e, 3e, top 5, top 10], a [1er, top 3], e [1, 2, 3 étapes], b bonus par étape.
export const BAREME={
 TDF:{n:'CWT TDF',g:[180,140,110,90,80,70,60,50,40,30,20,15],e:[40,20,13,7,4],a:[120,90,70],P:{g:[120000,95000,80000,65000,45000],a:[80000,45000],e:[25000,50000,75000],b:5000}},
 GT:{n:'CWT GT',g:[150,120,96,75,65,55,45,37,30,24,18,12],e:[32,16,10,6,3],a:[96,72,55],P:{g:[100000,80000,64000,50000,35000],a:[64000,35000],e:[21000,42000,63000],b:3000}},
 TA:{n:'CWT A',g:[100,80,60,50,45,40,35,30,25,20,15,10],e:[20,10,7,4,2],a:[60,45,35],P:{g:[65000,55000,40000,35000,25000],a:[40000,25000],e:[13000,26000,39000],b:2000}},
 TB:{n:'CWT B',g:[60,45,36,30,27,24,21,18,15,12,9,6],e:[12,6,4,2,1],a:[36,27,20],P:{g:[40000,30000,24000,20000,16000],a:[24000,16000],e:[8000,16000,24000],b:1000}},
 MAJ:{n:'CWT Maj',c:[110,88,70,55,45,36,29,23,18,15,12,9],P:[75000,60000,45000,35000,30000,25000,20000,15000,12500,10000,8000,6000]},
 CA:{n:'CWT A',c:[60,48,36,30,27,24,21,18,15,12,9,6],P:[40000,32000,24000,20000,18000,16000,14000,12000,10000,8000,4000,2000]},
 CB:{n:'CWT B',c:[36,27,22,18,16,14,12,10,8,6,4,3],P:[24000,18000,14400,12000,10800,9600,8400,7200,6000,4800,3600,1000]}
};
export const classique=k=>!!BAREME[k].c;
// Nombre de places qui rapportent des points, pour chaque classement.
export const places=(k,q)=>q==='e'?(BAREME[k].c||BAREME[k].e).length:q==='g'?BAREME[k].g.length:BAREME[k].a.length;
export const pointsDe=(k,q,rang)=>(BAREME[k][q==='e'?classique(k)?'c':'e':q==='g'?'g':'a'])?.[rang]||0;
const primeG=(P,r)=>r<3?P.g[r]:r<5?P.g[3]:r<10?P.g[4]:0,primeA=(P,r)=>r<1?P.a[0]:r<3?P.a[1]:0;

// Primes d'une course terminée : [{t équipe, i coureur, q classement, r rang, n étapes gagnées, b bonus compris, m montant}]. Rien n'est dû avant le classement final.
// Classique : chaque coureur classé rapporte sa prime. Course à étapes : une équipe ne touche qu'une prime, la plus grosse entre le général,
// les points, la montagne et les étapes (celles de tous ses coureurs, 3 au plus). Le bonus par étape gagnée, 3 au plus, s'ajoute si ce n'est pas la prime des étapes.
export function primes(c){
 const P=BAREME[c.k].P,t=c.t||{};
 if(classique(c.k))return(c.e?.[1]?.i||[]).flatMap((i,r)=>P[r]&&t[i]?[{t:t[i],i,q:'e',r,n:0,b:0,m:P[r]}]:[]);
 if(!c.f?.g)return[];
 const w={},M={},voir=(e,x)=>{if(e&&x.m>(M[e]?.m||0))M[e]={t:e,n:0,b:0,...x}};
 for(const q of['g','p','m'])(c.f[q]||[]).forEach((i,r)=>voir(t[i],{i,q,r,m:q==='g'?primeG(P,r):primeA(P,r)}));
 for(const e of Object.values(c.e)){const g=e.x?e.y?.[0]:t[e.i[0]];if(g)w[g]=(w[g]||0)+1}
 for(const [e,x] of Object.entries(w)){const n=Math.min(3,x);voir(e,{i:'',q:'e',r:0,n,m:P.e[n-1]});if(M[e].q!=='e'){M[e].n=n;M[e].b=n*P.b;M[e].m+=M[e].b}}
 return Object.values(M).sort((a,b)=>b.m-a.m);
}
export const terminee=c=>classique(c.k)?!!c.e?.[1]:!!c.f?.g;

// Tout le classement. C coureurs {id: {pts, v victoires, vh hors classements généraux, l lignes}}, Q équipes {id: {pts, v, prime, c {coureur: points}, p [primes]}}.
// Un coureur marque pour l'équipe qui l'alignait ce jour-là, même s'il a changé depuis.
export function calculer(U){
 const C={},Q={},cou=i=>C[i]??={pts:0,v:0,vh:0,l:[],t:''},eq=t=>Q[t]??={pts:0,v:0,prime:0,c:{},p:[]};
 for(const [id,c] of Object.entries(U?.c||{}).sort((a,b)=>a[1].at-b[1].at)){
  const ajouter=(i,l)=>{
   const x=cou(i),t=c.t?.[i]||'';x.pts+=l.pts;if(l.v){x.v++;if(l.q==='e')x.vh++}if(t)x.t=t;x.l.push({c:id,...l});
   if(t){const y=eq(t);y.pts+=l.pts;y.c[i]=(y.c[i]||0)+l.pts;if(l.v)y.v++}
  };
  // Chrono par équipes : les points et la victoire vont à l'équipe, rien aux coureurs. Ils sont rangés sous le coureur « ».
  for(const [n,e] of Object.entries(c.e||{}))if(e.x)(e.y||[]).forEach((t,r)=>{const y=eq(t),pts=pointsDe(c.k,'e',r);y.pts+=pts;y.c['']=(y.c['']||0)+pts;if(!r)y.v++});else e.i.forEach((i,r)=>{const pts=pointsDe(c.k,'e',r);if(pts)ajouter(i,{q:'e',n:+n,r,pts,v:!r})});
  for(const q of['g','p','m'])(c.f?.[q]||[]).forEach((i,r)=>{const pts=pointsDe(c.k,q,r);if(pts)ajouter(i,{q,r,pts,v:q==='g'&&!r})});
  for(const p of primes(c)){const y=eq(p.t);y.prime+=p.m;y.p.push({c:id,...p})}
 }
 return{C,Q};
}
// Temps d'un classement en secondes : le premier est complet, les autres sont des écarts, « s.t. » = même temps que le précédent. null si un temps est illisible.
const MEME=/^[sm]\.?\s?t\.?$/i;
const lireDuree=s=>{const m=String(s).trim().match(/^(?:\+\s*)?(?:(\d+)h\s*)?(?:(\d{1,2})')?(\d{1,2})"?$/);return m?(m[1]||0)*3600+(m[2]||0)*60+ +m[3]:null};
export function secondes(v){
 const S=[];for(const [k,x] of v.entries()){const m=MEME.test(x),d=m?0:lireDuree(x);if(d===null||m&&!k)return null;S.push(m?S[k-1]:k?S[0]+d:d)}return S;
}
const deux=n=>String(n).padStart(2,'0');
export const duree=s=>(s>=3600?Math.floor(s/3600)+'h'+deux(Math.floor(s/60)%60)+"'":s>=60?Math.floor(s/60)+"'":'')+(s>=60?deux(s%60):s)+'"',ecart=s=>'+ '+duree(s);
const ecrireTemps=S=>S.map((s,k)=>!k?duree(s):s===S[k-1]?'s.t.':ecart(s-S[0]));
export const tempsAffiche=v=>{if(MEME.test(v))return T`m.t.`;const d=lireDuree(v);return d===null?v:/^\s*\+/.test(v)?ecart(d):duree(d)};
// Correction d'un classement r = {i, v} par un admin : le coureur de la place « de » passe à la place « a », ou sort si a est absent. Les places partent de 0.
// Le coureur déplacé prend le temps de celui qu'il suit (ou du premier, s'il prend sa place) ; les points des classements annexes ne changent pas.
export function corriger(r,q,de,a){
 const i=[...r.i],v=i.map((_,k)=>r.v?.[k]||''),S=q==='e'||q==='g'?secondes(v):null,L=S||v,[c]=i.splice(de,1),[t]=L.splice(de,1);
 if(a!==undefined){a=Math.max(0,Math.min(i.length,a));i.splice(a,0,c);L.splice(a,0,S?a?L[a-1]:Math.min(t,L[0]??t):t)}
 return{i,v:S?ecrireTemps(L):L};
}
// Chrono par équipes : chaque équipe a le temps de son premier coureur. Un coureur sans équipe connue est ignoré.
export function equipesChrono(r,t){
 const vus=new Set,S=secondes(r.v||[]),L=[];r.i.forEach((i,k)=>{const x=t[i];if(x&&!vus.has(x)){vus.add(x);L.push({t:x,i,s:S?.[k],v:r.v?.[k]||''})}});
 const V=S?ecrireTemps(L.map(x=>x.s)):L.map(x=>x.v);return L.map(({t,i},k)=>({t,i,v:V[k]}));
}
// Remplace un classement déjà enregistré. avant = celui que l'admin avait sous les yeux ; apres absent = revenir à celui d'origine.
export function remplacer(C,etape,q,avant,apres){
 const e=C?.e?.[etape],r=e?.r?.[q];if(!r||r.i.join()!==avant.i.join())no(T`Ce classement a changé entre-temps. Recommence ta correction.`);
 const {[q]:origine,...reste}=e.o||{};if(!apres&&!origine)no(T`Ce classement n’a pas été corrigé.`);if(apres&&!apres.i.length)no(T`Il faut garder au moins un coureur.`);
 return{...C,e:{...C.e,[etape]:{...e,r:{...e.r,[q]:apres||origine},o:apres?{...e.o,[q]:origine||r}:reste}}};
}
// Rang avec ex æquo : 1, 2, 2, 4.
export const ranger=(L,f)=>{L.forEach((x,k)=>{x.rang=k&&f(L[k-1])===f(x)?L[k-1].rang:k+1});return L};
export const classerCoureurs=C=>ranger(Object.entries(C).map(([i,x])=>({i,...x})).filter(x=>x.pts).sort((a,b)=>b.pts-a.pts||b.v-a.v||a.i-b.i),x=>x.pts);
// Multiplicateur inversé : × 1 pour le premier, + 0,1 par place. Une équipe sans point est classée elle aussi.
export const coefficient=rang=>(9+rang)/10;
export const classerEquipes=(E,Q)=>ranger(Object.entries(E.t).map(([t,{n}])=>({t,n,pts:0,v:0,prime:0,c:{},p:[],...Q[t]})).sort((a,b)=>b.pts-a.pts||a.n.localeCompare(b.n,'fr')),x=>x.pts).map(x=>({...x,k:coefficient(x.rang),gain:Math.round(x.prime*(9+x.rang)/10)}));

// Saisons terminées du cycle : équipe du site ('' si elle a quitté la ligue), nom de l'équipe cette saison-là, points, victoires, primes avant multiplicateur.
// S15 : classement final envoyé par le propriétaire le 27 décembre 2026. Équipes reliées aux managers par les exports du jeu : un successeur garde les points de l'équipe reprise.
export const CYCLE=[15,16,17],TERMINEES={15:[
 ['j14','SpaceX Cycling Team',3629,36,1170600],['j02','Orgullo Paisa',2397,13,830800],['j03','US Postal',2251,14,879800],['j13','Le Chocolat du Cyclisme',2194,7,901400],
 ['j08','Santander',1980,22,708200],['j07','NBC Network',1729,6,734300],['j09','FDJ-Suez',1650,17,653100],['j11','Mercatone Uno - Bianchi',1629,14,648800],
 ['j01','XDS Astana',1614,7,560200],['j04','Decathlon CMA CGM Team',1347,3,615800],['j12','Ben & Jerry\'s - Dan\'s Chocolates',1160,6,494800],['j10','Mitchelton - Scott',956,7,458600],
 ['j06','Caisse d\'Épargne',952,2,460200],['j05','Team Bianchi',717,5,343600],['','T-Mobile Team',266,3,139400],['','La Pulga Ciclismo',238,0,109900]
]};
// Classement du cycle : saisons terminées + saison en cours. s = {saison: {rang, n, pts, v, prime, k, gain}}. Les équipes parties sont à la fin, sans rang.
export function classerCycle(E,Q){
 const par={},parties={},total=(t,n,s)=>({t,n,s,pts:Object.values(s).reduce((a,x)=>a+x.pts,0),v:Object.values(s).reduce((a,x)=>a+x.v,0)});
 for(const x of classerEquipes(E,Q))par[x.t]={n:x.n,s:{[SAISON_UCI]:x}};
 for(const [s,L] of Object.entries(TERMINEES))ranger(L.map(([t,n,pts,v,prime])=>({t,n,pts,v,prime})),x=>x.pts).forEach(x=>{
  const k=coefficient(x.rang),y={...x,k,gain:Math.round(x.prime*(9+x.rang)/10)};(par[x.t]||(parties[x.n]??={n:x.n,s:{}})).s[s]=y});
 const ordre=(a,b)=>b.pts-a.pts||b.v-a.v||a.n.localeCompare(b.n,'fr');
 return[...ranger(Object.entries(par).map(([t,x])=>total(t,x.n,x.s)).sort(ordre),x=>x.pts),...Object.values(parties).map(x=>({...total('',x.n,x.s),rang:0})).sort(ordre)];
}

const PAR=new Map(Object.entries(PAYS).flatMap(([p,[,l]])=>l.map(i=>[String(i),p]))),CODES=Object.keys(PAYS);
export const paysDe=i=>PAR.get(String(i))||'';
export const rangPays=p=>CODES.indexOf(p);
export const europeen=i=>!!PAYS[paysDe(i)]?.[0];
// Champions : le plus de victoires hors classements généraux. À égalité, le mieux classé à l'UCI ; ex = égalité parfaite, à trancher par la ligue.
export function champions(C){
 const L=Object.entries(C).filter(([,x])=>x.vh).map(([i,x])=>({i,p:paysDe(i),vh:x.vh,pts:x.pts})).sort((a,b)=>b.vh-a.vh||b.pts-a.pts);
 const tete=l=>l.length?{...l[0],points:l[1]?.vh===l[0].vh&&l[1].pts<l[0].pts,ex:l.filter(x=>x.vh===l[0].vh&&x.pts===l[0].pts).slice(1).map(x=>x.i)}:null,par={};
 for(const x of L)if(x.p)(par[x.p]??=[]).push(x);
 return{europe:tete(L.filter(x=>europeen(x.i))),pays:Object.values(par).map(tete).sort((a,b)=>b.vh-a.vh||b.pts-a.pts)};
}

// Noms : « Tadej Pogačar » dans un export, « Pogacar Tadej » à l'écran et sur le site. L'ordre des mots et les accents ne comptent pas.
const mots=s=>plain(String(s)).replace(/['’]/g,' ').split(/[^a-z0-9]+/).filter(Boolean),cleNom=s=>mots(s).sort().join(' ');
const NOMS=new Map([...parId].map(([i,r])=>[cleNom(r[1]),i])),ECRITS=[...parId].map(([i,r])=>[i,mots(r[1]).join('')]);
export const trouver=s=>NOMS.get(cleNom(s))||null;
export function distance(a,b){
 let p=Array.from({length:b.length+1},(_,j)=>j);
 for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}
 return p[b.length];
}
// Lecture d'une capture : quelques lettres peuvent être fausses, et le drapeau laisse parfois des signes avant le nom. sur = pas d'autre nom aussi proche.
export function deviner(s){
 const exact=trouver(s);if(exact)return{i:exact,sur:true};
 const m=mots(s),bouts=m.map((_,k)=>m.slice(k).join('')).filter(x=>x.length>3);if(!bouts.length)return{i:null,sur:false};
 const L=ECRITS.map(([i,n])=>({i,d:Math.min(...bouts.map(b=>distance(b,n)/Math.max(b.length,n.length)))})).sort((a,b)=>a.d-b.d);
 return L[0].d>.34?{i:null,sur:false}:{i:L[0].i,sur:L[0].d<=.25&&L[1].d-L[0].d>=.12};
}
const lettres=s=>mots(s).join(''),sansPseudo=s=>String(s||'').replace(/\(.*$/,'');
// Équipe du site à partir du nom écrit dans le jeu, réglé dans Suivi. À l'écran, le pseudo du joueur suit entre parenthèses.
export function trouverEquipe(E,s,flou){
 const x=lettres(sansPseudo(s));if(!x)return'';
 const L=Object.keys(E.t).map(t=>({t,n:lettres(reglage(E,t).nom)})).filter(y=>y.n),e=L.find(y=>y.n===x);if(e||!flou)return e?.t||'';
 const p=L.map(y=>({t:y.t,d:distance(x,y.n)/Math.max(x.length,y.n.length)})).sort((a,b)=>a.d-b.d)[0];return p?.d<=.25?p.t:'';
}
export function trouverCourse(s,connues={}){
 const x=lettres(s);if(!x)return'';const L=[...COURSES.map(c=>[String(c[0]),lettres(c[1])]),...Object.entries(connues).map(([i,c])=>[i,lettres(c.n)])];
 const e=L.find(c=>c[1]===x);if(e)return e[0];
 const p=L.map(([i,n])=>[i,distance(x,n)/Math.max(x.length,n.length)]).sort((a,b)=>a[1]-b[1])[0];return p[1]<=.2?p[0]:'';
}

// Export du jeu : un classeur Excel au format XML, une feuille par classement.
const entites=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(n)).replace(/&amp;/g,'&');
export function lireExport(xml,fichier=''){
 if(!/<Workbook\b/.test(xml))no(T`${fichier} n’est pas un export de résultats du jeu.`);
 const F=[...xml.matchAll(/<Worksheet\b[^>]*?ss:Name\s*=\s*"([^"]*)"[^>]*>([\s\S]*?)<\/Worksheet>/g)].map(([,n,c])=>({n,L:[...c.matchAll(/<Row\b[^>]*>([\s\S]*?)<\/Row>/g)].map(r=>[...r[1].matchAll(/<Data\b[^>]*>([\s\S]*?)<\/Data>/g)].map(d=>{const t=d[1].match(/^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/);return(t?t[1]:entites(d[1])).trim()}))}));
 // Les feuilles sont reconnues à leur nom, ou à leur place si le jeu est dans une autre langue.
 const feuille=(re,k)=>F.find(f=>re.test(f.n))||(F.some(f=>/^(stage|general|points|mountain)/i.test(f.n))?null:F[k]),r={};
 for(const [q,re,k,col] of[['e',/^stage/i,0,3],['g',/^general/i,1,3],['p',/^points/i,2,4],['m',/^mountain/i,3,4]]){
  const l=(feuille(re,k)?.L||[]).filter(x=>/^\d+$/.test(x[0])&&x[1]).map(x=>({n:x[1],q:x[2]||'',v:x[col]||''}));if(l.length)r[q]=l;
 }
 if(!Object.keys(r).length)no(T`${fichier} ne contient aucun classement.`);
 // « La Vuelta: Stage results after stage 21/21: Granada > Granada »
 const titre=F.map(f=>f.L[0]?.[0]||'').find(t=>t.includes(':'))||'',m=titre.match(/^(.*?)\s*:.*?(\d+)\s*\/\s*(\d+)(?:\s*:\s*(.*))?$/),f=fichier.match(/^(.*?)_Stage(\d+)/i);
 return{nom:m?.[1]||titre.split(':')[0]||f?.[1].replace(/_/g,' ')||fichier.replace(/\.\w+$/,'').replace(/_/g,' '),etape:+(m?.[2]||f?.[2]||1),nb:+(m?.[3]||0),ti:m?.[4]||'',r};
}

// Brouillon à vérifier avant l'enregistrement : {course, n, k, nb, etape, ti, x, r {classement: [{i, n, q équipe lue, v}]}, capture}.
export function brouillon(lu,U){
 const course=trouverCourse(lu.nom,U?.c),b={course,n:lu.nom,...fiche(course,U),etape:lu.etape||0,ti:lu.ti||'',x:false,r:{},capture:!!lu.capture};
 if(lu.nb>1)b.nb=lu.nb;if(!b.k)b.k=lu.nb>1?'TB':'CB';
 for(const [q,l] of Object.entries(lu.r))b.r[q]=l.map(x=>{const d=lu.capture?deviner(x.n):{i:trouver(x.n),sur:true};return{...x,i:d.i,doute:!!d.i&&!d.sur}});
 return ajuster(b,lu.type);
}
export const fiche=(id,U)=>{const c=U?.c?.[id],b=COURSES.find(x=>String(x[0])===id);return c?{n:c.n,k:c.k,nb:c.nb}:b?{n:b[1],k:b[2],nb:b[3]}:{}};
// Une classique n'a qu'un classement, rangé dans « e ». Les cinq premiers dans la même équipe : sans doute un chrono par équipes.
export function ajuster(b){
 if(classique(b.k)){b.nb=1;b.etape=1;b.x=false;const l=b.r.e||b.r.g;b.r=l?{e:l}:{}}
 else if(b.x===false&&b.r.e?.length>5&&lettres(sansPseudo(b.r.e[0].q))&&b.r.e.slice(0,5).every(x=>lettres(sansPseudo(x.q))===lettres(sansPseudo(b.r.e[0].q))))b.x=true;
 return b;
}
// Classements qui rapportent des points ce jour-là.
export const utiles=b=>classique(b.k)?['e']:b.etape===b.nb?['e','g','p','m']:['e'];
export const TITRES={e:T`Étape`,g:T`Général`,p:T`Points`,m:T`Montagne`};
// Ce qui bloque l'enregistrement (err) et ce qu'il faut savoir (info).
export function verifier(b,E,U){
 const err=[],info=[],U1=utiles(b),qs=Object.keys(b.r).filter(q=>b.r[q].some(x=>x.i||x.n));
 if(!b.course)err.push(T`Choisis la course.`);if(!b.n.trim())err.push(T`Écris le nom de la course.`);
 if(!Number.isInteger(b.nb)||b.nb<1||b.nb>30)err.push(T`Le nombre d’étapes n’est pas bon.`);
 else if(!Number.isInteger(b.etape)||b.etape<1||b.etape>b.nb)err.push(T`Le numéro d’étape doit aller de 1 à ${b.nb}.`);
 if(!qs.length)err.push(T`Aucun classement à enregistrer.`);
 for(const q of qs){
  const n=places(b.k,q),haut=b.r[q].slice(0,n),vus=new Set,nom=classique(b.k)?T`Classement`:TITRES[q];
  if(U1.includes(q)){const m=haut.map((x,k)=>x.i?0:k+1).filter(Boolean);if(m.length)err.push(T`${nom} : coureur à préciser, place ${m.join(', ')}.`);if(haut.length<n)info.push(T`${nom} : ${haut.length} places remplies sur ${n}.`)}
  for(const x of b.r[q])if(x.i){if(vus.has(x.i)){err.push(T`${nom} : ${parId.get(x.i)[1]} est classé deux fois.`);break}vus.add(x.i)}
 }
 const doutes=U1.flatMap(q=>(b.r[q]||[]).slice(0,places(b.k,q))).filter(x=>x.doute).length;if(doutes)info.push(doutes>1?T`${doutes} noms lus avec un doute : vérifie-les.`:T`1 nom lu avec un doute : vérifie-le.`);
 for(const q of U1)if(!qs.includes(q)&&!U?.c?.[b.course]?.e?.[b.etape]?.q?.includes(q))info.push(T`Il manque le classement : ${TITRES[q]}.`);
 const t=equipesDe(b,E);
 if(b.x&&b.r.e){const n=equipesChrono({i:b.r.e.map(x=>x.i||'?')},t).length,m=places(b.k,'e');if(n<m)info.push(T`Chrono par équipes : ${n} équipes trouvées, il en faut ${m} pour tous les points. L’export du jeu contient tous les coureurs.`)}
 const ici=Object.entries(t).filter(([i,x])=>x&&E.r[i]&&E.r[i][0]!==x).length,sans=new Set(U1.flatMap(q=>(b.r[q]||[]).slice(0,places(b.k,q))).filter(x=>x.i&&!t[x.i]).map(x=>x.i)).size;
 if(ici)info.push(ici>1?T`${ici} coureurs courent ici pour une autre équipe que celle du site. L’équipe du résultat est gardée.`:T`1 coureur court ici pour une autre équipe que celle du site. L’équipe du résultat est gardée.`);
 if(sans)info.push(sans>1?T`${sans} coureurs classés sans équipe connue : leurs points ne comptent pour aucune équipe.`:T`1 coureur classé sans équipe connue : ses points ne comptent pour aucune équipe.`);
 const deja=U?.c?.[b.course]?.e?.[b.etape]?.q;if(deja&&qs.some(q=>deja.includes(q)))info.push(classique(b.k)?T`Cette course a déjà un résultat : il sera remplacé.`:T`Cette étape a déjà un résultat : il sera remplacé.`);
 return{err,info};
}
// Équipe de chaque coureur pendant la course : celle écrite dans le résultat, sinon celle du site.
export function equipesDe(b,E){
 const t={},vu=new Map;for(const l of Object.values(b.r))for(const x of l)if(x.i&&!t[x.i]){if(!vu.has(x.q))vu.set(x.q,trouverEquipe(E,x.q,b.capture));t[x.i]=vu.get(x.q)||(E.r[x.i]?.[0]??'')}
 return t;
}
export const idAutre=n=>'x-'+mots(n).join('-').slice(0,60);
// Ajoute un brouillon vérifié à une course (ou null si elle est nouvelle). Une capture ne remplace que les classements qu'elle contient.
export function poser(C,b,E,now){
 const e=C?.e?.[b.etape],r={};
 for(const [q,l] of Object.entries(b.r)){
  let L=l.filter(x=>x.i||x.n);
  // Après les places qui rapportent, un nom illisible sur une capture arrête la liste plutôt que d'enregistrer un nom faux.
  if(b.capture){const k=L.findIndex((x,j)=>j>=places(b.k,q)&&(!x.i||x.doute));if(k>=0)L=L.slice(0,k)}
  if(L.length)r[q]={i:L.map(x=>x.i||'?'+x.n.slice(0,60)),v:L.map(x=>x.v||'')};
 }
 return{n:b.n.trim(),k:b.k,nb:b.nb,at:now,t:{...C?.t,...Object.fromEntries(Object.entries(equipesDe(b,E)).filter(([,x])=>x))},e:{...C?.e,[b.etape]:{ti:b.ti||e?.ti||'',x:b.r.e?b.x:!!e?.x,at:now,r:{...e?.r,...r},o:Object.fromEntries(Object.entries(e?.o||{}).filter(([q])=>!r[q]))}}};
}
// q garde la liste des classements présents : la page sait ce qui manque sans lire tout le détail.
export function resumer(C){
 const e={},f={},haut=(q,r)=>r[q].i.slice(0,places(C.k,q)),t={};
 for(const [n,x] of Object.entries(C.e)){
  e[n]={i:x.r.e&&!x.x?haut('e',x.r):[],x:!!x.x,q:Object.keys(x.r).sort(),...(x.x&&x.r.e?{y:equipesChrono(x.r.e,C.t).slice(0,places(C.k,'e')).map(y=>y.t)}:{})};
  if(+n===C.nb&&!classique(C.k))for(const q of['g','p','m'])if(x.r[q])f[q]=haut(q,x.r);
 }
 for(const i of[...Object.values(e).flatMap(x=>x.i),...Object.values(f).flat()])if(C.t[i])t[i]=C.t[i];
 return{n:C.n,k:C.k,nb:C.nb,at:C.at,e,f,t};
}
export function oter(C,etape){
 if(!C?.e?.[etape])no(T`Ce résultat n’existe plus.`);const e={...C.e};delete e[etape];return Object.keys(e).length?{...C,e}:null;
}
