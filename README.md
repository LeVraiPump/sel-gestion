# SEL gestion

Site de la ligue SEL (PCM Multi), saison 16 : https://levraipump.github.io/sel-gestion/

- **Coureurs** : liste filtrable des coureurs passés par les enchères (public).
- **Effectifs** : l'effectif et le budget total de chaque joueur, mis à jour en direct (public).
- **Suivi** : transferts, budgets et historique (admins connectés seulement).

Le site est hébergé par GitHub Pages, sans étape de construction. Les données sont dans Firebase (Firestore et Authentication, offre gratuite Spark).

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/regles.js` | Règles de la ligue : budgets, échanges, prolongations, annulation |
| `js/base.js` | Accès à Firebase, écritures en transaction |
| `js/coureurs.js`, `js/effectifs.js`, `js/suivi.js`, `js/acces.js` | Les trois onglets et la connexion |
| `js/donnees.js` | Notes et salaires des coureurs |
| `js/config.js` | Configuration web du projet Firebase (pas un secret) |
| `firestore.rules` | Qui peut lire et écrire quoi, à copier dans la console Firebase |
| `vendor/firebase.js` | SDK Firebase regroupé en un fichier avec `npm run vendor` |

## Données

- `public/effectifs` : coureurs, équipes, contrats et budgets totaux, lisibles par tous.
- `prive/etat` : l'état de référence, relu avant chaque écriture, pour les admins.
- `mouvements/*` : historique. Un mouvement s'annule mais ne s'efface pas.
- `admins/{adresse en minuscules}` : `role` vaut `owner` ou `admin`. Le premier propriétaire se crée à la main dans la console, les autres admins s'ajoutent depuis le site.

## Tests

`npm test` vérifie les règles de la ligue. `npm run test:securite` vérifie `firestore.rules` avec l'émulateur Firebase (après `npm install`, avec Java).
