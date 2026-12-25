                } else if (cTab === 'gibier') {
                    const seasonKills = (s.kills || []).filter(k => k && k.date >= (s.season || '1900-01-01') && k.date <= (s.seasonEnd || '2999-12-31'));
                    const boarKillsCount = seasonKills.filter(k => k && stripAccents(k.sp || '').includes('sanglier')).length;
                    const boarCount = Number(s.boarSeasonTotal) || 0;
                    const allTags = (s.tags || []).filter(Boolean);
                    const srcList = gSources();
                    let gibierSource = window._gibierSourceView === 'TABLEAU' ? 'TABLEAU' : gSrcId(window._gibierSourceView);
                    if (gibierSource !== 'TABLEAU' && !srcList.some(x => x.id === gibierSource)) gibierSource = srcList.length ? srcList[0].id : 'TABLEAU'; // v435 : équipe sans statut → tableau de chasse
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
                                ${typeof s.boarReport === 'number' ? `<div class="text-xs text-slate-600 leading-snug">${boarListe(s)} dans la liste des tirs + ${s.boarReport} comptés à la main. Chaque sanglier déclaré s’ajoute tout seul.</div>` : ''}
                            </div>

                            <button type="button" onclick="window._gibierSourceView=${gibierSource === 'TABLEAU' ? (srcList.length ? `'${E(srcList[0].id)}'` : `'TABLEAU'`) : `'TABLEAU'`};ChiefConsole.render();" class="w-full p-2.5 rounded-2xl font-extrabold text-sm cursor-pointer border-2 border-[#153b2e] ${gibierSource === 'TABLEAU' ? 'bg-[#153b2e] text-white' : 'bg-white text-[#153b2e]'}">🏆 ${gibierSource === 'TABLEAU' ? 'Fermer le tableau de chasse' : 'Tableau de chasse'}</button>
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
                                        <span class="font-bold text-slate-600 zone-nom">${E(zName)}</span>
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
                            <!-- v389 : intitulé retiré, les rubriques sont rangées dans les groupes des Réglages -->
                            <details class="sheet" ${regSec === 'saison' ? 'open' : ''}>
                                <summary class="font-display font-extrabold text-sm text-[#13251e] cursor-pointer list-none flex items-center justify-between gap-2">
                                    <span>🐗 Association &amp; Saison</span>
                                    <span class="text-[10.5px] font-bold text-slate-500 text-right leading-tight min-w-0" style="overflow-wrap:anywhere">${E(s.name || accaDefaut())} · ${E(s.seasonLabel || '2026-2027')}</span>
                                </summary>
                                <div class="pt-3 space-y-2">
                                    <div class="grid grid-cols-2 gap-2">
                                        <div><label>Nom association</label><input class="in text-xs" value="${E(s.name||accaDefaut())}" onchange="s.name=this.value.trim()||accaDefaut();saveState();renderAll()"></div>
                                        <div><label>Commune</label><input class="in text-xs" value="${E(s.commune||communeDefaut())}" onchange="s.commune=this.value.trim()||communeDefaut();s.weatherCityLabel=s.commune;saveState();renderAll()"></div>
                                    </div>
                                    <div class="grid grid-cols-3 gap-2">
                                        <div><label>Saison</label><input class="in text-xs" value="${E(s.seasonLabel||'2026-2027')}" onchange="s.seasonLabel=this.value.trim()||'2026-2027';saveState();renderAll()"></div>
                                        <div><label>Début</label><input type="date" class="in text-xs" value="${E(s.season||'2026-09-13')}" onchange="s.season=this.value;saveState();renderAll()"></div>
                                        <div><label>Fin</label><input type="date" class="in text-xs" value="${E(s.seasonEnd||'2027-02-28')}" onchange="s.seasonEnd=this.value;saveState();renderAll()"></div>
                                    </div>
                                    <button type="button" onclick="V2.nsOuvrir()" class="btn btn-accent w-full text-sm py-2.5">✨ Passer à la nouvelle saison</button>
                                    <div class="text-[11px] text-slate-500 leading-snug">En 5 étapes : dates, chasseurs reconduits ou masqués, documents à renouveler, attributions, puis validation avec sauvegarde.</div>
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
                                    <span>☁️ Sauvegardes &amp; exports</span>
                                    
                                </summary>
                                <div class="pt-3 space-y-3">
                                    ${(typeof V2 !== 'undefined' && V2.donneesCard) ? V2.donneesCard() : ''}
                                    <div class="grid grid-cols-2 gap-2">
                                        <button type="button" onclick="forceSyncFromServer()" class="btn text-xs py-2">🔄 Renvoyer mes données maintenant</button>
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
                                    <span class="text-[10.5px] font-bold text-slate-500 truncate">${E(s.weatherCityLabel || communeDefaut())}</span>
                                </summary>
                                <div class="pt-3 grid grid-cols-3 gap-2">
                                    <div><label>Lieu</label><input class="in text-xs" value="${E(s.weatherCityLabel||communeDefaut())}" onchange="s.weatherCityLabel=this.value;saveState();renderAll()"></div>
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
                                            <input id="chief-app-url" type="url" class="in text-xs flex-1" value="${E(s.appUrl || '')}" placeholder="https://votre-lien-application.fr" onchange="s.appUrl=this.value.trim();saveState();ChiefConsole.render()">
                                            ${(typeof window !== 'undefined' && window.location && /^https?:/i.test(window.location.href)) ? `<button type="button" class="btn btn-soft text-[11px] py-1 px-2.5 shrink-0" onclick="s.appUrl=window.location.href.split('#')[0];saveState();ChiefConsole.render()">URL actuelle</button>` : ''}
                                        </div>
                                    </div>
                                    <div>
                                        <div class="flex items-center justify-between gap-2">
                                            <label class="!m-0">Message SMS prédéfini (envoi de code)</label>
                                            <button type="button" class="text-[11px] font-extrabold underline text-[#b85d19] cursor-pointer" onclick="s.smsInviteTemplate='';saveState();ChiefConsole.render()">Réinitialiser</button>
                                        </div>
                                        <textarea rows="3" class="in text-xs mt-1" onchange="s.smsInviteTemplate=this.value;saveState();ChiefConsole.render()">${E(s.smsInviteTemplate || getDefaultSmsInviteTemplate())}</textarea>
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

                                    <div class="pt-2 mt-1 border-t border-dashed border-[#d9d1c1]"><button type="button" onclick="resetHunterPrefs()" class="btn btn-soft text-xs py-2 w-full">↺ Réinitialiser mes réglages d’affichage (ce téléphone)</button></div>
                                </div>
                            </details>


                        </div>
                    `;
                }

                // v327 : garder la position de l'écran (et des listes qui défilent) quand on choisit un poste dans un menu
                const _scr = el.scrollTop, _inner = [...el.querySelectorAll('.overflow-y-auto')].map(x => x.scrollTop), _tabKey = cTab + '|' + (typeof terrSub !== 'undefined' ? terrSub : '');
                const _html = hdrHtml + body; // v445 : rien n'a changé → on ne reconstruit pas l'écran (plus de clignotement)
                if (el._h === _html && el._hn && el._hn === el.firstElementChild && el._hk === _tabKey) return;
                el.innerHTML = _html; el._h = _html; el._hn = el.firstElementChild; el._hk = _tabKey;
                /* v497 : on remet la position seulement s'il y en a une, et après les petites icônes : une seule mise en page au lieu de deux */
                if (render._lastKey === _tabKey) {
                    if (_scr || _inner.some(Boolean)) { try { if (typeof V2 !== 'undefined' && V2.emDecor) V2.emDecor(el); } catch (e) {} }
                    if (_scr) el.scrollTop = _scr;
                    if (_inner.some(Boolean)) el.querySelectorAll('.overflow-y-auto').forEach((x, i) => { if (_inner[i]) x.scrollTop = _inner[i]; });
                }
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

            
