// Trainingsplan, Ziele, Erinnerungen, Backup
import { EXERCISES, STATIONS, exerciseById, WARMUP, COOLDOWN, sortByOrder } from './data/exercises.js';
import { state, save, WD, WD_LONG, targetOf, exportJson, importJson, sessionPlan, swapAB, weekday, planExercises } from './store.js';
import { esc, toast, $, $$ } from './ui.js';
import { pushStatus, enablePush, disablePush, sendTestPush, syncPush } from './push.js';

export function renderPlan(root) {
  const days = state.plan.days;
  root.innerHTML = `
    <h2>TRAININGSTAGE</h2>
    <div class="days">
      ${[1, 2, 3, 4, 5, 6, 7].map((d) => `<button class="day ${days[d] ? 'on' : ''}" data-day="${d}">${WD[d]}</button>`).join('')}
    </div>
    <div id="dayCards"></div>

    <h2>PLAN A / B</h2>
    <div class="card">
      <p class="note" style="margin-top:0">Ganzkörper im Wechsel: Woche 1 A – B – A, Woche 2 B – A – B. An einem freien Tag ziehst du einfach das nächste Training vor, die anderen Tage bleiben gleich. Hast du ein Training verpasst, fragt die App, ob du es nachholen oder ins nächste einsteigen willst. Die Übungen laufen automatisch von groß nach klein: Sprünge, Beine/Po, Oberkörper, zum Schluss Rumpf. <b>${esc(nextText())}</b></p>
      <button class="btn ghost small" id="swapAB">⇄ A UND B TAUSCHEN</button>
      <p class="note">${esc(WARMUP)}<br>${esc(COOLDOWN)}</p>
    </div>
    <div id="abCards"></div>

    <h2>ZIELE</h2>
    <div class="card">
      <p class="note" style="margin-top:0">Schaffst du das Ziel <b>3 Trainings in Folge</b> in allen Sätzen, steigt es um 1 Wdh. bzw. 5 s. Liegst du in einem Training in jedem Satz deutlich darüber (mind. 2 Wdh. bzw. 10 s), springt das Ziel sofort auf deinen schwächsten Satz. Beispiel: Ziel 12, geschafft 18 und 19 → neues Ziel 18.</p>
      ${planExercises().map(exerciseById).filter(Boolean).map((ex) => {
        const t = targetOf(ex.id);
        const k = ex.type === 'hold' ? 'sec' : 'reps';
        return `<div class="row"><div class="grow">${esc(ex.name)}<small>${esc(STATIONS[ex.station].name)}</small></div>
          <div class="inline">
            <input type="number" inputmode="numeric" min="1" max="10" value="${t.sets}" data-t="${ex.id}" data-k="sets" aria-label="Sätze" style="width:56px">
            ×
            <input type="number" inputmode="numeric" min="1" max="999" value="${t[k]}" data-t="${ex.id}" data-k="${k}" aria-label="${k === 'sec' ? 'Sekunden' : 'Wiederholungen'}" style="width:70px">
            <span class="note">${k === 'sec' ? 's' : 'Wdh.'}</span>
          </div></div>`;
      }).join('')}
    </div>

    <h2>ERINNERUNGEN</h2>
    <div class="card" id="pushCard"></div>

    <h2>DATEN</h2>
    <div class="card">
      <p class="note" style="margin-top:0">Alle Daten liegen nur auf diesem Gerät. Mach ab und zu eine Sicherung.</p>
      <div class="btns">
        <button class="btn ghost small" id="exp">⬇ SICHERUNG</button>
        <label class="btn ghost small" style="margin:3px;color:var(--ink)">⬆ LADEN<input type="file" id="imp" accept="application/json" hidden></label>
      </div>
    </div>
  `;

  // Tage an/aus
  $$('[data-day]', root).forEach((b) => (b.onclick = () => {
    const d = b.dataset.day;
    if (days[d]) delete days[d];
    else days[d] = { time: '18:00' };
    save();
    syncPush().catch(() => {});
    renderPlan(root);
  }));

  // Uhrzeit je Trainingstag
  const cards = $('#dayCards', root);
  const active = Object.keys(days).sort();
  cards.innerHTML = active.length ? `<div class="card">${active.map((d) => `
      <div class="row">
        <div class="grow">${WD_LONG[d]}</div>
        <input type="time" value="${days[d].time}" data-time="${d}" aria-label="Uhrzeit ${WD_LONG[d]}">
      </div>`).join('')}</div>` : '<p class="empty">Wähle oben deine Trainingstage.</p>';

  $$('[data-time]', cards).forEach((i) => (i.onchange = () => {
    days[i.dataset.time].time = i.value || '18:00';
    save();
    syncPush().catch(() => {});
    toast('Uhrzeit gespeichert');
  }));

  // Übungen in Plan A und Plan B
  const ab = $('#abCards', root);
  ab.innerHTML = ['A', 'B'].map((k) => `
    <div class="card">
      <h3 style="margin-top:0">Plan ${k}</h3>
      <div class="exlist">
        ${sortByOrder(EXERCISES.map((e) => e.id)).map(exerciseById).map((ex) => `<label><input type="checkbox" data-ab="${k}" data-ex="${ex.id}" ${state.plan[k].includes(ex.id) ? 'checked' : ''}>
          ${esc(ex.name)} <span class="note">· ${esc(STATIONS[ex.station].name)}</span></label>`).join('')}
      </div>
    </div>`).join('');
  $$('[data-ab]', ab).forEach((c) => (c.onchange = () => {
    const k = c.dataset.ab;
    const ids = new Set(state.plan[k]);
    if (c.checked) ids.add(c.dataset.ex);
    else ids.delete(c.dataset.ex);
    // bisherige Reihenfolge behalten, neue Übungen hinten anhängen
    const kept = state.plan[k].filter((id) => ids.has(id));
    state.plan[k] = [...kept, ...[...ids].filter((id) => !kept.includes(id))];
    save();
    renderPlan(root);
  }));
  $('#swapAB', root).onclick = () => {
    swapAB();
    toast('A und B getauscht');
    renderPlan(root);
  };

  // Ziele
  $$('[data-t]', root).forEach((i) => (i.onchange = () => {
    const v = parseInt(i.value, 10);
    if (!(v > 0)) return;
    state.targets[i.dataset.t] = { ...targetOf(i.dataset.t), [i.dataset.k]: v };
    save();
    toast(`Ziel ${exerciseById(i.dataset.t).name} gespeichert`);
  }));

  // Backup
  $('#exp', root).onclick = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `anni-anabol-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#imp', root).onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      importJson(await f.text());
      toast('Sicherung geladen ✔');
      renderPlan(root);
    } catch (err) {
      toast(err.message);
    }
  };

  renderPushCard($('#pushCard', root));
}

// "Nächstes Training: Mittwoch · Plan B"
function nextText() {
  const p = sessionPlan();
  if (!p) return '';
  return p.pulled ? `Nächstes Training: ${WD_LONG[weekday(p.date)]} · Plan ${p.label} (geht auch schon heute)` : `Heute · Plan ${p.label}`;
}

async function renderPushCard(box) {
  const st = await pushStatus();
  let html = '';
  if (!st.configured) {
    html = `<p class="note" style="margin-top:0">Der Erinnerungs-Server ist noch nicht eingerichtet (siehe README → „Push-Server“).</p>`;
  } else if (st.needsHomescreen) {
    html = `<div class="warn">📲 Erinnerungen gehen auf dem iPhone nur, wenn Anni Anabol auf dem Home-Bildschirm liegt:<br>
      Safari → <b>Teilen</b> (□↑) → <b>Zum Home-Bildschirm</b>. Danach die App von dort öffnen.</div>`;
  } else if (!st.supported) {
    html = `<p class="note">Dieses Gerät/dieser Browser unterstützt keine Push-Nachrichten.</p>`;
  } else if (st.permission === 'denied') {
    html = `<div class="warn">Mitteilungen sind blockiert. Einstellungen → Mitteilungen → Anni Anabol → erlauben.</div>`;
  } else if (st.subscribed) {
    html = `<p style="margin-top:0">🔔 Erinnerungen sind <b>an</b>. Du bekommst zu jeder Trainingszeit eine Nachricht – außer du hast an dem Tag schon trainiert.</p>
      <div class="btns"><button class="btn teal small" id="pTest">TEST-NACHRICHT</button><button class="btn ghost small" id="pOff">AUSSCHALTEN</button></div>`;
  } else {
    html = `<p style="margin-top:0">Lass dich zu deinen Trainingszeiten erinnern.</p>
      <button class="btn pink block" id="pOn">🔔 ERINNERUNGEN AKTIVIEREN</button>`;
  }
  box.innerHTML = html;
  const on = $('#pOn', box), off = $('#pOff', box), test = $('#pTest', box);
  if (on) on.onclick = async () => {
    try {
      await enablePush();
      toast('Erinnerungen aktiviert 🔔');
    } catch (e) {
      toast(e.message || 'Hat nicht geklappt');
    }
    renderPushCard(box);
  };
  if (off) off.onclick = async () => { await disablePush(); renderPushCard(box); };
  if (test) test.onclick = async () => {
    try { await sendTestPush(); toast('Test gesendet – gleich kommt sie!'); } catch (e) { toast(e.message); }
  };
}
