// Carnet d’Or — partie 4/8 (04-chef). Découpé de index.html sans changement de code.


        function getSafetyAckState(d = D, sn = SESS, hid = '') {
            if (!hid) return null;
            const targetHid = String(hid);
            const rec = s.battues && s.battues[d];
            if (rec && rec.sessions && typeof rec.sessions === 'object') {
                const sess = rec.sessions[sn];
                if (sess && sess.consignesAck && sess.consignesAck[targetHid]) {
                    return sess.consignesAck[targetHid];
                }
            }
            // v363 : l'émargement vaut pour UNE demi-journée (matin ou après-midi), plus de reprise de l'autre séance
            return null;
        }


        function declarePresenceFromHunterApp(forcePresent = null) {
            const me = getCurrentHunter();
            if (!me) {
                alert('Connectez-vous d’abord avec votre identifiant et votre code PIN.');
                return;
            }
            const hIdx = (s.hunters || []).findIndex(h => String(h.id) === String(me.id));
            if (hIdx === -1) return;

            const curPresent = isHunterPresentForDate(s.hunters[hIdx], D, SESS);
            const nextPresent = (typeof forcePresent === 'boolean') ? forcePresent : !curPresent;
            if (nextPresent) reviveDeletedDay(D, SESS);

            const prevDates = (s.hunters[hIdx].presentByDate && typeof s.hunters[hIdx].presentByDate === 'object')
                ? s.hunters[hIdx].presentByDate
                : {};
            const prevSess = (s.hunters[hIdx].presentBySession && typeof s.hunters[hIdx].presentBySession === 'object')
                ? s.hunters[hIdx].presentBySession
                : {};
            const prevAbs = (s.hunters[hIdx].absentByDate && typeof s.hunters[hIdx].absentByDate === 'object')
                ? s.hunters[hIdx].absentByDate
                : {};
            const nextAbs = { ...prevAbs };
            if (nextPresent) {
                delete nextAbs[D];
            } else {
                nextAbs[D] = true;
            }

            s.hunters[hIdx] = {
                ...s.hunters[hIdx],
                present: nextPresent,
                presentByDate: { ...prevDates, [D]: nextPresent },
                presentBySession: { ...prevSess, [`${D}_${SESS}`]: nextPresent },
                absentByDate: nextAbs
            };

            const nowPresTs = Date.now();
            s.hunters[hIdx]._presenceUpdatedAt = nowPresTs;
            try {
                if ((typeof navigator === 'undefined' || navigator.onLine !== false) && fbRef && typeof fbRef.child === 'function') {
                    const updatedMePatch = {
                        present: nextPresent,
                        presentByDate: s.hunters[hIdx].presentByDate,
                        presentBySession: s.hunters[hIdx].presentBySession,
                        absentByDate: s.hunters[hIdx].absentByDate,
                        _presenceUpdatedAt: nowPresTs
                    };
                    _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, nowPresTs + 5000);
                    syncNow();
                }
            } catch (e) {}
            s.updatedAt = nowPresTs;
            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
            if (typeof snapshotCurrentCommuneToVault === 'function') {
                snapshotCurrentCommuneToVault(false);
            }
            renderAll();
        }

        function signSafetyFromHunterApp() {
            const me = getCurrentHunter();
            if (!me) {
                alert('Connectez-vous d’abord avec votre identifiant et votre code PIN.');
                return;
            }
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
            const rec = s.battues[D];
            if (!rec.sessions || typeof rec.sessions !== 'object') {
                rec.sessions = {
                    '1': { zoneId: rec.zoneId || '', secteur: rec.secteur || '', consignes: rec.consignes || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: rec.as || {}, trackers: rec.trackers || [], incidents: [], consignesAck: {} },
                    '2': { zoneId: '', secteur: '', consignes: 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {} }
                };
            }
            if (!rec.sessions[SESS]) {
                rec.sessions[SESS] = { zoneId: '', secteur: '', consignes: 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {} };
            }
            const sess = rec.sessions[SESS];
            if (!sess.consignesAck || typeof sess.consignesAck !== 'object') sess.consignesAck = {};

            const timeStr = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
            const ackPayload = {
                at: timeStr,
                by: hn(me),
                signed: true
            };
            sess.consignesAck[me.id] = ackPayload;
            // v343 : plus de synchro avant d'avoir daté et enregistré la signature (elle se faisait écraser)
            const nowAckTs = Date.now();
            sess._ackUpdatedAt = nowAckTs;
            const hIdx = (s.hunters || []).findIndex(h => String(h.id) === String(me.id));
            if (hIdx !== -1) {
                const prevDates = (s.hunters[hIdx].presentByDate && typeof s.hunters[hIdx].presentByDate === 'object')
                    ? s.hunters[hIdx].presentByDate
                    : {};
                const prevSess = (s.hunters[hIdx].presentBySession && typeof s.hunters[hIdx].presentBySession === 'object')
                    ? s.hunters[hIdx].presentBySession
                    : {};
                const nextDates = { ...prevDates, [D]: true };
                const nextSess = { ...prevSess, [`${D}_${SESS}`]: true };
                s.hunters[hIdx] = {
                    ...s.hunters[hIdx],
                    present: true,
                    presentByDate: nextDates,
                    presentBySession: nextSess,
                    _presenceUpdatedAt: nowAckTs
                };
                try {
                    if ((typeof navigator === 'undefined' || navigator.onLine !== false) && fbRef && typeof fbRef.child === 'function') {
                        _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, nowAckTs + 5000);
                        if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                        syncNow();
                    }
                } catch (e) {}
            }
            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
            if (typeof snapshotCurrentCommuneToVault === 'function') {
                snapshotCurrentCommuneToVault(false);
            }
            renderAll();
        }

        const NAV_ICO = {
            accueil: '<path class="fl" d="M5.5 10.2 12 4.6l6.5 5.6V20h-13z"/><path d="M3 11.4 12 3.8l9 7.6"/><path d="M5.5 9.9V20h13V9.9"/><path d="M10 20v-5.2h4V20"/>',
            carte: '<circle class="fl" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="m15.9 8.1-2.2 5.6-5.6 2.2 2.2-5.6z"/><circle cx="12" cy="12" r=".6" fill="currentColor"/>',
            carnet: '<rect class="fl" x="5" y="4.5" width="14" height="16.5" rx="3"/><rect x="5" y="4.5" width="14" height="16.5" rx="3"/><path d="M9.2 4.5V3.6c0-.3.2-.6.6-.6h4.4c.4 0 .6.3.6.6v.9"/><path d="M8.6 10.2h6.8M8.6 14h6.8M8.6 17.6h3.8"/>',
            zones: '<path class="fl" d="m12 3.4 8.6 4.8L12 13 3.4 8.2z"/><path d="m12 3.4 8.6 4.8L12 13 3.4 8.2z"/><path d="m3.4 12.2 8.6 4.8 8.6-4.8"/><path d="m3.4 16.2 8.6 4.8 8.6-4.8"/>',
            equipe: '<circle class="fl" cx="9" cy="8" r="3.6"/><circle cx="9" cy="8" r="3.6"/><path d="M2.8 20c.4-3.5 3-5.6 6.2-5.6s5.8 2.1 6.2 5.6"/><path d="M16.2 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18.4 14.9c1.7.7 2.9 2.4 3.2 5.1"/>',
            gibier: '<circle class="fl" cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/><path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4"/>',
            reglages: '<path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle class="fl" cx="15.5" cy="7" r="2.6"/><circle cx="15.5" cy="7" r="2.6"/><circle class="fl" cx="9.5" cy="17" r="2.6"/><circle cx="9.5" cy="17" r="2.6"/>',
            saison: '<rect class="fl" x="3.5" y="12" width="4" height="8" rx="1.2"/><rect x="3.5" y="12" width="4" height="8" rx="1.2"/><rect class="fl" x="10" y="4" width="4" height="16" rx="1.2"/><rect x="10" y="4" width="4" height="16" rx="1.2"/><rect class="fl" x="16.5" y="9" width="4" height="11" rx="1.2"/><rect x="16.5" y="9" width="4" height="11" rx="1.2"/>',
            compte: '<circle class="fl" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path d="M4.5 20.4c.5-3.9 3.7-6.2 7.5-6.2s7 2.3 7.5 6.2"/>'
        };
        const navSvg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${NAV_ICO[k] || ''}</svg>`;
        const TABS = [
            ['saison', '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 'Saison'],
            ['territoire', '<path d="M9 3 3 5.5v15L9 18l6 3 6-2.5v-15L15 6zM9 3v15M15 6v15"/>', 'Carte'],
            ['accueil', '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/>', 'Accueil'],
            ['compte', '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', 'Compte'],
            ['reglages', '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', 'Réglages']
        ];

        const ALL_SECTIONS = ['accueil', 'territoire', 'action', 'saison', 'compte', 'reglages', 'chef'];

        let _hunterViewsDirty = true;
        let _mapLayersDirty = true;

        function go(t) {
            if ((t === 'carnet' || t === 'chef') && !isChiefAuthenticated()) {
                t = 'accueil';
            }
            if (t === 'accueil') {
                homeInteractiveMode = 'overview';
                homeOpenSection = 'jour';
                if ($('v-accueil')) $('v-accueil').scrollTop = 0;
            } else if (t === 'territoire') {
                subTabs.territoire = 'map';
                if ($('ter-panel-posts')) $('ter-panel-posts').scrollTop = 0;
            } else if (t === 'action') {
                subTabs.action = 'kill';
                if ($('act-panel-kill')) $('act-panel-kill').scrollTop = 0;
                if ($('act-panel-sec')) $('act-panel-sec').scrollTop = 0;
            } else if (t === 'saison') {
                subTabs.saison = 'bilan';
                if ($('sai-panel-bilan')) $('sai-panel-bilan').scrollTop = 0;
                if ($('sai-panel-equipe')) $('sai-panel-equipe').scrollTop = 0;
                if ($('sai-panel-bagues')) $('sai-panel-bagues').scrollTop = 0;
            } else if (t === 'compte') {
                hunterCompteOpen = { identifiant: false, permis: false, coordonnees: false, securite: false };
                if ($('v-compte')) $('v-compte').scrollTop = 0;
            } else if (t === 'reglages') {
                hunterRegOpen = { affichage: false, carte: false, notifs: false, securite: false, session: false };
                if ($('v-reglages')) $('v-reglages').scrollTop = 0;
            }
            const targetSection = (t === 'carnet') ? 'chef' : t;
            tab = targetSection;
            if ((t === 'carnet' || targetSection === 'chef') && typeof ChiefConsole !== 'undefined') {
                if (ChiefConsole.sess) ChiefConsole.sess();
                if (t === 'carnet' && ChiefConsole.setTabSilent) ChiefConsole.setTabSilent('carnet');
            }
            const _wasHidden = $('v-' + targetSection) && $('v-' + targetSection).classList.contains('hidden');
            ALL_SECTIONS.forEach(k => {
                const el = $('v-' + k);
                if (el) el.classList.toggle('hidden', k !== targetSection);
            });
            if (_wasHidden && $('v-' + targetSection)) { const _el = $('v-' + targetSection); _el.classList.remove('tab-in'); void _el.offsetWidth; _el.classList.add('tab-in'); setTimeout(() => _el.classList.remove('tab-in'), 400); } // v317 : apparition douce
            if (isChiefAuthenticated()) {
                updateChefBottomNav();
            } else {
                $('nav').className = 'grid grid-cols-5 gap-1 sm:gap-2 mx-1.5 sm:mx-3 mb-2.5 mt-1.5 p-2 rounded-[28px] bg-white shrink-0 border-2 border-[#d9d1c1]';
                $('nav').style.minHeight = '66px';
                $('nav').style.boxShadow = '0 8px 24px rgba(19, 37, 30, 0.14)';
                $('nav').innerHTML = TABS.map(([k, i, lbl]) => {
                    const on = k === t;
                    const isCenterHome = k === 'accueil';
                    const cls = isCenterHome ? ('home ' + (on ? 'map-tab-center is-active-map' : 'map-tab-center')) : (on ? 'on' : '');
                    const ik = k === 'territoire' ? 'carte' : k;
                    return `<button type="button" onclick="go('${k}')" title="${E(lbl || k)}" class="nvb ${cls}">${isCenterHome && IS_MOSSET_PLACE ? '<img class="nav-blason" src="images/blason-mosset.webp" alt="">' : navSvg(ik)}<span class="nav-lbl">${E(lbl || k)}</span></button>`;
                }).join('');
            }
            renderAll();
            if (targetSection === 'territoire' && subTabs.territoire === 'map' && map) {
                syncMapLayers({ force: true });
                setTimeout(() => map.invalidateSize(), 60);
            }
        }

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
                    if (!IS_MOSSET_PLACE && Number(s.weatherLat) === 42.6 && Number(s.weatherLng) === 2.5) { // v242 : météo centrée sur la commune
                        try { const cb = L.polygon(rings).getBounds().getCenter(); s.weatherLat = Math.round(cb.lat * 10000) / 10000; s.weatherLng = Math.round(cb.lng * 10000) / 10000; } catch (e) {}
                    }
                    if (rings[0] && rings[0].length >= 3) {
                        s.mossetPts = rings[0].map(pt => [...pt]);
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
            }).setView(IS_MOSSET_PLACE ? [42.675, 2.314] : [Number(s.weatherLat) || 42.6, Number(s.weatherLng) || 2.5], 12);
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
            const g = l => L.tileLayer('https://mt1.google.com/vt/lyrs=' + l + '&x={x}&y={y}&z={z}', { maxZoom: 20, attribution: '© Google' });
            BL = {
                hyb: g('y'),
                sat: g('s'),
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
            const activeZ = chiefNow ? (selectedZoneFilter || sd.zoneId || '') : (sd.zoneId || '');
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
            if (!allowed) return;

            const activeZ = chiefNow ? (selectedZoneFilter || sd.zoneId || '') : (sd.zoneId || '');
            const effShowAllZones = chiefNow && (hunterPrefs.showAllZones !== null ? Boolean(hunterPrefs.showAllZones) : Boolean(s.showAllZones));
            const zonesToShow = effShowAllZones ? (s.zones || []) : (activeZ ? (s.zones || []).filter(z => String(z.id) === String(activeZ)) : []);

            zonesToShow.forEach(z => {
                if (!Array.isArray(z.pts) || z.pts.length < 3) return;
                if (z.type === 'reserve' || z.type === 'nontir') return; // dessinées à part (V2.zoneSpecDraw)
                if (window._editingZoneContourId && String(z.id) === String(window._editingZoneContourId)) return;
                L.polygon(z.pts, { color: z.col || '#16a34a', weight: 3, fillOpacity: 0.18, interactive: false }).addTo(ZL);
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
                    badge.innerHTML = `📅 ${E(fd(D))} · ${SESS === '2' ? 'Après-midi' : 'Matin'}${zShown ? ' · ' + E(zShown.nom) : ''}<br><span style="font-weight:700;font-size:10.5px;opacity:.9">🟢 libre · 🟠 occupé · 🔵 traqueur · zoomez pour les noms</span>`;
                }
            } catch (e) {}
            if (!window._selectedMovableTrackerId) window._selectedMovableTrackerId = '';
            (sd.trackers || []).forEach((tr, trIdx) => {
                if (!viewingOwnZone && tr.zoneId && String(tr.zoneId) !== String(activeZ)) return;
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
                        html: pmxHtml({ col: trackerCol, small: !showNames, style: 'cursor:' + (isSelectedTrackerToMove ? 'grab' : 'pointer') + ';' + (isSelectedTrackerToMove ? 'outline:3px solid #facc15;border-radius:14px;box-shadow:0 0 0 4px rgba(250,204,21,0.35)' : ''), title: isSelectedTrackerToMove ? 'Glisser-déposer pour déplacer ce traqueur' : 'Cliquer : déplacer, prélèvement, modifier ou supprimer', label: (showNames ? trLabel : 'Traqueur') + (isSelectedTrackerToMove ? ' · 📍' : ''), img: MAP_IMG.traqueur, sub: '' })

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
            postsToShow.forEach(p => {
                const hid = (sd.as || {})[p.id];
                if (_cacheLibres && !hid && String(window._selectedMovablePostId) !== String(p.id)) return;
                const h = (s.hunters || []).find(x => String(x.id) === String(hid));
                const isMe = loggedHunterId && String(hid) === String(loggedHunterId);
                const isSelectedToMove = canDragPosts && String(window._selectedMovablePostId) === String(p.id);
                const bg = isMe ? myPostCol : (h ? postBusyCol : postFreeCol);
                const mk = L.marker([p.lat, p.lng], {
                    draggable: isSelectedToMove,
                    icon: L.divIcon({
                        className: 'lf',
                        iconSize: [0, 0],
                        html: pmxHtml({ col: bg, small: !showNames, style: isSelectedToMove ? 'outline:3px solid #facc15;border-radius:14px;box-shadow:0 0 0 4px rgba(250,204,21,0.35)' : '', label: E(showNames ? posteCourt(p.numero) : (String(p.numero).replace(/^\s*poste\s*(n\s*[°o]?\s*)?/i, '').trim() || p.numero)) + (isMe ? ' · MOI' : '') + (isSelectedToMove ? ' · DÉPLACER' : ''), img: h ? MAP_IMG.poste : MAP_IMG.mirador, sub: (h && showNames) ? E(hnCourt(h)) : '' })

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
                mk.addTo(ML);
            });
        }

        function renderKillFormHtml(prefix = '', prePid = '', preHid = '', lockPost = false, lockHunter = false) {
            const chiefMode = isChiefAuthenticated();
            const effLockPost = chiefMode ? false : Boolean(lockPost);
            const effLockHunter = chiefMode ? false : Boolean(lockHunter);
            const sd = getSessionData(D, SESS);
            const resolvedHid = preHid || (prePid ? ((sd.as || {})[prePid] || '') : (chiefMode ? '' : (loggedHunterId || '')));
            const allHunters = (s.hunters || []).filter(Boolean);
            const presentHunters = allHunters.filter(h =>
                isHunterPresentForDate(h, D, SESS) ||
                Object.values(sd.as || {}).map(String).includes(String(h.id)) ||
                (sd.trackers || []).some(t => String(t.hunterId) === String(h.id))
            );
            const presentIds = new Set(presentHunters.map(h => String(h.id)));
            const otherHunters = allHunters.filter(h => !presentIds.has(String(h.id)));
            const optHtml = h => `<option value="${E(h.id)}" ${String(h.id) === String(resolvedHid) ? 'selected' : ''}>${E((h.nom || '').toUpperCase())} ${E(h.prenom || '')}</option>`;
            let hunterOptsHtml = '<option value="">— Choisir un tireur —</option>';
            if (chiefMode && presentHunters.length) {
                hunterOptsHtml += `<optgroup label="✓ Chasseurs présents (${presentHunters.length})">${presentHunters.map(optHtml).join('')}</optgroup>`;
                if (otherHunters.length) {
                    hunterOptsHtml += `<optgroup label="Autres chasseurs">${otherHunters.map(optHtml).join('')}</optgroup>`;
                }
            } else {
                hunterOptsHtml += allHunters.map(optHtml).join('');
            }
            return `<form onsubmit="submitKillForm(event,'${prefix}')" class="space-y-2">
                <div class="kf-lab" style="margin-top:2px">1 · Espèce</div>
                <select id="${prefix}sp" class="in hidden" onchange="kfSync('${prefix}')">
                    ${ANI.map(([n, c]) => `<option value="${E(n)}" data-code="${E(c)}">${E(n)}${c ? ' (' + E(c) + ')' : ' (sans bague · hors plan de chasse)'}</option>`).join('')}
                </select>
                <div class="kf-sp" id="${prefix}spb">
                    ${ANI.map(([n, c], i) => `<button type="button" data-v="${E(n)}" class="${i === 0 ? 'on' : ''}" onclick="kfPick('${prefix}',this)">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco(n) : ''}${E(n)}<small>${c ? 'bague ' + E(c) : 'sans bague'}</small></button>`).join('')}
                </div>
                <div id="${prefix}ring" class="hidden kf-ring">
                    <div class="kf-lab">Bague · plan de chasse</div>
                    <select id="${prefix}src" class="in hidden">${gSources().map(x => `<option value="${E(x.id)}">${E(x.nom)}</option>`).join('')}</select>
                    <div class="kf-src${gSources().length < 2 ? ' hidden' : ''}" id="${prefix}srcb">${gSources().map((x, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-v="${E(x.id)}" onclick="kfSrc('${prefix}',this)">${E(x.nom)}</button>`).join('')}</div>
                    <input id="${prefix}br" class="kf-br" placeholder="N° de bague" autocomplete="off" autocapitalize="characters" enterkeyhint="done">
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div><label>Tireur</label><select id="${prefix}h" class="in" ${effLockHunter ? 'disabled' : ''} onchange="const pid=Object.keys((getSessionData(D,SESS).as||{})).find(k=>String(getSessionData(D,SESS).as[k])===String(this.value));if(pid&&$('${prefix}p')&&!${effLockPost})$('${prefix}p').value=pid">${hunterOptsHtml}</select></div>
                    <div><label>Poste</label><select id="${prefix}p" class="in" ${effLockPost ? 'disabled' : ''}><option value="">— Aucun poste —</option>${(s.postes || []).map(p => `<option value="${E(p.id)}" ${String(p.id) === String(prePid) ? 'selected' : ''}>${E(p.numero)} ${E(p.nom || '')}</option>`).join('')}</select></div>
                </div>
                <div class="kf-lab">3 · Poids approximatif (facultatif)</div>
                <div class="kf-w"><button type="button" aria-label="Moins 5 kilos" onclick="kfW('${prefix}',-5)">−</button><input id="${prefix}w" type="number" inputmode="decimal" min="0" step="0.5" placeholder="kg"><button type="button" class="plus" aria-label="Plus 5 kilos" onclick="kfW('${prefix}',5)">+</button></div>
                <button type="submit" class="kf-send">${chiefMode ? 'Enregistrer le prélèvement' : 'Envoyer au chef'}</button>
                <div id="${prefix}msg" class="text-xs font-extrabold text-[#153b2e]"></div>
            </form>`;
        }

        function kfSync(prefix) {
            const sp = $(prefix + 'sp'); if (!sp) return;
            const boar = sp.value === 'Sanglier';
            if ($(prefix + 'ring')) $(prefix + 'ring').classList.toggle('hidden', boar);
            document.querySelectorAll('#' + prefix + 'spb button').forEach(b => b.classList.toggle('on', b.dataset.v === sp.value));
        }
        function kfPick(prefix, btn) { const sp = $(prefix + 'sp'); if (!sp) return; sp.value = btn.dataset.v; kfSync(prefix); if (sp.value !== 'Sanglier') { const i = $(prefix + 'br'); if (i) setTimeout(() => i.focus(), 50); } }
        function kfSrc(prefix, btn) { const el = $(prefix + 'src'); if (el) el.value = btn.dataset.v; document.querySelectorAll('#' + prefix + 'srcb button').forEach(b => b.classList.toggle('on', b === btn)); }
        function kfW(prefix, d) { const i = $(prefix + 'w'); if (!i) return; const v = parseFloat(i.value); i.value = Math.max(0, (isNaN(v) ? 50 : v) + d); }

        function loadKillPhoto(inp, imgId) { return; // v240 : plus aucune photo dans l'appli

            const f = inp.files && inp.files[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = ev => {
                const img = new Image();
                img.onload = () => {
                    const c = document.createElement('canvas');
                    const ratio = Math.min(1, 560 / Math.max(img.width, img.height));
                    c.width = Math.round(img.width * ratio);
                    c.height = Math.round(img.height * ratio);
                    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                    photoData = c.toDataURL('image/jpeg', 0.6);
                    const el = $(imgId);
                    if (el) { el.src = photoData; el.classList.remove('hidden'); }
                };
                img.src = ev.target.result;
            };
            r.readAsDataURL(f);
        }

        function pushHunterKillsSliceNow() {
            try {
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
                if (!fbRef || typeof fbRef.child !== 'function') return;
                const nowKTs = Date.now();
                _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, nowKTs + 4000);
                const delD = (s && s.deletedBattues && typeof s.deletedBattues === 'object') ? s.deletedBattues : {};
                const delK = (s && s.deletedKillIds && typeof s.deletedKillIds === 'object') ? s.deletedKillIds : {};
                fbRef.child('kills').transaction(remoteKills => {
                    return mergeKillsLists(s.kills || [], Array.isArray(remoteKills) ? remoteKills : [], delD, delK);
                }, (err, committed, snap) => {
                    if (!err && committed && snap) {
                        const val = snap.val();
                        if (Array.isArray(val)) {
                            s.kills = val.filter(Boolean);
                            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                        }
                    }
                }, false).catch(() => {});
                if (Number.isFinite(Number(s.boarSeasonTotal))) {
                    fbRef.child('boarSeasonTotal').transaction(remoteBoar => {
                        const rVal = Math.max(0, Number(remoteBoar) || 0);
                        const lVal = Math.max(0, Number(s.boarSeasonTotal) || 0);
                        const declaredBoars = (s.kills || []).filter(k => k && stripAccents(k.sp || '').includes('sanglier')).length;
                        return Math.max(rVal, lVal, declaredBoars);
                    }).catch(() => {});
                }
            } catch (e) {}
        }

        function reviveDeletedDay(d, sn) { // v287 : une journée supprimée redevient visible dès qu'on y déclare un tir ou une présence
            try { if (s.deletedBattues && s.deletedBattues[d]) delete s.deletedBattues[d]; if (sn && s.deletedBattueSessions && s.deletedBattueSessions[d + '_' + sn]) delete s.deletedBattueSessions[d + '_' + sn]; } catch (e) {}
        }
        function submitKillForm(e, prefix) {
            e.preventDefault();
            reviveDeletedDay(D, SESS);
            const me = getCurrentHunter();
            const sd = getSessionData(D, SESS);
            const myPost = me ? getMyTodayPost(me.id, sd) : null;
            const spEl = $(prefix + 'sp');
            const sp = spEl ? spEl.value : 'Sanglier';
            const code = spEl?.selectedOptions?.[0]?.dataset?.code || '';
            const isBoar = sp === 'Sanglier';
            const src = isBoar ? '' : ($(prefix + 'src')?.value || 'A');
            const br = isBoar ? '' : ($(prefix + 'br')?.value.trim() || '');
            const chiefMode = isChiefAuthenticated();
            const hid = $(prefix + 'h')?.value || (chiefMode ? '' : (me ? String(me.id) : ''));
            let pid = $(prefix + 'p')?.value || '';
            if (!chiefMode) {
                if (myPost && pid && String(pid) !== String(myPost.id)) {
                    alert('Vous ne pouvez déclarer un prélèvement que sur votre propre poste affecté.');
                    return;
                }
                if (!pid && myPost) pid = String(myPost.id);
            }
            const w = $(prefix + 'w')?.value.trim() || '';
            const h = (s.hunters || []).find(x => String(x.id) === String(hid));
            const p = (s.postes || []).find(x => String(x.id) === String(pid));

            if (!Array.isArray(s.kills)) s.kills = [];
            s.kills.push({
                id: 'k' + Date.now(),
                date: D,
                session: SESS,
                src,
                sp,
                code,
                posteId: pid,
                hunterId: hid,
                poste: p ? `${p.numero} ${p.nom || ''}`.trim() : '',
                tireur: hn(h),
                w,
                br,
                photo: photoData,
                declaredByRole: isChiefAuthenticated() ? 'chief' : 'hunter',
                declaredById: me ? String(me.id) : '',
                validated: isChiefAuthenticated() ? true : false,
                validatedAt: isChiefAuthenticated() ? new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '',
                validatedBy: isChiefAuthenticated() ? (loggedHunterName || 'Chef de battue') : ''
            });

            if (isBoar && D >= (s.season || '1900-01-01') && D <= (s.seasonEnd || '2999-12-31')) {
                s.boarSeasonTotal = (Number(s.boarSeasonTotal) || 0) + 1;
            }

            photoData = '';
            if (!s.battues || typeof s.battues !== 'object') s.battues = {};
            if (!s.battues[D]) {
                s.battues[D] = {
                    activeSession: SESS,
                    sessions: {
                        '1': { zoneId: sd.zoneId || '', secteur: sd.secteur || '', consignes: sd.consignes || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: sd.as || {}, trackers: sd.trackers || [], incidents: sd.incidents || [], consignesAck: sd.consignesAck || {} },
                        '2': { zoneId: '', secteur: '', consignes: 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {} }
                    }
                };
            } else if (!s.battues[D].sessions || !s.battues[D].sessions[SESS]) {
                if (!s.battues[D].sessions) s.battues[D].sessions = {};
                s.battues[D].sessions[SESS] = { zoneId: sd.zoneId || '', secteur: sd.secteur || '', consignes: sd.consignes || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: sd.as || {}, trackers: sd.trackers || [], incidents: sd.incidents || [], consignesAck: sd.consignesAck || {} };
            }
            if (isChiefAuthenticated() && typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow(['battues', 'kills', 'boarSeasonTotal']);
            } else {
                pushHunterKillsSliceNow();
            }
            saveState({ immediate: true });
            renderAll();
            if ($(prefix + 'msg')) $(prefix + 'msg').textContent = `Prélèvement enregistré (${sp}).`;
        }

        function openKillModalForMyPost() {
            if (isChiefAuthenticated()) {
                openKillModal('', '', false, false);
                return;
            }
            const me = getCurrentHunter();
            const sd = getSessionData(D, SESS);
            const myPost = me ? getMyTodayPost(me.id, sd) : null;
            if (!myPost) {
                alert('Vous ne pouvez mettre un prélèvement que sur votre poste affecté.');
                return;
            }
            openKillModal(myPost.id, me.id, true, true);
        }

        function openHunterKillDeclaration() {
            const me = getCurrentHunter();
            if (!me) {
                alert('Connectez-vous pour déclarer un prélèvement.');
                return;
            }
            const sd = getSessionData(D, SESS);
            const myPost = getMyTodayPost(me.id, sd);
            openKillModal(myPost ? myPost.id : '', me.id, Boolean(myPost), true);
        }

        function openKillModal(prePid = '', preHid = '', lockPost = false, lockHunter = false) {
            photoData = '';
            const sd = getSessionData(D, SESS);
            const zObj = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || ''));
            const zBadge = (zObj && zObj.nom) ? ` · Zone : ${E(zObj.nom)}` : '';
            $('mc').innerHTML = `<div class="flex items-center justify-between gap-2"><div><h3 class="font-display font-extrabold text-base">Déclarer un prélèvement</h3><div class="text-[11px] font-bold text-[#235946]">${fd(D)} · ${E(sessLabel(SESS))}${zBadge}</div></div><button class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>` + renderKillFormHtml('m_', prePid, preHid, lockPost, lockHunter);
            $('modal').classList.remove('hidden');
        }

        function canUserModifyKill(k) {
            if (!k) return false;
            if (isChiefAuthenticated()) return true;
            const me = getCurrentHunter();
            if (!me) return false;
            if (k.declaredByRole === 'chief') return false;
            if (k.declaredById && String(k.declaredById) !== String(me.id)) return false;
            return String(k.hunterId || '') === String(me.id);
        }

        function deleteKill(killId) {
            if (!Array.isArray(s.kills)) return;
            const idx = s.kills.findIndex(x => x && String(x.id) === String(killId));
            if (idx === -1) return;
            const k = s.kills[idx];
            if (!canUserModifyKill(k)) {
                alert('Vous ne pouvez supprimer que vos propres prélèvements.');
                return;
            }
            if (!confirm(`Supprimer le prélèvement : ${k.sp || 'Gibier'}${k.tireur ? ' (' + k.tireur + ')' : ''} ?`)) return;
            if (k.sp === 'Sanglier' && k.date >= (s.season || '1900-01-01') && k.date <= (s.seasonEnd || '2999-12-31')) {
                s.boarSeasonTotal = Math.max(0, (Number(s.boarSeasonTotal) || 0) - 1);
            }
            if (k && k.id) {
                if (!s.deletedKillIds || typeof s.deletedKillIds !== 'object') s.deletedKillIds = {};
                s.deletedKillIds[String(k.id)] = true;
            }
            s.kills.splice(idx, 1);
            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
            if (isChiefAuthenticated() && typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow(['kills', 'deletedKillIds', 'boarSeasonTotal']);
            } else {
                pushHunterKillsSliceNow();
            }
            saveState({ immediate: true });
            renderAll();
        }

        function openEditKillModal(killId) {
            const k = (s.kills || []).find(x => x && String(x.id) === String(killId));
            if (!k) return;
            if (!canUserModifyKill(k)) {
                alert('Vous ne pouvez modifier que vos propres prélèvements.');
                return;
            }
            photoData = k.photo || '';
            const isBoar = k.sp === 'Sanglier';
            const chiefMode = isChiefAuthenticated();
            $('mc').innerHTML = `
                <div class="flex items-center justify-between gap-2">
                    <h3 class="font-display font-extrabold text-base text-[#13251e]">✏ Modifier le prélèvement</h3>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                </div>
                <form onsubmit="submitEditKillForm(event,'${E(k.id)}')" class="space-y-2 pt-1">
                    <label>Espèce</label>
                    <select id="ek_sp" class="in" onchange="const b=this.value=='Sanglier';$('ek_ring').classList.toggle('hidden',b)">
                        ${ANI.map(([n, c]) => `<option value="${E(n)}" data-code="${E(c)}" ${k.sp === n ? 'selected' : ''}>${E(n)}${c ? ' (' + E(c) + ')' : ' (sans bague)'}</option>`).join('')}
                    </select>
                    <div id="ek_ring" class="${isBoar ? 'hidden' : ''} grid grid-cols-2 gap-2">
                        <div>
                            <label>Plan de chasse</label>
                            <select id="ek_src" class="in">
                                ${(gSources().some(x => x.id === gKillSrc(k)) ? gSources() : gSources().concat([{ id: gKillSrc(k), nom: gSrcName(gKillSrc(k)) }])).map(x => `<option value="${E(x.id)}" ${gKillSrc(k) === x.id ? 'selected' : ''}>${E(x.nom)}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label>N° de bague</label>
                            <input id="ek_br" class="in" value="${E(k.br || '')}" placeholder="Ex. 1042">
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                            <label>Tireur</label>
                            <select id="ek_h" class="in" ${!chiefMode ? 'disabled' : ''}>
                                <option value="">— Choisir —</option>
                                ${(s.hunters || []).map(h => `<option value="${E(h.id)}" ${String(h.id) === String(k.hunterId || '') ? 'selected' : ''}>${E((h.nom || '').toUpperCase())} ${E(h.prenom || '')}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label>Poste</label>
                            <select id="ek_p" class="in">
                                <option value="">— Aucun poste —</option>
                                ${(s.postes || []).map(p => `<option value="${E(p.id)}" ${String(p.id) === String(k.posteId || '') ? 'selected' : ''}>${E(p.numero)} ${E(p.nom || '')}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label>Poids (kg, facultatif)</label>
                        <input id="ek_w" type="number" min="0" step="0.5" class="in" value="${E(k.w || '')}" placeholder="Ex. 65">
                    </div>
                    <div class="grid grid-cols-2 gap-2 pt-1">
                        <button type="submit" class="btn btn-accent text-xs py-2.5">Enregistrer</button>
                        <button type="button" onclick="closeModal();deleteKill('${E(k.id)}')" class="btn btn-danger text-xs py-2.5">🗑 Supprimer</button>
                    </div>
                </form>
            `;
            $('modal').classList.remove('hidden');
        }

        function submitEditKillForm(e, killId) {
            e.preventDefault();
            const idx = (s.kills || []).findIndex(x => x && String(x.id) === String(killId));
            if (idx === -1) return;
            const prev = s.kills[idx];
            if (!canUserModifyKill(prev)) {
                alert('Vous ne pouvez modifier que vos propres prélèvements.');
                closeModal();
                return;
            }
            const spEl = $('ek_sp');
            const sp = spEl ? spEl.value : prev.sp;
            const code = spEl?.selectedOptions?.[0]?.dataset?.code || '';
            const isBoar = sp === 'Sanglier';
            const wasBoar = prev.sp === 'Sanglier';
            const inSeason = prev.date >= (s.season || '1900-01-01') && prev.date <= (s.seasonEnd || '2999-12-31');
            if (inSeason) {
                if (!wasBoar && isBoar) s.boarSeasonTotal = (Number(s.boarSeasonTotal) || 0) + 1;
                else if (wasBoar && !isBoar) s.boarSeasonTotal = Math.max(0, (Number(s.boarSeasonTotal) || 0) - 1);
            }
            const src = isBoar ? '' : ($('ek_src')?.value || 'A');
            const br = isBoar ? '' : (($('ek_br')?.value || '').trim());
            const hid = $('ek_h')?.value || prev.hunterId || '';
            const pid = $('ek_p')?.value || '';
            const w = ($('ek_w')?.value || '').trim();
            const h = (s.hunters || []).find(x => String(x.id) === String(hid));
            const p = (s.postes || []).find(x => String(x.id) === String(pid));

            s.kills[idx] = {
                ...prev,
                sp,
                code,
                src,
                br,
                hunterId: hid,
                tireur: h ? hn(h) : (prev.tireur || ''),
                posteId: pid,
                poste: p ? `${p.numero} ${p.nom || ''}`.trim() : '',
                w,
                photo: photoData || prev.photo || ''
            };
            photoData = '';
            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
            if (isChiefAuthenticated() && typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow(['kills', 'boarSeasonTotal']);
            } else {
                pushHunterKillsSliceNow();
            }
            saveState({ immediate: true });
            closeModal();
            renderAll();
        }

        function renderTableauDeChasseHtml(showBackBtn = true) {
            const seasonKills = (s.kills || []).filter(k => k && k.date >= (s.season || '1900-01-01') && k.date <= (s.seasonEnd || '2999-12-31'));
            const boarKillsLogged = seasonKills.filter(k => k.sp === 'Sanglier').length;
            const boarTotal = Math.max(Number(s.boarSeasonTotal) || 0, boarKillsLogged);
            const cervidesKills = seasonKills.filter(k => k.sp && k.sp !== 'Sanglier');
            const cervidesTotal = cervidesKills.length;
            const grandTotal = boarTotal + cervidesTotal;

            const cervBySp = {};
            cervidesKills.forEach(k => {
                cervBySp[k.sp] = (cervBySp[k.sp] || 0) + 1;
            });
            const cervEntries = Object.entries(cervBySp).sort((a, b) => b[1] - a[1]);

            const rankMap = {};
            seasonKills.forEach(k => {
                const hObj = k.hunterId ? (s.hunters || []).find(h => String(h.id) === String(k.hunterId)) : null;
                const key = hObj ? String(hObj.id) : (k.tireur ? stripAccents(k.tireur) : '');
                const label = hObj ? hn(hObj) : (k.tireur || '');
                if (!key || !label) return;
                if (!rankMap[key]) rankMap[key] = { name: label, total: 0, boars: 0, cervides: 0 };
                rankMap[key].total += 1;
                if (k.sp === 'Sanglier') rankMap[key].boars += 1;
                else rankMap[key].cervides += 1;
            });
            const ranking = Object.values(rankMap).sort((a, b) => b.total - a.total || b.boars - a.boars || a.name.localeCompare(b.name));
            const medals = ['🥇', '🥈', '🥉'];

            return `
                <div class="sheet space-y-3" style="border-top:4px solid #b85d19">
                    <div class="rubrique-hdr">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#b85d19]">Saison ${E(s.seasonLabel || '2026-2027')}</div>
                            <div class="font-display font-extrabold text-base text-[#13251e]">🏆 Tableau de chasse</div>
                        </div>
                        ${showBackBtn ? `<button type="button" onclick="homeInteractiveMode='overview';renderAll()" class="btn btn-soft text-xs py-1 px-2.5">← Retour accueil</button>` : ''}
                    </div>

                    <div class="grid grid-cols-3 gap-2 text-center">
                        <div class="p-2.5 rounded-2xl bg-[#fffaf3] border-2 border-[#e6cfb3]">
                            <div class="text-lg leading-none">🐗</div>
                            <div class="font-display font-extrabold text-xl text-[#b85d19] mt-1">${boarTotal}</div>
                            <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#9a470e]">Sangliers</div>
                        </div>
                        <div class="p-2.5 rounded-2xl bg-[#f4fbf7] border-2 border-[#b7decb]">
                            <div class="text-lg leading-none">🦌</div>
                            <div class="font-display font-extrabold text-xl text-[#153b2e] mt-1">${cervidesTotal}</div>
                            <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#235946]">Cervidés</div>
                        </div>
                        <div class="p-2.5 rounded-2xl bg-white border-2 border-[#d9d1c1]">
                            <div class="text-lg leading-none">🏆</div>
                            <div class="font-display font-extrabold text-xl text-[#13251e] mt-1">${grandTotal}</div>
                            <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">Total saison</div>
                        </div>
                    </div>

                    ${cervEntries.length ? `
                        <div class="sheet-alt space-y-1.5">
                            <div class="text-[11px] font-extrabold text-[#153b2e]">🦌 Détail des cervidés prélevés</div>
                            <div class="flex flex-wrap gap-1.5">
                                ${cervEntries.map(([sp, cnt]) => `<span class="px-2.5 py-1 rounded-xl bg-white border border-[#d9d1c1] text-xs font-extrabold text-[#13251e]">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco(sp) : ''}${E(sp)} : <b class="text-[#153b2e]">${cnt}</b></span>`).join('')}
                            </div>
                        </div>
                    ` : ''}

                    <div class="space-y-1.5">
                        <div class="text-xs font-extrabold text-[#153b2e]">🏅 Classement des chasseurs (${ranking.length})</div>
                        ${ranking.length ? ranking.map((r, i) => `
                            <div class="sheet-alt !bg-white flex items-center justify-between gap-2 text-xs">
                                <div class="flex items-center gap-2 min-w-0">
                                    <span class="w-6 text-center font-extrabold shrink-0">${medals[i] || (i + 1) + '.'}</span>
                                    <div class="min-w-0">
                                        <div class="font-extrabold text-[#13251e] truncate">${E(r.name)}</div>
                                        <div class="text-[10.5px] font-bold text-slate-500">🐗 ${r.boars} sanglier(s) · 🦌 ${r.cervides} cervidé(s)</div>
                                    </div>
                                </div>
                                <span class="px-2.5 py-1 rounded-xl bg-[#153b2e] text-white font-extrabold text-xs shrink-0">${r.total}</span>
                            </div>
                        `).join('') : '<div class="text-xs text-slate-400 text-center py-3">Aucun prélèvement enregistré pour le moment.</div>'}
                    </div>
                </div>
            `;
        }

        function openHunterProfile(hid) {
            const h = (s.hunters || []).find(x => String(x.id) === String(hid));
            if (!h) return;
            const chiefMode = isChiefAuthenticated();
            const me = getCurrentHunter();
            const isSelf = Boolean(me && String(me.id) === String(h.id));
            const sd = getSessionData(D, SESS);
            const postObj = getMyTodayPost(h.id, sd);
            const seasonKills = getHunterSeasonKills(h);
            const battues = getHunterBattuesHistory(h.id);
            const permit = getPermitInfo(h);
            const canSeePermit = chiefMode || isSelf;

            $('mc').innerHTML = `<div class="flex items-start justify-between gap-2">
                <div>
                    <h3 class="font-display font-extrabold text-lg text-[#13251e]">${E((h.nom || '').toUpperCase())} ${E(h.prenom || '')}</h3>
                    <div class="text-xs font-bold text-[#235946]">${E(h.role || 'Chasseur')} · ${isHunterPresentForDate(h, D, SESS) ? 'Présent (' + fd(D) + ')' : 'Absent (' + fd(D) + ')'}</div>
                </div>
                <button class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
            </div>
            <div class="sheet-alt space-y-1 text-xs">
                <div><b>Saison ${E(s.seasonLabel || '')} :</b> ${seasonKills.length} gibier(s)</div>
                <div><b>Battues effectuées :</b> ${battues.length}</div>
                <div><b>Poste du jour :</b> ${postObj ? `${E(postObj.numero)} ${E(postObj.nom || '')}` : 'Non posté'}</div>
                ${canSeePermit ? `<div><b>Permis :</b> ${permit.numero ? E(permit.numero) : (permit.photoJointe ? 'Document joint' : 'Non renseigné')}</div>` : ''}
                ${(chiefMode && h.adresse) ? `<div><b>Adresse :</b> ${E(h.adresse)}</div>` : ''}
                ${h.telephone ? `<div><b>Téléphone :</b> <a href="tel:${E(h.telephone)}" class="underline font-bold text-[#153b2e]">${E(h.telephone)}</a></div>` : ''}
            </div>
            <div class="space-y-1 max-h-56 overflow-y-auto">
                <div class="text-xs font-extrabold text-[#153b2e]">Historique des battues</div>
                ${battues.length ? battues.map(b => `<div class="sheet-alt !py-1.5 text-xs flex items-center justify-between gap-2">
                    <div><b>${E(b.dateFr)}</b>${b.zone ? ` · ${E(b.zone)}` : ''}</div>
                    <div class="font-bold text-[#153b2e]">${E(b.post || 'Présent')}</div>
                </div>`).join('') : '<div class="text-xs text-slate-400">Aucune battue enregistrée.</div>'}
            </div>`;
            $('modal').classList.remove('hidden');
        }

        function closeModal() {
            $('modal').classList.add('hidden');
        }

        function openLb(src) {
            if (!src) return;
            $('lbi').src = src;
            $('lb').classList.remove('hidden');
        }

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
            chiefSetZone(newZone.id);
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

        function chiefSetSession(sn) {
            SESS = sn === '2' ? '2' : '1';
            const rec = s.battues && s.battues[D] ? s.battues[D] : { activeSession: SESS, sessions: {} };
            rec.activeSession = SESS;
            if (!s.battues || typeof s.battues !== 'object') s.battues = {};
            s.battues[D] = rec;
            saveState();
            syncMapLayers();
            renderAll();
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

        function chiefOpenMapTool(modeKind = 'drawZone') {
            chiefMapPickMode = modeKind;
            if (modeKind === 'drawZone') {
                const nom = ($('cz-nom')?.value || '').trim() || ('Zone ' + ((s.zones || []).length + 1));
                const col = $('cz-col')?.value || '#16a34a';
                chiefDraftZonePts = [];
                chiefDrawingZone = true;
                subTabs.territoire = 'map';
                go('territoire');
                setTimeout(() => {
                    if (!map) return;
                    map.invalidateSize();
                    const onTap = ev => {
                        const pt = [+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)];
                        chiefDraftZonePts.push(pt);
                        L.circleMarker(pt, { radius: 6, color: '#fff', fillColor: col, fillOpacity: 1 }).addTo(ML);
                        if (chiefDraftZonePts.length >= 2) {
                            L.polyline(chiefDraftZonePts, { color: col, weight: 3, dashArray: '5 4' }).addTo(ML);
                        }
                        if (chiefDraftZonePts.length >= 3) {
                            if (confirm(`Zone « ${nom} » (${chiefDraftZonePts.length} points). Enregistrer cette zone maintenant ? (Annuler pour continuer à poser des points)`)) {
                                map.off('click', onTap);
                                chiefDrawingZone = false;
                                chiefMapPickMode = null;
                                const newZone = { id: 'z_' + Date.now(), nom, col, pts: chiefDraftZonePts.slice() };
                                if (!Array.isArray(s.zones)) s.zones = [];
                                s.zones.push(newZone);
                                chiefDraftZonePts = [];
                                chiefSetZone(newZone.id);
                                go('chef');
                            }
                        }
                    };
                    map.on('click', onTap);
                    alert(`Touchez la carte pour poser les sommets de « ${nom} » (3 points minimum).`);
                }, 140);
            } else {
                chiefPendingPostCoords = null;
                subTabs.territoire = 'map';
                go('territoire');
                setTimeout(() => {
                    if (!map) return;
                    map.invalidateSize();
                    const onPlaceTap = ev => {
                        map.off('click', onPlaceTap);
                        chiefMapPickMode = null;
                        const lat = +ev.latlng.lat.toFixed(6);
                        const lng = +ev.latlng.lng.toFixed(6);
                        const sess = getSessionData(D, SESS);
                        const defaultNum = 'Poste N°' + ((s.postes || []).length + 1);
                        const numero = (prompt('Numéro du poste :', defaultNum) || '').trim() || defaultNum;
                        const nom = (prompt('Lieu-dit / repère (facultatif) :', '') || '').trim();
                        if (!Array.isArray(s.postes)) s.postes = [];
                        s.postes.push({
                            id: 'p_' + Date.now(),
                            numero,
                            nom,
                            zoneId: sess.zoneId || '',
                            zoneIds: sess.zoneId ? [sess.zoneId] : [],
                            lat,
                            lng
                        });
                        posteAutoZones(s.postes[s.postes.length - 1]);
                        saveState();
                        syncMapLayers();
                        go('chef');
                    };
                    map.on('click', onPlaceTap);
                    alert('Touchez l’emplacement exact du nouveau poste sur la carte.');
                }, 140);
            }
        }

        function chiefAddZone(e) {
            e.preventDefault();
            const nom = ($('cz-nom')?.value || '').trim();
            const col = $('cz-col')?.value || '#16a34a';
            if (!nom) return alert('Indiquez un nom de zone.');
            const center = map ? map.getCenter() : { lat: Number(s.weatherLat) || 42.675, lng: Number(s.weatherLng) || 2.314 };
            const dLat = 0.008, dLng = 0.011;
            const pts = [
                [+(center.lat + dLat).toFixed(6), +(center.lng - dLng).toFixed(6)],
                [+(center.lat + dLat).toFixed(6), +(center.lng + dLng).toFixed(6)],
                [+(center.lat - dLat).toFixed(6), +(center.lng + dLng).toFixed(6)],
                [+(center.lat - dLat).toFixed(6), +(center.lng - dLng).toFixed(6)]
            ];
            const newZone = { id: 'z_' + Date.now(), nom, col, pts };
            if (!Array.isArray(s.zones)) s.zones = [];
            s.zones.push(newZone);
            chiefSetZone(newZone.id);
        }

        function chiefRenameZone(zid, nextName) {
            const z = (s.zones || []).find(x => String(x.id) === String(zid));
            if (!z) return;
            z.nom = String(nextName || '').trim() || z.nom;
            const sess = chiefEnsureSessionObj();
            if (String(sess.zoneId) === String(zid)) sess.secteur = z.nom;
            saveState();
            syncMapLayers();
        }

        function chiefChangeZoneColor(zid, nextCol) {
            const z = (s.zones || []).find(x => String(x.id) === String(zid));
            if (!z) return;
            z.col = nextCol || '#16a34a';
            saveState();
            syncMapLayers();
            renderAll();
        }

        function chiefDeleteZone(zid) {
            if (!confirm('Supprimer cette zone ?')) return;
            if (!s.deletedZoneIds || typeof s.deletedZoneIds !== 'object') s.deletedZoneIds = {}; s.deletedZoneIds[String(zid)] = Date.now(); s.zones = (s.zones || []).filter(z => String(z.id) !== String(zid));
            if (String(selectedZoneFilter) === String(zid)) selectedZoneFilter = '';
            const sess = chiefEnsureSessionObj();
            if (String(sess.zoneId) === String(zid)) sess.zoneId = '';
            saveState();
            syncMapLayers();
            renderAll();
        }

        function chiefAddPost(e) {
            e.preventDefault();
            const numero = ($('cp-num')?.value || '').trim() || ('Poste N°' + ((s.postes || []).length + 1));
            const nom = ($('cp-nom')?.value || '').trim();
            const zid = $('cp-zone')?.value || getSessionData(D, SESS).zoneId || '';
            const center = map ? map.getCenter() : { lat: Number(s.weatherLat) || 42.675, lng: Number(s.weatherLng) || 2.314 };
            const lat = parseFloat($('cp-lat')?.value) || +center.lat.toFixed(6);
            const lng = parseFloat($('cp-lng')?.value) || +center.lng.toFixed(6);
            const notes = ($('cp-notes')?.value || '').trim();
            if (!Array.isArray(s.postes)) s.postes = [];
            s.postes.push({
                id: 'p_' + Date.now(),
                numero,
                nom,
                zoneId: zid,
                zoneIds: zid ? [zid] : [],
                lat,
                lng,
                notes
            });
            posteAutoZones(s.postes[s.postes.length - 1]);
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
                        ${(s.zones || []).map(z => `<option value="${E(z.id)}" ${String(z.id) === String(p.zoneId) ? 'selected' : ''}>${E(z.nom)}</option>`).join('')}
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

        function chiefAddHunter(e) {
            e.preventDefault();
            const prenom = ($('ch-pre')?.value || '').trim();
            const nom = ($('ch-nom')?.value || '').trim();
            if (!prenom && !nom) return alert('Renseignez au moins un prénom ou un nom.');
            const role = $('ch-role')?.value || 'Posté';
            const telephone = ($('ch-tel')?.value || '').trim();
            const permis = ($('ch-perm')?.value || '').trim();
            const email = ($('ch-mail')?.value || '').trim().toLowerCase();
            const pin = ($('ch-pin')?.value || '').trim() || String(Math.floor(1000 + Math.random() * 9000));
            const id = 'h_' + Date.now();
            const identifiant = `${stripAccents(prenom)}.${stripAccents(nom)}`.replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || id;
            if (!Array.isArray(s.hunters)) s.hunters = [];
            s.hunters.push({
                id,
                prenom,
                nom: nom.toUpperCase(),
                identifiant,
                email,
                pin,
                role,
                telephone,
                permis,
                present: true,
                presentByDate: { [D]: true }
            });
            saveState();
            renderLoginSelect();
            renderAll();
        }

        function chiefDeleteHunter(hid) {
            if (!confirm('Supprimer ce chasseur de la liste ?')) return;
            s.hunters = (s.hunters || []).filter(h => String(h.id) !== String(hid));
            try { if (typeof V2 !== 'undefined' && V2.pushDropHunter) V2.pushDropHunter(hid); } catch (e) {}
            const sess = chiefEnsureSessionObj();
            for (const k in sess.as) {
                if (String(sess.as[k]) === String(hid)) delete sess.as[k];
            }
            saveState();
            renderLoginSelect();
            renderAll();
        }

        function chiefToggleHunterPresence(hid) {
            const idx = (s.hunters || []).findIndex(h => String(h.id) === String(hid));
            if (idx === -1) return;
            const cur = isHunterPresentForDate(s.hunters[idx], D, SESS);
            const prevMap = (s.hunters[idx].presentByDate && typeof s.hunters[idx].presentByDate === 'object') ? s.hunters[idx].presentByDate : {};
            s.hunters[idx] = {
                ...s.hunters[idx],
                present: !cur,
                presentByDate: { ...prevMap, [D]: !cur }
            };
            saveState();
            renderAll();
        }

        function chiefToggleAck(hid) {
            const sess = chiefEnsureSessionObj();
            if (!hid) return;
            if (sess.consignesAck[hid]) {
                delete sess.consignesAck[hid];
            } else {
                const h = (s.hunters || []).find(x => String(x.id) === String(hid));
                sess.consignesAck[hid] = {
                    at: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                    by: h ? hn(h) : 'Chef de battue',
                    signed: true
                };
            }
            saveState();
            renderAll();
        }

        function chiefSaveConsignes() {
            const txt = ($('cc-consignes')?.value || '').trim();
            const sess = chiefEnsureSessionObj();
            sess.consignes = txt || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste';
            saveState();
            renderAll();
            alert('Consignes enregistrées pour la séance.');
        }

        function chiefSendCollectiveAlert() {
            const txt = ($('cc-consignes')?.value || '').trim() || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste';
            const sd = getSessionData(D, SESS);
            const zObj = (s.zones || []).find(z => String(z.id) === String(sd.zoneId));
            const zoneLabel = zObj ? zObj.nom : (sd.secteur || s.commune || 'Mosset');
            if (!Array.isArray(s.hunterAlerts)) s.hunterAlerts = [];
            s.hunterAlerts.unshift({
                id: 'alert_' + Date.now(),
                date: D,
                dateFr: fd(D),
                zone: zoneLabel,
                message: txt,
                sentAt: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
            });
            saveState();
            alert('Message collectif diffusé aux chasseurs.');
        }

        function chiefAdjustBoar(delta) {
            s.boarSeasonTotal = Math.max(0, (Number(s.boarSeasonTotal) || 0) + delta);
            saveState();
            renderAll();
        }

        function chiefSetTagQuota(code, field, val) {
            if (!Array.isArray(s.tags)) s.tags = [];
            let t = s.tags.find(x => x && x.c === code);
            if (!t) {
                t = { c: code, n: code, q: 0, o: 0 };
                s.tags.push(t);
            }
            t[field] = Math.max(0, parseInt(val, 10) || 0);
            saveState();
            renderAll();
        }

        function chiefSaveCarnetMeta() {
            const sess = chiefEnsureSessionObj();
            sess.chefBattue = ($('cc-chef-nom')?.value || '').trim();
            sess.heureDebutTraque = ($('cc-h-debut')?.value || '').trim();
            sess.heureFinTraque = ($('cc-h-fin')?.value || '').trim();
            sess.signalPose = Boolean($('cc-sig-pose')?.checked);
            sess.signalRetire = Boolean($('cc-sig-retire')?.checked);
            saveState();
            renderAll();
            alert('Informations de carnet enregistrées.');
        }

        function chiefUpdateSetting(key, val) {
            s[key] = val;
            saveState();
            syncMapLayers();
            renderAll();
        }

        function chiefAddCustomSafetyRule() {
            const inp = $('cc-new-rule');
            const txt = (inp?.value || '').trim();
            if (!txt) return;
            if (!Array.isArray(s.customSafetyRules)) s.customSafetyRules = [];
            s.customSafetyRules.push(txt);
            if (inp) inp.value = '';
            saveState();
            renderAll();
        }

        function chiefRemoveCustomSafetyRule(idx) {
            if (!Array.isArray(s.customSafetyRules)) return;
            s.customSafetyRules.splice(idx, 1);
            saveState();
            renderAll();
        }


        const ChiefConsole = (() => {
            let cTab = 'carnet';
            let carnetSection = 'zone'; // 'zone' | 'terrain' | 'horaires' | 'emargement'
            let terrSub = 'zones'; // 'zones' | 'postes'
            let gs = 'A';
            let eqQ = '';
            let postFilter = 'all';
            let regSec = '';
            let bannerMsg = '';
            let acctNotice = '';

            const ROLES = ['Posté', 'Traqueur', 'Traqueur et posté', 'Chef de battue'];
            const COL = [
                ['#7c4a27', 'Marron'], ['#dc2626', 'Rouge'], ['#eab308', 'Jaune'], ['#16a34a', 'Vert'],
                ['#2563eb', 'Bleu'], ['#ea580c', 'Orange'], ['#9333ea', 'Violet'], ['#db2777', 'Rose'],
                ['#64748b', 'Gris'], ['#1e293b', 'Noir'], ['#0d9488', 'Turquoise'], ['#c2a878', 'Beige']
            ];
            const RULES_66 = [
                "Port obligatoire et visible d'effets fluorescents (gilet / brassard / casquette haute visibilité) pour tous les participants en battue.",
                "Respect strict de l'angle de sécurité de 30° vis-à-vis de toute personne et tir fichant uniquement (interdiction de tirer dans la traque, vers les routes/chemins ou au-delà de la portée maîtrisée).",
                "Interdiction de charger l'arme avant d'être arrivé au poste et avant le signal de début de battue ; déchargement impératif hors poste, lors des déplacements ou dès le signal de fin de traque.",
                "Identification formelle et certaine du gibier avant tout tir, dans le respect des règles FDC 66 / SDGC, des jours autorisés et des bracelets / carnets.",
                "Pose visible de panneaux « Chasse en cours » sur les voies d'accès à la zone de battue avant le début, puis retrait en fin de séance.",
                "Interdiction formelle de consommer de l'alcool ou des stupéfiants avant et pendant la battue."
            ];

            function sess() {
                if (!s.battues || typeof s.battues !== 'object') s.battues = {};
                if (!s.battues[D]) {
                    s.battues[D] = {
                        activeSession: SESS,
                        sessions: {
                            '1': { zoneId: '', secteur: '', consignes: s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {}, consignesSent: {} },
                            '2': { zoneId: '', secteur: '', consignes: s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {}, consignesSent: {} }
                        }
                    };
                }
                const rec = s.battues[D];
                if (!rec.sessions || typeof rec.sessions !== 'object') rec.sessions = {};
                if (!rec.sessions[SESS]) {
                    rec.sessions[SESS] = { zoneId: '', secteur: '', consignes: s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {}, consignesSent: {} };
                }
                const obj = rec.sessions[SESS];
                if (!obj.as || typeof obj.as !== 'object') obj.as = {};
                if (!Array.isArray(obj.trackers)) obj.trackers = [];
                if (!Array.isArray(obj.incidents)) obj.incidents = [];
                if (!obj.consignesAck || typeof obj.consignesAck !== 'object') obj.consignesAck = {};
                if (!obj.consignesSent || typeof obj.consignesSent !== 'object') obj.consignesSent = {};
                return obj;
            }

            function admins() {
                if (!Array.isArray(s.admins)) {
                    s.admins = isActiveCommuneNonMosset() ? [] : [
                        { id: 'adm_remi', prenom: 'Rémy', nom: 'JACOBI', identifiant: 'remi.jacoby', email: 'remi.jacoby@acca-mosset.fr', telephone: '', role: 'Administrateur' },
                        { id: 'adm_damien', prenom: 'Damien', nom: 'JACOBI', identifiant: 'damien.jacoby', email: 'damien.jacoby@acca-mosset.fr', telephone: '', role: 'Administrateur' }
                    ];
                }
                return s.admins;
            }

            function setTabSilent(t) {
                if (t === 'zones') { cTab = 'territoire'; terrSub = 'zones'; }
                else if (t === 'postes') { cTab = 'territoire'; terrSub = 'postes'; }
                else { cTab = t; }
            }

            function setTab(t) {
                setTabSilent(t);
                if (typeof tab !== 'undefined' && tab !== 'chef') {
                    go('chef');
                    return;
                }
                if (typeof updateChefBottomNav === 'function') updateChefBottomNav();
                render();
                const chefEl = $('v-chef');
                if (chefEl) chefEl.scrollTop = 0;
            }

            function setTerrSub(sub) { terrSub = sub; render(); }
            function setRegSec(sec) { regSec = sec; render(); }

            function setCarnetSection(sec) {
                syncCarnetDraftInputsToSession();
                carnetSection = ['zone', 'terrain', 'horaires', 'emargement'].includes(sec) ? sec : 'zone';
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                render();
            }

            function startNewFreshBattueSession() {
                const targetLabel = `${fd(D)} (${sessLabel(SESS)})`;
                const nbK = (s.kills || []).filter(k => k && k.date === D && String(k.session || '1') === String(SESS)).length;
                if (!confirm(`Remettre à zéro tout le carnet du ${targetLabel} ?\n\nTout est effacé pour cette séance : zone, chef, horaires, postes attribués, présences et équipe du jour, traqueurs, signatures des consignes, incidents${nbK ? ' et ' + nbK + ' prélèvement' + (nbK > 1 ? 's' : '') : ''}.\n\nOn repart sur un carnet vierge. Cette action ne peut pas être annulée.`)) {
                    return;
                }
                window._manualSessionOverride = true;
                if (!s.battues || typeof s.battues !== 'object') s.battues = {};
                if (!s.battues[D]) s.battues[D] = { activeSession: SESS, sessions: {} };
                if (!s.battues[D].sessions) s.battues[D].sessions = {};
                const nowReset = Date.now();
                s.battues[D].activeSession = SESS;
                s.battues[D]._activeSessionUpdatedAt = nowReset;
                s.battues[D].sessions[SESS] = {
                    zoneId: '',
                    secteur: '',
                    chefBattue: loggedHunterName || '',
                    secretaireBattue: '',
                    heureDebutTraque: '',
                    heureFinTraque: '',
                    heureCloture: '',
                    signalPose: false,
                    signalRetire: false,
                    signalNotes: '',
                    consignes: s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste',
                    as: {},
                    trackers: [],
                    incidents: [],
                    consignesAck: {},
                    consignesSent: {},
                    published: false,
                    savedAt: '',
                    _zoneUpdatedAt: nowReset,
                    _asUpdatedAt: nowReset,
                    _trackersUpdatedAt: nowReset,
                    _ackUpdatedAt: nowReset,
                    _resetAt: nowReset,
                    _carnetSavedAt: nowReset
                };
                // v302 : remise à zéro complète de la séance (prélèvements et présences compris)
                const goneK = (s.kills || []).filter(k => k && k.date === D && String(k.session || '1') === String(SESS));
                if (goneK.length) {
                    if (!s.deletedKillIds || typeof s.deletedKillIds !== 'object') s.deletedKillIds = {};
                    goneK.forEach(k => { if (k.id) s.deletedKillIds[String(k.id)] = true; if (k.sp === 'Sanglier' && k.date >= (s.season || '1900-01-01') && k.date <= (s.seasonEnd || '2999-12-31')) s.boarSeasonTotal = Math.max(0, (Number(s.boarSeasonTotal) || 0) - 1); });
                    const ids = new Set(goneK.map(k => String(k.id)));
                    s.kills = s.kills.filter(k => !(k && ids.has(String(k.id))));
                }
                (s.hunters || []).forEach(h => {
                    if (!h) return;
                    const pb = { ...(h.presentBySession || {}) }; delete pb[D + '_' + SESS];
                    const autre = Object.keys(pb).some(k => k.startsWith(D + '_') && pb[k]);
                    h.presentBySession = pb;
                    if (!autre) { if (h.presentByDate) { h.presentByDate = { ...h.presentByDate }; delete h.presentByDate[D]; } if (h.absentByDate) { h.absentByDate = { ...h.absentByDate }; delete h.absentByDate[D]; } h.present = false; }
                    h._presenceUpdatedAt = nowReset;
                });
                selectedZoneFilter = '';
                if (typeof saveState === 'function') saveState({ immediate: true });
                carnetSection = 'zone';
                bannerMsg = `Carnet remis à zéro pour ${targetLabel}. Cliquez sur « 💾 Enregistrer » pour publier aux chasseurs.`;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                if (typeof syncMapLayers === 'function') syncMapLayers();
                render();
            }

            function setCarnetTimeNow(fieldId, fieldName) {
                const hhmm = new Date().toTimeString().slice(0, 5);
                const el = $(fieldId);
                if (el) el.value = hhmm;
                draftCarnetField(fieldName, hhmm, false);
                render();
            }

            function setSess(sn) {
                syncCarnetDraftInputsToSession();
                window._manualSessionOverride = true;
                SESS = sn === '2' ? '2' : '1';
                if (!s.battues || typeof s.battues !== 'object') s.battues = {};
                const nowSw = Date.now();
                if (!s.battues[D]) {
                    s.battues[D] = {
                        activeSession: SESS,
                        _activeSessionUpdatedAt: nowSw,
                        sessions: {
                            '1': { zoneId: '', secteur: '', consignes: s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {}, consignesSent: {}, published: false },
                            '2': { zoneId: '', secteur: '', consignes: s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {}, consignesSent: {}, published: false }
                        }
                    };
                } else {
                    s.battues[D].activeSession = SESS;
                    s.battues[D]._activeSessionUpdatedAt = nowSw;
                    if (!s.battues[D].sessions || typeof s.battues[D].sessions !== 'object') s.battues[D].sessions = {};
                    if (!s.battues[D].sessions[SESS]) {
                        s.battues[D].sessions[SESS] = { zoneId: '', secteur: '', consignes: s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste', as: {}, trackers: [], incidents: [], consignesAck: {}, consignesSent: {}, published: false };
                    }
                }
                hunterHistDate = D;
                hunterHistSess = SESS;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                if (typeof syncMapLayers === 'function') syncMapLayers();
                render();
            }

            function setZone(zid) {
                syncCarnetDraftInputsToSession();
                cTab = 'carnet';
                tab = 'chef';
                window._manualSessionOverride = true;
                const cleanZid = String(zid || '').trim();
                const obj = sess();
                const nowZ = Date.now();
                obj.zoneId = cleanZid;
                const z = (s.zones || []).find(x => String(x.id) === cleanZid);
                if (z) {
                    obj.secteur = z.nom;
                } else if (!cleanZid) {
                    obj.secteur = '';
                }
                obj._zoneUpdatedAt = nowZ;
                obj._secteurUpdatedAt = nowZ;
                if (s.battues && s.battues[D]) {
                    s.battues[D].activeSession = SESS;
                    s.battues[D]._activeSessionUpdatedAt = nowZ;
                }
                selectedZoneFilter = cleanZid;
                _hunterViewsDirty = true;
                _mapLayersDirty = true;
                bannerMsg = cleanZid
                    ? `Zone « ${z ? z.nom : cleanZid} » sélectionnée en brouillon (cliquez sur « 💾 Enregistrer » pour diffuser aux chasseurs).`
                    : 'Zone retirée en brouillon.';
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                if (typeof syncMapLayers === 'function') syncMapLayers();
                render();
            }

            function draftCarnetField(field, val) {
                const obj = sess();
                if (!field) return;
                const nowD = Date.now();
                obj[field] = val;
                if (field === 'secteur') {
                    obj._secteurUpdatedAt = nowD;
                    obj._zoneUpdatedAt = Math.max(Number(obj._zoneUpdatedAt) || 0, nowD);
                } else {
                    obj._carnetDraftUpdatedAt = nowD;
                }
                if (s.battues && s.battues[D]) {
                    s.battues[D].activeSession = SESS;
                }
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
            }

            function saveCarnet() {
                const obj = sess();
                const nowSave = Date.now();
                syncCarnetDraftInputsToSession(obj, nowSave);
                obj._carnetSavedAt = nowSave;
                obj._carnetDraftUpdatedAt = Math.max(Number(obj._carnetDraftUpdatedAt) || 0, nowSave);
                obj._zoneUpdatedAt = Math.max(Number(obj._zoneUpdatedAt) || 0, nowSave);
                obj._asUpdatedAt = Math.max(Number(obj._asUpdatedAt) || 0, nowSave);
                obj._trackersUpdatedAt = Math.max(Number(obj._trackersUpdatedAt) || 0, nowSave);
                obj.published = true;
                if (s.deletedBattues && s.deletedBattues[D]) delete s.deletedBattues[D];
                if (s.deletedBattueSessions) {
                    delete s.deletedBattueSessions[`${D}_1`];
                    delete s.deletedBattueSessions[`${D}_2`];
                }
                const tStr = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                obj.savedAt = `${fd(D)} à ${tStr}`;
                if (!s.battues || typeof s.battues !== 'object') s.battues = {};
                if (!s.battues[D]) s.battues[D] = { activeSession: SESS, sessions: {} };
                if (!s.battues[D].sessions || typeof s.battues[D].sessions !== 'object') s.battues[D].sessions = {};
                s.battues[D].sessions[SESS] = obj;
                s.battues[D].activeSession = SESS;
                s.battues[D]._activeSessionUpdatedAt = nowSave;
                s.updatedAt = nowSave;
                _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, nowSave + 15000);
                bannerMsg = `Carnet enregistré et publié le ${obj.savedAt} (${sessLabel(SESS)}).`;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                syncMapLayers();
                renderAll();
                render();
                if (typeof pushSharedChiefSliceNow === 'function') {
                    pushSharedChiefSliceNow(['battues', 'zones', 'postes', 'hunters', 'kills', 'boarSeasonTotal', 'deletedBattues', 'deletedBattueSessions', 'deletedHunterIds']);
                }
                saveState({ immediate: true });
                try { if (typeof V2 !== 'undefined' && V2.pushCarnet) V2.pushCarnet(obj); } catch (e) {}
            }

            function toggleAck(hid) {
                const obj = sess();
                if (!hid) return;
                const key = String(hid);
                const hIdx = (s.hunters || []).findIndex(x => String(x.id) === key); // v343 : défini pour toute la fonction (sinon la signature n'était jamais enregistrée)
                if (obj.consignesAck[key]) {
                    delete obj.consignesAck[key];
                } else {
                    const h = hIdx !== -1 ? s.hunters[hIdx] : null;
                    obj.consignesAck[key] = {
                        at: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                        by: h ? hn(h) : (loggedHunterName || 'Chef'),
                        signed: true
                    };
                    if (hIdx !== -1) {
                        const prev = (s.hunters[hIdx].presentByDate && typeof s.hunters[hIdx].presentByDate === 'object') ? s.hunters[hIdx].presentByDate : {};
                        const prevSess = (s.hunters[hIdx].presentBySession && typeof s.hunters[hIdx].presentBySession === 'object') ? s.hunters[hIdx].presentBySession : {};
                        const prevAbs = (s.hunters[hIdx].absentByDate && typeof s.hunters[hIdx].absentByDate === 'object') ? s.hunters[hIdx].absentByDate : {};
                        const nextAbs = { ...prevAbs };
                        delete nextAbs[D];
                        s.hunters[hIdx] = {
                            ...s.hunters[hIdx],
                            present: true,
                            presentByDate: { ...prev, [D]: true },
                            presentBySession: { ...prevSess, [`${D}_${SESS}`]: true },
                            absentByDate: nextAbs
                        };
                    }
                }
                window._manualSessionOverride = true;
                const nowTogAckTs = Date.now();
                obj._ackUpdatedAt = nowTogAckTs;
                if (hIdx !== -1 && s.hunters[hIdx]) {
                    s.hunters[hIdx]._presenceUpdatedAt = nowTogAckTs;
                }
                _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, nowTogAckTs + 12000);
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                render();
                if (typeof pushSharedChiefSliceNow === 'function') {
                    pushSharedChiefSliceNow(['hunters', 'battues']);
                }
                if (typeof snapshotCurrentCommuneToVault === 'function') {
                    setTimeout(() => snapshotCurrentCommuneToVault(), 40);
                }
            }

            function ackAllPresent() {
                window._manualSessionOverride = true;
                cTab = 'carnet';
                tab = 'chef';
                const obj = sess();
                if (!obj.consignesAck || typeof obj.consignesAck !== 'object') obj.consignesAck = {};
                const nowAckAllTs = Date.now();
                const at = new Date(nowAckAllTs).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                const signerLabel = loggedHunterName || (getCurrentHunter() ? hn(getCurrentHunter()) : 'Chef');
                (s.hunters || []).forEach((h, idx) => {
                    if (!h || !isHunterPresentForDate(h, D, SESS)) return;
                    const hidStr = String(h.id);
                    obj.consignesAck[hidStr] = { at, by: signerLabel, signed: true, updatedAt: nowAckAllTs };
                    const prev = (h.presentByDate && typeof h.presentByDate === 'object') ? h.presentByDate : {};
                    const prevSess = (h.presentBySession && typeof h.presentBySession === 'object') ? h.presentBySession : {};
                    const prevAbs = (h.absentByDate && typeof h.absentByDate === 'object') ? h.absentByDate : {};
                    const nextAbs = { ...prevAbs };
                    delete nextAbs[D];
                    s.hunters[idx] = {
                        ...h,
                        present: true,
                        presentByDate: { ...prev, [D]: true },
                        presentBySession: { ...prevSess, [`${D}_${SESS}`]: true },
                        absentByDate: nextAbs,
                        _presenceUpdatedAt: nowAckAllTs
                    };
                });
                obj._ackUpdatedAt = nowAckAllTs;
                obj._zoneUpdatedAt = Math.max(Number(obj._zoneUpdatedAt) || 0, nowAckAllTs);
                obj._asUpdatedAt = Math.max(Number(obj._asUpdatedAt) || 0, nowAckAllTs);
                if (s.battues && s.battues[D]) s.battues[D].activeSession = SESS;
                _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, nowAckAllTs + 12000);
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                render();
                try {
                    if ((typeof navigator === 'undefined' || navigator.onLine !== false) && fbRef && typeof fbRef.child === 'function') {
                        syncNow();
                        syncNow();
                    }
                } catch (e) {}
                if (typeof pushSharedChiefSliceNow === 'function') {
                    pushSharedChiefSliceNow(['hunters', 'battues']);
                }
                saveState({ immediate: true });
            }

            function sendAckRequest() {
                const obj = sess();
                const at = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                const z = (s.zones || []).find(x => String(x.id) === String(obj.zoneId));
                const zLbl = z ? z.nom : (obj.secteur || s.commune || 'Mosset');
                if (!Array.isArray(s.hunterAlerts)) s.hunterAlerts = [];
                s.hunterAlerts.unshift({
                    id: 'ack_' + Date.now(),
                    date: D,
                    dateFr: fd(D),
                    zone: zLbl,
                    message: `✍ Émargement consignes (${fd(D)} · ${sessLabel(SESS)}) — Zone : ${zLbl} — ${obj.consignes || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste'}`,
                    sentAt: at
                });
                (s.hunters || []).filter(h => isHunterPresentForDate(h, D, SESS)).forEach(h => {
                    obj.consignesSent[h.id] = at;
                });
                saveState();
                render();
                alert('Demande d’émargement envoyée aux chasseurs présents.');
            }

            function addIncident() {
                const obj = sess();
                const type = $('c-inctype')?.value || 'Animal blessé / Recherche au sang';
                const detail = ($('c-incdet')?.value || '').trim();
                const action = ($('c-incact')?.value || '').trim();
                if (!detail) return alert('Décrivez l’incident.');
                obj.incidents.push({
                    id: 'inc_' + Date.now(),
                    time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                    type, detail, action
                });
                saveState();
                render();
            }

            function delIncident(id) {
                const obj = sess();
                obj.incidents = (obj.incidents || []).filter(x => String(x.id) !== String(id));
                saveState();
                render();
            }

            function exportCsv() {
                const obj = sess();
                const z = (s.zones || []).find(x => String(x.id) === String(obj.zoneId));
                const zLbl = z ? z.nom : (obj.secteur || '');
                const kList = (s.kills || []).filter(k => k && k.date == D && (k.session || '1') == SESS);
                const rows = [
                    ['Association', s.name || 'ACCA MOSSET'],
                    ['Date', fd(D)],
                    ['Seance', sessLabel(SESS)],
                    ['Zone', zLbl],
                    ['Chef de battue', obj.chefBattue || ''],
                    ['Secretaire', obj.secretaireBattue || ''],
                    ['Debut traque', obj.heureDebutTraque || ''],
                    ['Fin traque', obj.heureFinTraque || ''],
                    ['Cloture', obj.heureCloture || ''],
                    ['Panneaux poses', obj.signalPose ? 'Oui' : 'Non'],
                    ['Panneaux retires', obj.signalRetire ? 'Oui' : 'Non'],
                    ['Prelevements', kList.map(k => `${k.sp}${k.code ? ' (' + k.code + ')' : ''}${k.br ? ' n°' + k.br : ''}${k.tireur ? ' - ' + k.tireur : ''}`).join(' | ')],
                    ['Incidents', (obj.incidents || []).map(i => `[${i.time}] ${i.type}: ${i.detail}`).join(' | ')]
                ];
                const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
                a.download = `Carnet_Battue_${D}_${SESS}.csv`;
                a.click();
            }

            function addZone(e) {
                e.preventDefault();
                const nom = ($('c-znom')?.value || '').trim();
                const col = $('c-zcol')?.value || '#16a34a';
                if (!nom) return alert('Nom de zone requis.');
                const ctr = map ? map.getCenter() : { lat: Number(s.weatherLat) || 42.675, lng: Number(s.weatherLng) || 2.314 };
                const nz = {
                    id: 'z_' + Date.now(),
                    nom,
                    col,
                    pts: [
                        [+(ctr.lat + 0.007).toFixed(6), +(ctr.lng - 0.010).toFixed(6)],
                        [+(ctr.lat + 0.007).toFixed(6), +(ctr.lng + 0.010).toFixed(6)],
                        [+(ctr.lat - 0.007).toFixed(6), +(ctr.lng + 0.010).toFixed(6)],
                        [+(ctr.lat - 0.007).toFixed(6), +(ctr.lng - 0.010).toFixed(6)]
                    ]
                };
                if (!Array.isArray(s.zones)) s.zones = [];
                s.zones.push(nz);
                setZone(nz.id);
            }

            function renameZone(zid, v) {
                const z = (s.zones || []).find(x => String(x.id) === String(zid));
                if (!z) return;
                z.nom = String(v || '').trim() || z.nom;
                const obj = sess();
                if (String(obj.zoneId) === String(zid)) obj.secteur = z.nom;
                saveState();
                syncMapLayers();
            }

            function delZone(zid) {
                if (!confirm('Supprimer cette zone ?')) return;
                s.zones = (s.zones || []).filter(x => String(x.id) !== String(zid));
                const obj = sess();
                if (String(obj.zoneId) === String(zid)) obj.zoneId = '';
                if (String(selectedZoneFilter) === String(zid)) selectedZoneFilter = '';
                saveState();
                syncMapLayers();
                render();
            }

            function editZoneColor(zid, newCol) {
                const z = (s.zones || []).find(x => String(x.id) === String(zid));
                if (!z || !newCol) return;
                z.col = String(newCol).trim();
                saveState({ immediate: true });
                syncMapLayers();
                render();
            }

            function recenterZoneOnMap(zid) {
                const z = (s.zones || []).find(x => String(x.id) === String(zid));
                if (!z) return;
                const ctr = map ? map.getCenter() : { lat: Number(s.weatherLat) || 42.675, lng: Number(s.weatherLng) || 2.314 };
                const prevPts = Array.isArray(z.pts) && z.pts.length >= 3 ? z.pts : [];
                let cLat = ctr.lat, cLng = ctr.lng;
                if (prevPts.length >= 3 && typeof getPolygonCenter === 'function') {
                    const pc = getPolygonCenter(prevPts);
                    if (Array.isArray(pc) && pc.length >= 2) {
                        const dLat = ctr.lat - pc[0];
                        const dLng = ctr.lng - pc[1];
                        z.pts = prevPts.map(pt => [+(Number(pt[0]) + dLat).toFixed(6), +(Number(pt[1]) + dLng).toFixed(6)]);
                        saveState({ immediate: true });
                        syncMapLayers();
                        render();
                        return;
                    }
                }
                z.pts = [
                    [+(cLat + 0.007).toFixed(6), +(cLng - 0.010).toFixed(6)],
                    [+(cLat + 0.007).toFixed(6), +(cLng + 0.010).toFixed(6)],
                    [+(cLat - 0.007).toFixed(6), +(cLng + 0.010).toFixed(6)],
                    [+(cLat - 0.007).toFixed(6), +(cLng - 0.010).toFixed(6)]
                ];
                saveState({ immediate: true });
                syncMapLayers();
                render();
            }

            function openZonePointsModal(zid) {
                const z = (s.zones || []).find(x => String(x.id) === String(zid));
                if (!z) return;
                const pts = Array.isArray(z.pts) ? z.pts : [];
                const rowsHtml = pts.map((pt, i) => `
                    <div class="flex items-center gap-1.5" data-zpt-row>
                        <span class="text-[11px] font-extrabold text-slate-500 w-6">#${i + 1}</span>
                        <input type="number" step="any" class="in !py-1 !px-2 text-xs font-mono flex-1" data-zpt-lat value="${E(pt[0])}" placeholder="Lat">
                        <input type="number" step="any" class="in !py-1 !px-2 text-xs font-mono flex-1" data-zpt-lng value="${E(pt[1])}" placeholder="Lng">
                        <button type="button" onclick="this.parentElement.remove()" class="btn btn-danger !py-1 !px-2 text-[11px]">✕</button>
                    </div>
                `).join('');

                $('mc').innerHTML = `
                    <div class="flex items-start justify-between gap-2">
                        <div>
                            <h3 class="font-display font-extrabold text-base text-[#13251e]">✏ Modifier le contour · ${E(z.nom || 'Zone')}</h3>
                            <div class="text-[11px] font-bold text-[#235946]">Ajustez le nom, la couleur ou les coordonnées GPS des sommets</div>
                        </div>
                        <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">✕</button>
                    </div>
                    <form onsubmit="ChiefConsole.saveZonePointsModal(event, '${E(z.id)}')" class="space-y-2.5 pt-1 text-xs">
                        <div class="grid grid-cols-3 gap-2">
                            <div class="col-span-2">
                                <label>Nom de la zone</label>
                                <input id="zm-nom" class="in text-xs font-bold" value="${E(z.nom || '')}">
                            </div>
                            <div>
                                <label>Couleur</label>
                                <input id="zm-col" type="color" class="in !p-1 h-9 cursor-pointer" value="${E(z.col || '#16a34a')}">
                            </div>
                        </div>
                        <div class="space-y-1.5">
                            <div class="flex items-center justify-between gap-2">
                                <label class="!m-0">Sommets GPS (Latitude / Longitude)</label>
                                <button type="button" onclick="ChiefConsole.addZonePointRow()" class="btn btn-soft !py-1 !px-2 text-[11px]">+ Point</button>
                            </div>
                            <div id="zm-pts-list" class="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">${rowsHtml}</div>
                        </div>
                        <button type="submit" class="btn btn-accent w-full py-2.5 text-xs">✓ Enregistrer les modifications de la zone</button>
                    </form>
                `;
                $('modal').classList.remove('hidden');
            }

            function addZonePointRow() {
                const list = $('zm-pts-list');
                if (!list) return;
                const ctr = map ? map.getCenter() : { lat: Number(s.weatherLat) || 42.675, lng: Number(s.weatherLng) || 2.314 };
                const idx = list.querySelectorAll('[data-zpt-row]').length + 1;
                const div = document.createElement('div');
                div.className = 'flex items-center gap-1.5';
                div.setAttribute('data-zpt-row', '');
                div.innerHTML = `
                    <span class="text-[11px] font-extrabold text-slate-500 w-6">#${idx}</span>
                    <input type="number" step="any" class="in !py-1 !px-2 text-xs font-mono flex-1" data-zpt-lat value="${+(ctr.lat).toFixed(6)}" placeholder="Lat">
                    <input type="number" step="any" class="in !py-1 !px-2 text-xs font-mono flex-1" data-zpt-lng value="${+(ctr.lng).toFixed(6)}" placeholder="Lng">
                    <button type="button" onclick="this.parentElement.remove()" class="btn btn-danger !py-1 !px-2 text-[11px]">✕</button>
                `;
                list.appendChild(div);
            }

            function saveZonePointsModal(e, zid) {
                if (e && e.preventDefault) e.preventDefault();
                const z = (s.zones || []).find(x => String(x.id) === String(zid));
                if (!z) return;
                const nextNom = ($('zm-nom')?.value || '').trim();
                const nextCol = ($('zm-col')?.value || '').trim();
                const rows = Array.from(document.querySelectorAll('#zm-pts-list [data-zpt-row]'));
                const nextPts = [];
                rows.forEach(r => {
                    const lat = parseFloat(r.querySelector('[data-zpt-lat]')?.value);
                    const lng = parseFloat(r.querySelector('[data-zpt-lng]')?.value);
                    if (Number.isFinite(lat) && Number.isFinite(lng)) {
                        nextPts.push([+lat.toFixed(6), +lng.toFixed(6)]);
                    }
                });
                if (nextPts.length < 3) {
                    alert('Une zone doit comporter au moins 3 sommets valides.');
                    return;
                }
                if (nextNom) z.nom = nextNom;
                if (nextCol) z.col = nextCol;
                z.pts = nextPts;
                const obj = sess();
                if (obj && String(obj.zoneId) === String(zid)) obj.secteur = z.nom;
                saveState({ immediate: true });
                syncMapLayers();
                render();
                closeModal();
            }

            window.startInteractiveZoneContourEdit = function(zid) {
                const z = (s.zones || []).find(x => String(x.id) === String(zid));
                if (!z || !Array.isArray(z.pts) || z.pts.length < 3) return;
                if (typeof subTabs !== 'undefined') subTabs.territoire = 'map';
                if (typeof go === 'function') go('territoire');
                if (typeof cancelMapToolMode === 'function') cancelMapToolMode();
                window._editingZoneContourId = String(z.id);
                window._editingZoneDraftPts = z.pts.map(p => [+Number(p[0]).toFixed(6), +Number(p[1]).toFixed(6)]);
                window._zeSel = -1;
                selectedZoneFilter = String(z.id);
                mapToolsOpen = true;
                const bar = $('map-tools-bar');
                if (bar) bar.classList.remove('hidden');
                window._zeRenderPanel(z);
                try { map.off('click', window._zeMapClick); map.on('click', window._zeMapClick); } catch (e) {}
                if (typeof map !== 'undefined' && map && typeof getPolygonCenter === 'function') {
                    const ctr = getPolygonCenter(window._editingZoneDraftPts);
                    try { map.invalidateSize(); map.setView(ctr, Math.max(map.getZoom() || 14, 15), { animate: true }); } catch (e) {}
                }
                syncMapLayers({ force: true });
            };

            window._zeRenderPanel = function(z) {
                const panel = $('map-tool-active-panel');
                if (!panel || !z) return;
                const n = (window._editingZoneDraftPts || []).length;
                document.body.classList.add('ze-editing');
                panel.innerHTML = `<div class="space-y-1.5">
                    <div class="flex items-center gap-1.5">
                        <input id="ze-nom" class="in !py-1 !px-2 !text-xs text-slate-900 flex-1 min-w-0" value="${E(z.nom || '')}" placeholder="Nom de la zone">
                        <input id="ze-col" type="color" value="${E(z.col || '#16a34a')}" class="in !p-0.5 h-8 w-10 shrink-0" onchange="var zz=(s.zones||[]).find(x=>String(x.id)===String(window._editingZoneContourId));if(zz){zz.col=this.value;syncMapLayers({force:true});}">
                        <button type="button" onclick="window._zeDelete()" class="px-2 py-1.5 rounded-lg bg-red-600 text-white text-xs font-extrabold cursor-pointer shrink-0 ${window._zeSel >= 0 ? '' : 'opacity-40'}">🗑 ${window._zeSel >= 0 ? 'Coin ' + (window._zeSel + 1) : ''}</button>
                    </div>
                    <div class="grid grid-cols-3 gap-1.5">
                        <button type="button" onclick="window._zeScale(0.9)" class="py-1.5 rounded-lg bg-sky-700 text-white text-xs font-extrabold cursor-pointer">➖ Réduire</button>
                        <button type="button" onclick="window._zeScale(1.1)" class="py-1.5 rounded-lg bg-sky-700 text-white text-xs font-extrabold cursor-pointer">➕ Agrandir</button>
                        <button type="button" onclick="window._zeSimplify()" class="py-1.5 rounded-lg bg-white/20 text-white text-xs font-extrabold cursor-pointer">✂ Simplifier</button>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <span class="text-[10.5px] font-bold text-emerald-100 flex-1 leading-tight">Glissez un rond, ou touchez un rond puis l'endroit voulu sur la carte · « + » ajoute un coin (${n} coins)</span>
                        <button type="button" onclick="window.saveInteractiveZoneContourEdit('${E(z.id)}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-extrabold cursor-pointer shrink-0">✓ Enregistrer</button>
                        <button type="button" onclick="window.cancelInteractiveZoneContourEdit()" class="px-2 py-1.5 rounded-lg bg-white/20 text-white text-xs font-extrabold cursor-pointer shrink-0">✕</button>
                    </div></div>`;
            };
            window._zeScale = function(f) {
                const pts = window._editingZoneDraftPts; if (!Array.isArray(pts) || pts.length < 3) return;
                const cLat = pts.reduce((a, p) => a + p[0], 0) / pts.length, cLng = pts.reduce((a, p) => a + p[1], 0) / pts.length;
                window._editingZoneDraftPts = pts.map(p => [+(cLat + (p[0] - cLat) * f).toFixed(6), +(cLng + (p[1] - cLng) * f).toFixed(6)]);
                window._zeSel = -1;
                const z = (s.zones || []).find(x => String(x.id) === String(window._editingZoneContourId));
                window._zeRenderPanel(z); syncMapLayers({ force: true });
            };
            window._zeSimplify = function() {
                const pts = window._editingZoneDraftPts; if (!Array.isArray(pts) || pts.length <= 6) return;
                const k = 111320, cl = Math.cos(pts[0][0] * Math.PI / 180);
                const xy = pts.map(p => [p[1] * k * cl, p[0] * k]);
                const dist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; if (!l) return Math.hypot(p[0] - a[0], p[1] - a[1]); let u = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; u = Math.max(0, Math.min(1, u)); return Math.hypot(p[0] - (a[0] + u * dx), p[1] - (a[1] + u * dy)); };
                const dp = (i, j, tol, keep) => { let m = 0, ix = -1; for (let q = i + 1; q < j; q++) { const d = dist(xy[q], xy[i], xy[j]); if (d > m) { m = d; ix = q; } } if (m > tol && ix > -1) { keep.add(ix); dp(i, ix, tol, keep); dp(ix, j, tol, keep); } };
                const n = pts.length, keep = new Set([0, Math.floor(n / 2), n - 1]); dp(0, Math.floor(n / 2), 8, keep); dp(Math.floor(n / 2), n - 1, 8, keep);
                const out = pts.filter((_, i) => keep.has(i)); if (out.length < 3) return;
                window._editingZoneDraftPts = out; window._zeSel = -1;
                const z = (s.zones || []).find(x => String(x.id) === String(window._editingZoneContourId));
                window._zeRenderPanel(z); syncMapLayers({ force: true });
            };
            window._zeMapClick = function(ev) {
                const i = window._zeSel, pts = window._editingZoneDraftPts;
                if (!Array.isArray(pts) || i == null || i < 0 || !pts[i] || !ev || !ev.latlng) return;
                pts[i] = [+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)];
                window._zeSel = -1;
                const z = (s.zones || []).find(x => String(x.id) === String(window._editingZoneContourId));
                window._zeRenderPanel(z); syncMapLayers({ force: true });
            };
            window._zeDelete = function() {
                const pts = window._editingZoneDraftPts, i = window._zeSel;
                if (!Array.isArray(pts) || i == null || i < 0) return;
                if (pts.length <= 3) { alert('Une zone doit garder au moins 3 coins.'); return; }
                pts.splice(i, 1); window._zeSel = -1;
                const z = (s.zones || []).find(x => String(x.id) === String(window._editingZoneContourId));
                window._zeRenderPanel(z); syncMapLayers({ force: true });
            };
            window.editCurrentZoneOnMap = function() {
                if (!isChiefAuthenticated()) return;
                const zs = (s.zones || []).filter(z => z && Array.isArray(z.pts) && z.pts.length >= 3);
                const panel = $('map-tool-active-panel');
                if (!zs.length) { if (panel) panel.innerHTML = '⚠️ Aucune zone à modifier. Créez-en une avec « Nouv. zone ».'; return; }
                const cur = (typeof sess === 'function' ? sess().zoneId : '') || selectedZoneFilter || '';
                const z = zs.find(x => String(x.id) === String(cur));
                if (z) return window.startInteractiveZoneContourEdit(z.id);
                if (zs.length === 1) return window.startInteractiveZoneContourEdit(zs[0].id);
                if (typeof cancelMapToolMode === 'function') cancelMapToolMode();
                if (panel) panel.innerHTML = '<div class="font-bold text-white mb-1">Quelle zone modifier ?</div><div class="flex flex-wrap gap-1.5">' + zs.map(x => `<button type="button" onclick="startInteractiveZoneContourEdit('${E(x.id)}')" class="px-2.5 py-1.5 rounded-lg bg-white/20 text-white text-xs font-extrabold cursor-pointer">${E(x.nom || 'Zone')}</button>`).join('') + '</div>';
            };

            window.cancelInteractiveZoneContourEdit = function() {
                window._editingZoneContourId = null;
                window._editingZoneDraftPts = null;
                if (typeof cancelMapToolMode === 'function') {
                    cancelMapToolMode();
                } else {
                    const bar = $('map-tools-bar');
                    if (bar) bar.classList.add('hidden');
                }
                syncMapLayers({ force: true });
            };

            window.saveInteractiveZoneContourEdit = function(zid) {
                const z = (s.zones || []).find(x => String(x.id) === String(zid));
                const pts = Array.isArray(window._editingZoneDraftPts) ? window._editingZoneDraftPts : [];
                if (!z || pts.length < 3) {
                    alert('Une zone doit comporter au moins 3 sommets.');
                    return;
                }
                z.pts = pts.map(p => [+Number(p[0]).toFixed(6), +Number(p[1]).toFixed(6)]);
                const nn = ($('ze-nom')?.value || '').trim(); if (nn) z.nom = nn;
                const cc = $('ze-col')?.value; if (cc) z.col = cc;
                z._updatedAt = Date.now();
                const obj = (typeof sess === 'function') ? sess() : getSessionData(D, SESS);
                if (obj && String(obj.zoneId) === String(zid)) obj.secteur = z.nom;
                window._editingZoneContourId = null;
                window._editingZoneDraftPts = null;
                if (typeof cancelMapToolMode === 'function') {
                    cancelMapToolMode();
                } else {
                    const bar = $('map-tools-bar');
                    if (bar) bar.classList.add('hidden');
                }
                if (typeof pushSharedChiefSliceNow === 'function') {
                    pushSharedChiefSliceNow(['zones', 'battues']);
                }
                saveState({ immediate: true });
                syncMapLayers({ force: true });
                if (typeof render === 'function') render();
                if (typeof renderAll === 'function') renderAll();
            };


            function addPost(e) {
                e.preventDefault();
                const numero = ($('c-pnum')?.value || '').trim() || ('Poste N°' + ((s.postes || []).length + 1));
                const nom = ($('c-pnom')?.value || '').trim();
                const zid = $('c-pzone')?.value || selectedZoneFilter || sess().zoneId || '';
                const notes = ($('c-pnotes')?.value || '').trim();
                const ctr = map ? map.getCenter() : { lat: Number(s.weatherLat) || 42.675, lng: Number(s.weatherLng) || 2.314 };
                if (!Array.isArray(s.postes)) s.postes = [];
                s.postes.push({
                    id: 'p_' + Date.now(),
                    numero, nom,
                    zoneId: zid, zoneIds: zid ? [zid] : [],
                    lat: +ctr.lat.toFixed(6), lng: +ctr.lng.toFixed(6),
                    notes
                });
                posteAutoZones(s.postes[s.postes.length - 1]);
                saveState();
                syncMapLayers();
                render();
            }

            function togglePostZone(pid, zid) {
                const p = (s.postes || []).find(x => String(x.id) === String(pid)); if (!p) return;
                const l = posteZones(p).map(String), z = String(zid);
                posteSetZones(p, l.includes(z) ? l.filter(x => x !== z) : [...l, z]);
                saveState(); syncMapLayers(); render();
            }
            function autoZonesTous() {
                let n = 0; (s.postes || []).forEach(p => { if (posteAutoZones(p)) n++; });
                saveState(); syncMapLayers(); render();
                V2.toast(n ? '✓ ' + n + ' poste(s) rattaché(s) à toutes leurs zones' : 'Tous les postes sont déjà dans leurs zones');
            }
            function setPostZone(pid, slot, zid) {
                const p = (s.postes || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                const zl = posteZones(p);
                const z1 = slot == 1 ? (zid || '') : (zl[0] || '');
                const z2 = slot == 2 ? (zid || '') : (zl[1] || '');
                p.zoneId = z1;
                p.zone2Id = (z2 && z2 != z1) ? z2 : '';
                p.zoneIds = [z1, p.zone2Id].filter(Boolean);
                saveState();
                syncMapLayers();
                render();
            }

            let carnetOnlyFreePosts = false;
            let carnetEmargementCollapsed = false;

            function toggleCarnetOnlyFreePosts() {
                carnetOnlyFreePosts = !carnetOnlyFreePosts;
                render();
            }

            function toggleCarnetEmargement() {
                carnetEmargementCollapsed = !carnetEmargementCollapsed;
                render();
            }

            function assignPost(pid, hid) {
                cTab = 'carnet';
                tab = 'chef';
                const obj = sess();
                const keepZoneId = String(obj.zoneId || selectedZoneFilter || '').trim();
                const keepSecteur = String(obj.secteur || '').trim();
                for (const k in obj.as) if (hid && String(obj.as[k]) === String(hid)) delete obj.as[k];
                if (hid) obj.as[pid] = hid;
                else delete obj.as[pid];
                if (keepZoneId) {
                    obj.zoneId = keepZoneId;
                    selectedZoneFilter = keepZoneId;
                }
                if (keepSecteur) obj.secteur = keepSecteur;
                obj._zoneUpdatedAt = Date.now();
                obj._asUpdatedAt = Date.now();
                if (s.battues && s.battues[D]) {
                    s.battues[D].activeSession = SESS;
                    s.battues[D]._activeSessionUpdatedAt = obj._asUpdatedAt;
                }
                bannerMsg = 'Affectation enregistrée en brouillon sur le carnet (cliquez sur « 💾 Enregistrer » pour publier).';
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                if (typeof syncMapLayers === 'function') syncMapLayers();
                render();
            }

            function delPost(pid) {
                if (!confirm('Supprimer ce poste ?')) return;
                s.postes = (s.postes || []).filter(x => String(x.id) !== String(pid));
                const obj = sess();
                delete obj.as[pid];
                saveState();
                syncMapLayers();
                render();
            }

            function openGuestModal() {
                $('mc').innerHTML = `
                    <div class="flex items-center justify-between"><h3 class="font-display font-extrabold text-base">Ajouter un invité</h3><button class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>
                    <form onsubmit="ChiefConsole.saveGuest(event)" class="space-y-2 text-xs">
                        <div class="grid grid-cols-2 gap-2">
                            <div><label>Prénom</label><input id="g-pre" required class="in" placeholder="Prénom"></div>
                            <div><label>Nom</label><input id="g-nom" required class="in" placeholder="Nom"></div>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div><label>N° permis</label><input id="g-perm" class="in" placeholder="N° permis"></div>
                            <div><label>Téléphone</label><input id="g-tel" class="in" placeholder="Téléphone"></div>
                        </div>
                        <div><label>Rôle</label><select id="g-role" class="in">${ROLES.map(r => `<option ${r === 'Posté' ? 'selected' : ''}>${E(r)}</option>`).join('')}</select></div>
                        <button type="submit" class="btn btn-accent w-full">Ajouter et marquer présent</button>
                    </form>
                `;
                $('modal').classList.remove('hidden');
            }

            function saveGuest(e) {
                e.preventDefault();
                const prenom = ($('g-pre')?.value || '').trim();
                const nom = ($('g-nom')?.value || '').trim().toUpperCase();
                if (!prenom || !nom) return;
                const id = 'inv_' + Date.now();
                s.hunters.push({
                    id, prenom, nom,
                    isGuest: true,
                    identifiant: `${stripAccents(prenom)}.${stripAccents(nom)}`.replace(/[^a-z0-9]+/g, '.'),
                    pin: String(Math.floor(1000 + Math.random() * 9000)),
                    permis: ($('g-perm')?.value || '').trim(),
                    telephone: ($('g-tel')?.value || '').trim(),
                    role: $('g-role')?.value || 'Posté',
                    present: true,
                    presentByDate: { [D]: true }
                });
                closeModal();
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof pushSharedChiefSliceNow === 'function') pushSharedChiefSliceNow(['hunters']);
                saveState({ immediate: true });
                renderAll();
                render();
            }

            function toggleAddHunterPanel() {
                window.addHunterOpen = !window.addHunterOpen;
                const drawer = $('c-add-hunter-drawer');
                const badge = $('c-add-hunter-badge');
                if (badge) badge.textContent = window.addHunterOpen ? '▲ Fermer' : '▼ Ouvrir';
                if (drawer) {
                    drawer.classList.toggle('hidden', !window.addHunterOpen);
                    if (window.addHunterOpen) {
                        const firstInp = $('c-hnom');
                        if (firstInp) setTimeout(() => firstInp.focus(), 10);
                    }
                    return;
                }
                render();
            }

            function addHunter(e) {
                e.preventDefault();
                const prenom = ($('c-hpre')?.value || '').trim();
                const nom = ($('c-hnom')?.value || '').trim().toUpperCase();
                if (!prenom && !nom) return alert('Nom ou prénom requis.');
                const id = 'h_' + Date.now();
                const rawIdent = ($('c-hident')?.value || '').trim().toLowerCase();
                const baseLog = (rawIdent || `${stripAccents(prenom)}.${stripAccents(nom)}`).replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '') || id;
                const pin = ($('c-hpin')?.value || '').trim().replace(/\D/g, '') || String(Math.floor(1000 + Math.random() * 9000));
                const communeVal = ($('c-hcommune')?.value || s.commune || 'Mosset (66500)').trim();
                const presentChecked = $('c-hpresent') ? Boolean($('c-hpresent').checked) : true;
                s.hunters.push({
                    id,
                    prenom,
                    nom,
                    identifiant: baseLog,
                    pin: pin.slice(0, 6),
                    role: $('c-hrole')?.value || 'Traqueur et posté',
                    commune: communeVal,
                    telephone: ($('c-htel')?.value || '').trim(),
                    email: ($('c-hmail')?.value || '').trim().toLowerCase(),
                    adresse: ($('c-hadresse')?.value || '').trim(),
                    permis: ($('c-hperm')?.value || '').trim(),
                    permisDate: ($('c-hperm-date')?.value || '').trim(),
                    assurance: ($('c-hassur')?.value || '').trim(),
                    validationSaison: ($('c-hvalid')?.value || '').trim(),
                    present: presentChecked,
                    presentByDate: { [D]: presentChecked }
                });
                if ($('login-commune-sel')) {
                    ensureCommuneOptionExists($('login-commune-sel'), communeVal);
                    $('login-commune-sel').value = communeVal;
                }
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                renderLoginSelect();
                renderAll();
                try {
                    s.updatedAt = Date.now();
                    persistLocalStateNow();
                    syncNow();
                } catch (err) {}
                saveState({ immediate: true });
                alert(`Chasseur ajouté : ${prenom} ${nom} (identifiant : ${baseLog} · PIN : ${pin.slice(0, 6)}).`);
            }

            function updatePresenceDomFast(hid, nextPres) {
                const btnEl = document.querySelector(`[data-pres-btn="${CSS.escape(String(hid))}"]`);
                if (btnEl) {
                    btnEl.classList.toggle('btn-soft', !nextPres);
                    btnEl.textContent = nextPres ? '✓ Présent' : 'Absent';
                }
                const cntEl = $('c-team-pres-count');
                if (cntEl) {
                    const totalPres = (s.hunters || []).filter(h => isHunterPresentForDate(h, D, SESS)).length;
                    cntEl.textContent = `${totalPres} / ${(s.hunters || []).length} présent(s)`;
                }
            }

            function togglePresence(hid) {
                const obj = sess();
                const key = String(hid);
                const h = (s.hunters || []).find(x => String(x.id) === key);
                const nextPres = !isHunterPresentForDate(h || { id: key }, D, SESS);
                const nowP = Date.now();
                if (h) {
                    if (nextPres && h.absentByDate && typeof h.absentByDate === 'object') delete h.absentByDate[D];
                    if (!h.presentByDate || typeof h.presentByDate !== 'object') h.presentByDate = {};
                    h.presentByDate[D] = nextPres;
                    if (!h.presentBySession || typeof h.presentBySession !== 'object') h.presentBySession = {};
                    h.presentBySession[`${D}_${SESS}`] = nextPres;
                    if (D === toIsoLocal(new Date())) h.present = nextPres;
                    h._presenceUpdatedAt = nowP;
                }
                if (!nextPres) {
                    for (const pid in obj.as) {
                        if (String(obj.as[pid]) === key) delete obj.as[pid];
                    }
                    obj.trackers = (obj.trackers || []).filter(tr => String(tr.hunterId) !== key);
                    delete obj.consignesAck[key];
                    delete obj.consignesSent[key];
                } else {
                    const at = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                    obj.consignesSent[key] = obj.consignesSent[key] || at;
                }
                bannerMsg = 'Présence mise à jour en brouillon (cliquez sur « 💾 Enregistrer » pour diffuser).';
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                try { if (typeof syncNow === 'function') syncNow(); } catch (e) {}
                render();
            }

            function setHunterAbsent(hid) {
                const key = String(hid);
                const obj = sess();
                const h = (s.hunters || []).find(x => String(x.id) === key);
                const nowA = Date.now();
                if (h) {
                    if (!h.presentByDate || typeof h.presentByDate !== 'object') h.presentByDate = {};
                    h.presentByDate[D] = false;
                    if (!h.presentBySession || typeof h.presentBySession !== 'object') h.presentBySession = {};
                    h.presentBySession[`${D}_${SESS}`] = false;
                    if (D === toIsoLocal(new Date())) h.present = false;
                    h._presenceUpdatedAt = nowA;
                }
                for (const pid in obj.as) {
                    if (String(obj.as[pid]) === key) delete obj.as[pid];
                }
                obj.trackers = (obj.trackers || []).filter(tr => String(tr.hunterId) !== key);
                delete obj.consignesAck[key];
                delete obj.consignesSent[key];
                bannerMsg = 'Absent noté en brouillon (cliquez sur « 💾 Enregistrer » pour diffuser).';
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                try { if (typeof syncNow === 'function') syncNow(); } catch (e) {}
                render();
            }

            function setAllPresence(val) {
                const obj = sess();
                const at = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                const nowAll = Date.now();
                (s.hunters || []).forEach(h => {
                    if (!h || !h.id) return;
                    const key = String(h.id);
                    if (!h.presentByDate || typeof h.presentByDate !== 'object') h.presentByDate = {};
                    h.presentByDate[D] = Boolean(val);
                    if (!h.presentBySession || typeof h.presentBySession !== 'object') h.presentBySession = {};
                    h.presentBySession[`${D}_${SESS}`] = Boolean(val);
                    if (D === toIsoLocal(new Date())) h.present = Boolean(val);
                    h._presenceUpdatedAt = nowAll;
                    if (!val) {
                        for (const pid in obj.as) {
                            if (String(obj.as[pid]) === key) delete obj.as[pid];
                        }
                        delete obj.consignesAck[key];
                        delete obj.consignesSent[key];
                    } else {
                        obj.consignesSent[key] = obj.consignesSent[key] || at;
                    }
                });
                if (!val) obj.trackers = [];
                bannerMsg = 'Présences groupées mises à jour en brouillon (cliquez sur « 💾 Enregistrer » pour diffuser).';
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                try { if (typeof syncNow === 'function') syncNow(); } catch (e) {}
                render();
            }

            function sessionHasRealActivity(d, sn) {
                const sd = getSessionData(d, sn);
                const hasZone = Boolean(sd.zoneId || (sd.secteur && String(sd.secteur).trim()));
                const hasAs = Object.values(sd.as || {}).some(Boolean);
                const hasTr = Array.isArray(sd.trackers) && sd.trackers.length > 0;
                const hasKills = (s.kills || []).some(k => k && k.date === d && ((k.session || '1') === sn || (!k.session && sn === '1')));
                return Boolean(hasZone || hasAs || hasTr || hasKills);
            }

            function dateHasRealBattue(d) {
                return sessionHasRealActivity(d, '1') || sessionHasRealActivity(d, '2');
            }

            function deleteBattueHistory(d, ev) {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                if (ev && ev.preventDefault) ev.preventDefault();
                if (!d) return;
                if (!window.confirm(`Supprimer l’historique de battue du ${fd(d)} ?${(n => n ? '\n\n⚠ Cela supprime aussi ' + n + ' prélèvement' + (n > 1 ? 's' : '') + ' déclaré' + (n > 1 ? 's' : '') + ' ce jour-là.' : '')((s.kills || []).filter(k => k && String(k.date) === String(d)).length)}`)) return;
                _suppressRemoteEchoUntil = Date.now() + 250;
                const dKey = String(d);
                if (s.battues && Object.prototype.hasOwnProperty.call(s.battues, dKey)) {
                    delete s.battues[dKey];
                }
                if (!s.deletedBattues || typeof s.deletedBattues !== 'object') s.deletedBattues = {};
                s.deletedBattues[dKey] = true;
                if (!s.deletedBattueSessions || typeof s.deletedBattueSessions !== 'object') s.deletedBattueSessions = {};
                s.deletedBattueSessions[`${dKey}_1`] = true;
                s.deletedBattueSessions[`${dKey}_2`] = true;

                const removedBoarsCount = Array.isArray(s.kills)
                    ? s.kills.filter(k => k && String(k.date) === dKey && stripAccents(k.sp || '').includes('sanglier')).length
                    : 0;

                if (Array.isArray(s.kills)) {
                    s.kills = s.kills.filter(k => k && String(k.date) !== dKey);
                }
                const curBoarVal = Number(s.boarSeasonTotal) || 0;
                const remDeclaredBoars = Array.isArray(s.kills)
                    ? s.kills.filter(k => k && stripAccents(k.sp || '').includes('sanglier')).length
                    : 0;
                s.boarSeasonTotal = Math.max(remDeclaredBoars, Math.max(0, curBoarVal - removedBoarsCount));

                if (Array.isArray(s.hunterAlerts)) {
                    s.hunterAlerts = s.hunterAlerts.filter(a => a && String(a.date) !== dKey);
                }
                if (s.hunterNotifications && typeof s.hunterNotifications === 'object') {
                    Object.keys(s.hunterNotifications).forEach(hid => {
                        if (Array.isArray(s.hunterNotifications[hid])) {
                            s.hunterNotifications[hid] = s.hunterNotifications[hid].filter(n => n && String(n.date) !== dKey);
                        }
                    });
                }

                if (Array.isArray(s.hunters)) {
                    const todayIso = toIsoLocal(new Date());
                    s.hunters.forEach(h => {
                        if (!h) return;
                        if (h.presentByDate && typeof h.presentByDate === 'object') {
                            delete h.presentByDate[dKey];
                        }
                        if (h.presentBySession && typeof h.presentBySession === 'object') {
                            delete h.presentBySession[`${dKey}_1`];
                            delete h.presentBySession[`${dKey}_2`];
                        }
                        if (dKey === todayIso) {
                            h.present = false;
                        }
                    });
                }

                if (String(D) === dKey) {
                    SESS = '1';
                }

                if (typeof pushSharedChiefSliceNow === 'function') {
                    pushSharedChiefSliceNow([
                        'battues',
                        'deletedBattues',
                        'deletedBattueSessions',
                        'kills',
                        'boarSeasonTotal',
                        'hunterAlerts',
                        'hunterNotifications',
                        'hunters'
                    ]);
                }
                if (typeof snapshotCurrentCommuneToVault === 'function') {
                    snapshotCurrentCommuneToVault(true);
                }
                saveState({ immediate: true });
                if (typeof syncMapLayers === 'function') syncMapLayers();
                if (typeof renderAll === 'function') renderAll();
                render();
            }

            function bindHistoSwipeListeners() {
                const cards = document.querySelectorAll('[data-histo-date]');
                cards.forEach(card => {
                    const dVal = card.getAttribute('data-histo-date');
                    let startX = 0;
                    let currentX = 0;
                    let dragging = false;

                    const onStart = (clientX) => {
                        startX = clientX;
                        currentX = 0;
                        dragging = true;
                        card.style.transition = 'none';
                    };

                    const onMove = (clientX) => {
                        if (!dragging) return;
                        currentX = clientX - startX;
                        card.style.transform = `translateX(${currentX}px)`;
                        card.style.opacity = String(Math.max(0.35, 1 - Math.abs(currentX) / 220));
                    };

                    const onEnd = () => {
                        if (!dragging) return;
                        dragging = false;
                        if (Math.abs(currentX) > 95) {
                            card.style.transition = 'transform .18s ease, opacity .18s ease';
                            card.style.transform = `translateX(${currentX > 0 ? 280 : -280}px)`;
                            card.style.opacity = '0';
                            setTimeout(() => deleteBattueHistory(dVal), 160);
                        } else {
                            card.style.transition = 'transform .18s ease, opacity .18s ease';
                            card.style.transform = 'translateX(0px)';
                            card.style.opacity = '1';
                        }
                    };

                    card.addEventListener('touchstart', e => {
                        if (e.touches && e.touches[0]) onStart(e.touches[0].clientX);
                    }, { passive: true });
                    card.addEventListener('touchmove', e => {
                        if (e.touches && e.touches[0]) onMove(e.touches[0].clientX);
                    }, { passive: true });
                    card.addEventListener('touchend', onEnd);
                    card.addEventListener('touchcancel', onEnd);
                });
            }

            function delHunter(hid) {
                if (!confirm('Supprimer ce chasseur ?')) return;
                const targetId = String(hid || '').trim();
                if (!targetId) return;
                if (!s.deletedHunterIds || typeof s.deletedHunterIds !== 'object') s.deletedHunterIds = {};
                s.deletedHunterIds[targetId] = true;
                s.hunters = (s.hunters || []).filter(h => h && String(h.id) !== targetId);
                try { if (typeof V2 !== 'undefined' && V2.pushDropHunter) V2.pushDropHunter(targetId); } catch (e) {}
                const obj = sess();
                for (const k in obj.as) if (String(obj.as[k]) === targetId) delete obj.as[k];
                if (Array.isArray(obj.trackers)) {
                    obj.trackers = obj.trackers.filter(tr => String(tr && tr.hunterId) !== targetId);
                }
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                if (typeof pushSharedChiefSliceNow === 'function') {
                    pushSharedChiefSliceNow(['hunters', 'deletedHunterIds', 'battues']);
                }
                saveState({ immediate: true });
                renderLoginSelect();
                render();
            }

            function setBoarSeasonManual(nextVal, opts = {}) {
                const parsed = Math.max(0, parseInt(nextVal, 10) || 0);
                s.boarSeasonTotal = parsed;
                s.boarManualOverride = parsed;
                _hunterViewsDirty = true;
                const inpEl = $('c-boar-season-input');
                if (inpEl && String(inpEl.value) !== String(parsed) && document.activeElement !== inpEl) {
                    inpEl.value = parsed;
                }
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                if (typeof pushSharedChiefSliceNow === 'function') {
                    pushSharedChiefSliceNow(['boarSeasonTotal']);
                }
                saveState({ immediate: true });
                if (typeof renderAll === 'function') renderAll();
            }

            function adjustBoar(d) {
                const delta = Number(d) || 0;
                const nextVal = Math.max(0, (Number(s.boarSeasonTotal) || 0) + delta);
                const inpEl = $('c-boar-season-input');
                if (inpEl) inpEl.value = nextVal;
                setBoarSeasonManual(nextVal, { skipRender: true });
            }

            function setQuota(code, field, val) {
                if (!Array.isArray(s.tags)) s.tags = [];
                let t = s.tags.find(x => x && x.c === code);
                if (!t) { t = { c: code, l: code, q: 0, o: 0 }; s.tags.push(t); }
                if (field === 'q' || field === 'o') t[field] = Math.max(0, parseInt(val, 10) || 0); else gSetAttr(t, field, val);
                saveState();
                render();
            }

            function addSpeciesQuota() {
                const rawCode = ($('c-sp-code')?.value || '').trim().toUpperCase();
                const rawLabel = ($('c-sp-label')?.value || '').trim();
                const vals = gSources().map(x => [x.id, Math.max(0, parseInt($('c-sp-src-' + x.id)?.value || '0', 10) || 0)]);
                const code = rawCode || rawLabel.slice(0, 4).toUpperCase().replace(/[^A-Z0-9]+/g, '') || ('ESP' + ((s.tags || []).length + 1));
                const label = rawLabel || code;
                if (!Array.isArray(s.tags)) s.tags = [];
                const existing = s.tags.find(x => x && stripAccents(x.c) === stripAccents(code));
                if (existing) {
                    existing.l = label;
                    vals.forEach(([id, v]) => gSetAttr(existing, id, v));
                } else {
                    const nt = { c: code, l: label, q: 0, o: 0 }; vals.forEach(([id, v]) => gSetAttr(nt, id, v)); s.tags.push(nt);
                }
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                saveState({ immediate: true });
                render();
            }

            function delSpeciesQuota(code) {
                if (!Array.isArray(s.tags)) return;
                { const t0 = s.tags.find(x => x && String(x.c) === String(code)); if (!confirm('Supprimer l’espèce « ' + ((t0 && (t0.l || t0.c)) || code) + ' » du plan de chasse ?\n\nSes bagues attribuées (ACCA et ONF) seront retirées. Les tirs déjà déclarés restent dans l’historique.')) return; } // v369
                s.tags = s.tags.filter(x => x && String(x.c) !== String(code));
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                saveState({ immediate: true });
                render();
            }

            function addAdmin(e) {
                e.preventDefault();
                const list = admins();
                const prenom = ($('c-apre')?.value || '').trim();
                const nom = ($('c-anom')?.value || '').trim().toUpperCase();
                const email = ($('c-amail')?.value || '').trim().toLowerCase();
                const telephone = ($('c-atel')?.value || '').trim();
                if (!prenom || !nom || !email) return alert('Prénom, nom et mail requis.');
                list.push({ id: 'adm_' + Date.now(), prenom, nom, email, telephone, identifiant: `${stripAccents(prenom)}.${stripAccents(nom)}`, role: 'Administrateur' });
                acctNotice = `Administrateur ajouté : ${prenom} ${nom}.`;
                saveState();
                render();
            }

            function delAdmin(id) {
                const list = admins();
                if (list.length <= 1) return alert('Au moins un administrateur doit rester.');
                s.admins = list.filter(a => String(a.id) !== String(id));
                saveState();
                render();
            }

            function render() {
                const el = $('v-chef');
                if (!el) return;
                if (!isChiefAuthenticated()) {
                    el.classList.add('hidden');
                    el.innerHTML = '';
                    return;
                }
                const obj = sess();
                const zObj = (s.zones || []).find(z => String(z.id) === String(obj.zoneId));
                const zoneLabel = zObj ? zObj.nom : (obj.secteur || 'Zone non définie');
                const ps = (s.postes || []).filter(p => !obj.zoneId || posteZones(p).map(String).includes(String(obj.zoneId)));
                const occCount = ps.filter(p => obj.as[p.id]).length;
                const presList = (s.hunters || []).filter(h => isHunterPresentForDate(h, D, SESS));
                const presCount = presList.length;
                const partList = (s.hunters || []).filter(h => isHunterPresentForDate(h, D, SESS) || Object.values(obj.as).map(String).includes(String(h.id)) || (obj.trackers || []).some(t => String(t.hunterId) === String(h.id)));
                const ackCount = partList.filter(h => !!obj.consignesAck[h.id]).length;
                const boarCount = Number(s.boarSeasonTotal) || 0;
                const dayKills = (s.kills || []).filter(k => k && k.date == D && (k.session || '1') == SESS);

                const hdrHtml = (cTab === 'carnet') ? `
                    <div class="rounded-3xl p-4 text-white shadow-lg space-y-3" style="background:linear-gradient(135deg,#7c2d12 0%,#9a470e 55%,#c9661e 100%);border:2px solid #fed7aa">
                        <div class="flex items-start justify-between gap-2 flex-wrap">
                            <div class="min-w-0">
                                <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/25 text-amber-100 text-[10px] font-extrabold uppercase tracking-widest">
                                    <span>📖 FEUILLE DE BATTUE OFFICIELLE · FDC 66 / SDGC</span>
                                </div>
                                <h2 class="font-display font-extrabold text-lg sm:text-xl text-white mt-1 leading-tight">📋 CARNET DE BATTUE · ${fd(D)} (${sessLabel(SESS)})</h2>
                                <div class="text-xs font-bold text-amber-100/95 mt-0.5">${E(s.name || 'ACCA MOSSET')} · ${E(s.commune || 'Mosset (66500)')}</div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <button type="button" onclick="ChiefConsole.openGuestModal()" class="px-3 py-1.5 rounded-xl bg-white text-[#9a470e] hover:bg-amber-50 text-xs font-extrabold shadow-sm cursor-pointer">+ Invité</button>
                            </div>
                        </div>

                        <div class="grid grid-cols-4 gap-1.5 text-center text-xs">
                            <div class="p-2 rounded-2xl bg-black/20 border border-white/15"><div class="text-[10px] text-amber-100 font-bold">Présents</div><div class="font-display font-extrabold text-base text-white">${presCount}</div></div>
                            <div class="p-2 rounded-2xl bg-black/20 border border-white/15"><div class="text-[10px] text-amber-100 font-bold">Émargés</div><div class="font-display font-extrabold text-base text-amber-200">${ackCount}/${partList.length}</div></div>
                            <div class="p-2 rounded-2xl bg-black/20 border border-white/15"><div class="text-[10px] text-amber-100 font-bold">Postes pris</div><div class="font-display font-extrabold text-base text-white">${occCount}/${ps.length}</div></div>
                            <div class="p-2 rounded-2xl bg-black/20 border border-white/15"><div class="text-[10px] text-amber-100 font-bold">Sangliers</div><div class="font-display font-extrabold text-base text-yellow-300">${boarCount}</div></div>
                        </div>
                    </div>
                    ${bannerMsg ? `<div class="sheet !border-[#153b2e] !bg-emerald-50 text-xs font-extrabold text-[#153b2e]">✓ ${E(bannerMsg)}</div>` : ''}
                ` : '';

                let body = '';
                if (cTab === 'carnet') {
                    const unackedPresent = presList.filter(h => !obj.consignesAck[h.id]);
                    const freePostsCount = Math.max(0, ps.length - occCount);
                    const activeTrackers = Array.isArray(obj.trackers) ? obj.trackers : [];
                    const panelStatusOk = Boolean(obj.signalPose || obj.signalRetire);
                    const isOnlineHotspot = (typeof navigator === 'undefined') ? true : (navigator.onLine !== false);
                    const isPublishedNow = Boolean(obj.published || obj.savedAt);
                    const pubBadgeHtml = isPublishedNow
                        ? `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-[#153b2e] border border-emerald-300 text-[10.5px] font-extrabold">✓ Publié aux chasseurs (${E(obj.savedAt || 'Enregistré')})</span>`
                        : `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-[#9a470e] border border-amber-300 text-[10.5px] font-extrabold">✏ Brouillon · Non publié (cliquez Enregistrer)</span>`;
                    const netPillHtml = !isOnlineHotspot
                        ? `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-extrabold">📴 Hors-ligne</span>`
                        : '';

                    const zonePostsAll = obj.zoneId
                        ? (s.postes || []).filter(p => posteZones(p).map(String).includes(String(obj.zoneId)))
                        : [];
                    const freeZonePosts = zonePostsAll.filter(p => !(obj.as && obj.as[p.id]));
                    const sortedZonePosts = [...freeZonePosts, ...zonePostsAll.filter(p => Boolean(obj.as && obj.as[p.id]))];
                    const shownZonePosts = carnetOnlyFreePosts ? freeZonePosts : sortedZonePosts;
                    const presentList = getPresentHuntersForAssign('');

                    const stepZoneHtml = `
                        <div class="sheet space-y-3" style="border-top:4px solid #15803d">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div>
                                    <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Étape 1 · Zone &amp; Secteur</div>
                                    <h3 class="font-display font-extrabold text-base text-[#13251e]">🗺 Choisir la zone de battue</h3>
                                </div>
                                <div class="flex gap-1.5">
                                    <button type="button" onclick="openAllZonesModal()" class="btn btn-soft text-xs py-1.5 px-2.5">Toutes (${(s.zones || []).length})</button>
                                    <button type="button" onclick="ChiefConsole.setTab('zones')" class="btn btn-soft text-xs py-1.5 px-2.5">+ Zone</button>
                                </div>
                            </div>

                            ${(s.zones || []).length ? `
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    ${(s.zones || []).map(z => {
                                        const isSel = String(z.id).trim() === String(obj.zoneId || '').trim();
                                        const zPosts = (s.postes || []).filter(p => posteZones(p).map(String).includes(String(z.id)));
                                        return `<button type="button" onclick="ChiefConsole.setZone('${E(z.id)}')" class="p-3 rounded-2xl text-left border-2 transition cursor-pointer flex items-center justify-between gap-2 ${isSel ? 'bg-emerald-50 border-[#15803d] shadow-sm' : 'bg-white border-[#d9d1c1] hover:border-emerald-400'}">
                                            <div class="min-w-0">
                                                <div class="flex items-center gap-2">
                                                    <span class="w-3 h-3 rounded-full shrink-0" style="background:${E(z.col || '#16a34a')}"></span>
                                                    <span class="font-display font-extrabold text-sm text-[#13251e] truncate">${E(z.nom)}</span>
                                                </div>
                                                <div class="text-[11px] font-bold text-slate-600 mt-0.5">${zPosts.length} poste(s)</div>
                                            </div>
                                            <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${isSel ? 'bg-[#15803d] text-white' : 'bg-[#f4f0e6] text-[#13251e]'}">${isSel ? '✓ Active' : 'Choisir'}</span>
                                        </button>`;
                                    }).join('')}
                                </div>
                            ` : `<div class="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-bold text-[#9a470e]">Aucune zone créée pour cette commune. Cliquez sur « + Zone ».</div>`}

                            <div>
                                <label class="!mt-0">Secteur / lieu-dit</label>
                                <input id="c-secteur" class="in font-bold" value="${E(obj.secteur || '')}" placeholder="Ex. Bois Noir / Versant Sud" oninput="ChiefConsole.draftCarnetField('secteur', this.value)" onchange="ChiefConsole.draftCarnetField('secteur', this.value)">
                            </div>

                            <div class="flex justify-between items-center gap-2 pt-1">
                                <button type="button" onclick="ChiefConsole.saveCarnet()" class="btn text-xs py-2 px-3.5">💾 Enregistrer &amp; Publier</button>
                                <button type="button" onclick="ChiefConsole.setCarnetSection('terrain')" class="btn btn-soft text-xs py-2 px-3.5">Postes →</button>
                            </div>
                        </div>
                    `;

                    const stepTerrainHtml = `
                        <div class="sheet space-y-3" style="border-top:4px solid #b85d19">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div>
                                    <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#9a470e]">Étape 2 · Postes &amp; Traqueurs</div>
                                    <h3 class="font-display font-extrabold text-base text-[#13251e]">🎯 Affectations · ${E(zoneLabel)}</h3>
                                </div>
                                <div class="flex gap-1.5 flex-wrap">
                                    <button type="button" onclick="ChiefConsole.setTab('equipe')" class="btn btn-soft text-xs py-1.5 px-2.5">👥 Présents (${presCount})</button>
                                    <button type="button" onclick="ChiefConsole.openGuestModal()" class="btn btn-soft text-xs py-1.5 px-2.5">+ Invité</button>
                                </div>
                            </div>

                            ${!obj.zoneId ? `
                                <div class="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-xs font-bold text-[#9a470e] flex items-center justify-between gap-2 flex-wrap">
                                    <span>⚠️ Choisissez d’abord une zone pour voir ses postes.</span>
                                    <button type="button" onclick="ChiefConsole.setCarnetSection('zone')" class="btn btn-accent text-xs py-1.5 px-3">1. Zone</button>
                                </div>
                            ` : `
                                <div class="flex items-center justify-between gap-2 flex-wrap bg-[#f4f0e6] p-2.5 rounded-2xl border border-[#d9d1c1]">
                                    <span class="text-xs font-extrabold text-[#153b2e]">📍 ${freeZonePosts.length} libre(s) / ${zonePostsAll.length} poste(s)</span>
                                    <button type="button" onclick="ChiefConsole.toggleCarnetOnlyFreePosts()" class="px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer ${carnetOnlyFreePosts ? 'bg-[#153b2e] text-white' : 'bg-white text-[#153b2e] border border-[#d9d1c1]'}">${carnetOnlyFreePosts ? '✓ Libres' : 'Tous'}</button>
                                </div>
                                ${!presentList.length ? `<div class="text-xs font-bold text-[#b85d19] bg-amber-50 border border-amber-200 rounded-xl p-2.5">Cochez les présents dans l’onglet « Présents » pour les affecter aux postes.</div>` : ''}
                                ${shownZonePosts.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-0.5">
                                    ${shownZonePosts.map(p => {
                                        const curHid = (obj.as || {})[p.id] || '';
                                        const opts = getPresentHuntersForAssign(curHid);
                                        const isFree = !curHid;
                                        return `<div class="p-2.5 rounded-2xl bg-white border-2 ${isFree ? 'border-emerald-200' : 'border-amber-300'} space-y-1.5">
                                            <div class="flex items-center justify-between gap-1">
                                                <span class="text-xs font-extrabold text-[#13251e] truncate">${E(p.numero)}${p.nom ? ' · ' + E(p.nom) : ''}</span>
                                                <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full ${isFree ? 'bg-emerald-100 text-[#153b2e]' : 'bg-amber-100 text-[#9a470e]'}">${isFree ? 'Libre' : 'Posté'}</span>
                                            </div>
                                            <select class="in !py-1.5 !px-2 text-xs font-bold" onchange="ChiefConsole.assignPost('${E(p.id)}',this.value)">
                                                <option value="">— Libre — (${nbChasseursAPlacer()} à placer)</option>
                                                ${opts.map(h => `<option value="${E(h.id)}" ${String(h.id) === String(curHid) ? 'selected' : ''}>${E(hn(h))} (${E(h.role || 'Posté')})</option>`).join('')}
                                            </select>
                                        </div>`;
                                    }).join('')}
                                </div>` : `<div class="text-xs text-slate-500 py-2">${carnetOnlyFreePosts ? 'Tous les postes sont affectés.' : 'Aucun poste rattaché à cette zone.'}</div>`}
                            `}

                            <div class="p-3 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2.5">
                                <div class="flex items-center justify-between gap-2 flex-wrap">
                                    <div>
                                        <div class="text-xs font-extrabold text-[#1e40af]">🐕 Traqueurs du brouillon (${activeTrackers.length})</div>
                                        <div class="text-[11px] text-slate-600">Ajoutez autant de traqueurs que nécessaire, avec un nom distinct, puis cliquez sur « 💾 Enregistrer ».</div>
                                    </div>
                                    <button type="button" onclick="ChiefConsole.syncCarnetDraftInputsToSession();subTabs.territoire='map';go('territoire');setTimeout(()=>{if(typeof toggleMapToolsBar==='function')toggleMapToolsBar(true);if(typeof activateMapTool==='function')activateMapTool('tracker');if(typeof focusActiveBattueOnMap==='function')focusActiveBattueOnMap();},120)" class="btn btn-soft !py-1.5 !px-2.5 text-[11px] shrink-0">🗺 Carte</button>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <select id="c-zone-tracker-sel" class="in !py-1.5 !px-2 text-xs font-bold bg-white">
                                        <option value="">— Chasseur / Traqueur —</option>
                                        ${[...presentList, ...(s.hunters || []).filter(x => !presentList.some(y => String(y.id) === String(x.id)))].map(h => `<option value="${E(h.id)}">${E(hn(h))}${h.role ? ' (' + E(h.role) + ')' : ''}${presentList.some(y => String(y.id) === String(h.id)) ? '' : ' · non pointé'}</option>`).join('')}
                                    </select>
                                    <input id="c-zone-tracker-lbl" class="in !py-1.5 !px-2 text-xs font-bold bg-white" placeholder="Nom du traqueur (ex. Chien 2 / Nord)">
                                    <input id="c-zone-tracker-rad" type="number" min="20" max="2000" step="10" class="in !py-1.5 !px-2 text-xs font-bold bg-white" value="150" placeholder="Rayon (m)">
                                </div>
                                <div class="flex flex-wrap gap-1.5">
                                    <button type="button" onclick="ChiefConsole.addZoneTrackerFromPresent()" class="btn text-xs py-1.5 px-3">+ Ajouter au brouillon</button>
                                    <button type="button" onclick="ChiefConsole.addSecondNamedTrackerInDraft()" class="btn btn-soft text-xs py-1.5 px-3">+ Second traqueur nommé</button>
                                </div>
                                ${activeTrackers.length ? `<div class="flex flex-wrap gap-1.5 pt-1">
                                    ${activeTrackers.map(tr => {
                                        const trH = (s.hunters || []).find(x => String(x.id) === String(tr.hunterId));
                                        const sameH = activeTrackers.filter(x => String(x.hunterId) === String(tr.hunterId));
                                        const subTag = tr.label ? ` · ${E(tr.label)}` : (sameH.length > 1 ? ` #${sameH.findIndex(x => String(x.id) === String(tr.id)) + 1}` : '');
                                        return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-blue-300 text-blue-900 text-[11px] font-extrabold">
                                            🐕 ${E(trH ? hn(trH) : 'Traqueur')}${subTag} · ${E(tr.radius || 150)} m
                                            <button type="button" onclick="ChiefConsole.renameTrackerInDraft('${E(tr.id)}')" class="text-indigo-700 hover:text-indigo-900 font-extrabold cursor-pointer" title="Renommer le tracker">✏</button>
                                            <button type="button" onclick="subTabs.territoire='map';go('territoire');setTimeout(()=>{if(map)map.setView([${Number(tr.lat)},${Number(tr.lng)}],16);},120)" class="text-sky-700 hover:text-sky-900 font-extrabold cursor-pointer" title="Voir sur la carte">📍</button>
                                            <button type="button" onclick="ChiefConsole.removeTrackerFromSession('${E(tr.id)}')" class="text-red-600 hover:text-red-800 font-extrabold cursor-pointer" title="Retirer">✕</button>
                                        </span>`;
                                    }).join('')}
                                </div>` : '<div class="text-[11px] text-slate-500">Aucun traqueur dans le brouillon.</div>'}
                            </div>

                            <div class="flex items-center justify-between gap-2 pt-1">
                                <button type="button" onclick="ChiefConsole.saveCarnet()" class="btn text-xs py-2 px-3.5">💾 Enregistrer &amp; Publier</button>
                                <button type="button" onclick="ChiefConsole.setCarnetSection('horaires')" class="btn btn-soft text-xs py-2 px-3.5">Horaires →</button>
                            </div>
                        </div>
                    `;

                    const stepHorairesHtml = `
                        <div class="sheet space-y-3" style="border-top:4px solid #0f766e">
                            <div>
                                <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#0f766e]">Étape 3 · Horaires &amp; Consignes</div>
                                <h3 class="font-display font-extrabold text-base text-[#13251e]">⏰ Encadrement, Heures &amp; Panneaux</h3>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                    <label class="!mt-0">Chef de battue</label>
                                    <input id="c-chef" class="in font-bold" value="${E(obj.chefBattue || loggedHunterName || '')}" placeholder="Nom du chef de battue" oninput="ChiefConsole.draftCarnetField('chefBattue', this.value)" onchange="ChiefConsole.draftCarnetField('chefBattue', this.value)">
                                </div>
                                <div>
                                    <label class="!mt-0">Secrétaire / adjoint</label>
                                    <input id="c-sec" class="in" value="${E(obj.secretaireBattue || '')}" placeholder="Optionnel" oninput="ChiefConsole.draftCarnetField('secretaireBattue', this.value)" onchange="ChiefConsole.draftCarnetField('secretaireBattue', this.value)">
                                </div>
                            </div>

                            <div class="grid grid-cols-3 gap-2">
                                <div class="p-2 rounded-2xl bg-[#f9f6ef] border border-[#d9d1c1] space-y-1">
                                    <div class="flex items-center justify-between gap-1">
                                        <span class="text-[10.5px] font-extrabold text-[#13251e]">Début</span>
                                        <button type="button" onclick="ChiefConsole.setCarnetTimeNow('c-hdeb','heureDebutTraque')" class="text-[10px] font-extrabold text-[#15803d] underline cursor-pointer">Maintenant</button>
                                    </div>
                                    <input id="c-hdeb" type="time" class="in !py-1.5 !px-2 text-xs font-bold bg-white" value="${E(obj.heureDebutTraque || '')}" oninput="ChiefConsole.draftCarnetField('heureDebutTraque', this.value)" onchange="ChiefConsole.draftCarnetField('heureDebutTraque', this.value)">
                                </div>
                                <div class="p-2 rounded-2xl bg-[#f9f6ef] border border-[#d9d1c1] space-y-1">
                                    <div class="flex items-center justify-between gap-1">
                                        <span class="text-[10.5px] font-extrabold text-[#13251e]">Fin</span>
                                        <button type="button" onclick="ChiefConsole.setCarnetTimeNow('c-hfin','heureFinTraque')" class="text-[10px] font-extrabold text-[#15803d] underline cursor-pointer">Maintenant</button>
                                    </div>
                                    <input id="c-hfin" type="time" class="in !py-1.5 !px-2 text-xs font-bold bg-white" value="${E(obj.heureFinTraque || '')}" oninput="ChiefConsole.draftCarnetField('heureFinTraque', this.value)" onchange="ChiefConsole.draftCarnetField('heureFinTraque', this.value)">
                                </div>
                                <div class="p-2 rounded-2xl bg-[#f9f6ef] border border-[#d9d1c1] space-y-1">
                                    <div class="flex items-center justify-between gap-1">
                                        <span class="text-[10.5px] font-extrabold text-[#13251e]">Clôture</span>
                                        <button type="button" onclick="ChiefConsole.setCarnetTimeNow('c-hclot','heureCloture')" class="text-[10px] font-extrabold text-[#15803d] underline cursor-pointer">Maintenant</button>
                                    </div>
                                    <input id="c-hclot" type="time" class="in !py-1.5 !px-2 text-xs font-bold bg-white" value="${E(obj.heureCloture || '')}" oninput="ChiefConsole.draftCarnetField('heureCloture', this.value)" onchange="ChiefConsole.draftCarnetField('heureCloture', this.value)">
                                </div>
                            </div>

                            <div class="p-2.5 rounded-2xl bg-[#f9f6ef] border border-[#e5dec9] space-y-2">
                                <div class="text-xs font-extrabold text-[#153b2e]">🚧 Panneaux « Chasse en cours »</div>
                                <div class="flex flex-wrap gap-4 text-xs font-bold">
                                    <label class="flex items-center gap-1.5 !m-0 !normal-case cursor-pointer"><input id="c-spose" type="checkbox" ${obj.signalPose ? 'checked' : ''} onchange="ChiefConsole.draftCarnetField('signalPose', this.checked);ChiefConsole.render()"><span>Panneaux posés</span></label>
                                    <label class="flex items-center gap-1.5 !m-0 !normal-case cursor-pointer"><input id="c-sret" type="checkbox" ${obj.signalRetire ? 'checked' : ''} onchange="ChiefConsole.draftCarnetField('signalRetire', this.checked);ChiefConsole.render()"><span>Panneaux retirés</span></label>
                                </div>
                                <input id="c-snotes" class="in text-xs bg-white" value="${E(obj.signalNotes || '')}" placeholder="Chemins / accès balisés..." oninput="ChiefConsole.draftCarnetField('signalNotes', this.value)" onchange="ChiefConsole.draftCarnetField('signalNotes', this.value)">
                            </div>

                            <div>
                                <label class="!mt-0">Consignes du jour</label>
                                <textarea id="c-cons" rows="2" class="in text-xs" oninput="ChiefConsole.draftCarnetField('consignes', this.value)" onchange="ChiefConsole.draftCarnetField('consignes', this.value)">${E(obj.consignes || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste')}</textarea>
                            </div>

                            <div class="flex items-center justify-between gap-2 pt-1">
                                <button type="button" onclick="ChiefConsole.saveCarnet()" class="btn text-xs py-2 px-3.5">💾 Enregistrer &amp; Publier</button>
                                <button type="button" onclick="ChiefConsole.setCarnetSection('emargement')" class="btn btn-soft text-xs py-2 px-3.5">Émarger →</button>
                            </div>
                        </div>
                    `;

                    const stepEmargementHtml = `
                        <div class="sheet space-y-2.5" style="border-top:4px solid #e11d48;background:linear-gradient(180deg,#ffffff 0%,#fff1f2 100%)">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div>
                                    <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#b91c1c]">Étape 4 · Émargement</div>
                                    <h3 class="font-display font-extrabold text-base text-[#b91c1c]">✍ Signatures (${ackCount} / ${partList.length})</h3>
                                </div>
                                <div class="flex gap-1.5 flex-wrap items-center">
                                    <button type="button" onclick="ChiefConsole.sendAckRequest()" class="btn btn-accent text-[11px] py-1.5 px-2.5">Envoyer (${presCount})</button>
                                    <button type="button" onclick="ChiefConsole.ackAllPresent()" class="btn text-[11px] py-1.5 px-2.5">Valider tous</button>
                                </div>
                            </div>
                            <details class="sheet-alt !bg-white/90 text-xs">
                                <summary class="font-extrabold text-[#13251e] cursor-pointer">Règles de sécurité FDC 66 / SDGC (${RULES_66.length} points)</summary>
                                <ul class="list-disc pl-5 space-y-1 text-xs text-[#13251e] mt-1.5">
                                    ${RULES_66.map(r => `<li>${E(r)}</li>`).join('')}
                                </ul>
                            </details>
                            <div class="space-y-1.5 pt-1">
                                ${partList.length ? partList.map(h => {
                                    const ack = obj.consignesAck[h.id];
                                    const sentAt = obj.consignesSent[h.id];
                                    const postObj = getMyTodayPost(h.id, obj);
                                    const hunterTrs = (activeTrackers || []).filter(t => String(t.hunterId) === String(h.id));
                                    const trObj = hunterTrs[0] || null;
                                    const isTracker = Boolean(hunterTrs.length || stripAccents(h.role || '').includes('traqueur'));
                                    const badgeHtml = isTracker
                                        ? `<span class="px-2 py-0.5 rounded-lg bg-blue-100 text-blue-800 text-[10px] font-extrabold">🐕 Traqueur${hunterTrs.length > 1 ? ` ×${hunterTrs.length}` : (trObj && trObj.radius ? ` · ${E(trObj.radius)} m` : '')}</span>`
                                        : `<span class="px-2 py-0.5 rounded-lg bg-emerald-100 text-[#153b2e] text-[10px] font-extrabold">🎯 Posté${postObj ? ` · ${E(postObj.numero)}${postObj.nom ? ' (' + E(postObj.nom) + ')' : ''}` : ''}</span>`;
                                    return `<div class="p-2.5 rounded-xl bg-white border ${ack ? 'border-emerald-300' : 'border-rose-200'} flex items-center justify-between gap-2">
                                        <div class="min-w-0">
                                            <div class="flex items-center gap-1.5 flex-wrap">
                                                <span class="font-extrabold text-xs text-[#13251e] truncate">${E(hn(h))}</span>
                                                ${badgeHtml}
                                            </div>
                                            <div class="text-[11px] font-semibold mt-0.5 ${ack ? 'text-[#153b2e]' : 'text-slate-500'}">
                                                ${ack ? `✓ Émargé à ${E(ack.at)} (${E(ack.by || 'Chasseur')})` : (sentAt ? `📩 Envoyé à ${E(sentAt)} — En attente` : 'En attente')}
                                            </div>
                                        </div>
                                        <button type="button" onclick="ChiefConsole.toggleAck('${E(h.id)}')" class="btn text-xs py-1.5 px-3 shrink-0 ${ack ? 'btn-soft' : 'btn-accent'}">${ack ? 'Annuler' : 'Émarger'}</button>
                                    </div>`;
                                }).join('') : '<div class="text-xs text-slate-500 py-2">Cochez les présents dans « Présents ».</div>'}
                            </div>
                        </div>
                    `;

                    const carnetV2 = () => {
                        const sectionCard = (id, num, title, sub, inner, color = '#153b2e') => `
                            <section id="${id}" class="sheet space-y-2.5" style="border-top:4px solid ${color}">
                                <div class="flex items-center gap-2">
                                    <span class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold text-white shrink-0" style="background:${color}">${num}</span>
                                    <div class="min-w-0"><h3 class="font-display font-extrabold text-sm text-[#13251e] leading-tight">${title}</h3>${sub ? `<div class="text-[11px] text-slate-500 font-semibold">${sub}</div>` : ''}</div>
                                </div>
                                ${inner}
                            </section>`;
                        const nbPostes = Object.values(obj.as || {}).filter(Boolean).length;
                        const nbTr = activeTrackers.length;
                        const speciesCount = {};
                        dayKills.forEach(k => { const key = k.sp || 'Sanglier'; speciesCount[key] = (speciesCount[key] || 0) + 1; });
                        const speciesTxt = Object.entries(speciesCount).map(([sp, n]) => `${n} ${E(sp)}`).join(' · ');
                        const jump = id => `onclick="document.getElementById('${id}').scrollIntoView({behavior:'smooth',block:'start'})"`;
                        const head = `
                            <div class="sheet space-y-2.5" style="border-top:4px solid #153b2e;background:linear-gradient(180deg,#ffffff 0%,#f1f7f2 100%)">
                                <div class="flex items-start justify-between gap-2 flex-wrap">
                                    <div>
                                        <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Carnet de battue</div>
                                        <h2 class="font-display font-extrabold text-lg text-[#13251e] leading-tight">${E(fd(D))}</h2>
                                        <div class="text-[11px] font-semibold text-slate-600">${E(s.name || 'ACCA')}${s.commune ? ' · ' + E(s.commune) : ''}</div>
                                    </div>
                                    <div class="flex flex-col items-end gap-1">${pubBadgeHtml}${netPillHtml}<button type="button" onclick="ChiefConsole.startNewFreshBattueSession()" class="text-[11px] font-extrabold px-2.5 py-1 rounded-full cursor-pointer" style="background:#fee2e2;color:#991b1b;border:1px solid #fecaca">↺ Remettre à zéro</button></div>
                                </div>
                                <div class="grid grid-cols-2 gap-1.5">
                                    <button type="button" onclick="ChiefConsole.setSess('1')" class="py-2.5 rounded-xl text-sm font-extrabold cursor-pointer ${SESS === '1' ? 'bg-[#153b2e] text-white shadow' : 'bg-[#f4f0e6] text-[#13251e] border border-[#d9d1c1]'}">☀️ Matin</button>
                                    <button type="button" onclick="ChiefConsole.setSess('2')" class="py-2.5 rounded-xl text-sm font-extrabold cursor-pointer ${SESS === '2' ? 'bg-[#153b2e] text-white shadow' : 'bg-[#f4f0e6] text-[#13251e] border border-[#d9d1c1]'}">🌤️ Après-midi</button>
                                </div>
                                <div class="flex flex-wrap gap-1.5">
                                    <button type="button" ${jump('cv-prelev')} class="px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer border bg-amber-50 border-amber-300 text-[#9a470e]">🎯 ${dayKills.length} prélèvement(s)</button>
                                </div>
                            </div>`;

                        const lieu = sectionCard('cv-lieu', 1, 'Lieu de la battue', 'Zone et lieu-dit', `
                            ${(s.zones || []).length ? `<details class="rounded-2xl border-2 border-[#d9d1c1] bg-white" ${window._zoneOpen ? 'open' : ''} ontoggle="window._zoneOpen=this.open"><summary class="cursor-pointer list-none flex items-center justify-between gap-2 px-3 py-2.5"><span class="text-xs font-extrabold text-[#13251e]">${(() => { const zz = (s.zones || []).find(z => String(z.id).trim() === String(obj.zoneId || '').trim()); return zz ? `<span class="w-2.5 h-2.5 rounded-full inline-block mr-1.5" style="background:${E(zz.col || '#16a34a')}"></span>${E(zz.nom)}` : '<span class="text-slate-500">Aucune zone choisie</span>'; })()}</span><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">Choisir ▾</span></summary><div class="flex flex-wrap gap-2 px-3 pb-3">${String(obj.zoneId || '').trim() ? `<button type="button" onclick="window._zoneOpen=false;ChiefConsole.setZone('')" class="px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer border-2 border-red-200 bg-red-50 text-red-700">✕ Aucune zone</button>` : ''}${(s.zones || []).map(z => {
                                    const isSel = String(z.id).trim() === String(obj.zoneId || '').trim();
                                    return `<button type="button" onclick="window._zoneOpen=false;ChiefConsole.setZone('${E(z.id)}')" class="shrink-0 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer border-2 flex items-center gap-1.5 ${isSel ? 'bg-emerald-50 border-[#15803d] text-[#153b2e]' : 'bg-white border-[#d9d1c1] text-[#13251e]'}"><span class="w-2.5 h-2.5 rounded-full" style="background:${E(z.col || '#16a34a')}"></span>${E(z.nom)}${isSel ? ' ✓' : ''}</button>`;
                                }).join('')}
                            </div></details>` : `<div class="text-xs font-bold text-[#9a470e] bg-amber-50 border border-amber-200 rounded-xl p-2.5">Aucune zone créée.</div>`}
                            <div class="flex gap-1.5">
                                <button type="button" onclick="ChiefConsole.syncCarnetDraftInputsToSession();subTabs.territoire='map';go('territoire');setTimeout(()=>{if(typeof focusActiveBattueOnMap==='function')focusActiveBattueOnMap();},250)" class="btn text-[11px] py-1 px-2.5">🗺 Voir sur la carte</button>
                                <button type="button" onclick="ChiefConsole.setTab('zones')" class="btn btn-soft text-[11px] py-1 px-2.5">+ Nouvelle zone</button>
                                <button type="button" onclick="openAllZonesModal()" class="btn btn-soft text-[11px] py-1 px-2.5">Voir toutes</button>
                            </div>
                            <div><label class="!mt-0">Lieu-dit / secteur</label>
                                <input id="c-secteur" class="in font-bold" value="${E(obj.secteur || '')}" placeholder="Ex. Bois Noir / Versant Sud" oninput="ChiefConsole.draftCarnetField('secteur', this.value)" onchange="ChiefConsole.draftCarnetField('secteur', this.value)"></div>`, '#15803d');

                        const qui = sectionCard('cv-qui', 2, 'Responsables', 'Chef de battue et secrétaire', `
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div><label class="!mt-0">Chef de battue</label>
                                    <input id="c-chef" class="in font-bold" value="${E(obj.chefBattue || loggedHunterName || '')}" placeholder="Nom du chef de battue" oninput="ChiefConsole.draftCarnetField('chefBattue', this.value)" onchange="ChiefConsole.draftCarnetField('chefBattue', this.value)"></div>
                                <div><label class="!mt-0">Secrétaire</label>
                                    <input id="c-sec" class="in" value="${E(obj.secretaireBattue || '')}" placeholder="Optionnel" oninput="ChiefConsole.draftCarnetField('secretaireBattue', this.value)" onchange="ChiefConsole.draftCarnetField('secretaireBattue', this.value)"></div>
                            </div>`, '#235946');

                        const timeBox = (id, lbl, field, val) => `
                            <div class="hb-row">
                                <label class="!mt-0 !mb-0 hb-lbl">${lbl}</label>
                                <input id="${id}" type="time" class="in hb-time" value="${E(val || '')}" oninput="ChiefConsole.draftCarnetField('${field}', this.value)" onchange="ChiefConsole.draftCarnetField('${field}', this.value)">
                                <button type="button" onclick="ChiefConsole.setCarnetTimeNow('${id}','${field}')" class="btn btn-soft hb-now">Maintenant</button>
                            </div>`;
                        const heures = sectionCard('cv-heures', 3, 'Horaires', 'Début, fin de traque et clôture', `
                            <div class="space-y-2">
                                ${timeBox('c-hdeb', 'Début traque', 'heureDebutTraque', obj.heureDebutTraque)}
                                ${timeBox('c-hfin', 'Fin traque', 'heureFinTraque', obj.heureFinTraque)}
                                ${timeBox('c-hclot', 'Clôture', 'heureCloture', obj.heureCloture)}
                            </div>`, '#b85d19');

                        const postesInner = !obj.zoneId
                            ? `<div class="text-xs font-bold text-[#9a470e] bg-amber-50 border border-amber-200 rounded-xl p-2.5">Choisissez d’abord une zone (bloc 1).</div>`
                            : `<div class="flex items-center justify-between gap-2 flex-wrap">
                                    <div class="text-[11px] font-bold text-[#235946]">${nbPostes} poste(s) affecté(s) sur ${zonePostsAll.length} · ${presList.length} présent(s)</div>
                                    <button type="button" onclick="ChiefConsole.toggleCarnetOnlyFreePosts()" class="btn btn-soft text-[11px] py-1 px-2.5">${carnetOnlyFreePosts ? 'Voir tous' : 'Seulement les libres'}</button>
                               </div>
                               ${!presentList.length ? `<div class="text-xs font-bold text-[#b85d19] bg-amber-50 border border-amber-200 rounded-xl p-2.5">Aucun chasseur pointé présent : cochez-les dans l’onglet « Présents ».</div>` : ''}
                               <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[26rem] overflow-y-auto pr-0.5">
                                   ${shownZonePosts.map(p => {
                                       const curHid = (obj.as || {})[p.id] || '';
                                       const opts = getPresentHuntersForAssign(curHid);
                                       return `<div class="p-2 rounded-xl bg-white border-2 ${curHid ? 'border-amber-300' : 'border-emerald-200'} space-y-1">
                                           <div class="text-xs font-extrabold text-[#13251e] truncate">${E(p.numero)}${p.nom ? ' · ' + E(p.nom) : ''}</div>
                                           <select class="in !py-1.5 !px-2 text-xs font-bold" onchange="ChiefConsole.assignPost('${E(p.id)}',this.value)">
                                               <option value="">— Libre — (${nbChasseursAPlacer()} à placer)</option>
                                               ${opts.map(h => `<option value="${E(h.id)}" ${String(h.id) === String(curHid) ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}
                                           </select></div>`;
                                   }).join('') || '<div class="text-xs text-slate-500 py-2">Aucun poste à afficher.</div>'}
                               </div>
                               <div class="flex gap-1.5 flex-wrap"><button type="button" onclick="ChiefConsole.syncCarnetDraftInputsToSession();subTabs.territoire='map';go('territoire');setTimeout(()=>{if(typeof focusActiveBattueOnMap==='function')focusActiveBattueOnMap();},250)" class="btn text-[11px] py-1 px-2.5">🗺 Voir les postes sur la carte</button>
                               <button type="button" onclick="ChiefConsole.openGuestModal()" class="btn btn-soft text-[11px] py-1 px-2.5">+ Ajouter un invité</button></div>`;
                        const postes = sectionCard('cv-postes', 4, 'Postes', 'Qui est à quel poste', postesInner, '#9a470e');

                        const allHunters = [...presentList, ...(s.hunters || []).filter(x => !presentList.some(y => String(y.id) === String(x.id)))];
                        const traqueurs = sectionCard('cv-trac', 5, 'Traqueurs et chiens', `${nbTr} en action · autant que nécessaire`, `
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <select id="c-zone-tracker-sel" class="in !py-1.5 !px-2 text-xs font-bold bg-white">
                                    <option value="">— Choisir la personne —</option>
                                    ${allHunters.map(h => `<option value="${E(h.id)}">${E(hn(h))}${presentList.some(y => String(y.id) === String(h.id)) ? '' : ' · non pointé'}</option>`).join('')}
                                </select>
                                <input id="c-zone-tracker-lbl" class="in !py-1.5 !px-2 text-xs font-bold bg-white" placeholder="Nom du chien / secteur">
                                <input id="c-zone-tracker-rad" type="number" min="20" max="2000" step="10" class="in !py-1.5 !px-2 text-xs font-bold bg-white" value="150" placeholder="Rayon (m)">
                            </div>
                            <button type="button" onclick="ChiefConsole.addZoneTrackerFromPresent()" class="btn w-full text-xs py-2">+ Ajouter un traqueur</button>
                            <button type="button" onclick="ChiefConsole.syncCarnetDraftInputsToSession();subTabs.territoire='map';go('territoire');setTimeout(()=>{if(typeof toggleMapToolsBar==='function')toggleMapToolsBar(true);},250)" class="btn btn-soft w-full text-[11px] py-1.5">🗺 Placer / déplacer les traqueurs sur la carte</button>
                            ${activeTrackers.length ? `<div class="space-y-1.5">${activeTrackers.map(tr => {
                                const trH = (s.hunters || []).find(x => String(x.id) === String(tr.hunterId));
                                return `<div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-blue-50 border border-blue-200 text-xs">
                                    <div class="font-extrabold text-blue-900 truncate">🐕 ${E(trH ? hn(trH) : 'Traqueur')}${tr.label ? ' · ' + E(tr.label) : ''} <span class="font-semibold text-blue-700">· ${E(tr.radius || 150)} m</span></div>
                                    <div class="flex gap-1.5 shrink-0">
                                        <button type="button" onclick="ChiefConsole.syncCarnetDraftInputsToSession();subTabs.territoire='map';go('territoire');setTimeout(()=>{if(map)map.setView([${Number(tr.lat)},${Number(tr.lng)}],16);},250)" class="btn btn-soft !py-1 !px-2 text-[11px]" title="Voir et déplacer sur la carte">📍</button>
                                        <button type="button" onclick="ChiefConsole.renameTrackerInDraft('${E(tr.id)}')" class="btn btn-soft !py-1 !px-2 text-[11px]">✏</button>
                                        <button type="button" onclick="ChiefConsole.removeTrackerFromSession('${E(tr.id)}')" class="btn btn-danger !py-1 !px-2 text-[11px]">✕</button>
                                    </div></div>`;
                            }).join('')}</div>` : '<div class="text-[11px] text-slate-500">Aucun traqueur ajouté.</div>'}`, '#1e40af');

                        const secu = sectionCard('cv-secu', 6, 'Sécurité et émargement', `${ackCount} / ${partList.length} signature(s)`, `
                            <div><label class="!mt-0">Consignes de sécurité</label>
                                <textarea id="c-cons" rows="2" class="in text-xs" oninput="ChiefConsole.draftCarnetField('consignes', this.value)" onchange="ChiefConsole.draftCarnetField('consignes', this.value)">${E(obj.consignes || s.defaultConsigneText || '')}</textarea></div>
                            <div class="flex flex-wrap gap-4 text-xs font-bold">
                                <label class="flex items-center gap-1.5 !m-0 !normal-case cursor-pointer"><input id="c-spose" type="checkbox" ${obj.signalPose ? 'checked' : ''} onchange="ChiefConsole.draftCarnetField('signalPose', this.checked);ChiefConsole.render()"><span>Panneaux « Chasse en cours » posés</span></label>
                                <label class="flex items-center gap-1.5 !m-0 !normal-case cursor-pointer"><input id="c-sret" type="checkbox" ${obj.signalRetire ? 'checked' : ''} onchange="ChiefConsole.draftCarnetField('signalRetire', this.checked);ChiefConsole.render()"><span>Panneaux retirés</span></label>
                            </div>
                            <input id="c-snotes" class="in text-xs bg-white" value="${E(obj.signalNotes || '')}" placeholder="Chemins / accès balisés..." oninput="ChiefConsole.draftCarnetField('signalNotes', this.value)" onchange="ChiefConsole.draftCarnetField('signalNotes', this.value)">
                            <details class="sheet-alt !bg-white/90 text-xs"><summary class="font-extrabold cursor-pointer">Règles de sécurité FDC 66 / SDGC (${RULES_66.length} points)</summary>
                                <ul class="list-disc pl-5 space-y-1 mt-1.5">${RULES_66.map(r => `<li>${E(r)}</li>`).join('')}</ul></details>
                            <div class="flex gap-1.5 flex-wrap">
                                <button type="button" onclick="ChiefConsole.sendAckRequest()" class="btn btn-accent text-[11px] py-1.5 px-2.5">📩 Envoyer aux présents (${presList.length})</button>
                                <button type="button" onclick="ChiefConsole.ackAllPresent()" class="btn text-[11px] py-1.5 px-2.5">✓ Valider tous</button>
                            </div>
                            <div class="space-y-1.5">
                                ${partList.length ? partList.map(h => {
                                    const ack = obj.consignesAck[h.id];
                                    const postObj = getMyTodayPost(h.id, obj);
                                    const isTr = activeTrackers.some(t => String(t.hunterId) === String(h.id));
                                    return `<div class="p-2 rounded-xl bg-white border ${ack ? 'border-emerald-300' : 'border-rose-200'} flex items-center justify-between gap-2">
                                        <div class="min-w-0"><div class="font-extrabold text-xs text-[#13251e] truncate">${E(hn(h))} <span class="font-semibold text-slate-500">${isTr ? '🐕 traqueur' : (postObj ? '🎯 ' + E(postObj.numero) : '')}</span></div>
                                        <div class="text-[11px] font-semibold ${ack ? 'text-[#153b2e]' : 'text-slate-500'}">${ack ? `✓ Émargé à ${E(ack.at)}` : 'En attente'}</div></div>
                                        <button type="button" onclick="ChiefConsole.toggleAck('${E(h.id)}')" class="btn text-xs py-1.5 px-3 shrink-0 ${ack ? 'btn-soft' : 'btn-accent'}">${ack ? 'Annuler' : 'Émarger'}</button></div>`;
                                }).join('') : '<div class="text-xs text-slate-500 py-1">Pointez les présents pour les faire émarger.</div>'}
                            </div>`, '#b91c1c');

                        const prelev = sectionCard('cv-prelev', 7, 'Prélèvements', dayKills.length ? speciesTxt : 'Aucun pour cette séance', `
                            <div class="grid grid-cols-2 gap-1.5">
                                <button type="button" onclick="openKillModal('', '', false, false)" class="btn text-xs py-2">➕ Ajouter un prélèvement</button>
                                <button type="button" onclick="openEditHistoSessionModal('${E(D)}','${E(SESS)}')" class="btn btn-soft text-xs py-2">✏ Modifier / supprimer</button>
                            </div>
                            ${dayKills.length ? `<div class="space-y-1.5">${dayKills.map(k => `
                                <div class="p-2 rounded-xl bg-[#fffaf3] border border-[#e6cfb3] flex items-center gap-2 text-xs">
                                    ${k.photo ? `<img src="${E(k.photo)}" onclick="openLb(this.src)" class="w-10 h-10 object-cover rounded-lg border border-[#d9d1c1] shrink-0 cursor-pointer" alt="">` : ''}
                                    <div class="min-w-0"><b>${E(k.sp || 'Sanglier')}</b>${k.code ? ` (${E(k.code)})` : ''}${k.w ? ` · ${E(k.w)} kg` : ''}${k.br ? ` · bague ${E(k.br)}` : ''}
                                    <div class="text-[11px] text-slate-600 truncate">${E(k.tireur || 'Tireur non précisé')}${k.poste ? ' · ' + E(k.poste) : ''}</div></div>
                                </div>`).join('')}</div>` : ''}`, '#9a470e');

                        const incs = Array.isArray(obj.incidents) ? obj.incidents : [];
                        const incidents = sectionCard('cv-inc', 8, 'Incidents et observations', `${incs.length} noté(s)`, `
                            <div class="grid grid-cols-1 gap-2">
                                <select id="c-inctype" class="in !py-1.5 text-xs font-bold bg-white">
                                    <option>Animal blessé / Recherche au sang</option><option>Incident de sécurité</option><option>Accident</option><option>Chien blessé ou perdu</option><option>Observation / Autre</option>
                                </select>
                                <input id="c-incdet" class="in !py-1.5 text-xs bg-white" placeholder="Ce qui s’est passé">
                                <input id="c-incact" class="in !py-1.5 text-xs bg-white" placeholder="Mesure prise (optionnel)">
                                <button type="button" onclick="ChiefConsole.addIncident()" class="btn btn-soft text-xs py-1.5">+ Noter</button>
                            </div>
                            ${incs.map(x => `<div class="p-2 rounded-xl bg-rose-50 border border-rose-200 text-xs flex items-start justify-between gap-2"><div><b>${E(x.time || '')} · ${E(x.type || '')}</b><div>${E(x.detail || '')}${x.action ? ' → ' + E(x.action) : ''}</div></div><button type="button" onclick="ChiefConsole.delIncident('${E(x.id)}')" class="btn btn-danger !py-1 !px-2 text-[11px] shrink-0">✕</button></div>`).join('')}`, '#be123c');

                        const recap = `
                            <div class="sheet-alt text-[11px] font-semibold text-slate-700 space-y-0.5">
                                <div><b>Récapitulatif :</b> ${presList.length} présent(s) · ${nbPostes} posté(s) · ${nbTr} traqueur(s)/chien(s) · ${dayKills.length} prélèvement(s)${dayKills.length ? ' (' + speciesTxt + ')' : ''} · ${incs.length} incident(s)</div>
                                <button type="button" onclick="openCarnetPrintExportModal()" class="btn btn-soft text-[11px] py-1 px-2.5 mt-1">🖨 Fiche imprimable / export</button>
                            </div>`;

                        const bar = `
                            <div class="sticky bottom-2 z-10 flex gap-1.5 p-2 rounded-2xl bg-white/95 border border-[#d9d1c1] shadow-lg backdrop-blur">
                                <button type="button" onclick="ChiefConsole.saveCarnet()" class="btn flex-1 text-sm py-2.5">💾 Enregistrer &amp; publier</button>
                            </div>
                            <div class="flex gap-1.5 justify-center pt-1">
                                <button type="button" onclick="ChiefConsole.closeBattueSessionNow()" class="btn btn-soft text-xs py-2 px-3">🔒 Clôturer la battue</button>
                                <button type="button" onclick="ChiefConsole.startNewFreshBattueSession()" class="btn btn-soft text-xs py-2 px-3">🆕 Nouvelle chasse</button>
                            </div>`;
                        const cbStep = (ok, lbl, id) => `<a href="#" onclick="event.preventDefault();var e=document.getElementById('${id}');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})" class="${ok ? 'ok' : 'todo'}"><i></i><span>${lbl}</span></a>`;
                        const cbProg = `<div class="cb-prog">${cbStep(Boolean(obj.zoneId), 'Zone', 'cv-lieu')}${cbStep(Boolean(obj.chefBattue || loggedHunterName), 'Chef', 'cv-qui')}${cbStep(Boolean(obj.heureDebutTraque && obj.heureFinTraque), 'Horaires', 'cv-heures')}${cbStep(nbPostes > 0, 'Postes', 'cv-postes')}</div>`;
                        return `<div class="space-y-3 pb-2">${head}${cbProg}${lieu}${qui}${heures}${postes}${traqueurs}${secu}${prelev}${incidents}${recap}${bar}</div>`;
                    };

                    const activeCarnetStepHtml = carnetSection === 'terrain'
                        ? stepTerrainHtml
                        : (carnetSection === 'horaires'
                            ? stepHorairesHtml
                            : (carnetSection === 'emargement' ? stepEmargementHtml : stepZoneHtml));

                    body = carnetV2();

                    const hasSessionActivity = (d, sn) => {
                        const sd = getSessionData(d, sn);
                        const hasZone = Boolean(sd.zoneId || (sd.secteur && String(sd.secteur).trim()));
                        const hasAs = Object.values(sd.as || {}).some(Boolean);
                        const hasTr = Array.isArray(sd.trackers) && sd.trackers.length > 0;
                        const hasInc = Array.isArray(sd.incidents) && sd.incidents.length > 0;
                        const hasKills = (s.kills || []).some(k => k && k.date === d && ((k.session || '1') === sn || (!k.session && sn === '1')));
                        return Boolean(hasZone || hasAs || hasTr || hasInc || hasKills);
                    };

                    const histDates = Object.keys(s.battues || {})
                        .filter(d => hasSessionActivity(d, '1') || hasSessionActivity(d, '2'))
                        .sort()
                        .reverse();

                    const renderCarnetTrackBox = (d, sn, lbl) => {
                        const sd = getSessionData(d, sn);
                        const zObj = (s.zones || []).find(z => String(z.id) === String(sd.zoneId));
                        const zName = zObj ? zObj.nom : (sd.secteur || 'Non défini');
                        const postsCount = Object.values(sd.as || {}).filter(Boolean).length;
                        const trCount = Array.isArray(sd.trackers) ? sd.trackers.length : 0;
                        const kList = (s.kills || []).filter(k => k && k.date === d && ((k.session || '1') === sn || (!k.session && sn === '1')));
                        const kCount = kList.length;
                        const active = hasSessionActivity(d, sn);
                        const key = `${d}_${sn}`;
                        const isExpanded = histoExpandedKey === key;
                        const info = getSessionSummaryDetails(d, sn);

                        return `<div class="sheet-alt !p-2.5 text-xs space-y-1.5 ${active ? 'bg-white border-emerald-200' : 'opacity-70'}">
                            <div class="flex items-center justify-between gap-2">
                                <span class="font-extrabold text-[#13251e]">${lbl}</span>
                                <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full ${active ? 'bg-emerald-100 text-[#153b2e]' : 'bg-slate-100 text-slate-500'}">${active ? 'Renseignée' : 'Vide'}</span>
                            </div>
                            <div class="text-[11px] text-slate-600">Zone : <b>${E(zName)}</b></div>
                            <div class="text-[11px] font-bold text-[#235946]">${postsCount} posté(s) · ${trCount} traqueur(s) · ${kCount} prélèvement(s)</div>
                            <div class="flex gap-1.5 pt-0.5 flex-wrap">
                                <button type="button" onclick="D='${E(d)}';SESS='${sn}';window._manualSessionOverride=true;ChiefConsole.setTab('carnet')" class="btn btn-soft text-[11px] py-1 px-2">Ouvrir</button>
                                ${active ? `<button type="button" onclick="ChiefConsole.toggleHistoSummary('${E(d)}','${sn}')" class="btn btn-soft text-[11px] py-1 px-2">${isExpanded ? 'Masquer' : 'Résumé'}</button>` : ''}
                                ${active ? `<button type="button" onclick="ChiefConsole.deleteHistoSession('${E(d)}','${sn}')" class="btn btn-danger text-[11px] py-1 px-2">Suppr.</button>` : ''}
                            </div>
                            ${isExpanded ? `
                                <div class="mt-2 pt-2 border-t border-dashed border-[#d9d1c1] space-y-1.5 text-[11px] text-[#13251e] bg-[#f9f6ef] p-2 rounded-xl">
                                    <div><b>Chef :</b> ${E(info.chef)} · <b>Secrétaire :</b> ${E(info.secretaire)}</div>
                                    <div><b>Horaires :</b> Début ${E(info.debut)} · Fin ${E(info.fin)} · Clôture ${E(info.cloture)}</div>
                                    <div><b>Émargements :</b> ${info.ackCount} / ${info.partCount} · <b>Signalisation :</b> ${info.signalPose ? 'Posée' : 'Non'} / ${info.signalRetire ? 'Retirée' : 'Non'}</div>
                                    <div><b>Postes affectés (${info.postsAssigned.length}) :</b> ${info.postsAssigned.length ? E(info.postsAssigned.join(', ')) : 'Aucun'}</div>
                                    <div><b>Traqueurs (${info.trackerNames.length}) :</b> ${info.trackerNames.length ? E(info.trackerNames.join(', ')) : 'Aucun'}</div>
                                    ${renderChiefSessionKillsHtml(info.killsList)}
                                    ${info.incList.length ? `<div><b>Incidents (${info.incList.length}) :</b> ${E(info.incList.map(x => `${x.type}: ${x.detail}`).join(' | '))}</div>` : ''}
                                    ${info.consignes ? `<div><b>Consignes :</b> ${E(info.consignes)}</div>` : ''}
                                </div>
                            ` : ''}
                        </div>`;
                    };

                                   } else if (cTab === 'territoire') {
                    const zOpts = zid => `<option value="">— Zone —</option>` + (s.zones || []).map(z => `<option value="${E(z.id)}" ${String(z.id) === String(zid) ? 'selected' : ''}>${E(z.nom)}</option>`).join('');
                    const pList = postFilter === 'unassigned' ? (s.postes || []).filter(p => posteZones(p).length === 0) : (s.postes || []);
                    body = `
                        <div class="sheet space-y-2.5">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div class="flex items-center gap-2">
                                    <div class="font-display font-extrabold text-sm text-[#13251e]">Zones &amp; Postes (${(s.zones || []).length} zones · ${(s.postes || []).length} postes)</div>
                                </div>
                                <button type="button" onclick="toggleMapToolsBar(true);subTabs.territoire='map';go('territoire')" class="btn btn-soft text-xs py-1 px-2.5">🗺 Carte</button>
                            </div>
                            <div class="seg-bar">
                                <button type="button" onclick="ChiefConsole.setTerrSub('zones')" class="seg-btn ${terrSub === 'zones' ? 'active' : ''}">🗺 Zones (${(s.zones || []).length})</button>
                                <button type="button" onclick="ChiefConsole.setTerrSub('postes')" class="seg-btn ${terrSub === 'postes' ? 'active' : ''}">📍 Postes (${(s.postes || []).length})</button>
                            </div>
                            ${terrSub === 'zones' ? `
                                <form onsubmit="ChiefConsole.addZone(event)" class="grid grid-cols-3 gap-2">
                                    <input id="c-znom" class="in col-span-2" placeholder="Nom de la zone...">
                                    <select id="c-zcol" class="in" aria-label="Couleur de la zone">${COL.map(([c, n]) => `<option value="${E(c)}">${E(n)}</option>`).join('')}</select>
                                    <button type="submit" class="btn col-span-3 text-xs py-2">+ Créer la zone et l’activer</button>
                                </form>
                                <button type="button" onclick="V2.impPick()" class="btn btn-soft w-full text-xs py-2">📥 Importer une carte (fichier KML, GPX ou GeoJSON)</button>
                                ${(typeof V2 !== 'undefined' && V2.poiList) ? V2.poiList() : ''}
                                <input type="search" class="in text-sm" placeholder="🔍 Rechercher une zone ou un poste…" oninput="V2.srch(this.value,'c-zone-list')" style="min-height:42px">
                                <div id="c-zone-list" class="space-y-1.5">
                                    ${(s.zones || []).map(z => `<div class="sheet-alt space-y-1.5 text-xs">
                                        <div class="flex items-center justify-between gap-2">
                                            <input type="color" value="${E(z.col || '#16a34a')}" onchange="ChiefConsole.editZoneColor('${E(z.id)}',this.value)" class="w-7 h-7 rounded cursor-pointer border border-[#d9d1c1] bg-transparent shrink-0" title="Couleur de la zone"><select onchange="V2.zoneSetType('${E(z.id)}',this.value)" class="in !w-auto !py-1 !px-1.5 text-[11px] font-bold" title="Type de zone">${Object.entries(V2.ZTYPE).map(([k, l]) => `<option value="${k}" ${(z.type || 'battue') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
                                            <input class="in !py-1 !px-2 text-xs font-bold flex-1" value="${E(z.nom)}" onchange="ChiefConsole.renameZone('${E(z.id)}',this.value)">
                                            <button type="button" onclick="ChiefConsole.setZone('${E(z.id)}')" class="btn ${String(obj.zoneId) === String(z.id) ? 'btn-accent' : 'btn-soft'} text-[11px] py-1 px-2 shrink-0">${String(obj.zoneId) === String(z.id) ? 'Active' : 'Activer'}</button>
                                            <button type="button" onclick="ChiefConsole.delZone('${E(z.id)}')" class="btn btn-danger text-[11px] py-1 px-2 shrink-0">✕</button>
                                        </div>
                                        <div class="flex items-center justify-between gap-1.5 flex-wrap pt-0.5">
                                            ${(() => {
                                                const zPosts = (s.postes || []).filter(p => posteZones(p).map(String).includes(String(z.id)));
                                                const zOcc = zPosts.filter(p => Boolean(obj.as && obj.as[p.id])).length;
                                                const zFree = Math.max(0, zPosts.length - zOcc);
                                                return `<span class="text-[10.5px] font-bold text-slate-600">${Array.isArray(z.pts) ? z.pts.length : 0} pt(s) · <b>${zPosts.length}</b> poste(s) (<span class="text-[#153b2e]">${zFree} libre(s)</span> · <span class="text-[#9a470e]">${zOcc} pris</span>)</span>`;
                                            })()}
                                            <div class="flex items-center gap-1">
                                                <button type="button" onclick="startInteractiveZoneContourEdit('${E(z.id)}')" class="btn btn-soft text-[11px] py-1 px-2">✏ Contour</button>
                                                <button type="button" onclick="ChiefConsole.recenterZoneOnMap('${E(z.id)}')" class="btn btn-soft text-[11px] py-1 px-2">🎯 Centrer</button>
                                                <button type="button" onclick="goToZoneOnMap('${E(z.id)}')" class="btn btn-soft text-[11px] py-1 px-2">Carte</button>
                                            </div>
                                        </div>
                                    </div>`).join('') || '<div class="text-xs text-slate-400">Aucune zone.</div>'}
                                </div>
                            ` : `
                                <form onsubmit="ChiefConsole.addPost(event)" class="grid grid-cols-2 gap-2">
                                    <input id="c-pnum" class="in" placeholder="N° poste (ex. Poste N°93)">
                                    <input id="c-pnom" class="in" placeholder="Lieu-dit / repère">
                                    <select id="c-pzone" class="in col-span-2">${zOpts(obj.zoneId || '')}</select>
                                    <input id="c-pnotes" class="in col-span-2" placeholder="Consignes du poste...">
                                    <button type="submit" class="btn col-span-2 text-xs py-2">+ Ajouter un poste</button>
                                </form>
                                <div class="flex gap-1.5">
                                    <button type="button" onclick="ChiefConsole.setPostFilter('all')" class="flex-1 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${postFilter === 'all' ? 'bg-[#153b2e] text-white' : 'bg-[#f4f0e6] text-[#13251e]'}">Tous (${(s.postes || []).length})</button>
                                    <button type="button" onclick="ChiefConsole.setPostFilter('unassigned')" class="flex-1 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${postFilter === 'unassigned' ? 'bg-[#153b2e] text-white' : 'bg-[#f4f0e6] text-[#13251e]'}">Sans zone</button>
                                </div>
                                <button type="button" onclick="ChiefConsole.autoZonesTous()" class="btn btn-soft w-full text-xs py-2">📍 Rattacher chaque poste à toutes les zones où il se trouve</button>
                                <input type="search" class="in text-sm" placeholder="🔍 Rechercher un poste (numéro, lieu-dit, chasseur)…" oninput="V2.srch(this.value,'c-post-list')" style="min-height:42px">
                                <div id="c-post-list" class="space-y-1.5 max-h-96 overflow-y-auto">
                                    ${pList.map(p => {
                                        const zl = posteZones(p);
                                        const curHid = obj.as[p.id] || '';
                                        return `<div class="sheet-alt text-xs space-y-1.5">
                                            <div class="flex items-center justify-between gap-2">
                                                <b>${E(p.numero)} ${p.nom ? '· ' + E(p.nom) : ''}</b>
                                                <button type="button" onclick="ChiefConsole.delPost('${E(p.id)}')" class="btn btn-danger text-[11px] py-0.5 px-2">✕</button>
                                            </div>
                                            <div><div class="text-[11px] font-bold text-[#4B5B54] mb-1">Zones du poste (plusieurs possibles)</div><div class="flex flex-wrap gap-1.5">${(s.zones || []).length ? (s.zones || []).map(z => { const on = zl.map(String).includes(String(z.id)); return `<button type="button" onclick="ChiefConsole.togglePostZone('${E(p.id)}','${E(z.id)}')" class="btn ${on ? '' : 'btn-soft'} text-[11px] py-1 px-2.5" style="${on ? '' : 'opacity:.85'}">${on ? '✓ ' : ''}${E(z.nom || 'Zone')}</button>`; }).join('') : '<span class="text-[11px] text-slate-500">Aucune zone créée</span>'}</div></div>
                                            <select class="in text-xs py-1" onchange="ChiefConsole.assignPost('${E(p.id)}',this.value)">
                                                <option value="">— Libre — (${nbChasseursAPlacer()} à placer)</option>
                                                ${(() => {
                                                    const presOpts = getPresentHuntersForAssign(curHid);
                                                    return presOpts.length
                                                        ? presOpts.map(h => `<option value="${E(h.id)}" ${String(h.id) === String(curHid) ? 'selected' : ''}>${E(hn(h))} (${E(h.role || 'Posté')})</option>`).join('')
                                                        : '<option value="" disabled>Aucun chasseur coché présent</option>';
                                                })()}
                                            </select>
                                        </div>`;
                                    }).join('')}
                                </div>
                            `}
                        </div>
                    `;
                } else if (cTab === 'equipe') {
                    const q = stripAccents(eqQ);
                    const hasMissingDoc = (h) => {
                        const pInfo = getPermitInfo(h);
                        const hasPermit = Boolean(pInfo.numero || pInfo.photoJointe);
                        const hasPhone = Boolean(String(h.telephone || '').trim());
                        return !hasPermit || !hasPhone;
                    };
                    const getMissingReasons = (h) => {
                        const pInfo = getPermitInfo(h);
                        const miss = [];
                        if (!pInfo.numero && !pInfo.photoJointe) miss.push('Permis manquant');
                        if (!String(h.telephone || '').trim()) miss.push('Téléphone manquant');
                        return miss;
                    };
                    const isGuestItem = h => Boolean(h && (h.isGuest === true || String(h.id || '').startsWith('inv_')));
                    const regularMembersAll = (s.hunters || []).filter(h => !isGuestItem(h));
                    const guestMembersAll = (s.hunters || []).filter(h => isGuestItem(h));
                    const missingOnly = eqScope === 'missing';
                    const missingTotal = regularMembersAll.filter(hasMissingDoc).length;
                    const matchesFilter = h => {
                        if (missingOnly && !hasMissingDoc(h)) return false;
                        if (!q) return true;
                        const pInfo = getPermitInfo(h);
                        return stripAccents(`${h.nom || ''} ${h.prenom || ''} ${h.role || ''} ${h.telephone || ''} ${pInfo.numero || ''}`).includes(q);
                    };
                    const list = regularMembersAll
                        .filter(matchesFilter)
                        .sort((a, b) => {
                            const pa = isHunterPresentForDate(a, D, SESS) ? 0 : 1;
                            const pb = isHunterPresentForDate(b, D, SESS) ? 0 : 1;
                            if (pa !== pb) return pa - pb;
                            return stripAccents(hn(a)).localeCompare(stripAccents(hn(b)));
                        });
                    const guestFilteredList = guestMembersAll
                        .filter(matchesFilter)
                        .sort((a, b) => {
                            const pa = isHunterPresentForDate(a, D, SESS) ? 0 : 1;
                            const pb = isHunterPresentForDate(b, D, SESS) ? 0 : 1;
                            if (pa !== pb) return pa - pb;
                            return stripAccents(hn(a)).localeCompare(stripAccents(hn(b)));
                        });

                    const renderMemberCardHtml = (h, isGuestCard = false) => {
                        const pres = isHunterPresentForDate(h, D, SESS);
                        const ack = obj.consignesAck[h.id];
                        const pInfo = getPermitInfo(h);
                        const missingReasons = getMissingReasons(h);
                        const isMissing = !isGuestCard && missingReasons.length > 0;
                        const isExp = expandedTeamHunterId === String(h.id);
                        const isEd = editingTeamHunterId === String(h.id);
                        const postObj = getMyTodayPost(h.id, obj);
                        const cardToneClass = isGuestCard
                            ? '!border-2 !border-amber-400 !bg-amber-50/90'
                            : (isMissing ? '!border-2 !border-[#dc2626] !bg-[#fff5f5]' : '');

                        return `<div class="sheet-alt space-y-2 text-xs ${cardToneClass}">
                            <div class="space-y-1.5">
                                <div role="button" tabindex="0" onclick="ChiefConsole.toggleEditTeamHunter('${E(h.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();ChiefConsole.toggleEditTeamHunter('${E(h.id)}')}" class="min-w-0 cursor-pointer select-none">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <span class="font-extrabold ${isGuestCard ? 'text-[#7c2d12]' : (isMissing ? 'text-[#991b1b]' : 'text-[#13251e]')}">${E(hn(h))}</span>
                                        ${isGuestCard ? '<span class="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">🎟 Invité</span>' : ''}
                                        <span class="text-slate-500">· ${E(h.role || 'Posté')}</span>
                                        ${isMissing ? `<span class="px-1.5 py-0.5 rounded-full bg-[#dc2626] text-white text-[10px] font-extrabold">${E(missingReasons.join(' · '))}</span>` : ''}
                                        <span class="text-[10px] font-extrabold text-[#235946]">${isEd ? '▲ Fermer' : 'Modifier'}</span>
                                    </div>
                                    <div class="text-[11px] ${isGuestCard ? 'text-[#9a3412] font-semibold' : (isMissing ? 'text-[#b91c1c] font-bold' : 'text-slate-600')} truncate mt-0.5">
                                        ID : <b>${E(getHunterLoginId(h) || '—')}</b> · Permis : <b>${E(pInfo.numero || (pInfo.photoJointe ? 'Photo jointe' : 'Manquant'))}</b> · Tél : <b>${E(h.telephone || 'Manquant')}</b>${ack ? ` · <b class="text-[#153b2e]">Émargé ${E(ack.at)}</b>` : ''}
                                    </div>
                                    ${(typeof V2 !== 'undefined' && V2 && V2.seenHtml) ? V2.seenHtml(h.id) : ''}
                                    ${(typeof V2 !== 'undefined' && V2 && V2.notifHtml) ? V2.notifHtml(h.id) : ''}
                                </div>
                                <div class="flex gap-1.5">
                                    
                                    <button type="button" data-pres-btn="${E(h.id)}" onclick="ChiefConsole.togglePresence('${E(h.id)}')" class="btn ${pres ? '' : 'btn-soft'} text-[11px] py-1.5 px-2 flex-1">${pres ? '✓ Présent' : 'Absent'}</button>
                                    <button type="button" onclick="sendHunterCodeBySms('${E(h.id)}')" class="btn btn-accent text-[11px] py-1.5 px-2 flex-1">SMS</button>
                                    <button type="button" onclick="ChiefConsole.delHunter('${E(h.id)}')" class="btn btn-danger text-[11px] py-1.5 px-3">✕</button>
                                </div>
                            </div>

                            ${isExp ? `
                                <div class="p-2.5 rounded-xl bg-white/95 border ${isGuestCard ? 'border-amber-300' : (isMissing ? 'border-[#dc2626]' : 'border-[#d9d1c1]')} space-y-1 text-[11px] text-[#13251e]">
                                    <div class="font-extrabold text-xs text-[#153b2e] pb-1 border-b border-[#e5dec9]">Fiche complète · ${E(hn(h))}</div>
                                    <div><b>Statut :</b> ${isGuestCard ? 'Invité (liste à part)' : 'Membre de l’équipe'} · <b>Rôle :</b> ${E(h.role || 'Posté')} · <b>Jour :</b> ${pres ? 'Présent' : 'Absent'}</div>
                                    <div><b>Poste du jour :</b> ${postObj ? `${E(postObj.numero)}${postObj.nom ? ' – ' + E(postObj.nom) : ''}` : 'Non posté'}</div>
                                    <div class="${!(pInfo.numero || pInfo.photoJointe) ? 'text-[#b91c1c] font-extrabold' : ''}"><b>Permis de chasser :</b> ${E(pInfo.numero || (pInfo.photoJointe ? 'Photo enregistrée' : 'Manquant'))}${pInfo.date ? ` (validé le ${E(fd(pInfo.date))})` : ''}</div>
                                    <div class="${!String(h.telephone || '').trim() ? 'text-[#b91c1c] font-extrabold' : ''}"><b>Téléphone :</b> ${h.telephone ? `<a href="tel:${E(h.telephone)}" class="underline font-bold text-[#153b2e]">${E(h.telephone)}</a>` : 'Manquant'}</div>
                                    <div><b>Identifiant :</b> ${E(getHunterLoginId(h) || '—')} · <b>Code PIN :</b> ${E(getHunterPin(h) || '—')}</div>
                                    <div><b>E-mail :</b> ${E(h.email || 'Non renseigné')}</div>
                                    <div><b>Adresse :</b> ${E(h.adresse || 'Non renseignée')}</div>
                                    <div><b>Assurance RC :</b> ${E(h.assurance || 'Non renseignée')}</div>
                                    <div><b>Validation saison :</b> ${E(h.validationSaison || 'Non renseignée')}</div>
                                    <div><b>Consignes :</b> ${ack ? `Émargées à ${E(ack.at)}` : 'Non émargées'}</div>
                                    ${pInfo.photo ? `<div class="pt-1"><img src="${E(pInfo.photo)}" onclick="openLb(this.src)" class="w-full h-32 object-cover rounded-xl border cursor-pointer" alt="Permis de ${E(hn(h))}"></div>` : (pInfo.photoJointe || (h.docsJoints && (h.docsJoints.assurance || h.docsJoints.validation)) ? `<div class="text-[11px] text-slate-500">📱 Photos des documents gardées sur le téléphone du chasseur (non envoyées dans la base).</div>` : '')}
                                </div>
                            ` : ''}

                            ${isEd ? `
                                <div class="p-2.5 rounded-xl bg-white border-2 border-[#153b2e] space-y-1.5">
                                    <div class="font-extrabold text-[#153b2e]">🪪 Modifier la fiche &amp; le permis de ${E(hn(h))}</div>
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <input id="th-pre" class="in !py-1.5 !px-2 !text-xs" value="${E(h.prenom || '')}" placeholder="Prénom">
                                        <input id="th-nom" class="in !py-1.5 !px-2 !text-xs" value="${E(h.nom || '')}" placeholder="Nom">
                                    </div>
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <input id="th-perm" class="in !py-1.5 !px-2 !text-xs" value="${E(pInfo.numero || '')}" placeholder="N° permis">
                                        <input id="th-perm-date" type="date" class="in !py-1.5 !px-2 !text-xs" value="${E(pInfo.date || '')}" title="Date validation permis">
                                    </div>
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <input id="th-tel" class="in !py-1.5 !px-2 !text-xs" value="${E(h.telephone || '')}" placeholder="Téléphone">
                                        <input id="th-email" class="in !py-1.5 !px-2 !text-xs" value="${E(h.email || '')}" placeholder="E-mail">
                                    </div>
                                    <input id="th-adr" class="in !py-1.5 !px-2 !text-xs" value="${E(h.adresse || '')}" placeholder="Adresse complète">
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <input id="th-assur" class="in !py-1.5 !px-2 !text-xs" value="${E(h.assurance || '')}" placeholder="Assurance RC chasse">
                                        <input id="th-valid" class="in !py-1.5 !px-2 !text-xs" value="${E(h.validationSaison || '')}" placeholder="Validation saison">
                                    </div>
                                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                        <select id="th-role" class="in !py-1.5 !px-2 !text-xs">${ROLES.map(r => `<option ${h.role === r ? 'selected' : ''}>${E(r)}</option>`).join('')}</select>
                                        <input id="th-ident" class="in !py-1.5 !px-2 !text-xs" value="${E(getHunterLoginId(h) || '')}" placeholder="Identifiant (ex. prenom.nom)">
                                        <input id="th-pin" class="in !py-1.5 !px-2 !text-xs" value="${E(getHunterPin(h) || '')}" placeholder="Code PIN">
                                    </div>
                                    <div class="flex justify-end gap-1.5 pt-1">
                                        <button type="button" onclick="ChiefConsole.toggleEditTeamHunter('${E(h.id)}')" class="btn btn-soft text-[10px] py-1 px-2.5">Annuler</button>
                                        <button type="button" onclick="ChiefConsole.saveTeamHunterEdit('${E(h.id)}')" class="btn btn-accent text-[10px] py-1 px-2.5">Enregistrer</button>
                                    </div>
                                </div>
                            ` : ''}
                        </div>`;
                    };

                    body = `
                        <div data-pend-list>${(typeof V2 !== 'undefined' && V2 && V2.pendHtml) ? V2.pendHtml() : ''}</div>
                        <div class="sheet space-y-2.5">
                            <button type="button" onclick="toggleAddHunterPanel()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer py-0.5">
                                <span class="font-display font-extrabold text-sm text-[#13251e]">➕ Ajouter un chasseur</span>
                                <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-[#153b2e] text-[11px] font-extrabold"><span id="c-add-hunter-badge">${window.addHunterOpen ? '▲ Fermer' : '▼ Ouvrir'}</span></span>
                            </button>
                            <div id="c-add-hunter-drawer" class="${window.addHunterOpen ? '' : 'hidden'} pt-2 border-t border-[#d9d1c1]" style="will-change:transform">
                            <form onsubmit="ChiefConsole.addHunter(event)" class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                <div>
                                    <label>Nom *</label>
                                    <input id="c-hnom" class="in" placeholder="Ex. JACOBI" required>
                                </div>
                                <div>
                                    <label>Prénom *</label>
                                    <input id="c-hpre" class="in" placeholder="Ex. Lucas" required>
                                </div>
                                <div>
                                    <label>Rôle dans la battue</label>
                                    <select id="c-hrole" class="in font-bold">${ROLES.map(r => `<option>${E(r)}</option>`).join('')}</select>
                                </div>
                                <div>
                                    <label>Commune / ACCA</label>
                                    <input id="c-hcommune" class="in" value="${E(s.commune || 'Mosset (66500)')}" placeholder="Commune">
                                </div>
                                <div>
                                    <label>Téléphone portable</label>
                                    <input id="c-htel" type="tel" class="in" placeholder="06 12 34 56 78">
                                </div>
                                <div>
                                    <label>Adresse mail</label>
                                    <input id="c-hmail" type="email" class="in" placeholder="chasseur@mail.fr">
                                </div>
                                <div>
                                    <label>Identifiant de connexion</label>
                                    <input id="c-hident" class="in" placeholder="Auto (prenom.nom)">
                                </div>
                                <div>
                                    <label>Code PIN (auto si vide)</label>
                                    <input id="c-hpin" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" class="in" placeholder="4 à 6 chiffres">
                                </div>
                                <div>
                                    <label>N° permis de chasser</label>
                                    <input id="c-hperm" class="in" placeholder="N° permis">
                                </div>
                                <div>
                                    <label>Date validation permis</label>
                                    <input id="c-hperm-date" type="date" class="in">
                                </div>
                                <div>
                                    <label>Assurance RC chasse</label>
                                    <input id="c-hassur" class="in" placeholder="Compagnie / N° contrat">
                                </div>
                                <div>
                                    <label>Validation saison</label>
                                    <input id="c-hvalid" class="in" value="${E(s.seasonLabel || '2026-2027')}" placeholder="Ex. 2026-2027">
                                </div>
                                <div class="sm:col-span-2">
                                    <label>Adresse postale</label>
                                    <input id="c-hadresse" class="in" placeholder="Rue, code postal, ville">
                                </div>
                                <label class="sm:col-span-2 flex items-center gap-2 cursor-pointer !normal-case !tracking-normal text-xs font-bold text-[#13251e]">
                                    <input id="c-hpresent" type="checkbox" checked class="rounded border-slate-300">
                                    <span>Marquer présent sur la séance du jour (${fd(D)})</span>
                                </label>
                                <button type="submit" class="btn sm:col-span-2 text-xs py-2.5">+ Ajouter le chasseur</button>
                            </form>
                            </div>
                        </div>
                        <div class="sheet space-y-2">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div class="flex items-center gap-2">
                                    <div class="font-display font-extrabold text-sm text-[#13251e]">Équipe (${list.length} / ${regularMembersAll.length})</div>
                                </div>
                                <div class="flex gap-1 flex-wrap">
                                    <button type="button" onclick="eqScope=(eqScope==='missing'?'all':'missing');render()" class="btn ${missingOnly ? 'btn-danger' : 'btn-soft'} text-[11px] py-1 px-2">⚠️ Incomplets (${missingTotal})</button>
                                    <button type="button" onclick="ChiefConsole.setAllPresence(true)" class="btn btn-soft text-[11px] py-1 px-2">Tous présents</button>
                                    <button type="button" onclick="ChiefConsole.setAllPresence(false)" class="btn btn-soft text-[11px] py-1 px-2">Tous absents</button>
                                </div>
                            </div>
                            ${(typeof V2 !== 'undefined' && V2 && V2.notifTotalHtml) ? V2.notifTotalHtml() : ''}
                            <input type="search" class="in text-xs" value="${E(eqQ)}" placeholder="Rechercher un chasseur, téléphone ou n° permis..." oninput="ChiefConsole.setEqQ(this.value)">
                            <div class="space-y-1.5">
                                ${list.length ? list.map(h => renderMemberCardHtml(h, false)).join('') : '<div class="text-xs text-slate-400">Aucun chasseur trouvé avec ce filtre.</div>'}
                            </div>
                        </div>

                        <div class="sheet space-y-2" style="border-top:4px solid #d97706;background:#fffbeb">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div>
                                    <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#b45309]">Listing à part · Hors équipe régulière</div>
                                    <div class="font-display font-extrabold text-sm text-[#78350f]">🎟 Invités (${guestFilteredList.length} / ${guestMembersAll.length})</div>
                                </div>
                                <button type="button" onclick="ChiefConsole.openGuestModal()" class="btn btn-accent text-[11px] py-1 px-2.5">+ Invité</button>
                            </div>
                            <div class="space-y-1.5">
                                ${guestFilteredList.length ? guestFilteredList.map(h => renderMemberCardHtml(h, true)).join('') : '<div class="text-xs text-amber-800/70">Aucun invité enregistré.</div>'}
                            </div>
                        </div>
                    `;
                } else if (cTab === 'gibier') {
                    const seasonKills = (s.kills || []).filter(k => k && k.date >= (s.season || '1900-01-01') && k.date <= (s.seasonEnd || '2999-12-31'));
                    const boarKillsCount = seasonKills.filter(k => k && stripAccents(k.sp || '').includes('sanglier')).length;
                    const boarCount = Number(s.boarSeasonTotal) || 0;
                    const allTags = (s.tags || []).filter(Boolean);
                    const srcList = gSources();
                    let gibierSource = window._gibierSourceView === 'TABLEAU' ? 'TABLEAU' : gSrcId(window._gibierSourceView);
                    if (gibierSource !== 'TABLEAU' && !srcList.some(x => x.id === gibierSource)) gibierSource = srcList[0].id;
                    const srcCards = id => allTags.map(t => {
                        const P = gSrcPal(id), attr = gAttr(t, id), used = gUsed(t, id, seasonKills), rem = Math.max(0, attr - used);
                        return `<div class="p-2.5 rounded-xl bg-white flex items-center justify-between gap-2 text-xs" style="border:1px solid ${P.bd}">
                            <div class="min-w-0">
                                <div class="font-extrabold text-[#13251e]">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco((t.l || '') + ' ' + (t.c || '')) : ''}${E(t.c)} ${t.l ? `<span class="font-semibold text-slate-600">· ${E(t.l)}</span>` : ''}</div>
                                <div class="text-[11px] text-slate-500 mt-0.5">Tirs ${E(gSrcName(id))} : <b>${used}</b> · Attribués : <b>${attr}</b></div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <input type="number" min="0" class="in !w-16 !py-1 !px-2 text-xs font-bold text-center" value="${attr}" onchange="ChiefConsole.setQuota('${E(t.c)}','${E(id)}',this.value)">
                                <span class="px-3 py-1.5 rounded-xl font-extrabold text-sm shrink-0" style="${rem > 0 ? `background:${P.ch};color:${P.ct}` : 'background:#fee2e2;color:#b91c1c'}">Reste : ${rem}</span>
                                <button type="button" onclick="ChiefConsole.delSpeciesQuota('${E(t.c)}')" class="btn btn-danger text-[11px] py-1 px-2" title="Supprimer l’espèce">✕</button>
                            </div>
                        </div>`;
                    }).join('');
                    const activeSourcePanel = gibierSource === 'TABLEAU' ? '' : (() => { const P = gSrcPal(gibierSource), nom = gSrcName(gibierSource); return `<div class="sheet space-y-2.5" style="border-top:4px solid ${P.fg};background:${P.bg}">
                            <div class="flex items-center justify-between gap-2">
                                <div>
                                    <div class="text-[10px] font-extrabold uppercase tracking-wider" style="color:${P.fg}">Fichier ${E(nom)} · ${E(gSrcSous(gibierSource))}</div>
                                    <div class="font-display font-extrabold text-sm text-[#13251e]">${P.ic} Bagues ${E(nom)}</div>
                                </div>
                                <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold" style="background:${P.ch};color:${P.ct}">${E(nom)}</span>
                            </div>
                            <div class="space-y-2">
                                ${srcCards(gibierSource) || `<div class="text-xs text-slate-400">Aucune bague ${E(nom)} configurée.</div>`}
                            </div>
                        </div>`; })();

                    body = `
                        <div class="space-y-3">
                            ${gResteHtml(true)}

                            <div class="rubrique-card rubrique-accent-boar min-w-0 overflow-hidden space-y-2.5">
                                <div class="rubrique-card-top min-w-0">
                                    <div class="min-w-0 flex-1">
                                        <div class="rubrique-kicker" style="color:#9a470e">Sangliers · Saison</div>
                                        <span class="rubrique-title block">🐗 Sangliers (saison)</span>
                                    </div>
                                    <span class="status-pill pill-amber shrink-0">Déclarés : <strong id="c-boar-declared-val">${boarKillsCount}</strong></span>
                                </div>
                                <div class="flex items-center gap-2 min-w-0">
                                    <button type="button" onclick="ChiefConsole.adjustBoar(-1)" class="btn btn-soft px-3 py-2 text-sm font-extrabold shrink-0">−1</button>
                                    <input id="c-boar-season-input" type="number" min="0" inputmode="numeric" aria-label="Nombre de sangliers de la saison" value="${boarCount}" oninput="ChiefConsole.setBoarSeasonManual(this.value, { skipRender: true })" onchange="ChiefConsole.setBoarSeasonManual(this.value)" class="min-w-0 flex-1 text-center font-display text-2xl font-extrabold text-[#13251e] bg-white border-2 border-[#d5c3a8] rounded-2xl py-1.5 px-2 tabular-nums">
                                    <button type="button" onclick="ChiefConsole.adjustBoar(1)" class="btn btn-accent px-3 py-2 text-sm font-extrabold shrink-0">+1</button>
                                </div>
                            </div>

                            <button type="button" onclick="window._gibierSourceView=${gibierSource === 'TABLEAU' ? `'${E(srcList[0].id)}'` : `'TABLEAU'`};ChiefConsole.render();" class="w-full p-2.5 rounded-2xl font-extrabold text-sm cursor-pointer border-2 border-[#153b2e] ${gibierSource === 'TABLEAU' ? 'bg-[#153b2e] text-white' : 'bg-white text-[#153b2e]'}">🏆 ${gibierSource === 'TABLEAU' ? 'Fermer le tableau de chasse' : 'Tableau de chasse'}</button>
                            ${gSrcManageHtml()}

                            <details class="sheet !p-2.5" style="border-top:3px solid #153b2e">
                                <summary class="font-display font-extrabold text-xs text-[#13251e] cursor-pointer list-none flex items-center justify-between gap-2">
                                    <span>➕ Attribution de bagues / espèce</span>
                                    <span class="text-[11px] font-extrabold text-[#235946]">+</span>
                                </summary>
                                <div class="pt-2 space-y-1.5">
                                    <div class="grid grid-cols-2 gap-1.5 text-xs">
                                        <input id="c-sp-code" class="in !py-1 !px-2 text-xs font-extrabold uppercase" placeholder="Code (CERF)">
                                        <input id="c-sp-label" class="in !py-1 !px-2 text-xs" placeholder="Espèce">
                                        ${srcList.map(x => `<input id="c-sp-src-${E(x.id)}" type="number" min="0" class="in !py-1 !px-2 text-xs font-bold text-center" placeholder="${E(x.nom)}" title="Attribution ${E(x.nom)}">`).join('')}
                                    </div>
                                    <button type="button" onclick="ChiefConsole.addSpeciesQuota()" class="btn w-full text-xs py-1.5">✓ Ajouter</button>
                                </div>
                            </details>

                            ${gibierSource === 'TABLEAU' ? renderTableauDeChasseHtml(false) : ''}
                        </div>

                            <div class="sheet min-w-0 overflow-hidden space-y-2.5" style="border-top:4px solid #153b2e">
                                <div class="min-w-0">
                                    <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Statistiques &amp; Prélèvements</div>
                                    <div class="font-display font-extrabold text-sm text-[#13251e]">📤 Exporter le fichier des statistiques</div>
                                    <div class="text-[11px] text-slate-500 mt-0.5">Téléchargez toutes les statistiques par catégorie ou le total confondu (sangliers et cervidés).</div>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <button type="button" onclick="exportStatsByCategoryFile()" class="btn text-xs py-2 px-2.5 text-center">
                                        📊 Exporter par catégorie
                                    </button>
                                    <button type="button" onclick="exportStatsCombinedFile()" class="btn btn-accent text-xs py-2 px-2.5 text-center">
                                        🐗 Exporter total confondu
                                    </button>
                                    <button type="button" onclick="V2.livret()" class="btn text-xs py-2 px-2.5 text-center sm:col-span-2">📖 Livret de la saison (à imprimer / PDF)</button>
                                </div>
                                <div id="stats-export-msg" class="text-xs font-extrabold text-[#153b2e]"></div>
                            </div>
                    `;
                } else if (cTab === 'histo') {
                    const hasSessionActivity = (d, sn) => {
                        const sd = getSessionData(d, sn);
                        const hasZone = Boolean(sd.zoneId || (sd.secteur && String(sd.secteur).trim()));
                        const hasAs = Object.values(sd.as || {}).some(Boolean);
                        const hasTr = Array.isArray(sd.trackers) && sd.trackers.length > 0;
                        const hasInc = Array.isArray(sd.incidents) && sd.incidents.length > 0;
                        const hasKills = (s.kills || []).some(k => k && k.date === d && ((k.session || '1') === sn || (!k.session && sn === '1')));
                        return Boolean(hasZone || hasAs || hasTr || hasInc || hasKills);
                    };

                    const allDatesSet = new Set([
                        ...Object.keys(s.battues || {}),
                        ...(s.kills || []).filter(k => k && k.date).map(k => String(k.date))
                    ]);

                    const dates = Array.from(allDatesSet)
                        .filter(d => hasSessionActivity(d, '1') || hasSessionActivity(d, '2') || Boolean(s.battues && s.battues[d]))
                        .sort()
                        .reverse();

                    const renderTrackBox = (d, sn, lbl) => {
                        const sd = getSessionData(d, sn);
                        const zObj = (s.zones || []).find(z => String(z.id) === String(sd.zoneId));
                        const zName = zObj ? zObj.nom : (sd.secteur || 'Non défini');
                        const postsCount = Object.values(sd.as || {}).filter(Boolean).length;
                        const trCount = Array.isArray(sd.trackers) ? sd.trackers.length : 0;
                        const kList = (s.kills || []).filter(k => k && k.date === d && ((k.session || '1') === sn || (!k.session && sn === '1')));
                        const kCount = kList.length;
                        const active = hasSessionActivity(d, sn);
                        const key = `${d}_${sn}`;
                        const isExpanded = histoExpandedKey === key;
                        const info = getSessionSummaryDetails(d, sn);

                        return `<div class="sheet-alt !p-2.5 text-[11px] space-y-2 ${active ? '' : 'opacity-65'}">
                            <div class="flex items-start justify-between gap-1.5">
                                <button type="button" onclick="ChiefConsole.toggleHistoSummary('${E(d)}','${E(sn)}')" class="flex-1 text-left cursor-pointer min-w-0">
                                    <div class="flex items-center justify-between gap-1">
                                        <span class="font-extrabold text-[#153b2e]">${E(lbl)}</span>
                                        <span class="font-bold text-slate-600 truncate">${E(zName)}</span>
                                    </div>
                                    <div class="text-slate-600 mt-0.5">
                                        Postes : <b>${postsCount}</b> · Traqueurs : <b>${trCount}</b> · Tirs : <b>${kCount}</b>
                                    </div>
                                    <div class="text-[10px] font-bold text-[#235946] mt-0.5">${isExpanded ? '▲ Masquer le résumé' : '▼ Appuyer pour le résumé'}</div>
                                </button>
                                <div class="flex items-center gap-1 shrink-0">
                                    <button type="button" onclick="event.stopPropagation();openEditHistoSessionModal('${E(d)}','${E(sn)}')" class="btn btn-soft text-[10px] py-1 px-2">✏ Modif.</button>
                                    <button type="button" onclick="ChiefConsole.deleteHistoSession('${E(d)}','${E(sn)}',event)" class="btn btn-danger text-[10px] py-1 px-2">🗑 Suppr.</button>
                                </div>
                            </div>

                            ${isExpanded ? `
                                <div class="p-2 rounded-xl bg-white border border-[#d9d1c1] space-y-1 text-[11px] text-[#13251e]">
                                    <div class="font-extrabold text-[#153b2e]">📋 Résumé ${E(lbl)} · ${fd(d)}</div>
                                    <div><b>Zone / Secteur :</b> ${E(info.zName)}</div>
                                    ${info.chef ? `<div><b>Chef de battue :</b> ${E(info.chef)}</div>` : ''}
                                    ${(info.hDeb || info.hFin) ? `<div><b>Horaires :</b> ${E(info.hDeb || '--:--')} → ${E(info.hFin || '--:--')}</div>` : ''}
                                    <div><b>Postes affectés (${info.postsAssigned.length}) :</b> ${info.postsAssigned.length ? E(info.postsAssigned.join(', ')) : 'Aucun'}</div>
                                    <div><b>Traqueurs (${info.trackerNames.length}) :</b> ${info.trackerNames.length ? E(info.trackerNames.join(', ')) : 'Aucun'}</div>
                                    ${renderChiefSessionKillsHtml(info.killsList)}
                                    ${info.incList.length ? `<div><b>Incidents (${info.incList.length}) :</b> ${E(info.incList.map(x => `${x.type}: ${x.detail}`).join(' | '))}</div>` : ''}
                                    ${info.consignes ? `<div><b>Consignes :</b> ${E(info.consignes)}</div>` : ''}
                                </div>
                            ` : ''}
                        </div>`;
                    };

                    const archivesList = Array.isArray(s.seasonArchives) ? s.seasonArchives : [];
                    const selArchId = window._selectedArchiveSeasonId || '';
                    const selArchive = selArchId ? archivesList.find(a => String(a.id) === String(selArchId)) : null;

                    body = `
                        <div class="sheet space-y-2.5" style="border-top:4px solid #153b2e">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div>
                                    <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#235946]">Archivage &amp; Mémoire</div>
                                    <div class="font-display font-extrabold text-sm text-[#13251e]">📚 Historique multi-saisons (${archivesList.length + 1} saison(s))</div>
                                </div>
                                <div class="flex items-center gap-1.5 flex-wrap">
                                    <button type="button" onclick="archiveCurrentSeasonSnapshot()" class="btn btn-soft text-[11px] py-1.5 px-2.5">💾 Archiver saison ${E(s.seasonLabel || '2026-2027')}</button>
                                    <button type="button" onclick="startNewSeasonFromArchive()" class="btn btn-accent text-[11px] py-1.5 px-2.5">✨ Nouvelle saison</button>
                                </div>
                            </div>
                            <div class="flex gap-1.5 overflow-x-auto pb-1">
                                <button type="button" onclick="window._selectedArchiveSeasonId='';ChiefConsole.render();" class="px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer border-2 ${!selArchive ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-[#f4f0e6] text-[#13251e] border-[#d9d1c1]'}">
                                    🟢 Saison en cours (${E(s.seasonLabel || '2026-2027')})
                                </button>
                                ${archivesList.map(ar => `
                                    <button type="button" onclick="window._selectedArchiveSeasonId='${E(ar.id)}';ChiefConsole.render();" class="px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer border-2 ${selArchive && String(selArchive.id) === String(ar.id) ? 'bg-[#9a470e] text-white border-[#9a470e]' : 'bg-[#fffaf3] text-[#9a470e] border-[#e6cfb3]'}">
                                        📁 Saison ${E(ar.seasonLabel)} (${ar.boarTotal || 0} 🐗)
                                    </button>
                                `).join('')}
                            </div>
                            ${selArchive ? `
                                <div class="p-3 rounded-2xl bg-[#fffaf3] border-2 border-[#e6cfb3] space-y-2 text-xs">
                                    <div class="flex items-center justify-between gap-2">
                                        <div class="font-display font-extrabold text-sm text-[#9a470e]">📁 Archive Saison ${E(selArchive.seasonLabel)}</div>
                                        <span class="text-[10.5px] font-bold text-slate-500">Archivée le ${E(selArchive.archivedAt || '')}</span>
                                    </div>
                                    <div class="grid grid-cols-3 gap-1.5 text-center">
                                        <div class="p-2 rounded-xl bg-white border border-[#e6cfb3]"><div class="text-[10px] text-slate-500 font-bold">Battues</div><div class="font-display font-extrabold text-base text-[#13251e]">${selArchive.battuesCount || 0}</div></div>
                                        <div class="p-2 rounded-xl bg-white border border-[#e6cfb3]"><div class="text-[10px] text-slate-500 font-bold">Sangliers</div><div class="font-display font-extrabold text-base text-[#9a470e]">${selArchive.boarTotal || 0}</div></div>
                                        <div class="p-2 rounded-xl bg-white border border-[#e6cfb3]"><div class="text-[10px] text-slate-500 font-bold">Cervidés</div><div class="font-display font-extrabold text-base text-[#153b2e]">${selArchive.cervidTotal || 0}</div></div>
                                    </div>
                                    ${(selArchive.kills || []).length ? `<div class="space-y-1 max-h-48 overflow-y-auto pt-1">
                                        <div class="text-[11px] font-extrabold text-[#153b2e]">Prélèvements enregistrés (${selArchive.kills.length}) :</div>
                                        ${selArchive.kills.map(k => `<div class="px-2.5 py-1 rounded-lg bg-white border border-[#d9d1c1] text-[11px]"><b>${fd(k.date)}</b> · <b>${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco(k.sp) : ''}${E(k.sp)}</b>${k.br ? ' · Bague ' + E(k.br) : ''}${k.tireur ? ' · ' + E(k.tireur) : ''}</div>`).join('')}
                                    </div>` : '<div class="text-[11px] text-slate-500">Aucun prélèvement détaillé dans cette archive.</div>'}
                                </div>
                            ` : ''}
                        </div>

                        <div class="sheet space-y-2.5">
                            <div class="flex items-center justify-between gap-2">
                                <div class="font-display font-extrabold text-sm text-[#13251e]">Historique des battues · ${E(s.seasonLabel || '2026-2027')} (${dates.length})</div>
                                <div class="text-[11px] font-bold text-slate-500">Appuyer sur un track pour résumé</div>
                            </div>
                            ${dates.length ? dates.map(d => `
                                <div class="sheet-alt space-y-2 text-xs bg-white">
                                    <div class="flex items-center justify-between gap-2">
                                        <div>
                                            <b class="text-sm text-[#13251e]">${fd(d)}</b>
                                            <span class="text-[11px] text-slate-500 ml-1">(${getHuntDayInfo(d).dayName})</span>
                                        </div>
                                        <div class="flex items-center gap-1.5">
                                            <button type="button" onclick="D='${E(d)}';syncSessionForDate(D);ChiefConsole.setTab('carnet')" class="btn btn-soft text-[11px] py-1 px-2.5">✏ Modifier</button>
                                            <button type="button" onclick="ChiefConsole.deleteBattueHistory('${E(d)}', event)" class="btn btn-danger text-[11px] py-1 px-2.5">🗑 Jour</button>
                                        </div>
                                    </div>
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                        ${renderTrackBox(d, '1', '🌅 Track Matin')}
                                        ${renderTrackBox(d, '2', '🌇 Track Après-midi')}
                                    </div>
                                </div>
                            `).join('') : '<div class="text-xs text-slate-400 py-3 text-center">Aucune battue enregistrée.</div>'}
                        </div>
                    `;
                } else if (cTab === 'compte') {
                    const activeComm = s.commune || MOSSET_COMMUNE_LABEL;
                    const commMembers = (s.hunters || []).filter(h => isOnActiveCommune(h));
                    const chefMembers = commMembers.filter(h => stripAccents(h.role || '').includes('chef'));
                    const nonChefMembers = commMembers.filter(h => !stripAccents(h.role || '').includes('chef'));

                    const chiefCompteBackBar = `<div class="sheet flex items-center justify-between gap-2 py-2.5 px-3">
                            <div class="text-xs font-extrabold text-[#153b2e]">Réglages &amp; Comptes · ${E(activeComm)}</div>
                    </div>`;
                    const renderCommMemberCard = (h) => {
                        const isChef = stripAccents(h.role || '').includes('chef');
                        const isEd = editingChiefId === String(h.id);
                        const lid = getHunterLoginId(h);
                        const pinVal = getHunterPin(h);
                        return `<div class="sheet-alt space-y-2 text-xs">
                            <div class="flex items-center justify-between gap-2">
                                <div class="min-w-0">
                                    <div class="font-extrabold text-[#13251e] truncate">${E(hn(h))} ${isChef ? '<span class="px-1.5 py-0.5 rounded-md bg-amber-100 text-[#9a470e] text-[10px] ml-1">Chef de battue</span>' : '<span class="text-slate-500 text-[10px] ml-1">(' + E(h.role || 'Chasseur') + ')</span>'}</div>
                                    <div class="text-[11px] text-slate-600 truncate">ID : <b>${E(lid || '—')}</b> · PIN : <b>${E(pinVal || '—')}</b>${h.telephone ? ` · ${E(h.telephone)}` : ''}</div>
                                </div>
                                <div class="flex items-center gap-1 shrink-0">
                                    <button type="button" onclick="ChiefConsole.startEditChiefAccount('${E(h.id)}')" class="btn btn-soft text-[10px] py-1 px-2">${isEd ? 'Fermer' : '✏ Modifier'}</button>
                                    <button type="button" onclick="ChiefConsole.toggleChiefRoleOnCommune('${E(h.id)}')" class="btn ${isChef ? 'btn-danger' : 'btn-accent'} text-[10px] py-1 px-2">${isChef ? 'Retirer Chef' : '+ Chef'}</button>
                                </div>
                            </div>
                            ${isEd ? `
                                <div class="p-2.5 rounded-xl bg-white border-2 border-[#9a470e] space-y-1.5">
                                    <div class="font-extrabold text-[#9a470e]">✏ Modifier l’accès · ${E(activeComm)}</div>
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <input id="ca-edit-pre" class="in !py-1.5 !px-2 !text-xs" value="${E(h.prenom || '')}" placeholder="Prénom">
                                        <input id="ca-edit-nom" class="in !py-1.5 !px-2 !text-xs" value="${E(h.nom || '')}" placeholder="Nom">
                                    </div>
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <input id="ca-edit-id" class="in !py-1.5 !px-2 !text-xs" value="${E(lid || '')}" placeholder="Identifiant (ex. remi.jacoby)">
                                        <input id="ca-edit-pin" class="in !py-1.5 !px-2 !text-xs" value="${E(pinVal || '')}" placeholder="Code PIN / mot de passe">
                                    </div>
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <input id="ca-edit-tel" class="in !py-1.5 !px-2 !text-xs" value="${E(h.telephone || '')}" placeholder="Téléphone">
                                        <input id="ca-edit-mail" class="in !py-1.5 !px-2 !text-xs" value="${E(h.email || '')}" placeholder="Adresse mail">
                                    </div>
                                    <label class="flex items-center gap-1.5 !m-0 !normal-case cursor-pointer text-xs font-extrabold text-[#13251e]">
                                        <input id="ca-edit-chef" type="checkbox" ${isChef ? 'checked' : ''}>
                                        <span>Accès Chef de battue activé sur ${E(activeComm)}</span>
                                    </label>
                                    <div class="flex justify-end gap-1.5 pt-1">
                                        <button type="button" onclick="ChiefConsole.startEditChiefAccount('${E(h.id)}')" class="btn btn-soft text-[10px] py-1 px-2.5">Annuler</button>
                                        <button type="button" onclick="ChiefConsole.saveChiefAccountEdit('${E(h.id)}')" class="btn btn-accent text-[10px] py-1 px-2.5">Enregistrer</button>
                                    </div>
                                </div>
                            ` : ''}
                        </div>`;
                    };

                    body = `
                        <div class="sheet space-y-2.5" style="border-top:4px solid #9a470e">
                            <div class="flex items-center justify-between gap-2">
                                <div>
                                    <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#b85d19]">${E(activeComm)}</div>
                                    <div class="font-display font-extrabold text-sm text-[#13251e]">Comptes Chef de battue (${chefMembers.length})</div>
                                </div>
                            </div>
                            ${acctNotice ? `<div class="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#153b2e]">${E(acctNotice)}</div>` : ''}
                            <div class="space-y-1.5">
                                ${chefMembers.length ? chefMembers.map(renderCommMemberCard).join('') : '<div class="text-xs text-slate-400">Aucun compte Chef de battue sur cette commune.</div>'}
                            </div>
                            <form onsubmit="ChiefConsole.createChiefAccountOnCommune(event)" class="grid grid-cols-2 gap-2 pt-2 border-t border-[#d9d1c1]">
                                <div class="col-span-2 text-xs font-extrabold text-[#153b2e]">+ Ajouter ou attribuer un accès Chef de battue (${E(activeComm)})</div>
                                <input id="ca-new-pre" class="in text-xs" placeholder="Prénom">
                                <input id="ca-new-nom" class="in text-xs" placeholder="Nom">
                                <input id="ca-new-id" class="in text-xs" placeholder="Identifiant (ex. prenom.nom)">
                                <input id="ca-new-pin" class="in text-xs" placeholder="Code PIN (auto si vide)">
                                <input id="ca-new-tel" class="in text-xs" placeholder="Téléphone">
                                <input id="ca-new-mail" class="in text-xs" placeholder="Adresse mail">
                                <button type="submit" class="btn btn-accent col-span-2 text-xs py-2">+ Enregistrer le compte Chef de battue</button>
                            </form>
                        </div>

                        <div class="sheet space-y-2">
                            <div class="font-display font-extrabold text-sm text-[#13251e]">Chasseurs de la commune (${nonChefMembers.length}) · Donner l’accès Chef</div>
                            <div class="space-y-1.5 max-h-72 overflow-y-auto">
                                ${nonChefMembers.length ? nonChefMembers.map(renderCommMemberCard).join('') : '<div class="text-xs text-slate-400">Aucun autre chasseur sur cette commune.</div>'}
                            </div>
                        </div>
                    `;
                } else if (cTab === 'regl') {
                    const meObj = getCurrentHunter();
                    body = `
                        <div class="space-y-2.5">
                            ${buildReglShared()}
                            <div class="pt-2 text-[10px] font-extrabold uppercase tracking-widest text-[#b85d19]">⭐ Réservé au chef de battue</div>
                            <details class="sheet" ${regSec === 'saison' ? 'open' : ''}>
                                <summary class="font-display font-extrabold text-sm text-[#13251e] cursor-pointer list-none flex items-center justify-between gap-2">
                                    <span>🐗 Association &amp; Saison</span>
                                    <span class="text-[10.5px] font-bold text-slate-500 truncate">${E(s.name || 'ACCA MOSSET')} · ${E(s.seasonLabel || '2026-2027')}</span>
                                </summary>
                                <div class="pt-3 space-y-2">
                                    <div class="grid grid-cols-2 gap-2">
                                        <div><label>Nom association</label><input class="in text-xs" value="${E(s.name||'ACCA MOSSET')}" onchange="s.name=this.value.trim()||'ACCA MOSSET';saveState();renderAll()"></div>
                                        <div><label>Commune</label><input class="in text-xs" value="${E(s.commune||'Mosset (66500)')}" onchange="s.commune=this.value.trim()||'Mosset (66500)';s.weatherCityLabel=s.commune;saveState();renderAll()"></div>
                                    </div>
                                    <div class="grid grid-cols-3 gap-2">
                                        <div><label>Saison</label><input class="in text-xs" value="${E(s.seasonLabel||'2026-2027')}" onchange="s.seasonLabel=this.value.trim()||'2026-2027';saveState();renderAll()"></div>
                                        <div><label>Début</label><input type="date" class="in text-xs" value="${E(s.season||'2026-09-13')}" onchange="s.season=this.value;saveState();renderAll()"></div>
                                        <div><label>Fin</label><input type="date" class="in text-xs" value="${E(s.seasonEnd||'2027-02-28')}" onchange="s.seasonEnd=this.value;saveState();renderAll()"></div>
                                    </div>
                                </div>
                            </details>

                            <details class="sheet" ${regSec === 'securite' ? 'open' : ''}>
                                <summary class="font-display font-extrabold text-sm text-[#13251e] cursor-pointer list-none flex items-center justify-between">
                                    <span>📋 Consigne de sécurité par défaut</span>
                                    
                                </summary>
                                <div class="pt-3">
                                    <label>Consigne par défaut</label>
                                    <textarea rows="2" class="in text-xs" onchange="s.defaultConsigneText=this.value;saveState();renderAll()">${E(s.defaultConsigneText||'Tir fichant 30° - gilet fluo - arme déchargée hors poste')}</textarea>
                                    <details class="sheet-alt text-xs mt-2"><summary class="font-extrabold text-[#13251e] cursor-pointer" style="min-height:36px;display:flex;align-items:center">🛡 Voir les règles de sécurité affichées à l’émargement</summary><div class="pt-2">${(typeof V2 !== 'undefined' && V2.reglesHtml) ? V2.reglesHtml() : ''}</div></details>
                                </div>
                            </details>

<details class="sheet" ${regSec === 'donnees' ? 'open' : ''} style="border-top:4px solid #153b2e">
                                <summary class="font-display font-extrabold text-sm text-[#13251e] cursor-pointer list-none flex items-center justify-between">
                                    <span>☁️ Données, Exports Essentiels &amp; Sauvegarde</span>
                                    
                                </summary>
                                <div class="pt-3 space-y-3">
                                    <div class="grid grid-cols-2 gap-2">
                                        <button type="button" onclick="forceSyncFromServer()" class="btn text-xs py-2">🔄 Renvoyer mes données maintenant</button>
                                        <button type="button" onclick="resetHunterPrefs()" class="btn btn-soft text-xs py-2">Réinitialiser réglages</button>
                                        <button type="button" onclick="exportHunterJsonBackup()" class="btn btn-soft text-xs py-2 text-center">📤 Exporter sauvegarde</button>
                                        <label class="btn btn-soft text-xs py-2 text-center cursor-pointer !m-0 !normal-case">📥 Importer sauvegarde JSON<input type="file" accept=".json,application/json" class="hidden" onchange="importAdminJsonBackup(this)"></label>
                                    </div>

                                    <details class="sheet-alt space-y-2">
                                        <summary class="text-[11px] font-extrabold uppercase tracking-wider text-[#b85d19] cursor-pointer list-none">Exports avancés (CSV, GeoJSON, Cartes &amp; Fiches)</summary>
                                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                                            <button type="button" onclick="exportStatsByCategoryFile()" class="btn btn-soft text-xs py-2 px-2.5 text-center">
                                                📊 Stats par catégorie (.csv)
                                            </button>
                                            <button type="button" onclick="exportStatsCombinedFile()" class="btn btn-soft text-xs py-2 px-2.5 text-center">
                                                🐗 Stats total confondu (.csv)
                                            </button>
                                            <button type="button" onclick="exportEssentialChiefDataFile('stats')" class="btn btn-soft text-xs py-2 px-2.5 text-center">
                                                🎯 Détail des prélèvements (.csv)
                                            </button>
                                            <button type="button" onclick="exportEssentialChiefDataFile('equipe')" class="btn btn-soft text-xs py-2 px-2.5 text-center">
                                                👥 Équipe &amp; chasseurs (.csv)
                                            </button>
                                            <button type="button" onclick="exportEssentialChiefDataFile('territoire')" class="btn btn-soft text-xs py-2 px-2.5 text-center">
                                                🗺 Zones &amp; postes (.geojson)
                                            </button>
                                            <button type="button" onclick="exportSatelliteZonesMapHtml()" class="btn btn-soft text-xs py-2 px-2.5 text-center">
                                                🛰 Carte satellite zones &amp; postes (.html)
                                            </button>
                                            <button type="button" onclick="openCarnetPrintExportModal()" class="btn btn-soft text-xs py-2 px-2.5 text-center sm:col-span-2">
                                                📋 Carnet de battue · Fiche / Impression (Jour ou Tout)
                                            </button>
                                        </div>
                                    </details>
                                    <div id="data-export-msg" class="text-xs font-extrabold text-[#153b2e]"></div>
                                </div>
                            </details>


                            <details class="sheet" ${(regSec === 'memoire' || regSec === 'meteo') ? 'open' : ''} style="border-top:4px solid #475569">
                                <summary class="font-display font-extrabold text-sm text-[#13251e] cursor-pointer list-none flex items-center justify-between">
                                    <span>🧰 Avancé · comptes chef, météo, SMS, mémoire</span>
                                </summary>
                                <div class="pt-3 space-y-2.5">
                            <details class="sheet" style="border-top:4px solid #9a470e">
                                <summary class="font-display font-extrabold text-sm text-[#13251e] cursor-pointer list-none flex items-center justify-between">
                                    <span>🛡 Comptes Chef de battue (Connexion &amp; Mots de passe)</span>
                                    
                                </summary>
                                <div class="pt-3 space-y-2.5">
                                    <div class="text-[11px] text-slate-500">Toutes les personnes pouvant s’identifier en tant que Chef de battue pour ouvrir l’application :</div>
                                    <div class="sheet-alt space-y-2 text-xs" style="border-left:4px solid #153b2e">
                                        <div class="font-extrabold text-[#153b2e]">➕ Ajouter un compte Chef de battue</div>
                                        <div class="grid grid-cols-2 gap-1.5">
                                            <div>
                                                <label class="!mt-0">Prénom</label>
                                                <input id="chief-add-pre" class="in !py-1.5 !px-2 text-xs" placeholder="Prénom">
                                            </div>
                                            <div>
                                                <label class="!mt-0">Nom</label>
                                                <input id="chief-add-nom" class="in !py-1.5 !px-2 text-xs" placeholder="Nom">
                                            </div>
                                        </div>
                                        <div class="grid grid-cols-2 gap-1.5">
                                            <div>
                                                <label class="!mt-0">Identifiant connexion</label>
                                                <input id="chief-add-id" class="in !py-1.5 !px-2 text-xs" placeholder="ex. paul.martin">
                                            </div>
                                            <div>
                                                <label class="!mt-0">Mot de passe / PIN</label>
                                                <input data-pad="1" readonly id="chief-add-secret" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="8" class="in !py-1.5 !px-2 text-xs font-extrabold" placeholder="Code PIN (chiffres)">
                                            </div>
                                        </div>
                                        <div class="grid grid-cols-2 gap-1.5">
                                            <div>
                                                <label class="!mt-0">Téléphone</label>
                                                <input id="chief-add-tel" class="in !py-1.5 !px-2 text-xs" placeholder="06...">
                                            </div>
                                            <div>
                                                <label class="!mt-0">E-mail</label>
                                                <input id="chief-add-email" class="in !py-1.5 !px-2 text-xs" placeholder="mail@exemple.fr">
                                            </div>
                                        </div>
                                        <div>
                                            <label class="!mt-0">Rôle d’accès</label>
                                            <input id="chief-add-role" class="in !py-1.5 !px-2 text-xs" value="Chef de battue" placeholder="Chef de battue">
                                        </div>
                                        <button type="button" onclick="addChiefAccountFromSettings()" class="btn w-full text-xs py-1.5">➕ Ajouter ce Chef de battue à la liste</button>
                                    </div>

                                    ${(() => {
                                        const deletedPresets = (s.deletedPresetChiefs && typeof s.deletedPresetChiefs === 'object') ? s.deletedPresetChiefs : {};
                                        const deletedChiefs = (s.deletedChiefAccounts && typeof s.deletedChiefAccounts === 'object') ? s.deletedChiefAccounts : {};
                                        const isDeletedChief = (idVal, lidVal) => {
                                            const k1 = stripAccents(idVal || '');
                                            const k2 = stripAccents(lidVal || '');
                                            return Boolean((k1 && (deletedChiefs[k1] || deletedPresets[k1])) || (k2 && (deletedChiefs[k2] || deletedPresets[k2])));
                                        };
                                        const presetChiefs = isActiveCommuneNonMosset() ? [] : [
                                            { id: 'preset_chef_mosset', origLogin: 'chef.mosset', prenom: 'Chef de battue', nom: 'Mosset', identifiant: 'chef.mosset', role: 'Chef de battue', isPreset: true },
                                            { id: 'preset_remi_jacoby', origLogin: 'remi.jacoby', prenom: 'Rémy', nom: 'JACOBI', identifiant: 'remi.jacoby', role: 'Chef de battue', isPreset: true },
                                            { id: 'preset_damien_jacoby', origLogin: 'damien.jacoby', prenom: 'Damien', nom: 'JACOBI', identifiant: 'damien.jacoby', role: 'Chef de battue', isPreset: true }
                                        ].filter(pc => !isDeletedChief(pc.id, pc.origLogin));

                                        const registeredChiefs = (s.hunters || []).filter(h => h && stripAccents(h.role || '').includes('chef') && !isDeletedChief(h.id, getHunterLoginId(h)));
                                        const byLogin = new Map();
                                        presetChiefs.forEach(pc => {
                                            const ov = (s.chiefPresetOverrides && s.chiefPresetOverrides[pc.origLogin]) || {};
                                            byLogin.set(stripAccents(pc.origLogin), {
                                                ...pc,
                                                ...ov,
                                                id: pc.id,
                                                origLogin: pc.origLogin,
                                                identifiant: ov.identifiant || pc.identifiant,
                                                isPreset: true
                                            });
                                        });
                                        registeredChiefs.forEach(rc => {
                                            const lid = getHunterLoginId(rc) || String(rc.id);
                                            const key = stripAccents(lid);
                                            const prev = byLogin.get(key) || {};
                                            byLogin.set(key, {
                                                ...prev,
                                                ...rc,
                                                origLogin: prev.origLogin || lid,
                                                identifiant: lid,
                                                isPreset: Boolean(prev.isPreset)
                                            });
                                        });
                                        const allChiefAccounts = Array.from(byLogin.values()).filter(ca => !isDeletedChief(ca.id, ca.identifiant || ca.origLogin));
                                        if (!allChiefAccounts.length) {
                                            return '<div class="text-xs text-slate-400">Aucun compte Chef de battue trouvé.</div>';
                                        }
                                        return allChiefAccounts.map(ca => {
                                            const cid = String(ca.id);
                                            const origL = String(ca.origLogin || ca.identifiant || '');
                                            const curSecret = String(ca.password || getHunterPin(ca) || '');
                                            const hdrName = hn(ca) || ca.identifiant || 'Chef de battue';
                                            return `
                                                <div class="sheet-alt space-y-2 text-xs">
                                                    <div class="flex items-center justify-between gap-2 flex-wrap">
                                                        <div id="chief-card-hdr-${E(cid)}" class="font-extrabold text-[#153b2e]">👤 ${E(hdrName)}</div>
                                                        <div class="flex items-center gap-1 flex-wrap">
                                                            ${ca.isPreset ? '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-[#153b2e] text-[10px] font-extrabold">Pré-enregistré connexion</span>' : ''}
                                                            <span class="px-2 py-0.5 rounded-full bg-amber-100 text-[#9a470e] text-[10px] font-extrabold">${E(ca.role || 'Chef de battue')}</span>
                                                            <button type="button" onclick="deleteChiefAccountById('${E(cid)}','${E(origL)}')" class="px-2 py-0.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-[#b91c1c] text-[10px] font-extrabold cursor-pointer">🗑 Supprimer</button>
                                                        </div>
                                                    </div>
                                                    <div class="grid grid-cols-2 gap-1.5">
                                                        <div>
                                                            <label class="!mt-0">Prénom</label>
                                                            <input id="chief-edit-pre-${E(cid)}" oninput="livePreviewChiefHeader('${E(cid)}','${E(origL)}')" class="in !py-1.5 !px-2 text-xs" value="${E(ca.prenom || '')}" placeholder="Prénom">
                                                        </div>
                                                        <div>
                                                            <label class="!mt-0">Nom</label>
                                                            <input id="chief-edit-nom-${E(cid)}" oninput="livePreviewChiefHeader('${E(cid)}','${E(origL)}')" class="in !py-1.5 !px-2 text-xs" value="${E(ca.nom || '')}" placeholder="Nom">
                                                        </div>
                                                    </div>
                                                    <div class="grid grid-cols-2 gap-1.5">
                                                        <div>
                                                            <label class="!mt-0">Identifiant connexion</label>
                                                            <input id="chief-edit-id-${E(cid)}" oninput="livePreviewChiefHeader('${E(cid)}','${E(origL)}')" class="in !py-1.5 !px-2 text-xs" value="${E(getHunterLoginId(ca) || '')}" placeholder="identifiant">
                                                        </div>
                                                        <div>
                                                            <label class="!mt-0">Mot de passe / PIN</label>
                                                            <input id="chief-edit-secret-${E(cid)}" type="text" class="in !py-1.5 !px-2 text-xs font-extrabold" value="${E(curSecret)}" placeholder="Mot de passe ou PIN">
                                                        </div>
                                                    </div>
                                                    <div class="grid grid-cols-2 gap-1.5">
                                                        <div>
                                                            <label class="!mt-0">Téléphone</label>
                                                            <input id="chief-edit-tel-${E(cid)}" class="in !py-1.5 !px-2 text-xs" value="${E(ca.telephone || '')}" placeholder="06...">
                                                        </div>
                                                        <div>
                                                            <label class="!mt-0">E-mail</label>
                                                            <input id="chief-edit-email-${E(cid)}" class="in !py-1.5 !px-2 text-xs" value="${E(ca.email || '')}" placeholder="mail@exemple.fr">
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label class="!mt-0">Rôle d’accès</label>
                                                        <input id="chief-edit-role-${E(cid)}" class="in !py-1.5 !px-2 text-xs" value="${E(ca.role || 'Chef de battue')}" placeholder="Chef de battue">
                                                    </div>
                                                    <button type="button" onclick="saveChiefAccountById('${E(cid)}')" class="btn btn-accent w-full text-xs py-1.5">💾 Enregistrer ce compte Chef de battue</button>
                                                </div>
                                            `;
                                        }).join('');
                                    })()}
                                </div>
                            </details>

                            <details class="sheet" ${regSec === 'meteo' ? 'open' : ''}>
                                <summary class="font-display font-extrabold text-sm text-[#13251e] cursor-pointer list-none flex items-center justify-between gap-2">
                                    <span>🌤️ Météo &amp; Station</span>
                                    <span class="text-[10.5px] font-bold text-slate-500 truncate">${E(s.weatherCityLabel || 'Mosset (66500)')}</span>
                                </summary>
                                <div class="pt-3 grid grid-cols-3 gap-2">
                                    <div><label>Lieu</label><input class="in text-xs" value="${E(s.weatherCityLabel||'Mosset (66500)')}" onchange="s.weatherCityLabel=this.value;saveState();renderAll()"></div>
                                    <div><label>Latitude</label><input type="number" step="any" class="in text-xs" value="${E(s.weatherLat??42.6692)}" onchange="s.weatherLat=+this.value||42.6692;_weatherCache={};saveState();renderAll()"></div>
                                    <div><label>Longitude</label><input type="number" step="any" class="in text-xs" value="${E(s.weatherLng??2.3489)}" onchange="s.weatherLng=+this.value||2.3489;_weatherCache={};saveState();renderAll()"></div>
                                </div>
                            </details>

                            <details class="sheet" style="border-top:4px solid #b85d19">
                                <summary class="font-display font-extrabold text-sm text-[#13251e] cursor-pointer list-none flex items-center justify-between">
                                    <span>✉ SMS Codes &amp; Adresse de l’application</span>
                                    
                                </summary>
                                <div class="pt-3 space-y-2.5">
                                    <div>
                                        <label>Adresse internet de l’application (URL)</label>
                                        <div class="flex gap-1.5">
                                            <input id="chief-app-url" type="url" class="in text-xs flex-1" value="${E(s.appUrl || '')}" placeholder="https://votre-lien-application.fr" onchange="s.appUrl=this.value.trim();saveState();render()">
                                            ${(typeof window !== 'undefined' && window.location && /^https?:/i.test(window.location.href)) ? `<button type="button" class="btn btn-soft text-[11px] py-1 px-2.5 shrink-0" onclick="s.appUrl=window.location.href.split('#')[0];saveState();render()">URL actuelle</button>` : ''}
                                        </div>
                                    </div>
                                    <div>
                                        <div class="flex items-center justify-between gap-2">
                                            <label class="!m-0">Message SMS prédéfini (envoi de code)</label>
                                            <button type="button" class="text-[11px] font-extrabold underline text-[#b85d19] cursor-pointer" onclick="s.smsInviteTemplate='';saveState();render()">Réinitialiser</button>
                                        </div>
                                        <textarea rows="3" class="in text-xs mt-1" onchange="s.smsInviteTemplate=this.value;saveState();render()">${E(s.smsInviteTemplate || getDefaultSmsInviteTemplate())}</textarea>
                                        <div class="text-[10px] text-slate-500 mt-1">Variables : <b>{prenom}</b>, <b>{nom}</b>, <b>{identifiant}</b>, <b>{code}</b>, <b>{association}</b>, <b>{url}</b>, <b>{lien_bloc}</b>.</div>
                                    </div>
                                    <div class="sheet-alt text-xs space-y-1">
                                        <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Aperçu envoyé par SMS</div>
                                        <div class="font-bold text-[#13251e] whitespace-pre-wrap">${E(buildHunterSmsMessage({ prenom: 'Jean', nom: 'DUPONT', identifiant: 'jean.dupont', pin: '4821' }, '4821'))}</div>
                                    </div>
                                </div>
                            </details>

                            <details class="sheet" ${regSec === 'memoire' ? 'open' : ''} style="border-top:4px solid #b85d19">
                                <summary class="font-display font-extrabold text-sm text-[#13251e] cursor-pointer list-none flex items-center justify-between">
                                    <span>🗄 Mémoire &amp; récupération</span>
                                </summary>
                                <div class="pt-3 space-y-2.5">
                                    ${typeof V2 !== 'undefined' && V2.memHtml ? V2.memHtml() : ''}
                                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#b85d19] pt-1">Récupération</div>
                                    <button type="button" onclick="recupererPrelevements()" class="btn btn-soft w-full py-2.5 text-xs">🔎 Chercher des prélèvements disparus sur ce téléphone</button>
                                    <label class="btn btn-soft w-full py-2.5 text-xs text-center cursor-pointer !normal-case">🔀 Fusionner un fichier JSON (n’efface rien)<input type="file" accept=".json,application/json" class="hidden" onchange="importFusion(this)"></label>
                                </div>
                            </details>

                                </div>
                            </details>


                        </div>
                    `;
                }

                // v327 : garder la position de l'écran (et des listes qui défilent) quand on choisit un poste dans un menu
                const _scr = el.scrollTop, _inner = [...el.querySelectorAll('.overflow-y-auto')].map(x => x.scrollTop), _tabKey = cTab + '|' + (typeof terrSub !== 'undefined' ? terrSub : '');
                el.innerHTML = hdrHtml + body;
                if (render._lastKey === _tabKey) { el.scrollTop = _scr; el.querySelectorAll('.overflow-y-auto').forEach((x, i) => { if (_inner[i]) x.scrollTop = _inner[i]; }); }
                render._lastKey = _tabKey;
                const zSelEl = $('c-zone-sel');
                if (zSelEl) {
                    const targetZVal = String(obj.zoneId || '').trim();
                    if (targetZVal) zSelEl.value = targetZVal;
                    zSelEl.onchange = function () { setZone(this.value); };
                }
                if (cTab === 'histo') {
                    document.querySelectorAll('[data-histo-date]').forEach(card => {
                        const dVal = card.getAttribute('data-histo-date');
                        let sx = 0, dx = 0, drag = false;
                        card.addEventListener('touchstart', e => { if (e.touches && e.touches[0]) { sx = e.touches[0].clientX; dx = 0; drag = true; card.style.transition = 'none'; } }, { passive: true });
                        card.addEventListener('touchmove', e => { if (drag && e.touches && e.touches[0]) { dx = e.touches[0].clientX - sx; card.style.transform = 'translateX(' + dx + 'px)'; } }, { passive: true });
                        card.addEventListener('touchend', () => {
                            if (!drag) return;
                            drag = false;
                            card.style.transition = 'transform .18s ease';
                            if (Math.abs(dx) > 95) {
                                card.style.transform = 'translateX(' + (dx > 0 ? 280 : -280) + 'px)';
                                setTimeout(() => {
                                    card.style.transform = 'translateX(0px)';
                                    deleteBattueHistory(dVal); // v314 : suppression complète (présences, prélèvements, partage)
                                }, 150);
                            } else {
                                card.style.transform = 'translateX(0px)';
                            }
                        });
                    });
                }
                            }

            
            let histoExpandedKey = '';

            function renderChiefSessionKillsHtml(killsList) {
                if (!Array.isArray(killsList) || !killsList.length) {
                    return `<div><b>Prélèvements (0) :</b> Aucun</div>`;
                }
                const photosKills = killsList.filter(k => k && k.photo);
                return `
                    <div class="space-y-1">
                        <div><b>Prélèvements (${killsList.length}) :</b> ${E(killsList.map(k => `${k.sp}${k.tireur ? ' (' + k.tireur + ')' : ''}`).join(', '))}</div>
                        ${photosKills.length ? `
                            <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                                ${photosKills.map(k => `
                                    <div class="rounded-xl overflow-hidden border border-[#d9d1c1] bg-[#fcfaf5] cursor-pointer" onclick="openLb(this.querySelector('img').src)">
                                        <img src="${E(k.photo)}" alt="${E(k.sp || 'Prélèvement')}" class="w-full h-24 object-cover block">
                                        <div class="px-2 py-1 text-[10px] leading-tight">
                                            <div class="font-extrabold text-[#13251e] truncate">📷 ${E(k.tireur || 'Chasseur')}</div>
                                            <div class="font-bold text-[#9a470e] truncate">${E(k.sp || 'Gibier')}${k.poste ? ' · ' + E(k.poste) : ''}</div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                `;
            }

            function getSessionSummaryDetails(d, sn) {
                const sd = getSessionData(d, sn);
                const zObj = (s.zones || []).find(z => String(z.id) === String(sd.zoneId));
                const zName = zObj ? zObj.nom : (sd.secteur || 'Non défini');
                const postsAssigned = [];
                Object.keys(sd.as || {}).forEach(pid => {
                    const hid = sd.as[pid];
                    if (!hid) return;
                    const pObj = (s.postes || []).find(x => String(x.id) === String(pid));
                    const hObj = (s.hunters || []).find(x => String(x.id) === String(hid));
                    postsAssigned.push(`${pObj ? pObj.numero : 'Poste'} : ${hObj ? hn(hObj) : 'Chasseur'}`);
                });
                const trackerNames = (sd.trackers || []).map(tr => {
                    const hObj = (s.hunters || []).find(x => String(x.id) === String(tr.hunterId));
                    return hObj ? hn(hObj) : 'Traqueur';
                });
                const killsList = (s.kills || []).filter(k => k && k.date === d && ((k.session || '1') === sn || (!k.session && sn === '1')));
                const incList = Array.isArray(sd.incidents) ? sd.incidents : [];
                return {
                    zName,
                    postsAssigned,
                    trackerNames,
                    killsList,
                    incList,
                    chef: sd.chefBattue || '',
                    hDeb: sd.heureDebutTraque || '',
                    hFin: sd.heureFinTraque || '',
                    consignes: sd.consignes || ''
                };
            }

            let editingTeamHunterId = '';
            let expandedTeamHunterId = '';

            function toggleExpandTeamHunter(hid) {
                expandedTeamHunterId = (expandedTeamHunterId === String(hid)) ? '' : String(hid);
                render();
            }

            

            function toggleEditTeamHunter(hid) {
                editingTeamHunterId = (editingTeamHunterId === String(hid)) ? '' : String(hid);
                render();
            }

            function saveTeamHunterEdit(hid) {
                const idx = (s.hunters || []).findIndex(h => String(h.id) === String(hid));
                if (idx === -1) return;
                const curH = s.hunters[idx];
                const prevLogin = getHunterLoginId(curH);
                const nextPrenom = ($('th-pre')?.value || '').trim();
                const nextNom = ($('th-nom')?.value || '').trim().toUpperCase();
                const rawIdent = ($('th-ident')?.value || '').trim().toLowerCase();
                const fallbackSlug = `${stripAccents(nextPrenom || curH.prenom || '')}.${stripAccents(nextNom || curH.nom || '')}`.replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '');
                const identifiant = (rawIdent || prevLogin || fallbackSlug || String(curH.id)).replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '');
                const nextPermis = ($('th-perm')?.value || '').trim();
                const nextPermisDate = ($('th-perm-date')?.value || '').trim();
                const nextTel = ($('th-tel')?.value || '').trim();
                const nextEmail = ($('th-email')?.value || '').trim();
                const nextAdr = ($('th-adr')?.value || '').trim();
                const nextAssur = ($('th-assur')?.value || '').trim();
                const nextValid = ($('th-valid')?.value || '').trim();
                const nextRole = ($('th-role')?.value || '').trim() || curH.role || 'Posté';
                const nextPin = ($('th-pin')?.value || '').trim();

                s.hunters[idx] = {
                    ...curH,
                    prenom: nextPrenom || curH.prenom,
                    nom: nextNom || curH.nom,
                    identifiant,
                    permis: nextPermis,
                    permisNumero: nextPermis,
                    permisDate: nextPermisDate,
                    permisVerrouille: false,
                    telephone: nextTel,
                    email: nextEmail,
                    adresse: nextAdr,
                    assurance: nextAssur,
                    validationSaison: nextValid,
                    role: nextRole
                };
                if (nextPin) {
                    s.hunters[idx].pin = nextPin;
                    s.hunters[idx].password = nextPin;
                }
                if (String(curH.id) === String(loggedHunterId) || (prevLogin && stripAccents(prevLogin) === loggedHunterLogin)) {
                    persistHunterSession(s.hunters[idx]);
                }
                editingTeamHunterId = '';
                if ($('login-id')) $('login-id').value = identifiant;
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                saveState({ immediate: true });
                renderLoginSelect();
                renderAll();
            }

            function syncCarnetDraftInputsToSession(targetObj = null, stampTs = null) {
                const obj = targetObj || (typeof sess === 'function' ? sess() : null);
                if (!obj) return;
                const ts = Number(stampTs) || Date.now();
                if (!obj.zoneId && typeof selectedZoneFilter !== 'undefined' && selectedZoneFilter) {
                    obj.zoneId = String(selectedZoneFilter).trim();
                }
                if (obj.zoneId && (!selectedZoneFilter || String(selectedZoneFilter) !== String(obj.zoneId))) {
                    selectedZoneFilter = String(obj.zoneId).trim();
                }
                const secteurInpEl = $('c-secteur');
                if (secteurInpEl && typeof secteurInpEl.value === 'string') {
                    const sv = secteurInpEl.value.trim();
                    if (sv !== '' || !obj.zoneId) {
                        obj.secteur = sv;
                        obj._secteurUpdatedAt = Math.max(Number(obj._secteurUpdatedAt) || 0, ts);
                    }
                }
                const chefEl = $('c-chef');
                const secEl = $('c-sec');
                const hdebEl = $('c-hdeb');
                const hfinEl = $('c-hfin');
                const hclotEl = $('c-hclot');
                const sposeEl = $('c-spose');
                const sretEl = $('c-sret');
                const snotesEl = $('c-snotes');
                const consEl = $('c-cons');
                if (chefEl && chefEl.value.trim() !== '') obj.chefBattue = chefEl.value.trim();
                if (secEl && secEl.value.trim() !== '') obj.secretaireBattue = secEl.value.trim();
                if (hdebEl && hdebEl.value.trim() !== '') obj.heureDebutTraque = hdebEl.value.trim();
                if (hfinEl && hfinEl.value.trim() !== '') obj.heureFinTraque = hfinEl.value.trim();
                if (hclotEl && hclotEl.value.trim() !== '') obj.heureCloture = hclotEl.value.trim();
                if (sposeEl) obj.signalPose = !!sposeEl.checked;
                if (sretEl) obj.signalRetire = !!sretEl.checked;
                if (snotesEl && snotesEl.value.trim() !== '') obj.signalNotes = snotesEl.value.trim();
                if (consEl && consEl.value.trim() !== '') obj.consignes = consEl.value.trim();
                obj._zoneUpdatedAt = Math.max(Number(obj._zoneUpdatedAt) || 0, ts);
                obj._carnetDraftUpdatedAt = Math.max(Number(obj._carnetDraftUpdatedAt) || 0, ts);
            }

            function addZoneTrackerFromPresent(customLabel = '') {
                const obj = sess();
                syncCarnetDraftInputsToSession(obj);
                const hid = ($('c-zone-tracker-sel')?.value || '').trim();
                const radVal = Math.max(20, Math.min(2000, parseInt($('c-zone-tracker-rad')?.value || '150', 10) || 150));
                if (!hid) {
                    alert('Sélectionnez un chasseur présent dans la liste.');
                    return;
                }
                const zObj = (s.zones || []).find(z => String(z.id) === String(obj.zoneId || ''));
                const centerPt = (zObj && Array.isArray(zObj.pts) && zObj.pts.length >= 3 && typeof getPolygonCenter === 'function')
                    ? getPolygonCenter(zObj.pts)
                    : (Array.isArray(s.mossetPts) && s.mossetPts.length && typeof getPolygonCenter === 'function'
                        ? getPolygonCenter(s.mossetPts)
                        : [42.675, 2.31]);
                if (!Array.isArray(obj.trackers)) obj.trackers = [];
                const sameCount = obj.trackers.filter(t => t && String(t.hunterId) === String(hid)).length;
                const offset = sameCount * 0.00025;
                const cleanCustomLabel = String(customLabel || ($('c-zone-tracker-lbl')?.value || '') || '').trim();
                const trLabel = cleanCustomLabel || (sameCount > 0 ? ('Traqueur #' + (sameCount + 1)) : 'Traqueur principal');
                obj.trackers.push({
                    id: 'tr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                    hunterId: String(hid),
                    zoneId: String(obj.zoneId || ''),
                    label: trLabel,
                    lat: +(Number(centerPt[0]) + offset).toFixed(6),
                    lng: +(Number(centerPt[1]) + offset).toFixed(6),
                    radius: radVal
                });
                const nowTr = Date.now();
                obj._trackersUpdatedAt = nowTr;
                obj._zoneUpdatedAt = Math.max(Number(obj._zoneUpdatedAt) || 0, nowTr);
                if (obj.as && typeof obj.as === 'object') {
                    obj._asUpdatedAt = Math.max(Number(obj._asUpdatedAt) || 0, nowTr);
                }
                if (s.battues && s.battues[D]) {
                    s.battues[D].activeSession = SESS;
                    s.battues[D]._activeSessionUpdatedAt = nowTr;
                }
                bannerMsg = `Traqueur « ${trLabel} » ajouté dans le brouillon (cliquez sur « 💾 Enregistrer » pour publier).`;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                render();
                if (typeof syncMapLayers === 'function') syncMapLayers();
            }

            window.addSecondNamedTrackerInDraft = function(hid, defaultName = '') {
                const obj = sess();
                syncCarnetDraftInputsToSession(obj);
                const cleanHid = String(hid || ($('c-zone-tracker-sel')?.value || '') || '').trim();
                if (!cleanHid) {
                    alert('Sélectionnez d’abord un traqueur/chasseur présent.');
                    return;
                }
                if (!Array.isArray(obj.trackers)) obj.trackers = [];
                const existingSame = obj.trackers.filter(t => t && String(t.hunterId) === cleanHid);
                const suggested = String(defaultName || '').trim() || `Chien / Traqueur ${existingSame.length + 1}`;
                const nextName = prompt('Nom ou repère de ce second traqueur (ex. Chien 2 / Nord) :', suggested);
                if (nextName === null) return;
                const finalName = String(nextName || '').trim() || suggested;
                const radVal = Math.max(20, Math.min(2000, parseInt($('c-zone-tracker-rad')?.value || (existingSame[0] && existingSame[0].radius) || '150', 10) || 150));
                const zObj = (s.zones || []).find(z => String(z.id) === String(obj.zoneId || ''));
                const basePt = existingSame.length
                    ? [Number(existingSame[existingSame.length - 1].lat) || 42.675, Number(existingSame[existingSame.length - 1].lng) || 2.31]
                    : ((zObj && Array.isArray(zObj.pts) && zObj.pts.length >= 3 && typeof getPolygonCenter === 'function')
                        ? getPolygonCenter(zObj.pts)
                        : (Array.isArray(s.mossetPts) && s.mossetPts.length && typeof getPolygonCenter === 'function'
                            ? getPolygonCenter(s.mossetPts)
                            : [42.675, 2.31]));
                const shift = (existingSame.length + 1) * 0.00025;
                obj.trackers.push({
                    id: 'tr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                    hunterId: cleanHid,
                    zoneId: String(obj.zoneId || ''),
                    label: finalName,
                    lat: +(Number(basePt[0]) + shift).toFixed(6),
                    lng: +(Number(basePt[1]) + shift).toFixed(6),
                    radius: radVal
                });
                const nowTr = Date.now();
                obj._trackersUpdatedAt = nowTr;
                obj._zoneUpdatedAt = Math.max(Number(obj._zoneUpdatedAt) || 0, nowTr);
                if (s.battues && s.battues[D]) {
                    s.battues[D].activeSession = SESS;
                    s.battues[D]._activeSessionUpdatedAt = nowTr;
                }
                bannerMsg = `Second traqueur « ${finalName} » ajouté dans le brouillon (cliquez sur « 💾 Enregistrer » pour publier).`;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                render();
                if (typeof syncMapLayers === 'function') syncMapLayers();
            };

            window.renameTrackerInDraft = function(trId) {
                const obj = sess();
                syncCarnetDraftInputsToSession(obj);
                if (!Array.isArray(obj.trackers)) return;
                const idx = obj.trackers.findIndex(t => t && String(t.id) === String(trId));
                if (idx === -1) return;
                const cur = obj.trackers[idx];
                const nextName = prompt('Nouveau nom du traqueur :', cur.label || '');
                if (nextName === null) return;
                const cleanName = String(nextName || '').trim();
                obj.trackers[idx] = { ...cur, label: cleanName };
                const nowTr = Date.now();
                obj._trackersUpdatedAt = nowTr;
                bannerMsg = `Traqueur renommé en « ${cleanName || 'Sans nom'} » dans le brouillon.`;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                render();
                if (typeof syncMapLayers === 'function') syncMapLayers();
            };

            function removeTrackerFromSession(trId) {
                const obj = sess();
                syncCarnetDraftInputsToSession(obj);
                obj.trackers = (obj.trackers || []).filter(t => String(t.id) !== String(trId));
                const nowTr = Date.now();
                obj._trackersUpdatedAt = nowTr;
                obj._zoneUpdatedAt = Math.max(Number(obj._zoneUpdatedAt) || 0, nowTr);
                if (obj.as && typeof obj.as === 'object') {
                    obj._asUpdatedAt = Math.max(Number(obj._asUpdatedAt) || 0, nowTr);
                }
                if (s.battues && s.battues[D]) {
                    s.battues[D].activeSession = SESS;
                    s.battues[D]._activeSessionUpdatedAt = nowTr;
                }
                bannerMsg = 'Traqueur retiré du brouillon (cliquez sur « 💾 Enregistrer » pour publier).';
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                render();
                if (typeof syncMapLayers === 'function') syncMapLayers();
            }

            window.openMapTrackerActionsModal = function(trId) {
                const obj = (typeof sess === 'function') ? sess() : null;
                const trList = Array.isArray(obj && obj.trackers) ? obj.trackers : [];
                const tr = trList.find(t => t && String(t.id) === String(trId));
                if (!tr) return;
                const trH = (s.hunters || []).find(h => String(h.id) === String(tr.hunterId));
                const hName = trH ? hn(trH) : 'Traqueur';
                $('mc').innerHTML = `
                    <div class="flex items-center justify-between gap-2 mb-2">
                        <div class="font-display font-extrabold text-base text-[#13251e]">🐕 ${E(hName)}${tr.label ? ' · ' + E(tr.label) : ''}</div>
                        <button type="button" onclick="closeModal()" class="btn btn-soft text-xs py-1 px-2.5">✕</button>
                    </div>
                    <div class="space-y-2 text-xs">
                        <div>
                            <label class="!mt-0">Nom / repère du traqueur</label>
                            <input id="mtr-edit-lbl" class="in font-bold" value="${E(tr.label || '')}" placeholder="Ex. Chien 2 / Nord">
                        </div>
                        <div>
                            <label class="!mt-0">Sens de la traque</label>
                            <input type="hidden" id="mtr-edit-dir" value="${trHasDir(tr) ? E(String(tr.dir)) : ''}">
                            <div class="grid grid-cols-3 gap-1.5" id="mtr-dirs" style="max-width:240px;margin:0 auto">${[['NO', 315], ['N', 0], ['NE', 45], ['O', 270], ['', -1], ['E', 90], ['SO', 225], ['S', 180], ['SE', 135]].map(([n, d]) => d < 0 ? `<button type="button" onclick="document.getElementById('mtr-edit-dir').value='';document.querySelectorAll('#mtr-dirs [data-d]').forEach(b=>b.classList.add('btn-soft'))" class="btn btn-soft text-[11px] py-2">Aucun</button>` : `<button type="button" data-d="${d}" onclick="document.getElementById('mtr-edit-dir').value='${d}';document.querySelectorAll('#mtr-dirs [data-d]').forEach(b=>b.classList.toggle('btn-soft',b!==this))" class="btn ${trHasDir(tr) && Number(tr.dir) === d ? '' : 'btn-soft'} text-sm py-2"><span style="display:inline-block;transform:rotate(${d}deg)">⬆</span> ${n}</button>`).join('')}</div>
                            <div class="text-[11px] text-slate-500 mt-1 text-center">La flèche montre vers où le traqueur pousse.</div>
                        </div>
                        <div>
                            <label class="!mt-0">Longueur de la flèche</label>
                            <select id="mtr-edit-rad" class="in font-bold">${[[100, 'Courte (200 m)'], [150, 'Moyenne (300 m)'], [250, 'Longue (500 m)'], [400, 'Très longue (800 m)']].map(([v, l]) => `<option value="${v}" ${Number(tr.radius || 150) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
                        </div>
                        <div class="flex flex-wrap gap-2 pt-2">
                            <button type="button" onclick="saveMapTrackerModal('${E(tr.id)}')" class="btn text-xs py-2 px-3">✓ Valider en brouillon</button>
                            <button type="button" onclick="closeModal();if(typeof ChiefConsole!=='undefined'&&ChiefConsole.addSecondNamedTrackerInDraft)ChiefConsole.addSecondNamedTrackerInDraft('${E(tr.hunterId)}')" class="btn btn-soft text-xs py-2 px-3">+ Second traqueur nommé</button>
                            <button type="button" onclick="deleteMapTrackerModal('${E(tr.id)}')" class="btn btn-danger text-xs py-2 px-3">Supprimer</button>
                        </div>
                    </div>
                `;
                $('modal').classList.remove('hidden');
            };

            window.saveMapTrackerModal = function(trId) {
                const obj = (typeof sess === 'function') ? sess() : null;
                if (!obj || !Array.isArray(obj.trackers)) return;
                const idx = obj.trackers.findIndex(t => t && String(t.id) === String(trId));
                if (idx === -1) return;
                const nextLbl = ($('mtr-edit-lbl')?.value || '').trim();
                const nextRad = Math.max(20, Math.min(2000, parseInt($('mtr-edit-rad')?.value || '150', 10) || 150));
                const _dv = ($('mtr-edit-dir')?.value || '').trim();
                obj.trackers[idx] = { ...obj.trackers[idx], label: nextLbl, radius: nextRad, dir: _dv === '' ? '' : ((Number(_dv) % 360) + 360) % 360 };
                obj._trackersUpdatedAt = Date.now();
                if ($('modal')) $('modal').classList.add('hidden');
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                if (typeof syncMapLayers === 'function') syncMapLayers();
                if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render && tab === 'chef') ChiefConsole.render();
            };

            window.deleteMapTrackerModal = function(trId) {
                if (!confirm('Retirer ce traqueur du brouillon ?')) return;
                const obj = (typeof sess === 'function') ? sess() : null;
                if (!obj || !Array.isArray(obj.trackers)) return;
                obj.trackers = obj.trackers.filter(t => t && String(t.id) !== String(trId));
                obj._trackersUpdatedAt = Date.now();
                if ($('modal')) $('modal').classList.add('hidden');
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                if (typeof syncMapLayers === 'function') syncMapLayers();
                if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render && tab === 'chef') ChiefConsole.render();
            };

            function closeBattueSessionNow() {
                const obj = sess();
                const nowTime = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                if ($('c-hdeb')) obj.heureDebutTraque = ($('c-hdeb').value || '').trim() || obj.heureDebutTraque || '';
                if ($('c-hfin')) obj.heureFinTraque = ($('c-hfin').value || '').trim() || obj.heureFinTraque || nowTime;
                obj.heureCloture = ($('c-hclot')?.value || '').trim() || nowTime;
                obj.signalRetire = true;
                if (!obj.chefBattue && $('c-chef')?.value) obj.chefBattue = $('c-chef').value.trim();
                if (!obj.secretaireBattue && $('c-sec')?.value) obj.secretaireBattue = $('c-sec').value.trim();
                if ($('c-cons')?.value) obj.consignes = $('c-cons').value.trim();
                obj.savedAt = `${fd(D)} à ${nowTime}`;
                obj.published = true;
                bannerMsg = `Battue clôturée et publiée à ${obj.heureCloture} (panneaux marqués retirés).`;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof pushSharedChiefSliceNow === 'function') pushSharedChiefSliceNow(['battues', 'hunters', 'kills']);
                saveState({ immediate: true });
                syncMapLayers();
                renderAll();
                render();
            }

            function duplicatePreviousBattue() {
                const dates = Object.keys(s.battues || {}).sort().reverse();
                let sourceSess = null;
                let sourceLabel = '';
                for (const dKey of dates) {
                    const rec = s.battues[dKey];
                    if (!rec || !rec.sessions) continue;
                    const candOrder = (dKey === D) ? (SESS === '2' ? ['1'] : []) : ['2', '1'];
                    for (const snKey of candOrder) {
                        const cand = rec.sessions[snKey];
                        if (cand && (cand.zoneId || cand.secteur || Object.keys(cand.as || {}).length || (cand.trackers || []).length)) {
                            sourceSess = cand;
                            sourceLabel = `${fd(dKey)} (${snKey === '2' ? 'Après-midi' : 'Matin'})`;
                            break;
                        }
                    }
                    if (sourceSess) break;
                }
                if (!sourceSess) {
                    alert('Aucune battue précédente trouvée à dupliquer.');
                    return;
                }
                const target = sess();
                target.zoneId = sourceSess.zoneId || '';
                target.secteur = sourceSess.secteur || '';
                target.chefBattue = sourceSess.chefBattue || target.chefBattue || loggedHunterName || '';
                target.secretaireBattue = sourceSess.secretaireBattue || '';
                target.consignes = sourceSess.consignes || s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste';
                target.as = { ...(sourceSess.as || {}) };
                target.trackers = (sourceSess.trackers || []).map((t, i) => ({ ...t, id: 'tr_' + Date.now() + '_' + i }));
                if (target.zoneId) selectedZoneFilter = target.zoneId;
                bannerMsg = `Séance dupliquée depuis ${sourceLabel} (zone, postes, traqueurs et consignes).`;
                saveState();
                syncMapLayers();
                render();
            }

            function toggleHistoSummary(d, sn) {
                const key = `${d}_${sn}`;
                histoExpandedKey = (histoExpandedKey === key) ? '' : key;
                render();
            }

            function deleteHistoSession(d, sn, ev) {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                if (ev && ev.preventDefault) ev.preventDefault();
                const dKey = String(d || '');
                const sKey = String(sn || '1');
                if (!dKey) return;
                const lbl = sKey === '2' ? 'Après-midi' : 'Matin';
                if (!window.confirm(`Supprimer la séance ${lbl} du ${fd(dKey)} ?${(n => n ? '\n\n⚠ Cela supprime aussi ' + n + ' prélèvement' + (n > 1 ? 's' : '') + ' déclaré' + (n > 1 ? 's' : '') + ' ce jour-là.' : '')((s.kills || []).filter(k => k && String(k.date) === String(dKey) && ((k.session || '1') === String(sn))).length)}`)) return;
                _suppressRemoteEchoUntil = Date.now() + 5000;

                if (!s.deletedBattueSessions || typeof s.deletedBattueSessions !== 'object') s.deletedBattueSessions = {};
                s.deletedBattueSessions[`${dKey}_${sKey}`] = true;

                if (s.battues && typeof s.battues === 'object' && s.battues[dKey]) {
                    if (!s.battues[dKey].sessions || typeof s.battues[dKey].sessions !== 'object') {
                        s.battues[dKey].sessions = {};
                    }
                    delete s.battues[dKey].sessions[sKey];
                    const rem1 = s.battues[dKey].sessions['1'];
                    const rem2 = s.battues[dKey].sessions['2'];
                    const hasAny = (sessObj) => {
                        if (!sessObj || typeof sessObj !== 'object') return false;
                        return Boolean(
                            sessObj.zoneId ||
                            (sessObj.secteur && String(sessObj.secteur).trim()) ||
                            Object.values(sessObj.as || {}).some(Boolean) ||
                            (Array.isArray(sessObj.trackers) && sessObj.trackers.length) ||
                            (Array.isArray(sessObj.incidents) && sessObj.incidents.length)
                        );
                    };
                    if (!hasAny(rem1) && !hasAny(rem2)) {
                        delete s.battues[dKey];
                        if (!s.deletedBattues || typeof s.deletedBattues !== 'object') s.deletedBattues = {};
                        s.deletedBattues[dKey] = true;
                    } else if (!hasAny(rem1) && hasAny(rem2)) {
                        delete s.battues[dKey].sessions['1'];
                        s.battues[dKey].activeSession = '2';
                    } else if (hasAny(rem1) && !hasAny(rem2)) {
                        delete s.battues[dKey].sessions['2'];
                        s.battues[dKey].activeSession = '1';
                    }
                }

                const removedBoarsCount = Array.isArray(s.kills)
                    ? s.kills.filter(k => k && String(k.date) === dKey && ((k.session || '1') === sKey || (!k.session && sKey === '1')) && stripAccents(k.sp || '').includes('sanglier')).length
                    : 0;
                if (Array.isArray(s.kills)) {
                    s.kills = s.kills.filter(k => !(k && String(k.date) === dKey && ((k.session || '1') === sKey || (!k.session && sKey === '1'))));
                }
                const curBoarVal = Number(s.boarSeasonTotal) || 0;
                const remDeclaredBoars = Array.isArray(s.kills)
                    ? s.kills.filter(k => k && stripAccents(k.sp || '').includes('sanglier')).length
                    : 0;
                s.boarSeasonTotal = Math.max(remDeclaredBoars, Math.max(0, curBoarVal - removedBoarsCount));

                if (histoExpandedKey === `${dKey}_${sKey}`) histoExpandedKey = '';
                if (hunterHistDate === dKey && hunterHistSess === sKey) hunterHistSess = '';

                if (typeof pushSharedChiefSliceNow === 'function') {
                    pushSharedChiefSliceNow([
                        'battues',
                        'deletedBattues',
                        'deletedBattueSessions',
                        'kills',
                        'boarSeasonTotal'
                    ]);
                }
                if (typeof snapshotCurrentCommuneToVault === 'function') {
                    snapshotCurrentCommuneToVault(true);
                }
                saveState({ immediate: true });
                if (typeof syncMapLayers === 'function') syncMapLayers();
                if (typeof renderAll === 'function') renderAll();
                render();
            }


            let editingChiefId = '';

            function isOnActiveCommune(h) {
                if (!h) return false;
                const activeComm = s.commune || MOSSET_COMMUNE_LABEL;
                if (!h.commune) return isMossetLabel(activeComm);
                return stripAccents(h.commune) === stripAccents(activeComm);
            }

            function startEditChiefAccount(hid) {
                editingChiefId = (editingChiefId === String(hid)) ? '' : String(hid);
                render();
            }

            function saveChiefAccountEdit(hid) {
                const idx = (s.hunters || []).findIndex(h => String(h.id) === String(hid));
                if (idx === -1) return;
                const curH = s.hunters[idx];
                const prevId = getHunterLoginId(curH);
                const nextPrenom = ($('ca-edit-pre')?.value || '').trim();
                const nextNom = ($('ca-edit-nom')?.value || '').trim().toUpperCase();
                const rawId = ($('ca-edit-id')?.value || '').trim().toLowerCase();
                const nextId = rawId.replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '') || prevId;
                const nextPin = ($('ca-edit-pin')?.value || '').trim();
                const nextTel = ($('ca-edit-tel')?.value || '').trim();
                const nextMail = ($('ca-edit-mail')?.value || '').trim().toLowerCase();
                const isChef = Boolean($('ca-edit-chef')?.checked);

                s.hunters[idx] = {
                    ...curH,
                    prenom: nextPrenom || curH.prenom,
                    nom: nextNom || curH.nom,
                    identifiant: nextId,
                    email: nextMail,
                    telephone: nextTel,
                    commune: curH.commune || (s.commune || MOSSET_COMMUNE_LABEL),
                    role: isChef ? 'Chef de battue' : ((stripAccents(curH.role || '').includes('chef')) ? 'Traqueur et posté' : (curH.role || 'Traqueur et posté'))
                };
                if (nextPin) {
                    s.hunters[idx].pin = nextPin;
                    s.hunters[idx].password = nextPin;
                }
                if (String(s.hunters[idx].id) === String(loggedHunterId) || (prevId && stripAccents(prevId) === loggedHunterLogin)) {
                    persistHunterSession(s.hunters[idx]);
                }
                editingChiefId = '';
                acctNotice = `Compte mis à jour pour ${hn(s.hunters[idx])} · ID : ${nextId} (${s.commune || MOSSET_COMMUNE_LABEL}).`;
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                saveState({ immediate: true });
                renderLoginSelect();
                renderAll();
            }

            function toggleChiefRoleOnCommune(hid) {
                const idx = (s.hunters || []).findIndex(h => String(h.id) === String(hid));
                if (idx === -1) return;
                const curH = s.hunters[idx];
                const alreadyChef = stripAccents(curH.role || '').includes('chef');
                curH.role = alreadyChef ? 'Traqueur et posté' : 'Chef de battue';
                if (!curH.commune) curH.commune = s.commune || MOSSET_COMMUNE_LABEL;
                acctNotice = alreadyChef
                    ? `Accès Chef de battue retiré pour ${hn(curH)}.`
                    : `Accès Chef de battue accordé à ${hn(curH)} sur ${curH.commune}.`;
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
                saveState();
                renderLoginSelect();
                renderAll();
            }

            function createChiefAccountOnCommune(e) {
                e.preventDefault();
                const prenom = ($('ca-new-pre')?.value || '').trim();
                const nom = ($('ca-new-nom')?.value || '').trim().toUpperCase();
                if (!prenom || !nom) return alert('Renseignez au moins le prénom et le nom.');
                const activeComm = s.commune || MOSSET_COMMUNE_LABEL;
                const slug = `${stripAccents(prenom)}.${stripAccents(nom)}`.replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '');
                const identifiant = (($('ca-new-id')?.value || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '')) || slug || ('chef.' + Date.now());
                const pin = (($('ca-new-pin')?.value || '').trim()) || String(Math.floor(1000 + Math.random() * 9000));
                const telephone = ($('ca-new-tel')?.value || '').trim();
                const email = ($('ca-new-mail')?.value || '').trim().toLowerCase();

                if (!Array.isArray(s.hunters)) s.hunters = [];
                const existing = s.hunters.find(h => isOnActiveCommune(h) && stripAccents(getHunterLoginId(h)) === stripAccents(identifiant));
                if (existing) {
                    existing.prenom = prenom;
                    existing.nom = nom;
                    existing.role = 'Chef de battue';
                    existing.pin = pin;
                    existing.password = pin;
                    if (telephone) existing.telephone = telephone;
                    if (email) existing.email = email;
                    existing.commune = activeComm;
                    acctNotice = `Compte Chef de battue mis à jour : ${prenom} ${nom} (${identifiant}).`;
                } else {
                    s.hunters.push({
                        id: 'chef_' + Date.now(),
                        prenom,
                        nom,
                        identifiant,
                        pin,
                        password: pin,
                        telephone,
                        email,
                        role: 'Chef de battue',
                        commune: activeComm,
                        present: false
                    });
                    acctNotice = `Nouveau Chef de battue ajouté sur ${activeComm} : ${prenom} ${nom} (ID : ${identifiant} · PIN : ${pin}).`;
                }
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
                saveState();
                renderLoginSelect();
                renderAll();
            }
return {
                toggleExpandTeamHunter,
                setCarnetSection,
                startNewFreshBattueSession,
                setCarnetTimeNow,
                duplicatePreviousBattue,
                closeBattueSessionNow,
                syncCarnetDraftInputsToSession, addZoneTrackerFromPresent, removeTrackerFromSession,
                toggleEditTeamHunter, saveTeamHunterEdit,
                toggleHistoSummary, deleteHistoSession, toggleCarnetOnlyFreePosts, toggleCarnetEmargement,
                setTab, setTabSilent, changeZoneColor: chiefChangeZoneColor, setHunterAbsent, addSpeciesQuota, delSpeciesQuota,
                     getTab: () => (cTab === 'territoire' ? terrSub : cTab), setTerrSub, setRegSec,
                setSess, setZone, draftCarnetField, saveCarnet, toggleAck, ackAllPresent, sendAckRequest,
                addIncident, delIncident, exportCsv, addZone, renameZone, delZone, editZoneColor, recenterZoneOnMap, openZonePointsModal, addZonePointRow, saveZonePointsModal,
                startEditChiefAccount, saveChiefAccountEdit, toggleChiefRoleOnCommune, createChiefAccountOnCommune,
                addPost, setPostZone, togglePostZone, autoZonesTous, assignPost, delPost, openGuestModal, saveGuest,
                addHunter, toggleAddHunterPanel, togglePresence, setAllPresence, delHunter, adjustBoar, setBoarSeasonManual, addZoneTrackerFromPresent, addSecondNamedTrackerInDraft, renameTrackerInDraft, removeTrackerFromSession, syncCarnetDraftInputsToSession, setCarnetSection, startNewFreshBattueSession, setCarnetTimeNow, saveCarnet,
                setQuota, addAdmin, delAdmin, deleteBattueHistory, sess,
                setPostFilter: v => { postFilter = v; render(); },
                setEqQ: v => { eqQ = v; render(); },
                setGs: v => { gs = v; render(); },
                render
            };
        })();
