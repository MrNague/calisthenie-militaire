"use strict";

/* ---------- État persistant ---------- */
const STORE_KEY = "calimil.v1";
const todayISO = () => new Date().toISOString().slice(0, 10);

const defaultState = () => ({
  profile: { level: "soldat", days: 4, startDate: todayISO() },
  sessions: [], // {date, templateId, name, week, durationSec, volume:{exId: qty}}
  tests: [],    // {date, pompes, abdos, tractions, gainage, course}
});

let state = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && s.profile) return { ...defaultState(), ...s };
  } catch (_) {}
  return defaultState();
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

/* ---------- Utilitaires ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtTime = (sec) => { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };
const fmtDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
const daysBetween = (a, b) => Math.floor((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

/* ---------- Programme & progression ---------- */
function currentWeek() {
  return Math.max(1, Math.floor(daysBetween(state.profile.startDate, todayISO()) / 7) + 1);
}
function isDeload(week) { return week % 4 === 0; }
function weekFactor(week) {
  const f = Math.min(2, 1 + 0.06 * (week - 1));
  return isDeload(week) ? f * 0.7 : f;
}
function weekStartISO(week) {
  const d = new Date(state.profile.startDate + "T12:00:00");
  d.setDate(d.getDate() + (week - 1) * 7);
  return d.toISOString().slice(0, 10);
}
function sessionsThisWeek() {
  const w = currentWeek();
  return state.sessions.filter((s) => s.week === w);
}
function weekPlan() { return WEEK_PLANS[state.profile.days] || WEEK_PLANS[4]; }

function nextTemplateId() {
  const plan = weekPlan();
  const done = sessionsThisWeek().map((s) => s.templateId);
  return plan.find((id) => !done.includes(id)) || null;
}

function scale(qty, unit, factor) {
  const v = qty * factor;
  return unit === "sec" ? Math.max(10, Math.round(v / 5) * 5) : Math.max(1, Math.round(v));
}

// Construit une séance concrète (liste d'étapes) à partir d'un modèle.
function buildWorkout(templateId, week = currentWeek()) {
  const t = TEMPLATES.find((x) => x.id === templateId);
  const lvl = LEVELS[state.profile.level];
  const f = lvl.mult * weekFactor(week);
  const steps = [];
  const summary = [];
  const work = (exId, qty, extra = {}) => ({ kind: "work", exId, qty, unit: EXERCISES[exId].unit, ...extra });
  const rest = (sec, label = "Récupération") => ({ kind: "rest", sec, label });

  steps.push(work("jumping_jacks", 60, { warmup: true }));
  steps.push(rest(15, "Prépare-toi"));

  if (t.type === "circuit") {
    const items = t.items.map(([id, q]) => [id, scale(q, EXERCISES[id].unit, f)]);
    items.forEach(([id, q]) => summary.push([id, `${t.rounds} × ${q}${EXERCISES[id].unit === "sec" ? " s" : ""}`]));
    for (let r = 1; r <= t.rounds; r++) {
      items.forEach(([id, q], i) => {
        steps.push(work(id, q, { round: r, rounds: t.rounds }));
        const last = i === items.length - 1;
        if (!(last && r === t.rounds)) steps.push(rest(last ? lvl.rest + 30 : Math.round(lvl.rest / 3), last ? `Fin du tour ${r}` : "Transition"));
      });
    }
  } else if (t.type === "pyramide") {
    const lf = lvl.mult * (isDeload(week) ? 0.7 : 1);
    const rungs = t.steps.map((s) => Math.max(1, Math.round(s * lf + (week - 1) * 0.3)));
    t.items.forEach(([id, m]) => summary.push([id, rungs.map((s) => s * m).join("-")]));
    rungs.forEach((s, ri) => {
      t.items.forEach(([id, m]) => steps.push(work(id, s * m, { round: ri + 1, rounds: rungs.length })));
      if (ri < rungs.length - 1) steps.push(rest(Math.round(lvl.rest / 2), `Palier ${ri + 1}/${rungs.length} terminé`));
    });
  } else if (t.type === "emom") {
    const minutes = Math.round(t.minutes * (isDeload(week) ? 0.75 : 1));
    const items = t.items.map(([id, q]) => [id, scale(q, EXERCISES[id].unit, f)]);
    items.forEach(([id, q]) => summary.push([id, `${Math.ceil(minutes / items.length)} × ${q}${EXERCISES[id].unit === "sec" ? " s" : ""}`]));
    for (let m = 0; m < minutes; m++) {
      const [id, q] = items[m % items.length];
      steps.push(work(id, q, { emom: true, round: m + 1, rounds: minutes }));
    }
  }
  return { templateId, name: t.name, type: t.type, week, steps, summary };
}

const TYPE_LABEL = { circuit: "Circuit", pyramide: "Pyramide", emom: "EMOM" };

/* ---------- Audio / vibration / écran ---------- */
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

/* ---------- Lecteur de séance ---------- */
const player = { w: null, i: 0, timer: null, remaining: 0, running: false, startedAt: 0, done: {} };

function startWorkout(templateId) {
  player.w = buildWorkout(templateId);
  player.i = 0; player.done = {}; player.startedAt = Date.now();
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
  if (s.kind === "rest") { player.remaining = s.sec; runTimer(); }
  else if (s.emom) { player.remaining = 60; runTimer(); }
  else if (s.unit === "sec") { player.remaining = s.qty; }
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
  if (s.kind === "work" && !s.warmup) player.done[s.exId] = (player.done[s.exId] || 0) + s.actual;
  player.i++;
  enterStep();
}

function finishWorkout() {
  stopTimer(); keepAwake(false);
  const w = player.w;
  state.sessions.push({
    date: todayISO(), templateId: w.templateId, name: w.name, week: w.week,
    durationSec: Math.round((Date.now() - player.startedAt) / 1000), volume: player.done,
  });
  save();
  $("#player").classList.add("hidden");
  player.w = null;
  toast("Séance enregistrée. Bon travail, soldat !");
  render();
}

function quitWorkout() {
  if (!confirm("Abandonner la séance ? Rien ne sera enregistré.")) return;
  stopTimer(); keepAwake(false);
  $("#player").classList.add("hidden");
  player.w = null;
}

function renderPlayer() {
  const w = player.w; if (!w) return;
  const s = w.steps[player.i];
  const next = w.steps.slice(player.i + 1).find((x) => x.kind === "work");
  const pct = (player.i / w.steps.length) * 100;
  const ex = s.kind === "work" ? EXERCISES[s.exId] : null;
  const roundInfo = s.round ? `${w.type === "emom" ? "Minute" : w.type === "pyramide" ? "Palier" : "Tour"} ${s.round}/${s.rounds}` : (s.warmup ? "Échauffement" : "");

  let center = "", actions = "";
  if (s.kind === "rest") {
    center = `<div class="kind rest">${esc(s.label)}</div><div class="big">${fmtTime(player.remaining)}</div>`;
    actions = `<button class="btn secondary" data-act="add15">+15 s</button><button class="btn" data-act="skip">Passer ▸</button>`;
  } else if (s.emom) {
    center = `<div class="kind">${roundInfo} · EMOM</div><div class="name">${esc(ex.name)}</div>
      <div class="big">${s.unit === "sec" ? s.qty + " s" : s.qty}</div>
      <div class="cue">${esc(ex.cue)}</div><div class="kind">Minute suivante dans ${fmtTime(player.remaining)}</div>`;
    actions = `<button class="btn" data-act="skip">Minute suivante ▸</button>`;
  } else if (s.unit === "sec") {
    center = `<div class="kind">${roundInfo}</div><div class="name">${esc(ex.name)}</div>
      <div class="big">${fmtTime(player.remaining)}</div><div class="cue">${esc(ex.cue)}</div>`;
    actions = player.running
      ? `<button class="btn secondary" data-act="pause">Pause</button><button class="btn" data-act="skip">Terminé ✓</button>`
      : `<button class="btn" data-act="go">${player.remaining < s.qty ? "Reprendre" : "Go !"}</button><button class="btn secondary" data-act="skip">Passer</button>`;
  } else {
    center = `<div class="kind">${roundInfo}</div><div class="name">${esc(ex.name)}</div>
      <div class="stepper"><button data-act="minus">−</button><div class="big">${s.actual}</div><button data-act="plus">+</button></div>
      <div class="small muted">objectif : ${s.qty} reps</div><div class="cue">${esc(ex.cue)}</div>`;
    actions = `<button class="btn" data-act="skip">Fait ✓</button>`;
  }
  const nextTxt = next ? `Ensuite : ${EXERCISES[next.exId].name} — ${next.unit === "sec" ? next.qty + " s" : next.qty}` : "Dernier effort !";

  $("#player").innerHTML = `
    <div class="top"><div><div class="tag">${TYPE_LABEL[w.type]}</div> <b>${esc(w.name)}</b></div>
      <button class="close" data-act="quit">✕</button></div>
    <div class="progress"><div style="width:${pct}%"></div></div>
    <div class="small muted">Écoulé ${fmtTime((Date.now() - player.startedAt) / 1000)}</div>
    <div class="stage">${center}<div class="next">${esc(nextTxt)}</div></div>
    <div class="btn-row">${actions}</div>`;
}

$("#player").addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]")?.dataset.act; if (!act) return;
  const s = player.w.steps[player.i];
  if (act === "quit") quitWorkout();
  else if (act === "skip") completeStep();
  else if (act === "go") { beep(990, 0.2); runTimer(); }
  else if (act === "pause") { stopTimer(); renderPlayer(); }
  else if (act === "add15") { player.remaining += 15; renderPlayer(); }
  else if (act === "plus") { s.actual++; renderPlayer(); }
  else if (act === "minus") { s.actual = Math.max(0, s.actual - 1); renderPlayer(); }
});

/* ---------- Vues ---------- */
let tab = "today";
const views = {};

function workoutCard(id, { hero = false, done = false } = {}) {
  const w = buildWorkout(id);
  const est = Math.round(w.steps.reduce((a, s) => a + (s.kind === "rest" ? s.sec : s.emom ? 60 : s.unit === "sec" ? s.qty : s.qty * 3), 0) / 60);
  return `<div class="card ${hero ? "hero" : ""}">
    <div class="row"><div><span class="tag">${TYPE_LABEL[w.type]}</span> <span class="tag">≈ ${est} min</span>${done ? ' <span class="tag">✓ faite</span>' : ""}</div><span class="muted small">Séance ${id}</span></div>
    <h1>${esc(w.name)}</h1>
    <ul class="ex-list">${w.summary.map(([ex, q]) => `<li><span>${esc(EXERCISES[ex].name)}</span><span class="qty">${q}</span></li>`).join("")}</ul>
    <div class="btn-row"><button class="btn ${hero ? "" : "secondary"}" data-start="${id}">${hero ? "▶ Démarrer la séance" : "Démarrer"}</button></div>
  </div>`;
}

views.today = () => {
  const week = currentWeek();
  const nextId = nextTemplateId();
  const done = sessionsThisWeek().length;
  const total = state.sessions.length;
  const streak = (() => {
    let n = 0;
    for (let w = week - 1; w >= 1; w--) {
      if (state.sessions.filter((s) => s.week === w).length >= weekPlan().length) n++; else break;
    }
    return n + (done >= weekPlan().length ? 1 : 0);
  })();
  const ws = weekStartISO(week);
  const grid = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ws + "T12:00:00"); d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const did = state.sessions.some((s) => s.date === iso);
    return `<div class="${did ? "done" : ""} ${iso === todayISO() ? "today" : ""}">${d.toLocaleDateString("fr-FR", { weekday: "narrow" })}</div>`;
  }).join("");

  return `
    <h1>Semaine ${week}${isDeload(week) ? " · allègement" : ""}</h1>
    <p class="sub">Niveau ${LEVELS[state.profile.level].label} · ${done}/${weekPlan().length} séances cette semaine</p>
    <div class="week-grid" style="margin-bottom:16px">${grid}</div>
    ${nextId ? workoutCard(nextId, { hero: true })
      : `<div class="card hero"><h1>Mission accomplie ✔</h1><p class="sub">Toutes les séances de la semaine sont faites. Récupère, hydrate-toi, ou lance une séance bonus depuis l'onglet Programme.</p></div>`}
    <div class="stats">
      <div class="stat"><div class="v">${total}</div><div class="l">Séances</div></div>
      <div class="stat"><div class="v">${streak}</div><div class="l">Semaines complètes</div></div>
      <div class="stat"><div class="v">${lastScore() ?? "—"}</div><div class="l">Dernier test /100</div></div>
    </div>
    ${isDeload(week) ? `<p class="small muted">Semaine d'allègement : volume réduit de 30 % pour laisser le corps assimiler.</p>` : ""}`;
};

views.program = () => {
  const done = sessionsThisWeek().map((s) => s.templateId);
  const plan = weekPlan();
  const others = TEMPLATES.filter((t) => !plan.includes(t.id));
  return `
    <h1>Programme</h1>
    <p class="sub">${plan.length} séances par semaine. Volume +6 %/semaine, allègement toutes les 4 semaines.</p>
    <h2>Cette semaine</h2>
    ${plan.map((id) => workoutCard(id, { done: done.includes(id) })).join("")}
    ${others.length ? `<h2>Séances bonus</h2>${others.map((t) => workoutCard(t.id)).join("")}` : ""}`;
};

function testScore(t) {
  let total = 0;
  const parts = TEST_EVENTS.map((ev) => {
    const v = t[ev.id];
    if (v == null || v === "") return null;
    const p = Math.max(0, Math.min(1, (v - ev.min) / (ev.max - ev.min))) * 20;
    total += p; return Math.round(p * 10) / 10;
  });
  return { parts, total: Math.round(total) };
}
function lastScore() { const t = state.tests.at(-1); return t ? testScore(t).total : null; }
const parseRun = (s) => { if (!s) return null; const [m, sec = 0] = String(s).split(":").map(Number); return m + sec / 60; };
const fmtRun = (v) => (v == null ? "—" : fmtTime(v * 60));

function chart(values, labels) {
  if (values.length < 2) return `<p class="small muted">Au moins deux tests pour afficher la courbe.</p>`;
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
    <h1>Test d'aptitude</h1>
    <p class="sub">Fais le test toutes les 4 semaines, reposé. Barème indicatif sur 100 (20 pts par épreuve), non officiel.</p>
    <form id="test-form" class="card">
      <label>Date</label><input type="date" name="date" value="${todayISO()}" required>
      ${TEST_EVENTS.map((ev) => `<label>${ev.name} <span class="small">(0 pt : ${ev.id === "course" ? fmtRun(ev.min) : ev.min} · 20 pts : ${ev.id === "course" ? fmtRun(ev.max) : ev.max})</span></label>
        ${ev.id === "course" ? `<input name="course" placeholder="mm:ss" pattern="\\d{1,2}:\\d{2}">` : `<input name="${ev.id}" type="number" min="0" inputmode="numeric">`}`).join("")}
      <div class="btn-row"><button class="btn" type="submit">Enregistrer le test</button></div>
    </form>
    ${tests.length ? `
      <h2>Score global</h2><div class="card">${chart(tests.map((t) => testScore(t).total), tests.map((t) => t.date.slice(5)))}</div>
      <h2>Historique</h2>
      <div class="card" style="overflow-x:auto"><table>
        <tr><th>Date</th><th>Pomp.</th><th>Abdos</th><th>Tract.</th><th>Gain.</th><th>Course</th><th>Score</th><th></th></tr>
        ${tests.map((t, i) => `<tr><td>${t.date.slice(5)}</td><td class="num">${t.pompes ?? "—"}</td><td class="num">${t.abdos ?? "—"}</td>
          <td class="num">${t.tractions ?? "—"}</td><td class="num">${t.gainage ?? "—"}</td><td class="num">${fmtRun(t.course)}</td>
          <td class="num score">${testScore(t).total}</td><td><button class="close" style="background:none;border:0;color:var(--danger)" data-deltest="${i}">✕</button></td></tr>`).reverse().join("")}
      </table></div>` : ""}`;
};

views.history = () => {
  const s = state.sessions;
  const totals = {};
  s.forEach((x) => Object.entries(x.volume || {}).forEach(([k, v]) => (totals[k] = (totals[k] || 0) + v)));
  const time = s.reduce((a, x) => a + (x.durationSec || 0), 0);
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const weeks = {}; s.forEach((x) => (weeks[x.week] = (weeks[x.week] || 0) + Object.values(x.volume || {}).reduce((a, b) => a + b, 0)));
  const wk = Object.keys(weeks).map(Number).sort((a, b) => a - b);
  return `
    <h1>Journal</h1>
    <div class="stats" style="margin:12px 0">
      <div class="stat"><div class="v">${s.length}</div><div class="l">Séances</div></div>
      <div class="stat"><div class="v">${Math.round(time / 60)}</div><div class="l">Minutes</div></div>
      <div class="stat"><div class="v">${totals.pompes || 0}</div><div class="l">Pompes</div></div>
    </div>
    ${wk.length ? `<h2>Volume par semaine</h2><div class="card">${chart(wk.map((w) => weeks[w]), wk.map((w) => "S" + w))}</div>` : ""}
    ${top.length ? `<h2>Totaux</h2><div class="card"><ul class="ex-list">${top.map(([k, v]) => `<li><span>${esc(EXERCISES[k]?.name || k)}</span><span class="qty">${EXERCISES[k]?.unit === "sec" ? fmtTime(v) : v}</span></li>`).join("")}</ul></div>` : ""}
    <h2>Séances</h2>
    ${s.length ? s.map((x, i) => `<div class="card"><div class="row"><div><b>${esc(x.name)}</b><div class="small muted">${fmtDate(x.date)} · semaine ${x.week} · ${fmtTime(x.durationSec)}</div></div>
      <button class="close" style="background:none;border:0;color:var(--danger)" data-delsession="${i}">✕</button></div></div>`).reverse().join("")
      : `<p class="muted">Aucune séance pour l'instant. Première mission : onglet Séance.</p>`}`;
};

views.settings = () => `
  <h1>Réglages</h1>
  <form id="settings-form" class="card">
    <label>Niveau</label>
    <select name="level">${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}" ${state.profile.level === k ? "selected" : ""}>${l.label} (×${l.mult}, repos ${l.rest} s)</option>`).join("")}</select>
    <label>Séances par semaine</label>
    <select name="days">${Object.keys(WEEK_PLANS).map((d) => `<option ${+d === state.profile.days ? "selected" : ""}>${d}</option>`).join("")}</select>
    <label>Début du programme</label>
    <input type="date" name="startDate" value="${state.profile.startDate}">
    <div class="btn-row"><button class="btn" type="submit">Enregistrer</button></div>
  </form>
  <h2>Données</h2>
  <div class="card">
    <p class="small muted" style="margin-top:0">Tout est stocké sur cet appareil. Exporte régulièrement pour sauvegarder ou changer de téléphone.</p>
    <div class="btn-row"><button class="btn secondary" id="export">Exporter (JSON)</button><button class="btn secondary" id="import">Importer</button></div>
    <input type="file" id="import-file" accept="application/json" class="hidden">
    <div class="btn-row"><button class="btn danger" id="reset">Tout effacer</button></div>
  </div>
  <p class="small muted">Conseil : consulte un médecin avant de commencer un programme intensif. Échauffe-toi et arrête en cas de douleur articulaire.</p>`;

function render() {
  $("#view").innerHTML = views[tab]();
  const w = currentWeek();
  $("#week-badge").textContent = `S${w} · ${LEVELS[state.profile.level].label.toUpperCase()}`;
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  window.scrollTo(0, 0);
}

/* ---------- Événements ---------- */
document.querySelector(".tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  tab = b.dataset.tab; render();
});

$("#view").addEventListener("click", (e) => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.start) startWorkout(t.dataset.start);
  else if (t.dataset.deltest != null) { if (confirm("Supprimer ce test ?")) { state.tests.splice(+t.dataset.deltest, 1); save(); render(); } }
  else if (t.dataset.delsession != null) { if (confirm("Supprimer cette séance ?")) { state.sessions.splice(+t.dataset.delsession, 1); save(); render(); } }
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
    state = { ...defaultState(), ...data }; save(); render(); toast("Import réussi");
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
  }
});

if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
render();
