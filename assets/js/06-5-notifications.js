// ===== v235 : notification personnalisée (message libre, destinataires, modèles enregistrés) =====
V2.WORKER_URL = 'https://carnetdor.remi-jacoby66.workers.dev';
V2.pushTplKey = 'acca_push_tpl_v1';
V2.pushTplDefault = [
  { n: 'Rendez-vous', t: 'Rendez-vous', m: 'Rendez-vous à 7h30 au local de chasse.' },
  { n: 'Battue demain', t: 'Battue demain', m: 'Battue demain matin. Pensez à vous déclarer présent dans l’appli.' },
  { n: 'Battue annulée', t: 'Battue annulée', m: 'La battue est annulée. Nous vous tiendrons informés.' },
  { n: 'Tableau de chasse', t: 'Tableau de chasse', m: 'Merci à tous. Pensez à déclarer vos prélèvements dans l’appli.' }
];
V2.pushTpls = () => { try { const j = JSON.parse(localStorage.getItem(V2.pushTplKey) || 'null'); return Array.isArray(j) ? j : V2.pushTplDefault.slice(); } catch (e) { return V2.pushTplDefault.slice(); } };
V2.pushTplSet = l => { try { localStorage.setItem(V2.pushTplKey, JSON.stringify(l)); } catch (e) {} };
V2.pushCustom = function () {
  const old = document.getElementById('v2-pcust'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'v2-pcust';
  d.style.cssText = 'position:fixed;inset:0;z-index:3400;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center';
  const draw = () => {
    const tpls = V2.pushTpls();
    d.innerHTML = `<div style="background:#fff;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px 28px">
      <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px;color:#13251e">✉ Notification personnalisée</b><button type="button" id="v2-pc-x" style="border:0;background:#f1f5f9;border-radius:99px;width:36px;height:36px;font-size:18px">✕</button></div>
      <div style="margin-top:10px;font-size:12px;font-weight:800;color:#64748b;text-transform:uppercase">Modèles (touche pour remplir)</div>
      <div style="margin-top:4px">${tpls.map((x, i) => `<span style="display:inline-flex;align-items:center;margin:3px;background:#e8f3ee;border-radius:99px"><button type="button" data-tpl="${i}" style="border:0;background:none;padding:7px 4px 7px 12px;font-weight:800;font-size:13px;color:#153b2e">${V2.esc(x.n)}</button><button type="button" data-del="${i}" aria-label="Supprimer le modèle" style="border:0;background:none;padding:7px 10px 7px 4px;color:#64748b;font-size:13px">✕</button></span>`).join('') || '<span style="color:#64748b;font-size:13px">Aucun modèle</span>'}</div>
      <label style="display:block;margin-top:12px;font-size:12px;font-weight:800;color:#64748b">TITRE</label>
      <input id="v2-pc-t" class="in" maxlength="60" placeholder="Titre de la notification" style="width:100%">
      <label style="display:block;margin-top:10px;font-size:12px;font-weight:800;color:#64748b">MESSAGE</label>
      <textarea id="v2-pc-m" class="in" rows="4" maxlength="300" placeholder="Ton message…" style="width:100%"></textarea>
      <label style="display:block;margin-top:10px;font-size:12px;font-weight:800;color:#64748b">DESTINATAIRES</label>
      <select id="v2-pc-a" class="in" style="width:100%"><option value="all">Tous les chasseurs qui ont activé les notifications</option><option value="present">Seulement les présents de la séance</option><option value="posted">Seulement les postés et traqueurs de la séance</option></select>
      <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;font-weight:700"><input type="checkbox" id="v2-pc-u"> Urgent (reste affichée jusqu’à lecture)</label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button type="button" id="v2-pc-s" class="btn btn-soft" style="padding:12px;font-size:13px">💾 Enregistrer comme modèle</button><button type="button" id="v2-pc-go" class="btn btn-accent" style="padding:12px;font-size:14px">🔔 Envoyer</button></div></div>`;
  };
  draw();
  const val = () => ({ t: (document.getElementById('v2-pc-t').value || '').trim(), m: (document.getElementById('v2-pc-m').value || '').trim() });
  d.addEventListener('click', async e => {
    const tg = e.target;
    if (tg === d || tg.id === 'v2-pc-x') return d.remove();
    if (tg.dataset && tg.dataset.tpl !== undefined) { const x = V2.pushTpls()[Number(tg.dataset.tpl)]; if (x) { document.getElementById('v2-pc-t').value = x.t; document.getElementById('v2-pc-m').value = x.m; } return; }
    if (tg.dataset && tg.dataset.del !== undefined) { const l = V2.pushTpls(); l.splice(Number(tg.dataset.del), 1); V2.pushTplSet(l); const v = val(); const a = document.getElementById('v2-pc-a').value; draw(); document.getElementById('v2-pc-t').value = v.t; document.getElementById('v2-pc-m').value = v.m; document.getElementById('v2-pc-a').value = a; return; }
    if (tg.id === 'v2-pc-s') { const v = val(); if (!v.m) return alert('Écris d’abord un message.'); const l = V2.pushTpls(); l.push({ n: (v.t || v.m).slice(0, 22), t: v.t || V2.club(), m: v.m }); V2.pushTplSet(l); const a = document.getElementById('v2-pc-a').value; draw(); document.getElementById('v2-pc-t').value = v.t; document.getElementById('v2-pc-m').value = v.m; document.getElementById('v2-pc-a').value = a; V2.toast('Modèle enregistré'); return; }
    if (tg.id === 'v2-pc-go') {
      const v = val(); if (!v.m) return alert('Écris d’abord un message.');
      const audience = document.getElementById('v2-pc-a').value, urgent = document.getElementById('v2-pc-u').checked;
      const lab = { all: 'tous les chasseurs', present: 'les présents', posted: 'les postés et traqueurs' }[audience];
      if (!confirm('Envoyer « ' + (v.t || V2.club()) + ' » à ' + lab + ' ?')) return;
      tg.disabled = true;
      const r = await V2.push({ title: v.t || V2.club(), body: v.m, tag: 'perso-' + Date.now(), urgent, audience });
      tg.disabled = false;
      if (r.skipped) return alert('Serveur d’envoi non réglé (Réglages → Notifications).');
      if (r.err) return alert('Échec : ' + r.err);
      d.remove(); V2.toast('🔔 Envoyé à ' + r.sent + ' téléphone(s)' + (r.total === 0 ? ' (aucun chasseur n’a activé les notifications)' : ''));
    }
  });
  document.body.appendChild(d);
};
// ===== v231 : notifications sur téléphone verrouillé (Web Push) =====
V2.PUSH_PUB = 'BAD7dlBwUSNH1UIejfst-zvVw1cKr3b7cjkJfMwEPIcaYdfPso1cdczud9QxsFLYkh78h808M6iu-FrUxJuvmlg';
V2.pushCfgKey = 'acca_push_cfg_v1';
V2.pushCfg = () => { try { return JSON.parse(localStorage.getItem(V2.pushCfgKey) || '{}') || {}; } catch (e) { return {}; } };
V2.pushSupported = () => ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
V2.pushReg = async () => { const r = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; return r; };
V2.pushSave = async sub => {
  if (V2.adminOn) return; // le téléphone de l'admin n'est pas abonné aux communes qu'il visite
  try {
    const me = (typeof getCurrentHunter === 'function') ? getCurrentHunter() : null;
    let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
    if (!sub || !fbRef || typeof fbRef.child !== 'function') return;
    if (!me && !chief) return; // v283 : chasseur supprimé ou non identifié → pas d'inscription aux notifications
    await fbRef.child('pushSubs').child(String(getOrCreateDeviceId())).set({ sub: sub.toJSON ? sub.toJSON() : sub, hunterId: me ? String(me.id) : '', name: me ? hn(me) : '', role: chief ? 'chief' : 'hunter', at: Date.now() });
  } catch (e) {}
};
V2.pushEnable = async () => {
  if (!V2.pushSupported()) return alert(/iPhone|iPad/.test(navigator.userAgent) ? 'Sur iPhone, ajoute d’abord l’app à l’écran d’accueil (Partager → Sur l’écran d’accueil), puis ouvre-la depuis cette icône.' : 'Ce navigateur ne gère pas les notifications.');
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return alert('Notifications refusées. Pour les autoriser : Réglages du téléphone → Notifications → Carnet d’Or (ou le navigateur).');
    const reg = await V2.pushReg();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: V2.unb64(V2.PUSH_PUB) });
    await V2.pushSave(sub);
    V2.toast('🔔 Notifications activées sur ce téléphone');
  } catch (e) { alert('Activation impossible : ' + String(e && e.message || e).slice(0, 140)); }
  V2.pushPaint();
};
V2.pushDisable = async () => {
  try { const reg = await navigator.serviceWorker.getRegistration('sw.js') || await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {}
  try { await fbRef.child('pushSubs').child(String(getOrCreateDeviceId())).remove(); } catch (e) {}
  V2.pushPaint();
};
V2.pushIsOn = async () => { try { if (!V2.pushSupported() || Notification.permission !== 'granted') return false; const reg = await navigator.serviceWorker.getRegistration(); return Boolean(reg && await reg.pushManager.getSubscription()); } catch (e) { return false; } };
V2._pushHtml = '';
V2.pushHtmlFor = async () => {
  const ios = /iPhone|iPad/.test(navigator.userAgent);
  if (!V2.pushSupported()) return '<div class="text-xs font-bold text-amber-700">' + (ios ? 'Sur iPhone : ajoute l’app à l’écran d’accueil, puis ouvre-la depuis l’icône pour activer les notifications.' : 'Notifications non disponibles sur ce navigateur.') + '</div>';
  if (Notification.permission === 'denied') return '<div class="text-xs font-bold text-red-700">Notifications bloquées : autorise-les dans les Réglages du téléphone (Notifications → Carnet d’Or).</div>';
  const on = await V2.pushIsOn();
  return on ? '<div class="text-xs font-extrabold text-emerald-700">✓ Activées sur ce téléphone</div><button type="button" onclick="V2.pushDisable()" class="btn btn-soft w-full text-xs py-2.5 mt-2">Désactiver</button>'
    : '<button type="button" onclick="V2.pushEnable()" class="btn btn-accent w-full text-xs py-2.5">Activer les notifications</button>';
};
// le contenu est mémorisé : une réaffichage de l'écran ne change plus la hauteur de la carte (plus de saut)
V2.pushPaint = async () => {
  const html = await V2.pushHtmlFor(); V2._pushHtml = html;
  const box = document.getElementById('v2-push-state'); if (box && box.innerHTML !== html) box.innerHTML = html;
};
V2.pushCard = () => {
  if (!V2._pushHtml) setTimeout(V2.pushPaint, 60); else setTimeout(V2.pushPaint, 800);
  let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
  const c = V2.pushCfg();
  const chefPart = chief ? `<details class="text-xs"><summary class="font-extrabold text-[#153b2e] cursor-pointer">Réglages d’envoi (chef)</summary>
      <div class="space-y-1.5 pt-2"><div class="text-[11px] text-slate-600">Adresse et clé facultatives : sans elles, l’envoi se fait avec votre compte chef.</div><input id="v2-push-url" class="in text-xs" placeholder="Adresse du serveur d’envoi (https://…workers.dev)" value="${V2.esc(c.url || '')}">
      <input id="v2-push-key" class="in text-xs" placeholder="Clé d’envoi" value="${V2.esc(c.key || '')}">
      <label class="flex items-center gap-2 text-xs font-bold"><input type="checkbox" id="v2-push-a-carnet" ${c.carnet === false ? '' : 'checked'}> Prévenir quand le carnet de battue est publié (présents et postés)</label>
      <label class="flex items-center gap-2 text-xs font-bold"><input type="checkbox" id="v2-push-a-kill" ${c.kill === false ? '' : 'checked'}> Prévenir les chasseurs présents ce jour-là à chaque prélèvement déclaré</label>
      <div class="grid grid-cols-2 gap-2"><button type="button" onclick="V2.pushSaveCfg()" class="btn btn-soft text-xs py-2">Enregistrer</button><button type="button" onclick="V2.pushTest()" class="btn text-xs py-2">Envoyer un test</button></div></div></details>` : '';
  return `<div class="sheet space-y-2"><div class="text-sm font-extrabold text-[#13251e]">🔔 Notifications (téléphone verrouillé)</div>
    <div class="text-xs text-slate-600 leading-snug">${chief ? 'Les chasseurs reçoivent les alertes STOP TIR, le carnet de battue et le bilan, même téléphone verrouillé.' : 'Reçois les alertes du chef et ton poste, même téléphone verrouillé.'}</div>
    <div id="v2-push-state" style="min-height:44px">${V2._pushHtml || ''}</div>${chefPart}</div>`;
};
V2.pushSaveCfg = () => {
  const url = (document.getElementById('v2-push-url') || {}).value || '', key = (document.getElementById('v2-push-key') || {}).value || '';
  const cfg = { url: url.trim(), key: key.trim(), carnet: Boolean((document.getElementById('v2-push-a-carnet') || { checked: true }).checked), kill: Boolean((document.getElementById('v2-push-a-kill') || { checked: true }).checked) };
  try { localStorage.setItem(V2.pushCfgKey, JSON.stringify(cfg)); } catch (e) {}
  V2.toast('Réglages d’envoi enregistrés');
};
V2.pushTest = async () => { V2.pushSaveCfg(); const r = await V2.push({ title: '🔔 Test ' + V2.club(), body: 'Si tu lis ceci téléphone verrouillé, les notifications fonctionnent.', tag: 'test' }); alert(r.skipped ? 'Renseigne l’adresse du serveur et la clé d’envoi.' : r.err ? 'Échec : ' + r.err : 'Envoyé à ' + r.sent + ' téléphone(s) sur ' + r.total + (r.failed ? ' · ' + r.failed + ' échec(s)' : '') + '.'); };
// envoi : o = { title, body (texte ou fonction(abonné) → texte), tag, urgent, audience: 'all' | 'present' }
V2.club = () => String(s.name || 'Carnet d’Or');
// v263 : un chef sans clé d'envoi (autres communes) envoie avec son propre compte ; le serveur vérifie son code dans la base de SA commune
V2.pushAuth = () => { try { if (!isChiefAuthenticated()) return null; if (V2.adminOn) return { root: ROOT_NAME, admin: V2.adminSess() }; const me = getCurrentHunter(); const secret = me && (String(me.pin || '').trim() || String(me.password || '').trim()); return me && secret && stripAccents(me.role || '').includes('chef') ? { root: ROOT_NAME, id: String(me.id), secret } : null; } catch (e) { return null; } };
V2.pushReady = () => { const c = V2.pushCfg(); return Boolean((c.url && c.key) || V2.pushAuth()); };
// v283 : un chasseur supprimé ne reçoit plus de notifications
V2.pushStale = x => { const hid = String((x && x.hunterId) || ''); const live = new Set((s.hunters || []).filter(Boolean).map(h => String(h.id))); const del = (s.deletedHunterIds && typeof s.deletedHunterIds === 'object') ? s.deletedHunterIds : {}; if (!hid) return x.role !== 'chief'; return Boolean(del[hid]) || (live.size > 0 && !live.has(hid)); };
// v284 : effaçable pour de bon (sans risque d'effacer un chasseur tout juste ajouté pas encore arrivé sur ce téléphone)
V2.pushGone = x => { if (!V2.pushStale(x)) return false; const hid = String((x && x.hunterId) || ''), del = (s.deletedHunterIds && typeof s.deletedHunterIds === 'object') ? s.deletedHunterIds : {}; return !hid || Boolean(del[hid]) || (Date.now() - (Number(x.at) || 0) > 864e5); };
V2.pushClean = list => { try { if (!(s.hunters || []).length || typeof isChiefAuthenticated !== 'function' || !isChiefAuthenticated()) return; list.filter(x => x && x.did && V2.pushGone(x)).forEach(x => fbRef.child('pushSubs').child(x.did).remove().catch(() => {})); } catch (e) {} };
V2.pushDropHunter = async hid => { try { hid = String(hid || ''); if (!hid || !fbRef || typeof fbRef.child !== 'function') return; const v = (await fbRef.child('pushSubs').once('value')).val() || {}; Object.entries(v).forEach(([did, x]) => { if (x && String(x.hunterId || '') === hid) fbRef.child('pushSubs').child(did).remove().catch(() => {}); }); } catch (e) {} };
V2.push = async o => {
  const c = V2.pushCfg(), keyed = Boolean(c.url && c.key), au = keyed ? null : V2.pushAuth(); if (!keyed && !au) return { skipped: true };
  let subs = [];
  try { const snap = await fbRef.child('pushSubs').once('value'); const v = snap.val() || {}; subs = Object.entries(v).map(([did, x]) => ({ did, ...(x || {}) })); } catch (e) { return { err: 'lecture des abonnés impossible' }; }
  const me = String(getOrCreateDeviceId());
  subs = subs.filter(x => x && x.sub && x.sub.endpoint && (o.self || x.did !== me)); // v360 : o.self = le téléphone qui publie reçoit aussi
  subs.filter(x => V2.pushGone(x)).forEach(x => fbRef.child('pushSubs').child(x.did).remove().catch(() => {}));
  subs = subs.filter(x => !V2.pushStale(x));
  if (o.audience === 'concerned') { const sd = getSessionData(D, SESS); const ids = new Set((s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS)).map(h => String(h.id)).concat(Object.values(sd.as || {}).filter(Boolean).map(String), (sd.trackers || []).map(x => String(x.hunterId)))); subs = subs.filter(x => x.role === 'chief' || ids.has(String(x.hunterId))); }
  if (o.audience === 'posted') { const sd = getSessionData(D, SESS); const ids = new Set(Object.values(sd.as || {}).filter(Boolean).map(String).concat((sd.trackers || []).map(x => String(x.hunterId)))); subs = subs.filter(x => x.role === 'chief' || ids.has(String(x.hunterId))); }
  // v399 : prélèvement → seulement les chasseurs présents ce jour-là (demi-journée du prélèvement), postés, traqueurs, signataires, le tireur et le chef
  if (o.audience === 'jour') { const dd = o.date || D, ss = String(o.sess || SESS), sd = getSessionData(dd, ss) || {}; const ids = new Set((s.hunters || []).filter(h => h && isHunterPresentForDate(h, dd, ss)).map(h => String(h.id)).concat(Object.values(sd.as || {}).filter(Boolean).map(String), (sd.trackers || []).map(x => String(x && x.hunterId)), Object.keys(sd.consignesAck || {}), (o.plus || []).filter(Boolean).map(String))); /* v574 : o.secours = personne de noté présent (appel pas fait) : on prévient tout le monde plutôt que personne */ if (ids.size || !o.secours) subs = subs.filter(x => x.role === 'chief' || ids.has(String(x.hunterId))); }
  if (o.audience === 'present') { const ids = new Set((s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS)).map(h => String(h.id))); subs = subs.filter(x => x.role === 'chief' || ids.has(String(x.hunterId))); }
  const groups = new Map();
  subs.forEach(x => { const body = typeof o.body === 'function' ? o.body(x) : o.body; if (!groups.has(body)) groups.set(body, []); groups.get(body).push(x); });
  let sent = 0, failed = 0; const gone = [];
  /* v531 : 30 téléphones au plus par demande (limite gratuite de Cloudflare : au-delà, les derniers ne recevaient rien) */
  const lots = []; for (const [body, l] of groups) for (let i = 0; i < l.length; i += 30) lots.push([body, l.slice(i, i + 30)]);
  for (const [body, list] of lots) {
    try {
      const payload = { title: o.title, body, tag: o.tag || 'acca', urgent: !!o.urgent };
      const r = keyed ? await fetch(c.url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-key': c.key }, body: JSON.stringify({ subs: list.map(x => x.sub), payload }) })
        : await fetch(V2.WORKER_URL + '/notify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...au, dids: list.map(x => x.did), payload }) });
      if (!keyed && !r.ok) return { err: r.status === 403 ? 'compte chef non reconnu' : r.status === 429 ? 'limite du jour atteinte' : 'serveur d’envoi indisponible', total: subs.length };
      if (r.status === 401) return { err: 'clé d’envoi refusée', total: subs.length };
      const j = await r.json(); sent += j.sent || 0; failed += j.failed || 0; (j.gone || []).forEach(g => gone.push(g));
    } catch (e) { failed += list.length; }
  }
  gone.forEach(ep => { const x = subs.find(y => y.sub.endpoint === ep); if (x) fbRef.child('pushSubs').child(x.did).remove().catch(() => {}); });
  return { sent, failed, total: subs.length };
};
// carnet enregistré → chaque chasseur reçoit « son » poste
V2.pushCarnet = obj => {
  try {
    const c = V2.pushCfg(); if (!V2.pushReady() || c.carnet === false) return;
    // v327 : le chef choisit à chaque publication s'il prévient les chasseurs
    if (!confirm('Carnet enregistré et publié ✓\n\nEnvoyer une notification aux chasseurs ?\n\nOK = prévenir les chasseurs\nAnnuler = publier sans notification (petite correction)')) { V2.toast('Publié sans notification'); return; }
    const z = (s.zones || []).find(x => String(x.id) === String(obj.zoneId));
    const as = obj.as || {}; const nb = Object.values(as).filter(Boolean).length;
    const posteDe = hid => { const pid = Object.keys(as).find(k => String(as[k]) === String(hid)); const p = pid && (s.postes || []).find(x => String(x.id) === String(pid)); return p ? String(p.numero || p.nom || '').trim() : ''; };
    const base = '📋 Carnet de battue enregistré · ' + sessLabel(SESS) + ' ' + fd(D) + (z ? ' · ' + z.nom : '') + (tpLire(obj).sans ? ' · Sanglier seulement' : '') + ' · ' + nb + ' poste(s).';
    V2.push({ title: 'Carnet de battue · ' + sessLabel(SESS), tag: 'carnet-' + D + '-' + SESS, audience: 'concerned', self: true, body: x => { const p = x.role === 'hunter' ? posteDe(x.hunterId) : ''; return p ? base + ' Ton poste : ' + p + '.' : base; } })
      .then(r => { if (r && r.total) V2.toast('🔔 Carnet notifié à ' + r.sent + ' téléphone(s)'); });
  } catch (e) {}
};
V2.pushBilan = async () => {
  if (!V2.pushReady()) return alert('Renseigne d’abord le serveur d’envoi (Réglages → Notifications).');
  const ks = (s.kills || []).filter(k => k && k.date === D && String(k.session) === String(SESS));
  const by = {}; ks.forEach(k => { by[k.sp] = (by[k.sp] || 0) + 1; });
  const pres = (s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS)).length;
  const body = 'Bilan ' + sessLabel(SESS) + ' ' + fd(D) + ' : ' + (ks.length ? ks.length + ' prélèvement(s) (' + Object.keys(by).map(sp => by[sp] + ' ' + sp).join(', ') + ')' : 'aucun prélèvement') + ' · ' + pres + ' présent(s). Merci à tous !';
  const r = await V2.push({ title: '🦌 Bilan de la battue', body, tag: 'bilan-' + D + '-' + SESS, audience: 'jour', date: D, sess: SESS, plus: ks.map(k => k.hunterId) });
  V2.toast(r.skipped ? 'Serveur d’envoi non réglé' : r.err ? 'Échec : ' + r.err : '🔔 Bilan envoyé à ' + r.sent + ' téléphone(s)');
};
// prélèvement déclaré (par un chasseur ou par le chef, même non validé) → le téléphone du chef, s'il est ouvert, prévient tout le monde
V2.killSeenKey = 'acca_push_kills_seen_v1';
V2.pushKill = k => {
  try {
    const c = V2.pushCfg(); if (!V2.pushReady() || c.kill === false || !k) return;
    const sd = getSessionData(k.date, k.session || '1'); const z = (s.zones || []).find(x => String(x.id) === String(sd && sd.zoneId));
    const body = [k.sp + (k.code ? ' (' + k.code + ')' : ''), k.w ? k.w + ' kg' : '', k.br ? 'bague n°' + k.br : '', k.tireur ? 'tireur : ' + k.tireur : '', k.poste || '', z ? z.nom : (sd && sd.secteur) || ''].filter(Boolean).join(' · ') + (k.validated ? '' : ' · à valider par le chef');
    V2.push({ title: '🎯 Prélèvement : ' + k.sp, body, tag: 'kill-' + k.id, audience: 'jour', date: k.date, sess: k.session || '1', plus: [k.hunterId] });
  } catch (e) {}
};
// si le serveur Cloudflare lit lui-même les prélèvements (cron actif), le téléphone du chef n'envoie plus rien : pas de doublon
V2._cron = { t: 0, ok: false };
V2.cronAlive = async () => {
  if (Date.now() - V2._cron.t < 60000) return V2._cron.ok;
  try { const snap = await fbRef.child('pushState').child('lastRun').once('value'); const v = Number(snap.val()) || 0; V2._cron = { t: Date.now(), ok: Date.now() - v < 4 * 60000 }; } catch (e) { V2._cron = { t: Date.now(), ok: false }; }
  return V2._cron.ok;
};
V2.pushScanKills = async () => {
  try {
    if (await V2.cronAlive()) { try { localStorage.removeItem(V2.killSeenKey); } catch (e) {} return; }
    let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
    if (!chief || !V2.pushReady() || !syReady) return;
    let seen; try { seen = JSON.parse(localStorage.getItem(V2.killSeenKey) || 'null'); } catch (e) {}
    const first = !Array.isArray(seen); seen = new Set(first ? [] : seen);
    let add = false;
    (s.kills || []).forEach(k => {
      if (!k || !k.id || seen.has(String(k.id))) return;
      seen.add(String(k.id)); add = true;
      const ts = Number(String(k.id).replace(/^k_?(hist_)?/, '').split('_')[0]) || 0;
      if (!first && !String(k.id).startsWith('k_hist_') && ts && Date.now() - ts < 15 * 60000) V2.pushKill(k);
    });
    if (add || first) localStorage.setItem(V2.killSeenKey, JSON.stringify([...seen].slice(-600)));
  } catch (e) {}
};
setInterval(cdoBg(() => V2.pushScanKills()), 4000);
// l'abonné met à jour son identité (changement de compte) et le service worker est enregistré au démarrage
V2.pushBoot = async () => { try { if (V2.pushSupported() && Notification.permission === 'granted') { const reg = await V2.pushReg(); const sub = await reg.pushManager.getSubscription(); if (sub) { const me = (typeof getCurrentHunter === 'function') ? getCurrentHunter() : null; const sig = String(sub.endpoint || '').slice(-40) + '|' + (me ? me.id : '') + '|' + (isChiefAuthenticated() ? 'c' : 'h'); let old = {}; try { old = JSON.parse(localStorage.getItem('acca_push_saved_v1') || '{}'); } catch (e) {} if (old.sig !== sig || Date.now() - (old.t || 0) > 7 * 864e5) { await V2.pushSave(sub); try { localStorage.setItem('acca_push_saved_v1', JSON.stringify({ sig, t: Date.now() })); } catch (e) {} } } } } catch (e) {} };
setTimeout(V2.pushBoot, 5000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(V2.pushBoot, 1500); });

