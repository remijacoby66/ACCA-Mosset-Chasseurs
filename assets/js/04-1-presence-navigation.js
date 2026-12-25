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
            chat: '<path class="fl" d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H9.5L5 21v-3.5H4A1.5 1.5 0 0 1 2.5 16V7A1.5 1.5 0 0 1 4 5.5z"/><path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H9.5L5 21v-3.5H4A1.5 1.5 0 0 1 2.5 16V7A1.5 1.5 0 0 1 4 5.5z"/><path d="M7.5 10.2h9M7.5 13.4h5.5"/>',
            compte: '<circle class="fl" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path d="M4.5 20.4c.5-3.9 3.7-6.2 7.5-6.2s7 2.3 7.5 6.2"/>'
        };
        const navSvg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${NAV_ICO[k] || ''}</svg>`;
        const TABS = [
            ['saison', '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 'Saison'],
            ['territoire', '<path d="M9 3 3 5.5v15L9 18l6 3 6-2.5v-15L15 6zM9 3v15M15 6v15"/>', 'Carte'],
            ['accueil', '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/>', 'Accueil'],
            ['chat', '', 'Chat'],
            ['reglages', '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', 'Réglages']
        ];

        const ALL_SECTIONS = ['accueil', 'territoire', 'action', 'saison', 'compte', 'reglages', 'chef', 'chat'];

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
                    return `<button type="button" onclick="go('${k}')" title="${E(lbl || k)}" class="nvb ${cls}">${isCenterHome && IS_MOSSET_ROOT ? '<img class="nav-blason" src="images/blason-mosset.webp" alt="">' : navSvg(ik)}<span class="nav-lbl">${E(lbl || k)}</span></button>`;
                }).join('');
            }
            renderAll();
            if (targetSection === 'territoire' && subTabs.territoire === 'map' && map) {
                syncMapLayers({ force: true });
                setTimeout(() => map.invalidateSize(), 60);
            }
        }

