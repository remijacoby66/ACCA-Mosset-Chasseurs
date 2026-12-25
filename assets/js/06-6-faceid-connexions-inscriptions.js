// ===== v228 : verrouillage Face ID / Touch ID (par téléphone, à activer dans « Compte ») =====
V2.lockKey = 'acca_faceid_lock_v1';
V2.lockId = () => { try { return localStorage.getItem(V2.lockKey) || ''; } catch (e) { return ''; } };
V2.lockSupported = () => Boolean(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
V2.b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
V2.unb64 = x => Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
V2.lockEnable = async () => {
  if (!V2.lockSupported()) return alert('Ce téléphone ou ce navigateur ne permet pas Face ID ici (il faut ouvrir l’app depuis le lien https, de préférence via le raccourci).');
  try {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'Carnet d’Or', id: location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'acca-mosset', displayName: 'Carnet d’Or' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000, attestation: 'none' } });
    localStorage.setItem(V2.lockKey, V2.b64(cred.rawId));
    V2.toast && V2.toast('Face ID activé sur ce téléphone');
    renderAll();
  } catch (e) { alert('Face ID non activé : ' + (e && e.name === 'NotAllowedError' ? 'refusé ou annulé.' : String(e && e.message || e).slice(0, 120))); }
};
V2.lockDisable = () => { try { localStorage.removeItem(V2.lockKey); } catch (e) {} V2.lockHide(); renderAll(); };
V2.lockCard = () => {
  const on = Boolean(V2.lockId());
  return `<div class="sheet space-y-2"><div class="text-sm font-extrabold text-[#13251e]">🔒 Verrouillage Face ID</div>
    <div class="text-xs text-slate-600 leading-snug">À chaque ouverture de l’app sur ce téléphone, Face ID (ou Touch ID / code du téléphone) est demandé. Réglage propre à ce téléphone.</div>
    ${on ? `<div class="text-xs font-extrabold text-emerald-700">✓ Activé sur ce téléphone</div><button type="button" onclick="V2.lockDisable()" class="btn btn-soft w-full text-xs py-2.5">Désactiver</button>`
         : `<button type="button" onclick="V2.lockEnable()" class="btn w-full text-xs py-2.5">Activer Face ID</button>`}</div>`;
};
V2.lockHide = () => { const e = document.getElementById('v2-lock'); if (e) e.remove(); };
V2.lockUnlock = async () => {
  const id = V2.lockId(); if (!id) return V2.lockHide();
  const msg = document.getElementById('v2-lock-msg');
  try {
    await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: V2.unb64(id), transports: ['internal'] }], userVerification: 'required', timeout: 60000, rpId: location.hostname } });
    V2.lockHide(); V2._lockAt = Date.now();
  } catch (e) { if (msg) msg.textContent = 'Non reconnu. Réessayez.'; }
};
V2.lockShow = () => {
  if (!V2.lockId() || document.getElementById('v2-lock')) return;
  const d = document.createElement('div'); d.id = 'v2-lock';
  d.style.cssText = 'position:fixed;inset:0;z-index:99990;background:#153B2E;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;font-family:"Plus Jakarta Sans",system-ui,sans-serif';
  d.innerHTML = '<div style="font-size:44px">🔒</div><div style="font-size:22px;font-weight:800">Carnet d’Or · ' + V2.esc(V2.club()) + '</div><div style="font-size:15px;opacity:.85">Verrouillé</div>'
    + '<button type="button" onclick="V2.lockUnlock()" style="min-height:58px;padding:0 28px;border-radius:16px;border:0;background:#C2410C;color:#fff;font-weight:800;font-size:17px">Déverrouiller avec Face ID</button>'
    + '<div id="v2-lock-msg" style="font-size:14px;color:#fecaca;min-height:20px"></div>'
    + '<button type="button" onclick="if(confirm(\'Se déconnecter et désactiver Face ID sur ce téléphone ?\')){V2.lockDisable();logoutHunter();}" style="background:none;border:0;color:#BFD8CC;text-decoration:underline;font-size:13px">Face ID indisponible ? Se déconnecter</button>';
  document.body.appendChild(d);
  setTimeout(() => V2.lockUnlock(), 250);
};
V2._hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') V2._hiddenAt = Date.now();
  else if (V2.lockId() && V2._hiddenAt && Date.now() - V2._hiddenAt > 15000) V2.lockShow();
});
if (V2.lockId()) V2.lockShow();

// ===== v259 : dernière connexion de chaque chasseur (affichée dans l'équipe, côté chef) =====
// Rangée à part (lastSeen/<id>), hors des rubriques synchronisées : n'entre jamais en conflit avec le carnet.
V2._seen = {}; V2._seenDev = {}; V2._seenAt = 0; V2._seenId = '';
V2.seenPing = () => {
  try {
    if (document.visibilityState !== 'visible' || window._fbConn !== true || !syReady) return;
    const me = getCurrentHunter(); if (!me || me.id == null) return;
    const id = String(me.id), now = Date.now();
    if (V2._seenId === id && now - V2._seenAt < 5 * 60000) return; // une écriture toutes les 5 min au plus
    V2._seenId = id; V2._seenAt = now;
    fbRef.child('lastSeen').child(syEnc(id)).set(firebase.database.ServerValue.TIMESTAMP).catch(() => { V2._seenAt = now - 4 * 60000; });
  } catch (e) {}
};
V2.seenTs = id => Math.max(Number(V2._seen[syEnc(String(id))]) || 0, V2._seenDev[String(id)] || 0);
V2.seenText = id => {
  const ts = V2.seenTs(id); if (!ts) return 'aucune connue';
  const z = { timeZone: 'Europe/Paris' }, day = x => new Date(x).toLocaleDateString('fr-CA', z), now = Date.now();
  if (now - ts < 6 * 60000) return 'à l’instant';
  const hm = new Date(ts).toLocaleTimeString('fr-FR', { ...z, hour: '2-digit', minute: '2-digit' });
  const n = Math.round((Date.parse(day(now)) - Date.parse(day(ts))) / 864e5);
  if (n <= 0) return 'aujourd’hui à ' + hm;
  if (n === 1) return 'hier à ' + hm;
  return 'le ' + new Date(ts).toLocaleDateString('fr-FR', { ...z, day: '2-digit', month: '2-digit', year: 'numeric' }) + ' à ' + hm + ' (il y a ' + n + ' j)';
};
V2.seenHtml = id => `<div class="text-[11px] text-slate-600 mt-0.5">📱 Dernière connexion : <b data-seen="${V2.esc(id)}">${V2.esc(V2.seenText(id))}</b></div>`;
V2.seenPaint = () => document.querySelectorAll('[data-seen]').forEach(e => { const x = V2.seenText(e.dataset.seen); if (e.textContent !== x) e.textContent = x; });
try {
  fbRef.child('lastSeen').on('value', sn => { V2._seen = sn.val() || {}; V2.seenPaint(); }, () => {});
  // connexions d'avant la v259 : reprises des sessions déjà enregistrées par téléphone
  fbRef.child('deviceSessions').on('value', sn => {
    const m = {}; Object.values(sn.val() || {}).forEach(x => { if (x && x.hunterId) m[x.hunterId] = Math.max(m[x.hunterId] || 0, Math.min(Number(x.updatedAt) || 0, Date.now())); });
    V2._seenDev = m; V2.seenPaint();
  }, () => {});
} catch (e) {}
// ===== v260 : qui a activé les notifications (onglet Équipe du chef) =====
V2._subs = null; // null = pas encore lu
V2.notifOn = id => (V2._subs || []).some(x => String(x.hunterId || '') === String(id));
V2.notifText = id => V2._subs === null ? '…' : V2.notifOn(id) ? 'activées ✓' : 'non activées';
V2.notifCol = id => V2._subs === null ? '#64748b' : V2.notifOn(id) ? '#15803d' : '#b45309';
V2.notifHtml = id => `<div class="text-[11px] text-slate-600 mt-0.5">🔔 Notifications : <b data-notif="${V2.esc(id)}" style="color:${V2.notifCol(id)}">${V2.notifText(id)}</b></div>`;
V2.notifTotal = () => {
  if (V2._subs === null) return 'Notifications : lecture en cours…';
  const ids = new Set((s.hunters || []).filter(Boolean).map(h => String(h.id)));
  const on = [...ids].filter(V2.notifOn).length, other = V2._subs.filter(x => x.role !== 'chief' && !ids.has(String(x.hunterId || ''))).length;
  return 'Notifications activées : ' + on + ' chasseur' + (on > 1 ? 's' : '') + ' sur ' + ids.size + (other ? ' (+ ' + other + ' téléphone' + (other > 1 ? 's' : '') + ' non rattaché' + (other > 1 ? 's' : '') + ' à un chasseur)' : '');
};
V2.notifTotalHtml = () => `<div class="text-xs font-bold text-[#153b2e]">🔔 <span data-notif-total>${V2.notifTotal()}</span></div>`;
V2.notifPaint = () => {
  document.querySelectorAll('[data-notif]').forEach(e => { const x = V2.notifText(e.dataset.notif); if (e.textContent !== x) e.textContent = x; e.style.color = V2.notifCol(e.dataset.notif); });
  document.querySelectorAll('[data-notif-total]').forEach(e => { const x = V2.notifTotal(); if (e.textContent !== x) e.textContent = x; });
};
try { fbRef.child('pushSubs').on('value', sn => { const all = Object.entries(sn.val() || {}).map(([did, x]) => ({ did, ...(x || {}) })).filter(x => x.sub); V2._subs = all; V2.notifPaint(); V2.pushClean(all); }, () => {}); } catch (e) {}
// ===== v261 : inscription validée par le chef de battue =====
// La demande est rangée à part (pendingSignups/<id>) : tant qu'elle n'est pas acceptée, la personne n'existe pas dans l'équipe et ne peut pas entrer.
V2._pend = {}; V2._pendHide = '';
V2.pendKey = 'acca_pending_signup_v1_' + ROOT_NAME; // une demande par commune : s'inscrire dans deux communes ne mélange rien
V2.pendMine = () => { try { const x = JSON.parse(localStorage.getItem(V2.pendKey) || 'null'); return x && x.root === ROOT_NAME ? x : null; } catch (e) { return null; } };
V2.pendNorm = x => stripAccents(x).replace(/[^a-z]/g, '');
V2.pendMatch = r => { // déjà une fiche créée par le chef pour cette personne ? (même nom et prénom)
  const n = V2.pendNorm(r.nom), p = V2.pendNorm(r.prenom);
  const m = (s.hunters || []).filter(h => h && V2.pendNorm(h.nom) === n && V2.pendNorm(h.prenom) === p);
  return m.length === 1 ? m[0] : null;
};
V2.signupDirect = handleUserSignup; // création immédiate : seulement pour le premier chef d'une commune encore vide
handleUserSignup = async function (e) {
  e.preventDefault();
  const v = i => (($(i) && $(i).value) || '').trim(), err = $('reg-err'), say = x => { if (err) err.textContent = x; };
  const role = v('reg-role') === 'Chef de battue' ? 'Chef de battue' : 'Chasseur'; /* v533 : on peut demander à être chef ; l'administrateur ou un chef de l'équipe décide, la demande seule ne donne aucun droit */
  const q = { prenom: v('reg-pre').slice(0, 60), nom: v('reg-nom').toUpperCase().slice(0, 60), email: v('reg-email').toLowerCase().slice(0, 120), password: v('reg-pass').slice(0, 64), telephone: v('reg-tel').slice(0, 25), role };
  if (!q.prenom || !q.nom || !q.email || !/^\d{4,8}$/.test(q.password)) return say('Renseignez prénom, nom, adresse mail et un code PIN de 4 à 8 chiffres.');
  const btn = e.target && e.target.querySelector && e.target.querySelector('button[type="submit"]'); if (btn && btn.disabled) return; if (btn) btn.disabled = true;
  try {
    say('⏳ Envoi de la demande…');
    if (navigator.onLine === false || (!V2.denied && !(await V2.fetchRemote().then(ok => ok || (window._fbConn === true && syReady))))) return say('Pas de connexion au serveur : réessayez avec du réseau.');
    const team = (s.hunters || []).filter(Boolean);
    const nouvelle = !V2.denied && !team.length; // v423 : équipe encore vide → c'est l'administrateur qui valide (v533 : base fermée, la liste est illisible ici, le serveur vérifie lui-même)
    if (team.some(h => h.email && stripAccents(h.email) === stripAccents(q.email))) return say('Un compte existe déjà avec cette adresse mail. Allez dans « Se connecter », ou « Mot de passe oublié ».' + (role === 'Chef de battue' ? ' Pour devenir chef de battue, demandez à un chef de l’équipe ou à l’administrateur.' : ''));
    if (Object.values(V2._pend).some(x => x && stripAccents(x.email) === stripAccents(q.email))) return say('Une demande est déjà en attente avec cette adresse mail.');
    const id = 'u_' + Date.now() + Math.random().toString(36).slice(2, 6);
    await Promise.race([fbRef.child('pendingSignups').child(id).set({ ...q, id, commune: s.commune || '', at: Date.now(), ...(nouvelle ? { nouvelle: true } : {}) }), new Promise((_, no) => setTimeout(() => no(new Error('t')), 9000))]);
    try { localStorage.setItem(V2.pendKey, JSON.stringify({ id, root: ROOT_NAME, email: q.email, at: Date.now(), nouvelle, chef: role === 'Chef de battue' })); } catch (x) {} V2._etat = '';
    // le serveur d'envoi prévient le chef, même écran verrouillé (sans effet tant que /signup n'y est pas installé)
    try { fetch(V2.WORKER_URL + '/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ root: ROOT_NAME, id }) }).catch(() => {}); } catch (x) {}
    say(''); if (e.target && e.target.reset) ['reg-pre', 'reg-nom', 'reg-email', 'reg-pass', 'reg-tel'].forEach(i => { if ($(i)) $(i).value = ''; });
    setAuthScreenTab('login'); if (typeof setLoginRole === 'function') setLoginRole(role === 'Chef de battue' ? 'chief' : 'hunter'); if ($('login-id')) $('login-id').value = q.email;
    V2.signupPaint();
  } catch (x) { say('La demande n’est pas partie. Réessayez dans un instant.'); }
  finally { if (btn) btn.disabled = false; }
};
// téléphone du demandeur : où en est ma demande ?
V2.pendTxt = me => me && me.chef ? '⏳ Votre demande de chef de battue est envoyée. L’administrateur ou un chef de l’équipe doit la valider avant votre première connexion.' : '⏳ Votre demande est envoyée. Le chef de battue doit la valider avant votre première connexion.';
V2.signupPaint = () => {
  const b = $('signup-state'); if (!b) return; const me = V2.pendMine();
  const show = (txt, bg, col) => { if (b.textContent !== txt) b.textContent = txt; b.style.background = bg; b.style.color = col; b.classList.remove('hidden'); };
  if (!me || !V2._pendRead) return b.classList.add('hidden');
  if (getCurrentHunter()) { try { localStorage.removeItem(V2.pendKey); } catch (e) {} return b.classList.add('hidden'); }
  if (V2._pend[me.id]) return show(me.nouvelle ? '⏳ Votre demande est envoyée. L’administrateur de Carnet d’Or doit valider la création de votre équipe avant votre première connexion.' : V2.pendTxt(me), '#fef3c7', '#7c2d12');
  if ((s.hunters || []).some(h => h && h.email && stripAccents(h.email) === stripAccents(me.email))) return show('✅ Votre demande est acceptée. Connectez-vous avec votre adresse mail et votre mot de passe.', '#dcfce7', '#14532d');
  if (syReady) show('Votre demande n’a pas été acceptée. Contactez le chef de battue.', '#fee2e2', '#7f1d1d');
};
