// v382 : mode fluide automatique sur les Android moyens (moins de 8 Go ou moins de 8 cœurs) et les vieux téléphones
V2.lite = () => { try { const n = navigator, u = n.userAgent || ''; const pref = localStorage.getItem('acca_fluide'); if (pref === '1') return true; if (pref === '0') return false; if (V2.weak && V2.weak()) return true; if (!/Android/i.test(u)) return false; const mem = Number(n.deviceMemory) || 4, cpu = Number(n.hardwareConcurrency) || 4; return mem < 8 || cpu < 8; } catch (e) { return false; } };
V2.liteApply = () => { try { document.body.classList.toggle('perf-lite', V2.lite()); } catch (e) {} };
V2.liteApply();
// v382 : les calculs de saison (classement, prélèvements par chasseur, liste des battues) ne sont refaits que si les données ont changé
V2.rev = 0;
(() => {
  try { const a = syApply; syApply = function () { V2.rev++; return a.apply(this, arguments); }; } catch (e) {}
  try { const b = saveState; saveState = function () { V2.rev++; return b.apply(this, arguments); }; } catch (e) {}
  const memo = (fn, kf) => { const c = new Map(); return function () { let k; try { k = V2.rev + '|' + D + '|' + SESS + '|' + ((V2.moi() || {}).id || '') + '|' + kf.apply(null, arguments); } catch (e) { return fn.apply(this, arguments); } if (c.has(k)) return c.get(k); if (c.size > 60) c.clear(); const r = fn.apply(this, arguments); c.set(k, r); return r; }; };
  try { getSeasonBattuesList = memo(getSeasonBattuesList, () => ''); } catch (e) {}
  try { getSeasonHunterRanking = memo(getSeasonHunterRanking, l => Array.isArray(l) ? l.length + ':' + (l[0] && l[0].id) + ':' + (l[l.length - 1] && l[l.length - 1].id) : String(l)); } catch (e) {}
  try { getHunterSeasonKills = memo(getHunterSeasonKills, h => h ? String(h.id) + ':' + (h.prenom || '') + (h.nom || '') : ''); } catch (e) {}
})();

// v383 : à l'heure de début ou de fin de traque, les bandeaux « chasse en cours » apparaissent ou disparaissent tout seuls
V2._encoursSig = '';
setInterval(cdoBg(() => { try { const sd = typeof getSessionData === 'function' ? getSessionData(D, SESS) : null; const sig = String(V2.chasseEnCours()) + '|' + String(sd ? getTraqueLiveStatus(sd, D, new Date()).isLive : ''); if (V2._encoursSig && sig !== V2._encoursSig) { V2.liveTick(); renderAll(); if (tab === 'chef' && typeof ChiefConsole !== 'undefined' && ChiefConsole.render) ChiefConsole.render(); } V2._encoursSig = sig; } catch (e) {} }), 20000);

// ===================== v386 : boussole de sécurité (réalité augmentée) =====================
// nouveaux points d'intérêt : ce sont des directions de tir interdites
V2.POI.splice(V2.POI.length - 1, 0, ['maison', '🏠', 'Habitation'], ['route', '🛣️', 'Route / chemin']);
V2.geo = {
  rad: d => d * Math.PI / 180,
  dist: (a, b) => { const R = 6371000, la1 = V2.geo.rad(a[0]), la2 = V2.geo.rad(b[0]), dl = V2.geo.rad(b[0] - a[0]), dn = V2.geo.rad(b[1] - a[1]); const x = Math.sin(dl / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); },
  cap: (a, b) => { const la1 = V2.geo.rad(a[0]), la2 = V2.geo.rad(b[0]), dn = V2.geo.rad(b[1] - a[1]); const y = Math.sin(dn) * Math.cos(la2), x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dn); return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; },
  ecart: (a, b) => { let d = ((a - b) % 360 + 540) % 360 - 180; return d; }
};

// ---------- Boussole de sécurité ----------
V2.ANGLE = 30; // règle des 30° : on ne tire jamais à moins de 30° de la ligne d'un voisin
V2.bs = { on: false, pos: null, acc: null, cap: null, mode: 'radar', stream: null, wid: null };
V2.bsPoste = () => {
  try {
    const sd = getSessionData(D, SESS) || {}, me = V2.moi(), as = sd.as || {};
    const pid = me ? Object.keys(as).find(k => String(as[k]) === String(me.id)) : '';
    let p = pid ? (s.postes || []).find(x => String(x.id) === String(pid)) : null;
    if (!p && V2.bs.pos) { let best = null, bd = 1e9; (s.postes || []).forEach(x => { if (!x || !Number.isFinite(+x.lat)) return; const d = V2.geo.dist(V2.bs.pos, [+x.lat, +x.lng]); if (d < bd) { bd = d; best = x; } }); if (best && bd < 150) p = best; }
    return p || null;
  } catch (e) { return null; }
};
V2.bsCibles = () => {
  const ici = V2.bs.pos || (() => { const p = V2.bsPoste(); return p ? [+p.lat, +p.lng] : null; })(); if (!ici) return [];
  const sd = (() => { try { return getSessionData(D, SESS) || {}; } catch (e) { return {}; } })(), as = sd.as || {}, mine = V2.bsPoste(), out = [];
  const enBattue = (() => { try { return V2.chasseEnCours(); } catch (e) { return false; } })();
  (s.postes || []).forEach(p => {
    if (!enBattue || !p || !as[p.id] || !Number.isFinite(+p.lat) || (mine && String(p.id) === String(mine.id))) return;
    const d = V2.geo.dist(ici, [+p.lat, +p.lng]); if (d > 1200 || d < 3) return;
    const hid = as[p.id], h = hid ? (s.hunters || []).find(x => String(x.id) === String(hid)) : null;
    out.push({ k: 'poste', nom: 'Poste ' + (p.numero || p.nom || ''), qui: h ? hn(h) : '', hid: h ? h.id : '', d, cap: V2.geo.cap(ici, [+p.lat, +p.lng]), occupe: Boolean(h) });
  });
  (s.pois || []).forEach(p => {
    if (!p || !/^(maison|route)$/.test(p.type) || !Number.isFinite(+p.lat)) return;
    const d = V2.geo.dist(ici, [+p.lat, +p.lng]); if (d > 1500) return;
    out.push({ k: p.type, nom: (p.type === 'maison' ? 'Habitation' : 'Route') + (p.nom ? ' · ' + p.nom : ''), d, cap: V2.geo.cap(ici, [+p.lat, +p.lng]) });
  });
  if (hasLocal && hasLocal()) { const d = V2.geo.dist(ici, [+s.localChasse.lat, +s.localChasse.lng]); if (d < 1500 && d > 20) out.push({ k: 'maison', nom: 'Local de chasse', d, cap: V2.geo.cap(ici, [+s.localChasse.lat, +s.localChasse.lng]) }); }
  return out.sort((a, b) => a.d - b.d);
};
V2.bsDanger = (cap, cibles) => { if (cap == null) return null; let pire = null; cibles.forEach(c => { const e = Math.abs(V2.geo.ecart(cap, c.cap)); if (e < V2.ANGLE && (!pire || c.d < pire.d)) pire = { ...c, e }; }); return pire; };
V2.bsOpen = async () => {
  if (V2.bs.on) return;
  // iPhone : l'accès à la boussole se demande au moment du toucher
  try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) {}
  V2.bs.on = true; V2.bs.cap = null;
  const el = document.createElement('div'); el.id = 'bs'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Boussole de sécurité');
  el.innerHTML = `<video id="bs-vid" playsinline muted autoplay></video><div id="bs-ar"></div>
    <div class="bs-top"><div><div class="bs-k">Boussole de sécurité</div><div id="bs-sub" class="bs-s">Recherche de la position…</div></div><button type="button" class="bs-x" onclick="V2.bsClose()" aria-label="Fermer">✕</button></div>
    <div id="bs-radar"></div>
    <div id="bs-etat" class="bs-etat"></div>
    <div class="bs-bas"><div class="bs-modes"><button type="button" id="bs-m-radar" onclick="V2.bsMode('radar')">Radar</button><button type="button" id="bs-m-cam" onclick="V2.bsMode('cam')">Vue caméra</button></div>
    <div class="bs-avert">Aide visuelle : précision de quelques mètres et quelques degrés. Elle ne remplace jamais l’identification de la cible ni les consignes du chef. Règle des ${V2.ANGLE}° : jamais de tir à moins de ${V2.ANGLE}° de la direction d’un voisin, d’une habitation ou d’une route.</div></div>`;
  document.body.appendChild(el); document.body.classList.add('bs-ouvert');
  const onO = e => {
    let c = null;
    if (typeof e.webkitCompassHeading === 'number') c = e.webkitCompassHeading;
    else if (e.absolute !== false && typeof e.alpha === 'number') { c = 360 - e.alpha; const so = (screen.orientation && screen.orientation.angle) || window.orientation || 0; c = (c + so + 360) % 360; }
    if (c != null && Number.isFinite(c)) { V2.bs.cap = V2.bs.cap == null ? c : (V2.bs.cap + V2.geo.ecart(c, V2.bs.cap) * 0.35 + 360) % 360; }
  };
  V2.bs.onO = onO;
  window.addEventListener('deviceorientationabsolute', onO, true); window.addEventListener('deviceorientation', onO, true);
  try { V2.bs.wid = navigator.geolocation.watchPosition(p => { V2.bs.pos = [p.coords.latitude, p.coords.longitude]; V2.bs.acc = Math.round(p.coords.accuracy || 0); }, () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }); } catch (e) {}
  V2.bsMode(V2.e3pref && V2.weak && V2.weak() ? 'radar' : V2.bs.mode);
  const tick = () => { if (!V2.bs.on) return; V2.bsDessin(); V2.bs.raf = requestAnimationFrame(tick); };
  V2.bs.last = 0; V2.bs.raf = requestAnimationFrame(tick);
};
V2.bsClose = () => {
  V2.bs.on = false; cancelAnimationFrame(V2.bs.raf);
  try { window.removeEventListener('deviceorientationabsolute', V2.bs.onO, true); window.removeEventListener('deviceorientation', V2.bs.onO, true); } catch (e) {}
  try { if (V2.bs.wid != null) navigator.geolocation.clearWatch(V2.bs.wid); } catch (e) {} V2.bs.wid = null;
  try { V2.bs.stream && V2.bs.stream.getTracks().forEach(t => t.stop()); } catch (e) {} V2.bs.stream = null;
  const el = document.getElementById('bs'); if (el) el.remove(); document.body.classList.remove('bs-ouvert');
};
V2.bsMode = async m => {
  V2.bs.mode = m; const v = document.getElementById('bs-vid'); if (!v) return;
  ['radar', 'cam'].forEach(k => { const b = document.getElementById('bs-m-' + k); if (b) b.classList.toggle('on', k === m); });
  document.getElementById('bs').classList.toggle('cam', m === 'cam');
  if (m === 'cam') {
    try { if (!V2.bs.stream) V2.bs.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); v.srcObject = V2.bs.stream; await v.play().catch(() => {}); }
    catch (e) { V2.toast ? V2.toast('Caméra indisponible : mode radar.') : 0; V2.bsMode('radar'); }
  } else { try { V2.bs.stream && V2.bs.stream.getTracks().forEach(t => t.stop()); } catch (e) {} V2.bs.stream = null; v.srcObject = null; }
  V2.bs.last = 0;
};
V2.bsDessin = () => {
  const now = performance.now(); if (now - V2.bs.last < 70) return; V2.bs.last = now;
  const cibles = V2.bsCibles(), cap = V2.bs.cap, mine = V2.bsPoste(), esc = V2.esc;
  const sub = document.getElementById('bs-sub');
  if (sub) sub.textContent = (mine ? 'Poste ' + (mine.numero || mine.nom || '') : 'Hors poste') + ' · ' + (V2.bs.pos ? 'GPS ± ' + (V2.bs.acc || '?') + ' m' : (mine ? 'position du poste' : 'GPS en attente')) + ' · ' + (cap == null ? 'boussole indisponible' : 'cap ' + Math.round(cap) + '°');
  const dg = V2.bsDanger(cap, cibles), etat = document.getElementById('bs-etat');
  if (etat) {
    if (cap == null) { etat.className = 'bs-etat neutre'; etat.innerHTML = cibles.length ? 'Tournez le téléphone : la boussole n’envoie pas encore de cap. Le radar est orienté nord en haut.' : (V2.chasseEnCours() ? 'Aucun chasseur posté, habitation ou route connue autour de vous.' : 'Pas de battue en cours : seuls les habitations et routes sont affichées. Les postes occupés apparaissent pendant une battue.'); }
    else if (dg) { etat.className = 'bs-etat rouge'; etat.innerHTML = `<b>TIR INTERDIT dans cette direction</b>${esc(dg.nom)}${dg.qui ? ' (' + esc(dg.qui) + ')' : ''} à ${Math.round(dg.d)} m`; if (navigator.vibrate && !V2.bs.vib) { navigator.vibrate(120); V2.bs.vib = true; } }
    else { etat.className = 'bs-etat vert'; etat.innerHTML = '<b>Direction hors des angles interdits</b>Identifiez toujours votre cible et votre arrière-plan avant de tirer.'; V2.bs.vib = false; }
  }
  if (V2.bs.mode === 'cam') { V2.bsAr(cibles, cap); return; }
  // radar vu du dessus, cap du téléphone en haut
  const R = 140, max = Math.max(150, Math.min(1500, (cibles[Math.min(cibles.length - 1, 5)] || { d: 300 }).d * 1.15)), rot = cap == null ? 0 : cap;
  const pt = (b, d) => { const a = V2.geo.rad(b - rot - 90), r = Math.min(1, d / max) * R; return [R + 10 + r * Math.cos(a), R + 10 + r * Math.sin(a)]; };
  const arc = (b1, b2) => { const [x1, y1] = pt(b1, max), [x2, y2] = pt(b2, max); return `M${R + 10},${R + 10} L${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2} Z`; };
  let svg = `<svg viewBox="0 0 ${2 * R + 20} ${2 * R + 20}" width="100%" style="max-width:340px" aria-hidden="true"><circle cx="${R + 10}" cy="${R + 10}" r="${R}" fill="rgba(34,197,94,.18)" stroke="rgba(255,255,255,.5)"/>`;
  svg += `<g opacity=".5">${cibles.map(c => `<path d="${arc(c.cap - V2.ANGLE, c.cap + V2.ANGLE)}" fill="#dc2626"/>`).join('')}</g>`;
  [0.33, 0.66].forEach(f => { svg += `<circle cx="${R + 10}" cy="${R + 10}" r="${R * f}" fill="none" stroke="rgba(255,255,255,.22)" stroke-dasharray="3 4"/>`; });
  [['N', 0], ['E', 90], ['S', 180], ['O', 270]].forEach(([t, b]) => { const [x, y] = pt(b, max * 1.0); svg += `<text x="${x}" y="${y}" fill="${t === 'N' ? '#fca5a5' : '#fff'}" font-size="13" font-weight="800" text-anchor="middle" dominant-baseline="middle">${t}</text>`; });
  cibles.slice(0, 12).forEach(c => { const [x, y] = pt(c.cap, c.d); svg += `<circle cx="${x}" cy="${y}" r="7" fill="${c.k === 'poste' ? (c.occupe ? '#f97316' : '#22c55e') : '#ef4444'}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y - 12}" fill="#fff" font-size="11" font-weight="800" text-anchor="middle">${esc(c.k === 'poste' ? c.nom.replace('Poste ', 'P') : c.k === 'maison' ? '🏠' : '🛣️')} · ${Math.round(c.d)} m</text>`; });
  svg += `<line x1="${R + 10}" y1="${R + 10}" x2="${R + 10}" y2="16" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/><circle cx="${R + 10}" cy="${R + 10}" r="8" fill="#fde68a" stroke="#13251e" stroke-width="2"/></svg>
  <div class="bs-leg">↑ direction du téléphone · rayon ${Math.round(max)} m · <span style="color:#fca5a5">rouge = angle interdit</span></div>`;
  const rd = document.getElementById('bs-radar'); if (rd) rd.innerHTML = svg;
};

