// ===== v330 : nouveau Carnet d'Or (accueil, journal, carte, bilan animé, ajout express) — même carnet pour chef et chasseur, données sur le téléphone =====
V2.cdoImg = sp => { const f = V2.apFam(sp || ''), m = { Sanglier: 'sanglier', Chevreuil: 'chevreuil', Cerf: 'cerf', 'Cerf sika': 'cerf', 'Cerf indéterminé': 'cerf', Daim: 'cerf', Biche: 'biche', Faon: 'biche', Daguet: 'daguet', Isard: 'isard', Chamois: 'isard', Mouflon: 'mouflon' }[f]; return m ? 'images/carte/prelev/' + m + '.webp' + (typeof IMG_V !== 'undefined' ? IMG_V : '') : ''; };
V2.cdoSaisonOk = d => V2.apSeason(d || '') === V2.apSeason(V2.apToday());
V2.cdoBt = () => V2.apBattue().filter(k => k && V2.cdoSaisonOk(k.date));
V2.cdoEquipe = () => { // lecture seule des données de l'équipe : rien n'est écrit
  const me = getCurrentHunter(); if (!me) return null; let pres = 0; const post = {};
  Object.keys(s.battues || {}).filter(V2.cdoSaisonOk).forEach(d => { ['1', '2'].forEach(se => { try { if (isHunterPresentForDate(me, d, se)) pres++; const sd = getSessionData(d, se), as = (sd && sd.as) || {}; Object.keys(as).forEach(pid => { if (String(as[pid]) === String(me.id)) post[pid] = (post[pid] || 0) + 1; }); } catch (e) {} }); });
  const pid = Object.keys(post).sort((a, b) => post[b] - post[a])[0], p = pid && (s.postes || []).find(x => String(x.id) === String(pid));
  const cnt = h => { const nom = stripAccents(hn(h)); return (s.kills || []).filter(k => k && V2.cdoSaisonOk(k.date) && (String(k.hunterId || '') === String(h.id) || (!k.hunterId && k.tireur && stripAccents(k.tireur) === nom))).length; };
  const mine = cnt(me), rang = mine ? 1 + (s.hunters || []).filter(h => h && String(h.id) !== String(me.id) && cnt(h) > mine).length : 0;
  return { kills: V2.cdoBt().filter(k => !k._root || k._root === ROOT_NAME).length, pres, poste: p ? posteCourt(p.numero || p.nom || '') : '—', rang };
};
V2.cdoItems = () => { const l = []; V2.apCur().forEach(x => l.push({ t: 'p', d: x.date, h: x.heure || '', x })); V2.cdoBt().forEach(k => l.push({ t: 'b', d: k.date, h: '', k })); return l.sort((a, b) => (b.d + b.h).localeCompare(a.d + a.h)); };
V2.cdoPts = () => { const pts = []; V2.apCur().forEach(x => { const p = x.pos || (x.trace && x.trace.p && x.trace.p[0] ? { lat: x.trace.p[0][0], lng: x.trace.p[0][1] } : null); if (p && isFinite(p.lat) && isFinite(p.lng)) pts.push({ lat: +p.lat, lng: +p.lng, sp: x.prises[0] ? x.prises[0].sp : '', x, d: x.date }); });
  V2.cdoBt().filter(k => !k._root || k._root === ROOT_NAME).forEach(k => { try { const sd = getSessionData(k.date, String(k.session || '1')), as = (sd && sd.as) || {}, pid = Object.keys(as).find(q => String(as[q]) === String(k.hunterId)), p = pid && (s.postes || []).find(x => String(x.id) === String(pid)); if (p && isFinite(p.lat)) pts.push({ lat: +p.lat, lng: +p.lng, sp: k.sp, k, d: k.date }); } catch (e) {} });
  return pts; };
V2.cdoChip = (t, on, attr) => `<button type="button" ${attr} class="cdo-chip${on ? ' on' : ''}">${t}</button>`;
V2.cdoTabs = v => `<div class="cdo-tabs">${[['accueil', 'Accueil'], ['journal', 'Journal'], ['carte', 'Carte'], ['bagues', 'Bagues']].map(([k, n]) => `<button type="button" data-cdo="v" data-v="${k}" class="${v === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
V2.cdoCarte = () => `${V2.cdoTabs('carte')}<div class="cdo-chips" id="cdo-mf">${V2.cdoChip('Tout', !V2.ap.mf, 'data-cdo="mf" data-v=""')}${[...new Set(V2.cdoPts().filter(p => p.sp).map(p => V2.apFam(p.sp)).filter(Boolean))].map(f => V2.cdoChip(V2.esc(f), V2.ap.mf === f, `data-cdo="mf" data-v="${V2.esc(f)}"`)).join('')}</div><div id="cdo-map" style="height:56dvh;border-radius:18px;overflow:hidden;border:2px solid #C9A24A;box-shadow:0 6px 16px rgba(0,0,0,.2)"></div><div id="cdo-sel" style="margin-top:9px"></div><div style="font-size:11.5px;font-weight:600;color:#6b7a72;margin-top:6px;text-align:center">🔥 Les zones orangées montrent où tu rencontres le plus. Les nouvelles sorties sont placées avec ton GPS.</div>`;
V2.cdoCarteInit = () => {
  const el = document.getElementById('cdo-map'); if (!el || typeof L === 'undefined') return; if (V2._gm) { try { V2._gm.remove(); } catch (e) {} V2._gm = null; }
  const pts = V2.cdoPts().filter(p => !V2.ap.mf || V2.apFam(p.sp) === V2.ap.mf), c0 = (typeof map !== 'undefined' && map.getCenter) ? map.getCenter() : { lat: 42.67, lng: 2.35 };
  const m = L.map(el, { zoomControl: false, attributionControl: false }).setView([c0.lat, c0.lng], 13); V2._gm = m; sourceCarte(m); L.tileLayer(IGN_ORTHO_URL, { maxZoom: 18, attribution: SRC_IGN }).addTo(m);
  pts.forEach(p => L.circle([p.lat, p.lng], { radius: 220, stroke: false, fillColor: '#ea580c', fillOpacity: .18, interactive: false }).addTo(m));
  pts.forEach(p => { const im = V2.cdoImg(p.sp); const mk = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<div class="cdo-pin">${im ? `<img src="${im}" alt="" draggable="false">` : '<span style="font-size:26px">👣</span>'}<b>${new Date(p.d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</b></div>` }) }).addTo(m);
    mk.on('click', () => { const s2 = document.getElementById('cdo-sel'), e = V2.esc; if (!s2) return; s2.innerHTML = `<div class="cdo-card cdo-win">${im ? `<img src="${im}" style="width:78px;flex:none">` : ''}<div style="flex:1;min-width:0"><div class="cdo-k" style="color:#A8762A">${fd(p.d)}${p.x && p.x.heure ? ' · ' + e(p.x.heure) : ''}</div><div style="font-size:15px;font-weight:800">${e(p.x ? V2.apTitre(p.x) : (p.sp || '') + ' · battue')}</div>${p.x ? `<div style="font-size:12px;color:#4B5B54;font-weight:600">${e(V2.apCond(p.x))}</div><div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="cdo-chip on" data-ap="voir" data-id="${e(p.x.id)}">Ouvrir</button><a class="cdo-chip" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}" target="_blank" rel="noopener">🧭 Y aller</a></div>` : ''}</div></div>`; }); });
  if (pts.length) m.fitBounds(L.latLngBounds(pts.map(p => [p.lat, p.lng])).pad(0.3), { maxZoom: 15 });
  else { const s2 = document.getElementById('cdo-sel'); if (s2) s2.innerHTML = '<div class="cdo-card" style="text-align:center;font-weight:700;color:#4B5B54">Aucune sortie placée pour l’instant. Tes prochaines sorties y apparaîtront avec ta position GPS.</div>'; }
  setTimeout(() => { try { m.invalidateSize(); } catch (e) {} }, 120);
};
V2.cdoGps = () => { try { navigator.geolocation.getCurrentPosition(p => { V2._xpPos = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: p.coords.accuracy, t: Date.now() }; const g = document.getElementById('cdo-gps'); if (g) g.textContent = '📍 GPS ±' + Math.round(p.coords.accuracy || 0) + ' m'; }, () => {}, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }); } catch (e) {} };
V2.cdoBagAuto = sp => { const f = V2.apFam(sp), x = V2.ap.draft; const b = V2.apBagCur().find(b => V2.apFam(b.sp) === f && V2.apFree(b, 0) > 0); return b ? b.id : ''; };
V2.apDrawOld = V2.apDraw;
V2.apDraw = () => {
  const d = document.getElementById('v2-ap'); if (!d) return; const A = V2.ap;
  if (A.view === 'liste') A.view = 'journal';
  if (['form', 'bagues', 'papiers'].includes(A.view)) return V2.apDrawOld();
  if (A.view === 'details' || A.view === 'bilan0') { A.view = 'bilan'; V2.apDrawOld(); A.view = 'details'; return; }
};
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-cdo]'); if (!b || !document.getElementById('v2-ap')) return; const A = V2.ap, a = b.getAttribute('data-cdo'), v = b.getAttribute('data-v') || '';
  if (a === 'v') { A.view = v; return V2.apRedraw(); }
  if (a === 'spf') { A.spf = v; A.view = 'journal'; return V2.apRedraw(); }
  if (a === 'mf') { A.mf = v; return V2.apRedraw(); }
});
V2.fondSet = v => { try { localStorage.setItem('acca_fond_anime_v1', v ? '1' : '0'); } catch (e) {} if (v) V2.fondVideo(); else document.querySelectorAll('video.cdo-vid,.cdo-vid-t').forEach(x => { try { x.pause && x.pause(); } catch (e) {} x.remove(); }); V2.toast(v ? '✓ Fond animé activé' : 'Fond animé coupé : image fixe'); };
// ===== v331 : fond animé (vidéo en boucle) derrière l'appli et l'écran de connexion — chargé après l'ouverture =====
V2.fondVideo = () => {
  try {
    let off = false; try { off = localStorage.getItem('acca_fond_anime_v1') === '0'; } catch (e) {}
    if (off || matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return;
    const src = 'paysages/fond-anime.mp4' + (typeof IMG_V !== 'undefined' ? IMG_V : '');
    const mk = host => { if (!host || host.querySelector(':scope > .cdo-vid')) return; const v = document.createElement('video'); v.className = 'cdo-vid'; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.src = src;
      v.addEventListener('playing', () => v.classList.add('on'), { once: true }); host.insertBefore(v, host.firstChild === null ? null : host.firstChild.nextSibling); const t = document.createElement('div'); t.className = 'cdo-vid-t'; host.insertBefore(t, v.nextSibling); v.play().catch(() => {}); return v; };
    mk(document.getElementById('cdo-fond')); mk(document.getElementById('login-screen'));
    setInterval(() => document.querySelectorAll('video.cdo-vid').forEach(v => { const pe = v.parentElement, vis = !!pe && pe.getClientRects().length > 0 && getComputedStyle(pe).display !== 'none' && !pe.classList.contains('hidden'); if (!vis && !v.paused) v.pause(); else if (vis && v.paused) v.play().catch(() => {}); }), 3000); // la vidéo cachée ne tourne pas
    document.addEventListener('visibilitychange', () => document.querySelectorAll('video.cdo-vid').forEach(v => { if (document.hidden) v.pause(); else v.play().catch(() => {}); }));
  } catch (e) {}
};
// v334 : fond animé retiré (image fixe uniquement)
// ===== v333 : icônes illustrées (accueil, barre du bas, Carnet d'Or) =====
V2.icoSrc = n => 'images/icones/' + n + '.webp' + (typeof IMG_V !== 'undefined' ? IMG_V : '');
V2.icoTile = t => { t = stripAccents(String(t || '')).toLowerCase(); return /classement/.test(t) ? 'tableau' : /essentiel/.test(t) ? 'essentiel' : /meteo/.test(t) ? 'meteo' : /plan de chasse/.test(t) ? 'plan' : /bague/.test(t) ? 'bagues' : /consigne/.test(t) ? 'consignes' : /historique/.test(t) ? 'historique' : /^\s*carte/.test(t) ? 'zones' : /tableau/.test(t) ? 'tableau' : /equipe/.test(t) ? 'equipe' : /battue/.test(t) ? 'battue' : ''; };
V2.icoNav = { 'carnet d’or': 'carnet', chat: 'chat', zones: 'jumelles', carnet: 'historique', carte: 'zones', gibier: 'sanglier', equipe: 'equipe', reglages: 'reglages', bilan: 'tableau', saison: 'tableau' };
V2.icoDecor = () => { try {
  document.querySelectorAll('.home-mega-tab').forEach(tb => { const ico = tb.querySelector('.mega-ico'); if (!ico) return; const tt = [...tb.children].find(x => x !== ico && !x.classList.contains('mega-sub')); const n = V2.icoTile(tt ? tt.textContent : tb.textContent); if (!n) { ico.dataset.ic = 'none'; return; } if (ico.dataset.ic === n) return; ico.dataset.ic = n; ico.classList.add('ico-img'); ico.innerHTML = `<img src="${V2.icoSrc(n)}" alt="" draggable="false">`; });
  document.querySelectorAll('#nav .nvb:not(.home)').forEach(b => { const l = b.querySelector('.nav-lbl'), k = l ? stripAccents(l.textContent).toLowerCase().trim() : '', n = V2.icoNav[k], sv = b.querySelector('svg'); if (!n) { b.dataset.ic = 'none'; return; } if (!sv || b.dataset.ic === n) return; b.dataset.ic = n; const im = document.createElement('img'); im.className = 'nav-ic'; im.src = V2.icoSrc(n); im.alt = ''; im.draggable = false; sv.replaceWith(im); });
  document.querySelectorAll('[data-ap-line]').forEach(e => { const c = e.closest('button,a,[onclick]'); if (!c || c.dataset.ic) return; const sv = c.querySelector('svg'); if (!sv) return; c.dataset.ic = 'carnet'; const im = document.createElement('img'); im.className = 'cdo-ic-img'; im.src = V2.icoSrc('carnet'); im.alt = ''; const tg = sv.parentNode && sv.parentNode.classList && sv.parentNode.classList.contains('emi') ? sv.parentNode : sv; tg.replaceWith(im); }); // v366 : l'icône 📖 devenue icône au trait est remplacée en entier (bien centrée)
} catch (e) {} };
(() => { let busy = false; new MutationObserver(() => { if (busy) return; busy = true; try { V2.icoDecor(); } finally { busy = false; } }).observe(document.body, { childList: true, subtree: true }); setTimeout(V2.icoDecor, 500); })(); // v341 : icônes posées avant l'affichage (plus de saut)
V2.mapFull = on => { const b = document.body; on = on === undefined ? !b.classList.contains('map-full') : Boolean(on); b.classList.toggle('map-full', on);
  const bt = document.getElementById('btn-map-full'); if (bt) bt.innerHTML = on ? '✕ Réduire' : '⛶ Agrandir';
  [60, 350].forEach(t => setTimeout(() => { try { if (typeof map !== 'undefined' && map) map.invalidateSize(); } catch (e) {} try { if (V2.e3 && V2.e3.m) V2.e3.m.resize(); } catch (e) {} }, t)); };
V2._mfVu = false;
setInterval(() => { const v = document.getElementById('v-territoire'), pm = document.getElementById('ter-panel-map'), vis = Boolean(v && !v.classList.contains('hidden') && pm && !pm.classList.contains('hidden'));
  if (vis && !V2._mfVu) V2.mapFull(true); // v353 : l'onglet Carte s'ouvre directement en grand
  if (!vis && document.body.classList.contains('map-full')) V2.mapFull(false);
  V2._mfVu = vis; }, 250);
// v354 : bandeau « Installer l'application » (Android : en un geste ; iPhone : les 2 gestes à faire)
V2.isApp = () => Boolean((navigator.standalone === true) || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
V2.isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
V2.installBar = () => {
  try { if (V2.isApp() || document.getElementById('inst-bar')) return; const vu = Number(localStorage.getItem('acca_install_vu_v1') || 0); if (vu && Date.now() - vu < 3 * 864e5) return;
    const ios = V2.isIos(); if (!ios && !window._installEvt) return;
    const d = document.createElement('div'); d.id = 'inst-bar';
    d.innerHTML = `<img src="assets/icone-192.png" alt=""><div class="ib-t"><b>Installer Carnet d’Or</b><span>Sur l’écran d’accueil, comme une vraie application</span></div><button type="button" class="ib-ok">Installer</button><button type="button" class="ib-x" aria-label="Plus tard">✕</button>`;
    document.body.appendChild(d);
    d.querySelector('.ib-x').onclick = () => { try { localStorage.setItem('acca_install_vu_v1', String(Date.now())); } catch (e) {} d.remove(); };
    d.querySelector('.ib-ok').onclick = async () => {
      if (window._installEvt) { const ev = window._installEvt; window._installEvt = null; ev.prompt(); try { await ev.userChoice; } catch (e) {} d.remove(); return; }
      V2.installIos(); };
  } catch (e) {} };
V2.installIos = () => { if (document.getElementById('inst-ios')) return; const o = document.createElement('div'); o.id = 'inst-ios';
  const share = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  const plus = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#13251e" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  o.innerHTML = `<div class="ii-box"><div class="ii-h">Installer sur l’iPhone</div>
    <div class="ii-s"><span class="ii-n">1</span><span>Touche le bouton <b>Partager</b> ${share} en bas de Safari (ou en haut sur iPad).</span></div>
    <div class="ii-s"><span class="ii-n">2</span><span>Choisis <b>« Sur l’écran d’accueil »</b> ${plus} puis <b>Ajouter</b>.</span></div>
    <div class="ii-p">L’icône Carnet d’Or apparaît sur ton écran d’accueil : ouvre l’application depuis cette icône.</div>
    <button type="button" class="ii-ok">J’ai compris</button></div><div class="ii-arrow">⬇</div>`;
  o.onclick = e => { if (e.target === o || e.target.classList.contains('ii-ok')) o.remove(); }; document.body.appendChild(o); };
setTimeout(V2.installBar, 1500);
// v359 : carte hors réseau — télécharge le fond IGN (plan + photo) du territoire sur le téléphone
V2.offKey = 'acca_offmap_v2'; // v378 : nouvelle base de carte (l'ancienne ralentissait l'iPhone) : à retélécharger une fois
V2.offList = () => {
  const pts = []; (Array.isArray(s.mossetPts) ? s.mossetPts : []).forEach(p => { if (Array.isArray(p)) pts.push(p); });
  const zp = []; (s.zones || []).forEach(z => (z && Array.isArray(z.pts) ? z.pts : []).forEach(p => { if (Array.isArray(p)) zp.push(p); }));
  (s.postes || []).forEach(p => { if (p && isFinite(p.lat) && isFinite(p.lng)) zp.push([+p.lat, +p.lng]); });
  let base = pts.length >= 3 ? pts : zp;
  if (base.length < 2) { try { const b = map.getBounds(); base = [[b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]]; } catch (e) { return []; } }
  const box = a => { let s0 = 90, n0 = -90, w0 = 180, e0 = -180; a.forEach(([la, ln]) => { s0 = Math.min(s0, la); n0 = Math.max(n0, la); w0 = Math.min(w0, ln); e0 = Math.max(e0, ln); }); const pl = (n0 - s0) * 0.08, pg = (e0 - w0) * 0.08; return [s0 - pl, w0 - pg, n0 + pl, e0 + pg]; };
  const tx = (ln, z) => Math.floor((ln + 180) / 360 * 2 ** z), ty = (la, z) => { const r = la * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
  const out = [], add = (b, z0, z1) => { for (let z = z0; z <= z1; z++) { const x0 = tx(b[1], z), x1 = tx(b[3], z), y0 = ty(b[2], z), y1 = ty(b[0], z); for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) [IGN_PLAN_URL, IGN_ORTHO_URL].forEach(t => out.push(t.replace('{z}', z).replace('{y}', y).replace('{x}', x))); } };
  add(box(base), 11, 16); if (zp.length >= 2) add(box(zp), 17, 17);
  return [...new Set(out)];
};
V2.offInfo = () => { try { return JSON.parse(localStorage.getItem(V2.offKey) || 'null'); } catch (e) { return null; } };
V2.offCard = () => { const i = V2.offInfo(), on = V2._offRun, lst = V2.offList(), n = lst.length, mo = V2.netPoids ? V2.netPoids(lst) : Math.round(n * 22 / 1024);
  if (i && !on && !window._offOpen) return `<div class="sheet"><button type="button" onclick="window._offOpen=true;renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#15803d]">✓ Enregistrée le ${new Date(i.at).toLocaleDateString('fr-FR')}</div><div class="font-display font-extrabold text-base text-[#13251e]">🗺 Carte hors réseau</div></div><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">▼ Voir</span></button></div>`;
  return `<div class="sheet space-y-2" style="border-top:4px solid #153b2e">${i && !on ? `<button type="button" onclick="window._offOpen=false;renderAll()" class="float-right px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">▲ Fermer</button>` : ''}
    <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Montagne · sans réseau</div>
    <h2 class="font-display font-extrabold text-base text-[#13251e]">🗺 Carte hors réseau</h2>
    <div class="text-xs text-slate-600">Enregistre le fond de carte IGN (plan et photo) du territoire sur ce téléphone. À faire à la maison, en wifi. Ensuite, sans réseau, la carte s’affiche quand même.</div>
    <div id="off-st" class="text-xs font-extrabold text-[#13251e]">${on ? 'Téléchargement…' : i ? `✓ Carte enregistrée le ${new Date(i.at).toLocaleDateString('fr-FR')} (${i.ok} morceaux)` : 'Pas encore enregistrée sur ce téléphone.'}</div>
    <div style="height:9px;border-radius:9px;background:rgba(0,0,0,.08);overflow:hidden"><div id="off-bar" style="height:100%;width:${on ? Math.round(V2._offRun.d / V2._offRun.n * 100) : i ? 100 : 0}%;background:#15803d"></div></div>
    <button type="button" onclick="${on ? 'V2.offStop()' : 'V2.offDl()'}" class="btn w-full text-sm py-2 ${on ? 'btn-soft' : ''}">${on ? '✕ Arrêter' : (i ? '↻ Mettre à jour la carte' : '⬇ Télécharger la carte') + ` (environ ${mo} Mo)`}</button>
  </div>`; };
V2.offUi = () => { const R = V2._offRun, st = document.getElementById('off-st'), bar = document.getElementById('off-bar'); if (!R) return; if (st) st.textContent = 'Téléchargement… ' + R.d + ' / ' + R.n + (R.err ? ' · ' + R.err + ' en échec' : ''); if (bar) bar.style.width = Math.round(R.d / R.n * 100) + '%'; };
V2.offStop = () => { if (V2._offRun) V2._offRun.stop = true; };
V2.offDl = async () => {
  if (V2._offRun) return; if (!('indexedDB' in window)) return alert('Ce téléphone ne permet pas d’enregistrer la carte.');
  if (navigator.onLine === false) return alert('Il faut du réseau (wifi de préférence) pour télécharger la carte.');
  const list = V2.offList(); if (!list.length) return alert('Territoire introuvable : ouvre d’abord la carte une fois.');
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {} // v376 : demande au téléphone de ne pas effacer la carte
  const db = await new Promise((ok, ko) => { const r = indexedDB.open('acca-offmap', 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }).catch(() => null);
  if (!db) return alert('Ce téléphone ne permet pas d’enregistrer la carte.');
  const has = k => new Promise(ok => { const q = db.transaction('t').objectStore('t').getKey(k); q.onsuccess = () => ok(q.result !== undefined); q.onerror = () => ok(false); });
  const put = (k, v) => new Promise(ok => { const tx = db.transaction('t', 'readwrite'); tx.objectStore('t').put(v, k); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); });
  const c = { match: async u => (await has(u)) || null, put: async (u, r) => put(u, { b: await r.blob(), ty: r.headers.get('content-type') || 'image/png' }) }; const R = V2._offRun = { n: list.length, d: 0, ok: 0, err: 0, stop: false }; renderAll();
  let i = 0; const worker = async () => { while (!R.stop && i < list.length) { const u = list[i++];
      try { if (await c.match(u)) { R.ok++; } else { const r = await fetch(u, { mode: 'cors' }); if (r && r.ok) { await c.put(u, r); R.ok++; } else R.err++; } } catch (e) { R.err++; }
      R.d++; if (R.d % 10 === 0 || R.d === R.n) V2.offUi(); } };
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  const fin = !R.stop; V2._offRun = null;
  if (R.ok) { try { localStorage.setItem(V2.offKey, JSON.stringify({ at: Date.now(), ok: R.ok })); } catch (e) {} }
  renderAll(); if (fin) alert(R.err ? `Carte enregistrée en partie (${R.ok} morceaux, ${R.err} en échec). Relance quand le réseau est meilleur.` : '✓ Carte enregistrée sur ce téléphone. Elle s’affichera même sans réseau (fond IGN).');
};
