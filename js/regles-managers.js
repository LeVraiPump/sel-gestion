// Managers titulaires, sans affichage ni base de données. Une équipe peut en avoir plusieurs : son nom de joueur (E.t[id].n) est fait de leurs pseudos.
// Compte : {mail, titulaire, t (équipe), p (pseudo)}. Seuls les pseudos deviennent publics, jamais l'adresse ni le nom du compte.
import {Refus,decouper} from './regles.js';
import {T} from './langue.js';
const no=m=>{throw new Refus(m)};
export const managersDe=(C,t)=>C.filter(c=>c.titulaire&&c.t===t);
// Un seul manager sans pseudo enregistré : c'est la partie du nom actuel qui n'appartient à personne d'autre.
export function pseudos(n,L){
 const connus=L.map(c=>c.p).filter(Boolean),reste=L.length-connus.length===1?decouper(n).filter(x=>!connus.includes(x)).join(' + '):'';
 return Object.fromEntries(L.map(c=>[c.mail,c.p||reste]));
}
export function pseudo(v){
 v=String(v).replace(/\+/g,' ').trim().replace(/\s+/g,' ').slice(0,40);
 if(v.includes('@'))no(T`Le pseudo est visible par tous : n’y mets pas d’adresse e-mail.`);return v;
}
// L = [[pseudo, pseudo d'avant]]. Les anciens gardent leur place, un nouveau va à la fin. Sans aucun pseudo, le nom ne change pas.
const nommer=(n,L)=>{const m=decouper(n),place=([p,a])=>{const k=m.indexOf(a||p);return k<0?m.length:k};return[...new Set(L.filter(x=>x[0]).sort((a,b)=>place(a)-place(b)).map(x=>x[0]))].join(' + ')||n};
const figer=(c,L,P)=>{for(const x of L)if(P[x.mail]&&!x.p)c[x.mail]={p:P[x.mail]}};
// Donne (t) ou retire (t vide) une équipe à un compte. Renvoie {E, c : champs à enregistrer dans chaque compte}.
export function attribuer(E,C,mail,t){
 if(t&&!E.t[t])no(T`Ce joueur a été retiré.`);const N=structuredClone(E),c={[mail]:t?{titulaire:true,t}:{titulaire:false,t:null}},moi=C.find(x=>x.mail===mail),avant=moi?.titulaire&&E.t[moi.t]?moi.t:'';
 if(avant===t)return{E:N,c};
 if(avant){const n=E.t[avant].n,L=managersDe(C,avant),P=pseudos(n,L);N.t[avant].n=nommer(n,L.filter(x=>x!==moi).map(x=>[P[x.mail]]))}
 if(t){const n=E.t[t].n,L=managersDe(C,t),P=pseudos(n,L);figer(c,L,P);N.t[t].n=nommer(n,[...L.map(x=>[P[x.mail]]),[moi?.p]])}
 return{E:N,c};
}
export function surnommer(E,C,mail,v){
 const p=pseudo(v),moi=C.find(x=>x.mail===mail),t=moi?.titulaire&&moi.t;if(!p||!E.t[t])no(T`Écris un pseudo.`);
 const N=structuredClone(E),n=E.t[t].n,L=managersDe(C,t);let P=pseudos(n,L);const a=P[mail];
 if(!a)P=pseudos(n,L.map(x=>x===moi?{...x,p}:x));
 const c={};figer(c,L.filter(x=>x!==moi),P);c[mail]={p};N.t[t].n=nommer(n,L.map(x=>x===moi?[p,a]:[P[x.mail]]));return{E:N,c};
}
