        // v303 : icônes illustrées sur la carte (poste, poste avec chasseur, traqueur, local de chasse)
        const IMG_V = '?v=' + (typeof APP_IMG_VERSION !== 'undefined' ? APP_IMG_VERSION : String(APP_BUILD_VERSION).split('.').pop()); /* v470 : les images ne changent d'adresse que quand on les modifie (APP_IMG_VERSION) : une mise à jour ne les retélécharge plus */ // v306 : nouvelle adresse à chaque version, le téléphone ne garde pas les anciennes images
        const MAP_IMG = { mirador: 'images/carte/poteau.webp' + IMG_V, poste: 'images/carte/chasseur-poste.webp' + IMG_V, // v323 : poste occupé = le chasseur seul
            posteMirador: 'images/carte/mirador-occupe.webp' + IMG_V, traqueur: 'images/carte/traqueur.webp' + IMG_V, local: 'images/carte/local.webp' + IMG_V };
        function hnCourt(h) { const n = String(hn(h) || '').trim().split(/\s+/); return n.length > 1 ? n[0].charAt(0).toUpperCase() + '. ' + n.slice(1).join(' ') : n.join(''); }
        function posteCourt(t) { const v = String(t || ''); return /^\s*poste\s*n\s*[°o]/i.test(v) ? v.replace(/^\s*poste\s*/i, '').trim() : v; }
        function pmxHtml(o) { return `<div class="pmx${o.small ? ' pmx-s' : ''}${o.cls || ''}" style="${o.style || ''}"${o.title ? ` title="${o.title}"` : ''}><span class="pmx-lbl" style="background:${o.col || '#153b2e'}">${o.label}</span>${o.img ? `<img src="${o.img}" alt="" class="pmx-img${o.img.includes('mirador') ? ' pmx-mir' : o.img.includes('figurines') ? ' pmx-chs pmx-fig' : o.img.includes('chasseur-poste') ? ' pmx-chs' : ''}" draggable="false">` : '<span class="pmx-stake"></span>'}${o.sub ? `<span class="pmx-sub">${o.sub}</span>` : ''}</div>`; }
        function localMarkerHtml(small) { const a = s.localChasse && s.localChasse.adresse ? String(s.localChasse.adresse) : ''; return pmxHtml({ label: small ? '🏠' : '🏠 Local de chasse', img: MAP_IMG.local, col: '#7c4a1e', small, sub: small ? '' : E(a.slice(0, 40)) }); }
        function hasLocal() { const l = s.localChasse; return Boolean(l && Number.isFinite(Number(l.lat)) && Number.isFinite(Number(l.lng))); }
        function pmxZoomSize() { clearTimeout(window._dcT); window._dcT = setTimeout(() => { try { V2.declut2d(); } catch (e) {} }, 90); try { const zz = map.getZoom ? map.getZoom() : 15, w = Math.round(Math.max(26, Math.min(86, 70 * Math.pow(1.32, zz - 15.5)))), ct = map.getContainer(); ct.style.setProperty('--pmx-w', w + 'px'); ct.style.setProperty('--pmx-ws', Math.max(24, Math.round(w * 0.8)) + 'px'); } catch (e) {} }
        // v303 : prélèvements de la battue affichés sur la carte, au poste (ou chez le traqueur) où ils ont été faits
        function killImg(sp) { const x = stripAccents(sp || ''); if (/sanglier|laie|marcassin|verrat/.test(x)) return 'sanglier'; if (/brocard|chevrette|chevrillard|chevreuil/.test(x)) return 'chevreuil'; if (/daguet|daim/.test(x)) return 'daguet'; if (/biche|faon/.test(x)) return 'biche'; if (/cerf/.test(x)) return 'cerf'; if (/mouflon/.test(x)) return 'mouflon'; if (/isard|chamois/.test(x)) return 'isard'; return 'sanglier'; }
        function drawKillMarkers(layer, small) {
            try { if (localStorage.getItem('acca_carte_prelev_v1') === '0') return; } catch (e) {} // v321 : le chef peut masquer les prélèvements sur sa carte
            try {
                const sd = getSessionData(D, SESS), list = (s.kills || []).filter(k => k && k.date === D && String(k.session || '1') === String(SESS));
                const spots = new Map();
                list.forEach(k => {
                    let lat = null, lng = null, key = '';
                    const p = k.posteId ? (s.postes || []).find(x => String(x.id) === String(k.posteId)) : null;
                    // v309 : on reconnaît le tireur par son identifiant OU par son nom (invités, déclarations faites par le chef)
                    const nomT = stripAccents(k.tireur || ''), ids = new Set([String(k.hunterId || '')].filter(Boolean));
                    if (nomT) (s.hunters || []).forEach(h => { if (h && h.id && (stripAccents(hn(h)) === nomT || stripAccents(((h.nom || '') + ' ' + (h.prenom || '')).trim()) === nomT)) ids.add(String(h.id)); });
                    const estTireur = hid => ids.has(String(hid || ''));
                    const posteDans = o => { const pid = Object.keys((o && o.as) || {}).find(x => estTireur(o.as[x])); return pid ? (s.postes || []).find(x => String(x.id) === String(pid) && Number.isFinite(Number(x.lat))) : null; };
                    const traqDans = o => ((o && o.trackers) || []).find(x => x && estTireur(x.hunterId) && Number.isFinite(Number(x.lat)));
                    const sdAutre = getSessionData(D, String(SESS) === '1' ? '2' : '1'); // v310 : placé seulement à l'autre demi-journée ? on le retrouve quand même
                    const pTir = posteDans(sd) || (traqDans(sd) ? null : posteDans(sdAutre));
                    const trTir = traqDans(sd) || (pTir ? null : traqDans(sdAutre));
                    const pa = pTir || (trTir ? null : p); // v307 : l'animal va toujours à côté du chasseur qui l'a tiré (son poste du jour, ou sa position de traqueur)
                    if (pa && Number.isFinite(Number(pa.lat))) { lat = Number(pa.lat); lng = Number(pa.lng); key = 'p' + pa.id; }
                    else if (trTir) { lat = Number(trTir.lat); lng = Number(trTir.lng); key = 't' + (trTir.id || trTir.hunterId); }
                    if (lat === null) { // v308 : ni poste ni traqueur : au centre de la zone du jour, pour ne rien oublier
                        const z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || '')) || null;
                        const c = z && Array.isArray(z.pts) && z.pts.length >= 3 && typeof getPolygonCenter === 'function' ? getPolygonCenter(z.pts) : null;
                        if (!c) return; lat = Number(c[0]); lng = Number(c[1]); key = 'zone';
                    }
                    if (!spots.has(key)) spots.set(key, { lat, lng, key, l: [] }); spots.get(key).l.push(k);
                });
                spots.forEach(sp => {
                    const cnt = {}; sp.l.forEach(k => { const i = killImg(k.sp); cnt[i] = (cnt[i] || 0) + 1; });
                    const kinds = Object.entries(cnt).sort((a, b) => b[1] - a[1]), n = sp.l.length;
                    const imgs = kinds.map(([i, c]) => `<span class="pkx-one"><img src="images/carte/prelev/${i}.webp${IMG_V}" alt="" class="pkx-img" draggable="false">${c > 1 ? `<b class="pkx-n">×${c}</b>` : ''}</span>`).join(''); // v305 : chaque espèce côte à côte
                    const txt = sp.l.map(k => k.sp).reduce((m, x) => { m[x] = (m[x] || 0) + 1; return m; }, {});
                    const det = Object.entries(txt).map(([x, c]) => x + (c > 1 ? ' ×' + c : '')).join(' · ');
                    L.marker([sp.lat, sp.lng], { interactive: false, zIndexOffset: 600, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<div class="pkx${small ? ' pkx-s' : ''}"><div class="pkx-row">${imgs}</div>${sp.key === 'zone' && !small ? '<span class="pkx-sub">sans poste</span>' : ''}</div>` }) }).addTo(layer);
                });
            } catch (e) {}
        }
        function goToGibierSource(srcMode) {
            window._gibierSourceView = window._resteSrc = gSrcId(srcMode);
            window._homeReturnFromSub = 'gibier';
            if (typeof ChiefConsole !== 'undefined' && ChiefConsole.setTab) {
                ChiefConsole.setTab('gibier');
                if (ChiefConsole.render) setTimeout(() => ChiefConsole.render(), 20);
            } else {
                subTabs.saison = 'bagues';
                go('saison');
            }
        }

        function goToHomeBoars() {
            window._gibierSourceView = 'ACCA';
            window._homeReturnFromSub = 'gibier';
            if (typeof ChiefConsole !== 'undefined' && ChiefConsole.setTab) {
                ChiefConsole.setTab('gibier');
                if (ChiefConsole.render) setTimeout(() => ChiefConsole.render(), 20);
            } else {
                subTabs.saison = 'bilan';
                go('saison');
            }
        }

        function goToHomeTeam() {
            window._homeReturnFromSub = 'equipe';
            if (typeof ChiefConsole !== 'undefined' && ChiefConsole.setTab) {
                ChiefConsole.setTab('equipe');
                if (ChiefConsole.render) setTimeout(() => ChiefConsole.render(), 20);
            } else {
                subTabs.saison = 'equipe';
                go('saison');
            }
        }



        let _permitScanDraft = { hid: '', photo: '', numero: '', date: '', prenom: '', nom: '', rawText: '' };







        function openTopAccount() {
            go('compte');
        }

        function setSubTab(section, sub) {
            subTabs[section] = sub;
            renderAll();
            if (section === 'territoire' && sub === 'map' && map) {
                syncMapLayers({ force: true });
                setTimeout(() => map.invalidateSize(), 60);
            }
        }

        
        const HUNTER_PREFS_KEY = 'acca_mosset_hunter_prefs_v1';
        let hunterPrefs = {
            theme: '',
            fontSize: '',
            compactCards: null,
            mapLayer: '',
            showAllZones: null,
            showMosset: null,
            autoFocusPost: false,
            soundNotif: true,
            vibrateNotif: true,
            meteoCompact: false,
            defaultStartTab: 'accueil'
        };
        try {
            const savedPrefs = JSON.parse(localStorage.getItem(HUNTER_PREFS_KEY) || 'null');
            if (savedPrefs && typeof savedPrefs === 'object') hunterPrefs = { ...hunterPrefs, ...savedPrefs };
            if (!localStorage.getItem('acca_look_268')) { if (hunterPrefs.theme !== 'dark') hunterPrefs.theme = 'forest'; localStorage.setItem(HUNTER_PREFS_KEY, JSON.stringify(hunterPrefs)); localStorage.setItem('acca_look_268', '1'); }
        } catch (e) {}

        function saveHunterPrefs(patch = {}) {
            hunterPrefs = { ...hunterPrefs, ...patch };
            try { localStorage.setItem(HUNTER_PREFS_KEY, JSON.stringify(hunterPrefs)); } catch (e) {}
            refreshAppCacheOnNewBuild();
        applyVisualPreferences();
            syncMapLayers();
            renderAll();
        }



        
        
        function livePreviewChiefHeader(hid, presetOrigLogin = '') {
            const pre = ($('chief-edit-pre-' + hid)?.value || '').trim();
            const nom = ($('chief-edit-nom-' + hid)?.value || '').trim();
            const lid = ($('chief-edit-id-' + hid)?.value || '').trim();
            const full = `${pre} ${nom}`.trim() || lid || 'Chef de battue';
            const hdrTitle = $('chief-card-hdr-' + hid);
            if (hdrTitle) hdrTitle.textContent = `👤 ${full}`;
            const optEl = document.querySelector(`#login-chief-sel option[data-chief-key="${CSS.escape(stripAccents(presetOrigLogin || lid || hid))}"]`);
            if (optEl) {
                const effId = lid || optEl.value;
                optEl.value = effId;
                optEl.textContent = `${full} — ${effId}`;
            }
        }

        function deleteChiefAccountById(hid, presetOrigLogin = '') {
            const presetMap = {
                'preset_chef_mosset': 'chef.mosset',
                'preset_remi_jacoby': 'remi.jacoby',
                'preset_damien_jacoby': 'damien.jacoby'
            };
            const pLogin = (presetOrigLogin || presetMap[hid] || '').trim();
            const curInputId = stripAccents(($('chief-edit-id-' + hid)?.value || '').trim());
            const keysToRemove = new Set([
                stripAccents(hid),
                stripAccents(pLogin),
                curInputId
            ].filter(Boolean));

            if (!confirm('Supprimer cet accès Chef de battue de la liste ?')) return;

            if (!s.deletedChiefAccounts || typeof s.deletedChiefAccounts !== 'object') s.deletedChiefAccounts = {};
            if (!s.deletedPresetChiefs || typeof s.deletedPresetChiefs !== 'object') s.deletedPresetChiefs = {};

            keysToRemove.forEach(k => {
                s.deletedChiefAccounts[k] = true;
            });
            if (pLogin) {
                s.deletedPresetChiefs[pLogin] = true;
                s.deletedPresetChiefs[stripAccents(pLogin)] = true;
                if (s.chiefPresetOverrides && typeof s.chiefPresetOverrides === 'object') {
                    delete s.chiefPresetOverrides[pLogin];
                    delete s.chiefPresetOverrides[stripAccents(pLogin)];
                }
            }

            if (Array.isArray(s.hunters)) {
                s.hunters = s.hunters.filter(h => {
                    if (!h) return false;
                    const hIdKey = stripAccents(h.id);
                    const hLidKey = stripAccents(getHunterLoginId(h));
                    const isMatch = keysToRemove.has(hIdKey) || (hLidKey && keysToRemove.has(hLidKey));
                    if (isMatch && stripAccents(h.role || '').includes('chef')) {
                        h.role = 'Posté';
                    }
                    return !isMatch;
                });
            }

            const cSel = $('login-chief-sel');
            if (cSel) {
                Array.from(cSel.options).forEach(opt => {
                    const optKey = stripAccents(opt.getAttribute('data-chief-key') || opt.value || '');
                    const optValKey = stripAccents(opt.value || '');
                    if (opt.value && (keysToRemove.has(optKey) || keysToRemove.has(optValKey))) {
                        opt.remove();
                    }
                });
                if (cSel.value && (keysToRemove.has(stripAccents(cSel.value)))) {
                    cSel.value = '';
                }
            }

            saveState();
            renderLoginSelect();
            renderAll();
        }

        function addChiefAccountFromSettings() {
            const prenom = ($('chief-add-pre')?.value || '').trim();
            const nom = ($('chief-add-nom')?.value || '').trim();
            const rawIdent = ($('chief-add-id')?.value || '').trim();
            const identifiant = (rawIdent || `${stripAccents(prenom)}.${stripAccents(nom)}`.replace(/^\.+|\.+$/g, '')).toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '');
            const secretVal = ($('chief-add-secret')?.value || '').trim();
            if (secretVal && !/^\d{4,8}$/.test(secretVal)) return alert('Le code PIN doit faire de 4 à 8 chiffres (chiffres uniquement).');
            const telephone = ($('chief-add-tel')?.value || '').trim();
            const email = ($('chief-add-email')?.value || '').trim();
            const role = ($('chief-add-role')?.value || '').trim() || 'Chef de battue';

            if (!prenom && !nom && !identifiant) {
                alert('Renseignez au moins le prénom, le nom ou l’identifiant du nouveau Chef de battue.');
                return;
            }
            const effId = identifiant || `chef.${Date.now()}`;
            if (!Array.isArray(s.hunters)) s.hunters = [];

            if (s.deletedChiefAccounts && typeof s.deletedChiefAccounts === 'object') {
                delete s.deletedChiefAccounts[stripAccents(effId)];
            }
            if (s.deletedPresetChiefs && typeof s.deletedPresetChiefs === 'object') {
                delete s.deletedPresetChiefs[effId];
                delete s.deletedPresetChiefs[stripAccents(effId)];
            }

            const existingIdx = s.hunters.findIndex(h => h && stripAccents(getHunterLoginId(h)) === stripAccents(effId));
            const newRecord = {
                id: existingIdx >= 0 ? s.hunters[existingIdx].id : ('h_chef_' + Date.now()),
                prenom: prenom || (existingIdx >= 0 ? s.hunters[existingIdx].prenom : '') || '',
                nom: nom || (existingIdx >= 0 ? s.hunters[existingIdx].nom : '') || '',
                identifiant: effId,
                telephone: telephone || (existingIdx >= 0 ? s.hunters[existingIdx].telephone : '') || '',
                email: email || (existingIdx >= 0 ? s.hunters[existingIdx].email : '') || '',
                role,
                present: existingIdx >= 0 ? Boolean(s.hunters[existingIdx].present) : false,
                ...(secretVal ? {
                    password: secretVal,
                    ...(/^\d{4,10}$/.test(secretVal) ? { pin: secretVal } : {})
                } : {})
            };

            if (existingIdx >= 0) {
                s.hunters[existingIdx] = { ...s.hunters[existingIdx], ...newRecord };
            } else {
                s.hunters.push(newRecord);
            }

            if ($('chief-add-pre')) $('chief-add-pre').value = '';
            if ($('chief-add-nom')) $('chief-add-nom').value = '';
            if ($('chief-add-id')) $('chief-add-id').value = '';
            if ($('chief-add-secret')) $('chief-add-secret').value = '';
            if ($('chief-add-tel')) $('chief-add-tel').value = '';
            if ($('chief-add-email')) $('chief-add-email').value = '';

            window._preferredChiefLogin = effId;
            if ($('login-id')) $('login-id').value = effId;
            saveState({ immediate: true });
            renderLoginSelect();
            renderAll();
            alert(`Compte chef de battue enregistré et partagé : ${hn(newRecord) || effId} (identifiant : ${effId}).`);
        }

        function saveChiefAccountById(hid) {
            const presetMap = {
                'preset_chef_mosset': { prenom: 'Chef de battue', nom: 'Mosset', identifiant: 'chef.mosset', role: 'Chef de battue' },
                'preset_remi_jacoby': { prenom: 'Rémy', nom: 'JACOBI', identifiant: 'remi.jacoby', role: 'Chef de battue' },
                'preset_damien_jacoby': { prenom: 'Damien', nom: 'JACOBI', identifiant: 'damien.jacoby', role: 'Chef de battue' }
            };
            const prenom = ($('chief-edit-pre-' + hid)?.value || '').trim();
            const nom = ($('chief-edit-nom-' + hid)?.value || '').trim();
            const identifiant = ($('chief-edit-id-' + hid)?.value || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '');
            const telephone = ($('chief-edit-tel-' + hid)?.value || '').trim();
            const email = ($('chief-edit-email-' + hid)?.value || '').trim();
            const role = ($('chief-edit-role-' + hid)?.value || '').trim() || 'Chef de battue';
            const secretVal = ($('chief-edit-secret-' + hid)?.value || '').trim();

            if (!prenom && !nom && !identifiant) {
                alert('Renseignez au moins le prénom, le nom ou l’identifiant.');
                return;
            }

            if (!Array.isArray(s.hunters)) s.hunters = [];
            let idx = s.hunters.findIndex(h => String(h.id) === String(hid));
            if (idx === -1 && presetMap[hid]) {
                const basePreset = presetMap[hid];
                idx = s.hunters.findIndex(h => stripAccents(getHunterLoginId(h)) === stripAccents(identifiant || basePreset.identifiant));
                if (idx === -1) {
                    s.hunters.push({
                        id: 'h_chef_' + hid + '_' + Date.now(),
                        prenom: prenom || basePreset.prenom,
                        nom: nom || basePreset.nom,
                        identifiant: identifiant || basePreset.identifiant,
                        telephone,
                        email,
                        role,
                        present: false
                    });
                    idx = s.hunters.length - 1;
                }
            }
            if (idx === -1) return;

            const curH = s.hunters[idx];
            const prevFull = hn(curH);
            s.hunters[idx] = {
                ...curH,
                prenom: prenom || curH.prenom || '',
                nom: nom || curH.nom || '',
                identifiant: identifiant || getHunterLoginId(curH) || '',
                telephone,
                email,
                role
            };
            if (secretVal && secretVal !== getHunterPin(curH)) {
                s.hunters[idx].password = secretVal;
                if (/^\d{4,10}$/.test(secretVal)) {
                    s.hunters[idx].pin = secretVal;
                }
            }

            if (presetMap[hid]) {
                if (!s.chiefPresetOverrides || typeof s.chiefPresetOverrides !== 'object') s.chiefPresetOverrides = {};
                const pKey = presetMap[hid].identifiant;
                s.chiefPresetOverrides[pKey] = {
                    prenom: s.hunters[idx].prenom,
                    nom: s.hunters[idx].nom,
                    identifiant: s.hunters[idx].identifiant,
                    telephone: s.hunters[idx].telephone,
                    email: s.hunters[idx].email,
                    role: s.hunters[idx].role,
                    ...(secretVal ? { password: secretVal, ...(/^\d{4,10}$/.test(secretVal) ? { pin: secretVal } : {}) } : {})
                };
            }

            const newFull = hn(s.hunters[idx]);
            if (prevFull && newFull && prevFull !== newFull && s.battues && typeof s.battues === 'object') {
                Object.values(s.battues).forEach(dayRec => {
                    if (dayRec && dayRec.sessions && typeof dayRec.sessions === 'object') {
                        Object.values(dayRec.sessions).forEach(sessObj => {
                            if (sessObj && sessObj.chefBattue && stripAccents(sessObj.chefBattue) === stripAccents(prevFull)) {
                                sessObj.chefBattue = newFull;
                            }
                        });
                    }
                });
            }

            if (s.deletedPresetChiefs && typeof s.deletedPresetChiefs === 'object') {
                if (presetMap[hid]) delete s.deletedPresetChiefs[presetMap[hid].identifiant];
                delete s.deletedPresetChiefs[s.hunters[idx].identifiant];
            }
            const updatedId = s.hunters[idx].identifiant || getHunterLoginId(s.hunters[idx]) || '';
            if (updatedId) {
                window._preferredChiefLogin = updatedId;
                if ($('login-id')) $('login-id').value = updatedId;
            }
            if (String(curH.id) === String(loggedHunterId) || stripAccents(getHunterLoginId(curH)) === loggedHunterLogin) {
                persistHunterSession(s.hunters[idx]);
            }
            saveState({ immediate: true });
            renderLoginSelect();
            renderAll();
            alert(`Compte chef de battue enregistré et partagé : ${hn(s.hunters[idx]) || updatedId}.`);
        }

        function updateChiefIdentity(e) {
            e.preventDefault();
            const me = getCurrentHunter();
            if (!me) return alert('Connectez-vous pour modifier vos informations d’identifiant.');
            const nextPrenom = ($('chief-acc-prenom')?.value || '').trim();
            const nextNom = ($('chief-acc-nom')?.value || '').trim();
            const nextIdentifiant = ($('chief-acc-identifiant')?.value || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '');
            const nextPinOrPass = ($('chief-acc-pin')?.value || '').trim();
            if (nextPinOrPass && !/^\d{4,8}$/.test(nextPinOrPass)) return alert('Le code PIN doit faire de 4 à 8 chiffres (chiffres uniquement).');
            if (!nextPrenom && !nextNom && !nextIdentifiant) {
                alert('Renseignez au moins le prénom, le nom ou l’identifiant.');
                return;
            }
            const idx = (s.hunters || []).findIndex(h => String(h.id) === String(me.id));
            if (idx === -1) return;
            const prevFull = hn(s.hunters[idx]);
            if (nextPrenom) s.hunters[idx].prenom = nextPrenom;
            if (nextNom) s.hunters[idx].nom = nextNom;
            if (nextIdentifiant) s.hunters[idx].identifiant = nextIdentifiant;
            if (nextPinOrPass && nextPinOrPass !== getHunterPin(s.hunters[idx])) {
                s.hunters[idx].password = nextPinOrPass;
                if (/^\d{4,10}$/.test(nextPinOrPass)) s.hunters[idx].pin = nextPinOrPass;
            }
            const newFull = hn(s.hunters[idx]);
            if (prevFull && newFull && prevFull !== newFull && s.battues && typeof s.battues === 'object') {
                Object.values(s.battues).forEach(dayRec => {
                    if (dayRec && dayRec.sessions && typeof dayRec.sessions === 'object') {
                        Object.values(dayRec.sessions).forEach(sessObj => {
                            if (sessObj && sessObj.chefBattue && stripAccents(sessObj.chefBattue) === stripAccents(prevFull)) {
                                sessObj.chefBattue = newFull;
                            }
                        });
                    }
                });
            }
            persistHunterSession(s.hunters[idx]);
            saveState();
            renderLoginSelect();
            renderAll();
            if ($('chief-acc-msg')) {
                $('chief-acc-msg').textContent = '✓ Informations d’identifiant mises à jour.';
            }
            if (nextPinOrPass && typeof V2 !== 'undefined' && V2.codePartout) V2.codePartout(nextPinOrPass); // v371 : le nouveau code PIN est aussi changé sur le serveur (connexion)
        }

        function resetHunterPrefs() {
            hunterPrefs = {
                theme: '',
                fontSize: '',
                compactCards: null,
                mapLayer: '',
                showAllZones: null,
                showMosset: null,
                autoFocusPost: false,
                soundNotif: true,
                vibrateNotif: true,
                meteoCompact: false,
                defaultStartTab: 'accueil'
            };
            try { localStorage.removeItem(HUNTER_PREFS_KEY); } catch (e) {}
            applyVisualPreferences();
            syncMapLayers();
            renderAll();
        }

