// Anni Anabol – Erinnerungs-Server (Cloudflare Worker)
// Speichert Push-Abos + Trainingszeiten in KV und schickt per Cron die Erinnerungen.
import { sendPush } from './webpush.js';

const PUSH_HOSTS = ['push.apple.com', 'fcm.googleapis.com', 'push.services.mozilla.com', 'notify.windows.com'];

const MESSAGES = [
  'Die Matte wartet schon auf dich! 🦊',
  'Fuchs-Power aktivieren – Zeit fürs Training! 💪',
  'Anni, das Sofa ist heute dein Fitnessgerät 🛋️',
  'Anabol-Modus: AN. Los geht’s! 🔥',
  'Deine Muskeln haben angerufen. Sie wollen trainieren 😄',
];

const cors = (env) => ({
  'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
});
const json = (env, data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...cors(env) } });

async function keyFor(endpoint) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)));
  return 'sub:' + [...h.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function validEndpoint(ep) {
  try {
    const u = new URL(ep);
    return u.protocol === 'https:' && PUSH_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch {
    return false;
  }
}

const vapid = (env) => ({
  publicKey: env.VAPID_PUBLIC_KEY,
  privateJwk: JSON.parse(env.VAPID_PRIVATE_JWK),
  subject: env.VAPID_SUBJECT,
});

/** Lokale Zeit in einer Zeitzone: Datum, Wochentag (1=Mo), Minuten seit Mitternacht */
export function localNow(tz, date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' })
      .formatToParts(date).map((p) => [p.type, p.value]),
  );
  const dow = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[parts.weekday];
  return { date: `${parts.year}-${parts.month}-${parts.day}`, dow, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

/** Welche Erinnerung ist jetzt fällig? (Zeitfenster 20 Minuten, damit kein Cron-Lauf verpasst wird) */
export function dueSlot(rec, now) {
  const t = localNow(rec.tz || 'Europe/Berlin', now);
  if (rec.trained === t.date) return null;
  for (const s of rec.schedule || []) {
    if (s.dow !== t.dow) continue;
    const [h, m] = s.time.split(':').map(Number);
    const slot = h * 60 + m;
    const id = `${t.date} ${s.time}`;
    if (t.minutes >= slot && t.minutes < slot + 20 && rec.lastSent !== id) return id;
  }
  return null;
}

async function notify(env, key, rec, message) {
  const r = await sendPush(rec.subscription, message, vapid(env));
  if (r.status === 404 || r.status === 410) {
    await env.SUBS.delete(key); // Abo existiert nicht mehr
  }
  return r;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(env) });
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/') return json(env, { ok: true, app: 'anni-anabol-push' });
    if (req.method !== 'POST') return json(env, { error: 'method' }, 405);

    let body;
    try { body = await req.json(); } catch { return json(env, { error: 'json' }, 400); }

    if (url.pathname === '/subscribe') {
      const sub = body.subscription;
      if (!sub || !validEndpoint(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return json(env, { error: 'subscription' }, 400);
      const schedule = (Array.isArray(body.schedule) ? body.schedule : [])
        .filter((s) => Number.isInteger(s.dow) && s.dow >= 1 && s.dow <= 7 && /^\d{2}:\d{2}$/.test(s.time))
        .slice(0, 14);
      const key = await keyFor(sub.endpoint);
      const old = (await env.SUBS.get(key, 'json')) || {};
      const rec = { ...old, subscription: { endpoint: sub.endpoint, keys: sub.keys }, schedule, tz: String(body.tz || 'Europe/Berlin').slice(0, 64) };
      await env.SUBS.put(key, JSON.stringify(rec));
      return json(env, { ok: true, schedule });
    }

    const key = body.endpoint ? await keyFor(body.endpoint) : null;
    const rec = key ? await env.SUBS.get(key, 'json') : null;
    if (!rec) return json(env, { error: 'unknown subscription' }, 404);

    if (url.pathname === '/unsubscribe') {
      await env.SUBS.delete(key);
      return json(env, { ok: true });
    }
    if (url.pathname === '/trained') {
      rec.trained = String(body.date || '').slice(0, 10);
      await env.SUBS.put(key, JSON.stringify(rec));
      return json(env, { ok: true });
    }
    if (url.pathname === '/test') {
      const r = await notify(env, key, rec, { title: 'Anni Anabol 🦊', body: 'Test erfolgreich! So sehen deine Erinnerungen aus 💪', tag: 'anni-test' });
      return json(env, r, r.status < 300 ? 200 : 502);
    }
    return json(env, { error: 'not found' }, 404);
  },

  async scheduled(event, env) {
    const now = new Date(event.scheduledTime || Date.now());
    let cursor;
    do {
      const page = await env.SUBS.list({ prefix: 'sub:', cursor });
      for (const { name } of page.keys) {
        const rec = await env.SUBS.get(name, 'json');
        if (!rec) continue;
        const slot = dueSlot(rec, now);
        if (!slot) continue;
        const body = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
        const r = await notify(env, name, rec, { title: 'Zeit fürs Training!', body });
        if (r.status < 300) {
          rec.lastSent = slot;
          await env.SUBS.put(name, JSON.stringify(rec));
        }
      }
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor);
  },
};
