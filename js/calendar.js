// Kalender: Monatsansicht, trainierte und geplante Tage, Einträge nachtragen
import { exerciseById } from './data/exercises.js';
import { state, planExercises, isoDate, parseIso, weekday, WD, WD_LONG, MONTHS, logsOn, trainedDates, describeSets, deleteLog } from './store.js';
import { openSheet, closeSheet, esc, $, $$ } from './ui.js';
import { openTracker } from './tracker.js';

let view = new Date();
view.setDate(1);

export function renderCalendar(root) {
  const y = view.getFullYear(), m = view.getMonth();
  const first = new Date(y, m, 1);
  const start = new Date(first);
  start.setDate(1 - (weekday(first) - 1));
  const today = isoDate();
  const trained = trainedDates();
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (i >= 35 && d.getMonth() !== m) break;
    const iso = isoDate(d);
    const cls = [
      d.getMonth() !== m && 'other',
      state.plan.days[weekday(d)] && !(state.plan.moved || {})[iso] && 'plan',
      iso === today && 'today',
      trained.has(iso) && 'trained',
    ].filter(Boolean).join(' ');
    cells.push(`<button class="${cls}" data-date="${iso}" aria-label="${d.getDate()}. ${MONTHS[d.getMonth()]}">${d.getDate()}</button>`);
  }
  const monthCount = [...trained].filter((s) => s.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`)).length;

  root.innerHTML = `
    <div class="card">
      <div class="cal-head">
        <button class="btn ghost small" id="prev" aria-label="Vormonat">◀</button>
        <h2>${MONTHS[m].toUpperCase()} ${y}</h2>
        <button class="btn ghost small" id="next" aria-label="Nächster Monat">▶</button>
      </div>
      <div class="cal">
        ${[1, 2, 3, 4, 5, 6, 7].map((d) => `<div class="wd">${WD[d]}</div>`).join('')}
        ${cells.join('')}
      </div>
      <div class="legend">
        <span><i style="background:var(--pink)"></i>trainiert</span>
        <span><i style="box-shadow:inset 0 0 0 2px var(--orange)"></i>geplant</span>
        <span><i style="outline:2px solid var(--yellow);outline-offset:-2px"></i>heute</span>
      </div>
      <p class="note">${monthCount} Trainingstag${monthCount === 1 ? '' : 'e'} in diesem Monat. Tippe auf einen Tag für Details oder zum Nachtragen.</p>
    </div>`;

  $('#prev', root).onclick = () => { view.setMonth(view.getMonth() - 1); renderCalendar(root); };
  $('#next', root).onclick = () => { view.setMonth(view.getMonth() + 1); renderCalendar(root); };
  $$('[data-date]', root).forEach((b) => (b.onclick = () => openDay(b.dataset.date, root)));
}

function openDay(iso, root) {
  const d = parseIso(iso);
  const logs = logsOn(iso);
  const future = iso > isoDate();
  const el = openSheet(`
    <h2>${WD_LONG[weekday(d)]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}</h2>
    ${logs.length ? logs.map((l) => `
      <div class="row"><div class="grow">${esc(exerciseById(l.exerciseId)?.name || l.exerciseId)}<small>${describeSets(l)}</small></div>
      <button class="btn ghost small" data-del="${l.id}" aria-label="Löschen">🗑</button></div>`).join('')
      : '<p class="note">Kein Training eingetragen.</p>'}
    ${future ? '' : `
      <h3 style="margin-top:16px">Nachtragen</h3>
      <select id="addEx">${planExercises().map(exerciseById).filter(Boolean).map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select>
      <button class="btn teal block" id="addBtn">+ EINTRAG</button>`}
  `);
  $$('[data-del]', el).forEach((b) => (b.onclick = () => {
    if (!confirm('Eintrag löschen?')) return;
    deleteLog(b.dataset.del);
    renderCalendar(root);
    openDay(iso, root);
  }));
  const add = $('#addBtn', el);
  if (add) add.onclick = () => {
    const exId = $('#addEx', el).value;
    closeSheet(true);
    openTracker(exId, { date: iso, onFinish: (saved) => { renderCalendar(root); if (saved) openDay(iso, root); } });
  };
}
