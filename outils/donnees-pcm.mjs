// Tire de la base du jeu ce dont les résultats ont besoin : nationalité des coureurs, drapeaux, courses et leur catégorie.
// À relancer quand la base change (nouveau coureur, nouvelle course) : node outils/donnees-pcm.mjs <base.cdb> <dossier de flag-icons>
// Écrit js/pays.js, js/courses.js et drapeaux.png. Demande Playwright pour dessiner les drapeaux.
import fs from 'fs';import path from 'path';import {createRequire} from 'module';
import * as cdb from '../js/cdb.js';
const [,,BASE,DRAPEAUX]=process.argv,R=path.join(import.meta.dirname,'..'),d=await cdb.ouvrir(new Uint8Array(fs.readFileSync(BASE))),L=(t,c)=>cdb.lire(d,t,c);
// Code du jeu → code ISO à deux lettres : le nom du pays et son drapeau en viennent.
const ISO={ITA:'it',FRA:'fr',BEL:'be',NED:'nl',USA:'us',GER:'de',ESP:'es',DEN:'dk',COL:'co',EST:'ee',KAZ:'kz',LTU:'lt',RUS:'ru',LAT:'lv',SWI:'ch',GBR:'gb',LUX:'lu',AUS:'au',JPN:'jp',CAN:'ca',MEX:'mx',CHI:'cn',MAR:'ma',SVK:'sk',SLO:'si',POR:'pt',POL:'pl',IRL:'ie',SWD:'se',CZE:'cz',NZL:'nz',NOR:'no',SAR:'za',AUT:'at',UKR:'ua',HUN:'hu',ERI:'er',RWA:'rw',BLR:'by',CRO:'hr',VEN:'ve',ARG:'ar',FIN:'fi',SER:'rs',BUL:'bg',DZA:'dz',BRA:'br',UZB:'uz',GRE:'gr',CRC:'cr',URU:'uy',CHL:'cl',ISR:'il',TUR:'tr',ETH:'et',MNG:'mn',GTM:'gt',ECU:'ec',PAN:'pa',ROM:'ro',MCO:'mc',PER:'pe'};
const pays=new Map(L('STA_country','IDcountry').map((i,k)=>[i,{c:L('STA_country','CONSTANT')[k],e:L('STA_country','fkIDcontinent')[k]===1}]));
const region=new Map(L('STA_region','IDregion').map((i,k)=>[i,pays.get(L('STA_region','fkIDcountry')[k])]));
const reg=L('DYN_cyclist','fkIDregion'),par={};L('DYN_cyclist','IDcyclist').forEach((i,k)=>{const p=region.get(reg[k]),c=ISO[p.c];if(!c)throw Error('Pays à ajouter dans ISO : '+p.c);(par[c]??={e:p.e,l:[]}).l.push(i)});
const codes=Object.keys(par).sort();
fs.writeFileSync(R+'/js/pays.js',`// Nationalité des coureurs, tirée de la base du jeu par outils/donnees-pcm.mjs : ne pas modifier à la main.
// Code du pays : [en Europe (1 ou 0), coureurs]. L'ordre est celui des drapeaux dans drapeaux.png.
export const PAYS={
${codes.map(c=>` ${c}:[${+par[c].e},[${par[c].l.sort((a,b)=>a-b)}]]`).join(',\n')}
};
`);
// Seules les catégories du barème de la ligue. nb = nombre d'étapes.
const CAT={1:'TDF',2:'GT',3:'TA',4:'TB',6:'MAJ',7:'CA',8:'CB'},etapes={};for(const i of L('STA_stage','fkIDrace'))etapes[i]=(etapes[i]||0)+1;
const cl=L('STA_race','fkIDrace_class'),nom=L('STA_race','gene_sz_race_name'),O=Object.values(CAT);
const courses=L('STA_race','IDrace').map((i,k)=>[i,nom[k],CAT[cl[k]],etapes[i]||1]).filter(c=>c[2]).sort((a,b)=>O.indexOf(a[2])-O.indexOf(b[2])||a[1].localeCompare(b[1],'fr'));
fs.writeFileSync(R+'/js/courses.js',`// Courses de la base du jeu, tirées par outils/donnees-pcm.mjs : IDrace, nom dans le jeu, catégorie (voir BAREME dans regles-uci.js), nombre d'étapes.
export const COURSES=[
${courses.map(c=>JSON.stringify(c)).join(',\n')}
];
`);
const {chromium}=createRequire(import.meta.url)('playwright'),b=await chromium.launch(),p=await b.newPage({viewport:{width:24*codes.length,height:18},deviceScaleFactor:2});
await p.setContent(`<style>*{margin:0}body{display:flex}img{width:24px;height:18px;object-fit:fill}</style>`+codes.map(c=>`<img src="data:image/svg+xml;base64,${fs.readFileSync(path.join(DRAPEAUX,'flags/4x3',c+'.svg')).toString('base64')}">`).join(''));
await p.waitForTimeout(300);await p.screenshot({path:R+'/drapeaux.png'});await b.close();console.log(codes.length+' pays, '+courses.length+' courses');
