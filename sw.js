// Service worker Carnet d’Or : reçoit les notifications même téléphone verrouillé / app fermée.
// v247 : garde en mémoire les tuiles IGN téléchargées (carte hors réseau) et les bibliothèques de l'app.
// La page de l'app reste toujours chargée en priorité depuis le réseau (mises à jour inchangées).
self.addEventListener('install', () => self.skipWaiting());
// v378 : la carte hors réseau est rangée dans une base à part (IndexedDB « acca-offmap »), lue seulement quand la carte s'affiche.
// L'ancien stockage des tuiles (Cache « acca-tiles-v1 ») ralentissait l'ouverture sur iPhone : il est supprimé.
self.addEventListener('activate', e => e.waitUntil((async () => { try { await caches.delete('acca-tiles-v1'); } catch (x) {} await self.clients.claim(); })()));
const OFFDB = () => new Promise((ok, ko) => { const r = indexedDB.open('acca-offmap', 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
let _offdb = null; const offdb = () => (_offdb = _offdb || OFFDB().catch(x => { _offdb = null; throw x; }));
const offGet = async k => { const db = await offdb(); return new Promise(ok => { const q = db.transaction('t').objectStore('t').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); };
const offPut = async (k, v) => { const db = await offdb(); return new Promise(ok => { const tx = db.transaction('t', 'readwrite'); tx.objectStore('t').put(v, k); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); }); };
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Carnet d’Or', body: e.data ? e.data.text() : '' }; }
  const urgent = !!d.urgent;
  e.waitUntil(self.registration.showNotification(d.title || 'Carnet d’Or', {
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

const TILES = 'acca-tiles-v1', SHELL = 'acca-shell-v1';
const SHELL_HOSTS = ['cdn.tailwindcss.com', 'unpkg.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u; try { u = new URL(req.url); } catch (x) { return; }
  if (/\.mp4$/i.test(u.pathname)) return; // v331 : vidéo de fond laissée au navigateur (lecture par morceaux)
  if (u.hostname === 'data.geopf.fr' || u.hostname === 's3.amazonaws.com') {
    e.respondWith((async () => {
      try { const v = await offGet(req.url); if (v && v.b) return new Response(v.b, { headers: { 'content-type': v.ty || 'image/png' } }); } catch (x) {}
      const r = await fetch(req.url, { mode: 'cors' }).catch(() => null);
      if (r && r.ok) { const cl = r.clone(); e.waitUntil(cl.blob().then(b => offPut(req.url, { b, ty: cl.headers.get('content-type') || 'image/png' })).catch(() => {})); return r; }
      return r || new Response('', { status: 504 });
    })());
    return;
  }
  if (SHELL_HOSTS.includes(u.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(req.url);
      const net = fetch(req.url, { mode: 'cors' }).then(r => { if (r && r.ok) c.put(req.url, r.clone()).catch(() => {}); return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || fetch(req).catch(() => new Response('', { status: 504 }));
    })());
    return;
  }
  if (u.origin === self.location.origin && (u.pathname.includes('/paysages/') || u.pathname.includes('/images/') || u.pathname.includes('/assets/'))) { // images de fond : gardées pour le hors-ligne
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(req.url);
      if (hit) return hit;
      const r = await fetch(req).catch(() => null);
      if (r && r.ok) c.put(req.url, r.clone()).catch(() => {});
      return r || new Response('', { status: 504 });
    })());
    return;
  }
  if (req.mode === 'navigate' && u.origin === self.location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      // v336 : ouverture immédiate depuis la copie du téléphone, la nouvelle version se télécharge en arrière-plan
      const hit = (await c.match(u.pathname)) || (await c.match(u.pathname, { ignoreSearch: true })) || (await c.match('/', { ignoreSearch: true })); // v376 : recherche directe d'abord
      // v363 : la nouvelle page n'est gardée qu'une fois tous ses morceaux (assets/…?v=) téléchargés : jamais de mélange de versions hors réseau
      const net = fetch(req).then(async r => { if (r && r.ok) { try { const html = await r.clone().text(), base = new URL(u.pathname, self.location.origin);
            const parts = [...new Set([...html.matchAll(/(?:src|href)="(assets\/[^"]+\?v=[^"]+)"/g)].map(x => new URL(x[1], base).href))];
            const miss = []; for (const a of parts) { if (!(await c.match(a))) miss.push(a); }
            const got = await Promise.all(miss.map(a => fetch(a).then(x => (x && x.ok ? c.put(a, x) : Promise.reject())).then(() => true, () => false)));
            if (got.every(Boolean)) { await c.put(u.pathname, r.clone());
              // v376 : on efface les morceaux des anciennes versions (assets/…?v=ancienne) pour garder le stock léger
              try { const keep = new Set(parts); for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.origin === self.location.origin && /\/assets\//.test(ku.pathname) && ku.search.startsWith('?v=') && !keep.has(ku.href)) await c.delete(k); } } catch (x) {} }
          } catch (x) {} } return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      try {
        const r = await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('t')), 8000))]);
        return r || Response.error();
      } catch (x) { return Response.error(); }
    })());
  }
});
