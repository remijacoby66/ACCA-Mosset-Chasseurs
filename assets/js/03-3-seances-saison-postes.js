        function getSessionData(d = D, sn = SESS) {
            const rec = s.battues && s.battues[d];
            if (!rec) return { zoneId: '', secteur: '', consignes: 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', avisAcca: '', as: {}, trackers: [], hasExplicitRecord: false };
            if (rec.sessions && rec.sessions[sn]) {
                const obj = rec.sessions[sn];
                const isChiefViewer = (typeof isChiefAuthenticated === 'function') ? isChiefAuthenticated() : false;
                /* v525 : aujourd'hui et plus tard, noter une heure ne publie plus la battue (les chasseurs voyaient le brouillon). Les anciennes journées sans marque « publié » restent lisibles. */
                const isPub = Boolean(obj.published || obj.savedAt || obj._carnetSavedAt || obj.heureCloture || (d < toIsoLocal(new Date()) && (obj.heureDebutTraque || obj.heureFinTraque)));
                if (!isChiefViewer && !isPub) {
                    return {
                        zoneId: '',
                        secteur: '',
                        consignes: obj.consignes || s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste',
                        avisAcca: obj.avisAcca || rec.avisAcca || '',
                        as: {},
                        trackers: [],
                        hasExplicitRecord: false,
                        isDraftUnpublished: true
                    };
                }
                return {
                    zoneId: obj.zoneId || '',
                    tp: obj.tp || '',
                    secteur: obj.secteur || '',
                    consignes: obj.consignes || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste',
                    avisAcca: obj.avisAcca || rec.avisAcca || '',
                    /* v520 : ces champs manquaient, l'accueil du chasseur affichait toujours « horaires à confirmer » et « panneaux à vérifier » */
                    chefBattue: obj.chefBattue || '', secretaireBattue: obj.secretaireBattue || '', heureDebutTraque: obj.heureDebutTraque || '', heureFinTraque: obj.heureFinTraque || '', heureCloture: obj.heureCloture || '', signalPose: Boolean(obj.signalPose), signalRetire: Boolean(obj.signalRetire), signalNotes: obj.signalNotes || '',
                    as: obj.as && typeof obj.as === 'object' ? obj.as : {},
                    trackers: Array.isArray(obj.trackers) ? obj.trackers : [],
                    hasExplicitRecord: true,
                    isDraftUnpublished: false
                };
            }
            return {
                zoneId: rec.zoneId || '',
                secteur: rec.secteur || '',
                consignes: rec.consignes || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste',
                avisAcca: rec.avisAcca || '',
                as: rec.as && typeof rec.as === 'object' ? rec.as : {},
                trackers: Array.isArray(rec.trackers) ? rec.trackers : [],
                hasExplicitRecord: true
            };
        }

        function getSeasonBattuesList() {
            const start = s.season || '1900-01-01';
            const end = s.seasonEnd || '2999-12-31';
            const dates = new Set(
                Object.keys(s.battues || {}).filter(d => d >= start && d <= end)
            );
            (s.kills || []).forEach(k => {
                if (k && k.date && k.date >= start && k.date <= end) dates.add(k.date);
            });

            const items = [];
            Array.from(dates).sort().reverse().forEach(d => {
                ['1', '2'].forEach(sn => {
                    const sd = getSessionData(d, sn);
                    const dayKills = (s.kills || []).filter(k =>
                        k && k.date === d && ((k.session || '1') === sn || (!k.session && sn === '1'))
                    );

                    const participants = [];
                    const seenIds = new Set();

                    Object.keys(sd.as || {}).forEach(pid => {
                        const hid = sd.as[pid];
                        if (!hid) return;
                        const h = (s.hunters || []).find(x => String(x.id) === String(hid));
                        const p = (s.postes || []).find(x => String(x.id) === String(pid));
                        if (h) {
                            seenIds.add(String(h.id));
                            participants.push({
                                id: String(h.id),
                                name: hn(h),
                                detail: p ? `Poste ${p.numero}` : 'Posté'
                            });
                        }
                    });


            (sd.trackers || []).forEach(tr => {
                        const h = (s.hunters || []).find(x => String(x.id) === String(tr.hunterId));
                        const name = h ? hn(h) : 'Traqueur';
                        if (h && seenIds.has(String(h.id))) {
                            const existing = participants.find(x => x.name === name);
                            if (existing) existing.detail += ' · Traqueur';
                        } else {
                            if (h) seenIds.add(String(h.id));
                            participants.push({ id: h ? String(h.id) : '', name, detail: 'Traqueur' });
                        }
                    });

                    dayKills.forEach(k => {
                        if (k.hunterId && seenIds.has(String(k.hunterId))) return;
                        const h = (s.hunters || []).find(x => String(x.id) === String(k.hunterId));
                        const label = k.tireur || (h ? hn(h) : '');
                        if (label && !participants.some(p => p.name === label)) {
                            participants.push({ id: h ? String(h.id) : '', name: label, detail: k.poste || 'Tireur' });
                        }
                    });

                    const hasActivity = Boolean(
                        sd.zoneId ||
                        (sd.secteur && sd.secteur.trim()) ||
                        participants.length ||
                        dayKills.length
                    );
                    if (!hasActivity) return;

                    const zObj = (s.zones || []).find(z => String(z.id) === String(sd.zoneId));
                    items.push({
                        date: d,
                        dateFr: fd(d),
                        session: sn,
                        sessionLabel: sessLabel(sn),
                        zoneLabel: zObj ? zObj.nom : (sd.secteur || 'Zone non précisée'),
                        participants,
                        kills: dayKills
                    });
                });
            });
            return items;
        }

        function getSeasonHunterRanking(seasonKillsAll) {
            const mapStats = new Map();

            const ensureEntry = (key, hunterObj, fallbackName) => {
                if (!mapStats.has(key)) {
                    mapStats.set(key, {
                        key,
                        hunterId: hunterObj ? String(hunterObj.id) : '',
                        hunterObj: hunterObj || null,
                        name: hunterObj ? hn(hunterObj) : (fallbackName || 'Tireur'),
                        total: 0,
                        boar: 0,
                        tagged: 0,
                        battuesCount: hunterObj ? getHunterBattuesHistory(hunterObj.id).length : 0
                    });
                }
                return mapStats.get(key);
            };

            (s.hunters || []).forEach(h => {
                ensureEntry(`id:${h.id}`, h, hn(h));
            });

            seasonKillsAll.forEach(k => {
                const h = (s.hunters || []).find(x => String(x.id) === String(k.hunterId));
                const nameNorm = stripAccents(k.tireur || (h ? hn(h) : ''));
                const matchedByName = !h && nameNorm
                    ? (s.hunters || []).find(x => stripAccents(hn(x)) === nameNorm)
                    : null;
                const resolvedH = h || matchedByName || null;
                const key = resolvedH ? `id:${resolvedH.id}` : `name:${nameNorm || 'inconnu'}`;
                const entry = ensureEntry(key, resolvedH, k.tireur || 'Tireur non précisé');
                entry.total += 1;
                if (k.sp === 'Sanglier') entry.boar += 1;
                else entry.tagged += 1;
            });

            return Array.from(mapStats.values())
                .filter(item => item.total > 0 || item.battuesCount > 0)
                .sort((a, b) =>
                    b.total - a.total ||
                    b.tagged - a.tagged ||
                    b.battuesCount - a.battuesCount ||
                    a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })
                );
        }

        function toggleBilanHunterFilter(hid) {
            bilanHunterId = String(bilanHunterId) === String(hid) ? '' : String(hid);
            renderAll();
        }

        function openBattueDate(d, sn) {
            D = d;
            if (sn === '1' || sn === '2') SESS = sn;
            go('accueil');
        }

        // v320 : sens de la traque — une flèche au lieu du rond
        function trDest(lat, lng, brg, m) { const R = 6371000, b = brg * Math.PI / 180, p1 = lat * Math.PI / 180, l1 = lng * Math.PI / 180, dr = m / R;
            const p2 = Math.asin(Math.sin(p1) * Math.cos(dr) + Math.cos(p1) * Math.sin(dr) * Math.cos(b)), l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(dr) * Math.cos(p1), Math.cos(dr) - Math.sin(p1) * Math.sin(p2)); return [p2 * 180 / Math.PI, l2 * 180 / Math.PI]; }
        function trHasDir(tr) { return tr && tr.dir !== '' && tr.dir != null && Number.isFinite(Number(tr.dir)); }
        function drawTrackerArrow(layer, tr, col, sel) {
            const g = L.layerGroup(); if (!trHasDir(tr)) return g.addTo(layer);
            const la = Number(tr.lat), lo = Number(tr.lng), d = ((Number(tr.dir) % 360) + 360) % 360, len = Math.max(150, Math.min(1500, (+tr.radius || 150) * 2));
            const c = sel ? '#f59e0b' : col, tip = trDest(la, lo, d, len), base = trDest(la, lo, d, len * .78);
            const cone = [[la, lo]]; for (let a = -14; a <= 14; a += 4) cone.push(trDest(la, lo, d + a, len * .8));
            L.polygon(cone, { stroke: false, fillColor: c, fillOpacity: .16, interactive: false }).addTo(g);
            L.polyline([trDest(la, lo, d, 30), base], { color: '#fff', weight: 8, opacity: .85, interactive: false, lineCap: 'round' }).addTo(g);
            L.polyline([trDest(la, lo, d, 30), base], { color: c, weight: 4.5, opacity: 1, interactive: false, lineCap: 'round', dashArray: '10 7' }).addTo(g);
            L.polygon([tip, trDest(la, lo, d - 9, len * .74), trDest(la, lo, d + 9, len * .74)], { color: '#fff', weight: 2, fillColor: c, fillOpacity: 1, interactive: false }).addTo(g);
            return g.addTo(layer);
        }
        // v319 : un poste peut appartenir à plusieurs zones qui se superposent
        function zonesChoix() { return (s.zones || []).filter(z => z && z.type !== 'limite'); } // v437 : une limite permanente n'est jamais une zone de battue
        function zonesAuPoint(lat, lng) {
            const out = []; lat = Number(lat); lng = Number(lng); if (!isFinite(lat) || !isFinite(lng)) return out;
            (s.zones || []).forEach(z => { const r = Array.isArray(z && z.pts) ? z.pts : []; if (r.length < 3 || z.type === 'limite') return; let inn = false;
                for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const yi = +r[i][0], xi = +r[i][1], yj = +r[j][0], xj = +r[j][1]; if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi)) inn = !inn; }
                if (inn) out.push(String(z.id)); });
            return out;
        }
        function posteSetZones(p, ids) {
            const l = []; (ids || []).forEach(id => { id = String(id || ''); if (id && !l.includes(id) && (s.zones || []).some(z => String(z.id) === id)) l.push(id); });
            p.zoneIds = l; p.zoneId = l[0] || ''; p.zone2Id = l[1] || '';
        }
        // ajoute au poste toutes les zones dessinées qui le contiennent (sans retirer celles choisies à la main)
        function posteAutoZones(p, remplacer) {
            if (!p) return false; const auto = zonesAuPoint(p.lat, p.lng), avant = posteZones(p).map(String);
            const sansContour = avant.filter(id => { const z = (s.zones || []).find(x => String(x.id) === id); return !(z && Array.isArray(z.pts) && z.pts.length >= 3); });
            const l = remplacer ? [...avant.filter(id => auto.includes(id) || sansContour.includes(id)), ...auto] : [...avant, ...auto];
            posteSetZones(p, l); return JSON.stringify(avant) !== JSON.stringify(posteZones(p).map(String));
        }
        function posteZones(p) {
            if (!p) return [];
            const arr = [];
            if (Array.isArray(p.zoneIds)) p.zoneIds.forEach(id => { if (id && !arr.includes(id)) arr.push(id); });
            if (p.zoneId && !arr.includes(p.zoneId)) arr.unshift(p.zoneId);
            if (p.zone2Id && !arr.includes(p.zone2Id)) arr.push(p.zone2Id);
            return arr.slice(0, 2);
        }

        function getHunterSeasonKills(h) {
            if (!h) return [];
            const start = s.season || '1900-01-01';
            const end = s.seasonEnd || '2999-12-31';
            const fullNorm = stripAccents(hn(h));
            return (s.kills || []).filter(k => {
                if (!k || k.date < start || k.date > end) return false;
                if (k.hunterId && String(k.hunterId) === String(h.id)) return true;
                return !k.hunterId && fullNorm && stripAccents(k.tireur || '') === fullNorm;
            });
        }

        /* v584 : l'historique des battues était relu en entier pour CHAQUE chasseur, à chaque dessin d'écran. Une seule lecture pour tous, jetée à la fin de l'action en cours et au début de chaque dessin : rien d'ancien ne peut rester affiché */
        let _histo = null;
        function histoOublier() { _histo = null; }
        function histoTous() {
            if (_histo) return _histo;
            const M = new Map(), P = new Map(), Z = new Map();
            (s.postes || []).forEach(x => { const k = String(x.id); if (!P.has(k)) P.set(k, x); });
            (s.zones || []).forEach(x => { const k = String(x.id); if (!Z.has(k)) Z.set(k, x); });
            Object.keys(s.battues || {}).sort().reverse().forEach(d => ['1', '2'].forEach(sn => {
                const sd = getSessionData(d, sn), qui = new Map(), tr = new Set((sd.trackers || []).map(t => String(t.hunterId))); // chasseur → son poste, ou null s'il est seulement traqueur
                Object.keys(sd.as || {}).forEach(k => { const h = String(sd.as[k]); if (!qui.has(h)) qui.set(h, k); });
                tr.forEach(h => { if (!qui.has(h)) qui.set(h, null); });
                if (!qui.size) return;
                const zObj = Z.get(String(sd.zoneId)), dateFr = fd(d), session = sessLabel(sn), zone = zObj ? zObj.nom : (sd.secteur || '');
                qui.forEach((pid, h) => {
                    const pObj = pid === null ? null : P.get(String(pid));
                    if (!M.has(h)) M.set(h, []);
                    M.get(h).push({ date: d, dateFr, session, zone, post: pObj ? `${pObj.numero} ${pObj.nom || ''}`.trim() : (tr.has(h) ? 'Traqueur' : '') });
                });
            }));
            _histo = M; Promise.resolve().then(histoOublier);
            return M;
        }
        function getHunterBattuesHistory(hid) { return (histoTous().get(String(hid)) || []).map(x => ({ ...x })); }

        function getMyTodayPost(hid, sd = getSessionData(D, SESS)) {
            if (!hid) return null;
            const pid = Object.keys(sd.as || {}).find(k => String(sd.as[k]) === String(hid));
            if (!pid) return null;
            return (s.postes || []).find(x => String(x.id) === String(pid)) || null;
        }


        function isPointInPolygon(lat, lng, pts) {
            if (!Array.isArray(pts) || pts.length < 3) return false;
            let inside = false;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                const xi = Number(pts[i][0]), yi = Number(pts[i][1]);
                const xj = Number(pts[j][0]), yj = Number(pts[j][1]);
                const intersect = ((yi > lng) !== (yj > lng)) &&
                    (lat < (xj - xi) * (lng - yi) / ((yj - yi) || 1e-12) + xi);
                if (intersect) inside = !inside;
            }
            return inside;
        }

        function doesPostBelongToZone(p, z) {
            if (!p || !z) return false;
            const zid = String(z.id);
            const linkedIds = posteZones(p).map(String);
            if (linkedIds.includes(zid)) return true;
            if (p.zoneName && z.nom && stripAccents(p.zoneName) === stripAccents(z.nom)) return true;
            if (Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && Array.isArray(z.pts) && z.pts.length >= 3) {
                return isPointInPolygon(Number(p.lat), Number(p.lng), z.pts);
            }
            return false;
        }

        function canShowPostsOnMap(sd = getSessionData(D, SESS)) {
            if (isChiefAuthenticated()) {
                const effShowAllZones = hunterPrefs.showAllZones !== null ? Boolean(hunterPrefs.showAllZones) : Boolean(s.showAllZones);
                const hasAssigned = Boolean(sd && (Object.values(sd.as || {}).some(Boolean) || (Array.isArray(sd.trackers) && sd.trackers.length)));
                return Boolean(selectedZoneFilter || sd.zoneId || (sd.secteur && sd.secteur.trim()) || effShowAllZones || hasAssigned);
            }
            return Boolean(sd && sd.zoneId) || Boolean(typeof V2 !== 'undefined' && V2.hzZone && V2.hzZone(sd));
        }

        function toggleShowAllZonesOnMap() {
            const cur = hunterPrefs.showAllZones !== null ? Boolean(hunterPrefs.showAllZones) : Boolean(s.showAllZones);
            const next = !cur;
            hunterPrefs.showAllZones = next;
            s.showAllZones = next;
            if (next) selectedZoneFilter = '';
            try { localStorage.setItem(HUNTER_PREFS_KEY, JSON.stringify(hunterPrefs)); } catch (e) {}
            saveState();
            syncMapLayers();
            renderAll();
            if (map && Array.isArray(s.zones) && s.zones.length) {
                const allPts = s.zones.flatMap(z => Array.isArray(z.pts) ? z.pts : []);
                if (allPts.length >= 3) map.fitBounds(L.latLngBounds(allPts), { padding: [24, 24] });
            }
        }

        function openAllZonesModal() {
            const sd = getSessionData(D, SESS);
            const zones = Array.isArray(s.zones) ? s.zones : [];
            const activeZoneId = sd.zoneId || selectedZoneFilter || '';
            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <h3 class="font-display font-extrabold text-lg text-[#13251e]">🗺 Toutes les zones / cartes (${zones.length})</h3>
                        <div class="text-xs font-bold text-[#235946]">Sélectionnez une zone pour l’activer ou l’afficher avec ses postes</div>
                    </div>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                </div>
                <div class="flex gap-1.5 flex-wrap pt-1">
                    <button type="button" onclick="selectedZoneFilter='';hunterPrefs.showAllZones=true;s.showAllZones=true;saveState();syncMapLayers();renderAll();closeModal();" class="btn text-xs py-1.5 px-2.5">Afficher toutes les zones sur la carte</button>
                    <button type="button" onclick="selectedZoneFilter='';hunterPrefs.showAllZones=false;s.showAllZones=false;saveState();syncMapLayers();renderAll();closeModal();" class="btn btn-soft text-xs py-1.5 px-2.5">Zone active uniquement</button>
                </div>
                <div class="space-y-1.5 max-h-80 overflow-y-auto pt-1">
                    ${zones.length ? zones.map(z => {
                        const linkedPosts = (s.postes || []).filter(p => posteZones(p).map(String).includes(String(z.id)));
                        const isActive = String(activeZoneId) === String(z.id);
                        return `<div class="sheet-alt flex items-center justify-between gap-2 text-xs">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="w-3.5 h-3.5 rounded-full shrink-0 border border-white shadow" style="background:${E(z.col || '#16a34a')}"></span>
                                <div class="min-w-0">
                                    <div class="font-extrabold text-[#13251e] zone-nom">${E(z.nom)}</div>
                                    <div class="text-[11px] text-slate-600 font-bold">${linkedPosts.length} poste(s) relié(s)${isActive ? ' · <span class="text-[#b85d19]">Active</span>' : ''}</div>
                                </div>
                            </div>
                            <div class="flex gap-1 shrink-0">
                                ${isChiefAuthenticated() ? `<button type="button" onclick="ChiefConsole.setZone('${E(z.id)}');closeModal();" class="btn ${isActive ? 'btn-accent' : 'btn-soft'} text-[11px] py-1 px-2">${isActive ? 'Active' : 'Activer'}</button>` : ''}
                                <button type="button" onclick="closeModal();goToZoneOnMap('${E(z.id)}');" class="btn text-[11px] py-1 px-2">Voir</button>
                            </div>
                        </div>`;
                    }).join('') : '<div class="text-xs text-slate-400 py-4 text-center">Aucune zone créée pour le moment.</div>'}
                </div>
            `;
            $('modal').classList.remove('hidden');
        }

        function goToZoneOnMap(zid) {
            if (zid) selectedZoneFilter = String(zid);
            subTabs.territoire = 'map';
            go('territoire');
            setTimeout(() => {
                syncMapLayers();
                const targetZ = (s.zones || []).find(z => String(z.id) === String(selectedZoneFilter));
                if (targetZ && Array.isArray(targetZ.pts) && targetZ.pts.length >= 3 && map) {
                    map.fitBounds(L.latLngBounds(targetZ.pts), { padding: [24, 24] });
                } else if (map) {
                    map.invalidateSize();
                }
            }, 120);
        }

        function openSeasonBoardModal(filterSp = '') {
            const start = s.season || '1900-01-01';
            const end = s.seasonEnd || '2999-12-31';
            const allSeason = (s.kills || []).filter(k => k && k.date >= start && k.date <= end);
            const speciesList = [...new Set(allSeason.map(k => k.sp).filter(Boolean))];
            const list = (filterSp ? allSeason.filter(k => k.sp === filterSp) : allSeason)
                .slice()
                .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <h3 class="font-display font-extrabold text-lg text-[#13251e]">Tableau de chasse · Saison ${E(s.seasonLabel || '2026-2027')}</h3>
                        <div class="text-xs font-bold text-[#235946]">${list.length} prélèvement(s) affiché(s)</div>
                    </div>
                    <button class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                </div>
                <div class="flex gap-1.5 overflow-x-auto pb-1">
                    <button type="button" onclick="openSeasonBoardModal('')" class="px-2.5 py-1 rounded-xl text-xs font-extrabold shrink-0 ${!filterSp ? 'bg-[#153b2e] text-white' : 'bg-[#f4f0e6] text-[#13251e]'}">Tout (${allSeason.length})</button>
                    ${speciesList.map(sp => `<button type="button" onclick="openSeasonBoardModal('${E(sp)}')" class="px-2.5 py-1 rounded-xl text-xs font-extrabold shrink-0 ${filterSp === sp ? 'bg-[#153b2e] text-white' : 'bg-[#f4f0e6] text-[#13251e]'}">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco(sp) : ''}${E(sp)} (${allSeason.filter(x => x.sp === sp).length})</button>`).join('')}
                </div>
                <div class="space-y-1.5 max-h-72 overflow-y-auto pt-1">
                    ${list.length ? list.map(k => {
                        const h = (s.hunters || []).find(x => String(x.id) === String(k.hunterId));
                        const shooter = k.tireur || (h ? hn(h) : 'Tireur non précisé');
                        const where = k.poste || 'Lieu non précisé';
                        return `<div class="sheet-alt text-xs flex items-center justify-between gap-2">
                            <div class="min-w-0">
                                <div class="font-extrabold text-[#13251e]">${E(k.sp || 'Gibier')}${k.code ? ` (${E(k.code)})` : ''}${k.br ? ` · Bague n°${E(k.br)}` : ''}${k.w ? ` · ${E(k.w)} kg` : ''}</div>
                                <div class="text-slate-600 truncate"><b>${E(shooter)}</b> · ${E(where)}</div>
                            </div>
                            <div class="text-right shrink-0 font-extrabold text-[#153b2e]">
                                <div>${E(fd(k.date))}</div>
                            </div>
                        </div>`;
                    }).join('') : '<div class="text-xs text-slate-400">Aucun prélèvement enregistré pour cette saison.</div>'}
                </div>
            `;
            $('modal').classList.remove('hidden');
        }

        // v328 : les chasseurs déjà postés ne sont plus proposés sur les autres postes (ils se décomptent)
        function huntersDejaPostes() { const as = (getSessionData(D, SESS) || {}).as || {}; return new Set(Object.values(as).filter(Boolean).map(String)); }
        function nbChasseursAPlacer() { const pris = huntersDejaPostes(); return (s.hunters || []).filter(h => isHunterPresentForDate(h, D, SESS) && !pris.has(String(h.id))).length; }
        function getPresentHuntersForAssign(curHid = '') {
            const all = s.hunters || [], pris = huntersDejaPostes();
            const present = all.filter(h => isHunterPresentForDate(h, D, SESS) && (!pris.has(String(h.id)) || String(h.id) === String(curHid)));
            if (curHid && !present.some(h => String(h.id) === String(curHid))) {
                const curH = all.find(h => String(h.id) === String(curHid));
                if (curH) return [curH, ...present];
            }
            return present;
        }

        function openPostInfoModal(pid) {
            const p = (s.postes || []).find(x => String(x.id) === String(pid));
            if (!p) return;
            const sd = getSessionData(D, SESS);
            const hid = (sd.as || {})[p.id];
            const h = (s.hunters || []).find(x => String(x.id) === String(hid));
            const zList = posteZones(p).map(zid => (s.zones || []).find(z => String(z.id) === String(zid))?.nom).filter(Boolean);

            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <h3 class="font-display font-extrabold text-lg text-[#13251e]">Poste ${E(p.numero)} ${E(p.nom || '')}</h3>
                        <div class="text-xs font-bold text-slate-500">Fiche de poste${typeof V2 !== 'undefined' && V2.altTxt && V2.altTxt(p) ? ' · altitude ' + E(V2.altTxt(p).replace(/^ · /, '')) : ''}</div>
                    </div>
                    <button class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                </div>
                <div class="sheet-alt space-y-1.5 text-xs">
                    <div><b>Chasseur affecté :</b> ${h ? E(hn(h)) : 'Libre'}</div>
                    ${isChiefAuthenticated() ? (() => {
                        const presList = getPresentHuntersForAssign(hid || '');
                        return `<div class="pt-1">
                            <label class="!mt-0 !mb-1">Affecter un chasseur présent (${nbChasseursAPlacer()} à placer)</label>
                            <select class="in text-xs py-1.5 font-bold" onchange="ChiefConsole.assignPost('${E(p.id)}',this.value);openPostInfoModal('${E(p.id)}')">
                                <option value="">— Libre — (${nbChasseursAPlacer()} à placer)</option>
                                ${presList.length
                                    ? presList.map(ch => `<option value="${E(ch.id)}" ${String(ch.id) === String(hid || '') ? 'selected' : ''}>${E(hn(ch))} (${E(ch.role || 'Posté')})</option>`).join('')
                                    : '<option value="" disabled>Aucun chasseur coché présent</option>'}
                            </select>
                        </div>`;
                    })() : ''}
                    <div><b>Zone(s) :</b> ${zList.length ? E(zList.join(' / ')) : 'Non précisée'}</div>
                    ${p.notes ? `<div><b>Consignes du poste :</b> ${E(p.notes)}</div>` : ''}
                    ${p.consignes ? `<div><b>Repère / note :</b> ${E(p.consignes)}</div>` : ''}
                </div>
                ${p.photo ? `<img src="${E(p.photo)}" onclick="openLb(this.src)" class="w-full h-40 object-cover rounded-xl border cursor-pointer">` : ''}
            `;
            $('modal').classList.remove('hidden');
        }


        function savePermitOnce(e) {
            e.preventDefault();
            const me = getCurrentHunter();
            if (!me) return;
            const num = ($('permis-num')?.value || '').trim();
            const dtPermis = ($('permis-date')?.value || '').trim();
            const idx = (s.hunters || []).findIndex(h => String(h.id) === String(me.id));
            if (idx === -1) return;

            const updated = {
                ...s.hunters[idx],
                permis: num,
                permisNumero: num,
                permisDate: dtPermis,
                permisPhoto: permitPhotoDraft || getPermitInfo(s.hunters[idx]).photo || '',
                _docsIci: true, docsJoints: { ...((s.hunters[idx] || {}).docsJoints || {}), permis: Boolean(permitPhotoDraft || getPermitInfo(s.hunters[idx]).photoJointe) },
                permisVerrouille: false
            };
            s.hunters[idx] = updated;
            permitPhotoDraft = '';
            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
            saveState();
            renderAll();
            if ($('permis-msg')) {
                $('permis-msg').className = 'text-xs font-extrabold text-[#153b2e]';
                $('permis-msg').textContent = '✓ Permis enregistré et mis à jour.';
            }
        }

        function readAttachmentFile(inp, targetKind) {

            const f = inp.files && inp.files[0];
            if (!f) return;
            if (f.size > 2.5 * 1024 * 1024) {
                alert('Fichier trop lourd (2,5 Mo maximum) : prends une photo plus petite ou un autre fichier.');
                inp.value = '';
                return;
            }
            const isImage = f.type && f.type.startsWith('image/');
            const r = new FileReader();
            r.onload = ev => {
                const rawUrl = String(ev.target.result || '');
                if (isImage) {
                    const img = new Image();
                    img.onload = () => {
                        const c = document.createElement('canvas');
                        const ratio = Math.min(1, 900 / Math.max(img.width, img.height));
                        c.width = Math.round(img.width * ratio);
                        c.height = Math.round(img.height * ratio);
                        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                        const payload = {
                            name: f.name,
                            type: 'image/jpeg',
                            dataUrl: c.toDataURL('image/jpeg', 0.72)
                        };
                        if (targetKind === 'assurance') assuranceDocDraft = payload;
                        else validationDocDraft = payload;
                        renderAll();
                    };
                    img.src = rawUrl;
                } else {
                    const payload = {
                        name: f.name,
                        type: f.type || 'application/octet-stream',
                        dataUrl: rawUrl
                    };
                    if (targetKind === 'assurance') assuranceDocDraft = payload;
                    else validationDocDraft = payload;
                    renderAll();
                }
            };
            r.readAsDataURL(f);
        }

        function openDocAttachment(docObj) {
            if (!docObj || !docObj.dataUrl) {
                alert('Aucun document joint à afficher.');
                return;
            }
            const mime = String(docObj.type || '').toLowerCase();
            const isPdf = mime.includes('pdf') || String(docObj.name || '').toLowerCase().endsWith('.pdf');
            if (mime.startsWith('image/')) {
                openLb(docObj.dataUrl);
                return;
            }
            let viewUrl = docObj.dataUrl;
            try {
                if (docObj.dataUrl.startsWith('data:')) {
                    const b64 = docObj.dataUrl.split(',')[1] || '';
                    const byteStr = atob(b64);
                    const ab = new ArrayBuffer(byteStr.length);
                    const ia = new Uint8Array(ab);
                    for (let j = 0; j < byteStr.length; j++) ia[j] = byteStr.charCodeAt(j);
                    const blob = new Blob([ab], { type: isPdf ? 'application/pdf' : (docObj.type || 'application/octet-stream') });
                    viewUrl = URL.createObjectURL(blob);
                }
            } catch (err) {
                viewUrl = docObj.dataUrl;
            }

            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                        <h3 class="font-display font-extrabold text-base text-[#13251e] truncate">📄 ${E(docObj.name || 'Document')}</h3>
                        <div class="text-xs font-bold text-[#235946]">Aperçu du document joint</div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <a href="${E(viewUrl)}" download="${E(docObj.name || 'document.pdf')}" class="btn btn-soft text-xs py-1 px-2.5">Télécharger</a>
                        <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                    </div>
                </div>
                <div class="mt-2 rounded-2xl overflow-hidden border border-[#d9d1c1] bg-[#f9f6ef] space-y-2 p-2" style="height:68dvh">
                    <object data="${E(viewUrl)}#toolbar=1&navpanes=0" type="application/pdf" class="w-full rounded-xl bg-white" style="height:calc(100% - 42px);border:0">
                        <embed src="${E(viewUrl)}#toolbar=1&navpanes=0" type="application/pdf" class="w-full rounded-xl bg-white" style="height:100%;border:0" />
                    </object>
                    <div class="flex items-center justify-between gap-2 px-1 text-[11px] text-slate-600">
                        <span>Si le PDF n’apparaît pas sur votre mobile :</span>
                        <a href="${E(viewUrl)}" target="_blank" rel="noopener noreferrer" class="underline font-extrabold text-[#153b2e]">Ouvrir dans un onglet</a>
                    </div>
                </div>
            `;
            $('modal').classList.remove('hidden');
        }

        function saveAccountExtras(e) {
            e.preventDefault();
            const me = getCurrentHunter();
            if (!me) return;
            const idx = (s.hunters || []).findIndex(h => String(h.id) === String(me.id));
            if (idx === -1) return;

            const curH = s.hunters[idx];
            const _mail = $('acc-mail') ? String($('acc-mail').value || '').trim().toLowerCase() : String(curH.email || '');
            if (_mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(_mail)) { if ($('acc-msg')) $('acc-msg').textContent = 'Adresse mail invalide.'; return; }
            if (_mail && (s.hunters || []).some((h, i) => i !== idx && h && String(h.email || '').trim().toLowerCase() === _mail)) { if ($('acc-msg')) $('acc-msg').textContent = 'Cette adresse mail est déjà utilisée par un autre chasseur.'; return; }
            s.hunters[idx] = {
                ...curH,
                email: _mail,
                telephone: ($('acc-tel')?.value || '').trim(),
                adresse: ($('acc-adr')?.value || '').trim(),
                contactUrgence: ($('acc-urg')?.value || '').trim(),
                assurance: ($('acc-assur')?.value || '').trim(),
                validationSaison: ($('acc-valid')?.value || '').trim(), renouv: '',
                assuranceDoc: assuranceDocDraft || curH.assuranceDoc || null,
                validationDoc: validationDocDraft || curH.validationDoc || null,
                _docsIci: true, docsJoints: { ...(curH.docsJoints || {}), assurance: Boolean(assuranceDocDraft || curH.assuranceDoc || (curH.docsJoints || {}).assurance), validation: Boolean(validationDocDraft || curH.validationDoc || (curH.docsJoints || {}).validation) }
            };
            assuranceDocDraft = null;
            validationDocDraft = null;
            saveState();
            renderAll();
            if ($('acc-msg')) $('acc-msg').textContent = 'Informations de compte enregistrées.';
        }

        // v497 : mémoire courte, seulement le temps de dessiner un écran (window._presMemo, voir render du chef)
        function isHunterPresentForDate(h, targetDate = D, targetSess = SESS) {
            const memo = window._presMemo;
            if (!memo || !h) return presenceCalcul(h, targetDate, targetSess);
            const k = h.id + '|' + targetDate + '|' + targetSess;
            let r = memo.get(k);
            if (r === undefined) { r = presenceCalcul(h, targetDate, targetSess); memo.set(k, r); }
            return r;
        }

        /* v556 : présent ou absent, par demi-journée. L'autre demi-journée n'est jamais effacée.
           « absentByDate » (journée entière) n'est plus écrit, mais il est toujours lu pour les anciennes données.
           v560 : on = 1 ou 0 (nombre) = réponse à un sondage relié à la battue ; true ou false = choix fait sur l'accueil, par le chef ou en signant.
           Le nombre sert à annuler la présence donnée par le sondage sans jamais toucher à un choix fait ailleurs. */
        function presenceDemi(h, d, sn, on) {
            const o = x => (x && typeof x === 'object' ? { ...x } : {}), au = String(sn) === '1' ? '2' : '1', kA = d + '_' + au;
            const pS = o(h.presentBySession), pD = o(h.presentByDate), ab = o(h.absentByDate), ss = (((s.battues || {})[d] || {}).sessions || {})[au] || {}, id = String(h.id);
            if (!(kA in pS)) {
                if (ab[d] === true) pS[kA] = false; // ancienne absence notée pour la journée
                else if (!on && ((pD[d] === true && !((d + '_' + sn) in pS)) /* ancienne présence notée pour la journée */ || (ss.consignesAck || {})[id] || Object.values(ss.as || {}).some(v => String(v) === id) || (ss.trackers || []).some(t => String(t && t.hunterId) === id))) pS[kA] = true;
            }
            pS[d + '_' + sn] = on === 1 || on === 0 ? on : Boolean(on); pD[d] = Boolean(on) || Boolean(pS[kA]); delete ab[d];
            return { presentByDate: pD, presentBySession: pS, absentByDate: ab };
        }
        /* noté absent (et pas seulement « n'a rien dit ») pour cette demi-journée */
        function absentDemi(h, d, sn) {
            if (!h || presenceCalcul(h, d, sn)) return false;
            const k = d + '_' + sn, p = h.presentBySession;
            return (p && typeof p === 'object' && k in p) ? !p[k] : Boolean((h.absentByDate || {})[d]);
        }
        function presenceCalcul(h, targetDate, targetSess) {
            if (!h) return false;
            const hid = String(h.id);
            const sessKey = `${targetDate}_${targetSess}`;
            if (h.presentBySession && typeof h.presentBySession === 'object' && sessKey in h.presentBySession) {
                return Boolean(h.presentBySession[sessKey]);
            }
            if (h.absentByDate && typeof h.absentByDate === 'object' && h.absentByDate[targetDate] === true) {
                return false;
            }
            if (h.presentByDate && typeof h.presentByDate === 'object' && targetDate in h.presentByDate) {
                return Boolean(h.presentByDate[targetDate]);
            }
            const rec = s.battues && s.battues[targetDate];
            const sess = rec && rec.sessions && rec.sessions[targetSess];
            const isSignedAck = Boolean(sess && sess.consignesAck && sess.consignesAck[hid]);
            if (isSignedAck) return true;
            const isAssignedPost = Boolean(sess && sess.as && Object.values(sess.as).some(v => String(v) === hid));
            const isAssignedTracker = Boolean(sess && Array.isArray(sess.trackers) && sess.trackers.some(t => String(t && t.hunterId) === hid));
            if (isAssignedPost || isAssignedTracker) return true;
            const todayIso = toIsoLocal(new Date());
            // v222 : l'ancien drapeau global h.present (resté à vrai pour tout le monde) ne compte plus ;
            // une présence = choix explicite du chasseur/chef, émargement ou poste attribué.
            return false;
        }
