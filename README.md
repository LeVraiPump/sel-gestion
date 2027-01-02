# SEL gestion

Site de la ligue SEL (PCM Multi), saison 16 : https://levraipump.github.io/sel-gestion/

- **Liste des coureurs** : tous les coureurs de la SEL, sous contrat ou non, avec filtres (public).
- **Effectifs** : l'effectif et le budget total de chaque joueur, mis à jour en direct, et l'historique des transferts, puis des enchères une fois terminées (public).
- **Enchères** : enchères en direct (lecture publique, mises réservées aux managers titulaires, panneau pour les admins).
- **Calendrier** : courses par soirée de jeu et par catégorie, étapes et captures (public une fois ouvert par un admin).
- **Résultats** : classements de chaque course, ajoutés par les admins à partir des exports du jeu ou de captures d'écran (public).
- **Classement UCI** : équipes et primes, coureurs et victoires, champions provisoires (public).
- **Fatigue** : inscriptions des coureurs aux courses selon leurs points de fatigue (managers titulaires, quand un admin l'ouvre).
- **Suivi** : transferts, budgets, historique et export vers Pro Cycling Manager (admins connectés seulement).

Le site est hébergé par GitHub Pages, sans étape de construction. Les données sont dans Firebase (Firestore et Authentication, offre gratuite Spark).

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/regles.js` | Règles de la ligue : budgets, échanges, prolongations, annulation |
| `js/regles-encheres.js` | Règles des enchères : mises, délais, contrats, remise à zéro |
| `js/regles-complements.js` | Après les enchères : coureurs attribués par les admins, dettes doublées |
| `js/regles-equipes.js` | Nombre d'équipes et budgets changés à la main : contrôles, historique, annulation |
| `js/regles-managers.js` | Managers titulaires : pseudos, nom d'une équipe à plusieurs managers |
| `js/commun.js` | Ce que plusieurs onglets partagent : notes, montants, recherche, filtres par note, titres de colonnes, boutons à deux états |
| `js/lots.js` | Longues listes de coureurs, mises en forme seulement près de l'écran |
| `polices/` | Police Archivo et sa licence |
| `js/epingles.js` | Épingles et liste « Comparer les coureurs », communes aux trois onglets |
| `js/suivis.js` | Marque-page et liste « Suivis » de l'onglet Enchères |
| `js/base.js` | Accès à Firebase, écritures en transaction |
| `js/coureurs.js`, `js/effectifs.js`, `js/encheres.js`, `js/encheres-admin.js`, `js/suivi.js`, `js/managers.js`, `js/acces.js` | Les onglets et la connexion |
| `js/historique.js`, `js/regles-historique.js` | Historique public, dans l'onglet Effectifs |
| `js/pcm.js`, `js/regles-pcm.js` | Export vers PCM : réglages des équipes, contenu de l’export |
| `js/cdb.js` | Lecture et modification d’une base .cdb du jeu, dans le navigateur |
| `js/regles-uci.js` | Résultats : barème, points, victoires, primes, champions, lecture d'un export |
| `js/resultats.js`, `js/saisie.js`, `js/uci.js` | Onglets Résultats et Classement UCI, ajout d'un résultat |
| `js/regles-calendrier.js` | Calendrier : courses, étapes, mois de compétition, soirées et dates |
| `js/parcours.js`, `parcours/` | Étapes et profils envoyés par le propriétaire, ajoutés au calendrier à la lecture (`outils/captures-parcours.py`) |
| `js/regles-liaisons.js` | IDrace des courses entrées à la main avant d'être dans la base du jeu |
| `js/calendrier.js`, `js/calendrier-admin.js` | Onglet Calendrier, et sa modification par les admins |
| `js/regles-fatigue.js`, `js/fatigue.js` | Fichier fatigue : règles, onglet des managers et panneau admin |
| `js/image-depart.js` | La même start list en une grande image, à coller sur Discord |
| `js/departs.js` | Start list d'une course, dans sa fiche du calendrier |
| `js/fiche-coureur.js` | Fiche d'un coureur avec ses notes, ouverte par le « i » placé après chaque nom sur tout le site |
| `js/capture.js`, `js/regles-capture.js`, `vendor/ocr` | Lecture d'une capture d'écran, dans le navigateur |
| `js/pays.js`, `js/courses.js`, `js/drapeaux.js`, `drapeaux.png` | Pays des coureurs et courses, tirés de la base du jeu par `outils/donnees-pcm.mjs` |
| `js/maillots.js` | Un maillot dessiné par équipe, et ceux de l’en-tête |
| `js/donnees.js` | Notes et salaires des coureurs |
| `sw.js` | Fait vérifier au navigateur que ses fichiers sont à jour à chaque chargement |
| `js/config.js` | Configuration web du projet Firebase (pas un secret) |
| `firestore.rules` | Qui peut lire et écrire quoi, à copier dans la console Firebase |
| `vendor/firebase.js` | SDK Firebase regroupé en un fichier avec `npm run vendor` |

## Langues

Les textes sont écrits en français dans `index.html` et dans le code, avec ``T`…` ``. `js/en.js` contient leur traduction anglaise et `js/langue.js` fait l'échange. Le bouton de l'en-tête change de langue, et https://levraipump.github.io/sel-gestion/?lang=en ouvre le site en anglais.

## Données

- `public/effectifs` : coureurs, managers (`t`), noms d'équipes (`e`), contrats et budgets totaux, lisibles par tous.
- `prive/etat` : l'état de référence, relu avant chaque écriture, pour les admins. `t.{équipe}.pcm` relie l'équipe à la base du jeu.
- `public/encheres` : enchères en cours et remportées, lisibles par tous.
- `prive/salaires` : salaires déposés au lancement, lus par les règles de sécurité.
- `comptes/{adresse en minuscules}` : créé à la première connexion. `titulaire`, `t` (équipe) et `p` (pseudo) sont donnés par un admin.
- `suivis/{adresse en minuscules}` : coureurs suivis aux enchères, lisibles par la personne seule.
- `public/uci` : résumé de toutes les courses, d'où sont calculés les classements, lisible par tous.
- `resultats/{IDrace}` : tous les classements d'une course, lisibles par tous.
- `public/calendrier` : courses, étapes, mois et soirées, lisible par tous. Son format est décrit au début de `js/regles-calendrier.js`.
- `profils/{course-étape-…}` : capture d'une étape, réduite dans le navigateur (700 Ko au plus).
- `profils/departs` : start lists montrées aux joueurs, copiées des inscriptions par un admin.
- `profils/historique` : version publique des mouvements non annulés, sans auteur ni budget (`m`).
- `public/fatigue` : ouverture et réglages du fichier fatigue, lisibles par tous.
- `inscriptions/{équipe}` : courses de chaque coureur et programmes marqués comme terminés (`ok`), lisibles par le manager de l'équipe et les admins.
- `mouvements/*` : historique des transferts, des enchères remportées, et des changements de budget ou d'équipes (`k`). Un mouvement s'annule mais ne s'efface pas.
- `admins/{adresse en minuscules}` : `role` vaut `owner` ou `admin`. Le premier propriétaire se crée à la main dans la console, les autres admins s'ajoutent depuis le site.

## Tests

`npm test` vérifie les règles de la ligue. `npm run test:securite` vérifie `firestore.rules` avec l'émulateur Firebase (après `npm install`, avec Java). `npm run test:encheres` déroule des enchères complètes dans un navigateur. `npm run test:historique` vérifie l'historique public et la fin des enchères. `npm run test:complements` complète des effectifs après les enchères et double une dette. `npm run test:resultats` ajoute, corrige et retire des résultats. `npm run test:calendrier` prépare une saison, à la souris et au doigt. `npm run test:fatigue` ouvre, remplit et exporte un fichier fatigue. `npm run test:connexion` se connecte sur un téléphone simulé quand Google ne répond pas. `npm run test:fraicheur` vérifie qu'un simple rechargement montre la dernière version.
