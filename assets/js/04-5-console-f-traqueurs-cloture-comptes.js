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
                    postsAssigned.push(`${pObj ? pObj.numero + (V2.altTxt ? V2.altTxt(pObj) : '') : 'Poste'} : ${hObj ? hn(hObj) : 'Chasseur'}`);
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
                    validationSaison: nextValid, renouv: '',
                    role: nextRole
                };
                if (nextPin && nextPin !== getHunterPin(curH)) {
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

            function champsDeLaSeance() { const se = $('c-secteur') && $('c-secteur').dataset.seance; return !se || se === `${D}_${SESS}`; }

            function syncCarnetDraftInputsToSession(targetObj = null, stampTs = null) {
                const obj = targetObj || (typeof sess === 'function' ? sess() : null);
                if (!obj) return;
                const ts = Number(stampTs) || Date.now();
                if (!champsDeLaSeance()) return; /* V 1.105 : le carnet à l'écran est celui de l'autre demi-journée : ses champs (zone, heures, clôture) ne vont pas dans celle-ci */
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

            function addZoneTrackerFromPresent(customLabel = '', hidDirect = '') {
                const obj = sess();
                syncCarnetDraftInputsToSession(obj);
                const hid = String(hidDirect || $('c-zone-tracker-sel')?.value || '').trim(); /* v496 : choisi directement dans le local */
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
                            <button type="button" onclick="closeModal();window._selectedMovableTrackerId='${E(tr.id)}';syncMapLayers();if(typeof V2!=='undefined'&&V2.toast)V2.toast('✋ Glissez maintenant le traqueur au doigt sur la carte')" class="btn btn-accent text-xs py-2 px-3 w-full">✋ Déplacer sur la carte</button>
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
                const lu = id => (champsDeLaSeance() && $(id) ? ($(id).value || '').trim() : '');
                obj.heureDebutTraque = lu('c-hdeb') || obj.heureDebutTraque || '';
                obj.heureFinTraque = lu('c-hfin') || obj.heureFinTraque || nowTime;
                obj.heureCloture = lu('c-hclot') || nowTime;
                obj._clotAt = Date.now();
                obj._carnetDraftUpdatedAt = obj._clotAt;
                obj.signalRetire = true;
                if (!obj.chefBattue && lu('c-chef')) obj.chefBattue = lu('c-chef');
                if (!obj.secretaireBattue && lu('c-sec')) obj.secretaireBattue = lu('c-sec');
                if (lu('c-cons')) obj.consignes = lu('c-cons');
                obj.savedAt = `${fd(D)} à ${nowTime}`;
                obj.published = true;
                bannerMsg = `Battue ${SESS === '2' ? 'de l’après-midi' : 'du matin'} clôturée à ${obj.heureCloture} (panneaux marqués retirés).`;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof pushSharedChiefSliceNow === 'function') pushSharedChiefSliceNow(['battues', 'hunters', 'kills']);
                saveState({ immediate: true });
                syncMapLayers();
                renderAll();
                render();
            }

            /* V 1.105 : rouvrir une battue clôturée trop tôt ou par erreur ; rien d'autre ne change */
            function reopenBattueSession(sn = SESS) {
                const obj = s.battues && s.battues[D] && s.battues[D].sessions && s.battues[D].sessions[sn];
                if (!obj) return;
                obj.heureCloture = '';
                obj.signalRetire = false;
                obj._rouvertAt = Date.now();
                obj._carnetDraftUpdatedAt = obj._rouvertAt;
                if (champsDeLaSeance() && String(sn) === String(SESS)) { if ($('c-hclot')) $('c-hclot').value = ''; if ($('c-sret')) $('c-sret').checked = false; }
                bannerMsg = `Battue ${String(sn) === '2' ? 'de l’après-midi' : 'du matin'} rouverte.`;
                if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                if (typeof pushSharedChiefSliceNow === 'function') pushSharedChiefSliceNow(['battues']);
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
                target.tp = sourceSess.tp || ''; target._tpAt = Date.now();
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
                if (nextPin && nextPin !== getHunterPin(curH)) {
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
                closeBattueSessionNow, reopenBattueSession, setZonePlan,
                syncCarnetDraftInputsToSession, addZoneTrackerFromPresent, removeTrackerFromSession,
                toggleEditTeamHunter, saveTeamHunterEdit,
                toggleHistoSummary, deleteHistoSession, toggleCarnetOnlyFreePosts, toggleCarnetEmargement,
                setTab, setTabSilent, changeZoneColor: chiefChangeZoneColor, setHunterAbsent, especePick, especeReste, especeReunir, especeNom, addSpeciesQuota, delSpeciesQuota,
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
