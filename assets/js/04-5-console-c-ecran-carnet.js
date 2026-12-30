            // v497 : pendant qu'on dessine l'écran, la présence de chaque chasseur n'est calculée qu'une fois
            function render() {
                const avant = window._presMemo; window._presMemo = new Map();
                try { return dessine(); } finally { window._presMemo = avant || null; }
            }

            function dessine() {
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
                    <section class="np-c np-cmpt ${window._npRub ? 'hidden' : ''}"><div class="np-cpt q4">${[['Présents', presCount, 'V2.npGens(\'pres\')'], ['Signés', ackCount + '/' + partList.length, 'V2.npRub(\'cv-secu\')'], ['Postes', occCount + '/' + ps.length, 'V2.npRub(\'cv-postes\')'], ['Sangliers', boarCount, 'ChiefConsole.setTab(\'gibier\')']].map(([n, v, on]) => `<button type="button" onclick="${on}"><b>${v}</b>${n}</button>`).join('')}</div><button type="button" class="np-inv" onclick="ChiefConsole.openGuestModal()">+ Ajouter un invité</button></section>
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
                        ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-[#153b2e] border border-emerald-300 text-[10px] font-extrabold" title="Publié aux chasseurs">✓ Publié${obj.savedAt ? ' · ' + E(obj.savedAt) : ''}</span>`
                        : `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-[#9a470e] border border-amber-300 text-[10px] font-extrabold" title="Les chasseurs ne le voient pas encore : touchez Enregistrer">✏ Brouillon · non publié</span>`;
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
                                    ${zonesChoix().map(z => {
                                        const isSel = String(z.id).trim() === String(obj.zoneId || '').trim();
                                        const zPosts = (s.postes || []).filter(p => posteZones(p).map(String).includes(String(z.id)));
                                        return `<button type="button" onclick="ChiefConsole.setZone('${E(z.id)}')" class="p-3 rounded-2xl text-left border-2 transition cursor-pointer flex items-center justify-between gap-2 ${isSel ? 'bg-emerald-50 border-[#15803d] shadow-sm' : 'bg-white border-[#d9d1c1] hover:border-emerald-400'}">
                                            <div class="min-w-0">
                                                <div class="flex items-center gap-2">
                                                    <span class="w-3 h-3 rounded-full shrink-0" style="background:${E(z.col || '#16a34a')}"></span>
                                                    <span class="font-display font-extrabold text-sm text-[#13251e] zone-nom">${E(z.nom)}</span>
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
                                <input id="c-secteur" data-seance="${D}_${SESS}" class="in font-bold" value="${E(obj.secteur || '')}" placeholder="Ex. Bois Noir / Versant Sud" oninput="ChiefConsole.draftCarnetField('secteur', this.value)" onchange="ChiefConsole.draftCarnetField('secteur', this.value)">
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
                                ${shownZonePosts.length ? `${V2.lgGroup(shownZonePosts, 'grid grid-cols-1 sm:grid-cols-2 gap-2', p => {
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
                                    }, 'max-h-80 overflow-y-auto pr-0.5', 'chef')}` : `<div class="text-xs text-slate-500 py-2">${carnetOnlyFreePosts ? 'Tous les postes sont affectés.' : 'Aucun poste rattaché à cette zone.'}</div>`}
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
                                            <button type="button" onclick="subTabs.territoire='map';go('territoire');setTimeout(()=>{if(map&&${Number.isFinite(parseFloat(tr.lat))&&Number.isFinite(parseFloat(tr.lng))})map.setView([${parseFloat(tr.lat)||0},${parseFloat(tr.lng)||0}],16);},120)" class="text-sky-700 hover:text-sky-900 font-extrabold cursor-pointer" title="Voir sur la carte">📍</button>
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
                                <summary class="font-extrabold text-[#13251e] cursor-pointer">Règles de sécurité FDC ${ACTIVE_DEP} / SDGC (${RULES_66.length} points)</summary>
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
                        const jump = id => `onclick="V2.npRub('${id}')"`;
                        const head = `
                            <div class="sheet space-y-2.5 np-cvh" style="border-top:4px solid #153b2e;background:linear-gradient(180deg,#ffffff 0%,#f1f7f2 100%)">
                                <!-- v496 : état du carnet en petit à côté de la date, « Remettre à zéro » sous Matin / Après-midi -->
                                <div>
                                        <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Carnet de battue</div>
                                        <div class="flex items-center gap-2 flex-wrap cv-etat"><h2 class="font-display font-extrabold text-lg text-[#13251e] leading-tight">${E(fd(D))}</h2>${pubBadgeHtml}${netPillHtml}</div>
                                        <div class="text-[11px] font-semibold text-slate-600">${E(s.name || 'ACCA')}${s.commune ? ' · ' + E(s.commune) : ''}</div>
                                </div>
                                <div class="grid grid-cols-2 gap-1.5">
                                    <button type="button" onclick="ChiefConsole.setSess('1')" class="py-2.5 rounded-xl text-sm font-extrabold cursor-pointer ${SESS === '1' ? 'bg-[#153b2e] text-white shadow' : 'bg-[#f4f0e6] text-[#13251e] border border-[#d9d1c1]'}">☀️ Matin</button>
                                    <button type="button" onclick="ChiefConsole.setSess('2')" class="py-2.5 rounded-xl text-sm font-extrabold cursor-pointer ${SESS === '2' ? 'bg-[#153b2e] text-white shadow' : 'bg-[#f4f0e6] text-[#13251e] border border-[#d9d1c1]'}">🌤️ Après-midi</button>
                                </div>
                                <div class="flex flex-wrap gap-1.5">
                                    <button type="button" ${jump('cv-prelev')} class="px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer border bg-amber-50 border-amber-300 text-[#9a470e]">🎯 ${dayKills.length} prélèvement(s)</button>
                                    <button type="button" onclick="ChiefConsole.startNewFreshBattueSession()" class="ml-auto text-[11px] font-extrabold px-2.5 py-1 rounded-full cursor-pointer" style="background:#fee2e2;color:#991b1b;border:1px solid #fecaca">↺ Remettre à zéro</button>
                                </div>
                            </div>`;

                        const iaBtn = `${typeof V2 !== 'undefined' && V2.locBouton ? V2.locBouton('Ouvrir le local') : ''}<button type="button" onclick="V2.iaBattue()" class="btn btn-soft w-full text-sm py-2.5 ia-btn">✨ Préparer la battue à la voix</button>`; // v455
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
                            ${obj.zoneId ? V2.tpChoix(obj) : ''}
                            <div><label class="!mt-0">Lieu-dit / secteur</label>
                                <input id="c-secteur" data-seance="${D}_${SESS}" class="in font-bold" value="${E(obj.secteur || '')}" placeholder="Ex. Bois Noir / Versant Sud" oninput="ChiefConsole.draftCarnetField('secteur', this.value)" onchange="ChiefConsole.draftCarnetField('secteur', this.value)"></div>`, '#15803d');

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
                               ${shownZonePosts.length ? V2.lgGroup(shownZonePosts, 'grid grid-cols-1 sm:grid-cols-2 gap-2', p => {
                                       const curHid = (obj.as || {})[p.id] || '';
                                       const opts = getPresentHuntersForAssign(curHid);
                                       return `<div class="p-2 rounded-xl bg-white border-2 ${curHid ? 'border-amber-300' : 'border-emerald-200'} space-y-1">
                                           <div class="text-xs font-extrabold text-[#13251e] truncate">${E(p.numero)}${p.nom ? ' · ' + E(p.nom) : ''}</div>
                                           <select class="in !py-1.5 !px-2 text-xs font-bold" onchange="ChiefConsole.assignPost('${E(p.id)}',this.value)">
                                               <option value="">— Libre — (${nbChasseursAPlacer()} à placer)</option>
                                               ${opts.map(h => `<option value="${E(h.id)}" ${String(h.id) === String(curHid) ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}
                                           </select></div>`;
                                   }, '', 'chef') : '<div class="text-xs text-slate-500 py-2">Aucun poste à afficher.</div>'}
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
                                        <button type="button" onclick="ChiefConsole.syncCarnetDraftInputsToSession();subTabs.territoire='map';go('territoire');setTimeout(()=>{if(map&&${Number.isFinite(parseFloat(tr.lat))&&Number.isFinite(parseFloat(tr.lng))})map.setView([${parseFloat(tr.lat)||0},${parseFloat(tr.lng)||0}],16);},250)" class="btn btn-soft !py-1 !px-2 text-[11px]" title="Voir et déplacer sur la carte">📍</button>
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
                            <details class="sheet-alt !bg-white/90 text-xs"><summary class="font-extrabold cursor-pointer">Règles de sécurité FDC ${ACTIVE_DEP} / SDGC (${RULES_66.length} points)</summary>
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

                        const aValider = dayKills.filter(k => !k.validated).length;
                        const prelev = sectionCard('cv-prelev', 7, 'Prélèvements', dayKills.length ? speciesTxt + (aValider ? ` · ⏳ ${aValider} à valider` : ' · ✓ tous validés') : 'Aucun pour cette séance', `
                            ${aValider ? `<button type="button" onclick="V2.killValiderTous()" class="btn btn-accent w-full text-xs py-2.5 mb-1.5">✓ Valider ${aValider > 1 ? 'les ' + aValider + ' prélèvements déclarés' : 'le prélèvement déclaré'}</button>` : ''}
                            <div class="grid grid-cols-2 gap-1.5">
                                <button type="button" onclick="openKillModal('', '', false, false)" class="btn text-xs py-2">➕ Ajouter un prélèvement</button>
                                <button type="button" onclick="openEditHistoSessionModal('${E(D)}','${E(SESS)}')" class="btn btn-soft text-xs py-2">✏ Modifier / supprimer</button>
                                <button type="button" onclick="V2.iaPrelev()" class="btn btn-soft text-xs py-2 col-span-2 ia-btn">✨ Dicter plusieurs prélèvements d’un coup</button>
                                <button type="button" onclick="V2.iaResume()" class="btn btn-soft text-xs py-2 col-span-2 ia-btn">✨ Rédiger le compte rendu de la battue</button>
                            </div>
                            ${dayKills.length ? `<div class="space-y-1.5">${dayKills.map(k => `
                                <div${tirTouche(k)} class="p-2 rounded-xl bg-[#fffaf3] border border-[#e6cfb3] flex items-center gap-2 text-xs">
                                    ${k.photo ? `<img src="${E(k.photo)}" onclick="openLb(this.src)" class="w-10 h-10 object-cover rounded-lg border border-[#d9d1c1] shrink-0 cursor-pointer" alt="">` : ''}
                                    <div class="min-w-0 flex-1"><b>${E(k.sp || 'Sanglier')}</b>${k.code ? ` (${E(k.code)})` : ''}${k.w ? ` · ${E(k.w)} kg` : ''}${k.br ? ` · bague ${E(k.br)}` : ''}
                                    <div class="text-[11px] text-slate-600 truncate">${E(k.tireur || 'Tireur non précisé')}${k.poste ? ' · ' + E(k.poste) : ''}</div></div>
                                    ${k.validated ? `<span class="kv-ok shrink-0" title="${E((k.validatedBy || '') + (k.validatedAt ? ' à ' + k.validatedAt : ''))}">✓ Validé</span>` : `<button type="button" onclick="V2.killValider('${E(k.id)}')" class="btn btn-accent text-[11px] py-1.5 px-2.5 shrink-0">✓ Valider</button>`}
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
                                <button type="button" onclick="V2.bilOuvrir()" class="btn btn-accent text-xs py-2 px-3 mt-1">📄 Bilan PDF · jour, semaine, mois, saison</button>
                            </div>`;

                        const bar = `
                            <div class="np-pub">
                                <button type="button" onclick="ChiefConsole.saveCarnet()" class="btn flex-1 text-sm py-2.5">💾 Enregistrer &amp; publier</button>
                            </div>
                            <div class="flex gap-1.5 justify-center pt-1">
                                <button type="button" onclick="V2.npClore()" class="btn btn-soft text-xs py-2 px-3">🔒 Clôturer ${SESS === '2' ? 'l’après-midi' : 'le matin'}</button>
                                <button type="button" onclick="ChiefConsole.startNewFreshBattueSession()" class="btn btn-soft text-xs py-2 px-3">🆕 Nouvelle chasse</button>
                            </div>`;
                        /* v525 : 8 rubriques ; on en ouvre une à la fois. Toutes restent dans la page : « Enregistrer » lit donc toujours tous les champs. */
                        const RUBS = [['cv-lieu', 'Lieu', obj.zoneId || obj.secteur ? zoneLabel : 'À choisir', Boolean(obj.zoneId || obj.secteur)], ['cv-qui', 'Responsables', obj.chefBattue || loggedHunterName || 'À choisir', Boolean(obj.chefBattue || loggedHunterName)], ['cv-heures', 'Horaires', obj.heureDebutTraque ? V2.npH(obj.heureDebutTraque) + (obj.heureFinTraque ? ' à ' + V2.npH(obj.heureFinTraque) : '') : 'À remplir', Boolean(obj.heureDebutTraque && obj.heureFinTraque)], ['cv-postes', 'Postes', obj.zoneId ? nbPostes + ' sur ' + zonePostsAll.length : 'Choisis la zone', nbPostes > 0], ['cv-trac', 'Traqueurs et chiens', nbTr ? nbTr + ' traqueur' + (nbTr > 1 ? 's' : '') : 'Aucun', nbTr > 0], ['cv-secu', 'Sécurité et signatures', ackCount + ' sur ' + partList.length, partList.length > 0 && ackCount === partList.length], ['cv-prelev', 'Prélèvements', dayKills.length ? speciesTxt + (aValider ? ' · ' + aValider + ' à valider' : '') : 'Aucun', dayKills.length > 0 && !aValider], ['cv-inc', 'Incidents', incs.length ? incs.length + ' noté' + (incs.length > 1 ? 's' : '') : 'Aucun', false]];
                        const rubI = RUBS.findIndex(r => r[0] === window._npRub), nbOk = RUBS.slice(0, 4).filter(r => r[3]).length;
                        const rubListe = `<section class="sheet np-rubl"><div class="np-prep"><span>Préparation</span><i><b style="width:${nbOk * 25}%"></b></i><em>${nbOk}/4</em></div>${RUBS.map((r, i) => `<button type="button" data-rub="${r[0]}" onclick="V2.npRub('${r[0]}')"><i class="${r[3] ? 'o' : ''}">${r[3] ? '✓' : i + 1}</i><b>${r[1]}</b><span>${E(r[2])}</span></button>`).join('')}</section>`;
                        const rubFil = rubI < 0 ? '' : `<div class="np-fil">${RUBS.map((r, i) => `<button type="button" class="${i === rubI ? 'c' : r[3] ? 'f' : ''}" onclick="V2.npRub('${r[0]}')" aria-label="${r[1]}" ${i === rubI ? 'aria-current="step"' : ''}>${i + 1}</button>`).join('')}</div><div class="np-ctx">${E(fd(D))} · ${SESS === '2' ? 'Après-midi' : 'Matin'}${obj.zoneId || obj.secteur ? ' · ' + E(zoneLabel) : ''}</div>`;
                        const rubNav = rubI < 0 ? '' : `<div class="np-rnav"><button type="button" class="btn btn-soft" onclick="V2.npRub('')">Le carnet</button><button type="button" class="btn btn-soft" onclick="V2.npRub('${rubI < 7 ? RUBS[rubI + 1][0] : ''}')">${rubI < 7 ? 'Suite : ' + RUBS[rubI + 1][1] : 'Récapitulatif'} ›</button></div>`;
                        return `<div class="space-y-3 pb-2 np-cv${rubI < 0 ? '' : ' np-un'}" data-r="${rubI < 0 ? '' : RUBS[rubI][0]}">${rubFil}${head}${rubListe}${iaBtn}${lieu}${qui}${heures}${postes}${traqueurs}${secu}${prelev}${incidents}${rubNav}${recap}${bar}</div>`;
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


