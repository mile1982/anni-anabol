// Service Worker: offline nutzbar + Push-Nachrichten anzeigen
const CACHE = 'anni-anabol-v31';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/pixel.css',
  'js/app.js', 'js/title.js', 'js/ui.js', 'js/store.js', 'js/tracker.js', 'js/plan.js', 'js/calendar.js', 'js/dashboard.js',
  'js/push.js', 'js/config.js', 'js/data/exercises.js', 'js/data/ranks.js', 'js/data/cheers.js',
  'js/studio/scene.js', 'js/studio/room.js', 'js/studio/avatar.js', 'js/studio/sprites.js', 'js/studio/poses.js', 'js/studio/assets.js', 'js/studio/buddy.js', 'js/studio/xmas.js',
  'assets/studio/sprites.json', 'assets/studio/room.png', 'assets/studio/sofa.png', 'assets/studio/mat.png', 'assets/studio/mat2.png', 'assets/studio/anni-idle.png', 'assets/studio/anni-walk.png', 'assets/studio/anni-flex.png', 'assets/studio/anni-cheer.png', 'assets/studio/anni-crunch.png', 'assets/studio/anni-plank.png', 'assets/studio/anni-glutebridge.png', 'assets/studio/anni-hipthrust.png', 'assets/studio/anni-dips.png', 'assets/studio/anni-splitsquat.png', 'assets/studio/anni-inclinepushup.png',
  'assets/studio/box.png', 'assets/studio/kb.png', 'assets/studio/blocks.png', 'assets/studio/anni-boxjump.png', 'assets/studio/anni-stepup.png', 'assets/studio/anni-gobletsquat.png', 'assets/studio/anni-shoulderpress.png', 'assets/studio/anni-kbswing.png', 'assets/studio/anni-rdl.png', 'assets/studio/anni-gorillarow.png', 'assets/studio/anni-blockpushup.png', 'assets/studio/anni-deadbug.png',
  'assets/studio/anni-reverselunge.png', 'assets/studio/anni-cd_roll.png', 'assets/studio/anni-cd_quads.png', 'assets/studio/anni-cd_glutes.png', 'assets/studio/anni-cd_calves.png', 'assets/studio/anni-cd_back.png',
  'assets/studio/buddy-idle.png', 'assets/studio/buddy-walk.png', 'assets/studio/buddy-cheer.png', 'assets/studio/buddy-sit.png', 'assets/studio/buddy-sitcheer.png', 'assets/studio/buddy-boxclap.png', 'assets/icons/st-kb.png', 'assets/icons/st-box.png', 'assets/icons/st-sofa.png', 'assets/icons/st-mat.png', 'assets/studio/anni-wu_march.png', 'assets/studio/anni-wu_arms.png', 'assets/studio/anni-wu_hips.png', 'assets/studio/anni-wu_squat.png', 'assets/studio/anni-wu_catcow.png', 'assets/studio/buddy-crunch.png', 'assets/studio/buddy-plank.png', 'assets/studio/buddy-glutebridge.png', 'assets/studio/buddy-hipthrust.png', 'assets/studio/buddy-dips.png', 'assets/studio/buddy-splitsquat.png', 'assets/studio/buddy-inclinepushup.png',
  'assets/studio/buddy-boxjump.png', 'assets/studio/buddy-stepup.png', 'assets/studio/buddy-gobletsquat.png', 'assets/studio/buddy-shoulderpress.png', 'assets/studio/buddy-kbswing.png', 'assets/studio/buddy-rdl.png', 'assets/studio/buddy-gorillarow.png', 'assets/studio/buddy-blockpushup.png', 'assets/studio/buddy-deadbug.png',
  'assets/levels/lvl1.png', 'assets/levels/lvl2.png', 'assets/levels/lvl3.png', 'assets/levels/lvl4.png', 'assets/levels/lvl5.png', 'assets/levels/lvl6.png', 'assets/levels/lvl7.png', 'assets/levels/lvl8.png', 'assets/levels/lvl9.png', 'assets/levels/lvl10.png',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Stale-while-revalidate: sofort aus dem Cache, im Hintergrund aktualisieren
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.hostname.endsWith('googleapis.com') || url.hostname.endsWith('gstatic.com');
  if (url.origin !== location.origin && !isFont) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: url.origin === location.origin });
      const net = fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(() => cached);
      return cached || net;
    }),
  );
});

self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data && e.data.text() }; }
  const title = data.title || 'Anni Anabol 🦊';
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || 'Zeit fürs Training!',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag: data.tag || 'anni-reminder',
    data: { url: data.url || './' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) if ('focus' in c) return c.focus();
    return self.clients.openWindow(e.notification.data?.url || './');
  })());
});
