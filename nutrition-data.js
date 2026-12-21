// =====================================================================
//  Données de nutrition : aliments, repas types, compléments.
//  Valeurs moyennes pour 100 g (aliments cuits quand précisé).
// =====================================================================

const FOODS = {
  avoine:      { name: "Flocons d'avoine",        kcal: 370, p: 13,   c: 60, f: 7 },
  lait:        { name: "Lait demi-écrémé",        kcal: 46,  p: 3.3,  c: 4.8, f: 1.6 },
  banane:      { name: "Banane",                  kcal: 89,  p: 1.1,  c: 23, f: 0.3, unit: [120, "banane", "bananes"] },
  oeufs:       { name: "Œufs",                    kcal: 143, p: 12.6, c: 0.7, f: 9.5, unit: [50, "œuf", "œufs"] },
  pain:        { name: "Pain complet",            kcal: 247, p: 13,   c: 41, f: 3.4 },
  skyr:        { name: "Skyr nature",             kcal: 63,  p: 11,   c: 4,  f: 0.2 },
  poulet:      { name: "Blanc de poulet (cuit)",  kcal: 165, p: 31,   c: 0,  f: 3.6 },
  riz:         { name: "Riz (cuit)",              kcal: 130, p: 2.7,  c: 28, f: 0.3 },
  pates:       { name: "Pâtes complètes (cuites)",kcal: 150, p: 6,    c: 29, f: 1.1 },
  lentilles:   { name: "Lentilles (cuites)",      kcal: 116, p: 9,    c: 20, f: 0.4 },
  brocoli:     { name: "Brocoli",                 kcal: 34,  p: 2.8,  c: 7,  f: 0.4 },
  haricots:    { name: "Haricots verts",          kcal: 31,  p: 1.8,  c: 7,  f: 0.2 },
  saumon:      { name: "Saumon (cuit)",           kcal: 208, p: 20,   c: 0,  f: 13 },
  thon:        { name: "Thon au naturel",         kcal: 116, p: 26,   c: 0,  f: 1 },
  boeuf:       { name: "Bœuf haché 5 %",          kcal: 137, p: 21,   c: 0,  f: 5 },
  patate_d:    { name: "Patate douce (cuite)",    kcal: 90,  p: 2,    c: 21, f: 0.1 },
  pdt:         { name: "Pommes de terre (cuites)",kcal: 87,  p: 1.9,  c: 20, f: 0.1 },
  huile:       { name: "Huile d'olive",           kcal: 884, p: 0,    c: 0,  f: 100 },
  amandes:     { name: "Amandes",                 kcal: 579, p: 21,   c: 22, f: 50 },
  cacahuete:   { name: "Beurre de cacahuète",     kcal: 588, p: 25,   c: 20, f: 50 },
  pomme:       { name: "Pomme",                   kcal: 52,  p: 0.3,  c: 14, f: 0.2, unit: [150, "pomme", "pommes"] },
  fruits_r:    { name: "Fruits rouges",           kcal: 50,  p: 1,    c: 12, f: 0.3 },
  whey:        { name: "Whey (protéine)",         kcal: 380, p: 78,   c: 8,  f: 5 },
  avocat:      { name: "Avocat",                  kcal: 160, p: 2,    c: 9,  f: 15 },
  crudites:    { name: "Crudités / tomates",      kcal: 18,  p: 0.9,  c: 3.9, f: 0.2 },
  emmental:    { name: "Emmental",                kcal: 380, p: 28,   c: 0,  f: 29 },
  jambon:      { name: "Jambon blanc",            kcal: 115, p: 20,   c: 1,  f: 3 },
  tofu:        { name: "Tofu ferme",              kcal: 144, p: 15.6, c: 2.8, f: 8.7 },
  semoule:     { name: "Semoule complète (cuite)",kcal: 112, p: 3.8,  c: 23, f: 0.2 },
  quinoa:      { name: "Quinoa (cuit)",           kcal: 120, p: 4.4,  c: 21, f: 1.9 },
  miel:        { name: "Miel",                    kcal: 304, p: 0.3,  c: 82, f: 0 },
  pois_ch:     { name: "Pois chiches (cuits)",    kcal: 164, p: 8.9,  c: 27, f: 2.6 },
};

// Créneaux de repas et part des calories du jour.
const MEAL_SLOTS = [
  { id: "matin",     name: "Petit-déjeuner", share: 0.25, icon: "☀" },
  { id: "midi",      name: "Déjeuner",       share: 0.35, icon: "◐" },
  { id: "collation", name: "Collation",      share: 0.15, icon: "◆" },
  { id: "soir",      name: "Dîner",          share: 0.25, icon: "☾" },
];

// Repas types : [aliment, grammes de base]. Les portions sont ajustées à ta cible.
const MEALS = {
  matin: [
    { name: "Porridge du bivouac",  items: [["avoine", 70], ["lait", 250], ["banane", 120], ["cacahuete", 15]] },
    { name: "Omelette d'assaut",    items: [["oeufs", 150], ["pain", 80], ["crudites", 100], ["emmental", 20]] },
    { name: "Skyr protéiné",        items: [["skyr", 250], ["fruits_r", 125], ["avoine", 40], ["amandes", 15], ["miel", 10]] },
    { name: "Tartines jambon-œufs", items: [["pain", 90], ["jambon", 60], ["oeufs", 100], ["pomme", 150]] },
  ],
  midi: [
    { name: "Poulet-riz réglementaire", items: [["poulet", 150], ["riz", 200], ["brocoli", 150], ["huile", 10]] },
    { name: "Bœuf & patate douce",      items: [["boeuf", 150], ["patate_d", 250], ["haricots", 150], ["huile", 10]] },
    { name: "Pâtes au thon",            items: [["pates", 220], ["thon", 120], ["crudites", 150], ["huile", 10]] },
    { name: "Dahl lentilles-tofu (végé)", items: [["lentilles", 250], ["riz", 150], ["tofu", 100], ["huile", 10]] },
  ],
  collation: [
    { name: "Shaker de récup",   items: [["whey", 30], ["lait", 300], ["banane", 120]] },
    { name: "Ration de marche",  items: [["amandes", 30], ["pomme", 150], ["skyr", 150]] },
    { name: "Tartine énergie",   items: [["pain", 60], ["cacahuete", 20], ["banane", 120]] },
  ],
  soir: [
    { name: "Saumon & quinoa",     items: [["saumon", 130], ["quinoa", 180], ["haricots", 150]] },
    { name: "Omelette patates",    items: [["oeufs", 150], ["pdt", 200], ["crudites", 150], ["emmental", 20]] },
    { name: "Poulet semoule",      items: [["poulet", 140], ["semoule", 180], ["crudites", 150], ["huile", 10]] },
    { name: "Bol thon-avocat",     items: [["thon", 120], ["riz", 150], ["avocat", 70], ["crudites", 100]] },
    { name: "Bol pois chiches (végé)", items: [["pois_ch", 200], ["quinoa", 120], ["crudites", 150], ["huile", 10], ["emmental", 20]] },
  ],
};

// Compléments alimentaires. Niveau de preuve : A = solide, B = modéré, C = limité.
const SUPPLEMENTS = [
  { id: "creatine", name: "Créatine monohydrate", evidence: "A", when: "Tous les jours, n'importe quand",
    dose: "3 à 5 g/jour, sans phase de charge",
    why: "Plus de force et de répétitions sur les efforts courts et intenses. Le complément le plus étudié.",
    caution: "Bois suffisamment. Prise de 1-2 kg d'eau dans les muscles, normale." },
  { id: "whey", name: "Protéine whey", evidence: "A", when: "Après l'entraînement ou en collation",
    dose: "20 à 30 g, seulement pour compléter ton apport",
    why: "Pratique pour atteindre ta cible de protéines. Ce n'est qu'un aliment en poudre.",
    caution: "Intolérance au lactose : choisis une whey isolat ou une protéine végétale." },
  { id: "cafeine", name: "Caféine", evidence: "A", when: "30 à 60 min avant l'effort",
    dose: "3 mg/kg (≈ 1 à 2 cafés)",
    why: "Améliore l'endurance, la puissance et la vigilance.",
    caution: "Pas après 14 h si tu veux bien dormir. Max ~400 mg/jour." },
  { id: "vitd", name: "Vitamine D3", evidence: "B", when: "Le matin, avec un repas gras",
    dose: "1 000 à 2 000 UI/jour d'octobre à mars",
    why: "Carence fréquente l'hiver. Rôle dans l'immunité, les os et les muscles.",
    caution: "Idéalement après une prise de sang. Ne pas dépasser 4 000 UI sans avis médical." },
  { id: "omega3", name: "Oméga-3 (EPA/DHA)", evidence: "B", when: "Avec un repas",
    dose: "1 à 2 g d'EPA + DHA par jour",
    why: "Utile si tu manges peu de poisson gras (moins de 2 fois/semaine).",
    caution: "Avis médical si tu prends des anticoagulants." },
  { id: "magnesium", name: "Magnésium", evidence: "B", when: "Le soir",
    dose: "200 à 400 mg (bisglycinate)",
    why: "Compense les pertes par la sueur. Peut aider en cas de crampes ou de mauvais sommeil.",
    caution: "Les formes oxyde/citrate à forte dose peuvent être laxatives." },
  { id: "electrolytes", name: "Électrolytes", evidence: "B", when: "Pendant les efforts longs ou par forte chaleur",
    dose: "Sodium 300 à 600 mg par litre d'eau",
    why: "Remplace le sel perdu dans la sueur pendant les marches et séances de plus d'une heure.",
    caution: "Inutile pour une séance courte. Attention en cas d'hypertension." },
  { id: "beta", name: "Bêta-alanine", evidence: "B", when: "Tous les jours, en plusieurs prises",
    dose: "3,2 à 6,4 g/jour, en prises de 0,8 à 1,6 g",
    why: "Aide sur les efforts de 1 à 4 minutes (circuits, EMOM).",
    caution: "Picotements de la peau sans danger. Fractionne les prises." },
  { id: "multi", name: "Multivitamines", evidence: "C", when: "Le matin",
    dose: "1 comprimé/jour",
    why: "Filet de sécurité si ton alimentation est peu variée. Ne remplace pas les légumes.",
    caution: "Évite de cumuler avec d'autres compléments qui contiennent les mêmes vitamines." },
];

const ACTIVITY = {
  1.375: "Peu actif (2-3 séances)",
  1.55:  "Actif (3-5 séances)",
  1.725: "Très actif (6+ séances / métier physique)",
};

const GOALS = {
  seche:   { label: "Sèche (perte de gras)", adj: -0.2 },
  maintien:{ label: "Maintien / recomposition", adj: 0 },
  masse:   { label: "Prise de muscle", adj: 0.1 },
};
