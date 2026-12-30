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
  q.on('value', x => { if (V2.CAB.ecoute[cid]) V2.CAB.ecoute[cid].recu = 1; V2.CAB.msgs[cid] = x.val() || {}; V2.CAB.plein = V2.CAB.plein || {}; V2.CAB.plein[cid] = Object.keys(V2.CAB.msgs[cid]).length >= lim; V2.cabMaj(); V2.cabBadge(); }, () => { V2.CAB.ecoute[cid] = null; });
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
  V2.CAB.att[id] = 1; V2.CAB.ph[id] = ph; if (extra && extra.audio) { V2.CAB.au[id] = extra.audio; V2.medPoser(V2.cabPAu(cid) + '/' + id, extra.audio); } if (ph.length) V2.medPoser(V2.cabP(cid, 'ph') + '/' + id, ph);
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
  b.innerHTML = `<button type="button" class="cab-voc-x" aria-label="Annuler l’enregistrement">✕</button><span class="cab-voc-r"></span><b id="cab-voc-t">0:00</b><span style="flex:1">J’enregistre</span><button type="button" class="cab-voc-ok">Envoyer ➤</button>`;
  b.querySelector('.cab-voc-x').onclick = () => { annule = true; try { rec.stop(); } catch (e) {} };
  b.querySelector('.cab-voc-ok').onclick = () => { try { rec.stop(); } catch (e) {} };
  z.appendChild(b); V2._vocT = setInterval(() => { const s2 = Math.round((Date.now() - t0) / 1000), el = document.getElementById('cab-voc-t'); if (el) el.textContent = Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0'); if (s2 >= 90) { try { rec.stop(); } catch (e) {} } }, 500);
};
 // v416 : seul le rond ▶ lit le vocal ; un appui long sur le reste ouvre le menu
// ----- « Je viens » relié à la battue -----
V2.cabProchaineBattue = () => { const p = V2.npProch(); return p ? p.d : ''; }; /* v560 : la même date que « Prochaine battue » de l'accueil */
(() => { const c0 = V2.cabSondCreer; V2.cabSondCreer = () => { c0(); try { const z = document.getElementById('sd-o'); if (!z) return; z.insertAdjacentHTML('afterend', `<label class="cab-opt sw" id="sd-lie-l" style="margin-top:8px"><span style="flex:1"><b>Relier à la battue</b><small>« Je viens » marque présent, « Je ne viens pas » marque absent</small><input id="sd-date" type="date" class="in text-sm" style="margin-top:6px;max-width:190px" value="${V2.cabProchaineBattue()}" onclick="event.stopPropagation()"></span><input id="sd-lie" type="checkbox" checked style="width:24px;height:24px;accent-color:#153b2e"></label>`); } catch (e) {} }; })();
(() => { const e0 = V2.cabSondEnvoyer; V2.cabSondEnvoyer = () => { const lie = document.getElementById('sd-lie'), dt = document.getElementById('sd-date'), o = [...document.querySelectorAll('#sd-o input')].map(i => i.value.trim()).filter(Boolean); V2._sdLie = lie && lie.checked && dt && /^\d{4}-\d{2}-\d{2}$/.test(dt.value) && o[0] === 'Je viens' ? dt.value : ''; return e0(); }; })();
(() => { const e1 = V2.cabEnvoyer; V2.cabEnvoyer = extra => { if (extra && extra.sond && V2._sdLie) { extra.sond.date = V2._sdLie; V2._sdLie = ''; } return e1(extra); }; })();
/* v560 : sondage relié à la battue. « Je viens » = présent, « Je ne viens pas » = absent, « Peut-être » ou vote retiré = la présence donnée par le sondage est annulée.
   La réponse est notée 1 ou 0 (voir presenceDemi) : un choix fait sur l'accueil, par le chef ou en signant (true / false) n'est jamais annulé d'ici. */
V2.sondRep = (x, i) => i === 0 ? true : i === x.sond.o.length - 1 && /ne viens pas/i.test(x.sond.o[i]) ? false : null;
/* la demi-journée où noter la réponse : la même que l'accueil */
V2.sondDemi = d => { const p = V2.npProch(); if (p && p.d === d) return p.n; const l = ['1', '2'].filter(n => { const x = (((s.battues || {})[d] || {}).sessions || {})[n]; return x && (x.published || x.savedAt) && !(s.deletedBattues || {})[d] && !(s.deletedBattueSessions || {})[d + '_' + n]; }); return d === V2.apToday() && l.includes('2') && getTimeBasedSession(new Date()) === '2' ? '2' : l[0] || '1'; };
/* ce que le chasseur (ou le chef) a déjà répondu ailleurs que dans un sondage : true, false, ou undefined s'il n'a rien dit */
V2.sondAilleurs = (h, d, n) => { const p = h.presentBySession || {}, k = d + '_' + n; return k in p ? (typeof p[k] === 'number' ? undefined : Boolean(p[k])) : (h.absentByDate || {})[d] === true ? false : d in (h.presentByDate || {}) ? Boolean(h.presentByDate[d]) : undefined; };
/* retire la réponse venue d'un sondage ; vrai s'il y en avait une */
V2.sondOte = (h, d) => { const pS = { ...(h.presentBySession || {}) }, pD = { ...(h.presentByDate || {}) }, K = [d + '_1', d + '_2'], l = K.filter(k => typeof pS[k] === 'number'); if (!l.length) return false; l.forEach(k => { delete pS[k]; }); const r = K.filter(k => k in pS); if (r.length) pD[d] = r.some(k => pS[k]); else delete pD[d]; h.presentBySession = pS; h.presentByDate = pD; return true; };
V2.sondLies = d => Object.entries(V2.CAB.msgs || {}).concat(Object.entries(V2._sondVieux || {})).flatMap(([cid, m]) => Object.entries(m || {}).map(([id, x]) => ({ cid, id, x }))).filter(({ x }) => x && x.sond && x.sond.date && !x.sond.fin && Array.isArray(x.sond.o) && (!d || x.sond.date === d)).sort((a, b) => (b.x.t || 0) - (a.x.t || 0));
(() => { const v0 = V2.cabVoter; V2.cabVoter = (cid, id, i) => {
  const moi = V2.cabMoi(), x = (V2.CAB.msgs[cid] || {})[id], avant = moi ? (((V2.CAB.vo[cid] || {})[id]) || {})[moi.k] : undefined; /* lu AVANT le vote : la base met la réponse à jour tout de suite */
  v0(cid, id, i);
  try { if (!moi || !x || !x.sond || !x.sond.date || x.sond.date < V2.apToday()) return; const d = x.sond.date, h = (s.hunters || []).find(q => q && String(q.id) === String(moi.id)); if (!h) return;
    const dit = Number(avant) === i ? null : V2.sondRep(x, i); let v = dit;
    if (v === null) V2.sondLies(d).some(p => { if (p.id === id) return false; const w = (((V2.CAB.vo[p.cid] || {})[p.id]) || {})[moi.k]; if (w === undefined) return false; v = V2.sondRep(p.x, Number(w)); return true; }); /* un autre sondage pour le même jour */
    const ote = V2.sondOte(h, d), n = V2.sondDemi(d);
    if (v !== null && V2.sondAilleurs(h, d, n) !== v) { const d0 = D, s0 = SESS; try { D = d; SESS = n; declarePresenceFromHunterApp(v ? 1 : 0); } finally { D = d0; SESS = s0; } }
    else if (ote) { h._presenceUpdatedAt = s.updatedAt = Date.now(); persistLocalStateNow(); syncNow(); }
    renderAll(); if (dit !== null && V2.toast) V2.toast(dit ? '✓ Marqué présent pour la battue du ' + V2.sondJour(d) : 'Marqué absent pour cette battue'); } catch (e) {} }; })();
V2.sondJour = d => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
/* v560, rattrapage : le téléphone d'un chef marque présents ceux qui ont voté « Je viens » et n'ont rien dit ailleurs, même s'ils ne rouvrent pas l'appli.
   « _presenceUpdatedAt » n'est PAS changé : si le chasseur a fait un choix de son côté au même moment, ou hors réseau, c'est le sien qui gagne. */
V2.sondRattrape = () => {
  const auj = V2.apToday(), L = V2.sondLies().filter(p => p.x.sond.date >= auj); let nb = 0;
  [...new Set(L.map(p => p.x.sond.date))].forEach(d => { if ((s.deletedBattues || {})[d]) return; const n = V2.sondDemi(d), se = (((s.battues || {})[d] || {}).sessions || {})[n] || {}; if ((s.deletedBattueSessions || {})[d + '_' + n] || d === auj && (!(se.published || se.savedAt) || V2.traqueFinie(se, n, d))) return; /* aujourd'hui : seulement si une battue est publiée et pas finie */
    const l = L.filter(p => p.x.sond.date === d && !(Number(se._resetAt) > (p.x.t || 0))); /* carnet remis à zéro par le chef après le sondage : on n'y revient pas */
    (s.hunters || []).forEach(h => { if (!h || h.id == null || [d + '_1', d + '_2'].some(k => k in (h.presentBySession || {})) || V2.sondAilleurs(h, d, n) !== undefined) return; const k = V2.cleFb(h.id), p = l.find(q => (((V2.CAB.vo[q.cid] || {})[q.id]) || {})[k] !== undefined);
      if (!p || V2.sondRep(p.x, Number(V2.CAB.vo[p.cid][p.id][k])) !== true) return; Object.assign(h, presenceDemi(h, d, n, 1)); nb++; }); });
  if (nb) { s.updatedAt = Date.now(); persistLocalStateNow(); syncNow(); syRender(); } return nb; };
/* sondages plus vieux que les 100 derniers messages : lus une seule fois */
V2.sondAnciens = async () => { const V = V2._sondVieux = V2._sondVieux || {}, vu = V2._sondVu = V2._sondVu || new Set(), lim = Date.now() - 45 * 864e5, l = Object.entries(V2.CAB.vo || {}).flatMap(([c, o]) => Object.keys(o || {}).map(id => [c, id])).filter(([c, id]) => { const m = /^m(\d{13})/.exec(id); return m && Number(m[1]) > lim && !(V2.CAB.msgs[c] || {})[id] && !vu.has(c + id); }).slice(-20);
  for (const [c, id] of l) { vu.add(c + id); try { const x = (await fbRef.child(V2.cabP(c, 'm') + '/' + id).once('value')).val(); if (x && x.sond) (V[c] = V[c] || {})[id] = x; } catch (e) {} } };
setInterval(async () => { try { if (!V2.CAB.on || !syReady || syBusy || document.hidden || navigator.onLine === false || !V2.moi() || !isChiefAuthenticated() || !Object.keys(V2.CAB.vo || {}).length) return; await V2.sondAnciens(); if (syReady && !syBusy) V2.sondRattrape(); } catch (e) {} }, 6000);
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

// V 1.106 : ce qui était ouvert par-dessus (Carnet d'Or, Mode battue, local, Flair IA, recherche…) se ferme, sinon la discussion s'ouvrait derrière. Une fenêtre avec un formulaire en cours reste : rien de tapé n'est perdu.
V2.cabDegage = () => { const f = (id, x) => { try { if (document.getElementById(id)) x(); } catch (e) {} }; document.body.classList.remove('nav-sortie'); f('v2-ap', () => V2.apClose()); f('bc', () => V2.bcFermer()); f('ia-feuille', () => V2.iaFerme()); f('cab-ch', () => V2.chFermer()); f('perso-ch', () => V2.persoFermer()); try { if (V2.LOC && V2.LOC.on) V2.locFermer(false, true); } catch (e) {} try { const m = $('modal'); if (m && !m.classList.contains('hidden') && !m.querySelector('form,textarea,input:not([type=checkbox]):not([type=radio])')) closeModal(); } catch (e) {} };
// v407 : toucher une notification du chat ouvre la bonne discussion
V2.cabAller = cid => { cid = String(cid || 'equipe').replace(/[^\w]/g, '') || 'equipe'; const t0 = Date.now(), n = V2._cabAll = (V2._cabAll || 0) + 1;
  const essai = () => { if (n !== V2._cabAll) return; const age = Date.now() - t0; if (!V2.moi()) return age < 20000 && setTimeout(essai, 150); V2.cabEcoute();
    if (cid === V2.CAB_EQ || V2.CAB.conv[cid]) { V2.CAB._va = ''; V2.cabDegage(); V2.CAB.vue = cid; try { if (typeof tab === 'undefined' || tab !== 'chat') go('chat'); } catch (e) {} return V2.cabOuvrir(cid); }
    if (V2.CAB._va !== cid) { V2.CAB._va = cid; V2.CAB.vue = 'accueil'; try { if (typeof tab === 'undefined' || tab !== 'chat') go('chat'); else V2.cabRendu(); } catch (e) {} }
    if (typeof tab !== 'undefined' && tab !== 'chat' || V2.CAB.vue !== 'accueil') { V2.CAB._va = ''; return; } /* le chasseur est parti ailleurs : on ne le ramène pas de force */
    if (age < 45000) setTimeout(essai, 120); else V2.CAB._va = ''; };
  essai(); };
try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.type === 'chat') { V2.cibleFaite(); V2.cabAller(ev.data.cid); } }); } catch (e) {}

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
V2.cabAllerMsg = (c, id) => { try { if (typeof tab === 'undefined' || tab !== 'chat') go('chat'); } catch (e) {} V2.cabOuvrir(c); setTimeout(() => { const b = [...document.querySelectorAll('#cab-msgs .cab-b')].find(x => x.dataset.mi === id); if (b) { b.scrollIntoView({ block: 'center' }); b.classList.add('cab-flash'); setTimeout(() => b.classList.remove('cab-flash'), 1600); } }, 200); };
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
  /* v544 : le geste part de partout sur la ligne (photo, vocal, lien compris) ; l'écran n'est pas redessiné pendant qu'on glisse (V2._cabGeste) ; le clavier s'ouvre tout de suite */
  let b = null, x0 = 0, y0 = 0, dx = 0, sens = null, appui = null, dernierTouch = 0, avale = 0, long = false;
  const FL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v4"/></svg>';
  const ico = () => { let r = b && b.parentElement.querySelector('.cab-rpi'); if (!r && b) { r = document.createElement('span'); r.className = 'cab-rpi'; r.innerHTML = FL; b.parentElement.insertBefore(r, b); } return r; };
  document.addEventListener('touchstart', ev => { dernierTouch = Date.now(); long = false; const li = ev.target.closest && ev.target.closest('#cab-msgs .cab-l'), t = li && li.querySelector('.cab-b[data-mi]'); if (b) fin(); if (!t || ev.touches.length !== 1 || ev.target.closest('iframe,audio,video,input,textarea')) { b = null; return; } b = t; x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; dx = 0; sens = null; b.style.transition = 'none';
    clearTimeout(appui); if (!t.contains(ev.target)) return; appui = setTimeout(() => { if (b && !sens) { const c = b.dataset.mc, i = b.dataset.mi; b.classList.add('cab-press'); setTimeout(() => { document.querySelectorAll('.cab-press').forEach(x => x.classList.remove('cab-press')); }, 250); if (navigator.vibrate) navigator.vibrate(20); b = null; long = true; V2._cabLong = Date.now(); V2.cabMenu(c, i); } }, 450); }, { passive: true });
  document.addEventListener('touchmove', ev => { if (!b) return; const mx = ev.touches[0].clientX - x0, my = ev.touches[0].clientY - y0; if (!sens && (Math.abs(mx) > 8 || Math.abs(my) > 8)) { sens = Math.abs(mx) > Math.abs(my) && mx > 0 ? 'h' : 'v'; clearTimeout(appui); if (sens === 'h') V2._cabGeste = Date.now(); } if (sens !== 'h') return; dx = Math.max(0, Math.min(90, mx)); b.style.transform = `translateX(${dx}px)`; const r = ico(); if (r) { r.style.opacity = Math.min(1, dx / 60); r.style.transform = `scale(${0.6 + Math.min(1, dx / 60) * 0.4})`; r.classList.toggle('ok', dx >= 60); } if (dx >= 60 && !b.dataset.vib) { b.dataset.vib = '1'; if (navigator.vibrate) navigator.vibrate(15); } }, { passive: true });
  function fin() { clearTimeout(appui); if (long) { long = false; avale = Date.now(); } if (!b) return; const t = b; b = null; t.style.transition = 'transform .2s ease-out'; t.style.transform = ''; delete t.dataset.vib; const r = t.parentElement.querySelector('.cab-rpi'); if (r) { r.style.opacity = 0; setTimeout(() => r.remove(), 200); } if (sens !== 'h') return; avale = Date.now();
    if (dx >= 60) { V2.cabRepondre(t.dataset.mc, t.dataset.mi); try { localStorage.setItem('acca_cab_glisse', '1'); } catch (e) {} const as = document.getElementById('cab-ast'); if (as) as.remove(); const z = document.getElementById('cab-txt'); if (z) z.focus(); }
    setTimeout(() => { V2._cabGeste = 0; if (V2._cabGesteAp) { V2._cabGesteAp = 0; V2.cabRendu(); } }, 210); }
  document.addEventListener('touchend', fin, { passive: true }); document.addEventListener('touchcancel', fin, { passive: true });
  /* glisser ou rester appuyé sur une photo ne doit pas l'ouvrir, ni toucher un bouton du menu, au moment où on lève le doigt */
  document.addEventListener('click', ev => { if (Date.now() - avale < 350 && ev.target.closest && ev.target.closest('#cab-msgs,#cab-menu')) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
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
    const wk = innerWidth + 'x' + innerHeight; if (V2._hdrSafeK !== wk) { V2._hdrSafeK = wk; const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden'; document.body.appendChild(t); V2._hdrSafe = t.offsetHeight; t.remove(); } top0 = V2._hdrSafe || 0;
    /* v483 : la marge du haut (encoche) n'est remesurée que si l'écran change de taille, et les valeurs ne sont réécrites que si elles changent : l'appli ne retravaille plus toute seule toutes les 2 s */
    const hh = v + 'px', hd = Math.max(0, v - top0) + 'px', ds = document.documentElement.style; if (ds.getPropertyValue('--hdr-h') !== hh) ds.setProperty('--hdr-h', hh); if (ds.getPropertyValue('--hdr-d') !== hd) ds.setProperty('--hdr-d', hd); };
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

