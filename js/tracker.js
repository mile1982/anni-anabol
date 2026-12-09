// Tracker: Wiederholungen zählen oder Halte-Zeit stoppen
import { exerciseById } from './data/exercises.js';
import { addLog, applyProgression, targetOf, targetText, fmtSec, pad } from './store.js';
import { openSheet, closeSheet, esc, toast, $ } from './ui.js';

/**
 * Öffnet den Tracker für eine Übung.
 * onFinish(saved:boolean, next) wird aufgerufen, wenn die Übung beendet ist.
 * next = neues Ziel, falls es gestiegen ist. quiet: keine eigene Meldung (die App zeigt sie groß).
 */
export function openTracker(exId, { onFinish, date, quiet = false } = {}) {
  const ex = exerciseById(exId);
  const t = targetOf(exId);
  const sets = [];
  const isHold = ex.type === 'hold';
  let reps = isHold ? 0 : t.reps;
  let timer = null, startedAt = 0, elapsed = 0;

  const el = openSheet(`
    <h2>${esc(ex.name)}</h2>
    <p class="howto">${esc(ex.howto)}</p>
    <p class="target">Ziel: <b>${targetText(exId)}</b> · ${esc(ex.muscles)}</p>
    ${isHold ? `
      <div class="counter"><div class="num big" id="tNum">0:00</div></div>
      <div class="btns" style="justify-content:center">
        <button class="btn teal" id="tStart">▶ START</button>
        <button class="btn pink" id="tStop" hidden>■ STOPP</button>
      </div>
      <div class="inline" style="justify-content:center;margin-top:8px">
        <label for="tManual" style="margin:0">oder Sekunden:</label>
        <input id="tManual" type="number" inputmode="numeric" min="1" max="3600" placeholder="${t.sec}" />
        <button class="btn ghost small" id="tAdd">+ Satz</button>
      </div>
    ` : `
      <div class="counter">
        <button class="btn ghost" id="tMinus" aria-label="weniger">−</button>
        <div class="num" id="tNum">${reps}</div>
        <button class="btn ghost" id="tPlus" aria-label="mehr">+</button>
      </div>
      <button class="btn teal block" id="tAdd">SATZ SPEICHERN</button>
    `}
    <h3 style="margin-top:14px">Sätze</h3>
    <div class="sets" id="tSets"><span class="note">Noch kein Satz.</span></div>
    <div class="btns">
      <button class="btn pink" id="tDone" disabled>✔ FERTIG</button>
      <button class="btn ghost" id="tCancel">Abbrechen</button>
    </div>
  `, { onClose: () => { stopTimer(); onFinish && onFinish(false); } });

  const num = $('#tNum', el);
  const renderSets = () => {
    const box = $('#tSets', el);
    if (!sets.length) {
      box.innerHTML = '<span class="note">Noch kein Satz.</span>';
    } else {
      box.innerHTML = sets.map((s, i) => {
        const v = isHold ? s.sec : s.reps;
        const ok = v >= (isHold ? t.sec : t.reps);
        return `<span class="chip ${ok ? 'ok' : ''}">${i + 1}: ${isHold ? fmtSec(v) : v}</span>`;
      }).join('');
    }
    $('#tDone', el).disabled = !sets.length;
  };
  const fmtClock = (ms) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${pad(s % 60)}`;
  };
  function stopTimer() {
    if (timer) cancelAnimationFrame(timer);
    timer = null;
  }

  if (isHold) {
    const startBtn = $('#tStart', el), stopBtn = $('#tStop', el);
    const tick = () => {
      elapsed = performance.now() - startedAt;
      num.textContent = fmtClock(elapsed);
      const sec = Math.floor(elapsed / 1000);
      num.style.color = sec >= t.sec ? 'var(--teal)' : '';
      timer = requestAnimationFrame(tick);
    };
    startBtn.onclick = () => {
      startedAt = performance.now();
      startBtn.hidden = true;
      stopBtn.hidden = false;
      tick();
    };
    stopBtn.onclick = () => {
      stopTimer();
      const sec = Math.round(elapsed / 1000);
      startBtn.hidden = false;
      stopBtn.hidden = true;
      if (sec > 0) {
        sets.push({ sec });
        renderSets();
        if (sec >= t.sec) toast(`Stark! ${fmtSec(sec)} gehalten 🦊`);
      }
      num.textContent = '0:00';
      num.style.color = '';
    };
    $('#tAdd', el).onclick = () => {
      const inp = $('#tManual', el);
      const sec = parseInt(inp.value, 10);
      if (sec > 0) {
        sets.push({ sec });
        inp.value = '';
        renderSets();
      }
    };
  } else {
    const set = (v) => { reps = Math.max(0, Math.min(999, v)); num.textContent = reps; };
    $('#tMinus', el).onclick = () => set(reps - 1);
    $('#tPlus', el).onclick = () => set(reps + 1);
    $('#tAdd', el).onclick = () => {
      if (reps <= 0) return;
      sets.push({ reps });
      renderSets();
    };
  }

  $('#tCancel', el).onclick = () => closeSheet();
  $('#tDone', el).onclick = () => {
    stopTimer();
    addLog(exId, sets, date, { target: { ...t } });
    const next = date ? null : applyProgression(exId, sets);
    closeSheet(true);
    if (quiet) {
      // Meldung übernimmt die App
    } else if (next && next.jumped) {
      toast(`Du schaffst locker mehr! Neues Ziel ${ex.name}: ${isHold ? fmtSec(next.sec) : next.reps + ' Wdh.'} 🚀`, 5000);
    } else if (next) {
      toast(`Ziel steigt! ${ex.name}: ${isHold ? fmtSec(next.sec) : next.reps + ' Wdh.'} 💪`, 4000);
    } else {
      toast('Gespeichert! 💪');
    }
    onFinish && onFinish(true, next);
  };
}
