        function renderLoginSelect() {
            if ($('login-club')) $('login-club').textContent = s.name || accaDefaut();
            try {
                const remRaw = JSON.parse(localStorage.getItem('acca_mosset_remembered_id_v1') || 'null');
                const idInput = $('login-id');
                const badgeEl = $('remembered-id-badge');
                if (remRaw && (remRaw.login || remRaw.fullName)) {
                    const shownId = remRaw.login || remRaw.fullName || '';
                    if (idInput && !String(idInput.value || '').trim() && shownId) {
                        idInput.value = shownId;
                    }
                    const pinInput = $('login-pin');
                    if (pinInput && !String(pinInput.value || '').trim() && remRaw.pin) {
                        pinInput.value = String(remRaw.pin).trim();
                    }
                    if (badgeEl && shownId) {
                        const nm = String(remRaw.fullName || '').trim();
                        const lbl = (nm && stripAccents(nm) !== stripAccents(shownId)) ? (nm + ' · ' + shownId) : shownId;
                        badgeEl.textContent = '✓ ' + (remRaw.roleMode === 'chief' ? 'Chef mémorisé : ' : 'Mémorisé : ') + lbl;
                        badgeEl.classList.remove('hidden');
                    }
                    // v230 : le compte mémorisé (chef ou chasseur) est présélectionné à l'ouverture de l'écran de connexion
                    if (remRaw.roleMode === 'chief' && remRaw.login) window._preferredChiefLogin = String(remRaw.login);
                    if (!window._rememberedRoleApplied) {
                        window._rememberedRoleApplied = true;
                        if (remRaw.roleMode === 'chief' || remRaw.roleMode === 'hunter') {
                            setTimeout(() => { try { if (!forceWelcomeGate) return; /* v518 : déjà connecté, on ne touche pas à l'espace choisi */ setLoginRole(remRaw.roleMode); if (idInput && shownId) idInput.value = shownId; } catch (e) {} }, 0);
                        }
                    }
                } else if (badgeEl) {
                    badgeEl.classList.add('hidden');
                }
            } catch (e) {}
            const sel = $('login-hunter-sel');
            if (!sel) return;
            const cur = sel.value;
            const chosenComm = $('login-commune-sel')?.value || s.commune || MOSSET_COMMUNE_LABEL;
            const commHunters = (s.hunters || []).filter(h => {
                if (!h) return false;
                if (!h.commune) return true;
                return stripAccents(h.commune) === stripAccents(chosenComm) ||
                    (isMossetLabel(chosenComm) && isMossetLabel(h.commune));
            });
            const sorted = commHunters.slice().sort((a, b) =>
                (a.nom || '').localeCompare(b.nom || '', 'fr', { sensitivity: 'base' }) ||
                (a.prenom || '').localeCompare(b.prenom || '', 'fr', { sensitivity: 'base' })
            );
            sel.innerHTML = `<option value="">${sorted.length ? '— Sélectionner votre nom —' : '— Aucun chasseur sur cette commune —'}</option>` + sorted.map(h => {
                const lid = getHunterLoginId(h);
                const hasPin = Boolean(getHunterPin(h));
                return `<option value="${E(h.id)}">${E((h.nom || '').toUpperCase())} ${E(h.prenom || '')}${lid ? ' (' + E(lid) + ')' : ''}${hasPin ? ' · PIN' : ''}</option>`;
            }).join('');
            if (cur) sel.value = cur;
            const cSel = $('login-chief-sel');
            if (cSel) {
                const prevC = cSel.value;
                const deletedPresets = (s.deletedPresetChiefs && typeof s.deletedPresetChiefs === 'object') ? s.deletedPresetChiefs : {};
                const deletedChiefs = (s.deletedChiefAccounts && typeof s.deletedChiefAccounts === 'object') ? s.deletedChiefAccounts : {};
                const isDeletedChief = (idVal, lidVal) => {
                    const k1 = stripAccents(idVal || '');
                    const k2 = stripAccents(lidVal || '');
                    return Boolean((k1 && (deletedChiefs[k1] || deletedPresets[k1])) || (k2 && (deletedChiefs[k2] || deletedPresets[k2])));
                };
                const overrides = (s.chiefPresetOverrides && typeof s.chiefPresetOverrides === 'object') ? s.chiefPresetOverrides : {};
                const defaultPresets = isActiveCommuneNonMosset() ? [] : [
                    { origId: 'chef.mosset', label: 'Chef de battue', id: 'chef.mosset' },
                    { origId: 'remi.jacoby', label: 'Rémy JACOBI', id: 'remi.jacoby' },
                    { origId: 'damien.jacoby', label: 'Damien JACOBI', id: 'damien.jacoby' }
                ].filter(p => !isDeletedChief(p.origId, p.id));

                const createdChiefs = (s.hunters || []).filter(h => h && stripAccents(h.role || '').includes('chef') && (vraieFiche(h) || !isDeletedChief(h.id, getHunterLoginId(h))));
                const seenKeys = new Set();
                const items = [];

                defaultPresets.forEach(p => {
                    const ov = overrides[p.origId] || {};
                    const effName = `${ov.prenom || ''} ${ov.nom || ''}`.trim() || p.label;
                    const effId = (ov.identifiant || p.id).trim();
                    const k = stripAccents(p.origId);
                    if (!seenKeys.has(k)) {
                        seenKeys.add(k);
                        items.push({ key: k, value: effId, text: `${effName} — ${effId}` });
                    }
                });

                createdChiefs.forEach(h => {
                    const effId = getHunterLoginId(h) || String(h.id);
                    const k = stripAccents(effId);
                    const effName = hn(h) || effId;
                    if (!seenKeys.has(k)) {
                        seenKeys.add(k);
                        items.push({ key: k, value: effId, text: `${effName} — ${effId}` });
                    }
                });

                const latestChiefItem = items.length ? items[items.length - 1] : null;
                cSel.innerHTML = `<option value="">— Choisir un compte Chef de battue —</option>` +
                    items.map(it => `<option data-chief-key="${E(it.key)}" value="${E(it.value)}">${E(it.text)}</option>`).join('');
                if (window._preferredChiefLogin && Array.from(cSel.options).some(o => stripAccents(o.value) === stripAccents(window._preferredChiefLogin))) {
                    const matchedOpt = Array.from(cSel.options).find(o => stripAccents(o.value) === stripAccents(window._preferredChiefLogin));
                    cSel.value = matchedOpt.value;
                    if ($('login-id')) $('login-id').value = matchedOpt.value;
                } else if (prevC && Array.from(cSel.options).some(o => o.value === prevC)) {
                    cSel.value = prevC;
                } else if (latestChiefItem && !prevC) {
                    cSel.value = latestChiefItem.value;
                }
            }
            refreshBiometricButtonVisibility();
        }

        function onSelectLoginHunter() {
            const hid = $('login-hunter-sel')?.value || '';
            const h = (s.hunters || []).find(x => String(x.id) === String(hid));
            if (h) {
                $('login-id').value = getHunterLoginId(h) || `${(h.prenom || '').toLowerCase()}.${(h.nom || '').toLowerCase()}`.replace(/\s+/g, '');
            }
            $('login-err').textContent = '';
            refreshBiometricButtonVisibility();
        }

        function appendPin(d) {
            const inp = $('login-pin');
            if (inp && inp.value.length < 10) inp.value += d;
            $('login-err').textContent = '';
        }

        function backspacePin() {
            const inp = $('login-pin');
            if (inp) inp.value = inp.value.slice(0, -1);
            $('login-err').textContent = '';
        }

        function clearPin() {
            const inp = $('login-pin');
            if (inp) inp.value = '';
            $('login-err').textContent = '';
        }

        function setLoginRole(mode) {
            activeRoleMode = (mode === 'chief') ? 'chief' : 'hunter';
            $('role-btn-hunter')?.classList.toggle('active', activeRoleMode === 'hunter');
            $('role-btn-chief')?.classList.toggle('active', activeRoleMode === 'chief');
            $('hunter-login-fields')?.classList.toggle('hidden', activeRoleMode !== 'hunter');
            $('chief-login-fields')?.classList.toggle('hidden', activeRoleMode !== 'chief');
            if (activeRoleMode === 'chief') {
                const cSel = $('login-chief-sel');
                if ($('login-id')) $('login-id').value = (cSel && cSel.value) || '';
            } else {
                onSelectLoginHunter();
            }
            if ($('login-err')) $('login-err').textContent = '';
        }


        function isChiefAuthenticated() {
            if (typeof forceWelcomeGate !== 'undefined' && forceWelcomeGate) return false;
            return activeRoleMode === 'chief' && Boolean(loggedHunterId || loggedHunterLogin);
        }

        function setAuthScreenTab(which) {
            const isSignup = which === 'signup';
            $('auth-tab-login')?.classList.toggle('active', !isSignup);
            $('auth-tab-signup')?.classList.toggle('active', isSignup);
            $('auth-panel-login')?.classList.toggle('hidden', isSignup);
            $('auth-panel-signup')?.classList.toggle('hidden', !isSignup);
            if ($('login-err')) $('login-err').textContent = '';
            if ($('reg-err')) $('reg-err').textContent = '';
        }

        function onRegDeptChange() {
            /* v532 : changer de département ne touche à aucune équipe, on attend le choix de la commune */
            const dVal = $('reg-dept')?.value; populateCommuneSelects(Object.keys(DEPS).find(k => DEPS[k].lab === dVal));
        }

        function getEffectiveRegCommune() {
            const rSel = $('reg-commune');
            const rawSel = rSel ? rSel.value : 'Mosset (66500)';
            if (rawSel === '__custom__') {
                const customTxt = ($('reg-custom-commune-in')?.value || '').trim();
                return customTxt || 'Nouvelle Commune';
            }
            return rawSel || communeDefaut();
        }

        function onRegCustomCommuneInput(val) {
            const txt = String(val || '').trim();
            if (!txt) return;
            s.commune = txt;
            s.weatherCityLabel = txt;
            s.name = (typeof ACTIVE_TEAM !== 'undefined' && ACTIVE_TEAM) ? accaDefaut() : isMossetLabel(txt) ? 'ACCA MOSSET' : `ACCA ${txt.split(' (')[0].toUpperCase()}`;
            if ($('ttl')) $('ttl').textContent = getHeaderCommuneName().toUpperCase();
            if ($('login-club')) $('login-club').textContent = s.name;
        }

        function onRegCommuneChange() {
            if (!$('reg-commune')?.value || switchCommuneRoot($('reg-commune')?.value, 'signup')) return;
            const rSel = $('reg-commune');
            const rawSel = rSel ? rSel.value : 'Mosset (66500)';
            if (rawSel === '__custom__') {
                if ($('reg-custom-commune-in')) {
                    $('reg-custom-commune-in').classList.remove('hidden');
                    setTimeout(() => $('reg-custom-commune-in').focus(), 20);
                }
                return;
            }
            if ($('reg-custom-commune-in')) $('reg-custom-commune-in').classList.add('hidden');
            const cVal = rawSel || communeDefaut();
            switchActiveCommune(cVal, null);
            saveState();
            if ($('ttl')) $('ttl').textContent = getHeaderCommuneName().toUpperCase();
            if ($('login-club')) $('login-club').textContent = s.name;
            syncMapLayers();
        }

        function handleUserSignup(e) {
            e.preventDefault();
            if (communeAChoisir()) { if ($('reg-err')) $('reg-err').textContent = 'Choisis d’abord ta commune.'; return; }
            const dept = $('reg-dept')?.value || DEP.lab;
            const commune = getEffectiveRegCommune();
            const lSel = $('login-commune-sel');
            if (lSel) {
                ensureCommuneOptionExists(lSel, commune);
                lSel.value = commune;
            }
            s.departement = dept;
            s.commune = commune;
            s.weatherCityLabel = commune;
            s.name = (typeof ACTIVE_TEAM !== 'undefined' && ACTIVE_TEAM) ? accaDefaut() : isMossetLabel(commune) ? 'ACCA MOSSET' : `ACCA ${commune.split(' (')[0].toUpperCase()}`;
            const role = $('reg-role')?.value || 'Chasseur';
            const prenom = ($('reg-pre')?.value || '').trim();
            const nom = ($('reg-nom')?.value || '').trim().toUpperCase();
            const email = ($('reg-email')?.value || '').trim().toLowerCase();
            const password = ($('reg-pass')?.value || '').trim();
            const telephone = ($('reg-tel')?.value || '').trim();
            const errEl = $('reg-err');

            if (!prenom || !nom || !email || !/^\d{4,8}$/.test(password)) {
                if (errEl) errEl.textContent = 'Renseignez prénom, nom, adresse mail et un code PIN de 4 à 8 chiffres.';
                return;
            }

            const baseLogin = `${stripAccents(prenom)}.${stripAccents(nom)}`.replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || ('membre.' + Date.now());
            const generatedCode = String(Math.floor(1000 + Math.random() * 9000));
            const isVirginNewChief = role === 'Chef de battue' && !isMossetLabel(commune) && !(s.hunters || []).length; // v242 : jamais d'effacement d'une commune qui a déjà des chasseurs

            if (isVirginNewChief) {
                const shortV = commune.split(' (')[0].trim() || 'Nouvelle Commune';
                s = {
                    ...s,
                    name: `ACCA ${shortV.toUpperCase()}`,
                    departement: dept,
                    commune,
                    weatherCityLabel: commune,
                    mossetPts: [],
                    zones: [],
                    postes: [],
                    hunters: [],
                    battues: {},
                    tags: [],
                    kills: [],
                    hunterAlerts: [],
                    hunterNotifications: {},
                    boarSeasonTotal: 0,
                    deletedPresetChiefs: {
                        'chef.mosset': true,
                        'remi.jacoby': true,
                        'damien.jacoby': true
                    },
                    deletedChiefAccounts: {
                        'chef.mosset': true,
                        'remi.jacoby': true,
                        'damien.jacoby': true
                    }
                };
            } else if (!isMossetLabel(commune)) {
                s.deletedPresetChiefs = {
                    ...(s.deletedPresetChiefs && typeof s.deletedPresetChiefs === 'object' ? s.deletedPresetChiefs : {}),
                    'chef.mosset': true,
                    'remi.jacoby': true,
                    'damien.jacoby': true
                };
                s.deletedChiefAccounts = {
                    ...(s.deletedChiefAccounts && typeof s.deletedChiefAccounts === 'object' ? s.deletedChiefAccounts : {}),
                    'chef.mosset': true,
                    'remi.jacoby': true,
                    'damien.jacoby': true
                };
            }

            if (!Array.isArray(s.hunters)) s.hunters = [];
            const existing = s.hunters.find(h => stripAccents(h.email || '') === stripAccents(email));
            let accountObj;
            if (existing) {
                existing.prenom = prenom;
                existing.nom = nom;
                existing.email = email;
                existing.password = password;
                existing.pin = generatedCode;
                existing.role = role;
                existing.commune = commune;
                if (telephone) existing.telephone = telephone;
                existing.present = true;
                accountObj = existing;
            } else {
                accountObj = {
                    id: 'u_' + Date.now(),
                    prenom,
                    nom,
                    email,
                    identifiant: baseLogin,
                    password,
                    pin: generatedCode,
                    role,
                    departement: dept,
                    commune,
                    telephone,
                    present: true,
                    presentByDate: { [D]: true }
                };
                s.hunters.push(accountObj);
            }
            snapshotCurrentCommuneToVault();

            saveState();
            renderLoginSelect();
            persistHunterSession(accountObj, role === 'Chef de battue' ? 'chief' : 'hunter'); // v278 : le premier chef reste bien en mode chef après rechargement
            forceWelcomeGate = false;

            if (role === 'Chef de battue') {
                activeRoleMode = 'chief';
                updateLoginVisibility();
                go('accueil');
            } else {
                activeRoleMode = 'hunter';
                updateLoginVisibility();
                go('accueil');
            }
        }


        function getDefaultSmsInviteTemplate() {
            return 'Bonjour {prenom}, voici votre accès pour {association} : Identifiant {identifiant} · Code {code}{lien_bloc}';
        }

        function getAppPublicUrl() {
            let base = String(s.appUrl || '').trim();
            if (!base && typeof window !== 'undefined' && window.location && /^https?:/i.test(window.location.href)) {
                base = window.location.href.split('#')[0];
            }
            if (!base) return '';
            base = base.split('#')[0];
            return `${base}#login`;
        }

        function buildHunterSmsMessage(h, codeOverride = '') {
            const code = String(codeOverride || getHunterPin(h) || '').trim();
            const login = getHunterLoginId(h) || `${stripAccents(h?.prenom || '')}.${stripAccents(h?.nom || '')}`;
            const appUrl = getAppPublicUrl();
            const tpl = String(s.smsInviteTemplate || '').trim() || getDefaultSmsInviteTemplate();
            const lienBloc = appUrl ? ` · Lien : ${appUrl}` : '';
            return tpl
                .replace(/\{prenom\}/gi, String(h?.prenom || '').trim())
                .replace(/\{nom\}/gi, String(h?.nom || '').trim())
                .replace(/\{identifiant\}/gi, login)
                .replace(/\{code\}/gi, code)
                .replace(/\{association\}/gi, String(s.name || accaDefaut()).trim())
                .replace(/\{url\}|\{lien\}/gi, appUrl)
                .replace(/\{lien_bloc\}/gi, lienBloc)
                .trim();
        }

        function sendHunterCodeBySms(hid) {
            const h = (s.hunters || []).find(x => String(x.id) === String(hid));
            if (!h) return;
            const rawPhone = String(h.telephone || '').trim();
            const phone = rawPhone.replace(/[^+\d]/g, '');
            if (!phone) {
                alert('Ajoutez d’abord un numéro de téléphone pour ce chasseur.');
                return;
            }
            let code = getHunterPin(h);
            if (!code && V2.codesAbsents && V2.codesAbsents()) { V2.codesLire(true); alert('Le code de ce chasseur n’est pas encore chargé : réessaie dans quelques secondes, avec du réseau.'); return; } /* v517 : ne jamais lui fabriquer un autre code */
            if (!code) {
                code = String(Math.floor(1000 + Math.random() * 9000));
                h.pin = code;
                saveState();
            }
            const msg = buildHunterSmsMessage(h, code);
            const sep = (typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/i.test(navigator.userAgent || ''))) ? '&' : '?';
            window.location.href = `sms:${encodeURIComponent(phone)}${sep}body=${encodeURIComponent(msg)}`;
        }


        // === RÉCUPÉRATION INDIVIDUELLE VERROUILLÉE PAR IDENTIFIANT + TÉLÉPHONE ===
        function openForgotPasswordModal(forceRole = '') {
            const rawId = ($('login-id')?.value || '').trim();
            const selHunterId = ($('login-hunter-sel')?.value || '').trim();
            const selChiefId = ($('login-chief-sel')?.value || '').trim();
            const effRole = forceRole || activeRoleMode || 'hunter';
            const prefill = rawId || (effRole === 'chief' ? selChiefId : '') || '';
            const preHunter = selHunterId ? (s.hunters || []).find(h => String(h.id) === selHunterId) : null;
            const initialLoginId = prefill || (preHunter ? (getHunterLoginId(preHunter) || hn(preHunter)) : '');

            const modalEl = $('modal');
            const mcEl = $('mc');
            if (!modalEl || !mcEl) return;

            mcEl.className = 'bg-white w-full max-w-md overflow-y-auto p-4 space-y-2 rounded-3xl shadow-2xl';
            mcEl.style.maxHeight = '88dvh';

            if (!initialLoginId) {
                mcEl.innerHTML = `
                    <div class="flex items-start justify-between gap-2 pb-2 border-b border-[#d9d1c1]">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#b85d19]">Identification requise</div>
                            <h3 class="font-display font-extrabold text-base text-[#13251e]">🔑 Mot de passe ou PIN oublié</h3>
                        </div>
                        <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">✕</button>
                    </div>
                    <div class="space-y-2.5 pt-2 text-xs">
                        <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[#9a470e] font-bold">
                            Saisissez d’abord votre <b>identifiant</b> sur l’écran de connexion avant de demander un nouveau mot de passe / code PIN.
                        </div>
                        <button type="button" onclick="closeModal()" class="btn w-full py-2.5 text-xs">Retour à la connexion</button>
                    </div>
                `;
                modalEl.classList.remove('hidden');
                return;
            }

            mcEl.innerHTML = `
                <div class="flex items-start justify-between gap-2 pb-2 border-b border-[#d9d1c1]">
                    <div>
                        <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#b85d19]">Vérification individuelle</div>
                        <h3 class="font-display font-extrabold text-base text-[#13251e]">🔑 Mot de passe ou PIN oublié</h3>
                    </div>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">✕</button>
                </div>
                <form onsubmit="submitForgotPasswordReset(event)" class="space-y-2.5 pt-2 text-xs">
                    <div>
                        <label>Identifiant verrouillé (votre compte uniquement)</label>
                        <input id="fp-login-locked" type="text" readonly class="in text-xs font-extrabold bg-[#f4f0e6] text-[#153b2e]" value="${E(initialLoginId)}">
                    </div>
                    <div id="fp-email-wrap">
                        <label>Votre adresse e-mail (celle enregistrée par le chef)</label>
                        <input id="fp-email-verify" type="email" required class="in text-xs" placeholder="prenom.nom@exemple.fr" autocomplete="email">
                    </div>
                    <div class="text-[11px] text-slate-500 leading-snug">Le nouveau code est envoyé uniquement à l’adresse e-mail enregistrée pour ce compte (pensez à regarder les courriers indésirables). Il n’est jamais affiché ici. Pas d’adresse enregistrée ? Demandez au chef de battue.</div>
                    <div id="fp-err" class="text-xs font-extrabold text-[#b91c1c] min-h-[16px]"></div>
                    <button type="submit" class="btn btn-accent w-full py-2.5 text-xs">✨ Recevoir mon nouveau code</button>
                </form>
            `;
            modalEl.classList.remove('hidden');
        }

        function resolveStrictAccountForLoginId(loginQuery, targetRole = '') {
            const q = stripAccents(loginQuery);
            if (!q) return { error: 'Identifiant manquant.' };
            if (!Array.isArray(s.hunters)) s.hunters = [];

            const matches = s.hunters.filter(h => {
                if (!h) return false;
                const lid = stripAccents(getHunterLoginId(h));
                const rawIdent = stripAccents(h.identifiant || '');
                const full = stripAccents(hn(h));
                const slugFull = full.replace(/\s+/g, '.');
                return lid === q || rawIdent === q || full === q || slugFull === q;
            });

            if (matches.length > 1) {
                return { error: 'Plusieurs fiches correspondent à cet identifiant.' };
            }
            if (matches.length === 1) {
                return { account: matches[0] };
            }

            return { error: 'Identifiant introuvable.' };
        }




        // v238 : le serveur génère le code et l'envoie par SMS / e-mail (le code n'est plus jamais affiché à l'écran)
        async function submitForgotPasswordReset(e) {
            e.preventDefault();
            const lockedId = ($('fp-login-locked')?.value || $('login-id')?.value || '').trim();
            const email = ($('fp-email-verify')?.value || '').trim();
            const channel = 'email';
            const errEl = $('fp-err'); if (errEl) errEl.textContent = '';
            const resLookup = resolveStrictAccountForLoginId(lockedId, activeRoleMode || 'hunter');
            if (!resLookup || !resLookup.account) { if (errEl) errEl.textContent = (resLookup && resLookup.error) || 'Identifiant introuvable.'; return; }
            const acc = resLookup.account;
            if (channel === 'email' && !email) { if (errEl) errEl.textContent = 'Saisissez votre adresse e-mail.'; return; }
            const btn = e.target && e.target.querySelector('button[type="submit"]'); if (btn) { btn.disabled = true; btn.textContent = 'Envoi en cours…'; }
            const back = () => { if (btn) { btn.disabled = false; btn.textContent = '✨ Recevoir mon nouveau code'; } };
            let r, j = {};
            try {
                r = await fetch(V2.WORKER_URL + '/reset', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ root: ROOT_NAME, id: String(acc.id), login: getHunterLoginId(acc) || lockedId, email, channel }) });
                j = await r.json().catch(() => ({}));
            } catch (err) { back(); if (errEl) errEl.textContent = 'Pas de réseau : réessayez dans un instant.'; return; }
            if (!r.ok || !j.ok) {
                back();
                const m = { 403: 'Cette adresse e-mail ne correspond pas à ce compte.', 404: 'Compte introuvable sur le serveur. Demandez au chef de battue.', 422: 'Aucune adresse e-mail enregistrée sur ce compte : demandez au chef de battue de l’ajouter.', 429: j.wait ? 'Patientez ' + j.wait + ' s avant de redemander un code.' : 'Trop de demandes aujourd’hui. Demandez au chef de battue.', 502: 'L’envoi a échoué (votre ancien code reste valable). Réessayez plus tard.', 503: 'L’envoi de codes n’est pas encore activé. Demandez au chef de battue.' };
                if (errEl) errEl.textContent = m[r.status] || 'Ça n’a pas marché : vérifie le réseau et réessaie plus tard.';
                return;
            }
            try { if (typeof syncNow === 'function') syncNow(); } catch (err) {}
            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2 pb-2 border-b border-[#d9d1c1]">
                    <div><div class="text-[10px] font-extrabold uppercase tracking-wider text-[#153b2e]">Code envoyé</div>
                    <h3 class="font-display font-extrabold text-base text-[#13251e]">✓ Vérifiez votre boîte mail</h3></div>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">✕</button>
                </div>
                <div class="space-y-2.5 pt-2 text-xs">
                    <div class="sheet-alt space-y-1"><div>Un nouveau code vient d’être envoyé à <b>${E(j.dest || '')}</b>.</div>
                    <div class="text-slate-600">Attendez quelques instants qu’il arrive (regardez aussi les courriers indésirables), puis saisissez-le sur l’écran de connexion avec votre identifiant.</div></div>
                    <button type="button" onclick="closeModal()" class="btn btn-accent w-full py-2.5 text-xs">Retour à la connexion</button>
                </div>`;
        }

        // (ancienne version, conservée inutilisée)

        function handleLogin(e) {
            e.preventDefault();
            const rawId = $('login-id').value.trim();
            const selId = '';
            const pin = $('login-pin').value.trim();
            const errEl = $('login-err');

            if (activeRoleMode === 'chief') {
                const normId = stripAccents(rawId);
                const matchedHunter = (s.hunters || []).find(h => {
                    if (!h) return false;
                    const lid = stripAccents(getHunterLoginId(h));
                    const rawIdent = stripAccents(h.identifiant || '');
                    const em = stripAccents(h.email || '');
                    const full = stripAccents(hn(h));
                    const slugFull = full.replace(/\s+/g, '.');
                    return Boolean(normId && (
                        lid === normId ||
                        rawIdent === normId ||
                        em === normId ||
                        full === normId ||
                        slugFull === normId
                    ));
                });
                if (!matchedHunter) {
                    errEl.textContent = 'Compte Chef de battue introuvable. Créez votre compte ou vérifiez votre identifiant.';
                    return;
                }
                const hPin = getHunterPin(matchedHunter);
                const hPass = String(matchedHunter.password || '').trim();
                if (!hPin && !hPass) { // v263 : jamais d'accès chef sans code
                    errEl.textContent = 'Ce compte chef n’a pas de code. Demandez à un autre chef de lui en donner un.';
                    return;
                }
                const validPinOrPass = ((hPin && pin === hPin) || (hPass && pin === hPass));
                if (!validPinOrPass) {
                    errEl.textContent = 'Code PIN ou mot de passe incorrect pour ce compte.';
                    return;
                }
                // v261 : une personne inscrite elle-même et acceptée comme chasseur ne peut pas passer par l'onglet « Chef de battue »
                if (String(matchedHunter.id).startsWith('u_') && !stripAccents(matchedHunter.role || '').includes('chef')) {
                    errEl.textContent = 'Ce compte est un compte chasseur. Choisissez « Chasseur » ci-dessus.';
                    return;
                }
                activeRoleMode = 'chief';
                persistHunterSession(matchedHunter, 'chief');
                forceWelcomeGate = false;
                errEl.textContent = '';
                $('login-pin').value = '';
                updateLoginVisibility();
                go('accueil');
                if (typeof forceSyncFromServer === 'function') forceSyncFromServer();
                return;
            }

            let candidates = [];
            if (selId) {
                const bySel = (s.hunters || []).find(h => String(h.id) === selId);
                if (bySel) candidates = [bySel];
            }
            if (!candidates.length && rawId) {
                candidates = getHunterCandidatesForId(rawId);
            }

            if (!candidates.length) {
                errEl.textContent = 'Identifiant ou chasseur introuvable.';
                return;
            }

            let pool = candidates;
            if (!pool.length && rawId) {
                const q = stripAccents(rawId);
                pool = (s.hunters || []).filter(h => stripAccents(h.email || '') === q);
            }
            const matched = pool.find(h => {
                const hPin = getHunterPin(h);
                const hPass = String(h.password || '').trim();
                if (!pin) return !hPin && !hPass;
                return (hPin && hPin === pin) || (hPass && hPass === pin);
            });

            if (!matched) {
                errEl.textContent = 'Code PIN incorrect pour cet identifiant.';
                return;
            }

            activeRoleMode = 'hunter';
            persistHunterSession(matched, 'hunter');
            forceWelcomeGate = false;

            errEl.textContent = '';
            $('login-pin').value = '';
            updateLoginVisibility();
            go('accueil');
            if (typeof forceSyncFromServer === 'function') forceSyncFromServer();
            if (map) setTimeout(() => map.invalidateSize(), 120);
        }


        function deleteCurrentAccountWithConfirm() {
            const me = getCurrentHunter();
            const isChief = isChiefAuthenticated();
            const label = me ? (hn(me) || getHunterLoginId(me) || 'ce compte') : (loggedHunterLogin || 'ce compte');
            const loginInfo = me ? (getHunterLoginId(me) || '') : (loggedHunterLogin || '');
            const communeInfo = String(s.commune || s.weatherCityLabel || s.name || '').trim();
            const firstOk = confirm(
                `⚠️ SUPPRESSION DÉFINITIVE DE COMPTE\n\n` +
                `Compte : ${label}${loginInfo ? ` (${loginInfo})` : ''}\n` +
                `${communeInfo ? `Commune : ${communeInfo}\n` : ''}` +
                `Rôle : ${isChief ? 'Chef de battue' : 'Chasseur'}\n\n` +
                `Cette action est IRRÉVERSIBLE : votre compte, vos affectations et vos accès enregistrés seront effacés.\n\n` +
                `Souhaitez-vous vraiment continuer ?`
            );
            if (!firstOk) return;

            const typed = prompt(
                `Confirmation de sécurité pour supprimer le compte « ${label} » :\n` +
                `Écrivez SUPPRIMER en majuscules pour valider la suppression définitive.`
            );
            if (String(typed || '').trim() !== 'SUPPRIMER') {
                alert('Suppression annulée : vous devez saisir exactement SUPPRIMER pour confirmer.');
                return;
            }

            const targetId = me ? String(me.id) : String(loggedHunterId || '');
            const targetLogin = stripAccents(me ? (getHunterLoginId(me) || '') : (loggedHunterLogin || ''));

            if (Array.isArray(s.hunters)) {
                s.hunters = s.hunters.filter(h => {
                    if (!h) return false;
                    const sameId = targetId && String(h.id) === targetId;
                    const sameLogin = targetLogin && stripAccents(getHunterLoginId(h)) === targetLogin;
                    return !(sameId || sameLogin);
                });
            }

            if (Array.isArray(s.admins)) {
                s.admins = s.admins.filter(a => {
                    if (!a) return false;
                    const sameId = targetId && String(a.id) === targetId;
                    const sameLogin = targetLogin && stripAccents(a.identifiant || a.email || '') === targetLogin;
                    return !(sameId || sameLogin);
                });
            }

            if (s.battues && typeof s.battues === 'object') {
                Object.values(s.battues).forEach(dayRec => {
                    if (!dayRec || !dayRec.sessions || typeof dayRec.sessions !== 'object') return;
                    Object.values(dayRec.sessions).forEach(sessObj => {
                        if (!sessObj) return;
                        if (sessObj.as && typeof sessObj.as === 'object' && targetId) {
                            for (const k in sessObj.as) {
                                if (String(sessObj.as[k]) === targetId) delete sessObj.as[k];
                            }
                        }
                        if (Array.isArray(sessObj.trackers) && targetId) {
                            sessObj.trackers = sessObj.trackers.filter(tr => String(tr.hunterId) !== targetId);
                        }
                    });
                });
            }

            if (targetId || targetLogin) {
                if (!s.deletedChiefAccounts || typeof s.deletedChiefAccounts !== 'object') s.deletedChiefAccounts = {};
                if (targetId) s.deletedChiefAccounts[stripAccents(targetId)] = true;
                if (targetLogin) s.deletedChiefAccounts[targetLogin] = true;
            }

            try {
                const bioRaw = JSON.parse(localStorage.getItem(BIOMETRIC_CREDS_KEY) || '{}');
                if (bioRaw && typeof bioRaw === 'object') {
                    if (targetId && bioRaw[targetId]) delete bioRaw[targetId];
                    localStorage.setItem(BIOMETRIC_CREDS_KEY, JSON.stringify(bioRaw));
                }
            } catch (e) {}

            if (typeof snapshotCurrentCommuneToVault === 'function') {
                snapshotCurrentCommuneToVault(false);
            }
            saveState({ immediate: true });
            logoutHunter();
            if (isChief) {
                setLoginRole('chief');
            }
        }

        function logoutHunter() {
            forceWelcomeGate = true;
            activeRoleMode = 'hunter';
            tab = 'accueil';
            loggedHunterId = '';
            loggedHunterLogin = '';
            loggedHunterName = '';
            permitPhotoDraft = '';
            assuranceDocDraft = null;
            validationDocDraft = null;
            try {
                localStorage.removeItem(SESSION_HUNTER_KEY);
                sessionStorage.removeItem(SESSION_HUNTER_KEY);
                // v230 : une déconnexion volontaire doit tenir après rechargement (copies de secours de la session effacées aussi)
                localStorage.removeItem('acca_mosset_android_last_user_v1');
                document.cookie = 'acca_mosset_sess=; max-age=0; path=/; SameSite=Lax';
                if (typeof window !== 'undefined' && typeof window.name === 'string') window.name = window.name.replace(/ACCA_MOSSET_SESS:\{.*?\}(\||$)/g, '');
                const did = getOrCreateDeviceId();
                if (did && fbRef && typeof fbRef.child === 'function') fbRef.child('deviceSessions').child(String(did)).remove().catch(() => {});
                const rem = JSON.parse(localStorage.getItem('acca_mosset_remembered_id_v1') || 'null');
                if (rem) { rem.autoEnter = false; localStorage.setItem('acca_mosset_remembered_id_v1', JSON.stringify(rem)); }
            } catch (e) {}
            $('login-pin').value = '';
            $('login-err').textContent = '';
            renderLoginSelect();
            updateLoginVisibility();
        }

        let forceWelcomeGate = !(loggedHunterId || loggedHunterLogin || loggedHunterName);

        let _autoEnterAttempted = false;
        function attemptAutoEnterFromRemembered() {
            if (_autoEnterAttempted || forceWelcomeGate) return false;
            try {
                const remRaw = JSON.parse(localStorage.getItem('acca_mosset_remembered_id_v1') || 'null');
                if (!remRaw || remRaw.autoEnter === false) return false;
                const remId = String(remRaw.login || remRaw.fullName || '').trim();
                const remPin = String(remRaw.pin || '').trim();
                const remHid = String(remRaw.hunterId || '').trim();
                const remRole = (remRaw.roleMode === 'chief' || remRaw.roleMode === 'hunter') ? remRaw.roleMode : activeRoleMode;
                if (!remId && !remHid) return false;

                let matched = null;
                if (remHid) {
                    matched = (s.hunters || []).find(h => h && String(h.id) === remHid) || null;
                }
                if (!matched && remId) {
                    const normId = stripAccents(remId);
                    matched = (s.hunters || []).find(h => {
                        if (!h) return false;
                        const lid = stripAccents(getHunterLoginId(h));
                        const rawIdent = stripAccents(h.identifiant || '');
                        const em = stripAccents(h.email || '');
                        const full = stripAccents(hn(h));
                        return lid === normId || rawIdent === normId || em === normId || full === normId;
                    }) || null;
                }
                if (matched) {
                    const hPin = getHunterPin(matched);
                    const hPass = String(matched.password || '').trim();
                    const pinOk = (!hPin && !hPass) || !remPin || (hPin && remPin === hPin) || (hPass && remPin === hPass);
                    if (pinOk) {
                        _autoEnterAttempted = true;
                        activeRoleMode = remRole;
                        loggedHunterId = String(matched.id);
                        loggedHunterLogin = stripAccents(getHunterLoginId(matched));
                        loggedHunterName = stripAccents(hn(matched));
                        forceWelcomeGate = false;
                        try {
                            const sessPayload = JSON.stringify({
                                root: ROOT_NAME,
                                deviceId: typeof getOrCreateDeviceId === 'function' ? getOrCreateDeviceId() : '',
                                hunterId: loggedHunterId,
                                login: loggedHunterLogin,
                                fullName: loggedHunterName,
                                roleMode: chosenRoleFallback(remRole),
                                commune: matched.commune || s.commune || MOSSET_COMMUNE_LABEL,
                                remembered: true,
                                updatedAt: Date.now()
                            });
                            localStorage.setItem(SESSION_HUNTER_KEY, sessPayload);
                            localStorage.setItem('acca_mosset_android_last_user_v1', sessPayload);
                            sessionStorage.setItem(SESSION_HUNTER_KEY, sessPayload);
                        } catch (e) {}
                        return true;
                    }
                }
            } catch (e) {}
            return false;
        }
        function chosenRoleFallback(r) {
            return (r === 'chief' || r === 'hunter') ? r : 'hunter';
        }

        function updateLoginVisibility() {
            let h = getCurrentHunter();
            let isChief = activeRoleMode === 'chief' && Boolean(loggedHunterId || loggedHunterLogin);
            if (!h && !isChief && !forceWelcomeGate) {
                if (attemptAutoEnterFromRemembered()) {
                    h = getCurrentHunter();
                    isChief = activeRoleMode === 'chief' && Boolean(loggedHunterId || loggedHunterLogin);
                }
            }
            if ((h || isChief) && !forceWelcomeGate) {
                if (!loggedHunterId && h) loggedHunterId = String(h.id);
            }
            const screen = $('login-screen');
            if (!screen) return;
            renderLoginSelect();
            if (forceWelcomeGate || (!h && !isChief)) {
                screen.classList.remove('hidden');
            } else {
                screen.classList.add('hidden');
            }
        }

