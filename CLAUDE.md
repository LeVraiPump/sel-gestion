# SEL gestion

Site de la ligue SEL (PCM Multi). Structure, données et commandes : voir @README.md.

## Travailler ici
- Répondre en français, en tutoyant. Textes du site en français simple.
- Le dépôt est **public** : jamais d'adresse e-mail, ni le fichier `effectifs-depart.json`.
- Le site doit rester gratuit : GitHub Pages et Firebase offre Spark, sans carte bancaire.
- `main` est mise en ligne automatiquement par GitHub Pages : tester avant de pousser.
- GitHub Pages sert les fichiers tels quels. Seul `vendor/firebase.js` est généré.
- Changer `firestore.rules` ici ne suffit pas : le propriétaire doit recopier les règles dans la console Firebase. Le lui dire.
- Des onglets ouverts gardent l'ancien code : ajouter des champs aux documents Firestore plutôt que changer le format de ceux qui existent.

## Tests
- `npm test` (règles de la ligue), `npm run test:securite`, puis `DEPART=… npm run test:parcours` (navigateur, avec Playwright).
- Ne pas lancer `test:securite` et `test:parcours` en même temps : chacun vide la base de l'émulateur.
- `firebase-tools` 16 exige Java 25. Avec un Java plus ancien, la version 13.35.1 convient.

## Règles de la ligue (dictées par le propriétaire, codées dans `js/regles.js`)
- Cycle de 3 saisons : S15, S16, S17 (la dernière). Contrat `2` = fin en S16, `3` = fin en S17.
- 20 coureurs minimum, 30 maximum : un transfert qui dépasse 30 est refusé.
- 8 000 € minimum par coureur. Budget transferts max = budget total − places vides × 8 000 €.
- Budget négatif impossible, sauf quand une annulation oblige le vendeur à rendre l'argent.
- Le salaire est payé d'avance, il est compris dans l'indemnité de transfert.
- Prolongation : seulement pour un coureur reçu dans un transfert, de S16 à S17. L'équipe qui le reçoit paie un salaire annuel, qui disparaît (il ne va pas au vendeur). Dans un échange, chacun paie pour le coureur qu'il reçoit.
- Un manager ne prolonge pas ses propres coureurs : ils repartent aux enchères.
- Un coureur sans équipe ne se transfère pas : il passe par les enchères, gérées hors du site.
- Tout mouvement reste annulable, même des jours plus tard, en commençant par le plus récent du coureur.

## Décisions
- Public, sans compte : onglets Coureurs et Effectifs, budgets totaux compris.
- Admins seulement : saisie des transferts, modification des budgets, historique, budget transferts max.
- Connexion admin par Google ou par e-mail et mot de passe. Le propriétaire gère la liste depuis l'onglet Suivi.

## Pas encore fait
- Ajouter à une équipe un coureur gagné aux enchères : aujourd'hui, rien ne le permet sur le site.
