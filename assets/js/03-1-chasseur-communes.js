// Carnet d’Or — partie 3/8 (03-outils). Découpé de index.html sans changement de code.


        const sessLabel = (sn = SESS) => sn == '2' ? 'Après-midi' : 'Matin';
        function parseTimeToMinutes(tStr) {
            const m = String(tStr || '').trim().match(/^(\d{1,2}):(\d{2})$/);
            if (!m) return null;
            const hh = parseInt(m[1], 10);
            const mm = parseInt(m[2], 10);
            if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
            return hh * 60 + mm;
        }

        function getTraqueLiveStatus(sd, dateIso = D, refDate = new Date()) {
            const hDeb = String((sd && sd.heureDebutTraque) || '').trim();
            const hFin = String((sd && sd.heureFinTraque) || '').trim();
            const hClot = String((sd && sd.heureCloture) || '').trim();
            const todayIso = toIsoLocal(refDate);
            const nowMin = refDate.getHours() * 60 + refDate.getMinutes();
            const debMin = parseTimeToMinutes(hDeb);
            const finMin = parseTimeToMinutes(hFin);

            if (dateIso === todayIso && !hClot && debMin !== null) {
                const withinWindow = (finMin !== null)
                    ? (finMin >= debMin ? (nowMin >= debMin && nowMin <= finMin) : (nowMin >= debMin || nowMin <= finMin))
                    : (nowMin >= debMin);
                if (withinWindow) {
                    const rangeTxt = hFin ? `${hDeb} → ${hFin}` : `depuis ${hDeb}`;
                    return {
                        isLive: true,
                        label: '🔴 EN DIRECT · CHASSE EN COURS',
                        detail: `Traque en cours (${rangeTxt})`,
                        badgeClass: 'bg-red-600 text-white border border-red-200 shadow-sm'
                    };
                }
            }
            if (dateIso === todayIso && !hClot && debMin !== null && nowMin < debMin) {
                return {
                    isLive: false,
                    label: `⏳ Traque prévue à ${hDeb}`,
                    detail: hFin ? `Horaires prévus : ${hDeb} → ${hFin}` : `Début prévu à ${hDeb}`,
                    badgeClass: 'bg-amber-100 text-[#9a470e] border border-amber-300'
                };
            }
            const rangeLabel = (hDeb && hFin) ? `${hDeb} → ${hFin}` : (hDeb ? `Début ${hDeb}` : '');
            return {
                isLive: false,
                label: hClot ? '✓ Séance clôturée' : (rangeLabel ? `Horaires : ${rangeLabel}` : 'Séance en préparation'),
                detail: rangeLabel || 'Horaires de traque non renseignés',
                badgeClass: 'bg-slate-100 text-slate-700 border border-slate-300'
            };
        }

        const fd = iso => iso ? iso.split('-').reverse().join('/') : '';
        const hn = h => h ? `${h.prenom || ''} ${(h.nom || '').toUpperCase()}`.trim() : '';

        function getCurrentHunter() {
            const list = s.hunters || [];
            if (loggedHunterId) {
                const byId = list.find(h => String(h.id) === String(loggedHunterId));
                if (byId) return byId;
                // v438 : la session porte parfois l'identifiant de connexion (ex. « remi.jacoby ») ou le mail au lieu du numéro de fiche
                const k = stripAccents(String(loggedHunterId)), byKey = list.find(h => h && (stripAccents(getHunterLoginId(h)) === k || (h.email && stripAccents(h.email) === k)));
                if (byKey) { loggedHunterId = String(byKey.id); return byKey; }
            }
            if (loggedHunterLogin) {
                const byLogin = list.find(h => stripAccents(getHunterLoginId(h)) === loggedHunterLogin);
                if (byLogin) {
                    loggedHunterId = String(byLogin.id);
                    return byLogin;
                }
            }
            if (loggedHunterName) {
                const byName = list.find(h => stripAccents(hn(h)) === loggedHunterName || stripAccents(`${h.nom || ''} ${h.prenom || ''}`) === loggedHunterName);
                if (byName) {
                    loggedHunterId = String(byName.id);
                    return byName;
                }
            }
            return null;
        }

        function getChiefPhone() {
            const chiefs = (s.hunters || []).filter(h => stripAccents(h.role || '').includes('chef') && h.telephone);
            return chiefs[0]?.telephone || '';
        }

        function getPermitInfo(h) {
            if (!h) return { numero: '', date: '', photo: '', lockedByAdmin: false };
            const rawPermis = h.permis;
            const pObj = rawPermis && typeof rawPermis === 'object' ? rawPermis : {};
            const strPermis = typeof rawPermis === 'string' ? rawPermis.trim() : '';
            const numero = String(
                strPermis ||
                h.permisNumero ||
                h.numPermis ||
                h.permisNum ||
                pObj.numero ||
                pObj.num ||
                ''
            ).trim();
            const date = String(h.permisDate ?? h.datePermis ?? pObj.date ?? '').trim();
            const photo = String(h.permisPhoto ?? h.photoPermis ?? pObj.photo ?? '').trim();
            const lockedByAdmin = Boolean(h.permisVerrouille ?? h.permisLocked ?? pObj.locked ?? false);
            const photoJointe = Boolean(photo || (h.docsJoints && h.docsJoints.permis));
            return { numero, date, photo, photoJointe, lockedByAdmin };
        }

        function isPermitLocked(h) {
            return !isChiefAuthenticated();
        }


        const MOSSET_COMMUNE_LABEL = 'Mosset (66500)';
        const MOSSET_REF_DATA = (C => ({"name":"ACCA MOSSET","departement":"Pyrénées-Orientales (66)","commune":"Mosset (66500)","weatherCityLabel":"Mosset (66500)","weatherLat":42.7,"weatherLng":2.3,"weatherElevation":750,"meteoFranceUrl":"https://pro.meteofrance.com/page/index/affiche/id/247399/insee/66119002","seasonLabel":"2026-2027","season":"2026-09-13","seasonEnd":"2027-02-28","mossetPts":C.mossetPts,"zones":C.zones,"postes":C.postes,"hunters":[],"battues":{},"tags":[],"kills":[],"hunterAlerts":[],"hunterNotifications":{},"boarSeasonTotal":0}))(CARTE_MOSSET());
        const COMMUNE_VAULT_KEY = 'acca_communes_vault_v1';

        function isMossetLabel(c) {
            return stripAccents(c || '').includes('mosset');
        }

        function readCommuneVault() {
            try {
                const raw = JSON.parse(localStorage.getItem(COMMUNE_VAULT_KEY) || '{}');
                return raw && typeof raw === 'object' ? raw : {};
            } catch (e) {
                return {};
            }
        }

        function writeCommuneVault(vault) {
            try { localStorage.setItem(COMMUNE_VAULT_KEY, JSON.stringify(vault)); } catch (e) {}
        }

        let _vaultSnapTimer = null;
        function snapshotCurrentCommuneToVault(immediate = false) {
            const runSnap = () => {
                _vaultSnapTimer = null;
                const k = stripAccents(s.commune || MOSSET_COMMUNE_LABEL);
                if (!k) return;
                const vault = readCommuneVault();
            vault[k] = {
                name: s.name,
                departement: s.departement,
                commune: s.commune,
                weatherCityLabel: s.weatherCityLabel,
                weatherLat: s.weatherLat,
                weatherLng: s.weatherLng,
                weatherElevation: s.weatherElevation,
                meteoFranceUrl: s.meteoFranceUrl,
                seasonLabel: s.seasonLabel,
                season: s.season,
                seasonEnd: s.seasonEnd,
                mossetPts: Array.isArray(s.mossetPts) ? s.mossetPts : [],
                zones: Array.isArray(s.zones) ? s.zones : [],
                postes: Array.isArray(s.postes) ? s.postes : [],
                hunters: Array.isArray(s.hunters) ? s.hunters : [],
                battues: s.battues && typeof s.battues === 'object' ? s.battues : {},
                tags: Array.isArray(s.tags) ? s.tags : [],
                kills: Array.isArray(s.kills) ? s.kills : [],
                hunterAlerts: Array.isArray(s.hunterAlerts) ? s.hunterAlerts : [],
                hunterNotifications: s.hunterNotifications && typeof s.hunterNotifications === 'object' ? s.hunterNotifications : {},
                boarSeasonTotal: Number(s.boarSeasonTotal) || 0,
                uiTheme: s.uiTheme || 'forest',
                mapMossetColor: s.mapMossetColor || '#dc2626',
                mapPostFreeColor: s.mapPostFreeColor || '#16a34a',
                mapPostBusyColor: s.mapPostBusyColor || '#ea580c',
                mapMyPostColor: s.mapMyPostColor || '#0f766e',
                mapTrackerColor: s.mapTrackerColor || '#2563eb'
            };
            writeCommuneVault(vault);
            };
            if (immediate) {
                if (_vaultSnapTimer) clearTimeout(_vaultSnapTimer);
                runSnap();
            } else {
                if (_vaultSnapTimer) clearTimeout(_vaultSnapTimer);
                _vaultSnapTimer = setTimeout(runSnap, 120);
            }
        }

        function ensureCommuneOptionExists(selEl, labelVal) {
            if (!selEl || !labelVal) return;
            const exists = Array.from(selEl.options).some(o => stripAccents(o.value) === stripAccents(labelVal));
            if (!exists) {
                const opt = document.createElement('option');
                opt.value = labelVal;
                opt.textContent = labelVal;
                const customOpt = Array.from(selEl.options).find(o => o.value === '__custom__');
                if (customOpt) selEl.insertBefore(opt, customOpt);
                else selEl.appendChild(opt);
            }
        }

        function switchActiveCommune(communeLabel, creatorAccount = null) {
            const chosen = String(communeLabel || MOSSET_COMMUNE_LABEL).trim();
            const same_ = findCommuneByLabel(chosen); if (same_ && same_[0] === ACTIVE_INSEE) return; // v264 : déjà dans cette commune, on ne touche à rien
            const k = stripAccents(chosen);
            const vault = readCommuneVault();

            if (isMossetLabel(chosen)) {
                const savedM = vault[k] || MOSSET_REF_DATA;
                s = {
                    ...s,
                    name: savedM.name || accaDefaut(),
                    departement: savedM.departement || DEP.lab,
                    commune: MOSSET_COMMUNE_LABEL,
                    weatherCityLabel: MOSSET_COMMUNE_LABEL,
                    mossetPts: Array.isArray(savedM.mossetPts) ? savedM.mossetPts : MOSSET_REF_DATA.mossetPts,
                    zones: Array.isArray(savedM.zones) ? savedM.zones : MOSSET_REF_DATA.zones,
                    postes: Array.isArray(savedM.postes) ? savedM.postes : MOSSET_REF_DATA.postes,
                    hunters: Array.isArray(savedM.hunters) ? savedM.hunters : MOSSET_REF_DATA.hunters,
                    battues: savedM.battues && typeof savedM.battues === 'object' ? savedM.battues : MOSSET_REF_DATA.battues,
                    tags: Array.isArray(savedM.tags) ? savedM.tags : MOSSET_REF_DATA.tags,
                    kills: Array.isArray(savedM.kills) ? savedM.kills : MOSSET_REF_DATA.kills,
                    hunterAlerts: Array.isArray(savedM.hunterAlerts) ? savedM.hunterAlerts : MOSSET_REF_DATA.hunterAlerts,
                    hunterNotifications: savedM.hunterNotifications || MOSSET_REF_DATA.hunterNotifications,
                    boarSeasonTotal: typeof savedM.boarSeasonTotal === 'number' ? savedM.boarSeasonTotal : 48
                };
            } else if (vault[k]) {
                const savedC = vault[k];
                const mergedHunters = Array.isArray(savedC.hunters) ? [...savedC.hunters] : [];
                if (creatorAccount && !mergedHunters.some(h => String(h.id) === String(creatorAccount.id))) {
                    mergedHunters.push(creatorAccount);
                }
                s = {
                    ...s,
                    ...savedC,
                    commune: chosen,
                    weatherCityLabel: chosen,
                    hunters: mergedHunters
                };
            } else {
                const shortV = chosen.split(' (')[0].trim() || 'Nouvelle Commune';
                s = {
                    ...s,
                    name: `ACCA ${shortV.toUpperCase()}`,
                    commune: chosen,
                    weatherCityLabel: chosen,
                    mossetPts: [],
                    zones: [],
                    postes: [],
                    hunters: creatorAccount ? [creatorAccount] : [],
                    battues: {},
                    tags: [],
                    kills: [],
                    hunterAlerts: [],
                    hunterNotifications: {},
                    boarSeasonTotal: 0
                };
            }
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {}
            if ($('ttl')) $('ttl').textContent = getHeaderCommuneName().toUpperCase();
            if ($('login-club')) $('login-club').textContent = s.name;
            if (typeof loadOfficialMossetBoundary === 'function') {
                loadOfficialMossetBoundary(true);
            }
        }

        function applyCustomLoginCommune() {
            const raw = ($('login-custom-commune-in')?.value || '').trim();
            if (!raw) return;
            const lSel = $('login-commune-sel');
            ensureCommuneOptionExists(lSel, raw);
            if (lSel) lSel.value = raw;
            if ($('login-custom-commune-wrap')) $('login-custom-commune-wrap').classList.add('hidden');
            onLoginCommuneChange(raw);
        }

        /* v532 : on choisit d'abord son département, puis sa commune (dep = vide : celui de la commune active) */
        function populateCommuneSelects(dep) {
            const d = DEPS[dep] ? String(dep) : ACTIVE_DEP, ici = d === ACTIVE_DEP;
            const opts = (ici ? '' : '<option value="">Choisis ta commune…</option>') + COMMUNES_66.filter(c => depDe(c[0]) === d).map(c => { const l = _communeLabel(c); return '<option value="' + E(l) + '">' + E(l) + '</option>'; }).join('');
            ['login-commune-sel', 'reg-commune'].forEach(id => { const el = $(id); if (el) { el.innerHTML = opts; el.value = ici ? _communeLabel(COMMUNES_66.find(c => c[0] === ACTIVE_INSEE)) : ''; } });
            const deps = Object.keys(DEPS).sort((x, y) => (y === '66') - (x === '66'));
            if ($('login-dept')) { $('login-dept').innerHTML = deps.map(k => '<option value="' + k + '">' + k + ' · ' + E(DEPS[k].n) + '</option>').join(''); $('login-dept').value = d; }
            if ($('reg-dept')) { $('reg-dept').innerHTML = deps.map(k => '<option value="' + E(DEPS[k].lab) + '">' + k + ' · ' + E(DEPS[k].n) + '</option>').join(''); $('reg-dept').value = DEPS[d].lab; }
            const w = $('login-team-wrap'); if (w) w.style.display = ici ? '' : 'none'; const rt = $('reg-team-sel'); if (rt) rt.disabled = !ici;
        }
        const communeAChoisir = () => { const e = $('login-commune-sel'); return Boolean(e && e.options.length && !e.value); };
        const communesOptions = (sel, garde) => Object.keys(DEPS).sort((x, y) => (y === ACTIVE_DEP) - (x === ACTIVE_DEP)).map(k => '<optgroup label="' + E(DEPS[k].n) + '">' + COMMUNES_66.filter(c => depDe(c[0]) === k && (!garde || garde(c))).map(c => '<option value="' + c[0] + '"' + (c[0] === sel ? ' selected' : '') + '>' + E(c[1]) + '</option>').join('') + '</optgroup>').join('');
        // v242 : chaque commune a sa propre base ; changer de commune = recharger l'appli sur la bonne base
        function switchCommuneRoot(label, tab) {
            const cc = findCommuneByLabel(label);
            if (!cc || cc[0] === ACTIVE_INSEE) return false;
            try { persistLocalStateNow(); } catch (e) {}
            try { localStorage.setItem(ACTIVE_COMMUNE_KEY, cc[0]); sessionStorage.setItem('acca_reopen_tab', tab || 'login'); } catch (e) {}
            location.reload();
            return true;
        }

        function onLoginCommuneChange(val) {
            if (!val) return;
            if (switchCommuneRoot(val, 'login')) return;
            if (val === '__custom__') {
                if ($('login-custom-commune-wrap')) $('login-custom-commune-wrap').classList.remove('hidden');
                if ($('login-custom-commune-in')) setTimeout(() => $('login-custom-commune-in').focus(), 20);
                return;
            }
            if ($('login-custom-commune-wrap')) $('login-custom-commune-wrap').classList.add('hidden');
            const chosen = val || MOSSET_COMMUNE_LABEL;
            const rSel = $('reg-commune');
            if (rSel) {
                ensureCommuneOptionExists(rSel, chosen);
                rSel.value = chosen;
            }
            switchActiveCommune(chosen, null);
            if ($('login-id')) $('login-id').value = '';
            if ($('login-pin')) $('login-pin').value = '';
            if ($('login-err')) $('login-err').textContent = '';
            renderLoginSelect();
            syncMapLayers();
            renderAll();
        }

