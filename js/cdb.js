// Lecture et modification d'une base .cdb de Pro Cycling Manager, dans le navigateur, sans rien envoyer.
// Fichier : FFFFFFFF, taille décompressée, taille compressée, puis données zlib. Une fois décompressé, ce sont des blocs emboîtés :
//  AAAAAAAA, taille du bloc entier, type, 0, nom présent (0 ou 1), [longueur, nom complété à 4 octets], BBBBBBBB, contenu, CCCCCCCC.
//  0 racine > 1 tables > 10 table > 12 colonnes > 20 colonne > 21 type (2 = texte), 22 valeurs (pour un texte : sa longueur, zéro final compris), 23 textes à la suite.
// On ne réécrit que les colonnes demandées : tous les autres octets restent ceux du fichier d'origine.
import {Refus} from './regles.js';
const no=()=>{throw new Refus('Ce fichier n’est pas une base .cdb lisible.')};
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
// Retrouve une colonne : ses blocs, et la chaîne des blocs qui la contiennent, dont la taille change avec elle.
function colonne(d,table,nom){
 const v=vue(d),sous=(b,t,n)=>enfants(v,d,b).find(e=>e.t===t&&(!n||e.n===n))||no();
 const racine=bloc(v,d,0),tables=sous(racine,1),T=sous(tables,0x10,table),C=sous(T,0x12),c=sous(C,0x20,nom);
 return{v,lignes:v.getUint32(sous(T,0x11).c,true),type:v.getUint32(sous(c,0x21).c,true),val:sous(c,0x22),txt:enfants(v,d,c).find(e=>e.t===0x23),parents:[racine,tables,T,C,c]};
}
export function lire(d,table,nom){
 const {v,lignes,type,val,txt}=colonne(d,table,nom);if(val.f-4-val.c!==lignes*4)no();
 const L=Array.from({length:lignes},(_,i)=>v.getInt32(val.c+4*i,true));if(type===0)return L;if(type!==2||!txt)no();
 let p=txt.c+4;return L.map(l=>{const s=utf.decode(d.subarray(p,p+l)).split('\0')[0];p+=l;return s});
}
// Remplace les valeurs d'une colonne. Renvoie de nouvelles données ; celles reçues ne changent pas.
export function ecrire(d,table,nom,valeurs){
 const {lignes,type,val,txt,parents}=colonne(d,table,nom);if(valeurs.length!==lignes||val.f-4-val.c!==lignes*4)no();
 if(type===0){const N=d.slice(),w=vue(N);valeurs.forEach((x,i)=>w.setInt32(val.c+4*i,x,true));return N}
 if(type!==2||!txt)no();
 // Les textes inchangés gardent leurs octets d'origine.
 const avant=lire(d,table,nom),v=vue(d);let p=txt.c+4;
 const T=valeurs.map((s,i)=>{const l=v.getInt32(val.c+4*i,true),o=s===avant[i]?d.subarray(p,p+l):octetsDe.encode(s+'\0');p+=l;return o}),total=T.reduce((a,o)=>a+o.length,0);
 const taille=Math.ceil(total/4)*4,ecart=taille-(txt.f-4-txt.c-4),N=new Uint8Array(d.length+ecart),w=vue(N);
 N.set(d.subarray(0,txt.c));N.set(d.subarray(txt.f-4),txt.f-4+ecart);
 T.forEach((o,i)=>w.setInt32(val.c+4*i,o.length,true));w.setUint32(txt.c,total,true);p=txt.c+4;for(const o of T){N.set(o,p);p+=o.length}
 for(const b of[...parents,txt])w.setUint32(b.o+4,b.f-b.o+ecart,true);
 return N;
}
