# RIFQ — رِفق

Application mobile de suivi spirituel conçue pour encourager la régularité sans culpabiliser. Interface en français, anglais et arabe (RTL), suivi des cinq prières, adhkâr sourcés, tasbih, rappels locaux et conservation des données sur l'appareil.

## Fonctions incluses

- Suivi journalier des cinq prières avec états « faite » et « rattrapée ».
- Historique local des prières et statistiques cumulées, sans série punitive ni remise à zéro.
- Mode reprise facile avec petit objectif personnel.
- Adhkâr du matin, du soir, après la prière et du quotidien ; compteurs enregistrés localement.
- Bibliothèque avec références consultables vers les textes sources.
- Tasbih avec objectifs 33, 100 ou libre.
- Français, anglais et arabe avec direction RTL.
- Horaires récupérés auprès de l'API AlAdhan à partir de la ville, du pays, de la méthode de calcul et de la règle Asr choisies.
- Rappels locaux Android : adhkâr matin/soir, rappel en journée, 10 minutes avant et 5 minutes après chaque prière. Programmation sur les sept prochains jours après activation et récupération des horaires.

## Démarrer en local

Prérequis : Node.js 20+ et npm.

```bash
npm install
npm run dev
```

Créer et vérifier la version web :

```bash
npm run build
```

## Créer l'application Android

Installer Android Studio et le SDK Android, puis depuis la racine du projet :

```bash
npx cap add android
npm run cap:sync
npx cap open android
```

Pour générer un APK de test :

```bash
cd android
./gradlew assembleDebug
```

Le fichier est généré ici : `android/app/build/outputs/apk/debug/app-debug.apk`.

## Télécharger l'APK avec GitHub Actions

1. Crée un dépôt GitHub vide nommé par exemple `rifq-app`.
2. Envoie **tout le contenu de ce dossier** dans la branche `main` (y compris `.github/workflows/android.yml`).
3. Ouvre l'onglet **Actions** du dépôt et active les workflows si GitHub le demande.
4. Sélectionne **Build RIFQ Android APK**, puis **Run workflow**.
5. Attends que le workflow soit terminé avec une coche verte.
6. Ouvre l'exécution terminée et télécharge l'artefact **RIFQ-Android-debug-APK**.
7. Décompresse l'archive téléchargée : elle contient `app-debug.apk`. Transfère ce fichier sur ton téléphone Android et ouvre-le pour l'installer. Autorise l'installation depuis cette source si Android le demande.

Chaque envoi sur `main` relance aussi automatiquement la compilation. L'artefact est conservé 30 jours. L'APK généré est un APK **debug** installable pour test et usage privé ; pour une publication Play Store ou une distribution professionnelle, il faudra générer un APK/AAB **release signé** avec une clé privée protégée dans les secrets GitHub. Ne partage jamais cette clé ni ses mots de passe.

## Horaires et notifications : limites à connaître

- Le calcul utilise l'API AlAdhan. La méthode UOIF (France) est proposée par défaut, mais l'utilisateur peut la changer. Les horaires peuvent différer de ceux de la mosquée locale : il faut comparer avec la référence suivie localement.
- La ville et le pays saisis sont transmis à l'API pour obtenir les horaires. Aucune géolocalisation GPS n'est demandée.
- Les rappels sont des notifications locales Android, sans serveur push. L'application doit avoir l'autorisation de notification. Le téléphone doit utiliser le fuseau horaire de la ville choisie. Android peut retarder ou bloquer certaines alertes selon les réglages d'économie de batterie et les restrictions du fabricant. L'utilisateur doit vérifier les paramètres système.
- Les rappels de prière sont planifiés sur les sept prochains jours lorsque l'utilisateur active les rappels et récupère les horaires. Ouvrir l'application et actualiser les horaires régulièrement pour renouveler la programmation.
- Les notifications dans un navigateur web ne sont pas équivalentes aux notifications natives Android.

## Textes religieux et vérification

Le corpus livré a été réduit aux textes pour lesquels une référence consultable a été contrôlée : Jamiʿ at-Tirmidhi 3391, Sahih Muslim 591, Sahih al-Bukhari 6306, Sahih al-Bukhari 6405 et Sahih al-Bukhari 6464. Les traductions françaises et anglaises sont des traductions de sens. Pour Tirmidhi 3391, les appréciations de degré peuvent varier selon les vérificateurs et éditions ; l'application indique cette nuance. Les textes, leur vocalisation, leur traduction et leur classement doivent encore faire l'objet d'une relecture finale par une personne qualifiée avant une publication religieuse officielle. Les éléments non vérifiés de l'ancien prototype ont été retirés plutôt que présentés comme authentiques.

## Données et confidentialité

Aucun compte utilisateur, analytics ou serveur de profil n'est configuré. Les suivis, compteurs et réglages restent stockés sur l'appareil. La seule requête externe liée aux horaires envoie la ville, le pays, la date et les paramètres de calcul à l'API AlAdhan. Si l'application est distribuée publiquement, publier une politique de confidentialité claire décrivant cet échange.

## Stack

React 18, TypeScript, Vite, Capacitor 7, Capacitor Preferences et Capacitor Local Notifications. Le workflow GitHub Actions compile l'interface, synchronise Android et produit un APK debug.
