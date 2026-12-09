import { Studio, W, H } from './studio/scene.js';
import { STATIONS, exerciseById, WARMUP_STEPS, COOLDOWN_STEPS, COOLDOWN_MIN } from './data/exercises.js';
import { HYPE, KEEP_GOING } from './data/cheers.js';
import { state, onChange, isoDate, logsOn, sessionPlan, commitSession, sessionChoice, chooseSession, targetText, targetOf, logResult, progressStreak, nextSession, fmtSec, level, WD_LONG, weekday } from './store.js';
import { openSheet, closeSheet, esc, $, $$ } from './ui.js';
import { openTracker } from './tracker.js';
import { renderPlan } from './plan.js';
import { renderCalendar } from './calendar.js';
import { renderDashboard } from './dashboard.js';
import { syncPush, markTrainedToday } from './push.js';
import { showTitle } from './title.js';

// ---------- Studio ----------
const canvas = $('#studio');
const studio = new Studio(canvas, { onStation: openStation });
const bubble = $('#bubble');
const bubble2 = $('#bubble2');
let bubbleTimer, bubble2Timer;

function say(text, ms = 2600) {
  bubble.textContent = text;
  bubble.hidden = false;
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => (bubble.hidden = true), ms);
}
// Trainingspartner spricht
function buddySay(text, ms = 2400) {
  if (!studio.buddyOn) return;
  bubble2.textContent = text;
  bubble2.hidden = false;
  clearTimeout(bubble2Timer);
  bubble2Timer = setTimeout(() => (bubble2.hidden = true), ms);
}
// Sprechblasen folgen den Figuren
(function followBubble() {
  if (!bubble2.hidden) {
    const b = studio.buddy;
    const headY = b.mode === 'exercise' ? b.gy - 30 : b.mode === 'sit' ? b.gy - 38 : b.gy - 46;
    bubble2.style.left = `${Math.min(84, Math.max(16, (b.x / W) * 100))}%`;
    bubble2.style.top = `${Math.max(8, (headY / H) * 100)}%`;
  }
  if (!bubble.hidden) {
    const av = studio.av;
    const headY = av.mode === 'exercise' ? av.gy - 30 : av.gy - 46;
    bubble.style.left = `${Math.min(84, Math.max(16, (av.x / W) * 100))}%`;
    bubble.style.top = `${Math.max(8, (headY / H) * 100)}%`;
  }
  requestAnimationFrame(followBubble);
})();

const doneToday = () => new Set(logsOn(isoDate()).map((l) => l.exerciseId));

// Jedes Gerät zeigt nur die Übungen aus dem Training, das heute dran ist
// (an freien Tagen das vorgezogene nächste Training). Nie etwas außerhalb des Plans.
function openStation(stationId) {
  if (sessionChoice()) return withSession(() => openStation(stationId));
  const st = STATIONS[stationId];
  const plan = sessionPlan();
  if (!plan) {
    openSheet(`<h2>${stIcon(st.id)} ${esc(st.name)}</h2><p class="note">Es sind noch keine Trainingstage geplant. Leg sie im Tab <b>Plan</b> fest.</p>`);
    return;
  }
  const done = doneToday();
  const next = plan.exercises.find((id) => !done.has(id));
  const list = plan.exercises.map(exerciseById).filter((ex) => ex && ex.station === stationId);
  const items = list.map((ex) => `
    <div class="row">
      <div class="grow">
        ${esc(ex.name)} ${ex.id === next ? '<span class="tag">ALS NÄCHSTES</span>' : ''}
        <small>${ex.type === 'hold' ? '⏱ halten' : '🔁 Wiederholungen'} · Ziel ${targetText(ex.id)}${done.has(ex.id) ? ' · <span class="done">✔ erledigt</span>' : ''}</small>
      </div>
      <button class="btn small" data-ex="${ex.id}">LOS</button>
    </div>`).join('');
  const head = `<p class="note" style="margin-top:0">Heute aus Plan ${plan.label}${pulledText(plan)}:</p>`;
  const nx = next && exerciseById(next);
  const empty = !list.length
    ? `<p class="note">An diesem Gerät ist in Plan ${plan.label} nichts dran.${nx ? ` Als Nächstes: <b>${esc(nx.name)}</b> (${esc(STATIONS[nx.station].name)}).` : ''}</p>` : '';
  const el = openSheet(`<h2>${stIcon(st.id)} ${esc(st.name)}</h2>${head}${items}${empty}`);
  $$('[data-ex]', el).forEach((b) => (b.onclick = () => startExercise(b.dataset.ex)));
}

// ---------- Aufwärmen und Tagesansage ----------
const WARM_KEY = 'anniAnabol.warmup';
function warmedUp() {
  try { return localStorage.getItem(WARM_KEY) === isoDate(); } catch { return false; }
}
function setWarmedUp() {
  try { localStorage.setItem(WARM_KEY, isoDate()); } catch {}
}

/** Lockeres Aufwärmen: 5 Schritte à 1 Minute, mit Countdown. */
function warmup(onDone) {
  const STEP = 60;
  let i = 0, left = STEP, timer = 0;
  const finish = () => {
    clearInterval(timer);
    setWarmedUp();
    studio.home();
    closeSheet(true);
    renderToday();
    say('Warm! Jetzt geht\'s los 🔥', 2600);
    onDone && onDone();
  };
  const step = () => {
    clearInterval(timer);
    if (i >= WARMUP_STEPS.length) return finish();
    left = STEP;
    const w = WARMUP_STEPS[i];
    // Anni macht die Aufwärm-Figur im Studio vor
    if (w.anim) studio.doExercise(w.anim);
    const el = openSheet(`
      <h2>🔥 AUFWÄRMEN ${i + 1}/${WARMUP_STEPS.length}</h2>
      <p class="note" style="margin-top:0">Ganz locker, nicht anstrengen. Nur warm werden.</p>
      <div class="warm">
        <div class="warm-name">${esc(w.name)}</div>
        <p class="note">${esc(w.tip)}</p>
        <div class="warm-time pixel" id="warmTime">1:00</div>
        <div class="warm-bar"><i id="warmBar" style="width:0%"></i></div>
      </div>
      <div class="btns">
        <button class="btn teal" id="warmNext">${i + 1 < WARMUP_STEPS.length ? 'WEITER ▶' : 'FERTIG ✔'}</button>
        <button class="btn ghost small" id="warmSkip">ÜBERSPRINGEN</button>
      </div>`, { dismissable: false });
    $('#warmNext', el).onclick = () => { i++; step(); };
    // Überspringen zählt nicht als aufgewärmt: der Knopf bleibt in der Tagesliste
    $('#warmSkip', el).onclick = () => {
      clearInterval(timer);
      studio.home();
      closeSheet(true);
      renderToday();
      say('Aufwärmen findest du jederzeit wieder unter „Heute“ 🔥', 3200);
    };
    if (i === 0) say('Erst mal locker warm werden!', 2600);
    if (i === 0 && players > 1) setTimeout(() => buddySay('Ich mach mit!', 2200), 900);
    timer = setInterval(() => {
      left--;
      const t = $('#warmTime'), b = $('#warmBar');
      if (!t) return clearInterval(timer);
      t.textContent = `0:${String(Math.max(0, left)).padStart(2, '0')}`;
      b.style.width = `${Math.round(((STEP - left) / STEP) * 100)}%`;
      if (left <= 0) { i++; step(); }
    }, 1000);
  };
  step();
}

// " (vom Mittwoch vorgezogen)"
const isCatchUp = (ses) => ses && ses.pulled && ses.planned < isoDate();
const pulledText = (ses) => (ses && ses.pulled ? ` (vom ${WD_LONG[weekday(ses.date)]} ${isCatchUp(ses) ? 'nachgeholt' : 'vorgezogen'})` : '');
// Satz für Ansage/Startseite
const sessionNote = (ses) => !ses || !ses.pulled ? '' : isCatchUp(ses)
  ? `Du holst das Training vom <b>${WD_LONG[weekday(ses.date)]}</b> nach. Die nächsten Trainingstage bleiben, wie sie sind.`
  : `Du ziehst das Training vom <b>${WD_LONG[weekday(ses.date)]}</b> vor. Die anderen Trainingstage bleiben, wie sie sind.`;

/** Verpasste Trainings: nachholen oder ins nächste einsteigen? Danach weiter mit then(). */
function askSession(choice, then) {
  const opt = (ses, text) => `<button class="btn ${ses === choice.regular ? 'pink' : 'teal'} block" data-pick="${ses.planned}">${text}</button>`;
  const missedTxt = choice.missed.map((m) => `${WD_LONG[weekday(m.date)]} (Plan ${m.label})`).join(' und ');
  const reg = choice.regular;
  const regText = !reg ? '' : reg.pulled
    ? `▶ NÄCHSTES: PLAN ${reg.label} VOM ${WD_LONG[weekday(reg.date)].toUpperCase()}`
    : `▶ HEUTIGES: PLAN ${reg.label}`;
  const el = openSheet(`
    <h2>VERPASST? KEIN PROBLEM</h2>
    <p style="margin-top:0">Ausgefallen: <b>${esc(missedTxt)}</b>. Welches Training machst du heute?</p>
    ${choice.missed.map((m) => opt(m, `↺ PLAN ${m.label} VOM ${WD_LONG[weekday(m.date)].toUpperCase()} NACHHOLEN`)).join('')}
    ${reg ? opt(reg, regText) : ''}
    <p class="note">Die nächsten Trainingstage bleiben so, wie sie geplant sind. Was du nicht nachholst, wird einfach ausgelassen.</p>`, { dismissable: false });
  $$('[data-pick]', el).forEach((b) => (b.onclick = () => {
    chooseSession(b.dataset.pick);
    closeSheet(true);
    renderToday();
    then && then();
  }));
}

/** Erst klären, welches Training heute dran ist (falls etwas verpasst wurde). */
function withSession(then) {
  const choice = sessionChoice();
  if (choice) askSession(choice, then);
  else then();
}

// ---------- Tagesansage ----------
const dayName = () => WD_LONG[weekday(new Date())];
const exName = (id) => esc(exerciseById(id)?.name || id);

/** Erste offene Übung des heutigen Trainings oder null. */
function nextOpen() {
  const plan = sessionPlan();
  if (!plan) return null;
  const done = doneToday();
  return plan.exercises.find((id) => !done.has(id)) || null;
}

/** Erster Schritt beim Öffnen: Welcher Tag ist heute, was ist offen, was ist das nächste Ziel? */
function dayIntro({ ask = true } = {}) {
  const plan = sessionPlan();
  if (!plan) {
    openSheet(`<h2>HEUTE IST ${dayName().toUpperCase()}</h2><p class="note">Es sind noch keine Trainingstage geplant. Leg sie im Tab <b>Plan</b> fest.</p>`);
    return;
  }
  const done = doneToday();
  const open = plan.exercises.filter((id) => !done.has(id));
  if (!open.length) return doneSheet(plan);
  const fresh = open.length === plan.exercises.length;
  if (ask && fresh && plan.pulled && !isCatchUp(plan)) {
    const from = WD_LONG[weekday(plan.date)];
    const el = openSheet(`
      <h2>HEUTE IST ${dayName().toUpperCase()}</h2>
      <p style="margin-top:0">Heute ist kein Trainingstag. Als Nächstes steht <b>Plan ${plan.label}</b> am <b>${from}</b> an.</p>
      <p class="big-q">Ziehen wir Plan ${plan.label} vom ${from} vor?</p>
      <div class="btns">
        <button class="btn pink block" id="pullYes">💪 JA, VORZIEHEN</button>
        <button class="btn ghost block" id="pullNo">NEIN, HEUTE IST PAUSE</button>
      </div>
      <p class="note">Die anderen Trainingstage bleiben, wie sie sind.</p>`, { dismissable: false });
    say(`Heute ist ${dayName()}. Vorziehen? 🦊`, 3000);
    $('#pullYes', el).onclick = () => planSheet(plan);
    $('#pullNo', el).onclick = () => { closeSheet(true); say('Okay, genieß die Pause! 😴', 2800); };
    return;
  }
  planSheet(plan);
}

/** Tagesplan mit Start-Knopf. Das Aufwärmen startet erst auf Knopfdruck. */
function planSheet(plan) {
  const done = doneToday();
  const open = plan.exercises.filter((id) => !done.has(id));
  const fresh = open.length === plan.exercises.length;
  const warm = fresh && !warmedUp();
  const rows = plan.exercises.map((id, n) => {
    const ex = exerciseById(id);
    if (!ex) return '';
    return `<div class="row"><div class="grow">${done.has(id) ? '✔' : `${n + 1}.`} ${esc(ex.name)}
      <small>${stIcon(ex.station)} ${esc(STATIONS[ex.station].name)} · ${targetText(id)}</small></div></div>`;
  }).join('');
  const head = plan.pulled ? sessionNote(plan) : `Heute steht <b>Plan ${plan.label}</b> an, geplant um ${esc(plan.time)} Uhr.`;
  const status = fresh
    ? `${plan.exercises.length} Übungen warten auf dich.`
    : `Noch <b>${open.length} von ${plan.exercises.length}</b> Übungen offen. Weiter geht's mit <b>${exName(open[0])}</b>.`;
  const el = openSheet(`
    <h2>HEUTE IST ${dayName().toUpperCase()} · PLAN ${plan.label}</h2>
    <p style="margin-top:0">${head}</p>
    <p class="note" style="margin-top:0">${status}</p>
    ${rows}
    <div class="btns">
      ${warm
        ? '<button class="btn pink block" id="goWarm">🔥 AUFWÄRMEN STARTEN (5 MIN)</button><button class="btn ghost small" id="goNow">OHNE AUFWÄRMEN LOS</button>'
        : `<button class="btn pink block" id="goNow">▶ ${fresh ? 'TRAINING STARTEN' : 'WEITER'}</button>`}
      <button class="btn ghost small" data-close>SPÄTER</button>
    </div>`);
  say(fresh ? `Heute ist ${dayName()}: Plan ${plan.label}! 💪` : `Noch ${open.length} offen, weiter geht's!`, 3000);
  const gw = $('#goWarm', el);
  if (gw) gw.onclick = () => warmup(() => { const n = nextOpen(); if (n) restWindow(null, n); });
  $('#goNow', el).onclick = () => startExercise(open[0]);
}

/** Heute ist schon alles erledigt: nächstes Ziel zeigen. */
function doneSheet(plan) {
  const ns = nextSession();
  const el = openSheet(`
    <h2>HEUTE IST ${dayName().toUpperCase()}</h2>
    <p style="margin-top:0">Plan ${plan.label} ist für heute schon geschafft! 🏆</p>
    ${ns ? `<p>Nächstes Ziel: <b>Plan ${ns.label}</b> am <b>${WD_LONG[weekday(ns.date)]}</b> um ${esc(ns.time)} Uhr.</p>` : ''}
    <div class="btns">
      ${cooledDown() ? '' : '<button class="btn teal block" id="dsCool">🧘 COOLDOWN STARTEN</button>'}
      <button class="btn ghost" id="dsSum">📋 ÜBERSICHT</button>
      <button class="btn ghost" data-close>OK</button>
    </div>`);
  const c = $('#dsCool', el);
  if (c) c.onclick = startCooldown;
  $('#dsSum', el).onclick = () => { closeSheet(true); showSummary(); };
}

/** Trainingsstart: Tagesansage (vorher ggf. verpasste Trainings klären). */
function startDay() {
  withSession(() => dayIntro());
}

// 1 PLAYER = Anni trainiert allein, 2 PLAYER = Michi macht jede Übung mit
let players = 1;

function startExercise(exId, opts = {}) {
  closeSheet(true);
  clearInterval(restTimer);
  if (cool) { stopCooldown(); renderToday(); }
  runExercise(exId, opts, players > 1 && studio.buddyOn);
}

/** Kleines Pixel-Bild des Trainingsgeräts (statt Emoji). */
function stIcon(id) { return `<img class="st-ico" src="assets/icons/st-${id}.png" alt="">`; }

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Michi feuert an, solange Anni allein trainiert (nur 2 PLAYER)
const FAN_LINES = ['Du schaffst das!', 'Weiter, Anni!', 'Noch eine!', 'Stark! 💪', 'Go, Füchsin!', 'Durchziehen!',
  'Sieht super aus!', 'Gleich geschafft!', 'Wow! 🔥', 'Atmen nicht vergessen!', 'Anni Anabol! 🦊', 'Nicht aufgeben!'];
let fanTimer = null;
function startFan() {
  stopFan();
  studio.fan(true);
  let last = '';
  const shout = () => {
    let line;
    do line = pick(FAN_LINES); while (line === last);
    last = line;
    buddySay(line, 2200);
  };
  fanTimer = setInterval(shout, 4500);
  setTimeout(shout, 1800);
}
function stopFan() {
  clearInterval(fanTimer);
  fanTimer = null;
  studio.fan(false);
}

function runExercise(exId, opts = {}, withBuddy = false) {
  const ex = exerciseById(exId);
  const before = { ...targetOf(exId) };
  say({ mat: 'Ab auf die Matte!', sofa: 'Auf zum Sofa!', kb: 'Kettlebells schnappen!', box: 'Ab zur Box!' }[ex.station] || 'Los!');
  if (withBuddy) {
    setTimeout(() => buddySay(pick(['Bin dabei!', 'Endlich Action!', 'Ich zeig dir wie!', "Los geht's!"])), 400);
  } else if (players > 1) {
    setTimeout(() => buddySay(pick(['Ich feuer dich an!', 'Ich schau zu...', 'Hopp hopp!'])), 1400);
  }
  stopFan();
  studio.doExercise(exId, () => {
    say(`${ex.name}! Mach mit!`, 2200);
    if (!withBuddy && players > 1 && studio.buddyOn) startFan();
    setTimeout(() => {
      openTracker(exId, {
        quiet: true,
        onFinish: async (saved, next) => {
          stopFan();
          if (!saved) return studio.home();
          const ses = commitSession();
          markTrainedToday(ses && ses.pulled && ses.planned > isoDate() ? ses.planned : isoDate());
          studio.cheer();
          say(['Anabol! 💪', 'Mega stark!', 'Fuchs-Power!', 'Weiter so!'][Math.floor(Math.random() * 4)]);
          if (withBuddy) setTimeout(() => buddySay(pick(['High five!', 'Puh, geschafft!', 'Stark, Anni!'])), 700);
          refreshAll();
          if (next) await goalPop(exId, before, next);
          afterExercise(exId);
        },
      });
    }, 900);
  }, { withBuddy });
}

// ---------- Nach jeder Übung ----------
function afterExercise(doneId) {
  const next = nextOpen();
  if (next) restWindow(doneId, next);
  else finishTraining();
}

const REST = 60; // Pause zwischen zwei Übungen (Sekunden)
let restTimer = 0;

/** Fenster zwischen zwei Übungen: Pause-Timer (nach einer Übung) und erst auf Knopfdruck weiter. */
function restWindow(doneId, nextId) {
  clearInterval(restTimer);
  const ex = doneId && exerciseById(doneId);
  const nx = exerciseById(nextId);
  const plan = sessionPlan();
  const n = plan ? plan.exercises.indexOf(nextId) + 1 : 0;
  let left = REST;
  const el = openSheet(`
    <h2>${ex ? `✔ ${esc(ex.name.toUpperCase())} GESCHAFFT` : '🔥 AUFGEWÄRMT!'}</h2>
    ${ex ? `<div class="warm rest">
      <p class="pixel rest-label">PAUSE</p>
      <div class="warm-time pixel" id="restTime">1:00</div>
      <div class="warm-bar"><i id="restBar" style="width:0%"></i></div>
    </div>${streakLine(doneId)}` : '<p style="margin-top:0">Bereit für die erste Übung?</p>'}
    <div class="next-up">
      <small class="pixel">ALS NÄCHSTES${plan ? ` · ${n}/${plan.exercises.length}` : ''}</small>
      <div class="warm-name">${esc(nx.name)}</div>
      <p class="note" style="margin:2px 0 0">${stIcon(nx.station)} ${esc(STATIONS[nx.station].name)} · Ziel ${targetText(nextId)}</p>
    </div>
    <div class="btns">
      <button class="btn pink block" id="restGo">BEREIT ▶ WEITER</button>
      <button class="btn ghost small" id="restLater">SPÄTER WEITERMACHEN</button>
    </div>`, { dismissable: false });
  $('#restGo', el).onclick = () => { clearInterval(restTimer); startExercise(nextId); };
  $('#restLater', el).onclick = () => { clearInterval(restTimer); closeSheet(true); studio.home(); };
  if (!ex) return;
  restTimer = setInterval(() => {
    left--;
    const t = $('#restTime'), b = $('#restBar');
    if (!t) return clearInterval(restTimer);
    t.textContent = left > 0 ? `0:${String(left).padStart(2, '0')}` : 'LOS!';
    b.style.width = `${Math.round(((REST - left) / REST) * 100)}%`;
    if (left <= 0) {
      clearInterval(restTimer);
      t.classList.add('go');
      $('#restGo').classList.add('pulse');
      say("Pause vorbei! Weiter geht's 💪", 2800);
      try { navigator.vibrate && navigator.vibrate(300); } catch {}
    }
  }, 1000);
}

// ---------- Große Einblendung über dem Studio ----------
/** Legt eine große Box über den Raum. Schließt per Tipp oder nach ms. */
function stagePop(html, ms = 5000) {
  return new Promise((resolve) => {
    document.querySelector('.stage-pop')?.remove();
    const el = document.createElement('div');
    el.className = 'stage-pop';
    el.innerHTML = `<div class="sp-box">${html}<p class="sp-tap pixel">TIPPEN ZUM WEITER</p></div>`;
    $('.stage').appendChild(el);
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      el.remove();
      resolve();
    };
    const timer = setTimeout(close, ms);
    el.onclick = close;
  });
}

const fmtTarget = (ex, t) => (ex.type === 'hold' ? `${t.sets}×${fmtSec(t.sec)}` : `${t.sets}×${t.reps}`);

/** Das Ziel einer Übung steigt: groß über dem Raum anzeigen. */
function goalPop(exId, before, next) {
  const ex = exerciseById(exId);
  return stagePop(`
    <p class="sp-head pixel">${next.jumped ? 'ZIEL-SPRUNG! 🚀' : 'ZIEL STEIGT! 💪'}</p>
    <p class="sp-name">${esc(ex.name)}</p>
    <p class="sp-big pixel">${fmtTarget(ex, before)} <span>▶</span> ${fmtTarget(ex, next)}</p>
    <p class="sp-line">${next.jumped ? 'Jeder Satz deutlich drüber: Das Ziel springt direkt auf dein Niveau!' : '3 Trainings in Folge im Ziel. Ab jetzt eine Stufe mehr!'}</p>`, 5500);
}

/** Serien-Stand nach einer Übung: wie viele Trainings in Folge im Ziel, bis es steigt. */
function streakLine(exId) {
  const log = state.logs.filter((l) => l.exerciseId === exId).sort((a, b) => b.ts - a.ts)[0];
  const r = log && logResult(log);
  if (!r) return '';
  if (r.progressed) return `<p class="streak up">🚀 Neues Ziel: ${fmtTarget(r.ex, r.now)}. Die Serie startet von vorn.</p>`;
  if (!r.met) return '<p class="streak">Ziel diesmal nicht ganz erreicht. Die Serie startet beim nächsten Mal neu.</p>';
  const st = progressStreak(exId);
  const dots = Array.from({ length: st.need }, (_, i) => (i < st.met ? '■' : '□')).join('');
  const left = st.need - st.met;
  return `<p class="streak"><span class="pixel">${dots}</span> Ziel erreicht · ${st.met}/${st.need}. Noch ${left === 1 ? '1 Training' : `${left} Trainings`} bis zur Steigerung.</p>`;
}

// ---------- Training geschafft ----------
/** Ergebnisse der heutigen Übungen (letzter Eintrag je Übung), in Plan-Reihenfolge. */
function todayResults(plan) {
  const logs = logsOn(isoDate());
  return plan.exercises.map((id) => {
    const log = logs.filter((l) => l.exerciseId === id).sort((a, b) => b.ts - a.ts)[0];
    return { id, ex: exerciseById(id), r: log ? logResult(log) : null };
  }).filter((x) => x.ex);
}

function nextText(ns) {
  if (!ns) return 'beim nächsten Mal';
  return ns.inDays === 1 ? 'morgen' : `am ${WD_LONG[weekday(ns.date)]}`;
}

/** Großes Fenster am Ende: feiern, Spruch je nach Zielen, dann ab zum Cooldown. */
function finishTraining() {
  closeSheet(true);
  const plan = sessionPlan();
  if (!plan) return;
  const res = todayResults(plan).filter((x) => x.r);
  const metN = res.filter((x) => x.r.met).length;
  const allMet = res.length > 0 && metN === res.length;
  const ns = nextSession();
  const line = pick(allMet ? HYPE : KEEP_GOING)
    .replace('Bis {next}', `Bis ${ns ? (ns.inDays === 1 ? 'morgen' : WD_LONG[weekday(ns.date)]) : 'zum nächsten Mal'}`)
    .replace('{next}', nextText(ns))
    .replace(/(^|[.!?]\s+|\p{Extended_Pictographic}\uFE0F?\s+)([a-zäöü])/gu, (m, a, b) => a + b.toUpperCase());
  document.querySelector('.levelup')?.remove();
  const el = document.createElement('div');
  el.className = 'levelup celebrate';
  el.setAttribute('role', 'dialog');
  el.innerHTML = `
    <div class="lu-box">
      <p class="lu-head pixel">${allMet ? 'MEGA STARK!' : 'GESCHAFFT!'}</p>
      <p class="lu-lvl pixel">TRAINING PLAN ${plan.label} KOMPLETT</p>
      <p class="cel-stars pixel">${'★'.repeat(metN)}${'☆'.repeat(res.length - metN)}</p>
      <p class="note" style="margin:0">${metN} von ${res.length} Zielen erreicht</p>
      <p class="lu-line cel-line">${esc(line)}</p>
      ${ns ? `<p class="note">Nächstes Training: Plan ${ns.label} · ${WD_LONG[weekday(ns.date)]}, ${esc(ns.time)} Uhr</p>` : ''}
      <button class="btn pink block">🧘 WEITER ZUM COOLDOWN ▶</button>
    </div>`;
  document.body.appendChild(el);
  el.querySelector('button').onclick = () => { el.remove(); startCooldown(); };
  studio.cheer();
  setTimeout(() => studio.cheer(), 2400);
  say('Training komplett! 🦊🏆', 4000);
  if (players > 1) setTimeout(() => buddySay(pick(['Wahnsinn, Anni!', 'Was für ein Training!', 'Respekt! 🎉'])), 900);
}

// ---------- Cooldown ----------
const COOL_KEY = 'anniAnabol.cooldown';
function cooledDown() {
  try { return localStorage.getItem(COOL_KEY) === isoDate(); } catch { return false; }
}
let cool = null; // { start, idx, over, timer }

/** Cooldown als eigener kleiner Plan: Anni zeigt alle 10 s die nächste Position mit der Faszienrolle. */
function startCooldown() {
  stopCooldown();
  closeSheet(true);
  document.querySelector('.levelup')?.remove();
  cool = { start: Date.now(), idx: -1, over: false };
  studio.doExercise(COOLDOWN_STEPS[0].anim, () => tickCool());
  renderToday();
  cool.timer = setInterval(tickCool, 1000);
  stagePop(`
    <p class="sp-head pixel">COOLDOWN 🧘</p>
    <p class="sp-big pixel">${COOLDOWN_MIN} MIN</p>
    <p class="sp-line">Faszienrolle: ganz locker rollen, ruhig atmen. Nichts abzuhaken.</p>`, 3500);
  setTimeout(() => say('Jetzt schön ausrollen 🧘', 2800), 3600);
}

function tickCool() {
  if (!cool) return;
  const total = COOLDOWN_MIN * 60;
  const sec = Math.floor((Date.now() - cool.start) / 1000);
  const left = Math.max(0, total - sec);
  const idx = Math.floor(sec / 10) % COOLDOWN_STEPS.length;
  if (idx !== cool.idx && studio.av.mode === 'exercise') {
    cool.idx = idx;
    studio.av.setAnim(COOLDOWN_STEPS[idx].anim, performance.now());
  }
  const t = $('#coolTime');
  if (t) t.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const b = $('#coolBar');
  if (b) b.style.width = `${Math.round(((total - left) / total) * 100)}%`;
  $$('.cool-row').forEach((r) => r.classList.toggle('on', +r.dataset.i === Math.max(0, cool.idx)));
  if (left === 0 && !cool.over) {
    cool.over = true;
    say('Cooldown geschafft! 🦊', 3000);
    const d = $('#coolDone');
    if (d) { d.textContent = '✔ FERTIG ▶ ÜBERSICHT'; d.classList.add('pulse'); }
  }
}

function stopCooldown() {
  if (!cool) return;
  clearInterval(cool.timer);
  cool = null;
}

function endCooldown() {
  stopCooldown();
  try { localStorage.setItem(COOL_KEY, isoDate()); } catch {}
  studio.home();
  renderToday();
  showSummary();
}

function renderCooldown(box) {
  const rows = COOLDOWN_STEPS.map((s, i) => `
    <div class="row cool-row" data-i="${i}"><div class="grow">${esc(s.name)}<small>${esc(s.tip)}</small></div><span class="cool-arrow pixel">◀</span></div>`).join('');
  box.innerHTML = `
    <h3>🧘 COOLDOWN · ${COOLDOWN_MIN} MIN FASZIENROLLE</h3>
    <div class="cool-time pixel" id="coolTime">${COOLDOWN_MIN}:00</div>
    <div class="warm-bar"><i id="coolBar" style="width:0%"></i></div>
    ${rows}
    <p class="note">Nichts abhaken. Anni zeigt dir alle 10 Sekunden die nächste Position.</p>
    <button class="btn pink block" id="coolDone">COOLDOWN BEENDEN ▶</button>`;
  $('#coolDone', box).onclick = endCooldown;
  tickCool();
}

// ---------- Übersicht zum Abschluss ----------
/** Kurzer Rückblick: alle Übungen mit Pfeil (gesteigert, im Plan, noch steigern). */
function showSummary() {
  const plan = sessionPlan();
  if (!plan) return;
  const rows = todayResults(plan).map(({ ex, r }) => {
    let cls, arrow, text;
    if (!r) { cls = 'skip'; arrow = '–'; text = 'heute ausgelassen'; }
    else if (r.met) { cls = 'up'; arrow = '▲'; text = r.progressed ? `Ziel steigt: ${fmtTarget(ex, r.target)} ▶ ${fmtTarget(ex, r.now)}` : `Ziel erreicht · Serie ${progressStreak(ex.id).met}/3`; }
    else if (r.ratio >= 0.85) { cls = 'ok'; arrow = '►'; text = `Im Plan, knapp dran (Ziel ${fmtTarget(ex, r.target)})`; }
    else { cls = 'push'; arrow = '▼'; text = `Hier geht noch was (Ziel ${fmtTarget(ex, r.target)})`; }
    const got = r ? r.best.map((v) => (ex.type === 'hold' ? fmtSec(v) : v)).join(' · ') : '';
    return `<div class="sum-row ${cls}"><span class="sum-arrow pixel">${arrow}</span>
      <div class="grow">${esc(ex.name)}${got ? ` <span class="sum-got">${got}</span>` : ''}<small>${text}</small></div></div>`;
  }).join('');
  document.querySelector('.levelup')?.remove();
  const el = document.createElement('div');
  el.className = 'levelup summary';
  el.setAttribute('role', 'dialog');
  el.innerHTML = `
    <div class="lu-box">
      <p class="lu-head pixel">ÜBERSICHT</p>
      <p class="lu-lvl pixel">PLAN ${plan.label} · ${WD_LONG[weekday(new Date())].toUpperCase()}</p>
      <div class="sum-list">${rows}</div>
      <p class="sum-legend"><span class="up"><b>▲</b> gesteigert</span> <span class="ok"><b>►</b> im Plan</span> <span class="push"><b>▼</b> noch steigern</span></p>
      <button class="btn pink block">FERTIG ✔</button>
    </div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.querySelector('button').onclick = close;
  el.onclick = (e) => e.target === el && close();
}

function renderToday() {
  const box = $('#today');
  if (cool) return renderCooldown(box);
  const now = new Date();
  const plan = sessionPlan(now);
  const done = doneToday();
  studio.highlight = new Set();
  if (!plan) {
    box.innerHTML = `<h3>Kein Training geplant</h3>
      <p class="note">Leg im Tab <b>Plan</b> deine Trainingstage fest.</p>`;
    return;
  }
  const rows = plan.exercises.map((id) => {
    const ex = exerciseById(id);
    if (!ex) return '';
    if (!done.has(id)) studio.highlight.add(ex.station);
    return `<div class="row">
      <div class="grow">${done.has(id) ? '✔ ' : ''}${esc(ex.name)}<small>${esc(STATIONS[ex.station].name)} · ${targetText(id)}</small></div>
      ${done.has(id) ? '<span class="done pixel" style="font-size:9px">DONE</span>' : `<button class="btn small ghost" data-go="${id}">▶</button>`}
    </div>`;
  }).join('');
  const all = plan.exercises.every((id) => done.has(id));
  const first = !plan.exercises.some((id) => done.has(id));
  box.innerHTML = `<h3>Heute · ${WD_LONG[weekday(now)]} · Plan ${plan.label}${plan.pulled ? '' : ` · ${esc(plan.time)} Uhr`}</h3>
    ${plan.pulled ? `<p class="note" style="margin-top:0">${sessionNote(plan)}</p>` : ''}
    ${sessionChoice() ? '<button class="btn ghost small" id="pickSession">↺ VERPASSTES TRAINING NACHHOLEN?</button>' : ''}
    ${!all && !warmedUp() ? `<button class="btn ghost small" id="warmup">🔥 ${first ? 'ERST AUFWÄRMEN' : 'AUFWÄRMEN'} (5 MIN, LOCKER)</button>` : ''}${rows}
    ${all ? `<p class="done" style="text-align:center">Alles geschafft! 🏆</p>
      <div class="btns">${cooledDown() ? '' : '<button class="btn teal" id="coolStart">🧘 COOLDOWN</button>'}<button class="btn ghost" id="sumShow">📋 ÜBERSICHT</button></div>`
      : `<button class="btn pink block" id="startPlan">▶ ${first ? 'TRAINING STARTEN' : 'WEITER TRAINIEREN'}</button>`}`;
  $$('[data-go]', box).forEach((b) => (b.onclick = () => startExercise(b.dataset.go)));
  const sp = $('#startPlan', box);
  if (sp) sp.onclick = () => withSession(() => dayIntro({ ask: false }));
  const ps = $('#pickSession', box);
  if (ps) ps.onclick = () => withSession(() => dayIntro());
  const wu = $('#warmup', box);
  if (wu) wu.onclick = () => warmup(() => { const n = nextOpen(); if (n) restWindow(null, n); });
  const cs = $('#coolStart', box);
  if (cs) cs.onclick = startCooldown;
  const ss = $('#sumShow', box);
  if (ss) ss.onclick = showSummary;
}

// Zuletzt angezeigte Stufe: steigt sie, gibt's die LEVEL-UP-Einblendung
let shownLvl = null;
function renderLevel() {
  const l = level();
  $('#lvl').innerHTML = `LVL ${l.lvl} · ${esc(l.title.toUpperCase())}<div class="bar"><i style="width:${Math.round(l.progress * 100)}%"></i></div>`;
  $('#lvl').title = l.next ? `Noch ${l.toNext} Training${l.toNext === 1 ? '' : 's'} bis ${l.next.title}` : 'Höchste Stufe erreicht';
  if (shownLvl !== null && l.lvl > shownLvl) setTimeout(() => levelUp(l), 1400);
  shownLvl = l.lvl;
}

/** Arcade-Einblendung beim Aufstieg in eine neue Fuchs-Stufe. */
function levelUp(l) {
  document.querySelector('.levelup')?.remove();
  const el = document.createElement('div');
  el.className = 'levelup';
  el.setAttribute('role', 'dialog');
  el.innerHTML = `
    <div class="lu-box">
      <p class="lu-head pixel">LEVEL UP!</p>
      <p class="lu-lvl pixel">LVL ${l.lvl}</p>
      <img class="lu-img" src="assets/levels/lvl${l.lvl}.png" alt="" width="120" height="120" />
      <p class="lu-title pixel">${esc(l.title.toUpperCase())}</p>
      <p class="lu-line">${esc(l.line)}</p>
      ${l.next ? `<p class="note">Nächste Stufe: ${esc(l.next.title)} nach ${l.next.from} Trainings</p>` : '<p class="note">Höchste Stufe erreicht! 🏆</p>'}
      <button class="btn pink">WEITER ▶</button>
    </div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.querySelector('button').onclick = close;
  el.onclick = (e) => e.target === el && close();
  studio.cheer();
  say(`Ich bin jetzt ${l.title}! 🦊`, 3200);
  if (players > 1) {
    setTimeout(() => buddySay(pick(['Wahnsinn, Anni!', 'Level up! 🎉', 'Respekt, Füchsin!'])), 800);
  }
}

// ---------- Tabs ----------
let current = 'studio';
const renderers = {
  studio: renderToday,
  plan: () => renderPlan($('#view-plan')),
  calendar: () => renderCalendar($('#view-calendar')),
  dash: () => renderDashboard($('#view-dash')),
};
function show(view) {
  current = view;
  $$('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
  renderers[view]();
  window.scrollTo(0, 0);
}
$$('.tabs button').forEach((b) => (b.onclick = () => show(b.dataset.view)));

function refreshAll() {
  renderLevel();
  renderers[current]();
  if (current !== 'studio') renderToday();
}
onChange(() => renderLevel());

renderLevel();
renderToday();
// Startbildschirm (auch per Tipp auf das Logo)
function title() {
  closeSheet(true);
  showTitle({
    hiscore: `LVL ${level().lvl} ${level().title.toUpperCase()}`,
    onSelect: (p) => {
      players = p;
      show('studio');
      setTimeout(() => say(p > 1 ? 'Hi Anni! Heute zu zweit? 🦊' : 'Hi Anni! Bereit? 🦊', 2400), 400);
      if (p > 1) setTimeout(() => buddySay('Ich bin bereit!', 2200), 1200);
      setTimeout(startDay, 1100);
    },
  });
}
$('.top h1').onclick = title;
title();

// Datum wechselt (App bleibt über Nacht offen)
let lastDay = isoDate();
setInterval(() => {
  if (isoDate() !== lastDay) {
    lastDay = isoDate();
    refreshAll();
  }
}, 60000);

// ---------- Service Worker ----------
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(() => syncPush().catch(() => {})).catch((e) => console.warn('SW', e));
}

// für die Konsole / Tests
window.anni = { state, studio, startExercise, startDay, startCooldown, showSummary, finishTraining, levelUp: () => levelUp(level()), setPlayers: (p) => (players = p) };
