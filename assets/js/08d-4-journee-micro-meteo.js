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
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${wLat}&longitude=${wLng}&elevation=${wElev}&current=temperature_2m,apparent_temperature,relative_humidity_2m,pressure_msl,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,apparent_temperature,cloud_cover,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation_probability&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,wind_gusts_10m_max,precipitation_sum,precipitation_probability_max&timezone=Europe%2FParis&past_days=14&forecast_days=7`;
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

