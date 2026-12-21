// Bibliothèque d'exercices, niveaux et modèles de séances.
const EXERCISES = {
  pompes:        { name: "Pompes", unit: "reps", cue: "Corps gainé, poitrine au sol, coudes à 45°." },
  pompes_diam:   { name: "Pompes diamant", unit: "reps", cue: "Mains en losange sous la poitrine, coudes serrés." },
  pompes_dec:    { name: "Pompes déclinées", unit: "reps", cue: "Pieds surélevés, gainage complet." },
  dips:          { name: "Dips (banc ou barres)", unit: "reps", cue: "Descendre à 90° au coude, épaules basses." },
  tractions:     { name: "Tractions pronation", unit: "reps", cue: "Bras tendus en bas, menton au-dessus de la barre." },
  tractions_sup: { name: "Tractions supination", unit: "reps", cue: "Paumes vers soi, contrôle de la descente." },
  rowing_inv:    { name: "Rowing inversé", unit: "reps", cue: "Sous une table ou barre basse, corps droit." },
  squats:        { name: "Squats", unit: "reps", cue: "Cuisses parallèles au sol, talons ancrés." },
  fentes:        { name: "Fentes alternées", unit: "reps", cue: "Genou arrière frôle le sol, buste droit." },
  squats_saut:   { name: "Squats sautés", unit: "reps", cue: "Réception amortie, enchaîner sans pause." },
  burpees:       { name: "Burpees", unit: "reps", cue: "Poitrine au sol, saut complet bras tendus." },
  abdos:         { name: "Redressements assis", unit: "reps", cue: "Pieds bloqués, mains croisées sur la poitrine." },
  releves_jambes:{ name: "Relevés de jambes", unit: "reps", cue: "Allongé ou suspendu, bas du dos plaqué." },
  gainage:       { name: "Gainage planche", unit: "sec", cue: "Sur les avant-bras, bassin aligné, respire." },
  gainage_lat:   { name: "Gainage latéral", unit: "sec", cue: "Alterner les côtés à mi-temps." },
  mountain:      { name: "Mountain climbers", unit: "sec", cue: "Genoux à la poitrine, rythme soutenu." },
  jumping_jacks: { name: "Jumping jacks", unit: "sec", cue: "Échauffement cardio, bras au-dessus de la tête." },
  chaise:        { name: "Chaise murale", unit: "sec", cue: "Dos au mur, genoux à 90°." },
  ours:          { name: "Marche de l'ours", unit: "sec", cue: "Mains et pieds au sol, genoux à 5 cm du sol." },
};

const LEVELS = {
  recrue:   { label: "Recrue",   mult: 0.6, rest: 75 },
  soldat:   { label: "Soldat",   mult: 1.0, rest: 60 },
  commando: { label: "Commando", mult: 1.5, rest: 45 },
};

// Quantités de base pour le niveau « Soldat », semaine 1.
// type: circuit (rounds × exercices), pyramide (échelle montante/descendante), emom (une série chaque minute)
const TEMPLATES = [
  {
    id: "A", name: "Poussée & gainage", type: "circuit", rounds: 4,
    items: [["pompes", 15], ["dips", 10], ["pompes_diam", 8], ["gainage", 40], ["releves_jambes", 12]],
  },
  {
    id: "B", name: "Traction & jambes", type: "circuit", rounds: 4,
    items: [["tractions", 5], ["squats", 25], ["rowing_inv", 10], ["fentes", 20], ["chaise", 40]],
  },
  {
    id: "C", name: "Pyramide du fantassin", type: "pyramide", steps: [2, 4, 6, 8, 10, 8, 6, 4, 2],
    items: [["pompes", 1], ["squats", 2], ["abdos", 1]],
  },
  {
    id: "D", name: "EMOM commando", type: "emom", minutes: 16,
    items: [["burpees", 8], ["tractions_sup", 4], ["pompes_dec", 10], ["mountain", 30]],
  },
  {
    id: "E", name: "Circuit FORCE", type: "circuit", rounds: 5,
    items: [["burpees", 10], ["pompes", 20], ["squats_saut", 15], ["abdos", 20], ["ours", 30], ["gainage_lat", 40]],
  },
];

// Programme hebdomadaire selon le nombre de jours d'entraînement.
const WEEK_PLANS = {
  3: ["A", "B", "C"],
  4: ["A", "B", "C", "D"],
  5: ["A", "B", "C", "D", "E"],
};

// Barème simplifié (inspiré des tests d'aptitude militaires, non officiel).
// Chaque épreuve : [valeur pour 0 pt, valeur pour 20 pts]. Linéaire entre les deux.
const TEST_EVENTS = [
  { id: "pompes",    name: "Pompes (2 min)",       unit: "reps", min: 10, max: 70 },
  { id: "abdos",     name: "Redressements (2 min)", unit: "reps", min: 15, max: 80 },
  { id: "tractions", name: "Tractions (max)",      unit: "reps", min: 0,  max: 20 },
  { id: "gainage",   name: "Gainage (max)",        unit: "sec",  min: 30, max: 240 },
  { id: "course",    name: "Course 3,2 km",        unit: "min",  min: 20, max: 12, lowerIsBetter: true },
];
