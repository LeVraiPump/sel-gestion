import {$,say,reveler} from './commun.js';
import {T} from './langue.js';
import {situer} from './coureurs.js';
import {situerFiches} from './fiche-coureur.js';
import {effectifs,auClic} from './effectifs.js';
import {nommerCintres} from './maillots.js';
import {aHeure,avecGagnes,echeance,aSolder} from './regles-encheres.js';
import {depuisPublic,vuePublique} from './regles.js';
import {relier} from './suivis.js';
import {terminees} from './regles-historique.js';
import * as historique from './historique.js';
import * as base from './base.js';
import * as reglages from './config.js';
const VUES={'#coureurs':['v0','n0'],'#effectifs':['v2','n2'],'#encheres':['v3','n3'],'#calendrier':['v6','n6'],'#resultats':['v4','n4'],'#uci':['v5','n5'],'#fatigue':['v7','n7'],'#suivi':['v1','n1']};
// Absent des réglages des tests et de la version d'essai : l'onglet y est visible.
const resultatsOuverts=reglages.resultatsOuverts!==false;if(!resultatsOuverts)delete VUES['#resultats'];$('n4').hidden=!resultatsOuverts;
// Enchères toutes terminées : leur onglet ne reste visible que des admins (reserve), et la page d'accueil devient Effectifs.
let apres=()=>{},finies=false,reserve=false;
function vue(){
 const h=VUES[location.hash]&&!(reserve&&location.hash==='#encheres')?location.hash:finies?'#effectifs':'#encheres';for(const [k,[v,n]] of Object.entries(VUES)){$(v).hidden=k!==h;$(n).toggleAttribute('aria-current',k===h)}$('toast').hidden=true;
 // Un seul bloc de connexion, affiché dans l'onglet qui en a besoin.
 if(h==='#encheres')$('e-acces').append($('acces'));else if(h==='#fatigue')$('x-acces').append($('acces'));else $('v1').prepend($('acces'));
 for(const d of document.querySelectorAll('dialog[open]'))d.close();reveler();apres();
}
addEventListener('hashchange',vue);vue();
if(!base.pret){$('v2msg').textContent=T`Les effectifs seront bientôt en ligne.`;$('a-attente').textContent=T`L’espace admin sera bientôt en ligne.`;$('e-etat').textContent=T`Les enchères seront bientôt en ligne.`;$('k-etat').textContent=T`Le calendrier sera bientôt en ligne.`;$('r-etat').textContent=$('u-etat').textContent=T`Les résultats seront bientôt en ligne.`}
else{
 const lent=setTimeout(()=>{$('v2msg').textContent=$('e-etat').textContent=T`Les données tardent à arriver. Vérifie ta connexion.`},10000);
 // direct = données arrivées de Firebase, et non la copie gardée dans le navigateur : [effectifs, enchères].
 // brut = enchères enregistrées, X = les mêmes à l'heure qu'il est (ouverture et fermeture programmées).
 let P=null,X=null,brut=null,recues=false,direct=[false,false],admin=false,minuteur,verse=0;
 // Document public enregistré avant l'ajout des budgets ou des noms d'équipes : le premier admin connecté le complète.
 const completer=()=>{if(admin&&direct[0]&&P&&!(P.b&&P.e))base.agir(E=>({E})).catch(()=>{})};
 // Verse dans les effectifs les enchères terminées, et enregistre une ouverture ou une fermeture programmée dont l'heure est passée. En cas d'échec, nouvel essai au plus tôt une minute après.
 const verser=()=>{if(!admin||!direct[1]||!aSolder(X,base.horloge())&&X===brut||Date.now()<verse)return;verse=Date.now()+60000;base.agir(E=>({E})).then(()=>{verse=0},()=>{})};
 const cloturer=()=>{const f=terminees(X,base.horloge())&&!X.ouv,r=f&&!admin;if(f===finies&&r===reserve)return;finies=f;reserve=r;$('n3').hidden=r;vue()};
 const accueil=Promise.all([import('./acces.js'),import('./suivi.js'),import('./encheres.js'),import('./encheres-admin.js'),import('./managers.js'),import('./resultats.js'),import('./uci.js'),import('./calendrier.js'),import('./fatigue.js')]);
 const montrer=async()=>{
  const n=base.horloge();X=aHeure(brut,n);const E=P&&depuisPublic(P);const V=E&&avecGagnes(E,X,n);situerFiches(V);effectifs(E&&X?vuePublique(V):P,terminees(X,n)?X.dettes||{}:null);situer(V,X);historique.etat(V,X);cloturer();if(E)nommerCintres(E);
  const [,suivi,ench,panneau,,resultats,uci,,fatigue]=await accueil;fatigue.etat(V);resultats.etat(V);uci.etat(V);ench.donnees(P,X,recues,direct[1]);panneau.etat(E,X);suivi.encheres(X);verser();
  // Rien n'arrive du serveur quand un délai se termine : l'écran se met à jour tout seul à l'heure dite.
  clearTimeout(minuteur);const d=echeance(X,n)-base.horloge();minuteur=setTimeout(montrer,Math.min(Math.max(d+50,250),36e5));
 };
 base.regler().then(()=>{if(brut)montrer()});
 base.suivrePublic((p,d)=>{if(d)clearTimeout(lent);direct[0]=d;P=p;montrer();completer();if(!p)$('v2msg').textContent=$('e-etat').textContent=T`Les effectifs seront bientôt en ligne.`},()=>{clearTimeout(lent);$('v2msg').textContent=T`Les effectifs ne sont pas accessibles pour le moment. Recharge la page.`});
 // Refusé tant que les nouvelles règles ne sont pas publiées dans Firebase : le site marche alors comme avant les enchères.
 base.suivreEncheres((x,d)=>{brut=x;recues=true;direct[1]=d;montrer()},()=>{brut=null;recues=true;direct[1]=true;montrer()});
 // Pas d'await en dehors d'une fonction, ici ni dans aucun fichier de js/ : Safari bloque alors le chargement (tests/chargement.test.mjs).
 accueil.then(([{afficherAcces},suivi,ench,panneau,managers,resultats,uci,calendrier,fatigue])=>{
 fatigue.demarrer();
 // Illisibles tant que les nouvelles règles ne sont pas publiées dans Firebase : le reste du site continue.
 if(!resultatsOuverts)uci.donnees({c:{}});
 else base.suivreUci(u=>{resultats.donnees(u||{c:{}});uci.donnees(u||{c:{}})},()=>{resultats.donnees(null);uci.donnees(null)});
 base.suivreCalendrier(calendrier.donnees,()=>calendrier.donnees(undefined));
 apres=ench.chronos;vue();
 let avant='',compte=null,mail='';
 base.session(s=>{
  const cle=JSON.stringify(s);if(cle===avant)return;avant=cle;
  $('a-attente').hidden=true;afficherAcces(s);const ok=admin=s.etat==='admin';say('');completer();verser();cloturer();if(ok)base.completerHistorique().catch(()=>{});
  if(ok)suivi.ouvrir(s);else suivi.fermer();panneau.activer(ok);managers.activer(ok);resultats.activer(ok);calendrier.activer(ok);fatigue.activer(ok);
  const m=ok||s.etat==='refuse'?s.mail:'';if(m!==mail){mail=m;relier(m);compte?.();compte=null;ench.compte(m?{}:null);fatigue.compte(m?{}:null);if(m)compte=base.suivreCompte(m,c=>{ench.compte(c||{});fatigue.compte(c||{})})}
  auClic(ok?r=>{location.hash='suivi';vue();suivi.viser(r)}:null);
 },()=>say(T`La connexion aux données partagées est coupée. Recharge la page.`,1));
 }).catch(e=>{console.error(e);clearTimeout(lent);$('a-attente').textContent=$('e-etat').textContent=T`Le site ne s’est pas chargé en entier. Recharge la page.`});
}
