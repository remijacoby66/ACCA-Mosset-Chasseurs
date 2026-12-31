// Carnet d’Or — partie 8/8 (08-confort). Découpé de index.html sans changement de code.

V2.teamChip = () => { const b = document.getElementById('hdr-team'); if (!b) return; const m = V2.mes(), n = m ? m.equipes.length : 0, log = Boolean(loggedHunterId) && !forceWelcomeGate, com = V2.communeName(ACTIVE_INSEE) || s.commune || '', nom = V2.teamName(), h = `<span>${V2.esc(com)}${nom ? ' · <b>' + V2.esc(nom) + '</b>' : ''}</span>${n > 1 ? `<em>${n} équipes ▾</em>` : ''}`; if (b._h !== h) { b.innerHTML = h; b._h = h; } b.classList.toggle('hidden', !log); };
V2.teamCard = () => {
  try {
    const me = getCurrentHunter(), adm = V2.adminOn; if (!me && !adm) return ''; // 582 : l'administrateur règle l'équipe comme son chef (nom, communes, promeneurs)
    const m = V2.mes(), n = m && !adm ? m.equipes.length : 0, chef = !adm && activeRoleMode === 'chief' && /chef/i.test(String(me.role || '')), nom = V2.teamName();
    return `<div class="sheet"><div class="font-display font-extrabold text-base text-[#13251e] mb-1">${adm ? 'L’équipe' : 'Mon équipe'}</div>
      <div class="text-xs text-slate-600 mb-2">${V2.esc(V2.communeName(ACTIVE_INSEE))} · <b>${V2.esc(nom || (V2.curE === 'e1' ? 'Équipe principale' : 'Équipe ' + V2.curE.slice(1)))}</b></div>
      ${chef || V2.adminOn ? `<label class="!mt-0">Nom de l’équipe</label><div class="flex gap-1.5"><input id="team-nom-in" type="text" maxlength="40" class="in text-xs flex-1" value="${V2.esc(nom)}" placeholder="Ex. Battue du Col"><button type="button" onclick="V2.teamRename()" class="btn text-xs py-1.5 px-3 shrink-0">Enregistrer</button></div><div id="team-nom-msg" class="text-[11px] font-bold mt-1 min-h-[14px]"></div>` : ''}
      <button type="button" onclick="V2.teamsOpen()" class="btn btn-soft w-full text-xs py-2 mt-1">${adm ? 'Voir toutes les équipes' : n > 1 ? 'Changer d’équipe (' + n + ')' : 'Mes équipes'}</button></div>` + (adm ? '' : V2.secuCard());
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
  return `<div class="sheet"><button type="button" onclick="window._secOpen=!window._secOpen;renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Protection · ${nOk}/4 actives</div><div class="font-display font-extrabold text-base text-[#13251e]">🔒 Sécurité des données</div></div><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${op ? '▲ Fermer' : ''}</span></button>${op ? `<div class="space-y-1.5 pt-2 mt-2 border-t border-dashed border-[#d9d1c1]">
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
/* v575 : numéro de téléphone ou adresse mail = connexion à toutes ses équipes */
V2.idTel = x => { const d = String(x || '').replace(/\D/g, ''); return /^\+?[\d\s().-]+$/.test(String(x || '').trim()) && d.length >= 9 && d.length <= 13 ? d.slice(-9) : ''; };
V2.idPartout = x => /@/.test(String(x || '')) || Boolean(V2.idTel(x));
// connexion : avec un numéro ou une adresse mail, le serveur trouve toutes les équipes ; sinon connexion habituelle
(() => {
  const prev = handleLogin;
  handleLogin = function (e) {
    const id = String(($('login-id') && $('login-id').value) || '').trim(), pin = String(($('login-pin') && $('login-pin').value) || '').trim(), self = this, args = arguments;
    if (!V2.idPartout(id) || !pin) { const r = prev.apply(self, args); V2.silentLogin(id, pin); return r; }
    if (e && e.preventDefault) e.preventDefault();
    const err = $('login-err'), chef = activeRoleMode === 'chief'; if (err) err.textContent = '⏳ Recherche de vos équipes…';
    const local = () => { if (err) err.textContent = ''; prev.apply(self, args); V2.silentLogin(id, pin); };
    V2.wcall('/login', { login: id, code: pin }).then(async x => {
      if (x.ok && Array.isArray(x.equipes) && x.equipes.length) {
        if (err) err.textContent = ''; V2.mesSave(x); if (V2.fbAuth) await V2.fbAuth(x.token); try { localStorage.setItem('acca_mes_equipes_maj', String(Date.now())); } catch (z) {}
        const ici = x.equipes.find(q => q.root === ROOT_NAME);
        if (x.equipes.length === 1) { if (chef && !x.equipes[0].chef) { if (err) err.textContent = 'Ce compte est un compte chasseur : choisissez « Chasseur ».'; return; } return V2.teamEnter(x.equipes[0]); }
        if ($('login-pin')) $('login-pin').value = '';
        return V2.teamsOpen(true);
      }
      if (x.status === 403 || x.status === 429) { if (err) err.textContent = x.status === 429 ? 'Trop d’essais : attendez 15 minutes.' : (V2.idTel(id) ? 'Numéro ou code PIN incorrect. Le numéro doit être celui de votre fiche.' : 'Adresse mail ou code PIN incorrect.'); return; }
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
    const vierge = false; /* v521 : créer une équipe se choisit dans la liste, et l'administrateur valide toujours */
    if ((!sel || sel.value !== '__new__') && ACTIVE_INSEE !== MOSSET_INSEE && Array.isArray(l) && !l.length) { if (e && e.preventDefault) e.preventDefault(); return say('Il n’y a pas encore d’équipe dans cette commune. Le chef de battue doit d’abord la créer : « ＋ Créer une nouvelle équipe » dans la liste.'); }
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
  if (V2.adminSess && V2.adminSess()) return false;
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
  if (V2.adminSess && V2.adminSess() && (!V2.fbUser() || V2.fbUser().uid !== 'admin')) { V2.denied = true; V2.adminRecode(); return; } // 581 : droit d'admin perdu sur ce téléphone : on redemande le code, jamais une page vide
  if (await V2.canRead()) { V2.denied = false; return; }
  V2.denied = true;
  try { if (V2.oubli && await V2.oubli()) return; } catch (e) {}
  if (V2.fbUser() && loggedHunterId && !sessionStorage.getItem('acca_auth_reload')) { try { sessionStorage.setItem('acca_auth_reload', '1'); } catch (e) {} location.reload(); return new Promise(() => {}); } // 583 : ne rend jamais la main, sinon le repère était effacé avant le redémarrage et l'appli se rechargeait sans fin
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
    if (!V2.denied || V2.idPartout(id) || !id || !pin || stripAccents(id) === 'admin') return prev.apply(this, arguments);
    if (e && e.preventDefault) e.preventDefault();
    const err = $('login-err'), chef = activeRoleMode === 'chief'; if (err) err.textContent = '⏳ Vérification…'; /* v518 : l'espace choisi au moment où l'on valide */
    V2.wcall('/login', { root: ROOT_NAME, login: id, code: pin, mode: chef ? 'chef' : '' }).then(async x => {
      if (!x.ok) { if (err) err.textContent = x.status === 429 ? 'Trop d’essais : attendez 15 minutes.' : x.status === 403 ? (/chasseur/.test(x.error || '') ? 'Ce compte est un compte chasseur : choisissez « Chasseur ».' : 'Identifiant, code PIN ou mot de passe incorrect.') : 'Serveur injoignable : vérifiez votre connexion.'; return; }
      V2.mesSave(x, true); await V2.fbAuth(x.token); if (err) err.textContent = '';
      const eq = x.equipes && x.equipes[0]; if (eq) V2.teamEnter({ ...eq, chef: eq.chef && chef });
    }, () => { if (err) err.textContent = 'Serveur injoignable : vérifiez votre connexion.'; });
  };
})();
// le chef tient à jour, sans rien faire, qui a accès à son équipe et les codes rangés à part
V2.accesSync = async () => {
  try {
    if (V2._accBusy || !V2.fbUser() || !navigator.onLine || (!V2.adminOn && !isChiefAuthenticated())) return;
    const me = getCurrentHunter(), m = V2.mes(); if (!V2.adminOn && (!me || !/chef/i.test(String(me.role || '')) || !m || !m.equipes.some(q => q.root === ROOT_NAME && q.chef))) return;
    const hs = (s.hunters || []).filter(h => h && h.id); if (!V2.adminOn && !hs.some(h => String(h.id) === String(me.id))) return;
    V2._accBusy = true; await V2.chEnvoyer();
    const [acc, cod, ferme] = await Promise.all(['acces/' + ROOT_NAME, 'codes/' + ROOT_NAME, 'securite/ferme'].map(p => db.ref(p).once('value').then(x => x.val(), () => undefined)));
    if (acc === undefined || cod === undefined) return;
    const A = acc || {}, C = cod || {}, up = {}, strip = [];
    hs.forEach(h => {
      const k = V2.encKey(h.id); /* v521 : la fiche ne donne plus aucun droit ; un nouveau est chasseur, seul V2.chDroit (chef ou admin) fait un chef */
      if (!A[k] && !(k in V2.chFile())) up['acces/' + ROOT_NAME + '/' + k] = 'chasseur';
      const pin = String(h.pin || h.password || '').trim(), pw = String(h.password || h.pin || '').trim();
      if (pin && pin.length >= 4) { const c = C[k] || {}; if (c.pin !== pin || c.password !== pw) { up['codes/' + ROOT_NAME + '/' + k + '/pin'] = pin; up['codes/' + ROOT_NAME + '/' + k + '/password'] = pw; } if (ferme) strip.push(String(h.id)); }
    });
    const del = s.deletedHunterIds && typeof s.deletedHunterIds === 'object' ? Object.keys(s.deletedHunterIds) : [];
    del.forEach(id => { const k = V2.encKey(id); if (A[k] && !hs.some(h => String(h.id) === String(id))) { up['acces/' + ROOT_NAME + '/' + k] = null; if (C[k]) up['codes/' + ROOT_NAME + '/' + k] = null; } });
    if (Object.keys(up).length) await db.ref().update(up);
    if (V2.chCorriger(hs, A)) saveState({ immediate: true });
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
    await db.ref('codes/' + ROOT_NAME + '/' + V2.encKey(me.id)).update({ pin: String(code), password: String(code) });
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
    const e = V2._etat; if (e === 'attente' || !e) show(V2.pendTxt(me), '#fef3c7', '#7c2d12');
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
