// Barre de la version d'essai : changer de personne et avancer le temps.
import {essai} from './firebase.js';
const {comptes}=globalThis.ESSAI,b=document.createElement('div');b.id='essai';
b.innerHTML=`<b>Essai</b><label>Je suis <select id="es-moi">${comptes.map(c=>`<option value="${c.mail}">${c.n}</option>`).join('')}<option value="">Visiteur sans compte</option></select></label><button data-h="1">+ 1 h</button><button data-h="24">+ 24 h</button><button id="es-vider" title="Les courses déjà présentes sont inventées">Vider les résultats inventés</button><button id="es-zero">Recommencer</button>`;
document.body.append(b);
const s=document.createElement('style');s.textContent='#essai{position:fixed;inset:auto 0 0;z-index:15;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:8px 14px;background:#17150c;color:#fff;font-size:14px}#essai label{display:flex;align-items:center;gap:6px}#essai select{width:auto}#essai select,#essai button{min-height:36px;padding:4px 10px;background:#fff;color:#17150c}body{padding-bottom:100px}#mise{scroll-margin-bottom:120px}#toast,.aller{bottom:110px!important}';
document.head.append(s);
const S=b.querySelector('select'),lire=()=>{S.value=essai.moi};lire();addEventListener('essai',lire);
S.addEventListener('change',()=>essai.choisir(S.value));
b.addEventListener('click',e=>{if(e.target.dataset.h)essai.avancer(+e.target.dataset.h);if(e.target.id==='es-vider')essai.vider();if(e.target.id==='es-zero')essai.recommencer()});
