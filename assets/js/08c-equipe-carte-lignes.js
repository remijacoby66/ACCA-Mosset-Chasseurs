// ===== v432 : le chef ajoute un chasseur déjà inscrit dans une autre équipe → reconnu par son mail (ou téléphone + nom), il garde son code =====
V2.hcAuth = () => { const a = V2.pushAuth ? V2.pushAuth() : null; if (!a) return null; return { root: ROOT_NAME, admin: a.admin, s: a.s, cid: a.id, secret: a.secret }; };
V2._hconnu = null;
V2.hcVerifie = async () => {
  const z = document.getElementById('c-hconnu'), mail = ($('c-hmail') && $('c-hmail').value.trim()) || '', tel = ($('c-htel') && $('c-htel').value.trim()) || '';
  const pre = ($('c-hpre') && $('c-hpre').value.trim()) || '', nom = ($('c-hnom') && $('c-hnom').value.trim()) || '', a = V2.hcAuth();
  const cle = [mail, tel, pre, nom].join('|'); if (cle === V2._hcCle) return; V2._hcCle = cle;
  V2._hconnu = null; if (z) { z.className = 'hc-z'; z.innerHTML = ''; } const pin = $('c-hpin'); if (pin) { pin.disabled = false; pin.placeholder = '4 à 6 chiffres'; }
  if (!a || (!/@/.test(mail) && String(tel).replace(/\D/g, '').length < 9)) return;
  if (z) z.innerHTML = '<span class="hc-att">Recherche dans Carnet d’Or…</span>';
  let x = {}; try { x = await V2.wcall('/deja-connu', { ...a, email: mail, tel, prenom: pre, nom }); } catch (e) { if (z) z.innerHTML = ''; return; }
  if (!z) return; if (!x.ok || !x.connu) { z.innerHTML = x.status === 404 || x.status === 405 ? '' : '<span class="hc-att">Nouveau dans Carnet d’Or : un code lui sera donné.</span>'; return; }
  V2._hconnu = { mail, tel }; z.className = 'hc-z ok';
  z.innerHTML = `✓ <b>${V2.esc(x.prenom + ' ' + x.nom)}</b> utilise déjà Carnet d’Or dans une autre équipe${x.parMail ? '' : ' (reconnu par son téléphone)'}. Il gardera <b>son code habituel</b> : rien à lui donner, l’équipe apparaîtra dans « Mes équipes ».`;
  if (pin) { pin.value = ''; pin.disabled = true; pin.placeholder = 'Son code habituel'; }
};
document.addEventListener('change', ev => { if (ev.target && ['c-hmail', 'c-htel', 'c-hpre', 'c-hnom'].includes(ev.target.id)) V2.hcVerifie(); }, true);
document.addEventListener('focusout', ev => { if (ev.target && ['c-hmail', 'c-htel'].includes(ev.target.id)) V2.hcVerifie(); }, true);
// zone d'information sous les champs mail / code du formulaire
setInterval(() => { const m = document.getElementById('c-hmail'); if (!m || document.getElementById('c-hconnu')) return; const f = m.closest('form'); if (!f) return; const d = document.createElement('div'); d.id = 'c-hconnu'; d.className = 'hc-z'; const w = m.parentElement && m.parentElement !== f ? m.parentElement : m; w.insertAdjacentElement('afterend', d); }, 800);
(() => { const go = () => { if (typeof ChiefConsole === 'undefined' || !ChiefConsole.addHunter) return setTimeout(go, 500); const a0 = ChiefConsole.addHunter;
  ChiefConsole.addHunter = function (e) { const connu = V2._hconnu, avant = new Set((s.hunters || []).map(h => h && String(h.id))); const al = window.alert;
    if (connu) window.alert = () => {}; let r; try { r = a0.apply(this, arguments); } finally { window.alert = al; }
    const n = (s.hunters || []).find(h => h && !avant.has(String(h.id))); V2._hconnu = null;
    if (n && connu) { const a = V2.hcAuth(); alert(`Chasseur ajouté : ${n.prenom || ''} ${n.nom || ''}. Il est déjà dans Carnet d’Or : il garde son code habituel et retrouvera votre équipe dans « Mes équipes ».`);
      let essai = 0; const lie = async () => { essai++; try { const x = await V2.wcall('/lier-code', { ...a, id: String(n.id) }); if (x.ok && x.lie) { V2.toast && V2.toast('✓ ' + (n.prenom || '') + ' garde son code habituel'); return; } if (x.status === 404 && essai < 5) return setTimeout(lie, 3000 * essai); } catch (err) { if (essai < 5) setTimeout(lie, 3000 * essai); } };
      setTimeout(lie, 2500); }
    return r; }; }; go(); })();

// ===== v433 : création d'équipe validée par l'administrateur — suivi chez le demandeur, décision dans Administration =====
V2.eqAttente = () => { try { return JSON.parse(localStorage.getItem('acca_eq_attente_v1') || 'null'); } catch (e) { return null; } };
V2.eqAttentePaint = async force => { const d = V2.eqAttente(), b = document.getElementById('signup-state'); if (!d || !b) return;
  const show = (txt, bg, col) => { b.textContent = txt; b.style.background = bg; b.style.color = col; b.classList.remove('hidden'); };
  if (!d.etat || d.etat === 'attente') show('⏳ Demande de création de l’équipe « ' + d.equipe + ' » envoyée. L’administrateur de Carnet d’Or doit la valider : vous pourrez ensuite vous connecter avec votre numéro de téléphone (ou votre adresse mail) et votre code PIN.', '#fef3c7', '#7c2d12');
  if (!force && Date.now() - (V2._eqaAt || 0) < 20000) return; V2._eqaAt = Date.now(); if (!navigator.onLine) return;
  let x = {}; try { x = await V2.wcall('/equipe-etat', { id: d.id, email: d.email }); } catch (e) { return; }
  if (x.etat && x.etat !== d.etat) { d.etat = x.etat; try { localStorage.setItem('acca_eq_attente_v1', JSON.stringify(d)); } catch (e) {} }
  if (d.etat === 'acceptee') show('✅ L’équipe « ' + d.equipe + ' » est créée. Connectez-vous avec votre numéro de téléphone (ou votre adresse mail) et votre code PIN.', '#dcfce7', '#14532d');
  else if (d.etat === 'refusee') show('La création de l’équipe « ' + d.equipe + ' » n’a pas été acceptée.', '#fee2e2', '#7f1d1d'); };
setInterval(() => { const d = V2.eqAttente(); if (!d) return; let lg = false; try { lg = Boolean(getCurrentHunter() || isChiefAuthenticated()); } catch (e) {} if (lg && d.etat === 'acceptee') { try { localStorage.removeItem('acca_eq_attente_v1'); } catch (e) {} return; } if (!lg) V2.eqAttentePaint(false); }, 5000);
// Administration : les équipes à valider en premier
(() => { const o0 = V2.adminOpen; V2.adminOpen = async function () { const r = await o0.apply(this, arguments); try { if (V2.adminOn && document.getElementById('adm-list')) V2.adminEqPaint(); } catch (e) {} return r; }; })();
V2.adminEqPaint = async () => { const list = document.getElementById('adm-list'); if (!list) return; let z = document.getElementById('adm-eq'); if (!z) { z = document.createElement('div'); z.id = 'adm-eq'; list.parentNode.insertBefore(z, list); }
  let x = {}; try { x = await V2.adminCall('/admin/equipes-attente', { s: V2.adminSess() }); } catch (e) { return; }
  if (!x.ok || !x.demandes || !x.demandes.length) { z.innerHTML = ''; return; } const e = V2.esc;
  z.innerHTML = `<div class="sheet-alt space-y-2" style="border:2px solid #b85d19;margin-bottom:8px"><div class="font-extrabold text-sm text-[#7c2d12]">🛡️ Équipes à valider (${x.demandes.length})</div>` + x.demandes.map(d => `<div style="background:#fff;border-radius:12px;padding:8px 10px"><b class="text-sm text-[#13251e]">« ${e(d.equipe)} »</b> · ${e(d.commune || d.insee)}<div class="text-[12px] text-slate-600">${e(d.prenom + ' ' + d.nom)} · ${e(d.email)}${d.telephone ? ' · ' + e(d.telephone) : ''}</div><div class="flex gap-1.5 mt-1.5"><button type="button" class="btn text-xs py-1.5 flex-1" onclick="V2.adminEqDecider('${e(d.id)}',true,this)">✓ Accepter</button><button type="button" class="btn btn-soft text-xs py-1.5 flex-1" onclick="V2.adminEqDecider('${e(d.id)}',false,this)">Refuser</button></div></div>`).join('') + '</div>'; };
V2.adminEqDecider = async (id, ok, b) => { if (!ok && !confirm('Refuser la création de cette équipe ?')) return; if (b) b.disabled = true;
  let x = {}; try { x = await V2.adminCall('/admin/equipe-decider', { s: V2.adminSess(), id, ok }); } catch (e) { x = {}; }
  if (!x.ok) { if (b) b.disabled = false; return alert(x.error ? 'Impossible : ' + x.error + '.' : 'Pas de réseau : réessaie.'); }
  V2.toast && V2.toast(ok ? '✓ Équipe créée' : 'Demande refusée'); V2.adminEqPaint(); };

// v434 : une équipe ajoutée (hors équipe historique de Mosset) porte son propre nom partout : carnet de battue, feuille, livret…
(() => { const fixe = () => { try { if (typeof ACTIVE_TEAM === 'undefined' || !ACTIVE_TEAM || IS_MOSSET_ROOT) return; const nom = V2.teamName && V2.teamName(); if (!nom) return;
    const parDefaut = !s.name || /^ACCA\s/i.test(String(s.name)) && (stripAccents(String(s.name)) === stripAccents('ACCA ' + String(s.commune || '').split(' (')[0]) || /^ACCA MOSSET$/i.test(String(s.name)));
    if (parDefaut && s.name !== nom) { s.name = nom; try { s.updatedAt = Date.now(); persistLocalStateNow(); saveState({ immediate: true }); } catch (e) {} try { renderAll(); } catch (e) {} } } catch (e) {} };
  setTimeout(fixe, 3000); setInterval(fixe, 15000); })();

// ===== v436 : import de zones plus simple — GPX/KML/GeoJSON/KMZ, tracés ouverts acceptés, aperçu sur la carte avant d'enregistrer =====
V2.impLignes = (name, txt) => { // tracés ouverts (fichier GPX d'une marche autour de la zone) : on les ferme automatiquement
  const out = [], n = String(name || '').toLowerCase(), pt = (la, lo) => [+Number(la).toFixed(6), +Number(lo).toFixed(6)];
  const fin = (r, nm) => { r = r.filter(p => isFinite(p[0]) && isFinite(p[1])); if (r.length < 3) return; if (r.length > 300) { const k = Math.ceil(r.length / 300); r = r.filter((_, i) => i % k === 0); } out.push({ kind: 'zone', nom: nm, pts: r, ouvert: true }); };
  try {
    if (/\.(geo)?json$/.test(n) || /^\s*\{/.test(txt)) { const j = JSON.parse(txt), f = j.type === 'FeatureCollection' ? j.features : j.type === 'Feature' ? [j] : [{ geometry: j, properties: {} }];
      f.forEach((x, i) => { const g = x && x.geometry, nm = (x.properties && (x.properties.nom || x.properties.name)) || 'Zone ' + (i + 1); if (!g) return; const L0 = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []; L0.forEach((c, k) => fin((c || []).map(q => pt(q[1], q[0])), nm + (L0.length > 1 ? ' ' + (k + 1) : ''))); }); return out; }
    const x = new DOMParser().parseFromString(txt, 'application/xml'), tx = (el, t) => { const e = el.getElementsByTagName(t)[0]; return e ? e.textContent.trim() : ''; };
    if (x.getElementsByTagName('kml').length) { [...x.getElementsByTagName('Placemark')].forEach((pm, i) => [...pm.getElementsByTagName('LineString')].forEach(ls => fin(tx(ls, 'coordinates').split(/\s+/).map(c => c.split(',')).filter(c => c.length >= 2).map(c => pt(c[1], c[0])), tx(pm, 'name') || 'Zone ' + (i + 1)))); return out; }
    if (x.getElementsByTagName('gpx').length) { [...x.getElementsByTagName('trk')].forEach((t, i) => { const pts = [...t.getElementsByTagName('trkpt')].map(e => pt(e.getAttribute('lat'), e.getAttribute('lon'))); fin(pts, tx(t, 'name') || 'Zone ' + (i + 1)); });
      [...x.getElementsByTagName('rte')].forEach((t, i) => fin([...t.getElementsByTagName('rtept')].map(e => pt(e.getAttribute('lat'), e.getAttribute('lon'))), tx(t, 'name') || 'Zone ' + (i + 1))); }
  } catch (e) {} return out; };
(() => { const p0 = V2.impParse; V2.impParse = (name, txt) => { let a = []; try { a = p0(name, txt); } catch (e) { a = []; if (!/(gpx|kml|json|\{)/i.test(String(name) + txt.slice(0, 200))) throw e; }
  // un tracé déjà pris comme zone fermée n'est pas repris deux fois
  const cles = new Set(a.filter(o => o.kind === 'zone').map(o => o.pts.length + '|' + o.pts[0])); V2.impLignes(name, txt).forEach(o => { if (!cles.has(o.pts.length + '|' + o.pts[0]) && !a.some(z => z.kind === 'zone' && z.nom === o.nom && Math.abs(z.pts.length - o.pts.length) < 3)) a.push(o); });
  return a; }; })();
// KMZ : fichier KML compressé (zip) — lu directement
V2.kmzTexte = async buf => { const u = new Uint8Array(buf), dv = new DataView(buf); let o = 0;
  while (o + 30 <= u.length && dv.getUint32(o, true) === 0x04034b50) { const meth = dv.getUint16(o + 8, true), csz = dv.getUint32(o + 18, true), nl = dv.getUint16(o + 26, true), xl = dv.getUint16(o + 28, true), nom = new TextDecoder().decode(u.slice(o + 30, o + 30 + nl)), d0 = o + 30 + nl + xl, data = u.slice(d0, d0 + csz);
    if (/\.kml$/i.test(nom)) { if (meth === 0) return new TextDecoder().decode(data); if (meth === 8 && window.DecompressionStream) { const s0 = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return await new Response(s0).text(); } throw new Error('KMZ non pris en charge sur ce téléphone : enregistre-le en .kml'); }
    o = d0 + csz; } throw new Error('aucun fichier KML dans ce KMZ'); };
V2.impPick = () => { let i = document.getElementById('imp-fichier'); if (i) i.remove(); i = document.createElement('input'); i.type = 'file'; i.id = 'imp-fichier';
  // sur iPhone, un filtre de types grise les GPX/KML : on accepte tout et on vérifie après
  if (!(V2.isIos && V2.isIos())) i.accept = '.kml,.kmz,.gpx,.geojson,.json,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz,application/gpx+xml,application/geo+json';
  i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const f = i.files && i.files[0]; i.remove(); if (!f) return; if (f.size > 8e6) return alert('Fichier trop lourd (8 Mo maximum).');
    let txt = ''; try { txt = /\.kmz$/i.test(f.name) ? await V2.kmzTexte(await f.arrayBuffer()) : await f.text(); } catch (e) { return alert('Impossible de lire ce fichier : ' + (e.message || e)); }
    try { V2._imp = V2.impParse(f.name.replace(/\.kmz$/i, '.kml'), txt); } catch (e) { return alert('Impossible de lire ce fichier (' + (e.message || e) + '). Formats acceptés : GPX, KML, KMZ, GeoJSON.'); }
    if (!V2._imp.length) return alert('Aucune zone ni point trouvé dans ce fichier.');
    V2._imp.forEach(o => { o.on = true; o.t = o.kind === 'zone' ? 'battue' : 'poi'; }); V2.impShow(f.name); });
  i.click(); };
// aperçu sur une petite carte dans la fenêtre d'import
(() => { const s0 = V2.impShow; V2.impShow = fname => { s0(fname); try { const mc = document.getElementById('mc'), L0 = V2._imp || []; if (!mc || typeof L === 'undefined') return;
    const h = mc.querySelector('.space-y-1\\.5'); const d = document.createElement('div'); d.id = 'imp-carte'; d.style.cssText = 'height:190px;border-radius:14px;overflow:hidden;margin:6px 0 8px;border:1px solid #D9C9A0'; (h || mc).parentNode.insertBefore(d, h || mc.lastChild);
    if (L0.some(o => o.ouvert)) d.insertAdjacentHTML('afterend', '<div class="text-[11px] text-slate-600 mb-1">↻ Les tracés ouverts (une marche autour de la zone, par exemple) sont fermés automatiquement.</div>');
    const m = L.map(d, { zoomControl: false, attributionControl: false }); sourceCarte(m); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: SRC_OSM }).addTo(m);
    const grp = L.featureGroup().addTo(m); L0.forEach(o => { if (o.kind === 'zone') L.polygon(o.pts, { color: '#16a34a', weight: 2, fillOpacity: .18 }).bindTooltip(V2.esc(o.nom)).addTo(grp); else L.circleMarker([o.lat, o.lng], { radius: 5, color: '#b85d19' }).addTo(grp); });
    setTimeout(() => { try { m.invalidateSize(); m.fitBounds(grp.getBounds(), { padding: [14, 14] }); } catch (e) {} }, 120); V2._impCarte = m; } catch (e) {} }; })();
(() => { const d0 = V2.impDo; V2.impDo = function () { const r = d0.apply(this, arguments); try { if (V2._impCarte) { V2._impCarte.remove(); V2._impCarte = null; } } catch (e) {} try { if (typeof go === 'function') go('territoire'); } catch (e) {} return r; }; })();

// ===== v437 : limite permanente — toujours affichée, remplissage gris hachuré bien différent des zones de battue =====
V2.zlimMotif = () => { if (document.getElementById('zlim-defs')) return; const d = document.createElement('div'); d.id = 'zlim-defs'; d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = '<svg width="0" height="0" aria-hidden="true"><defs><pattern id="zlim-hachure" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="rgba(100,116,139,.16)"/><line x1="0" y1="0" x2="0" y2="9" stroke="rgba(71,85,105,.32)" stroke-width="2.2"/></pattern></defs></svg>'; document.body.appendChild(d); };
V2.zlimDraw = g => { const l = (s.zones || []).filter(z => z && z.type === 'limite' && Array.isArray(z.pts) && z.pts.length >= 3); if (!l.length) return;
  l.forEach(z => { const col = z.col && !['#16a34a', '#334155'].includes(z.col) ? z.col : '#b7791f'; // v439 : teinte dorée translucide, la carte reste visible dessous
    L.polygon(z.pts, { color: '#ffffff', weight: 3.5, opacity: .3, fill: false, interactive: false }).addTo(g);
    L.polygon(z.pts, { color: col, weight: 2, opacity: .95, dashArray: '1 4', lineCap: 'round', fillColor: z.col && !['#16a34a', '#334155'].includes(z.col) ? z.col : '#e0a526', fillOpacity: .16, interactive: false, className: 'zlim' }).addTo(g); // v438 : voile très léger (le motif hachuré s'affichait noir sur iPhone)
    const top = z.pts.reduce((a, p) => (+p[0] > +a[0] ? p : a), z.pts[0]); L.marker(top, { interactive: false, zIndexOffset: 800, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<div class="zone-lbl zsp-lbl"><span style="background:${col}">▦ ${E(z.nom || 'Limite')}</span></div>` }) }).addTo(g); }); };
// v437 : la carte s'ouvre centrée sur la limite permanente ; en 3D, on la regarde depuis le bas (côté vallée), relief face à soi
V2.zlimListe = () => (s.zones || []).filter(z => z && z.type === 'limite' && Array.isArray(z.pts) && z.pts.length >= 3);
V2.zlimBornes = () => { const l = V2.zlimListe(); if (!l.length) return null; const pts = l.flatMap(z => z.pts); let a = 90, b = -90, c = 180, d = -180; pts.forEach(p => { a = Math.min(a, +p[0]); b = Math.max(b, +p[0]); c = Math.min(c, +p[1]); d = Math.max(d, +p[1]); }); return { s: a, n: b, w: c, e: d, lat: (a + b) / 2, lng: (c + d) / 2 }; };
V2.zlimCentre = () => { const B = V2.zlimBornes(); if (!B || typeof map === 'undefined' || !map) return false; try { map.invalidateSize(); map.fitBounds([[B.s, B.w], [B.n, B.e]], { padding: [24, 24], animate: false }); return true; } catch (e) { return false; } };
(() => { let fait = false; const g0 = window.go; if (typeof g0 === 'function') window.go = function (t) { const r = g0.apply(this, arguments); if (t === 'territoire' && !fait && V2.zlimBornes()) { setTimeout(() => { if (V2.zlimCentre()) fait = true; }, 350); } return r; }; })();
V2.zlimCap = async m => { const B = V2.zlimBornes(); if (!B || !m) return;
  try { await new Promise(r => { if (m.loaded && m.loaded() && m.areTilesLoaded && m.areTilesLoaded()) r(); else { m.once('idle', r); setTimeout(r, 6000); } }); } catch (e) {}
  const R = Math.max(B.n - B.s, (B.e - B.w) * Math.cos(B.lat * Math.PI / 180)) * .75, haut = ll => { try { return m.queryTerrainElevation ? m.queryTerrainElevation(ll) : null; } catch (e) { return null; } };
  let best = null; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, ll = [B.lng + R * Math.sin(a) / Math.cos(B.lat * Math.PI / 180), B.lat + R * Math.cos(a)], z = haut(ll); if (z == null) continue; if (!best || z < best.z) best = { z, a }; }
  // la caméra se place du côté le plus bas et regarde vers la zone (vers le haut du relief)
  const bearing = best ? ((best.a * 180 / Math.PI) + 180) % 360 : 0;
  try { m.fitBounds([[B.w, B.s], [B.e, B.n]], { padding: 50, pitch: 62, bearing, duration: 900 }); } catch (e) {} };
(() => { let fait = false; const o0 = V2.e3on; if (typeof o0 === 'function') V2.e3on = async function () { const r = await o0.apply(this, arguments); try { if (!fait && V2.e3 && V2.e3.on && V2.e3.m && V2.zlimBornes()) { fait = true; V2.zlimCap(V2.e3.m); } } catch (e) {} return r; }; })();

// ===== v440 : export des zones en GPX (toutes, ou une seule), avec les postes et le local en points =====
V2.gpxEsc = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
V2.gpxFaire = (zones, avecPoints) => { const e = V2.gpxEsc, now = new Date().toISOString(), T = V2.ZTYPE || {};
  const trk = z => { const p = (z.pts || []).filter(q => q && isFinite(+q[0]) && isFinite(+q[1])); if (p.length < 3) return ''; const pp = p.concat([p[0]]);
    return `  <trk>\n    <name>${e(z.nom || 'Zone')}</name>\n    <type>${e(T[z.type || 'battue'] || 'Zone de battue')}</type>\n    <trkseg>\n${pp.map(q => `      <trkpt lat="${(+q[0]).toFixed(6)}" lon="${(+q[1]).toFixed(6)}"></trkpt>`).join('\n')}\n    </trkseg>\n  </trk>\n`; };
  let wpt = '';
  if (avecPoints) { const ids = new Set(zones.map(z => String(z.id)));
    (s.postes || []).filter(p => p && isFinite(+p.lat) && isFinite(+p.lng) && (zones.length === (s.zones || []).length || posteZones(p).some(id => ids.has(String(id))))).forEach(p => { wpt += `  <wpt lat="${(+p.lat).toFixed(6)}" lon="${(+p.lng).toFixed(6)}"><name>${e('Poste ' + (p.numero || '') + (p.nom ? ' · ' + p.nom : ''))}</name><sym>Flag</sym></wpt>\n`; });
    if (typeof hasLocal === 'function' && hasLocal()) wpt += `  <wpt lat="${(+s.localChasse.lat).toFixed(6)}" lon="${(+s.localChasse.lng).toFixed(6)}"><name>Local de chasse</name>${s.localChasse.adresse ? `<desc>${e(s.localChasse.adresse)}</desc>` : ''}<sym>Building</sym></wpt>\n`; }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Carnet d’Or" xmlns="http://www.topografix.com/GPX/1/1">\n  <metadata><name>${e((s.name || '') + ' — zones')}</name><time>${now}</time></metadata>\n${wpt}${zones.map(trk).join('')}</gpx>\n`; };
V2.gpxExporter = async id => { const toutes = (s.zones || []).filter(z => z && Array.isArray(z.pts) && z.pts.length >= 3), l = id ? toutes.filter(z => String(z.id) === String(id)) : toutes;
  if (!l.length) return alert('Aucune zone dessinée à exporter.');
  const propre = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50) || 'zones';
  const nom = (id ? propre(l[0].nom) : 'Zones ' + propre(s.name)) + ' ' + new Date().toISOString().slice(0, 10) + '.gpx';
  const f = new File([V2.gpxFaire(l, !id)], nom, { type: 'application/gpx+xml' }); await V2.apShare(f); };
// boutons : en haut de la liste des zones, et sur chaque zone
setInterval(() => { const list = document.getElementById('c-zone-list'); if (!list) return;
  if (!document.getElementById('gpx-tout')) { const b = document.createElement('button'); b.type = 'button'; b.id = 'gpx-tout'; b.className = 'btn btn-soft w-full text-xs py-2'; b.textContent = '📤 Exporter toutes les zones (GPX, avec postes et local)'; b.onclick = () => V2.gpxExporter(); list.parentNode.insertBefore(b, list); }
  list.querySelectorAll('.sheet-alt').forEach(card => { if (card.querySelector('.gpx-un')) return; const r = card.querySelector('[onclick*="goToZoneOnMap"]'); const m = r && /goToZoneOnMap\('([^']+)'\)/.exec(r.getAttribute('onclick')); if (!m) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-soft text-[11px] py-1 px-2 gpx-un'; b.textContent = '📤 GPX'; b.onclick = () => V2.gpxExporter(m[1]); r.parentNode.appendChild(b); }); }, 900);

// ===== v440 : le chef de battue peut fermer « Toute l'équipe » : tout le monde lit, seuls les chefs écrivent =====
V2.CAB.eqFerme = null;
(() => { const e0 = V2.cabEcoute; V2.cabEcoute = function () { const avant = V2.CAB.on; const r = e0.apply(this, arguments); if (!avant && V2.CAB.on) { try { fbRef.child('cabane/eqFerme').on('value', x => { V2.CAB.eqFerme = x.val() || null; if (!V2._voc) V2.cabRendu(); }, () => {}); } catch (e) {} } return r; }; })();
V2.cabEqFermer = async ferme => { if (!V2.estChef()) return; const me = V2.moi();
  if (ferme && !confirm('Fermer « Toute l’équipe » ? Tout le monde pourra lire, mais seuls les chefs de battue pourront écrire.')) return;
  try { await fbRef.child('cabane/eqFerme').set(ferme ? { par: me ? hn(me) : 'Chef', at: Date.now() } : null); } catch (e) { return alert('Impossible pour l’instant (pas de réseau ?).'); }
  V2.toast && V2.toast(ferme ? '🔒 Groupe fermé : seuls les chefs écrivent' : '🔓 Groupe rouvert à tous'); const f = document.getElementById('ocr-f'); if (f) f.remove(); };
// dans la conversation : la zone d'écriture remplacée par un message pour les chasseurs
(() => { const c0 = V2.cabConvHtml; V2.cabConvHtml = cid => { let h = c0(cid); const F = V2.CAB.eqFerme; if (cid !== V2.CAB_EQ || !F) return h;
  const bandeau = `<div class="cab-ferme">🔒 Groupe fermé par ${V2.esc(F.par || 'le chef de battue')} : seuls les chefs de battue peuvent écrire.</div>`;
  if (V2.estChef()) return h.replace('<div class="cab-compo">', '<div class="cab-compo">' + bandeau.replace('cab-ferme', 'cab-ferme chef'));
  return h.replace('<div class="cab-compo">', '<div class="cab-compo cab-compo-ferme">' + bandeau); }; })();
// sécurité : un chasseur ne peut pas envoyer dans le groupe fermé, même si l'écran n'est pas à jour
(() => { const s0 = V2.cabEnvoyer; V2.cabEnvoyer = function (extra) { if (V2.CAB.vue === V2.CAB_EQ && V2.CAB.eqFerme && !V2.estChef()) { alert('Ce groupe est fermé : seuls les chefs de battue peuvent écrire.'); return; } return s0.apply(this, arguments); }; })();
// dans les infos de « Toute l'équipe » : le bouton Fermer / Rouvrir (chefs seulement)
(() => { const i0 = V2.cabInfos; V2.cabInfos = cid => { i0(cid); try { if (cid !== V2.CAB_EQ || !V2.estChef()) return; const f = document.getElementById('ocr-f'), box = f && f.firstElementChild; if (!box || box.querySelector('.cab-eqf')) return; const F = V2.CAB.eqFerme;
  box.insertAdjacentHTML('beforeend', `<div class="cab-sec">Groupe</div><button type="button" class="cab-opt cab-eqf" onclick="V2.cabEqFermer(${!F})"><span class="cab-ca" style="width:40px;height:40px;background:${F ? '#dcfce7' : '#fee2e2'};color:#13251e">${F ? '🔓' : '🔒'}</span><span><b>${F ? 'Rouvrir le groupe à tous' : 'Fermer le groupe'}</b><small>${F ? 'Tous les chasseurs pourront de nouveau écrire' : 'Tout le monde lit, seuls les chefs de battue écrivent'}</small></span></button>`); } catch (e) {} }; })();

// ===== v442 : le chef touche la carte pour choisir l'endroit de la météo (poste, crête, fond de vallée…) =====
V2.meteoPoint = () => { if (!V2.estChef()) return; try { go('territoire'); } catch (e) {} let fait = false;
  setTimeout(() => { if (typeof map === 'undefined' || !map) return; V2.toast && V2.toast('📍 Touche la carte à l’endroit voulu pour la météo');
    const bandeau = document.createElement('div'); bandeau.id = 'meteo-pick'; bandeau.innerHTML = '☁ Touche la carte à l’endroit de la météo <button type="button">Annuler</button>'; document.body.appendChild(bandeau);
    const choix3d = ev => choix({ latlng: L.latLng(ev.lngLat.lat, ev.lngLat.lng) });
    const fin = () => { window._meteoPick = false; const b = document.getElementById('meteo-pick'); if (b) b.remove(); try { map.off('click', choix); } catch (e) {} try { m3 && m3.off('click', choix3d); } catch (e) {} };
    bandeau.querySelector('button').onclick = fin;
    const choix = async ev => { if (fait) return; fait = true; fin(); const lat = +ev.latlng.lat.toFixed(4), lng = +ev.latlng.lng.toFixed(4);
      let alt = null; try { const r = await fetch('https://api.open-meteo.com/v1/elevation?latitude=' + lat + '&longitude=' + lng); const j = await r.json(); alt = Math.round(Number((j.elevation || [])[0])); } catch (e) {}
      s.weatherLat = lat; s.weatherLng = lng; if (Number.isFinite(alt)) s.weatherElevation = alt; else delete s.weatherElevation; s.weatherCityLabel = 'Point choisi sur la carte' + (Number.isFinite(alt) ? ' (' + alt + ' m)' : '');
      try { _weatherCache = {}; } catch (e) {} V2._hw = null; V2._hwAt = 0; try { localStorage.removeItem('cdo_meteo'); } catch (e) {}
      try { s.updatedAt = Date.now(); saveState({ immediate: true }); } catch (e) {} try { V2.heroMeteo && V2.heroMeteo(); } catch (e) {}
      V2.toast && V2.toast('✓ Météo réglée sur ce point' + (Number.isFinite(alt) ? ' · ' + alt + ' m' : '')); try { go('accueil'); selectHomeRubrique('meteo'); } catch (e) {} };
    window._meteoPick = true; map.on('click', choix); let m3 = null; const accroche = () => { if (!window._meteoPick) return clearInterval(t3); try { const m = V2.e3 && V2.e3.on && V2.e3.m; if (m && m !== m3) { if (m3) m3.off('click', choix3d); m3 = m; m.on('click', choix3d); } } catch (e) {} }; const t3 = setInterval(accroche, 300); accroche(); // v443 : aussi en vue 3D (carte 3D créée parfois un peu après)
  }, 450); };
V2.meteoCommune = () => { if (!V2.estChef()) return; const cc = COMMUNES_66.find(c => c[0] === ACTIVE_INSEE); s.weatherCityLabel = cc ? _communeLabel(cc) : s.commune; if (IS_MOSSET_PLACE) { s.weatherLat = 42.6692; s.weatherLng = 2.3489; s.weatherElevation = 750; } else { s.weatherLat = 42.6; s.weatherLng = 2.5; }
  try { _weatherCache = {}; } catch (e) {} V2._hw = null; try { localStorage.removeItem('cdo_meteo'); } catch (e) {} saveState({ immediate: true }); try { syncMapLayers({ force: true }); } catch (e) {} renderAll(); V2.toast && V2.toast('✓ Météo de la commune'); };
// bouton dans la rubrique Météo (chef)
setInterval(() => { const box = document.getElementById('home-weather-box'); if (!box || !V2.estChef() || document.getElementById('meteo-pt-btn')) return;
  const d = document.createElement('div'); d.id = 'meteo-pt-btn'; d.className = 'meteo-pt';
  d.innerHTML = `<span>☁ Météo : <b>${V2.esc(s.weatherCityLabel || 'commune')}</b></span><button type="button" onclick="V2.meteoPoint()">Choisir le point sur la carte</button>${/Point choisi/.test(s.weatherCityLabel || '') ? '<button type="button" class="b2" onclick="V2.meteoCommune()">Commune</button>' : ''}`;
  box.parentNode.insertBefore(d, box); }, 800);

// ===== v444 : Mon Carnet d'Or et les photos de documents sur tous ses appareils =====
// Tout est chiffré dans le téléphone (clé du carnet, elle-même protégée par le code du chasseur) avant d'aller sur le serveur.
// Chaque appareil n'envoie et ne télécharge que les fiches qui ont changé.
V2.CS = { etat: '', at: 0, busy: false, again: false, err: '', codes: {} };
V2.csB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
V2.csUnB64 = s => { const b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
V2.csCtx = () => { try { const m = V2.mes(), me = getCurrentHunter(); if (!m || !m.s || !m.uid || !me || !V2.ap || !V2.ap.key) return null;
  if (!m.equipes.some(q => q.root === ROOT_NAME && String(q.id) === String(me.id))) return null; return { uid: m.uid, s: m.s, me, key: V2.apKeyOf(me.id) }; } catch (e) { return null; } };
V2.csKek = async (code, uid) => { const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(code).trim()), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: new TextEncoder().encode('carnetdor|' + uid), iterations: 210000, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); };
V2.csAes = raw => crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
V2.csSeal = async (key, u8) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, u8)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return V2.csB64(o); };
V2.csOpen = async (key, s) => { const u = V2.csUnB64(s); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12))); };
V2.csZip = async (u8, sens) => { const S = sens ? window.CompressionStream : window.DecompressionStream; return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new S('gzip'))).arrayBuffer()); };
V2.csChiffre = async (dk, txt) => { let u = new TextEncoder().encode(txt), f = 0; if (window.CompressionStream) { try { u = await V2.csZip(u, true); f = 1; } catch (e) { u = new TextEncoder().encode(txt); } } const o = new Uint8Array(u.length + 1); o[0] = f; o.set(u, 1); return V2.csSeal(dk, o); };
V2.csDechiffre = async (dk, s) => { const u = await V2.csOpen(dk, s), b = u.subarray(1); return new TextDecoder().decode(u[0] === 1 ? await V2.csZip(b, false) : b); };
V2.csHash = async txt => V2.csB64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)))).slice(0, 22);
V2.csDkGet = uid => { try { const x = localStorage.getItem('acca_cs_dk_' + uid); return x ? V2.csUnB64(x) : null; } catch (e) { return null; } };
V2.csMeta = (uid, v) => { const k = 'acca_cs_meta_' + uid; try { if (v) localStorage.setItem(k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
// le code tapé à la connexion (gardé seulement en mémoire, le temps de préparer la clé)
(() => { const w0 = V2.wcall; V2.wcall = async (p, o) => { const r = await w0(p, o); try {
  if (p === '/login' && o && o.code && r && r.ok && r.uid) { V2.CS.codes[r.uid] = String(o.code); setTimeout(() => V2.csCle(r.uid, true), 2500); /* v519 : un code changé par le chef doit aussi ouvrir le carnet sur un autre téléphone */ }
  if (p === '/code-partout' && o && o.code && r && r.ok) { const m = V2.mes(); if (m && m.uid) { V2.CS.codes[m.uid] = String(o.code); setTimeout(() => V2.csCle(m.uid, true), 1500); } }
} catch (e) {} return r; }; })();
// prépare la clé du carnet : la reprend du serveur avec le code, ou la crée la première fois
V2.csCle = async (uid, nouveauCode, codeTape) => { const m = V2.mes(); if (!m || !m.s || m.uid !== uid) return false;
  const code = codeTape || V2.CS.codes[uid]; let dk = V2.csDkGet(uid);
  if (dk && !nouveauCode && !codeTape) return true; if (!code) return Boolean(dk);
  const e = await V2.wcall('/perso-etat', { s: m.s, code }); if (!e.ok) { V2.CS.err = e.error || 'serveur injoignable'; return Boolean(dk); }
  const kek = await V2.csKek(code, uid), w = Array.isArray(e.w) ? e.w : [];
  if (!dk) for (const x of w) { try { dk = await V2.csOpen(kek, x); break; } catch (er) {} }
  if (!dk && w.length && !e.codeOk) { V2.CS.err = 'code incorrect'; return false; }
  if (!dk && w.length) { V2.CS.err = 'ancien'; return false; } // carnet protégé par un ancien code : il faut l'ancien code ou l'ancien appareil
  if (!e.codeOk) { if (dk) try { localStorage.setItem('acca_cs_dk_' + uid, V2.csB64(dk)); } catch (er) {} return Boolean(dk); }
  let neuf = false; if (!dk) { dk = crypto.getRandomValues(new Uint8Array(32)); neuf = true; }
  let deja = false; for (const x of w) { try { await V2.csOpen(kek, x); deja = true; break; } catch (er) {} }
  if (!deja) { const r = await V2.wcall('/perso-ecrire', { s: m.s, code, w: w.concat(await V2.csSeal(kek, dk)).slice(-6) }); if (!r.ok) { V2.CS.err = r.error || 'serveur injoignable'; if (neuf) return false; } }
  try { localStorage.setItem('acca_cs_dk_' + uid, V2.csB64(dk)); } catch (er) {} delete V2.CS.codes[uid]; V2.CS.err = ''; setTimeout(V2.csSync, 300); return true; };
// photos de documents du compte (permis, assurance, validation) : même chemin, une fiche par équipe
V2.csDocsId = me => 'docs|' + ROOT_NAME + '|' + me.id;
V2.csDocsLire = me => { const o = {}; ['permitPhoto', 'permisPhoto', 'photoPermis', 'permitPhotoData', 'assuranceDoc', 'validationDoc'].forEach(f => { if (me[f]) o[f] = me[f]; }); if (me.permis && typeof me.permis === 'object' && me.permis.photo) o.permisPhotoObj = me.permis.photo; return Object.keys(o).length ? o : undefined; };
V2.csDocsMettre = (me, o) => { ['permitPhoto', 'permisPhoto', 'photoPermis', 'permitPhotoData', 'assuranceDoc', 'validationDoc'].forEach(f => { if (o && o[f]) me[f] = o[f]; else delete me[f]; });
  if (o && o.permisPhotoObj) me.permis = { ...(me.permis && typeof me.permis === 'object' ? me.permis : {}), photo: o.permisPhotoObj }; else if (me.permis && typeof me.permis === 'object' && me.permis.photo) { me.permis = { ...me.permis }; delete me.permis.photo; }
  try { persistLocalStateNow(); } catch (e) {} };
V2.csSync = async () => { const C = V2.CS; if (C.busy) { C.again = true; return; } const x = V2.csCtx(); if (!x || !navigator.onLine) return;
  const raw = V2.csDkGet(x.uid); if (!raw) { C.etat = 'code'; V2.csBarre(); return; }
  C.busy = true; C.etat = 'cours'; V2.csBarre();
  try { const dk = await V2.csAes(raw), key = x.key;
    const [list, bag, pap] = await Promise.all([V2.apRead(key), V2.apRead(key + '|bagues'), V2.apRead(key + '|papiers')]);
    const loc = {}; list.forEach(a => { if (a && a.id) loc['s:' + a.id] = a; }); if (bag.length) loc.bagues = bag; if (pap.length) loc.papiers = pap; const did = V2.csDocsId(x.me), dd = V2.csDocsLire(x.me); if (dd) loc[did] = dd;
    const e = await V2.wcall('/perso-etat', { s: x.s }); if (!e.ok) throw new Error(e.error || 'serveur');
    const I = e.i || {}, M = V2.csMeta(x.uid), mine = id => id.startsWith('s:') || id === 'bagues' || id === 'papiers' || id === did;
    const ids = [...new Set([...Object.keys(loc), ...Object.keys(I), ...Object.keys(M)])].filter(mine), H = {};
    for (const id of Object.keys(loc)) H[id] = await V2.csHash(JSON.stringify(loc[id]));
    const aLire = [], aEnv = [], conflit = []; let change = false;
    for (const id of ids) { const m = M[id], T = I[id], lc = m ? (H[id] || null) !== m.h : loc[id] !== undefined, sc = T !== undefined && (!m || T !== m.t);
      if (sc && !lc) { if (T < 0) { if (loc[id] !== undefined) { delete loc[id]; change = true; } M[id] = { h: null, t: T }; } else aLire.push(id); }
      else if (lc && !sc) aEnv.push(id);
      else if (lc && sc) { if (T < 0 || id.startsWith('s:') || id === did) aEnv.push(id); else { aLire.push(id); conflit.push(id); } } }
    for (let i = 0; i < aLire.length; i += 20) { const r = await V2.wcall('/perso-lire', { s: x.s, ids: aLire.slice(i, i + 20) }); if (!r.ok) throw new Error(r.error || 'lecture');
      for (const id of aLire.slice(i, i + 20)) { const d = r.r && r.r[id]; if (!d) continue; let v; try { v = JSON.parse(await V2.csDechiffre(dk, d)); } catch (er) { continue; }
        if (conflit.includes(id)) { if (id === 'bagues') { const ids2 = new Set(v.map(b => b && b.id)); v = v.concat((loc.bagues || []).filter(b => b && !ids2.has(b.id))); } else if (id === 'papiers' && (Number((loc.papiers || [])[0]?.maj) || 0) > (Number(v[0]?.maj) || 0)) v = loc.papiers; aEnv.push(id); }
        loc[id] = v; H[id] = await V2.csHash(JSON.stringify(v)); M[id] = { h: H[id], t: I[id] }; change = true; } }
    let lot = {}, taille = 0; const envoie = async () => { if (!Object.keys(lot).length) return; const r = await V2.wcall('/perso-ecrire', { s: x.s, r: lot }); if (!r.ok) throw new Error(r.error || 'envoi'); Object.entries(lot).forEach(([id, o]) => { M[id] = { h: o.del ? null : H[id], t: o.del ? -o.t : o.t }; }); V2.csMeta(x.uid, M); lot = {}; taille = 0; };
    for (const id of aEnv) { const t = Date.now(); if (loc[id] === undefined) lot[id] = { del: 1, t }; else { const d = await V2.csChiffre(dk, JSON.stringify(loc[id])); if (taille + d.length > 5e6) await envoie(); lot[id] = { d, t }; taille += d.length; }
      if (Object.keys(lot).length >= 30) await envoie(); }
    await envoie();
    if (change) { const nl = list.filter(a => a && loc['s:' + a.id] !== undefined).map(a => loc['s:' + a.id]); Object.keys(loc).filter(id => id.startsWith('s:') && !nl.some(a => 's:' + a.id === id)).forEach(id => nl.push(loc[id]));
      V2._csEcrit = true; try { await V2.apWrite(key, nl); if (loc.bagues) await V2.apWrite(key + '|bagues', loc.bagues); if (loc.papiers) await V2.apWrite(key + '|papiers', loc.papiers); } finally { V2._csEcrit = false; }
      if (JSON.stringify(loc[did]) !== JSON.stringify(dd)) V2.csDocsMettre(x.me, loc[did]);
      if (V2.ap.key === key) { V2.ap.list = nl.map(V2.apClean).filter(Boolean); if (loc.bagues) V2.ap.bag = loc.bagues; if (loc.papiers) V2.ap.pap = V2.papClean(loc.papiers[0]); V2.apHomePaint(); if (document.getElementById('v2-ap') && !V2.ap.draft && !V2.ap.bd) try { V2.apRedraw(); } catch (er) {} } }
    V2.csMeta(x.uid, M); C.etat = 'ok'; C.at = Date.now(); C.err = '';
  } catch (er) { C.etat = 'err'; C.err = String(er && er.message || er).slice(0, 80); }
  C.busy = false; V2.csBarre(); if (C.again) { C.again = false; setTimeout(V2.csSync, 1500); } };
// après chaque changement du carnet (ou des photos de documents) : envoi quelques secondes plus tard
(() => { const w0 = V2.apWrite; V2.apWrite = async (k, l) => { const r = await w0(k, l); if (!V2._csEcrit) { clearTimeout(V2._csT); V2._csT = setTimeout(V2.csSync, 3000); } return r; }; })();
(() => { let dernier = ''; setInterval(() => { try { const me = getCurrentHunter(); if (!me) return; const d = JSON.stringify(V2.csDocsLire(me) || null).length + ':' + (V2.csDocsLire(me) ? Object.keys(V2.csDocsLire(me)).join() : ''); if (dernier && d !== dernier) { clearTimeout(V2._csT); V2._csT = setTimeout(V2.csSync, 3000); } dernier = d; } catch (e) {} }, 5000); })();
(() => { const l0 = V2.apLoad; V2.apLoad = async (...a) => { const r = await l0(...a); setTimeout(V2.csSync, 1200); return r; }; })();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - (V2.CS.at || 0) > 120000) setTimeout(V2.csSync, 1500); });
window.addEventListener('online', () => setTimeout(V2.csSync, 2000));
setTimeout(() => { try { if (getCurrentHunter() && !V2.ap.ready) V2.apLoad(); else V2.csSync(); } catch (e) {} }, 6000);
// bandeau dans Mon Carnet d'Or
V2.csBarreHtml = () => { const x = V2.csCtx(), C = V2.CS, e = V2.esc;
  if (/clé refusée/.test(C.err || '')) return `<div class="cs-bar"><span>☁ Bientôt : ton carnet sur tous tes appareils (mise à jour du serveur en attente).</span></div>`;
  if (!x) return `<div class="cs-bar"><span>☁ Pour retrouver ton carnet sur tous tes appareils, connecte-toi avec ton adresse mail et ton code.</span></div>`;
  if (!V2.csDkGet(x.uid)) return `<div class="cs-bar cs-code"><span>${C.err === 'ancien' ? '☁ Ton carnet en ligne est protégé par ton <b>ancien code</b>. Tape l’ancien code, ou ouvre l’appli sur ton ancien appareil.' : C.err === 'code incorrect' ? '☁ Code incorrect. Réessaie.' : '☁ <b>Sur tous tes appareils</b> : tape ton code une fois pour retrouver ton carnet partout.'}</span><span class="cs-row"><input id="cs-code" type="password" inputmode="numeric" autocomplete="off" placeholder="Ton code"><button type="button" onclick="V2.csCodeOk()">Valider</button></span></div>`;
  const h = C.at ? new Date(C.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="cs-bar cs-on"><span>☁ Sur tous tes appareils · ${C.etat === 'cours' ? 'mise à jour…' : C.etat === 'err' ? 'pas de réseau, réessai plus tard' : h ? 'à jour à ' + h : 'activé'}</span><button type="button" onclick="V2.csSync()" aria-label="Mettre à jour">↻</button></div>`; };
V2.csBarre = () => { const b = document.getElementById('ap-box') || document.querySelector('#v2-ap .sheet'); if (!b) return; let d = document.getElementById('cs-bar'); const h = V2.csBarreHtml();
  if (!d) { d = document.createElement('div'); d.id = 'cs-bar'; b.insertBefore(d, b.firstChild); } if (d._h !== h) { const f = document.activeElement && document.activeElement.id === 'cs-code'; if (f) return; d.innerHTML = h; d._h = h; } };
V2.csCodeOk = async () => { const i = document.getElementById('cs-code'), x = V2.csCtx(); if (!i || !x || !i.value.trim()) return; const b = i.nextElementSibling; if (b) { b.disabled = true; b.textContent = '…'; }
  const ok = await V2.csCle(x.uid, false, i.value.trim()); i.blur(); V2.csBarre(); if (ok) V2.toast && V2.toast('✓ Carnet relié à tous tes appareils'); };
(() => { const d0 = V2.apDraw; V2.apDraw = (...a) => { const r = d0(...a); try { V2.csBarre(); } catch (e) {} return r; }; })();
// « Supprimer mes données » efface aussi la copie en ligne
V2.csEffacer = async () => { const m = V2.mes(); if (!m || !m.s) return; try { await V2.wcall('/perso-effacer', { s: m.s }); localStorage.removeItem('acca_cs_dk_' + m.uid); localStorage.removeItem('acca_cs_meta_' + m.uid); } catch (e) {} };

// ===== v447 : lignes de postes (dans une zone) =====
// Une ligne appartient toujours à une zone (z.lignes) ; ses postes portent ligneId et prennent sa couleur sur la carte.
V2.LG_COUL = ['#e11d48', '#2563eb', '#f59e0b', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ea580c'];
V2.lgDe = z => (z && Array.isArray(z.lignes)) ? z.lignes.filter(l => l && l.id) : [];
V2.lgTrouve = lid => { for (const z of (s.zones || [])) { const l = V2.lgDe(z).find(x => String(x.id) === String(lid)); if (l) return { z, l }; } return null; };
V2.lgCol = p => { if (!p || !p.ligneId) return ''; const t = V2.lgTrouve(p.ligneId); return t ? (t.l.coul || '#e11d48') : ''; };
V2.lgPostes = lid => (s.postes || []).filter(p => p && String(p.ligneId || '') === String(lid));
V2.lgNum = n => { const m = String(n || '').match(/(\d+)/); return m ? Number(m[1]) : 0; };
V2.lgTri = l => l.slice().sort((a, b) => V2.lgNum(a.numero) - V2.lgNum(b.numero) || String(a.numero).localeCompare(String(b.numero)));
V2.lgSave = () => { try { saveState({ immediate: true }); } catch (e) {} try { pushSharedChiefSliceNow(['zones', 'postes']); } catch (e) {} try { syncMapLayers(); } catch (e) {} try { if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render) ChiefConsole.render(); } catch (e) {} };
// dessin sur la carte (2D, repris en 3D)
V2.lgDraw = (g, z) => { V2.lgDe(z).forEach(l => { const pts = V2.lgPts(l); if (pts.length < 2) return; const c = l.coul || '#e11d48';
  L.polyline(pts, { color: '#ffffff', weight: 8, opacity: 0.75, interactive: false }).addTo(g);
  const pl = L.polyline(pts, { color: c, weight: 4.5, opacity: 0.95, interactive: isChiefAuthenticated() }).addTo(g);
  if (isChiefAuthenticated()) pl.on('click', ev => { if (activeMapToolMode) return; try { L.DomEvent.stopPropagation(ev); } catch (e) {} V2.lgMenu(l.id); });
  let bi = 0, bl = -1; for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(+pts[i + 1][0] - +pts[i][0], (+pts[i + 1][1] - +pts[i][1]) * 0.74); if (d > bl) { bl = d; bi = i; } } const mid = pts[bi], nx = pts[bi + 1]; // étiquette au milieu du plus long tronçon, loin des postes
  L.marker([(+mid[0] + +nx[0]) / 2, (+mid[1] + +nx[1]) / 2], { interactive: false, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<span class="lg-lbl" style="--lg:${E(c)}">${E(l.nom || 'Ligne')}${(() => { const ch = V2.lgChefDe(l.id); return ch ? ' · ⭐ ' + E(hnCourt(ch)) : ''; })()}</span>` }) }).addTo(g); }); };
// bandeau des outils de ligne
V2.lgBarre = html => { let b = document.getElementById('lg-bar'); if (!html) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'lg-bar'; document.body.appendChild(b); } b.innerHTML = html; };
V2.lgFin = () => { V2._lg = null; V2.lgBarre(''); try { if (V2._lgTmp) { V2._lgTmp.remove(); V2._lgTmp = null; } } catch (e) {} try { cancelActiveMapTool(); } catch (e) {} };
V2.lgCarte = z => { subTabs.territoire = 'map'; go('territoire'); setTimeout(() => { try { if (z && Array.isArray(z.pts) && z.pts.length > 2) map.fitBounds(z.pts, { padding: [40, 40] }); } catch (e) {} }, 500); };
V2.lgOutil = (mode, fn) => { try { cancelActiveMapTool(); } catch (e) {} activeMapToolMode = mode; mapToolListener = fn; map.on('click', mapToolListener); };
// 1) tracer une nouvelle ligne dans une zone
V2.lgTracer = zid => { const z = (s.zones || []).find(x => String(x.id) === String(zid)); if (!z || !isChiefAuthenticated()) return;
  V2.lgCarte(z); V2._lg = { zid: z.id, pts: [] };
  setTimeout(() => { V2._lgTmp = L.layerGroup().addTo(map);
    const peint = () => { const P = V2._lg ? V2._lg.pts : []; V2._lgTmp.clearLayers(); if (P.length > 1) L.polyline(P, { color: '#facc15', weight: 4, dashArray: '8 6', interactive: false }).addTo(V2._lgTmp); P.forEach(q => L.circleMarker(q, { radius: 5, color: '#fff', weight: 2, fillColor: '#153b2e', fillOpacity: 1, interactive: false }).addTo(V2._lgTmp)); try { V2.e3draw && V2.e3draw(true); } catch (e) {}
      V2.lgBarre(`<span>〰 <b>${E(z.nom || 'Zone')}</b> : touchez la carte pour tracer la ligne (${P.length} point${P.length > 1 ? 's' : ''})</span><span class="lg-bts"><button type="button" onclick="V2.lgRetire()"${P.length ? '' : ' disabled'}>↶ Retirer</button><button type="button" class="lg-ok" onclick="V2.lgFinTrace()"${P.length > 1 ? '' : ' disabled'}>✓ Terminer</button><button type="button" onclick="V2.lgFin()">Annuler</button></span>`); };
    V2._lg.peint = peint; V2.lgOutil('ligne', ev => { if (!V2._lg) return; V2._lg.pts.push([+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)]); peint(); }); peint(); }, 650); };
V2.lgRetire = () => { if (V2._lg && V2._lg.pts) { V2._lg.pts.pop(); V2._lg.peint && V2._lg.peint(); } };
V2.lgFinTrace = () => { const g = V2._lg; if (!g || g.pts.length < 2) return; const z = (s.zones || []).find(x => String(x.id) === String(g.zid)); if (!z) return V2.lgFin();
  const n = V2.lgDe(z).length, nom = (prompt('Nom de la ligne :', 'Ligne ' + (n + 1)) || '').trim() || 'Ligne ' + (n + 1);
  const used = new Set((s.zones || []).flatMap(V2.lgDe).map(l => l.coul)), coul = V2.LG_COUL.find(c => !used.has(c)) || V2.LG_COUL[n % V2.LG_COUL.length];
  const l = { id: 'lg_' + Date.now().toString(36), nom: nom.slice(0, 40), coul, pts: g.pts.slice() }; z.lignes = V2.lgDe(z).concat(l);
  V2.lgFin(); V2.lgSave(); V2.toast && V2.toast('✓ Ligne « ' + l.nom + ' » créée'); setTimeout(() => { if (confirm('Poser des postes sur « ' + l.nom + ' » maintenant ?')) V2.lgPoser(l.id); }, 300); };
// 2) poser des postes sur une ligne (le poste se colle sur la ligne)
V2.lgColle = (pts, ll) => { const p = map.latLngToLayerPoint(ll); let best = null, bd = Infinity;
  for (let i = 0; i < pts.length - 1; i++) { const a = map.latLngToLayerPoint(L.latLng(pts[i])), b = map.latLngToLayerPoint(L.latLng(pts[i + 1])), q = L.LineUtil.closestPointOnSegment(p, a, b), d = q.distanceTo(p); if (d < bd) { bd = d; best = q; } }
  return best ? map.layerPointToLatLng(best) : ll; };
V2.lgSuivant = () => 'Poste N°' + ((s.postes || []).reduce((m, p) => Math.max(m, V2.lgNum(p && p.numero)), 0) + 1);
V2.lgPoser = lid => { const t = V2.lgTrouve(lid); if (!t || !isChiefAuthenticated()) return; V2.lgCarte(t.z); V2._lg = { lid, n: 0 };
  setTimeout(() => { const bar = () => V2.lgBarre(`<span><i class="lg-pt" style="background:${E(t.l.coul)}"></i> <b>${E(t.l.nom)}</b> : touchez la ligne pour poser le <b>${E(V2.lgSuivant())}</b>${V2._lg && V2._lg.n ? ` · ${V2._lg.n} posé${V2._lg.n > 1 ? 's' : ''}` : ''}</span><span class="lg-bts"><button type="button" class="lg-ok" onclick="V2.lgFin()">✓ Terminé</button></span>`);
    V2.lgOutil('lignePostes', ev => { const tt = V2.lgTrouve(lid); if (!tt) return V2.lgFin(); const lp = V2.lgPts(tt.l); if (lp.length < 2) return; const ll = V2.lgColle(lp, ev.latlng);
      if (!Array.isArray(s.postes)) s.postes = []; const p = { id: 'p_' + Date.now(), numero: V2.lgSuivant(), nom: '', zoneId: tt.z.id, zoneIds: [tt.z.id], ligneId: lid, lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6) };
      if (Array.isArray(tt.l.ordre)) { const pp = map.latLngToLayerPoint(ll); let bi = lp.length - 2, bd = Infinity; for (let i = 0; i < lp.length - 1; i++) { const q = L.LineUtil.closestPointOnSegment(pp, map.latLngToLayerPoint(L.latLng(lp[i])), map.latLngToLayerPoint(L.latLng(lp[i + 1]))).distanceTo(pp); if (q < bd) { bd = q; bi = i; } } const o = V2.lgOrdre(tt.l); o.splice(bi + 1, 0, p.id); tt.l.ordre = o; }
      s.postes.push(p); try { posteAutoZones(p); } catch (e) {} if (!posteZones(p).map(String).includes(String(tt.z.id))) { p.zoneIds = [tt.z.id].concat((p.zoneIds || []).filter(x => String(x) !== String(tt.z.id))).slice(0, 2); p.zoneId = tt.z.id; }
      V2._lg.n++; V2.lgSave(); bar(); try { V2.e3draw && V2.e3draw(true); } catch (e) {} }); bar(); }, 650); };
// 3) menu d'une ligne
V2.lgMenu = lid => { const t = V2.lgTrouve(lid); if (!t) return; let m = document.getElementById('lg-menu'); if (!m) { m = document.createElement('div'); m.id = 'lg-menu'; document.body.appendChild(m); }
  const n = V2.lgPostes(lid).length;
  m.innerHTML = `<div class="lg-sheet" role="dialog" aria-label="Ligne"><div class="lg-tt"><i class="lg-pt" style="background:${E(t.l.coul)}"></i><b>${E(t.l.nom)}</b><span>${E(t.z.nom || '')} · ${n} poste${n > 1 ? 's' : ''}</span></div>
    <button type="button" class="lg-big" onclick="V2.lgMenuFerme();V2.lgFiche('${E(t.z.id)}','${E(lid)}')">☑ Choisir les postes de la ligne</button>
    <button type="button" onclick="V2.lgMenuFerme();V2.lgPoser('${E(lid)}')">＋ Poser un nouveau poste sur la ligne</button>
    <button type="button" onclick="V2.lgRenommer('${E(lid)}')">✏ Renommer</button>
    <div class="lg-cols">${V2.LG_COUL.map(c => `<button type="button" aria-label="Couleur" class="${c === t.l.coul ? 'on' : ''}" style="background:${c}" onclick="V2.lgCouleur('${E(lid)}','${c}')"></button>`).join('')}</div>
    <button type="button" class="lg-del" onclick="V2.lgSuppr('${E(lid)}')">🗑 Supprimer la ligne</button><button type="button" onclick="V2.lgMenuFerme()">Fermer</button></div>`;
  m.onclick = e => { if (e.target === m) V2.lgMenuFerme(); }; };
V2.lgMenuFerme = () => { const m = document.getElementById('lg-menu'); if (m) m.remove(); };
V2.lgRenommer = lid => { const t = V2.lgTrouve(lid); if (!t) return; const v = (prompt('Nouveau nom de la ligne :', t.l.nom || '') || '').trim(); if (!v) return; t.l.nom = v.slice(0, 40); V2.lgSave(); if (document.getElementById('lg-menu')) V2.lgMenu(lid); };
V2.lgCouleur = (lid, c) => { const t = V2.lgTrouve(lid); if (!t) return; t.l.coul = c; V2.lgSave(); if (document.getElementById('lg-menu')) V2.lgMenu(lid); };
V2.lgSuppr = lid => { const t = V2.lgTrouve(lid); if (!t) return; const n = V2.lgPostes(lid).length;
  if (!confirm('Supprimer la ligne « ' + t.l.nom + ' » ?' + (n ? '\nSes ' + n + ' poste(s) restent dans la zone, sans ligne.' : ''))) return;
  t.z.lignes = V2.lgDe(t.z).filter(l => String(l.id) !== String(lid)); V2.lgPostes(lid).forEach(p => { delete p.ligneId; }); V2.lgMenuFerme(); V2.lgSave(); };
V2.lgPosteLigne = (pid, lid) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)); if (!p) return; if (lid) p.ligneId = lid; else delete p.ligneId; V2.lgSave(); };
// listes : postes rangés par ligne (menus déroulants), puis « Sans ligne »
V2.lgSd = () => { try { return (((s.battues || {})[D] || {}).sessions || {})[SESS] || {}; } catch (e) { return {}; } };
V2.lgChefDe = lid => { const hid = ((V2.lgSd().chefsLigne) || {})[lid]; return hid ? (s.hunters || []).find(h => String(h.id) === String(hid)) || null : null; };
V2.lgChefSet = (lid, hid) => { if (!isChiefAuthenticated()) return; const sd = chiefEnsureSessionObj(); sd.chefsLigne = { ...(sd.chefsLigne || {}) }; if (hid) sd.chefsLigne[lid] = String(hid); else delete sd.chefsLigne[lid]; sd._asUpdatedAt = Date.now(); try { persistLocalStateNow(); } catch (e) {}
  try { saveState({ immediate: true }); } catch (e) {} try { pushSharedChiefSliceNow(['battues']); } catch (e) {} try { syncMapLayers(); } catch (e) {} try { ChiefConsole.render(); } catch (e) {} };
V2.lgChefSel = lid => { const cur = V2.lgChefDe(lid); let l = []; try { l = (s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS)); } catch (e) {} if (!l.length) l = (s.hunters || []).filter(h => h && !h.isGuest);
  if (cur && !l.some(h => String(h.id) === String(cur.id))) l = [cur].concat(l);
  return `<label class="lg-chef"><span>⭐ Chef de ligne</span><select class="in !py-1 !px-2 text-xs font-bold" onchange="V2.lgChefSet('${E(lid)}',this.value)"><option value="">— Aucun —</option>${l.map(h => `<option value="${E(h.id)}" ${cur && String(cur.id) === String(h.id) ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}</select></label>`; };
V2.lgGroup = (posts, gridCls, fn, wrapCls, mode) => { const L0 = posts || [], lids = [...new Set(L0.map(p => p && p.ligneId).filter(Boolean))].filter(id => V2.lgTrouve(id));
  if (!lids.length) return `<div class="${gridCls} ${wrapCls || ''}">${L0.map(fn).join('')}</div>`;
  const gr = lids.map(id => { const t = V2.lgTrouve(id), ps = V2.lgTri(L0.filter(p => String(p.ligneId) === String(id))); return { t, ps }; }).sort((a, b) => String(a.t.l.nom).localeCompare(String(b.t.l.nom), 'fr', { numeric: true }));
  const sans = L0.filter(p => !p.ligneId || !lids.includes(p.ligneId));
  return `<div class="lg-groups ${wrapCls || ''}">${gr.map(({ t, ps }) => { const ch = V2.lgChefDe(t.l.id); return `<details class="lg-grp" open style="--lg:${E(t.l.coul)}"><summary><i class="lg-pt"></i><b>${E(t.l.nom)}</b>${ch ? `<em class="lg-chefn">⭐ ${E(hn(ch))}</em>` : ''}<span>${ps.length} poste${ps.length > 1 ? 's' : ''}</span></summary>${mode === 'chef' ? V2.lgChefSel(t.l.id) : ''}<div class="${gridCls}">${ps.map(fn).join('')}</div></details>`; }).join('')}${sans.length ? `<details class="lg-grp lg-sans" open><summary><i class="lg-pt"></i><b>Sans ligne</b><span>${sans.length} poste${sans.length > 1 ? 's' : ''}</span></summary><div class="${gridCls}">${sans.map(fn).join('')}</div></details>` : ''}</div>`; };
// bloc « Lignes de postes » dans la fiche d'une zone
V2.lgZoneHtml = z => { if (!z || (z.type && z.type !== 'battue' && z.type !== 'limite')) return ''; const ls = V2.lgDe(z);
  return `<div class="lg-zone"><div class="lg-zh"><span>〰 Lignes de postes${ls.length ? ' (' + ls.length + ')' : ''}</span><button type="button" onclick="V2.lgFiche('${E(z.id)}')" class="btn btn-soft text-[11px] py-1 px-2">＋ Créer une ligne</button></div>
    ${ls.map(l => { const ps = V2.lgTri(V2.lgPostes(l.id)); return `<details class="lg-grp" open style="--lg:${E(l.coul)}"><summary><i class="lg-pt"></i><b>${E(l.nom)}</b><span>${ps.length} poste${ps.length > 1 ? 's' : ''}</span></summary>
      <div class="lg-acts"><button type="button" onclick="V2.lgFiche('${E(z.id)}','${E(l.id)}')" class="btn text-[11px] py-1 px-2">☑ Postes</button><button type="button" onclick="V2.lgRenommer('${E(l.id)}')" class="btn btn-soft text-[11px] py-1 px-2">✏ Renommer</button><button type="button" onclick="V2.lgMenu('${E(l.id)}')" class="btn btn-soft text-[11px] py-1 px-2">🎨 Couleur</button><button type="button" onclick="V2.lgSuppr('${E(l.id)}')" class="btn btn-danger text-[11px] py-1 px-2">🗑 Supprimer</button></div>
      <div class="lg-chips">${ps.map(p => `<span>${E(posteCourt(p.numero))}</span>`).join('') || '<em>Aucun poste : touche « ☑ Postes ».</em>'}</div></details>`; }).join('')}</div>`; };
// export GPX : les lignes partent avec leur zone
(() => { const g0 = V2.gpxFaire; V2.gpxFaire = (zones, avec) => { let x = g0(zones, avec); try { const e = V2.gpxEsc, add = zones.flatMap(z => V2.lgDe(z).map(l => `  <trk>\n    <name>${e(l.nom || 'Ligne')}</name>\n    <type>Ligne de postes · ${e(z.nom || '')}</type>\n    <trkseg>\n${V2.lgPts(l).map(q => `      <trkpt lat="${(+q[0]).toFixed(6)}" lon="${(+q[1]).toFixed(6)}"></trkpt>`).join('\n')}\n    </trkseg>\n  </trk>\n`)).join(''); x = x.replace('</gpx>', add + '</gpx>'); } catch (er) {} return x; }; })();
V2.lgSelHtml = p => { const ls = posteZones(p).flatMap(id => V2.lgDe((s.zones || []).find(z => String(z.id) === String(id)))); if (!ls.length) return '';
  return `<div class="flex items-center gap-1.5"><span class="text-[11px] font-bold text-[#4B5B54]">Ligne</span><select class="in text-xs py-1 flex-1" onchange="V2.lgPosteLigne('${E(p.id)}',this.value)"><option value="">— Sans ligne —</option>${ls.map(l => `<option value="${E(l.id)}" ${String(p.ligneId || '') === String(l.id) ? 'selected' : ''}>${E(l.nom)}</option>`).join('')}</select></div>`; };

// ===== v449 : limite permanente — ses lignes et ses postes s'affichent toujours, sans activer de zone =====
V2.zlimDans = (p, z) => { const r = Array.isArray(z && z.pts) ? z.pts : [], lat = +p.lat, lng = +p.lng; if (r.length < 3 || !isFinite(lat) || !isFinite(lng)) return false; let inn = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const yi = +r[i][0], xi = +r[i][1], yj = +r[j][0], xj = +r[j][1]; if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi)) inn = !inn; } return inn; };
V2.zlimLie = p => { if (!p) return null; const ls = (s.zones || []).filter(z => z && z.type === 'limite'); if (!ls.length) return null; const ids = posteZones(p).map(String);
  return ls.find(z => ids.includes(String(z.id)) || (p.ligneId && V2.lgDe(z).some(l => String(l.id) === String(p.ligneId))) || V2.zlimDans(p, z)) || null; };
V2.zlimPostes = (g, deja, gz) => { const lims = (s.zones || []).filter(z => z && z.type === 'limite'); if (!lims.length) return;
  lims.forEach(z => { try { V2.lgDraw(gz || g, z); } catch (e) {} });
  let sd = {}; try { sd = getSessionData(D, SESS) || {}; } catch (e) {}
  const _pf = (typeof hunterPrefs !== 'undefined' && hunterPrefs.mapPostFreeColor) || s.mapPostFreeColor || '#16a34a', _pb = (typeof hunterPrefs !== 'undefined' && hunterPrefs.mapPostBusyColor) || s.mapPostBusyColor || '#ea580c', _pm = (typeof hunterPrefs !== 'undefined' && hunterPrefs.mapMyPostColor) || s.mapMyPostColor || '#0f766e';
  (s.postes || []).forEach(p => { if (!p || deja.has(String(p.id)) || !isFinite(+p.lat) || !isFinite(+p.lng) || !V2.zlimLie(p)) return;
    const hid = (sd.as || {})[p.id], h = hid ? (s.hunters || []).find(x => String(x.id) === String(hid)) : null, moi = hid && typeof loggedHunterId !== 'undefined' && String(hid) === String(loggedHunterId);
    const col = moi ? _pm : (h ? _pb : (V2.lgCol(p) || _pf));
    const mk = L.marker([+p.lat, +p.lng], { icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: pmxHtml({ col, cls: moi ? '' : V2.npCls(p, sd), small: true, style: V2.lgSelStyle ? V2.lgSelStyle(p) : '', label: E(posteCourt(p.numero || p.nom || '')) + (moi ? ' · MOI' : ''), img: h ? ((V2.persoFig && V2.persoFig(h.id)) || MAP_IMG.poste) : MAP_IMG.mirador, sub: h ? E(hnCourt(h)) : '' }) }) });
    mk.on('click', () => { if (window._lgRelier) { V2.lgPick(p.id); return; } try { if (isChiefAuthenticated()) chiefEditPostModal(p.id); else openPostInfoModal(p.id); } catch (e) {} }); mk.addTo(g); deja.add(String(p.id)); }); };

// ===== v451 : une ligne se crée en reliant des postes existants (sur la carte, ou en les cochant) =====
V2.lgOrdre = l => { const ids = new Set((s.postes || []).map(p => String(p && p.id))); return (Array.isArray(l.ordre) ? l.ordre : []).map(String).filter(id => ids.has(id)); };
V2.lgPts = l => { if (Array.isArray(l.ordre)) return V2.lgOrdre(l).map(id => (s.postes || []).find(p => String(p.id) === id)).filter(p => p && isFinite(+p.lat) && isFinite(+p.lng)).map(p => [+p.lat, +p.lng]);
  return (l.pts || []).filter(q => q && isFinite(+q[0]) && isFinite(+q[1])); };
V2.lgZoneDe = p => { if (!p) return null; const ids = posteZones(p).map(String); return (s.zones || []).find(z => ids.includes(String(z.id)) && (!z.type || z.type === 'battue')) || V2.zlimLie(p) || (s.zones || []).find(z => ids.includes(String(z.id))) || null; };
// enregistre une ligne à partir d'une liste ordonnée de postes
V2.lgDepuis = (zid, ids, nom, lid) => { const z = (s.zones || []).find(x => String(x.id) === String(zid)); if (!z || ids.length < 2) return null;
  let l = lid ? V2.lgDe(z).find(x => String(x.id) === String(lid)) : null;
  if (!l) { const n = V2.lgDe(z).length, used = new Set((s.zones || []).flatMap(V2.lgDe).map(x => x.coul)); l = { id: 'lg_' + Date.now().toString(36), nom: (nom || 'Ligne ' + (n + 1)).slice(0, 40), coul: V2.LG_COUL.find(c => !used.has(c)) || V2.LG_COUL[n % V2.LG_COUL.length] }; z.lignes = V2.lgDe(z).concat(l); }
  else if (nom) l.nom = nom.slice(0, 40);
  l.ordre = ids.map(String); delete l.pts;
  (s.postes || []).forEach(p => { if (!p) return; const dedans = l.ordre.includes(String(p.id)); if (dedans) { if (p.ligneId && String(p.ligneId) !== String(l.id)) { const o = V2.lgTrouve(p.ligneId); if (o && Array.isArray(o.l.ordre)) o.l.ordre = o.l.ordre.filter(x => String(x) !== String(p.id)); } p.ligneId = l.id; } else if (String(p.ligneId || '') === String(l.id)) delete p.ligneId; });
  V2.lgSave(); return l; };
// 1) sur la carte : toucher les postes dans l'ordre
V2.lgSelStyle = p => { const r = window._lgRelier; if (!r) return ''; const i = r.ids.indexOf(String(p.id)); return i < 0 ? 'opacity:.75' : 'outline:3px solid #facc15;border-radius:14px;box-shadow:0 0 0 4px rgba(250,204,21,.4)'; };
V2.lgRelier = (zid, lid) => { if (!isChiefAuthenticated()) return; const z = zid ? (s.zones || []).find(x => String(x.id) === String(zid)) : null;
  const t = lid ? V2.lgTrouve(lid) : null; V2.lgFicheFerme(); try { cancelActiveMapTool(); } catch (e) {}
  window._lgRelier = { zid: z ? z.id : '', lid: lid || '', ids: t ? V2.lgOrdre(t.l) : [] }; activeMapToolMode = 'lgRelier';
  if (z) { try { if (typeof ChiefConsole !== 'undefined' && (!getSessionData(D, SESS).zoneId)) {} } catch (e) {} }
  V2.lgCarte(z); setTimeout(() => { V2._lgTmp = V2._lgTmp || L.layerGroup().addTo(map); V2.lgRelierPeint(); }, 650); };
V2.lgRelierPeint = () => { const r = window._lgRelier; if (!r) return; const P = r.ids.map(id => (s.postes || []).find(p => String(p.id) === id)).filter(Boolean);
  try { V2._lgTmp.clearLayers(); if (P.length > 1) L.polyline(P.map(p => [+p.lat, +p.lng]), { color: '#facc15', weight: 4, dashArray: '8 6', interactive: false }).addTo(V2._lgTmp); } catch (e) {}
  try { syncMapLayers(); } catch (e) {} try { V2.e3draw && V2.e3draw(true); } catch (e) {}
  V2.lgBarre(`<span>〰 Touchez les postes <b>dans l’ordre</b> pour les relier${P.length ? ' : ' + P.map(p => E(posteCourt(p.numero))).join(' → ') : ''}</span><span class="lg-bts"><button type="button" onclick="V2.lgRelierRetire()"${P.length ? '' : ' disabled'}>↶</button><button type="button" class="lg-ok" onclick="V2.lgRelierOk()"${P.length > 1 ? '' : ' disabled'}>✓ ${r.lid ? 'Enregistrer' : 'Créer la ligne'}</button><button type="button" onclick="V2.lgRelierFin()">Annuler</button></span>`); };
V2.lgPick = pid => { const r = window._lgRelier; if (!r) return; pid = String(pid); const i = r.ids.indexOf(pid); if (i >= 0) r.ids.splice(i, 1); else r.ids.push(pid); V2.lgRelierPeint(); };
V2.lgRelierRetire = () => { const r = window._lgRelier; if (r) { r.ids.pop(); V2.lgRelierPeint(); } };
V2.lgRelierFin = () => { window._lgRelier = null; V2.lgFin(); try { syncMapLayers(); } catch (e) {} };
V2.lgRelierOk = () => { const r = window._lgRelier; if (!r || r.ids.length < 2) return; const p0 = (s.postes || []).find(p => String(p.id) === r.ids[0]); const z = r.zid ? (s.zones || []).find(x => String(x.id) === String(r.zid)) : V2.lgZoneDe(p0);
  if (!z) { alert('Ces postes ne sont dans aucune zone : rattache-les d’abord à une zone.'); return; }
  let nom = ''; if (!r.lid) { nom = (prompt('Nom de la ligne :', 'Ligne ' + (V2.lgDe(z).length + 1)) || '').trim(); if (!nom) return; }
  const ids = r.ids.slice(), lid = r.lid; V2.lgRelierFin(); const l = V2.lgDepuis(z.id, ids, nom, lid); if (l) V2.toast && V2.toast('✓ Ligne « ' + l.nom + ' » : ' + ids.length + ' postes reliés'); };
// 2) dans Zones et postes : cocher les postes
V2.lgFicheFerme = () => { const m = document.getElementById('lg-fiche'); if (m) m.remove(); };
V2.lgFiche = (zid, lid) => { const z = (s.zones || []).find(x => String(x.id) === String(zid)); if (!z || !isChiefAuthenticated()) return; const t = lid ? V2.lgTrouve(lid) : null;
  const ps = V2.lgTri((s.postes || []).filter(p => p && (posteZones(p).map(String).includes(String(z.id)) || (z.type === 'limite' && V2.zlimLie(p) && String(V2.zlimLie(p).id) === String(z.id)) || (t && String(p.ligneId) === String(lid)))));
  const on = new Set(t ? V2.lgOrdre(t.l) : []); let m = document.getElementById('lg-fiche'); if (!m) { m = document.createElement('div'); m.id = 'lg-fiche'; m.className = 'lg-modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="lg-sheet"><div class="lg-tt"><b>${t ? 'Postes de « ' + E(t.l.nom) + ' »' : 'Nouvelle ligne de postes'}</b><span>${E(z.nom || '')} · coche les postes à relier (dans l’ordre des numéros), ou choisis-les sur la carte dans l’ordre voulu.</span></div>
    ${t ? '' : `<input id="lg-nom" class="in" placeholder="Nom de la ligne (ex. Ligne du Col)" value="${E('Ligne ' + (V2.lgDe(z).length + 1))}">`}
    <div class="lg-liste">${ps.map(p => { const o = p.ligneId && (!t || String(p.ligneId) !== String(lid)) ? V2.lgTrouve(p.ligneId) : null; return `<label class="lg-ck"><input type="checkbox" value="${E(p.id)}" ${on.has(String(p.id)) ? 'checked' : ''}><b>${E(posteCourt(p.numero))}</b>${p.nom ? `<span>${E(p.nom)}</span>` : ''}${o ? `<em>déjà sur ${E(o.l.nom)}</em>` : ''}</label>`; }).join('') || '<div class="text-xs text-slate-500 p-2">Aucun poste dans cette zone : place d’abord des postes sur la carte.</div>'}</div>
    <button type="button" class="lg-big" onclick="V2.lgFicheOk('${E(z.id)}','${E(lid || '')}')">✓ ${t ? 'Enregistrer' : 'Créer la ligne avec les postes cochés'}</button>
    <button type="button" onclick="V2.lgRelier('${E(z.id)}','${E(lid || '')}')">🗺 Choisir les postes sur la carte</button><button type="button" onclick="V2.lgFicheFerme()">Fermer</button></div>`;
  m.onclick = e => { if (e.target === m) V2.lgFicheFerme(); }; };
V2.lgFicheOk = (zid, lid) => { const m = document.getElementById('lg-fiche'); if (!m) return; const coches = [...m.querySelectorAll('.lg-ck input:checked')].map(i => i.value);
  if (coches.length < 2) { alert('Coche au moins 2 postes pour faire une ligne.'); return; }
  const t = lid ? V2.lgTrouve(lid) : null; let ids = coches;
  if (t) { const avant = V2.lgOrdre(t.l); ids = avant.filter(id => coches.includes(id)).concat(coches.filter(id => !avant.includes(id))); } // on garde l'ordre déjà choisi
  const nom = t ? '' : ((document.getElementById('lg-nom') || {}).value || '').trim();
  V2.lgFicheFerme(); const l = V2.lgDepuis(zid, ids, nom, lid); if (l) V2.toast && V2.toast('✓ Ligne « ' + l.nom + ' » : ' + ids.length + ' postes'); };

