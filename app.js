"use strict";

/* =====================================================================
   État persistant
   ===================================================================== */
const STORE_KEY = "calimil.v1";
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const START_VARIANT = {
  recrue:   { pousser: 0, tirer: 0, dips: 0, epaules: 0, jambes: 0, abdos: 0, gainage: 0 },
  soldat:   { pousser: 2, tirer: 2, dips: 2, epaules: 0, jambes: 1, abdos: 1, gainage: 1 },
  commando: { pousser: 3, tirer: 3, dips: 2, epaules: 1, jambes: 2, abdos: 2, gainage: 2 },
};
function initialProgress(level) {
  const p = {};
  for (const [k, f] of Object.entries(FAMILIES)) p[k] = { v: START_VARIANT[level][k], reps: f.start };
  return p;
}

const defaultState = () => ({
  profile: { level: "soldat", days: 4, startDate: todayISO() },
  progress: initialProgress("soldat"),
  sessions: [], // {date, templateId, name, week, durationSec, volume:{exId: qty}}
  tests: [],    // {date, pompes, abdos, tractions, gainage, course}
  nutri: null,  // {sex, age, height, weight, activity, goal, choice:{slot: idx}, stack:[ids]}
  log: {},      // {date: {meals:{slot:true}, water:n, supps:{id:true}}}
});

let state = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && s.profile) {
      const st = { ...defaultState(), ...s };
      if (!s.progress) st.progress = initialProgress(st.profile.level);
      return st;
    }
  } catch (_) {}
  return defaultState();
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

/* =====================================================================
   Utilitaires
   ===================================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtTime = (sec) => { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };
const fmtDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const qtyTxt = (q, unit) => (unit === "sec" ? `${q} s` : `${q}`);

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

/* =====================================================================
   Silhouette « hologramme » avec zones ciblées
   ===================================================================== */
function bodySVG(zones = [], cls = "") {
  const on = (z) => (zones.includes(z) ? "z on" : "z");
  return `<svg class="body ${cls}" viewBox="0 0 100 200" aria-hidden="true">
    <defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <circle class="z" cx="50" cy="16" r="10"/>
    <rect class="z" x="45" y="26" width="10" height="8" rx="3"/>
    <path class="${on("dos")}" d="M33 46 L38 46 L39 84 L34 76 Z M67 46 L62 46 L61 84 L66 76 Z"/>
    <ellipse class="${on("epaules")}" cx="30" cy="42" rx="9" ry="7"/>
    <ellipse class="${on("epaules")}" cx="70" cy="42" rx="9" ry="7"/>
    <path class="${on("pecs")}" d="M38 38 H49 V58 Q43 61 38 57 Z M51 38 H62 V57 Q57 61 51 58 Z"/>
    <rect class="${on("bras")}" x="19" y="49" width="9" height="30" rx="4.5"/>
    <rect class="${on("bras")}" x="72" y="49" width="9" height="30" rx="4.5"/>
    <rect class="${on("bras")}" x="16" y="82" width="8" height="30" rx="4"/>
    <rect class="${on("bras")}" x="76" y="82" width="8" height="30" rx="4"/>
    <rect class="${on("abdos")}" x="39" y="61" width="22" height="38" rx="6"/>
    <path class="z" d="M38 100 H62 L64 108 H36 Z"/>
    <rect class="${on("jambes")}" x="36" y="110" width="13" height="44" rx="6"/>
    <rect class="${on("jambes")}" x="51" y="110" width="13" height="44" rx="6"/>
    <rect class="${on("jambes")}" x="37" y="157" width="11" height="36" rx="5"/>
    <rect class="${on("jambes")}" x="52" y="157" width="11" height="36" rx="5"/>
  </svg>`;
}
const ZONE_LABEL = { epaules: "Épaules", pecs: "Pectoraux", bras: "Bras", dos: "Dos", abdos: "Abdos", jambes: "Jambes" };

/* =====================================================================
   Programme & progression
   ===================================================================== */
function currentWeek() { return Math.max(1, Math.floor(daysBetween(state.profile.startDate, todayISO()) / 7) + 1); }
function isDeload(week) { return week % 4 === 0; }
function weekFactor(week) { const f = Math.min(2, 1 + 0.05 * (week - 1)); return isDeload(week) ? f * 0.7 : f; }
function weekStartISO(week) { return addDays(state.profile.startDate, (week - 1) * 7); }
function sessionsThisWeek() { const w = currentWeek(); return state.sessions.filter((s) => s.week === w); }
function weekPlan() { return WEEK_PLANS[state.profile.days] || WEEK_PLANS[4]; }
function nextTemplateId() {
  const done = sessionsThisWeek().map((s) => s.templateId);
  return weekPlan().find((id) => !done.includes(id)) || null;
}
function familyExercise(fam) { const p = state.progress[fam]; return FAMILIES[fam].ladder[p.v]; }

function scale(qty, unit, factor) {
  const v = qty * factor;
  return unit === "sec" ? Math.max(10, Math.round(v / 5) * 5) : Math.max(1, Math.round(v));
}

// Résout un item de modèle -> { exId, fam, qty } pour la séance.
function resolveItem(item, mode, week) {
  const lvl = LEVELS[state.profile.level];
  const deload = isDeload(week);
  if (typeof item === "string" && item[0] === "@") {
    const fam = item.slice(1), p = state.progress[fam];
    let q = mode === "emom" ? Math.max(2, Math.round(p.reps * 0.6)) : p.reps;
    if (deload) q = Math.max(1, Math.round(q * 0.7));
    if (FAMILIES[fam].ladder && EXERCISES[familyExercise(fam)].unit === "sec") q = Math.max(10, Math.round(q / 5) * 5);
    return { exId: familyExercise(fam), fam, qty: q };
  }
  const [id, base] = item;
  return { exId: id, fam: null, qty: scale(base, EXERCISES[id].unit, lvl.mult * weekFactor(week)) };
}

function buildWorkout(templateId, week = currentWeek()) {
  const t = TEMPLATES.find((x) => x.id === templateId);
  const lvl = LEVELS[state.profile.level];
  const deload = isDeload(week);
  const steps = [], summary = [];
  const work = (r, extra = {}) => ({ kind: "work", exId: r.exId, fam: r.fam, qty: r.qty, unit: EXERCISES[r.exId].unit, ...extra });
  const rest = (sec, label = "Récupération") => ({ kind: "rest", sec, label });

  steps.push(work({ exId: "jumping_jacks", qty: 60 }, { warmup: true }));
  steps.push(rest(15, "Prépare-toi"));

  if (t.type === "circuit") {
    const rounds = Math.max(2, t.rounds + lvl.sets - (deload ? 1 : 0));
    const items = t.items.map((it) => resolveItem(it, "circuit", week));
    items.forEach((r) => summary.push([r.exId, `${rounds} × ${qtyTxt(r.qty, EXERCISES[r.exId].unit)}`]));
    for (let k = 1; k <= rounds; k++) {
      items.forEach((r, i) => {
        steps.push(work(r, { round: k, rounds, prog: !!r.fam }));
        const last = i === items.length - 1;
        if (!(last && k === rounds)) steps.push(rest(last ? lvl.rest + 30 : Math.round(lvl.rest / 3), last ? `Fin du tour ${k}` : "Transition"));
      });
    }
  } else if (t.type === "pyramide") {
    const lf = lvl.mult * (deload ? 0.7 : 1);
    const rungs = t.steps.map((s) => Math.max(1, Math.round(s * lf + (week - 1) * 0.25)));
    const items = t.items.map(([ref, m]) => ({ ...resolveItem(typeof ref === "string" && ref[0] === "@" ? ref : [ref, 1], "pyr", week), m }));
    items.forEach((r) => summary.push([r.exId, rungs.map((s) => s * r.m).join("-")]));
    rungs.forEach((s, ri) => {
      items.forEach((r) => steps.push(work({ ...r, qty: s * r.m }, { round: ri + 1, rounds: rungs.length })));
      if (ri < rungs.length - 1) steps.push(rest(Math.round(lvl.rest / 2), `Palier ${ri + 1}/${rungs.length} terminé`));
    });
  } else if (t.type === "emom") {
    const minutes = Math.round(t.minutes * (deload ? 0.75 : 1));
    const items = t.items.map((it) => resolveItem(it, "emom", week));
    items.forEach((r) => summary.push([r.exId, `${Math.ceil(minutes / items.length)} × ${qtyTxt(r.qty, EXERCISES[r.exId].unit)}`]));
    for (let m = 0; m < minutes; m++) steps.push(work(items[m % items.length], { emom: true, round: m + 1, rounds: minutes }));
  }
  const zones = [...new Set(summary.flatMap(([id]) => EXERCISES[id].zones))];
  return { templateId, name: t.name, type: t.type, week, steps, summary, zones };
}

function estMinutes(w) {
  return Math.round(w.steps.reduce((a, s) => a + (s.kind === "rest" ? s.sec : s.emom ? 60 : s.unit === "sec" ? s.qty : s.qty * 3), 0) / 60);
}

// Double progression : séries toutes réussies -> +reps ; au plafond -> variante suivante.
function applyProgression(w) {
  if (isDeload(w.week)) return [];
  const byFam = {};
  w.steps.filter((s) => s.prog).forEach((s) => (byFam[s.fam] = byFam[s.fam] || []).push(s));
  const changes = [];
  for (const [fam, sets] of Object.entries(byFam)) {
    if (!sets.every((s) => s.actual >= s.qty)) continue;
    const F = FAMILIES[fam], p = state.progress[fam];
    const before = EXERCISES[F.ladder[p.v]].name;
    p.reps += F.step;
    if (p.reps > F.top && p.v < F.ladder.length - 1) {
      p.v++; p.reps = F.start;
      changes.push({ up: true, text: `${before} maîtrisé → ${EXERCISES[F.ladder[p.v]].name}` });
    } else {
      p.reps = Math.min(p.reps, F.top + (p.v === F.ladder.length - 1 ? 100 : 0));
      changes.push({ up: false, text: `${before} : ${qtyTxt(p.reps, EXERCISES[F.ladder[p.v]].unit)} la prochaine fois` });
    }
  }
  return changes;
}

const TYPE_LABEL = { circuit: "Circuit", pyramide: "Pyramide", emom: "EMOM" };

/* =====================================================================
   Audio / vibration / écran allumé
   ===================================================================== */
let audioCtx;
function beep(freq = 880, dur = 0.12) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.25, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (_) {}
}
const buzz = (p) => navigator.vibrate && navigator.vibrate(p);
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && "wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (_) {}
}

/* =====================================================================
   Lecteur de séance
   ===================================================================== */
const player = { w: null, i: 0, timer: null, remaining: 0, total: 0, running: false, startedAt: 0, done: {}, debrief: null };

function startWorkout(templateId) {
  player.w = buildWorkout(templateId);
  player.i = 0; player.done = {}; player.startedAt = Date.now(); player.debrief = null;
  $("#player").classList.remove("hidden");
  keepAwake(true);
  enterStep();
}
function stopTimer() { clearInterval(player.timer); player.timer = null; player.running = false; }

function enterStep() {
  stopTimer();
  const s = player.w.steps[player.i];
  if (!s) return finishWorkout();
  s.actual = s.actual ?? s.qty;
  if (s.kind === "rest") { player.total = player.remaining = s.sec; runTimer(); }
  else if (s.emom) { player.total = player.remaining = 60; runTimer(); }
  else if (s.unit === "sec") { player.total = player.remaining = s.qty; }
  renderPlayer();
}
function runTimer() {
  stopTimer();
  player.running = true;
  player.timer = setInterval(() => {
    player.remaining--;
    if (player.remaining <= 3 && player.remaining > 0) beep(660, 0.08);
    if (player.remaining <= 0) { beep(990, 0.35); buzz([200, 80, 200]); return completeStep(); }
    renderPlayer();
  }, 1000);
  renderPlayer();
}
function completeStep() {
  const s = player.w.steps[player.i];
  if (s.kind === "work" && !s.warmup) {
    if (s.unit === "sec" && !s.emom) s.actual = s.qty - Math.max(0, player.remaining) || s.qty;
    player.done[s.exId] = (player.done[s.exId] || 0) + s.actual;
  }
  player.i++;
  enterStep();
}
function finishWorkout() {
  stopTimer(); keepAwake(false);
  const w = player.w;
  const durationSec = Math.round((Date.now() - player.startedAt) / 1000);
  state.sessions.push({ date: todayISO(), templateId: w.templateId, name: w.name, week: w.week, durationSec, volume: player.done });
  const changes = applyProgression(w);
  save();
  const reps = Object.entries(player.done).filter(([k]) => EXERCISES[k].unit === "reps").reduce((a, [, v]) => a + v, 0);
  player.debrief = { name: w.name, durationSec, reps, changes, zones: w.zones };
  renderPlayer();
}
function closePlayer() {
  stopTimer(); keepAwake(false);
  $("#player").classList.add("hidden");
  player.w = null; player.debrief = null;
  render();
}
function quitWorkout() { if (confirm("Abandonner la séance ? Rien ne sera enregistré.")) closePlayer(); }

function ring(fraction, inner) {
  const R = 88, C = 2 * Math.PI * R;
  return `<div class="ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="${R}" class="track"/>
    <circle cx="100" cy="100" r="${R}" class="bar" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - fraction)}"/></svg>
    <div class="ring-in">${inner}</div></div>`;
}

function renderPlayer() {
  const el = $("#player");
  if (player.debrief) {
    const d = player.debrief;
    el.innerHTML = `<div class="stage debrief">
      <div class="kicker">Mission accomplie</div>
      <h1 class="display">${esc(d.name)}</h1>
      ${bodySVG(d.zones, "lg")}
      <div class="stats">
        <div class="stat glass"><div class="v">${fmtTime(d.durationSec)}</div><div class="l">Durée</div></div>
        <div class="stat glass"><div class="v">${d.reps}</div><div class="l">Répétitions</div></div>
        <div class="stat glass"><div class="v">${d.changes.filter((c) => c.up).length}</div><div class="l">Niveaux +</div></div>
      </div>
      ${d.changes.length ? `<div class="glass card left"><h2>Progression</h2><ul class="ex-list">${d.changes.map((c) => `<li><span>${c.up ? "▲ " : "+ "}${esc(c.text)}</span></li>`).join("")}</ul></div>`
        : `<p class="muted small">Pas de progression cette fois : vise toutes les répétitions à chaque série.</p>`}
    </div><div class="btn-row"><button class="btn" data-act="close">Terminer</button></div>`;
    return;
  }
  const w = player.w; if (!w) return;
  const s = w.steps[player.i];
  const next = w.steps.slice(player.i + 1).find((x) => x.kind === "work");
  const pct = (player.i / w.steps.length) * 100;
  const ex = s.kind === "work" ? EXERCISES[s.exId] : null;
  const roundInfo = s.round ? `${w.type === "emom" ? "Minute" : w.type === "pyramide" ? "Palier" : "Tour"} ${s.round}/${s.rounds}` : (s.warmup ? "Échauffement" : "");
  const frac = player.total ? player.remaining / player.total : 1;

  let center = "", actions = "";
  if (s.kind === "rest") {
    center = `<div class="kicker ok">${esc(s.label)}</div>${ring(frac, `<div class="big">${fmtTime(player.remaining)}</div><div class="small muted">repos</div>`)}`;
    actions = `<button class="btn secondary" data-act="add15">+15 s</button><button class="btn" data-act="skip">Passer ▸</button>`;
  } else if (s.emom) {
    center = `<div class="kicker">${roundInfo} · EMOM</div><h1 class="display">${esc(ex.name)}</h1>
      ${ring(frac, `<div class="big">${qtyTxt(s.qty, s.unit)}</div><div class="small muted">${fmtTime(player.remaining)} restantes</div>`)}
      <div class="cue">${esc(ex.cue)}</div>`;
    actions = `<button class="btn" data-act="skip">Minute suivante ▸</button>`;
  } else if (s.unit === "sec") {
    center = `<div class="kicker">${roundInfo}</div><h1 class="display">${esc(ex.name)}</h1>
      ${ring(frac, `<div class="big">${fmtTime(player.remaining)}</div><div class="small muted">objectif ${s.qty} s</div>`)}
      <div class="cue">${esc(ex.cue)}</div>`;
    actions = player.running
      ? `<button class="btn secondary" data-act="pause">Pause</button><button class="btn" data-act="skip">Terminé ✓</button>`
      : `<button class="btn" data-act="go">${player.remaining < s.qty ? "Reprendre" : "Go !"}</button><button class="btn secondary" data-act="skip">Passer</button>`;
  } else {
    center = `<div class="kicker">${roundInfo}</div><h1 class="display">${esc(ex.name)}</h1>
      <div class="rep-row">${bodySVG(ex.zones, "sm")}
        <div class="stepper"><button data-act="minus">−</button><div><div class="big">${s.actual}</div><div class="small muted">objectif ${s.qty}</div></div><button data-act="plus">+</button></div></div>
      <div class="cue">${esc(ex.cue)}</div>`;
    actions = `<button class="btn" data-act="skip">Fait ✓</button>`;
  }
  const nextTxt = next ? `Ensuite : ${EXERCISES[next.exId].name} · ${qtyTxt(next.qty, next.unit)}` : "Dernier effort !";

  el.innerHTML = `
    <div class="top"><div><span class="tag">${TYPE_LABEL[w.type]}</span> <b>${esc(w.name)}</b></div>
      <button class="icon-btn" data-act="quit" aria-label="Quitter">✕</button></div>
    <div class="progress"><div style="width:${pct}%"></div></div>
    <div class="small muted">Écoulé ${fmtTime((Date.now() - player.startedAt) / 1000)}</div>
    <div class="stage">${center}<div class="next">${esc(nextTxt)}</div></div>
    <div class="btn-row">${actions}</div>`;
}

$("#player").addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]")?.dataset.act; if (!act) return;
  if (act === "close") return closePlayer();
  const s = player.w.steps[player.i];
  if (act === "quit") quitWorkout();
  else if (act === "skip") completeStep();
  else if (act === "go") { beep(990, 0.2); runTimer(); }
  else if (act === "pause") { stopTimer(); renderPlayer(); }
  else if (act === "add15") { player.remaining += 15; player.total += 15; renderPlayer(); }
  else if (act === "plus") { s.actual++; renderPlayer(); }
  else if (act === "minus") { s.actual = Math.max(0, s.actual - 1); renderPlayer(); }
});

/* =====================================================================
   Nutrition
   ===================================================================== */
function nutriTargets(n) {
  const bmr = 10 * n.weight + 6.25 * n.height - 5 * n.age + (n.sex === "h" ? 5 : -161);
  const tdee = bmr * n.activity;
  const kcal = Math.round((tdee * (1 + GOALS[n.goal].adj)) / 10) * 10;
  const p = Math.round(n.weight * (n.goal === "seche" ? 2.2 : 2.0));
  const f = Math.round(n.weight * 0.9);
  const c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, p, c, f, water: Math.round((n.weight * 35) / 250) };
}
const FOOD_MAX = { whey: 40, huile: 20, miel: 20 };
function scaledMeal(slot, idx, targetKcal) {
  const meal = MEALS[slot.id][idx % MEALS[slot.id].length];
  const base = meal.items.reduce((a, [id, g]) => a + (FOODS[id].kcal * g) / 100, 0);
  const factor = Math.max(0.5, Math.min(2.5, (targetKcal * slot.share) / base));
  const items = meal.items.map(([id, g]) => {
    let grams = Math.max(5, Math.round((g * factor) / 5) * 5);
    if (FOOD_MAX[id]) grams = Math.min(grams, FOOD_MAX[id]);
    return { id, grams };
  });
  const tot = { kcal: 0, p: 0, c: 0, f: 0 };
  items.forEach(({ id, grams }) => ["kcal", "p", "c", "f"].forEach((k) => (tot[k] += (FOODS[id][k] * grams) / 100)));
  Object.keys(tot).forEach((k) => (tot[k] = Math.round(tot[k])));
  return { name: meal.name, items, tot };
}
function foodLine({ id, grams }) {
  const f = FOODS[id];
  let qty = `${grams} g`;
  if (f.unit) { const n = Math.max(1, Math.round(grams / f.unit[0])); qty = `${n} ${n > 1 ? f.unit[2] : f.unit[1]} (${grams} g)`; }
  if (id === "lait") qty = `${grams} ml`;
  return `<li><span>${esc(f.name)}</span><span class="qty">${qty}</span></li>`;
}
function dayLog(date = todayISO()) {
  state.log[date] = state.log[date] || { meals: {}, water: 0, supps: {} };
  return state.log[date];
}
function bar(label, val, target, unit) {
  const pct = target ? Math.min(100, (val / target) * 100) : 0;
  return `<div class="bar"><div class="row small"><span>${label}</span><span><b>${val}</b> / ${target} ${unit}</span></div>
    <div class="progress"><div style="width:${pct}%"></div></div></div>`;
}

/* =====================================================================
   Vues
   ===================================================================== */
let tab = "today";
const views = {};

function workoutCard(id, { hero = false, done = false } = {}) {
  const w = buildWorkout(id);
  return `<div class="glass card ${hero ? "hero" : ""}">
    <div class="row"><div class="tags"><span class="tag">${TYPE_LABEL[w.type]}</span><span class="tag">≈ ${estMinutes(w)} min</span>${done ? '<span class="tag ok">✓ faite</span>' : ""}</div><span class="muted small">Séance ${id}</span></div>
    <div class="hero-row">
      <div class="hero-txt">
        <h1 class="display">${esc(w.name)}</h1>
        <div class="zones">${w.zones.map((z) => `<span>${ZONE_LABEL[z]}</span>`).join("")}</div>
      </div>
      ${bodySVG(w.zones, hero ? "md" : "sm")}
    </div>
    <ul class="ex-list">${w.summary.map(([ex, q]) => `<li><span>${esc(EXERCISES[ex].name)}</span><span class="qty">${q}</span></li>`).join("")}</ul>
    <div class="btn-row"><button class="btn ${hero ? "" : "secondary"}" data-start="${id}">${hero ? "▶ Démarrer la séance" : "Démarrer"}</button></div>
  </div>`;
}

views.today = () => {
  const week = currentWeek();
  const nextId = nextTemplateId();
  const done = sessionsThisWeek().length;
  const streak = (() => {
    let n = 0;
    for (let w = week - 1; w >= 1; w--) { if (state.sessions.filter((s) => s.week === w).length >= weekPlan().length) n++; else break; }
    return n + (done >= weekPlan().length ? 1 : 0);
  })();
  const ws = weekStartISO(week);
  const grid = Array.from({ length: 7 }, (_, i) => {
    const iso = addDays(ws, i);
    const did = state.sessions.some((s) => s.date === iso);
    const label = new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "narrow" });
    return `<div class="${did ? "done" : ""} ${iso === todayISO() ? "today" : ""}"><small>${label}</small><b>J${(week - 1) * 7 + i + 1}</b></div>`;
  }).join("");
  const n = state.nutri;
  const nt = n && nutriTargets(n);
  const lg = n && dayLog();
  const eaten = n ? MEAL_SLOTS.filter((s) => lg.meals[s.id]).length : 0;

  return `
    <div class="kicker">Semaine ${week}${isDeload(week) ? " · allègement" : ""} · ${LEVELS[state.profile.level].label}</div>
    <h1 class="display xl">${nextId ? "Séance du jour" : "Repos mérité"}</h1>
    <p class="sub">${done}/${weekPlan().length} séances cette semaine</p>
    <div class="week-grid">${grid}</div>
    ${nextId ? workoutCard(nextId, { hero: true })
      : `<div class="glass card hero"><h1 class="display">Mission accomplie ✔</h1><p class="sub">Toutes les séances de la semaine sont faites. Récupère, hydrate-toi, ou lance une séance bonus depuis Programme.</p></div>`}
    <div class="stats">
      <div class="stat glass"><div class="v">${state.sessions.length}</div><div class="l">Séances</div></div>
      <div class="stat glass"><div class="v">${streak}</div><div class="l">Semaines OK</div></div>
      <div class="stat glass"><div class="v">${lastScore() ?? "—"}</div><div class="l">Test /100</div></div>
    </div>
    <div class="glass card link" data-goto="nutrition">
      <div class="row"><div><div class="kicker">Ration du jour</div>
        ${n ? `<b>${nt.kcal} kcal · ${nt.p} g protéines</b><div class="small muted">${eaten}/${MEAL_SLOTS.length} repas · ${lg.water}/${nt.water} verres d'eau</div>`
            : `<b>Configure ton plan repas</b><div class="small muted">Calories, protéines, repas et compléments</div>`}
      </div><span class="chev">›</span></div>
    </div>
    ${isDeload(week) ? `<p class="small muted">Semaine d'allègement : volume réduit pour laisser le corps assimiler.</p>` : ""}`;
};

views.program = () => {
  const done = sessionsThisWeek().map((s) => s.templateId);
  const plan = weekPlan();
  const others = TEMPLATES.filter((t) => !plan.includes(t.id));
  const fams = Object.entries(FAMILIES).map(([k, F]) => {
    const p = state.progress[k];
    return `<div class="glass card">
      <div class="row"><h3 class="display sm">${F.name}</h3><span class="tag">${qtyTxt(p.reps, EXERCISES[F.ladder[p.v]].unit)} / ${F.top}</span></div>
      <div class="ladder">${F.ladder.map((id, i) => `<button class="${i < p.v ? "past" : i === p.v ? "cur" : ""}" data-setvar="${k}:${i}" title="Choisir cette variante">
        <i>${i + 1}</i><span>${esc(EXERCISES[id].name)}</span></button>`).join("")}</div>
    </div>`;
  }).join("");
  return `
    <div class="kicker">${plan.length} séances / semaine</div>
    <h1 class="display xl">Programme</h1>
    <p class="sub">Double progression : réussis toutes les séries → +1 répétition. Au plafond, tu passes à la variante plus dure. Allègement toutes les 4 semaines.</p>
    <h2>Cette semaine</h2>
    ${plan.map((id) => workoutCard(id, { done: done.includes(id) })).join("")}
    ${others.length ? `<h2>Séances bonus</h2>${others.map((t) => workoutCard(t.id)).join("")}` : ""}
    <h2>Progressions</h2>
    <p class="small muted">Touche une variante pour te placer au bon niveau (calibrage).</p>
    ${fams}
    <h2>Figures avancées</h2>
    ${SKILLS.map((s) => `<div class="glass card"><div class="hero-row"><div class="hero-txt"><h3 class="display sm">${esc(s.name)}</h3>
      <div class="small muted">Prérequis : ${esc(s.prereq)}</div></div>${bodySVG(s.zones, "xs")}</div></div>`).join("")}`;
};

views.nutrition = () => {
  const n = state.nutri;
  const profileForm = (open) => `
    <form id="nutri-form" class="glass card">
      ${open ? "" : `<h2 style="margin-top:0">Mon profil</h2>`}
      <div class="grid2">
        <div><label>Sexe</label><select name="sex"><option value="h" ${n?.sex === "h" ? "selected" : ""}>Homme</option><option value="f" ${n?.sex === "f" ? "selected" : ""}>Femme</option></select></div>
        <div><label>Âge</label><input name="age" type="number" min="14" max="90" value="${n?.age ?? ""}" required></div>
        <div><label>Taille (cm)</label><input name="height" type="number" min="120" max="230" value="${n?.height ?? ""}" required></div>
        <div><label>Poids (kg)</label><input name="weight" type="number" step="0.1" min="35" max="250" value="${n?.weight ?? ""}" required></div>
      </div>
      <label>Activité</label><select name="activity">${Object.entries(ACTIVITY).map(([v, l]) => `<option value="${v}" ${+v === (n?.activity ?? 1.55) ? "selected" : ""}>${l}</option>`).join("")}</select>
      <label>Objectif</label><select name="goal">${Object.entries(GOALS).map(([k, g]) => `<option value="${k}" ${k === (n?.goal ?? "maintien") ? "selected" : ""}>${g.label}</option>`).join("")}</select>
      <div class="btn-row"><button class="btn" type="submit">${n ? "Mettre à jour" : "Calculer ma ration"}</button></div>
    </form>`;
  if (!n) return `<div class="kicker">Nutrition</div><h1 class="display xl">Ration</h1>
    <p class="sub">Tes besoins en calories et protéines, un plan de 4 repas ajusté à ta cible, et tes compléments.</p>${profileForm(true)}`;

  const t = nutriTargets(n);
  const lg = dayLog();
  const choice = n.choice || {};
  const meals = MEAL_SLOTS.map((slot) => ({ slot, m: scaledMeal(slot, choice[slot.id] || 0, t.kcal) }));
  const eaten = { kcal: 0, p: 0, c: 0, f: 0 };
  meals.forEach(({ slot, m }) => lg.meals[slot.id] && Object.keys(eaten).forEach((k) => (eaten[k] += m.tot[k])));
  const plannedKcal = meals.reduce((a, { m }) => a + m.tot.kcal, 0);
  const plannedP = meals.reduce((a, { m }) => a + m.tot.p, 0);
  const trainedToday = state.sessions.some((s) => s.date === todayISO());
  const stack = n.stack || [];

  return `
    <div class="kicker">${GOALS[n.goal].label}</div>
    <h1 class="display xl">Ration</h1>
    <div class="glass card hero">
      <div class="row"><div><div class="big-kcal">${t.kcal}</div><div class="small muted">kcal / jour · dépense estimée ${t.tdee}</div></div>
        <div class="macros"><span><b>${t.p}</b>g P</span><span><b>${t.c}</b>g G</span><span><b>${t.f}</b>g L</span></div></div>
      ${bar("Calories", eaten.kcal, t.kcal, "kcal")}${bar("Protéines", eaten.p, t.p, "g")}${bar("Glucides", eaten.c, t.c, "g")}${bar("Lipides", eaten.f, t.f, "g")}
      <div class="water"><span>Eau</span><div class="glasses">${Array.from({ length: t.water }, (_, i) => `<i class="${i < lg.water ? "on" : ""}"></i>`).join("")}</div>
        <div class="water-btns"><button class="icon-btn" data-water="-1">−</button><button class="icon-btn" data-water="1">+</button></div></div>
      <div class="small muted">${lg.water}/${t.water} verres de 25 cl</div>
    </div>
    ${trainedToday ? `<p class="tip">Jour d'entraînement : prends la collation (ou un shaker) dans l'heure qui suit la séance.</p>` : ""}
    <h2>Plan repas</h2>
    <p class="small muted">Portions ajustées à ta cible : ${plannedKcal} kcal et ${plannedP} g de protéines prévus.</p>
    ${meals.map(({ slot, m }) => `
      <div class="glass card meal ${lg.meals[slot.id] ? "eaten" : ""}">
        <div class="row"><div><div class="kicker">${slot.icon} ${slot.name}</div><h3 class="display sm">${esc(m.name)}</h3></div>
          <div class="small muted right">${m.tot.kcal} kcal<br>P ${m.tot.p} · G ${m.tot.c} · L ${m.tot.f}</div></div>
        <ul class="ex-list">${m.items.map(foodLine).join("")}</ul>
        <div class="btn-row"><button class="btn secondary" data-swap="${slot.id}">⇄ Changer</button>
          <button class="btn ${lg.meals[slot.id] ? "" : "secondary"}" data-eat="${slot.id}">${lg.meals[slot.id] ? "✓ Mangé" : "Marquer mangé"}</button></div>
      </div>`).join("")}
    <h2>Compléments</h2>
    <p class="small muted">Ajoute à « Mon stack » ceux que tu prends, puis coche-les chaque jour. A = preuves solides, B = modérées, C = limitées.</p>
    ${SUPPLEMENTS.map((s) => {
      const inStack = stack.includes(s.id);
      return `<div class="glass card supp ${inStack ? "in" : ""}">
        <div class="row"><div><span class="ev ev-${s.evidence}">${s.evidence}</span> <b>${esc(s.name)}</b><div class="small muted">${esc(s.dose)} · ${esc(s.when)}</div></div>
          ${inStack ? `<button class="check ${lg.supps[s.id] ? "on" : ""}" data-supp="${s.id}" aria-label="Pris aujourd'hui">✓</button>` : ""}</div>
        <details><summary>Détails</summary><p class="small">${esc(s.why)}</p><p class="small warn">⚠ ${esc(s.caution)}</p></details>
        <button class="link-btn" data-stack="${s.id}">${inStack ? "Retirer de mon stack" : "+ Ajouter à mon stack"}</button>
      </div>`;
    }).join("")}
    <details class="glass card"><summary>Modifier mon profil (poids, objectif…)</summary>${profileForm(false)}</details>
    <p class="small muted">Estimations (formule de Mifflin-St Jeor). Ce n'est pas un avis médical. Demande conseil à un professionnel de santé avant de prendre des compléments si tu as un traitement ou une pathologie.</p>`;
};

function testScore(t) {
  let total = 0;
  TEST_EVENTS.forEach((ev) => {
    const v = t[ev.id];
    if (v == null || v === "") return;
    total += Math.max(0, Math.min(1, (v - ev.min) / (ev.max - ev.min))) * 20;
  });
  return { total: Math.round(total) };
}
function lastScore() { const t = state.tests.at(-1); return t ? testScore(t).total : null; }
const parseRun = (s) => { if (!s) return null; const [m, sec = 0] = String(s).split(":").map(Number); return m + sec / 60; };
const fmtRun = (v) => (v == null ? "—" : fmtTime(v * 60));

function chart(values, labels) {
  if (values.length < 2) return `<p class="small muted">Il faut au moins deux points pour afficher la courbe.</p>`;
  const W = 300, H = 120, P = 18;
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => [P + (i * (W - 2 * P)) / (values.length - 1), H - P - ((v - min) / span) * (H - 2 * P)]);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
    <line x1="${P}" y1="${H - P}" x2="${W - P}" y2="${H - P}"/>
    <path d="${pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ")}"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3"/><text x="${p[0]}" y="${p[1] - 6}" text-anchor="middle">${values[i]}</text>`).join("")}
    <text x="${P}" y="${H - 4}">${labels[0]}</text><text x="${W - P}" y="${H - 4}" text-anchor="end">${labels.at(-1)}</text>
  </svg>`;
}

views.test = () => {
  const tests = state.tests;
  return `
    <div class="kicker">Toutes les 4 semaines</div>
    <h1 class="display xl">Test d'aptitude</h1>
    <p class="sub">À faire reposé. Barème indicatif sur 100 (20 points par épreuve), non officiel.</p>
    <form id="test-form" class="glass card">
      <label>Date</label><input type="date" name="date" value="${todayISO()}" required>
      ${TEST_EVENTS.map((ev) => `<label>${ev.name} <span class="small">(0 pt : ${ev.id === "course" ? fmtRun(ev.min) : ev.min} · 20 pts : ${ev.id === "course" ? fmtRun(ev.max) : ev.max})</span></label>
        ${ev.id === "course" ? `<input name="course" placeholder="mm:ss" pattern="\\d{1,2}:\\d{2}">` : `<input name="${ev.id}" type="number" min="0" inputmode="numeric">`}`).join("")}
      <div class="btn-row"><button class="btn" type="submit">Enregistrer le test</button></div>
    </form>
    ${tests.length ? `
      <h2>Score global</h2><div class="glass card">${chart(tests.map((t) => testScore(t).total), tests.map((t) => t.date.slice(5)))}</div>
      <h2>Historique</h2>
      <div class="glass card" style="overflow-x:auto"><table>
        <tr><th>Date</th><th>Pomp.</th><th>Abdos</th><th>Tract.</th><th>Gain.</th><th>Course</th><th>Score</th><th></th></tr>
        ${tests.map((t, i) => `<tr><td>${t.date.slice(5)}</td><td class="num">${t.pompes ?? "—"}</td><td class="num">${t.abdos ?? "—"}</td>
          <td class="num">${t.tractions ?? "—"}</td><td class="num">${t.gainage ?? "—"}</td><td class="num">${fmtRun(t.course)}</td>
          <td class="num score">${testScore(t).total}</td><td><button class="del" data-deltest="${i}" aria-label="Supprimer">✕</button></td></tr>`).reverse().join("")}
      </table></div>` : ""}`;
};

views.history = () => {
  const s = state.sessions;
  const totals = {};
  s.forEach((x) => Object.entries(x.volume || {}).forEach(([k, v]) => (totals[k] = (totals[k] || 0) + v)));
  const time = s.reduce((a, x) => a + (x.durationSec || 0), 0);
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const weeks = {};
  s.forEach((x) => (weeks[x.week] = (weeks[x.week] || 0) + Object.entries(x.volume || {}).filter(([k]) => EXERCISES[k]?.unit === "reps").reduce((a, [, v]) => a + v, 0)));
  const wk = Object.keys(weeks).map(Number).sort((a, b) => a - b);
  const pushTotal = Object.entries(totals).filter(([k]) => k.startsWith("pompes")).reduce((a, [, v]) => a + v, 0);
  return `
    <div class="kicker">Historique</div>
    <h1 class="display xl">Journal</h1>
    <div class="stats">
      <div class="stat glass"><div class="v">${s.length}</div><div class="l">Séances</div></div>
      <div class="stat glass"><div class="v">${Math.round(time / 60)}</div><div class="l">Minutes</div></div>
      <div class="stat glass"><div class="v">${pushTotal}</div><div class="l">Pompes</div></div>
    </div>
    ${wk.length ? `<h2>Répétitions par semaine</h2><div class="glass card">${chart(wk.map((w) => weeks[w]), wk.map((w) => "S" + w))}</div>` : ""}
    ${top.length ? `<h2>Totaux</h2><div class="glass card"><ul class="ex-list">${top.map(([k, v]) => `<li><span>${esc(EXERCISES[k]?.name || k)}</span><span class="qty">${EXERCISES[k]?.unit === "sec" ? fmtTime(v) : v}</span></li>`).join("")}</ul></div>` : ""}
    <h2>Séances</h2>
    ${s.length ? s.map((x, i) => `<div class="glass card"><div class="row"><div><b>${esc(x.name)}</b><div class="small muted">${fmtDate(x.date)} · semaine ${x.week} · ${fmtTime(x.durationSec)}</div></div>
      <button class="del" data-delsession="${i}" aria-label="Supprimer">✕</button></div></div>`).reverse().join("")
      : `<p class="muted">Aucune séance pour l'instant. Première mission : onglet Séance.</p>`}`;
};

views.settings = () => `
  <div class="kicker">Paramètres</div>
  <h1 class="display xl">Réglages</h1>
  <form id="settings-form" class="glass card">
    <label>Niveau</label>
    <select name="level">${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}" ${state.profile.level === k ? "selected" : ""}>${l.label} (conseillé : ${l.days} séances/sem.)</option>`).join("")}</select>
    <label>Séances par semaine</label>
    <select name="days">${Object.keys(WEEK_PLANS).map((d) => `<option ${+d === state.profile.days ? "selected" : ""}>${d}</option>`).join("")}</select>
    <label>Début du programme</label>
    <input type="date" name="startDate" value="${state.profile.startDate}">
    <div class="btn-row"><button class="btn" type="submit">Enregistrer</button></div>
  </form>
  <div class="glass card">
    <p class="small muted" style="margin-top:0">Remet les variantes d'exercices au point de départ de ton niveau.</p>
    <button class="btn secondary" id="recalibrate">Réinitialiser les progressions</button>
  </div>
  <h2>Données</h2>
  <div class="glass card">
    <p class="small muted" style="margin-top:0">Tout est stocké sur cet appareil. Exporte régulièrement pour sauvegarder ou changer de téléphone.</p>
    <div class="btn-row"><button class="btn secondary" id="export">Exporter (JSON)</button><button class="btn secondary" id="import">Importer</button></div>
    <input type="file" id="import-file" accept="application/json" class="hidden">
    <div class="btn-row"><button class="btn danger" id="reset">Tout effacer</button></div>
  </div>
  <p class="small muted">Consulte un médecin avant de commencer un programme intensif. Échauffe-toi et arrête en cas de douleur articulaire.</p>`;

function render() {
  $("#view").innerHTML = views[tab]();
  $("#week-badge").textContent = `S${currentWeek()} · ${LEVELS[state.profile.level].label.toUpperCase()}`;
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
}
function go(t) { tab = t; render(); window.scrollTo(0, 0); }

/* =====================================================================
   Événements
   ===================================================================== */
document.querySelector(".tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(b.dataset.tab); });
$("#settings-btn").addEventListener("click", () => go("settings"));

$("#view").addEventListener("click", (e) => {
  const link = e.target.closest("[data-goto]");
  const t = e.target.closest("button");
  if (!t && link) return go(link.dataset.goto);
  if (!t) return;
  const d = t.dataset;
  const lg = () => dayLog();
  if (d.start) startWorkout(d.start);
  else if (d.setvar) {
    const [fam, v] = d.setvar.split(":");
    state.progress[fam] = { v: +v, reps: FAMILIES[fam].start }; save(); render();
    toast(`${FAMILIES[fam].name} : ${EXERCISES[FAMILIES[fam].ladder[+v]].name}`);
  }
  else if (d.swap) { state.nutri.choice = state.nutri.choice || {}; state.nutri.choice[d.swap] = ((state.nutri.choice[d.swap] || 0) + 1) % MEALS[d.swap].length; save(); render(); }
  else if (d.eat) { lg().meals[d.eat] = !lg().meals[d.eat]; save(); render(); }
  else if (d.water) { const t2 = nutriTargets(state.nutri).water; lg().water = Math.max(0, Math.min(t2 + 4, lg().water + +d.water)); save(); render(); }
  else if (d.stack) { const st = (state.nutri.stack = state.nutri.stack || []); const i = st.indexOf(d.stack); i >= 0 ? st.splice(i, 1) : st.push(d.stack); save(); render(); }
  else if (d.supp) { lg().supps[d.supp] = !lg().supps[d.supp]; save(); render(); }
  else if (d.deltest != null) { if (confirm("Supprimer ce test ?")) { state.tests.splice(+d.deltest, 1); save(); render(); } }
  else if (d.delsession != null) { if (confirm("Supprimer cette séance ?")) { state.sessions.splice(+d.delsession, 1); save(); render(); } }
  else if (t.id === "recalibrate") { if (confirm("Réinitialiser toutes les progressions ?")) { state.progress = initialProgress(state.profile.level); save(); render(); toast("Progressions réinitialisées"); } }
  else if (t.id === "export") {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `calimil-${todayISO()}.json` });
    a.click(); URL.revokeObjectURL(a.href);
  } else if (t.id === "import") $("#import-file").click();
  else if (t.id === "reset") { if (confirm("Effacer toutes les données ? Action irréversible.")) { state = defaultState(); save(); render(); toast("Données effacées"); } }
});

$("#view").addEventListener("change", async (e) => {
  if (e.target.id !== "import-file") return;
  try {
    const data = JSON.parse(await e.target.files[0].text());
    if (!data.profile || !Array.isArray(data.sessions)) throw new Error();
    state = { ...defaultState(), ...data };
    if (!data.progress) state.progress = initialProgress(state.profile.level);
    save(); render(); toast("Import réussi");
  } catch (_) { toast("Fichier invalide"); }
});

$("#view").addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  if (e.target.id === "settings-form") {
    state.profile = { level: fd.get("level"), days: +fd.get("days"), startDate: fd.get("startDate") || todayISO() };
    save(); render(); toast("Réglages enregistrés");
  } else if (e.target.id === "test-form") {
    const num = (k) => (fd.get(k) === "" ? null : +fd.get(k));
    const t = { date: fd.get("date"), pompes: num("pompes"), abdos: num("abdos"), tractions: num("tractions"), gainage: num("gainage"), course: parseRun(fd.get("course")) };
    state.tests.push(t); state.tests.sort((a, b) => a.date.localeCompare(b.date)); save();
    render(); toast(`Score : ${testScore(t).total}/100`);
  } else if (e.target.id === "nutri-form") {
    state.nutri = { ...(state.nutri || {}), sex: fd.get("sex"), age: +fd.get("age"), height: +fd.get("height"), weight: +fd.get("weight"), activity: +fd.get("activity"), goal: fd.get("goal") };
    save(); render(); toast(`Cible : ${nutriTargets(state.nutri).kcal} kcal/jour`);
  }
});

if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
render();
