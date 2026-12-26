import {COUREURS} from './donnees.js';
export const NOTES=[['PLA','Plaine'],['MON','Montagne'],['MM','Moy. montagne'],['VAL','Vallon'],['CLM','Chrono'],['PRL','Prologue'],['PAV','Pavés'],['SPR','Sprint'],['ACC','Accélération'],['DES','Descente'],['BAR','Baroudeur'],['END','Endurance'],['RES','Résistance'],['REC','Récupération']];
export const PROFILS={Grimpeur:{MON:75},Puncheur:{VAL:75,ACC:73,RES:73},Sprinteur:{SPR:76,ACC:75},Pavés:{PAV:75},CLM:{CLM:75},Rouleur:{PLA:75},'Courses par étapes':{MON:76,MM:76,CLM:69,REC:70}};
export const $=i=>document.getElementById(i);
export const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
export const plain=s=>s.toLowerCase().replace(/ø/g,'o').replace(/æ/g,'ae').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export const eur=v=>v.toLocaleString('fr-FR')+' €';
export const parId=new Map(COUREURS.map(r=>[String(r[0]),r]));
export const nom=i=>parId.get(String(i))?.[1]||String(i);
export const lettre=v=>'EDCBA'[v-1];
export const teinte=v=>v>=78?'c':v>=75?'b':v>=70?'a':'';
export const pastille=v=>`<span class="f f${v}">${lettre(v)}</span>`;

let tt;
export function say(m,e){
 const M=$('msg'),b=$('toast');M.textContent=m;M.className=e?'err':'';clearTimeout(tt);
 const y=M.getBoundingClientRect();b.hidden=!m||(y.height>0&&y.top>=0&&y.bottom<=innerHeight);
 if(!b.hidden){b.textContent=m;b.className=e?'err':'';tt=setTimeout(()=>b.hidden=true,7000)}
}
// Grille à en-tête collant : le corps défile nativement, l'en-tête suit en CSS (scroll-timeline) ou, à défaut, par script.
export function grille(corps,table,entete){
 const css=CSS.supports('timeline-scope','--x'),suivre=()=>{table.style.transform=`translateX(${-corps.scrollLeft}px)`};
 if(!css)corps.addEventListener('scroll',suivre,{passive:true});
 const R=new ResizeObserver(()=>{table.style.setProperty('--max',corps.scrollWidth-corps.clientWidth);if(!css)suivre()});R.observe(corps);R.observe(corps.firstElementChild);
 entete.addEventListener('focusin',e=>{const b=e.target.getBoundingClientRect(),w=corps.getBoundingClientRect();if(b.left<w.left)corps.scrollLeft-=w.left-b.left;else if(b.right>w.right)corps.scrollLeft+=b.right-w.right});
 corps.closest('.grid').querySelector('.head').addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();corps.scrollLeft+=e.deltaX}},{passive:false});
}
