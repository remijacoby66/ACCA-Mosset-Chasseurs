// ===== v285 : mise en route à la première connexion (chasseur / chef), une seule fois par téléphone =====
V2.onbWasLogin = false;
V2.onbSlides = role => {
  const me = V2.me(), pre = me && (me.prenom || hn(me)) ? ' ' + V2.esc(me.prenom || hn(me)) : '';
  const notif = { ic: '🔔', t: 'Active les notifications', p: role === 'chef' ? 'Tu seras prévenu des tirs déclarés et des demandes d’inscription. Tes alertes (STOP TIR, traque) partent chez les chasseurs qui les ont activées.' : 'C’est indispensable : le chef t’envoie ton poste et les alertes de sécurité (STOP TIR, début et fin de traque), même téléphone verrouillé.', notif: true };
  const inst = (V2.isApp && !V2.isApp()) ? [{ ic: '📱', t: 'Installe l’application', p: V2.isIos && V2.isIos() ? 'Dans Safari, touche <b>Partager</b> puis <b>« Sur l’écran d’accueil »</b>. Ensuite, ouvre toujours Carnet d’Or depuis son icône : c’est plus rapide et ça marche sans réseau.' : 'Touche <b>« Installer »</b> dans le bandeau en haut (ou menu ⋮ › <b>Installer l’application</b>). Ensuite, ouvre toujours Carnet d’Or depuis son icône.' }] : [];
  if (role === 'chef') return [
    { ic: '🦌', t: 'Bienvenue' + pre, p: 'Voici ton espace chef de battue. Trois minutes pour la mise en route, le reste se découvre en l’utilisant.' },
    ...inst, notif,
    { ic: '🗺', t: 'Avant la saison', p: '<b>Carte</b> (sur l’accueil) : dessine tes zones de battue et place les postes.<br><b>Équipe</b> : ajoute les chasseurs et accepte les demandes d’inscription (en haut de la liste).<br><b>Plan de chasse</b> (sur l’accueil) : entre les bagues de ton plan de chasse.' },
    { ic: '📋', t: 'Le jour de chasse', p: 'Ouvre le <b>Carnet</b> : choisis la zone, pointe les présents, affecte les postes, envoie les consignes à signer, puis touche <b>Enregistrer &amp; publier</b>. Chacun reçoit son poste.' },
    { ic: '🎖', t: 'Pendant la battue', p: 'Le bouton <b>Poste de commandement</b> (« Commandement », sur l’accueil), envoie STOP TIR, début et fin de traque, et montre qui a reçu. À la fin : vérifie les prélèvements et <b>clôture la battue</b>.' }
  ];
  return [
    { ic: '🦌', t: 'Bienvenue' + pre, p: 'Voici Carnet d’Or, l’application de battue de ton ACCA. Trois minutes pour la mise en route, le reste se découvre en l’utilisant.' },
    ...inst, notif,
    { ic: '✋', t: 'Le jour de chasse', p: 'Sur l’accueil, deux gestes en arrivant :<br><b>1.</b> Touche <b>Présent</b>.<br><b>2.</b> Touche <b>Signer les consignes</b>, lis-les et signe.' },
    { ic: '🎯', t: 'Ton poste et tes tirs', p: 'Quand le chef publie la battue, ton poste apparaît sur l’accueil et sur la <b>Carte</b>. Si tu tires, touche <b>Déclarer un tir</b> : le chef le reçoit aussitôt.' },
    { ic: '🏔️', t: 'Pas de réseau là-haut ?', p: 'Pas grave : ta présence, ta signature et tes tirs partent dès que le téléphone capte. Pense à télécharger la carte avant de monter, en wifi&nbsp;: <b>Réglages › Carte hors réseau</b>.' }
  ];
};
V2.onbShow = role => {
  const key = 'cdo_onb_v1_' + role, sl = V2.onbSlides(role); let i = 0, seq = 0;
  const done = () => { try { localStorage.setItem(key, String(Date.now())); } catch (e) {} const o = document.getElementById('cdo-onb'); if (o) o.remove(); };
  const o = document.createElement('div'); o.id = 'cdo-onb';
  o.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(9,28,21,.72);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;padding:16px 14px calc(18px + env(safe-area-inset-bottom,0px));font-family:inherit';
  const draw = async () => {
    const tk = ++seq, x = sl[i], last = i === sl.length - 1;
    let nb = '';
    if (x.notif) { let on = false; try { on = await V2.pushIsOn(); } catch (e) {} if (tk !== seq) return; nb = on ? '<div style="margin-top:14px;padding:12px;border-radius:14px;background:#DCFCE7;color:#14532D;font-weight:800;text-align:center">✓ Notifications activées sur ce téléphone</div>' : '<button type="button" data-onb="notif" style="margin-top:14px;width:100%;min-height:52px;border:0;border-radius:14px;background:#C2410C;color:#fff;font-weight:800;font-size:16px">🔔 Activer les notifications</button>'; }
    o.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Mise en route" style="width:100%;max-width:440px;background:#F6F2E8;color:#13251E;border-radius:26px;padding:22px 20px 18px;box-shadow:0 18px 50px rgba(0,0,0,.35)">
      <div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#235946">Mise en route · ${i + 1}/${sl.length}</span>${last ? '' : '<button type="button" data-onb="skip" style="border:0;background:transparent;color:#4B5B54;font-weight:800;font-size:14px;min-height:44px;padding:0 4px">Passer</button>'}</div>
      <div style="width:64px;height:64px;border-radius:20px;background:#153B2E;display:flex;align-items:center;justify-content:center;font-size:32px;margin:8px 0 12px" aria-hidden="true">${x.ic}</div>
      <div class="font-display" style="font-size:24px;font-weight:800;line-height:1.15;color:#153B2E">${x.t}</div>
      <div style="font-size:15.5px;line-height:1.5;margin-top:8px;color:#26372F">${x.p}</div>${nb}
      <div style="display:flex;align-items:center;gap:10px;margin-top:18px">
        <div style="display:flex;gap:6px;flex:1">${sl.map((_, k) => `<span style="width:${k === i ? 20 : 8}px;height:8px;border-radius:4px;background:${k === i ? '#153B2E' : '#D9D1C1'}"></span>`).join('')}</div>
        ${i ? '<button type="button" data-onb="prev" style="min-height:48px;padding:0 16px;border:1px solid #D9D1C1;border-radius:14px;background:#fff;color:#153B2E;font-weight:800;font-size:15px">Retour</button>' : ''}
        <button type="button" data-onb="next" style="min-height:48px;padding:0 20px;border:0;border-radius:14px;background:#153B2E;color:#fff;font-weight:800;font-size:15px">${last ? 'C’est parti' : 'Suivant'}</button>
      </div></div>`;
  };
  o.addEventListener('click', async e => {
    const b = e.target.closest('[data-onb]'); if (!b) return; const a = b.dataset.onb;
    if (a === 'skip') return done();
    if (a === 'next') { if (i >= sl.length - 1) return done(); i++; return draw(); }
    if (a === 'prev') { if (i > 0) i--; return draw(); }
    if (a === 'notif') { b.disabled = true; b.textContent = 'Activation…'; try { await V2.pushEnable(); } catch (x) {} draw(); }
  });
  document.body.appendChild(o); draw();
};
V2.onbCheck = () => {
  try {
    if (document.getElementById('cdo-onb')) return;
    const vis = el => el && getComputedStyle(el).display !== 'none' && !el.classList.contains('hidden');
    if (vis(document.getElementById('login-screen'))) { V2.onbWasLogin = true; return; }
    if (vis(document.getElementById('v2-lock'))) return;
    let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
    const role = chief ? 'chef' : (V2.me() ? 'chasseur' : null); if (!role) return;
    const key = 'cdo_onb_v1_' + role; if (localStorage.getItem(key)) return;
    // déjà connecté avant cette version (pas passé par l'écran de connexion) : pas de mise en route
    if (!V2.onbWasLogin) { localStorage.setItem(key, 'deja'); return; }
    V2.onbShow(role);
  } catch (e) {}
};
setInterval(V2.onbCheck, 4000);
setInterval(() => { V2.seenPing(); V2.seenPaint(); }, 10000);



// v367 : tracé de zone guidé — panneau replié, zone refermée et coloriée en direct, points déplaçables, vrai « annuler », superficie
V2.zd = { pts: [], lg: null, poly: null, mk: [] };
V2.zdCol = () => { const c = document.getElementById('mt-z-col'); return (c && c.value) || '#16a34a'; };
V2.zdHa = pts => { if (!pts || pts.length < 3) return 0; const R = 6378137, la0 = pts.reduce((a, p) => a + p[0], 0) / pts.length * Math.PI / 180; const xy = pts.map(p => [p[1] * Math.PI / 180 * R * Math.cos(la0), p[0] * Math.PI / 180 * R]); let a = 0; for (let i = 0; i < xy.length; i++) { const [x1, y1] = xy[i], [x2, y2] = xy[(i + 1) % xy.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a) / 2 / 10000; };
V2.zdStart = () => {
  V2.zdStop(); V2.zd.pts = []; V2.zd.lg = L.layerGroup().addTo(map); document.body.classList.add('zone-drawing');
  let b = document.getElementById('zd-bar'); if (!b) { b = document.createElement('div'); b.id = 'zd-bar'; const host = document.getElementById('ter-panel-map') || document.body; host.appendChild(b); }
  V2.zdBar();
};
V2.zdStop = () => { try { if (V2.zd.lg) map.removeLayer(V2.zd.lg); } catch (e) {} V2.zd.lg = null; V2.zd.poly = null; V2.zd.mk = []; V2.zd.pts = []; document.body.classList.remove('zone-drawing'); const b = document.getElementById('zd-bar'); if (b) b.remove(); };
V2.zdBar = (etape) => { const b = document.getElementById('zd-bar'); if (!b) return; const n = V2.zd.pts.length, ha = V2.zdHa(V2.zd.pts);
  if (etape === 'nom') {
    const cols = [['#16a34a', 'Vert'], ['#dc2626', 'Rouge'], ['#2563eb', 'Bleu'], ['#eab308', 'Jaune'], ['#ea580c', 'Orange']], cur = V2.zdCol(), nom = (document.getElementById('mt-z-nom') || {}).value || '';
    b.innerHTML = `<div class="zd-t">Nommer la zone · ${ha >= 1 ? Math.round(ha) : ha.toFixed(1)} ha</div><input id="zd-nom" class="in" placeholder="Nom de la zone (ex. Le Callau)" value="${V2.esc(nom)}"><div class="zd-types">${Object.entries(V2.ZTYPE).map(([k, l]) => `<button type="button" onclick="V2._zdType='${k}';V2.zdBar('nom')" class="${(V2._zdType || 'battue') === k ? 'on' : ''}">${k === 'nontir' ? '⛔ ' : k === 'reserve' ? '🛡 ' : ''}${l}</button>`).join('')}</div><div class="zd-cols">${cols.map(([c, l]) => `<button type="button" aria-label="${l}" onclick="V2.zdSetCol('${c}')" style="background:${c}" class="${c === cur ? 'on' : ''}"></button>`).join('')}</div><div class="zd-row"><button type="button" class="zd-b2" onclick="V2.zdBar()">← Retour au tracé</button><button type="button" class="zd-ok" onclick="V2.zdSave()">✓ Enregistrer la zone</button></div>`;
    setTimeout(() => { const i = document.getElementById('zd-nom'); if (i && !i.value) i.focus(); }, 50); return; }
  b.innerHTML = `<div class="zd-t">${n < 3 ? `Touchez la carte pour poser les points de la zone (${n}/3 minimum)` : `${n} points · ${ha >= 1 ? Math.round(ha) : ha.toFixed(1)} ha · touchez le 1er point ou « Terminer »`}</div><div class="zd-hint">Glissez un point pour le déplacer.</div><div class="zd-row"><button type="button" class="zd-b2" onclick="cancelActiveMapTool()">✕ Quitter</button><button type="button" class="zd-b2" ${n ? '' : 'disabled'} onclick="V2.zdUndo()">↶ Annuler point</button><button type="button" class="zd-ok" ${n >= 3 ? '' : 'disabled'} onclick="V2.zdBar('nom')">Terminer</button></div>`; };
V2.zdSetCol = c => { const s0 = document.getElementById('mt-z-col'); if (s0) s0.value = c; const nm = document.getElementById('zd-nom'), v = nm ? nm.value : ''; const mn = document.getElementById('mt-z-nom'); if (mn) mn.value = v; V2.zdDraw(); V2.zdBar('nom'); };
V2.zdAdd = pt => { if (!V2.zd.lg) return; if (V2.zd.pts.length >= 3) { const p0 = map.latLngToContainerPoint(V2.zd.pts[0]), p1 = map.latLngToContainerPoint(pt); if (p0.distanceTo(p1) < 22) { V2.zdBar('nom'); return; } } V2.zd.pts.push(pt); V2.zdDraw(); V2.zdBar(); };
V2.zdUndo = () => { V2.zd.pts.pop(); V2.zdDraw(); V2.zdBar(); };
V2.zdShape = () => { const col = V2.zdCol(), P = V2.zd.pts; if (V2.zd.poly) { V2.zd.lg.removeLayer(V2.zd.poly); V2.zd.poly = null; } if (P.length >= 3) V2.zd.poly = L.polygon(P, { color: col, weight: 3, fillColor: col, fillOpacity: .22, interactive: false }); else if (P.length === 2) V2.zd.poly = L.polyline(P, { color: col, weight: 3, dashArray: '6 5', interactive: false }); if (V2.zd.poly) V2.zd.poly.addTo(V2.zd.lg); };
V2.zdDraw = () => { if (!V2.zd.lg) return; V2.zd.lg.clearLayers(); V2.zd.poly = null; V2.zdShape(); const col = V2.zdCol();
  V2.zd.mk = V2.zd.pts.map((p, i) => { const m = L.marker(p, { draggable: true, icon: L.divIcon({ className: 'zd-pt' + (i === 0 && V2.zd.pts.length >= 3 ? ' zd-first' : ''), html: `<span style="background:${col}">${i === 0 && V2.zd.pts.length >= 3 ? '✓' : ''}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }), zIndexOffset: 2000 }).addTo(V2.zd.lg);
    m.on('drag', e => { const ll = e.target.getLatLng(); V2.zd.pts[i] = [+ll.lat.toFixed(6), +ll.lng.toFixed(6)]; V2.zdShape(); });
    m.on('dragend', () => { V2.zdDraw(); V2.zdBar(); });
    m.on('click', ev => { L.DomEvent.stopPropagation(ev); if (i === 0 && V2.zd.pts.length >= 3) V2.zdBar('nom'); });
    return m; }); };
V2.zdSave = () => { const nm = document.getElementById('zd-nom'), mn = document.getElementById('mt-z-nom'); if (mn && nm) mn.value = nm.value; const ty = V2._zdType || 'battue'; V2._zdType = 'battue'; mapToolDraftPts = V2.zd.pts.slice(); const pts = mapToolDraftPts; V2.zdStop(); mapToolDraftPts = pts;
  if (ty !== 'battue') { // réserve / non-tir : enregistrée sans devenir la zone de la battue du jour
    if (!Array.isArray(s.zones)) s.zones = []; s.zones.push({ id: 'z_' + Date.now(), nom: (nm && nm.value.trim()) || V2.ZTYPE[ty], col: ty === 'nontir' ? '#dc2626' : V2.zdCol(), pts: pts.slice(), type: ty, _updatedAt: Date.now() });
    cancelActiveMapTool(); try { pushSharedChiefSliceNow(['zones']); } catch (e) {} saveState({ immediate: true }); syncMapLayers({ force: true }); renderAll(); try { V2.toast('✓ ' + V2.ZTYPE[ty] + ' enregistrée'); } catch (e) {} return; }
  finishMapZoneTool(); try { V2.toast('✓ Zone enregistrée'); } catch (e) {} };

// v368 : après « Enregistrer », on voit « ✓ Enregistré » et la fenêtre / la rubrique se referme (chef et chasseur)
V2._svAlert = false;
(function () { const a = window.alert; window.alert = function () { V2._svAlert = true; return a.apply(window, arguments); }; })();
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('button'); if (!b || b.disabled) return;
  const t = (b.textContent || '').replace(/\s+/g, ' ').trim(); if (!/^[^A-Za-zÀ-ÿ]{0,4}Enregistrer\b/.test(t)) return;
  if (/publier|modèle/i.test(t) || b.closest('#zd-bar')) return; // carnet de battue : déjà sa propre confirmation ; modèle : reste ouvert
  const inModal = Boolean(b.closest('#modal')), sec = b.closest('[id^="compte-sec-"],[id^="regl-sec-"]'), secId = sec ? sec.id : '';
  const fm = b.closest('form'); if (fm && b.type !== 'button' && typeof fm.checkValidity === 'function' && !fm.checkValidity()) return; // champ mal rempli : le téléphone le signale déjà
  const box = fm || b.parentNode; V2._svAlert = false;
  setTimeout(() => {
    if (V2._svAlert) return; // le formulaire a refusé (message d'erreur)
    const host = secId ? document.getElementById(secId) : (inModal ? document.getElementById('modal') : null);
    if (/invalide|incorrect|obligatoire|impossible|déjà utilisée|déjà pris|saisissez|erreur/i.test((host || box && box.isConnected ? (host || box).innerText : '') || '')) return;
    try { V2.toast('✓ Enregistré'); } catch (x) {}
    if (secId) { const k = secId.replace(/^(compte|regl)-sec-/, ''); try { if (secId.startsWith('compte-') && hunterCompteOpen[k]) toggleHunterCompteSection(k); else if (secId.startsWith('regl-') && hunterRegOpen[k]) toggleHunterRegSection(k); } catch (x) {} }
    else if (inModal) { const m = document.getElementById('modal'); if (m && !m.classList.contains('hidden') && typeof closeModal === 'function') closeModal(); }
  }, 450);
}, true);

// v369 : page d'aide dans les Réglages (questions fréquentes, en mots simples) + revoir le guide
V2.AIDE = [
  ['Je n’ai pas reçu mon poste ou la notification', 'Va dans <b>Réglages › Notifications</b> et active-les sur ce téléphone. Ton poste s’affiche aussi sur l’accueil et sur la Carte dès que le chef publie la battue, même sans notification.'],
  ['L’application n’a pas la dernière version', 'Ferme complètement l’application puis rouvre-la, deux fois de suite. La version (par exemple « V 1.10 ») est indiquée dans <b>Réglages › Mise à jour de l’appli</b>.'],
  ['Pas de réseau en montagne', 'Tout continue de marcher : ta présence, ta signature et tes tirs partent dès que le téléphone capte. Pour voir le fond de carte sans réseau, télécharge-le avant à la maison : <b>Réglages › Carte hors réseau</b>.'],
  ['J’ai oublié mon code PIN', 'Sur l’écran de connexion, touche <b>Mot de passe oublié ?</b>. Sinon, demande à ton chef de battue, il peut te donner un nouveau code.'],
  ['Matin et après-midi', 'À midi, l’application passe d’elle-même sur l’après-midi. Il faut <b>signer les consignes à chaque demi-journée</b> : la signature du matin ne compte pas pour l’après-midi.'],
  ['Déclarer un tir', 'Sur l’accueil, touche <b>Déclarer un tir</b>, choisis l’animal et valide. Le chef le reçoit tout de suite (ou dès que le réseau revient).'],
  ['Qui voit Mon Carnet d’Or ?', 'Personne d’autre que toi. Il est chiffré et suit ton compte sur tous tes appareils : ni le chef, ni les autres chasseurs, ni l’administrateur ne peuvent le lire.'],
  ['Installer l’application sur l’écran d’accueil', 'iPhone : dans Safari, <b>Partager › Sur l’écran d’accueil</b>. Android : <b>Installer</b> dans le bandeau, ou menu ⋮ › Installer l’application.']
];
V2.aideCard = () => { const op = Boolean(window._aideOpen), q = window._aideQ;
  const role = (typeof isChiefAuthenticated === 'function' && isChiefAuthenticated()) ? 'chef' : 'chasseur';
  return `<div class="sheet space-y-2" style="border-top:4px solid #153b2e"><button type="button" onclick="window._aideOpen=!window._aideOpen;renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Questions fréquentes</div><h2 class="font-display font-extrabold text-base text-[#13251e]">❓ Aide · Comment ça marche ?</h2></div><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${op ? '▲ Fermer' : '▼ Voir'}</span></button>
  ${op ? `<div class="space-y-1.5 pt-2 border-t border-dashed border-[#d9d1c1]">${V2.AIDE.map(([t, r], i) => `<div class="sheet-alt"><button type="button" onclick="window._aideQ=window._aideQ===${i}?null:${i};renderAll()" class="w-full text-left flex items-center justify-between gap-2 font-extrabold text-sm text-[#13251e]" style="min-height:40px"><span>${t}</span><span>${q === i ? '−' : '+'}</span></button>${q === i ? `<div class="text-sm text-[#26372F] pt-1" style="line-height:1.45">${r}</div>` : ''}</div>`).join('')}
    <button type="button" onclick="V2.onbShow('${role}')" class="btn btn-soft w-full text-sm py-2">Revoir le guide de démarrage</button></div>` : ''}</div>`; };

// v369 : recherche instantanée dans une liste (postes, zones) — filtre sur le texte affiché et les champs, sans recharger l'écran
V2.srch = (v, id) => { const box = document.getElementById(id); if (!box) return; const q = stripAccents(String(v || '').trim());
  let rows = [...box.children]; if (rows.length === 1 && rows[0].children.length && !rows[0].matches('.sheet-alt')) rows = rows[0].classList.contains('lg-groups') ? [...rows[0].querySelectorAll('.lg-grp > div > *')] : [...rows[0].children]; // v447 : listes rangées par ligne
  rows.forEach(r => { const t = stripAccents((r.textContent || '') + ' ' + [...r.querySelectorAll('input,select')].map(x => x.tagName === 'SELECT' ? (x.options[x.selectedIndex] || {}).text || '' : x.value).join(' ')); r.style.display = !q || t.includes(q) ? '' : 'none'; }); box.querySelectorAll('.lg-grp').forEach(g => { g.style.display = [...g.querySelectorAll(':scope > div > *')].some(r => r.style.display !== 'none') ? '' : 'none'; }); };

// v372 : points d'intérêt du territoire (agrainage, caméras, pierres à sel, points d'eau…) et types de zones (réserve, non-tir)
V2.POI = [['agrainage', '🌽', 'Agrainage'], ['camera', '📷', 'Caméra'], ['sel', '🧂', 'Pierre à sel'], ['eau', '💧', 'Point d’eau'], ['souille', '🐗', 'Souille'], ['autre', '📌', 'Autre']];
V2.poiOf = k => V2.POI.find(x => x[0] === k) || V2.POI[V2.POI.length - 1];
V2.poiAdd = (type, lat, lng, nom) => { if (!Array.isArray(s.pois)) s.pois = []; const p = V2.poiOf(type); s.pois.push({ id: 'poi_' + Date.now(), type: p[0], lat, lng, nom: String(nom || '').slice(0, 60), at: Date.now() });
  try { pushSharedChiefSliceNow(['pois']); } catch (e) {} saveState(); syncMapLayers({ force: true }); V2.toast('✓ ' + p[2] + ' placé sur la carte'); };
V2.poiDel = id => { const p = (s.pois || []).find(x => String(x.id) === String(id)); if (!p) return; const t = V2.poiOf(p.type); if (!confirm('Supprimer ce point d’intérêt : ' + t[2] + (p.nom ? ' « ' + p.nom + ' »' : '') + ' ?')) return; s.pois = s.pois.filter(x => String(x.id) !== String(id)); try { pushSharedChiefSliceNow(['pois']); } catch (e) {} saveState(); syncMapLayers({ force: true }); try { if (V2.e3 && V2.e3.on && V2.e3draw) V2.e3draw(true); } catch (e) {} renderAll(); V2.toast('✓ Point supprimé'); };
V2.poiDraw = g => { (s.pois || []).forEach(p => { if (!p || !isFinite(p.lat) || !isFinite(p.lng)) return; const t = V2.poiOf(p.type);
  L.marker([+p.lat, +p.lng], { zIndexOffset: 300, icon: L.divIcon({ className: 'lf poi-mk', iconSize: [30, 30], iconAnchor: [15, 15], html: `<span data-poi="${E(p.id)}" title="${E(t[2])}">${t[1]}</span>` }) }).addTo(g); }); };
// v374 : toucher un point d'intérêt (carte 2D ou 3D) ouvre sa fiche, avec « Supprimer » pour le chef
V2.poiOpen = id => { const p = (s.pois || []).find(x => String(x.id) === String(id)); if (!p) return; const t = V2.poiOf(p.type), chef = isChiefAuthenticated();
  $('mc').innerHTML = `<div class="flex items-start justify-between gap-2"><h3 class="font-display font-extrabold text-lg text-[#13251e]">${t[1]} ${E(t[2])}</h3><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>${p.nom ? `<div class="text-sm mt-1">${E(p.nom)}</div>` : ''}<div class="text-xs text-slate-500 mt-1">${(+p.lat).toFixed(5)}, ${(+p.lng).toFixed(5)}</div>${chef ? `<button type="button" class="btn btn-danger w-full py-2.5 mt-3" onclick="V2.poiDel('${E(p.id)}');closeModal()">✕ Supprimer ce point</button>` : ''}`;
  $('modal').classList.remove('hidden'); };
document.addEventListener('click', ev => { const el = ev.target && ev.target.closest && ev.target.closest('[data-poi]'); if (!el || document.body.classList.contains('zone-drawing')) return; ev.stopPropagation(); ev.preventDefault(); V2.poiOpen(el.getAttribute('data-poi')); }, true);
V2.ZTYPE = { battue: 'Zone de battue', reserve: 'Réserve', nontir: 'Zone de non-tir', limite: 'Limite permanente' };
V2.zoneSpecDraw = g => { V2.zlimDraw && V2.zlimDraw(g); (s.zones || []).forEach(z => { if (!z || !Array.isArray(z.pts) || z.pts.length < 3 || (z.type !== 'reserve' && z.type !== 'nontir')) return; const nt = z.type === 'nontir', col = nt ? '#dc2626' : (z.col || '#7c3aed');
  L.polygon(z.pts, { color: col, weight: 3, dashArray: nt ? '4 5' : '10 6', fillColor: col, fillOpacity: nt ? .2 : .1, interactive: false }).addTo(g);
  const top = z.pts.reduce((a, p) => (+p[0] > +a[0] ? p : a), z.pts[0]); L.marker(top, { interactive: false, zIndexOffset: 900, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<div class="zone-lbl zsp-lbl"><span style="background:${nt ? '#b91c1c' : '#5b21b6'}">${nt ? '⛔ Non-tir' : '🛡 Réserve'} · ${E(z.nom || '')}</span></div>` }) }).addTo(g); }); };
V2.zoneSetType = (id, t) => { const z = (s.zones || []).find(x => String(x.id) === String(id)); if (!z) return; if (t === 'battue') delete z.type; else z.type = t; z._updatedAt = Date.now(); try { pushSharedChiefSliceNow(['zones']); } catch (e) {} saveState(); syncMapLayers({ force: true }); renderAll(); V2.toast('✓ ' + V2.ZTYPE[t || 'battue']); };

// ===== v373 : import d'une carte (KML, GPX, GeoJSON) =====
V2.impParse = (name, txt) => {
  const out = [], n = String(name || '').toLowerCase(), num = v => Number(v), pt = (la, lo) => [+num(la).toFixed(6), +num(lo).toFixed(6)];
  const ring = a => { a = a.filter(p => isFinite(p[0]) && isFinite(p[1])); if (a.length > 2 && a[0][0] === a[a.length - 1][0] && a[0][1] === a[a.length - 1][1]) a.pop(); if (a.length > 300) { const k = Math.ceil(a.length / 300); a = a.filter((_, i) => i % k === 0); } return a; };
  const closed = a => { if (a.length < 4) return false; const d = Math.hypot(a[0][0] - a[a.length - 1][0], a[0][1] - a[a.length - 1][1]); return d < 0.0006; };
  if (/\.(geo)?json$/.test(n) || /^\s*\{/.test(txt)) {
    const j = JSON.parse(txt), feats = j.type === 'FeatureCollection' ? j.features : j.type === 'Feature' ? [j] : [{ type: 'Feature', geometry: j, properties: {} }];
    feats.forEach((f, i) => { const g = f && f.geometry, nm = (f.properties && (f.properties.nom || f.properties.name || f.properties.NOM)) || ''; if (!g) return;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      polys.forEach((pc, k) => { const r = ring((pc[0] || []).map(c => pt(c[1], c[0]))); if (r.length >= 3) out.push({ kind: 'zone', nom: nm || ('Zone ' + (i + 1) + (polys.length > 1 ? '.' + (k + 1) : '')), pts: r }); });
      if (g.type === 'LineString') { const r = (g.coordinates || []).map(c => pt(c[1], c[0])); if (closed(r)) out.push({ kind: 'zone', nom: nm || 'Zone ' + (i + 1), pts: ring(r) }); }
      if (g.type === 'Point') out.push({ kind: 'point', nom: nm || 'Point ' + (i + 1), lat: +num(g.coordinates[1]).toFixed(6), lng: +num(g.coordinates[0]).toFixed(6) }); });
    return out; }
  const x = new DOMParser().parseFromString(txt, 'application/xml'); if (x.getElementsByTagName('parsererror').length) throw new Error('fichier illisible');
  const tx = (el, tag) => { const e = el.getElementsByTagName(tag)[0]; return e ? e.textContent.trim() : ''; };
  if (/\.kml$/.test(n) || x.getElementsByTagName('kml').length) {
    [...x.getElementsByTagName('Placemark')].forEach((pm, i) => { const nm = tx(pm, 'name');
      const coords = s0 => s0.trim().split(/\s+/).map(c => c.split(',')).filter(c => c.length >= 2).map(c => pt(c[1], c[0]));
      [...pm.getElementsByTagName('Polygon')].forEach((pg, k) => { const ob = pg.getElementsByTagName('outerBoundaryIs')[0] || pg; const r = ring(coords(tx(ob, 'coordinates'))); if (r.length >= 3) out.push({ kind: 'zone', nom: nm || ('Zone ' + (i + 1) + (k ? '.' + (k + 1) : '')), pts: r }); });
      [...pm.getElementsByTagName('LineString')].forEach(ls => { const r = coords(tx(ls, 'coordinates')); if (closed(r)) out.push({ kind: 'zone', nom: nm || 'Zone ' + (i + 1), pts: ring(r) }); });
      [...pm.getElementsByTagName('Point')].forEach(p => { const c = coords(tx(p, 'coordinates'))[0]; if (c) out.push({ kind: 'point', nom: nm || 'Point ' + (i + 1), lat: c[0], lng: c[1] }); }); });
    return out; }
  if (/\.gpx$/.test(n) || x.getElementsByTagName('gpx').length) {
    const seg = (els, nm) => { const r = [...els].map(e => pt(e.getAttribute('lat'), e.getAttribute('lon'))); if (closed(r)) out.push({ kind: 'zone', nom: nm, pts: ring(r) }); };
    [...x.getElementsByTagName('trk')].forEach((t, i) => [...t.getElementsByTagName('trkseg')].forEach(sg => seg(sg.getElementsByTagName('trkpt'), tx(t, 'name') || 'Zone ' + (i + 1))));
    [...x.getElementsByTagName('rte')].forEach((t, i) => seg(t.getElementsByTagName('rtept'), tx(t, 'name') || 'Zone ' + (i + 1)));
    [...x.getElementsByTagName('wpt')].forEach((w, i) => out.push({ kind: 'point', nom: tx(w, 'name') || 'Point ' + (i + 1), lat: +num(w.getAttribute('lat')).toFixed(6), lng: +num(w.getAttribute('lon')).toFixed(6) }));
    return out; }
  throw new Error('format non reconnu');
};
V2.impPick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.kml,.gpx,.geojson,.json,application/vnd.google-earth.kml+xml,application/gpx+xml,application/geo+json'; i.onchange = () => { const f = i.files && i.files[0]; if (!f) return; if (/\.kmz$/i.test(f.name)) return alert('Les fichiers .kmz sont compressés : ouvre-le dans Google Earth et enregistre-le en .kml, puis importe le .kml.'); if (f.size > 5e6) return alert('Fichier trop lourd (5 Mo maximum).'); const r = new FileReader(); r.onload = () => { try { V2._imp = V2.impParse(f.name, String(r.result || '')); } catch (e) { return alert('Impossible de lire ce fichier (' + (e.message || e) + '). Formats acceptés : KML, GPX, GeoJSON.'); } if (!V2._imp.length) return alert('Aucune zone fermée ni point trouvé dans ce fichier.'); V2._imp.forEach(o => { o.on = true; o.t = o.kind === 'zone' ? 'battue' : 'poi'; }); V2.impShow(f.name); }; r.readAsText(f); }; i.click(); };
V2.impShow = fname => { const L0 = V2._imp, z = L0.filter(o => o.kind === 'zone').length, p = L0.length - z;
  const row = (o, k) => `<div class="sheet-alt flex items-center gap-2 text-xs"><input type="checkbox" ${o.on ? 'checked' : ''} onchange="V2._imp[${k}].on=this.checked" class="w-5 h-5"><div class="flex-1 min-w-0"><input class="in !py-1 !px-2 text-xs font-bold" value="${V2.esc(o.nom)}" onchange="V2._imp[${k}].nom=this.value"><div class="text-[11px] text-slate-500 mt-0.5">${o.kind === 'zone' ? o.pts.length + ' points · ' + (V2.zdHa(o.pts) >= 1 ? Math.round(V2.zdHa(o.pts)) : V2.zdHa(o.pts).toFixed(1)) + ' ha' : 'Point'}</div></div><select class="in !w-auto !py-1 !px-1.5 text-[11px] font-bold" onchange="V2._imp[${k}].t=this.value">${(o.kind === 'zone' ? Object.entries(V2.ZTYPE) : [['poi', 'Point d’intérêt'], ['poste', 'Poste']]).map(([v, l]) => `<option value="${v}" ${o.t === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
  $('mc').innerHTML = `<div class="flex items-start justify-between gap-2"><div><h3 class="font-display font-extrabold text-lg text-[#13251e]">📥 Importer une zone</h3><div class="text-xs font-bold text-[#235946]">${V2.esc(fname)} · ${z} zone(s) · ${p} point(s)</div></div><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Annuler</button></div>
    <div class="text-xs text-slate-600 my-2">Coche ce que tu veux garder, corrige les noms et choisis le type. Rien n’est enregistré avant « Importer ».</div>
    <div class="space-y-1.5 overflow-y-auto" style="max-height:52vh">${L0.map(row).join('')}</div>
    <button type="button" class="btn w-full py-2.5 mt-2" onclick="V2.impDo()">✓ Importer la sélection</button>`;
  $('modal').classList.remove('hidden'); };
V2.impDo = () => { const L0 = (V2._imp || []).filter(o => o.on); if (!L0.length) return alert('Rien n’est coché.'); let nz = 0, np = 0; const now = Date.now(); if (!Array.isArray(s.zones)) s.zones = []; if (!Array.isArray(s.postes)) s.postes = []; if (!Array.isArray(s.pois)) s.pois = [];
  L0.forEach((o, i) => { const id = now + '_' + i;
    if (o.kind === 'zone') { const z = { id: 'z_' + id, nom: String(o.nom || 'Zone').slice(0, 60), col: o.t === 'nontir' ? '#dc2626' : o.t === 'reserve' ? '#7c3aed' : o.t === 'limite' ? '#334155' : '#16a34a', pts: o.pts, _updatedAt: now }; if (o.t !== 'battue') z.type = o.t; s.zones.push(z); nz++; }
    else if (o.t === 'poste') { s.postes.push({ id: 'p_' + id, numero: String(o.nom || 'Poste').slice(0, 40), nom: '', zoneId: '', zoneIds: [], lat: o.lat, lng: o.lng }); try { posteAutoZones(s.postes[s.postes.length - 1]); } catch (e) {} np++; }
    else { s.pois.push({ id: 'poi_' + id, type: 'autre', lat: o.lat, lng: o.lng, nom: String(o.nom || '').slice(0, 60), at: now }); np++; } });
  V2._imp = null; try { pushSharedChiefSliceNow(['zones', 'postes', 'pois']); } catch (e) {} saveState({ immediate: true }); closeModal();
  try { const all = L0.flatMap(o => o.kind === 'zone' ? o.pts : [[o.lat, o.lng]]); if (map && all.length) setTimeout(() => { try { map.fitBounds(L.latLngBounds(all), { padding: [30, 30] }); } catch (e) {} }, 400); } catch (e) {}
  syncMapLayers({ force: true }); renderAll(); V2.toast('✓ Importé : ' + nz + ' zone(s), ' + np + ' point(s)'); };

// ===== v373 : livret de la saison (à imprimer ou enregistrer en PDF) =====
V2.livretHtml = () => {
  const e = V2.esc, st = s.season || '1900-01-01', en = s.seasonEnd || '2999-12-31', K = (s.kills || []).filter(k => k && k.date && k.date >= st && k.date <= en);
  const rows = (typeof getHunterBattueHistoryRows === 'function' ? getHunterBattueHistoryRows() : []).filter(r => r.dateIso >= st && r.dateIso <= en).sort((a, b) => a.dateIso < b.dateIso ? -1 : a.dateIso > b.dateIso ? 1 : a.session < b.session ? -1 : 1);
  const cnt = (a, f) => { const m = new Map(); a.forEach(x => { const v = f(x); if (v) m.set(v, (m.get(v) || 0) + 1); }); return [...m.entries()].sort((x, y) => y[1] - x[1]); };
  const esp = cnt(K, k => k.sp || 'Autre'), tir = cnt(K, k => { const h = (s.hunters || []).find(x => x && String(x.id) === String(k.hunterId)); return h ? hn(h) : (k.tireur || ''); });
  const MO = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], mois = new Map(); K.forEach(k => { const m = k.date.slice(0, 7); mois.set(m, (mois.get(m) || 0) + 1); });
  const src = typeof gSources === 'function' ? gSources() : [], tags = (s.tags || []).filter(Boolean);
  const plan = tags.map(t => '<tr><td>' + e(t.l || t.c) + ' <span class="mu">' + e(t.c || '') + '</span></td>' + src.map(x => { const a = gAttr(t, x.id), u = gUsed(t, x.id, K); return '<td>' + (a ? u + ' / ' + a : '—') + '</td>'; }).join('') + '</tr>').join('');
  const logo = new URL(IS_MOSSET_ROOT ? 'images/blason-mosset.webp' : 'assets/icone-512.png', location.href).href;
  const photos = K.filter(k => k.photo && /^data:image|^https?:/.test(k.photo)).slice(0, 24);
  const club = s.name || ('ACCA ' + (typeof getHeaderCommuneName === 'function' ? getHeaderCommuneName() : ''));
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Livret de chasse ${e(s.seasonLabel || '')} · ${e(club)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  @page{size:A4;margin:16mm 14mm}body{font-family:Georgia,'Times New Roman',serif;color:#1f2a24;margin:0}h1,h2,h3{color:#153b2e;margin:0}.pg{page-break-after:always;padding:6mm 0}.pg:last-child{page-break-after:auto}
  .cover{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-height:240mm;border:3px double #C9A24A;border-radius:6mm}.cover img{width:62mm;height:62mm;object-fit:contain}.cover h1{font-size:30pt;margin-top:8mm}.cover .s{font-size:15pt;color:#8A6216;margin-top:3mm}.cover .d{font-size:11pt;color:#4b5b54;margin-top:10mm}
  h2{font-size:17pt;border-bottom:2px solid #C9A24A;padding-bottom:2mm;margin-bottom:4mm}h3{font-size:12.5pt;margin:5mm 0 2mm}table{width:100%;border-collapse:collapse;font-size:10.5pt;margin-bottom:4mm}th,td{border:1px solid #d9d1c1;padding:1.6mm 2mm;text-align:left;vertical-align:top}th{background:#f4efe3;color:#153b2e}.mu{color:#6b7a72;font-size:9pt}
  .kpi{display:flex;gap:4mm;margin-bottom:5mm}.kpi div{flex:1;border:1px solid #d9d1c1;border-radius:3mm;padding:3mm;text-align:center}.kpi b{display:block;font-size:20pt;color:#15803d}
  .bt{border:1px solid #d9d1c1;border-radius:3mm;padding:3mm 4mm;margin-bottom:3mm;page-break-inside:avoid}.bt .h{display:flex;justify-content:space-between;font-weight:bold;color:#153b2e}.bt .l{font-size:10pt;margin-top:1.5mm}
  .ph{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}.ph figure{margin:0;page-break-inside:avoid}.ph img{width:100%;height:42mm;object-fit:cover;border-radius:2mm}.ph figcaption{font-size:9pt;color:#4b5b54}
  .noprint{position:fixed;top:8px;right:8px}@media print{.noprint{display:none}}</style></head><body>
  <div class="noprint"><button onclick="print()" style="font:bold 15px sans-serif;padding:10px 16px;border-radius:12px;background:#153b2e;color:#fff;border:0">🖨 Imprimer / PDF</button></div>
  <section class="pg cover"><img src="${logo}" alt=""><h1>Livret de chasse</h1><div class="s">${e(club)} · Saison ${e(s.seasonLabel || '')}</div><div class="d">${rows.length} battue(s) · ${K.length} prélèvement(s)<br>Édité le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</div></section>
  <section class="pg"><h2>Bilan de la saison</h2><div class="kpi"><div><b>${K.length}</b>prélèvements</div><div><b>${rows.length}</b>battues</div><div><b>${new Set(rows.map(r => r.dateIso)).size}</b>jours de chasse</div></div>
   <h3>Par espèce</h3><table><tr><th>Espèce</th><th>Nombre</th></tr>${esp.map(([n, v]) => `<tr><td>${e(n)}</td><td>${v}</td></tr>`).join('') || '<tr><td colspan="2">Aucun prélèvement</td></tr>'}</table>
   <h3>Par mois</h3><table><tr><th>Mois</th><th>Prélèvements</th></tr>${[...mois.entries()].sort().map(([m, v]) => `<tr><td>${MO[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}</td><td>${v}</td></tr>`).join('') || '<tr><td colspan="2">—</td></tr>'}</table>
   ${plan ? `<h3>Plan de chasse réalisé (tirés / attribués)</h3><table><tr><th>Espèce</th>${src.map(x => '<th>' + e(x.nom) + '</th>').join('')}</tr>${plan}</table>` : ''}
   ${tir.length ? `<h3>Tableau des tireurs</h3><table><tr><th>Chasseur</th><th>Prélèvements</th></tr>${tir.map(([n, v]) => `<tr><td>${e(n)}</td><td>${v}</td></tr>`).join('')}</table>` : ''}</section>
  <section class="pg"><h2>Les battues</h2>${rows.map(r => `<div class="bt"><div class="h"><span>${e(r.dateFr)} · ${e(r.sessionLabel)}</span><span>${r.totalKills} prélèvement(s)</span></div><div class="l"><b>Zone :</b> ${e(r.zoneName)}${r.chef ? ' · <b>Chef :</b> ' + e(r.chef) : ''} · <b>Présents :</b> ${(r.wPres || []).length} · <b>Postes :</b> ${r.postCount}${r.trCount ? ' · <b>Traqueurs :</b> ' + r.trCount : ''}</div>${r.killsDetails.length ? `<div class="l">${r.killsDetails.map(k => e(k.spLabel) + e(k.codeTxt) + ' — ' + e(k.shooter) + e(k.posteTxt) + e(k.poidsTxt)).join('<br>')}</div>` : ''}</div>`).join('') || '<p>Aucune battue enregistrée.</p>'}</section>
  ${photos.length ? `<section class="pg"><h2>Souvenirs de la saison</h2><div class="ph">${photos.map(k => `<figure><img src="${e(k.photo)}" alt=""><figcaption>${e(k.sp || '')} · ${e(fd(k.date))}${k.tireur ? ' · ' + e(k.tireur) : ''}</figcaption></figure>`).join('')}</div></section>` : ''}
  </body></html>`; };
V2.livret = () => { const html = V2.livretHtml(), w = window.open('', '_blank');
  if (!w) { const b = new Blob([html], { type: 'text/html' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Livret de chasse ' + String(s.seasonLabel || '').replace(/[^0-9a-z -]/gi, '') + '.html'; document.body.appendChild(a); a.click(); a.remove(); return; }
  w.document.open(); w.document.write(html); w.document.close(); w.focus(); };

// v373 : liste des points d'intérêt dans l'onglet Zones (voir, centrer, supprimer)
V2.poiList = () => { const L0 = (s.pois || []).filter(Boolean); if (!L0.length) return ''; const op = Boolean(window._poiOpen);
  return `<div class="sheet-alt text-xs"><button type="button" onclick="window._poiOpen=!window._poiOpen;renderAll()" class="w-full flex items-center justify-between font-extrabold text-sm text-[#13251e]" style="min-height:40px"><span>📌 Points d’intérêt (${L0.length})</span><span>${op ? '▲' : '▼'}</span></button>
  ${op ? `<div class="space-y-1.5 pt-1">${L0.map(p => { const t = V2.poiOf(p.type); return `<div class="flex items-center gap-2 bg-white rounded-xl p-2" style="border:1px solid #e6dcc8"><span style="font-size:18px">${t[1]}</span><div class="flex-1 min-w-0"><div class="font-extrabold">${E(t[2])}</div>${p.nom ? `<div class="text-slate-600 truncate">${E(p.nom)}</div>` : ''}</div><button type="button" class="btn btn-soft text-xs py-1 px-2" onclick="go('territoire');setTimeout(()=>{try{map.setView([${+p.lat},${+p.lng}],17)}catch(e){}},400)">Voir</button><button type="button" class="btn btn-danger text-xs py-1 px-2" title="Supprimer" onclick="V2.poiDel('${E(p.id)}');renderAll()">✕</button></div>`; }).join('')}</div>` : ''}</div>`; };

// v379 : debout au poste, le chef touche son bonhomme GPS → créer un poste ici, ou y déplacer un poste existant
V2.gpsDist = (a, b) => { const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
V2.gpsMenu = vue => { const ll = (typeof userGpsLatLng !== 'undefined' && userGpsLatLng) ? userGpsLatLng : null; if (!ll) return V2.toast('Position GPS pas encore trouvée');
  const acc = Math.round(window._gpsAcc || 0), chef = isChiefAuthenticated();
  if (!chef) return V2.toast('Ta position' + (acc ? ' · précision ± ' + acc + ' m' : ''));
  const accTxt = acc ? `<div class="text-sm font-extrabold ${acc > 25 ? 'text-orange-700' : 'text-emerald-700'}">Précision ± ${acc} m${acc > 25 ? ' : attends quelques secondes à découvert, le GPS va se préciser' : ''}</div>` : '';
  const head = `<div class="flex items-start justify-between gap-2"><h3 class="font-display font-extrabold text-lg text-[#13251e]">📍 Ma position</h3><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>${accTxt}`;
  if (vue === 'deplacer') {
    const P = (s.postes || []).filter(p => p && isFinite(p.lat) && isFinite(p.lng)).map(p => ({ p, d: V2.gpsDist(ll, [+p.lat, +p.lng]) })).sort((a, b) => a.d - b.d);
    $('mc').innerHTML = head + `<div class="text-xs text-slate-600 my-2">Choisis le poste à mettre exactement ici (les plus proches en premier) :</div><input type="search" class="in text-sm mb-2" placeholder="🔍 Rechercher un poste…" oninput="V2.srch(this.value,'gps-post-list')" style="min-height:42px"><div id="gps-post-list" class="space-y-1.5 overflow-y-auto" style="max-height:48vh">${P.map(({ p, d }) => `<button type="button" onclick="V2.gpsMove('${E(p.id)}')" class="w-full text-left sheet-alt flex items-center justify-between gap-2" style="min-height:46px"><b class="text-sm">${E(p.numero || 'Poste')}${p.nom ? ' · ' + E(p.nom) : ''}</b><span class="text-xs font-bold text-slate-600">à ${d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}</span></button>`).join('') || '<div class="text-xs text-slate-500">Aucun poste.</div>'}</div><button type="button" class="btn btn-soft w-full text-sm py-2 mt-2" onclick="V2.gpsMenu()">← Retour</button>`;
    $('modal').classList.remove('hidden'); return; }
  const next = 'Poste N°' + ((s.postes || []).length + 1);
  $('mc').innerHTML = head + `<div class="space-y-2 mt-3"><div class="sheet-alt space-y-1.5"><div class="font-extrabold text-sm text-[#13251e]">➕ Créer un poste ici</div><input id="gps-new-num" class="in text-sm" value="${E(next)}"><button type="button" class="btn w-full py-2.5" onclick="V2.gpsCreate()">Créer le poste à ma position</button></div>
    <button type="button" class="btn btn-soft w-full py-2.5" onclick="V2.gpsMenu('deplacer')">↔ Déplacer un poste existant ici</button>
    <button type="button" class="btn btn-soft w-full py-2.5" onclick="closeModal();toggleMapToolsBar(true);activateMapTool('poi');setTimeout(()=>{try{mapToolListener({latlng:L.latLng(userGpsLatLng[0],userGpsLatLng[1])});cancelActiveMapTool()}catch(e){}},50)">📌 Point d’intérêt ici</button></div>`;
  $('modal').classList.remove('hidden'); };
V2.gpsCreate = () => { const ll = userGpsLatLng; if (!ll) return; const num = String(($('gps-new-num') || {}).value || '').trim() || ('Poste N°' + ((s.postes || []).length + 1));
  try { activateMapTool('post'); const i = $('mt-post-num'); if (i) i.value = num; mapToolListener({ latlng: L.latLng(ll[0], ll[1]) }); cancelActiveMapTool(); try { toggleMapToolsBar(false); } catch (x) {} } catch (e) { return alert('Création impossible : ouvre la carte et réessaie.'); }
  closeModal(); V2.toast('✓ ' + num + ' créé à ta position'); };
V2.gpsMove = id => { const ll = userGpsLatLng, p = (s.postes || []).find(x => x && String(x.id) === String(id)); if (!ll || !p) return; const d = isFinite(p.lat) ? Math.round(V2.gpsDist(ll, [+p.lat, +p.lng])) : 0;
  if (!confirm('Déplacer ' + (p.numero || 'ce poste') + ' à ta position actuelle' + (d ? ' (à ' + d + ' m de sa place actuelle)' : '') + ' ?')) return;
  p.lat = +ll[0].toFixed(6); p.lng = +ll[1].toFixed(6); p._updatedAt = Date.now(); try { posteAutoZones(p); } catch (e) {}
  try { pushSharedChiefSliceNow(['postes']); } catch (e) {} saveState({ immediate: true }); syncMapLayers({ force: true }); closeModal(); renderAll(); V2.toast('✓ ' + (p.numero || 'Poste') + ' déplacé ici'); };

// v380 : règles de sécurité en battue au grand gibier (règles nationales : Code de l'environnement L.424-15, arrêté du 5 octobre 2020, recommandations OFB / fédérations)
// affichées à l'émargement, dans la rubrique Consignes, dans les réglages du chef et sur la fiche imprimée
V2.REGLES = [
  ['Avant la battue', [
    'Je porte un gilet ou une veste orange fluo, visible en permanence, du rond jusqu’au retour (y compris si je ne suis pas armé).',
    'J’écoute les consignes du chef de battue au rond et je signe le carnet avant de partir au poste.',
    'Je connais les signaux sonores : début de battue, fin de battue, animal blessé, accident.',
    'Mon arme est déchargée et ouverte pendant tous les déplacements (à pied comme en véhicule) et en dehors de mon poste.',
    'Les panneaux « chasse en cours » sont posés le jour même aux entrées de la zone et retirés à la fin.'
  ]],
  ['Au poste', [
    'Je ne charge mon arme qu’une fois arrivé au poste, après avoir repéré mes voisins et m’être signalé à eux.',
    'Je matérialise mon angle de 30° de chaque côté : 5 pas vers le voisin, puis 3 pas perpendiculaires vers l’extérieur de la traque (jalon ou repère visible).',
    'Je ne quitte jamais mon poste et je ne me déplace pas pendant la traque, sauf ordre du chef de battue.',
    'J’arrête immédiatement si un promeneur, un véhicule ou une personne apparaît dans mon secteur.'
  ]],
  ['Le tir', [
    'Je ne tire que sur un animal formellement identifié, jamais sur un bruit ou un mouvement.',
    'Je ne tire jamais dans l’angle des 30° vers mes voisins, les traqueurs, les routes, chemins, habitations, voies ferrées ou lignes électriques.',
    'Le tir est toujours fichant (vers le sol), à courte distance (30 mètres maximum en battue), jamais à hauteur d’homme ni à travers une haie ou un buisson.',
    'Je ne tire pas sur un animal qui rentre dans la traque, et je tiens compte des ricochets (rochers, eau, sol gelé).',
    'Dans la traque, le tir n’est permis que si le chef de battue l’autorise, et toujours fichant à courte distance.'
  ]],
  ['Fin de battue et animal blessé', [
    'Au signal de fin, je décharge aussitôt hors des angles de tir et je garde l’arme ouverte et visible.',
    'Je reste à mon poste jusqu’au signal de fin, même si la traque semble terminée.',
    'Un animal blessé est signalé au chef : je ne le suis pas seul, la recherche se fait avec un conducteur de chien de sang.',
    'Tout incident ou tir dangereux est signalé tout de suite au chef de battue.'
  ]],
  ['Comportement', [
    'Aucun alcool ni stupéfiant avant ou pendant la chasse.',
    'Le talkie-walkie sert à la sécurité et à l’organisation, pas à signaler le gibier.',
    'Je respecte les consignes particulières de l’ACCA, de la fédération (SDGC ' + DEP.de + ') et celles du jour données par le chef de battue.'
  ]]
];
/* v532 : ce que l'Aude demande en plus (annexe sécurité du SDGC de l'Aude, assemblée du 12 avril 2025), à faire relire par un chef de l'Aude */
if (ACTIVE_DEP === '11') { V2.REGLES[0][1][0] = 'Je porte un gilet ou une veste fluo, rouge ou orange, visible en permanence. C’est pareil pour un accompagnant, même sans arme.';
  V2.REGLES.push(['Dans l’Aude', ['Le registre de battue fourni par la fédération est rempli avant la battue et signé par chacun. Cette application ne le remplace pas.', 'Les panneaux portent au moins « Chasse en cours, signalez votre présence », sur toutes les voies d’accès, chemins de randonnée compris.', 'Si mon poste n’est pas marqué sur le terrain, c’est le chef de battue ou un chef de ligne qui m’y place.', 'Aucun tir à moins de 150 mètres en direction d’un lieu public, d’une maison, d’une route ou d’une voie ferrée.', 'Chevrotine et grenaille : seulement si la fédération a donné son accord, et pour les chasseurs désignés sur le carnet.', 'Le texte complet et à jour est sur le site de la fédération de l’Aude : c’est lui qui compte.']]); }
V2.reglesHtml = (compact) => `<div class="regles-secu">${V2.REGLES.map(([t, L0]) => `<div class="rs-sec"><div class="rs-t">${V2.esc(t)}</div><ul>${L0.map(x => `<li>${V2.esc(x)}</li>`).join('')}</ul></div>`).join('')}${compact ? '' : '<div class="rs-src">Règles nationales de sécurité en battue au grand gibier (Code de l’environnement, OFB). Les consignes du jour et de l’ACCA s’y ajoutent.</div>'}</div>`;
V2.reglesPrint = () => V2.REGLES.map(([t, L0]) => `<div style="margin-top:4px"><b>${V2.esc(t)}</b><ul style="margin:2px 0 0 16px;padding:0">${L0.map(x => `<li>${V2.esc(x)}</li>`).join('')}</ul></div>`).join('');

