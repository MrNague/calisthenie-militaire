# CaliMil — Calisthénie militaire

Application web personnelle (PWA, hors ligne) pour s'entraîner au poids du corps façon préparation militaire.

## Fonctions

- **Séance du jour** : le programme choisit la prochaine séance de la semaine.
- **Lecteur guidé** : exercice par exercice, compteur de répétitions ajustable, minuteurs de gainage/repos avec bips et vibrations, écran maintenu allumé.
- **3 formats** : circuits, pyramide, EMOM.
- **Progression automatique** : +6 % de volume par semaine, semaine d'allègement (−30 %) toutes les 4 semaines.
- **3 niveaux** : Recrue, Soldat, Commando. 3 à 5 séances par semaine.
- **Test d'aptitude** : pompes, redressements, tractions, gainage, course 3,2 km, noté sur 100 (barème indicatif, non officiel), avec courbe de progression.
- **Journal** : historique, volume par semaine, totaux par exercice.
- **Données locales** : tout reste sur l'appareil (localStorage), export/import JSON.

## Lancer

Aucune dépendance. Servir le dossier en HTTP :

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000. Sur mobile, « Ajouter à l'écran d'accueil » pour l'installer.

Pour l'avoir sur ton téléphone sans serveur, active **GitHub Pages** sur la branche `main` (Settings → Pages).

## Personnaliser

Exercices, niveaux, séances et barème du test sont dans `data.js`.

> Consulte un médecin avant de commencer un programme intensif.
