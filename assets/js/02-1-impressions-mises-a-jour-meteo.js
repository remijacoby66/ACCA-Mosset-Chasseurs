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
                // v400 : d'abord un tout petit fichier (quelques octets) ; la page entière n'est lue que s'il y a une nouvelle version
                try {
                    const vr = await fetch(new URL('version.txt?_chk=' + Date.now(), location.href).href, { cache: 'no-store' });
                    if (vr && vr.ok) { const vt = String(await vr.text()).trim(); if (/^\d{4}\.\d+\.\d+\.\d+$/.test(vt) && vt === APP_BUILD_VERSION) return false; }
                } catch (e) {}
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
                    // v400 : on ne vide plus la copie du téléphone ; on range d'abord la nouvelle version complète.
                    // Si le réseau ne suffit pas, l'ancienne copie reste en place et on réessaiera plus tard.
                    if (!(await rangerVersionHtml(htmlText))) return false;
                    if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
                        try {
                            const regs = await navigator.serviceWorker.getRegistrations();
                            await Promise.all(regs.filter(r => !/sw\.js/.test((r.active && r.active.scriptURL) || (r.waiting && r.waiting.scriptURL) || (r.installing && r.installing.scriptURL) || '')).map(r => r.unregister().catch(() => {})));
                        } catch (e) {}
                    }
                    window._availableServerBuild = serverBuild;
                    window._lastSyncStatus = 'Nouvelle version disponible';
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

        // v400 : range une version complète (page + tous ses morceaux) dans la copie du téléphone avant de l'utiliser
        async function rangerVersionHtml(html) {
            if (typeof caches === 'undefined' || !caches.open) return true;
            try {
                const c = await caches.open('acca-shell-v1'), scope = new URL('./', location.href).href;
                const parts = [...new Set([...String(html || '').matchAll(/(?:src|href)="(assets\/[^"]+\?v=[^"]+)"/g)].map(x => new URL(x[1], scope).href))];
                if (!parts.length) return false;
                for (const a of parts) { if (await c.match(a)) continue; const x = await fetch(a, { cache: 'reload' }); if (!x.ok) return false; await c.put(a, x); }
                const page = () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
                await c.put(scope, page()); await c.put(scope + 'index.html', page());
                return true;
            } catch (e) { return false; }
        }
        async function refreshAppCacheOnNewBuild() {
            let prevBuild = '';
            try { prevBuild = String(localStorage.getItem(APP_VERSION_KEY) || ''); } catch (e) {}
            if (prevBuild !== APP_BUILD_VERSION) {
                try { localStorage.setItem(APP_VERSION_KEY, APP_BUILD_VERSION); } catch (e) {}
                // v400 : la nouvelle version est rangée en silence dans la copie du téléphone (rien n'est effacé, aucun message)
                try { const r = await fetch(new URL('./', location.href).href, { cache: 'no-store' }); if (r.ok) await rangerVersionHtml(await r.text()); } catch (e) {}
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
                // v396 : on ne vide plus la copie du téléphone (sinon, sans réseau ensuite, écran blanc).
                // On range d'abord la nouvelle version complète ; si le réseau ne suffit pas, l'appli actuelle reste en place.
                if (typeof caches !== 'undefined' && caches.open) {
                    try {
                        const c = await caches.open('acca-shell-v1'), scope = new URL('./', location.href).href;
                        const r = await fetch(scope, { cache: 'no-store' }); if (!r.ok) throw new Error('page');
                        const html = await r.text();
                        const parts = [...new Set([...html.matchAll(/(?:src|href)="(assets\/[^"]+\?v=[^"]+)"/g)].map(x => new URL(x[1], scope).href))];
                        for (const a of parts) { if (await c.match(a)) continue; const x = await fetch(a, { cache: 'reload' }); if (!x.ok) throw new Error('part'); await c.put(a, x); }
                        const page = () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
                        await c.put(scope, page()); await c.put(scope + 'index.html', page());
                    } catch (e) {
                        if (!navigator.onLine || /page|part|fetch|network/i.test(String(e && e.message))) { alert('Le réseau ne suffit pas pour mettre à jour maintenant.\n\nTon appli actuelle reste utilisable, même sans réseau. Réessaie avec une meilleure connexion.'); return; }
                    }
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
            const cacheKey = `${dateIso}` + ((typeof V2 !== 'undefined' && V2.meteoZone && V2.meteoZone(dateIso)) ? '|' + V2.meteoZone(dateIso).id : '');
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
                            <div class="text-xs font-extrabold text-[#153b2e]">${E(s.weatherCityLabel || communeDefaut())} ${s.weatherElevation != null ? '(' + E(s.weatherElevation) + ' m)' : ''} · ${fd(dateIso)}</div>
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
                let wLat = legacyCoords ? 42.6692 : (Number.isFinite(Number(s.weatherLat)) ? Number(s.weatherLat) : 42.6692);
                let wLng = legacyCoords ? 2.3489 : (Number.isFinite(Number(s.weatherLng)) ? Number(s.weatherLng) : 2.3489);
                let wElev = Number.isFinite(Number(s.weatherElevation)) ? Number(s.weatherElevation) : 750;
                try { const zp = (typeof V2 !== 'undefined' && V2.meteoZone) ? V2.meteoZone(dateIso) : null; if (zp) { wLat = zp.lat; wLng = zp.lng; wElev = null; } } catch (e) {} /* v471 : équipe sur plusieurs communes : météo de la zone de la battue (altitude réelle du terrain) */
                const url = `https://api.open-meteo.com/v1/forecast?latitude=${wLat}&longitude=${wLng}${wElev == null ? '' : '&elevation=' + wElev}&current=temperature_2m,apparent_temperature,relative_humidity_2m,pressure_msl,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,apparent_temperature,cloud_cover,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation_probability&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,wind_gusts_10m_max,precipitation_sum,precipitation_probability_max&timezone=Europe%2FParis&past_days=14&forecast_days=7`;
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

