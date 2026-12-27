// Courses et mois de la saison 15, tirés du fichier de fatigue du propriétaire : saison de référence des tests.
import {mois,reprendre,VIDE} from '../js/regles-calendrier.js';
import {COURSES} from '../js/courses.js';
const S15=[
 [2,[302,'CB'],[98,'CB'],[31,'CB'],[404,'MAJ'],[403,'MAJ']],
 [2,[133,'TA',8],[139,'TA',7],[43,'CA'],[77,'MAJ'],[13,'CA'],[281,'CB',1,'Istrian Trophy']],
 [2,[11,'MAJ'],[12,'TA',7],[4,'MAJ'],[604,'CA'],[389,'TB',3]],
 [2,[167,'TB',11],[173,'CA'],[15,'CA'],[87,'MAJ']],
 [4,[44,'CA'],[135,'GT',21],[32,'CB'],[72,'CB']],
 [2,[599,'CB'],[552,'CB'],[74,'TA',8]],
 [4,[25,'TDF',21],[8,'TB',3],[348,'CA'],[186,'TB',4]],
 [4,[388,'CB'],[301,'TB',3],[18,'GT',21]],
 [2,[405,'CA'],[93,'TA',5]],
 [0,[419,'CB',1,'GP Solidarité'],[192,'CB'],[191,'CA'],[172,'MAJ']]];
export const saison15=()=>reprendre(VIDE,mois(S15.map(([r,...l])=>[r,...l.map(([i,k,nb=1,n])=>[i,n||COURSES.find(c=>c[0]===i)[1],k,nb])])));
