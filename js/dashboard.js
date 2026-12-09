// Dashboard: Kennzahlen und Verlauf je Übung
import { exerciseById } from './data/exercises.js';
import { state, planExercises, mondayOf, trainedDaysInWeek, plannedDaysPerWeek, weekStreak, bestOf, logValue, fmtSec, level, trainedDates, parseIso } from './store.js';
import { esc, $ } from './ui.js';
import { RANKS, rankImg } from './data/ranks.js';

let selected = 'plank';

// Plan-Übungen plus alles, was schon einmal trainiert wurde (Verlauf bleibt sichtbar)
function shownExercises() {
  const ids = planExercises();
  for (const l of state.logs) if (!ids.includes(l.exerciseId)) ids.push(l.exerciseId);
  return ids.map(exerciseById).filter(Boolean);
}

export function renderDashboard(root) {
  const EXERCISES = shownExercises();
  if (!EXERCISES.some((e) => e.id === selected) && EXERCISES.length) selected = EXERCISES[0].id;
  const mon = mondayOf(new Date());
  const thisWeek = trainedDaysInWeek(mon);
  const goal = plannedDaysPerWeek();
  const totalReps = state.logs.reduce((a, l) => a + l.sets.reduce((b, s) => b + (s.reps || 0), 0), 0);
  const totalSec = state.logs.reduce((a, l) => a + l.sets.reduce((b, s) => b + (s.sec || 0), 0), 0);
  const days = trainedDates().size;
  const lv = level();

  // letzte 8 Wochen
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const m = new Date(mon);
    m.setDate(m.getDate() - i * 7);
    weeks.push({ label: `${m.getDate()}.${m.getMonth() + 1}.`, v: trainedDaysInWeek(m) });
  }

  root.innerHTML = `
    <div class="stats">
      <div class="stat"><div class="k">Diese Woche</div><div class="v">${thisWeek}/${goal || '–'}</div><div class="k">Trainingstage</div></div>
      <div class="stat"><div class="k">Wochen-Serie</div><div class="v">${weekStreak()} 🔥</div><div class="k">Wochenziel erreicht</div></div>
      <div class="stat"><div class="k">Trainingstage</div><div class="v">${days}</div><div class="k">insgesamt</div></div>
      <div class="stat lvl-stat"><div class="k">Level ${lv.lvl}</div><img class="lvl-img" src="${rankImg(lv.lvl)}" alt="${esc(lv.title)}" width="96" height="96" /><div class="v" style="font-size:12px">${esc(lv.title)}</div><div class="k">${lv.next ? `noch ${lv.toNext} Training${lv.toNext === 1 ? '' : 's'} bis ${esc(lv.next.title)}` : 'höchste Stufe 👑'}</div></div>
      <div class="stat"><div class="k">Wiederholungen</div><div class="v">${totalReps}</div><div class="k">gesamt</div></div>
      <div class="stat"><div class="k">Gehalten</div><div class="v">${Math.round(totalSec / 60)}</div><div class="k">Minuten gesamt</div></div>
    </div>

    <div class="card">
      <h3>Fuchs-Stufen</h3>
      <div class="ranks">
        ${RANKS.map((r) => {
          const got = lv.lvl >= r.lvl;
          return `<div class="rank ${got ? 'got' : 'locked'} ${r.lvl === lv.lvl ? 'now' : ''}" title="${got ? esc(r.line) : `ab ${r.from} Trainingstagen`}">
            <img src="${rankImg(r.lvl)}" alt="" width="48" height="48" />
            <span class="rank-l">LVL ${r.lvl}</span>
            <span class="rank-t">${got ? esc(r.title).replace(/([a-z])(füchsin|fuchs$)/, '$1&shy;$2') : '???'}</span>
            ${got ? '' : `<span class="rank-t">ab ${r.from} Tagen</span>`}
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <h3>Trainingstage pro Woche</h3>
      ${bars(weeks, goal)}
    </div>

    <div class="card">
      <h3>Bestwerte</h3>
      ${EXERCISES.map((ex) => {
        const b = bestOf(ex.id);
        return `<div class="row"><div class="grow">${esc(ex.name)}</div><span class="pixel" style="font-size:10px;color:var(--yellow)">${b == null ? '–' : ex.type === 'hold' ? fmtSec(b) : b + ' Wdh.'}</span></div>`;
      }).join('')}
    </div>

    <div class="card">
      <h3>Verlauf</h3>
      <select id="dsel">${EXERCISES.map((e) => `<option value="${e.id}" ${e.id === selected ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
      <div id="hist"></div>
    </div>
  `;
  $('#dsel', root).onchange = (e) => { selected = e.target.value; renderHist($('#hist', root)); };
  renderHist($('#hist', root));
}

function bars(items, goal) {
  const max = Math.max(1, goal, ...items.map((i) => i.v));
  return `<div class="bars">${items.map((i) => `<div class="b" style="height:${(i.v / max) * 100}%;${goal && i.v >= goal ? 'background:var(--pink)' : ''}"><span>${i.v || ''}</span></div>`).join('')}</div>
    <div class="bars-x">${items.map((i) => `<span>${i.label}</span>`).join('')}</div>`;
}

function renderHist(box) {
  const ex = exerciseById(selected);
  const logs = state.logs.filter((l) => l.exerciseId === selected).sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts).slice(-10);
  if (!logs.length) {
    box.innerHTML = `<p class="empty">Noch keine Einträge für ${esc(ex.name)}.</p>`;
    return;
  }
  const items = logs.map((l) => {
    const d = parseIso(l.date);
    return { label: `${d.getDate()}.${d.getMonth() + 1}.`, v: logValue(l) };
  });
  const max = Math.max(...items.map((i) => i.v));
  box.innerHTML = `<p class="note">${ex.type === 'hold' ? 'Längste Halte-Zeit (s) pro Training' : 'Wiederholungen pro Training (alle Sätze)'}</p>
    <div class="bars" style="margin-top:22px">${items.map((i) => `<div class="b" style="height:${(i.v / max) * 100}%;background:var(--orange)"><span>${i.v}</span></div>`).join('')}</div>
    <div class="bars-x">${items.map((i) => `<span>${i.label}</span>`).join('')}</div>`;
}
