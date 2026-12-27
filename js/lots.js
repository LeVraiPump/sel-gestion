// Longues listes : les lignes sont rangées par lots, chacun dans son propre tableau. Le navigateur ne met en forme que les lots proches de l'écran
// (content-visibility, dans style.css). Toutes les lignes restent dans la page : la recherche du navigateur les trouve.
const TAILLE=25;
// boite = élément qui reçoit les lots. haut = hauteur d'une ligne, pour garder la place des lots pas encore mis en forme.
export function lots(boite,haut){
 const L=[];let cols='';boite.classList.add('lots');
 const compter=n=>{
  while(L.length>n)L.pop().div.remove();
  while(L.length<n){const div=document.createElement('div');div.className='lot';div.innerHTML=`<table><colgroup>${cols}</colgroup><tbody></tbody></table>`;boite.append(div);L.push({div,corps:div.querySelector('tbody'),h:0,html:null})}
 };
 const place=(l,h)=>{if(l.h!==h){l.h=h;l.div.style.containIntrinsicSize=`auto ${h}px`}};
 return{
  // Largeurs des colonnes, les mêmes dans tous les lots. min = largeur minimum de la liste.
  colonnes(html,min){if(cols!==html){cols=html;for(const g of boite.querySelectorAll('colgroup'))g.innerHTML=html}if(min)boite.style.minWidth=min+'px'},
  // Lignes déjà créées : seules celles qui ont changé de place sont déplacées.
  poser(lignes){
   compter(Math.ceil(lignes.length/TAILLE));
   L.forEach((l,k)=>{
    const R=lignes.slice(k*TAILLE,(k+1)*TAILLE);let c=l.corps.firstElementChild;
    for(const w of R){if(c===w){c=c.nextElementSibling;continue}if(c&&c.nextElementSibling===w){c.remove();c=w.nextElementSibling;continue}l.corps.insertBefore(w,c)}
    while(c){const n=c.nextElementSibling;c.remove();c=n}
    place(l,R.length*haut);
   });
  },
  // Lignes en HTML, un lot par groupe : [{html, h: hauteur}]. Un groupe qui n'a pas changé n'est pas refait.
  ecrire(G){compter(G.length);G.forEach((g,k)=>{const l=L[k];if(l.html!==g.html)l.corps.innerHTML=l.html=g.html;place(l,g.h)})}
 };
}
