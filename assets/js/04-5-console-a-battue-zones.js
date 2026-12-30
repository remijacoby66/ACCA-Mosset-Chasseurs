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
                "Identification formelle et certaine du gibier avant tout tir, dans le respect des règles FDC " + ACTIVE_DEP + " / SDGC, des jours autorisés et des bracelets / carnets.",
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
                selectedZoneFilter = String(s.battues[D].sessions[SESS].zoneId || ''); /* sinon la zone de l'autre demi-journée était reprise */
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
                const memeZone = String(obj.zoneId || '') === cleanZid;
                obj.zoneId = cleanZid;
                const z = (s.zones || []).find(x => String(x.id) === cleanZid);
                if (!memeZone || !obj.tp) { obj.tp = String((z && z.tp) || ''); obj._tpAt = nowZ; } /* les plans choisis la dernière fois pour cette zone */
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

            /* V 1.106 : plans de chasse de la zone. id = un plan à cocher ou décocher, '-' = pas de bague (sanglier seulement) */
            function setZonePlan(id) {
                syncCarnetDraftInputsToSession();
                const obj = sess(), t = tpLire(obj), now = Date.now();
                if (id === '-') obj.tp = t.sans ? '' : '-';
                else { const l = t.l.map(x => String(x.id)), k = String(id); obj.tp = gSources().map(x => String(x.id)).filter(x => (x === k ? !l.includes(k) : l.includes(x))).join(','); }
                obj._tpAt = now; obj._zoneUpdatedAt = Math.max(Number(obj._zoneUpdatedAt) || 0, now);
                const z = (s.zones || []).find(x => x && String(x.id) === String(obj.zoneId || ''));
                if (z) z.tp = obj.tp;
                _hunterViewsDirty = true;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                saveState();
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
                        s.hunters[hIdx] = { ...s.hunters[hIdx], present: true, ...presenceDemi(s.hunters[hIdx], D, SESS, true) };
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
                    setTimeout(() => pushSharedChiefSliceNow(['hunters', 'battues']), 40);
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
                    s.hunters[idx] = { ...h, present: true, ...presenceDemi(h, D, SESS, true), _presenceUpdatedAt: nowAckAllTs };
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
                    ['Association', s.name || accaDefaut()],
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
                // v404 : on dessine la zone en touchant la carte (plus de carré par défaut, et la zone n'est plus choisie pour la battue du jour)
                if (typeof V2 !== 'undefined' && V2.zoneDessiner && map) { V2.zoneDessiner(nom, col); const i = $('c-znom'); if (i) i.value = ''; return; }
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
                /* v557 : ce bouton déplaçait le contour de la zone sans rien demander, alors que son nom (« Centrer ») laissait croire qu'il montrait la zone */
                if (prevPts.length && !confirm(`Déplacer le contour de « ${z.nom || 'cette zone'} » au milieu de la carte affichée ?\n\nSon tracé change de place pour toute l’équipe. Les postes ne bougent pas.\n\nPour seulement voir la zone, touche « Carte ».`)) return;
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
                        <button type="button" onclick="window._zeScale(0.9)" class="py-1.5 rounded-lg bg-sky-700 text-white text-xs font-extrabold cursor-pointer">➖ Rétrécir tout</button>
                        <button type="button" onclick="window._zeScale(1.1)" class="py-1.5 rounded-lg bg-sky-700 text-white text-xs font-extrabold cursor-pointer">➕ Élargir tout</button>
                        <button type="button" onclick="window._zeSimplify()" class="py-1.5 rounded-lg bg-white/20 text-white text-xs font-extrabold cursor-pointer">✂ Moins de coins</button>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <span class="text-[10.5px] font-bold text-emerald-100 flex-1 leading-tight">Tire un rond pour déplacer un coin (ou touche-le puis touche la carte). Le « + » entre deux coins en ajoute un. ${n} coins.</span>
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


