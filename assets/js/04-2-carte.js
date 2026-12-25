        function extractLatLngRings(geom) {
            if (!geom || !geom.coordinates) return [];
            const conv = ring => (Array.isArray(ring) ? ring.map(pt => [+pt[1], +pt[0]]).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1])) : []);
            if (geom.type === 'Polygon') return geom.coordinates.map(conv).filter(r => r.length >= 3);
            if (geom.type === 'MultiPolygon') {
                const rings = [];
                geom.coordinates.forEach(poly => {
                    if (Array.isArray(poly)) poly.forEach(r => { const c = conv(r); if (c.length >= 3) rings.push(c); });
                });
                return rings;
            }
            return [];
        }

        async function resolveCommuneBoundaryGeoJson(communeLabel) {
            const raw = String(communeLabel || MOSSET_COMMUNE_LABEL).trim();
            const _cc = findCommuneByLabel(raw);
            if (_cc && !isMossetLabel(raw)) {
                const r0 = await fetch('https://geo.api.gouv.fr/communes/' + _cc[0] + '?format=geojson&geometry=contour');
                if (!r0.ok) throw new Error('HTTP ' + r0.status);
                return await r0.json();
            }
            if (isMossetLabel(raw)) {
                const r = await fetch('https://geo.api.gouv.fr/communes/66119?format=geojson&geometry=contour');
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return await r.json();
            }
            const cpMatch = raw.match(/\b(\d{5})\b/);
            const cp = cpMatch ? cpMatch[1] : '';
            const namePart = raw.replace(/\s*\([^)]*\)\s*/g, '').replace(/\b\d{5}\b/g, '').trim();
            const params = new URLSearchParams({ format: 'geojson', geometry: 'contour' });
            if (namePart) params.set('nom', namePart);
            if (cp) params.set('codePostal', cp);
            const r = await fetch('https://geo.api.gouv.fr/communes?' + params.toString());
            if (!r.ok) throw new Error('HTTP ' + r.status);
            const fc = await r.json();
            if (fc && Array.isArray(fc.features) && fc.features.length) {
                return fc.features[0];
            }
            return null;
        }

        async function loadOfficialMossetBoundary(zoomToFit = false) {
            if (!map || officialMossetLoading) return;
            officialMossetLoading = true;
            try {
                const targetCommune = s.commune || MOSSET_COMMUNE_LABEL;
                const feature = await resolveCommuneBoundaryGeoJson(targetCommune);
                const rings = extractLatLngRings(feature && feature.geometry);
                if (rings.length) {
                    if (officialMossetLayer) {
                        map.removeLayer(officialMossetLayer);
                        officialMossetLayer = null;
                    }
                    officialMossetLayer = L.polygon(rings, {
                        color: '#dc2626',
                        weight: 3.5,
                        opacity: 0.95,
                        fillColor: '#dc2626',
                        fillOpacity: 0.06,
                        interactive: false
                    });
                    if (!IS_MOSSET_PLACE && Number(s.weatherLat) === DEP.c[0] && Number(s.weatherLng) === DEP.c[1]) { // v242 : météo centrée sur la commune
                        try { const cb = L.polygon(rings).getBounds().getCenter(); s.weatherLat = Math.round(cb.lat * 10000) / 10000; s.weatherLng = Math.round(cb.lng * 10000) / 10000; } catch (e) {}
                    }
                    /* v532 : commune en plusieurs morceaux (Sallèles-Cabardès, Villefranche) : on garde le plus grand */
                    const aire = r => Math.abs(r.reduce((t, q, i) => { const n = r[(i + 1) % r.length]; return t + (q[0] - r[0][0]) * (n[1] - r[0][1]) - (n[0] - r[0][0]) * (q[1] - r[0][1]); }, 0));
                    const grand = rings.reduce((m, r) => aire(r) > aire(m) ? r : m, rings[0]);
                    if (grand && grand.length >= 3) {
                        s.mossetPts = grand.map(pt => [...pt]);
                        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {}
                    }
                    const effShowMosset = hunterPrefs.showMosset !== null ? Boolean(hunterPrefs.showMosset) : Boolean(s.showMosset);
                    if (effShowMosset) {
                        if (mosPoly) map.removeLayer(mosPoly);
                        officialMossetLayer.addTo(map);
                        const bnds = officialMossetLayer.getBounds();
                        if (bnds && bnds.isValid()) {
                            map.setMaxBounds(bnds.pad(0.08));
                            if (zoomToFit) {
                                map.invalidateSize();
                                map.fitBounds(bnds, { padding: [20, 20] });
                            }
                        }
                    }
                }
            } catch (e) {
            } finally {
                officialMossetLoading = false;
            }
        }

        function initMap() {
            if (typeof L === 'undefined') return;
            // v263 : la carte n'est bloquée sur Mosset que pour Mosset ; ailleurs elle se cale sur le contour de la commune
            const mossetBoundsLock = IS_MOSSET_PLACE ? L.latLngBounds([[42.615, 2.215], [42.740, 2.415]]) : undefined;
            map = L.map('map', {
                zoomControl: false,
                maxBounds: mossetBoundsLock,
                maxBoundsViscosity: 1.0,
                minZoom: 11
            }).setView(IS_MOSSET_PLACE ? [42.675, 2.314] : [Number(s.weatherLat) || DEP.c[0], Number(s.weatherLng) || DEP.c[1]], 12);
            if (!IS_MOSSET_PLACE) { // cadrage sur la commune, une seule fois, quand la carte est vraiment affichée et le contour connu
                let framed = false;
                const frame = () => {
                    if (framed || !Array.isArray(s.mossetPts) || s.mossetPts.length < 3) return;
                    const sz = map.getSize(); if (!sz.x || !sz.y) return;
                    framed = true; map.fitBounds(L.latLngBounds(s.mossetPts), { padding: [20, 20], animate: false });
                };
                map.on('resize', frame); map.whenReady(() => setTimeout(frame, 300)); window._frameCommune = frame;
            }
            L.control.zoom({ position: 'bottomright' }).addTo(map);
            /* v475 : plus de tuiles Google (accès direct non autorisé) ; satellite Esri, comme le reste de l'appli */
            const esriSat = () => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 19, attribution: '© Esri' });
            BL = {
                hyb: L.layerGroup([esriSat(), L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 19, opacity: 0.85 })]),
                sat: esriSat(),
                topo: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenTopoMap' }),
                ign: L.tileLayer(IGN_PLAN_URL, { maxZoom: 20, maxNativeZoom: 18, attribution: '© IGN' }),
                ignsat: L.tileLayer(IGN_ORTHO_URL, { maxZoom: 20, maxNativeZoom: 18, attribution: '© IGN' })
            };
            const initialLayer = (navigator.onLine === false) ? 'ign' : (['hyb', 'sat', 'topo', 'ign', 'ignsat'].includes(s.defaultMapLayer) ? s.defaultMapLayer : 'hyb');
            if ($('map-layer-sel')) $('map-layer-sel').value = initialLayer;
            curBase = BL[initialLayer].addTo(map);
            mosPoly = L.polygon(s.mossetPts, { color: '#dc2626', weight: 3.5, opacity: 0.95, fillColor: '#dc2626', fillOpacity: 0.06, interactive: false });
            ZL = L.layerGroup().addTo(map);
            TL = L.layerGroup().addTo(map);
            ML = L.layerGroup().addTo(map);
            // les noms n'apparaissent qu'en zoomant : on redessine quand le niveau de zoom change
            let _zoomBucket = map.getZoom() >= 15;
            map.on('moveend', () => { clearTimeout(window._dcT); window._dcT = setTimeout(() => { try { V2.declut2d(); } catch (e) {} }, 90); });
            map.on('zoomend', () => {
                pmxZoomSize();
                const nowBucket = map.getZoom() >= 13.5;
                if (nowBucket !== _zoomBucket) { _zoomBucket = nowBucket; try { syncMapLayers(); } catch (e) {} }
            });
            syncMapLayers();
            loadOfficialMossetBoundary(false).then(() => { if (window._frameCommune) window._frameCommune(); });
            startContinuousGpsTracking(false);
            setTimeout(() => map.invalidateSize(), 200);
        }

        function setBaseLayer(k) {
            if (!map || !BL || !BL[k]) return;
            map.removeLayer(curBase);
            curBase = (typeof V2 !== 'undefined' && V2.e3 && V2.e3.on) ? BL[k] : BL[k].addTo(map);
            try { V2.e3layer(); } catch (e) {}
        }

        function focusActiveBattueOnMap() {
            const sd = getSessionData(D, SESS);
            const chiefNow = isChiefAuthenticated();
            const activeZ = chiefNow ? (selectedZoneFilter || sd.zoneId || '') : ((typeof V2 !== 'undefined' && V2.hzZone) ? V2.hzZone(sd) : (sd.zoneId || '')); // v460 : le chasseur peut regarder une autre zone tant que la battue n'est pas publiée
            const zObj = (s.zones || []).find(z => z && String(z.id) === String(activeZ));
            const pts = [];

            if (zObj && Array.isArray(zObj.pts) && zObj.pts.length >= 3) {
                zObj.pts.forEach(pt => {
                    if (Array.isArray(pt) && Number.isFinite(+pt[0]) && Number.isFinite(+pt[1])) {
                        pts.push([+pt[0], +pt[1]]);
                    }
                });
            }

            if (canShowPostsOnMap(sd)) {
                (sd.trackers || []).forEach(tr => {
                    if (activeZ && tr.zoneId && String(tr.zoneId) !== String(activeZ)) return;
                    if (Number.isFinite(+tr.lat) && Number.isFinite(+tr.lng)) {
                        pts.push([+tr.lat, +tr.lng]);
                    }
                });
                (s.postes || []).forEach(p => {
                    if (!p || !Number.isFinite(+p.lat) || !Number.isFinite(+p.lng)) return;
                    if (zObj && !doesPostBelongToZone(p, zObj)) return;
                    if (!zObj && activeZ && String(p.zoneId || '') !== String(activeZ)) return;
                    pts.push([+p.lat, +p.lng]);
                });
            }

            if (!pts.length && Array.isArray(s.mossetPts) && s.mossetPts.length >= 3) {
                s.mossetPts.forEach(pt => {
                    if (Array.isArray(pt) && Number.isFinite(+pt[0]) && Number.isFinite(+pt[1])) {
                        pts.push([+pt[0], +pt[1]]);
                    }
                });
            }

            if (map && pts.length) {
                subTabs.territoire = 'map';
                go('territoire');
                setTimeout(() => {
                    map.invalidateSize();
                    if (pts.length === 1) {
                        map.setView(pts[0], 16);
                    } else {
                        map.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 16 });
                    }
                }, 120);
                return;
            }
            alert('Aucune zone ou position de battue définie pour cette séance.');
        }

        function focusMyPost() {
            const h = getCurrentHunter();
            const sd = getSessionData(D, SESS);
            const p = h ? getMyTodayPost(h.id, sd) : null;
            if (p && canShowPostsOnMap(sd) && map && p.lat && p.lng) {
                subTabs.territoire = 'map';
                go('territoire');
                setTimeout(() => map.setView([p.lat, p.lng], 16), 120);
                return;
            }
            alert('Votre poste s’affichera dès que l’admin aura défini la zone du jour et votre affectation.');
        }

        let userGpsMarker = null;
        let userGpsAccuracyCircle = null;
        let userGpsLatLng = null;
        let userGpsWatchId = null;

        function buildGpsPersonIcon() { // v320 : mon point GPS = le chasseur illustré, avec un halo bleu aux pieds
            return L.divIcon({
                className: 'lf',
                iconSize: [0, 0],
                html: `<div class="gps-moi" title="Ma position GPS"><div class="gps-moi-halo"></div><div class="gps-moi-halo h2"></div><img src="images/carte/moi.webp${typeof IMG_V !== 'undefined' ? IMG_V : ''}" alt="" draggable="false"></div>`
            });
        }

        function updateUserGpsMarker(lat, lng, accuracy = 0, centerMap = false) {
            if (!map || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
            userGpsLatLng = [lat, lng]; window._gpsAcc = Number(accuracy) || 0;
            if (userGpsAccuracyCircle) {
                userGpsAccuracyCircle.setLatLng(userGpsLatLng);
                if (accuracy > 0) userGpsAccuracyCircle.setRadius(Math.min(accuracy, 120));
            } else if (accuracy > 0) {
                userGpsAccuracyCircle = L.circle(userGpsLatLng, {
                    radius: Math.min(accuracy, 120),
                    color: '#2563eb',
                    weight: 1.5,
                    fillColor: '#3b82f6',
                    fillOpacity: 0.12,
                    interactive: false
                }).addTo(map);
            }
            if (!userGpsMarker) {
                userGpsMarker = L.marker(userGpsLatLng, {
                    icon: buildGpsPersonIcon(),
                    zIndexOffset: 2000,
                    interactive: true
                }).addTo(map);
                userGpsMarker.bindTooltip('Moi (GPS)', { direction: 'top', offset: [0, -14] });
                userGpsMarker.on('click', () => { try { V2.gpsMenu(); } catch (e) {} }); // v379 : toucher son bonhomme GPS → poser / déplacer un poste ici
            } else {
                userGpsMarker.setLatLng(userGpsLatLng);
                if (!map.hasLayer(userGpsMarker)) userGpsMarker.addTo(map);
            }
            if (centerMap) {
                map.setView(userGpsLatLng, Math.max(map.getZoom(), 16));
            }
            // v344 : en 3D, ma position (le chasseur) suit aussi
            try { if (typeof V2 !== 'undefined' && V2.e3 && V2.e3.on && V2.e3gps) V2.e3gps(); } catch (e) {}
        }

        function startContinuousGpsTracking(centerOnNext = false) {
            if (typeof navigator === 'undefined' || !navigator.geolocation) return;
            if (userGpsWatchId !== null) {
                if (centerOnNext && userGpsLatLng && map) {
                    map.setView(userGpsLatLng, Math.max(map.getZoom(), 16));
                }
                return;
            }
            let shouldCenter = Boolean(centerOnNext);
            try {
                userGpsWatchId = navigator.geolocation.watchPosition(
                    pos => {
                        const lat = pos.coords.latitude;
                        const lng = pos.coords.longitude;
                        const acc = pos.coords.accuracy || 0;
                        updateUserGpsMarker(lat, lng, acc, shouldCenter);
                        shouldCenter = false;
                    },
                    () => {},
                    { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
                );
            } catch (e) {}
        }

        function locateMe() {
            if (!map) return;
            if (typeof navigator === 'undefined' || !navigator.geolocation) {
                alert('GPS indisponible sur cet appareil.');
                return;
            }
            if (userGpsLatLng) {
                updateUserGpsMarker(userGpsLatLng[0], userGpsLatLng[1], 0, true);
            }
            navigator.geolocation.getCurrentPosition(
                pos => {
                    updateUserGpsMarker(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy || 0, true);
                    startContinuousGpsTracking(false);
                },
                () => alert('GPS indisponible. Vérifiez l’autorisation de localisation.'),
                { enableHighAccuracy: true, timeout: 12000, maximumAge: 5000 }
            );
        }

        function selectZoneFilter(zid) {
            selectedZoneFilter = zid || '';
            if (zid) {
                const sd = getSessionData(D, SESS);
                const zObj = (s.zones || []).find(x => String(x.id) === String(zid));
                if (zObj) {
                    sd.zoneId = zid;
                    sd.secteur = zObj.nom;
                    sd._zoneUpdatedAt = Date.now();
                    if (!s.battues || typeof s.battues !== 'object') s.battues = {};
                    if (!s.battues[D]) s.battues[D] = { activeSession: SESS, sessions: {} };
                    if (!s.battues[D].sessions || typeof s.battues[D].sessions !== 'object') s.battues[D].sessions = {};
                    s.battues[D].sessions[SESS] = {
                        ...(s.battues[D].sessions[SESS] || {}),
                        zoneId: zid,
                        secteur: zObj.nom,
                        _zoneUpdatedAt: sd._zoneUpdatedAt
                    };
                    if (typeof pushSharedChiefSliceNow === 'function') {
                        pushSharedChiefSliceNow(['battues']);
                    }
                    saveState({ immediate: true });
                }
            }
            syncMapLayers();
            renderAll();
            const z = (s.zones || []).find(x => String(x.id) === String(selectedZoneFilter));
            if (z && Array.isArray(z.pts) && z.pts.length >= 3 && map) {
                map.invalidateSize();
                map.fitBounds(L.latLngBounds(z.pts), { padding: [24, 24] });
            }
        }

        function getPolygonCenter(pts) {
            if (!Array.isArray(pts) || !pts.length) return [42.675, 2.314];
            let sumLat = 0, sumLng = 0;
            pts.forEach(pt => { sumLat += Number(pt[0]) || 0; sumLng += Number(pt[1]) || 0; });
            return [+(sumLat / pts.length).toFixed(6), +(sumLng / pts.length).toFixed(6)];
        }

        function setAppThemeFast(themeKey) {
            const k = ['forest', 'autumn', 'slate', 'dark'].includes(themeKey) ? themeKey : 'forest';
            s.uiTheme = k;
            if (typeof hunterPrefs === 'object' && hunterPrefs) {
                hunterPrefs.theme = k;
                try { localStorage.setItem(HUNTER_PREFS_KEY, JSON.stringify(hunterPrefs)); } catch (e) {}
            }
            applyVisualPreferences();
            document.querySelectorAll('[data-theme-btn]').forEach(btn => {
                const isAct = btn.getAttribute('data-theme-btn') === k;
                btn.classList.toggle('bg-[#153b2e]', isAct);
                btn.classList.toggle('text-white', isAct);
                btn.classList.toggle('border-[#153b2e]', isAct);
                btn.classList.toggle('bg-[#f9f6ef]', !isAct);
                btn.classList.toggle('text-[#13251e]', !isAct);
                btn.classList.toggle('border-[#d9d1c1]', !isAct);
            });
            saveState();
        }

        function previewCustomMapColor(key, hexVal) {
            const cleanHex = String(hexVal || '').trim();
            if (!cleanHex) return;
            s[key] = cleanHex;
            if (typeof hunterPrefs === 'object' && hunterPrefs) {
                hunterPrefs[key] = cleanHex;
            }
            document.querySelectorAll(`[data-map-color="${CSS.escape(key)}"]`).forEach(inp => {
                if (inp.value !== cleanHex) inp.value = cleanHex;
            });
            syncMapLayers();
        }

        function setCustomMapColor(key, hexVal) {
            const cleanHex = String(hexVal || '').trim();
            if (!cleanHex) return;
            previewCustomMapColor(key, cleanHex);
            try { localStorage.setItem(HUNTER_PREFS_KEY, JSON.stringify(hunterPrefs)); } catch (e) {}
            saveState();
        }

        function resetCustomMapColors() {
            const defaults = {
                mapMossetColor: '#dc2626',
                mapPostFreeColor: '#16a34a',
                mapPostBusyColor: '#ea580c',
                mapMyPostColor: '#0f766e',
                mapTrackerColor: '#2563eb'
            };
            Object.entries(defaults).forEach(([k, defHex]) => {
                delete s[k];
                if (typeof hunterPrefs === 'object' && hunterPrefs) delete hunterPrefs[k];
                document.querySelectorAll(`[data-map-color="${CSS.escape(k)}"]`).forEach(inp => {
                    inp.value = defHex;
                });
            });
            try { localStorage.setItem(HUNTER_PREFS_KEY, JSON.stringify(hunterPrefs)); } catch (e) {}
            syncMapLayers();
            saveState();
        }

        function syncMapLayers(opts = {}) {
            if (!map || !ZL || !TL || !ML || !mosPoly) return;
            // la carte suit la date et la demi-journée : si elles changent, on revient à la zone de cette séance
            const mapCtxKey = `${D}_${SESS}`;
            if (window._mapCtxKey !== mapCtxKey) { window._mapCtxKey = mapCtxKey; selectedZoneFilter = ''; }
            const terSec = $('v-territoire');
            const mapPanel = $('ter-panel-map');
            const isMapHidden = Boolean((terSec && terSec.classList.contains('hidden')) || (mapPanel && mapPanel.classList.contains('hidden')));
            if (isMapHidden && !opts.force) {
                _mapLayersDirty = true;
                return;
            }
            _mapLayersDirty = false;
            const mosCol = hunterPrefs.mapMossetColor || s.mapMossetColor || '#dc2626';
            const postFreeCol = hunterPrefs.mapPostFreeColor || s.mapPostFreeColor || '#16a34a';
            const postBusyCol = hunterPrefs.mapPostBusyColor || s.mapPostBusyColor || '#ea580c';
            const myPostCol = hunterPrefs.mapMyPostColor || s.mapMyPostColor || '#0f766e';
            const trackerCol = hunterPrefs.mapTrackerColor || s.mapTrackerColor || '#2563eb';

            mosPoly.setLatLngs(s.mossetPts);
            mosPoly.setStyle({ color: mosCol, fillColor: mosCol });
            if (officialMossetLayer && typeof officialMossetLayer.setStyle === 'function') {
                officialMossetLayer.setStyle({ color: mosCol, fillColor: mosCol });
            }
            const effShowMosset = hunterPrefs.showMosset !== null ? Boolean(hunterPrefs.showMosset) : Boolean(s.showMosset);
            if (effShowMosset) {
                if (officialMossetLayer) {
                    map.removeLayer(mosPoly);
                    officialMossetLayer.addTo(map);
                } else {
                    mosPoly.addTo(map);
                }
            } else {
                map.removeLayer(mosPoly);
                if (officialMossetLayer) map.removeLayer(officialMossetLayer);
            }

            ZL.clearLayers();
            pmxZoomSize(); // v303 : les icônes suivent le zoom
            drawKillMarkers(ZL, !(map.getZoom && map.getZoom() >= 13.5));
            if (hasLocal()) { const lm = L.marker([Number(s.localChasse.lat), Number(s.localChasse.lng)], { interactive: false, zIndexOffset: 500, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: localMarkerHtml(!(map.getZoom && map.getZoom() >= 13.5)) }) }).addTo(ZL); } // v303 : le local, toujours affiché
            TL.clearLayers();
            ML.clearLayers();

            const sd = getSessionData(D, SESS);
            const chiefNow = isChiefAuthenticated();
            const allowed = canShowPostsOnMap(sd);

            try { if (typeof V2 !== 'undefined' && V2.poiDraw) V2.poiDraw(ZL); } catch (e) {} // v372 : points d'intérêt, visibles par tous
            try { if (typeof V2 !== 'undefined' && V2.zoneSpecDraw) V2.zoneSpecDraw(ZL); } catch (e) {} // v372 : réserves et zones de non-tir, toujours affichées
            if (!allowed) { try { if (typeof V2 !== 'undefined' && V2.zlimPostes) V2.zlimPostes(ML, new Set(), ZL); } catch (e) {} return; } // v449 : postes et lignes d'une limite permanente toujours visibles

            const activeZ = chiefNow ? (selectedZoneFilter || sd.zoneId || '') : ((typeof V2 !== 'undefined' && V2.hzZone) ? V2.hzZone(sd) : (sd.zoneId || '')); // v460 : le chasseur peut regarder une autre zone tant que la battue n'est pas publiée
            const effShowAllZones = chiefNow && (hunterPrefs.showAllZones !== null ? Boolean(hunterPrefs.showAllZones) : Boolean(s.showAllZones));
            const zonesToShow = effShowAllZones ? (s.zones || []) : (activeZ ? (s.zones || []).filter(z => String(z.id) === String(activeZ)) : []);

            zonesToShow.forEach(z => {
                if (!Array.isArray(z.pts) || z.pts.length < 3) return;
                if (z.type === 'reserve' || z.type === 'nontir' || z.type === 'limite') return; // dessinées à part (V2.zoneSpecDraw)
                if (window._editingZoneContourId && String(z.id) === String(window._editingZoneContourId)) return;
                L.polygon(z.pts, { color: z.col || '#16a34a', weight: 3, fillOpacity: 0.18, interactive: false }).addTo(ZL);
                try { if (typeof V2 !== 'undefined' && V2.lgDraw) V2.lgDraw(ZL, z); } catch (e) {} // v447 : lignes de postes
                const ctr = getPolygonCenter(z.pts);
                L.marker(ctr, {
                    interactive: false,
                    icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<div class="zone-lbl"><span>${E(z.nom)}</span></div>` })
                }).addTo(ZL);
            });

                    if (window._editingZoneContourId && Array.isArray(window._editingZoneDraftPts) && window._editingZoneDraftPts.length >= 3) {
                const ez = (s.zones || []).find(x => String(x.id) === String(window._editingZoneContourId));
                const dPts = window._editingZoneDraftPts;
                const dCol = (ez && ez.col) || '#16a34a';
                L.polygon(dPts, { color: dCol, weight: 3, dashArray: '6 4', fillColor: dCol, fillOpacity: 0.22, interactive: false }).addTo(ZL);

                dPts.forEach((pt, idx) => {
                    if (!Array.isArray(pt) || pt.length < 2) return;
                    const vMarker = L.marker([pt[0], pt[1]], {
                        draggable: true,
                        interactive: true,
                        zIndexOffset: 900,
                        icon: L.divIcon({
                            className: 'lf',
                            iconSize: [32, 32],
                            iconAnchor: [16, 16],
                            html: `<div style="width:30px;height:30px;border-radius:9999px;background:${idx === window._zeSel ? '#facc15' : '#ffffff'};border:3px solid ${E(dCol)};box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#13251e;cursor:grab;touch-action:none">${idx + 1}</div>`
                        })
                    }).addTo(ZL);

                    vMarker.on('drag', (ev) => {
                        const ll = ev.target.getLatLng();
                        if (!ll) return;
                        window._editingZoneDraftPts[idx] = [+ll.lat.toFixed(6), +ll.lng.toFixed(6)];
                    });
                    vMarker.on('dragend', (ev) => {
                        const ll = ev.target.getLatLng();
                        if (!ll) return;
                        window._editingZoneDraftPts[idx] = [+ll.lat.toFixed(6), +ll.lng.toFixed(6)];
                        syncMapLayers({ force: true });
                    });
                    vMarker.on('click', () => { window._zeSel = idx; window._zeRenderPanel(ez); syncMapLayers({ force: true }); });
                    vMarker.on('contextmenu', (ev) => {
                        try { if (ev && ev.originalEvent) L.DomEvent.preventDefault(ev.originalEvent); } catch (e) {}
                        if (window._editingZoneDraftPts.length <= 3) {
                            alert('Une zone doit garder au moins 3 sommets.');
                            return;
                        }
                        window._editingZoneDraftPts.splice(idx, 1);
                        syncMapLayers({ force: true });
                    });

                    // Midpoint handle to insert a new vertex by hand
                    const nxtIdx = (idx + 1) % dPts.length;
                    const nxtPt = dPts[nxtIdx];
                    if (Array.isArray(nxtPt) && nxtPt.length >= 2) {
                        const midLat = +(((Number(pt[0]) + Number(nxtPt[0])) / 2)).toFixed(6);
                        const midLng = +(((Number(pt[1]) + Number(nxtPt[1])) / 2)).toFixed(6);
                        const midMarker = L.marker([midLat, midLng], {
                            interactive: true,
                            zIndexOffset: 800,
                            icon: L.divIcon({
                                className: 'lf',
                                iconSize: [24, 24],
                                iconAnchor: [12, 12],
                                html: `<div title="Ajouter un sommet ici" style="width:22px;height:22px;border-radius:9999px;background:#153b2e;color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;line-height:1;cursor:pointer">+</div>`
                            })
                        }).addTo(ZL);
                        midMarker.on('click', (ev) => {
                            try { if (ev && ev.originalEvent) L.DomEvent.stopPropagation(ev.originalEvent); } catch (e) {}
                            window._editingZoneDraftPts.splice(idx + 1, 0, [midLat, midLng]);
                            syncMapLayers({ force: true });
                        });
                    }
                });
            }

            // étiquette toujours visible : quelle date, quelle demi-journée, quelle zone
            const viewingOwnZone = !activeZ || String(activeZ) === String(sd.zoneId || '');
            const showNames = (map.getZoom && map.getZoom() >= 13.5);
            try {
                let badge = document.getElementById('map-ctx-badge');
                const cont = map.getContainer && map.getContainer();
                if (!badge && cont) {
                    badge = document.createElement('div');
                    badge.id = 'map-ctx-badge';
                    badge.style.cssText = 'position:absolute;left:8px;bottom:24px;z-index:900;background:rgba(15,46,36,.92);color:#f3ead8;font:800 11px "Plus Jakarta Sans",sans-serif;padding:5px 9px;border-radius:10px;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.35)';
                    cont.appendChild(badge);
                }
                if (badge) {
                    const zShown = (s.zones || []).find(x => String(x.id) === String(activeZ || sd.zoneId));
                    badge.innerHTML = `📅 ${E(fd(D))} · ${SESS === '2' ? 'Après-midi' : 'Matin'}${zShown ? ' · ' + E(zShown.nom) : ''}<br><span style="font-weight:700;font-size:10.5px;opacity:.9">🟢 libre · ⭕ attendu · 🟠 en place · 🔵 traqueur · zoomez pour les noms</span>`;
                }
            } catch (e) {}
            if (!window._selectedMovableTrackerId) window._selectedMovableTrackerId = '';
            (sd.trackers || []).forEach((tr, trIdx) => {
                if (!viewingOwnZone && tr.zoneId && String(tr.zoneId) !== String(activeZ)) return;
                if (!tr || !Number.isFinite(parseFloat(tr.lat)) || !Number.isFinite(parseFloat(tr.lng))) return; /* v501 : un traqueur sans position ne bloque plus la carte */
                const h = (s.hunters || []).find(x => String(x.id) === String(tr.hunterId));
                const rad = Math.max(20, Math.min(2000, +tr.radius || 150));
                const trId = String(tr.id || '');
                const sameHunterTrackers = (sd.trackers || []).filter(x => String(x.hunterId) === String(tr.hunterId));
                const multiIdx = sameHunterTrackers.length > 1 ? (sameHunterTrackers.findIndex(x => String(x.id) === trId) + 1) : 0;
                const trTag = tr.label ? ` · ${E(tr.label)}` : (multiIdx > 0 ? ` #${multiIdx}` : '');
                const trLabel = `${E(hnCourt(h) || 'Traqueur')}${trTag}`;
                const isMoveAllMode = chiefNow && activeMapToolMode === 'move-tracker';
                const isSelectedTrackerToMove = chiefNow && (isMoveAllMode || String(window._selectedMovableTrackerId) === trId);
                let radCircle = drawTrackerArrow(TL, tr, trackerCol, isSelectedTrackerToMove); // v320 : flèche du sens de traque
                const trMarker = L.marker([tr.lat, tr.lng], {
                    interactive: true,
                    draggable: isSelectedTrackerToMove,
                    icon: L.divIcon({
                        className: 'lf',
                        iconSize: [0, 0],
                        html: pmxHtml({ col: trackerCol, small: !showNames, style: 'cursor:' + (isSelectedTrackerToMove ? 'grab' : 'pointer') + ';' + (isSelectedTrackerToMove ? 'outline:3px solid #facc15;border-radius:14px;box-shadow:0 0 0 4px rgba(250,204,21,0.35)' : ''), title: isSelectedTrackerToMove ? 'Glisser-déposer pour déplacer ce traqueur' : 'Cliquer : déplacer, prélèvement, modifier ou supprimer', label: (showNames ? trLabel : 'Traqueur') + (isSelectedTrackerToMove ? ' · 📍' : ''), img: ((h && typeof V2 !== 'undefined' && V2.persoFig && V2.persoFig(h.id)) || MAP_IMG.traqueur), sub: '' })

                    })
                }).addTo(TL);
                if (chiefNow) {
                    trMarker.on('drag', (ev) => {
                        const pos = ev.target.getLatLng();
                        try { TL.removeLayer(radCircle); } catch (e) {} radCircle = drawTrackerArrow(TL, { ...tr, lat: pos.lat, lng: pos.lng }, trackerCol, true);
                    });
                    trMarker.on('dragend', (ev) => {
                        const pos = ev.target.getLatLng();
                        tr.lat = +pos.lat.toFixed(6);
                        tr.lng = +pos.lng.toFixed(6);
                        sd._trackersUpdatedAt = Date.now();
                        if (!isMoveAllMode) window._selectedMovableTrackerId = '';
                        const panel = $('map-tool-active-panel');
                        if (panel && isMoveAllMode) {
                            panel.innerHTML = `✓ <b>${trLabel}</b> déplacé. Vous pouvez déplacer un autre traqueur ou toucher la carte pour placer celui sélectionné.`;
                        }
                        if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                        if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                        if (typeof pushSharedChiefSliceNow === 'function') {
                            pushSharedChiefSliceNow(['battues', 'hunters']);
                        }
                        saveState({ immediate: true });
                        syncMapLayers();
                        renderAll();
                    });
                }
                trMarker.on('click', (ev) => {
                    try { if (ev && ev.originalEvent) L.DomEvent.stopPropagation(ev.originalEvent); } catch (e) {}
                    if (chiefNow && activeMapToolMode === 'move-tracker') {
                        window._selectedMovableTrackerId = trId;
                        const panel = $('map-tool-active-panel');
                        if (panel) {
                            panel.innerHTML = `<div class="font-bold text-white">📍 Traqueur <b>${trLabel}</b> sélectionné : glissez-le directement au doigt ou touchez sa nouvelle position sur la carte.</div>`;
                        }
                        syncMapLayers();
                        return;
                    }
                    if (typeof openMapTrackerActionsModal === 'function') {
                        openMapTrackerActionsModal(trId);
                    }
                });
            });

            let postsToShow = [];
            if (zonesToShow.length > 0) {
                const seenIds = new Set();
                zonesToShow.forEach(z => {
                    (s.postes || []).forEach(p => {
                        if (p && !seenIds.has(String(p.id)) && doesPostBelongToZone(p, z)) {
                            seenIds.add(String(p.id));
                            postsToShow.push(p);
                        }
                    });
                });
            } else {
                postsToShow = s.postes || [];
            }
            // les postes affectés à un chasseur depuis le carnet sont toujours affichés, quelle que soit la zone filtrée
            {
                const shownPostIds = new Set(postsToShow.map(p => String(p.id)));
                (s.postes || []).forEach(p => {
                    if (viewingOwnZone && p && (sd.as || {})[p.id] && !shownPostIds.has(String(p.id)) && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))) {
                        shownPostIds.add(String(p.id));
                        postsToShow.push(p);
                    }
                });
            }

            const canDragPosts = isChiefAuthenticated();
            if (!window._selectedMovablePostId) window._selectedMovablePostId = '';
            // v344 : une fois la battue enregistrée et publiée, les postes libres ne s'affichent plus (carte allégée) — sauf quand le chef utilise un outil de la carte
            const _rs = (((s.battues || {})[D] || {}).sessions || {})[SESS] || {};
            const _pub = Boolean(_rs.published || _rs.savedAt || _rs._carnetSavedAt), _outil = typeof activeMapToolMode !== 'undefined' && activeMapToolMode;
            const _cacheLibres = _pub && !_outil && Object.values(sd.as || {}).some(Boolean);
            /* v503 : pas de postes sur la carte tant que la zone n'est pas choisie (sauf avec un outil de la carte) */
            if (!activeZ && !_outil) postsToShow = postsToShow.filter(p => p && String(window._selectedMovablePostId) === String(p.id));
            const _drawnP = new Set();
            postsToShow.forEach(p => {
                const hid = (sd.as || {})[p.id];
                if (_cacheLibres && !hid && String(window._selectedMovablePostId) !== String(p.id)) return;
                const h = (s.hunters || []).find(x => String(x.id) === String(hid));
                const isMe = loggedHunterId && String(hid) === String(loggedHunterId);
                const isSelectedToMove = canDragPosts && String(window._selectedMovablePostId) === String(p.id);
                const bg = isMe ? myPostCol : (h ? postBusyCol : ((typeof V2 !== 'undefined' && V2.lgCol && V2.lgCol(p)) || postFreeCol));
                const mk = L.marker([p.lat, p.lng], {
                    draggable: isSelectedToMove,
                    icon: L.divIcon({
                        className: 'lf',
                        iconSize: [0, 0],
                        html: pmxHtml({ col: bg, cls: isMe ? '' : V2.npCls(p, sd), small: !showNames, style: isSelectedToMove ? 'outline:3px solid #facc15;border-radius:14px;box-shadow:0 0 0 4px rgba(250,204,21,0.35)' : ((typeof V2 !== 'undefined' && V2.lgSelStyle) ? V2.lgSelStyle(p) : ''), label: E(showNames ? posteCourt(p.numero) : (String(p.numero).replace(/^\s*poste\s*(n\s*[°o]?\s*)?/i, '').trim() || p.numero)) + (isMe ? ' · MOI' : '') + (isSelectedToMove ? ' · DÉPLACER' : ''), img: h ? ((typeof V2 !== 'undefined' && V2.persoFig && V2.persoFig(h.id)) || MAP_IMG.poste) : MAP_IMG.mirador, sub: (h && showNames) ? E(hnCourt(h)) : '' })

                    })
                });
                if (canDragPosts) {
                    let holdTimer = null;
                    let heldMoved = false;
                    const startHold = () => {
                        heldMoved = false;
                        clearTimeout(holdTimer);
                        holdTimer = setTimeout(() => {
                            window._selectedMovablePostId = String(p.id);
                            if (mk.dragging) mk.dragging.enable();
                            if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                try { navigator.vibrate(30); } catch (e) {}
                            }
                            syncMapLayers();
                        }, 420);
                    };
                    const cancelHold = () => {
                        clearTimeout(holdTimer);
                    };
                    mk.on('mousedown', startHold);
                    mk.on('touchstart', startHold);
                    mk.on('mouseup', cancelHold);
                    mk.on('touchend', cancelHold);
                    mk.on('dragstart', () => {
                        heldMoved = true;
                        clearTimeout(holdTimer);
                    });
                    mk.on('dragend', ev => {
                        const pos = ev.target.getLatLng();
                        p.lat = +pos.lat.toFixed(6);
                        p.lng = +pos.lng.toFixed(6);
                        posteAutoZones(p, true); // v319 : les zones suivent le poste déplacé
                        window._selectedMovablePostId = '';
                        saveState();
                        syncMapLayers();
                    });
                    mk.on('click', () => {
                        if (window._lgRelier && typeof V2 !== 'undefined' && V2.lgPick) { V2.lgPick(p.id); return; } // v451 : relier des postes en ligne
                        if (heldMoved) {
                            heldMoved = false;
                            return;
                        }
                        if (String(window._selectedMovablePostId) === String(p.id)) {
                            window._selectedMovablePostId = '';
                            syncMapLayers();
                        }
                        chiefEditPostModal(p.id);
                    });
                } else {
                    mk.on('click', () => openPostInfoModal(p.id));
                }
                mk.addTo(ML); _drawnP.add(String(p.id));
            });
            try { if (typeof V2 !== 'undefined' && V2.zlimPostes) V2.zlimPostes(ML, _drawnP, ZL); } catch (e) {} // v449
        }

