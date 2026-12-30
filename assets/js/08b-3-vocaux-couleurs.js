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
    if (!d) { p.textContent = '…'; try { d = await V2.medLire(V2.cabPAu(cid) + '/' + id); } catch (e) {} if (typeof d !== 'string') { p.textContent = '▶'; return alert(V2.medVieux(id) ? 'Les messages vocaux sont effacés au bout de 3 mois, pour ne pas remplir la mémoire de l’équipe.' : 'Message vocal introuvable (pas de réseau ?).'); } V2.CAB.au[id] = d; }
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
(() => { const maj = () => { document.body.classList.toggle('chat-conv', !!(V2.CAB && V2.CAB.vue && V2.CAB.vue !== 'accueil')); /* V 1.106 : ouvert par une notification pendant le démarrage, l'ordre « ranger le menu » se perdait et le menu cachait le champ pour écrire */ if (typeof tab !== 'undefined' && tab === 'chat' && !document.body.classList.contains('chat-plein')) V2.cabPlein(true); };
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
    const h = `<span>${txt}</span>${btn}`; if (b._h !== h) { b._h = h; b.innerHTML = h; } };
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


