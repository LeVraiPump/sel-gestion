// Parcours envoyés par le propriétaire en captures d'écran du jeu, ajoutés ici sans passer par un compte admin.
// {IDrace: [[départ, arrivée, km, profil], …]}, une ligne par étape, avec son image dans parcours/{IDrace}-{étape}.webp (outils/captures-parcours.py).
const PARCOURS={
 4:[['Compiègne','Roubaix',261.9,'paves']],
 5:[['Sondrio','Sondrio',140.1,'vallon'],['Locarno','Locarno',158.1,'vallon'],['Bad Ragaz','Bad Ragaz',157.3,'moyenne'],['Aarburg','Aarburg',24.8,'clm'],['Villars-sur-Ollon','Villars-sur-Ollon',148.6,'montagne']],
 6:[['Cesenatico','Cesena',254.9,'moyenne']],
 11:[['Antwerpen','Oudenaarde',271,'paves']],
 13:[['Gent','Wevelgem',240.9,'paves']],
 15:[['Charleroi','Huy',190.5,'vallon']],
 28:[['Pontivy','Mûr-de-Bretagne Guerlédan',258.5,'vallon']],
 32:[['Lannilis','Lannilis',205.6,'plat']],
 39:[['Harelbeke','Harelbeke',207.2,'paves']],
 43:[['Siena','Siena',184,'vallon']],
 44:[['Eschborn','Frankfurt',214.4,'vallon']],
 // Étapes 1, 3 et 5 de la base du jeu : la ligue n'en joue que trois (confirmé par le propriétaire le 2 janvier 2027).
 58:[['Amatitlan','Retalhuleu',161.7,'plat'],['Quetzaltenango','Quetzaltenango',134.4,'vallon'],['Ciudad de Guatemala','Ciudad de Guatemala',107.6,'plat']],
 72:[['Denain','Denain',195.5,'paves']],
 74:[['Le Puy-en-Velay','Les Estables (Mont Mézenc)',153,'vallon'],['Saint-Julien-Chapteuil','Saint-Félicien',160,'vallon'],['Saint-Chamond','Amplepuis',160,'plat'],['Vaulx-en-Velin','Charvieu-Chavagneux',28,'clm'],['Saint-Étienne-de-Saint-Geoirs','Lac de Paladru',161,'plat'],['Rives','Prapoutel / Les-Sept-Laux',183,'montagne'],['Le Bourget-du-Lac','Le Semnoz',138,'montagne'],['Ugine','Praz de Lys Sommand',159,'montagne']],
 77:[['Milano','Sanremo',290.5,'plat']],
 87:[['Liège','Liège',256.3,'vallon']],
 133:[['Meaux','Meaux',5.9,'clm'],['Fontainebleau','Cosne-Cours-sur-Loire',183.5,'plat'],['Clamecy','Bourbon-Lancy',173.8,'plat'],['Mâcon','Saint-Bonnet-le-Château',224.5,'vallon'],['Le Chambon-sur-Lignon','Mont Lozère',173.5,'vallon'],['Remoulins','Saintes-Maries-de-la-Mer',180.6,'plat'],['Nice','Col d’Èze',11,'clm'],['Nice','Nice',157,'montagne']],
 139:[['Lido di Camaiore','Lido di Camaiore',131.6,'plat'],['Camaiore','Follonica',191.1,'plat'],['Follonica','Saturnia',211.9,'vallon'],['Terni','Cascia',189.4,'montagne'],['Norcia','Sarnano / Sassotetto',198.3,'montagne'],['Pieve Torina','Loreto',179,'vallon'],['San Benedetto del Tronto','San Benedetto del Tronto',10.2,'clm']],
 163:[['Milano (Piazza del Duomo)','Torino (Piazza Castello)',249.1,'vallon']],
 165:[['Leeds','Harrogate',256.7,'vallon']],
 172:[['Como','Bergamo',234.3,'moyenne']],
 173:[['Maastricht','Berg en Terblijt',256.4,'vallon']],
 186:[['Xining','Xining',117.8,'plat'],['Duoba','Guide',135.9,'moyenne'],['Guide','Huzhu',197.7,'vallon'],['Qilian','Xihaizhen',206,'plat']],
 191:[['Les Herbiers','Les Herbiers',44.8,'clm']],
 261:[['Schoonord','Schoonord',122.1,'plat']],
 301:[['Dampierre-en-Burly','Dampierre-en-Burly',32.5,'clme'],['Auxerre','Auxerre',25.3,'clme'],['Circuit Nevers Magny-Cours','Nevers',28.7,'clme']],
 305:[['South Bahrain','South Bahrain',46.2,'plat']],
 320:[['Abidjan','Abidjan',131.5,'plat']],
 334:[['Diest','Diest',187.3,'paves'],['Blankenberge','Ardooie',170.5,'plat'],['Celles','Geraardsbergen',178.8,'paves'],['Riemst','Hoeselt-Bilzen',182.2,'vallon'],['Leuven','Leuven',176.4,'plat']],
 388:[['Baeza','Úbeda',192.2,'vallon']],
 404:[['Port of Spain','Port of Spain IMAX',49,'clm']],
 552:[['Andorra la Vella','Coll de la Botella',123.8,'montagne']],
 576:[['Jaww','Jaww',106.6,'plat']],
 585:[['San Cristóbal','Socopó',214,'plat'],['Socopó','San Cristóbal',214,'vallon'],['San Cristóbal','San Cristóbal',112.1,'vallon'],['La Fría','Mérida',162.4,'montagne'],['Mérida','Mérida',111.3,'vallon'],['El Vigía','La Grita',165.7,'montagne'],['San Cristóbal','San Cristóbal',153.6,'plat'],['Abejales','Cerro Cristo Rey',154.9,'montagne'],['Rubio','Rubio',130.6,'plat'],['Ureña','San Cristóbal',100.4,'montagne']],
 588:[['Sanqing','Sanqing',113.3,'vallon'],['Fuliang','Fuliang',110.7,'vallon'],['Yingtan','Yingtan',150.4,'plat'],['Zixi','Zixi',106.9,'vallon'],['Wanli','Wanli',104.9,'vallon']],
 599:[['Valberg','Valberg',200.4,'montagne']],
};
// Étapes des grands tours changées par le propriétaire après coup : [IDrace, étape, ce qu'il y avait avant, ce qui change]. Sans effet si l'étape a été modifiée sur le site depuis.
const CORRECTIONS=[
 [25,4,e=>e.i==='25-4-my6awc6h',{a:'Saint-Quentin',b:'Roubaix',km:149.7,p:'paves',i:'f-25-4'}],
 [135,6,e=>!e.i&&e.b==='Bardonecchia',{b:'Bardonecchia (Jafferau)',km:174,i:'f-135-6'}],
 [18,20,e=>!e.a&&!e.b&&e.km===215,{a:'Alberto',b:'Alberto'}],
];
// Remplit, à la lecture du calendrier, les étapes encore vides. Une étape déjà saisie sur le site l'emporte toujours.
// Le premier admin qui modifie le calendrier enregistre ces étapes : garder leurs images, même si une ligne disparaît d'ici.
export function completer(C,P=PARCOURS){
 if(!C)return C;const c={...C.c};
 for(const [id,j,avant,z] of CORRECTIONS){const e=c[id]?.e[j];if(e&&avant(e))c[id]={...c[id],e:{...c[id].e,[j]:{...e,...z}}}}
 for(const [id,L] of Object.entries(P))if(c[id]){const e={...c[id].e};L.slice(0,c[id].nb).forEach(([a,b,km,p],q)=>{const j=q+1;if(!Object.keys(e[j]||{}).length)e[j]={a,b,km,p,i:`f-${id}-${j}`}});c[id]={...c[id],e}}
 return{...C,c};
}
// Adresse de l'image si elle est dans les fichiers du site, sinon rien : elle est alors dans Firebase.
export const fichier=i=>/^f-[\w-]+$/.test(i)?`parcours/${i.slice(2)}.webp`:'';
