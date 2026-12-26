import {$,say} from './commun.js';
import './coureurs.js';
import {effectifs,auClic} from './effectifs.js';
import * as base from './base.js';
const VUES={'#coureurs':['v0','n0'],'#effectifs':['v2','n2'],'#suivi':['v1','n1']};
function vue(){const h=VUES[location.hash]?location.hash:'#coureurs';for(const [k,[v,n]] of Object.entries(VUES)){$(v).hidden=k!==h;$(n).toggleAttribute('aria-current',k===h)}$('toast').hidden=true}
addEventListener('hashchange',vue);vue();
if(!base.pret){$('v2msg').textContent='Les effectifs seront bientôt en ligne.';$('a-attente').textContent='L’espace admin sera bientôt en ligne.'}
else{
 const lent=setTimeout(()=>{$('v2msg').textContent='Les données tardent à arriver. Vérifie ta connexion.'},10000);
 let P=null,admin=false;
 // Document public enregistré avant l'ajout des budgets : le premier admin connecté le complète.
 const completer=()=>{if(admin&&P&&!P.b)base.agir(E=>({E})).catch(()=>{})};
 base.suivrePublic(p=>{clearTimeout(lent);effectifs(P=p);completer();if(!p)$('v2msg').textContent='Les effectifs seront bientôt en ligne.'},()=>{clearTimeout(lent);$('v2msg').textContent='Les effectifs ne sont pas accessibles pour le moment. Recharge la page.'});
 const [{afficherAcces},suivi]=await Promise.all([import('./acces.js'),import('./suivi.js')]);
 let avant='';
 base.session(s=>{
  const cle=JSON.stringify(s);if(cle===avant)return;avant=cle;
  $('a-attente').hidden=true;afficherAcces(s);const ok=admin=s.etat==='admin';say('');completer();
  if(ok)suivi.ouvrir(s);else suivi.fermer();
  auClic(ok?r=>{location.hash='suivi';vue();suivi.viser(r)}:null);
 },()=>say('La connexion aux données partagées est coupée. Recharge la page.',1));
}
