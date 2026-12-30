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
                        <div class="text-[11px] text-slate-600">Mets son téléphone : s’il crée un jour son compte ou son équipe avec ce numéro et le même code PIN, l’appli relie ses deux équipes, même si le nom est mal écrit.</div>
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
                const communeVal = ($('c-hcommune')?.value || s.commune || communeDefaut()).trim();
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
                    validationSaison: ($('c-hvalid')?.value || '').trim(), renouv: '',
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


            function togglePresence(hid) {
                const obj = sess();
                const key = String(hid);
                const h = (s.hunters || []).find(x => String(x.id) === key);
                const nextPres = !isHunterPresentForDate(h || { id: key }, D, SESS);
                const nowP = Date.now();
                if (h) {
                    Object.assign(h, presenceDemi(h, D, SESS, nextPres)); // v556 : sans toucher à l'autre demi-journée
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
                render();
                /* v497 : l'écran d'abord, l'envoi aux autres téléphones juste après (déjà gardé sur ce téléphone) */
                setTimeout(() => { try { if (typeof syncNow === 'function') syncNow(); } catch (e) {} }, 40);
            }

            function setHunterAbsent(hid) {
                const key = String(hid);
                const obj = sess();
                const h = (s.hunters || []).find(x => String(x.id) === key);
                const nowA = Date.now();
                if (h) {
                    Object.assign(h, presenceDemi(h, D, SESS, false)); // v556 : sans toucher à l'autre demi-journée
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
                render();
                /* v497 : l'écran d'abord, l'envoi aux autres téléphones juste après (déjà gardé sur ce téléphone) */
                setTimeout(() => { try { if (typeof syncNow === 'function') syncNow(); } catch (e) {} }, 40);
            }

            function setAllPresence(val) {
                const obj = sess();
                const at = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                const nowAll = Date.now();
                (s.hunters || []).forEach(h => {
                    if (!h || !h.id) return;
                    const key = String(h.id);
                    Object.assign(h, presenceDemi(h, D, SESS, Boolean(val))); // v556 : sans toucher à l'autre demi-journée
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
                let parsed = Math.max(0, parseInt(nextVal, 10) || 0);
                /* v510 : le total = sangliers de la liste + « boarReport » (ceux d'avant, hors liste). Saisir un total règle seulement boarReport */
                const dansListe = boarListe(s);
                if (parsed < dansListe && !(opts && opts.skipRender && String(parsed).length < String(dansListe).length)) { try { V2.toast('La liste compte déjà ' + dansListe + ' sangliers. Pour descendre plus bas, supprime le tir en trop dans la liste.'); } catch (e) {} }
                s.boarReport = Math.max(0, parsed - dansListe);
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

            /* v539 : on touche l'animal (le bon code de bague se met tout seul), puis on écrit le nombre de bagues de chaque plan */
            const ESP_BASE = [['Cerf', 'CEM'], ['Biche', 'CEF'], ['Daguet', 'CEJ'], ['Cerf indéterminé', 'CEI'], ['Chevreuil', 'CHI'], ['Isard', 'ISA'], ['Mouflon', 'MOI'], ['Daim', 'DAI']];
            function especeChoix() {
                const T = (s.tags || []).filter(t => t && t.c), l = T.map(t => ({ c: String(t.c), l: V2.bagNom(t) + (T.some(q => q !== t && V2.bagNom(q) === V2.bagNom(t)) ? ' ' + t.c : ''), t }));
                ESP_BASE.forEach(([n, c]) => { if (!l.some(x => x.c.toUpperCase() === c || x.l === n || aniCle(x.t || { c: x.c, l: x.l }) === aniCle({ c, l: n }))) l.push({ c, l: n, t: null }); });
                return l;
            }
            function especePick(c) { window._esOuv = true; window._esF = window._esF && window._esF.c === c ? null : { c, v: {} }; render(); const g = document.querySelector('#es-form .es-g'); if (g) g.scrollIntoView({ block: 'center' }); }
            function especeReste(v, u) { const a = Math.max(0, parseInt(v, 10) || 0); return (u ? u + ' déjà tirée' + (u > 1 ? 's' : '') + ' · ' : '') + (u > a ? 'dépassé de ' + (u - a) : 'reste ' + (a - u)); }
            /* v540 : deux lignes pour le même animal -> une seule, sans perdre ni bague ni tir */
            function especeReunir(code) {
                const l = aniDoubles().find(q => q.some(t => String(t.c) === String(code))); if (!l) return;
                const g = l.find(t => ANI_CLE[String(t.c).toUpperCase()]) || l.slice().sort((a, b) => gTot(b) - gTot(a))[0], v = gSources().map(x => [x, Math.max(...l.map(t => gAttr(t, x.id)))]);
                if (!confirm(V2.bagNom(g) + ' (' + g.c + ') : ' + v.map(([x, n]) => x.nom + ' ' + n).join(', ') + ' bagues attribuées.\n\nTu pourras changer ces nombres après. On réunit ?')) return;
                v.forEach(([x, n]) => gSetAttr(g, x.id, n)); const old = l.filter(t => t !== g).map(t => String(t.c));
                (s.kills || []).forEach(k => { if (k && old.includes(String(k.code || ''))) k.code = g.c; }); s.tags = s.tags.filter(t => t && (t === g || !l.includes(t)));
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false); saveState({ immediate: true }); render(); V2.toast && V2.toast('✓ ' + V2.bagNom(g) + ' : une seule ligne');
            }
            function especeFormHtml() {
                const F = window._esF, L = especeChoix(), src = gSources(), K = gKillsSaison(), x = F && F.c !== '+' ? L.find(y => y.c === F.c) : null, act = F && (F.c === '+' || x);
                const nb = (id, nom, a, P) => { const u = x && x.t ? gUsed(x.t, id, K) : 0; return `<label class="es-n"><span><i style="background:${P.fg}"></i><b>${E(nom)}<small id="es-r-${E(id)}">${especeReste(F.v[id] != null ? F.v[id] : a, u)}</small></b></span><input id="c-sp-src-${E(id)}" type="number" inputmode="numeric" min="0" class="in" value="${E(F.v[id] != null ? F.v[id] : a || '')}" placeholder="0" oninput="window._esF.v['${E(id)}']=this.value;document.getElementById('es-r-${E(id)}').textContent=ChiefConsole.especeReste(this.value,${u})" aria-label="Bagues ${E(nom)}"></label>`; };
                return `<details class="sheet !p-2.5" id="es-form" style="border-top:3px solid #153b2e" ${window._esOuv ? 'open' : ''} ontoggle="window._esOuv=this.open">
                    <summary class="font-display font-extrabold text-xs text-[#13251e] cursor-pointer list-none flex items-center justify-between gap-2"><span>➕ Ajouter une espèce et ses bagues</span><span class="text-[11px] font-extrabold text-[#235946]">+</span></summary>
                    <div class="pt-2 space-y-2.5">
                        <div class="kf-lab">1 · Touche l’animal</div>
                        <div class="kf-sp">${L.map(y => { const im = V2.bagImg({ c: y.c, l: y.l }), n = y.t ? gTot(y.t) : 0, r = y.t ? src.reduce((z, q) => z + Math.max(0, gAttr(y.t, q.id) - gUsed(y.t, q.id, K)), 0) : 0; return `<button type="button" data-es="${E(y.c)}" class="${F && F.c === y.c ? 'on' : ''}" onclick="ChiefConsole.especePick('${E(y.c)}')">${im ? `<img class="ani" src="${im}" alt="">` : ''}${E(y.l)}<small>${y.t ? (n ? 'reste ' + r + ' / ' + n : 'pas de bague') : 'à ajouter'}</small></button>`; }).join('')}<button type="button" data-es="+" class="${F && F.c === '+' ? 'on' : ''}" onclick="ChiefConsole.especePick('+')">Autre<small>espèce</small></button></div>
                        ${act ? `${F.c === '+' ? `<div class="grid grid-cols-2 gap-2"><div><label>Nom de l’espèce</label><input id="c-sp-label" class="in" value="${E(F.nom || '')}" oninput="window._esF.nom=this.value" placeholder="ex. Chamois"></div><div><label>Code de la bague</label><input id="c-sp-code" class="in uppercase" value="${E(F.code || '')}" oninput="window._esF.code=this.value" placeholder="facultatif"></div></div>` : !x.t ? `<div><label>Nom affiché</label><input id="c-sp-label" class="in" maxlength="40" value="${E(F.nom != null ? F.nom : x.l)}" oninput="window._esF.nom=this.value"></div><div><label>Code écrit sur la bague</label><input id="c-sp-code" class="in uppercase" value="${E(F.code != null ? F.code : x.c)}" oninput="window._esF.code=this.value"></div>` : ''}
                        <div class="kf-lab">2 · Nombre de bagues attribuées</div>
                        ${src.length ? '' : `<div><label>Nom du plan de chasse</label><input id="c-sp-plan" class="in" maxlength="24" value="${E(F.plan != null ? F.plan : 'ACCA')}" oninput="window._esF.plan=this.value"></div>`}
                        <div class="es-g">${src.length ? src.map(q => nb(q.id, q.nom, x && x.t ? gAttr(x.t, q.id) : 0, gSrcPal(q.id))).join('') : nb('A', 'Bagues', 0, { fg: '#153b2e' })}</div>
                        <button type="button" onclick="ChiefConsole.addSpeciesQuota()" class="btn w-full text-sm py-2.5">✓ ${x && x.t ? 'Enregistrer' : 'Ajouter au plan de chasse'}</button>` : ''}
                    </div></details>`;
            }
            function addSpeciesQuota() {
                const F = window._esF; if (!F) return;
                const x = F.c === '+' ? null : especeChoix().find(y => y.c === F.c), val = id => $(id) ? String($(id).value || '').trim() : '';
                const label = (x && x.t ? x.l : val('c-sp-label') || (x ? x.l : '')).replace(/[<>]/g, '').slice(0, 40); if (!label) return alert('Écris le nom de l’espèce.');
                if (!Array.isArray(s.tags)) s.tags = [];
                const net = c => stripAccents(c).toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 8);
                let t = x && x.t; const code = t ? t.c : net(val('c-sp-code')) || (x ? x.c : net(label).slice(0, 4)) || 'ESP' + (s.tags.length + 1);
                if (!t) { const d = s.tags.find(y => y && net(y.c) === code); if (d) { if (net(V2.bagNom(d)) !== net(label)) return alert('Le code ' + code + ' sert déjà pour « ' + V2.bagNom(d) + ' ». Choisis un autre code.'); t = d; } }
                const plan = gSources().length ? '' : val('c-sp-plan').replace(/[<>]/g, '').slice(0, 24) || 'ACCA', ids = plan ? ['A'] : gSources().map(q => q.id);
                const V = ids.map(id => [id, val('c-sp-src-' + id)]).filter(q => q[1] !== '');
                if (!t && !V.some(q => parseInt(q[1], 10) > 0)) return alert('Écris le nombre de bagues attribuées.');
                if (plan) s.gibierSources = [{ id: 'A', nom: plan, sous: 'Plan de chasse' }];
                if (!t) { t = { c: code, l: label, q: 0, o: 0 }; s.tags.push(t); }
                V.forEach(([id, v]) => gSetAttr(t, id, v)); /* une case laissée vide ne change rien */
                const vu = gSrcId(window._resteSrc), la = ids.filter(id => gAttr(t, id) > 0); if (la.length && !la.includes(ids.includes(vu) ? vu : ids[0])) window._resteSrc = la[0]; /* on montre le plan où elle vient d'être ajoutée */
                window._esF = null; window._esOuv = false;
                if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                saveState({ immediate: true });
                render();
                V2.toast && V2.toast('✓ ' + label + ' : ' + (ids.filter(id => gAttr(t, id) > 0).map(id => gSrcName(id) + ' reste ' + Math.max(0, gAttr(t, id) - gUsed(t, id, gKillsSaison())) + ' sur ' + gAttr(t, id)).join(', ') || 'pas de bague'));
                const h = document.getElementById('reste-chef'); if (h) h.scrollIntoView({ block: 'start' });
            }

            /* v559 : le chef choisit le nom affiché. Le code de la bague ne change pas : les bagues, les tirs et leur compte restent les mêmes */
            function especeNom(code, v) {
                const t = (s.tags || []).find(x => x && String(x.c) === String(code)); if (!t || !isChiefAuthenticated()) return;
                const nom = String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40), cle = n => stripAccents(n).toLowerCase(); if (!nom) return alert('Écris le nom de l’animal.');
                const fin = () => { window._resteNom = null; window._resteEdit = null; }; if (nom === V2.bagNom(t)) { fin(); return render(); }
                if (s.tags.some(x => x && x !== t && cle(V2.bagNom(x)) === cle(nom))) return alert('« ' + nom + ' » existe déjà dans le plan de chasse.');
                const l0 = t.l, n0 = aniDoubles().length; t.l = nom; if (aniDoubles().length > n0) { t.l = l0; return alert('Ce nom désigne un animal qui est déjà dans le plan de chasse.'); }
                fin(); if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false);
                saveState({ immediate: true }); render(); V2.toast && V2.toast('✓ Nom changé : ' + nom);
            }

            function delSpeciesQuota(code) {
                if (!Array.isArray(s.tags)) return;
                { const t0 = s.tags.find(x => x && String(x.c) === String(code)); if (!confirm('Supprimer l’espèce « ' + ((t0 && (t0.l || t0.c)) || code) + ' » du plan de chasse ?\n\nSes bagues attribuées seront retirées. Les tirs déjà déclarés restent dans l’historique.')) return; } // v369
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

