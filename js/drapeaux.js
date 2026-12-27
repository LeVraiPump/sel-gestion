// Pays des coureurs : nom dans la langue du site et drapeau, dessiné à partir de drapeaux.png.
import {esc} from './commun.js';
import {LOC} from './langue.js';
import {paysDe,rangPays} from './regles-uci.js';
const NOMS=new Intl.DisplayNames(LOC,{type:'region'});
export const nomPays=p=>p?NOMS.of(p.toUpperCase()):'';
export const drapeau=p=>p?`<i class="drap" style="--d:${rangPays(p)}" role="img" aria-label="${esc(nomPays(p))}" title="${esc(nomPays(p))}"></i>`:'';
export const drapeauDe=i=>drapeau(paysDe(i));
