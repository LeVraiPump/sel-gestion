// Exécute une commande d'admin, une à la fois, et affiche son résultat.
import {say} from './commun.js';
import {T} from './langue.js';
import {Refus} from './regles.js';
let busy=false;
export async function faire(fn,ok){
 if(busy)return false;busy=true;
 try{say(await fn()||ok);return true}
 catch(e){say(e instanceof Refus?e.message:e?.code==='permission-denied'?T`Refusé par Firebase : vérifie que les dernières règles de sécurité y sont publiées.`:T`Action impossible pour le moment. Vérifie ta connexion, puis réessaie.`,1);return false}
 finally{busy=false}
}
