// ===== v249 : vue 3D (relief + photo IGN + zones/postes) =====
V2.DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
V2.ML_VER = '4.7.1';
V2.loadML = () => new Promise((res, rej) => {
  if (window.maplibregl) return res();
  const base = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/' + V2.ML_VER + '/maplibre-gl.';
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'min.css'; document.head.appendChild(l);
  const sc = document.createElement('script'); sc.src = base + 'min.js'; sc.onload = () => res(); sc.onerror = () => rej(new Error('bibliothèque 3D indisponible (réseau ?)'));
  document.head.appendChild(sc);
});
V2.m3 = null;
V2.close3d = () => { try { V2.m3 && V2.m3.remove(); } catch (e) {} V2.m3 = null; const d = document.getElementById('v2-3d'); if (d) d.remove(); };
// ===== v249 : carte interactive en 3D (reprend ce que la carte plate affiche) =====
V2.e3 = { m: null, el: null, sig: '', markers: [], on: false, busy: false, fail: false, badge: null };
// v375 : sur un téléphone peu puissant (peu de mémoire ou processeur faible), la carte s'ouvre en 2D tant que le chasseur n'a pas choisi la 3D lui-même
V2.weak = () => { try { const n = navigator, ios = /iPhone|iPad|iPod/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1); if (ios) return false; const mem = Number(n.deviceMemory) || 0, cpu = Number(n.hardwareConcurrency) || 0; return (mem > 0 && mem <= 3) || (cpu > 0 && cpu <= 4) || Boolean(n.connection && n.connection.saveData); } catch (e) { return false; } };
V2.e3pref = () => { try { const v = localStorage.getItem('acca_map3d_v1'); if (v === '0') return false; if (v === '1') return true; return !V2.weak(); } catch (e) { return true; } };
V2.e3webgl = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } };
V2.e3visible = () => { const p = document.getElementById('ter-panel-map'), v = document.getElementById('v-territoire'); return !!(p && v && !v.classList.contains('hidden') && !p.classList.contains('hidden') && p.clientWidth > 50 && p.clientHeight > 50); };
V2.e3circle = (c, r) => { const out = [], k = 48, dLat = r / 111320, dLng = r / (111320 * Math.cos(c.lat * Math.PI / 180)); for (let i = 0; i <= k; i++) { const a = i / k * 2 * Math.PI; out.push([c.lng + dLng * Math.cos(a), c.lat + dLat * Math.sin(a)]); } return [out]; };
V2.e3collect = () => {
  const fills = [], lines = [], mk = [], pts = [];
  const ring = a => { const r = a.map(p => [p.lng, p.lat]); if (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1])) r.push(r[0]); return r; };
  map.eachLayer(l => {
    try {
      if (l instanceof L.Circle) { const o = l.options || {}, c = l.getLatLng(); const rg = V2.e3circle(c, l.getRadius()); fills.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', fo: o.fillOpacity == null ? 0.2 : o.fillOpacity }, geometry: { type: 'Polygon', coordinates: rg } }); lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: rg[0] } }); }
      else if (l instanceof L.CircleMarker) { const o = l.options || {}, c = l.getLatLng(); pts.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', c: o.color || '#fff', r: l.getRadius ? l.getRadius() : 6, fo: o.fillOpacity == null ? 0.2 : o.fillOpacity }, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } }); }
      else if (l instanceof L.Polygon) { const o = l.options || {}; let ll = l.getLatLngs(); if (ll.length && !Array.isArray(ll[0])) ll = [ll]; const rings = (Array.isArray(ll[0][0]) ? ll.reduce((a, b) => a.concat(b), []) : ll).filter(r => r.length >= 3).map(ring); if (!rings.length) return; fills.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', fo: o.fill === false ? 0 : (o.fillOpacity == null ? 0.2 : o.fillOpacity) }, geometry: { type: 'Polygon', coordinates: [rings[0]] } }); lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: rings[0] } }); }
      else if (l instanceof L.Polyline) { const o = l.options || {}; let ll = l.getLatLngs(); if (ll.length && Array.isArray(ll[0])) ll = ll[0]; if (ll.length < 2) return; lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: ll.map(p => [p.lng, p.lat]) } }); }
      else if (l instanceof L.Marker) { const ic = l._icon; if (!ic || !l.getLatLng || (typeof userGpsMarker !== 'undefined' && l === userGpsMarker)) return; const ll = l.getLatLng(); mk.push({ l, ll, drag: !!(l.dragging && l.dragging.enabled && l.dragging.enabled()), html: ic.innerHTML, w: (l.options.icon.options.iconSize || [0, 0])[0], h: (l.options.icon.options.iconSize || [0, 0])[1], an: l.options.icon.options.iconAnchor || null, img: ic.tagName === 'IMG' ? ic.src : '' }); }
    } catch (e) {}
  });
  return { fills, lines, mk, pts };
};
V2.e3dotCol = html => { const m = /<b[^>]*style="[^"]*background:\s*([^;"]+)/.exec(html || ''); return m ? m[1].trim() : ''; };
V2.e3draw = force => {
  const E3 = V2.e3; if (!E3.on || !E3.m || !E3.m.isStyleLoaded() || E3.drag) return;
  if (!force && E3.m.isMoving && E3.m.isMoving()) return;
  const c = V2.e3collect();
  const sig = JSON.stringify([c.fills, c.lines, c.pts]) + c.mk.map(x => x.ll.lat + ',' + x.ll.lng + (x.drag ? 'D' : '') + x.html).join('|');
  const bd = document.getElementById('map-ctx-badge'); const bh = bd ? bd.innerHTML : '';
  if (E3.badge) { if (E3.badge.innerHTML !== bh) E3.badge.innerHTML = bh; E3.badge.style.display = bh ? '' : 'none'; }
  if (!force && sig === E3.sig) return; E3.sig = sig;
  E3.m.getSource('o-fill').setData({ type: 'FeatureCollection', features: c.fills });
  E3.m.getSource('o-line').setData({ type: 'FeatureCollection', features: c.lines });
  E3.m.getSource('o-pt').setData({ type: 'FeatureCollection', features: c.pts });
  // v253 : de loin, les postes sont de simples points dessinés par la carte (fluide) ; les étiquettes détaillées n'apparaissent qu'en zoomant, et seulement dans l'écran
  c.mk.forEach(x => { x.dot = V2.e3dotCol(x.html); });
  E3.m.getSource('o-dot').setData({ type: 'FeatureCollection', features: c.mk.filter(x => x.dot).map(x => ({ type: 'Feature', properties: { c: x.dot }, geometry: { type: 'Point', coordinates: [x.ll.lng, x.ll.lat] } })) });
  E3.mk = c.mk; V2.e3dom(); V2.e3gps();
};
V2.e3dom = () => {
  const E3 = V2.e3; if (!E3.on || !E3.m || !E3.mk) return;
  const z = E3.m.getZoom(), bnd = E3.m.getBounds(), pad = 0.15;
  const w = bnd.getWest() - (bnd.getEast() - bnd.getWest()) * pad, e = bnd.getEast() + (bnd.getEast() - bnd.getWest()) * pad, so = bnd.getSouth() - (bnd.getNorth() - bnd.getSouth()) * pad, n = bnd.getNorth() + (bnd.getNorth() - bnd.getSouth()) * pad;
  const want = new Map();
  // v255 : les noms restent affichés (en plus petit) dès qu'il n'y a pas trop de repères à l'écran
  const nView = E3.mk.filter(x => x.ll.lng >= w && x.ll.lng <= e && x.ll.lat >= so && x.ll.lat <= n).length;
  const zMin = nView <= 40 ? 12 : (nView <= 90 ? 13.3 : 14.3);
  const sc = z < 13.5 ? 0.62 : z < 14.5 ? 0.78 : z < 15.5 ? 0.9 : 1;
  E3.mk.forEach(x => {
    const inView = x.ll.lng >= w && x.ll.lng <= e && x.ll.lat >= so && x.ll.lat <= n;
    if (!(x.drag || (inView && (!x.dot || z >= zMin)))) return;
    want.set(x.ll.lat + ',' + x.ll.lng + (x.drag ? 'D' : '') + '|' + x.html, x);
  });
  const have = E3.dom || (E3.dom = new Map());
  have.forEach((mm, k) => { if (!want.has(k)) { mm.remove(); have.delete(k); } });
  want.forEach((x, k) => {
    if (have.has(k)) { have.get(k)._x = x; return; }
    const el = document.createElement('div'); el.style.cssText = 'width:' + x.w + 'px;height:' + x.h + 'px;cursor:pointer';
    const inner = document.createElement('div'); inner.className = 'e3sc'; inner.style.cssText = 'transform-origin:0 0'; el.appendChild(inner);
    if (x.img) { const im = document.createElement('img'); im.src = x.img; inner.appendChild(im); } else inner.innerHTML = x.html;
    const off = x.an ? [x.w / 2 - x.an[0], x.h / 2 - x.an[1]] : [0, 0];
    const mm = new maplibregl.Marker({ element: el, offset: off, draggable: !!x.drag, opacityWhenCovered: '1' }).setLngLat([x.ll.lng, x.ll.lat]);
    mm._x = x;
    const L1 = () => mm._x.l;
    el.addEventListener('click', ev => { ev.stopPropagation(); try { L1().fire('click', { originalEvent: ev, latlng: L1().getLatLng(), target: L1() }); } catch (e) {} });
    el.addEventListener('contextmenu', ev => { ev.preventDefault(); try { L1().fire('contextmenu', { originalEvent: ev, latlng: L1().getLatLng(), target: L1() }); } catch (e) {} });
    ['mousedown', 'touchstart'].forEach(nm => el.addEventListener(nm, ev => { try { L1().fire(nm, { originalEvent: ev }); } catch (e) {} }, { passive: true }));
    ['mouseup', 'touchend', 'touchcancel'].forEach(nm => el.addEventListener(nm, ev => { try { L1().fire(nm === 'touchcancel' ? 'touchend' : nm, { originalEvent: ev }); } catch (e) {} }, { passive: true }));
    if (x.drag) {
      mm.on('dragstart', () => { E3.drag = true; });
      mm.on('drag', () => { const p = mm.getLngLat(); try { L1().setLatLng([p.lat, p.lng]); L1().fire('drag', { target: L1(), latlng: L1().getLatLng() }); } catch (e) {} });
      mm.on('dragend', () => { const p = mm.getLngLat(); try { L1().setLatLng([p.lat, p.lng]); } catch (e) {} E3.drag = false; try { L1().fire('dragend', { target: L1() }); } catch (e) {} setTimeout(() => V2.e3draw(true), 120); });
    }
    mm.addTo(E3.m); have.set(k, mm);
  });
  have.forEach(mm => { const i = mm.getElement().firstChild; if (i && i.style) i.style.transform = sc === 1 ? '' : 'scale(' + sc + ')'; });
  try { V2.e3declut(); } catch (e) {}
};
// v312 : carte lisible — quand des repères se chevauchent, les moins importants perdent d'abord leurs noms (icône seule), puis sont masqués ; on les retrouve en zoomant
V2.declut = (all, setZ) => {
  const rank = h => /gps-moi|zsp-lbl/.test(h) ? 0 : /mirador-occupe|chasseur-poste|pmx-fig/.test(h) ? 1 : /traqueur/.test(h) ? 2 : /pkx/.test(h) ? 3 : /local/.test(h) ? 4 : /pmx/.test(h) ? 5 : /lg-lbl/.test(h) ? 5.5 : 6;
  const box = (el, sel) => { let r = null; el.querySelectorAll(sel).forEach(n => { if (getComputedStyle(n).display === 'none') return; const b = n.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return; r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; }); return r; };
  const hit = (a, L) => L.some(b => a.l + 3 < b.r && a.r - 3 > b.l && a.t + 3 < b.b && a.b - 3 > b.t);
  all.forEach(o => { o.el.classList.remove('e3min', 'e3off'); o.rk = o.drag ? 0 : rank(o.html || ''); if (o.rk === 0) o.drag = true; }); // v329 : mon point GPS n'est jamais masqué
  all.sort((a, b) => a.rk - b.rk);
  const kept = [];
  all.forEach((o, i) => {
    if (setZ) o.el.style.zIndex = String(500 - i);
    let r = box(o.el, '*'); if (!r) return;
    if (o.drag || !hit(r, kept)) { kept.push(r); return; }
    o.el.classList.add('e3min'); r = box(o.el, 'img,.pkx-n');
    if (r && (!hit(r, kept) || o.rk <= 4)) { kept.push(r); return; } // chasseurs postés, traqueurs, prélèvements et local restent toujours visibles (icône seule au besoin)
    o.el.classList.add('e3off');
  });
};
V2.e3declut = () => { const E3 = V2.e3; if (!E3.on || !E3.dom) return; V2.declut([...E3.dom.values()].map(mm => ({ el: mm.getElement(), html: (mm._x && mm._x.html) || mm.getElement().innerHTML, drag: !!(mm._x && mm._x.drag) })), true); };
V2.declut2d = () => { const ct = document.getElementById('map'); if (!ct || !ct.offsetWidth) return; V2.declut([...ct.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon')].map(el => ({ el, html: el.innerHTML, drag: el.classList.contains('leaflet-marker-draggable') })), false); };

V2.e3style = () => ({ version: 8, sources: {
  ortho: { type: 'raster', tiles: [IGN_ORTHO_URL], tileSize: 256, maxzoom: 18, attribution: '© IGN' },
  plan: { type: 'raster', tiles: [IGN_PLAN_URL], tileSize: 256, maxzoom: 18, attribution: '© IGN' },
  dem: { type: 'raster-dem', tiles: [V2.DEM_URL], tileSize: 256, maxzoom: 14, encoding: 'terrarium', attribution: SRC_RELIEF },
  'o-fill': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  'o-line': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  'o-pt': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  'o-dot': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }
}, layers: [
  { id: 'plan', type: 'raster', source: 'plan', layout: { visibility: 'none' } },
  { id: 'ortho', type: 'raster', source: 'ortho' },
  { id: 'o-f', type: 'fill', source: 'o-fill', paint: { 'fill-color': ['get', 'fc'], 'fill-opacity': ['get', 'fo'] } },
  { id: 'o-l', type: 'line', source: 'o-line', filter: ['==', ['get', 'd'], 0], paint: { 'line-color': ['get', 'c'], 'line-width': ['get', 'w'] } },
  { id: 'o-ld', type: 'line', source: 'o-line', filter: ['==', ['get', 'd'], 1], paint: { 'line-color': ['get', 'c'], 'line-width': ['get', 'w'], 'line-dasharray': [2, 2] } },
  { id: 'o-p', type: 'circle', source: 'o-pt', paint: { 'circle-radius': ['get', 'r'], 'circle-color': ['get', 'fc'], 'circle-stroke-color': ['get', 'c'], 'circle-stroke-width': 2, 'circle-pitch-alignment': 'map' } },
  { id: 'o-d', type: 'circle', source: 'o-dot', maxzoom: 14.3, paint: { 'circle-radius': 6, 'circle-color': ['get', 'c'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } }
], terrain: { source: 'dem', exaggeration: 1.4 } });
V2.e3on = async () => {
  const E3 = V2.e3; if (E3.on || E3.fail || !V2.e3visible() || !V2.e3webgl()) return;
  if (!E3.m) {
    try { await V2.loadML(); } catch (e) { E3.fail = true; return; }
    if (!V2.e3visible()) return;
    const host = document.getElementById('ter-panel-map'), mapEl = document.getElementById('map');
    const el = document.createElement('div'); el.id = 'map3d'; el.style.cssText = 'position:absolute;inset:0;z-index:5;display:none'; mapEl.after(el); E3.el = el;
    const bd = document.createElement('div'); bd.style.cssText = 'position:absolute;left:8px;bottom:24px;z-index:6;background:rgba(15,46,36,.92);color:#f3ead8;font:800 11px "Plus Jakarta Sans",sans-serif;padding:5px 9px;border-radius:10px;pointer-events:none;max-width:70%'; el.appendChild(bd); E3.badge = bd;
    const c = map.getCenter();
    try {
      E3.m = new maplibregl.Map({ container: el, style: V2.e3style(), center: [c.lng, c.lat], zoom: Math.max(1, map.getZoom() - 1), pitch: 60, bearing: 0, maxPitch: 80, attributionControl: { compact: true }, pixelRatio: Math.min(window.devicePixelRatio || 1, 2), fadeDuration: 0, maxTileCacheSize: 150, refreshExpiredTiles: false });
    } catch (e) { E3.fail = true; el.remove(); E3.m = null; return; }
    E3.m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    // les outils de tracé (poste, traqueur, zone) fonctionnent aussi en 3D : on transmet le toucher à la carte plate, qui garde toute la logique
    E3.m.on('click', ev => { try { if (!(activeMapToolMode || window._editingZoneContourId)) return; map.fire('click', { latlng: L.latLng(+ev.lngLat.lat.toFixed(6), +ev.lngLat.lng.toFixed(6)), originalEvent: ev.originalEvent }); setTimeout(() => V2.e3draw(true), 80); } catch (e) {} });
    E3.m.on('moveend', () => { try { V2.e3dom(); } catch (e) {} });
    E3.m.on('moveend', ev => { if (E3.busy || !E3.on || !ev.originalEvent) return; E3.busy = true; try { const ce = E3.m.getCenter(); map.setView([ce.lat, ce.lng], Math.round((E3.m.getZoom() + 1) * 10) / 10, { animate: false }); } catch (e) {} setTimeout(() => { E3.busy = false; }, 50); });
    map.on('moveend', () => { if (!E3.on || E3.busy || !E3.m || (V2.vzMeme && V2.vzMeme())) return; E3.busy = true; try { const ce = map.getCenter(); E3.m.jumpTo({ center: [ce.lng, ce.lat], zoom: Math.max(1, map.getZoom() - 1) }); } catch (e) {} setTimeout(() => { E3.busy = false; }, 50); });
    await new Promise(r => E3.m.once('load', r));
    if (E3.on) { V2.e3layer(); V2.e3draw(true); V2.e3btn(); return; } /* déjà affichée par la minuterie pendant le chargement : on ne remet pas la vue à zéro */
  }
  E3.on = true; E3.sig = '';
  document.getElementById('map').style.visibility = 'hidden'; E3.el.style.display = ''; try { map.removeLayer(curBase); } catch (e) {}
  E3.m.resize(); const ce = map.getCenter(); E3.busy = true; E3.m.jumpTo({ center: [ce.lng, ce.lat], zoom: Math.max(1, map.getZoom() - 1) }); setTimeout(() => { E3.busy = false; }, 80);
  V2.e3layer(); V2.e3draw(true); V2.e3btn();
};
// v345 : en 3D, mon chasseur GPS a son propre repère (il ne se perd plus)
V2.e3gps = () => { try {
  const E3 = V2.e3; if (!E3 || !E3.on || !E3.m || typeof maplibregl === 'undefined') return;
  const ll = (typeof userGpsLatLng !== 'undefined' && userGpsLatLng) ? userGpsLatLng : null;
  if (!ll) { if (E3.gpsMk) { E3.gpsMk.remove(); E3.gpsMk = null; } return; }
  if (!E3.gpsMk) { const el = document.createElement('div'); el.className = 'e3-gps'; el.addEventListener('click', ev => { ev.stopPropagation(); try { V2.gpsMenu(); } catch (x) {} }); el.innerHTML = `<img src="images/carte/moi.webp${typeof IMG_V !== 'undefined' ? IMG_V : ''}" alt="" draggable="false"><div class="e3-gps-halo"></div>`; E3.gpsMk = new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '1' }).setLngLat([ll[1], ll[0]]).addTo(E3.m); }
  else E3.gpsMk.setLngLat([ll[1], ll[0]]);
} catch (e) {} };
V2.e3off = () => {
  const E3 = V2.e3; if (!E3.on) return; E3.on = false; if (E3.gpsMk) { try { E3.gpsMk.remove(); } catch (e) {} E3.gpsMk = null; }
  document.getElementById('map').style.visibility = ''; if (E3.el) E3.el.style.display = 'none'; try { curBase.addTo(map); } catch (e) {}
  try { map.invalidateSize(); } catch (e) {} V2.e3btn();
};
V2.e3layer = () => { const E3 = V2.e3; if (!E3.m) return; const sel = document.getElementById('map-layer-sel'); const plan = sel && sel.value === 'ign'; try { E3.m.setLayoutProperty('ortho', 'visibility', plan ? 'none' : 'visible'); E3.m.setLayoutProperty('plan', 'visibility', plan ? 'visible' : 'none'); } catch (e) {} };
V2.e3btn = () => { const b = document.getElementById('btn-3d'), t = V2.e3.on ? '🗺 2D' : '🏔 3D'; if (b && b.dataset.lb !== t) { b.textContent = t; b.dataset.lb = t; } };
(() => { const o = syncMapLayers; syncMapLayers = function () { const r = o.apply(this, arguments); try { setTimeout(() => V2.e3draw(false), 40); } catch (e) {} return r; }; })();
V2.e3toggle = () => { try { localStorage.setItem('acca_map3d_v1', V2.e3.on ? '0' : '1'); } catch (e) {} if (V2.e3.on) V2.e3off(); else { V2.e3.fail = false; V2.e3on().then(() => { if (!V2.e3.on) V2.toast('3D indisponible (réseau ou téléphone)'); }); } };
setTimeout(() => { try { if (V2.e3pref() && V2.e3webgl() && navigator.onLine !== false) V2.loadML().catch(() => {}); } catch (e) {} }, 6000);
setInterval(() => {
  try {
    const E3 = V2.e3, want = V2.e3pref() && V2.e3visible();
    if (want && !E3.on) V2.e3on(); else if (!want && E3.on && !V2.e3pref()) { V2.e3off(); }
    else if (E3.on) { V2.e3draw(false); if (E3.m) E3.m.resize(); }
    V2.e3btn();
  } catch (e) {}
}, 2000);
// ===== v251 : aperçu de zone du chasseur en 3D =====
V2.pv = { lmap: null, m: null, el: null, btn: null, on: false, sig: '', markers: [], busy: false, fail: false };
V2.pvdraw = force => {
  const P = V2.pv; if (!P.on || !P.m || !P.m.isStyleLoaded() || !P.lmap) return;
  const fills = [], lines = [], mk = [];
  const ring = a => { const r = a.map(p => [p.lng, p.lat]); if (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1])) r.push(r[0]); return r; };
  P.lmap.eachLayer(l => {
    try {
      if (l instanceof L.Circle) { const o = l.options || {}; const rg = V2.e3circle(l.getLatLng(), l.getRadius()); fills.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', fo: o.fillOpacity == null ? 0.2 : o.fillOpacity }, geometry: { type: 'Polygon', coordinates: rg } }); lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: rg[0] } }); }
      else if (l instanceof L.CircleMarker) { return; }
      else if (l instanceof L.Polygon) { const o = l.options || {}; let ll = l.getLatLngs(); if (ll.length && !Array.isArray(ll[0])) ll = [ll]; const r0 = Array.isArray(ll[0][0]) ? ll[0][0] ? ll.reduce((a, b) => a.concat(b), [])[0] : null : ll[0]; if (!r0 || r0.length < 3) return; const rg = ring(r0); fills.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', fo: o.fill === false ? 0 : (o.fillOpacity == null ? 0.2 : o.fillOpacity) }, geometry: { type: 'Polygon', coordinates: [rg] } }); lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: rg } }); }
      else if (l instanceof L.Polyline) { const o = l.options || {}; let ll = l.getLatLngs(); if (ll.length && Array.isArray(ll[0])) ll = ll[0]; if (ll.length < 2) return; lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: ll.map(p => [p.lng, p.lat]) } }); }
      else if (l instanceof L.Marker) { const ic = l._icon; if (!ic) return; const io = l.options.icon.options, ll = l.getLatLng(); mk.push({ ll, html: ic.innerHTML, w: (io.iconSize || [0, 0])[0], h: (io.iconSize || [0, 0])[1], an: io.iconAnchor || null }); }
    } catch (e) {}
  });
  const sig = JSON.stringify([fills, lines]) + mk.map(x => x.ll.lat + ',' + x.ll.lng + x.html).join('|');
  if (!force && sig === P.sig) return; P.sig = sig;
  P.m.getSource('o-fill').setData({ type: 'FeatureCollection', features: fills });
  P.m.getSource('o-line').setData({ type: 'FeatureCollection', features: lines });
  P.markers.forEach(x => x.remove()); P.markers = [];
  mk.forEach(x => {
    const el = document.createElement('div'); el.style.cssText = 'width:' + x.w + 'px;height:' + x.h + 'px'; const inn = document.createElement('div'); inn.style.cssText = 'transform-origin:0 0'; inn.innerHTML = x.html; el.appendChild(inn);
    P.markers.push(new maplibregl.Marker({ element: el, offset: x.an ? [x.w / 2 - x.an[0], x.h / 2 - x.an[1]] : [0, 0], opacityWhenCovered: '1' }).setLngLat([x.ll.lng, x.ll.lat]).addTo(P.m));
  });
  V2.pvscale();
};
V2.pvfit = () => { const P = V2.pv; try { const b = window._pvBounds; if (!P.on || !P.m || !b || !b.length) return; const la = b.map(x => x[0]), ln = b.map(x => x[1]); P.busy = true; P.m.fitBounds([[Math.min(...ln), Math.min(...la)], [Math.max(...ln), Math.max(...la)]], { padding: { top: 58, left: 26, right: 26, bottom: 18 }, maxZoom: 16, pitch: 55, duration: 0 }); setTimeout(() => { P.busy = false; V2.pvdom && 0; }, 120); } catch (e) {} };
V2.pvscale = () => { const P = V2.pv; if (!P.m) return; const z = P.m.getZoom(), sc = z < 13.5 ? 0.55 : z < 14.5 ? 0.68 : z < 15.5 ? 0.85 : 1; P.markers.forEach(mk => { const i = mk.getElement().firstChild; if (i && i.style) i.style.transform = sc === 1 ? '' : 'scale(' + sc + ')'; }); };
V2.pvbtn = () => { const P = V2.pv, t = P.on ? '🗺 2D' : '🏔 3D'; if (P.btn && P.btn.dataset.lb !== t) { P.btn.textContent = t; P.btn.dataset.lb = t; } }; /* v483 : on ne réécrit le bouton que s'il change (sinon l'appli retravaillait toutes les 2 s) */
V2.pvoff = () => { const P = V2.pv; P.on = false; if (P.el) P.el.style.display = 'none'; V2.pvbtn(); };
V2.pvdestroy = () => { const P = V2.pv; try { P.markers.forEach(x => x.remove()); P.m && P.m.remove(); } catch (e) {} try { P.el && P.el.remove(); P.btn && P.btn.remove(); } catch (e) {} Object.assign(P, { lmap: null, m: null, el: null, btn: null, on: false, sig: '', markers: [] }); };
V2.pvon = async () => {
  const P = V2.pv, host = document.getElementById('hunter-zone-preview'), lm = (typeof hunterPreviewMap !== 'undefined') ? hunterPreviewMap : null;
  if (!host || !lm || P.fail || !V2.e3webgl() || host.clientWidth < 50) return;
  if (P.lmap && P.lmap !== lm) V2.pvdestroy();
  if (!P.m) {
    try { await V2.loadML(); } catch (e) { P.fail = true; return; }
    if (!document.body.contains(host)) return;
    P.lmap = lm;
    const el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;z-index:1000;display:none'; host.appendChild(el); P.el = el;
    const c = lm.getCenter();
    try { P.m = new maplibregl.Map({ container: el, style: V2.e3style(), center: [c.lng, c.lat], zoom: Math.max(1, lm.getZoom() - 1), pitch: 55, bearing: 0, maxPitch: 80, attributionControl: { compact: false }, pixelRatio: Math.min(window.devicePixelRatio || 1, 2), fadeDuration: 0, maxTileCacheSize: 80, refreshExpiredTiles: false }); }
    catch (e) { P.fail = true; el.remove(); P.m = null; return; }
    P.m.on('zoomend', () => V2.pvscale());
    lm.on('moveend', () => { if (!P.on || P.busy || !P.m) return; P.busy = true; try { const ce = lm.getCenter(); P.m.jumpTo({ center: [ce.lng, ce.lat], zoom: Math.max(1, lm.getZoom() - 1) }); } catch (e) {} setTimeout(() => { P.busy = false; }, 50); });
    P.m.on('moveend', ev => { if (P.busy || !P.on || !ev.originalEvent) return; P.busy = true; try { const ce = P.m.getCenter(); lm.setView([ce.lat, ce.lng], Math.round((P.m.getZoom() + 1) * 10) / 10, { animate: false }); } catch (e) {} setTimeout(() => { P.busy = false; }, 50); });
    await new Promise(r => P.m.once('load', r));
  }
  P.on = true; P.sig = ''; P.el.style.display = '';
  P.m.resize(); const ce = lm.getCenter(); P.busy = true; P.m.jumpTo({ center: [ce.lng, ce.lat], zoom: Math.max(1, lm.getZoom() - 1) }); setTimeout(() => { P.busy = false; }, 80);
  V2.pvdraw(true); V2.pvbtn(); V2.pvfit(); setTimeout(V2.pvscale, 200);
};
V2.pvtoggle = () => { const P = V2.pv; try { localStorage.setItem('acca_map3d_v1', P.on ? '0' : '1'); } catch (e) {} if (P.on) V2.pvoff(); else { P.fail = false; V2.pvon(); } };
setInterval(() => {
  try {
    const P = V2.pv, host = document.getElementById('hunter-zone-preview'), lm = (typeof hunterPreviewMap !== 'undefined') ? hunterPreviewMap : null;
    if (!host || !lm) return;
    if (P.lmap && P.lmap !== lm) V2.pvdestroy();
    // bouton 2D/3D dans le cadre (suit le cadre quand l'écran est redessiné)
    if (!host.querySelector('#pv3d-btn')) {
      const b = document.createElement('button'); b.id = 'pv3d-btn'; b.type = 'button'; b.style.cssText = 'position:absolute;top:8px;right:8px;z-index:1100;background:rgba(15,46,36,.92);color:#fff;border-radius:12px;padding:6px 11px;font:800 12px "Plus Jakarta Sans",sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.35)';
      b.onclick = ev => { ev.stopPropagation(); V2.pvtoggle(); }; host.appendChild(b); V2.pv.btn = b;
    } else V2.pv.btn = host.querySelector('#pv3d-btn');
    if (P.el && !host.contains(P.el)) { P.el = null; try { P.m && P.m.remove(); } catch (e) {} P.m = null; P.on = false; }
    const vis = host.clientWidth > 50 && host.clientHeight > 50;
    if (V2.e3pref() && !P.on && vis) V2.pvon();
    else if (!V2.e3pref() && P.on) V2.pvoff();
    else if (P.on && vis) { P.m.resize(); V2.pvdraw(false); }
    V2.pvbtn();
  } catch (e) {}
}, 1200);
