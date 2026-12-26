// Connexion des admins : Google, ou adresse e-mail et mot de passe.
import {$,say} from './commun.js';
import * as base from './base.js';
const MSG={'auth/invalid-credential':'Adresse ou mot de passe incorrect.','auth/wrong-password':'Adresse ou mot de passe incorrect.','auth/user-not-found':'Adresse ou mot de passe incorrect.','auth/invalid-email':'Cette adresse e-mail n’est pas valide.','auth/missing-email':'Indique ton adresse e-mail.','auth/missing-password':'Indique ton mot de passe.','auth/weak-password':'Choisis un mot de passe d’au moins 6 caractères.','auth/password-does-not-meet-requirements':'Ce mot de passe est trop simple.','auth/email-already-in-use':'Un compte existe déjà avec cette adresse : connecte-toi, ou choisis « Mot de passe oublié ».','auth/too-many-requests':'Trop d’essais. Attends quelques minutes.','auth/popup-blocked':'Le navigateur a bloqué la fenêtre Google. Autorise les fenêtres pour ce site, puis réessaie.','auth/network-request-failed':'Pas de connexion à Internet.','auth/unauthorized-domain':'Ce site n’est pas encore dans les domaines autorisés de Firebase Authentication.','auth/operation-not-allowed':'Ce mode de connexion n’est pas activé dans Firebase Authentication.','auth/user-disabled':'Ce compte est désactivé.'};
const faire=async(b,fn,ok)=>{
 b.disabled=true;say('');
 try{const m=await fn();if(ok||m)say(ok||m)}
 catch(e){if(!['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(e?.code))say(MSG[e?.code]||'Connexion impossible pour le moment. Réessaie dans un instant.',1)}
 finally{b.disabled=false}
};
export function afficherAcces({etat,mail}){
 for(const k of['dehors','verifier','refuse'])$('a-'+k).hidden=etat!==k;
 for(const s of document.querySelectorAll('.monmail'))s.textContent=mail||'';
 $('compte').hidden=etat==='dehors';
}
const mail=()=>$('a-mail').value.trim(),mdp=()=>$('a-mdp').value;
$('a-google').addEventListener('click',e=>faire(e.currentTarget,async()=>{await base.google()}));
$('a-form').addEventListener('submit',e=>{e.preventDefault();faire($('a-entrer'),async()=>{await base.entrer(mail(),mdp());$('a-mdp').value=''})});
$('a-creer').addEventListener('click',e=>{if($('a-form').reportValidity())faire(e.currentTarget,async()=>{await base.creer(mail(),mdp());$('a-mdp').value=''})});
$('a-oublie').addEventListener('click',e=>faire(e.currentTarget,()=>base.oublie(mail()),'Si un compte existe avec cette adresse, un e-mail vient de partir.'));
$('a-renvoyer').addEventListener('click',e=>faire(e.currentTarget,()=>base.renvoyer(),'E-mail renvoyé. Pense à regarder dans les indésirables.'));
$('a-verifie').addEventListener('click',e=>faire(e.currentTarget,async()=>await base.verifier()?'':'Adresse pas encore confirmée : clique sur le lien reçu par e-mail.'));
for(const b of document.querySelectorAll('.sortir'))b.addEventListener('click',()=>faire(b,()=>base.sortir()));
