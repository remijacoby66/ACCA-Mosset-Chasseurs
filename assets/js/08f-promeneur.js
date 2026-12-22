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
