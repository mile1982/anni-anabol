// Push-Erinnerungen über den Cloudflare Worker
import { WORKER_URL, VAPID_PUBLIC_KEY } from './config.js';
import { state, save, isoDate } from './store.js';

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function b64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const s = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function api(path, body) {
  const r = await fetch(WORKER_URL.replace(/\/$/, '') + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Server: ${r.status} ${await r.text()}`);
  return r.json().catch(() => ({}));
}

async function currentSub() {
  if (!supported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

const schedule = () => Object.entries(state.plan.days).map(([dow, d]) => ({ dow: Number(dow), time: d.time }));
const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin';

export async function pushStatus() {
  const configured = Boolean(WORKER_URL && VAPID_PUBLIC_KEY);
  const sub = configured && supported() ? await currentSub().catch(() => null) : null;
  return {
    configured,
    supported: supported(),
    needsHomescreen: isIOS() && !isStandalone(),
    permission: 'Notification' in window ? Notification.permission : 'unsupported',
    subscribed: Boolean(sub),
  };
}

export async function enablePush() {
  if (!supported()) throw new Error('Push wird hier nicht unterstützt');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Mitteilungen wurden nicht erlaubt');
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC_KEY) }));
  await api('/subscribe', { subscription: sub.toJSON(), schedule: schedule(), tz: tz() });
  state.settings.pushEnabled = true;
  save();
}

export async function disablePush() {
  const sub = await currentSub();
  if (sub) {
    await api('/unsubscribe', { endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe();
  }
  state.settings.pushEnabled = false;
  save();
}

/** Plan an den Server melden (nach Planänderungen und beim App-Start). */
export async function syncPush() {
  if (!WORKER_URL) return;
  const sub = await currentSub();
  if (!sub) return;
  await api('/subscribe', { subscription: sub.toJSON(), schedule: schedule(), tz: tz() });
}

export async function sendTestPush() {
  const sub = await currentSub();
  if (!sub) throw new Error('Erinnerungen sind nicht aktiv');
  await api('/test', { endpoint: sub.endpoint });
}

/** Trainiert → keine Erinnerung mehr für diesen Tag (bei vorgezogenem Training: für den geplanten Tag). */
export async function markTrainedToday(date = isoDate()) {
  if (!WORKER_URL) return;
  const sub = await currentSub().catch(() => null);
  if (!sub) return;
  api('/trained', { endpoint: sub.endpoint, date }).catch(() => {});
}
