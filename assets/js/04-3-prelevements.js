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
                    ${aniPlan().map(([n, c]) => `<option value="${E(n)}" data-code="${E(c)}">${E(aniLib(n, c))}${c ? ' (' + E(c) + ')' : ' (sans bague · hors plan de chasse)'}</option>`).join('')}
                </select>
                <div class="kf-sp" id="${prefix}spb">
                    ${aniPlan().map(([n, c], i) => `<button type="button" data-v="${E(n)}" class="${i === 0 ? 'on' : ''}" onclick="kfPick('${prefix}',this)">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco(n) : ''}${E(aniLib(n, c))}<small>${c ? V2.npReste(c) : 'sans bague'}</small></button>`).join('')}
                </div>
                ${aniPlan().length < aniListe().length ? `<div class="kf-hors">${chiefMode ? `<button type="button" onclick="V2.kfTout('${prefix}')">Un animal hors du plan ?</button>` : 'Un autre animal a été tiré ? Préviens le chef, il peut le noter.'}</div>` : ''}
                <div id="${prefix}ring" class="hidden kf-ring">
                    <div class="kf-lab">Bague · plan de chasse</div>
                    <select id="${prefix}src" class="in hidden">${aniPlans().map(x => `<option value="${E(x.id)}">${E(x.nom)}</option>`).join('')}</select>
                    <div class="kf-src${aniPlans().length < 2 ? ' hidden' : ''}" id="${prefix}srcb">${aniPlans().map((x, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-v="${E(x.id)}" onclick="kfSrc('${prefix}',this)">${E(x.nom)}</button>`).join('')}</div>
                    <input id="${prefix}br" class="kf-br" placeholder="N° de bague" autocomplete="off" autocapitalize="characters" enterkeyhint="done">
                </div>
                <div class="kf-lab">2 · Tireur et poste</div>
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
        /* v505 : numéro d'un tir = « k » + 13 chiffres (forme attendue par le serveur de notifications, NE PAS CHANGER), avec jusqu'à 1 s de hasard pour que deux téléphones ne tombent pas sur le même */
        function killId() {
            const pris = new Set((s.kills || []).map(k => k && String(k.id)));
            let id; do { id = 'k' + (Date.now() - Math.floor(Math.random() * 1000)); } while (pris.has(id));
            return id;
        }
        function submitKillForm(e, prefix) {
            e.preventDefault();
            const fForm = e.target;
            if (fForm && fForm.dataset && fForm.closest && fForm.closest('#mc') && fForm.dataset.envoye) return; /* v504 : double appui = un seul tir */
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
            if (fForm && fForm.dataset) fForm.dataset.envoye = '1';
            s.kills.push({
                id: killId(), /* v505 : « k » + 13 chiffres obligatoire, sinon le serveur n'envoie pas la notification */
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
            if (fForm && fForm.dataset && !(fForm.closest && fForm.closest('#mc'))) delete fForm.dataset.envoye;
            /* v504 : la fenêtre se ferme et on confirme ; avant, elle restait ouverte et on pouvait croire que rien n'était parti */
            if (fForm && fForm.closest && fForm.closest('#mc')) {
                closeModal();
                try { V2.toast('✓ ' + sp + (br ? ', bague n° ' + br + ',' : '') + (navigator.onLine === false || window._fbConn === false ? ' enregistré : partira dès le retour du réseau' : isChiefAuthenticated() ? ' enregistré' : ' envoyé au chef')); } catch (x) {}
            }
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
            if (k.validated) return false; /* v464 : validé par le chef → verrouillé pour le chasseur */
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

        /* V 1.104 : toucher un prélèvement déjà noté ouvre sa fiche, pour ajouter le poids, la bague… Les boutons et la photo de la ligne gardent leur rôle. `retour` = [date, séance] : la fenêtre de la séance se rouvre ensuite. */
        let tirRetour = null;
        function tirTouche(k, retour) {
            if (!k || !k.id || !canUserModifyKill(k)) return '';
            return ` role="button" tabindex="0" data-tir="${E(k.id)}"${retour ? ` data-ret="${E(retour.join('|'))}"` : ''} aria-label="${E('Modifier : ' + (k.sp || 'prélèvement'))}" onclick="tirOuvre(event, this)" onkeydown="if(event.key==='Enter'&&event.target===this)tirOuvre(event, this)"`;
        }
        function tirOuvre(ev, el) {
            if (ev && ev.target && ev.target !== el && ev.target.closest('button,a,input,select,img[onclick]')) return;
            const ret = el.dataset.ret ? el.dataset.ret.split('|') : null, tape = {};
            if (ret) document.querySelectorAll('#mc [id^="he-"]').forEach(c => { if ('value' in c && c.type !== 'checkbox' && c.type !== 'button') tape[c.id] = c.value; });
            openEditKillModal(el.dataset.tir);
            tirRetour = ret ? [ret[0], ret[1], tape] : null;
        }

        function openEditKillModal(killId) {
            const k = (s.kills || []).find(x => x && String(x.id) === String(killId));
            if (!k) return;
            if (!canUserModifyKill(k)) {
                alert('Vous ne pouvez modifier que vos propres prélèvements.');
                return;
            }
            tirRetour = null;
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
                        ${aniListe(k).map(([n, c]) => `<option value="${E(n)}" data-code="${E(c)}" ${k.sp === n ? 'selected' : ''}>${E(n)}${c ? ' (' + E(c) + ')' : ' (sans bague)'}</option>`).join('')}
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
                        <input id="ek_w" type="number" inputmode="decimal" min="0" step="any" class="in" value="${E(k.w || '')}" placeholder="Ex. 65">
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
            const brNeuf = $('ek_sp')?.value !== 'Sanglier' ? ($('ek_br')?.value || '').trim() : '';
            if (brNeuf && brNeuf !== String(prev.br || '').trim() && typeof V2 !== 'undefined' && V2.bagueDeja) {
                const o = $('ek_sp').selectedOptions?.[0], dj = V2.bagueDeja(brNeuf, $('ek_sp').value !== prev.sp ? (o?.dataset?.code || '') : (prev.code || ''), $('ek_src')?.value || 'A');
                if (dj && String(dj.id) !== String(killId) && !confirm(`La bague ${brNeuf} est déjà notée : ${dj.sp} du ${fd(dj.date)}${dj.tireur ? ', ' + dj.tireur : ''}.\n\nEnregistrer quand même ?`)) { V2._svAlert = true; return; } /* rien n'est enregistré : la fiche reste ouverte */
            }
            const spEl = $('ek_sp');
            const sp = spEl ? spEl.value : prev.sp;
            const code = spEl && sp !== prev.sp ? (spEl.selectedOptions?.[0]?.dataset?.code || '') : (prev.code || spEl?.selectedOptions?.[0]?.dataset?.code || '');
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

            /* poste noté autrefois et retiré depuis : absent de la liste, on garde ce qui était écrit */
            const vieuxPoste = !pid && prev.poste && !(s.postes || []).some(x => String(x.id) === String(prev.posteId || ''));
            s.kills[idx] = {
                ...prev,
                sp,
                code,
                src,
                br,
                hunterId: hid,
                tireur: h ? hn(h) : (prev.tireur || ''),
                posteId: vieuxPoste ? prev.posteId : pid,
                poste: vieuxPoste ? prev.poste : p ? `${p.numero} ${p.nom || ''}`.trim() : '',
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
            const ret = tirRetour;
            tirRetour = null;
            if (!ret) closeModal();
            renderAll();
            try { if (tab === 'chef' && isChiefAuthenticated()) ChiefConsole.render(); } catch (err) {}
            try { if (V2.LOC && V2.LOC.on) V2.locMaj(true); } catch (err) {}
            try { V2.calDraw(); } catch (err) {} /* le calendrier, s'il est ouvert */
            if (ret) {
                V2._svAlert = true; /* sinon la séance rouverte serait refermée avec la fiche */
                openEditHistoSessionModal(ret[0], ret[1]);
                Object.keys(ret[2]).forEach(id => { const c = $(id); if (c) c.value = ret[2][id]; }); /* ce qui était déjà tapé dans la séance */
                V2.toast('✓ Enregistré');
            }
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

