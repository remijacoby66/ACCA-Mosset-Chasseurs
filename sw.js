// Service worker Carnet d’Or : reçoit les notifications même téléphone verrouillé / app fermée.
// v247 : garde en mémoire les tuiles IGN téléchargées (carte hors réseau) et les bibliothèques de l'app.
// La page de l'app reste toujours chargée en priorité depuis le réseau (mises à jour inchangées).
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(Promise.race([prerange(), new Promise(r => setTimeout(r, 20000))])); });
// v378 : la carte hors réseau est rangée dans une base à part (IndexedDB « acca-offmap »), lue seulement quand la carte s'affiche.
// L'ancien stockage des tuiles (Cache « acca-tiles-v1 ») ralentissait l'ouverture sur iPhone : il est supprimé.
self.addEventListener('activate', e => e.waitUntil((async () => { try { await caches.delete('acca-tiles-v1'); } catch (x) {} await self.clients.claim(); prerange(); })()));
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
  let url = (e.notification.data && e.notification.data.url) || './';
  // v407 : une notification du chat ouvre directement la bonne discussion
  const tag = String(e.notification.tag || ''), chat = /^cabane(-|$)/.test(tag) ? (tag.slice(7) || 'equipe') : '';
  let chat2 = chat, jour = '';
  /* v531 : réponse à un sondage, nouveau groupe, photo ou commentaire de battue : on ouvre le bon endroit */
  try { const q = new URL(url, self.location.href).searchParams; if (!chat2) chat2 = q.get('chat') || ''; jour = q.get('jour') || ''; } catch (x) {}
  if (chat2) url = './?chat=' + encodeURIComponent(chat2);
  /* v541 : l'endroit à ouvrir est aussi noté dans le téléphone, au cas où l'appli devrait redémarrer */
  if (chat2 || jour) e.waitUntil(caches.open('acca-cible').then(c => c.put('./__cible', new Response(JSON.stringify({ chat: chat2, jour, t: Date.now() })))).catch(() => {}));
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { if (chat2 || jour) try { c.postMessage(chat2 ? { type: 'chat', cid: chat2 } : { type: 'jour', d: jour }); } catch (x) {} return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});

const TILES = 'acca-tiles-v1', SHELL = 'acca-shell-v1';
// v396 : hors réseau, l'appli ne doit jamais s'ouvrir sur un écran blanc
const SCOPE = new URL(self.registration.scope).pathname;
const propre = async r => (r.redirected ? new Response(await r.blob(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }) : r);
const pageQuelconque = async c => { try { for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.origin === self.location.origin && (ku.pathname === SCOPE || /\/(index\.html)?$/.test(ku.pathname)) && !/\/(assets|images|paysages)\//.test(ku.pathname)) { const r = await c.match(k); if (r) return r; } } } catch (x) {} return null; };
// la nouvelle page n'est gardée qu'une fois tous ses morceaux (assets/…?v=) téléchargés : jamais de mélange de versions hors réseau.
// S'il n'y a encore aucune copie sur le téléphone, on la garde quand même (mieux qu'un écran blanc).
const garderPage = async (c, r, aucune) => {
  const html = await r.clone().text(), base = new URL(SCOPE, self.location.origin);
  if (!html.includes('APP_BUILD_VERSION')) return false; // v562 : seule la vraie page de l'appli est gardée (pas version.txt, ni une page d'erreur)
  const parts = [...new Set([...html.matchAll(/(?:src|href)="(assets\/[^"]+\?v=[^"]+)"/g)].map(x => new URL(x[1], base).href))];
  const miss = []; for (const a of parts) { if (!(await c.match(a))) miss.push(a); }
  const got = await Promise.all(miss.map(a => fetch(a).then(x => (x && x.ok ? c.put(a, x) : Promise.reject())).then(() => true, () => false)));
  if (!got.every(Boolean) && !aucune) return false;
  const page = () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  await c.put(SCOPE, page()); await c.put(SCOPE + 'index.html', page());
  // v376 : on efface les morceaux des anciennes versions (assets/…?v=ancienne) pour garder le stock léger
  if (got.every(Boolean)) try { const keep = new Set(parts); for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.origin === self.location.origin && /\/assets\//.test(ku.pathname) && ku.search.startsWith('?v=') && !keep.has(ku.href)) await c.delete(k); } } catch (x) {}
  return true;
};
const pageSecours = () => new Response(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Carnet d’Or</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#13251e;color:#F6F2E8;font:16px/1.45 system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}b{display:block;font-size:22px;color:#F6D58E;margin-bottom:8px}button{margin-top:18px;background:#F6D58E;color:#13251e;border:0;border-radius:99px;padding:14px 26px;font-weight:800;font-size:16px}</style></head><body><div><b>Pas de réseau</b>Le Carnet d’Or n’a pas encore pu être rangé sur ce téléphone.<br>Ouvre-le une fois avec du réseau : ensuite il marchera aussi sans.<br><button onclick="location.reload()">Réessayer</button></div><script>addEventListener('online',()=>location.reload())</script></body></html>`, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
// à l'installation et à chaque mise à jour du service worker : on range tout de suite la page et ses morceaux
const prerange = async () => { try { const c = await caches.open(SHELL); const r = await fetch(SCOPE, { cache: 'no-store' }); if (r && r.ok && !r.redirected) { const html = await r.clone().text(); await garderPage(c, r, !(await c.match(SCOPE))); await garderBiblios(c, html); } } catch (x) {} };
// v501 : les bibliothèques (Firebase, carte) sont rangées dès la 1re ouverture : l'appli rouvre sans réseau même si elle n'a été ouverte qu'une fois
const garderBiblios = async (c, html) => { for (const u of new Set([...html.matchAll(/(?:src|href)="(https:\/\/(?:www\.gstatic\.com|cdnjs\.cloudflare\.com)\/[^"]+\.(?:js|css))"/g)].map(x => x[1]))) { try { if (await c.match(u)) continue; const r = await fetch(u, { mode: 'cors' }); if (r && r.ok) await c.put(u, r); } catch (x) {} } };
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
      // v553 : les photos les plus fines (zoom 19) et l'ombrage laser le plus fin (zoom 17) ne sont pas gardés, pour ne pas remplir le téléphone
      if (r && r.ok && !/TILEMATRIX=19(&|$)/.test(u.search) && !/LIDAR-HD.*TILEMATRIX=17(&|$)/.test(u.search)) { const cl = r.clone(); e.waitUntil(cl.blob().then(b => offPut(req.url, { b, ty: cl.headers.get('content-type') || 'image/png' })).catch(() => {})); }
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
      // v396 : on cherche la copie sous toutes ses adresses (avec ou sans index.html), puis n'importe quelle page gardée
      const hit = (await c.match(u.pathname)) || (await c.match(u.pathname, { ignoreSearch: true })) || (await c.match(SCOPE)) || (await c.match(SCOPE + 'index.html', { ignoreSearch: true })) || (await pageQuelconque(c));
      const net = fetch(req).then(async r => { if (r && r.ok && !r.redirected) { try { await garderPage(c, r.clone(), !hit); } catch (x) {} } return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return propre(hit); }
      try {
        const r = await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('t')), 8000))]);
        if (r && r.ok) return r;
      } catch (x) {}
      const tard = (await c.match(SCOPE)) || (await pageQuelconque(c)); if (tard) return propre(tard);
      return pageSecours();
    })());
  }
});
