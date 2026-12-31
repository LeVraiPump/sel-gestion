// Courses entrées à la main avant d'exister dans la base du jeu, et leur IDrace depuis que le propriétaire les y a ajoutées (31 décembre 2026).
// Les documents Firebase peuvent encore contenir l'ancien identifiant : il est remplacé à chaque lecture, et disparaît quand le document est modifié. Rien n'est perdu.
import {paire} from './regles-fatigue.js';
export const RELIEES={'x-vuelta-al-tachira':'585','x-saudi-en-ligne-by-lechien':'576','x-bahrein-sprint-challenge':'305','x-trophee-d-abidjan':'320','x-tour-de-yorkshire':'165','x-vuelta-bantra':'58','x-tour-of-guyana':'261','x-renewi-tour':'334','x-memorial-ercole-baldini':'6','x-tour-du-lac-poyang':'588'};
const id=i=>Object.hasOwn(RELIEES,i)?RELIEES[i]:i,cles=o=>o&&Object.fromEntries(Object.entries(o).map(([i,x])=>[id(i),x])),uniques=L=>[...new Set(L.map(id))];
// Étapes, captures, mois et soirées suivent la course.
export const calendrier=C=>C&&{...C,c:cles(C.c),x:cles(C.x),m:C.m.map(m=>({...m,l:uniques(m.l)})),s:C.s.map(s=>({...s,l:s.l.map(x=>({...x,c:id(x.c)}))}))};
// Réglages du fichier fatigue : coûts et plafonds par course, chevauchements.
export const fatigue=F=>F&&{...F,...(F.c?{c:cles(F.c)}:{}),...(F.h?{h:[...new Set(F.h.map(x=>paire(...x.split('|').map(id))))]}:{})};
// Inscriptions d'une équipe : {coureur: [courses], ok: programmes terminés}.
export const inscriptions=I=>I&&Object.fromEntries(Object.entries(I).map(([i,L])=>[i,Array.isArray(L)?uniques(L):L]));
export const departs=cles;
