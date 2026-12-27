// ===================== v212 : fiabilité + sécurité + appel + bilan =====================
var V2 = {};
V2.esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
V2.hhmm = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
V2.DEF = 'Tir fichant 30° - gilet fluo - arme déchargée hors poste';
V2.sess = () => { // séance du jour (créée si besoin, sans toucher à l'autre demi-journée)
  if (!s.battues || typeof s.battues !== 'object') s.battues = {};
  if (!s.battues[D]) s.battues[D] = { activeSession: SESS, sessions: {} };
  const r = s.battues[D];
  if (!r.sessions || typeof r.sessions !== 'object') r.sessions = {};
  if (!r.sessions[SESS]) r.sessions[SESS] = { zoneId: '', secteur: '', consignes: s.defaultConsigneText || V2.DEF, as: {}, trackers: [], incidents: [], consignesAck: {}, consignesSent: {} };
  const o = r.sessions[SESS];
  if (!o.consignesAck || typeof o.consignesAck !== 'object') o.consignesAck = {};
  return o;
};
V2.flush = () => { s.updatedAt = Date.now(); persistLocalStateNow(); return syncNow(); };

// ---------- 1. FIABILITÉ ----------
// stockage du téléphone
V2.storage = () => { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } } catch (e) {} return n; };
V2.storageBanner = () => {
  let b = document.getElementById('v2-store'); const pct = V2.storage() / 5e6 * 100;
  if (pct < 80) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'v2-store'; b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:78px;z-index:2900;background:#fff7ed;border:2px solid #b85d19;border-radius:14px;padding:10px 12px;font:700 12px "Plus Jakarta Sans",sans-serif;color:#7c3a0b;box-shadow:0 6px 20px rgba(0,0,0,.25)'; document.body.appendChild(b); }
  b.innerHTML = '⚠️ Mémoire du téléphone pleine à ' + Math.round(pct) + ' %. Risque de ne plus pouvoir enregistrer.';
};
setInterval(V2.storageBanner, 30000); setTimeout(V2.storageBanner, 4000);
V2.shrink = (src, max, q) => new Promise(res => {
  const im = new Image();
  im.onload = () => { const r = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const o = c.toDataURL('image/jpeg', q); res(o.length < src.length ? o : src); };
  im.onerror = () => res(src); im.src = src;
});
// double tap sur « enregistrer un prélèvement »
(() => {
  const orig = submitKillForm;
  submitKillForm = function (e, prefix) {
    try {
      const sig = [D, SESS, document.getElementById(prefix + 'sp')?.value, document.getElementById(prefix + 'h')?.value, document.getElementById(prefix + 'p')?.value, document.getElementById(prefix + 'w')?.value].join('|');
      const now = Date.now();
      if (V2.lastSig === sig && now - V2.lastKillTs < 30000) {
        if (e && e.preventDefault) e.preventDefault();
        if (!confirm('Le même prélèvement vient d’être enregistré il y a ' + Math.round((now - V2.lastKillTs) / 1000) + ' s. L’ajouter une 2e fois ?')) return;
      }
      V2.lastSig = sig; V2.lastKillTs = now;
    } catch (x) {}
    return orig.apply(this, arguments);
  };
})();
// import « fusionner » : n'efface jamais rien
function importFusion(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const p = JSON.parse(String(ev.target.result || '')); if (backupFromOtherCommune(p)) { inp.value = ''; return; } const c = { k: 0, h: 0, z: 0, po: 0, b: 0 };
      const addById = (key, cnt) => { if (!Array.isArray(p[key])) return; if (!Array.isArray(s[key])) s[key] = []; const have = new Set(s[key].map(x => String(x && x.id))); p[key].forEach(x => { if (x && x.id != null && !have.has(String(x.id))) { s[key].push(x); c[cnt]++; } }); };
      const delK = s.deletedKillIds || {};
      if (Array.isArray(p.kills)) { if (!Array.isArray(s.kills)) s.kills = []; const have = new Set(s.kills.map(x => String(x && x.id))); p.kills.forEach(x => { if (x && x.id && !have.has(String(x.id)) && !delK[x.id]) { s.kills.push(x); c.k++; } }); }
      addById('hunters', 'h'); addById('zones', 'z'); addById('postes', 'po');
      if (p.battues && typeof p.battues === 'object') {
        if (!s.battues) s.battues = {};
        Object.keys(p.battues).forEach(d => {
          const src = p.battues[d]; if (!src || !src.sessions) return;
          if (!s.battues[d]) s.battues[d] = { activeSession: src.activeSession || '1', sessions: {} };
          const dst = s.battues[d]; if (!dst.sessions) dst.sessions = {};
          Object.keys(src.sessions).forEach(sn => {
            const a = src.sessions[sn]; if (!a) return;
            if (!dst.sessions[sn]) { dst.sessions[sn] = JSON.parse(JSON.stringify(a)); c.b++; if (s.deletedBattueSessions) delete s.deletedBattueSessions[d + '_' + sn]; return; }
            const b = dst.sessions[sn];
            ['as', 'consignesAck', 'inPlace'].forEach(k => { if (a[k] && typeof a[k] === 'object') { b[k] = b[k] || {}; Object.keys(a[k]).forEach(x => { if (!(x in b[k])) b[k][x] = a[k][x]; }); } });
            ['trackers', 'incidents'].forEach(k => { if (Array.isArray(a[k])) { b[k] = b[k] || []; const key = t => JSON.stringify([t && (t.id || t.hunterId), t && t.hunterId, t && (t.type || t.lat)]); const have = new Set(b[k].map(key)); a[k].forEach(t => { if (!have.has(key(t))) b[k].push(t); }); } });
            ['zoneId', 'secteur', 'chef', 'hdeb', 'hfin'].forEach(k => { if (!b[k] && a[k]) b[k] = a[k]; });
          });
        });
      }
      const boars = (s.kills || []).filter(k => k && /sanglier/i.test(k.sp || '')).length;
      s.boarSeasonTotal = Math.max(Number(s.boarSeasonTotal) || 0, Number(p.boarSeasonTotal) || 0, boars);
      V2.flush(); renderLoginSelect(); syncMapLayers(); renderAll();
      alert('Fusion terminée — rien n’a été supprimé.\n+' + c.k + ' prélèvement(s), +' + c.h + ' chasseur(s), +' + c.z + ' zone(s), +' + c.po + ' poste(s), +' + c.b + ' battue(s) ajoutée(s).');
    } catch (err) { alert('Impossible de lire ce fichier .json.'); }
    inp.value = '';
  };
  r.readAsText(f);
}


// ---------- Mémoire & photos ----------
V2.IMG = /^data:image/;
// supprime les images d'un objet (récursif) ; scope 'kills' = seulement les photos de tirs, 'permis' = le reste (permis, profils…)
V2.deepStrip = function (o, onlyKeys, garderDocs) {
  let n = 0;
  const walk = (x, key) => {
    if (Array.isArray(x)) { x.forEach((v, i) => { if (typeof v === 'string' && V2.IMG.test(v)) { x[i] = null; n++; } else walk(v, key); }); return; }
    if (!x || typeof x !== 'object') return;
    Object.keys(x).forEach(k => {
      if (/logo|icon|emblem|embleme|^(assuranceDoc|validationDoc)$/i.test(k)) return;
      if (garderDocs && /^(permisPhoto|permitPhoto|photoPermis|permitPhotoData)$/.test(k)) return; // v381 : photos de documents, gardées sur le téléphone
      if (garderDocs && k === 'photo' && key === 'permis') return;
      const v = x[k];
      if (typeof v === 'string' && V2.IMG.test(v)) { delete x[k]; n++; } else walk(v, k);
    });
  };
  walk(o, ''); return n;
};
V2.memHtml = () => {
  const pct = Math.min(100, Math.round(V2.storage() / 5e4)), col = pct >= 80 ? '#dc2626' : pct >= 60 ? '#f59e0b' : '#16a34a';
  return `<div class="text-xs font-bold text-[#13251e]">Mémoire de ce téléphone : ${pct} % utilisée</div>
    <div style="height:10px;background:#e5e7eb;border-radius:99px;overflow:hidden"><div style="height:100%;width:${pct}%;background:${col}"></div></div>`;
};
// supprime TOUT : état local, copies locales (sauvegardes, file d'attente), et tous les noeuds Firebase
V2.stripAll = function (opts) {
  opts = opts || {};
  let n = 0;
  if (!opts.permisOnly) n += V2.deepStrip(s.kills);
  if (!opts.killsOnly) n += V2.deepStrip(s.hunters, null, opts.garderDocs);
  if (!opts.killsOnly && !opts.permisOnly) Object.keys(s).forEach(k => { if (k !== 'kills' && k !== 'hunters' && !/logo|icon|emblem|assuranceDoc|validationDoc/i.test(k)) n += V2.deepStrip(s[k]); });
  return n;
};

V2.purgeLocalCopies = function (garderDocs) {
  let n = 0;
  try {
    const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    keys.forEach(k => {
      if (!/^acca/i.test(k)) return;
      if (k === RECOVERY_SNAPSHOTS_KEY) { localStorage.removeItem(k); return; }
      const raw = localStorage.getItem(k) || ''; if (raw.indexOf('data:image') < 0) return;
      try { const o = JSON.parse(raw); n += V2.deepStrip(o, null, garderDocs); localStorage.setItem(k, JSON.stringify(o)); } catch (e) {}
    });
  } catch (e) {}
  return n;
};
V2.purgeFirebase = function () {
  return new Promise(res => {
    try {
      Promise.resolve(fbRef.transaction(cur => { if (!cur) return cur; const c = JSON.parse(JSON.stringify(cur)); const n = V2.deepStrip(c); return n ? c : cur; }, undefined, false)).then(() => res(true), () => res(false));
    } catch (e) { res(false); }
  });
};
// mode « sans photo » : toute photo ajoutée est retirée avant l'envoi
(() => { const o = syncNow; syncNow = function () { try { if (s.noPhotos) V2.stripAll({ garderDocs: true }); } catch (e) {} return o.apply(this, arguments); }; })();

// v240 : suppression unique et définitive de toutes les photos existantes (les pièces jointes assurance / timbre sont conservées)
V2.autoPurgeOnce = function () {
  try {
    if (localStorage.getItem('acca_ph_purged_v240')) return;
    if (typeof syReady !== 'undefined' && !syReady) return setTimeout(V2.autoPurgeOnce, 4000);
    let n = V2.stripAll({ garderDocs: true });
    if (s.seasonArchives) n += V2.deepStrip(s.seasonArchives);
    n += V2.purgeLocalCopies(true);
    localStorage.setItem('acca_ph_purged_v240', String(Date.now()));
    if (n) { s.updatedAt = Date.now(); persistLocalStateNow(); try { syncNow(); } catch (e) {} }
  } catch (e) {}
};
setTimeout(V2.autoPurgeOnce, 12000);


// ===== v247 : carte hors réseau (IGN) + position en direct (visible du chef seulement) =====
V2.TILE_CACHE = 'acca-tiles-v1';
V2.tileXY = (lat, lng, z) => { const n = Math.pow(2, z), r = lat * Math.PI / 180; return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)]; };
V2.areaBox = () => {
  const pts = [];
  try { (s.mossetPts || []).forEach(p => pts.push(p)); (s.zones || []).forEach(z => z && (z.pts || []).forEach(p => pts.push(p))); } catch (e) {}
  let ok = pts.filter(p => Array.isArray(p) && isFinite(+p[0]) && isFinite(+p[1]));
  if (ok.length < 3) ok = MOS;
  const la = ok.map(p => +p[0]), ln = ok.map(p => +p[1]), pad = 0.01;
  return { s: Math.min(...la) - pad, n: Math.max(...la) + pad, w: Math.min(...ln) - pad, e: Math.max(...ln) + pad };
};
V2.tileUrls = (zmin, zmax) => {
  const b = V2.areaBox(), out = [];
  for (let z = zmin; z <= zmax; z++) {
    const a = V2.tileXY(b.n, b.w, z), c = V2.tileXY(b.s, b.e, z);
    for (let x = a[0]; x <= c[0]; x++) for (let y = a[1]; y <= c[1]; y++) {
      [IGN_PLAN_URL, IGN_ORTHO_URL].forEach(t => out.push(t.replace('{z}', z).replace('{x}', x).replace('{y}', y)));
    }
  }
  for (let z = 8; z <= 14; z++) { const a = V2.tileXY(b.n, b.w, z), c = V2.tileXY(b.s, b.e, z); for (let x = a[0]; x <= c[0]; x++) for (let y = a[1]; y <= c[1]; y++) out.push('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + z + '/' + x + '/' + y + '.png'); }
  return out;
};
V2._off = null;
V2.offDownload = async () => {
  if (!('caches' in window)) return alert('Ce navigateur ne permet pas de garder la carte hors réseau.');
  if (V2._off && V2._off.run) return;
  let zmax = 16, urls = V2.tileUrls(12, zmax);
  while (urls.length > 4500 && zmax > 13) { zmax--; urls = V2.tileUrls(12, zmax); }
  if (!confirm('Télécharger la carte IGN (plan + photo) de la commune pour l’utiliser sans réseau ?\n\n' + urls.length + ' images, environ ' + Math.round(urls.length * 28 / 1024) + ' Mo. À faire en wifi.')) return;
  const cache = await caches.open(V2.TILE_CACHE);
  V2._off = { run: true, done: 0, err: 0, total: urls.length };
  V2.offPaint();
  let i = 0;
  const worker = async () => {
    while (i < urls.length && V2._off.run) {
      const u = urls[i++];
      try {
        if (!(await cache.match(u, { ignoreVary: true }))) {
          const r = await fetch(u, { mode: 'cors' });
          if (r.ok) await cache.put(u, r); else V2._off.err++;
        }
      } catch (e) { V2._off.err++; }
      V2._off.done++;
      if (V2._off.done % 25 === 0) V2.offPaint();
    }
  };
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  const st = V2._off; V2._off = null;
  if (st.err < st.total * 0.1) { try { localStorage.setItem('acca_offline_map_v1', JSON.stringify({ at: Date.now(), n: st.total - st.err, z: zmax })); } catch (e) {} V2.toast('✅ Carte hors réseau prête'); }
  else alert('Téléchargement incomplet (' + st.err + ' images en échec). Réessaie avec une meilleure connexion.');
  V2.offPaint();
};
V2.offClear = async () => { if (!confirm('Supprimer la carte hors réseau de ce téléphone ?')) return; try { await caches.delete(V2.TILE_CACHE); localStorage.removeItem('acca_offline_map_v1'); } catch (e) {} V2.offPaint(); };
V2.offHtml = () => {
  const o = V2._off, i = V2.offInfo();
  if (o && o.run) return `<div class="text-xs font-bold text-[#153b2e]">Téléchargement : ${Math.round(o.done * 100 / o.total)} % (${o.done}/${o.total})</div><div class="h-2 rounded bg-slate-200 overflow-hidden"><div style="width:${Math.round(o.done * 100 / o.total)}%" class="h-2 bg-[#2f7d57]"></div></div><button type="button" onclick="V2.offStop()" class="btn btn-soft w-full text-xs py-2">Arrêter</button>`;
  if (i) return `<div class="text-xs font-bold text-emerald-700">✅ Carte enregistrée le ${new Date(i.at).toLocaleDateString('fr-FR')} (${i.n} images)</div><div class="grid grid-cols-2 gap-2"><button type="button" onclick="V2.offDownload()" class="btn btn-soft text-xs py-2">Mettre à jour</button><button type="button" onclick="V2.offClear()" class="btn btn-soft text-xs py-2">Supprimer</button></div>`;
  return `<button type="button" onclick="V2.offDownload()" class="btn btn-accent w-full text-xs py-2.5">Télécharger la carte</button>`;
};
V2.offPaint = () => { const b = document.getElementById('v2-off-state'); if (b) b.innerHTML = V2.offHtml(); };
// bascule automatique du fond selon le réseau
window.addEventListener('offline', () => { try { const sel = document.getElementById('map-layer-sel'); if (sel && typeof setBaseLayer === 'function' && !/^ign/.test(sel.value)) { sel.value = 'ign'; setBaseLayer('ign'); V2.toast('Hors réseau : fond IGN'); } } catch (e) {} });
window.addEventListener('online', () => { try { const sel = document.getElementById('map-layer-sel'); if (sel && sel.value === 'ign' && typeof setBaseLayer === 'function') { const k = ['hyb', 'sat', 'topo'].includes(s.defaultMapLayer) ? s.defaultMapLayer : 'hyb'; sel.value = k; setBaseLayer(k); } } catch (e) {} });
try { if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}

// ----- position en direct : le chasseur choisit, seul le chef la voit -----
V2.liveKey = 'acca_live_share_v1';
V2.liveOn = () => { try { return localStorage.getItem(V2.liveKey) === '1'; } catch (e) { return false; } };
V2.liveRef = () => { const me = getCurrentHunter && getCurrentHunter(); if (!me) return null; return firebase.database().ref('acca_live_v1/' + ROOT_NAME + '/' + String(me.id).replace(/[.#$\[\]\/]/g, '_')); };
V2.liveSet = on => {
  try { localStorage.setItem(V2.liveKey, on ? '1' : '0'); } catch (e) {}
  if (on) { V2.liveStart(); } else { V2.liveStop(true); }
  const b = document.getElementById('v2-live-state'); if (b) b.innerHTML = V2.liveHtml();
};
V2.liveHtml = () => `<label class="flex items-center gap-2 text-xs font-extrabold"><input type="checkbox" ${V2.liveOn() ? 'checked' : ''} onchange="V2.liveSet(this.checked)"> Partager ma position avec le chef</label>${V2._liveErr ? `<div class="text-[11px] text-red-600">${V2.esc(V2._liveErr)}</div>` : ''}`;
V2.liveCard = () => `<div class="sheet space-y-2"><div class="text-sm font-extrabold text-[#13251e]">📍 Ma position pour le chef</div>
  <div class="text-xs text-slate-600 leading-snug">Désactivé par défaut. Si tu l’actives, le chef voit où tu es pendant que tu es marqué présent et que l’app est ouverte. Ta position est effacée quand tu fermes l’app ou que tu désactives.</div>
  <div id="v2-live-state">${V2.liveHtml()}</div></div>`;
V2._lw = null; V2._ll = null;
V2.liveStop = remove => {
  try { if (V2._lw != null) navigator.geolocation.clearWatch(V2._lw); } catch (e) {}
  V2._lw = null;
  if (remove) { try { const r = V2.liveRef(); r && r.remove(); } catch (e) {} }
};
V2.liveStart = () => {
  if (V2._lw != null || !V2.liveOn() || !navigator.geolocation) return;
  try { if (!getCurrentHunter()) return; } catch (e) { return; }
  try { const r = V2.liveRef(); if (r && r.onDisconnect) r.onDisconnect().remove(); } catch (e) {}
  V2._lw = navigator.geolocation.watchPosition(p => {
    try {
      if (!V2.liveOn()) return;
      const me = getCurrentHunter(); /* v556 : relu à chaque position ; avant, « présent » noté après l'ouverture n'était jamais vu */
      if (!me || !isHunterPresentForDate(me, D, SESS)) return;
      const now = Date.now(), la = p.coords.latitude, ln = p.coords.longitude, l = V2._ll;
      const moved = l ? Math.hypot((la - l.la) * 111000, (ln - l.ln) * 82000) : 999;
      if (l && now - l.t < 20000) return;
      if (l && moved < 10 && now - l.t < 90000) return;
      V2._ll = { la, ln, t: now };
      const r = V2.liveRef(); if (!r) return;
      r.set({ n: hn(me), la: +la.toFixed(6), ln: +ln.toFixed(6), a: Math.round(p.coords.accuracy || 0), t: now }).then(() => { if (V2._liveErr) { V2._liveErr = ''; } }).catch(e => { V2._liveErr = 'Envoi impossible : ' + (e && e.message || e); });
    } catch (e) {}
  }, e => { V2._liveErr = 'Position non disponible (autorise la localisation).'; }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
};
// côté chef
V2._chiefLive = { on: false, ref: null, data: {}, markers: {}, timer: null };
V2.liveChiefBtn = () => { const n = Object.keys(V2._chiefLive.data).length; return `<button type="button" id="btn-live-chief" onclick="V2.liveChiefToggle()" class="btn !py-2 !px-3 !text-xs shadow-md whitespace-nowrap ${V2._chiefLive.on ? '' : 'btn-soft'}">👥 En direct${V2._chiefLive.on ? ' (' + n + ')' : ''}</button>`; };
V2.liveChiefToggle = () => {
  const L = V2._chiefLive;
  if (L.on) { L.on = false; try { L.ref && L.ref.off(); } catch (e) {} clearInterval(L.timer); Object.values(L.markers).forEach(m => { try { map.removeLayer(m); } catch (e) {} }); L.markers = {}; L.data = {}; }
  else {
    L.on = true;
    try {
      L.ref = firebase.database().ref('acca_live_v1/' + ROOT_NAME);
      L.ref.on('value', sn => { L.data = sn.val() || {}; V2.liveChiefDraw(true); }, err => { V2.toast('Lecture impossible : ' + (err && err.message || err)); });
    } catch (e) { V2.toast('Direct indisponible'); }
    L.timer = setInterval(() => V2.liveChiefDraw(false), 15000);
  }
  V2.liveChiefRefreshBtn();
};
V2.liveChiefRefreshBtn = () => { const sl = document.getElementById('map-top-left-slot'); const b = document.getElementById('btn-live-chief'); if (b) b.outerHTML = V2.liveChiefBtn(); };
V2.liveChiefDraw = fit => {
  const L = V2._chiefLive; if (!L.on || typeof map === 'undefined' || !map) return;
  const now = Date.now(), seen = {}, pts = [];
  Object.keys(L.data).forEach(k => {
    const d = L.data[k]; if (!d || !isFinite(+d.la) || !isFinite(+d.ln)) return;
    const age = now - (+d.t || 0); if (age > 15 * 60000) { return; }
    seen[k] = 1; pts.push([+d.la, +d.ln]);
    const col = age < 90000 ? '#16a34a' : age < 300000 ? '#f59e0b' : '#94a3b8';
    const ini = String(d.n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const html = `<div style="background:${col};color:#fff;border:2px solid #fff;border-radius:999px;width:30px;height:30px;display:flex;align-items:center;justify-content:center;font:800 11px sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.4)">${V2.esc(ini)}</div>`;
    const ic = L_icon(html);
    const txt = `<b>${V2.esc(d.n || '')}</b><br>il y a ${age < 60000 ? Math.round(age / 1000) + ' s' : Math.round(age / 60000) + ' min'}`;
    if (L.markers[k]) { L.markers[k].setLatLng([+d.la, +d.ln]); L.markers[k].setIcon(ic); L.markers[k].setPopupContent(txt); }
    else L.markers[k] = window.L.marker([+d.la, +d.ln], { icon: ic, zIndexOffset: 900 }).addTo(map).bindPopup(txt);
  });
  Object.keys(L.markers).forEach(k => { if (!seen[k]) { try { map.removeLayer(L.markers[k]); } catch (e) {} delete L.markers[k]; } });
  if (fit && pts.length && !L._fitted) { try { map.fitBounds(pts, { padding: [40, 40], maxZoom: 17 }); } catch (e) {} L._fitted = true; }
  const b = document.getElementById('btn-live-chief'); if (b) b.innerHTML = '👥 En direct (' + Object.keys(seen).length + ')';
};
function L_icon(html) { return window.L.divIcon({ html, className: '', iconSize: [30, 30], iconAnchor: [15, 15] }); }
setInterval(cdoBg(() => { try { if (V2.liveOn() && V2._lw == null) V2.liveStart(); } catch (e) {} }), 15000);
setTimeout(() => { try { V2.liveStart(); } catch (e) {} }, 4000);
