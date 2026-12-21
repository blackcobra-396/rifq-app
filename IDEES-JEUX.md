# Jeux Rifq — grande bibliothèque (21 décembre 2026)

Esprit : propre, éducatif, sans musique ni images contraires à l'esprit de
Rifq, sources fiables citées, récompenses douces (étoiles, encouragements),
jamais de classement public ni de pression. Sadaqa jariya : chaque enfant
qui apprend est une récompense continue. Demande de Reda : « beaucoup de
jeux, beaucoup beaucoup, pour ne pas les finir en deux-deux, et en même
temps on apprend le dîn ».

## Construit
1. **Quiz coranique** (Bibliothèque → Quiz) — 120 questions (60 enfants,
   60 adultes), 6 thèmes (Coran, prophètes, sira, prière, Ramadan,
   hadiths), 3 difficultés débloquées en douceur avec les étoiles
   (Moyen dès 15 ⭐, Fort dès 40 ⭐), parties de 10 questions tirées sans
   répéter celles déjà vues tant qu'il en reste, explication et source
   après chaque réponse, progression gardée sur l'appareil.
2. **Quiz du jour** — 1 question par jour tirée de la banque, jours
   accomplis comptés sans remise à zéro culpabilisante.
3. **Qui suis-je ?** — 36 devinettes : 24 prophètes + 12 compagnons et
   compagnonnes, 3 indices progressifs, histoire sourcée.
4. **Memory des noms d'Allah** — 36 noms sourcés, 6/8/10/12 paires.
5. **Complète le verset** — 30 versets connus, mot manquant, source.
6. **Vrai ou faux** — 40 affirmations (20 vraies, 20 fausses), explication.
7. **Associe le prophète** — 18 paires prophète → miracle ou épreuve.
8. **Ordre des sourates** — 40 sourates connues, remettre 6 dans l'ordre
   du mushaf.
9. **Ordre de la sira** — 18 événements chronologiques, remettre 6 dans
   l'ordre, récit et source à la fin.
10. **Carte des lieux de la sira** — 12 lieux sur carte schématique
    dessinée en code (La Mecque, Médine, Hira, Thawr, Badr, Uhud, Taïf,
    Quba, Houdaybiya, Al-Aqsa, Abyssinie…), récit sourcé.
11. **Défi Ramadan en famille** — 30 jours × 3 questions du thème
    Ramadan, jours accomplis gardés sur l'appareil.
12. **Mots mêlés** — 24 mots FR/EN/AR cachés dans une grille 9×9,
    définition et source.

Progression commune (`src/games-progress.ts`) : étoiles, meilleurs
scores par jeu, parties jouées, questions de quiz déjà découvertes —
tout sur l'appareil, aucun compte, aucun classement.

## Règles de contenu
- Chaque question cite sa source (Coran, recueil et numéro de hadith).
- Rien d'inventé, pas de hadith faible présenté comme authentique,
  pas de sujets de divergence entre écoles.
- Pas de minuteur agressif, pas de vies perdues, pas de publicité.
- Aucune image du Prophète ﷺ, des prophètes ou des compagnons.
- Poids : code + texte uniquement, aucune image ni son ajouté.
