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
                ['zones', 'zones', 'Zones/Postes', false],
                ['carnet', 'carnet', 'Carnet', false],
                ['territoire', 'carte', 'Carte', false],
                ['accueil', 'accueil', 'Accueil', true],
                ['equipe', 'equipe', 'Équipe', false],
                ['gibier', 'gibier', 'Gibier', false],
                ['regl', 'reglages', 'Réglages', false]
            ];
            const curCTab = (typeof ChiefConsole !== 'undefined' && ChiefConsole.getTab) ? ChiefConsole.getTab() : 'carnet';
            const mappedActive = tab === 'accueil' ? 'accueil' : (tab === 'territoire' ? 'territoire' : (tab === 'carnet' ? 'carnet' : ((curCTab === 'zones' || curCTab === 'postes') ? 'zones' : curCTab)));
            navEl.className = 'grid grid-cols-7 gap-1 mx-1 sm:mx-2.5 mb-2.5 mt-1.5 p-2 rounded-[28px] bg-white shrink-0 border-2 border-[#d9d1c1]';
            navEl.style.minHeight = '66px';
            navEl.style.boxShadow = '0 8px 24px rgba(19, 37, 30, 0.14)';
            const _navHtml = chefBottomTabs.map(([k, ico, lbl, isHomeHighlight]) => {
                const on = (mappedActive === k);
                const cls = isHomeHighlight ? ('home ' + (on ? 'map-tab-center is-active-map' : 'map-tab-center')) : ((k === 'carnet' ? 'carnet ' : '') + (on ? 'on' : ''));
                const actionExpr = k === 'accueil' ? "go('accueil')" : (k === 'carnet' ? "ChiefConsole.setTab('carnet');go('carnet')" : (k === 'territoire' ? "go('territoire')" : `ChiefConsole.setTab('${k}')`));
                return `<button type="button" onclick="${actionExpr}" title="${E(lbl)}" class="nvb ${cls}">${isHomeHighlight && IS_MOSSET_PLACE ? '<img class="nav-blason" src="images/blason-mosset.webp" alt="">' : navSvg(ico)}<span class="nav-lbl">${E(lbl === 'Zones/Postes' ? 'Zones' : lbl)}</span></button>`;
            }).join('');
            if (navEl.__h !== _navHtml) { navEl.innerHTML = _navHtml; navEl.__h = _navHtml; }
        }
              

        function openCommuneTeamInfoModal() {
            const members = Array.isArray(window._hunterCommTeamCache) ? window._hunterCommTeamCache : [];
            const commLabel = s.commune || MOSSET_COMMUNE_LABEL;
            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2 pb-2 border-b border-[#d9d1c1]">
                    <div>
                        <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#235946]">Listing d’information · ${E(commLabel)}</div>
                        <h3 class="font-display font-extrabold text-lg text-[#13251e]">📞 Équipe de la commune (${members.length})</h3>
                    </div>
                    <button type="button" class="btn btn-soft text-xs py-1.5 px-3" onclick="closeModal()">Fermer</button>
                </div>
                <div class="space-y-1.5 max-h-80 overflow-y-auto pt-1">
                    ${members.length ? members.map(m => {
                        const cleanTel = String(m.tel || '').replace(/[^+\d]/g, '');
                        return `<div class="sheet-alt flex items-center justify-between gap-2 py-2 px-3">
                            <span class="font-extrabold text-xs text-[#13251e] break-words">${E(m.nom)}</span>
                            ${m.tel
                                ? `<a href="tel:${E(cleanTel)}" class="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#153b2e] shrink-0">📞 ${E(m.tel)}</a>`
                                : `<span class="text-[11px] font-bold text-slate-400 shrink-0">—</span>`
                            }
                        </div>`;
                    }).join('') : '<div class="text-xs text-slate-400 py-4 text-center">Aucun membre répertorié sur cette commune.</div>'}
                </div>
            `;
            $('modal').classList.remove('hidden');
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
            if (!hunterPreviewMap) {
                hunterPreviewMap = L.map(container, {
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
                if (navigator.onLine === false) {
                    L.tileLayer(IGN_ORTHO_URL, { maxZoom: 19, maxNativeZoom: 18 }).addTo(hunterPreviewMap);
                } else {
                L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                    maxZoom: 19
                }).addTo(hunterPreviewMap);
                L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
                    maxZoom: 19,
                    opacity: 0.72
                }).addTo(hunterPreviewMap);
                }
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
                    const col = isMine ? _pm : (occH ? _pb : _pf);
                    const pNum = String(p.numero || p.nom || '').trim();
                    L.marker([Number(p.lat), Number(p.lng)], {
                        interactive: false,
                        icon: L.divIcon({
                            className: 'lf',
                            iconSize: [0, 0],
                            html: pmxHtml({ col, small: true, label: E(posteCourt(pNum)) + (isMine ? ' · MOI' : ''), img: occH ? MAP_IMG.poste : MAP_IMG.mirador, sub: occH ? E(hnCourt(occH)) : '' })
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
                        icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: pmxHtml({ col: _pt, small: true, label: E(hnCourt(th) || 'Traqueur') + (tr.label ? ' · ' + E(tr.label) : ''), img: MAP_IMG.traqueur }) })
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
                    hunterPreviewMap.fitBounds(bounds, { padding: [22, 22], maxZoom: 15 });
                } else if (bounds.length) {
                    hunterPreviewMap.fitBounds(bounds, { padding: [18, 18], maxZoom: hasActiveZone ? 15 : 13 });
                } else {
                    hunterPreviewMap.setView(IS_MOSSET_PLACE ? [42.675, 2.31] : [Number(s.weatherLat) || 42.6, Number(s.weatherLng) || 2.5], 12);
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

        function gResteTuile() { const tags = (s.tags || []).filter(Boolean), kills = (s.kills || []).filter(Boolean), src = gSources(); let R = 0, A = 0; tags.forEach(t => src.forEach(x => { const a = gAttr(t, x.id); A += a; R += Math.max(0, a - gUsed(t, x.id, kills)); })); if (!A) return ''; const col = R === 0 ? '#6b7280' : (R / A <= 0.25 ? '#c2410c' : '#15803d'); return `<span class="pc-reste" style="background:${col}"><b>${R}</b> ${R > 1 ? 'restantes' : 'restante'}</span>`; }
        // v346 : « Ce qu'il reste » — le plan de chasse en un coup d'œil (chef et chasseur)
        // v358 : statistiques de saison au-dessus de l'historique (chef et chasseur)
        function gHistStatSet(t) { window._hstTab = t; renderAll(); }
        function gHistStatsHtml() {
            try {
                const st = s.season || '1900-01-01', en = s.seasonEnd || '2999-12-31';
                const K = (s.kills || []).filter(k => k && k.date && k.date >= st && k.date <= en);
                const jours = new Set(); try { (typeof getHunterBattueHistoryRows === 'function' ? getHunterBattueHistoryRows() : []).forEach(r => { if (r && r.dateIso && r.dateIso >= st && r.dateIso <= en) jours.add(r.dateIso); }); } catch (e) {}
                if (!K.length && !jours.size) return '';
                const cnt = (arr, f) => { const m = new Map(); arr.forEach(k => { const v = f(k); if (v) m.set(v, (m.get(v) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
                const esp = cnt(K, k => String(k.sp || 'Autre'));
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
                return `<div class="sheet space-y-2.5" style="border:2px solid #C9A24A">
                    <div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0"><div class="text-[10px] font-extrabold uppercase tracking-wider text-[#A8762A]">Saison ${E(s.seasonLabel || '')}</div><div class="font-display font-extrabold text-base text-[#13251e]">📊 Bilan de la saison</div></div>
                    <div style="text-align:right"><b style="font-size:24px;font-weight:800;color:#15803d;line-height:1">${K.length}</b><div style="font-size:10.5px;font-weight:800;color:#4B5B54">prélèvement${K.length > 1 ? 's' : ''} · ${jours.size} battue${jours.size > 1 ? 's' : ''}</div></div></div>
                    ${me ? `<div style="font-size:12px;font-weight:800;color:#13251e;background:#FBF3DF;border-radius:12px;padding:6px 10px">Toi : ${mine} prélèvement${mine > 1 ? 's' : ''} cette saison</div>` : ''}
                    ${esp.length ? `<div style="display:flex;flex-wrap:wrap;gap:5px">${esp.map(([n, v]) => `<span style="font-size:12px;font-weight:800;padding:4px 9px;border-radius:99px;background:#f0fdf4;border:1px solid #86efac;color:#14532d">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco(n) : ''}${E(n)} <b>${v}</b></span>`).join('')}</div>` : ''}
                    <div style="display:flex;gap:5px">${tb('mois', 'Par mois')}${tb('zones', 'Zones')}${tb('postes', 'Postes')}${tb('tireurs', 'Tireurs')}</div>
                    ${rows.length ? `<div style="display:flex;flex-direction:column;gap:5px">${rows.map(([n, v]) => `<div style="display:flex;align-items:center;gap:7px"><span style="flex:0 0 38%;max-width:38%;font-size:12px;font-weight:700;color:#13251e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(n)}</span><div style="flex:1;height:14px;border-radius:8px;background:rgba(0,0,0,.06);overflow:hidden"><div style="height:100%;width:${Math.round(v / max * 100)}%;background:#15803d;border-radius:8px"></div></div><b style="min-width:22px;text-align:right;font-size:13px">${v}</b></div>`).join('')}</div>` : `<div class="text-xs text-slate-500">Aucun prélèvement pour l’instant.</div>`}
                    <div style="font-size:11px;font-weight:600;color:#6b7a72">Le détail d’une date précise est juste en dessous.</div>
                </div>`;
            } catch (e) { return ''; }
        }

        function gResteSet(id) { window._resteSrc = id; renderAll(); }
        function gResteEdit(c) { window._resteEdit = window._resteEdit === c ? null : c; renderAll(); }
        function gResteAdj(c, sid, v) { const t = (s.tags || []).find(x => x && x.c === c); if (!t || typeof ChiefConsole === 'undefined') return; ChiefConsole.setQuota(c, sid, Math.max(0, v)); }
        function gResteHtml(edit) {
            const tags = (s.tags || []).filter(Boolean), src = gSources(), kills = (s.kills || []).filter(Boolean);
            if (!tags.length || !src.length) return '';
            let sid = gSrcId(window._resteSrc); if (!src.some(x => x.id === sid)) sid = src[0].id;
            const SP = gSrcPal(sid), snom = gSrcName(sid);
            const rows = tags.map(t => { const A = gAttr(t, sid), u = gUsed(t, sid, kills); return { t, A, R: Math.max(0, A - u) }; }).filter(o => o.A > 0 || (edit && window._resteEdit === o.t.c));
            rows.sort((a, b) => (b.R > 0) - (a.R > 0) || b.R - a.R);
            const totR = rows.reduce((n, o) => n + o.R, 0), totA = rows.reduce((n, o) => n + o.A, 0);
            const card = o => { const ed = edit && window._resteEdit === o.t.c, cq = E(String(o.t.c || '')).replace(/'/g, '&#39;'), used = o.A - o.R + Math.max(0, gUsed(o.t, sid, kills) - o.A), nom = o.t.l || o.t.c || 'Bague', im = (typeof V2 !== 'undefined' && V2.cdoImg) ? V2.cdoImg(nom + ' ' + (o.t.c || '')) || V2.cdoImg(o.t.c || '') : '';
                const fin = o.R === 0, bas = !fin && (o.R <= 1 || o.R / o.A <= 0.25), col = fin ? '#9ca3af' : bas ? '#c2410c' : '#15803d', bgc = fin ? '#f3f4f6' : bas ? '#fff7ed' : '#f0fdf4', pct = (o.A ? Math.round((o.A - o.R) / o.A * 100) : 0);
                const bt = (lbl, v) => `<button type="button" onclick="event.stopPropagation();gResteAdj('${cq}','${E(sid)}',${v})" style="width:34px;height:34px;border-radius:10px;border:2px solid ${SP.fg};background:#fff;color:${SP.fg};font-weight:800;font-size:18px;line-height:1">${lbl}</button>`;
                const edHtml = ed ? `<div onclick="event.stopPropagation()" style="border-top:1px dashed ${col};padding-top:6px;display:flex;flex-direction:column;gap:5px">
                    <div style="display:flex;align-items:center;gap:5px"><span style="flex:1;font-size:11px;font-weight:800;color:#4B5B54">Attribuées</span>${bt('−', o.A - 1)}<b style="min-width:24px;text-align:center;font-size:17px">${o.A}</b>${bt('+', o.A + 1)}</div>
                    <div style="display:flex;align-items:center;gap:5px"><span style="flex:1;font-size:11px;font-weight:800;color:#4B5B54">Reste</span>${bt('−', o.A - 1 < gUsed(o.t, sid, kills) ? o.A : o.A - 1)}<b style="min-width:24px;text-align:center;font-size:17px;color:${col}">${o.R}</b>${bt('+', o.A + 1)}</div>
                    <div style="display:flex;align-items:center;gap:6px"><span style="flex:1;font-size:10.5px;font-weight:700;color:#6b7a72">Tirées : ${gUsed(o.t, sid, kills)} · touche la carte pour fermer</span><button type="button" onclick="event.stopPropagation();ChiefConsole.delSpeciesQuota('${cq}')" style="font-size:11px;font-weight:800;color:#b91c1c;background:#fee2e2;border-radius:9px;padding:4px 8px">✕ Supprimer l’espèce</button></div></div>` : '';
                return `<div ${edit ? `onclick="gResteEdit('${cq}')" ` : ''}style="${edit ? 'cursor:pointer;' : ''}${ed ? 'grid-column:1 / -1;box-shadow:0 0 0 3px ' + SP.fg + ';' : ''}min-width:0;overflow:hidden;background:${bgc};border:2px solid ${col};border-radius:16px;padding:9px;display:flex;flex-direction:column;gap:5px;${fin && !ed ? 'opacity:.75' : ''}">
                    <div style="display:flex;align-items:center;gap:6px"><div style="width:38px;height:30px;flex:none;display:flex;align-items:center;justify-content:center">${im ? `<img src="${im}" alt="" style="max-width:38px;max-height:30px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))">` : '🎯'}</div>
                    <div style="min-width:0;flex:1"><div style="font-weight:800;font-size:12.5px;color:#13251e;line-height:1.15;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${E(nom)}</div>${o.t.l && o.t.c ? `<div style="font-size:10.5px;font-weight:700;color:#6b7a72">${E(o.t.c)}</div>` : ''}</div></div>
                    <div style="display:flex;align-items:baseline;gap:5px"><b style="font-size:30px;line-height:1;font-weight:800;color:${col}">${o.R}</b><span style="font-size:11.5px;font-weight:800;color:${col}">${fin ? 'Complet' : 'restante' + (o.R > 1 ? 's' : '')}</span><span style="margin-left:auto;font-size:11px;font-weight:700;color:#6b7a72">/ ${o.A}</span></div>
                    <div style="height:7px;border-radius:9px;background:rgba(0,0,0,.08);overflow:hidden"><div style="height:100%;width:${pct}%;background:${col};border-radius:9px"></div></div>
                    ${edHtml}
                </div>`; };
            const btns = src.length > 1 ? `<div style="display:grid;grid-template-columns:repeat(${src.length},minmax(0,1fr));gap:6px">${src.map(x => { const P = gSrcPal(x.id), on = x.id === sid, r = tags.reduce((n, t) => n + Math.max(0, gAttr(t, x.id) - gUsed(t, x.id, kills)), 0);
                return `<button type="button" onclick="gResteSet('${E(x.id)}')" style="min-width:0;padding:8px 6px;border-radius:14px;font-weight:800;font-size:14px;cursor:pointer;border:2px solid ${P.fg};${on ? `background:${P.fg};color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25)` : `background:#fff;color:${P.fg}`}">${E(x.nom)} <span style="font-size:12px;opacity:.9">· ${r}</span></button>`; }).join('')}</div>` : '';
            return `<div class="sheet space-y-2" style="border:2px solid ${SP.fg};min-width:0;max-width:100%;overflow:hidden">
                <div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0"><div class="text-[10px] font-extrabold uppercase tracking-wider" style="color:${SP.fg}">Plan de chasse · ${E(snom)}</div><div class="font-display font-extrabold text-base text-[#13251e]">🎯 Ce qu’il reste à tirer</div></div>
                <div style="text-align:right"><b style="font-size:26px;font-weight:800;color:${totR ? '#15803d' : '#9ca3af'};line-height:1">${totR}</b><div style="font-size:10.5px;font-weight:800;color:#4B5B54">bague${totR > 1 ? 's' : ''} ${E(snom)} sur ${totA}</div></div></div>
                ${btns}
                ${rows.length ? `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;min-width:0">${rows.map(card).join('')}</div>` : `<div class="text-xs text-slate-500">Aucune bague ${E(snom)} attribuée.</div>`}
                <div style="font-size:11px;font-weight:600;color:#6b7a72">Vert : il en reste · Orange : presque fini · Gris : complet.${edit ? ' Touche une espèce pour modifier.' : ''}</div>
            </div>`;
        }

        function getHunterTagsBreakdown(sourceMode = 'ACCA') {
            const sid = gSrcId(sourceMode) || 'A';
            const killsAll = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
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
                <div class="p-2 rounded-xl bg-[#fffaf3] border border-[#e6cfb3] flex items-center justify-between gap-2 text-xs">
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
                                ${ANI.map(([sp, code]) => `<option value="${E(sp)}|${E(code)}">${E(sp)}${code ? ' (' + E(code) + ')' : ''}</option>`).join('')}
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

        // v325 : un seul écran de réglages pour tout le monde (le chef a ses rubriques en plus)
        function buildReglShared() {
            const me = getCurrentHunter();
            const curTheme = hunterPrefs.theme || s.uiTheme || 'forest';
            const curFont = hunterPrefs.fontSize || s.uiFontSize || 'normal';
            const curCompact = hunterPrefs.compactCards !== null ? Boolean(hunterPrefs.compactCards) : Boolean(s.uiCompactCards);
            const curMapLayer = hunterPrefs.mapLayer || s.defaultMapLayer || 'hyb';
            const curShowMosset = hunterPrefs.showMosset !== null ? Boolean(hunterPrefs.showMosset) : Boolean(s.showMosset);
            const curShowAllZones = hunterPrefs.showAllZones !== null ? Boolean(hunterPrefs.showAllZones) : Boolean(s.showAllZones);
            const curBio = me ? hasBiometricForHunter(me.id) : false;

            return `
                ${(typeof V2 !== 'undefined' && V2.teamCard) ? V2.teamCard() : ''}
                ${(typeof V2 !== 'undefined' && V2.offCard) ? V2.offCard() : ''}
                ${(typeof V2 !== 'undefined' && V2.aideCard) ? V2.aideCard() : ''}
                <div id="regl-sec-affichage" class="sheet space-y-2" style="border-top:4px solid #153b2e">
                    <button type="button" onclick="toggleHunterRegSection('affichage')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Préférences · Apparence</div>
                            <h2 class="font-display font-extrabold text-base text-[#13251e]">🎨 Affichage &amp; Lisibilité terrain</h2>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${hunterRegOpen.affichage ? '▲ Fermer' : ''}</span>
                    </button>
                    ${hunterRegOpen.affichage ? `
                        <div class="space-y-2.5 pt-1 border-t border-dashed border-[#d9d1c1]">
                            <label>Thème de couleurs</label>
                            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                ${['forest', 'autumn', 'slate', 'dark'].map(k => {
                                    const lblMap = { forest: '🌲 Carnet d’Or', autumn: '🍂 Automne', slate: '⛰ Ardoise', dark: '🌙 Nuit' };
                                    const cls = curTheme === k ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-[#f9f6ef] text-[#13251e] border-[#d9d1c1]';
                                    return `<button type="button" data-theme-btn="${k}" onclick="setAppThemeFast('${k}')" class="py-2 px-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${cls}">${lblMap[k]}</button>`;
                                }).join('')}
                            </div>

                            <label>Taille du texte</label>
                            <div class="grid grid-cols-3 gap-1.5">
                                ${['small', 'normal', 'large'].map(k => {
                                    const lblMap = { small: 'Compacte', normal: 'Normale', large: 'Grande (+7%)' };
                                    const cls = curFont === k ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-[#f9f6ef] text-[#13251e] border-[#d9d1c1]';
                                    return `<button type="button" onclick="saveHunterPrefs({fontSize:'${k}'})" class="py-2 px-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${cls}">${lblMap[k]}</button>`;
                                }).join('')}
                            </div>
                            <div class="mt-2">${typeof V2 !== 'undefined' && V2.grosHtml ? V2.grosHtml() : ''}</div>${isChiefAuthenticated() && typeof V2 !== 'undefined' && V2.prelevCarteHtml ? '<div class="mt-2">' + V2.prelevCarteHtml() + '</div>' : ''}

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-bold text-[#13251e]">
                                <span>Cartes compactes (afficher plus d’infos à l’écran)</span>
                                <input type="checkbox" ${curCompact ? 'checked' : ''} onchange="saveHunterPrefs({compactCards:this.checked})" class="w-4 h-4 rounded">
                            </label>
                        </div>
                    ` : ''}
                </div>

                <div id="regl-sec-carte" class="sheet space-y-2" style="border-top:4px solid #b85d19">
                    <button type="button" onclick="toggleHunterRegSection('carte')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#b85d19]">Préférences · Cartographie &amp; GPS</div>
                            <h2 class="font-display font-extrabold text-base text-[#13251e]">🗺 Réglages de la carte</h2>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${hunterRegOpen.carte ? '▲ Fermer' : ''}</span>
                    </button>
                    ${hunterRegOpen.carte ? `
                        <div class="space-y-2.5 pt-1 border-t border-dashed border-[#d9d1c1]">
                            <label>Fond de carte par défaut</label>
                            <div class="grid grid-cols-3 gap-1.5">
                                ${['hyb', 'sat', 'topo'].map(k => {
                                    const lblMap = { hyb: '🛰 Hybride', sat: '🌍 Satellite', topo: '🗻 Topo IGN/OSM' };
                                    const cls = curMapLayer === k ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-[#f9f6ef] text-[#13251e] border-[#d9d1c1]';
                                    return `<button type="button" onclick="saveHunterPrefs({mapLayer:'${k}'});setBaseLayer('${k}')" class="py-2 px-2 rounded-xl text-xs font-extrabold border cursor-pointer ${cls}">${lblMap[k]}</button>`;
                                }).join('')}
                            </div>

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-bold text-[#13251e]">
                                <span>Afficher le contour officiel de ${E(getHeaderCommuneName())} (${E(ACTIVE_INSEE)})</span>
                                <input type="checkbox" ${curShowMosset ? 'checked' : ''} onchange="saveHunterPrefs({showMosset:this.checked})" class="w-4 h-4 rounded">
                            </label>

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-extrabold text-[#13251e]">
                                <span>Afficher toutes les <strong>Zones</strong> de chasse sur la carte</span>
                                <input type="checkbox" ${curShowAllZones ? 'checked' : ''} onchange="saveHunterPrefs({showAllZones:this.checked})" class="w-4 h-4 rounded">
                            </label>

                            <div class="sheet-alt space-y-2 mt-1">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="text-xs font-extrabold text-[#153b2e]">🖌 <strong>Couleurs personnalisées de la carte</strong></span>
                                    <button type="button" onclick="resetCustomMapColors()" class="text-[11px] font-extrabold text-[#9a470e] underline cursor-pointer">Réinitialiser</button>
                                </div>
                                <div class="grid grid-cols-2 gap-2 text-xs">
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer">
                                        <span class="font-bold text-[#13251e]">Contour <strong>MOSSET</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapMossetColor || s.mapMossetColor || '#dc2626')}" data-map-color="mapMossetColor" oninput="previewCustomMapColor('mapMossetColor', this.value)" onchange="setCustomMapColor('mapMossetColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer">
                                        <span class="font-bold text-[#13251e]"><strong>Postes libres</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapPostFreeColor || s.mapPostFreeColor || '#16a34a')}" data-map-color="mapPostFreeColor" oninput="previewCustomMapColor('mapPostFreeColor', this.value)" onchange="setCustomMapColor('mapPostFreeColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer">
                                        <span class="font-bold text-[#13251e]"><strong>Postes occupés</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapPostBusyColor || s.mapPostBusyColor || '#ea580c')}" data-map-color="mapPostBusyColor" oninput="previewCustomMapColor('mapPostBusyColor', this.value)" onchange="setCustomMapColor('mapPostBusyColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer">
                                        <span class="font-bold text-[#13251e]"><strong>Mon poste</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapMyPostColor || s.mapMyPostColor || '#0f766e')}" data-map-color="mapMyPostColor" oninput="previewCustomMapColor('mapMyPostColor', this.value)" onchange="setCustomMapColor('mapMyPostColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer col-span-2">
                                        <span class="font-bold text-[#13251e]"><strong>Traqueurs &amp; périmètres</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapTrackerColor || s.mapTrackerColor || '#2563eb')}" data-map-color="mapTrackerColor" oninput="previewCustomMapColor('mapTrackerColor', this.value)" onchange="setCustomMapColor('mapTrackerColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                </div>
                            </div>

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-bold text-[#13251e]">
                                <span>Centrer automatiquement sur mon poste à l’ouverture</span>
                                <input type="checkbox" ${hunterPrefs.autoFocusPost ? 'checked' : ''} onchange="saveHunterPrefs({autoFocusPost:this.checked})" class="w-4 h-4 rounded">
                            </label>
                        </div>
                    ` : ''}
                </div>

                <div id="regl-sec-notifs" class="sheet space-y-2" style="border-top:4px solid #235946">
                    <button type="button" onclick="toggleHunterRegSection('notifs')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Préférences · Démarrage &amp; Alertes</div>
                            <h2 class="font-display font-extrabold text-base text-[#13251e]">🔔 Navigation, sécurité &amp; notifications</h2>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${hunterRegOpen.notifs ? '▲ Fermer' : ''}</span>
                    </button>
                    ${hunterRegOpen.notifs ? `
                        <div class="space-y-2.5 pt-1 border-t border-dashed border-[#d9d1c1]">
                            <label>Écran affiché au démarrage</label>
                            <div class="grid grid-cols-2 gap-1.5">
                                ${['accueil', 'territoire'].map(k => {
                                    const lblMap = { accueil: '🏠 Accueil (Rubriques)', territoire: '🗺 Carte directe' };
                                    const isAct = (hunterPrefs.defaultStartTab || 'accueil') === k;
                                    const cls = isAct ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-[#f9f6ef] text-[#13251e] border-[#d9d1c1]';
                                    return `<button type="button" onclick="saveHunterPrefs({defaultStartTab:'${k}'})" class="py-2 px-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${cls}">${lblMap[k]}</button>`;
                                }).join('')}
                            </div>

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-bold text-[#13251e]">
                                <span>Alertes sonores &amp; vibrations aux messages du chef</span>
                                <input type="checkbox" ${hunterPrefs.soundNotif !== false ? 'checked' : ''} onchange="saveHunterPrefs({soundNotif:this.checked})" class="w-4 h-4 rounded">
                            </label>

                            ${me ? `<div class="sheet-alt flex items-center justify-between gap-2 text-xs">
                                <div>
                                    <div class="font-extrabold text-[#13251e]">🔐 Déverrouillage biométrique</div>
                                    <div class="text-[11px] text-slate-500">${curBio ? 'Face ID / Empreinte activé sur cet appareil' : 'Connexion rapide sans saisir le PIN'}</div>
                                </div>
                                <button type="button" onclick="enrollBiometricForCurrentHunter()" class="btn btn-soft text-xs py-1.5 px-2.5 shrink-0">${curBio ? 'Reconfigurer' : 'Activer'}</button>
                            </div>` : ''}
                        </div>
                    ` : ''}
                </div>

                ${me ? `
                <div id="regl-sec-securite" class="sheet space-y-2" style="border-top:4px solid #9a470e">
                    <button type="button" onclick="toggleHunterRegSection('securite')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#b85d19]">Sécurité · Connexion</div>
                            <h2 class="font-display font-extrabold text-base text-[#13251e]">🔑 Identifiant &amp; mot de passe / PIN</h2>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${hunterRegOpen.securite ? '▲ Fermer' : ''}</span>
                    </button>
                    ${hunterRegOpen.securite ? `
                        <form onsubmit="updateAccountCredentialsFromSettings(event)" class="space-y-2.5 pt-1 border-t border-dashed border-[#d9d1c1]">
                            <div class="text-xs text-slate-600" style="overflow-wrap:anywhere"><b>Adresse mail :</b> ${E((me && me.email) || '—')} <span class="text-[11px]">(modifiable dans Mon compte)</span></div>
                            <div>
                                <label>Nouvel identifiant de connexion</label>
                                <input id="regl-new-login" class="in text-xs" value="${E(getHunterLoginId(me) || '')}" placeholder="Ex. prenom.nom">
                            </div>
                            <div>
                                <label>Nouveau mot de passe ou code PIN</label>
                                <input data-pad="1" readonly id="regl-new-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" class="in text-xs" value="" placeholder="Laisser vide pour ne pas changer">
                            </div>
                            <button type="submit" class="btn btn-accent w-full text-xs py-2">Enregistrer mon identifiant et mot de passe / PIN</button>
                        </form>
                    ` : ''}
                </div>` : ''}

                <div id="regl-sec-session" class="sheet space-y-2" style="border-top:4px solid #153b2e">
                    <button type="button" onclick="toggleHunterRegSection('session')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Application &amp; Compte</div>
                            <h2 class="font-display font-extrabold text-base text-[#13251e]">🚪 Mise à jour &amp; Déconnexion</h2>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${hunterRegOpen.session ? '▲ Fermer' : ''}</span>
                    </button>
                    ${hunterRegOpen.session ? `
                        <div class="space-y-2 pt-1 border-t border-dashed border-[#d9d1c1]">
                            <div class="text-[11px] text-slate-500">Version : <b class="text-[#153b2e]">v${E(String(APP_BUILD_VERSION).split('.').pop())} (${E(APP_BUILD_VERSION)})</b></div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <button type="button" onclick="triggerManualAppUpdate()" class="btn btn-accent w-full text-xs py-2.5">⬆️ Mettre à jour l’application</button>
                                ${(typeof V2 !== 'undefined' && V2.adminCard) ? V2.adminCard() : ''}${(typeof V2 !== 'undefined' && V2.syncCard) ? V2.syncCard() : ''}${(typeof V2 !== 'undefined' && V2.offCard) ? V2.offCard() : ''}${(typeof V2 !== 'undefined' && V2.liveCard) ? V2.liveCard() : ''}${(typeof V2 !== 'undefined' && V2.pushCard) ? V2.pushCard() : ''}${(typeof V2 !== 'undefined' && V2.lockCard) ? V2.lockCard() : ''}<button type="button" onclick="logoutHunter()" class="btn btn-danger w-full text-xs py-2.5">🚪 Déconnexion</button>
                            </div>
                        </div>
                    ` : ''}
                </div>
            `;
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

            $('ttl').textContent = getHeaderCommuneName().toUpperCase();
            $('dt').value = D;

            const chefHdr = getActiveChefHeaderLabel(me, sd);
            const whoTxt = me ? `${hn(me)} · ` : '';
            $('sub-info').textContent = V2hdr(me, chefHdr);
            if ($('map-zone-lbl')) $('map-zone-lbl').textContent = zoneLabel;
            if ($('map-safety-txt')) $('map-safety-txt').textContent = safetyText;

            const zSel = $('map-zone-sel');
            if (zSel) {
                zSel.innerHTML = `<option value="">— Toutes zones —</option>` + (s.zones || []).map(z => `<option value="${E(z.id)}" ${String(z.id) === String(selectedZoneFilter) ? 'selected' : ''}>${E(z.nom)}</option>`).join('');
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
                ? s.tags.map(t => {
                    return `<div class="sheet-alt text-xs flex items-center justify-between gap-2">
                        <div class="font-extrabold text-[#13251e]">${E(t.c)}${t.n ? ` <span class="text-slate-500 font-semibold">· ${E(t.n)}</span>` : ''}</div>
                        <div class="text-right font-extrabold shrink-0 flex flex-wrap justify-end gap-1">
                            ${gSources().map(x => { const P = gSrcPal(x.id); return `<button type="button" onclick="event.stopPropagation();goToGibierSource('${E(x.id)}')" class="px-2 py-0.5 rounded-lg cursor-pointer" style="background:${P.ch};color:${P.ct}">BAG ${E(x.nom)} : ${Math.max(0, gAttr(t, x.id) - gUsed(t, x.id, seasonKillsAll))}</button>`; }).join('')}
                        </div>
                    </div>`;
                }).join('')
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
                ? `${myPost.numero}${myPost.nom ? ' – ' + myPost.nom.trim() : ''}`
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

            const fieldStatusBanner = isChefNow ? '' : `
                <div class="sheet space-y-2.5" style="border-top:4px solid #153b2e;background:linear-gradient(180deg,#ffffff 0%,#f5faf7 100%)">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                            <div class="flex items-center gap-2 flex-wrap">
                                <span class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Fiche terrain · ${fd(D)} (${sessLabel(SESS)})</span>
                                ${(() => {
                                    const st = getTraqueLiveStatus(sd, D, new Date());
                                    return st.isLive
                                        ? `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold animate-pulse ${st.badgeClass}">${E(st.label)}</span>`
                                        : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${st.badgeClass}">${E(st.label)}</span>`;
                                })()}
                            </div>
                            <h3 class="font-display font-extrabold text-base text-[#13251e]">🎯 Mon jour de chasse</h3>
                        </div>
                        <div class="flex items-center gap-1.5 flex-wrap">
                            ${offlinePillHtml}
                        </div>
                    </div>
                    ${(() => {
                        const st = getTraqueLiveStatus(sd, D, new Date());
                        return st.isLive
                            ? `<div class="px-3 py-2 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-extrabold flex items-center justify-between gap-2">
                                <span>🔴 Chasse en cours sur le terrain — ${E(st.detail)}</span>
                                <span class="text-[10px] px-2 py-0.5 rounded-full bg-red-600 text-white shrink-0">LIVE</span>
                               </div>`
                            : '';
                    })()}
                    <div class="grid grid-cols-2 gap-1.5 pt-0.5">
                        <button type="button" onclick="setActiveSessionChoice('1')" class="py-1.5 px-2 rounded-xl text-xs font-extrabold cursor-pointer border ${SESS === '1' ? 'bg-[#153b2e] text-white border-[#153b2e] shadow-sm' : 'bg-white text-[#13251e] border-[#d9d1c1]'}">🌄 Séance Matin</button>
                        <button type="button" onclick="setActiveSessionChoice('2')" class="py-1.5 px-2 rounded-xl text-xs font-extrabold cursor-pointer border ${SESS === '2' ? 'bg-[#153b2e] text-white border-[#153b2e] shadow-sm' : 'bg-white text-[#13251e] border-[#d9d1c1]'}">🌅 Séance Après-midi</button>
                    </div>
                    <div class="text-[11px] text-slate-600 leading-snug">
                        Retrouvez ici le résumé clair de votre journée : votre affectation, le secteur de battue, votre émargement, les horaires et l’équipe présente.
                    </div>
                    <div class="grid grid-cols-2 gap-1.5 text-xs">
                        <div class="p-2 rounded-xl bg-white border border-[#d9d1c1]">
                            <div class="text-[10px] font-bold text-slate-500 uppercase">📍 Mon poste</div>
                            <div class="font-extrabold text-[#b85d19] truncate mt-0.5">${E(myPostLabel)}</div>
                        </div>
                        <div class="p-2 rounded-xl bg-white border border-[#d9d1c1]">
                            <div class="text-[10px] font-bold text-slate-500 uppercase">🗺 Secteur / Zone</div>
                            <div class="font-extrabold text-[#153b2e] truncate mt-0.5">${E(zoneLabel)}</div>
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
                    ${horairesParts.length ? `<div class="px-2.5 py-1.5 rounded-xl bg-[#f4f0e6]/80 border border-[#d9d1c1] text-[11px] text-[#13251e]">
                        <b>⏰ Horaires :</b> ${horairesParts.join(' · ')}
                    </div>` : ''}
                    <div class="px-2.5 py-2 rounded-xl bg-amber-50/90 border border-amber-200 text-[11px] text-[#7c2d12]">
                        <b>⚠️ Consignes :</b> ${E(safetyText)}
                    </div>
                    <div class="p-2.5 rounded-xl bg-white border border-[#d9d1c1]">
                        ${dayParticipantsHtml}
                    </div>
                    ${(isTrackerToday && sd && sd.zoneId) ? `
                        <div class="p-2.5 rounded-2xl bg-blue-50/80 border-2 border-blue-200 space-y-2">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div>
                                    <div class="text-[10px] font-extrabold uppercase tracking-wider text-blue-800">🐕 Aperçu carte Traqueur · Zone ${E(zoneLabel)}</div>
                                    <div class="text-xs font-extrabold text-[#13251e]">Votre rond &amp; postés autour</div>
                                </div>
                                <button type="button" onclick="subTabs.territoire='map';go('territoire')" class="btn !py-1 !px-2.5 !text-[11px]">Plein écran 🗺</button>
                            </div>
                            <div id="tracker-home-minimap" class="w-full h-48 rounded-xl overflow-hidden border border-blue-300 bg-slate-100"></div>
                            <div id="tracker-home-posts-summary" class="text-[11px] text-slate-700 space-y-1"></div>
                        </div>
                    ` : ''}
                    ${myTodayKills.length ? `<div class="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-[#153b2e]">
                        <b>🎯 Mes déclarations du jour (${myTodayKills.length}) :</b> ${myTodayKills.map(k => `${E(k.sp)}${k.validated ? ' ✓' : ' (en attente)'}`).join(', ')}
                    </div>` : ''}
                </div>
            `;
            $('v-accueil').innerHTML = ((typeof V2 !== 'undefined' && V2.hero) ? V2.hero(me) : '') + (isChefNow ? `
                ${fieldStatusBanner}
                <div class="ac-wrap"><div class="ac-actions"><button type="button" onclick="openKillModal('', '', false, false)" class="ac-tir2"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>Déclarer un prélèvement</button></div></div>
                ${(me && typeof V2 !== 'undefined' && V2.apHome) ? V2.apHome() : ''}
                <div class="sheet space-y-3" style="border-top:4px solid #153b2e">
                    <div class="rubrique-hdr">
                        <div class="min-w-0">
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">${E(s.commune || 'Mosset (66500)')}</div>
                            <h2 class="font-display font-extrabold text-base sm:text-lg text-[#13251e] break-words">${fd(D)} · ${sessLabel(SESS)}</h2>
                        </div>
                    </div>

                    <div class="home-mega-grid">
                        <button type="button" onclick="selectHomeRubrique('overview')" class="home-mega-tab hmt-emerald ${homeInteractiveMode==='overview' ? 'is-active' : ''}">
                            <span class="mega-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg></span>
                            <span>Essentiel</span>
                            <span class="mega-sub">Jour &amp; postes</span>
                        </button>
                        <button type="button" onclick="selectHomeRubrique('meteo')" class="home-mega-tab hmt-sky ${homeInteractiveMode==='meteo' ? 'is-active' : ''}">
                            <span class="mega-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="3.2"/><path d="M9 2.5v1.5M2.5 9H4M4.4 4.4l1 1M13.6 4.4l-1 1"/><path d="M8 20h9a4 4 0 0 0 .4-8 5 5 0 0 0-9.6 1.6A3.3 3.3 0 0 0 8 20z"/></svg></span>
                            <span>Météo</span>
                            <span class="mega-sub">Vent &amp; prévisions</span>
                        </button>
                        <button type="button" onclick="selectHomeRubrique('battue')" class="home-mega-tab hmt-amber ${homeInteractiveMode==='battue' ? 'is-active' : ''}">
                            <span class="mega-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg></span>
                            <span>Plan de chasse</span>
                            ${gResteTuile() || `<span class="mega-sub">${E(gSrcList(' & '))}</span>`}
                        </button>
                        <button type="button" onclick="selectHomeRubrique('historique')" class="home-mega-tab hmt-violet ${homeInteractiveMode==='historique' ? 'is-active' : ''}">
                            <span class="mega-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h6"/></svg></span>
                            <span>Historique</span>
                            <span class="mega-sub">Toutes les battues</span>
                        </button>
                        <button type="button" onclick="selectHomeRubrique('tableau')" class="home-mega-tab hmt-rose col-span-2 sm:col-span-4 !min-h-[66px] ${homeInteractiveMode==='tableau' ? 'is-active' : ''}">
                            <span class="mega-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M10 17h4"/></svg></span>
                            <span>Tableau de chasse</span>
                            <span class="mega-sub">Sangliers, cervidés &amp; classement des chasseurs</span>
                        </button>
                    </div>

                    <div id="home-rubrique-content"></div>
                    ${homeInteractiveMode === 'overview' ? `
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                            <button type="button" onclick="goToHomeTeam()" class="sheet-alt text-left hover:border-[#153b2e] transition-all cursor-pointer">
                                <div class="text-[10px] font-bold text-slate-500">👥 Équipe</div>
                                <div class="font-extrabold text-[#13251e] mt-0.5">${presentCount} présent(s)</div>
                                <div class="text-[11px] text-slate-600">Voir listing équipe →</div>
                            </button>
                            <button type="button" onclick="goToHomeBoars()" class="sheet-alt text-left hover:border-[#153b2e] transition-all cursor-pointer">
                                <div class="text-[10px] font-bold text-slate-500">🐗 Sangliers saison</div>
                                <div class="font-extrabold text-[#13251e] mt-0.5">${boarCount} sanglier(s)</div>
                                <div class="text-[11px] text-slate-600">Voir onglet gibier →</div>
                            </button>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div class="sheet-alt">
                                <div><b>Zone / Secteur :</b> <span class="font-extrabold text-[#153b2e]">${E(zoneLabel)}</span></div>
                                <div class="mt-0.5"><b>Chef de battue :</b> ${E(chiefDisplay)}</div>
                                <div class="mt-0.5 text-[11px] text-slate-600">${E(panLabel)} · ${trackersList.length} traqueur(s)</div>
                            </div>
                        </div>


                        <div class="pt-0.5">
                            <div class="text-[11px] font-extrabold text-[#153b2e] mb-1">Prochains jours de chasse :</div>
                            <div class="flex gap-1.5 overflow-x-auto pb-0.5">
                                ${upcomingDays.map(item => {
                                    const active = item.iso === D;
                                    return `<button type="button" onclick="D='${E(item.iso)}';syncSessionForDate(D);renderAll()" class="px-2.5 py-1 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer ${active ? 'bg-[#153b2e] text-white' : 'bg-[#f4f0e6] text-[#13251e] border border-[#d9d1c1]'}">${E(item.info.dayName.slice(0, 3))} ${fd(item.iso).slice(0, 5)}</button>`;
            if ($('tracker-home-minimap') && typeof L !== 'undefined') {
                const sdTr = getSessionData(D, SESS);
                const zTr = (s.zones || []).find(z => String(z.id) === String(sdTr.zoneId || ''));
                const myTr = me ? (Array.isArray(sdTr.trackers) ? sdTr.trackers.find(t => String(t.hunterId) === String(me.id)) : null) : null;
                const zPts = (zTr && Array.isArray(zTr.pts) && zTr.pts.length >= 3) ? zTr.pts : null;
                const ctr = myTr && Number.isFinite(Number(myTr.lat)) && Number.isFinite(Number(myTr.lng))
                    ? [Number(myTr.lat), Number(myTr.lng)]
                    : (zPts && typeof getPolygonCenter === 'function' ? getPolygonCenter(zPts) : [42.675, 2.31]);
                const rad = Math.max(20, Math.min(2000, Number(myTr && myTr.radius) || 150));
                if (window._trackerHomeMap && typeof window._trackerHomeMap.remove === 'function') {
                    window._trackerHomeMap.remove();
                    window._trackerHomeMap = null;
                }
                const tm = L.map('tracker-home-minimap', { zoomControl: false, attributionControl: false }).setView(ctr, 14);
                L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }).addTo(tm);
                const fitPts = [ctr];
                if (zPts) {
                    L.polygon(zPts, { color: zTr.col || '#2563eb', weight: 2.5, fillColor: zTr.col || '#2563eb', fillOpacity: 0.14 }).addTo(tm);
                    zPts.forEach(pt => fitPts.push(pt));
                }
                if (myTr) { drawTrackerArrow(tm, myTr, '#2563eb'); if (trHasDir(myTr)) fitPts.push(trDest(ctr[0], ctr[1], Number(myTr.dir), Math.max(150, (+myTr.radius || 150) * 2))); }
                L.marker(ctr, {
                    icon: L.divIcon({
                        className: 'lf',
                        iconSize: [0, 0],
                        html: `<div class="pm-mini"><b style="background:#2563eb">🐕 ${E(me ? (me.prenom || hn(me)) : 'Traqueur')} (${rad}m)</b></div>`
                    })
                }).addTo(tm);
                const zonePostsList = (s.postes || []).filter(p => p && zTr && doesPostBelongToZone(p, zTr));
                const postLines = [];
                zonePostsList.forEach(p => {
                    if (!Number.isFinite(Number(p.lat)) || !Number.isFinite(Number(p.lng))) return;
                    const hid = (sdTr.as || {})[p.id];
                    const hObj = hid ? (s.hunters || []).find(x => String(x.id) === String(hid)) : null;
                    const occ = Boolean(hObj);
                    L.marker([Number(p.lat), Number(p.lng)], {
                        icon: L.divIcon({
                            className: 'lf',
                            iconSize: [0, 0],
                            html: `<div class="pm-mini"><b style="background:${occ ? '#ea580c' : '#16a34a'}">${E(p.numero || 'Poste')}</b></div>`
                        })
                    }).addTo(tm);
                    fitPts.push([Number(p.lat), Number(p.lng)]);
                    postLines.push(`<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-blue-200 text-[10.5px] font-bold"><b>${E(p.numero || 'Poste')}</b>${hObj ? ` · ${E(hn(hObj))}` : ' · Libre'}</span>`);
                });
                if (fitPts.length > 1) {
                    tm.fitBounds(L.latLngBounds(fitPts).pad(0.18));
                }
                window._trackerHomeMap = tm;
                if ($('tracker-home-posts-summary')) {
                    $('tracker-home-posts-summary').innerHTML = postLines.length
                        ? `<div class="font-bold text-blue-900">Postés autour (${postLines.length}) :</div><div class="flex flex-wrap gap-1">${postLines.join('')}</div>`
                        : '<div>Aucun poste rattaché à cette zone.</div>';
                }
            }
                                }).join('')}
                            </div>
                        </div>
                    ` : ''}

                    ${homeInteractiveMode === 'meteo' ? `
                        <div class="space-y-2 pt-1">
                            <div class="flex items-center justify-between gap-2">
                                <div class="text-xs font-extrabold text-[#b85d19]">🌤️ Météo · ${E(s.weatherCityLabel || 'Mosset (66500)')}</div>
                                <button type="button" onclick="homeInteractiveMode='overview';renderAll()" class="btn btn-soft text-[11px] py-1 px-2.5">Retour essentiel</button>
                            </div>
                            <div id="home-weather-box" class="text-xs text-slate-600">Chargement de la météo...</div>
                        </div>
                    ` : ''}

                    ${homeInteractiveMode === 'battue' ? (() => {
                        const homeSrcList = gSources();
                        let homeBattueSrc = gSrcId(window._homeBattueSourceView); if (!homeSrcList.some(x => x.id === homeBattueSrc)) homeBattueSrc = homeSrcList[0].id;
                        const HP = gSrcPal(homeBattueSrc), homeNom = gSrcName(homeBattueSrc);
                        const homeTagsList = Array.isArray(s.tags) ? s.tags.filter(Boolean) : [];
                        const homeTagRows = homeTagsList.map(t => {
                            const attrVal = gAttr(t, homeBattueSrc), usedVal = gUsed(t, homeBattueSrc, seasonKillsAll), remVal = Math.max(0, attrVal - usedVal);
                            return `<div class="p-2.5 rounded-xl bg-white flex items-center justify-between gap-2 text-xs" style="border:1px solid ${HP.bd}">
                                <div class="min-w-0">
                                    <div class="font-extrabold text-[#13251e]">${(typeof V2 !== 'undefined' && V2.spIco) ? V2.spIco((t.l || '') + ' ' + (t.c || '')) : ''}${E(t.c)} ${t.l ? `<span class="font-semibold text-slate-600">· ${E(t.l)}</span>` : ''}</div>
                                    <div class="text-[11px] text-slate-500 mt-0.5">Tirs ${E(homeNom)} : <b>${usedVal}</b> · Attribués : <b>${attrVal}</b></div>
                                </div>
                                <span class="px-3 py-1.5 rounded-xl font-extrabold text-sm shrink-0" style="${remVal > 0 ? `background:${HP.ch};color:${HP.ct}` : 'background:#fee2e2;color:#b91c1c'}">Reste : ${remVal}</span>
                            </div>`;
                        }).join('');
                        const homeSourcePanel = `<div class="sheet-alt space-y-2" style="border-top:4px solid ${HP.fg};background:${HP.bg}">
                                <div class="flex items-center justify-between gap-2">
                                    <div>
                                        <div class="text-[10px] font-extrabold uppercase tracking-wider" style="color:${HP.fg}">Fichier ${E(homeNom)} · ${E(gSrcSous(homeBattueSrc))}</div>
                                        <div class="font-display font-extrabold text-sm text-[#13251e]">${HP.ic} Bagues ${E(homeNom)}</div>
                                    </div>
                                    <button type="button" onclick="goToGibierSource('${E(homeBattueSrc)}')" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer" style="background:${HP.ch};color:${HP.ct}">Ouvrir Gibier ${E(homeNom)} →</button>
                                </div>
                                <div class="space-y-1.5">${homeTagRows || `<div class="text-xs text-slate-400">Aucune bague ${E(homeNom)} configurée.</div>`}</div>
                            </div>`;

                        return `${gResteHtml()}
                        `;
                    })() : ''}

                    ${homeInteractiveMode === 'historique' ? (() => { if (!hunterHistDate && getHunterBattueHistoryRows().some(r => r.dateIso === D)) { hunterHistDate = D; hunterHistSess = SESS; } return gHistStatsHtml() + renderInteractiveBattueHistoryCard('overview'); })() : ''}

                    ${homeInteractiveMode === 'tableau' ? renderTableauDeChasseHtml() : ''}
                </div>
            ` : `
                <div class="space-y-3">
                    <!-- Avant la battue : étape à faire en grand (v227) -->
                    ${(() => {
                        const pl = (typeof V2 !== 'undefined' && V2.myPlace) ? V2.myPlace() : null;
                        const on = Boolean(pl && pl.on);
                        const okArr = [Boolean(isMePresent), Boolean(ack)];
                        const done = okArr.filter(Boolean).length;
                        const nextI = okArr.findIndex(x => !x);
                        const chk = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
                        const T = [
                            { t: 'Je suis présent', big: 'Dis au chef que tu es là pour cette séance.', cta: 'Je suis présent', on: 'declarePresenceFromHunterApp(true)', sub: 'Le chef te voit présent', undo: 'Absent', undoOn: 'declarePresenceFromHunterApp(false)' },
                            { t: 'J’émarge les consignes', big: 'Lis les consignes de sécurité puis signe.', cta: 'Lire et signer', on: 'signSafetyFromHunterApp()', sub: ack ? 'Signé' + (ack.at ? ' à ' + E(ack.at) : '') : '', undo: 'Revoir', undoOn: 'signSafetyFromHunterApp()' }
                        ];
                        const nextRow = '';
                        const chips = me ? `<div class="ac-seg"><button type="button" class="${isMePresent ? 'on' : ''}" onclick="declarePresenceFromHunterApp(true)">Présent</button><button type="button" class="${!isMePresent ? 'off' : ''}" onclick="declarePresenceFromHunterApp(false)">Absent</button></div>` +
                            (ack ? `<button type="button" class="ac-chip ok" onclick="signSafetyFromHunterApp()"><span class="ac-cd">${chk}</span>Consignes</button>` : `<button type="button" class="ac-chip now" onclick="signSafetyFromHunterApp()">Signer les consignes</button>`) : '';
                        return `<div class="ac-wrap">
                            <div class="ac-chips">${chips}</div>
                            ${nextRow}
                            <div class="ac-actions">
                                <button type="button" onclick="openHunterKillDeclaration()" class="ac-tir2"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>Déclarer un tir</button>
                                ${me ? `<button type="button" onclick="V2.monBilan('${E(String(me.id))}')" class="ac-bil">📊 Mon bilan</button>` : ''}
                            </div>
                        </div>`;
                    })()}
                    ${(me && typeof V2 !== 'undefined' && V2.apHome) ? V2.apHome() : ''}
                    <!-- En-tête Chasseur + Gros boutons principaux en haut -->
                    <div class="sheet space-y-3" style="border-top:4px solid #d97706;border-color:#fcd34d;background:linear-gradient(180deg,#ffffff 0%,#fffbeb 100%)">
                        <div class="flex items-start justify-between gap-2 flex-wrap">
                            <div class="min-w-0">
                                <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#153b2e]/10 text-[#153b2e] text-[10px] font-extrabold uppercase tracking-wider">
                                    <span>🎯 Espace Chasseur</span>
                                    <span>·</span>
                                    <span>${E(s.commune || 'Mosset (66500)')}</span>
                                </div>
                                <h2 class="font-display font-extrabold text-lg sm:text-xl text-[#13251e] mt-1 break-words">
                                    Ma journée
                                </h2>
                                <div class="text-xs font-bold text-[#57675f] flex items-center gap-1.5 flex-wrap mt-0.5">
                                    <span>${fd(D)} · ${E(dayInfo.label)}</span>
                                    <span class="inline-flex items-center p-0.5 rounded-lg bg-[#f4f0e6] border border-[#d9d1c1]">
                                        <button type="button" onclick="window._manualSessionOverride=true;SESS='1';syncMapLayers();renderAll()" class="px-2 py-0.5 rounded-md text-[10px] font-extrabold cursor-pointer ${SESS === '1' ? 'bg-[#153b2e] text-white' : 'text-[#57675f]'}">Matin</button>
                                        <button type="button" onclick="window._manualSessionOverride=true;SESS='2';syncMapLayers();renderAll()" class="px-2 py-0.5 rounded-md text-[10px] font-extrabold cursor-pointer ${SESS === '2' ? 'bg-[#153b2e] text-white' : 'text-[#57675f]'}">Après-midi</button>
                                    </span>
                                </div>
                            </div>
                        </div>

                        <!-- Gros boutons d'accès rapide au-dessus -->
                        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <button type="button" onclick="selectHomeRubrique('overview')" class="home-mega-tab hmt-emerald !min-h-[82px] !py-2.5 !px-2 ${homeInteractiveMode==='overview' ? 'is-active' : ''}">
                                <span class="mega-ico !text-2xl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg></span>
                                <span class="text-sm font-extrabold">Essentiel</span>
                                <span class="mega-sub">Jour &amp; postes</span>
                            </button>
                            <button type="button" onclick="selectHomeRubrique('meteo')" class="home-mega-tab hmt-sky !min-h-[82px] !py-2.5 !px-2 ${homeInteractiveMode==='meteo' ? 'is-active' : ''}">
                                <span class="mega-ico !text-2xl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="3.2"/><path d="M9 2.5v1.5M2.5 9H4M4.4 4.4l1 1M13.6 4.4l-1 1"/><path d="M8 20h9a4 4 0 0 0 .4-8 5 5 0 0 0-9.6 1.6A3.3 3.3 0 0 0 8 20z"/></svg></span>
                                <span class="text-sm font-extrabold">Météo</span>
                                <span class="mega-sub">Vent &amp; prévisions</span>
                            </button>
                            <button type="button" onclick="window._hunterBaguesTab=window._hunterBaguesTab||'ACCA';selectHomeRubrique('bagues')" class="home-mega-tab hmt-indigo !min-h-[82px] !py-2.5 !px-2 ${(homeInteractiveMode==='bagues' || homeInteractiveMode==='bagues_acca' || homeInteractiveMode==='bagues_onf') ? 'is-active' : ''}">
                                <span class="mega-ico !text-2xl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/></svg></span>
                                <span class="text-sm font-extrabold">Plan de chasse</span>
                                ${gResteTuile() || `<span class="mega-sub">Bagues ${E(gSrcList(' / '))} · restants</span>`}
                            </button>
                            <button type="button" onclick="selectHomeRubrique('historique')" class="home-mega-tab hmt-violet !min-h-[82px] !py-2.5 !px-2 ${homeInteractiveMode==='historique' ? 'is-active' : ''}">
                                <span class="mega-ico !text-2xl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h6"/></svg></span>
                                <span class="text-sm font-extrabold">Historique</span>
                                <span class="mega-sub">Toutes les battues</span>
                            </button>
                            <button type="button" onclick="selectHomeRubrique('tableau')" class="home-mega-tab hmt-amber !min-h-[82px] !py-2.5 !px-2 ${homeInteractiveMode==='tableau' ? 'is-active' : ''}">
                                <span class="mega-ico !text-2xl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M10 17h4"/></svg></span>
                                <span class="text-sm font-extrabold">Tableau de chasse</span>
                                <span class="mega-sub">Sangliers &amp; classement</span>
                            </button>
                            <button type="button" onclick="selectHomeRubrique('securite')" class="home-mega-tab hmt-rose !min-h-[82px] !py-2.5 !px-2 ${homeInteractiveMode==='securite' ? 'is-active' : ''}">
                                <span class="mega-ico !text-2xl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 4.4 3.2 7.6 8 9 4.8-1.4 8-4.6 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg></span>
                                <span class="text-sm font-extrabold">Consignes</span>
                                <span class="mega-sub">Sécurité &amp; ACCA</span>
                            </button>
                            <button type="button" onclick="selectHomeRubrique('equipe')" class="home-mega-tab hmt-teal col-span-2 sm:col-span-3 !min-h-[66px] !py-2 !px-3 ${homeInteractiveMode==='equipe' ? 'is-active' : ''}">
                                <span class="mega-ico !text-2xl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M17 14c2.4 0 4 1.8 4 4.5"/></svg></span>
                                <span class="text-sm font-extrabold">Équipe &amp; Contacts (${commTeamList.length})</span>
                                <span class="mega-sub">Chasseurs &amp; téléphones partagés</span>
                            </button>
                        </div>

                        ${homeInteractiveMode === 'overview' ? `
                            <!-- 2 bandeaux compacts en dessous : Secteur / Zone et Mon poste du jour -->
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                                <div class="px-2.5 py-2 rounded-xl bg-white border border-[#d9d1c1] flex items-center justify-between gap-2">
                                    <div class="min-w-0">
                                        <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#235946]">🗺 Secteur / Zone</div>
                                        <div class="font-display font-extrabold text-xs sm:text-sm text-[#153b2e] truncate">${E(zoneLabel)}</div>
                                    </div>
                                    <span class="text-[10px] font-bold text-slate-500 shrink-0">${E(panLabel)}</span>
                                </div>
                                <div class="px-2.5 py-2 rounded-xl bg-[#fffaf3] border border-[#e6cfb3] flex items-center justify-between gap-2">
                                    <div class="min-w-0">
                                        <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#9a470e]">📍 Mon poste du jour</div>
                                        <div class="font-display font-extrabold text-xs sm:text-sm text-[#b85d19] truncate">${E(myPostLabel)}</div>
                                    </div>
                                    <span class="text-[10px] font-bold text-slate-600 truncate max-w-[90px]">${E(chiefNameFull)}</span>
                                </div>
                            </div>

                        ` : ''}
                    </div>

                    <div id="home-rubrique-content"></div>
                    ${homeInteractiveMode !== 'overview' ? `
                        ${(homeInteractiveMode === 'bagues' || homeInteractiveMode === 'bagues_acca' || homeInteractiveMode === 'bagues_onf') ? (() => {
                            const hSrcList = gSources();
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
                                    <div class="font-display font-extrabold text-base text-[#13251e]">🌤️ Météo terrain · ${E(s.weatherCityLabel || 'Mosset (66500)')}</div>
                                    <button type="button" onclick="homeInteractiveMode='overview';renderAll()" class="btn btn-soft text-xs py-1 px-2.5">← Retour accueil</button>
                                </div>
                                <div id="home-weather-box" class="sheet-alt"></div>
                            </div>
                        ` : ''}

                        ${homeInteractiveMode === 'securite' ? `
                            <div class="sheet space-y-2.5" style="border-top:4px solid #e11d48;border-color:#fda4af;background:linear-gradient(180deg,#ffffff 0%,#fff1f2 100%)">
                                <div class="rubrique-hdr">
                                    <div class="font-display font-extrabold text-base text-[#13251e]">🛡 Sécurité &amp; Consignes de battue</div>
                                    <button type="button" onclick="homeInteractiveMode='overview';renderAll()" class="btn btn-soft text-xs py-1 px-2.5">← Retour accueil</button>
                                </div>
                                <div class="p-3 rounded-2xl bg-[#fff8f8] border-2 border-red-200 space-y-2">
                                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#b91c1c]">⚠️ Consignes du chef de battue</div>
                                    <div class="text-xs font-extrabold text-[#13251e] whitespace-pre-wrap">${E(safetyText)}</div>
                                    ${me ? `<div class="pt-1.5 border-t border-red-200 flex items-center justify-between gap-2 flex-wrap">
                                        <span class="text-xs font-extrabold ${ack ? 'text-[#153b2e]' : 'text-[#b91c1c]'}">${ack ? `✓ Émargé (${E(ack.at || '')})` : '✍ Émargement en attente'}</span>
                                        <button type="button" onclick="signSafetyFromHunterApp()" class="btn text-xs py-1.5 px-3" style="background:${ack ? '#153b2e' : '#dc2626'}">${ack ? '✓ Consignes signées' : '✍ Émarger maintenant'}</button>
                                    </div>` : ''}
                                </div>
                                <div class="sheet-alt space-y-1 text-xs">
                                    <div class="font-extrabold text-[#153b2e]">📌 Règles &amp; avis ACCA</div>
                                    <div class="text-slate-700 whitespace-pre-wrap">${E(accaText)}</div>
                                </div>
                            </div>
                        ` : ''}

                        ${homeInteractiveMode === 'tableau' ? renderTableauDeChasseHtml() : ''}

                        ${homeInteractiveMode === 'equipe' ? `
                            <div class="sheet space-y-2.5" style="border-top:4px solid #7c3aed;border-color:#c4b5fd;background:linear-gradient(180deg,#ffffff 0%,#f5f3ff 100%)">
                                <div class="rubrique-hdr">
                                    <div>
                                        <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#235946]">Listing d’information · ${E(s.commune || 'Mosset (66500)')}</div>
                                        <div class="font-display font-extrabold text-base text-[#13251e]">👥 Équipe de la commune (${commTeamList.length})</div>
                                    </div>
                                    <button type="button" onclick="homeInteractiveMode='overview';renderAll()" class="btn btn-soft text-xs py-1 px-2.5">← Retour accueil</button>
                                </div>
                                <div class="space-y-1.5">
                                    ${commTeamList.length ? commTeamList.map(m => {
                                        const fullName = `${String(m.nom || '').trim().toUpperCase()} ${String(m.prenom || '').trim()}`.trim() || hn(m) || 'Membre';
                                        const rawTel = String(m.telephone || m.tel || '').trim();
                                        const cleanTel = rawTel.replace(/[^+\d]/g, '');
                                        return `<div class="sheet-alt flex items-center justify-between gap-2 py-2.5 px-3">
                                            <div class="min-w-0">
                                                <div class="font-extrabold text-xs sm:text-sm text-[#13251e] break-words">${E(fullName)}</div>
                                                ${m.role ? `<div class="text-[10.5px] font-bold text-slate-500">${E(m.role)}</div>` : ''}
                                            </div>
                                            ${rawTel
                                                ? `<a href="tel:${E(cleanTel)}" class="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#153b2e] shrink-0">📞 ${E(rawTel)}</a>`
                                                : `<span class="text-[11px] font-bold text-slate-400 shrink-0">Non renseigné</span>`
                                            }
                                        </div>`;
                                    }).join('') : '<div class="text-xs text-slate-400 py-4 text-center">Aucun membre répertorié sur cette commune.</div>'}
                                </div>
                            </div>
                        ` : ''}
                    ` : `
                ${fieldStatusBanner}
                    <!-- Carte d'aperçu de la zone + infos complémentaires de battue -->
                    <div class="sheet space-y-2.5" style="border-top:4px solid #0d9488;border-color:#5eead4;background:linear-gradient(180deg,#ffffff 0%,#f0fdfa 100%)">
                        <div class="rubrique-hdr">
                            <div class="min-w-0">
                                <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#235946]">Repérage terrain</div>
                                <div class="font-display font-extrabold text-base text-[#13251e] truncate">🗺 Zone : ${E(zoneLabel)}</div>
                                <div class="text-xs font-extrabold text-[#b85d19] mt-0.5 truncate">📍 Mon poste : ${E(myPostLabel)}</div>
                            </div>
                            <button type="button" onclick="go('territoire')" class="btn btn-soft text-xs py-1 px-2.5">Plein écran →</button>
                        </div>
                        <div class="relative rounded-2xl overflow-hidden border-2 border-[#c8beaa] bg-[#e9e4d8] shadow-inner">
                            <div id="hunter-zone-preview" class="w-full h-64"></div>
                            <div class="px-2.5 py-1.5 bg-white/95 border-t border-[#d9d1c1] flex items-center justify-between gap-2 text-[10.5px] font-bold text-[#13251e] flex-wrap">
                                <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#c9661e] inline-block"></span>Mon poste</span>
                                <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#153b2e] inline-block"></span>Occupé</span>
                                <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#475569] inline-block"></span>Libre</span>
                                <button type="button" onclick="subTabs.territoire='map';go('territoire');setTimeout(()=>focusMyPost(),180)" class="text-[#153b2e] font-extrabold underline cursor-pointer ml-auto">Centrer sur mon poste</button>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                            <div class="sheet-alt space-y-1">
                                <div class="font-extrabold text-[#153b2e]">🚦 Infos du jour &amp; Horaires</div>
                                <div><b>⏱ Horaires :</b> ${horairesParts.length ? E(horairesParts.join(' · ')) : 'À confirmer'}</div>
                                <div><b>Statut :</b> ${E(panLabel)}${sigNotesDisplay ? ` (${E(sigNotesDisplay)})` : ''}</div>
                                <div><b>Chef de battue :</b> ${E(chiefNameFull)}</div>
                                ${secLabelDisplay ? `<div><b>Secrétaire :</b> ${E(secLabelDisplay)}</div>` : ''}
                            </div>
                            <div class="sheet-alt space-y-1">
                                <div class="font-extrabold text-[#9a470e]">⚠️ Rappel sécurité prioritaire</div>
                                <div class="font-bold text-[#13251e] break-words">${E(safetyText)}</div>
                            </div>
                        </div>
                    </div>


                    <!-- Prélèvements du jour sur l'accueil Chasseur (Modifier / Supprimer) -->
                    ${(() => {
                        const homeTodayKills = (s.kills || []).filter(k => k && k.date === D).slice().reverse();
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
                                ${canUserModifyKill(k) ? `<div class="flex items-center gap-1 shrink-0">
                                    <button type="button" onclick="openEditKillModal('${E(k.id)}')" class="btn btn-soft !py-1 !px-2 !text-[11px]" title="Modifier">✏</button>
                                    <button type="button" onclick="deleteKill('${E(k.id)}')" class="btn btn-danger !py-1 !px-2 !text-[11px]" title="Supprimer">🗑</button>
                                </div>` : `<span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500 text-[10px] font-bold shrink-0">🔒</span>`}
                            </div>`).join('') : '<div class="text-xs text-slate-400">Aucun prélèvement déclaré aujourd’hui.</div>'}
                        </div>`;
                    })()}
                    `}
                </div>
            `);

// 2. TERRITOIRE : SUB-TABS
            // v370 : chez le chef, la liste « Postes & Zones » est dans l'onglet Zones ; la Carte ne garde que la carte
            { const _ch = isChiefAuthenticated(); if (_ch && subTabs.territoire !== 'map') subTabs.territoire = 'map'; const _sb = $('sub-ter-posts') && $('sub-ter-posts').closest('.seg-bar'); if (_sb && _sb.parentNode) { const _d = _ch ? 'none' : ''; if (_sb.parentNode.style.display !== _d) { _sb.parentNode.style.display = _d; setTimeout(() => { try { map && map.invalidateSize(); } catch (e) {} }, 60); } } }
            $('sub-ter-map').classList.toggle('active', subTabs.territoire === 'map');
            $('sub-ter-posts').classList.toggle('active', subTabs.territoire === 'posts');
            $('ter-panel-map').classList.toggle('hidden', subTabs.territoire !== 'map');
            $('ter-panel-posts').classList.toggle('hidden', subTabs.territoire !== 'posts');

            const zonePosts = hasZoneDefined
                ? (sd.zoneId
                    ? (s.postes || []).filter(p => posteZones(p).map(String).includes(String(sd.zoneId)))
                    : (s.postes || []))
                : [];

            $('ter-panel-posts').innerHTML = `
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
                <div id="ter-post-list" class="space-y-2.5">
                ${zonePosts.length ? zonePosts.map(p => {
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
                }).join('') : '<div class="sheet text-xs text-slate-500 text-center">Aucun poste affiché tant que la zone du jour n’est pas définie.</div>'}
                </div>
            `;

            // 3. BATTUE & PRÉLÈVEMENTS : SUB-TABS
            $('sub-act-kill').classList.toggle('active', subTabs.action === 'kill');
            $('sub-act-sec').classList.toggle('active', subTabs.action === 'sec');
            $('act-panel-kill').classList.toggle('hidden', subTabs.action !== 'kill');
            $('act-panel-sec').classList.toggle('hidden', subTabs.action !== 'sec');

            const todayKills = (s.kills || []).filter(k => k && k.date === D).slice().reverse();
            $('act-panel-kill').innerHTML = `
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
                        ${canUserModifyKill(k) ? `<div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="openEditKillModal('${E(k.id)}')" class="btn btn-soft !py-1 !px-2 !text-[11px]" title="Modifier">✏</button>
                            <button type="button" onclick="deleteKill('${E(k.id)}')" class="btn btn-danger !py-1 !px-2 !text-[11px]" title="Supprimer">🗑</button>
                        </div>` : `<span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500 text-[10px] font-bold shrink-0">🔒</span>`}
                    </div>`).join('') : '<div class="text-xs text-slate-400">Aucun prélèvement aujourd’hui.</div>'}
                </div>
            `;

            $('act-panel-sec').innerHTML = `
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
                        <div class="font-extrabold text-[#153b2e]">Règles fondamentales de sécurité en battue (SDGC 66)</div>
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
                    <div class="font-display font-extrabold text-sm text-[#13251e]">🏛 Avis de l’ACCA &amp; FDC 66</div>
                    <div class="sheet-alt text-xs space-y-1">
                        <div class="font-extrabold text-[#153b2e]">Avis / consignes de l’ACCA</div>
                        <div class="text-slate-700">${E(accaText)}</div>
                    </div>
                    <div class="sheet-alt text-xs space-y-1">
                        <div class="font-extrabold text-[#153b2e]">Fédération des Chasseurs des Pyrénées-Orientales (FDC 66)</div>
                        <div>47 avenue Jean-Giraudoux, BP 91021, 66101 Perpignan Cedex · <a href="tel:0468082141" class="underline font-bold text-[#153b2e]">04 68 08 21 41</a></div>
                        <div class="flex flex-wrap gap-1.5 pt-1">
                            <a href="https://www.fdc66.fr/" target="_blank" rel="noopener" class="btn btn-soft text-xs py-1 px-2.5">Site FDC 66</a>
                            <a href="https://www.fdc66.fr/reglementation/chasse/arretes/" target="_blank" rel="noopener" class="btn btn-soft text-xs py-1 px-2.5">Arrêtés 66</a>
                            <a href="https://www.fdc66.fr/valider-son-permis/" target="_blank" rel="noopener" class="btn btn-soft text-xs py-1 px-2.5">Valider permis</a>
                        </div>
                    </div>
                </div>
            `;

            // 4. SAISON & ÉQUIPE : SUB-TABS
            $('sub-sai-bilan').classList.toggle('active', subTabs.saison === 'bilan');
            $('sub-sai-equipe').classList.toggle('active', subTabs.saison === 'equipe');
            $('sub-sai-bagues').classList.toggle('active', subTabs.saison === 'bagues');
            $('sai-panel-bilan').classList.toggle('hidden', subTabs.saison !== 'bilan');
            $('sai-panel-equipe').classList.toggle('hidden', subTabs.saison !== 'equipe');
            $('sai-panel-bagues').classList.toggle('hidden', subTabs.saison !== 'bagues');

            const hunterRanking = getSeasonHunterRanking(seasonKillsAll);
            const activeBilanHunter = hunterRanking.find(item => item.key === bilanHunterId) || null;
            const bq = stripAccents(bilanFilter.trim());
            const filteredBattues = seasonBattues.filter(b => {
                if (activeBilanHunter) {
                    const hObj = activeBilanHunter.hunterObj;
                    const targetNorm = stripAccents(activeBilanHunter.name);
                    const hasKill = b.kills.some(k => {
                        if (hObj && k.hunterId && String(k.hunterId) === String(hObj.id)) return true;
                        return targetNorm && stripAccents(k.tireur || '') === targetNorm;
                    });
                    const hasPart = b.participants.some(p => {
                        if (hObj && p.id && String(p.id) === String(hObj.id)) return true;
                        return targetNorm && stripAccents(p.name || '') === targetNorm;
                    });
                    if (!hasKill && !hasPart) return false;
                }
                if (!bq) return true;
                const hay = stripAccents([
                    b.dateFr, b.date, b.zoneLabel,
                    ...b.participants.map(p => `${p.name} ${p.detail}`),
                    ...b.kills.map(k => `${k.sp} ${k.code || ''} ${k.tireur || ''} ${k.poste || ''}`)
                ].join(' '));
                return hay.includes(bq);
            });

            $('sai-panel-bilan').innerHTML = `
                <div class="sheet space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <div>
                            <div class="font-display font-extrabold text-base text-[#13251e]">Bilan · Saison ${E(s.seasonLabel || '')}</div>
                            <div class="text-xs text-slate-500">${seasonBattues.length} battue(s) · ${seasonKillsAll.length} gibier(s)</div>
                        </div>
                        <button type="button" onclick="openSeasonBoardModal()" class="btn btn-soft text-xs py-1.5 px-2.5 shrink-0">Par espèce</button>
                    </div>

                    <div class="space-y-1.5 pt-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-extrabold text-[#153b2e]">🏆 Prélèvements par chasseur</span>
                            ${bilanHunterId ? `<button type="button" onclick="bilanHunterId='';renderAll()" class="text-[11px] font-extrabold text-[#b85d19] underline">Effacer filtre</button>` : ''}
                        </div>
                        ${hunterRanking.length ? `<div class="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">${hunterRanking.map((item, idx) => {
                            const isMeItem = me && item.hunterId && String(item.hunterId) === String(me.id);
                            const isSelectedFilter = bilanHunterId === item.key;
                            const medal = item.total > 0 && idx < 3 ? ['🥇', '🥈', '🥉'][idx] : `#${idx + 1}`;
                            return `<div class="sheet-alt !p-2 text-xs flex items-center justify-between gap-2 ${isSelectedFilter ? '!bg-emerald-50 !border-[#153b2e]' : ''}">
                                <button type="button" onclick="toggleBilanHunterFilter('${E(item.key)}')" class="min-w-0 flex-1 text-left cursor-pointer">
                                    <div class="font-extrabold text-[#13251e] truncate">${medal} ${E(item.name)}${isMeItem ? ' <span class="text-[11px] text-[#153b2e]">(Vous)</span>' : ''}</div>
                                    <div class="text-[11px] text-slate-600">${item.boar} sanglier(s) · ${item.tagged} bagué(s) · ${item.battuesCount} battue(s)</div>
                                </button>
                                <div class="flex items-center gap-1.5 shrink-0">
                                    <span class="px-2 py-0.5 rounded-lg bg-[#153b2e] text-white font-extrabold">${item.total}</span>
                                    ${item.hunterId ? `<button type="button" onclick="openHunterProfile('${E(item.hunterId)}')" class="btn btn-soft text-[11px] py-1 px-2">Fiche</button>` : ''}
                                </div>
                            </div>`;
                        }).join('')}</div>` : '<div class="text-xs text-slate-400">Aucun prélèvement enregistré pour cette saison.</div>'}
                    </div>

                    <input id="bilan-search" type="search" class="in" value="${E(bilanFilter)}" placeholder="Filtrer par date, zone, chasseur ou gibier..." oninput="bilanFilter=this.value;renderAll();setTimeout(()=>{const el=$('bilan-search');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);}},0)">
                </div>

                ${filteredBattues.length ? filteredBattues.map(b => {
                    const isCurrent = b.date === D && b.session === SESS;
                    return `<div class="sheet space-y-2 ${isCurrent ? '!border-[#153b2e]' : ''}">
                        <div class="flex items-start justify-between gap-2">
                            <div>
                                <div class="font-extrabold text-sm text-[#13251e]">${E(b.dateFr)}${isCurrent ? ' <span class="text-[11px] text-[#153b2e]">(Date active)</span>' : ''}</div>
                                <div class="text-xs font-bold text-[#235946]">Zone : ${E(b.zoneLabel)}</div>
                            </div>
                            <button type="button" onclick="openBattueDate('${E(b.date)}','${E(b.session)}')" class="btn btn-soft text-[11px] py-1 px-2 shrink-0">Charger</button>
                        </div>

                        <div class="sheet-alt space-y-1 text-xs">
                            <div class="font-extrabold text-[#153b2e]">🦌 Prélèvements (${b.kills.length})</div>
                            ${b.kills.length ? killStripHtml(groupKillsBy(b.kills, k => k.tireur, k => String(k.sp || 'Gibier') + (k.w ? ' · ' + k.w + ' kg' : '') + (k.poste ? ' · ' + k.poste : ''))) : '<div class="text-slate-400">Aucun prélèvement enregistré sur cette journée.</div>'}
                        </div>

                        <div class="space-y-1">
                            <div class="text-xs font-extrabold text-[#153b2e]">👥 Participants (${b.participants.length})</div>
                            ${b.participants.length ? `<div class="flex flex-wrap gap-1">${b.participants.map(p => `<span class="px-2 py-0.5 rounded-lg bg-[#f9f6ef] border border-[#d9d1c1] text-[11px] font-bold text-[#13251e]">${E(p.name)} <span class="text-slate-500 font-semibold">(${E(p.detail)})</span></span>`).join('')}</div>` : '<div class="text-xs text-slate-400">Aucun participant renseigné.</div>'}
                        </div>
                    </div>`;
                }).join('') : '<div class="sheet text-xs text-slate-400 text-center">Aucune battue trouvée pour cette saison.</div>'}
            `;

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

            $('sai-panel-equipe').innerHTML = `<div class="sheet space-y-2">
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
                return `<div class="sheet cursor-pointer ${isMe ? '!border-[#153b2e]' : ''}" onclick="openHunterProfile('${E(h.id)}')">
                    <div class="flex items-center justify-between gap-2">
                        <div class="min-w-0">
                            <div class="font-extrabold text-[#13251e] truncate">${E((h.nom || '').toUpperCase())} ${E(h.prenom || '')}${isMe ? ' <span class="text-[11px] text-[#153b2e]">(Vous)</span>' : ''}</div>
                            <div class="text-xs text-slate-600">${E(h.role || 'Chasseur')} · ${pres ? '<b class="text-[#153b2e]">Présent</b>' : 'Absent'}${postObj ? ` · <b>${E(postObj.numero)}</b>` : ''}</div>
                        </div>
                        <div class="text-right shrink-0 space-y-0.5">
                            <div class="text-xs font-extrabold text-[#153b2e] bg-[#f4f0e6] px-2 py-0.5 rounded-lg">${batCount} battue(s)</div>
                            <div class="text-xs font-extrabold text-[#b85d19] bg-amber-50 px-2 py-0.5 rounded-lg">${killsCount} gibier(s)</div>
                        </div>
                    </div>
                </div>`;
            }).join('') : '<div class="sheet text-xs text-slate-400 text-center">Aucun chasseur.</div>');

            $('sai-panel-bagues').innerHTML = `
                <div class="sheet space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <div>
                            <div class="font-display font-extrabold text-base text-[#13251e]">Bagues &amp; Quotas · ${E(s.seasonLabel || '')}</div>
                            <div class="text-xs text-slate-500">Suivi des bracelets ${E(gSrcList(' / '))} et sangliers</div>
                        </div>
                        <button type="button" onclick="openSeasonBoardModal()" class="btn btn-soft text-xs py-1 px-2.5">Détails</button>
                    </div>
                    <div class="sheet-alt flex items-center justify-between text-xs">
                        <span class="font-extrabold text-[#b85d19]">🐗 Sangliers prélevés (hors plan de chasse)</span>
                        <span class="font-display text-lg font-extrabold text-[#13251e]">${boarCount}</span>
                    </div>
                    ${tagsSummary ? `<div class="space-y-1.5">${tagsSummary}</div>` : '<div class="text-xs text-slate-400">Aucune bague configurée.</div>'}
                </div>
            `;

            // 5. MON COMPTE
            if (!me) {
                $('v-compte').innerHTML = `<div class="sheet text-xs text-slate-500">Connectez-vous pour accéder à votre compte chasseur.</div>`;
            } else {
                const permit = getPermitInfo(me);
                const locked = isPermitLocked(me);
                const myKills = getHunterSeasonKills(me);
                const myBattues = getHunterBattuesHistory(me.id);
                const myPin = getHunterPin(me);
                const myLogin = getHunterLoginId(me);
                const bioEnabled = hasBiometricForHunter(me.id);

                $('v-compte').innerHTML = `
                    <div class="sheet space-y-2" style="border-top:4px solid #153b2e">
                        <div class="flex items-start justify-between gap-2">
                            <div>
                                <div class="font-display font-extrabold text-base text-[#13251e]">👤 ${E((me.nom || '').toUpperCase())} ${E(me.prenom || '')}</div>
                                <div class="text-xs font-bold text-[#235946]">${E(me.role || 'Chasseur')} · ${isMePresent ? '✓ Présent (' + fd(D) + ')' : '○ Absent (' + fd(D) + ')'}</div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <button type="button" onclick="logoutHunter()" class="btn btn-soft text-xs py-1.5 px-2.5">🚪 Déconnexion</button>
                                <button type="button" onclick="deleteCurrentAccountWithConfirm()" class="btn btn-danger text-xs py-1.5 px-2.5">🗑 Supprimer</button>
                            </div>
                        </div>
                        <div class="sheet-alt text-xs grid grid-cols-2 gap-2">
                            <div><b>Identifiant :</b> ${E(myLogin || '—')}</div>
                            <div><b>Code PIN :</b> ${myPin ? E(myPin) : 'Non défini'}</div>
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
                                <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Connexion &amp; Profil</div>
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

                    <!-- Rubrique 5 : Sécurité · Connexion -->
                    <div id="compte-sec-connexion" class="sheet space-y-2" style="border-top:4px solid #9a470e">
                        <button type="button" onclick="toggleHunterCompteSection('connexion')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                            <div>
                                <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#b85d19]">Sécurité · Connexion</div>
                                <div class="font-display font-extrabold text-sm text-[#13251e]">🔑 Identifiant &amp; mot de passe / PIN</div>
                            </div>
                            <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e] shrink-0">${hunterCompteOpen.connexion ? '▲ Fermer' : ''}</span>
                        </button>
                        ${hunterCompteOpen.connexion ? `
                            <form onsubmit="updateAccountCredentialsFromSettings(event)" class="space-y-2.5 pt-2 border-t border-dashed border-[#d9d1c1]">
                                <div>
                                    <label>Nouvel identifiant de connexion</label>
                                    <input id="regl-new-login" class="in text-xs" value="${E(getHunterLoginId(me) || '')}" placeholder="Ex. prenom.nom">
                                </div>
                                <div>
                                    <label>Nouveau mot de passe ou code PIN</label>
                                    <input data-pad="1" readonly id="regl-new-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" class="in text-xs" value="" placeholder="Laisser vide pour ne pas changer">
                                </div>
                                <button type="submit" class="btn btn-accent w-full text-xs py-2">Enregistrer mon identifiant et mot de passe / PIN</button>
                            </form>
                        ` : ''}
                    </div>
                `;
            }


            // 6. RÉGLAGES (écran commun, voir buildReglShared)
            $('v-reglages').innerHTML = isChiefAuthenticated() ? '' : buildReglShared();

            if (tab === 'accueil') {
                if (!isChefNow && typeof renderHunterZonePreview === 'function') {
                    renderHunterZonePreview(sd, zObj, myPost);
                }
                if (homeInteractiveMode === 'meteo') {
                    loadMossetWeather('home-weather-box', D);
                }
            }
            const mapTopLeftSlot = $('map-top-left-slot');
            if (mapTopLeftSlot) {
                const _slotHtml = isChiefAuthenticated()
                    ? `<button type="button" id="btn-map-tools-toggle" onclick="toggleMapToolsBar()" class="btn !py-2 !px-3 !text-xs shadow-md">🛠 Outils carte</button><button type="button" id="btn-gps-top" class="btn btn-soft !py-2 !px-3 !text-xs shadow-md whitespace-nowrap" onclick="locateMe()">📡 GPS</button><button type="button" id="btn-3d" onclick="V2.e3toggle()" class="btn btn-soft !py-2 !px-3 !text-xs shadow-md whitespace-nowrap">${(typeof V2 !== 'undefined' && V2.e3 && V2.e3.on) ? '🗺 2D' : '🏔 3D'}</button>`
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
