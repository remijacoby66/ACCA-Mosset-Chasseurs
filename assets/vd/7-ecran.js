/* ===== Écran « Vue de mon poste » (v494) : la scène 3D faite des données IGN, ouverte depuis l'appli =====
   V2.vdOuvrir({ lat, lng, nom, voisins:[{nom,lat,lng}] }) ; tout est chargé à la demande (ce fichier + three.js). */
V2.vdQualite = () => { const mob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || (navigator.maxTouchPoints > 1 && innerWidth < 900), mem = navigator.deviceMemory || (mob ? 4 : 8), cpu = navigator.hardwareConcurrency || 4;
  if (!mob && mem >= 8) return { nom: 'haut', ortho: 3072, herbe: 9000, loinR: 2600, ombre: 2048, pr: 2, lod: 80 };
  if (mem >= 4 && cpu >= 6) return { nom: 'moyen', ortho: 2048, herbe: 5500, loinR: 1800, ombre: 1024, pr: 1.6, lod: 55 };
  return { nom: 'bas', ortho: 1536, herbe: 2600, loinR: 1000, ombre: 1024, pr: 1.25, lod: 38 }; };
V2.VD = { d: null, S: null, P: null, eye: 1.6, date: null, vu: false, vis: null, suivi: false, cap: 0 };
V2.vdEsc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
V2.vdDir = c => { c = ((c % 360) + 360) % 360; return ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(c / 45) % 8] + ' · ' + Math.round(c) + '°'; };
V2.vdEtat = (t, err) => { const e = document.getElementById('vd-load'); if (!e) return; e.hidden = !t; e.classList.toggle('err', !!err); const m = e.querySelector('.vd-lm'); if (m) m.innerHTML = t || ''; };
V2.vdSous = () => { const V = V2.VD, el = document.getElementById('vd-ds'); if (!el || !V.S) return; const dt = V.date || new Date();
  el.textContent = `${V.eye > 2 ? 'Mirador 4 m' : 'Debout'} · ${Math.round(V.S.g0)} m d’altitude · ${dt.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${String(dt.getHours()).padStart(2, '0')} h ${String(dt.getMinutes()).padStart(2, '0')}`; };
V2.vdBoutons = () => { const V = V2.VD, q = s => document.querySelector(s); if (!q('#vd')) return;
  q('#vd-b-deb').classList.toggle('on', V.eye < 2); q('#vd-b-mir').classList.toggle('on', V.eye >= 2); q('#vd-b-vu').classList.toggle('on', V.vu); q('#vd-b-tel').classList.toggle('on', V.suivi);
  const m = (V.date || new Date()).getMonth() + 1, sai = m === 12 || m <= 2 ? 'h' : m <= 5 ? 'p' : m <= 8 ? 'e' : 'a'; document.querySelectorAll('#vd .vd-sz button').forEach(b => b.classList.toggle('on', b.dataset.s === sai));
  const lg = q('#vd-lg'); if (lg) { lg.hidden = !V.vu; if (V.vu && V.vis) lg.innerHTML = `<span><i style="background:#1edc64"></i>Je vois ${V.vis.pct.vu} %</span><span><i style="background:#d7eb3c"></i>À travers les arbres ${V.vis.pct.arbres} %</span><span><i style="background:#a32121"></i>Caché ${V.vis.pct.relief + V.vis.pct.veg} %</span>`; } };
/* construit (ou reconstruit) la scène avec les données déjà chargées */
V2.vdScene = async () => { const V = V2.VD, box = document.getElementById('vd-s'); if (!box || !V.d) return;
  /* une seule construction à la fois ; si l'heure ou la saison change pendant ce temps, on recommence une fois à la fin */
  if (V.enCours) { V.encore = true; return; } V.enCours = true;
  try { do { V.encore = false; await V2.vdSceneUne(box); } while (V.encore && box.isConnected && V.d); } finally { V.enCours = false; } };
V2.vdSceneUne = async box => { const V = V2.VD;
  if (V.S) { try { V.S.fermer(); } catch (e) {} V.S = null; }
  V2.vdEtat('Je dessine les arbres, le relief et la lumière…'); await new Promise(r => setTimeout(r, 30));
  try { const S = await V2.d2Scene(box, V.d, { eye: V.eye, cap: V.cap, tilt: -3, voisins: V.P.voisins || [], style: 'reel', date: V.date || undefined, surCap: c => { V.cap = c; const e = document.getElementById('vd-cp'); if (e) e.textContent = V2.vdDir(c); } });
    if (!box.isConnected) { S.fermer(); return; } V.S = S; if (S.hauteur) S.hauteur(V.eye);
    const cp = document.getElementById('vd-cp'); if (cp) cp.textContent = V2.vdDir(V.cap);
    if (V.vu && V.vis) V.S.solVu(V.vis); if (V.suivi) V.S.suivre(true); V2.vdEtat(''); V2.vdSous(); V2.vdBoutons();
  } catch (e) { console.warn('vue debout', e); V2.vdEtat('La vue n’a pas pu s’afficher sur ce téléphone.<br><small>' + V2.vdEsc(e && e.message || e) + '</small>', true); } };
V2.vdOuvrir = async P => { if (!P || !Number.isFinite(+P.lat)) return; const V = V2.VD; if (document.getElementById('vd')) return;
  V.P = P; V.d = null; V.vis = null; V.vu = false; V.suivi = false; V.eye = 1.6; V.date = null; V.cap = P.cap || 0;
  const el = document.createElement('div'); el.id = 'vd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Vue de mon poste');
  el.innerHTML = `<div id="vd-s"></div><div class="vd-vs" aria-hidden="true"></div>
  <div class="vd-hd"><div class="vd-ht"><b>👁 ${V2.vdEsc(P.titre || 'Vue de mon poste')}${P.nom ? ' · ' + V2.vdEsc(P.nom) : ''}</b><small id="vd-ds">Chargement…</small></div><button type="button" class="vd-x" onclick="V2.vdFermer()" aria-label="Fermer">✕</button></div>
  <div class="vd-cp" id="vd-cp">N</div>
  <div class="vd-bt" id="vd-bt"><button type="button" class="vd-pli" onclick="document.getElementById('vd-bt').classList.toggle('plie')" aria-label="Réduire ou agrandir les réglages"><i></i></button>
    <div class="vd-ch"><button type="button" id="vd-b-deb" onclick="V2.vdHauteur(1.6)">Debout</button><button type="button" id="vd-b-mir" onclick="V2.vdHauteur(4)">Mirador 4 m</button><button type="button" id="vd-b-vu" onclick="V2.vdVu()">👁 Ce que je vois</button></div>
    <div class="vd-lg" id="vd-lg" hidden></div>
    <div class="vd-plus"><div class="vd-sz"><button type="button" data-s="h" onclick="V2.vdSaison(12,22)">❄️ Hiver</button><button type="button" data-s="p" onclick="V2.vdSaison(4,20)">🌱 Print.</button><button type="button" data-s="e" onclick="V2.vdSaison(7,15)">☀️ Été</button><button type="button" data-s="a" onclick="V2.vdSaison(10,20)">🍂 Aut.</button></div>
    <div class="vd-hr"><span id="vd-h">--</span><input type="range" min="6" max="20" step="0.25" id="vd-hr" aria-label="Heure"><button type="button" id="vd-b-tel" onclick="V2.vdSuivre()" title="Tourner avec le téléphone">📱</button></div>
    <div class="vd-nt">Glisse le doigt pour regarder autour (ou 📱 pour tourner avec le téléphone). Relief, arbres (place, hauteur, essence, densité), maisons, chemins : données IGN ; forme des arbres dessinée. Aide visuelle : ne remplace pas l’identification de la cible.</div></div></div>
  <div class="vd-load" id="vd-load"><div class="vd-sp"></div><div class="vd-lm">Je charge le relief, les arbres et la photo aérienne autour du poste…</div><button type="button" class="vd-re" onclick="V2.vdRelancer()">Réessayer</button></div>`;
  /* les glissements du doigt restent dans la vue : sinon l'appli change d'onglet dessous */
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(n => el.addEventListener(n, ev => ev.stopPropagation(), { passive: true }));
  document.body.appendChild(el); document.body.classList.add('vd-ouvert');
  try { history.pushState({ vd: 1 }, ''); V.pop = () => V2.vdFermer(true); window.addEventListener('popstate', V.pop); } catch (e) {}
  const rg = document.getElementById('vd-hr'), now = new Date(), solNow = V2.d2Soleil(now, +P.lat, +P.lng), hh = solNow.el > 4 ? Math.min(20, Math.max(6, now.getHours() + now.getMinutes() / 60)) : 10.5; rg.value = hh; V2.vdHeureTxt(hh);
  rg.oninput = () => V2.vdHeureTxt(+rg.value); rg.onchange = () => { const h = +rg.value, dt = new Date(V.date || new Date()); dt.setHours(Math.floor(h), Math.round(h % 1 * 60), 0, 0); V.date = dt; V2.vdScene(); };
  if (!(hh === now.getHours() + now.getMinutes() / 60)) { const dt = new Date(); dt.setHours(Math.floor(hh), Math.round(hh % 1 * 60), 0, 0); V.date = dt; }
  V2.vdBoutons(); await V2.vdRelancer(); };
V2.vdHeureTxt = h => { const e = document.getElementById('vd-h'); if (e) e.textContent = '🕗 ' + String(Math.floor(h)).padStart(2, '0') + ' h ' + String(Math.round(h % 1 * 60)).padStart(2, '0'); };
V2.vdRelancer = async () => { const V = V2.VD, P0 = V.P; if (!V.P) return; if (navigator.onLine === false) { V2.vdEtat('Pas de réseau : la vue a besoin d’Internet pour charger le relief et les arbres de l’IGN.', true); return; }
  V2.D3Q = V2.vdQualite(); V2.D2.ortho = V2.D3Q.ortho; V2.vdEtat('Je charge le relief, les arbres et la photo aérienne autour du poste…');
  try { const dd = await V2.d2Donnees({ lat: +P0.lat, lng: +P0.lng }); if (V.P !== P0 || !document.getElementById('vd')) return; V.d = dd; } catch (e) { console.warn('vue debout données', e); V2.vdEtat('Le chargement des données IGN a échoué (réseau faible ?).', true); return; }
  if (!document.getElementById('vd') || V.P !== P0) return; await V2.vdScene(); };
V2.vdHauteur = h => { const V = V2.VD; V.eye = h; if (V.S) V.S.hauteur(h); if (V.vu) { V.vis = null; V2.vdVu(true); } V2.vdSous(); V2.vdBoutons(); };
V2.vdVu = async (garder) => { const V = V2.VD; if (!garder) V.vu = !V.vu; V2.vdBoutons(); if (!V.S) return;
  if (!V.vu) { V.S.solVu(null); return; }
  if (!V.vis) { const lg = document.getElementById('vd-lg'); if (lg) { lg.hidden = false; lg.textContent = 'Je calcule ce que tu vois depuis le poste…'; }
    try { V.vis = await V2.visCalc({ lat: +V.P.lat, lng: +V.P.lng, r: V2.D2.R, eye: V.eye }); V.S.texVuReset && V.S.texVuReset(); } catch (e) { if (lg) lg.textContent = 'Calcul impossible (réseau ?).'; return; } }
  V.S.solVu(V.vis); V2.vdBoutons(); };
V2.vdSaison = (m, j) => { const V = V2.VD, dt = new Date(V.date || new Date()); dt.setMonth(m - 1, j); V.date = dt; V2.vdBoutons(); V2.vdScene(); };
V2.vdSuivre = async () => { const V = V2.VD; V.suivi = !V.suivi;
  if (V.suivi) try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') V.suivi = false; } } catch (e) { V.suivi = false; }
  if (V.S) V.S.suivre(V.suivi); V2.vdBoutons(); };
V2.vdFermer = (parRetour) => { const V = V2.VD; try { if (V.S) V.S.fermer(); } catch (e) {} V.S = null; V.d = null; V.vis = null; V.P = null;
  const el = document.getElementById('vd'); if (el) el.remove(); document.body.classList.remove('vd-ouvert');
  try { if (V.pop) window.removeEventListener('popstate', V.pop); V.pop = null; if (!parRetour && history.state && history.state.vd) history.back(); } catch (e) {} };
