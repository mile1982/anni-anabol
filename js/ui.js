// Kleine UI-Helfer: Bottom-Sheet, Toast, Escaping
const sheet = document.getElementById('sheet');
const backdrop = document.getElementById('sheetBackdrop');
let onCloseCb = null;

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function openSheet(html, { onClose, dismissable = true } = {}) {
  sheet.innerHTML = html + (dismissable ? '<button class="btn ghost small close" data-close aria-label="Schließen">✕</button>' : '');
  sheet.hidden = false;
  backdrop.hidden = false;
  backdrop.onclick = dismissable ? () => closeSheet() : null;
  sheet.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => closeSheet()));
  onCloseCb = onClose || null;
  sheet.scrollTop = 0;
  return sheet;
}

export function closeSheet(silent = false) {
  sheet.hidden = true;
  backdrop.hidden = true;
  sheet.innerHTML = '';
  const cb = onCloseCb;
  onCloseCb = null;
  if (!silent && cb) cb();
}

let toastTimer;
export function toast(msg, ms = 2600) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), ms);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
