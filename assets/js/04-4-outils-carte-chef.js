        let chiefMapPickMode = null; // null | 'drawZone' | 'placePost'
        let chiefEditingZoneId = null;
        let chiefPendingPostCoords = null;
        let chiefOpenRegSection = 'apparence'; // 'apparence' | 'saison' | 'securite' | 'meteo' | 'donnees'

        let mapToolsOpen = false;
        let activeMapToolMode = null; // null | 'post' | 'tracker' | 'move-tracker' | 'zone'
        let mapToolDraftPts = [];
        let mapToolListener = null;

        function toggleMapToolsBar(forceOpen = null) {
            if (!isChiefAuthenticated()) {
                mapToolsOpen = false;
                cancelActiveMapTool();
                const bar = $('map-tools-bar');
                if (bar) bar.classList.add('hidden');
                return;
            }
            mapToolsOpen = typeof forceOpen === 'boolean' ? forceOpen : !mapToolsOpen;
            const bar = $('map-tools-bar');
            if (bar) bar.classList.toggle('hidden', !mapToolsOpen);
            if (!mapToolsOpen) {
                toggleMapToolsFold(false);
                cancelActiveMapTool();
            }
        }

        function toggleMapToolsFold(force = null) {
            const bar = $('map-tools-bar');
            if (!bar) return;
            const folded = typeof force === 'boolean' ? force : !bar.classList.contains('mt-folded');
            bar.classList.toggle('mt-folded', folded);
            const btn = $('btn-map-tools-fold');
            if (btn) btn.textContent = folded ? '▾ Déplier' : '▴ Replier';
            if (map) setTimeout(() => { try { map.invalidateSize(); } catch (e) {} }, 0);
        }
        window.toggleMapToolsFold = toggleMapToolsFold;

        function cancelActiveMapTool() {
            activeMapToolMode = null;
            window._editingZoneContourId = null; window._editingZoneDraftPts = null; window._zeSel = -1; document.body.classList.remove('ze-editing'); try { if (map && window._zeMapClick) map.off('click', window._zeMapClick); } catch (e) {}
            mapToolDraftPts = [];
            try { if (typeof V2 !== 'undefined' && V2.zdStop) V2.zdStop(); } catch (e) {}
            window._selectedMovableTrackerId = '';
            const moveBtn = $('btn-map-tool-move-tracker');
            if (moveBtn) moveBtn.classList.remove('ring-2', 'ring-yellow-300');
            if (map && mapToolListener) {
                map.off('click', mapToolListener);
                mapToolListener = null;
            }
            if (typeof syncMapLayers === 'function') syncMapLayers();
            const panel = $('map-tool-active-panel');
            if (panel) panel.innerHTML = 'Choisissez un outil ci-dessus, puis touchez la carte.';
        }
        window.cancelMapToolMode = cancelActiveMapTool;

        function activateMapTool(kind) {
            if (!isChiefAuthenticated()) return;
            mapToolsOpen = true;
            const bar = $('map-tools-bar');
            if (bar) bar.classList.remove('hidden');
            cancelActiveMapTool();
            activeMapToolMode = kind;
            const panel = $('map-tool-active-panel');
            if (!map) return;
            map.invalidateSize();

            if (kind === 'post') {
                const presentHunters = (s.hunters || []).filter(h => isHunterPresentForDate(h, D, SESS));
                if (panel) {
                    panel.innerHTML = `<div class="space-y-1.5">
                        <div class="font-bold text-white">Touchez la carte pour placer un poste :</div>
                        <div class="grid grid-cols-2 gap-1.5">
                            <input id="mt-post-num" class="in !py-1.5 !px-2 !text-xs text-slate-900" value="${E('Poste N°' + ((s.postes || []).length + 1))}" placeholder="N° poste">
                            <select id="mt-post-h" class="in !py-1.5 !px-2 !text-xs text-slate-900">
                                <option value="">— Chasseur (libre) —</option>
                                ${presentHunters.length ? presentHunters.map(h => `<option value="${E(h.id)}">${E(hn(h))}</option>`).join('') : '<option value="" disabled>Aucun chasseur coché présent</option>'}
                            </select>
                        </div>
                    </div>`;
                }
                mapToolListener = ev => {
                    const lat = +ev.latlng.lat.toFixed(6);
                    const lng = +ev.latlng.lng.toFixed(6);
                    const numero = ($('mt-post-num')?.value || '').trim() || ('Poste N°' + ((s.postes || []).length + 1));
                    const hid = $('mt-post-h')?.value || '';
                    const sess = chiefEnsureSessionObj();
                    const pid = 'p_' + Date.now();
                    if (!Array.isArray(s.postes)) s.postes = [];
                    s.postes.push({
                        id: pid,
                        numero,
                        nom: '',
                        zoneId: sess.zoneId || '',
                        zoneIds: sess.zoneId ? [sess.zoneId] : [],
                        lat,
                        lng
                    });
                    posteAutoZones(s.postes[s.postes.length - 1]);
                    if (hid) {
                        for (const k in sess.as) {
                            if (String(sess.as[k]) === String(hid)) delete sess.as[k];
                        }
                        sess.as[pid] = hid;
                    }
                    if (typeof pushSharedChiefSliceNow === 'function') {
                        pushSharedChiefSliceNow(['battues', 'hunters', 'postes']);
                    }
                    saveState();
                    syncMapLayers();
                    renderAll();
                    activateMapTool('post'); // v367 : l'outil reste prêt, numéro suivant déjà proposé
                    try { V2.toast('✓ ' + numero + ' posé sur la carte'); } catch (e) {}
                };
                map.on('click', mapToolListener);
            } else if (kind === 'poi') { // v372 : point d'intérêt (agrainage, caméra, pierre à sel…)
                window._poiType = window._poiType || 'agrainage';
                const drawP = () => { if (panel) panel.innerHTML = `<div class="space-y-1.5"><div class="font-bold text-white">Choisis le type, puis touche la carte :</div><div class="grid grid-cols-3 gap-1.5">${V2.POI.map(([k, ic, l]) => `<button type="button" onclick="window._poiType='${k}';activateMapTool('poi')" class="px-1.5 py-2 rounded-xl text-xs font-extrabold ${window._poiType === k ? 'bg-white text-[#13251e]' : 'bg-white/15 text-white'}">${ic} ${l}</button>`).join('')}</div><input id="mt-poi-nom" class="in !py-1.5 !px-2 !text-xs text-slate-900" placeholder="Nom ou note (facultatif)"></div>`; };
                drawP();
                mapToolListener = ev => { V2.poiAdd(window._poiType, +ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6), ($('mt-poi-nom')?.value || '').trim()); };
                map.on('click', mapToolListener);
            } else if (kind === 'local') { // v303 : le chef place le local de chasse (adresse ou point sur la carte)
                const setLocal = (lat, lng, adresse) => {
                    s.localChasse = { lat: +Number(lat).toFixed(6), lng: +Number(lng).toFixed(6), adresse: String(adresse || '').slice(0, 120), at: Date.now() };
                    saveState({ immediate: true }); syncMapLayers();
                    if (panel) panel.innerHTML = '✓ Local de chasse placé' + (adresse ? ' : <b>' + E(adresse) + '</b>' : '') + '. Visible par tous les chasseurs.';
                };
                window._localSearch = async () => {
                    const q = ($('mt-local-adr')?.value || '').trim(); if (!q) return;
                    const out = $('mt-local-res'); if (out) out.textContent = '⏳ Recherche…';
                    try {
                        const j = await (await fetch('https://api-adresse.data.gouv.fr/search/?limit=1&q=' + encodeURIComponent(q))).json();
                        const f = j && j.features && j.features[0];
                        if (!f) { if (out) out.textContent = 'Adresse introuvable : touchez plutôt la carte.'; return; }
                        const [lng, lat] = f.geometry.coordinates; setLocal(lat, lng, f.properties.label); map.setView([lat, lng], 16);
                    } catch (e) { if (out) out.textContent = 'Pas de réseau : touchez plutôt la carte.'; }
                };
                window._localRemove = () => { if (!confirm('Retirer le local de chasse de la carte ?')) return; s.localChasse = null; saveState({ immediate: true }); syncMapLayers(); if (panel) panel.innerHTML = 'Local retiré.'; };
                if (panel) panel.innerHTML = `<div class="space-y-1.5">
                    <div class="font-bold text-white">🏠 Local de chasse : tapez l’adresse, ou touchez la carte à l’endroit exact.</div>
                    <div class="flex gap-1.5"><input id="mt-local-adr" class="in !py-1.5 !px-2 !text-xs text-slate-900 flex-1" placeholder="Adresse (ex. 2 rue de l’Église, Mosset)" value="${E((s.localChasse && s.localChasse.adresse) || '')}"><button type="button" onclick="window._localSearch()" class="px-2.5 rounded-lg bg-emerald-600 text-white text-xs font-extrabold">Chercher</button></div>
                    <div id="mt-local-res" class="text-[11px] text-emerald-100"></div>
                    ${hasLocal() ? '<button type="button" onclick="window._localRemove()" class="px-2 py-1 rounded-lg bg-red-600 text-white text-[11px] font-extrabold">Retirer le local</button>' : ''}
                </div>`;
                mapToolListener = ev => setLocal(ev.latlng.lat, ev.latlng.lng, ($('mt-local-adr')?.value || '').trim());
                map.on('click', mapToolListener);
            } else if (kind === 'tracker') {
                const allPresent = (s.hunters || []).filter(h => h && h.id && isHunterPresentForDate(h, D, SESS));
                const presentTrackers = allPresent.filter(h => stripAccents(h.role || '').includes('traqueur'));
                const selectableTrackers = presentTrackers.length ? presentTrackers : allPresent;
                const sessNow = chiefEnsureSessionObj();
                const currentCount = Array.isArray(sessNow.trackers) ? sessNow.trackers.length : 0;
                if (panel) {
                    panel.innerHTML = `<div class="space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                            <span class="font-bold text-white">Touchez la carte pour ajouter un ou plusieurs traqueurs (${currentCount} actif(s)) :</span>
                            <button type="button" onclick="activateMapTool('move-tracker')" class="px-2 py-0.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-extrabold cursor-pointer">📍 Déplacer</button>
                        </div>
                        <div class="grid grid-cols-3 gap-1.5">
                            <select id="mt-tr-h" class="in !py-1.5 !px-2 !text-xs text-slate-900">
                                ${selectableTrackers.length ? selectableTrackers.map(h => `<option value="${E(h.id)}">${E(hn(h))}</option>`).join('') : '<option value="" disabled selected>Aucun présent</option>'}
                            </select>
                            <input id="mt-tr-lbl" type="text" maxlength="24" class="in !py-1.5 !px-2 !text-xs text-slate-900" placeholder="Repère (ex: Chien 1)">
                            <input id="mt-tr-r" type="number" min="20" max="2000" step="10" class="in !py-1.5 !px-2 !text-xs text-slate-900" value="150" placeholder="Rayon (m)">
                        </div>
                    </div>`;
                }
                mapToolListener = ev => {
                    const hid = ($('mt-tr-h')?.value || '').trim();
                    if (!hid) {
                        if (panel) panel.innerHTML = '⚠️ Sélectionnez un chasseur présent dans la liste.';
                        return;
                    }
                    const lat = +ev.latlng.lat.toFixed(6);
                    const lng = +ev.latlng.lng.toFixed(6);
                    const radius = Math.max(20, Math.min(2000, parseInt($('mt-tr-r')?.value, 10) || 150));
                    const label = ($('mt-tr-lbl')?.value || '').trim();
                    const sess = chiefEnsureSessionObj();
                    if (!Array.isArray(sess.trackers)) sess.trackers = [];
                    const activeZoneId = selectedZoneFilter || sess.zoneId || '';
                    sess.trackers.push({
                        id: 'tr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                        hunterId: hid,
                        zoneId: activeZoneId,
                        label,
                        lat,
                        lng,
                        radius
                    });
                    sess._trackersUpdatedAt = Date.now();
                    if ($('mt-tr-lbl')) $('mt-tr-lbl').value = '';
                    if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                    if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                    if (typeof pushSharedChiefSliceNow === 'function') {
                        pushSharedChiefSliceNow(['battues', 'hunters']);
                    }
                    saveState({ immediate: true });
                    syncMapLayers();
                    renderAll();
                    const hObj = (s.hunters || []).find(x => String(x.id) === String(hid));
                    const countEl = $('map-tool-active-panel');
                    if (countEl) {
                        const hdr = countEl.querySelector('span.font-bold');
                        if (hdr) hdr.textContent = `✓ ${hObj ? hn(hObj) : 'Traqueur'} ajouté (${sess.trackers.length} traqueur(s) sur la zone) — touchez encore pour en ajouter un autre :`;
                    }
                };
                map.on('click', mapToolListener);
            } else if (kind === 'move-tracker') {
                const moveBtn = $('btn-map-tool-move-tracker');
                if (moveBtn) moveBtn.classList.add('ring-2', 'ring-yellow-300');
                const sess = chiefEnsureSessionObj();
                const trList = Array.isArray(sess.trackers) ? sess.trackers : [];
                if (!window._selectedMovableTrackerId && trList.length) {
                    window._selectedMovableTrackerId = String(trList[0].id || '');
                }
                if (panel) {
                    panel.innerHTML = `<div class="space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                            <span class="font-bold text-white">📍 Mode déplacement : glissez un traqueur au doigt ou touchez sa nouvelle position :</span>
                            <button type="button" onclick="cancelActiveMapTool()" class="px-2 py-0.5 rounded-lg bg-white/20 text-white text-[11px] font-extrabold cursor-pointer">Terminer</button>
                        </div>
                        ${trList.length ? `<select id="mt-move-tr-sel" onchange="window._selectedMovableTrackerId=this.value;syncMapLayers()" class="in !py-1.5 !px-2 !text-xs text-slate-900 font-bold">
                            ${trList.map((tr, i) => {
                                const hObj = (s.hunters || []).find(x => String(x.id) === String(tr.hunterId));
                                const lbl = `${hObj ? hn(hObj) : 'Traqueur'}${tr.label ? ' · ' + tr.label : ' #' + (i + 1)} (${tr.radius || 150} m)`;
                                const sel = String(tr.id) === String(window._selectedMovableTrackerId) ? 'selected' : '';
                                return `<option value="${E(tr.id)}" ${sel}>${E(lbl)}</option>`;
                            }).join('')}
                        </select>` : '<div class="text-amber-200 text-[11px] font-bold">Aucun traqueur sur cette zone. Utilisez « + Traqueur » pour en placer.</div>'}
                    </div>`;
                }
                syncMapLayers();
                mapToolListener = ev => {
                    const targetId = String(($('mt-move-tr-sel')?.value || window._selectedMovableTrackerId || '')).trim();
                    if (!targetId || !ev || !ev.latlng) return;
                    const sessCur = chiefEnsureSessionObj();
                    const idx = (sessCur.trackers || []).findIndex(t => t && String(t.id) === targetId);
                    if (idx === -1) return;
                    sessCur.trackers[idx] = {
                        ...sessCur.trackers[idx],
                        lat: +ev.latlng.lat.toFixed(6),
                        lng: +ev.latlng.lng.toFixed(6)
                    };
                    sessCur._trackersUpdatedAt = Date.now();
                    if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                    if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                    if (typeof pushSharedChiefSliceNow === 'function') {
                        pushSharedChiefSliceNow(['battues', 'hunters']);
                    }
                    saveState({ immediate: true });
                    syncMapLayers();
                    renderAll();
                };
                map.on('click', mapToolListener);
            } else if (kind === 'zone') {
                mapToolDraftPts = [];
                if (panel) {
                    panel.innerHTML = `<div class="space-y-1.5">
                        <div class="mt-fold-hide font-bold text-white">Touchez les sommets de la zone (3 min) :</div>
                        <div class="mt-fold-hide grid grid-cols-2 gap-1.5">
                            <input id="mt-z-nom" class="in !py-1.5 !px-2 !text-xs text-slate-900" placeholder="Nom de la zone">
                            <select id="mt-z-col" class="in !py-1.5 !px-2 !text-xs text-slate-900">
                                <option value="#16a34a">Vert</option>
                                <option value="#dc2626">Rouge</option>
                                <option value="#2563eb">Bleu</option>
                                <option value="#eab308">Jaune</option>
                                <option value="#ea580c">Orange</option>
                            </select>
                        </div>
                        <div class="flex items-center justify-between gap-1.5">
                            <span id="mt-z-count" class="text-[11px] font-bold">0 point(s)</span>
                            <div class="flex gap-1">
                                <button type="button" onclick="mapToolDraftPts.pop();if($('mt-z-count'))$('mt-z-count').textContent=mapToolDraftPts.length+' point(s)';" class="px-2 py-1 rounded-lg bg-white/15 text-[11px] font-bold cursor-pointer">↩︎</button>
                                <button type="button" onclick="finishMapZoneTool()" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold cursor-pointer">Valider zone</button>
                            </div>
                        </div>
                    </div>`;
                }
                mapToolListener = ev => { V2.zdAdd([+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)]); }; // v367 : tracé guidé (zone refermée en direct, points déplaçables)
                map.on('click', mapToolListener);
                V2.zdStart();
            }
        }

        function finishMapZoneTool() {
            if (!Array.isArray(mapToolDraftPts) || mapToolDraftPts.length < 3) {
                alert('Posez au moins 3 points sur la carte pour créer une zone.');
                return;
            }
            const nom = ($('mt-z-nom')?.value || '').trim() || ('Zone ' + ((s.zones || []).length + 1));
            const col = $('mt-z-col')?.value || '#16a34a';
            const newZone = { id: 'z_' + Date.now(), nom, col, pts: mapToolDraftPts.slice() };
            if (!Array.isArray(s.zones)) s.zones = [];
            s.zones.push(newZone);
            cancelActiveMapTool();
            // v404 : la nouvelle zone est enregistrée et affichée, sans devenir d'office la zone de la battue du jour
            try { saveState({ immediate: true }); } catch (e) {}
            try { if (typeof pushSharedChiefSliceNow === 'function') pushSharedChiefSliceNow(['zones']); } catch (e) {}
            selectedZoneFilter = String(newZone.id);
            try { syncMapLayers({ force: true }); } catch (e) {}
            try { renderAll(); } catch (e) {}
            try { if (typeof V2 !== 'undefined' && V2.toast) setTimeout(() => V2.toast('Pour une battue, choisis cette zone dans le carnet de battue.'), 1600); } catch (e) {}
        }

        function chiefEnsureSessionObj() {
            if (!s.battues || typeof s.battues !== 'object') s.battues = {};
            if (!s.battues[D]) {
                s.battues[D] = {
                    activeSession: SESS,
                    sessions: {
                        '1': { zoneId: '', secteur: '', consignes: 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {} },
                        '2': { zoneId: '', secteur: '', consignes: 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {} }
                    }
                };
            }
            if (!s.battues[D].sessions || typeof s.battues[D].sessions !== 'object') {
                s.battues[D].sessions = {};
            }
            if (!s.battues[D].sessions[SESS]) {
                s.battues[D].sessions[SESS] = { zoneId: '', secteur: '', consignes: 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {} };
            }
            const sess = s.battues[D].sessions[SESS];
            if (!sess.as || typeof sess.as !== 'object') sess.as = {};
            if (!Array.isArray(sess.trackers)) sess.trackers = [];
            if (!Array.isArray(sess.incidents)) sess.incidents = [];
            if (!sess.consignesAck || typeof sess.consignesAck !== 'object') sess.consignesAck = {};
            return sess;
        }


        function chiefSetZone(zid) {
            const sess = chiefEnsureSessionObj();
            sess.zoneId = zid || '';
            const z = (s.zones || []).find(x => String(x.id) === String(zid));
            if (z) sess.secteur = z.nom;
            sess._zoneUpdatedAt = Date.now();
            selectedZoneFilter = zid || '';
            if (typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow(['battues']);
            }
            saveState({ immediate: true });
            syncMapLayers();
            renderAll();
            if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render) {
                ChiefConsole.render();
            }
        }




        function chiefChangeZoneColor(zid, nextCol) {
            const z = (s.zones || []).find(x => String(x.id) === String(zid));
            if (!z) return;
            z.col = nextCol || '#16a34a';
            saveState();
            syncMapLayers();
            renderAll();
        }



        function chiefEditPostModal(pid) {
            const p = (s.postes || []).find(x => String(x.id) === String(pid));
            if (!p) return;
            const sess = getSessionData(D, SESS);
            const curHid = (sess.as || {})[p.id] || '';
            $('mc').innerHTML = `
                <div class="flex items-center justify-between gap-2">
                    <h3 class="font-display font-extrabold text-base text-[#13251e]">Modifier ${E(p.numero)}</h3>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                </div>
                <div class="space-y-2 text-xs">
                    <label>Numéro</label><input id="ep-num" class="in" value="${E(p.numero || '')}">
                    <label>Lieu-dit / repère</label><input id="ep-nom" class="in" value="${E(p.nom || '')}">
                    <label>Zone</label>
                    <select id="ep-zone" class="in">
                        <option value="">— Aucune —</option>
                        ${zonesChoix().map(z => `<option value="${E(z.id)}" ${String(z.id) === String(p.zoneId) ? 'selected' : ''}>${E(z.nom)}</option>`).join('')}
                    </select>
                    ${(() => {
                        const presList = getPresentHuntersForAssign(curHid);
                        return `<label>Chasseur affecté — présents uniquement (${presList.length}) · ${fd(D)} (${sessLabel(SESS)})</label>
                    <select id="ep-h" class="in">
                        <option value="">— Libre — (${nbChasseursAPlacer()} à placer)</option>
                        ${presList.length
                            ? presList.map(h => `<option value="${E(h.id)}" ${String(h.id) === String(curHid) ? 'selected' : ''}>${E(hn(h))} (${E(h.role || 'Posté')})</option>`).join('')
                            : '<option value="" disabled>Aucun chasseur coché présent</option>'}
                    </select>`;
                    })()}
                    <div class="grid grid-cols-2 gap-2">
                        <div><label>Latitude</label><input id="ep-lat" type="number" step="any" class="in" value="${E(p.lat)}"></div>
                        <div><label>Longitude</label><input id="ep-lng" type="number" step="any" class="in" value="${E(p.lng)}"></div>
                    </div>
                    <label>Consignes</label><input id="ep-notes" class="in" value="${E(p.notes || '')}">
                    <div class="flex gap-2 pt-2">
                        <button type="button" class="btn btn-danger text-xs" onclick="closeModal();chiefDeletePost('${E(p.id)}')">Supprimer</button>
                        <button type="button" class="btn flex-1 text-xs" onclick="chiefSaveEditedPost('${E(p.id)}')">Enregistrer</button>
                    </div>
                </div>
            `;
            $('modal').classList.remove('hidden');
        }

        function chiefSaveEditedPost(pid) {
            const p = (s.postes || []).find(x => String(x.id) === String(pid));
            if (!p) return;
            p.numero = ($('ep-num')?.value || '').trim() || p.numero;
            p.nom = ($('ep-nom')?.value || '').trim();
            const zid = String($('ep-zone')?.value || '').trim();
            const _autres = posteZones(p).map(String).slice(1);
            posteSetZones(p, [zid, ..._autres]); // v319 : garde les autres zones du poste
            p.lat = parseFloat($('ep-lat')?.value) || p.lat;
            p.lng = parseFloat($('ep-lng')?.value) || p.lng;
            p.notes = ($('ep-notes')?.value || '').trim();
            const hid = String($('ep-h')?.value || '').trim();
            const sessObj = chiefEnsureSessionObj();
            if (zid && !sessObj.zoneId) {
                sessObj.zoneId = zid;
                const zObj = (s.zones || []).find(z => String(z.id) === zid);
                if (zObj) sessObj.secteur = zObj.nom;
                selectedZoneFilter = zid;
            }
            sessObj._zoneUpdatedAt = Date.now();
            chiefAssignPost(p.id, hid);
            closeModal();
            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
            syncMapLayers();
            renderAll();
        }

        function chiefDeletePost(pid) {
            if (!confirm('Supprimer ce poste ?')) return;
            s.postes = (s.postes || []).filter(p => String(p.id) !== String(pid));
            const sess = chiefEnsureSessionObj();
            delete sess.as[pid];
            saveState();
            syncMapLayers();
            renderAll();
        }

        function chiefAssignPost(pid, hid) {
            const sess = chiefEnsureSessionObj();
            for (const k in sess.as) {
                if (hid && String(sess.as[k]) === String(hid)) delete sess.as[k];
            }
            if (hid) sess.as[pid] = hid;
            else delete sess.as[pid];
            sess._asUpdatedAt = Date.now();
            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
            syncMapLayers();
            renderAll();
        }














