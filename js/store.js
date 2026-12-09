// Datenhaltung: alles liegt lokal auf dem Gerät (localStorage).
import { EXERCISES, DEFAULT_PLAN, exerciseById, sortByOrder } from './data/exercises.js';
import { RANKS } from './data/ranks.js';

const KEY = 'anniAnabol.v1';
const listeners = new Set();

function freshState() {
  const targets = {};
  for (const ex of EXERCISES) targets[ex.id] = { ...ex.target };
  return {
    version: 1,
    logs: [], // { id, date:'YYYY-MM-DD', ts, exerciseId, sets:[{reps}|{sec}] }
    plan: structuredClone(DEFAULT_PLAN),
    targets,
    settings: { workerUrl: '', pushEnabled: false },
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshState();
    const s = JSON.parse(raw);
    const base = freshState();
    // neue Übungen bekommen ihr Startziel
    s.targets = { ...base.targets, ...(s.targets || {}) };
    s.plan = migratePlan(s.plan, s.targets) || base.plan;
    s.logs = s.logs || [];
    s.settings = { ...base.settings, ...(s.settings || {}) };
    return s;
  } catch {
    return freshState();
  }
}

// Alter Plan (feste Übungen je Wochentag) -> A/B-Ganzkörperplan, Tage und Uhrzeiten bleiben
function migratePlan(plan, targets) {
  if (!plan) return null;
  if (plan.version === 2) {
    // v3: Box Jumps raus, Hip Thrusts statt Glute Bridge
    plan.A = plan.A.filter((id) => id !== 'boxjump').map((id) => (id === 'glutebridge' ? 'hipthrust' : id));
    plan.B = plan.B.filter((id) => id !== 'boxjump').map((id) => (id === 'glutebridge' ? 'hipthrust' : id));
    plan.A = sortByOrder([...new Set(plan.A)]);
    plan.B = sortByOrder([...new Set(plan.B)]);
    if (targets.hipthrust) targets.hipthrust = { ...targets.hipthrust, sets: 2 };
    plan.version = 3;
  }
  if (plan.version === 3) {
    // v4: Reverse Lunges als Beinübung in Plan A (statt Box Jumps)
    if (!plan.A.includes('reverselunge') && !plan.B.includes('reverselunge')) plan.A = sortByOrder([...plan.A, 'reverselunge']);
    plan.version = 4;
  }
  if (plan.version === 4) return plan;
  const next = structuredClone(DEFAULT_PLAN);
  if (plan.days && Object.keys(plan.days).length) {
    next.days = {};
    for (const [d, v] of Object.entries(plan.days)) next.days[d] = { time: v.time || '18:00' };
  }
  // Der neue Plan arbeitet mit 2 Sätzen pro Übung
  for (const id of [...next.A, ...next.B]) {
    if (targets[id]) targets[id] = { ...targets[id], sets: 2 };
  }
  return next;
}

export const state = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Speichern fehlgeschlagen', e);
  }
  for (const fn of listeners) fn(state);
}

export const onChange = (fn) => listeners.add(fn);

// ---------- Datum ----------
export const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseIso = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const weekday = (d) => ((d.getDay() + 6) % 7) + 1; // 1 = Mo … 7 = So
export const WD = ['', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const WD_LONG = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export function mondayOf(d) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - (weekday(m) - 1));
  return m;
}
export const fmtSec = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${pad(s % 60)} min` : `${s} s`);

// ---------- Logs ----------
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function addLog(exerciseId, sets, date = isoDate(), extra = {}) {
  const log = { id: uid(), date, ts: Date.now(), exerciseId, sets, ...extra };
  state.logs.push(log);
  save();
  return log;
}

export function deleteLog(id) {
  const i = state.logs.findIndex((l) => l.id === id);
  if (i >= 0) state.logs.splice(i, 1);
  save();
}

export const logsOn = (date) => state.logs.filter((l) => l.date === date);
export const trainedDates = () => new Set(state.logs.map((l) => l.date));

export function logValue(log) {
  const ex = exerciseById(log.exerciseId);
  if (!ex) return 0;
  return ex.type === 'hold'
    ? Math.max(0, ...log.sets.map((s) => s.sec || 0))
    : log.sets.reduce((a, s) => a + (s.reps || 0), 0);
}

export function describeSets(log) {
  const ex = exerciseById(log.exerciseId);
  if (!ex) return '';
  return ex.type === 'hold'
    ? log.sets.map((s) => fmtSec(s.sec)).join(' · ')
    : log.sets.map((s) => s.reps).join(' · ') + ' Wdh.';
}

// ---------- Ziele & Progression ----------
export const targetOf = (id) => state.targets[id] || exerciseById(id)?.target;

export function targetText(id) {
  const ex = exerciseById(id);
  const t = targetOf(id);
  if (!ex || !t) return '';
  return ex.type === 'hold' ? `${t.sets} × ${fmtSec(t.sec)}` : `${t.sets} × ${t.reps}`;
}

// Progression: Wie viele Trainings in Folge zählen und was "deutlich drüber" heißt.
const STREAK = 3;
const JUMP_MARGIN = { reps: 2, sec: 10 };

/** Die besten n Satzwerte eines Logs (fehlende Sätze zählen als 0). */
const bestSets = (log, key, n) => {
  const vals = log.sets.map((s) => s[key] || 0).sort((a, b) => b - a);
  return Array.from({ length: n }, (_, i) => vals[i] || 0);
};

/**
 * Serie der letzten Trainings dieser Übung unter dem aktuellen Ziel.
 * { met, over, need, recent }: met = Trainings in Folge mit Ziel erreicht,
 * over = davon in Folge in jedem Satz deutlich drüber. Ein verpasstes Ziel
 * oder eine Zieländerung beendet die Serie.
 */
export function progressStreak(exerciseId) {
  const ex = exerciseById(exerciseId);
  const t = targetOf(exerciseId);
  if (!ex || !t) return null;
  const key = ex.type === 'hold' ? 'sec' : 'reps';
  const logs = state.logs.filter((l) => l.exerciseId === exerciseId).sort((a, b) => b.ts - a.ts);
  let met = 0, over = 0, overRun = true;
  const recent = [];
  for (const l of logs) {
    if ((l.target?.[key] ?? t[key]) !== t[key]) break;
    const best = bestSets(l, key, t.sets);
    if (!best.every((v) => v >= t[key])) break;
    met++;
    if (overRun && best.every((v) => v >= t[key] + JUMP_MARGIN[key])) { over++; recent.push(best); } else overRun = false;
    if (met >= STREAK) break;
  }
  return { key, met, over, need: STREAK, recent };
}

/**
 * Progression nach dem Speichern einer Übung. Gibt das neue Ziel zurück (mit jumped=true,
 * wenn es auf das echte Niveau gesprungen ist) oder null.
 * 1. Sprung sofort: in diesem Training jeder Satz deutlich über dem Ziel (2 Wdh. bzw. 10 s)
 *    → Ziel = schwächster Satz dieses Trainings (Sekunden auf 5 abgerundet).
 *    Beispiel: Ziel 12, geschafft 18 und 19 → nächstes Ziel 18.
 * 2. Sonst: 3 Trainings in Folge Ziel in allen Sätzen erreicht → +1 Wdh. bzw. +5 s.
 * Danach beginnt die Serie unter dem neuen Ziel von vorn.
 */
export function applyProgression(exerciseId) {
  const t = targetOf(exerciseId);
  const st = progressStreak(exerciseId);
  if (!st || !st.met) return null;
  const { key } = st;
  if (st.over >= 1) {
    let level = Math.min(...st.recent[0]);
    if (key === 'sec') level = Math.floor(level / 5) * 5;
    if (level > t[key]) {
      const next = { ...t, [key]: level };
      state.targets[exerciseId] = next;
      save();
      return { ...next, jumped: true };
    }
  }
  if (st.met < STREAK) return null;
  const next = { ...t, [key]: t[key] + (key === 'sec' ? 5 : 1) };
  state.targets[exerciseId] = next;
  save();
  return next;
}

/**
 * Wie lief eine Übung im Vergleich zum Ziel, das beim Training galt?
 * { target, best, met (alle Sätze erreicht), exceeded (deutlich drüber), ratio, progressed (Ziel ist seitdem gestiegen) }
 */
export function logResult(log) {
  const ex = exerciseById(log.exerciseId);
  const now = targetOf(log.exerciseId);
  const t = log.target || now;
  if (!ex || !t) return null;
  const key = ex.type === 'hold' ? 'sec' : 'reps';
  const best = bestSets(log, key, t.sets);
  const met = best.every((v) => v >= t[key]);
  const exceeded = met && best.every((v) => v >= t[key] + JUMP_MARGIN[key]);
  const ratio = best.reduce((a, v) => a + Math.min(1.5, v / t[key]), 0) / best.length;
  const progressed = !!now && now[key] > t[key];
  return { ex, key, target: t, now, best, met, exceeded, ratio, progressed };
}

/** Das nächste Training nach heute: { date, label, time } oder null. */
export function nextSession(date = new Date()) {
  const mv = state.plan.moved || {};
  const d = new Date(date);
  for (let i = 1; i <= 21; i++) {
    d.setDate(d.getDate() + 1);
    if (mv[isoDate(d)]) continue;
    const p = planFor(d);
    if (p) return { ...p, date: new Date(d), inDays: i };
  }
  return null;
}

// ---------- Plan ----------
/** A oder B an einem Trainingstag: die Plantage ab dem Starttag werden abwechselnd gezählt. */
export function planLabel(date) {
  const p = state.plan;
  if (!p.days[weekday(date)]) return null;
  if (!p.start) {
    p.start = isoDate(date);
    save();
  }
  const start = parseIso(p.start);
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let n = 0;
  const d = new Date(start);
  const dir = day >= start ? 1 : -1;
  while (dir > 0 ? d < day : d > day) {
    if (dir < 0) d.setDate(d.getDate() - 1);
    if (p.days[weekday(d)]) n++;
    if (dir > 0) d.setDate(d.getDate() + 1);
  }
  return n % 2 === 0 ? 'A' : 'B';
}

/** Plan eines Tages: { time, label: 'A'|'B', exercises } oder null an Ruhetagen. */
export function planFor(date) {
  const day = state.plan.days[weekday(date)];
  if (!day) return null;
  const label = planLabel(date);
  return { time: day.time, label, exercises: sortByOrder(state.plan[label] || []) };
}

/**
 * Das Training, das heute dran ist: { time, label, exercises, date, planned, pulled }.
 * Es gibt kein Extra-Training: Wer an einem freien Tag eincheckt, zieht das nächste
 * geplante Training vor. Die A/B-Folge der übrigen Tage bleibt dabei unverändert.
 * state.plan.moved merkt sich { geplanterTag: tatsächlicherTag | 'skip' } für vorgezogene,
 * nachgeholte und ausgelassene Trainings; state.plan.choice die Auswahl des Tages.
 */
export function sessionPlan(date = new Date()) {
  const iso = isoDate(date);
  const mv = state.plan.moved || {};
  // Schon heute vorgezogen und angefangen → dabei bleiben
  const from = Object.keys(mv).find((k) => mv[k] === iso);
  if (from) {
    const d = parseIso(from);
    const p = planFor(d);
    if (p) return { ...p, date: d, planned: from, pulled: true };
  }
  // Heute schon ausgewählt (verpasstes Training nachholen oder nächstes)
  const ch = state.plan.choice;
  if (ch && ch.date === iso) {
    const d = parseIso(ch.planned);
    const p = planFor(d);
    if (p) return { ...p, date: d, planned: ch.planned, pulled: ch.planned !== iso };
  }
  // Regulärer Trainingstag (sofern nicht schon vorher erledigt)
  if (!mv[iso]) {
    const p = planFor(date);
    if (p) return { ...p, date: new Date(date), planned: iso, pulled: false };
  }
  // Sonst das nächste geplante Training vorziehen
  const d = new Date(date);
  for (let i = 1; i <= 21; i++) {
    d.setDate(d.getDate() + 1);
    const k = isoDate(d);
    if (mv[k]) continue;
    const q = planFor(d);
    if (q) return { ...q, date: new Date(d), planned: k, pulled: true };
  }
  return null;
}

const MISSED_DAYS = 7; // so weit zurück wird nach verpassten Trainings gefragt
const MISSED_MAX = 2; // höchstens so viele werden zum Nachholen angeboten

/**
 * Verpasste Trainings der letzten 7 Tage (neueste zuerst): geplant, aber an dem Tag
 * nichts trainiert und weder vorgezogen, nachgeholt noch übersprungen.
 */
export function missedSessions(date = new Date(), max = MISSED_MAX) {
  const iso = isoDate(date);
  const mv = state.plan.moved || {};
  const start = state.plan.start;
  const usedAs = new Set(Object.values(mv)); // Tage, an denen ein anderes Training lief
  const out = [];
  const d = new Date(date);
  for (let i = 1; i <= MISSED_DAYS; i++) {
    d.setDate(d.getDate() - 1);
    const k = isoDate(d);
    if (start && k < start) break;
    if (mv[k]) continue;
    const p = planFor(d);
    if (!p) continue;
    if (logsOn(k).length && !usedAs.has(k)) continue; // am Tag selbst trainiert
    out.push({ ...p, date: new Date(d), planned: k, pulled: true });
  }
  return out.filter((m) => m.planned < iso).slice(0, max);
}

/** Muss heute gefragt werden, welches Training dran ist? Gibt die Auswahl zurück oder null. */
export function sessionChoice(date = new Date()) {
  const iso = isoDate(date);
  const mv = state.plan.moved || {};
  if (Object.values(mv).includes(iso)) return null; // heute schon angefangen
  if (state.plan.choice && state.plan.choice.date === iso) return null;
  const missed = missedSessions(date);
  if (!missed.length) return null;
  const regular = sessionPlan(date);
  return { missed, regular };
}

/** Auswahl für heute merken (geplanter Tag des gewählten Trainings). */
export function chooseSession(planned, date = new Date()) {
  state.plan.choice = { date: isoDate(date), planned };
  save();
}

/** Beim ersten gespeicherten Satz: vorgezogenes/nachgeholtes Training festhalten,
 *  übrige verpasste Trainings gelten dann als ausgelassen. */
export function commitSession(date = new Date()) {
  const ses = sessionPlan(date);
  if (!ses) return ses;
  const iso = isoDate(date);
  const mv = (state.plan.moved ||= {});
  const missed = missedSessions(date, Infinity).filter((m) => m.planned !== ses.planned);
  if (!ses.pulled && !missed.length) return ses;
  if (ses.pulled ? mv[ses.planned] !== iso : missed.length) {
    if (ses.pulled) mv[ses.planned] = iso;
    for (const m of missed) mv[m.planned] = 'skip';
    // alte Einträge aufräumen (älter als 60 Tage)
    const old = new Date(date);
    old.setDate(old.getDate() - 60);
    for (const k of Object.keys(mv)) if (k < isoDate(old)) delete mv[k];
    save();
  }
  return ses;
}

/** Alle Übungen, die in Plan A oder B vorkommen (in Trainings-Reihenfolge). */
export const planExercises = () => sortByOrder([...new Set([...(state.plan.A || []), ...(state.plan.B || [])])]);

/** A und B tauschen (z. B. nach einem ausgefallenen Training). */
export function swapAB() {
  const p = state.plan;
  if (!Object.keys(p.days).length) return;
  const today = new Date();
  // Starttag um einen Trainingstag verschieben
  const d = parseIso(p.start || isoDate(today));
  do d.setDate(d.getDate() - 1); while (!p.days[weekday(d)]);
  p.start = isoDate(d);
  save();
}
export const plannedDaysPerWeek = () => Object.keys(state.plan.days).length;

// ---------- Statistik ----------
export function xpTotal() {
  let xp = 0;
  for (const l of state.logs) {
    for (const s of l.sets) xp += (s.reps || 0) + Math.round((s.sec || 0) / 2);
  }
  return xp;
}
/**
 * Fuchs-Stufe nach Anzahl der Trainingstage:
 * { lvl, title, line, count, next (nächste Stufe oder null), toNext (Trainings), progress 0..1 }.
 */
export function level() {
  const count = trainedDates().size;
  let i = 0;
  while (i + 1 < RANKS.length && count >= RANKS[i + 1].from) i++;
  const r = RANKS[i], next = RANKS[i + 1] || null;
  return {
    ...r, count, next,
    toNext: next ? next.from - count : 0,
    progress: next ? (count - r.from) / (next.from - r.from) : 1,
  };
}

export function trainedDaysInWeek(monday) {
  const dates = trainedDates();
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    if (dates.has(isoDate(d))) n++;
  }
  return n;
}

/** Wochen-Serie: wie viele Wochen am Stück das Wochenziel (Anzahl Plantage) erreicht wurde. */
export function weekStreak() {
  const goal = Math.max(1, plannedDaysPerWeek());
  let mon = mondayOf(new Date());
  let streak = trainedDaysInWeek(mon) >= goal ? 1 : 0;
  for (let i = 0; i < 520; i++) {
    mon.setDate(mon.getDate() - 7);
    if (trainedDaysInWeek(mon) >= goal) streak++;
    else break;
  }
  return streak;
}

export function bestOf(exerciseId) {
  const logs = state.logs.filter((l) => l.exerciseId === exerciseId);
  if (!logs.length) return null;
  const ex = exerciseById(exerciseId);
  if (ex.type === 'hold') return Math.max(...logs.flatMap((l) => l.sets.map((s) => s.sec)));
  return Math.max(...logs.flatMap((l) => l.sets.map((s) => s.reps)));
}

// ---------- Backup ----------
export function exportJson() {
  return JSON.stringify(state, null, 2);
}
export function importJson(text) {
  const s = JSON.parse(text);
  if (!s || !Array.isArray(s.logs)) throw new Error('Keine gültige Anni-Anabol-Sicherung');
  Object.assign(state, freshState(), s);
  save();
}
