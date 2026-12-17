// Service worker ACCA Mosset : reçoit les notifications même téléphone verrouillé / app fermée.
// Ne met rien en cache (l'app se met à jour comme avant).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'ACCA Mosset', body: e.data ? e.data.text() : '' }; }
  const urgent = !!d.urgent;
  e.waitUntil(self.registration.showNotification(d.title || 'ACCA Mosset', {
    body: d.body || '',
    tag: d.tag || 'acca',
    renotify: true,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    requireInteraction: urgent,
    vibrate: urgent ? [400, 150, 400, 150, 400] : [120],
    data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
