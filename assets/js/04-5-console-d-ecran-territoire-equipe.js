                                   } else if (cTab === 'territoire') {
                    const zOpts = zid => `<option value="">— Zone —</option>` + zonesChoix().map(z => `<option value="${E(z.id)}" ${String(z.id) === String(zid) ? 'selected' : ''}>${E(z.nom)}</option>`).join('');
                    const pList = postFilter === 'unassigned' ? (s.postes || []).filter(p => posteZones(p).length === 0) : (s.postes || []);
                    body = `
                        <div class="seg-bar ter-retour"><button type="button" onclick="subTabs.territoire='map';go('territoire')" class="seg-btn">🗺 Carte interactive</button><button type="button" class="seg-btn active">📍 Postes &amp; Zones</button></div>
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
                                    <button type="submit" class="btn col-span-3 text-xs py-2">+ Dessiner la zone sur la carte</button>
                                </form>
                                <button type="button" onclick="V2.impPick()" class="btn btn-soft w-full text-xs py-2">📥 Importer une zone (GPX, KML, KMZ ou GeoJSON)</button>
                                ${(typeof V2 !== 'undefined' && V2.poiList) ? V2.poiList() : ''}
                                <input type="search" class="in text-sm" placeholder="🔍 Rechercher une zone ou un poste…" oninput="V2.srch(this.value,'c-zone-list')" style="min-height:42px">
                                <div id="c-zone-list" class="space-y-1.5">
                                    ${(s.zones || []).map(z => `<div class="sheet-alt space-y-1.5 text-xs">
                                        <div class="flex items-center justify-between gap-2">
                                            <input type="color" value="${E(z.col || '#16a34a')}" onchange="ChiefConsole.editZoneColor('${E(z.id)}',this.value)" class="w-7 h-7 rounded cursor-pointer border border-[#d9d1c1] bg-transparent shrink-0" title="Couleur de la zone"><select onchange="V2.zoneSetType('${E(z.id)}',this.value)" class="in !w-auto !py-1 !px-1.5 text-[11px] font-bold" title="Type de zone">${Object.entries(V2.ZTYPE).map(([k, l]) => `<option value="${k}" ${(z.type || 'battue') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
                                            <textarea rows="1" class="in zn-nom !py-1.5 !px-2 text-[13px] font-bold flex-1" onchange="ChiefConsole.renameZone('${E(z.id)}',this.value.replace(/\n/g,' '))" oninput="this.style.height='auto';this.style.height=this.scrollHeight+'px'" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur()}">${E(z.nom)}</textarea>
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
                                        ${V2.lgZoneHtml ? V2.lgZoneHtml(z) : ''}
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
                                <div id="c-post-list" class="max-h-96 overflow-y-auto">
                                    ${V2.lgGroup(pList, 'space-y-1.5', p => {
                                        const zl = posteZones(p);
                                        const curHid = obj.as[p.id] || '';
                                        return `<div class="sheet-alt text-xs space-y-1.5">
                                            <div class="flex items-center justify-between gap-2">
                                                <b>${E(p.numero)} ${p.nom ? '· ' + E(p.nom) : ''}</b>
                                                <button type="button" onclick="ChiefConsole.delPost('${E(p.id)}')" class="btn btn-danger text-[11px] py-0.5 px-2">✕</button>
                                            </div>
                                            <div><div class="text-[11px] font-bold text-[#4B5B54] mb-1">Zones du poste (plusieurs possibles)</div><div class="flex flex-wrap gap-1.5">${zonesChoix().length ? zonesChoix().map(z => { const on = zl.map(String).includes(String(z.id)); return `<button type="button" onclick="ChiefConsole.togglePostZone('${E(p.id)}','${E(z.id)}')" class="btn ${on ? '' : 'btn-soft'} text-[11px] py-1 px-2.5" style="${on ? '' : 'opacity:.85'}">${on ? '✓ ' : ''}${E(z.nom || 'Zone')}</button>`; }).join('') : '<span class="text-[11px] text-slate-500">Aucune zone créée</span>'}</div></div>
                                            ${V2.lgSelHtml(p)}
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
                                    }, '')}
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
                            : '';

                        const ouv = window._npEq === String(h.id) || isEd || isExp, telH = String(h.telephone || '').replace(/[^+\d]/g, '');
                        return `<div class="sheet-alt np-m text-xs ${ouv ? 'ouv' : ''} ${cardToneClass}">
                            <div class="np-ml"><button type="button" class="np-mn" aria-expanded="${ouv}" onclick="V2.npFiche('${E(h.id)}')">${V2.pfAv ? V2.pfAv(h.id, 42, hn(h)) : ''}<span><b>${E(hn(h))}</b><small class="${isMissing ? 'ko' : ''}">${isGuestCard ? 'Invité' : isMissing ? E(missingReasons.join(' · ')) : E(h.role || 'Posté')}${postObj ? ' · poste ' + E(V2.npNum(postObj)) : ''}${ack ? ' · signé' : ''}</small></span></button><button type="button" data-pres-btn="${E(h.id)}" onclick="ChiefConsole.togglePresence('${E(h.id)}')" class="np-mp ${pres ? 'on' : ''}" aria-pressed="${pres}">${pres ? '✓ Présent' : 'Absent'}</button></div>
                            ${ouv ? `<div class="space-y-1.5">
                                    <div class="text-[11px] text-slate-600">ID : <b>${E(getHunterLoginId(h) || '—')}</b> · Permis : <b>${E(pInfo.numero || (pInfo.photoJointe ? 'Photo jointe' : 'Manquant'))}</b> · Tél : <b>${E(h.telephone || 'Manquant')}</b>${ack ? ` · <b class="text-[#153b2e]">Émargé ${E(ack.at)}</b>` : ''}</div>
                                    ${(typeof V2 !== 'undefined' && V2 && V2.seenHtml) ? V2.seenHtml(h.id) : ''}
                                    ${(typeof V2 !== 'undefined' && V2 && V2.notifHtml) ? V2.notifHtml(h.id) : ''}
                                <div class="np-mb">
                                    ${telH ? `<a href="tel:${E(telH)}" class="btn">Appeler</a>` : ''}
                                    <button type="button" onclick="sendHunterCodeBySms('${E(h.id)}')" class="btn btn-accent">SMS</button>
                                    <button type="button" onclick="V2.pfFiche && V2.pfFiche('${E(h.id)}')" class="btn btn-soft">Profil</button>
                                    <button type="button" onclick="ChiefConsole.toggleEditTeamHunter('${E(h.id)}')" class="btn btn-soft">${isEd ? 'Fermer' : 'Modifier'}</button>
                                    ${(typeof V2 !== 'undefined' && V2.nsMasquer && !V2.nsChef(h)) ? `<button type="button" onclick="V2.nsMasquer('${E(h.id)}')" class="btn btn-soft" title="Masquer ce chasseur (il ne pourra plus se connecter, son historique est gardé)">Masquer</button>` : ''}
                                    <button type="button" onclick="ChiefConsole.delHunter('${E(h.id)}')" class="btn btn-danger" aria-label="Supprimer ${E(hn(h))}">Supprimer</button>
                                </div>
                            </div>` : ''}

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
                                    <input id="c-hcommune" class="in" value="${E(s.commune || communeDefaut())}" placeholder="Commune">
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
                                    <button type="button" onclick="eqScope=(eqScope==='missing'?'all':'missing');ChiefConsole.render()" class="btn ${missingOnly ? 'btn-danger' : 'btn-soft'} text-[11px] py-1 px-2">⚠️ Incomplets (${missingTotal})</button>
                                    <button type="button" onclick="ChiefConsole.setAllPresence(true)" class="btn btn-soft text-[11px] py-1 px-2">Tous présents</button>
                                    <button type="button" onclick="ChiefConsole.setAllPresence(false)" class="btn btn-soft text-[11px] py-1 px-2">Tous absents</button>
                                </div>
                            </div>
                            ${(typeof V2 !== 'undefined' && V2 && V2.notifTotalHtml) ? V2.notifTotalHtml() : ''}
                            <input type="search" class="in text-xs" value="${E(eqQ)}" placeholder="Rechercher un chasseur, téléphone ou n° permis..." oninput="ChiefConsole.setEqQ(this.value)">
                            <div class="space-y-1.5">
                                ${list.length ? list.map(h => renderMemberCardHtml(h, false)).join('') : '<div class="text-xs text-slate-400">Aucun chasseur trouvé avec ce filtre.</div>'}
                                ${(typeof V2 !== 'undefined' && V2.nsMasquesHtml) ? V2.nsMasquesHtml() : ''}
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
