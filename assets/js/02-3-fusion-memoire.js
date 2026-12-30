        let _fbSyncTimer = null;
        let _suppressRemoteEchoUntil = 0;

        let _localSaveTimer = null;

        // === SÉCURISATION SILENCIEUSE DES DONNÉES (SAUVEGARDE LOCALE DE SECOURS & INTÉGRITÉ) ===
        const RECOVERY_SNAPSHOTS_KEY = IS_MOSSET_ROOT ? 'acca_mosset_recovery_snapshots_v1' : 'acca_recovery_c' + ACTIVE_INSEE + (ACTIVE_TEAM ? '_' + ACTIVE_TEAM : '') + '_v1'; // v263 : une copie de secours par commune

        function isValidStateObject(cand) {
            return Boolean(cand && typeof cand === 'object' && !Array.isArray(cand));
        }

        function recordSilentRecoverySnapshot(reason = 'auto') {
            if (!isValidStateObject(s)) return;
            try {
                const listRaw = JSON.parse(localStorage.getItem(RECOVERY_SNAPSHOTS_KEY) || '[]');
                const list = Array.isArray(listRaw) ? listRaw : [];
                const slimKills = Array.isArray(s.kills) ? s.kills.slice(-200) : [];
                const entry = {
                    savedAt: Date.now(),
                    reason,
                    seasonLabel: s.seasonLabel || '2026-2027',
                    commune: s.commune || communeDefaut(),
                    boarSeasonTotal: Number(s.boarSeasonTotal) || 0,
                    killsCount: (s.kills || []).length,
                    kills: slimKills,
                    battues: s.battues && typeof s.battues === 'object' ? s.battues : {},
                    tags: Array.isArray(s.tags) ? s.tags : []
                };
                list.unshift(entry);
                localStorage.setItem(RECOVERY_SNAPSHOTS_KEY, JSON.stringify(list.slice(0, 3)));
            } catch (e) {}
        }


        function persistLocalStateNow() {
            if (_localSaveTimer) { clearTimeout(_localSaveTimer); _localSaveTimer = null; }
            if (!isValidStateObject(s)) return;
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
                if (!window._lastRecoverySnapAt || (Date.now() - window._lastRecoverySnapAt) > 60000) {
                    window._lastRecoverySnapAt = Date.now();
                    recordSilentRecoverySnapshot('persist');
                }
            } catch (e) {
                try {
                    localStorage.removeItem(RECOVERY_SNAPSHOTS_KEY);
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
                } catch (e2) {}
            }
        }


        // === MODE HORS-LIGNE / ZONE BLANCHE & FILE D'ATTENTE DE SYNCHRO ===
        const OFFLINE_QUEUE_KEY = 'acca_mosset_offline_queue_v1';
        window._offlineQueue = [];
        try {
            const qRaw = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
            if (Array.isArray(qRaw)) window._offlineQueue = qRaw;
        } catch (e) {}

        function persistOfflineQueue() {
            try { localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(window._offlineQueue || [])); } catch (e) {}
        }

        function enqueueOfflineAction(label) {
            if (!Array.isArray(window._offlineQueue)) window._offlineQueue = [];
            window._offlineQueue.push({
                id: 'off_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                label: String(label || 'Modification terrain'),
                at: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                date: D
            });
            if (window._offlineQueue.length > 40) window._offlineQueue = window._offlineQueue.slice(-40);
            persistOfflineQueue();
        }

        function flushOfflineQueueNow(manual = false) {
            const isOnline = (typeof navigator === 'undefined') ? true : (navigator.onLine !== false);
            if (!isOnline) {
                if (manual) alert('Mode Hors-ligne (Zone blanche) : aucune connexion détectée. Vos actions restent enregistrées en sécurité sur le téléphone et partiront dès le retour du réseau.');
                return Promise.resolve(false);
            }
            const pendingCount = (window._offlineQueue || []).length;
            persistLocalStateNow();
            const snapBeforeFlush = JSON.parse(JSON.stringify(s));
            snapBeforeFlush.updatedAt = Date.now();
            _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, Date.now() + 12000);
            const txOp = (typeof fbRef.transaction === 'function')
                ? fbRef.transaction(remoteCur => {
                    const merged = buildMergedStatePayload(snapBeforeFlush, remoteCur || {});
                    merged.updatedAt = Date.now();
                    return merged;
                }, undefined, false).then(res => {
                    if (res && res.committed && res.snapshot && res.snapshot.val()) {
                        s = buildMergedStatePayload(s, res.snapshot.val());
                        persistLocalStateNow();
                    }
                })
                : fbRef.update(buildMergedStatePayload(snapBeforeFlush, {}));
            return txOp.then(() => {
                window._offlineQueue = [];
                persistOfflineQueue();
                const hhmm = new Date().toTimeString().slice(0, 5);
                window._lastSyncStatus = `Synchronisé (${hhmm})`;
                renderAll();
                if (manual) {
                    alert(pendingCount > 0
                        ? `✓ Synchronisation réussie (${pendingCount} action(s) en attente transmise(s)).`
                        : '✓ Tout est déjà synchronisé avec le serveur.');
                }
                return true;
            }).catch(() => {
                const hhmm = new Date().toTimeString().slice(0, 5);
                window._lastSyncStatus = `En attente réseau (${hhmm})`;
                renderAll();
                if (manual) alert('Réseau instable : données conservées localement, nouvelle tentative automatique dès que le signal revient.');
                return false;
            });
        }

        if (typeof window !== 'undefined') {
            window.addEventListener('online', () => {
                flushOfflineQueueNow(false);
            });
            window.addEventListener('offline', () => {
                window._lastSyncStatus = `Zone blanche · Hors-ligne (${new Date().toTimeString().slice(0, 5)})`;
                renderAll();
            });
        }

        // === VALIDATION & CONTRÔLE DES PRÉLÈVEMENTS (CHEF DE BATTUE) ===


        // === DIFFUSION CIBLÉE DES MESSAGES (TOUS / POSTÉS / TRAQUEURS / CHASSEUR PRÉCIS) ===

        // === ARCHIVAGE & HISTORIQUE MULTI-SAISONS ===
        function archiveCurrentSeasonSnapshot() {
            const curLabel = String(s.seasonLabel || '2026-2027').trim();
            const dStart = s.season || '2026-09-13';
            const dEnd = s.seasonEnd || '2027-02-28';
            if (!confirm(`Archiver le bilan complet de la saison « ${curLabel} » dans l’historique multi-saisons ?

Vous pourrez toujours consulter ses battues, prélèvements et statistiques à tout moment.`)) return;

            if (!Array.isArray(s.seasonArchives)) s.seasonArchives = [];
            const seasonKills = (s.kills || []).filter(k => k && k.date >= dStart && k.date <= dEnd);
            const boarDeclared = seasonKills.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
            const boarTotal = Math.max(Number(s.boarSeasonTotal) || 0, boarDeclared);
            const battueDates = Object.keys(s.battues || {}).filter(d => d >= dStart && d <= dEnd).sort();

            const battuesSnapshot = {};
            battueDates.forEach(d => {
                battuesSnapshot[d] = JSON.parse(JSON.stringify(s.battues[d]));
            });

            const archiveEntry = {
                id: 'arch_' + Date.now(),
                seasonLabel: curLabel,
                seasonStart: dStart,
                seasonEnd: dEnd,
                archivedAt: new Date().toLocaleDateString('fr-FR'),
                commune: s.commune || communeDefaut(),
                boarTotal,
                cervidTotal: seasonKills.filter(k => !stripAccents(k.sp || '').includes('sanglier')).length,
                battuesCount: battueDates.length,
                tags: JSON.parse(JSON.stringify(s.tags || [])),
                kills: JSON.parse(JSON.stringify(seasonKills)),
                battues: battuesSnapshot
            };

            const existingIdx = s.seasonArchives.findIndex(a => a && a.seasonLabel === curLabel);
            if (existingIdx >= 0) {
                s.seasonArchives[existingIdx] = archiveEntry;
            } else {
                s.seasonArchives.unshift(archiveEntry);
            }

            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
            saveState({ immediate: true });
            renderAll();
            alert(`✓ Saison « ${curLabel} » archivée dans l’historique multi-saisons (${battueDates.length} battue(s), ${boarTotal} sanglier(s)).`);
        }

        function startNewSeasonFromArchive() {
            const curLabel = String(s.seasonLabel || '2026-2027').trim();
            const m = curLabel.match(/^(\d{4})\s*[-/]\s*(\d{4})$/);
            const suggestedNext = m ? `${Number(m[1]) + 1}-${Number(m[2]) + 1}` : '2027-2028';
            const nextLabel = prompt('Nom de la nouvelle saison à ouvrir (ex. 2027-2028) :', suggestedNext);
            if (!nextLabel || !nextLabel.trim()) return;
            const cleanNext = nextLabel.trim();

            if (!confirm(`Confirmer le passage à la nouvelle saison « ${cleanNext} » ?

La saison « ${curLabel} » sera d’abord sauvegardée dans l’historique multi-saisons, puis les compteurs de prélèvements de la nouvelle saison repartiront à zéro (vos zones, postes et chasseurs sont conservés).`)) return;

            if (!Array.isArray(s.seasonArchives)) s.seasonArchives = [];
            const dStart = s.season || '2026-09-13';
            const dEnd = s.seasonEnd || '2027-02-28';
            const seasonKills = (s.kills || []).filter(k => k && k.date >= dStart && k.date <= dEnd);
            const boarDeclared = seasonKills.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
            const boarTotal = Math.max(Number(s.boarSeasonTotal) || 0, boarDeclared);
            const battueDates = Object.keys(s.battues || {}).filter(d => d >= dStart && d <= dEnd).sort();
            const battuesSnapshot = {};
            battueDates.forEach(d => { battuesSnapshot[d] = JSON.parse(JSON.stringify(s.battues[d])); });

            const existingIdx = s.seasonArchives.findIndex(a => a && a.seasonLabel === curLabel);
            const archObj = {
                id: 'arch_' + Date.now(),
                seasonLabel: curLabel,
                seasonStart: dStart,
                seasonEnd: dEnd,
                archivedAt: new Date().toLocaleDateString('fr-FR'),
                commune: s.commune || communeDefaut(),
                boarTotal,
                cervidTotal: seasonKills.filter(k => !stripAccents(k.sp || '').includes('sanglier')).length,
                battuesCount: battueDates.length,
                tags: JSON.parse(JSON.stringify(s.tags || [])),
                kills: JSON.parse(JSON.stringify(seasonKills)),
                battues: battuesSnapshot
            };
            if (existingIdx >= 0) s.seasonArchives[existingIdx] = archObj;
            else s.seasonArchives.unshift(archObj);

            const ny = cleanNext.match(/^(\d{4})\s*[-/]\s*(\d{4})$/);
            s.seasonLabel = cleanNext;
            if (ny) {
                s.season = `${ny[1]}-09-13`;
                s.seasonEnd = `${ny[2]}-02-28`;
            }
            s.boarSeasonTotal = 0; s.boarReport = 0;
            s.kills = [];
            s.battues = {};
            window._selectedArchiveSeasonId = '';

            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
            saveState({ immediate: true });
            renderAll();
            alert(`✓ Nouvelle saison « ${cleanNext} » ouverte ! La saison « ${curLabel} » reste consultable dans l’historique multi-saisons.`);
        }


        // === FUSION MULTI-TÉLÉPHONES (PRÉVENTION DES ÉCRASEMENTS SIMULTANÉS) ===
        function mergeKillsLists(localKills, remoteKills, delDates = {}, delKillIds = {}) {
            const map = new Map();
            const addOrMerge = (k, isLocal) => {
                if (!k || !k.id) return;
                const kid = String(k.id);
                if (delKillIds[kid]) return;
                if (k.date && delDates[String(k.date)]) return;
                const existing = map.get(kid);
                if (!existing) {
                    map.set(kid, { ...k });
                } else {
                    map.set(kid, {
                        ...existing,
                        ...k,
                        validated: Boolean(existing.validated || k.validated),
                        validatedAt: k.validatedAt || existing.validatedAt || '',
                        validatedBy: k.validatedBy || existing.validatedBy || '',
                        photo: (isLocal ? (k.photo || existing.photo) : (existing.photo || k.photo)) || ''
                    });
                }
            };
            (Array.isArray(remoteKills) ? remoteKills : []).forEach(k => addOrMerge(k, false));
            (Array.isArray(localKills) ? localKills : []).forEach(k => addOrMerge(k, true));
            return Array.from(map.values());
        }

        /* v561 : hors de l'équipe historique de Mosset, les 3 comptes chef d'origine sont notés « supprimés » dès la création de l'équipe.
           Une vraie fiche qui porte le même identifiant (prenom.nom) ne doit pas disparaître pour autant ; une fiche vraiment supprimée l'est par son numéro. */
        const vraieFiche = h => !IS_MOSSET_ROOT && Boolean(h && h.id) && !/^preset_/.test(String(h.id)) && ['chef.mosset', 'remi.jacoby', 'damien.jacoby'].includes(stripAccents(getHunterLoginId(h) || ''));
        function mergeHuntersLists(localHunters, remoteHunters, delChiefs = {}, delHunterIds = {}) {
            const map = new Map();
            const order = [];
            const upsert = (h, preferLocal) => {
                if (!h || !h.id) return;
                const hid = String(h.id);
                const hKey = stripAccents(hid);
                const lidKey = stripAccents(getHunterLoginId(h));
                if (delHunterIds[hid] || delChiefs[hKey] || (lidKey && delChiefs[lidKey] && !vraieFiche(h))) return;
                if (!map.has(hid)) {
                    order.push(hid);
                    map.set(hid, { ...h });
                } else {
                    const prev = map.get(hid);
                    const prevPresTs = Number(prev._presenceUpdatedAt || 0);
                    const hPresTs = Number(h._presenceUpdatedAt || 0);
                    const newerPresObj = (hPresTs > prevPresTs) ? h : ((prevPresTs > hPresTs) ? prev : null);
                    const mergedPresentByDate = newerPresObj
                        ? {
                            ...(prev.presentByDate && typeof prev.presentByDate === 'object' ? prev.presentByDate : {}),
                            ...(h.presentByDate && typeof h.presentByDate === 'object' ? h.presentByDate : {}),
                            ...(newerPresObj.presentByDate && typeof newerPresObj.presentByDate === 'object' ? newerPresObj.presentByDate : {})
                        }
                        : {
                            ...(prev.presentByDate && typeof prev.presentByDate === 'object' ? prev.presentByDate : {}),
                            ...(h.presentByDate && typeof h.presentByDate === 'object' ? h.presentByDate : {})
                        };
                    const mergedPresentBySess = newerPresObj
                        ? {
                            ...(prev.presentBySession && typeof prev.presentBySession === 'object' ? prev.presentBySession : {}),
                            ...(h.presentBySession && typeof h.presentBySession === 'object' ? h.presentBySession : {}),
                            ...(newerPresObj.presentBySession && typeof newerPresObj.presentBySession === 'object' ? newerPresObj.presentBySession : {})
                        }
                        : {
                            ...(prev.presentBySession && typeof prev.presentBySession === 'object' ? prev.presentBySession : {}),
                            ...(h.presentBySession && typeof h.presentBySession === 'object' ? h.presentBySession : {})
                        };
                    const mergedAbsentByDate = newerPresObj
                        ? { ...(newerPresObj.absentByDate && typeof newerPresObj.absentByDate === 'object' ? newerPresObj.absentByDate : {}) }
                        : {
                            ...(prev.absentByDate && typeof prev.absentByDate === 'object' ? prev.absentByDate : {}),
                            ...(h.absentByDate && typeof h.absentByDate === 'object' ? h.absentByDate : {})
                        };
                    Object.keys(mergedPresentByDate).forEach(dk => {
                        if (mergedPresentByDate[dk] === true) delete mergedAbsentByDate[dk];
                    });
                    const effPresentFlag = newerPresObj
                        ? Boolean(newerPresObj.present)
                        : (preferLocal ? Boolean(h.present) : Boolean(prev.present));
                    const effPresTs = Math.max(prevPresTs, hPresTs);
                    const effTel = preferLocal
                        ? ((h.telephone && String(h.telephone).trim()) || (prev.telephone && String(prev.telephone).trim()) || '')
                        : ((prev.telephone && String(prev.telephone).trim()) || (h.telephone && String(h.telephone).trim()) || '');
                    const effEmail = preferLocal
                        ? ((h.email && String(h.email).trim()) || (prev.email && String(prev.email).trim()) || '')
                        : ((prev.email && String(prev.email).trim()) || (h.email && String(h.email).trim()) || '');
                    const effPermis = preferLocal
                        ? ((h.permis && String(h.permis).trim()) || (prev.permis && String(prev.permis).trim()) || '')
                        : ((prev.permis && String(prev.permis).trim()) || (h.permis && String(h.permis).trim()) || '');
                    map.set(hid, preferLocal ? {
                        ...prev,
                        ...h,
                        telephone: effTel,
                        email: effEmail,
                        permis: effPermis,
                        present: effPresentFlag,
                        presentByDate: mergedPresentByDate,
                        presentBySession: mergedPresentBySess,
                        absentByDate: mergedAbsentByDate,
                        _presenceUpdatedAt: effPresTs,
                        permisPhoto: h.permisPhoto || prev.permisPhoto || '',
                        assuranceDoc: h.assuranceDoc || prev.assuranceDoc || null,
                        validationDoc: h.validationDoc || prev.validationDoc || null
                    } : {
                        ...h,
                        ...prev,
                        telephone: effTel,
                        email: effEmail,
                        permis: effPermis,
                        present: effPresentFlag,
                        presentByDate: mergedPresentByDate,
                        presentBySession: mergedPresentBySess,
                        absentByDate: mergedAbsentByDate,
                        _presenceUpdatedAt: effPresTs,
                        permisPhoto: prev.permisPhoto || h.permisPhoto || '',
                        assuranceDoc: prev.assuranceDoc || h.assuranceDoc || null,
                        validationDoc: prev.validationDoc || h.validationDoc || null
                    });
                }
            };
            (Array.isArray(remoteHunters) ? remoteHunters : []).forEach(h => upsert(h, false));
            (Array.isArray(localHunters) ? localHunters : []).forEach(h => upsert(h, true));
            return order.map(id => map.get(id));
        }

        function mergeBattuesObjects(localBattues, remoteBattues, delDates = {}, delSess = {}) {
            const out = {};
            const allDates = new Set([
                ...Object.keys(remoteBattues && typeof remoteBattues === 'object' ? remoteBattues : {}),
                ...Object.keys(localBattues && typeof localBattues === 'object' ? localBattues : {})
            ]);
            const pickByTs = (lObj, rObj, lTs, rTs, getter) => {
                const lVal = lObj ? getter(lObj) : undefined;
                const rVal = rObj ? getter(rObj) : undefined;
                if (lTs > 0 && lTs >= rTs) {
                    if (lVal !== undefined && lVal !== null && !(typeof lVal === 'string' && lVal.trim() === '')) return lVal;
                    return rVal;
                }
                if (rTs > 0 && rTs > lTs) {
                    if (rVal !== undefined && rVal !== null && !(typeof rVal === 'string' && rVal.trim() === '')) return rVal;
                    return lVal;
                }
                if (lVal !== undefined && lVal !== null && !(typeof lVal === 'string' && lVal.trim() === '')) return lVal;
                return rVal;
            };
            allDates.forEach(dKey => {
                if (delDates[dKey]) return;
                const rDay = (remoteBattues && remoteBattues[dKey]) || {};
                const lDay = (localBattues && localBattues[dKey]) || {};
                const mergedSessions = {};
                ['1', '2'].forEach(sn => {
                    if (delSess[`${dKey}_${sn}`]) return;
                    const rS = (rDay.sessions && rDay.sessions[sn]) || null;
                    const lS = (lDay.sessions && lDay.sessions[sn]) || null;
                    if (!rS && !lS) return;
                    // v302 : un carnet remis à zéro l'emporte sur tout ce qui a été écrit avant la remise à zéro
                    const tsMax = o => o ? Math.max(...['_asUpdatedAt', '_ackUpdatedAt', '_trackersUpdatedAt', '_zoneUpdatedAt', '_carnetSavedAt', '_carnetDraftUpdatedAt'].map(k => Number(o[k]) || 0)) : 0;
                    const lRz = Number(lS && lS._resetAt) || 0, rRz = Number(rS && rS._resetAt) || 0;
                    if (lRz && lRz >= rRz && lRz >= tsMax(rS) - 0 && (!rS || tsMax(rS) <= lRz)) { mergedSessions[sn] = lS; return; }
                    if (rRz && rRz > lRz && tsMax(lS) <= rRz) { mergedSessions[sn] = rS; return; }

                    const rAsTs = Number(rS && rS._asUpdatedAt) || 0;
                    const lAsTs = Number(lS && lS._asUpdatedAt) || 0;
                    const rAckTs = Number(rS && rS._ackUpdatedAt) || 0;
                    const lAckTs = Number(lS && lS._ackUpdatedAt) || 0;
                    const rTrTs = Number(rS && rS._trackersUpdatedAt) || 0;
                    const lTrTs = Number(lS && lS._trackersUpdatedAt) || 0;
                    const rZoneTs = Number(rS && rS._zoneUpdatedAt) || 0;
                    const lZoneTs = Number(lS && lS._zoneUpdatedAt) || 0;
                    const rCarnetTs = Math.max(Number(rS && rS._carnetSavedAt) || 0, Number(rS && rS._carnetDraftUpdatedAt) || 0);
                    const lCarnetTs = Math.max(Number(lS && lS._carnetSavedAt) || 0, Number(lS && lS._carnetDraftUpdatedAt) || 0);

                    const mergedAck = {};
                    const ackSources = (rAckTs > lAckTs)
                        ? [lS && lS.consignesAck, rS && rS.consignesAck]
                        : [rS && rS.consignesAck, lS && lS.consignesAck];
                    ackSources.forEach(ackObj => {
                        if (!ackObj || typeof ackObj !== 'object') return;
                        Object.entries(ackObj).forEach(([k, v]) => {
                            if (!k || !v || v.signed === false) return;
                            mergedAck[String(k)] = { ...(mergedAck[String(k)] || {}), ...v, signed: true };
                        });
                    });

                    const mergedSent = {
                        ...((rS && rS.consignesSent && typeof rS.consignesSent === 'object') ? rS.consignesSent : {}),
                        ...((lS && lS.consignesSent && typeof lS.consignesSent === 'object') ? lS.consignesSent : {})
                    };

                    let mergedAs = {};
                    if (lAsTs > 0 && lAsTs >= rAsTs && lS && lS.as && typeof lS.as === 'object') {
                        mergedAs = { ...lS.as };
                    } else if (rAsTs > lAsTs && rS && rS.as && typeof rS.as === 'object') {
                        mergedAs = { ...rS.as };
                    } else {
                        mergedAs = {
                            ...((rS && rS.as && typeof rS.as === 'object') ? rS.as : {}),
                            ...((lS && lS.as && typeof lS.as === 'object') ? lS.as : {})
                        };
                    }

                    const trMap = new Map();
                    const trKeyOf = (tr, idx) => String((tr && tr.id) ? tr.id : ((tr && tr.hunterId) ? (tr.hunterId + '_' + idx) : ('tr_' + idx)));
                    if (lTrTs > 0 && lTrTs > rTrTs) {
                        (Array.isArray(lS && lS.trackers) ? lS.trackers : []).forEach((tr, idx) => {
                            if (tr && (tr.id || tr.hunterId)) trMap.set(trKeyOf(tr, idx), tr);
                        });
                    } else if (rTrTs > 0 && rTrTs > lTrTs) {
                        (Array.isArray(rS && rS.trackers) ? rS.trackers : []).forEach((tr, idx) => {
                            if (tr && (tr.id || tr.hunterId)) trMap.set(trKeyOf(tr, idx), tr);
                        });
                    } else {
                        [...(Array.isArray(rS && rS.trackers) ? rS.trackers : []), ...(Array.isArray(lS && lS.trackers) ? lS.trackers : [])].forEach((tr, idx) => {
                            if (tr && (tr.id || tr.hunterId)) trMap.set(trKeyOf(tr, idx), tr);
                        });
                    }

                    const incMap = new Map();
                    [...(Array.isArray(rS && rS.incidents) ? rS.incidents : []), ...(Array.isArray(lS && lS.incidents) ? lS.incidents : [])].forEach(inc => {
                        if (inc && inc.id) incMap.set(String(inc.id), inc);
                    });

                    const chosenZoneId = pickByTs(lS, rS, lZoneTs, rZoneTs, o => o.zoneId);
                    const chosenSecteur = pickByTs(lS, rS, Math.max(lZoneTs, lCarnetTs), Math.max(rZoneTs, rCarnetTs), o => o.secteur);
                    const chosenChef = pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.chefBattue);
                    const chosenSec = pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.secretaireBattue);
                    const chosenHdeb = pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.heureDebutTraque);
                    const chosenHfin = pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.heureFinTraque);
                    const rouvert = Math.max(Number(rS && rS._rouvertAt) || 0, Number(lS && lS._rouvertAt) || 0); /* battue rouverte : une clôture notée avant ne revient pas */
                    const chosenHclot = pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => rouvert && !((Number(o._clotAt) || 0) > rouvert) ? '' : o.heureCloture);
                    const chosenSignalNotes = pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.signalNotes);
                    const chosenConsignes = pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.consignes) || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste';
                    const chosenSignalPose = Boolean(pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.signalPose));
                    const chosenSignalRetire = Boolean(pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.signalRetire));
                    const chosenSavedAt = pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.savedAt) || '';

                    const baseMerged = { ...(rS || {}), ...(lS || {}) };
                    Object.keys(baseMerged).forEach(k => {
                        if (lS && rS && (baseMerged[k] === '' || baseMerged[k] === undefined || baseMerged[k] === null)) {
                            if (rS[k] !== '' && rS[k] !== undefined && rS[k] !== null) {
                                baseMerged[k] = rS[k];
                            }
                        }
                    });

                    mergedSessions[sn] = {
                        ...baseMerged,
                        chefBattue: chosenChef || '',
                        secretaireBattue: chosenSec || '',
                        consignes: chosenConsignes,
                        heureDebutTraque: chosenHdeb || '',
                        heureFinTraque: chosenHfin || '',
                        heureCloture: chosenHclot || '',
                        ...(baseMerged._tpAt ? (x => ({ tp: String((x && x.tp) || ''), _tpAt: Number(x && x._tpAt) || 0 }))((Number(rS && rS._tpAt) || 0) > (Number(lS && lS._tpAt) || 0) ? rS : lS) : {}),
                        ...(rouvert ? { _rouvertAt: rouvert } : {}),
                        ...((Number(rS && rS._clotAt) || Number(lS && lS._clotAt)) ? { _clotAt: Math.max(Number(rS && rS._clotAt) || 0, Number(lS && lS._clotAt) || 0) } : {}),
                        signalPose: chosenSignalPose,
                        signalRetire: chosenSignalRetire,
                        signalNotes: chosenSignalNotes || '',
                        savedAt: chosenSavedAt,
                        zoneId: chosenZoneId || '',
                        secteur: chosenSecteur || '',
                        _zoneUpdatedAt: Math.max(rZoneTs, lZoneTs),
                        _asUpdatedAt: Math.max(rAsTs, lAsTs),
                        _ackUpdatedAt: Math.max(rAckTs, lAckTs),
                        _trackersUpdatedAt: Math.max(rTrTs, lTrTs),
                        _carnetSavedAt: Math.max(Number(rS && rS._carnetSavedAt) || 0, Number(lS && lS._carnetSavedAt) || 0),
                        _carnetDraftUpdatedAt: Math.max(Number(rS && rS._carnetDraftUpdatedAt) || 0, Number(lS && lS._carnetDraftUpdatedAt) || 0),
                        as: mergedAs,
                        consignesAck: mergedAck,
                        consignesSent: mergedSent,
                        trackers: Array.from(trMap.values()),
                        incidents: Array.from(incMap.values())
                    };
                });
                if (Object.keys(mergedSessions).length) {
                    const lDayTs = Number(lDay && lDay._activeSessionUpdatedAt) || 0;
                    const rDayTs = Number(rDay && rDay._activeSessionUpdatedAt) || 0;
                    const chosenActiveSess = (lDayTs >= rDayTs)
                        ? (lDay.activeSession || rDay.activeSession || '1')
                        : (rDay.activeSession || lDay.activeSession || '1');
                    out[dKey] = {
                        activeSession: chosenActiveSess,
                        _activeSessionUpdatedAt: Math.max(lDayTs, rDayTs),
                        sessions: mergedSessions
                    };
                }
            });
            return out;
        }
        function mergeNotificationsMap(localMap, remoteMap) {
            const out = {};
            const allKeys = new Set([
                ...Object.keys(remoteMap && typeof remoteMap === 'object' ? remoteMap : {}),
                ...Object.keys(localMap && typeof localMap === 'object' ? localMap : {})
            ]);
            allKeys.forEach(hid => {
                const delMap = (s && s.deletedHunterNotifIds && typeof s.deletedHunterNotifIds === 'object' && s.deletedHunterNotifIds[hid])
                    ? s.deletedHunterNotifIds[hid]
                    : {};
                let lsDelSet = null;
                try {
                    if (typeof readHunterScopedSet === 'function') lsDelSet = readHunterScopedSet(DELETED_NOTIFS_KEY, hid);
                } catch (e) {}
                const seen = new Map();
                [...(Array.isArray(remoteMap?.[hid]) ? remoteMap[hid] : []), ...(Array.isArray(localMap?.[hid]) ? localMap[hid] : [])].forEach(n => {
                    if (!n || !n.id) return;
                    const nidStr = String(n.id);
                    if (delMap[nidStr] || (lsDelSet && lsDelSet.has(nidStr))) return;
                    seen.set(nidStr, n);
                });
                out[hid] = Array.from(seen.values()).slice(0, 60);
            });
            return out;
        }

        function buildMergedStatePayload(localObj, remoteObj) {
            if (!remoteObj || typeof remoteObj !== 'object') return localObj;
            if (!isMossetLabel(localObj.commune || MOSSET_COMMUNE_LABEL) && isMossetLabel(remoteObj.commune || MOSSET_COMMUNE_LABEL)) {
                return localObj;
            }
            const delChiefs = {
                ...(remoteObj.deletedChiefAccounts && typeof remoteObj.deletedChiefAccounts === 'object' ? remoteObj.deletedChiefAccounts : {}),
                ...(localObj.deletedChiefAccounts && typeof localObj.deletedChiefAccounts === 'object' ? localObj.deletedChiefAccounts : {})
            };
            const delPresets = {
                ...(remoteObj.deletedPresetChiefs && typeof remoteObj.deletedPresetChiefs === 'object' ? remoteObj.deletedPresetChiefs : {}),
                ...(localObj.deletedPresetChiefs && typeof localObj.deletedPresetChiefs === 'object' ? localObj.deletedPresetChiefs : {})
            };
            const delDates = {
                ...(remoteObj.deletedBattues && typeof remoteObj.deletedBattues === 'object' ? remoteObj.deletedBattues : {}),
                ...(localObj.deletedBattues && typeof localObj.deletedBattues === 'object' ? localObj.deletedBattues : {})
            };
            const delSess = {
                ...(remoteObj.deletedBattueSessions && typeof remoteObj.deletedBattueSessions === 'object' ? remoteObj.deletedBattueSessions : {}),
                ...(localObj.deletedBattueSessions && typeof localObj.deletedBattueSessions === 'object' ? localObj.deletedBattueSessions : {})
            };
            const delKillIds = {
                ...(remoteObj.deletedKillIds && typeof remoteObj.deletedKillIds === 'object' ? remoteObj.deletedKillIds : {}),
                ...(localObj.deletedKillIds && typeof localObj.deletedKillIds === 'object' ? localObj.deletedKillIds : {})
            };
            const delHunterIds = {
                ...(remoteObj.deletedHunterIds && typeof remoteObj.deletedHunterIds === 'object' ? remoteObj.deletedHunterIds : {}),
                ...(localObj.deletedHunterIds && typeof localObj.deletedHunterIds === 'object' ? localObj.deletedHunterIds : {})
            };

            const alertMap = new Map();
            [...(Array.isArray(remoteObj.hunterAlerts) ? remoteObj.hunterAlerts : []), ...(Array.isArray(localObj.hunterAlerts) ? localObj.hunterAlerts : [])].forEach(a => {
                if (a && a.id) alertMap.set(String(a.id), a);
            });

            const archMap = new Map();
            [...(Array.isArray(remoteObj.seasonArchives) ? remoteObj.seasonArchives : []), ...(Array.isArray(localObj.seasonArchives) ? localObj.seasonArchives : [])].forEach(ar => {
                if (ar && ar.seasonLabel) archMap.set(String(ar.seasonLabel), ar);
            });

            const mergedKills = mergeKillsLists(localObj.kills, remoteObj.kills, delDates, delKillIds);
            const lTs = Number(localObj.updatedAt || 0);
            const rTs = Number(remoteObj.updatedAt || 0);
            const chosenBoarSource = (rTs > lTs && remoteObj && remoteObj.boarSeasonTotal !== undefined)
                ? Number(remoteObj.boarSeasonTotal) || 0
                : Number(localObj.boarSeasonTotal) || 0;
            const mergedBoarSeasonTotal = Math.max(0, chosenBoarSource);

            const safeLocalRoot = {};
            if (localObj && typeof localObj === 'object') {
                Object.entries(localObj).forEach(([k, v]) => {
                    if (v === undefined || v === null) return;
                    if (typeof v === 'string' && v.trim() === '' && remoteObj && typeof remoteObj[k] === 'string' && remoteObj[k].trim() !== '') {
                        return;
                    }
                    safeLocalRoot[k] = v;
                });
            }
            return {
                ...remoteObj,
                ...safeLocalRoot,
                deletedChiefAccounts: delChiefs,
                deletedPresetChiefs: delPresets,
                deletedBattues: delDates,
                deletedBattueSessions: delSess,
                deletedKillIds: delKillIds,
                postes: (() => {
                    const pMap = new Map();
                    const rPosts = Array.isArray(remoteObj.postes) ? remoteObj.postes.filter(Boolean) : [];
                    const lPosts = Array.isArray(localObj.postes) ? localObj.postes.filter(Boolean) : [];
                    if (lTs > 0 && lTs >= rTs) {
                        rPosts.forEach(p => { if (p && p.id) pMap.set(String(p.id), p); });
                        lPosts.forEach(p => { if (p && p.id) pMap.set(String(p.id), p); });
                    } else {
                        lPosts.forEach(p => { if (p && p.id) pMap.set(String(p.id), p); });
                        rPosts.forEach(p => { if (p && p.id) pMap.set(String(p.id), p); });
                    }
                    return Array.from(pMap.values());
                })(),
                zones: (() => {
                    const zMap = new Map();
                    const delZones = {
                        ...(remoteObj.deletedZoneIds && typeof remoteObj.deletedZoneIds === 'object' ? remoteObj.deletedZoneIds : {}),
                        ...(localObj.deletedZoneIds && typeof localObj.deletedZoneIds === 'object' ? localObj.deletedZoneIds : {})
                    };
                    const rZones = Array.isArray(remoteObj.zones) ? remoteObj.zones.filter(z => z && z.id && !delZones[String(z.id)]) : [];
                    const lZones = Array.isArray(localObj.zones) ? localObj.zones.filter(z => z && z.id && !delZones[String(z.id)]) : [];
                    if (lTs > 0 && lTs >= rTs) {
                        rZones.forEach(z => zMap.set(String(z.id), z));
                        lZones.forEach(z => zMap.set(String(z.id), z));
                    } else {
                        lZones.forEach(z => zMap.set(String(z.id), z));
                        rZones.forEach(z => zMap.set(String(z.id), z));
                    }
                    return Array.from(zMap.values());
                })(),
                tags: Array.isArray(localObj.tags) && localObj.tags.length ? localObj.tags.filter(Boolean) : (Array.isArray(remoteObj.tags) ? remoteObj.tags.filter(Boolean) : []),
                deletedHunterIds: delHunterIds,
                hunters: mergeHuntersLists(localObj.hunters, remoteObj.hunters, delChiefs, delHunterIds),
                kills: mergedKills,
                boarSeasonTotal: mergedBoarSeasonTotal,
                battues: mergeBattuesObjects(localObj.battues, remoteObj.battues, delDates, delSess),
                hunterAlerts: Array.from(alertMap.values()).slice(0, 50),
                hunterNotifications: mergeNotificationsMap(localObj.hunterNotifications, remoteObj.hunterNotifications),
                seasonArchives: Array.from(archMap.values()),
                mossetPts: Array.isArray(localObj.mossetPts) && localObj.mossetPts.length >= 3 ? localObj.mossetPts : (Array.isArray(remoteObj.mossetPts) && remoteObj.mossetPts.length >= 3 ? remoteObj.mossetPts : MOS.map(p => [...p]))
            };
        }

        const ALL_SHARED_FB_KEYS = [
            'hunters', 'battues', 'zones', 'postes', 'tags', 'kills',
            'hunterAlerts', 'hunterNotifications', 'boarSeasonTotal',
            'seasonArchives', 'avisAcca', 'defaultConsigneText',
            'name', 'departement', 'commune', 'weatherCityLabel',
            'weatherLat', 'weatherLng', 'weatherElevation', 'meteoFranceUrl',
            'seasonLabel', 'season', 'seasonEnd', 'mossetPts',
            'deletedChiefAccounts', 'deletedPresetChiefs', 'deletedBattues',
            'deletedBattueSessions', 'deletedKillIds', 'deletedHunterIds',
            'chiefPresetOverrides', 'gibierSources', 'localChasse', 'pois', 'huntersMasques', 'comJour', 'communesSup', 'promeneurs', 'iaSavoir', 'persos', 'boarReport'
        ];

        const HUNTER_SAFE_FB_KEYS = ['hunterNotifications'];

        function pushAllSharedStateToFirebase(keys = ALL_SHARED_FB_KEYS) {
            try {
                persistLocalStateNow();
                if (typeof snapshotCurrentCommuneToVault === 'function') {
                    snapshotCurrentCommuneToVault(true);
                }
                if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
                if (!fbRef || typeof fbRef.update !== 'function') return;
                const canWriteChiefState = (typeof isChiefAuthenticated === 'function') ? isChiefAuthenticated() : false;
                const requestedKeys = Array.isArray(keys) && keys.length ? keys : ALL_SHARED_FB_KEYS;
                const targetKeys = canWriteChiefState
                    ? requestedKeys
                    : requestedKeys.filter(k => HUNTER_SAFE_FB_KEYS.includes(k));
                if (!targetKeys.length) return;
                const nowPush = Date.now();
                s.updatedAt = nowPush;
                _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, nowPush + 12000);
                if (canWriteChiefState && typeof fbRef.transaction === 'function') {
                    const snapLocal = JSON.parse(JSON.stringify(s));
                    snapLocal.updatedAt = nowPush;
                    fbRef.transaction(remoteCurrent => {
                        if (!remoteCurrent || typeof remoteCurrent !== 'object') {
                            return snapLocal;
                        }
                        const merged = buildMergedStatePayload(snapLocal, remoteCurrent);
                        merged.updatedAt = Date.now();
                        return merged;
                    }, undefined, false).catch(() => {});
                    return;
                }
                const updates = { updatedAt: s.updatedAt };
                targetKeys.forEach(k => {
                    if (k && k in s && s[k] !== undefined) {
                        updates[k] = s[k];
                    }
                });
                fbRef.update(updates).catch(() => {});
            } catch (e) {}
        }

        function pushSharedChiefSliceNow(keys = ALL_SHARED_FB_KEYS) {
            pushAllSharedStateToFirebase(keys);
        }

        function saveState(opts = {}) {
            const immediate = Boolean(opts && opts.immediate);
            const hhmm = new Date().toTimeString().slice(0, 5);
            const nowTs = Date.now();
            s.updatedAt = nowTs;
            _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, nowTs + 12000);
            window._lastSyncStatus = `Enregistré localement à ${hhmm}`;

            if (_localSaveTimer) { clearTimeout(_localSaveTimer); _localSaveTimer = null; }
            persistLocalStateNow();
            if (typeof snapshotCurrentCommuneToVault === 'function') {
                snapshotCurrentCommuneToVault(true);
            }

            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                enqueueOfflineAction('Modification terrain');
                window._lastSyncStatus = `Zone blanche · Hors-ligne (${hhmm})`;
                return Promise.resolve(false);
            }
            const canWriteChiefState = (typeof isChiefAuthenticated === 'function') ? isChiefAuthenticated() : false;
            if (!canWriteChiefState) {
                window._lastSyncStatus = `Enregistré localement à ${hhmm}`;
                return Promise.resolve(true);
            }
            const pushFb = () => {
                persistLocalStateNow();
                const localSnapshotAtPush = JSON.parse(JSON.stringify(s));
                const pushTs = Date.now();
                localSnapshotAtPush.updatedAt = pushTs;
                _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, pushTs + 12000);

                const runTx = () => fbRef.transaction(remoteCurrent => {
                    if (!remoteCurrent || typeof remoteCurrent !== 'object') {
                        return localSnapshotAtPush;
                    }
                    const merged = buildMergedStatePayload(localSnapshotAtPush, remoteCurrent);
                    merged.updatedAt = Date.now();
                    return merged;
                }, undefined, false).then(res => {
                    const doneTs = Date.now();
                    _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, doneTs + 12000);
                    if (res && res.committed && res.snapshot) {
                        const val = res.snapshot.val();
                        if (val && typeof val === 'object') {
                            s = buildMergedStatePayload(s, val);
                            persistLocalStateNow();
                        }
                    }
                    window._offlineQueue = [];
                    persistOfflineQueue();
                    window._lastSyncStatus = `Synchronisé (${new Date().toTimeString().slice(0, 5)})`;
                    return true;
                });

                return runTx().catch(() => {
                    pushAllSharedStateToFirebase(ALL_SHARED_FB_KEYS);
                    return fbRef.update({ ...localSnapshotAtPush, updatedAt: Date.now() }).then(() => {
                        window._offlineQueue = [];
                        persistOfflineQueue();
                        window._lastSyncStatus = `Synchronisé (${new Date().toTimeString().slice(0, 5)})`;
                        return true;
                    }).catch(() => {
                        enqueueOfflineAction('En attente réseau');
                        window._lastSyncStatus = `Local · En attente réseau (${new Date().toTimeString().slice(0, 5)})`;
                        return false;
                    });
                });
            };
            if (immediate) {
                if (_fbSyncTimer) { clearTimeout(_fbSyncTimer); _fbSyncTimer = null; }
                return pushFb();
            } else {
                if (_fbSyncTimer) clearTimeout(_fbSyncTimer);
                return new Promise(resolve => {
                    _fbSyncTimer = setTimeout(() => {
                        _fbSyncTimer = null;
                        pushFb().then(resolve);
                    }, 80);
                });
            }
        }


        if (typeof window !== 'undefined') {
            const flushPendingSyncOnLeave = () => {
                try { if (typeof persistLocalStateNow === 'function') persistLocalStateNow(); } catch (e) {}
                try { if (typeof syncNow === 'function') syncNow(); } catch (e) {}
            };
            window.addEventListener('pagehide', () => {
            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
            if (loggedHunterId && typeof getCurrentHunter === 'function') {
                const curH = getCurrentHunter();
                if (curH && typeof persistHunterSession === 'function') persistHunterSession(curH);
            }
            flushPendingSyncOnLeave();
        });
            window.addEventListener('beforeunload', flushPendingSyncOnLeave);
            let _lastWakeSyncAt = 0;
            const handleAppWakeOrOpen = (reason = 'wake') => {
                if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
                if (reason !== 'online' && (Date.now() - _lastWakeSyncAt) < 10000) return;
                _lastWakeSyncAt = Date.now();
                if (typeof checkRemoteHtmlBuildAndAutoReload === 'function') {
                    checkRemoteHtmlBuildAndAutoReload(false).then(reloading => {
                        if (!reloading && typeof silentSyncAllFromServer === 'function') {
                            silentSyncAllFromServer(reason);
                        }
                    }).catch(() => {
                        if (typeof silentSyncAllFromServer === 'function') silentSyncAllFromServer(reason);
                    });
                } else if (typeof silentSyncAllFromServer === 'function') {
                    silentSyncAllFromServer(reason);
                }
            };
            window.addEventListener('pageshow', (evt) => {
                handleAppWakeOrOpen(evt && evt.persisted ? 'pageshow_bfcache' : 'pageshow');
            });
            window.addEventListener('focus', () => handleAppWakeOrOpen('focus'));
            window.addEventListener('online', () => handleAppWakeOrOpen('online'));
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') {
                    flushPendingSyncOnLeave();
                } else if (document.visibilityState === 'visible') {
                    handleAppWakeOrOpen('visibility_visible');
                }
            });
        }

        const isUserEditingChiefForm = () => {
            try {
                const ae = document.activeElement;
                return Boolean(ae && ae.closest && ae.closest('#v-chef') && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT'));
            } catch (e) {
                return false;
            }
        };

        fbRef.child('hunters').on('value', snap => {
            if (Date.now() < _suppressRemoteEchoUntil) return;
            const remoteHunters = snap.val();
            if (Array.isArray(remoteHunters)) {
                const delH = s.deletedHunterIds || {};
                s.hunters = mergeHuntersLists(s.hunters, remoteHunters, s.deletedChiefAccounts || {}, delH)
                    .filter(h => h && h.id && !delH[String(h.id)]);
                persistLocalStateNow();
                renderLoginSelect();
                if (!isUserEditingChiefForm()) {
                    renderAll();
                    if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render && tab === 'chef') {
                        ChiefConsole.render();
                    }
                }
            }
        });

        fbRef.child('battues').on('value', snap => {
            if (Date.now() < _suppressRemoteEchoUntil) return;
            const remoteBattues = snap.val();
            if (remoteBattues && typeof remoteBattues === 'object') {
                s.battues = mergeBattuesObjects(s.battues, remoteBattues, s.deletedBattues || {}, s.deletedBattueSessions || {});
                if (s.deletedBattues && typeof s.deletedBattues === 'object') {
                    Object.keys(s.deletedBattues).forEach(delD => {
                        if (s.deletedBattues[delD] && s.battues && delD in s.battues) delete s.battues[delD];
                    });
                }
                if (!isChiefAuthenticated() && !window._manualSessionOverride) {
                    const remoteDayRec = remoteBattues[D];
                    const remActiveSn = remoteDayRec && (remoteDayRec.activeSession === '1' || remoteDayRec.activeSession === '2')
                        ? remoteDayRec.activeSession
                        : '';
                    if (remActiveSn && SESS !== remActiveSn && !(D === toIsoLocal(new Date()) && getTimeBasedSession(new Date()) === '2' && remActiveSn === '1')) {
                        SESS = remActiveSn;
                    }
                }
                persistLocalStateNow();
                syncMapLayers();
                if (!isUserEditingChiefForm()) {
                    renderAll();
                    if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render && tab === 'chef') {
                        ChiefConsole.render();
                    }
                }
            }
        });

        ['zones', 'postes', 'tags', 'kills', 'hunterAlerts', 'hunterNotifications', 'boarSeasonTotal', 'seasonArchives', 'avisAcca', 'defaultConsigneText'].forEach(nodeKey => {
            fbRef.child(nodeKey).on('value', snap => {
                if (Date.now() < _suppressRemoteEchoUntil) return;
                const val = snap.val();
                if (val === null || val === undefined) return;
                if (nodeKey === 'zones' && Array.isArray(val)) {
                    const delZ = s.deletedZoneIds || {};
                    const zMap = new Map();
                    (Array.isArray(s.zones) ? s.zones : []).forEach(z => { if (z && z.id && !delZ[String(z.id)]) zMap.set(String(z.id), z); });
                    val.forEach(z => { if (z && z.id && !delZ[String(z.id)]) zMap.set(String(z.id), z); });
                    const mergedZ = Array.from(zMap.values());
                    if (mergedZ.length) s.zones = mergedZ;
                } else if (nodeKey === 'postes' && Array.isArray(val)) {
                    const pMap = new Map();
                    (Array.isArray(s.postes) ? s.postes : []).forEach(p => { if (p && p.id) pMap.set(String(p.id), p); });
                    val.forEach(p => { if (p && p.id) pMap.set(String(p.id), p); });
                    const mergedP = Array.from(pMap.values());
                    if (mergedP.length) s.postes = mergedP;
                } else if (nodeKey === 'tags' && Array.isArray(val)) {
                    const cleanT = val.filter(Boolean);
                    if (cleanT.length || !Array.isArray(s.tags) || !s.tags.length) s.tags = cleanT;
                } else if (nodeKey === 'kills' && Array.isArray(val)) {
                    const delK = s.deletedKillIds || {};
                    const delD = s.deletedBattues || {};
                    const cleanRemote = val.filter(k => k && k.id && !delK[String(k.id)] && !(k.date && delD[String(k.date)]));
                    s.kills = mergeKillsLists(cleanRemote, s.kills, delD, delK).map(item => {
                        const remMatch = cleanRemote.find(rk => rk && String(rk.id) === String(item.id));
                        if (remMatch && typeof remMatch.validated === 'boolean') {
                            return {
                                ...item,
                                validated: remMatch.validated,
                                validatedAt: remMatch.validated ? (remMatch.validatedAt || item.validatedAt || '') : '',
                                validatedBy: remMatch.validated ? (remMatch.validatedBy || item.validatedBy || '') : ''
                            };
                        }
                        return item;
                    });
                } else if (nodeKey === 'hunterAlerts' && Array.isArray(val)) {
                    const mMap = new Map();
                    [...val, ...(Array.isArray(s.hunterAlerts) ? s.hunterAlerts : [])].forEach(a => {
                        if (a && a.id) mMap.set(String(a.id), a);
                    });
                    s.hunterAlerts = Array.from(mMap.values()).slice(0, 50);
                } else if (nodeKey === 'hunterNotifications' && typeof val === 'object') {
                    s.hunterNotifications = mergeNotificationsMap(val, s.hunterNotifications);
                } else if (nodeKey === 'boarSeasonTotal') {
                    const nextBoar = Math.max(0, Number(val) || 0);
                    s.boarSeasonTotal = nextBoar;
                    s.boarManualOverride = nextBoar;
                    _hunterViewsDirty = true;
                } else if (nodeKey === 'seasonArchives' && Array.isArray(val)) {
                    const aMap = new Map();
                    [...val, ...(Array.isArray(s.seasonArchives) ? s.seasonArchives : [])].forEach(ar => {
                        if (ar && ar.seasonLabel) aMap.set(String(ar.seasonLabel), ar);
                    });
                    s.seasonArchives = Array.from(aMap.values());
                } else if (nodeKey === 'avisAcca' && typeof val === 'string') {
                    if (val.trim() !== '' || !String(s.avisAcca || '').trim()) s.avisAcca = val;
                } else if (nodeKey === 'defaultConsigneText' && typeof val === 'string') {
                    if (val.trim() !== '' || !String(s.defaultConsigneText || '').trim()) s.defaultConsigneText = val;
                }
                persistLocalStateNow();
                syncMapLayers();
                if (!isUserEditingChiefForm()) {
                    if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render && tab === 'chef') {
                        ChiefConsole.render();
                    } else {
                        renderAll();
                    }
                }
            });
        });
