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
            const activeAlert = alerts.find(a => a && a.id && a.message && !dismissed.has(String(a.id)) && alertIsFresh(a) && !(a.by && String(a.by) === hid) && !['traque', 'fin'].includes(a.level) && !(a.level === 'stop' && V2.npAl && (V2.npAl() || {}).id !== a.id)) || null; /* v525 : traque et fin de traque sont écrites en haut de l'accueil ; un STOP TIR dépassé ne reste pas affiché */

            if (hero) {
                if (activeAlert) {
                    const metaParts = [
                        activeAlert.dateFr || '',
                        activeAlert.zone ? `Zone : ${activeAlert.zone}` : '',
                        activeAlert.sentAt ? `Envoyé à ${activeAlert.sentAt}` : ''
                    ].filter(Boolean);
                    $('collective-hero-meta').textContent = metaParts.join(' · ');
                    $('collective-hero-msg').textContent = activeAlert.message; const _ht = document.getElementById('collective-hero-tt'); if (_ht) _ht.textContent = activeAlert.level === 'stop' ? 'STOP TIR' : 'Message du chef de battue';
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

