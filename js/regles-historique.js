// Historique public : ce que tout le monde lit des mouvements, sans affichage ni base de données.
// profils/historique garde {c: true une fois complet, m: {mouvement: version publique}}. Ni auteur, ni adresse, ni changement de budget. Un mouvement annulé en sort.
import {deReglage} from './regles-equipes.js';
import {SAISON,phase,total,salaires,finEnchere} from './regles-encheres.js';
// Mêmes clés que dans mouvements (js/regles.js). o = dernière mise de chaque équipe, pour une enchère.
const CLES=['k','r','f','t','fn','tn','s','p','e','r2','s2','e2','o','at'];
export const publier=l=>deReglage(l)||l.x?null:Object.fromEntries(CLES.filter(k=>l[k]!==undefined).map(k=>[k,l[k]]));
// Enchères closes, et contrat de chaque coureur fixé : l'onglet Enchères se cache aux joueurs, et le détail passe dans l'historique.
export const terminees=(X,now)=>!!X?.at&&!X.on&&Object.values(X.l).every(l=>phase(l,now)==='fini');
// Du plus récent au plus ancien. Une enchère finie que personne n'a encore versée dans les effectifs y est déjà.
export function visibles(H,X,now){
 const fini=terminees(X,now),L=Object.entries(H).map(([id,l])=>({...l,id})).filter(l=>l.k!=='enchere'||!X?.at||fini||l.at<X.at);
 if(fini)for(const [r,l] of Object.entries(X.l))if(!L.some(x=>x.k==='enchere'&&x.r===r&&x.at===finEnchere(l)))L.push({id:'x'+r,k:'enchere',r,f:'',t:l.t,s:l.s||SAISON,p:total(r,l),e:salaires(r,l.s),o:l.p||{},at:finEnchere(l)});
 return L.sort((a,b)=>b.at-a.at);
}
