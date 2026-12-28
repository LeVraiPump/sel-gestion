// Start list dessinée en une grande image, à coller sur Discord. Toujours en couleurs claires, même si le site est en sombre.
import {nom} from './commun.js';
import {T} from './langue.js';
import {club} from './regles.js';
import {maillot} from './maillots.js';
import {drapeau} from './drapeaux.js';
import {paysDe,rangPays,SAISON_UCI} from './regles-uci.js';
const NOIR='#14141a',JAUNE='#ffcb1f',GRIS='#ececf1',CARTE=552,MARGE=44,ESPACE=24,TETE=212,BANDEAU=88,LIGNE=54;
// Lit dans le style du site ce qu'un élément affiche : image de fond, couleurs.
function lire(html,f){const d=document.createElement('div');d.style.cssText='position:absolute;visibility:hidden;color-scheme:light';d.innerHTML=html;document.body.append(d);try{return f(getComputedStyle(d.firstElementChild))}finally{d.remove()}}
const fond=s=>s.backgroundImage.replace(/^url\("?|"?\)$/g,'');
async function charger(u){const g=new Image;g.src=u;await g.decode();return g}
// Firefox ne dessine un SVG que s'il a une taille.
const charte=t=>charger('data:image/svg+xml,'+encodeURIComponent(decodeURIComponent(lire(maillot(t),fond).replace(/^[^,]*,/,'')).replace('<svg ','<svg width="424" height="432" ')));
// L = équipes et dossards, infos = {n nom de la course, k catégorie, badge son étiquette, d dates et étapes}. Renvoie un PNG.
export async function dessiner(E,L,infos){
 const cols=L.length<=4?2:L.length<=9?3:4,rangs=Array.from({length:Math.ceil(L.length/cols)},(_,r)=>L.slice(r*cols,r*cols+cols)),hauteur=r=>BANDEAU+20+LIGNE*Math.max(...r.map(x=>x.c.length));
 const texte=[infos.n,infos.d,...L.flatMap(x=>[club(E,x.t),E.t[x.t].n,...x.c.map(y=>nom(y.i))])].join('');
 const [drapeaux,...tenues]=await Promise.all([charger(lire(drapeau('fr'),fond)),...L.map(x=>charte(x.t)),...[500,700,800,900].map(p=>document.fonts.load(p+' 30px Archivo',texte))]);
 const c=document.createElement('canvas'),x=c.getContext('2d');c.width=MARGE*2+cols*CARTE+(cols-1)*ESPACE;c.height=TETE+MARGE*2+rangs.reduce((a,r)=>a+hauteur(r),0)+ESPACE*(rangs.length-1);
 // Écrit sur une ligne, en plus petit si la place manque. Renvoie la largeur prise.
 const ecrire=(t,X,Y,taille,poids,couleur,place=1e4,cote='left')=>{let k=taille;do x.font=`${poids} ${k}px Archivo, Arial, sans-serif`;while(x.measureText(t).width>place&&--k>12);x.fillStyle=couleur;x.textAlign=cote;x.textBaseline='middle';x.fillText(t,X,Y);return x.measureText(t).width};
 const bloc=(couleur,...r)=>{x.fillStyle=couleur;x.fillRect(...r)};
 bloc('#fff',0,0,c.width,c.height);bloc(JAUNE,0,0,c.width,TETE);
 const droite=c.width-MARGE,marque=Math.max(ecrire('Saisons en Ligne',droite,62,38,900,NOIR,1e4,'right'),ecrire(T`Saison ${SAISON_UCI}`,droite,108,30,700,NOIR,1e4,'right')),place=c.width-MARGE*2-marque-50;
 const [k,kt]=lire(infos.badge,s=>[s.backgroundColor,s.color]),cat=infos.k;
 x.font='800 28px Archivo, Arial, sans-serif';const l=x.measureText(cat).width+32;bloc(k,MARGE,26,l,44);ecrire(cat,MARGE+16,49,28,800,kt);ecrire(T`Start list`,MARGE+l+20,49,30,800,NOIR);
 ecrire(infos.n,MARGE,112,70,900,NOIR,place);ecrire(infos.d,MARGE,176,32,700,NOIR,c.width-MARGE*2);
 let Y=TETE+MARGE,q=0;
 for(const r of rangs){
  const h=hauteur(r);r.forEach(({t,c:C},i)=>{
   const X=MARGE+i*(CARTE+ESPACE),g=tenues[q++];bloc(GRIS,X,Y,CARTE,h);
   x.save();x.beginPath();x.rect(X,Y+BANDEAU,CARTE,h-BANDEAU);x.clip();x.globalAlpha=.25;x.drawImage(g,X+CARTE-236,Y+h-216,224,228);x.restore();
   bloc(NOIR,X,Y,CARTE,BANDEAU);x.drawImage(g,X+16,Y+14,59,60);
   const e=club(E,t),m=E.t[t].n;if(m&&m!==e){ecrire(e,X+90,Y+32,32,800,'#fff',CARTE-106);ecrire(m,X+90,Y+66,24,500,'#fff',CARTE-106)}else ecrire(e,X+90,Y+46,32,800,'#fff',CARTE-106);
   C.forEach(({i:id,d},n)=>{const y=Y+BANDEAU+10+LIGNE*n+LIGNE/2,p=paysDe(id);ecrire(String(d),X+20,y+1,31,800,NOIR);if(p){bloc('#0003',X+91,y-17,46,35);x.drawImage(drapeaux,rangPays(p)*48,0,48,36,X+92,y-16,44,33)}ecrire(nom(id),X+152,y+1,32,700,NOIR,CARTE-166)});
  });Y+=h+ESPACE;
 }
 return new Promise((ok,ko)=>c.toBlob(b=>b?ok(b):ko(Error('image')),'image/png'));
}
