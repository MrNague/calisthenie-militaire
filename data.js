// =====================================================================
//  Données d'entraînement : exercices, progressions, séances, test.
// =====================================================================

// Zones du corps (pour la silhouette) : epaules, pecs, bras, dos, abdos, jambes
const EXERCISES = {
  // --- Pousser ---
  pompes_incl:   { name: "Pompes inclinées", unit: "reps", zones: ["pecs", "bras", "epaules"], cue: "Mains sur un banc ou une table, corps droit comme une planche." },
  pompes_gen:    { name: "Pompes sur les genoux", unit: "reps", zones: ["pecs", "bras", "epaules"], cue: "Genoux au sol, hanches alignées, poitrine jusqu'au sol." },
  pompes:        { name: "Pompes", unit: "reps", zones: ["pecs", "bras", "epaules"], cue: "Corps gainé, poitrine au sol, coudes à 45°." },
  pompes_diam:   { name: "Pompes diamant", unit: "reps", zones: ["bras", "pecs"], cue: "Mains en losange sous la poitrine, coudes serrés." },
  pompes_dec:    { name: "Pompes déclinées", unit: "reps", zones: ["pecs", "epaules", "bras"], cue: "Pieds surélevés, gainage complet." },
  pompes_archer: { name: "Pompes archer", unit: "reps", zones: ["pecs", "bras", "epaules"], cue: "Bascule sur un bras, l'autre reste tendu. Compte par côté." },
  pompes_pp:     { name: "Pompes pseudo-planche", unit: "reps", zones: ["epaules", "pecs", "bras"], cue: "Mains au niveau des hanches, doigts vers l'arrière, épaules en avant." },
  // --- Tirer ---
  rowing_inv:    { name: "Rowing inversé", unit: "reps", zones: ["dos", "bras"], cue: "Sous une table ou barre basse, corps droit, poitrine à la barre." },
  tractions_neg: { name: "Tractions négatives", unit: "reps", zones: ["dos", "bras"], cue: "Saute en haut, descends en 5 secondes, contrôle total." },
  tractions_sup: { name: "Tractions supination", unit: "reps", zones: ["dos", "bras"], cue: "Paumes vers soi, menton au-dessus de la barre." },
  tractions:     { name: "Tractions pronation", unit: "reps", zones: ["dos", "bras"], cue: "Bras tendus en bas, menton au-dessus de la barre." },
  tractions_arch:{ name: "Tractions archer", unit: "reps", zones: ["dos", "bras"], cue: "Monte vers une main, l'autre bras glisse tendu sur la barre." },
  muscle_up:     { name: "Muscle-up", unit: "reps", zones: ["dos", "bras", "pecs"], cue: "Traction explosive jusqu'à la taille, bascule et pousse au-dessus." },
  // --- Dips ---
  dips_banc:     { name: "Dips sur banc", unit: "reps", zones: ["bras", "pecs"], cue: "Mains derrière toi sur un banc, coudes vers l'arrière." },
  dips_neg:      { name: "Dips négatifs", unit: "reps", zones: ["bras", "pecs", "epaules"], cue: "En haut des barres, descends en 5 secondes." },
  dips:          { name: "Dips barres", unit: "reps", zones: ["bras", "pecs", "epaules"], cue: "Descendre à 90° au coude, épaules basses." },
  dips_droits:   { name: "Dips barre droite", unit: "reps", zones: ["bras", "pecs", "epaules"], cue: "Sur une barre unique, buste penché en avant." },
  // --- Épaules ---
  pike:          { name: "Pompes pike", unit: "reps", zones: ["epaules", "bras"], cue: "Fesses en l'air (V inversé), la tête descend entre les mains." },
  pike_sur:      { name: "Pike pieds surélevés", unit: "reps", zones: ["epaules", "bras"], cue: "Pieds sur un banc, hanches au-dessus des épaules." },
  hspu_neg:      { name: "Équilibre mural négatif", unit: "reps", zones: ["epaules", "bras"], cue: "Poirier face au mur, descends la tête au sol lentement." },
  hspu:          { name: "Pompes en équilibre (mur)", unit: "reps", zones: ["epaules", "bras"], cue: "Poirier contre le mur, tête au sol puis bras tendus." },
  // --- Jambes ---
  squats:        { name: "Squats", unit: "reps", zones: ["jambes"], cue: "Cuisses parallèles au sol, talons ancrés." },
  fentes:        { name: "Fentes alternées", unit: "reps", zones: ["jambes"], cue: "Genou arrière frôle le sol, buste droit. Compte par jambe." },
  bulgares:      { name: "Squats bulgares", unit: "reps", zones: ["jambes"], cue: "Pied arrière sur un banc. Compte par jambe." },
  pistol_ass:    { name: "Pistol squat assisté", unit: "reps", zones: ["jambes", "abdos"], cue: "Sur une jambe, tiens-toi à un poteau. Compte par jambe." },
  pistol:        { name: "Pistol squat", unit: "reps", zones: ["jambes", "abdos"], cue: "Sur une jambe, l'autre tendue devant. Compte par jambe." },
  // --- Abdos ---
  releves_gen:   { name: "Relevés de genoux", unit: "reps", zones: ["abdos"], cue: "Allongé, ramène les genoux à la poitrine, bas du dos plaqué." },
  releves_jambes:{ name: "Relevés de jambes", unit: "reps", zones: ["abdos"], cue: "Allongé, jambes tendues jusqu'à la verticale." },
  releves_susp:  { name: "Relevés de jambes suspendu", unit: "reps", zones: ["abdos", "bras"], cue: "Suspendu à la barre, sans balancer." },
  toes_bar:      { name: "Pieds à la barre", unit: "reps", zones: ["abdos", "dos"], cue: "Suspendu, monte les pieds toucher la barre." },
  dragon_flag:   { name: "Dragon flag", unit: "reps", zones: ["abdos"], cue: "Allongé sur un banc, corps rigide de la nuque aux pieds." },
  // --- Gainage (secondes) ---
  gainage:       { name: "Gainage planche", unit: "sec", zones: ["abdos", "epaules"], cue: "Sur les avant-bras, bassin aligné, respire." },
  hollow:        { name: "Hollow body", unit: "sec", zones: ["abdos"], cue: "Bas du dos plaqué, bras et jambes tendus à 20 cm du sol." },
  lsit_grp:      { name: "L-sit groupé", unit: "sec", zones: ["abdos", "bras"], cue: "En appui sur les mains, genoux à la poitrine, fesses décollées." },
  lsit:          { name: "L-sit", unit: "sec", zones: ["abdos", "bras", "jambes"], cue: "En appui, jambes tendues à l'horizontale." },
  // --- Cardio / complémentaires ---
  burpees:       { name: "Burpees", unit: "reps", zones: ["jambes", "pecs", "abdos"], cue: "Poitrine au sol, saut complet bras tendus." },
  abdos:         { name: "Redressements assis", unit: "reps", zones: ["abdos"], cue: "Pieds bloqués, mains croisées sur la poitrine." },
  squats_saut:   { name: "Squats sautés", unit: "reps", zones: ["jambes"], cue: "Réception amortie, enchaîner sans pause." },
  mountain:      { name: "Mountain climbers", unit: "sec", zones: ["abdos", "jambes"], cue: "Genoux à la poitrine, rythme soutenu." },
  jumping_jacks: { name: "Jumping jacks", unit: "sec", zones: ["jambes"], cue: "Échauffement cardio, bras au-dessus de la tête." },
  chaise:        { name: "Chaise murale", unit: "sec", zones: ["jambes"], cue: "Dos au mur, genoux à 90°." },
  ours:          { name: "Marche de l'ours", unit: "sec", zones: ["epaules", "jambes", "abdos"], cue: "Mains et pieds au sol, genoux à 5 cm du sol." },
  gainage_lat:   { name: "Gainage latéral", unit: "sec", zones: ["abdos"], cue: "Alterner les côtés à mi-temps." },
};

// Échelles de progression (« le bon exercice au bon niveau »).
// Double progression : on commence à `start` reps ; +1 rep quand toutes les
// séries sont réussies ; arrivé à `top`, on passe à la variante suivante.
const FAMILIES = {
  pousser: { name: "Pousser", ladder: ["pompes_incl", "pompes_gen", "pompes", "pompes_diam", "pompes_dec", "pompes_archer", "pompes_pp"], start: 8, top: 15, step: 1 },
  tirer:   { name: "Tirer",   ladder: ["rowing_inv", "tractions_neg", "tractions_sup", "tractions", "tractions_arch", "muscle_up"], start: 5, top: 12, step: 1 },
  dips:    { name: "Dips",    ladder: ["dips_banc", "dips_neg", "dips", "dips_droits"], start: 6, top: 15, step: 1 },
  epaules: { name: "Épaules", ladder: ["pike", "pike_sur", "hspu_neg", "hspu"], start: 6, top: 12, step: 1 },
  jambes:  { name: "Jambes",  ladder: ["squats", "fentes", "bulgares", "pistol_ass", "pistol"], start: 10, top: 20, step: 2 },
  abdos:   { name: "Abdos",   ladder: ["releves_gen", "releves_jambes", "releves_susp", "toes_bar", "dragon_flag"], start: 8, top: 15, step: 1 },
  gainage: { name: "Gainage", ladder: ["gainage", "hollow", "lsit_grp", "lsit"], start: 20, top: 60, step: 5 },
};

// Figures avancées (bonus) : objectifs à long terme et prérequis.
const SKILLS = [
  { name: "Poirier (handstand)", prereq: "Équilibre mural 60 s, 10 pompes pike surélevées", zones: ["epaules", "bras", "abdos"] },
  { name: "Muscle-up", prereq: "12 tractions pronation strictes, 15 dips", zones: ["dos", "bras", "pecs"] },
  { name: "Front lever", prereq: "12 tractions, 10 relevés suspendus, hollow 60 s", zones: ["dos", "abdos"] },
  { name: "Planche", prereq: "15 pompes pseudo-planche, L-sit 20 s", zones: ["epaules", "pecs", "abdos"] },
  { name: "Drapeau humain", prereq: "Tractions archer, gainage latéral 90 s", zones: ["dos", "abdos", "epaules"] },
];

const LEVELS = {
  recrue:   { label: "Recrue",   mult: 0.6, rest: 90, sets: -1, days: "2 à 3" },
  soldat:   { label: "Soldat",   mult: 1.0, rest: 60, sets: 0,  days: "3 à 4" },
  commando: { label: "Commando", mult: 1.5, rest: 45, sets: 1,  days: "5 à 6" },
};

// Un item est soit "@famille" (exercice de progression), soit [exerciceId, quantité de base].
const TEMPLATES = [
  { id: "A", name: "Poussée & gainage", type: "circuit", rounds: 4, items: ["@pousser", "@dips", "@epaules", "@abdos", "@gainage"] },
  { id: "B", name: "Traction & jambes", type: "circuit", rounds: 4, items: ["@tirer", "@jambes", ["rowing_inv", 10], ["chaise", 40], "@abdos"] },
  { id: "C", name: "Pyramide du fantassin", type: "pyramide", steps: [2, 4, 6, 8, 10, 8, 6, 4, 2], items: [["@pousser", 1], ["@jambes", 2], ["abdos", 1]] },
  { id: "D", name: "EMOM commando", type: "emom", minutes: 16, items: [["burpees", 8], "@tirer", "@pousser", ["mountain", 30]] },
  { id: "E", name: "Circuit force", type: "circuit", rounds: 4, items: ["@tirer", "@pousser", "@jambes", "@dips", ["burpees", 10], "@gainage"] },
  { id: "F", name: "Corps complet", type: "circuit", rounds: 3, items: ["@pousser", "@tirer", "@jambes", "@epaules", ["ours", 30], "@abdos"] },
];

const WEEK_PLANS = {
  2: ["F", "E"],
  3: ["A", "B", "C"],
  4: ["A", "B", "C", "D"],
  5: ["A", "B", "C", "D", "E"],
  6: ["A", "B", "C", "D", "E", "F"],
};

// Barème indicatif, non officiel. [valeur pour 0 pt, valeur pour 20 pts], linéaire.
const TEST_EVENTS = [
  { id: "pompes",    name: "Pompes (2 min)",        unit: "reps", min: 10, max: 70 },
  { id: "abdos",     name: "Redressements (2 min)", unit: "reps", min: 15, max: 80 },
  { id: "tractions", name: "Tractions (max)",       unit: "reps", min: 0,  max: 20 },
  { id: "gainage",   name: "Gainage (max)",         unit: "sec",  min: 30, max: 240 },
  { id: "course",    name: "Course 3,2 km",         unit: "min",  min: 20, max: 12 },
];
