// Carnet d’Or — partie 5/8 (05-ecrans). Découpé de index.html sans changement de code.

        function renderChiefConsole() { if (!isChiefAuthenticated()) return; ChiefConsole.render(); }

        function toggleAddHunterPanel() {
            window.addHunterOpen = !window.addHunterOpen;
            const drawer = document.getElementById('c-add-hunter-drawer');
            const badge = document.getElementById('c-add-hunter-badge');
            if (badge) badge.textContent = window.addHunterOpen ? '▲ Fermer' : '▼ Ouvrir';
            if (drawer) {
                drawer.classList.toggle('hidden', !window.addHunterOpen);
                if (window.addHunterOpen) {
                    const nomInp = document.getElementById('c-hnom');
                    if (nomInp) {
                        try { nomInp.focus({ preventScroll: true }); } catch (e) { nomInp.focus(); }
                    }
                }
                return;
            }
            if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render) ChiefConsole.render();
        }

        function updateChefBottomNav() {
            const navEl = $('nav');
            if (!navEl || !isChiefAuthenticated()) return;
            const chefBottomTabs = [
                ['carnet', 'carnet', 'Carnet', false],
                ['territoire', 'carte', 'Carte', false],
                ['accueil', 'accueil', 'Accueil', true],
                ['chat', 'chat', 'Chat', false],
                ['equipe', 'equipe', 'Équipe', false]
            ];
            const curCTab = (typeof ChiefConsole !== 'undefined' && ChiefConsole.getTab) ? ChiefConsole.getTab() : 'carnet';
            const mappedActive = tab === 'compte' ? '' : tab === 'accueil' ? 'accueil' : (tab === 'chat' ? 'chat' : (tab === 'territoire' ? 'territoire' : (tab === 'carnet' ? 'carnet' : ((curCTab === 'zones' || curCTab === 'postes' || curCTab === 'territoire') ? 'territoire' : curCTab))));
            navEl.className = 'grid grid-cols-5 gap-1 mx-1 sm:mx-2.5 mb-2.5 mt-1.5 p-2 rounded-[28px] bg-white shrink-0 border-2 border-[#d9d1c1]';
            navEl.style.minHeight = '66px';
            navEl.style.boxShadow = '0 8px 24px rgba(19, 37, 30, 0.14)';
            const _navHtml = chefBottomTabs.map(([k, ico, lbl, isHomeHighlight]) => {
                const on = (mappedActive === k);
                const cls = isHomeHighlight ? ('home ' + (on ? 'map-tab-center is-active-map' : 'map-tab-center')) : ((k === 'carnet' ? 'carnet ' : '') + (on ? 'on' : ''));
                const actionExpr = k === 'accueil' ? "go('accueil')" : (k === 'chat' ? "go('chat')" : (k === 'carnet' ? "go('carnet')" : (k === 'territoire' ? "go('territoire')" : `ChiefConsole.setTab('${k}')`)));
                return `<button type="button" onclick="${actionExpr}" title="${E(lbl)}" class="nvb ${cls}">${isHomeHighlight && IS_MOSSET_ROOT ? '<img class="nav-blason" src="images/blason-mosset.webp" alt="">' : navSvg(ico)}<span class="nav-lbl">${E(lbl === 'Zones/Postes' ? 'Zones' : lbl)}</span></button>`;
            }).join('');
            if (navEl.__h !== _navHtml) { navEl.innerHTML = _navHtml; navEl.__h = _navHtml; }
        }
              


        let hunterPreviewMap = null;
        let hunterPreviewLayer = null;
        let hunterPreviewSig = '';
        function renderHunterZonePreview(sd, zObj, myPost) {
            let container = $('hunter-zone-preview');
            if (!container || typeof L === 'undefined') return;
            // v244 : l'écran est redessiné à chaque synchro ; on REMET la carte déjà chargée dans le nouveau cadre
            // (au lieu de la détruire et la recréer, ce qui faisait « sauter » la carte et perdre le zoom du chasseur)
            if (hunterPreviewMap && hunterPreviewMap.getContainer() !== container) {
                const oldEl = hunterPreviewMap.getContainer();
                if (oldEl && oldEl.isConnected === false) {
                    oldEl.id = 'hunter-zone-preview';
                    String(container.className || '').split(/\s+/).forEach(c => { if (c) oldEl.classList.add(c); });
                    container.replaceWith(oldEl);
                    container = oldEl;
                } else {
                    try { hunterPreviewMap.remove(); } catch (e) {}
                    hunterPreviewMap = null;
                    hunterPreviewLayer = null;
                    hunterPreviewSig = '';
                }
            }
            container.style.pointerEvents = 'auto';
            // v382 : rien n'a changé (même zone, mêmes postes, mêmes prélèvements) → on ne redessine pas la mini-carte
            try {
                const _k = s.kills || [], _sig = JSON.stringify([zObj && zObj.id, zObj && zObj.pts, sd && sd.secteur, sd && sd.as, (V2.npSess().inPlace || 0), myPost && myPost.id, _k.length, _k.length && _k[_k.length - 1].id, (s.postes || []).length, (s.zones || []).length, s.localChasse, hunterPrefs.mapPostFreeColor, hunterPrefs.mapPostBusyColor, hunterPrefs.mapPostMineColor, typeof V2 !== 'undefined' ? V2.rev : 0]);
                if (hunterPreviewMap && hunterPreviewMap.getContainer() === container && window._hzpSig === _sig) return;
                window._hzpSig = _sig;
            } catch (e) {}
            if (!hunterPreviewMap) {
                hunterPreviewMap = L.map(container, { zoomSnap: .25,
                    zoomControl: false,
                    attributionControl: false,
                    dragging: true,
                    touchZoom: true,
                    doubleClickZoom: false,
                    scrollWheelZoom: false,
                    boxZoom: false,
                    keyboard: false,
                    tap: true
                });
                sourceCarte(hunterPreviewMap); // v553 : photo IGN avec ou sans réseau (sans réseau : zoom 18 au plus, celui qui est gardé)
                L.tileLayer(IGN_ORTHO_URL, { maxZoom: 19, maxNativeZoom: navigator.onLine === false ? 18 : 19, attribution: SRC_IGN }).addTo(hunterPreviewMap);
                if (navigator.onLine !== false) L.tileLayer(IGN_NOMS_URL, { maxZoom: 18, attribution: SRC_IGN }).addTo(hunterPreviewMap);
                hunterPreviewLayer = L.layerGroup().addTo(hunterPreviewMap);
            }
            hunterPreviewLayer.clearLayers();
            if (hasLocal()) L.marker([Number(s.localChasse.lat), Number(s.localChasse.lng)], { interactive: false, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: localMarkerHtml(true) }) }).addTo(hunterPreviewLayer);
            drawKillMarkers(hunterPreviewLayer, true);
            const bounds = [];

            const targetZone = zObj || ((s.zones || []).find(z => stripAccents(z.nom) === stripAccents((sd && sd.secteur) || '')) || null);
            const hasActiveZone = Boolean(targetZone && Array.isArray(targetZone.pts) && targetZone.pts.length >= 3);

            if (hasActiveZone) {
                const zCol = targetZone.col || '#153b2e';
                const poly = L.polygon(targetZone.pts, {
                    color: '#ffffff',
                    weight: 4.5,
                    opacity: 0.92,
                    fillColor: zCol,
                    fillOpacity: 0.24,
                    interactive: false
                }).addTo(hunterPreviewLayer);
                L.polygon(targetZone.pts, {
                    color: zCol,
                    weight: 2.5,
                    fill: false,
                    interactive: false
                }).addTo(hunterPreviewLayer);
                const center = poly.getBounds().getCenter();
                L.marker(center, {
                    interactive: false,
                    icon: L.divIcon({
                        className: 'lf',
                        html: `<div class="zone-lbl"><span>${E(targetZone.nom)}</span></div>`
                    })
                }).addTo(hunterPreviewLayer);
                poly.getLatLngs()[0].forEach(ll => bounds.push([ll.lat, ll.lng]));

                const zonePosts = (s.postes || []).filter(p => {
                    if (!p || !Number.isFinite(Number(p.lat)) || !Number.isFinite(Number(p.lng))) return false;
                    return posteZones(p).map(String).includes(String(targetZone.id));
                });

                const _pf = hunterPrefs.mapPostFreeColor || s.mapPostFreeColor || '#16a34a', _pb = hunterPrefs.mapPostBusyColor || s.mapPostBusyColor || '#ea580c', _pm = hunterPrefs.mapMyPostColor || s.mapMyPostColor || '#0f766e', _pt = hunterPrefs.mapTrackerColor || s.mapTrackerColor || '#2563eb';
                zonePosts.forEach(p => {
                    const isMine = myPost && String(myPost.id) === String(p.id);
                    const occUid = ((sd && sd.as) || {})[p.id];
                    const occH = occUid ? (s.hunters || []).find(h => String(h.id) === String(occUid)) : null;
                    const col = isMine ? _pm : (occH ? _pb : ((V2.lgCol && V2.lgCol(p)) || _pf));
                    const pNum = String(p.numero || p.nom || '').trim();
                    L.marker([Number(p.lat), Number(p.lng)], {
                        interactive: false,
                        icon: L.divIcon({
                            className: 'lf',
                            iconSize: [0, 0],
                            html: pmxHtml({ col, cls: isMine ? '' : V2.npCls(p, sd), small: true, label: E(posteCourt(pNum)) + (isMine ? ' · MOI' : ''), img: occH ? ((V2.persoFig && V2.persoFig(occH.id)) || MAP_IMG.poste) : MAP_IMG.mirador, sub: occH ? E(hnCourt(occH)) : '' })
                        })
                    }).addTo(hunterPreviewLayer);
                    bounds.push([Number(p.lat), Number(p.lng)]);
                });
                ((sd && sd.trackers) || []).forEach(tr => {
                    if (!Number.isFinite(Number(tr.lat)) || !Number.isFinite(Number(tr.lng))) return;
                    if (tr.zoneId && String(tr.zoneId) !== String(targetZone.id)) return;
                    const th = (s.hunters || []).find(x => String(x.id) === String(tr.hunterId));
                    const rad = Math.max(20, Math.min(2000, +tr.radius || 150));
                    drawTrackerArrow(hunterPreviewLayer, tr, _pt);
                    L.marker([tr.lat, tr.lng], {
                        interactive: false,
                        icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: pmxHtml({ col: _pt, small: true, label: E(hnCourt(th) || 'Traqueur') + (tr.label ? ' · ' + E(tr.label) : ''), img: (th && V2.persoFig && V2.persoFig(th.id)) || MAP_IMG.traqueur }) })
                    }).addTo(hunterPreviewLayer);
                });
            } else {
                const mosPts = (Array.isArray(s.mossetPts) && s.mossetPts.length >= 3) ? s.mossetPts : MOS;
                const mPoly = L.polygon(mosPts, {
                    color: '#dc2626',
                    weight: 3.5,
                    opacity: 0.95,
                    fillColor: '#dc2626',
                    fillOpacity: 0.08,
                    interactive: false
                }).addTo(hunterPreviewLayer);
                const mCenter = mPoly.getBounds().getCenter();
                L.marker(mCenter, {
                    interactive: false,
                    icon: L.divIcon({
                        className: 'lf',
                        html: `<div class="zone-lbl"><span>${E(getHeaderCommuneName())}</span></div>`
                    })
                }).addTo(hunterPreviewLayer);
                mPoly.getLatLngs()[0].forEach(ll => bounds.push([ll.lat, ll.lng]));
            }

            if (myPost && Number.isFinite(Number(myPost.lat)) && Number.isFinite(Number(myPost.lng))) {
                bounds.push([Number(myPost.lat), Number(myPost.lng)]);
            }

            // on ne recadre que si la zone ou mon poste ont changé : sinon la carte reste exactement où le chasseur l'a mise
            const viewSig = [targetZone && targetZone.id, myPost && myPost.id, hasActiveZone].join('|');
            if (hunterPreviewSig === viewSig) { try { hunterPreviewMap.invalidateSize(false); } catch (e) {} return; }
            hunterPreviewSig = viewSig;
            window._pvBounds = bounds.slice();
            const fitPreview = () => {
                if (!hunterPreviewMap || hunterPreviewMap.getContainer() !== container) return;
                if (container.clientWidth < 20 || container.clientHeight < 20) { hunterPreviewSig = ''; return; } // cadre masqué : on recadrera à la prochaine fois
                hunterPreviewMap.invalidateSize(true);
                setTimeout(() => { try { V2.pvfit(); } catch (e) {} }, 60);
                if (myPost && Number.isFinite(Number(myPost.lat)) && Number.isFinite(Number(myPost.lng)) && hasActiveZone) {
                    hunterPreviewMap.fitBounds(bounds, { paddingTopLeft: [16, 60], paddingBottomRight: [16, 12], maxZoom: 15 });
                } else if (bounds.length) {
                    hunterPreviewMap.fitBounds(bounds, { paddingTopLeft: [14, 58], paddingBottomRight: [14, 12], maxZoom: hasActiveZone ? 15 : 13 });
                } else {
                    hunterPreviewMap.setView(IS_MOSSET_PLACE ? [42.675, 2.31] : [Number(s.weatherLat) || DEP.c[0], Number(s.weatherLng) || DEP.c[1]], 12);
                }
            };
            requestAnimationFrame(fitPreview);
            setTimeout(fitPreview, 140);
            setTimeout(fitPreview, 340);
        }


        function isHunterOnActiveCommune(h) {
            if (!h) return false;
            const activeComm = s.commune || MOSSET_COMMUNE_LABEL;
            if (!h.commune) return isMossetLabel(activeComm);
            return stripAccents(h.commune) === stripAccents(activeComm);
        }

        
        function getHunterBoarSeasonTotal() {
            const killsAll = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
            const boarKillsCount = killsAll.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
            const manualTotal = Number(s.boarSeasonTotal);
            return Number.isFinite(manualTotal) && manualTotal > 0 ? Math.max(manualTotal, boarKillsCount) : boarKillsCount;
        }

        function gResteTuile() { const tags = (s.tags || []).filter(Boolean), kills = gKillsSaison(), src = gSources(); let R = 0, A = 0; tags.forEach(t => src.forEach(x => { const a = gAttr(t, x.id); A += a; R += Math.max(0, a - gUsed(t, x.id, kills)); })); if (!A) return ''; const col = R === 0 ? '#6b7280' : (R / A <= 0.25 ? '#c2410c' : '#15803d'); return `<span class="pc-reste" style="background:${col}"><b>${R}</b> ${R > 1 ? 'restantes' : 'restante'}</span>`; }
        // v346 : « Ce qu'il reste » — le plan de chasse en un coup d'œil (chef et chasseur)
        // v358 : statistiques de saison au-dessus de l'historique (chef et chasseur)
        function gHistStatSet(t) { window._hstTab = t; renderAll(); }
        function gHistStatsHtml() {
            try {
                const st = s.season || '1900-01-01', en = s.seasonEnd || '2999-12-31';
                const K = (s.kills || []).filter(k => k && k.date && k.date >= st && k.date <= en);
                const jours = new Set(); try { (typeof getHunterBattueHistoryRows === 'function' ? getHunterBattueHistoryRows() : []).forEach(r => { if (r && r.dateIso && r.dateIso >= st && r.dateIso <= en) jours.add(r.dateIso); }); } catch (e) {}
                /* v579 : les sangliers comptés à la main par le chef comptent aussi, comme au Tableau de chasse et dans Saison ; ils n'ont ni date, ni zone, ni tireur */
                const main = Math.max(0, (Number(getHunterBoarSeasonTotal()) || 0) - K.filter(k => stripAccents(k.sp || '').toLowerCase().includes('sanglier')).length), tot = K.length + main;
                if (!tot && !jours.size) return '';
                const cnt = (arr, f) => { const m = new Map(); arr.forEach(k => { const v = f(k); if (v) m.set(v, (m.get(v) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
                const esp = cnt(K.concat(Array(main).fill({ sp: 'Sanglier' })), k => String(k.sp || 'Autre'));
                const tab = ['mois', 'zones', 'postes', 'tireurs'].includes(window._hstTab) ? window._hstTab : 'mois';
                const MO = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
                let rows = [];
                if (tab === 'mois') { const m = new Map(); K.forEach(k => { const key = k.date.slice(0, 7); m.set(key, (m.get(key) || 0) + 1); }); rows = [...m.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => [MO[Number(k.slice(5, 7)) - 1] + ' ' + k.slice(2, 4), v]); }
                else if (tab === 'zones') rows = cnt(K, k => { const zid = k.zoneId || ((((s.battues || {})[k.date] || {}).sessions || {})[k.session] || {}).zoneId; const z = (s.zones || []).find(x => x && String(x.id) === String(zid)); return z ? (z.nom || z.name || 'Zone') : (zid ? 'Zone supprimée' : 'Sans zone'); });
                else if (tab === 'postes') rows = cnt(K, k => { if (!k.posteId) return 'Sans poste'; const p = (s.postes || []).find(x => x && String(x.id) === String(k.posteId)); return p ? (p.numero || p.nom || 'Poste') : 'Poste supprimé'; }).slice(0, 8);
                else rows = cnt(K, k => { const h = (s.hunters || []).find(x => x && String(x.id) === String(k.hunterId)); return h ? hn(h) : (k.tireur || ''); }).slice(0, 8);
                const max = Math.max(1, ...rows.map(r => r[1]));
                const me = (typeof loggedHunterId !== 'undefined' && loggedHunterId) ? String(loggedHunterId) : '', mine = me ? K.filter(k => String(k.hunterId) === me).length : 0;
                const tb = (id, l) => `<button type="button" onclick="gHistStatSet('${id}')" style="flex:1;min-width:0;padding:7px 4px;border-radius:12px;font-weight:800;font-size:12px;border:2px solid #153b2e;${tab === id ? 'background:#153b2e;color:#fff' : 'background:#fff;color:#153b2e'}">${l}</button>`;
                return `<div class="np-c space-y-2.5">
                    <div style="display:flex;align-items:center;gap:8px;cursor:pointer" role="button" aria-expanded="${!!window._hstOuvert}" onclick="window._hstOuvert=!window._hstOuvert;renderAll()"><div style="flex:1;min-width:0"><h2 style="font-size:21px">Bilan</h2></div>
                    <div style="text-align:right"><b style="font-size:24px;font-weight:800;color:#15803d;line-height:1">${tot}</b><div style="font-size:10.5px;font-weight:800;color:#4B5B54">prélèvement${tot > 1 ? 's' : ''} · ${jours.size} battue${jours.size > 1 ? 's' : ''}</div></div><span class="hst-chev" style="display:inline-flex;width:30px;height:30px;border-radius:99px;background:#FBF3DF;align-items:center;justify-content:center;color:#A8762A;font-weight:900;transition:transform .2s;${window._hstOuvert ? 'transform:rotate(180deg)' : ''}">⌄</span></div>
                    ${window._hstOuvert ? (() => `
                    ${me ? `<div style="font-size:12px;font-weight:800;color:#13251e;background:#FBF3DF;border-radius:12px;padding:6px 10px">Toi : ${mine} prélèvement${mine > 1 ? 's' : ''} cette saison</div>` : ''}
                    ${esp.length ? `<div style="display:flex;flex-wrap:wrap;gap:5px">${esp.map(([n, v]) => `<span style="font-size:12px;font-weight:800;padding:4px 9px;border-radius:99px;background:#f0fdf4;border:1px solid #86efac;color:#14532d">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco(n) : ''}${E(n)} <b>${v}</b></span>`).join('')}</div>` : ''}
                    ${main ? `<div class="hst-main">Dont ${main} sanglier${main > 1 ? 's' : ''} compté${main > 1 ? 's' : ''} à la main par le chef. Sans date ni tireur : ${main > 1 ? 'ils ne sont' : 'il n’est'} pas dans le détail ci-dessous.</div>` : ''}
                    <div style="display:flex;gap:5px">${tb('mois', 'Par mois')}${tb('zones', 'Zones')}${tb('postes', 'Postes')}${tb('tireurs', 'Tireurs')}</div>
                    ${rows.length ? `<div style="display:flex;flex-direction:column;gap:5px">${rows.map(([n, v]) => `<div style="display:flex;align-items:center;gap:7px"><span style="flex:0 0 38%;max-width:38%;font-size:12px;font-weight:700;color:#13251e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(n)}</span><div style="flex:1;height:14px;border-radius:8px;background:rgba(0,0,0,.06);overflow:hidden"><div style="height:100%;width:${Math.round(v / max * 100)}%;background:#15803d;border-radius:8px"></div></div><b style="min-width:22px;text-align:right;font-size:13px">${v}</b></div>`).join('')}</div>` : `<div class="text-xs text-slate-500">Aucun prélèvement pour l’instant.</div>`}
                    <button type="button" onclick="V2.livret()" class="btn btn-soft w-full text-sm py-2">📖 Livret de la saison (à imprimer / PDF)</button>
                    <div style="font-size:11px;font-weight:600;color:#6b7a72">Le détail d’une date précise est juste en dessous.</div>
                    `)() : ''}
                </div>`;
            } catch (e) { return ''; }
        }

        function gResteSet(id) { window._resteSrc = id; renderAll(); }
        function gResteEdit(c) { window._resteNom = null; window._resteEdit = window._resteEdit === c ? null : c; renderAll(); }
        function gResteAdj(c, sid, v) { const t = (s.tags || []).find(x => x && x.c === c); if (!t || typeof ChiefConsole === 'undefined') return; ChiefConsole.setQuota(c, sid, Math.max(0, v)); }
        function gResteHtml(edit) {
            const tags = (s.tags || []).filter(Boolean), src = gSources(), kills = gKillsSaison();
            if (!tags.length || !src.length) return '';
            let sid = gSrcId(window._resteSrc); if (!src.some(x => x.id === sid)) sid = src[0].id;
            const SP = gSrcPal(sid), snom = gSrcName(sid);
            const rows = tags.map(t => { const A = gAttr(t, sid), u = gUsed(t, sid, kills); return { t, A, R: Math.max(0, A - u) }; }).filter(o => o.A > 0 || (edit && (window._resteEdit === o.t.c || !src.some(x => gAttr(o.t, x.id) > 0))));
            rows.sort((a, b) => (b.R > 0) - (a.R > 0) || b.R - a.R);
            const totR = rows.reduce((n, o) => n + o.R, 0), totA = rows.reduce((n, o) => n + o.A, 0);
            const card = o => { const ed = edit && window._resteEdit === o.t.c, cq = E(String(o.t.c || '')).replace(/'/g, '&#39;'), used = o.A - o.R + Math.max(0, gUsed(o.t, sid, kills) - o.A), nom = V2.bagNom(o.t) || 'Bague', im = V2.bagImg(o.t) ? V2.bagImg(o.t) : (typeof V2 !== 'undefined' && V2.cdoImg) ? V2.cdoImg(nom + ' ' + (o.t.c || '')) || V2.cdoImg(o.t.c || '') || (/jeune|cej/i.test(nom + o.t.c) ? 'images/animaux/daguet.webp' : '') : '';
                const fin = o.R === 0, bas = !fin && (o.R <= 1 || o.R / o.A <= 0.25), col = fin ? '#9ca3af' : bas ? '#c2410c' : '#15803d', bgc = fin ? '#f3f4f6' : bas ? '#fff7ed' : '#f0fdf4', pct = (o.A ? Math.round(o.R / o.A * 100) : 0);
                const bt = (lbl, v) => `<button type="button" onclick="event.stopPropagation();gResteAdj('${cq}','${E(sid)}',${v})" style="width:34px;height:34px;border-radius:10px;border:2px solid ${SP.fg};background:#fff;color:${SP.fg};font-weight:800;font-size:18px;line-height:1">${lbl}</button>`;
                const edHtml = ed ? `<div onclick="event.stopPropagation()" style="border-top:1px dashed ${col};padding-top:6px;display:flex;flex-direction:column;gap:5px">
                    <div class="gr-nom"><label for="gr-nom-i">Nom de l’animal</label><input id="gr-nom-i" class="in" maxlength="40" autocomplete="off" enterkeyhint="done" value="${E(window._resteNom && window._resteNom.c === o.t.c ? window._resteNom.v : V2.bagNom(o.t))}" data-c="${E(o.t.c)}" oninput="window._resteNom={c:this.dataset.c,v:this.value}" onkeydown="if(event.key==='Enter'){event.preventDefault();ChiefConsole.especeNom(this.dataset.c,this.value)}"><button type="button" onclick="event.stopPropagation();const i=document.getElementById('gr-nom-i');ChiefConsole.especeNom(i.dataset.c,i.value)">Changer</button></div>
                    <div style="display:flex;align-items:center;gap:5px"><span style="flex:1;font-size:11px;font-weight:800;color:#4B5B54">Attribuées</span>${bt('−', o.A - 1)}<b style="min-width:24px;text-align:center;font-size:17px">${o.A}</b>${bt('+', o.A + 1)}</div>
                    <div style="display:flex;align-items:center;gap:5px"><span style="flex:1;font-size:11px;font-weight:800;color:#4B5B54">Reste</span>${bt('−', o.A - 1 < gUsed(o.t, sid, kills) ? o.A : o.A - 1)}<b style="min-width:24px;text-align:center;font-size:17px;color:${col}">${o.R}</b>${bt('+', o.A + 1)}</div>
                    <div style="display:flex;align-items:center;gap:6px"><span style="flex:1;font-size:10.5px;font-weight:700;color:#6b7a72">Tirées : ${gUsed(o.t, sid, kills)} · touche la carte pour fermer</span><button type="button" onclick="event.stopPropagation();ChiefConsole.delSpeciesQuota('${cq}')" style="font-size:11px;font-weight:800;color:#b91c1c;background:#fee2e2;border-radius:9px;padding:4px 8px">✕ Supprimer l’espèce</button></div></div>` : '';
                return `<div class="gr-c" ${edit ? `onclick="gResteEdit('${cq}')" ` : ''}style="${edit ? 'cursor:pointer;' : ''}${ed ? 'grid-column:1 / -1;box-shadow:0 0 0 3px ' + SP.fg + ';' : ''}min-width:0;overflow:hidden;background:${bgc};border:2px solid ${col};border-radius:16px;padding:9px;display:flex;flex-direction:column;gap:5px;${fin && !ed ? 'opacity:.75' : ''}">
                    <div style="display:flex;align-items:center;gap:6px"><div class="gr-im">${im ? `<img src="${im}" alt="" >` : '🎯'}</div>
                    <div style="min-width:0;flex:1"><div style="font-weight:800;font-size:12.5px;color:#13251e;line-height:1.15;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${E(nom)}</div>${o.t.l && o.t.c ? `<div style="font-size:10.5px;font-weight:700;color:#6b7a72">${E(o.t.c)}</div>` : ''}</div></div>
                    <div style="display:flex;align-items:baseline;gap:5px"><b style="font-size:30px;line-height:1;font-weight:800;color:${col}">${o.R}</b><span style="font-size:11.5px;font-weight:800;color:${col}">${!o.A ? 'Pas de bague' : fin ? 'Plus de bague' : 'restante' + (o.R > 1 ? 's' : '')}</span><span style="margin-left:auto;font-size:11px;font-weight:700;color:#6b7a72">/ ${o.A}</span></div>
                    <div style="height:7px;border-radius:9px;background:rgba(0,0,0,.08);overflow:hidden"><div style="height:100%;width:${pct}%;background:${col};border-radius:9px"></div></div>
                    ${(u => `<div style="font-size:11px;font-weight:700;line-height:1.3;color:${u > o.A ? '#b91c1c' : '#4B5B54'}">${o.A ? (u > o.A ? `${u} tirée${u > 1 ? 's' : ''} pour ${o.A} attribuée${o.A > 1 ? 's' : ''}` : u ? `${u} tirée${u > 1 ? 's' : ''} cette saison` : 'Aucune tirée') : u ? `${u} tirée${u > 1 ? 's' : ''}, aucune attribuée` : 'Aucune attribuée'}</div>`)(gUsed(o.t, sid, kills))}
                    ${V2.rbNums(o.t, sid, kills)}
                    ${src.length > 1 ? src.filter(x => x.id !== sid && gAttr(o.t, x.id) > 0).map(x => { const A = gAttr(o.t, x.id), r = Math.max(0, A - gUsed(o.t, x.id, kills)); return `<div style="font-size:11px;font-weight:700;color:${gSrcPal(x.id).fg}">${E(x.nom)} : reste ${r} / ${A}</div>`; }).join('') : ''}
                    ${edHtml}
                </div>`; };
            const btns = src.length > 1 ? `<div style="display:grid;grid-template-columns:repeat(${src.length},minmax(0,1fr));gap:6px">${src.map(x => { const P = gSrcPal(x.id), on = x.id === sid, r = tags.reduce((n, t) => n + Math.max(0, gAttr(t, x.id) - gUsed(t, x.id, kills)), 0);
                return `<button type="button" onclick="gResteSet('${E(x.id)}')" style="min-width:0;padding:8px 6px;border-radius:14px;font-weight:800;font-size:14px;cursor:pointer;border:2px solid ${P.fg};${on ? `background:${P.fg};color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25)` : `background:#fff;color:${P.fg}`}">${E(x.nom)} <span style="font-size:12px;opacity:.9">· ${r}</span></button>`; }).join('')}</div>` : '';
            return `<div class="sheet space-y-2" style="border:2px solid ${SP.fg};min-width:0;max-width:100%;overflow:hidden">
                <div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0"><div class="text-[10px] font-extrabold uppercase tracking-wider" style="color:${SP.fg}">Plan de chasse · ${E(snom)}</div><div class="font-display font-extrabold text-base text-[#13251e]">🎯 Ce qu’il reste à tirer</div></div>
                <div style="text-align:right"><b style="font-size:26px;font-weight:800;color:${totR ? '#15803d' : '#9ca3af'};line-height:1">${totR}</b><div style="font-size:10.5px;font-weight:800;color:#4B5B54">bague${totR > 1 ? 's' : ''} ${E(snom)} sur ${totA}</div></div></div>
                ${btns}
                ${rows.length ? `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;min-width:0">${rows.map(card).join('')}</div>` : `<div class="text-xs text-slate-500">Aucune bague ${E(snom)} attribuée.</div>`}
                ${(L => L.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><span style="font-size:12px;font-weight:700;color:#4B5B54">Seulement dans un autre plan :</span>${L.map(([t, x]) => `<button type="button" onclick="gResteSet('${E(x.id)}')" style="min-height:34px;padding:5px 10px;border-radius:99px;border:2px solid ${gSrcPal(x.id).fg};background:#fff;color:${gSrcPal(x.id).fg};font-size:12px;font-weight:800">${E(V2.bagNom(t))} · ${E(x.nom)} : reste ${Math.max(0, gAttr(t, x.id) - gUsed(t, x.id, kills))}</button>`).join('')}</div>` : '')(tags.filter(t => !rows.some(o => o.t === t)).flatMap(t => src.filter(x => x.id !== sid && gAttr(t, x.id) > 0).map(x => [t, x])))}
                ${edit ? aniDoubles().map(l => `<div style="border:2px solid #C2410C;background:#fff7ed;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px"><div style="font-size:13px;font-weight:700;color:#7c2d12;line-height:1.35"><b>${E(V2.bagNom(l[0]))} est écrit ${l.length} fois</b> (${l.map(t => E(t.c)).join(' et ')}). Le compte peut être faux.</div><button type="button" class="btn btn-accent text-sm py-2" onclick="ChiefConsole.especeReunir('${E(l[0].c)}')">Réunir en une seule ligne</button></div>`).join('') : ''}
                <div style="font-size:11px;font-weight:600;color:#6b7a72">La barre se vide à chaque bague posée.${edit ? ' Touche un animal pour changer son nom ou ses bagues.' : ''}</div>
            </div>`;
        }

        function getHunterTagsBreakdown(sourceMode = 'ACCA') {
            const sid = gSrcId(sourceMode) || 'A';
            const killsAll = gKillsSaison();
            const tagsList = Array.isArray(s.tags) ? s.tags.filter(Boolean) : [];
            return tagsList.map(t => {
                const code = String(t.c || '').trim();
                const label = String(t.l || code || 'Bracelet').trim();
                const attr = gAttr(t, sid);
                const used = killsAll.filter(k => {
                    if (!k || stripAccents(k.sp || '').includes('sanglier')) return false;
                    if (gKillSrc(k) !== sid) return false;
                    return String(k.code || '').trim().toUpperCase() === code.toUpperCase();
                }).length;
                const rem = Math.max(0, attr - used);
                return { code, label, attr, used, rem };
            });
        }


        function deleteHunterBattueHistory(dIso) {
            if (!dIso) return;
            if (!confirm(`Supprimer l’historique de battue du ${fd(dIso)} ?${(n => n ? '\n\n⚠ Cela supprime aussi ' + n + ' prélèvement' + (n > 1 ? 's' : '') + ' déclaré' + (n > 1 ? 's' : '') + ' ce jour-là.' : '')((s.kills || []).filter(k => k && String(k.date) === String(dIso)).length)}`)) return;
            const dKey = String(dIso);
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
            if (hunterHistDate === dKey) {
                hunterHistDate = '';
                hunterHistSess = '';
            }
            if (typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow([
                    'battues',
                    'deletedBattues',
                    'deletedBattueSessions',
                    'kills',
                    'boarSeasonTotal',
                    'hunterAlerts',
                    'hunterNotifications'
                ]);
            }
            saveState({ immediate: true });
            renderAll();
        }

        function openEditHistoSessionModal(dKey, sn = '1') {
            if (!isChiefAuthenticated()) {
                alert('Seul le Chef de battue peut modifier l’historique.');
                return;
            }
            const dateIso = String(dKey || D);
            const sessCode = (String(sn) === '2') ? '2' : '1';
            const sessLbl = sessCode === '2' ? 'Après-midi' : 'Matin';
            const dayRec = (s.battues && s.battues[dateIso]) || {};
            const sd = (dayRec.sessions && dayRec.sessions[sessCode]) || {
                zoneId: '',
                secteur: '',
                chefBattue: '',
                secretaireBattue: '',
                heureDebutTraque: '',
                heureFinTraque: '',
                heureCloture: '',
                consignes: s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste',
                as: {},
                trackers: [],
                consignesAck: {}
            };
            const zones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            const hunters = Array.isArray(s.hunters) ? s.hunters.filter(Boolean) : [];
            const postes = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
            const sessKills = (Array.isArray(s.kills) ? s.kills : []).filter(k =>
                k && String(k.date) === dateIso && ((k.session || '1') === sessCode || (!k.session && sessCode === '1'))
            );

            const killsRowsHtml = sessKills.map(k => `
                <div${tirTouche(k, [dateIso, sessCode])} class="p-2 rounded-xl bg-[#fffaf3] border border-[#e6cfb3] flex items-center justify-between gap-2 text-xs">
                    <div class="flex items-center gap-2 min-w-0">
                        ${k.photo ? `<img src="${E(k.photo)}" onclick="openLb(this.src)" class="w-11 h-11 object-cover rounded-lg border border-[#d9d1c1] shrink-0 cursor-pointer" alt="Photo">` : ''}
                        <div class="min-w-0">
                            <b>${E(k.sp || 'Sanglier')}</b>${k.code ? ` (${E(k.code)})` : ''}${k.br ? ` · Bague ${E(k.br)}` : ''}${k.w ? ` · ${E(k.w)} kg` : ''}
                            <div class="text-[11px] text-slate-600 truncate">${E(k.tireur || 'Tireur non précisé')}${k.poste ? ' · ' + E(k.poste) : ''}</div>
                        </div>
                    </div>
                    <button type="button" onclick="deleteKillFromHistoModal('${E(k.id)}', '${E(dateIso)}', '${E(sessCode)}')" class="btn btn-danger !py-1 !px-2 text-[10px] shrink-0">✕</button>
                </div>
            `).join('');

            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <h3 class="font-display font-extrabold text-base text-[#13251e]">✏ Modifier l’historique · ${fd(dateIso)}</h3>
                        <div class="text-[11px] font-bold text-[#235946]">Séance : ${E(sessLbl)} · Les modifications mettent à jour l’espace Chef &amp; Chasseur</div>
                    </div>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">✕</button>
                </div>
                <form onsubmit="saveEditHistoSessionModal(event, '${E(dateIso)}', '${E(sessCode)}')" class="space-y-2.5 pt-1 text-xs">
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label>Zone de chasse</label>
                            <select id="he-zone" class="in text-xs font-bold">
                                <option value="">— Aucune / Libre —</option>
                                ${zones.map(z => `<option value="${E(z.id)}" ${String(z.id) === String(sd.zoneId || '') ? 'selected' : ''}>${E(z.nom)}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label>Secteur / Lieu-dit</label>
                            <input id="he-secteur" class="in text-xs" value="${E(sd.secteur || '')}" placeholder="Nom du secteur">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label>Chef de battue</label>
                            <input id="he-chef" class="in text-xs" value="${E(sd.chefBattue || '')}" placeholder="Chef de battue">
                        </div>
                        <div>
                            <label>Secrétaire</label>
                            <input id="he-sec" class="in text-xs" value="${E(sd.secretaireBattue || '')}" placeholder="Secrétaire">
                        </div>
                    </div>
                    <div class="grid grid-cols-3 gap-2">
                        <div>
                            <label>Début traque</label>
                            <input id="he-hdeb" type="time" class="in text-xs" value="${E(sd.heureDebutTraque || '')}">
                        </div>
                        <div>
                            <label>Fin traque</label>
                            <input id="he-hfin" type="time" class="in text-xs" value="${E(sd.heureFinTraque || '')}">
                        </div>
                        <div>
                            <label>Clôture</label>
                            <input id="he-hclot" type="time" class="in text-xs" value="${E(sd.heureCloture || '')}">
                        </div>
                    </div>
                    <div>
                        <label>Consignes de sécurité</label>
                        <textarea id="he-cons" rows="2" class="in text-xs">${E(sd.consignes || '')}</textarea>
                    </div>

                    <div class="sheet-alt space-y-2">
                        <div class="font-extrabold text-[#9a470e]">🎯 Prélèvements de cette séance (${sessKills.length})</div>
                        <div class="text-[11px] text-slate-600">Pour en ajouter un : choisissez l’espèce, le tireur et le poste, puis touchez « Ajouter ». Vos autres modifications ci-dessus sont conservées.</div>
                        <div class="space-y-1 max-h-52 overflow-y-auto">${killsRowsHtml || '<div class="text-[11px] text-slate-400">Aucun prélèvement sur cette séance.</div>'}</div>
                        <div class="pt-1.5 border-t border-dashed border-[#d9d1c1] grid grid-cols-2 gap-1.5">
                            <select id="he-new-sp" class="in !py-1 !px-2 text-xs font-bold">
                                ${aniListe().map(([sp, code]) => `<option value="${E(sp)}|${E(code)}">${E(sp)}${code ? ' (' + E(code) + ')' : ''}</option>`).join('')}
                            </select>
                            <select id="he-new-tireur" class="in !py-1 !px-2 text-xs">
                                <option value="">— Tireur —</option>
                                ${hunters.map(h => `<option value="${E(h.id)}">${E(hn(h))}</option>`).join('')}
                            </select>
                            <select id="he-new-poste" class="in !py-1 !px-2 text-xs">
                                <option value="">— Poste —</option>
                                ${postes.map(p => `<option value="${E(p.id)}">${E(p.numero)}${p.nom ? ' (' + E(p.nom) + ')' : ''}</option>`).join('')}
                            </select>
                            <div class="flex gap-1">
                                <input id="he-new-w" type="number" step="0.1" class="in !py-1 !px-2 text-xs w-1/2" placeholder="Poids kg">
                                <input id="he-new-br" class="in !py-1 !px-2 text-xs w-1/2" placeholder="Bague">
                            </div>
                            <button type="button" onclick="addKillFromHistoModal('${E(dateIso)}', '${E(sessCode)}')" class="btn btn-soft col-span-2 !py-1.5 text-[11px]">➕ Ajouter ce prélèvement</button>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2 pt-1">
                        <button type="button" onclick="D='${E(dateIso)}';window._manualSessionOverride=true;SESS='${E(sessCode)}';if(typeof ChiefConsole!=='undefined')ChiefConsole.setTab('carnet');closeModal();" class="btn btn-soft text-xs py-2">📋 Ouvrir le carnet complet</button>
                        <button type="submit" class="btn btn-accent text-xs py-2">✓ Enregistrer l’historique</button>
                    </div>
                </form>
            `;
            $('modal').classList.remove('hidden');
        }

        function addKillFromHistoModal(dateIso, sessCode) {
            const rawSp = ($('he-new-sp')?.value || 'Sanglier|').split('|');
            const sp = rawSp[0] || 'Sanglier';
            const code = rawSp[1] || '';
            const hid = ($('he-new-tireur')?.value || '').trim();
            const pid = ($('he-new-poste')?.value || '').trim();
            const w = ($('he-new-w')?.value || '').trim();
            const br = ($('he-new-br')?.value || '').trim();
            const hObj = (s.hunters || []).find(h => String(h.id) === hid);
            const pObj = (s.postes || []).find(p => String(p.id) === pid);
            applyHistoFormFields(dateIso, sessCode);
            if (!Array.isArray(s.kills)) s.kills = [];
            s.kills.push({
                id: 'k_hist_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                date: dateIso,
                session: sessCode,
                sp,
                code,
                src: sp === 'Sanglier' ? 'B' : 'A',
                hunterId: hid,
                tireur: hObj ? hn(hObj) : '',
                posteId: pid,
                poste: pObj ? `${pObj.numero}${pObj.nom ? ' (' + pObj.nom + ')' : ''}` : '',
                w,
                br,
                photo: '',
                declaredByRole: 'chief',
                validated: true,
                validatedAt: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                validatedBy: (typeof loggedHunterName !== 'undefined' && loggedHunterName) || 'Chef de battue'
            });
            if (sp === 'Sanglier' && dateIso >= (s.season || '1900-01-01') && dateIso <= (s.seasonEnd || '2999-12-31')) {
                s.boarSeasonTotal = (Number(s.boarSeasonTotal) || 0) + 1;
            }
            if (!s.battues || !s.battues[dateIso]) { applyHistoFormFields(dateIso, sessCode); }
            if (s.deletedBattues && s.deletedBattues[dateIso]) delete s.deletedBattues[dateIso];
            if (typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow(['kills', 'boarSeasonTotal']);
            }
            saveState({ immediate: true });
            renderAll();
            openEditHistoSessionModal(dateIso, sessCode);
        }

        function deleteKillFromHistoModal(killId, dateIso, sessCode) {
            if (!confirm('Supprimer ce prélèvement de l’historique ?')) return;
            if (!s.deletedKillIds || typeof s.deletedKillIds !== 'object') s.deletedKillIds = {};
            s.deletedKillIds[String(killId)] = true;
            s.kills = (Array.isArray(s.kills) ? s.kills : []).filter(k => String(k.id) !== String(killId));
            const declaredBoars = s.kills.filter(k => k && stripAccents(k.sp || '').includes('sanglier')).length;
            if ((Number(s.boarSeasonTotal) || 0) > declaredBoars) {
                s.boarSeasonTotal = Math.max(0, (Number(s.boarSeasonTotal) || 0) - 1);
            }
            if (typeof pushSharedChiefSliceNow === 'function') {
                pushSharedChiefSliceNow(['kills', 'deletedKillIds', 'boarSeasonTotal']);
            }
            saveState({ immediate: true });
            renderAll();
            openEditHistoSessionModal(dateIso, sessCode);
        }

        function applyHistoFormFields(dateIso, sessCode) {
            if (!$('he-zone')) return;
            if (!s.battues || typeof s.battues !== 'object') s.battues = {};
            if (!s.battues[dateIso]) s.battues[dateIso] = { activeSession: sessCode, sessions: {} };
            if (!s.battues[dateIso].sessions || typeof s.battues[dateIso].sessions !== 'object') s.battues[dateIso].sessions = {};
            const prevObj = s.battues[dateIso].sessions[sessCode] || {
                zoneId: '',
                secteur: '',
                consignes: s.defaultConsigneText || 'Tir fichant 30° - gilet fluo - arme déchargée hors poste',
                as: {},
                trackers: [],
                incidents: [],
                consignesAck: {}
            };
            const nextZoneId = ($('he-zone')?.value || '').trim();
            const zObj = (s.zones || []).find(z => String(z.id) === nextZoneId);
            const nextSecteur = ($('he-secteur')?.value || '').trim() || (zObj ? zObj.nom : '');
            const nowTs = Date.now();
            s.battues[dateIso].sessions[sessCode] = {
                ...prevObj,
                zoneId: nextZoneId,
                secteur: nextSecteur,
                chefBattue: ($('he-chef')?.value || '').trim(),
                secretaireBattue: ($('he-sec')?.value || '').trim(),
                heureDebutTraque: ($('he-hdeb')?.value || '').trim(),
                heureFinTraque: ($('he-hfin')?.value || '').trim(),
                heureCloture: ($('he-hclot')?.value || '').trim(),
                consignes: ($('he-cons')?.value || '').trim(),
                _zoneUpdatedAt: nowTs,
                savedAt: `${fd(dateIso)} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
            };
            if (s.deletedBattues && s.deletedBattues[dateIso]) delete s.deletedBattues[dateIso];
            if (s.deletedBattueSessions && s.deletedBattueSessions[`${dateIso}_${sessCode}`]) delete s.deletedBattueSessions[`${dateIso}_${sessCode}`];
            _suppressRemoteEchoUntil = Math.max(_suppressRemoteEchoUntil || 0, nowTs + 12000);
            if (typeof persistLocalStateNow === 'function') persistLocalStateNow();
            if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(true);
        }

        function saveEditHistoSessionModal(e, dateIso, sessCode) {
            if (e && e.preventDefault) e.preventDefault();
            applyHistoFormFields(dateIso, sessCode);
            saveState({ immediate: true });
            syncMapLayers();
            renderAll();
            closeModal();
        }



        // v245 : un tireur = UNE ligne, ses prises défilent dans un bandeau (au lieu d'une ligne par animal)
        function killStripHtml(groups) {
            return groups.map(g => g.items.length < 2 ? `
                <div class="px-3 py-2.5 rounded-2xl bg-[#f9f6ef] border border-[#e5dec9]">
                    <div class="font-extrabold text-[#13251e] text-sm leading-snug break-words">${E(g.name)}</div>
                    <div class="text-[13px] font-bold text-[#9a470e] leading-snug">${E(g.items[0] || '')}</div>
                </div>` : `
                <details class="rounded-2xl bg-[#f9f6ef] border border-[#e5dec9] overflow-hidden">
                    <summary class="flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer" style="list-style:none">
                        <span class="font-extrabold text-[#13251e] text-sm leading-snug break-words min-w-0">${E(g.name)}</span>
                        <span class="shrink-0 flex items-center gap-2"><span class="px-2.5 py-0.5 rounded-full bg-[#153b2e] text-white text-[12px] font-extrabold">${g.items.length} prises</span><span class="text-[#153b2e] font-extrabold">▾</span></span>
                    </summary>
                    <ul class="border-t border-dashed border-[#d9d1c1] px-3 py-1.5 m-0" style="list-style:none">
                        ${g.items.map((x, i) => `<li class="flex gap-2 py-1.5 text-[13px] font-bold text-[#9a470e] ${i ? 'border-t border-[#ece4d0]' : ''}"><span class="text-[#13251e] shrink-0">${i + 1}.</span><span class="min-w-0 break-words">${E(x)}</span></li>`).join('')}
                    </ul>
                </details>`).join('');
        }
        function groupKillsBy(list, nameOf, labelOf) {
            const m = new Map();
            list.forEach(k => { const n = nameOf(k) || 'Tireur non précisé'; if (!m.has(n)) m.set(n, { name: n, items: [] }); m.get(n).items.push(labelOf(k)); });
            return [...m.values()];
        }

        function renderInteractiveBattueHistoryCard(backToMode = 'overview') {
            const histRows = getHunterBattueHistoryRows();
            const byDate = {};
            histRows.forEach(r => {
                if (!byDate[r.dateIso]) byDate[r.dateIso] = { dateIso: r.dateIso, dateFr: r.dateFr, sessions: {} };
                byDate[r.dateIso].sessions[r.session] = r;
            });
            const datesList = Object.values(byDate).sort((a, b) => b.dateIso.localeCompare(a.dateIso));
            const activeDate = (hunterHistDate && byDate[hunterHistDate]) ? hunterHistDate : (datesList[0]?.dateIso || '');
            const curDayGroup = activeDate ? byDate[activeDate] : null;
            const availSessions = curDayGroup ? ['1', '2'].filter(sn => Boolean(curDayGroup.sessions[sn])) : [];
            const activeSn = (curDayGroup && hunterHistSess && curDayGroup.sessions[hunterHistSess])
                ? hunterHistSess
                : (availSessions[availSessions.length - 1] || '');
            const detail = (curDayGroup && activeSn) ? curDayGroup.sessions[activeSn] : null;
            const chiefMode = isChiefAuthenticated();
            const curSessLbl = activeSn === '2' ? 'Après-midi' : 'Matin';

            return `
            <div class="sheet space-y-2.5" style="border-top:4px solid #235946">
                <div class="rubrique-hdr !flex-col !items-stretch gap-2">
                    <div class="min-w-0">
                        <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#235946]">Saison ${E(s.seasonLabel || '2026-2027')}</div>
                        <div class="font-display font-extrabold text-base text-[#13251e] leading-snug">📚 Historique des battues (${datesList.length} jour(s))</div>
                    </div>
                    <div class="flex items-center gap-1.5 flex-wrap">
                        ${chiefMode && activeDate && activeSn ? `<button type="button" onclick="openEditHistoSessionModal('${E(activeDate)}','${E(activeSn)}')" class="btn btn-soft !text-[11px] !py-1.5 !px-2.5 shrink-0">✏ Modifier (${E(curSessLbl)})</button>` : ''}
                        ${chiefMode && activeDate ? `<button type="button" onclick="deleteHunterBattueHistory('${E(activeDate)}')" class="btn btn-danger !text-[11px] !py-1.5 !px-2.5 shrink-0">🗑 Supprimer</button>` : ''}
                    </div>
                </div>
                ${datesList.length ? `
                    <div class="space-y-1.5">
                        <div class="text-[11px] font-extrabold text-[#153b2e]">1. Choisir une date (${datesList.length} battue(s)) :</div>
                        <div class="flex gap-1.5 overflow-x-auto pb-1">
                            ${datesList.map(dGrp => {
                                const isSelD = dGrp.dateIso === activeDate;
                                const firstSn = dGrp.sessions['1'] ? '1' : (dGrp.sessions['2'] ? '2' : '');
                                return `<button type="button" onclick="hunterHistDate='${E(dGrp.dateIso)}';hunterHistSess='${firstSn}';renderAll()" class="px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer border ${isSelD ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-white text-[#13251e] border-[#d9d1c1]'}">${E(dGrp.dateFr)}</button>`;
                            }).join('')}
                        </div>
                    </div>
                    ${curDayGroup ? `
                        <div class="space-y-1.5">
                            <div class="text-[11px] font-extrabold text-[#153b2e]">2. Choisir le matin ou l’après-midi :</div>
                            <div class="grid grid-cols-2 gap-2">
                                ${['1', '2'].map(sn => {
                                    const sRow = curDayGroup.sessions[sn];
                                    const lbl = sn === '2' ? '🌇 Après-midi' : '🌅 Matin';
                                    if (!sRow) {
                                        return `<div class="p-2.5 rounded-xl bg-[#f4f0e6] border border-[#d9d1c1] text-xs font-bold text-slate-400 text-center">${lbl} · Non renseigné</div>`;
                                    }
                                    const isSelS = sn === activeSn;
                                    return `<button type="button" onclick="hunterHistSess='${sn}';renderAll()" class="p-2.5 rounded-xl text-xs font-extrabold text-center cursor-pointer border-2 transition-all ${isSelS ? 'bg-[#b85d19] text-white border-[#9a470e] shadow-sm' : 'bg-[#fffaf3] text-[#13251e] border-[#e6cfb3]'}">${lbl} · ${E(sRow.zoneName)}</button>`;
                                }).join('')}
                            </div>
                        </div>
                    ` : ''}
                    ${detail ? `
                        <div class="sheet-alt space-y-2 text-xs bg-white">
                            <div class="flex items-center justify-between gap-2 flex-wrap border-b border-[#e5dec9] pb-1.5">
                                <span class="font-extrabold text-sm text-[#153b2e]">📋 Résumé · ${E(detail.dateFr)} (${E(detail.sessionLabel)})</span>
                                <span class="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 font-extrabold text-[#153b2e]">🗺 ${E(detail.zoneName)}</span>
                            </div>
                            <div class="grid grid-cols-2 gap-1.5 text-[11px]">
                                <div class="p-2 rounded-xl bg-[#f9f6ef] border border-[#e5dec9]"><b>Chef :</b> ${E(detail.chef || 'Non renseigné')}</div>
                                <button type="button" onclick="hunterHistWho=!hunterHistWho;renderAll()" class="p-2 rounded-xl bg-[#f9f6ef] border border-[#e5dec9] text-left cursor-pointer"><b>Effectif :</b> ${detail.postCount} posté(s) · ${detail.trCount} traqueur(s) <span class="font-extrabold text-[#b85d1b]">${hunterHistWho ? '▲ masquer' : '▼ voir qui'}</span></button>
                            </div>
                            ${hunterHistWho ? `
                                <div class="p-2.5 rounded-xl bg-white border-2 border-[#e6cfb3] space-y-2 text-[12px]">
                                    <div><div class="font-extrabold text-[#153b2e]">🎯 Postés (${detail.wPostes.length})</div>${detail.wPostes.length ? detail.wPostes.map(x => `<div class="flex justify-between gap-2 py-0.5 border-b border-dashed border-[#e5dec9]"><span class="font-bold">${E(x.nom)}</span><span class="text-slate-600">${E(x.poste)}</span></div>`).join('') : '<div class="text-slate-400">Aucun poste attribué</div>'}</div>
                                    <div><div class="font-extrabold text-[#153b2e]">🐕 Traqueurs (${detail.wTrackers.length})</div>${detail.wTrackers.length ? detail.wTrackers.map(x => `<div class="py-0.5 border-b border-dashed border-[#e5dec9]"><span class="font-bold">${E(x.nom)}</span>${x.label && x.label !== x.nom ? ` <span class="text-slate-600">· ${E(x.label)}</span>` : ''}</div>`).join('') : '<div class="text-slate-400">Aucun traqueur</div>'}</div>
                                    <div><div class="font-extrabold text-[#153b2e]">✅ Présents (${detail.wPres.length})</div>${detail.wPres.length ? detail.wPres.map(x => `<div class="flex justify-between gap-2 py-0.5 border-b border-dashed border-[#e5dec9]"><span class="font-bold">${E(x.nom)}</span><span class="text-slate-600">${x.ack ? '✍ émargé' : ''}${x.actif ? '' : ' · sans poste'}</span></div>`).join('') : '<div class="text-slate-400">Aucun présent enregistré</div>'}</div>
                                </div>` : ''}
                            <div class="p-2 rounded-xl bg-[#fffaf3] border border-[#e6cfb3] font-bold text-[#13251e]">
                                🎯 Prélèvements : <b>${detail.totalKills}</b> (${detail.boars} sanglier(s) · ${detail.others} autre(s))
                            </div>
                            ${detail.horaires ? `<div class="text-[11px] text-slate-600"><b>⏰ Horaires :</b> ${E(detail.horaires)}</div>` : ''}
                            ${Array.isArray(detail.killsDetails) && detail.killsDetails.length ? `
                                <div class="pt-1 border-t border-dashed border-[#d9d1c1] space-y-1">
                                    ${killStripHtml(groupKillsBy(detail.killsDetails, kd => kd.shooter, kd => String(kd.spLabel || '') + String(kd.poidsTxt || '').replace(/^\s*·\s*/, ' · ') + String(kd.posteTxt || '')))}
                                </div>
                            ` : '<div class="text-[11px] text-slate-500">Aucun prélèvement sur cette séance.</div>'}
                        </div>
                    ` : ''}
                    ${activeDate && typeof V2 !== 'undefined' && V2.cjHtml ? V2.cjHtml(activeDate) : ''}
                ` : '<div class="text-xs text-slate-400 text-center py-4">Aucune battue enregistrée pour le moment.</div>'}
            </div>`;
        }
        function getHunterBattueHistoryRows() {
            const battuesObj = (s.battues && typeof s.battues === 'object') ? s.battues : {};
            const killsAll = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
            const rows = [];
            const delDatesMap = (s.deletedBattues && typeof s.deletedBattues === 'object') ? s.deletedBattues : {};
            const delSessMap = (s.deletedBattueSessions && typeof s.deletedBattueSessions === 'object') ? s.deletedBattueSessions : {};
            const allDateKeys = new Set([
                ...Object.keys(battuesObj),
                ...killsAll.filter(k => k && k.date).map(k => String(k.date))
            ]);
            Array.from(allDateKeys).sort().reverse().forEach(dateIso => {
                if (delDatesMap[dateIso]) return;
                const dayRec = battuesObj[dateIso] || {};
                const sessionsMap = (dayRec && dayRec.sessions && typeof dayRec.sessions === 'object') ? dayRec.sessions : {};
                ['2', '1'].forEach(sn => {
                    if (delSessMap[`${dateIso}_${sn}`]) return;
                    const sessObj = sessionsMap[sn] || {};
                    const sessKillsCheck = killsAll.filter(k => k && String(k.date) === dateIso && ((k.session || '1') === sn || (!k.session && sn === '1')));
                    const hasContent = Boolean(
                        sessObj.zoneId ||
                        (sessObj.secteur && String(sessObj.secteur).trim()) ||
                        (sessObj.as && Object.keys(sessObj.as).length > 0) ||
                        (Array.isArray(sessObj.trackers) && sessObj.trackers.length > 0) ||
                        (sessObj.chefBattue && String(sessObj.chefBattue).trim()) ||
                        (sessObj.secretaireBattue && String(sessObj.secretaireBattue).trim()) ||
                        (sessObj.consignes && String(sessObj.consignes).trim()) ||
                        (sessObj.consignesAck && Object.keys(sessObj.consignesAck).length > 0) ||
                        sessObj.heureDebutTraque ||
                        sessObj.heureFinTraque ||
                        sessObj.heureCloture ||
                        sessKillsCheck.length > 0 ||
                        (s.hunters || []).some(h => h && isHunterPresentForDate(h, dateIso, sn))
                    );
                    if (!hasContent) return;
                    const zObj = (s.zones || []).find(z => String(z.id) === String(sessObj.zoneId));
                    const zoneName = zObj ? zObj.nom : (sessObj.secteur || 'Zone non précisée');
                    const postCount = sessObj.as ? Object.values(sessObj.as).filter(Boolean).length : 0;
                    const trCount = Array.isArray(sessObj.trackers) ? sessObj.trackers.length : 0;
                    const sessKills = killsAll.filter(k => k && k.date === dateIso && ((k.session || '1') === sn || (!k.session && sn === '1')));
                    const boars = sessKills.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
                    const others = sessKills.length - boars;
                    const killsDetails = sessKills.map(k => {
                        const hObj = k.hunterId ? (s.hunters || []).find(h => String(h.id) === String(k.hunterId)) : null;
                        const shooter = (k.tireur && String(k.tireur).trim()) || (hObj ? hn(hObj) : 'Chasseur non précisé');
                        const spLabel = String(k.sp || 'Gibier').trim();
                        const codeTxt = k.code ? ` (${k.code})` : '';
                        const bagueTxt = k.br ? ` · Bague n°${k.br}` : '';
                        const poidsTxt = k.w ? ` · ${k.w} kg` : '';
                        const posteTxt = k.poste ? ` · ${k.poste}` : '';
                        return {
                            k,
                            shooter,
                            spLabel,
                            codeTxt,
                            bagueTxt,
                            poidsTxt,
                            posteTxt,
                            photo: k.photo || ''
                        };
                    });
                    const hById = id => (s.hunters || []).find(h => h && String(h.id) === String(id));
                    const posteLbl = pid => { const pp = (s.postes || []).find(x => x && String(x.id) === String(pid)); return pp ? String(pp.numero || pp.nom || pid) : String(pid); };
                    const wPostes = Object.keys(sessObj.as || {}).filter(pid => sessObj.as[pid]).map(pid => { const h = hById(sessObj.as[pid]); return { poste: posteLbl(pid), nom: h ? hn(h) : 'Chasseur supprimé' }; });
                    const wTrackers = (Array.isArray(sessObj.trackers) ? sessObj.trackers : []).map(tr => { const h = tr.hunterId ? hById(tr.hunterId) : null; return { nom: h ? hn(h) : (tr.label || 'Traqueur'), label: tr.label || '' }; });
                    const used = new Set(Object.values(sessObj.as || {}).filter(Boolean).map(String).concat((sessObj.trackers || []).map(tr => String(tr.hunterId))));
                    const wPres = (s.hunters || []).filter(h => h && isHunterPresentForDate(h, dateIso, sn)).map(h => ({ nom: hn(h), ack: Boolean(sessObj.consignesAck && sessObj.consignesAck[String(h.id)]), actif: used.has(String(h.id)) }));
                    rows.push({
                        wPostes, wTrackers, wPres,
                        dateIso,
                        dateFr: fd(dateIso),
                        session: sn,
                        sessionLabel: sessLabel(sn),
                        zoneName,
                        chef: sessObj.chefBattue || '',
                        postCount,
                        trCount,
                        totalKills: sessKills.length,
                        boars,
                        others,
                        killsDetails,
                        horaires: [sessObj.heureDebutTraque, sessObj.heureFinTraque, sessObj.heureCloture].filter(Boolean).join(' · ')
                    });
                });
            });
            return rows;
        }

