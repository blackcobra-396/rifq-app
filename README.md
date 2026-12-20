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

## Nouveautés : hadiths du matin, Coran 60 hizb, adhan

### Hadiths (22, dont 12 du matin — الصباح)
Bibliothèque → Hadiths, filtres Matin / Prière / Constance / Caractère.
Chaque hadith : texte arabe, traduction française et anglaise, source avec
recueil et numéro (Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud,
Jamiʿ at-Tirmidhi, Sunan Ibn Majah ; lien sunnah.com), et au tap une
explication phrase par phrase en arabe et en français. Ces explications
sont un **شرح مبسط** (explication simplifiée du sens rédigée pour
l'application), pas un commentaire savant des grands recueils.

### Coran complet en 60 hizb (الأحزاب الستون)
Bibliothèque → Coran · 60 hizb : grille des 60 hizb, lecture du texte
arabe uthmani, versets tappables. Au tap sur un verset : sens en français
et en anglais, explication dans le contexte (notes officielles des
traductions) et التفسير الميسر en arabe.

Sources reconnues uniquement, aucun texte inventé :
- Texte arabe uthmani : Tanzil Project / King Fahd Complex, édition
  « quran-uthmani » servie par AlQuran Cloud (alquran.cloud), découpage
  en 240 quarts de hizb (4 quarts = 1 hizb).
- Traduction française + notes : QuranEnc.com, clé « french_montada »
  (traduction révisée, réutilisation sans modification avec mention de
  la source et de la version).
- Traduction anglaise + notes : QuranEnc.com, clé « english_saheeh »
  (Saheeh International, mêmes conditions).
- Tafsir arabe : التفسير الميسر du King Fahd Complex, édition
  « ar.muyassar » via AlQuran Cloud.
- Limite honnête : il n'existe pas, à notre connaissance, de tafsir
  complet libre de droits en français et en anglais pour les 6236
  versets. L'application affiche donc les traductions complètes FR/EN
  avec leurs notes explicatives officielles, plus le tafsir arabe
  al-Muyassar, sans inventer d'explication.
- Les hizb et versets consultés sont mis en cache sur l'appareil pour
  une relecture hors ligne ; le premier chargement de chaque hizb
  demande une connexion.

### Horaires et adhan audible
- Horaires par ville/pays ou par géolocalisation GPS
  (@capacitor/geolocation), méthode de calcul configurable, UOIF
  (France) par défaut, via l'API AlAdhan.
- Réglages → « Adhan à l'heure de la prière » : activation prière par
  prière, bouton pour écouter l'adhan immédiatement.
- À l'heure exacte de chaque prière activée : notification Android
  sonore sur un canal dédié « adhan » (programmée sur 7 jours), et si
  l'application est ouverte, l'adhan complet est prononcé en arabe par
  la synthèse vocale de l'appareil (avec « الصلاة خير من النوم » au Fajr).
- Limites honnêtes : aucun enregistrement d'adhan libre de droits
  vérifié n'est embarqué ; en arrière-plan, Android joue le son de la
  notification, pas l'adhan complet (cela exigerait un service natif
  Android dédié). Il faut autoriser les notifications (Android 13+),
  retirer l'optimisation de batterie pour l'application, et disposer
  d'une voix arabe de synthèse vocale sur le téléphone. Rouvrir
  l'application chaque semaine renouvelle la programmation des 7 jours.

## Lecture mushaf et logo

- Coran page par page comme un vrai mushaf (604 pages du mushaf de Médine,
  texte uthmani Tanzil/King Fahd Complex via AlQuran Cloud) : feuilletage au
  doigt, glisser vers la droite = page suivante, vers la gauche = précédente.
  Couleurs de l'application : clair le matin, sombre le soir (bouton de bascule).
- Tap sur un verset : bulle 💭 avec le sens en français et en anglais
  (QuranEnc french_montada / english_saheeh, notes officielles) et
  التفسير الميسر en arabe. Chaque source est indépendante, bouton Réessayer
  en cas d'échec réseau.
- Nouveau logo Rifq : médaillon doré à perles de tasbih, croissant, lettre ر
  et livre ouvert, sur fond nuit/vert de l'application. Icônes Android toutes
  densités + adaptative dans `resources/android-icons/`, injectées après
  `cap sync` par le hook `capacitor:sync:after`
  (`scripts/apply-android-icons.mjs`), car `android/` est généré en CI.

## Langue unifiée FR / EN / AR

Changer la langue change tout : interface, hadiths (titre, traduction,
explication phrase par phrase et source dans la langue choisie ; traductions
anglaises dans `src/hadiths-i18n.ts`), Coran (bulle du sens dans la langue
choisie : français QuranEnc, anglais Saheeh International, arabe
التفسير الميسر), réglages, noms des prières, et notifications/adhan
reprogrammés dans la nouvelle langue. Le texte arabe du Coran et des
hadiths reste toujours affiché, pour ceux qui veulent le lire, avec la
traduction complète à côté pour ceux qui ne parlent pas arabe.
