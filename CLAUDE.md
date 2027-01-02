# SEL gestion

Site de la ligue SEL (PCM Multi). Structure, données et commandes : voir @README.md.

## Travailler ici
- Répondre en français, en tutoyant. Textes du site en français simple.
- Le dépôt est **public** : jamais d'adresse e-mail, ni le fichier `effectifs-depart.json`.
- Le site doit rester gratuit : GitHub Pages et Firebase offre Spark, sans carte bancaire.
- `main` est mise en ligne automatiquement par GitHub Pages : tester avant de pousser.
- GitHub Pages sert les fichiers tels quels. Seuls `vendor/`, `js/pays.js`, `js/courses.js` et `drapeaux.png` sont générés.
- Changer `firestore.rules` ici ne suffit pas : le propriétaire doit recopier les règles dans la console Firebase. Le lui dire.
- `sw.js` fait qu'un simple rechargement montre la dernière version, malgré les 10 minutes de cache de GitHub Pages. Rien à y changer lors d'une mise à jour, et pas de numéro de version à ajouter aux fichiers.
- Des onglets ouverts gardent l'ancien code : ajouter des champs aux documents Firestore plutôt que changer le format de ceux qui existent.

## Rapidité (demande du propriétaire, 27 décembre 2026)
- Longue liste de coureurs : passer par `lots()` de `js/lots.js`, en donnant la hauteur exacte des lignes. Dans un test, lire ces listes avec `textContent` : `innerText` est vide pour les lignes hors de l'écran.
- Un onglet caché n'est pas dessiné : commencer sa fonction de dessin par `if(cache('v…',dessiner))return;`, après ce qui doit rester à jour ailleurs (compteur ou visibilité de l'onglet).
- `public/effectifs` et `public/encheres` sont gardés dans le navigateur (`garder`, dans `js/base.js`) et affichés avant la réponse de Firebase. Ne rien enregistrer tout seul à partir de cette copie (`direct` dans `js/app.js`).
- Fatigue : `programme()` calcule en une fois tout ce qu'il faut pour un coureur. Ne pas appeler `obstacle()` case par case dans un dessin.
- Nouveau fichier dans `js/` : l'ajouter aux `modulepreload` d'`index.html`. `npm test` signale les oublis.

## Langues
- Le site existe en français (par défaut) et en anglais. Tout nouveau texte s'écrit en français, avec ``T`…` `` dans le code, et reçoit sa traduction dans `js/en.js`. `npm test` signale les oublis.
- Ce qui est enregistré dans Firebase reste en français (`fn`, `tn`, `u` des mouvements) : la traduction se fait à l'affichage.
- Pluriel : `pl(n)`. Montants : `eur`, `nombre`, et `montant` pour lire une saisie. Les abréviations des notes ont leur version anglaise, dictée par le propriétaire (PLA = FLA, BAR = FS…) : les afficher avec `T(abréviation)`.

## Tests
- `npm test` (règles de la ligue), `npm run test:securite`, `npm run test:encheres`, `npm run test:historique`, `npm run test:complements`, `npm run test:resultats`, `npm run test:calendrier`, `npm run test:fatigue` et `npm run test:connexion` (navigateur, ligue inventée), puis `DEPART=… npm run test:parcours` (navigateur, avec Playwright).
- Ne pas lancer `test:securite`, `test:encheres`, `test:historique`, `test:complements`, `test:resultats`, `test:calendrier`, `test:fatigue`, `test:connexion` et `test:parcours` en même temps : chacun vide la base de l'émulateur.
- `tests/contraste.mjs` : les tests dans un navigateur mesurent le contraste de chaque texte, au repos et au survol, en clair et en sombre, à chaque capture d'écran. Un `button:hover` général change le fond : donner aussi un fond au survol à tout bouton dont le texte a une couleur fixe.
- `firebase-tools` 16 exige Java 25. Avec un Java plus ancien, la version 13.35.1 convient.
- Version d'essai pour le propriétaire : `node demo/construire.mjs <effectifs.json> <sortie.html>` met tout le site dans un fichier, avec une fausse base. Si `js/base.js` utilise une nouvelle fonction Firebase, l'ajouter à `demo/firebase.js`.

## Règles de la ligue (dictées par le propriétaire, codées dans `js/regles.js`)
- Cycle de 3 saisons : S15, S16, S17 (la dernière). Contrat `2` = fin en S16, `3` = fin en S17.
- 20 coureurs minimum, 30 maximum : un transfert qui dépasse 30 est refusé.
- 8 000 € minimum par coureur. Budget transferts max = budget total − places vides × 8 000 €.
- Budget négatif impossible, sauf dans deux cas : une annulation oblige le vendeur à rendre l'argent, ou un admin attribue un coureur après les enchères (voir Enchères).
- Le salaire est payé d'avance, il est compris dans l'indemnité de transfert.
- Prolongation : seulement pour un coureur reçu dans un transfert, de S16 à S17. L'équipe qui le reçoit paie un salaire annuel, qui disparaît (il ne va pas au vendeur). Dans un échange, chacun paie pour le coureur qu'il reçoit.
- Un manager ne prolonge pas ses propres coureurs : ils repartent aux enchères.
- Un coureur sans équipe ne se transfère pas : il passe par les enchères.
- Tout mouvement reste annulable, même des jours plus tard, en commençant par le plus récent du coureur.
- Équipes et budgets (demande du propriétaire, 28 décembre 2026, codés dans `js/regles-equipes.js`) : dans Suivi, on choisit le nombre d'équipes, et on ajoute ou enlève un montant au budget d'une équipe (jamais un total tapé à la main). Chaque changement est un mouvement (`k` = `budget` ou `equipe`), annulable. Une équipe ne se retire que sans coureur, sans mise et sans manager titulaire.
- Effectif minimum (20) et prix minimum (8 000 €) n'ont plus de réglage dans le site : ils restent dans `prive/etat` (`g`).

## Enchères (codées dans `js/regles-encheres.js` ET `firestore.rules` : modifier les deux)
- Mise minimum = salaire du coureur, puis au moins + 500 €. Gagnée après 24 h sans nouvelle mise.
- Le salaire n'est jamais compris dans la mise. Coût total = mise + salaire annuel × nombre de saisons, même pour une seule saison (comme sur PCM Multi).
- Une enchère en tête compte comme un coureur et de l'argent dépensé (mise + salaire d'une saison) : mêmes limites que les transferts (20, 30, 8 000 € par place vide).
- Contrat de 1 saison (S16). Le gagnant a 24 h pour choisir 2 saisons (S17) contre un salaire de plus, sinon 1 saison.
- Un coureur à 79 de moyenne ou plus, remporté aux enchères, signe pour 2 saisons au maximum (demande du propriétaire, 28 décembre 2026) : `finMax`. Sans effet en S16 et S17, où le cycle s'arrête avant : elle ne joue qu'en première saison d'un cycle. Au prochain cycle, le choix de 3 saisons sera à ajouter à l'écran (`js/encheres.js`), à `js/base.js` et à `firestore.rules`, avec cette limite aux trois endroits. Les règles Firebase ne connaissent pas encore les moyennes.
- Clôturer bloque les nouvelles enchères ; celles en cours vont au bout de leurs 24 h. Remettre à zéro annule et rembourse toutes les enchères, mais garde les transferts, sauf ceux d'un coureur remporté aux enchères.
- Ouverture et fermeture programmées (demande du propriétaire, 30 décembre 2026), facultatives : `ouv` et `ferm` dans `public/encheres`. L'heure seule suffit, sans admin connecté : `aHeure` (site) et `ouvertes` (`firestore.rules`) font le même calcul, et le premier admin connecté l'enregistre. Tout le code reçoit le résultat d'`aHeure`, jamais le document brut. La fermeture vaut une clôture à la main. Une décision à la main l'emporte sur le programme.
- « Tout arrêter maintenant » (demande du propriétaire, 30 décembre 2026, `finir`) : plus aucune mise, et chaque enchère en cours est gagnée tout de suite par l'équipe en tête, en datant sa dernière mise de 24 h plus tôt, avec un contrat de 1 saison d'office (aussi pour les contrats qui restaient à choisir).
- Un admin peut corriger chaque enchère (mise, durée du contrat) ou l'annuler, en cours comme remportée, en touchant le coureur (`corriger`, `retirer`). Une fois versée : l'ancien mouvement est annulé et un nouveau le remplace à la même date, donc effectif, budget et historique public suivent. Refusé si le coureur a bougé depuis.
- Compléter les effectifs (demande du propriétaire, 30 décembre 2026, `js/regles-complements.js`) : une fois les enchères terminées (`terminees`), un admin attribue un coureur libre à une équipe sous 20, au prix normal (mise minimum + salaire, contrat S16), même si son budget devient négatif. Mouvement `k` = `attribution`.
- Dette doublée (même demande) : quand tous les effectifs ont 20 coureurs, un admin double chaque budget négatif (− 500 € devient − 1 000 €), une seule fois par série d'enchères (`dettes` dans `public/encheres`). C'est un mouvement `budget` avec `dette`, annulable. Il s'annule avant les attributions de l'équipe. La remise à zéro annule attributions et dettes doublées.
- « Mes enchères » (demande du propriétaire, 1er janvier 2027) : trois groupes, en tête, dépassés, remportés (`groupe`, `parGroupe`). Un coureur dépassé se masque en un clic sur la croix à gauche de son nom (elle y remplace l'épingle), dans ce navigateur seulement, et revient si le manager mise de nouveau puis perd la tête (`trace`).
- Budget affiché au manager : le budget total restant d'abord, en gras, puis, plus discret, le maximum pour un coureur, salaire compris, qui garde 8 000 € par autre place à remplir.
- L'argent est déduit dès la fin de l'enchère. Le coureur n'entre dans l'effectif qu'une fois la durée de son contrat fixée (choix du manager, ou 24 h sans réponse).
- Pas de serveur (offre Spark) : une enchère est gagnée par la seule heure de sa dernière mise. Les écrans la comptent aussitôt, et le premier admin connecté l'enregistre dans l'effectif.
- « Manager titulaire » est un statut du compte (`comptes/{adresse}`), donné par un admin dans l'onglet Suivi. Il est indépendant des enchères, qui ne font que l'utiliser.
- Une équipe peut avoir plusieurs managers titulaires (demande du propriétaire, 28 décembre 2026). Enchères, budget et inscriptions de fatigue sont rangés par équipe, donc partagés. Les « Suivis » restent propres à chaque compte. Le menu de Suivi montre le nom de l'équipe dans le jeu (`pcm.nom`) et range à part celles qui ont déjà un manager.
- Nom d'équipe (demande du propriétaire, 28 décembre 2026) : celui de l'export (`pcm.nom`), publié dans `public/effectifs` (`e`). Classements, résultats, effectifs et menus l'affichent avec le manager à côté, moins visible : `avecEquipe`, `nomsEquipe` (`js/maillots.js`), `libelle` pour un menu. Les grandes listes de coureurs et les enchères gardent le manager seul, faute de place.
- `E.t[id].n` est fait des pseudos des managers titulaires, joints par « + » (`js/regles-managers.js`). Le pseudo est dans `comptes/{adresse}.p`, modifiable dans Suivi. Le nom d'un compte Google et l'adresse ne sont jamais publiés.

## Résultats et classement UCI (codés dans `js/regles-uci.js`)
- L'onglet Résultats est caché en ligne (`resultatsOuverts=false` dans `js/config.js`) jusqu'à ce que le propriétaire demande son ouverture, au début de la saison. Ce jour-là : publier `firestore.rules` dans la console Firebase, puis enlever cette ligne.
- Barème (`BAREME`) : celui envoyé par le propriétaire le 27 décembre 2026, qui l'emporte sur celui de sa présentation « La Réforme ». Tous les points se cumulent. Général, points et montagne ne comptent qu'à la dernière étape.
- La vue « Barèmes » de l'onglet Classement UCI, publique, est tirée de `BAREME` : rien à recopier si une valeur change.
- Classement par équipes = somme des points des coureurs, comptés pour l'équipe du jour de la course.
- Classement du cycle = points des saisons terminées (`TERMINEES`, écrits dans le code) + saison en cours. À la fin d'une saison, y recopier son classement final avant de changer `SAISON_UCI`. Le successeur d'un manager garde les points de l'équipe reprise. T-Mobile et La Pulga, parties, restent affichées sans rang.
- Chrono par équipes : chaque équipe a le temps de son premier coureur dans le classement individuel. Points de l'étape, victoire et prime vont à l'équipe, rien aux coureurs.
- Un admin peut retirer ou déplacer un coureur dans un classement enregistré. L'original est gardé dans `o` et peut être remis.
- Victoires d'un coureur : étapes, classiques et classements généraux. Jamais les classements annexes ni les chronos par équipes. « Victoires hors classements généraux » désigne le champion de chaque pays et le champion d'Europe (premier Européen). À égalité : points UCI.
- Primes d'une course à étapes : une seule par équipe, la plus grosse. Bonus par étape gagnée, 3 au plus. Si la prime gardée est celle des étapes, elle paie les 3 premières victoires et le bonus compte à partir de la 4e : 5 étapes = prime « 3 ou plus » + 2 bonus (propriétaire, 2 janvier 2027). Primes d'une classique : une par coureur classé.
- Primes notées, jamais versées toutes seules : elles vont aux budgets en fin de saison, multipliées par 1 + 0,1 × (rang UCI − 1).
- Points, victoires et primes ne sont jamais enregistrés : tout est recalculé depuis les résultats, donc corriger ou retirer une course suffit.
- Captures d'écran : lues dans le navigateur (Tesseract, dans `vendor/ocr`, chargé à la première capture). Toujours vérifiées par l'admin avant l'enregistrement.
- `js/pays.js`, `js/courses.js` et `drapeaux.png` viennent de la base du jeu : `node outils/donnees-pcm.mjs <base.cdb> <dossier flag-icons>`. À relancer si un coureur ou une course est ajouté. L'identifiant d'une course est son IDrace, à garder pour le futur onglet Calendrier.

## Calendrier (codé dans `js/regles-calendrier.js`)
- On joue le mercredi, le vendredi et le dimanche à 20h35 (heure de Paris), depuis la première soirée choisie par un admin. Une date changée à la main décale les soirées d'après. Une soirée vide est une pause.
- Une course à étapes peut se jouer sur plusieurs soirées.
- Deux ordres séparés : les mois de compétition (`m`, avec la récupération de fatigue après chaque mois) et les soirées (`s`). Reporter une course ne change jamais les mois, dont dépend le fichier de fatigue.
- `MODELE` = liste « Parcours S16 V1 » du propriétaire (27 décembre 2026), avec ses catégories, parfois différentes de celles de la base du jeu. Les mois sont une proposition. Une course « x-… » n'est pas encore dans la base du jeu : quand elle y sera, ajouter son IDrace à `RELIEES` (`js/regles-liaisons.js`) et à `MODELE`, puis relancer `outils/donnees-pcm.mjs`. Les 40 courses de la S16 y sont toutes depuis le 31 décembre 2026. L'ancien identifiant est remplacé à la lecture : ne pas retirer une ligne de `RELIEES` avant la fin de la saison. pcmmod.com interdit la lecture automatique : les étapes se saisissent à la main.
- Parcours envoyés en captures par le propriétaire (depuis le 2 janvier 2027) : étapes dans `js/parcours.js`, images dans `parcours/` avec `outils/captures-parcours.py`. Elles remplissent les étapes vides à la lecture, sans compte admin. Une étape saisie sur le site l'emporte. Ne jamais retirer ni remplacer une image publiée.
- Une course retirée de son mois (clic droit, ou ramenée dans la liste) reste dans `c`, avec ses étapes et ses soirées : elle est « À placer » et sort du fichier de fatigue.
- L'onglet reste caché aux joueurs tant qu'un admin ne l'a pas montré (`on`). Son contenu n'est pas secret pour autant.
- Une course d'un jour s'ouvre avec son profil déjà déplié (demande du propriétaire, 2 janvier 2027).
- Une capture touchée s'ouvre en grand par-dessus la fiche (`#k-grand`), aussi depuis Fatigue. Sur téléphone, elle s'ouvre assez grande pour lire les petits textes, et se fait glisser.
- Une soirée passée descend dans « Soirées passées », en bas de la vue par date, dès le lendemain (demande du propriétaire, 28 décembre 2026). Une soirée sans date ne bouge pas.
- Start list (`js/departs.js`, demande du propriétaire, 28 décembre 2026) : dans la fiche d'une course, une carte par équipe comme dans le jeu, avec le « i » avant le nom. Cachée aux joueurs jusqu'à ce qu'un admin la montre (Fatigue > Panneau admin), une fois les fichiers fatigue définitifs. Les joueurs voient alors une copie des inscriptions (`profils/departs`, heure dans `dep` de `public/fatigue`) : un changement ensuite demande « Mettre à jour les start lists ». Dossards (règle dictée par le propriétaire) : la meilleure moyenne de l'équipe porte le premier, les autres suivent par ordre alphabétique ; les équipes sont rangées selon la moyenne de leur meilleur coureur, puis du deuxième en cas d'égalité.
- « Copier l’image » (demande du propriétaire, 28 décembre 2026, `js/image-depart.js`) : toute la start list dans un grand PNG à coller sur Discord, dessiné dans le navigateur, toujours en couleurs claires. Si la copie est refusée, l'image est téléchargée.
- Une course retirée garde ses étapes et peut être remise. Les captures sont dans Firestore, car Firebase Storage demande une carte bancaire.

## Fichier fatigue (codé dans `js/regles-fatigue.js`)
- Règles tirées du Google Sheets du propriétaire et vérifiées sur les 352 inscriptions de la S15 : chaque course ajoute son coût, chaque fin de mois en retire, jamais sous 0.
- Le plafond (22, Vuelta 19) porte sur la fatigue au départ de la course, avant d'ajouter son coût. Deux courses qui se chevauchent n'ont jamais le même coureur.
- Coûts : TDF 19, Grand Tour 17, Monument 4, Classique A 3, Classique B 2, Tour = nombre d'étapes (10 au plus). Places : 5, sauf TDF et Grands Tours 6, Worlds ITT 3. Modifiables par les admins, course par course.
- Mois, ordre des courses et récupération viennent du calendrier (`public/calendrier`). Reporter une soirée ne change donc pas la fatigue.
- L'onglet n'apparaît qu'aux admins avant la première ouverture. Un manager titulaire ne voit que ses inscriptions, les admins les voient toutes. Les limites de fatigue sont contrôlées par le site, pas par `firestore.rules`.
- Un admin complète les start lists d'une autre équipe avec « Compléter » (panneau admin) ou le menu Équipe, fichier ouvert ou fermé. Un bandeau jaune rappelle chez qui il est (demande du propriétaire, 30 décembre 2026).
- Export : les inscriptions remplacent toute la table `STA_roster_listraces` (une ligne par coureur, courses dans l'ordre du calendrier), seulement si le fichier a déjà été ouvert. Une course ajoutée à la main (`x-…`) est retrouvée par son nom exact dans `STA_race`, sinon elle est laissée de côté et signalée.
- « Effacer toutes les inscriptions » (panneau admin) vide toutes les équipes, ferme le fichier et oublie son ouverture (`at`) : l'export ne touche alors plus aux listes de départ. Les réglages des courses restent.
- Avant de créer le .cdb, un rappel liste les courses de la saison absentes de la base choisie, même sans inscrit, et permet d'annuler (demande du propriétaire, 27 décembre 2026).
- Affichage (demandé par le propriétaire) : noms des courses à l'horizontale, case rouge dès que la fatigue au départ dépasse le plafond de la course (23 et plus, 20 et plus pour la Vuelta), hachures pour les autres refus. Le nom d'une course ouvre sa fiche du calendrier, le « i » d'un coureur ses notes.
- Nom sur fond vert = programme terminé (demande du propriétaire, 28 décembre 2026) : tout seul quand chaque case du coureur est P, hachurée ou rouge, ou à la main avec la case à côté du nom, gardée dans `ok` de `inscriptions/{équipe}`. Le programme reste modifiable.
- Les chevauchements préremplis sont ceux de la S15. Le propriétaire définit les autres dans Fatigue > Panneau admin (confirmé le 27 décembre 2026, avec le plafond au départ et le minimum de 0).

## Export vers Pro Cycling Manager
- Chaque équipe du site a un réglage `pcm` (IDteam, nom exact, abréviation du maillot), visible des admins seulement. Les valeurs de départ sont dans `js/regles-pcm.js`.
- Dans la base du jeu : `DYN_cyclist.fkIDteam` donne l'équipe d'un coureur, `DYN_team.jersey_sz_abbreviation` le maillot. Les IDcyclist sont ceux du site. Équipe 119 = sans équipe.
- Le site rend une copie du .cdb choisi. Le fichier n'est jamais envoyé, et seules les colonnes voulues changent. Le script SQL est une solution de secours : les deux partent du même `plan`.
- La Pulga Ciclismo et T-Mobile sont retirées de la base à chaque export (`SUPPRIMEES`), avec leurs lignes dans `DYN_brand_contract` et `DYN_team_sponsor`, et leur ID dans `STA_race.gene_ilist_fkIDteam`. L'export est refusé si une référence cassée apparaît. Le script SQL ne les retire pas.
- Le sigle affiché (`abbreviation`), le pays et la couleur de l'équipe ne sont pas modifiés.

## Décisions
- Public, sans compte : onglets Enchères (lecture seule, page d'accueil), Liste des coureurs (toute la SEL) et Effectifs (budgets totaux compris), Résultats et Classement UCI (primes comprises).
- Admins seulement : saisie des transferts et des résultats, modification des budgets, historique complet (auteurs, annulations, budgets), budget transferts max.
- Historique public (demande du propriétaire, 30 décembre 2026) : Effectifs > « Historique des transferts » (`js/historique.js`, `js/regles-historique.js`). Copie sans auteur, adresse, budget ni mouvement annulé dans `profils/historique`, écrite dans la même transaction que chaque mouvement. Tout nouveau champ d'un mouvement reste privé tant qu'il n'est pas ajouté à `CLES`.
- Fin des enchères (`terminees`) : une fois closes, les 24 h passées et tous les contrats fixés, l'onglet Enchères se cache aux joueurs, la page d'accueil devient Effectifs, et le détail (dernière mise de chaque équipe) apparaît dans l'historique public. Les admins gardent l'onglet. Rouvrir ou relancer les enchères le fait revenir.
- Épingles : la même liste « Comparer les coureurs » au-dessus des trois tableaux de coureurs, gardée dans le navigateur. Un coureur épinglé reste aussi dans la grande liste.
- Marque-page : seulement dans l'onglet Enchères, à droite de l'épingle. La liste « Suivis » est gardée dans le navigateur, et dans `suivis/{adresse}` pour une personne connectée. Personne d'autre ne peut la lire, pas même un admin. Un coureur y reste jusqu'à ce qu'on enlève le marque-page.
- La connexion ne doit jamais attendre Google (`Fenetre`, dans `js/base.js`) : sur téléphone et dans Safari, `getAuth` de Firebase bloque tout le site tant que apis.google.com ne répond pas. Ne pas y revenir.
- Safari (2 janvier 2027) : jamais d'`await` en dehors d'une fonction dans `js/` (une partie du site ne démarre pas, contrôlé par `npm test`), et Firestore en requêtes simples (`SAFARI`, dans `js/base.js`). Chromium ne montre aucun de ces deux défauts : vérifier un changement du chargement avec WebKitGTK (paquet Ubuntu `webkit2gtk-driver`).
- Connexion admin par Google ou par e-mail et mot de passe. Le propriétaire gère la liste depuis l'onglet Suivi.

## Style « Le vestiaire » (choisi par le propriétaire)
- Aplats jaune, rose et bleu, angles droits, police Archivo. Les couleurs sont des variables au début de `style.css`, avec un mode sombre.
- Chaque catégorie de course a sa couleur (`--k` et `--kt` dans `style.css`), la même dans Fatigue, Calendrier et Résultats : jaune TDF, rose Grand Tour, violet Monument, bleu classiques, vert tours, foncé pour A et clair pour B. Le rouge reste réservé aux dépassements de fatigue.
- Chaque équipe est toujours affichée avec son maillot : utiliser `avecMaillot(id, nom)` de `js/maillots.js`.
- Les maillots reproduisent ceux envoyés par les managers, en version minimaliste : couleurs et formes, sans texte ni logo. Les 14 sont faits (28 décembre 2026).
- Chaque coureur affiché est suivi du « i » qui ouvre sa fiche : ajouter `boutonFiche(id)` de `js/fiche-coureur.js` après le nom, jamais dans un autre bouton (demande du propriétaire, 27 décembre 2026). `tests/fiches.mjs` signale les oublis. Exceptions : messages passagers, menus déroulants et fenêtres de confirmation.
- L’en-tête suspend les maillots dans un ordre tiré au hasard à chaque chargement.
