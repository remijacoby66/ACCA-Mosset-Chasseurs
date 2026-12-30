// ---------- Connexion : si l'identifiant est « introuvable », on interroge le serveur puis on réessaie ----------
V2.fetchRemote = () => new Promise(res => {
  const done = ok => { clearTimeout(tm); res(ok); };
  const tm = setTimeout(() => res(false), 7000);
  try {
    const p = syLire().then(snap => snap.val());
    Promise.resolve(p).then(raw => {
      const val = syKeys(raw, syDec), remote = syPick(val);
      if (!val) return done(false);
      const base = syBase || syPick(s);
      const fu = syFusion(base, syPick(s), remote); syApply(fu.etat);
      syReady = true; syKeep(fu.base); persistLocalStateNow(); done(true);
    }).catch(() => done(false));
  } catch (e) { done(false); }
});
(() => {
  const orig = handleLogin; let busy = false;
  handleLogin = function (e) {
    orig.apply(this, arguments);
    const err = document.getElementById('login-err');
    if (busy || !err || !/introuvable/i.test(err.textContent || '')) return;
    busy = true; const self = this;
    err.textContent = '⏳ Identifiant non trouvé sur ce téléphone, recherche sur le serveur…';
    V2.fetchRemote().then(ok => {
      busy = false;
      orig.call(self, e);
      if (/introuvable/i.test(err.textContent || '')) {
        err.textContent = ok
          ? 'Identifiant introuvable, même sur le serveur. Vérifiez l’orthographe (ex. prenom.nom) ou demandez au chef de relire votre fiche.'
          : 'Identifiant introuvable et le serveur ne répond pas. Vérifiez votre connexion internet puis réessayez.';
      }
    });
  };
})();

// ---------- 2. SÉCURITÉ : émargement, « en place », alerte plein écran ----------
V2.me = () => { try { return getCurrentHunter(); } catch (e) { return null; } };
// Émargement : on affiche les consignes, le chasseur coche « lu » puis signe ; envoi immédiat au chef
signSafetyFromHunterApp = function () {
  const me = V2.me(); if (!me) return alert('Connectez-vous d’abord avec votre identifiant et votre code PIN.');
  const o = V2.sess();
  const txt = o.consignes || s.defaultConsigneText || V2.DEF;
  const done = o.consignesAck[me.id];
  document.getElementById('mc').innerHTML = `
    <div class="em">
    <h2>Émargement</h2><p class="em-d">${V2.esc(fd(D))} · ${V2.esc(sessLabel(SESS))}</p>
    ${done ? `<div class="pg-ok">✓ Déjà signé à ${V2.esc(V2.npH(done.at || ''))}</div>` : ''}
    <section class="em-j"><h3>Consignes du jour du chef de battue</h3><p>${V2.esc(txt)}</p></section>
    <h3 class="em-t">Règles de sécurité en battue</h3>
    ${V2.REGLES.map(([t, l], i) => `<section class="em-r"><h3>${V2.esc(t)}</h3>${V2.reglesListe(i, l)}</section>`).join('')}
    <div class="em-s">
      <label><input type="checkbox" id="v2-lu" onchange="document.getElementById('v2-sign').disabled=!this.checked"><span>J’ai lu et compris les consignes de sécurité, je m’engage à les respecter.</span></label>
      <button type="button" id="v2-sign" disabled onclick="V2.doSign()" class="np-gros cu">Je signe</button>
      <div class="em-b"><span>${V2.esc(hn(me))} · ${V2.esc(V2.npH(V2.hhmm()))}</span><button type="button" onclick="closeModal()">Annuler</button></div>
    </div></div>`;
  document.getElementById('mc').scrollTop = 0;
  document.getElementById('modal').classList.remove('hidden');
};
V2.doSign = async function () {
  const me = V2.me(); if (!me) return; const o = V2.sess(); const now = Date.now();
  o.consignesAck[me.id] = { at: V2.hhmm(), by: hn(me), signed: true, ts: now, d: D, updatedAt: now, c: V2.consCle((getSessionData(D, SESS) || {}).consignes) };
  o._ackUpdatedAt = now;
  const i = (s.hunters || []).findIndex(h => String(h.id) === String(me.id));
  if (i > -1) { const h = s.hunters[i]; h.present = true; Object.assign(h, presenceDemi(h, D, SESS, true)); h._presenceUpdatedAt = now; }
  closeModal(); renderAll();
  const ok = await V2.flush();
  V2.toast(ok ? '✓ Émargement envoyé au chef de battue' : '✓ Signé sur ce téléphone — sera envoyé dès le réseau');
};
V2.toast = t => { let d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:90px;background:#153b2e;color:#fff;padding:10px 16px;border-radius:14px;font:800 13px "Plus Jakarta Sans",sans-serif;z-index:3500;box-shadow:0 6px 20px rgba(0,0,0,.35);max-width:90vw;text-align:center'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); };
// « Je suis en place / je quitte mon poste »
V2.setPlace = async function (on) {
  const me = V2.me(); if (!me) return alert('Connectez-vous d’abord.');
  const o = V2.sess(); if (!o.inPlace || typeof o.inPlace !== 'object') o.inPlace = {};
  const now = Date.now();
  o.inPlace[me.id] = { on: !!on, at: V2.hhmm(), ts: now, by: hn(me) };
  renderAll(); const ok = await V2.flush();
  V2.toast(on ? (ok ? '📍 Le chef voit que vous êtes en place' : '📍 Enregistré, envoi dès le réseau') : '🚶 Poste quitté — le chef est prévenu');
};
V2.myPlace = function () {
  const me = V2.me(); if (!me) return null;
  const o = ((s.battues || {})[D] || {}).sessions; const ss = o && o[SESS];
  return (ss && ss.inPlace && ss.inPlace[me.id]) || null;
};
// Alerte plein écran (STOP TIR, traque en cours…) : s'affiche, vibre, sonne ; le chef voit qui l'a reçue
V2.seenKey = hid => 'acca_alert_seen_' + hid;
/* v508 : le son est préparé au premier toucher (l'iPhone refuse un son lancé sans toucher). v507 (en ligne) : ensuite il est mis en sommeil entre deux sons, pour la batterie ; et un son refusé n'est jamais mis en attente, sinon tous partiraient d'un coup au toucher suivant */
V2.sonPret = () => { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return Promise.resolve(false); if (!V2._alSon || V2._alSon.state === 'closed') { V2._alSon = new A(); V2._alOk = false; } const a = V2._alSon; const fin = () => { const ok = a.state === 'running'; if (ok) V2._alOk = true; return ok; }; return a.state === 'running' ? Promise.resolve(fin()) : a.resume().then(fin, () => false); } catch (e) { return Promise.resolve(false); } };
V2.sonDort = () => { clearTimeout(V2._alT); V2._alT = setTimeout(() => { try { if (V2._alSon && V2._alSon.state === 'running') V2._alSon.suspend().catch(() => {}); } catch (e) {} }, 4500); };
['pointerup', 'touchend', 'click'].forEach(n => document.addEventListener(n, () => { if (!V2._alOk) V2.sonPret().then(ok => { if (ok) V2.sonDort(); }); }, { capture: true, passive: true }));
V2.beep = () => { if (V2._alJoue) return; V2._alJoue = 1; const lib = setTimeout(() => { V2._alJoue = 0; }, 1500), dem = Date.now(); V2.sonPret().then(ok => { clearTimeout(lib); V2._alJoue = 0; if (!ok || Date.now() - dem > 1500) return; const a = V2._alSon; [0, .35, .7].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = .4; o.connect(g); g.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .22); }); V2.sonDort(); }).catch(() => { V2._alJoue = 0; }); };
V2.showAlert = al => {
  let ov = document.getElementById('v2-alert');
  if (!ov) { ov = document.createElement('div'); ov.id = 'v2-alert'; document.body.appendChild(ov); }
  ov.dataset.al = String(al.id); ov.dataset.t = Date.now();
  /* v548 : un écran par ordre, reconnu d'un coup d'œil : panneau STOP, trompe de chasse, coche */
  const niv = ['stop', 'traque', 'fin'].includes(al.level) ? al.level : 'libre', titre = String(al.title || 'ALERTE'), mots = titre.split(' ');
  ov.className = 'al al-' + niv; ov.style.cssText = ''; ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-label', titre);
  const signe = niv === 'stop' ? `<div class="al-oct"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 2h40l28 28v40L70 98H30L2 70V30z" fill="#fff"/><path d="M31.7 6h36.6L94 31.7v36.6L68.3 94H31.7L6 68.3V31.7z" fill="#c4161c"/></svg><h1><b>${V2.esc(mots[0])}</b>${mots.length > 1 ? `<b>${V2.esc(mots.slice(1).join(' '))}</b>` : ''}</h1></div>`
    : `<div class="al-med">${niv === 'fin' ? V2.npI('<path d="m5 12.5 4.5 4.5L19 7.5"/>') : `<img src="images/icones/${niv === 'traque' ? 'battue' : 'consignes'}.webp${IMG_V}" alt="">`}</div><h1>${V2.esc(titre)}</h1>`;
  ov.innerHTML = `<div class="al-c">${signe}<p>${V2.esc(al.message || '')}</p><small>Envoyé à ${V2.esc(V2.npH(al.sentAt || ''))} par le chef de battue</small></div><button type="button" onclick="V2.ackAlert('${V2.esc(al.id)}')">✓ J’ai reçu</button>`;
  try { navigator.vibrate && navigator.vibrate([400, 150, 400, 150, 600]); } catch (e) {} V2.beep();
};
V2.ackAlert = async function (id) {
  const me = V2.me(); const ov = document.getElementById('v2-alert'); if (ov) ov.remove();
  if (!me) return;
  V2.alVu(me.id, [id]);
  const a = (s.hunterAlerts || []).find(x => x && String(x.id) === String(id));
  if (a) { if (!a.acks || typeof a.acks !== 'object') a.acks = {}; a.acks[me.id] = { at: V2.hhmm(), by: hn(me) }; await V2.flush(); }
};
/* v508 : aucune alerte perdue. Avant, seule la toute dernière s'affichait : un STOP TIR suivi d'un message pendant une coupure de réseau n'était jamais vu,
   un STOP TIR attendait derrière une alerte pas encore touchée, et les autres chefs de battue ne recevaient rien.
   STOP TIR, traque et fin de traque se remplacent (seul le dernier compte) ; STOP TIR passe devant tout le reste ; les messages se suivent. */
V2.alVus = hid => { try { const l = JSON.parse(localStorage.getItem('acca_alert_vus_' + hid) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
V2.alVu = (hid, ids) => { try { localStorage.setItem('acca_alert_vus_' + hid, JSON.stringify([...new Set(V2.alVus(hid).concat(ids.map(String)))].slice(-60))); } catch (e) {} };
V2.alAVoir = (me, chef) => { const id = String(me.id), now = Date.now(), vus = new Set(V2.alVus(id)); let anc = ''; try { anc = localStorage.getItem(V2.seenKey(id)) || ''; } catch (e) {}
  const T = (s.hunterAlerts || []).filter(a => a && a.urgent && a.id && now - (a.ts || 0) <= 3 * 3600e3).sort((x, y) => (x.ts || 0) - (y.ts || 0)), depuis = Number((T.find(a => String(a.id) === anc) || {}).ts) || 0; /* vues avec une ancienne version */
  const etat = a => ['stop', 'traque', 'fin'].includes(a.level), der = T.filter(etat).pop();
  const l = T.filter(a => (a.ts || 0) > depuis && !vus.has(String(a.id)) && !(a.acks && a.acks[id]) && !(a.by && String(a.by) === id) && !(chef && !a.by) && (!etat(a) || a === der) && !(a.level !== 'stop' && !chef && a.date && a.sess && absentDemi(me, a.date, a.sess))); /* v574 : noté absent = seulement le STOP TIR */
  return l.find(a => a.level === 'stop') || l[0] || null; };
V2.watchAlerts = () => {
  try {
    const me = V2.me(); if (!me) return; const al = V2.alAVoir(me, isChiefAuthenticated()), ov = document.getElementById('v2-alert');
    if (!al) return;
    if (ov && ov.dataset.al === String(al.id)) { if (al.level === 'stop' && Date.now() - Number(ov.dataset.t) < 120000) { V2.beep(); try { navigator.vibrate && navigator.vibrate([400, 150, 400]); } catch (e) {} } return; } /* STOP TIR sonne jusqu'à « J'ai reçu », 2 minutes au plus */
    V2.showAlert(al);
  } catch (e) {}
};
setInterval(Object.assign(cdoBg(() => V2.watchAlerts()), { _presse: 1 }), 3000); /* v557 : une alerte n'attend jamais */
V2.sendAlert = async function (level, sur) {
  const T = { stop: ['STOP TIR', 'Arrêtez tout tir immédiatement. Armes déchargées.'], traque: ['TRAQUE EN COURS', 'La traque commence. Restez à votre poste, tirs fichants uniquement.'], fin: ['FIN DE TRAQUE', 'La traque est terminée. Déchargez vos armes avant de quitter le poste.'] };
  let title, msg;
  if (level === 'libre') { msg = prompt('Message à envoyer en plein écran aux chasseurs présents :', ''); if (!msg) return; title = 'MESSAGE DU CHEF'; } else { [title, msg] = T[level]; if (!sur && !confirm('Envoyer « ' + title + ' » en plein écran ' + (level === 'stop' ? 'à tous les chasseurs' : 'aux chasseurs présents') + ' ?')) return; }
  const sd = getSessionData(D, SESS); const z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId));
  if (!Array.isArray(s.hunterAlerts)) s.hunterAlerts = [];
  const now = Date.now();
  s.hunterAlerts.unshift({ id: 'alert_' + now, ts: now, urgent: true, level, sess: String(SESS), by: String((V2.me() || {}).id || ''), title, date: D, dateFr: fd(D), zone: z ? z.nom : (sd.secteur || ''), message: msg, sentAt: V2.hhmm() });
  s.hunterAlerts = s.hunterAlerts.slice(0, 50);
  try { V2.push({ title: (level === 'stop' ? '🛑 ' : level === 'fin' ? '✅ ' : '🚨 ') + title, body: msg, tag: 'alerte', urgent: level === 'stop' || level === 'traque' || level === 'libre', ...(level === 'stop' ? {} : { audience: 'jour', date: D, sess: SESS, secours: true }) }); /* v574 : traque, fin et message = les présents ; STOP TIR = tout le monde (sécurité) */ } catch (e) {}
  const ok = await V2.flush(); V2.toast(ok ? '🚨 Alerte envoyée' : 'Alerte gardée sur ce téléphone — envoi dès le réseau'); V2.renderAppel();
};

// ---------- 3. CHEF : appel des présents + bilan ----------
V2.renderAppel = function () {
  const mc = document.getElementById('mc'); if (!mc || document.getElementById('modal').classList.contains('hidden') || mc.dataset.v2 !== 'appel') return;
  if (mc._ap && mc.firstElementChild !== mc._ap) { delete mc.dataset.v2; return; } /* v556 : une autre fenêtre a pris la place (tir, bilan…) : ne plus l'écraser */
  if (mc.querySelector('input:focus,textarea:focus,[data-np-stop].va')) return;
  const sd = getSessionData(D, SESS); const ss = ((s.battues || {})[D] || {}).sessions; const so = (ss && ss[SESS]) || {};
  const hs = (s.hunters || []).filter(h => h && !h.deleted);
  const rows = hs.map(h => { const pres = isHunterPresentForDate(h, D, SESS); const ack = so.consignesAck && so.consignesAck[h.id]; const ip = so.inPlace && so.inPlace[h.id]; return { h, pres, ack, on: ip && ip.on, at: ip && ip.at }; });
  const P = rows.filter(r => r.pres), nP = P.length, nA = P.filter(r => r.ack).length, nI = P.filter(r => r.on).length;
  const noAck = P.filter(r => !r.ack), noPl = P.filter(r => !r.on);
  const lastAl = (s.hunterAlerts || []).find(a => a && a.urgent); const nAck = lastAl && lastAl.acks ? Object.keys(lastAl.acks).length : 0;
  const ready = nP > 0 && nA === nP && nI === nP;
  // tirs du jour
  const ks = (s.kills || []).filter(k => k && k.date === D && String(k.session || '1') === String(SESS));
  const by = {}; ks.forEach(k => { by[k.sp] = (by[k.sp] || 0) + 1; });
  const lastK = ks.slice(-3).reverse();
  // postes
  const z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId));
  const posts = (s.postes || []).filter(pp => pp && z && doesPostBelongToZone(pp, z));
  const taken = posts.filter(pp => sd.as && sd.as[pp.id]);
  const free = posts.filter(pp => !(sd.as && sd.as[pp.id]));
  // météo
  const wj = Object.values(typeof _weatherCache !== 'undefined' ? _weatherCache : {}).find(j => j && j.current);
  const wc = wj ? wj.current : null;
  const card = (c, inner) => `<div style="border-radius:14px;padding:10px 12px;background:${c}">${inner}</div>`;
  const lab = t => `<div style="font:600 18px var(--cdo-titre),system-ui,sans-serif;color:#13251e;margin:6px 0 4px">${t}</div>`;
  const names = arr => arr.map(r => V2.esc(hn(r.h))).join(', ');
  const chip = (ok, t) => `<span style="padding:2px 7px;border-radius:99px;font-size:13px;font-weight:800;background:${ok ? '#dcfce7' : '#f1f5f9'};color:${ok ? '#166534' : '#94a3b8'}">${ok ? '✓' : '○'} ${t}</span>`;
  const line = r => `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:5px 0;border-bottom:1px solid #eee"><b style="flex:1;min-width:120px;font-size:13px">${V2.esc(hn(r.h))}</b>${chip(r.pres, 'Présent')}${chip(!!r.ack, 'Émargé')}${chip(!!r.on, 'En place')}</div>`;
  const html = `<div class="font-display font-extrabold text-lg text-[#153b2e]">🎖 Poste de commandement</div>
  <div style="font-size:13px;font-weight:700;color:#4b5b54;margin-top:-4px">${V2.esc(fd(D))} · ${V2.esc(sessLabel(SESS))}${z ? ' · ' + V2.esc(z.nom) : ''}</div>
  ${lab('Alertes plein écran')}
  <div class="np-cmdg">
    ${V2.npStopBtn()}
    ${V2.npGros('Traque en cours', 'V2.npLancer()', 'cu')}
    ${V2.npGros('Fin de traque', 'V2.npFin()')}
    ${V2.npGros('Message libre', "V2.sendAlert('libre')", 'clair')}</div>
  ${lastAl ? `<div style="font-size:13px;font-weight:700;color:#4b5b54">Dernière : ${V2.esc(lastAl.title || '')} à ${V2.esc(lastAl.sentAt || '')} · reçue par ${nAck} chasseur(s)</div>` : ''}
  ${lab('Avant de démarrer')}
  ${card(ready ? '#e4eddf' : '#f4eeda', `<div style="display:flex;gap:6px;text-align:center;margin-bottom:6px"><div style="flex:1"><b style="font-size:20px">${nP}</b><div style="font-size:13px;font-weight:700">présents</div></div><div style="flex:1"><b style="font-size:20px">${nA}/${nP}</b><div style="font-size:13px;font-weight:700">signés</div></div><div style="flex:1"><b style="font-size:20px">${nI}/${nP}</b><div style="font-size:13px;font-weight:700">en place</div></div></div>
    <div style="font-size:13px;font-weight:800;color:${ready ? '#166534' : '#9a470e'}">${ready ? '✅ Tout le monde est émargé et en place : la traque peut démarrer.' : nP === 0 ? 'Aucun chasseur présent pour l’instant.' : '⏳ ' + (noAck.length ? noAck.length + ' sans émargement' : '') + (noAck.length && noPl.length ? ' · ' : '') + (noPl.length ? noPl.length + ' pas encore en place' : '')}</div>
    ${!ready && nP ? `<details style="font-size:13px;margin-top:4px"><summary style="font-weight:800;cursor:pointer">Voir qui</summary>${noAck.length ? '<div><b>Sans émargement :</b> ' + names(noAck) + '</div>' : ''}${noPl.length ? '<div><b>Pas en place :</b> ' + names(noPl) + '</div>' : ''}</details>` : ''}`)}
  ${lab('Postes')}
  ${card('#f4eeda', posts.length ? `<div style="font-size:13px;font-weight:800">${taken.length}/${posts.length} postes pris${free.length ? ' · <span style="color:#9a470e">libres : ' + free.slice(0, 12).map(pp => V2.esc(String(pp.numero || pp.nom || '').replace(/^Poste\s*N°\s*/i, ''))).join(', ') + (free.length > 12 ? '…' : '') + '</span>' : ' ✅'}</div>` : '<div style="font-size:13px;color:#4b5b54">Aucun poste dans cette zone.</div>')}
  ${lab('Tirs du jour')}
  ${card('#f4eeda', `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="font-size:20px">${ks.length}</b><span style="font-size:13px;font-weight:700;flex:1">${Object.keys(by).map(sp => V2.esc(sp) + ' ' + by[sp]).join(' · ') || 'aucun tir'}</span><button onclick="closeModal();openKillModal('', '', false, false)" class="btn btn-accent py-1.5 px-3 text-xs">➕ Ajouter</button></div>${lastK.map(k => `<div style="font-size:13px;font-weight:700;color:#7c4a03;padding-top:3px">• ${V2.esc(k.tireur || '?')} · ${V2.esc(k.sp)}${k.w ? ' ' + V2.esc(k.w) + ' kg' : ''}${k.poste ? ' · ' + V2.esc(k.poste) : ''}</div>`).join('')}`)}
  ${wc ? lab('Météo') + card('#f4eeda', `<div style="font-size:13px;font-weight:800">🌡 ${Math.round(wc.temperature_2m)}° · 💨 ${Math.round(wc.wind_speed_10m)} km/h${wc.wind_gusts_10m != null ? ' (rafales ' + Math.round(wc.wind_gusts_10m) + ')' : ''}${wc.wind_direction_10m != null ? ' · ' + ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(wc.wind_direction_10m / 45) % 8] : ''}</div>`) : ''}
  <details style="font-size:13px"><summary style="font-weight:800;cursor:pointer;padding:8px 0">👥 Détail par chasseur (${nP} présents)</summary>${P.map(line).join('')}<div style="font-weight:800;padding-top:6px;color:#4b5b54">Non pointés (${rows.length - nP})</div>${rows.filter(r => !r.pres).map(line).join('')}</details>
  <button onclick="V2.shareBilan()" class="btn btn-accent w-full py-3 text-sm">📤 Partager le bilan de la battue</button>
  <button onclick="V2.pushBilan()" class="btn w-full py-3 text-sm">🔔 Envoyer le bilan aux présents (notification)</button>
  <button onclick="V2.pushCustom()" class="btn btn-soft w-full py-3 text-sm">✉ Notification personnalisée…</button>
  <button onclick="closeModal()" class="btn btn-soft w-full py-2 text-xs">Fermer</button>`;
  /* v557 : redessiné seulement si quelque chose a changé ; « Voir qui » et « Détail par chasseur » restent ouverts */
  if (mc._ap && mc._apH === html) return;
  const ouv = mc._ap ? [...mc.querySelectorAll('details[open]>summary')].map(x => x.textContent.replace(/[^a-zé ]/gi, '').trim()) : [];
  mc.innerHTML = html; mc._apH = html; mc._ap = mc.firstElementChild;
  if (ouv.length) mc.querySelectorAll('details>summary').forEach(x => { if (ouv.includes(x.textContent.replace(/[^a-zé ]/gi, '').trim())) x.parentNode.open = true; });
};
V2.openAppel = function () { const mc = document.getElementById('mc'); mc.dataset.v2 = 'appel'; mc._ap = null; document.getElementById('modal').classList.remove('hidden'); V2.renderAppel(); };
setInterval(() => { if (!document.getElementById('modal').classList.contains('hidden')) V2.renderAppel(); }, 3000);
V2.bilanText = function () {
  const sd = getSessionData(D, SESS); const z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId));
  const ss = (((s.battues || {})[D] || {}).sessions || {})[SESS] || {};
  const pres = (s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS));
  const ks = (s.kills || []).filter(k => k && k.date === D && String(k.session) === String(SESS));
  const by = {}; ks.forEach(k => { const e = by[k.sp] = by[k.sp] || { n: 0, kg: 0 }; e.n++; e.kg += parseFloat(k.w) || 0; });
  const lines = ['🦌 BILAN DE BATTUE · ' + (s.name || accaDefaut()), fd(D) + ' · ' + sessLabel(SESS), 'Secteur : ' + ((z && z.nom) || sd.secteur || '—') + (ss.chef ? ' · Chef : ' + ss.chef : ''),
    'Présents : ' + pres.length + ' · Émargés : ' + pres.filter(h => ss.consignesAck && ss.consignesAck[h.id]).length, '', 'PRÉLÈVEMENTS : ' + ks.length];
  Object.keys(by).forEach(sp => lines.push('• ' + sp + ' : ' + by[sp].n + (by[sp].kg ? ' (' + Math.round(by[sp].kg) + ' kg)' : '')));
  if (ks.length) { lines.push('', 'Détail :'); ks.forEach(k => lines.push('- ' + (k.tireur || '?') + ' · ' + k.sp + (k.w ? ' ' + k.w + ' kg' : '') + (k.poste ? ' · ' + k.poste : ''))); }
  const inc = (ss.incidents || []).filter(Boolean).length; lines.push('', 'Incidents : ' + (inc || 'aucun'));
  return lines.join('\n');
};
V2.shareBilan = async function () {
  const t = V2.bilanText();
  try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(t); V2.toast('Bilan copié : collez-le dans WhatsApp'); } catch (e) { prompt('Copiez le bilan :', t); }
};
// bouton « Commandement » du chef : dans l'en-tête (plus de bouton flottant qui masque le contenu)
setInterval(() => {
  const old = document.getElementById('v2-appel-btn'); if (old) old.remove();
  const b = document.getElementById('hdr-cmd'); if (!b) return;
  let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
  b.style.display = chief ? '' : 'none';
}, 1500);

// v228 : après le remplissage automatique (Face ID / trousseau), se connecter sans appuyer sur Entrée
(function () {
  let busy = false;
  const tryAuto = () => {
    try {
      if (busy) return;
      const idEl = $('login-id'), pinEl = $('login-pin');
      if (!idEl || !pinEl || !idEl.offsetParent) return;
      const id = idEl.value.trim(), pin = pinEl.value.trim();
      if (!id || pin.length < 4) return;
      const ok = getHunterCandidatesForId(id).some(h => String(getHunterPin(h) || '').trim() === pin || String(h.password || '').trim() === pin);
      if (!ok) return;
      busy = true;
      handleLogin({ preventDefault() {} });
      setTimeout(() => { busy = false; }, 2500);
    } catch (e) {}
  };
  ['login-id', 'login-pin'].forEach(i => { const el = document.getElementById(i); if (el) { el.addEventListener('input', () => setTimeout(tryAuto, 150)); el.addEventListener('change', () => setTimeout(tryAuto, 150)); } });
})();

// ===== v231 : « Mon bilan » par chasseur (ce qu'il a tiré, et où) =====
V2.monBilan = function (hid) { // v275 : bilan visuel (total, par espèce, mois par mois, historique)
  const h = (s.hunters || []).find(x => x && String(x.id) === String(hid)), nom = h ? hn(h) : '', e = V2.esc;
  const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const mine = k => k && (String(k.hunterId || '') === String(hid) || (!k.hunterId && nom && norm(k.tireur) === norm(nom)));
  const seen = new Set(), all = [];
  const add = (k, saison) => { if (!mine(k)) return; const key = k.id || (k.date + '|' + k.sp + '|' + k.w + '|' + k.session); if (seen.has(key)) return; seen.add(key); all.push({ k, saison }); };
  (s.kills || []).forEach(k => add(k, 'Saison en cours'));
  (s.seasonArchives || []).forEach(a => ((a && a.kills) || []).forEach(k => add(k, a.seasonLabel || 'Saison passée')));
  const lieu = k => { try { const sd = getSessionData(k.date, k.session || '1'); const z = (s.zones || []).find(x => String(x.id) === String(sd && sd.zoneId)); return (z && z.nom) || (sd && sd.secteur) || ''; } catch (x) { return ''; } };
  all.sort((a, b) => String(b.k.date).localeCompare(String(a.k.date)));
  const cur = all.filter(x => x.saison === 'Saison en cours'), old = all.filter(x => x.saison !== 'Saison en cours');
  // prélèvements personnels : seulement pour le chasseur connecté sur son propre téléphone
  const me = getCurrentHunter(), perso = (me && String(me.id) === String(hid) && V2.ap && V2.ap.ready && !V2.ap.err && V2.ap.key === V2.apKeyOf(hid)) ? V2.apCur().flatMap(x => x.prises.map(a => ({ sp: a.sp, date: x.date }))) : null;
  const P = perso || [], nb = cur.length, np = P.length, tot = nb + np, y = V2.apSeason(V2.apToday());
  const C1 = '#1f6b4f', C2 = '#D9A441';
  // anneau battue / perso
  const R = 44, L = 2 * Math.PI * R, f1 = tot ? nb / tot : 0;
  const ring = `<svg width="118" height="118" viewBox="0 0 118 118" aria-hidden="true"><circle cx="59" cy="59" r="${R}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="14"/>${tot ? `<circle cx="59" cy="59" r="${R}" fill="none" stroke="${C2}" stroke-width="14" stroke-dasharray="${L}" transform="rotate(-90 59 59)"/><circle cx="59" cy="59" r="${R}" fill="none" stroke="#7fd1a8" stroke-width="14" stroke-dasharray="${(f1 * L).toFixed(1)} ${L}" transform="rotate(-90 59 59)"/>` : ''}<text x="59" y="66" text-anchor="middle" font-size="30" font-weight="800" fill="#F6D58E" font-family="DM Sans,sans-serif">${tot}</text></svg>`;
  const hero = `<div style="background:linear-gradient(135deg,#153B2E,#235946);border-radius:22px;padding:16px;display:flex;align-items:center;gap:14px;color:#fff;margin-top:12px">${ring}<div style="flex:1;min-width:0"><div style="font-family:var(--cdo-titre),system-ui,sans-serif;font-size:21px;font-weight:600;line-height:1.15">Saison ${y}-${y + 1}</div><div style="font-size:13px;color:#BFD8CC;margin:2px 0 10px">${tot ? tot + ' prélèvement' + (tot > 1 ? 's' : '') + ' au total' : 'Pas encore de prélèvement'}</div>
    <div style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800"><span style="width:12px;height:12px;border-radius:4px;background:#7fd1a8;flex:none"></span>${nb} en battue</div>${perso ? `<div style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800;margin-top:5px"><span style="width:12px;height:12px;border-radius:4px;background:${C2};flex:none"></span>${np} à l’approche / affût</div>` : ''}</div></div>`;
  // par espèce, rangé par famille
  const G = V2.apGroupes(cur.map(x => x.k), P), max = Math.max(1, ...G.flatMap(g => g.rows.map(r => r[1] + r[2])));
  const bar = (b, p) => `<div style="display:flex;height:12px;border-radius:99px;overflow:hidden;background:#EDE7D8;flex:1">${b ? `<span style="width:${b / max * 100}%;background:${C1}"></span>` : ''}${p ? `<span style="width:${p / max * 100}%;background:${C2}"></span>` : ''}</div>`;
  const esp = G.length ? G.map(g => `<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #E3DCC8;padding-bottom:4px;margin-bottom:6px"><span style="font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#7a6a45">${e(g.g)}</span><span style="font-size:13px;font-weight:800;color:#153b2e">${g.b + g.p}</span></div>
    ${g.rows.map(([f, b, p]) => `<div style="display:flex;align-items:center;gap:10px;padding:6px 0"><span style="font-size:22px;line-height:1;flex:none;width:34px;text-align:center">${V2.spIco(f)}</span><span style="width:84px;flex:none;font-size:14px;font-weight:800;color:#13251e">${e(f)}</span>${bar(b, p)}<span style="width:26px;text-align:right;font-size:16px;font-weight:800;color:#13251e">${b + p}</span></div>`).join('')}</div>`).join('') : '<div style="font-size:13.5px;color:#64748b;padding:8px 0">Rien pour le moment.</div>';
  // mois par mois (juin à février)
  const MO = ['Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc', 'Janv', 'Févr', 'Mars', 'Avr', 'Mai'], mb = new Array(12).fill(0), mp = new Array(12).fill(0), mi = d => { const m = Number(String(d).slice(5, 7)); return m >= 6 ? m - 6 : m + 6; };
  cur.forEach(x => { const i = mi(x.k.date); if (i >= 0 && i < 12) mb[i]++; }); P.forEach(x => { const i = mi(x.date); if (i >= 0 && i < 12) mp[i]++; });
  let last = 0; for (let i = 0; i < 12; i++) if (mb[i] + mp[i]) last = i; const nMo = Math.max(last + 1, Math.min(12, mi(V2.apToday()) + 1)), mm = Math.max(1, ...mb.map((v, i) => v + mp[i]));
  const mois = tot ? `<div style="display:flex;align-items:flex-end;gap:6px;height:120px;padding-top:18px">${MO.slice(0, nMo).map((n, i) => { const v = mb[i] + mp[i]; return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%"><span style="font-size:12px;font-weight:800;color:#13251e;margin-bottom:3px">${v || ''}</span><div style="width:100%;max-width:26px;border-radius:7px 7px 3px 3px;overflow:hidden;display:flex;flex-direction:column-reverse;height:${v ? Math.max(8, v / mm * 78) : 3}px;background:${v ? 'transparent' : '#E3DCC8'}">${mb[i] ? `<span style="flex:${mb[i]};background:${C1}"></span>` : ''}${mp[i] ? `<span style="flex:${mp[i]};background:${C2}"></span>` : ''}</div><span style="font-size:10.5px;font-weight:700;color:#6b7a72;margin-top:5px">${n}</span></div>`; }).join('')}</div>` : '';
  // historique
  const carte = ({ k, saison }) => `<div${V2.phFiche && me && String(me.id) === String(hid) ? ` role="button" tabindex="0" onclick="V2.phFiche('${e(String(k.id || ''))}')"` : ''} style="display:flex;gap:10px;align-items:center;background:#fff;border:1px solid #E9E2D0;border-radius:16px;padding:10px 12px;margin-top:8px"><span style="font-size:26px;line-height:1;width:40px;text-align:center;flex:none">${V2.spIco(k.sp) || '🎯'}</span><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14.5px;color:#13251e">${e(k.sp || '')}${k.code ? ' <span style="color:#64748b;font-weight:700">(' + e(k.code) + ')</span>' : ''}</b><span style="font-size:12px;font-weight:700;color:#153b2e;background:#EEF3EC;border-radius:99px;padding:2px 8px;white-space:nowrap">${e(fd(k.date))}</span></div><div style="font-size:12.5px;color:#4B5B54;margin-top:3px">${[k.session === '2' ? 'Après-midi' : 'Matin', lieu(k) ? '📍 ' + lieu(k) : '', k.w ? k.w + ' kg' : '', k.br ? 'bague n° ' + k.br : '', saison !== 'Saison en cours' ? saison : ''].filter(Boolean).map(e).join(' · ')}</div></div></div>`;
  const sec = (t, c) => `<div style="background:#FBF8F1;border:1px solid #EDE6D4;border-radius:20px;padding:14px;margin-top:12px"><div style="font-family:var(--cdo-titre),system-ui,sans-serif;font-size:18px;font-weight:600;color:#13251e">${t}</div>${c}</div>`;
  const leg = `<div style="display:flex;gap:14px;margin-top:8px;font-size:12px;font-weight:700;color:#4B5B54"><span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${C1};margin-right:5px"></span>En battue</span>${perso ? `<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${C2};margin-right:5px"></span>Approche / affût</span>` : ''}</div>`;
  const prev = document.getElementById('v2-monbilan'); if (prev) prev.remove();
  const d = document.createElement('div'); d.id = 'v2-monbilan';
  d.style.cssText = 'position:fixed;inset:0;z-index:3400;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center';
  d.innerHTML = `<div style="background:#F6F2E8;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 14px calc(28px + env(safe-area-inset-bottom,0px))"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-family:var(--cdo-titre),system-ui,sans-serif;font-size:23px;font-weight:600;color:#13251e">Mon bilan${nom ? ' <span style="font-size:15px;color:#6b7a72;font-family:DM Sans,sans-serif;font-weight:700">· ' + e(nom) + '</span>' : ''}</div><button type="button" id="v2-mb-x" aria-label="Fermer" style="border:0;background:#fff;border-radius:99px;width:38px;height:38px;font-size:18px">✕</button></div>
  ${hero}
  ${sec('Par espèce', leg + esp)}
  ${mois ? sec('Au fil de la saison', mois) : ''}
  ${sec('Mes prélèvements en battue', cur.length ? cur.map(carte).join('') : '<div style="font-size:13.5px;color:#64748b;padding:8px 0">Aucun prélèvement en battue cette saison.</div>')}
  ${old.length ? `<details style="margin-top:12px"><summary style="cursor:pointer;font-size:13.5px;font-weight:800;color:#153b2e;padding:10px 4px">Saisons passées (${old.length})</summary>${old.map(carte).join('')}</details>` : ''}
  ${perso ? '<div style="font-size:11.5px;color:#6b7a72;margin-top:12px">🔒 Tes prises à l’approche et à l’affût sont visibles par toi seul. Elles ne comptent pas dans le tableau de chasse.</div>' : ''}</div>`;
  d.addEventListener('click', ev => { if (ev.target === d || ev.target.id === 'v2-mb-x') d.remove(); });
  document.body.appendChild(d);
};
