# CaliMil · Calisthénie militaire

Application web personnelle (PWA, fonctionne hors ligne) pour s'entraîner au poids du corps comme pour une préparation militaire, avec plan repas et suivi des compléments.

## Entraînement

- **Séance du jour** : l'app choisit la prochaine séance de la semaine (2 à 6 séances selon ton niveau).
- **Silhouette « hologramme »** : les zones travaillées s'allument en vert.
- **Lecteur guidé** : minuteur circulaire, compteur de répétitions, bips, vibrations, écran maintenu allumé, bilan en fin de séance.
- **3 formats** : circuits, pyramide, EMOM.
- **Double progression** : réussis toutes les séries → +1 répétition. Au plafond, tu passes à la variante plus dure (ex. pompes inclinées → genoux → classiques → diamant → déclinées → archer → pseudo-planche). 7 familles : pousser, tirer, dips, épaules, jambes, abdos, gainage.
- **Allègement** automatique toutes les 4 semaines.
- **Figures avancées** : poirier, muscle-up, front lever, planche, drapeau humain, avec leurs prérequis.
- **Test d'aptitude** noté sur 100 (barème indicatif, non officiel) et courbe de progression.

## Ration (nutrition)

- Calcul des besoins (Mifflin-St Jeor) selon ton profil, ton activité et ton objectif (sèche, maintien, prise de muscle).
- Cibles de protéines, glucides et lipides.
- Plan de 4 repas dont les portions s'ajustent à ta cible. Bouton « Changer » pour passer à un autre repas.
- Suivi du jour : repas mangés, macros consommées, verres d'eau.
- **Compléments** : créatine, whey, caféine, vitamine D3, oméga-3, magnésium, électrolytes, bêta-alanine, multivitamines. Pour chacun : niveau de preuve, dose, moment de prise et précautions. Coche ceux que tu prends chaque jour.

## Lancer

Aucune dépendance :

```bash
python3 -m http.server 8000
```

Ouvre http://localhost:8000. Sur mobile : « Ajouter à l'écran d'accueil ».
Pour l'avoir sur ton téléphone sans serveur, active **GitHub Pages** sur `main` (Settings → Pages).

## Personnaliser

- `data.js` : exercices, progressions, séances, barème du test.
- `nutrition-data.js` : aliments, repas, compléments.

> Les estimations ne sont pas un avis médical. Consulte un professionnel de santé avant un programme intensif ou une prise de compléments.
