// Carnet d’Or — partie 8/8 (08-confort). Découpé de index.html sans changement de code.

V2.teamChip = () => {
  const b = $('hdr-team'); if (!b) return; const m = V2.mes(), n = m ? m.equipes.length : 0, nom = V2.teamName(), logged = Boolean(loggedHunterId) && !forceWelcomeGate;
  const txt = nom ? (n > 1 ? nom + ' ▾' : nom) : (n > 1 ? 'Mes équipes ▾' : '');
  b.textContent = txt; b.classList.toggle('hidden', !(logged && txt));
};
V2.teamCard = () => {
  try {
    const me = getCurrentHunter(); if (!me) return '';
    const m = V2.mes(), n = m ? m.equipes.length : 0, chef = activeRoleMode === 'chief' && /chef/i.test(String(me.role || '')), nom = V2.teamName();
    return `<div class="sheet"><div class="font-display font-extrabold text-base text-[#13251e] mb-1">Mon équipe</div>
      <div class="text-xs text-slate-600 mb-2">${V2.esc(V2.communeName(ACTIVE_INSEE))} · <b>${V2.esc(nom || (V2.curE === 'e1' ? 'Équipe principale' : 'Équipe ' + V2.curE.slice(1)))}</b></div>
      ${chef || V2.adminOn ? `<label class="!mt-0">Nom de l’équipe</label><div class="flex gap-1.5"><input id="team-nom-in" type="text" maxlength="40" class="in text-xs flex-1" value="${V2.esc(nom)}" placeholder="Ex. Battue du Col"><button type="button" onclick="V2.teamRename()" class="btn text-xs py-1.5 px-3 shrink-0">Enregistrer</button></div><div id="team-nom-msg" class="text-[11px] font-bold mt-1 min-h-[14px]"></div>` : ''}
      <button type="button" onclick="V2.teamsOpen()" class="btn btn-soft w-full text-xs py-2 mt-1">${n > 1 ? 'Changer d’équipe (' + n + ')' : 'Mes équipes'}</button></div>` + V2.secuCard();
  } catch (e) { return ''; }
};
// v292 : état réel de la protection, affiché dans Réglages (lu dans la base, jamais affirmé à l'avance)
V2.secu = null;
V2.secuLoad = () => { try { db.ref('securite/ferme').once('value').then(x => { V2.secu = { ferme: Boolean(x.val()), at: Number(x.val()) || 0 }; }, () => {}); } catch (e) {} };
setTimeout(V2.secuLoad, 2500); setInterval(V2.secuLoad, 10 * 60000);
V2.secuCard = () => {
  const f = V2.secu && V2.secu.ferme, u = V2.fbUser && V2.fbUser();
  const ok = (txt) => `<div class="flex gap-2 items-start text-xs text-slate-700"><span style="color:#15803d;font-weight:800">✓</span><span>${txt}</span></div>`;
  const wait = (txt) => `<div class="flex gap-2 items-start text-xs text-slate-700"><span style="color:#b85d19;font-weight:800">…</span><span>${txt}</span></div>`;
  const nOk = 2 + (u ? 1 : 0) + (f ? 1 : 0), op = Boolean(window._secOpen);
  return `<div class="sheet"><button type="button" onclick="window._secOpen=!window._secOpen;renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Protection · ${nOk}/4 actives</div><div class="font-display font-extrabold text-base text-[#13251e]">🔒 Sécurité des données</div></div><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${op ? '▲ Fermer' : '▼ Voir'}</span></button>${op ? `<div class="space-y-1.5 pt-2 mt-2 border-t border-dashed border-[#d9d1c1]">
    ${ok('Mon Carnet d’Or (sorties, photos, papiers, traces) et les photos de tes documents sont chiffrés dans ton téléphone avant d’être copiés en ligne pour tes autres appareils : personne d’autre (ni le chef, ni l’administrateur) ne peut les lire. Seule exception, si tu rejoins un « Carnet commun » : le lot de bagues et, pour chaque bague utilisée, ton nom, la date et l’espèce sont partagés avec ses membres.')}
    ${ok('Codes PIN vérifiés par le serveur, essais limités (15 minutes d’attente après trop d’erreurs).')}
    ${u ? ok('Ce téléphone est reconnu par la base (accès réservé à vos équipes).') : wait('Ce téléphone n’est pas encore reconnu par la base : reconnectez-vous une fois avec votre code PIN.')}
    ${f ? ok('Base fermée : seuls les membres de chaque équipe peuvent lire ses données ; les codes ne sont plus dans les fiches.') : wait('Fermeture de la base en préparation : elle se fera quand tous les chasseurs auront la dernière version.')}
  </div>` : ''}</div>`;
};
V2.teamRename = async () => {
  const i = $('team-nom-in'), say = (x, ok) => { const e = $('team-nom-msg'); if (e) { e.textContent = x; e.style.color = ok ? '#15803d' : '#b91c1c'; } }, nom = String(i ? i.value : '').trim();
  if (!nom) return say('Saisissez un nom.');
  let m = V2.mes(); const admin = V2.adminOn && V2.adminSess ? V2.adminSess() : '';
  if (!admin && !(m && m.s)) {
    const me = getCurrentHunter(), code = window.prompt('Pour confirmer, tapez votre code PIN :'); if (!code) return;
    say('⏳ Vérification…'); const x = await V2.wcall('/login', { root: ROOT_NAME, login: String(me.email || getHunterLoginId(me) || ''), code: code.trim() }).catch(() => ({}));
    if (!x.ok) return say(x.status === 403 ? 'Code PIN incorrect.' : 'Serveur indisponible : réessayez plus tard.');
    m = V2.mesSave(x, true);
  }
  say('⏳ Enregistrement…');
  let x; try { x = await V2.wcall('/equipe-nom', admin ? { admin, root: ROOT_NAME, nom } : { s: m.s, root: ROOT_NAME, nom }); } catch (e) { return say('Pas de réseau : réessayez plus tard.'); }
  if (!x.ok) return say(x.error ? x.error.charAt(0).toUpperCase() + x.error.slice(1) + '.' : 'Serveur indisponible.');
  const c = V2.eqCache(), l = c[ACTIVE_INSEE] || []; const y = l.find(q => q.e === V2.curE); if (y) y.nom = x.nom; else l.push({ e: V2.curE, nom: x.nom }); c[ACTIVE_INSEE] = l; try { localStorage.setItem(V2.EQC_KEY, JSON.stringify(c)); } catch (e) {}
  const mm = V2.mes(); if (mm) { mm.equipes.forEach(q => { if (q.root === ROOT_NAME) q.nom = x.nom; }); try { localStorage.setItem(V2.MES_KEY, JSON.stringify(mm)); } catch (e) {} }
  V2.teamChip(); V2.teamSelPaint(); say('✓ Équipe renommée : ' + x.nom, true);
};
V2.codePartout = async code => {
  const m = V2.mes(); if (!m || !m.s || !/^\d{4,8}$/.test(String(code || ''))) return;
  try { const x = await V2.wcall('/code-partout', { s: m.s, code: String(code) }); if (x.ok && x.equipes > 1) V2.toast('✓ Nouveau code PIN valable dans vos ' + x.equipes + ' équipes'); } catch (e) {}
};
// connexion : avec une adresse mail, le serveur trouve toutes les équipes ; sinon connexion habituelle
(() => {
  const prev = handleLogin;
  handleLogin = function (e) {
    const id = String(($('login-id') && $('login-id').value) || '').trim(), pin = String(($('login-pin') && $('login-pin').value) || '').trim(), self = this, args = arguments;
    if (!/@/.test(id) || !pin) { const r = prev.apply(self, args); V2.silentLogin(id, pin); return r; }
    if (e && e.preventDefault) e.preventDefault();
    const err = $('login-err'); if (err) err.textContent = '⏳ Recherche de vos équipes…';
    const local = () => { if (err) err.textContent = ''; prev.apply(self, args); V2.silentLogin(id, pin); };
    V2.wcall('/login', { login: id, code: pin }).then(async x => {
      if (x.ok && Array.isArray(x.equipes) && x.equipes.length) {
        if (err) err.textContent = ''; V2.mesSave(x); if (V2.fbAuth) await V2.fbAuth(x.token); try { localStorage.setItem('acca_mes_equipes_maj', String(Date.now())); } catch (z) {}
        const ici = x.equipes.find(q => q.root === ROOT_NAME);
        if (x.equipes.length === 1) return V2.teamEnter(x.equipes[0]);
        if ($('login-pin')) $('login-pin').value = '';
        return V2.teamsOpen(true);
      }
      if (x.status === 403 || x.status === 429) { if (err) err.textContent = x.status === 429 ? 'Trop d’essais : attendez 15 minutes.' : 'Adresse mail ou code PIN incorrect.'; return; }
      local(); // serveur pas encore à jour ou injoignable : comme avant
    }, local);
  };
})();
// connexion habituelle réussie : on récupère aussi, sans rien demander, l'accès au serveur (renommer l'équipe, changer d'équipe)
V2.silentLogin = (id, pin) => {
  if (!id || !pin || stripAccents(id) === 'admin') return;
  setTimeout(() => {
    if (!loggedHunterId || forceWelcomeGate || V2.adminOn) return;
    V2.wcall('/login', { root: ROOT_NAME, login: id, code: pin }).then(async x => { if (x.ok && x.uid) { V2.mesSave(x, true); if (V2.fbAuth) await V2.fbAuth(x.token); V2.teamsRefresh(false); } }, () => {});
  }, 2500);
};
(() => { const out = logoutHunter; logoutHunter = function () { try { localStorage.removeItem(V2.MES_KEY); } catch (e) {} return out.apply(this, arguments); }; })();
// création d'une nouvelle équipe depuis « Créer un compte »
(() => {
  const prev = handleUserSignup;
  handleUserSignup = async function (e) {
    const v = i => String(($(i) && $(i).value) || '').trim(), say = x => { const el = $('reg-err'); if (el) el.textContent = x; }, self = this, args = arguments;
    const sel = $('reg-team-sel'), l = V2.eqCache()[ACTIVE_INSEE];
    const vierge = ACTIVE_INSEE !== MOSSET_INSEE && Array.isArray(l) && !l.length && v('reg-role') === 'Chef de battue'; // commune sans aucune équipe : le serveur crée la première
    if ((!sel || sel.value !== '__new__') && !vierge) return prev.apply(this, arguments);
    if (e && e.preventDefault) e.preventDefault();
    const cc = COMMUNES_66.find(c => c[0] === ACTIVE_INSEE);
    const q = { insee: ACTIVE_INSEE, equipe: (v('reg-team-new') || (vierge ? 'Équipe principale' : '')).slice(0, 40), prenom: v('reg-pre'), nom: v('reg-nom'), email: v('reg-email').toLowerCase(), telephone: v('reg-tel'), code: v('reg-pass'), commune: cc ? _communeLabel(cc) : '' };
    if (!q.equipe) return say('Donnez un nom à la nouvelle équipe.');
    if (!q.prenom || !q.nom || !q.email || !/^\d{4,8}$/.test(q.code)) return say('Renseignez prénom, nom, adresse mail et un code PIN de 4 à 8 chiffres.');
    const btn = e && e.target && e.target.querySelector && e.target.querySelector('button[type="submit"]'); if (btn) btn.disabled = true;
    say('⏳ Création de l’équipe…');
    let x; try { x = await V2.wcall('/equipe-creer', q); } catch (z) { x = { status: 0 }; }
    if (btn) btn.disabled = false;
    if (!x.ok && vierge && (x.status === 404 || x.status === 405 || x.status === 503)) { say(''); return prev.apply(self, args); } // serveur pas encore à jour : création comme avant
    if (!x.ok) return say(x.status === 0 ? 'Pas de réseau : réessayez.' : x.status === 404 || x.status === 405 ? 'Création d’équipe pas encore installée sur le serveur.' : (x.error ? x.error.charAt(0).toUpperCase() + x.error.slice(1) + (x.detail ? ' (' + x.detail + ')' : '') + '.' : 'Serveur indisponible.'));
    if (x.attente) { try { localStorage.setItem('acca_eq_attente_v1', JSON.stringify({ id: x.id, email: q.email, equipe: q.equipe, at: Date.now() })); } catch (z) {} say(''); V2.eqAttentePaint(true); return; } // v433 : validation par l'administrateur
    say(''); const old = V2.mes(); V2.mesSave({ uid: x.uid, s: x.s, equipes: (old && old.uid === x.uid ? old.equipes : []).concat(x.equipes) });
    const c = V2.eqCache(); (c[ACTIVE_INSEE] = c[ACTIVE_INSEE] || []).push({ e: x.e, nom: q.equipe }); try { localStorage.setItem(V2.EQC_KEY, JSON.stringify(c)); } catch (z) {}
    if (V2.fbAuth) await V2.fbAuth(x.token);
    V2.teamEnter(x.equipes[0]);
  };
})();
V2.teamSelPaint(); V2.teamChip();
V2.teamsFetch(ACTIVE_INSEE).then(V2.teamSelPaint, () => {});
setTimeout(() => { V2.teamChip(); const m = V2.mes(), t = Number(localStorage.getItem('acca_mes_equipes_maj')) || 0; if (m && m.s && Date.now() - t > 6 * 3600000 && navigator.onLine) V2.teamsRefresh(false); }, 3000);
setInterval(V2.teamChip, 4000);

/* v291 : Mon Carnet d'Or commun à toutes ses équipes, avec un filtre commune / équipe / tout */
V2.apKeyOf = hid => { const m = V2.mes(), eq = m && /^m_/.test(m.uid || '') && m.equipes.find(q => q.root === ROOT_NAME && String(q.id) === String(hid)); return eq ? 'perso|' + m.uid : ROOT_NAME + '|' + String(hid); };
(() => {
  const load = V2.apLoad;
  V2.apLoad = async () => {
    const me = getCurrentHunter(), key = me ? V2.apKeyOf(me.id) : '';
    if (key && key.startsWith('perso|') && key !== V2.ap.key) { // une seule fois par équipe : on reprend l'ancien carnet de cette équipe
      const old = ROOT_NAME + '|' + String(me.id), flag = 'acca_ap_mig|' + key + '|' + ROOT_NAME;
      try { if (!localStorage.getItem(flag)) {
        const [a, b, ga, gb, pa, pb] = await Promise.all([V2.apRead(key), V2.apRead(old), V2.apRead(key + '|bagues'), V2.apRead(old + '|bagues'), V2.apRead(key + '|papiers'), V2.apRead(old + '|papiers')]);
        const ids = new Set(a.map(x => x && x.id)), add = b.filter(x => x && !ids.has(x.id)).map(x => ({ ...x, root: x.root || ROOT_NAME }));
        if (add.length) await V2.apWrite(key, a.concat(add));
        const gi = new Set(ga.map(x => x && x.id)), gadd = gb.filter(x => x && !gi.has(x.id)); if (gadd.length) await V2.apWrite(key + '|bagues', ga.concat(gadd));
        if (!pa.length && pb.length) await V2.apWrite(key + '|papiers', pb);
        localStorage.setItem(flag, String(Date.now()));
      } } catch (e) {}
    }
    await load();
    V2.apAutresLoad();
  };
  const clean = V2.apClean;
  V2.apClean = x => { const c = clean(x); if (c) c.root = V2.okRoot(x && x.root) ? x.root : ROOT_NAME; return c; };
})();
V2.apFiltreGet = () => { try { return localStorage.getItem('acca_ap_filtre_v1') || 'tout'; } catch (e) { return 'tout'; } };
V2.apMatch = root => { const f = V2.apFiltreGet(); if (f === 'tout') return true; const r = root || ROOT_NAME; if (f.startsWith('c:')) return V2.rootTeam(r).insee === f.slice(2); if (f.startsWith('r:')) return r === f.slice(2); return true; };
V2.apVis = () => V2.ap.list.filter(x => V2.apMatch(x.root));
V2.apCur = () => V2.apVis().filter(x => V2.apSeason(x.date) === V2.apSeason(V2.apToday()));
V2.apAutres = {};
try { V2.apAutres = JSON.parse(localStorage.getItem('acca_ap_autres_v1') || '{}') || {}; } catch (e) {}
V2.apAutresLoad = async force => {
  const m = V2.mes(); if (!m || !m.equipes || m.equipes.length < 2 || !navigator.onLine) return;
  if (!force && Date.now() - (V2.apAutres._at || 0) < 10 * 60000 && V2.apAutres._uid === m.uid) return;
  const out = { _at: Date.now(), _uid: m.uid };
  await Promise.all(m.equipes.filter(q => q.root !== ROOT_NAME).map(async q => {
    try { const v = (await db.ref(q.root + '/kills').once('value')).val(), l = Array.isArray(v) ? v : Object.values(v || {}), nom = stripAccents(((q.prenom || '') + ' ' + (q.nomFam || '')).trim());
      out[q.root] = l.filter(k => k && typeof k === 'object' && (String(k.hunterId || '') === String(q.id) || (!k.hunterId && k.tireur && stripAccents(k.tireur) === nom))).slice(0, 300); } catch (e) { if (V2.apAutres[q.root]) out[q.root] = V2.apAutres[q.root]; }
  }));
  V2.apAutres = out; try { localStorage.setItem('acca_ap_autres_v1', JSON.stringify(out)); } catch (e) {}
  if (document.getElementById('v2-ap') && V2.apRedraw) V2.apRedraw(); V2.apHomePaint();
};
(() => {
  const ici = V2.apBattue;
  V2.apBattue = () => {
    const m = V2.mes(), mine = ici().map(k => ({ ...k, _root: ROOT_NAME })), autres = [];
    if (m && m.uid === V2.apAutres._uid) m.equipes.forEach(q => { if (q.root !== ROOT_NAME && Array.isArray(V2.apAutres[q.root])) V2.apAutres[q.root].forEach(k => autres.push({ ...k, _root: q.root })); });
    return mine.concat(autres).filter(k => V2.apMatch(k._root));
  };
})();
V2.apFiltreHtml = () => {
  const m = V2.mes(), roots = new Set([ROOT_NAME]); (m ? m.equipes : []).forEach(q => roots.add(q.root)); V2.ap.list.forEach(x => x.root && roots.add(x.root));
  if (roots.size < 2) return '';
  const l = [...roots].map(r => ({ r, ...V2.rootTeam(r) })), communes = [...new Set(l.map(x => x.insee))], f = V2.apFiltreGet();
  const o = (v, t) => `<option value="${V2.esc(v)}"${f === v ? ' selected' : ''}>${V2.esc(t)}</option>`;
  const teamTxt = x => { const q = m && m.equipes.find(y => y.root === x.r); const nom = (q && q.nom) || V2.teamName(x.insee, x.e); return V2.communeName(x.insee) + ' · ' + (nom || (x.e === 'e1' ? 'Équipe principale' : 'Équipe ' + x.e.slice(1))); };
  const opts = o('tout', 'Toutes mes communes') + (communes.length > 1 ? communes.map(i => o('c:' + i, V2.communeName(i) + ' (toutes les équipes)')).join('') : '') + l.map(x => o('r:' + x.r, teamTxt(x))).join('');
  return `<div style="margin-bottom:10px"><select onchange="V2.apFiltre(this.value)" aria-label="Afficher" style="width:100%;height:42px;border-radius:12px;border:1px solid #D9C9A0;background:#fff;padding:0 12px;font-weight:800;font-size:13.5px;color:#153b2e">${opts}</select></div>`;
};
V2.apFiltre = v => { try { localStorage.setItem('acca_ap_filtre_v1', v); } catch (e) {} if (V2.apRedraw) V2.apRedraw(); V2.apHomePaint(); };
/* v291 : accès à la base avec un jeton délivré par le serveur (prépare la fermeture de la base aux inconnus) */
V2.encKey = k => String(k).replace(/[.#$\/\[\]~\x00-\x1f\x7f]/g, c => '~' + c.charCodeAt(0) + '~');
V2.fbUser = () => { try { return firebase.auth ? firebase.auth().currentUser : null; } catch (e) { return null; } };
V2.fbAuth = async token => { if (!token) return false; try { if (!firebase.auth) return false; await Promise.race([firebase.auth().signInWithCustomToken(token), new Promise((_, no) => setTimeout(() => no(new Error('délai')), 7000))]); return true; } catch (e) { return false; } };
V2.authReady = new Promise(ok => { try { if (!firebase.auth) return ok(null); const u = firebase.auth().onAuthStateChanged(x => { try { u(); } catch (e) {} ok(x); }); setTimeout(() => ok(V2.fbUser()), 5000); } catch (e) { ok(null); } });
V2.denied = false;
// session ouverte avant la sécurisation : on récupère un jeton sans rien demander
V2.silentAuth = async () => {
  try {
    const m = V2.mes();
    if (m && m.s) { const x = await V2.wcall('/mes-equipes', { s: m.s }); if (x.ok) { V2.mesSave({ uid: x.uid, s: m.s, equipes: x.equipes }); if (await V2.fbAuth(x.token)) return true; } }
    const me = getCurrentHunter(); let rem = null; try { rem = JSON.parse(localStorage.getItem('acca_mosset_remembered_id_v1') || 'null'); } catch (e) {}
    const essais = [];
    if (rem && rem.pin && (!me || String(rem.hunterId) === String(me.id))) essais.push([rem.login || (me && (me.email || getHunterLoginId(me))), rem.pin]);
    if (me && (me.pin || me.password)) essais.push([me.email || getHunterLoginId(me), String(me.pin || me.password)]);
    for (const [login, code] of essais) { if (!login || !code) continue; const x = await V2.wcall('/login', { root: ROOT_NAME, login: String(login), code: String(code) }); if (x.ok) { V2.mesSave(x, true); return V2.fbAuth(x.token); } }
  } catch (e) {}
  return false;
};
V2.canRead = async () => { try { await Promise.race([db.ref(ROOT_NAME + '/updatedAt').once('value'), new Promise((_, no) => setTimeout(() => no(new Error('délai')), 8000))]); return true; } catch (e) { return !/permission|denied/i.test(String((e && (e.code || e.message)) || '')); } };
V2.authBoot = async () => {
  if (typeof firebase === 'undefined' || !firebase.auth) return;
  const u = await V2.authReady;
  if (!u && loggedHunterId && !V2.adminOn) await V2.silentAuth();
  if (await V2.canRead()) { V2.denied = false; return; }
  V2.denied = true;
  if (V2.fbUser() && loggedHunterId && !sessionStorage.getItem('acca_auth_reload')) { try { sessionStorage.setItem('acca_auth_reload', '1'); } catch (e) {} location.reload(); return; }
  if (loggedHunterId || !forceWelcomeGate) { forceWelcomeGate = true; try { updateLoginVisibility(); } catch (e) {} }
  const err = $('login-err'); if (err) err.textContent = 'Pour protéger vos données, reconnectez-vous une fois avec votre adresse mail (ou identifiant) et votre code PIN.';
};
setTimeout(() => { V2.authBoot().then(() => { try { sessionStorage.removeItem('acca_auth_reload'); } catch (e) {} }); }, 1200);
(() => { const out = logoutHunter; logoutHunter = function () { try { if (firebase.auth) firebase.auth().signOut().catch(() => {}); } catch (e) {} return out.apply(this, arguments); }; })();
// base fermée (ou téléphone sans droit de lecture) : la connexion passe par le serveur, qui ouvre l'équipe
(() => {
  const prev = handleLogin;
  handleLogin = function (e) {
    const id = String(($('login-id') && $('login-id').value) || '').trim(), pin = String(($('login-pin') && $('login-pin').value) || '').trim();
    if (!V2.denied || /@/.test(id) || !id || !pin || stripAccents(id) === 'admin') return prev.apply(this, arguments);
    if (e && e.preventDefault) e.preventDefault();
    const err = $('login-err'); if (err) err.textContent = '⏳ Vérification…';
    V2.wcall('/login', { root: ROOT_NAME, login: id, code: pin, mode: activeRoleMode === 'chief' ? 'chef' : '' }).then(async x => {
      if (!x.ok) { if (err) err.textContent = x.status === 429 ? 'Trop d’essais : attendez 15 minutes.' : x.status === 403 ? (/chasseur/.test(x.error || '') ? 'Ce compte est un compte chasseur : choisissez « Chasseur ».' : 'Identifiant ou code PIN incorrect.') : 'Serveur injoignable : vérifiez votre connexion.'; return; }
      V2.mesSave(x, true); await V2.fbAuth(x.token); if (err) err.textContent = '';
      const eq = x.equipes && x.equipes[0]; if (eq) V2.teamEnter({ ...eq, chef: eq.chef && activeRoleMode === 'chief' });
    }, () => { if (err) err.textContent = 'Serveur injoignable : vérifiez votre connexion.'; });
  };
})();
// le chef tient à jour, sans rien faire, qui a accès à son équipe et les codes rangés à part
V2.accesSync = async () => {
  try {
    if (V2._accBusy || !V2.fbUser() || V2.adminOn || !isChiefAuthenticated() || !navigator.onLine) return;
    const me = getCurrentHunter(), m = V2.mes(); if (!me || !/chef/i.test(String(me.role || '')) || !m || !m.equipes.some(q => q.root === ROOT_NAME && q.chef)) return;
    const hs = (s.hunters || []).filter(h => h && h.id); if (!hs.some(h => String(h.id) === String(me.id))) return;
    V2._accBusy = true;
    const [acc, cod, ferme] = await Promise.all(['acces/' + ROOT_NAME, 'codes/' + ROOT_NAME, 'securite/ferme'].map(p => db.ref(p).once('value').then(x => x.val(), () => undefined)));
    if (acc === undefined || cod === undefined) return;
    const A = acc || {}, C = cod || {}, up = {}, strip = [];
    hs.forEach(h => {
      const k = V2.encKey(h.id), want = /chef/i.test(String(h.role || '')) ? 'chef' : 'chasseur';
      if (A[k] !== want) up['acces/' + ROOT_NAME + '/' + k] = want;
      const pin = String(h.pin || h.password || '').trim(), pw = String(h.password || h.pin || '').trim();
      if (pin && pin.length >= 4) { const c = C[k] || {}; if (c.pin !== pin || c.password !== pw) up['codes/' + ROOT_NAME + '/' + k] = { pin, password: pw }; if (ferme) strip.push(String(h.id)); }
    });
    const del = s.deletedHunterIds && typeof s.deletedHunterIds === 'object' ? Object.keys(s.deletedHunterIds) : [];
    del.forEach(id => { const k = V2.encKey(id); if (A[k] && !hs.some(h => String(h.id) === String(id))) { up['acces/' + ROOT_NAME + '/' + k] = null; if (C[k]) up['codes/' + ROOT_NAME + '/' + k] = null; } });
    if (Object.keys(up).length) await db.ref().update(up);
    if (strip.length) { // base fermée : les codes ne restent plus dans les fiches que tout le monde lit
      s.hunters.forEach(h => { if (h && strip.includes(String(h.id))) { delete h.pin; delete h.password; delete h.accessCode; } });
      saveState({ immediate: true });
    }
  } catch (e) {} finally { V2._accBusy = false; }
};
setTimeout(V2.accesSync, 9000); setInterval(V2.accesSync, 45000);
// changer son propre code : rangé à part tout de suite (et dans toutes ses équipes)
V2.selfCode = async code => {
  try {
    const me = getCurrentHunter(); if (!me || !/^\d{4,8}$/.test(String(code)) || !V2.fbUser()) return;
    await db.ref('codes/' + ROOT_NAME + '/' + V2.encKey(me.id)).set({ pin: String(code), password: String(code) });
    const ferme = await db.ref('securite/ferme').once('value').then(x => x.val(), () => null);
    if (ferme) { const h = (s.hunters || []).find(x => x && String(x.id) === String(me.id)); if (h) { delete h.pin; delete h.password; delete h.accessCode; saveState({ immediate: true }); } }
  } catch (e) {}
};
(() => { const prev = V2.codePartout; V2.codePartout = async code => { await V2.selfCode(code); return prev(code); }; })();
// notifications envoyées par le chef : sa session suffit, plus besoin de son code dans la fiche
(() => { const prev = V2.pushAuth; V2.pushAuth = () => { const a = prev(); if (a) return a; try { const m = V2.mes(); if (m && m.s && isChiefAuthenticated() && m.equipes.some(q => q.root === ROOT_NAME && q.chef)) return { root: ROOT_NAME, s: m.s }; } catch (e) {} return null; }; })();
// demandeur d'inscription : quand la base est fermée, le serveur dit où en est la demande
(() => {
  const prev = V2.signupPaint;
  V2.signupPaint = () => {
    if (!V2.denied) return prev();
    const b = $('signup-state'), me = V2.pendMine(); if (!b) return; if (!me) return b.classList.add('hidden');
    const show = (txt, bg, col) => { if (b.textContent !== txt) b.textContent = txt; b.style.background = bg; b.style.color = col; b.classList.remove('hidden'); };
    const e = V2._etat; if (e === 'attente' || !e) show('⏳ Votre demande est envoyée. Le chef de battue doit la valider avant votre première connexion.', '#fef3c7', '#7c2d12');
    else if (e === 'acceptee') show('✅ Votre demande est acceptée. Connectez-vous avec votre adresse mail et votre code PIN.', '#dcfce7', '#14532d');
    else show('Votre demande n’a pas été acceptée. Contactez le chef de battue.', '#fee2e2', '#7f1d1d');
    if (Date.now() - (V2._etatAt || 0) > 20000 && navigator.onLine) { V2._etatAt = Date.now(); V2.wcall('/demande-etat', { root: me.root || ROOT_NAME, id: me.id, email: me.email }).then(x => { if (x.etat) V2._etat = x.etat; }, () => {}); }
  };
})();
// admin : les équipes apparaissent dans la liste ; ouvrir une équipe précise
V2.adminInsee = root => V2.rootTeam(root).insee;
V2.adminGoRoot = root => { const t = V2.rootTeam(root); if (!t.insee) return; if (root === ROOT_NAME) { closeModal(); go('chef'); return; } V2.teamSwitchTo(t.insee, t.e, ''); };
// admin : fermeture de la base en deux temps (le code admin est redemandé à chaque étape)
V2.lockHtml = () => `<div class="sheet-alt mt-3 space-y-1.5"><div class="font-extrabold text-sm text-[#13251e]">🔒 Sécurité de la base</div>
  <div class="text-[11px] text-slate-600">1. Copier les codes à part (rien n’est retiré). 2. Publier les règles finales dans Firebase. 3. Retirer les codes des fiches.</div>
  <input id="lock-code" type="password" class="in text-sm" placeholder="Code admin" autocomplete="off">
  <div class="flex gap-1.5"><button type="button" class="btn btn-soft text-[11px] py-2 flex-1" onclick="V2.lockRun('copier')">1 · Copier les codes</button><button type="button" class="btn btn-danger text-[11px] py-2 flex-1" onclick="V2.lockRun('nettoyer')">3 · Retirer des fiches</button></div>
  <div id="lock-msg" class="text-[11px] font-bold" style="overflow-wrap:anywhere"></div></div>`;
V2.lockRun = async etape => {
  const code = String(($('lock-code') && $('lock-code').value) || '').trim(), say = x => { const d = $('lock-msg'); if (d) d.textContent = x; };
  if (!code) return say('Tapez votre code admin.');
  if (etape === 'nettoyer' && !confirm('Les règles finales sont-elles bien publiées dans Firebase ? Cette étape retire les codes des fiches et ferme la base.')) return;
  say('⏳ En cours…'); let x; try { x = await V2.wcall('/migrer', { code, etape, max: 30 }); } catch (e) { return say('Pas de réseau pour l’instant : vérifie ta connexion et réessaie.'); }
  if ($('lock-code')) $('lock-code').value = '';
  if (!x.ok) return say('Refusé : ' + (x.error || 'erreur ' + x.status));
  const l = Object.entries(x.communes || {}).map(([r, c]) => { const t = V2.rootTeam(r); return V2.communeName(t.insee) + (t.e !== 'e1' ? ' (' + t.e + ')' : '') + ' : ' + c.chasseurs + ' chasseurs, ' + c.codes + ' codes' + (c.sansCode ? ', ' + c.sansCode + ' sans code' : ''); });
  say('✓ ' + (etape === 'copier' ? 'Codes copiés. ' : 'Base fermée. ') + l.join(' · '));
};
// ===== v315 : cotation des trophées (points CIC, fiches officielles ANCGG / AFMT) =====
V2.troN = v => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
V2.troMoy = (a, b) => { const x = V2.troN(a), y = V2.troN(b); return x && y ? (x + y) / 2 : (x || y); };
V2.troF = {
  isard: { nom: 'Isard', med: [87, 92, 97], medF: [83, 88, 93], ch: [['lg', 'Longueur corne gauche', 'cm'], ['ld', 'Longueur corne droite', 'cm'], ['h', 'Hauteur des cornes', 'cm'], ['c', 'Circonférence de l’étui le plus épais', 'cm'], ['e', 'Écartement des cornes', 'cm'], ['age', 'Points d’âge (0 à 3)', 'pts', 3]],
    calc: (v, n) => V2.troMoy(v.lg, v.ld) * 1.5 + n(v.h) + n(v.c) * 4 + n(v.e) + Math.min(3, n(v.age)) },
  mouflon: { nom: 'Mouflon', med: [185, 195, 205], ch: [['lg', 'Longueur corne gauche', 'cm'], ['ld', 'Longueur corne droite', 'cm'], ['c1', 'Circonférence au 1er tiers (moyenne G+D)', 'cm'], ['c2', 'Circonférence au 2e tiers (moyenne G+D)', 'cm'], ['c3', 'Circonférence au 3e tiers (moyenne G+D)', 'cm'], ['env', 'Envergure extérieure', 'cm'], ['b', 'Points de beauté (couleur, annelures, courbure)', 'pts', 15], ['p', 'Pénalités', 'pts', 10]],
    calc: (v, n) => V2.troMoy(v.lg, v.ld) + n(v.c1) + n(v.c2) + n(v.c3) + n(v.env) + n(v.b) - n(v.p) },
  sanglier: { nom: 'Sanglier', med: [110, 115, 120], ch: [['lg', 'Longueur défense gauche', 'cm'], ['ld', 'Longueur défense droite', 'cm'], ['wg', 'Largeur défense gauche', 'mm'], ['wd', 'Largeur défense droite', 'mm'], ['gg', 'Circonférence grès gauche', 'cm'], ['gd', 'Circonférence grès droit', 'cm'], ['b', 'Points de beauté (défenses et grès)', 'pts', 8], ['p', 'Pénalités', 'pts', 5]],
    calc: (v, n) => V2.troMoy(v.lg, v.ld) + V2.troMoy(v.wg, v.wd) * 3 + n(v.gg) + n(v.gd) + n(v.b) - n(v.p) },
  chevreuil: { nom: 'Chevreuil', med: [105, 115, 130], ch: [['lg', 'Longueur perche gauche', 'cm'], ['ld', 'Longueur perche droite', 'cm'], ['g', 'Poids du trophée (net)', 'g'], ['vol', 'Volume', 'cm³'], ['b', 'Beauté : écartement, couleur, perlure, meules, pointes, régularité', 'pts', 23], ['p', 'Pénalités', 'pts', 5]],
    calc: (v, n) => V2.troMoy(v.lg, v.ld) * 0.5 + n(v.g) * 0.1 + n(v.vol) * 0.3 + n(v.b) - n(v.p) },
  cerf: { nom: 'Cerf', med: [170, 190, 210], ch: [['lg', 'Longueur merrain gauche', 'cm'], ['ld', 'Longueur merrain droit', 'cm'], ['og', 'Andouiller d’œil gauche', 'cm'], ['od', 'Andouiller d’œil droit', 'cm'], ['cg', 'Chevillure gauche', 'cm'], ['cd', 'Chevillure droite', 'cm'], ['m', 'Circonférence des meules (moyenne)', 'cm'], ['e1', 'Circonférence merrains bas (moyenne)', 'cm'], ['e2', 'Circonférence merrains haut (moyenne)', 'cm'], ['kg', 'Poids des bois secs', 'kg'], ['nb', 'Nombre d’andouillers', ''], ['env', 'Envergure (0 à 3)', 'pts', 3], ['b', 'Beauté : couleur, grain, pointes, surandouillers, empaumures', 'pts', 18], ['p', 'Pénalités (max 3)', 'pts', 3]],
    calc: (v, n) => V2.troMoy(v.lg, v.ld) * 0.5 + V2.troMoy(v.og, v.od) * 0.25 + V2.troMoy(v.cg, v.cd) * 0.25 + n(v.m) + n(v.e1) + n(v.e2) + n(v.kg) * 2 + n(v.nb) + Math.min(3, n(v.env)) + n(v.b) - Math.min(3, n(v.p)) }
};
V2.troF.chamois = { ...V2.troF.isard, nom: 'Chamois', med: [100, 105, 110], medF: [95, 100, 105] };
V2.troKey = a => { const x = stripAccents((a && a.sp) || ''); return /isard/.test(x) ? 'isard' : /chamois/.test(x) ? 'chamois' : /mouflon/.test(x) ? 'mouflon' : /sanglier/.test(x) ? 'sanglier' : /chevreuil|brocard/.test(x) ? 'chevreuil' : /cerf|daguet/.test(x) ? 'cerf' : ''; };
V2.troRes = a => { const k = V2.troKey(a), F = V2.troF[k]; if (!F || !a.tro) return null; const v = a.tro, rempli = F.ch.some(c => V2.troN(v[c[0]]) > 0); if (!rempli) return null;
  const pts = Math.max(0, Math.round(F.calc(v, V2.troN) * 100) / 100), m = (F.medF && /chevre/i.test(stripAccents(a.sexe || ''))) ? F.medF : F.med;
  const med = pts >= m[2] ? ['Or', '🥇', '#B8860B'] : pts >= m[1] ? ['Argent', '🥈', '#6B7280'] : pts >= m[0] ? ['Bronze', '🥉', '#9A5B2E'] : null;
  return { pts, med, manque: med ? 0 : Math.round((m[0] - pts) * 100) / 100, seuils: m }; };
V2.troTxt = r => r ? r.pts.toFixed(2).replace('.', ',') + ' pts CIC' + (r.med ? ' · ' + r.med[1] + ' ' + r.med[0] : '') : '';
V2.troResHtml = (a, i) => { const r = V2.troRes(a), F = V2.troF[V2.troKey(a)]; if (!r) return `<div style="font-size:12.5px;color:#4B5B54">Remplis les mesures : le total se calcule tout seul.</div>`;
  return `<div style="display:flex;align-items:center;gap:10px"><div style="font-size:28px;line-height:1">${r.med ? r.med[1] : '🏆'}</div><div><div style="font-size:20px;font-weight:800;color:#13251e">${r.pts.toFixed(2).replace('.', ',')} <span style="font-size:13px">points CIC</span></div><div style="font-size:12.5px;font-weight:800;color:${r.med ? r.med[2] : '#4B5B54'}">${r.med ? 'Médaille ' + r.med[0].toLowerCase() : 'Encore ' + String(r.manque).replace('.', ',') + ' pts pour le bronze'}</div><div style="font-size:11px;color:#4B5B54">Bronze ${r.seuils[0]} · Argent ${r.seuils[1]} · Or ${r.seuils[2]}</div></div></div>`; };
V2.troBloc = (a, i) => { const k = V2.troKey(a), F = V2.troF[k], e = V2.esc; if (!F) return '';
  if (!a.tro) return `<button type="button" class="btn btn-soft w-full text-sm py-2.5" data-ap="tro-on">🏆 Coter le trophée (points CIC)</button>`;
  return `<div style="border:2px solid #D9A441;border-radius:14px;padding:10px;background:#FFFBF0" class="space-y-2"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:14px;color:#13251e">🏆 Cotation du trophée · ${e(F.nom)}</b><button type="button" class="btn btn-soft text-xs py-1.5 px-2.5" data-ap="tro-off">Retirer</button></div>
    <div id="tro-res" style="background:#fff;border:1px solid #EAD9AE;border-radius:12px;padding:10px">${V2.troResHtml(a, i)}</div>
    <div class="grid grid-cols-2 gap-2">${F.ch.map(c => `<div${c[1].length > 30 ? ' style="grid-column:1/-1"' : ''}><label style="font-size:11.5px">${e(c[1])}${c[2] ? ' <span style="font-weight:600;color:#6b7a72">(' + e(c[2]) + ')</span>' : ''}</label><input class="in text-sm" inputmode="decimal" data-tro="${c[0]}" maxlength="7" value="${e(a.tro[c[0]] || '')}"></div>`).join('')}</div>
    <div style="font-size:11px;line-height:1.4;color:#6b7a72">Mesures prises comme sur la fiche officielle (au ruban, à 1 mm près). Résultat indicatif : seule une commission de cotation peut homologuer le trophée.</div></div>`; };
V2.troClean = t => { if (!t || typeof t !== 'object') return null; const o = {}; Object.keys(t).slice(0, 20).forEach(k => { if (/^[a-z0-9]{1,4}$/.test(k) && /^\d{0,5}([.,]\d{0,2})?$/.test(String(t[k] || ''))) o[k] = String(t[k] || ''); }); return o; };
V2.troListe = () => V2.apCur().flatMap(x => x.prises.map(a => ({ x, a, r: V2.troRes(a) }))).filter(o => o.r).sort((p, q) => q.r.pts - p.r.pts);
V2.troBilan = () => { const l = V2.troListe(), e = V2.esc; if (!l.length) return '';
  return `<div class="sheet" style="margin-bottom:10px"><div class="font-display font-extrabold text-sm text-[#13251e]" style="margin-bottom:6px">🏆 Mes trophées cotés</div>${l.map(o => `<button type="button" data-ap="voir" data-id="${e(o.x.id)}" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:#fff;border:1px solid #EAD9AE;border-radius:12px;padding:8px 10px;margin-bottom:6px"><span style="font-size:22px">${o.r.med ? o.r.med[1] : '🏆'}</span><span style="flex:1"><b style="font-size:13.5px;color:#13251e">${e(o.a.sp)}${o.a.sexe ? ' · ' + e(o.a.sexe) : ''}</b><br><span style="font-size:11.5px;color:#4B5B54">${fd(o.x.date)}${o.x.lieu ? ' · ' + e(o.x.lieu) : ''}</span></span><b style="font-size:14px;color:${o.r.med ? o.r.med[2] : '#13251e'}">${o.r.pts.toFixed(2).replace('.', ',')}</b></button>`).join('')}</div>`; };

// ===== v315 : cône de vent — d'où vient le vent et où part ton odeur =====
V2.vent = { m: null, lay: null, pos: null, dir: null, kmh: null, raf: null, src: '', watch: null };
V2.ventCard = d => ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'][Math.round(((d % 360) + 360) % 360 / 45) % 8];
V2.ventPt = (lat, lng, brg, m) => { const R = 6371000, b = brg * Math.PI / 180, p1 = lat * Math.PI / 180, l1 = lng * Math.PI / 180, dr = m / R;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(dr) + Math.cos(p1) * Math.sin(dr) * Math.cos(b)), l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(dr) * Math.cos(p1), Math.cos(dr) - Math.sin(p1) * Math.sin(p2)); return [p2 * 180 / Math.PI, l2 * 180 / Math.PI]; };
V2.ventGet = async (lat, lng) => { const j = await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(4) + '&longitude=' + lng.toFixed(4) + '&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m&timezone=auto')).json(); const c = j && j.current; if (!c || c.wind_direction_10m == null) throw 0;
  try { localStorage.setItem('acca_vent_v1', JSON.stringify({ d: c.wind_direction_10m, v: c.wind_speed_10m, r: c.wind_gusts_10m, t: Date.now() })); } catch (e) {} return { d: Number(c.wind_direction_10m), v: Number(c.wind_speed_10m), r: Number(c.wind_gusts_10m) }; };
V2.ventThermique = () => { const h = new Date().getHours(); return h >= 10 && h < 17 ? 'En montagne, de jour, l’air chauffé <b>monte</b> les pentes : ton odeur part vers le haut. Approche plutôt par le dessus.' : 'En montagne, tôt le matin et le soir, l’air froid <b>descend</b> les pentes : ton odeur part vers le bas. Approche plutôt par le bas.'; };
V2.ventDraw = () => { const V = V2.vent; if (!V.m || !V.pos) return; if (V.lay) V.lay.clearLayers(); else V.lay = L.layerGroup().addTo(V.m);
  const [la, lo] = V.pos; L.circleMarker([la, lo], { radius: 9, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).addTo(V.lay);
  const info = document.getElementById('vent-info');
  if (V.dir == null) { if (info) info.innerHTML = '<b>Vent inconnu.</b> Choisis d’où il vient :' + V2.ventChoix(); return; }
  const va = (V.dir + 180) % 360, kmh = V.kmh || 0, long = Math.max(250, Math.min(900, 200 + kmh * 40)), ang = kmh < 5 ? 60 : kmh < 15 ? 40 : 28;
  [[1, .28], [.6, .22], [.3, .18]].forEach(([f, o]) => { const pts = [[la, lo]]; for (let a = -ang; a <= ang; a += ang / 8) pts.push(V2.ventPt(la, lo, va + a, long * f)); L.polygon(pts, { color: '#ea580c', weight: f === 1 ? 2 : 0, fillColor: '#f97316', fillOpacity: o, dashArray: f === 1 ? '6 6' : null, interactive: false }).addTo(V.lay); });
  const amont = V2.ventPt(la, lo, V.dir, long * .9); L.polyline([amont, [la, lo]], { color: '#16a34a', weight: 4, opacity: .95 }).addTo(V.lay);
  L.marker(amont, { interactive: false, icon: L.divIcon({ className: 'vent-lbl', iconSize: [0, 0], html: '<div style="position:absolute;left:0;top:0;transform:translate(-50%,-50%);background:#16a34a;color:#fff;font:800 11.5px \'Plus Jakarta Sans\',sans-serif;padding:3px 8px;border-radius:99px;border:2px solid #fff;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.3)">Ils ne te sentent pas</div>' }) }).addTo(V.lay);
  L.marker(V2.ventPt(la, lo, va, long * .62), { interactive: false, icon: L.divIcon({ className: 'vent-lbl', iconSize: [0, 0], html: '<div style="position:absolute;left:0;top:0;transform:translate(-50%,-50%);background:#c2410c;color:#fff;font:800 11.5px \'Plus Jakarta Sans\',sans-serif;padding:3px 8px;border-radius:99px;border:2px solid #fff;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.3)">Ils te sentent</div>' }) }).addTo(V.lay);
  if (info) info.innerHTML = `<div style="display:flex;align-items:center;gap:10px"><div style="width:46px;height:46px;border-radius:99px;background:#EEF3EC;display:flex;align-items:center;justify-content:center;flex:none"><div style="transform:rotate(${va}deg);font-size:26px;line-height:1">⬆</div></div><div style="flex:1"><div style="font-size:15px;font-weight:800;color:#13251e">Vent du ${V2.ventCard(V.dir)}${V.kmh != null ? ' · ' + Math.round(V.kmh) + ' km/h' : ''}${V.raf ? ' <span style="font-weight:700;color:#4B5B54">(rafales ' + Math.round(V.raf) + ')</span>' : ''}</div><div style="font-size:12.5px;color:#4B5B54">Ton odeur part vers le <b>${V2.ventCard(va)}</b> (zone orange). Avance face au vent, côté vert.</div></div></div>
    ${kmh < 5 ? '<div style="font-size:12px;font-weight:700;color:#9A3412;margin-top:6px">Vent faible et tournant : le cône est large, reste prudent.</div>' : ''}<div style="font-size:12px;color:#4B5B54;margin-top:6px">${V2.ventThermique()}</div><div style="font-size:11px;color:#6b7a72;margin-top:4px">${e2(V.src)}</div>`;
  function e2(x) { return V2.esc(x); } };
V2.ventChoix = () => `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px">${[['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]].map(([n, d]) => `<button type="button" data-vent-dir="${d}" class="btn btn-soft text-sm py-2">${n}</button>`).join('')}</div>`;
V2.ventFermer = () => { const V = V2.vent; if (V.watch != null) { try { navigator.geolocation.clearWatch(V.watch); } catch (e) {} V.watch = null; } if (V.m) { try { V.m.remove(); } catch (e) {} } V.m = null; V.lay = null; const d = document.getElementById('v2-vent'); if (d) d.remove(); };
V2.ventMaj = async () => { const V = V2.vent; if (!V.pos) return; const info = document.getElementById('vent-info'); if (info && V.dir == null) info.innerHTML = 'Recherche du vent…';
  try { const w = await V2.ventGet(V.pos[0], V.pos[1]); V.dir = w.d; V.kmh = w.v; V.raf = w.r; V.src = 'Vent mesuré à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ' pour ta position (Open-Meteo). Vérifie toujours sur place.'; }
  catch (e) { let c = null; try { c = JSON.parse(localStorage.getItem('acca_vent_v1') || 'null'); } catch (x) {} if (c && Date.now() - c.t < 3 * 3600e3 && V.dir == null) { V.dir = c.d; V.kmh = c.v; V.raf = c.r; V.src = 'Pas de réseau : dernier vent connu (' + new Date(c.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '). Tu peux le corriger avec les boutons.'; } else if (V.dir == null) V.src = 'Pas de réseau : choisis la direction du vent à la main.'; }
  V2.ventDraw(); };
V2.ventOuvrir = async () => { if (typeof L === 'undefined') return alert('La carte n’est pas disponible.'); V2.ventFermer(); const V = V2.vent; V.dir = null; V.kmh = null; V.raf = null;
  const d = document.createElement('div'); d.id = 'v2-vent'; d.style.cssText = 'position:fixed;inset:0;z-index:3600;background:#0f2e24;display:flex;flex-direction:column';
  d.innerHTML = `<div style="display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 10px;color:#fff"><b style="flex:1;font-size:17px">🌬 Mon cône de vent</b><button type="button" data-vent="maj" style="border:0;border-radius:99px;background:#fff;color:#13251e;padding:8px 12px;font-weight:800;font-size:13px">↻</button><button type="button" data-vent="fermer" style="border:0;border-radius:99px;background:#fff;color:#13251e;padding:8px 14px;font-weight:800;font-size:13px">Fermer</button></div>
    <div id="vent-map" style="flex:1;min-height:0"></div><div style="background:#F6F2E8;padding:12px 14px calc(env(safe-area-inset-bottom,0px) + 12px)"><div id="vent-info" style="font-size:13px;color:#13251e">Recherche de ta position…</div><button type="button" data-vent="corriger" style="margin-top:8px;border:0;background:none;color:#153b2e;font-weight:800;font-size:12.5px;text-decoration:underline;padding:0">Corriger la direction à la main</button><div id="vent-corr"></div></div>`;
  document.body.appendChild(d);
  const c0 = (typeof map !== 'undefined' && map.getCenter) ? map.getCenter() : { lat: 42.67, lng: 2.35 };
  V.m = L.map('vent-map', { zoomControl: false, attributionControl: false }).setView([c0.lat, c0.lng], 15); L.tileLayer(IGN_ORTHO_URL, { maxZoom: 18 }).addTo(V.m);
  let first = true; const ok = p => { V.pos = [p.coords.latitude, p.coords.longitude]; if (first) { first = false; V.m.setView(V.pos, 15); V2.ventMaj(); } else V2.ventDraw(); };
  const ko = () => { if (V.pos) return; V.pos = [c0.lat, c0.lng]; const i = document.getElementById('vent-info'); if (i) i.textContent = 'Position GPS indisponible : le cône part du centre de la carte.'; V2.ventMaj(); };
  if (navigator.geolocation) { try { V.watch = navigator.geolocation.watchPosition(ok, ko, { enableHighAccuracy: true, maximumAge: 15000, timeout: 12000 }); } catch (e) { ko(); } } else ko();
  setTimeout(() => { if (!V.pos) ko(); }, 13000);
  V.m.on('click', ev => { if (!V.pos || V.watch == null) { V.pos = [ev.latlng.lat, ev.latlng.lng]; V2.ventDraw(); } }); };
document.addEventListener('click', ev => { const v = ev.target.closest && ev.target.closest('[data-vent],[data-vent-dir]'); if (!v || !document.getElementById('v2-vent')) return; const V = V2.vent;
  if (v.hasAttribute('data-vent-dir')) { V.dir = Number(v.getAttribute('data-vent-dir')); if (V.kmh == null) V.kmh = 10; V.src = 'Direction choisie à la main.'; const c = document.getElementById('vent-corr'); if (c) c.innerHTML = ''; return V2.ventDraw(); }
  const a = v.getAttribute('data-vent'); if (a === 'fermer') V2.ventFermer(); else if (a === 'maj') { V.dir = null; V2.ventMaj(); } else if (a === 'corriger') { const c = document.getElementById('vent-corr'); if (c) c.innerHTML = c.innerHTML ? '' : '<div style="font-size:12px;color:#4B5B54;margin-top:6px">D’où vient le vent ?</div>' + V2.ventChoix(); } });
// ===== v316 : mode « gros boutons » =====
V2.grosOn = () => { try { return localStorage.getItem('acca_gros_boutons_v1') === '1'; } catch (e) { return false; } };
V2.grosSet = v => { try { localStorage.setItem('acca_gros_boutons_v1', v ? '1' : '0'); } catch (e) {} try { applyVisualPreferences(); } catch (e) {} V2.toast(v ? '✓ Gros boutons activés' : 'Gros boutons désactivés'); };
V2.grosHtml = () => `<label class="flex items-center justify-between gap-3 cursor-pointer !normal-case !tracking-normal !m-0" style="background:#FFF7E8;border:2px solid #D9A441;border-radius:14px;padding:10px 12px"><span><b style="font-size:14px;color:#13251e">👆 Gros boutons</b><br><span style="font-size:12px;color:#4B5B54;font-weight:600">Boutons, cases et textes plus grands, plus faciles à toucher.</span></span><input type="checkbox" ${V2.grosOn() ? 'checked' : ''} onchange="V2.grosSet(this.checked)" style="width:26px;height:26px;flex:none"></label>`;
// ===== v317 : gestes — glisser pour changer d'onglet, glisser vers la droite pour revenir en arrière =====
V2.swAnim = dir => { try { const v = [...document.querySelectorAll('[id^="v-"]')].find(x => ALL_SECTIONS.includes(x.id.slice(2)) && !x.classList.contains('hidden')); if (!v) return; v.classList.remove('sw-in-l', 'sw-in-r'); void v.offsetWidth; v.classList.add(dir > 0 ? 'sw-in-r' : 'sw-in-l'); setTimeout(() => v.classList.remove('sw-in-l', 'sw-in-r'), 320); } catch (e) {} };
V2.swVisible = el => { if (!el || !el.offsetParent) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
V2.swOverlay = () => { const ids = ['v2-vent', 'v2-gpx3d', 'v2-ap']; for (const id of ids) { const d = document.getElementById(id); if (d && d.offsetParent !== null) return d; } const m = document.getElementById('modal'); if (m && !m.classList.contains('hidden')) return m; const pad = document.getElementById('cdo-pad'); if (pad && pad.offsetParent) return pad; const ls = document.getElementById('login-screen'); if (ls && !ls.classList.contains('hidden')) return ls; return null; };
V2.swBack = root => { const bs = [...root.querySelectorAll('button')].filter(b => V2.swVisible(b) && /^\s*(←|‹)/.test(b.textContent || '')); if (bs.length) { bs[0].click(); return true; } return false; };
V2.swTab = step => { const nav = document.getElementById('nav'); if (!nav) return false; const bs = [...nav.querySelectorAll('button.nvb')]; const i = bs.findIndex(b => / on\b|is-active-map/.test(' ' + b.className)); if (i < 0) return false; const j = i + step; if (j < 0 || j >= bs.length) return false; bs[j].click(); V2.swAnim(step); try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} return true; };
(() => { let x0 = 0, y0 = 0, t0 = 0, ok = false;
  const bloque = t => !t || !t.closest || t.closest('input,textarea,select,[contenteditable],.leaflet-container,.maplibregl-map,#map,#map3d,#vent-map,[data-histo-date],[data-noswipe],#v-chat,canvas,.hb-time') || (() => { for (let e = t; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 4) return true; } return false; })();
  document.addEventListener('touchstart', ev => { if (ev.touches.length !== 1) { ok = false; return; } const p = ev.touches[0]; x0 = p.clientX; y0 = p.clientY; t0 = Date.now(); ok = !bloque(ev.target); }, { passive: true });
  document.addEventListener('touchend', ev => { if (!ok) return; ok = false; const p = ev.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0, dt = Date.now() - t0;
    if (dt > 700 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2 || Math.abs(dy) > 60) return;
    try { if (typeof isLoggedIn === 'function' && !isLoggedIn()) return; } catch (e) {}
    const ov = V2.swOverlay();
    if (ov) { if (dx > 0 && ov.id !== 'login-screen') V2.swBack(ov); return; } // dans une fenêtre ouverte : seulement « retour »
    if (dx > 0) { // vers la droite : d'abord revenir à la page principale de l'onglet
      if (typeof tab !== 'undefined' && tab === 'accueil' && typeof homeInteractiveMode !== 'undefined' && homeInteractiveMode !== 'overview') { homeInteractiveMode = 'overview'; renderAll(); V2.swAnim(-1); return; }
      const v = [...document.querySelectorAll('[id^="v-"]')].find(x => ALL_SECTIONS.includes(x.id.slice(2)) && !x.classList.contains('hidden'));
      if (v && V2.swBack(v)) { V2.swAnim(-1); return; }
      V2.swTab(-1);
    } else V2.swTab(1);
  }, { passive: true });
})();
// ===== v317 : animations douces — compteur qui monte =====
V2.compte = root => { try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; (root || document).querySelectorAll('[data-cnt]').forEach(el => { const fin = Number(el.getAttribute('data-cnt')) || 0; if (fin < 2) return; const t0 = performance.now(), dur = Math.min(1100, 450 + fin * 40); const f = t => { const k = Math.min(1, (t - t0) / dur), v = Math.round(fin * (1 - Math.pow(1 - k, 3))); el.textContent = v; if (k < 1) requestAnimationFrame(f); }; el.textContent = '0'; requestAnimationFrame(f); }); } catch (e) {} };
// ===== v321 : afficher ou non les prélèvements sur la carte (réglage de ce téléphone) =====
V2.prelevCarteOn = () => { try { return localStorage.getItem('acca_carte_prelev_v1') !== '0'; } catch (e) { return true; } };
V2.prelevCarteSet = v => { try { localStorage.setItem('acca_carte_prelev_v1', v ? '1' : '0'); } catch (e) {} try { syncMapLayers(); } catch (e) {} V2.toast(v ? '✓ Prélèvements affichés sur la carte' : 'Prélèvements masqués sur la carte'); };
V2.prelevCarteHtml = () => `<label class="flex items-center justify-between gap-3 cursor-pointer !normal-case !tracking-normal !m-0" style="background:#FFF7E8;border:2px solid #D9A441;border-radius:14px;padding:10px 12px"><span><b style="font-size:14px;color:#13251e">🦌 Prélèvements sur la carte</b><br><span style="font-size:12px;color:#4B5B54;font-weight:600">Affiche les animaux tués à côté des chasseurs pendant la battue. Décoche si la carte est trop chargée.</span></span><input type="checkbox" ${V2.prelevCarteOn() ? 'checked' : ''} onchange="V2.prelevCarteSet(this.checked)" style="width:26px;height:26px;flex:none"></label>`;
// v324 : au retour à l'écran, tout se remet à jour tout de suite
document.addEventListener('visibilitychange', () => { if (document.hidden) return; setTimeout(() => { try { if (typeof syReady !== 'undefined' && syReady) syncNow(); } catch (e) {} try { V2.syncPaint && V2.syncPaint(); V2.liveTick && V2.liveTick(); V2.teamChip && V2.teamChip(); V2.seenPaint && V2.seenPaint(); } catch (e) {} }, 300); });
// ===== v330 : nouveau Carnet d'Or (accueil, journal, carte, bilan animé, ajout express) — même carnet pour chef et chasseur, données sur le téléphone =====
V2.cdoImg = sp => { const f = V2.apFam(sp || ''), m = { Sanglier: 'sanglier', Chevreuil: 'chevreuil', Cerf: 'cerf', 'Cerf sika': 'cerf', 'Cerf indéterminé': 'cerf', Daim: 'cerf', Biche: 'biche', Faon: 'biche', Daguet: 'daguet', Isard: 'isard', Chamois: 'isard', Mouflon: 'mouflon' }[f]; return m ? 'images/carte/prelev/' + m + '.webp' + (typeof IMG_V !== 'undefined' ? IMG_V : '') : ''; };
V2.cdoSaisonOk = d => V2.apSeason(d || '') === V2.apSeason(V2.apToday());
V2.cdoBt = () => V2.apBattue().filter(k => k && V2.cdoSaisonOk(k.date));
V2.cdoEquipe = () => { // lecture seule des données de l'équipe : rien n'est écrit
  const me = getCurrentHunter(); if (!me) return null; let pres = 0; const post = {};
  Object.keys(s.battues || {}).filter(V2.cdoSaisonOk).forEach(d => { ['1', '2'].forEach(se => { try { if (isHunterPresentForDate(me, d, se)) pres++; const sd = getSessionData(d, se), as = (sd && sd.as) || {}; Object.keys(as).forEach(pid => { if (String(as[pid]) === String(me.id)) post[pid] = (post[pid] || 0) + 1; }); } catch (e) {} }); });
  const pid = Object.keys(post).sort((a, b) => post[b] - post[a])[0], p = pid && (s.postes || []).find(x => String(x.id) === String(pid));
  const cnt = h => { const nom = stripAccents(hn(h)); return (s.kills || []).filter(k => k && V2.cdoSaisonOk(k.date) && (String(k.hunterId || '') === String(h.id) || (!k.hunterId && k.tireur && stripAccents(k.tireur) === nom))).length; };
  const mine = cnt(me), rang = mine ? 1 + (s.hunters || []).filter(h => h && String(h.id) !== String(me.id) && cnt(h) > mine).length : 0;
  return { kills: V2.cdoBt().filter(k => !k._root || k._root === ROOT_NAME).length, pres, poste: p ? posteCourt(p.numero || p.nom || '') : '—', rang };
};
V2.cdoItems = () => { const l = []; V2.apCur().forEach(x => l.push({ t: 'p', d: x.date, h: x.heure || '', x })); V2.cdoBt().forEach(k => l.push({ t: 'b', d: k.date, h: '', k })); return l.sort((a, b) => (b.d + b.h).localeCompare(a.d + a.h)); };
V2.cdoPts = () => { const pts = []; V2.apCur().forEach(x => { const p = x.pos || (x.trace && x.trace[0] ? { lat: x.trace[0][0], lng: x.trace[0][1] } : null); if (p && isFinite(p.lat) && isFinite(p.lng)) pts.push({ lat: +p.lat, lng: +p.lng, sp: x.prises[0] ? x.prises[0].sp : '', x, d: x.date }); });
  V2.cdoBt().filter(k => !k._root || k._root === ROOT_NAME).forEach(k => { try { const sd = getSessionData(k.date, String(k.session || '1')), as = (sd && sd.as) || {}, pid = Object.keys(as).find(q => String(as[q]) === String(k.hunterId)), p = pid && (s.postes || []).find(x => String(x.id) === String(pid)); if (p && isFinite(p.lat)) pts.push({ lat: +p.lat, lng: +p.lng, sp: k.sp, k, d: k.date }); } catch (e) {} });
  return pts; };
V2.cdoChip = (t, on, attr) => `<button type="button" ${attr} class="cdo-chip${on ? ' on' : ''}">${t}</button>`;
V2.cdoTabs = v => `<div class="cdo-tabs">${[['accueil', 'Accueil'], ['journal', 'Journal'], ['carte', 'Carte'], ['bagues', 'Bagues']].map(([k, n]) => `<button type="button" data-cdo="v" data-v="${k}" class="${v === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
V2.cdoAccueil = () => {
  const e = V2.esc, cur = V2.apCur(), pr = V2.apPrises(), bt = V2.cdoBt(), tot = pr.length + bt.length, eq = V2.cdoEquipe(), y = V2.apSeason(V2.apToday());
  const fams = {}; pr.forEach(a => { const f = V2.apFam(a.sp); fams[f] = (fams[f] || 0) + 1; }); bt.forEach(k => { const f = V2.apFam(k.sp); fams[f] = (fams[f] || 0) + 1; });
  const bags = V2.apBagCur(), used = b => V2.ap.list.reduce((n, x) => n + x.prises.filter(a => a.bague === b.id).length, 0), bt0 = bags.reduce((n, b) => n + (+b.nb || 0), 0), bu = bags.reduce((n, b) => n + used(b), 0);
  const ring = bt0 ? `<svg width="88" height="88" viewBox="0 0 92 92" style="flex:none"><circle cx="46" cy="46" r="38" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="9"/><circle class="cdo-ring" cx="46" cy="46" r="38" fill="none" stroke="#E2B95A" stroke-width="9" stroke-linecap="round" stroke-dasharray="239" stroke-dashoffset="${239 - 239 * Math.min(1, bu / bt0)}" transform="rotate(-90 46 46)"/><text x="46" y="47" text-anchor="middle" font-weight="800" font-size="19" fill="#fff">${bu}/${bt0}</text><text x="46" y="61" text-anchor="middle" font-weight="700" font-size="9" fill="#F3E3B8">bagues</text></svg>` : '';
  const last = cur.slice().sort((a, b) => (b.date + b.heure).localeCompare(a.date + a.heure))[0];
  return `<div class="cdo-hero" style="background:linear-gradient(160deg,rgba(27,74,57,.95),rgba(43,107,83,.9)),url('paysages/soir.webp') center/cover;color:#fff"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><div class="cdo-k">Saison ${y}-${y + 1}</div><div class="cdo-big" data-cnt="${tot}">${tot}</div><div style="font-weight:700;font-size:13px;color:#F3E3B8">prélèvements cette saison</div>
    <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><span class="cdo-pill">🎯 ${pr.length} perso</span><span class="cdo-pill" style="background:rgba(194,82,26,.45);color:#fff">👥 ${bt.length} en battue</span></div></div>${ring}</div>
    <div class="cdo-row" style="margin-top:12px">${[[cur.length, 'sorties'], [cur.filter(x => !x.prises.length).length, 'sans prise'], [eq ? eq.pres : 0, 'battues'], [V2.troListe ? V2.troListe().length : 0, 'trophées']].map(([n, t]) => `<div class="cdo-st"><b>${n}</b><span>${t}</span></div>`).join('')}</div></div>
    ${V2.cdoTabs('accueil')}
    ${Object.keys(fams).length ? `<div class="cdo-sp">${Object.keys(fams).sort((a, b) => fams[b] - fams[a]).map(f => { const im = V2.cdoImg(f); return `<button type="button" data-cdo="spf" data-v="${e(f)}" class="cdo-spc"><i>${fams[f]}</i>${im ? `<img src="${im}" alt="">` : '<span style="font-size:30px">🎯</span>'}<b>${e(f)}</b></button>`; }).join('')}</div>` : ''}
    ${eq ? `<div class="cdo-card" style="margin-bottom:9px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><div class="cdo-k" style="color:#A8762A;flex:1">👥 Mes battues avec l’équipe · ${e(getHeaderCommuneName())}</div><span class="cdo-mini">lecture seule</span></div>
      <div class="cdo-row">${[[eq.kills, 'prélèvements'], [eq.pres, 'battues présent'], [eq.poste, 'poste favori'], [eq.rang ? eq.rang + (eq.rang === 1 ? 'ᵉʳ' : 'ᵉ') : '—', 'au classement']].map(([n, t]) => `<div style="flex:1;text-align:center"><b style="font-size:19px;font-weight:800">${e(String(n))}</b><div style="font-size:10.5px;font-weight:700;color:#4B5B54">${t}</div></div>`).join('')}</div>
      <div style="font-size:11px;font-weight:600;color:#6b7a72;margin-top:6px">🔒 Ton carnet lit les chiffres de l’équipe sans rien envoyer : personne d’autre ne voit tes sorties perso.</div></div>` : ''}
    ${bags.length ? `<div class="cdo-card" style="margin-bottom:9px"><div style="display:flex;align-items:center;margin-bottom:6px"><div class="cdo-k" style="color:#A8762A;flex:1">🏷 Mes bagues</div><button type="button" data-ap="bagues" class="cdo-mini">Gérer ›</button></div>${bags.map(b => { const u = used(b), n = +b.nb || 0; return `<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><span style="flex:1;font-size:13px;font-weight:800">${e(V2.apBagName(b))}</span><span style="font-size:12px;font-weight:800;color:${n - u > 0 ? '#1f5241' : '#b91c1c'}">${Math.max(0, n - u)} restante(s) / ${n}</span></div><div class="cdo-bar"><div style="width:${n ? Math.min(100, u / n * 100) : 0}%"></div></div>`; }).join('')}</div>` : ''}
    ${last ? `<button type="button" data-ap="voir" data-id="${e(last.id)}" class="cdo-card cdo-win" style="width:100%;text-align:left;margin-bottom:9px"><div class="cdo-ic">${last.prises[0] && V2.cdoImg(last.prises[0].sp) ? `<img src="${V2.cdoImg(last.prises[0].sp)}" style="width:44px">` : '👣'}</div><div style="flex:1;min-width:0"><div class="cdo-k" style="color:#A8762A">Dernière sortie · ${fd(last.date)}</div><div style="font-size:15px;font-weight:800">${e(V2.apTitre(last))}</div><div style="font-size:12px;color:#4B5B54;font-weight:600">${e(V2.apCond(last))}</div></div></button>` : ''}
    <div class="cdo-g2"><button type="button" class="cdo-tool" onclick="V2.ventOuvrir()">🌬<b>Cône de vent</b></button><button type="button" class="cdo-tool" data-ap="cal">📅<b>Calendrier</b></button><button type="button" class="cdo-tool" data-cdo="v" data-v="bilan">📊<b>Bilan perso</b></button><button type="button" class="cdo-tool" data-ap="papiers">🏛<b>Fédération</b></button></div>`;
};
V2.cdoJournal = () => {
  const e = V2.esc, A = V2.ap, f = A.jf || 'tout', spf = A.spf || '';
  let l = V2.cdoItems().filter(o => !spf || (o.t === 'b' ? V2.apFam(o.k.sp) === spf : o.x.prises.some(a => V2.apFam(a.sp) === spf)));
  l = l.filter(o => f === 'tout' || (f === 'prises' && o.t === 'p' && o.x.prises.length) || (f === 'sans' && o.t === 'p' && !o.x.prises.length) || (f === 'battue' && o.t === 'b') || (f === 'cotes' && o.t === 'p' && o.x.prises.some(a => V2.troRes && V2.troRes(a))));
  let mo = '', out = '';
  l.forEach(o => { const m = new Date(o.d + 'T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); if (m !== mo) { mo = m; out += `<div class="cdo-mo">${e(m)}</div>`; }
    if (o.t === 'b') { const im = V2.cdoImg(o.k.sp); out += `<div class="cdo-card cdo-jc"><div class="cdo-im">${im ? `<img src="${im}" alt="">` : '🎯'}</div><div style="min-width:0"><h4>${e(o.k.sp || 'Prélèvement')}</h4><p>${fd(o.d)} · battue ${o.k.session === '2' ? 'après-midi' : 'matin'}</p><span class="cdo-mini">👥 Battue équipe</span></div></div>`; return; }
    const x = o.x, a0 = x.prises[0], im = a0 && V2.cdoImg(a0.sp), r = x.prises.map(a => V2.troRes && V2.troRes(a)).filter(Boolean).sort((p, q) => q.pts - p.pts)[0];
    out += `<button type="button" data-ap="voir" data-id="${e(x.id)}" class="cdo-card cdo-jc${a0 ? '' : ' blank'}">${x.photo ? `<div class="cdo-im"><img src="${e(x.photo)}" style="width:100%;height:100%;object-fit:cover"></div>` : `<div class="cdo-im">${im ? `<img src="${im}" alt="">` : a0 ? '🎯' : '👣'}</div>`}<div style="min-width:0;flex:1"><h4>${e(a0 ? V2.apTitre(x) : 'Sortie sans prise')}</h4><p>${fd(x.date)}${x.heure ? ' · ' + e(x.heure.replace(':', ' h ')) : ''}${x.lieu ? ' · ' + e(x.lieu) : ''}</p><div style="display:flex;gap:4px;flex-wrap:wrap"><span class="cdo-mini">${e(x.mode)}</span>${x.meteo ? `<span class="cdo-mini">${e(V2.apCond(x).split(' · ').slice(0, 2).join(' · '))}</span>` : ''}${a0 && a0.dist ? `<span class="cdo-mini">📏 ${e(a0.dist)} m</span>` : ''}${x.trace ? '<span class="cdo-mini">🧭 tracé</span>' : ''}</div></div>${r ? `<span class="cdo-med">${r.med ? r.med[1] : '🏆'} ${r.pts.toFixed(1).replace('.', ',')}</span>` : ''}</button>`; });
  return `${V2.cdoTabs('journal')}<div class="cdo-chips">${[['tout', 'Tout'], ['prises', '🎯 Prélèvements'], ['sans', '👣 Sans prise'], ['battue', '👥 Battue'], ['cotes', '🏆 Cotés']].map(([k, t]) => V2.cdoChip(t, f === k, `data-cdo="jf" data-v="${k}"`)).join('')}${spf ? V2.cdoChip('✕ ' + e(spf), true, 'data-cdo="spf" data-v=""') : ''}</div>${out || '<div class="cdo-card" style="text-align:center;font-weight:700;color:#4B5B54">Rien ici pour l’instant. Appuie sur « ＋ Sortie » pour commencer.</div>'}`;
};
V2.cdoCarte = () => `${V2.cdoTabs('carte')}<div class="cdo-chips" id="cdo-mf">${V2.cdoChip('Tout', !V2.ap.mf, 'data-cdo="mf" data-v=""')}${[...new Set(V2.cdoPts().filter(p => p.sp).map(p => V2.apFam(p.sp)).filter(Boolean))].map(f => V2.cdoChip(V2.esc(f), V2.ap.mf === f, `data-cdo="mf" data-v="${V2.esc(f)}"`)).join('')}</div><div id="cdo-map" style="height:56dvh;border-radius:18px;overflow:hidden;border:2px solid #C9A24A;box-shadow:0 6px 16px rgba(0,0,0,.2)"></div><div id="cdo-sel" style="margin-top:9px"></div><div style="font-size:11.5px;font-weight:600;color:#6b7a72;margin-top:6px;text-align:center">🔥 Les zones orangées montrent où tu rencontres le plus. Les nouvelles sorties sont placées avec ton GPS.</div>`;
V2.cdoCarteInit = () => {
  const el = document.getElementById('cdo-map'); if (!el || typeof L === 'undefined') return; if (V2._gm) { try { V2._gm.remove(); } catch (e) {} V2._gm = null; }
  const pts = V2.cdoPts().filter(p => !V2.ap.mf || V2.apFam(p.sp) === V2.ap.mf), c0 = (typeof map !== 'undefined' && map.getCenter) ? map.getCenter() : { lat: 42.67, lng: 2.35 };
  const m = L.map(el, { zoomControl: false, attributionControl: false }).setView([c0.lat, c0.lng], 13); V2._gm = m; L.tileLayer(IGN_ORTHO_URL, { maxZoom: 18 }).addTo(m);
  pts.forEach(p => L.circle([p.lat, p.lng], { radius: 220, stroke: false, fillColor: '#ea580c', fillOpacity: .18, interactive: false }).addTo(m));
  pts.forEach(p => { const im = V2.cdoImg(p.sp); const mk = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<div class="cdo-pin">${im ? `<img src="${im}" alt="" draggable="false">` : '<span style="font-size:26px">👣</span>'}<b>${new Date(p.d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</b></div>` }) }).addTo(m);
    mk.on('click', () => { const s2 = document.getElementById('cdo-sel'), e = V2.esc; if (!s2) return; s2.innerHTML = `<div class="cdo-card cdo-win">${im ? `<img src="${im}" style="width:78px;flex:none">` : ''}<div style="flex:1;min-width:0"><div class="cdo-k" style="color:#A8762A">${fd(p.d)}${p.x && p.x.heure ? ' · ' + e(p.x.heure) : ''}</div><div style="font-size:15px;font-weight:800">${e(p.x ? V2.apTitre(p.x) : (p.sp || '') + ' · battue')}</div>${p.x ? `<div style="font-size:12px;color:#4B5B54;font-weight:600">${e(V2.apCond(p.x))}</div><div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="cdo-chip on" data-ap="voir" data-id="${e(p.x.id)}">Ouvrir</button><a class="cdo-chip" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}" target="_blank" rel="noopener">🧭 Y aller</a></div>` : ''}</div></div>`; }); });
  if (pts.length) m.fitBounds(L.latLngBounds(pts.map(p => [p.lat, p.lng])).pad(0.3), { maxZoom: 15 });
  else { const s2 = document.getElementById('cdo-sel'); if (s2) s2.innerHTML = '<div class="cdo-card" style="text-align:center;font-weight:700;color:#4B5B54">Aucune sortie placée pour l’instant. Tes prochaines sorties y apparaîtront avec ta position GPS.</div>'; }
  setTimeout(() => { try { m.invalidateSize(); } catch (e) {} }, 120);
};
V2.cdoBilan = () => {
  const e = V2.esc, cur = V2.apCur(), pr = V2.apPrises(), bt = V2.cdoBt(), all = pr.map(a => ({ sp: a.sp })).concat(bt.map(k => ({ sp: k.sp })));
  const dates = cur.flatMap(x => x.prises.map(() => x.date)).concat(bt.map(k => k.date)), ord = [6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5], noms = ['', 'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
  const cm = {}; dates.forEach(d => { const mth = +d.slice(5, 7); cm[mth] = (cm[mth] || 0) + 1; }); const mois = ord.filter(mth => [9, 10, 11, 12, 1, 2].includes(mth) || cm[mth]), mx = Math.max(1, ...mois.map(mth => cm[mth] || 0)), best = mois.slice().sort((a, b) => (cm[b] || 0) - (cm[a] || 0))[0];
  const fam = {}; all.forEach(o => { const f = V2.apFam(o.sp); fam[f] = (fam[f] || 0) + 1; }); const fl = Object.keys(fam).sort((a, b) => fam[b] - fam[a]), cols = ['#2b6b53', '#C9A24A', '#c2521a', '#8fb3c9', '#9a7bb5'];
  let off = 0; const C = 239, segs = fl.slice(0, 5).map((f, i) => { const v = fam[f] / Math.max(1, all.length) * C, r = `<circle r="38" fill="none" stroke="${cols[i]}" stroke-width="16" stroke-dasharray="${v} ${C}" stroke-dashoffset="${-off}"/>`; off += v; return r; }).join('');
  const poids = pr.map(a => +String(a.poids).replace(',', '.')).filter(n => n > 0), dist = pr.map(a => +a.dist).filter(n => n > 0), tro = V2.troListe ? V2.troListe() : [];
  const hb = [6, 8, 10, 12, 14, 16, 18, 20], hc = hb.map(() => 0); cur.forEach(x => { if (!x.heure || !x.prises.length) return; const h = +x.heure.slice(0, 2), i = hb.findIndex((b, k) => h >= b && h < (hb[k + 1] || 24)); if (i >= 0) hc[i] += x.prises.length; }); const hm = Math.max(1, ...hc), hi = hc.indexOf(Math.max(...hc));
  const dist7 = new Set(all.map(o => V2.apFam(o.sp))), def = [['🌅', 'Sorties avant 8 h', cur.filter(x => x.heure && x.heure < '08:00').length, 5], ['🗺', 'Sorties dans la saison', cur.length, 10], ['🦌', 'Une espèce différente', ['Sanglier', 'Chevreuil', 'Cerf', 'Biche', 'Isard', 'Mouflon'].filter(f => dist7.has(f)).length, 6]];
  return `${V2.cdoTabs('bilan')}
  <div class="cdo-card"><div class="cdo-k" style="color:#A8762A">Prélèvements par mois</div><div style="font-size:15px;font-weight:800">${dates.length ? noms[best] + ', ton meilleur mois' : 'Pas encore de prélèvement'}</div><div class="cdo-bars">${mois.map(mth => `<div class="${mth === best && cm[mth] ? 'on' : ''}" style="--h:${Math.max(4, (cm[mth] || 0) / mx * 100)}%"><span>${cm[mth] || ''}</span></div>`).join('')}</div><div class="cdo-lbls">${mois.map(mth => `<span>${noms[mth]}</span>`).join('')}</div></div>
  <div class="cdo-g2" style="margin-top:9px"><div class="cdo-card"><div class="cdo-k" style="color:#A8762A">Espèces</div><svg width="100%" height="104" viewBox="0 0 150 104"><g transform="translate(52 52)"><circle r="38" fill="none" stroke="#e8dfca" stroke-width="16"/>${segs}<text y="7" text-anchor="middle" font-weight="800" font-size="20" fill="#13251e">${all.length}</text></g>${fl.slice(0, 5).map((f, i) => `<g transform="translate(100 ${18 + i * 18})"><rect width="9" height="9" rx="2" fill="${cols[i]}"/><text x="13" y="8" font-size="9.5" font-weight="700" fill="#13251e">${e(f.slice(0, 9))} ${fam[f]}</text></g>`).join('')}</svg></div>
  <div class="cdo-card"><div class="cdo-k" style="color:#A8762A">Tes records</div>${[[poids.length ? Math.max(...poids) + ' kg' : '—', 'plus lourd'], [dist.length ? Math.max(...dist) + ' m' : '—', 'plus long tir'], [tro.length ? (tro[0].r.med ? tro[0].r.med[1] + ' ' : '') + tro[0].r.pts.toFixed(1).replace('.', ',') + ' pts' : '—', 'meilleur trophée']].map(([v, t]) => `<div style="font-size:14px;font-weight:800;margin-top:6px">${v}</div><div style="font-size:11px;color:#4B5B54;font-weight:600">${t}</div>`).join('')}</div></div>
  <div class="cdo-card" style="margin-top:9px"><div class="cdo-k" style="color:#A8762A">Tes heures gagnantes (sorties perso)</div><div class="cdo-hm">${hc.map(v => `<div style="background:${v ? `rgba(194,82,26,${.25 + .75 * v / hm})` : '#e8dfca'}"></div>`).join('')}</div><div class="cdo-lbls">${hb.map(b => `<span>${b}h</span>`).join('')}</div><div style="font-size:12px;font-weight:600;color:#4B5B54;margin-top:4px">${hc[hi] ? `👉 ${hc[hi]} de tes animaux entre <b>${hb[hi]} h et ${hb[hi] + 2} h</b>.` : 'Renseigne l’heure de tes sorties pour voir tes meilleurs moments.'}</div></div>
  <div class="cdo-card" style="margin-top:9px"><div class="cdo-k" style="color:#A8762A;margin-bottom:4px">Défis de la saison</div>${def.map(([ic, t, n, obj]) => `<div style="display:flex;gap:8px;align-items:center;margin-top:7px"><div class="cdo-badge${n >= obj ? '' : ' off'}">${ic}</div><div style="flex:1"><div style="font-size:13px;font-weight:800">${t}</div><div class="cdo-bar"><div style="width:${Math.min(100, n / obj * 100)}%"></div></div></div><b style="font-size:12px">${Math.min(n, obj)}/${obj}</b></div>`).join('')}</div>
  ${V2.troBilan ? V2.troBilan() : ''}
  <button type="button" class="btn btn-soft w-full text-sm py-3" data-cdo="v" data-v="details" style="margin-top:4px">📊 Tableau détaillé, PDF et sauvegarde</button>`;
};
V2.cdoExpress = () => { const A = V2.ap, X = A.xp || (A.xp = { sp: '', sx: '' }), e = V2.esc, sps = ['Sanglier', 'Chevreuil', 'Isard', 'Cerf', 'Biche', 'Mouflon'], cats = X.sp ? (V2.apCat[X.sp] || []) : [];
  return `<div id="cdo-xp" class="cdo-xp-bg" data-cdo="xp-close"><div class="cdo-xp"><div class="cdo-grab"></div><div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><div class="font-display" style="font-size:21px;font-weight:700;flex:1">Qu’as-tu prélevé ?</div><span class="cdo-mini" id="cdo-gps">📍 ${V2._xpPos ? 'GPS ±' + Math.round(V2._xpPos.acc || 0) + ' m' : 'GPS…'}</span></div>
    <div class="cdo-g3">${sps.map(sp => `<button type="button" data-cdo="xp-sp" data-v="${sp}" class="cdo-sb${X.sp === sp ? ' on' : ''}"><img src="${V2.cdoImg(sp)}" alt=""><b>${sp}</b></button>`).join('')}</div>
    ${cats.length ? `<div style="display:flex;gap:6px;margin-top:10px">${cats.map(c => `<button type="button" data-cdo="xp-sx" data-v="${e(c)}" class="btn ${X.sx === c ? '' : 'btn-soft'} text-sm py-2 flex-1">${e(c)}</button>`).join('')}</div>` : ''}
    <button type="button" data-cdo="xp-save" class="btn btn-accent w-full py-3" style="margin-top:12px;font-size:16px" ${X.sp ? '' : 'disabled'}>✓ Enregistrer</button>
    <div style="display:flex;gap:8px;margin-top:8px"><button type="button" data-cdo="xp-full" class="btn btn-soft text-xs py-2.5 flex-1">✍️ Plus de détails</button><button type="button" data-cdo="xp-sans" class="btn btn-soft text-xs py-2.5 flex-1">👣 Sortie sans prise</button></div>
    <div style="text-align:center;font-size:11.5px;font-weight:600;color:#6b7a72;margin-top:8px">Heure, position GPS, météo et bague se mettent tout seuls. Poids, distance, trophée : tu complètes plus tard.</div></div></div>`; };
V2.cdoGps = () => { try { navigator.geolocation.getCurrentPosition(p => { V2._xpPos = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: p.coords.accuracy, t: Date.now() }; const g = document.getElementById('cdo-gps'); if (g) g.textContent = '📍 GPS ±' + Math.round(p.coords.accuracy || 0) + ' m'; }, () => {}, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }); } catch (e) {} };
V2.cdoBagAuto = sp => { const f = V2.apFam(sp), x = V2.ap.draft; const b = V2.apBagCur().find(b => V2.apFam(b.sp) === f && V2.apFree(b, 0) > 0); return b ? b.id : ''; };
V2.cdoXpSave = async (sansPrise, complet) => { const A = V2.ap, X = A.xp || {}; const pos = V2._xpPos && Date.now() - V2._xpPos.t < 10 * 60000 ? { lat: V2._xpPos.lat, lng: V2._xpPos.lng } : null;
  A.draft = { ...V2.apNew(), prise: !sansPrise, prises: sansPrise ? [] : [{ ...V2.apAnimal(), sp: X.sp || 'Sanglier', sexe: X.sx || '' }], act: 0, pos };
  if (!sansPrise) A.draft.prises[0].bague = V2.cdoBagAuto(X.sp);
  A.xp = null; if (complet) { A.draft.prises = A.draft.prises.length ? A.draft.prises : [V2.apAnimal()]; A.view = 'form'; return V2.apDraw(); }
  await V2.apSave(); A.view = 'journal'; V2.apRedraw(); };
V2.apDrawOld = V2.apDraw;
V2.apDraw = () => {
  const d = document.getElementById('v2-ap'); if (!d) return; const A = V2.ap;
  if (A.view === 'liste') A.view = 'journal';
  if (['form', 'bagues', 'papiers'].includes(A.view)) return V2.apDrawOld();
  if (A.view === 'details' || A.view === 'bilan0') { A.view = 'bilan'; V2.apDrawOld(); A.view = 'details'; return; }
  if (!['accueil', 'journal', 'carte', 'bilan'].includes(A.view)) A.view = 'accueil';
  if (V2._gm && A.view !== 'carte') { try { V2._gm.remove(); } catch (e) {} V2._gm = null; }
  const corps = A.view === 'journal' ? V2.cdoJournal() : A.view === 'carte' ? V2.cdoCarte() : A.view === 'bilan' ? V2.cdoBilan() : V2.cdoAccueil();
  d.innerHTML = V2.apShell('📖 Mon Carnet d’Or', `<div class="cdo">${A.err ? '<div class="sheet text-xs font-bold text-[#b91c1c]">La mémoire de ce téléphone n’est pas accessible (navigation privée ?). Rien ne peut être enregistré.</div>' : ''}${V2.apFiltreHtml ? V2.apFiltreHtml() : ''}${A.view === 'accueil' ? V2.papRappel() : ''}${corps}<div style="height:76px"></div>${A.err ? '' : '<button type="button" class="cdo-fab" data-cdo="xp">＋ Sortie</button>'}${A.xp ? V2.cdoExpress() : ''}</div>`);
  if (A.view === 'carte') setTimeout(V2.cdoCarteInit, 30);
  if (A.view === 'accueil' && !A._cnt) { A._cnt = 1; V2.compte(d); }
};
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-cdo]'); if (!b || !document.getElementById('v2-ap')) return; const A = V2.ap, a = b.getAttribute('data-cdo'), v = b.getAttribute('data-v') || '';
  if (a === 'v') { A.view = v; return V2.apRedraw(); }
  if (a === 'jf') { A.jf = v; return V2.apRedraw(); }
  if (a === 'spf') { A.spf = v; A.view = 'journal'; return V2.apRedraw(); }
  if (a === 'mf') { A.mf = v; return V2.apRedraw(); }
  if (a === 'xp') { A.xp = { sp: '', sx: '' }; V2.cdoGps(); return V2.apRedraw(); }
  if (a === 'xp-close') { if (ev.target !== b) return; A.xp = null; return V2.apRedraw(); }
  if (a === 'xp-sp') { A.xp.sp = v; A.xp.sx = ''; return V2.apRedraw(); }
  if (a === 'xp-sx') { A.xp.sx = A.xp.sx === v ? '' : v; return V2.apRedraw(); }
  if (a === 'xp-save') { b.disabled = true; return V2.cdoXpSave(false, false); }
  if (a === 'xp-sans') return V2.cdoXpSave(true, false);
  if (a === 'xp-full') return V2.cdoXpSave(!A.xp.sp, true);
});
V2.fondSet = v => { try { localStorage.setItem('acca_fond_anime_v1', v ? '1' : '0'); } catch (e) {} if (v) V2.fondVideo(); else document.querySelectorAll('video.cdo-vid,.cdo-vid-t').forEach(x => { try { x.pause && x.pause(); } catch (e) {} x.remove(); }); V2.toast(v ? '✓ Fond animé activé' : 'Fond animé coupé : image fixe'); };
// ===== v331 : fond animé (vidéo en boucle) derrière l'appli et l'écran de connexion — chargé après l'ouverture =====
V2.fondVideo = () => {
  try {
    let off = false; try { off = localStorage.getItem('acca_fond_anime_v1') === '0'; } catch (e) {}
    if (off || matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return;
    const src = 'paysages/fond-anime.mp4' + (typeof IMG_V !== 'undefined' ? IMG_V : '');
    const mk = host => { if (!host || host.querySelector(':scope > .cdo-vid')) return; const v = document.createElement('video'); v.className = 'cdo-vid'; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.src = src;
      v.addEventListener('playing', () => v.classList.add('on'), { once: true }); host.insertBefore(v, host.firstChild === null ? null : host.firstChild.nextSibling); const t = document.createElement('div'); t.className = 'cdo-vid-t'; host.insertBefore(t, v.nextSibling); v.play().catch(() => {}); return v; };
    mk(document.getElementById('cdo-fond')); mk(document.getElementById('login-screen'));
    setInterval(() => document.querySelectorAll('video.cdo-vid').forEach(v => { const pe = v.parentElement, vis = !!pe && pe.getClientRects().length > 0 && getComputedStyle(pe).display !== 'none' && !pe.classList.contains('hidden'); if (!vis && !v.paused) v.pause(); else if (vis && v.paused) v.play().catch(() => {}); }), 3000); // la vidéo cachée ne tourne pas
    document.addEventListener('visibilitychange', () => document.querySelectorAll('video.cdo-vid').forEach(v => { if (document.hidden) v.pause(); else v.play().catch(() => {}); }));
  } catch (e) {}
};
// v334 : fond animé retiré (image fixe uniquement)
// ===== v333 : icônes illustrées (accueil, barre du bas, Carnet d'Or) =====
V2.icoSrc = n => 'images/icones/' + n + '.webp' + (typeof IMG_V !== 'undefined' ? IMG_V : '');
V2.icoTile = t => { t = stripAccents(String(t || '')).toLowerCase(); return /essentiel/.test(t) ? 'essentiel' : /meteo/.test(t) ? 'meteo' : /plan de chasse/.test(t) ? 'plan' : /bague/.test(t) ? 'bagues' : /consigne/.test(t) ? 'consignes' : /historique/.test(t) ? 'historique' : /^\s*carte/.test(t) ? 'zones' : /tableau/.test(t) ? 'tableau' : /equipe/.test(t) ? 'equipe' : /battue/.test(t) ? 'battue' : ''; };
V2.icoNav = { zones: 'jumelles', carnet: 'historique', carte: 'zones', gibier: 'sanglier', equipe: 'equipe', reglages: 'reglages', bilan: 'tableau', saison: 'tableau' };
V2.icoDecor = () => { try {
  document.querySelectorAll('.home-mega-tab').forEach(tb => { const ico = tb.querySelector('.mega-ico'); if (!ico) return; const tt = [...tb.children].find(x => x !== ico && !x.classList.contains('mega-sub')); const n = V2.icoTile(tt ? tt.textContent : tb.textContent); if (!n) { ico.dataset.ic = 'none'; return; } if (ico.dataset.ic === n) return; ico.dataset.ic = n; ico.classList.add('ico-img'); ico.innerHTML = `<img src="${V2.icoSrc(n)}" alt="" draggable="false">`; });
  document.querySelectorAll('#nav .nvb:not(.home)').forEach(b => { const l = b.querySelector('.nav-lbl'), k = l ? stripAccents(l.textContent).toLowerCase().trim() : '', n = V2.icoNav[k], sv = b.querySelector('svg'); if (!n) { b.dataset.ic = 'none'; return; } if (!sv || b.dataset.ic === n) return; b.dataset.ic = n; const im = document.createElement('img'); im.className = 'nav-ic'; im.src = V2.icoSrc(n); im.alt = ''; im.draggable = false; sv.replaceWith(im); });
  document.querySelectorAll('[data-ap-line]').forEach(e => { const c = e.closest('button,a,[onclick]'); if (!c || c.dataset.ic) return; const sv = c.querySelector('svg'); if (!sv) return; c.dataset.ic = 'carnet'; const im = document.createElement('img'); im.className = 'cdo-ic-img'; im.src = V2.icoSrc('carnet'); im.alt = ''; const tg = sv.parentNode && sv.parentNode.classList && sv.parentNode.classList.contains('emi') ? sv.parentNode : sv; tg.replaceWith(im); }); // v366 : l'icône 📖 devenue icône au trait est remplacée en entier (bien centrée)
} catch (e) {} };
(() => { let busy = false; new MutationObserver(() => { if (busy) return; busy = true; try { V2.icoDecor(); } finally { busy = false; } }).observe(document.body, { childList: true, subtree: true }); setTimeout(V2.icoDecor, 500); })(); // v341 : icônes posées avant l'affichage (plus de saut)
V2.mapFull = on => { const b = document.body; on = on === undefined ? !b.classList.contains('map-full') : Boolean(on); b.classList.toggle('map-full', on);
  const bt = document.getElementById('btn-map-full'); if (bt) bt.innerHTML = on ? '✕ Réduire la carte' : '⛶ Agrandir';
  [60, 350].forEach(t => setTimeout(() => { try { if (typeof map !== 'undefined' && map) map.invalidateSize(); } catch (e) {} try { if (V2.e3 && V2.e3.m) V2.e3.m.resize(); } catch (e) {} }, t)); };
V2._mfVu = false;
setInterval(() => { const v = document.getElementById('v-territoire'), pm = document.getElementById('ter-panel-map'), vis = Boolean(v && !v.classList.contains('hidden') && pm && !pm.classList.contains('hidden'));
  if (vis && !V2._mfVu) V2.mapFull(true); // v353 : l'onglet Carte s'ouvre directement en grand
  if (!vis && document.body.classList.contains('map-full')) V2.mapFull(false);
  V2._mfVu = vis; }, 250);
// v354 : bandeau « Installer l'application » (Android : en un geste ; iPhone : les 2 gestes à faire)
V2.isApp = () => Boolean((navigator.standalone === true) || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
V2.isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
V2.installBar = () => {
  try { if (V2.isApp() || document.getElementById('inst-bar')) return; const vu = Number(localStorage.getItem('acca_install_vu_v1') || 0); if (vu && Date.now() - vu < 3 * 864e5) return;
    const ios = V2.isIos(); if (!ios && !window._installEvt) return;
    const d = document.createElement('div'); d.id = 'inst-bar';
    d.innerHTML = `<img src="assets/icone-192.png" alt=""><div class="ib-t"><b>Installer Carnet d’Or</b><span>Sur l’écran d’accueil, comme une vraie application</span></div><button type="button" class="ib-ok">Installer</button><button type="button" class="ib-x" aria-label="Plus tard">✕</button>`;
    document.body.appendChild(d);
    d.querySelector('.ib-x').onclick = () => { try { localStorage.setItem('acca_install_vu_v1', String(Date.now())); } catch (e) {} d.remove(); };
    d.querySelector('.ib-ok').onclick = async () => {
      if (window._installEvt) { const ev = window._installEvt; window._installEvt = null; ev.prompt(); try { await ev.userChoice; } catch (e) {} d.remove(); return; }
      V2.installIos(); };
  } catch (e) {} };
V2.installIos = () => { if (document.getElementById('inst-ios')) return; const o = document.createElement('div'); o.id = 'inst-ios';
  const share = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  const plus = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#13251e" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  o.innerHTML = `<div class="ii-box"><div class="ii-h">Installer sur l’iPhone</div>
    <div class="ii-s"><span class="ii-n">1</span><span>Touche le bouton <b>Partager</b> ${share} en bas de Safari (ou en haut sur iPad).</span></div>
    <div class="ii-s"><span class="ii-n">2</span><span>Choisis <b>« Sur l’écran d’accueil »</b> ${plus} puis <b>Ajouter</b>.</span></div>
    <div class="ii-p">L’icône Carnet d’Or apparaît sur ton écran d’accueil : ouvre l’application depuis cette icône.</div>
    <button type="button" class="ii-ok">J’ai compris</button></div><div class="ii-arrow">⬇</div>`;
  o.onclick = e => { if (e.target === o || e.target.classList.contains('ii-ok')) o.remove(); }; document.body.appendChild(o); };
setTimeout(V2.installBar, 1500);
// v359 : carte hors réseau — télécharge le fond IGN (plan + photo) du territoire sur le téléphone
V2.offKey = 'acca_offmap_v2'; // v378 : nouvelle base de carte (l'ancienne ralentissait l'iPhone) : à retélécharger une fois
V2.offList = () => {
  const pts = []; (Array.isArray(s.mossetPts) ? s.mossetPts : []).forEach(p => { if (Array.isArray(p)) pts.push(p); });
  const zp = []; (s.zones || []).forEach(z => (z && Array.isArray(z.pts) ? z.pts : []).forEach(p => { if (Array.isArray(p)) zp.push(p); }));
  (s.postes || []).forEach(p => { if (p && isFinite(p.lat) && isFinite(p.lng)) zp.push([+p.lat, +p.lng]); });
  let base = pts.length >= 3 ? pts : zp;
  if (base.length < 2) { try { const b = map.getBounds(); base = [[b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]]; } catch (e) { return []; } }
  const box = a => { let s0 = 90, n0 = -90, w0 = 180, e0 = -180; a.forEach(([la, ln]) => { s0 = Math.min(s0, la); n0 = Math.max(n0, la); w0 = Math.min(w0, ln); e0 = Math.max(e0, ln); }); const pl = (n0 - s0) * 0.08, pg = (e0 - w0) * 0.08; return [s0 - pl, w0 - pg, n0 + pl, e0 + pg]; };
  const tx = (ln, z) => Math.floor((ln + 180) / 360 * 2 ** z), ty = (la, z) => { const r = la * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
  const out = [], add = (b, z0, z1) => { for (let z = z0; z <= z1; z++) { const x0 = tx(b[1], z), x1 = tx(b[3], z), y0 = ty(b[2], z), y1 = ty(b[0], z); for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) [IGN_PLAN_URL, IGN_ORTHO_URL].forEach(t => out.push(t.replace('{z}', z).replace('{y}', y).replace('{x}', x))); } };
  add(box(base), 11, 16); if (zp.length >= 2) add(box(zp), 17, 17);
  return [...new Set(out)];
};
V2.offInfo = () => { try { return JSON.parse(localStorage.getItem(V2.offKey) || 'null'); } catch (e) { return null; } };
V2.offCard = () => { const i = V2.offInfo(), on = V2._offRun, n = V2.offList().length, mo = Math.round(n * 22 / 1024);
  if (i && !on && !window._offOpen) return `<div class="sheet"><button type="button" onclick="window._offOpen=true;renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#15803d]">✓ Enregistrée le ${new Date(i.at).toLocaleDateString('fr-FR')}</div><div class="font-display font-extrabold text-base text-[#13251e]">🗺 Carte hors réseau</div></div><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">▼ Voir</span></button></div>`;
  return `<div class="sheet space-y-2" style="border-top:4px solid #153b2e">${i && !on ? `<button type="button" onclick="window._offOpen=false;renderAll()" class="float-right px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">▲ Fermer</button>` : ''}
    <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Montagne · sans réseau</div>
    <h2 class="font-display font-extrabold text-base text-[#13251e]">🗺 Carte hors réseau</h2>
    <div class="text-xs text-slate-600">Enregistre le fond de carte IGN (plan et photo) du territoire sur ce téléphone. À faire à la maison, en wifi. Ensuite, sans réseau, la carte s’affiche quand même.</div>
    <div id="off-st" class="text-xs font-extrabold text-[#13251e]">${on ? 'Téléchargement…' : i ? `✓ Carte enregistrée le ${new Date(i.at).toLocaleDateString('fr-FR')} (${i.ok} morceaux)` : 'Pas encore enregistrée sur ce téléphone.'}</div>
    <div style="height:9px;border-radius:9px;background:rgba(0,0,0,.08);overflow:hidden"><div id="off-bar" style="height:100%;width:${on ? Math.round(V2._offRun.d / V2._offRun.n * 100) : i ? 100 : 0}%;background:#15803d"></div></div>
    <button type="button" onclick="${on ? 'V2.offStop()' : 'V2.offDl()'}" class="btn w-full text-sm py-2 ${on ? 'btn-soft' : ''}">${on ? '✕ Arrêter' : (i ? '↻ Mettre à jour la carte' : '⬇ Télécharger la carte') + ` (environ ${mo} Mo)`}</button>
  </div>`; };
V2.offUi = () => { const R = V2._offRun, st = document.getElementById('off-st'), bar = document.getElementById('off-bar'); if (!R) return; if (st) st.textContent = 'Téléchargement… ' + R.d + ' / ' + R.n + (R.err ? ' · ' + R.err + ' en échec' : ''); if (bar) bar.style.width = Math.round(R.d / R.n * 100) + '%'; };
V2.offStop = () => { if (V2._offRun) V2._offRun.stop = true; };
V2.offDl = async () => {
  if (V2._offRun) return; if (!('indexedDB' in window)) return alert('Ce téléphone ne permet pas d’enregistrer la carte.');
  if (navigator.onLine === false) return alert('Il faut du réseau (wifi de préférence) pour télécharger la carte.');
  const list = V2.offList(); if (!list.length) return alert('Territoire introuvable : ouvre d’abord la carte une fois.');
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {} // v376 : demande au téléphone de ne pas effacer la carte
  const db = await new Promise((ok, ko) => { const r = indexedDB.open('acca-offmap', 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }).catch(() => null);
  if (!db) return alert('Ce téléphone ne permet pas d’enregistrer la carte.');
  const has = k => new Promise(ok => { const q = db.transaction('t').objectStore('t').getKey(k); q.onsuccess = () => ok(q.result !== undefined); q.onerror = () => ok(false); });
  const put = (k, v) => new Promise(ok => { const tx = db.transaction('t', 'readwrite'); tx.objectStore('t').put(v, k); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); });
  const c = { match: async u => (await has(u)) || null, put: async (u, r) => put(u, { b: await r.blob(), ty: r.headers.get('content-type') || 'image/png' }) }; const R = V2._offRun = { n: list.length, d: 0, ok: 0, err: 0, stop: false }; renderAll();
  let i = 0; const worker = async () => { while (!R.stop && i < list.length) { const u = list[i++];
      try { if (await c.match(u)) { R.ok++; } else { const r = await fetch(u, { mode: 'cors' }); if (r && r.ok) { await c.put(u, r); R.ok++; } else R.err++; } } catch (e) { R.err++; }
      R.d++; if (R.d % 10 === 0 || R.d === R.n) V2.offUi(); } };
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  const fin = !R.stop; V2._offRun = null;
  if (R.ok) { try { localStorage.setItem(V2.offKey, JSON.stringify({ at: Date.now(), ok: R.ok })); } catch (e) {} }
  renderAll(); if (fin) alert(R.err ? `Carte enregistrée en partie (${R.ok} morceaux, ${R.err} en échec). Relance quand le réseau est meilleur.` : '✓ Carte enregistrée sur ce téléphone. Elle s’affichera même sans réseau (fond IGN).');
};
// v361 : harmonisation — les émojis des titres et boutons deviennent des icônes au trait (Lucide, licence ISC), couleur du texte
V2.EMI = {"🎯":"<circle cx=\"12\" cy=\"12\" r=\"10\" /> <circle cx=\"12\" cy=\"12\" r=\"6\" /> <circle cx=\"12\" cy=\"12\" r=\"2\" />","🗺":"<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\" /> <path d=\"M15 5.764v15\" /> <path d=\"M9 3.236v15\" />","📍":"<path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\" /> <circle cx=\"12\" cy=\"10\" r=\"3\" />","💾":"<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\" /> <path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\" /> <path d=\"M7 3v4a1 1 0 0 0 1 1h7\" />","✏":"<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /> <path d=\"m15 5 4 4\" />","🔔":"<path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" />","👥":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" />","🔒":"<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\" /> <path d=\"M7 11V7a5 5 0 0 1 10 0v4\" />","🐕":"<path d=\"M11.25 16.25h1.5L12 17z\" /> <path d=\"M16 14v.5\" /> <path d=\"M4.42 11.247A13.2 13.2 0 0 0 4 14.556C4 18.728 7.582 21 12 21s8-2.272 8-6.444a11.7 11.7 0 0 0-.493-3.309\" /> <path d=\"M8 14v.5\" /> <path d=\"M8.5 8.5c-.384 1.05-1.083 2.028-2.344 2.5-1.931.722-3.576-.297-3.656-1-.113-.994 1.177-6.53 4-7 1.923-.321 3.651.845 3.651 2.235A7.5 7.5 0 0 1 14 5.277c0-1.39 1.844-2.598 3.767-2.277 2.823.47 4.113 6.006 4 7-.08.703-1.725 1.722-3.656 1-1.261-.472-1.855-1.45-2.239-2.5\" />","🏆":"<path d=\"M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2\" /> <path d=\"M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2\" /> <path d=\"M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3\" /> <path d=\"M4 22h16\" /> <path d=\"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z\" /> <path d=\"M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3\" />","✅":"<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m16 9-5.5 5.5L8 12\" />","📋":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /> <path d=\"M12 11h4\" /> <path d=\"M12 16h4\" /> <path d=\"M8 11h.01\" /> <path d=\"M8 16h.01\" />","⚠":"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /> <path d=\"M12 9v4\" /> <path d=\"M12 17h.01\" />","✍":"<path d=\"m21 17-2.156-1.868A.5.5 0 0 0 18 15.5v.5a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1c0-2.545-3.991-3.97-8.5-4a1 1 0 0 0 0 5c4.153 0 4.745-11.295 5.708-13.5a2.5 2.5 0 1 1 3.31 3.284\" /> <path d=\"M3 21h18\" />","🏷":"<path d=\"M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z\" /> <circle cx=\"7.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />","🗑":"<path d=\"M10 11v6\" /> <path d=\"M14 11v6\" /> <path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" /> <path d=\"M3 6h18\" /> <path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" />","➕":"<path d=\"M5 12h14\" /> <path d=\"M12 5v14\" />","📖":"<path d=\"M12 5v16\" /> <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />","👣":"<path d=\"M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0\" /> <path d=\"M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0\" /> <path d=\"M16 17h4\" /> <path d=\"M4 13h4\" />","📅":"<path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" />","🛰":"<path d=\"m13.5 6.5-3.148-3.148a1.205 1.205 0 0 0-1.704 0L6.352 5.648a1.205 1.205 0 0 0 0 1.704L9.5 10.5\" /> <path d=\"M16.5 7.5 19 5\" /> <path d=\"m17.5 10.5 3.148 3.148a1.205 1.205 0 0 1 0 1.704l-2.296 2.296a1.205 1.205 0 0 1-1.704 0L13.5 14.5\" /> <path d=\"M9 21a6 6 0 0 0-6-6\" /> <path d=\"M9.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l4.296-4.296a1.205 1.205 0 0 0 0-1.704l-2.296-2.296a1.205 1.205 0 0 0-1.704 0z\" />","✉":"<path d=\"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7\" /> <rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\" />","🔑":"<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" /> <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />","🏠":"<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />","🖨":"<path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\" /> <path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\" /> <rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\" />","🌅":"<path d=\"M12 3v6\" /> <path d=\"M16 17a4 4 0 0 0-8 0\" /> <path d=\"m19.07 9.93-1.41 1.41\" /> <path d=\"M2 17h2\" /> <path d=\"M20 17h2\" /> <path d=\"M22 21H2\" /> <path d=\"m4.93 9.93 1.41 1.41\" /> <path d=\"m9 6 3-3 3 3\" />","📊":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /> <path d=\"M18 17V9\" /> <path d=\"M13 17V5\" /> <path d=\"M8 17v-3\" />","👤":"<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" /> <circle cx=\"12\" cy=\"7\" r=\"4\" />","📷":"<path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\" /> <circle cx=\"12\" cy=\"13\" r=\"3\" />","📄":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path d=\"M10 9H8\" /> <path d=\"M16 13H8\" /> <path d=\"M16 17H8\" />","📞":"<path d=\"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384\" />","🏔":"<path d=\"m4.557 12.585 3.161 3.1a1 1 0 0 0 1.475-.082l1.835-2.248a1 1 0 0 1 1.49-.068l1.407 1.438a1 1 0 0 0 1.347.076l3.821-3.114\" /> <path d=\"M9.895 2.553a1 1 0 0 0-1.777-.021l-.06.135-6 17A1 1 0 0 0 3.001 21h18a1 1 0 0 0 .941-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z\" />","🎖":"<path d=\"M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15\" /> <path d=\"M11 12 5.12 2.2\" /> <path d=\"m13 12 5.88-9.8\" /> <path d=\"M8 7h8\" /> <circle cx=\"12\" cy=\"17\" r=\"5\" /> <path d=\"M12 18v-2h-.5\" />","🧭":"<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z\" />","⚙":"<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" />","📚":"<path d=\"m16 6 4 14\" /> <path d=\"M12 6v14\" /> <path d=\"M8 8v12\" /> <path d=\"M4 4v16\" />","💨":"<path d=\"M12.8 19.6A2 2 0 1 0 14 16H2\" /> <path d=\"M17.5 8a2.5 2.5 0 1 1 2 4H2\" /> <path d=\"M9.8 4.4A2 2 0 1 1 11 8H2\" />","🌇":"<path d=\"M12 9V3\" /> <path d=\"m15 6-3 3-3-3\" /> <path d=\"M16 17a4 4 0 0 0-8 0\" /> <path d=\"m19.07 9.93-1.41 1.41\" /> <path d=\"M2 17h2\" /> <path d=\"M20 17h2\" /> <path d=\"M22 21H2\" /> <path d=\"m4.93 9.93 1.41 1.41\" />","✨":"<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" /> <path d=\"M20 2v4\" /> <path d=\"M22 4h-4\" /> <circle cx=\"4\" cy=\"20\" r=\"2\" />","📱":"<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\" ry=\"2\" /> <path d=\"M12 18h.01\" />","🎟":"<path d=\"M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z\" /> <path d=\"M13 5v2\" /> <path d=\"M13 17v2\" /> <path d=\"M13 11v2\" />","📤":"<path d=\"M12 3v12\" /> <path d=\"m17 8-5-5-5 5\" /> <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />","🚪":"<path d=\"m16 17 5-5-5-5\" /> <path d=\"M21 12H9\" /> <path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" />","🚨":"<path d=\"M7 18v-6a5 5 0 1 1 10 0v6\" /> <path d=\"M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z\" /> <path d=\"M21 12h1\" /> <path d=\"M18.5 4.5 18 5\" /> <path d=\"M2 12h1\" /> <path d=\"M12 2v1\" /> <path d=\"m4.929 4.929.707.707\" /> <path d=\"M12 12v6\" />","🛠":"<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z\" />","✋":"<path d=\"M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2\" /> <path d=\"M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2\" /> <path d=\"M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8\" /> <path d=\"M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15\" />","🌲":"<path d=\"M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0\" /> <path d=\"M7 16v6\" /> <path d=\"M13 19v3\" /> <path d=\"M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5\" />","🌤":"<path d=\"M12 2v2\" /> <path d=\"m4.93 4.93 1.41 1.41\" /> <path d=\"M20 12h2\" /> <path d=\"m19.07 4.93-1.41 1.41\" /> <path d=\"M15.947 12.65a4 4 0 0 0-5.925-4.128\" /> <path d=\"M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6\" />","💧":"<path d=\"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7\" />","🔀":"<path d=\"m18 14 4 4-4 4\" /> <path d=\"m18 2 4 4-4 4\" /> <path d=\"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22\" /> <path d=\"M2 6h1.972a4 4 0 0 1 3.6 2.2\" /> <path d=\"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45\" />","📴":"<path d=\"M10.1 13.9a14 14 0 0 0 3.732 2.668 1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 18 18 0 0 1-12.728-5.272\" /> <path d=\"M22 2 2 22\" /> <path d=\"M4.76 13.582A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 .244.473\" />","🚧":"<rect x=\"2\" y=\"6\" width=\"20\" height=\"8\" rx=\"1\" /> <path d=\"M17 14v7\" /> <path d=\"M7 14v7\" /> <path d=\"M17 3v3\" /> <path d=\"M7 3v3\" /> <path d=\"M10 14 2.3 6.3\" /> <path d=\"m14 6 7.7 7.7\" /> <path d=\"m8 6 8 8\" />","📩":"<path d=\"M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0z\" /> <path d=\"m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10\" />","🪪":"<path d=\"M13 19a4 4 0 0 0-8 0\" /> <path d=\"M16 10h2\" /> <path d=\"M16 14h2\" /> <circle cx=\"9\" cy=\"12\" r=\"3\" /> <rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\" />","📁":"<path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\" />","🔄":"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /> <path d=\"M21 3v5h-5\" /> <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /> <path d=\"M8 16H3v5\" />","🛡":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" />","⛰":"<path d=\"M9.895 2.553a1 1 0 0 0-1.777-.021l-.061.135-6 17A1 1 0 0 0 3 21h18a1 1 0 0 0 .942-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z\" />","🔐":"<circle cx=\"12\" cy=\"16\" r=\"1\" /> <rect x=\"3\" y=\"10\" width=\"18\" height=\"12\" rx=\"2\" /> <path d=\"M7 10V7a5 5 0 0 1 10 0v3\" />","🏛":"<path d=\"M10 18v-7\" /> <path d=\"M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z\" /> <path d=\"M14 18v-7\" /> <path d=\"M18 18v-7\" /> <path d=\"M3 22h18\" /> <path d=\"M6 18v-7\" />","📎":"<path d=\"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551\" />","📡":"<line x1=\"2\" x2=\"5\" y1=\"12\" y2=\"12\" /> <line x1=\"19\" x2=\"22\" y1=\"12\" y2=\"12\" /> <line x1=\"12\" x2=\"12\" y1=\"2\" y2=\"5\" /> <line x1=\"12\" x2=\"12\" y1=\"19\" y2=\"22\" /> <circle cx=\"12\" cy=\"12\" r=\"7\" />","🚶":"<path d=\"M12 8v6\" /> <path d=\"m16 21-.59-1.27A32.6 32.6 0 0 0 12 14a32.6 32.6 0 0 0-3.41 5.73L8 21\" /> <path d=\"M5 6s3.5 2 7 2 7-2 7-2\" /> <circle cx=\"12\" cy=\"4\" r=\"1\" fill=\"currentColor\" />","🛑":"<path d=\"m15 9-6 6\" /> <path d=\"M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z\" /> <path d=\"m9 9 6 6\" />"};
V2.EMI_ANI = { '🐗': 'sanglier', '🦌': 'cerf' };
V2._emRe = new RegExp('(' + Object.keys(V2.EMI).concat(Object.keys(V2.EMI_ANI)).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'g');
V2.emSkip = el => { for (let p = el; p && p !== document.body; p = p.parentNode) { const t = p.nodeName; if (t === 'OPTION' || t === 'SELECT' || t === 'TEXTAREA' || t === 'INPUT' || t === 'SCRIPT' || t === 'STYLE' || t === 'TITLE' || t === 'svg' || (p.classList && (p.classList.contains('no-emi') || p.classList.contains('leaflet-marker-icon') || p.classList.contains('maplibregl-marker')))) return true; } return false; };
V2.emDecor = root => { try {
  if (!root || !V2._emRe) return; V2._emRe.lastIndex = 0; if (!V2._emRe.test(root.textContent || '')) return; // v369 : rien à remplacer → on ne parcourt pas
  const w = document.createTreeWalker(root.nodeType === 3 ? root.parentNode : root, NodeFilter.SHOW_TEXT), list = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) { V2._emRe.lastIndex = 0; if (V2._emRe.test(n.nodeValue) && !V2.emSkip(n.parentNode)) list.push(n); }
  list.forEach(n => { const f = document.createDocumentFragment(), str = n.nodeValue; let last = 0; V2._emRe.lastIndex = 0; let m;
    while ((m = V2._emRe.exec(str))) { if (m.index > last) f.appendChild(document.createTextNode(str.slice(last, m.index)));
      const k = m[1]; if (V2.EMI_ANI[k]) { const im = document.createElement('img'); im.className = 'emi emi-img'; im.alt = ''; im.setAttribute('data-em', k); im.src = 'images/icones/' + V2.EMI_ANI[k] + '.webp'; f.appendChild(im); }
      else { const sp = document.createElement('span'); sp.className = 'emi'; sp.setAttribute('aria-hidden', 'true'); sp.setAttribute('data-em', k); sp.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + V2.EMI[k] + '</svg>'; f.appendChild(sp); }
      last = m.index + m[0].length; let nx = str.slice(last, last + 1); if (nx === ' ') { f.appendChild(document.createTextNode(' ')); last++; } }
    if (last < str.length) f.appendChild(document.createTextNode(str.slice(last)));
    n.parentNode.replaceChild(f, n); });
} catch (e) {} };
V2.emObs = new MutationObserver(ms => { if (V2._emOff) return; ms.forEach(m => { m.addedNodes.forEach(x => { if (x.nodeType === 1 || x.nodeType === 3) V2.emDecor(x); }); if (m.type === 'characterData') V2.emDecor(m.target); }); });
V2.emObs.observe(document.body, { childList: true, subtree: true, characterData: true }); V2.emDecor(document.body);
// v363 : application restée ouverte depuis le matin : à midi, elle passe d'elle-même à l'après-midi
setInterval(() => { try { if (window._manualSessionOverride || typeof D === 'undefined' || D !== toIsoLocal(new Date()) || SESS !== '1' || getTimeBasedSession(new Date()) !== '2') return; SESS = '2'; if (typeof syncMapLayers === 'function') syncMapLayers(); renderAll(); } catch (e) {} }, 60000);
setTimeout(V2.apLoad, 300); setInterval(() => { try { const me = getCurrentHunter(), k = me ? V2.apKeyOf(me.id) : ''; if (k !== V2.ap.key) { V2.apClose(); V2.apLoad(); } } catch (e) {} }, 2000);
// ===== v268 : paysage d'accueil (dessin original), il suit l'heure du jour =====
V2.sun = () => { // lever et coucher approximatifs pour la commune, en heures locales
  const n = new Date(), d = Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 864e5), la = (Number(s.weatherLat) || 42.6) * Math.PI / 180, lo = Number(s.weatherLng) || 2.4, de = -0.4093 * Math.cos(2 * Math.PI * (d + 10) / 365), h = Math.acos(Math.max(-1, Math.min(1, -Math.tan(la) * Math.tan(de)))) * 12 / Math.PI, mid = 12 - lo / 15 - n.getTimezoneOffset() / 60;
  return [mid - h, mid + h];
};
V2.phase = () => { const n = new Date(), h = n.getHours() + n.getMinutes() / 60, [a, b] = V2.sun(); return h < a - 0.7 || h > b + 0.8 ? 'nuit' : h < a + 1.3 ? 'aube' : h > b - 1.5 ? 'soir' : 'jour'; };
V2.PAYS = ['aube', 'jour', 'soir', 'nuit', 'gris', 'neige', 'nuitgris'];
V2.wcode = () => { if (V2._hw) return Number(V2._hw.weather_code); try { const o = JSON.parse(localStorage.getItem('cdo_meteo') || 'null'); if (o && Date.now() - o.t < 3 * 3600e3) return Number(o.c); } catch (e) {} return null; };
V2.pays = () => { // image selon l'heure et le temps qu'il fait
  const ph = V2.phase(), c = V2.wcode(), nu = ph === 'nuit';
  const neige = [71, 73, 75, 77, 85, 86].includes(c), pluie = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95, brume = c === 45 || c === 48, couvert = c === 3;
  const img = neige ? (nu ? 'nuitgris' : 'neige') : (pluie || brume || couvert) ? (nu ? 'nuitgris' : 'gris') : ph;
  return { img, fx: neige ? 'neige' : pluie ? 'pluie' : brume ? 'brume' : '' };
};
V2.TEINTE = { aube: 'rgba(120,70,110,.24)', jour: 'rgba(0,0,0,0)', soir: 'rgba(150,60,20,.30)', nuit: 'rgba(3,10,32,.70)' }; // v317 : ambiances plus marquées
V2.paint = () => {
  try {
    const b = document.body, va = b.classList.contains('theme-forest');
    b.classList.toggle('cdo-vallee', va);
    if (va) {
      let fd = document.getElementById('cdo-fond'); if (!fd) { fd = document.createElement('div'); fd.id = 'cdo-fond'; fd.setAttribute('aria-hidden', 'true'); fd.innerHTML = '<div class="fx"></div>'; b.prepend(fd); }
      const p = V2.pays(), ph = V2.phase(), gris = p.img === 'gris' || p.img === 'nuitgris' || p.img === 'neige';
      fd.style.setProperty('--cdo-teinte', gris ? (ph === 'nuit' ? 'rgba(10,16,26,.66)' : 'rgba(120,130,135,.32)') : V2.TEINTE[ph]);
      fd.firstChild.className = 'fx' + (p.fx ? ' fx-' + p.fx : (!gris && ph !== 'jour' ? ' fx-' + (ph === 'nuit' ? 'etoiles' : ph) : '')); // v317 : ciel rosé à l'aube, doré le soir, étoilé la nuit
      return;
    }
    const p = V2.pays(), root = document.documentElement, u = 'url("paysages/' + p.img + '.webp")';
    if (root.style.getPropertyValue('--cdo-img') !== u) root.style.setProperty('--cdo-img', u);
    const hd = document.getElementById('main-hdr'); if (!hd) return; hd.classList.add('cdo-pays'); const ofd = document.getElementById('cdo-fond'); if (ofd) ofd.remove();
    const hr = hd.getBoundingClientRect(), W = Math.round(hr.width); root.style.setProperty('--cdo-w', W + 'px');
    document.querySelectorAll('.cdo-hero').forEach(h => {
      const sc = h.closest('section'), b = h.getBoundingClientRect(), top = b.top + (sc ? sc.scrollTop : 0) - hr.top;
      const bg = h.querySelector('.bg'); if (bg) { bg.style.backgroundSize = W + 'px auto'; bg.style.backgroundPosition = Math.round(hr.left - b.left) + 'px ' + Math.round(-top) + 'px'; }
      const fx = h.querySelector('.fx'); if (fx) fx.className = 'fx' + (p.fx ? ' fx-' + p.fx : '');
    });
  } catch (e) {}
};
V2._hw = null; V2._hwAt = 0; V2._hwTry = 0;
V2.heroW = () => V2._hw ? `<b>${Math.round(V2._hw.temperature_2m)} °C${V2.heroPill()}</b>${V2.esc(describeWeatherCode(V2._hw.weather_code).replace(/^\S+\s/, ''))} · ${Math.round(V2._hw.wind_speed_10m)} km/h ${V2.esc(windDegToDir(V2._hw.wind_direction_10m))}` : '<b>Météo' + V2.heroPill() + '</b>Voir les prévisions';
// v383 : l'heure de fin de traque notée dans le carnet est passée → la chasse n'est plus « en cours »
V2.traqueFinie = x => { try { const fin = parseTimeToMinutes(String(x && x.heureFinTraque || '').trim()); if (fin === null) return false; const deb = parseTimeToMinutes(String(x.heureDebutTraque || '').trim()), n = new Date(), now = n.getHours() * 60 + n.getMinutes(); if (deb !== null && fin < deb) return now > fin && now < deb; return now > fin; } catch (e) { return false; } };
// v301 : une chasse est en cours aujourd'hui (carnet créé et pas encore clôturé)
V2.chasseEnCours = () => { try { const d = V2.apToday(), b = s.battues && s.battues[d]; if (!b || (s.deletedBattues && s.deletedBattues[d])) return false; return Object.entries(b.sessions || {}).some(([sn, x]) => x && !x.heureCloture && !V2.traqueFinie(x) && !(s.deletedBattueSessions && s.deletedBattueSessions[d + '_' + sn]) && (x.zoneId || x.published || x.heureDebutTraque || Object.values(x.as || {}).some(Boolean) || (x.trackers || []).length)); } catch (e) { return false; } };
V2.liveTick = () => { const on = Boolean((loggedHunterId || (typeof V2 !== 'undefined' && V2.adminOn)) && !forceWelcomeGate && V2.chasseEnCours()), el = document.getElementById('hdr-live'); if (el) { el.classList.toggle('hidden', !on); el.classList.toggle('inline-flex', on); } };
setTimeout(V2.liveTick, 1500); setInterval(V2.liveTick, 5000);
V2.heroPill = () => { try { const t0 = V2.apToday(), n = getUpcomingHuntDays(t0, 1)[0]; if (!n) return ''; const d = new Date(n.iso + 'T12:00:00'), k = Math.round((d - new Date(t0 + 'T12:00:00')) / 864e5); const txt = V2.chasseEnCours() ? '● Chasse en cours' : k === 0 ? 'Chasse aujourd’hui' : k === 1 ? 'Chasse demain' : 'Chasse ' + d.toLocaleDateString('fr-FR', { weekday: 'long' }) + (k > 6 ? ' ' + d.getDate() : ''); return '<span class="hero-pill">' + V2.esc(txt) + '</span>'; } catch (e) { return ''; } };
V2.heroMeteo = async () => {
  const now = Date.now(); if (now - V2._hwAt < 20 * 60000 || now - V2._hwTry < 60000) return; V2._hwTry = now;
  try { const x = await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + (Number(s.weatherLat) || 42.6692) + '&longitude=' + (Number(s.weatherLng) || 2.3489) + '&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m&timezone=auto')).json(); if (x && x.current && Number.isFinite(x.current.temperature_2m)) { V2._hw = x.current; V2._hwAt = now; try { localStorage.setItem('cdo_meteo', JSON.stringify({ c: x.current.weather_code, t: now })); } catch (e) {} V2.paint(); document.querySelectorAll('[data-hero-w]').forEach(e => { e.innerHTML = V2.heroW(); }); } } catch (e) {}
};
V2.hero = me => {
  setTimeout(V2.heroMeteo, 400); setTimeout(V2.paint, 0); setTimeout(V2.paint, 300); const n = new Date(), h = n.getHours(), dt = n.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<div class="cdo-hero"><div class="bg"></div><div class="fx"></div><div class="hrow"><div class="tx"><div class="bj">${h >= 18 || h < 4 ? 'Bonsoir' : 'Bonjour'}${me ? ' ' + V2.esc(me.prenom || hn(me)) : ''}</div></div><div class="ch"><button type="button" data-hero-w onclick="selectHomeRubrique('meteo')">${V2.heroW()}</button></div></div></div>`;
};
V2.bravo = () => { const o = document.createElement('div'); o.className = 'cdo-ok'; o.setAttribute('aria-hidden', 'true'); o.innerHTML = '<div><svg width="70" height="70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>'; document.body.appendChild(o); setTimeout(() => o.remove(), 1500); };
// ===== v265 : accès admin (identifiant « admin »). Le code est vérifié par le serveur, il n'est écrit nulle part ici. =====
V2.adminKey = 'acca_admin_sess'; V2.adminFlag = 'acca_admin_device';
V2.adminSess = () => { try { const x = sessionStorage.getItem(V2.adminKey) || ''; return Number(x.split('.')[0]) > Date.now() ? x : ''; } catch (e) { return ''; } };
V2.adminCall = async (p, o) => { const r = await fetch(V2.WORKER_URL + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }); let j = {}; try { j = await r.json(); } catch (e) {} return { ...j, status: r.status }; };
V2.adminLogin = async (code, say) => {
  if (!code) return say('Saisissez votre code admin.');
  say('⏳ Vérification…');
  let x; try { x = await V2.adminCall('/login', { login: 'admin', code }); } catch (e) { return say('Pas de réseau pour l’instant : vérifie ta connexion et réessaie.'); }
  if (x.ok && x.token && V2.fbAuth) await V2.fbAuth(x.token);
  if (x.status === 401 || x.status === 503) return say('Accès admin pas encore installé sur le serveur Cloudflare.');
  if (!x.ok || !x.admin || !x.s) return say(x.status === 429 ? 'Trop d’essais : attendez 15 minutes.' : 'Code admin incorrect.');
  try { sessionStorage.setItem(V2.adminKey, x.s); sessionStorage.setItem('acca_admin_from', ACTIVE_INSEE); localStorage.setItem(V2.adminFlag, '1'); } catch (e) {}
  say(''); if ($('login-pin')) $('login-pin').value = ''; V2.adminStart(); V2.adminOpen();
};
V2.adminStart = () => {
  V2.adminOn = true; loggedHunterId = '__admin__'; loggedHunterLogin = ''; loggedHunterName = ''; activeRoleMode = 'chief'; forceWelcomeGate = false;
  updateLoginVisibility(); renderAll(); go('chef'); V2.adminPill();
};
V2.adminPill = () => {
  if (document.getElementById('admin-pill')) return;
  const b = document.createElement('button'); b.id = 'admin-pill'; b.type = 'button'; b.onclick = () => V2.adminOpen();
  b.style.cssText = 'position:fixed;right:10px;bottom:170px;z-index:2390;background:#13251e;color:#F6D58E;border:2px solid #D9C9A0;border-radius:99px;padding:9px 14px;font:800 12px "Plus Jakarta Sans",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)';
  b.textContent = '🛡️ Admin · ' + getHeaderCommuneName(); document.body.appendChild(b);
};
V2.adminGo = insee => { // ouvre une commune comme chef, sans y créer de compte
  if (!COMMUNES_66.some(c => c[0] === insee)) return;
  if (insee === ACTIVE_INSEE) { closeModal(); go('chef'); return; }
  try { persistLocalStateNow(); } catch (e) {}
  try { localStorage.setItem(ACTIVE_COMMUNE_KEY, insee); } catch (e) {} location.reload();
};
V2.adminQuit = () => { try { const f = sessionStorage.getItem('acca_admin_from'); sessionStorage.removeItem(V2.adminKey); sessionStorage.removeItem('acca_admin_from'); if (f) localStorage.setItem(ACTIVE_COMMUNE_KEY, f); } catch (e) {} location.reload(); };
// v324 : V2.adminInsee défini plus haut (gère aussi les équipes supplémentaires)
V2.adminOpen = async () => {
  const head = '<div class="flex items-start justify-between gap-2"><h3 class="font-display font-extrabold text-lg text-[#13251e]">🛡️ Administration</h3><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>';
  if (!V2.adminOn) { // appareil déjà utilisé par l'admin : on redemande le code, sans fermer la session personnelle
    $('mc').innerHTML = head + '<input id="adm-code" type="password" class="in text-sm" placeholder="Code admin" autocomplete="off"><div id="adm-err" class="text-xs font-bold text-[#b91c1c]"></div><button type="button" class="btn w-full py-2.5" onclick="V2.adminLogin($(\'adm-code\').value.trim(), x => { if ($(\'adm-err\')) $(\'adm-err\').textContent = x; })">Entrer</button>';
    $('modal').classList.remove('hidden'); return;
  }
  $('mc').innerHTML = head + '<div id="adm-list" class="text-xs text-slate-600">Lecture des communes…</div>'; $('modal').classList.remove('hidden');
  let x; try { x = await V2.adminCall('/admin/communes', { s: V2.adminSess() }); } catch (e) { x = {}; }
  const d = $('adm-list'); if (!d) return;
  if (x.status === 403) { V2.adminQuit(); return; }
  if (!x.ok) { d.textContent = 'Pas de réseau pour l’instant : vérifie ta connexion et réessaie.'; return; }
  const name = i => (COMMUNES_66.find(c => c[0] === i) || [])[1] || i, e = V2.esc;
  const rows = x.communes.map(c => ({ ...c, i: V2.adminInsee(c.root) })).filter(c => c.i).sort((a, b) => b.demandes - a.demandes || b.chasseurs - a.chasseurs);
  d.innerHTML = '<div class="space-y-2 overflow-y-auto" style="max-height:48vh">' + rows.map(c => `<div class="sheet-alt flex items-center gap-2"><div class="flex-1 min-w-0"><b class="text-sm text-[#13251e]">${e(name(c.i))}</b>${c.e && c.e !== 'e1' || c.equipe ? ' · ' + e(c.equipe || ('Équipe ' + String(c.e).slice(1))) : ''}${c.root === ROOT_NAME ? ' <b class="text-[#15803d]">· ouverte</b>' : ''}<div>${Number(c.chasseurs)} chasseur${c.chasseurs > 1 ? 's' : ''}${c.demandes ? ` · <b class="text-[#9a3412]">${Number(c.demandes)} demande${c.demandes > 1 ? 's' : ''} en attente</b>` : ''}</div><div class="text-[11px]">Chef : ${e((c.chefs || []).join(', ') || 'aucun')}</div>${c.at ? `<div class="text-[11px]">Dernière activité : ${new Date(c.at).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>` : ''}</div><button type="button" class="btn text-xs py-2 px-3" onclick="V2.adminGoRoot('${e(c.root)}')">Entrer</button></div>`).join('') + '</div>'
    + (x.autres && x.autres.length ? `<div class="mt-2">Autres communes ouvertes : ${e(x.autres.map(r => name(V2.adminInsee(r))).join(', '))}</div>` : '')
    + `<label class="mt-3">Ouvrir une autre commune</label><select class="in text-sm" onchange="if(this.value)V2.adminGo(this.value)"><option value="">Choisir…</option>${COMMUNES_66.map(c => `<option value="${c[0]}">${e(c[1])}</option>`).join('')}</select>`
    + (V2.lockHtml ? V2.lockHtml() : '') + '<button type="button" class="btn btn-danger w-full text-xs py-2.5 mt-3" onclick="V2.adminQuit()">Quitter le mode admin</button>';
};
// entrée pour l'admin dans les Réglages, seulement sur un appareil où il s'est déjà identifié
V2.adminCard = () => { try { return localStorage.getItem(V2.adminFlag) ? '<div class="sheet"><button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="V2.adminOpen()">🛡️ Administration</button></div>' : ''; } catch (e) { return ''; } };
(() => {
  const prev = handleLogin;
  handleLogin = function (e) {
    if (stripAccents($('login-id').value).trim() !== 'admin') return prev.apply(this, arguments);
    if (e && e.preventDefault) e.preventDefault();
    $('login-err').textContent = ''; V2.adminOpen(); // fenêtre à part : le clavier du code PIN n'a que des chiffres
  };
  const out = logoutHunter; logoutHunter = function () { return V2.adminOn ? V2.adminQuit() : out.apply(this, arguments); };
})();
if (V2.adminSess()) { // retour après changement de commune : le serveur revérifie la session
  V2.adminStart();
  V2.adminCall('/admin/communes', { s: V2.adminSess() }).then(x => { if (x.status === 403) V2.adminQuit(); }, () => {});
}
document.addEventListener('visibilitychange', V2.seenPing);
V2.paint(); setTimeout(V2.heroMeteo, 1500); setInterval(() => { V2.heroMeteo(); V2.paint(); }, 5 * 60000); window.addEventListener('resize', () => setTimeout(V2.paint, 50)); document.addEventListener('visibilitychange', () => { if (!document.hidden) { V2.heroMeteo(); V2.paint(); } });
// ===== v285 : mise en route à la première connexion (chasseur / chef), une seule fois par téléphone =====
V2.onbWasLogin = false;
V2.onbSlides = role => {
  const me = V2.me(), pre = me && (me.prenom || hn(me)) ? ' ' + V2.esc(me.prenom || hn(me)) : '';
  const notif = { ic: '🔔', t: 'Active les notifications', p: role === 'chef' ? 'Tu seras prévenu des tirs déclarés et des demandes d’inscription. Tes alertes (STOP TIR, traque) partent chez les chasseurs qui les ont activées.' : 'C’est indispensable : le chef t’envoie ton poste et les alertes de sécurité (STOP TIR, début et fin de traque), même téléphone verrouillé.', notif: true };
  const inst = (V2.isApp && !V2.isApp()) ? [{ ic: '📱', t: 'Installe l’application', p: V2.isIos && V2.isIos() ? 'Dans Safari, touche <b>Partager</b> puis <b>« Sur l’écran d’accueil »</b>. Ensuite, ouvre toujours Carnet d’Or depuis son icône : c’est plus rapide et ça marche sans réseau.' : 'Touche <b>« Installer »</b> dans le bandeau en haut (ou menu ⋮ › <b>Installer l’application</b>). Ensuite, ouvre toujours Carnet d’Or depuis son icône.' }] : [];
  if (role === 'chef') return [
    { ic: '🦌', t: 'Bienvenue' + pre, p: 'Voici ton espace chef de battue. Trois minutes pour la mise en route, le reste se découvre en l’utilisant.' },
    ...inst, notif,
    { ic: '🗺', t: 'Avant la saison', p: '<b>Carte</b> (sur l’accueil) : dessine tes zones de battue et place les postes.<br><b>Équipe</b> : ajoute les chasseurs et accepte les demandes d’inscription (en haut de la liste).<br><b>Plan de chasse</b> (sur l’accueil) : entre les bagues de ton plan de chasse.' },
    { ic: '📋', t: 'Le jour de chasse', p: 'Ouvre le <b>Carnet</b> : choisis la zone, pointe les présents, affecte les postes, envoie les consignes à signer, puis touche <b>Enregistrer &amp; publier</b>. Chacun reçoit son poste.' },
    { ic: '🎖', t: 'Pendant la battue', p: 'Le bouton <b>Poste de commandement</b> (la médaille, sur l’accueil à côté de la boussole), envoie STOP TIR, début et fin de traque, et montre qui a reçu. À la fin : vérifie les prélèvements et <b>clôture la battue</b>.' }
  ];
  return [
    { ic: '🦌', t: 'Bienvenue' + pre, p: 'Voici Carnet d’Or, l’application de battue de ton ACCA. Trois minutes pour la mise en route, le reste se découvre en l’utilisant.' },
    ...inst, notif,
    { ic: '✋', t: 'Le jour de chasse', p: 'Sur l’accueil, deux gestes en arrivant :<br><b>1.</b> Touche <b>Présent</b>.<br><b>2.</b> Touche <b>Signer les consignes</b>, lis-les et signe.' },
    { ic: '🎯', t: 'Ton poste et tes tirs', p: 'Quand le chef publie la battue, ton poste apparaît sur l’accueil et sur la <b>Carte</b>. Si tu tires, touche <b>Déclarer un tir</b> : le chef le reçoit aussitôt.' },
    { ic: '🏔️', t: 'Pas de réseau là-haut ?', p: 'Pas grave : ta présence, ta signature et tes tirs partent dès que le téléphone capte. Pense à télécharger la carte avant de monter, en wifi&nbsp;: <b>Réglages › Carte hors réseau</b>.' }
  ];
};
V2.onbShow = role => {
  const key = 'cdo_onb_v1_' + role, sl = V2.onbSlides(role); let i = 0, seq = 0;
  const done = () => { try { localStorage.setItem(key, String(Date.now())); } catch (e) {} const o = document.getElementById('cdo-onb'); if (o) o.remove(); };
  const o = document.createElement('div'); o.id = 'cdo-onb';
  o.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(9,28,21,.72);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;padding:16px 14px calc(18px + env(safe-area-inset-bottom,0px));font-family:inherit';
  const draw = async () => {
    const tk = ++seq, x = sl[i], last = i === sl.length - 1;
    let nb = '';
    if (x.notif) { let on = false; try { on = await V2.pushIsOn(); } catch (e) {} if (tk !== seq) return; nb = on ? '<div style="margin-top:14px;padding:12px;border-radius:14px;background:#DCFCE7;color:#14532D;font-weight:800;text-align:center">✓ Notifications activées sur ce téléphone</div>' : '<button type="button" data-onb="notif" style="margin-top:14px;width:100%;min-height:52px;border:0;border-radius:14px;background:#C2410C;color:#fff;font-weight:800;font-size:16px">🔔 Activer les notifications</button>'; }
    o.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Mise en route" style="width:100%;max-width:440px;background:#F6F2E8;color:#13251E;border-radius:26px;padding:22px 20px 18px;box-shadow:0 18px 50px rgba(0,0,0,.35)">
      <div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#235946">Mise en route · ${i + 1}/${sl.length}</span>${last ? '' : '<button type="button" data-onb="skip" style="border:0;background:transparent;color:#4B5B54;font-weight:800;font-size:14px;min-height:44px;padding:0 4px">Passer</button>'}</div>
      <div style="width:64px;height:64px;border-radius:20px;background:#153B2E;display:flex;align-items:center;justify-content:center;font-size:32px;margin:8px 0 12px" aria-hidden="true">${x.ic}</div>
      <div class="font-display" style="font-size:24px;font-weight:800;line-height:1.15;color:#153B2E">${x.t}</div>
      <div style="font-size:15.5px;line-height:1.5;margin-top:8px;color:#26372F">${x.p}</div>${nb}
      <div style="display:flex;align-items:center;gap:10px;margin-top:18px">
        <div style="display:flex;gap:6px;flex:1">${sl.map((_, k) => `<span style="width:${k === i ? 20 : 8}px;height:8px;border-radius:4px;background:${k === i ? '#153B2E' : '#D9D1C1'}"></span>`).join('')}</div>
        ${i ? '<button type="button" data-onb="prev" style="min-height:48px;padding:0 16px;border:1px solid #D9D1C1;border-radius:14px;background:#fff;color:#153B2E;font-weight:800;font-size:15px">Retour</button>' : ''}
        <button type="button" data-onb="next" style="min-height:48px;padding:0 20px;border:0;border-radius:14px;background:#153B2E;color:#fff;font-weight:800;font-size:15px">${last ? 'C’est parti' : 'Suivant'}</button>
      </div></div>`;
  };
  o.addEventListener('click', async e => {
    const b = e.target.closest('[data-onb]'); if (!b) return; const a = b.dataset.onb;
    if (a === 'skip') return done();
    if (a === 'next') { if (i >= sl.length - 1) return done(); i++; return draw(); }
    if (a === 'prev') { if (i > 0) i--; return draw(); }
    if (a === 'notif') { b.disabled = true; b.textContent = 'Activation…'; try { await V2.pushEnable(); } catch (x) {} draw(); }
  });
  document.body.appendChild(o); draw();
};
V2.onbCheck = () => {
  try {
    if (document.getElementById('cdo-onb')) return;
    const vis = el => el && getComputedStyle(el).display !== 'none' && !el.classList.contains('hidden');
    if (vis(document.getElementById('login-screen'))) { V2.onbWasLogin = true; return; }
    if (vis(document.getElementById('v2-lock'))) return;
    let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
    const role = chief ? 'chef' : (V2.me() ? 'chasseur' : null); if (!role) return;
    const key = 'cdo_onb_v1_' + role; if (localStorage.getItem(key)) return;
    // déjà connecté avant cette version (pas passé par l'écran de connexion) : pas de mise en route
    if (!V2.onbWasLogin) { localStorage.setItem(key, 'deja'); return; }
    V2.onbShow(role);
  } catch (e) {}
};
setInterval(V2.onbCheck, 4000);
setInterval(() => { V2.seenPing(); V2.seenPaint(); }, 10000);



// v367 : tracé de zone guidé — panneau replié, zone refermée et coloriée en direct, points déplaçables, vrai « annuler », superficie
V2.zd = { pts: [], lg: null, poly: null, mk: [] };
V2.zdCol = () => { const c = document.getElementById('mt-z-col'); return (c && c.value) || '#16a34a'; };
V2.zdHa = pts => { if (!pts || pts.length < 3) return 0; const R = 6378137, la0 = pts.reduce((a, p) => a + p[0], 0) / pts.length * Math.PI / 180; const xy = pts.map(p => [p[1] * Math.PI / 180 * R * Math.cos(la0), p[0] * Math.PI / 180 * R]); let a = 0; for (let i = 0; i < xy.length; i++) { const [x1, y1] = xy[i], [x2, y2] = xy[(i + 1) % xy.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a) / 2 / 10000; };
V2.zdStart = () => {
  V2.zdStop(); V2.zd.pts = []; V2.zd.lg = L.layerGroup().addTo(map); document.body.classList.add('zone-drawing');
  let b = document.getElementById('zd-bar'); if (!b) { b = document.createElement('div'); b.id = 'zd-bar'; const host = document.getElementById('ter-panel-map') || document.body; host.appendChild(b); }
  V2.zdBar();
};
V2.zdStop = () => { try { if (V2.zd.lg) map.removeLayer(V2.zd.lg); } catch (e) {} V2.zd.lg = null; V2.zd.poly = null; V2.zd.mk = []; V2.zd.pts = []; document.body.classList.remove('zone-drawing'); const b = document.getElementById('zd-bar'); if (b) b.remove(); };
V2.zdBar = (etape) => { const b = document.getElementById('zd-bar'); if (!b) return; const n = V2.zd.pts.length, ha = V2.zdHa(V2.zd.pts);
  if (etape === 'nom') {
    const cols = [['#16a34a', 'Vert'], ['#dc2626', 'Rouge'], ['#2563eb', 'Bleu'], ['#eab308', 'Jaune'], ['#ea580c', 'Orange']], cur = V2.zdCol(), nom = (document.getElementById('mt-z-nom') || {}).value || '';
    b.innerHTML = `<div class="zd-t">Nommer la zone · ${ha >= 1 ? Math.round(ha) : ha.toFixed(1)} ha</div><input id="zd-nom" class="in" placeholder="Nom de la zone (ex. Le Callau)" value="${V2.esc(nom)}"><div class="zd-types">${Object.entries(V2.ZTYPE).map(([k, l]) => `<button type="button" onclick="V2._zdType='${k}';V2.zdBar('nom')" class="${(V2._zdType || 'battue') === k ? 'on' : ''}">${k === 'nontir' ? '⛔ ' : k === 'reserve' ? '🛡 ' : ''}${l}</button>`).join('')}</div><div class="zd-cols">${cols.map(([c, l]) => `<button type="button" aria-label="${l}" onclick="V2.zdSetCol('${c}')" style="background:${c}" class="${c === cur ? 'on' : ''}"></button>`).join('')}</div><div class="zd-row"><button type="button" class="zd-b2" onclick="V2.zdBar()">← Retour au tracé</button><button type="button" class="zd-ok" onclick="V2.zdSave()">✓ Enregistrer la zone</button></div>`;
    setTimeout(() => { const i = document.getElementById('zd-nom'); if (i && !i.value) i.focus(); }, 50); return; }
  b.innerHTML = `<div class="zd-t">${n < 3 ? `Touchez la carte pour poser les points de la zone (${n}/3 minimum)` : `${n} points · ${ha >= 1 ? Math.round(ha) : ha.toFixed(1)} ha · touchez le 1er point ou « Terminer »`}</div><div class="zd-hint">Glissez un point pour le déplacer.</div><div class="zd-row"><button type="button" class="zd-b2" onclick="cancelActiveMapTool()">✕ Quitter</button><button type="button" class="zd-b2" ${n ? '' : 'disabled'} onclick="V2.zdUndo()">↶ Annuler point</button><button type="button" class="zd-ok" ${n >= 3 ? '' : 'disabled'} onclick="V2.zdBar('nom')">Terminer</button></div>`; };
V2.zdSetCol = c => { const s0 = document.getElementById('mt-z-col'); if (s0) s0.value = c; const nm = document.getElementById('zd-nom'), v = nm ? nm.value : ''; const mn = document.getElementById('mt-z-nom'); if (mn) mn.value = v; V2.zdDraw(); V2.zdBar('nom'); };
V2.zdAdd = pt => { if (!V2.zd.lg) return; if (V2.zd.pts.length >= 3) { const p0 = map.latLngToContainerPoint(V2.zd.pts[0]), p1 = map.latLngToContainerPoint(pt); if (p0.distanceTo(p1) < 22) { V2.zdBar('nom'); return; } } V2.zd.pts.push(pt); V2.zdDraw(); V2.zdBar(); };
V2.zdUndo = () => { V2.zd.pts.pop(); V2.zdDraw(); V2.zdBar(); };
V2.zdShape = () => { const col = V2.zdCol(), P = V2.zd.pts; if (V2.zd.poly) { V2.zd.lg.removeLayer(V2.zd.poly); V2.zd.poly = null; } if (P.length >= 3) V2.zd.poly = L.polygon(P, { color: col, weight: 3, fillColor: col, fillOpacity: .22, interactive: false }); else if (P.length === 2) V2.zd.poly = L.polyline(P, { color: col, weight: 3, dashArray: '6 5', interactive: false }); if (V2.zd.poly) V2.zd.poly.addTo(V2.zd.lg); };
V2.zdDraw = () => { if (!V2.zd.lg) return; V2.zd.lg.clearLayers(); V2.zd.poly = null; V2.zdShape(); const col = V2.zdCol();
  V2.zd.mk = V2.zd.pts.map((p, i) => { const m = L.marker(p, { draggable: true, icon: L.divIcon({ className: 'zd-pt' + (i === 0 && V2.zd.pts.length >= 3 ? ' zd-first' : ''), html: `<span style="background:${col}">${i === 0 && V2.zd.pts.length >= 3 ? '✓' : ''}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }), zIndexOffset: 2000 }).addTo(V2.zd.lg);
    m.on('drag', e => { const ll = e.target.getLatLng(); V2.zd.pts[i] = [+ll.lat.toFixed(6), +ll.lng.toFixed(6)]; V2.zdShape(); });
    m.on('dragend', () => { V2.zdDraw(); V2.zdBar(); });
    m.on('click', ev => { L.DomEvent.stopPropagation(ev); if (i === 0 && V2.zd.pts.length >= 3) V2.zdBar('nom'); });
    return m; }); };
V2.zdSave = () => { const nm = document.getElementById('zd-nom'), mn = document.getElementById('mt-z-nom'); if (mn && nm) mn.value = nm.value; const ty = V2._zdType || 'battue'; V2._zdType = 'battue'; mapToolDraftPts = V2.zd.pts.slice(); const pts = mapToolDraftPts; V2.zdStop(); mapToolDraftPts = pts;
  if (ty !== 'battue') { // réserve / non-tir : enregistrée sans devenir la zone de la battue du jour
    if (!Array.isArray(s.zones)) s.zones = []; s.zones.push({ id: 'z_' + Date.now(), nom: (nm && nm.value.trim()) || V2.ZTYPE[ty], col: ty === 'nontir' ? '#dc2626' : V2.zdCol(), pts: pts.slice(), type: ty, _updatedAt: Date.now() });
    cancelActiveMapTool(); try { pushSharedChiefSliceNow(['zones']); } catch (e) {} saveState({ immediate: true }); syncMapLayers({ force: true }); renderAll(); try { V2.toast('✓ ' + V2.ZTYPE[ty] + ' enregistrée'); } catch (e) {} return; }
  finishMapZoneTool(); try { V2.toast('✓ Zone enregistrée'); } catch (e) {} };

// v368 : après « Enregistrer », on voit « ✓ Enregistré » et la fenêtre / la rubrique se referme (chef et chasseur)
V2._svAlert = false;
(function () { const a = window.alert; window.alert = function () { V2._svAlert = true; return a.apply(window, arguments); }; })();
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('button'); if (!b || b.disabled) return;
  const t = (b.textContent || '').replace(/\s+/g, ' ').trim(); if (!/^[^A-Za-zÀ-ÿ]{0,4}Enregistrer\b/.test(t)) return;
  if (/publier|modèle/i.test(t) || b.closest('#zd-bar')) return; // carnet de battue : déjà sa propre confirmation ; modèle : reste ouvert
  const inModal = Boolean(b.closest('#modal')), sec = b.closest('[id^="compte-sec-"],[id^="regl-sec-"]'), secId = sec ? sec.id : '';
  const fm = b.closest('form'); if (fm && b.type !== 'button' && typeof fm.checkValidity === 'function' && !fm.checkValidity()) return; // champ mal rempli : le téléphone le signale déjà
  const box = fm || b.parentNode; V2._svAlert = false;
  setTimeout(() => {
    if (V2._svAlert) return; // le formulaire a refusé (message d'erreur)
    const host = secId ? document.getElementById(secId) : (inModal ? document.getElementById('modal') : null);
    if (/invalide|incorrect|obligatoire|impossible|déjà utilisée|déjà pris|saisissez|erreur/i.test((host || box && box.isConnected ? (host || box).innerText : '') || '')) return;
    try { V2.toast('✓ Enregistré'); } catch (x) {}
    if (secId) { const k = secId.replace(/^(compte|regl)-sec-/, ''); try { if (secId.startsWith('compte-') && hunterCompteOpen[k]) toggleHunterCompteSection(k); else if (secId.startsWith('regl-') && hunterRegOpen[k]) toggleHunterRegSection(k); } catch (x) {} }
    else if (inModal) { const m = document.getElementById('modal'); if (m && !m.classList.contains('hidden') && typeof closeModal === 'function') closeModal(); }
  }, 450);
}, true);

// v369 : page d'aide dans les Réglages (questions fréquentes, en mots simples) + revoir le guide
V2.AIDE = [
  ['Je n’ai pas reçu mon poste ou la notification', 'Va dans <b>Réglages › Notifications</b> et active-les sur ce téléphone. Ton poste s’affiche aussi sur l’accueil et sur la Carte dès que le chef publie la battue, même sans notification.'],
  ['L’application n’a pas la dernière version', 'Ferme complètement l’application puis rouvre-la, deux fois de suite. La version (par exemple « V 1.10 ») est indiquée dans <b>Réglages › Mise à jour &amp; Déconnexion</b>.'],
  ['Pas de réseau en montagne', 'Tout continue de marcher : ta présence, ta signature et tes tirs partent dès que le téléphone capte. Pour voir le fond de carte sans réseau, télécharge-le avant à la maison : <b>Réglages › Carte hors réseau</b>.'],
  ['J’ai oublié mon code PIN', 'Sur l’écran de connexion, touche <b>Mot de passe oublié ?</b>. Sinon, demande à ton chef de battue, il peut te donner un nouveau code.'],
  ['Matin et après-midi', 'À midi, l’application passe d’elle-même sur l’après-midi. Il faut <b>signer les consignes à chaque demi-journée</b> : la signature du matin ne compte pas pour l’après-midi.'],
  ['Déclarer un tir', 'Sur l’accueil, touche <b>Déclarer un tir</b>, choisis l’animal et valide. Le chef le reçoit tout de suite (ou dès que le réseau revient).'],
  ['Qui voit Mon Carnet d’Or ?', 'Personne d’autre que toi. Il est chiffré et suit ton compte sur tous tes appareils : ni le chef, ni les autres chasseurs, ni l’administrateur ne peuvent le lire.'],
  ['Installer l’application sur l’écran d’accueil', 'iPhone : dans Safari, <b>Partager › Sur l’écran d’accueil</b>. Android : <b>Installer</b> dans le bandeau, ou menu ⋮ › Installer l’application.']
];
V2.aideCard = () => { const op = Boolean(window._aideOpen), q = window._aideQ;
  const role = (typeof isChiefAuthenticated === 'function' && isChiefAuthenticated()) ? 'chef' : 'chasseur';
  return `<div class="sheet space-y-2" style="border-top:4px solid #153b2e"><button type="button" onclick="window._aideOpen=!window._aideOpen;renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Questions fréquentes</div><h2 class="font-display font-extrabold text-base text-[#13251e]">❓ Aide · Comment ça marche ?</h2></div><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${op ? '▲ Fermer' : '▼ Voir'}</span></button>
  ${op ? `<div class="space-y-1.5 pt-2 border-t border-dashed border-[#d9d1c1]">${V2.AIDE.map(([t, r], i) => `<div class="sheet-alt"><button type="button" onclick="window._aideQ=window._aideQ===${i}?null:${i};renderAll()" class="w-full text-left flex items-center justify-between gap-2 font-extrabold text-sm text-[#13251e]" style="min-height:40px"><span>${t}</span><span>${q === i ? '−' : '+'}</span></button>${q === i ? `<div class="text-sm text-[#26372F] pt-1" style="line-height:1.45">${r}</div>` : ''}</div>`).join('')}
    <button type="button" onclick="V2.onbShow('${role}')" class="btn btn-soft w-full text-sm py-2">Revoir le guide de démarrage</button></div>` : ''}</div>`; };

// v369 : recherche instantanée dans une liste (postes, zones) — filtre sur le texte affiché et les champs, sans recharger l'écran
V2.srch = (v, id) => { const box = document.getElementById(id); if (!box) return; const q = stripAccents(String(v || '').trim());
  let rows = [...box.children]; if (rows.length === 1 && rows[0].children.length && !rows[0].matches('.sheet-alt')) rows = rows[0].classList.contains('lg-groups') ? [...rows[0].querySelectorAll('.lg-grp > div > *')] : [...rows[0].children]; // v447 : listes rangées par ligne
  rows.forEach(r => { const t = stripAccents((r.textContent || '') + ' ' + [...r.querySelectorAll('input,select')].map(x => x.tagName === 'SELECT' ? (x.options[x.selectedIndex] || {}).text || '' : x.value).join(' ')); r.style.display = !q || t.includes(q) ? '' : 'none'; }); box.querySelectorAll('.lg-grp').forEach(g => { g.style.display = [...g.querySelectorAll(':scope > div > *')].some(r => r.style.display !== 'none') ? '' : 'none'; }); };

// v372 : points d'intérêt du territoire (agrainage, caméras, pierres à sel, points d'eau…) et types de zones (réserve, non-tir)
V2.POI = [['agrainage', '🌽', 'Agrainage'], ['camera', '📷', 'Caméra'], ['sel', '🧂', 'Pierre à sel'], ['eau', '💧', 'Point d’eau'], ['souille', '🐗', 'Souille'], ['autre', '📌', 'Autre']];
V2.poiOf = k => V2.POI.find(x => x[0] === k) || V2.POI[V2.POI.length - 1];
V2.poiAdd = (type, lat, lng, nom) => { if (!Array.isArray(s.pois)) s.pois = []; const p = V2.poiOf(type); s.pois.push({ id: 'poi_' + Date.now(), type: p[0], lat, lng, nom: String(nom || '').slice(0, 60), at: Date.now() });
  try { pushSharedChiefSliceNow(['pois']); } catch (e) {} saveState(); syncMapLayers({ force: true }); V2.toast('✓ ' + p[2] + ' placé sur la carte'); };
V2.poiDel = id => { const p = (s.pois || []).find(x => String(x.id) === String(id)); if (!p) return; const t = V2.poiOf(p.type); if (!confirm('Supprimer ce point d’intérêt : ' + t[2] + (p.nom ? ' « ' + p.nom + ' »' : '') + ' ?')) return; s.pois = s.pois.filter(x => String(x.id) !== String(id)); try { pushSharedChiefSliceNow(['pois']); } catch (e) {} saveState(); syncMapLayers({ force: true }); try { if (V2.e3 && V2.e3.on && V2.e3draw) V2.e3draw(true); } catch (e) {} renderAll(); V2.toast('✓ Point supprimé'); };
V2.poiDraw = g => { (s.pois || []).forEach(p => { if (!p || !isFinite(p.lat) || !isFinite(p.lng)) return; const t = V2.poiOf(p.type);
  L.marker([+p.lat, +p.lng], { zIndexOffset: 300, icon: L.divIcon({ className: 'lf poi-mk', iconSize: [30, 30], iconAnchor: [15, 15], html: `<span data-poi="${E(p.id)}" title="${E(t[2])}">${t[1]}</span>` }) }).addTo(g); }); };
// v374 : toucher un point d'intérêt (carte 2D ou 3D) ouvre sa fiche, avec « Supprimer » pour le chef
V2.poiOpen = id => { const p = (s.pois || []).find(x => String(x.id) === String(id)); if (!p) return; const t = V2.poiOf(p.type), chef = isChiefAuthenticated();
  $('mc').innerHTML = `<div class="flex items-start justify-between gap-2"><h3 class="font-display font-extrabold text-lg text-[#13251e]">${t[1]} ${E(t[2])}</h3><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>${p.nom ? `<div class="text-sm mt-1">${E(p.nom)}</div>` : ''}<div class="text-xs text-slate-500 mt-1">${(+p.lat).toFixed(5)}, ${(+p.lng).toFixed(5)}</div>${chef ? `<button type="button" class="btn btn-danger w-full py-2.5 mt-3" onclick="V2.poiDel('${E(p.id)}');closeModal()">✕ Supprimer ce point</button>` : ''}`;
  $('modal').classList.remove('hidden'); };
document.addEventListener('click', ev => { const el = ev.target && ev.target.closest && ev.target.closest('[data-poi]'); if (!el || document.body.classList.contains('zone-drawing')) return; ev.stopPropagation(); ev.preventDefault(); V2.poiOpen(el.getAttribute('data-poi')); }, true);
V2.ZTYPE = { battue: 'Zone de battue', reserve: 'Réserve', nontir: 'Zone de non-tir', limite: 'Limite permanente' };
V2.zoneSpecDraw = g => { V2.zlimDraw && V2.zlimDraw(g); (s.zones || []).forEach(z => { if (!z || !Array.isArray(z.pts) || z.pts.length < 3 || (z.type !== 'reserve' && z.type !== 'nontir')) return; const nt = z.type === 'nontir', col = nt ? '#dc2626' : (z.col || '#7c3aed');
  L.polygon(z.pts, { color: col, weight: 3, dashArray: nt ? '4 5' : '10 6', fillColor: col, fillOpacity: nt ? .2 : .1, interactive: false }).addTo(g);
  const top = z.pts.reduce((a, p) => (+p[0] > +a[0] ? p : a), z.pts[0]); L.marker(top, { interactive: false, zIndexOffset: 900, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<div class="zone-lbl zsp-lbl"><span style="background:${nt ? '#b91c1c' : '#5b21b6'}">${nt ? '⛔ Non-tir' : '🛡 Réserve'} · ${E(z.nom || '')}</span></div>` }) }).addTo(g); }); };
V2.zoneSetType = (id, t) => { const z = (s.zones || []).find(x => String(x.id) === String(id)); if (!z) return; if (t === 'battue') delete z.type; else z.type = t; z._updatedAt = Date.now(); try { pushSharedChiefSliceNow(['zones']); } catch (e) {} saveState(); syncMapLayers({ force: true }); renderAll(); V2.toast('✓ ' + V2.ZTYPE[t || 'battue']); };

// ===== v373 : import d'une carte (KML, GPX, GeoJSON) =====
V2.impParse = (name, txt) => {
  const out = [], n = String(name || '').toLowerCase(), num = v => Number(v), pt = (la, lo) => [+num(la).toFixed(6), +num(lo).toFixed(6)];
  const ring = a => { a = a.filter(p => isFinite(p[0]) && isFinite(p[1])); if (a.length > 2 && a[0][0] === a[a.length - 1][0] && a[0][1] === a[a.length - 1][1]) a.pop(); if (a.length > 300) { const k = Math.ceil(a.length / 300); a = a.filter((_, i) => i % k === 0); } return a; };
  const closed = a => { if (a.length < 4) return false; const d = Math.hypot(a[0][0] - a[a.length - 1][0], a[0][1] - a[a.length - 1][1]); return d < 0.0006; };
  if (/\.(geo)?json$/.test(n) || /^\s*\{/.test(txt)) {
    const j = JSON.parse(txt), feats = j.type === 'FeatureCollection' ? j.features : j.type === 'Feature' ? [j] : [{ type: 'Feature', geometry: j, properties: {} }];
    feats.forEach((f, i) => { const g = f && f.geometry, nm = (f.properties && (f.properties.nom || f.properties.name || f.properties.NOM)) || ''; if (!g) return;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      polys.forEach((pc, k) => { const r = ring((pc[0] || []).map(c => pt(c[1], c[0]))); if (r.length >= 3) out.push({ kind: 'zone', nom: nm || ('Zone ' + (i + 1) + (polys.length > 1 ? '.' + (k + 1) : '')), pts: r }); });
      if (g.type === 'LineString') { const r = (g.coordinates || []).map(c => pt(c[1], c[0])); if (closed(r)) out.push({ kind: 'zone', nom: nm || 'Zone ' + (i + 1), pts: ring(r) }); }
      if (g.type === 'Point') out.push({ kind: 'point', nom: nm || 'Point ' + (i + 1), lat: +num(g.coordinates[1]).toFixed(6), lng: +num(g.coordinates[0]).toFixed(6) }); });
    return out; }
  const x = new DOMParser().parseFromString(txt, 'application/xml'); if (x.getElementsByTagName('parsererror').length) throw new Error('fichier illisible');
  const tx = (el, tag) => { const e = el.getElementsByTagName(tag)[0]; return e ? e.textContent.trim() : ''; };
  if (/\.kml$/.test(n) || x.getElementsByTagName('kml').length) {
    [...x.getElementsByTagName('Placemark')].forEach((pm, i) => { const nm = tx(pm, 'name');
      const coords = s0 => s0.trim().split(/\s+/).map(c => c.split(',')).filter(c => c.length >= 2).map(c => pt(c[1], c[0]));
      [...pm.getElementsByTagName('Polygon')].forEach((pg, k) => { const ob = pg.getElementsByTagName('outerBoundaryIs')[0] || pg; const r = ring(coords(tx(ob, 'coordinates'))); if (r.length >= 3) out.push({ kind: 'zone', nom: nm || ('Zone ' + (i + 1) + (k ? '.' + (k + 1) : '')), pts: r }); });
      [...pm.getElementsByTagName('LineString')].forEach(ls => { const r = coords(tx(ls, 'coordinates')); if (closed(r)) out.push({ kind: 'zone', nom: nm || 'Zone ' + (i + 1), pts: ring(r) }); });
      [...pm.getElementsByTagName('Point')].forEach(p => { const c = coords(tx(p, 'coordinates'))[0]; if (c) out.push({ kind: 'point', nom: nm || 'Point ' + (i + 1), lat: c[0], lng: c[1] }); }); });
    return out; }
  if (/\.gpx$/.test(n) || x.getElementsByTagName('gpx').length) {
    const seg = (els, nm) => { const r = [...els].map(e => pt(e.getAttribute('lat'), e.getAttribute('lon'))); if (closed(r)) out.push({ kind: 'zone', nom: nm, pts: ring(r) }); };
    [...x.getElementsByTagName('trk')].forEach((t, i) => [...t.getElementsByTagName('trkseg')].forEach(sg => seg(sg.getElementsByTagName('trkpt'), tx(t, 'name') || 'Zone ' + (i + 1))));
    [...x.getElementsByTagName('rte')].forEach((t, i) => seg(t.getElementsByTagName('rtept'), tx(t, 'name') || 'Zone ' + (i + 1)));
    [...x.getElementsByTagName('wpt')].forEach((w, i) => out.push({ kind: 'point', nom: tx(w, 'name') || 'Point ' + (i + 1), lat: +num(w.getAttribute('lat')).toFixed(6), lng: +num(w.getAttribute('lon')).toFixed(6) }));
    return out; }
  throw new Error('format non reconnu');
};
V2.impPick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.kml,.gpx,.geojson,.json,application/vnd.google-earth.kml+xml,application/gpx+xml,application/geo+json'; i.onchange = () => { const f = i.files && i.files[0]; if (!f) return; if (/\.kmz$/i.test(f.name)) return alert('Les fichiers .kmz sont compressés : ouvre-le dans Google Earth et enregistre-le en .kml, puis importe le .kml.'); if (f.size > 5e6) return alert('Fichier trop lourd (5 Mo maximum).'); const r = new FileReader(); r.onload = () => { try { V2._imp = V2.impParse(f.name, String(r.result || '')); } catch (e) { return alert('Impossible de lire ce fichier (' + (e.message || e) + '). Formats acceptés : KML, GPX, GeoJSON.'); } if (!V2._imp.length) return alert('Aucune zone fermée ni point trouvé dans ce fichier.'); V2._imp.forEach(o => { o.on = true; o.t = o.kind === 'zone' ? 'battue' : 'poi'; }); V2.impShow(f.name); }; r.readAsText(f); }; i.click(); };
V2.impShow = fname => { const L0 = V2._imp, z = L0.filter(o => o.kind === 'zone').length, p = L0.length - z;
  const row = (o, k) => `<div class="sheet-alt flex items-center gap-2 text-xs"><input type="checkbox" ${o.on ? 'checked' : ''} onchange="V2._imp[${k}].on=this.checked" class="w-5 h-5"><div class="flex-1 min-w-0"><input class="in !py-1 !px-2 text-xs font-bold" value="${V2.esc(o.nom)}" onchange="V2._imp[${k}].nom=this.value"><div class="text-[11px] text-slate-500 mt-0.5">${o.kind === 'zone' ? o.pts.length + ' points · ' + (V2.zdHa(o.pts) >= 1 ? Math.round(V2.zdHa(o.pts)) : V2.zdHa(o.pts).toFixed(1)) + ' ha' : 'Point'}</div></div><select class="in !w-auto !py-1 !px-1.5 text-[11px] font-bold" onchange="V2._imp[${k}].t=this.value">${(o.kind === 'zone' ? Object.entries(V2.ZTYPE) : [['poi', 'Point d’intérêt'], ['poste', 'Poste']]).map(([v, l]) => `<option value="${v}" ${o.t === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
  $('mc').innerHTML = `<div class="flex items-start justify-between gap-2"><div><h3 class="font-display font-extrabold text-lg text-[#13251e]">📥 Importer une zone</h3><div class="text-xs font-bold text-[#235946]">${V2.esc(fname)} · ${z} zone(s) · ${p} point(s)</div></div><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Annuler</button></div>
    <div class="text-xs text-slate-600 my-2">Coche ce que tu veux garder, corrige les noms et choisis le type. Rien n’est enregistré avant « Importer ».</div>
    <div class="space-y-1.5 overflow-y-auto" style="max-height:52vh">${L0.map(row).join('')}</div>
    <button type="button" class="btn w-full py-2.5 mt-2" onclick="V2.impDo()">✓ Importer la sélection</button>`;
  $('modal').classList.remove('hidden'); };
V2.impDo = () => { const L0 = (V2._imp || []).filter(o => o.on); if (!L0.length) return alert('Rien n’est coché.'); let nz = 0, np = 0; const now = Date.now(); if (!Array.isArray(s.zones)) s.zones = []; if (!Array.isArray(s.postes)) s.postes = []; if (!Array.isArray(s.pois)) s.pois = [];
  L0.forEach((o, i) => { const id = now + '_' + i;
    if (o.kind === 'zone') { const z = { id: 'z_' + id, nom: String(o.nom || 'Zone').slice(0, 60), col: o.t === 'nontir' ? '#dc2626' : o.t === 'reserve' ? '#7c3aed' : o.t === 'limite' ? '#334155' : '#16a34a', pts: o.pts, _updatedAt: now }; if (o.t !== 'battue') z.type = o.t; s.zones.push(z); nz++; }
    else if (o.t === 'poste') { s.postes.push({ id: 'p_' + id, numero: String(o.nom || 'Poste').slice(0, 40), nom: '', zoneId: '', zoneIds: [], lat: o.lat, lng: o.lng }); try { posteAutoZones(s.postes[s.postes.length - 1]); } catch (e) {} np++; }
    else { s.pois.push({ id: 'poi_' + id, type: 'autre', lat: o.lat, lng: o.lng, nom: String(o.nom || '').slice(0, 60), at: now }); np++; } });
  V2._imp = null; try { pushSharedChiefSliceNow(['zones', 'postes', 'pois']); } catch (e) {} saveState({ immediate: true }); closeModal();
  try { const all = L0.flatMap(o => o.kind === 'zone' ? o.pts : [[o.lat, o.lng]]); if (map && all.length) setTimeout(() => { try { map.fitBounds(L.latLngBounds(all), { padding: [30, 30] }); } catch (e) {} }, 400); } catch (e) {}
  syncMapLayers({ force: true }); renderAll(); V2.toast('✓ Importé : ' + nz + ' zone(s), ' + np + ' point(s)'); };

// ===== v373 : livret de la saison (à imprimer ou enregistrer en PDF) =====
V2.livretHtml = () => {
  const e = V2.esc, st = s.season || '1900-01-01', en = s.seasonEnd || '2999-12-31', K = (s.kills || []).filter(k => k && k.date && k.date >= st && k.date <= en);
  const rows = (typeof getHunterBattueHistoryRows === 'function' ? getHunterBattueHistoryRows() : []).filter(r => r.dateIso >= st && r.dateIso <= en).sort((a, b) => a.dateIso < b.dateIso ? -1 : a.dateIso > b.dateIso ? 1 : a.session < b.session ? -1 : 1);
  const cnt = (a, f) => { const m = new Map(); a.forEach(x => { const v = f(x); if (v) m.set(v, (m.get(v) || 0) + 1); }); return [...m.entries()].sort((x, y) => y[1] - x[1]); };
  const esp = cnt(K, k => k.sp || 'Autre'), tir = cnt(K, k => { const h = (s.hunters || []).find(x => x && String(x.id) === String(k.hunterId)); return h ? hn(h) : (k.tireur || ''); });
  const MO = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], mois = new Map(); K.forEach(k => { const m = k.date.slice(0, 7); mois.set(m, (mois.get(m) || 0) + 1); });
  const src = typeof gSources === 'function' ? gSources() : [], tags = (s.tags || []).filter(Boolean);
  const plan = tags.map(t => '<tr><td>' + e(t.l || t.c) + ' <span class="mu">' + e(t.c || '') + '</span></td>' + src.map(x => { const a = gAttr(t, x.id), u = gUsed(t, x.id, K); return '<td>' + (a ? u + ' / ' + a : '—') + '</td>'; }).join('') + '</tr>').join('');
  const logo = new URL(IS_MOSSET_ROOT ? 'images/blason-mosset.webp' : 'assets/icone-512.png', location.href).href;
  const photos = K.filter(k => k.photo && /^data:image|^https?:/.test(k.photo)).slice(0, 24);
  const club = s.name || ('ACCA ' + (typeof getHeaderCommuneName === 'function' ? getHeaderCommuneName() : ''));
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Livret de chasse ${e(s.seasonLabel || '')} · ${e(club)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  @page{size:A4;margin:16mm 14mm}body{font-family:Georgia,'Times New Roman',serif;color:#1f2a24;margin:0}h1,h2,h3{color:#153b2e;margin:0}.pg{page-break-after:always;padding:6mm 0}.pg:last-child{page-break-after:auto}
  .cover{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-height:240mm;border:3px double #C9A24A;border-radius:6mm}.cover img{width:62mm;height:62mm;object-fit:contain}.cover h1{font-size:30pt;margin-top:8mm}.cover .s{font-size:15pt;color:#8A6216;margin-top:3mm}.cover .d{font-size:11pt;color:#4b5b54;margin-top:10mm}
  h2{font-size:17pt;border-bottom:2px solid #C9A24A;padding-bottom:2mm;margin-bottom:4mm}h3{font-size:12.5pt;margin:5mm 0 2mm}table{width:100%;border-collapse:collapse;font-size:10.5pt;margin-bottom:4mm}th,td{border:1px solid #d9d1c1;padding:1.6mm 2mm;text-align:left;vertical-align:top}th{background:#f4efe3;color:#153b2e}.mu{color:#6b7a72;font-size:9pt}
  .kpi{display:flex;gap:4mm;margin-bottom:5mm}.kpi div{flex:1;border:1px solid #d9d1c1;border-radius:3mm;padding:3mm;text-align:center}.kpi b{display:block;font-size:20pt;color:#15803d}
  .bt{border:1px solid #d9d1c1;border-radius:3mm;padding:3mm 4mm;margin-bottom:3mm;page-break-inside:avoid}.bt .h{display:flex;justify-content:space-between;font-weight:bold;color:#153b2e}.bt .l{font-size:10pt;margin-top:1.5mm}
  .ph{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}.ph figure{margin:0;page-break-inside:avoid}.ph img{width:100%;height:42mm;object-fit:cover;border-radius:2mm}.ph figcaption{font-size:9pt;color:#4b5b54}
  .noprint{position:fixed;top:8px;right:8px}@media print{.noprint{display:none}}</style></head><body>
  <div class="noprint"><button onclick="print()" style="font:bold 15px sans-serif;padding:10px 16px;border-radius:12px;background:#153b2e;color:#fff;border:0">🖨 Imprimer / PDF</button></div>
  <section class="pg cover"><img src="${logo}" alt=""><h1>Livret de chasse</h1><div class="s">${e(club)} · Saison ${e(s.seasonLabel || '')}</div><div class="d">${rows.length} battue(s) · ${K.length} prélèvement(s)<br>Édité le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</div></section>
  <section class="pg"><h2>Bilan de la saison</h2><div class="kpi"><div><b>${K.length}</b>prélèvements</div><div><b>${rows.length}</b>battues</div><div><b>${new Set(rows.map(r => r.dateIso)).size}</b>jours de chasse</div></div>
   <h3>Par espèce</h3><table><tr><th>Espèce</th><th>Nombre</th></tr>${esp.map(([n, v]) => `<tr><td>${e(n)}</td><td>${v}</td></tr>`).join('') || '<tr><td colspan="2">Aucun prélèvement</td></tr>'}</table>
   <h3>Par mois</h3><table><tr><th>Mois</th><th>Prélèvements</th></tr>${[...mois.entries()].sort().map(([m, v]) => `<tr><td>${MO[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}</td><td>${v}</td></tr>`).join('') || '<tr><td colspan="2">—</td></tr>'}</table>
   ${plan ? `<h3>Plan de chasse réalisé (tirés / attribués)</h3><table><tr><th>Espèce</th>${src.map(x => '<th>' + e(x.nom) + '</th>').join('')}</tr>${plan}</table>` : ''}
   ${tir.length ? `<h3>Tableau des tireurs</h3><table><tr><th>Chasseur</th><th>Prélèvements</th></tr>${tir.map(([n, v]) => `<tr><td>${e(n)}</td><td>${v}</td></tr>`).join('')}</table>` : ''}</section>
  <section class="pg"><h2>Les battues</h2>${rows.map(r => `<div class="bt"><div class="h"><span>${e(r.dateFr)} · ${e(r.sessionLabel)}</span><span>${r.totalKills} prélèvement(s)</span></div><div class="l"><b>Zone :</b> ${e(r.zoneName)}${r.chef ? ' · <b>Chef :</b> ' + e(r.chef) : ''} · <b>Présents :</b> ${(r.wPres || []).length} · <b>Postes :</b> ${r.postCount}${r.trCount ? ' · <b>Traqueurs :</b> ' + r.trCount : ''}</div>${r.killsDetails.length ? `<div class="l">${r.killsDetails.map(k => e(k.spLabel) + e(k.codeTxt) + ' — ' + e(k.shooter) + e(k.posteTxt) + e(k.poidsTxt)).join('<br>')}</div>` : ''}</div>`).join('') || '<p>Aucune battue enregistrée.</p>'}</section>
  ${photos.length ? `<section class="pg"><h2>Souvenirs de la saison</h2><div class="ph">${photos.map(k => `<figure><img src="${e(k.photo)}" alt=""><figcaption>${e(k.sp || '')} · ${e(fd(k.date))}${k.tireur ? ' · ' + e(k.tireur) : ''}</figcaption></figure>`).join('')}</div></section>` : ''}
  </body></html>`; };
V2.livret = () => { const html = V2.livretHtml(), w = window.open('', '_blank');
  if (!w) { const b = new Blob([html], { type: 'text/html' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Livret de chasse ' + String(s.seasonLabel || '').replace(/[^0-9a-z -]/gi, '') + '.html'; document.body.appendChild(a); a.click(); a.remove(); return; }
  w.document.open(); w.document.write(html); w.document.close(); w.focus(); };

// v373 : liste des points d'intérêt dans l'onglet Zones (voir, centrer, supprimer)
V2.poiList = () => { const L0 = (s.pois || []).filter(Boolean); if (!L0.length) return ''; const op = Boolean(window._poiOpen);
  return `<div class="sheet-alt text-xs"><button type="button" onclick="window._poiOpen=!window._poiOpen;renderAll()" class="w-full flex items-center justify-between font-extrabold text-sm text-[#13251e]" style="min-height:40px"><span>📌 Points d’intérêt (${L0.length})</span><span>${op ? '▲' : '▼'}</span></button>
  ${op ? `<div class="space-y-1.5 pt-1">${L0.map(p => { const t = V2.poiOf(p.type); return `<div class="flex items-center gap-2 bg-white rounded-xl p-2" style="border:1px solid #e6dcc8"><span style="font-size:18px">${t[1]}</span><div class="flex-1 min-w-0"><div class="font-extrabold">${E(t[2])}</div>${p.nom ? `<div class="text-slate-600 truncate">${E(p.nom)}</div>` : ''}</div><button type="button" class="btn btn-soft text-xs py-1 px-2" onclick="go('territoire');setTimeout(()=>{try{map.setView([${+p.lat},${+p.lng}],17)}catch(e){}},400)">Voir</button><button type="button" class="btn btn-danger text-xs py-1 px-2" title="Supprimer" onclick="V2.poiDel('${E(p.id)}');renderAll()">✕</button></div>`; }).join('')}</div>` : ''}</div>`; };

// v379 : debout au poste, le chef touche son bonhomme GPS → créer un poste ici, ou y déplacer un poste existant
V2.gpsDist = (a, b) => { const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
V2.gpsMenu = vue => { const ll = (typeof userGpsLatLng !== 'undefined' && userGpsLatLng) ? userGpsLatLng : null; if (!ll) return V2.toast('Position GPS pas encore trouvée');
  const acc = Math.round(window._gpsAcc || 0), chef = isChiefAuthenticated();
  if (!chef) return V2.toast('Ta position' + (acc ? ' · précision ± ' + acc + ' m' : ''));
  const accTxt = acc ? `<div class="text-sm font-extrabold ${acc > 25 ? 'text-orange-700' : 'text-emerald-700'}">Précision ± ${acc} m${acc > 25 ? ' : attends quelques secondes à découvert, le GPS va se préciser' : ''}</div>` : '';
  const head = `<div class="flex items-start justify-between gap-2"><h3 class="font-display font-extrabold text-lg text-[#13251e]">📍 Ma position</h3><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>${accTxt}`;
  if (vue === 'deplacer') {
    const P = (s.postes || []).filter(p => p && isFinite(p.lat) && isFinite(p.lng)).map(p => ({ p, d: V2.gpsDist(ll, [+p.lat, +p.lng]) })).sort((a, b) => a.d - b.d);
    $('mc').innerHTML = head + `<div class="text-xs text-slate-600 my-2">Choisis le poste à mettre exactement ici (les plus proches en premier) :</div><input type="search" class="in text-sm mb-2" placeholder="🔍 Rechercher un poste…" oninput="V2.srch(this.value,'gps-post-list')" style="min-height:42px"><div id="gps-post-list" class="space-y-1.5 overflow-y-auto" style="max-height:48vh">${P.map(({ p, d }) => `<button type="button" onclick="V2.gpsMove('${E(p.id)}')" class="w-full text-left sheet-alt flex items-center justify-between gap-2" style="min-height:46px"><b class="text-sm">${E(p.numero || 'Poste')}${p.nom ? ' · ' + E(p.nom) : ''}</b><span class="text-xs font-bold text-slate-600">à ${d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}</span></button>`).join('') || '<div class="text-xs text-slate-500">Aucun poste.</div>'}</div><button type="button" class="btn btn-soft w-full text-sm py-2 mt-2" onclick="V2.gpsMenu()">← Retour</button>`;
    $('modal').classList.remove('hidden'); return; }
  const next = 'Poste N°' + ((s.postes || []).length + 1);
  $('mc').innerHTML = head + `<div class="space-y-2 mt-3"><div class="sheet-alt space-y-1.5"><div class="font-extrabold text-sm text-[#13251e]">➕ Créer un poste ici</div><input id="gps-new-num" class="in text-sm" value="${E(next)}"><button type="button" class="btn w-full py-2.5" onclick="V2.gpsCreate()">Créer le poste à ma position</button></div>
    <button type="button" class="btn btn-soft w-full py-2.5" onclick="V2.gpsMenu('deplacer')">↔ Déplacer un poste existant ici</button>
    <button type="button" class="btn btn-soft w-full py-2.5" onclick="closeModal();toggleMapToolsBar(true);activateMapTool('poi');setTimeout(()=>{try{mapToolListener({latlng:L.latLng(userGpsLatLng[0],userGpsLatLng[1])});cancelActiveMapTool()}catch(e){}},50)">📌 Point d’intérêt ici</button></div>`;
  $('modal').classList.remove('hidden'); };
V2.gpsCreate = () => { const ll = userGpsLatLng; if (!ll) return; const num = String(($('gps-new-num') || {}).value || '').trim() || ('Poste N°' + ((s.postes || []).length + 1));
  try { activateMapTool('post'); const i = $('mt-post-num'); if (i) i.value = num; mapToolListener({ latlng: L.latLng(ll[0], ll[1]) }); cancelActiveMapTool(); try { toggleMapToolsBar(false); } catch (x) {} } catch (e) { return alert('Création impossible : ouvre la carte et réessaie.'); }
  closeModal(); V2.toast('✓ ' + num + ' créé à ta position'); };
V2.gpsMove = id => { const ll = userGpsLatLng, p = (s.postes || []).find(x => x && String(x.id) === String(id)); if (!ll || !p) return; const d = isFinite(p.lat) ? Math.round(V2.gpsDist(ll, [+p.lat, +p.lng])) : 0;
  if (!confirm('Déplacer ' + (p.numero || 'ce poste') + ' à ta position actuelle' + (d ? ' (à ' + d + ' m de sa place actuelle)' : '') + ' ?')) return;
  p.lat = +ll[0].toFixed(6); p.lng = +ll[1].toFixed(6); p._updatedAt = Date.now(); try { posteAutoZones(p); } catch (e) {}
  try { pushSharedChiefSliceNow(['postes']); } catch (e) {} saveState({ immediate: true }); syncMapLayers({ force: true }); closeModal(); renderAll(); V2.toast('✓ ' + (p.numero || 'Poste') + ' déplacé ici'); };

// v380 : règles de sécurité en battue au grand gibier (règles nationales : Code de l'environnement L.424-15, arrêté du 5 octobre 2020, recommandations OFB / fédérations)
// affichées à l'émargement, dans la rubrique Consignes, dans les réglages du chef et sur la fiche imprimée
V2.REGLES = [
  ['Avant la battue', [
    'Je porte un gilet ou une veste orange fluo, visible en permanence, du rond jusqu’au retour (y compris si je ne suis pas armé).',
    'J’écoute les consignes du chef de battue au rond et je signe le carnet avant de partir au poste.',
    'Je connais les signaux sonores : début de battue, fin de battue, animal blessé, accident.',
    'Mon arme est déchargée et ouverte pendant tous les déplacements (à pied comme en véhicule) et en dehors de mon poste.',
    'Les panneaux « chasse en cours » sont posés le jour même aux entrées de la zone et retirés à la fin.'
  ]],
  ['Au poste', [
    'Je ne charge mon arme qu’une fois arrivé au poste, après avoir repéré mes voisins et m’être signalé à eux.',
    'Je matérialise mon angle de 30° de chaque côté : 5 pas vers le voisin, puis 3 pas perpendiculaires vers l’extérieur de la traque (jalon ou repère visible).',
    'Je ne quitte jamais mon poste et je ne me déplace pas pendant la traque, sauf ordre du chef de battue.',
    'J’arrête immédiatement si un promeneur, un véhicule ou une personne apparaît dans mon secteur.'
  ]],
  ['Le tir', [
    'Je ne tire que sur un animal formellement identifié, jamais sur un bruit ou un mouvement.',
    'Je ne tire jamais dans l’angle des 30° vers mes voisins, les traqueurs, les routes, chemins, habitations, voies ferrées ou lignes électriques.',
    'Le tir est toujours fichant (vers le sol), à courte distance (30 mètres maximum en battue), jamais à hauteur d’homme ni à travers une haie ou un buisson.',
    'Je ne tire pas sur un animal qui rentre dans la traque, et je tiens compte des ricochets (rochers, eau, sol gelé).',
    'Dans la traque, le tir n’est permis que si le chef de battue l’autorise, et toujours fichant à courte distance.'
  ]],
  ['Fin de battue et animal blessé', [
    'Au signal de fin, je décharge aussitôt hors des angles de tir et je garde l’arme ouverte et visible.',
    'Je reste à mon poste jusqu’au signal de fin, même si la traque semble terminée.',
    'Un animal blessé est signalé au chef : je ne le suis pas seul, la recherche se fait avec un conducteur de chien de sang.',
    'Tout incident ou tir dangereux est signalé tout de suite au chef de battue.'
  ]],
  ['Comportement', [
    'Aucun alcool ni stupéfiant avant ou pendant la chasse.',
    'Le talkie-walkie sert à la sécurité et à l’organisation, pas à signaler le gibier.',
    'Je respecte les consignes particulières de l’ACCA, de la fédération (SDGC des Pyrénées-Orientales) et celles du jour données par le chef de battue.'
  ]]
];
V2.reglesHtml = (compact) => `<div class="regles-secu">${V2.REGLES.map(([t, L0]) => `<div class="rs-sec"><div class="rs-t">${V2.esc(t)}</div><ul>${L0.map(x => `<li>${V2.esc(x)}</li>`).join('')}</ul></div>`).join('')}${compact ? '' : '<div class="rs-src">Règles nationales de sécurité en battue au grand gibier (Code de l’environnement, OFB). Les consignes du jour et de l’ACCA s’y ajoutent.</div>'}</div>`;
V2.reglesPrint = () => V2.REGLES.map(([t, L0]) => `<div style="margin-top:4px"><b>${V2.esc(t)}</b><ul style="margin:2px 0 0 16px;padding:0">${L0.map(x => `<li>${V2.esc(x)}</li>`).join('')}</ul></div>`).join('');

// ===================== v381 : données personnelles (RGPD), sauvegardes, journal des erreurs, accessibilité =====================
V2.estChef = () => { try { return typeof isChiefAuthenticated === 'function' && isChiefAuthenticated(); } catch (e) { return false; } };
V2.moi = () => { try { return typeof getCurrentHunter === 'function' ? getCurrentHunter() : null; } catch (e) { return null; } };
V2.jour = () => new Date().toISOString().slice(0, 10);
V2.fichier = (nom, obj) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
V2.cleFb = x => String(x || '').replace(/[.#$\[\]\/]/g, '_');
V2.CONTACT = 'carnetdoradmin@gmail.com'; // contact affiché dans les mentions légales (à remplir)

// ---------- 1. Photos de documents : effacer celles qui sont encore dans la base ----------
// id = un chasseur, ou '*' = tous (bouton du chef)
V2.docsPurge = id => {
  if (!fbRef || typeof fbRef.child !== 'function') return Promise.resolve(0);
  let n = 0;
  return fbRef.child('hunters').transaction(cur => {
    n = 0; if (!cur || typeof cur !== 'object') return cur;
    const net = h => { if (!h || typeof h !== 'object' || (id !== '*' && String(h.id) !== String(id))) return; if (syHasDocs(h)) n++; SY_DOCS.forEach(f => delete h[f]); if (h.permis && typeof h.permis === 'object') delete h.permis.photo; };
    if (Array.isArray(cur)) cur.forEach(net); else Object.keys(cur).forEach(k => net(cur[k]));
    return cur;
  }, undefined, false).then(() => n).catch(() => 0);
};
V2.docsDansBase = () => { V2._docsN = null; try { fbRef.child('hunters').once('value').then(x => { const v = x.val() || {}; const l = Array.isArray(v) ? v : Object.values(v); V2._docsN = l.filter(h => syHasDocs(h)).length; if (window._donOpen) renderAll(); }, () => {}); } catch (e) {} };

// ---------- 2. Journal des erreurs (aucune donnée personnelle : version, écran, modèle de téléphone, message technique) ----------
V2.jr = { n: 0, vus: {} };
V2.jrQ = () => { try { return JSON.parse(localStorage.getItem('acca_journal_q') || '[]'); } catch (e) { return []; } };
V2.jrAppareil = () => { const u = navigator.userAgent || ''; let m = u.match(/iPhone OS (\d+)/) || u.match(/iPad.*OS (\d+)/); if (m) return 'iPhone iOS ' + m[1]; m = u.match(/Android (\d+)/); if (m) return 'Android ' + m[1]; return /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Autre'; };
V2.jrNote = (msg, src) => {
  try {
    msg = String(msg || '').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[mail]').replace(/\d{6,}/g, '#').replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!msg || /ResizeObserver loop|^Script error\.?$/i.test(msg)) return;
    const k = msg.slice(0, 90); if (V2.jr.vus[k] || V2.jr.n >= 5) return; V2.jr.vus[k] = 1; V2.jr.n++;
    const e = { t: Date.now(), v: String(typeof APP_BUILD_VERSION !== 'undefined' ? APP_BUILD_VERSION : '').split('.').pop(), m: msg, f: String(src || '').replace(/^.*\//, '').replace(/\?[^:]*/, '').slice(0, 60), r: V2.estChef() ? 'chef' : (V2.moi() ? 'chasseur' : 'non connecté'), a: V2.jrAppareil(), e: String(typeof tab !== 'undefined' ? tab : '').slice(0, 20), h: navigator.onLine === false ? 'hors réseau' : '' };
    const q = V2.jrQ(); q.push(e); localStorage.setItem('acca_journal_q', JSON.stringify(q.slice(-20)));
    setTimeout(V2.jrFlush, 1500);
  } catch (x) {}
};
V2.jrFlush = () => {
  try {
    if (navigator.onLine === false || !fbRef || typeof fbRef.child !== 'function') return;
    const q = V2.jrQ(); if (!q.length) return;
    localStorage.setItem('acca_journal_q', '[]');
    q.forEach(e => fbRef.child('_journal').child(e.t + '_' + Math.random().toString(36).slice(2, 7)).set(e).catch(() => {}));
  } catch (x) {}
};
window.addEventListener('error', ev => { if (ev && ev.message) V2.jrNote(ev.message, (ev.filename || '') + ':' + (ev.lineno || '')); });
window.addEventListener('unhandledrejection', ev => { const r = ev && ev.reason; const m = r && (r.message || r.code || r); if (/PERMISSION_DENIED|permission_denied|NetworkError|Failed to fetch|Load failed|aborted/i.test(String(m))) return; V2.jrNote('Promesse : ' + m, r && r.stack ? String(r.stack).split('\n')[1] : ''); });
window.addEventListener('online', () => setTimeout(V2.jrFlush, 3000));
setTimeout(V2.jrFlush, 8000);
V2.jrLoad = () => { try { fbRef.child('_journal').once('value').then(x => { const v = x.val() || {}, lim = Date.now() - 30 * 864e5; const l = []; Object.keys(v).forEach(k => { const e = v[k]; if (!e || Number(e.t) < lim) { if (V2.estChef()) fbRef.child('_journal').child(k).remove().catch(() => {}); } else l.push({ k, ...e }); }); V2._jr = l.sort((a, b) => b.t - a.t); if (window._donOpen) renderAll(); }, () => { V2._jr = []; }); } catch (e) {} };
V2.jrVider = () => { if (!confirm('Vider le journal des erreurs ?')) return; try { fbRef.child('_journal').remove(); } catch (e) {} V2._jr = []; renderAll(); };

// ---------- 3. Sauvegardes automatiques (sur le téléphone du chef, chaque semaine, 8 gardées) ----------
V2.svDb = () => V2._svDb || (V2._svDb = new Promise(ok => { try { const r = indexedDB.open('acca_sauvegardes', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } }));
V2.svListe = async () => { const d = await V2.svDb(); if (!d) return []; return new Promise(ok => { const out = [], st = d.transaction('s').objectStore('s'), q = st.openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return ok(out.sort((a, b) => b.at - a.at)); if (String(c.key).startsWith(ROOT_NAME + '|')) out.push({ key: c.key, at: c.value.at, why: c.value.why, n: c.value.n }); c.continue(); }; q.onerror = () => ok(out); }); };
V2.svFaire = async (why) => {
  const d = await V2.svDb(); if (!d) return false;
  const data = {}; ALL_SHARED_FB_KEYS.forEach(k => { if (s[k] !== undefined) data[k] = s[k]; });
  if (Array.isArray(data.hunters)) data.hunters = data.hunters.map(h => syNoDoc1(h));
  const n = { chasseurs: (s.hunters || []).length, battues: Object.keys(s.battues || {}).length, prelevements: (s.kills || []).length };
  const at = Date.now(), key = ROOT_NAME + '|' + new Date(at).toISOString().slice(0, 19) + (why ? '|' + why : '');
  await new Promise(ok => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put({ at, why: why || 'auto', n, v: APP_BUILD_VERSION, data: JSON.stringify(data) }, key); t.oncomplete = ok; t.onerror = ok; });
  const l = await V2.svListe(); if (l.length > 8) { const t = d.transaction('s', 'readwrite'); l.slice(8).forEach(x => t.objectStore('s').delete(x.key)); }
  try { localStorage.setItem('acca_sv_last_' + ROOT_NAME, String(at)); } catch (e) {}
  V2._svL = await V2.svListe(); return true;
};
V2.svAuto = () => { try { if (!V2.estChef() || !syReady) return; const last = Number(localStorage.getItem('acca_sv_last_' + ROOT_NAME) || 0); if (Date.now() - last > 7 * 864e5) V2.svFaire('auto'); } catch (e) {} };
setTimeout(V2.svAuto, 20000); setInterval(V2.svAuto, 6 * 3600e3);
V2.svGet = async key => { const d = await V2.svDb(); if (!d) return null; return new Promise(ok => { const q = d.transaction('s').objectStore('s').get(key); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); };
V2.svTelecharger = async key => { const x = await V2.svGet(key); if (!x) return; V2.fichier('sauvegarde-' + String(s.name || ROOT_NAME).replace(/[^\w-]+/g, '-') + '-' + new Date(x.at).toISOString().slice(0, 10) + '.json', { equipe: s.name || '', date: new Date(x.at).toISOString(), version: x.v, donnees: JSON.parse(x.data) }); };
V2.svRestaurer = async key => {
  const x = await V2.svGet(key); if (!x) return;
  if (!confirm('Remettre l’équipe comme le ' + new Date(x.at).toLocaleString('fr-FR') + ' ?\n\nTout ce qui a été fait depuis sera remplacé, sur tous les téléphones.\nUne copie de l’état actuel est faite avant, pour pouvoir revenir en arrière.')) return;
  await V2.svFaire('avant restauration');
  const data = JSON.parse(x.data);
  ALL_SHARED_FB_KEYS.forEach(k => { if (k in data) s[k] = data[k]; else if (Array.isArray(s[k])) s[k] = []; });
  saveState(); renderAll(); alert('✓ Équipe restaurée.');
};

// ---------- 4. Conservation : 3 saisons, ensuite on anonymise ----------
V2.saisonDe = iso => { const d = new Date(String(iso || '').slice(0, 10) + 'T12:00:00'); if (isNaN(d)) return null; return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; };
V2.limite = () => V2.saisonDe(V2.jour()) - 2; // saison en cours + les 2 précédentes
V2.vieux = iso => { const y = V2.saisonDe(iso); return y != null && y < V2.limite(); };
V2.consScan = () => {
  const r = { kills: [], sess: 0, pres: 0, arch: 0, membres: [] };
  (s.kills || []).forEach(k => { if (k && V2.vieux(k.date) && (k.photo || k.hunterId || (k.tireur && k.tireur !== 'Ancien membre' && !/import/i.test(k.tireur)))) r.kills.push(k); });
  Object.keys(s.battues || {}).forEach(d => { if (!V2.vieux(d)) return; const ss = (s.battues[d] || {}).sessions || {}; Object.values(ss).forEach(x => { if (x && ((x.as && Object.keys(x.as).length) || (x.trackers && x.trackers.length) || (x.consignesAck && Object.keys(x.consignesAck).length))) r.sess++; }); });
  (s.hunters || []).forEach(h => { if (!h) return; ['presentByDate', 'absentByDate', 'presentBySession'].forEach(f => { const o = h[f]; if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (V2.vieux(k.slice(0, 10))) r.pres++; }); }); });
  (s.seasonArchives || []).forEach(a => { if (a && V2.vieux(a.seasonStart) && (a.kills || []).some(k => k && (k.photo || k.hunterId || (k.tireur && k.tireur !== 'Ancien membre' && !/import/i.test(k.tireur))))) r.arch++; });
  // anciens membres : plus aucune présence ni prélèvement depuis 3 saisons (les chefs ne sont jamais proposés)
  const dern = {};
  const vu = (id, d) => { if (id && d && (!dern[id] || d > dern[id])) dern[id] = d; };
  (s.hunters || []).forEach(h => { if (!h) return; ['presentByDate', 'presentBySession'].forEach(f => { const o = h[f]; if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (o[k]) vu(String(h.id), k.slice(0, 10)); }); }); });
  const parNom = {}; (s.hunters || []).forEach(h => { if (h) parNom[hn(h)] = String(h.id); });
  (s.kills || []).forEach(k => { if (k) vu(String(k.hunterId || parNom[k.tireur] || ''), k.date); });
  (s.hunters || []).forEach(h => { if (!h || /chef/i.test(String(h.role || '')) || h.isChef) return; const d = dern[String(h.id)]; if (d && V2.vieux(d)) r.membres.push({ id: String(h.id), nom: hn(h), d }); });
  return r;
};
V2.anonKill = k => { if (!k) return; delete k.photo; k.hunterId = ''; if (k.tireur && !/import/i.test(k.tireur)) k.tireur = 'Ancien membre'; };
V2.consFaire = async () => {
  const r = V2.consScan(), tot = r.kills.length + r.sess + r.pres + r.arch;
  if (!tot && !r.membres.length) return alert('Rien à nettoyer : tout a moins de 3 saisons.');
  if (!confirm('Données de plus de 3 saisons :\n• ' + r.kills.length + ' prélèvement(s) : le nom du tireur et la photo sont retirés (espèce, date, poids et zone restent pour les bilans)\n• ' + r.sess + ' battue(s) : postes, traqueurs et émargements retirés\n• ' + r.pres + ' présence(s) effacée(s)\n• ' + r.arch + ' saison(s) archivée(s) anonymisée(s)' + (r.membres.length ? '\n• ' + r.membres.length + ' ancien(s) membre(s) supprimé(s) : ' + r.membres.map(m => m.nom).join(', ') : '') + '\n\nUne sauvegarde est faite avant. Continuer ?')) return;
  await V2.svFaire('avant nettoyage');
  r.kills.forEach(V2.anonKill);
  Object.keys(s.battues || {}).forEach(d => { if (!V2.vieux(d)) return; const ss = (s.battues[d] || {}).sessions || {}; Object.values(ss).forEach(x => { if (!x) return; x.as = {}; x.trackers = []; x.consignesAck = {}; }); });
  (s.hunters || []).forEach(h => { if (!h) return; ['presentByDate', 'absentByDate', 'presentBySession'].forEach(f => { const o = h[f]; if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (V2.vieux(k.slice(0, 10))) delete o[k]; }); }); });
  (s.seasonArchives || []).forEach(a => { if (!a || !V2.vieux(a.seasonStart)) return; (a.kills || []).forEach(V2.anonKill); Object.values(a.battues || {}).forEach(b => Object.values((b && b.sessions) || {}).forEach(x => { if (x) { x.as = {}; x.trackers = []; x.consignesAck = {}; } })); });
  r.membres.forEach(m => V2.membreEffacer(m.id, true));
  saveState(); renderAll(); alert('✓ Nettoyage fait.');
};
// supprime un membre : fiche, accès, et son nom retiré de l'historique
V2.membreEffacer = (hid, silencieux) => {
  hid = String(hid || ''); const h = (s.hunters || []).find(x => x && String(x.id) === hid); const nom = h ? hn(h) : '';
  if (!silencieux && !confirm('Supprimer le compte de ' + (nom || 'ce chasseur') + ' ?\n\nSa fiche est effacée et son nom est retiré des prélèvements et des battues. C’est définitif.')) return false;
  (s.kills || []).forEach(k => { if (k && (String(k.hunterId || '') === hid || (nom && k.tireur === nom))) V2.anonKill(k); });
  Object.values(s.battues || {}).forEach(b => Object.values((b && b.sessions) || {}).forEach(x => { if (!x) return; if (x.as) Object.keys(x.as).forEach(p => { if (String(x.as[p]) === hid) delete x.as[p]; }); if (Array.isArray(x.trackers)) x.trackers = x.trackers.filter(t => String(t && t.hunterId) !== hid); if (x.consignesAck) delete x.consignesAck[hid]; }));
  if (!s.deletedHunterIds || typeof s.deletedHunterIds !== 'object') s.deletedHunterIds = {};
  s.deletedHunterIds[hid] = true;
  s.hunters = (s.hunters || []).filter(x => x && String(x.id) !== hid);
  try { V2.pushDropHunter && V2.pushDropHunter(hid); } catch (e) {}
  try { fbRef.child('rgpdDemandes').child(V2.cleFb(hid)).remove(); } catch (e) {}
  try { firebase.database().ref('acca_live_v1/' + ROOT_NAME + '/' + V2.cleFb(hid)).remove(); } catch (e) {}
  if (!silencieux) { saveState(); renderLoginSelect(); renderAll(); }
  return true;
};
// positions en direct oubliées (téléphone éteint sans se déconnecter) : effacées après 12 h par le téléphone du chef
V2.liveMenage = () => { try { if (!V2.estChef()) return; const r = firebase.database().ref('acca_live_v1/' + ROOT_NAME); r.once('value').then(x => { const v = x.val() || {}, lim = Date.now() - 12 * 3600e3; Object.keys(v).forEach(k => { if (!v[k] || Number(v[k].t || 0) < lim) r.child(k).remove().catch(() => {}); }); }, () => {}); } catch (e) {} };
setTimeout(V2.liveMenage, 25000); setInterval(V2.liveMenage, 3 * 3600e3);

// ---------- 5. Droits des chasseurs : télécharger / demander la suppression ----------
V2.mesDonnees = () => {
  const me = V2.moi(); if (!me) return alert('Connectez-vous d’abord.');
  const id = String(me.id), nom = hn(me), prof = {};
  Object.keys(me).forEach(k => { if (!/^(pin|password|pass|code|pinHash|_docsIci)$/i.test(k) && !/Photo|Doc$/.test(k)) prof[k] = me[k]; });
  try { const pf = V2.PF && V2.PF[V2.cleFb(id)]; if (pf) { prof.surnom = pf.sn || ''; prof.photoDeProfil = V2.pfPhoto ? V2.pfPhoto(id) : ''; } } catch (e) {} // v401
  const kills = (s.kills || []).filter(k => k && (String(k.hunterId || '') === id || k.tireur === nom)).map(k => { const o = { ...k }; delete o.photo; return o; });
  const battues = [];
  Object.keys(s.battues || {}).sort().forEach(d => Object.entries((s.battues[d] || {}).sessions || {}).forEach(([sn, x]) => { if (!x) return; const poste = Object.keys(x.as || {}).find(p => String(x.as[p]) === id); const trq = (x.trackers || []).some(t => String(t && t.hunterId) === id); const em = x.consignesAck && x.consignesAck[id]; if (poste || trq || em) battues.push({ date: d, demiJournee: sn, poste: poste || '', traqueur: trq, emargement: em || null }); }));
  V2.fichier('mes-donnees-' + nom.replace(/[^\wÀ-ÿ-]+/g, '-') + '-' + V2.jour() + '.json', { equipe: s.name || '', commune: s.commune || '', exporteLe: new Date().toISOString(), profil: prof, battues, prelevements: kills, aSavoir: 'Les photos de vos documents et Mon Carnet d’Or ne sont pas inclus : ils sont chiffrés et ne s’ouvrent que sur vos appareils. Votre code PIN n’est pas inclus.' });
};
V2.demSuppr = () => {
  const me = V2.moi(); if (!me) return;
  if (!confirm('Demander la suppression de votre compte ?\n\nLe chef reçoit la demande et supprime votre fiche. Votre nom sera retiré des prélèvements et des battues.\nLes photos de vos documents sont effacées de ce téléphone tout de suite.')) return;
  try { fbRef.child('rgpdDemandes').child(V2.cleFb(me.id)).set({ id: String(me.id), nom: hn(me), at: Date.now() }); } catch (e) {}
  try { V2.liveSet && V2.liveSet(false); } catch (e) {}
  const h = (s.hunters || []).find(x => x && String(x.id) === String(me.id)); if (h) { SY_DOCS.forEach(f => delete h[f]); if (h.permis && typeof h.permis === 'object') delete h.permis.photo; persistLocalStateNow(); }
  try { V2.docsPurge(me.id); } catch (e) {}
  V2._dem = { ...(V2._dem || {}), [V2.cleFb(me.id)]: { id: String(me.id), nom: hn(me), at: Date.now() } };
  alert('✓ Demande envoyée au chef.'); renderAll();
};
V2._dem = {};
setTimeout(() => { try { fbRef.child('rgpdDemandes').on('value', x => { V2._dem = x.val() || {}; }, () => {}); } catch (e) {} }, 3000);

// ---------- 6. Confidentialité et mentions légales ----------
V2.confidentialite = () => {
  const eq = V2.esc(s.name || 'l’ACCA'), com = V2.esc(String(s.commune || '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim()), ct = V2.CONTACT ? ` (contact : ${V2.esc(V2.CONTACT)})` : '';
  const T = (t, x) => `<div class="sheet-alt space-y-1"><div class="font-extrabold text-[#13251e] text-sm">${t}</div><div class="text-xs text-slate-700 leading-relaxed">${x}</div></div>`;
  $('mc').innerHTML = `<div class="flex items-start justify-between gap-2"><h3 class="font-display font-extrabold text-lg text-[#13251e]">Confidentialité et mentions légales</h3><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>
  ${T('Qui est responsable de vos données ?', `L’association de chasse de l’équipe (${eq}${com ? ', ' + com : ''}), représentée par son président, est responsable des données de ses membres. L’application Carnet d’Or est éditée par Rémi Jacoby, chasseur bénévole${ct}.`)}
  ${T('À quoi servent-elles ?', 'Organiser les battues : liste des membres, présences, postes, émargement des consignes de sécurité, prélèvements et plan de chasse, alertes et notifications. Ces traitements sont nécessaires à la vie de l’association et à la sécurité des battues. Aucune publicité, aucune revente, aucun suivi commercial.')}
  ${T('Quelles données ?', 'Identité, téléphone, e-mail, adresse, contact d’urgence, numéro et date du permis, assurance, validation annuelle ; présences, postes, émargements ; prélèvements (espèce, poids, lieu, tireur).<br>• <b>Photos de documents</b> (permis, assurance, timbre) : uniquement sur votre téléphone, jamais envoyées.<br>• <b>Mon Carnet d’Or</b> : uniquement sur votre téléphone.<br>• <b>Position en direct</b> : seulement si vous l’activez, visible par le chef de battue, effacée dès l’arrêt (au plus tard 12 h après). Aucun historique de vos déplacements.<br>• <b>Commentaires des battues</b> : visibles par l’équipe ; chacun peut effacer les siens, le chef peut modérer.<br>• <b>Photo de profil et surnom</b> (facultatifs) : visibles par l’équipe ; vous pouvez les changer ou les enlever à tout moment dans Mon compte.<br>• <b>La Cabane (chat de l’équipe)</b> : messages écrits et vocaux, photos, sondages. les messages de « Toute l’équipe » sont visibles par l’équipe ; ceux d’un groupe ou d’un message privé ne s’affichent qu’à leurs membres (ils ne sont pas chiffrés et restent dans la base de l’équipe). L’équipe voit aussi si vous êtes en ligne, quand vous avez été vu, quand vous écrivez et jusqu’où vous avez lu une discussion. Chacun peut supprimer ses messages, le chef peut modérer ; effacés au bout d’un an ou avec le compte. Les vidéos TikTok ou YouTube ne se chargent que si vous touchez « Lire ».<br>• <b>Dictée, photo de bague, vue caméra</b> : seulement quand vous les utilisez. La photo de bague et l’image de la caméra restent sur le téléphone (rien n’est envoyé ni gardé). La dictée passe par la reconnaissance vocale de votre téléphone (Google ou Apple), selon ses propres règles ; seul le texte obtenu est utilisé.<br>• <b>Journal des erreurs</b> : version, modèle de téléphone et message technique, sans nom, gardé 30 jours.')}
  ${T('Combien de temps ?', 'Tant que vous êtes membre. Au-delà de 3 saisons, les noms sont retirés des prélèvements et des battues (seuls les chiffres restent pour les bilans), et les membres partis sont supprimés.')}
  ${T('Qui y a accès ?', 'Les membres de votre équipe (le chef voit les fiches complètes, les chasseurs voient les noms et les postes). Hébergement des données : Google Firebase (serveurs en Belgique, Union européenne) ; application servie par GitHub Pages ; notifications par Cloudflare. Cartes : IGN. Météo : Open-Meteo (position de la commune ou du point choisi par le chef, pas la vôtre). Mon Carnet d’Or et les photos de documents : copie chiffrée dans votre téléphone avant l’envoi, lisible seulement sur vos appareils avec votre code.')}
  ${T('Vos droits', 'Vous pouvez consulter, corriger (Mon compte), télécharger vos données et demander la suppression de votre compte (Réglages › Mes données). Vous pouvez aussi vous opposer à un traitement ou en demander la limitation auprès du président de l’association. En cas de désaccord, vous pouvez saisir la CNIL (cnil.fr).')}
  ${T('Mentions légales', 'Éditeur : Rémi Jacoby, à titre bénévole et non commercial. Contact : <a href="mailto:' + V2.CONTACT + '" class="underline font-bold">' + V2.CONTACT + '</a>. Hébergeur du site : GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Hébergeur des données : Google Ireland Ltd, Gordon House, Barrow Street, Dublin 4, Irlande. Fonds de carte © IGN. L’application aide à l’organisation ; elle ne remplace pas le carnet de battue officiel ni les consignes de la fédération.')}`;
  $('modal').classList.remove('hidden');
};

// ---------- 7. Rubriques des Réglages ----------
V2.rgpdCard = () => {
  const me = V2.moi(), chef = V2.estChef(), op = Boolean(window._rgpdOpen), dem = me && V2._dem && V2._dem[V2.cleFb(me.id)];
  return `<div class="sheet space-y-2" style="border-top:4px solid #235946"><button type="button" onclick="window._rgpdOpen=!window._rgpdOpen;renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer" aria-expanded="${op}"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Vie privée</div><div class="font-display font-extrabold text-base text-[#13251e]">🛡️ Mes données</div></div><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${op ? '▲ Fermer' : ''}</span></button>
  ${op ? `<div class="space-y-2 pt-2 border-t border-dashed border-[#d9d1c1]">
    <button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="V2.confidentialite()">📄 Confidentialité et mentions légales</button>
    ${me ? `<button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="V2.mesDonnees()">⬇️ Télécharger mes données</button>` : ''}
    ${me && !chef ? (dem ? `<div class="sheet-alt text-xs text-[#9a470e] font-extrabold">⏳ Demande de suppression envoyée le ${new Date(dem.at).toLocaleDateString('fr-FR')}. Le chef va la traiter.</div>` : `<button type="button" class="btn btn-danger w-full text-xs py-2.5" onclick="V2.demSuppr()">Demander la suppression de mon compte</button>`) : ''}
    ${chef ? `<div class="text-[11px] text-slate-500">Chef de battue : pour supprimer votre propre compte, contactez l’administrateur.</div>` : ''}
  </div>` : ''}</div>`;
};
V2.donneesCard = () => {
  if (!V2.estChef()) return '';
  const op = Boolean(window._donOpen), dem = Object.values(V2._dem || {}).filter(d => d && (s.hunters || []).some(h => h && String(h.id) === String(d.id)));
  let r = { kills: [], sess: 0, pres: 0, arch: 0, membres: [] }; try { r = V2.consScan(); } catch (e) {}
  const aNet = r.kills.length + r.sess + r.pres + r.arch + r.membres.length, jr = V2._jr, sv = V2._svL || [];
  const badge = dem.length ? `<span class="px-2 py-0.5 rounded-full bg-[#b91c1c] text-white text-[10px] font-extrabold">${dem.length} demande${dem.length > 1 ? 's' : ''}</span>` : '';
  const fr = t => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  const h3 = t => `<div class="font-extrabold text-[#13251e] text-sm pt-1">${t}</div>`;
  return `<div class="sheet space-y-2" style="border-top:4px solid #153b2e"><button type="button" onclick="window._donOpen=!window._donOpen;if(window._donOpen){V2.jrLoad();V2.docsDansBase();V2.svListe().then(l=>{V2._svL=l;renderAll()})}renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer" aria-expanded="${op}"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Chef de battue</div><div class="font-display font-extrabold text-base text-[#13251e]">🗄️ Données de l’équipe</div></div><span class="flex items-center gap-1.5">${badge}<span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${op ? '▲ Fermer' : ''}</span></span></button>
  ${op ? `<div class="space-y-2 pt-2 border-t border-dashed border-[#d9d1c1] text-xs">
    ${dem.length ? `${h3('Demandes de suppression')}${dem.map(d => `<div class="sheet-alt flex items-center justify-between gap-2"><span><b>${V2.esc(d.nom)}</b><br><span class="text-slate-500">le ${new Date(d.at).toLocaleDateString('fr-FR')}</span></span><button type="button" class="btn btn-danger text-xs py-2 px-3" onclick="V2.membreEffacer('${V2.esc(d.id)}')">Supprimer le compte</button></div>`).join('')}` : ''}
    ${h3('💾 Sauvegardes automatiques')}
    <div class="text-slate-600 leading-snug">Une copie de toute l’équipe est faite chaque semaine sur ce téléphone (les 8 dernières sont gardées).</div>
    ${sv.length ? sv.map(x => `<div class="sheet-alt flex items-center justify-between gap-2"><span><b>${fr(x.at)}</b>${x.why && x.why !== 'auto' ? ` · ${V2.esc(x.why)}` : ''}<br><span class="text-slate-500">${x.n ? `${x.n.chasseurs} chasseur${x.n.chasseurs > 1 ? 's' : ''} · ${x.n.battues} battue${x.n.battues > 1 ? 's' : ''} · ${x.n.prelevements} prélèvement${x.n.prelevements > 1 ? 's' : ''}` : ''}</span></span><span class="flex gap-1 shrink-0"><button type="button" class="btn btn-soft text-xs py-2 px-2.5" onclick="V2.svTelecharger('${V2.esc(x.key)}')" aria-label="Télécharger la sauvegarde du ${fr(x.at)}">⬇️</button><button type="button" class="btn btn-soft text-xs py-2 px-2.5" onclick="V2.svRestaurer('${V2.esc(x.key)}')">Restaurer</button></span></div>`).join('') : `<div class="text-slate-500">Aucune sauvegarde sur ce téléphone pour l’instant.</div>`}
    <button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="V2.svFaire('manuelle').then(()=>{alert('✓ Sauvegarde faite.');renderAll()})">Sauvegarder maintenant</button>
    ${h3('🧹 Conservation : 3 saisons')}
    <div class="text-slate-600 leading-snug">Au-delà de 3 saisons (avant le 1er juillet ${V2.limite()}), les noms sont retirés des prélèvements et des battues ; les chiffres restent pour les bilans. Les membres sans présence ni prélèvement depuis 3 saisons sont supprimés.</div>
    ${aNet ? `<div class="sheet-alt">${r.kills.length} prélèvement(s), ${r.sess} battue(s), ${r.pres} présence(s)${r.arch ? `, ${r.arch} saison(s) archivée(s)` : ''}${r.membres.length ? `, ${r.membres.length} ancien(s) membre(s)` : ''} à traiter.</div><button type="button" class="btn btn-accent w-full text-xs py-2.5" onclick="V2.consFaire()">Nettoyer les données anciennes</button>` : `<div class="sheet-alt text-[#15803d] font-extrabold">✓ Rien de plus de 3 saisons.</div>`}
    ${h3('📱 Photos de documents')}
    <div class="text-slate-600 leading-snug">Elles restent sur le téléphone de chaque chasseur. ${V2._docsN == null ? '' : V2._docsN ? `<b>${V2._docsN} fiche(s)</b> ont encore des photos dans la base (envoyées par une ancienne version) : elles partent toutes seules quand le chasseur ouvre la nouvelle version.` : '✓ Plus aucune photo dans la base.'}</div>
    ${V2._docsN ? `<button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="if(confirm('Effacer maintenant toutes les photos de documents encore dans la base ?\\n\\nLes chasseurs qui n’ont pas encore ouvert la nouvelle version devront reprendre leurs photos.'))V2.docsPurge('*').then(n=>{alert('✓ '+n+' fiche(s) nettoyée(s).');V2.docsDansBase()})">Effacer les photos restées dans la base</button>` : ''}
    ${h3('🐞 Journal des erreurs')}
    <div class="text-slate-600 leading-snug">Les plantages des téléphones de l’équipe arrivent ici (sans nom), gardés 30 jours.</div>
    ${jr == null ? `<div class="text-slate-500">Chargement…</div>` : jr.length ? `<div class="space-y-1 max-h-64 overflow-y-auto">${jr.slice(0, 40).map(e => `<div class="sheet-alt"><b>${fr(e.t)}</b> · v${V2.esc(e.v)} · ${V2.esc(e.a)} · ${V2.esc(e.r)}${e.e ? ' · ' + V2.esc(e.e) : ''}${e.h ? ' · ' + V2.esc(e.h) : ''}<div class="text-slate-700 break-words">${V2.esc(e.m)}</div>${e.f ? `<div class="text-slate-400">${V2.esc(e.f)}</div>` : ''}</div>`).join('')}</div><button type="button" class="btn btn-soft w-full text-xs py-2" onclick="V2.jrVider()">Vider le journal</button>` : `<div class="sheet-alt text-[#15803d] font-extrabold">✓ Aucune erreur ces 30 derniers jours.</div>`}
  </div>` : ''}</div>`;
};

// ---------- 8. Position en direct : accord et indicateur permanent ----------
(() => {
  const set0 = V2.liveSet;
  V2.liveSet = on => {
    if (on && !localStorage.getItem('acca_live_accord')) {
      if (!confirm('Partager ma position en direct ?\n\n• Visible par le chef de battue pendant que l’application est ouverte.\n• Effacée dès que vous arrêtez ou fermez l’application (au plus tard 12 h après).\n• Aucun historique de vos déplacements n’est gardé.\n\nVous pouvez arrêter à tout moment.')) { const b = document.getElementById('v2-live-state'); if (b) b.innerHTML = V2.liveHtml(); return; }
      try { localStorage.setItem('acca_live_accord', String(Date.now())); } catch (e) {}
    }
    return set0(on);
  };
  const pill = () => {
    let el = document.getElementById('live-pill'); const on = V2.liveOn() && V2._lw != null;
    if (!on) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'live-pill'; el.type = 'button'; el.setAttribute('aria-label', 'Position partagée en direct. Toucher pour arrêter.'); el.onclick = () => { if (confirm('Arrêter le partage de ma position ?')) V2.liveSet(false); setTimeout(pill, 50); }; el.innerHTML = '<span class="lp-dot"></span>Position partagée'; document.body.appendChild(el); }
  };
  V2.livePill = pill;
  setInterval(pill, 3000); setTimeout(pill, 4000);
})();

// ---------- 9. Accessibilité : un nom lisible pour chaque bouton-symbole, champs et images ----------
V2.A11Y = { '✕': 'Fermer', '×': 'Fermer', '✖': 'Fermer', '+': 'Ajouter', '＋': 'Ajouter', '−': 'Retirer', '-': 'Retirer', '–': 'Retirer', '▲': 'Replier', '▼': 'Déplier', '▾': 'Déplier', '▴': 'Replier', '↶': 'Annuler', '↺': 'Recommencer', '⋮': 'Plus d’options', '⋯': 'Plus d’options', '←': 'Retour', '‹': 'Précédent', '→': 'Suivant', '›': 'Suivant', '✎': 'Modifier', '✏️': 'Modifier', '🗑': 'Supprimer', '🗑️': 'Supprimer', '⬇️': 'Télécharger', '📍': 'Ma position', '⛶': 'Plein écran', '🔍': 'Rechercher', '⚙️': 'Réglages', '✓': 'Valider', '📷': 'Photo', '🖨️': 'Imprimer' };
V2.a11y = root => {
  try {
    (root || document).querySelectorAll('button:not([aria-label]),[role="button"]:not([aria-label]),a:not([aria-label])').forEach(b => {
      const t = (b.textContent || '').replace(/\s+/g, ' ').trim();
      if (/[A-Za-zÀ-ÿ0-9]{2,}/.test(t)) return;
      const ico = b.querySelector('[data-em]'), em = ico ? ico.getAttribute('data-em') : '';
      const nom = b.getAttribute('title') || V2.A11Y[t] || V2.A11Y[em] || '';
      if (nom) b.setAttribute('aria-label', nom);
    });
    (root || document).querySelectorAll('input:not([type=hidden]):not([aria-label]),select:not([aria-label]),textarea:not([aria-label])').forEach(i => {
      if (i.closest('label') || (i.id && document.querySelector('label[for="' + CSS.escape(i.id) + '"]'))) return;
      const prev = i.previousElementSibling, lab = prev && prev.tagName === 'LABEL' ? prev.textContent.trim() : '';
      const n = lab || i.getAttribute('placeholder') || i.getAttribute('title') || i.name || ''; if (n) i.setAttribute('aria-label', n.slice(0, 80));
    });
    (root || document).querySelectorAll('img:not([alt])').forEach(i => i.setAttribute('alt', ''));
  } catch (e) {}
};
V2._a11yT = 0;
V2._a11yQ = new Set();
new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) V2._a11yQ.add(n); else if (n.parentElement) V2._a11yQ.add(n.parentElement); })); if (V2._a11yT || !V2._a11yQ.size) return; V2._a11yT = setTimeout(() => { V2._a11yT = 0; const q = [...V2._a11yQ]; V2._a11yQ.clear(); if (q.length > 40) return V2.a11y(); q.forEach(n => { if (n.isConnected) { V2.a11y(n); if (n.matches && n.matches('button,a,input,select,textarea,img,[role="button"]') && n.parentElement) V2.a11y(n.parentElement); } }); }, 200); }).observe(document.body, { childList: true, subtree: true });
setTimeout(() => V2.a11y(), 1500);
(() => { const m = document.getElementById('modal'); if (m) { m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); } })();
// photos de documents des autres déjà enregistrées sur ce téléphone (anciennes versions) : on les oublie ; les miennes sont gardées
V2.docsMenage = () => {
  try {
    if (typeof syHasDocs !== 'function') return;
    const me = V2.moi(), moi = me ? String(me.id) : ''; let ch = false, mark = false;
    if (!moi && !V2.estChef()) return; // personne de connecté : on ne touche à rien
    if (moi && V2._docsVerif !== moi && fbRef && typeof fbRef.child === 'function') { // une fois par connexion : mes photos encore dans la base ?
      V2._docsVerif = moi;
      fbRef.child('hunters').once('value').then(x => { try { syDocsDepuis(syKeys(x.val(), syDec)); if (window._docsAPurger) { window._docsAPurger = false; persistLocalStateNow(); V2.docsPurge(moi); } } catch (e) {} }, () => {});
    }
    (s.hunters || []).forEach(h => {
      if (!h || h._docsIci || !syHasDocs(h)) return;
      const pp = h.permis && typeof h.permis === 'object' ? h.permis.photo : '';
      if (!h.docsJoints) { h.docsJoints = { permis: Boolean(h.permisPhoto || h.permitPhoto || h.photoPermis || h.permitPhotoData || pp), assurance: Boolean(h.assuranceDoc), validation: Boolean(h.validationDoc) }; mark = true; }
      if (moi && String(h.id) === moi) { h._docsIci = true; setTimeout(() => V2.docsPurge(moi), 1500); }
      else { SY_DOCS.forEach(f => delete h[f]); if (pp) delete h.permis.photo; }
      ch = true;
    });
    if (ch) { persistLocalStateNow(); try { if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false); } catch (e) {} if (mark && syReady) syncNow(); }
  } catch (e) {}
};
setTimeout(V2.docsMenage, 3000); setInterval(V2.docsMenage, 10000);
// v382 : mode fluide automatique sur les Android moyens (moins de 8 Go ou moins de 8 cœurs) et les vieux téléphones
V2.lite = () => { try { const n = navigator, u = n.userAgent || ''; const pref = localStorage.getItem('acca_fluide'); if (pref === '1') return true; if (pref === '0') return false; if (V2.weak && V2.weak()) return true; if (!/Android/i.test(u)) return false; const mem = Number(n.deviceMemory) || 4, cpu = Number(n.hardwareConcurrency) || 4; return mem < 8 || cpu < 8; } catch (e) { return false; } };
V2.liteApply = () => { try { document.body.classList.toggle('perf-lite', V2.lite()); } catch (e) {} };
V2.liteApply();
// v382 : les calculs de saison (classement, prélèvements par chasseur, liste des battues) ne sont refaits que si les données ont changé
V2.rev = 0;
(() => {
  try { const a = syApply; syApply = function () { V2.rev++; return a.apply(this, arguments); }; } catch (e) {}
  try { const b = saveState; saveState = function () { V2.rev++; return b.apply(this, arguments); }; } catch (e) {}
  const memo = (fn, kf) => { const c = new Map(); return function () { let k; try { k = V2.rev + '|' + D + '|' + SESS + '|' + ((V2.moi() || {}).id || '') + '|' + kf.apply(null, arguments); } catch (e) { return fn.apply(this, arguments); } if (c.has(k)) return c.get(k); if (c.size > 60) c.clear(); const r = fn.apply(this, arguments); c.set(k, r); return r; }; };
  try { getSeasonBattuesList = memo(getSeasonBattuesList, () => ''); } catch (e) {}
  try { getSeasonHunterRanking = memo(getSeasonHunterRanking, l => Array.isArray(l) ? l.length + ':' + (l[0] && l[0].id) + ':' + (l[l.length - 1] && l[l.length - 1].id) : String(l)); } catch (e) {}
  try { getHunterSeasonKills = memo(getHunterSeasonKills, h => h ? String(h.id) + ':' + (h.prenom || '') + (h.nom || '') : ''); } catch (e) {}
})();

// v383 : à l'heure de début ou de fin de traque, les bandeaux « chasse en cours » apparaissent ou disparaissent tout seuls
V2._encoursSig = '';
setInterval(cdoBg(() => { try { const sd = typeof getSessionData === 'function' ? getSessionData(D, SESS) : null; const sig = String(V2.chasseEnCours()) + '|' + String(sd ? getTraqueLiveStatus(sd, D, new Date()).isLive : ''); if (V2._encoursSig && sig !== V2._encoursSig) { V2.liveTick(); renderAll(); if (tab === 'chef' && typeof ChiefConsole !== 'undefined' && ChiefConsole.render) ChiefConsole.render(); } V2._encoursSig = sig; } catch (e) {} }), 20000);

// ===================== v386 : boussole de sécurité (réalité augmentée) =====================
// nouveaux points d'intérêt : ce sont des directions de tir interdites
V2.POI.splice(V2.POI.length - 1, 0, ['maison', '🏠', 'Habitation'], ['route', '🛣️', 'Route / chemin']);
V2.geo = {
  rad: d => d * Math.PI / 180,
  dist: (a, b) => { const R = 6371000, la1 = V2.geo.rad(a[0]), la2 = V2.geo.rad(b[0]), dl = V2.geo.rad(b[0] - a[0]), dn = V2.geo.rad(b[1] - a[1]); const x = Math.sin(dl / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); },
  cap: (a, b) => { const la1 = V2.geo.rad(a[0]), la2 = V2.geo.rad(b[0]), dn = V2.geo.rad(b[1] - a[1]); const y = Math.sin(dn) * Math.cos(la2), x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dn); return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; },
  ecart: (a, b) => { let d = ((a - b) % 360 + 540) % 360 - 180; return d; }
};

// ---------- Boussole de sécurité ----------
V2.ANGLE = 30; // règle des 30° : on ne tire jamais à moins de 30° de la ligne d'un voisin
V2.bs = { on: false, pos: null, acc: null, cap: null, mode: 'radar', stream: null, wid: null };
V2.bsPoste = () => {
  try {
    const sd = getSessionData(D, SESS) || {}, me = V2.moi(), as = sd.as || {};
    const pid = me ? Object.keys(as).find(k => String(as[k]) === String(me.id)) : '';
    let p = pid ? (s.postes || []).find(x => String(x.id) === String(pid)) : null;
    if (!p && V2.bs.pos) { let best = null, bd = 1e9; (s.postes || []).forEach(x => { if (!x || !Number.isFinite(+x.lat)) return; const d = V2.geo.dist(V2.bs.pos, [+x.lat, +x.lng]); if (d < bd) { bd = d; best = x; } }); if (best && bd < 150) p = best; }
    return p || null;
  } catch (e) { return null; }
};
V2.bsCibles = () => {
  const ici = V2.bs.pos || (() => { const p = V2.bsPoste(); return p ? [+p.lat, +p.lng] : null; })(); if (!ici) return [];
  const sd = (() => { try { return getSessionData(D, SESS) || {}; } catch (e) { return {}; } })(), as = sd.as || {}, mine = V2.bsPoste(), out = [];
  const enBattue = (() => { try { return V2.chasseEnCours(); } catch (e) { return false; } })();
  (s.postes || []).forEach(p => {
    if (!enBattue || !p || !as[p.id] || !Number.isFinite(+p.lat) || (mine && String(p.id) === String(mine.id))) return;
    const d = V2.geo.dist(ici, [+p.lat, +p.lng]); if (d > 1200 || d < 3) return;
    const hid = as[p.id], h = hid ? (s.hunters || []).find(x => String(x.id) === String(hid)) : null;
    out.push({ k: 'poste', nom: 'Poste ' + (p.numero || p.nom || ''), qui: h ? hn(h) : '', hid: h ? h.id : '', d, cap: V2.geo.cap(ici, [+p.lat, +p.lng]), occupe: Boolean(h) });
  });
  (s.pois || []).forEach(p => {
    if (!p || !/^(maison|route)$/.test(p.type) || !Number.isFinite(+p.lat)) return;
    const d = V2.geo.dist(ici, [+p.lat, +p.lng]); if (d > 1500) return;
    out.push({ k: p.type, nom: (p.type === 'maison' ? 'Habitation' : 'Route') + (p.nom ? ' · ' + p.nom : ''), d, cap: V2.geo.cap(ici, [+p.lat, +p.lng]) });
  });
  if (hasLocal && hasLocal()) { const d = V2.geo.dist(ici, [+s.localChasse.lat, +s.localChasse.lng]); if (d < 1500 && d > 20) out.push({ k: 'maison', nom: 'Local de chasse', d, cap: V2.geo.cap(ici, [+s.localChasse.lat, +s.localChasse.lng]) }); }
  return out.sort((a, b) => a.d - b.d);
};
V2.bsDanger = (cap, cibles) => { if (cap == null) return null; let pire = null; cibles.forEach(c => { const e = Math.abs(V2.geo.ecart(cap, c.cap)); if (e < V2.ANGLE && (!pire || c.d < pire.d)) pire = { ...c, e }; }); return pire; };
V2.bsOpen = async () => {
  if (V2.bs.on) return;
  // iPhone : l'accès à la boussole se demande au moment du toucher
  try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) {}
  V2.bs.on = true; V2.bs.cap = null;
  const el = document.createElement('div'); el.id = 'bs'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Boussole de sécurité');
  el.innerHTML = `<video id="bs-vid" playsinline muted autoplay></video><div id="bs-ar"></div>
    <div class="bs-top"><div><div class="bs-k">Boussole de sécurité</div><div id="bs-sub" class="bs-s">Recherche de la position…</div></div><button type="button" class="bs-x" onclick="V2.bsClose()" aria-label="Fermer">✕</button></div>
    <div id="bs-radar"></div>
    <div id="bs-etat" class="bs-etat"></div>
    <div class="bs-bas"><div class="bs-modes"><button type="button" id="bs-m-radar" onclick="V2.bsMode('radar')">Radar</button><button type="button" id="bs-m-cam" onclick="V2.bsMode('cam')">Vue caméra</button></div>
    <div class="bs-avert">Aide visuelle : précision de quelques mètres et quelques degrés. Elle ne remplace jamais l’identification de la cible ni les consignes du chef. Règle des ${V2.ANGLE}° : jamais de tir à moins de ${V2.ANGLE}° de la direction d’un voisin, d’une habitation ou d’une route.</div></div>`;
  document.body.appendChild(el); document.body.classList.add('bs-ouvert');
  const onO = e => {
    let c = null;
    if (typeof e.webkitCompassHeading === 'number') c = e.webkitCompassHeading;
    else if (e.absolute !== false && typeof e.alpha === 'number') { c = 360 - e.alpha; const so = (screen.orientation && screen.orientation.angle) || window.orientation || 0; c = (c + so + 360) % 360; }
    if (c != null && Number.isFinite(c)) { V2.bs.cap = V2.bs.cap == null ? c : (V2.bs.cap + V2.geo.ecart(c, V2.bs.cap) * 0.35 + 360) % 360; }
  };
  V2.bs.onO = onO;
  window.addEventListener('deviceorientationabsolute', onO, true); window.addEventListener('deviceorientation', onO, true);
  try { V2.bs.wid = navigator.geolocation.watchPosition(p => { V2.bs.pos = [p.coords.latitude, p.coords.longitude]; V2.bs.acc = Math.round(p.coords.accuracy || 0); }, () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }); } catch (e) {}
  V2.bsMode(V2.e3pref && V2.weak && V2.weak() ? 'radar' : V2.bs.mode);
  const tick = () => { if (!V2.bs.on) return; V2.bsDessin(); V2.bs.raf = requestAnimationFrame(tick); };
  V2.bs.last = 0; V2.bs.raf = requestAnimationFrame(tick);
};
V2.bsClose = () => {
  V2.bs.on = false; cancelAnimationFrame(V2.bs.raf);
  try { window.removeEventListener('deviceorientationabsolute', V2.bs.onO, true); window.removeEventListener('deviceorientation', V2.bs.onO, true); } catch (e) {}
  try { if (V2.bs.wid != null) navigator.geolocation.clearWatch(V2.bs.wid); } catch (e) {} V2.bs.wid = null;
  try { V2.bs.stream && V2.bs.stream.getTracks().forEach(t => t.stop()); } catch (e) {} V2.bs.stream = null;
  const el = document.getElementById('bs'); if (el) el.remove(); document.body.classList.remove('bs-ouvert');
};
V2.bsMode = async m => {
  V2.bs.mode = m; const v = document.getElementById('bs-vid'); if (!v) return;
  ['radar', 'cam'].forEach(k => { const b = document.getElementById('bs-m-' + k); if (b) b.classList.toggle('on', k === m); });
  document.getElementById('bs').classList.toggle('cam', m === 'cam');
  if (m === 'cam') {
    try { if (!V2.bs.stream) V2.bs.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); v.srcObject = V2.bs.stream; await v.play().catch(() => {}); }
    catch (e) { V2.toast ? V2.toast('Caméra indisponible : mode radar.') : 0; V2.bsMode('radar'); }
  } else { try { V2.bs.stream && V2.bs.stream.getTracks().forEach(t => t.stop()); } catch (e) {} V2.bs.stream = null; v.srcObject = null; }
  V2.bs.last = 0;
};
V2.bsDessin = () => {
  const now = performance.now(); if (now - V2.bs.last < 70) return; V2.bs.last = now;
  const cibles = V2.bsCibles(), cap = V2.bs.cap, mine = V2.bsPoste(), esc = V2.esc;
  const sub = document.getElementById('bs-sub');
  if (sub) sub.textContent = (mine ? 'Poste ' + (mine.numero || mine.nom || '') : 'Hors poste') + ' · ' + (V2.bs.pos ? 'GPS ± ' + (V2.bs.acc || '?') + ' m' : (mine ? 'position du poste' : 'GPS en attente')) + ' · ' + (cap == null ? 'boussole indisponible' : 'cap ' + Math.round(cap) + '°');
  const dg = V2.bsDanger(cap, cibles), etat = document.getElementById('bs-etat');
  if (etat) {
    if (cap == null) { etat.className = 'bs-etat neutre'; etat.innerHTML = cibles.length ? 'Tournez le téléphone : la boussole n’envoie pas encore de cap. Le radar est orienté nord en haut.' : (V2.chasseEnCours() ? 'Aucun chasseur posté, habitation ou route connue autour de vous.' : 'Pas de battue en cours : seuls les habitations et routes sont affichées. Les postes occupés apparaissent pendant une battue.'); }
    else if (dg) { etat.className = 'bs-etat rouge'; etat.innerHTML = `<b>TIR INTERDIT dans cette direction</b>${esc(dg.nom)}${dg.qui ? ' (' + esc(dg.qui) + ')' : ''} à ${Math.round(dg.d)} m`; if (navigator.vibrate && !V2.bs.vib) { navigator.vibrate(120); V2.bs.vib = true; } }
    else { etat.className = 'bs-etat vert'; etat.innerHTML = '<b>Direction hors des angles interdits</b>Identifiez toujours votre cible et votre arrière-plan avant de tirer.'; V2.bs.vib = false; }
  }
  if (V2.bs.mode === 'cam') { V2.bsAr(cibles, cap); return; }
  // radar vu du dessus, cap du téléphone en haut
  const R = 140, max = Math.max(150, Math.min(1500, (cibles[Math.min(cibles.length - 1, 5)] || { d: 300 }).d * 1.15)), rot = cap == null ? 0 : cap;
  const pt = (b, d) => { const a = V2.geo.rad(b - rot - 90), r = Math.min(1, d / max) * R; return [R + 10 + r * Math.cos(a), R + 10 + r * Math.sin(a)]; };
  const arc = (b1, b2) => { const [x1, y1] = pt(b1, max), [x2, y2] = pt(b2, max); return `M${R + 10},${R + 10} L${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2} Z`; };
  let svg = `<svg viewBox="0 0 ${2 * R + 20} ${2 * R + 20}" width="100%" style="max-width:340px" aria-hidden="true"><circle cx="${R + 10}" cy="${R + 10}" r="${R}" fill="rgba(34,197,94,.18)" stroke="rgba(255,255,255,.5)"/>`;
  svg += `<g opacity=".5">${cibles.map(c => `<path d="${arc(c.cap - V2.ANGLE, c.cap + V2.ANGLE)}" fill="#dc2626"/>`).join('')}</g>`;
  [0.33, 0.66].forEach(f => { svg += `<circle cx="${R + 10}" cy="${R + 10}" r="${R * f}" fill="none" stroke="rgba(255,255,255,.22)" stroke-dasharray="3 4"/>`; });
  [['N', 0], ['E', 90], ['S', 180], ['O', 270]].forEach(([t, b]) => { const [x, y] = pt(b, max * 1.0); svg += `<text x="${x}" y="${y}" fill="${t === 'N' ? '#fca5a5' : '#fff'}" font-size="13" font-weight="800" text-anchor="middle" dominant-baseline="middle">${t}</text>`; });
  cibles.slice(0, 12).forEach(c => { const [x, y] = pt(c.cap, c.d); svg += `<circle cx="${x}" cy="${y}" r="7" fill="${c.k === 'poste' ? (c.occupe ? '#f97316' : '#22c55e') : '#ef4444'}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y - 12}" fill="#fff" font-size="11" font-weight="800" text-anchor="middle">${esc(c.k === 'poste' ? c.nom.replace('Poste ', 'P') : c.k === 'maison' ? '🏠' : '🛣️')} · ${Math.round(c.d)} m</text>`; });
  svg += `<line x1="${R + 10}" y1="${R + 10}" x2="${R + 10}" y2="16" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/><circle cx="${R + 10}" cy="${R + 10}" r="8" fill="#fde68a" stroke="#13251e" stroke-width="2"/></svg>
  <div class="bs-leg">↑ direction du téléphone · rayon ${Math.round(max)} m · <span style="color:#fca5a5">rouge = angle interdit</span></div>`;
  const rd = document.getElementById('bs-radar'); if (rd) rd.innerHTML = svg;
};

// ---------- Boutons d'accès ----------
// bouton rond sur la carte (chef et chasseur)
setInterval(() => { try { const mp = document.getElementById('map'); if (!mp || document.getElementById('bs-fab')) return; const host = mp.parentElement; if (!host) return; const b = document.createElement('button'); b.id = 'bs-fab'; b.type = 'button'; b.setAttribute('aria-label', 'Boussole de sécurité'); b.title = 'Boussole de sécurité'; b.innerHTML = '🧭'; b.onclick = e => { e.stopPropagation(); V2.bsOpen(); }; host.appendChild(b); } catch (e) {} }, 2000);

// v387 : petite icône en relief de la boussole, à côté de la date dans la rubrique de la journée
V2.bsIco = () => `<button type="button" class="bs-ico" onclick="V2.bsOpen()" aria-label="Boussole de sécurité" title="Boussole de sécurité"><span class="bs-ico-f"><img src="images/icones/boussole.webp${typeof IMG_V !== 'undefined' ? IMG_V : ''}" alt="" draggable="false"></span><span class="bs-ico-t">Boussole</span></button>`;

// ===================== v389 : assistant « Nouvelle saison » =====================
// Chasseurs : reconduits par défaut ; ceux qu'on décoche sont MASQUÉS (s.huntersMasques) : plus de connexion, plus dans les listes,
// mais leur historique reste et on peut les réactiver. Effacés pour de bon au bout de 3 saisons (règle de conservation).
V2.NS = null;
V2.nsIso = (iso, dy) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? (Number(m[1]) + dy) + '-' + m[2] + '-' + m[3] : ''; };
V2.nsOuvrir = () => {
  if (!V2.estChef()) return alert('Réservé au chef de battue.');
  const cur = String(s.seasonLabel || '').trim(), m = cur.match(/^(\d{4})\s*[-/]\s*(\d{4})$/);
  const garder = {}; (s.hunters || []).forEach(h => { if (h) garder[String(h.id)] = true; });
  V2.NS = { e: 1, cur, label: m ? (Number(m[1]) + 1) + '-' + (Number(m[2]) + 1) : '', deb: V2.nsIso(s.season, 1) || '', fin: V2.nsIso(s.seasonEnd, 1) || '', garder, react: {}, docs: true, quotas: 'reprendre' };
  V2.nsRendu();
};
V2.nsLire = () => { const N = V2.NS; if (!N) return; const v = id => { const e = document.getElementById(id); return e ? e.value : undefined; }; if (v('ns-label') !== undefined) N.label = v('ns-label').trim(); if (v('ns-deb') !== undefined) N.deb = v('ns-deb'); if (v('ns-fin') !== undefined) N.fin = v('ns-fin'); };
V2.nsAller = d => { const N = V2.NS; V2.nsLire(); if (d > 0 && N.e === 1) { if (!N.label) return alert('Donnez un nom à la nouvelle saison (ex. 2027-2028).'); if (!N.deb || !N.fin || N.fin <= N.deb) return alert('Vérifiez les dates : la fermeture doit être après l’ouverture.'); } N.e = Math.max(1, Math.min(5, N.e + d)); V2.nsRendu(); };
V2.nsRendu = () => {
  const N = V2.NS; if (!N) return; const E2 = V2.esc;
  const fr = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const pas = ['Dates', 'Chasseurs', 'Documents', 'Plan de chasse', 'Valider'];
  const masq = s.huntersMasques || [], nGarde = Object.values(N.garder).filter(Boolean).length, nMasque = (s.hunters || []).length - nGarde, nReact = Object.values(N.react).filter(Boolean).length;
  let corps = '';
  if (N.e === 1) corps = `<div class="text-sm text-slate-700 leading-snug">La saison <b>${E2(N.cur || 'en cours')}</b> sera rangée dans l’historique, puis la nouvelle s’ouvrira. Vos zones, postes et points d’intérêt sont gardés.</div>
    <label>Nom de la nouvelle saison</label><input id="ns-label" class="in font-bold" value="${E2(N.label)}" placeholder="Ex. 2027-2028">
    <div class="grid grid-cols-2 gap-2"><div><label>Ouverture</label><input id="ns-deb" type="date" class="in font-bold" value="${E2(N.deb)}"></div><div><label>Fermeture</label><input id="ns-fin" type="date" class="in font-bold" value="${E2(N.fin)}"></div></div>
    <div class="text-[11px] text-slate-500">Les dates servent aux bilans et au plan de chasse. Vérifiez-les avec l’arrêté préfectoral de la saison.</div>`;
  else if (N.e === 2) corps = `<div class="text-sm text-slate-700 leading-snug">Décochez ceux qui ne reviennent pas. Ils sont <b>masqués</b>, pas supprimés : ils ne peuvent plus se connecter et sortent des listes, mais leur historique reste et vous pouvez les réactiver plus tard.</div>
    <div class="flex gap-2"><button type="button" class="btn btn-soft text-xs py-1.5 px-3" onclick="(s.hunters||[]).forEach(h=>{if(h)V2.NS.garder[String(h.id)]=true});V2.nsRendu()">Tout cocher</button><button type="button" class="btn btn-soft text-xs py-1.5 px-3" onclick="(s.hunters||[]).forEach(h=>{if(h&&!V2.nsChef(h))V2.NS.garder[String(h.id)]=false});V2.nsRendu()">Tout décocher</button></div>
    <div class="space-y-1 max-h-[45vh] overflow-y-auto">${(s.hunters || []).filter(Boolean).slice().sort((a, b) => hn(a).localeCompare(hn(b))).map(h => { const id = String(h.id), chef = V2.nsChef(h); return `<label class="sheet-alt flex items-center gap-3 !m-0 cursor-pointer"><input type="checkbox" class="w-5 h-5" ${N.garder[id] ? 'checked' : ''} ${chef ? 'disabled' : ''} onchange="V2.NS.garder['${E2(id)}']=this.checked;V2.nsRendu()"><span class="flex-1 min-w-0"><b class="text-sm">${E2(hn(h))}</b>${chef ? ' <span class="text-[11px] text-[#235946] font-extrabold">· chef</span>' : ''}</span><span class="text-[11px] font-extrabold ${N.garder[id] ? 'text-[#15803d]' : 'text-[#9a470e]'}">${N.garder[id] ? 'Reconduit' : 'Masqué'}</span></label>`; }).join('')}</div>
    ${masq.length ? `<div class="font-extrabold text-sm text-[#13251e] pt-1">Déjà masqués (${masq.length})</div><div class="space-y-1">${masq.filter(Boolean).map(h => `<label class="sheet-alt flex items-center gap-3 !m-0 cursor-pointer"><input type="checkbox" class="w-5 h-5" ${N.react[String(h.id)] ? 'checked' : ''} onchange="V2.NS.react['${E2(String(h.id))}']=this.checked;V2.nsRendu()"><span class="flex-1 text-sm">${E2(hn(h))}</span><span class="text-[11px] font-extrabold text-slate-500">${N.react[String(h.id)] ? 'Réactivé' : 'Reste masqué'}</span></label>`).join('')}</div>` : ''}
    <div class="text-xs font-extrabold text-[#13251e]">${nGarde} reconduit${nGarde > 1 ? 's' : ''} · ${nMasque} masqué${nMasque > 1 ? 's' : ''}${nReact ? ' · ' + nReact + ' réactivé' + (nReact > 1 ? 's' : '') : ''}</div>`;
  else if (N.e === 3) corps = `<div class="text-sm text-slate-700 leading-snug">À chaque saison, la validation annuelle du permis et l’assurance sont à renouveler.</div>
    <label class="sheet-alt flex items-start gap-3 !m-0 cursor-pointer"><input type="checkbox" class="w-5 h-5 mt-0.5" ${N.docs ? 'checked' : ''} onchange="V2.NS.docs=this.checked;V2.nsRendu()"><span class="text-sm"><b>Demander à chaque chasseur reconduit de mettre à jour sa validation et son assurance</b><br><span class="text-xs text-slate-600">Un rappel s’affiche sur son accueil jusqu’à ce qu’il enregistre ses nouveaux documents. Vous voyez qui est à jour dans Équipe.</span></span></label>`;
  else if (N.e === 4) { const t = (s.tags || []).filter(Boolean); corps = `<div class="text-sm text-slate-700 leading-snug">Les prélèvements et les bagues repartent à zéro. Pour les attributions (${typeof gSources === 'function' && gSources().length ? V2.esc(gSrcList(', ')) : 'statuts du plan de chasse'}) :</div>
    ${[['reprendre', 'Reprendre celles de l’an dernier', 'Vous les corrigerez ensuite dans Gibier si besoin.'], ['zero', 'Les remettre à zéro', 'Vous saisirez les nouvelles attributions dans Gibier.']].map(([k, a, b]) => `<label class="sheet-alt flex items-start gap-3 !m-0 cursor-pointer"><input type="radio" name="ns-q" class="w-5 h-5 mt-0.5" ${N.quotas === k ? 'checked' : ''} onchange="V2.NS.quotas='${k}';V2.nsRendu()"><span class="text-sm"><b>${a}</b><br><span class="text-xs text-slate-600">${b}</span></span></label>`).join('')}
    ${t.length ? `<div class="text-xs text-slate-600">Espèces : ${t.map(x => E2(x.l || x.c) + ' (' + (Number(x.q) || 0) + (x.o ? ' + ' + x.o : '') + ')').join(', ')}</div>` : ''}`; }
  else {
    corps = `<div class="text-sm text-slate-700 leading-snug">Vérifiez avant de valider :</div>
    <div class="sheet-alt text-sm space-y-1 !m-0"><div>📅 <b>${E2(N.label)}</b> : du ${fr(N.deb)} au ${fr(N.fin)}</div><div>🗂️ La saison ${E2(N.cur || 'en cours')} va dans l’historique (${(s.kills || []).length} prélèvement${(s.kills || []).length > 1 ? 's' : ''}, ${Object.keys(s.battues || {}).length} jour${Object.keys(s.battues || {}).length > 1 ? 's' : ''} de battue)</div><div>👥 ${nGarde} chasseur${nGarde > 1 ? 's' : ''} reconduit${nGarde > 1 ? 's' : ''}${nMasque ? ', ' + nMasque + ' masqué' + (nMasque > 1 ? 's' : '') : ''}${nReact ? ', ' + nReact + ' réactivé' + (nReact > 1 ? 's' : '') : ''}</div><div>📄 ${N.docs ? 'Rappel de renouvellement des documents' : 'Pas de rappel pour les documents'}</div><div>🏷️ Attributions : ${N.quotas === 'zero' ? 'remises à zéro' : 'reprises de l’an dernier'}</div><div>🗺️ Zones, postes et points d’intérêt gardés</div></div>
    <div class="text-[11px] text-slate-500">Une sauvegarde complète est faite juste avant, sur ce téléphone (Réglages › Données de l’équipe). L’équipe reçoit une notification.</div>`;
  }
  $('mc').innerHTML = `<div class="flex items-start justify-between gap-2"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Étape ${N.e} sur 5 · ${pas[N.e - 1]}</div><h3 class="font-display font-extrabold text-lg text-[#13251e]">✨ Nouvelle saison</h3></div><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="V2.NS=null;closeModal()" aria-label="Fermer">✕</button></div>
    <div class="flex gap-1 my-2" aria-hidden="true">${pas.map((p, i) => `<div class="h-1.5 flex-1 rounded-full ${i < N.e ? 'bg-[#153b2e]' : 'bg-[#e2d6bf]'}"></div>`).join('')}</div>
    <div class="space-y-2">${corps}</div>
    <div class="flex gap-2 pt-3">${N.e > 1 ? `<button type="button" class="btn btn-soft flex-1 text-sm py-2.5" onclick="V2.nsAller(-1)">‹ Retour</button>` : ''}${N.e < 5 ? `<button type="button" class="btn flex-1 text-sm py-2.5" onclick="V2.nsAller(1)">Suivant ›</button>` : `<button type="button" class="btn btn-accent flex-1 text-sm py-2.5" onclick="V2.nsValider()">✓ Ouvrir la saison ${E2(N.label)}</button>`}</div>`;
  $('modal').classList.remove('hidden');
};
V2.nsChef = h => /chef/i.test(String((h && h.role) || '')) || Boolean(h && h.isChef) || (V2.moi() && String(V2.moi().id) === String(h && h.id));
V2.nsValider = async () => {
  const N = V2.NS; if (!N) return;
  if (!confirm('Ouvrir la saison ' + N.label + ' maintenant ?\n\nToute l’équipe passe à la nouvelle saison.')) return;
  try { await V2.svFaire('avant nouvelle saison'); } catch (e) {}
  // 1. archive de la saison qui se termine (même contenu que l'ancien bouton)
  if (!Array.isArray(s.seasonArchives)) s.seasonArchives = [];
  const curLabel = N.cur || 'Saison', dStart = s.season || '1900-01-01', dEnd = s.seasonEnd || '2999-12-31';
  const seasonKills = (s.kills || []).filter(k => k && k.date >= dStart && k.date <= dEnd);
  const boarDeclared = seasonKills.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
  const battueDates = Object.keys(s.battues || {}).filter(d => d >= dStart && d <= dEnd).sort(), snap = {};
  battueDates.forEach(d => { snap[d] = JSON.parse(JSON.stringify(s.battues[d])); });
  const arch = { id: 'arch_' + Date.now(), seasonLabel: curLabel, seasonStart: dStart, seasonEnd: dEnd, archivedAt: new Date().toLocaleDateString('fr-FR'), commune: s.commune || '', boarTotal: Math.max(Number(s.boarSeasonTotal) || 0, boarDeclared), cervidTotal: seasonKills.filter(k => !stripAccents(k.sp || '').includes('sanglier')).length, battuesCount: battueDates.length, tags: JSON.parse(JSON.stringify(s.tags || [])), kills: JSON.parse(JSON.stringify(seasonKills)), battues: snap, membres: (s.hunters || []).filter(Boolean).map(h => ({ id: String(h.id), nom: hn(h) })) };
  const ix = s.seasonArchives.findIndex(a => a && a.seasonLabel === curLabel); if (ix >= 0) s.seasonArchives[ix] = arch; else s.seasonArchives.unshift(arch);
  // 2. nouvelle saison
  s.seasonLabel = N.label; s.season = N.deb; s.seasonEnd = N.fin;
  s.boarSeasonTotal = 0; s.kills = []; s.battues = {};
  // 3. chasseurs : masqués / réactivés
  if (!Array.isArray(s.huntersMasques)) s.huntersMasques = [];
  const partent = (s.hunters || []).filter(h => h && !N.garder[String(h.id)] && !V2.nsChef(h));
  const reviennent = s.huntersMasques.filter(h => h && N.react[String(h.id)]);
  s.hunters = (s.hunters || []).filter(h => h && !partent.includes(h)).concat(reviennent.map(h => { const o = { ...h }; delete o.masqueLe; return o; }));
  s.huntersMasques = s.huntersMasques.filter(h => h && !reviennent.includes(h)).concat(partent.map(h => ({ ...syNoDoc1(h), masqueLe: V2.jour(), masqueSaison: curLabel })));
  // 4. documents à renouveler
  if (N.docs) s.hunters.forEach(h => { if (h) h.renouv = N.label; });
  // 5. attributions
  if (N.quotas === 'zero') (s.tags || []).forEach(t => { if (!t) return; t.q = 0; t.o = 0; if (t.att && typeof t.att === 'object') Object.keys(t.att).forEach(k => { t.att[k] = 0; }); });
  window._selectedArchiveSeasonId = '';
  if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
  saveState({ immediate: true });
  try { V2.push && V2.push({ title: 'Nouvelle saison ' + N.label, body: 'La saison ' + N.label + ' est ouverte. Pensez à mettre à jour votre validation et votre assurance dans Mon compte.' }); } catch (e) {}
  V2.NS = null; closeModal(); renderLoginSelect(); renderAll();
  alert('✓ Saison ' + s.seasonLabel + ' ouverte. La saison ' + curLabel + ' reste consultable dans l’historique.');
};
// réactiver un chasseur masqué à tout moment
V2.nsReactiver = id => { const l = s.huntersMasques || [], h = l.find(x => x && String(x.id) === String(id)); if (!h || !confirm('Réactiver ' + hn(h) + ' ?')) return; s.huntersMasques = l.filter(x => x !== h); const o = { ...h }; delete o.masqueLe; delete o.masqueSaison; s.hunters = (s.hunters || []).concat(o); saveState(); renderLoginSelect(); renderAll(); };
V2.nsMasquer = id => { const h = (s.hunters || []).find(x => x && String(x.id) === String(id)); if (!h || V2.nsChef(h) || !confirm('Masquer ' + hn(h) + ' ?\n\nIl ne pourra plus se connecter et sortira des listes. Son historique est gardé et vous pourrez le réactiver.')) return; s.hunters = s.hunters.filter(x => x !== h); s.huntersMasques = (s.huntersMasques || []).concat({ ...syNoDoc1(h), masqueLe: V2.jour(), masqueSaison: s.seasonLabel || '' }); saveState(); renderLoginSelect(); renderAll(); };

// rappels sur l'accueil : documents à renouveler (chasseur) ; fin de saison et documents en retard (chef)
(() => {
  const h0 = V2.apHome;
  V2.apHome = () => {
    let x = '';
    try {
      const me = V2.moi(), chef = V2.estChef();
      if (me && me.renouv && !chef) x += `<button type="button" onclick="go('compte')" class="w-full text-left sheet !py-3 flex items-center gap-3" style="border-left:5px solid #b85d19"><span class="text-2xl">📄</span><span class="flex-1 min-w-0"><b class="text-sm text-[#13251e]">Saison ${V2.esc(me.renouv)} : mettez à jour vos documents</b><span class="block text-xs text-slate-600">Validation annuelle et assurance, dans Mon compte.</span></span><span class="text-xl font-extrabold text-[#9a470e]">›</span></button>`;
      if (chef) {
        const fini = s.seasonEnd && V2.apToday() > s.seasonEnd, nb = (s.hunters || []).filter(h => h && h.renouv).length;
        if (nb) x += `<button type="button" onclick="go('chef');ChiefConsole.setTab('equipe')" class="w-full text-left sheet !py-3 flex items-center gap-3" style="border-left:5px solid #b85d19"><span class="text-2xl">📄</span><span class="flex-1 min-w-0"><b class="text-sm text-[#13251e]">${nb} chasseur${nb > 1 ? 's' : ''} n’${nb > 1 ? 'ont' : 'a'} pas encore mis à jour leurs documents</b><span class="block text-xs text-slate-600">Validation annuelle et assurance de la saison ${V2.esc(s.seasonLabel || '')}.</span></span><span class="text-xl font-extrabold text-[#9a470e]">›</span></button>`;
      }
    } catch (e) {}
    return x + h0();
  };
})();
// rubrique « Chasseurs masqués » dans les données de l'équipe (chef)
(() => {
  const c0 = V2.donneesCard;
  V2.donneesCard = () => { let h = c0(); try { if (!window._donOpen) return h; const l = (s.huntersMasques || []).filter(Boolean); const bloc = `<div class="font-extrabold text-[#13251e] text-sm pt-1">👥 Chasseurs masqués</div><div class="text-slate-600 leading-snug">Ils ne peuvent plus se connecter et ne sont plus dans les listes ; leur historique est gardé.</div>${l.length ? l.map(x => `<div class="sheet-alt flex items-center justify-between gap-2"><span><b>${V2.esc(hn(x))}</b><br><span class="text-slate-500">masqué ${x.masqueLe ? 'le ' + new Date(x.masqueLe + 'T12:00:00').toLocaleDateString('fr-FR') : ''}</span></span><button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.nsReactiver('${V2.esc(String(x.id))}')">Réactiver</button></div>`).join('') : '<div class="text-slate-500">Aucun chasseur masqué.</div>'}`; const k = h.lastIndexOf('</div></div>'); if (k > 0) h = h.slice(0, k) + bloc + h.slice(k); } catch (e) {} return h; };
})();
// conservation 3 saisons : les masqués partis depuis 3 saisons sont effacés pour de bon
(() => {
  const sc0 = V2.consScan;
  V2.consScan = () => { const r = sc0(); try { (s.huntersMasques || []).forEach(h => { if (h && h.masqueLe && V2.vieux(h.masqueLe) && !r.membres.some(m => m.id === String(h.id))) r.membres.push({ id: String(h.id), nom: hn(h), d: h.masqueLe, masque: true }); }); } catch (e) {} return r; };
  const ef0 = V2.membreEffacer;
  V2.membreEffacer = (hid, sil) => { const l = s.huntersMasques || []; if (l.some(x => x && String(x.id) === String(hid)) && !(s.hunters || []).some(x => x && String(x.id) === String(hid))) { const h = l.find(x => x && String(x.id) === String(hid)); s.hunters = (s.hunters || []).concat(h); s.huntersMasques = l.filter(x => x !== h); } return ef0(hid, sil); };
})();

// ===================== v389 : Réglages regroupés en 4 groupes dépliables (aucune rubrique supprimée) =====================
V2.RG = [
  ['equipe', '👥', 'Mon équipe & saison', /^(Mon équipe|Association & Saison|Consigne de sécurité)/],
  ['tel', '📱', 'Mon téléphone', /^(Affichage|Réglages de la carte|Carte hors réseau|Navigation|Mise à jour)/],
  ['donnees', '🛡️', 'Données & sécurité', /^(Sécurité des données|Mes données|Données de l’équipe|Données, Exports|Avancé)/],
  ['aide', '❓', 'Aide', /Aide/]
];
V2._rgOpen = V2._rgOpen || {};
V2.rgTitre = e => { const t = e.querySelector('.font-display, summary, h3, h2'); return (t ? t.textContent : e.textContent).replace(/[❓🛡️🗄️]/g, '').replace(/\s+/g, ' ').trim(); };
V2.rgFaire = root => {
  try {
    if (!root || root.classList.contains('hidden') || root.closest('.hidden')) return; // v400 : sans recalcul de mise en page
    const cartes = [...root.querySelectorAll('.sheet, .regl-sec, details')].filter(e => !e.closest('.rg-c') && !e.closest('#modal') && !e.parentElement.closest('.sheet, .regl-sec, details'));
    const parG = {}; let premier = null;
    cartes.forEach(e => { const t = V2.rgTitre(e), g = V2.RG.find(x => x[3].test(t)); if (!g) return; (parG[g[0]] = parG[g[0]] || []).push(e); if (!premier) premier = e; });
    if (!premier) return;
    let ancre = root.querySelector('.rg-wrap');
    if (!ancre) { if (Object.keys(parG).length < 2) return; ancre = document.createElement('div'); ancre.className = 'rg-wrap space-y-3'; premier.parentNode.insertBefore(ancre, premier); }
    V2.RG.forEach(([k, ic, nom]) => {
      const l = parG[k]; if (!l || !l.length) return;
      let g = ancre.querySelector('.rg-grp[data-g="' + k + '"]');
      if (!g) { const op = Boolean(V2._rgOpen[k]); g = document.createElement('div'); g.className = 'rg-grp' + (op ? ' op' : ''); g.dataset.g = k; g.innerHTML = `<button type="button" class="rg-h" aria-expanded="${op}" onclick="V2._rgOpen['${k}']=!V2._rgOpen['${k}'];this.parentNode.classList.toggle('op');this.setAttribute('aria-expanded',this.parentNode.classList.contains('op'))"><span class="rg-ic">${ic}</span><span class="rg-t"><b>${nom}</b><small></small></span><span class="rg-ch">›</span></button><div class="rg-c space-y-3"></div>`; const ordre = V2.RG.map(x => x[0]); const apres = [...ancre.children].find(x => ordre.indexOf(x.dataset.g) > ordre.indexOf(k)); ancre.insertBefore(g, apres || null); }
      const c = g.querySelector('.rg-c'); l.forEach(e => c.appendChild(e));
      if (k === 'equipe') g.querySelector('.rg-t b').textContent = c.children.length > 1 ? 'Mon équipe & saison' : 'Mon équipe';
      g.querySelector('small').textContent = k === 'aide' ? 'Questions fréquentes, revoir le guide' : [...c.children].map(V2.rgTitre).map(t => t.split(' · ')[0].replace(/ ACCA.*$/, '')).join(' · ');
    });
  } catch (e) {}
};
V2.rgTout = () => { V2.rgFaire(document.getElementById('v-reglages')); try { if (typeof tab !== 'undefined' && tab === 'chef' && typeof ChiefConsole !== 'undefined' && (ChiefConsole.tab ? ChiefConsole.tab() : window._chiefTab) !== undefined) {} } catch (e) {} const r = document.getElementById('v-chef'); if (r && !r.classList.contains('hidden') && (r.querySelector('.rg-wrap') || [...r.querySelectorAll('.sheet, details')].some(e => /^(Association & Saison|Mon équipe|Sécurité des données|Affichage)/.test(V2.rgTitre(e))))) V2.rgFaire(r); }; // seulement l'onglet Réglages du chef
(() => { try { const r0 = renderAll; renderAll = function () { const x = r0.apply(this, arguments); try { V2.rgTout(); } catch (e) {} return x; }; } catch (e) {} })();
/* v465 : on regroupe tout de suite (avant l'affichage), aussi dans l'onglet Réglages du chef : sinon, à chaque mise à jour de l'écran, les rubriques s'affichaient tout ouvertes ou se refermaient */
new MutationObserver(() => { if (V2._rgEnCours) return; const r = document.getElementById('v-reglages'), c = document.getElementById('v-chef'); let chefRegl = false; try { chefRegl = c && !c.classList.contains('hidden') && ChiefConsole.getTab() === 'regl'; } catch (e) {} if ((!r || r.classList.contains('hidden')) && !chefRegl) return;
  V2._rgEnCours = true; try { V2.rgTout(); } catch (e) {} V2._rgEnCours = false; }).observe(document.body, { childList: true, subtree: true });

// v389 : chasseurs masqués affichés en gris à la fin de la liste Équipe, avec « Réactiver »
V2.nsMasquesHtml = () => { const l = (s.huntersMasques || []).filter(Boolean); if (!l.length) return ''; return `<div class="pt-2"><div class="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 mb-1.5">Masqués (${l.length}) · ne peuvent plus se connecter</div>${l.slice().sort((a, b) => hn(a).localeCompare(hn(b))).map(h => `<div class="sheet-alt flex items-center justify-between gap-2 text-xs mb-1.5" style="opacity:.6;filter:grayscale(1)"><span class="min-w-0"><b class="text-[#13251e] line-through decoration-1">${V2.esc(hn(h))}</b><br><span class="text-slate-600">Masqué${h.masqueLe ? ' le ' + new Date(h.masqueLe + 'T12:00:00').toLocaleDateString('fr-FR') : ''} · historique gardé</span></span><button type="button" class="btn btn-soft text-[11px] py-1.5 px-3 shrink-0" style="filter:none" onclick="V2.nsReactiver('${V2.esc(String(h.id))}')">Réactiver</button></div>`).join('')}</div>`; };

// ===================== v392 : commentaires sous chaque journée de battue (Historique, tous les chasseurs) =====================
V2.CJ_ICO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14.5h4.5"/></svg>';
V2.cjListe = d => Object.entries(((s.comJour || {})[d]) || {}).filter(([, c]) => c && c.txt).sort((a, b) => a[1].t - b[1].t);
V2.cjHtml = d => {
  const me = V2.moi(), chef = V2.estChef(), l = V2.cjListe(d), E2 = V2.esc;
  const dFr = new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const coul = id => { const c = ['#235946', '#9a470e', '#1d4ed8', '#7c3aed', '#b91c1c', '#0e7490', '#a16207', '#be185d']; let h = 0; String(id).split('').forEach(x => { h = (h * 31 + x.charCodeAt(0)) >>> 0; }); return c[h % c.length]; };
  const ini = n => String(n || '?').split(/\s+/).map(x => x[0] || '').join('').slice(0, 2).toUpperCase();
  const quand = t => { const m = Math.round((Date.now() - t) / 60000); if (m < 60) return m < 1 ? 'à l’instant' : 'il y a ' + m + ' min'; const h = Math.round(m / 60); if (h < 24) return 'il y a ' + h + ' h'; return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
  return `<div class="p-3 rounded-2xl bg-white border border-[#e6cfb3] space-y-2" data-cj="${E2(d)}">
    <div class="flex items-center gap-2 text-[#153b2e]"><span class="w-9 h-9 rounded-xl bg-[#f4f0e6] border border-[#e3d9c4] flex items-center justify-center shrink-0">${V2.CJ_ICO}</span><div class="min-w-0"><div class="font-extrabold text-sm text-[#13251e]">Commentaires de la journée${l.length ? ' (' + l.length + ')' : ''}</div><div class="text-[11px] text-slate-600">${E2(dFr.charAt(0).toUpperCase() + dFr.slice(1))} · matin et après-midi</div></div></div>
    ${l.length ? l.map(([id, c]) => `<div class="flex gap-2 text-[13px] leading-snug"><span class="w-7 h-7 rounded-full text-white text-[10.5px] font-extrabold flex items-center justify-center shrink-0" style="background:${coul(c.a)};overflow:hidden">${(V2.pfImg && V2.pfImg(c.a)) || E2(ini(c.n))}</span><div class="min-w-0"><b>${E2(c.n)}</b> <span class="break-words">${E2(c.txt)}</span><div class="text-[11px] text-slate-600">${E2(quand(c.t))}${me && (String(c.a) === String(me.id) || chef) ? ` · <button type="button" class="font-bold text-[#9a470e] underline" onclick="V2.cjSuppr('${E2(d)}','${E2(id)}')">supprimer</button>` : ''}</div></div></div>`).join('') : '<div class="text-[12px] text-slate-600">Pas encore de commentaire. Racontez la journée : le gibier vu, une belle poussée, un remerciement…</div>'}
    ${me ? `<div class="flex gap-1.5"><input id="cj-in-${E2(d)}" class="in !py-2 text-[13px] flex-1" maxlength="500" placeholder="Écrire un commentaire…" aria-label="Écrire un commentaire sur cette journée" onkeydown="if(event.key==='Enter'){event.preventDefault();V2.cjEnvoyer('${E2(d)}')}"><button type="button" class="btn text-xs px-3" onclick="V2.cjEnvoyer('${E2(d)}')" aria-label="Envoyer le commentaire"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button></div>` : ''}
  </div>`;
};
V2.cjEnvoyer = d => {
  const me = V2.moi(), i = document.getElementById('cj-in-' + d); if (!me || !i) return; const txt = i.value.trim().slice(0, 500); if (!txt) return;
  if (!s.comJour || typeof s.comJour !== 'object') s.comJour = {};
  if (!s.comJour[d] || typeof s.comJour[d] !== 'object') s.comJour[d] = {};
  s.comJour[d]['c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)] = { a: String(me.id), n: hn(me), t: Date.now(), txt };
  i.value = ''; saveState(); renderAll();
};
V2.cjSuppr = (d, id) => { const c = ((s.comJour || {})[d] || {})[id], me = V2.moi(); if (!c || !me || (String(c.a) !== String(me.id) && !V2.estChef())) return; if (!confirm('Supprimer ce commentaire ?')) return; delete s.comJour[d][id]; if (!Object.keys(s.comJour[d]).length) delete s.comJour[d]; saveState(); renderAll(); };
// vie privée : effacés avec le compte, et au-delà de 3 saisons
(() => {
  const ef0 = V2.membreEffacer;
  V2.membreEffacer = (hid, sil) => { const ok = ef0(hid, sil); if (ok) { try { Object.keys(s.comJour || {}).forEach(d => { Object.keys(s.comJour[d] || {}).forEach(id => { if (String((s.comJour[d][id] || {}).a) === String(hid)) delete s.comJour[d][id]; }); }); if (!sil) saveState(); } catch (e) {} } return ok; };
  const cf0 = V2.consFaire;
  V2.consFaire = async () => { try { Object.keys(s.comJour || {}).forEach(d => { if (V2.vieux(d)) delete s.comJour[d]; }); } catch (e) {} return cf0(); };
})();

// ===================== v392 : « Carnet commun » — un lot commun de bagues personnelles (résidents), partagé entre proches =====================
// Données : <équipe>/familles/<code> = { nom, membres:{clé:{n,t}}, lots:{id:{sp,nom,nb,saison}}, util:{id:{lot,a,n,date,sp,t}} }
// Seuls les lots et leur utilisation sont partagés ; le reste de Mon Carnet d'Or reste sur le téléphone. Le chef ne le voit pas dans l'appli.
V2.FAM = null;
V2.famKey = () => 'acca_famille_' + ROOT_NAME;
V2.famCode = () => { try { return localStorage.getItem(V2.famKey()) || ''; } catch (e) { return ''; } };
V2.famMoi = () => { const m = V2.moi(); return m ? { k: V2.cleFb(m.id), n: hn(m) } : null; };
V2.famRef = (...p) => fbRef.child(['familles', V2.famCode(), ...p].join('/'));
V2.famEcoute = () => {
  const c = V2.famCode(); if (V2._famEc === c) return; try { if (V2._famRef) V2._famRef.off(); } catch (e) {} V2._famEc = c; V2.FAM = null;
  if (!c || typeof fbRef === 'undefined' || !fbRef) return;
  V2._famRef = fbRef.child('familles').child(c);
  V2._famRef.on('value', x => { V2.FAM = x.val() || null; if (!V2.FAM) { V2.FAM = { absent: true }; } else { V2.famSync(); } try { const d = document.getElementById('v2-ap'); if (d && V2.ap && V2.ap.view === 'bagues') V2.apDraw(); } catch (e) {} }, () => {});
};
setTimeout(V2.famEcoute, 2500); setInterval(V2.famEcoute, 20000);
V2.famLots = () => { const F = V2.FAM, y = V2.apSeason ? V2.apSeason(V2.apToday()) : 0; return F && F.lots ? Object.entries(F.lots).filter(([, l]) => l && (!y || Number(l.saison) === y)) : []; };
V2.famUses = (lid, sauf) => Object.entries((V2.FAM && V2.FAM.util) || {}).filter(([id, u]) => u && u.lot === lid && !(sauf && id.indexOf(sauf) >= 0));
V2.famVal = lid => 'bg_f' + V2.famCode() + '_' + lid;
V2.famDeVal = v => { const m = String(v || '').match(/^bg_f(\d{6})_(\w{4,20})$/); return m && m[1] === V2.famCode() ? m[2] : ''; };
// utilisations de MES prélèvements → envoyées dans le lot commun (ajoutées ou retirées si je change ou supprime)
V2.famSync = () => {
  try {
    const me = V2.famMoi(), F = V2.FAM; if (!me || !F || F.absent || !V2.ap || !Array.isArray(V2.ap.list) || !V2.ap.key) return;
    const voulu = {};
    V2.ap.list.forEach(x => (x.prises || []).forEach((a, i) => { const lid = V2.famDeVal(a.bague); if (lid) voulu[(me.k + '_' + x.id + '_' + i).replace(/[^\w]/g, '_').slice(0, 90)] = { lot: lid, a: me.k, n: me.n, date: x.date, sp: a.sp }; }));
    const actuel = {}; Object.entries(F.util || {}).forEach(([id, u]) => { if (u && u.a === me.k) actuel[id] = u; });
    Object.keys(voulu).forEach(id => { const u = actuel[id], v = voulu[id]; if (!u || u.lot !== v.lot || u.date !== v.date || u.sp !== v.sp) V2.famRef('util', id).set({ ...v, t: Date.now() }).catch(() => {}); });
    Object.keys(actuel).forEach(id => { if (!voulu[id]) V2.famRef('util', id).remove().catch(() => {}); });
  } catch (e) {}
};
(() => { const st0 = V2.apStore; if (st0) V2.apStore = async l => { const r = await st0(l); setTimeout(V2.famSync, 300); return r; }; })();
// actions
V2.famCreer = async () => {
  const me = V2.famMoi(); if (!me) return; const nom = (prompt('Nom du carnet commun (ex. Carnet Jacoby) :', 'Carnet ' + (V2.moi().nom || '')) || '').trim().slice(0, 40); if (!nom) return;
  const code = String(Math.floor(100000 + Math.random() * 900000));
  try { await fbRef.child('familles').child(code).set({ nom, cree: Date.now(), membres: { [me.k]: { n: me.n, t: Date.now() } } }); } catch (e) { return alert('Création impossible pour l’instant (réseau ?).'); }
  localStorage.setItem(V2.famKey(), code); V2.famEcoute(); alert('✓ ' + nom + ' créé.\n\nCode à donner à ceux qui partagent le lot : ' + code);
};
V2.famRejoindre = async () => {
  const me = V2.famMoi(); if (!me) return; const code = String(prompt('Code du carnet commun (6 chiffres) :') || '').replace(/\D/g, ''); if (code.length !== 6) return;
  let v = null; try { v = (await fbRef.child('familles').child(code).once('value')).val(); } catch (e) {}
  if (!v) return alert('Aucun carnet commun avec ce code dans cette équipe.');
  if (!confirm('Rejoindre « ' + (v.nom || 'le carnet commun') + ' » ?\n\nTu verras et utiliseras ses bagues en commun.')) return;
  await fbRef.child('familles').child(code).child('membres').child(me.k).set({ n: me.n, t: Date.now() }).catch(() => {});
  localStorage.setItem(V2.famKey(), code); V2.famEcoute(); V2.toast && V2.toast('✓ Carnet commun rejoint');
};
V2.famQuitter = async () => { const me = V2.famMoi(); if (!me || !confirm('Quitter le carnet commun ?\n\nLes bagues déjà utilisées restent comptées. Tes prélèvements restent dans ton carnet.')) return; try { await V2.famRef('membres', me.k).remove(); } catch (e) {} localStorage.removeItem(V2.famKey()); V2.famEcoute(); V2.apDraw(); };
V2.famLotAjouter = () => {
  const sp = (document.getElementById('fam-sp') || {}).value, nb = Math.floor(Number((document.getElementById('fam-nb') || {}).value)), nom = String((document.getElementById('fam-nom') || {}).value || '').trim().slice(0, 40);
  if (!sp || !(nb >= 1 && nb <= 99)) return alert('Choisis l’espèce et le nombre de bagues (1 à 99).');
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), me = V2.famMoi();
  V2.famRef('lots', id).set({ sp, nom, nb, saison: V2.apSeason(V2.apToday()), par: me ? me.n : '', t: Date.now() }).then(() => V2.toast && V2.toast('✓ Bagues ajoutées au lot')).catch(() => alert('Ajout impossible (réseau ?).'));
};
V2.famLotNb = (id, d) => { const l = ((V2.FAM || {}).lots || {})[id]; if (!l) return; const n = Math.max(V2.famUses(id).length, Math.min(99, Number(l.nb) + d)); if (n < 1) return; V2.famRef('lots', id, 'nb').set(n); };
V2.famLotSuppr = id => { if (V2.famUses(id).length) return alert('Des bagues de ce lot sont déjà utilisées : il ne peut pas être supprimé.'); if (confirm('Supprimer ce lot de bagues ?')) V2.famRef('lots', id).remove(); };
// carte dans l'onglet Bagues de Mon Carnet d'Or
V2.famHtml = () => {
  const e = V2.esc, code = V2.famCode(), F = V2.FAM, ico = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
  const tete = `<div style="display:flex;align-items:center;gap:10px"><span style="width:38px;height:38px;border-radius:12px;background:#F4F0E6;border:1px solid #E3DCC8;color:#153b2e;display:flex;align-items:center;justify-content:center;flex-shrink:0">${ico}</span><div style="min-width:0"><div class="font-display font-extrabold text-sm text-[#13251e]">Carnet commun</div><div style="font-size:11.5px;color:#4B5B54">${code && F && !F.absent ? e(F.nom || '') + ' · code ' + e(code) : 'Un lot de bagues de résident, partagé avec tes proches'}</div></div></div>`;
  if (!code || !F || F.absent) return `<div class="sheet" style="margin:10px 0" class="space-y-2">${tete}<div style="font-size:12px;color:#3f4d46;margin:8px 0;line-height:1.45">Frère, père, fils… Chacun voit le même lot et ce qu’il reste. Quand l’un de vous indique une bague du lot sur un prélèvement, le reste baisse chez tous. Seules ces bagues sont partagées : le reste de ton carnet reste sur ton téléphone.${code && F && F.absent ? '<br><b style="color:#b91c1c">Ce carnet commun n’existe plus.</b>' : ''}</div><div style="display:flex;gap:8px"><button type="button" class="btn text-xs py-2.5 flex-1" onclick="V2.famCreer()">Créer le carnet commun</button><button type="button" class="btn btn-soft text-xs py-2.5 flex-1" onclick="V2.famRejoindre()">Rejoindre avec un code</button></div></div>`;
  const lots = V2.famLots(), mem = Object.values(F.membres || {}).filter(Boolean);
  const rows = lots.length ? lots.map(([id, l]) => { const us = V2.famUses(id), rest = Math.max(0, l.nb - us.length), par = {}; us.forEach(([, u]) => { par[u.n] = (par[u.n] || 0) + 1; }); return `<div style="border-top:1px solid #E3DCC8;padding:9px 0;display:flex;gap:8px;align-items:center"><span style="flex:1;min-width:0"><b style="display:block;font-size:13px;color:#13251e">${e(l.sp)}${l.nom ? ' · ' + e(l.nom) : ''}</b><span style="font-size:11.5px;color:#4B5B54">${us.length} utilisée${us.length > 1 ? 's' : ''} sur ${l.nb}${Object.keys(par).length ? ' · ' + Object.entries(par).map(([n, c]) => e(n.split(' ')[0]) + ' ' + c).join(', ') : ''}</span></span><span style="padding:5px 11px;border-radius:99px;font-weight:800;font-size:12.5px;background:${rest ? '#153b2e' : '#b91c1c'};color:#fff">${rest ? 'reste ' + rest : 'épuisé'}</span><span style="display:flex;gap:3px"><button type="button" class="btn btn-soft text-xs px-2.5" style="min-height:36px" aria-label="Une bague de moins" onclick="V2.famLotNb('${e(id)}',-1)">−</button><button type="button" class="btn btn-soft text-xs px-2.5" style="min-height:36px" aria-label="Une bague de plus" onclick="V2.famLotNb('${e(id)}',1)">+</button></span></div>`; }).join('') : `<div style="font-size:12px;color:#4B5B54;border-top:1px solid #E3DCC8;padding-top:8px">Aucune bague dans le lot pour cette saison.</div>`;
  const sps = (V2.apSp || ['Sanglier', 'Cerf', 'Biche', 'Chevreuil', 'Isard', 'Mouflon']).filter(x => x !== 'Autre');
  return `<div class="sheet" style="margin:10px 0">${tete}
    <div style="font-size:11.5px;color:#4B5B54;margin:6px 0">${mem.length} membre${mem.length > 1 ? 's' : ''} : ${mem.map(m => e(m.n)).join(', ')}</div>
    ${rows}
    <details style="border-top:1px solid #E3DCC8;padding-top:8px;margin-top:2px"><summary style="font-size:12.5px;font-weight:800;color:#153b2e;cursor:pointer;min-height:36px;display:flex;align-items:center">+ Ajouter des bagues au lot</summary>
      <div class="grid grid-cols-2 gap-2" style="margin-top:6px"><div><label for="fam-sp">Espèce</label><select id="fam-sp" class="in text-sm">${sps.map(v => `<option>${e(v)}</option>`).join('')}</select></div><div><label for="fam-nb">Nombre</label><input id="fam-nb" class="in text-sm" inputmode="numeric" maxlength="2" placeholder="Ex. 3"></div></div>
      <div style="margin-top:6px"><label for="fam-nom">Précision (facultatif)</label><input id="fam-nom" class="in text-sm" maxlength="40" placeholder="Ex. communal, mâle"></div>
      <button type="button" class="btn text-xs py-2.5 w-full" style="margin-top:8px" onclick="V2.famLotAjouter()">Ajouter au lot</button></details>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:11.5px;color:#4B5B54"><span>Code pour rejoindre : <b>${e(code)}</b></span><button type="button" class="btn btn-soft text-[11px] py-1.5 px-3" onclick="V2.famQuitter()">Quitter</button></div>
  </div>`;
};
(() => { const h0 = V2.apBagHtml; if (h0) V2.apBagHtml = () => h0() + V2.famHtml(); })();
// dans la fiche d'un prélèvement : les bagues du lot familial s'ajoutent à « Ma bague utilisée »
(() => {
  const f0 = V2.apAnForm; if (!f0) return;
  V2.apAnForm = (a, i) => {
    let h = f0(a, i);
    try {
      const lots = V2.famLots(); if (!lots.length || !V2.famCode()) return h;
      const x = V2.ap.draft || {}, e = V2.esc;
      const opts = lots.slice().sort((p, q) => (q[1].sp === a.sp) - (p[1].sp === a.sp)).map(([id, l]) => { const val = V2.famVal(id), autres = (x.prises || []).filter((p, k) => k !== i && p.bague === val).length, rest = l.nb - V2.famUses(id, '_' + x.id + '_').length - autres; return rest > 0 || a.bague === val ? `<option value="${e(val)}" ${a.bague === val ? 'selected' : ''}>${e(l.sp)}${l.nom ? ' · ' + e(l.nom) : ''} (reste ${Math.max(0, rest)})</option>` : ''; }).join('');
      if (!opts) return h;
      const grp = '<optgroup label="Carnet commun">' + opts + '</optgroup>';
      if (h.indexOf('data-an="bague"') >= 0) h = h.replace('<label>Ma bague utilisée</label>', '<label>Bague utilisée</label>').replace(/(<select[^>]*data-an="bague"[^>]*>)(<option value="">Aucune<\/option>)([\s\S]*?)(<\/select>)/, (m, a1, a2, a3, a4) => a1 + a2 + (a3.trim() ? '<optgroup label="Mes bagues perso">' + a3 + '</optgroup>' : '') + grp + a4);
      else h = h.replace('<div class="grid grid-cols-2 gap-2"><div><label>Poids (kg)</label>', `<div><label>Bague utilisée</label><select class="in text-sm" data-an="bague"><option value="">Aucune</option>${grp}</select></div><div class="grid grid-cols-2 gap-2"><div><label>Poids (kg)</label>`);
    } catch (e) {}
    return h;
  };
})();
// le nom de la bague familiale dans les listes du carnet
(() => { const n0 = V2.apBagName; if (n0) V2.apBagName = b => n0(b); })();

// v394 : verser ses bagues personnelles restantes dans le Carnet commun
V2.famVerser = async id => {
  const b = (V2.ap.bag || []).find(y => y.id === id); if (!b || !V2.famCode()) return;
  const u = V2.apBagUsed(b.id), rest = Math.max(0, b.nb - u); if (!rest) return alert('Il ne reste aucune bague libre dans ce lot.');
  if (!confirm('Mettre ' + rest + ' bague' + (rest > 1 ? 's' : '') + ' « ' + V2.apBagName(b) + ' » dans le carnet commun ?\n\nTous les membres du carnet commun pourront les utiliser.' + (u ? '\nTes ' + u + ' bague(s) déjà utilisée(s) restent dans ton carnet.' : ''))) return;
  const lid = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), me = V2.famMoi();
  try { await V2.famRef('lots', lid).set({ sp: b.sp, nom: b.nom || '', nb: rest, saison: b.saison, par: me ? me.n : '', t: Date.now() }); } catch (e) { return alert('Transfert impossible pour l’instant (réseau ?).'); }
  try { await V2.apBagStore(u ? V2.ap.bag.map(y => y.id === b.id ? { ...y, nb: u, maj: Date.now() } : y) : V2.ap.bag.filter(y => y.id !== b.id)); } catch (e) {}
  V2.apDraw(); V2.toast && V2.toast('✓ Bagues mises dans le carnet commun');
};
(() => {
  const f0 = V2.famHtml; if (!f0) return;
  V2.famHtml = () => {
    let h = f0(); const F = V2.FAM; if (!V2.famCode() || !F || F.absent) return h;
    const e = V2.esc, l = (V2.apBagCur ? V2.apBagCur() : []).filter(b => V2.apBagRest(b) > 0); if (!l.length) return h;
    const bloc = `<div style="border-top:1px solid #E3DCC8;padding-top:8px;margin-top:2px"><div style="font-size:12.5px;font-weight:800;color:#153b2e;margin-bottom:4px">Mettre mes bagues dans le commun</div>${l.map(b => `<div style="display:flex;align-items:center;gap:8px;padding:5px 0"><span style="flex:1;min-width:0;font-size:12.5px;color:#13251e">${e(V2.apBagName(b))} <span style="color:#4B5B54">· ${V2.apBagRest(b)} libre${V2.apBagRest(b) > 1 ? 's' : ''}</span></span><button type="button" class="btn btn-soft text-[11.5px] py-1.5 px-3" style="min-height:36px" onclick="V2.famVerser('${e(b.id)}')">Mettre dans le commun</button></div>`).join('')}</div>`;
    return h.replace('<details style="border-top', bloc + '<details style="border-top');
  };
})();

// v394 : raccourci « Carnet commun » sur l'accueil de Mon Carnet d'Or (sous le cône de vent)
(() => { const f0 = V2.famHtml; if (f0) V2.famHtml = () => '<div id="fam-card">' + f0() + '</div>'; })();
V2.famAller = () => { V2.ap.view = 'bagues'; V2.ap.bd = null; V2.apDraw(); setTimeout(() => { const c = document.getElementById('fam-card'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); };
V2.famRaccourci = () => {
  try {
    const d = document.getElementById('v2-ap'); if (!d || (V2.ap && V2.ap.view === 'form')) return; const v = d.querySelector('button[onclick="V2.ventOuvrir()"]'); if (!v || d.querySelector('#fam-rac')) return;
    const F = V2.FAM, on = V2.famCode() && F && !F.absent, lots = on ? V2.famLots() : [];
    const rest = lots.reduce((n, [id, l]) => n + Math.max(0, l.nb - V2.famUses(id).length), 0);
    const sous = on ? (lots.length ? rest + ' bague' + (rest > 1 ? 's' : '') + ' restante' + (rest > 1 ? 's' : '') + ' · ' + lots.map(([id, l]) => V2.esc(l.sp) + ' ' + Math.max(0, l.nb - V2.famUses(id).length)).join(', ') : 'Aucune bague dans le lot') : 'Partager un lot de bagues avec tes proches';
    const b = document.createElement('button'); b.type = 'button'; b.id = 'fam-rac'; b.className = 'btn btn-soft w-full'; b.style.cssText = 'margin:-4px 0 12px;display:flex;align-items:center;gap:10px;text-align:left;padding:9px 14px;min-height:52px';
    b.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg><span style="flex:1;min-width:0"><b style="display:block;font-size:14px">Carnet commun</b><span style="display:block;font-size:11.5px;font-weight:600;color:#4B5B54;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sous}</span></span><span aria-hidden="true" style="font-size:18px">›</span>`;
    b.onclick = V2.famAller; const g = v.parentElement, grille = g && g !== d && getComputedStyle(g).display.indexOf('grid') >= 0; if (grille) { b.style.margin = '0 0 10px'; g.insertAdjacentElement('beforebegin', b); } else v.insertAdjacentElement('afterend', b);
  } catch (e) {}
};
(() => { const d0 = V2.apDraw; if (d0) V2.apDraw = (...a) => { const r = d0(...a); V2.famRaccourci(); return r; }; })();

// v395 : ajouter (ou retirer) des chasseurs de l'équipe dans le Carnet commun, sans code à taper
V2.famInvitCheck = async () => {
  try {
    const me = V2.famMoi(); if (!me || V2.famCode() || typeof fbRef === 'undefined' || !fbRef || V2._famInvBusy) return; V2._famInvBusy = true;
    const iv = (await fbRef.child('familles_invit').child(me.k).once('value')).val();
    if (iv && /^\d{6}$/.test(String(iv.code))) {
      const m = (await fbRef.child('familles').child(String(iv.code)).child('membres').child(me.k).once('value')).val();
      if (m) { localStorage.setItem(V2.famKey(), String(iv.code)); V2.famEcoute(); V2.toast && V2.toast((iv.par ? iv.par.split(' ')[0] + ' t’a ajouté' : 'Tu as été ajouté') + ' au carnet commun « ' + (iv.nom || '') + ' »'); try { V2.apDraw(); } catch (e) {} }
      fbRef.child('familles_invit').child(me.k).remove().catch(() => {});
    }
  } catch (e) {} V2._famInvBusy = false;
};
setTimeout(V2.famInvitCheck, 4000); setInterval(V2.famInvitCheck, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(V2.famInvitCheck, 1500); });
// si quelqu'un me retire, mon téléphone se détache tout seul
(() => { const e0 = V2.famEcoute; V2.famEcoute = () => { e0(); const r = V2._famRef; if (r && !r._famRet) { r._famRet = 1; r.on('value', x => { const v = x.val(), me = V2.famMoi(); if (v && me && v.membres && !v.membres[me.k] && V2.famCode()) { localStorage.removeItem(V2.famKey()); V2.famEcoute(); V2.toast && V2.toast('Tu ne fais plus partie du carnet commun'); try { V2.apDraw(); } catch (e) {} } }, () => {}); } }; })();
V2.famAjouter = () => {
  const me = V2.famMoi(), F = V2.FAM; if (!me || !F || F.absent) return; const e = V2.esc;
  const deja = F.membres || {}, l = (s.hunters || []).filter(h => h && h.id && !deja[V2.cleFb(h.id)]).sort((a, b) => hn(a).localeCompare(hn(b)));
  let d = document.getElementById('fam-aj'); if (d) d.remove(); d = document.createElement('div'); d.id = 'fam-aj';
  d.style.cssText = 'position:fixed;inset:0;z-index:2600;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center';
  d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Ajouter au carnet commun" style="background:#F6F2E8;width:100%;max-width:560px;max-height:82dvh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 14px calc(20px + env(safe-area-inset-bottom,0px))">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><b class="font-display" style="flex:1;font-size:18px;color:#13251e">Ajouter au carnet commun</b><button type="button" aria-label="Fermer" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" onclick="document.getElementById('fam-aj').remove()">✕</button></div>
    <div style="font-size:12px;color:#4B5B54;margin-bottom:8px">Coche les chasseurs de l’équipe. Ils verront le lot de bagues et pourront l’utiliser.</div>
    ${l.length ? `<input id="fam-aj-q" class="in text-sm" placeholder="Chercher un nom" style="margin-bottom:6px" oninput="const q=this.value.toLowerCase();document.querySelectorAll('#fam-aj label[data-n]').forEach(x=>x.style.display=x.getAttribute('data-n').includes(q)?'':'none')">` + l.map(h => `<label data-n="${e(hn(h).toLowerCase())}" style="display:flex;align-items:center;gap:10px;min-height:46px;border-top:1px solid #E3DCC8;font-size:14px;color:#13251e;cursor:pointer"><input type="checkbox" value="${e(h.id)}" style="width:20px;height:20px;accent-color:#153b2e">${e(hn(h))}</label>`).join('') : '<div style="font-size:13px;color:#4B5B54;padding:10px 0">Tous les chasseurs de l’équipe sont déjà dans le carnet commun.</div>'}
    ${l.length ? '<button type="button" class="btn w-full py-3 text-sm" style="margin-top:12px" onclick="V2.famAjouterOk()">Ajouter</button>' : ''}
  </div>`;
  d.addEventListener('click', ev => { if (ev.target === d) d.remove(); }); document.body.appendChild(d);
};
V2.famAjouterOk = async () => {
  const me = V2.famMoi(), F = V2.FAM, code = V2.famCode(); if (!me || !F || !code) return;
  const ids = [...document.querySelectorAll('#fam-aj input[type=checkbox]:checked')].map(x => x.value); if (!ids.length) return alert('Coche au moins un chasseur.');
  let n = 0;
  for (const id of ids) { const h = (s.hunters || []).find(x => x && String(x.id) === String(id)); if (!h) continue; const k = V2.cleFb(h.id);
    try { await fbRef.child('familles').child(code).child('membres').child(k).set({ n: hn(h), t: Date.now(), par: me.n }); await fbRef.child('familles_invit').child(k).set({ code, nom: F.nom || '', par: me.n, t: Date.now() }); n++; } catch (e) {} }
  const d = document.getElementById('fam-aj'); if (d) d.remove();
  if (!n) return alert('Ajout impossible pour l’instant (réseau ?).');
  V2.toast && V2.toast('✓ ' + n + ' chasseur' + (n > 1 ? 's' : '') + ' ajouté' + (n > 1 ? 's' : '') + ' au carnet commun');
};
V2.famRetirer = async k => {
  const F = V2.FAM, m = F && F.membres && F.membres[k]; if (!m) return;
  if (!confirm('Retirer ' + m.n + ' du carnet commun ?\n\nLes bagues qu’il a déjà utilisées restent comptées.')) return;
  try { await V2.famRef('membres', k).remove(); fbRef.child('familles_invit').child(k).remove().catch(() => {}); } catch (e) { alert('Impossible pour l’instant (réseau ?).'); }
};
// liste des membres avec « Retirer », et bouton « Ajouter quelqu’un »
(() => {
  const f0 = V2.famHtml; if (!f0) return;
  V2.famHtml = () => {
    let h = f0(); const F = V2.FAM, me = V2.famMoi(); if (!V2.famCode() || !F || F.absent || !me) return h; const e = V2.esc;
    const mem = Object.entries(F.membres || {}).filter(([, m]) => m).sort((a, b) => (a[0] === me.k ? -1 : b[0] === me.k ? 1 : String(a[1].n).localeCompare(String(b[1].n))));
    const bloc = `<div style="margin:6px 0 4px"><div style="font-size:11.5px;color:#4B5B54;margin-bottom:4px">${mem.length} membre${mem.length > 1 ? 's' : ''}</div><div style="display:flex;flex-wrap:wrap;gap:6px">${mem.map(([k, m]) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 4px 4px 11px;border-radius:99px;background:#fff;border:1px solid #E3DCC8;font-size:12.5px;font-weight:700;color:#13251e">${e(m.n)}${k === me.k ? ' <span style="font-weight:600;color:#4B5B54">(toi)</span>&nbsp;' : `<button type="button" aria-label="Retirer ${e(m.n)}" onclick="V2.famRetirer('${e(k)}')" style="width:30px;height:30px;border:0;border-radius:99px;background:#F4F0E6;color:#4B5B54;font-size:14px">✕</button>`}</span>`).join('')}<button type="button" class="btn btn-soft text-[12px] py-1.5 px-3" style="min-height:36px" onclick="V2.famAjouter()">+ Ajouter quelqu’un</button></div></div>`;
    return h.replace(/<div style="font-size:11\.5px;color:#4B5B54;margin:6px 0">\d+ membres? : [\s\S]*?<\/div>/, bloc);
  };
})();

// v397 : Carnet commun plus lisible — les bagues d'abord, le détail sur appui, la gestion rangée à part
V2._famOuv = V2._famOuv || {};
V2.famDate = d => { try { return new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { return d || ''; } };
V2.famPrenom = (n, k) => { const me = V2.famMoi(); if (me && k === me.k) return 'Toi'; const p = String(n || '').trim().split(/\s+/); const pr = p.find(w => w !== w.toUpperCase()) || p[0] || ''; return pr.charAt(0).toUpperCase() + pr.slice(1).toLowerCase(); };
V2.famPill = rest => rest ? `<span style="flex-shrink:0;padding:6px 12px;border-radius:99px;font-weight:800;font-size:13px;background:#DCFCE7;color:#166534">Reste ${rest}</span>` : `<span style="flex-shrink:0;padding:6px 12px;border-radius:99px;font-weight:800;font-size:13px;background:#FEE2E2;color:#B91C1C">Épuisé</span>`;
(() => {
  const avant = V2.famHtml;
  V2.famHtml = () => {
    const F = V2.FAM, me = V2.famMoi(), code = V2.famCode();
    if (!code || !F || F.absent || !me) return avant();
    const e = V2.esc, ouv = k => (V2._famOuv[k] ? ' open' : ''), tog = k => `ontoggle="V2._famOuv['${k}']=this.open"`;
    const mem = Object.entries(F.membres || {}).filter(([, m]) => m).sort((a, b) => (a[0] === me.k ? -1 : b[0] === me.k ? 1 : String(a[1].n).localeCompare(String(b[1].n))));
    const lots = V2.famLots().sort((a, b) => String(a[1].sp).localeCompare(String(b[1].sp)));
    let tot = 0, lib = 0;
    const rows = lots.map(([id, l]) => {
      const us = V2.famUses(id).sort((a, b) => String(b[1].date).localeCompare(String(a[1].date))), nb = Number(l.nb) || 0, rest = Math.max(0, nb - us.length); tot += nb; lib += rest;
      const pc = nb ? Math.min(100, Math.round(us.length * 100 / nb)) : 0;
      const liste = us.length ? us.map(([, u]) => `<div style="display:flex;gap:8px;align-items:baseline;padding:6px 0;border-top:1px dashed #E3DCC8;font-size:13px;color:#13251e"><span style="width:92px;flex-shrink:0;color:#4B5B54">${e(V2.famDate(u.date))}</span><b style="font-weight:700">${e(V2.famPrenom(u.n, u.a))}</b></div>`).join('') : '<div style="font-size:12.5px;color:#4B5B54;padding:6px 0;border-top:1px dashed #E3DCC8">Aucune bague utilisée pour l’instant.</div>';
      return `<details${ouv('l' + id)} ${tog('l' + id)} style="border-top:1px solid #E3DCC8">
        <summary style="list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:11px 0;min-height:56px">
          <span style="flex:1;min-width:0"><b style="display:block;font-size:15px;color:#13251e">${e(l.sp)}${l.nom ? ` <span style="font-weight:600;color:#4B5B54">· ${e(l.nom)}</span>` : ''}</b>
            <span style="display:block;height:6px;border-radius:99px;background:#E9E2D0;margin:6px 0 4px;overflow:hidden"><span style="display:block;height:100%;width:${pc}%;background:${rest ? '#153b2e' : '#B91C1C'}"></span></span>
            <span style="display:block;font-size:12px;color:#4B5B54">${us.length} utilisée${us.length > 1 ? 's' : ''} sur ${nb}</span></span>
          ${V2.famPill(rest)}<span aria-hidden="true" style="color:#4B5B54;font-size:18px">›</span></summary>
        <div style="padding:0 0 12px">${liste}
          ${l.par ? `<div style="font-size:11.5px;color:#4B5B54;margin-top:6px">Lot ajouté par ${e(V2.famPrenom(l.par))}</div>` : ''}
          <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famLotNb('${e(id)}',-1)" ${nb <= Math.max(1, us.length) ? 'disabled' : ''}>Une bague de moins</button><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famLotNb('${e(id)}',1)">Une bague de plus</button>${us.length ? '' : `<button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px;color:#B91C1C!important" onclick="V2.famLotSuppr('${e(id)}')">Supprimer</button>`}</div>
        </div></details>`;
    }).join('');
    const sps = (V2.apSp || ['Sanglier', 'Cerf', 'Biche', 'Chevreuil', 'Isard', 'Mouflon']).filter(x => x !== 'Autre');
    const perso = (V2.apBagCur ? V2.apBagCur() : []).filter(b => V2.apBagRest(b) > 0);
    const ico = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
    const sec = t => `<div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#8a6d2b;margin:14px 0 2px">${t}</div>`;
    return `<div id="fam-card"><div class="sheet" style="margin:10px 0">
      <div style="display:flex;align-items:center;gap:10px"><span style="width:40px;height:40px;border-radius:12px;background:#F4F0E6;border:1px solid #E3DCC8;color:#153b2e;display:flex;align-items:center;justify-content:center;flex-shrink:0">${ico}</span>
        <div style="min-width:0;flex:1"><div class="font-display font-extrabold text-[17px] text-[#13251e]">Carnet commun</div><div style="font-size:12.5px;color:#4B5B54;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(F.nom || '')} · ${mem.map(([k, m]) => e(V2.famPrenom(m.n, k))).join(', ')}</div></div></div>
      ${lots.length ? `<div style="display:flex;align-items:baseline;gap:8px;margin:12px 0 4px;padding:12px 14px;border-radius:14px;background:#153b2e;color:#F6F2E8"><b style="font-size:30px;line-height:1;color:#F6D58E">${lib}</b><span style="font-size:13.5px;font-weight:600">bague${lib > 1 ? 's' : ''} libre${lib > 1 ? 's' : ''} sur ${tot} cette saison</span></div>` : ''}
      ${sec('Les bagues du lot')}
      ${rows || '<div style="font-size:13px;color:#4B5B54;padding:8px 0">Aucune bague dans le lot pour cette saison.</div>'}
      <details${ouv('aj')} ${tog('aj')} style="border-top:1px solid #E3DCC8;padding-top:2px"><summary style="list-style:none;font-size:13.5px;font-weight:800;color:#153b2e;cursor:pointer;min-height:48px;display:flex;align-items:center">+ Ajouter des bagues au lot</summary>
        <div class="grid grid-cols-2 gap-2"><div><label for="fam-sp">Espèce</label><select id="fam-sp" class="in text-sm">${sps.map(v => `<option>${e(v)}</option>`).join('')}</select></div><div><label for="fam-nb">Nombre</label><input id="fam-nb" class="in text-sm" inputmode="numeric" maxlength="2" placeholder="Ex. 3"></div></div>
        <div style="margin-top:6px"><label for="fam-nom">Précision (facultatif)</label><input id="fam-nom" class="in text-sm" maxlength="40" placeholder="Ex. communal, mâle"></div>
        <button type="button" class="btn text-xs py-2.5 w-full" style="margin:8px 0 10px" onclick="V2.famLotAjouter()">Ajouter au lot</button></details>
      ${perso.length ? sec('Mes bagues perso libres') + `<div style="font-size:12px;color:#4B5B54;margin-bottom:2px">Tu peux les mettre dans le lot commun.</div>` + perso.map(b => `<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #E3DCC8"><span style="flex:1;min-width:0;font-size:14px;font-weight:700;color:#13251e">${e(V2.apBagName(b))} <span style="font-weight:600;color:#4B5B54">· ${V2.apBagRest(b)} libre${V2.apBagRest(b) > 1 ? 's' : ''}</span></span><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famVerser('${e(b.id)}')">Mettre dans le commun</button></div>`).join('') : ''}
      <details${ouv('ge')} ${tog('ge')} style="border-top:1px solid #E3DCC8;margin-top:12px"><summary style="list-style:none;font-size:13.5px;font-weight:800;color:#153b2e;cursor:pointer;min-height:48px;display:flex;align-items:center;justify-content:space-between">Membres et réglages <span aria-hidden="true" style="color:#4B5B54">›</span></summary>
        ${mem.map(([k, m]) => `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px dashed #E3DCC8"><span style="flex:1;font-size:14px;font-weight:700;color:#13251e">${e(m.n)}${k === me.k ? ' <span style="font-weight:600;color:#4B5B54">(toi)</span>' : ''}</span>${k === me.k ? '' : `<button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famRetirer('${e(k)}')">Retirer</button>`}</div>`).join('')}
        <button type="button" class="btn btn-soft text-xs py-2.5 w-full" style="margin-top:8px" onclick="V2.famAjouter()">+ Ajouter quelqu’un de l’équipe</button>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 4px;font-size:12.5px;color:#4B5B54"><span>Code pour rejoindre : <b style="color:#13251e;letter-spacing:.06em">${e(code)}</b></span><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famQuitter()">Quitter le carnet</button></div>
      </details>
    </div></div>`;
  };
})();


// v398 : une seule barre dans Mon Carnet d'Or — Accueil · Journal · Carte · Bagues, toujours la même.
// Bilan perso et Fédération s'ouvrent depuis les tuiles de l'accueil, avec « ‹ Retour ».
V2.CDO_TITRES = { bilan: 'Bilan perso', details: 'Bilan détaillé', papiers: 'Fédération' };
V2.cdoRetour = v => `<div style="display:flex;align-items:center;gap:10px;margin:2px 0 10px"><button type="button" class="btn btn-soft text-sm" style="min-height:44px;padding:0 14px" data-cdo="v" data-v="${v === 'details' ? 'bilan' : 'accueil'}" aria-label="Retour">‹ Retour</button><b class="font-display" style="font-size:18px;color:#13251e">${V2.CDO_TITRES[v] || ''}</b></div>`;
V2.cdoBarre = () => {
  try {
    const d = document.getElementById('v2-ap'), A = V2.ap; if (!d || !A) return; const v = A.view;
    if (v === 'bilan') { const t = d.querySelector('.cdo-tabs'); if (t && !d.querySelector('.cdo-ret')) t.insertAdjacentHTML('afterend', '<div class="cdo-ret">' + V2.cdoRetour('bilan') + '</div>'); return; }
    if (!['bagues', 'papiers', 'details'].includes(v)) return;
    const vieux = d.querySelector('button[data-ap="bilan"][aria-pressed]'); if (!vieux) return; const barre = vieux.parentElement, box = barre.parentElement;
    // on enlève l'ancien en-tête (grand bandeau, boutons) : la page commence par la barre commune
    let x = barre.previousElementSibling; while (x) { const p = x.previousElementSibling; const garder = /b91c1c/.test(x.outerHTML.slice(0, 200)) || x.querySelector('[data-ap="close"],[aria-label="Fermer"],[aria-label="Retour"]') || x === box.firstElementChild; if (!garder) x.remove(); x = p; }
    const w = document.createElement('div'); w.className = 'cdo'; w.style.cssText = 'margin:0';
    w.innerHTML = V2.cdoTabs(v) + (v === 'bagues' ? '' : V2.cdoRetour(v)); barre.replaceWith(w);
    const n = box.querySelector('[data-ap="cal"].btn'); if (n && v !== 'liste') { /* bouton calendrier de l'ancienne liste : sans objet ici */ }
  } catch (e) {}
};
(() => { const d0 = V2.apDraw; V2.apDraw = (...a) => { const r = d0(...a); V2.cdoBarre(); return r; }; })();

// ===================== v401 : profil — photo et surnom, visibles par toute l'équipe =====================
// Données : <équipe>/profils/<clé> = { sn, v, n } (léger, lu par tous) ; <équipe>/profilsPhotos/<clé> = petite photo (environ 8 Ko).
// Chaque téléphone garde les photos en mémoire et ne retélécharge une photo que si elle a changé (v).
V2.PF = V2.PF || {};
V2.pfCle = id => V2.cleFb(String(id || ''));
V2._pfRam = V2._pfRam || {};
V2.pfMem = k => { if (V2._pfRam[k]) return V2._pfRam[k]; try { const o = JSON.parse(localStorage.getItem('acca_pf_' + ROOT_NAME + '_' + k) || 'null'); if (o) V2._pfRam[k] = o; return o; } catch (e) { return null; } };
// v402 : la photo est d'abord gardée en mémoire vive ; si la mémoire du téléphone est pleine, elle s'affiche quand même
V2.pfGarde = (k, o) => { if (o) V2._pfRam[k] = o; else delete V2._pfRam[k]; try { if (o) localStorage.setItem('acca_pf_' + ROOT_NAME + '_' + k, JSON.stringify(o)); else localStorage.removeItem('acca_pf_' + ROOT_NAME + '_' + k); } catch (e) {} };
V2.pfPhoto = id => { const k = V2.pfCle(id), p = V2.PF[k], m = V2.pfMem(k); if (!p || !p.v) return ''; return m && m.v === p.v ? m.d : ''; };
V2.pfSurnom = id => { const p = V2.PF[V2.pfCle(id)]; return p && p.sn ? String(p.sn) : ''; };
V2.pfImg = id => { const d = V2.pfPhoto(id); return d ? `<img src="${d}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block">` : ''; };
V2.pfIni = n => String(n || '?').trim().split(/\s+/).map(x => x[0] || '').join('').slice(0, 2).toUpperCase();
V2.pfAv = (id, taille, nom) => { const t = taille || 32, im = V2.pfImg(id); return `<span class="pf-av" style="width:${t}px;height:${t}px;font-size:${Math.round(t * .38)}px">${im || V2.esc(V2.pfIni(nom || (((s.hunters || []).find(h => h && String(h.id) === String(id)) || {}).prenom || '') + ' ' + ((((s.hunters || []).find(h => h && String(h.id) === String(id)) || {}).nom) || '')))}</span>`; };
V2.pfSnHtml = id => { const x = V2.pfSurnom(id); return x ? `<span class="pf-sn">« ${V2.esc(x)} »</span>` : ''; };
V2._pfAtt = {};
V2.pfCharger = async k => { if (V2._pfAtt[k]) return; V2._pfAtt[k] = 1; try { const p = V2.PF[k]; const d = (await fbRef.child('profilsPhotos').child(k).once('value')).val(); if (typeof d === 'string' && /^data:image\/(jpeg|webp|png);base64,/.test(d) && d.length < 60000) { V2.pfGarde(k, { v: p.v, d }); V2.pfRedessine(); } } catch (e) {} V2._pfAtt[k] = 0; };
V2.pfRedessine = () => { clearTimeout(V2._pfR); V2._pfR = setTimeout(() => { try { renderAll(); } catch (e) {} try { if (document.getElementById('v2-ap') && V2.ap && V2.ap.view === 'bagues') V2.apDraw(); } catch (e) {} }, 250); };
V2.pfEcoute = () => {
  if (V2._pfOn || typeof fbRef === 'undefined' || !fbRef) return; V2._pfOn = 1;
  fbRef.child('profils').on('value', x => {
    const v = x.val() || {}; let chg = JSON.stringify(v) !== JSON.stringify(V2.PF); V2.PF = v;
    Object.entries(v).forEach(([k, p]) => { if (!p) return; const m = V2.pfMem(k); if (p.v && (!m || m.v !== p.v)) V2.pfCharger(k); if (!p.v && m) V2.pfGarde(k, null); });
    if (chg) V2.pfRedessine();
  }, () => { V2._pfOn = 0; });
};
setTimeout(V2.pfEcoute, 2000); setInterval(V2.pfEcoute, 30000);
// réduit la photo choisie à 160 × 160 (recadrée au centre), environ 8 Ko
V2.pfReduire = async f => {
  const T = 160, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
  const dessine = (src, w, h) => { const m = Math.min(w, h); g.fillStyle = '#E9E2D0'; g.fillRect(0, 0, T, T); g.drawImage(src, (w - m) / 2, (h - m) / 2, m, m, 0, 0, T, T); };
  let fait = false;
  if (window.createImageBitmap) { try { const b = await createImageBitmap(f); dessine(b, b.width, b.height); try { b.close(); } catch (e) {} fait = true; } catch (e) {} }
  if (!fait) { const url = URL.createObjectURL(f); try { const im = await new Promise((ok, ko) => { const x = new Image(); x.onload = () => ok(x); x.onerror = ko; x.src = url; }); dessine(im, im.naturalWidth || im.width, im.naturalHeight || im.height); } finally { URL.revokeObjectURL(url); } }
  const d = c.toDataURL('image/jpeg', .8); if (!/^data:image\/jpeg;base64,/.test(d) || d.length < 500) throw new Error('vide'); return d;
};
V2.pfChoisir = () => {
  // v402 : le champ est posé dans la page (sinon l'iPhone ne rend pas la photo choisie)
  let i = document.getElementById('pf-fichier'); if (i) i.remove();
  i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.id = 'pf-fichier';
  i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const f = i.files && i.files[0]; if (!f) return; V2.toast && V2.toast('Photo en cours…');
    let d = ''; try { d = await V2.pfReduire(f); } catch (e) { i.remove(); return alert('Cette photo n’a pas pu être lue (format non pris en charge). Essaie une autre photo, ou une capture d’écran de la photo.'); }
    i.remove(); await V2.pfEnregistrer({ photo: d }); });
  i.click();
};
V2.pfEnregistrer = async ({ photo, sn, sansPhoto, st } = {}) => {
  const me = V2.moi(); if (!me) return; const k = V2.pfCle(me.id), p = { ...(V2.PF[k] || {}) }; p.n = hn(me);
  if (typeof sn === 'string') p.sn = sn.trim().slice(0, 24);
  if (typeof st === 'string') { const t = st.trim().slice(0, 40); if (t) p.st = t; else delete p.st; }
  try {
    if (photo) { const v = Date.now(); await fbRef.child('profilsPhotos').child(k).set(photo); p.v = v; V2.pfGarde(k, { v, d: photo }); }
    if (sansPhoto) { await fbRef.child('profilsPhotos').child(k).remove(); p.v = 0; V2.pfGarde(k, null); }
    if (!p.sn && !p.v && !p.st) await fbRef.child('profils').child(k).remove(); else await fbRef.child('profils').child(k).set(p);
    V2.PF[k] = p; V2.pfRedessine(); V2.toast && V2.toast('✓ Profil enregistré');
  } catch (e) { const m = String((e && (e.code || e.message)) || ''); alert(/permission|denied/i.test(m) ? 'La base de l’équipe refuse l’enregistrement de la photo (droits). Préviens le chef.' : 'Enregistrement impossible pour l’instant (réseau ?). Réessaie avec du réseau.'); try { V2.logErr && V2.logErr('profil: ' + m); } catch (x) {} }
};
V2.pfSurnomEdit = () => { const me = V2.moi(); if (!me) return; const x = prompt('Ton surnom (vu par l’équipe, laisse vide pour l’enlever) :', V2.pfSurnom(me.id)); if (x === null) return; V2.pfEnregistrer({ sn: x }); };
V2.pfCarte = () => {
  const me = V2.moi(); if (!me) return ''; const e = V2.esc, ph = V2.pfPhoto(me.id), sn = V2.pfSurnom(me.id);
  return `<div class="sheet pf-carte" style="display:flex;align-items:center;gap:14px">
    <button type="button" onclick="V2.pfChoisir()" aria-label="${ph ? 'Changer ma photo' : 'Ajouter une photo'}" style="position:relative;border:0;background:none;padding:0;flex-shrink:0">${V2.pfAv(me.id, 76, hn(me))}<span style="position:absolute;right:-2px;bottom:-2px;width:28px;height:28px;border-radius:99px;background:#153b2e;color:#fff;display:flex;align-items:center;justify-content:center;border:2px solid #F6F2E8"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg></span></button>
    <div style="flex:1;min-width:0"><div class="font-display font-extrabold text-[17px] text-[#13251e]">Mon profil</div>
      <div style="font-size:13px;color:#13251e;font-weight:700;margin-top:2px">${e(hn(me))}${sn ? ` <span style="font-weight:600;color:#4B5B54">« ${e(sn)} »</span>` : ''}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.pfChoisir()">${ph ? 'Changer la photo' : 'Ajouter une photo'}</button><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.pfSurnomEdit()">${sn ? 'Changer le surnom' : 'Mettre un surnom'}</button>${ph ? '<button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="if(confirm(\'Enlever ta photo ?\'))V2.pfEnregistrer({sansPhoto:true})">Enlever la photo</button>' : ''}</div>
      <div style="font-size:11px;color:#4B5B54;margin-top:6px">Photo et surnom visibles par l’équipe.</div></div></div>`;
};
// la carte « Mon profil » en haut de Mon compte
(() => { const r0 = rPut; rPut = function (el, html) { try { if (el && el.id === 'v-compte' && typeof html === 'string' && V2.moi() && html.indexOf('logoutHunter()') >= 0) html = V2.pfCarte() + html; } catch (e) {} return r0.call(this, el, html); }; })();
// l'accueil : photo et surnom à côté du bonjour
(() => { const h0 = V2.hero; if (!h0) return; V2.hero = me => { let h = h0(me); try { if (me) { const sn = V2.pfSurnom(me.id), ph = V2.pfPhoto(me.id); if (ph) h = h.replace('<div class="tx">', `<button type="button" class="pf-hero" onclick="go('compte')" aria-label="Mon profil">${V2.pfAv(me.id, 42)}</button><div class="tx">`); } } catch (e) {} return h; }; })();
// Carnet commun : les membres avec leur photo
(() => { const f0 = V2.famHtml; if (!f0) return; V2.famHtml = () => { let h = f0(); try { const F = V2.FAM; if (!F || F.absent) return h; Object.entries(F.membres || {}).forEach(([k, m]) => { if (!m || !V2.pfPhoto(k)) return; h = h.split(`<span style="flex:1;font-size:14px;font-weight:700;color:#13251e">${V2.esc(m.n)}`).join(`<span style="flex:1;font-size:14px;font-weight:700;color:#13251e;display:flex;align-items:center;gap:8px">${V2.pfAv(k, 30)}${V2.esc(m.n)}`); }); } catch (e) {} return h; }; })();
// droits RGPD : le profil part avec le compte, et il est dans « Mes données »
(() => { const m0 = V2.membreEffacer; if (!m0) return; V2.membreEffacer = (hid, sil) => { const r = m0(hid, sil); if (r) { const k = V2.pfCle(hid); try { fbRef.child('profils').child(k).remove(); fbRef.child('profilsPhotos').child(k).remove(); V2.pfGarde(k, null); } catch (e) {} } return r; }; })();

// ===================== v403 : lecture du n° de bague par photo =====================
// La lecture se fait sur le téléphone (rien n'est envoyé). Fichiers dans assets/ocr (environ 7 Mo, téléchargés une seule fois,
// au premier usage), puis gardés pour marcher sans réseau.
V2.OCR_SEL = 'input.kf-br, #ek_br, input[data-an="bracelet"], #he-new-br';
V2.ocrUrl = f => new URL('assets/ocr/' + f, location.href).href;
V2.ocrPret = () => { try { return localStorage.getItem('acca_ocr_ok') === '1'; } catch (e) { return false; } };
V2.ocrScript = () => window.Tesseract ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = V2.ocrUrl('tesseract.min.js'); s.onload = ok; s.onerror = () => ko(new Error('script')); document.head.appendChild(s); });
V2.ocrWorker = async () => {
  if (V2._ocrW) return V2._ocrW;
  await V2.ocrScript();
  const w = await Tesseract.createWorker('eng', 1, { workerPath: V2.ocrUrl('worker.min.js'), corePath: new URL('assets/ocr/', location.href).href, langPath: new URL('assets/ocr', location.href).href, workerBlobURL: false, gzip: true });
  await w.setParameters({ tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-/', tessedit_pageseg_mode: '6' });
  try { localStorage.setItem('acca_ocr_ok', '1'); } catch (e) {}
  return (V2._ocrW = w);
};
// photo → image nette en noir et blanc, plus grande, pour aider la lecture
V2.ocrPrepare = async f => {
  let src, w, h; if (window.createImageBitmap) { try { src = await createImageBitmap(f); w = src.width; h = src.height; } catch (e) {} }
  if (!src) { const u = URL.createObjectURL(f); src = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; }); w = src.naturalWidth; h = src.naturalHeight; }
  const k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.drawImage(src, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data; let mn = 255, mx = 0;
  for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; d[i] = y; if (y < mn) mn = y; if (y > mx) mx = y; }
  const r = Math.max(1, mx - mn); for (let i = 0; i < d.length; i += 4) { const y = (d[i] - mn) * 255 / r; d[i] = d[i + 1] = d[i + 2] = y; }
  g.putImageData(im, 0, 0); return c;
};
// numéros plausibles : au moins 3 chiffres, éventuellement avec des lettres (ex. SA 012345, 66-1042)
V2.ocrCandidats = t => {
  const l = String(t || '').toUpperCase().replace(/[|]/g, '1').split(/\n+/).map(x => x.trim()).filter(Boolean), out = [];
  l.forEach(x => { (x.match(/[A-Z]{0,4}[ -]?[0-9][0-9 -]{1,14}[0-9]/g) || []).forEach(m => { const v = m.replace(/\s+/g, ' ').trim(); if ((v.match(/\d/g) || []).length >= 3) { out.push(v); const g = v.split(/[ -]/).pop(); if (g && g !== v && /^\d{3,}$/.test(g)) out.push(g); } }); });
  out.slice().forEach(v => { const m2 = v.match(/^([A-Z]{2,4})(\d{2})(\d{3,})$/); if (m2) { out.push(m2[1] + m2[2] + ' ' + m2[3]); out.push(m2[3]); } });
  return [...new Set(out)].slice(0, 4);
};
V2.ocrFeuille = html => { let d = document.getElementById('ocr-f'); if (d) d.remove(); d = document.createElement('div'); d.id = 'ocr-f'; d.style.cssText = 'position:fixed;inset:0;z-index:12000;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center'; d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Lecture de la bague" style="background:#F6F2E8;width:100%;max-width:560px;border-radius:22px 22px 0 0;padding:16px 14px calc(18px + env(safe-area-inset-bottom,0px))">${html}</div>`; d.addEventListener('click', ev => { if (ev.target === d) d.remove(); }); document.body.appendChild(d); return d; };
V2.ocrRemplir = (inp, v) => { if (!inp) return; inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.toast && V2.toast('✓ N° de bague rempli : ' + v); };
V2.ocrLire = inp => {
  if (!V2.ocrPret() && !navigator.onLine) return alert('La lecture de bague doit être téléchargée une première fois avec du réseau (environ 7 Mo). Ensuite elle marchera sans réseau.');
  let i = document.getElementById('ocr-fichier'); if (i) i.remove();
  i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.id = 'ocr-fichier'; i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => {
    const f = i.files && i.files[0]; i.remove(); if (!f) return;
    const e = V2.esc; V2.ocrFeuille(`<b class="font-display" style="font-size:18px;color:#13251e">Lecture de la bague…</b><div style="font-size:13px;color:#4B5B54;margin-top:6px">${V2.ocrPret() ? 'Quelques secondes.' : 'Première fois : téléchargement de la lecture (environ 7 Mo). Ensuite, plus besoin de réseau.'}</div><div style="height:6px;border-radius:99px;background:#E9E2D0;margin-top:12px;overflow:hidden"><div id="ocr-barre" style="height:100%;width:8%;background:#153b2e;transition:width .3s"></div></div>`);
    let txt = ''; try { const c = await V2.ocrPrepare(f); const b = document.getElementById('ocr-barre'); if (b) b.style.width = '35%'; const w = await V2.ocrWorker(); if (b) b.style.width = '70%'; const r = await w.recognize(c); txt = (r && r.data && r.data.text) || ''; } catch (x) { const d0 = document.getElementById('ocr-f'); if (d0) d0.remove(); return alert(navigator.onLine ? 'La lecture n’a pas pu démarrer sur ce téléphone. Tape le numéro à la main.' : 'Pas de réseau pour télécharger la lecture la première fois. Tape le numéro à la main.'); }
    const cs = V2.ocrCandidats(txt); window.__ocrInp = inp;
    V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b class="font-display" style="flex:1;font-size:18px;color:#13251e">${cs.length ? 'Numéro lu' : 'Aucun numéro lu'}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
      <div style="font-size:12.5px;color:#4B5B54;margin-bottom:8px">${cs.length ? 'Vérifie toujours avec la bague. Touche le bon numéro, ou corrige-le.' : 'Reprends la photo plus près, bien à plat et avec de la lumière, ou tape le numéro.'}</div>
      ${cs.map(v => `<button type="button" class="btn w-full py-3 text-base" style="margin-bottom:6px;letter-spacing:.06em" onclick="V2.ocrRemplir(window.__ocrInp, this.dataset.v)" data-v="${e(v)}">${e(v)}</button>`).join('')}
      <div style="display:flex;gap:6px;margin-top:4px"><input id="ocr-edit" class="in text-base" style="flex:1;letter-spacing:.06em" value="${e(cs[0] || '')}" autocapitalize="characters" placeholder="Numéro"><button type="button" class="btn btn-soft text-sm px-4" onclick="V2.ocrRemplir(window.__ocrInp, document.getElementById('ocr-edit').value.trim())">OK</button></div>
      <button type="button" class="btn btn-soft w-full text-sm py-2.5" style="margin-top:8px" onclick="V2.ocrLire(window.__ocrInp)">Reprendre la photo</button>`);
  });
  i.click();
};
V2.OCR_ICO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h1M11 9v6M14 9v6M17 12h0"/></svg>';
V2.ocrBoutons = () => { try { document.querySelectorAll(V2.OCR_SEL).forEach(inp => { if (inp.dataset.ocr) return; inp.dataset.ocr = '1'; const b = document.createElement('button'); b.type = 'button'; b.className = 'ocr-btn'; b.setAttribute('aria-label', 'Lire le numéro de bague avec une photo'); b.innerHTML = V2.OCR_ICO; b.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); V2.ocrLire(inp); }; const w = document.createElement('span'); w.className = 'ocr-w'; inp.parentNode.insertBefore(w, inp); w.appendChild(inp); w.appendChild(b); }); } catch (e) {} };
new MutationObserver(ms => { if (V2._ocrT) return; if (!ms.some(m => m.addedNodes && m.addedNodes.length)) return; V2._ocrT = requestAnimationFrame(() => { V2._ocrT = 0; V2.ocrBoutons(); }); }).observe(document.body, { childList: true, subtree: true });
setTimeout(V2.ocrBoutons, 1500);

// ===================== v403 : déclaration à la voix =====================
// « Sanglier mâle, 80 kilos, poste 12, bague 1042, à 40 mètres » → le formulaire se remplit ; on vérifie puis on enregistre.
// Android : reconnaissance du téléphone. iPhone : idem si Safari le permet, sinon le micro du clavier (dictée), qui marche aussi sans réseau.
V2.vxNorm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
V2.VX_NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
V2.vxChiffres = t => t.replace(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante)\b/g, m => String(V2.VX_NB[m]));
V2.vxAnalyse = (texte, especes) => {
  let t = ' ' + V2.vxChiffres(V2.vxNorm(texte)).replace(/(\d)\s*,\s*(\d)/g, '$1.$2') + ' ', r = { texte: String(texte || '') };
  const sps = (especes || []).slice().sort((a, b) => b.length - a.length);
  for (const sp of sps) { if (t.indexOf(' ' + V2.vxNorm(sp)) >= 0) { r.sp = sp; break; } }
  if (/\bmarcassin|bete rousse|jeune\b/.test(t)) r.sexe = 'jeune'; else if (/\b(femelle|laie|chevre|brebis|chevrette)\b/.test(t)) r.sexe = 'femelle'; else if (/\b(male|malle|brocard|bouc|belier|vieux|solitaire)\b/.test(t)) r.sexe = 'male';
  let m = t.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogrammes?)\b/); if (m) r.poids = m[1];
  m = t.match(/\bposte\s*(?:n\s*°|numero|n°)?\s*([a-z]?\d+[a-z]?|[a-z]+\d*)/); if (m) r.poste = m[1];
  m = t.match(/\b(?:bague|bracelet)\s*(?:n\s*°|numero|n°)?\s*((?:[a-z]{1,4}\s?)?\d[\d -]*)/); if (m) r.bague = m[1].trim().replace(/[\s-]+$/, '').replace(/\s+/g, '').toUpperCase();
  m = t.match(/(\d+)\s*(m|metre|metres)\b/); if (m) r.dist = m[1];
  if (!r.sp) { const alias = [[/\b(laie|marcassin|solitaire|ragot)\b/, 'Sanglier'], [/\b(brocard|chevrette|chevrillard)\b/, 'Chevreuil'], [/\b(cerf|daguet)\b/, 'Cerf']]; for (const [re, sp] of alias) if (re.test(t)) { const c = sps.find(x => V2.vxNorm(x) === V2.vxNorm(sp)) || (re.source.indexOf('brocard') >= 0 && sps.find(x => /brocard|chevrette|chevrillard/i.test(x))); if (c) { r.sp = c; break; } } }
  m = t.match(/\b(?:tireur|tire par|par)\s+([a-z-]{2,20})/); if (m) r.tireur = m[1];
  return r;
};
V2.vxResume = r => [r.sp, r.sexe === 'male' ? 'mâle' : r.sexe === 'femelle' ? 'femelle' : r.sexe === 'jeune' ? 'jeune' : '', r.poids ? r.poids + ' kg' : '', r.poste ? 'poste ' + r.poste : '', r.bague ? 'bague ' + r.bague : '', r.dist ? r.dist + ' m' : '', r.tireur ? 'tireur ' + r.tireur : ''].filter(Boolean).join(' · ');
V2.vxDispo = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition || (window.MediaRecorder && navigator.mediaDevices));
V2.vxIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="22"/></svg>';
// la feuille d'écoute : texte modifiable, puis « Remplir »
V2.vxOuvrir = (especes, appliquer) => {
  V2._vx = { especes, appliquer }; const ok = V2.vxDispo();
  const d = V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b class="font-display" style="flex:1;font-size:18px;color:#13251e">Dire le prélèvement</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="V2.vxStop();document.getElementById('ocr-f').remove()">✕</button></div>
    <div style="font-size:12.5px;color:#4B5B54;margin-bottom:8px">Par exemple : « Sanglier mâle, 80 kilos, poste 12, bague 1042, à 40 mètres ».${ok ? '' : '<br><b>Touche la case, puis le micro du clavier pour dicter.</b>'}</div>
    ${ok ? `<button type="button" id="vx-mic" class="vx-mic" onclick="V2.vxEcoute()" aria-label="Parler">${V2.vxIco}<span>Toucher pour parler</span></button>` : ''}
    <textarea id="vx-txt" class="in text-base" rows="2" style="margin-top:8px" placeholder="Ce que tu as dit apparaît ici" oninput="V2.vxMaj()"></textarea>
    <div id="vx-res" style="font-size:13px;font-weight:700;color:#153b2e;min-height:20px;margin:8px 2px"></div>
    <button type="button" class="btn w-full py-3 text-base" onclick="V2.vxRemplir()">Remplir le formulaire</button>`);
  if (ok) setTimeout(V2.vxEcoute, 250); else setTimeout(() => { const x = document.getElementById('vx-txt'); if (x) x.focus(); }, 200);
  return d;
};
V2.vxMaj = () => { const x = document.getElementById('vx-txt'), r = document.getElementById('vx-res'); if (!x || !r) return; const a = V2.vxAnalyse(x.value, V2._vx && V2._vx.especes); const t = V2.vxResume(a); r.textContent = t ? 'Compris : ' + t : (x.value.trim() ? 'Je n’ai pas reconnu d’espèce, de poids ou de poste.' : ''); };
V2.vxStop = () => { try { V2._vxRec && V2._vxRec.abort(); } catch (e) {} V2._vxRec = null; const b = document.getElementById('vx-mic'); if (b) b.classList.remove('on'); };
V2.vxEcoute = () => {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return; V2.vxStop();
  const rec = new R(); V2._vxRec = rec; rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
  const b = document.getElementById('vx-mic'), x = document.getElementById('vx-txt'); if (b) { b.classList.add('on'); b.querySelector('span').textContent = 'J’écoute…'; }
  const base = x ? x.value.trim() : '';
  rec.onresult = ev => { let s = ''; for (let i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; if (x) { x.value = (base ? base + ' ' : '') + s; V2.vxMaj(); } };
  rec.onerror = ev => { const e = String(ev && ev.error || ''); if (b) { b.classList.remove('on'); b.querySelector('span').textContent = 'Toucher pour parler'; }
    if (/not-allowed|service-not-allowed/.test(e)) { const m = document.getElementById('vx-res'); if (m) m.textContent = 'Le micro n’est pas autorisé pour l’appli. Utilise le micro du clavier dans la case ci-dessus.'; if (x) x.focus(); }
    else if (/network/.test(e)) { const m = document.getElementById('vx-res'); if (m) m.textContent = 'Pas de réseau pour la reconnaissance : utilise le micro du clavier dans la case.'; if (x) x.focus(); } };
  rec.onend = () => { if (b) { b.classList.remove('on'); b.querySelector('span').textContent = 'Toucher pour parler'; } V2._vxRec = null; };
  try { rec.start(); } catch (e) { if (x) x.focus(); }
};
V2.vxRemplir = () => { const x = document.getElementById('vx-txt'); const a = V2.vxAnalyse(x ? x.value : '', V2._vx && V2._vx.especes); if (!V2.vxResume(a)) return alert('Je n’ai rien reconnu. Redis par exemple : « Sanglier mâle 80 kilos poste 12 ».'); V2.vxStop(); const f = document.getElementById('ocr-f'); if (f) f.remove(); try { V2._vx.appliquer(a); V2.toast && V2.toast('✓ Rempli : ' + V2.vxResume(a) + ' — vérifie puis enregistre'); } catch (e) {} };
// --- déclaration de tir (battue)
V2.vxBattue = prefix => {
  const sel = document.getElementById(prefix + 'sp'); const sps = sel ? [...sel.options].map(o => o.value) : [];
  V2.vxOuvrir(sps.concat(['Chevreuil']), a => {
    let sp = a.sp; if (sp === 'Chevreuil') sp = a.sexe === 'femelle' ? 'Chevrette' : a.sexe === 'jeune' ? 'Chevrillard' : 'Brocard'; if (sp === 'Cerf' && a.sexe === 'femelle' && sps.includes('Biche')) sp = 'Biche'; if (sp === 'Cerf' && a.sexe === 'jeune' && sps.includes('Faon')) sp = 'Faon';
    if (sp && sel && sps.includes(sp)) { sel.value = sp; try { kfSync(prefix); } catch (e) {} }
    const w = document.getElementById(prefix + 'w'); if (w && a.poids) w.value = a.poids;
    const br = document.getElementById(prefix + 'br'); if (br && a.bague) br.value = a.bague;
    const ps = document.getElementById(prefix + 'p'); if (ps && a.poste && !ps.disabled) { const o = [...ps.options].find(o => { const p = (s.postes || []).find(x => String(x.id) === o.value); return p && V2.vxNorm(String(p.numero || p.nom || '')).replace(/^poste\s*/, '') === a.poste; }); if (o) { ps.value = o.value; ps.dispatchEvent(new Event('change', { bubbles: true })); } }
    const hs = document.getElementById(prefix + 'h'); if (hs && a.tireur && !hs.disabled) { const o = [...hs.options].find(o => o.value && V2.vxNorm(o.textContent).split(/\s+/).includes(a.tireur)); if (o) { hs.value = o.value; hs.dispatchEvent(new Event('change', { bubbles: true })); } }
  });
};
// --- Carnet d'Or
V2.vxCarnet = () => {
  V2.vxOuvrir(V2.apSp.filter(x => x !== 'Autre'), a => {
    const A = V2.ap, x = A.draft; if (!x) return; x.prise = true; if (!x.prises || !x.prises.length) x.prises = [V2.apAnimal()]; const i = Math.min(x.act || 0, x.prises.length - 1), an = { ...x.prises[i] };
    if (a.sp) an.sp = a.sp; const cats = V2.apCat[an.sp] || [];
    if (a.sexe && cats.length) { const c = a.sexe === 'male' ? cats[0] : a.sexe === 'femelle' ? cats[1] : cats[2]; if (c) an.sexe = c; }
    if (a.poids) an.poids = a.poids; if (a.dist) an.dist = a.dist; if (a.bague) an.bracelet = a.bague;
    if (a.poste) x.note = ((x.note || '') + (x.note ? ' · ' : '') + 'Poste ' + a.poste).slice(0, 500);
    x.prises[i] = an; V2.apRedraw ? V2.apRedraw() : V2.apDraw();
  });
};
// boutons micro posés dans les formulaires
V2.vxBoutons = () => {
  try {
    document.querySelectorAll('form[onsubmit^="submitKillForm"]').forEach(f => { if (f.querySelector('.vx-btn')) return; const m = (f.getAttribute('onsubmit') || '').match(/submitKillForm\(event,'([^']*)'\)/); const p = m ? m[1] : ''; const b = document.createElement('button'); b.type = 'button'; b.className = 'vx-btn'; b.innerHTML = V2.vxIco + '<span>Dire le prélèvement</span>'; b.onclick = () => V2.vxBattue(p); f.insertBefore(b, f.firstChild); });
    const box = document.getElementById('ap-box'); if (box && V2.ap && V2.ap.view === 'form' && !box.querySelector('.vx-btn')) { const an = box.querySelector('[data-an="bracelet"]'); if (an) { const b = document.createElement('button'); b.type = 'button'; b.className = 'vx-btn'; b.innerHTML = V2.vxIco + '<span>Dire le prélèvement</span>'; b.onclick = V2.vxCarnet; const h = box.firstElementChild; if (h && h.nextSibling) box.insertBefore(b, h.nextSibling); else box.appendChild(b); } }
  } catch (e) {}
};
new MutationObserver(ms => { if (V2._vxT) return; if (!ms.some(m => m.addedNodes && m.addedNodes.length)) return; V2._vxT = requestAnimationFrame(() => { V2._vxT = 0; V2.vxBoutons(); }); }).observe(document.body, { childList: true, subtree: true });

// ===================== v403 : vue réalité augmentée au poste =====================
// La caméra montre le paysage ; par-dessus : horizon qui suit l'inclinaison, règle de cap, postes occupés (photo + nom),
// habitations, routes et local de chasse avec leur distance, bandes rouges des angles interdits (règle des 30°).
V2.bsIncl = e => { if (typeof e.beta === 'number') V2.bs.beta = V2.bs.beta == null ? e.beta : V2.bs.beta + (e.beta - V2.bs.beta) * .3; };
(() => {
  const o0 = V2.bsOpen, c0 = V2.bsClose;
  V2.bsOpen = async (mode) => { if (mode) V2.bs.mode = mode; const r = await o0(); try { window.addEventListener('deviceorientation', V2.bsIncl, true); } catch (e) {} if (mode === 'cam' && V2.bs.mode !== 'cam') V2.bsMode('cam'); return r; };
  V2.bsClose = () => { try { window.removeEventListener('deviceorientation', V2.bsIncl, true); } catch (e) {} return c0(); };
})();
V2.BS_ICO = {
  poste: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  maison: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  route: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3L5 21M16 3l3 18M12 4v3M12 11v3M12 18v2"/></svg>'
};
V2.bsDistTxt = d => d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m';
V2.bsAr = (cibles, cap) => {
  const ar = document.getElementById('bs-ar'); if (!ar) return; const W = ar.clientWidth || innerWidth, H = ar.clientHeight || innerHeight, esc = V2.esc;
  const FOV = W > H ? 66 : 50, VFOV = W > H ? 40 : 66; // champ de vue moyen d'un appareil photo de téléphone
  if (cap == null) { ar.innerHTML = '<div class="ar-msg">Tourne doucement le téléphone… la boussole cherche le nord.</div>'; return; }
  const beta = V2.bs.beta == null ? 90 : V2.bs.beta, hz = H / 2 + (beta - 90) / VFOV * H; // ligne d'horizon
  let h = '';
  // bandes rouges des angles interdits
  cibles.forEach(c => { const e = V2.geo.ecart(c.cap, cap); if (Math.abs(e) > FOV / 2 + V2.ANGLE) return; const x1 = W / 2 + (e - V2.ANGLE) / FOV * W, x2 = W / 2 + (e + V2.ANGLE) / FOV * W; h += `<div class="bs-band" style="left:${Math.max(0, x1)}px;width:${Math.max(0, Math.min(W, x2) - Math.max(0, x1))}px"></div>`; });
  // horizon
  if (hz > -20 && hz < H + 20) h += `<div class="ar-hz" style="top:${hz}px"></div>`;
  // règle de cap
  let reg = ''; for (let a = Math.ceil((cap - FOV / 2) / 5) * 5; a <= cap + FOV / 2; a += 5) { const x = W / 2 + V2.geo.ecart(a, cap) / FOV * W, aa = (a % 360 + 360) % 360, card = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' }[aa]; reg += `<span class="ar-tick${aa % 15 ? '' : ' g'}" style="left:${x}px">${card ? `<b${aa === 0 ? ' class="n"' : ''}>${card}</b>` : (aa % 15 ? '' : aa)}</span>`; }
  h += `<div class="ar-regle">${reg}<i class="ar-cap">${Math.round(cap)}°</i></div>`;
  // étiquettes, les plus proches devant ; empilées pour ne pas se chevaucher
  const vis = cibles.map(c => ({ ...c, e: V2.geo.ecart(c.cap, cap) })).filter(c => Math.abs(c.e) <= FOV / 2 + 3).sort((a, b) => b.d - a.d), pris = [];
  vis.forEach(c => {
    const x0 = W / 2 + c.e / FOV * W, x = Math.max(86, Math.min(W - 86, x0)); let y = hz - 46 - Math.max(0, 60 - c.d / 20); // plus c'est loin, plus c'est près de l'horizon
    while (pris.some(p => Math.abs(p[0] - x) < 120 && Math.abs(p[1] - y) < 40)) y -= 42; pris.push([x, y]);
    const dans = Math.abs(c.e) < V2.ANGLE, av = c.k === 'poste' && c.hid && V2.pfAv ? V2.pfAv(c.hid, 26, c.qui) : '';
    h += `<div class="ar-tag ${c.k}${dans ? ' dans' : ''}" style="left:${x}px;top:${y}px"><span class="ar-i">${av || V2.BS_ICO[c.k] || ''}</span><span class="ar-t"><b>${esc(c.k === 'poste' && c.qui ? c.qui : c.nom)}</b><small>${esc(c.k === 'poste' && c.qui ? c.nom + ' · ' : '')}${V2.bsDistTxt(c.d)}</small></span><i class="ar-pied" style="height:${Math.max(8, hz - y - 30)}px;margin-left:${Math.round(x0 - x)}px"></i></div>`;
  });
  // ce qui est hors du champ : petites flèches sur les côtés
  const g = cibles.filter(c => V2.geo.ecart(c.cap, cap) < -FOV / 2 - 3).length, d = cibles.filter(c => V2.geo.ecart(c.cap, cap) > FOV / 2 + 3).length;
  if (g) h += `<div class="ar-cote g">‹ ${g}</div>`; if (d) h += `<div class="ar-cote d">${d} ›</div>`;
  h += '<div class="bs-mire"></div>';
  if (V2.bs.acc && V2.bs.acc > 40) h += `<div class="ar-msg bas">GPS peu précis (± ${V2.bs.acc} m) : distances approximatives.</div>`;
  ar.innerHTML = h;
};
// accès direct à la vue caméra
V2.arOuvrir = () => V2.bsOpen('cam');
// petit bouton en relief « vue caméra », à côté de la boussole (accueil chasseur et chef)
(() => { const i0 = V2.bsIco; V2.bsIco = () => `<span class="bs-duo">${i0()}<button type="button" class="bs-ico ar-ico" onclick="V2.arOuvrir()" aria-label="Vue caméra au poste (réalité augmentée)" title="Vue caméra au poste"><span class="bs-ico-f"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#153b2e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V6a2 2 0 0 1 2-2h2M17 4h2a2 2 0 0 1 2 2v2M21 16v2a2 2 0 0 1-2 2h-2M7 20H5a2 2 0 0 1-2-2v-2"/><path d="M12 7l-3.5 6h7z" fill="#dc2626" stroke="#dc2626"/><circle cx="12" cy="16.5" r="1.2" fill="#153b2e"/></svg></span></button></span>`; })();


// v404 : « Dessiner la zone sur la carte » depuis la liste des zones : ouvre le tracé guidé, nom et couleur déjà remplis
V2.zoneDessiner = (nom, col) => {
  try { if (typeof subTabs !== 'undefined') subTabs.territoire = 'map'; go('territoire'); } catch (e) {}
  setTimeout(() => { try { activateMapTool('zone'); const n = document.getElementById('mt-z-nom'), c = document.getElementById('mt-z-col'); if (n) n.value = nom || ''; if (c && col) { if (![...c.options].some(o => o.value === col)) c.add(new Option('Couleur choisie', col)); c.value = col; } V2.zdBar && V2.zdBar(); } catch (e) {} }, 250);
};

// v405 : chez le chef, « Postes & Zones » s'ouvre depuis la Carte (l'onglet du bas laisse la place au Chat)
(() => { try { const s0 = setSubTab; setSubTab = function (section, sub) { try { if (section === 'territoire' && sub === 'posts' && isChiefAuthenticated() && typeof ChiefConsole !== 'undefined') { ChiefConsole.setTab('zones'); return; } } catch (e) {} return s0.apply(this, arguments); }; } catch (e) {} })();

// ===================== v406 : La Cabane — la messagerie de l'équipe =====================
// Discussions : « Toute l'équipe » (cabane/m, cabane/ph, cabane/re, comme en v405), groupes et messages privés
// (cabane/c/<id> = { type:'groupe'|'prive', nom, membres:{clé:true}, noms:{clé:nom}, cree:{a,n,t}, der:{n,txt,t} } ;
// messages cabane/cm/<id>/<msg>, photos cabane/cph/<id>/<msg>, réactions cabane/cre/<id>/<msg>/<clé>).
// Sondages : un message avec sond:{q, o:[…], fin} ; votes cabane/vo/<id>/<msg>/<clé> = n° de réponse.
// En ligne : cabane/enligne/<clé> = heure, tenue à jour quand l'appli est ouverte, effacée à la fermeture.
V2.CAB = { conv: {}, msgs: { equipe: {} }, re: {}, vo: {}, ph: {}, ecoute: {}, on: false, vue: 'accueil', rep: null, envoi: [], enligne: {} };
V2.CAB_REAC = ['👍', '❤️', '😂', '😮', '🔥', '🐗'];
V2.CAB_EQ = 'equipe';
V2.cabMoi = () => { const m = V2.moi(); return m ? { k: V2.cleFb(m.id), n: hn(m), id: m.id } : null; };
V2.cabP = (cid, q) => cid === V2.CAB_EQ ? ({ m: 'cabane/m', ph: 'cabane/ph', re: 'cabane/re', vo: 'cabane/vo/equipe' })[q] : ({ m: 'cabane/cm/', ph: 'cabane/cph/', re: 'cabane/cre/', vo: 'cabane/vo/' })[q] + cid;
V2.cabH = k => (s.hunters || []).find(h => h && V2.cleFb(h.id) === k);
// a l'appli = s'est déjà connecté au moins une fois (relevé de dernière connexion)
V2.cabAppli = h => !!(h && V2.seenTs && V2.seenTs(h.id));
V2.cabEnLigne = k => { const t = Number(V2.CAB.enligne[k]) || 0; return Date.now() - t < 150000; };
V2.cabVuTxt = k => { if (V2.cabEnLigne(k)) return 'en ligne'; const h = V2.cabH(k); const ts = h && V2.seenTs ? V2.seenTs(h.id) : 0; if (!ts) return 'n’a pas encore l’appli'; const m = Math.round((Date.now() - ts) / 60000); if (m < 60) return 'vu il y a ' + Math.max(1, m) + ' min'; const hh = Math.round(m / 60); if (hh < 24) return 'vu il y a ' + hh + ' h'; const j = Math.round(hh / 24); return j === 1 ? 'vu hier' : 'vu il y a ' + j + ' j'; };
V2.cabPresence = () => { try { const me = V2.cabMoi(); if (!me || typeof fbRef === 'undefined' || !fbRef) return; const r = fbRef.child('cabane/enligne/' + me.k); if (document.visibilityState === 'visible') { r.set(Date.now()).catch(() => {}); try { if (!V2._cabOd) { V2._cabOd = 1; r.onDisconnect().remove(); } } catch (e) {} } else r.remove().catch(() => {}); } catch (e) {} };
setInterval(V2.cabPresence, 60000); document.addEventListener('visibilitychange', V2.cabPresence);
// ----- non lus -----
V2.cabVuCle = cid => 'acca_cab_vu_' + ROOT_NAME + (cid === V2.CAB_EQ ? '' : '_' + cid);
V2.cabVu = cid => { try { return Number(localStorage.getItem(V2.cabVuCle(cid || V2.CAB_EQ))) || 0; } catch (e) { return 0; } };
V2.cabMarquer = cid => { cid = cid || V2.CAB_EQ; try { const l = Object.values(V2.CAB.msgs[cid] || {}).filter(Boolean); const t = l.length ? Math.max(...l.map(x => Number(x.t) || 0)) : Date.now(); localStorage.setItem(V2.cabVuCle(cid), String(Math.max(t, V2.cabVu(cid)))); } catch (e) {} V2.cabBadge(); };
V2.cabNonLusDe = cid => { const me = V2.cabMoi(), vu = V2.cabVu(cid); return Object.values(V2.CAB.msgs[cid] || {}).filter(x => x && Number(x.t) > vu && (!me || x.a !== me.k)).length; };
V2.cabNonLus = () => V2.cabConvs().reduce((n, [cid]) => n + (V2.cabMuet(cid) ? 0 : V2.cabNonLusDe(cid)), 0);
V2.cabBadge = () => { try { const n = V2.cabPref().badge === false ? 0 : V2.cabNonLus(); document.querySelectorAll('#nav button[onclick="go(\'chat\')"]').forEach(b => { let i = b.querySelector('.cab-bd'); if (!n) { if (i) i.remove(); return; } if (!i) { i = document.createElement('i'); i.className = 'cab-bd'; b.appendChild(i); } i.textContent = n > 9 ? '9+' : String(n); }); try { if (navigator.setAppBadge) { n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } } catch (e) {} } catch (e) {} };
// ----- écoute de la base -----
V2.cabEcoute = () => {
  if (V2.CAB.on || typeof fbRef === 'undefined' || !fbRef || !V2.moi()) return; V2.CAB.on = true; const me = V2.cabMoi();
  V2.cabEcouteConv(V2.CAB_EQ);
  fbRef.child('cabane/c').on('value', x => { const v = x.val() || {}; V2.CAB.conv = {}; Object.entries(v).forEach(([cid, c]) => { if (c && c.membres && c.membres[me.k]) { V2.CAB.conv[cid] = c; V2.cabEcouteConv(cid); } }); V2.cabMaj(); V2.cabBadge(); }, () => { V2.CAB.on = false; });
  fbRef.child('cabane/enligne').on('value', x => { V2.CAB.enligne = x.val() || {}; V2.cabMaj(); }, () => {});
  V2.cabPresence();
};
setTimeout(V2.cabEcoute, 2500); setInterval(() => { V2.cabEcoute(); V2.cabBadge(); }, 5000);
V2.cabMaj = () => { clearTimeout(V2._cabT); V2._cabT = setTimeout(() => { if (typeof tab !== 'undefined' && tab === 'chat') V2.cabRendu(); }, 120); };
// ----- discussions -----
V2.cabConvs = () => { const l = [[V2.CAB_EQ, { type: 'equipe' }]].concat(Object.entries(V2.CAB.conv)); return l.map(([cid, c]) => { const ms = Object.values(V2.CAB.msgs[cid] || {}).filter(Boolean); const der = ms.sort((a, b) => b.t - a.t)[0]; return [cid, c, der]; }).sort((a, b) => (a[0] === V2.CAB_EQ ? -1 : b[0] === V2.CAB_EQ ? 1 : ((b[2] && b[2].t) || (b[1].cree && b[1].cree.t) || 0) - ((a[2] && a[2].t) || (a[1].cree && a[1].cree.t) || 0))); };
V2.cabAutre = c => { const me = V2.cabMoi(); return Object.keys((c && c.membres) || {}).find(k => k !== (me && me.k)) || ''; };
V2.cabNom = cid => { if (cid === V2.CAB_EQ) return 'Toute l’équipe'; const c = V2.CAB.conv[cid] || V2.CAB._brouillon; if (!c) return 'Discussion'; if (c.type === 'prive') { const k = V2.cabAutre(c), h = V2.cabH(k); return h ? hn(h) : ((c.noms || {})[k] || 'Message privé'); } return c.nom || 'Groupe'; };
V2.cabMembres = cid => { if (cid === V2.CAB_EQ) return (s.hunters || []).filter(h => h && h.id).map(h => V2.cleFb(h.id)); const c = V2.CAB.conv[cid] || V2.CAB._brouillon; return Object.keys((c && c.membres) || {}); };
V2.cabAvConv = (cid, t) => { const e = V2.esc; if (cid === V2.CAB_EQ) return (typeof IS_MOSSET_ROOT !== 'undefined' && IS_MOSSET_ROOT) ? `<span class="cab-ca eq" style="width:${t}px;height:${t}px"><img src="images/blason-mosset.webp" alt=""></span>` : `<span class="cab-ca gr" style="width:${t}px;height:${t}px"><svg width="${Math.round(t * .5)}" height="${Math.round(t * .5)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg></span>`; const c = V2.CAB.conv[cid] || V2.CAB._brouillon || {}; if (c.type === 'prive') { const k = V2.cabAutre(c); return `<span class="cab-ca" style="width:${t}px;height:${t}px">${V2.pfAv ? V2.pfAv((V2.cabH(k) || {}).id || k, t, V2.cabNom(cid)) : ''}${V2.cabEnLigne(k) ? '<i class="cab-pt"></i>' : ''}</span>`; } return `<span class="cab-ca gr" style="width:${t}px;height:${t}px">${e(V2.pfIni ? V2.pfIni(c.nom || 'G') : 'G')}</span>`; };
V2.cabOuvrir = cid => { V2.CAB.vue = cid; V2.CAB.rep = null; V2.CAB.envoi = []; if (cid !== V2.CAB_EQ && V2.CAB.conv[cid]) V2.cabEcouteConv(cid); V2.cabRendu(true); };
V2.cabRetour = () => { V2.CAB.vue = 'accueil'; V2.CAB._brouillon = null; V2.cabRendu(); };
// ----- liens et vidéos -----
V2.cabUrls = t => (String(t || '').match(/https?:\/\/[^\s<>"']+/gi) || []).slice(0, 3);
V2.cabLien = u => {
  let m, e = V2.esc, dom = ''; try { dom = new URL(u).hostname.replace(/^www\.|^m\./, ''); } catch (x) { return ''; }
  const carte = (ico, t, sub) => `<a class="cab-lien" href="${e(u)}" target="_blank" rel="noopener noreferrer"><span class="cab-li">${ico}</span><span><b>${e(t)}</b><small>${e(sub)}</small></span></a>`;
  if ((m = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/))) return `<div class="cab-video" data-src="https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0"><img src="https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg" alt="" loading="lazy"><button type="button" onclick="event.stopPropagation();V2.cabLire(this)">▶ Lire la vidéo YouTube</button></div>`;
  if ((m = u.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/)) || (m = u.match(/tiktok\.com\/(?:embed\/v2|v)\/(\d+)/))) return `<div class="cab-video tt" data-src="https://www.tiktok.com/embed/v2/${m[1]}"><div class="cab-tt">TikTok</div><button type="button" onclick="event.stopPropagation();V2.cabLire(this)">▶ Lire la vidéo TikTok</button></div>`;
  if (/tiktok\.com/.test(dom)) return carte('♪', 'Vidéo TikTok', 'Ouvrir dans TikTok');
  if (/instagram\.com/.test(dom)) return carte('◎', 'Publication Instagram', 'Ouvrir dans Instagram');
  if (/facebook\.com|fb\.watch/.test(dom)) return carte('f', 'Publication Facebook', 'Ouvrir dans Facebook');
  return carte('↗', dom, 'Ouvrir le lien');
};
V2.cabLire = b => { const d = b.closest('.cab-video'); if (!d) return; const src = d.getAttribute('data-src'); d.innerHTML = `<iframe src="${V2.esc(src)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy" title="Vidéo"></iframe>`; d.classList.add('joue'); };
V2.cabTexte = t => V2.esc(t).replace(/https?:\/\/[^\s<>"']+/gi, u => `<a href="${u}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">${u.length > 42 ? u.slice(0, 40) + '…' : u}</a>`).replace(/\n/g, '<br>');
V2.cabQuand = t => { const d = new Date(t), n = new Date(), h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); if (d.toDateString() === n.toDateString()) return h; const hier = new Date(n); hier.setDate(n.getDate() - 1); if (d.toDateString() === hier.toDateString()) return 'hier'; return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
V2.cabJour = t => { const d = new Date(t), n = new Date(); if (d.toDateString() === n.toDateString()) return 'Aujourd’hui'; const h = new Date(n); h.setDate(n.getDate() - 1); if (d.toDateString() === h.toDateString()) return 'Hier'; return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
// ----- photos -----
V2._cabPhOk = {}; V2._cabPhAtt = {};
V2.cabPhotos = (cid, id, x) => { if (!x || !x.nph) return ''; const l = V2.CAB.ph[id]; if (!l) { if (!V2.cabPref().phAuto && !V2._cabPhOk[id]) return `<button type="button" class="cab-phbt" onclick="event.stopPropagation();V2._cabPhOk['${V2.esc(id)}']=1;V2.cabChargerPh('${V2.esc(cid)}','${V2.esc(id)}')">📷 ${x.nph} photo${x.nph > 1 ? 's' : ''} · toucher pour afficher</button>`; V2.cabChargerPh(cid, id); return `<div class="cab-phs n${Math.min(4, x.nph)}">${Array.from({ length: Math.min(4, x.nph) }, () => '<span class="cab-ph att"></span>').join('')}</div>`; } return `<div class="cab-phs n${Math.min(4, l.length)}">${l.slice(0, 4).map((d, i) => `<button type="button" class="cab-ph" onclick="event.stopPropagation();V2.cabVoirPh('${V2.esc(id)}',${i})"><img src="${d}" alt="Photo" loading="lazy"></button>`).join('')}</div>`; };
V2.cabChargerPh = (cid, id) => { if (V2._cabPhAtt[id]) return; V2._cabPhAtt[id] = 1; fbRef.child(V2.cabP(cid, 'ph') + '/' + id).once('value').then(x => { const v = x.val(); V2.CAB.ph[id] = (Array.isArray(v) ? v : Object.values(v || {})).filter(d => typeof d === 'string' && /^data:image\//.test(d)); V2.cabMaj(); }).catch(() => { V2._cabPhAtt[id] = 0; }); };
V2.cabVoirPh = (id, i) => { const l = V2.CAB.ph[id] || []; if (!l[i]) return; const d = document.createElement('div'); d.className = 'cab-plein'; d.innerHTML = `<img src="${l[i]}" alt="Photo"><button type="button" aria-label="Fermer">✕</button>`; d.onclick = () => d.remove(); document.body.appendChild(d); };
V2.cabPhChoisir = () => { let i = document.getElementById('cab-fichier'); if (i) i.remove(); i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.id = 'cab-fichier'; i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const fs = [...(i.files || [])].slice(0, 4 - V2.CAB.envoi.length); i.remove(); for (const f of fs) { try { V2.CAB.envoi.push(await V2.cabReduire(f)); } catch (e) { alert('Une photo n’a pas pu être lue.'); } } V2.cabCompo(); }); i.click(); };
V2.cabReduire = async f => { let src, w, h; if (window.createImageBitmap) { try { src = await createImageBitmap(f); w = src.width; h = src.height; } catch (e) {} } if (!src) { const u = URL.createObjectURL(f); src = await new Promise((ok, ko) => { const x = new Image(); x.onload = () => ok(x); x.onerror = ko; x.src = u; }); w = src.naturalWidth; h = src.naturalHeight; } const k = Math.min(1, 900 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); let q = .72, d = c.toDataURL('image/jpeg', q); while (d.length > 140000 && q > .4) { q -= .1; d = c.toDataURL('image/jpeg', q); } return d; };
// ----- réactions, menu d'un message -----
V2.cabReacHtml = (cid, id) => { const r = (V2.CAB.re[cid] || {})[id] || {}, me = V2.cabMoi(), cpt = {}; Object.values(r).forEach(v => { if (v) cpt[v] = (cpt[v] || 0) + 1; }); const l = Object.entries(cpt); if (!l.length) return ''; return `<div class="cab-rs">${l.map(([e, n]) => `<button type="button" class="${me && r[me.k] === e ? 'moi' : ''}" onclick="V2.cabReagir('${V2.esc(cid)}','${V2.esc(id)}','${e}')">${e} ${n}</button>`).join('')}</div>`; };
V2.cabReagir = (cid, id, e) => { const me = V2.cabMoi(); if (!me) return; const cur = ((V2.CAB.re[cid] || {})[id] || {})[me.k]; const ref = fbRef.child(V2.cabP(cid, 're') + '/' + id + '/' + me.k); (cur === e ? ref.remove() : ref.set(e)).catch(() => {}); const m = document.getElementById('cab-menu'); if (m) m.remove(); };
V2.cabMenu = (cid, id) => {
  const x = (V2.CAB.msgs[cid] || {})[id], me = V2.cabMoi(); if (!x || !me) return; const moi = x.a === me.k, chef = V2.estChef && V2.estChef(), q = `'${V2.esc(cid)}','${V2.esc(id)}'`;
  let d = document.getElementById('cab-menu'); if (d) d.remove(); d = document.createElement('div'); d.id = 'cab-menu';
  d.innerHTML = `<div class="cab-mn" role="dialog" aria-label="Message"><div class="cab-mr">${V2.CAB_REAC.map(e => `<button type="button" onclick="V2.cabReagir(${q},'${e}')" aria-label="Réagir ${e}">${e}</button>`).join('')}</div>
    <button type="button" class="cab-mi" onclick="V2.cabRepondre(${q})">↩ Répondre</button>
    ${x.txt ? `<button type="button" class="cab-mi" onclick="V2.cabCopier(${q})">⧉ Copier le texte</button>` : ''}
    ${x.sond && moi && !x.sond.fin ? `<button type="button" class="cab-mi" onclick="V2.cabSondFin(${q})">🔒 Clore le sondage</button>` : ''}
    ${!moi && cid === V2.CAB_EQ ? `<button type="button" class="cab-mi" onclick="document.getElementById('cab-menu').remove();V2.cabPrive('${V2.esc(x.a)}')">✉ Écrire en privé à ${V2.esc(String(x.n || '').split(' ')[0])}</button>` : ''}
    ${moi || chef ? `<button type="button" class="cab-mi rouge" onclick="V2.cabSuppr(${q})">🗑 ${moi ? 'Supprimer mon message' : 'Supprimer (chef)'}</button>` : ''}
    <button type="button" class="cab-mi" onclick="document.getElementById('cab-menu').remove()">Fermer</button></div>`;
  d.onclick = ev => { if (ev.target === d) d.remove(); }; document.body.appendChild(d);
};
V2.cabCopier = (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id]; try { navigator.clipboard.writeText(x.txt || ''); V2.toast && V2.toast('Texte copié'); } catch (e) {} const m = document.getElementById('cab-menu'); if (m) m.remove(); };
V2.cabSuppr = (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id], me = V2.cabMoi(); if (!x || !me) return; if (!confirm(x.a === me.k ? 'Supprimer ton message pour tout le monde ?' : 'Supprimer ce message de ' + x.n + ' pour tout le monde ?')) return; ['m', 'ph', 're', 'vo'].forEach(p => fbRef.child(V2.cabP(cid, p) + '/' + id).remove().catch(() => {})); const m = document.getElementById('cab-menu'); if (m) m.remove(); };
V2.cabRepondre = (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id]; if (!x) return; V2.CAB.rep = { id, a: x.a, n: x.n, txt: (x.txt || (x.sond ? '📊 ' + x.sond.q : x.nph ? '📷 Photo' : x.vid ? '🎬 Vidéo' : x.doc ? '📄 ' + (x.doc.nom || 'Document') : '')).slice(0, 80) }; const m = document.getElementById('cab-menu'); if (m) m.remove(); V2.cabCompo(); setTimeout(() => { const t = document.getElementById('cab-txt'); if (t) t.focus(); }, 50); };
// ----- sondages -----
V2.cabSondHtml = (cid, id, x) => {
  const sd = x.sond, e = V2.esc, me = V2.cabMoi(), vo = ((V2.CAB.vo[cid] || {})[id]) || {}, mien = me ? vo[me.k] : undefined, tot = Object.keys(vo).length, ouvert = !!(V2._cabSondVoir || {})[id];
  const par = sd.o.map((_, i) => Object.entries(vo).filter(([, v]) => Number(v) === i).map(([k]) => k));
  return `<div class="cab-sd" onclick="event.stopPropagation()"><div class="cab-sdq">📊 ${e(sd.q)}</div>${sd.o.map((o, i) => { const n = par[i].length, pc = tot ? Math.round(n * 100 / tot) : 0; return `<button type="button" class="cab-so${Number(mien) === i ? ' moi' : ''}" ${sd.fin ? 'disabled' : ''} onclick="V2.cabVoter('${e(cid)}','${e(id)}',${i})"><span class="cab-sob" style="width:${pc}%"></span><span class="cab-sot">${Number(mien) === i ? '✓ ' : ''}${e(o)}</span><b>${n}</b></button>`; }).join('')}
    <div class="cab-sdp">${tot} réponse${tot > 1 ? 's' : ''}${sd.fin ? ' · sondage clos' : ''} · <button type="button" onclick="V2._cabSondVoir=V2._cabSondVoir||{};V2._cabSondVoir['${e(id)}']=${!ouvert};V2.cabRendu()">${ouvert ? 'masquer' : 'voir qui a répondu'}</button></div>
    ${ouvert ? `<div class="cab-sdq2">${sd.o.map((o, i) => `<div><b>${e(o)}</b> ${par[i].length ? par[i].map(k => e(((V2.cabH(k) && hn(V2.cabH(k))) || k))).join(', ') : '—'}</div>`).join('')}${(() => { const sans = V2.cabMembres(cid).filter(k => vo[k] === undefined && V2.cabAppli(V2.cabH(k))); return sans.length ? `<div><b>Pas encore répondu</b> ${sans.map(k => e(hn(V2.cabH(k)))).join(', ')}</div>` : ''; })()}</div>` : ''}</div>`;
};
V2.cabVoter = (cid, id, i) => { const me = V2.cabMoi(); if (!me) return; const ref = fbRef.child(V2.cabP(cid, 'vo') + '/' + id + '/' + me.k), cur = (((V2.CAB.vo[cid] || {})[id]) || {})[me.k]; (Number(cur) === i ? ref.remove() : ref.set(i)).catch(() => {}); };
V2.cabSondFin = (cid, id) => { fbRef.child(V2.cabP(cid, 'm') + '/' + id + '/sond/fin').set(true).catch(() => {}); const m = document.getElementById('cab-menu'); if (m) m.remove(); };
V2.cabSondCreer = () => {
  const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Nouveau sondage</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    <label for="sd-q" style="font-size:12px;font-weight:800;color:#4B5B54">Question</label><input id="sd-q" class="in text-base" maxlength="120" placeholder="Ex. Qui vient dimanche ?" style="margin-bottom:8px">
    <div style="display:flex;gap:6px;margin-bottom:8px"><button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabSondModele()">Modèle « Je viens »</button><button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabSondAjout()">+ Une réponse</button></div>
    <div id="sd-o"></div>
    <button type="button" class="btn w-full py-3 text-base" style="margin-top:10px" onclick="V2.cabSondEnvoyer()">Envoyer le sondage</button>`;
  V2.ocrFeuille(html); V2.cabSondModele();
};
V2.cabSondModele = () => { const z = document.getElementById('sd-o'); if (!z) return; const q = document.getElementById('sd-q'); if (q && !q.value) q.value = 'Qui vient à la prochaine chasse ?'; z.innerHTML = ''; ['Je viens', 'Peut-être', 'Je ne viens pas'].forEach(v => V2.cabSondAjout(v)); };
V2.cabSondAjout = v => { const z = document.getElementById('sd-o'); if (!z || z.children.length >= 6) return; const d = document.createElement('div'); d.className = 'cab-sdl'; d.innerHTML = `<input class="in text-base" maxlength="60" placeholder="Réponse ${z.children.length + 1}" value="${V2.esc(v || '')}"><button type="button" aria-label="Retirer cette réponse" onclick="this.parentElement.remove()">✕</button>`; z.appendChild(d); };
V2.cabSondEnvoyer = () => { const q = (document.getElementById('sd-q') || {}).value || '', o = [...document.querySelectorAll('#sd-o input')].map(i => i.value.trim()).filter(Boolean).slice(0, 6); if (!q.trim()) return alert('Écris la question.'); if (o.length < 2) return alert('Il faut au moins 2 réponses.'); const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabEnvoyer({ sond: { q: q.trim().slice(0, 120), o } }); };
// ----- groupes et privés -----
V2.cabChoixChasseurs = (deja, titre, bouton, fin) => {
  const me = V2.cabMoi(), e = V2.esc, l = (s.hunters || []).filter(h => h && h.id && V2.cleFb(h.id) !== me.k && !(deja || []).includes(V2.cleFb(h.id))).sort((a, b) => hn(a).localeCompare(hn(b)));
  const ok = l.filter(V2.cabAppli), sans = l.filter(h => !V2.cabAppli(h));
  V2._cabFin = fin;
  const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">${e(titre)}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    ${bouton === 'groupe' ? '<label for="cab-gnom" style="font-size:12px;font-weight:800;color:#4B5B54">Nom du groupe</label><input id="cab-gnom" class="in text-base" maxlength="40" placeholder="Ex. Les traqueurs, Famille Jacoby…" style="margin-bottom:8px">' : ''}
    <input class="in text-sm" placeholder="Chercher un chasseur" style="margin-bottom:6px" oninput="const q=this.value.toLowerCase();document.querySelectorAll('#ocr-f [data-cn]').forEach(x=>x.style.display=x.getAttribute('data-cn').includes(q)?'':'none')">
    ${ok.length ? ok.map(h => { const k = V2.cleFb(h.id); return `<label data-cn="${e(hn(h).toLowerCase())}" class="cab-ch">${bouton === 'prive' ? '' : `<input type="checkbox" value="${e(k)}">`}<span class="cab-ca" style="width:38px;height:38px">${V2.pfAv ? V2.pfAv(h.id, 38, hn(h)) : ''}${V2.cabEnLigne(k) ? '<i class="cab-pt"></i>' : ''}</span><span style="flex:1;min-width:0"><b>${e(hn(h))}</b><small>${e(V2.cabVuTxt(k))}</small></span>${bouton === 'prive' ? `<button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="document.getElementById('ocr-f').remove();V2.cabPrive('${e(k)}')">Écrire</button>` : ''}</label>`; }).join('') : '<div style="font-size:13px;color:#4B5B54;padding:8px 0">Personne d’autre n’a encore l’appli.</div>'}
    ${sans.length ? `<div class="cab-sec">N’ont pas encore l’appli (${sans.length})</div><div style="font-size:12.5px;color:#4B5B54;line-height:1.5">${sans.map(h => e(hn(h))).join(' · ')}</div><div style="font-size:11.5px;color:#4B5B54;margin-top:4px">Ils apparaîtront ici dès leur première connexion.</div>` : ''}
    ${bouton !== 'prive' && ok.length ? `<button type="button" class="btn w-full py-3 text-base" style="margin-top:10px" onclick="V2._cabFin([...document.querySelectorAll('#ocr-f input[type=checkbox]:checked')].map(x=>x.value))">${bouton === 'groupe' ? 'Créer le groupe' : 'Ajouter'}</button>` : ''}`;
  const d = V2.ocrFeuille(html); d.firstElementChild.style.maxHeight = '88dvh'; d.firstElementChild.style.overflowY = 'auto';
};
V2.cabNouveau = () => { const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Nouvelle discussion</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
  <button type="button" class="cab-opt" onclick="V2.cabChoixChasseurs([], 'Nouveau groupe', 'groupe', V2.cabGroupeCreer)"><span class="cab-ca gr" style="width:40px;height:40px">+</span><span><b>Nouveau groupe</b><small>Plusieurs chasseurs, un nom que vous choisissez</small></span></button>
  <button type="button" class="cab-opt" onclick="V2.cabChoixChasseurs([], 'Message privé', 'prive')"><span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">✉</span><span><b>Message privé</b><small>Écrire à un seul chasseur</small></span></button>`; V2.ocrFeuille(html); };
V2.cabGroupeCreer = async ks => {
  const me = V2.cabMoi(), nom = ((document.getElementById('cab-gnom') || {}).value || '').trim().slice(0, 40); if (!nom) return alert('Donne un nom au groupe.'); if (!ks.length) return alert('Coche au moins un chasseur.');
  const cid = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), membres = { [me.k]: true }, noms = { [me.k]: me.n };
  ks.forEach(k => { membres[k] = true; const h = V2.cabH(k); if (h) noms[k] = hn(h); });
  const c = { type: 'groupe', nom, membres, noms, cree: { a: me.k, n: me.n, t: Date.now() } };
  try { await fbRef.child('cabane/c/' + cid).set(c); } catch (e) { return alert('Création impossible pour l’instant (réseau ?).'); }
  const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.CAB.conv[cid] = c; V2.cabEcouteConv(cid); V2.cabOuvrir(cid);
};
V2.cabPriveId = (a, b) => 'p_' + [a, b].sort().join('__').replace(/[^\w]/g, '_').slice(0, 80);
V2.cabPrive = k => { const me = V2.cabMoi(); if (!me || !k || k === me.k) return; const cid = V2.cabPriveId(me.k, k); if (!V2.CAB.conv[cid]) { const h = V2.cabH(k); V2.CAB._brouillon = { type: 'prive', membres: { [me.k]: true, [k]: true }, noms: { [me.k]: me.n, [k]: h ? hn(h) : '' }, cree: { a: me.k, n: me.n, t: Date.now() } }; V2.CAB._brouillonId = cid; } try { if (typeof tab === 'undefined' || tab !== 'chat') go('chat'); } catch (e) {} V2.cabOuvrir(cid); };
V2.cabInfos = cid => {
  const e = V2.esc, me = V2.cabMoi(), c = cid === V2.CAB_EQ ? null : (V2.CAB.conv[cid] || V2.CAB._brouillon), chef = V2.estChef && V2.estChef(), admin = c && c.type === 'groupe' && (chef || (c.cree && c.cree.a === me.k));
  const mb = V2.cabMembres(cid).filter(k => cid !== V2.CAB_EQ || true), avec = mb.filter(k => k === me.k || V2.cabAppli(V2.cabH(k))), sans = mb.filter(k => k !== me.k && !V2.cabAppli(V2.cabH(k)));
  const ligne = k => { const h = V2.cabH(k), n = h ? hn(h) : ((c && c.noms && c.noms[k]) || k); return `<div class="cab-ch"><span class="cab-ca" style="width:38px;height:38px">${V2.pfAv ? V2.pfAv(h ? h.id : k, 38, n) : ''}${V2.cabEnLigne(k) ? '<i class="cab-pt"></i>' : ''}</span><span style="flex:1;min-width:0"><b>${e(n)}${k === me.k ? ' (toi)' : ''}${c && c.cree && c.cree.a === k ? ' · créateur' : ''}</b><small class="${V2.cabEnLigne(k) ? 'vert' : ''}">${k === me.k ? 'en ligne' : e(V2.cabVuTxt(k))}</small></span>${admin && k !== me.k ? `<button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabRetirer('${e(cid)}','${e(k)}')">Retirer</button>` : (k !== me.k && cid !== V2.CAB_EQ && c && c.type === 'groupe') || (cid === V2.CAB_EQ && k !== me.k) ? `<button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="document.getElementById('ocr-f').remove();V2.cabPrive('${e(k)}')">✉</button>` : ''}</div>`; };
  const mu = V2.cabMuet(cid);
  const html = `<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">${V2.cabAvConv(cid, 48)}<div style="flex:1;min-width:0"><b class="font-display" style="font-size:19px;color:#13251e;display:block">${e(V2.cabNom(cid))}</b><small style="color:#4B5B54;font-weight:600">${cid === V2.CAB_EQ ? 'Tous les chasseurs de l’équipe' : c && c.type === 'prive' ? 'Message privé' : mb.length + ' membres'}</small></div><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    ${admin ? `<div style="display:flex;gap:6px;margin-bottom:6px"><input id="cab-ren" class="in text-sm" maxlength="40" value="${e(c.nom || '')}" style="flex:1"><button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabRenommer('${e(cid)}')">Renommer</button></div>` : ''}
    <button type="button" class="cab-opt sw${mu ? ' on' : ''}" role="switch" aria-checked="${mu}" onclick="V2.cabMuetSet('${e(cid)}',${!mu})"><span><b>Couper les notifications</b><small>Pour cette discussion seulement</small></span><span class="cab-sw"></span></button>
    <div class="cab-sec">${cid === V2.CAB_EQ ? 'Ont l’appli' : 'Membres'} (${avec.length})</div>${avec.map(ligne).join('')}
    ${c && c.type === 'groupe' ? `<button type="button" class="btn btn-soft w-full text-sm py-2.5" style="margin-top:4px" onclick="V2.cabChoixChasseurs(${e(JSON.stringify(mb))}, 'Ajouter au groupe', 'ajout', ks => V2.cabAjouter('${e(cid)}', ks))">+ Ajouter des chasseurs</button>` : ''}
    ${sans.length ? `<div class="cab-sec">N’ont pas encore l’appli (${sans.length})</div><div style="font-size:12.5px;color:#4B5B54;line-height:1.5">${sans.map(k => e(hn(V2.cabH(k)) || k)).join(' · ')}</div><div style="font-size:11.5px;color:#4B5B54;margin-top:4px">Ils verront les messages dès leur première connexion.</div>` : ''}
    ${c && c.type === 'groupe' ? `<button type="button" class="cab-mi rouge" style="width:100%;margin-top:12px" onclick="V2.cabQuitter('${e(cid)}')">Quitter le groupe</button>${admin ? `<button type="button" class="cab-mi rouge" style="width:100%;margin-top:6px" onclick="V2.cabSupprConv('${e(cid)}')">Supprimer le groupe pour tous</button>` : ''}` : ''}`;
  const d = V2.ocrFeuille(html); d.firstElementChild.style.maxHeight = '88dvh'; d.firstElementChild.style.overflowY = 'auto';
};
V2.cabRenommer = cid => { const v = ((document.getElementById('cab-ren') || {}).value || '').trim().slice(0, 40); if (!v) return; fbRef.child('cabane/c/' + cid + '/nom').set(v).then(() => { V2.toast && V2.toast('✓ Groupe renommé'); V2.cabInfos(cid); }).catch(() => alert('Impossible pour l’instant (réseau ?).')); };
V2.cabAjouter = (cid, ks) => { if (!ks.length) return; const u = {}; ks.forEach(k => { u['membres/' + k] = true; const h = V2.cabH(k); if (h) u['noms/' + k] = hn(h); }); Promise.all(Object.entries(u).map(([p, v]) => fbRef.child('cabane/c/' + cid + '/' + p).set(v))).then(() => { V2.toast && V2.toast('✓ Ajouté' + (ks.length > 1 ? 's' : '')); const f = document.getElementById('ocr-f'); if (f) f.remove(); }).catch(() => alert('Impossible pour l’instant (réseau ?).')); };
V2.cabRetirer = (cid, k) => { const h = V2.cabH(k); if (!confirm('Retirer ' + (h ? hn(h) : 'ce chasseur') + ' du groupe ?')) return; fbRef.child('cabane/c/' + cid + '/membres/' + k).remove().then(() => V2.cabInfos(cid)).catch(() => {}); };
V2.cabQuitter = cid => { const me = V2.cabMoi(); if (!confirm('Quitter ce groupe ? Tu ne verras plus ses messages.')) return; fbRef.child('cabane/c/' + cid + '/membres/' + me.k).remove().catch(() => {}); delete V2.CAB.conv[cid]; const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabRetour(); };
V2.cabSupprConv = cid => { if (!confirm('Supprimer ce groupe et tous ses messages pour tout le monde ?')) return; ['cabane/c/', 'cabane/cm/', 'cabane/cph/', 'cabane/cre/', 'cabane/vo/'].forEach(p => fbRef.child(p + cid).remove().catch(() => {})); delete V2.CAB.conv[cid]; const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabRetour(); };
// ----- composer et envoi -----
V2.cabCompo = () => { const z = document.getElementById('cab-joint'); if (!z) return; const e = V2.esc, r = V2.CAB.rep; z.innerHTML = (r ? `<div class="cab-repz"><span><b>Réponse à ${e(r.n)}</b>${e(r.txt)}</span><button type="button" onclick="V2.CAB.rep=null;V2.cabCompo()" aria-label="Annuler la réponse">✕</button></div>` : '') + (V2.CAB.envoi.length ? `<div class="cab-envph">${V2.CAB.envoi.map((d, i) => `<span><img src="${d}" alt=""><button type="button" onclick="V2.CAB.envoi.splice(${i},1);V2.cabCompo()" aria-label="Retirer la photo">✕</button></span>`).join('')}</div>` : ''); };
V2.cabPlus = () => { const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Joindre</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
  <button type="button" class="cab-opt" onclick="document.getElementById('ocr-f').remove();V2.cabPhChoisir()"><span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">📷</span><span><b>Photo, vidéo ou PDF</b><small>4 photos · vidéo de 45 s · PDF de 5 Mo</small></span></button>
  <button type="button" class="cab-opt" onclick="document.getElementById('ocr-f').remove();V2.iaRedige((document.getElementById('cab-txt')||{}).value||'','cab-txt')"><span class="cab-ca" style="width:40px;height:40px;background:#FFF3DC;color:#153b2e;font-weight:800">✨</span><span><b>Améliorer mon message</b><small>L’assistant corrige et rend plus clair ce que tu as écrit</small></span></button>
  <button type="button" class="cab-opt" onclick="V2.cabSondCreer()"><span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">📊</span><span><b>Sondage</b><small>Ex. « Qui vient dimanche ? »</small></span></button>`; V2.ocrFeuille(html); };
// ----- affichage -----
V2.cabBulle = (cid, [id, x], prec) => {
  const e = V2.esc, me = V2.cabMoi(), moi = me && x.a === me.k, suite = prec && prec[1].a === x.a && x.t - prec[1].t < 5 * 60000 && new Date(prec[1].t).toDateString() === new Date(x.t).toDateString() && !x.sond && !prec[1].sond;
  const liens = V2.cabUrls(x.txt).map(V2.cabLien).join(''), prive = (V2.CAB.conv[cid] || V2.CAB._brouillon || {}).type === 'prive';
  return `<div class="cab-l ${moi ? 'moi' : ''}${suite ? ' suite' : ''}">${moi || prive ? '' : `<span class="cab-av">${suite ? '' : (V2.pfAv ? V2.pfAv((V2.cabH(x.a) || {}).id || x.a, 34, x.n) : '')}</span>`}
    <div class="cab-b${x.sond ? ' sd' : ''}" onclick="V2.cabMenu('${e(cid)}','${e(id)}')" role="button" tabindex="0" aria-label="Message de ${e(x.n)}">${!moi && !suite && !prive ? `<b class="cab-n">${e(x.n)}</b>` : ''}
      ${x.rep ? `<div class="cab-rep"><b>${e(x.rep.n || '')}</b>${e(x.rep.txt || '')}</div>` : ''}${x.sond ? V2.cabSondHtml(cid, id, x) : ''}${V2.cabPhotos(cid, id, x)}${x.txt ? `<div class="cab-tx">${V2.cabTexte(x.txt)}</div>` : ''}${liens}
      <span class="cab-h">${new Date(x.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span></div>${V2.cabReacHtml(cid, id)}</div>`;
};
V2.CAB_GEAR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
V2.cabAccueilHtml = () => {
  const e = V2.esc, me = V2.cabMoi();
  const lignes = V2.cabConvs().map(([cid, c, der]) => { const n = V2.cabNonLusDe(cid), mu = V2.cabMuet(cid), apercu = der ? ((der.a === me.k ? 'Toi : ' : (c.type === 'prive' ? '' : String(der.n || '').split(' ')[0] + ' : ')) + (der.sond ? '📊 ' + der.sond.q : der.txt || (der.au ? '🎙 Message vocal' : der.nph ? '📷 Photo' : der.vid ? '🎬 Vidéo' : der.doc ? '📄 ' + (der.doc.nom || 'Document') : ''))) : (cid === V2.CAB_EQ ? 'Le chat de toute l’équipe' : 'Pas encore de message');
    return `<button type="button" class="cab-cv${n && !mu ? ' nl' : ''}" onclick="V2.cabOuvrir('${e(cid)}')">${V2.cabAvConv(cid, 50)}<span class="cab-cvt"><span class="cab-cvl"><b>${e(V2.cabNom(cid))}</b><small>${der ? e(V2.cabQuand(der.t)) : ''}</small></span><span class="cab-cvl"><span class="cab-cva">${e(apercu)}</span>${mu ? '<i class="cab-mu" aria-label="Notifications coupées">🔕</i>' : ''}${n ? `<i class="cab-n2${mu ? ' gris' : ''}">${n > 99 ? '99+' : n}</i>` : ''}</span></span></button>`; }).join('');
  const enl = (s.hunters || []).filter(h => h && h.id && V2.cleFb(h.id) !== me.k && V2.cabEnLigne(V2.cleFb(h.id)));
  return `<div class="cab-top"><div style="flex:1;min-width:0"><b class="font-display">La Cabane</b><small>Le chat de l’équipe${V2.cabSourd() ? ' · 🔕 en sourdine' : ''}</small></div><button type="button" class="cab-reg" onclick="V2.cabNouveau()" aria-label="Nouvelle discussion"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" class="cab-reg" onclick="V2.cabReglages()" aria-label="Réglages du chat">${V2.CAB_GEAR}</button></div>
    ${enl.length ? `<div class="cab-enl"><span>En ligne</span>${enl.slice(0, 12).map(h => `<button type="button" onclick="V2.cabPrive('${e(V2.cleFb(h.id))}')" aria-label="Écrire à ${e(hn(h))}"><span class="cab-ca" style="width:44px;height:44px">${V2.pfAv ? V2.pfAv(h.id, 44, hn(h)) : ''}<i class="cab-pt"></i></span><small>${e(String(h.prenom || hn(h)).split(' ')[0])}</small></button>`).join('')}</div>` : ''}
    <div class="cab-liste">${lignes}</div>
    <button type="button" class="cab-fab" onclick="V2.cabNouveau()"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Nouveau groupe ou message privé</button>`;
};
V2.cabConvHtml = cid => {
  const e = V2.esc, l = Object.entries(V2.CAB.msgs[cid] || {}).filter(([, x]) => x && x.t).sort((a, b) => a[1].t - b[1].t).slice(-200), c = V2.CAB.conv[cid] || V2.CAB._brouillon || {};
  let h = '', jour = '';
  l.forEach((m, i) => { const j = new Date(m[1].t).toDateString(); if (j !== jour) { jour = j; h += `<div class="cab-jour"><span>${e(V2.cabJour(m[1].t))}</span></div>`; } h += V2.cabBulle(cid, m, i ? l[i - 1] : null); });
  const mb = V2.cabMembres(cid), enl = mb.filter(k => V2.cabEnLigne(k)).length;
  const sous = cid === V2.CAB_EQ ? (n => `${n} chasseur${n > 1 ? 's ont' : ' a'} l’appli`)(mb.filter(k => V2.cabAppli(V2.cabH(k))).length) + (enl ? ' · ' + enl + ' en ligne' : '') : c.type === 'prive' ? V2.cabVuTxt(V2.cabAutre(c)) : `${mb.length} membres${enl ? ' · ' + enl + ' en ligne' : ''}`;
  return `<div class="cab-top conv"><button type="button" class="cab-back" onclick="V2.cabRetour()" aria-label="Retour aux discussions">‹</button><button type="button" class="cab-tt2" onclick="V2.cabInfos('${e(cid)}')">${V2.cabAvConv(cid, 40)}<span style="min-width:0"><b>${e(V2.cabNom(cid))}</b><small class="${c.type === 'prive' && V2.cabEnLigne(V2.cabAutre(c)) ? 'vert' : ''}">${e(sous)}${V2.cabMuet(cid) ? ' · 🔕' : ''}</small></span></button><button type="button" class="cab-reg" onclick="V2.cabInfos('${e(cid)}')" aria-label="Infos de la discussion">i</button></div>
    <div id="cab-msgs" class="cab-msgs">${h || `<div class="cab-vide"><b>${cid === V2.CAB_EQ ? 'Bienvenue à la cabane' : 'Nouvelle discussion'}</b>${cid === V2.CAB_EQ ? 'Écris le premier message à l’équipe : une photo de la journée, une vidéo, un sondage…' : 'Écris le premier message.'}</div>`}</div>
    <div class="cab-compo"><div id="cab-joint"></div><div class="cab-row">
      <button type="button" class="cab-pj" onclick="V2.cabPlus()" aria-label="Joindre une photo ou un sondage"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
      <textarea id="cab-txt" class="cab-in" rows="1" maxlength="2000" placeholder="Écrire un message…" aria-label="Message (tu peux coller un lien TikTok ou YouTube)" oninput="this.style.height='auto';this.style.height=Math.min(120,this.scrollHeight)+'px'"></textarea>
      <button type="button" id="cab-go" class="cab-go" onclick="V2.cabEnvoyer()" aria-label="Envoyer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button></div></div>`;
};
V2.cabRendu = bas => {
  const v = document.getElementById('v-chat'); if (!v) return; V2.cabEcoute(); const me = V2.cabMoi();
  if (!me) { v.innerHTML = '<div class="p-3"><div class="sheet text-sm">Connecte-toi pour rejoindre le chat de l’équipe.</div></div>'; return; }
  const cid = V2.CAB.vue;
  if (cid !== 'accueil' && cid !== V2.CAB_EQ && !V2.CAB.conv[cid] && !(V2.CAB._brouillon && V2.CAB._brouillonId === cid)) V2.CAB.vue = 'accueil';
  if (V2.CAB.vue === 'accueil') { const sc = v.querySelector('.cab-liste'), y = sc ? sc.scrollTop : 0; v.innerHTML = `<div class="cab acc">${V2.cabAccueilHtml()}</div>`; const n = v.querySelector('.cab-liste'); if (n) n.scrollTop = y; V2.cabBadge(); return; }
  const box0 = document.getElementById('cab-msgs'), auBas = !box0 || bas || box0.scrollHeight - box0.scrollTop - box0.clientHeight < 120;
  const garde = document.getElementById('cab-txt'), val = garde ? garde.value : '', foc = garde && document.activeElement === garde;
  v.innerHTML = `<div class="cab">${V2.cabConvHtml(V2.CAB.vue)}</div>`;
  const t = document.getElementById('cab-txt'); if (t) { t.value = val; if (foc) t.focus(); }
  V2.cabCompo(); const box = document.getElementById('cab-msgs'); if (box && auBas) box.scrollTop = box.scrollHeight;
  if (typeof tab !== 'undefined' && tab === 'chat' && !document.hidden) V2.cabMarquer(V2.CAB.vue);
};
(() => { const r0 = renderAll; renderAll = function () { const x = r0.apply(this, arguments); try { if (typeof tab !== 'undefined' && tab === 'chat' && !document.querySelector('#v-chat .cab')) V2.cabRendu(true); V2.cabBadge(); } catch (e) {} return x; }; })();
document.addEventListener('visibilitychange', () => { if (!document.hidden && typeof tab !== 'undefined' && tab === 'chat' && V2.CAB.vue !== 'accueil') V2.cabMarquer(V2.CAB.vue); });
(() => { const g0 = go; go = function (t) { const r = g0.apply(this, arguments); try { if (t === 'chat') V2.cabRendu(true); V2.cabBadge(); } catch (e) {} return r; }; })();
(() => { try { const u0 = updateChefBottomNav; updateChefBottomNav = function () { const r = u0.apply(this, arguments); try { V2.cabBadge(); } catch (e) {} return r; }; } catch (e) {} })();
// ----- réglages (par téléphone) -----
V2.cabPref = () => { const d = { notif: 'tout', jusqu: 0, badge: true, phAuto: true, mu: {} }; try { return Object.assign(d, JSON.parse(localStorage.getItem('acca_cab_pref_' + ROOT_NAME) || '{}')); } catch (e) { return d; } };
V2.cabSourd = () => { const p = V2.cabPref(); return p.notif === 'non' || Number(p.jusqu) > Date.now(); };
V2.cabMuet = cid => !!(V2.cabPref().mu || {})[cid];
V2.cabMuetSet = (cid, v) => { const mu = Object.assign({}, V2.cabPref().mu || {}); if (v) mu[cid] = true; else delete mu[cid]; V2.cabPrefSet({ mu }, true); V2.cabInfos(cid); };
V2.cabPrefSet = (o, sansFeuille) => { const p = Object.assign(V2.cabPref(), o); try { localStorage.setItem('acca_cab_pref_' + ROOT_NAME, JSON.stringify(p)); } catch (e) {}
  // le serveur lit ce réglage pour ce téléphone (notifications appli fermée)
  try { const did = String(getOrCreateDeviceId()); fbRef.child('cabanePrefs/' + V2.cleFb(did)).set({ n: p.notif, j: Number(p.jusqu) || 0, mu: p.mu || {}, t: Date.now() }).catch(() => {}); } catch (e) {}
  V2.cabBadge(); if (!sansFeuille) V2.cabReglages(true); if (typeof tab !== 'undefined' && tab === 'chat') V2.cabRendu(); };
V2.cabReglages = maj => {
  const p = V2.cabPref(), e = V2.esc, sourd = Number(p.jusqu) > Date.now();
  const opt = (k, t, sub) => `<button type="button" class="cab-opt${p.notif === k ? ' on' : ''}" onclick="V2.cabPrefSet({notif:'${k}'})"><span class="cab-rd"></span><span><b>${t}</b><small>${sub}</small></span></button>`;
  const inter = (k, v, t, sub) => `<button type="button" class="cab-opt sw${v ? ' on' : ''}" onclick="V2.cabPrefSet({${k}:${!v}})" role="switch" aria-checked="${v}"><span><b>${t}</b><small>${sub}</small></span><span class="cab-sw"></span></button>`;
  const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Réglages du chat</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    <div class="cab-sec">Notifications</div>
    ${opt('tout', 'Tous les messages', 'Chaque message de tes discussions')}
    ${opt('rep', 'Réponses et messages privés', 'Quand on te répond ou qu’on t’écrit en privé')}
    ${opt('non', 'Aucune', 'Le chat reste visible, sans notification')}
    <div class="cab-sec">Sourdine</div>
    ${sourd ? `<div class="cab-sourd">🔕 En sourdine jusqu’à ${e(new Date(p.jusqu).toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' }))}<button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabPrefSet({jusqu:0})">Réactiver</button></div>` : `<div class="cab-durees">${[[1, '1 heure'], [8, '8 heures'], [24, '24 heures'], [24 * 7, '1 semaine']].map(([h, t]) => `<button type="button" onclick="V2.cabPrefSet({jusqu:Date.now()+${h}*3600e3})">${t}</button>`).join('')}</div>`}
    <div class="cab-sec">Affichage</div>
    ${inter('badge', p.badge !== false, 'Compteur de messages non lus', 'La pastille rouge sur l’onglet Chat et sur l’icône de l’appli')}
    ${inter('phAuto', p.phAuto !== false, 'Afficher les photos automatiquement', 'À couper pour économiser le réseau à la chasse')}
    <div class="cab-sec">Mon profil</div>
    <button type="button" class="cab-opt" onclick="document.getElementById('ocr-f').remove();go('compte')"><span>${V2.pfAv ? V2.pfAv(V2.moi() && V2.moi().id, 36) : ''}</span><span><b>Photo et surnom</b><small>Ce que l’équipe voit à côté de tes messages</small></span></button>
    <div style="font-size:11.5px;color:#4B5B54;margin-top:10px;line-height:1.4">Pour couper une seule discussion : ouvre-la, puis touche son nom. Les notifications du téléphone doivent être activées (Réglages › Notifications). Ces réglages ne concernent que ce téléphone.</div>`;
  if (maj && !document.getElementById('ocr-f')) return; const d = V2.ocrFeuille(html); const box = d.firstElementChild; box.style.maxHeight = '88dvh'; box.style.overflowY = 'auto';
};
// ----- ménage et droits -----
V2.cabMenage = () => { try { if (!V2.estChef || !V2.estChef()) return; const lim = Date.now() - 365 * 864e5; Object.entries(V2.CAB.msgs).forEach(([cid, ms]) => Object.entries(ms || {}).forEach(([id, x]) => { if (x && Number(x.t) < lim) ['m', 'ph', 're', 'vo'].forEach(p => fbRef.child(V2.cabP(cid, p) + '/' + id).remove().catch(() => {})); })); } catch (e) {} };
setTimeout(V2.cabMenage, 60000); setInterval(V2.cabMenage, 6 * 3600e3);
(() => { const m0 = V2.membreEffacer; if (!m0) return; V2.membreEffacer = (hid, sil) => { const r = m0(hid, sil); if (r) { const k = V2.cleFb(hid); try { Object.entries(V2.CAB.msgs).forEach(([cid, ms]) => Object.entries(ms || {}).forEach(([id, x]) => { if (x && x.a === k) ['m', 'ph', 're', 'vo'].forEach(p => fbRef.child(V2.cabP(cid, p) + '/' + id).remove().catch(() => {})); })); fbRef.child('cabane/c').once('value').then(x => Object.entries(x.val() || {}).forEach(([cid, c]) => { if (c && c.membres && c.membres[k]) { if (c.type === 'prive') ['cabane/c/', 'cabane/cm/', 'cabane/cph/', 'cabane/cre/', 'cabane/vo/'].forEach(p => fbRef.child(p + cid).remove().catch(() => {})); else fbRef.child('cabane/c/' + cid + '/membres/' + k).remove().catch(() => {}); } })).catch(() => {}); fbRef.child('cabane/enligne/' + k).remove().catch(() => {}); } catch (e) {} } return r; }; })();

// ===================== v408 : La Cabane — vocaux, mentions, épingles, « vu par », « écrit… », modifier, en attente, 100 derniers, « Je viens » relié à la battue, partage depuis d'autres applis =====================
V2.CAB.lim = V2.CAB.lim || {}; V2.CAB.pin = V2.CAB.pin || {}; V2.CAB.lu = V2.CAB.lu || {}; V2.CAB.ecrit = {}; V2.CAB.att = V2.CAB.att || {}; V2.CAB.men = {}; V2.CAB.au = {};
V2.cabP2 = (cid, q) => cid === V2.CAB_EQ ? 'cabane/' + q + '/equipe' : 'cabane/' + q + '/' + cid; // pin, lu, ecrit
V2.cabPAu = cid => cid === V2.CAB_EQ ? 'cabane/au' : 'cabane/cau/' + cid;
// ----- écoute : seulement les 100 derniers messages (les plus anciens si on remonte) -----
V2.cabEcouteConv = cid => {
  const E0 = V2.CAB.ecoute[cid]; if (E0 && E0.lim === (V2.CAB.lim[cid] || 100)) return;
  try { if (E0 && E0.q) E0.q.off(); } catch (e) {}
  const lim = V2.CAB.lim[cid] || 100, ref = fbRef.child(V2.cabP(cid, 'm')), q = ref.orderByKey ? ref.orderByKey().limitToLast(lim) : ref;
  V2.CAB.ecoute[cid] = { lim, q };
  q.on('value', x => { V2.CAB.msgs[cid] = x.val() || {}; V2.CAB.plein = V2.CAB.plein || {}; V2.CAB.plein[cid] = Object.keys(V2.CAB.msgs[cid]).length >= lim; V2.cabMaj(); V2.cabBadge(); }, () => { V2.CAB.ecoute[cid] = null; });
  if (!E0) {
    fbRef.child(V2.cabP(cid, 're')).on('value', x => { V2.CAB.re[cid] = x.val() || {}; V2.cabMaj(); }, () => {});
    fbRef.child(V2.cabP(cid, 'vo')).on('value', x => { V2.CAB.vo[cid] = x.val() || {}; V2.cabMaj(); }, () => {});
    fbRef.child(V2.cabP2(cid, 'pin')).on('value', x => { V2.CAB.pin[cid] = x.val() || null; V2.cabMaj(); }, () => {});
    fbRef.child(V2.cabP2(cid, 'lu')).on('value', x => { V2.CAB.lu[cid] = x.val() || {}; V2.cabMaj(); }, () => {});
  }
};
V2.cabPlusAnciens = cid => { V2.CAB.lim[cid] = (V2.CAB.lim[cid] || 100) + 100; V2.cabEcouteConv(cid); };
// ----- « en train d'écrire » : seulement pour la discussion ouverte -----
V2.cabEcritOn = cid => { try { if (V2._cabEcrRef) V2._cabEcrRef.off(); } catch (e) {} V2.CAB.ecrit = {}; if (!cid || cid === 'accueil') { V2._cabEcrRef = null; return; } V2._cabEcrRef = fbRef.child(V2.cabP2(cid, 'ecrit')); V2._cabEcrRef.on('value', x => { V2.CAB.ecrit = x.val() || {}; V2.cabEcritMaj(); }, () => {}); };
V2.cabEcritMaj = () => { const z = document.getElementById('cab-ecr'); if (!z) return; const me = V2.cabMoi(), now = Date.now(); const l = Object.entries(V2.CAB.ecrit || {}).filter(([k, t]) => k !== (me && me.k) && now - Number(t) < 7000).map(([k]) => { const h = V2.cabH(k); return h ? String(h.prenom || hn(h)).split(' ')[0] : ''; }).filter(Boolean); z.textContent = l.length ? (l.length > 2 ? l.length + ' personnes écrivent…' : l.join(' et ') + (l.length > 1 ? ' écrivent…' : ' écrit…')) : ''; z.classList.toggle('on', !!l.length); };
setInterval(() => { if (typeof tab !== 'undefined' && tab === 'chat') V2.cabEcritMaj(); }, 2000);
V2.cabTape = () => { const me = V2.cabMoi(), cid = V2.CAB.vue; if (!me || !cid || cid === 'accueil') return; const now = Date.now(); if (now - (V2._cabTapeT || 0) < 2500) return; V2._cabTapeT = now; fbRef.child(V2.cabP2(cid, 'ecrit') + '/' + me.k).set(now).catch(() => {}); };
V2.cabTapeFin = () => { const me = V2.cabMoi(), cid = V2.CAB.vue; V2._cabTapeT = 0; if (me && cid && cid !== 'accueil') fbRef.child(V2.cabP2(cid, 'ecrit') + '/' + me.k).remove().catch(() => {}); };
(() => { const o0 = V2.cabOuvrir; V2.cabOuvrir = cid => { V2.CAB.men = {}; V2.cabEcritOn(cid); return o0(cid); }; const r0 = V2.cabRetour; V2.cabRetour = () => { V2.cabTapeFin(); V2.cabEcritOn(null); return r0(); }; })();
// ----- « vu » : chacun note jusqu'où il a lu chaque discussion -----
(() => { const m0 = V2.cabMarquer; V2.cabMarquer = cid => { m0(cid); try { cid = cid || V2.CAB_EQ; const me = V2.cabMoi(); if (!me || V2.CAB.vue !== cid || document.hidden) return; const l = Object.values(V2.CAB.msgs[cid] || {}).filter(Boolean); if (!l.length) return; const t = Math.max(...l.map(x => Number(x.t) || 0)), cur = Number(((V2.CAB.lu[cid] || {})[me.k]) || 0); if (t > cur) { V2.CAB.lu[cid] = Object.assign({}, V2.CAB.lu[cid], { [me.k]: t }); fbRef.child(V2.cabP2(cid, 'lu') + '/' + me.k).set(t).catch(() => {}); } } catch (e) {} }; })();
V2.cabVuPar = (cid, x) => { const me = V2.cabMoi(), lu = V2.CAB.lu[cid] || {}; return Object.entries(lu).filter(([k, t]) => k !== x.a && k !== (me && me.k) && Number(t) >= Number(x.t)).map(([k]) => k); };
// ----- envoi : le message s'affiche tout de suite, avec une horloge tant qu'il n'est pas parti -----
V2.cabEnvoyer = async (extra) => {
  const me = V2.cabMoi(), cid = V2.CAB.vue, t = document.getElementById('cab-txt'); if (!me || !cid || cid === 'accueil') return;
  const txt = extra && !extra.txt ? '' : (extra && extra.txt) || ((t && t.value) || '').trim().slice(0, 2000), ph = extra ? [] : V2.CAB.envoi.slice(0, 4);
  if (!txt && !ph.length && !extra) return; const id = 'm' + Date.now() + Math.random().toString(36).slice(2, 6);
  const msg = { a: me.k, n: me.n, t: Date.now(), txt }; if (ph.length) msg.nph = ph.length; if (V2.CAB.rep && !extra) msg.rep = V2.CAB.rep;
  if (extra && extra.sond) msg.sond = extra.sond; if (extra && extra.au) msg.au = extra.au;
  const men = {}; Object.entries(V2.CAB.men || {}).forEach(([k, n]) => { if (txt.indexOf('@' + n) >= 0) men[k] = true; }); if (Object.keys(men).length) msg.men = men;
  const ecrits = [];
  if (cid !== V2.CAB_EQ && !V2.CAB.conv[cid] && V2.CAB._brouillon && V2.CAB._brouillonId === cid) { const c = V2.CAB._brouillon; V2.CAB.conv[cid] = c; V2.CAB._brouillon = null; ecrits.push(fbRef.child('cabane/c/' + cid).set(c)); V2.cabEcouteConv(cid); }
  if (ph.length) ecrits.push(fbRef.child(V2.cabP(cid, 'ph') + '/' + id).set(ph));
  if (extra && extra.audio) ecrits.push(fbRef.child(V2.cabPAu(cid) + '/' + id).set(extra.audio));
  ecrits.push(fbRef.child(V2.cabP(cid, 'm') + '/' + id).set(msg));
  V2.CAB.att[id] = 1; V2.CAB.ph[id] = ph; if (extra && extra.audio) V2.CAB.au[id] = extra.audio;
  if (t && !extra) { t.value = ''; t.style.height = ''; } if (!extra) { V2.CAB.envoi = []; V2.CAB.rep = null; V2.CAB.men = {}; }
  V2.CAB.msgs[cid] = V2.CAB.msgs[cid] || {}; V2.CAB.msgs[cid][id] = msg; V2.cabTapeFin(); V2.cabMarquer(cid); V2.cabRendu(true);
  Promise.all(ecrits).then(() => {
    delete V2.CAB.att[id]; V2.cabMaj();
    try { const m = V2.mes && V2.mes(); if (m && m.s && V2.WORKER_URL) fetch(V2.WORKER_URL + '/cabane', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ root: ROOT_NAME, s: m.s, id, c: cid }) }).catch(() => {}); } catch (e) {}
  }).catch(() => { V2.CAB.att[id] = 'err'; V2.cabMaj(); });
};
// ----- modifier un message -----
V2.cabModifier = (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id]; const m = document.getElementById('cab-menu'); if (m) m.remove(); if (!x) return; const e = V2.esc;
  V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Modifier le message</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div><textarea id="cab-mod" class="in text-base" rows="4" maxlength="2000">${e(x.txt || '')}</textarea><button type="button" class="btn w-full py-3 text-base" style="margin-top:10px" onclick="V2.cabModifierOk('${e(cid)}','${e(id)}')">Enregistrer</button>`);
  setTimeout(() => { const t = document.getElementById('cab-mod'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 80); };
V2.cabModifierOk = (cid, id) => { const v = ((document.getElementById('cab-mod') || {}).value || '').trim().slice(0, 2000); if (!v) return alert('Le message ne peut pas être vide. Pour l’enlever, utilise « Supprimer ».'); const p = V2.cabP(cid, 'm') + '/' + id; Promise.all([fbRef.child(p + '/txt').set(v), fbRef.child(p + '/mod').set(Date.now())]).catch(() => {}); const x = (V2.CAB.msgs[cid] || {})[id]; if (x) { x.txt = v; x.mod = Date.now(); } const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabRendu(); };
// ----- épingler -----
V2.cabPeutEpingler = cid => { const c = V2.CAB.conv[cid]; return cid === V2.CAB_EQ ? !!(V2.estChef && V2.estChef()) : !!c; };
V2.cabEpingler = (cid, id) => { const me = V2.cabMoi(), x = (V2.CAB.msgs[cid] || {})[id]; const m = document.getElementById('cab-menu'); if (m) m.remove(); if (!x || !me) return; fbRef.child(V2.cabP2(cid, 'pin')).set({ id, n: x.n, txt: (x.txt || (x.sond ? '📊 ' + x.sond.q : x.nph ? '📷 Photo' : x.au ? '🎙 Message vocal' : '')).slice(0, 120), par: me.n, t: Date.now() }).then(() => V2.toast && V2.toast('📌 Message épinglé')).catch(() => {}); };
V2.cabDesepingler = cid => { fbRef.child(V2.cabP2(cid, 'pin')).remove().catch(() => {}); const m = document.getElementById('cab-menu'); if (m) m.remove(); };
// ----- mentions avec @ -----
V2.cabMenSugg = () => {
  const t = document.getElementById('cab-txt'), z = document.getElementById('cab-men'); if (!t || !z) return; const av = t.value.slice(0, t.selectionStart || t.value.length), m = av.match(/(?:^|\s)@([^\s@]{0,20})$/);
  if (!m) { z.innerHTML = ''; z.classList.remove('on'); return; } const q = V2.vxNorm ? V2.vxNorm(m[1]) : m[1].toLowerCase(), me = V2.cabMoi(), e = V2.esc;
  const l = V2.cabMembres(V2.CAB.vue).filter(k => k !== me.k).map(k => V2.cabH(k)).filter(h => h && V2.cabAppli(h)).filter(h => (V2.vxNorm ? V2.vxNorm(hn(h)) : hn(h).toLowerCase()).split(/\s+/).some(w => w.startsWith(q))).slice(0, 6);
  if (!l.length) { z.innerHTML = ''; z.classList.remove('on'); return; }
  z.innerHTML = l.map(h => `<button type="button" onmousedown="event.preventDefault()" onclick="V2.cabMenChoisir('${e(V2.cleFb(h.id))}')">${V2.pfAv ? V2.pfAv(h.id, 28, hn(h)) : ''}<b>${e(hn(h))}</b></button>`).join(''); z.classList.add('on');
};
V2.cabMenChoisir = k => { const t = document.getElementById('cab-txt'), h = V2.cabH(k); if (!t || !h) return; const n = String(h.prenom || '').trim() ? (h.prenom + ' ' + (h.nom || '')).trim() : hn(h); const pos = t.selectionStart || t.value.length, av = t.value.slice(0, pos).replace(/@([^\s@]{0,20})$/, '@' + n + ' '); t.value = av + t.value.slice(pos); V2.CAB.men[k] = n; t.focus(); t.setSelectionRange(av.length, av.length); V2.cabMenSugg(); };
// ----- messages vocaux -----
V2.cabVocal = async () => {
  if (!navigator.mediaDevices || !window.MediaRecorder) return alert('Ce téléphone ne permet pas d’enregistrer un message vocal dans l’appli.');
  let flux; try { flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { return alert('Le micro n’est pas autorisé pour l’appli. Autorise-le dans les réglages du téléphone.'); }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(x => { try { return MediaRecorder.isTypeSupported(x); } catch (e) { return false; } }) || '';
  const rec = new MediaRecorder(flux, Object.assign({ audioBitsPerSecond: 24000 }, type ? { mimeType: type } : {})), morceaux = [], t0 = Date.now(); let annule = false;
  rec.ondataavailable = ev => { if (ev.data && ev.data.size) morceaux.push(ev.data); };
  rec.onstop = async () => { flux.getTracks().forEach(x => x.stop()); clearInterval(V2._vocT); const bar = document.getElementById('cab-voc'); if (bar) bar.remove(); if (annule) return; const dur = Math.round((Date.now() - t0) / 1000); if (dur < 1) return; const blob = new Blob(morceaux, { type: rec.mimeType || type || 'audio/webm' }); if (blob.size > 400000) return alert('Message trop long : 1 min 30 au maximum.'); const d = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); }); V2.cabEnvoyer({ au: { d: dur, ty: (blob.type || '').split(';')[0] }, audio: d }); };
  rec.start(1000); V2._vocRec = rec;
  const z = document.querySelector('.cab-compo'); if (!z) return; const b = document.createElement('div'); b.id = 'cab-voc'; b.className = 'cab-voc';
  b.innerHTML = `<button type="button" class="cab-voc-x" aria-label="Annuler l’enregistrement">✕</button><span class="cab-voc-r"></span><b id="cab-voc-t">0:00</b><span style="flex:1">Enregistrement…</span><button type="button" class="cab-voc-ok">Envoyer ➤</button>`;
  b.querySelector('.cab-voc-x').onclick = () => { annule = true; try { rec.stop(); } catch (e) {} };
  b.querySelector('.cab-voc-ok').onclick = () => { try { rec.stop(); } catch (e) {} };
  z.appendChild(b); V2._vocT = setInterval(() => { const s2 = Math.round((Date.now() - t0) / 1000), el = document.getElementById('cab-voc-t'); if (el) el.textContent = Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0'); if (s2 >= 90) { try { rec.stop(); } catch (e) {} } }, 500);
};
 // v416 : seul le rond ▶ lit le vocal ; un appui long sur le reste ouvre le menu
// ----- « Je viens » relié à la battue -----
V2.cabProchaineBattue = () => { const auj = new Date().toLocaleDateString('sv-SE'); const l = Object.keys(s.battues || {}).filter(d => d >= auj).sort(); if (l.length) return l[0]; const n = new Date(); n.setDate(n.getDate() + ((7 - n.getDay()) % 7 || 7)); return n.toLocaleDateString('sv-SE'); };
(() => { const c0 = V2.cabSondCreer; V2.cabSondCreer = () => { c0(); try { const z = document.getElementById('sd-o'); if (!z) return; z.insertAdjacentHTML('afterend', `<label class="cab-opt sw" id="sd-lie-l" style="margin-top:8px"><span style="flex:1"><b>Relier à la battue</b><small>« Je viens » marque présent, « Je ne viens pas » marque absent</small><input id="sd-date" type="date" class="in text-sm" style="margin-top:6px;max-width:190px" value="${V2.cabProchaineBattue()}" onclick="event.stopPropagation()"></span><input id="sd-lie" type="checkbox" checked style="width:24px;height:24px;accent-color:#153b2e"></label>`); } catch (e) {} }; })();
(() => { const e0 = V2.cabSondEnvoyer; V2.cabSondEnvoyer = () => { const lie = document.getElementById('sd-lie'), dt = document.getElementById('sd-date'), o = [...document.querySelectorAll('#sd-o input')].map(i => i.value.trim()).filter(Boolean); V2._sdLie = lie && lie.checked && dt && /^\d{4}-\d{2}-\d{2}$/.test(dt.value) && o[0] === 'Je viens' ? dt.value : ''; return e0(); }; })();
(() => { const e1 = V2.cabEnvoyer; V2.cabEnvoyer = extra => { if (extra && extra.sond && V2._sdLie) { extra.sond.date = V2._sdLie; V2._sdLie = ''; } return e1(extra); }; })();
(() => { const v0 = V2.cabVoter; V2.cabVoter = (cid, id, i) => { v0(cid, id, i); try { const x = (V2.CAB.msgs[cid] || {})[id]; if (!x || !x.sond || !x.sond.date || typeof declarePresenceFromHunterApp !== 'function') return; const cur = (((V2.CAB.vo[cid] || {})[id]) || {})[V2.cabMoi().k]; if (Number(cur) === i) return; const v = i === 0 ? true : i === x.sond.o.length - 1 && /ne viens pas/i.test(x.sond.o[i]) ? false : null; if (v === null) return; const d0 = D; D = x.sond.date; try { declarePresenceFromHunterApp(v); } finally { D = d0; } try { renderAll(); } catch (e) {} V2.toast && V2.toast(v ? '✓ Marqué présent pour la battue du ' + new Date(x.sond.date + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Marqué absent pour cette battue'); } catch (e) {} }; })();
// ----- partage depuis TikTok, YouTube… (Android) : le lien arrive dans le chat -----
V2.cabPartage = txt => { const e = V2.esc, l = V2.cabConvs(); V2._cabPartTxt = txt;
  V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Envoyer dans le chat</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div><div class="cab-partx">${e(txt)}</div><div class="cab-sec">À qui ?</div>${l.map(([cid]) => `<button type="button" class="cab-cv" onclick="document.getElementById('ocr-f').remove();V2.cabOuvrir('${e(cid)}');setTimeout(()=>{const t=document.getElementById('cab-txt');if(t){t.value=V2._cabPartTxt;t.focus()}},150)">${V2.cabAvConv(cid, 42)}<span class="cab-cvt"><span class="cab-cvl"><b>${e(V2.cabNom(cid))}</b></span></span></button>`).join('')}`); };
(() => { try { const u = new URL(location.href); if (u.searchParams.get('partage')) { const txt = [u.searchParams.get('titre'), u.searchParams.get('texte'), u.searchParams.get('lien')].filter(Boolean).join(' ').trim(); ['partage', 'titre', 'texte', 'lien'].forEach(k => u.searchParams.delete(k)); history.replaceState(null, '', u.toString()); if (txt) { let n = 0; const go2 = () => { n++; if (!V2.moi()) return n < 40 && setTimeout(go2, 500); try { go('chat'); } catch (e) {} V2.cabPartage(txt); }; setTimeout(go2, 900); } } } catch (e) {} })();
// ----- affichage : bulles et écran de discussion enrichis -----
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => {
  let h = b0(cid, m, prec); const [id, x] = m, e = V2.esc, me = V2.cabMoi(), moi = me && x.a === me.k;
  if (x.au) h = h.replace(`<span class="cab-h">`, V2.cabAuHtml(cid, id, x) + `<span class="cab-h">`);
  if (x.men && x.txt) Object.keys(x.men).forEach(k => { const hh = V2.cabH(k); if (!hh) return; [((hh.prenom || '') + ' ' + (hh.nom || '')).trim(), hn(hh)].forEach(n => { if (n) h = h.split('@' + e(n)).join(`<b class="cab-at${me && k === me.k ? ' moi' : ''}">@${e(n)}</b>`); }); });
  const etat = V2.CAB.att[id] === 'err' ? ' <span class="cab-err">non envoyé</span>' : V2.CAB.att[id] ? ' <span class="cab-attente" aria-label="En attente de réseau">🕓</span>' : '';
  h = h.replace(/(<span class="cab-h">)([^<]*)(<\/span>)/, (a, p1, p2, p3) => p1 + (x.mod ? 'modifié · ' : '') + p2 + etat + p3);
  if (moi && !V2.CAB.att[id]) { const l = Object.values(V2.CAB.msgs[cid] || {}).filter(y => y && y.a === me.k).sort((a, b) => b.t - a.t)[0]; if (l && l.t === x.t) { const vus = V2.cabVuPar(cid, x), c = V2.CAB.conv[cid] || {}; if (vus.length) h += `<div class="cab-vu">${c.type === 'prive' ? 'Vu' : 'Vu par ' + (vus.length > 3 ? vus.length + ' personnes' : vus.map(k => e(String(((V2.cabH(k) || {}).prenom) || '').split(' ')[0] || '?')).join(', '))}</div>`; } }
  return h; }; })();
(() => { const c0 = V2.cabConvHtml; V2.cabConvHtml = cid => {
  let h = c0(cid); const e = V2.esc, p = V2.CAB.pin[cid];
  if (p && p.id) h = h.replace('<div id="cab-msgs"', `<button type="button" class="cab-pin" onclick="V2.cabAllerMsg('${e(cid)}','${e(p.id)}')"><span>📌</span><span style="flex:1;min-width:0"><b>Épinglé${p.par ? ' par ' + e(String(p.par).split(' ')[0]) : ''}</b><small>${e(p.n ? String(p.n).split(' ')[0] + ' : ' : '')}${e(p.txt || '')}</small></span></button><div id="cab-msgs"`);
  if (V2.CAB.plein && V2.CAB.plein[cid]) h = h.replace(/(<div id="cab-msgs" class="cab-msgs">)/, `$1<button type="button" class="cab-anc" onclick="V2.cabPlusAnciens('${e(cid)}')">Voir les messages plus anciens</button>`);
  h = h.replace('<div class="cab-compo"><div id="cab-joint"></div>', '<div class="cab-compo"><div id="cab-ecr" class="cab-ecr"></div><div id="cab-men" class="cab-men"></div><div id="cab-joint"></div>');
  h = h.replace(`oninput="this.style.height='auto';this.style.height=Math.min(120,this.scrollHeight)+'px'"`, `oninput="this.style.height='auto';this.style.height=Math.min(120,this.scrollHeight)+'px';V2.cabTape();V2.cabMenSugg()" onblur="setTimeout(()=>{const z=document.getElementById('cab-men');if(z){z.innerHTML='';z.classList.remove('on')}},200)"`);
  h = h.replace('<button type="button" id="cab-go"', `<button type="button" class="cab-pj cab-mic" onclick="V2.cabVocal()" aria-label="Enregistrer un message vocal"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="22"/></svg></button><button type="button" id="cab-go"`);
  if (!navigator.onLine) h = h.replace('<div id="cab-msgs"', '<div class="cab-horsl">Pas de réseau : tes messages partiront dès que le téléphone captera.</div><div id="cab-msgs"');
  return h; }; })();
(() => { const r0 = V2.cabRendu; V2.cabRendu = bas => { r0(bas); try { V2.cabEcritMaj(); } catch (e) {} }; })();
window.addEventListener('online', () => { if (typeof tab !== 'undefined' && tab === 'chat') V2.cabRendu(); }); window.addEventListener('offline', () => { if (typeof tab !== 'undefined' && tab === 'chat') V2.cabRendu(); });
// ----- menu d'un message : modifier, épingler, vu par -----
(() => { const m0 = V2.cabMenu; V2.cabMenu = (cid, id) => {
  m0(cid, id); try { const d = document.getElementById('cab-menu'); if (!d) return; const x = (V2.CAB.msgs[cid] || {})[id], me = V2.cabMoi(), e = V2.esc, q = `'${e(cid)}','${e(id)}'`, rep = d.querySelector('.cab-mi'); if (!x || !rep) return; let add = '';
    if (x.a === me.k && x.txt && !x.sond) add += `<button type="button" class="cab-mi" onclick="V2.cabModifier(${q})">✎ Modifier</button>`;
    if (V2.cabPeutEpingler(cid)) add += (V2.CAB.pin[cid] && V2.CAB.pin[cid].id === id) ? `<button type="button" class="cab-mi" onclick="V2.cabDesepingler('${e(cid)}')">📌 Désépingler</button>` : `<button type="button" class="cab-mi" onclick="V2.cabEpingler(${q})">📌 Épingler en haut</button>`;
    if (x.a === me.k) { const vus = V2.cabVuPar(cid, x); add += `<div class="cab-vup"><b>Vu par ${vus.length}</b> ${vus.length ? vus.map(k => e(hn(V2.cabH(k)) || k)).join(', ') : '— personne pour l’instant'}</div>`; }
    rep.insertAdjacentHTML('afterend', add);
  } catch (e) {} }; })();
// les vocaux partent avec le message supprimé, le groupe supprimé ou le ménage
(() => { const s0 = V2.cabSuppr; V2.cabSuppr = (cid, id) => { const avant = !!(V2.CAB.msgs[cid] || {})[id]; s0(cid, id); if (avant && !document.getElementById('cab-menu')) fbRef.child(V2.cabPAu(cid) + '/' + id).remove().catch(() => {}); }; const g0 = V2.cabSupprConv; V2.cabSupprConv = cid => { g0(cid); if (!V2.CAB.conv[cid]) ['cabane/cau/', 'cabane/pin/', 'cabane/lu/', 'cabane/ecrit/'].forEach(p => fbRef.child(p + cid).remove().catch(() => {})); }; })();

// v405 : bouton « Zones & postes » posé sur la carte (chef), puisque l'onglet du bas laisse la place au Chat
setInterval(() => { try { const mp = document.getElementById('map'); if (!mp) return; const host = mp.parentElement; let b = document.getElementById('zp-fab'); const chef = isChiefAuthenticated();
  if (!chef) { if (b) b.remove(); return; } if (b || !host) return;
  b = document.createElement('button'); b.id = 'zp-fab'; b.type = 'button'; b.className = 'zp-fab';
  b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.4 8.6 4.8L12 13 3.4 8.2z"/><path d="m3.4 12.2 8.6 4.8 8.6-4.8"/><path d="m3.4 16.2 8.6 4.8 8.6-4.8"/></svg><span>Zones &amp; postes</span>';
  b.onclick = () => { try { ChiefConsole.setTab('zones'); } catch (e) {} }; host.appendChild(b); } catch (e) {} }, 1500);

// v407 : toucher une notification du chat ouvre la bonne discussion
V2.cabAller = cid => { cid = String(cid || 'equipe').replace(/[^\w]/g, '') || 'equipe'; let n = 0; const essai = () => { n++; if (!V2.moi()) return n < 40 && setTimeout(essai, 500); try { if (typeof tab === 'undefined' || tab !== 'chat') go('chat'); } catch (e) {} if (cid === V2.CAB_EQ || V2.CAB.conv[cid]) V2.cabOuvrir(cid); else if (n < 20) setTimeout(essai, 500); }; essai(); };
try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.type === 'chat') V2.cabAller(ev.data.cid); }); } catch (e) {}
(() => { try { const u = new URL(location.href), c = u.searchParams.get('chat'); if (c) { u.searchParams.delete('chat'); history.replaceState(null, '', u.toString()); setTimeout(() => V2.cabAller(c), 800); } } catch (e) {} })();

// v407 : historique des photos, liens et sondages (par discussion, ou de toutes mes discussions)
V2.cabMedias = (cid, onglet) => {
  const e = V2.esc, tous = cid === '*', convs = tous ? V2.cabConvs().map(x => x[0]) : [cid], og = onglet || 'photos';
  const items = []; convs.forEach(c => Object.entries(V2.CAB.msgs[c] || {}).forEach(([id, x]) => { if (x && x.t) items.push({ c, id, x }); })); items.sort((a, b) => b.x.t - a.x.t);
  const photos = items.filter(i => i.x.nph), liens = items.filter(i => V2.cabUrls(i.x.txt).length), sonds = items.filter(i => i.x.sond);
  const qui = i => e(String(i.x.n || '').split(' ')[0]) + ' · ' + e(V2.cabQuand(i.x.t)) + (tous ? ' · ' + e(V2.cabNom(i.c)) : '');
  let corps = '';
  if (og === 'photos') { photos.slice(0, 60).forEach(i => V2.cabChargerPh(i.c, i.id)); corps = photos.length ? `<div class="cab-mg">${photos.slice(0, 60).map(i => { const l = V2.CAB.ph[i.id]; return (l || Array.from({ length: i.x.nph }, () => '')).map((d, k) => `<button type="button" class="cab-mgi" onclick="V2.cabMediaVoir('${e(i.c)}','${e(i.id)}',${k})">${d ? `<img src="${d}" alt="" loading="lazy">` : '<span class="cab-ph att"></span>'}</button>`).join(''); }).join('')}</div>` : '<div class="cab-mv">Aucune photo pour l’instant.</div>'; }
  if (og === 'liens') corps = liens.length ? liens.slice(0, 100).map(i => V2.cabUrls(i.x.txt).map(u => { let d = u; try { d = new URL(u).hostname.replace(/^www\.|^m\./, ''); } catch (x) {} const v = /tiktok/.test(d) ? 'Vidéo TikTok' : /youtu/.test(d) ? 'Vidéo YouTube' : /instagram/.test(d) ? 'Instagram' : /facebook|fb\.watch/.test(d) ? 'Facebook' : d; return `<a class="cab-ml" href="${e(u)}" target="_blank" rel="noopener noreferrer"><span class="cab-li">↗</span><span><b>${e(v)}</b><small>${qui(i)}</small></span></a>`; }).join('')).join('') : '<div class="cab-mv">Aucun lien pour l’instant.</div>';
  if (og === 'sondages') corps = sonds.length ? sonds.slice(0, 60).map(i => { const vo = (V2.CAB.vo[i.c] || {})[i.id] || {}; return `<button type="button" class="cab-ml" onclick="document.getElementById('ocr-f').remove();V2.cabAllerMsg('${e(i.c)}','${e(i.id)}')"><span class="cab-li">📊</span><span><b>${e(i.x.sond.q)}</b><small>${Object.keys(vo).length} réponse${Object.keys(vo).length > 1 ? 's' : ''}${i.x.sond.fin ? ' · clos' : ''} · ${qui(i)}</small></span></button>`; }).join('') : '<div class="cab-mv">Aucun sondage pour l’instant.</div>';
  const tabs = [['photos', 'Photos', photos.reduce((n, i) => n + (i.x.nph || 0), 0)], ['liens', 'Liens', liens.length], ['sondages', 'Sondages', sonds.length]];
  const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">${tous ? 'Tous les médias' : 'Médias · ' + e(V2.cabNom(cid))}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    <div class="cab-mt">${tabs.map(([k, t, n]) => `<button type="button" class="${og === k ? 'on' : ''}" onclick="V2.cabMedias('${e(cid)}','${k}')">${t} <small>${n}</small></button>`).join('')}</div>${corps}`;
  const d = V2.ocrFeuille(html); d.firstElementChild.style.maxHeight = '88dvh'; d.firstElementChild.style.overflowY = 'auto'; V2._cabMedOuvert = [cid, og];
};
V2.cabMediaVoir = (c, id, k) => { const l = V2.CAB.ph[id] || []; if (!l[k]) return; const d = document.createElement('div'); d.className = 'cab-plein'; d.innerHTML = `<img src="${l[k]}" alt="Photo"><button type="button" aria-label="Fermer">✕</button><button type="button" class="cab-pva">Voir dans la discussion</button>`; d.onclick = ev => { d.remove(); if (ev.target.classList.contains('cab-pva')) { const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabAllerMsg(c, id); } }; document.body.appendChild(d); };
V2.cabAllerMsg = (c, id) => { try { if (typeof tab === 'undefined' || tab !== 'chat') go('chat'); } catch (e) {} V2.cabOuvrir(c); setTimeout(() => { const b = [...document.querySelectorAll('#cab-msgs .cab-b')].find(x => (x.getAttribute('onclick') || '').indexOf("'" + id + "'") >= 0); if (b) { b.scrollIntoView({ block: 'center' }); b.classList.add('cab-flash'); setTimeout(() => b.classList.remove('cab-flash'), 1600); } }, 200); };
// les photos arrivent après l'ouverture de la feuille : on la met à jour
(() => { const m0 = V2.cabMaj; V2.cabMaj = () => { m0(); clearTimeout(V2._cabMedT); V2._cabMedT = setTimeout(() => { const f = document.getElementById('ocr-f'); if (f && V2._cabMedOuvert && f.querySelector('.cab-mt')) { const y = f.firstElementChild.scrollTop; V2.cabMedias(V2._cabMedOuvert[0], V2._cabMedOuvert[1]); const g = document.getElementById('ocr-f'); if (g) g.firstElementChild.scrollTop = y; } }, 200); }; })();
// accès : fiche d'une discussion, et réglages du chat (tous les médias)
(() => { const i0 = V2.cabInfos; V2.cabInfos = cid => { i0(cid); try { const f = document.getElementById('ocr-f'), sec = f && f.querySelector('.cab-sec'); if (sec) { const b = document.createElement('button'); b.type = 'button'; b.className = 'cab-opt'; b.innerHTML = `<span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">🖼</span><span><b>Photos, liens et sondages</b><small>Tout ce qui a été partagé ici</small></span>`; b.onclick = () => V2.cabMedias(cid); sec.parentNode.insertBefore(b, sec); } } catch (e) {} }; })();
(() => { const r0 = V2.cabReglages; V2.cabReglages = maj => { r0(maj); try { const f = document.getElementById('ocr-f'), secs = f && [...f.querySelectorAll('.cab-sec')], last = secs && secs[secs.length - 1]; if (last && !f.querySelector('.cab-tousmed')) { last.insertAdjacentHTML('beforebegin', '<div class="cab-sec">Historique</div><button type="button" class="cab-opt cab-tousmed" onclick="V2.cabMedias(\'*\')"><span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">🖼</span><span><b>Tous les médias</b><small>Photos, liens et sondages de toutes tes discussions</small></span></button>'); } } catch (e) {} }; })();

// v409 : le chat s'affiche en grand ; les onglets se rangent en bas et remontent en glissant la poignée
V2.cabPlein = on => {
  document.body.classList.toggle('chat-plein', !!on); document.body.classList.remove('nav-sortie');
  let p = document.getElementById('nav-poignee');
  if (on && !p) { p = document.createElement('button'); p.type = 'button'; p.id = 'nav-poignee'; p.setAttribute('aria-label', 'Afficher les onglets'); p.innerHTML = '<i></i><span>Onglets</span>';
    let y0 = null; p.addEventListener('touchstart', ev => { y0 = ev.touches[0].clientY; }, { passive: true });
    p.addEventListener('touchmove', ev => { if (y0 != null && y0 - ev.touches[0].clientY > 18) { y0 = null; V2.cabOnglets(true); } }, { passive: true });
    p.onclick = () => V2.cabOnglets(true); document.body.appendChild(p); }
  if (!on && p) p.remove();
};
V2.cabOnglets = v => { document.body.classList.toggle('nav-sortie', !!v); clearTimeout(V2._ongT); if (v) V2._ongT = setTimeout(() => document.body.classList.remove('nav-sortie'), 6000); };
document.addEventListener('pointerdown', ev => { if (document.body.classList.contains('nav-sortie') && !ev.target.closest('#nav') && !ev.target.closest('#nav-poignee')) V2.cabOnglets(false); }, true);
(() => { let y0 = null; const nav = () => document.getElementById('nav'); document.addEventListener('touchstart', ev => { const n = nav(); y0 = n && n.contains(ev.target) && document.body.classList.contains('nav-sortie') ? ev.touches[0].clientY : null; }, { passive: true }); document.addEventListener('touchmove', ev => { if (y0 != null && ev.touches[0].clientY - y0 > 24) { y0 = null; V2.cabOnglets(false); } }, { passive: true }); })();
(() => { const g0 = go; go = function (t) { const r = g0.apply(this, arguments); try { V2.cabPlein(t === 'chat'); } catch (e) {} return r; }; })();

// v409 : message vocal en restant appuyé sur le micro (relâcher = envoyer, glisser à gauche = annuler), sur la même ligne
(() => { const c0 = V2.cabConvHtml; V2.cabConvHtml = cid => c0(cid).replace('class="cab-pj cab-mic" onclick="V2.cabVocal()"', 'class="cab-pj cab-mic" onpointerdown="V2.cabVocDown(event)" oncontextmenu="return false" style="touch-action:none"').replace('aria-label="Enregistrer un message vocal"', 'aria-label="Rester appuyé pour enregistrer un message vocal"'); })();

// v409 : liste des discussions — glisser à gauche (ou rester appuyé) pour supprimer / quitter / mettre en sourdine
V2.cabCachees = () => { try { return JSON.parse(localStorage.getItem('acca_cab_cache_' + ROOT_NAME) || '{}'); } catch (e) { return {}; } };
V2.cabCacher = cid => { const c = V2.cabCachees(); c[cid] = Date.now(); try { localStorage.setItem('acca_cab_cache_' + ROOT_NAME, JSON.stringify(c)); } catch (e) {} V2.cabMarquer(cid); V2.cabRendu(); V2.toast && V2.toast('Discussion supprimée de ta liste'); };
(() => { const c0 = V2.cabConvs; V2.cabConvs = () => { const ca = V2.cabCachees(); return c0().filter(([cid, c, der]) => !ca[cid] || ((der && der.t) || 0) > ca[cid]); }; })();
V2.cabActions = cid => { const c = V2.CAB.conv[cid] || {}, me = V2.cabMoi(), chef = V2.estChef && V2.estChef(), admin = c.type === 'groupe' && (chef || (c.cree && c.cree.a === me.k)), mu = V2.cabMuet(cid), e = V2.esc, q = `'${e(cid)}'`;
  const l = [`<button type="button" class="cab-mi" onclick="document.getElementById('ocr-f').remove();V2.cabMuetSet(${q},${!mu});document.getElementById('ocr-f')&&document.getElementById('ocr-f').remove()">${mu ? '🔔 Réactiver les notifications' : '🔕 Sourdine pour cette discussion'}</button>`];
  if (cid !== V2.CAB_EQ && c.type === 'prive') l.push(`<button type="button" class="cab-mi rouge" onclick="document.getElementById('ocr-f').remove();V2.cabCacher(${q})">🗑 Supprimer la discussion</button>`);
  if (c.type === 'groupe') l.push(`<button type="button" class="cab-mi rouge" onclick="document.getElementById('ocr-f').remove();V2.cabQuitter(${q})">🚪 Quitter le groupe</button>`);
  if (admin) l.push(`<button type="button" class="cab-mi rouge" onclick="document.getElementById('ocr-f').remove();V2.cabSupprConv(${q})">🗑 Supprimer le groupe pour tous</button>`);
  const d = V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">${V2.cabAvConv(cid, 40)}<b class="font-display" style="flex:1;font-size:18px;color:#13251e">${e(V2.cabNom(cid))}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div><div style="display:flex;flex-direction:column;gap:6px">${l.join('')}</div>`); };
// actions cachées derrière chaque ligne
(() => { const a0 = V2.cabAccueilHtml; V2.cabAccueilHtml = () => a0().replace(/<button type="button" class="cab-cv([^"]*)" onclick="V2\.cabOuvrir\('([^']+)'\)">([\s\S]*?)<\/button>/g, (m, cl, cid) => {
  const c = V2.CAB.conv[cid] || {}, mu = V2.cabMuet(cid), e = V2.esc;
  const bt = [`<button type="button" class="cab-sa gris" onclick="V2.cabMuetSet('${e(cid)}',${!mu});document.getElementById('ocr-f')&&document.getElementById('ocr-f').remove()">${mu ? '🔔<small>Réactiver</small>' : '🔕<small>Sourdine</small>'}</button>`];
  if (c.type === 'prive') bt.push(`<button type="button" class="cab-sa rouge" onclick="V2.cabCacher('${e(cid)}')">🗑<small>Supprimer</small></button>`);
  if (c.type === 'groupe') bt.push(`<button type="button" class="cab-sa rouge" onclick="V2.cabQuitter('${e(cid)}')">🚪<small>Quitter</small></button>`);
  return `<div class="cab-sww" data-cid="${e(cid)}"><div class="cab-sact n${bt.length}">${bt.join('')}</div>${m.replace('class="cab-cv', 'class="cab-cv cab-swr')}</div>`; }); })();
// gestes : glisser à gauche, rester appuyé
(() => {
  let row = null, x0 = 0, y0 = 0, dx = 0, sens = null, appui = null, ouvert = null;
  const largeur = r => (r.parentElement.querySelector('.cab-sact') || { offsetWidth: 160 }).offsetWidth || 160;
  const fermer = () => { if (ouvert) { ouvert.style.transform = ''; ouvert.classList.remove('ouv'); ouvert = null; } };
  document.addEventListener('touchstart', ev => { const r = ev.target.closest && ev.target.closest('.cab-swr'); if (!r) { if (ouvert && !ev.target.closest('.cab-sact')) fermer(); return; } if (ouvert && ouvert !== r) fermer(); row = r; x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; dx = 0; sens = null; r.style.transition = 'none';
    clearTimeout(appui); appui = setTimeout(() => { if (row && !sens) { const cid = row.parentElement.dataset.cid; row.style.transition = ''; row = null; if (navigator.vibrate) navigator.vibrate(25); V2._cabAppui = Date.now(); V2.cabActions(cid); } }, 550); }, { passive: true });
  document.addEventListener('touchmove', ev => { if (!row) return; const mx = ev.touches[0].clientX - x0, my = ev.touches[0].clientY - y0; if (!sens && (Math.abs(mx) > 8 || Math.abs(my) > 8)) { sens = Math.abs(mx) > Math.abs(my) ? 'h' : 'v'; clearTimeout(appui); } if (sens !== 'h') return; const base = row === ouvert ? -largeur(row) : 0; dx = Math.min(0, Math.max(-largeur(row) - 30, base + mx)); row.style.transform = `translateX(${dx}px)`; }, { passive: true });
  document.addEventListener('touchend', () => { clearTimeout(appui); if (!row) return; const r = row; row = null; r.style.transition = ''; if (sens !== 'h') { return; } const w = largeur(r); if (dx < -w * 0.45) { r.style.transform = `translateX(${-w}px)`; r.classList.add('ouv'); ouvert = r; V2._cabAppui = Date.now(); } else { r.style.transform = ''; r.classList.remove('ouv'); if (ouvert === r) ouvert = null; V2._cabAppui = Date.now(); } }, { passive: true });
  // un geste ne doit pas ouvrir la discussion
  document.addEventListener('click', ev => { const r = ev.target.closest && ev.target.closest('.cab-swr'); if (r && (Date.now() - (V2._cabAppui || 0) < 400 || r.classList.contains('ouv'))) { ev.stopPropagation(); ev.preventDefault(); if (r.classList.contains('ouv')) fermer(); } }, true);
  document.addEventListener('contextmenu', ev => { const r = ev.target.closest && ev.target.closest('.cab-swr'); if (r) { ev.preventDefault(); V2.cabActions(r.parentElement.dataset.cid); } });
})();

// v410 : accueil du chat sans cadre « La Cabane » : deux petites icônes rondes en haut à droite (nouveau, réglages)
(() => { const a0 = V2.cabAccueilHtml; V2.cabAccueilHtml = () => { let h = a0(); const i = h.indexOf('<div class="cab-top">'), k = h.indexOf('aria-label="Réglages du chat">'); if (i < 0 || k < 0) return h; const j = h.indexOf('</button></div>', k) + '</button></div>'.length;
  const sourd = V2.cabSourd();
  const barre = `<div class="cab-tbar"><button type="button" class="cab-ic" onclick="V2.cabNouveau()" aria-label="Nouveau groupe ou message privé"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" class="cab-ic" onclick="V2.cabReglages()" aria-label="Réglages du chat${sourd ? ' (en sourdine)' : ''}">${V2.CAB_GEAR}${sourd ? '<i class="cab-ic-b">🔕</i>' : ''}</button></div>`;
  return h.slice(0, i) + barre + h.slice(j); }; })();

// v411 : gestes WhatsApp sur les messages — rester appuyé = réactions et menu ; glisser vers la droite = répondre
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => b0(cid, m, prec).replace(/onclick="V2\.cabMenu\('([^']+)','([^']+)'\)"/, 'data-mc="$1" data-mi="$2"'); })();
(() => {
  let b = null, x0 = 0, y0 = 0, dx = 0, sens = null, appui = null, dernierTouch = 0;
  const ico = () => { let r = b && b.parentElement.querySelector('.cab-rpi'); if (!r && b) { r = document.createElement('span'); r.className = 'cab-rpi'; r.textContent = '↩'; b.parentElement.insertBefore(r, b); } return r; };
  document.addEventListener('touchstart', ev => { dernierTouch = Date.now(); const t = ev.target.closest && ev.target.closest('#cab-msgs .cab-b[data-mi]'); if (!t || ev.target.closest('a,button,iframe,audio')) { b = null; return; } b = t; x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; dx = 0; sens = null; b.style.transition = 'none';
    clearTimeout(appui); appui = setTimeout(() => { if (b && !sens) { const c = b.dataset.mc, i = b.dataset.mi; b.classList.add('cab-press'); setTimeout(() => { document.querySelectorAll('.cab-press').forEach(x => x.classList.remove('cab-press')); }, 250); if (navigator.vibrate) navigator.vibrate(20); b = null; V2._cabLong = Date.now(); V2.cabMenu(c, i); } }, 450); }, { passive: true });
  document.addEventListener('touchmove', ev => { if (!b) return; const mx = ev.touches[0].clientX - x0, my = ev.touches[0].clientY - y0; if (!sens && (Math.abs(mx) > 8 || Math.abs(my) > 8)) { sens = Math.abs(mx) > Math.abs(my) && mx > 0 ? 'h' : 'v'; clearTimeout(appui); } if (sens !== 'h') return; dx = Math.max(0, Math.min(90, mx)); b.style.transform = `translateX(${dx}px)`; const r = ico(); if (r) { r.style.opacity = Math.min(1, dx / 60); r.style.transform = `scale(${0.6 + Math.min(1, dx / 60) * 0.4})`; } if (dx >= 60 && !b.dataset.vib) { b.dataset.vib = '1'; if (navigator.vibrate) navigator.vibrate(15); } }, { passive: true });
  const fin = () => { clearTimeout(appui); if (!b) return; const t = b; b = null; t.style.transition = 'transform .2s ease-out'; t.style.transform = ''; delete t.dataset.vib; const r = t.parentElement.querySelector('.cab-rpi'); if (r) { r.style.opacity = 0; setTimeout(() => r.remove(), 200); } if (sens === 'h' && dx >= 60) V2.cabRepondre(t.dataset.mc, t.dataset.mi); };
  document.addEventListener('touchend', fin, { passive: true }); document.addEventListener('touchcancel', fin, { passive: true });
  // à la souris (ordinateur) : un clic ouvre le menu comme avant ; au doigt, un simple toucher ne fait rien
  document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('#cab-msgs .cab-b[data-mi]'); if (!t || ev.target.closest('a,button,iframe,audio')) return; if (Date.now() - dernierTouch < 800) return; V2.cabMenu(t.dataset.mc, t.dataset.mi); });
  document.addEventListener('contextmenu', ev => { const t = ev.target.closest && ev.target.closest('#cab-msgs .cab-b[data-mi]'); if (t) { ev.preventDefault(); if (Date.now() - (V2._cabLong || 0) > 800) V2.cabMenu(t.dataset.mc, t.dataset.mi); } });
})();

// v411 : pas de redessin du chat pendant un enregistrement vocal (sinon le bouton est remplacé) ; on redessine juste après
(() => { const r0 = V2.cabRendu; V2.cabRendu = bas => { if (V2._voc) { V2._cabRenduAp = true; return; } r0(bas); }; setInterval(() => { if (!V2._voc && V2._cabRenduAp) { V2._cabRenduAp = false; V2.cabRendu(); } }, 400); })();

// v411 : en-tête allégé — seulement notre nom, la cloche passe sur l'accueil à côté de la boussole et de la vue caméra
(() => {
  const maj = () => { const b = document.getElementById('notif-badge-count'); const n = b && !b.classList.contains('hidden') ? (b.textContent || '').trim() : '';
    document.querySelectorAll('.bs-cl-n').forEach(x => { x.textContent = n; x.hidden = !n; }); };
  const go = () => { const b = document.getElementById('notif-badge-count'); if (!b) return setTimeout(go, 500);
    new MutationObserver(maj).observe(b, { attributes: true, childList: true, characterData: true, subtree: true }); maj(); };
  go();
  // le titre : notre nom à la place du nom de la commune
  const nom = () => { const t = document.getElementById('ttl'), si = document.getElementById('sub-info'); if (!t) return;
    let me = null; try { me = getCurrentHunter(); } catch (e) {}
    const n = me ? hn(me) : ''; if (n && t.textContent !== n) t.textContent = n; if (si) si.classList.toggle('hdr-cache', !!n); };
  const go2 = () => { const t = document.getElementById('ttl'); if (!t) return setTimeout(go2, 500);
    new MutationObserver(nom).observe(t, { childList: true, characterData: true, subtree: true }); nom(); };
  go2(); setInterval(nom, 3000);
})();

// v414 : la médaille « Poste de commandement » du chef descend sur l'accueil, à côté de la boussole et de la vue caméra
(() => { const i0 = V2.bsIco; V2.bsIco = () => { const h = i0(); let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
  if (!chief) return h;
  const ic = (V2.EMI && V2.EMI['🎖']) ? `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#235946" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${V2.EMI['🎖']}</svg>` : '🎖';
  return h.replace('<span class="bs-duo">', `<span class="bs-duo"><button type="button" class="bs-ico bs-cmd" onclick="V2.openAppel()" aria-label="Poste de commandement" title="Poste de commandement"><span class="bs-ico-f">${ic}</span></button>`); }; })();

// v416 : l'en-tête suit le doigt — il glisse au-dessus du contenu au fil du défilement, puis se cale ouvert ou rangé
(() => { const SUR = ['v-accueil', 'v-compte', 'v-reglages', 'v-chef'], FLEX = ['v-saison', 'v-action'];
  let H = 0, off = 0, top0 = 0, fin = null, dir = 0; const last = new WeakMap();
  const hdr = () => document.getElementById('main-hdr');
  const pose = (o, anim) => { const h = hdr(); if (!h) return; off = Math.max(0, Math.min(H - top0, o));
    h.style.transition = anim ? '' : 'none'; h.style.transform = off ? `translate3d(0,${-off}px,0)` : '';
    FLEX.forEach(id => { const x = document.getElementById(id); if (!x) return; x.style.transition = anim ? 'transform .32s cubic-bezier(.22,.8,.24,1)' : 'none'; x.style.transform = off && !x.classList.contains('hidden') ? `translate3d(0,${-off}px,0)` : ''; });
    const op = H - top0 > 0 ? 1 - off / (H - top0) : 1; h.querySelectorAll(':scope>div').forEach(x => { x.style.transition = anim ? '' : 'none'; x.style.opacity = op < 1 ? String(Math.max(0, op * 1.6 - 0.6)) : ''; x.style.pointerEvents = op < .5 ? 'none' : ''; });
    document.body.classList.toggle('hdr-masque', off > 0 && off >= H - top0 - 1); document.body.classList.toggle('hdr-part', off > 4); };
  V2.hdrMontre = () => { document.body.classList.remove('hdr-flou'); pose(0, true); }; V2.hdrMode = () => majMode();
  const mes = () => { const h = hdr(); if (!h) return; const v = h.offsetHeight; if (!v) return; H = v;
    const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden'; document.body.appendChild(t); top0 = t.offsetHeight; t.remove();
    document.documentElement.style.setProperty('--hdr-h', v + 'px'); document.documentElement.style.setProperty('--hdr-d', Math.max(0, v - top0) + 'px'); };
  const sur = () => document.body.classList.contains('hdr-sur');
  document.addEventListener('scroll', e => { const el = e.target; if (!el || !el.classList || !(el.classList.contains('hdr-sec') || (el.parentElement && el.parentElement.classList.contains('hdr-flex'))) || !sur()) return;
    const y = el.scrollTop, y0 = last.has(el) ? last.get(el) : y; last.set(el, y); document.body.classList.toggle('hdr-flou', y > 4);
    if (y <= 0) { pose(0, false); return; }
    if (el.scrollHeight - el.clientHeight < 160) return;
    if (y + el.clientHeight >= el.scrollHeight - 2 && y < y0) return; // rebond en bas de page
    const d = y - y0; if (d) dir = d > 0 ? 1 : -1; pose(off + d, false);
    clearTimeout(fin); fin = setTimeout(() => { if (off > 0 && off < H - top0) pose(dir > 0 && y > H ? H : 0, true); }, 140); }, { capture: true, passive: true });
  const majMode = () => { const ban = document.getElementById('collective-hero-banner'); const banOn = ban && !ban.classList.contains('hidden');
    let on = false; SUR.concat(FLEX).forEach(id => { const x = document.getElementById(id); if (x && !x.classList.contains('hidden')) on = true; });
    on = (on && !banOn) || document.body.classList.contains('cdo-ouvert'); if (on !== sur()) { document.body.classList.toggle('hdr-sur', on); } if (!on && off) pose(0, true); };
  const demarre = () => { const h = hdr(), m = document.querySelector('main'); if (!h || !m) return setTimeout(demarre, 400);
    SUR.forEach(id => { const x = document.getElementById(id); if (x) x.classList.add('hdr-sec'); }); FLEX.forEach(id => { const x = document.getElementById(id); if (x) x.classList.add('hdr-flex'); });
    try { new ResizeObserver(() => mes()).observe(h); } catch (e) {} mes(); setInterval(mes, 2000);
    const mo = new MutationObserver(majMode); m.querySelectorAll(':scope>section').forEach(x => mo.observe(x, { attributes: true, attributeFilter: ['class'] }));
    const ban = document.getElementById('collective-hero-banner'); if (ban) mo.observe(ban, { attributes: true, attributeFilter: ['class'] });
    majMode(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarre); else demarre();
  const g0 = window.go; if (typeof g0 === 'function') window.go = function () { V2.hdrMontre(); return g0.apply(this, arguments); };
  document.addEventListener('visibilitychange', () => V2.hdrMontre());
})();

// v417 : messages vocaux façon WhatsApp — appui = enregistre, glisser à gauche = annuler, glisser vers le haut = verrouiller,
// onde de la voix en direct, micro gardé prêt quelques minutes (iPhone : une seule autorisation tant que l'appli reste ouverte)
(() => {
  const MAXS = 120, GARDE = 3 * 60 * 1000;
  let relache = null;
  const micLibere = () => { clearTimeout(relache); const f = V2._micFlux; V2._micFlux = null; if (f) try { f.getTracks().forEach(t => t.stop()); } catch (e) {} };
  V2.micLibere = micLibere;
  const micPrend = async () => { const f = V2._micFlux; if (f && f.getAudioTracks().some(t => t.readyState === 'live')) return f;
    const n = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); V2._micFlux = n; return n; };
  const garde = () => { clearTimeout(relache); relache = setTimeout(micLibere, GARDE); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && !V2._voc) micLibere(); });
  (() => { const p0 = V2.cabPlein; if (typeof p0 === 'function') V2.cabPlein = on => { if (!on && !V2._voc) micLibere(); return p0(on); }; })();
  const vib = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  V2.cabVocDown = async ev => {
    if (ev.cancelable) ev.preventDefault();
    if (V2._voc) { if (V2._voc.verrou) return; if (V2._voc.fin) V2._voc.fin(false); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) return alert('Ce téléphone ne permet pas d’enregistrer un message vocal dans l’appli.');
    const btn = ev.target.closest && ev.target.closest('.cab-mic'), row = btn && btn.closest('.cab-row'); if (!row) return;
    const pt = ev.touches ? ev.touches[0] : ev; const V = V2._voc = { x0: pt.clientX, y0: pt.clientY, t0: Date.now(), fini: false, annule: false, verrou: false, pics: [], rec: null };
    row.classList.add('wa-on');
    row.insertAdjacentHTML('beforeend', `<div class="wa-rec"><span class="wa-pt"></span><b class="wa-t">0:00</b><canvas class="wa-onde" width="300" height="56"></canvas><span class="wa-gl">‹ Glisser pour annuler</span>
      <button type="button" class="wa-pb" aria-label="Supprimer l’enregistrement"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg></button></div>
      <div class="wa-lock"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><i>⌃</i></div>
      <button type="button" class="wa-env" aria-label="Envoyer le message vocal"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button>`);
    const zone = row.querySelector('.wa-rec'), lock = row.querySelector('.wa-lock'), cv = row.querySelector('.wa-onde'), gl = row.querySelector('.wa-gl');
    const fin = annuler => { if (V.fini) return; V.fini = true; V.annule = annuler; nettoie(); clearInterval(V.tm); cancelAnimationFrame(V.raf);
      try { V.src && V.src.disconnect(); } catch (e) {}
      if (annuler) { zone.classList.add('wa-jete'); vib([20, 40, 20]); }
      setTimeout(() => { row.classList.remove('wa-on', 'wa-verrou'); row.querySelectorAll('.wa-rec,.wa-lock,.wa-env').forEach(x => x.remove()); }, annuler ? 380 : 0);
      if (V.rec && V.rec.state !== 'inactive') try { V.rec.stop(); } catch (e) {} else V2._voc = null;
      garde(); };
    V.fin = fin;
    const mv = e2 => { if (V.fini || V.verrou) return; const p = e2.touches ? e2.touches[0] : e2; const dx = Math.min(0, p.clientX - V.x0), dy = Math.min(0, p.clientY - V.y0);
      gl.style.transform = `translateX(${Math.max(-120, dx)}px)`; gl.style.opacity = String(1 + Math.max(-120, dx) / 160);
      lock.style.transform = `translateY(${Math.max(-60, dy)}px)`; lock.classList.toggle('wa-pret', dy < -50);
      if (dx < -120) fin(true);
      else if (dy < -70) { V.verrou = true; row.classList.add('wa-verrou'); lock.style.transform = ''; vib(15); } };
    const up = () => { if (V.fini || V.verrou) return; fin(false); };
    const cancel = () => { if (V.fini || V.verrou) return; fin(!V.rec); };
    const opts = { passive: true };
    window.addEventListener('pointermove', mv, opts); window.addEventListener('touchmove', mv, opts);
    window.addEventListener('pointerup', up); window.addEventListener('touchend', up); window.addEventListener('pointercancel', cancel); window.addEventListener('touchcancel', cancel);
    const nettoie = () => { window.removeEventListener('pointermove', mv, opts); window.removeEventListener('touchmove', mv, opts); window.removeEventListener('pointerup', up); window.removeEventListener('touchend', up); window.removeEventListener('pointercancel', cancel); window.removeEventListener('touchcancel', cancel); };
    V.nettoie = nettoie;
    row.querySelector('.wa-pb').onclick = e3 => { e3.stopPropagation(); fin(true); };
    row.querySelector('.wa-env').onclick = e3 => { e3.stopPropagation(); fin(false); };
    V.tm = setInterval(() => { const s2 = Math.floor((Date.now() - V.t0) / 1000); const t = row.querySelector('.wa-t'); if (t) t.textContent = mmss(s2); if (s2 >= MAXS) fin(false); }, 250);
    let flux; try { flux = await micPrend(); } catch (e) { fin(true); V2._voc = null; return alert('Le micro n’est pas autorisé pour l’appli. Autorise-le dans les réglages du téléphone, puis reste appuyé sur le micro pour parler.'); }
    if (V.fini) { V2._voc = null; if (!V.annule && Date.now() - V.t0 < 700) V2.toast && V2.toast('Reste appuyé sur le micro pour parler'); return; }
    vib(25); V.t0 = Date.now();
    // onde en direct
    try { const AC = window.AudioContext || window.webkitAudioContext; V2._ac = V2._ac || new AC(); if (V2._ac.state === 'suspended') V2._ac.resume();
      const an = V2._ac.createAnalyser(); an.fftSize = 512; V.src = V2._ac.createMediaStreamSource(flux); V.src.connect(an); const buf = new Uint8Array(an.fftSize);
      const g = cv.getContext('2d'), barres = []; let tPic = 0;
      const dessine = () => { an.getByteTimeDomainData(buf); let m = 0; for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128)); const v = Math.min(1, m / 70);
        const now = Date.now(); if (now - tPic > 90) { tPic = now; barres.push(v); if (barres.length > 50) barres.shift(); V.pics.push(v); }
        g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = '#235946'; const W = 6; for (let i = 0; i < barres.length; i++) { const h = Math.max(4, barres[i] * cv.height); const x = cv.width - (barres.length - i) * W; g.beginPath(); g.roundRect ? g.roundRect(x, (cv.height - h) / 2, 3.5, h, 2) : g.rect(x, (cv.height - h) / 2, 3.5, h); g.fill(); }
        V.raf = requestAnimationFrame(dessine); };
      dessine(); } catch (e) {}
    const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(x => { try { return MediaRecorder.isTypeSupported(x); } catch (e) { return false; } }) || '';
    const rec = V.rec = new MediaRecorder(flux, Object.assign({ audioBitsPerSecond: 24000 }, type ? { mimeType: type } : {})), morceaux = [];
    rec.ondataavailable = e3 => { if (e3.data && e3.data.size) morceaux.push(e3.data); };
    rec.onstop = async () => { V2._voc = null; if (V.annule) return; const dur = Math.round((Date.now() - V.t0) / 1000);
      if (dur < 1) { V2.toast && V2.toast('Reste appuyé sur le micro pour parler'); return; }
      const blob = new Blob(morceaux, { type: rec.mimeType || type || 'audio/webm' }); if (blob.size > 600000) return alert('Message trop long : 2 minutes au maximum.');
      const n = 36, p = V.pics, w = Array.from({ length: n }, (_, i) => { const a = Math.floor(i * p.length / n), b = Math.max(a + 1, Math.floor((i + 1) * p.length / n)); let m = 0; for (let j = a; j < b && j < p.length; j++) m = Math.max(m, p[j]); return Math.round(m * 9); }).join('');
      const d = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
      vib(15); V2.cabEnvoyer({ au: { d: dur, ty: (blob.type || '').split(';')[0], w }, audio: d }); };
    rec.start(500);
  };

  // lecture : onde du message, avancer du doigt, vitesse ×1 / ×1,5 / ×2
  const VIT = [1, 1.5, 2]; const vitesse = () => { try { return Number(localStorage.getItem('acca_cab_vit')) || 1; } catch (e) { return 1; } };
  V2.cabAuHtml = (cid, id, x) => { if (!x.au) return ''; const d = Number(x.au.d) || 0, e = V2.esc;
    const w = String(x.au.w || '').length >= 10 ? String(x.au.w) : Array.from({ length: 36 }, (_, i) => String(2 + Math.round(3 * Math.abs(Math.sin(i * 1.7 + d))))).join('');
    const barres = w.split('').map(c => `<i style="height:${Math.max(12, Number(c) * 11)}%"></i>`).join('');
    const v = vitesse();
    return `<div class="cab-au" data-auc="${e(cid)}" data-aui="${e(id)}"><button type="button" class="cab-au-p" aria-label="Écouter le message vocal" onclick="event.stopPropagation();V2.cabJouer('${e(cid)}','${e(id)}',this.parentElement)">▶</button><span class="cab-au-w wa-w">${barres}</span><span class="wa-info"><small class="wa-dur">${mmss(d)}</small><button type="button" class="wa-vit" onclick="event.stopPropagation();V2.cabVitesse()">×${String(v).replace('.', ',')}</button></span></div>`; };
  V2.cabVitesse = () => { const v = vitesse(), n = VIT[(VIT.indexOf(v) + 1) % VIT.length]; try { localStorage.setItem('acca_cab_vit', String(n)); } catch (e) {}
    document.querySelectorAll('.wa-vit').forEach(b => b.textContent = '×' + String(n).replace('.', ',')); if (V2._cabAudio) V2._cabAudio.playbackRate = n; };
  const peint = (el, r) => { const bs = el.querySelectorAll('.wa-w i'), k = Math.round(r * bs.length); bs.forEach((b, i) => b.classList.toggle('lu', i < k)); };
  V2.cabJouer = async (cid, id, el, depart) => {
    try { if (V2._cabAudio) { const memeId = V2._cabAudioId === id; if (!V2._cabAudio.paused) { V2._cabAudio.pause(); if (memeId && depart == null) return; } else if (memeId && depart == null && V2._cabAudio.currentTime > 0 && !V2._cabAudio.ended) { V2._cabAudio.play(); return; } } } catch (e) {}
    const p = el.querySelector('.cab-au-p'); let d = V2.CAB.au[id];
    if (!d) { p.textContent = '…'; try { d = (await fbRef.child(V2.cabPAu(cid) + '/' + id).once('value')).val(); } catch (e) {} if (typeof d !== 'string') { p.textContent = '▶'; return alert('Message vocal introuvable (pas de réseau ?).'); } V2.CAB.au[id] = d; }
    const a = new Audio(d); V2._cabAudio = a; V2._cabAudioId = id; a.playbackRate = vitesse(); p.textContent = '❚❚';
    const dur = () => (a.duration && isFinite(a.duration)) ? a.duration : (Number(el.querySelector('.wa-dur') && 0) || 0);
    const total = () => dur() || (Number((V2.CAB.m && 0)) || 0);
    a.ontimeupdate = () => { const t = dur(); const live = document.querySelector(`.cab-au[data-aui="${CSS.escape(id)}"]`) || el; if (t) peint(live, a.currentTime / t); const s = live.querySelector('.wa-dur'); if (s) s.textContent = mmss(Math.floor(a.currentTime)); };
    a.onpause = () => { const live = document.querySelector(`.cab-au[data-aui="${CSS.escape(id)}"]`) || el; const q = live.querySelector('.cab-au-p'); if (q) q.textContent = '▶'; };
    a.onplay = () => { const live = document.querySelector(`.cab-au[data-aui="${CSS.escape(id)}"]`) || el; const q = live.querySelector('.cab-au-p'); if (q) q.textContent = '❚❚'; };
    a.onended = () => { const live = document.querySelector(`.cab-au[data-aui="${CSS.escape(id)}"]`) || el; peint(live, 0); const q = live.querySelector('.cab-au-p'); if (q) q.textContent = '▶'; };
    if (depart != null) { const go = () => { try { a.currentTime = depart * dur(); } catch (e) {} }; if (dur()) go(); else a.addEventListener('loadedmetadata', go, { once: true }); }
    a.play().catch(() => { p.textContent = '▶'; alert('Ce téléphone ne sait pas lire ce message vocal.'); }); void total;
  };
  // toucher l'onde = aller à cet endroit du message (le reste de la bulle garde l'appui long pour le menu)
  document.addEventListener('click', ev => { const w = ev.target.closest && ev.target.closest('#cab-msgs .wa-w'); if (!w) return; ev.stopPropagation(); ev.preventDefault();
    const el = w.closest('.cab-au'), r = w.getBoundingClientRect(), x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    if (V2._cabAudio && V2._cabAudioId === el.dataset.aui && V2._cabAudio.duration && isFinite(V2._cabAudio.duration)) { V2._cabAudio.currentTime = x * V2._cabAudio.duration; peint(el, x); if (V2._cabAudio.paused) V2._cabAudio.play(); }
    else V2.cabJouer(el.dataset.auc, el.dataset.aui, el, x); }, true);
  // micro : plus de loupe ni de sélection quand on reste appuyé (iPhone)
  document.addEventListener('touchstart', ev => { const m = ev.target.closest && ev.target.closest('.cab-mic'); if (m && ev.cancelable) { ev.preventDefault(); if (!V2._voc) V2.cabVocDown(ev); } }, { passive: false, capture: true });
})();
(() => { const c0 = V2.cabConvHtml; V2.cabConvHtml = cid => c0(cid).replace('onpointerdown="V2.cabVocDown(event)"', 'onpointerdown="if(event.pointerType!==\'touch\')V2.cabVocDown(event)"'); })();

// v417 : l'appli colle aux quatre bords de l'écran dès l'ouverture (iPhone donne parfois une hauteur trop courte au lancement)
(() => { const marque = () => { document.body && document.body.classList.toggle('ios-app', navigator.standalone === true); }; marque(); document.addEventListener('DOMContentLoaded', marque); })();
// v420 : dans l'accueil du chat, les onglets restent en bas ; ils se rangent seulement dans une conversation
(() => { const maj = () => document.body.classList.toggle('chat-conv', !!(V2.CAB && V2.CAB.vue && V2.CAB.vue !== 'accueil'));
  const r0 = V2.cabRendu; V2.cabRendu = function () { const r = r0.apply(this, arguments); maj(); return r; };
  const o0 = V2.cabOuvrir; V2.cabOuvrir = function () { const r = o0.apply(this, arguments); maj(); return r; };
  const b0 = V2.cabRetour; V2.cabRetour = function () { const r = b0.apply(this, arguments); maj(); document.body.classList.remove('nav-sortie'); return r; };
  maj(); })();

// v421 : place prise par la barre d'onglets (mesurée), pour que le contenu passe derrière sans espace vide
(() => { const mes = () => { const n = document.getElementById('nav'); if (!n) return; const r = n.getBoundingClientRect(); if (!r.height || getComputedStyle(n).display === 'none') return; document.documentElement.style.setProperty('--nav-esp', Math.round(window.innerHeight - r.top) + 'px'); };
  const go = () => { const n = document.getElementById('nav'); if (!n) return setTimeout(go, 400); try { new ResizeObserver(mes).observe(n); } catch (e) {} mes(); window.addEventListener('resize', mes); setInterval(mes, 2000); };
  go(); })();

// v422 : Mon Carnet d'Or s'ouvre en page, sous l'en-tête de l'appli (qui se range au défilement), avec « ‹ Retour »
(() => { const o0 = V2.apOpen, c0 = V2.apClose;
  V2.apOpen = async function () { document.body.classList.add('cdo-ouvert'); V2.hdrMontre && V2.hdrMontre(); const r = await o0.apply(this, arguments); V2.hdrMode && V2.hdrMode(); return r; };
  V2.apClose = function () { const r = c0.apply(this, arguments); document.body.classList.remove('cdo-ouvert'); V2.hdrMontre && V2.hdrMontre(); V2.hdrMode && V2.hdrMode(); return r; };
  const g0 = window.go; if (typeof g0 === 'function') window.go = function () { if (document.getElementById('v2-ap')) V2.apClose(); return g0.apply(this, arguments); };
})();

// v423 : notifications sans démarche — au premier toucher, la question du téléphone ; déjà autorisé → abonnement tout seul
(() => {
  const loggue = () => { try { return Boolean(getCurrentHunter() || isChiefAuthenticated()); } catch (e) { return false; } };
  const abonne = async () => { try { if (!V2.pushSupported() || Notification.permission !== 'granted' || !loggue() || V2.adminOn) return;
      const reg = await V2.pushReg(); let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: V2.unb64(V2.PUSH_PUB) });
      await V2.pushSave(sub); try { V2.notifBandeau && V2.notifBandeau(); } catch (e) {} } catch (e) {} };
  V2.pushAuto = abonne;
  let demande = false;
  const auToucher = () => { if (demande) return; if (!V2.pushSupported() || Notification.permission !== 'default') return; demande = true;
    try { const p = Notification.requestPermission(); if (p && p.then) p.then(r => { if (r === 'granted') setTimeout(abonne, 300); try { V2.notifBandeau && V2.notifBandeau(); } catch (e) {} }); } catch (e) {} };
  document.addEventListener('click', auToucher, true); document.addEventListener('touchend', auToucher, true);
  setTimeout(abonne, 6000); setInterval(abonne, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(abonne, 2000); });
  // rappel sur l'accueil quand elles ne sont pas actives
  V2.notifBandeau = async () => { const acc = document.getElementById('v-accueil'); if (!acc || !loggue() || V2.adminOn) return; let b = document.getElementById('notif-bandeau');
    const sup = V2.pushSupported(), perm = sup ? Notification.permission : 'non', on = sup && perm === 'granted' && await (V2.pushIsOn ? V2.pushIsOn() : Promise.resolve(true));
    if (on || (!sup && !(V2.isIos && V2.isIos()))) { if (b) b.remove(); return; }
    const txt = !sup ? '🔔 Pour recevoir les notifications sur iPhone : Partager → « Sur l’écran d’accueil », puis ouvre l’appli depuis son icône.'
      : perm === 'denied' ? '🔕 Notifications bloquées sur ce téléphone. Réglages du téléphone → Notifications → Carnet d’Or → Autoriser.'
      : '🔔 Les notifications ne sont pas encore actives sur ce téléphone.';
    const btn = sup && perm !== 'denied' ? '<button type="button" onclick="event.stopPropagation();V2.pushEnable().then(()=>V2.notifBandeau())">Activer</button>' : '';
    if (!b) { b = document.createElement('div'); b.id = 'notif-bandeau'; acc.insertBefore(b, acc.firstChild); }
    const h = `<span>${txt}</span>${btn}`; if (b.innerHTML !== h) b.innerHTML = h; };
  setTimeout(() => V2.notifBandeau(), 4000); setInterval(() => V2.notifBandeau(), 20000);
  (() => { const r0 = window.renderAll; if (typeof r0 === 'function') window.renderAll = function () { const r = r0.apply(this, arguments); setTimeout(() => { if (!document.getElementById('notif-bandeau')) V2.notifBandeau(); }, 50); return r; }; })();
})();
// v423 : l'administrateur reçoit sur son téléphone les demandes de création d'équipe
(() => { const s0 = V2.adminStart; V2.adminStart = function () { const r = s0.apply(this, arguments); setTimeout(V2.adminAbonne, 800); return r; }; })();
V2.adminAbonne = async () => { try { if (!V2.adminOn || !V2.pushSupported()) return; if (Notification.permission === 'default') await Notification.requestPermission(); if (Notification.permission !== 'granted') return;
  const reg = await V2.pushReg(); let sub = await reg.pushManager.getSubscription(); if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: V2.unb64(V2.PUSH_PUB) });
  await V2.adminCall('/admin/abonner', { s: V2.adminSess(), did: String(getOrCreateDeviceId()), sub: sub.toJSON ? sub.toJSON() : sub }); } catch (e) {} };

// v424 : les noms de zones s'affichent en entier (hauteur ajustée)
setInterval(() => { document.querySelectorAll('#c-zone-list .zn-nom').forEach(t => { if (!t.dataset.h || t.dataset.h !== t.value) { t.dataset.h = t.value; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } }); }, 700);

// ===== v425 : bulles façon WhatsApp — coches d'envoi et de lecture, « Vu à … », couleur au choix ; profil dans les réglages du chat =====
V2.CAB_COUL = [['sauge', 'Sauge', '#DCEFE3'], ['vert', 'Vert', '#D9FDD3'], ['foret', 'Forêt', '#C5E0CF'], ['or', 'Doré', '#F6E7C1'], ['ciel', 'Ciel', '#D6ECFB'], ['rose', 'Rose', '#F9DDE5'], ['sable', 'Sable', '#ECE6DA']];
V2.cabCoul = () => { try { return localStorage.getItem('acca_cab_coul') || 'sauge'; } catch (e) { return 'sauge'; } };
V2.cabCoulSet = k => { try { localStorage.setItem('acca_cab_coul', k); } catch (e) {} V2.cabCoulApplique(); const f = document.getElementById('ocr-f'); if (f) f.querySelectorAll('.cab-coul button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); };
V2.cabCoulApplique = () => { const c = (V2.CAB_COUL.find(x => x[0] === V2.cabCoul()) || V2.CAB_COUL[0])[2]; document.documentElement.style.setProperty('--cab-moi', c); };
V2.cabCoulApplique();
V2.pfStatut = id => { const p = V2.PF[V2.pfCle(id)]; return p && p.st ? String(p.st) : ''; };
V2.pfStatutEdit = () => { const me = V2.moi(); if (!me) return; const x = prompt('Ton statut, vu dans le chat (ex. « Au poste 12 », « Dispo samedi ») — laisse vide pour l’enlever :', V2.pfStatut(me.id)); if (x === null) return; V2.pfEnregistrer({ st: x }); setTimeout(() => { if (document.getElementById('ocr-f')) V2.cabReglages(true); }, 600); };
const TIK = n => n === 1 ? '<svg class="cab-tik" width="15" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 6l3 3L11 2"/></svg>' : '<svg class="cab-tik" width="18" height="11" viewBox="0 0 19 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 6l3 3L11 2"/><path d="M7.5 8.6 8 9 14.5 2"/></svg>';
V2.cabDestinataires = cid => { const c = V2.CAB.conv[cid] || {}, me = V2.cabMoi(); if (c.type === 'prive') return 1; if (cid === V2.CAB_EQ) return 1; return Math.max(1, Object.keys(c.membres || {}).filter(k => k !== (me && me.k)).length); };
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => {
  let h = b0(cid, m, prec); const [id, x] = m, me = V2.cabMoi(), moi = me && x.a === me.k; if (!moi) return h;
  if (V2.CAB.att[id]) return h; // 🕓 en attente de réseau : déjà affiché
  const vus = V2.cabVuPar(cid, x), tous = vus.length >= V2.cabDestinataires(cid);
  const tik = vus.length ? `<span class="cab-tks${tous ? ' lu' : ''}" aria-label="${tous ? 'Lu' : 'Vu par certains'}">${TIK(2)}</span>` : `<span class="cab-tks" aria-label="Envoyé">${TIK(1)}</span>`;
  h = h.replace(/(<span class="cab-h">[^<]*)(<\/span>)/, (a, p1, p2) => p1 + tik + p2);
  // sous le dernier message : « Vu à 18:32 » (privé) ou « Vu par … »
  const c = V2.CAB.conv[cid] || {}; if (c.type === 'prive' && vus.length) { const t = Number((V2.CAB.lu[cid] || {})[vus[0]]) || 0; h = h.replace(/<div class="cab-vu">[^<]*<\/div>/, `<div class="cab-vu">Vu ${new Date(t).toDateString() === new Date().toDateString() ? 'à ' + new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'le ' + new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</div>`); }
  return h; }; })();
// statut sous le nom dans les messages privés
(() => { const v0 = V2.cabVuTxt; V2.cabVuTxt = k => { const st = V2.pfStatut(k), h = V2.cabH(k), st2 = st || (h ? V2.pfStatut(h.id) : ''); const r = v0(k); return st2 ? st2 + ' · ' + r : r; }; })();
// réglages du chat : Mon profil + couleur de mes bulles
(() => { const r0 = V2.cabReglages; V2.cabReglages = maj => { r0(maj); try { const f = document.getElementById('ocr-f'); if (!f || f.querySelector('.cab-prof')) return; const me = V2.moi(); if (!me) return; const e = V2.esc;
  const sec = f.querySelector('.cab-sec'); if (!sec) return;
  const sn = V2.pfSurnom(me.id), st = V2.pfStatut(me.id), cou = V2.cabCoul();
  sec.insertAdjacentHTML('beforebegin', `<div class="cab-sec">Mon profil</div>
    <div class="cab-prof"><button type="button" class="cab-prof-ph" onclick="V2.pfChoisir()" aria-label="Changer ma photo">${V2.pfAv(me.id, 64, hn(me))}<i>📷</i></button>
      <div class="cab-prof-t"><b>${e(hn(me))}</b>
        <button type="button" onclick="V2.pfSurnomEdit();setTimeout(()=>V2.cabReglages(true),600)">${sn ? '« ' + e(sn) + ' » · modifier' : '+ Ajouter un surnom'}</button>
        <button type="button" onclick="V2.pfStatutEdit()">${st ? '💬 ' + e(st) + ' · modifier' : '+ Ajouter un statut'}</button></div></div>
    <div class="cab-sec">Couleur de mes bulles</div>
    <div class="cab-coul">${V2.CAB_COUL.map(([k, n, c]) => `<button type="button" data-k="${k}" class="${k === cou ? 'on' : ''}" onclick="V2.cabCoulSet('${k}')" aria-label="${n}"><i style="background:${c}"></i><small>${n}</small></button>`).join('')}</div>`);
} catch (e) {} }; })();
(() => { const r0 = V2.pfRedessine; V2.pfRedessine = function () { const r = r0.apply(this, arguments); try { if (document.body.classList.contains('chat-plein') && !V2._voc) V2.cabRendu(); } catch (e) {} return r; }; })();

// v426 : dans les groupes, chaque chasseur a son nom d'une couleur à lui (toujours la même)
V2.CAB_NCOL = ['#b45309', '#0f766e', '#7c3aed', '#be123c', '#1d4ed8', '#15803d', '#a16207', '#c2410c', '#0e7490', '#9d174d', '#4d7c0f', '#6d28d9'];
V2.cabNomCoul = k => { let h = 0; for (const c of String(k || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return V2.CAB_NCOL[h % V2.CAB_NCOL.length]; };
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => { const h = b0(cid, m, prec), x = m[1]; return h.replace('<b class="cab-n">', `<b class="cab-n" style="color:${V2.cabNomCoul(x.a)}">`); }; })();
// v426 : après un changement de photo, de surnom ou de statut, les réglages du chat ouverts se mettent à jour
(() => { const e0 = V2.pfEnregistrer; V2.pfEnregistrer = async function () { const r = await e0.apply(this, arguments); try { const f = document.getElementById('ocr-f'); if (f && f.querySelector('.cab-prof')) V2.cabReglages(true); } catch (e) {} return r; }; })();
// v430 : ronds façon WhatsApp — initiales sur une couleur propre à chacun (ou la photo), aussi dans les messages privés
(() => { const a0 = V2.pfAv; V2.pfAv = (id, taille, nom) => { const h = a0(id, taille, nom); if (/<img /.test(h)) return h; const c = V2.cabNomCoul ? V2.cabNomCoul(V2.pfCle(id)) : '#235946'; return h.replace('<span class="pf-av" style="', `<span class="pf-av pf-ini" style="background:linear-gradient(${c}24,${c}24),#fffdf8;color:${c};`); }; })();
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => { const h = b0(cid, m, prec), x = m[1], me = V2.cabMoi(), moi = me && x.a === me.k, c = V2.CAB.conv[cid] || V2.CAB._brouillon || {};
  if (moi || c.type !== 'prive' || /class="cab-av"/.test(h)) return h;
  const suite = /class="cab-l [^"]*suite/.test(h.slice(0, 80));
  return h.replace(/^(\s*<div class="cab-l[^"]*">)/, `$1<span class="cab-av">${suite ? '' : V2.pfAv((V2.cabH(x.a) || {}).id || x.a, 34, x.n)}</span>`); }; })();


// ===== v432 : le chef ajoute un chasseur déjà inscrit dans une autre équipe → reconnu par son mail (ou téléphone + nom), il garde son code =====
V2.hcAuth = () => { const a = V2.pushAuth ? V2.pushAuth() : null; if (!a) return null; return { root: ROOT_NAME, admin: a.admin, s: a.s, cid: a.id, secret: a.secret }; };
V2._hconnu = null;
V2.hcVerifie = async () => {
  const z = document.getElementById('c-hconnu'), mail = ($('c-hmail') && $('c-hmail').value.trim()) || '', tel = ($('c-htel') && $('c-htel').value.trim()) || '';
  const pre = ($('c-hpre') && $('c-hpre').value.trim()) || '', nom = ($('c-hnom') && $('c-hnom').value.trim()) || '', a = V2.hcAuth();
  const cle = [mail, tel, pre, nom].join('|'); if (cle === V2._hcCle) return; V2._hcCle = cle;
  V2._hconnu = null; if (z) { z.className = 'hc-z'; z.innerHTML = ''; } const pin = $('c-hpin'); if (pin) { pin.disabled = false; pin.placeholder = '4 à 6 chiffres'; }
  if (!a || (!/@/.test(mail) && String(tel).replace(/\D/g, '').length < 9)) return;
  if (z) z.innerHTML = '<span class="hc-att">Recherche dans Carnet d’Or…</span>';
  let x = {}; try { x = await V2.wcall('/deja-connu', { ...a, email: mail, tel, prenom: pre, nom }); } catch (e) { if (z) z.innerHTML = ''; return; }
  if (!z) return; if (!x.ok || !x.connu) { z.innerHTML = x.status === 404 || x.status === 405 ? '' : '<span class="hc-att">Nouveau dans Carnet d’Or : un code lui sera donné.</span>'; return; }
  V2._hconnu = { mail, tel }; z.className = 'hc-z ok';
  z.innerHTML = `✓ <b>${V2.esc(x.prenom + ' ' + x.nom)}</b> utilise déjà Carnet d’Or dans une autre équipe${x.parMail ? '' : ' (reconnu par son téléphone)'}. Il gardera <b>son code habituel</b> : rien à lui donner, l’équipe apparaîtra dans « Mes équipes ».`;
  if (pin) { pin.value = ''; pin.disabled = true; pin.placeholder = 'Son code habituel'; }
};
document.addEventListener('change', ev => { if (ev.target && ['c-hmail', 'c-htel', 'c-hpre', 'c-hnom'].includes(ev.target.id)) V2.hcVerifie(); }, true);
document.addEventListener('focusout', ev => { if (ev.target && ['c-hmail', 'c-htel'].includes(ev.target.id)) V2.hcVerifie(); }, true);
// zone d'information sous les champs mail / code du formulaire
setInterval(() => { const m = document.getElementById('c-hmail'); if (!m || document.getElementById('c-hconnu')) return; const f = m.closest('form'); if (!f) return; const d = document.createElement('div'); d.id = 'c-hconnu'; d.className = 'hc-z'; const w = m.parentElement && m.parentElement !== f ? m.parentElement : m; w.insertAdjacentElement('afterend', d); }, 800);
(() => { const go = () => { if (typeof ChiefConsole === 'undefined' || !ChiefConsole.addHunter) return setTimeout(go, 500); const a0 = ChiefConsole.addHunter;
  ChiefConsole.addHunter = function (e) { const connu = V2._hconnu, avant = new Set((s.hunters || []).map(h => h && String(h.id))); const al = window.alert;
    if (connu) window.alert = () => {}; let r; try { r = a0.apply(this, arguments); } finally { window.alert = al; }
    const n = (s.hunters || []).find(h => h && !avant.has(String(h.id))); V2._hconnu = null;
    if (n && connu) { const a = V2.hcAuth(); alert(`Chasseur ajouté : ${n.prenom || ''} ${n.nom || ''}. Il est déjà dans Carnet d’Or : il garde son code habituel et retrouvera votre équipe dans « Mes équipes ».`);
      let essai = 0; const lie = async () => { essai++; try { const x = await V2.wcall('/lier-code', { ...a, id: String(n.id) }); if (x.ok && x.lie) { V2.toast && V2.toast('✓ ' + (n.prenom || '') + ' garde son code habituel'); return; } if (x.status === 404 && essai < 5) return setTimeout(lie, 3000 * essai); } catch (err) { if (essai < 5) setTimeout(lie, 3000 * essai); } };
      setTimeout(lie, 2500); }
    return r; }; }; go(); })();

// ===== v433 : création d'équipe validée par l'administrateur — suivi chez le demandeur, décision dans Administration =====
V2.eqAttente = () => { try { return JSON.parse(localStorage.getItem('acca_eq_attente_v1') || 'null'); } catch (e) { return null; } };
V2.eqAttentePaint = async force => { const d = V2.eqAttente(), b = document.getElementById('signup-state'); if (!d || !b) return;
  const show = (txt, bg, col) => { b.textContent = txt; b.style.background = bg; b.style.color = col; b.classList.remove('hidden'); };
  if (!d.etat || d.etat === 'attente') show('⏳ Demande de création de l’équipe « ' + d.equipe + ' » envoyée. L’administrateur de Carnet d’Or doit la valider : vous pourrez ensuite vous connecter avec votre adresse mail et votre code PIN.', '#fef3c7', '#7c2d12');
  if (!force && Date.now() - (V2._eqaAt || 0) < 20000) return; V2._eqaAt = Date.now(); if (!navigator.onLine) return;
  let x = {}; try { x = await V2.wcall('/equipe-etat', { id: d.id, email: d.email }); } catch (e) { return; }
  if (x.etat && x.etat !== d.etat) { d.etat = x.etat; try { localStorage.setItem('acca_eq_attente_v1', JSON.stringify(d)); } catch (e) {} }
  if (d.etat === 'acceptee') show('✅ L’équipe « ' + d.equipe + ' » est créée. Connectez-vous avec votre adresse mail et votre code PIN.', '#dcfce7', '#14532d');
  else if (d.etat === 'refusee') show('La création de l’équipe « ' + d.equipe + ' » n’a pas été acceptée.', '#fee2e2', '#7f1d1d'); };
setInterval(() => { const d = V2.eqAttente(); if (!d) return; let lg = false; try { lg = Boolean(getCurrentHunter() || isChiefAuthenticated()); } catch (e) {} if (lg && d.etat === 'acceptee') { try { localStorage.removeItem('acca_eq_attente_v1'); } catch (e) {} return; } if (!lg) V2.eqAttentePaint(false); }, 5000);
// Administration : les équipes à valider en premier
(() => { const o0 = V2.adminOpen; V2.adminOpen = async function () { const r = await o0.apply(this, arguments); try { if (V2.adminOn && document.getElementById('adm-list')) V2.adminEqPaint(); } catch (e) {} return r; }; })();
V2.adminEqPaint = async () => { const list = document.getElementById('adm-list'); if (!list) return; let z = document.getElementById('adm-eq'); if (!z) { z = document.createElement('div'); z.id = 'adm-eq'; list.parentNode.insertBefore(z, list); }
  let x = {}; try { x = await V2.adminCall('/admin/equipes-attente', { s: V2.adminSess() }); } catch (e) { return; }
  if (!x.ok || !x.demandes || !x.demandes.length) { z.innerHTML = ''; return; } const e = V2.esc;
  z.innerHTML = `<div class="sheet-alt space-y-2" style="border:2px solid #b85d19;margin-bottom:8px"><div class="font-extrabold text-sm text-[#7c2d12]">🛡️ Équipes à valider (${x.demandes.length})</div>` + x.demandes.map(d => `<div style="background:#fff;border-radius:12px;padding:8px 10px"><b class="text-sm text-[#13251e]">« ${e(d.equipe)} »</b> · ${e(d.commune || d.insee)}<div class="text-[12px] text-slate-600">${e(d.prenom + ' ' + d.nom)} · ${e(d.email)}${d.telephone ? ' · ' + e(d.telephone) : ''}</div><div class="flex gap-1.5 mt-1.5"><button type="button" class="btn text-xs py-1.5 flex-1" onclick="V2.adminEqDecider('${e(d.id)}',true,this)">✓ Accepter</button><button type="button" class="btn btn-soft text-xs py-1.5 flex-1" onclick="V2.adminEqDecider('${e(d.id)}',false,this)">Refuser</button></div></div>`).join('') + '</div>'; };
V2.adminEqDecider = async (id, ok, b) => { if (!ok && !confirm('Refuser la création de cette équipe ?')) return; if (b) b.disabled = true;
  let x = {}; try { x = await V2.adminCall('/admin/equipe-decider', { s: V2.adminSess(), id, ok }); } catch (e) { x = {}; }
  if (!x.ok) { if (b) b.disabled = false; return alert(x.error ? 'Impossible : ' + x.error + '.' : 'Pas de réseau : réessaie.'); }
  V2.toast && V2.toast(ok ? '✓ Équipe créée' : 'Demande refusée'); V2.adminEqPaint(); };

// v434 : une équipe ajoutée (hors équipe historique de Mosset) porte son propre nom partout : carnet de battue, feuille, livret…
(() => { const fixe = () => { try { if (typeof ACTIVE_TEAM === 'undefined' || !ACTIVE_TEAM || IS_MOSSET_ROOT) return; const nom = V2.teamName && V2.teamName(); if (!nom) return;
    const parDefaut = !s.name || /^ACCA\s/i.test(String(s.name)) && (stripAccents(String(s.name)) === stripAccents('ACCA ' + String(s.commune || '').split(' (')[0]) || /^ACCA MOSSET$/i.test(String(s.name)));
    if (parDefaut && s.name !== nom) { s.name = nom; try { s.updatedAt = Date.now(); persistLocalStateNow(); saveState({ immediate: true }); } catch (e) {} try { renderAll(); } catch (e) {} } } catch (e) {} };
  setTimeout(fixe, 3000); setInterval(fixe, 15000); })();

// ===== v436 : import de zones plus simple — GPX/KML/GeoJSON/KMZ, tracés ouverts acceptés, aperçu sur la carte avant d'enregistrer =====
V2.impLignes = (name, txt) => { // tracés ouverts (fichier GPX d'une marche autour de la zone) : on les ferme automatiquement
  const out = [], n = String(name || '').toLowerCase(), pt = (la, lo) => [+Number(la).toFixed(6), +Number(lo).toFixed(6)];
  const fin = (r, nm) => { r = r.filter(p => isFinite(p[0]) && isFinite(p[1])); if (r.length < 3) return; if (r.length > 300) { const k = Math.ceil(r.length / 300); r = r.filter((_, i) => i % k === 0); } out.push({ kind: 'zone', nom: nm, pts: r, ouvert: true }); };
  try {
    if (/\.(geo)?json$/.test(n) || /^\s*\{/.test(txt)) { const j = JSON.parse(txt), f = j.type === 'FeatureCollection' ? j.features : j.type === 'Feature' ? [j] : [{ geometry: j, properties: {} }];
      f.forEach((x, i) => { const g = x && x.geometry, nm = (x.properties && (x.properties.nom || x.properties.name)) || 'Zone ' + (i + 1); if (!g) return; const L0 = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []; L0.forEach((c, k) => fin((c || []).map(q => pt(q[1], q[0])), nm + (L0.length > 1 ? ' ' + (k + 1) : ''))); }); return out; }
    const x = new DOMParser().parseFromString(txt, 'application/xml'), tx = (el, t) => { const e = el.getElementsByTagName(t)[0]; return e ? e.textContent.trim() : ''; };
    if (x.getElementsByTagName('kml').length) { [...x.getElementsByTagName('Placemark')].forEach((pm, i) => [...pm.getElementsByTagName('LineString')].forEach(ls => fin(tx(ls, 'coordinates').split(/\s+/).map(c => c.split(',')).filter(c => c.length >= 2).map(c => pt(c[1], c[0])), tx(pm, 'name') || 'Zone ' + (i + 1)))); return out; }
    if (x.getElementsByTagName('gpx').length) { [...x.getElementsByTagName('trk')].forEach((t, i) => { const pts = [...t.getElementsByTagName('trkpt')].map(e => pt(e.getAttribute('lat'), e.getAttribute('lon'))); fin(pts, tx(t, 'name') || 'Zone ' + (i + 1)); });
      [...x.getElementsByTagName('rte')].forEach((t, i) => fin([...t.getElementsByTagName('rtept')].map(e => pt(e.getAttribute('lat'), e.getAttribute('lon'))), tx(t, 'name') || 'Zone ' + (i + 1))); }
  } catch (e) {} return out; };
(() => { const p0 = V2.impParse; V2.impParse = (name, txt) => { let a = []; try { a = p0(name, txt); } catch (e) { a = []; if (!/(gpx|kml|json|\{)/i.test(String(name) + txt.slice(0, 200))) throw e; }
  // un tracé déjà pris comme zone fermée n'est pas repris deux fois
  const cles = new Set(a.filter(o => o.kind === 'zone').map(o => o.pts.length + '|' + o.pts[0])); V2.impLignes(name, txt).forEach(o => { if (!cles.has(o.pts.length + '|' + o.pts[0]) && !a.some(z => z.kind === 'zone' && z.nom === o.nom && Math.abs(z.pts.length - o.pts.length) < 3)) a.push(o); });
  return a; }; })();
// KMZ : fichier KML compressé (zip) — lu directement
V2.kmzTexte = async buf => { const u = new Uint8Array(buf), dv = new DataView(buf); let o = 0;
  while (o + 30 <= u.length && dv.getUint32(o, true) === 0x04034b50) { const meth = dv.getUint16(o + 8, true), csz = dv.getUint32(o + 18, true), nl = dv.getUint16(o + 26, true), xl = dv.getUint16(o + 28, true), nom = new TextDecoder().decode(u.slice(o + 30, o + 30 + nl)), d0 = o + 30 + nl + xl, data = u.slice(d0, d0 + csz);
    if (/\.kml$/i.test(nom)) { if (meth === 0) return new TextDecoder().decode(data); if (meth === 8 && window.DecompressionStream) { const s0 = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return await new Response(s0).text(); } throw new Error('KMZ non pris en charge sur ce téléphone : enregistre-le en .kml'); }
    o = d0 + csz; } throw new Error('aucun fichier KML dans ce KMZ'); };
V2.impPick = () => { let i = document.getElementById('imp-fichier'); if (i) i.remove(); i = document.createElement('input'); i.type = 'file'; i.id = 'imp-fichier';
  // sur iPhone, un filtre de types grise les GPX/KML : on accepte tout et on vérifie après
  if (!(V2.isIos && V2.isIos())) i.accept = '.kml,.kmz,.gpx,.geojson,.json,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz,application/gpx+xml,application/geo+json';
  i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const f = i.files && i.files[0]; i.remove(); if (!f) return; if (f.size > 8e6) return alert('Fichier trop lourd (8 Mo maximum).');
    let txt = ''; try { txt = /\.kmz$/i.test(f.name) ? await V2.kmzTexte(await f.arrayBuffer()) : await f.text(); } catch (e) { return alert('Impossible de lire ce fichier : ' + (e.message || e)); }
    try { V2._imp = V2.impParse(f.name.replace(/\.kmz$/i, '.kml'), txt); } catch (e) { return alert('Impossible de lire ce fichier (' + (e.message || e) + '). Formats acceptés : GPX, KML, KMZ, GeoJSON.'); }
    if (!V2._imp.length) return alert('Aucune zone ni point trouvé dans ce fichier.');
    V2._imp.forEach(o => { o.on = true; o.t = o.kind === 'zone' ? 'battue' : 'poi'; }); V2.impShow(f.name); });
  i.click(); };
// aperçu sur une petite carte dans la fenêtre d'import
(() => { const s0 = V2.impShow; V2.impShow = fname => { s0(fname); try { const mc = document.getElementById('mc'), L0 = V2._imp || []; if (!mc || typeof L === 'undefined') return;
    const h = mc.querySelector('.space-y-1\\.5'); const d = document.createElement('div'); d.id = 'imp-carte'; d.style.cssText = 'height:190px;border-radius:14px;overflow:hidden;margin:6px 0 8px;border:1px solid #D9C9A0'; (h || mc).parentNode.insertBefore(d, h || mc.lastChild);
    if (L0.some(o => o.ouvert)) d.insertAdjacentHTML('afterend', '<div class="text-[11px] text-slate-600 mb-1">↻ Les tracés ouverts (une marche autour de la zone, par exemple) sont fermés automatiquement.</div>');
    const m = L.map(d, { zoomControl: false, attributionControl: false }); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(m);
    const grp = L.featureGroup().addTo(m); L0.forEach(o => { if (o.kind === 'zone') L.polygon(o.pts, { color: '#16a34a', weight: 2, fillOpacity: .18 }).bindTooltip(V2.esc(o.nom)).addTo(grp); else L.circleMarker([o.lat, o.lng], { radius: 5, color: '#b85d19' }).addTo(grp); });
    setTimeout(() => { try { m.invalidateSize(); m.fitBounds(grp.getBounds(), { padding: [14, 14] }); } catch (e) {} }, 120); V2._impCarte = m; } catch (e) {} }; })();
(() => { const d0 = V2.impDo; V2.impDo = function () { const r = d0.apply(this, arguments); try { if (V2._impCarte) { V2._impCarte.remove(); V2._impCarte = null; } } catch (e) {} try { if (typeof go === 'function') go('territoire'); } catch (e) {} return r; }; })();

// ===== v437 : limite permanente — toujours affichée, remplissage gris hachuré bien différent des zones de battue =====
V2.zlimMotif = () => { if (document.getElementById('zlim-defs')) return; const d = document.createElement('div'); d.id = 'zlim-defs'; d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = '<svg width="0" height="0" aria-hidden="true"><defs><pattern id="zlim-hachure" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="rgba(100,116,139,.16)"/><line x1="0" y1="0" x2="0" y2="9" stroke="rgba(71,85,105,.32)" stroke-width="2.2"/></pattern></defs></svg>'; document.body.appendChild(d); };
V2.zlimDraw = g => { const l = (s.zones || []).filter(z => z && z.type === 'limite' && Array.isArray(z.pts) && z.pts.length >= 3); if (!l.length) return;
  l.forEach(z => { const col = z.col && !['#16a34a', '#334155'].includes(z.col) ? z.col : '#b7791f'; // v439 : teinte dorée translucide, la carte reste visible dessous
    L.polygon(z.pts, { color: '#ffffff', weight: 3.5, opacity: .3, fill: false, interactive: false }).addTo(g);
    L.polygon(z.pts, { color: col, weight: 2, opacity: .95, dashArray: '1 4', lineCap: 'round', fillColor: z.col && !['#16a34a', '#334155'].includes(z.col) ? z.col : '#e0a526', fillOpacity: .16, interactive: false, className: 'zlim' }).addTo(g); // v438 : voile très léger (le motif hachuré s'affichait noir sur iPhone)
    const top = z.pts.reduce((a, p) => (+p[0] > +a[0] ? p : a), z.pts[0]); L.marker(top, { interactive: false, zIndexOffset: 800, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<div class="zone-lbl zsp-lbl"><span style="background:${col}">▦ ${E(z.nom || 'Limite')}</span></div>` }) }).addTo(g); }); };
// v437 : la carte s'ouvre centrée sur la limite permanente ; en 3D, on la regarde depuis le bas (côté vallée), relief face à soi
V2.zlimListe = () => (s.zones || []).filter(z => z && z.type === 'limite' && Array.isArray(z.pts) && z.pts.length >= 3);
V2.zlimBornes = () => { const l = V2.zlimListe(); if (!l.length) return null; const pts = l.flatMap(z => z.pts); let a = 90, b = -90, c = 180, d = -180; pts.forEach(p => { a = Math.min(a, +p[0]); b = Math.max(b, +p[0]); c = Math.min(c, +p[1]); d = Math.max(d, +p[1]); }); return { s: a, n: b, w: c, e: d, lat: (a + b) / 2, lng: (c + d) / 2 }; };
V2.zlimCentre = () => { const B = V2.zlimBornes(); if (!B || typeof map === 'undefined' || !map) return false; try { map.invalidateSize(); map.fitBounds([[B.s, B.w], [B.n, B.e]], { padding: [24, 24], animate: false }); return true; } catch (e) { return false; } };
(() => { let fait = false; const g0 = window.go; if (typeof g0 === 'function') window.go = function (t) { const r = g0.apply(this, arguments); if (t === 'territoire' && !fait && V2.zlimBornes()) { setTimeout(() => { if (V2.zlimCentre()) fait = true; }, 350); } return r; }; })();
V2.zlimCap = async m => { const B = V2.zlimBornes(); if (!B || !m) return;
  try { await new Promise(r => { if (m.loaded && m.loaded() && m.areTilesLoaded && m.areTilesLoaded()) r(); else { m.once('idle', r); setTimeout(r, 6000); } }); } catch (e) {}
  const R = Math.max(B.n - B.s, (B.e - B.w) * Math.cos(B.lat * Math.PI / 180)) * .75, haut = ll => { try { return m.queryTerrainElevation ? m.queryTerrainElevation(ll) : null; } catch (e) { return null; } };
  let best = null; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, ll = [B.lng + R * Math.sin(a) / Math.cos(B.lat * Math.PI / 180), B.lat + R * Math.cos(a)], z = haut(ll); if (z == null) continue; if (!best || z < best.z) best = { z, a }; }
  // la caméra se place du côté le plus bas et regarde vers la zone (vers le haut du relief)
  const bearing = best ? ((best.a * 180 / Math.PI) + 180) % 360 : 0;
  try { m.fitBounds([[B.w, B.s], [B.e, B.n]], { padding: 50, pitch: 62, bearing, duration: 900 }); } catch (e) {} };
(() => { let fait = false; const o0 = V2.e3on; if (typeof o0 === 'function') V2.e3on = async function () { const r = await o0.apply(this, arguments); try { if (!fait && V2.e3 && V2.e3.on && V2.e3.m && V2.zlimBornes()) { fait = true; V2.zlimCap(V2.e3.m); } } catch (e) {} return r; }; })();

// ===== v440 : export des zones en GPX (toutes, ou une seule), avec les postes et le local en points =====
V2.gpxEsc = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
V2.gpxFaire = (zones, avecPoints) => { const e = V2.gpxEsc, now = new Date().toISOString(), T = V2.ZTYPE || {};
  const trk = z => { const p = (z.pts || []).filter(q => q && isFinite(+q[0]) && isFinite(+q[1])); if (p.length < 3) return ''; const pp = p.concat([p[0]]);
    return `  <trk>\n    <name>${e(z.nom || 'Zone')}</name>\n    <type>${e(T[z.type || 'battue'] || 'Zone de battue')}</type>\n    <trkseg>\n${pp.map(q => `      <trkpt lat="${(+q[0]).toFixed(6)}" lon="${(+q[1]).toFixed(6)}"></trkpt>`).join('\n')}\n    </trkseg>\n  </trk>\n`; };
  let wpt = '';
  if (avecPoints) { const ids = new Set(zones.map(z => String(z.id)));
    (s.postes || []).filter(p => p && isFinite(+p.lat) && isFinite(+p.lng) && (zones.length === (s.zones || []).length || posteZones(p).some(id => ids.has(String(id))))).forEach(p => { wpt += `  <wpt lat="${(+p.lat).toFixed(6)}" lon="${(+p.lng).toFixed(6)}"><name>${e('Poste ' + (p.numero || '') + (p.nom ? ' · ' + p.nom : ''))}</name><sym>Flag</sym></wpt>\n`; });
    if (typeof hasLocal === 'function' && hasLocal()) wpt += `  <wpt lat="${(+s.localChasse.lat).toFixed(6)}" lon="${(+s.localChasse.lng).toFixed(6)}"><name>Local de chasse</name>${s.localChasse.adresse ? `<desc>${e(s.localChasse.adresse)}</desc>` : ''}<sym>Building</sym></wpt>\n`; }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Carnet d’Or" xmlns="http://www.topografix.com/GPX/1/1">\n  <metadata><name>${e((s.name || '') + ' — zones')}</name><time>${now}</time></metadata>\n${wpt}${zones.map(trk).join('')}</gpx>\n`; };
V2.gpxExporter = async id => { const toutes = (s.zones || []).filter(z => z && Array.isArray(z.pts) && z.pts.length >= 3), l = id ? toutes.filter(z => String(z.id) === String(id)) : toutes;
  if (!l.length) return alert('Aucune zone dessinée à exporter.');
  const propre = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50) || 'zones';
  const nom = (id ? propre(l[0].nom) : 'Zones ' + propre(s.name)) + ' ' + new Date().toISOString().slice(0, 10) + '.gpx';
  const f = new File([V2.gpxFaire(l, !id)], nom, { type: 'application/gpx+xml' }); await V2.apShare(f); };
// boutons : en haut de la liste des zones, et sur chaque zone
setInterval(() => { const list = document.getElementById('c-zone-list'); if (!list) return;
  if (!document.getElementById('gpx-tout')) { const b = document.createElement('button'); b.type = 'button'; b.id = 'gpx-tout'; b.className = 'btn btn-soft w-full text-xs py-2'; b.textContent = '📤 Exporter toutes les zones (GPX, avec postes et local)'; b.onclick = () => V2.gpxExporter(); list.parentNode.insertBefore(b, list); }
  list.querySelectorAll('.sheet-alt').forEach(card => { if (card.querySelector('.gpx-un')) return; const r = card.querySelector('[onclick*="goToZoneOnMap"]'); const m = r && /goToZoneOnMap\('([^']+)'\)/.exec(r.getAttribute('onclick')); if (!m) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-soft text-[11px] py-1 px-2 gpx-un'; b.textContent = '📤 GPX'; b.onclick = () => V2.gpxExporter(m[1]); r.parentNode.appendChild(b); }); }, 900);

// ===== v440 : le chef de battue peut fermer « Toute l'équipe » : tout le monde lit, seuls les chefs écrivent =====
V2.CAB.eqFerme = null;
(() => { const e0 = V2.cabEcoute; V2.cabEcoute = function () { const avant = V2.CAB.on; const r = e0.apply(this, arguments); if (!avant && V2.CAB.on) { try { fbRef.child('cabane/eqFerme').on('value', x => { V2.CAB.eqFerme = x.val() || null; if (!V2._voc) V2.cabRendu(); }, () => {}); } catch (e) {} } return r; }; })();
V2.cabEqFermer = async ferme => { if (!V2.estChef()) return; const me = V2.moi();
  if (ferme && !confirm('Fermer « Toute l’équipe » ? Tout le monde pourra lire, mais seuls les chefs de battue pourront écrire.')) return;
  try { await fbRef.child('cabane/eqFerme').set(ferme ? { par: me ? hn(me) : 'Chef', at: Date.now() } : null); } catch (e) { return alert('Impossible pour l’instant (pas de réseau ?).'); }
  V2.toast && V2.toast(ferme ? '🔒 Groupe fermé : seuls les chefs écrivent' : '🔓 Groupe rouvert à tous'); const f = document.getElementById('ocr-f'); if (f) f.remove(); };
// dans la conversation : la zone d'écriture remplacée par un message pour les chasseurs
(() => { const c0 = V2.cabConvHtml; V2.cabConvHtml = cid => { let h = c0(cid); const F = V2.CAB.eqFerme; if (cid !== V2.CAB_EQ || !F) return h;
  const bandeau = `<div class="cab-ferme">🔒 Groupe fermé par ${V2.esc(F.par || 'le chef de battue')} : seuls les chefs de battue peuvent écrire.</div>`;
  if (V2.estChef()) return h.replace('<div class="cab-compo">', '<div class="cab-compo">' + bandeau.replace('cab-ferme', 'cab-ferme chef'));
  return h.replace('<div class="cab-compo">', '<div class="cab-compo cab-compo-ferme">' + bandeau); }; })();
// sécurité : un chasseur ne peut pas envoyer dans le groupe fermé, même si l'écran n'est pas à jour
(() => { const s0 = V2.cabEnvoyer; V2.cabEnvoyer = function (extra) { if (V2.CAB.vue === V2.CAB_EQ && V2.CAB.eqFerme && !V2.estChef()) { alert('Ce groupe est fermé : seuls les chefs de battue peuvent écrire.'); return; } return s0.apply(this, arguments); }; })();
// dans les infos de « Toute l'équipe » : le bouton Fermer / Rouvrir (chefs seulement)
(() => { const i0 = V2.cabInfos; V2.cabInfos = cid => { i0(cid); try { if (cid !== V2.CAB_EQ || !V2.estChef()) return; const f = document.getElementById('ocr-f'), box = f && f.firstElementChild; if (!box || box.querySelector('.cab-eqf')) return; const F = V2.CAB.eqFerme;
  box.insertAdjacentHTML('beforeend', `<div class="cab-sec">Groupe</div><button type="button" class="cab-opt cab-eqf" onclick="V2.cabEqFermer(${!F})"><span class="cab-ca" style="width:40px;height:40px;background:${F ? '#dcfce7' : '#fee2e2'};color:#13251e">${F ? '🔓' : '🔒'}</span><span><b>${F ? 'Rouvrir le groupe à tous' : 'Fermer le groupe'}</b><small>${F ? 'Tous les chasseurs pourront de nouveau écrire' : 'Tout le monde lit, seuls les chefs de battue écrivent'}</small></span></button>`); } catch (e) {} }; })();

// ===== v442 : le chef touche la carte pour choisir l'endroit de la météo (poste, crête, fond de vallée…) =====
V2.meteoPoint = () => { if (!V2.estChef()) return; try { go('territoire'); } catch (e) {} let fait = false;
  setTimeout(() => { if (typeof map === 'undefined' || !map) return; V2.toast && V2.toast('📍 Touche la carte à l’endroit voulu pour la météo');
    const bandeau = document.createElement('div'); bandeau.id = 'meteo-pick'; bandeau.innerHTML = '☁ Touche la carte à l’endroit de la météo <button type="button">Annuler</button>'; document.body.appendChild(bandeau);
    const choix3d = ev => choix({ latlng: L.latLng(ev.lngLat.lat, ev.lngLat.lng) });
    const fin = () => { window._meteoPick = false; const b = document.getElementById('meteo-pick'); if (b) b.remove(); try { map.off('click', choix); } catch (e) {} try { m3 && m3.off('click', choix3d); } catch (e) {} };
    bandeau.querySelector('button').onclick = fin;
    const choix = async ev => { if (fait) return; fait = true; fin(); const lat = +ev.latlng.lat.toFixed(4), lng = +ev.latlng.lng.toFixed(4);
      let alt = null; try { const r = await fetch('https://api.open-meteo.com/v1/elevation?latitude=' + lat + '&longitude=' + lng); const j = await r.json(); alt = Math.round(Number((j.elevation || [])[0])); } catch (e) {}
      s.weatherLat = lat; s.weatherLng = lng; if (Number.isFinite(alt)) s.weatherElevation = alt; else delete s.weatherElevation; s.weatherCityLabel = 'Point choisi sur la carte' + (Number.isFinite(alt) ? ' (' + alt + ' m)' : '');
      try { _weatherCache = {}; } catch (e) {} V2._hw = null; V2._hwAt = 0; try { localStorage.removeItem('cdo_meteo'); } catch (e) {}
      try { s.updatedAt = Date.now(); saveState({ immediate: true }); } catch (e) {} try { V2.heroMeteo && V2.heroMeteo(); } catch (e) {}
      V2.toast && V2.toast('✓ Météo réglée sur ce point' + (Number.isFinite(alt) ? ' · ' + alt + ' m' : '')); try { go('accueil'); selectHomeRubrique('meteo'); } catch (e) {} };
    window._meteoPick = true; map.on('click', choix); let m3 = null; const accroche = () => { if (!window._meteoPick) return clearInterval(t3); try { const m = V2.e3 && V2.e3.on && V2.e3.m; if (m && m !== m3) { if (m3) m3.off('click', choix3d); m3 = m; m.on('click', choix3d); } } catch (e) {} }; const t3 = setInterval(accroche, 300); accroche(); // v443 : aussi en vue 3D (carte 3D créée parfois un peu après)
  }, 450); };
V2.meteoCommune = () => { if (!V2.estChef()) return; const cc = COMMUNES_66.find(c => c[0] === ACTIVE_INSEE); s.weatherCityLabel = cc ? _communeLabel(cc) : s.commune; if (IS_MOSSET_PLACE) { s.weatherLat = 42.6692; s.weatherLng = 2.3489; s.weatherElevation = 750; } else { s.weatherLat = 42.6; s.weatherLng = 2.5; }
  try { _weatherCache = {}; } catch (e) {} V2._hw = null; try { localStorage.removeItem('cdo_meteo'); } catch (e) {} saveState({ immediate: true }); try { syncMapLayers({ force: true }); } catch (e) {} renderAll(); V2.toast && V2.toast('✓ Météo de la commune'); };
// bouton dans la rubrique Météo (chef)
setInterval(() => { const box = document.getElementById('home-weather-box'); if (!box || !V2.estChef() || document.getElementById('meteo-pt-btn')) return;
  const d = document.createElement('div'); d.id = 'meteo-pt-btn'; d.className = 'meteo-pt';
  d.innerHTML = `<span>☁ Météo : <b>${V2.esc(s.weatherCityLabel || 'commune')}</b></span><button type="button" onclick="V2.meteoPoint()">Choisir le point sur la carte</button>${/Point choisi/.test(s.weatherCityLabel || '') ? '<button type="button" class="b2" onclick="V2.meteoCommune()">Commune</button>' : ''}`;
  box.parentNode.insertBefore(d, box); }, 800);

// ===== v444 : Mon Carnet d'Or et les photos de documents sur tous ses appareils =====
// Tout est chiffré dans le téléphone (clé du carnet, elle-même protégée par le code du chasseur) avant d'aller sur le serveur.
// Chaque appareil n'envoie et ne télécharge que les fiches qui ont changé.
V2.CS = { etat: '', at: 0, busy: false, again: false, err: '', codes: {} };
V2.csB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
V2.csUnB64 = s => { const b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
V2.csCtx = () => { try { const m = V2.mes(), me = getCurrentHunter(); if (!m || !m.s || !m.uid || !me || !V2.ap || !V2.ap.key) return null;
  if (!m.equipes.some(q => q.root === ROOT_NAME && String(q.id) === String(me.id))) return null; return { uid: m.uid, s: m.s, me, key: V2.apKeyOf(me.id) }; } catch (e) { return null; } };
V2.csKek = async (code, uid) => { const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(code).trim()), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: new TextEncoder().encode('carnetdor|' + uid), iterations: 210000, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); };
V2.csAes = raw => crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
V2.csSeal = async (key, u8) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, u8)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return V2.csB64(o); };
V2.csOpen = async (key, s) => { const u = V2.csUnB64(s); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12))); };
V2.csZip = async (u8, sens) => { const S = sens ? window.CompressionStream : window.DecompressionStream; return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new S('gzip'))).arrayBuffer()); };
V2.csChiffre = async (dk, txt) => { let u = new TextEncoder().encode(txt), f = 0; if (window.CompressionStream) { try { u = await V2.csZip(u, true); f = 1; } catch (e) { u = new TextEncoder().encode(txt); } } const o = new Uint8Array(u.length + 1); o[0] = f; o.set(u, 1); return V2.csSeal(dk, o); };
V2.csDechiffre = async (dk, s) => { const u = await V2.csOpen(dk, s), b = u.subarray(1); return new TextDecoder().decode(u[0] === 1 ? await V2.csZip(b, false) : b); };
V2.csHash = async txt => V2.csB64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)))).slice(0, 22);
V2.csDkGet = uid => { try { const x = localStorage.getItem('acca_cs_dk_' + uid); return x ? V2.csUnB64(x) : null; } catch (e) { return null; } };
V2.csMeta = (uid, v) => { const k = 'acca_cs_meta_' + uid; try { if (v) localStorage.setItem(k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
// le code tapé à la connexion (gardé seulement en mémoire, le temps de préparer la clé)
(() => { const w0 = V2.wcall; V2.wcall = async (p, o) => { const r = await w0(p, o); try {
  if (p === '/login' && o && o.code && r && r.ok && r.uid) { V2.CS.codes[r.uid] = String(o.code); setTimeout(() => V2.csCle(r.uid), 2500); }
  if (p === '/code-partout' && o && o.code && r && r.ok) { const m = V2.mes(); if (m && m.uid) { V2.CS.codes[m.uid] = String(o.code); setTimeout(() => V2.csCle(m.uid, true), 1500); } }
} catch (e) {} return r; }; })();
// prépare la clé du carnet : la reprend du serveur avec le code, ou la crée la première fois
V2.csCle = async (uid, nouveauCode, codeTape) => { const m = V2.mes(); if (!m || !m.s || m.uid !== uid) return false;
  const code = codeTape || V2.CS.codes[uid]; let dk = V2.csDkGet(uid);
  if (dk && !nouveauCode && !codeTape) return true; if (!code) return Boolean(dk);
  const e = await V2.wcall('/perso-etat', { s: m.s, code }); if (!e.ok) { V2.CS.err = e.error || 'serveur injoignable'; return Boolean(dk); }
  const kek = await V2.csKek(code, uid), w = Array.isArray(e.w) ? e.w : [];
  if (!dk) for (const x of w) { try { dk = await V2.csOpen(kek, x); break; } catch (er) {} }
  if (!dk && w.length && !e.codeOk) { V2.CS.err = 'code incorrect'; return false; }
  if (!dk && w.length) { V2.CS.err = 'ancien'; return false; } // carnet protégé par un ancien code : il faut l'ancien code ou l'ancien appareil
  if (!e.codeOk) { if (dk) try { localStorage.setItem('acca_cs_dk_' + uid, V2.csB64(dk)); } catch (er) {} return Boolean(dk); }
  let neuf = false; if (!dk) { dk = crypto.getRandomValues(new Uint8Array(32)); neuf = true; }
  let deja = false; for (const x of w) { try { await V2.csOpen(kek, x); deja = true; break; } catch (er) {} }
  if (!deja) { const r = await V2.wcall('/perso-ecrire', { s: m.s, code, w: w.concat(await V2.csSeal(kek, dk)).slice(-6) }); if (!r.ok) { V2.CS.err = r.error || 'serveur injoignable'; if (neuf) return false; } }
  try { localStorage.setItem('acca_cs_dk_' + uid, V2.csB64(dk)); } catch (er) {} delete V2.CS.codes[uid]; V2.CS.err = ''; setTimeout(V2.csSync, 300); return true; };
// photos de documents du compte (permis, assurance, validation) : même chemin, une fiche par équipe
V2.csDocsId = me => 'docs|' + ROOT_NAME + '|' + me.id;
V2.csDocsLire = me => { const o = {}; ['permitPhoto', 'permisPhoto', 'photoPermis', 'permitPhotoData', 'assuranceDoc', 'validationDoc'].forEach(f => { if (me[f]) o[f] = me[f]; }); if (me.permis && typeof me.permis === 'object' && me.permis.photo) o.permisPhotoObj = me.permis.photo; return Object.keys(o).length ? o : undefined; };
V2.csDocsMettre = (me, o) => { ['permitPhoto', 'permisPhoto', 'photoPermis', 'permitPhotoData', 'assuranceDoc', 'validationDoc'].forEach(f => { if (o && o[f]) me[f] = o[f]; else delete me[f]; });
  if (o && o.permisPhotoObj) me.permis = { ...(me.permis && typeof me.permis === 'object' ? me.permis : {}), photo: o.permisPhotoObj }; else if (me.permis && typeof me.permis === 'object' && me.permis.photo) { me.permis = { ...me.permis }; delete me.permis.photo; }
  try { persistLocalStateNow(); } catch (e) {} };
V2.csSync = async () => { const C = V2.CS; if (C.busy) { C.again = true; return; } const x = V2.csCtx(); if (!x || !navigator.onLine) return;
  const raw = V2.csDkGet(x.uid); if (!raw) { C.etat = 'code'; V2.csBarre(); return; }
  C.busy = true; C.etat = 'cours'; V2.csBarre();
  try { const dk = await V2.csAes(raw), key = x.key;
    const [list, bag, pap] = await Promise.all([V2.apRead(key), V2.apRead(key + '|bagues'), V2.apRead(key + '|papiers')]);
    const loc = {}; list.forEach(a => { if (a && a.id) loc['s:' + a.id] = a; }); if (bag.length) loc.bagues = bag; if (pap.length) loc.papiers = pap; const did = V2.csDocsId(x.me), dd = V2.csDocsLire(x.me); if (dd) loc[did] = dd;
    const e = await V2.wcall('/perso-etat', { s: x.s }); if (!e.ok) throw new Error(e.error || 'serveur');
    const I = e.i || {}, M = V2.csMeta(x.uid), mine = id => id.startsWith('s:') || id === 'bagues' || id === 'papiers' || id === did;
    const ids = [...new Set([...Object.keys(loc), ...Object.keys(I), ...Object.keys(M)])].filter(mine), H = {};
    for (const id of Object.keys(loc)) H[id] = await V2.csHash(JSON.stringify(loc[id]));
    const aLire = [], aEnv = [], conflit = []; let change = false;
    for (const id of ids) { const m = M[id], T = I[id], lc = m ? (H[id] || null) !== m.h : loc[id] !== undefined, sc = T !== undefined && (!m || T !== m.t);
      if (sc && !lc) { if (T < 0) { if (loc[id] !== undefined) { delete loc[id]; change = true; } M[id] = { h: null, t: T }; } else aLire.push(id); }
      else if (lc && !sc) aEnv.push(id);
      else if (lc && sc) { if (T < 0 || id.startsWith('s:') || id === did) aEnv.push(id); else { aLire.push(id); conflit.push(id); } } }
    for (let i = 0; i < aLire.length; i += 20) { const r = await V2.wcall('/perso-lire', { s: x.s, ids: aLire.slice(i, i + 20) }); if (!r.ok) throw new Error(r.error || 'lecture');
      for (const id of aLire.slice(i, i + 20)) { const d = r.r && r.r[id]; if (!d) continue; let v; try { v = JSON.parse(await V2.csDechiffre(dk, d)); } catch (er) { continue; }
        if (conflit.includes(id)) { if (id === 'bagues') { const ids2 = new Set(v.map(b => b && b.id)); v = v.concat((loc.bagues || []).filter(b => b && !ids2.has(b.id))); } else if (id === 'papiers' && (Number((loc.papiers || [])[0]?.maj) || 0) > (Number(v[0]?.maj) || 0)) v = loc.papiers; aEnv.push(id); }
        loc[id] = v; H[id] = await V2.csHash(JSON.stringify(v)); M[id] = { h: H[id], t: I[id] }; change = true; } }
    let lot = {}, taille = 0; const envoie = async () => { if (!Object.keys(lot).length) return; const r = await V2.wcall('/perso-ecrire', { s: x.s, r: lot }); if (!r.ok) throw new Error(r.error || 'envoi'); Object.entries(lot).forEach(([id, o]) => { M[id] = { h: o.del ? null : H[id], t: o.del ? -o.t : o.t }; }); V2.csMeta(x.uid, M); lot = {}; taille = 0; };
    for (const id of aEnv) { const t = Date.now(); if (loc[id] === undefined) lot[id] = { del: 1, t }; else { const d = await V2.csChiffre(dk, JSON.stringify(loc[id])); if (taille + d.length > 5e6) await envoie(); lot[id] = { d, t }; taille += d.length; }
      if (Object.keys(lot).length >= 30) await envoie(); }
    await envoie();
    if (change) { const nl = list.filter(a => a && loc['s:' + a.id] !== undefined).map(a => loc['s:' + a.id]); Object.keys(loc).filter(id => id.startsWith('s:') && !nl.some(a => 's:' + a.id === id)).forEach(id => nl.push(loc[id]));
      V2._csEcrit = true; try { await V2.apWrite(key, nl); if (loc.bagues) await V2.apWrite(key + '|bagues', loc.bagues); if (loc.papiers) await V2.apWrite(key + '|papiers', loc.papiers); } finally { V2._csEcrit = false; }
      if (JSON.stringify(loc[did]) !== JSON.stringify(dd)) V2.csDocsMettre(x.me, loc[did]);
      if (V2.ap.key === key) { V2.ap.list = nl.map(V2.apClean).filter(Boolean); if (loc.bagues) V2.ap.bag = loc.bagues; if (loc.papiers) V2.ap.pap = V2.papClean(loc.papiers[0]); V2.apHomePaint(); if (document.getElementById('v2-ap') && !V2.ap.draft && !V2.ap.bd) try { V2.apRedraw(); } catch (er) {} } }
    V2.csMeta(x.uid, M); C.etat = 'ok'; C.at = Date.now(); C.err = '';
  } catch (er) { C.etat = 'err'; C.err = String(er && er.message || er).slice(0, 80); }
  C.busy = false; V2.csBarre(); if (C.again) { C.again = false; setTimeout(V2.csSync, 1500); } };
// après chaque changement du carnet (ou des photos de documents) : envoi quelques secondes plus tard
(() => { const w0 = V2.apWrite; V2.apWrite = async (k, l) => { const r = await w0(k, l); if (!V2._csEcrit) { clearTimeout(V2._csT); V2._csT = setTimeout(V2.csSync, 3000); } return r; }; })();
(() => { let dernier = ''; setInterval(() => { try { const me = getCurrentHunter(); if (!me) return; const d = JSON.stringify(V2.csDocsLire(me) || null).length + ':' + (V2.csDocsLire(me) ? Object.keys(V2.csDocsLire(me)).join() : ''); if (dernier && d !== dernier) { clearTimeout(V2._csT); V2._csT = setTimeout(V2.csSync, 3000); } dernier = d; } catch (e) {} }, 5000); })();
(() => { const l0 = V2.apLoad; V2.apLoad = async (...a) => { const r = await l0(...a); setTimeout(V2.csSync, 1200); return r; }; })();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - (V2.CS.at || 0) > 120000) setTimeout(V2.csSync, 1500); });
window.addEventListener('online', () => setTimeout(V2.csSync, 2000));
setTimeout(() => { try { if (getCurrentHunter() && !V2.ap.ready) V2.apLoad(); else V2.csSync(); } catch (e) {} }, 6000);
// bandeau dans Mon Carnet d'Or
V2.csBarreHtml = () => { const x = V2.csCtx(), C = V2.CS, e = V2.esc;
  if (/clé refusée/.test(C.err || '')) return `<div class="cs-bar"><span>☁ Bientôt : ton carnet sur tous tes appareils (mise à jour du serveur en attente).</span></div>`;
  if (!x) return `<div class="cs-bar"><span>☁ Pour retrouver ton carnet sur tous tes appareils, connecte-toi avec ton adresse mail et ton code.</span></div>`;
  if (!V2.csDkGet(x.uid)) return `<div class="cs-bar cs-code"><span>${C.err === 'ancien' ? '☁ Ton carnet en ligne est protégé par ton <b>ancien code</b>. Tape l’ancien code, ou ouvre l’appli sur ton ancien appareil.' : C.err === 'code incorrect' ? '☁ Code incorrect. Réessaie.' : '☁ <b>Sur tous tes appareils</b> : tape ton code une fois pour retrouver ton carnet partout.'}</span><span class="cs-row"><input id="cs-code" type="password" inputmode="numeric" autocomplete="off" placeholder="Ton code"><button type="button" onclick="V2.csCodeOk()">Valider</button></span></div>`;
  const h = C.at ? new Date(C.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="cs-bar cs-on"><span>☁ Sur tous tes appareils · ${C.etat === 'cours' ? 'mise à jour…' : C.etat === 'err' ? 'pas de réseau, réessai plus tard' : h ? 'à jour à ' + h : 'activé'}</span><button type="button" onclick="V2.csSync()" aria-label="Mettre à jour">↻</button></div>`; };
V2.csBarre = () => { const b = document.getElementById('ap-box') || document.querySelector('#v2-ap .sheet'); if (!b) return; let d = document.getElementById('cs-bar'); const h = V2.csBarreHtml();
  if (!d) { d = document.createElement('div'); d.id = 'cs-bar'; b.insertBefore(d, b.firstChild); } if (d._h !== h) { const f = document.activeElement && document.activeElement.id === 'cs-code'; if (f) return; d.innerHTML = h; d._h = h; } };
V2.csCodeOk = async () => { const i = document.getElementById('cs-code'), x = V2.csCtx(); if (!i || !x || !i.value.trim()) return; const b = i.nextElementSibling; if (b) { b.disabled = true; b.textContent = '…'; }
  const ok = await V2.csCle(x.uid, false, i.value.trim()); i.blur(); V2.csBarre(); if (ok) V2.toast && V2.toast('✓ Carnet relié à tous tes appareils'); };
(() => { const d0 = V2.apDraw; V2.apDraw = (...a) => { const r = d0(...a); try { V2.csBarre(); } catch (e) {} return r; }; })();
// « Supprimer mes données » efface aussi la copie en ligne
V2.csEffacer = async () => { const m = V2.mes(); if (!m || !m.s) return; try { await V2.wcall('/perso-effacer', { s: m.s }); localStorage.removeItem('acca_cs_dk_' + m.uid); localStorage.removeItem('acca_cs_meta_' + m.uid); } catch (e) {} };

// ===== v447 : lignes de postes (dans une zone) =====
// Une ligne appartient toujours à une zone (z.lignes) ; ses postes portent ligneId et prennent sa couleur sur la carte.
V2.LG_COUL = ['#e11d48', '#2563eb', '#f59e0b', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ea580c'];
V2.lgDe = z => (z && Array.isArray(z.lignes)) ? z.lignes.filter(l => l && l.id) : [];
V2.lgTrouve = lid => { for (const z of (s.zones || [])) { const l = V2.lgDe(z).find(x => String(x.id) === String(lid)); if (l) return { z, l }; } return null; };
V2.lgCol = p => { if (!p || !p.ligneId) return ''; const t = V2.lgTrouve(p.ligneId); return t ? (t.l.coul || '#e11d48') : ''; };
V2.lgPostes = lid => (s.postes || []).filter(p => p && String(p.ligneId || '') === String(lid));
V2.lgNum = n => { const m = String(n || '').match(/(\d+)/); return m ? Number(m[1]) : 0; };
V2.lgTri = l => l.slice().sort((a, b) => V2.lgNum(a.numero) - V2.lgNum(b.numero) || String(a.numero).localeCompare(String(b.numero)));
V2.lgSave = () => { try { saveState({ immediate: true }); } catch (e) {} try { pushSharedChiefSliceNow(['zones', 'postes']); } catch (e) {} try { syncMapLayers(); } catch (e) {} try { if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render) ChiefConsole.render(); } catch (e) {} };
// dessin sur la carte (2D, repris en 3D)
V2.lgDraw = (g, z) => { V2.lgDe(z).forEach(l => { const pts = V2.lgPts(l); if (pts.length < 2) return; const c = l.coul || '#e11d48';
  L.polyline(pts, { color: '#ffffff', weight: 8, opacity: 0.75, interactive: false }).addTo(g);
  const pl = L.polyline(pts, { color: c, weight: 4.5, opacity: 0.95, interactive: isChiefAuthenticated() }).addTo(g);
  if (isChiefAuthenticated()) pl.on('click', ev => { if (activeMapToolMode) return; try { L.DomEvent.stopPropagation(ev); } catch (e) {} V2.lgMenu(l.id); });
  let bi = 0, bl = -1; for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(+pts[i + 1][0] - +pts[i][0], (+pts[i + 1][1] - +pts[i][1]) * 0.74); if (d > bl) { bl = d; bi = i; } } const mid = pts[bi], nx = pts[bi + 1]; // étiquette au milieu du plus long tronçon, loin des postes
  L.marker([(+mid[0] + +nx[0]) / 2, (+mid[1] + +nx[1]) / 2], { interactive: false, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<span class="lg-lbl" style="--lg:${E(c)}">${E(l.nom || 'Ligne')}${(() => { const ch = V2.lgChefDe(l.id); return ch ? ' · ⭐ ' + E(hnCourt(ch)) : ''; })()}</span>` }) }).addTo(g); }); };
// bandeau des outils de ligne
V2.lgBarre = html => { let b = document.getElementById('lg-bar'); if (!html) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'lg-bar'; document.body.appendChild(b); } b.innerHTML = html; };
V2.lgFin = () => { V2._lg = null; V2.lgBarre(''); try { if (V2._lgTmp) { V2._lgTmp.remove(); V2._lgTmp = null; } } catch (e) {} try { cancelActiveMapTool(); } catch (e) {} };
V2.lgCarte = z => { subTabs.territoire = 'map'; go('territoire'); setTimeout(() => { try { if (z && Array.isArray(z.pts) && z.pts.length > 2) map.fitBounds(z.pts, { padding: [40, 40] }); } catch (e) {} }, 500); };
V2.lgOutil = (mode, fn) => { try { cancelActiveMapTool(); } catch (e) {} activeMapToolMode = mode; mapToolListener = fn; map.on('click', mapToolListener); };
// 1) tracer une nouvelle ligne dans une zone
V2.lgTracer = zid => { const z = (s.zones || []).find(x => String(x.id) === String(zid)); if (!z || !isChiefAuthenticated()) return;
  V2.lgCarte(z); V2._lg = { zid: z.id, pts: [] };
  setTimeout(() => { V2._lgTmp = L.layerGroup().addTo(map);
    const peint = () => { const P = V2._lg ? V2._lg.pts : []; V2._lgTmp.clearLayers(); if (P.length > 1) L.polyline(P, { color: '#facc15', weight: 4, dashArray: '8 6', interactive: false }).addTo(V2._lgTmp); P.forEach(q => L.circleMarker(q, { radius: 5, color: '#fff', weight: 2, fillColor: '#153b2e', fillOpacity: 1, interactive: false }).addTo(V2._lgTmp)); try { V2.e3draw && V2.e3draw(true); } catch (e) {}
      V2.lgBarre(`<span>〰 <b>${E(z.nom || 'Zone')}</b> : touchez la carte pour tracer la ligne (${P.length} point${P.length > 1 ? 's' : ''})</span><span class="lg-bts"><button type="button" onclick="V2.lgRetire()"${P.length ? '' : ' disabled'}>↶ Retirer</button><button type="button" class="lg-ok" onclick="V2.lgFinTrace()"${P.length > 1 ? '' : ' disabled'}>✓ Terminer</button><button type="button" onclick="V2.lgFin()">Annuler</button></span>`); };
    V2._lg.peint = peint; V2.lgOutil('ligne', ev => { if (!V2._lg) return; V2._lg.pts.push([+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)]); peint(); }); peint(); }, 650); };
V2.lgRetire = () => { if (V2._lg && V2._lg.pts) { V2._lg.pts.pop(); V2._lg.peint && V2._lg.peint(); } };
V2.lgFinTrace = () => { const g = V2._lg; if (!g || g.pts.length < 2) return; const z = (s.zones || []).find(x => String(x.id) === String(g.zid)); if (!z) return V2.lgFin();
  const n = V2.lgDe(z).length, nom = (prompt('Nom de la ligne :', 'Ligne ' + (n + 1)) || '').trim() || 'Ligne ' + (n + 1);
  const used = new Set((s.zones || []).flatMap(V2.lgDe).map(l => l.coul)), coul = V2.LG_COUL.find(c => !used.has(c)) || V2.LG_COUL[n % V2.LG_COUL.length];
  const l = { id: 'lg_' + Date.now().toString(36), nom: nom.slice(0, 40), coul, pts: g.pts.slice() }; z.lignes = V2.lgDe(z).concat(l);
  V2.lgFin(); V2.lgSave(); V2.toast && V2.toast('✓ Ligne « ' + l.nom + ' » créée'); setTimeout(() => { if (confirm('Poser des postes sur « ' + l.nom + ' » maintenant ?')) V2.lgPoser(l.id); }, 300); };
// 2) poser des postes sur une ligne (le poste se colle sur la ligne)
V2.lgColle = (pts, ll) => { const p = map.latLngToLayerPoint(ll); let best = null, bd = Infinity;
  for (let i = 0; i < pts.length - 1; i++) { const a = map.latLngToLayerPoint(L.latLng(pts[i])), b = map.latLngToLayerPoint(L.latLng(pts[i + 1])), q = L.LineUtil.closestPointOnSegment(p, a, b), d = q.distanceTo(p); if (d < bd) { bd = d; best = q; } }
  return best ? map.layerPointToLatLng(best) : ll; };
V2.lgSuivant = () => 'Poste N°' + ((s.postes || []).reduce((m, p) => Math.max(m, V2.lgNum(p && p.numero)), 0) + 1);
V2.lgPoser = lid => { const t = V2.lgTrouve(lid); if (!t || !isChiefAuthenticated()) return; V2.lgCarte(t.z); V2._lg = { lid, n: 0 };
  setTimeout(() => { const bar = () => V2.lgBarre(`<span><i class="lg-pt" style="background:${E(t.l.coul)}"></i> <b>${E(t.l.nom)}</b> : touchez la ligne pour poser le <b>${E(V2.lgSuivant())}</b>${V2._lg && V2._lg.n ? ` · ${V2._lg.n} posé${V2._lg.n > 1 ? 's' : ''}` : ''}</span><span class="lg-bts"><button type="button" class="lg-ok" onclick="V2.lgFin()">✓ Terminé</button></span>`);
    V2.lgOutil('lignePostes', ev => { const tt = V2.lgTrouve(lid); if (!tt) return V2.lgFin(); const lp = V2.lgPts(tt.l); if (lp.length < 2) return; const ll = V2.lgColle(lp, ev.latlng);
      if (!Array.isArray(s.postes)) s.postes = []; const p = { id: 'p_' + Date.now(), numero: V2.lgSuivant(), nom: '', zoneId: tt.z.id, zoneIds: [tt.z.id], ligneId: lid, lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6) };
      if (Array.isArray(tt.l.ordre)) { const pp = map.latLngToLayerPoint(ll); let bi = lp.length - 2, bd = Infinity; for (let i = 0; i < lp.length - 1; i++) { const q = L.LineUtil.closestPointOnSegment(pp, map.latLngToLayerPoint(L.latLng(lp[i])), map.latLngToLayerPoint(L.latLng(lp[i + 1]))).distanceTo(pp); if (q < bd) { bd = q; bi = i; } } const o = V2.lgOrdre(tt.l); o.splice(bi + 1, 0, p.id); tt.l.ordre = o; }
      s.postes.push(p); try { posteAutoZones(p); } catch (e) {} if (!posteZones(p).map(String).includes(String(tt.z.id))) { p.zoneIds = [tt.z.id].concat((p.zoneIds || []).filter(x => String(x) !== String(tt.z.id))).slice(0, 2); p.zoneId = tt.z.id; }
      V2._lg.n++; V2.lgSave(); bar(); try { V2.e3draw && V2.e3draw(true); } catch (e) {} }); bar(); }, 650); };
// 3) menu d'une ligne
V2.lgMenu = lid => { const t = V2.lgTrouve(lid); if (!t) return; let m = document.getElementById('lg-menu'); if (!m) { m = document.createElement('div'); m.id = 'lg-menu'; document.body.appendChild(m); }
  const n = V2.lgPostes(lid).length;
  m.innerHTML = `<div class="lg-sheet" role="dialog" aria-label="Ligne"><div class="lg-tt"><i class="lg-pt" style="background:${E(t.l.coul)}"></i><b>${E(t.l.nom)}</b><span>${E(t.z.nom || '')} · ${n} poste${n > 1 ? 's' : ''}</span></div>
    <button type="button" class="lg-big" onclick="V2.lgMenuFerme();V2.lgFiche('${E(t.z.id)}','${E(lid)}')">☑ Choisir les postes de la ligne</button>
    <button type="button" onclick="V2.lgMenuFerme();V2.lgPoser('${E(lid)}')">＋ Poser un nouveau poste sur la ligne</button>
    <button type="button" onclick="V2.lgRenommer('${E(lid)}')">✏ Renommer</button>
    <div class="lg-cols">${V2.LG_COUL.map(c => `<button type="button" aria-label="Couleur" class="${c === t.l.coul ? 'on' : ''}" style="background:${c}" onclick="V2.lgCouleur('${E(lid)}','${c}')"></button>`).join('')}</div>
    <button type="button" class="lg-del" onclick="V2.lgSuppr('${E(lid)}')">🗑 Supprimer la ligne</button><button type="button" onclick="V2.lgMenuFerme()">Fermer</button></div>`;
  m.onclick = e => { if (e.target === m) V2.lgMenuFerme(); }; };
V2.lgMenuFerme = () => { const m = document.getElementById('lg-menu'); if (m) m.remove(); };
V2.lgRenommer = lid => { const t = V2.lgTrouve(lid); if (!t) return; const v = (prompt('Nouveau nom de la ligne :', t.l.nom || '') || '').trim(); if (!v) return; t.l.nom = v.slice(0, 40); V2.lgSave(); if (document.getElementById('lg-menu')) V2.lgMenu(lid); };
V2.lgCouleur = (lid, c) => { const t = V2.lgTrouve(lid); if (!t) return; t.l.coul = c; V2.lgSave(); if (document.getElementById('lg-menu')) V2.lgMenu(lid); };
V2.lgSuppr = lid => { const t = V2.lgTrouve(lid); if (!t) return; const n = V2.lgPostes(lid).length;
  if (!confirm('Supprimer la ligne « ' + t.l.nom + ' » ?' + (n ? '\nSes ' + n + ' poste(s) restent dans la zone, sans ligne.' : ''))) return;
  t.z.lignes = V2.lgDe(t.z).filter(l => String(l.id) !== String(lid)); V2.lgPostes(lid).forEach(p => { delete p.ligneId; }); V2.lgMenuFerme(); V2.lgSave(); };
V2.lgPosteLigne = (pid, lid) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)); if (!p) return; if (lid) p.ligneId = lid; else delete p.ligneId; V2.lgSave(); };
// listes : postes rangés par ligne (menus déroulants), puis « Sans ligne »
V2.lgSd = () => { try { return (((s.battues || {})[D] || {}).sessions || {})[SESS] || {}; } catch (e) { return {}; } };
V2.lgChefDe = lid => { const hid = ((V2.lgSd().chefsLigne) || {})[lid]; return hid ? (s.hunters || []).find(h => String(h.id) === String(hid)) || null : null; };
V2.lgChefSet = (lid, hid) => { if (!isChiefAuthenticated()) return; const sd = chiefEnsureSessionObj(); sd.chefsLigne = { ...(sd.chefsLigne || {}) }; if (hid) sd.chefsLigne[lid] = String(hid); else delete sd.chefsLigne[lid]; sd._asUpdatedAt = Date.now(); try { persistLocalStateNow(); } catch (e) {}
  try { saveState({ immediate: true }); } catch (e) {} try { pushSharedChiefSliceNow(['battues']); } catch (e) {} try { syncMapLayers(); } catch (e) {} try { ChiefConsole.render(); } catch (e) {} };
V2.lgChefSel = lid => { const cur = V2.lgChefDe(lid); let l = []; try { l = (s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS)); } catch (e) {} if (!l.length) l = (s.hunters || []).filter(h => h && !h.isGuest);
  if (cur && !l.some(h => String(h.id) === String(cur.id))) l = [cur].concat(l);
  return `<label class="lg-chef"><span>⭐ Chef de ligne</span><select class="in !py-1 !px-2 text-xs font-bold" onchange="V2.lgChefSet('${E(lid)}',this.value)"><option value="">— Aucun —</option>${l.map(h => `<option value="${E(h.id)}" ${cur && String(cur.id) === String(h.id) ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}</select></label>`; };
V2.lgGroup = (posts, gridCls, fn, wrapCls, mode) => { const L0 = posts || [], lids = [...new Set(L0.map(p => p && p.ligneId).filter(Boolean))].filter(id => V2.lgTrouve(id));
  if (!lids.length) return `<div class="${gridCls} ${wrapCls || ''}">${L0.map(fn).join('')}</div>`;
  const gr = lids.map(id => { const t = V2.lgTrouve(id), ps = V2.lgTri(L0.filter(p => String(p.ligneId) === String(id))); return { t, ps }; }).sort((a, b) => String(a.t.l.nom).localeCompare(String(b.t.l.nom), 'fr', { numeric: true }));
  const sans = L0.filter(p => !p.ligneId || !lids.includes(p.ligneId));
  return `<div class="lg-groups ${wrapCls || ''}">${gr.map(({ t, ps }) => { const ch = V2.lgChefDe(t.l.id); return `<details class="lg-grp" open style="--lg:${E(t.l.coul)}"><summary><i class="lg-pt"></i><b>${E(t.l.nom)}</b>${ch ? `<em class="lg-chefn">⭐ ${E(hn(ch))}</em>` : ''}<span>${ps.length} poste${ps.length > 1 ? 's' : ''}</span></summary>${mode === 'chef' ? V2.lgChefSel(t.l.id) : ''}<div class="${gridCls}">${ps.map(fn).join('')}</div></details>`; }).join('')}${sans.length ? `<details class="lg-grp lg-sans" open><summary><i class="lg-pt"></i><b>Sans ligne</b><span>${sans.length} poste${sans.length > 1 ? 's' : ''}</span></summary><div class="${gridCls}">${sans.map(fn).join('')}</div></details>` : ''}</div>`; };
// bloc « Lignes de postes » dans la fiche d'une zone
V2.lgZoneHtml = z => { if (!z || (z.type && z.type !== 'battue' && z.type !== 'limite')) return ''; const ls = V2.lgDe(z);
  return `<div class="lg-zone"><div class="lg-zh"><span>〰 Lignes de postes${ls.length ? ' (' + ls.length + ')' : ''}</span><button type="button" onclick="V2.lgFiche('${E(z.id)}')" class="btn btn-soft text-[11px] py-1 px-2">＋ Créer une ligne</button></div>
    ${ls.map(l => { const ps = V2.lgTri(V2.lgPostes(l.id)); return `<details class="lg-grp" open style="--lg:${E(l.coul)}"><summary><i class="lg-pt"></i><b>${E(l.nom)}</b><span>${ps.length} poste${ps.length > 1 ? 's' : ''}</span></summary>
      <div class="lg-acts"><button type="button" onclick="V2.lgFiche('${E(z.id)}','${E(l.id)}')" class="btn text-[11px] py-1 px-2">☑ Postes</button><button type="button" onclick="V2.lgRenommer('${E(l.id)}')" class="btn btn-soft text-[11px] py-1 px-2">✏ Renommer</button><button type="button" onclick="V2.lgMenu('${E(l.id)}')" class="btn btn-soft text-[11px] py-1 px-2">🎨 Couleur</button><button type="button" onclick="V2.lgSuppr('${E(l.id)}')" class="btn btn-danger text-[11px] py-1 px-2">🗑 Supprimer</button></div>
      <div class="lg-chips">${ps.map(p => `<span>${E(posteCourt(p.numero))}</span>`).join('') || '<em>Aucun poste : touche « ☑ Postes ».</em>'}</div></details>`; }).join('')}</div>`; };
// export GPX : les lignes partent avec leur zone
(() => { const g0 = V2.gpxFaire; V2.gpxFaire = (zones, avec) => { let x = g0(zones, avec); try { const e = V2.gpxEsc, add = zones.flatMap(z => V2.lgDe(z).map(l => `  <trk>\n    <name>${e(l.nom || 'Ligne')}</name>\n    <type>Ligne de postes · ${e(z.nom || '')}</type>\n    <trkseg>\n${V2.lgPts(l).map(q => `      <trkpt lat="${(+q[0]).toFixed(6)}" lon="${(+q[1]).toFixed(6)}"></trkpt>`).join('\n')}\n    </trkseg>\n  </trk>\n`)).join(''); x = x.replace('</gpx>', add + '</gpx>'); } catch (er) {} return x; }; })();
V2.lgSelHtml = p => { const ls = posteZones(p).flatMap(id => V2.lgDe((s.zones || []).find(z => String(z.id) === String(id)))); if (!ls.length) return '';
  return `<div class="flex items-center gap-1.5"><span class="text-[11px] font-bold text-[#4B5B54]">Ligne</span><select class="in text-xs py-1 flex-1" onchange="V2.lgPosteLigne('${E(p.id)}',this.value)"><option value="">— Sans ligne —</option>${ls.map(l => `<option value="${E(l.id)}" ${String(p.ligneId || '') === String(l.id) ? 'selected' : ''}>${E(l.nom)}</option>`).join('')}</select></div>`; };

// ===== v449 : limite permanente — ses lignes et ses postes s'affichent toujours, sans activer de zone =====
V2.zlimDans = (p, z) => { const r = Array.isArray(z && z.pts) ? z.pts : [], lat = +p.lat, lng = +p.lng; if (r.length < 3 || !isFinite(lat) || !isFinite(lng)) return false; let inn = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const yi = +r[i][0], xi = +r[i][1], yj = +r[j][0], xj = +r[j][1]; if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi)) inn = !inn; } return inn; };
V2.zlimLie = p => { if (!p) return null; const ls = (s.zones || []).filter(z => z && z.type === 'limite'); if (!ls.length) return null; const ids = posteZones(p).map(String);
  return ls.find(z => ids.includes(String(z.id)) || (p.ligneId && V2.lgDe(z).some(l => String(l.id) === String(p.ligneId))) || V2.zlimDans(p, z)) || null; };
V2.zlimPostes = (g, deja, gz) => { const lims = (s.zones || []).filter(z => z && z.type === 'limite'); if (!lims.length) return;
  lims.forEach(z => { try { V2.lgDraw(gz || g, z); } catch (e) {} });
  let sd = {}; try { sd = getSessionData(D, SESS) || {}; } catch (e) {}
  const _pf = (typeof hunterPrefs !== 'undefined' && hunterPrefs.mapPostFreeColor) || s.mapPostFreeColor || '#16a34a', _pb = (typeof hunterPrefs !== 'undefined' && hunterPrefs.mapPostBusyColor) || s.mapPostBusyColor || '#ea580c', _pm = (typeof hunterPrefs !== 'undefined' && hunterPrefs.mapMyPostColor) || s.mapMyPostColor || '#0f766e';
  (s.postes || []).forEach(p => { if (!p || deja.has(String(p.id)) || !isFinite(+p.lat) || !isFinite(+p.lng) || !V2.zlimLie(p)) return;
    const hid = (sd.as || {})[p.id], h = hid ? (s.hunters || []).find(x => String(x.id) === String(hid)) : null, moi = hid && typeof loggedHunterId !== 'undefined' && String(hid) === String(loggedHunterId);
    const col = moi ? _pm : (h ? _pb : (V2.lgCol(p) || _pf));
    const mk = L.marker([+p.lat, +p.lng], { icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: pmxHtml({ col, small: true, style: V2.lgSelStyle ? V2.lgSelStyle(p) : '', label: E(posteCourt(p.numero || p.nom || '')) + (moi ? ' · MOI' : ''), img: h ? MAP_IMG.poste : MAP_IMG.mirador, sub: h ? E(hnCourt(h)) : '' }) }) });
    mk.on('click', () => { if (window._lgRelier) { V2.lgPick(p.id); return; } try { if (isChiefAuthenticated()) chiefEditPostModal(p.id); else openPostInfoModal(p.id); } catch (e) {} }); mk.addTo(g); deja.add(String(p.id)); }); };

// ===== v451 : une ligne se crée en reliant des postes existants (sur la carte, ou en les cochant) =====
V2.lgOrdre = l => { const ids = new Set((s.postes || []).map(p => String(p && p.id))); return (Array.isArray(l.ordre) ? l.ordre : []).map(String).filter(id => ids.has(id)); };
V2.lgPts = l => { if (Array.isArray(l.ordre)) return V2.lgOrdre(l).map(id => (s.postes || []).find(p => String(p.id) === id)).filter(p => p && isFinite(+p.lat) && isFinite(+p.lng)).map(p => [+p.lat, +p.lng]);
  return (l.pts || []).filter(q => q && isFinite(+q[0]) && isFinite(+q[1])); };
V2.lgZoneDe = p => { if (!p) return null; const ids = posteZones(p).map(String); return (s.zones || []).find(z => ids.includes(String(z.id)) && (!z.type || z.type === 'battue')) || V2.zlimLie(p) || (s.zones || []).find(z => ids.includes(String(z.id))) || null; };
// enregistre une ligne à partir d'une liste ordonnée de postes
V2.lgDepuis = (zid, ids, nom, lid) => { const z = (s.zones || []).find(x => String(x.id) === String(zid)); if (!z || ids.length < 2) return null;
  let l = lid ? V2.lgDe(z).find(x => String(x.id) === String(lid)) : null;
  if (!l) { const n = V2.lgDe(z).length, used = new Set((s.zones || []).flatMap(V2.lgDe).map(x => x.coul)); l = { id: 'lg_' + Date.now().toString(36), nom: (nom || 'Ligne ' + (n + 1)).slice(0, 40), coul: V2.LG_COUL.find(c => !used.has(c)) || V2.LG_COUL[n % V2.LG_COUL.length] }; z.lignes = V2.lgDe(z).concat(l); }
  else if (nom) l.nom = nom.slice(0, 40);
  l.ordre = ids.map(String); delete l.pts;
  (s.postes || []).forEach(p => { if (!p) return; const dedans = l.ordre.includes(String(p.id)); if (dedans) { if (p.ligneId && String(p.ligneId) !== String(l.id)) { const o = V2.lgTrouve(p.ligneId); if (o && Array.isArray(o.l.ordre)) o.l.ordre = o.l.ordre.filter(x => String(x) !== String(p.id)); } p.ligneId = l.id; } else if (String(p.ligneId || '') === String(l.id)) delete p.ligneId; });
  V2.lgSave(); return l; };
// 1) sur la carte : toucher les postes dans l'ordre
V2.lgSelStyle = p => { const r = window._lgRelier; if (!r) return ''; const i = r.ids.indexOf(String(p.id)); return i < 0 ? 'opacity:.75' : 'outline:3px solid #facc15;border-radius:14px;box-shadow:0 0 0 4px rgba(250,204,21,.4)'; };
V2.lgRelier = (zid, lid) => { if (!isChiefAuthenticated()) return; const z = zid ? (s.zones || []).find(x => String(x.id) === String(zid)) : null;
  const t = lid ? V2.lgTrouve(lid) : null; V2.lgFicheFerme(); try { cancelActiveMapTool(); } catch (e) {}
  window._lgRelier = { zid: z ? z.id : '', lid: lid || '', ids: t ? V2.lgOrdre(t.l) : [] }; activeMapToolMode = 'lgRelier';
  if (z) { try { if (typeof ChiefConsole !== 'undefined' && (!getSessionData(D, SESS).zoneId)) {} } catch (e) {} }
  V2.lgCarte(z); setTimeout(() => { V2._lgTmp = V2._lgTmp || L.layerGroup().addTo(map); V2.lgRelierPeint(); }, 650); };
V2.lgRelierPeint = () => { const r = window._lgRelier; if (!r) return; const P = r.ids.map(id => (s.postes || []).find(p => String(p.id) === id)).filter(Boolean);
  try { V2._lgTmp.clearLayers(); if (P.length > 1) L.polyline(P.map(p => [+p.lat, +p.lng]), { color: '#facc15', weight: 4, dashArray: '8 6', interactive: false }).addTo(V2._lgTmp); } catch (e) {}
  try { syncMapLayers(); } catch (e) {} try { V2.e3draw && V2.e3draw(true); } catch (e) {}
  V2.lgBarre(`<span>〰 Touchez les postes <b>dans l’ordre</b> pour les relier${P.length ? ' : ' + P.map(p => E(posteCourt(p.numero))).join(' → ') : ''}</span><span class="lg-bts"><button type="button" onclick="V2.lgRelierRetire()"${P.length ? '' : ' disabled'}>↶</button><button type="button" class="lg-ok" onclick="V2.lgRelierOk()"${P.length > 1 ? '' : ' disabled'}>✓ ${r.lid ? 'Enregistrer' : 'Créer la ligne'}</button><button type="button" onclick="V2.lgRelierFin()">Annuler</button></span>`); };
V2.lgPick = pid => { const r = window._lgRelier; if (!r) return; pid = String(pid); const i = r.ids.indexOf(pid); if (i >= 0) r.ids.splice(i, 1); else r.ids.push(pid); V2.lgRelierPeint(); };
V2.lgRelierRetire = () => { const r = window._lgRelier; if (r) { r.ids.pop(); V2.lgRelierPeint(); } };
V2.lgRelierFin = () => { window._lgRelier = null; V2.lgFin(); try { syncMapLayers(); } catch (e) {} };
V2.lgRelierOk = () => { const r = window._lgRelier; if (!r || r.ids.length < 2) return; const p0 = (s.postes || []).find(p => String(p.id) === r.ids[0]); const z = r.zid ? (s.zones || []).find(x => String(x.id) === String(r.zid)) : V2.lgZoneDe(p0);
  if (!z) { alert('Ces postes ne sont dans aucune zone : rattache-les d’abord à une zone.'); return; }
  let nom = ''; if (!r.lid) { nom = (prompt('Nom de la ligne :', 'Ligne ' + (V2.lgDe(z).length + 1)) || '').trim(); if (!nom) return; }
  const ids = r.ids.slice(), lid = r.lid; V2.lgRelierFin(); const l = V2.lgDepuis(z.id, ids, nom, lid); if (l) V2.toast && V2.toast('✓ Ligne « ' + l.nom + ' » : ' + ids.length + ' postes reliés'); };
// 2) dans Zones et postes : cocher les postes
V2.lgFicheFerme = () => { const m = document.getElementById('lg-fiche'); if (m) m.remove(); };
V2.lgFiche = (zid, lid) => { const z = (s.zones || []).find(x => String(x.id) === String(zid)); if (!z || !isChiefAuthenticated()) return; const t = lid ? V2.lgTrouve(lid) : null;
  const ps = V2.lgTri((s.postes || []).filter(p => p && (posteZones(p).map(String).includes(String(z.id)) || (z.type === 'limite' && V2.zlimLie(p) && String(V2.zlimLie(p).id) === String(z.id)) || (t && String(p.ligneId) === String(lid)))));
  const on = new Set(t ? V2.lgOrdre(t.l) : []); let m = document.getElementById('lg-fiche'); if (!m) { m = document.createElement('div'); m.id = 'lg-fiche'; m.className = 'lg-modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="lg-sheet"><div class="lg-tt"><b>${t ? 'Postes de « ' + E(t.l.nom) + ' »' : 'Nouvelle ligne de postes'}</b><span>${E(z.nom || '')} · coche les postes à relier (dans l’ordre des numéros), ou choisis-les sur la carte dans l’ordre voulu.</span></div>
    ${t ? '' : `<input id="lg-nom" class="in" placeholder="Nom de la ligne (ex. Ligne du Col)" value="${E('Ligne ' + (V2.lgDe(z).length + 1))}">`}
    <div class="lg-liste">${ps.map(p => { const o = p.ligneId && (!t || String(p.ligneId) !== String(lid)) ? V2.lgTrouve(p.ligneId) : null; return `<label class="lg-ck"><input type="checkbox" value="${E(p.id)}" ${on.has(String(p.id)) ? 'checked' : ''}><b>${E(posteCourt(p.numero))}</b>${p.nom ? `<span>${E(p.nom)}</span>` : ''}${o ? `<em>déjà sur ${E(o.l.nom)}</em>` : ''}</label>`; }).join('') || '<div class="text-xs text-slate-500 p-2">Aucun poste dans cette zone : place d’abord des postes sur la carte.</div>'}</div>
    <button type="button" class="lg-big" onclick="V2.lgFicheOk('${E(z.id)}','${E(lid || '')}')">✓ ${t ? 'Enregistrer' : 'Créer la ligne avec les postes cochés'}</button>
    <button type="button" onclick="V2.lgRelier('${E(z.id)}','${E(lid || '')}')">🗺 Choisir les postes sur la carte</button><button type="button" onclick="V2.lgFicheFerme()">Fermer</button></div>`;
  m.onclick = e => { if (e.target === m) V2.lgFicheFerme(); }; };
V2.lgFicheOk = (zid, lid) => { const m = document.getElementById('lg-fiche'); if (!m) return; const coches = [...m.querySelectorAll('.lg-ck input:checked')].map(i => i.value);
  if (coches.length < 2) { alert('Coche au moins 2 postes pour faire une ligne.'); return; }
  const t = lid ? V2.lgTrouve(lid) : null; let ids = coches;
  if (t) { const avant = V2.lgOrdre(t.l); ids = avant.filter(id => coches.includes(id)).concat(coches.filter(id => !avant.includes(id))); } // on garde l'ordre déjà choisi
  const nom = t ? '' : ((document.getElementById('lg-nom') || {}).value || '').trim();
  V2.lgFicheFerme(); const l = V2.lgDepuis(zid, ids, nom, lid); if (l) V2.toast && V2.toast('✓ Ligne « ' + l.nom + ' » : ' + ids.length + ' postes'); };

// ===== v454 : assistant IA (serveur v303, Cloudflare Workers AI) =====
V2.iaAppel = async (mode, texte, contexte) => { const m = V2.mes(); if (!m || !m.s) return { error: 'Connecte-toi avec ton adresse mail et ton code pour utiliser l’assistant.' }; if (!navigator.onLine) return { error: 'Pas de réseau : l’assistant a besoin d’internet.' };
  const r = await V2.wcall('/ia', { s: m.s, mode, texte: String(texte || '').slice(0, 2500), contexte: String(contexte || '').slice(0, 7000) });
  if (r && r.error === 'clé refusée') return { error: 'L’assistant arrive bientôt (mise à jour du serveur en attente).' }; return r || { error: 'serveur injoignable' }; };
V2.iaSd = () => V2.lgSd ? V2.lgSd() : {};
V2.iaHn = id => { const h = (s.hunters || []).find(x => String(x.id) === String(id)); return h ? hn(h) : ''; };
V2.iaCtxBattue = () => { const sd = V2.iaSd(), z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || '')), L0 = [];
  L0.push('Équipe : ' + (s.name || '') + ' · ' + (s.commune || '')); L0.push('Date : ' + D + ' · séance ' + (typeof sessLabel === 'function' ? sessLabel(SESS) : SESS)); if (z) L0.push('Zone : ' + z.nom);
  if (sd.chefBattue) L0.push('Chef de battue : ' + sd.chefBattue); if (sd.heureDebutTraque || sd.heureFinTraque) L0.push('Traque : ' + (sd.heureDebutTraque || '?') + ' à ' + (sd.heureFinTraque || '?'));
  const as = Object.entries(sd.as || {}).filter(([, h]) => h); if (as.length) L0.push('Postes : ' + as.map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)), t = p && p.ligneId && V2.lgTrouve(p.ligneId); return (p ? p.numero : pid) + (t ? ' (' + t.l.nom + ')' : '') + ' = ' + V2.iaHn(hid); }).join(' ; '));
  const cl = Object.entries(sd.chefsLigne || {}).map(([lid, hid]) => { const t = V2.lgTrouve(lid); return t ? t.l.nom + ' : ' + V2.iaHn(hid) : ''; }).filter(Boolean); if (cl.length) L0.push('Chefs de ligne : ' + cl.join(' ; '));
  const tr = (sd.trackers || []).map(t => V2.iaHn(t.hunterId) || t.nom || 'traqueur'); if (tr.length) L0.push('Traqueurs : ' + tr.join(', '));
  const nb = (s.hunters || []).filter(h => { try { return isHunterPresentForDate(h, D, SESS); } catch (e) { return false; } }).length; if (nb) L0.push('Participants pointés : ' + nb);
  const k = (s.kills || []).filter(x => x && x.date === D && (x.session || '1') === SESS); L0.push('Prélèvements : ' + (k.length ? k.map(x => [x.sp + (x.code ? ' (' + x.code + ')' : ''), x.tireur, x.poste, x.w ? x.w + ' kg' : '', x.br ? 'bague ' + x.br : ''].filter(Boolean).join(', ')).join(' ; ') : 'aucun'));
  const inc = (sd.incidents || []).map(i => i && (i.txt || i.texte || i.note || i.type)).filter(Boolean); if (inc.length) L0.push('Incidents / observations : ' + inc.join(' ; '));
  return L0.join('\n'); };
V2.iaCtxQuestion = () => { const me = getCurrentHunter(), sd = V2.iaSd(), L0 = [];
  L0.push('Équipe : ' + (s.name || '') + ' · ' + (s.commune || '') + ' · saison ' + (s.seasonLabel || '')); if (me) L0.push('Le chasseur qui pose la question : ' + hn(me) + (isChiefAuthenticated() ? ' (chef de battue)' : ''));
  L0.push('Consignes du jour : ' + (sd.consignes || s.defaultConsigneText || '—'));
  try { L0.push('Règles de sécurité de l’équipe : ' + (V2.REGLES || []).join(' ')); } catch (e) {}
  if (s.avisAcca) L0.push('Avis de l’ACCA : ' + String(s.avisAcca).slice(0, 1200));
  L0.push('Espèces du carnet : ' + (typeof ANI !== 'undefined' ? ANI.map(a => a[0] + (a[1] ? ' (bague ' + a[1] + ')' : '')).join(', ') : ''));
  if (me) { const mk = (s.kills || []).filter(k => k && String(k.hunterId) === String(me.id) && (!s.season || k.date >= s.season)), c = {}; mk.forEach(k => { c[k.sp] = (c[k.sp] || 0) + 1; }); L0.push('Ses prélèvements en battue cette saison : ' + (mk.length ? Object.entries(c).map(([a, n]) => n + ' ' + a).join(', ') : 'aucun')); }
  const tous = (s.kills || []).filter(k => k && (!s.season || k.date >= s.season)), ct = {}; tous.forEach(k => { ct[k.sp] = (ct[k.sp] || 0) + 1; }); L0.push('Tableau de l’équipe cette saison : ' + (Object.entries(ct).map(([a, n]) => n + ' ' + a).join(', ') || 'aucun'));
  L0.push('Battue du jour :\n' + V2.iaCtxBattue()); return L0.join('\n'); };
// feuille de l'assistant
V2.iaFeuille = (titre, corps) => { V2.iaFerme(); const m = document.createElement('div'); m.id = 'ia-feuille'; m.className = 'lg-modal'; m.innerHTML = `<div class="lg-sheet ia-sheet"><div class="ia-tt"><b>✨ ${titre}</b><button type="button" aria-label="Fermer" onclick="V2.iaFerme()">✕</button></div>${corps}<div class="ia-note">Assistant gratuit : il peut se tromper, vérifie avant d’utiliser.</div></div>`; m.onclick = e => { if (e.target === m) V2.iaFerme(); }; document.body.appendChild(m); return m; };
V2.iaFerme = () => { const m = document.getElementById('ia-feuille'); if (m) m.remove(); };
V2.iaAttente = (el, txt) => { if (el) el.innerHTML = `<div class="ia-wait"><i></i><i></i><i></i> ${txt || 'L’assistant réfléchit…'}</div>`; };
V2.iaTexteHtml = t => V2.esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
V2.iaExemples = () => isChiefAuthenticated() ? ['Prépare la battue de samedi matin sur …', 'Jean au 7 un sanglier de 60 kg, Paul au 3 une biche bague …', 'Fais le compte rendu de la battue', 'Quelles sont les consignes du jour ?'] : ['Quelles sont les consignes du jour ?', 'Combien de sangliers j’ai pris cette saison ?', 'Qui est chef de ma ligne ?', 'Corrige mon message : …'];
V2.iaOuvrir = () => { V2.iaFeuille('Assistant', `<div class="ia-aide">Parle (micro), écris, ou joins une photo d’un document avec le trombone : une question, un message à corriger${isChiefAuthenticated() ? ', la battue à préparer, les prélèvements, le compte rendu' : ''}.</div>
  <textarea id="ia-q" class="in" rows="3" placeholder="Ta demande…"></textarea><button type="button" class="lg-big ia-go" onclick="V2.iaAutoGo()">Envoyer</button>
  <div class="ia-ex">${V2.iaExemples().map(x => `<button type="button" onclick="const t=document.getElementById('ia-q');t.value=this.textContent.replace(/ …$/,' ');t.focus()">${E(x)}</button>`).join('')}</div><div id="ia-rep" class="ia-rep"></div>`); setTimeout(() => { const t = document.getElementById('ia-q'); t && t.focus(); }, 100); };
V2.iaAutoGo = async () => { const q = ((document.getElementById('ia-q') || {}).value || '').trim(), o = document.getElementById('ia-rep'); if (!q) return; V2.iaAttente(o);
  const chef = isChiefAuthenticated(), ctx = [V2.iaCtxQuestion(), chef ? V2.iaCtxBattuePrep() : '', chef ? V2.iaCtxPrelev() : ''].filter(Boolean).join('\n');
  const m = V2.mes(); if (!m || !m.s) { o.innerHTML = `<div class="ia-err">Connecte-toi avec ton adresse mail et ton code pour utiliser l’assistant.</div>`; return; }
  if (!navigator.onLine) { o.innerHTML = `<div class="ia-err">Pas de réseau : l’assistant a besoin d’internet.</div>`; return; }
  let r = await V2.wcall('/ia', { s: m.s, mode: 'auto', chef, texte: q.slice(0, 2500), contexte: ctx.slice(0, 7000) }); if (r && r.error === 'clé refusée') r = { error: 'L’assistant arrive bientôt (mise à jour du serveur en attente).' }; r = r || { error: 'serveur injoignable' };
  if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; }
  const a = r.action || 'question';
  if (a === '_sortie') return; // déjà envoyé vers Mon Carnet d'Or
  if (a === 'prelev' && chef) return V2.iaPrelevRes(r, o);
  if (a === 'battue' && chef) return V2.iaBattueRes(r, o);
  if (a === 'resume' && chef) return V2.iaResumeRes(r, o);
  if (a === 'redige') { V2._iaTxt = r.texte; V2._iaCible = ''; o.innerHTML = `<div class="ia-txt">${V2.iaTexteHtml(r.texte)}</div><div class="ia-row"><button type="button" onclick="V2.iaCopier()">📋 Copier</button></div>`; return; }
  o.innerHTML = `<div class="ia-moi">${V2.esc(q)}</div><div class="ia-txt">${V2.iaTexteHtml(r.texte)}</div>`; const t = document.getElementById('ia-q'); if (t) { t.value = ''; t.placeholder = 'Autre chose ?'; } };
// 1) question
V2.iaQuestion = q => { V2.iaFeuille('Poser une question', `<textarea id="ia-q" class="in" rows="3" placeholder="Ex. : combien de sangliers ai-je pris cette saison ? Quelles sont les consignes de sécurité du jour ?">${V2.esc(q || '')}</textarea><button type="button" class="lg-big ia-go" onclick="V2.iaQuestionGo()">Demander</button><div id="ia-rep" class="ia-rep"></div>`); setTimeout(() => { const t = document.getElementById('ia-q'); t && t.focus(); }, 100); };
V2.iaQuestionGo = async () => { const q = (document.getElementById('ia-q') || {}).value || '', o = document.getElementById('ia-rep'); if (!q.trim()) return; V2.iaAttente(o); const r = await V2.iaAppel('question', q, V2.iaCtxQuestion());
  if (o) o.innerHTML = r.ok ? `<div class="ia-txt">${V2.iaTexteHtml(r.texte)}</div>` : `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; };
// 2) rédiger
V2.iaRedige = (txt, cible) => { V2._iaCible = cible || ''; V2.iaFeuille('Aider à rédiger', `<textarea id="ia-q" class="in" rows="4" placeholder="Écris ton message comme il vient, l’assistant le remet au propre.">${V2.esc(txt || '')}</textarea><button type="button" class="lg-big ia-go" onclick="V2.iaRedigeGo()">Améliorer</button><div id="ia-rep" class="ia-rep"></div>`); };
V2.iaRedigeGo = async () => { const q = (document.getElementById('ia-q') || {}).value || '', o = document.getElementById('ia-rep'); if (!q.trim()) return; V2.iaAttente(o); const r = await V2.iaAppel('redige', q, '');
  if (!o) return; if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; } V2._iaTxt = r.texte;
  o.innerHTML = `<div class="ia-txt">${V2.iaTexteHtml(r.texte)}</div><div class="ia-row">${V2._iaCible ? `<button type="button" class="lg-big" onclick="V2.iaVersCabane()">Mettre dans mon message</button>` : ''}<button type="button" onclick="V2.iaCopier()">📋 Copier</button></div>`; };
V2.iaCopier = async () => { try { await navigator.clipboard.writeText(V2._iaTxt || ''); V2.toast && V2.toast('✓ Copié'); } catch (e) { try { navigator.share && navigator.share({ text: V2._iaTxt || '' }); } catch (er) {} } };
V2.iaVersCabane = () => { const t = document.getElementById(V2._iaCible || 'cab-txt'); if (t) { t.value = V2._iaTxt || ''; t.dispatchEvent(new Event('input', { bubbles: true })); } V2.iaFerme(); setTimeout(() => t && t.focus(), 80); };
// 3) compte rendu (chef)
V2.iaResume = async () => { if (!isChiefAuthenticated()) return; const m = V2.iaFeuille('Compte rendu de la battue', `<div id="ia-rep" class="ia-rep"></div>`), o = m.querySelector('#ia-rep'); V2.iaAttente(o, 'Rédaction du compte rendu…');
  const r = await V2.iaAppel('resume', '', V2.iaCtxBattue()); V2.iaResumeRes(r, o); };
V2.iaResumeRes = (r, o) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; } V2._iaTxt = String(r.texte).replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '');
  o.innerHTML = `<textarea id="ia-cr" class="in" rows="10">${V2.esc(V2._iaTxt)}</textarea><div class="ia-row"><button type="button" class="lg-big" onclick="V2._iaTxt=document.getElementById('ia-cr').value;V2.iaVersEquipe()">Envoyer dans La Cabane</button><button type="button" onclick="V2._iaTxt=document.getElementById('ia-cr').value;V2.iaCopier()">📋 Copier</button></div>`; };
V2.iaVersEquipe = () => { const t = V2._iaTxt || ''; V2.iaFerme(); try { go('chat'); } catch (e) {} setTimeout(() => { try { if (V2.CAB && V2.cabOuvrir && V2.CAB_EQ) V2.cabOuvrir(V2.CAB_EQ); } catch (e) {} setTimeout(() => { const x = document.getElementById('cab-txt'); if (x) { x.value = t; x.dispatchEvent(new Event('input', { bubbles: true })); x.focus(); } else { V2._iaTxt = t; V2.iaCopier(); } }, 500); }, 400); };
// 4) plusieurs prélèvements dictés (chef)
V2.iaNorm = x => (typeof stripAccents === 'function' ? stripAccents(String(x || '')) : String(x || '').toLowerCase()).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
V2.iaTrouveH = nom => { const n = V2.iaNorm(nom); if (!n) return null; const hs = (s.hunters || []).filter(Boolean); const sc = h => { const a = V2.iaNorm(h.prenom), b = V2.iaNorm(h.nom), f = V2.iaNorm(hn(h)); if (f === n || (a + ' ' + b) === n || (b + ' ' + a) === n) return 3; if (n.split(' ').every(w => (a + ' ' + b).split(' ').includes(w))) return 2; const w = n.split(' '); if ((a.length > 1 && w.includes(a)) || (b.length > 1 && w.includes(b))) return 1; return 0; }; // mots entiers seulement
  const best = hs.map(h => [sc(h), h]).filter(x => x[0]).sort((x, y) => y[0] - x[0]); return best.length && (best.length === 1 || best[0][0] > best[1][0]) ? best[0][1] : (best.length ? best[0][1] : null); };
V2.iaTrouveP = num => { const n = String(num || '').match(/\d+/); if (!n) return null; return (s.postes || []).find(p => V2.lgNum(p.numero) === Number(n[0])) || null; };
V2.iaPosteDe = hid => { const sd = V2.iaSd(); const pid = Object.keys(sd.as || {}).find(k => String(sd.as[k]) === String(hid)); return pid ? (s.postes || []).find(p => String(p.id) === String(pid)) : null; };
V2.iaSp = e => { let n = V2.iaNorm(e); if (typeof ANI === 'undefined') return e || 'Sanglier'; if (/\b(laie|marcassin|solitaire|ragot|verrat|cochon|sanglier)/.test(n)) n = 'sanglier';
  const a = ANI.find(x => V2.iaNorm(x[0]) === n) || ANI.find(x => n && n.length > 3 && (V2.iaNorm(x[0]).includes(n) || n.includes(V2.iaNorm(x[0])))); return a ? a[0] : ''; }; // espèce inconnue : le chef choisit
V2.iaPrelev = () => { if (!isChiefAuthenticated()) return; V2.iaFeuille('Dicter plusieurs prélèvements', `<div class="ia-aide">Dicte ou écris tout d’un coup (touche le micro du clavier). Ex. : « Jean Martin au poste 7 un sanglier de 62 kilos, Paul au 3 un chevreuil bague 1245, et Marc une laie de 48 kilos. »</div><textarea id="ia-q" class="in" rows="4" placeholder="Les prélèvements de la battue…"></textarea><button type="button" class="lg-big ia-go" onclick="V2.iaPrelevGo()">Analyser</button><div id="ia-rep" class="ia-rep"></div>`); setTimeout(() => { const t = document.getElementById('ia-q'); t && t.focus(); }, 100); };
V2.iaPrelevGo = async () => { const q = (document.getElementById('ia-q') || {}).value || '', o = document.getElementById('ia-rep'); if (!q.trim()) return; V2.iaAttente(o, 'Lecture des prélèvements…');
  const ctx = 'Espèces possibles : ' + (typeof ANI !== 'undefined' ? ANI.map(a => a[0]).join(', ') : 'Sanglier') + '\nChasseurs de l’équipe : ' + (s.hunters || []).filter(Boolean).map(h => hn(h)).join(', ') + '\nPostes du jour : ' + Object.entries(V2.iaSd().as || {}).filter(([, h]) => h).map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)); return (p ? p.numero : '') + ' = ' + V2.iaHn(hid); }).join(' ; ');
  const r = await V2.iaAppel('prelev', q, ctx); V2.iaPrelevRes(r, o); };
V2.iaCtxPrelev = () => 'Espèces possibles : ' + (typeof ANI !== 'undefined' ? ANI.map(a => a[0]).join(', ') : 'Sanglier') + '\nChasseurs de l’équipe : ' + (s.hunters || []).filter(Boolean).map(h => hn(h)).join(', ') + '\nPostes du jour : ' + Object.entries(V2.iaSd().as || {}).filter(([, h]) => h).map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)); return (p ? p.numero : '') + ' = ' + V2.iaHn(hid); }).join(' ; ');
V2.iaPrelevRes = (r, o) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; }
  let l = []; try { const m = String(r.texte).match(/\{[\s\S]*\}/); l = (JSON.parse(m ? m[0] : r.texte).prelevements || []).filter(x => x && typeof x === 'object').slice(0, 30); } catch (e) {}
  if (!l.length) { o.innerHTML = `<div class="ia-err">Je n’ai pas compris de prélèvement. Reformule en citant pour chacun : le tireur, l’animal, et si possible le poste et le poids.</div>`; return; }
  V2._iaPr = l.map(x => { const h = V2.iaTrouveH(x.tireur), p = V2.iaTrouveP(x.poste) || (h ? V2.iaPosteDe(h.id) : null); return { sp: V2.iaSp(x.espece), esp: String(x.espece || ''), hid: h ? String(h.id) : '', pid: p ? String(p.id) : '', w: String(x.poids || '').replace(',', '.').replace(/[^\d.]/g, ''), br: String(x.bague || '').trim(), lu: x.tireur || '' }; });
  V2.iaPrelevListe(); };
V2.iaPrelevListe = () => { const o = document.getElementById('ia-rep'); if (!o) return; const sd = V2.iaSd(), zp = (s.postes || []).filter(p => p && (!sd.zoneId || posteZones(p).map(String).includes(String(sd.zoneId)) || Object.keys(sd.as || {}).includes(String(p.id)))), H = (s.hunters || []).filter(Boolean);
  o.innerHTML = `<div class="ia-pr">${V2._iaPr.map((x, i) => `<div class="ia-pri"><div class="ia-prh"><b>${i + 1}</b><select onchange="V2._iaPr[${i}].sp=this.value"${x.sp ? '' : ' class="ia-manque"'}>${x.sp ? '' : `<option value="" selected>— Espèce à choisir${x.esp ? ' (« ' + E(x.esp) + ' »)' : ''} —</option>`}${(typeof ANI !== 'undefined' ? ANI : [['Sanglier', '']]).map(a => `<option ${a[0] === x.sp ? 'selected' : ''}>${E(a[0])}</option>`).join('')}</select><button type="button" aria-label="Retirer" onclick="V2._iaPr.splice(${i},1);V2.iaPrelevListe()">✕</button></div>
      <label>Tireur${x.lu && !x.hid ? ` <em>« ${E(x.lu)} » non trouvé</em>` : ''}<select onchange="V2._iaPr[${i}].hid=this.value;const p=V2.iaPosteDe(this.value);if(p){V2._iaPr[${i}].pid=String(p.id);V2.iaPrelevListe();}"><option value="">— Choisir —</option>${H.map(h => `<option value="${E(h.id)}" ${String(h.id) === x.hid ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}</select></label>
      <div class="ia-prg"><label>Poste<select onchange="V2._iaPr[${i}].pid=this.value"><option value="">—</option>${zp.map(p => `<option value="${E(p.id)}" ${String(p.id) === x.pid ? 'selected' : ''}>${E(posteCourt(p.numero))}</option>`).join('')}</select></label><label>Poids (kg)<input inputmode="decimal" value="${E(x.w)}" oninput="V2._iaPr[${i}].w=this.value"></label><label>Bague<input value="${E(x.br)}" oninput="V2._iaPr[${i}].br=this.value" autocapitalize="characters"></label></div></div>`).join('')}</div>
    ${V2._iaPr.length ? `<button type="button" class="lg-big" onclick="V2.iaPrelevOk()">✓ Enregistrer ${V2._iaPr.length} prélèvement${V2._iaPr.length > 1 ? 's' : ''}</button>` : ''}`; };
V2.iaPrelevOk = () => { if (!isChiefAuthenticated()) return; const l = V2._iaPr || []; if (l.some(x => !x.sp)) { alert('Choisis l’espèce de chaque prélèvement.'); return; } const sans = l.filter(x => !x.hid).length; if (sans && !confirm(sans + ' prélèvement(s) sans tireur. Enregistrer quand même ?')) return;
  const me = getCurrentHunter(), heure = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); if (!Array.isArray(s.kills)) s.kills = []; try { reviveDeletedDay(D, SESS); } catch (e) {}
  let src = 'A'; try { const g = gSources(); if (g && g[0]) src = g[0].id; } catch (e) {}
  l.forEach((x, i) => { const h = (s.hunters || []).find(y => String(y.id) === String(x.hid)), p = (s.postes || []).find(y => String(y.id) === String(x.pid)), a = typeof ANI !== 'undefined' ? ANI.find(z => z[0] === x.sp) : null, boar = x.sp === 'Sanglier';
    s.kills.push({ id: 'k' + (Date.now() + i), date: D, session: SESS, src: boar ? '' : src, sp: x.sp, code: a ? a[1] || '' : '', posteId: x.pid || '', hunterId: x.hid || '', poste: p ? `${p.numero} ${p.nom || ''}`.trim() : '', tireur: h ? hn(h) : '', w: x.w || '', br: boar ? '' : (x.br || ''), photo: '', declaredByRole: 'chief', declaredById: me ? String(me.id) : '', validated: true, validatedAt: heure, validatedBy: (typeof loggedHunterName !== 'undefined' && loggedHunterName) || 'Chef de battue', viaIA: true });
    if (boar && D >= (s.season || '1900-01-01') && D <= (s.seasonEnd || '2999-12-31')) s.boarSeasonTotal = (Number(s.boarSeasonTotal) || 0) + 1; });
  try { chiefEnsureSessionObj(); } catch (e) {} try { pushSharedChiefSliceNow(['battues', 'kills', 'boarSeasonTotal']); } catch (e) {} try { saveState({ immediate: true }); } catch (e) {} try { renderAll(); } catch (e) {} try { ChiefConsole.render(); } catch (e) {}
  V2.iaFerme(); V2.toast && V2.toast('✓ ' + l.length + ' prélèvement' + (l.length > 1 ? 's' : '') + ' enregistré' + (l.length > 1 ? 's' : '')); };
// accès : carte « Assistant » sous Mon Carnet d'Or, et bouton ✨ dans La Cabane
(() => { const h0 = V2.apHome; V2.apHome = (...a) => h0(...a) + `<button type="button" onclick="V2.iaOuvrir()" class="ia-home"><span class="ia-ico">✨</span><span><b>Assistant</b><small>Parle-lui directement : une question, un message${'${CHEF}'}</small></span><span aria-hidden="true">›</span></button>`.replace('${CHEF}', isChiefAuthenticated() ? ', la battue, les prélèvements' : ''); })();
false && setInterval(() => { try { const t = document.getElementById('cab-txt'); if (!t || document.getElementById('cab-ia')) return; /* v462 : ✨ rangé dans le menu + */ const b = document.createElement('button'); b.type = 'button'; b.id = 'cab-ia'; b.className = 'cab-ia'; b.setAttribute('aria-label', 'Aide à la rédaction'); b.textContent = '✨'; b.onclick = () => V2.iaRedige(t.value, 'cab-txt'); t.parentNode.insertBefore(b, t); } catch (e) {} }, 900);

// ===== v455 : préparer toute la battue à la voix (chef) =====
V2.iaHeure = t => { const m = String(t || '').match(/(\d{1,2})\s*[h:]\s*(\d{0,2})/i); if (!m) return ''; const h = +m[1], mi = +(m[2] || 0); return h < 24 && mi < 60 ? String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0') : ''; };
V2.iaZone = n => { const x = V2.iaNorm(n); if (!x) return null; const zs = (typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || [])); return zs.find(z => V2.iaNorm(z.nom) === x) || zs.find(z => V2.iaNorm(z.nom).includes(x) || x.includes(V2.iaNorm(z.nom))) || null; };
V2.iaLigne = n => { const x = V2.iaNorm(n); if (!x) return null; const ls = (s.zones || []).flatMap(V2.lgDe); return ls.find(l => V2.iaNorm(l.nom) === x) || ls.find(l => V2.iaNorm(l.nom).includes(x) || x.includes(V2.iaNorm(l.nom))) || null; };
V2.iaBattue = () => { if (!isChiefAuthenticated()) return; V2.iaFeuille('Préparer la battue à la voix', `<div class="ia-aide">Dis tout d’un coup (micro du clavier). Ex. : « Battue samedi matin sur La Coume, chef Rémi, secrétaire Paul. Présents Jean, Marc et Luc. Jean au poste 7, Marc au 3, Luc et Pierre aux chiens. Chef de la ligne du Col : Jean. Début 8 h 30, fin 12 h. »</div><textarea id="ia-q" class="in" rows="5" placeholder="La battue…"></textarea><button type="button" class="lg-big ia-go" onclick="V2.iaBattueGo()">Analyser</button><div id="ia-rep" class="ia-rep"></div>`); setTimeout(() => { const t = document.getElementById('ia-q'); t && t.focus(); }, 100); };
V2.iaBattueGo = async () => { const q = (document.getElementById('ia-q') || {}).value || '', o = document.getElementById('ia-rep'); if (!q.trim()) return; V2.iaAttente(o, 'Préparation du carnet…');
  const j = new Date(), jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const ctx = 'Date du jour : ' + jours[j.getDay()] + ' ' + toIsoLocal(j) + '\nZones : ' + (typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || [])).map(z => z.nom).join(', ') + '\nLignes de postes : ' + ((s.zones || []).flatMap(z => V2.lgDe(z).map(l => l.nom + ' (' + z.nom + ')')).join(', ') || 'aucune') + '\nChasseurs : ' + (s.hunters || []).filter(h => h && !h.isGuest).map(h => hn(h)).join(', ') + '\nPostes : ' + V2.lgTri((s.postes || []).filter(Boolean)).map(p => posteCourt(p.numero)).join(', ');
  const r = await V2.iaAppel('battue', q, ctx); V2.iaBattueRes(r, o); };
V2.iaCtxBattuePrep = () => { const j = new Date(), jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']; return 'Date du jour : ' + jours[j.getDay()] + ' ' + toIsoLocal(j) + '\nZones : ' + (typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || [])).map(z => z.nom).join(', ') + '\nLignes de postes : ' + ((s.zones || []).flatMap(z => V2.lgDe(z).map(l => l.nom + ' (' + z.nom + ')')).join(', ') || 'aucune') + '\nChasseurs : ' + (s.hunters || []).filter(h => h && !h.isGuest).map(h => hn(h)).join(', ') + '\nPostes : ' + V2.lgTri((s.postes || []).filter(Boolean)).map(p => posteCourt(p.numero)).join(', '); };
V2.iaBattueRes = (r, o) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; }
  let x = null; try { const m = String(r.texte).match(/\{[\s\S]*\}/); x = JSON.parse(m ? m[0] : r.texte); } catch (e) {}
  if (!x || typeof x !== 'object') { o.innerHTML = `<div class="ia-err">Je n’ai pas compris. Reformule en citant la zone, les présents et qui est à quel poste.</div>`; return; }
  const H = n => { const h = V2.iaTrouveH(n); return h ? String(h.id) : ''; }, arr = v => Array.isArray(v) ? v : (v ? [v] : []);
  const B = { date: /^\d{4}-\d{2}-\d{2}$/.test(String(x.date || '')) ? x.date : D, sess: /apr/i.test(String(x.seance || '')) ? '2' : /mat/i.test(String(x.seance || '')) ? '1' : SESS,
    zid: (V2.iaZone(x.zone) || {}).id || '', zoneLue: x.zone || '', chef: H(x.chef), chefLu: x.chef || '', secr: H(x.secretaire), secrLu: x.secretaire || '', debut: V2.iaHeure(x.debut), fin: V2.iaHeure(x.fin), cloture: V2.iaHeure(x.cloture), consignes: String(x.consignes || '').slice(0, 500),
    postes: arr(x.postes).map(y => ({ hid: H(y && y.tireur), lu: (y && y.tireur) || '', pid: ((V2.iaTrouveP(y && y.poste)) || {}).id || '' })).filter(y => y.hid || y.pid),
    trac: arr(x.traqueurs).map(n => ({ hid: H(n), lu: n })), cl: arr(x.chefsLigne).map(y => ({ lid: ((V2.iaLigne(y && y.ligne)) || {}).id || '', hid: H(y && y.tireur), lu: (y && y.ligne) || '' })).filter(y => y.lid || y.hid),
    pres: [], abs: arr(x.absents).map(H).filter(Boolean), nonTrouves: [] };
  const P = new Set(arr(x.presents).map(H).filter(Boolean)); B.postes.forEach(y => y.hid && P.add(y.hid)); B.trac.forEach(y => y.hid && P.add(y.hid)); B.cl.forEach(y => y.hid && P.add(y.hid)); if (B.chef) P.add(B.chef); B.pres = [...P].filter(h => !B.abs.includes(h));
  B.nonTrouves = [...new Set([...arr(x.presents), ...B.postes.filter(y => !y.hid && y.lu).map(y => y.lu), ...B.trac.filter(y => !y.hid).map(y => y.lu)].filter(n => n && !H(n)))];
  V2._iaB = B; V2.iaBattueListe(); };
V2.iaBattueListe = () => { const o = document.getElementById('ia-rep'), B = V2._iaB; if (!o || !B) return; const HS = (s.hunters || []).filter(Boolean), hsel = (v, f) => `<select onchange="${f}"><option value="">—</option>${HS.map(h => `<option value="${E(h.id)}" ${String(h.id) === String(v) ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}</select>`;
  const zs = typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || []), ps = V2.lgTri((s.postes || []).filter(p => p && (!B.zid || posteZones(p).map(String).includes(String(B.zid)) || p.ligneId)));
  o.innerHTML = `<div class="ia-bt">
    <div class="ia-prg"><label>Date<input type="date" value="${E(B.date)}" onchange="V2._iaB.date=this.value"></label><label>Séance<select onchange="V2._iaB.sess=this.value"><option value="1" ${B.sess === '1' ? 'selected' : ''}>Matin</option><option value="2" ${B.sess === '2' ? 'selected' : ''}>Après-midi</option></select></label><label>Zone${B.zoneLue && !B.zid ? ` <em>« ${E(B.zoneLue)} » ?</em>` : ''}<select onchange="V2._iaB.zid=this.value;V2.iaBattueListe()"><option value="">—</option>${zs.map(z => `<option value="${E(z.id)}" ${String(z.id) === String(B.zid) ? 'selected' : ''}>${E(z.nom)}</option>`).join('')}</select></label></div>
    <div class="ia-prg2"><label>Chef de battue${B.chefLu && !B.chef ? ` <em>« ${E(B.chefLu)} » ?</em>` : ''}${hsel(B.chef, 'V2._iaB.chef=this.value')}</label><label>Secrétaire${B.secrLu && !B.secr ? ` <em>« ${E(B.secrLu)} » ?</em>` : ''}${hsel(B.secr, 'V2._iaB.secr=this.value')}</label></div>
    <div class="ia-prg"><label>Début<input type="time" value="${E(B.debut)}" onchange="V2._iaB.debut=this.value"></label><label>Fin<input type="time" value="${E(B.fin)}" onchange="V2._iaB.fin=this.value"></label><label>Clôture<input type="time" value="${E(B.cloture)}" onchange="V2._iaB.cloture=this.value"></label></div>
    <div class="ia-sec">Présents (${B.pres.length})</div><div class="ia-chips">${B.pres.map((h, i) => `<span>${E(V2.iaHn(h))}<button type="button" aria-label="Retirer" onclick="V2._iaB.pres.splice(${i},1);V2.iaBattueListe()">✕</button></span>`).join('') || '<em>aucun</em>'}</div>
    ${B.nonTrouves.length ? `<div class="ia-warn">Non trouvés dans l’équipe : ${B.nonTrouves.map(n => '« ' + E(n) + ' »').join(', ')}. Ajoute-les à la main dans le carnet.</div>` : ''}
    <div class="ia-sec">Postes (${B.postes.length})</div>${B.postes.map((y, i) => `<div class="ia-prg2"><label>Poste<select onchange="V2._iaB.postes[${i}].pid=this.value"><option value="">—</option>${ps.map(p => `<option value="${E(p.id)}" ${String(p.id) === String(y.pid) ? 'selected' : ''}>${E(posteCourt(p.numero))}</option>`).join('')}</select></label><label>Chasseur${y.lu && !y.hid ? ` <em>« ${E(y.lu)} » ?</em>` : ''}${hsel(y.hid, `V2._iaB.postes[${i}].hid=this.value`)}</label></div>`).join('') || '<em class="ia-vide">aucun poste dicté</em>'}
    ${B.trac.length ? `<div class="ia-sec">Traqueurs (${B.trac.length})</div><div class="ia-chips">${B.trac.map(y => `<span>${E(y.hid ? V2.iaHn(y.hid) : '« ' + y.lu + ' » ?')}</span>`).join('')}</div>` : ''}
    ${B.cl.length ? `<div class="ia-sec">Chefs de ligne</div><div class="ia-chips">${B.cl.map(y => { const t = y.lid && V2.lgTrouve(y.lid); return `<span>${E(t ? t.l.nom : '« ' + y.lu + ' » ?')} : ${E(y.hid ? V2.iaHn(y.hid) : '?')}</span>`; }).join('')}</div>` : ''}
    ${B.consignes ? `<label class="ia-lab">Consignes<textarea class="in" rows="2" oninput="V2._iaB.consignes=this.value">${E(B.consignes)}</textarea></label>` : ''}
    <button type="button" class="lg-big" onclick="V2.iaBattueOk()">✓ Remplir le carnet de battue</button><div class="ia-note">Le carnet est rempli en brouillon : tu vérifies, puis « Enregistrer &amp; publier ».</div></div>`; };
V2.iaBattueOk = () => { const B = V2._iaB; if (!B || !isChiefAuthenticated()) return; const CC = ChiefConsole;
  try { if (B.date && B.date !== D) D = B.date; if (B.sess !== SESS) SESS = B.sess; } catch (e) {}
  const obj = chiefEnsureSessionObj(); if (B.zid) { try { CC.setZone(B.zid); } catch (e) {} }
  const f = (k, v) => { if (v) { try { CC.draftCarnetField(k, v); } catch (e) { obj[k] = v; } } };
  f('chefBattue', B.chef ? V2.iaHn(B.chef) : ''); f('secretaireBattue', B.secr ? V2.iaHn(B.secr) : ''); f('heureDebutTraque', B.debut); f('heureFinTraque', B.fin); f('heureCloture', B.cloture); f('consignes', B.consignes);
  B.pres.forEach(hid => { const h = (s.hunters || []).find(x => String(x.id) === String(hid)); if (h && !isHunterPresentForDate(h, D, SESS)) { try { CC.togglePresence(hid); } catch (e) {} } });
  B.postes.forEach(y => { if (y.pid && y.hid) { try { CC.assignPost(y.pid, y.hid); } catch (e) {} } });
  const o2 = chiefEnsureSessionObj(); if (!Array.isArray(o2.trackers)) o2.trackers = []; const z = (s.zones || []).find(x => String(x.id) === String(o2.zoneId || '')); let c = [42.675, 2.31]; try { if (z && z.pts && z.pts.length > 2) c = getPolygonCenter(z.pts); } catch (e) {}
  B.trac.filter(y => y.hid && !o2.trackers.some(t => String(t.hunterId) === String(y.hid))).forEach((y, i) => o2.trackers.push({ id: 'tr_' + Date.now() + '_' + i, hunterId: String(y.hid), zoneId: String(o2.zoneId || ''), label: 'Traqueur principal', lat: +(+c[0] + i * 0.00025).toFixed(6), lng: +(+c[1] + i * 0.00025).toFixed(6), radius: 150 }));
  if (B.trac.length) o2._trackersUpdatedAt = Date.now();
  B.cl.forEach(y => { if (y.lid && y.hid) V2.lgChefSet(y.lid, y.hid); });
  try { persistLocalStateNow(); } catch (e) {} try { saveState({ immediate: true }); } catch (e) {}
  V2.iaFerme(); try { go('chef'); CC.setTab('carnet'); } catch (e) {} try { renderAll(); } catch (e) {} V2.toast && V2.toast('✓ Carnet rempli : vérifie puis « Enregistrer & publier »'); };
// accès : menu de l'assistant et haut du carnet de battue
// (v456 : plus de catégories, une seule zone de texte)

// ===== v457 : parler directement à l'assistant (touche micro) =====
V2.iaMicStop = () => { clearTimeout(V2._iaMicT); V2._iaVoulu = true; try { V2._iaRec && V2._iaRec.stop(); } catch (e) {} };
/* v463 : on laisse le temps de commencer à parler (8 s), puis 1,8 s de silence après la dernière parole ; si le téléphone coupe tout seul, on relance l'écoute (jusqu'à 60 s) */
V2.iaMic = (cible, fin) => { const R = window.SpeechRecognition || window.webkitSpeechRecognition, x = document.getElementById(cible || 'ia-q'), b = document.getElementById('ia-mic');
  if (!R) { if (x) x.focus(); const r = document.getElementById('ia-rep'); if (r) r.innerHTML = '<div class="ia-warn">Sur ce téléphone, touche la case puis le micro du clavier pour dicter.</div>'; return; }
  if (V2._iaRec) { V2.iaMicStop(); return; }
  const base = x ? x.value.trim() : '', lbl = t => { if (b) { const sp = b.querySelector('span'); if (sp) sp.textContent = t; } };
  const t0 = Date.now(); let deja = '', parle = false, dernier = 0, erreur = false; V2._iaVoulu = false;
  const attente = ms => { clearTimeout(V2._iaMicT); V2._iaMicT = setTimeout(V2.iaMicStop, ms); };
  const ecrire = txt => { if (x) x.value = [base, deja, txt].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(); };
  const lancer = () => { const rec = new R(); V2._iaRec = rec; rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
    let morceau = '';
    rec.onresult = ev => { let t = ''; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; morceau = t.trim(); ecrire(morceau); if (morceau) { parle = true; dernier = Date.now(); attente(1800); } };
    rec.onerror = ev => { const e = String(ev && ev.error || ''), r = document.getElementById('ia-rep');
      if (/not-allowed|service-not-allowed|audio-capture/.test(e)) { erreur = true; if (r) r.innerHTML = '<div class="ia-warn">Le micro n’est pas autorisé pour l’appli : utilise le micro du clavier dans la case.</div>'; }
      else if (/network/.test(e)) { erreur = true; if (r) r.innerHTML = '<div class="ia-warn">Pas de réseau pour la reconnaissance vocale.</div>'; } };
    rec.onend = () => { if (morceau) deja = [deja, morceau].filter(Boolean).join(' ');
      const encore = !V2._iaVoulu && !erreur && Date.now() - t0 < 60000 && (!parle || Date.now() - dernier < 1800);
      if (encore) { try { lancer(); return; } catch (e) {} }
      clearTimeout(V2._iaMicT); V2._iaRec = null; if (b) b.classList.remove('on'); lbl('Toucher pour parler');
      if (x && x.value.trim() && x.value.trim() !== base && typeof fin === 'function') fin(); };
    rec.start(); };
  if (b) b.classList.add('on'); lbl('J’écoute… parle, puis touche pour finir'); attente(8000);
  try { lancer(); } catch (e) { V2._iaRec = null; if (b) b.classList.remove('on'); if (x) x.focus(); } };
V2.iaMicBtn = fin => `<button type="button" id="ia-mic" class="vx-mic ia-mic" onclick="V2.iaMic('ia-q',${fin})" aria-label="Parler à l’assistant">${V2.vxIco || '🎤'}<span>Toucher pour parler</span></button>`;
// la feuille principale : gros bouton micro, envoi automatique à la fin de la phrase
(() => { const o0 = V2.iaOuvrir; V2.iaOuvrir = (ecoute) => { o0(); const t = document.getElementById('ia-q'); if (t) { t.insertAdjacentHTML('beforebegin', V2.iaMicBtn('V2.iaAutoGo')); t.rows = 2; t.placeholder = 'Ou écris ta demande…'; }
  if (ecoute) setTimeout(() => V2.iaMic('ia-q', V2.iaAutoGo), 250); }; })();
// mêmes micros dans « Préparer la battue » et « Dicter plusieurs prélèvements »
(() => { const b0 = V2.iaBattue, p0 = V2.iaPrelev; const add = go => { const t = document.getElementById('ia-q'); if (t && !document.getElementById('ia-mic')) t.insertAdjacentHTML('beforebegin', V2.iaMicBtn(go)); };
  V2.iaBattue = () => { b0(); add('V2.iaBattueGo'); }; V2.iaPrelev = () => { p0(); add('V2.iaPrelevGo'); }; })();
V2.iaFerme = (f0 => () => { V2.iaMicStop(); f0(); })(V2.iaFerme);
// raccourci micro sur la carte « Assistant » de l'accueil
(() => { const h0 = V2.apHome; V2.apHome = (...a) => h0(...a).replace('<span aria-hidden="true">›</span></button>', '<span class="ia-hmic" role="button" aria-label="Parler à l’assistant" onclick="event.stopPropagation();V2.iaOuvrir(true)">' + (V2.vxIco || '🎤') + '</span></button>'); })();

// ===== v458 : créer les chasseurs à partir d'une photo du listing (carnet manuscrit, tableau…) =====
V2.ilReduit = f => new Promise((ok, ko) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const M = 1800, k = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.82)); }; im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('photo illisible')); }; im.src = u; });
V2.iaListing = () => { if (!isChiefAuthenticated()) return; V2.iaFeuille('Créer les chasseurs depuis une photo', `<div class="ia-aide">Prends en photo le listing de l’équipe (carnet, tableau, feuille), <b>bien à plat, une page par photo</b>, avec de la lumière. L’assistant relève les noms, mails, téléphones, adresses et numéros de permis. Tu vérifies tout avant de créer.</div>
  <button type="button" class="lg-big" onclick="V2.ilChoisir(true)">📷 Prendre la photo</button><button type="button" onclick="V2.ilChoisir(false)">🖼 Choisir des photos</button><div id="ia-rep" class="ia-rep"></div>`); V2._il = []; };
V2.ilChoisir = cam => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.setAttribute('capture', 'environment'); else i.multiple = true; i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => { const fs = [...(i.files || [])].slice(0, 6); i.remove(); if (fs.length) V2.ilLire(fs); }; i.click(); };
V2.ilLire = async fs => { const o = document.getElementById('ia-rep'); if (!o) return; const m = V2.mes(); if (!m || !m.s) { o.innerHTML = '<div class="ia-err">Connecte-toi avec ton adresse mail et ton code pour utiliser l’assistant.</div>'; return; }
  let n = 0; for (const f of fs) { n++; V2.iaAttente(o, 'Lecture de la photo ' + n + (fs.length > 1 ? ' / ' + fs.length : '') + '… (jusqu’à une minute)');
    let img; try { img = await V2.ilReduit(f); } catch (e) { continue; }
    let r = await V2.wcall('/ia-image', { s: m.s, image: img, contexte: (s.name || '') + ' · ' + (s.commune || '') }); if (r && r.error === 'clé refusée') r = { error: 'L’assistant arrive bientôt (mise à jour du serveur en attente).' };
    if (!r || !r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc((r && r.error) || 'serveur injoignable')}</div>`; if (!V2._il.length) return; else break; }
    try { const t = String(r.texte).match(/\{[\s\S]*\}/); const l = (JSON.parse(t ? t[0] : r.texte).chasseurs || []).filter(x => x && (x.nom || x.prenom)); V2._il = V2._il.concat(l.map(V2.ilNet)); } catch (e) {} }
  if (!V2._il.length) { o.innerHTML = '<div class="ia-err">Je n’ai trouvé aucun nom sur la photo. Reprends-la bien à plat, avec de la lumière, une page à la fois.</div>'; return; }
  V2.ilListe(); };
V2.ilNet = x => { const t = v => String(v == null ? '' : v).trim().slice(0, 120), mail = t(x.email).toLowerCase().replace(/\s+/g, ''), tel = t(x.telephone).replace(/[^\d+ ]/g, '').trim();
  const nom = t(x.nom).toUpperCase(), prenom = t(x.prenom).replace(/\b\w/g, c => c.toUpperCase());
  const deja = (s.hunters || []).find(h => h && ((mail && String(h.email || '').toLowerCase() === mail) || (V2.iaNorm(h.nom) === V2.iaNorm(nom) && V2.iaNorm(h.prenom) === V2.iaNorm(prenom))));
  return { prenom, nom, email: /@/.test(mail) ? mail : '', telephone: tel, adresse: t(x.adresse), permis: t(x.permis), assurance: t(x.assurance), role: t(x.role), doute: !!x.doute || (mail && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(mail)), deja: deja ? hn(deja) : '', on: !deja }; };
V2.ilListe = () => { const o = document.getElementById('ia-rep'); if (!o) return; const L0 = V2._il, nb = L0.filter(x => x.on).length;
  const ch = (i, k, ph, t) => `<input ${t ? `type="${t}" ` : ''}value="${E(L0[i][k])}" placeholder="${ph}" oninput="V2._il[${i}].${k}=this.value">`;
  o.innerHTML = `<div class="ia-sec">${L0.length} personne${L0.length > 1 ? 's' : ''} trouvée${L0.length > 1 ? 's' : ''} · vérifie et corrige</div><div class="il-l">${L0.map((x, i) => `<div class="il-c${x.on ? '' : ' off'}${x.doute ? ' doute' : ''}"><label class="il-h"><input type="checkbox" ${x.on ? 'checked' : ''} onchange="V2._il[${i}].on=this.checked;V2.ilListe()"><b>${E((x.prenom + ' ' + x.nom).trim() || '?')}</b>${x.deja ? `<em>déjà dans l’équipe (${E(x.deja)})</em>` : x.doute ? '<em>à vérifier</em>' : ''}</label>
    ${x.on ? `<div class="il-g">${ch(i, 'prenom', 'Prénom')}${ch(i, 'nom', 'NOM')}${ch(i, 'email', 'Adresse mail', 'email')}${ch(i, 'telephone', 'Téléphone', 'tel')}${ch(i, 'adresse', 'Adresse')}${ch(i, 'permis', 'N° de permis')}</div>` : ''}</div>`).join('')}</div>
    <button type="button" onclick="V2.ilChoisir(true)">📷 Ajouter une autre page</button>${nb ? `<button type="button" class="lg-big" onclick="V2.ilCreer()">✓ Créer ${nb} chasseur${nb > 1 ? 's' : ''}</button>` : ''}`; };
V2.ilCreer = async () => { if (!isChiefAuthenticated()) return; const l = (V2._il || []).filter(x => x.on && (x.nom || x.prenom)); if (!l.length) return; if (!Array.isArray(s.hunters)) s.hunters = [];
  const pris = new Set((s.hunters || []).map(h => String(h.identifiant || h.login || '').toLowerCase())), crees = [];
  l.forEach((x, i) => { const prenom = x.prenom.trim(), nom = x.nom.trim().toUpperCase(); let base = `${stripAccents(prenom)}.${stripAccents(nom)}`.toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '') || ('chasseur' + i), log = base, k = 2; while (pris.has(log)) log = base + (k++); pris.add(log);
    const pin = String(Math.floor(1000 + Math.random() * 9000)), h = { id: 'h_' + (Date.now() + i), prenom, nom, identifiant: log, pin, role: /chef/i.test(x.role) ? 'Chef de battue' : 'Traqueur et posté', commune: s.commune || communeDefaut(), telephone: x.telephone.trim(), email: x.email.trim().toLowerCase(), adresse: x.adresse.trim(), permis: x.permis.trim(), permisDate: '', assurance: x.assurance.trim(), validationSaison: '', renouv: '', present: false, presentByDate: {}, viaPhoto: true };
    s.hunters.push(h); crees.push(h); });
  try { s.updatedAt = Date.now(); persistLocalStateNow(); } catch (e) {} try { syncNow(); } catch (e) {} try { saveState({ immediate: true }); } catch (e) {} try { renderLoginSelect(); renderAll(); ChiefConsole.render(); } catch (e) {}
  const o = document.getElementById('ia-rep'); if (o) o.innerHTML = `<div class="ia-txt">✓ ${crees.length} chasseur${crees.length > 1 ? 's' : ''} créé${crees.length > 1 ? 's' : ''}. Recherche de ceux qui utilisent déjà Carnet d’Or…</div>`;
  // ceux déjà inscrits ailleurs gardent leur code habituel
  const a = V2.hcAuth && V2.hcAuth(), gardent = new Set();
  if (a) for (const h of crees) { if (!/@/.test(h.email) && String(h.telephone).replace(/\D/g, '').length < 9) continue; try { const x = await V2.wcall('/deja-connu', { ...a, email: h.email, tel: h.telephone, prenom: h.prenom, nom: h.nom }); if (x && x.ok && x.connu) { gardent.add(String(h.id)); setTimeout(async () => { try { await V2.wcall('/lier-code', { ...a, id: String(h.id) }); } catch (e) {} }, 3000); } } catch (e) {} }
  V2._ilCodes = crees.map(h => `${h.prenom} ${h.nom} : ` + (gardent.has(String(h.id)) ? 'garde son code habituel (déjà inscrit)' : `identifiant ${h.identifiant} · code ${h.pin}`)).join('\n');
  if (o) o.innerHTML = `<div class="ia-txt">✓ <b>${crees.length} chasseur${crees.length > 1 ? 's' : ''} créé${crees.length > 1 ? 's' : ''}</b>${gardent.size ? ` · ${gardent.size} déjà dans Carnet d’Or (ils gardent leur code)` : ''}. Voici les codes à donner :</div><pre class="il-codes">${V2.esc(V2._ilCodes)}</pre><div class="ia-row"><button type="button" class="lg-big" onclick="V2._iaTxt=V2._ilCodes;V2.iaCopier()">📋 Copier les codes</button><button type="button" onclick="V2.iaFerme()">Terminé</button></div>`;
  V2.toast && V2.toast('✓ ' + crees.length + ' chasseurs créés'); };
// accès : bouton au-dessus du formulaire « Ajouter un chasseur » (onglet Équipe du chef) et dans l'assistant
setInterval(() => { try { const f = document.getElementById('c-hpre'); const fo = f && f.closest('form'); if (!fo || document.getElementById('il-btn') || !isChiefAuthenticated()) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'il-btn'; b.className = 'btn btn-soft w-full text-sm py-2.5 ia-btn'; b.style.marginBottom = '8px'; b.textContent = '📷 Créer les chasseurs depuis une photo du listing'; b.onclick = V2.iaListing; fo.parentNode.insertBefore(b, fo); } catch (e) {} }, 900);
(() => { const o0 = V2.iaOuvrir; V2.iaOuvrir = (...a) => { o0(...a); if (!isChiefAuthenticated()) return; const ex = document.querySelector('#ia-feuille .ia-ex'); if (ex) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '📷 Créer les chasseurs depuis une photo du listing'; b.onclick = V2.iaListing; ex.insertBefore(b, ex.firstChild); } }; })();

// ===== v459 : mon bilan de saison, le vent à mon poste, bilan pour l'assemblée générale, lire un document en photo =====
V2.iaCompte = l => { const c = {}; l.forEach(x => { if (x) c[x] = (c[x] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([a, n]) => n + ' ' + a).join(', ') || 'aucun'; };
V2.iaRendu = (o, r, titre) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; } V2._iaTxt = String(r.texte).replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '');
  o.innerHTML = (titre ? `<div class="ia-moi">${V2.esc(titre)}</div>` : '') + `<div class="ia-txt">${V2.iaTexteHtml(V2._iaTxt)}</div><div class="ia-row"><button type="button" onclick="V2.iaCopier()">📋 Copier</button><button type="button" onclick="try{navigator.share({text:V2._iaTxt})}catch(e){V2.iaCopier()}">↗ Partager</button></div>`; };
V2.iaSortie = q => { V2.iaFerme(); V2.iaOuvrir(); const t = document.getElementById('ia-q'); if (t) t.value = ''; const o = document.getElementById('ia-rep'); if (o) V2.iaAttente(o); return o; };
// 1) mon bilan de saison (chasseur)
V2.iaBilan = async (q, o) => { o = o || V2.iaSortie(); const me = getCurrentHunter(); if (!me) return; try { if (!V2.ap.ready) await V2.apLoad(); } catch (e) {}
  const cur = V2.apCur ? V2.apCur() : [], pr = cur.flatMap(x => x.prises || []), bat = (V2.apBattue ? V2.apBattue() : []).filter(k => k.date >= V2.apDebut()), sais = V2.apSeason(V2.apToday());
  const prec = (V2.ap.list || []).filter(x => V2.apSeason(x.date) === sais - 1).flatMap(x => x.prises || []), batPrec = (V2.apBattue ? V2.apBattue() : []).filter(k => V2.apSeason(k.date) === sais - 1);
  const gros = [...pr.map(a => ({ sp: a.sp, w: +a.poids || 0, d: '' })), ...bat.map(k => ({ sp: k.sp, w: +k.w || 0 }))].sort((a, b) => b.w - a.w)[0];
  const ctx = ['Chasseur : ' + hn(me), 'Saison ' + sais + '-' + (sais + 1), 'Sorties seul (approche, affût) : ' + cur.length, 'Prélèvements seul : ' + V2.iaCompte(pr.map(a => a.sp)), 'Prélèvements en battue : ' + V2.iaCompte(bat.map(k => k.sp)), 'Battues avec prélèvement : ' + new Set(bat.map(k => k.date)).size,
    gros && gros.w ? 'Plus gros animal : ' + gros.sp + ' de ' + gros.w + ' kg' : '', 'Saison précédente : seul ' + V2.iaCompte(prec.map(a => a.sp)) + ' · en battue ' + V2.iaCompte(batPrec.map(k => k.sp)),
    'Notes de sorties : ' + cur.filter(x => x.note).slice(0, 8).map(x => x.date + ' ' + (x.lieu ? '(' + x.lieu + ') ' : '') + x.note.slice(0, 140)).join(' | ')].filter(Boolean).join('\n');
  V2.iaRendu(o, await V2.iaAppel('bilan', q || 'Fais mon bilan de saison.', ctx), q); };
// 2) le vent à mon poste
V2.iaVent = async (q, o) => { o = o || V2.iaSortie(); const me = getCurrentHunter(); let p = null; try { p = me ? getMyTodayPost(me.id, getSessionData(D, SESS)) : null; } catch (e) {}
  let pos = p && isFinite(+p.lat) ? [+p.lat, +p.lng] : null, ou = p ? 'son poste du jour (' + p.numero + ')' : '';
  if (!pos) { try { const g = await new Promise((ok, ko) => navigator.geolocation.getCurrentPosition(ok, ko, { timeout: 7000, maximumAge: 60000 })); pos = [g.coords.latitude, g.coords.longitude]; ou = 'sa position actuelle'; } catch (e) {} }
  if (!pos && isFinite(+s.weatherLat)) { pos = [+s.weatherLat, +s.weatherLng]; ou = 'le point météo de l’équipe'; }
  if (!pos) { o.innerHTML = '<div class="ia-err">Je ne connais pas ta position : active la localisation ou attends d’être placé à un poste.</div>'; return; }
  let w = null; try { w = await V2.ventGet(pos[0], pos[1]); } catch (e) {} if (!w) { o.innerHTML = '<div class="ia-err">Impossible d’avoir le vent pour le moment (réseau ?).</div>'; return; }
  const sous = (w.d + 180) % 360, card = d => (V2.ventCard ? V2.ventCard(d) : Math.round(d) + '°');
  const voisins = (s.postes || []).filter(x => x && x !== p && isFinite(+x.lat)).map(x => { const dy = (+x.lat - pos[0]) * 111320, dx = (+x.lng - pos[1]) * 111320 * Math.cos(pos[0] * Math.PI / 180), dist = Math.hypot(dx, dy), b = (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360; return { n: x.numero, dist, b }; }).filter(v => v.dist < 600).sort((a, b) => a.dist - b.dist).slice(0, 5);
  const ctx = ['Position : ' + ou + (p && p.ligneId && V2.lgTrouve(p.ligneId) ? ', ' + V2.lgTrouve(p.ligneId).l.nom : ''), 'Vent : vient du ' + card(w.d) + ' (' + Math.round(w.d) + '°), ' + Math.round(w.v) + ' km/h, rafales ' + Math.round(w.r || 0) + ' km/h', 'Son odeur part vers le ' + card(sous), 'Heure : ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), 'Relief : montagne (Pyrénées-Orientales)',
    voisins.length ? 'Postes voisins : ' + voisins.map(v => v.n + ' à ' + Math.round(v.dist) + ' m vers le ' + card(v.b)).join(' ; ') : ''].filter(Boolean).join('\n');
  V2.iaRendu(o, await V2.iaAppel('vent', q || 'Comment joue le vent à mon poste ?', ctx), q);
  if (V2.ventOuvrir) o.insertAdjacentHTML('beforeend', '<button type="button" class="lg-big" onclick="V2.iaFerme();V2.ventOuvrir()">🧭 Voir le vent sur la carte</button>'); };
// 3) bilan de fin de saison pour l'assemblée générale (chef)
V2.iaAG = async (q, o) => { if (!isChiefAuthenticated()) return V2.iaBilan(q, o); o = o || V2.iaSortie(); const d0 = s.season || (V2.apSeason(V2.apToday()) + '-08-15'), d1 = s.seasonEnd || '2999-12-31';
  const ses = []; Object.entries(s.battues || {}).forEach(([d, b]) => { if (d < d0 || d > d1) return; Object.entries((b && b.sessions) || {}).forEach(([sn, x]) => { if (x && (Object.values(x.as || {}).some(Boolean) || x.published || x.savedAt)) ses.push({ d, sn, x }); }); });
  const part = ses.map(({ d, sn }) => (s.hunters || []).filter(h => { try { return isHunterPresentForDate(h, d, sn); } catch (e) { return false; } }).length).filter(n => n > 0);
  const K = (s.kills || []).filter(k => k && k.date >= d0 && k.date <= d1), inc = ses.flatMap(({ d, x }) => (x.incidents || []).map(i => d + ' : ' + (i && (i.txt || i.texte || i.note || i.type) || ''))).filter(t => t.length > 14);
  const plan = (s.tags || []).filter(Boolean).map(t => { const att = gSources().map(src => [src.nom, gAttr(t, src.id)]).filter(x => x[1]), fait = K.filter(k => String(k.code || '') === String(t.c)).length, tot = att.reduce((a, x) => a + x[1], 0); return `${t.l || t.c} (${t.c}) : attribué ${tot}${att.length > 1 ? ' [' + att.map(x => x[0] + ' ' + x[1]).join(', ') + ']' : ''}, réalisé ${fait}, reste ${Math.max(0, tot - fait)}`; });
  const tir = {}; K.forEach(k => { if (k.tireur) tir[k.tireur] = (tir[k.tireur] || 0) + 1; }); const top = Object.entries(tir).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, c]) => n + ' (' + c + ')').join(', ');
  const ctx = ['Association : ' + (s.name || '') + ' · ' + (s.commune || ''), 'Saison : ' + (s.seasonLabel || (d0.slice(0, 4) + '-' + (+d0.slice(0, 4) + 1))) + ' (du ' + d0 + (d1 < '2999' ? ' au ' + d1 : '') + ')', 'Battues (séances) : ' + ses.length + ' · jours : ' + new Set(ses.map(x => x.d)).size, part.length ? 'Participation moyenne : ' + Math.round(part.reduce((a, b) => a + b, 0) / part.length) + ' chasseurs (max ' + Math.max(...part) + ')' : '', 'Chasseurs dans l’équipe : ' + (s.hunters || []).filter(h => h && !h.isGuest).length, 'Tableau de chasse : ' + V2.iaCompte(K.map(k => k.sp)) + ' (total ' + K.length + ')', plan.length ? 'Plan de chasse :\n- ' + plan.join('\n- ') : '', top ? 'Tireurs les plus heureux : ' + top : '', 'Incidents signalés : ' + (inc.length ? inc.slice(0, 10).join(' ; ') : 'aucun')].filter(Boolean).join('\n');
  V2.iaRendu(o, await V2.iaAppel('ag', q || 'Rédige le bilan de fin de saison pour l’assemblée générale.', ctx), q);
  o.insertAdjacentHTML('beforeend', '<button type="button" onclick="V2.iaImprimer()">🖨 Imprimer / PDF</button>'); };
V2.iaImprimer = () => { const w = window.open('', '_blank'); if (!w) return V2.iaCopier(); w.document.write(`<!doctype html><meta charset="utf-8"><title>Bilan de saison</title><style>body{font:15px/1.55 Georgia,serif;max-width:720px;margin:32px auto;padding:0 18px;color:#13251e}h1{font-size:20px}</style><h1>${V2.esc(s.name || '')} — bilan de saison</h1>${V2.iaTexteHtml(V2._iaTxt || '')}<script>setTimeout(()=>print(),300)<\/script>`); w.document.close(); };
// aiguillage : ces trois demandes ont besoin de données préparées dans le téléphone
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(), o = document.getElementById('ia-rep'); const n = V2.iaNorm(q);
  if (q && /\bvent\b|mon odeur/.test(n)) { if (t) t.value = ''; V2.iaAttente(o, 'Je regarde le vent…'); return V2.iaVent(q, o); }
  if (q && isChiefAuthenticated() && (/assemblee|\bag\b/.test(n) || (/bilan/.test(n) && /equipe|acca|association|fin de saison/.test(n)))) { if (t) t.value = ''; V2.iaAttente(o, 'Rédaction du bilan…'); return V2.iaAG(q, o); }
  if (q && /bilan|ma saison/.test(n)) { if (t) t.value = ''; V2.iaAttente(o, 'Je fais ton bilan…'); return V2.iaBilan(q, o); }
  return g0(); }; })();
// exemples proposés
V2.iaExemples = (e0 => () => isChiefAuthenticated() ? ['Prépare la battue de samedi matin sur …', 'Jean au 7 un sanglier de 60 kg, Paul au 3 une biche bague …', 'Bilan de fin de saison pour l’assemblée générale', 'Comment joue le vent à mon poste ?'] : ['Fais mon bilan de saison', 'Comment joue le vent à mon poste ?', 'Quelles sont les consignes du jour ?', 'Corrige mon message : …'])(V2.iaExemples);
// 4) lire un document en photo : liste de chasseurs, plan de chasse, feuille de battue, permis
V2.iaDoc = () => { V2.iaFerme(); V2.iaFeuille('Lire un document en photo', `<div class="ia-aide">Prends en photo ${isChiefAuthenticated() ? 'une liste de chasseurs, l’attribution du plan de chasse, une feuille de battue papier ou' : ''} un permis de chasser / sa validation. L’assistant reconnaît le document et prépare tout : tu vérifies avant d’enregistrer.</div><button type="button" class="lg-big" onclick="V2.docChoisir(true)">📷 Prendre la photo</button><button type="button" onclick="V2.docChoisir(false)">🖼 Choisir une photo</button><div id="ia-rep" class="ia-rep"></div>`); };
V2.docChoisir = cam => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.setAttribute('capture', 'environment'); i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => { const f = (i.files || [])[0]; i.remove(); if (f) V2.docLire(f); }; i.click(); };
V2.docLire = async f => { const o = document.getElementById('ia-rep'), m = V2.mes(); if (!o) return; if (!m || !m.s) { o.innerHTML = '<div class="ia-err">Connecte-toi avec ton adresse mail et ton code pour utiliser l’assistant.</div>'; return; }
  V2.iaAttente(o, 'Lecture du document… (jusqu’à une minute)'); let img; try { img = await V2.ilReduit(f); } catch (e) { o.innerHTML = '<div class="ia-err">Photo illisible.</div>'; return; } V2._docImg = img;
  let r = await V2.wcall('/ia-image', { s: m.s, mode: 'doc', image: img, contexte: (s.name || '') + ' · ' + (s.commune || '') }); if (r && r.error === 'clé refusée') r = { error: 'L’assistant arrive bientôt (mise à jour du serveur en attente).' };
  if (!r || !r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc((r && r.error) || 'serveur injoignable')}</div>`; return; }
  let x = null; try { const t = String(r.texte).match(/\{[\s\S]*\}/); x = JSON.parse(t ? t[0] : r.texte); } catch (e) {}
  if (!x || !x.type) { o.innerHTML = '<div class="ia-err">Je n’ai pas réussi à lire ce document. Reprends la photo bien à plat, avec de la lumière.</div>'; return; }
  const chef = isChiefAuthenticated();
  if (x.type === 'permis') return V2.docPermis(x, o);
  if (x.type === 'listing' && chef) { V2._il = (x.chasseurs || []).filter(y => y && (y.nom || y.prenom)).map(V2.ilNet); return V2._il.length ? V2.ilListe() : (o.innerHTML = '<div class="ia-err">Aucun nom trouvé sur la photo.</div>'); }
  if (x.type === 'plan' && chef) return V2.docPlan(x, o);
  if (x.type === 'feuille' && chef) return V2.docFeuille(x, o);
  o.innerHTML = `<div class="ia-txt">${V2.esc(x.resume || (chef ? 'Je ne reconnais pas ce type de document.' : 'Ce document est réservé au chef de battue, ou je ne le reconnais pas.'))}</div>`; };
// plan de chasse → quotas
V2.docPlan = (x, o) => { const src = gSources(), sid = st => { const n = V2.iaNorm(st); const f = src.find(y => V2.iaNorm(y.nom) === n || n.includes(V2.iaNorm(y.nom))); return f ? f.id : (src[0] ? src[0].id : 'A'); };
  V2._dp = (x.especes || []).filter(e => e && (e.espece || e.code)).map(e => { const lab = String(e.espece || '').trim(), code = String(e.code || '').trim().toUpperCase(), t = (s.tags || []).find(y => y && ((code && String(y.c).toUpperCase() === code) || (lab && V2.iaNorm(y.l) === V2.iaNorm(lab)))); return { l: t ? t.l : lab, c: t ? t.c : (code || lab.slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, '')), n: Math.max(0, parseInt(e.nombre, 10) || 0), src: sid(e.statut), connu: !!t, on: true }; });
  if (!V2._dp.length) { o.innerHTML = '<div class="ia-err">Aucune espèce trouvée sur ce plan de chasse.</div>'; return; } V2.docPlanListe(); };
V2.docPlanListe = () => { const o = document.getElementById('ia-rep'); if (!o) return; const src = gSources();
  o.innerHTML = `<div class="ia-sec">Plan de chasse${src.length ? '' : ' · <em>crée d’abord tes statuts (ACCA, ONF…) dans le plan de chasse</em>'}</div><div class="il-l">${V2._dp.map((d, i) => `<div class="il-c${d.on ? '' : ' off'}"><label class="il-h"><input type="checkbox" ${d.on ? 'checked' : ''} onchange="V2._dp[${i}].on=this.checked;V2.docPlanListe()"><b>${E(d.l || d.c)}</b>${d.connu ? '<em>mise à jour</em>' : '<em>nouvelle espèce</em>'}</label>${d.on ? `<div class="il-g" style="grid-template-columns:1fr 1fr 1fr"><input value="${E(d.c)}" placeholder="Code" oninput="V2._dp[${i}].c=this.value.toUpperCase()"><input inputmode="numeric" value="${E(d.n)}" placeholder="Nombre" oninput="V2._dp[${i}].n=this.value"><select onchange="V2._dp[${i}].src=this.value">${src.map(y => `<option value="${E(y.id)}" ${y.id === d.src ? 'selected' : ''}>${E(y.nom)}</option>`).join('')}</select></div>` : ''}</div>`).join('')}</div>${src.length ? '<button type="button" class="lg-big" onclick="V2.docPlanOk()">✓ Mettre à jour le plan de chasse</button>' : ''}`; };
V2.docPlanOk = () => { if (!isChiefAuthenticated()) return; if (!Array.isArray(s.tags)) s.tags = []; let n = 0;
  (V2._dp || []).filter(d => d.on && d.c).forEach(d => { let t = s.tags.find(y => y && String(y.c).toUpperCase() === String(d.c).toUpperCase()); if (!t) { t = { c: d.c, l: d.l || d.c, q: 0, o: 0 }; s.tags.push(t); } gSetAttr(t, d.src, d.n); n++; });
  try { snapshotCurrentCommuneToVault(false); } catch (e) {} try { saveState({ immediate: true }); } catch (e) {} try { pushSharedChiefSliceNow(['tags']); } catch (e) {} try { renderAll(); ChiefConsole.render(); } catch (e) {} V2.iaFerme(); V2.toast && V2.toast('✓ Plan de chasse : ' + n + ' espèce' + (n > 1 ? 's' : '') + ' mise' + (n > 1 ? 's' : '') + ' à jour'); };
// feuille de battue papier → carnet + prélèvements
V2.docFeuille = (x, o) => { const fake = { ok: true, texte: JSON.stringify({ date: x.date, seance: x.seance, zone: x.zone, chef: x.chef, secretaire: '', debut: '', fin: '', cloture: '', presents: x.presents || [], absents: [], postes: x.postes || [], traqueurs: x.traqueurs || [], chefsLigne: [], consignes: '' }) };
  V2.iaBattueRes(fake, o); const kp = (x.prelevements || []).filter(k => k && (k.tireur || k.espece));
  V2._iaPr = kp.map(y => { const h = V2.iaTrouveH(y.tireur), p = V2.iaTrouveP(y.poste); return { sp: V2.iaSp(y.espece), esp: String(y.espece || ''), hid: h ? String(h.id) : '', pid: p ? String(p.id) : '', w: String(y.poids || '').replace(',', '.').replace(/[^\d.]/g, ''), br: String(y.bague || '').trim(), lu: y.tireur || '' }; });
  const b = o.querySelector('.ia-bt > .lg-big'); if (!b) return;
  if (V2._iaPr.length) b.insertAdjacentHTML('beforebegin', `<div class="ia-sec">Prélèvements (${V2._iaPr.length})</div><div class="ia-chips">${V2._iaPr.map(k => `<span>${E(k.sp || '« ' + k.esp + ' » ?')} · ${E(k.hid ? V2.iaHn(k.hid) : '« ' + (k.lu || '?') + ' »')}${k.w ? ' · ' + E(k.w) + ' kg' : ''}</span>`).join('')}</div><div class="ia-note">Les prélèvements seront à vérifier juste après.</div>`);
  b.textContent = '✓ Remplir le carnet' + (V2._iaPr.length ? ' puis vérifier les prélèvements' : ''); b.onclick = () => { const pr = V2._iaPr; V2.iaBattueOk(); if (pr.length) setTimeout(() => { V2.iaPrelev(); V2._iaPr = pr; const r = document.getElementById('ia-rep'); if (r) V2.iaPrelevListe(); }, 700); }; };
// permis de chasser → fiche du chasseur
V2.docPermis = (x, o) => { const chef = isChiefAuthenticated(), me = getCurrentHunter(), H = (s.hunters || []).filter(Boolean), cible = V2.iaTrouveH(((x.prenom || '') + ' ' + (x.nom || '')).trim()) || me;
  V2._dpm = { hid: cible ? String(cible.id) : '', numero: String(x.numero || '').trim(), validation: String(x.validation || '').trim(), adresse: String(x.adresse || '').trim(), naissance: String(x.naissance || '').trim() };
  o.innerHTML = `<div class="ia-bt"><div class="ia-sec">Permis de chasser lu</div><label>Pour<select ${chef ? '' : 'disabled'} onchange="V2._dpm.hid=this.value">${(chef ? H : [me]).filter(Boolean).map(h => `<option value="${E(h.id)}" ${String(h.id) === V2._dpm.hid ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}</select></label>
    <div class="ia-prg2"><label>N° de permis<input value="${E(V2._dpm.numero)}" oninput="V2._dpm.numero=this.value"></label><label>Validation<input value="${E(V2._dpm.validation)}" oninput="V2._dpm.validation=this.value"></label></div>
    <label>Adresse<input value="${E(V2._dpm.adresse)}" oninput="V2._dpm.adresse=this.value"></label>${x.prenom || x.nom ? `<div class="ia-note">Nom lu sur le permis : ${E((x.prenom || '') + ' ' + (x.nom || ''))}${x.naissance ? ' · né(e) le ' + E(x.naissance) : ''}</div>` : ''}
    <label class="il-h" style="font-size:13px"><input type="checkbox" id="dpm-ph" checked> Garder aussi la photo du permis (chiffrée, visible seulement sur ${chef ? 'les appareils du chasseur' : 'tes appareils'})</label>
    <button type="button" class="lg-big" onclick="V2.docPermisOk()">✓ Enregistrer dans la fiche</button></div>`; };
V2.docPermisOk = () => { const d = V2._dpm, idx = d ? (s.hunters || []).findIndex(x => x && String(x.id) === String(d.hid)) : -1; if (idx < 0) return; const h0 = s.hunters[idx], me = getCurrentHunter(), moi = me && String(me.id) === String(h0.id);
  if (!moi && !isChiefAuthenticated()) return; const h = { ...h0 }; // même chemin que l'enregistrement du permis dans « Mon compte »
  if (d.numero) { if (h.permis && typeof h.permis === 'object') h.permis = { ...h.permis, numero: d.numero.slice(0, 40) }; else h.permis = d.numero.slice(0, 40); }
  if (d.validation) h.validationSaison = d.validation.slice(0, 40); if (d.adresse) h.adresse = d.adresse.slice(0, 160);
  const ph = document.getElementById('dpm-ph'); if (ph && ph.checked && moi && V2._docImg) { if (h.permis && typeof h.permis === 'object') h.permis = { ...h.permis, photo: V2._docImg }; else h.permisPhoto = V2._docImg; h._docsIci = true; h.docsJoints = { ...(h.docsJoints || {}), permis: true }; }
  s.hunters[idx] = h; try { snapshotCurrentCommuneToVault(); } catch (e) {} try { saveState(); } catch (e) {} try { renderAll(); } catch (e) {}
  V2.iaFerme(); V2.toast && V2.toast('✓ Permis enregistré dans la fiche de ' + hn(h)); };
// accès : bouton dans l'assistant
// v459 : pièce jointe directement dans la zone de texte (📎), comme dans une messagerie : l'assistant reconnaît le document tout seul
V2.iaPjMaj = () => { const z = document.getElementById('ia-pj'); if (!z) return; const f = V2._iaPj; if (!f) { z.innerHTML = ''; return; }
  const u = URL.createObjectURL(f); z.innerHTML = `<span class="ia-pjc"><img src="${u}" alt=""><b>${E(f.name || 'photo')}</b><button type="button" aria-label="Retirer la pièce jointe" onclick="V2._iaPj=null;V2.iaPjMaj()">✕</button></span>`; };
V2.iaPjChoisir = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => { const f = (i.files || [])[0]; i.remove(); if (!f) return; if (!/^image\//.test(f.type || 'image/')) { alert('Joins une photo (JPEG, PNG…). Pour un PDF, fais une capture d’écran de la page.'); return; } V2._iaPj = f; V2.iaPjMaj(); }; i.click(); };
(() => { const o0 = V2.iaOuvrir; V2.iaOuvrir = (...a) => { V2._iaPj = null; o0(...a); const ex = document.querySelector('#ia-feuille .ia-ex'); if (ex) [...ex.querySelectorAll('button')].filter(x => /photo du listing|Lire un document/.test(x.textContent)).forEach(x => x.remove());
  const t = document.getElementById('ia-q'); if (t && !document.getElementById('ia-pjb')) { const w = document.createElement('div'); w.className = 'ia-comp'; t.parentNode.insertBefore(w, t); w.appendChild(t); w.insertAdjacentHTML('beforeend', `<button type="button" id="ia-pjb" class="ia-pjb" aria-label="Joindre une photo ou un document" onclick="V2.iaPjChoisir()">📎</button>`); w.insertAdjacentHTML('afterend', '<div id="ia-pj"></div>'); t.placeholder = 'Écris ta demande…'; } }; })();
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { if (V2._iaPj) { const f = V2._iaPj; V2._iaPj = null; V2.iaPjMaj(); const t = document.getElementById('ia-q'); if (t) t.value = ''; return V2.docLire(f); } return g0(); }; })();

// ===== v460 : le chasseur regarde les zones (et leurs postes) sans rien modifier ; une fois la battue publiée, seule la zone du chef =====
V2.hzPub = sd => { const r = (V2.lgSd && V2.lgSd()) || {}; sd = sd || {}; return Boolean(sd.published || sd.savedAt || sd._carnetSavedAt || r.published || r.savedAt || r._carnetSavedAt); }; // la copie de session des chasseurs ne garde pas ces champs : on lit la battue brute
V2.hzZone = sd => { sd = sd || getSessionData(D, SESS) || {}; if (isChiefAuthenticated() || V2.hzPub(sd)) return sd.zoneId || ''; const z = V2._hzSel && (s.zones || []).find(x => String(x.id) === String(V2._hzSel)); return z ? z.id : (sd.zoneId || ''); };
V2.hzChoix = v => { V2._hzSel = v || ''; try { syncMapLayers(); } catch (e) {} const z = (s.zones || []).find(x => String(x.id) === String(v) || (!v && String(x.id) === String((getSessionData(D, SESS) || {}).zoneId || '')));
  try { if (z && z.pts && z.pts.length > 2) map.fitBounds(z.pts, { padding: [40, 40] }); } catch (e) {}
  /* v465 : la carte 3D suit aussi : la zone choisie et ses postes s'y dessinent, et la vue s'y centre */
  try { const E3 = V2.e3; if (E3 && E3.on && E3.m) { V2.e3draw(true); setTimeout(() => V2.e3draw(true), 400); if (z && z.pts && z.pts.length > 2) { const P = z.pts.map(q => Array.isArray(q) ? q : [q.lat, q.lng]), la = P.map(q => +q[0]), ln = P.map(q => +q[1]); E3.m.fitBounds([[Math.min(...ln), Math.min(...la)], [Math.max(...ln), Math.max(...la)]], { padding: 50, pitch: E3.m.getPitch(), duration: 900 }); } } } catch (e) {} };
setInterval(() => { try { if (typeof map === 'undefined' || !map || !map.getContainer) return; const cont = map.getContainer(); let b = document.getElementById('hz-bar'); const chef = isChiefAuthenticated(), me = getCurrentHunter();
  const zs = (typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || [])).filter(z => z && Array.isArray(z.pts) && z.pts.length > 2);
  if (chef || !me || !zs.length) { if (b) b.remove(); return; }
  const sd = getSessionData(D, SESS) || {}, pub = V2.hzPub(sd), cur = V2.hzZone(sd), zc = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || ''));
  const h = pub ? `<span class="hz-lock">🔒 Zone de la battue : <b>${E(zc ? zc.nom : '—')}</b></span>` : `<label class="hz-sel"><span>Voir la zone</span><select onchange="V2.hzChoix(this.value)"><option value="">${E(zc ? zc.nom + ' (battue)' : '— choisir —')}</option>${zs.filter(z => !zc || String(z.id) !== String(zc.id)).map(z => `<option value="${E(z.id)}" ${String(z.id) === String(cur) && String(cur) !== String(sd.zoneId || '') ? 'selected' : ''}>${E(z.nom)}</option>`).join('')}</select></label>`;
  if (b && b.parentNode !== (cont.parentNode || cont)) { b.remove(); b = null; }
  if (!b) { b = document.createElement('div'); b.id = 'hz-bar'; (cont.parentNode || cont).appendChild(b); /* v465 : au-dessus de la carte 3D aussi */ ['click', 'dblclick', 'mousedown', 'touchstart', 'wheel', 'pointerdown'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation())); }
  if (b._h !== h && !(document.activeElement && b.contains(document.activeElement))) { b.innerHTML = h; b._h = h; }
  if (pub && V2._hzSel) { V2._hzSel = ''; try { syncMapLayers(); } catch (e) {} } } catch (e) {} }, 1000);

// ===== v460 : dicter une sortie dans Mon Carnet d'Or =====
V2.iaCtxSortie = () => { const j = new Date(), jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']; return 'Date du jour : ' + jours[j.getDay()] + ' ' + V2.apToday() + ', heure ' + String(j.getHours()).padStart(2, '0') + ':' + String(j.getMinutes()).padStart(2, '0') + '\nEspèces et sexes possibles : ' + Object.entries(V2.apCat || {}).map(([k, v]) => k + (v.length ? ' (' + v.join(', ') + ')' : '')).join(' ; '); };
V2.iaSortieRes = async (r, o) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; }
  let x = null; try { const m = String(r.texte).match(/\{[\s\S]*\}/); x = JSON.parse(m ? m[0] : r.texte); } catch (e) {} if (!x) { o.innerHTML = '<div class="ia-err">Je n’ai pas compris. Raconte par exemple : « ce matin à l’affût au col, un brocard de 18 kilos à 80 mètres ».</div>'; return; }
  const sp = n => { const k = V2.iaNorm(n); return Object.keys(V2.apCat).find(a => V2.iaNorm(a) === k) || Object.keys(V2.apCat).find(a => Object.values(V2.apCat[a]).some(c => V2.iaNorm(c) === k)) || (k ? 'Autre' : ''); };
  const num = v => String(v == null ? '' : v).replace(',', '.').replace(/[^\d.]/g, '');
  const pr = (Array.isArray(x.prises) ? x.prises : []).filter(a => a && (a.espece || a.sexe)).slice(0, 10).map(a => { const e = sp(a.espece) || sp(a.sexe), cats = V2.apCat[e] || [], sx = cats.find(c => V2.iaNorm(c) === V2.iaNorm(a.sexe)) || (V2.apCats.find(c => V2.iaNorm(c) === V2.iaNorm(a.sexe)) || ''); return { ...V2.apAnimal(), sp: e || 'Autre', sexe: sx, poids: num(a.poids), dist: num(a.distance).split('.')[0] }; });
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(x.date || '')) && x.date <= V2.apToday() ? x.date : V2.apToday(), h = /^\d{2}:\d{2}$/.test(String(x.heure || '')) ? x.heure : V2.apNew().heure, mode = /aff/i.test(String(x.mode || '')) ? 'Affût' : /autre/i.test(String(x.mode || '')) ? 'Autre chasse' : 'Approche';
  V2.iaFerme(); try { await V2.apOpen(); } catch (e) {} const A = V2.ap; A.draft = { ...V2.apNew(), date: d, heure: h, mode, lieu: String(x.lieu || '').slice(0, 80), note: String(x.note || '').slice(0, 600), prise: pr.length > 0, prises: pr.length ? pr : [V2.apAnimal()], act: 0 }; A.view = 'form'; V2.apDraw();
  V2.toast && V2.toast('✓ Sortie préparée : vérifie puis enregistre'); };
V2.iaSortie = async (q, o) => { o = o || document.getElementById('ia-rep'); if (o) V2.iaAttente(o, 'Je remplis ta sortie…'); V2.iaSortieRes(await V2.iaAppel('sortie', q, V2.iaCtxSortie()), o); };
V2.iaSortieOuvrir = () => { V2.iaFeuille('Dicter une sortie', `<div class="ia-aide">Raconte ta sortie, par exemple : « Ce matin à l’affût au col de Jau, un brocard de 18 kilos à 80 mètres, vent du nord, beaucoup de traces. » La fiche du carnet se remplit : tu vérifies et tu enregistres.</div><textarea id="ia-q" class="in" rows="3" placeholder="Ta sortie…"></textarea><button type="button" class="lg-big ia-go" onclick="V2.iaSortie((document.getElementById('ia-q')||{}).value||'')">Remplir la fiche</button><div id="ia-rep" class="ia-rep"></div>`);
  const t = document.getElementById('ia-q'); if (t) t.insertAdjacentHTML('beforebegin', V2.iaMicBtn("()=>V2.iaSortie(document.getElementById('ia-q').value)")); setTimeout(() => V2.iaMic('ia-q', () => V2.iaSortie(document.getElementById('ia-q').value)), 250); };
// depuis l'assistant : un récit de sortie va dans le carnet
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { if (V2._iaPj) return g0(); const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(), n = V2.iaNorm(q), o = document.getElementById('ia-rep');
  if (q && /(ce matin|ce soir|hier|cet apres midi|tout a l heure).*(affut|approche)|(affut|approche).*(tire|pris|vu|brocard|chevreuil|sanglier|isard|mouflon|cerf|biche)|dans mon carnet|note ma sortie/.test(n)) { if (t) t.value = ''; return V2.iaSortie(q, o); }
  return g0(); }; })();
(() => { const r0 = V2.iaAutoGo; V2.iaAutoGo = async () => r0(); })();
// le serveur peut aussi reconnaître un récit de sortie
(() => { const w0 = V2.wcall; V2.wcall = async (p, o) => { const r = await w0(p, o); try { if (p === '/ia' && o && o.mode === 'auto' && r && r.ok && r.action === 'sortie') { const el = document.getElementById('ia-rep'); setTimeout(() => V2.iaSortie(o.texte, el), 0); return { ...r, action: '_sortie', texte: '' }; } } catch (e) {} return r; }; })();
// bouton dans Mon Carnet d'Or
setInterval(() => { try { const b = document.getElementById('ap-box') || document.querySelector('#v2-ap .sheet'); if (!b || document.getElementById('ap-dicte') || (V2.ap && V2.ap.view === 'form')) return; const d = document.createElement('button'); d.type = 'button'; d.id = 'ap-dicte'; d.className = 'ap-dicte'; d.innerHTML = (V2.vxIco || '🎤') + '<span>Dicter une sortie</span>'; d.onclick = V2.iaSortieOuvrir; const cs = document.getElementById('cs-bar'); if (cs) cs.insertAdjacentElement('afterend', d); else b.insertBefore(d, b.firstChild); } catch (e) {} }, 900);
V2.iaExemples = (e0 => () => isChiefAuthenticated() ? e0() : ['Ce matin à l’affût, un brocard de 18 kg à 80 m', 'Fais mon bilan de saison', 'Comment joue le vent à mon poste ?', 'Quelles sont les consignes du jour ?'])(V2.iaExemples);

// ===== v461 : La Cabane — vidéos courtes (compressées dans le téléphone) et documents PDF =====
V2.cabPMe = cid => cid === V2.CAB_EQ ? 'cabane/me' : 'cabane/cme/' + cid; // fichiers lourds à part, chargés seulement quand on les ouvre
V2.CAB.me = V2.CAB.me || {};
V2.VID_MAX_S = 45, V2.VID_MAX_OCTETS = 5.5e6, V2.DOC_MAX_OCTETS = 5e6;
V2.cabLireUrl = f => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = ko; r.readAsDataURL(f); });
V2.cabTaille = n => n > 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(n / 1e3)) + ' Ko';
V2.cabDuree = s => { s = Math.round(+s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// compression : la vidéo est rejouée dans une image réduite (640 px) et réenregistrée à bas débit, son compris
V2.vidCompresse = (f, prog) => new Promise(async (ok, ko) => {
  const u = URL.createObjectURL(f), v = document.createElement('video'); v.src = u; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.crossOrigin = 'anonymous';
  try { await new Promise((a, b) => { v.onloadedmetadata = a; v.onerror = () => b(new Error('vidéo illisible')); setTimeout(() => b(new Error('vidéo illisible')), 15000); }); } catch (e) { URL.revokeObjectURL(u); return ko(e); }
  const dur = Math.min(v.duration || 0, V2.VID_MAX_S), k = Math.min(1, 640 / Math.max(v.videoWidth || 640, v.videoHeight || 640)), W = Math.max(2, Math.round((v.videoWidth || 640) * k / 2) * 2), H = Math.max(2, Math.round((v.videoHeight || 360) * k / 2) * 2);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const poster = () => { const p = document.createElement('canvas'), kk = Math.min(1, 320 / Math.max(W, H)); p.width = Math.round(W * kk); p.height = Math.round(H * kk); p.getContext('2d').drawImage(v, 0, 0, p.width, p.height); return p.toDataURL('image/jpeg', 0.6); };
  const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'], mt = window.MediaRecorder ? types.find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) : null;
  if (!mt || !c.captureStream) { // téléphone sans réenregistrement : on garde l'original s'il est assez léger
    if (f.size <= V2.VID_MAX_OCTETS && (v.duration || 0) <= V2.VID_MAX_S + 1) { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); await new Promise(a => { v.onseeked = a; setTimeout(a, 2000); }); const pst = poster(); const d = await V2.cabLireUrl(f); URL.revokeObjectURL(u); return ok({ data: d, poster: pst, d: v.duration || 0, w: W, h: H, o: f.size }); } catch (e) {} }
    URL.revokeObjectURL(u); return ko(new Error('Ce téléphone ne sait pas réduire les vidéos : choisis une vidéo plus courte (moins de ' + V2.VID_MAX_S + ' s).')); }
  const flux = c.captureStream(24); let actx = null;
  try { const AC = window.AudioContext || window.webkitAudioContext; actx = new AC(); const src = actx.createMediaElementSource(v), dst = actx.createMediaStreamDestination(); src.connect(dst); dst.stream.getAudioTracks().forEach(t => flux.addTrack(t)); } catch (e) { v.muted = true; }
  const rec = new MediaRecorder(flux, { mimeType: mt, videoBitsPerSecond: 650000, audioBitsPerSecond: 64000 }), parts = []; rec.ondataavailable = ev => { if (ev.data && ev.data.size) parts.push(ev.data); };
  let pst = '', fini = false, raf = 0; const dessine = () => { if (fini) return; try { g.drawImage(v, 0, 0, W, H); } catch (e) {} if (!pst && v.currentTime > 0.3) pst = poster(); if (prog) prog(Math.min(1, v.currentTime / (dur || 1))); if (v.currentTime >= dur - 0.05 || v.ended) return stop(); raf = requestAnimationFrame(dessine); };
  const stop = () => { if (fini) return; fini = true; cancelAnimationFrame(raf); try { v.pause(); } catch (e) {} try { rec.stop(); } catch (e) {} };
  rec.onstop = async () => { try { actx && actx.close(); } catch (e) {} URL.revokeObjectURL(u); const b = new Blob(parts, { type: mt.split(';')[0] }); if (!b.size) return ko(new Error('La vidéo n’a pas pu être préparée.')); if (b.size > V2.VID_MAX_OCTETS) return ko(new Error('Vidéo encore trop lourde après réduction : coupe-la plus court.'));
    try { ok({ data: await V2.cabLireUrl(b), poster: pst || poster(), d: dur, w: W, h: H, o: b.size }); } catch (e) { ko(e); } };
  v.onended = stop; rec.start(1000); try { if (actx && actx.state === 'suspended') await actx.resume(); await v.play(); } catch (e) { v.muted = true; try { await v.play(); } catch (er) { stop(); return ko(new Error('Lecture de la vidéo impossible.')); } }
  raf = requestAnimationFrame(dessine); setTimeout(stop, (dur + 3) * 1000); });
// envoi d'un message avec un fichier (vidéo ou PDF) : même chemin que les autres messages
V2.cabEnvoyerMedia = async (meta, data, cid) => { const me = V2.cabMoi(); cid = cid || V2.CAB.vue; if (!me || !cid || cid === 'accueil') return;
  const t = document.getElementById('cab-txt'), txt = ((t && t.value) || '').trim().slice(0, 2000), id = 'm' + Date.now() + Math.random().toString(36).slice(2, 6);
  const msg = { a: me.k, n: me.n, t: Date.now(), txt, ...meta }; if (V2.CAB.rep) msg.rep = V2.CAB.rep; const ecrits = [];
  if (cid !== V2.CAB_EQ && !V2.CAB.conv[cid] && V2.CAB._brouillon && V2.CAB._brouillonId === cid) { const c = V2.CAB._brouillon; V2.CAB.conv[cid] = c; V2.CAB._brouillon = null; ecrits.push(fbRef.child('cabane/c/' + cid).set(c)); try { V2.cabEcouteConv(cid); } catch (e) {} }
  ecrits.push(fbRef.child(V2.cabPMe(cid) + '/' + id).set(data)); ecrits.push(fbRef.child(V2.cabP(cid, 'm') + '/' + id).set(msg));
  V2.CAB.att[id] = 1; V2.CAB.me[id] = data; if (t) { t.value = ''; t.style.height = ''; } V2.CAB.rep = null;
  V2.CAB.msgs[cid] = V2.CAB.msgs[cid] || {}; V2.CAB.msgs[cid][id] = msg; try { V2.cabTapeFin(); V2.cabMarquer(cid); } catch (e) {} V2.cabRendu(true);
  Promise.all(ecrits).then(() => { delete V2.CAB.att[id]; V2.cabMaj(); try { const m = V2.mes && V2.mes(); if (m && m.s && V2.WORKER_URL) fetch(V2.WORKER_URL + '/cabane', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ root: ROOT_NAME, s: m.s, id, c: cid }) }).catch(() => {}); } catch (e) {} }).catch(() => { V2.CAB.att[id] = 'err'; V2.cabMaj(); }); };
V2.cabMediaEtat = h => { let d = document.getElementById('cab-med'); if (!h) { if (d) d.remove(); return; } if (!d) { d = document.createElement('div'); d.id = 'cab-med'; d.className = 'cab-med'; const z = document.getElementById('cab-joint') || (document.getElementById('cab-txt') || {}).parentNode; if (z && z.parentNode) z.parentNode.insertBefore(d, z); else document.body.appendChild(d); } d.innerHTML = h; };
V2.cabVideo = f => { const cid = V2.CAB.vue; V2._cabVidF = f; V2._cabVidCid = cid;
  V2.cabMediaEtat(`<span>🎬 <b>${V2.esc(f.name || 'Vidéo')}</b> · ${V2.cabTaille(f.size)}<small>Réduite à ${V2.VID_MAX_S} s maximum, en qualité « téléphone », pour rester léger.</small></span><span class="cab-med-b"><button type="button" class="ok" onclick="V2.cabVideoGo()">Préparer et envoyer</button><button type="button" onclick="V2.cabMediaEtat('')">Annuler</button></span>`); };
V2.cabVideoGo = async () => { const f = V2._cabVidF, cid = V2._cabVidCid; if (!f) return; V2._cabVidF = null; // le toucher sur « Préparer » autorise le son et la lecture
  V2.cabMediaEtat('<span>🎬 Préparation de la vidéo… <b id="cab-med-p">0 %</b><small>Garde l’appli ouverte pendant la préparation.</small></span>');
  try { const r = await V2.vidCompresse(f, p => { const b = document.getElementById('cab-med-p'); if (b) b.textContent = Math.round(p * 100) + ' %'; });
    V2.cabMediaEtat(''); V2.cabEnvoyerMedia({ vid: { d: Math.round(r.d * 10) / 10, w: r.w, h: r.h, o: r.o, p: r.poster } }, r.data, cid);
  } catch (e) { V2.cabMediaEtat(`<span class="err">⚠️ ${V2.esc(e && e.message || 'Vidéo impossible à préparer.')}</span><span class="cab-med-b"><button type="button" onclick="V2.cabMediaEtat('')">OK</button></span>`); } };
V2.cabDoc = async f => { const cid = V2.CAB.vue; if (f.size > V2.DOC_MAX_OCTETS) return alert('Document trop lourd (' + V2.cabTaille(f.size) + ') : 5 Mo maximum.');
  if (!/pdf$/i.test(f.type || '') && !/\.pdf$/i.test(f.name || '')) return alert('Seuls les documents PDF peuvent être envoyés.');
  let d; try { d = await V2.cabLireUrl(f); } catch (e) { return alert('Document illisible.'); } if (!/^data:application\/pdf;base64,/.test(d)) d = 'data:application/pdf;base64,' + d.split(',')[1];
  V2.cabEnvoyerMedia({ doc: { nom: String(f.name || 'document.pdf').slice(0, 80), o: f.size } }, d, cid); };
// le bouton photo de La Cabane accepte aussi les vidéos et les PDF
V2.cabPhChoisir = (p0 => () => { let i = document.getElementById('cab-fichier'); if (i) i.remove(); i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,video/*,application/pdf,.pdf'; i.multiple = true; i.id = 'cab-fichier'; i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const fs = [...(i.files || [])]; i.remove(); const vid = fs.find(f => /^video\//.test(f.type || '')), doc = fs.find(f => /pdf/i.test(f.type || '') || /\.pdf$/i.test(f.name || '')), img = fs.filter(f => /^image\//.test(f.type || '')).slice(0, 4 - V2.CAB.envoi.length);
    for (const f of img) { try { V2.CAB.envoi.push(await V2.cabReduire(f)); } catch (e) { alert('Une photo n’a pas pu être lue.'); } } if (img.length) V2.cabCompo();
    if (doc) V2.cabDoc(doc); if (vid) V2.cabVideo(vid); }); i.click(); })(V2.cabPhChoisir);
// affichage dans les bulles
V2.cabMedHtml = (cid, id, x) => { const e = V2.esc;
  if (x.vid) { const r = x.vid.w && x.vid.h ? x.vid.w / x.vid.h : 16 / 9; return `<button type="button" class="cab-vid" style="aspect-ratio:${r.toFixed(3)}" onclick="event.stopPropagation();V2.cabMedOuvrir('${e(cid)}','${e(id)}')" aria-label="Lire la vidéo">${x.vid.p && /^data:image\/jpeg;base64,/.test(x.vid.p) ? `<img src="${x.vid.p}" alt="">` : ''}<i>▶</i><b>${V2.cabDuree(x.vid.d)}</b></button>`; }
  if (x.doc) return `<button type="button" class="cab-doc" onclick="event.stopPropagation();V2.cabMedOuvrir('${e(cid)}','${e(id)}')" aria-label="Ouvrir le document"><i>PDF</i><span><b>${e(x.doc.nom || 'document.pdf')}</b><small>${V2.cabTaille(+x.doc.o || 0)} · toucher pour ouvrir</small></span></button>`;
  return ''; };
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => { let h = b0(cid, m, prec); const [id, x] = m; if (x && (x.vid || x.doc)) h = h.replace(`<span class="cab-h">`, V2.cabMedHtml(cid, id, x) + `<span class="cab-h">`); return h; }; })();
V2.cabUrlBlob = d => { const [t, b] = d.split(','), mt = (t.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream', bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([u], { type: mt })); };
V2.cabMedOuvrir = async (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id]; if (!x) return; let d = V2.CAB.me[id];
  const ov = document.createElement('div'); ov.className = 'cab-plein cab-medv'; ov.innerHTML = '<div class="cab-med-att">Chargement…</div><button type="button" class="cab-med-x" aria-label="Fermer">✕</button>'; document.body.appendChild(ov); let url = '';
  const fermer = () => { try { const vv = ov.querySelector('video'); vv && vv.pause(); } catch (e) {} ov.remove(); if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); }; ov.querySelector('.cab-med-x').onclick = fermer;
  if (!d) { try { d = (await fbRef.child(V2.cabPMe(cid) + '/' + id).once('value')).val(); } catch (e) {} if (typeof d !== 'string') { ov.querySelector('.cab-med-att').textContent = 'Fichier introuvable (pas de réseau ?).'; return; } V2.CAB.me[id] = d; }
  url = V2.cabUrlBlob(d);
  if (x.vid) { ov.querySelector('.cab-med-att').outerHTML = `<video src="${url}" controls autoplay playsinline></video>`; return; }
  const nom = (x.doc && x.doc.nom) || 'document.pdf';
  ov.querySelector('.cab-med-att').outerHTML = `<div class="cab-docv"><i>PDF</i><b>${V2.esc(nom)}</b><button type="button" class="ok" id="cab-doc-o">Ouvrir le document</button><button type="button" id="cab-doc-s">Enregistrer / partager</button></div>`;
  ov.querySelector('#cab-doc-o').onclick = () => { const w = window.open(url, '_blank'); if (!w) location.href = url; };
  ov.querySelector('#cab-doc-s').onclick = async () => { try { const b = await (await fetch(url)).blob(), f = new File([b], nom, { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], title: nom }); } catch (e) {} const a = document.createElement('a'); a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); }; };
// supprimer le message supprime aussi son fichier
(() => { const s0 = V2.cabSuppr; V2.cabSuppr = (cid, id) => { const avant = !!(V2.CAB.msgs[cid] || {})[id]; s0(cid, id); if (avant && !document.getElementById('cab-menu')) { const x = (V2.CAB.msgs[cid] || {})[id]; if (!x) fbRef.child(V2.cabPMe(cid) + '/' + id).remove().catch(() => {}); } };
  const g0 = V2.cabSupprConv; V2.cabSupprConv = cid => { g0(cid); if (!V2.CAB.conv[cid]) fbRef.child('cabane/cme/' + cid).remove().catch(() => {}); }; })();

// ===== v464 : le chef valide les prélèvements déclarés par les chasseurs =====
V2.killValiderIds = ids => { if (!isChiefAuthenticated() || !Array.isArray(s.kills)) return 0;
  const at = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), by = loggedHunterName || 'Chef de battue'; let n = 0;
  s.kills.forEach((k, i) => { if (k && !k.validated && ids.includes(String(k.id))) { s.kills[i] = { ...k, validated: true, validatedAt: at, validatedBy: by }; n++; } });
  if (n) { if (typeof pushSharedChiefSliceNow === 'function') pushSharedChiefSliceNow(['kills', 'boarSeasonTotal']); saveState({ immediate: true }); renderAll(); try { ChiefConsole.render(); } catch (e) {} }
  return n; };
V2.killValider = id => { if (V2.killValiderIds([String(id)])) V2.toast('✓ Prélèvement validé'); };
V2.killValiderTous = () => { const ids = (s.kills || []).filter(k => k && k.date == D && (k.session || '1') == SESS && !k.validated).map(k => String(k.id));
  const n = V2.killValiderIds(ids); V2.toast(n ? '✓ ' + n + ' prélèvement' + (n > 1 ? 's validés' : ' validé') : 'Tout est déjà validé'); };
// bandeau du chef : « N prélèvements à valider » (séance du jour), comme les demandes d'inscription
V2.kvPaint = () => { let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
  const l = chief ? (s.kills || []).filter(k => k && k.date == D && (k.session || '1') == SESS && !k.validated) : [], sig = l.map(k => k.id).join();
  let b = document.getElementById('kv-banner'), surCarnet = false; try { surCarnet = !document.getElementById('cv-prelev') ? false : document.getElementById('cv-prelev').offsetParent !== null; } catch (e) {}
  if (!l.length || V2._kvHide === sig || surCarnet) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'kv-banner'; b.className = 'kv-banner'; document.body.appendChild(b); }
  b.style.bottom = document.getElementById('pend-banner') ? '160px' : '104px';
  const k = l[0], h = `<span style="flex:1">🎯 ${l.length === 1 ? V2.esc(k.sp || 'Prélèvement') + (k.tireur ? ' de ' + V2.esc(k.tireur) : '') + ' à valider' : l.length + ' prélèvements à valider'}</span><button type="button" data-kv-see class="kv-b1">Voir</button><button type="button" data-kv-hide aria-label="Fermer" class="kv-b2">✕</button>`;
  if (b.__h !== h) { b.innerHTML = h; b.__h = h; } };
document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('[data-kv-see],[data-kv-hide]'); if (!t) return;
  if (t.hasAttribute('data-kv-hide')) { V2._kvHide = (s.kills || []).filter(k => k && k.date == D && (k.session || '1') == SESS && !k.validated).map(k => k.id).join(); V2.kvPaint(); return; }
  const bb = document.getElementById('kv-banner'); if (bb) bb.remove(); go('chef'); ChiefConsole.setTab('carnet');
  setTimeout(() => { const d = document.getElementById('cv-prelev'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 350); });
setInterval(() => { try { V2.kvPaint(); } catch (e) {} }, 3000);

// ===== v465 : l'assistant résume toute la dernière journée (matin + après-midi), discussion suivie, meilleur micro =====
V2.iaSeancePub = o => Boolean(o && (o.published || o.savedAt || o._carnetSavedAt || o.heureDebutTraque || o.heureFinTraque || o.heureCloture));
V2.iaSeanceUtile = (d, sn) => { const o = ((((s.battues || {})[d] || {}).sessions) || {})[sn], k = (s.kills || []).some(x => x && x.date === d && (x.session || '1') === sn);
  if (k) return true; if (!o) return false; if (!isChiefAuthenticated() && !V2.iaSeancePub(o)) return false; return Boolean(o.zoneId || Object.values(o.as || {}).some(Boolean) || (o.trackers || []).length || V2.iaSeancePub(o)); };
V2.iaCtxSeance = (d, sn) => { const sd = ((((s.battues || {})[d] || {}).sessions) || {})[sn] || {}, z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || '')), L0 = [];
  L0.push((sn == '2' ? 'Séance de l’après-midi' : 'Séance du matin') + (V2.iaSeancePub(sd) ? '' : ' (pas encore publiée)')); if (z) L0.push('Zone : ' + z.nom);
  if (sd.chefBattue) L0.push('Chef de battue : ' + sd.chefBattue); if (sd.heureDebutTraque || sd.heureFinTraque) L0.push('Traque : ' + (sd.heureDebutTraque || '?') + ' à ' + (sd.heureFinTraque || '?'));
  const as = Object.entries(sd.as || {}).filter(([, h]) => h); if (as.length) L0.push('Postes : ' + as.map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)), t = p && p.ligneId && V2.lgTrouve(p.ligneId); return (p ? p.numero : pid) + (t ? ' (' + t.l.nom + ')' : '') + ' = ' + V2.iaHn(hid); }).join(' ; '));
  const cl = Object.entries(sd.chefsLigne || {}).map(([lid, hid]) => { const t = V2.lgTrouve(lid); return t ? t.l.nom + ' : ' + V2.iaHn(hid) : ''; }).filter(Boolean); if (cl.length) L0.push('Chefs de ligne : ' + cl.join(' ; '));
  const tr = (sd.trackers || []).map(t => V2.iaHn(t.hunterId) || t.nom || 'traqueur'); if (tr.length) L0.push('Traqueurs : ' + tr.join(', '));
  const nb = (s.hunters || []).filter(h => { try { return isHunterPresentForDate(h, d, sn); } catch (e) { return false; } }).length; if (nb) L0.push('Participants pointés : ' + nb);
  const k = (s.kills || []).filter(x => x && x.date === d && (x.session || '1') === sn); L0.push('Prélèvements : ' + (k.length ? k.map(x => [x.sp + (x.code ? ' (' + x.code + ')' : ''), x.tireur, x.poste ? 'poste ' + x.poste : '', x.w ? x.w + ' kg' : '', x.br ? 'bague ' + x.br : '', x.validated ? '' : 'à valider'].filter(Boolean).join(', ')).join(' ; ') : 'aucun'));
  const inc = (sd.incidents || []).map(i => i && (i.txt || i.texte || i.note || i.type)).filter(Boolean); if (inc.length) L0.push('Incidents / observations : ' + inc.join(' ; '));
  return L0.join('\n'); };
// la dernière journée de chasse (aujourd'hui si elle a commencé), avec toutes ses séances
V2.iaDerniereJournee = () => { const ds = new Set(Object.keys(s.battues || {})); (s.kills || []).forEach(k => k && k.date && ds.add(k.date));
  return [...ds].filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= D && ['1', '2'].some(sn => V2.iaSeanceUtile(d, sn))).sort().pop() || ''; };
V2.iaCtxJournee = () => { const d = V2.iaDerniereJournee(); if (!d) return 'Dernière journée de chasse : aucune battue enregistrée pour le moment.';
  const ses = ['1', '2'].filter(sn => V2.iaSeanceUtile(d, sn)), K = (s.kills || []).filter(x => x && x.date === d), j = new Date(d + 'T12:00:00');
  const jour = j.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return 'Dernière journée de chasse : ' + jour + (d === D ? ' (aujourd’hui)' : '') + ' · ' + ses.length + ' séance' + (ses.length > 1 ? 's' : '') + ' (' + ses.map(sn => sessLabel(sn).toLowerCase()).join(' et ') + ')\n'
    + ses.map(sn => V2.iaCtxSeance(d, sn)).join('\n\n') + '\nTotal de la journée : ' + (K.length ? V2.iaCompte(K.map(k => k.sp)) : 'aucun prélèvement'); };
(() => { const q0 = V2.iaCtxQuestion; V2.iaCtxQuestion = () => { const t = q0(), i = t.indexOf('Battue du jour :'); return (i >= 0 ? t.slice(0, i) : t + '\n') + V2.iaCtxJournee(); }; })();
V2.iaResume = async () => { const m = V2.iaFeuille('Compte rendu de la journée', `<div id="ia-rep" class="ia-rep"></div>`), o = m.querySelector('#ia-rep'); V2.iaAttente(o, 'Rédaction du compte rendu…');
  const r = await V2.iaAppel('resume', 'Fais le compte rendu de la dernière journée de chasse.', 'Équipe : ' + (s.name || '') + ' · ' + (s.commune || '') + '\n' + V2.iaCtxJournee());
  if (isChiefAuthenticated()) V2.iaResumeRes(r, o); else V2.iaRendu(o, r); };
(() => { const e0 = V2.iaExemples; V2.iaExemples = () => { const l = e0(); return isChiefAuthenticated() ? l.map(x => /compte rendu/.test(x) ? 'Fais le compte rendu de la dernière journée' : x) : ['Résume la dernière journée de chasse'].concat(l.slice(0, 3)); }; })();

// --- discussion suivie : l'assistant garde les derniers échanges ---
V2._iaHisto = []; V2._iaFil = ''; V2._iaFilT = 0;
V2.iaNouvelle = () => { V2._iaHisto = []; V2._iaFil = ''; const f = document.getElementById('ia-fil'); if (f) f.innerHTML = ''; const o = document.getElementById('ia-rep'); if (o) o.innerHTML = ''; V2.iaFilMaj(); const t = document.getElementById('ia-q'); if (t) { t.value = ''; t.focus(); } };
V2.iaFilMaj = () => { const m = document.getElementById('ia-feuille'); if (!m) return; const on = V2._iaHisto.length > 0 || !!V2._iaFil;
  m.classList.toggle('ia-conv', on); const b = document.getElementById('ia-new'); if (b) b.hidden = !on; };
V2.iaArchiver = () => { const o = document.getElementById('ia-rep'), f = document.getElementById('ia-fil'); if (!o || !f || !o.innerHTML.trim() || o.querySelector('.ia-wait')) return;
  const c = o.cloneNode(true); c.querySelectorAll('.ia-row,button,.ia-wait').forEach(x => x.remove()); c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  c.querySelectorAll('textarea').forEach(x => { const d = document.createElement('div'); d.className = 'ia-txt'; d.innerHTML = V2.iaTexteHtml(x.value); x.replaceWith(d); });
  if (c.innerHTML.trim()) { f.insertAdjacentHTML('beforeend', '<div class="ia-tour">' + c.innerHTML + '</div>'); V2._iaFil = f.innerHTML; V2._iaFilT = Date.now(); } o.innerHTML = ''; V2.iaFilMaj(); };
// la feuille : la conversation au-dessus, la zone pour écrire et le micro en bas
(() => { const o0 = V2.iaOuvrir; V2.iaOuvrir = (...a) => { o0(...a); const m = document.getElementById('ia-feuille'), o = document.getElementById('ia-rep'); if (!m || !o) return;
  if (Date.now() - V2._iaFilT > 30 * 60000) { V2._iaHisto = []; V2._iaFil = ''; }
  const aide = m.querySelector('.ia-aide'), fil = document.createElement('div'); fil.id = 'ia-fil'; fil.className = 'ia-fil'; fil.innerHTML = V2._iaFil;
  if (aide) { aide.after(fil); fil.after(o); }
  const tt = m.querySelector('.ia-tt'); if (tt && !document.getElementById('ia-new')) tt.lastElementChild.insertAdjacentHTML('beforebegin', '<button type="button" id="ia-new" class="ia-new" onclick="V2.iaNouvelle()" hidden>＋ Nouvelle</button>');
  V2.iaFilMaj(); if (V2._iaFil) setTimeout(() => { const s0 = m.querySelector('.ia-sheet'); if (s0) s0.scrollTop = s0.scrollHeight; }, 60); }; })();
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(); if (!q && !V2._iaPj) return g0();
  V2.iaArchiver(); const o = document.getElementById('ia-rep'); const r = await g0();
  if (o && q && o.innerHTML.trim() && !o.querySelector('.ia-moi')) o.insertAdjacentHTML('afterbegin', `<div class="ia-moi">${V2.esc(q)}</div>`);
  V2.iaFilMaj(); setTimeout(() => { if (o && o.innerHTML.trim()) o.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); if (t) t.placeholder = 'Écris la suite…'; return r; }; })();
// on envoie les derniers échanges au serveur, et on retient la réponse
(() => { const w0 = V2.wcall; V2.wcall = async (p, o) => { const suivi = p === '/ia' && o && ['auto', 'question', 'resume', 'bilan', 'vent', 'ag'].includes(o.mode);
  if (suivi && V2._iaHisto.length && document.getElementById('ia-feuille')) o = { ...o, histo: V2._iaHisto.slice(-4) };
  const r = await w0(p, o);
  try { if (suivi && r && r.ok && r.texte && !['prelev', 'battue', 'sortie', '_sortie'].includes(r.action || o.mode)) { V2._iaHisto.push({ q: String(o.texte || '').slice(0, 600), r: String(r.texte).slice(0, 900) }); V2._iaHisto = V2._iaHisto.slice(-6); V2._iaFilT = Date.now(); } } catch (e) {}
  return r; }; })();

// --- micro : enregistrement puis reconnaissance par le serveur (Whisper), sinon micro du téléphone ---
V2.iaMicTel = V2.iaMic; V2.iaMicStopTel = V2.iaMicStop; V2._voixOk = true;
V2.iaVocab = () => { const n = (s.hunters || []).filter(Boolean).map(h => hn(h)).slice(0, 40).join(', '), z = (s.zones || []).map(x => x && x.nom).filter(Boolean).slice(0, 20).join(', ');
  return ('Chasse en battue, ACCA de ' + (s.commune || 'Mosset') + '. Sanglier, laie, marcassin, chevreuil, brocard, cerf, biche, mouflon, isard, renard. Battue, traque, traqueur, poste, chef de ligne, bague, prélèvement, kilos. ' + (n ? 'Chasseurs : ' + n + '. ' : '') + (z ? 'Zones : ' + z + '.' : '')).slice(0, 700); };
V2.iaMicStop = () => { if (!V2._voix && V2._micDemarre) { V2._micVeutStop = true; return; } const v = V2._voix; if (v) { clearTimeout(v.t); v.fini = true; try { v.rec.state !== 'inactive' && v.rec.stop(); } catch (e) {} return; } V2.iaMicStopTel(); };
V2.iaMic = async (cible, fin, opt) => { opt = opt || {}; const x = document.getElementById(cible || 'ia-q'), b = document.getElementById(opt.btn || 'ia-mic'), rep = document.getElementById(opt.rep || 'ia-rep');
  if (V2._voix) { V2.iaMicStop(); return; } if (V2._iaRec) { V2.iaMicStopTel(); return; }
  const m = V2.mes(); if (!V2._voixOk || !window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !navigator.onLine || !m || !m.s) return V2.iaMicTel(cible, fin);
  const lbl = t => { if (b) { const sp = b.querySelector('span'); if (sp) sp.textContent = t; const h = b.parentNode && b.parentNode.querySelector('.mic2-hint'); if (h) h.textContent = t === 'Toucher pour parler' ? V2.MIC_AIDE : t; } };
  V2._micDemarre = true; V2._micVeutStop = false; let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { V2._micDemarre = false; return V2.iaMicTel(cible, fin); }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '';
  let rec; try { rec = new MediaRecorder(st, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined); } catch (e) { st.getTracks().forEach(t => t.stop()); return V2.iaMicTel(cible, fin); }
  const v = V2._voix = { rec, st, morceaux: [], t: 0, fini: false, parle: false, dernier: 0, t0: Date.now(), base: x ? x.value.trim() : '', pr: null };
  rec.ondataavailable = e => { if (e.data && e.data.size) v.morceaux.push(e.data); };
  // détection du silence : on coupe 1,8 s après la dernière parole, ou au bout de 8 s si personne ne parle, 45 s au plus
  let ac, an, buf; try { ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaStreamSource(st); an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an); buf = new Uint8Array(an.fftSize); try { ac.resume && ac.resume(); } catch (e) {} } catch (e) { ac = null; } /* v468 : sur iPhone, le mesureur de son peut rester en pause : on ne s'y fie plus pour bloquer l'envoi */
  let fond = 0, n0 = 0;
  const veille = () => { if (v.fini) return; const now = Date.now();
    if (an) { an.getByteTimeDomainData(buf); let sm = 0; for (let i = 0; i < buf.length; i++) { const d = (buf[i] - 128) / 128; sm += d * d; } const rms = Math.sqrt(sm / buf.length);
      if (rms > 0.001) v.niv = (v.niv || 0) + 1;
      if (now - v.t0 < 500) { fond = Math.max(fond, rms); n0++; } else { const seuil = Math.max(0.02, fond * 2.2); if (rms > seuil) { v.parle = true; v.dernier = now; } }
      if (b) b.style.setProperty('--niv', Math.min(1, rms * 8).toFixed(2)); }
    if (opt.manuel ? now - v.t0 > 60000 : ((v.parle && now - v.dernier > 1800) || (!v.parle && now - v.t0 > 8000) || now - v.t0 > 45000)) { V2.iaMicStop(); return; }
    v.t = setTimeout(veille, 90); };
  if (!ac) v.t = setTimeout(() => V2.iaMicStop(), 15000);
  rec.onstop = async () => { clearTimeout(v.t); try { v.pr && v.pr.abort(); } catch (e) {} v.pr = null; if (x) x.classList.remove('mic-apercu'); st.getTracks().forEach(t => t.stop()); try { ac && ac.close(); } catch (e) {} if (b) { b.classList.remove('on'); b.style.removeProperty('--niv'); }
    const blob = new Blob(v.morceaux, { type: (rec.mimeType || type || 'audio/webm').split(';')[0] });
    const apercu = x ? x.value.slice(v.base.length).trim() : '', mesure = ac && ac.state === 'running' && v.niv > 0;
    if (!opt.manuel && mesure && !v.parle && !apercu) { V2._voix = null; lbl('Toucher pour parler'); if (rep) rep.innerHTML = '<div class="ia-warn">Je n’ai rien entendu. Touche le micro et parle un peu plus près.</div>'; return; }
    if (blob.size < 1500 && !apercu) { V2._voix = null; lbl('Toucher pour parler'); if (rep) rep.innerHTML = '<div class="ia-warn">Trop court : parle un peu plus longtemps.</div>'; return; }
    lbl('Je transcris…'); if (b) b.classList.add('wait');
    const wav = await V2.enWav(blob).catch(() => null), envoi = wav || blob; /* v468 : converti en WAV 16 kHz, lu partout (l'iPhone enregistre en MP4) */
    const audio = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result || '')); fr.onerror = () => ok(''); fr.readAsDataURL(envoi); });
    let r = null; try { r = await V2.wcall('/ia-voix', { s: m.s, audio, vocab: V2.iaVocab() }); } catch (e) {}
    V2._voix = null; if (b) b.classList.remove('wait'); lbl('Toucher pour parler');
    try { if (!r || !r.ok) V2.jrNote('Dictée : ' + ((r && r.error) || 'pas de réponse') + (r && r.detail ? ' · ' + r.detail : '') + ' · ' + blob.type + ' ' + blob.size); else if (!String(r.texte || '').trim()) V2.jrNote('Dictée vide · ' + blob.type + ' ' + blob.size + (apercu ? ' · aperçu ok' : '')); } catch (e) {}
    if ((!r || !r.ok || !String(r.texte || '').trim()) && apercu) r = { ok: true, texte: apercu }; /* v468 : le serveur n'a rien compris : on garde ce que le téléphone a écrit */
    if (!r || !r.ok) { if (!r || r.error === 'clé refusée' || /route|introuvable|activé/.test(String(r.error || ''))) { V2._voixOk = false; if (rep) rep.innerHTML = '<div class="ia-warn">Je passe au micro du téléphone.</div>'; return V2.iaMicTel(cible, fin); }
      if (rep) rep.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Je n’ai pas compris.')}</div>`; return; }
    const txt = String(r.texte || '').trim(); if (!txt) { if (rep) rep.innerHTML = '<div class="ia-warn">Je n’ai rien compris. Réessaie en parlant un peu plus fort.</div>'; return; }
    if (x) { x.value = [v.base, txt].filter(Boolean).join(' '); x.dispatchEvent(new Event('input', { bubbles: true })); } if (typeof fin === 'function') fin(); };
  if (b) b.classList.add('on'); lbl(opt.manuel ? (opt.tenu ? 'J’écoute… relâche pour envoyer' : 'J’écoute… touche pour envoyer') : 'J’écoute… touche pour finir'); V2._micDemarre = false; V2.micApercu(v, x); try { rec.start(250); } catch (e) { V2._voix = null; st.getTracks().forEach(t => t.stop()); return V2.iaMicTel(cible, fin); } if (ac) veille(); if (V2._micVeutStop) { V2._micVeutStop = false; V2.iaMicStop(); } };

V2.iaFerme = (f0 => () => { try { V2.iaArchiver(); } catch (e) {} f0(); })(V2.iaFerme);
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(), n = V2.iaNorm(q), o = document.getElementById('ia-rep');
  if (q && !V2._iaPj && /resume|recap|compte rendu|bilan de (la|cette) (journee|battue)/.test(n) && /battue|journee|chasse|ce matin|cet apres midi|hier|samedi|dimanche|mercredi/.test(n) && !/saison|assemblee|\bag\b/.test(n)) {
    if (t) t.value = ''; V2.iaAttente(o, 'Je résume la dernière journée…');
    const r = await V2.iaAppel('resume', q, 'Équipe : ' + (s.name || '') + ' · ' + (s.commune || '') + '\n' + V2.iaCtxJournee());
    if (isChiefAuthenticated()) V2.iaResumeRes(r, o); else V2.iaRendu(o, r); return; }
  return g0(); }; })();
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(); if (!q && !V2._iaPj) return g0();
  V2.iaArchiver(); const o = document.getElementById('ia-rep'), r = await g0(); if (o && q && o.innerHTML.trim() && !o.querySelector('.ia-moi')) o.insertAdjacentHTML('afterbegin', `<div class="ia-moi">${V2.esc(q)}</div>`); V2.iaFilMaj(); return r; }; })();

// ===== v466 : le bandeau météo de l'accueil affiche exactement la même météo que la rubrique Météo =====
/* même point, même altitude, mêmes modèles (Météo-France + ICON + ECMWF fusionnés), même relevé partagé */
V2.meteoDerniere = () => { let best = null; try { Object.values(_weatherCache || {}).forEach(j => { if (j && j.current && j.__fetchedAt && (!best || j.__fetchedAt > best.__fetchedAt)) best = j; }); } catch (e) {} return best; };
V2.meteoCharger = async () => {
  const legacy = Number(s.weatherLat) === 42.7 && Number(s.weatherLng) === 2.3;
  const wLat = !legacy && Number.isFinite(Number(s.weatherLat)) ? Number(s.weatherLat) : 42.6692, wLng = !legacy && Number.isFinite(Number(s.weatherLng)) ? Number(s.weatherLng) : 2.3489, wElev = Number.isFinite(Number(s.weatherElevation)) ? Number(s.weatherElevation) : 750;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${wLat}&longitude=${wLng}&elevation=${wElev}&current=temperature_2m,apparent_temperature,relative_humidity_2m,pressure_msl,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,precipitation_probability&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,wind_gusts_10m_max,precipitation_sum,precipitation_probability_max&timezone=Europe%2FParis&past_days=14&forecast_days=7`;
  const M = [['meteofrance_seamless', 'Météo-France'], ['icon_seamless', 'ICON'], ['ecmwf_ifs025', 'ECMWF']];
  const st = await Promise.allSettled(M.map(async ([m]) => { const r = await fetch(url + '&models=' + m); if (!r.ok) throw 0; const j = await r.json(); if (!j || !j.current) throw 0; return j; }));
  const ok = st.map((x, i) => x.status === 'fulfilled' ? { j: x.value, name: M[i][1] } : null).filter(Boolean); if (!ok.length) return null;
  const json = mixWeatherModels(ok); json.__fetchedAt = Date.now(); json.__coords = [wLat, wLng]; _weatherCache[D] = json; return json; };
V2.heroMeteo = async () => { const now = Date.now(), d = V2.meteoDerniere();
  if (d && now - d.__fetchedAt < 10 * 60000) { V2.paint(); return; } if (now - V2._hwTry < 60000) return; V2._hwTry = now;
  try { const j = await V2.meteoCharger(); if (j) { try { localStorage.setItem('cdo_meteo', JSON.stringify({ c: j.current.weather_code, t: now })); } catch (e) {} V2.paint(); } } catch (e) {} };
V2.heroW = () => { const d = V2.meteoDerniere(), c = d && d.current; if (!c || c.temperature_2m == null) return '<b>Météo' + V2.heroPill() + '</b>Voir les prévisions';
  const t = Math.round(c.temperature_2m * 10) / 10; /* même arrondi que la rubrique Météo */
  return `<b>${t} °C${V2.heroPill()}</b>${V2.esc(describeWeatherCode(c.weather_code).replace(/^\S+\s/, ''))} · ${c.wind_speed_10m != null ? Math.round(c.wind_speed_10m) : '--'} km/h ${V2.esc(windDegToDir(c.wind_direction_10m))}`; };
/* quand la rubrique Météo reçoit un nouveau relevé, le bandeau se met à jour aussi */
setInterval(() => { try { const d = V2.meteoDerniere(), b = document.querySelector('[data-hero-w]'); if (!b) return; const h = V2.heroW(); if (b._h !== h) { b.innerHTML = h; b._h = h; } if (!d || Date.now() - d.__fetchedAt > 10 * 60000) V2.heroMeteo(); } catch (e) {} }, 3000);
// v466 : plus de « Bonjour Prénom » dans le haut de l'accueil (le nom est déjà dans l'en-tête) : à sa place, le rond avec la photo de profil ou les initiales ; le reste ne bouge pas
(() => { const h0 = V2.hero; V2.hero = me => { const x = h0(me); if (!me) return x; return x.replace(/<div class="bj">[\s\S]*?<\/div>/, '<div class="bj"></div>'); }; })(); /* v469 : la photo de profil reste seulement dans l'en-tête (une seule fois) */

// ===== v467 : bouton micro rond — toucher = on parle puis on retouche pour envoyer ; rester appuyé = on parle, on relâche, ça part ; le texte s'écrit pendant qu'on parle =====
V2.MIC_AIDE = 'Touche pour parler · ou maintiens et relâche pour envoyer';
V2.estIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent || '') || (/Macintosh/.test(navigator.userAgent || '') && navigator.maxTouchPoints > 1);
V2.micApercu = (v, x) => { const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R || !x || V2.estIOS()) return; /* v468 : sur iPhone, la dictée du téléphone en même temps coupe l'enregistrement */ let rejoue = 0;
  const go = () => { if (v.fini || V2._voix !== v) return; let pr; try { pr = new R(); } catch (e) { return; } v.pr = pr; pr.lang = 'fr-FR'; pr.interimResults = true; pr.continuous = true; let deja = x.value.slice(v.base.length).trim();
    pr.onresult = ev => { let t = ''; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; if (v.fini) return; x.value = [v.base, deja, t.trim()].filter(Boolean).join(' '); x.classList.add('mic-apercu'); x.scrollTop = x.scrollHeight; };
    pr.onerror = () => {}; pr.onend = () => { if (!v.fini && V2._voix === v && rejoue++ < 8) setTimeout(go, 150); };
    try { pr.start(); } catch (e) {} };
  setTimeout(go, 120); };
V2.micBtn = (id, cible, fin) => `<div class="mic2-wrap"><button type="button" id="${id}" class="mic2 ${id === 'ia-mic' ? 'ia-mic' : ''}" data-mic-cible="${cible}" data-mic-fin="${V2.esc(fin || '')}" aria-label="Parler : touche pour commencer, ou maintiens et relâche pour envoyer"><b class="mic2-ico">${V2.vxIco}</b><i class="mic2-ond"></i></button><div class="mic2-hint">${V2.MIC_AIDE}</div></div>`;
V2.iaMicBtn = fin => V2.micBtn('ia-mic', 'ia-q', fin);
V2.micFin = b => { const e = b && b.dataset.micFin; if (!e) return null; try { const f = new Function('return (' + e + ')')(); return typeof f === 'function' ? f : null; } catch (er) { return null; } };
V2.micDemarrer = (id, tenu) => { const b = document.getElementById(id); if (!b) return; V2.iaMic(b.dataset.micCible, V2.micFin(b), { btn: id, manuel: true, tenu, rep: id === 'vx-mic' ? 'vx-res' : 'ia-rep' }); };
V2.micOccupe = () => !!(V2._voix || V2._iaRec || V2._micDemarre);
document.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('.mic2'); if (!b || ev.button > 0) return; ev.preventDefault();
  if (b.classList.contains('wait')) return;
  if (V2.micOccupe()) { V2._micAppui = null; V2.iaMicStop(); return; } /* 2e toucher : on envoie */
  V2._micAppui = { id: b.id, t: Date.now() }; try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} V2.micDemarrer(b.id, false); }, { passive: false });
const micLache = ev => { const a = V2._micAppui; if (!a) return; V2._micAppui = null;
  if (Date.now() - a.t >= 450) { V2.iaMicStop(); return; } /* maintenu puis relâché : on envoie */
  const b = document.getElementById(a.id), h = b && b.parentNode.querySelector('.mic2-hint'); if (h && V2.micOccupe()) h.textContent = 'J’écoute… touche pour envoyer'; };
document.addEventListener('pointerup', micLache); document.addEventListener('pointercancel', micLache);
document.addEventListener('contextmenu', ev => { if (ev.target.closest && ev.target.closest('.mic2')) ev.preventDefault(); });
/* pendant un appui long, l'indication change */
setInterval(() => { const a = V2._micAppui; if (!a || Date.now() - a.t < 450) return; const b = document.getElementById(a.id), h = b && b.parentNode.querySelector('.mic2-hint'); if (h && h.textContent !== 'J’écoute… relâche pour envoyer') h.textContent = 'J’écoute… relâche pour envoyer'; }, 150);
/* ouverture avec écoute directe (raccourci de l'accueil, dicter une sortie) : mode « toucher » */
(() => { const m0 = V2.iaMic; V2.iaMic = (cible, fin, opt) => m0(cible, fin, opt || { manuel: true }); })();
/* « Dire le prélèvement » : même bouton, même reconnaissance par le serveur */
(() => { const o0 = V2.vxOuvrir; V2.vxOuvrir = (...a) => { const d = o0(...a); const old = document.getElementById('vx-mic'); if (old) { old.insertAdjacentHTML('beforebegin', V2.micBtn('vx-mic', 'vx-txt', 'V2.vxMaj')); old.remove(); } return d; }; })();
V2.vxEcoute = () => { if (!V2.micOccupe()) V2.micDemarrer('vx-mic', false); };
V2.vxStop = () => { V2.iaMicStop(); };

// v468 : l'enregistrement est converti en WAV mono 16 kHz avant l'envoi (format que la reconnaissance lit sans faute, iPhone compris)
V2.enWav = async blob => { const AC = window.AudioContext || window.webkitAudioContext, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!AC || !OC) return null;
  const ab = await blob.arrayBuffer(), ac = new AC(); let buf; try { buf = await new Promise((ok, ko) => { const p = ac.decodeAudioData(ab, ok, ko); if (p && p.then) p.then(ok, ko); }); } finally { try { ac.close(); } catch (e) {} }
  if (!buf || !buf.duration) return null; const sr = 16000, n = Math.max(1, Math.ceil(buf.duration * sr)), oc = new OC(1, n, sr), src = oc.createBufferSource(); src.buffer = buf; src.connect(oc.destination); src.start(0);
  const out = await new Promise((ok, ko) => { oc.oncomplete = e => ok(e.renderedBuffer); const p = oc.startRendering(); if (p && p.then) p.then(ok, ko); });
  const d = out.getChannelData(0), b = new ArrayBuffer(44 + d.length * 2), w = new DataView(b), t = (o, x) => { for (let i = 0; i < x.length; i++) w.setUint8(o + i, x.charCodeAt(i)); };
  t(0, 'RIFF'); w.setUint32(4, 36 + d.length * 2, true); t(8, 'WAVE'); t(12, 'fmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, sr, true); w.setUint32(28, sr * 2, true); w.setUint16(32, 2, true); w.setUint16(34, 16, true); t(36, 'data'); w.setUint32(40, d.length * 2, true);
  let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); const g = pk > 0.001 && pk < 0.5 ? 0.9 / pk : 1; /* on remonte le volume si on a parlé loin du téléphone */
  for (let i = 0; i < d.length; i++) { const x = Math.max(-1, Math.min(1, d[i] * g)); w.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7FFF, true); }
  return new Blob([b], { type: 'audio/wav' }); };

// ===== v469 : vraie interface d'administration (seulement en mode admin : rien ne change pour les chasseurs ni pour les chefs) =====
/* 1) l'administrateur a aussi l'assistant, le micro et la lecture de documents (serveur v305) */
V2._iaAdm = 0;
(() => { const m0 = V2.mes; V2.mes = () => { const m = m0(); if (m && m.s) return m; if (V2.adminOn && V2._iaAdm > 0 && V2.adminSess && V2.adminSess()) return { uid: 'admin', s: V2.adminSess(), equipes: [] }; return m; }; })();
V2.admAvec = f => async function (...a) { if (!V2.adminOn) return f.apply(this, a); V2._iaAdm++; try { return await f.apply(this, a); } finally { setTimeout(() => { V2._iaAdm = Math.max(0, V2._iaAdm - 1); }, 0); } };
['iaAutoGo', 'iaAppel', 'docLire', 'iaPrelevGo', 'iaBattueGo', 'iaRedigeGo', 'iaQuestionGo', 'iaResume', 'iaBilan', 'iaVent', 'iaAG', 'iaSortie'].forEach(k => { if (typeof V2[k] === 'function') V2[k] = V2.admAvec(V2[k]); });
(() => { const m0 = V2.iaMic; V2.iaMic = function (cible, fin, opt) { if (!V2.adminOn) return m0(cible, fin, opt); V2._iaAdm++; setTimeout(() => { V2._iaAdm = Math.max(0, V2._iaAdm - 1); }, 70000); return m0(cible, fin, opt); }; })();

/* 2) tableau de bord : toutes les équipes, tous les chasseurs, les erreurs, l'assistant */
V2.ADM = { d: null, vue: 'ensemble', q: '', charge: false };
V2.admNom = i => ((typeof COMMUNES_66 !== 'undefined' ? COMMUNES_66 : []).find(c => c[0] === i) || [])[1] || i || '?';
V2.admQuand = t => { if (!t) return 'jamais'; const m = Math.round((Date.now() - t) / 60000); if (m < 2) return 'à l’instant'; if (m < 60) return 'il y a ' + m + ' min'; const h = Math.round(m / 60); if (h < 24) return 'il y a ' + h + ' h'; const j = Math.round(h / 24); return j < 31 ? 'il y a ' + j + ' j' : new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: '2-digit' }); };
V2.admCharger = async () => { const A = V2.ADM; if (A.charge) return; A.charge = true; V2.admDessin();
  const tout = { equipes: [], ia: null, total: 0, saison: '' }; let page = 0, pages = 1, err = '';
  while (page < pages && page < 12) { let x; try { x = await V2.adminCall('/admin/tableau', { s: V2.adminSess(), page }); } catch (e) { x = {}; }
    if (x.status === 403) { A.charge = false; V2.adminQuit(); return; }
    if (!x.ok) { err = x.error === 'clé refusée' ? 'Le tableau de bord a besoin du serveur v305 dans Cloudflare.' : 'Pas de réseau pour l’instant : réessaie.'; break; }
    pages = x.pages || 1; tout.total = x.total; tout.saison = x.saison; if (x.ia) tout.ia = x.ia; tout.equipes.push(...(x.equipes || [])); page++; A.d = { ...tout, at: Date.now(), partiel: page < pages }; V2.admDessin(); }
  A.charge = false; A.err = err; if (!A.d && !err) A.err = 'Aucune équipe.'; V2.admDessin(); };
V2.admOuvrir = () => { let o = document.getElementById('adm-tdb'); if (!o) { o = document.createElement('div'); o.id = 'adm-tdb'; o.className = 'adm-tdb'; document.body.appendChild(o); } try { closeModal(); } catch (e) {} V2.admDessin(); if (!V2.ADM.d || Date.now() - V2.ADM.d.at > 120000) V2.admCharger(); };
V2.admFermer = () => { const o = document.getElementById('adm-tdb'); if (o) o.remove(); };
V2.admVue = v => { V2.ADM.vue = v; V2.admDessin(); };
V2.admDessin = () => { const o = document.getElementById('adm-tdb'); if (!o) return; const A = V2.ADM, d = A.d, e = V2.esc;
  const eqs = d ? d.equipes.filter(q => !q.erreur) : [], ch = eqs.flatMap(q => (q.chasseurs || []).map(h => ({ ...h, q })));
  const sem = Date.now() - 7 * 864e5, mois = Date.now() - 30 * 864e5;
  const nomEq = q => V2.admNom(q.insee) + (q.equipe ? ' · ' + q.equipe : (q.e && q.e !== 'e1' ? ' · Équipe ' + String(q.e).slice(1) : ''));
  const tuile = (n, t, s) => `<div class="adm-tu"><b>${n}</b><span>${t}</span>${s ? `<small>${s}</small>` : ''}</div>`;
  const ong = [['ensemble', 'Vue d’ensemble'], ['equipes', 'Équipes'], ['chasseurs', 'Chasseurs'], ['erreurs', 'Erreurs']].map(([k, n]) => `<button type="button" class="${A.vue === k ? 'on' : ''}" onclick="V2.admVue('${k}')">${n}</button>`).join('');
  let corps = '';
  if (!d) corps = `<div class="adm-vide">${A.err ? e(A.err) : 'Lecture de toutes les équipes…'}</div>`;
  else if (A.vue === 'ensemble') { const sp = {}; eqs.forEach(q => Object.entries(q.especes || {}).forEach(([a, n]) => { sp[a] = (sp[a] || 0) + n; }));
    const errs = eqs.reduce((n, q) => n + (q.journal || []).filter(j => j.t > sem).length, 0), av = eqs.reduce((n, q) => n + (q.aValider || 0), 0);
    corps = `<div class="adm-gr">${tuile(eqs.length, 'équipes')}${tuile(ch.length, 'chasseurs', (n => n + (n > 1 ? ' actifs' : ' actif') + ' cette semaine')(ch.filter(h => h.vu > sem).length))}${tuile(eqs.reduce((n, q) => n + (q.battues || 0), 0), 'battues', 'saison depuis le ' + (d.saison ? new Date(d.saison + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'))}${tuile(eqs.reduce((n, q) => n + (q.prelev || 0), 0), 'prélèvements', av ? av + ' à valider' : 'tous validés')}</div>
      ${d.ia ? `<div class="adm-bloc"><h4>Assistant aujourd’hui (toutes équipes)</h4>${V2.admJauge(d.ia.demandes, d.ia.max, 'demandes')}${V2.admJauge(d.ia.dictees, d.ia.maxDictees, 'dictées')}</div>` : ''}
      <div class="adm-bloc"><h4>Tableau de chasse du département</h4><div class="adm-sp">${Object.entries(sp).sort((a, b) => b[1] - a[1]).map(([a, n]) => `<span><b>${n}</b> ${e(a)}</span>`).join('') || 'Aucun prélèvement cette saison.'}</div></div>
      <div class="adm-bloc"><h4>Santé de l’appli</h4><div>${errs ? `<b class="adm-rouge">${errs} erreur${errs > 1 ? 's' : ''}</b> signalée${errs > 1 ? 's' : ''} par les téléphones cette semaine · <button type="button" class="adm-lien" onclick="V2.admVue('erreurs')">voir</button>` : '✓ Aucune erreur signalée cette semaine.'}</div><div class="adm-pt">Chasseurs jamais connectés : <b>${ch.filter(h => !h.vu).length}</b> · inactifs depuis plus d’un mois : <b>${ch.filter(h => h.vu && h.vu < mois).length}</b></div></div>`; }
  else if (A.vue === 'equipes') corps = eqs.slice().sort((a, b) => b.dernier - a.dernier).map(q => { const n = (q.chasseurs || []).length, act = (q.chasseurs || []).filter(h => h.vu > sem).length, chefs = (q.chasseurs || []).filter(h => /chef/i.test(h.r)).map(h => h.n);
    return `<div class="adm-eq"><div class="adm-eq-h"><b>${e(nomEq(q))}</b>${q.root === (typeof ROOT_NAME !== 'undefined' ? ROOT_NAME : '') ? '<span class="adm-ouv">ouverte ici</span>' : ''}</div>
      <div class="adm-eq-l">${n} chasseur${n > 1 ? 's' : ''} · ${act} actif${act > 1 ? 's' : ''} cette semaine · dernière activité ${e(V2.admQuand(q.dernier))}</div>
      <div class="adm-eq-l">${q.battues || 0} battue${q.battues > 1 ? 's' : ''} cette saison${q.derniereBattue ? ' (dernière le ' + e(new Date(q.derniereBattue + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })) + ')' : ''} · ${q.prelev || 0} prélèvement${q.prelev > 1 ? 's' : ''}${q.aValider ? ` · <b class="adm-or">${q.aValider} à valider</b>` : ''}</div>
      ${chefs.length ? `<div class="adm-eq-l">Chef${chefs.length > 1 ? 's' : ''} : ${e(chefs.slice(0, 4).join(', '))}</div>` : '<div class="adm-eq-l adm-or">Pas encore de chef</div>'}
      ${(q.journal || []).length ? `<div class="adm-eq-l adm-rouge">${q.journal.length} erreur${q.journal.length > 1 ? 's' : ''} récente${q.journal.length > 1 ? 's' : ''}</div>` : ''}
      <button type="button" class="adm-go" onclick="V2.admFermer();V2.adminGoRoot('${e(q.root)}')">Ouvrir comme chef ›</button></div>`; }).join('') || '<div class="adm-vide">Aucune équipe.</div>';
  else if (A.vue === 'chasseurs') { const qq = V2.iaNorm(A.q || ''), l = ch.filter(h => !qq || V2.iaNorm(h.n + ' ' + nomEq(h.q)).includes(qq)).sort((a, b) => b.vu - a.vu);
    corps = `<input type="search" class="in adm-rech" placeholder="Chercher un chasseur ou une commune…" value="${e(A.q || '')}" oninput="V2.ADM.q=this.value;clearTimeout(V2._admT);V2._admT=setTimeout(()=>{V2.admDessin();const i=document.querySelector('.adm-rech');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)">
      <div class="adm-pt">${l.length} chasseur${l.length > 1 ? 's' : ''}</div>` + l.slice(0, 300).map(h => `<div class="adm-ch"><span class="adm-pt-${h.vu > sem ? 'v' : h.vu > mois ? 'o' : 'g'}"></span><div class="adm-ch-t"><b>${e(h.n || '—')}</b>${/chef/i.test(h.r) ? ' <span class="adm-chef">chef</span>' : ''}<small>${e(nomEq(h.q))} · ${e(V2.admQuand(h.vu))}</small></div><button type="button" class="adm-lien" onclick="V2.admFermer();V2.adminGoRoot('${e(h.q.root)}')">Équipe ›</button></div>`).join(''); }
  else { const l = eqs.flatMap(q => (q.journal || []).map(j => ({ ...j, q }))).sort((a, b) => b.t - a.t);
    corps = l.length ? l.slice(0, 120).map(j => `<div class="adm-err"><div><b>${e(V2.admQuand(j.t))}</b> · ${e(nomEq(j.q))} · v${e(j.v)} · ${e(j.a)} · ${e(j.r)}${j.e ? ' · onglet ' + e(j.e) : ''}</div><code>${e(j.m)}</code></div>`).join('') : '<div class="adm-vide">✓ Aucune erreur signalée par les téléphones.</div>'; }
  o.innerHTML = `<div class="adm-tete"><b>🛡️ Administration</b><span>${d ? (d.partiel || A.charge ? 'Lecture… ' + d.equipes.length + '/' + d.total : 'Mis à jour ' + e(V2.admQuand(d.at))) : ''}</span><button type="button" onclick="V2.admCharger()" aria-label="Actualiser">↻</button><button type="button" onclick="V2.admFermer()" aria-label="Fermer">✕</button></div>
    <div class="adm-ong">${ong}</div><div class="adm-corps">${corps}</div>
    <div class="adm-pied"><button type="button" onclick="V2.admFermer();V2.adminOpen()">Demandes et communes</button><button type="button" onclick="V2.admFermer();V2.iaOuvrir()">✨ Assistant</button></div>`; };
V2.admJauge = (n, max, t) => { const p = Math.min(100, Math.round(100 * (n || 0) / (max || 1))); return `<div class="adm-ja"><div><b>${n || 0}</b> / ${max} ${t}</div><i><em style="width:${p}%;background:${p > 85 ? '#b91c1c' : p > 60 ? '#c2410c' : '#15803d'}"></em></i></div>`; };
/* le bouton « Tableau de bord » dans la fenêtre d'administration, et la pastille Admin ouvre directement le tableau de bord */
(() => { const o0 = V2.adminOpen; V2.adminOpen = async function () { const r = await o0.apply(this, arguments); try { const l = document.getElementById('adm-list'); if (V2.adminOn && l && !document.getElementById('adm-tdb-btn')) l.insertAdjacentHTML('beforebegin', '<button type="button" id="adm-tdb-btn" class="btn w-full py-3 mb-2" onclick="V2.admOuvrir()">📊 Tableau de bord</button>'); } catch (e) {} return r; }; })();
(() => { const p0 = V2.adminPill; V2.adminPill = () => { p0(); const b = document.getElementById('admin-pill'); if (b) b.onclick = () => V2.admOuvrir(); }; })();

// ===== v470 : administration — versions installées, annonce aux chefs, aide aux comptes (serveur v306) =====
/* chaque téléphone connecté dit une fois par jour sa version (rien de personnel : numéro de version, type de téléphone) */
V2.pingVersion = async () => { try { if (V2.adminOn || !navigator.onLine) return; const m = V2.mes(); if (!m || !m.s || !loggedHunterId) return; const j = new Date().toISOString().slice(0, 10), k = 'cdo_ping';
  if (localStorage.getItem(k) === j + '|' + APP_BUILD_VERSION) return; const r = await V2.wcall('/ping', { s: m.s, v: String(APP_BUILD_VERSION).split('.').pop(), root: ROOT_NAME, hid: String(loggedHunterId), a: V2.jrAppareil() });
  if (r && r.ok) localStorage.setItem(k, j + '|' + APP_BUILD_VERSION); } catch (e) {} };
setTimeout(V2.pingVersion, 15000); setInterval(V2.pingVersion, 3 * 3600000);
/* tableau de bord : on lit aussi les versions */
(() => { const c0 = V2.admCharger; V2.admCharger = async () => { await c0(); try { const x = await V2.adminCall('/admin/versions', { s: V2.adminSess() }); if (x && x.ok && V2.ADM.d) { V2.ADM.d.versions = x.versions; V2.admDessin(); } } catch (e) {} }; })();
V2.admVersionDe = h => { const l = ((V2.ADM.d || {}).versions || []).filter(x => x.root === h.q.root && String(x.hid) === String(h.id)).sort((a, b) => b.t - a.t); return l[0] || null; };
V2.admVersionsHtml = () => { const d = V2.ADM.d; if (!d || !d.versions) return ''; const cur = String(APP_BUILD_VERSION).split('.').pop(), mois = Date.now() - 30 * 864e5, l = d.versions.filter(x => x.t > mois), c = {};
  l.forEach(x => { c[x.v] = (c[x.v] || 0) + 1; }); const a = l.filter(x => x.v === cur).length;
  return `<div class="adm-bloc"><h4>Versions installées (téléphones vus ce mois-ci)</h4>${l.length ? `<div>${a === l.length ? '✓ Tous les téléphones ont la dernière version.' : `<b>${a}</b> sur ${l.length} ont la dernière version (n° ${V2.e2(cur)}).`}</div><div class="adm-sp" style="margin-top:6px">${Object.entries(c).sort((x, y) => Number(y[0]) - Number(x[0])).map(([v, n]) => `<span${v === cur ? ' style="background:#dcfce7"' : ''}><b>${n}</b> en n° ${V2.e2(v)}</span>`).join('')}</div>` : '<div>Aucun téléphone n’a encore donné sa version (il faut la V 1.3 et le serveur v306).</div>'}</div>`; };
V2.e2 = x => V2.esc(String(x == null ? '' : x));
/* annonce + actions sur les comptes */
V2.admAnnonce = async () => { const t = (document.getElementById('adm-an-t') || {}).value || '', x = ((document.getElementById('adm-an-x') || {}).value || '').trim(), tous = ((document.getElementById('adm-an-c') || {}).value === 'tous'), o = document.getElementById('adm-an-r');
  if (!x) { if (o) o.textContent = 'Écris le message.'; return; } if (!confirm('Envoyer cette annonce en notification à ' + (tous ? 'TOUS les chasseurs' : 'tous les chefs de battue') + ' de toutes les équipes ?')) return;
  let page = 0, pages = 1, n = 0, ko = 0; if (o) o.textContent = 'Envoi…';
  while (page < pages && page < 20) { let r; try { r = await V2.adminCall('/admin/annonce', { s: V2.adminSess(), titre: t.trim(), texte: x, cible: tous ? 'tous' : 'chefs', page }); } catch (e) { r = {}; }
    if (!r.ok) { if (o) o.textContent = r.error === 'clé refusée' ? 'Il faut le serveur v306 dans Cloudflare.' : (r.error || 'Envoi impossible.'); return; } pages = r.pages || 1; n += r.envoyes || 0; ko += r.rates || 0; page++; }
  if (o) o.textContent = '✓ Annonce envoyée à ' + n + ' téléphone' + (n > 1 ? 's' : '') + (ko ? ' (' + ko + ' injoignable' + (ko > 1 ? 's' : '') + ')' : '') + '. Seuls ceux qui ont activé les notifications la reçoivent.'; };
V2.admCompte = async (root, id, action, b) => { const nom = b && b.dataset.nom || 'ce chasseur'; if (action === 'code' && !confirm('Envoyer un nouveau code à ' + nom + ' par mail ? Son ancien code ne marchera plus.')) return;
  if (b) b.disabled = true; let r; try { r = await V2.adminCall('/admin/compte', { s: V2.adminSess(), root, id, action }); } catch (e) { r = {}; } if (b) b.disabled = false;
  alert(r.ok ? r.message : (r.error === 'clé refusée' ? 'Il faut le serveur v306 dans Cloudflare.' : (r.error || 'Action impossible.'))); };
/* le dessin : onglet « Outils », versions dans la vue d'ensemble, version et boutons par chasseur */
(() => { const d0 = V2.admDessin; V2.admDessin = () => { d0(); const o = document.getElementById('adm-tdb'); if (!o) return; const A = V2.ADM, ong = o.querySelector('.adm-ong'), corps = o.querySelector('.adm-corps');
  if (ong && !ong.querySelector('[data-v="outils"]')) ong.insertAdjacentHTML('beforeend', `<button type="button" data-v="outils" class="${A.vue === 'outils' ? 'on' : ''}" onclick="V2.admVue('outils')">Outils</button>`);
  if (!corps || !A.d) return;
  if (A.vue === 'ensemble') { const s0 = corps.querySelector('.adm-bloc'); const h = V2.admVersionsHtml(); if (h) (s0 ? s0.insertAdjacentHTML('beforebegin', h) : corps.insertAdjacentHTML('beforeend', h)); }
  if (A.vue === 'chasseurs') { const eqs = A.d.equipes.filter(q => !q.erreur), ch = eqs.flatMap(q => (q.chasseurs || []).map(h => ({ ...h, q }))), qq = V2.iaNorm(A.q || '');
    const nomEq = q => V2.admNom(q.insee) + (q.equipe ? ' · ' + q.equipe : ''), l = ch.filter(h => !qq || V2.iaNorm(h.n + ' ' + nomEq(h.q)).includes(qq)).sort((a, b) => b.vu - a.vu);
    [...corps.querySelectorAll('.adm-ch')].forEach((el, i) => { const h = l[i]; if (!h) return; const v = V2.admVersionDe(h), cur = String(APP_BUILD_VERSION).split('.').pop();
      const sm = el.querySelector('.adm-ch-t small'); if (sm && v) sm.insertAdjacentHTML('beforeend', ` · <span class="${v.v === cur ? '' : 'adm-or'}">n° ${V2.e2(v.v)}${v.a ? ' · ' + V2.e2(v.a) : ''}</span>`);
      el.classList.add('adm-ch2'); el.insertAdjacentHTML('beforeend', `<div class="adm-ch-act"><button type="button" class="adm-lien" data-nom="${V2.e2(h.n)}" onclick="V2.admCompte('${V2.e2(h.q.root)}','${V2.e2(h.id)}','debloquer',this)">Débloquer</button><button type="button" class="adm-lien" data-nom="${V2.e2(h.n)}" onclick="V2.admCompte('${V2.e2(h.q.root)}','${V2.e2(h.id)}','code',this)">Nouveau code</button></div>`); }); }
  if (A.vue === 'outils') corps.innerHTML = `<div class="adm-bloc"><h4>Annonce</h4><div class="adm-pt" style="margin-bottom:6px">Une notification sur les téléphones de toutes les équipes (ceux qui ont activé les notifications).</div>
      <select id="adm-an-c" class="in"><option value="chefs">À tous les chefs de battue</option><option value="tous">À tous les chasseurs</option></select>
      <input id="adm-an-t" class="in" style="margin-top:6px" maxlength="60" placeholder="Titre (ex. Mise à jour de l’appli)">
      <textarea id="adm-an-x" class="in" style="margin-top:6px" rows="4" maxlength="400" placeholder="Ton message…"></textarea>
      <button type="button" class="adm-go" onclick="V2.admAnnonce()">Envoyer l’annonce</button><div id="adm-an-r" class="adm-pt"></div></div>
    <div class="adm-bloc"><h4>Aide aux comptes</h4><div>Dans l’onglet <b>Chasseurs</b>, chaque chasseur a deux boutons :</div><div class="adm-pt">• <b>Débloquer</b> : après trop d’essais de code, il peut réessayer tout de suite.<br>• <b>Nouveau code</b> : un nouveau code part sur son adresse mail enregistrée.</div></div>`;
}; })();
/* v470 : les derniers émojis de l'interface deviennent aussi des icônes au trait (Lucide, licence ISC) */
Object.assign(V2.EMI, {
  '❓': '<circle cx="12" cy="12" r="10" /> <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /> <path d="M12 17h.01" />',
  '⬇': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /> <polyline points="7 10 12 15 17 10" /> <line x1="12" x2="12" y1="15" y2="3" />',
  '🆕': '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" /> <line x1="12" x2="12" y1="8" y2="16" /> <line x1="8" x2="16" y1="12" y2="12" />',
  '🌬': '<path d="M12.8 19.6A2 2 0 1 0 14 16H2" /> <path d="M17.5 8a2.5 2.5 0 1 1 2 4H2" /> <path d="M9.8 4.4A2 2 0 1 1 11 8H2" />',
  '🔕': '<path d="M10.268 21a2 2 0 0 0 3.464 0" /> <path d="M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742" /> <path d="m2 2 20 20" /> <path d="M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05" />',
  '🟢': '<circle cx="12" cy="12" r="10" /> <circle cx="12" cy="12" r="4" fill="currentColor" />'
});
V2._emRe = new RegExp('(' + Object.keys(V2.EMI).concat(Object.keys(V2.EMI_ANI)).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'g');
V2.emDecor(document.body);

// ===== v471 : une équipe peut chasser sur plusieurs communes (serveur v307) =====
V2.terrSup = () => [...new Set((Array.isArray(s.communesSup) ? s.communesSup : []).map(String).filter(i => i !== ACTIVE_INSEE && COMMUNES_66.some(c => c[0] === i)))].slice(0, 8);
V2.terrNoms = () => [V2.communeName(ACTIVE_INSEE)].concat(V2.terrSup().map(V2.communeName));
/* contours des autres communes sur la carte (2D, repris en 3D), et la carte peut aller sur tout le territoire */
V2._terrLG = null; V2._terrGeo = {};
V2.terrGeo = async insee => { if (V2._terrGeo[insee]) return V2._terrGeo[insee];
  try { const c = JSON.parse(localStorage.getItem('cdo_contour_' + insee) || 'null'); if (c && c.length) return (V2._terrGeo[insee] = c); } catch (e) {}
  const cc = COMMUNES_66.find(c => c[0] === insee); if (!cc) return null; const f = await resolveCommuneBoundaryGeoJson(_communeLabel(cc)).catch(() => null), rings = extractLatLngRings(f && f.geometry);
  if (rings && rings.length) { V2._terrGeo[insee] = rings; try { localStorage.setItem('cdo_contour_' + insee, JSON.stringify(rings)); } catch (e) {} } return V2._terrGeo[insee] || null; };
V2.terrDessin = async fit => { try { if (typeof map === 'undefined' || !map) return; const l = V2.terrSup(); if (!V2._terrLG) V2._terrLG = L.layerGroup().addTo(map); V2._terrLG.clearLayers();
  if (!l.length) { V2._terrSig = ''; return; } const sig = l.join(','); let bnds = null;
  for (const i of l) { const r = await V2.terrGeo(i); if (!r) continue; const p = L.polygon(r, { color: '#dc2626', weight: 3, opacity: 0.85, dashArray: '8 6', fillColor: '#dc2626', fillOpacity: 0.04, interactive: false }).addTo(V2._terrLG); bnds = bnds ? bnds.extend(p.getBounds()) : L.latLngBounds(p.getBounds().getSouthWest(), p.getBounds().getNorthEast()); }
  if (!bnds) return; try { const m = (typeof officialMossetLayer !== 'undefined' && officialMossetLayer) ? officialMossetLayer.getBounds() : (Array.isArray(s.mossetPts) && s.mossetPts.length > 2 ? L.latLngBounds(s.mossetPts) : null); if (m && m.isValid()) bnds.extend(m); } catch (e) {}
  map.setMaxBounds(bnds.pad(0.1)); if (fit || V2._terrSig !== sig) { map.invalidateSize(); map.fitBounds(bnds, { padding: [20, 20] }); } V2._terrSig = sig; try { V2.e3 && V2.e3.on && V2.e3draw(true); } catch (e) {} } catch (e) {} };
(() => { const l0 = loadOfficialMossetBoundary; loadOfficialMossetBoundary = async function (zoomToFit) { const r = await l0.apply(this, arguments); await V2.terrDessin(!!zoomToFit); return r; }; })();
setInterval(() => { const sig = V2.terrSup().join(','); if (sig !== (V2._terrSig || '') && typeof map !== 'undefined' && map) V2.terrDessin(false); }, 4000);
/* météo : la zone de la battue du jour, quand l'équipe a plusieurs communes */
V2.meteoZone = d => { try { if (!V2.terrSup().length) return null; const sd = getSessionData(d || D, SESS) || {}, z = (s.zones || []).find(x => x && String(x.id) === String(sd.zoneId || '')); if (!z || !Array.isArray(z.pts) || z.pts.length < 3) return null;
  const P = z.pts.map(q => Array.isArray(q) ? q : [q.lat, q.lng]), la = P.reduce((a, q) => a + Number(q[0]), 0) / P.length, ln = P.reduce((a, q) => a + Number(q[1]), 0) / P.length; return Number.isFinite(la) && Number.isFinite(ln) ? { id: String(z.id), nom: z.nom, lat: +la.toFixed(4), lng: +ln.toFixed(4) } : null; } catch (e) { return null; } };
(() => { const c0 = V2.meteoCharger; V2.meteoCharger = async () => { const zp = V2.meteoZone(D); if (!zp) return c0(); const o = [s.weatherLat, s.weatherLng, s.weatherElevation]; s.weatherLat = zp.lat; s.weatherLng = zp.lng; delete s.weatherElevation; try { return await c0(); } finally { s.weatherLat = o[0]; s.weatherLng = o[1]; if (o[2] != null) s.weatherElevation = o[2]; } }; })();
/* « Mon équipe » : les communes du territoire (le chef les ajoute ou les retire) */
V2.terrMaj = async l => { if (!isChiefAuthenticated() && !V2.adminOn) return; s.communesSup = [...new Set(l)].filter(i => i !== ACTIVE_INSEE).slice(0, 8);
  saveState({ immediate: true }); try { pushSharedChiefSliceNow(['communesSup']); } catch (e) {} renderAll(); V2.terrDessin(true);
  const m = V2.mes(); try { await V2.wcall('/equipe-communes', V2.adminOn ? { admin: V2.adminSess(), root: ROOT_NAME, communes: s.communesSup } : { s: m && m.s, root: ROOT_NAME, communes: s.communesSup }); } catch (e) {} };
V2.terrAjout = v => { if (!v) return; V2.terrMaj(V2.terrSup().concat([v])); V2.toast && V2.toast('✓ ' + V2.communeName(v) + ' ajoutée au territoire'); };
V2.terrRetire = v => { if (!confirm('Retirer ' + V2.communeName(v) + ' du territoire de l’équipe ?')) return; V2.terrMaj(V2.terrSup().filter(x => x !== v)); };
V2.terrHtml = () => { const l = V2.terrSup(), chef = isChiefAuthenticated() || V2.adminOn;
  if (!chef && !l.length) return '';
  return `<div class="terr-b"><div class="terr-t">Communes où chasse l’équipe</div><div class="terr-l"><span class="terr-c terr-p">${V2.esc(V2.communeName(ACTIVE_INSEE))}</span>${l.map(i => `<span class="terr-c">${V2.esc(V2.communeName(i))}${chef ? `<button type="button" aria-label="Retirer ${V2.esc(V2.communeName(i))}" onclick="V2.terrRetire('${i}')">✕</button>` : ''}</span>`).join('')}</div>
    ${chef ? `<select class="in text-xs" onchange="V2.terrAjout(this.value);this.value=''"><option value="">＋ Ajouter une commune…</option>${COMMUNES_66.filter(c => c[0] !== ACTIVE_INSEE && !l.includes(c[0])).map(c => `<option value="${c[0]}">${V2.esc(c[1])}</option>`).join('')}</select><div class="terr-a">Les contours s’affichent sur la carte, l’équipe apparaît aussi dans ces communes pour les nouveaux chasseurs, et la météo suit la zone de la battue.</div>` : ''}</div>`; };
(() => { const t0 = V2.teamCard; V2.teamCard = () => { const h = t0(); if (!h) return h; const b = '<button type="button" onclick="V2.teamsOpen()"'; return h.includes(b) ? h.replace(b, V2.terrHtml() + b) : h; }; })();
/* inscription : les équipes d'autres communes qui chassent aussi ici */
(() => { const f0 = V2.teamsFetch; V2.teamsFetch = async insee => { const j = await V2.wcall('/equipes', { insee }); if (!j.ok || !Array.isArray(j.equipes)) return f0(insee);
  const c = V2.eqCache(); c[insee] = j.equipes.filter(x => x && /^e\d{1,2}$/.test(x.e)).map(x => ({ e: x.e, nom: String(x.nom || '').slice(0, 40), insee: x.aussi && /^66\d{3}$/.test(String(x.insee)) ? String(x.insee) : undefined })); try { localStorage.setItem(V2.EQC_KEY, JSON.stringify(c)); } catch (e) {} return c[insee]; }; })();
(() => { const p0 = V2.teamSelPaint; V2.teamSelPaint = () => { const all = V2.eqCache()[ACTIVE_INSEE] || [], ailleurs = all.filter(x => x.insee && x.insee !== ACTIVE_INSEE);
  if (ailleurs.length) { const c = V2.eqCache(); c[ACTIVE_INSEE] = all.filter(x => !x.insee || x.insee === ACTIVE_INSEE); try { localStorage.setItem(V2.EQC_KEY, JSON.stringify(c)); } catch (e) {} p0(); c[ACTIVE_INSEE] = all; try { localStorage.setItem(V2.EQC_KEY, JSON.stringify(c)); } catch (e) {} } else p0();
  const opt = ailleurs.map(x => `<option value="${x.insee}:${x.e}">${V2.esc((x.nom || 'Équipe') + ' · ' + V2.communeName(x.insee) + ' (chasse aussi ici)')}</option>`).join(''); if (!opt) return;
  ['login-team-sel', 'reg-team-sel'].forEach(id => { const el = $(id); if (!el) return; const nw = el.querySelector('option[value="__new__"]'); const g = document.createElement('optgroup'); g.label = 'Équipes voisines qui chassent ici'; g.innerHTML = opt; if (nw) el.insertBefore(g, nw); else el.appendChild(g); }); }; })();
(() => { const k0 = V2.teamPick; V2.teamPick = (v, tab) => { const m = /^(66\d{3}):(e\d{1,2})$/.exec(String(v || '')); if (m) return V2.teamSwitchTo(m[1], m[2], tab); return k0(v, tab); }; })();
/* admin : les communes de chaque équipe */
(() => { const n0 = V2.admNom; V2.admNom = i => n0(i); const d0 = V2.admDessin; V2.admDessin = () => { d0(); const A = V2.ADM; if (!A.d || A.vue !== 'equipes') return; const eqs = A.d.equipes.filter(q => !q.erreur).slice().sort((a, b) => b.dernier - a.dernier);
  [...document.querySelectorAll('#adm-tdb .adm-eq')].forEach((el, i) => { const q = eqs[i]; if (q && q.aussi && q.aussi.length) { const h = el.querySelector('.adm-eq-h b'); if (h) h.insertAdjacentHTML('afterend', `<span class="adm-eq-l" style="margin:0 0 0 4px">+ ${V2.esc(q.aussi.map(V2.admNom).join(', '))}</span>`); } }); }; })();

// ===== v472 : altitude de chaque poste (relevée toute seule par le téléphone du chef, relief à ~90 m) =====
V2.altTxt = p => { const a = p && p.alt != null ? Number(p.alt) : NaN; return Number.isFinite(a) ? ' · ' + Math.round(a).toLocaleString('fr-FR') + ' m' : ''; };
V2.altCle = p => Number(p.lat).toFixed(5) + ',' + Number(p.lng).toFixed(5);
V2._altPause = 0;
V2.altRemplir = async () => { try {
  if (!isChiefAuthenticated() || !navigator.onLine || Date.now() < V2._altPause || V2._altEnCours) return;
  const l = (s.postes || []).filter(p => p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && (p.alt == null || p._altK !== V2.altCle(p))).slice(0, 80); if (!l.length) return;
  V2._altEnCours = true; const r = await fetch('https://api.open-meteo.com/v1/elevation?latitude=' + l.map(p => Number(p.lat).toFixed(5)).join(',') + '&longitude=' + l.map(p => Number(p.lng).toFixed(5)).join(','));
  if (!r.ok) throw 0; const e = (await r.json()).elevation || []; let n = 0;
  l.forEach((p, i) => { const a = Math.round(Number(e[i])); if (Number.isFinite(a)) { p.alt = a; p._altK = V2.altCle(p); n++; } });
  if (n) { saveState({ immediate: true }); try { pushSharedChiefSliceNow(['postes']); } catch (x) {} try { renderAll(); } catch (x) {} }
} catch (e) { V2._altPause = Date.now() + 60000; } finally { V2._altEnCours = false; } };
setTimeout(V2.altRemplir, 6000); setInterval(V2.altRemplir, 8000);

// ===== v473 : écran « Battue en cours » (espace chasseur) — gros boutons, l'essentiel du poste ; « Revenir à l'appli » ramène à l'écran normal =====
V2.vibre = () => { try { if (navigator.vibrate) { navigator.vibrate(12); return; } let l = document.getElementById('cdo-haptic'); if (!l) { l = document.createElement('label'); l.id = 'cdo-haptic'; l.style.cssText = 'position:fixed;left:-99px;top:-99px;opacity:0;pointer-events:none'; l.innerHTML = '<input type="checkbox" switch>'; document.body.appendChild(l); } l.click(); } catch (e) {} }; /* iPhone (iOS 18) : petit retour au toucher par l'interrupteur système */
V2.bcInfos = () => { const me = getCurrentHunter(); if (!me) return null; const sd = getSessionData(D, SESS) || {}, p = typeof getMyTodayPost === 'function' ? getMyTodayPost(me.id, sd) : null, z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || ''));
  const trq = (sd.trackers || []).some(t => String(t.hunterId) === String(me.id)), ack = typeof getSafetyAckState === 'function' ? getSafetyAckState(D, SESS, me.id) : null, place = V2.myPlace ? V2.myPlace() : null;
  const t = p && p.ligneId && V2.lgTrouve ? V2.lgTrouve(p.ligneId) : null, cl = t && V2.lgChefDe ? V2.lgChefDe(t.l.id) : null;
  const al = (s.hunterAlerts || []).filter(a => a && a.date === D && a.ts && Date.now() - a.ts < 6 * 3600e3).sort((a, b) => b.ts - a.ts)[0] || null;
  const chefNom = sd.chefBattue || '', chefH = (s.hunters || []).find(h => h && (hn(h) === chefNom || /chef/i.test(h.role || '')) && h.telephone);
  const w = V2.meteoDerniere ? V2.meteoDerniere() : null;
  return { me, sd, p, z, trq, ack, place, ligne: t ? t.l.nom : '', chefLigne: cl ? hn(cl) : '', al, chefTel: chefH ? String(chefH.telephone).replace(/[^\d+]/g, '') : '', chefNom: chefNom || (chefH ? hn(chefH) : ''), w: w && w.current };
};
V2.bcOuvrir = () => { V2.vibre(); let o = document.getElementById('bc'); if (!o) { o = document.createElement('div'); o.id = 'bc'; document.body.appendChild(o); } V2._bcOn = true; V2.bcDessin(); requestAnimationFrame(() => o.classList.add('on')); };
V2.bcFermer = () => { V2._bcOn = false; V2._bcVu = D + SESS; const o = document.getElementById('bc'); if (o) { o.classList.remove('on'); setTimeout(() => o.remove(), 260); } };
V2.bcDessin = () => { const o = document.getElementById('bc'); if (!o) return; const I = V2.bcInfos(); if (!I) { V2.bcFermer(); return; } const e = V2.esc, w = I.w;
  const al = I.al, alCol = al ? (al.level === 'stop' ? '#b91c1c' : al.level === 'fin' ? '#15803d' : '#c2410c') : '';
  const fl = w && w.wind_direction_10m != null ? `<svg viewBox="0 0 24 24" class="bc-fl" style="transform:rotate(${(Number(w.wind_direction_10m) + 180) % 360}deg)"><path d="M12 3v18M12 21l-6-6M12 21l6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>` : '';
  const h = `<div class="bc-in">
    <div class="bc-top"><span class="bc-live">● Battue en cours</span><span class="bc-ses">${e(sessLabel(SESS))}${I.z ? ' · ' + e(I.z.nom) : ''}</span></div>
    ${al ? `<div class="bc-al" style="background:${alCol}"><b>${e(al.title || 'Message du chef')}</b><span>${e(al.sentAt || '')}</span></div>` : ''}
    <div class="bc-poste">${I.p ? `<div class="bc-k">Ton poste</div><div class="bc-num">${e(I.p.numero)}</div><div class="bc-det">${[I.p.nom ? e(I.p.nom) : '', V2.altTxt(I.p).replace(/^ · /, '') ? '⛰ ' + e(V2.altTxt(I.p).replace(/^ · /, '')) : '', I.ligne ? e(I.ligne) + (I.chefLigne ? ' · chef de ligne : ' + e(I.chefLigne) : '') : ''].filter(Boolean).join('<br>')}</div>` : I.trq ? `<div class="bc-k">Aujourd’hui</div><div class="bc-num bc-num-t">Traqueur</div>` : `<div class="bc-k">Ton poste</div><div class="bc-num bc-num-t">Pas encore attribué</div>`}
      ${I.p ? `<button type="button" class="bc-place ${I.place && I.place.on ? 'on' : ''}" onclick="V2.vibre();V2.setPlace(${I.place && I.place.on ? 'false' : 'true'}).then(()=>V2.bcDessin())">${I.place && I.place.on ? '✓ En place depuis ' + e(I.place.at || '') : '📍 Je suis en place'}</button>` : ''}</div>
    <div class="bc-vent">${w ? `${fl}<div><b>${Math.round(w.wind_speed_10m)} km/h</b> · vent de ${e(windDegToDir(w.wind_direction_10m))}${w.wind_gusts_10m != null ? '<br><small>rafales ' + Math.round(w.wind_gusts_10m) + ' km/h · ton odeur part dans le sens de la flèche</small>' : ''}</div>` : '<div><small>Vent : ouvre la météo une fois avec du réseau</small></div>'}</div>
    <div class="bc-gr">
      <button type="button" class="bc-b bc-tir" onclick="V2.vibre();openHunterKillDeclaration()">🎯<span>Déclarer un tir</span></button>
      <button type="button" class="bc-b" onclick="V2.vibre();V2.bsOpen&&V2.bsOpen()">🧭<span>Boussole</span></button>
      <button type="button" class="bc-b" onclick="V2.vibre();V2.bcFermer();[...document.querySelectorAll('#nav .nvb')].find(b=>b.title==='Carte')?.click()">🗺<span>Carte</span></button>
      <button type="button" class="bc-b ${I.ack ? '' : 'bc-warn'}" onclick="V2.vibre();signSafetyFromHunterApp()">📋<span>${I.ack ? 'Consignes ✓' : 'Signer les consignes'}</span></button>
      ${I.chefTel ? `<a class="bc-b bc-tel" href="tel:${e(I.chefTel)}" onclick="V2.vibre()">📞<span>Appeler le chef${I.chefNom ? '<small>' + e(I.chefNom) + '</small>' : ''}</span></a>` : ''}
      <button type="button" class="bc-b${I.chefTel ? ' bc-l2' : ''}" onclick="V2.vibre();V2.iaOuvrir(true)">✨<span>Parler à l’assistant</span></button>
    </div>
    <button type="button" class="bc-ret" onclick="V2.vibre();V2.bcFermer()">← Revenir à l’application</button></div>`;
  if (o._h !== h) { o.innerHTML = h; o._h = h; } };
setInterval(() => { try { if (V2._bcOn && document.getElementById('bc')) V2.bcDessin(); } catch (e) {} }, 5000);
/* sur l'accueil du chasseur, pendant une battue : le gros bouton pour passer en mode battue */
V2.bcBouton = () => { try { if (isChiefAuthenticated() || !getCurrentHunter() || !V2.chasseEnCours()) return ''; return `<button type="button" class="bc-entree" onclick="V2.bcOuvrir()"><span class="bc-pt"></span><b>Mode battue</b><small>Ton poste, le vent, déclarer un tir — en gros</small><i>›</i></button>`; } catch (e) { return ''; } };
setInterval(() => { try { const acc = document.getElementById('v-accueil'); if (!acc || acc.classList.contains('hidden')) return; const h = V2.bcBouton(), cur = document.getElementById('bc-entree-w'); if (!h) { if (cur) cur.remove(); return; }
  if (!cur) { const ref = acc.querySelector('.ac-wrap'); if (!ref) return; const d = document.createElement('div'); d.id = 'bc-entree-w'; d.innerHTML = h; ref.parentNode.insertBefore(d, ref); } } catch (e) {} }, 1500);

// ===== v473 : écrans vides plus parlants (une icône, le texte, et le bouton pour commencer quand c'est utile) =====
V2.VIDE_RE = /^(Aucun|Aucune|Pas encore de |Rien (ici|pour))/;
V2.videIco = t => { const n = V2.iaNorm(t); return /prelev|tir|sanglier|tableau/.test(n) ? 'images/animaux/sanglier.webp' : /poste/.test(n) ? 'images/icones/essentiel.webp' : /zone|carte/.test(n) ? 'images/icones/zones.webp' : /chasseur|membre|invite|participant|compte|equipe/.test(n) ? 'images/icones/equipe.webp' : /bague|plan/.test(n) ? 'images/icones/plan.webp' : /battue|seance|sortie/.test(n) ? 'images/icones/historique.webp' : /message|commentaire|photo|lien/.test(n) ? 'images/icones/carnet.webp' : 'images/icones/essentiel.webp'; };
V2.videAction = t => { const n = V2.iaNorm(t), chef = isChiefAuthenticated();
  if (/prelevement (aujourd hui|declare)/.test(n) && !chef && V2.chasseEnCours && V2.chasseEnCours()) return ['Déclarer un tir', 'openHunterKillDeclaration()'];
  if (chef && /prelevement (enregistre pour le moment|pour cette seance)|aucun pour cette seance/.test(n)) return ['Ajouter un prélèvement', 'openKillModal()'];
  return null; };
V2.videDecor = root => { try { if (!root) return; const l = []; root.querySelectorAll('div,p,li,td,span').forEach(el => { if (el.dataset.vide || el.closest('.vide2,select,button,.adm-tdb,#ia-feuille,#bc,.leaflet-container,#v2-alert')) return; if (el.children.length > 2) return;
    const t = (el.textContent || '').trim(); if (t.length < 8 || t.length > 150 || !V2.VIDE_RE.test(t)) return; if (el.offsetWidth < 220) return; if ([...el.querySelectorAll('*')].some(c => V2.VIDE_RE.test((c.textContent || '').trim()))) return; l.push([el, t]); });
  l.forEach(([el, t]) => { el.dataset.vide = '1'; const a = V2.videAction(t); el.classList.add('vide2'); el.innerHTML = `<img src="${V2.videIco(t)}" alt="" class="vide2-ic"><span class="vide2-t">${el.innerHTML}</span>${a ? `<button type="button" class="vide2-b" onclick="${a[1]}">${V2.esc(a[0])}</button>` : ''}`; }); } catch (e) {} };
V2._videT = 0; new MutationObserver(() => { if (V2._videT) return; V2._videT = requestAnimationFrame(() => { V2._videT = 0; const m = document.querySelector('main>section:not(.hidden)'); V2.videDecor(m); V2.videDecor(document.getElementById('modal')); V2.videDecor(document.getElementById('v2-ap')); }); }).observe(document.body, { childList: true, subtree: true });

// ===== v473 : transitions plus douces et petit retour au toucher sur les actions importantes =====
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.btn:not(.btn-soft),.lg-big,.ac-tir2,.ac-chip,.adm-go,.vide2-b,[data-vibre]'); if (b && !b.disabled) V2.vibre(); }, true);
(() => { const s0 = selectHomeRubrique; selectHomeRubrique = function () { const r = s0.apply(this, arguments); try { const c = document.getElementById('home-rubrique-content') || document.querySelector('#v-accueil .home-rubrique-body'); if (c) { c.classList.remove('tab-in'); void c.offsetWidth; c.classList.add('tab-in'); } } catch (e) {} return r; }; })();
(() => { const t0 = ChiefConsole.setTab; ChiefConsole.setTab = function () { const r = t0.apply(this, arguments); try { const c = document.getElementById('v-chef'); if (c) { c.classList.remove('tab-in'); void c.offsetWidth; c.classList.add('tab-in'); } } catch (e) {} return r; }; })();

// ===== v474 : ESPACE PROMENEUR (sans compte) — les chemins de randonnée et les battues du jour des équipes qui l'ont choisi (serveur v308) =====
/* côté chef : « Prévenir les promeneurs » (éteint au départ) */
V2.promEquipe = async on => { if (!isChiefAuthenticated() && !V2.adminOn) return; s.promeneurs = !!on; saveState({ immediate: true }); try { pushSharedChiefSliceNow(['promeneurs']); } catch (e) {} renderAll();
  const m = V2.mes(); let r = null; try { r = await V2.wcall('/equipe-public', V2.adminOn ? { admin: V2.adminSess(), root: ROOT_NAME, on: !!on } : { s: m && m.s, root: ROOT_NAME, on: !!on }); } catch (e) {}
  V2.toast && V2.toast(r && r.ok ? (on ? '✓ Les promeneurs verront vos zones de battue du jour' : 'Les promeneurs ne voient plus vos battues') : 'Réglage gardé, envoi au serveur dès le réseau'); };
V2.promHtml = () => { const chef = isChiefAuthenticated() || V2.adminOn; if (!chef) return ''; const on = !!s.promeneurs;
  return `<div class="terr-b"><label class="prom-sw"><input type="checkbox" ${on ? 'checked' : ''} onchange="V2.promEquipe(this.checked)"><span><b>🥾 Prévenir les promeneurs</b><small>Le jour d’une battue, l’espace promeneur montre la zone et les horaires (jamais les postes, les chasseurs ni les prélèvements).</small></span></label></div>`; };
(() => { const t0 = V2.teamCard; V2.teamCard = () => { const h = t0(); if (!h) return h; const b = '<button type="button" onclick="V2.teamsOpen()"'; return h.includes(b) ? h.replace(b, V2.promHtml() + b) : h; }; })();
/* l'écran de connexion : deux portes */
V2.modeKey = 'cdo_mode';
setInterval(() => { try { const ls = document.getElementById('login-screen'); if (!ls || ls.classList.contains('hidden')) return; const card = ls.querySelector('.max-w-sm'); if (!card || document.getElementById('cdo-portes')) return;
  const d = document.createElement('div'); d.id = 'cdo-portes'; d.className = 'cdo-portes'; d.innerHTML = '<button type="button" class="on">🎯 Chasseur</button><button type="button" onclick="V2.promOuvrir()">🥾 Promeneur</button>';
  const tete = card.firstElementChild; tete.after(d); } catch (e) {} }, 700);
/* l'espace promeneur */
V2.PROM = { map: null, zl: null, ins: '', data: null, at: 0, rando: null, sel: null };
V2.promOuvrir = () => { try { localStorage.setItem(V2.modeKey, 'promeneur'); } catch (e) {} let o = document.getElementById('prom'); if (!o) { o = document.createElement('div'); o.id = 'prom'; document.body.appendChild(o); }
  const P = V2.PROM; P.ins = P.ins || localStorage.getItem('cdo_prom_ins') || '';
  o.innerHTML = `<div class="prom-tete"><img src="assets/logo-carnet.jpg" alt=""><div><b>Carnet d’Or · Promeneur</b><small>Où chasse-t-on aujourd’hui ?</small></div><button type="button" class="prom-ch" onclick="V2.promFermer()">Je suis chasseur ›</button></div>
    <div class="prom-barre"><select id="prom-com" class="in" onchange="V2.promCommune(this.value)"><option value="">Choisis une commune…</option>${COMMUNES_66.map(c => `<option value="${c[0]}"${c[0] === P.ins ? ' selected' : ''}>${V2.esc(c[1])}</option>`).join('')}</select><button type="button" class="prom-gps" onclick="V2.promGps()">📍 Autour de moi</button></div>
    <div id="prom-etat" class="prom-etat">Lecture des battues du jour…</div>
    <div class="prom-carte"><div id="prom-map"></div><div class="prom-leg"><span><i style="background:#dc2626"></i>Battue en cours</span><span><i style="background:#f59e0b"></i>Prévue aujourd’hui</span><span><i style="background:#2563eb"></i>Sentiers balisés</span></div></div>
    <div id="prom-sentier" class="prom-sent">Touche un sentier sur la carte pour savoir s’il passe dans une zone de battue.</div>
    <div id="prom-liste" class="prom-liste"></div>
    <div class="prom-pied">Les zones affichées sont celles des équipes qui ont choisi de prévenir les promeneurs. Une chasse peut avoir lieu ailleurs : respecte toujours les panneaux « Chasse en cours ».</div>`;
  requestAnimationFrame(() => o.classList.add('on')); setTimeout(V2.promCarte, 80); V2.promCharger(); clearInterval(P.t); P.t = setInterval(() => { if (document.getElementById('prom')) V2.promCharger(); else clearInterval(P.t); }, 5 * 60000); };
V2.promFermer = () => { try { localStorage.setItem(V2.modeKey, 'chasseur'); } catch (e) {} const o = document.getElementById('prom'); if (o) { o.classList.remove('on'); setTimeout(() => { o.remove(); try { V2.PROM.map && V2.PROM.map.remove(); } catch (e) {} V2.PROM.map = null; }, 260); } };
V2.promCarte = () => { const P = V2.PROM, el = document.getElementById('prom-map'); if (!el || typeof L === 'undefined') return; try { P.map && P.map.remove(); } catch (e) {}
  P.map = L.map(el, { zoomControl: false }).setView([42.62, 2.55], 9); L.control.zoom({ position: 'bottomright' }).addTo(P.map);
  L.tileLayer(IGN_PLAN_URL, { maxZoom: 19, maxNativeZoom: 18, attribution: '© IGN' }).addTo(P.map);
  L.tileLayer('https://tile.waymarkedtrails.org/hiking/{z}/{x}/{y}.png', { maxZoom: 18, opacity: 0.85, attribution: 'Sentiers © waymarkedtrails.org, © OpenStreetMap' }).addTo(P.map);
  P.zl = L.layerGroup().addTo(P.map); P.cl = L.layerGroup().addTo(P.map); P.rl = L.layerGroup().addTo(P.map);
  P.map.on('click', ev => V2.promSentier(ev.latlng)); V2.promDessin(); if (P.ins) V2.promCommune(P.ins, true); };
V2.promCharger = async () => { const P = V2.PROM; let r = null; try { r = await V2.wcall('/public/chasses', {}); } catch (e) {}
  if (r && r.ok) { P.data = r; P.at = Date.now(); try { localStorage.setItem('cdo_prom_data', JSON.stringify(r)); } catch (e) {} } else if (!P.data) { try { P.data = JSON.parse(localStorage.getItem('cdo_prom_data') || 'null'); } catch (e) {} }
  V2.promDessin(); };
V2.promPts = c => (c.pts || []).map(p => [Number(p[0]), Number(p[1])]);
V2.promDessin = () => { const P = V2.PROM, d = P.data, e = V2.esc, l = d && d.jour === new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }) ? (d.chasses || []) : [];
  if (P.zl) { P.zl.clearLayers(); l.filter(c => c.etat !== 'finie').forEach(c => { const col = c.etat === 'en_cours' ? '#dc2626' : '#f59e0b'; L.polygon(V2.promPts(c), { color: col, weight: 3, fillColor: col, fillOpacity: 0.22 }).bindPopup(`<b>${c.etat === 'en_cours' ? 'Battue en cours' : 'Battue prévue'}</b><br>${e(V2.communeName(c.insee))} · ${e(c.zone)}<br>${e(c.seance)}${c.debut ? ' · ' + e(c.debut) : ''}${c.fin ? ' – ' + e(c.fin) : ''}`).addTo(P.zl); }); }
  const etat = document.getElementById('prom-etat'), ici = P.ins ? l.filter(c => c.insee === P.ins || (c.aussi || []).includes(P.ins)) : l;
  if (etat) { const cours = ici.filter(c => c.etat === 'en_cours'), prev = ici.filter(c => c.etat === 'prevue'), nom = P.ins ? V2.communeName(P.ins) : 'le département';
    etat.className = 'prom-etat ' + (cours.length ? 'rouge' : prev.length ? 'orange' : 'vert');
    etat.innerHTML = !d ? 'Pas de réseau : impossible de savoir pour aujourd’hui. Respecte les panneaux sur place.' : cours.length ? `⚠ <b>Battue en cours</b> à ${e(nom)} : ${cours.map(c => e(c.zone) + (c.fin ? ' jusqu’à ' + e(c.fin) : '')).join(', ')}` : prev.length ? `⏳ <b>Battue prévue</b> aujourd’hui à ${e(nom)} : ${prev.map(c => e(c.zone) + (c.debut ? ' à partir de ' + e(c.debut) : '')).join(', ')}` : `✓ Pas de battue signalée aujourd’hui à ${e(nom)}.`; }
  const li = document.getElementById('prom-liste'); if (li) { const autres = l.filter(c => c.etat !== 'finie'); li.innerHTML = autres.length ? '<h4>Battues signalées aujourd’hui dans le département</h4>' + autres.map(c => `<button type="button" class="prom-it ${c.etat}" onclick="V2.promVoir(${l.indexOf(c)})"><b>${e(V2.communeName(c.insee))} · ${e(c.zone)}</b><small>${c.etat === 'en_cours' ? 'En cours' : 'Prévue'} · ${e(c.seance)}${c.debut ? ' · ' + e(c.debut) : ''}${c.fin ? ' – ' + e(c.fin) : ''}</small></button>`).join('') : (d ? '<div class="prom-vide">Aucune battue signalée aujourd’hui par les équipes inscrites.</div>' : ''); } };
V2.promVoir = i => { const P = V2.PROM, c = ((P.data || {}).chasses || [])[i]; if (!c || !P.map) return; P.map.fitBounds(L.latLngBounds(V2.promPts(c)), { padding: [30, 30] }); document.getElementById('prom-map').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
V2.promCommune = async (ins, garder) => { const P = V2.PROM; P.ins = ins || ''; try { localStorage.setItem('cdo_prom_ins', P.ins); } catch (e) {} V2.promDessin(); if (!P.map || !P.cl) return; P.cl.clearLayers(); if (!ins) return;
  const r = await V2.terrGeo(ins).catch(() => null); if (r && P.cl) { const p = L.polygon(r, { color: '#153b2e', weight: 2.5, dashArray: '6 5', fill: false, interactive: false }).addTo(P.cl); P.map.fitBounds(p.getBounds(), { padding: [20, 20] }); } };
V2.promGps = () => { if (!navigator.geolocation) return alert('Ton téléphone ne donne pas sa position.'); navigator.geolocation.getCurrentPosition(p => { const P = V2.PROM; if (!P.map) return; const ll = [p.coords.latitude, p.coords.longitude]; P.map.setView(ll, 14); L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).addTo(P.cl);
  const ici = ((P.data || {}).chasses || []).filter(c => c.etat !== 'finie' && V2.promDans(ll, V2.promPts(c))); const etat = document.getElementById('prom-etat'); if (etat && ici.length) { etat.className = 'prom-etat rouge'; etat.innerHTML = '⚠ <b>Tu es dans une zone de battue</b> : ' + ici.map(c => V2.esc(c.zone) + ' (' + (c.etat === 'en_cours' ? 'en cours' : 'prévue') + ')').join(', '); } }, () => alert('Position introuvable : autorise la localisation pour l’appli.'), { enableHighAccuracy: true, timeout: 12000 }); };
V2.promDans = (pt, poly) => { let x = pt[1], y = pt[0], dedans = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][1], yi = poly[i][0], xj = poly[j][1], yj = poly[j][0]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) dedans = !dedans; } return dedans; };
/* toucher un sentier : son nom (OpenStreetMap) et s'il traverse une zone de battue aujourd'hui */
V2.promSentier = async ll => { const P = V2.PROM, o = document.getElementById('prom-sentier'); if (!o) return; o.innerHTML = 'Recherche du sentier…';
  const q = `[out:json][timeout:15];relation(around:120,${ll.lat.toFixed(5)},${ll.lng.toFixed(5)})[route~"^(hiking|foot)$"];out tags geom 4;`;
  let j = null; try { j = await (await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded' } })).json(); } catch (e) {}
  if (!j || !Array.isArray(j.elements)) { o.textContent = 'Impossible de lire les sentiers (pas de réseau ?). Réessaie un peu plus tard.'; return; }
  if (!j.elements.length) { o.textContent = 'Pas de sentier balisé à cet endroit. Touche directement un trait de couleur sur la carte.'; return; }
  const zones = ((P.data || {}).chasses || []).filter(c => c.etat !== 'finie'); P.rl.clearLayers();
  o.innerHTML = j.elements.slice(0, 4).map(r => { const t = r.tags || {}, nom = [t.ref, t.name].filter(Boolean).join(' · ') || 'Sentier balisé', pts = [];
    (r.members || []).forEach(m => (m.geometry || []).forEach(g => pts.push([g.lat, g.lon]))); (r.members || []).forEach(m => { if (m.geometry && m.geometry.length > 1) L.polyline(m.geometry.map(g => [g.lat, g.lon]), { color: '#7c3aed', weight: 5, opacity: 0.8 }).addTo(P.rl); });
    const touche = zones.filter(c => { const pl = V2.promPts(c); return pts.some(p => V2.promDans(p, pl)); });
    return `<div class="prom-r ${touche.length ? 'rouge' : 'vert'}"><b>${V2.esc(nom)}</b>${t.distance ? '<small>' + V2.esc(t.distance) + ' km</small>' : ''}<div>${touche.length ? '⚠ Traverse une zone de battue aujourd’hui : ' + touche.map(c => V2.esc(c.zone) + ' (' + (c.etat === 'en_cours' ? 'en cours' : 'prévue') + (c.debut ? ', ' + V2.esc(c.debut) : '') + (c.fin ? '–' + V2.esc(c.fin) : '') + ')').join(', ') : '✓ Ne traverse aucune zone de battue signalée aujourd’hui.'}</div></div>`; }).join(''); };
/* au démarrage : si on avait choisi « Promeneur » et qu'on n'est pas connecté comme chasseur, on y retourne directement */
setTimeout(() => { try { if (localStorage.getItem(V2.modeKey) === 'promeneur' && (!loggedHunterId || forceWelcomeGate) && !V2.adminOn) V2.promOuvrir(); } catch (e) {} }, 900);

// ===== v474 (suite) : COMPTE PROMENEUR (serveur v309) — création libre, favoris, parcours GPX, sur tous ses appareils =====
V2.PSK = 'cdo_prom_sess';
V2.promSess = () => { try { return JSON.parse(localStorage.getItem(V2.PSK) || 'null'); } catch (e) { return null; } };
V2.promD = { favoris: [], parcours: [] };
(() => { const o0 = V2.promOuvrir; V2.promOuvrir = () => { const ps = V2.promSess(); if (!ps || !ps.s) return V2.promAuth('creer'); o0(); V2.promApresOuvrir(); }; })();
V2.promAuth = mode => { try { localStorage.setItem(V2.modeKey, 'promeneur'); } catch (e) {} let o = document.getElementById('prom'); if (!o) { o = document.createElement('div'); o.id = 'prom'; document.body.appendChild(o); }
  const c = mode === 'creer';
  o.innerHTML = `<div class="prom-tete"><img src="assets/logo-carnet.jpg" alt=""><div><b>Carnet d’Or · Promeneur</b><small>Randonne en sachant où l’on chasse</small></div><button type="button" class="prom-ch" onclick="V2.promFermer()">Je suis chasseur ›</button></div>
    <div class="prom-auth"><div class="cdo-portes"><button type="button" class="${c ? 'on' : ''}" onclick="V2.promAuth('creer')">Créer mon compte</button><button type="button" class="${c ? '' : 'on'}" onclick="V2.promAuth('connexion')">Se connecter</button></div>
      ${c ? '<label>Prénom</label><input id="pa-prenom" class="in" maxlength="40" autocomplete="given-name" placeholder="Ton prénom">' : ''}
      <label>Adresse mail</label><input id="pa-mail" class="in" type="email" maxlength="120" autocomplete="email" placeholder="toi@exemple.fr">
      <label>Mot de passe${c ? ' (6 caractères au moins)' : ''}</label><input id="pa-code" class="in" type="password" maxlength="60" autocomplete="${c ? 'new-password' : 'current-password'}" placeholder="••••••">
      ${c ? '<label class="pa-ok"><input id="pa-cgu" type="checkbox"> <span>J’accepte que Carnet d’Or garde mon prénom, mon adresse mail, mes communes favorites et mes parcours pour mon compte. Je peux tout supprimer quand je veux.</span></label>' : '<button type="button" class="pa-lien" onclick="V2.promOubli()">Mot de passe oublié ?</button>'}
      <button type="button" class="pa-go" onclick="V2.promValider('${c ? 'creer' : 'connexion'}')">${c ? 'Créer mon compte' : 'Me connecter'}</button><div id="pa-msg" class="pa-msg"></div>
      <div class="pa-plus"><b>Avec ton compte :</b> tes communes favorites, tes parcours (fichiers GPX) vérifiés face aux battues du jour, et tout ça sur tous tes appareils.</div></div>`;
  requestAnimationFrame(() => o.classList.add('on')); };
V2.promValider = async mode => { const v = id => ((document.getElementById(id) || {}).value || '').trim(), m = document.getElementById('pa-msg'), say = t => { if (m) m.textContent = t; };
  if (mode === 'creer' && !(document.getElementById('pa-cgu') || {}).checked) return say('Coche la case pour accepter.'); say('⏳ Un instant…');
  let r = null; try { r = await V2.wcall(mode === 'creer' ? '/prom/inscription' : '/prom/connexion', mode === 'creer' ? { prenom: v('pa-prenom'), email: v('pa-mail'), code: (document.getElementById('pa-code') || {}).value || '' } : { email: v('pa-mail'), code: (document.getElementById('pa-code') || {}).value || '' }); } catch (e) {}
  if (!r || !r.ok) return say(r && r.error ? (r.error === 'clé refusée' ? 'Les comptes promeneur arrivent bientôt (mise à jour du serveur).' : r.error.charAt(0).toUpperCase() + r.error.slice(1) + '.') : 'Pas de réseau : réessaie.');
  try { localStorage.setItem(V2.PSK, JSON.stringify({ s: r.s, prenom: r.prenom, email: r.email })); } catch (e) {} V2.vibre && V2.vibre(); V2.promOuvrir(); };
V2.promOubli = async () => { const mail = ((document.getElementById('pa-mail') || {}).value || '').trim(), m = document.getElementById('pa-msg'); if (!mail) { if (m) m.textContent = 'Écris d’abord ton adresse mail.'; return; }
  let r = null; try { r = await V2.wcall('/prom/oubli', { email: mail }); } catch (e) {} if (m) m.textContent = r && r.ok ? '✓ Si un compte existe avec cette adresse, un nouveau mot de passe vient d’y être envoyé.' : (r && r.error) || 'Pas de réseau : réessaie.'; };
/* une fois connecté : bonjour, mon compte, favoris, parcours */
V2.promApresOuvrir = async () => { const ps = V2.promSess(), o = document.getElementById('prom'); if (!ps || !o) return;
  const t = o.querySelector('.prom-tete small'); if (t) t.textContent = 'Bonjour ' + (ps.prenom || '') + ' · où chasse-t-on aujourd’hui ?';
  const ch = o.querySelector('.prom-ch'); if (ch) { ch.textContent = 'Mon compte'; ch.onclick = V2.promCompte; }
  const b = o.querySelector('.prom-barre'); if (b && !document.getElementById('prom-fav')) b.insertAdjacentHTML('afterend', '<div id="prom-fav" class="prom-fav"></div>');
  let r = null; try { r = await V2.wcall('/prom/lire', { s: ps.s }); } catch (e) {}
  if (r && r.ok) { V2.promD = { favoris: r.d.favoris || [], parcours: r.d.parcours || [] }; try { localStorage.setItem('cdo_prom_d', JSON.stringify(V2.promD)); } catch (e) {} }
  else { if (r && (r.error === 'session expirée' || r.error === 'compte supprimé')) { localStorage.removeItem(V2.PSK); return V2.promAuth('connexion'); } try { V2.promD = JSON.parse(localStorage.getItem('cdo_prom_d') || 'null') || V2.promD; } catch (e) {} }
  if (!V2.PROM.ins && V2.promD.favoris[0]) { const sel = document.getElementById('prom-com'); if (sel) sel.value = V2.promD.favoris[0]; V2.promCommune(V2.promD.favoris[0]); }
  V2.promFavDessin(); V2.promParcoursDessin(); };
V2.promSauver = async () => { const ps = V2.promSess(); try { localStorage.setItem('cdo_prom_d', JSON.stringify(V2.promD)); } catch (e) {} if (!ps) return; try { await V2.wcall('/prom/ecrire', { s: ps.s, d: V2.promD }); } catch (e) {} };
V2.promFavDessin = () => { const z = document.getElementById('prom-fav'); if (!z) return; const f = V2.promD.favoris, ins = V2.PROM.ins, d = (V2.PROM.data || {}).chasses || [];
  const etat = i => { const l = d.filter(c => (c.insee === i || (c.aussi || []).includes(i)) && c.etat !== 'finie'); return l.some(c => c.etat === 'en_cours') ? 'rouge' : l.length ? 'orange' : 'vert'; };
  z.innerHTML = f.map(i => `<button type="button" class="pf-c ${etat(i)} ${i === ins ? 'on' : ''}" onclick="document.getElementById('prom-com').value='${i}';V2.promCommune('${i}');V2.promFavDessin()">${V2.esc(V2.communeName(i))}</button>`).join('')
    + (ins ? `<button type="button" class="pf-etoile" onclick="V2.promFav('${ins}')">${f.includes(ins) ? '★ Retirer des favoris' : '☆ Ajouter aux favoris'}</button>` : ''); };
V2.promFav = i => { const f = V2.promD.favoris; V2.promD.favoris = f.includes(i) ? f.filter(x => x !== i) : f.concat([i]).slice(0, 20); V2.promFavDessin(); V2.promSauver(); V2.vibre && V2.vibre(); };
(() => { const c0 = V2.promCommune; V2.promCommune = async (...a) => { const r = await c0(...a); try { V2.promFavDessin(); } catch (e) {} return r; }; })();
(() => { const d0 = V2.promDessin; V2.promDessin = () => { d0(); try { V2.promFavDessin(); V2.promParcoursDessin(); } catch (e) {} }; })();
/* parcours GPX : importés une fois, gardés sur le compte, vérifiés face aux battues du jour */
V2.promGpx = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.gpx,application/gpx+xml,application/xml,text/xml'; i.style.display = 'none'; document.body.appendChild(i);
  i.onchange = async () => { const f = (i.files || [])[0]; i.remove(); if (!f) return; const t = await f.text(); const doc = new DOMParser().parseFromString(t, 'application/xml');
    let pts = [...doc.querySelectorAll('trkpt,rtept')].map(n => [Number(n.getAttribute('lat')), Number(n.getAttribute('lon'))]).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (pts.length < 2) return alert('Ce fichier ne contient pas de tracé lisible.'); if (pts.length > 600) { const k = pts.length / 600; pts = Array.from({ length: 600 }, (_, j) => pts[Math.floor(j * k)]); }
    const nom = ((doc.querySelector('trk>name,rte>name,metadata>name') || {}).textContent || f.name.replace(/\.gpx$/i, '')).trim().slice(0, 60);
    V2.promD.parcours = [{ id: 'g' + Date.now(), nom, pts }].concat(V2.promD.parcours).slice(0, 15); V2.promSauver(); V2.promParcoursDessin(); V2.promVoirParcours(V2.promD.parcours[0].id); };
  i.click(); };
V2.promTouche = pts => ((V2.PROM.data || {}).chasses || []).filter(c => c.etat !== 'finie' && pts.some(p => V2.promDans(p, V2.promPts(c))));
V2.promParcoursDessin = () => { const P = V2.PROM; let z = document.getElementById('prom-parc'); const s0 = document.getElementById('prom-sentier'); if (!z && s0) { s0.insertAdjacentHTML('afterend', '<div id="prom-parc" class="prom-parc"></div>'); z = document.getElementById('prom-parc'); } if (!z) return;
  const l = V2.promD.parcours || []; z.innerHTML = `<div class="pp-t"><b>Mes parcours</b><button type="button" onclick="V2.promGpx()">＋ Importer un GPX</button></div>` + (l.length ? l.map(p => { const t = V2.promTouche(p.pts); return `<div class="prom-r ${t.length ? 'rouge' : 'vert'}"><b>${V2.esc(p.nom)}</b><div>${t.length ? '⚠ Traverse une zone de battue aujourd’hui : ' + t.map(c => V2.esc(c.zone) + ' (' + (c.etat === 'en_cours' ? 'en cours' : 'prévue') + (c.debut ? ', ' + V2.esc(c.debut) : '') + (c.fin ? '–' + V2.esc(c.fin) : '') + ')').join(', ') : '✓ Aucune battue signalée sur ce parcours aujourd’hui.'}</div><div class="pp-a"><button type="button" onclick="V2.promVoirParcours('${p.id}')">Voir sur la carte</button><button type="button" onclick="V2.promSupParcours('${p.id}')">Supprimer</button></div></div>`; }).join('') : '<div class="prom-vide">Importe le fichier GPX de ta prochaine sortie (exporté de ta montre ou de ton appli de rando) : on te dit s’il passe dans une battue.</div>');
  if (P.pl) P.pl.clearLayers(); else if (P.map) P.pl = L.layerGroup().addTo(P.map); if (P.pl) l.forEach(p => L.polyline(p.pts, { color: '#7c3aed', weight: 4, opacity: 0.75, dashArray: '2 6' }).bindPopup('<b>' + V2.esc(p.nom) + '</b>').addTo(P.pl)); };
V2.promVoirParcours = id => { const P = V2.PROM, p = (V2.promD.parcours || []).find(x => x.id === id); if (!p || !P.map) return; P.map.fitBounds(L.latLngBounds(p.pts), { padding: [25, 25] }); document.getElementById('prom-map').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
V2.promSupParcours = id => { if (!confirm('Supprimer ce parcours ?')) return; V2.promD.parcours = V2.promD.parcours.filter(x => x.id !== id); V2.promSauver(); V2.promParcoursDessin(); };
/* mon compte */
V2.promCompte = () => { const ps = V2.promSess() || {}; const f = document.createElement('div'); f.className = 'lg-modal'; f.id = 'prom-cpt'; f.style.zIndex = 3700;
  f.innerHTML = `<div class="lg-sheet"><div class="ia-tt"><b>Mon compte</b><button type="button" onclick="this.closest('.lg-modal').remove()">✕</button></div><div class="pa-plus"><b>${V2.esc(ps.prenom || '')}</b><br>${V2.esc(ps.email || '')}</div>
    <label>Nouveau mot de passe</label><input id="pc-code" class="in" type="password" maxlength="60" placeholder="6 caractères au moins"><button type="button" class="lg-big" onclick="V2.promChanger()">Changer le mot de passe</button>
    <button type="button" class="lg-big" style="background:#f4efe3!important;color:#13251e!important" onclick="V2.promDeco()">Se déconnecter</button>
    <button type="button" class="pa-lien" style="color:#b91c1c" onclick="V2.promSupprimer()">Supprimer mon compte et mes données</button><div id="pc-msg" class="pa-msg"></div></div>`;
  f.onclick = e => { if (e.target === f) f.remove(); }; document.body.appendChild(f); };
V2.promChanger = async () => { const ps = V2.promSess(), c = (document.getElementById('pc-code') || {}).value || '', m = document.getElementById('pc-msg'); let r = null; try { r = await V2.wcall('/prom/changer', { s: ps && ps.s, code: c }); } catch (e) {} if (m) m.textContent = r && r.ok ? '✓ Mot de passe changé.' : (r && r.error) || 'Pas de réseau : réessaie.'; };
V2.promDeco = () => { try { localStorage.removeItem(V2.PSK); localStorage.removeItem('cdo_prom_d'); } catch (e) {} V2.promD = { favoris: [], parcours: [] }; const f = document.getElementById('prom-cpt'); if (f) f.remove(); V2.promAuth('connexion'); };
V2.promSupprimer = async () => { if (!confirm('Supprimer définitivement ton compte promeneur, tes favoris et tes parcours ?')) return; const ps = V2.promSess(); let r = null; try { r = await V2.wcall('/prom/supprimer', { s: ps && ps.s }); } catch (e) {}
  if (r && r.ok) { alert('Ton compte et tes données sont supprimés.'); V2.promDeco(); } else { const m = document.getElementById('pc-msg'); if (m) m.textContent = (r && r.error) || 'Pas de réseau : réessaie.'; } };

/* v475 : promeneur, recherche de commune au clavier et carte en grand écran */
V2.promNorm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-'’]/g, ' ').replace(/\s+/g, ' ').trim();
V2.promRech = () => { const i = document.getElementById('prom-q'), z = document.getElementById('prom-sug'); if (!i || !z) return; const q = V2.promNorm(i.value);
  if (q.length < 2) { z.innerHTML = ''; z.style.display = 'none'; return; }
  const l = COMMUNES_66.filter(c => V2.promNorm(c[1]).includes(q)).sort((a, b) => (V2.promNorm(a[1]).startsWith(q) ? 0 : 1) - (V2.promNorm(b[1]).startsWith(q) ? 0 : 1) || a[1].localeCompare(b[1], 'fr')).slice(0, 8);
  z.innerHTML = l.length ? l.map(c => `<button type="button" onclick="V2.promChoisir('${c[0]}')">${V2.esc(c[1])}</button>`).join('') : '<div class="prom-sug-vide">Aucune commune trouvée</div>'; z.style.display = 'block'; };
V2.promChoisir = ins => { const c = COMMUNES_66.find(x => x[0] === ins), i = document.getElementById('prom-q'), z = document.getElementById('prom-sug'), s = document.getElementById('prom-com');
  if (i) { i.value = c ? c[1] : ''; i.blur(); } if (z) { z.innerHTML = ''; z.style.display = 'none'; } if (s) s.value = ins; V2.promCommune(ins); try { V2.promFavDessin(); } catch (e) {} };
V2.promGrand = on => { const o = document.getElementById('prom'), P = V2.PROM; if (!o) return; o.classList.toggle('grand', on); const b = document.getElementById('prom-gd'); if (b) b.innerHTML = on ? '✕ Réduire' : '⛶ Plein écran'; setTimeout(() => { try { P.map && P.map.invalidateSize(); } catch (e) {} }, 60); };
(() => { const o0 = V2.promOuvrir; V2.promOuvrir = (...a) => { const r = o0(...a); try {
  const s = document.getElementById('prom-com'); if (s && !document.getElementById('prom-q')) { const w = document.createElement('div'); w.className = 'prom-rech';
    const c = COMMUNES_66.find(x => x[0] === s.value); w.innerHTML = `<input id="prom-q" class="in" type="search" autocomplete="off" placeholder="Rechercher une commune…" value="${c ? V2.esc(c[1]) : ''}" oninput="V2.promRech()" onfocus="this.select();V2.promRech()"><div id="prom-sug" class="prom-sug"></div>`;
    s.parentNode.insertBefore(w, s); s.style.display = 'none';
    if (!V2._promClic) { V2._promClic = 1; document.addEventListener('click', ev => { const z = document.getElementById('prom-sug'); if (z && !ev.target.closest('.prom-rech')) z.style.display = 'none'; }); } }
  const k = document.querySelector('#prom .prom-carte'); if (k && !document.getElementById('prom-gd')) { const b = document.createElement('button'); b.type = 'button'; b.id = 'prom-gd'; b.className = 'prom-gd'; b.innerHTML = '⛶ Plein écran'; b.onclick = () => V2.promGrand(!document.getElementById('prom').classList.contains('grand')); k.appendChild(b); }
} catch (e) {} return r; }; })();
(() => { const c0 = V2.promCommune; if (!c0) return; V2.promCommune = (ins, ...a) => { const r = c0(ins, ...a); try { const i = document.getElementById('prom-q'), c = COMMUNES_66.find(x => x[0] === ins); if (i && c && document.activeElement !== i) i.value = c[1]; } catch (e) {} return r; }; })();
(() => { const f0 = V2.promFermer; V2.promFermer = (...a) => { try { document.getElementById('prom').classList.remove('grand'); } catch (e) {} return f0(...a); }; })();

/* v476 : promeneur, nouvel écran « Mon compte » (profil, statistiques, carte, sécurité, mes données) */
V2.promPrefK = 'cdo_prom_pref';
V2.promPref = () => { try { return Object.assign({ couleur: '#1e5aa8', fond: 'plan', depart: 'derniere' }, JSON.parse(localStorage.getItem(V2.promPrefK) || '{}')); } catch (e) { return { couleur: '#1e5aa8', fond: 'plan', depart: 'derniere' }; } };
V2.promPrefMaj = (k, v) => { const p = V2.promPref(); p[k] = v; try { localStorage.setItem(V2.promPrefK, JSON.stringify(p)); } catch (e) {} if (k === 'fond') V2.promFond(); V2.vibre && V2.vibre(); V2.promCompte(true); };
V2.promKm = pts => { let t = 0; for (let i = 1; i < (pts || []).length; i++) { const a = pts[i - 1], b = pts[i], r = Math.PI / 180, dl = (b[0] - a[0]) * r, dg = (b[1] - a[1]) * r, h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dg / 2) ** 2; t += 12742 * Math.asin(Math.min(1, Math.sqrt(h))); } return t; };
V2.promFond = () => { const P = V2.PROM; if (!P.map) return; const photo = V2.promPref().fond === 'photo'; P.map.eachLayer(l => { if (l.setUrl && (l._url === IGN_PLAN_URL || l._url === IGN_ORTHO_URL)) { const u = photo ? IGN_ORTHO_URL : IGN_PLAN_URL; if (l._url !== u) l.setUrl(u); } }); };
(() => { const c0 = V2.promCarte; V2.promCarte = (...a) => { const r = c0(...a); try { V2.promFond(); } catch (e) {} return r; }; })();
(() => { const o0 = V2.promOuvrir; V2.promOuvrir = (...a) => { try { const p = V2.promPref(), f = (V2.promD && V2.promD.favoris) || []; if (p.depart === 'fav' && f[0]) { localStorage.setItem('cdo_prom_ins', f[0]); V2.PROM.ins = f[0]; } } catch (e) {} const r = o0(...a); try { if (V2.promPref().depart === 'gps' && document.getElementById('prom')) setTimeout(() => { try { V2.promGps(); } catch (e) {} }, 900); } catch (e) {} return r; }; })();
V2.promExporter = () => { const ps = V2.promSess() || {}, d = V2.promD || {}; const o = { application: 'Carnet d’Or · espace promeneur', exporte_le: new Date().toISOString(), profil: { prenom: ps.prenom || '', email: ps.email || '' }, communes_favorites: (d.favoris || []).map(i => ({ insee: i, nom: V2.communeName(i) })), parcours: (d.parcours || []).map(p => ({ nom: p.nom, km: Math.round(V2.promKm(p.pts) * 10) / 10, points: p.pts })), reglages: V2.promPref() };
  const b = new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mes-donnees-promeneur.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
V2.promCompte = garder => { const ps = V2.promSess() || {}, d = V2.promD || { favoris: [], parcours: [] }, p = V2.promPref(), e = V2.esc, f = d.favoris || [], pc = d.parcours || [];
  const ouv = {}; document.querySelectorAll('#prom-cpt details[open]').forEach(x => ouv[x.dataset.k] = 1); const old = document.getElementById('prom-cpt'); if (old) old.remove(); if (garder !== true) Object.keys(ouv).forEach(k => delete ouv[k]);
  const km = pc.reduce((t, x) => t + V2.promKm(x.pts), 0), ch = ((V2.PROM.data || {}).chasses || []).filter(c => c.etat !== 'finie' && f.some(i => c.insee === i || (c.aussi || []).includes(i))).length;
  const ini = String(ps.prenom || '?').trim().charAt(0).toUpperCase() || '?', cols = ['#1e5aa8', '#153b2e', '#9a470e', '#7c3aed', '#be123c', '#0f766e'];
  const sec = (k, t, sub, html) => `<details class="pcp-sec" data-k="${k}"${ouv[k] ? ' open' : ''}><summary><span><b>${t}</b><small>${sub}</small></span><i>›</i></summary><div class="pcp-in">${html}</div></details>`;
  const opt = (k, v, t) => `<button type="button" class="pcp-opt ${p[k] === v ? 'on' : ''}" onclick="V2.promPrefMaj('${k}','${v}')">${t}</button>`;
  const fm = document.createElement('div'); fm.className = 'lg-modal'; fm.id = 'prom-cpt'; fm.style.zIndex = 3700;
  fm.innerHTML = `<div class="lg-sheet pcp">
    <div class="pcp-tete" style="background:linear-gradient(150deg,${p.couleur},#0d2340)"><button type="button" class="pcp-x" onclick="this.closest('.lg-modal').remove()" aria-label="Fermer">✕</button>
      <div class="pcp-av" style="background:${p.couleur}">${e(ini)}</div><b>${e(ps.prenom || 'Promeneur')}</b><small>${e(ps.email || '')}</small><span class="pcp-badge">Randonneur · Carnet d’Or</span></div>
    <div class="pcp-stats"><div><b>${f.length}</b><small>commune${f.length > 1 ? 's' : ''} suivie${f.length > 1 ? 's' : ''}</small></div><div><b>${pc.length}</b><small>parcours</small></div><div><b>${km >= 100 ? Math.round(km) : km.toFixed(1).replace('.', ',')}</b><small>km tracés</small></div></div>
    <div class="pcp-jour ${ch ? 'rouge' : 'vert'}">${!f.length ? 'Ajoute des communes en favori (étoile sous la carte) pour les suivre d’un coup d’œil.' : ch ? `<b>${ch} battue${ch > 1 ? 's' : ''}</b> signalée${ch > 1 ? 's' : ''} aujourd’hui dans tes communes favorites.` : '<b>Aucune battue</b> signalée aujourd’hui dans tes communes favorites.'}</div>
    ${sec('profil', 'Profil', 'Couleur de ton avatar', `<div class="pcp-cols">${cols.map(c => `<button type="button" class="${p.couleur === c ? 'on' : ''}" style="background:${c}" onclick="V2.promPrefMaj('couleur','${c}')" aria-label="Couleur"></button>`).join('')}</div>`)}
    ${sec('carte', 'Carte', 'Fond et commune au démarrage', `<label>Fond de carte</label><div class="pcp-opts">${opt('fond', 'plan', 'Plan IGN')}${opt('fond', 'photo', 'Photo aérienne')}</div><label>À l’ouverture, afficher</label><div class="pcp-opts">${opt('depart', 'derniere', 'Dernière commune')}${opt('depart', 'fav', 'Ma 1ʳᵉ favorite')}${opt('depart', 'gps', 'Autour de moi')}</div>`)}
    ${sec('secu', 'Sécurité', 'Mot de passe et connexion', `<label>Nouveau mot de passe</label><input id="pc-code" class="in" type="password" maxlength="60" placeholder="6 caractères au moins" autocomplete="new-password"><button type="button" class="lg-big" onclick="V2.promChanger()">Changer le mot de passe</button><button type="button" class="pcp-btn" onclick="V2.promDeco()">Se déconnecter</button>`)}
    ${sec('donnees', 'Mes données', 'Télécharger ou tout supprimer', `<p class="pcp-p">Tes favoris et tes parcours sont gardés sur ton compte : tu les retrouves sur un autre téléphone. Les réglages de cette page restent sur ce téléphone.</p><button type="button" class="pcp-btn" onclick="V2.promExporter()">Télécharger mes données</button><button type="button" class="pa-lien" style="color:#b91c1c" onclick="V2.promSupprimer()">Supprimer mon compte et mes données</button>`)}
    <div id="pc-msg" class="pa-msg"></div></div>`;
  fm.onclick = ev => { if (ev.target === fm) fm.remove(); }; document.body.appendChild(fm); };
