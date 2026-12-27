// Configuration web du projet Firebase. Elle n'est pas secrète : l'accès aux données est protégé par firestore.rules.
export const config={
 apiKey:'AIzaSyAF0afotvuRQWohnRWeDnzxaxf4T-OR4FY',
 authDomain:'sel-gestion.firebaseapp.com',
 projectId:'sel-gestion',
 storageBucket:'sel-gestion.firebasestorage.app',
 messagingSenderId:'10851951299',
 appId:'1:10851951299:web:7472c5e956ed4a33b6b876'
};
// Réservé aux tests : adresses des émulateurs Firebase.
export const emulateurs=null;
// L'onglet Résultats reste caché jusqu'à l'ouverture de la saison, quand le propriétaire le demandera. Publier d'abord firestore.rules dans la console Firebase.
export const resultatsOuverts=false;
