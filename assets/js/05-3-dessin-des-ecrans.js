        // v382 : un écran caché n'est pas redessiné (il le sera quand on l'ouvre), et un écran identique n'est pas refait
        function rPut(el, html) {
            if (!el) return;
            html = String(html == null ? '' : html);
            if (el.__h === html) return;
            if (el.__h !== undefined) {
                for (let x = el; x && x !== document.body; x = x.parentElement) if (x.classList && x.classList.contains('hidden')) { el.__h = null; return; }
            }
            el.innerHTML = html; el.__h = html;
        }
        function renderAll() {
            applyVisualPreferences();
            updateLoginVisibility();
            const me = getCurrentHunter();
            updateCollectiveAndNotifUi(me);
            const sd = getSessionData(D, SESS);
            if ($('ttl')) $('ttl').textContent = getHeaderCommuneName().toUpperCase();
            if ($('dt')) $('dt').value = D;
            try { V2.dtLbl(); } catch (e) {}
            const chefHdrTop = getActiveChefHeaderLabel(me, sd);
            const whoTxtTop = me ? `${hn(me)} · ` : '';
            if ($('sub-info')) $('sub-info').textContent = V2hdr(me, chefHdrTop);

            if (tab === 'chef') {
                _hunterViewsDirty = true;
                _mapLayersDirty = true;
                updateChefBottomNav();
                renderChiefConsole();
                return;
            }
            _hunterViewsDirty = false;
            const zObj = (s.zones || []).find(x => String(x.id) === String(sd.zoneId));
            const hasZoneDefined = Boolean(zObj || (sd.secteur && sd.secteur.trim()));
            const zoneLabel = zObj ? zObj.nom : (sd.secteur || 'Zone non définie');
            const safetyText = sd.consignes || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste';
            const accaText = (sd.avisAcca && sd.avisAcca.trim()) || (s.avisAcca && s.avisAcca.trim()) || 'Consignes et avis de l’ACCA à respecter (règlement intérieur de battue, jours autorisés mercredis, samedis, dimanches et jours fériés, marquage/bagues et compte rendu au chef de battue).';
            const myPost = me ? getMyTodayPost(me.id, sd) : null;
            const isTrackerToday = me ? (sd.trackers || []).some(t => String(t.hunterId) === String(me.id)) : false;
            const dayInfo = getHuntDayInfo(D);
            const ack = me ? getSafetyAckState(D, SESS, me.id) : null;
            const isMePresent = me ? isHunterPresentForDate(me, D, SESS) : false;
            /* v520 : accueil du chasseur. La battue est « prête » quand le chef l'a publiée et a donné des postes */
            const batPrete = Boolean(sd.hasExplicitRecord && (Object.values(sd.as || {}).some(Boolean) || (sd.trackers || []).length));
            const ackVieux = Boolean(ack && typeof V2 !== 'undefined' && V2.ackVieux && V2.ackVieux(ack, safetyText));

            $('ttl').textContent = getHeaderCommuneName().toUpperCase();
            $('dt').value = D;

            const chefHdr = getActiveChefHeaderLabel(me, sd);
            const whoTxt = me ? `${hn(me)} · ` : '';
            $('sub-info').textContent = V2hdr(me, chefHdr);
            if ($('map-zone-lbl')) $('map-zone-lbl').textContent = zoneLabel;
            if ($('map-safety-txt')) $('map-safety-txt').textContent = safetyText;

            const zSel = $('map-zone-sel');
            if (zSel) {
                zSel.innerHTML = `<option value="">— Toutes zones —</option>` + zonesChoix().map(z => `<option value="${E(z.id)}" ${String(z.id) === String(selectedZoneFilter) ? 'selected' : ''}>${E(z.nom)}</option>`).join('');
            }

            const assignedCount = Object.keys(sd.as || {}).filter(pid => (sd.as || {})[pid]).length;
            const presentCount = (s.hunters || []).filter(h => isHunterPresentForDate(h, D, SESS)).length;
            const trackersNames = (sd.trackers || []).map(t => hn((s.hunters || []).find(h => String(h.id) === String(t.hunterId))) || 'Traqueur');
            const seasonKillsAll = (s.kills || []).filter(k => k && k.date >= (s.season || '1900-01-01') && k.date <= (s.seasonEnd || '2999-12-31'));
            const boarCount = Number(s.boarSeasonTotal) || seasonKillsAll.filter(k => k.sp === 'Sanglier').length;
            const ringCount = seasonKillsAll.filter(k => k.sp && k.sp !== 'Sanglier').length;
            const chiefPhone = getChiefPhone();
            const upcomingDays = getUpcomingHuntDays(D, 5);
            const seasonBattues = getSeasonBattuesList();

            const tagsSummary = Array.isArray(s.tags) && s.tags.length
                ? V2.bagLignes(seasonKillsAll)
                : '';

            // 1. ACCUEIL PAR RUBRIQUES & SOUS-PARTIES
            const activeTrackersList = Array.isArray(sd.trackers) ? sd.trackers : [];
            const panStatusLabel = sd.signalRetire ? 'Panneaux retirés' : (sd.signalPose ? 'Panneaux posés' : 'Signalisation à vérifier');
            const chiefNameDisplay = sd.chefBattue || (s.hunters || []).find(h => stripAccents(h.role || '').includes('chef'))?.prenom || 'Chef de battue';
            const chefNameFull = sd.chefBattue || hn((s.hunters || []).find(h => stripAccents(h.role || '').includes('chef'))) || 'Non renseigné';
            const todaySessionKills = (s.kills || []).filter(k => k && k.date === D && ((k.session || '1') === SESS || (!k.session && SESS === '1')));
            const totalRemAcca = (s.tags || []).reduce((acc, t) => {
                const usedA = seasonKillsAll.filter(k => k && k.code === t.c && (k.src || 'A') !== 'O' && k.sp !== 'Sanglier').length;
                return acc + Math.max(0, (Number(t.q) || 0) - usedA);
            }, 0);
            const totalRemOnf = (s.tags || []).reduce((acc, t) => {
                const usedO = seasonKillsAll.filter(k => k && k.code === t.c && k.src === 'O' && k.sp !== 'Sanglier').length;
                return acc + Math.max(0, (Number(t.o) || 0) - usedO);
            }, 0);

            const todayKillsList = (s.kills || []).filter(k => k && k.date === D && ((k.session || '1') === SESS || (!k.session && SESS === '1')));
            const trackersList = Array.isArray(sd.trackers) ? sd.trackers : [];
            const panLabel = sd.signalRetire ? 'Panneaux retirés' : (sd.signalPose ? 'Panneaux posés' : 'Panneaux à vérifier');
            const chiefDisplay = sd.chefBattue || hn((s.hunters || []).find(h => stripAccents(h.role || '').includes('chef'))) || 'Non renseigné';
            const remAccaTotal = (s.tags || []).reduce((acc, t) => {
                const uA = seasonKillsAll.filter(k => k && k.code === t.c && (k.src || 'A') !== 'O' && k.sp !== 'Sanglier').length;
                return acc + Math.max(0, (Number(t.q) || 0) - uA);
            }, 0);
            const remOnfTotal = (s.tags || []).reduce((acc, t) => {
                const uO = seasonKillsAll.filter(k => k && k.code === t.c && k.src === 'O' && k.sp !== 'Sanglier').length;
                return acc + Math.max(0, (Number(t.o) || 0) - uO);
            }, 0);
            const isChefNow = isChiefAuthenticated();

            const secLabelDisplay = sd.secretaireBattue ? String(sd.secretaireBattue).trim() : '';
            const hDebDisplay = sd.heureDebutTraque || '';
            const hFinDisplay = sd.heureFinTraque || '';
            const hClotDisplay = sd.heureCloture || '';
            const horairesParts = [
                hDebDisplay ? `Début traque : <b>${E(hDebDisplay)}</b>` : '',
                hFinDisplay ? `Fin traque : <b>${E(hFinDisplay)}</b>` : '',
                hClotDisplay ? `Clôture : <b>${E(hClotDisplay)}</b>` : ''
            ].filter(Boolean);
            const sigNotesDisplay = (sd.signalNotes || '').trim();
            const myPostLabel = myPost
                ? `${myPost.numero}${myPost.nom ? ' – ' + myPost.nom.trim() : ''}${typeof V2 !== 'undefined' && V2.altTxt ? V2.altTxt(myPost) : ''}${(() => { const t = myPost.ligneId && V2.lgTrouve && V2.lgTrouve(myPost.ligneId); return t ? ' · ' + t.l.nom + (V2.lgChefDe(t.l.id) && me && String(V2.lgChefDe(t.l.id).id) === String(me.id) ? ' (chef de ligne)' : '') : ''; })()}`
                : (isTrackerToday ? 'Traqueur' : 'Non encore attribué');

            const commTeamList = (s.hunters || [])
                .filter(h => h && isHunterOnActiveCommune(h) && !(h.isGuest === true || String(h.id || '').startsWith('inv_')))
                .slice()
                .sort((a, b) => hn(a).localeCompare(hn(b), 'fr', { sensitivity: 'base' }));
            window._hunterCommTeamCache = commTeamList.map(h => ({
                nom: hn(h) || 'Membre',
                tel: String(h.telephone || '').trim()
            }));

            const chiefNameFull = (sd && sd.chefBattue && String(sd.chefBattue).trim()) ? String(sd.chefBattue).trim() : 'Non renseigné';
            const unassignedPostsCount = Math.max(0, (s.postes || []).length - assignedCount);
            const isOnlineNow = (typeof navigator === 'undefined') ? true : (navigator.onLine !== false);
            const offlinePendingLen = Array.isArray(window._offlineQueue) ? window._offlineQueue.length : 0;
            const myTodayKills = me ? todayKillsList.filter(k => String(k.hunterId || '') === String(me.id)) : [];
            const offlinePillHtml = !isOnlineNow
                ? `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-[#9a470e] border border-amber-400 text-[10.5px] font-extrabold">📴 Zone blanche · Hors-ligne (${offlinePendingLen} en attente)</span>`
                : (offlinePendingLen > 0
                    ? `<button type="button" onclick="flushOfflineQueueNow(true)" class="px-2.5 py-1 rounded-full bg-amber-100 text-[#9a470e] border border-amber-400 text-[10.5px] font-extrabold cursor-pointer">🔄 ${offlinePendingLen} en attente · Synchroniser</button>`
                    : '');

            const dayParticipantsHtml = (() => {
                const postedMap = (sd && sd.as && typeof sd.as === 'object') ? sd.as : {};
                const postedIds = new Set(Object.values(postedMap).map(String).filter(Boolean));
                const trackerIds = new Set((Array.isArray(sd && sd.trackers) ? sd.trackers : []).map(t => String(t && t.hunterId || '')).filter(Boolean));
                const list = (s.hunters || []).filter(h => {
                    if (!h || !h.id) return false;
                    const hid = String(h.id);
                    return isHunterPresentForDate(h, D, SESS) || postedIds.has(hid) || trackerIds.has(hid);
                });
                if (!list.length) {
                    return `<div class="text-[11px] text-slate-500">Aucun chasseur ou invité encore enregistré pour cette séance.</div>`;
                }
                const isGuestItem = h => Boolean(h.isGuest === true || String(h.id || '').startsWith('inv_') || stripAccents(h.role || '').includes('invite'));
                const regularCount = list.filter(h => !isGuestItem(h)).length;
                const guestCount = list.filter(h => isGuestItem(h)).length;
                return `
                    <div class="space-y-1.5">
                        <div class="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                            <span class="font-extrabold text-[#153b2e]">👥 Participants de la battue (${list.length})</span>
                            <span class="font-bold text-slate-600">${regularCount} chasseur(s) · <span class="text-[#7e22ce] font-extrabold">${guestCount} invité(s)</span></span>
                        </div>
                        <div class="flex flex-wrap gap-1.5">
                            ${list.map(h => {
                                const guest = isGuestItem(h);
                                const hId = String(h.id);
                                const pEntry = Object.entries(postedMap).find(([, v]) => String(v) === hId);
                                const pObj = pEntry ? (s.postes || []).find(p => String(p.id) === String(pEntry[0])) : null;
                                const roleTag = pObj ? ` · ${pObj.numero}` : (trackerIds.has(hId) ? ' · Traqueur' : '');
                                if (guest) {
                                    return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-100 text-[#6b21a8] border border-purple-300 text-[11px] font-extrabold">🎟 Invité · ${E(hn(h) || 'Invité')}${E(roleTag)}</span>`;
                                }
                                if (trackerIds.has(hId)) {
                                    const trItem = (Array.isArray(sd && sd.trackers) ? sd.trackers : []).find(t => String(t && t.hunterId) === hId);
                                    const radTag = trItem && trItem.radius ? ` · ${E(trItem.radius)} m` : '';
                                    return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 text-[#1e40af] border border-blue-300 text-[11px] font-extrabold">🐕 Traqueur · ${E(hn(h) || 'Traqueur')}${radTag}</span>`;
                                }
                                return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-[#153b2e] border border-emerald-200 text-[11px] font-bold">🎯 ${E(hn(h) || 'Chasseur')}${E(roleTag)}</span>`;
                            }).join('')}
                        </div>
                    </div>
                `;
            })();

            /* v525 : nouvelle présentation. L'accueil est dessiné par V2.npAccueil (09g) ; ici on prépare ce qu'il affiche. */
            const mbDetail = () => `
                    <div class="grid grid-cols-2 gap-1.5 text-xs">
                        <div class="p-2 rounded-xl bg-white border border-[#d9d1c1]">
                            <div class="text-[10px] font-bold text-slate-500 uppercase">📍 Mon poste</div>
                            <div class="font-extrabold text-[#b85d19] mt-0.5 leading-tight" style="overflow-wrap:anywhere">${E(myPostLabel)}</div>
                        </div>
                        <div class="p-2 rounded-xl bg-white border border-[#d9d1c1]">
                            <div class="text-[10px] font-bold text-slate-500 uppercase">🗺 Secteur / Zone</div>
                            <div class="font-extrabold text-[#153b2e] zone-nom mt-0.5">${E(zoneLabel)}</div>
                        </div>
                        <div class="p-2 rounded-xl bg-white border border-[#d9d1c1]">
                            <div class="text-[10px] font-bold text-slate-500 uppercase">✍ Émargement</div>
                            <div class="font-extrabold mt-0.5 ${ack ? 'text-[#153b2e]' : 'text-[#b91c1c]'}">${ack ? '✓ Validé' : '⏳ À signer'}</div>
                        </div>
                        <div class="p-2 rounded-xl bg-white border border-[#d9d1c1]">
                            <div class="text-[10px] font-bold text-slate-500 uppercase">📋 Chef de battue</div>
                            <div class="font-extrabold text-[#13251e] truncate mt-0.5">${E(chefNameFull)}${secLabelDisplay ? ` · Adj : ${E(secLabelDisplay)}` : ''}</div>
                        </div>
                        <div class="p-2 rounded-xl bg-white border border-[#d9d1c1] col-span-2">
                            <div class="text-[10px] font-bold text-slate-500 uppercase">🚧 Signalisation terrain</div>
                            <div class="font-extrabold text-[#13251e] mt-0.5">${E(panLabel)}${sigNotesDisplay ? ` — ${E(sigNotesDisplay)}` : ''}</div>
                        </div>
                    </div>
                    <div class="px-2.5 py-1.5 rounded-xl bg-[#f4f0e6]/80 border border-[#d9d1c1] text-[11px] text-[#13251e]">
                        <b>⏰ Horaires :</b> ${horairesParts.length ? horairesParts.join(' · ') : 'à confirmer'}
                    </div>
                    <div class="p-2.5 rounded-xl bg-white border border-[#d9d1c1]">
                        ${dayParticipantsHtml}
                    </div>
                    ${'' /* v407 : l'ancien mini-aperçu « traqueur » (vide, en doublon avec Repérage terrain) est retiré */}
            `;
            const rubriqueHtml = homeInteractiveMode === 'overview' ? '' : `
                        ${(homeInteractiveMode === 'battue' || homeInteractiveMode === 'bagues' || homeInteractiveMode === 'bagues_acca' || homeInteractiveMode === 'bagues_onf') ? (() => {
                            const hSrcList = gSources();
                            if (!hSrcList.length) return `<div class="sheet space-y-2"><div class="font-display font-extrabold text-base text-[#13251e]">Plan de chasse</div><div class="text-sm text-slate-600">Aucun plan de chasse pour l’instant.${isChefNow ? ' Crée d’abord tes statuts (ACCA, ONF, domaine privé…).' : ''}</div>${isChefNow ? '<button type="button" onclick="ChiefConsole.setTab(\'gibier\')" class="btn w-full py-2.5">Créer le plan de chasse</button>' : ''}</div>`;
                            let activeTab = homeInteractiveMode === 'bagues_onf' ? 'O' : homeInteractiveMode === 'bagues_acca' ? 'A' : gSrcId(window._hunterBaguesTab);
                            if (!hSrcList.some(x => x.id === activeTab)) activeTab = hSrcList[0].id;
                            const AP = gSrcPal(activeTab), activeNom = gSrcName(activeTab);
                            const rows = getHunterTagsBreakdown(activeTab);
                            const boarTotal = getHunterBoarSeasonTotal();
                            return `${gResteHtml()}
                            <div class="sheet-alt flex items-center justify-between gap-2 text-xs">
                                <span class="font-extrabold text-[#9a470e]">🐗 Sangliers prélevés (saison) <span class="px-2.5 py-0.5 rounded-xl bg-[#b85d19] text-white font-extrabold">${boarTotal}</span></span>
                                <button type="button" onclick="homeInteractiveMode='overview';renderAll()" class="btn btn-soft text-xs py-1 px-2.5">← Retour accueil</button>
                            </div>`;
                        })() : ''}

                        ${homeInteractiveMode === 'historique' ? (() => { if (!hunterHistDate && getHunterBattueHistoryRows().some(r => r.dateIso === D)) { hunterHistDate = D; hunterHistSess = SESS; } return gHistStatsHtml() + renderInteractiveBattueHistoryCard('overview'); })() : ''}

                        ${homeInteractiveMode === 'meteo' ? `
                            <div class="sheet space-y-2" style="border-top:4px solid #0284c7;border-color:#7dd3fc;background:linear-gradient(180deg,#ffffff 0%,#f0f9ff 100%)">
                                <div class="rubrique-hdr">
                                    <div class="font-display font-extrabold text-base text-[#13251e]">🌤️ Météo terrain · ${E(s.weatherCityLabel || communeDefaut())}</div>
                                    <button type="button" onclick="homeInteractiveMode='overview';renderAll()" class="btn btn-soft text-xs py-1 px-2.5">← Retour accueil</button>
                                </div>
                                <div id="home-weather-box" class="sheet-alt"></div>
                            </div>
                        ` : ''}

                        ${homeInteractiveMode === 'securite' ? V2.pgSecu(safetyText, accaText, ack, me) : ''}

                        ${homeInteractiveMode === 'tableau' ? renderTableauDeChasseHtml() : ''}

                        ${homeInteractiveMode === 'equipe' ? `
                            <section class="np-c"><h2>${commTeamList.length} membre${commTeamList.length > 1 ? 's' : ''}</h2>${commTeamList.map(m => V2.npPers(m, E(m.role || 'Chasseur') + (m.telephone || m.tel ? ' · ' + E(m.telephone || m.tel) : '')).replace('<div><b>', `<div role="button" tabindex="0" onclick="V2.pfFiche && V2.pfFiche('${E(String(m.id || ''))}')"><b>`)).join('') || '<p>Personne pour le moment.</p>'}</section>
                        ` : ''}
            `;
            const tirsJourHtml = () => {
                        const homeTodayKills = (s.kills || []).filter(k => k && k.date === D).slice().reverse();
                        if (!homeTodayKills.length) return `<div class="sheet mb-k"><b>Prélèvements du ${D === new Date().toLocaleDateString('sv-SE') ? 'jour' : fd(D)}</b><span>Aucun pour l’instant</span></div>`;
                        return `<div class="sheet space-y-2" style="border-top:4px solid #b85d19">
                            <div class="flex items-center justify-between gap-2">
                                <div class="font-display font-extrabold text-sm text-[#13251e]">🎯 Prélèvements du ${fd(D)} (${homeTodayKills.length})</div>
                                <button type="button" onclick="openHunterKillDeclaration()" class="btn btn-accent !py-1 !px-2.5 !text-xs">+ Déclarer</button>
                            </div>
                            ${homeTodayKills.length ? homeTodayKills.map(k => `<div class="sheet-alt flex items-center justify-between gap-2 text-xs">
                                <div class="flex items-center gap-2 min-w-0 flex-1">
                                    ${k.photo ? `<img src="${E(k.photo)}" onclick="openLb(this.src)" class="w-10 h-10 object-cover rounded-lg shrink-0 cursor-pointer">` : ''}
                                    <div class="min-w-0">
                                        <div class="font-extrabold text-[#13251e] truncate">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco(k.sp) : ''}${E(k.sp)}${k.sp === 'Sanglier' ? ' · Hors bague' : ` (${E(gSrcName(gKillSrc(k)))}${k.code ? ' · ' + E(k.code) : ''}${k.br ? ' n°' + E(k.br) : ''})`}${k.w ? ` · ${E(k.w)} kg` : ''}</div>
                                        <div class="text-slate-600 truncate">${k.tireur ? E(k.tireur) : ''}${k.poste ? ` · ${E(k.poste)}` : ''}</div>
                                    </div>
                                </div>
                                ${canUserModifyKill(k) ? `<div class="flex items-center gap-1 shrink-0"><span class="kv-att">⏳ À valider</span>
                                    <button type="button" onclick="openEditKillModal('${E(k.id)}')" class="btn btn-soft !py-1 !px-2 !text-[11px]" title="Modifier">✏</button>
                                    <button type="button" onclick="deleteKill('${E(k.id)}')" class="btn btn-danger !py-1 !px-2 !text-[11px]" title="Supprimer">🗑</button>
                                </div>` : (k.validated ? `<span class="kv-ok shrink-0">✓ Validé</span>` : `<span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500 text-[10px] font-bold shrink-0">🔒</span>`)}
                            </div>`).join('') : '<div class="text-xs text-slate-400">Aucun prélèvement déclaré aujourd’hui.</div>'}
                        </div>`;
            };
            rPut($('v-accueil'), typeof V2 !== 'undefined' && V2.npAccueil ? V2.npAccueil({ me, chef: isChefNow, sd, zObj, zone: zObj ? zObj.nom : String(sd.secteur || '').trim(), consigne: safetyText, poste: myPost, posteTxt: myPostLabel, traqueur: isTrackerToday, ack, ackVieux, present: isMePresent, prete: batPrete, chefNom: sd.chefBattue || '', chefTel: chiefPhone, panneaux: panLabel, traqueurs: trackersList, kills: seasonKillsAll, horsReseau: offlinePillHtml, rubrique: rubriqueHtml, detail: mbDetail, tirs: tirsJourHtml }) : '');

// 2. TERRITOIRE : SUB-TABS
            // v370 : chez le chef, la liste « Postes & Zones » est dans l'onglet Zones ; la Carte ne garde que la carte
            { const _ch = isChiefAuthenticated(); if (_ch && subTabs.territoire !== 'map') subTabs.territoire = 'map'; const _sb = $('sub-ter-posts') && $('sub-ter-posts').closest('.seg-bar'); if (_sb && _sb.parentNode) { const _d = ''; /* v405 : chez le chef aussi, « Postes & Zones » est de nouveau dans la Carte */ if (_sb.parentNode.style.display !== _d) { _sb.parentNode.style.display = _d; setTimeout(() => { try { map && map.invalidateSize(); } catch (e) {} }, 60); } } }
            $('sub-ter-map').classList.toggle('active', subTabs.territoire === 'map');
            $('sub-ter-posts').classList.toggle('active', subTabs.territoire === 'posts');
            $('ter-panel-map').classList.toggle('hidden', subTabs.territoire !== 'map');
            $('ter-panel-posts').classList.toggle('hidden', subTabs.territoire !== 'posts');

            const zonePosts = hasZoneDefined
                ? (sd.zoneId
                    ? (s.postes || []).filter(p => posteZones(p).map(String).includes(String(sd.zoneId)))
                    : (s.postes || []))
                : [];

            rPut($('ter-panel-posts'), `
                <div class="sheet space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase text-[#235946]">Secteur actif</div>
                            <div class="font-display font-extrabold text-base text-[#13251e]">${E(zoneLabel)}</div>
                        </div>
                        <button type="button" onclick="goToZoneOnMap('${E(sd.zoneId || '')}')" class="btn text-xs py-1.5 px-3">Voir sur carte</button>
                    </div>
                    <div class="text-xs text-slate-600"><b>Traqueurs (${trackersNames.length}) :</b> ${trackersNames.length ? E(trackersNames.join(', ')) : 'Aucun renseigné'}</div>
                </div>
                ${zonePosts.length > 3 ? `<input type="search" class="in text-sm" placeholder="🔍 Rechercher un poste ou un chasseur…" oninput="V2.srch(this.value,'ter-post-list')" style="min-height:42px">` : ''}
                <div id="ter-post-list">
                ${zonePosts.length ? V2.lgGroup(zonePosts, 'space-y-2.5', p => {
                    const hid = (sd.as || {})[p.id];
                    const hObj = (s.hunters || []).find(x => String(x.id) === String(hid));
                    const isMe = me && String(hid) === String(me.id);
                    return `<div class="sheet flex items-center justify-between gap-2 cursor-pointer ${isMe ? '!border-[#0f766e] !bg-emerald-50/40' : ''}" onclick="openPostInfoModal('${E(p.id)}')">
                        <div class="min-w-0">
                            <div class="font-extrabold text-sm text-[#13251e]">${E(p.numero)} ${p.nom ? `· ${E(p.nom)}` : ''} ${isMe ? '<span class="text-[11px] text-[#0f766e]">(Votre poste)</span>' : ''}</div>
                            <div class="text-xs text-slate-600 truncate">${hObj ? `Occupé par <b>${E(hn(hObj))}</b>` : 'Poste libre'}</div>
                        </div>
                        <span class="btn btn-soft text-xs py-1 px-2.5 shrink-0">Fiche</span>
                    </div>`;
                }, '') : '<div class="sheet text-xs text-slate-500 text-center">Aucun poste affiché tant que la zone du jour n’est pas définie.</div>'}
                </div>
            `);

            // 3. BATTUE & PRÉLÈVEMENTS : SUB-TABS
            $('sub-act-kill').classList.toggle('active', subTabs.action === 'kill');
            $('sub-act-sec').classList.toggle('active', subTabs.action === 'sec');
            $('act-panel-kill').classList.toggle('hidden', subTabs.action !== 'kill');
            $('act-panel-sec').classList.toggle('hidden', subTabs.action !== 'sec');

            const todayKills = (s.kills || []).filter(k => k && k.date === D).slice().reverse();
            rPut($('act-panel-kill'), `
                <div class="sheet space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <div class="font-display font-extrabold text-base text-[#13251e]">Déclarer un prélèvement</div>
                        <span class="text-xs font-extrabold text-[#235946]">${fd(D)}</span>
                    </div>
                    <div class="text-xs text-slate-500">Secteur : <b>${E(zoneLabel)}</b>${myPost ? ` · Ton poste : <b>${E(myPost.numero)}</b>` : ''}</div>
                    ${renderKillFormHtml('tab_', myPost ? myPost.id : '', me ? me.id : '', Boolean(myPost), Boolean(me))}
                </div>
                <div class="sheet space-y-2">
                    <div class="font-extrabold text-sm text-[#153b2e]">Prélèvements du ${fd(D)} (${todayKills.length})</div>
                    ${todayKills.length ? todayKills.map(k => `<div class="sheet-alt flex items-center justify-between gap-2 text-xs">
                        <div class="flex items-center gap-2 min-w-0 flex-1">
                            ${k.photo ? `<img src="${E(k.photo)}" onclick="openLb(this.src)" class="w-11 h-11 object-cover rounded-lg shrink-0 cursor-pointer">` : ''}
                            <div class="min-w-0 flex-1">
                                <div class="font-extrabold text-[#13251e]">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco(k.sp) : ''}${E(k.sp)}${k.sp === 'Sanglier' ? ' · Hors plan de chasse' : ` (${E(gSrcName(gKillSrc(k)))}${k.code ? ' · ' + E(k.code) : ''}${k.br ? ' n°' + E(k.br) : ''})`}${k.w ? ` · ${E(k.w)} kg` : ''}</div>
                                <div class="text-slate-600 truncate">${k.tireur ? E(k.tireur) : ''}${k.poste ? ` · ${E(k.poste)}` : ''}</div>
                            </div>
                        </div>
                        ${canUserModifyKill(k) ? `<div class="flex items-center gap-1 shrink-0"><span class="kv-att">⏳ À valider</span>
                            <button type="button" onclick="openEditKillModal('${E(k.id)}')" class="btn btn-soft !py-1 !px-2 !text-[11px]" title="Modifier">✏</button>
                            <button type="button" onclick="deleteKill('${E(k.id)}')" class="btn btn-danger !py-1 !px-2 !text-[11px]" title="Supprimer">🗑</button>
                        </div>` : (k.validated ? `<span class="kv-ok shrink-0">✓ Validé</span>` : `<span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500 text-[10px] font-bold shrink-0">🔒</span>`)}
                    </div>`).join('') : '<div class="text-xs text-slate-400">Aucun prélèvement aujourd’hui.</div>'}
                </div>
            `);

            rPut($('act-panel-sec'), `
                <div class="sheet !border-[#dc2626] !bg-[#fff8f8] space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-display font-extrabold text-base text-[#b91c1c]">⚠️ Consignes &amp; Émargement</span>
                        <span class="text-xs font-extrabold text-[#b91c1c]">${fd(D)}</span>
                    </div>
                    <div class="p-3 rounded-xl bg-white border border-[#dc2626]/35 font-extrabold text-sm text-[#13251e]">${E(safetyText)}</div>
                    <div class="p-3 rounded-2xl bg-[#fee2e2] border-2 border-[#dc2626] space-y-2">
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                            <div class="text-xs font-extrabold text-[#991b1b]">✍ Signature électronique &amp; présence</div>
                            ${ack
                                ? `<span class="px-2.5 py-0.5 rounded-full bg-[#153b2e] text-white text-[11px] font-extrabold">✓ Signé &amp; Présent (${E(ack.at || '')})</span>`
                                : `<span class="px-2.5 py-0.5 rounded-full bg-[#dc2626] text-white text-[11px] font-extrabold">À signer</span>`
                            }
                        </div>
                        <div class="text-xs font-bold text-[#7f1d1d]">
                            ${me
                                ? (ack
                                    ? `Consignes validées et émargées par <b>${E(hn(me))}</b> (${E(ack.at || '')}) · Statut : <b>Présent</b>.`
                                    : `En appuyant ci-dessous, votre signature électronique est validée et vous passez <b>Présent</b> pour le ${fd(D)}.`)
                                : 'Connectez-vous pour émarger.'
                            }
                        </div>
                        ${me ? `<div class="space-y-2">
                            <button type="button" onclick="declarePresenceFromHunterApp()" class="w-full py-2.5 px-4 rounded-xl font-extrabold text-xs shadow cursor-pointer border-2 ${isMePresent ? 'bg-emerald-50 text-[#153b2e] border-emerald-600' : 'bg-[#153b2e] text-white border-[#153b2e]'}">${isMePresent ? '✓ Déclaré présent pour le ' + fd(D) + ' (Appuyer pour passer absent)' : '🙋 Se déclarer présent pour le ' + fd(D)}</button>
                            <button type="button" onclick="signSafetyFromHunterApp()" class="w-full py-2.5 px-4 rounded-xl font-extrabold text-xs text-white shadow cursor-pointer" style="background:${ack ? '#235946' : '#dc2626'}">${ack ? '✓ Consignes émargées (Signature valide)' : '✍ Émarger / Signer les consignes'}</button>
                        </div>` : ''}
                    </div>
                    <div class="sheet-alt text-xs text-slate-700 space-y-1">
                        <div class="font-extrabold text-[#153b2e]">Règles fondamentales de sécurité en battue (SDGC ${ACTIVE_DEP})</div>
                        <div>• <b>Angle des 30° :</b> aucun tir dans un cône de 30° de part et d'autre de la ligne des voisins, ni vers routes, chemins ou habitations.</div>
                        <div>• <b>Tir fichant &amp; identification :</b> identifier formellement le gibier et s'assurer d'un tir fichant (jamais sur une crête ou vers la traque).</div>
                        <div>• <b>Tenue, arme &amp; postes :</b> gilet/vêtement fluo visible, arme ouverte/déchargée hors poste et déplacements, signalisation des voies d'accès, maintien au poste jusqu'au signal de fin de battue.</div>
                    </div>
                    <div class="flex flex-wrap gap-1.5 pt-0.5">
                        <a href="tel:112" class="btn btn-danger text-xs py-1.5 px-2.5">Urgences 112</a>
                        ${chiefPhone ? `<a href="tel:${E(chiefPhone)}" class="btn btn-soft text-xs py-1.5 px-2.5">Appeler Chef</a>` : ''}
                        ${chiefPhone ? `<a href="sms:${E(chiefPhone)}" class="btn btn-soft text-xs py-1.5 px-2.5">SMS Chef</a>` : ''}
                    </div>
                </div>

                <div class="sheet space-y-2">
                    <div class="font-display font-extrabold text-sm text-[#13251e]">🏛 Avis de l’ACCA &amp; ${V2.FDC.court}</div>
                    <div class="sheet-alt text-xs space-y-1">
                        <div class="font-extrabold text-[#153b2e]">Avis / consignes de l’ACCA</div>
                        <div class="text-slate-700">${E(accaText)}</div>
                    </div>
                    <div class="sheet-alt text-xs space-y-1">
                        <div class="font-extrabold text-[#153b2e]">${E(V2.FDC.nom)} (${V2.FDC.court})</div>
                        <div>${E(V2.FDC.adr)} · <a href="tel:${V2.FDC.tel}" class="underline font-bold text-[#153b2e]">${V2.FDC.telTxt}</a></div>
                        <div class="flex flex-wrap gap-1.5 pt-1">
                            <a href="${V2.FDC.site}" target="_blank" rel="noopener" class="btn btn-soft text-xs py-1 px-2.5">Site ${V2.FDC.court}</a>
                            <a href="${V2.FDC.arretes}" target="_blank" rel="noopener" class="btn btn-soft text-xs py-1 px-2.5">Règlement ${ACTIVE_DEP}</a>
                            <a href="${V2.FDC.valider}" target="_blank" rel="noopener" class="btn btn-soft text-xs py-1 px-2.5">Valider permis</a>
                        </div>
                    </div>
                </div>
            `);

            // 4. SAISON & ÉQUIPE : SUB-TABS
            $('sub-sai-bilan').classList.toggle('active', subTabs.saison === 'bilan');
            $('sub-sai-equipe').classList.toggle('active', subTabs.saison === 'equipe');
            $('sub-sai-bagues').classList.toggle('active', subTabs.saison === 'bagues');
            $('sai-panel-bilan').classList.toggle('hidden', subTabs.saison !== 'bilan');
            $('sai-panel-equipe').classList.toggle('hidden', subTabs.saison !== 'equipe');
            $('sai-panel-bagues').classList.toggle('hidden', subTabs.saison !== 'bagues');

            rPut($('sai-panel-bilan'), (typeof V2 !== 'undefined' && V2.saiHtml) ? V2.saiHtml() : '');

            const q = stripAccents(eqFilter.trim());
            const hunters = (s.hunters || [])
                .slice()
                .sort((a, b) => (a.nom || '').localeCompare(b.nom || '', 'fr', { sensitivity: 'base' }) || (a.prenom || '').localeCompare(b.prenom || '', 'fr', { sensitivity: 'base' }))
                .filter(h => {
                    const postObj = getMyTodayPost(h.id, sd);
                    if (eqScope === 'present' && !isHunterPresentForDate(h, D, SESS)) return false;
                    if (eqScope === 'posted' && !postObj) return false;
                    if (!q) return true;
                    return stripAccents(`${h.nom || ''} ${h.prenom || ''} ${h.role || ''} ${postObj ? postObj.numero + ' ' + (postObj.nom || '') : ''}`).includes(q);
                });

            rPut($('sai-panel-equipe'), `<div class="sheet space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <b class="font-display text-base">Équipe de chasse (${hunters.length})</b>
                    <span class="text-xs text-slate-500">${fd(D)}</span>
                </div>
                <input id="eq-search" type="search" class="in" value="${E(eqFilter)}" placeholder="Rechercher nom, rôle ou poste..." oninput="eqFilter=this.value;renderAll();setTimeout(()=>{const el=$('eq-search');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);}},0)">
                <div class="flex gap-1.5">
                    <button type="button" onclick="eqScope='all';renderAll()" class="flex-1 py-1.5 px-2 rounded-xl text-xs font-extrabold cursor-pointer ${eqScope === 'all' ? 'bg-[#153b2e] text-white' : 'bg-[#f4f0e6] text-[#13251e]'}">Tous</button>
                    <button type="button" onclick="eqScope='present';renderAll()" class="flex-1 py-1.5 px-2 rounded-xl text-xs font-extrabold cursor-pointer ${eqScope === 'present' ? 'bg-[#153b2e] text-white' : 'bg-[#f4f0e6] text-[#13251e]'}">Présents (${presentCount})</button>
                    <button type="button" onclick="eqScope='posted';renderAll()" class="flex-1 py-1.5 px-2 rounded-xl text-xs font-extrabold cursor-pointer ${eqScope === 'posted' ? 'bg-[#153b2e] text-white' : 'bg-[#f4f0e6] text-[#13251e]'}">Postés (${assignedCount})</button>
                </div>
            </div>` + (hunters.length ? hunters.map(h => {
                const postObj = getMyTodayPost(h.id, sd);
                const killsCount = getHunterSeasonKills(h).length;
                const batCount = getHunterBattuesHistory(h.id).length;
                const isMe = me && String(h.id) === String(me.id);
                const pres = isHunterPresentForDate(h, D, SESS);
                const pn = postObj ? String(postObj.numero || postObj.nom || '') : '', pl = (n, m) => `<b>${n}</b> ${m}${n > 1 ? 's' : ''}`;
                return `<div class="sheet cursor-pointer eq-l ${isMe ? '!border-[#153b2e]' : ''}" role="button" tabindex="0" onclick="openHunterProfile('${E(h.id)}')">${V2.pfAv ? V2.pfAv(h.id, 46, hn(h)) : ''}
                    <div class="eq-n"><b>${E((h.nom || '').toUpperCase())} ${E(h.prenom || '')}${isMe ? ' <em>toi</em>' : ''}</b>
                        <span>${E(h.role || 'Chasseur')}${pn ? ' · ' + (/^\d/.test(pn) ? 'Poste ' : '') + E(pn) : ''}</span>
                        <span>${pl(batCount, 'battue')} · ${pl(killsCount, 'prélèvement')}</span></div>
                    <i class="${pres ? 'g' : ''}">${pres ? 'Présent' : 'Absent'}</i>
                </div>`;
            }).join('') : '<div class="sheet text-xs text-slate-400 text-center">Aucun chasseur.</div>'));

            rPut($('sai-panel-bagues'), `
                <div class="sheet space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <div>
                            <div class="font-display font-extrabold text-base text-[#13251e]">Bagues &amp; Quotas · ${E(s.seasonLabel || '')}</div>
                            <div class="text-xs text-slate-500">Suivi des bracelets${gSources().length ? ' ' + E(gSrcList(' / ')) : ''} et sangliers</div>
                        </div>
                        <button type="button" onclick="openSeasonBoardModal()" class="btn btn-soft text-xs py-1 px-2.5">Détails</button>
                    </div>
                    <div class="sheet-alt flex items-center justify-between text-xs">
                        <span class="bl-sg"><img src="images/animaux/sanglier.webp" alt=""><span><b>Sangliers prélevés</b><small>sans bague</small></span></span>
                        <b class="bl-nb">${boarCount}</b>
                    </div>
                    ${tagsSummary ? `<div class="bl">${tagsSummary}</div><small class="bl-p">Bagues qui restent, sur celles qui ont été données.</small>` : '<div class="text-xs text-slate-400">Aucune bague configurée.</div>'}
                </div>
            `);

            // 5. MON COMPTE
            if (!me) {
                rPut($('v-compte'), `<div class="sheet text-xs text-slate-500">Connectez-vous pour accéder à votre compte chasseur.</div>`);
            } else {
                const permit = getPermitInfo(me);
                const locked = isPermitLocked(me);
                const myKills = getHunterSeasonKills(me);
                const myBattues = getHunterBattuesHistory(me.id);
                const myPin = getHunterPin(me);
                const myLogin = getHunterLoginId(me);
                const bioEnabled = hasBiometricForHunter(me.id);

                rPut($('v-compte'), `
                    <div class="sheet space-y-2" style="border-top:4px solid #153b2e">
                        <div class="flex items-start justify-between gap-2">
                            <div>
                                <div class="font-display font-extrabold text-base text-[#13251e]">👤 ${E((me.nom || '').toUpperCase())} ${E(me.prenom || '')}</div>
                                <div class="text-xs font-bold text-[#235946]">${E(me.role || 'Chasseur')} · ${isMePresent ? '✓ Présent (' + fd(D) + ')' : '○ Absent (' + fd(D) + ')'}</div>
                            </div>
                            <div class="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                                <button type="button" onclick="logoutHunter()" class="btn btn-soft text-xs py-1.5 px-2.5">🚪 Déconnexion</button>
                            </div>
                        </div>
                        <div class="sheet-alt text-xs grid grid-cols-2 gap-2">
                            <div><b>Identifiant :</b> ${E(myLogin || '—')}</div>
                            <div class="col-span-2"><b>Code PIN :</b> ${myPin ? `<span id="pin-moi">${window._pinVu ? E(myPin) : '••••'}</span> <button type="button" class="pin-oeil" onclick="window._pinVu=!window._pinVu;renderAll();clearTimeout(window._pinT);if(window._pinVu)window._pinT=setTimeout(()=>{window._pinVu=false;renderAll()},15000)">${window._pinVu ? 'Cacher' : 'Voir'}</button>` : 'Non défini'}</div>
                            <div class="col-span-2" style="overflow-wrap:anywhere"><b>Adresse mail :</b> ${E(me.email || '—')}</div>
                            <div><b>Battues :</b> ${myBattues.length}</div>
                            <div><b>Prélèvements :</b> ${myKills.length}</div>
                        </div>
                        <div class="text-[11px] font-bold text-slate-500">Touchez une rubrique ci-dessous pour l’ouvrir et effectuer vos modifications.</div>
                    </div>

                    <!-- Rubrique 1 : Identifiant & Profil -->
                    <div id="compte-sec-identifiant" class="sheet space-y-2" style="border-top:4px solid #153b2e">
                        <button type="button" onclick="toggleHunterCompteSection('identifiant')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                            <div>
                                <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Identité</div>
                                <div class="font-display font-extrabold text-sm text-[#13251e]">✏ Mes informations d’identifiant</div>
                            </div>
                            <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e] shrink-0">${hunterCompteOpen.identifiant ? '▲ Fermer' : ''}</span>
                        </button>
                        ${hunterCompteOpen.identifiant ? `
                            <form onsubmit="updateChiefIdentity(event)" class="space-y-2 pt-2 border-t border-dashed border-[#d9d1c1]">
                                <div class="grid grid-cols-2 gap-2">
                                    <div>
                                        <label>Prénom</label>
                                        <input id="chief-acc-prenom" class="in" value="${E(me.prenom || '')}" placeholder="Prénom">
                                    </div>
                                    <div>
                                        <label>Nom</label>
                                        <input id="chief-acc-nom" class="in" value="${E(me.nom || '')}" placeholder="Nom">
                                    </div>
                                </div>
                                <div class="grid grid-cols-2 gap-2">
                                    <div>
                                        <label>Identifiant de connexion</label>
                                        <input id="chief-acc-identifiant" class="in" value="${E(myLogin || '')}" placeholder="Ex. remi.jacoby">
                                    </div>
                                    <div>
                                        <label>Code PIN / Mot de passe</label>
                                        <input data-pad="1" readonly id="chief-acc-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" class="in" value="" placeholder="Laisser vide si inchangé">
                                    </div>
                                </div>
                                <button type="submit" class="btn w-full py-2 text-xs">Enregistrer mon identifiant &amp; profil</button>
                                <div id="chief-acc-msg" class="text-xs font-extrabold text-[#153b2e]"></div>
                            </form>
                        ` : ''}
                    </div>

                    <!-- Rubrique 2 : Permis de chasser -->
                    <div id="compte-sec-permis" class="sheet space-y-2" style="border-top:4px solid #b85d19">
                        <button type="button" onclick="toggleHunterCompteSection('permis')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                            <div>
                                <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#9a470e]">Document officiel</div>
                                <div class="font-display font-extrabold text-sm text-[#13251e]">🪪 Permis de chasser</div>
                            </div>
                            <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e] shrink-0">${hunterCompteOpen.permis ? '▲ Fermer' : ''}</span>
                        </button>
                        ${hunterCompteOpen.permis ? `
                            <form onsubmit="savePermitOnce(event)" class="space-y-2 pt-2 border-t border-dashed border-[#d9d1c1]">
                                <div class="text-xs text-slate-500">Modifiez votre numéro de permis ou sa date à tout moment.</div>
                                <label>Numéro de permis</label>
                                <input id="permis-num" class="in" value="${E(permit.numero)}" placeholder="Ex. 201406680094-04-A">
                                <label>Date de validation / délivrance</label>
                                <input id="permis-date" type="date" class="in" value="${E(permit.date)}">
                                <button type="submit" class="btn btn-accent w-full mt-2">Enregistrer mon permis</button>
                                <div id="permis-msg" class="text-xs font-extrabold text-[#153b2e]"></div>
                            </form>
                        ` : ''}
                    </div>

                    <!-- Rubrique 3 : Adresse, assurance, timbre & coordonnées -->
                    <div id="compte-sec-coordonnees" class="sheet space-y-2" style="border-top:4px solid #235946">
                        <button type="button" onclick="toggleHunterCompteSection('coordonnees')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                            <div>
                                <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Dossier &amp; Contacts</div>
                                <div class="font-display font-extrabold text-sm text-[#13251e]">📋 Adresse, assurance, timbre &amp; coordonnées</div>
                            </div>
                            <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e] shrink-0">${hunterCompteOpen.coordonnees ? '▲ Fermer' : ''}</span>
                        </button>
                        ${hunterCompteOpen.coordonnees ? `
                            <form onsubmit="saveAccountExtras(event)" class="space-y-2.5 pt-2 border-t border-dashed border-[#d9d1c1]">
                                <label>Adresse</label>
                                <input id="acc-adr" class="in" value="${E(me.adresse || '')}" placeholder="Rue, code postal, ville">

                                <div class="text-[11px] text-slate-500 leading-snug">🔒 Les photos de vos documents ne sont pas dans la base de l’équipe : elles sont chiffrées et ne s’ouvrent que sur vos appareils. Le chef voit seulement qu’un document est joint.</div>
                                <div class="sheet-alt space-y-1.5">
                                    <label class="!m-0">Assurance RC Chasse (compagnie / n° police)</label>
                                    <input id="acc-assur" class="in" value="${E(me.assurance || '')}" placeholder="Ex. Groupama n° 987654">
                                    <div class="flex items-center justify-between gap-2 flex-wrap pt-1">
                                        <label class="btn btn-soft text-xs py-1.5 px-2.5 cursor-pointer !m-0 !normal-case !tracking-normal">
                                            📎 Photo / Fichier assurance
                                            <input type="file" accept="image/*,.pdf" class="hidden" onchange="readAttachmentFile(this,'assurance')">
                                        </label>
                                        ${(() => {
                                            const dAssur = assuranceDocDraft || me.assuranceDoc;
                                            if (!dAssur || !dAssur.dataUrl) return '<span class="text-[11px] text-slate-400">Aucun fichier joint</span>';
                                            const isImg = String(dAssur.type || '').startsWith('image/');
                                            return `<div class="flex items-center gap-2 text-xs">
                                                ${isImg ? `<img src="${E(dAssur.dataUrl)}" onclick="openLb(this.src)" class="w-10 h-10 object-cover rounded-lg border cursor-pointer">` : `<span class="font-bold text-[#153b2e]">📄 ${E(dAssur.name || 'Attestation')}</span>`}
                                                <button type="button" onclick="openDocAttachment(assuranceDocDraft || getCurrentHunter()?.assuranceDoc)" class="underline font-extrabold text-[#153b2e]">Voir</button>
                                            </div>`;
                                        })()}
                                    </div>
                                </div>

                                <div class="sheet-alt space-y-1.5">
                                    <label class="!m-0">Validation / timbre de saison</label>
                                    <input id="acc-valid" class="in" value="${E(me.validationSaison || '')}" placeholder="Ex. Départemental + National ${E(s.seasonLabel || '')}">
                                    <div class="flex items-center justify-between gap-2 flex-wrap pt-1">
                                        <label class="btn btn-soft text-xs py-1.5 px-2.5 cursor-pointer !m-0 !normal-case !tracking-normal">
                                            📎 Photo / Fichier validation timbre
                                            <input type="file" accept="image/*,.pdf" class="hidden" onchange="readAttachmentFile(this,'validation')">
                                        </label>
                                        ${(() => {
                                            const dVal = validationDocDraft || me.validationDoc;
                                            if (!dVal || !dVal.dataUrl) return '<span class="text-[11px] text-slate-400">Aucun fichier joint</span>';
                                            const isImg = String(dVal.type || '').startsWith('image/');
                                            return `<div class="flex items-center gap-2 text-xs">
                                                ${isImg ? `<img src="${E(dVal.dataUrl)}" onclick="openLb(this.src)" class="w-10 h-10 object-cover rounded-lg border cursor-pointer">` : `<span class="font-bold text-[#153b2e]">📄 ${E(dVal.name || 'Validation timbre')}</span>`}
                                                <button type="button" onclick="openDocAttachment(validationDocDraft || getCurrentHunter()?.validationDoc)" class="underline font-extrabold text-[#153b2e]">Voir</button>
                                            </div>`;
                                        })()}
                                    </div>
                                </div>

                                <div>
                                    <label>Adresse mail</label>
                                    <input id="acc-mail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" class="in" value="${E(me.email || '')}" placeholder="prenom.nom@mail.fr">
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label>Téléphone</label>
                                        <input id="acc-tel" type="tel" class="in" value="${E(me.telephone || '')}" placeholder="06...">
                                    </div>
                                    <div>
                                        <label>Contact d’urgence</label>
                                        <input id="acc-urg" class="in" value="${E(me.contactUrgence || '')}" placeholder="Nom / Téléphone">
                                    </div>
                                </div>

                                <button type="submit" class="btn w-full mt-2">Enregistrer mes coordonnées</button>
                                <div id="acc-msg" class="text-xs font-extrabold text-[#153b2e]"></div>
                            </form>
                        ` : ''}
                    </div>

                    <!-- Rubrique 4 : Face ID / Empreinte -->
                    <div id="compte-sec-securite" class="sheet space-y-2" style="border-top:4px solid #64748b">
                        <button type="button" onclick="toggleHunterCompteSection('securite')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                            <div>
                                <div class="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">Accès rapide</div>
                                <div class="font-display font-extrabold text-sm text-[#13251e]">🔐 Face ID / Empreinte</div>
                            </div>
                            <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e] shrink-0">${hunterCompteOpen.securite ? '▲ Fermer' : ''}</span>
                        </button>
                        ${hunterCompteOpen.securite ? `
                            <div class="space-y-2 pt-2 border-t border-dashed border-[#d9d1c1] text-xs">
                                <div class="flex items-center justify-between gap-2 flex-wrap">
                                    <span class="text-slate-600"><b>Statut :</b> ${bioEnabled ? 'Activé sur cet appareil' : 'Non activé'}</span>
                                    <button type="button" onclick="enrollBiometricForCurrentHunter()" class="btn btn-soft text-xs py-1.5 px-3">${bioEnabled ? 'Mettre à jour Face ID' : 'Activer Face ID / Empreinte'}</button>
                                </div>
                            </div>
                        ` : ''}
                    </div>


                    <!-- Supprimer mon compte : à part, tout en bas -->
                    <div class="sheet cpt-sup"><div><b>Supprimer mon compte</b><span>Une confirmation te sera demandée avant.</span></div>
                        <button type="button" onclick="deleteCurrentAccountWithConfirm()">Supprimer</button></div>
                `);
            }


            // 6. RÉGLAGES (écran commun, voir buildReglShared)
            if (tab === 'reglages') rPut($('v-reglages'), isChiefAuthenticated() ? '' : buildReglShared()); /* v533 : seulement quand on les regarde (avant : refaits à chaque appui, sur tous les écrans) */

            if (tab === 'accueil') {
                if (typeof renderHunterZonePreview === 'function') {
                    renderHunterZonePreview(sd, zObj, myPost);
                }
                if (homeInteractiveMode === 'meteo') {
                    loadMossetWeather('home-weather-box', D);
                }
            }
            const mapTopLeftSlot = $('map-top-left-slot');
            if (mapTopLeftSlot) {
                const _slotHtml = isChiefAuthenticated()
                    ? `<button type="button" id="btn-map-tools-toggle" onclick="toggleMapToolsBar()" class="btn !py-2 !px-3 !text-xs shadow-md">🛠 Outils</button><button type="button" id="btn-gps-top" class="btn btn-soft !py-2 !px-3 !text-xs shadow-md whitespace-nowrap" onclick="locateMe()">📡 GPS</button><button type="button" id="btn-3d" onclick="V2.e3toggle()" class="btn btn-soft !py-2 !px-3 !text-xs shadow-md whitespace-nowrap">${(typeof V2 !== 'undefined' && V2.e3 && V2.e3.on) ? '🗺 2D' : '🏔 3D'}</button>`
                    : `<span class="px-3 py-1.5 rounded-xl bg-[#0f2e24]/90 text-white text-xs font-extrabold shadow-md">🗺 Carte</span><button type="button" id="btn-gps-top" class="btn btn-soft !py-2 !px-3 !text-xs shadow-md whitespace-nowrap" onclick="locateMe()">📡 GPS</button><button type="button" id="btn-3d" onclick="V2.e3toggle()" class="btn btn-soft !py-2 !px-3 !text-xs shadow-md whitespace-nowrap">${(typeof V2 !== 'undefined' && V2.e3 && V2.e3.on) ? '🗺 2D' : '🏔 3D'}</button>`;
                if (mapTopLeftSlot.__h !== _slotHtml) { mapTopLeftSlot.innerHTML = _slotHtml; mapTopLeftSlot.__h = _slotHtml; }
                const _mtl = $('mt-live'); if (_mtl) { if (isChiefAuthenticated() && typeof V2 !== 'undefined' && V2.liveChiefBtn) { if (!_mtl.querySelector('#btn-live-chief')) _mtl.innerHTML = V2.liveChiefBtn(); } else _mtl.innerHTML = ''; }
            }
            if (tab === 'chef') {
                updateChefBottomNav();
                renderChiefConsole();
            }

            syncMapLayers();
        }
