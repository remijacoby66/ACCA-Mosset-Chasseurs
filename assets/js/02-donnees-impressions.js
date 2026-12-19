// Carnet d’Or — partie 2/8 (02-donnees-impressions). Découpé de index.html sans changement de code.


        function printCarnetFicheNow(mode = 'day', targetDate = D) {
            const html = buildCarnetFicheHtml(mode, targetDate);
            const win = window.open('', '_blank');
            if (!win) {
                downloadCarnetFicheHtml(mode, targetDate);
                return;
            }
            win.document.open();
            win.document.write(html);
            win.document.close();
            win.focus();
            setTimeout(() => {
                try { win.print(); } catch (e) {}
            }, 350);
        }

        function openCarnetPrintExportModal() {
            const battuesObj = (s.battues && typeof s.battues === 'object') ? s.battues : {};
            const availDates = Object.keys(battuesObj).sort().reverse();
            const selDate = availDates.includes(D) ? D : (availDates[0] || D);

            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <h3 class="font-display font-extrabold text-lg text-[#13251e]">📋 Carnet de battue · Impression &amp; Fiche</h3>
                        <div class="text-xs font-bold text-[#235946]">Choisissez un jour de chasse ou toutes les battues de la saison</div>
                    </div>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                </div>
                <div class="space-y-3 pt-1 text-xs">
                    <div>
                        <label>Jour de chasse à télécharger / imprimer</label>
                        <select id="carnet-export-date-sel" class="in text-xs font-bold">
                            ${(availDates.length ? availDates : [selDate]).map(dIso => `<option value="${E(dIso)}" ${dIso === selDate ? 'selected' : ''}>${fd(dIso)} · ${E(getHuntDayInfo(dIso).dayName)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="sheet-alt space-y-2">
                        <div class="font-extrabold text-[#153b2e]">🎯 Jour sélectionné uniquement</div>
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" onclick="downloadCarnetFicheHtml('day', $('carnet-export-date-sel').value)" class="btn text-xs py-2 px-2.5 text-center">⬇️ Télécharger fiche jour</button>
                            <button type="button" onclick="printCarnetFicheNow('day', $('carnet-export-date-sel').value)" class="btn btn-accent text-xs py-2 px-2.5 text-center">🖨 Imprimer / PDF jour</button>
                        </div>
                    </div>
                    <div class="sheet-alt space-y-2">
                        <div class="font-extrabold text-[#9a470e]">📚 Totalité des battues enregistrées</div>
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" onclick="downloadCarnetFicheHtml('all', $('carnet-export-date-sel').value)" class="btn btn-soft text-xs py-2 px-2.5 text-center">⬇️ Télécharger tout</button>
                            <button type="button" onclick="printCarnetFicheNow('all', $('carnet-export-date-sel').value)" class="btn btn-soft text-xs py-2 px-2.5 text-center">🖨 Imprimer / PDF tout</button>
                        </div>
                    </div>
                </div>
            `;
            $('modal').classList.remove('hidden');
        }

        function exportEssentialChiefDataFile(scope = 'all') {
            if (scope === 'stats') {
                const kills = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
                const lines = ['Date;Seance;Espece;Code;Origine;Tireur;Poste;Poids;Bracelet'];
                kills.forEach(k => {
                    lines.push([
                        k.date || '',
                        k.session === '2' ? 'Apres-midi' : 'Matin',
                        k.sp || '',
                        k.code || '',
                        k.src || '',
                        k.tireur || '',
                        k.poste || '',
                        k.w || '',
                        k.br || ''
                    ].map(csvEscapeCell).join(';'));
                });
                triggerDownloadFile(`statistiques-completes-${D}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
            } else if (scope === 'equipe') {
                const hunters = Array.isArray(s.hunters) ? s.hunters.filter(Boolean) : [];
                const lines = ['Prenom;Nom;Role;Telephone;Permis;Identifiant;Email;Adresse'];
                hunters.forEach(h => {
                    const pInfo = getPermitInfo(h);
                    lines.push([
                        h.prenom || '',
                        h.nom || '',
                        h.role || '',
                        h.telephone || '',
                        pInfo.numero || '',
                        getHunterLoginId(h) || '',
                        h.email || '',
                        h.adresse || ''
                    ].map(csvEscapeCell).join(';'));
                });
                triggerDownloadFile(`equipe-chasseurs-${D}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
            } else if (scope === 'territoire') {
                const zones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
                const postes = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
                const features = [];
                zones.forEach(z => {
                    if (Array.isArray(z.pts) && z.pts.length >= 3) {
                        const ring = [...z.pts.map(pt => [Number(pt[1]), Number(pt[0])]), [Number(z.pts[0][1]), Number(z.pts[0][0])]];
                        features.push({
                            type: 'Feature',
                            properties: { kind: 'zone', id: z.id, nom: z.nom || '', couleur: z.col || '#235946' },
                            geometry: { type: 'Polygon', coordinates: [ring] }
                        });
                    }
                });
                postes.forEach(p => {
                    if (Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))) {
                        features.push({
                            type: 'Feature',
                            properties: { kind: 'poste', id: p.id, numero: p.numero || '', nom: p.nom || '', zoneId: p.zoneId || '', zone2Id: p.zone2Id || '' },
                            geometry: { type: 'Point', coordinates: [Number(p.lng), Number(p.lat)] }
                        });
                    }
                });
                triggerDownloadFile(`zones-postes-${D}.geojson`, JSON.stringify({ type: 'FeatureCollection', features }, null, 2), 'application/geo+json;charset=utf-8');
            } else if (scope === 'carnets') {
                const lines = ['Date;Seance;Secteur;Chef_de_battue;Debut_traque;Fin_traque;Cloture;Consignes'];
                const battuesObj = s.battues && typeof s.battues === 'object' ? s.battues : {};
                Object.keys(battuesObj).sort().forEach(dateKey => {
                    const dayRec = battuesObj[dateKey] || {};
                    const sessionsObj = dayRec.sessions && typeof dayRec.sessions === 'object' ? dayRec.sessions : {};
                    ['1', '2'].forEach(sn => {
                        const sessObj = sessionsObj[sn];
                        if (!sessObj) return;
                        const zObj = (s.zones || []).find(z => String(z.id) === String(sessObj.zoneId || ''));
                        const secteurLabel = (zObj && zObj.nom) || sessObj.secteur || '';
                        lines.push([
                            dateKey,
                            sn === '2' ? 'Apres-midi' : 'Matin',
                            secteurLabel,
                            sessObj.chefBattue || '',
                            sessObj.heureDebutTraque || '',
                            sessObj.heureFinTraque || '',
                            sessObj.heureCloture || '',
                            sessObj.consignes || ''
                        ].map(csvEscapeCell).join(';'));
                    });
                });
                triggerDownloadFile(`carnets-battues-${D}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
            } else {
                exportHunterJsonBackup();
                return;
            }
            const msg = `✓ Fichier (${scope}) téléchargé.`;
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function importStatsFile(inp, mode = 'category') {
            const f = inp && inp.files && inp.files[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = ev => {
                try {
                    const rawText = String(ev.target.result || '').trim();
                    if (!rawText) {
                        alert('Le fichier sélectionné est vide.');
                        return;
                    }
                    if (!Array.isArray(s.kills)) s.kills = [];
                    let addedCount = 0;
                    let addedCombinedTotal = 0;

                    if (rawText.startsWith('{') || rawText.startsWith('[')) {
                        const parsed = JSON.parse(rawText);
                        if (mode === 'combined') {
                            const totalVal = typeof parsed === 'number'
                                ? parsed
                                : Number(parsed?.combinedTotal ?? parsed?.total ?? parsed?.allGameTotal ?? parsed?.boarSeasonTotal ?? 0);
                            if (!Number.isFinite(totalVal) || totalVal < 0) {
                                alert('Total confondu invalide dans le fichier JSON.');
                                return;
                            }
                            const currentDeclared = s.kills.length;
                            const needed = Math.max(0, Math.round(totalVal) - currentDeclared);
                            for (let i = 0; i < needed; i++) {
                                s.kills.push({
                                    id: 'k_imp_comb_' + Date.now() + '_' + i,
                                    date: D,
                                    session: SESS,
                                    sp: 'Sanglier',
                                    code: '',
                                    src: 'B',
                                    tireur: 'Import total confondu',
                                    poste: '',
                                    posteId: '',
                                    w: '',
                                    br: '',
                                    importedCombined: true
                                });
                                addedCount++;
                            }
                            addedCombinedTotal = Math.round(totalVal);
                        } else {
                            const entries = Array.isArray(parsed)
                                ? parsed
                                : (Array.isArray(parsed?.kills) ? parsed.kills : (Array.isArray(parsed?.stats) ? parsed.stats : (parsed?.categories && typeof parsed.categories === 'object' ? Object.entries(parsed.categories).map(([categorie, count]) => ({ categorie, count })) : [])));
                            entries.forEach((item, idx) => {
                                if (!item) return;
                                const qty = Math.max(1, parseInt(item.count ?? item.total ?? item.quantite ?? item.quantité ?? item.qte ?? item.nb ?? 1, 10) || 1);
                                const inferred = inferSpeciesFromCodeOrLabel(item.code || item.tag || '', item.sp || item.espece || item.espèce || item.categorie || item.catégorie || item.gibier || '');
                                const isBoar = inferred.sp === 'Sanglier';
                                const rowDate = String(item.date || D).slice(0, 10) || D;
                                const rowSess = (String(item.session || SESS) === '2') ? '2' : '1';
                                const rowSrc = isBoar ? 'B' : ((String(item.src || 'A').toUpperCase() === 'O') ? 'O' : 'A');
                                for (let c = 0; c < qty; c++) {
                                    s.kills.push({
                                        id: 'k_imp_' + Date.now() + '_' + idx + '_' + c,
                                        date: rowDate,
                                        session: rowSess,
                                        sp: inferred.sp,
                                        code: isBoar ? '' : (item.code || inferred.code || ''),
                                        src: rowSrc,
                                        tireur: String(item.tireur || item.chasseur || 'Import statistiques').trim(),
                                        poste: String(item.poste || '').trim(),
                                        posteId: String(item.posteId || '').trim(),
                                        w: String(item.w ?? item.poids ?? '').trim(),
                                        br: String(item.br ?? item.bracelet ?? '').trim()
                                    });
                                    addedCount++;
                                }
                            });
                        }
                    } else {
                        const rows = parseDelimitedStatsRows(rawText);
                        if (!rows.length) {
                            alert('Aucune ligne exploitable trouvée dans ce fichier.');
                            return;
                        }
                        if (mode === 'combined') {
                            let sumAll = 0;
                            rows.forEach(cols => {
                                if (!cols.length) return;
                                const numericCandidates = cols.map(v => Number(String(v || '').replace(/\s+/g, '').replace(',', '.'))).filter(n => Number.isFinite(n) && n > 0);
                                if (numericCandidates.length) {
                                    sumAll += Math.round(numericCandidates[numericCandidates.length - 1]);
                                }
                            });
                            const currentDeclared = s.kills.length;
                            const needed = Math.max(0, sumAll - currentDeclared);
                            for (let i = 0; i < needed; i++) {
                                s.kills.push({
                                    id: 'k_imp_comb_' + Date.now() + '_' + i,
                                    date: D,
                                    session: SESS,
                                    sp: 'Sanglier',
                                    code: '',
                                    src: 'B',
                                    tireur: 'Import total confondu',
                                    poste: '',
                                    posteId: '',
                                    w: '',
                                    br: '',
                                    importedCombined: true
                                });
                                addedCount++;
                            }
                            addedCombinedTotal = sumAll;
                        } else {
                            rows.forEach((cols, rIdx) => {
                                if (!cols.length) return;
                                const c0 = cols[0] || '';
                                const c1 = cols[1] || '';
                                const c2 = cols[2] || '';
                                const c3 = cols[3] || '';
                                const c4 = cols[4] || '';
                                const qtyRaw = [c2, c1, c3].find(v => /^\d+$/.test(String(v || '').trim()));
                                const qty = qtyRaw ? Math.max(1, parseInt(qtyRaw, 10)) : 1;
                                const inferred = inferSpeciesFromCodeOrLabel(
                                    /^[A-Z]{2,4}$/.test(c1.trim()) ? c1.trim() : '',
                                    c0 || c1
                                );
                                const isBoar = inferred.sp === 'Sanglier';
                                const rowDate = /^\d{4}-\d{2}-\d{2}$/.test(c3.trim()) ? c3.trim() : D;
                                const rowSess = (String(c4 || SESS).trim() === '2') ? '2' : '1';
                                const rowSrc = isBoar ? 'B' : 'A';
                                for (let n = 0; n < qty; n++) {
                                    s.kills.push({
                                        id: 'k_imp_' + Date.now() + '_' + rIdx + '_' + n,
                                        date: rowDate,
                                        session: rowSess,
                                        sp: inferred.sp,
                                        code: isBoar ? '' : inferred.code,
                                        src: rowSrc,
                                        tireur: 'Import statistiques',
                                        poste: '',
                                        posteId: '',
                                        w: '',
                                        br: ''
                                    });
                                    addedCount++;
                                }
                            });
                        }
                    }

                    const boarTotalDeclared = (s.kills || []).filter(k => k && stripAccents(k.sp || '').includes('sanglier')).length;
                    s.boarSeasonTotal = Math.max(Number(s.boarSeasonTotal) || 0, boarTotalDeclared);
                    saveState();
                    renderAll();
                    const msgText = mode === 'combined'
                        ? `✓ Statistiques confondues importées (${addedCombinedTotal} animal/animaux au total, +${addedCount} entrée(s) ajoutée(s)).`
                        : `✓ Statistiques par catégorie importées (+${addedCount} prélèvement(s) ajouté(s)).`;
                    if ($('stats-import-msg')) $('stats-import-msg').textContent = msgText;
                    if ($('json-import-msg')) $('json-import-msg').textContent = msgText;
                    alert(msgText);
                } catch (err) {
                    alert('Impossible de lire ce fichier de statistiques (JSON, CSV ou TXT).');
                }
                if (inp) inp.value = '';
            };
            r.readAsText(f);
        }

        function importEssentialChiefDataFile(inp, scope = 'all') {
            const f = inp && inp.files && inp.files[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = ev => {
                try {
                    const rawText = String(ev.target.result || '').trim();
                    if (!rawText) {
                        alert('Le fichier sélectionné est vide.');
                        return;
                    }
                    let parsed = null;
                    let isJson = false;
                    if (rawText.startsWith('{') || rawText.startsWith('[')) {
                        parsed = JSON.parse(rawText);
                        isJson = true;
                    }
                    const rows = !isJson ? parseDelimitedStatsRows(rawText) : [];

                    if (scope === 'equipe') {
                        if (isJson) {
                            const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.hunters) ? parsed.hunters : []);
                            if (!list.length) {
                                alert('Aucun chasseur trouvé dans ce fichier.');
                                return;
                            }
                            s.hunters = list.filter(Boolean);
                        } else {
                            if (!rows.length) {
                                alert('Aucune ligne de chasseur trouvée dans ce fichier.');
                                return;
                            }
                            s.hunters = rows.map((cols, idx) => {
                                const prenom = cols[0] || '';
                                const nom = cols[1] || '';
                                const role = cols[2] || 'Posté';
                                const telephone = cols[3] || '';
                                const permis = cols[4] || '';
                                const identifiant = cols[5] || `${stripAccents(prenom)}.${stripAccents(nom)}`.replace(/^\.+|\.+$/g, '') || `chasseur_${idx + 1}`;
                                const pin = cols[6] || String(1000 + ((idx * 137) % 8999));
                                return {
                                    id: 'h_imp_' + Date.now() + '_' + idx,
                                    prenom,
                                    nom,
                                    role,
                                    telephone,
                                    permis,
                                    identifiant,
                                    pin,
                                    present: false
                                };
                            }).filter(x => x.prenom || x.nom || x.identifiant);
                        }
                    } else if (scope === 'territoire') {
                        if (isJson) {
                            if (Array.isArray(parsed?.zones)) s.zones = parsed.zones.filter(Boolean);
                            if (Array.isArray(parsed?.postes)) s.postes = parsed.postes.filter(Boolean);
                            if (Array.isArray(parsed?.mossetPts) && parsed.mossetPts.length >= 3) s.mossetPts = parsed.mossetPts;
                            if (!Array.isArray(parsed?.zones) && !Array.isArray(parsed?.postes) && Array.isArray(parsed)) {
                                s.postes = parsed.filter(Boolean);
                            }
                        } else {
                            if (!rows.length) {
                                alert('Aucune ligne de poste ou zone trouvée dans ce fichier.');
                                return;
                            }
                            const addedPostes = [];
                            rows.forEach((cols, idx) => {
                                const numero = cols[0] || `Poste N°${idx + 1}`;
                                const nom = cols[1] || '';
                                const zoneNom = cols[2] || '';
                                const lat = parseFloat(String(cols[3] || '').replace(',', '.'));
                                const lng = parseFloat(String(cols[4] || '').replace(',', '.'));
                                if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
                                let zObj = (s.zones || []).find(z => stripAccents(z.nom) === stripAccents(zoneNom));
                                if (zoneNom && !zObj) {
                                    zObj = {
                                        id: 'z_imp_' + Date.now() + '_' + idx,
                                        nom: zoneNom,
                                        col: '#235946',
                                        pts: []
                                    };
                                    s.zones.push(zObj);
                                }
                                addedPostes.push({
                                    id: 'm_imp_' + Date.now() + '_' + idx,
                                    numero,
                                    nom,
                                    lat,
                                    lng,
                                    zoneId: zObj ? zObj.id : '',
                                    zone2Id: '',
                                    zoneIds: zObj ? [zObj.id] : [],
                                    notes: '',
                                    photo: ''
                                });
                            });
                            if (!addedPostes.length) {
                                alert('Coordonnées GPS (latitude / longitude) manquantes ou invalides dans ce fichier.');
                                return;
                            }
                            s.postes = [...(s.postes || []), ...addedPostes];
                        }
                    } else if (scope === 'carnets') {
                        if (isJson) {
                            const importedKills = Array.isArray(parsed?.kills) ? parsed.kills.filter(Boolean) : [];
                            if (parsed?.battues && typeof parsed.battues === 'object') {
                                s.battues = { ...(s.battues || {}), ...parsed.battues };
                            }
                            if (importedKills.length) {
                                s.kills = [...(Array.isArray(s.kills) ? s.kills : []), ...importedKills];
                            }
                        } else {
                            if (!rows.length) {
                                alert('Aucune ligne de carnet ou séance trouvée dans ce fichier.');
                                return;
                            }
                            if (!s.battues || typeof s.battues !== 'object') s.battues = {};
                            rows.forEach(cols => {
                                const dIso = /^\d{4}-\d{2}-\d{2}$/.test((cols[0] || '').trim()) ? cols[0].trim() : D;
                                const sn = (String(cols[1] || '1').trim() === '2') ? '2' : '1';
                                const secteur = cols[2] || '';
                                const chefBattue = cols[3] || '';
                                const consignes = cols[4] || s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste';
                                if (!s.battues[dIso]) {
                                    s.battues[dIso] = { activeSession: sn, sessions: {} };
                                }
                                if (!s.battues[dIso].sessions || typeof s.battues[dIso].sessions !== 'object') {
                                    s.battues[dIso].sessions = {};
                                }
                                const prevSess = s.battues[dIso].sessions[sn] || {};
                                s.battues[dIso].sessions[sn] = {
                                    ...prevSess,
                                    secteur: secteur || prevSess.secteur || '',
                                    chefBattue: chefBattue || prevSess.chefBattue || '',
                                    consignes: consignes || prevSess.consignes || '',
                                    as: prevSess.as || {},
                                    trackers: prevSess.trackers || []
                                };
                            });
                        }
                    } else {
                        if (!isJson) {
                            alert('La sauvegarde complète attend un fichier JSON.');
                            return;
                        }
                        const nextState = normalizeImportedBackup(parsed);
                        if (!nextState) {
                            alert('Données essentielles invalides.');
                            return;
                        }
                        s = nextState;
                    }

                    saveState();
                    renderLoginSelect();
                    syncMapLayers();
                    renderAll();
                    const doneMsg = '✓ Importation réussie dans l’espace chef de battue.';
                    if ($('stats-import-msg')) $('stats-import-msg').textContent = doneMsg;
                    if ($('json-import-msg')) $('json-import-msg').textContent = doneMsg;
                    alert(doneMsg);
                } catch (err) {
                    alert('Impossible de lire ce fichier (formats acceptés : CSV, TXT ou JSON).');
                }
                if (inp) inp.value = '';
            };
            r.readAsText(f);
        }

        function backupFromOtherCommune(parsed) {
            const cc = parsed && findCommuneByLabel(parsed.commune);
            if (!cc || cc[0] === ACTIVE_INSEE) return false;
            alert('Cette sauvegarde vient d’une autre commune (' + cc[1] + '). Elle n’a pas été importée, pour ne pas mélanger les données.');
            return true;
        }

        function importAdminJsonBackup(inp) {
            const f = inp.files && inp.files[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = ev => {
                try {
                    const parsed = JSON.parse(String(ev.target.result || ''));
                    if (backupFromOtherCommune(parsed)) { inp.value = ''; return; }
                    const nextState = normalizeImportedBackup(parsed);
                    if (!nextState) {
                        alert('Fichier .json invalide.');
                        return;
                    }
                    s = nextState;
                    saveState();
                    renderLoginSelect();
                    syncMapLayers();
                    renderAll();
                    if ($('json-import-msg')) {
                        $('json-import-msg').textContent = `✓ Sauvegarde importée (${s.zones.length} zone(s), ${s.postes.length} poste(s), ${s.hunters.length} chasseur(s)).`;
                    }
                } catch (err) {
                    alert('Impossible de lire ce fichier .json.');
                }
                inp.value = '';
            };
            r.readAsText(f);
        }

        function exportHunterJsonBackup() {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }));
            a.download = `acca-${stripAccents(getHeaderCommuneName()).replace(/[^a-z0-9]+/g, '-')}-chasseur-${D}.json`;
            a.click();
        }

                function restoreFromLocalRecoveryOrServer() {
            let restored = false;
            try {
                const snapsRaw = JSON.parse(localStorage.getItem(RECOVERY_SNAPSHOTS_KEY) || '[]');
                if (Array.isArray(snapsRaw) && snapsRaw.length > 0) {
                    const snap = snapsRaw.find(x => x && x.battues && Object.keys(x.battues).length > 0) || snapsRaw[0];
                    if (snap && snap.battues && typeof snap.battues === 'object') {
                        s.battues = mergeBattuesObjects(s.battues || {}, snap.battues, s.deletedBattues || {}, s.deletedBattueSessions || {});
                        restored = true;
                    }
                    if (snap && Array.isArray(snap.kills) && snap.kills.length > 0) {
                        const existingIds = new Set((s.kills || []).filter(Boolean).map(k => String(k.id || '')));
                        snap.kills.forEach(k => {
                            if (k && k.id && !existingIds.has(String(k.id))) {
                                s.kills.push(k);
                                existingIds.add(String(k.id));
                                restored = true;
                            }
                        });
                    }
                }
            } catch (e) {}
            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
            if (typeof forceSyncFromServer === 'function') forceSyncFromServer();
            if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render) ChiefConsole.render();
            alert(restored
                ? 'Sauvegarde locale de secours fusionnée et synchronisation serveur lancée. Vérifiez l’historique et le carnet.'
                : 'Aucune archive locale de secours supplémentaire trouvée ; synchronisation forcée avec le serveur lancée.');
        }

        function forceSyncFromServer() {
            try {
                if (typeof flushOfflineQueueNow === 'function' && Array.isArray(window._offlineQueue) && window._offlineQueue.length > 0) {
                    flushOfflineQueueNow(false);
                }
            } catch (e) {}
            if (!fbRef || typeof fbRef.once !== 'function') {
                syncMapLayers();
                renderAll();
                return;
            }
            fbRef.once('value').then(snap => {
                const remote = snap.val();
                if (remote && typeof remote === 'object') {
                    const isChiefNow = (typeof isChiefAuthenticated === 'function') ? isChiefAuthenticated() : false;
                    const mergedFromServer = isChiefNow
                        ? buildMergedStatePayload(s, remote)
                        : buildMergedStatePayload(remote, s);
                    s = {
                        ...s,
                        ...mergedFromServer,
                        hunters: isChiefNow
                            ? mergeHuntersLists(s.hunters, remote.hunters, s.deletedChiefAccounts || {}, s.deletedHunterIds || {})
                            : mergeHuntersLists(remote.hunters, s.hunters, s.deletedChiefAccounts || {}, s.deletedHunterIds || {}),
                        battues: isChiefNow
                            ? mergeBattuesObjects(s.battues, remote.battues, s.deletedBattues || {}, s.deletedBattueSessions || {})
                            : mergeBattuesObjects(remote.battues, s.battues, s.deletedBattues || {}, s.deletedBattueSessions || {})
                    };
                    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {}
                    window._lastSyncStatus = 'Synchronisé à ' + new Date().toTimeString().slice(0, 5);
                    syncMapLayers();
                    renderAll();
                    if (typeof ChiefConsole !== 'undefined' && isChiefNow && typeof ChiefConsole.render === 'function') {
                        ChiefConsole.render();
                    }
                }
            }).catch(() => alert('Pas de réseau : réessaie quand le téléphone capte.'));
        }

        let _remoteVersionCheckInFlight = false;
        let _lastRemoteVersionCheckAt = 0;

        async function checkRemoteHtmlBuildAndAutoReload(force = false) {
            if (_remoteVersionCheckInFlight) return false;
            if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
            if (!force && (Date.now() - _lastRemoteVersionCheckAt) < 15000) return false;
            const proto = (typeof window !== 'undefined' && window.location) ? window.location.protocol : '';
            if (proto !== 'http:' && proto !== 'https:') return false;

            _remoteVersionCheckInFlight = true;
            _lastRemoteVersionCheckAt = Date.now();
            try {
                const probeUrl = new URL(window.location.href);
                probeUrl.hash = '';
                probeUrl.searchParams.set('_chk', String(Date.now()));
                const resp = await fetch(probeUrl.toString(), {
                    method: 'GET',
                    cache: 'no-store',
                    headers: {
                        'Cache-Control': 'no-cache, no-store, must-revalidate',
                        'Pragma': 'no-cache'
                    }
                });
                if (!resp || !resp.ok) return false;
                const htmlText = await resp.text();
                const m = htmlText.match(/const\s+APP_BUILD_VERSION\s*=\s*['"]([^'"]+)['"]/);
                const serverBuild = m ? String(m[1]).trim() : '';
                if (serverBuild && serverBuild !== APP_BUILD_VERSION) {
                    try {
                        if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
                        if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
                        localStorage.setItem(APP_VERSION_KEY, serverBuild);
                    } catch (e) {}
                    if (typeof caches !== 'undefined' && caches.keys) {
                        try {
                            const keys = await caches.keys();
                            await Promise.all(keys.filter(k => !/^acca-tiles/.test(k)).map(k => caches.delete(k)));
                        } catch (e) {}
                    }
                    if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
                        try {
                            const regs = await navigator.serviceWorker.getRegistrations();
                            await Promise.all(regs.filter(r => !/sw\.js/.test((r.active && r.active.scriptURL) || (r.waiting && r.waiting.scriptURL) || (r.installing && r.installing.scriptURL) || '')).map(r => r.unregister().catch(() => {})));
                        } catch (e) {}
                    }
                    window._availableServerBuild = serverBuild;
                    window._lastSyncStatus = `Nouvelle version dispo (${serverBuild.split('.').pop()})`;
                    let already = '';
                    try { already = sessionStorage.getItem('acca_reload_for') || ''; } catch (e) {}
                    const ae = document.activeElement;
                    const busy = (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) || window.chiefMapPickMode || window.mapToolListener || window._editingZoneContourId;
                    if (already !== serverBuild && !busy) {
                        try { sessionStorage.setItem('acca_reload_for', serverBuild); } catch (e) {}
                        const u = new URL(window.location.href);
                        u.searchParams.set('_v', serverBuild.split('.').pop());
                        u.searchParams.delete('_chk');
                        window.location.replace(u.toString());
                        return true;
                    }
                    if (!document.getElementById('upd-banner')) {
                        const bn = document.createElement('div');
                        bn.id = 'upd-banner';
                        bn.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:99999;background:#166534;color:#fff;padding:10px 12px;border-radius:12px;font:600 14px sans-serif;display:flex;gap:8px;align-items:center;justify-content:space-between';
                        bn.innerHTML = '<span>Nouvelle version disponible</span><button style="background:#fff;color:#166534;border-radius:8px;padding:6px 10px;font-weight:700">Mettre à jour</button>';
                        bn.querySelector('button').onclick = () => { try { sessionStorage.removeItem('acca_reload_for'); } catch (e) {} if (typeof triggerManualAppUpdate === 'function') triggerManualAppUpdate(); else location.reload(); };
                        document.body.appendChild(bn);
                    }
                    return false;
                }
            } catch (e) {
            } finally {
                _remoteVersionCheckInFlight = false;
            }
            return false;
        }

        async function refreshAppCacheOnNewBuild() {
            let prevBuild = '';
            try { prevBuild = String(localStorage.getItem(APP_VERSION_KEY) || ''); } catch (e) {}
            if (prevBuild !== APP_BUILD_VERSION) {
                try { localStorage.setItem(APP_VERSION_KEY, APP_BUILD_VERSION); } catch (e) {}
                if (typeof caches !== 'undefined' && caches.keys) {
                    try {
                        const keys = await caches.keys();
                        await Promise.all(keys.filter(k => !/^acca-tiles/.test(k)).map(k => caches.delete(k)));
                    } catch (e) {}
                }
                if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
                    try {
                        const regs = await navigator.serviceWorker.getRegistrations();
                        await Promise.all(regs.map(r => r.update().catch(() => {})));
                    } catch (e) {}
                }
            }
            await checkRemoteHtmlBuildAndAutoReload(false);
        }

        function silentSyncAllFromServer(reason = 'resume') {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(false);
            try { if (typeof syncNow === 'function') syncNow(); } catch (e) {}
            if (typeof V2 === 'undefined' || !V2.fetchRemote) return Promise.resolve(false);
            return V2.fetchRemote().then(ok => {
                try { if (ok && typeof syRender === 'function') syRender(); } catch (e) {}
                if (ok) window._lastSyncStatus = `Synchronisé (${new Date().toTimeString().slice(0, 5)})`;
                return !!ok;
            }).catch(() => false);
        }

        function triggerManualAppUpdate() {
            (async () => {
                try {
                    if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
                    localStorage.setItem(APP_VERSION_KEY, APP_BUILD_VERSION);
                    await Promise.race([
                        saveState({ immediate: true }),
                        new Promise(r => setTimeout(r, 1500))
                    ]);
                } catch (e) {}
                if (typeof caches !== 'undefined' && caches.keys) {
                    try {
                        const keys = await caches.keys();
                        await Promise.all(keys.filter(k => !/^acca-tiles/.test(k)).map(k => caches.delete(k)));
                    } catch (e) {}
                }
                const url = new URL(window.location.href);
                url.searchParams.set('v', APP_BUILD_VERSION + '_' + Date.now());
                window.location.replace(url.toString());
            })();
        }

        function V2hdr(me, chef) { // « Rémi JACOBY · Chef de battue » plutôt que deux fois le même nom
            const n = me ? hn(me) : '';
            return n; // seulement la personne connectée
        }

        function applyVisualPreferences() {
            const body = document.body;
            const hdr = $('main-hdr');
            const effTheme = hunterPrefs.theme || s.uiTheme;
            const effFont = hunterPrefs.fontSize || s.uiFontSize;
            const effCompact = hunterPrefs.compactCards !== null ? Boolean(hunterPrefs.compactCards) : Boolean(s.uiCompactCards);
            const theme = ['forest', 'slate', 'autumn', 'dark'].includes(effTheme) ? effTheme : 'forest';
            const fontSize = ['small', 'normal', 'large'].includes(effFont) ? effFont : 'normal';
            body.style.zoom = fontSize === 'large' ? '1.07' : (fontSize === 'small' ? '0.93' : '1');
            body.classList.toggle('ui-compact', effCompact);
            let gros = false; try { gros = localStorage.getItem('acca_gros_boutons_v1') === '1'; } catch (e) {} body.classList.toggle('big-ui', gros); // v316 : mode gros boutons (réglage de ce téléphone)
            body.classList.remove('theme-forest', 'theme-slate', 'theme-autumn', 'theme-dark');
            body.classList.add('theme-' + theme);
            if (typeof V2 !== 'undefined' && V2.paint) setTimeout(V2.paint, 0);
            if (hdr) {
                if (theme === 'slate') hdr.style.background = 'linear-gradient(135deg,#0f172a,#334155)';
                else if (theme === 'autumn') hdr.style.background = 'linear-gradient(135deg,#3b1f0e,#7c3f16)';
                else if (theme === 'dark') hdr.style.background = 'linear-gradient(135deg,#081410,#153327)';
                else hdr.style.background = 'linear-gradient(135deg,#0d241c 0%,#153b2e 55%,#235946 100%)';
            }
        }

        function describeWeatherCode(code) {
            const c = Number(code);
            if (c === 0) return '☀️ Ciel dégagé';
            if (c === 1 || c === 2) return '⛅ Peu nuageux / éclaircies';
            if (c === 3) return '☁️ Couvert';
            if (c === 45 || c === 48) return '🌫️ Brouillard';
            if (c >= 51 && c <= 57) return '🌦️ Bruine';
            if (c >= 61 && c <= 67) return '🌧️ Pluie';
            if (c >= 71 && c <= 77) return '❄️ Neige';
            if (c >= 80 && c <= 82) return '🌦️ Averses';
            if (c >= 85 && c <= 86) return '🌨️ Averses de neige';
            if (c >= 95) return '⛈️ Orage';
            return '🌤️ Variable';
        }

        function windDegToDir(deg) {
            const d = Number(deg);
            if (!Number.isFinite(d)) return '';
            const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
            return dirs[Math.round(((d % 360) + 360) % 360 / 45) % 8];
        }

        // Mix de plusieurs modèles de prévision (Météo-France AROME, ICON, ECMWF) en une seule météo
        function mixWeatherModels(list) {
            const base = JSON.parse(JSON.stringify(list[0].j));
            const mean = (v) => { v = v.filter(x => typeof x === 'number' && isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
            const median = (v) => { v = v.filter(x => typeof x === 'number' && isFinite(x)).sort((a, b) => a - b); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
            const dirMean = (v) => { v = v.filter(x => typeof x === 'number' && isFinite(x)); if (!v.length) return null; const r = v.map(d => d * Math.PI / 180); const x = mean(r.map(Math.cos)), y = mean(r.map(Math.sin)); return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; };
            const pick = (k) => { // règle de fusion par variable
                if (/wind_direction/.test(k)) return dirMean;
                if (/precipitation/.test(k)) return median;
                if (/weather_code/.test(k)) return (v) => { const f = v.find(x => typeof x === 'number'); return f == null ? null : f; }; // priorité Météo-France
                return mean;
            };
            ['current', 'hourly', 'daily'].forEach(sec => {
                const bs = base[sec]; if (!bs) return;
                Object.keys(bs).forEach(k => {
                    if (k === 'time' || /sunrise|sunset/.test(k) || /interval/.test(k)) return;
                    const f = pick(k);
                    const srcs = list.map(x => x.j[sec] && x.j[sec][k]);
                    if (Array.isArray(bs[k])) {
                        bs[k] = bs[k].map((_, i) => f(srcs.map(sv => Array.isArray(sv) ? sv[i] : null)));
                    } else {
                        bs[k] = f(srcs);
                    }
                });
            });
            // lever/coucher : première source disponible
            ['sunrise', 'sunset'].forEach(k => { if (base.daily && !(base.daily[k] || []).some(Boolean)) { const o = list.find(x => x.j.daily && (x.j.daily[k] || []).some(Boolean)); if (o) base.daily[k] = o.j.daily[k]; } });
            base.__models = list.map(x => x.name);
            const temps = list.map(x => x.j.current && x.j.current.temperature_2m).filter(x => typeof x === 'number');
            base.__spread = temps.length > 1 ? Math.max(...temps) - Math.min(...temps) : 0;
            return base;
        }

        async function loadMossetWeather(targetId = 'hunter-weather-box', dateIso = D) {
            const box = $(targetId);
            if (!box) return;
            const cacheKey = `${dateIso}`;
            const applyData = (data) => {
                if (!data || !data.current) return;
                const cur = data.current;
                const daily = data.daily || {};
                const hourly = data.hourly || {};
                const dayIdx = Array.isArray(daily.time) ? Math.max(0, daily.time.indexOf(dateIso)) : 0;
                const sunriseRaw = (daily.sunrise && daily.sunrise[dayIdx]) ? String(daily.sunrise[dayIdx]) : '';
                const sunsetRaw = (daily.sunset && daily.sunset[dayIdx]) ? String(daily.sunset[dayIdx]) : '';
                const sunriseStr = sunriseRaw.includes('T') ? sunriseRaw.split('T')[1].slice(0, 5) : '--:--';
                const sunsetStr = sunsetRaw.includes('T') ? sunsetRaw.split('T')[1].slice(0, 5) : '--:--';
                const maxT = (daily.temperature_2m_max && daily.temperature_2m_max[dayIdx] != null) ? Math.round(daily.temperature_2m_max[dayIdx] * 10) / 10 : '--';
                const minT = (daily.temperature_2m_min && daily.temperature_2m_min[dayIdx] != null) ? Math.round(daily.temperature_2m_min[dayIdx] * 10) / 10 : '--';
                const maxGust = (daily.wind_gusts_10m_max && daily.wind_gusts_10m_max[dayIdx] != null) ? Math.round(daily.wind_gusts_10m_max[dayIdx]) : '--';
                const rainSum = (daily.precipitation_sum && daily.precipitation_sum[dayIdx] != null) ? (Math.round(daily.precipitation_sum[dayIdx] * 10) / 10) : 0;
                const rainProbMax = (daily.precipitation_probability_max && daily.precipitation_probability_max[dayIdx] != null) ? Math.round(daily.precipitation_probability_max[dayIdx]) : null;

                const curTemp = cur.temperature_2m != null ? Math.round(cur.temperature_2m * 10) / 10 : '--';
                const feelsLike = cur.apparent_temperature != null ? Math.round(cur.apparent_temperature * 10) / 10 : '--';
                const humidity = cur.relative_humidity_2m != null ? Math.round(cur.relative_humidity_2m) : '--';
                const pressure = cur.pressure_msl != null ? Math.round(cur.pressure_msl) : '--';
                const windSpd = cur.wind_speed_10m != null ? Math.round(cur.wind_speed_10m) : '--';
                const windGust = cur.wind_gusts_10m != null ? Math.round(cur.wind_gusts_10m) : '--';
                const windDir = windDegToDir(cur.wind_direction_10m);
                const condText = describeWeatherCode(cur.weather_code);

                const nextSlots = [];
                if (Array.isArray(hourly.time)) {
                    // heure locale de Paris (et non UTC) pour démarrer les créneaux à l'heure actuelle
                    const parisNow = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).replace(' ', 'T');
                    const nowPrefix = dateIso === parisNow.slice(0, 10) ? parisNow.slice(0, 13) : `${dateIso}T07`;
                    let startIdx = hourly.time.findIndex(t => t >= nowPrefix);
                    if (startIdx < 0) startIdx = 0;
                    for (let i = startIdx; i < Math.min(hourly.time.length, startIdx + 12); i += 2) {
                        const hh = String(hourly.time[i]).split('T')[1]?.slice(0, 5) || '';
                        const tVal = hourly.temperature_2m?.[i] != null ? (Math.round(hourly.temperature_2m[i] * 10) / 10) : '--';
                        const wVal = hourly.wind_speed_10m?.[i] != null ? Math.round(hourly.wind_speed_10m[i]) : '--';
                        const wDir = windDegToDir(hourly.wind_direction_10m?.[i]);
                        const pProb = hourly.precipitation_probability?.[i] != null ? Math.round(hourly.precipitation_probability[i]) : null;
                        const cTxt = describeWeatherCode(hourly.weather_code?.[i]).split(' ')[0];
                        nextSlots.push(`<div class="p-2 rounded-xl bg-white border border-[#d9d1c1] text-center min-w-[76px]">
                            <div class="text-[11px] font-extrabold text-[#153b2e]">${E(hh)}</div>
                            <div class="text-sm my-0.5">${E(cTxt)} <b>${E(tVal)}°</b></div>
                            <div class="text-[10px] font-bold text-slate-600">💨 ${E(wVal)} km/h ${E(wDir)}</div>
                            ${pProb != null ? `<div class="text-[10px] font-bold text-sky-700 mt-0.5">💧 ${E(pProb)}%</div>` : ''}
                        </div>`);
                    }
                }

                box.innerHTML = `
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                            <div class="text-xs font-extrabold text-[#153b2e]">${E(s.weatherCityLabel || 'Mosset (66500)')} (${E(s.weatherElevation ?? 750)} m) · ${fd(dateIso)}</div>
                            <div class="text-[11px] font-semibold text-slate-500">📍 ${data.__coords ? E(data.__coords[0].toFixed(4) + ', ' + data.__coords[1].toFixed(4)) : ''} · relevé de ${E(String(cur.time || '').split('T')[1] ? String(cur.time).split('T')[1].slice(0, 5) : '--:--')}${dateIso !== (new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 10)) ? ' (température actuelle du jour, pas de la date choisie)' : ''}</div>
                            <div class="text-[11px] font-semibold text-slate-500">🔀 Mix ${E((data.__models || []).join(' + ') || 'modèle unique')}${(data.__spread || 0) > 4 ? ' · <b class="text-[#b85d19]">prévision incertaine (écart ' + data.__spread.toFixed(1) + '°)</b>' : ''}</div>
                            <div class="text-base font-extrabold text-[#13251e] mt-0.5">${E(condText)} · <b>${E(curTemp)}°C</b> <span class="text-xs font-bold text-slate-600">(Ressenti ${E(feelsLike)}° · Min ${E(minT)}° / Max ${E(maxT)}°)</span></div>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button type="button" class="btn btn-soft text-[11px] py-1 px-2.5" onclick="delete _weatherCache['${E(cacheKey)}'];loadMossetWeather('${E(targetId)}','${E(dateIso)}')">Actualiser</button>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-xs">
                        <div class="sheet-alt">
                            <div class="text-[10px] font-bold text-slate-500">💨 Vent &amp; rafales</div>
                            <div class="font-extrabold text-[#13251e] mt-0.5">${E(windSpd)} km/h ${E(windDir)}</div>
                            <div class="text-[10px] text-slate-600">Rafales ${E(windGust)} · Max ${E(maxGust)} km/h</div>
                        </div>
                        <div class="sheet-alt">
                            <div class="text-[10px] font-bold text-slate-500">💧 Pluie &amp; humidité</div>
                            <div class="font-extrabold text-[#13251e] mt-0.5">${rainProbMax != null ? `${E(rainProbMax)}% · ` : ''}${E(rainSum)} mm</div>
                            <div class="text-[10px] text-slate-600">Humidité ${E(humidity)}% · ${E(pressure)} hPa</div>
                        </div>
                        <div class="sheet-alt">
                            <div class="text-[10px] font-bold text-slate-500">🌅 Lever du soleil</div>
                            <div class="font-extrabold text-[#b85d19] mt-0.5">${E(sunriseStr)}</div>
                            <div class="text-[10px] text-slate-600">Clarté du jour</div>
                        </div>
                        <div class="sheet-alt">
                            <div class="text-[10px] font-bold text-slate-500">🌇 Coucher du soleil</div>
                            <div class="font-extrabold text-[#b85d19] mt-0.5">${E(sunsetStr)}</div>
                            <div class="text-[10px] text-slate-600">Fin de journée</div>
                        </div>
                    </div>
                    ${nextSlots.length ? `<div class="mt-2">
                        <div class="text-[11px] font-extrabold text-[#153b2e] mb-1">Évolution à venir (toutes les 2 h)</div>
                        <div class="flex gap-1.5 overflow-x-auto pb-1">${nextSlots.join('')}</div>
                    </div>` : ''}
                `;
            };

            // relevé gardé 10 minutes seulement : la météo « actuelle » reste réellement à jour
            const cachedW = _weatherCache[cacheKey];
            if (cachedW && cachedW.__fetchedAt && (Date.now() - cachedW.__fetchedAt) < 10 * 60 * 1000) {
                applyData(cachedW);
                return;
            }
            if (cachedW) applyData(cachedW);

            if (!cachedW) box.innerHTML = `<div class="text-xs text-slate-500 py-1">Chargement de la météo à ${E(s.weatherCityLabel || 'la commune')}...</div>`;
            try {
                // anciennes coordonnées approximatives (42.7 ; 2.3) remplacées par celles du village de Mosset
                const legacyCoords = Number(s.weatherLat) === 42.7 && Number(s.weatherLng) === 2.3;
                if (legacyCoords) { s.weatherLat = 42.6692; s.weatherLng = 2.3489; }
                const wLat = legacyCoords ? 42.6692 : (Number.isFinite(Number(s.weatherLat)) ? Number(s.weatherLat) : 42.6692);
                const wLng = legacyCoords ? 2.3489 : (Number.isFinite(Number(s.weatherLng)) ? Number(s.weatherLng) : 2.3489);
                const wElev = Number.isFinite(Number(s.weatherElevation)) ? Number(s.weatherElevation) : 750;
                const url = `https://api.open-meteo.com/v1/forecast?latitude=${wLat}&longitude=${wLng}&elevation=${wElev}&current=temperature_2m,apparent_temperature,relative_humidity_2m,pressure_msl,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,precipitation_probability&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,wind_gusts_10m_max,precipitation_sum,precipitation_probability_max&timezone=Europe%2FParis&past_days=14&forecast_days=7`;
                const MODELS = [['meteofrance_seamless', 'Météo-France'], ['icon_seamless', 'ICON'], ['ecmwf_ifs025', 'ECMWF']];
                const settled = await Promise.allSettled(MODELS.map(async ([m]) => {
                    const r = await fetch(url + '&models=' + m);
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    const j = await r.json();
                    if (!j || !j.current) throw new Error('vide');
                    return j;
                }));
                const okRes = settled.map((x, i) => x.status === 'fulfilled' ? { j: x.value, name: MODELS[i][1] } : null).filter(Boolean);
                if (!okRes.length) throw new Error('aucun modèle');
                const json = mixWeatherModels(okRes);
                json.__fetchedAt = Date.now();
                json.__coords = [wLat, wLng];
                _weatherCache[cacheKey] = json;
                applyData(json);
            } catch (e) {
                box.innerHTML = `<div class="text-xs text-slate-500">Météo indisponible hors connexion. <button type="button" class="underline font-bold" onclick="loadMossetWeather('${E(targetId)}','${E(dateIso)}')">Réessayer</button></div>`;
            }
        }

        function readHunterScopedSet(baseKey, hid) {
            if (!hid) return new Set();
            try {
                const raw = JSON.parse(localStorage.getItem(`${baseKey}_${hid}`) || '[]');
                return new Set(Array.isArray(raw) ? raw : []);
            } catch (e) {
                return new Set();
            }
        }

        function writeHunterScopedSet(baseKey, hid, setObj) {
            if (!hid) return;
            try {
                localStorage.setItem(`${baseKey}_${hid}`, JSON.stringify(Array.from(setObj)));
            } catch (e) {}
        }

        function getMyPersonalNotifications(me) {
            if (!me) return [];
            const hid = String(me.id);
            const deleted = readHunterScopedSet(DELETED_NOTIFS_KEY, hid);
            const read = readHunterScopedSet(READ_NOTIFS_KEY, hid);
            const mapNotifs = (s.hunterNotifications && typeof s.hunterNotifications === 'object') ? s.hunterNotifications : {};
            const rawList = Array.isArray(mapNotifs[hid]) ? [...mapNotifs[hid]] : [];

            const sd = getSessionData(D, SESS);
            const myPost = getMyTodayPost(hid, sd);
            const isTr = (sd.trackers || []).some(t => String(t.hunterId) === hid);
            const zObj = (s.zones || []).find(z => String(z.id) === String(sd.zoneId));
            const zoneLabel = zObj ? zObj.nom : (sd.secteur || '');
            if ((myPost || isTr || zoneLabel) && !rawList.some(x => x && x.id === `live_${D}_${SESS}_${hid}`)) {
                rawList.unshift({
                    id: `live_${D}_${SESS}_${hid}`,
                    date: D,
                    dateFr: fd(D),
                    sessionLabel: sessLabel(SESS),
                    zone: zoneLabel || 'Zone du jour',
                    post: myPost ? `${myPost.numero}${myPost.nom ? ' – ' + myPost.nom : ''}` : (isTr ? 'Traqueur' : 'Non posté'),
                    message: sd.consignes || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste',
                    createdAt: 'Séance active'
                });
            }

            return rawList
                .filter(n => n && n.id && !deleted.has(String(n.id)))
                .map(n => ({ ...n, unread: !read.has(String(n.id)) }));
        }

        function updateCollectiveAndNotifUi(me) {
            const hero = $('collective-hero-banner');
            const badge = $('notif-badge-count');
            if (!me) {
                if (hero) hero.classList.add('hidden');
                if (badge) { badge.textContent = '0'; badge.classList.add('hidden'); }
                return;
            }
            const hid = String(me.id);
            const dismissed = readHunterScopedSet(DISMISSED_ALERTS_KEY, hid);
            const alerts = Array.isArray(s.hunterAlerts) ? s.hunterAlerts.filter(Boolean) : [];
            const alertIsFresh = a => (a.date && a.date === D) || (a.dateFr && a.dateFr === fd(D)) || (a.ts && Date.now() - a.ts < 18 * 3600e3);
            const activeAlert = alerts.find(a => a && a.id && a.message && !dismissed.has(String(a.id)) && alertIsFresh(a)) || null;

            if (hero) {
                if (activeAlert) {
                    const metaParts = [
                        activeAlert.dateFr || '',
                        activeAlert.zone ? `Zone : ${activeAlert.zone}` : '',
                        activeAlert.sentAt ? `Envoyé à ${activeAlert.sentAt}` : ''
                    ].filter(Boolean);
                    $('collective-hero-meta').textContent = metaParts.join(' · ');
                    $('collective-hero-msg').textContent = activeAlert.message;
                    hero.dataset.alertId = String(activeAlert.id);
                    hero.classList.remove('hidden');
                } else {
                    hero.classList.add('hidden');
                }
            }

            const myNotifs = getMyPersonalNotifications(me);
            const unread = myNotifs.filter(x => x.unread).length;
            if (badge) { badge.textContent = unread > 99 ? '99+' : String(unread); badge.classList.toggle('hidden', !(unread > 0)); } // v340 : pastille seulement s'il y a du nouveau
        }

        function dismissCollectiveBanner() {
            const me = getCurrentHunter();
            const hero = $('collective-hero-banner');
            const alertId = hero?.dataset?.alertId || '';
            if (me && alertId) {
                const dismissed = readHunterScopedSet(DISMISSED_ALERTS_KEY, String(me.id));
                dismissed.add(alertId);
                writeHunterScopedSet(DISMISSED_ALERTS_KEY, String(me.id), dismissed);
            }
            if (hero) hero.classList.add('hidden');
        }

        function deletePersonalNotif(nid) {
            const me = getCurrentHunter();
            if (!me || !nid) return;
            const hid = String(me.id);
            const targetId = String(nid);
            const deleted = readHunterScopedSet(DELETED_NOTIFS_KEY, hid);
            deleted.add(targetId);
            writeHunterScopedSet(DELETED_NOTIFS_KEY, hid, deleted);
            if (s.hunterNotifications && typeof s.hunterNotifications === 'object' && Array.isArray(s.hunterNotifications[hid])) {
                s.hunterNotifications[hid] = s.hunterNotifications[hid].filter(n => n && String(n.id) !== targetId);
            }
            if (!s.deletedHunterNotifIds || typeof s.deletedHunterNotifIds !== 'object') s.deletedHunterNotifIds = {};
            if (!s.deletedHunterNotifIds[hid] || typeof s.deletedHunterNotifIds[hid] !== 'object') s.deletedHunterNotifIds[hid] = {};
            s.deletedHunterNotifIds[hid][targetId] = true;
            if (typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow(['hunterNotifications']);
            }
            saveState({ immediate: true });
            updateCollectiveAndNotifUi(me);
            openPersonalNotifModal();
        }

        function openPersonalNotifModal() {
            const me = getCurrentHunter();
            if (!me) return;
            const hid = String(me.id);
            const list = getMyPersonalNotifications(me);
            const read = readHunterScopedSet(READ_NOTIFS_KEY, hid);
            list.forEach(n => read.add(String(n.id)));
            writeHunterScopedSet(READ_NOTIFS_KEY, hid, read);
            updateCollectiveAndNotifUi(me);

            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <h3 class="font-display font-extrabold text-lg text-[#13251e]">🔔 Mes notifications</h3>
                        <div class="text-xs font-bold text-[#235946]">${E(hn(me))} · Poste, zones &amp; alertes</div>
                    </div>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                </div>
                <div class="space-y-2 max-h-80 overflow-y-auto pt-1">
                    ${list.length ? list.map(n => `
                        <div class="sheet-alt space-y-1 text-xs">
                            <div class="flex items-center justify-between gap-2">
                                <span class="font-extrabold text-[#153b2e]">${E(n.dateFr || '')}${n.createdAt ? ` (${E(n.createdAt)})` : ''}</span>
                                <button type="button" onclick="deletePersonalNotif('${E(n.id)}')" class="px-2 py-0.5 rounded-lg bg-white border border-[#d9d1c1] text-[11px] font-extrabold text-[#b91c1c]">Supprimer</button>
                            </div>
                            ${n.post ? `<div><b>Mon poste :</b> <span class="text-[#153b2e] font-extrabold">${E(n.post)}</span></div>` : ''}
                            ${n.zone ? `<div><b>Zone chassée :</b> <span class="font-extrabold">${E(n.zone)}</span></div>` : ''}
                            ${n.message ? `<div class="pt-1 text-slate-700 whitespace-pre-wrap">${E(n.message)}</div>` : ''}
                        </div>
                    `).join('') : '<div class="text-xs text-slate-400 py-4 text-center">Aucune notification personnelle.</div>'}
                </div>
            `;
            $('modal').classList.remove('hidden');
        }

        const DEVICE_ID_KEY = 'acca_mosset_device_id_v1';
        function getOrCreateDeviceId() {
            try {
                let did = localStorage.getItem(DEVICE_ID_KEY) || '';
                if (!did && typeof window !== 'undefined' && typeof window.name === 'string') {
                    const m = window.name.match(/ACCA_MOSSET_DEV:([A-Za-z0-9_-]+)/);
                    if (m && m[1]) did = m[1];
                }
                if (!did) {
                    did = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
                }
                try { localStorage.setItem(DEVICE_ID_KEY, did); } catch (e) {}
                try {
                    if (typeof window !== 'undefined' && typeof window.name === 'string') {
                        if (window.name.indexOf('ACCA_MOSSET_DEV:') === -1) {
                            window.name = (window.name ? window.name + '|' : '') + 'ACCA_MOSSET_DEV:' + did;
                        }
                    }
                } catch (e) {}
                return did;
            } catch (e) {
                return 'dev_fallback';
            }
        }

        function persistHunterSession(h, explicitRoleMode = '') {
            if (!h) return;
            loggedHunterId = String(h.id);
            loggedHunterLogin = stripAccents(getHunterLoginId(h));
            loggedHunterName = stripAccents(hn(h));
            const chosenRole = (explicitRoleMode === 'chief' || explicitRoleMode === 'hunter')
                ? explicitRoleMode
                : ((activeRoleMode === 'chief') ? 'chief' : 'hunter');
            activeRoleMode = chosenRole;
            const communeVal = h.commune || s.commune || MOSSET_COMMUNE_LABEL;
            const deviceId = getOrCreateDeviceId();
            const sessObj = {
                root: ROOT_NAME,
                deviceId,
                hunterId: loggedHunterId,
                login: loggedHunterLogin,
                fullName: loggedHunterName,
                roleMode: chosenRole,
                commune: communeVal,
                remembered: true,
                updatedAt: Date.now()
            };
            const payload = JSON.stringify(sessObj);
            try {
                localStorage.setItem(SESSION_HUNTER_KEY, payload);
                localStorage.setItem('acca_mosset_android_last_user_v1', payload);
                const curTypedPin = ($('login-pin') && $('login-pin').value) ? String($('login-pin').value).trim() : '';
                const savedPinVal = curTypedPin || String((h && (h.pin || h.password)) || '').trim();
                localStorage.setItem('acca_mosset_remembered_id_v1', JSON.stringify({
                    hunterId: loggedHunterId,
                    login: getHunterLoginId(h) || loggedHunterLogin,
                    fullName: hn(h) || loggedHunterName,
                    pin: savedPinVal,
                    roleMode: chosenRole,
                    commune: communeVal,
                    autoEnter: true
                }));
                sessionStorage.setItem(SESSION_HUNTER_KEY, payload);
                if (typeof window !== 'undefined') {
                    const baseName = String(window.name || '').replace(/ACCA_MOSSET_SESS:\{.*?\}(\||$)/g, '');
                    window.name = (baseName ? baseName + '|' : '') + 'ACCA_MOSSET_SESS:' + payload;
                }
                if (typeof document !== 'undefined') {
                    document.cookie = 'acca_mosset_sess=' + encodeURIComponent(payload) + '; max-age=2592000; path=/; SameSite=Lax';
                }
            } catch (e) {}
            try {
                if (typeof navigator === 'undefined' || navigator.onLine !== false) {
                    if (fbRef && typeof fbRef.child === 'function') {
                        fbRef.child('deviceSessions').child(String(deviceId)).set(sessObj).catch(() => {});
                    }
                }
            } catch (e) {}
        }

        function setActiveSessionChoice(sn) {
            window._manualSessionOverride = true;
            SESS = (sn === '2') ? '2' : '1';
            if (isChiefAuthenticated() && typeof ChiefConsole !== 'undefined' && ChiefConsole.setSess) {
                ChiefConsole.setSess(SESS);
                return;
            }
            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
            if (typeof syncMapLayers === 'function') syncMapLayers();
            renderAll();
        }

        function syncSessionForDate(dateIso) {
            // chef : aujourd'hui, on ouvre la bonne demi-journée selon l'heure (sauf choix manuel)
            if (typeof isChiefAuthenticated === 'function' && isChiefAuthenticated() && !window._manualSessionOverride && dateIso === toIsoLocal(new Date())) {
                SESS = getTimeBasedSession(new Date());
                return;
            }
            const rec = s.battues && s.battues[dateIso];
            if (rec && (rec.activeSession === '1' || rec.activeSession === '2')) {
                SESS = rec.activeSession;
            }
            // v363 : à partir de midi, aujourd'hui, on passe à l'après-midi (sauf choix manuel « Matin »)
            if (!window._manualSessionOverride && dateIso === toIsoLocal(new Date()) && getTimeBasedSession(new Date()) === '2') SESS = '2';
        }

        function getEasterSunday(year) {
            const a = year % 19;
            const b = Math.floor(year / 100);
            const c = year % 100;
            const d = Math.floor(b / 4);
            const e = b % 4;
            const f = Math.floor((b + 8) / 25);
            const g = Math.floor((b - f + 1) / 3);
            const h = (19 * a + b - d - g + 15) % 30;
            const i = Math.floor(c / 4);
            const k = c % 4;
            const l = (32 + 2 * e + 2 * i - h - k) % 7;
            const m = Math.floor((a + 11 * h + 22 * l) / 451);
            const month = Math.floor((h + l - 7 * m + 114) / 31);
            const day = ((h + l - 7 * m + 114) % 31) + 1;
            return new Date(year, month - 1, day);
        }

        function isFrenchHoliday(iso) {
            const dt = parseIsoLocal(iso);
            const y = dt.getFullYear();
            const set = new Set([
                `${y}-01-01`, `${y}-05-01`, `${y}-05-08`, `${y}-07-14`,
                `${y}-08-15`, `${y}-11-01`, `${y}-11-11`, `${y}-12-25`
            ]);
            const easter = getEasterSunday(y);
            [1, 39, 50].forEach(offset => {
                set.add(toIsoLocal(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + offset)));
            });
            return set.has(iso);
        }

        function getHuntDayInfo(iso) {
            const dt = parseIsoLocal(iso);
            const dow = dt.getDay();
            const holiday = isFrenchHoliday(iso);
            const isWedSatSun = dow === 3 || dow === 6 || dow === 0;
            const reasons = [];
            if (isWedSatSun) reasons.push('jour de chasse');
            if (holiday) reasons.push('Férié');
            return {
                isHuntDay: isWedSatSun || holiday,
                dayName: DAY_NAMES_FR[dow],
                label: (isWedSatSun || holiday) ? `${DAY_NAMES_FR[dow]} · ${reasons.join(' + ')}` : DAY_NAMES_FR[dow]
            };
        }

        function getUpcomingHuntDays(fromIso, count = 5) {
            const out = [];
            const start = parseIsoLocal(fromIso);
            for (let i = 0; i < 45 && out.length < count; i++) {
                const candidate = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
                const iso = toIsoLocal(candidate);
                const info = getHuntDayInfo(iso);
                if (info.isHuntDay) out.push({ iso, info });
            }
            return out;
        }

        function getBiometricStore() {
            try {
                const raw = JSON.parse(localStorage.getItem(BIOMETRIC_CREDS_KEY) || '{}');
                return raw && typeof raw === 'object' ? raw : {};
            } catch (e) {
                return {};
            }
        }

        function saveBiometricEntry(hid, rawIdBytes) {
            const store = getBiometricStore();
            store[String(hid)] = {
                rawId: btoa(String.fromCharCode(...new Uint8Array(rawIdBytes))),
                updatedAt: Date.now()
            };
            try { localStorage.setItem(BIOMETRIC_CREDS_KEY, JSON.stringify(store)); } catch (e) {}
        }

        function hasBiometricForHunter(hid) {
            const store = getBiometricStore();
            return Boolean(hid && store[String(hid)] && store[String(hid)].rawId);
        }

        function isWebAuthnAvailable() {
            return typeof window !== 'undefined' &&
                typeof navigator !== 'undefined' &&
                Boolean(window.PublicKeyCredential) &&
                Boolean(navigator.credentials && navigator.credentials.get);
        }

        async function enrollBiometricForCurrentHunter() {
            const me = getCurrentHunter();
            if (!me) return;
            if (!isWebAuthnAvailable() || !navigator.credentials.create) {
                alert('La biométrie (Face ID / empreinte) n’est pas disponible sur ce navigateur ou cette connexion.');
                return;
            }
            try {
                const challenge = crypto.getRandomValues(new Uint8Array(32));
                const userId = new TextEncoder().encode(String(me.id));
                const cred = await navigator.credentials.create({
                    publicKey: {
                        challenge,
                        rp: { name: 'Carnet d’Or' },
                        user: {
                            id: userId,
                            name: getHunterLoginId(me) || String(me.id),
                            displayName: hn(me) || 'Chasseur'
                        },
                        pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
                        authenticatorSelection: {
                            authenticatorAttachment: 'platform',
                            userVerification: 'required',
                            residentKey: 'preferred'
                        },
                        timeout: 60000
                    }
                });
                if (cred && cred.rawId) {
                    saveBiometricEntry(me.id, cred.rawId);
                    renderAll();
                    alert('Déverrouillage biométrique activé sur cet appareil.');
                }
            } catch (err) {
                alert('Activation biométrique annulée ou non prise en charge.');
            }
        }

        async function handleBiometricLogin() {
            const errEl = $('login-err');
            if (errEl) errEl.textContent = '';
            if (!isWebAuthnAvailable()) {
                if (errEl) errEl.textContent = 'Déverrouillage biométrique indisponible sur cet appareil.';
                return;
            }
            const store = getBiometricStore();
            const selId = $('login-hunter-sel')?.value || '';
            const rawIdInput = $('login-id')?.value || '';
            let targetHunterIds = [];

            if (selId && hasBiometricForHunter(selId)) {
                targetHunterIds = [selId];
            } else if (rawIdInput.trim()) {
                const cands = getHunterCandidatesForId(rawIdInput.trim()).map(h => String(h.id));
                targetHunterIds = cands.filter(id => hasBiometricForHunter(id));
            } else {
                targetHunterIds = Object.keys(store).filter(id =>
                    hasBiometricForHunter(id) && (s.hunters || []).some(h => String(h.id) === String(id))
                );
            }

            if (!targetHunterIds.length) {
                if (errEl) errEl.textContent = 'Aucun Face ID / empreinte lié à ce compte sur cet appareil.';
                return;
            }

            try {
                const allowCredentials = targetHunterIds.map(id => {
                    const binStr = atob(store[id].rawId);
                    const bytes = new Uint8Array(binStr.length);
                    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
                    return { id: bytes, type: 'public-key' };
                });
                const assertion = await navigator.credentials.get({
                    publicKey: {
                        challenge: crypto.getRandomValues(new Uint8Array(32)),
                        allowCredentials,
                        userVerification: 'required',
                        timeout: 60000
                    }
                });
                if (!assertion) return;

                let matchedId = targetHunterIds[0];
                if (assertion.rawId) {
                    const gotB64 = btoa(String.fromCharCode(...new Uint8Array(assertion.rawId)));
                    const found = targetHunterIds.find(id => store[id] && store[id].rawId === gotB64);
                    if (found) matchedId = found;
                }

                const matchedHunter = (s.hunters || []).find(h => String(h.id) === String(matchedId));
                if (matchedHunter) persistHunterSession(matchedHunter);
                else loggedHunterId = String(matchedId);

                updateLoginVisibility();
                renderAll();
                if (map) setTimeout(() => map.invalidateSize(), 120);
            } catch (err) {
                if (errEl) errEl.textContent = 'Échec du déverrouillage biométrique. Utilisez votre code PIN.';
            }
        }

        function refreshBiometricButtonVisibility() {
            const btn = $('biometric-login-btn');
            if (!btn) return;
            const store = getBiometricStore();
            const hasAny = isWebAuthnAvailable() && Object.keys(store).some(id =>
                hasBiometricForHunter(id) && (s.hunters || []).some(h => String(h.id) === String(id))
            );
            btn.classList.toggle('hidden', !hasAny);
        }

        function getHunterPin(h) {
            if (!h) return '';
            return String(h.pin ?? h.codePin ?? h.code ?? h.pinCode ?? '').trim();
        }

        function getHunterLoginId(h) {
            if (!h) return '';
            return String(h.identifiant ?? h.login ?? h.username ?? h.id ?? '').trim();
        }

        function getHunterCandidatesForId(rawId) {
            const q = stripAccents(rawId);
            if (!q) return [];
            return (s.hunters || []).filter(h => {
                const hid = stripAccents(h.id);
                const lid = stripAccents(getHunterLoginId(h));
                const full = stripAccents(`${h.prenom || ''} ${h.nom || ''}`);
                const rev = stripAccents(`${h.nom || ''} ${h.prenom || ''}`);
                const slug = full.replace(/\s+/g, '.');
                return hid === q || lid === q || full === q || rev === q || slug === q || (h.email && stripAccents(h.email) === q);
            });
        }

        window._lastSyncStatus = 'Sauvegarde locale prête';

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
                    commune: s.commune || 'Mosset (66500)',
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

        function getLocalStorageUsageKb() {
            try {
                let totalBytes = 0;
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    const v = k ? localStorage.getItem(k) : '';
                    totalBytes += ((k ? k.length : 0) + (v ? v.length : 0)) * 2;
                }
                return Math.round(totalBytes / 1024);
            } catch (e) {
                return 0;
            }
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
        function toggleKillValidation(killId) {
            if (!isChiefAuthenticated() || !Array.isArray(s.kills)) return;
            const idx = s.kills.findIndex(k => k && String(k.id) === String(killId));
            if (idx === -1) return;
            const cur = s.kills[idx];
            const nowValidated = !Boolean(cur.validated);
            s.kills[idx] = {
                ...cur,
                validated: nowValidated,
                validatedAt: nowValidated ? new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '',
                validatedBy: nowValidated ? (loggedHunterName || 'Chef de battue') : ''
            };
            if (typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow(['kills', 'boarSeasonTotal']);
            }
            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
            saveState({ immediate: true });
            renderAll();
        }

        function validateAllSessionKills() {
            if (!isChiefAuthenticated() || !Array.isArray(s.kills)) return;
            const at = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
            const by = loggedHunterName || 'Chef de battue';
            let changed = 0;
            s.kills.forEach((k, idx) => {
                if (k && k.date === D && ((k.session || '1') === SESS || (!k.session && SESS === '1')) && !k.validated) {
                    s.kills[idx] = { ...k, validated: true, validatedAt: at, validatedBy: by };
                    changed++;
                }
            });
            if (!changed) {
                alert('Tous les prélèvements de cette séance sont déjà validés.');
                return;
            }
            if (typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow(['kills', 'boarSeasonTotal']);
            }
            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
            saveState({ immediate: true });
            renderAll();
        }

        // === DIFFUSION CIBLÉE DES MESSAGES (TOUS / POSTÉS / TRAQUEURS / CHASSEUR PRÉCIS) ===
        function sendTargetedChiefMessage() {
            if (!isChiefAuthenticated()) return;
            const target = ($('c-msg-target')?.value || 'all').trim();
            const specificHid = ($('c-msg-hunter')?.value || '').trim();
            const rawText = ($('c-msg-text')?.value || '').trim();
            if (!rawText) {
                alert('Saisissez le message à diffuser.');
                return;
            }
            const obj = ChiefConsole.sess();
            const zObj = (s.zones || []).find(z => String(z.id) === String(obj.zoneId || ''));
            const zLbl = zObj ? zObj.nom : (obj.secteur || s.commune || 'Battue');
            const at = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
            const allHunters = (s.hunters || []).filter(Boolean);

            let recipients = [];
            let audienceLabel = 'Tous les chasseurs';
            if (target === 'postes') {
                const assignedIds = new Set(Object.values(obj.as || {}).filter(Boolean).map(String));
                recipients = allHunters.filter(h => assignedIds.has(String(h.id)) || (isHunterPresentForDate(h, D, SESS) && !stripAccents(h.role || '').includes('traqueur')));
                audienceLabel = `Postés (${recipients.length})`;
            } else if (target === 'traqueurs') {
                const trIds = new Set((obj.trackers || []).map(t => String(t.hunterId)));
                recipients = allHunters.filter(h => trIds.has(String(h.id)) || (isHunterPresentForDate(h, D, SESS) && stripAccents(h.role || '').includes('traqueur')));
                audienceLabel = `Traqueurs (${recipients.length})`;
            } else if (target === 'presents') {
                recipients = allHunters.filter(h => isHunterPresentForDate(h, D, SESS));
                audienceLabel = `Présents du jour (${recipients.length})`;
            } else if (target === 'one') {
                const oneH = allHunters.find(h => String(h.id) === specificHid);
                if (!oneH) {
                    alert('Sélectionnez le chasseur destinataire.');
                    return;
                }
                recipients = [oneH];
                audienceLabel = hn(oneH);
            } else {
                recipients = allHunters;
                audienceLabel = `Tous (${recipients.length})`;
            }

            if (!recipients.length) {
                alert('Aucun destinataire trouvé pour ce ciblage sur la séance.');
                return;
            }

            if (!s.hunterNotifications || typeof s.hunterNotifications !== 'object') s.hunterNotifications = {};
            const baseId = 'msg_' + Date.now();
            const fullMsg = `📣 [${audienceLabel}] ${rawText}`;

            recipients.forEach(h => {
                const hid = String(h.id);
                if (!Array.isArray(s.hunterNotifications[hid])) s.hunterNotifications[hid] = [];
                const myP = getMyTodayPost(hid, obj);
                s.hunterNotifications[hid].unshift({
                    id: `${baseId}_${hid}`,
                    date: D,
                    dateFr: fd(D),
                    sessionLabel: sessLabel(SESS),
                    zone: zLbl,
                    post: myP ? `${myP.numero}${myP.nom ? ' (' + myP.nom + ')' : ''}` : '',
                    message: fullMsg,
                    createdAt: at,
                    audience: audienceLabel
                });
            });

            if (target === 'all' || target === 'presents') {
                if (!Array.isArray(s.hunterAlerts)) s.hunterAlerts = [];
                s.hunterAlerts.unshift({
                    id: baseId,
                    date: D,
                    dateFr: fd(D),
                    session: SESS,
                    sessionLabel: sessLabel(SESS),
                    zone: zLbl,
                    message: fullMsg,
                    sentAt: at
                });
            }

            if ($('c-msg-text')) $('c-msg-text').value = '';
            saveState({ immediate: true });
            renderAll();
            alert(`✓ Message diffusé à : ${audienceLabel}.`);
        }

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
                commune: s.commune || 'Mosset (66500)',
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
                commune: s.commune || 'Mosset (66500)',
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
            s.boarSeasonTotal = 0;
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

        function mergeHuntersLists(localHunters, remoteHunters, delChiefs = {}, delHunterIds = {}) {
            const map = new Map();
            const order = [];
            const upsert = (h, preferLocal) => {
                if (!h || !h.id) return;
                const hid = String(h.id);
                const hKey = stripAccents(hid);
                const lidKey = stripAccents(getHunterLoginId(h));
                if (delHunterIds[hid] || delChiefs[hKey] || (lidKey && delChiefs[lidKey])) return;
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
                    const chosenHclot = pickByTs(lS, rS, lCarnetTs, rCarnetTs, o => o.heureCloture);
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
            'chiefPresetOverrides', 'gibierSources', 'localChasse', 'pois'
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
