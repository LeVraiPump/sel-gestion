// Lecture et modification d'une base .cdb de Pro Cycling Manager, dans le navigateur, sans rien envoyer.
// Fichier : FFFFFFFF, taille décompressée, taille compressée, puis données zlib. Une fois décompressé, ce sont des blocs emboîtés :
//  AAAAAAAA, taille du bloc entier, type, 0, nom présent (0 ou 1), [longueur, nom complété à 4 octets], BBBBBBBB, contenu, CCCCCCCC.
//  0 racine > 1 tables > 10 table > 12 colonnes > 20 colonne > 21 type, 22 valeurs, 23 contenu des textes et des listes, à la suite.
//  Types : 0 entier, 1 décimal, 2 texte, 3 oui/non (un bit), 4 octet, 5 entier court, 10 liste de décimaux, 11 liste d'entiers. Pour un texte ou une liste, 22 donne la longueur (zéro final compris).
// On ne réécrit que ce qui est demandé : tous les autres octets restent ceux du fichier d'origine.
import {Refus} from './regles.js';
import {T as texte} from './langue.js';
const no=()=>{throw new Refus(texte`Ce fichier n’est pas une base .cdb lisible.`)};
const DEBUT=0xAAAAAAAA,CORPS=0xBBBBBBBB,FIN=0xCCCCCCCC,LISTE=0xDDDDDDDD;
const passer=async(o,flux)=>new Uint8Array(await new Response(new Blob([o]).stream().pipeThrough(flux)).arrayBuffer());
export async function ouvrir(octets){
 const v=new DataView(octets.buffer,octets.byteOffset,octets.byteLength);
 if(octets.length<20||v.getUint32(0,true)!==0xFFFFFFFF||v.getUint32(8,true)!==octets.length-12)no();
 let d;try{d=await passer(octets.subarray(12),new DecompressionStream('deflate'))}catch{no()}
 if(d.length!==v.getUint32(4,true))no();return d;
}
export async function fermer(d){
 const z=await passer(d,new CompressionStream('deflate')),o=new Uint8Array(12+z.length),v=new DataView(o.buffer);
 v.setUint32(0,0xFFFFFFFF,true);v.setUint32(4,d.length,true);v.setUint32(8,z.length,true);o.set(z,12);return o;
}
const vue=d=>new DataView(d.buffer,d.byteOffset,d.byteLength),utf=new TextDecoder,octetsDe=new TextEncoder;
// Un bloc : o début, f fin, t type, n nom, c début du contenu.
function bloc(v,d,o){
 const u=p=>v.getUint32(p,true);let p=o+20,n='';if(o+28>d.length||u(o)!==DEBUT)no();
 if(u(o+16)){const l=u(p);n=utf.decode(d.subarray(p+4,p+4+l)).split('\0')[0];p+=4+Math.ceil(l/4)*4}
 const f=o+u(o+4);if(f>d.length||u(p)!==CORPS||u(f-4)!==FIN)no();return{o,f,t:u(o+8),n,c:p+4};
}
function enfants(v,d,b){const L=[];let p=b.c;if(v.getUint32(p,true)===LISTE)p+=8;while(p<b.f-4&&v.getUint32(p,true)===DEBUT){const e=bloc(v,d,p);L.push(e);p=e.f}return L}
const sous=(v,d,b,t,n)=>enfants(v,d,b).find(e=>e.t===t&&(!n||e.n===n))||no();
function ouvrirTable(d,table){
 const v=vue(d),racine=bloc(v,d,0),tables=sous(v,d,racine,1),T=sous(v,d,tables,0x10,table),nb=sous(v,d,T,0x11);
 return{v,T,nb,C:sous(v,d,T,0x12),lignes:v.getUint32(nb.c,true),parents:[racine,tables,T]};
}
const detail=(v,d,c)=>({c,type:v.getUint32(sous(v,d,c,0x21).c,true),val:sous(v,d,c,0x22),txt:enfants(v,d,c).find(e=>e.t===0x23)});
function colonne(d,table,nom){const t=ouvrirTable(d,table);return{...t,...detail(t.v,d,sous(t.v,d,t.C,0x20,nom))}}
// Noms des colonnes de toutes les tables : [{table, lignes, colonnes}].
export function sommaire(d){
 const v=vue(d);return enfants(v,d,sous(v,d,bloc(v,d,0),1)).filter(T=>T.t===0x10).map(T=>({table:T.n,lignes:v.getUint32(sous(v,d,T,0x11).c,true),colonnes:enfants(v,d,sous(v,d,T,0x12)).filter(c=>c.t===0x20).map(c=>c.n)}));
}
const LONG=[2,10,11],unite=type=>type===2?1:4,quatre=n=>Math.ceil(n/4)*4;
// Longueurs et morceaux d'une colonne de textes ou de listes.
function morceaux({v,lignes,type,val,txt},d){
 if(val.f-4-val.c!==lignes*4)no();let p=txt?txt.c+4:0;
 return Array.from({length:lignes},(_,i)=>{const n=v.getInt32(val.c+4*i,true),l=n*unite(type);if(l&&!txt||n<0||txt&&p+l>txt.f-4)no();const o=d.subarray(p,p+l);p+=l;return o});
}
const coller=(L,total=L.reduce((a,o)=>a+o.length,0))=>{const o=new Uint8Array(quatre(total));let p=0;for(const x of L){o.set(x,p);p+=x.length}return o};
const entiers=L=>{const o=new Uint8Array(L.length*4),w=vue(o);L.forEach((x,i)=>w.setInt32(4*i,x,true));return o};
const contenu=L=>{const total=L.reduce((a,o)=>a+o.length,0);return coller([entiers([total]),...L])};
// Remplace le contenu de plusieurs blocs, et met à jour la taille de ceux qui les contiennent. L = [bloc, contenu, blocs parents].
function remplacer(d,L){
 L=[...L].sort((a,b)=>a[0].o-b[0].o);const E=new Map,N=new Uint8Array(d.length+L.reduce((a,[b,x])=>a+x.length-(b.f-4-b.c),0)),w=vue(N),nouveau=o=>o+L.reduce((a,[b,x])=>a+(b.c<o?x.length-(b.f-4-b.c):0),0);
 let p=0,q=0;for(const [b,x,parents] of L){N.set(d.subarray(p,b.c),q);q+=b.c-p;N.set(x,q);q+=x.length;p=b.f-4;for(const y of[...parents,b]){const e=E.get(y.o)||{b:y,n:0};e.n+=x.length-(b.f-4-b.c);E.set(y.o,e)}}
 N.set(d.subarray(p),q);for(const {b,n} of E.values())w.setUint32(nouveau(b.o)+4,b.f-b.o+n,true);
 return N;
}
export function lire(d,table,nom){
 const c=colonne(d,table,nom),{v,lignes,type,val}=c;
 if(type===0){if(val.f-4-val.c!==lignes*4)no();return Array.from({length:lignes},(_,i)=>v.getInt32(val.c+4*i,true))}
 if(type===2)return morceaux(c,d).map(o=>utf.decode(o).split('\0')[0]);
 if(type===11)return morceaux(c,d).map(o=>Array.from({length:o.length/4},(_,i)=>vue(o).getInt32(4*i,true)));
 return no();
}
// Remplace les valeurs d'une colonne. Renvoie de nouvelles données ; celles reçues ne changent pas.
export function ecrire(d,table,nom,valeurs){
 const c=colonne(d,table,nom),{type,val,txt,lignes}=c,P=[...c.parents,c.C,c.c];if(valeurs.length!==lignes)no();
 if(type===0)return remplacer(d,[[val,entiers(valeurs),P]]);
 if(type!==2&&type!==11||!txt)no();
 // Les textes inchangés gardent leurs octets d'origine.
 const avant=type===2&&lire(d,table,nom),M=morceaux(c,d),T=valeurs.map((x,i)=>type===11?entiers(x):x===avant[i]?M[i]:octetsDe.encode(x+'\0'));
 return remplacer(d,[[val,entiers(T.map(o=>o.length/unite(type))),P],[txt,contenu(T),P]]);
}
// Supprime des lignes entières : garder(i) dit si la ligne i reste.
export function retirer(d,table,garder){
 const t=ouvrirTable(d,table),{v,lignes}=t,I=Array.from({length:lignes},(_,i)=>i).filter(garder);if(I.length===lignes)return d;
 const L=[[t.nb,entiers([I.length]),t.parents]];
 for(const b of enfants(v,d,t.C)){
  if(b.t!==0x20)no();const c={v,lignes,...detail(v,d,b)},{type,val,txt}=c,P=[...t.parents,t.C,b],taille=val.f-4-val.c,o=d.subarray(val.c,val.f-4);
  if(LONG.includes(type)){const M=morceaux(c,d),T=I.map(i=>M[i]);L.push([val,entiers(T.map(x=>x.length/unite(type))),P]);if(txt)L.push([txt,contenu(T),P])}
  else if(type===3){if(taille<Math.ceil(lignes/8))no();const x=new Uint8Array(4*Math.ceil(I.length/32));I.forEach((i,k)=>{if(o[i>>3]>>(i&7)&1)x[k>>3]|=1<<(k&7)});L.push([val,x,P])}
  else{const u={0:4,1:4,4:1,5:2}[type];if(!u||taille!==quatre(lignes*u))no();L.push([val,coller(I.map(i=>o.subarray(i*u,i*u+u))),P])}
 }
 return remplacer(d,L);
}
// Remplace toutes les lignes d'une table. colonnes = {nom: valeurs}, une entrée pour chaque colonne : entiers ou listes d'entiers.
export function remplir(d,table,colonnes){
 const t=ouvrirTable(d,table),{v}=t,C=enfants(v,d,t.C).filter(b=>b.t===0x20),n=Object.values(colonnes)[0].length,L=[[t.nb,entiers([n]),t.parents]];
 if(C.length!==Object.keys(colonnes).length)no();
 for(const b of C){
  const X=colonnes[b.n],{type,val,txt}=detail(v,d,b),P=[...t.parents,t.C];if(X?.length!==n||type!==0&&type!==11)no();
  if(type===0){L.push([val,entiers(X),[...P,b]]);continue}
  const M=X.map(entiers),tailles=entiers(X.map(x=>x.length));
  if(txt)L.push([val,tailles,[...P,b]],[txt,contenu(M),[...P,b]]);
  // Une table vide n'a pas de bloc 23 : il est ajouté après le bloc 22.
  else L.push([b,joindre([d.subarray(b.c,val.o),nouveauBloc(0x22,tailles),nouveauBloc(0x23,contenu(M)),d.subarray(val.f,b.f-4)]),P]);
 }
 return remplacer(d,L);
}
const joindre=L=>{const o=new Uint8Array(L.reduce((a,x)=>a+x.length,0));let p=0;for(const x of L){o.set(x,p);p+=x.length}return o};
const nouveauBloc=(t,c)=>joindre([entiers([DEBUT,c.length+28,t,0,0,CORPS]),c,entiers([FIN])]);
